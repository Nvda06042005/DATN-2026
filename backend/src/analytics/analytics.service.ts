/**
 * Thống kê và báo cáo (Sprint 10): bảng điều khiển lớp, tiến độ từng học sinh, báo cáo theo chủ đề, học sinh cần hỗ trợ, so sánh lớp (HK.GV.066–070); tổng quan, mức độ sử dụng,
 * kết quả theo khối / lớp / giáo viên, sử dụng AI, hồ sơ học sinh của trường (HK.QT.006–009, 033, 047); thống kê toàn hệ thống, hoạt động, AI và nội dung (HK.AD.006–009).
 * Chỉ đọc dữ liệu đã có (lượt làm bài, tiến độ nút, sự kiện học tập, thi đấu, hội thoại AI). Phạm vi: giáo viên chỉ thấy lớp mình dạy, quản trị viên trường chỉ thấy trường mình,
 * quản trị tổng thấy tất cả. Mọi số liệu theo ngày dùng giờ Việt Nam.
 */
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { notFound } from '../content/access';
import { together } from '../database/batch';
import { DatabaseService, Q, UserRow } from '../database/database.service';
import { activeJourneys, nodesWithState } from '../student/progress';
import { PdfSchool, schoolPdfLogo } from '../admin/pdf';
import { RecoService, RecoSettings } from './reco.service';
import { byType, topicStats, TopicRow } from './topics';

const WINDOW = '(cj.starts_at IS NULL OR cj.starts_at <= now()) AND (cj.ends_at IS NULL OR cj.ends_at > now())';
const VN = "'Asia/Ho_Chi_Minh'";
const ACTIVITY = ['node_complete', 'lesson_complete', 'attempt_finish', 'battle_finish', 'minigame_finish'];
export const EVENT_LABEL: Record<string, string> = {
  node_complete: 'Hoàn thành một nút', lesson_complete: 'Đọc xong bài học', lesson_check: 'Làm câu kiểm tra nhanh', attempt_start: 'Bắt đầu làm bài', attempt_finish: 'Làm xong bài',
  answer: 'Trả lời câu hỏi', battle_start: 'Vào trận mô phỏng', battle_finish: 'Kết thúc trận mô phỏng', minigame_start: 'Bắt đầu mini-game', minigame_finish: 'Xong mini-game',
  view_library: 'Xem thư viện', view_timeline: 'Xem dòng thời gian', view_map: 'Xem bản đồ', view_source: 'Đọc tư liệu', view_lesson: 'Mở bài học', view_listen: 'Nghe kể chuyện', view_guide: 'Xem cẩm nang', search: 'Tìm kiếm',
  view_battle_animation: 'Xem hoạt ảnh trận đánh',
};
const num = (v: unknown): number => Number(v ?? 0);
const pct = (a: number, b: number): number | null => (b ? Math.round((a / b) * 100) : null);
const avg = (list: number[]): number | null => (list.length ? Math.round(list.reduce((n, x) => n + x, 0) / list.length) : null);
/** Ngày theo giờ Việt Nam dạng YYYY-MM-DD → mốc thời gian đầu/cuối ngày */
const startOf = (d?: string): string | undefined => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T00:00:00+07:00` : undefined);
const endOf = (d?: string): string | undefined => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T23:59:59.999+07:00` : undefined);

export interface Period { from?: string; to?: string }
const DAY_MS = 86_400_000;
/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD */
const vnToday = (): string => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
/** Ngày có thật dạng YYYY-MM-DD (30/02 bị từ chối: Date.parse cho ra 02/03) */
const isDay = (d: unknown): d is string => {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = Date.parse(`${d}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === d;
};
/** Khoảng thống kê dài nhất: cả một năm học */
export const MAX_RANGE_DAYS = 366;
/**
 * Khoảng ngày chọn trên lịch của trang thống kê (26/12/2026, người dùng: "cho chọn lịch chứ không phải 30 ngày không"): từ ngày và đến ngày dạng YYYY-MM-DD
 * theo giờ Việt Nam, gồm cả hai ngày; đến ngày sau hôm nay thì tính tới hôm nay; tối đa 366 ngày. Không gửi ngày nào → null (dùng số ngày gần nhất như trước).
 * `start` là 00:00 của ngày đầu, `end` là 00:00 của ngày sau ngày cuối: lọc nửa mở [start, end).
 */
export function dayRange(period: Period): { from: string; to: string; days: number; start: string; end: string } | null {
  if (!period.from && !period.to) return null;
  if (!isDay(period.from) || !isDay(period.to)) throw new BadRequestException('Chọn đủ từ ngày và đến ngày (YYYY-MM-DD)');
  const today = vnToday();
  const from = period.from, to = period.to > today ? today : period.to;
  if (from > to) throw new BadRequestException(from > today ? 'Khoảng thời gian chưa bắt đầu' : 'Từ ngày phải trước hoặc trùng đến ngày');
  const days = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
  if (days > MAX_RANGE_DAYS) throw new BadRequestException(`Chọn tối đa ${MAX_RANGE_DAYS} ngày`);
  return { from, to, days, start: `${from}T00:00:00+07:00`, end: `${addDays(to, 1)}T00:00:00+07:00` };
}
/** Khoảng của khung "Chỉ số tổng quan" và các danh sách "Cần chú ý": khoảng đã chọn, không chọn thì 30 ngày gần nhất */
const rangeOr30 = (period: Period) => dayRange(period) ?? dayRange({ from: addDays(vnToday(), -29), to: vnToday() })!;
/** Học sinh đang có tài khoản (chưa xóa, chưa khóa); `school` là tham số mã trường của quản trị trường (vd. '$3'), không có thì cả hệ thống */
const pupilsSql = (school: string | null): string =>
  `SELECT u.id, u.school_id FROM app_users u WHERE u.role = 'student' AND u.deleted_at IS NULL AND u.is_active = 1${school ? ` AND u.school_id = ${school}` : ''}`;
/**
 * Học sinh đang có tài khoản của các lớp `param` (tham số mảng mã lớp, vd. '$3'), cùng cột với pupilsSql; một em ở hai lớp chỉ tính một lần
 * (27/12/2026, lần 10: trang tổng quan "Thống kê lớp" của giáo viên).
 */
const classPupilsSql = (param: string): string =>
  `SELECT DISTINCT u.id, u.school_id FROM app_class_members m JOIN app_users u ON u.id = m.user_id AND u.role = 'student' AND u.deleted_at IS NULL AND u.is_active = 1 WHERE m.class_id = ANY(${param}::int[])`;
/** Khoảng dài hơn số ngày này thì biểu đồ gom theo tuần bắt đầu thứ Hai (như DAILY_MAX_DAYS của lib/dashboard-trend.ts phía giao diện) */
const DAILY_MAX_DAYS = 92;
/** Danh sách mở từ trang tổng quan "Thống kê lớp": bấm một số liệu, hoặc "Xem tên" ở mục Cần chú ý (27/12/2026, lần 10) */
export const CLASS_DETAIL_KINDS = ['students', 'active_today', 'active_7', 'idle_students', 'low_score'] as const;
/** Một mốc của biểu đồ trang tổng quan "Thống kê lớp": ngày, hoặc tuần (ngày thứ Hai) khi khoảng dài */
export interface ClassTrendPoint { bucket: string; users: number; lessons: number; quizzes: number; battles: number; rooms: number; questions: number }
/**
 * Mốc xếp mức điểm quiz tổng (27/12/2026): mốc điểm 8,0 / 6,5 / 5,0 của mức Tốt / Khá / Đạt ở Điều 9 Thông tư 22/2021/TT-BGDĐT.
 * Thông tư xếp mức theo điểm trung bình nhiều môn; ở đây chỉ mượn mốc điểm để xếp một điểm quiz tổng.
 */
export const QUIZ_LEVELS = { tot: 8, kha: 6.5, dat: 5 } as const;
/**
 * Điểm quiz tổng thang 10 của từng học sinh trong khoảng [$1, $2) (CTE `best`, `quiz`; cần CTE `pupils`): mỗi chặng lấy lượt cao nhất
 * (quiz tổng cho 3 lượt, tính điểm cao nhất), trung bình các chặng em làm trong khoảng, chia 10, làm tròn một chữ số thập phân như điểm trung bình môn.
 */
const QUIZ_CTE = `best AS (
    SELECT e.user_id, e.ref_id, max((e.value->>'percent')::numeric) AS best
    FROM hk_events e JOIN pupils pu ON pu.id = e.user_id
    WHERE e.event = 'attempt_finish' AND e.ref_type = 'saga_stage' AND jsonb_typeof(e.value->'percent') = 'number'
      AND e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz
    GROUP BY e.user_id, e.ref_id
  ), quiz AS (SELECT user_id, round(avg(best) / 10, 1) AS score, count(*)::int AS quizzes FROM best GROUP BY user_id)`;
interface SummaryRow {
  students: number; learners: number; stages: number; done_end: number; done_start: number; finished_all: number; parts: Array<{ part: number; stages: number; students: number }>;
  quiz_students: number; quiz_avg: number | null; tot: number; kha: number; dat: number; chua_dat: number; questions: number; answers: number; refused: number;
  schools?: number; idle_schools?: number;
}
export interface StudentAiProfile {
  has_activity: boolean;
  student: { id: number; full_name: string; grade: number | null; school_id: number | null };
  stats: {
    xp: number; level: number; streak_current: number; daily_goal: number;
    progress: number | null; nodes_done: number; nodes_total: number;
    avg_percent: number | null; attempts: number; answered: number; correct: number; accuracy: number | null;
    study_minutes: number; active_days: number; last_active_at: string | null; days_idle: number | null;
  };
  current_journey: {
    title: string | null;
    next_node: { journey_id: number; journey_title: string; node_id: number; title: string; kind: string } | null;
    review_nodes: Array<{ id: number; title: string; kind: string; best_percent: number; stars: number }>;
  };
  topics: { strong: TopicRow[]; weak: TopicRow[]; all: TopicRow[] };
  recent_wrong_questions: Array<{ question_id: number; prompt: string; difficulty: number; wrong_count: number; last_wrong_at: string; campaign_title: string | null }>;
  upcoming_assignments: Array<{ assignment_id: number; title: string; class_name: string; due_at: string; days_left: number; weak_topics: Array<{ type: string; id: number; name: string; percent: number }> }>;
  ai_history: { questions_30d: number; recent_questions: string[] };
}
export interface ClassInfo { id: number; name: string; grade: number | null; school_id: number; school_name: string; year_label: string | null; is_active: boolean; teachers: string | null; teacher_ids: number[]; students: number }
/** Một dòng của bảng theo từng lớp ("Lớp và học sinh", "Thống kê lớp"; 27/12/2026) */
export interface ClassOverviewRow {
  id: number; name: string; grade: number | null; school_name: string; year_label: string | null; teachers: string | null;
  students: number; learners: number; idle: number; progress: number | null; quiz_students: number; quiz_avg: number | null; low_score: number;
}
/** Một học sinh trong danh sách mở từ bảng theo từng lớp (27/12/2026) */
export interface ClassStudentRow {
  id: number; full_name: string; user_code: string | null; stages_done: number; quiz_score: number | null; quizzes: number; learned: boolean; last_activity: string | null;
}
/** Số em ở từng mức điểm quiz tổng theo mốc QUIZ_LEVELS ("Kết quả học tập", 27/12/2026, lần 5) */
export interface ResultLevels { tot: number; kha: number; dat: number; chua_dat: number }
/** Số liệu "Kết quả học tập" của một nhóm học sinh: cả trường, một lớp, một khối hoặc các lớp của một giáo viên */
export interface ResultMeasure { students: number; learners: number; progress: number | null; quiz_students: number; quiz_avg: number | null; levels: ResultLevels }
/** Một dòng của bảng so sánh: `sub` là giáo viên phụ trách (theo lớp) hoặc tên các lớp (theo khối, theo giáo viên); nhóm chưa có điểm không có hạng */
export interface ResultRow extends ResultMeasure { key: string; label: string; sub: string | null; classes: number; rank: number | null }
/** Điểm quiz tổng của một chặng: trung bình lượt cao nhất của các em làm quiz tổng chặng đó trong khoảng, thang 10 */
export interface ResultStage { id: number; title: string; part: number | null; position: number; quiz_students: number; quiz_avg: number | null }
/** Một câu của quiz tổng học sinh hay trả lời sai */
export interface ResultItem { id: number; prompt: string; stage_title: string; answers: number; correct: number; percent: number }
export interface ResultsOverview {
  from: string; to: string; days: number; by: 'class' | 'grade' | 'teacher'; stages: number; classes: number; min_answers: number;
  school: ResultMeasure; groups: ResultRow[]; by_stage: ResultStage[]; hard_items: ResultItem[];
}
/** Câu của quiz tổng cần ít nhất chừng này lượt trả lời trong khoảng mới được xét "hay trả lời sai" */
export const RESULT_MIN_ANSWERS = 5;
/** Số câu "hay trả lời sai" hiện ra */
const RESULT_HARD_ITEMS = 5;
/** Lý do Trợ lý học tập chưa trả lời được (hk_ai_messages.refusal_reason) */
const REFUSAL_KEYS = ['out_of_scope', 'unsafe', 'quota', 'not_configured'] as const;
interface UsageOverviewRow {
  students: number; learners: number; daily: Array<{ day: string; students: number }>; weekly: Array<{ week: string; students: number }>;
  stories: number; quizzes: number; battles: number; stages_done: number; duels: number; live_rooms: number;
  askers: number; questions: number; answered: number; refused: number; reported: number;
  out_of_scope: number; unsafe: number; quota: number; not_configured: number;
}
export interface StudentStat {
  id: number; full_name: string; user_code: string | null; email: string | null; progress: number | null; nodes_done: number; nodes_total: number; xp: number; level: number; streak: number;
  avg_percent: number | null; attempts: number; answered: number; correct: number; accuracy: number | null; study_minutes: number; last_active_at: string | null; active_days: number;
  /** Hành trình Đông A: tổng sao các chặng (tối đa 3 mỗi chặng) và số thẻ nhân vật đã mở */
  stars: number; cards: number;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly db: DatabaseService, private readonly reco: RecoService) {}

  // ---------------------------------------------------------------------- phạm vi
  async classes(user: UserRow): Promise<ClassInfo[]> {
    const params: unknown[] = [];
    let where = 'TRUE';
    if (user.role === 'teacher') { params.push(user.id); where = 'c.id IN (SELECT class_id FROM app_current_class_teachers WHERE teacher_id = $1)'; }
    else if (user.role === 'school_admin') { params.push(user.school_id); where = 'c.school_id = $1'; }
    else if (user.role !== 'root_admin') throw new ForbiddenException('Không có quyền xem báo cáo lớp');
    return this.db.query<ClassInfo>(
      `SELECT c.id, c.name, c.grade, c.school_id, s.name AS school_name, y.label AS year_label, c.is_active,
              (SELECT string_agg(u.full_name, ', ' ORDER BY u.full_name) FROM app_current_class_teachers t JOIN app_users u ON u.id = t.teacher_id WHERE t.class_id = c.id) AS teachers,
              COALESCE((SELECT array_agg(t.teacher_id) FROM app_current_class_teachers t WHERE t.class_id = c.id), '{}') AS teacher_ids,
              (SELECT count(*)::int FROM app_class_members m JOIN app_users u ON u.id = m.user_id AND u.role = 'student' AND u.deleted_at IS NULL WHERE m.class_id = c.id) AS students
       FROM app_classes c JOIN app_schools s ON s.id = c.school_id LEFT JOIN app_school_years y ON y.id = c.year_id WHERE ${where} ORDER BY s.name, c.grade NULLS LAST, c.name`, params);
  }

  async assertClass(user: UserRow, classId: number): Promise<ClassInfo> {
    const c = (await this.classes(user)).find((x) => x.id === classId);
    if (!c) throw notFound('lớp');
    return c;
  }

  private async studentsOf(q: Q, classId: number) {
    return q<{ id: number; full_name: string; user_code: string | null; email: string | null }>(
      `SELECT u.id, u.full_name, u.user_code, u.email FROM app_class_members m JOIN app_users u ON u.id = m.user_id AND u.role = 'student' AND u.deleted_at IS NULL AND u.is_active = 1
       WHERE m.class_id = $1 ORDER BY u.full_name, u.id`, [classId]);
  }

  // ---------------------------------------------------------------------- số liệu từng học sinh (một lượt truy vấn cho nhiều học sinh)
  /**
   * Tiến độ học tập theo Hành trình Đông A (16/11/2026: trang học sinh chỉ còn Hành trình Đông A, hành trình cũ không còn được học):
   * số chặng đã hoàn thành trên tổng số chặng đã công bố.
   */
  private async progressOf(q: Q, ids: number[]): Promise<Map<number, { done: number; total: number }>> {
    if (!ids.length) return new Map();
    const rows = await q<{ user_id: number; total: number; done: number }>(
      `SELECT me.user_id, (SELECT count(*)::int FROM hk_saga_stages WHERE status = 'published') AS total,
              count(p.completed_at) FILTER (WHERE st.status = 'published')::int AS done
       FROM unnest($1::int[]) AS me(user_id) LEFT JOIN hk_saga_progress p ON p.user_id = me.user_id LEFT JOIN hk_saga_stages st ON st.id = p.stage_id
       GROUP BY me.user_id`, [ids]);
    return new Map(rows.map((r) => [r.user_id, { done: r.done, total: r.total }]));
  }

  async statsOf(q: Q, people: Array<{ id: number; full_name: string; user_code: string | null; email: string | null }>, period: Period = {}): Promise<StudentStat[]> {
    const ids = people.map((p) => p.id);
    if (!ids.length) return [];
    const from = startOf(period.from), to = endOf(period.to);
    const byUser = <R extends { user_id: number }>(rows: R[]): Map<number, R> => new Map(rows.map((r) => [r.user_id, r]));
    const range = (col: string, params: unknown[]): string => `${from ? (params.push(from), ` AND ${col} >= $${params.length}`) : ''}${to ? (params.push(to), ` AND ${col} <= $${params.length}`) : ''}`;
    const p1: unknown[] = [ids], p2: unknown[] = [ids], p3: unknown[] = [ids];
    const [prog, players, att, ans, act, saga] = await Promise.all([
      this.progressOf(q, ids),
      q<{ user_id: number; xp: number; level: number; streak_current: number }>('SELECT user_id, xp, level, streak_current FROM hk_players WHERE user_id = ANY($1)', [ids]).then(byUser),
      q<{ user_id: number; avg: number | null; attempts: number }>(
      `SELECT x.user_id, round(avg(x.v))::int AS avg, sum(x.n)::int AS attempts FROM (
         SELECT t.user_id, t.percent AS v, 1 AS n FROM hk_attempts t WHERE t.user_id = ANY($1) AND t.status = 'done' AND t.mode <> 'preview'${range('t.finished_at', p1)}
         UNION ALL
         SELECT p.user_id, p.practice_best, p.practice_tries FROM hk_saga_progress p WHERE p.user_id = ANY($1) AND p.practice_tries > 0${range('p.updated_at', p1)}
       ) x GROUP BY x.user_id`, p1).then(byUser),
      q<{ user_id: number; answered: number; correct: number }>(
      `SELECT x.user_id, count(*)::int AS answered, count(*) FILTER (WHERE x.correct)::int AS correct FROM (
         SELECT t.user_id, a.correct FROM hk_attempt_answers a JOIN hk_attempts t ON t.id = a.attempt_id WHERE t.user_id = ANY($1) AND t.mode <> 'preview'${range('a.answered_at', p2)}
         UNION ALL
         SELECT sa.user_id, sa.correct FROM hk_saga_answers sa WHERE sa.user_id = ANY($1)${range('sa.created_at', p2)}
       ) x GROUP BY x.user_id`, p2).then(byUser),
      q<{ user_id: number; last_at: string | null; ms: string; days: number }>(
      `SELECT x.user_id, max(x.at) AS last_at, COALESCE(sum(x.ms), 0)::bigint AS ms, count(DISTINCT (x.at AT TIME ZONE ${VN})::date)::int AS days FROM (
         SELECT e.user_id, e.created_at AS at, COALESCE(e.duration_ms, 0)::bigint AS ms FROM hk_events e WHERE e.user_id = ANY($1)${range('e.created_at', p3)}
         UNION ALL
         -- phiên luyện tập / khám phá / trận đánh / ôn tập của Hành trình Đông A: thời lượng tính tới lúc kết thúc (tối đa 60 phút mỗi phiên)
         SELECT s.user_id, COALESCE(s.finished_at, s.updated_at), (LEAST(EXTRACT(EPOCH FROM (COALESCE(s.finished_at, s.updated_at) - s.started_at)), 3600) * 1000)::bigint
         FROM hk_saga_sessions s WHERE s.user_id = ANY($1)${range('s.started_at', p3)}
         UNION ALL
         SELECT p.user_id, p.lesson_done_at, 0 FROM hk_saga_progress p WHERE p.user_id = ANY($1) AND p.lesson_done_at IS NOT NULL${range('p.lesson_done_at', p3)}
       ) x GROUP BY x.user_id`, p3).then(byUser),
      q<{ user_id: number; stars: number; cards: number }>(
      `SELECT me.user_id, COALESCE((SELECT sum(p.stars) FROM hk_saga_progress p WHERE p.user_id = me.user_id), 0)::int AS stars,
              (SELECT count(*) FROM hk_saga_user_cards c WHERE c.user_id = me.user_id)::int AS cards
       FROM unnest($1::int[]) AS me(user_id)`, [ids]).then(byUser),
    ]);
    return people.map((p) => {
      const g = prog.get(p.id) ?? { done: 0, total: 0 }, pl = players.get(p.id), a = att.get(p.id), an = ans.get(p.id), ac = act.get(p.id), sg = saga.get(p.id);
      return {
        id: p.id, full_name: p.full_name, user_code: p.user_code, email: p.email, progress: pct(g.done, g.total), nodes_done: g.done, nodes_total: g.total, xp: pl?.xp ?? 0, level: pl?.level ?? 1, streak: pl?.streak_current ?? 0,
        avg_percent: a?.avg ?? null, attempts: a?.attempts ?? 0, answered: an?.answered ?? 0, correct: an?.correct ?? 0, accuracy: an ? pct(an.correct, an.answered) : null,
        study_minutes: Math.round(num(ac?.ms) / 60000), last_active_at: ac?.last_at ?? null, active_days: ac?.days ?? 0, stars: sg?.stars ?? 0, cards: sg?.cards ?? 0,
      };
    });
  }

  private daysAgo(iso: string | null): number | null { return iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000) : null; }

  // ---------------------------------------------------------------------- GV.066: bảng điều khiển lớp
  async dashboard(user: UserRow, classId: number, period: Period & { days?: number } = {}) {
    const info = await this.assertClass(user, classId);
    return this.db.tx(async (q) => {
      const people = await this.studentsOf(q, classId);
      const statsQuery = this.statsOf(q, people, period);
      const ids = people.map((p) => p.id);
      // biểu đồ theo ngày: có "từ ngày" thì trải đúng khoảng đã chọn (học kỳ, năm học…, tối đa 180 ngày, kết thúc ở "đến ngày" hoặc hôm nay); không có thì `days` ngày gần nhất
      const today = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
      const end = period.to && /^\d{4}-\d{2}-\d{2}$/.test(period.to) && period.to < today ? period.to : today;
      const span = startOf(period.from) ? Math.round((Date.parse(end) - Date.parse(period.from!)) / 86_400_000) + 1 : null;
      const days = span !== null ? Math.min(180, Math.max(1, span)) : Math.min(90, Math.max(7, Math.round(Number(period.days ?? 14)) || 14));
      const first = new Date(Date.parse(end) - (days - 1) * 86_400_000).toISOString().slice(0, 10);
      // lượt hoạt động: sự kiện học tập cũ + phiên chơi, câu trả lời và bài học đã đọc của Hành trình Đông A
      const seriesQuery = ids.length ? q<{ day: string; events: number; students: number }>(
        `SELECT to_char(x.at AT TIME ZONE ${VN}, 'YYYY-MM-DD') AS day, count(*)::int AS events, count(DISTINCT x.user_id)::int AS students FROM (
           SELECT e.user_id, e.created_at AS at FROM hk_events e WHERE e.user_id = ANY($1) AND e.event = ANY($2)
           UNION ALL SELECT s.user_id, s.started_at FROM hk_saga_sessions s WHERE s.user_id = ANY($1)
           UNION ALL SELECT a.user_id, a.created_at FROM hk_saga_answers a WHERE a.user_id = ANY($1)
           UNION ALL SELECT p.user_id, p.lesson_done_at FROM hk_saga_progress p WHERE p.user_id = ANY($1) AND p.lesson_done_at IS NOT NULL
         ) x WHERE (x.at AT TIME ZONE ${VN})::date BETWEEN $3::date AND $4::date GROUP BY 1 ORDER BY 1`, [ids, ACTIVITY, first, end]) : [];
      // từng chặng: số em đã hoàn thành / đang học, sao trung bình của các em hoàn thành
      const stagesQuery = q<{ id: number; position: number; campaign_no: number; title: string; done: number; started: number; avg_stars: number | null }>(
        `SELECT s.id, s.position, s.campaign_no, s.title, count(p.completed_at)::int AS done, count(p.user_id) FILTER (WHERE p.completed_at IS NULL)::int AS started,
                round(avg(p.stars) FILTER (WHERE p.completed_at IS NOT NULL), 1)::float8 AS avg_stars
         FROM hk_saga_stages s LEFT JOIN hk_saga_progress p ON p.stage_id = s.id AND p.user_id = ANY($1::int[])
         WHERE s.status = 'published' GROUP BY s.id ORDER BY s.position`, [ids]);
      const [stats, series, stages] = await Promise.all([statsQuery, seriesQuery, stagesQuery]);
      const byDay = new Map(series.map((r) => [r.day, r]));
      const filled = Array.from({ length: days }, (_, i) => {
        const day = new Date(Date.parse(first) + i * 86_400_000).toISOString().slice(0, 10);
        return { day, events: byDay.get(day)?.events ?? 0, students: byDay.get(day)?.students ?? 0 };
      });
      const withProgress = stats.filter((s) => s.progress !== null);
      const active7 = stats.filter((s) => (this.daysAgo(s.last_active_at) ?? 99) < 7).length;
      return {
        class: info, students: stats.length, avg_progress: avg(withProgress.map((s) => s.progress!)), completion_rate: pct(withProgress.filter((s) => s.progress === 100).length, stats.length),
        avg_points: avg(stats.map((s) => s.xp)), avg_percent: avg(stats.filter((s) => s.avg_percent !== null).map((s) => s.avg_percent!)), accuracy: pct(stats.reduce((n, s) => n + s.correct, 0), stats.reduce((n, s) => n + s.answered, 0)),
        active_week: active7, participation: pct(active7, stats.length), streak_holders: stats.filter((s) => s.streak >= 3).length, study_minutes: stats.reduce((n, s) => n + s.study_minutes, 0),
        distribution: [[0, 25], [25, 50], [50, 75], [75, 101]].map(([lo, hi]) => ({ label: hi === 101 ? '75–100%' : `${lo}–${hi}%`, count: withProgress.filter((s) => s.progress! >= lo && s.progress! < hi).length })),
        series: filled, roster: stats, period: { from: period.from ?? null, to: period.to ?? null },
        // Hành trình Đông A: tiến độ từng chặng, tổng sao, thẻ, bảng vàng (nhiều sao, rồi nhiều điểm kinh nghiệm)
        saga: {
          stages, total_stages: stages.length, stars: stats.reduce((n, s) => n + s.stars, 0), stars_max: stages.length * 3 * stats.length, cards: stats.reduce((n, s) => n + s.cards, 0),
          top: [...stats].filter((s) => s.stars > 0 || s.nodes_done > 0).sort((a, b) => b.stars - a.stars || b.nodes_done - a.nodes_done || b.xp - a.xp || a.full_name.localeCompare(b.full_name, 'vi')).slice(0, 5)
            .map((s) => ({ id: s.id, full_name: s.full_name, stars: s.stars, stages: s.nodes_done, cards: s.cards, xp: s.xp, level: s.level })),
        },
      };
    });
  }

  // ---------------------------------------------------------------------- GV.067 và QT.033: hồ sơ học tập một học sinh
  async assertStudentAccess(user: UserRow, studentId: number): Promise<{ id: number; full_name: string; user_code: string | null; email: string | null; school_id: number | null; grade: number | null }> {
    const [[s], teaches] = await Promise.all([
      this.db.query<{ id: number; full_name: string; user_code: string | null; email: string | null; school_id: number | null; grade: number | null }>(
        "SELECT id, full_name, user_code, email, school_id, grade FROM app_users WHERE id = $1 AND role = 'student' AND deleted_at IS NULL", [studentId]),
      user.role === 'teacher' ? this.db.query('SELECT 1 FROM app_class_members m JOIN app_current_class_teachers t ON t.class_id = m.class_id WHERE m.user_id = $1 AND t.teacher_id = $2 LIMIT 1', [studentId, user.id]) : [],
    ]);
    if (!s) throw notFound('học sinh');
    if (user.role === 'root_admin' || (user.role === 'student' && user.id === studentId)) return s;
    if (user.role === 'school_admin' && s.school_id === user.school_id) return s;
    if (teaches.length) return s;
    throw notFound('học sinh');
  }

  async studentProfile(user: UserRow, studentId: number) {
    const st = await this.assertStudentAccess(user, studentId);
    const reco = await this.reco.settings();
    return this.db.tx(async (q) => {
      const one = async (sql: string): Promise<number> => num((await q<{ n: string }>(sql, [st.id]))[0].n);
      const [[stat], journeys, attempts, battles, war, events, topics, badges, cards, ai, classes, saga] = await Promise.all([
        this.statsOf(q, [st]),
        activeJourneys(q, st.id).then((list) => Promise.all(list.map(async (j) => {
          const nodes = await nodesWithState(q, st.id, j.journey_id);
          return { journey_id: j.journey_id, title: j.title, from_class: j.from_class, done: nodes.filter((n) => n.state === 'done').length, total: nodes.length,
            nodes: nodes.map((n) => ({ id: n.id, title: n.title, kind: n.kind, state: n.state, best_percent: n.best_percent, stars: n.stars, attempts: n.attempts, completed_at: n.completed_at })) };
        }))),
        q(
          `SELECT t.id::int AS id, t.mode, t.percent, t.stars, t.passed, t.correct_count, t.wrong_count, t.duration_ms, t.finished_at, COALESCE(n.title, z.title, 'Luyện tập') AS title
           FROM hk_attempts t LEFT JOIN hk_nodes n ON n.id = t.node_id LEFT JOIN hk_quizzes z ON z.id = t.quiz_id
           WHERE t.user_id = $1 AND t.status = 'done' AND t.mode <> 'preview' ORDER BY t.finished_at DESC LIMIT 20`, [st.id]),
        q(
          `SELECT r.kind, COALESCE(s.title, g.title) AS title, r.percent, r.stars, r.passed, r.finished_at FROM hk_game_runs r LEFT JOIN hk_scenarios s ON s.id = r.scenario_id LEFT JOIN hk_minigames g ON g.id = r.minigame_id
           WHERE r.user_id = $1 AND r.status = 'done' AND r.mode = 'play' ORDER BY r.finished_at DESC LIMIT 10`, [st.id]),
        q(
          `SELECT s.title, p.best_stars, p.clears, p.attempts FROM hk_stage_progress p JOIN hk_stages s ON s.id = p.stage_id WHERE p.user_id = $1 AND p.attempts > 0 ORDER BY p.stage_id`, [st.id]),
        q<{ event: string; ref_type: string | null; created_at: string }>('SELECT event, ref_type, created_at FROM hk_events WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30', [st.id]),
        topicStats(q, [st.id], { weakThreshold: reco.weak_threshold, minAnswers: reco.min_answers }),
        q('SELECT b.name, b.icon, ub.awarded_at FROM hk_user_badges ub JOIN hk_badges b ON b.id = ub.badge_id WHERE ub.user_id = $1 ORDER BY ub.awarded_at DESC LIMIT 20', [st.id]),
        one('SELECT count(*) AS n FROM hk_user_cards WHERE user_id = $1'),
        one("SELECT count(*) AS n FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id WHERE c.user_id = $1 AND m.role = 'user' AND m.created_at >= now() - interval '30 days'"),
        q<{ id: number; name: string }>('SELECT c.id, c.name FROM app_class_members m JOIN app_classes c ON c.id = m.class_id WHERE m.user_id = $1 ORDER BY c.name', [st.id]),
        // Hành trình Đông A (16/11/2026): từng chặng đã công bố với trạng thái, sao, điểm luyện tập cao nhất của học sinh
        q<{ id: number; position: number; title: string; started: boolean; completed: boolean; stars: number; practice_best: number; practice_tries: number }>(
          `SELECT s.id, s.position, s.title, (p.user_id IS NOT NULL) AS started, (p.completed_at IS NOT NULL) AS completed, COALESCE(p.stars, 0)::int AS stars,
                  COALESCE(p.practice_best, 0)::int AS practice_best, COALESCE(p.practice_tries, 0)::int AS practice_tries
           FROM hk_saga_stages s LEFT JOIN hk_saga_progress p ON p.stage_id = s.id AND p.user_id = $1 WHERE s.status = 'published' ORDER BY s.position`, [st.id]),
      ]);
      const timeline = events.map((e) => ({ ...e, label: EVENT_LABEL[e.event] ?? e.event }));
      return {
        student: { id: st.id, full_name: st.full_name, user_code: st.user_code, email: st.email, grade: st.grade, classes },
        stats: stat, journeys, attempts, battles, war, timeline, badges, cards, ai_questions_30d: ai, saga,
        topics: { by_type: byType(topics), strong: topics.filter((t) => t.level === 'strong').slice(-5).reverse(), weak: topics.filter((t) => t.level === 'weak').slice(0, 8), all: topics },
      };
    });
  }

  /** HK.HS.095: điểm mạnh và điểm yếu của chính học sinh theo từng loại chủ đề, từng chủ đề và từng cuộc kháng chiến */
  async strengths(user: UserRow) {
    const s = await this.reco.settings();
    return this.db.tx(async (q) => {
      const [topics, [stat]] = await Promise.all([
        topicStats(q, [user.id], { weakThreshold: s.weak_threshold, minAnswers: s.min_answers }), this.statsOf(q, [{ id: user.id, full_name: user.full_name, user_code: user.user_code, email: user.email }]),
      ]);
      return {
        overall: { answered: stat.answered, correct: stat.correct, accuracy: stat.accuracy }, weak_threshold: s.weak_threshold, min_answers: s.min_answers, by_type: byType(topics),
        strong: topics.filter((t) => t.level === 'strong').slice(-6).reverse(), weak: topics.filter((t) => t.level === 'weak').slice(0, 8), topics,
      };
    });
  }

  /** Hồ sơ học tập tổng hợp của chính học sinh phục vụ AI Tutor & Lộ trình cá nhân hóa BKT */
  async studentAiProfile(user: UserRow): Promise<StudentAiProfile> {
    if (!this.db.ready) {
      return {
        has_activity: false,
        student: { id: user.id, full_name: user.full_name, grade: user.grade ?? null, school_id: user.school_id ?? null },
        stats: {
          xp: 0, level: 1, streak_current: 0, daily_goal: 30, progress: null, nodes_done: 0, nodes_total: 0,
          avg_percent: null, attempts: 0, answered: 0, correct: 0, accuracy: null, study_minutes: 0, active_days: 0, last_active_at: null, days_idle: null,
        },
        current_journey: { title: null, next_node: null, review_nodes: [] },
        topics: { strong: [], weak: [], all: [] },
        recent_wrong_questions: [],
        upcoming_assignments: [],
        ai_history: { questions_30d: 0, recent_questions: [] },
      };
    }

    const [s, exam] = await Promise.all([this.reco.settings(), this.reco.examPlan(user).catch(() => ({ exams: [] as Array<Record<string, any>> }))]);
    const upcomingAssignments = ((exam as { exams?: Array<Record<string, any>> }).exams ?? []).slice(0, 4).map((e) => ({
      assignment_id: Number(e.assignment_id ?? 0),
      title: String(e.title ?? ''),
      class_name: String(e.class_name ?? ''),
      due_at: String(e.due_at ?? ''),
      days_left: Number(e.days_left ?? 0),
      weak_topics: Array.isArray(e.weak_topics) ? e.weak_topics.slice(0, 4) : [],
    }));

    return this.db.tx(async (q) => {
      const [[stat], [player], topics, journeys, recentWrong, [asked], chats] = await Promise.all([
        this.statsOf(q, [{ id: user.id, full_name: user.full_name, user_code: user.user_code, email: user.email }]),
        q<{ daily_goal: number; streak_current: number }>('SELECT daily_goal, streak_current FROM hk_players WHERE user_id = $1', [user.id]),
        topicStats(q, [user.id], { weakThreshold: s.weak_threshold, minAnswers: s.min_answers }),
        activeJourneys(q, user.id).then((list) => Promise.all(list.map(async (j) => ({ j, nodes: await nodesWithState(q, user.id, j.journey_id) })))),
        q<{ question_id: number; prompt: string; difficulty: number; wrong_count: number; last_wrong_at: string; campaign_title: string | null }>(
          `SELECT w.question_id::int AS question_id, qu.prompt, COALESCE(qu.difficulty, 1)::int AS difficulty, w.wrong_count::int AS wrong_count,
                  w.last_wrong_at::text AS last_wrong_at, cp.title AS campaign_title
           FROM hk_wrong_questions w
           JOIN hk_questions qu ON qu.id = w.question_id
           LEFT JOIN hist_campaigns cp ON cp.id = qu.campaign_id
           WHERE w.user_id = $1 AND w.cleared_at IS NULL
           ORDER BY w.wrong_count DESC, w.last_wrong_at DESC LIMIT 10`, [user.id]),
        q<{ n: string }>(
          "SELECT count(*) AS n FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id WHERE c.user_id = $1 AND m.role = 'user' AND m.created_at >= now() - interval '30 days'", [user.id]),
        q<{ content: string }>(
          "SELECT m.content FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id WHERE c.user_id = $1 AND c.deleted_at IS NULL AND m.role = 'user' ORDER BY m.created_at DESC LIMIT 6", [user.id]),
      ]);

      let journeyTitle: string | null = null;
      let nextNode: StudentAiProfile['current_journey']['next_node'] = null;
      const reviewNodes: StudentAiProfile['current_journey']['review_nodes'] = [];
      for (const { j, nodes } of journeys) {
        if (!journeyTitle) journeyTitle = j.title;
        if (!nextNode) {
          const open = nodes.find((n) => n.state === 'available');
          if (open) nextNode = { journey_id: j.journey_id, journey_title: j.title, node_id: open.id, title: open.title, kind: open.kind };
        }
        for (const n of nodes) {
          if (n.state === 'done' && (n.best_percent < 85 || n.stars < 3)) {
            reviewNodes.push({ id: n.id, title: n.title, kind: n.kind, best_percent: n.best_percent, stars: n.stars });
          }
        }
      }
      reviewNodes.sort((a, b) => a.best_percent - b.best_percent);

      const ai30d = num(asked?.n);
      const recentChat = chats.map((r) => r.content.slice(0, 140));

      const hasActivity = stat.answered > 0 || stat.attempts > 0 || stat.nodes_done > 0 || recentWrong.length > 0 || recentChat.length > 0;
      return {
        has_activity: hasActivity,
        student: { id: user.id, full_name: user.full_name, grade: user.grade ?? null, school_id: user.school_id ?? null },
        stats: {
          xp: stat.xp, level: stat.level, streak_current: player?.streak_current ?? stat.streak, daily_goal: player?.daily_goal ?? 30,
          progress: stat.progress, nodes_done: stat.nodes_done, nodes_total: stat.nodes_total,
          avg_percent: stat.avg_percent, attempts: stat.attempts, answered: stat.answered, correct: stat.correct, accuracy: stat.accuracy,
          study_minutes: stat.study_minutes, active_days: stat.active_days, last_active_at: stat.last_active_at, days_idle: this.daysAgo(stat.last_active_at),
        },
        current_journey: { title: journeyTitle, next_node: nextNode, review_nodes: reviewNodes.slice(0, 5) },
        topics: { strong: topics.filter((t) => t.level === 'strong').slice(-6).reverse(), weak: topics.filter((t) => t.level === 'weak').slice(0, 8), all: topics },
        recent_wrong_questions: recentWrong,
        upcoming_assignments: upcomingAssignments,
        ai_history: { questions_30d: ai30d, recent_questions: recentChat },
      };
    });
  }

  // ---------------------------------------------------------------------- GV.068: báo cáo theo chủ đề của lớp
  async classTopics(user: UserRow, classId: number, period: Period = {}) {
    const [info, s] = await Promise.all([this.assertClass(user, classId), this.reco.settings()]);
    return this.db.tx(async (q) => {
      const ids = (await this.studentsOf(q, classId)).map((p) => p.id);
      const topics = await topicStats(q, ids, { weakThreshold: s.weak_threshold, minAnswers: s.min_answers * Math.max(1, Math.min(3, ids.length)), since: startOf(period.from) });
      return { class: info, weak_threshold: s.weak_threshold, by_type: byType(topics), weak: topics.filter((t) => t.level === 'weak').slice(0, 12), topics, students: ids.length };
    });
  }

  // ---------------------------------------------------------------------- GV.069: học sinh cần hỗ trợ (theo quy tắc, không gọi mô hình)
  async support(user: UserRow, classId: number) {
    const [info, s] = await Promise.all([this.assertClass(user, classId), this.reco.settings()]);
    return this.db.tx(async (q) => {
      const people = await this.studentsOf(q, classId);
      const stats = await this.statsOf(q, people);
      const meanProgress = avg(stats.filter((x) => x.progress !== null).map((x) => x.progress!)) ?? 0;
      const flagged = (await Promise.all(stats.map(async (st) => {
        const idle = this.daysAgo(st.last_active_at);
        const reasons: string[] = [];
        if (idle === null) reasons.push('Chưa hoạt động lần nào');
        else if (idle >= 7) reasons.push(`Đã ${idle} ngày không học`);
        if (st.accuracy !== null && st.answered >= 5 && st.accuracy < s.weak_threshold) reasons.push(`Tỉ lệ đúng thấp (${st.accuracy}% trên ${st.answered} câu)`);
        if (st.progress !== null && meanProgress - st.progress >= 25) reasons.push(`Tiến độ ${st.progress}% thấp hơn trung bình lớp (${meanProgress}%) từ 25 điểm`);
        if (!reasons.length) return null;
        const weak = (await topicStats(q, [st.id], { weakThreshold: s.weak_threshold, minAnswers: s.min_answers })).filter((t) => t.level === 'weak').slice(0, 3);
        return {
          id: st.id, full_name: st.full_name, user_code: st.user_code, severity: reasons.length, reasons, progress: st.progress, accuracy: st.accuracy, last_active_at: st.last_active_at, weak_topics: weak.map((t) => ({ type: t.type, id: t.id, name: t.name, percent: t.percent })),
          suggestion: weak.length ? `Nhắc em ôn lại ${weak.map((t) => `“${t.name}”`).join(', ')} và gợi ý em dùng mục Luyện tập.` : idle === null || idle >= 7 ? 'Hỏi thăm em và nhắc em mở hành trình học hôm nay.' : 'Theo dõi thêm và động viên em hoàn thành các nút còn lại.',
        };
      }))).filter((x) => x !== null);
      return { class: info, students: stats.length, mean_progress: meanProgress, items: flagged.sort((a, b) => b.severity - a.severity || a.full_name.localeCompare(b.full_name, 'vi')), note: 'Danh sách do hệ thống đề xuất theo quy tắc (không hoạt động, tỉ lệ đúng thấp, tiến độ chậm); giáo viên quyết định cách hỗ trợ.' };
    });
  }

  // ---------------------------------------------------------------------- "Kết quả học tập" của Thống kê trường (HK.QT.008, HK.QT.047)
  /**
   * Làm lại 27/12/2026 (lần 5). Người dùng: "làm lại tab kết quả đi" – đồng ý bỏ ba đồng hồ (Tham gia "Sôi nổi / Cần thúc đẩy", Điểm TB, Tỉ lệ đúng) và điểm phần trăm,
   * thay bằng bảng và câu chữ dễ hiểu. Trong khoảng ngày đã chọn (không chọn thì 30 ngày gần nhất), cùng cách tính với khung "Chỉ số tổng quan" và bảng "Lớp và học sinh":
   * 1. Lớp / khối / giáo viên nào học tốt: số em có hoạt động học, tiến độ Hành trình Đông A (số chặng trung bình mỗi em hoàn thành tới hết ngày cuối), điểm quiz tổng
   *    thang 10 trung bình của các em có làm (QUIZ_CTE) và số em ở từng mức Tốt / Khá / Đạt / Chưa đạt (QUIZ_LEVELS). Xếp hạng theo điểm, bằng điểm thì theo tiến độ;
   *    nhóm chưa có điểm không có hạng. Dòng toàn trường tính mọi học sinh đang có tài khoản của trường, như khung "Chỉ số tổng quan".
   * 2. Chặng nào còn yếu: điểm quiz tổng từng chặng (trung bình lượt cao nhất của các em làm quiz tổng chặng đó, thang 10) và số em làm.
   * 3. Câu nào hay sai: RESULT_HARD_ITEMS câu của quiz tổng có tỉ lệ trả lời đúng thấp nhất, chỉ tính câu có từ RESULT_MIN_ANSWERS lượt trả lời trở lên.
   * Chỉ quản trị trường, trường mình. Hai lượt tới cơ sở dữ liệu (danh sách lớp, số liệu).
   */
  async results(user: UserRow, by: 'class' | 'grade' | 'teacher', period: Period = {}): Promise<ResultsOverview> {
    if (user.role !== 'school_admin' || !user.school_id) throw new ForbiddenException('Chỉ quản trị viên trường xem kết quả học tập của trường');
    if (!['class', 'grade', 'teacher'].includes(by)) throw new BadRequestException('Nhóm theo class, grade hoặc teacher');
    const range = rangeOr30(period);
    const list = (await this.classes(user)).filter((c) => c.is_active);
    const teacherIds = [...new Set(list.flatMap((c) => c.teacher_ids))];
    // $1 đầu khoảng, $2 ngay sau ngày cuối (lọc nửa mở [$1, $2)), $3 trường, $4 các lớp đang hoạt động, $5 giáo viên phụ trách các lớp đó
    const [r] = await this.db.query<{
      stages: number; users: Array<{ id: number; learned: boolean; done: number; score: number | null }>; members: Array<[number, number]>;
      by_stage: ResultStage[]; hard: Array<Omit<ResultItem, 'percent'>>; teachers: Array<{ id: number; full_name: string }>;
    }>(
      `WITH pupils AS (${pupilsSql('$3')}),
       stages AS (SELECT id, title, campaign_no, position FROM hk_saga_stages WHERE status = 'published'),
       prog AS (
         SELECT p.user_id, count(*)::int AS done FROM hk_saga_progress p JOIN pupils pu ON pu.id = p.user_id JOIN stages st ON st.id = p.stage_id
         WHERE p.completed_at < $2::timestamptz GROUP BY p.user_id
       ),
       act AS (SELECT DISTINCT e.user_id FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz),
       ${QUIZ_CTE},
       ans AS (
         SELECT a.item_id, a.correct FROM hk_saga_answers a JOIN pupils pu ON pu.id = a.user_id
         WHERE a.mode = 'practice' AND a.created_at >= $1::timestamptz AND a.created_at < $2::timestamptz
       ),
       hard AS (
         SELECT i.id, i.prompt, st.title AS stage_title, count(*)::int AS answers, (count(*) FILTER (WHERE ans.correct))::int AS correct
         FROM ans JOIN hk_saga_items i ON i.id = ans.item_id JOIN stages st ON st.id = i.stage_id
         GROUP BY i.id, i.prompt, st.title HAVING count(*) >= ${RESULT_MIN_ANSWERS}
         ORDER BY (count(*) FILTER (WHERE ans.correct))::float8 / count(*), count(*) DESC, i.id LIMIT ${RESULT_HARD_ITEMS}
       )
       SELECT (SELECT count(*)::int FROM stages) AS stages,
              COALESCE((SELECT json_agg(json_build_object('id', pu.id, 'learned', a.user_id IS NOT NULL, 'done', COALESCE(pr.done, 0), 'score', q.score::float8))
                        FROM pupils pu LEFT JOIN act a ON a.user_id = pu.id LEFT JOIN prog pr ON pr.user_id = pu.id LEFT JOIN quiz q ON q.user_id = pu.id), '[]'::json) AS users,
              COALESCE((SELECT json_agg(json_build_array(m.class_id, m.user_id))
                        FROM (SELECT DISTINCT class_id, user_id FROM app_class_members WHERE class_id = ANY($4::int[])) m), '[]'::json) AS members,
              COALESCE((SELECT json_agg(json_build_object('id', st.id, 'title', st.title, 'part', st.campaign_no, 'position', st.position,
                          'quiz_students', (SELECT count(*)::int FROM best b WHERE b.ref_id = st.id),
                          'quiz_avg', (SELECT round(avg(b.best) / 10, 1)::float8 FROM best b WHERE b.ref_id = st.id)) ORDER BY st.position) FROM stages st), '[]'::json) AS by_stage,
              COALESCE((SELECT json_agg(json_build_object('id', h.id, 'prompt', h.prompt, 'stage_title', h.stage_title, 'answers', h.answers, 'correct', h.correct)
                          ORDER BY h.correct::float8 / h.answers, h.answers DESC, h.id) FROM hard h), '[]'::json) AS hard,
              COALESCE((SELECT json_agg(json_build_object('id', t.id, 'full_name', t.full_name)) FROM app_users t WHERE t.id = ANY($5::int[])), '[]'::json) AS teachers`,
      [range.start, range.end, user.school_id, list.map((c) => c.id), teacherIds]);
    const users = new Map(r.users.map((u) => [u.id, u]));
    const inClass = new Map<number, number[]>();
    for (const [classId, userId] of r.members) if (users.has(userId)) inClass.set(classId, [...(inClass.get(classId) ?? []), userId]);
    const measure = (ids: Iterable<number>): ResultMeasure => {
      const rows = [...new Set(ids)].flatMap((id) => users.get(id) ?? []);
      const scores = rows.flatMap((u) => (u.score === null ? [] : [u.score]));
      return {
        students: rows.length, learners: rows.filter((u) => u.learned).length,
        progress: rows.length ? Math.round((rows.reduce((n, u) => n + u.done, 0) / rows.length) * 10) / 10 : null,
        quiz_students: scores.length,
        // cộng theo phần mười để khớp round(avg(score), 1) của PostgreSQL ở khung "Chỉ số tổng quan" và bảng "Lớp và học sinh"
        quiz_avg: scores.length ? Math.round(scores.reduce((n, s) => n + Math.round(s * 10), 0) / scores.length) / 10 : null,
        levels: {
          tot: scores.filter((s) => s >= QUIZ_LEVELS.tot).length, kha: scores.filter((s) => s >= QUIZ_LEVELS.kha && s < QUIZ_LEVELS.tot).length,
          dat: scores.filter((s) => s >= QUIZ_LEVELS.dat && s < QUIZ_LEVELS.kha).length, chua_dat: scores.filter((s) => s < QUIZ_LEVELS.dat).length,
        },
      };
    };
    const ofClasses = (cs: ClassInfo[]) => measure(cs.flatMap((c) => inClass.get(c.id) ?? []));
    let groups: Array<Omit<ResultRow, 'rank'>>;
    if (by === 'class') groups = list.map((c) => ({ key: String(c.id), label: c.name, sub: c.teachers, classes: 1, ...ofClasses([c]) }));
    else if (by === 'grade') {
      groups = [...new Set(list.map((c) => c.grade))].sort((a, b) => (a ?? 99) - (b ?? 99)).map((g) => {
        const cs = list.filter((c) => c.grade === g);
        return { key: String(g ?? 0), label: g ? `Khối ${g}` : 'Chưa phân khối', sub: cs.map((c) => c.name).join(', '), classes: cs.length, ...ofClasses(cs) };
      });
    } else {
      groups = r.teachers.map((t) => {
        const cs = list.filter((c) => c.teacher_ids.includes(t.id));
        return { key: String(t.id), label: t.full_name, sub: cs.map((c) => c.name).join(', '), classes: cs.length, ...ofClasses(cs) };
      });
    }
    // điểm quiz tổng cao trước, bằng điểm thì tiến độ cao trước; nhóm chưa có điểm không có hạng và đứng cuối
    let rank = 0;
    const ranked = groups.sort((a, b) => (b.quiz_avg ?? -1) - (a.quiz_avg ?? -1) || (b.progress ?? -1) - (a.progress ?? -1) || a.label.localeCompare(b.label, 'vi'))
      .map((g) => ({ ...g, rank: g.quiz_avg === null ? null : ++rank }));
    return {
      from: range.from, to: range.to, days: range.days, by, stages: r.stages, classes: list.length, min_answers: RESULT_MIN_ANSWERS,
      school: measure(users.keys()), groups: ranked, by_stage: r.by_stage,
      hard_items: r.hard.map((h) => ({ ...h, percent: Math.round((h.correct / h.answers) * 100) })),
    };
  }

  // ---------------------------------------------------------------------- QT.006 / AD.006: tổng quan
  async schoolOverview(user: UserRow) {
    if (user.role !== 'school_admin' || !user.school_id) throw new ForbiddenException('Chỉ quản trị viên trường xem thống kê trường');
    const id = user.school_id;
    const one = async (sql: string): Promise<number> => num((await this.db.query<{ n: string }>(sql, [id]))[0].n);
    return together({
      classes: one('SELECT count(*) AS n FROM app_classes WHERE school_id = $1 AND is_active'),
      teachers: one("SELECT count(*) AS n FROM app_users WHERE school_id = $1 AND role = 'teacher' AND deleted_at IS NULL AND is_active = 1"),
      students: one("SELECT count(*) AS n FROM app_users WHERE school_id = $1 AND role = 'student' AND deleted_at IS NULL AND is_active = 1"),
      journeys_running: one(`SELECT count(DISTINCT cj.journey_id) AS n FROM hk_class_journeys cj JOIN app_classes c ON c.id = cj.class_id AND c.school_id = $1 WHERE ${WINDOW}`),
      activities_today: one(`SELECT count(*) AS n FROM hk_events WHERE school_id = $1 AND event = ANY(ARRAY['${ACTIVITY.join("','")}']) AND (created_at AT TIME ZONE ${VN})::date = (now() AT TIME ZONE ${VN})::date`),
      active_today: one(`SELECT count(DISTINCT user_id) AS n FROM hk_events WHERE school_id = $1 AND (created_at AT TIME ZONE ${VN})::date = (now() AT TIME ZONE ${VN})::date`),
      active_week: one("SELECT count(DISTINCT user_id) AS n FROM hk_events WHERE school_id = $1 AND created_at >= now() - interval '7 days'"),
    });
  }

  async systemOverview() {
    const one = async (sql: string): Promise<number> => num((await this.db.query<{ n: string }>(sql))[0].n);
    const rolesQuery = this.db.query<{ role: string; n: number }>("SELECT role, count(*)::int AS n FROM app_users WHERE deleted_at IS NULL AND is_active = 1 GROUP BY role");
    const seriesQuery = this.db.query<{ day: string; users: number }>(
      `WITH calendar AS (
         SELECT (now() AT TIME ZONE ${VN})::date - (29 - n) AS day FROM generate_series(0, 29) n
       ), activity AS (
         SELECT (created_at AT TIME ZONE ${VN})::date AS day, count(DISTINCT user_id)::int AS users
         FROM hk_events WHERE created_at >= (((now() AT TIME ZONE ${VN})::date - 29)::timestamp AT TIME ZONE ${VN})
           AND created_at < (((now() AT TIME ZONE ${VN})::date + 1)::timestamp AT TIME ZONE ${VN}) GROUP BY 1
       )
       SELECT to_char(c.day, 'YYYY-MM-DD') AS day, COALESCE(a.users, 0)::int AS users
       FROM calendar c LEFT JOIN activity a ON a.day = c.day ORDER BY c.day`);
    const { roles, series, ...counts } = await together({
      roles: rolesQuery, series: seriesQuery,
      schools: one('SELECT count(*) AS n FROM app_schools WHERE is_active'), schools_total: one('SELECT count(*) AS n FROM app_schools'),
      dau: one(`SELECT count(DISTINCT user_id) AS n FROM hk_events WHERE (created_at AT TIME ZONE ${VN})::date = (now() AT TIME ZONE ${VN})::date`),
      wau: one("SELECT count(DISTINCT user_id) AS n FROM hk_events WHERE created_at >= now() - interval '7 days'"),
      mau: one("SELECT count(DISTINCT user_id) AS n FROM hk_events WHERE created_at >= now() - interval '30 days'"),
      new_users_30d: one("SELECT count(*) AS n FROM app_users WHERE created_at::timestamptz >= now() - interval '30 days' AND deleted_at IS NULL"),
    });
    return { as_of: series[series.length - 1].day, ...counts, users_by_role: Object.fromEntries(roles.map((r) => [r.role, r.n])), series };
  }

  /**
   * Danh sách cụ thể sau mỗi số liệu của trang thống kê (18/11/2026, "bấm số liệu để xem danh sách"): trường (kèm số giáo viên, học sinh, người hoạt động,
   * bài học, câu hỏi AI 30 ngày), học sinh, giáo viên, lớp, người hoạt động hôm nay / 7 / 30 ngày (lần cuối, số lượt). Quản trị trường chỉ thấy trường mình.
   * 27/12/2026 – danh sách sau mục "Cần chú ý" của khung Chỉ số tổng quan, theo khoảng ngày đã chọn (`period`, không chọn thì 30 ngày gần nhất) và cùng cách tính
   * với summary(): idle_students (học sinh không có hoạt động học nào trong khoảng), low_score (học sinh điểm quiz tổng dưới 5, kèm điểm và số chặng đã làm),
   * idle_schools (trường đang hoạt động chưa có học sinh nào học trong khoảng, chỉ quản trị tổng).
   * Tối đa 1.000 dòng mỗi danh sách.
   */
  async details(user: UserRow, kind: string, period: Period = {}) {
    const school = user.role === 'school_admin' ? user.school_id : null;
    if (user.role === 'school_admin' && !school) throw new ForbiddenException('Không xác định được trường');
    if (!['school_admin', 'root_admin'].includes(user.role)) throw new ForbiddenException('Chỉ quản trị xem được thống kê');
    const scope = (col: string) => (school ? ` AND ${col} = ${Number(school)}` : '');
    const last = (alias: string) => `(SELECT max(e.created_at) FROM hk_events e WHERE e.user_id = ${alias}.id)`;
    if (kind === 'schools' || kind === 'idle_schools') {
      if (school) throw new ForbiddenException('Chỉ quản trị tổng xem danh sách trường');
      const range = kind === 'idle_schools' ? rangeOr30(period) : null;
      const idle = range ? ` WHERE s.is_active AND NOT EXISTS (SELECT 1 FROM hk_events e JOIN (${pupilsSql(null)}) pu ON pu.id = e.user_id
          WHERE pu.school_id = s.id AND e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz)` : '';
      return this.db.query(`SELECT s.id, s.name, s.school_code, s.city, s.is_active,
          (SELECT count(*)::int FROM app_users u WHERE u.school_id = s.id AND u.role = 'teacher' AND u.deleted_at IS NULL AND u.is_active = 1) AS teachers,
          (SELECT count(*)::int FROM app_users u WHERE u.school_id = s.id AND u.role = 'student' AND u.deleted_at IS NULL AND u.is_active = 1) AS students,
          (SELECT count(DISTINCT e.user_id)::int FROM hk_events e WHERE e.school_id = s.id AND e.created_at >= now() - interval '7 days') AS active_7,
          (SELECT count(DISTINCT e.user_id)::int FROM hk_events e WHERE e.school_id = s.id AND e.created_at >= now() - interval '30 days') AS active_30,
          (SELECT count(*)::int FROM hk_events e WHERE e.school_id = s.id AND e.event = 'lesson_complete' AND e.created_at >= now() - interval '30 days') AS lessons_30,
          (SELECT count(*)::int FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id JOIN app_users u ON u.id = c.user_id
            WHERE u.school_id = s.id AND u.role = 'student' AND m.role = 'user' AND m.created_at >= now() - interval '30 days') AS ai_30,
          (SELECT max(e.created_at) FROM hk_events e WHERE e.school_id = s.id) AS last_activity
        FROM app_schools s${idle} ORDER BY s.is_active DESC, s.name LIMIT 1000`, range ? [range.start, range.end] : []);
    }
    if (kind === 'idle_students' || kind === 'low_score') {
      const range = rangeOr30(period);
      const params: unknown[] = [range.start, range.end, ...(school ? [school] : [])];
      const person = `u.id, u.full_name, u.user_code, u.role, s.name AS school_name, u.last_login_at, ${last('u')} AS last_activity,
          COALESCE((SELECT string_agg(DISTINCT c.name, ', ') FROM app_class_members m JOIN app_classes c ON c.id = m.class_id AND c.is_active WHERE m.user_id = u.id), '') AS classes`;
      if (kind === 'idle_students') {
        return this.db.query(`WITH pupils AS (${pupilsSql(school ? '$3' : null)})
          SELECT ${person} FROM pupils pu JOIN app_users u ON u.id = pu.id LEFT JOIN app_schools s ON s.id = u.school_id
          WHERE NOT EXISTS (SELECT 1 FROM hk_events e WHERE e.user_id = u.id AND e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz)
          ORDER BY s.name NULLS LAST, u.full_name LIMIT 1000`, params);
      }
      return this.db.query(`WITH pupils AS (${pupilsSql(school ? '$3' : null)}), ${QUIZ_CTE}
        SELECT ${person}, q.score::float8 AS score, q.quizzes FROM quiz q JOIN app_users u ON u.id = q.user_id LEFT JOIN app_schools s ON s.id = u.school_id
        WHERE q.score < ${QUIZ_LEVELS.dat} ORDER BY q.score, s.name NULLS LAST, u.full_name LIMIT 1000`, params);
    }
    if (kind === 'students' || kind === 'teachers' || kind === 'school_admins') {
      const role = kind === 'students' ? 'student' : kind === 'teachers' ? 'teacher' : 'school_admin';
      return this.db.query(`SELECT u.id, u.full_name, u.user_code, u.role, s.name AS school_name, u.last_login_at, ${last('u')} AS last_activity,
          COALESCE((SELECT string_agg(DISTINCT c.name, ', ') FROM app_class_members m JOIN app_classes c ON c.id = m.class_id AND c.is_active WHERE m.user_id = u.id), '') AS classes
        FROM app_users u LEFT JOIN app_schools s ON s.id = u.school_id
        WHERE u.role = $1 AND u.deleted_at IS NULL AND u.is_active = 1${scope('u.school_id')} ORDER BY s.name NULLS LAST, u.full_name LIMIT 1000`, [role]);
    }
    if (kind === 'classes') {
      // học sinh của lớp (thành viên vai trò học sinh); hoạt động / bài học / câu hỏi AI tính theo các học sinh đó
      const pupils = `SELECT m.user_id FROM app_class_members m JOIN app_users u ON u.id = m.user_id AND u.role = 'student' AND u.deleted_at IS NULL WHERE m.class_id = c.id`;
      return this.db.query(`SELECT c.id, c.name, c.grade, c.school_year, s.name AS school_name,
          (SELECT count(*)::int FROM (${pupils}) p) AS students,
          COALESCE((SELECT string_agg(u.full_name, ', ') FROM app_current_class_teachers t JOIN app_users u ON u.id = t.teacher_id WHERE t.class_id = c.id), '') AS teachers,
          (SELECT count(DISTINCT e.user_id)::int FROM hk_events e WHERE e.user_id IN (${pupils}) AND e.created_at >= now() - interval '7 days') AS active_7,
          (SELECT count(DISTINCT e.user_id)::int FROM hk_events e WHERE e.user_id IN (${pupils}) AND e.created_at >= now() - interval '30 days') AS active_30,
          (SELECT count(*)::int FROM hk_events e WHERE e.user_id IN (${pupils}) AND e.event = 'lesson_complete' AND e.created_at >= now() - interval '30 days') AS lessons_30,
          (SELECT count(*)::int FROM hk_ai_messages am JOIN hk_ai_conversations ac ON ac.id = am.conversation_id
            WHERE ac.user_id IN (${pupils}) AND am.role = 'user' AND am.created_at >= now() - interval '30 days') AS ai_30,
          (SELECT max(e.created_at) FROM hk_events e WHERE e.user_id IN (${pupils})) AS last_activity
        FROM app_classes c JOIN app_schools s ON s.id = c.school_id WHERE c.is_active${scope('c.school_id')} ORDER BY s.name, c.grade, c.name LIMIT 1000`);
    }
    const window = kind === 'active_today' ? `(e.created_at AT TIME ZONE ${VN})::date = (now() AT TIME ZONE ${VN})::date`
      : kind === 'active_7' ? "e.created_at >= now() - interval '7 days'" : kind === 'active_30' ? "e.created_at >= now() - interval '30 days'" : null;
    if (!window) throw new BadRequestException('Danh sách không hợp lệ');
    return this.db.query(`SELECT u.id, u.full_name, u.user_code, u.role, s.name AS school_name, count(*)::int AS events, max(e.created_at) AS last_activity
      FROM hk_events e JOIN app_users u ON u.id = e.user_id LEFT JOIN app_schools s ON s.id = u.school_id
      WHERE ${window}${scope('e.school_id')} GROUP BY u.id, s.name ORDER BY max(e.created_at) DESC LIMIT 1000`);
  }

  // ---------------------------------------------------------------------- QT.007 / AD.007: mức độ sử dụng theo thời gian
  async usage(user: UserRow, granularity: string, daysRaw?: number, period: Period = {}) {
    if (!['day', 'week', 'month'].includes(granularity)) throw new BadRequestException('Đơn vị thời gian là day, week hoặc month');
    if (user.role === 'school_admin' && !user.school_id) throw new ForbiddenException('Không xác định được trường');
    if (!['school_admin', 'root_admin'].includes(user.role)) throw new ForbiddenException('Chỉ quản trị xem được thống kê sử dụng');
    // 26/12/2026: có khoảng ngày chọn trên lịch (from, to) thì tính đúng khoảng đó, không thì số ngày gần nhất như trước
    const range = dayRange(period);
    const days = range ? range.days : Math.min(365, Math.max(7, Math.round(Number(daysRaw ?? (granularity === 'day' ? 30 : granularity === 'week' ? 90 : 365))) || 30));
    const school = user.role === 'school_admin' ? user.school_id : null;
    const trunc = granularity === 'day' ? 'day' : granularity;
    const bucket = (col: string): string => (granularity === 'month' ? `to_char(date_trunc('month', ${col} AT TIME ZONE ${VN}), 'YYYY-MM')` : `to_char(date_trunc('${trunc}', ${col} AT TIME ZONE ${VN}), 'YYYY-MM-DD')`);
    const params: unknown[] = range ? [range.start, range.end] : [days];
    if (school) params.push(school);
    const since = (col: string): string => (range ? `${col} >= $1::timestamptz AND ${col} < $2::timestamptz` : `${col} >= now() - ($1::int * interval '1 day')`);
    const mine = (col: string): string => (school ? ` AND ${col} = $${params.length}` : '');
    // ba truy vấn độc lập chạy cùng lúc (mỗi lượt tới Supabase khoảng 100 ms)
    const [ev, war, rooms] = await Promise.all([
      this.db.query<{ b: string; lessons: number; quizzes: number; battles: number; users: number }>(
        `SELECT ${bucket('e.created_at')} AS b, count(*) FILTER (WHERE e.event = 'lesson_complete')::int AS lessons, count(*) FILTER (WHERE e.event = 'attempt_finish')::int AS quizzes,
                count(*) FILTER (WHERE e.event IN ('battle_finish', 'minigame_finish'))::int AS battles, count(DISTINCT e.user_id)::int AS users
         FROM hk_events e WHERE ${since('e.created_at')}${mine('e.school_id')} GROUP BY 1`, params),
      this.db.query<{ b: string; n: number }>(
        `SELECT ${bucket('w.last_action_at')} AS b, count(*)::int AS n FROM hk_war_battles w JOIN app_users u ON u.id = w.user_id
         WHERE w.status IN ('won', 'lost') AND w.mode = 'play' AND ${since('w.last_action_at')}${mine('u.school_id')} GROUP BY 1`, params),
      this.db.query<{ b: string; n: number }>(
        `SELECT ${bucket('r.created_at')} AS b, count(*)::int AS n FROM hk_live_rooms r JOIN app_classes c ON c.id = r.class_id
         WHERE ${since('r.created_at')}${mine('c.school_id')} GROUP BY 1`, params),
    ]);
    const keys = new Set([...ev.map((r) => r.b), ...war.map((r) => r.b), ...rooms.map((r) => r.b)]);
    const items = [...keys].sort().map((b) => {
      const e = ev.find((r) => r.b === b), w = war.find((r) => r.b === b), r = rooms.find((x) => x.b === b);
      return { bucket: b, lessons: e?.lessons ?? 0, quizzes: e?.quizzes ?? 0, battles: (e?.battles ?? 0) + (w?.n ?? 0), rooms: r?.n ?? 0, users: e?.users ?? 0 };
    });
    return { granularity, days, from: range?.from ?? null, to: range?.to ?? null, items, totals: { lessons: items.reduce((n, i) => n + i.lessons, 0), quizzes: items.reduce((n, i) => n + i.quizzes, 0), battles: items.reduce((n, i) => n + i.battles, 0), rooms: items.reduce((n, i) => n + i.rooms, 0) } };
  }

  // ---------------------------------------------------------------------- QT.009 / AD.008: sử dụng AI
  async aiUsage(user: UserRow, daysRaw?: number, period: Period = {}) {
    if (!['school_admin', 'root_admin'].includes(user.role)) throw new ForbiddenException('Chỉ quản trị xem được thống kê AI');
    // 26/12/2026: khoảng ngày chọn trên lịch như mức độ sử dụng
    const range = dayRange(period);
    const days = range ? range.days : Math.min(90, Math.max(1, Math.round(Number(daysRaw ?? 30)) || 30));
    const school = user.role === 'school_admin' ? user.school_id : null;
    const params: unknown[] = range ? [range.start, range.end] : [days];
    if (school) params.push(school);
    const since = (col: string): string => (range ? `${col} >= $1::timestamptz AND ${col} < $2::timestamptz` : `${col} >= now() - ($1::int * interval '1 day')`);
    const scope = school ? `AND u.school_id = $${params.length}` : '';
    const base = `FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id JOIN app_users u ON u.id = c.user_id WHERE ${since('m.created_at')} ${scope}`;
    const ask = <R extends Record<string, unknown>>(sql: string, values: unknown[] = params): Promise<R[]> => this.db.query<R>(sql, values);
    const [[t], [answered], series, topics, [price], [over], [today]] = await Promise.all([
      ask<{ questions: number; refused: number; tokens_in: string; tokens_out: string; llm: number; users: number; reports: number }>(
        `SELECT count(*) FILTER (WHERE m.role = 'user')::int AS questions, count(*) FILTER (WHERE m.role = 'assistant' AND m.refused)::int AS refused, COALESCE(sum(m.tokens_in), 0) AS tokens_in, COALESCE(sum(m.tokens_out), 0) AS tokens_out,
                count(*) FILTER (WHERE m.answer_mode = 'llm')::int AS llm, count(DISTINCT c.user_id)::int AS users,
                (SELECT count(*)::int FROM hk_ai_reports r JOIN hk_ai_messages mm ON mm.id = r.message_id JOIN hk_ai_conversations cc ON cc.id = mm.conversation_id JOIN app_users uu ON uu.id = cc.user_id
                  WHERE ${since('r.created_at')} ${scope.replace(/u\./g, 'uu.')}) AS reports ${base}`),
      ask<{ n: string }>(`SELECT count(*) AS n ${base} AND m.role = 'assistant'`),
      // 27/12/2026: student_questions = câu hỏi của học sinh đang có tài khoản (biểu đồ "Trợ lý học tập", cùng cách đếm với khung "Chỉ số tổng quan")
      ask<{ day: string; questions: number; tokens: number; student_questions: number }>(
        `SELECT to_char(m.created_at AT TIME ZONE ${VN}, 'YYYY-MM-DD') AS day, count(*) FILTER (WHERE m.role = 'user')::int AS questions, COALESCE(sum(m.tokens_in + m.tokens_out), 0)::int AS tokens,
                count(*) FILTER (WHERE m.role = 'user' AND u.role = 'student' AND u.deleted_at IS NULL AND u.is_active = 1)::int AS student_questions ${base} GROUP BY 1 ORDER BY 1`),
      ask<{ kind: string; id: number; title: string; asked: number }>(
        `SELECT cit->>'kind' AS kind, (cit->>'id')::int AS id, cit->>'title' AS title, count(DISTINCT m.id)::int AS asked ${base.replace('WHERE', ', jsonb_array_elements(m.citations) cit WHERE')} AND m.role = 'assistant' AND NOT m.refused GROUP BY 1, 2, 3 ORDER BY asked DESC, title LIMIT 10`),
      ask<{ price_in: number; price_out: number; daily_per_school: number }>('SELECT price_in::float8 AS price_in, price_out::float8 AS price_out, daily_per_school FROM hk_ai_settings WHERE id = 1 AND school_id IS NULL', []),
      school ? ask<{ daily_per_school: number | null }>('SELECT daily_per_school FROM hk_ai_school_limits WHERE school_id = $1', [school]) : [],
      school ? ask<{ n: string }>(`SELECT count(*) AS n FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id JOIN app_users u ON u.id = c.user_id
        WHERE u.school_id = $1 AND m.role = 'user' AND (m.created_at AT TIME ZONE ${VN})::date = (now() AT TIME ZONE ${VN})::date`, [school]) : [],
    ]);
    const answers = num(answered.n);
    const out: Record<string, unknown> = {
      days, from: range?.from ?? null, to: range?.to ?? null, questions: t.questions, answers, refused: t.refused, refusal_rate: pct(t.refused, answers), tokens_in: num(t.tokens_in), tokens_out: num(t.tokens_out), llm_answers: t.llm, users: t.users, reported: t.reports, series, topics,
      cost_usd: Math.round(((num(t.tokens_in) * price.price_in + num(t.tokens_out) * price.price_out) / 1_000_000) * 10000) / 10000, price,
    };
    if (school) {
      const used = num(today.n);
      const limit = over?.daily_per_school ?? price.daily_per_school;
      out.quota = { limit, used_today: used, remaining: Math.max(0, limit - used) };
    }
    return out;
  }

  // ---------------------------------------------------------------------- khung "Chỉ số tổng quan" của Thống kê hệ thống / Thống kê trường
  /**
   * 27/12/2026 (bốn ô so sánh của 26/12 người dùng thấy "vẫn chưa có ý nghĩa"; người dùng chọn "Học tốt không, ai cần nhắc"): học sinh học tới đâu,
   * học có tốt không, ai cần nhắc – trong khoảng ngày đã chọn (không chọn thì 30 ngày gần nhất).
   * - Tiến độ Hành trình Đông A tính tới hết ngày cuối của khoảng: số chặng đã công bố trung bình mỗi học sinh hoàn thành, số chặng trung bình mỗi em
   *   hoàn thành thêm trong khoảng, số em xong từng phần (xong mọi chặng của phần đó), số em xong mọi chặng.
   * - Điểm quiz tổng thang 10 (QUIZ_CTE) trung bình của các em có làm trong khoảng, số em ở từng mức Tốt / Khá / Đạt / Chưa đạt theo mốc của QUIZ_LEVELS.
   * - Cần chú ý: học sinh không có hoạt động học nào trong khoảng, học sinh điểm quiz tổng dưới 5, trường đang hoạt động chưa có học sinh nào học
   *   (chỉ quản trị tổng), câu hỏi học sinh gửi Trợ lý học tập chưa trả lời được (từ chối). Danh sách cụ thể: details() idle_students / low_score / idle_schools.
   * Học sinh là tài khoản học sinh đang hoạt động hiện nay; câu hỏi Trợ lý học tập chỉ đếm câu của các em đó (27/12/2026, lần 4: như trang "Sử dụng và Trợ lý học tập").
   * Quản trị trường chỉ thấy trường mình. Một truy vấn, một lượt tới cơ sở dữ liệu.
   */
  async summary(user: UserRow, period: Period = {}) {
    if (!['school_admin', 'root_admin'].includes(user.role)) throw new ForbiddenException('Chỉ quản trị xem được thống kê');
    if (user.role === 'school_admin' && !user.school_id) throw new ForbiddenException('Không xác định được trường');
    const school = user.role === 'school_admin' ? user.school_id : null;
    // $3 trường của quản trị trường; quản trị tổng thêm số trường và số trường chưa có học sinh học
    return this.periodSummary(rangeOr30(period), pupilsSql(school ? '$3' : null), school ? [school] : [], !school);
  }

  /**
   * Phần tính của khung "Chỉ số tổng quan" cho một nhóm học sinh (CTE `pupils`, cột id và school_id), dùng chung cho Thống kê hệ thống, Thống kê trường (summary)
   * và trang tổng quan "Thống kê lớp" của giáo viên (classesSummary, 27/12/2026, lần 10). $1 đầu khoảng, $2 ngay sau ngày cuối (lọc nửa mở [$1, $2)),
   * `extra` là tham số từ $3 của câu `pupils`; `withSchools`: thêm số trường đang hoạt động và trường chưa có học sinh học (chỉ quản trị tổng).
   */
  private async periodSummary(range: { from: string; to: string; days: number; start: string; end: string }, pupils: string, extra: unknown[], withSchools: boolean) {
    const params: unknown[] = [range.start, range.end, ...extra];
    const [r] = await this.db.query<SummaryRow>(
      `WITH pupils AS (${pupils}),
       stages AS (SELECT id, campaign_no FROM hk_saga_stages WHERE status = 'published'),
       done AS (
         SELECT p.user_id, st.campaign_no, count(*) FILTER (WHERE p.completed_at < $2::timestamptz)::int AS by_end,
                count(*) FILTER (WHERE p.completed_at < $1::timestamptz)::int AS by_start
         FROM hk_saga_progress p JOIN pupils pu ON pu.id = p.user_id JOIN stages st ON st.id = p.stage_id
         WHERE p.completed_at IS NOT NULL GROUP BY p.user_id, st.campaign_no
       ),
       prog AS (SELECT user_id, sum(by_end)::int AS by_end, sum(by_start)::int AS by_start FROM done GROUP BY user_id),
       act AS (SELECT DISTINCT e.user_id FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz),
       ${QUIZ_CTE},
       ai AS (
         SELECT count(*) FILTER (WHERE m.role = 'user')::int AS questions, count(*) FILTER (WHERE m.role = 'assistant')::int AS answers,
                count(*) FILTER (WHERE m.role = 'assistant' AND m.refused)::int AS refused
         FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id JOIN pupils pu ON pu.id = c.user_id
         WHERE m.created_at >= $1::timestamptz AND m.created_at < $2::timestamptz
       )
       SELECT (SELECT count(*)::int FROM pupils) AS students, (SELECT count(*)::int FROM act) AS learners, (SELECT count(*)::int FROM stages) AS stages,
              (SELECT COALESCE(sum(by_end), 0)::int FROM prog) AS done_end, (SELECT COALESCE(sum(by_start), 0)::int FROM prog) AS done_start,
              (SELECT count(*)::int FROM prog WHERE by_end > 0 AND by_end >= (SELECT count(*) FROM stages)) AS finished_all,
              (SELECT COALESCE(json_agg(json_build_object('part', pt.campaign_no, 'stages', pt.n,
                        'students', (SELECT count(*)::int FROM done d WHERE d.campaign_no = pt.campaign_no AND d.by_end >= pt.n)) ORDER BY pt.campaign_no), '[]'::json)
                 FROM (SELECT campaign_no, count(*)::int AS n FROM stages WHERE campaign_no IS NOT NULL GROUP BY campaign_no) pt) AS parts,
              (SELECT count(*)::int FROM quiz) AS quiz_students, (SELECT round(avg(score), 1)::float8 FROM quiz) AS quiz_avg,
              (SELECT count(*)::int FROM quiz WHERE score >= ${QUIZ_LEVELS.tot}) AS tot,
              (SELECT count(*)::int FROM quiz WHERE score >= ${QUIZ_LEVELS.kha} AND score < ${QUIZ_LEVELS.tot}) AS kha,
              (SELECT count(*)::int FROM quiz WHERE score >= ${QUIZ_LEVELS.dat} AND score < ${QUIZ_LEVELS.kha}) AS dat,
              (SELECT count(*)::int FROM quiz WHERE score < ${QUIZ_LEVELS.dat}) AS chua_dat,
              ai.questions, ai.answers, ai.refused${withSchools ? `,
              (SELECT count(*)::int FROM app_schools WHERE is_active) AS schools,
              (SELECT count(*)::int FROM app_schools s WHERE s.is_active AND NOT EXISTS (SELECT 1 FROM act a JOIN pupils pu ON pu.id = a.user_id WHERE pu.school_id = s.id)) AS idle_schools` : ''}
       FROM ai`, params);
    // số chặng trung bình mỗi học sinh, một chữ số thập phân; trường chưa có học sinh thì không có trung bình
    const perStudent = (n: number): number | null => (r.students ? Math.round((n / r.students) * 10) / 10 : null);
    return {
      from: range.from, to: range.to, days: range.days,
      students: r.students, learners: r.learners, schools: withSchools ? r.schools ?? 0 : null, stages: r.stages,
      progress: { avg: perStudent(r.done_end), gained: perStudent(r.done_end - r.done_start), finished_all: r.finished_all, parts: r.parts },
      quiz: { students: r.quiz_students, avg: r.quiz_avg, levels: { tot: r.tot, kha: r.kha, dat: r.dat, chua_dat: r.chua_dat } },
      attention: { idle_students: r.students - r.learners, low_score: r.chua_dat, idle_schools: withSchools ? r.idle_schools ?? 0 : null },
      ai: { questions: r.questions, answers: r.answers, refused: r.refused },
    };
  }

  // ---------------------------------------------------------------------- "Lớp và học sinh" / "Thống kê lớp": bảng theo từng lớp (27/12/2026, lần 4)
  /**
   * Người dùng: "cần làm tổng quan thui này quá chi tiết rồi và cũng không hiểu gì luôn" (trang một lớp có sáu đồng hồ và nhiều thẻ), chọn "Bảng theo từng lớp".
   * Mỗi lớp đang hoạt động trong phạm vi người xem (giáo viên: lớp mình phụ trách; quản trị trường: lớp của trường) một dòng, trong khoảng ngày đã chọn
   * (không chọn thì 30 ngày gần nhất), cùng cách tính với khung "Chỉ số tổng quan": sĩ số là học sinh đang có tài khoản; số em có hoạt động học trong khoảng;
   * tiến độ Hành trình Đông A tính tới hết ngày cuối (số chặng đã công bố trung bình mỗi em hoàn thành, một chữ số thập phân); điểm quiz tổng thang 10 trung bình
   * của các em có làm (QUIZ_CTE); cần chú ý: số em chưa học trong khoảng, số em điểm quiz tổng dưới 5. Hai lượt tới cơ sở dữ liệu (danh sách lớp, số liệu).
   */
  async classesOverview(user: UserRow, period: Period = {}) {
    const range = rangeOr30(period);
    const list = (await this.classes(user)).filter((c) => c.is_active);
    const [r] = await this.db.query<{ stages: number; rows: Array<{ id: number; students: number; learners: number; done: number; quiz_students: number; quiz_avg: number | null; low_score: number }> }>(
      `WITH members AS (
         SELECT DISTINCT m.class_id, u.id AS user_id FROM app_class_members m
         JOIN app_users u ON u.id = m.user_id AND u.role = 'student' AND u.deleted_at IS NULL AND u.is_active = 1
         WHERE m.class_id = ANY($3::int[])
       ),
       pupils AS (SELECT DISTINCT user_id AS id FROM members),
       prog AS (
         SELECT p.user_id, count(*)::int AS done FROM hk_saga_progress p JOIN pupils pu ON pu.id = p.user_id JOIN hk_saga_stages st ON st.id = p.stage_id AND st.status = 'published'
         WHERE p.completed_at < $2::timestamptz GROUP BY p.user_id
       ),
       act AS (SELECT DISTINCT e.user_id FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz),
       ${QUIZ_CTE},
       per AS (
         SELECT mb.class_id AS id, count(*)::int AS students, count(a.user_id)::int AS learners, COALESCE(sum(pr.done), 0)::int AS done,
                count(q.user_id)::int AS quiz_students, round(avg(q.score), 1)::float8 AS quiz_avg, count(*) FILTER (WHERE q.score < ${QUIZ_LEVELS.dat})::int AS low_score
         FROM members mb LEFT JOIN act a ON a.user_id = mb.user_id LEFT JOIN prog pr ON pr.user_id = mb.user_id LEFT JOIN quiz q ON q.user_id = mb.user_id
         GROUP BY mb.class_id
       )
       SELECT (SELECT count(*)::int FROM hk_saga_stages WHERE status = 'published') AS stages, COALESCE((SELECT json_agg(per) FROM per), '[]'::json) AS rows`,
      [range.start, range.end, list.map((c) => c.id)]);
    const byId = new Map(r.rows.map((x) => [x.id, x]));
    const classes: ClassOverviewRow[] = list.map((c) => {
      const x = byId.get(c.id);
      const students = x?.students ?? 0, learners = x?.learners ?? 0;
      return {
        id: c.id, name: c.name, grade: c.grade, school_name: c.school_name, year_label: c.year_label, teachers: c.teachers,
        students, learners, idle: students - learners, progress: students ? Math.round(((x?.done ?? 0) / students) * 10) / 10 : null,
        quiz_students: x?.quiz_students ?? 0, quiz_avg: x?.quiz_avg ?? null, low_score: x?.low_score ?? 0,
      };
    });
    return { from: range.from, to: range.to, days: range.days, stages: r.stages, classes };
  }

  /**
   * Học sinh của một lớp, mở từ bảng theo từng lớp (27/12/2026): số chặng Hành trình Đông A đã hoàn thành tới hết ngày cuối của khoảng, điểm quiz tổng thang 10
   * trong khoảng, có học trong khoảng không, hoạt động gần nhất (mọi lúc). Giáo viên chỉ mở được lớp mình phụ trách, quản trị trường lớp của trường.
   */
  async classStudents(user: UserRow, classId: number, period: Period = {}) {
    const range = rangeOr30(period);
    const info = await this.assertClass(user, classId);
    const [r] = await this.db.query<{ stages: number; students: ClassStudentRow[] }>(
      `WITH pupils AS (
         SELECT u.id, u.full_name, u.user_code FROM app_class_members m
         JOIN app_users u ON u.id = m.user_id AND u.role = 'student' AND u.deleted_at IS NULL AND u.is_active = 1 WHERE m.class_id = $3
       ),
       prog AS (
         SELECT p.user_id, count(*)::int AS done FROM hk_saga_progress p JOIN pupils pu ON pu.id = p.user_id JOIN hk_saga_stages st ON st.id = p.stage_id AND st.status = 'published'
         WHERE p.completed_at < $2::timestamptz GROUP BY p.user_id
       ),
       act AS (SELECT DISTINCT e.user_id FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz),
       last AS (SELECT e.user_id, max(e.created_at) AS at FROM hk_events e JOIN pupils pu ON pu.id = e.user_id GROUP BY e.user_id),
       ${QUIZ_CTE}
       SELECT (SELECT count(*)::int FROM hk_saga_stages WHERE status = 'published') AS stages,
              COALESCE((SELECT json_agg(json_build_object('id', pu.id, 'full_name', pu.full_name, 'user_code', pu.user_code, 'stages_done', COALESCE(pr.done, 0),
                          'quiz_score', q.score::float8, 'quizzes', COALESCE(q.quizzes, 0), 'learned', a.user_id IS NOT NULL, 'last_activity', l.at) ORDER BY pu.full_name, pu.id)
                        FROM pupils pu LEFT JOIN prog pr ON pr.user_id = pu.id LEFT JOIN act a ON a.user_id = pu.id LEFT JOIN last l ON l.user_id = pu.id LEFT JOIN quiz q ON q.user_id = pu.id), '[]'::json) AS students`,
      [range.start, range.end, classId]);
    return {
      from: range.from, to: range.to, days: range.days, stages: r.stages,
      class: { id: info.id, name: info.name, grade: info.grade, school_name: info.school_name, year_label: info.year_label, teachers: info.teachers },
      students: r.students,
    };
  }

  // ---------------------------------------------------------------------- trang tổng quan "Thống kê lớp" của giáo viên (27/12/2026, lần 10)
  /** Lớp đang hoạt động trong phạm vi người xem (giáo viên: lớp đang phụ trách); có `classId` thì chỉ lớp đó, lớp ngoài phạm vi hoặc đã kết thúc báo không tìm thấy */
  private async scopeOf(user: UserRow, classId?: number): Promise<ClassInfo[]> {
    const list = (await this.classes(user)).filter((c) => c.is_active);
    if (classId === undefined) return list;
    const one = list.find((c) => c.id === classId);
    if (!one) throw notFound('lớp');
    return [one];
  }

  /**
   * Người dùng: "thống kê lớp bên trang giáo viên cần làm chi tiết và rõ hơn nè như cái tổng quan á" (trước đây trang chỉ có bảng theo từng lớp).
   * Cùng bố cục với trang Tổng quan của Thống kê trường, tính trên học sinh đang có tài khoản của các lớp đang phụ trách, hoặc một lớp `classId`:
   * - now: số liệu hiện tại như hàng chỉ số của Thống kê trường – số học sinh, số em có hoạt động hôm nay (giờ Việt Nam) và số lượt học hôm nay, số em có hoạt động 7 ngày qua;
   * - trend: theo ngày trong khoảng đã chọn (dài hơn 92 ngày thì theo tuần) – số em có hoạt động, bài học, quiz, trận đánh và mini-game (cả trận thẻ tướng),
   *   phòng Thi cùng lớp của các lớp đó, câu hỏi các em gửi Trợ lý học tập; chỉ trả mốc có số liệu, giao diện tự thêm mốc trống;
   * - summary: khung "Chỉ số tổng quan" (periodSummary), cùng cách tính với Thống kê trường.
   * Hai truy vấn chạy cùng lúc.
   */
  async classesSummary(user: UserRow, period: Period = {}, classId?: number) {
    const range = rangeOr30(period);
    const scope = await this.scopeOf(user, classId);
    const ids = scope.map((c) => c.id);
    const granularity: 'day' | 'week' = range.days > DAILY_MAX_DAYS ? 'week' : 'day';
    const bucket = (col: string): string => `to_char(date_trunc('${granularity}', ${col} AT TIME ZONE ${VN}), 'YYYY-MM-DD')`;
    const inRange = (col: string): string => `${col} >= $1::timestamptz AND ${col} < $2::timestamptz`;
    const today = (col: string): string => `(${col} AT TIME ZONE ${VN})::date = (now() AT TIME ZONE ${VN})::date`;
    const pupils = classPupilsSql('$3');
    const [summary, [t]] = await Promise.all([
      this.periodSummary(range, pupils, [ids], false),
      this.db.query<{ students: number; active_today: number; activities_today: number; active_week: number; trend: ClassTrendPoint[] }>(
        `WITH pupils AS (${pupils}),
         ev AS (
           SELECT ${bucket('e.created_at')} AS b, count(*) FILTER (WHERE e.event = 'lesson_complete')::int AS lessons, count(*) FILTER (WHERE e.event = 'attempt_finish')::int AS quizzes,
                  count(*) FILTER (WHERE e.event IN ('battle_finish', 'minigame_finish'))::int AS battles, count(DISTINCT e.user_id)::int AS users
           FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE ${inRange('e.created_at')} GROUP BY 1
         ),
         war AS (
           SELECT ${bucket('w.last_action_at')} AS b, count(*)::int AS n FROM hk_war_battles w JOIN pupils pu ON pu.id = w.user_id
           WHERE w.status IN ('won', 'lost') AND w.mode = 'play' AND ${inRange('w.last_action_at')} GROUP BY 1
         ),
         rooms AS (SELECT ${bucket('r.created_at')} AS b, count(*)::int AS n FROM hk_live_rooms r WHERE r.class_id = ANY($3::int[]) AND ${inRange('r.created_at')} GROUP BY 1),
         ai AS (
           SELECT ${bucket('m.created_at')} AS b, count(*)::int AS n FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id JOIN pupils pu ON pu.id = c.user_id
           WHERE m.role = 'user' AND ${inRange('m.created_at')} GROUP BY 1
         ),
         keys AS (SELECT b FROM ev UNION SELECT b FROM war UNION SELECT b FROM rooms UNION SELECT b FROM ai)
         SELECT (SELECT count(*)::int FROM pupils) AS students,
                (SELECT count(DISTINCT e.user_id)::int FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE ${today('e.created_at')}) AS active_today,
                (SELECT count(*)::int FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE e.event = ANY($4::text[]) AND ${today('e.created_at')}) AS activities_today,
                (SELECT count(DISTINCT e.user_id)::int FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE e.created_at >= now() - interval '7 days') AS active_week,
                COALESCE((SELECT json_agg(json_build_object('bucket', k.b, 'users', COALESCE(ev.users, 0), 'lessons', COALESCE(ev.lessons, 0), 'quizzes', COALESCE(ev.quizzes, 0),
                            'battles', COALESCE(ev.battles, 0) + COALESCE(war.n, 0), 'rooms', COALESCE(rooms.n, 0), 'questions', COALESCE(ai.n, 0)) ORDER BY k.b)
                          FROM keys k LEFT JOIN ev ON ev.b = k.b LEFT JOIN war ON war.b = k.b LEFT JOIN rooms ON rooms.b = k.b LEFT JOIN ai ON ai.b = k.b), '[]'::json) AS trend`,
        [range.start, range.end, ids, ACTIVITY]),
    ]);
    const one = classId === undefined ? null : scope[0];
    return {
      from: range.from, to: range.to, days: range.days, granularity, classes: scope.length,
      class: one ? { id: one.id, name: one.name, grade: one.grade, school_name: one.school_name, year_label: one.year_label, teachers: one.teachers } : null,
      now: { students: t.students, active_today: t.active_today, activities_today: t.activities_today, active_week: t.active_week },
      trend: t.trend, summary,
    };
  }

  /**
   * Danh sách học sinh sau một số liệu của trang tổng quan "Thống kê lớp" (27/12/2026, lần 10), chỉ học sinh của các lớp đang phụ trách (hoặc một lớp `classId`):
   * students – mọi em; active_today / active_7 – em có hoạt động hôm nay / trong 7 ngày qua, kèm số lượt; idle_students – em không có hoạt động học nào
   * trong khoảng ngày đã chọn; low_score – em có điểm quiz tổng dưới 5 trong khoảng (cùng cách tính với details() của quản trị). Cột Lớp chỉ ghi lớp trong phạm vi.
   */
  async classDetails(user: UserRow, kind: string, period: Period = {}, classId?: number) {
    if (!(CLASS_DETAIL_KINDS as readonly string[]).includes(kind)) throw new BadRequestException('Danh sách không hợp lệ');
    const ranged = kind === 'idle_students' || kind === 'low_score';
    const range = ranged ? rangeOr30(period) : null;
    const ids = (await this.scopeOf(user, classId)).map((c) => c.id);
    // danh sách theo khoảng: $1 đầu khoảng, $2 ngay sau ngày cuối (như QUIZ_CTE), $3 các lớp; danh sách hiện tại: $1 các lớp
    const p = ranged ? '$3' : '$1';
    const person = `u.id, u.full_name, u.user_code, u.role, u.last_login_at, (SELECT max(e.created_at) FROM hk_events e WHERE e.user_id = u.id) AS last_activity,
        COALESCE((SELECT string_agg(DISTINCT c.name, ', ') FROM app_class_members m JOIN app_classes c ON c.id = m.class_id WHERE m.user_id = u.id AND m.class_id = ANY(${p}::int[])), '') AS classes`;
    const pupils = `pupils AS (${classPupilsSql(p)})`;
    if (kind === 'students') return this.db.query(`WITH ${pupils} SELECT ${person} FROM pupils pu JOIN app_users u ON u.id = pu.id ORDER BY u.full_name, u.id LIMIT 1000`, [ids]);
    if (!range) {
      const window = kind === 'active_today' ? `(e.created_at AT TIME ZONE ${VN})::date = (now() AT TIME ZONE ${VN})::date` : "e.created_at >= now() - interval '7 days'";
      return this.db.query(`WITH ${pupils}, act AS (SELECT e.user_id, count(*)::int AS events, max(e.created_at) AS at FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE ${window} GROUP BY e.user_id)
        SELECT ${person}, a.events FROM act a JOIN app_users u ON u.id = a.user_id ORDER BY a.at DESC, u.full_name, u.id LIMIT 1000`, [ids]);
    }
    const params: unknown[] = [range.start, range.end, ids];
    if (kind === 'idle_students') {
      return this.db.query(`WITH ${pupils} SELECT ${person} FROM pupils pu JOIN app_users u ON u.id = pu.id
        WHERE NOT EXISTS (SELECT 1 FROM hk_events e WHERE e.user_id = u.id AND e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz) ORDER BY u.full_name, u.id LIMIT 1000`, params);
    }
    return this.db.query(`WITH ${pupils}, ${QUIZ_CTE}
      SELECT ${person}, q.score::float8 AS score, q.quizzes FROM quiz q JOIN app_users u ON u.id = q.user_id
      WHERE q.score < ${QUIZ_LEVELS.dat} ORDER BY q.score, u.full_name, u.id LIMIT 1000`, params);
  }

  // ---------------------------------------------------------------------- "Sử dụng và Trợ lý học tập" của Thống kê trường (27/12/2026, lần 4)
  /**
   * Người dùng: "sử dụng ai á thì quá là khó hiểu đổi luôn" (đồng hồ, token, hạn mức, tư liệu), chọn "Ba câu hỏi rõ ràng". Trong khoảng ngày đã chọn
   * (không chọn thì 30 ngày gần nhất), chỉ tính học sinh đang có tài khoản (của trường, với quản trị trường):
   * 1. Học sinh có vào học đều không: số em có hoạt động học, số em học từng ngày / từng tuần (giờ Việt Nam), trung bình mỗi ngày, số ngày có học sinh học,
   *    thứ trong tuần học sinh học nhiều nhất (cộng số em học của các ngày cùng thứ).
   * 2. Học sinh đã làm gì, theo các bước của chặng trên trang học sinh: Nghe kể chuyện (xem hết video), Làm bài quiz tổng, Vào trận đánh (trận đánh xong),
   *    Hoàn thành chặng (lần đầu), Thách đấu (số trận có học sinh đấu xong), Thi cùng lớp (số phòng có học sinh vào).
   * 3. Trợ lý học tập: số em đã hỏi, số câu hỏi, số câu trả lời được, chưa trả lời được (theo lý do), bị báo sai. Chỉ đếm, không đọc nội dung câu hỏi.
   * Một truy vấn, một lượt tới cơ sở dữ liệu.
   */
  async usageOverview(user: UserRow, period: Period = {}) {
    if (!['school_admin', 'root_admin'].includes(user.role)) throw new ForbiddenException('Chỉ quản trị xem được thống kê sử dụng');
    if (user.role === 'school_admin' && !user.school_id) throw new ForbiddenException('Không xác định được trường');
    const range = rangeOr30(period);
    const school = user.role === 'school_admin' ? user.school_id : null;
    const params: unknown[] = [range.start, range.end, ...(school ? [school] : [])];
    const [r] = await this.db.query<UsageOverviewRow>(
      `WITH pupils AS (${pupilsSql(school ? '$3' : null)}),
       ev AS (
         SELECT e.user_id, e.event, e.ref_type, e.ref_id, (e.created_at AT TIME ZONE ${VN})::date AS day
         FROM hk_events e JOIN pupils pu ON pu.id = e.user_id WHERE e.created_at >= $1::timestamptz AND e.created_at < $2::timestamptz
       ),
       ai AS (
         SELECT count(*) FILTER (WHERE m.role = 'user')::int AS questions, count(DISTINCT c.user_id) FILTER (WHERE m.role = 'user')::int AS askers,
                count(*) FILTER (WHERE m.role = 'assistant' AND NOT m.refused)::int AS answered, count(*) FILTER (WHERE m.role = 'assistant' AND m.refused)::int AS refused,
                ${REFUSAL_KEYS.map((k) => `count(*) FILTER (WHERE m.role = 'assistant' AND m.refused AND m.refusal_reason = '${k}')::int AS ${k}`).join(', ')}
         FROM hk_ai_messages m JOIN hk_ai_conversations c ON c.id = m.conversation_id JOIN pupils pu ON pu.id = c.user_id
         WHERE m.created_at >= $1::timestamptz AND m.created_at < $2::timestamptz
       )
       SELECT (SELECT count(*)::int FROM pupils) AS students, (SELECT count(DISTINCT user_id)::int FROM ev) AS learners,
              (SELECT COALESCE(json_agg(json_build_object('day', to_char(d.day, 'YYYY-MM-DD'), 'students', d.n) ORDER BY d.day), '[]'::json)
                 FROM (SELECT day, count(DISTINCT user_id)::int AS n FROM ev GROUP BY day) d) AS daily,
              (SELECT COALESCE(json_agg(json_build_object('week', to_char(w.week, 'YYYY-MM-DD'), 'students', w.n) ORDER BY w.week), '[]'::json)
                 FROM (SELECT date_trunc('week', day)::date AS week, count(DISTINCT user_id)::int AS n FROM ev GROUP BY 1) w) AS weekly,
              (SELECT count(*)::int FROM ev WHERE event = 'story_done' AND ref_type = 'saga_stage') AS stories,
              (SELECT count(*)::int FROM ev WHERE event = 'attempt_finish' AND ref_type = 'saga_stage') AS quizzes,
              (SELECT count(*)::int FROM ev WHERE event = 'battle_finish' AND ref_type IN ('saga_stage', 'saga_topdown')) AS battles,
              (SELECT count(*)::int FROM hk_saga_progress p JOIN pupils pu ON pu.id = p.user_id JOIN hk_saga_stages st ON st.id = p.stage_id AND st.status = 'published'
                WHERE p.completed_at >= $1::timestamptz AND p.completed_at < $2::timestamptz) AS stages_done,
              (SELECT count(DISTINCT ref_id)::int FROM ev WHERE event = 'attempt_finish' AND ref_type = 'saga_duel') AS duels,
              (SELECT count(DISTINCT lp.room_id)::int FROM hk_live_players lp JOIN pupils pu ON pu.id = lp.user_id WHERE lp.joined_at >= $1::timestamptz AND lp.joined_at < $2::timestamptz) AS live_rooms,
              (SELECT count(*)::int FROM hk_ai_reports rp JOIN hk_ai_messages m ON m.id = rp.message_id JOIN hk_ai_conversations c ON c.id = m.conversation_id JOIN pupils pu ON pu.id = c.user_id
                WHERE rp.created_at >= $1::timestamptz AND rp.created_at < $2::timestamptz) AS reported,
              ai.*
       FROM ai`, params);
    // thứ trong tuần (Thứ Hai = 0 … Chủ Nhật = 6): cộng số em học của mọi ngày cùng thứ trong khoảng
    const weekdays = [0, 0, 0, 0, 0, 0, 0];
    for (const d of r.daily) weekdays[(new Date(`${d.day}T00:00:00Z`).getUTCDay() + 6) % 7] += d.students;
    const top = Math.max(...weekdays);
    const studentDays = r.daily.reduce((n, d) => n + d.students, 0);
    return {
      from: range.from, to: range.to, days: range.days,
      attendance: {
        students: r.students, learners: r.learners, per_day: Math.round((studentDays / range.days) * 10) / 10,
        active_days: r.daily.filter((d) => d.students > 0).length, weekdays, busiest_weekday: top > 0 ? weekdays.indexOf(top) : null,
        daily: r.daily, weekly: r.weekly,
      },
      activity: { stories: r.stories, quizzes: r.quizzes, battles: r.battles, stages_done: r.stages_done, duels: r.duels, live_rooms: r.live_rooms },
      assistant: {
        askers: r.askers, questions: r.questions, answered: r.answered, refused: r.refused, reported: r.reported,
        refused_by: Object.fromEntries(REFUSAL_KEYS.map((k) => [k, r[k]])) as Record<(typeof REFUSAL_KEYS)[number], number>,
      },
    };
  }

  // ---------------------------------------------------------------------- AD.009: thống kê nội dung
  async contentStats() {
    const status = async (label: string, table: string): Promise<{ key: string; label: string; total: number; draft: number; verified: number; published: number }> => {
      const r = await this.db.query<{ status: string; n: number }>(`SELECT status, count(*)::int AS n FROM ${table} GROUP BY status`);
      const c = (s: string) => r.find((x) => x.status === s)?.n ?? 0;
      return { key: table, label, total: r.reduce((n, x) => n + x.n, 0), draft: c('draft'), verified: c('verified'), published: c('published') };
    };
    const history = [['Cuộc kháng chiến', 'hist_campaigns'], ['Nhân vật', 'hist_figures'], ['Sự kiện', 'hist_events'], ['Địa danh', 'hist_places'], ['Trận đánh', 'hist_battles'], ['Tư liệu', 'hist_sources'], ['Thuật ngữ', 'hist_terms']] as const;
    const learning = [['Bài học', 'hk_lessons'], ['Hành trình', 'hk_journeys'], ['Kịch bản trận đánh', 'hk_scenarios'], ['Mini-game', 'hk_minigames'], ['Màn chơi thẻ tướng', 'hk_stages']] as const;
    const count = async (table: string): Promise<number> => num((await this.db.query<{ n: string }>(`SELECT count(*) AS n FROM ${table}`))[0].n);
    const { questions, ...rest } = await together({
      history: Promise.all(history.map(([l, t]) => status(l, t))), learning: Promise.all(learning.map(([l, t]) => status(l, t))),
      questions: this.db.query<{ scope: string; n: number }>('SELECT scope, count(*)::int AS n FROM hk_questions GROUP BY scope'), quizzes: count('hk_quizzes'), ai_chunks: count('hk_ai_chunks'),
    });
    return { ...rest, questions: { total: questions.reduce((n, r) => n + r.n, 0), by_scope: Object.fromEntries(questions.map((r) => [r.scope, r.n])) } };
  }

  // ---------------------------------------------------------------------- bảng cho báo cáo xuất file
  /** Tên, mã trường và phường/xã cho phần đầu báo cáo (như file danh sách lớp); `null` là báo cáo toàn hệ thống */
  async reportSchool(schoolId: number | null | undefined): Promise<{ name: string; code: string | null; region: string | null } | null> {
    if (!schoolId) return null;
    return (await this.db.query<{ name: string; code: string | null; region: string | null; city: string | null; address: string | null }>('SELECT name, school_code AS code, region, city, address FROM app_schools WHERE id = $1', [schoolId]))[0] ?? null;
  }

  /** Phần đầu PDF theo thể thức văn bản của nhà trường (như PDF danh sách lớp của quản trị trường): tên, mã, địa phương, logo đã xác minh */
  async pdfSchool(schoolId: number | null | undefined): Promise<PdfSchool | null> {
    if (!schoolId) return null;
    const s = (await this.db.query<{ name: string; code: string | null; region: string | null; city: string | null; address: string | null; directory_code: string | null; logo_url: string | null }>(
      'SELECT name, school_code AS code, region, city, address, directory_code, logo_url FROM app_schools WHERE id = $1', [schoolId]))[0];
    return s ? { name: s.name, code: s.code, region: s.region, city: s.city, address: s.address, logo: await schoolPdfLogo(this.db, s) } : null;
  }

  async exportRows(user: UserRow, classId: number, period: Period) {
    const info = await this.assertClass(user, classId);
    const s: RecoSettings = await this.reco.settings();
    const dash = await this.dashboard(user, classId, period);
    const topics = await this.classTopics(user, classId, period);
    const assignments = await this.db.query(
      `SELECT a.title, a.kind, a.due_at, (SELECT count(*)::int FROM hk_submissions s WHERE s.assignment_id = a.id AND s.submitted_at IS NOT NULL) AS submitted,
              (SELECT round(avg(s.best_percent))::int FROM hk_submissions s WHERE s.assignment_id = a.id AND s.submitted_at IS NOT NULL) AS avg_percent
       FROM hk_assignments a WHERE a.class_id = $1 AND a.status = 'active'${startOf(period.from) ? ' AND a.due_at >= $2' : ''}${endOf(period.to) ? ` AND a.due_at <= $${startOf(period.from) ? 3 : 2}` : ''} ORDER BY a.due_at`,
      [classId, ...(startOf(period.from) ? [startOf(period.from)] : []), ...(endOf(period.to) ? [endOf(period.to)] : [])]);
    return { info, dash, topics, assignments, weakThreshold: s.weak_threshold };
  }
}

export type { TopicRow };
