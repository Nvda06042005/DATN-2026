import React, { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { Activity, Building2, CalendarDays, GraduationCap, RefreshCw, TrendingUp, UserRound } from 'lucide-react-native';
import * as api from '@/api/analyticsApi';
import { ErrorNote, PAGE_SCROLL, useLoad, useSizeBeforePaint } from '@/components/admin/kit';
import type { GaugeLevel } from '@/components/admin/DashboardGauge';
import { DashboardMetric as Metric } from '@/components/admin/DashboardMetric';
import { BLUE, GOLD, GREEN, PURPLE } from '@/components/admin/DashboardPanels';
import { DashboardSummary } from '@/components/admin/DashboardSummary';
import { DashboardDetailSheet, SchoolsCard, dashboardDetails, type DetailKind } from '@/components/admin/DashboardDetail';
import { TrendChart, type TrendPoint } from '@/components/admin/TrendChart';
import type { Session } from '@/components/auth';
import { shortDay } from '@/components/charts';
import { Btn, Card, Spinner, Txt } from '@/components/ui';
import { FONT } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { rangeBuckets, rangeGranularity } from '@/lib/dashboard-trend';
import { todayVn } from '@/lib/school-terms';
import { fmt } from '@/lib/format';
import type { AiUsage, Usage } from '@/types/analytics';
import type { YearItem } from '@/types/api';

export const dateText = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(0, 4)}`;
export type Tab = 'users' | 'learning' | 'ai';
export const TABS: Array<{ value: Tab; label: string }> = [{ value: 'users', label: 'Người dùng' }, { value: 'learning', label: 'Học tập' }, { value: 'ai', label: 'Trợ lý học tập' }];
export const grade = (value: number | null, good: number, ok: number): GaugeLevel => (value == null ? 'none' : value >= good ? 'good' : value >= ok ? 'ok' : 'low');

/**
 * Nút nhỏ dạng thẻ chọn (khoảng thời gian, tab biểu đồ); `disabled`: chưa chọn được (vd. học kỳ chưa bắt đầu), vẫn giữ chỗ để hàng nút không đổi bề ngang.
 * react-native-web 0.21 bỏ qua `accessibilityState` nên trình đọc màn hình trên web không biết nút nào đang chọn: ghi thêm aria-selected / aria-disabled (26/12/2026).
 */
export function Pill({ testID, label, on, onPress, accessibilityLabel, disabled = false }: { testID: string; label: string; on: boolean; onPress: () => void; accessibilityLabel?: string; disabled?: boolean }) {
  const { c } = useTheme();
  return <Pressable testID={testID} accessibilityRole="tab" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ selected: on, disabled }} aria-selected={on} aria-disabled={disabled} disabled={disabled} onPress={onPress}
    style={{ minHeight: 32, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: on ? c.son : c.adminLine, backgroundColor: on ? c.sonNhat : c.the, opacity: disabled ? 0.5 : 1 }}>
    <Txt f={on ? 'bold' : 'medium'} size={12} color={on ? c.son : c.muc2}>{label}</Txt>
  </Pressable>;
}

// ---------------------------------------------------------------------- khoảng ngày chọn trên lịch (26/12/2026)
const DAY_MS = 86_400_000;
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const spanDays = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
/** Ngày có thật dạng YYYY-MM-DD (ô lịch đang gõ dở trả chuỗi rỗng) */
const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
/** Khoảng dài nhất (cả một năm học), như máy chủ */
export const RANGE_MAX_DAYS = 366;
export interface DashRange { from: string; to: string; days: number }
type RangeId = 'd7' | 'd30' | 'd90' | 'term1' | 'term2' | 'year' | 'custom';
/** Một nút chọn nhanh; `off` là lý do chưa chọn được (nút vẫn hiện, mờ đi) */
type Preset = { id: RangeId; label: string; from: string; to: string; off?: string };

/** Ô ngày nhỏ của bộ chọn khoảng: web dùng ô lịch của trình duyệt, bấm vào đâu trong ô cũng mở lịch; ứng dụng điện thoại gõ YYYY-MM-DD */
function DayInput({ testID, label, value, min, max, invalid, active, onChange }: {
  testID: string; label: string; value: string; min?: string; max?: string; invalid: boolean; active: boolean; onChange: (value: string) => void;
}) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  const border = invalid ? c.son : focus || active ? c.son : c.adminLine;
  if (Platform.OS !== 'web') return <TextInput testID={testID} accessibilityLabel={label} value={value} onChangeText={onChange} placeholder="YYYY-MM-DD" placeholderTextColor={c.muc3}
    style={{ minHeight: 32, width: 116, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: border, backgroundColor: active ? c.sonNhat : c.the, color: c.logoInk, fontFamily: FONT.body, fontSize: 13 }} />;
  return React.createElement('input', {
    type: 'date', id: testID, 'data-testid': testID, 'aria-label': label, 'aria-invalid': invalid || undefined, value, min, max, required: true,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    // Chrome, Edge, Firefox, Safari 16+: mở lịch khi bấm vào bất kỳ chỗ nào trong ô; trình duyệt cũ vẫn mở bằng biểu tượng lịch
    onClick: (event: { currentTarget: { showPicker?: () => void } }) => { try { event.currentTarget.showPicker?.(); } catch { /* đang mở sẵn hoặc không được phép */ } },
    onFocus: () => setFocus(true), onBlur: () => setFocus(false),
    style: {
      height: 32, width: 138, boxSizing: 'border-box', padding: '0 8px', borderRadius: 8, border: `1px solid ${border}`, backgroundColor: active ? c.sonNhat : c.the, color: c.logoInk,
      fontFamily: FONT.body, fontSize: 13, cursor: 'pointer', outline: focus ? `2px solid ${c.son}` : 'none', outlineOffset: 1,
    },
  });
}

/**
 * Bộ chọn khoảng ngày của Thống kê hệ thống và Thống kê trường (26/12/2026, người dùng: "cho chọn lịch chứ không phải 30 ngày không"):
 * chọn nhanh 7 / 30 / 90 ngày (quản trị trường thêm Học kỳ 1, Học kỳ 2, Cả năm học của năm học đang chạy), hoặc chọn Từ ngày – Đến ngày trên lịch.
 * Ba nút học kỳ / năm học luôn có chỗ (mờ đi khi đang tải năm học hoặc học kỳ chưa bắt đầu): danh sách năm học về sau số liệu không làm hàng nút dài ra, xuống dòng và đẩy cả trang xuống.
 * Hai ô ngày luôn hiện và luôn ghi khoảng đang xem; sửa một ô là chuyển sang tự chọn. Đến ngày không quá hôm nay, tối đa 366 ngày (như máy chủ);
 * khoảng sai thì giữ số liệu của khoảng hợp lệ gần nhất và báo lỗi ngay cạnh ô. Khoảng chọn áp dụng cho cả biểu đồ và khung "Chỉ số tổng quan".
 */
export function useDashboardRange(idPrefix: string, years?: YearItem[] | null, withTerms = false) {
  const { c } = useTheme();
  const today = todayVn();
  const presets: Preset[] = [
    { id: 'd7', label: '7 ngày', from: addDays(today, -6), to: today },
    { id: 'd30', label: '30 ngày', from: addDays(today, -29), to: today },
    { id: 'd90', label: '90 ngày', from: addDays(today, -89), to: today },
  ];
  const year = years?.find((y) => y.status === 'active') ?? years?.find((y) => y.starts_on <= today && today <= y.ends_on) ?? null;
  const add = (id: RangeId, label: string, from: string | null | undefined, to: string | null | undefined) => {
    // years: undefined là đang tải, null là tải lỗi
    const off = years === undefined ? 'đang tải năm học' : !year ? 'chưa có năm học đang chạy' : !from || !to ? 'năm học chưa ghi ngày của học kỳ' : from > today ? 'chưa bắt đầu' : '';
    if (off || !from || !to) { presets.push({ id, label, from: '', to: '', off: off || 'chưa có ngày' }); return; }
    const end = to > today ? today : to;
    presets.push({ id, label, from: spanDays(from, end) > RANGE_MAX_DAYS ? addDays(end, 1 - RANGE_MAX_DAYS) : from, to: end });
  };
  if (withTerms) {
    add('term1', 'Học kỳ 1', year?.term1_starts_on, year?.term1_ends_on);
    add('term2', 'Học kỳ 2', year?.term2_starts_on, year?.term2_ends_on);
    add('year', 'Cả năm học', year?.starts_on, year?.ends_on);
  }
  const [picked, setPicked] = useState<RangeId>('d30');
  const [draft, setDraft] = useState(() => ({ from: addDays(todayVn(), -29), to: todayVn() }));
  const [range, setRange] = useState<DashRange>(() => ({ from: addDays(todayVn(), -29), to: todayVn(), days: 30 }));
  const problem = (r: { from: string; to: string }) => (!isDay(r.from) || !isDay(r.to) ? 'Chọn đủ từ ngày và đến ngày' : r.from > r.to ? 'Từ ngày phải trước hoặc trùng đến ngày'
    : r.to > today ? 'Đến ngày không được sau hôm nay' : spanDays(r.from, r.to) > RANGE_MAX_DAYS ? `Chọn tối đa ${RANGE_MAX_DAYS} ngày` : null);
  const error = picked === 'custom' ? problem(draft) : null;
  const choose = (p: Preset) => {
    if (p.off) return;
    setPicked(p.id);
    setDraft({ from: p.from, to: p.to });
    setRange({ from: p.from, to: p.to, days: spanDays(p.from, p.to) });
  };
  const edit = (next: { from: string; to: string }) => {
    setPicked('custom');
    setDraft(next);
    if (!problem(next)) setRange({ ...next, days: spanDays(next.from, next.to) });
  };
  const custom = picked === 'custom';
  const bar = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, flexShrink: 1, maxWidth: '100%' }}>
      <View accessibilityRole="tablist" accessibilityLabel="Khoảng thời gian thống kê" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, flexShrink: 1, maxWidth: '100%' }}>
        {presets.map((p) => <Pill key={p.id} testID={`${idPrefix}-range-${p.id}`} label={p.label} on={picked === p.id} disabled={!!p.off} onPress={() => choose(p)}
          accessibilityLabel={p.off ? `${p.label}: ${p.off}` : `${p.label}: ${dateText(p.from)} đến ${dateText(p.to)}`} />)}
      </View>
      <View accessibilityLabel="Chọn khoảng ngày trên lịch" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <CalendarDays size={16} color={custom ? c.son : c.muc3} />
        <DayInput testID={`${idPrefix}-range-from`} label="Từ ngày" value={draft.from} max={isDay(draft.to) && draft.to < today ? draft.to : today} invalid={!!error} active={custom} onChange={(from) => edit({ ...draft, from })} />
        <Txt size={12} color={c.muc3}>–</Txt>
        <DayInput testID={`${idPrefix}-range-to`} label="Đến ngày" value={draft.to} min={isDay(draft.from) ? draft.from : undefined} max={today} invalid={!!error} active={custom} onChange={(to) => edit({ ...draft, to })} />
      </View>
      {error ? <Txt testID={`${idPrefix}-range-error`} size={12} f="semibold" color={c.sonChu} accessibilityLiveRegion="polite">{error}</Txt> : null}
    </View>
  );
  return { range, bar };
}

/** Mốc của biểu đồ: ngày "26/12/2026", hoặc tuần "Tuần 21/12 – 27/12/2026" khi khoảng dài gom theo tuần */
export const pointDetail = (key: string, week: boolean) => (week ? `Tuần ${dateText(key).slice(0, 5)} – ${dateText(addDays(key, 6))}` : dateText(key));

/** Biểu đồ người hoạt động và nhịp học tập theo khoảng của chính số liệu (đang tải khoảng mới thì vẫn vẽ khoảng cũ, không trộn hai khoảng) */
export function usageTrends(u: Usage | null): { users: TrendPoint[]; learning: TrendPoint[] } {
  if (!u) return { users: [], learning: [] };
  const byKey = new Map(u.items.map((item) => [item.bucket, item]));
  const keys = u.from && u.to ? rangeBuckets(u.from, u.to, u.granularity) : u.items.map((item) => item.bucket);
  const week = u.granularity === 'week';
  return {
    users: keys.map((key): TrendPoint => ({ key, label: shortDay(key), detail: pointDetail(key, week), values: { users: byKey.get(key)?.users ?? 0 } })),
    learning: keys.map((key): TrendPoint => {
      const p = byKey.get(key);
      return { key, label: shortDay(key), detail: pointDetail(key, week), values: { lessons: p?.lessons ?? 0, quizzes: p?.quizzes ?? 0, battles: p?.battles ?? 0, rooms: p?.rooms ?? 0 } };
    }),
  };
}

/** Câu hỏi học sinh gửi Trợ lý học tập (tên mục của trang học sinh) theo ngày, hoặc cộng theo tuần khi khoảng dài (máy chủ trả theo ngày) */
export function aiTrendOf(a: AiUsage | null): TrendPoint[] {
  if (!a) return [];
  const g = rangeGranularity(a.days);
  const sum = new Map<string, number>();
  for (const p of a.series) {
    const key = g === 'week' ? rangeBuckets(p.day, p.day, 'week')[0] : p.day;
    sum.set(key, (sum.get(key) ?? 0) + (p.student_questions ?? p.questions));
  }
  const keys = a.from && a.to ? rangeBuckets(a.from, a.to, g) : a.series.map((p) => p.day);
  return keys.map((key): TrendPoint => ({ key, label: shortDay(key), detail: pointDetail(key, g === 'week'), values: { questions: sum.get(key) ?? 0 } }));
}

/**
 * Trang "Thống kê hệ thống": tổng quan toàn hệ thống trong một màn hình, không cuộn trên cửa sổ máy tính thông thường.
 * Hàng chỉ số hiện tại (bấm để xem danh sách), rồi biểu đồ chuyển tab (người dùng, học tập, Trợ lý học tập) kèm khung "Chỉ số tổng quan" theo khoảng ngày đã chọn
 * (26/12/2026: chọn trên lịch; 27/12/2026: tiến độ Hành trình, điểm quiz tổng và mục "Cần chú ý" thay bốn chỉ số có so sánh), rồi bảng theo từng trường.
 * Cửa sổ quá nhỏ thì các hàng xếp chồng và trang cuộn như thường. Số thực từ API, biểu đồ ngày theo lịch giờ Việt Nam.
 */
export function SystemDashboard({ session }: { session: Session }) {
  const { c } = useTheme();
  const { width, height: winH } = useWindowDimensions();
  const wide = width >= 1240;
  const [tab, setTab] = useState<Tab>('users');
  const [refreshKey, setRefreshKey] = useState(0);
  const [chartArea, setChartArea] = useState(0);
  const [detail, setDetail] = useState<DetailKind | null>(null);
  const { token, expired } = session;
  const { range, bar } = useDashboardRange('dashboard');
  const { from, to, days } = range;
  const granularity = rangeGranularity(days);
  const overview = useLoad(() => api.systemOverview(token), [token, refreshKey], expired);
  const usage = useLoad(() => api.usage(token, granularity, undefined, { from, to }), [token, from, to, granularity, refreshKey], expired);
  const ai = useLoad(() => api.aiUsage(token, days, { from, to }), [token, from, to, refreshKey], expired);
  const summary = useLoad(() => api.summary(token, { from, to }), [token, from, to, refreshKey], expired);
  const schools = useLoad(() => dashboardDetails(token, 'schools'), [token, refreshKey], expired);
  const d = overview.data;
  // bảng "Theo từng trường", biểu đồ và khung Chỉ số tổng quan tải cùng lúc với số liệu tổng quan; trang chờ đủ rồi mới vẽ để các hàng không co / giãn khi phần về sau tới (11/12/2026)
  const settled = (x: { data: unknown; loading: boolean }) => x.data != null || !x.loading;
  const ready = !!d && settled(schools) && settled(usage) && settled(summary);
  // đo vùng biểu đồ trước lần vẽ đầu (11/12/2026): onLayout báo sau khi trang đã vẽ, nên trước đây biểu đồ vẽ cao 220 rồi mới co / giãn
  const chartBox = useRef<ComponentRef<typeof View> | null>(null);
  useSizeBeforePaint(chartBox, (_w, h) => setChartArea(h), [ready, wide, width, winH]);
  const roles = d?.users_by_role ?? {};

  const trends = useMemo(() => usageTrends(usage.data), [usage.data]);
  const aiTrend = useMemo(() => aiTrendOf(ai.data), [ai.data]);
  const errors = [...new Set([overview.error, usage.error, ai.error, summary.error].filter((m): m is string => !!m))];
  const refresh = () => setRefreshKey((key) => key + 1);
  const busy = overview.loading || usage.loading || ai.loading || summary.loading || schools.loading;
  // vùng chứa biểu đồ trừ dòng số liệu của mốc và hàng chú giải bên dưới
  const chartHeight = wide && chartArea ? Math.max(100, Math.min(380, chartArea - 66)) : 220;
  const weekly = (tab === 'ai' ? rangeGranularity(ai.data?.days ?? days) : usage.data?.granularity ?? granularity) === 'week';
  const chartTitle = tab === 'users' ? `Người dùng hoạt động mỗi ${weekly ? 'tuần' : 'ngày'}` : tab === 'learning' ? 'Nhịp học tập' : 'Câu hỏi gửi Trợ lý học tập';
  const rowGap = 8;

  return <ScrollView testID="system-dashboard" style={PAGE_SCROLL} contentContainerStyle={{ flexGrow: 1, padding: 10, paddingBottom: 12, gap: rowGap, width: '100%', maxWidth: 1680, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <View style={{ flexShrink: 1, minWidth: 220 }}>
        <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header" style={{ lineHeight: 28 }}>Thống kê <Txt f="serifItalic" size={22} color={c.logoRed} style={{ lineHeight: 28 }}>hệ thống</Txt></Txt>
        {/* cùng một câu lúc chờ và lúc có số liệu, như Thống kê trường (11/12/2026): trước đây câu tạm ngắn hơn, trên điện thoại câu thật dài thêm một dòng, đẩy hàng nút xuống 17 px */}
        <Txt size={12} color={c.muc3}>{`Số liệu đến ${dateText(d?.as_of ?? todayVn())} · Giờ Việt Nam · Câu hỏi của học sinh chỉ được đếm`}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, flexShrink: 1, maxWidth: '100%' }}>
        {bar}
        <Btn title="Làm mới" icon={RefreshCw} tone="giay" size="sm" onPress={refresh} loading={busy} testID="dashboard-refresh" />
      </View>
    </View>
    {errors.map((message) => <ErrorNote key={message} message={message} />)}
    {(overview.loading && !d) || (d && !ready) ? <Spinner label="Đang tải dashboard…" /> : null}
    {d && ready ? <>
      <View testID="dashboard-metrics" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rowGap }}>
        {/* số liệu hiện tại, không theo khoảng ngày đã chọn; bấm từng ô để xem danh sách cụ thể (18/11/2026) */}
        <Metric compact label="Trường hoạt động" value={d.schools} hint={`/ ${fmt(d.schools_total)}`} icon={Building2} color={c.son} background={c.sonNhat} onPress={() => setDetail('schools')} testID="metric-schools" />
        <Metric compact label="Học sinh" value={roles.student ?? 0} hint="" icon={GraduationCap} color={c.thuyChu} background={c.thuyNhat} onPress={() => setDetail('students')} testID="metric-students" />
        <Metric compact label="Giáo viên" value={roles.teacher ?? 0} hint="" icon={UserRound} color={c.thongChu} background={c.thongNhat} onPress={() => setDetail('teachers')} testID="metric-teachers" />
        <Metric compact label="Hoạt động hôm nay" value={d.dau} hint="người" icon={Activity} color={c.ngocChu} background={c.ngocNhat} onPress={() => setDetail('active_today')} testID="metric-active-today" />
        <Metric compact label="Hoạt động 7 ngày" value={d.wau} hint="người" icon={CalendarDays} color={c.vangChu} background={c.vangNhat} onPress={() => setDetail('active_7')} testID="metric-active-7" />
        <Metric compact label="Hoạt động 30 ngày" value={d.mau} hint="người" icon={TrendingUp} color={c.son} background={c.sonNhat} onPress={() => setDetail('active_30')} testID="metric-active-30" />
      </View>

      {/* 27/12/2026: cao tối thiểu 256 (trước 236) và khung Chỉ số tổng quan rộng hơn (2 : 1,5, trước 2,2 : 1,3) cho hai ô, ba dòng "Cần chú ý" vừa cửa sổ 1280×680 */}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: rowGap, ...(wide ? { flexGrow: 1, flexShrink: 0, flexBasis: 256, maxHeight: 560 } : null) }}>
        <Card flat pad={12} style={{ flex: wide ? 2 : undefined, minWidth: 0, borderRadius: 12, gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 32 }}>
            <View style={{ flexShrink: 1 }}><Txt f="bold" size={14} accessibilityRole="header">{chartTitle}</Txt><Txt size={11} color={c.muc3}>{`${dateText(from)} – ${dateText(to)}`}</Txt></View>
            <View accessibilityRole="tablist" accessibilityLabel="Loại biểu đồ" style={{ flexDirection: 'row', gap: 6 }}>
              {TABS.map((t) => <Pill key={t.value} testID={`dashboard-tab-${t.value}`} label={t.label} on={tab === t.value} onPress={() => setTab(t.value)} accessibilityLabel={`Biểu đồ ${t.label}`} />)}
            </View>
          </View>
          {/* đang tải khoảng ngày mới: giữ biểu đồ cũ, mờ đi, không nhảy bố cục */}
          <View ref={chartBox} style={[wide ? { flex: 1, minHeight: 0 } : null, { opacity: (tab === 'ai' ? ai.loading : usage.loading) ? 0.55 : 1 }]} onLayout={(event) => setChartArea(event.nativeEvent.layout.height)}>
            {tab === 'users' ? (usage.data ? <TrendChart bars compact chartHeight={chartHeight} id="dashboard-users-trend" data={trends.users} unit="người" summary={`Số người hoạt động mỗi ${weekly ? 'tuần' : 'ngày'}`}
              series={[{ key: 'users', label: `Số người hoạt động trong ${weekly ? 'tuần' : 'ngày'}`, color: BLUE }]} /> : <Spinner label="Đang tải hoạt động…" />) : null}
            {tab === 'learning' ? (usage.data ? <TrendChart bars compact chartHeight={chartHeight} id="dashboard-learning-trend" data={trends.learning} unit="lượt" summary={`Hoạt động học tập theo ${weekly ? 'tuần' : 'ngày'}`}
              series={[{ key: 'lessons', label: 'Bài học', color: BLUE }, { key: 'quizzes', label: 'Quiz', color: PURPLE }, { key: 'battles', label: 'Trận đánh, mini-game', color: GOLD }, { key: 'rooms', label: 'Phòng thi đấu', color: GREEN }]} /> : <Spinner label="Đang tải hoạt động học tập…" />) : null}
            {tab === 'ai' ? (ai.data ? <TrendChart bars compact chartHeight={chartHeight} id="dashboard-ai-trend" data={aiTrend} unit="câu hỏi" summary={`Số câu hỏi học sinh gửi Trợ lý học tập theo ${weekly ? 'tuần' : 'ngày'}`}
              series={[{ key: 'questions', label: 'Câu hỏi gửi Trợ lý học tập', color: PURPLE }]} /> : <Spinner label="Đang tải số câu hỏi…" />) : null}
          </View>
        </Card>
        <DashboardSummary id="dashboard-summary" data={summary.data} loading={summary.loading} wide={wide} onDetail={setDetail} />
      </View>

      {/* thay bốn thẻ tóm tắt cũ (quá rối) bằng một bảng theo từng trường (18/11/2026) */}
      <SchoolsCard list={schools} />
    </> : null}
    {detail ? <DashboardDetailSheet session={session} kind={detail} period={{ from, to }} onClose={() => setDetail(null)} /> : null}
  </ScrollView>;
}
