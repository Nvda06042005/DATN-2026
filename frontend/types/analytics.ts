/** Kiểu dữ liệu gợi ý học tập, thống kê và báo cáo (Sprint 10). Khớp với /api/analytics. */
export type TopicType = 'campaign' | 'figure' | 'event' | 'place' | 'battle' | 'source';
export type TopicLevel = 'strong' | 'ok' | 'weak' | 'new';
export interface TopicRow { type: TopicType; id: number; name: string; answered: number; correct: number; percent: number; last_at: string | null; level: TopicLevel }
export interface TypeRow { type: TopicType; label: string; answered: number; correct: number; percent: number | null; topics: number }

export const TOPIC_TYPE_LABEL: Record<TopicType, string> = { campaign: 'Cuộc kháng chiến', figure: 'Nhân vật', event: 'Sự kiện', place: 'Địa danh', battle: 'Trận đánh', source: 'Tư liệu' };
/** Ngưỡng hiển thị hiểu nhanh: dưới `weak_threshold` là yếu, từ 85% là mạnh */
export const LEVEL_TEXT: Record<TopicLevel, string> = { strong: 'Mạnh', ok: 'Khá', weak: 'Cần ôn', new: 'Chưa đủ dữ liệu' };

// ---------------------------------------------------------------------- học sinh
export interface Strengths {
  overall: { answered: number; correct: number; accuracy: number | null }; weak_threshold: number; min_answers: number; by_type: TypeRow[]; strong: TopicRow[]; weak: TopicRow[]; topics: TopicRow[];
}
export interface PlanTask { kind: 'practice' | 'wrong' | 'rest' | 'review' | 'exam'; title: string; minutes: number; topic_type?: TopicType; topic_id?: number; assignment_id?: number }
export interface ExamPlan {
  assignment_id: number; title: string; class_name: string; due_at: string; days_left: number;
  weak_topics: Array<{ type: TopicType; id: number; name: string; percent: number }>; days: Array<{ date: string; tasks: PlanTask[] }>;
}
export interface ExamPlans { exams: ExamPlan[]; note: string }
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

// ---------------------------------------------------------------------- lớp và học sinh
export interface ClassInfo { id: number; name: string; grade: number | null; school_id: number; school_name: string; year_label: string | null; is_active: boolean; teachers: string | null; teacher_ids: number[]; students: number }
export interface StudentStat {
  id: number; full_name: string; user_code: string | null; email: string | null; progress: number | null; nodes_done: number; nodes_total: number; xp: number; level: number; streak: number;
  avg_percent: number | null; attempts: number; answered: number; correct: number; accuracy: number | null; study_minutes: number; last_active_at: string | null; active_days: number;
  /** Hành trình Đông A (16/11/2026): tổng sao các chặng và số thẻ nhân vật đã mở; nodes_done / nodes_total là số chặng */
  stars: number; cards: number;
}
export interface SagaClassStage { id: number; position: number; campaign_no: number; title: string; done: number; started: number; avg_stars: number | null }
export interface SagaClassStats {
  stages: SagaClassStage[]; total_stages: number; stars: number; stars_max: number; cards: number;
  top: Array<{ id: number; full_name: string; stars: number; stages: number; cards: number; xp: number; level: number }>;
}
export interface ClassDashboard {
  class: ClassInfo; students: number; avg_progress: number | null; completion_rate: number | null; avg_points: number | null; avg_percent: number | null; accuracy: number | null;
  active_week: number; participation: number | null; streak_holders: number; study_minutes: number;
  distribution: Array<{ label: string; count: number }>; series: Array<{ day: string; events: number; students: number }>; roster: StudentStat[]; period: { from: string | null; to: string | null };
  saga: SagaClassStats;
}
export interface ClassTopics { class: ClassInfo; weak_threshold: number; by_type: TypeRow[]; weak: TopicRow[]; topics: TopicRow[]; students: number }
export interface SupportItem {
  id: number; full_name: string; user_code: string | null; severity: number; reasons: string[]; progress: number | null; accuracy: number | null; last_active_at: string | null;
  weak_topics: Array<{ type: TopicType; id: number; name: string; percent: number }>; suggestion: string;
}
export interface SupportList { class: ClassInfo; students: number; mean_progress: number; items: SupportItem[]; note: string }
/**
 * Bảng theo từng lớp của "Lớp và học sinh" (quản trị trường) và "Thống kê lớp" (giáo viên), 27/12/2026, trong khoảng ngày đã chọn:
 * students: sĩ số (học sinh đang có tài khoản); learners: số em có hoạt động học trong khoảng; idle = students − learners;
 * progress: số chặng Hành trình Đông A trung bình mỗi em đã hoàn thành tính tới hết ngày cuối (một chữ số thập phân, null khi lớp chưa có học sinh);
 * quiz_avg: điểm quiz tổng thang 10 trung bình của quiz_students em có làm trong khoảng; low_score: số em dưới 5 điểm.
 */
export interface ClassOverviewRow {
  id: number; name: string; grade: number | null; school_name: string; year_label: string | null; teachers: string | null;
  students: number; learners: number; idle: number; progress: number | null; quiz_students: number; quiz_avg: number | null; low_score: number;
}
/** stages: số chặng Hành trình Đông A đã công bố */
export interface ClassesOverview { from: string; to: string; days: number; stages: number; classes: ClassOverviewRow[] }
/** Một học sinh của lớp: chặng đã hoàn thành tới hết ngày cuối, điểm quiz tổng thang 10 và số bài quiz tổng trong khoảng, có học trong khoảng không, lần học gần nhất (mọi lúc) */
export interface ClassStudentRow { id: number; full_name: string; user_code: string | null; stages_done: number; quiz_score: number | null; quizzes: number; learned: boolean; last_activity: string | null }
export interface ClassStudents {
  from: string; to: string; days: number; stages: number;
  class: { id: number; name: string; grade: number | null; school_name: string; year_label: string | null; teachers: string | null };
  students: ClassStudentRow[];
}
/** "Kết quả học tập" (27/12/2026, lần 5): số em ở từng mức điểm quiz tổng theo mốc 8,0 / 6,5 / 5,0 */
export interface ResultLevels { tot: number; kha: number; dat: number; chua_dat: number }
/**
 * Số liệu của một nhóm học sinh trong khoảng ngày (cả trường, một lớp, một khối, các lớp của một giáo viên): learners số em có học, progress số chặng trung bình
 * đã hoàn thành tới hết ngày cuối (null: nhóm không có học sinh), quiz_avg điểm quiz tổng thang 10 trung bình của quiz_students em có làm.
 */
export interface ResultMeasure { students: number; learners: number; progress: number | null; quiz_students: number; quiz_avg: number | null; levels: ResultLevels }
/** Một dòng của bảng so sánh: `sub` là giáo viên phụ trách (theo lớp) hoặc tên các lớp (theo khối, theo giáo viên); nhóm chưa có điểm không có hạng */
export interface ResultRow extends ResultMeasure { key: string; label: string; sub: string | null; classes: number; rank: number | null }
/** Điểm quiz tổng của một chặng: trung bình lượt cao nhất của các em làm quiz tổng chặng đó trong khoảng, thang 10 */
export interface ResultStage { id: number; title: string; part: number | null; position: number; quiz_students: number; quiz_avg: number | null }
/** Một câu của quiz tổng học sinh hay trả lời sai (từ min_answers lượt trả lời trong khoảng) */
export interface ResultItem { id: number; prompt: string; stage_title: string; answers: number; correct: number; percent: number }
export interface ResultsOverview {
  from: string; to: string; days: number; by: 'class' | 'grade' | 'teacher'; stages: number; classes: number; min_answers: number;
  school: ResultMeasure; groups: ResultRow[]; by_stage: ResultStage[]; hard_items: ResultItem[];
}

export interface StudentProfile {
  student: { id: number; full_name: string; user_code: string | null; email: string | null; grade: number | null; classes: Array<{ id: number; name: string }> };
  stats: StudentStat;
  /** Hành trình Đông A (16/11/2026): từng chặng đã công bố */
  saga: Array<{ id: number; position: number; title: string; started: boolean; completed: boolean; stars: number; practice_best: number; practice_tries: number }>;
  journeys: Array<{ journey_id: number; title: string; from_class: boolean; done: number; total: number; nodes: Array<{ id: number; title: string; kind: string; state: string; best_percent: number; stars: number; attempts: number; completed_at: string | null }> }>;
  attempts: Array<{ id: number; mode: string; percent: number; stars: number; passed: boolean; correct_count: number; wrong_count: number; duration_ms: number; finished_at: string; title: string }>;
  battles: Array<{ kind: string; title: string; percent: number; stars: number; passed: boolean; finished_at: string }>;
  war: Array<{ title: string; best_stars: number; clears: number; attempts: number }>;
  timeline: Array<{ event: string; ref_type: string | null; created_at: string; label: string }>;
  badges: Array<{ name: string; icon: string | null; awarded_at: string }>;
  cards: number; ai_questions_30d: number;
  topics: { by_type: TypeRow[]; strong: TopicRow[]; weak: TopicRow[]; all: TopicRow[] };
}
export interface FeedbackDraft { subject: string; body: string; student: { id: number; full_name: string; has_email: boolean } }
export interface FeedbackLog { id: number; recipient: 'student' | 'parent'; subject: string; created_at: string; teacher: string | null }

// ---------------------------------------------------------------------- trường và hệ thống
export interface SchoolOverview { classes: number; teachers: number; students: number; journeys_running: number; activities_today: number; active_today: number; active_week: number }
export interface UsagePoint { bucket: string; lessons: number; quizzes: number; battles: number; rooms: number; users: number }
export interface Usage { granularity: 'day' | 'week' | 'month'; days: number; from?: string | null; to?: string | null; items: UsagePoint[]; totals: { lessons: number; quizzes: number; battles: number; rooms: number } }
export interface AiUsage {
  days: number; from?: string | null; to?: string | null; questions: number; answers: number; refused: number; refusal_rate: number | null; tokens_in: number; tokens_out: number; llm_answers: number; users: number; reported: number;
  /** student_questions (27/12/2026): câu hỏi của học sinh đang có tài khoản, cho biểu đồ "Trợ lý học tập" (questions đếm cả câu của giáo viên) */
  series: Array<{ day: string; questions: number; tokens: number; student_questions?: number }>; topics: Array<{ kind: string; id: number; title: string; asked: number }>; cost_usd: number; price: { price_in: number; price_out: number; daily_per_school: number };
  quota?: { limit: number; used_today: number; remaining: number };
}
/**
 * Khung "Chỉ số tổng quan" của Thống kê hệ thống / Thống kê trường (27/12/2026, "Học tốt không, ai cần nhắc"), trong khoảng ngày đã chọn:
 * students: học sinh đang có tài khoản; learners: học sinh có hoạt động học trong khoảng; stages: số chặng Hành trình Đông A đã công bố;
 * progress: tiến độ tính tới ngày cuối của khoảng (chặng trung bình mỗi học sinh, số chặng trung bình mỗi em thêm trong khoảng, số em xong từng phần / mọi chặng);
 * quiz: điểm quiz tổng thang 10 và số em ở từng mức theo mốc 8,0 / 6,5 / 5,0 của Thông tư 22; attention: mục "Cần chú ý"; ai: câu hỏi học sinh gửi Trợ lý học tập.
 * schools, attention.idle_schools: chỉ quản trị tổng (quản trị trường nhận null).
 */
export interface PeriodSummary {
  from: string; to: string; days: number;
  students: number; learners: number; schools: number | null; stages: number;
  progress: { avg: number | null; gained: number | null; finished_all: number; parts: Array<{ part: number; stages: number; students: number }> };
  quiz: { students: number; avg: number | null; levels: { tot: number; kha: number; dat: number; chua_dat: number } };
  attention: { idle_students: number; low_score: number; idle_schools: number | null };
  ai: { questions: number; answers: number; refused: number };
}
/**
 * Một mốc biểu đồ của trang tổng quan "Thống kê lớp" (27/12/2026, lần 10), chỉ học sinh của các lớp đang xem: users số em có hoạt động, lessons / quizzes / battles số lượt
 * hoàn thành bài học / bài quiz / trận đánh và mini-game, rooms số phòng thi đấu trực tiếp mở cho các lớp, questions số câu hỏi gửi Trợ lý học tập. Máy chủ chỉ trả mốc có số liệu.
 */
export interface ClassTrendPoint { bucket: string; users: number; lessons: number; quizzes: number; battles: number; rooms: number; questions: number }
/**
 * Trang tổng quan "Thống kê lớp" của giáo viên (27/12/2026, lần 10): mọi lớp đang phụ trách, hoặc một lớp (`class`); `now` là số liệu hiện tại (sĩ số, hôm nay, 7 ngày qua),
 * `trend` và `summary` (khung Chỉ số tổng quan, schools = null) theo khoảng ngày đã chọn; khoảng dài hơn 92 ngày thì biểu đồ theo tuần.
 */
export interface ClassesSummary {
  from: string; to: string; days: number; granularity: 'day' | 'week'; classes: number;
  class: { id: number; name: string; grade: number | null; school_name: string; year_label: string | null; teachers: string | null } | null;
  now: { students: number; active_today: number; activities_today: number; active_week: number };
  trend: ClassTrendPoint[]; summary: PeriodSummary;
}
/**
 * "Sử dụng và Trợ lý học tập" của Thống kê trường (27/12/2026, "Ba câu hỏi rõ ràng"), trong khoảng ngày đã chọn, chỉ học sinh đang có tài khoản:
 * attendance – học sinh có vào học đều không (per_day: số em vào học trung bình mỗi ngày; weekdays: cộng số em học theo thứ, Thứ Hai = 0; daily / weekly theo giờ Việt Nam);
 * activity – học sinh đã làm gì theo các bước của chặng; assistant – Trợ lý học tập, chỉ đếm, không có nội dung câu hỏi.
 */
export interface UsageOverview {
  from: string; to: string; days: number;
  attendance: {
    students: number; learners: number; per_day: number; active_days: number; weekdays: number[]; busiest_weekday: number | null;
    daily: Array<{ day: string; students: number }>; weekly: Array<{ week: string; students: number }>;
  };
  activity: { stories: number; quizzes: number; battles: number; stages_done: number; duels: number; live_rooms: number };
  assistant: { askers: number; questions: number; answered: number; refused: number; reported: number; refused_by: { out_of_scope: number; unsafe: number; quota: number; not_configured: number } };
}
export interface SystemOverview {
  as_of: string; schools: number; schools_total: number; users_by_role: Record<string, number>; dau: number; wau: number; mau: number; new_users_30d: number; series: Array<{ day: string; users: number }>;
}
export interface ContentRow { key: string; label: string; total: number; draft: number; verified: number; published: number }
export interface ContentStats { history: ContentRow[]; learning: ContentRow[]; questions: { total: number; by_scope: Record<string, number> }; quizzes: number; ai_chunks: number }
