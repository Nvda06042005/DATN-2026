/**
 * Tin nhắn của giáo viên (16/11/2026, migration 070–071): hộp thư như Gmail – Hộp thư đến và Đã gửi, danh sách thư, khung đọc thư.
 * Soạn thư: chọn người nhận cùng trường (quản trị viên trường, giáo viên, học sinh – chọn từng người), tiêu đề, nội dung, gửi kèm mã tham gia lớp.
 * Mọi người nhận được thông báo ở chuông / mục Thông báo; người gửi thấy ai đã đọc.
 * 27/12/2026: bỏ trang "Duyệt nội dung" của quản trị trường cùng việc chia sẻ nội dung vào kho trường và gửi duyệt đề kiểm tra (giáo viên tự tổ chức
 * phòng thi đấu trực tiếp có mã PIN); tin nhắn không còn đính kèm câu hỏi / bộ đề / hành trình. Migration 115 xóa hẳn yêu cầu chia sẻ, đề kiểm tra cũ và phần đính kèm của thư cũ.
 * 01/01/2027 (người dùng: "tin nhắn bên trang học sinh làm giống giáo viên"): phần chung của hộp thư (useMailbox, MailRow, InboxView, MessageView,
 * ComposeSheet) dùng cho cả trang học sinh (StudentInbox trong StudentClasses.tsx). Hộp thư đến có nút "Trả lời"; thư của học sinh ghi mã và lớp của em.
 * Học sinh chỉ chọn thầy cô (nhóm "Thầy cô của em" / "Tất cả thầy cô", tối đa 10 người), không gửi kèm mã lớp – máy chủ kiểm tra lại.
 * Giữ tên tệp và tên `ShareInbox` để không đổi chỗ dùng.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { ArrowLeft, CalendarClock, Check, Inbox, KeyRound, Mail, PenSquare, Reply, Send, Trash2, UserPlus, X } from 'lucide-react-native';
import * as api from '@/api/learningApi';
import * as classroom from '@/api/classroomApi';
import { ErrorNote, Page, PageHeader, SearchFilterBar, useAction, useLoad, usePaged, useDebounced } from '@/components/admin/kit';
import { AdminSelect } from '@/components/admin/AdminSelect';
import { FONT } from '@/constants/theme';
import { Checklist } from '@/components/admin/ClassPeople';
import type { Session } from '@/components/auth';
import { Avatar, Btn, Card, Field, Segmented, Sheet, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { ClassRow } from '@/types/classroom';
import type { InboxMessage, Recipient } from '@/types/learning';

export type Folder = 'inbox' | 'all';
export const FOLDERS: Array<{ id: Folder; label: string; icon: typeof Inbox }> = [
  { id: 'inbox', label: 'Hộp thư đến', icon: Inbox },
  { id: 'all', label: 'Đã gửi', icon: Send },
];
type RoleKey = 'school_admin' | 'teacher' | 'student';
const ROLE_TABS: Array<{ value: RoleKey; label: string }> = [{ value: 'school_admin', label: 'Quản trị trường' }, { value: 'teacher', label: 'Giáo viên' }, { value: 'student', label: 'Học sinh' }];
/** Học sinh chọn thầy cô nhận tin nhắn (01/01/2027): thầy cô đang dạy lớp của em, hoặc mọi thầy cô trong trường */
const STUDENT_TABS: Array<{ value: string; label: string }> = [{ value: 'mine', label: 'Thầy cô của em' }, { value: 'teacher', label: 'Tất cả thầy cô' }];
const ROLE_LABEL: Record<string, string> = { school_admin: 'Quản trị trường', teacher: 'Giáo viên', student: 'Học sinh' };
/** Mỗi tin nhắn của học sinh gửi tối đa 10 thầy cô (máy chủ kiểm tra lại) */
export const STUDENT_MAX_TO = 10;
/** Giờ:phút nếu là hôm nay, ngày/tháng nếu cùng năm, đủ ngày nếu khác năm (như danh sách thư của Gmail) */
export const mailDate = (iso: string) => {
  const d = new Date(iso), now = new Date();
  const opt = { timeZone: 'Asia/Ho_Chi_Minh' } as const;
  if (d.toLocaleDateString('vi-VN', opt) === now.toLocaleDateString('vi-VN', opt)) return d.toLocaleTimeString('vi-VN', { ...opt, hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('vi-VN', { ...opt, day: '2-digit', month: '2-digit', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
};
const fullDate = (iso: string) => new Date(iso).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Một dòng trong hộp thư: tin nhắn đã gửi hoặc tin nhắn đến (chưa đọc thì chữ đậm, nền nhạt; tin nhắn kèm mã lớp có biểu tượng chìa khóa;
 *  thông báo đã hẹn giờ của quản trị có biểu tượng lịch – PlatformComms, 01/01/2027) */
export interface MailItem { key: string; kind: 'message' | 'inbox'; id: number; subject: string; to: string; snippet: string; date: string; read: string | null; unread?: boolean; code?: boolean; scheduled?: boolean }

export const MailRow: React.FC<{ r: MailItem; active: boolean; onPress: () => void; testID?: string }> = ({ r, active, onPress, testID }) => {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`${r.unread ? 'Chưa đọc. ' : ''}${r.subject}, ${r.kind === 'inbox' ? 'từ' : 'gửi'} ${r.to}, ${mailDate(r.date)}${r.read && !r.unread ? `, ${r.read}` : ''}`} testID={testID ?? `mail-row-${r.key}`}
      style={({ pressed }) => ({
        flexDirection: 'row', gap: 12, paddingVertical: 12, paddingHorizontal: 14, minHeight: 72, borderBottomWidth: 1, borderBottomColor: c.adminLine,
        backgroundColor: active || r.unread ? c.adminTint : pressed ? c.adminCanvas : c.the, borderLeftWidth: 3, borderLeftColor: active ? c.logoRed : 'transparent',
      })}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: r.scheduled ? c.vangNhat : r.code ? c.sonNhat : c.thuyNhat, alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
        {r.scheduled ? <CalendarClock size={17} color={c.vangChu} /> : r.code ? <KeyRound size={17} color={c.sonChu} /> : <Mail size={18} color={c.thuyChu} />}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Txt f="bold" size={14} numberOfLines={1} style={{ flex: 1 }}>{r.kind === 'inbox' ? 'Từ' : 'Đến'}: {r.to}</Txt>
          <Txt size={12} color={c.muc3}>{mailDate(r.date)}</Txt>
        </View>
        <Txt f={r.unread ? 'heavy' : 'semibold'} size={14} numberOfLines={1}>{r.subject}</Txt>
        <Txt size={13} color={c.muc3} numberOfLines={1}>{r.snippet}</Txt>
        {r.read ? <Txt size={12} f={r.unread ? 'bold' : undefined} color={r.unread ? c.logoRed : c.muc2} style={{ marginTop: 4 }}>{r.read}</Txt> : null}
      </View>
    </Pressable>
  );
};

const Sender: React.FC<{ session: Session; to: React.ReactNode; date: string }> = ({ session, to, date }) => {
  const { c } = useTheme();
  const me = session.user;
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <Avatar name={me.full_name} size={40} uri={(me as { avatar_url?: string | null }).avatar_url ?? null} />
      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <Txt f="bold" size={14}>{me.full_name}{me.user_code ? <Txt size={13} color={c.muc3}>  ·  {me.user_code}</Txt> : null}</Txt>
        {to}
      </View>
      <Txt size={12} color={c.muc3} style={{ textAlign: 'right' }}>{fullDate(date)}</Txt>
    </View>
  );
};

/** Thư nháp mở sẵn: người nhận và tiêu đề (thư trả lời) */
export interface Draft { to: Recipient[]; subject: string }
/** Trả lời một tin nhắn đến: gửi lại đúng người gửi, tiêu đề "Trả lời: …" (không lặp tiền tố) */
export const replyDraft = (m: InboxMessage): Draft => ({
  to: m.sender_id ? [{ id: m.sender_id, full_name: m.sender ?? 'Người gửi', role: (m.sender_role ?? 'teacher') as Recipient['role'], role_label: ROLE_LABEL[m.sender_role ?? ''] ?? '', user_code: m.sender_code }] : [],
  subject: (/^trả lời:/i.test(m.subject) ? m.subject : `Trả lời: ${m.subject}`).slice(0, 150),
});

/** Khung đọc tin nhắn đến: người gửi (vai trò, lớp của học sinh), nội dung, mã lớp gửi kèm, nút Trả lời */
export const InboxView: React.FC<{ m: InboxMessage; onBack?: () => void; onReply?: () => void; codeCard?: React.ReactNode }> = ({ m, onBack, onReply, codeCard }) => {
  const { c } = useTheme();
  const who = [ROLE_LABEL[m.sender_role ?? ''], m.sender_role === 'student' && m.sender_classes ? `lớp ${m.sender_classes}` : null].filter(Boolean).join(' ');
  return (
    <View style={{ gap: 16 }} testID="mail-view">
      {onBack ? <Btn icon={ArrowLeft} title="Hộp thư" tone="ghost" size="sm" onPress={onBack} style={{ marginLeft: -10, alignSelf: 'flex-start' }} /> : null}
      <Txt f="bold" size={20} accessibilityRole="header" style={{ lineHeight: 28 }}>{m.subject}</Txt>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Avatar name={m.sender ?? 'Người gửi'} size={40} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt f="bold" size={14}>{m.sender ?? 'Người gửi'}{m.sender_code ? <Txt size={13} color={c.muc3}>  ·  {m.sender_code}</Txt> : null}</Txt>
          <Txt size={12} color={c.muc3}>{who ? `${who} · ` : ''}{fullDate(m.created_at)}</Txt>
        </View>
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: c.adminLine, paddingTop: 16 }}>
        {m.body ? <Txt size={15} style={{ lineHeight: 24 }} selectable>{m.body}</Txt> : <Txt size={14} color={c.muc3} style={{ fontStyle: 'italic' }}>(Tin nhắn không có nội dung)</Txt>}
      </View>
      {codeCard ?? (m.class_id && m.join_code ? <Card flat pad={12} style={{ gap: 4, borderRadius: 10 }}><Txt size={13} color={c.muc2}>Mã tham gia lớp {m.class_name}</Txt><Txt f="bold" size={18} selectable>{m.join_code}</Txt></Card> : null)}
      {onReply && m.sender_id ? <Btn icon={Reply} title="Trả lời" tone="giay" onPress={onReply} style={{ alignSelf: 'flex-start' }} testID="mail-reply" /> : null}
    </View>
  );
};
/** Khung đọc một thư đã gửi (migration 070): người nhận (đã đọc / chưa đọc), nội dung, mã lớp gửi kèm */
export const MessageView: React.FC<{ session: Session; id: number; onBack?: () => void }> = ({ session, id, onBack }) => {
  const { c } = useTheme();
  const detail = useLoad(() => api.getMessage(session.token, id), [session.token, id], session.expired);
  const d = detail.data;
  if (detail.loading && !d) return <Spinner />;
  if (!d) return <ErrorNote message={detail.error} />;
  const read = d.recipients.filter((r) => r.read_at).length;
  return (
    <View style={{ gap: 16 }} testID="mail-view">
      {onBack ? <Btn icon={ArrowLeft} title="Hộp thư" tone="ghost" size="sm" onPress={onBack} style={{ marginLeft: -10, alignSelf: 'flex-start' }} /> : null}
      <Txt f="bold" size={20} accessibilityRole="header" style={{ lineHeight: 28 }}>{d.subject}</Txt>
      <Sender session={session} date={d.created_at} to={
        <View style={{ gap: 6 }}>
          <Txt size={13} color={c.muc2}>đến {d.recipients.length} người · {read} đã đọc</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} testID="mail-recipients">
            {d.recipients.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: r.read_at ? c.mocNhat : c.adminCanvas }}>
                {r.read_at ? <Check size={12} color={c.mocChu} /> : null}
                <Txt size={12} f="semibold" color={r.read_at ? c.mocChu : c.muc}>{r.full_name}</Txt>
                <Txt size={11} color={c.muc3}>· {r.read_at ? 'Đã đọc' : r.role_label}</Txt>
              </View>
            ))}
          </View>
        </View>
      } />
      <View style={{ borderTopWidth: 1, borderTopColor: c.adminLine, paddingTop: 16 }}>
        {d.body ? <Txt size={15} style={{ lineHeight: 24 }} selectable>{d.body}</Txt> : <Txt size={14} color={c.muc3} style={{ fontStyle: 'italic' }}>(Thư không có nội dung)</Txt>}
      </View>
      {d.class_id && d.join_code ? <Card flat pad={12} style={{ gap: 4, borderRadius: 10 }}><Txt size={13} color={c.muc2}>Mã tham gia lớp {d.class_name}</Txt><Txt f="bold" size={18} selectable>{d.join_code}</Txt></Card> : null}
    </View>
  );
};

/** Chọn người nhận cùng trường: quản trị viên trường, giáo viên, học sinh (tìm theo tên / mã, chọn từng người hoặc cả danh sách đang hiện).
 *  Học sinh (01/01/2027): chỉ thầy cô – "Thầy cô của em" (dạy lớp của em) hoặc "Tất cả thầy cô", tối đa 10 người */
const RecipientPicker: React.FC<{ session: Session; value: Recipient[]; onClose: () => void; onDone: (list: Recipient[]) => void; student?: boolean }> = ({ session, value, onClose, onDone, student = false }) => {
  const { c } = useTheme();
  const [role, setRole] = useState<string>(student ? 'mine' : 'school_admin');
  const [q, setQ] = useState('');
  const term = useDebounced(q.trim(), 300);
  const list = useLoad(() => api.messageRecipients(session.token, { role, q: term }), [session.token, role, term], session.expired);
  const [picked, setPicked] = useState<Recipient[]>(value);
  const [full, setFull] = useState(false);
  const rows = list.data ?? [];
  const ids = picked.map((p) => p.id);
  const sub = (r: Recipient) => (student ? (r.classes ? `Dạy lớp ${r.classes}` : 'Giáo viên')
    : [r.user_code, r.classes ? `Lớp ${r.classes}` : null].filter(Boolean).join(' · ') || r.role_label);
  return (
    <Sheet open onClose={onClose} title={student ? 'Chọn thầy cô' : 'Chọn người nhận'} wide
      footer={<View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Txt size={13} color={c.muc2} style={{ flex: 1 }}>{student ? `Đã chọn ${picked.length}/${STUDENT_MAX_TO} thầy cô` : `Đã chọn ${picked.length} người`}</Txt><Btn title="Hủy" tone="giay" onPress={onClose} /><Btn icon={Check} title="Xong" tone="son" onPress={() => onDone(picked)} testID="recipients-done" /></View>}>
      <View style={{ gap: 12 }} testID="recipient-picker">
        {student ? <Segmented<string> label="Nhóm thầy cô" value={role} onChange={setRole} options={STUDENT_TABS} />
          : <Segmented<string> label="Nhóm người nhận" value={role} onChange={setRole} options={ROLE_TABS} />}
        <Field label={student ? 'Tìm theo họ tên thầy cô' : 'Tìm theo họ tên hoặc mã'} value={q} onChangeText={setQ} testID="recipient-search" />
        {full ? <Txt size={13} f="semibold" color={c.logoRed} testID="recipient-full">Mỗi tin nhắn em gửi tối đa {STUDENT_MAX_TO} thầy cô.</Txt> : null}
        <ErrorNote message={list.error} />
        {list.loading && !list.data ? <Spinner /> : null}
        {list.data ? (
          <Checklist items={rows.map((r) => ({ id: r.id, label: r.full_name, sub: sub(r) }))}
            value={ids.filter((id) => rows.some((r) => r.id === id))}
            onChange={(next) => {
              const merged = [...picked.filter((p) => !rows.some((r) => r.id === p.id)), ...rows.filter((r) => next.includes(r.id))];
              if (student && merged.length > STUDENT_MAX_TO) { setFull(true); return; }
              setFull(false);
              setPicked(merged);
            }}
            empty={student && role === 'mine' && !term ? 'Lớp của em chưa có thầy cô phụ trách. Em chọn "Tất cả thầy cô" để tìm thầy cô nhé.' : 'Không có ai phù hợp'} />
        ) : null}
      </View>
    </Sheet>
  );
};

/** Thư mới theo cấu trúc Gmail: Đến (chọn người nhận), Tiêu đề, nội dung, mã lớp gửi kèm; chân hộp: Gửi, Hủy.
 *  `initial`: thư trả lời mở sẵn người nhận và tiêu đề. Học sinh: chỉ chọn thầy cô, không có ô mã lớp */
export const ComposeSheet: React.FC<{ session: Session; onClose: () => void; onSent: (id: number) => void; initial?: Draft; student?: boolean }> = ({ session, onClose, onSent, initial, student = false }) => {
  const { c } = useTheme();
  const [to, setTo] = useState<Recipient[]>(initial?.to ?? []);
  const [choosing, setChoosing] = useState(false);
  const [subject, setSubject] = useState(initial?.subject ?? '');
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const { busy, run } = useAction(session.expired);
  // gửi kèm mã tham gia lớp (migration 071): học sinh mở tin nhắn thấy mã và nút vào lớp. Học sinh không gửi kèm mã nên không tải danh sách lớp
  const myClasses = useLoad<ClassRow[]>(() => (student ? Promise.resolve([]) : classroom.teacherClasses(session.token)), [session.token, student], session.expired);
  const [classId, setClassId] = useState('');
  const send = async () => {
    setProblem(null);
    if (!to.length) { setProblem(student ? 'Em hãy chọn thầy cô nhận tin nhắn.' : 'Hãy chọn người nhận.'); return; }
    if (!subject.trim()) { setProblem(student ? 'Em hãy nhập tiêu đề.' : 'Hãy nhập tiêu đề.'); return; }
    const res = await run(() => api.sendMessage(session.token, { recipient_ids: to.map((r) => r.id), subject: subject.trim(), body: message.trim() || undefined, ...(classId ? { class_id: Number(classId) } : {}) }), 'Đã gửi tin nhắn');
    if (res) onSent(res.id);
  };
  const line = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10, borderBottomWidth: 1, borderBottomColor: c.adminLine, paddingVertical: 10, minHeight: 48 };
  return (
    <Sheet open onClose={onClose} title={initial?.to.length ? 'Trả lời' : student ? 'Tin nhắn mới' : 'Thư mới'} icon={<PenSquare size={20} color={c.logoRed} />} wide
      footer={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Btn icon={Send} title="Gửi" tone="son" loading={busy} onPress={() => { void send(); }} testID="compose-send" />
          <View style={{ flex: 1 }} />
          <Btn icon={Trash2} label="Hủy thư nháp" title="Hủy" tone="ghost" onPress={onClose} testID="compose-discard" />
        </View>
      }>
      <View style={{ gap: 4 }} testID="compose-sheet">
        <View style={[line, { alignItems: 'flex-start' }]}>
          <Txt f="bold" size={14} color={c.muc2} style={{ width: 72, paddingTop: 6 }}>Đến</Txt>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }} testID="compose-to">
            {to.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 10, paddingRight: 4, paddingVertical: 2, borderRadius: 999, backgroundColor: c.adminTint }}>
                <Txt size={13} f="semibold">{r.full_name}</Txt>
                <Txt size={11} color={c.muc3}>· {r.role_label}</Txt>
                <Btn icon={X} label={`Bỏ ${r.full_name}`} tone="ghost" size="sm" onPress={() => setTo((old) => old.filter((x) => x.id !== r.id))} />
              </View>
            ))}
            <Btn icon={UserPlus} title={to.length ? 'Thêm' : student ? 'Chọn thầy cô' : 'Chọn người nhận'} tone="giay" size="sm" onPress={() => setChoosing(true)} testID="compose-pick-recipients" />
          </View>
        </View>
        <View style={line}>
          <Txt f="bold" size={14} color={c.muc2} style={{ width: 72 }}>Tiêu đề</Txt>
          <TextInput value={subject} onChangeText={setSubject} maxLength={150} accessibilityLabel="Tiêu đề" testID="compose-subject"
            style={[{ flex: 1, fontSize: 15, color: c.muc, paddingVertical: 6, fontFamily: FONT.semibold }, { outlineStyle: 'none' } as object]} />
        </View>
        <TextInput value={message} onChangeText={setMessage} multiline maxLength={2000} accessibilityLabel="Nội dung thư" testID="compose-message"
          placeholder={student ? 'Em viết lời nhắn hoặc câu hỏi cho thầy cô…' : undefined} placeholderTextColor={c.muc3}
          style={[{ minHeight: 200, fontSize: 15, lineHeight: 24, color: c.muc, paddingVertical: 12, textAlignVertical: 'top', fontFamily: FONT.body }, { outlineStyle: 'none' } as object]} />
        <Txt size={12} color={c.muc3} style={{ textAlign: 'right' }}>{message.length}/2000</Txt>
        {student ? null : (
          <AdminSelect label="Gửi kèm mã tham gia lớp" value={classId} testID="compose-class"
            onChange={(v) => { setClassId(v); const k = (myClasses.data ?? []).find((x) => String(x.id) === v); if (k?.join_code) { if (!subject.trim()) setSubject(`Mã tham gia lớp ${k.name}`); setMessage((m) => (m.includes(k.join_code!) ? m : `${m.trim() ? `${m.trim()}\n\n` : ''}Mã tham gia lớp ${k.name}: ${k.join_code}`)); } }}
            options={[{ value: '', label: 'Không gửi mã lớp' }, ...(myClasses.data ?? []).filter((k) => k.is_active).map((k) => ({ value: String(k.id), label: `Lớp ${k.name} · ${k.join_code ?? ''}` }))]} />
        )}
        <ErrorNote message={problem} />
      </View>
      {choosing ? <RecipientPicker session={session} value={to} student={student} onClose={() => setChoosing(false)} onDone={(list) => { setTo(list); setChoosing(false); }} /> : null}
    </Sheet>
  );
};

/** Trạng thái chung của hộp thư giáo viên và học sinh (01/01/2027): hai thư mục, tìm, phân trang, thư đang mở (tự đánh dấu đã đọc), thư nháp.
 *  `autoOpen`: màn rộng mở sẵn thư đầu danh sách (giáo viên); học sinh tự bấm mở để tin nhắn mới không bị đánh dấu đã đọc khi em chưa xem */
export function useMailbox(session: Session, opts: { start: Folder; wide: boolean; autoOpen: boolean; onRead?: () => void }) {
  const messages = useLoad(() => api.sentMessages(session.token), [session.token], session.expired);
  const incoming = useLoad(() => api.messageInbox(session.token), [session.token], session.expired);
  const [folder, setFolder] = useState<Folder>(opts.start);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const onRead = useRef(opts.onRead);
  onRead.current = opts.onRead;
  const sent: MailItem[] = useMemo(() => (messages.data ?? []).map((m): MailItem => ({
    key: `m${m.id}`, kind: 'message', id: m.id, subject: m.subject, to: m.names ? `${m.names}${m.recipients > 4 ? ` và ${m.recipients - 4} người khác` : ''}` : `${m.recipients} người`,
    snippet: (m.body ?? 'Thư không có nội dung').replace(/\s+/g, ' '), date: m.created_at, read: `${m.read}/${m.recipients} đã đọc`, code: Boolean(m.class_id),
  })), [messages.data]);
  const received: MailItem[] = useMemo(() => (incoming.data ?? []).map((m): MailItem => ({
    key: `i${m.id}`, kind: 'inbox', id: m.id, subject: m.subject, to: m.sender ?? 'Người gửi',
    snippet: (m.body ?? '').replace(/\s+/g, ' ') || (m.class_id ? `Mã tham gia lớp ${m.class_name ?? ''}` : ''), date: m.created_at,
    read: m.read_at ? null : 'Chưa đọc', unread: !m.read_at, code: Boolean(m.class_id && m.join_code),
  })), [incoming.data]);
  const term = q.trim().toLowerCase();
  const rows = (folder === 'inbox' ? received : sent).filter((r) => !term || `${r.subject} ${r.to} ${r.snippet}`.toLowerCase().includes(term));
  const { shown, pager, pages } = usePaged(rows, `${folder}|${term}`);
  const count = (f: Folder) => (f === 'inbox' ? received.filter((r) => r.unread).length : sent.length);
  const selected = open ?? (opts.wide && opts.autoOpen ? shown[0]?.key ?? null : null);
  const current = [...sent, ...received].find((r) => r.key === selected) ?? null;
  const inboxMsg = current?.kind === 'inbox' ? (incoming.data ?? []).find((m) => m.id === current.id) ?? null : null;
  useEffect(() => {
    if (inboxMsg && !inboxMsg.read_at) api.readMessage(session.token, inboxMsg.id).then(() => { incoming.reload(); onRead.current?.(); }).catch(() => undefined);
  }, [inboxMsg?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return {
    folder, pick: (f: Folder) => { setFolder(f); setOpen(null); }, q, setQ, term, open, setOpen, sent, received, shown, pager, pages, count, selected, current, inboxMsg,
    loading: folder === 'inbox' ? incoming.loading && !incoming.data : messages.loading && !messages.data,
    error: folder === 'inbox' ? incoming.error : messages.error,
    draft, compose: (d?: Draft) => setDraft(d ?? { to: [], subject: '' }), closeCompose: () => setDraft(null),
    /** Gửi xong: đóng hộp soạn, mở thư vừa gửi trong "Đã gửi" */
    afterSent: (id: number) => { setDraft(null); setFolder('all'); messages.reload(); setOpen(`m${id}`); },
  };
}

const SentMailbox: React.FC<{ session: Session }> = ({ session }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 1180;
  const box = useMailbox(session, { start: 'all', wide, autoOpen: true });
  const { folder, current, inboxMsg, shown, selected } = box;
  const view = inboxMsg ? <InboxView key={current!.key} m={inboxMsg} onBack={wide ? undefined : () => box.setOpen(null)} onReply={() => box.compose(replyDraft(inboxMsg))} />
    : current ? <MessageView key={current.key} session={session} id={current.id} onBack={wide ? undefined : () => box.setOpen(null)} /> : null;
  return (
    <Page>
      <PageHeader title="Tin nhắn" actions={<Btn icon={PenSquare} title="Soạn thư" tone="son" size="sm" onPress={() => box.compose()} testID="share-compose" />} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="tablist">
        {FOLDERS.map((f) => {
          const on = folder === f.id;
          return (
            <Pressable key={f.id} onPress={() => box.pick(f.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${f.label}: ${box.count(f.id)} ${f.id === 'inbox' ? 'thư chưa đọc' : 'thư'}`} testID={`mail-folder-${f.id}`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1,
                borderColor: on ? c.logoRed : c.adminLine, backgroundColor: on ? c.adminTint : pressed ? c.adminCanvas : c.the })}>
              <f.icon size={16} color={on ? c.logoRed : c.muc2} />
              <Txt f={on ? 'bold' : 'semibold'} size={14} color={on ? c.logoRed : c.muc}>{f.label}</Txt>
              <Txt f="bold" size={12} color={on ? c.logoRed : c.muc3}>{box.count(f.id)}</Txt>
            </Pressable>
          );
        })}
      </View>
      <SearchFilterBar placeholder="Tìm theo tiêu đề, người gửi hoặc người nhận" value={box.q} onChange={box.setQ} searchId="share-search" filters={[]} />
      <ErrorNote message={box.error} />
      {box.loading ? <Spinner /> : (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ width: wide ? 420 : '100%', gap: 10 }}>
            <Card flat pad={0} style={{ borderRadius: 12, overflow: 'hidden' }} testID="mail-list">
              {shown.length ? shown.map((r) => <MailRow key={r.key} r={r} active={wide && r.key === selected} onPress={() => box.setOpen(r.key)} />) : (
                <View style={{ padding: 24, alignItems: 'center', gap: 8 }}>
                  <Inbox size={28} color={c.muc3} />
                  <Txt size={14} color={c.muc2} center>{box.term ? 'Không có thư nào khớp từ tìm' : folder === 'inbox' ? 'Chưa có tin nhắn đến.' : 'Chưa gửi tin nhắn nào.'}</Txt>
                </View>
              )}
            </Card>
            {box.pager}
          </View>
          {wide ? <Card flat pad={20} style={{ flex: 1, minWidth: 0, borderRadius: 12 }}>{view ?? <Txt size={14} color={c.muc3}>Chọn một thư để đọc.</Txt>}</Card> : null}
        </View>
      )}
      {!wide && view ? <Sheet open onClose={() => box.setOpen(null)} title={current?.kind === 'inbox' ? 'Tin nhắn đến' : 'Thư đã gửi'} wide>{view}</Sheet> : null}
      {box.draft ? <ComposeSheet session={session} initial={box.draft} onClose={box.closeCompose} onSent={box.afterSent} /> : null}
    </Page>
  );
};

/** Hộp thư "Tin nhắn" của giáo viên (27/12/2026: quản trị trường không còn trang "Duyệt nội dung") */
export const ShareInbox: React.FC<{ session: Session }> = ({ session }) => (session.user.role === 'teacher' ? <SentMailbox session={session} /> : null);
