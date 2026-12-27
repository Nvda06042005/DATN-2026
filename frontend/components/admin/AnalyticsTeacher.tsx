/**
 * Thống kê lớp học cho giáo viên và quản trị trường (Sprint 10): bảng điều khiển lớp (HK.GV.066), hồ sơ học tập một học sinh (HK.GV.067, HK.QT.033), báo cáo theo chủ đề (HK.GV.068),
 * học sinh cần hỗ trợ (HK.GV.069), so sánh và xếp hạng lớp / khối / giáo viên (HK.GV.070, HK.QT.008, HK.QT.047), xuất Excel / PDF (HK.GV.071, HK.QT.048) và nhận xét qua email (HK.GV.072).
 * Số liệu do máy chủ tính theo phạm vi của người dùng; học sinh ngoài lớp của giáo viên không bao giờ hiện ra. Danh sách "cần hỗ trợ" chỉ là gợi ý theo quy tắc, giáo viên quyết định.
 * 14/11/2026: "Lớp và học sinh" và "Kết quả" thành dashboard một trang (chỉ số, biểu đồ, đồng hồ, thẻ, bảng) cùng kiểu trang Tổng quan; xuất báo cáo theo bố cục chính thức.
 * 16/11/2026: tiến độ, điểm, tỉ lệ đúng và thời gian học lấy theo Hành trình Đông A (học sinh chỉ còn học ở đó); thêm thẻ Tiến độ từng chặng, Bảng vàng thành tích
 * và cột Hành trình (chặng), Sao, Thẻ trong danh sách học sinh.
 * 27/12/2026: "Lớp và học sinh" / "Thống kê lớp" chỉ còn bảng theo từng lớp (người dùng: "quá chi tiết rồi và cũng không hiểu gì luôn"); chi tiết một lớp nằm trong PDF của lớp.
 */
import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Activity, CircleCheck, GraduationCap, Mail, Route, School, Trophy, UserRound } from 'lucide-react-native';
import * as api from '@/api/analyticsApi';
import { DashboardGauge } from '@/components/admin/DashboardGauge';
import { spanText } from '@/components/admin/DashboardDetail';
import { DashboardMetric as Metric } from '@/components/admin/DashboardMetric';
import { BLUE, GOLD, PURPLE } from '@/components/admin/DashboardPanels';
import { Cell, DataTable, DownloadButton, ErrorNote, StatusChip, useAction, useLoad } from '@/components/admin/kit';
import { BarRow, Panel, ReportActions, ReportShell, SlowNote, usePeriodPicker } from '@/components/admin/ReportKit';
import { grade, Pill, useDashboardRange, type DashRange } from '@/components/admin/SystemDashboard';
import type { Session } from '@/components/auth';
import { ago, fmtPct, StatGrid, StatTile, TopicBars, TypeBars } from '@/components/charts';
import { Bar, Btn, Card, Chip, EmptyState, Field, InfoNote, Sheet, Spinner, ToggleRow, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { fmt } from '@/lib/format';
import type { ClassOverviewRow, ClassStudentRow, ResultClass, ResultGroup } from '@/types/analytics';
import type { YearItem } from '@/types/api';

const fileName = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
/** Đồng hồ nửa vòng: mốc tốt / khá và chữ của ba mức */
const gaugeOf = (id: string, label: string, value: number | null, good: number, ok: number, texts: [string, string, string], hint: string) => (
  <DashboardGauge key={id} id={id} label={label} value={value} level={grade(value, good, ok)} levelText={value == null ? 'Chưa có' : value >= good ? texts[0] : value >= ok ? texts[1] : texts[2]} hint={hint} />
);
const GOODNESS: [string, string, string] = ['Tốt', 'Khá', 'Cần ôn tập'];
const ACTIVITY: [string, string, string] = ['Sôi nổi', 'Khá', 'Cần thúc đẩy'];
/** Trung bình theo sĩ số các lớp có số liệu (tổng hợp toàn trường) */
const weighted = (rows: ResultClass[], pick: (r: ResultClass) => number | null): number | null => {
  const has = rows.filter((r) => pick(r) != null && r.students > 0);
  const total = has.reduce((n, r) => n + r.students, 0);
  return total ? Math.round(has.reduce((n, r) => n + (pick(r) as number) * r.students, 0) / total) : null;
};

// ---------------------------------------------------------------------- kết quả: so sánh và xếp hạng lớp / khối / giáo viên (HK.GV.070, HK.QT.008, HK.QT.047)
const BY_LABEL = { class: 'Theo lớp', grade: 'Theo khối', teacher: 'Theo giáo viên' } as const;
const BY_NOUN = { class: 'Lớp', grade: 'Khối', teacher: 'Giáo viên' } as const;
type By = keyof typeof BY_LABEL;

/** Dashboard "Kết quả" của Thống kê trường: chỉ số toàn trường, biểu đồ so sánh, đồng hồ, nhóm cao nhất / cần quan tâm, bảng xếp hạng và chi tiết từng lớp */
export const ResultsDashboard: React.FC<{ session: Session; years?: YearItem[] | null; schoolName?: string }> = ({ session, years, schoolName }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 1240;
  const { token, expired } = session;
  const [by, setBy] = useState<By>('class');
  const [refresh, setRefresh] = useState(0);
  const pick = usePeriodPicker(years, 'results');
  const p = pick.period;
  const data = useLoad(() => (pick.ready ? api.results(token, by, p) : Promise.resolve(null)), [token, by, p.from, p.to, refresh, pick.ready], expired);
  const r = data.data;
  const groups = r?.groups ?? [];
  const classes = r?.classes ?? [];
  const students = classes.reduce((n, x) => n + x.students, 0), active = classes.reduce((n, x) => n + x.active_students, 0);
  const participation = students ? Math.round((active / students) * 100) : null;
  const avgScore = weighted(classes, (x) => x.avg_percent), avgProgress = weighted(classes, (x) => x.avg_progress), accuracy = weighted(classes, (x) => x.accuracy);
  const scored = groups.filter((g) => g.avg_percent != null);
  const top = scored[0], low = scored.length > 1 ? scored[scored.length - 1] : null;
  const noun = BY_NOUN[by];
  const chartRows = groups.slice(0, wide ? 10 : 8);
  return (
    <ReportShell testID="results-dashboard" title="Kết quả học tập" subtitle={`${schoolName ? `${schoolName} · ` : ''}${pick.label} · Xếp hạng theo điểm trung bình, sau đó theo tiến độ`}
      actions={<ReportActions idPrefix="results" filename={`bao-cao-ket-qua-theo-${fileName(noun)}`} pdf={() => api.exportResults(token, by, 'pdf', p)} onRefresh={() => setRefresh((n) => n + 1)} busy={data.loading} />}
      filters={<View style={{ gap: 8 }}>
        <View accessibilityRole="tablist" accessibilityLabel="Nhóm kết quả" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Txt size={12} f="semibold" color={c.muc2}>So sánh:</Txt>
          {(Object.keys(BY_LABEL) as By[]).map((v) => <Pill key={v} testID={`results-by-${v}`} label={BY_LABEL[v]} on={by === v} onPress={() => setBy(v)} />)}
        </View>
        {pick.bar}
      </View>}>
      <ErrorNote message={data.error} />
      <SlowNote loading={data.loading && !r} onRetry={() => setRefresh((n) => n + 1)} />
      {data.loading && !r ? <Spinner label="Đang tải kết quả học tập…" /> : null}
      {r ? <>
        <View testID="results-metrics" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Metric compact label="Số lớp" value={classes.length} hint="" icon={School} color={c.son} background={c.sonNhat} />
          <Metric compact label="Học sinh" value={students} hint={`${fmt(active)} có học`} icon={GraduationCap} color={c.thuyChu} background={c.thuyNhat} />
          <Metric compact label="Tham gia" value={fmtPct(participation)} hint="học sinh" icon={Activity} color={c.ngocChu} background={c.ngocNhat} />
          <Metric compact label="Điểm trung bình" value={fmtPct(avgScore)} hint="toàn trường" icon={Trophy} color={c.vangChu} background={c.vangNhat} />
          <Metric compact label="Tiến độ hành trình" value={fmtPct(avgProgress)} hint="trung bình" icon={Route} color={c.thongChu} background={c.thongNhat} />
          <Metric compact label="Tỉ lệ đúng" value={fmtPct(accuracy)} hint="câu trả lời" icon={CircleCheck} color={c.son} background={c.sonNhat} />
        </View>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 8 }}>
          <Panel title={`So sánh ${BY_LABEL[by].toLowerCase()}`} note={groups.length > chartRows.length ? `${chartRows.length}/${groups.length} nhóm đầu bảng xếp hạng` : `${groups.length} nhóm`} style={{ flex: wide ? 2.2 : undefined }} testID="results-compare">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {[['Điểm TB', BLUE], ['Tiến độ', PURPLE], ['Tham gia', GOLD]].map(([l, col]) => <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: col }} /><Txt size={11} color={c.muc2}>{l}</Txt></View>)}
            </View>
            {!chartRows.length ? <Txt size={13} color={c.muc3}>Chưa có lớp đang hoạt động để so sánh.</Txt> : chartRows.map((g) => (
              <View key={g.key} style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 12 : 4, alignItems: wide ? 'center' : 'stretch', paddingVertical: 3, borderTopWidth: 1, borderTopColor: c.adminLine }}>
                <View style={{ width: wide ? 170 : undefined, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: g.rank <= 3 ? c.vangNhat : c.adminCanvas }}><Txt f="bold" size={11} color={g.rank <= 3 ? c.vangChu : c.muc2}>{g.rank}</Txt></View>
                  <View style={{ flex: 1, minWidth: 0 }}><Txt f="semibold" size={13} numberOfLines={1}>{g.label}</Txt><Txt size={10} color={c.muc3} numberOfLines={1}>{g.classes} lớp · {g.students} học sinh</Txt></View>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <BarRow label="Điểm TB" value={g.avg_percent} color={BLUE} />
                  <BarRow label="Tiến độ" value={g.avg_progress} color={PURPLE} />
                  <BarRow label="Tham gia" value={g.participation} color={GOLD} />
                </View>
              </View>
            ))}
          </Panel>
          <View style={{ flex: wide ? 1.3 : undefined, gap: 8 }}>
            <Panel title="Chỉ số toàn trường" note="trung bình theo sĩ số" testID="results-gauges">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {gaugeOf('results-gauge-participation', 'Tham gia', participation, 70, 40, ACTIVITY, `${fmt(active)} / ${fmt(students)} học sinh`)}
                {gaugeOf('results-gauge-score', 'Điểm TB', avgScore, 70, 50, GOODNESS, 'các bài làm')}
                {gaugeOf('results-gauge-accuracy', 'Tỉ lệ đúng', accuracy, 75, 55, GOODNESS, 'câu trả lời')}
              </View>
            </Panel>
            <Panel title="Nổi bật" note={pick.label.split(' (')[0]} testID="results-highlights">
              <Highlight tone="good" title={`${noun} có điểm cao nhất`} g={top} />
              <Highlight tone="low" title={`${noun} cần quan tâm`} g={low} />
              <Txt size={11} color={c.muc3}>Hạng chỉ để tham khảo, so sánh cùng khoảng thời gian; nhóm chưa có bài làm xếp cuối.</Txt>
            </Panel>
          </View>
        </View>
        <Panel title={`Bảng xếp hạng ${BY_LABEL[by].toLowerCase()}`} note={`${groups.length} ${noun.toLowerCase()}`} testID="results-table">
          <DataTable<ResultGroup> rows={groups} rowKey={(g) => g.key} empty="Chưa có dữ liệu để so sánh."
            columns={[
              { key: 'rank', label: 'Hạng', width: 64, render: (g) => <Txt f="bold" size={15} color={g.rank <= 3 ? c.vangChu : c.muc}>{g.rank}</Txt> },
              { key: 'label', label: noun, width: 220, grow: 2, render: (g) => <Cell main={g.label} sub={`${g.classes} lớp · ${g.students} học sinh`} /> },
              { key: 'part', label: 'Tham gia', width: 110, render: (g) => <Txt size={14}>{fmtPct(g.participation)}</Txt> },
              { key: 'prog', label: 'Tiến độ TB', width: 110, render: (g) => <Txt size={14}>{fmtPct(g.avg_progress)}</Txt> },
              { key: 'avg', label: 'Điểm TB', width: 160, grow: 1, render: (g) => <View style={{ gap: 4 }}><Txt f="bold" size={14}>{fmtPct(g.avg_percent)}</Txt><Bar value={g.avg_percent ?? 0} max={100} fill={BLUE} height={6} label={`${g.label}: điểm trung bình ${fmtPct(g.avg_percent)}`} /></View> },
              { key: 'acc', label: 'Tỉ lệ đúng', width: 110, render: (g) => <Txt size={14}>{fmtPct(g.accuracy)}</Txt> },
            ]} />
        </Panel>
        {by !== 'class' ? (
          <Panel title="Chi tiết từng lớp" note={`${classes.length} lớp`} testID="results-classes">
            <DataTable<ResultClass> rows={classes} rowKey={(x) => x.class_id} empty="Chưa có lớp."
              columns={[
                { key: 'name', label: 'Lớp', width: 120, render: (x) => <Cell main={x.class_name} sub={x.grade ? `Khối ${x.grade}` : null} /> },
                { key: 'teachers', label: 'Giáo viên phụ trách', width: 220, grow: 2, render: (x) => <Txt size={14} numberOfLines={2}>{x.teachers || 'Chưa phân công'}</Txt> },
                { key: 'students', label: 'Học sinh', width: 90, render: (x) => <Txt size={14}>{x.students}</Txt> },
                { key: 'part', label: 'Tham gia', width: 100, render: (x) => <Txt size={14}>{fmtPct(x.participation)}</Txt> },
                { key: 'prog', label: 'Tiến độ TB', width: 100, render: (x) => <Txt size={14}>{fmtPct(x.avg_progress)}</Txt> },
                { key: 'avg', label: 'Điểm TB', width: 100, render: (x) => <Txt f="bold" size={14}>{fmtPct(x.avg_percent)}</Txt> },
                { key: 'acc', label: 'Tỉ lệ đúng', width: 100, render: (x) => <Txt size={14}>{fmtPct(x.accuracy)}</Txt> },
              ]} />
          </Panel>
        ) : null}
      </> : null}
    </ReportShell>
  );
};

const Highlight: React.FC<{ tone: 'good' | 'low'; title: string; g: ResultGroup | null | undefined }> = ({ tone, title, g }) => {
  const { c } = useTheme();
  const [bg, fg] = tone === 'good' ? [c.mocNhat, c.mocChu] : [c.vangNhat, c.vangChu];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 10, backgroundColor: c.adminCanvas }}>
      <View style={{ width: 34, height: 34, borderRadius: 9, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Trophy size={17} color={fg} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={11} f="semibold" color={c.muc2}>{title}</Txt>
        <Txt f="bold" size={14} numberOfLines={1}>{g ? g.label : 'Chưa đủ số liệu'}</Txt>
      </View>
      {g ? <View style={{ alignItems: 'flex-end' }}><Txt f="displayHeavy" size={20}>{fmtPct(g.avg_percent)}</Txt><Txt size={10} color={c.muc3}>điểm TB</Txt></View> : null}
    </View>
  );
};

// ---------------------------------------------------------------------- gửi nhận xét (HK.GV.072)
const FeedbackSheet: React.FC<{ session: Session; studentId: number; onClose: () => void }> = ({ session, studentId, onClose }) => {
  const { c } = useTheme();
  const { token } = session;
  const draft = useLoad(() => api.feedbackDraft(token, studentId), [token, studentId], session.expired);
  const history = useLoad(() => api.feedbackHistory(token, studentId), [token, studentId], session.expired);
  const { busy, run } = useAction(session.expired);
  const [subject, setSubject] = useState<string | null>(null);
  const [body, setBody] = useState<string | null>(null);
  const [toStudent, setToStudent] = useState(true);
  const d = draft.data;
  const s = subject ?? d?.subject ?? '', b = body ?? d?.body ?? '';
  // thư nhận xét chỉ gửi cho học sinh: "Email phụ huynh" đã bỏ hẳn (13/11/2026)
  const to = toStudent && d?.student.has_email ? ['student' as const] : [];
  const send = async () => {
    const res = await run(() => api.sendFeedback(token, studentId, { subject: s, body: b, to }), 'Đã đưa thư vào hàng đợi gửi');
    if (res) { history.reload(); onClose(); }
  };
  return (
    <Sheet open onClose={onClose} title="Gửi nhận xét học tập" subtitle={d?.student.full_name} wide
      footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Btn title="Đóng" tone="giay" onPress={onClose} /><Btn icon={Mail} title="Gửi nhận xét" tone="son" loading={busy} disabled={!to.length || !d} onPress={send} testID="feedback-send" /></View>}>
      <View style={{ gap: 12 }}>
        <ErrorNote message={draft.error} />
        {draft.loading && !d ? <Spinner label="Đang soạn bản nháp từ số liệu…" /> : null}
        {d ? (
          <>
            <InfoNote><Txt size={13}>Bản nháp được dựng từ số liệu thật của học sinh. Thầy cô đọc và sửa lại trước khi gửi; thư đi qua hàng đợi email của hệ thống, mỗi học sinh nhận tối đa 5 thư trong 24 giờ.</Txt></InfoNote>
            <Field label="Tiêu đề" value={s} onChangeText={setSubject} maxLength={150} nativeID="fb-subject" />
            <Field label="Nội dung nhận xét" value={b} onChangeText={setBody} multiline numberOfLines={10} maxLength={3000} inputStyle={{ minHeight: 200, textAlignVertical: 'top' }} nativeID="fb-body" />
            <ToggleRow icon={UserRound} checked={toStudent && d.student.has_email} onChange={(v) => d.student.has_email && setToStudent(v)} label="Gửi cho học sinh" desc={d.student.has_email ? 'Email trong hồ sơ học sinh' : 'Hồ sơ chưa có email'} />
          </>
        ) : null}
        {history.data?.length ? (
          <View style={{ gap: 4 }}>
            <Txt f="bold" size={13}>Đã gửi gần đây</Txt>
            {history.data.map((h) => <Txt key={h.id} size={13} color={c.muc3}>{new Date(h.created_at).toLocaleDateString('vi-VN')} · {h.recipient === 'parent' ? 'Phụ huynh' : 'Học sinh'} · {h.subject}{h.teacher ? ` · ${h.teacher}` : ''}</Txt>)}
          </View>
        ) : null}
      </View>
    </Sheet>
  );
};

// ---------------------------------------------------------------------- hồ sơ một học sinh (HK.GV.067, HK.QT.033)
export const StudentProfileSheet: React.FC<{ session: Session; studentId: number; onClose: () => void }> = ({ session, studentId, onClose }) => {
  const { c } = useTheme();
  const { token } = session;
  const data = useLoad(() => api.studentProfile(token, studentId), [token, studentId], session.expired);
  const [mail, setMail] = useState(false);
  const p = data.data;
  const st = p?.stats;
  return (
    <Sheet open onClose={onClose} title={p?.student.full_name ?? 'Hồ sơ học sinh'} subtitle={p ? `${p.student.user_code ?? 'Chưa có mã'} · ${p.student.classes.map((x) => x.name).join(', ') || 'Chưa vào lớp'}` : undefined} wide
      footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Btn title="Đóng" tone="giay" onPress={onClose} />{p ? <Btn icon={Mail} title="Gửi nhận xét" tone="son" onPress={() => setMail(true)} testID="profile-mail" /> : null}</View>}>
      <View style={{ gap: 14 }}>
        <ErrorNote message={data.error} />
        {data.loading && !p ? <Spinner /> : null}
        {p && st ? (
          <>
            <StatGrid>
              <StatTile label="Hành trình Đông A" value={`${st.nodes_done}/${st.nodes_total}`} hint={`chặng · ${st.stars} sao · ${st.cards} thẻ`} tone="thuy" />
              <StatTile label="Điểm trung bình" value={fmtPct(st.avg_percent)} hint={`${st.attempts} bài làm`} />
              <StatTile label="Trả lời đúng" value={fmtPct(st.accuracy)} hint={`${st.correct}/${st.answered} câu`} tone={st.accuracy !== null && st.accuracy < 60 ? 'son' : 'ngoc'} />
              <StatTile label="Chuỗi ngày học" value={st.streak} hint={`Cấp ${st.level} · ${st.xp} điểm`} tone="vang" />
              <StatTile label="Thời gian học" value={`${st.study_minutes} phút`} hint={`${st.active_days} ngày · gần nhất ${ago(st.last_active_at)}`} />
            </StatGrid>
            <Card flat pad={12} style={{ gap: 10 }}>
              <Txt f="bold" size={15} accessibilityRole="header">Hành trình Đông A</Txt>
              {p.saga.length ? (() => {
                const done = p.saga.filter((x) => x.completed).length;
                const stars = p.saga.reduce((n, x) => n + x.stars, 0);
                return (
                  <View style={{ gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><Txt f="semibold" size={14} style={{ flex: 1 }}>{done}/{p.saga.length} chặng hoàn thành</Txt><Txt size={13} color={c.muc2}>{stars}/{p.saga.length * 3} sao · {st.cards} thẻ</Txt></View>
                    <Bar value={done} max={p.saga.length} fill={c.thuy} label={`Hành trình Đông A: ${done}/${p.saga.length} chặng`} />
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {p.saga.filter((x) => (x.started && !x.completed) || (x.practice_tries > 0 && x.practice_best < 60)).map((x) => (
                        <StatusChip key={x.id} kind={x.started && !x.completed ? 'info' : 'warn'} text={x.started && !x.completed ? `Đang học: ${x.position}. ${x.title}` : `Luyện tập chưa tốt: ${x.title} (${x.practice_best}%)`} />
                      ))}
                    </View>
                  </View>
                );
              })() : <Txt size={14} color={c.muc2}>Chưa có chặng nào được công bố.</Txt>}
            </Card>
            <Card flat pad={12} style={{ gap: 10 }}>
              <Txt f="bold" size={15} accessibilityRole="header">Theo chủ đề</Txt>
              <TypeBars rows={p.topics.by_type} />
              <Txt f="semibold" size={14}>Cần ôn</Txt>
              <TopicBars rows={p.topics.weak} empty="Chưa có chủ đề nào dưới ngưỡng." />
              <Txt f="semibold" size={14}>Làm tốt</Txt>
              <TopicBars rows={p.topics.strong} empty="Chưa có chủ đề nào đạt mức mạnh." />
            </Card>
            <Card flat pad={12} style={{ gap: 8 }}>
              <Txt f="bold" size={15} accessibilityRole="header">Các bài làm gần đây</Txt>
              {p.attempts.length ? p.attempts.slice(0, 8).map((a) => (
                <View key={a.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Txt size={14} style={{ flex: 1, minWidth: 160 }}>{a.title}</Txt>
                  <Chip text={`${a.percent}%`} bg={a.passed ? c.ngocNhat : c.sonNhat} fg={a.passed ? c.ngocChu : c.sonChu} />
                  <Txt size={12} color={c.muc3}>{a.correct_count} đúng · {a.wrong_count} sai · {new Date(a.finished_at).toLocaleDateString('vi-VN')}</Txt>
                </View>
              )) : <Txt size={14} color={c.muc2}>Chưa có bài làm nào.</Txt>}
            </Card>
            {p.battles.length || p.war.length ? (
              <Card flat pad={12} style={{ gap: 6 }}>
                <Txt f="bold" size={15} accessibilityRole="header">Trận đánh và mini-game</Txt>
                {p.battles.map((b, i) => <Txt key={i} size={14}>{b.title} · {b.percent}% · {b.stars}/3 sao</Txt>)}
                {p.war.map((w, i) => <Txt key={`w${i}`} size={14}>Màn thẻ tướng “{w.title}” · {w.best_stars}/3 sao · thắng {w.clears}/{w.attempts} lượt</Txt>)}
              </Card>
            ) : null}
            <Card flat pad={12} style={{ gap: 6 }}>
              <Txt f="bold" size={15} accessibilityRole="header">Hoạt động gần đây</Txt>
              {p.timeline.length ? p.timeline.slice(0, 12).map((e, i) => <Txt key={i} size={13} color={c.muc2}>{new Date(e.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })} · {e.label}</Txt>) : <Txt size={14} color={c.muc2}>Chưa có hoạt động.</Txt>}
              <Txt size={12} color={c.muc3}>{p.badges.length ? `Huy hiệu: ${p.badges.slice(0, 6).map((b) => b.name).join(', ')}${p.badges.length > 6 ? ` và ${p.badges.length - 6} huy hiệu khác` : ''}` : 'Chưa có huy hiệu'} · {p.cards} thẻ · {p.ai_questions_30d} câu hỏi Trợ lý học tập trong 30 ngày (chỉ đếm, không đọc nội dung)</Txt>
            </Card>
          </>
        ) : null}
        {mail ? <FeedbackSheet session={session} studentId={studentId} onClose={() => setMail(false)} /> : null}
      </View>
    </Sheet>
  );
};

// ---------------------------------------------------------------------- bảng theo từng lớp (HK.GV.066–072, HK.QT.033; 27/12/2026)
/** Số có một chữ số thập phân, dấu phẩy như điểm ở trường: 6.8 → "6,8", 3 → "3,0" */
const dec = (n: number) => n.toFixed(1).replace('.', ',');
/** Mức của điểm quiz tổng theo mốc 8,0 / 6,5 / 5,0 (như máy chủ, QUIZ_LEVELS: Điều 9 Thông tư 22/2021/TT-BGDĐT) */
const levelOf = (score: number) => (score >= 8 ? 'Tốt' : score >= 6.5 ? 'Khá' : score >= 5 ? 'Đạt' : 'Chưa đạt');
/** Dưới mốc này là "dưới 5 điểm" ở mục Cần chú ý */
const LOW_SCORE = 5;
/** "Thông tư 22" không bị ngắt giữa chừng khi chú thích xuống dòng */
const TT22 = 'Thông\u00a0tư\u00a022';

/** Cột "Cần chú ý" của một lớp: số em chưa học, số em dưới 5 điểm; không ai thì ghi rõ */
function ClassAttention({ r }: { r: ClassOverviewRow }) {
  if (!r.students) return <StatusChip kind="muted" text="Chưa có học sinh" />;
  if (!r.idle && !r.low_score) return <StatusChip kind="on" text="Không ai cần nhắc" />;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
    {r.idle ? <StatusChip kind="warn" text={`${fmt(r.idle)} em chưa học`} /> : null}
    {r.low_score ? <StatusChip kind="off" text={`${fmt(r.low_score)} em dưới 5 điểm`} /> : null}
  </View>;
}

/**
 * "Lớp và học sinh" (Thống kê trường) và "Thống kê lớp" (giáo viên), làm lại 27/12/2026. Người dùng: "cần làm tổng quan thui này quá chi tiết rồi và cũng không hiểu gì luôn"
 * (trang một lớp có sáu đồng hồ và tám thẻ); chọn "Bảng theo từng lớp", giáo viên "Gọn như quản trị trường".
 * Một bảng mọi lớp đang hoạt động trong khoảng ngày đã chọn: sĩ số, số em đang học, tiến độ Hành trình Đông A, điểm quiz tổng, cần chú ý (cùng cách tính với khung
 * "Chỉ số tổng quan"). Bấm một lớp để xem học sinh của lớp; bấm tên để xem hồ sơ, gửi nhận xét. Chủ đề cần ôn, tiến độ từng chặng vẫn có trong báo cáo PDF của lớp.
 * Giáo viên chỉ thấy lớp mình phụ trách (máy chủ lọc). `years`: năm học của trường để chọn nhanh Học kỳ 1, Học kỳ 2, Cả năm học (quản trị trường).
 */
export const ClassOverview: React.FC<{ session: Session; years?: YearItem[] | null; title?: string; schoolName?: string }> = ({ session, years, title = 'Lớp và học sinh', schoolName }) => {
  const { c } = useTheme();
  const { token, expired, user } = session;
  const teacher = user.role === 'teacher';
  const [refresh, setRefresh] = useState(0);
  const [open, setOpen] = useState<ClassOverviewRow | null>(null);
  const { range, bar } = useDashboardRange('class', years, !teacher);
  const { from, to } = range;
  const data = useLoad(() => api.classesOverview(token, { from, to }), [token, from, to, refresh], expired);
  const d = data.data;
  const rows = d?.classes ?? [];
  const stages = d?.stages ?? 0;
  // tên trường chỉ ghi thêm khi danh sách có lớp của nhiều trường
  const multiSchool = new Set(rows.map((r) => r.school_name)).size > 1;
  const reload = () => setRefresh((n) => n + 1);
  const span = spanText(from, to);
  return (
    <ReportShell testID="class-dashboard" title={title} subtitle={`${schoolName ? `${schoolName} · ` : ''}${span} · Giờ Việt Nam`}
      actions={<ReportActions idPrefix="class-report" filename={`${teacher ? 'bao-cao-cac-lop-phu-trach' : 'bao-cao-lop-va-hoc-sinh'}-${from}-${to}`} onRefresh={reload} busy={data.loading}
        pdf={() => api.exportClassesOverview(token, 'pdf', { from, to })} pdfReady={!!d && rows.length > 0} />}
      filters={bar}>
      <ErrorNote message={data.error} />
      <SlowNote loading={data.loading && !d} onRetry={reload} />
      {data.loading && !d ? <Spinner label="Đang tải các lớp…" /> : null}
      {d && !rows.length ? <EmptyState mood="thinking" title="Chưa có lớp để thống kê"
        text={teacher ? 'Khi quản trị trường phân công lớp cho thầy cô, bảng các lớp sẽ hiện ở đây: sĩ số, số em đang học, tiến độ Hành trình Đông A, điểm quiz tổng và các em cần chú ý.'
          : 'Khi trường có lớp đang hoạt động, bảng các lớp sẽ hiện ở đây.'} /> : null}
      {rows.length ? (
        <Panel title="Theo từng lớp" note={`${fmt(rows.length)} lớp · ${span}`} testID="class-overview">
          <Txt size={12} color={c.muc2}>Bấm một lớp để xem từng học sinh: tiến độ, điểm quiz tổng, lần học gần nhất.</Txt>
          <View style={{ opacity: data.loading ? 0.55 : 1 }}>
            <DataTable<ClassOverviewRow> rows={rows} rowKey={(r) => r.id} empty="Chưa có lớp." onRowPress={(r) => setOpen(r)} actionsWidth={96}
              actions={(r) => <Btn title="Xem" tone="giay" size="sm" onPress={() => setOpen(r)} testID={`class-open-${r.id}`} label={`Xem học sinh lớp ${r.name}`} />}
              columns={[
                { key: 'name', label: 'Lớp', width: 190, grow: 2, render: (r) => <Cell main={multiSchool ? `${r.name} – ${r.school_name}` : r.name}
                  sub={teacher ? (r.year_label ? `Năm học ${r.year_label}` : null) : r.teachers || 'Chưa phân công giáo viên'} /> },
                { key: 'students', label: 'Sĩ số', width: 70, render: (r) => <Txt size={14}>{fmt(r.students)}</Txt> },
                { key: 'learners', label: 'Đang học', width: 96, render: (r) => <Txt size={14}>{fmt(r.learners)}/{fmt(r.students)}</Txt> },
                { key: 'progress', label: 'Tiến độ Hành trình', width: 170, grow: 1, render: (r) => <View style={{ gap: 4 }}>
                  <Txt size={13}>{r.progress == null ? 'Chưa có học sinh' : `${dec(r.progress)} / ${stages} chặng`}</Txt>
                  <Bar value={r.progress ?? 0} max={Math.max(1, stages)} fill={c.thuy} height={6} label={`Lớp ${r.name}: trung bình ${dec(r.progress ?? 0)} trên ${stages} chặng`} />
                </View> },
                { key: 'quiz', label: 'Điểm quiz tổng', width: 140, render: (r) => (r.quiz_avg == null ? <Txt size={13} color={c.muc3}>Chưa có bài</Txt>
                  : <Cell main={`${dec(r.quiz_avg)} · ${levelOf(r.quiz_avg)}`} sub={`${fmt(r.quiz_students)} em đã làm`} />) },
                { key: 'attention', label: 'Cần chú ý', width: 200, grow: 1, render: (r) => <ClassAttention r={r} /> },
              ]} />
          </View>
          <Txt size={11} color={c.muc3}>Đang học: số em có hoạt động học trong khoảng ngày đã chọn. Tiến độ: số chặng Hành trình Đông A trung bình mỗi em đã hoàn thành, tính tới hết
            ngày cuối. Điểm quiz tổng thang 10 của các em có làm; mức Tốt / Khá / Đạt theo mốc 8,0 / 6,5 / 5,0 của {TT22}.</Txt>
        </Panel>
      ) : null}
      {open ? <ClassStudentsSheet session={session} row={open} range={range} onClose={() => setOpen(null)} /> : null}
    </ReportShell>
  );
};

/** Ghi chú của một học sinh trong lớp: chưa học trong khoảng, dưới 5 điểm quiz tổng */
function StudentNotes({ s }: { s: ClassStudentRow }) {
  const { c } = useTheme();
  const low = s.quiz_score != null && s.quiz_score < LOW_SCORE;
  if (s.learned && !low) return <Txt size={13} color={c.muc3}>–</Txt>;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
    {!s.learned ? <StatusChip kind="warn" text="Chưa học" /> : null}
    {low ? <StatusChip kind="off" text="Dưới 5 điểm" /> : null}
  </View>;
}

/**
 * Học sinh của một lớp trong khoảng ngày đang xem (27/12/2026): tiến độ Hành trình, điểm quiz tổng, lần học gần nhất, ghi chú Chưa học / Dưới 5 điểm.
 * Bấm tên mở hồ sơ học sinh, nút Gửi nhận xét như trước; báo cáo PDF của lớp (chủ đề cần ôn, tiến độ từng chặng, học sinh cần hỗ trợ) tải ở chân hộp.
 */
const ClassStudentsSheet: React.FC<{ session: Session; row: ClassOverviewRow; range: DashRange; onClose: () => void }> = ({ session, row, range, onClose }) => {
  const { c } = useTheme();
  const { token, expired } = session;
  const { from, to } = range;
  const data = useLoad(() => api.classStudents(token, row.id, { from, to }), [token, row.id, from, to], expired);
  const [profile, setProfile] = useState<number | null>(null);
  const [mail, setMail] = useState<number | null>(null);
  const d = data.data;
  const list = d?.students ?? [];
  const stages = d?.stages ?? 0;
  const idle = list.filter((s) => !s.learned).length;
  const low = list.filter((s) => s.quiz_score != null && s.quiz_score < LOW_SCORE).length;
  const teachers = d ? d.class.teachers : row.teachers;
  const summary = `${fmt(list.length)} học sinh · ${fmt(list.length - idle)} em có học trong khoảng này${idle ? ` · ${fmt(idle)} em chưa học` : ''}${low ? ` · ${fmt(low)} em điểm quiz tổng dưới 5` : ''}`;
  return (
    <Sheet open onClose={onClose} wide title={`Lớp ${row.name}`} subtitle={`${teachers || 'Chưa phân công giáo viên'} · ${spanText(from, to)}`}
      footer={<View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
        <DownloadButton title="Tải báo cáo PDF của lớp" fetchBlob={() => api.exportClass(token, row.id, 'pdf', { from, to })} filename={`bao-cao-lop-${fileName(row.name)}-${from}-${to}.pdf`} />
        <Btn title="Đóng" tone="giay" onPress={onClose} />
      </View>}>
      <View style={{ gap: 10 }} testID="class-students">
        <ErrorNote message={data.error} />
        {data.loading && !d ? <Spinner label="Đang tải học sinh của lớp…" /> : null}
        {d ? <>
          <Txt size={13} color={c.muc2} testID="class-students-summary">{summary}</Txt>
          <DataTable<ClassStudentRow> rows={list} rowKey={(s) => s.id} empty="Lớp chưa có học sinh." onRowPress={(s) => setProfile(s.id)} actionsWidth={150}
            actions={(s) => <Btn icon={Mail} title="Gửi nhận xét" tone="giay" size="sm" onPress={() => setMail(s.id)} label={`Gửi nhận xét cho ${s.full_name}`} testID={`class-student-mail-${s.id}`} />}
            columns={[
              { key: 'name', label: 'Học sinh', width: 210, grow: 2, render: (s) => <Cell main={s.full_name} sub={s.user_code} /> },
              { key: 'progress', label: 'Tiến độ Hành trình', width: 160, grow: 1, render: (s) => <View style={{ gap: 4 }}>
                <Txt size={13}>{s.stages_done}/{stages} chặng</Txt>
                <Bar value={s.stages_done} max={Math.max(1, stages)} fill={c.thuy} height={6} label={`${s.full_name}: ${s.stages_done} trên ${stages} chặng`} />
              </View> },
              { key: 'quiz', label: 'Điểm quiz tổng', width: 130, render: (s) => (s.quiz_score == null ? <Txt size={13} color={c.muc3}>Chưa làm</Txt>
                : <Cell main={`${dec(s.quiz_score)} · ${levelOf(s.quiz_score)}`} sub={`${fmt(s.quizzes)} bài quiz tổng`} />) },
              { key: 'last', label: 'Học gần nhất', width: 120, render: (s) => <Txt size={13} color={s.last_activity ? undefined : c.sonChu}>{ago(s.last_activity)}</Txt> },
              { key: 'note', label: 'Ghi chú', width: 140, render: (s) => <StudentNotes s={s} /> },
            ]} />
          <Txt size={11} color={c.muc3}>Chưa học: không có hoạt động học nào trong khoảng ngày đã chọn. Điểm quiz tổng thang 10: trung bình điểm cao nhất của từng bài quiz tổng em làm
            trong khoảng. Bấm tên để xem hồ sơ học tập; chủ đề cần ôn và tiến độ từng chặng có trong báo cáo PDF của lớp.</Txt>
        </> : null}
      </View>
      {profile !== null ? <StudentProfileSheet session={session} studentId={profile} onClose={() => setProfile(null)} /> : null}
      {mail !== null ? <FeedbackSheet session={session} studentId={mail} onClose={() => setMail(null)} /> : null}
    </Sheet>
  );
};

/** Trang "Thống kê lớp" của giáo viên: cùng bảng theo từng lớp với tab "Lớp và học sinh" của quản trị trường, chỉ các lớp thầy cô phụ trách */
export const TeacherAnalytics: React.FC<{ session: Session }> = ({ session }) => <ClassOverview session={session} title="Thống kê lớp" />;
