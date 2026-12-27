/**
 * Báo cáo và thống kê cho quản trị (Sprint 10): quản trị trường xem tổng quan (HK.QT.006), mức độ sử dụng theo ngày (HK.QT.007), kết quả theo khối / lớp / giáo viên (HK.QT.008, 047),
 * thống kê AI (HK.QT.009), hồ sơ học sinh (HK.QT.033) và xuất báo cáo (HK.QT.048). Quản trị tổng xem toàn hệ thống (HK.AD.006–009) ; thuật toán gợi ý chỉ chạy nội bộ trên máy chủ.
 * Câu hỏi của học sinh gửi Trợ lý học tập chỉ được đếm, không hiện nội dung.
 */
import React, { useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import * as adminApi from '@/api/adminApi';
import * as api from '@/api/analyticsApi';
import { ClassOverview, ResultsDashboard } from '@/components/admin/AnalyticsTeacher';
import { spanText } from '@/components/admin/DashboardDetail';
import { BLUE } from '@/components/admin/DashboardPanels';
import { ErrorNote, useLoad } from '@/components/admin/kit';
import { BarRow, Panel, ReportActions, ReportShell, SlowNote } from '@/components/admin/ReportKit';
import { SchoolDashboard } from '@/components/admin/SchoolDashboard';
import { SystemDashboard } from '@/components/admin/SystemDashboard';
import { pointDetail, useDashboardRange } from '@/components/admin/SystemDashboard';
import { TrendChart, type TrendPoint } from '@/components/admin/TrendChart';
import type { Session } from '@/components/auth';
import { shortDay } from '@/components/charts';
import { Segmented, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { rangeBuckets, rangeGranularity } from '@/lib/dashboard-trend';
import { fmt } from '@/lib/format';
import type { UsageOverview } from '@/types/analytics';
import type { YearItem } from '@/types/api';

const WEEKDAYS = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
/** Số trung bình có thể lẻ: 3 → "3", 2.5 → "2,5" */
const num1 = (n: number) => (Number.isInteger(n) ? fmt(n) : n.toFixed(1).replace('.', ','));
/** Lý do Trợ lý học tập chưa trả lời được (như báo cáo PDF của máy chủ) */
const REFUSAL_TEXT: Record<keyof UsageOverview['assistant']['refused_by'], string> = {
  out_of_scope: 'ngoài bài học', unsafe: 'không phù hợp', quota: 'hết lượt hỏi trong ngày của trường', not_configured: 'trợ lý chưa sẵn sàng',
};

/** Một con số lớn kèm nhãn (phần "Học sinh có vào học đều không?") */
function Fact({ testID, label, value, unit }: { testID: string; label: string; value: string; unit?: string }) {
  const { c } = useTheme();
  return <View testID={testID} accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`}
    style={{ flexGrow: 1, flexBasis: 150, minWidth: 0, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.adminCanvas, gap: 2 }}>
    <Txt size={12} color={c.muc2} numberOfLines={1}>{label}</Txt>
    <Txt numberOfLines={1}><Txt f="displayHeavy" size={22} color={c.logoInk}>{value}</Txt>{unit ? <Txt size={12} color={c.muc2}> {unit}</Txt> : null}</Txt>
  </View>;
}

/** Một dòng nhãn – số (phần "Học sinh đã làm gì?" và "Trợ lý học tập"), có thể thêm một dòng giải thích */
function Line({ testID, label, value, sub }: { testID: string; label: string; value: string; sub?: string }) {
  const { c } = useTheme();
  return <View testID={testID} accessible accessibilityLabel={`${label}: ${value}${sub ? `. ${sub}` : ''}`} style={{ gap: 1 }}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
      <Txt size={13} color={c.muc2} style={{ flexShrink: 1 }}>{label}</Txt>
      <Txt f="bold" size={13}>{value}</Txt>
    </View>
    {sub ? <Txt size={11} color={c.muc3}>{sub}</Txt> : null}
  </View>;
}

// ---------------------------------------------------------------------- sử dụng và Trợ lý học tập (HK.QT.007, HK.QT.009)
/**
 * "Sử dụng và Trợ lý học tập" của Thống kê trường, làm lại 27/12/2026 (người dùng: "sử dụng ai á thì quá là khó hiểu đổi luôn"; trước đây là sáu chỉ số, biểu đồ ba tab,
 * ba đồng hồ, token, hạn mức, tư liệu được hỏi nhiều). Chọn "Ba câu hỏi rõ ràng", trong khoảng ngày chọn trên lịch hoặc theo học kỳ / năm học của trường:
 * 1. Học sinh có vào học đều không? – số em có vào học, trung bình mỗi ngày, số ngày có học sinh học, thứ học nhiều nhất, biểu đồ số em vào học mỗi ngày (khoảng dài: mỗi tuần).
 * 2. Học sinh đã làm gì? – theo các bước của chặng trên trang học sinh, rồi Thách đấu và Thi cùng lớp.
 * 3. Trợ lý học tập – số em đã hỏi, trả lời được, chưa trả lời được (theo lý do), bị báo sai. Chỉ đếm, không hiện nội dung câu hỏi.
 * Một lượt tải (/api/analytics/usage/overview); xuất PDF cùng khoảng ngày.
 */
export const UsageDashboard: React.FC<{ session: Session; schoolName?: string; years?: YearItem[] | null }> = ({ session, schoolName, years }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 1240;
  const { token, expired } = session;
  const [refresh, setRefresh] = useState(0);
  const { range, bar } = useDashboardRange('usage', years, true);
  const { from, to } = range;
  const data = useLoad(() => api.usageOverview(token, { from, to }), [token, from, to, refresh], expired);
  const d = data.data;
  const week = rangeGranularity(d?.days ?? range.days) === 'week';
  const trend = useMemo((): TrendPoint[] => {
    if (!d) return [];
    const g = rangeGranularity(d.days);
    const count = new Map<string, number>(g === 'week' ? d.attendance.weekly.map((w) => [w.week, w.students]) : d.attendance.daily.map((x) => [x.day, x.students]));
    return rangeBuckets(d.from, d.to, g).map((key) => ({ key, label: shortDay(key), detail: pointDetail(key, g === 'week'), values: { students: count.get(key) ?? 0 } }));
  }, [d]);
  const reload = () => setRefresh((n) => n + 1);
  const span = spanText(from, to);
  const at = d?.attendance, act = d?.activity, ai = d?.assistant;
  const steps = act ? [
    { key: 'stories', label: 'Nghe kể chuyện', sub: 'bước 1', value: act.stories },
    { key: 'quizzes', label: 'Làm bài quiz tổng', sub: 'bước 2', value: act.quizzes },
    { key: 'battles', label: 'Vào trận đánh', sub: 'bước 3', value: act.battles },
    { key: 'stages', label: 'Hoàn thành chặng', sub: 'lần đầu', value: act.stages_done },
  ] : [];
  const stepMax = Math.max(1, ...steps.map((s) => s.value));
  const answeredPct = ai && ai.questions > 0 ? Math.round((ai.answered / ai.questions) * 100) : null;
  const reasons = ai ? (Object.keys(REFUSAL_TEXT) as Array<keyof typeof REFUSAL_TEXT>).filter((k) => ai.refused_by[k] > 0).map((k) => `${REFUSAL_TEXT[k]} (${fmt(ai.refused_by[k])} câu)`) : [];

  return (
    <ReportShell testID="usage-dashboard" title="Sử dụng và Trợ lý học tập" subtitle={`${schoolName ? `${schoolName} · ` : ''}${span} · Giờ Việt Nam · Câu hỏi của học sinh chỉ được đếm`}
      actions={<ReportActions idPrefix="usage" filename={`bao-cao-su-dung-va-tro-ly-hoc-tap-${from}-${to}`} pdf={() => api.exportUsage(token, 'pdf', { from, to })} pdfReady={!!d}
        onRefresh={reload} busy={data.loading} />}
      filters={bar}>
      <ErrorNote message={data.error} />
      <SlowNote loading={data.loading && !d} onRetry={reload} />
      {data.loading && !d ? <Spinner label="Đang tải thống kê sử dụng…" /> : null}
      {d && at && act && ai ? (
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'flex-start' : 'stretch', gap: 8, opacity: data.loading ? 0.55 : 1 }}>
          <Panel title="1. Học sinh có vào học đều không?" note={span} style={{ flex: wide ? 1.6 : undefined }} testID="usage-attendance">
            <View testID="usage-facts" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Fact testID="usage-fact-learners" label="Có vào học" value={`${fmt(at.learners)}/${fmt(at.students)}`} unit="học sinh" />
              <Fact testID="usage-fact-per-day" label="Mỗi ngày trung bình" value={num1(at.per_day)} unit="em vào học" />
              <Fact testID="usage-fact-days" label="Ngày có học sinh học" value={`${fmt(at.active_days)}/${fmt(d.days)}`} unit="ngày" />
              <Fact testID="usage-fact-weekday" label="Học nhiều nhất vào" value={at.busiest_weekday == null ? '–' : WEEKDAYS[at.busiest_weekday]} />
            </View>
            <TrendChart bars compact chartHeight={210} id="usage-attendance-trend" data={trend} unit="em" summary={`Số học sinh vào học mỗi ${week ? 'tuần' : 'ngày'}`}
              series={[{ key: 'students', label: `Học sinh vào học trong ${week ? 'tuần' : 'ngày'}`, color: BLUE }]} />
            <Txt size={11} color={c.muc3}>Vào học: có ít nhất một hoạt động học trong ngày, theo giờ Việt Nam. Mỗi ngày trung bình: cộng số em vào học của từng ngày rồi chia cho số ngày của khoảng.</Txt>
          </Panel>
          <View style={{ flex: wide ? 1 : undefined, minWidth: 0, gap: 8 }}>
            <Panel title="2. Học sinh đã làm gì?" note="theo các bước của chặng" testID="usage-activity">
              {steps.map((s) => <BarRow key={s.key} testID={`usage-step-${s.key}`} label={s.label} sub={s.sub} value={s.value} max={stepMax} suffix=" lượt" color={BLUE} />)}
              <View style={{ borderTopWidth: 1, borderTopColor: c.adminLine, paddingTop: 8, gap: 6 }}>
                <Line testID="usage-duels" label="Thách đấu" value={`${fmt(act.duels)} trận`} />
                <Line testID="usage-live" label="Thi cùng lớp" value={`${fmt(act.live_rooms)} phòng`} />
              </View>
            </Panel>
            <Panel title="3. Trợ lý học tập" note="chỉ đếm, không hiện nội dung câu hỏi" testID="usage-assistant">
              {ai.questions === 0 ? <Txt size={13} color={c.muc2}>Chưa có học sinh nào hỏi Trợ lý học tập trong khoảng này.</Txt> : <>
                <Line testID="usage-ai-askers" label="Học sinh đã hỏi" value={`${fmt(ai.askers)} em · ${fmt(ai.questions)} câu`} />
                <Line testID="usage-ai-answered" label="Trả lời được" value={`${fmt(ai.answered)}/${fmt(ai.questions)} câu${answeredPct == null ? '' : ` (${answeredPct}%)`}`} />
                <Line testID="usage-ai-refused" label="Chưa trả lời được" value={`${fmt(ai.refused)} câu`} sub={reasons.length ? `Lý do: ${reasons.join(', ')}` : undefined} />
                <Line testID="usage-ai-reported" label="Bị học sinh báo sai" value={`${fmt(ai.reported)} câu`} />
              </>}
            </Panel>
          </View>
        </View>
      ) : null}
    </ReportShell>
  );
};

// ---------------------------------------------------------------------- quản trị trường (HK.QT.006–009, 033, 047–048)
type SchoolPart = 'overview' | 'classes' | 'results' | 'usage';
const SCHOOL_PARTS: Array<{ value: SchoolPart; label: string }> = [{ value: 'overview', label: 'Tổng quan' }, { value: 'classes', label: 'Lớp và học sinh' }, { value: 'results', label: 'Kết quả' }, { value: 'usage', label: 'Sử dụng và Trợ lý học tập' }];
/**
 * "Thống kê trường" gộp với "Báo cáo" (yêu cầu 13/11/2026). Yêu cầu 14/11/2026: mỗi phần là một dashboard (Tổng quan, Lớp và học sinh, Kết quả, Sử dụng và AI — hai tab Sử dụng
 * và AI gộp làm một); khoảng thời gian chọn nhanh theo học kỳ / năm học của trường; xuất Excel, PDF theo bố cục chính thức như file xuất Giáo viên, Học sinh, Lớp học.
 * 27/12/2026: "Lớp và học sinh" chỉ còn bảng theo từng lớp; "Sử dụng và AI" thành "Sử dụng và Trợ lý học tập" (tên mục của trang học sinh) với ba câu hỏi.
 */
export const SchoolReports: React.FC<{ session: Session; schoolName?: string }> = ({ session, schoolName }) => {
  const [part, setPart] = useState<SchoolPart>('overview');
  const years = useLoad(() => adminApi.listYears(session.token), [session.token], session.expired);
  // năm học: đang tải → undefined (chờ để không tải số liệu hai lần); lỗi → null (chọn theo số ngày)
  const yearList = years.data ?? (years.loading ? undefined : null);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 10, paddingTop: 10 }} testID="school-report-tabs"><Segmented<SchoolPart> label="Thống kê và báo cáo" value={part} onChange={setPart} options={SCHOOL_PARTS} /></View>
      {part === 'overview' ? <SchoolDashboard session={session} schoolName={schoolName} years={yearList} />
        : part === 'classes' ? <ClassOverview session={session} years={yearList} schoolName={schoolName} />
        : part === 'results' ? <ResultsDashboard session={session} years={yearList} schoolName={schoolName} />
        : <UsageDashboard session={session} schoolName={schoolName} years={yearList} />}
    </View>
  );
};

// ---------------------------------------------------------------------- quản trị tổng (HK.AD.006–009, 063)
export const SystemStats: React.FC<{ session: Session }> = ({ session }) => <SystemDashboard session={session} />; // trang tổng quan tự có tiêu đề và vừa một màn hình, không đặt trong Page cuộn
