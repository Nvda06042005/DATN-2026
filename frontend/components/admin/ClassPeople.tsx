/**
 * Học sinh và đội trong lớp của giáo viên (HK.GV.012–017).
 * 27/12/2026 (lần 11, người dùng: "Hình ảnh 1 cần làm lại đi nè" – bảng cũ chỉ có nhân vật và điểm · vàng · tim của trò chơi, mọi em đều "Chưa chọn nhân vật"):
 * học sinh của lớp hiện theo việc học 30 ngày qua, cùng cách tính với Thống kê lớp (ClassStudents). Đội (chia ngẫu nhiên 4–6 người hoặc thủ công) giữ mã;
 * trang lớp không còn mục Đội từ 16/11/2026. Checklist dùng chung cho các hộp chọn nhiều.
 */
import React, { useState } from 'react';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { Activity, ChartColumn, CheckSquare, GraduationCap, ListChecks, Route, Shuffle, Square, Trash2, Users } from 'lucide-react-native';
import * as stats from '@/api/analyticsApi';
import * as api from '@/api/classroomApi';
import { AdminSelect } from '@/components/admin/AdminSelect';
import { ClassStudentsTable, FeedbackSheet, LOW_SCORE, StudentProfileSheet, dec, levelOf } from '@/components/admin/AnalyticsTeacher';
import { spanText } from '@/components/admin/DashboardDetail';
import { DashboardMetric as Metric } from '@/components/admin/DashboardMetric';
import { ErrorNote, useAction, useLoad } from '@/components/admin/kit';
import { Pill } from '@/components/admin/SystemDashboard';
import type { Session } from '@/components/auth';
import { iconOf } from '@/components/portal/GameKit';
import { Btn, Card, Chip, ConfirmSheet, EmptyState, Field, Inset, Segmented, Sheet, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { foldText } from '@/lib/admin-units';
import type { ClassStudentRow } from '@/types/analytics';
import type { ClassDetail, ClassStudent, TeamRow } from '@/types/classroom';

const dateText = (iso: string | null) => (iso ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }) : 'chưa học');

/** Danh sách chọn nhiều có nút chọn tất cả (dùng cho thêm học sinh, thưởng/phạt, huy hiệu, bài tập) */
export const Checklist: React.FC<{ items: Array<{ id: number; label: string; sub?: string | null }>; value: number[]; onChange: (ids: number[]) => void; empty?: string }> = ({ items, value, onChange, empty = 'Không có mục nào.' }) => {
  const { c } = useTheme();
  const all = items.length > 0 && items.every((i) => value.includes(i.id));
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Txt size={13} color={c.muc3}>Đã chọn {value.length}/{items.length}</Txt>
        {items.length ? <Btn title={all ? 'Bỏ chọn tất cả' : 'Chọn tất cả'} tone="giay" size="sm" onPress={() => onChange(all ? [] : items.map((i) => i.id))} /> : null}
      </View>
      <View style={{ borderWidth: 1, borderColor: c.adminLine, borderRadius: 5, backgroundColor: c.the }}>
        {items.length === 0 ? <Txt size={13} color={c.muc3} style={{ padding: 12 }}>{empty}</Txt> : null}
        {items.map((i) => {
          const on = value.includes(i.id);
          return (
            <Pressable key={i.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => onChange(on ? value.filter((x) => x !== i.id) : [...value, i.id])}
              style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: pressed ? c.adminCanvas : c.the })}>
              {on ? <CheckSquare size={18} color={c.son} /> : <Square size={18} color={c.muc3} />}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt size={14} numberOfLines={1}>{i.label}</Txt>
                {i.sub ? <Txt size={12} color={c.muc3} numberOfLines={1}>{i.sub}</Txt> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------- học sinh
/** Nút lọc của bảng học sinh: tất cả, em chưa học trong khoảng, em có điểm quiz tổng dưới 5 */
type Show = 'all' | 'idle' | 'low';
const isLow = (s: ClassStudentRow) => s.quiz_score != null && s.quiz_score < LOW_SCORE;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

/**
 * Học sinh trên trang lớp của giáo viên (làm lại 27/12/2026, lần 11). Số liệu 30 ngày qua lấy từ máy chủ thống kê, cùng cách tính với Thống kê lớp:
 * - bốn ô: sĩ số, số em có học, tiến độ Hành trình trung bình, điểm quiz tổng trung bình kèm mức theo mốc 8,0 / 6,5 / 5,0;
 * - yêu cầu rời lớp đang chờ (Đồng ý / Từ chối);
 * - nút lọc Tất cả / Chưa học / Dưới 5 điểm và ô tìm theo tên, mã (không phân biệt dấu);
 * - bảng: tiến độ Hành trình, điểm quiz tổng, lần học gần nhất, ghi chú; bấm tên xem hồ sơ, nút Gửi nhận xét, nút xóa khỏi lớp (lớp đang hoạt động).
 */
export const ClassStudents: React.FC<{ session: Session; cls: ClassDetail; onChanged: () => void; onStats?: () => void }> = ({ session, cls, onChanged, onStats }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const { token, expired } = session;
  const [q, setQ] = useState('');
  const [show, setShow] = useState<Show>('all');
  const [tick, setTick] = useState(0);
  const pupils = useLoad(() => stats.classStudents(token, cls.id), [token, cls.id, tick], expired);
  const leaves = useLoad(() => api.leaveRequests(token, cls.id), [token, cls.id, tick], expired);
  const { busy, run } = useAction(expired);
  const [removing, setRemoving] = useState<ClassStudentRow | null>(null);
  const [profile, setProfile] = useState<number | null>(null);
  const [mail, setMail] = useState<number | null>(null);
  const refresh = () => { setTick((t) => t + 1); onChanged(); };
  const pending = (leaves.data ?? []).filter((r) => r.status === 'pending');
  const d = pupils.data;
  const all = d?.students ?? [];
  const stages = d?.stages ?? 0;
  const days = d?.days ?? 30;
  const idle = all.filter((s) => !s.learned);
  const low = all.filter(isLow);
  const progress = mean(all.map((s) => s.stages_done));
  const quiz = mean(all.flatMap((s) => (s.quiz_score == null ? [] : [s.quiz_score])));
  const term = foldText(q);
  const rows = (show === 'idle' ? idle : show === 'low' ? low : all).filter((s) => !term || foldText(`${s.full_name} ${s.user_code ?? ''}`).includes(term));
  const empty = !all.length ? 'Lớp chưa có học sinh. Gửi mã tham gia lớp cho học sinh qua Tin nhắn.'
    : term ? 'Không tìm thấy học sinh nào.'
      : show === 'idle' ? `Em nào cũng có học trong ${days} ngày qua.`
        : show === 'low' ? 'Không em nào có điểm quiz tổng dưới 5.' : 'Lớp chưa có học sinh.';
  // bốn ô một hàng trên máy tính, 2 × 2 khi hẹp hơn (như Thống kê lớp: không để ô thứ tư nằm riêng một hàng)
  const basis = width >= 1240 ? undefined : '45%';
  return (
    <View style={{ gap: 12 }} testID="class-students-panel">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexShrink: 1, minWidth: 200 }}>
          <Txt f="bold" size={16} accessibilityRole="header">Học sinh của lớp</Txt>
          <Txt size={12} color={c.muc3} testID="class-learning-span">{`Việc học ${days} ngày qua${d ? ` (${spanText(d.from, d.to)})` : ''}, cùng cách tính với Thống kê lớp`}</Txt>
        </View>
        {onStats ? <Btn icon={ChartColumn} title="Xem Thống kê lớp" tone="giay" size="sm" onPress={onStats} testID="class-stats-open" /> : null}
      </View>
      <ErrorNote message={pupils.error ?? leaves.error} />
      {pupils.loading && !d ? <Spinner label="Đang tải học sinh của lớp…" /> : null}
      {d ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Metric compact basis={basis} label="Sĩ số" value={all.length} hint="em" icon={GraduationCap} color={c.thuyChu} background={c.thuyNhat} testID="class-metric-students" />
          <Metric compact basis={basis} label={`Có học ${days} ngày qua`} value={`${all.length - idle.length}/${all.length}`} hint="em" icon={Activity} color={c.ngocChu} background={c.ngocNhat} testID="class-metric-learned" />
          <Metric compact basis={basis} label="Tiến độ trung bình" value={progress == null ? '–' : `${dec(progress)}/${stages}`} hint="chặng" icon={Route} color={c.son} background={c.sonNhat} testID="class-metric-progress" />
          <Metric compact basis={basis} label="Điểm quiz trung bình" value={quiz == null ? '–' : dec(quiz)} hint={quiz == null ? 'chưa có bài' : levelOf(quiz)} icon={ListChecks} color={c.vangChu} background={c.vangNhat} testID="class-metric-quiz" />
        </View>
      ) : null}
      {pending.length ? (
        <Card flat pad={12} style={{ gap: 8, borderColor: c.vang }} testID="class-leave-requests">
          <Txt f="bold" size={15}>Yêu cầu rời lớp ({pending.length})</Txt>
          {pending.map((r) => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <View style={{ flex: 1, minWidth: 180 }}><Txt f="semibold" size={14}>{r.full_name}{r.user_code ? ` · ${r.user_code}` : ''}</Txt><Txt size={13} color={c.muc2}>{r.reason || 'Không ghi lý do'} · {dateText(r.created_at)}</Txt></View>
              <Btn title="Đồng ý" tone="ngoc" size="sm" loading={busy} onPress={async () => { if (await run(() => api.decideLeave(token, r.id, true), 'Đã cho học sinh rời lớp')) refresh(); }} />
              <Btn title="Từ chối" tone="giay" size="sm" loading={busy} onPress={async () => { if (await run(() => api.decideLeave(token, r.id, false), 'Đã từ chối yêu cầu')) refresh(); }} />
            </View>
          ))}
        </Card>
      ) : null}
      {d ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
            <View accessibilityLabel="Lọc học sinh" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingBottom: 2 }}>
              <Pill testID="class-show-all" label={`Tất cả (${all.length})`} on={show === 'all'} onPress={() => setShow('all')} />
              <Pill testID="class-show-idle" label={`Chưa học (${idle.length})`} on={show === 'idle'} onPress={() => setShow('idle')} accessibilityLabel={`Chưa học trong ${days} ngày qua: ${idle.length} em`} />
              <Pill testID="class-show-low" label={`Dưới 5 điểm (${low.length})`} on={show === 'low'} onPress={() => setShow('low')} accessibilityLabel={`Điểm quiz tổng dưới 5: ${low.length} em`} />
            </View>
            <Field label="Tìm học sinh (tên, mã)" value={q} onChangeText={setQ} testID="class-student-search" style={{ flexGrow: 1, flexBasis: 220, maxWidth: 360 }} />
          </View>
          <ClassStudentsTable list={rows} stages={stages} onProfile={setProfile} onMail={setMail} onRemove={cls.is_active ? setRemoving : undefined} empty={empty} />
          <Txt size={11} color={c.muc3}>{`Chưa học: không có hoạt động học nào trong ${days} ngày qua. Điểm quiz tổng thang 10: trung bình điểm cao nhất của từng bài quiz tổng em làm trong ${days} ngày qua; mức Tốt / Khá / Đạt / Chưa đạt theo mốc 8,0 / 6,5 / 5,0. Bấm tên để xem hồ sơ học tập.`}</Txt>
        </>
      ) : null}
      <ConfirmSheet open={!!removing} title="Xóa học sinh khỏi lớp?" message={`“${removing?.full_name ?? ''}” sẽ rời lớp ${cls.name}. Dữ liệu học của em vẫn được giữ nguyên.`} confirmLabel="Xóa khỏi lớp" busy={busy}
        onCancel={() => setRemoving(null)} onConfirm={async () => { if (removing) { const ok = await run(async () => { await api.removeStudent(token, cls.id, removing.id); return true; }, 'Đã xóa khỏi lớp'); setRemoving(null); if (ok) refresh(); } }} />
      {profile !== null ? <StudentProfileSheet session={session} studentId={profile} onClose={() => setProfile(null)} /> : null}
      {mail !== null ? <FeedbackSheet session={session} studentId={mail} onClose={() => setMail(null)} /> : null}
    </View>
  );
};

// ---------------------------------------------------------------------- đội (HK.GV.016)
interface Draft { name: string; icon: string; ids: number[] }

/** Biểu tượng đội: đúng danh sách máy chủ chấp nhận (TEAM_ICONS ở classroom.service.ts) */
export const TEAM_ICONS = ['shield', 'swords', 'flag', 'crown', 'star', 'flame', 'heart', 'award', 'gem', 'lightbulb', 'target', 'trophy'] as const;
const TEAM_ICON_LABEL: Record<string, string> = { shield: 'Khiên', swords: 'Kiếm', flag: 'Cờ', crown: 'Vương miện', star: 'Sao', flame: 'Lửa', heart: 'Trái tim', award: 'Huy chương', gem: 'Ngọc', lightbulb: 'Bóng đèn', target: 'Mục tiêu', trophy: 'Cúp' };
const defaultIcon = (i: number): string => TEAM_ICONS[i % TEAM_ICONS.length];

/** Kéo thả trên web (HK.GV.016): ô học sinh kéo được, khối đội và ô "chưa có đội" nhận học sinh thả vào. Cảm ứng và bàn phím dùng ô chọn đội cho từng học sinh bên dưới */
const DragStudent: React.FC<{ id: number; children: React.ReactNode }> = ({ id, children }) => {
  if (Platform.OS !== 'web') return <>{children}</>;
  return React.createElement('div', {
    draggable: true, 'data-testid': `team-drag-${id}`, style: { cursor: 'grab' },
    onDragStart: (e: React.DragEvent) => { e.dataTransfer.setData('text/plain', String(id)); e.dataTransfer.effectAllowed = 'move'; },
  }, children);
};
const DropTeam: React.FC<{ testID: string; onDrop: (id: number) => void; children: React.ReactNode }> = ({ testID, onDrop, children }) => {
  if (Platform.OS !== 'web') return <>{children}</>;
  return React.createElement('div', {
    'data-testid': testID, onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); const id = Number(e.dataTransfer.getData('text/plain')); if (Number.isInteger(id) && id > 0) onDrop(id); },
  }, children);
};

const TeamEditor: React.FC<{ session: Session; cls: ClassDetail; students: ClassStudent[]; teams: TeamRow[]; onClose: () => void; onDone: () => void }> = ({ session, cls, students, teams, onClose, onDone }) => {
  const { c } = useTheme();
  const [drafts, setDrafts] = useState<Draft[]>(() => (teams.length
    ? teams.map((t, i) => ({ name: t.name, icon: (TEAM_ICONS as readonly string[]).includes(t.icon) ? t.icon : defaultIcon(i), ids: t.members.map((m) => m.id) }))
    : [{ name: 'Đội 1', icon: defaultIcon(0), ids: [] }, { name: 'Đội 2', icon: defaultIcon(1), ids: [] }]));
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useAction(session.expired);
  const teamOf = (id: number) => drafts.findIndex((d) => d.ids.includes(id));
  const assign = (id: number, index: number) => setDrafts((ds) => ds.map((d, i) => ({ ...d, ids: d.ids.filter((x) => x !== id).concat(i === index ? [id] : []) })));
  const options = [{ value: '-1', label: '— Chưa chia đội —' }, ...drafts.map((d, i) => ({ value: String(i), label: d.name || `Đội ${i + 1}` }))];
  const save = async () => {
    setError(null);
    const res = await run(() => api.setTeams(session.token, cls.id, drafts.filter((d) => d.ids.length).map((d) => ({ name: d.name, icon: d.icon, member_ids: d.ids }))), 'Đã lưu các đội');
    if (res) { onDone(); onClose(); } else setError('Chưa lưu được; kiểm tra tên đội (2–40 ký tự, không trùng).');
  };
  return (
    <Sheet open onClose={onClose} title="Chia đội thủ công" subtitle="Đặt tên và chọn biểu tượng cho đội, rồi kéo học sinh vào đội (hoặc chọn đội ở danh sách); đội trống sẽ bị bỏ" wide
      footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}><Btn title="Hủy" tone="giay" onPress={onClose} disabled={busy} /><Btn title="Lưu các đội" tone="son" loading={busy} onPress={save} testID="team-save" /></View>}>
      <ErrorNote message={error} />
      <View style={{ gap: 8 }}>
        {drafts.map((d, i) => (
          <DropTeam key={i} testID={`team-drop-${i}`} onDrop={(id) => assign(id, i)}>
            <View style={{ gap: 8, padding: 10, borderRadius: 8, borderWidth: 1, borderColor: c.adminLine, backgroundColor: c.the }}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
                <Field label={`Tên đội ${i + 1} (${d.ids.length} học sinh)`} value={d.name} onChangeText={(v) => setDrafts((ds) => ds.map((x, j) => (j === i ? { ...x, name: v } : x)))} style={{ flex: 1 }} />
                <Btn icon={Trash2} label={`Xóa đội ${i + 1}`} tone="giay" size="sm" onPress={() => setDrafts((ds) => ds.filter((_, j) => j !== i))} />
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityLabel={`Biểu tượng của đội ${i + 1}`}>
                {TEAM_ICONS.map((name) => {
                  const on = d.icon === name, Icon = iconOf(name);
                  return (
                    <Pressable key={name} testID={`team-icon-${i}-${name}`} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Biểu tượng ${TEAM_ICON_LABEL[name]}${on ? ', đang chọn' : ''}`}
                      onPress={() => setDrafts((ds) => ds.map((x, j) => (j === i ? { ...x, icon: name } : x)))}
                      style={{ width: 36, height: 36, borderRadius: 8, borderWidth: on ? 2 : 1, borderColor: on ? c.ngoc : c.adminLine, backgroundColor: on ? c.ngocNhat : c.the, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon size={18} color={on ? c.ngocChu : c.muc2} />
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, minHeight: 32 }}>
                {d.ids.map((id) => { const s = students.find((x) => x.id === id); return s ? <DragStudent key={id} id={id}><Chip text={s.full_name} bg={c.thuyNhat} fg={c.thuyChu} /></DragStudent> : null; })}
                {!d.ids.length ? <Txt size={13} color={c.muc3}>{Platform.OS === 'web' ? 'Kéo học sinh vào đây hoặc chọn đội ở danh sách bên dưới.' : 'Chọn đội cho học sinh ở danh sách bên dưới.'}</Txt> : null}
              </View>
              {d.ids.length > 6 ? <Txt size={12} color={c.vangChu}>Nên 4–6 học sinh mỗi đội (tối đa 8).</Txt> : null}
            </View>
          </DropTeam>
        ))}
        {drafts.length < 12 ? <Btn icon={Users} title="Thêm đội" tone="giay" size="sm" onPress={() => setDrafts((ds) => [...ds, { name: `Đội ${ds.length + 1}`, icon: defaultIcon(ds.length), ids: [] }])} /> : null}
      </View>
      <DropTeam testID="team-drop-free" onDrop={(id) => assign(id, -1)}>
        <View style={{ gap: 6, padding: 10, borderRadius: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: c.adminLine }}>
          <Txt f="bold" size={14} color={c.muc2}>Chưa có đội ({students.filter((s) => teamOf(s.id) < 0).length})</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {students.filter((s) => teamOf(s.id) < 0).map((s) => <DragStudent key={s.id} id={s.id}><Chip text={s.full_name} bg={c.the2} fg={c.muc2} /></DragStudent>)}
          </View>
        </View>
      </DropTeam>
      <Txt f="bold" size={14} color={c.muc2}>Chọn đội cho từng học sinh</Txt>
      {students.map((s) => (
        <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Txt size={14} style={{ flex: 1, minWidth: 140 }} numberOfLines={1}>{s.full_name}</Txt>
          <View style={{ width: 200 }}><AdminSelect label="" value={String(teamOf(s.id))} options={options} onChange={(v) => assign(s.id, Number(v))} /></View>
        </View>
      ))}
    </Sheet>
  );
};

export const ClassTeams: React.FC<{ session: Session; cls: ClassDetail; onChanged: () => void }> = ({ session, cls, onChanged }) => {
  const { c } = useTheme();
  const [tick, setTick] = useState(0);
  const teams = useLoad(() => api.classTeams(session.token, cls.id), [session.token, cls.id, tick], session.expired);
  const students = useLoad(() => api.classStudents(session.token, cls.id), [session.token, cls.id, tick], session.expired);
  const { busy, run } = useAction(session.expired);
  const [auto, setAuto] = useState(false);
  const [size, setSize] = useState(5);
  const [manual, setManual] = useState(false);
  const refresh = () => { setTick((t) => t + 1); onChanged(); };
  const free = (students.data ?? []).filter((s) => !s.team_id);
  return (
    <View style={{ gap: 14 }}>
      <Txt size={14} color={c.muc2}>Mỗi đội 4–6 học sinh. Đội dùng cho bảng xếp hạng đội, nhiệm vụ đội, bài tập theo đội và thưởng/phạt cả đội.</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Btn icon={Shuffle} title="Chia ngẫu nhiên" tone="son" size="sm" onPress={() => setAuto(true)} disabled={!cls.is_active || (students.data ?? []).length < 2} testID="team-auto" />
        <Btn icon={Users} title="Chia thủ công" tone="giay" size="sm" onPress={() => setManual(true)} disabled={!cls.is_active || !(students.data ?? []).length} testID="team-manual" />
      </View>
      <ErrorNote message={teams.error ?? students.error} />
      {teams.loading && !teams.data ? <Spinner /> : null}
      {teams.data && !teams.data.length ? <EmptyState mood="thinking" title="Lớp chưa chia đội" text="Chia đội để học sinh cùng thi đua và làm nhiệm vụ nhóm." /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {(teams.data ?? []).map((t) => (
          <Card key={t.id} flat pad={14} style={{ gap: 8, flexGrow: 1, flexBasis: 240, minWidth: 220 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>{React.createElement(iconOf(t.icon), { size: 20, color: c.ngocChu })}<Txt f="displayHeavy" size={18}>{t.name}</Txt></View>
              <Chip text={`${t.members.length} học sinh`} bg={c.thuyNhat} fg={c.thuyChu} />
            </View>
            {t.members.map((m) => <Txt key={m.id} size={14}>• {m.nickname || m.full_name}</Txt>)}
          </Card>
        ))}
      </View>
      {free.length && (teams.data ?? []).length ? <Inset style={{ backgroundColor: c.vangNhat }}><Txt size={13} color={c.vangChu}>{free.length} học sinh chưa có đội: {free.map((s) => s.full_name).join(', ')}</Txt></Inset> : null}
      <Sheet open={auto} onClose={() => setAuto(false)} title="Chia đội ngẫu nhiên" subtitle="Thay toàn bộ các đội hiện có"
        footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}><Btn title="Hủy" tone="giay" onPress={() => setAuto(false)} disabled={busy} />
          <Btn title="Chia đội" tone="son" loading={busy} testID="team-auto-go" onPress={async () => { if (await run(() => api.autoTeams(session.token, cls.id, size), 'Đã chia đội')) { setAuto(false); refresh(); } }} /></View>}>
        <Txt size={14}>Mỗi đội khoảng bao nhiêu học sinh?</Txt>
        <Segmented label="Số học sinh mỗi đội" options={[4, 5, 6].map((n) => ({ value: n, label: `${n} học sinh` }))} value={size} onChange={setSize} />
        <Txt size={13} color={c.muc3}>Lớp có {(students.data ?? []).length} học sinh; số đội được làm tròn để các đội đều nhau.</Txt>
      </Sheet>
      {manual && students.data ? <TeamEditor session={session} cls={cls} students={students.data} teams={teams.data ?? []} onClose={() => setManual(false)} onDone={refresh} /> : null}
    </View>
  );
};
