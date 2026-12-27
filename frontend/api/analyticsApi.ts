/** API gợi ý học tập, thống kê và báo cáo (/api/analytics, Sprint 10). */
import { apiBlob, apiRequest } from '@/api/client';
import type {
  AiUsage, ClassDashboard, ClassesOverview, ClassesSummary, ClassInfo, ClassStudents, ClassTopics, ContentStats, ExamPlans, FeedbackDraft, FeedbackLog, PeriodSummary, ResultsOverview, SchoolOverview, Strengths, StudentAiProfile,
  StudentProfile, SupportList, SystemOverview, Usage, UsageOverview,
} from '@/types/analytics';
import type { AttemptState } from '@/types/learning';

const base = '/api/analytics';
export interface Period { from?: string; to?: string }
const qs = (q: Record<string, string | number | undefined>): string => {
  const p = Object.entries(q).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return p.length ? `?${p.join('&')}` : '';
};

// ---------------------------------------------------------------------- học sinh
export const strengths = (token: string) => apiRequest<Strengths>(`${base}/me/strengths`, { token });
export const meProfile = (token: string) => apiRequest<StudentAiProfile>(`${base}/me/profile`, { token });
export const personalPractice = (token: string, topic?: { type: string; id: number }) => apiRequest<AttemptState>(`${base}/me/practice`, { token, body: topic ? { topic_type: topic.type, topic_id: topic.id } : {} });
export const examPlan = (token: string) => apiRequest<ExamPlans>(`${base}/me/exam-plan`, { token });

// ---------------------------------------------------------------------- giáo viên và quản trị trường
export const classes = (token: string) => apiRequest<ClassInfo[]>(`${base}/classes`, { token });
/** Bảng theo từng lớp trong khoảng ngày đã chọn ("Lớp và học sinh", "Thống kê lớp"; 27/12/2026) và báo cáo PDF của bảng */
export const classesOverview = (token: string, p: Period = {}) => apiRequest<ClassesOverview>(`${base}/classes/overview${qs({ ...p })}`, { token });
export const exportClassesOverview = (token: string, format: 'xlsx' | 'pdf', p: Period = {}) => apiBlob(`${base}/classes/overview/export${qs({ format, ...p })}`, token);
/** Trang tổng quan "Thống kê lớp" của giáo viên (27/12/2026, lần 10): mọi lớp đang phụ trách, hoặc một lớp `classId` */
export const classesSummary = (token: string, p: Period = {}, classId?: number | null) =>
  apiRequest<ClassesSummary>(`${base}/classes/summary${qs({ ...p, class_id: classId ?? undefined })}`, { token });
/** Học sinh của một lớp, mở từ bảng theo từng lớp (27/12/2026) */
export const classStudents = (token: string, id: number, p: Period = {}) => apiRequest<ClassStudents>(`${base}/classes/${id}/students${qs({ ...p })}`, { token });
export const dashboard = (token: string, id: number, p: Period & { days?: number } = {}) => apiRequest<ClassDashboard>(`${base}/classes/${id}/dashboard${qs({ ...p })}`, { token });
export const classTopics = (token: string, id: number, p: Period = {}) => apiRequest<ClassTopics>(`${base}/classes/${id}/topics${qs({ ...p })}`, { token });
export const support = (token: string, id: number) => apiRequest<SupportList>(`${base}/classes/${id}/support`, { token });
export const results = (token: string, by: 'class' | 'grade' | 'teacher', p: Period = {}) => apiRequest<ResultsOverview>(`${base}/results${qs({ by, ...p })}`, { token });
export const studentProfile = (token: string, id: number) => apiRequest<StudentProfile>(`${base}/students/${id}`, { token });
export const feedbackDraft = (token: string, id: number) => apiRequest<FeedbackDraft>(`${base}/students/${id}/feedback-draft`, { token });
export const feedbackHistory = (token: string, id: number) => apiRequest<FeedbackLog[]>(`${base}/students/${id}/feedback`, { token });
export const sendFeedback = (token: string, id: number, body: { subject: string; body: string; to: Array<'student'> }) => apiRequest<{ queued: number; recipients: string[] }>(`${base}/students/${id}/feedback`, { token, body });
export const exportClass = (token: string, id: number, format: 'xlsx' | 'pdf', p: Period = {}) => apiBlob(`${base}/classes/${id}/export${qs({ format, ...p })}`, token);
export const exportResults = (token: string, by: 'class' | 'grade' | 'teacher', format: 'xlsx' | 'pdf', p: Period = {}) => apiBlob(`${base}/export${qs({ by, format, ...p })}`, token);

// ---------------------------------------------------------------------- quản trị trường và quản trị tổng
export const schoolOverview = (token: string) => apiRequest<SchoolOverview>(`${base}/school/overview`, { token });
/** Mức độ sử dụng: `days` ngày gần nhất, hoặc đúng khoảng ngày chọn trên lịch khi có `p` (26/12/2026) */
export const usage = (token: string, granularity: 'day' | 'week' | 'month', days?: number, p: Period = {}) => apiRequest<Usage>(`${base}/usage${qs({ granularity, ...(p.from ? p : { days }) })}`, { token });
export const aiUsage = (token: string, days = 30, p: Period = {}) => apiRequest<AiUsage>(`${base}/ai${qs(p.from ? { ...p } : { days })}`, { token });
/** Khung "Chỉ số tổng quan" trong khoảng ngày đã chọn: tiến độ Hành trình, điểm quiz tổng và mục "Cần chú ý" (27/12/2026) */
export const summary = (token: string, p: Period) => apiRequest<PeriodSummary>(`${base}/summary${qs({ ...p })}`, { token });
/** "Sử dụng và Trợ lý học tập" (27/12/2026): ba câu hỏi trong khoảng ngày đã chọn, và báo cáo PDF / Excel theo bố cục chính thức của cùng khoảng */
export const usageOverview = (token: string, p: Period = {}) => apiRequest<UsageOverview>(`${base}/usage/overview${qs({ ...p })}`, { token });
export const exportUsage = (token: string, format: 'xlsx' | 'pdf', p: Period = {}) => apiBlob(`${base}/usage/export${qs({ format, ...p })}`, token);
export const systemOverview = (token: string) => apiRequest<SystemOverview>(`${base}/system/overview`, { token });
export const systemContent = (token: string) => apiRequest<ContentStats>(`${base}/system/content`, { token });
