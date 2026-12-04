/**
 * Ngân hàng câu hỏi (HK.GV.030–037, 039, HK.AD.045): xem theo kho (của tôi / trường / hệ thống) và theo chủ đề, tìm kiếm, tạo nhiều dạng,
 * sửa có lưu lịch sử, xóa khi chưa dùng, nhập Excel (file mẫu của trường) / xuất PDF, gắn dữ liệu lịch sử, sao chép về kho riêng. Việc gửi duyệt nằm ở ShareService.
 */
import { BadRequestException, ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { buildQuestionSheet, cellText, checkQuestionFile, checkUpload, Column, readSheet, UploadedXlsx } from '../admin/excel';
import { officialPdf, schoolPdfLogo } from '../admin/pdf';
import { likeEscape } from '../admin/school.service';
import { DatabaseService, Q, searchText, UserRow } from '../database/database.service';
import { authoringScope, canEdit, canSee, checkLinks, LinkInput, linkLabels, notFound, Owned, Scope, storeSql, visibleSql } from './access';
import { dataText, LEVEL_LABEL, normalizeData, parseLevel, QTYPE_LABEL, QTYPES, QType } from './questions';

export interface QuestionInput {
  qtype: QType; prompt: string; image_url?: string | null; video_url?: string | null; explanation?: string | null; difficulty?: number; cognitive_level?: number; campaign_id?: number | null; data: unknown; links?: LinkInput[];
}
/** `rate`: tỉ lệ trả lời đúng (none chưa có lượt, low dưới 50%, mid 50–79%, high từ 80%); `used`: đã/chưa nằm trong bộ đề; `owner`: id người soạn hoặc none (dữ liệu mẫu) */
export interface QuestionFilter { q?: string; store?: string; campaign_id?: number; qtype?: string; difficulty?: number; level?: number; ref_type?: string; ref_id?: number; rate?: string; used?: string; owner?: string; page?: number; limit?: number }

export interface QuestionRow extends Owned {
  id: number; qtype: QType; prompt: string; image_url: string | null; video_url: string | null; explanation: string | null; difficulty: number; cognitive_level: number; campaign_id: number | null;
  data: Record<string, unknown>; version_no: number; created_at: string; updated_at: string;
}

const COLUMNS = 'id, scope, school_id, owner_id, qtype, prompt, image_url, video_url, explanation, difficulty, cognitive_level, campaign_id, data, version_no, created_at, updated_at';
/** Lượt trả lời thật của học sinh (không tính giáo viên làm thử). Ở cổng trường, RLS chỉ để lại lượt của học sinh trong trường */
const REAL_ANSWERS = "hk_attempt_answers aa JOIN hk_attempts a ON a.id = aa.attempt_id AND a.mode <> 'preview'";
const MAX_PAGE = 100;
/** Ảnh đã tải lên qua /api/content/media */
export const MEDIA_PATH = /^\/api\/content\/media\/[0-9a-f]{32}$/;

/** Chuỗi JSON có khóa sắp xếp: PostgreSQL jsonb đổi thứ tự khóa nên không so sánh trực tiếp được */
const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))) : x));

/** Đề bài và giải thích: gọn khoảng trắng nhưng giữ nguyên dấu "____" của chỗ trống */
const tidy = (s: unknown): string => (typeof s === 'string' ? s.trim().replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : '');

function plainFields(input: Partial<QuestionInput>, existing?: QuestionRow) {
  const prompt = tidy(input.prompt ?? existing?.prompt);
  if (prompt.length < 3 || prompt.length > 1000) throw new BadRequestException('Đề bài cần từ 3 đến 1000 ký tự');
  const image = input.image_url === undefined ? (existing?.image_url ?? null) : input.image_url ? String(input.image_url).trim() : null;
  if (image && (!(/^https:\/\//.test(image) || MEDIA_PATH.test(image)) || image.length > 500)) throw new BadRequestException('Hình ảnh phải là liên kết https hoặc ảnh đã tải lên (tối đa 500 ký tự)');
  const video = input.video_url === undefined ? (existing?.video_url ?? null) : input.video_url ? String(input.video_url).trim() : null;
  if (video && (!(/^https:\/\//.test(video) || MEDIA_PATH.test(video)) || video.length > 500)) throw new BadRequestException('Video phải là liên kết https hoặc video đã tải lên (tối đa 500 ký tự)');
  const explanation = input.explanation === undefined ? (existing?.explanation ?? null) : tidy(input.explanation) || null;
  if (explanation && explanation.length > 2000) throw new BadRequestException('Giải thích tối đa 2000 ký tự');
  const difficulty = Number(input.difficulty ?? existing?.difficulty ?? 2);
  if (![1, 2, 3].includes(difficulty)) throw new BadRequestException('Độ khó từ 1 (dễ) đến 3 (khó)');
  // mức độ nhận thức (CV 7991): chưa chọn thì lấy theo độ khó như câu hỏi cũ
  const level = Number(input.cognitive_level ?? existing?.cognitive_level ?? difficulty);
  if (![1, 2, 3].includes(level)) throw new BadRequestException('Mức độ nhận thức là 1 (Biết), 2 (Hiểu) hoặc 3 (Vận dụng)');
  return { prompt, image_url: image, video_url: video, explanation, difficulty, cognitive_level: level };
}

@Injectable()
export class QuestionService {
  constructor(private readonly db: DatabaseService) {}

  // ------------------------------------------------------------------ đọc
  async list(user: UserRow, f: QuestionFilter) {
    const where = await this.filterSql(user, f);
    const limit = Math.min(MAX_PAGE, Math.max(1, f.limit ?? 20));
    const page = Math.max(1, f.page ?? 1);
    const total = Number((await this.db.query<{ n: string }>(`SELECT count(*) AS n FROM hk_questions t WHERE ${where.sql}`, where.params))[0].n);
    const params = [...where.params, limit, (page - 1) * limit];
    const rows = await this.db.query<QuestionRow & { campaign_title: string | null; owner_name: string | null; used_in: number; answered: number; correct_rate: number | null }>(
      `SELECT t.id, t.scope, t.school_id, t.owner_id, t.qtype, t.prompt, t.difficulty, t.cognitive_level, t.campaign_id, c.title AS campaign_title, t.version_no, t.updated_at, u.full_name AS owner_name,
              (SELECT count(*)::int FROM hk_quiz_questions qq WHERE qq.question_id = t.id) AS used_in, s.answered, s.correct_rate
       FROM hk_questions t LEFT JOIN hist_campaigns c ON c.id = t.campaign_id LEFT JOIN app_users u ON u.id = t.owner_id
       LEFT JOIN LATERAL (SELECT count(*)::int AS answered, round(100.0 * avg(aa.correct::int))::int AS correct_rate FROM ${REAL_ANSWERS} WHERE aa.question_id = t.id) s ON true
       WHERE ${where.sql} ORDER BY t.updated_at DESC, t.id DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
    // người soạn có câu hỏi khớp các bộ lọc khác: danh sách chọn của bộ lọc cột Người soạn
    const ownerWhere = await this.filterSql(user, { ...f, owner: undefined });
    const owners = await this.db.query<{ id: number | null; full_name: string | null }>(
      `SELECT DISTINCT t.owner_id AS id, u.full_name FROM hk_questions t LEFT JOIN app_users u ON u.id = t.owner_id WHERE ${ownerWhere.sql} ORDER BY u.full_name NULLS LAST LIMIT 200`, ownerWhere.params);
    return {
      total, page, limit,
      items: rows.map((r) => ({ ...r, qtype_label: QTYPE_LABEL[r.qtype], level_label: LEVEL_LABEL[r.cognitive_level], can_edit: canEdit(user, r) })),
      owners: owners.map((o) => ({ value: o.id === null ? 'none' : String(o.id), label: o.id === null ? 'Dữ liệu mẫu của hệ thống' : o.full_name ?? 'Tài khoản đã xóa' })),
    };
  }

  private async filterSql(user: UserRow, f: QuestionFilter): Promise<{ sql: string; params: unknown[] }> {
    const params: unknown[] = [];
    const parts = [visibleSql(user, 't', params), storeSql(user, 't', f.store, params)];
    const term = searchText(f.q ?? '');
    if (term) { params.push(`%${likeEscape(term)}%`); parts.push(`t.search_text LIKE $${params.length}`); }
    if (f.campaign_id) { params.push(f.campaign_id); parts.push(`t.campaign_id = $${params.length}`); }
    if (f.qtype) { if (!(QTYPES as readonly string[]).includes(f.qtype)) throw new BadRequestException('Dạng câu hỏi không hợp lệ'); params.push(f.qtype); parts.push(`t.qtype = $${params.length}`); }
    if (f.difficulty) { params.push(f.difficulty); parts.push(`t.difficulty = $${params.length}`); }
    if (f.level) { params.push(f.level); parts.push(`t.cognitive_level = $${params.length}`); }
    const rate = `(SELECT round(100.0 * avg(aa.correct::int)) FROM ${REAL_ANSWERS} WHERE aa.question_id = t.id)`;
    if (f.rate === 'none') parts.push(`NOT EXISTS (SELECT 1 FROM ${REAL_ANSWERS} WHERE aa.question_id = t.id)`);
    else if (f.rate === 'low') parts.push(`${rate} < 50`);
    else if (f.rate === 'mid') parts.push(`${rate} BETWEEN 50 AND 79`);
    else if (f.rate === 'high') parts.push(`${rate} >= 80`);
    if (f.used === 'yes') parts.push('EXISTS (SELECT 1 FROM hk_quiz_questions qq WHERE qq.question_id = t.id)');
    else if (f.used === 'no') parts.push('NOT EXISTS (SELECT 1 FROM hk_quiz_questions qq WHERE qq.question_id = t.id)');
    if (f.owner === 'none') parts.push('t.owner_id IS NULL');
    else if (f.owner && /^\d+$/.test(f.owner)) { params.push(Number(f.owner)); parts.push(`t.owner_id = $${params.length}`); }
    if (f.ref_type && f.ref_id) { params.push(f.ref_type, f.ref_id); parts.push(`EXISTS (SELECT 1 FROM hk_question_links l WHERE l.question_id = t.id AND l.ref_type = $${params.length - 1} AND l.ref_id = $${params.length})`); }
    return { sql: parts.join(' AND '), params };
  }

  async load(q: Q, user: UserRow, id: number, lock = false): Promise<QuestionRow> {
    let row = (await q<QuestionRow>(`SELECT ${COLUMNS} FROM hk_questions WHERE id=$1`,[id]))[0];
    if (row && lock && canEdit(user,row)) row = (await q<QuestionRow>(`SELECT ${COLUMNS} FROM hk_questions WHERE id=$1 FOR UPDATE`,[id]))[0];
    if (!row || !canSee(user, row)) throw notFound('câu hỏi');
    return row;
  }

  async get(user: UserRow, id: number) {
    return this.db.tx(async (q) => this.view(q, user, await this.load(q, user, id)));
  }

  private async view(q: Q, user: UserRow, row: QuestionRow) {
    const [links, usage, shares, [owner], stats] = await Promise.all([
      q<LinkInput>('SELECT ref_type, ref_id FROM hk_question_links WHERE question_id = $1 ORDER BY ref_type, ref_id', [row.id]).then((list) => linkLabels(q, list)),
      this.usage(q, row.id),
      q<{ target: string; status: string; review_note: string | null }>("SELECT target, status, review_note FROM hk_shares WHERE entity = 'question' AND entity_id = $1", [row.id]),
      row.owner_id ? q<{ full_name: string }>('SELECT full_name FROM app_users WHERE id = $1', [row.owner_id]) : [],
      this.stats(q, row),
    ]);
    return {
      ...row, qtype_label: QTYPE_LABEL[row.qtype], level_label: LEVEL_LABEL[row.cognitive_level], owner_name: owner?.full_name ?? null, can_edit: canEdit(user, row),
      links, used_in: usage.quizzes, used_in_lessons: usage.lessons, answered: usage.answers, shares, stats,
    };
  }

  /**
   * Thống kê câu hỏi từ bài làm thật của học sinh (không tính làm thử): số lượt, tỉ lệ đúng, thời gian trung bình và, với câu chọn đáp án,
   * số lượt chọn từng phương án để thấy phương án nhiễu nào hay bị chọn (phân tích câu hỏi như Moodle, Wayground).
   */
  private async stats(q: Q, row: QuestionRow) {
    const base = (await q<{ answered: number; correct: number; avg_ms: number | null }>(
      `SELECT count(*)::int AS answered, count(*) FILTER (WHERE aa.correct)::int AS correct, round(avg(aa.time_ms))::int AS avg_ms FROM ${REAL_ANSWERS} WHERE aa.question_id = $1`, [row.id]))[0];
    const d = row.data as Record<string, any>;
    let choices: Array<{ key: string | null; label: string; count: number; correct: boolean }> = [];
    if (base.answered && (row.qtype === 'single' || row.qtype === 'multiple' || row.qtype === 'truefalse')) {
      const sql = row.qtype === 'single'
        ? `SELECT aa.answer->>'choice' AS k, count(*)::int AS n FROM ${REAL_ANSWERS} WHERE aa.question_id = $1 GROUP BY 1`
        : row.qtype === 'truefalse'
          ? `SELECT aa.answer->>'value' AS k, count(*)::int AS n FROM ${REAL_ANSWERS} WHERE aa.question_id = $1 GROUP BY 1`
          : `SELECT c AS k, count(*)::int AS n FROM ${REAL_ANSWERS} CROSS JOIN LATERAL jsonb_array_elements_text(CASE WHEN jsonb_typeof(aa.answer->'choices') = 'array' THEN aa.answer->'choices' ELSE '[]'::jsonb END) c WHERE aa.question_id = $1 GROUP BY 1`;
      const counts = new Map((await q<{ k: string | null; n: number }>(sql, [row.id])).map((r) => [r.k, r.n]));
      if (row.qtype === 'truefalse') {
        choices = [['true', 'Đúng'], ['false', 'Sai']].map(([k, label]) => ({ key: k, label, count: counts.get(k) ?? 0, correct: String(d.correct) === k }));
      } else {
        const want = row.qtype === 'single' ? [String(d.correct)] : ((d.correct ?? []) as string[]);
        choices = ((d.options ?? []) as Array<{ id: string; text: string }>).map((o) => ({ key: o.id, label: o.text, count: counts.get(o.id) ?? 0, correct: want.includes(o.id) }));
      }
      if (row.qtype !== 'multiple' && counts.get(null)) choices.push({ key: null, label: 'Không trả lời / hết giờ', count: counts.get(null)!, correct: false });
    }
    return {
      answered: base.answered, correct: base.correct, correct_rate: base.answered ? Math.round((100 * base.correct) / base.answered) : null,
      avg_seconds: base.avg_ms === null ? null : Math.round(base.avg_ms / 100) / 10, choices,
    };
  }

  private async usage(q: Q, id: number) {
    const [quizzes, [lessons], [answers]] = await Promise.all([
      q<{ id: number; title: string }>('SELECT z.id, z.title FROM hk_quiz_questions qq JOIN hk_quizzes z ON z.id = qq.quiz_id WHERE qq.question_id = $1 ORDER BY z.title', [id]),
      q<{ n: string }>('SELECT count(*) AS n FROM hk_lesson_checks WHERE question_id = $1', [id]), q<{ n: string }>('SELECT count(*) AS n FROM hk_attempt_answers WHERE question_id = $1', [id]),
    ]);
    return { quizzes, lessons: Number(lessons.n), answers: Number(answers.n) };
  }

  async versions(user: UserRow, id: number) {
    await this.db.tx((q) => this.load(q, user, id)); // chỉ kiểm tra quyền xem
    return this.db.query(
      `SELECT v.version_no, v.snapshot, v.created_at, u.full_name AS changed_by_name FROM hk_question_versions v LEFT JOIN app_users u ON u.id = v.changed_by
       WHERE v.question_id = $1 ORDER BY v.version_no DESC`, [id]);
  }

  // ------------------------------------------------------------------ ghi
  /** Kiểm tra toàn bộ nội dung và trả về các cột sẵn sàng ghi */
  private async fields(q: Q, input: Partial<QuestionInput>, existing?: QuestionRow) {
    const qtype = (input.qtype ?? existing?.qtype) as QType;
    if (!(QTYPES as readonly string[]).includes(qtype)) throw new BadRequestException('Dạng câu hỏi không hợp lệ');
    const plain = plainFields(input, existing);
    const data = normalizeData(qtype, input.data ?? existing?.data, plain.prompt);
    const campaign = input.campaign_id === undefined ? (existing?.campaign_id ?? null) : input.campaign_id;
    if (campaign && !(await q('SELECT 1 FROM hist_campaigns WHERE id = $1', [campaign])).length) throw new BadRequestException('Cuộc kháng chiến không tồn tại');
    return { qtype, ...plain, data, campaign_id: campaign, search_text: searchText(plain.prompt, plain.explanation, dataText(data as Record<string, unknown>)) };
  }

  private async writeLinks(q: Q, id: number, links: LinkInput[]): Promise<void> {
    await q('DELETE FROM hk_question_links WHERE question_id = $1', [id]);
    for (const l of links) await q('INSERT INTO hk_question_links (question_id, ref_type, ref_id) VALUES ($1, $2, $3)', [id, l.ref_type, l.ref_id]);
  }

  private async snapshot(q: Q, row: { id: number }, version: number, by: number | null): Promise<void> {
    const cur = (await q<Record<string, unknown>>(`SELECT qtype, prompt, image_url, video_url, explanation, difficulty, cognitive_level, campaign_id, data FROM hk_questions WHERE id = $1`, [row.id]))[0];
    const links = await q<LinkInput>('SELECT ref_type, ref_id FROM hk_question_links WHERE question_id = $1 ORDER BY ref_type, ref_id', [row.id]);
    await q('INSERT INTO hk_question_versions (question_id, version_no, snapshot, changed_by) VALUES ($1, $2, $3, $4)', [row.id, version, JSON.stringify({ ...cur, links }), by]);
  }

  async create(user: UserRow, input: QuestionInput) {
    const own = authoringScope(user);
    return this.db.tx(async (q) => {
      const f = await this.fields(q, input);
      const links = await checkLinks(q, input.links);
      const id = (await q<{ id: number }>(
        `INSERT INTO hk_questions (scope, school_id, owner_id, qtype, prompt, image_url, video_url, explanation, difficulty, campaign_id, data, search_text, cognitive_level)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
        [own.scope, own.school_id, own.owner_id, f.qtype, f.prompt, f.image_url, f.video_url, f.explanation, f.difficulty, f.campaign_id, JSON.stringify(f.data), f.search_text, f.cognitive_level]))[0].id;
      await this.writeLinks(q, id, links);
      await this.snapshot(q, { id }, 1, user.id);
      return this.view(q, user, await this.load(q, user, id));
    });
  }

  async update(user: UserRow, id: number, input: Partial<QuestionInput>) {
    return this.db.tx(async (q) => {
      const row = await this.load(q, user, id, true);
      if (!canEdit(user, row)) throw new ForbiddenException('Chỉ sửa được câu hỏi do bạn soạn trong kho riêng; hãy sao chép câu hỏi dùng chung về kho của bạn để chỉnh sửa');
      const f = await this.fields(q, input, row);
      const links = input.links === undefined ? undefined : await checkLinks(q, input.links);
      const oldLinks = JSON.stringify(await q('SELECT ref_type, ref_id FROM hk_question_links WHERE question_id = $1 ORDER BY ref_type, ref_id', [id]));
      const changed =
        f.qtype !== row.qtype || f.prompt !== row.prompt || f.image_url !== row.image_url || f.video_url !== row.video_url || f.explanation !== row.explanation || f.difficulty !== row.difficulty || f.cognitive_level !== row.cognitive_level ||
        f.campaign_id !== row.campaign_id || stable(f.data) !== stable(row.data) ||
        (links !== undefined && JSON.stringify([...links].sort((a, b) => a.ref_type.localeCompare(b.ref_type) || a.ref_id - b.ref_id)) !== oldLinks);
      if (changed) {
        const version = row.version_no + 1;
        await q(
          `UPDATE hk_questions SET qtype = $2, prompt = $3, image_url = $4, video_url = $11, explanation = $5, difficulty = $6, campaign_id = $7, data = $8, search_text = $9, version_no = $10, cognitive_level = $12, updated_at = now() WHERE id = $1`,
          [id, f.qtype, f.prompt, f.image_url, f.explanation, f.difficulty, f.campaign_id, JSON.stringify(f.data), f.search_text, version, f.video_url, f.cognitive_level]);
        if (links !== undefined) await this.writeLinks(q, id, links);
        await this.snapshot(q, { id }, version, user.id);
      }
      return this.view(q, user, await this.load(q, user, id));
    });
  }

  async remove(user: UserRow, id: number): Promise<void> {
    await this.db.tx(async (q) => {
      const row = await this.load(q, user, id, true);
      if (!canEdit(user, row)) throw new ForbiddenException('Chỉ xóa được câu hỏi do bạn soạn trong kho riêng');
      const use = await this.usage(q, id);
      if (use.quizzes.length) throw new ConflictException(`Câu hỏi đang nằm trong bộ đề: ${use.quizzes.map((z) => z.title).join(', ')}. Hãy gỡ khỏi bộ đề trước`);
      if (use.lessons) throw new ConflictException('Câu hỏi đang là câu kiểm tra nhanh của một bài học');
      if (use.answers) throw new ConflictException('Câu hỏi đã có học sinh trả lời nên được giữ lại để xem lịch sử làm bài');
      await q('DELETE FROM hk_shares WHERE entity = $1 AND entity_id = $2', ['question', id]);
      await q('DELETE FROM hk_questions WHERE id = $1', [id]);
    });
  }

  /** Sao một câu hỏi sang kho khác (dùng khi duyệt chia sẻ và khi giáo viên chép câu dùng chung về kho riêng) */
  async cloneInto(q: Q, id: number, target: { scope: Scope; school_id: number | null; owner_id: number | null }, by: number | null): Promise<number> {
    const src = (await q<QuestionRow>(`SELECT ${COLUMNS} FROM hk_questions WHERE id = $1`, [id]))[0];
    if (!src) throw notFound('câu hỏi');
    const row = (await q<{ id: number }>(
      `INSERT INTO hk_questions (scope, school_id, owner_id, qtype, prompt, image_url, video_url, explanation, difficulty, campaign_id, data, search_text, cognitive_level)
       SELECT $2, $3, $4, qtype, prompt, image_url, video_url, explanation, difficulty, campaign_id, data, search_text, cognitive_level FROM hk_questions WHERE id = $1 RETURNING id`,
      [id, target.scope, target.school_id, target.owner_id]))[0];
    await q('INSERT INTO hk_question_links (question_id, ref_type, ref_id) SELECT $2, ref_type, ref_id FROM hk_question_links WHERE question_id = $1', [id, row.id]);
    await this.snapshot(q, row, 1, by);
    return row.id;
  }

  async copyToMine(user: UserRow, id: number) {
    const own = authoringScope(user);
    return this.db.tx(async (q) => {
      await this.load(q, user, id);
      const copy = await this.cloneInto(q, id, own, user.id);
      return this.view(q, user, await this.load(q, user, copy));
    });
  }

  // ------------------------------------------------------------------ Excel và PDF (HK.GV.035, 036; 16/11/2026: mẫu theo bố cục file danh sách lớp, xuất PDF)
  /** Tiêu đề cột của file mẫu mới; tên cột cũ vẫn được nhận qua `aliases` */
  private readonly COLS: Column[] = [
    { key: 'qtype', header: 'DẠNG CÂU HỎI *', width: 16, required: true },
    { key: 'prompt', header: 'ĐỀ BÀI *', width: 46, required: true },
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ key: `o${n}`, header: `LỰA CHỌN ${n}`, width: 18 })),
    { key: 'answer', header: 'ĐÁP ÁN *', width: 16, required: true },
    { key: 'explanation', header: 'GIẢI THÍCH', width: 32 },
    { key: 'level', header: 'MỨC ĐỘ', aliases: ['Mức độ (Biết/Hiểu/Vận dụng)', 'Mức độ nhận thức'], width: 12 },
    { key: 'difficulty', header: 'ĐỘ KHÓ', aliases: ['Độ khó (1-3)'], width: 10 },
    { key: 'campaign', header: 'CHỦ ĐỀ', aliases: ['Cuộc kháng chiến'], width: 28 },
    { key: 'image_url', header: 'HÌNH ẢNH (https)', aliases: ['Liên kết hình ảnh (https)', 'Liên kết hình ảnh'], width: 28 },
  ];

  private static readonly TYPE_ALIASES: Record<string, QType> = {
    'mot dap an': 'single', single: 'single', 'nhieu dap an': 'multiple', multiple: 'multiple', 'dung sai': 'truefalse', 'dung/sai': 'truefalse', 'dung / sai': 'truefalse', truefalse: 'truefalse',
    'dien khuyet': 'fill', fill: 'fill', 'sap xep': 'order', 'sap xep thu tu': 'order', order: 'order', 'keo tha ban do': 'map', map: 'map',
  };
  private static readonly DIFFICULTY_ALIASES: Record<string, number> = { '1': 1, de: 1, '2': 2, vua: 2, 'trung binh': 2, '3': 3, kho: 3 };

  /** Trường nhận file của người dùng (tên, mã, địa phương để in phần đầu); quản trị viên tổng dùng kho hệ thống (`null`) */
  private async ownerSchool(user: UserRow) {
    if (user.role === 'root_admin') return null;
    authoringScope(user);
    const row = (await this.db.query<{ name: string; code: string | null; region: string | null; city: string | null; address: string | null; directory_code: string | null; logo_url: string | null }>(
      'SELECT name, school_code AS code, region, city, address, directory_code, logo_url FROM app_schools WHERE id = $1', [user.school_id]))[0];
    if (!row) throw new ForbiddenException('Tài khoản chưa được gán trường');
    return row;
  }

  async template(user: UserRow): Promise<Buffer> {
    const school = await this.ownerSchool(user);
    const campaigns = (await this.db.query<{ title: string }>('SELECT title FROM hist_campaigns ORDER BY sort_order, start_year NULLS LAST, id')).map((c) => c.title);
    return buildQuestionSheet({
      school: school ? { name: school.name, code: school.code, region: school.region, city: school.city, address: school.address } : null,
      author: user.user_code ? `${user.user_code} · ${user.full_name}` : user.full_name,
      campaigns,
      guide: [
        `File mẫu của ${school ? school.name : 'kho hệ thống'}: dòng 2 ghi trường nhận file, đừng sửa dòng này. ${school ? 'Chỉ giáo viên của trường nhập được file; file của trường khác bị từ chối.' : 'Chỉ nhập được vào kho hệ thống.'}`,
        'Mỗi dòng trong bảng là một câu hỏi. DẠNG CÂU HỎI: Một đáp án, Nhiều đáp án, Đúng/sai, Điền khuyết, Sắp xếp (dạng kéo thả lên bản đồ chỉ tạo trên website).',
        'Một đáp án / Nhiều đáp án: điền các lựa chọn vào LỰA CHỌN 1…8; ĐÁP ÁN ghi số thứ tự lựa chọn đúng, ví dụ 2 (một đáp án) hoặc 1,3 (nhiều đáp án).',
        'Đúng/sai: ĐÁP ÁN ghi Đúng hoặc Sai; các ô lựa chọn để trống.',
        'Điền khuyết: ĐỀ BÀI đánh dấu chỗ trống bằng ____ (4 dấu gạch dưới); ĐÁP ÁN ghi đáp án từng chỗ trống theo thứ tự, cách nhau dấu chấm phẩy; nhiều cách viết cùng đúng thì cách nhau dấu |.',
        'Sắp xếp: nhập các mục theo ĐÚNG thứ tự vào LỰA CHỌN 1…8 (hệ thống tự xáo trộn khi hiển thị cho học sinh); ĐÁP ÁN để trống.',
        'MỨC ĐỘ (Công văn 7991/BGDĐT-GDTrH): Biết, Hiểu hoặc Vận dụng; để trống thì lấy theo độ khó. ĐỘ KHÓ: Dễ, Vừa hoặc Khó (để trống là Vừa). CHỦ ĐỀ: chọn cuộc kháng chiến, để trống nếu không gắn.',
        'HÌNH ẢNH: liên kết https của ảnh minh họa (không bắt buộc).',
        'Ví dụ – Một đáp án: ĐỀ BÀI "Ai được giao chức Quốc công Tiết chế thống lĩnh quân đội trong kháng chiến lần thứ hai và thứ ba?"; LỰA CHỌN 1 Trần Quang Khải, LỰA CHỌN 2 Trần Hưng Đạo, LỰA CHỌN 3 Trần Nhật Duật; ĐÁP ÁN 2.',
        'Ví dụ – Nhiều đáp án: ĐỀ BÀI "Những trận thắng nào diễn ra trong kháng chiến lần thứ hai (1285)?"; LỰA CHỌN 1 Hàm Tử, LỰA CHỌN 2 Chương Dương, LỰA CHỌN 3 Vân Đồn; ĐÁP ÁN 1,2.',
        'Ví dụ – Điền khuyết: ĐỀ BÀI "Năm ____, quân dân nhà Trần đánh tan thủy quân Nguyên trên sông ____."; ĐÁP ÁN 1288; Bạch Đằng|Bạch Đằng Giang.',
        'Nhấn "Nhập từ Excel" trên website, chọn file: hệ thống báo lỗi từng dòng để sửa trước khi lưu; câu hỏi được lưu vào kho của người nhập.',
      ],
    });
  }

  private rowToInput(v: Record<string, string>, campaigns: Map<string, number>): QuestionInput {
    const qtype = QuestionService.TYPE_ALIASES[searchText(v.qtype)];
    if (!qtype) throw new BadRequestException('Dạng câu hỏi không nhận ra (Một đáp án, Nhiều đáp án, Đúng/sai, Điền khuyết, Sắp xếp)');
    if (qtype === 'map') throw new BadRequestException('Dạng kéo thả bản đồ chỉ tạo trên giao diện, không nhập từ Excel');
    const opts = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => v[`o${n}`]).filter(Boolean);
    const campaignKey = searchText(v.campaign);
    if (campaignKey && !campaigns.has(campaignKey)) throw new BadRequestException(`Không có chủ đề "${v.campaign}" trong kho lịch sử`);
    const difficulty = v.difficulty ? QuestionService.DIFFICULTY_ALIASES[searchText(v.difficulty)] : 2;
    if (!difficulty) throw new BadRequestException('Độ khó ghi Dễ, Vừa hoặc Khó (hoặc 1, 2, 3)');
    const base = {
      qtype, prompt: v.prompt, explanation: v.explanation || null, image_url: v.image_url || null, campaign_id: campaignKey ? campaigns.get(campaignKey)! : null,
      difficulty,
      cognitive_level: parseLevel(v.level),
    };
    if (Number.isNaN(base.cognitive_level)) throw new BadRequestException('Mức độ ghi Biết, Hiểu hoặc Vận dụng (hoặc 1, 2, 3)');
    const optionList = opts.map((text, i) => ({ id: String.fromCharCode(97 + i), text }));
    const index = (token: string): string => {
      const n = Number(token.trim());
      if (!Number.isInteger(n) || n < 1 || n > opts.length) throw new BadRequestException(`Đáp án "${token}" không khớp số thứ tự lựa chọn (1–${opts.length})`);
      return String.fromCharCode(96 + n);
    };
    if (qtype === 'single') return { ...base, data: { options: optionList, correct: index(v.answer) } };
    if (qtype === 'multiple') return { ...base, data: { options: optionList, correct: v.answer.split(/[,;\s]+/).filter(Boolean).map(index) } };
    if (qtype === 'truefalse') {
      const a = searchText(v.answer);
      if (!['dung', 'true', '1'].includes(a) && !['sai', 'false', '0'].includes(a)) throw new BadRequestException('Đáp án đúng/sai phải ghi Đúng hoặc Sai');
      return { ...base, data: { correct: ['dung', 'true', '1'].includes(a) } };
    }
    if (qtype === 'fill') return { ...base, data: { blanks: v.answer.split(';').map((b) => ({ accept: b.split('|').map((x) => x.trim()).filter(Boolean) })) } };
    return { ...base, data: { items: optionList } };
  }

  private async campaignIndex(): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    for (const c of await this.db.query<{ id: number; title: string; slug: string }>('SELECT id, title, slug FROM hist_campaigns')) { map.set(searchText(c.title), c.id); map.set(c.slug, c.id); }
    return map;
  }

  /** Nhập câu hỏi từ file mẫu: chỉ nhận file mẫu của chính trường người nhập (dòng A2), báo lỗi từng dòng; `commit` mới lưu vào kho của người nhập */
  async importXlsx(user: UserRow, file: UploadedXlsx | undefined, commit: boolean) {
    authoringScope(user);
    const school = await this.ownerSchool(user);
    const rows = await readSheet(checkUpload(file), this.COLS, 'Câu hỏi', false, (sheet) => checkQuestionFile(cellText(sheet.getCell('A2').value), school ? { name: school.name, code: school.code } : null));
    const campaigns = await this.campaignIndex();
    const out: Array<{ row: number; prompt: string; status: 'ok' | 'error' | 'created'; errors: string[]; id?: number }> = [];
    for (const r of rows) {
      const errors: string[] = [];
      let input: QuestionInput | null = null;
      try {
        input = this.rowToInput(r.values, campaigns);
        await this.db.tx((q) => this.fields(q, input!));
      } catch (e) {
        errors.push((e as { response?: { message?: string | string[] }; message: string }).response?.message?.toString() ?? (e as Error).message);
      }
      const entry: { row: number; prompt: string; status: 'ok' | 'error' | 'created'; errors: string[]; id?: number } = { row: r.row, prompt: r.values.prompt, status: errors.length ? 'error' : 'ok', errors };
      if (!errors.length && commit && input) {
        entry.id = (await this.create(user, input)).id;
        entry.status = 'created';
      }
      out.push(entry);
    }
    const bad = out.filter((r) => r.status === 'error').length;
    return { committed: commit, total: out.length, valid: out.length - bad, errors: bad, created: out.filter((r) => r.status === 'created').length, rows: out };
  }

  /**
   * Xuất danh sách câu hỏi đã lọc ra PDF theo thể thức văn bản hành chính (16/11/2026: xuất PDF thay cho Excel), khổ ngang:
   * dạng, đề bài kèm các lựa chọn A, B, C…, đáp án, mức độ, độ khó, chủ đề; cuối văn bản có chỗ ký của người lập.
   */
  async exportPdf(user: UserRow, f: QuestionFilter): Promise<{ buffer: Buffer; filename: string }> {
    const where = await this.filterSql(user, f);
    const rows = await this.db.query<QuestionRow & { campaign_title: string | null }>(
      `SELECT t.id, t.qtype, t.prompt, t.explanation, t.difficulty, t.cognitive_level, t.data, c.title AS campaign_title FROM hk_questions t LEFT JOIN hist_campaigns c ON c.id = t.campaign_id
       WHERE ${where.sql} ORDER BY t.updated_at DESC, t.id DESC LIMIT 1000`, where.params);
    const letter = (i: number) => String.fromCharCode(65 + i);
    const out = rows.map((r) => {
      const d = r.data as Record<string, any>;
      const list = (d.options ?? d.items ?? []) as Array<{ id: string; text: string }>;
      let body = r.prompt, answer = '';
      if (r.qtype === 'single' || r.qtype === 'multiple') {
        body += list.map((o, i) => `\n${letter(i)}. ${o.text}`).join('');
        const want = r.qtype === 'single' ? [String(d.correct)] : ((d.correct ?? []) as string[]);
        answer = list.map((o, i) => (want.includes(o.id) ? letter(i) : '')).filter(Boolean).join(', ');
      } else if (r.qtype === 'truefalse') answer = d.correct ? 'Đúng' : 'Sai';
      else if (r.qtype === 'fill') answer = ((d.blanks ?? []) as Array<{ accept: string[] }>).map((b, i) => `Chỗ ${i + 1}: ${b.accept.join(' / ')}`).join('\n');
      else if (r.qtype === 'order') { body += list.map((o, i) => `\n${i + 1}. ${o.text}`).join(''); answer = 'Theo thứ tự 1 → ' + list.length; }
      else answer = ((d.targets ?? []) as Array<{ label: string }>).map((t) => t.label).join(', ');
      if (r.explanation) body += `\nGiải thích: ${r.explanation}`;
      return { qtype: QTYPE_LABEL[r.qtype], body, answer, level: LEVEL_LABEL[r.cognitive_level] ?? '', difficulty: ['', 'Dễ', 'Vừa', 'Khó'][r.difficulty] ?? '', campaign: r.campaign_title ?? '' };
    });
    const school = await this.ownerSchool(user).catch(() => null);
    const head = school ? { name: school.name, code: school.code, region: school.region, city: school.city, address: school.address, logo: await schoolPdfLogo(this.db, school) } : null;
    const filters = [
      f.store && f.store !== 'all' ? ({ mine: 'kho của tôi', school: 'kho của trường', system: 'kho hệ thống' } as Record<string, string>)[f.store] : null,
      f.q ? `tìm "${f.q}"` : null, f.qtype ? `dạng ${QTYPE_LABEL[f.qtype as QType]?.toLowerCase()}` : null,
      f.level ? `mức độ ${LEVEL_LABEL[f.level]?.toLowerCase()}` : null, f.difficulty ? `độ khó ${['', 'dễ', 'vừa', 'khó'][f.difficulty]}` : null,
      f.campaign_id ? `chủ đề ${(await this.db.query<{ title: string }>('SELECT title FROM hist_campaigns WHERE id = $1', [f.campaign_id]))[0]?.title ?? ''}` : null,
      f.rate ? ({ none: 'chưa có lượt trả lời', low: 'tỉ lệ đúng dưới 50%', mid: 'tỉ lệ đúng 50–79%', high: 'tỉ lệ đúng từ 80%' } as Record<string, string>)[f.rate] : null,
      f.used ? (f.used === 'yes' ? 'đã dùng trong bộ đề' : 'chưa dùng trong bộ đề') : null,
      f.owner ? `người soạn ${f.owner === 'none' ? 'hệ thống' : (await this.db.query<{ full_name: string }>('SELECT full_name FROM app_users WHERE id = $1', [Number(f.owner)]))[0]?.full_name ?? ''}` : null,
    ].filter(Boolean);
    const buffer = await officialPdf({
      title: 'Ngân hàng câu hỏi', footer: school?.code ? `Mã trường ${school.code}` : undefined,
      parts: [{
        school: head, title: 'Ngân hàng câu hỏi', subtitle: 'Môn Lịch sử – Ba lần kháng chiến chống quân xâm lược Mông – Nguyên (thế kỉ XIII)', orientation: 'landscape',
        info: [`Tổng số: ${out.length} câu hỏi${rows.length === 1000 ? ' (tối đa 1000 câu mỗi lần xuất)' : ''}`, ...(filters.length ? [`Lọc theo: ${filters.join(', ')}`] : [])],
        facts: [{ label: 'Người lập', value: user.user_code ? `${user.full_name} (mã ${user.user_code})` : user.full_name }],
        tables: [{
          cols: [{ header: 'Dạng', key: 'qtype', width: 11, align: 'center' }, { header: 'Đề bài và các lựa chọn', key: 'body', width: 60, share: 0.4 }, { header: 'Đáp án', key: 'answer', width: 18 },
            { header: 'Mức độ', key: 'level', width: 9, align: 'center' }, { header: 'Độ khó', key: 'difficulty', width: 8, align: 'center' }, { header: 'Chủ đề', key: 'campaign', width: 18 }],
          rows: out, empty: 'Không có câu hỏi nào khớp bộ lọc.', total: out.length ? `Danh sách có ${out.length} câu hỏi.` : undefined,
        }],
        signers: [{ title: 'Người lập biểu', name: user.full_name }],
      }],
    });
    const day = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10).split('-').reverse().join('-');
    return { buffer, filename: `ngan_hang_cau_hoi_${day}.pdf` };
  }
}
