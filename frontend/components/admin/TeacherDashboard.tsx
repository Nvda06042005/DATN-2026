import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { Activity, ArrowLeft, CalendarDays, GraduationCap, RefreshCw, School, Users } from 'lucide-react-native';
import * as api from '@/api/analyticsApi';
import {
  CLASS_STUDENTS_NOTE, CLASS_TABLE_NOTE, ClassOverviewTable, ClassStudentsTable, FeedbackSheet, StudentProfileSheet, classStudentsLine, fileName,
} from '@/components/admin/AnalyticsTeacher';
import { DashboardDetailSheet, spanText, type DetailKind } from '@/components/admin/DashboardDetail';
import { DashboardMetric as Metric } from '@/components/admin/DashboardMetric';
import { BLUE, GOLD, GREEN, PURPLE } from '@/components/admin/DashboardPanels';
import { DashboardSummary } from '@/components/admin/DashboardSummary';
import { DownloadButton, ErrorNote, PAGE_SCROLL, useLoad, useSizeBeforePaint } from '@/components/admin/kit';
import { Panel, SlowNote } from '@/components/admin/ReportKit';
import { dateText, Pill, pointDetail, useDashboardRange, type Tab } from '@/components/admin/SystemDashboard';
import { TrendChart, type TrendPoint } from '@/components/admin/TrendChart';
import type { Session } from '@/components/auth';
import { shortDay } from '@/components/charts';
import { Btn, Card, EmptyState, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { rangeBuckets } from '@/lib/dashboard-trend';
import { fmt } from '@/lib/format';
import { todayVn } from '@/lib/school-terms';
import { splitTitle } from '@/lib/title-split';
import type { ClassesSummary, ClassOverviewRow } from '@/types/analytics';

/** Ba tab biểu đồ của trang "Thống kê lớp": chỉ có học sinh nên tab đầu gọi "Học sinh" */
const TEACHER_TABS: Array<{ value: Tab; label: string }> = [{ value: 'users', label: 'Học sinh' }, { value: 'learning', label: 'Học tập' }, { value: 'ai', label: 'Trợ lý học tập' }];

/**
 * Biểu đồ của trang "Thống kê lớp" theo khoảng của chính số liệu: máy chủ chỉ trả mốc có số liệu, ở đây điền 0 cho mọi ngày (hoặc tuần, khoảng dài hơn 92 ngày)
 * còn lại để trục ngày liền mạch. Đang tải khoảng mới thì vẫn vẽ khoảng cũ, không trộn hai khoảng.
 */
export function classTrends(d: ClassesSummary | null): { users: TrendPoint[]; learning: TrendPoint[]; ai: TrendPoint[] } {
  if (!d) return { users: [], learning: [], ai: [] };
  const byKey = new Map(d.trend.map((p) => [p.bucket, p]));
  const week = d.granularity === 'week';
  const keys = rangeBuckets(d.from, d.to, d.granularity);
  const point = (key: string, values: TrendPoint['values']): TrendPoint => ({ key, label: shortDay(key), detail: pointDetail(key, week), values });
  return {
    users: keys.map((key) => point(key, { users: byKey.get(key)?.users ?? 0 })),
    learning: keys.map((key) => {
      const p = byKey.get(key);
      return point(key, { lessons: p?.lessons ?? 0, quizzes: p?.quizzes ?? 0, battles: p?.battles ?? 0, rooms: p?.rooms ?? 0 });
    }),
    ai: keys.map((key) => point(key, { questions: byKey.get(key)?.questions ?? 0 })),
  };
}

/** Tên lớp trên nút chọn: lớp trùng tên (vd. 7A1 của hai năm học) ghi thêm năm học */
const classLabels = (rows: ClassOverviewRow[]) => {
  const count = new Map<string, number>();
  for (const r of rows) count.set(r.name, (count.get(r.name) ?? 0) + 1);
  return new Map(rows.map((r) => [r.id, (count.get(r.name) ?? 0) > 1 && r.year_label ? `${r.name} · ${r.year_label}` : r.name]));
};

/**
 * Trang "Thống kê lớp" của giáo viên (27/12/2026, lần 10). Người dùng: "thống kê lớp bên trang giáo viên cần làm chi tiết và rõ hơn nè như cái tổng quan á"
 * (trước đây trang chỉ có bảng theo từng lớp). Cùng bố cục với trang Tổng quan của Thống kê trường:
 * - hàng "Xem": mọi lớp đang phụ trách hoặc một lớp – mọi số liệu bên dưới chỉ tính phạm vi đã chọn;
 * - hàng chỉ số hiện tại (sĩ số, học hôm nay, học 7 ngày qua – bấm để xem tên học sinh);
 * - biểu đồ chuyển tab (học sinh vào học, nhịp học tập, câu hỏi gửi Trợ lý học tập) kèm khung "Chỉ số tổng quan" (tiến độ Hành trình, điểm quiz tổng, mục "Cần chú ý"
 *   có nút Xem tên) theo khoảng ngày đã chọn;
 * - cuối trang: bảng "Theo từng lớp" (bấm một lớp để xem lớp đó), hoặc danh sách học sinh của lớp đang xem (bấm tên xem hồ sơ, nút Gửi nhận xét).
 * Máy chủ chỉ trả học sinh của các lớp thầy cô đang phụ trách. Cửa sổ nhỏ thì các hàng xếp chồng và trang cuộn.
 */
// Lớp mở từ nút "Xem Thống kê lớp" của trang lớp (27/12/2026, lần 11). Mỗi lần đổi mục, expo-router đẩy một màn mới (TeacherApp mới, state của màn cũ
// không sang), nên giữ lớp ở biến của module như pendingPin của trang học sinh: trang Thống kê lớp mới mở lấy một lần, chọn mục trên menu thì vẫn "Tất cả lớp".
let pendingClass: number | null = null;
export const openClassStats = (id: number) => { pendingClass = id; };
const takePendingClass = () => { const id = pendingClass; pendingClass = null; return id; };

export function TeacherDashboard({ session }: { session: Session }) {
  const { c } = useTheme();
  const { width, height: winH } = useWindowDimensions();
  const wide = width >= 1240;
  const [tab, setTab] = useState<Tab>('users');
  const [refreshKey, setRefreshKey] = useState(0);
  // mở từ nút "Xem Thống kê lớp" của trang lớp: xem ngay lớp đó; lớp không còn trong danh sách thì về "Tất cả lớp" như dưới
  const [classId, setClassId] = useState<number | null>(takePendingClass);
  const [detail, setDetail] = useState<DetailKind | null>(null);
  const [profile, setProfile] = useState<number | null>(null);
  const [mail, setMail] = useState<number | null>(null);
  const [chartArea, setChartArea] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const { token, expired } = session;
  const { range, bar } = useDashboardRange('teacher');
  const { from, to } = range;
  const classes = useLoad(() => api.classesOverview(token, { from, to }), [token, from, to, refreshKey], expired);
  const sum = useLoad(() => api.classesSummary(token, { from, to }, classId), [token, from, to, classId, refreshKey], expired);
  const pupils = useLoad(() => (classId ? api.classStudents(token, classId, { from, to }) : Promise.resolve(null)), [token, from, to, classId, refreshKey], expired);
  const rows = classes.data?.classes ?? [];
  const stages = classes.data?.stages ?? 0;
  const labels = useMemo(() => classLabels(rows), [rows]);
  const one = classId ? rows.find((r) => r.id === classId) ?? null : null;
  // lớp không còn trong danh sách (đã kết thúc, đổi phân công) thì về "Tất cả lớp"
  useEffect(() => { if (classId && classes.data && !classes.data.classes.some((r) => r.id === classId)) setClassId(null); }, [classId, classes.data]);

  const d = sum.data;
  const now = d?.now;
  // số liệu còn của phạm vi cũ (vừa đổi lớp, đang tải) thì mờ đi, không nhảy bố cục
  const stale = sum.loading || (d ? (d.class?.id ?? null) !== classId : false);
  const settled = (x: { data: unknown; loading: boolean }) => x.data != null || !x.loading;
  // như Thống kê trường: chờ có danh sách lớp và số liệu tổng quan rồi mới vẽ, không để phần về sau đẩy hàng biểu đồ
  const ready = !!classes.data && settled(sum);
  const chartBox = useRef<ComponentRef<typeof View> | null>(null);
  useSizeBeforePaint(chartBox, (_w, h) => setChartArea(h), [ready, wide, width, winH]);
  const trends = useMemo(() => classTrends(d), [d]);
  const errors = [...new Set([classes.error, sum.error, pupils.error].filter((m): m is string => !!m))];
  const refresh = () => setRefreshKey((key) => key + 1);
  const busy = classes.loading || sum.loading || pupils.loading;
  const chartHeight = wide && chartArea ? Math.max(100, Math.min(380, chartArea - 66)) : 220;
  const weekly = d?.granularity === 'week';
  const chartTitle = tab === 'users' ? `Học sinh vào học mỗi ${weekly ? 'tuần' : 'ngày'}` : tab === 'learning' ? 'Nhịp học tập' : 'Câu hỏi gửi Trợ lý học tập';
  const rowGap = 8;
  // bốn ô số liệu: một hàng trên máy tính, 2 × 2 khi hẹp hơn (không để ô thứ tư nằm riêng một hàng); điện thoại bỏ số lượt cho vừa ô
  const basis = wide ? undefined : '45%';
  const narrow = width < 650;
  const [titleHead, titleTail] = splitTitle('Thống kê lớp');
  const scopeLabel = one ? `Lớp ${labels.get(one.id) ?? one.name}` : 'Các lớp đang phụ trách';
  const span = spanText(from, to);

  // chọn một lớp (từ hàng "Xem" hoặc bảng theo từng lớp): về đầu trang để thấy số liệu của lớp. Nhảy ngay, không cuộn mượt: phần cuối trang đổi chiều cao
  // ngay lúc đó (bảng các lớp → danh sách học sinh) làm trình duyệt dừng cuộn mượt giữa chừng (đo được còn cách đầu trang 30 px)
  const pick = (id: number | null) => {
    setClassId(id);
    setDetail(null);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const closeDetail = () => { setDetail(null); setProfile(null); };
  const list = pupils.data?.students ?? [];
  const pupilsHere = !!one && pupils.data?.class.id === one.id;
  const pdf = one
    ? { fetch: () => api.exportClass(token, one.id, 'pdf', { from, to }), name: `bao-cao-lop-${fileName(one.name)}-${from}-${to}.pdf` }
    : { fetch: () => api.exportClassesOverview(token, 'pdf', { from, to }), name: `bao-cao-cac-lop-phu-trach-${from}-${to}.pdf` };

  return <ScrollView ref={scroll} testID="teacher-dashboard" style={PAGE_SCROLL} contentContainerStyle={{ flexGrow: 1, padding: 10, paddingBottom: 12, gap: rowGap, width: '100%', maxWidth: 1680, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <View style={{ flexShrink: 1, minWidth: 220 }}>
        <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header" style={{ lineHeight: 28 }}>{titleHead} <Txt f="serifItalic" size={22} color={c.logoRed} style={{ lineHeight: 28 }}>{titleTail}</Txt></Txt>
        <Txt size={12} color={c.muc3}>{`Số liệu đến ${dateText(todayVn())} · Giờ Việt Nam · Câu hỏi của học sinh chỉ được đếm`}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, flexShrink: 1, maxWidth: '100%' }}>
        {bar}
        <DownloadButton title="Xuất PDF" fetchBlob={pdf.fetch} filename={pdf.name} disabled={!ready || !rows.length} />
        <Btn title="Làm mới" icon={RefreshCw} tone="giay" size="sm" onPress={refresh} loading={busy} testID="teacher-refresh" />
      </View>
    </View>
    {errors.map((message) => <ErrorNote key={message} message={message} />)}
    <SlowNote loading={!ready && busy} onRetry={refresh} />
    {!ready ? <Spinner label="Đang tải thống kê lớp…" /> : null}
    {ready && !rows.length ? <EmptyState mood="thinking" title="Chưa có lớp để thống kê"
      text="Khi quản trị trường phân công lớp cho thầy cô, trang này sẽ hiện sĩ số, số em vào học, tiến độ Hành trình Đông A, điểm quiz tổng và các em cần chú ý của từng lớp." /> : null}
    {ready && rows.length ? <>
      {/* phạm vi của mọi số liệu bên dưới: mọi lớp đang phụ trách hoặc một lớp */}
      <View testID="teacher-classes" accessibilityRole="tablist" accessibilityLabel="Lớp đang xem" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <Txt size={12} f="semibold" color={c.muc2}>Xem:</Txt>
        <Pill testID="teacher-class-all" label={`Tất cả lớp (${fmt(rows.length)})`} on={classId === null} onPress={() => pick(null)} accessibilityLabel={`Tất cả ${fmt(rows.length)} lớp đang phụ trách`} />
        {rows.map((r) => <Pill key={r.id} testID={`teacher-class-${r.id}`} label={labels.get(r.id) ?? r.name} on={classId === r.id} onPress={() => pick(r.id)}
          accessibilityLabel={`Lớp ${labels.get(r.id) ?? r.name}${r.year_label ? `, năm học ${r.year_label}` : ''}`} />)}
      </View>

      <View testID="teacher-metrics" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rowGap, opacity: stale ? 0.55 : 1 }}>
        {/* số liệu hiện tại, không theo khoảng ngày đã chọn */}
        {one ? <Metric compact basis={basis} label="Lớp đang xem" value={one.name} hint={one.year_label ?? ''} icon={School} color={c.son} background={c.sonNhat} testID="metric-class" />
          : <Metric compact basis={basis} label="Lớp phụ trách" value={d?.classes ?? rows.length} hint="lớp" icon={Users} color={c.son} background={c.sonNhat} testID="metric-classes" />}
        <Metric compact basis={basis} label={one ? 'Sĩ số' : 'Học sinh'} value={now?.students ?? 0} hint="em" icon={GraduationCap} color={c.thuyChu} background={c.thuyNhat} onPress={() => setDetail('students')} testID="metric-students" />
        <Metric compact basis={basis} label="Học hôm nay" value={now?.active_today ?? 0} hint={narrow ? 'em' : `em · ${fmt(now?.activities_today ?? 0)} lượt học`} icon={Activity} color={c.ngocChu} background={c.ngocNhat} onPress={() => setDetail('active_today')} testID="metric-active-today" />
        <Metric compact basis={basis} label="Học 7 ngày qua" value={now?.active_week ?? 0} hint="em" icon={CalendarDays} color={c.vangChu} background={c.vangNhat} onPress={() => setDetail('active_7')} testID="metric-active-7" />
      </View>

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: rowGap, ...(wide ? { flexGrow: 1, flexShrink: 0, flexBasis: 256, maxHeight: 560 } : null) }}>
        <Card flat pad={12} style={{ flex: wide ? 2 : undefined, minWidth: 0, borderRadius: 12, gap: 8 }} testID="teacher-chart">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 32 }}>
            <View style={{ flexShrink: 1 }}><Txt f="bold" size={14} accessibilityRole="header">{chartTitle}</Txt><Txt size={11} color={c.muc3}>{`${one ? `${scopeLabel} · ` : ''}${dateText(from)} – ${dateText(to)}`}</Txt></View>
            <View accessibilityRole="tablist" accessibilityLabel="Loại biểu đồ" style={{ flexDirection: 'row', gap: 6 }}>
              {TEACHER_TABS.map((t) => <Pill key={t.value} testID={`teacher-tab-${t.value}`} label={t.label} on={tab === t.value} onPress={() => setTab(t.value)} accessibilityLabel={`Biểu đồ ${t.label}`} />)}
            </View>
          </View>
          {/* đang tải khoảng ngày hoặc lớp mới: giữ biểu đồ cũ, mờ đi, không nhảy bố cục */}
          <View ref={chartBox} style={[wide ? { flex: 1, minHeight: 0 } : null, { opacity: stale ? 0.55 : 1 }]} onLayout={(event) => setChartArea(event.nativeEvent.layout.height)}>
            {!d ? <Spinner label="Đang tải biểu đồ…" />
              : tab === 'users' ? <TrendChart bars compact chartHeight={chartHeight} id="teacher-users-trend" data={trends.users} unit="em" summary={`Số học sinh vào học mỗi ${weekly ? 'tuần' : 'ngày'}`}
                series={[{ key: 'users', label: `Số học sinh vào học trong ${weekly ? 'tuần' : 'ngày'}`, color: BLUE }]} />
              : tab === 'learning' ? <TrendChart bars compact chartHeight={chartHeight} id="teacher-learning-trend" data={trends.learning} unit="lượt" summary={`Hoạt động học tập theo ${weekly ? 'tuần' : 'ngày'}`}
                series={[{ key: 'lessons', label: 'Bài học', color: BLUE }, { key: 'quizzes', label: 'Quiz', color: PURPLE }, { key: 'battles', label: 'Trận đánh, mini-game', color: GOLD }, { key: 'rooms', label: 'Phòng thi đấu', color: GREEN }]} />
              : <TrendChart bars compact chartHeight={chartHeight} id="teacher-ai-trend" data={trends.ai} unit="câu hỏi" summary={`Số câu hỏi học sinh gửi Trợ lý học tập theo ${weekly ? 'tuần' : 'ngày'}`}
                series={[{ key: 'questions', label: 'Câu hỏi gửi Trợ lý học tập', color: PURPLE }]} />}
          </View>
        </Card>
        <DashboardSummary id="teacher-summary" data={d?.summary ?? null} loading={stale} wide={wide} onDetail={setDetail} noStudents={one ? 'Lớp chưa có học sinh' : 'Các lớp chưa có học sinh'} />
      </View>

      {one ? (
        <Panel title={`Học sinh lớp ${labels.get(one.id) ?? one.name}`} note={`${one.teachers || 'Chưa phân công giáo viên'} · ${span}`} testID="teacher-class-students"
          right={<Btn title="Tất cả lớp" icon={ArrowLeft} tone="giay" size="sm" onPress={() => pick(null)} testID="teacher-class-back" label="Về tất cả lớp" />}>
          {pupils.loading && !pupilsHere ? <Spinner label="Đang tải học sinh của lớp…" /> : null}
          {pupilsHere ? <>
            <Txt size={13} color={c.muc2} testID="teacher-class-students-summary">{classStudentsLine(list)}</Txt>
            <View style={{ opacity: pupils.loading ? 0.55 : 1 }}>
              <ClassStudentsTable list={list} stages={pupils.data?.stages ?? stages} onProfile={setProfile} onMail={setMail} />
            </View>
            <Txt size={11} color={c.muc3}>{CLASS_STUDENTS_NOTE} Bấm tên để xem hồ sơ học tập; chủ đề cần ôn và tiến độ từng chặng có trong báo cáo PDF của lớp (nút Xuất PDF ở đầu trang).</Txt>
          </> : null}
        </Panel>
      ) : (
        <Panel title="Theo từng lớp" note={`${fmt(rows.length)} lớp · ${span}`} testID="teacher-class-table">
          <Txt size={12} color={c.muc2}>Bấm một lớp để xem số liệu và từng học sinh của lớp đó.</Txt>
          <View style={{ opacity: classes.loading ? 0.55 : 1 }}>
            <ClassOverviewTable rows={rows} stages={stages} teacher onOpen={(r) => pick(r.id)} />
          </View>
          <Txt size={11} color={c.muc3}>{CLASS_TABLE_NOTE}</Txt>
        </Panel>
      )}
    </> : null}
    {/* hộp tên học sinh sau một số liệu; bấm một em mở hồ sơ chồng lên hộp */}
    {detail ? <DashboardDetailSheet session={session} kind={detail} period={{ from, to }} onClose={closeDetail} classScope={{ classId, label: scopeLabel }} onPerson={setProfile}>
      {profile !== null ? <StudentProfileSheet session={session} studentId={profile} onClose={() => setProfile(null)} /> : null}
    </DashboardDetailSheet> : null}
    {!detail && profile !== null ? <StudentProfileSheet session={session} studentId={profile} onClose={() => setProfile(null)} /> : null}
    {mail !== null ? <FeedbackSheet session={session} studentId={mail} onClose={() => setMail(null)} /> : null}
  </ScrollView>;
}
