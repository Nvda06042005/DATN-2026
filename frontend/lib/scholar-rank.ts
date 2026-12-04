/**
 * Thang danh hiệu của học sinh: năm bậc, chỉ là cách hiển thị tiến độ máy chủ đã trả về ở /api/saga/home (phần đã xong, số sao) – không trao thưởng, không lưu gì ở giao diện.
 *   Học trò (bắt đầu) → Học trò chăm chỉ (xong Phần 1 · 1258) → Học trò giỏi (xong Phần 2 · 1285) → Học trò xuất sắc (xong Phần 3 · 1287–1288) → Trạng nguyên (đủ sao cả ba phần).
 * 04/12/2026: người dùng yêu cầu bỏ tên Thái học sinh, Thám hoa, Bảng nhãn vì học sinh THCS ít biết; mã `key` giữ nguyên vì gắn với tên ảnh.
 */
export interface RankDef { key: string; name: string; need: string; note: string }
export interface RankState { level: number; next: { done: number; total: number; unit: 'chặng' | 'sao' } | null }
interface CampaignProgress { campaign_no: number; stages: number; done: number; stars: number; max_stars: number; completed: boolean }

export const RANKS: ReadonlyArray<RankDef> = [
  { key: 'hoc-tro', name: 'Học trò', need: 'Bắt đầu hành trình', note: 'Mọi bạn bắt đầu từ đây.' },
  { key: 'thai-hoc-sinh', name: 'Học trò chăm chỉ', need: 'Xong Phần 1 · 1258', note: 'Em đã đi hết cuộc kháng chiến đầu tiên.' },
  { key: 'tham-hoa', name: 'Học trò giỏi', need: 'Xong Phần 2 · 1285', note: 'Em đã đi hết hai cuộc kháng chiến.' },
  { key: 'bang-nhan', name: 'Học trò xuất sắc', need: 'Xong Phần 3 · 1287–1288', note: 'Em đã đi hết cả ba cuộc kháng chiến.' },
  { key: 'trang-nguyen', name: 'Trạng nguyên', need: 'Đủ sao cả ba phần', note: 'Người đỗ đầu kỳ thi ngày xưa. Trạng nguyên trẻ nhất nước ta là Nguyễn Hiền (năm 1247).' },
];

/** Bậc danh hiệu: số phần đã xong liên tiếp từ Phần 1 (tối đa 3), thêm một bậc khi đủ sao tối đa của cả ba phần; kèm tiến độ tới bậc kế tiếp */
export function scholarRank(campaigns: ReadonlyArray<CampaignProgress> | null | undefined): RankState {
  const camps = [...(campaigns ?? [])].sort((a, b) => a.campaign_no - b.campaign_no);
  let level = 0;
  for (const c of camps.slice(0, 3)) { if (c.stages > 0 && c.completed) level += 1; else break; }
  const stars = camps.reduce((n, c) => n + c.stars, 0), max = camps.reduce((n, c) => n + c.max_stars, 0);
  if (level === 3 && max > 0 && stars >= max) level = 4;
  if (level >= 4) return { level, next: null };
  if (level === 3) return { level, next: { done: Math.min(stars, max), total: max, unit: 'sao' } };
  const c = camps[level];
  return { level, next: c ? { done: Math.max(0, Math.min(c.done, c.stages)), total: c.stages, unit: 'chặng' } : null };
}
