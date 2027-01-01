import { Platform } from 'react-native';

export const initialsOf = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return ((parts[parts.length - 1]?.[0] ?? '') + (parts.length > 1 ? parts[0][0] : '')).toUpperCase();
};

export const avatarColor = (seed: string) => {
  const colors = ['#b91c1c', '#0369a1', '#d97706', '#0f766e', '#7e22ce', '#c2410c', '#9f1239', '#2b70c9'];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return colors[h % colors.length];
};

const pad = (n: number) => String(n).padStart(2, '0');

/** "24/10/26 08:30" (không phụ thuộc bộ dữ liệu ngôn ngữ của máy) */
export const formatDateTime = (iso: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** Tỷ lệ 0..1 -> "85%" (chưa có dữ liệu -> "—") */
export const pct = (v: number | null | undefined) => (v === null || v === undefined ? '—' : `${Math.round(v * 100)}%`);

/** "Nguyễn Văn Long" -> "Văn Long" */
export const shortName = (n: string) => n.trim().split(/\s+/).slice(-2).join(' ');

/** Bỏ tiền tố "A. ", "B. "... khỏi đáp án để hiển thị trên ô màu Kahoot */
export const stripOptionPrefix = (text: string) => text.replace(/^[A-D][.)]\s*/, '');

/** Năm học hiện tại dạng "2025-2026" (từ tháng 8 tính năm học mới) */
export const currentSchoolYear = (d = new Date()) => {
  const y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${y + 1}`;
};

/** 12345 -> "12.345" */
export const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
};

/** Địa chỉ trang web của một cổng (in phiếu tài khoản, link vào phòng thi đấu); chỉ có khi chạy trên web */
export const webHref = (path: string) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !/^https?:$/.test(window.location.protocol)) return null;
  return `${window.location.origin}${path}`;
};

// ---------------------------------------------------------------------- giờ Việt Nam (hộp thư Thông báo, 01/01/2027)
const VN = 7 * 3_600_000;
const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
/** "08:00, Thứ Sáu 02/01/2027" theo giờ Việt Nam */
export const vnLong = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(new Date(iso).getTime() + VN);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}, ${WEEKDAY[d.getUTCDay()]} ${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
/** Ngày theo giờ Việt Nam (YYYY-MM-DD) sau `days` ngày */
const vnDay = (now: Date, days: number) => new Date(now.getTime() + VN + days * 86_400_000).toISOString().slice(0, 10);
/** Mốc hẹn giờ nhanh như "Lên lịch gửi" của Gmail: sáng mai 8:00, chiều mai 13:00, sáng thứ Hai tới 8:00 (Chủ nhật thì "sáng mai" đã là thứ Hai) */
export function schedulePresets(now = new Date()): Array<{ key: string; label: string; at: string }> {
  const toMonday = ((8 - new Date(now.getTime() + VN).getUTCDay()) % 7) || 7;
  const list = [
    { key: 'morning', label: 'Sáng mai', at: `${vnDay(now, 1)} 08:00` },
    { key: 'afternoon', label: 'Chiều mai', at: `${vnDay(now, 1)} 13:00` },
    { key: 'monday', label: 'Sáng thứ Hai', at: `${vnDay(now, toMonday)} 08:00` },
  ];
  return list.filter((p, i) => list.findIndex((x) => x.at === p.at) === i);
}
