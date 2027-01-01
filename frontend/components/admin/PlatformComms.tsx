/**
 * Thông báo của quản trị trường và quản trị tổng (Sprint 11: HK.QT.043, HK.AD.069) – hộp thư như Gmail (01/01/2027, người dùng: "Trang quản trị trường
 * soạn thông báo làm ơn cho nó giống gửi mail đi và có hẹn được ngày giờ gửi"): thư mục "Đã gửi" và "Đã hẹn giờ", danh sách thư, khung đọc thư.
 * Thư mới: dòng "Đến" (chọn người nhận: cả trường / theo khối / theo lớp và vai trò; quản trị tổng chọn trường và vai trò), "Tiêu đề", nội dung;
 * chân hộp có "Gửi" và "Hẹn giờ gửi" (sáng mai 8:00, chiều mai 13:00, sáng thứ Hai 8:00 hoặc tự chọn ngày giờ trên lịch, giờ Việt Nam).
 * Thư đã hẹn giờ: gửi ngay, đổi giờ gửi, sửa, hủy lịch; thư đã gửi: sửa chữ (người nhận thấy bản mới) hoặc thu hồi.
 * Giáo viên không còn soạn thông báo (01/01/2027, "Trang giáo viên bỏ cách soạn thông báo đi và vĩnh viễn luôn nha").
 * Mục Khảo sát của quản trị trường đã bỏ theo yêu cầu 13/11/2026 (dữ liệu khảo sát vẫn giữ trong cơ sở dữ liệu).
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { ArrowLeft, CalendarClock, Check, Clock, Inbox, Pencil, PenSquare, Send, Trash2, Users, X } from 'lucide-react-native';
import * as analytics from '@/api/analyticsApi';
import * as admin from '@/api/adminApi';
import * as api from '@/api/platformApi';
import { MailRow, type MailItem } from '@/components/admin/ShareInbox';
import { DateTimeInput, ErrorNote, fromVn, Page, PageHeader, SearchFilterBar, toVn, useAction, useLoad, usePaged } from '@/components/admin/kit';
import type { Session } from '@/components/auth';
import { FONT } from '@/constants/theme';
import { Avatar, Btn, Card, ConfirmSheet, InfoNote, Segmented, Sheet, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { schedulePresets, vnLong } from '@/lib/format';
import type { Broadcast, BroadcastInput } from '@/types/platform';

/**
 * Hàng chip chọn một hoặc nhiều giá trị. `all` (18/11/2026): thêm chip "Tất cả" đứng đầu – đang chọn khi danh sách trống (trống nghĩa là tất cả),
 * bấm "Tất cả" thì bỏ chọn riêng; chọn riêng từng mục thì "Tất cả" tự tắt.
 */
function Chips<T extends string | number>({ label, options, value, onChange, all }: { label: string; options: Array<{ value: T; label: string }>; value: T[]; onChange: (v: T[]) => void; all?: string }) {
  const { c } = useTheme();
  const chip = (key: string, text: string, on: boolean, press: () => void, testID?: string) => (
    <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={press} testID={testID}
      style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 5, borderWidth: 1, justifyContent: 'center', borderColor: on ? c.son : c.adminLine, backgroundColor: on ? c.adminTint : c.the }}>
      <Txt f="bold" size={14} color={on ? c.son : c.muc2}>{text}</Txt>
    </Pressable>
  );
  return (
    <View style={{ gap: 6 }}>
      <Txt f="bold" size={14} color={c.muc2}>{label}</Txt>
      <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {all ? chip('__all', all, value.length === 0, () => onChange([]), `chips-all-${label}`) : null}
        {options.map((o) => {
          const on = value.includes(o.value);
          return (
            <Pressable key={String(o.value)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} aria-checked={on} onPress={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])}
              style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 5, borderWidth: 1, justifyContent: 'center', borderColor: on ? c.son : c.adminLine, backgroundColor: on ? c.adminTint : c.the }}>
              <Txt f="bold" size={14} color={on ? c.son : c.muc2}>{o.label}</Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------- người nhận
interface Audience { scope: string; classIds: number[]; grades: number[]; schoolIds: number[]; roles: string[] }
const ROLE_OPTIONS = [{ value: 'student', label: 'Học sinh' }, { value: 'teacher', label: 'Giáo viên' }];
const ROLE_LABEL: Record<string, string> = { student: 'Học sinh', teacher: 'Giáo viên', school_admin: 'Quản trị trường' };
/** "Tất cả" vai trò: giống máy chủ (notice.service recipientIds) – lớp: học sinh; cả trường / khối: học sinh và giáo viên; toàn hệ thống: thêm quản trị trường */
const defaultRoles = (scope: string) => (scope === 'system' ? ['student', 'teacher', 'school_admin'] : scope === 'class' ? ['student'] : ['student', 'teacher']);
const rolesText = (scope: string, roles: string[]) => {
  const [first, ...rest] = (roles.length ? roles : defaultRoles(scope)).map((r) => ROLE_LABEL[r] ?? r);
  const tail = rest.map((t) => t.toLowerCase());
  return tail.length ? `${first}${tail.length > 1 ? `, ${tail.slice(0, -1).join(', ')}` : ''} và ${tail[tail.length - 1]}` : first;
};
const scopeText = (scope: string, classNames: string[], grades: number[], schools: number) =>
  scope === 'class' ? `Lớp ${classNames.join(', ')}` : scope === 'grade' ? `Khối ${[...grades].sort().join(', ')}` : scope === 'school' ? 'Cả trường' : schools ? `${schools} trường` : 'Toàn hệ thống';
const toOf = (b: Broadcast) => `${scopeText(b.scope, b.class_names ?? [], b.grades ?? [], (b.school_ids ?? []).length)} · ${rolesText(b.scope, b.roles ?? [])}`;
const audienceMissing = (a: Audience) => (a.scope === 'class' && !a.classIds.length ? 'Chọn ít nhất một lớp.' : a.scope === 'grade' && !a.grades.length ? 'Chọn ít nhất một khối.' : null);
const audienceBody = (a: Audience): Partial<BroadcastInput> => ({ scope: a.scope, class_ids: a.scope === 'class' ? a.classIds : [], grades: a.scope === 'grade' ? a.grades : [], school_ids: a.schoolIds, roles: a.roles });

type ClassLite = { id: number; name: string; is_active: boolean };

/** Chọn người nhận (dòng "Đến" của thư mới) */
const AudiencePicker: React.FC<{ role: string; value: Audience; classes: ClassLite[]; classesLoading: boolean; schools: Array<{ id: number; name: string }>; onClose: () => void; onDone: (a: Audience) => void }> = ({ role, value, classes, classesLoading, schools, onClose, onDone }) => {
  const { c } = useTheme();
  const [a, setA] = useState<Audience>(value);
  const set = (patch: Partial<Audience>) => setA((old) => ({ ...old, ...patch }));
  const active = classes.filter((k) => k.is_active);
  const missing = audienceMissing(a);
  const names = active.filter((k) => a.classIds.includes(k.id)).map((k) => k.name);
  const roleOptions = role === 'root_admin' ? [...ROLE_OPTIONS, { value: 'school_admin', label: 'Quản trị trường' }] : ROLE_OPTIONS;
  return (
    <Sheet open onClose={onClose} title="Chọn người nhận" icon={<Users size={20} color={c.logoRed} />} wide
      footer={
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <Txt size={13} f="semibold" color={missing ? c.sonChu : c.muc2} style={{ flex: 1, minWidth: 180 }} testID="bc-audience-summary">
            {missing ?? `Đến: ${scopeText(a.scope, names, a.grades, a.schoolIds.length)} · ${rolesText(a.scope, a.roles)}`}
          </Txt>
          <Btn title="Hủy" tone="giay" onPress={onClose} />
          <Btn icon={Check} title="Xong" tone="son" disabled={Boolean(missing)} onPress={() => onDone(a)} testID="bc-audience-done" />
        </View>
      }>
      <View style={{ gap: 14 }}>
        {role === 'school_admin' ? <Segmented<string> label="Phạm vi gửi" value={a.scope} onChange={(scope) => set({ scope })} options={[{ value: 'school', label: 'Cả trường' }, { value: 'grade', label: 'Theo khối' }, { value: 'class', label: 'Theo lớp' }]} /> : null}
        {a.scope === 'grade' ? <Chips<number> label="Khối nhận" options={[6, 7, 8, 9].map((g) => ({ value: g, label: `Khối ${g}` }))} value={a.grades} onChange={(grades) => set({ grades })} /> : null}
        {a.scope === 'class' ? (
          classesLoading ? <Spinner /> : active.length
            ? <Chips<number> label="Lớp nhận" options={active.map((k) => ({ value: k.id, label: k.name }))} value={a.classIds} onChange={(classIds) => set({ classIds })} />
            : <InfoNote><Txt size={14}>Chưa có lớp nào đang hoạt động để gửi.</Txt></InfoNote>
        ) : null}
        {role === 'root_admin' ? <Chips<number> label="Gửi tới các trường" all="Tất cả các trường" options={schools.map((s) => ({ value: s.id, label: s.name }))} value={a.schoolIds} onChange={(schoolIds) => set({ schoolIds })} /> : null}
        <Chips<string> label="Vai trò nhận" all="Tất cả" options={roleOptions} value={a.roles} onChange={(roles) => set({ roles })} />
      </View>
    </Sheet>
  );
};

/** "Hẹn giờ gửi": mốc nhanh hoặc tự chọn ngày giờ trên lịch (giờ Việt Nam) */
const SchedulePicker: React.FC<{ value: string; title?: string; onClose: () => void; onPick: (vn: string) => void; busy?: boolean }> = ({ value, title = 'Hẹn giờ gửi', onClose, onPick, busy }) => {
  const { c } = useTheme();
  const presets = useMemo(() => schedulePresets(), []);
  const [custom, setCustom] = useState(value);
  const iso = custom.trim() ? fromVn(custom) : null;
  const error = custom.trim() && !iso ? 'Chọn ngày và giờ trên lịch' : iso && Date.parse(iso) < Date.now() ? 'Thời điểm này đã qua, hãy chọn giờ sau bây giờ' : null;
  return (
    <Sheet open onClose={onClose} title={title} icon={<CalendarClock size={20} color={c.logoRed} />}
      footer={
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <Btn title="Hủy" tone="giay" onPress={onClose} />
          <Btn icon={CalendarClock} title="Hẹn giờ" tone="son" loading={busy} disabled={!iso || Boolean(error)} onPress={() => onPick(custom)} testID="bc-schedule-custom" />
        </View>
      }>
      <View style={{ gap: 8 }} testID="bc-schedule-sheet">
        {presets.map((p) => (
          <Pressable key={p.key} onPress={() => onPick(p.at)} disabled={busy} accessibilityRole="button" accessibilityLabel={`${p.label}, ${vnLong(fromVn(p.at))}`} testID={`bc-schedule-${p.key}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: c.adminLine, backgroundColor: pressed ? c.adminTint : c.the })}>
            <Clock size={18} color={c.muc2} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt f="bold" size={15}>{p.label}</Txt>
              <Txt size={13} color={c.muc2}>{vnLong(fromVn(p.at))}</Txt>
            </View>
          </Pressable>
        ))}
        <View style={{ borderTopWidth: 1, borderTopColor: c.adminLine, marginTop: 6, paddingTop: 12 }}>
          <DateTimeInput label="Hẹn giờ gửi (giờ Việt Nam)" value={custom} onChange={setCustom} min={toVn(new Date().toISOString())} hint="Hoặc chọn ngày và giờ trên lịch rồi bấm “Hẹn giờ”." error={error} nativeID="bc-at" />
        </View>
      </View>
    </Sheet>
  );
};

// ---------------------------------------------------------------------- soạn thư
const NoticeCompose: React.FC<{ session: Session; editing: Broadcast | null; onClose: () => void; onSaved: (b: Broadcast) => void }> = ({ session, editing, onClose, onSaved }) => {
  const { c } = useTheme();
  const role = session.user.role;
  const sent = editing?.status === 'sent';
  const classes = useLoad<ClassLite[]>(() => (role === 'school_admin' ? analytics.classes(session.token) : Promise.resolve([])), [session.token, role], session.expired);
  const schools = useLoad(() => (role === 'root_admin' ? admin.listSchools(session.token, { limit: 100 }) : Promise.resolve(null)), [session.token, role], session.expired);
  const { busy, run } = useAction(session.expired);
  const [title, setTitle] = useState(editing?.title ?? '');
  const [body, setBody] = useState(editing?.body ?? '');
  const [aud, setAud] = useState<Audience>({ scope: editing?.scope ?? (role === 'school_admin' ? 'school' : 'system'), classIds: editing?.class_ids ?? [], grades: editing?.grades ?? [], schoolIds: editing?.school_ids ?? [], roles: editing?.roles ?? [] });
  const [at, setAt] = useState(editing?.status === 'scheduled' ? toVn(editing.send_at) : '');
  const [picking, setPicking] = useState<'to' | 'time' | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const names = (classes.data ?? []).filter((k) => aud.classIds.includes(k.id)).map((k) => k.name);
  const missing = audienceMissing(aud);

  // dòng "Đến" luôn ghi số người sẽ nhận (máy chủ đếm theo đúng cách gửi)
  useEffect(() => {
    if (sent || missing) { setCount(null); return undefined; }
    let live = true;
    setCount(null);
    const timer = setTimeout(() => {
      api.previewBroadcast(session.token, audienceBody(aud)).then((r) => { if (live) setCount(r.recipients); }).catch(() => undefined);
    }, 300);
    return () => { live = false; clearTimeout(timer); };
  }, [session.token, sent, missing, aud]);

  const save = async () => {
    setProblem(null);
    if (title.trim().length < 2) { setProblem('Tiêu đề cần từ 2 ký tự.'); return; }
    if (!body.trim()) { setProblem('Hãy viết nội dung thông báo.'); return; }
    if (!sent && missing) { setProblem(missing); return; }
    const sendAt = at ? fromVn(at) : null;
    if (at && (!sendAt || Date.parse(sendAt) < Date.now())) { setProblem('Giờ hẹn đã qua, hãy bấm “Đổi giờ gửi” để chọn lại.'); return; }
    const text = { title: title.trim(), body: body.trim() };
    const out = await run(
      () => (editing ? api.updateBroadcast(session.token, editing.id, sent ? text : { ...text, ...audienceBody(aud), send_at: sendAt ?? '' }) : api.createBroadcast(session.token, { ...text, ...audienceBody(aud), send_at: sendAt } as BroadcastInput)),
      sent ? 'Đã lưu thông báo' : sendAt ? `Đã hẹn gửi lúc ${vnLong(sendAt)}` : 'Đã gửi thông báo',
    );
    if (out) onSaved(out);
  };
  const primary = sent ? 'Lưu' : editing ? (at ? 'Lưu' : 'Gửi ngay') : at ? 'Đặt lịch gửi' : 'Gửi';
  const line = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderBottomWidth: 1, borderBottomColor: c.adminLine, paddingVertical: 10, minHeight: 48 };
  const toChips = [scopeText(aud.scope, names, aud.grades, aud.schoolIds.length), rolesText(aud.scope, aud.roles)];
  return (
    <Sheet open onClose={onClose} wide icon={<PenSquare size={20} color={c.logoRed} />}
      title={sent ? 'Sửa thông báo đã gửi' : editing ? 'Sửa thông báo hẹn giờ' : 'Thông báo mới'}
      subtitle={sent ? 'Chỉ sửa được tiêu đề và nội dung; người nhận thấy bản mới' : undefined}
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Btn icon={at && !sent ? CalendarClock : Send} title={primary} tone="son" loading={busy} onPress={() => { void save(); }} testID="bc-save" />
          {!sent ? <Btn icon={CalendarClock} title={at ? 'Đổi giờ gửi' : 'Hẹn giờ gửi'} tone="giay" onPress={() => setPicking('time')} testID="bc-schedule" /> : null}
          <View style={{ flex: 1 }} />
          <Btn icon={Trash2} label="Bỏ thư nháp" title="Hủy" tone="ghost" onPress={onClose} testID="bc-discard" />
        </View>
      }>
      <View style={{ gap: 4 }} testID="bc-compose">
        <View style={[line, { alignItems: 'flex-start' }]}>
          <Txt f="bold" size={14} color={c.muc2} style={{ width: 72, paddingTop: 8 }}>Đến</Txt>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }} testID="bc-to">
              {toChips.map((t) => (
                <View key={t} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: c.adminTint, maxWidth: '100%' }}>
                  <Txt size={13} f="semibold">{t}</Txt>
                </View>
              ))}
              {!sent ? <Btn icon={Users} title="Chọn người nhận" tone="giay" size="sm" onPress={() => setPicking('to')} testID="bc-pick-to" /> : null}
            </View>
            <Txt size={12} color={missing ? c.sonChu : c.muc3} testID="bc-count">
              {sent ? `Đã gửi tới ${editing?.recipients ?? 0} người` : missing ?? (count === null ? 'Đang đếm người nhận…' : `Sẽ gửi tới ${count} người`)}
            </Txt>
          </View>
        </View>
        <View style={line}>
          <Txt f="bold" size={14} color={c.muc2} style={{ width: 72 }}>Tiêu đề</Txt>
          <TextInput value={title} onChangeText={setTitle} maxLength={160} accessibilityLabel="Tiêu đề" nativeID="bc-title" testID="bc-title"
            style={[{ flex: 1, fontSize: 15, color: c.muc, paddingVertical: 6, fontFamily: FONT.semibold }, { outlineStyle: 'none' } as object]} />
        </View>
        <TextInput value={body} onChangeText={setBody} multiline maxLength={1000} accessibilityLabel="Nội dung thông báo" nativeID="bc-body" testID="bc-body"
          placeholder="Viết nội dung thông báo…" placeholderTextColor={c.muc3}
          style={[{ minHeight: 200, fontSize: 15, lineHeight: 24, color: c.muc, paddingVertical: 12, textAlignVertical: 'top', fontFamily: FONT.body }, { outlineStyle: 'none' } as object]} />
        <Txt size={12} color={c.muc3} style={{ textAlign: 'right' }}>{body.length}/1000</Txt>
        {at && !sent ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 4, paddingVertical: 4, borderRadius: 10, backgroundColor: c.vangNhat }} testID="bc-at-chip">
            <CalendarClock size={16} color={c.vangChu} />
            <Txt f="semibold" size={14} color={c.vangChu} style={{ flex: 1 }}>Hẹn gửi lúc {vnLong(fromVn(at))}</Txt>
            <Btn icon={X} label="Bỏ hẹn giờ" tone="ghost" size="sm" onPress={() => setAt('')} testID="bc-at-clear" />
          </View>
        ) : null}
        <ErrorNote message={problem} />
      </View>
      {picking === 'to' ? (
        <AudiencePicker role={role} value={aud} classes={classes.data ?? []} classesLoading={classes.loading} schools={schools.data?.items ?? []}
          onClose={() => setPicking(null)} onDone={(a) => { setAud(a); setPicking(null); }} />
      ) : null}
      {picking === 'time' ? <SchedulePicker value={at} onClose={() => setPicking(null)} onPick={(v) => { setAt(v); setPicking(null); }} /> : null}
    </Sheet>
  );
};

// ---------------------------------------------------------------------- đọc thư
const NoticeView: React.FC<{ b: Broadcast; busy: boolean; onBack?: () => void; onEdit: () => void; onSendNow: () => void; onReschedule: () => void; onRemove: () => void }> = ({ b, busy, onBack, onEdit, onSendNow, onReschedule, onRemove }) => {
  const { c } = useTheme();
  const sent = b.status === 'sent';
  return (
    <View style={{ gap: 16 }} testID="bc-view">
      {onBack ? <Btn icon={ArrowLeft} title="Hộp thư" tone="ghost" size="sm" onPress={onBack} style={{ marginLeft: -10, alignSelf: 'flex-start' }} /> : null}
      <Txt f="bold" size={20} accessibilityRole="header" style={{ lineHeight: 28 }}>{b.title}</Txt>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <Avatar name={b.sender_name ?? 'Quản trị'} size={40} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Txt f="bold" size={14}>{b.sender_name ?? 'Quản trị viên'}</Txt>
          <Txt size={13} color={c.muc2}>đến {toOf(b)}</Txt>
        </View>
        {sent ? <Txt size={12} color={c.muc3} style={{ textAlign: 'right', maxWidth: 160 }}>{vnLong(b.sent_at)}</Txt> : null}
      </View>
      {sent ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: c.mocNhat }} testID="bc-view-status">
          <Check size={16} color={c.mocChu} />
          <Txt f="semibold" size={14} color={c.mocChu}>Đã gửi tới {b.recipients} người · {b.read ?? 0} đã đọc</Txt>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: c.vangNhat }} testID="bc-view-status">
          <CalendarClock size={16} color={c.vangChu} />
          <Txt f="semibold" size={14} color={c.vangChu} style={{ flex: 1 }}>Sẽ gửi lúc {vnLong(b.send_at)}</Txt>
        </View>
      )}
      <View style={{ borderTopWidth: 1, borderTopColor: c.adminLine, paddingTop: 16 }}>
        <Txt size={15} style={{ lineHeight: 24 }} selectable>{b.body}</Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {sent ? null : <Btn icon={Send} title="Gửi ngay" tone="son" loading={busy} onPress={onSendNow} testID="bc-send-now" />}
        {sent ? null : <Btn icon={CalendarClock} title="Đổi giờ gửi" tone="giay" onPress={onReschedule} testID="bc-reschedule" />}
        <Btn icon={Pencil} title={sent ? 'Sửa nội dung' : 'Sửa'} tone="giay" onPress={onEdit} testID="bc-edit" />
        <Btn icon={Trash2} title={sent ? 'Thu hồi' : 'Hủy lịch gửi'} tone="ghost" onPress={onRemove} testID={`bc-delete-${b.id}`} />
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------- hộp thư
type Folder = 'sent' | 'scheduled';
const FOLDERS: Array<{ id: Folder; label: string; icon: typeof Send }> = [{ id: 'sent', label: 'Đã gửi', icon: Send }, { id: 'scheduled', label: 'Đã hẹn giờ', icon: CalendarClock }];

export const BroadcastManager: React.FC<{ session: Session }> = ({ session }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 1180;
  const list = useLoad(() => api.broadcasts(session.token), [session.token], session.expired);
  const { busy, run } = useAction(session.expired);
  const [folder, setFolder] = useState<Folder>('sent');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [compose, setCompose] = useState<Broadcast | 'new' | null>(null);
  const [reschedule, setReschedule] = useState<Broadcast | null>(null);
  const [remove, setRemove] = useState<Broadcast | null>(null);
  const all = list.data ?? [];
  const inFolder = (f: Folder) => all.filter((b) => b.status === f);
  const term = q.trim().toLowerCase();
  const rows = inFolder(folder).filter((b) => !term || `${b.title} ${b.body} ${toOf(b)}`.toLowerCase().includes(term));
  // đã hẹn giờ: thư gửi sớm nhất đứng đầu; đã gửi: mới nhất đứng đầu (máy chủ đã xếp)
  const ordered = folder === 'scheduled' ? [...rows].sort((x, y) => Date.parse(x.send_at) - Date.parse(y.send_at)) : rows;
  const { shown, pager } = usePaged(ordered, `${folder}|${term}`);
  const selected = open ?? (wide ? shown[0]?.id ?? null : null);
  const current = all.find((b) => b.id === selected) ?? null;
  const mail = (b: Broadcast): MailItem => ({
    key: `b${b.id}`, kind: 'message', id: b.id, subject: b.title, to: toOf(b), snippet: b.body.replace(/\s+/g, ' '),
    date: b.status === 'sent' ? b.sent_at ?? b.send_at : b.send_at, read: b.status === 'sent' ? `${b.read ?? 0}/${b.recipients} đã đọc` : `Hẹn gửi ${vnLong(b.send_at)}`, scheduled: b.status !== 'sent',
  });
  const show = (b: Broadcast) => { list.reload(); setFolder(b.status === 'sent' ? 'sent' : 'scheduled'); setQ(''); setOpen(b.id); };
  const sendNow = async (b: Broadcast) => { const out = await run(() => api.updateBroadcast(session.token, b.id, { send_at: '' }), 'Đã gửi thông báo'); if (out) show(out); };
  const view = current ? (
    <NoticeView key={current.id} b={current} busy={busy} onBack={wide ? undefined : () => setOpen(null)} onEdit={() => setCompose(current)}
      onSendNow={() => { void sendNow(current); }} onReschedule={() => setReschedule(current)} onRemove={() => setRemove(current)} />
  ) : null;
  const role = session.user.role;
  return (
    <Page>
      <PageHeader title="Thông báo"
        subtitle={role === 'school_admin' ? 'Gửi thông báo như gửi thư tới cả trường, một khối hoặc một số lớp; gửi ngay hoặc hẹn ngày giờ gửi' : 'Gửi thông báo như gửi thư tới toàn hệ thống hoặc theo trường và vai trò; gửi ngay hoặc hẹn ngày giờ gửi'}
        actions={<Btn icon={PenSquare} title="Soạn thông báo" tone="son" size="sm" onPress={() => setCompose('new')} testID="bc-new" />} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="tablist">
        {FOLDERS.map((f) => {
          const on = folder === f.id;
          const n = inFolder(f.id).length;
          return (
            <Pressable key={f.id} onPress={() => { setFolder(f.id); setOpen(null); }} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={`${f.label}: ${n} thông báo`} testID={`bc-folder-${f.id}`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1,
                borderColor: on ? c.logoRed : c.adminLine, backgroundColor: on ? c.adminTint : pressed ? c.adminCanvas : c.the })}>
              <f.icon size={16} color={on ? c.logoRed : c.muc2} />
              <Txt f={on ? 'bold' : 'semibold'} size={14} color={on ? c.logoRed : c.muc}>{f.label}</Txt>
              <Txt f="bold" size={12} color={on ? c.logoRed : c.muc3}>{n}</Txt>
            </Pressable>
          );
        })}
      </View>
      <SearchFilterBar placeholder="Tìm theo tiêu đề, nội dung hoặc người nhận" value={q} onChange={setQ} searchId="bc-search" filters={[]} />
      <ErrorNote message={list.error} />
      {list.loading && !list.data ? <Spinner /> : (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ width: wide ? 420 : '100%', gap: 10 }}>
            <Card flat pad={0} style={{ borderRadius: 12, overflow: 'hidden' }} testID="bc-list">
              {shown.length ? shown.map((b) => <MailRow key={b.id} r={mail(b)} active={wide && b.id === selected} onPress={() => setOpen(b.id)} testID={`bc-row-${b.id}`} />) : (
                <View style={{ padding: 24, alignItems: 'center', gap: 8 }}>
                  <Inbox size={28} color={c.muc3} />
                  <Txt size={14} color={c.muc2} center>{term ? 'Không có thông báo nào khớp từ tìm' : folder === 'sent' ? 'Chưa gửi thông báo nào. Bấm “Soạn thông báo” để bắt đầu.' : 'Không có thông báo nào đang hẹn giờ.'}</Txt>
                </View>
              )}
            </Card>
            {pager}
          </View>
          {wide ? <Card flat pad={20} style={{ flex: 1, minWidth: 0, borderRadius: 12 }}>{view ?? <Txt size={14} color={c.muc3}>Chọn một thông báo để xem.</Txt>}</Card> : null}
        </View>
      )}
      {!wide && view && open !== null ? <Sheet open onClose={() => setOpen(null)} title={current?.status === 'sent' ? 'Thông báo đã gửi' : 'Thông báo hẹn giờ'} wide>{view}</Sheet> : null}
      {compose ? <NoticeCompose session={session} editing={compose === 'new' ? null : compose} onClose={() => setCompose(null)} onSaved={(b) => { setCompose(null); show(b); }} /> : null}
      {reschedule ? (
        <SchedulePicker title="Đổi giờ gửi" value={toVn(reschedule.send_at)} busy={busy} onClose={() => setReschedule(null)}
          onPick={async (v) => { const b = reschedule; const iso = fromVn(v); if (!iso) return; const out = await run(() => api.updateBroadcast(session.token, b.id, { send_at: iso }), `Đã đổi giờ gửi: ${vnLong(iso)}`); if (out) { setReschedule(null); show(out); } }} />
      ) : null}
      <ConfirmSheet open={Boolean(remove)} title={remove?.status === 'sent' ? 'Thu hồi thông báo?' : 'Hủy lịch gửi?'}
        message={remove?.status === 'sent' ? `Thông báo “${remove?.title}” sẽ bị xóa khỏi hộp thông báo của ${remove?.recipients} người đã nhận.` : `Thông báo “${remove?.title}” sẽ không được gửi nữa.`}
        confirmLabel={remove?.status === 'sent' ? 'Thu hồi' : 'Hủy lịch'} tone="son" busy={busy} onCancel={() => setRemove(null)}
        onConfirm={async () => { const b = remove!; if (await run(() => api.deleteBroadcast(session.token, b.id), b.status === 'sent' ? 'Đã thu hồi thông báo' : 'Đã hủy lịch gửi')) { setRemove(null); setOpen(null); list.reload(); } }} />
    </Page>
  );
};
