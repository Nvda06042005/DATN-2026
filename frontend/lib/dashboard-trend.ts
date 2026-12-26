/** Trung bình trượt trên chuỗi ngày liên tiếp; không xem ngày thiếu dữ liệu là 0. */
export function rollingAverage(values: number[], window = 7): Array<number | null> {
  if (!Number.isInteger(window) || window < 1) throw new Error('Khoảng trung bình phải là số nguyên dương');
  let sum = 0;
  return values.map((value, i) => {
    sum += value;
    if (i >= window) sum -= values[i - window];
    return i < window - 1 ? null : Math.round((sum / window) * 100) / 100;
  });
}

/** Gắn hoạt động vào lịch do máy chủ trả về, giữ ngày không phát sinh hoạt động. */
export function alignActivity<T extends { bucket: string }>(days: string[], items: T[]): Array<T | null> {
  const byDay = new Map(items.map(item => [item.bucket, item]));
  return days.map(day => byDay.get(day) ?? null);
}

/** Khoảng dài hơn số ngày này thì biểu đồ gom theo tuần (một năm học khoảng 270 ngày = 39 cột tuần thay vì 270 cột ngày) */
export const DAILY_MAX_DAYS = 92;
/** Độ chi tiết của biểu đồ theo độ dài khoảng ngày đã chọn (26/12/2026) */
export const rangeGranularity = (days: number): 'day' | 'week' => (days > DAILY_MAX_DAYS ? 'week' : 'day');

/**
 * Các bucket của khoảng ngày chọn trên lịch (26/12/2026), từ ngày `from` tới ngày `to` (YYYY-MM-DD, gồm cả hai đầu): ngày, tuần bắt đầu thứ Hai hoặc tháng,
 * như cách máy chủ gom (date_trunc theo giờ Việt Nam). Ngày sai hoặc khoảng ngược trả mảng rỗng; tối đa 400 bucket.
 */
export function rangeBuckets(from: string, to: string, granularity: 'day' | 'week' | 'month'): string[] {
  const day = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(`${d}T00:00:00Z`));
  if (!day(from) || !day(to) || from > to) return [];
  const cursor = new Date(`${from}T00:00:00Z`), end = new Date(`${to}T00:00:00Z`);
  const floor = (date: Date) => {
    if (granularity === 'month') date.setUTCDate(1);
    if (granularity === 'week') date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  };
  floor(cursor); floor(end);
  const keys: string[] = [];
  while (cursor <= end && keys.length < 400) {
    keys.push(cursor.toISOString().slice(0, granularity === 'month' ? 7 : 10));
    if (granularity === 'month') cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + (granularity === 'week' ? 7 : 1));
  }
  return keys;
}

/** Các bucket giao với cửa sổ N ngày gần nhất của API; bucket đầu/cuối có thể chưa trọn kỳ. */
export function calendarBuckets(asOf: string | undefined, granularity: 'day' | 'week' | 'month', days: number): string[] {
  if (!asOf || !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) return [];
  const end = new Date(`${asOf}T00:00:00Z`);
  if (!Number.isFinite(end.getTime()) || !Number.isInteger(days) || days < 1 || days > 365) return [];
  const cursor = new Date(end);
  cursor.setUTCDate(cursor.getUTCDate() - days);
  const floor = (date: Date) => {
    if (granularity === 'month') date.setUTCDate(1);
    if (granularity === 'week') date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  };
  floor(cursor); floor(end);
  const keys: string[] = [];
  while (cursor <= end) {
    keys.push(cursor.toISOString().slice(0, granularity === 'month' ? 7 : 10));
    if (granularity === 'month') cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    else cursor.setUTCDate(cursor.getUTCDate() + (granularity === 'week' ? 7 : 1));
  }
  return keys;
}
