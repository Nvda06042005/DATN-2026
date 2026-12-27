/**
 * Thống kê lớp học cho giáo viên và quản trị trường (Sprint 10): bảng điều khiển lớp (HK.GV.066), hồ sơ học tập một học sinh (HK.GV.067, HK.QT.033), báo cáo theo chủ đề (HK.GV.068),
 * học sinh cần hỗ trợ (HK.GV.069), so sánh và xếp hạng lớp / khối / giáo viên (HK.GV.070, HK.QT.008, HK.QT.047), xuất Excel / PDF (HK.GV.071, HK.QT.048) và nhận xét qua email (HK.GV.072).
 * Số liệu do máy chủ tính theo phạm vi của người dùng; học sinh ngoài lớp của giáo viên không bao giờ hiện ra. Danh sách "cần hỗ trợ" chỉ là gợi ý theo quy tắc, giáo viên quyết định.
 * 14/11/2026: "Lớp và học sinh" và "Kết quả" thành dashboard một trang (chỉ số, biểu đồ, đồng hồ, thẻ, bảng) cùng kiểu trang Tổng quan; xuất báo cáo theo bố cục chính thức.
 * 16/11/2026: tiến độ, điểm, tỉ lệ đúng và thời gian học lấy theo Hành trình Đông A (học sinh chỉ còn học ở đó); thêm thẻ Tiến độ từng chặng, Bảng vàng thành tích
 * và cột Hành trình (chặng), Sao, Thẻ trong danh sách học sinh.
 * 27/12/2026: "Lớp và học sinh" / "Thống kê lớp" chỉ còn bảng theo từng lớp (người dùng: "quá chi tiết rồi và cũng không hiểu gì luôn"); chi tiết một lớp nằm trong PDF của lớp.
 * 27/12/2026 (lần 5, người dùng: "làm lại tab kết quả đi"): "Kết quả" bỏ ba đồng hồ, điểm phần trăm và thẻ Nổi bật; thay bằng ba câu hỏi với bảng và câu chữ dễ hiểu.
 * 27/12/2026 (lần 10): "Thống kê lớp" của giáo viên thành trang tổng quan riêng (TeacherDashboard.tsx); bảng các lớp và bảng học sinh của lớp dùng chung từ đây.
 */
import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Mail, Trash2, UserRound } from 'lucide-react-native';
import * as api from '@/api/analyticsApi';
import { spanText } from '@/components/admin/DashboardDetail';
import { BLUE } from '@/components/admin/DashboardPanels';
import { Cell, DataTable, DownloadButton, ErrorNote, StatusChip, useAction, useLoad } from '@/components/admin/kit';
import { BarRow, Panel, ReportActions, ReportShell, SlowNote } from '@/components/admin/ReportKit';
import { Pill, useDashboardRange, type DashRange } from '@/components/admin/SystemDashboard';
import type { Session } from '@/components/auth';
import { ago, fmtPct, StatGrid, StatTile, TopicBars, TypeBars } from '@/components/charts';
import { Bar, Btn, Card, Chip, EmptyState, Field, InfoNote, Sheet, Spinner, ToggleRow, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { fmt } from '@/lib/format';
import type { ClassOverviewRow, ClassStudentRow, ResultLevels, ResultRow, ResultsOverview } from '@/types/analytics';
import type { YearItem } from '@/types/api';

export const fileName = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();

// ---------------------------------------------------------------------- số và mức điểm dùng chung (Kết quả, bảng theo từng lớp)
/** Số có một chữ số thập phân, dấu phẩy như điểm ở trường: 6.8 → "6,8", 3 → "3,0" */
export const dec = (n: number) => n.toFixed(1).replace('.', ',');
/** Mức của điểm quiz tổng theo mốc 8,0 / 6,5 / 5,0 (như máy chủ, QUIZ_LEVELS: Điều 9 Thông tư 22/2021/TT-BGDĐT) */
export const levelOf = (score: number) => (score >= 8 ? 'Tốt' : score >= 6.5 ? 'Khá' : score >= 5 ? 'Đạt' : 'Chưa đạt');
/** Dưới mốc này là "dưới 5 điểm" ở mục Cần chú ý */
export const LOW_SCORE = 5;
/** "Thông tư 22" không bị ngắt giữa chừng khi chú thích xuống dòng */
const TT22 = 'Thông\u00a0tư\u00a022';
/** Số em ở từng mức: "Tốt 1 · Khá 0 · Đạt 0 · Chưa đạt 1" */
const levelsText = (l: ResultLevels) => `Tốt ${fmt(l.tot)} · Khá ${fmt(l.kha)} · Đạt ${fmt(l.dat)} · Chưa đạt ${fmt(l.chua_dat)}`;

// ---------------------------------------------------------------------- kết quả học tập (HK.QT.008, HK.QT.047; làm lại 27/12/2026)
type By = ResultsOverview['by'];
const BY_OPTIONS: Array<{ value: By; label: string }> = [{ value: 'class', label: 'Từng lớp' }, { value: 'grade', label: 'Theo khối' }, { value: 'teacher', label: 'Theo giáo viên' }];
/** Chữ của phần 1 theo cách so sánh: tên cột, tên file báo cáo, câu khi chưa nhóm nào có điểm, câu về nhóm chưa có điểm, tên nhóm trong câu */
const BY_TEXT: Record<By, { noun: string; file: string; none: string; unscored: (n: string) => string; name: (g: ResultRow) => string }> = {
  class: { noun: 'Lớp', file: 'lop', none: 'Chưa lớp nào có điểm quiz tổng trong khoảng này.', unscored: (n) => `${n} lớp chưa có em nào làm quiz tổng nên chưa xếp hạng.`, name: (g) => `lớp ${g.label}` },
  grade: { noun: 'Khối', file: 'khoi', none: 'Chưa khối nào có điểm quiz tổng trong khoảng này.', unscored: (n) => `${n} khối chưa có em nào làm quiz tổng nên chưa xếp hạng.`, name: (g) => g.label },
  teacher: { noun: 'Giáo viên', file: 'giao-vien', none: 'Chưa lớp của thầy cô nào có điểm quiz tổng trong khoảng này.',
    unscored: (n) => `Lớp của ${n} thầy cô chưa có em nào làm quiz tổng nên chưa xếp hạng.`, name: (g) => `các lớp của ${g.label}` },
};
/** Dòng phụ của một nhóm: giáo viên phụ trách (theo lớp), các lớp của khối / của giáo viên */
const subOf = (by: By, g: ResultRow) => (by === 'class' ? g.sub || 'Chưa phân công giáo viên' : by === 'grade' ? `${fmt(g.classes)} lớp: ${g.sub ?? ''}` : `Phụ trách ${g.sub ?? ''}`);

/**
 * "Kết quả học tập" của Thống kê trường, làm lại 27/12/2026 (người dùng: "làm lại tab kết quả đi"; trước đây là sáu chỉ số phần trăm, biểu đồ ba thanh, ba đồng hồ
 * có nhãn mức tự đặt, thẻ Nổi bật, hai bảng). Trong khoảng ngày chọn trên lịch hoặc theo học kỳ / năm học của trường, cùng cách tính với khung "Chỉ số tổng quan"
 * và bảng "Lớp và học sinh":
 * 1. Lớp nào học tốt, lớp nào cần giúp? – toàn trường trong một câu, cao nhất / thấp nhất, bảng từng lớp (hoặc gộp theo khối, theo giáo viên) có hạng theo điểm quiz tổng.
 * 2. Chặng nào học sinh còn yếu? – điểm quiz tổng từng chặng, thấp trước.
 * 3. Câu nào học sinh hay trả lời sai? – câu của quiz tổng có từ 5 lượt trả lời, tỉ lệ đúng thấp trước.
 * Một lượt tải (/api/analytics/results); xuất PDF cùng khoảng ngày và cách so sánh.
 */
export const ResultsDashboard: React.FC<{ session: Session; years?: YearItem[] | null; schoolName?: string }> = ({ session, years, schoolName }) => {
  const { width } = useWindowDimensions();
  const wide = width >= 1240;
  const { token, expired } = session;
  const [by, setBy] = useState<By>('class');
  const [refresh, setRefresh] = useState(0);
  const { range, bar } = useDashboardRange('results', years, true);
  const { from, to } = range;
  const data = useLoad(() => api.results(token, by, { from, to }), [token, by, from, to, refresh], expired);
  const d = data.data;
  const reload = () => setRefresh((n) => n + 1);
  const span = spanText(from, to);
  return (
    <ReportShell testID="results-dashboard" title="Kết quả học tập" subtitle={`${schoolName ? `${schoolName} · ` : ''}${span} · Giờ Việt Nam`}
      actions={<ReportActions idPrefix="results" filename={`bao-cao-ket-qua-theo-${BY_TEXT[by].file}-${from}-${to}`} pdf={() => api.exportResults(token, by, 'pdf', { from, to })} pdfReady={!!d}
        onRefresh={reload} busy={data.loading} />}
      filters={bar}>
      <ErrorNote message={data.error} />
      <SlowNote loading={data.loading && !d} onRetry={reload} />
      {data.loading && !d ? <Spinner label="Đang tải kết quả học tập…" /> : null}
      {d ? <View style={{ gap: 8, opacity: data.loading ? 0.55 : 1 }}>
        <ResultGroups d={d} by={by} onBy={setBy} />
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'flex-start' : 'stretch', gap: 8 }}>
          <ResultStages d={d} style={wide ? { flex: 1 } : undefined} />
          <ResultItems d={d} style={wide ? { flex: 1 } : undefined} />
        </View>
      </View> : null}
    </ReportShell>
  );
};

/** Phần 1: toàn trường, cao nhất / thấp nhất, bảng xếp hạng. Bảng theo cách so sánh của số liệu đang có (đang tải cách khác thì vẫn đúng tên cột) */
function ResultGroups({ d, by, onBy }: { d: ResultsOverview; by: By; onBy: (b: By) => void }) {
  const { c } = useTheme();
  const t = BY_TEXT[d.by];
  const s = d.school;
  const scored = d.groups.filter((g) => g.quiz_avg != null);
  const unscored = d.groups.length - scored.length;
  const top = scored[0], low = scored[scored.length - 1];
  const verdict = !d.groups.length ? '' : !top ? t.none
    : scored.length === 1 ? `Mới có ${t.name(top)} có điểm quiz tổng: ${dec(top.quiz_avg ?? 0)} điểm.`
    : `Cao nhất: ${t.name(top)} (${dec(top.quiz_avg ?? 0)} điểm). Thấp nhất: ${t.name(low)} (${dec(low.quiz_avg ?? 0)} điểm).`;
  return (
    <Panel title="1. Lớp nào học tốt, lớp nào cần giúp?" testID="results-groups" right={
      <View accessibilityRole="tablist" accessibilityLabel="So sánh" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
        <Txt size={12} f="semibold" color={c.muc2}>So sánh:</Txt>
        {BY_OPTIONS.map((o) => <Pill key={o.value} testID={`results-by-${o.value}`} label={o.label} on={by === o.value} onPress={() => onBy(o.value)} />)}
      </View>}>
      <View testID="results-school" style={{ gap: 4, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.adminCanvas }}>
        <Txt size={13}><Txt f="bold" size={13}>Toàn trường: </Txt>{fmt(s.learners)}/{fmt(s.students)} học sinh có học, trung bình mỗi em xong {s.progress == null ? '0,0' : dec(s.progress)}/{fmt(d.stages)} chặng
          {s.quiz_avg == null ? ', chưa có điểm quiz tổng.' : `, điểm quiz tổng trung bình ${dec(s.quiz_avg)} (${levelOf(s.quiz_avg)}) của ${fmt(s.quiz_students)} em có làm.`}</Txt>
        {s.quiz_students ? <Txt size={12} color={c.muc2}>Số em theo mức: {levelsText(s.levels)}.</Txt> : null}
        {verdict ? <Txt testID="results-verdict" size={13} f="semibold">{verdict}{unscored && top ? ` ${t.unscored(fmt(unscored))}` : ''}</Txt> : null}
      </View>
      <DataTable<ResultRow> rows={d.groups} rowKey={(g) => g.key} empty="Chưa có lớp đang hoạt động để so sánh."
        columns={[
          { key: 'rank', label: 'Hạng', width: 64, render: (g) => (g.rank == null ? <Txt size={14} color={c.muc3}>–</Txt> : <Txt f="bold" size={15} color={g.rank <= 3 ? c.vangChu : c.muc}>{g.rank}</Txt>) },
          { key: 'label', label: t.noun, width: 200, grow: 2, render: (g) => <Cell main={g.label} sub={subOf(d.by, g)} /> },
          { key: 'learners', label: 'Đang học', width: 96, render: (g) => <Txt size={14}>{fmt(g.learners)}/{fmt(g.students)}</Txt> },
          { key: 'progress', label: 'Tiến độ Hành trình', width: 170, grow: 1, render: (g) => <View style={{ gap: 4 }}>
            <Txt size={13}>{g.progress == null ? 'Chưa có học sinh' : `${dec(g.progress)} / ${d.stages} chặng`}</Txt>
            <Bar value={g.progress ?? 0} max={Math.max(1, d.stages)} fill={c.thuy} height={6} label={`${g.label}: trung bình ${dec(g.progress ?? 0)} trên ${d.stages} chặng`} />
          </View> },
          { key: 'quiz', label: 'Điểm quiz tổng', width: 150, render: (g) => (g.quiz_avg == null ? <Txt size={13} color={c.muc3}>Chưa có bài</Txt>
            : <Cell main={`${dec(g.quiz_avg)} · ${levelOf(g.quiz_avg)}`} sub={`${fmt(g.quiz_students)} em đã làm`} />) },
          { key: 'levels', label: 'Số em theo mức', width: 200, grow: 1, render: (g) => (g.quiz_students ? <Txt size={12} color={c.muc2}>{levelsText(g.levels)}</Txt> : <Txt size={13} color={c.muc3}>–</Txt>) },
        ]} />
      <Txt size={11} color={c.muc3}>Đang học: số em có hoạt động học trong khoảng ngày đã chọn. Tiến độ: số chặng Hành trình Đông A trung bình mỗi em đã hoàn thành, tính tới hết
        ngày cuối. Điểm quiz tổng thang 10, mỗi chặng lấy lượt cao nhất của em. Hạng theo điểm quiz tổng, bằng điểm thì theo tiến độ, chỉ để tham khảo; mức Tốt / Khá / Đạt
        theo mốc 8,0 / 6,5 / 5,0 của {TT22}.</Txt>
    </Panel>
  );
}

/** Phần 2: điểm quiz tổng từng chặng có bài làm, chặng điểm thấp trước */
function ResultStages({ d, style }: { d: ResultsOverview; style?: object }) {
  const { c } = useTheme();
  const done = d.by_stage.filter((x) => x.quiz_avg != null).sort((a, b) => (a.quiz_avg ?? 0) - (b.quiz_avg ?? 0) || a.position - b.position);
  const empty = d.by_stage.length - done.length;
  return (
    <Panel title="2. Chặng nào học sinh còn yếu?" note="điểm quiz tổng từng chặng" style={style} testID="results-stages">
      {!done.length ? <Txt size={13} color={c.muc2}>Chưa có em nào làm quiz tổng trong khoảng này.</Txt> : <>
        <Txt testID="results-stages-lowest" size={13} f="semibold">{done.length === 1 ? `Mới có một chặng có bài làm: ${done[0].title} (${dec(done[0].quiz_avg ?? 0)} điểm).`
          : `Điểm thấp nhất: ${done.slice(0, 3).map((x) => `${x.title} (${dec(x.quiz_avg ?? 0)})`).join(', ')}.`}</Txt>
        {done.map((x) => <BarRow key={x.id} testID={`results-stage-${x.id}`} label={x.title} sub={`${x.part ? `Phần ${x.part} · ` : ''}${fmt(x.quiz_students)} em làm`}
          value={x.quiz_avg} max={10} format={(v) => `${dec(v)}/10`} color={BLUE} />)}
      </>}
      <Txt size={11} color={c.muc3}>{empty ? `${fmt(empty)} chặng chưa có em nào làm quiz tổng trong khoảng này. ` : ''}Điểm một chặng: trung bình lượt cao nhất của các em làm quiz
        tổng chặng đó (quiz tổng cho 3 lượt), thang 10.</Txt>
    </Panel>
  );
}

/** Phần 3: câu của quiz tổng học sinh hay trả lời sai (tối đa 5 câu, tỉ lệ đúng thấp trước) */
function ResultItems({ d, style }: { d: ResultsOverview; style?: object }) {
  const { c } = useTheme();
  return (
    <Panel title="3. Câu nào học sinh hay trả lời sai?" note={`câu có từ ${d.min_answers} lượt trả lời`} style={style} testID="results-items">
      {!d.hard_items.length ? <Txt size={13} color={c.muc2}>Chưa có câu nào đủ {d.min_answers} lượt trả lời trong khoảng này.</Txt> : d.hard_items.map((h, i) => (
        <View key={h.id} testID={`results-item-${h.id}`} accessible accessibilityLabel={`${h.prompt}. ${h.stage_title}. Trả lời đúng ${h.correct} trên ${h.answers} lượt, ${h.percent}%`}
          style={{ gap: 3, paddingTop: i ? 8 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: c.adminLine }}>
          <Txt size={13} numberOfLines={3}>{h.prompt}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 8 }}>
            <Txt size={11} color={c.muc3} numberOfLines={1} style={{ flexShrink: 1 }}>{h.stage_title}</Txt>
            <Txt size={12} f="bold">Đúng {fmt(h.correct)}/{fmt(h.answers)} lượt ({h.percent}%)</Txt>
          </View>
        </View>
      ))}
      <Txt size={11} color={c.muc3}>Câu của quiz tổng (bước 2 của chặng) có từ {d.min_answers} lượt trả lời trong khoảng này, tỉ lệ trả lời đúng thấp nhất trước, tối đa 5 câu.</Txt>
    </Panel>
  );
}

// ---------------------------------------------------------------------- gửi nhận xét (HK.GV.072)
export const FeedbackSheet: React.FC<{ session: Session; studentId: number; onClose: () => void }> = ({ session, studentId, onClose }) => {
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
 * Bảng theo từng lớp (dùng chung: "Lớp và học sinh" của quản trị trường, trang tổng quan "Thống kê lớp" của giáo viên): sĩ số, số em đang học, tiến độ Hành trình Đông A,
 * điểm quiz tổng, cần chú ý. Bấm một dòng hoặc nút Xem để mở lớp. Giáo viên thấy năm học dưới tên lớp, quản trị trường thấy giáo viên phụ trách.
 */
export function ClassOverviewTable({ rows, stages, teacher, onOpen }: { rows: ClassOverviewRow[]; stages: number; teacher: boolean; onOpen: (r: ClassOverviewRow) => void }) {
  const { c } = useTheme();
  // tên trường chỉ ghi thêm khi danh sách có lớp của nhiều trường
  const multiSchool = new Set(rows.map((r) => r.school_name)).size > 1;
  return <DataTable<ClassOverviewRow> rows={rows} rowKey={(r) => r.id} empty="Chưa có lớp." onRowPress={onOpen} actionsWidth={96}
    actions={(r) => <Btn title="Xem" tone="giay" size="sm" onPress={() => onOpen(r)} testID={`class-open-${r.id}`} label={`Xem học sinh lớp ${r.name}`} />}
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
    ]} />;
}

/** Chú thích cách tính dưới bảng theo từng lớp */
export const CLASS_TABLE_NOTE = 'Đang học: số em có hoạt động học trong khoảng ngày đã chọn. Tiến độ: số chặng Hành trình Đông A trung bình mỗi em đã hoàn thành, tính tới hết '
  + `ngày cuối. Điểm quiz tổng thang 10 của các em có làm; mức Tốt / Khá / Đạt theo mốc 8,0 / 6,5 / 5,0 của ${TT22}.`;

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
            <ClassOverviewTable rows={rows} stages={stages} teacher={teacher} onOpen={setOpen} />
          </View>
          <Txt size={11} color={c.muc3}>{CLASS_TABLE_NOTE}</Txt>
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

/** Một dòng tóm tắt học sinh của lớp: số em, số em có học, chưa học, điểm quiz tổng dưới 5 */
export function classStudentsLine(list: ClassStudentRow[]) {
  const idle = list.filter((s) => !s.learned).length;
  const low = list.filter((s) => s.quiz_score != null && s.quiz_score < LOW_SCORE).length;
  return `${fmt(list.length)} học sinh · ${fmt(list.length - idle)} em có học trong khoảng này${idle ? ` · ${fmt(idle)} em chưa học` : ''}${low ? ` · ${fmt(low)} em điểm quiz tổng dưới 5` : ''}`;
}

/** Chú thích cách tính dưới bảng học sinh của lớp */
export const CLASS_STUDENTS_NOTE = 'Chưa học: không có hoạt động học nào trong khoảng ngày đã chọn. Điểm quiz tổng thang 10: trung bình điểm cao nhất của từng bài quiz tổng em làm trong khoảng.';

/**
 * Bảng học sinh của một lớp (dùng chung: hộp học sinh của lớp, trang tổng quan "Thống kê lớp" khi chọn một lớp, trang lớp của giáo viên): tiến độ Hành trình,
 * điểm quiz tổng, lần học gần nhất, ghi chú Chưa học / Dưới 5 điểm. Bấm một dòng để xem hồ sơ, nút Gửi nhận xét để soạn thư; trang lớp có thêm nút xóa khỏi lớp.
 */
export function ClassStudentsTable({ list, stages, onProfile, onMail, onRemove, empty = 'Lớp chưa có học sinh.' }: {
  list: ClassStudentRow[]; stages: number; onProfile: (id: number) => void; onMail: (id: number) => void;
  /** Trang lớp của giáo viên (27/12/2026, lần 11): nút xóa học sinh khỏi lớp cạnh Gửi nhận xét */
  onRemove?: (s: ClassStudentRow) => void;
  /** Câu khi không có dòng nào (trang lớp: theo nút lọc / ô tìm đang dùng) */
  empty?: string;
}) {
  const { c } = useTheme();
  return <DataTable<ClassStudentRow> rows={list} rowKey={(s) => s.id} empty={empty} onRowPress={(s) => onProfile(s.id)} actionsWidth={onRemove ? 196 : 150}
    actions={(s) => <>
      <Btn icon={Mail} title="Gửi nhận xét" tone="giay" size="sm" onPress={() => onMail(s.id)} label={`Gửi nhận xét cho ${s.full_name}`} testID={`class-student-mail-${s.id}`} />
      {onRemove ? <Btn icon={Trash2} tone="giay" size="sm" onPress={() => onRemove(s)} label={`Xóa ${s.full_name} khỏi lớp`} testID={`class-student-remove-${s.id}`} /> : null}
    </>}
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
    ]} />;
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
  const teachers = d ? d.class.teachers : row.teachers;
  const summary = classStudentsLine(list);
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
          <ClassStudentsTable list={list} stages={stages} onProfile={setProfile} onMail={setMail} />
          <Txt size={11} color={c.muc3}>{CLASS_STUDENTS_NOTE} Bấm tên để xem hồ sơ học tập; chủ đề cần ôn và tiến độ từng chặng có trong báo cáo PDF của lớp.</Txt>
        </> : null}
      </View>
      {profile !== null ? <StudentProfileSheet session={session} studentId={profile} onClose={() => setProfile(null)} /> : null}
      {mail !== null ? <FeedbackSheet session={session} studentId={mail} onClose={() => setMail(null)} /> : null}
    </Sheet>
  );
};

