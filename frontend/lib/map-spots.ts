/**
 * Xếp chỗ cho hòm báu và nhân vật danh hiệu trên bản đồ lộ trình của học sinh (10/12/2026).
 *
 * Chỗ đứng ghi bằng tỉ lệ (0..1) của tranh bản đồ, còn ô chặng, nhãn chặng, hòm báu, nhân vật có cỡ cố định theo px. Bản đồ càng hẹp
 * (Phần 2 trên điện thoại chỉ khoảng 350 px) thì chúng càng dễ đè nhau: hòm nấp sau nhãn chặng, nhân vật khuất sau nhãn.
 * `freeSpot` dời một đồ vật tới chỗ trống gần chỗ muốn đặt nhất; chỗ muốn đặt còn trống thì giữ nguyên, nên bản đồ rộng không đổi gì.
 */

/** Khung chữ nhật trên bản đồ (px, gốc ở góc trên trái tranh); `weight`: mức tránh khi buộc phải đè (mặc định 1, ô chặng và hòm báu nặng hơn) */
export type Box = { l: number; t: number; r: number; b: number; weight?: number };

export const boxAt = (l: number, t: number, w: number, h: number): Box => ({ l, t, r: l + w, b: t + h });

/** Cùng khung với mức tránh `weight` */
export const weigh = (box: Box, weight: number): Box => ({ ...box, weight });

/** Hai khung chạm nhau, hoặc cách nhau chưa tới `gap` px */
export const touches = (a: Box, b: Box, gap = 0): boolean => a.l < b.r + gap && b.l < a.r + gap && a.t < b.b + gap && b.t < a.b + gap;

/** Diện tích phần đè của khung `a` (nới thêm `gap` px mỗi phía) lên khung `b`; 0 khi không chạm (khớp với `touches`) */
export const overlapArea = (a: Box, b: Box, gap = 0): number => {
  const w = Math.min(a.r + gap, b.r) - Math.max(a.l - gap, b.l);
  const h = Math.min(a.b + gap, b.b) - Math.max(a.t - gap, b.t);
  return w > 0 && h > 0 ? w * h : 0;
};

/**
 * Chỗ trống gần (x, y) nhất: thử chỗ muốn đặt, rồi ra xa dần từng vòng `step` px (tối đa `reach` px); mỗi vòng thử các điểm cách nhau
 * khoảng `step` px (ít nhất 16 hướng), nên chỗ hẹp nào lọt vừa đồ vật cũng thấy.
 * `shape(x, y)` trả các khung của đồ vật khi tâm đặt ở (x, y) (nhân vật có nhãn dưới chân nên có hai khung).
 * Chỗ hợp lệ: mọi khung nằm trong `area` và cách mọi vật cản ít nhất `gap` px. Không có chỗ trống trong tầm `reach` thì chọn chỗ đè ít nhất
 * (diện tích đè nhân `weight` của vật cản; bằng nhau thì chỗ gần hơn), để hòm không đè lên hòm, nhân vật không đè lên ô chặng.
 */
export function freeSpot(
  x: number, y: number, shape: (x: number, y: number) => Box[], blocks: readonly Box[], area: Box,
  { step = 6, reach = 120, gap = 4 }: { step?: number; reach?: number; gap?: number } = {},
): { x: number; y: number } {
  let best = { x, y };
  let least = Infinity;
  for (let r = 0; r <= reach; r += step) {
    const n = r === 0 ? 1 : Math.max(16, Math.ceil((2 * Math.PI * r) / step));
    for (let k = 0; k < n; k += 1) {
      const a = (k * 2 * Math.PI) / n;
      const cx = r === 0 ? x : Math.round(x + r * Math.cos(a));
      const cy = r === 0 ? y : Math.round(y + r * Math.sin(a));
      const parts = shape(cx, cy);
      if (!parts.every((s) => s.l >= area.l && s.r <= area.r && s.t >= area.t && s.b <= area.b)) continue;
      let cost = 0;
      for (const s of parts) for (const k2 of blocks) cost += overlapArea(s, k2, gap) * (k2.weight ?? 1);
      if (cost === 0) return { x: cx, y: cy };
      if (cost < least) { least = cost; best = { x: cx, y: cy }; }
    }
  }
  return best;
}

/**
 * Bề ngang ước của một dòng chữ (px) theo số ký tự: Manrope đậm trung bình khoảng 0,58 cỡ chữ mỗi ký tự tiếng Việt.
 * Chỉ dùng để chừa chỗ cho nhãn, nên ước rộng hơn một chút.
 */
export const textWidth = (text: string, size: number): number => Math.ceil(text.length * size * 0.6);

/** Số dòng của nhãn chặng (tối đa `max` dòng) khi chữ cỡ `size` nằm trong khung rộng `inner` px */
export const lineCount = (text: string, size: number, inner: number, max = 2): number => Math.max(1, Math.min(max, Math.ceil(textWidth(text, size) / Math.max(1, inner))));
