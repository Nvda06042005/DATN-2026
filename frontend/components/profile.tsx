/**
 * Hồ sơ cá nhân dùng chung cho bốn vai trò (HK.HS.009/010, HK.GV.005/006, HK.QT.005, HK.AD.005): xem thông tin, trường, lớp và
 * tự sửa các trường vai trò được phép (máy chủ quyết định danh sách `editable`, mọi trường khác chỉ đọc).
 * `ProfileForm` không biết token: nhận hàm tải/lưu để dùng được cả trong Sheet của giáo viên, quản trị và hồ sơ của học sinh.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { ImagePlus, KeyRound, ShieldCheck, Trash2 } from 'lucide-react-native';
import { errorMessage, type PickedFile } from '@/api/client';
import * as platformApi from '@/api/platformApi';
import { ErrorNote, pickFile, StatusChip, useAction, useLoad } from '@/components/admin/kit';
import type { Session } from '@/components/auth';
import { Avatar, Btn, Card, Chip, Field, InfoNote, Inset, PhoneField, Segmented, Sheet, Spinner, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { AVATAR_MAX, AVATAR_ONLY_IMAGES, AVATAR_TYPES, isAvatarImage } from '@/lib/avatar';
import { phoneError } from '@/lib/phone';
import type { AuthUser, ProfileData, ProfilePatch } from '@/types/api';

type Editable = ProfileData['editable'][number];
const LABEL: Record<Editable, { label: string; hint?: string; multiline?: boolean }> = {
  full_name: { label: 'Họ và tên' },
  nickname: { label: 'Biệt danh' },
  email: { label: 'Email', hint: 'Dùng để nhận mã xác thực khi quên mật khẩu.' },
  // email phụ của quản trị viên (yêu cầu 13/11/2026): cùng email chính quản lý tài khoản
  recovery_email: { label: 'Email khôi phục', hint: 'Email phụ cùng quản lý tài khoản: khi quên mật khẩu, mã xác thực được gửi tới cả email chính và email này. Phải khác email chính.' },
  phone: { label: 'Số điện thoại' },
  avatar_url: { label: 'Ảnh đại diện' },
  bio: { label: 'Giới thiệu ngắn', multiline: true },
};
const ROLE_TEXT: Record<AuthUser['role'], string> = { student: 'Học sinh', teacher: 'Giáo viên', school_admin: 'Quản trị viên trường học', root_admin: 'Quản trị viên tổng' };

async function readAvatar(picked: PickedFile): Promise<{ data: string }> {
  if (!isAvatarImage(picked.mimeType, picked.name)) throw new Error(AVATAR_ONLY_IMAGES);
  const blob: Blob = (picked.file as Blob | undefined) ?? (await (await fetch(picked.uri)).blob());
  if (blob.size > AVATAR_MAX) throw new Error('Ảnh đại diện tối đa 1,5 MB. Hãy chọn ảnh nhỏ hơn.');
  const data = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Không đọc được ảnh.'));
    r.readAsDataURL(blob);
  });
  return { data };
}

export const ProfileForm: React.FC<{ load: () => Promise<ProfileData>; save: (patch: ProfilePatch) => Promise<ProfileData>; upload?: (img: { data: string }) => Promise<ProfileData>; onSaved?: (user: AuthUser) => void;
  /** trang học sinh (17/11/2026): ảnh có khung từ hòm báu thay ảnh mặc định, phần chọn ảnh nhân vật có sẵn đặt dưới khối ảnh */
  avatar?: React.ReactNode; extra?: React.ReactNode }> = ({ load, save, upload, onSaved, avatar, extra }) => {
  const { c } = useTheme();
  const toast = useToast();
  const [data, setData] = useState<ProfileData | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const apply = useCallback((p: ProfileData) => {
    setData(p);
    setForm(Object.fromEntries(p.editable.map((k) => [k, (p.user[k] as string | null) ?? ''])));
  }, []);
  useEffect(() => {
    load().then(apply).catch((e) => setError(errorMessage(e, 'Không tải được hồ sơ.')));
  }, [load, apply]);

  if (!data) return error ? <Inset style={{ backgroundColor: c.sonNhat }}><Txt color={c.sonChu} accessibilityRole="alert">{error}</Txt></Inset> : <Spinner label="Đang tải hồ sơ…" />;
  const { user, school, classes, editable } = data;
  // đổi hoặc xóa ảnh có hiệu lực ngay (không cần bấm Lưu hồ sơ) và giữ nguyên các ô chữ đang gõ dở
  const changeAvatar = async (action: () => Promise<ProfileData | null>) => {
    setAvatarBusy(true);
    setAvatarError(null);
    try {
      const next = await action();
      if (next) {
        setData(next);
        onSaved?.(next.user);
        toast(next.user.avatar_url ? 'Đã cập nhật ảnh đại diện' : 'Đã xóa ảnh đại diện');
      }
    } catch (e) {
      setAvatarError(errorMessage(e, 'Chưa đổi được ảnh đại diện.'));
    } finally {
      setAvatarBusy(false);
    }
  };
  const pickAvatar = () => changeAvatar(async () => {
    const picked = await pickFile(AVATAR_TYPES);
    return picked && upload ? upload(await readAvatar(picked)) : null;
  });
  const removeAvatar = () => changeAvatar(() => save({ avatar_url: null }));
  const textFields = editable.filter((k) => k !== 'avatar_url');
  const dirty = textFields.some((k) => (form[k] ?? '') !== ((user[k] as string | null) ?? ''));
  const info = (label: string, value: string | null | undefined) => (
    <View key={label} style={{ gap: 1, flexGrow: 1, flexBasis: 170, minWidth: 0 }}>
      <Txt f="bold" size={12} color={c.muc3}>{label}</Txt>
      <Txt size={14} selectable>{value || 'Chưa có'}</Txt>
    </View>
  );
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const patch: ProfilePatch = {};
      for (const k of textFields) if ((form[k] ?? '') !== ((user[k] as string | null) ?? '')) patch[k] = form[k].trim() === '' ? null : form[k].trim();
      const badPhone = typeof patch.phone === 'string' ? phoneError(patch.phone) : null;
      if (badPhone) { setError(badPhone); return; }
      const next = await save(patch);
      apply(next);
      onSaved?.(next.user);
      toast('Đã lưu hồ sơ');
    } catch (e) {
      setError(errorMessage(e, 'Không lưu được hồ sơ.'));
    } finally {
      setBusy(false);
    }
  };
  const avatarEditable = editable.includes('avatar_url') && Boolean(upload);
  const readOnlyStudent = user.role === 'student';
  return (
    <View testID="profile-form" style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {avatar ?? <Avatar name={user.full_name} uri={user.avatar_url} size={56} />}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt f="bold" size={17} numberOfLines={1}>{user.full_name}</Txt>
          <Txt size={12} color={c.muc2}>{ROLE_TEXT[user.role]}</Txt>
          {avatarEditable ? (
            <View testID="avatar-editor" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <Btn title={user.avatar_url ? 'Đổi ảnh' : 'Chọn ảnh'} label="Ảnh đại diện: chọn ảnh từ máy" icon={ImagePlus} tone="giay" size="sm" loading={avatarBusy} onPress={pickAvatar} testID="avatar-pick" />
              {user.avatar_url ? <Btn title="Xóa ảnh" icon={Trash2} tone="giay" size="sm" disabled={avatarBusy} onPress={removeAvatar} testID="avatar-remove" /> : null}
            </View>
          ) : null}
        </View>
      </View>
      {avatarEditable ? <Txt size={11} color={c.muc3}>Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF, tối đa 1,5 MB. Không nhận tệp Word, Excel, PowerPoint, PDF hay tệp khác.</Txt> : null}
      {avatarError ? <Txt size={13} f="semibold" color={c.sonChu} accessibilityRole="alert" testID="avatar-error">{avatarError}</Txt> : null}
      {extra}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8 }}>
        {info('Tên đăng nhập', user.username)}
        {user.user_code ? info('Mã người dùng', user.user_code) : null}
        {!editable.includes('full_name') ? info('Họ và tên', user.full_name) : null}
        {!editable.includes('email') ? info('Email', user.email) : null}
        {!editable.includes('phone') && user.role !== 'student' ? info('Số điện thoại', user.phone) : null}
        {school ? info('Trường', `${school.name} (${school.school_code})`) : null}
        {user.role === 'student' && user.grade ? info('Khối', `Khối ${user.grade}`) : null}
        {classes.length ? info(user.role === 'teacher' ? 'Lớp đang dạy' : 'Lớp đã tham gia', classes.map((k) => `${k.class_code} (${k.school_year})`).join(', ')) : null}
      </View>
      {error ? <Inset style={{ backgroundColor: c.sonNhat }}><Txt color={c.sonChu} accessibilityRole="alert">{error}</Txt></Inset> : null}
      {readOnlyStudent ? null : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {textFields.map((k) => {
              const meta = LABEL[k];
              return (
                <View key={k} style={{ flexGrow: 1, flexBasis: meta.multiline ? '100%' : 220, minWidth: 0 }}>
                  {k === 'phone'
                    ? <PhoneField label={meta.label} hint={'Đúng 10 chữ số, ví dụ 0901234567.'} value={form[k] ?? ''} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
                    : <Field label={meta.label} hint={meta.hint} value={form[k] ?? ''} onChangeText={(v) => setForm((f) => ({ ...f, [k]: v }))} autoCapitalize={k === 'email' || k === 'recovery_email' ? 'none' : 'sentences'}
                    keyboardType={k === 'email' || k === 'recovery_email' ? 'email-address' : 'default'} multiline={meta.multiline} numberOfLines={meta.multiline ? 3 : 1} inputStyle={meta.multiline ? { minHeight: 72, textAlignVertical: 'top' } : undefined} />}
                </View>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Btn title="Lưu hồ sơ" tone="ngoc" loading={busy} disabled={!dirty} onPress={submit} testID="profile-save" />
            {dirty ? <Btn title="Hoàn tác" tone="giay" disabled={busy} onPress={() => apply(data)} /> : null}
          </View>
        </>
      )}
      {(user.role === 'student' || user.role === 'teacher') && (
        <Txt size={12} color={c.muc3}>Họ tên, lớp và các thông tin do nhà trường quản lý chỉ quản trị viên sửa được.</Txt>
      )}
    </View>
  );
};

/** Hồ sơ trong một Sheet riêng (giáo viên, quản trị). Có phần bảo mật (quản trị) thì chia hai tab để hộp thấp và gọn; cả hai tab luôn được giữ nguyên nội dung đang gõ */
export const ProfileSheet: React.FC<{ onClose: () => void; load: () => Promise<ProfileData>; save: (patch: ProfilePatch) => Promise<ProfileData>; upload?: (img: { data: string }) => Promise<ProfileData>; onSaved?: (user: AuthUser) => void; children?: React.ReactNode; avatar?: React.ReactNode; extra?: React.ReactNode }> = ({ onClose, load, save, upload, onSaved, children, avatar, extra }) => {
  const [tab, setTab] = useState<'info' | 'security'>('info');
  return (
    <Sheet open onClose={onClose} title="Hồ sơ cá nhân" subtitle="Xem và cập nhật thông tin của bạn" panelStyle={{ maxWidth: 520 }}>
      <View style={{ gap: 14 }}>
        {children ? <Segmented<'info' | 'security'> label="Mục hồ sơ" value={tab} onChange={setTab} options={[{ value: 'info', label: 'Thông tin' }, { value: 'security', label: 'Đăng nhập và bảo mật' }]} /> : null}
        <View style={{ display: tab === 'info' ? 'flex' : 'none' }}><ProfileForm load={load} save={save} upload={upload} onSaved={onSaved} avatar={avatar} extra={extra} /></View>
        {children ? <View style={{ display: tab === 'security' ? 'flex' : 'none' }}>{children}</View> : null}
      </View>
    </Sheet>
  );
};

// ---------------------------------------------------------------------- Đăng nhập và bảo mật: xác thực hai lớp
/**
 * Tab "Đăng nhập và bảo mật" của Hồ sơ cá nhân. Trước 02/01/2027 chỉ quản trị có; người dùng gửi ảnh mục này của quản trị:
 * "Làm cho giáo viên và học sinh giống tương tự ảnh 2" nên giáo viên, học sinh cũng bật được (máy chủ TwoFactorService), lời khuyên theo vai trò.
 */
export const AccountSecurity: React.FC<{ session: Session }> = ({ session }) => {
  const { c } = useTheme();
  const st = useLoad(() => platformApi.twoFactor(session.token), [session.token, session.user.email], session.expired);
  const { busy, run } = useAction(session.expired);
  const [setup, setSetup] = useState<{ method: 'email' | 'totp'; secret?: string; qr?: string; sent_to?: string } | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  const [disable, setDisable] = useState(false);
  const [password, setPassword] = useState('');
  const d = st.data;
  const role = session.user.role;
  // giáo viên, học sinh mất cả thiết bị lẫn mã dự phòng thì quản trị trường tắt giúp (xem AccountSheet); tài khoản quản trị giữ lời cũ
  const advice = role === 'root_admin' || role === 'school_admin'
    ? 'Nên bật cho tài khoản quản trị. Nếu mất cả thiết bị lẫn mã dự phòng, quản trị tổng cấp 1 khác có thể đặt lại giúp bạn.'
    : role === 'student'
      ? 'Bật để giữ tài khoản an toàn: mỗi lần đăng nhập, em nhập thêm mã 6 chữ số sau mật khẩu. Nếu mất cả điện thoại lẫn mã dự phòng, em báo thầy cô để quản trị trường tắt giúp.'
      : 'Bật để giữ tài khoản an toàn: mỗi lần đăng nhập, bạn nhập thêm mã 6 chữ số sau mật khẩu. Nếu mất cả thiết bị lẫn mã dự phòng, quản trị trường có thể tắt giúp bạn.';
  const start = async (method: 'email' | 'totp') => { const r = await run(() => platformApi.twoFactorSetup(session.token, method)); if (r) { setSetup({ method, secret: r.secret, qr: r.qr, sent_to: r.sent_to }); setCode(''); } };
  const enable = async () => { const r = await run(() => platformApi.twoFactorEnable(session.token, code.trim()), 'Đã bật xác thực hai lớp'); if (r) { setCodes(r.backup_codes); setSetup(null); st.reload(); } };
  const off = async () => { if (await run(() => platformApi.twoFactorDisable(session.token, password, code.trim()), 'Đã tắt xác thực hai lớp')) { setDisable(false); setPassword(''); setCode(''); st.reload(); } };
  return (
    <View testID="profile-security" style={{ gap: 12 }}>
      <Txt f="bold" size={18} accessibilityRole="header">Đăng nhập và bảo mật</Txt>
      <ErrorNote message={st.error} />
      {st.loading && !d ? <Spinner /> : null}
      {d ? (
        <Card pad={16} style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <ShieldCheck size={22} color={d.enabled ? c.ngocChu : c.muc3} />
            <Txt f="bold" size={17}>Xác thực hai lớp</Txt>
            <StatusChip kind={d.enabled ? 'on' : 'muted'} text={d.enabled ? `Đang bật (${d.method === 'totp' ? 'ứng dụng xác thực' : 'mã qua email'})` : 'Chưa bật'} />
          </View>
          {d.enabled ? (
            <>
              <Txt size={14}>Còn <Txt f="bold" size={14}>{d.backup_codes_left}</Txt> mã dự phòng dùng một lần (dùng khi mất điện thoại hoặc không nhận được email).</Txt>
              <View style={{ flexDirection: 'row' }}><Btn icon={KeyRound} title="Tắt xác thực hai lớp" tone="giay" onPress={() => { setDisable(true); setCode(''); }} testID="2fa-disable" /></View>
            </>
          ) : (
            <>
              <InfoNote><Txt size={14}>{advice}</Txt></InfoNote>
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                <Btn title="Dùng ứng dụng xác thực (khuyên dùng)" tone="son" disabled={!d.totp_available} loading={busy} onPress={() => start('totp')} testID="2fa-totp" />
                <Btn title="Nhận mã qua email" tone="giay" disabled={!d.has_email} loading={busy} onPress={() => start('email')} testID="2fa-email" />
              </View>
              {!d.totp_available ? <Txt size={12} color={c.muc3}>Ứng dụng xác thực hiện chưa sẵn sàng. Bạn có thể chọn nhận mã qua email.</Txt> : null}
              {!d.has_email ? <Txt size={12} color={c.muc3}>Tài khoản chưa có email trong hồ sơ nên chưa dùng được mã qua email.</Txt> : null}
            </>
          )}
        </Card>
      ) : null}
      {setup ? (
        <Sheet open onClose={() => setSetup(null)} title={setup.method === 'totp' ? 'Thiết lập ứng dụng xác thực' : 'Xác nhận mã gửi qua email'}
          footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Btn title="Hủy" tone="giay" onPress={() => setSetup(null)} /><Btn title="Bật" tone="son" loading={busy} disabled={code.trim().length < 6} onPress={enable} testID="2fa-enable" /></View>}>
          <View style={{ gap: 12 }}>
            {setup.method === 'totp' ? (
              <>
                <Txt size={14}>1. Mở ứng dụng xác thực (Google Authenticator, Microsoft Authenticator, Authy…) và quét mã QR, hoặc nhập khóa bên dưới.</Txt>
                {setup.qr ? <View style={{ alignItems: 'center' }}><Image source={{ uri: setup.qr }} accessibilityLabel="Mã QR để thêm tài khoản vào ứng dụng xác thực" style={{ width: 200, height: 200 }} /></View> : null}
                <Txt f="bold" size={15} selectable style={{ letterSpacing: 2 }}>{setup.secret}</Txt>
                <Txt size={14}>2. Nhập mã 6 chữ số ứng dụng đang hiển thị để xác nhận.</Txt>
              </>
            ) : <Txt size={14}>Mã 6 chữ số đã được gửi tới {setup.sent_to}. Nhập mã (hiệu lực 5 phút) để bật.</Txt>}
            <Field label="Mã xác nhận" value={code} onChangeText={setCode} keyboardType="numeric" maxLength={8} autoCapitalize="none" nativeID="2fa-code" />
          </View>
        </Sheet>
      ) : null}
      {codes ? (
        <Sheet open onClose={() => setCodes(null)} title="Lưu mã dự phòng" footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Btn title="Tôi đã lưu" tone="son" onPress={() => setCodes(null)} testID="2fa-codes-done" /></View>}>
          <View style={{ gap: 12 }}>
            <InfoNote><Txt size={14}>Mỗi mã dùng được một lần khi không có mã xác thực. Mã chỉ hiện lúc này, hãy chép và cất nơi an toàn.</Txt></InfoNote>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{codes.map((x) => <Chip key={x} text={x} bg={c.the2} fg={c.muc} />)}</View>
          </View>
        </Sheet>
      ) : null}
      {disable ? (
        <Sheet open onClose={() => setDisable(false)} title="Tắt xác thực hai lớp"
          footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}><Btn title="Hủy" tone="giay" onPress={() => setDisable(false)} /><Btn title="Tắt" tone="son" loading={busy} disabled={!password || code.trim().length < 6} onPress={off} testID="2fa-disable-confirm" /></View>}>
          <View style={{ gap: 12 }}>
            <Field label="Mật khẩu hiện tại" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" nativeID="2fa-password" />
            <Field label="Mã xác thực hoặc mã dự phòng" value={code} onChangeText={setCode} autoCapitalize="none" nativeID="2fa-off-code" />
          </View>
        </Sheet>
      ) : null}
    </View>
  );
};
