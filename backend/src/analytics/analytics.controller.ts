import { BadRequestException, Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query, StreamableFile, UseGuards } from '@nestjs/common';
import { vnDayLabel, XLSX_MIME } from '../admin/excel';
import { AuthGuard, CurrentUser, Roles } from '../auth/auth.guard';
import { UserRow } from '../database/database.service';
import { AnalyticsService, Period, ResultLevels } from './analytics.service';
import { officialPdf } from '../admin/pdf';
import { ReportCol, ReportHead, ReportSection, reportPdf, reportXlsx } from './export';
import { FeedbackService } from './feedback.service';
import { RecoService } from './reco.service';
import { TOPIC_LABEL } from './topics';

type Json = Record<string, any>;
const STAFF = ['teacher', 'school_admin', 'root_admin'] as const;
const period = (q: Json): Period => ({ from: typeof q.from === 'string' ? q.from : undefined, to: typeof q.to === 'string' ? q.to : undefined });
const when = (iso: string | null): string => (iso ? new Date(iso).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : 'chưa lần nào');
const fileFormat = (q: Json): 'xlsx' | 'pdf' => {
  const format = q.format === 'pdf' ? 'pdf' : q.format === 'xlsx' || q.format === undefined ? 'xlsx' : null;
  if (!format) throw new BadRequestException('Định dạng là xlsx hoặc pdf');
  return format;
};
const dmy = (d: string): string => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const rangeText = (p: Period): string => (p.from || p.to ? `${p.from ? dmy(p.from) : '…'} – ${p.to ? dmy(p.to) : 'nay'}` : 'Toàn bộ thời gian');
const pctText = (v: number | null | undefined): string => (v === null || v === undefined ? '–' : `${v}%`);
/** Mã lớp tùy chọn của trang tổng quan "Thống kê lớp" (?class_id=…, 27/12/2026, lần 10); không có là mọi lớp đang phụ trách */
const classParam = (q: Json): number | undefined => {
  if (q.class_id === undefined || q.class_id === '') return undefined;
  const id = Number(q.class_id);
  if (!Number.isInteger(id) || id < 1) throw new BadRequestException('Mã lớp không hợp lệ');
  return id;
};
const SUMMARY_COLS: ReportCol[] = [{ header: 'Chỉ số', key: 'k', width: 38 }, { header: 'Giá trị', key: 'v', width: 16, center: true }, { header: 'Ghi chú', key: 'n', width: 46 }];
/** Số có một chữ số thập phân viết kiểu Việt Nam (1,3); không có thì "–" */
const dec = (v: number | null | undefined): string => (v === null || v === undefined ? '–' : String(v).replace('.', ','));
/** Điểm, số chặng: luôn một chữ số thập phân như trên màn hình (6 → "6,0", 0.7 → "0,7") */
const one = (v: number | null | undefined): string => (v === null || v === undefined ? '–' : v.toFixed(1).replace('.', ','));
/** Số em theo mức điểm quiz tổng: "Tốt 1 · Khá 0 · Đạt 0 · Chưa đạt 1" */
const levelsLine = (l: ResultLevels): string => `Tốt ${l.tot} · Khá ${l.kha} · Đạt ${l.dat} · Chưa đạt ${l.chua_dat}`;
const WEEKDAY = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
/** Lý do Trợ lý học tập chưa trả lời được, theo cách nói của trang học sinh */
const REFUSAL_TEXT: Record<string, string> = { out_of_scope: 'ngoài bài học', unsafe: 'không phù hợp', quota: 'hết lượt hỏi trong ngày của trường', not_configured: 'trợ lý chưa sẵn sàng' };

/**
 * /api/analytics – gợi ý học tập và báo cáo (Sprint 10). Học sinh: gợi ý "nên học gì hôm nay", điểm mạnh / yếu, luyện tập cá nhân hóa, lộ trình ôn tập.
 * Giáo viên và quản trị trường: bảng điều khiển lớp, hồ sơ học sinh, báo cáo chủ đề, học sinh cần hỗ trợ, so sánh, xuất file, nhận xét qua email.
 * Quản trị trường: tổng quan, mức độ sử dụng, kết quả theo khối / lớp / giáo viên, AI. Quản trị tổng: thống kê hệ thống. Thuật toán gợi ý chỉ chạy nội bộ theo lịch nền.
 */
@Controller('analytics')
@UseGuards(AuthGuard)
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService, private readonly reco: RecoService, private readonly feedback: FeedbackService) {}

  // ---------------------------------------------------------------------- học sinh
  @Get('me/strengths') @Roles('student') strengths(@CurrentUser() user: UserRow) { return this.analytics.strengths(user); }
  @Get('me/profile') @Roles('student') profile(@CurrentUser() user: UserRow) { return this.analytics.studentAiProfile(user); }
  @Post('me/practice') @Roles('student') @HttpCode(200) practice(@CurrentUser() user: UserRow, @Body() body: Json) { return this.reco.practice(user, body); }
  @Get('me/exam-plan') @Roles('student') examPlan(@CurrentUser() user: UserRow) { return this.reco.examPlan(user); }

  // ---------------------------------------------------------------------- lớp
  @Get('classes') @Roles(...STAFF) classes(@CurrentUser() user: UserRow) { return this.analytics.classes(user); }
  // 27/12/2026: bảng theo từng lớp của "Lớp và học sinh" / "Thống kê lớp" và học sinh của một lớp, theo khoảng ngày (khai báo trước classes/:id/... để "overview" không bị đọc là mã lớp)
  @Get('classes/overview') @Roles(...STAFF) classesOverview(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.classesOverview(user, period(q)); }
  @Get('classes/overview/export') @Roles(...STAFF)
  async exportClassesOverview(@CurrentUser() user: UserRow, @Query() q: Json) {
    const format = fileFormat(q);
    const [o, sum] = await Promise.all([this.analytics.classesOverview(user, period(q)), this.analytics.classesSummary(user, period(q))]);
    const school = user.role === 'teacher' || user.role === 'school_admin' ? await this.analytics.reportSchool(user.school_id) : null;
    const now = new Date();
    // 27/12/2026 (lần 10): như khung "Chỉ số tổng quan" của trang – một em ở hai lớp chỉ tính một lần
    const s = sum.summary;
    const students = s.students, learners = s.learners;
    const part1 = s.progress.parts.find((x) => x.part === 1)?.students ?? 0;
    const title = user.role === 'teacher' ? 'Báo cáo thống kê các lớp phụ trách' : 'Báo cáo thống kê lớp và học sinh';
    const head: ReportHead = {
      identity: `${title}${school ? ` · ${school.name}${school.code ? ` · Mã trường ${school.code}` : ''}` : ' · Toàn hệ thống'}`, school, now, title,
      meta: [{ label: 'Ngày xuất', value: vnDayLabel(now) }, { label: 'Khoảng thời gian', value: `${dmy(o.from)} – ${dmy(o.to)} (${o.days} ngày)` }, { label: 'Số lớp', value: String(o.classes.length) }, { label: 'Số học sinh', value: String(students) }],
      signer: user.full_name, approver: user.role === 'school_admin' ? 'Hiệu trưởng' : null,
    };
    const sections: ReportSection[] = [
      { title: 'Tổng hợp', cols: SUMMARY_COLS, rows: [
        { k: 'Số lớp đang hoạt động', v: String(o.classes.length), n: '' },
        { k: 'Học sinh có học trong khoảng', v: `${learners} / ${students}`, n: `${students - learners} em chưa học` },
        { k: 'Tiến độ Hành trình Đông A trung bình', v: `${one(s.progress.avg)} / ${s.stages} chặng`, n: `${part1} em xong Phần 1 · ${s.progress.finished_all} em xong cả ${s.stages} chặng` },
        { k: 'Điểm quiz tổng trung bình', v: one(s.quiz.avg), n: s.quiz.students ? `${s.quiz.students} em làm · ${levelsLine(s.quiz.levels)}` : 'Chưa có bài quiz tổng trong khoảng' },
        { k: 'Học sinh điểm quiz tổng dưới 5', v: String(s.attention.low_score), n: 'Điểm quiz tổng thang 10, mỗi chặng lấy lượt cao nhất' },
        { k: 'Câu hỏi gửi Trợ lý học tập', v: `${s.ai.questions} câu`, n: s.ai.questions ? `${s.ai.refused} câu chưa trả lời được` : '' },
      ] },
      { title: 'Theo từng lớp', note: `Tiến độ là số chặng Hành trình Đông A (trên ${o.stages} chặng) trung bình mỗi em hoàn thành tới hết ngày ${dmy(o.to)}; điểm quiz tổng tính trong khoảng thời gian.`, cols: [
        { header: 'Lớp', key: 'name', width: 12, center: true }, { header: 'Giáo viên phụ trách', key: 'teachers', width: 26 }, { header: 'Sĩ số', key: 'students', width: 8, center: true },
        { header: 'Đang học', key: 'learning', width: 10, center: true }, { header: 'Tiến độ (chặng)', key: 'progress', width: 12, center: true }, { header: 'Điểm quiz tổng', key: 'quiz', width: 12, center: true },
        { header: 'Chưa học', key: 'idle', width: 9, center: true }, { header: 'Dưới 5 điểm', key: 'low_score', width: 10, center: true }],
        rows: o.classes.map((c) => ({ ...c, teachers: c.teachers || 'Chưa phân công', learning: `${c.learners} / ${c.students}`, progress: `${one(c.progress)} / ${o.stages}`, quiz: one(c.quiz_avg) })),
        empty: 'Chưa có lớp đang hoạt động.' },
    ];
    return this.send(format, user.role === 'teacher' ? 'bao-cao-cac-lop-phu-trach' : 'bao-cao-lop-va-hoc-sinh', head, sections);
  }
  // 27/12/2026 (lần 10): trang tổng quan "Thống kê lớp" của giáo viên – hàng số liệu, biểu đồ, khung Chỉ số tổng quan của các lớp đang phụ trách hoặc một lớp; danh sách đi kèm
  @Get('classes/summary') @Roles(...STAFF) classesSummary(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.classesSummary(user, period(q), classParam(q)); }
  @Get('classes/details') @Roles(...STAFF) classDetails(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.classDetails(user, String(q.kind ?? ''), period(q), classParam(q)); }
  @Get('classes/:id/students') @Roles(...STAFF) classStudents(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Query() q: Json) { return this.analytics.classStudents(user, id, period(q)); }
  @Get('classes/:id/dashboard') @Roles(...STAFF) dashboard(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Query() q: Json) { return this.analytics.dashboard(user, id, { ...period(q), days: q.days ? Number(q.days) : undefined }); }
  @Get('classes/:id/topics') @Roles(...STAFF) topics(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Query() q: Json) { return this.analytics.classTopics(user, id, period(q)); }
  @Get('classes/:id/support') @Roles(...STAFF) support(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.analytics.support(user, id); }
  // 27/12/2026 (lần 5): "Kết quả học tập" của Thống kê trường – chỉ quản trị trường (giáo viên xem lớp mình ở bảng theo từng lớp)
  @Get('results') @Roles('school_admin') results(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.results(user, (q.by ?? 'class') as 'class', period(q)); }
  @Get('students/:id') @Roles(...STAFF) student(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.analytics.studentProfile(user, id); }
  @Get('students/:id/feedback-draft') @Roles(...STAFF) draft(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.feedback.draft(user, id); }
  @Get('students/:id/feedback') @Roles(...STAFF) feedbackHistory(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number) { return this.feedback.history(user, id); }
  @Post('students/:id/feedback') @Roles(...STAFF) @HttpCode(200) sendFeedback(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Body() body: Json) { return this.feedback.send(user, id, body); }

  // ---------------------------------------------------------------------- xuất báo cáo (HK.GV.071, HK.QT.048)
  // Bố cục chính thức như file xuất của menu Giáo viên, Học sinh, Lớp học (yêu cầu 14/11/2026): logo, phần đầu nhà trường, quốc hiệu, tiêu đề, Ngày xuất,
  // Khoảng thời gian, bảng có STT, chỗ ký của người lập báo cáo (reportXlsx / reportPdf trong export.ts).
  private async send(format: 'xlsx' | 'pdf', file: string, head: ReportHead, sections: ReportSection[]) {
    return format === 'pdf'
      ? new StreamableFile(await reportPdf(head, sections), { type: 'application/pdf', disposition: `attachment; filename="${file}.pdf"` })
      : new StreamableFile(await reportXlsx(head, sections), { type: XLSX_MIME, disposition: `attachment; filename="${file}.xlsx"` });
  }

  @Get('classes/:id/export') @Roles(...STAFF)
  async exportClass(@CurrentUser() user: UserRow, @Param('id', ParseIntPipe) id: number, @Query() q: Json) {
    const format = fileFormat(q);
    const p = period(q);
    const { info, dash, topics, assignments } = await this.analytics.exportRows(user, id, p);
    const support = await this.analytics.support(user, id);
    const school = await this.analytics.reportSchool(info.school_id);
    const now = new Date();
    const head: ReportHead = {
      identity: `Báo cáo thống kê lớp · ${info.school_name}${school?.code ? ` · Mã trường ${school.code}` : ''}`, school, now,
      title: `Báo cáo thống kê lớp ${info.name}`, subtitle: [info.year_label ? `Năm học ${info.year_label}` : null, info.grade ? `Khối ${info.grade}` : null].filter(Boolean).join(' · ') || null,
      meta: [{ label: 'Ngày xuất', value: vnDayLabel(now) }, { label: 'Khoảng thời gian', value: rangeText(p) }, { label: 'Giáo viên phụ trách', value: info.teachers || 'Chưa phân công' }, { label: 'Sĩ số', value: `${dash.students} học sinh` }],
      signer: user.full_name, approver: user.role === 'school_admin' ? 'Hiệu trưởng' : null,
    };
    const sections: ReportSection[] = [
      { title: 'Tổng quan', cols: SUMMARY_COLS, rows: [
        { k: 'Sĩ số', v: `${dash.students} học sinh`, n: '' },
        { k: 'Học sinh hoạt động trong 7 ngày', v: `${dash.active_week} / ${dash.students}`, n: `Tham gia ${pctText(dash.participation)}` },
        { k: 'Tiến độ Hành trình Đông A trung bình', v: pctText(dash.avg_progress), n: `${pctText(dash.completion_rate)} học sinh đã hoàn thành cả ${dash.saga.total_stages} chặng` },
        { k: 'Sao đạt được của cả lớp', v: `${dash.saga.stars} / ${dash.saga.stars_max}`, n: `Thẻ nhân vật đã mở: ${dash.saga.cards}` },
        { k: 'Điểm trung bình', v: pctText(dash.avg_percent), n: 'Bài tập, thi đấu và điểm luyện tập cao nhất từng chặng' },
        { k: 'Tỉ lệ trả lời đúng', v: pctText(dash.accuracy), n: 'Trên tổng số câu đã trả lời' },
        { k: 'Học sinh giữ chuỗi học từ 3 ngày', v: String(dash.streak_holders), n: '' },
        { k: 'Tổng thời gian học', v: `${dash.study_minutes} phút`, n: '' },
        { k: 'Học sinh theo mức tiến độ', v: '', n: dash.distribution.map((d) => `${d.label}: ${d.count}`).join(' · ') },
        { k: 'Học sinh cần hỗ trợ', v: String(support.items.length), n: 'Theo quy tắc: không hoạt động, tỉ lệ đúng thấp, tiến độ chậm' },
      ] },
      { title: 'Học sinh', cols: [
        { header: 'Họ và tên', key: 'full_name', width: 26 }, { header: 'Mã học sinh', key: 'user_code', width: 22 }, { header: 'Tiến độ', key: 'progress', width: 10, pct: true }, { header: 'Sao', key: 'stars', width: 8, center: true }, { header: 'Điểm TB', key: 'avg_percent', width: 10, pct: true },
        { header: 'Tỉ lệ đúng', key: 'accuracy', width: 10, pct: true }, { header: 'Số bài làm', key: 'attempts', width: 10, center: true }, { header: 'Phút học', key: 'study_minutes', width: 10, center: true },
        { header: 'Ngày học', key: 'active_days', width: 10, center: true }, { header: 'Hoạt động gần nhất', key: 'last', width: 16, center: true }], rows: dash.roster.map((r) => ({ ...r, last: when(r.last_active_at) })), empty: 'Lớp chưa có học sinh.' },
      { title: 'Tiến độ từng chặng', note: 'Hành trình Đông A: số học sinh đã hoàn thành, đang học từng chặng và số sao trung bình.', cols: [
        { header: 'Chặng', key: 'name', width: 40 }, { header: 'Đã hoàn thành', key: 'done', width: 14, center: true }, { header: 'Đang học', key: 'started', width: 12, center: true }, { header: 'Tỉ lệ hoàn thành', key: 'rate', width: 14, pct: true }, { header: 'Sao TB', key: 'avg_stars', width: 10, center: true }],
        rows: dash.saga.stages.map((x) => ({ ...x, name: `${x.position}. ${x.title}`, rate: dash.students ? Math.round((x.done / dash.students) * 100) : null, avg_stars: x.avg_stars ?? '' })), empty: 'Chưa có chặng nào được công bố.' },
      { title: 'Học sinh cần hỗ trợ', note: support.note, cols: [
        { header: 'Họ và tên', key: 'full_name', width: 24 }, { header: 'Mức', key: 'level', width: 14, center: true }, { header: 'Lý do', key: 'reasons', width: 44 }, { header: 'Gợi ý', key: 'suggestion', width: 40 }],
        rows: support.items.map((x) => ({ ...x, level: x.severity >= 3 ? 'Cần hỗ trợ gấp' : x.severity === 2 ? 'Nên hỏi thăm' : 'Theo dõi', reasons: x.reasons.join('; ') })), empty: 'Chưa có học sinh nào cần lưu ý.' },
      { title: 'Chủ đề cần ôn', note: `Chủ đề có tỉ lệ đúng của cả lớp dưới ${topics.weak_threshold}%.`, cols: [
        { header: 'Loại', key: 'type', width: 18 }, { header: 'Chủ đề', key: 'name', width: 44 }, { header: 'Số câu đã trả lời', key: 'answered', width: 14, center: true }, { header: 'Tỉ lệ đúng', key: 'percent', width: 12, pct: true }],
        rows: topics.weak.map((t) => ({ ...t, type: TOPIC_LABEL[t.type] ?? t.type })), empty: 'Chưa có chủ đề nào dưới ngưỡng.' },
      { title: 'Bài tập', cols: [
        { header: 'Bài tập', key: 'title', width: 40 }, { header: 'Loại', key: 'kind', width: 12, center: true }, { header: 'Hạn nộp', key: 'due', width: 16, center: true }, { header: 'Đã nộp', key: 'submitted', width: 10, center: true }, { header: 'Điểm TB', key: 'avg_percent', width: 12, pct: true }],
        rows: (assignments as Json[]).map((a) => ({ ...a, due: when(a.due_at) })), empty: 'Chưa có bài tập trong khoảng thời gian này.' },
    ];
    const file = `bao-cao-lop-${info.name.replace(/[^\p{L}\p{N}]+/gu, '-')}`;
    if (format === 'pdf') {
      // 16/11/2026: PDF trình bày như PDF danh sách lớp của quản trị trường (officialPdf: phần đầu nhà trường, quốc hiệu, tiêu đề, các bảng có STT,
      // chỗ ký Giáo viên phụ trách và Hiệu trưởng); file Excel giữ bố cục cũ
      const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
      const buffer = await officialPdf({
        title: head.title, footer: school?.code ? `Mã trường ${school.code}` : undefined,
        parts: [{
          school: await this.analytics.pdfSchool(info.school_id), title: head.title, subtitle: head.subtitle || null,
          facts: head.meta.filter((m) => m.label !== 'Ngày xuất'),
          tables: sections.map((sec, i) => ({
            heading: `${roman[i] ?? i + 1}. ${sec.title.toLocaleUpperCase('vi')}`, note: sec.note, rows: sec.rows, empty: sec.empty, index: sec.title !== 'Tổng quan',
            cols: sec.cols.map((col) => ({ header: col.header, key: col.key, width: col.width ?? 14, align: col.center || col.pct ? 'center' as const : 'left' as const, pct: col.pct, keep: col.key === 'full_name' })),
          })),
          signers: [{ title: 'Giáo viên phụ trách', name: info.teachers || null }, { title: 'Hiệu trưởng', hint: '(Ký tên, đóng dấu)' }],
        }],
      });
      return new StreamableFile(buffer, { type: 'application/pdf', disposition: `attachment; filename="${file}.pdf"` });
    }
    return this.send(format, file, head, sections);
  }

  /**
   * Báo cáo "Kết quả học tập" (27/12/2026, lần 5: bảng và câu chữ dễ hiểu thay đồng hồ và điểm phần trăm): tổng hợp toàn trường, kết quả theo lớp / khối / giáo viên
   * có hạng, điểm quiz tổng từng chặng, câu học sinh hay trả lời sai. Theo khoảng ngày from / to, không có thì 30 ngày gần nhất. Chỉ quản trị trường.
   */
  @Get('export') @Roles('school_admin')
  async exportResults(@CurrentUser() user: UserRow, @Query() q: Json) {
    const format = fileFormat(q);
    const r = await this.analytics.results(user, (q.by ?? 'class') as 'class', period(q));
    const school = await this.analytics.reportSchool(user.school_id);
    const label = { class: 'lớp', grade: 'khối', teacher: 'giáo viên' }[r.by];
    const Label = label[0].toUpperCase() + label.slice(1);
    const now = new Date();
    const s = r.school;
    const score = (v: number | null): string => (v === null ? 'Chưa có bài' : `${one(v)} / 10`);
    const scored = r.groups.filter((g) => g.quiz_avg !== null);
    const top = scored[0], low = scored.length > 1 ? scored[scored.length - 1] : null;
    const level = (k: keyof ResultLevels): string => (s.quiz_students ? `${s.levels[k]} em` : '–');
    const head: ReportHead = {
      identity: `Báo cáo kết quả học tập${school ? ` · ${school.name}${school.code ? ` · Mã trường ${school.code}` : ''}` : ''}`, school, now,
      title: `Báo cáo kết quả học tập theo ${label}`,
      meta: [{ label: 'Ngày xuất', value: vnDayLabel(now) }, { label: 'Khoảng thời gian', value: `${dmy(r.from)} – ${dmy(r.to)}` },
        { label: 'Số lớp', value: String(r.classes) }, { label: 'Số học sinh', value: String(s.students) }],
      signer: user.full_name, approver: 'Hiệu trưởng',
    };
    const sections: ReportSection[] = [
      { title: 'Tổng hợp', cols: SUMMARY_COLS, rows: [
        { k: 'Học sinh có học', v: `${s.learners} / ${s.students}`, n: 'Có ít nhất một hoạt động học trong khoảng thời gian' },
        { k: 'Tiến độ Hành trình Đông A', v: s.progress === null ? '–' : `${one(s.progress)} / ${r.stages} chặng`, n: 'Số chặng trung bình mỗi em đã hoàn thành, tính tới hết ngày cuối' },
        { k: 'Điểm quiz tổng trung bình', v: score(s.quiz_avg), n: `${s.quiz_students} em có làm quiz tổng` },
        { k: 'Mức Tốt (từ 8,0)', v: level('tot'), n: 'Mốc 8,0 / 6,5 / 5,0 theo Thông tư 22' },
        { k: 'Mức Khá (từ 6,5 đến dưới 8,0)', v: level('kha'), n: '' },
        { k: 'Mức Đạt (từ 5,0 đến dưới 6,5)', v: level('dat'), n: '' },
        { k: 'Chưa đạt (dưới 5,0)', v: level('chua_dat'), n: '' },
        { k: `${Label} điểm cao nhất`, v: top ? score(top.quiz_avg) : '–', n: top?.label ?? 'Chưa có bài làm' },
        { k: `${Label} điểm thấp nhất`, v: low ? score(low.quiz_avg) : '–', n: low?.label ?? '' },
      ] },
      { title: `Kết quả theo ${label}`, note: 'Xếp hạng theo điểm quiz tổng trung bình, bằng điểm thì theo tiến độ; nhóm chưa có điểm không xếp hạng. Chỉ để tham khảo, so sánh trong cùng khoảng thời gian.', cols: [
        { header: 'Hạng', key: 'rank', width: 7, center: true }, { header: Label, key: 'label', width: 22 }, { header: r.by === 'class' ? 'Giáo viên phụ trách' : 'Các lớp', key: 'sub', width: 26 },
        { header: 'Học sinh có học', key: 'learn', width: 12, center: true }, { header: 'Tiến độ (chặng)', key: 'prog', width: 12, center: true }, { header: 'Điểm quiz tổng', key: 'score', width: 12, center: true },
        { header: 'Tốt', key: 'tot', width: 7, center: true }, { header: 'Khá', key: 'kha', width: 7, center: true }, { header: 'Đạt', key: 'dat', width: 7, center: true }, { header: 'Chưa đạt', key: 'chua_dat', width: 9, center: true }],
        rows: r.groups.map((g) => ({ rank: g.rank ?? '–', label: g.label, sub: g.sub || (r.by === 'class' ? 'Chưa phân công' : '–'), learn: `${g.learners} / ${g.students}`,
          prog: g.progress === null ? '–' : `${one(g.progress)} / ${r.stages}`, score: g.quiz_avg === null ? '–' : one(g.quiz_avg), ...g.levels })) },
      { title: 'Điểm quiz tổng từng chặng', note: 'Trung bình lượt cao nhất (quiz tổng cho 3 lượt) của các em làm quiz tổng chặng đó trong khoảng thời gian, thang 10.', cols: [
        { header: 'Phần', key: 'part', width: 8, center: true }, { header: 'Chặng', key: 'title', width: 42 }, { header: 'Số em làm', key: 'quiz_students', width: 12, center: true },
        { header: 'Điểm quiz tổng', key: 'score', width: 14, center: true }],
        rows: r.by_stage.map((x) => ({ part: x.part ?? '–', title: x.title, quiz_students: x.quiz_students, score: x.quiz_avg === null ? '–' : one(x.quiz_avg) })) },
      { title: 'Câu hay trả lời sai', note: `Câu của quiz tổng có từ ${r.min_answers} lượt trả lời trở lên trong khoảng thời gian, tỉ lệ trả lời đúng thấp nhất trước.`,
        empty: `Chưa có câu nào đủ ${r.min_answers} lượt trả lời trong khoảng thời gian này.`, cols: [
          { header: 'Câu hỏi', key: 'prompt', width: 54 }, { header: 'Chặng', key: 'stage_title', width: 26 }, { header: 'Trả lời đúng', key: 'right', width: 18, center: true }],
        rows: r.hard_items.map((h) => ({ prompt: h.prompt, stage_title: h.stage_title, right: `${h.correct} / ${h.answers} lượt (${h.percent}%)` })) },
    ];
    return this.send(format, `bao-cao-ket-qua-theo-${{ class: 'lop', grade: 'khoi', teacher: 'giao-vien' }[r.by]}-${r.from}-${r.to}`, head, sections);
  }

  /**
   * Báo cáo "Sử dụng và Trợ lý học tập" (27/12/2026, lần 4: ba câu hỏi rõ ràng thay token, hạn mức, tư liệu): học sinh có vào học đều không, học sinh đã làm gì,
   * Trợ lý học tập; rồi số học sinh vào học từng ngày (khoảng dài hơn 92 ngày: từng tuần). Theo khoảng ngày from / to, không có thì 30 ngày gần nhất.
   * Câu hỏi của học sinh chỉ được đếm, nội dung không có trong báo cáo.
   */
  @Get('usage/export') @Roles('school_admin', 'root_admin')
  async exportUsage(@CurrentUser() user: UserRow, @Query() q: Json) {
    const format = fileFormat(q);
    const o = await this.analytics.usageOverview(user, period(q));
    const school = user.role === 'school_admin' ? await this.analytics.reportSchool(user.school_id) : null;
    const now = new Date();
    const at = o.attendance, act = o.activity, ai = o.assistant;
    const head: ReportHead = {
      identity: `Báo cáo sử dụng và Trợ lý học tập${school ? ` · ${school.name}${school.code ? ` · Mã trường ${school.code}` : ''}` : ' · Toàn hệ thống'}`, school, now,
      title: 'Báo cáo sử dụng và Trợ lý học tập',
      meta: [{ label: 'Ngày xuất', value: vnDayLabel(now) }, { label: 'Khoảng thời gian', value: `${dmy(o.from)} – ${dmy(o.to)} (${o.days} ngày)` }, { label: 'Số học sinh', value: String(at.students) }],
      signer: user.full_name, approver: user.role === 'school_admin' ? 'Hiệu trưởng' : null,
    };
    const refused = Object.entries(ai.refused_by).filter(([, n]) => n > 0).map(([k, n]) => `${n} câu ${REFUSAL_TEXT[k] ?? k}`).join('; ');
    const weekly = o.days > 92;
    // mọi ngày của khoảng (ngày không ai học ghi 0); tuần bắt đầu thứ Hai như date_trunc('week') của máy chủ
    const plus = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
    const calendar = Array.from({ length: o.days }, (_, i) => plus(o.from, i));
    const byDay = new Map(at.daily.map((d) => [d.day, d.students])), byWeek = new Map(at.weekly.map((w) => [w.week, w.students]));
    const weeks = [...new Set(calendar.map((d) => plus(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7))))];
    const sections: ReportSection[] = [
      { title: 'Học sinh có vào học đều không?', cols: SUMMARY_COLS, rows: [
        { k: 'Học sinh có vào học', v: `${at.learners} / ${at.students}`, n: `${at.students - at.learners} em chưa vào học trong khoảng này` },
        { k: 'Trung bình mỗi ngày', v: `${dec(at.per_day)} em`, n: 'Số em vào học mỗi ngày, cộng lại rồi chia cho số ngày của khoảng' },
        { k: 'Ngày có học sinh học', v: `${at.active_days} / ${o.days} ngày`, n: '' },
        { k: 'Thứ học sinh học nhiều nhất', v: at.busiest_weekday === null ? '–' : WEEKDAY[at.busiest_weekday], n: '' },
      ] },
      { title: 'Học sinh đã làm gì?', note: 'Theo các bước của chặng trên trang học sinh.', cols: SUMMARY_COLS, rows: [
        { k: 'Nghe kể chuyện (bước 1)', v: `${act.stories} lượt`, n: 'Xem hết video Rồng Con kể chuyện' },
        { k: 'Làm bài quiz tổng (bước 2)', v: `${act.quizzes} lượt`, n: '' },
        { k: 'Vào trận đánh (bước 3)', v: `${act.battles} lượt`, n: 'Trận đã đánh xong' },
        { k: 'Hoàn thành chặng', v: `${act.stages_done} lượt`, n: 'Lần đầu hoàn thành một chặng' },
        { k: 'Thách đấu', v: `${act.duels} trận`, n: 'Trận có học sinh đã đấu xong' },
        { k: 'Thi cùng lớp', v: `${act.live_rooms} phòng`, n: 'Phòng thi giáo viên mở có học sinh vào' },
      ] },
      { title: 'Trợ lý học tập', note: 'Chỉ đếm số câu hỏi; nội dung câu hỏi của học sinh không có trong báo cáo.', cols: SUMMARY_COLS, rows: [
        { k: 'Học sinh đã hỏi', v: `${ai.askers} em`, n: `${ai.questions} câu hỏi` },
        { k: 'Trả lời được', v: `${ai.answered} / ${ai.questions} câu`, n: ai.questions ? pctText(Math.round((ai.answered / ai.questions) * 100)) : '' },
        { k: 'Chưa trả lời được', v: `${ai.refused} câu`, n: refused },
        { k: 'Bị học sinh báo sai', v: `${ai.reported} câu`, n: ai.reported ? 'Giáo viên, quản trị nên xem lại tư liệu của câu trả lời' : '' },
      ] },
      weekly
        ? { title: 'Học sinh vào học từng tuần', cols: [{ header: 'Tuần (từ thứ Hai)', key: 'week', width: 30, center: true }, { header: 'Số học sinh vào học', key: 'students', width: 20, center: true }],
          rows: weeks.map((w) => ({ week: `${dmy(w < o.from ? o.from : w)} – ${dmy(plus(w, 6) > o.to ? o.to : plus(w, 6))}`, students: byWeek.get(w) ?? 0 })) }
        : { title: 'Học sinh vào học từng ngày', cols: [{ header: 'Ngày', key: 'day', width: 30, center: true }, { header: 'Số học sinh vào học', key: 'students', width: 20, center: true }],
          rows: calendar.map((d) => ({ day: vnDayLabel(new Date(`${d}T05:00:00Z`)), students: byDay.get(d) ?? 0 })) },
    ];
    return this.send(format, `bao-cao-su-dung-va-tro-ly-hoc-tap-${o.from}-${o.to}`, head, sections);
  }

  // ---------------------------------------------------------------------- quản trị trường và quản trị tổng
  @Get('school/overview') @Roles('school_admin') schoolOverview(@CurrentUser() user: UserRow) { return this.analytics.schoolOverview(user); }
  // 26/12/2026: usage, ai và summary nhận khoảng ngày chọn trên lịch (from, to dạng YYYY-MM-DD); không có thì số ngày gần nhất như trước
  @Get('usage') @Roles('school_admin', 'root_admin') usage(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.usage(user, String(q.granularity ?? 'day'), q.days ? Number(q.days) : undefined, period(q)); }
  @Get('ai') @Roles('school_admin', 'root_admin') ai(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.aiUsage(user, q.days ? Number(q.days) : undefined, period(q)); }
  @Get('summary') @Roles('school_admin', 'root_admin') summary(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.summary(user, period(q)); }
  // 27/12/2026: trang "Sử dụng và Trợ lý học tập" của Thống kê trường (ba câu hỏi: vào học đều không, đã làm gì, Trợ lý học tập)
  @Get('usage/overview') @Roles('school_admin', 'root_admin') usageOverview(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.usageOverview(user, period(q)); }
  @Get('system/overview') @Roles('root_admin') systemOverview() { return this.analytics.systemOverview(); }
  /**
   * Danh sách cụ thể sau số liệu của trang thống kê: kind = schools | students | teachers | school_admins | classes | active_today | active_7 | active_30,
   * và theo khoảng ngày from / to (27/12/2026, mục "Cần chú ý"): idle_students | low_score | idle_schools
   */
  @Get('details') @Roles('school_admin', 'root_admin') details(@CurrentUser() user: UserRow, @Query() q: Json) { return this.analytics.details(user, String(q.kind ?? ''), period(q)); }
  @Get('system/content') @Roles('root_admin') content() { return this.analytics.contentStats(); }
}
