/**
 * Thông báo ngắn của trang học sinh (07/12/2026, người dùng: "thông báo nổi giữa màn hình quá xấu, tôi muốn nó được lưu ở chuông").
 * Mỗi thông báo được giữ trên máy này theo từng tài khoản (chỉ có nội dung, không có token), tối đa 30 mục mới nhất; chuông (NoticeCenter) xếp chung với thông báo của máy chủ.
 * Thông báo trùng nội dung thì đưa lên đầu thay vì thêm dòng mới, nên bấm nhiều lần vào một ô khóa không làm đầy chuông.
 */
export interface StudentNote { id: number; text: string; at: string; read: boolean; kind: 'system' | 'achievement' }
export const NOTES_MAX = 30;

const keyOf = (user: number): string => `donga.student.notes.${user}`;
const memory = new Map<number, StudentNote[]>();
const listeners = new Set<() => void>();
const EMPTY: StudentNote[] = [];

function load(user: number): StudentNote[] {
  try {
    const raw = globalThis.localStorage?.getItem(keyOf(user));
    if (raw) return (JSON.parse(raw) as StudentNote[]).filter((n) => Number.isFinite(n?.id) && typeof n.text === 'string');
  } catch { /* trình duyệt chặn lưu trữ: chỉ nhớ trong bộ nhớ */ }
  return memory.get(user) ?? EMPTY;
}
function save(user: number, list: StudentNote[]): void {
  memory.set(user, list);
  try { globalThis.localStorage?.setItem(keyOf(user), JSON.stringify(list)); } catch { /* như trên */ }
  listeners.forEach((fn) => fn());
}

/** Danh sách hiện có, mới nhất trước; cùng một mảng tới khi có thay đổi (dùng được với useSyncExternalStore) */
export function readNotes(user: number | undefined): StudentNote[] {
  if (user === undefined) return EMPTY;
  if (!memory.has(user)) memory.set(user, load(user));
  return memory.get(user)!;
}
export function subscribeNotes(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
/** Bỏ trống `kind` thì giữ nhóm của dòng trùng nội dung đang có, chưa có thì là Hệ thống */
export function addNote(user: number, text: string, kind?: StudentNote['kind'], now = new Date()): void {
  const old = load(user); // thẻ trình duyệt khác có thể vừa ghi thêm
  const id = Math.max(now.getTime(), (old[0]?.id ?? 0) + 1);
  save(user, [{ id, text, at: now.toISOString(), read: false, kind: kind ?? old.find((n) => n.text === text)?.kind ?? 'system' }, ...old.filter((n) => n.text !== text)].slice(0, NOTES_MAX));
}
/** Đánh dấu đã đọc: theo danh sách, hoặc tất cả khi bỏ trống */
export function markNotesRead(user: number, ids?: number[]): void {
  const old = load(user);
  if (old.some((n) => !n.read && (!ids || ids.includes(n.id)))) save(user, old.map((n) => (!ids || ids.includes(n.id) ? { ...n, read: true } : n)));
}
/** Xóa theo danh sách, hoặc mọi mục đã đọc khi bỏ trống */
export function removeNotes(user: number, ids?: number[]): void {
  const old = load(user);
  const next = old.filter((n) => (ids ? !ids.includes(n.id) : !n.read));
  if (next.length !== old.length) save(user, next);
}
/**
 * Lên cấp và huy hiệu còn được máy chủ gửi thành thông báo sau vài phút: khi có bản của máy chủ thì bỏ bản lưu trên máy cho khỏi trùng.
 * Trả về mã thông báo của máy chủ mà em đã đọc ở bản trên máy, để đánh dấu đã đọc luôn.
 */
export function settleNotes(user: number, server: ReadonlyArray<{ id: number; body: string; read_at: string | null }>): number[] {
  const old = load(user);
  const pair = old.map((n) => ({ n, twin: n.kind === 'achievement' ? server.find((s) => s.body.includes(n.text)) : undefined })).filter((x) => x.twin);
  if (pair.length) save(user, old.filter((n) => !pair.some((x) => x.n === n)));
  return pair.filter((x) => x.n.read && !x.twin!.read_at).map((x) => x.twin!.id);
}
