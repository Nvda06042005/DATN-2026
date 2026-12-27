/**
 * Vào lại tài khoản còn đăng nhập trên máy này (03/12/2026, người dùng: "back trang … hạn chế đăng xuất, đăng nhập vô là vẫn bên trong tài khoản").
 * /portal là nơi mọi nút "Vào học ngay" dẫn tới; trước đó trang này luôn hiện form đăng nhập dù phiên còn hạn.
 *   - Một tài khoản còn phiên: mở thẳng khu vực của tài khoản đó.
 *   - Nhiều tài khoản (máy dùng thử nhiều vai trò): chọn một tài khoản để vào tiếp.
 *   - Máy chủ đang khởi động lại: giữ phiên, tự nối lại; không bắt đăng nhập lại.
 * Luôn có "Dùng tài khoản khác" để mở form đăng nhập mà không làm mất phiên đang có. Vai trò và quyền vẫn do máy chủ xác nhận qua /api/auth/me.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import * as authApi from '@/api/authApi';
import { ApiError, errorMessage } from '@/api/client';
import { LoginHeading, LoginLayout } from '@/components/login-layout';
import { Avatar, Btn, Inset, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { SchoolRole } from '@/lib/school-portal';
import { schoolSessionPath } from '@/lib/school-session';
import { forgetToken, readToken, readTokenNow, signedOutHere } from '@/lib/storage';
import type { AuthUser } from '@/types/api';

const ROLE_NAME: Record<SchoolRole, string> = { student: 'Học sinh', teacher: 'Giáo viên', school_admin: 'Quản trị trường' };
const RETRY_MS = 5000;

type Account = { role: SchoolRole; token: string; user: AuthUser };
type State = { kind: 'checking' } | { kind: 'none' } | { kind: 'offline'; message: string } | { kind: 'ready'; accounts: Account[] };

/** Máy chủ chưa trả lời (khởi động lại, mất mạng) nhưng máy vẫn giữ phiên: chờ và tự nối lại */
export const SessionWaiting: React.FC<{ message: string; onRetry: () => void; signedIn?: boolean }> = ({ message, onRetry, signedIn = true }) => (
  <View testID="session-waiting" style={{ gap: 14, alignItems: 'center', maxWidth: 420, padding: 20 }}>
    <Spinner label="Đang nối lại với máy chủ…" />
    <Txt size={15} center>{signedIn ? 'Bạn vẫn đang đăng nhập. ' : ''}Trang sẽ tự mở khi máy chủ trả lời.</Txt>
    <Txt size={13} center>{message}</Txt>
    <Btn title="Thử lại ngay" tone="giay" size="sm" onPress={onRetry} testID="session-retry" style={{ alignSelf: 'center' }} />
  </View>
);

/** Đọc các phiên đã lưu của những vai trò được hỏi và xác nhận từng phiên với máy chủ */
export function useSavedAccounts(roles: readonly SchoolRole[]): State & { retry: () => void } {
  const key = roles.join();
  // web đọc được ngay: không có phiên nào thì form đăng nhập hiện liền, không nháy màn chờ
  const [state, setState] = useState<State>(() => (roles.some((r) => readTokenNow(r)) ? { kind: 'checking' } : { kind: 'none' }));
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  useEffect(() => {
    let live = true;
    void (async () => {
      const accounts: Account[] = [];
      let offline: string | null = null;
      for (const role of (key ? key.split(',') : []) as SchoolRole[]) {
        const token = await readToken(role);
        if (!token || signedOutHere(role)) continue; // tab này vừa bấm Đăng xuất vai trò đó: không tự mở lại tài khoản nhớ trên máy
        try {
          const user = await authApi.getMe(token);
          if (user.role === role) accounts.push({ role, token, user });
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) await forgetToken(role, token); // hết hạn, đã đổi mật khẩu hoặc bị khóa
          else offline = errorMessage(err);
        }
      }
      if (!live) return;
      setState(accounts.length ? { kind: 'ready', accounts } : offline ? { kind: 'offline', message: offline } : { kind: 'none' });
    })();
    return () => { live = false; };
  }, [key, attempt]);
  useEffect(() => {
    if (state.kind !== 'offline') return undefined;
    const t = setTimeout(retry, RETRY_MS);
    return () => clearTimeout(t);
  }, [state, retry]);
  return { ...state, retry };
}

/** Màn vào tiếp: một tài khoản thì tự mở, nhiều tài khoản thì chọn */
export const SavedAccounts: React.FC<{ state: Exclude<ReturnType<typeof useSavedAccounts>, { kind: 'none' }>; onOther: () => void }> = ({ state, onOther }) => {
  const router = useRouter();
  const { c } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState<SchoolRole | null>(null);
  const open = useCallback(async (a: Account) => {
    setOpening(a.role);
    setError(null);
    try { router.replace(await schoolSessionPath(a.token, a.user) as '/portal'); }
    catch (err) { setOpening(null); setError(errorMessage(err, 'Chưa mở được tài khoản này.')); }
  }, [router]);
  const accounts = state.kind === 'ready' ? state.accounts : [];
  const only = accounts.length === 1 ? accounts[0] : null;
  useEffect(() => { if (only) void open(only); }, [only?.token, open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <LoginLayout kind="school" subtitle="Cổng học tập" onHome={() => router.replace('/')}>
      {state.kind === 'offline' ? <SessionWaiting message={state.message} onRetry={state.retry} /> : state.kind === 'checking' ? (
        <Spinner label="Đang mở lại tài khoản của bạn…" />
      ) : (
        <>
          <LoginHeading title={only ? 'Vào tiếp' : 'Chọn tài khoản'} text={only ? `Bạn vẫn đang đăng nhập. Đang mở tài khoản ${only.user.full_name}…` : 'Các tài khoản đang đăng nhập trên máy này.'} testIDPrefix="saved" />
          {error ? <Inset style={{ backgroundColor: c.sonNhat }}><Txt size={14} color={c.sonChu} accessibilityRole="alert">{error}</Txt></Inset> : null}
          {accounts.map((a) => (
            <Pressable key={a.role} testID={`saved-account-${a.role}`} accessibilityRole="button" accessibilityLabel={`Vào tiếp tài khoản ${a.user.full_name}, ${ROLE_NAME[a.role]}`} disabled={opening !== null} onPress={() => { void open(a); }}
              style={({ pressed }) => ({ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, borderWidth: 1.5, borderColor: c.vien, backgroundColor: pressed ? c.dichNhat : c.the, opacity: opening && opening !== a.role ? 0.55 : 1 })}>
              <Avatar name={a.user.full_name} uri={a.user.avatar_url} size={42} />
              <View style={{ flex: 1 }}>
                <Txt f="bold" size={16} color={c.logoInk} numberOfLines={1}>{a.user.full_name}</Txt>
                <Txt size={13.5} color={c.muc2}>{ROLE_NAME[a.role]}</Txt>
              </View>
              {opening === a.role ? <Spinner label="Đang mở…" /> : <ChevronRight size={20} color={c.logoRed} />}
            </Pressable>
          ))}
        </>
      )}
      {state.kind !== 'offline' ? <Btn title="Dùng tài khoản khác" tone="ghost" size="sm" onPress={onOther} testID="saved-other" style={{ alignSelf: 'flex-start' }} /> : null}
    </LoginLayout>
  );
};
