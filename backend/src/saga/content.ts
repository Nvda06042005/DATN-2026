/**
 * Nội dung một chặng của Hành trình Đông A (cột hk_saga_stages.content): mục tiêu học, 3–5 thẻ kiến thức ngắn, nguồn tham khảo,
 * kịch bản trận đánh (nếu chặng có chiến đấu) và phần tổng kết lịch sử đã kiểm chứng. Hàm thuần: kiểm tra cấu trúc khi lưu, tạo phần gửi cho học sinh.
 * Lời thoại, nhân vật phụ và mọi chỉ số trong trò chơi là phần sáng tạo để phục vụ việc học; dữ kiện lịch sử nằm ở thẻ kiến thức và phần tổng kết, kèm nguồn.
 */
import { BadRequestException } from '@nestjs/common';
import { BdScenario, normalizeBachDang } from './bachdang';
import { normalizeTactics, TacticsScenario } from './tactics';

export interface StageObjective { id: string; text: string }
export interface StageSource { key: string; title: string; publisher: string; url: string | null; note: string | null }
export const CARD_KINDS = ['who', 'where', 'when', 'why', 'how'] as const;
export type CardKind = (typeof CARD_KINDS)[number];
export const CARD_KIND_LABEL: Record<CardKind, string> = { who: 'Nhân vật', where: 'Địa điểm', when: 'Mốc thời gian', why: 'Nguyên nhân – kết quả', how: 'Diễn biến' };
/**
 * Câu điền chỗ trống của thẻ kiến thức (migration 097). Trò "Khắc ấn Binh thư" dùng nó đã gỡ (13/12/2026 khỏi giao diện, 14/12/2026 khỏi máy chủ);
 * nay câu này là câu hỏi của bài quiz tổng ở bước 2 và Thách đấu (`cardQuizzes`), chỉ ở máy chủ – thẻ gửi cho học sinh không kèm câu này.
 * Phần "Bắt lỗi Rồng Con" (`slip`, migration 099) đã xóa khỏi dữ liệu ở migration 111 (14/12/2026, người dùng yêu cầu).
 */
export interface CardSeal { before: string; after: string; options: Array<{ id: string; text: string }>; correct: string }
/** `pic`: mã tranh của website cho thẻ (cùng bộ mã với câu chuyện ở bước 1) */
export interface StageCard { id: string; kind: CardKind; title: string; body: string; facts: Array<{ label: string; value: string }>; objective: string; source: string; art: string | null; pic?: string | null; seal?: CardSeal | null }
export interface StageDebrief { title: string; paragraphs: string[]; sources: string[]; fiction: string }
/**
 * Trận chỉ có trên tranh (migration 118, 01/01/2027, người dùng: "bốn bước theo ảnh này áp dụng hết cho toàn bộ 13 chặng"): chặng không có trận theo lượt /
 * Bạch Đằng kiểu cũ vẫn có trận của game 2D ở bước 3 (frontend/lib/topdown-chapters.ts). `chapters`: các chương của game tính là trận của chặng.
 */
export interface TopdownBattle { mode: 'topdown'; title: string; chapters: number[] }
export type BattleScenario = TacticsScenario | BdScenario | TopdownBattle;
/**
 * Bước 1 · Nghe kể chuyện (30/11/2026): Rồng Con (01/12/2026 thay cậu bé Sửu Nhi) chào rồi kể "nguồn gốc" của chặng theo từng trang có tranh minh họa của website.
 * `art` là mã tranh phía giao diện (citadel, tran-thu-do, vua-tran…); `source` ghi tài liệu gốc, `fiction` ghi phần lời thoại sáng tạo.
 */
export interface StoryPage { title: string; text: string; art: string | null }
export interface StageStory { greeting: string; pages: StoryPage[]; source: string; fiction: string }
/**
 * Câu hỏi trong video / bài đọc của bước 1 (09/12/2026, người dùng: "video đó có sự tương tác là cho 3-5 câu hỏi ... kiểu dạng như trắc nghiệm"):
 * hiện ngay sau trang `page` (đếm từ 1) của câu chuyện; đáp án lấy từ chính trang đó. `correct` và `explain` chỉ ở máy chủ.
 */
/** `objective`: mục tiêu bài học của câu (migration 109) – trang kết quả gộp vào mức nắm của mục tiêu đó */
export interface StoryCheck { id: string; page: number; prompt: string; options: Array<{ id: string; text: string }>; correct: string; explain: string; objective?: string }
/**
 * Một sự kiện của trò "Xếp diễn biến" (bước 3, 09/12/2026, người dùng chọn thay phần trả lời trắc nghiệm): danh sách theo đúng thứ tự thời gian,
 * thứ tự chỉ ở máy chủ; `when` (mốc thời gian, có thể trống) chỉ gửi về khi em đã đặt đúng sự kiện.
 */
export interface TimelineEvent { id: string; text: string; when: string | null }
export interface StageContent {
  objectives: StageObjective[]; cards: StageCard[]; sources: StageSource[];
  battle: BattleScenario | null; debrief: StageDebrief;
  /** Câu chuyện "nguồn gốc" của bước 1 (30/11/2026); chặng chưa có thì dùng tóm tắt của chặng (storyView) */
  story?: StageStory;
  /** 3 – 5 câu hỏi trong video Rồng Con kể chuyện / bài đọc từng trang (09/12/2026) */
  checks?: StoryCheck[];
  /** Các sự kiện của trò Xếp diễn biến ở bước 3 (09/12/2026) */
  timeline?: TimelineEvent[];
  /** Mục tiêu bài học mà trò Xếp diễn biến kiểm tra (migration 109; chưa có thì là mục tiêu đầu) */
  timeline_objective?: string;
}

const bad = (m: string): never => { throw new BadRequestException(m); };
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
const KEY = /^[a-z0-9-]{1,30}$/;
const text = (v: unknown, label: string, max: number): string => {
  if (typeof v !== 'string' || !v.trim()) return bad(`${label} không được để trống`);
  return v.trim().length > max ? bad(`${label} tối đa ${max} ký tự`) : v.trim();
};
const list = (v: unknown, label: string, min: number, max: number): any[] => (Array.isArray(v) && v.length >= min && v.length <= max ? v : bad(`${label}: cần từ ${min} đến ${max} mục`));
const unique = (keys: string[], label: string): void => { if (new Set(keys).size !== keys.length) bad(`${label}: mã bị trùng`); };

/** Trận trên tranh: tên trận và 1 – 2 chương (1 – 12) của game 2D */
export function normalizeTopdown(raw: Record<string, any>): TopdownBattle {
  const chapters = list(raw.chapters, 'Trận trên tranh: chương', 1, 2).map((n, i) => (Number.isInteger(n) && n >= 1 && n <= 12 ? Number(n) : bad(`Trận trên tranh: chương ${i + 1} phải từ 1 đến 12`)));
  unique(chapters.map(String), 'Trận trên tranh: chương');
  return { mode: 'topdown', title: text(raw.title, 'Trận trên tranh: tên trận', 80), chapters };
}

function normalizeSeal(raw: unknown, label: string): CardSeal | null {
  if (raw === undefined || raw === null) return null;
  const s = isObj(raw) ? raw : bad(`${label}: câu điền không hợp lệ`);
  const options = list(s.options, `${label}: lựa chọn của câu điền`, 3, 4).map((o, i) => ({ id: KEY.test(String(o?.id)) ? String(o.id) : bad(`${label}: mã lựa chọn ${i + 1} không hợp lệ`), text: text(o?.text, `${label}: lựa chọn ${i + 1}`, 60) }));
  unique(options.map((o) => o.id), `${label}: lựa chọn`);
  const part = (v: unknown): string => (typeof v === 'string' && v.length <= 160 ? v : bad(`${label}: câu điền quá dài hoặc thiếu`));
  return { before: part(s.before), after: part(s.after), options, correct: options.some((o) => o.id === s.correct) ? String(s.correct) : bad(`${label}: đáp án của câu điền không nằm trong lựa chọn`) };
}

/** Kiểm tra và chuẩn hóa toàn bộ nội dung một chặng; ném 400 kèm thông báo tiếng Việt khi sai cấu trúc */
export function normalizeStage(raw: unknown): StageContent {
  if (!isObj(raw)) return bad('Nội dung chặng không hợp lệ');
  const objectives: StageObjective[] = list(raw.objectives, 'Mục tiêu học', 2, 4).map((o, i) => ({ id: KEY.test(String(o?.id)) ? String(o.id) : bad(`Mục tiêu ${i + 1}: mã không hợp lệ`), text: text(o?.text, `Mục tiêu ${i + 1}`, 200) }));
  unique(objectives.map((o) => o.id), 'Mục tiêu học');
  const sources: StageSource[] = list(raw.sources, 'Nguồn tham khảo', 1, 6).map((s, i) => {
    const url = s?.url ? text(s.url, `Nguồn ${i + 1}: liên kết`, 500) : null;
    if (url && !/^https:\/\//.test(url)) bad(`Nguồn ${i + 1}: liên kết phải bắt đầu bằng https://`);
    return { key: KEY.test(String(s?.key)) ? String(s.key) : bad(`Nguồn ${i + 1}: mã không hợp lệ`), title: text(s?.title, `Nguồn ${i + 1}: tên tài liệu`, 200), publisher: text(s?.publisher, `Nguồn ${i + 1}: tác giả / cơ quan`, 160), url, note: s?.note ? text(s.note, `Nguồn ${i + 1}: ghi chú`, 300) : null };
  });
  unique(sources.map((s) => s.key), 'Nguồn tham khảo');
  const hasObjective = (id: unknown, label: string): string => (objectives.some((o) => o.id === id) ? String(id) : bad(`${label}: mục tiêu "${id}" không có trong chặng`));
  const hasSource = (key: unknown, label: string): string => (sources.some((s) => s.key === key) ? String(key) : bad(`${label}: nguồn "${key}" không có trong chặng`));
  const cards: StageCard[] = list(raw.cards, 'Thẻ kiến thức', 3, 5).map((c, i) => ({
    id: KEY.test(String(c?.id)) ? String(c.id) : `c${i + 1}`, kind: (CARD_KINDS as readonly string[]).includes(c?.kind) ? (c.kind as CardKind) : bad(`Thẻ ${i + 1}: loại thẻ không hợp lệ`),
    title: text(c?.title, `Thẻ ${i + 1}: tiêu đề`, 80), body: text(c?.body, `Thẻ ${i + 1}: nội dung`, 520),
    facts: (Array.isArray(c?.facts) ? c.facts : []).slice(0, 4).map((f: any) => ({ label: text(f?.label, 'Nhãn dữ kiện', 30), value: text(f?.value, 'Dữ kiện', 80) })),
    objective: hasObjective(c?.objective, `Thẻ ${i + 1}`), source: hasSource(c?.source, `Thẻ ${i + 1}`), art: c?.art ? text(c.art, 'Hình minh họa', 30) : null,
    ...(c?.pic ? { pic: KEY.test(String(c.pic)) ? String(c.pic) : bad(`Thẻ ${i + 1}: mã tranh không hợp lệ`) } : {}), ...(c?.seal ? { seal: normalizeSeal(c.seal, `Thẻ ${i + 1}`) } : {}),
  }));
  unique(cards.map((c) => c.id), 'Thẻ kiến thức');
  for (const o of objectives) if (!cards.some((c) => c.objective === o.id)) bad(`Mục tiêu "${o.text}" chưa có thẻ kiến thức nào`);
  let battle: BattleScenario | null = null;
  if (raw.battle) {
    battle = raw.battle.mode === 'bachdang' ? normalizeBachDang(raw.battle) : raw.battle.mode === 'tactics' ? normalizeTactics(raw.battle)
      : raw.battle.mode === 'topdown' ? normalizeTopdown(raw.battle) : bad('Kiểu trận đánh không hợp lệ');
  }
  const d = isObj(raw.debrief) ? raw.debrief : bad('Thiếu phần tổng kết lịch sử');
  const debrief: StageDebrief = {
    title: text(d.title, 'Tổng kết: tiêu đề', 100), paragraphs: list(d.paragraphs, 'Tổng kết', 2, 6).map((p, i) => text(p, `Tổng kết: đoạn ${i + 1}`, 700)),
    sources: list(d.sources, 'Tổng kết: nguồn', 1, 6).map((k) => hasSource(k, 'Tổng kết')), fiction: text(d.fiction, 'Tổng kết: ghi chú phần sáng tạo', 400),
  };
  let story: StageStory | null = null;
  if (raw.story !== undefined && raw.story !== null) {
    const s = isObj(raw.story) ? raw.story : bad('Câu chuyện không hợp lệ');
    story = {
      greeting: text(s.greeting, 'Câu chuyện: lời chào', 300),
      pages: list(s.pages, 'Câu chuyện: trang', 1, 8).map((p, i) => ({
        title: text(p?.title, `Câu chuyện: tiêu đề trang ${i + 1}`, 80), text: text(p?.text, `Câu chuyện: nội dung trang ${i + 1}`, 900),
        art: p?.art ? (KEY.test(String(p.art)) ? String(p.art) : bad(`Câu chuyện: mã tranh trang ${i + 1} không hợp lệ`)) : null,
      })),
      source: text(s.source, 'Câu chuyện: nguồn', 300), fiction: text(s.fiction, 'Câu chuyện: ghi chú phần sáng tạo', 300),
    };
  }
  let checks: StoryCheck[] | null = null;
  if (raw.checks !== undefined && raw.checks !== null) {
    const pages = story?.pages.length ?? 1;
    checks = list(raw.checks, 'Câu hỏi trong video', 3, 5).map((c, i) => {
      const label = `Câu hỏi trong video ${i + 1}`;
      const options = list(c?.options, `${label}: lựa chọn`, 3, 4).map((o, k) => ({ id: KEY.test(String(o?.id)) ? String(o.id) : bad(`${label}: mã lựa chọn ${k + 1} không hợp lệ`), text: text(o?.text, `${label}: lựa chọn ${k + 1}`, 90) }));
      unique(options.map((o) => o.id), `${label}: lựa chọn`);
      const page = Number(c?.page);
      return {
        id: KEY.test(String(c?.id)) ? String(c.id) : bad(`${label}: mã không hợp lệ`),
        page: Number.isInteger(page) && page >= 1 && page <= pages ? page : bad(`${label}: trang phải từ 1 đến ${pages}`),
        prompt: text(c?.prompt, `${label}: câu hỏi`, 200), options,
        correct: options.some((o) => o.id === c?.correct) ? String(c.correct) : bad(`${label}: đáp án không nằm trong lựa chọn`),
        explain: text(c?.explain, `${label}: lời giải thích`, 300),
      };
    });
    unique(checks.map((c) => c.id), 'Câu hỏi trong video');
  }
  let timeline: TimelineEvent[] | null = null;
  if (raw.timeline !== undefined && raw.timeline !== null) {
    timeline = list(raw.timeline, 'Xếp diễn biến', 4, 8).map((e, i) => ({
      id: KEY.test(String(e?.id)) ? String(e.id) : bad(`Sự kiện ${i + 1}: mã không hợp lệ`),
      text: text(e?.text, `Sự kiện ${i + 1}`, 110), when: e?.when ? text(e.when, `Sự kiện ${i + 1}: mốc thời gian`, 40) : null,
    }));
    unique(timeline.map((e) => e.id), 'Xếp diễn biến');
  }
  return { objectives, cards, sources, battle, debrief, ...(story ? { story } : {}), ...(checks ? { checks } : {}), ...(timeline ? { timeline } : {}) };
}

/** Câu hỏi trong video gửi cho học sinh: không có đáp án, không có lời giải thích (máy chủ gửi khi em đã trả lời) */
export function checksView(c: StageContent): Array<Pick<StoryCheck, 'id' | 'page' | 'prompt' | 'options'>> {
  return (Array.isArray(c.checks) ? c.checks : []).map((x) => ({ id: x.id, page: x.page, prompt: x.prompt, options: x.options.map((o) => ({ id: o.id, text: o.text })) }));
}

/** Từ quá thông dụng, không dùng để dò câu có đáp án */
const LINE_STOP = new Set(['và', 'của', 'là', 'có', 'các', 'những', 'một', 'được', 'cho', 'với', 'đã', 'thì', 'mà', 'để', 'trong', 'khi', 'này', 'đó', 'em', 'ai', 'gì', 'nào', 'sao', 'vì', 'ra', 'vào', 'lên', 'không', 'làm', 'thế', 'bằng', 'cách', 'như', 'từ', 'đến', 'tới', 'ở', 'ta']);
const lineWords = (s: string): Set<string> => new Set(s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !LINE_STOP.has(w)));

/**
 * Câu của câu chuyện chứa đáp án một câu hỏi trong video (12/12/2026, người dùng: "chọn sai thì tua lại câu nào sai cho người dùng nghe lại và làm lại"):
 * câu trong trang `check.page` có nhiều từ chung nhất với đáp án đúng (nặng gấp đôi) và với câu hỏi. Video tua về câu này, bản đọc tô vàng câu này.
 * Tách câu giống phụ đề của video (`splitSentences` trong frontend/lib/story-voice.ts). Không tìm được thì trả null (video phát lại cả trang).
 */
export function answerLine(c: StageContent, check: StoryCheck): string | null {
  const page = c.story?.pages[check.page - 1];
  if (!page) return null;
  const sentences = (page.text.match(/[^.!?…]+(?:[.!?…]+["”’)\]]*|$)\s*/g) ?? [page.text]).map((s) => s.trim()).filter(Boolean);
  const want = lineWords(check.options.find((o) => o.id === check.correct)?.text ?? '');
  const ask = lineWords(check.prompt);
  let best: string | null = null;
  let top = 0;
  for (const s of sentences) {
    const w = lineWords(s);
    let score = 0;
    want.forEach((x) => { if (w.has(x)) score += 2; });
    ask.forEach((x) => { if (w.has(x)) score += 1; });
    if (score > top) { top = score; best = s; }
  }
  return best;
}

/** Câu chuyện gửi cho bước 1: chặng có `story` thì dùng nguyên văn, chưa có thì Rồng Con kể tóm tắt của chặng */
export function storyView(c: StageContent, stage: { title: string; summary: string; date_label: string }): StageStory & { fallback: boolean } {
  if (c.story) return { ...c.story, fallback: false };
  return {
    greeting: `Xin chào! Tớ là Rồng Con. Chặng “${stage.title}” sắp bắt đầu, nghe tớ kể chuyện nhé!`,
    pages: [{ title: `${stage.title} · ${stage.date_label}`, text: stage.summary, art: null }],
    source: 'Tóm tắt của chặng (dữ kiện và nguồn ghi ở thẻ kiến thức)', fiction: 'Rồng Con và lời chào là nhân vật, lời thoại sáng tạo của trò chơi.', fallback: true,
  };
}

/** Loại thẻ kiến thức */
export const LORE_TAG: Record<CardKind, string> = { who: 'Nhân vật', where: 'Địa thế', when: 'Thời cơ', why: 'Thế trận', how: 'Kế sách' };

/**
 * Thẻ kiến thức gửi cho học sinh (đọc lại ở trang kết quả), kèm nguồn đầy đủ để bấm "Xem nguồn". Chỉ chép đúng các trường cần đọc:
 * câu điền (`seal`, là câu hỏi của quiz tổng) không gửi đi (14/12/2026).
 */
export function lessonView(c: StageContent): Record<string, unknown> {
  const source = (key: string): StageSource | null => c.sources.find((s) => s.key === key) ?? null;
  return {
    objectives: c.objectives,
    cards: c.cards.map((card) => ({
      id: card.id, kind: card.kind, title: card.title, body: card.body, facts: card.facts, objective: card.objective, art: card.art, pic: card.pic ?? null,
      kind_label: CARD_KIND_LABEL[card.kind], tag: LORE_TAG[card.kind], objective_text: c.objectives.find((o) => o.id === card.objective)?.text ?? null, source: source(card.source),
    })),
    sources: c.sources,
  };
}

/**
 * Sao kiến thức của chặng, tính theo độ chính xác của bài quiz tổng ở bước 2 (09/12/2026; trước đó là phần trả lời câu hỏi 10 giây mỗi câu):
 * từ 95% trở lên: 3 sao; từ 75%: 2 sao; còn lại 1 sao.
 */
export function councilStars(accuracy: number): number {
  if (accuracy <= 0) return 0;
  return accuracy >= 95 ? 3 : accuracy >= 75 ? 2 : 1;
}

/** Một câu trắc nghiệm lấy từ thẻ kiến thức của chặng (dùng khi đã hỏi hết câu trong kho của chặng, và ở Thách đấu) */
export interface CardQuiz { key: string; card: string; prompt: string; options: Array<{ id: string; text: string }>; correct: string; explanation: string; objective: string; source: string }

/**
 * Câu hỏi lấy từ thẻ kiến thức em vừa học ở bước 2: chính câu điền chỗ trống (`seal`) của thẻ, nên đã được rà cùng nội dung thẻ.
 * Trước 04/12/2026 là câu "Dữ kiện X nằm trong thẻ nào?", bắt nhớ vị trí chữ chứ không hỏi lịch sử.
 */
export function cardQuizzes(c: StageContent): CardQuiz[] {
  return c.cards.flatMap((card) => (card.seal ? [{
    key: card.id, card: card.id,
    prompt: `Điền vào chỗ trống: ${card.seal.before}____${card.seal.after}`,
    options: card.seal.options, correct: card.seal.correct,
    explanation: `Thẻ “${card.title}”: ${card.body.length > 260 ? `${card.body.slice(0, 259)}…` : card.body}`,
    objective: card.objective, source: card.source,
  }] : []));
}
