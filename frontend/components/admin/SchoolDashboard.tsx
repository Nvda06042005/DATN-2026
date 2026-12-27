import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Activity, CalendarDays, GraduationCap, RefreshCw, Route, UserRound, Users } from 'lucide-react-native';
import * as api from '@/api/analyticsApi';
import { ErrorNote, PAGE_SCROLL, useLoad, useSizeBeforePaint } from '@/components/admin/kit';
import { DashboardMetric as Metric } from '@/components/admin/DashboardMetric';
import { BLUE, GOLD, GREEN, PURPLE } from '@/components/admin/DashboardPanels';
import { DashboardSummary } from '@/components/admin/DashboardSummary';
import { aiTrendOf, dateText, Pill, TABS, usageTrends, useDashboardRange, type Tab } from '@/components/admin/SystemDashboard';
import { TrendChart } from '@/components/admin/TrendChart';
import type { Session } from '@/components/auth';
import { Btn, Card, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { rangeGranularity } from '@/lib/dashboard-trend';
import { ClassesCard, DashboardDetailSheet, dashboardDetails, type DetailKind } from '@/components/admin/DashboardDetail';
import { fmt } from '@/lib/format';
import { splitTitle } from '@/lib/title-split';
import type { YearItem } from '@/types/api';

/** Ngày hôm nay theo giờ Việt Nam (UTC+7), dạng YYYY-MM-DD, làm mốc "Số liệu đến" */
const todayVn = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

/**
 * Trang "Thống kê trường": tổng quan của một trường trong một màn hình, không cuộn trên cửa sổ máy tính thông thường, cùng bố cục với "Thống kê hệ thống" của quản trị tổng.
 * Hàng chỉ số hiện tại (bấm để xem danh sách), biểu đồ cột chuyển tab (người học, học tập, Trợ lý học tập) kèm khung "Chỉ số tổng quan" theo khoảng ngày đã chọn
 * (26/12/2026: chọn trên lịch hoặc theo học kỳ / năm học của trường; 27/12/2026: tiến độ Hành trình, điểm quiz tổng và mục "Cần chú ý"), rồi bảng "Theo từng lớp"
 * (18/11/2026 thay bốn thẻ cơ cấu người dùng, kết quả theo khối, sử dụng và trợ lý AI – chi tiết các phần đó vẫn ở các tab Lớp và học sinh, Kết quả, Sử dụng và Trợ lý học tập).
 * Máy chủ chỉ trả số liệu của đúng trường của quản trị viên. Cửa sổ nhỏ thì các hàng xếp chồng và trang cuộn.
 * `years`: năm học của trường cho các mốc Học kỳ 1 / Học kỳ 2 / Cả năm học (`undefined` đang tải, `null` không có).
 */
export function SchoolDashboard({ session, schoolName, years }: { session: Session; schoolName?: string; years?: YearItem[] | null }) {
  const { c } = useTheme();
  const { width, height: winH } = useWindowDimensions();
  const wide = width >= 1240;
  const [tab, setTab] = useState<Tab>('users');
  const [refreshKey, setRefreshKey] = useState(0);
  const [detail, setDetail] = useState<DetailKind | null>(null);
  const [chartArea, setChartArea] = useState(0);
  const { token, expired } = session;
  const { range, bar } = useDashboardRange('school', years, true);
  const { from, to, days } = range;
  const granularity = rangeGranularity(days);
  const overview = useLoad(() => api.schoolOverview(token), [token, refreshKey], expired);
  const usage = useLoad(() => api.usage(token, granularity, undefined, { from, to }), [token, from, to, granularity, refreshKey], expired);
  const ai = useLoad(() => api.aiUsage(token, days, { from, to }), [token, from, to, refreshKey], expired);
  const summary = useLoad(() => api.summary(token, { from, to }), [token, from, to, refreshKey], expired);
  const classes = useLoad(() => dashboardDetails(token, 'classes'), [token, refreshKey], expired);
  const o = overview.data;
  // như Thống kê hệ thống (11/12/2026): chờ có bảng "Theo từng lớp", số liệu của biểu đồ và khung Chỉ số tổng quan rồi mới vẽ, không để phần về sau đẩy hàng biểu đồ
  const settled = (x: { data: unknown; loading: boolean }) => x.data != null || !x.loading;
  const ready = !!o && settled(classes) && settled(usage) && settled(summary);
  // đo vùng biểu đồ trước lần vẽ đầu (11/12/2026): onLayout báo sau khi trang đã vẽ, nên trước đây biểu đồ vẽ cao 220 rồi mới co / giãn
  const chartBox = useRef<ComponentRef<typeof View> | null>(null);
  useSizeBeforePaint(chartBox, (_w, h) => setChartArea(h), [ready, wide, width, winH]);
  const asOf = todayVn();

  const trends = useMemo(() => usageTrends(usage.data), [usage.data]);
  const aiTrend = useMemo(() => aiTrendOf(ai.data), [ai.data]);
  const errors = [...new Set([overview.error, usage.error, ai.error, summary.error].filter((m): m is string => !!m))];
  const refresh = () => setRefreshKey((key) => key + 1);
  const busy = overview.loading || usage.loading || ai.loading || summary.loading || classes.loading;
  const chartHeight = wide && chartArea ? Math.max(100, Math.min(380, chartArea - 66)) : 220;
  const weekly = (tab === 'ai' ? rangeGranularity(ai.data?.days ?? days) : usage.data?.granularity ?? granularity) === 'week';
  const chartTitle = tab === 'users' ? `Người học hoạt động mỗi ${weekly ? 'tuần' : 'ngày'}` : tab === 'learning' ? 'Nhịp học tập' : 'Câu hỏi gửi Trợ lý học tập';
  const rowGap = 8;
  const [titleHead, titleTail] = splitTitle('Thống kê trường');

  return <ScrollView testID="school-dashboard" style={PAGE_SCROLL} contentContainerStyle={{ flexGrow: 1, padding: 10, paddingBottom: 12, gap: rowGap, width: '100%', maxWidth: 1680, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <View style={{ flexShrink: 1, minWidth: 220 }}>
        <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header" style={{ lineHeight: 28 }}>{titleHead} <Txt f="serifItalic" size={22} color={c.logoRed} style={{ lineHeight: 28 }}>{titleTail}</Txt></Txt>
        <Txt size={12} color={c.muc3}>{`${schoolName ? `${schoolName} · ` : ''}Số liệu đến ${dateText(asOf)} · Giờ Việt Nam · Câu hỏi của học sinh chỉ được đếm`}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, flexShrink: 1, maxWidth: '100%' }}>
        {bar}
        <Btn title="Làm mới" icon={RefreshCw} tone="giay" size="sm" onPress={refresh} loading={busy} testID="school-refresh" />
      </View>
    </View>
    {errors.map((message) => <ErrorNote key={message} message={message} />)}
    {(overview.loading && !o) || (o && !ready) ? <Spinner label="Đang tải thống kê trường…" /> : null}
    {o && ready ? <>
      <View testID="school-metrics" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rowGap }}>
        {/* số liệu hiện tại, không theo khoảng ngày đã chọn */}
        <Metric compact label="Lớp đang hoạt động" value={o.classes} hint="" icon={Users} color={c.son} background={c.sonNhat} onPress={() => setDetail('classes')} testID="metric-classes" />
        <Metric compact label="Giáo viên" value={o.teachers} hint="" icon={UserRound} color={c.thongChu} background={c.thongNhat} onPress={() => setDetail('teachers')} testID="metric-teachers" />
        <Metric compact label="Học sinh" value={o.students} hint="" icon={GraduationCap} color={c.thuyChu} background={c.thuyNhat} onPress={() => setDetail('students')} testID="metric-students" />
        <Metric compact label="Hành trình đang chạy" value={o.journeys_running} hint="" icon={Route} color={c.vangChu} background={c.vangNhat} />
        <Metric compact label="Hoạt động hôm nay" value={o.activities_today} hint={`${fmt(o.active_today)} người`} icon={Activity} color={c.ngocChu} background={c.ngocNhat} onPress={() => setDetail('active_today')} testID="metric-active-today" />
        <Metric compact label="Người học 7 ngày" value={o.active_week} hint="người" icon={CalendarDays} color={c.son} background={c.sonNhat} onPress={() => setDetail('active_7')} testID="metric-active-7" />
      </View>

      {/* 27/12/2026: cao tối thiểu 256 (trước 236) và khung Chỉ số tổng quan rộng hơn (2 : 1,5, trước 2,2 : 1,3) cho hai ô, ba dòng "Cần chú ý" vừa cửa sổ 1280×680 */}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: rowGap, ...(wide ? { flexGrow: 1, flexShrink: 0, flexBasis: 256, maxHeight: 560 } : null) }}>
        <Card flat pad={12} style={{ flex: wide ? 2 : undefined, minWidth: 0, borderRadius: 12, gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 32 }}>
            <View style={{ flexShrink: 1 }}><Txt f="bold" size={14} accessibilityRole="header">{chartTitle}</Txt><Txt size={11} color={c.muc3}>{`${dateText(from)} – ${dateText(to)}`}</Txt></View>
            <View accessibilityRole="tablist" accessibilityLabel="Loại biểu đồ" style={{ flexDirection: 'row', gap: 6 }}>
              {TABS.map((t) => <Pill key={t.value} testID={`school-tab-${t.value}`} label={t.value === 'users' ? 'Người học' : t.label} on={tab === t.value} onPress={() => setTab(t.value)} accessibilityLabel={`Biểu đồ ${t.label}`} />)}
            </View>
          </View>
          {/* đang tải khoảng ngày mới: giữ biểu đồ cũ, mờ đi, không nhảy bố cục */}
          <View ref={chartBox} style={[wide ? { flex: 1, minHeight: 0 } : null, { opacity: (tab === 'ai' ? ai.loading : usage.loading) ? 0.55 : 1 }]} onLayout={(event) => setChartArea(event.nativeEvent.layout.height)}>
            {tab === 'users' ? (usage.data ? <TrendChart bars compact chartHeight={chartHeight} id="school-users-trend" data={trends.users} unit="người" summary={`Số người học hoạt động mỗi ${weekly ? 'tuần' : 'ngày'}`}
              series={[{ key: 'users', label: `Số người học hoạt động trong ${weekly ? 'tuần' : 'ngày'}`, color: BLUE }]} /> : <Spinner label="Đang tải hoạt động…" />) : null}
            {tab === 'learning' ? (usage.data ? <TrendChart bars compact chartHeight={chartHeight} id="school-learning-trend" data={trends.learning} unit="lượt" summary={`Hoạt động học tập theo ${weekly ? 'tuần' : 'ngày'}`}
              series={[{ key: 'lessons', label: 'Bài học', color: BLUE }, { key: 'quizzes', label: 'Quiz', color: PURPLE }, { key: 'battles', label: 'Trận đánh, mini-game', color: GOLD }, { key: 'rooms', label: 'Phòng thi đấu', color: GREEN }]} /> : <Spinner label="Đang tải hoạt động học tập…" />) : null}
            {tab === 'ai' ? (ai.data ? <TrendChart bars compact chartHeight={chartHeight} id="school-ai-trend" data={aiTrend} unit="câu hỏi" summary={`Số câu hỏi học sinh gửi Trợ lý học tập theo ${weekly ? 'tuần' : 'ngày'}`}
              series={[{ key: 'questions', label: 'Câu hỏi gửi Trợ lý học tập', color: PURPLE }]} /> : <Spinner label="Đang tải số câu hỏi…" />) : null}
          </View>
        </Card>
        <DashboardSummary id="school-summary" data={summary.data} loading={summary.loading} wide={wide} onDetail={setDetail} />
      </View>

      {/* bảng theo từng lớp thay bốn thẻ tóm tắt (quá rối), như bảng theo từng trường của Thống kê hệ thống (18/11/2026) */}
      <ClassesCard list={classes} />
    </> : null}
    {detail ? <DashboardDetailSheet session={session} kind={detail} period={{ from, to }} onClose={() => setDetail(null)} /> : null}
  </ScrollView>;
}
