/**
 * Lưu phiên đăng nhập: trên điện thoại dùng kho bảo mật của hệ điều hành (Keychain / Keystore qua expo-secure-store),
 * trên web dùng localStorage. Mỗi trang (học sinh, giáo viên, quản trị) giữ một phiên riêng.
 *
 * Web, từ 27/12/2026 (người dùng: "1 tab đăng xuất thì tab nếu nhân đôi cũng không có được đăng xuất theo"): mỗi tab giữ bản phiên
 * riêng trong sessionStorage; localStorage là phiên nhớ trên máy, chỉ để tab mới mở vào thẳng tài khoản. Đăng nhập, đăng xuất ở một
 * tab không đổi tab khác đang đăng nhập. Khi đăng xuất, máy chủ chỉ thu hồi phiên nếu không còn tab nào khác đang dùng phiên đó
 * (mỗi tab ghi một mục "donga_tab_…" chỉ có dấu vân tay của phiên và thời điểm, không có token).
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { Portal } from '@/types/api';
import { forgetVerifiedUser } from '@/lib/verified-session';

const WEB = Platform.OS === 'web';
const tokenKey = (portal: Portal, schoolCode?: string) => `donga_token_${portal}${schoolCode ? `_school_${schoolCode}` : ''}`;
const signedOutKey = (portal: Portal, schoolCode?: string) => `donga_signed_out_${portal}${schoolCode ? `_school_${schoolCode}` : ''}`;

const webStore = (kind: 'local' | 'session'): Storage | null => {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null; // trình duyệt chặn lưu trữ: phiên chỉ còn tới khi tải lại trang
  }
};

export async function readToken(portal: Portal, schoolCode?: string): Promise<string | null> {
  try {
    if (WEB) return readTokenNow(portal, schoolCode);
    return await SecureStore.getItemAsync(tokenKey(portal, schoolCode));
  } catch {
    return null;
  }
}

/** Đọc tức thì trên web: phiên của tab này, tab chưa có thì phiên nhớ trên máy. Chỉ dùng kèm user đã được API xác minh. */
export function readTokenNow(portal: Portal, schoolCode?: string): string | null {
  if (!WEB) return null;
  const key = tokenKey(portal, schoolCode);
  try { return webStore('session')?.getItem(key) ?? webStore('local')?.getItem(key) ?? null; }
  catch { return null; }
}

/** Phiên riêng của tab này trên web (null khi tab chưa đăng nhập vai trò / trường này) */
export function tabToken(portal: Portal, schoolCode?: string): string | null {
  if (!WEB) return null;
  try { return webStore('session')?.getItem(tokenKey(portal, schoolCode)) ?? null; }
  catch { return null; }
}

/** Đăng nhập (token) hoặc xóa hẳn (null): ghi cho tab này và phiên nhớ trên máy */
export async function saveToken(portal: Portal, token: string | null, schoolCode?: string): Promise<void> {
  try {
    const previous = await readToken(portal, schoolCode);
    if (previous && previous !== token) forgetVerifiedUser(previous);
    const key = tokenKey(portal, schoolCode);
    if (WEB) {
      for (const store of [webStore('session'), webStore('local')]) {
        if (token) store?.setItem(key, token);
        else store?.removeItem(key);
      }
      if (token) webStore('session')?.removeItem(signedOutKey(portal, schoolCode)); // đăng nhập ở tab này: bỏ dấu "vừa đăng xuất"
    } else if (token) await SecureStore.setItemAsync(key, token);
    else await SecureStore.deleteItemAsync(key);
  } catch {
    // Không lưu được: người dùng đăng nhập lại ở lần mở sau
  }
}

/** Tab vào bằng phiên nhớ trên máy (đã được /me xác minh) giữ một bản riêng, để đăng nhập / đăng xuất ở tab khác không đổi tab này */
export function keepInTab(portal: Portal, token: string, schoolCode?: string): void {
  if (!WEB) return;
  try { webStore('session')?.setItem(tokenKey(portal, schoolCode), token); }
  catch { /* trình duyệt chặn lưu trữ */ }
}

/** Bỏ đúng phiên này: khỏi tab này, và khỏi phiên nhớ trên máy nếu đó cũng là phiên này; bản riêng của tab khác giữ nguyên */
export async function forgetToken(portal: Portal, token: string, schoolCode?: string): Promise<void> {
  forgetVerifiedUser(token);
  const key = tokenKey(portal, schoolCode);
  try {
    if (WEB) {
      for (const store of [webStore('session'), webStore('local')]) if (store?.getItem(key) === token) store.removeItem(key);
    } else if (await SecureStore.getItemAsync(key) === token) await SecureStore.deleteItemAsync(key);
  } catch {
    // bỏ qua
  }
}

/** Tab vừa bấm Đăng xuất (web): không tự vào lại bằng phiên nhớ trên máy (vd: tài khoản khác đang đăng nhập ở tab khác) cho tới khi đăng nhập ở chính tab này */
export function markSignedOut(portal: Portal, schoolCode?: string): void {
  if (!WEB) return;
  try { webStore('session')?.setItem(signedOutKey(portal, schoolCode), '1'); }
  catch { /* trình duyệt chặn lưu trữ */ }
}

export function signedOutHere(portal: Portal, schoolCode?: string): boolean {
  if (!WEB) return false;
  try { return webStore('session')?.getItem(signedOutKey(portal, schoolCode)) === '1'; }
  catch { return false; }
}

// ---------------------------------------------------------------- các tab đang dùng phiên (web)
const TAB_PREFIX = 'donga_tab_';
/** Mục không được làm mới quá 7 ngày (tab đã đóng mà trình duyệt không báo) thì bỏ qua và xóa */
const TAB_TTL_MS = 7 * 24 * 60 * 60_000;
const tabId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const inUse = new Map<string, number>();

/** Dấu vân tay ngắn của token (FNV-1a 32 bit): đủ để các tab so với nhau, không ghi token thật */
const fingerprint = (token: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < token.length; i++) { h ^= token.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
};

function writeTabEntry(): void {
  const store = webStore('local');
  try {
    if (inUse.size) store?.setItem(TAB_PREFIX + tabId, JSON.stringify({ p: [...inUse.keys()], at: Date.now() }));
    else store?.removeItem(TAB_PREFIX + tabId);
  } catch {
    // bỏ qua
  }
}

/** Trang đang đăng nhập báo tab dùng phiên này; trả về hàm báo thôi dùng (đăng xuất, rời trang) */
export function markTabUse(token: string): () => void {
  if (!WEB) return () => undefined;
  const p = fingerprint(token);
  inUse.set(p, (inUse.get(p) ?? 0) + 1);
  writeTabEntry();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const n = (inUse.get(p) ?? 1) - 1;
    if (n > 0) inUse.set(p, n);
    else inUse.delete(p);
    writeTabEntry();
  };
}

/** Còn tab khác (tab nhân đôi, tab mở thêm) đang dùng phiên này không: có thì đăng xuất chỉ áp dụng cho tab hiện tại */
export function otherTabUses(token: string): boolean {
  const store = WEB ? webStore('local') : null;
  if (!store) return false;
  const p = fingerprint(token);
  const now = Date.now();
  let found = false;
  try {
    for (let i = store.length - 1; i >= 0; i--) {
      const key = store.key(i);
      if (!key || !key.startsWith(TAB_PREFIX) || key === TAB_PREFIX + tabId) continue;
      let entry: { p?: unknown; at?: unknown } | null = null;
      try { entry = JSON.parse(store.getItem(key) ?? 'null'); } catch { entry = null; }
      if (!entry || typeof entry.at !== 'number' || now - entry.at > TAB_TTL_MS) { store.removeItem(key); continue; }
      if (Array.isArray(entry.p) && entry.p.includes(p)) found = true;
    }
  } catch {
    // bỏ qua
  }
  return found;
}

if (WEB && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  // đóng tab, tải lại, rời trang: bỏ mục của tab (trang còn trong bộ nhớ đệm để quay lại thì giữ)
  window.addEventListener('pagehide', (event) => {
    if (!(event as PageTransitionEvent).persisted && inUse.size) { inUse.clear(); writeTabEntry(); }
  });
  // tab hiện lại: ghi lại thời điểm, để mục của tab mở lâu không bị coi là cũ
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && inUse.size) writeTabEntry(); });
}

/** Phòng thi đấu đang chơi (chỉ trên web): tải lại trang vẫn vào lại được */
const LIVE_ROOM_KEY = 'donga_live_room';
let memoryRoom: string | null = null;

export const rememberLiveRoom = (pin: string | null) => {
  memoryRoom = pin;
  const store = Platform.OS === 'web' ? webStore('session') : null;
  try {
    if (pin) store?.setItem(LIVE_ROOM_KEY, pin);
    else store?.removeItem(LIVE_ROOM_KEY);
  } catch {
    // bỏ qua
  }
};

export const readLiveRoom = (): string | null => {
  if (Platform.OS !== 'web') return memoryRoom;
  try {
    return webStore('session')?.getItem(LIVE_ROOM_KEY) ?? memoryRoom;
  } catch {
    return memoryRoom;
  }
};
