/**
 * Nền "tầng mây" của trang học sinh (07/12/2026, người dùng: "học gamification các tầng mây, vô đó toàn mây").
 *  - Năm tầng mây xếp lớp ứng với năm bậc danh hiệu (`RANKS`): em lên bậc nào thì thuyền rồng lên tầng mây ấy và bầu trời đổi màu.
 *  - Mây vẽ bằng mã (chuỗi SVG sinh tại chỗ, không tải thêm ảnh): các vòm tròn chồng nhau, vân xoắn ốc tách ra từ viền rồi cuộn vào trong, cùng kiểu mây của
 *    trang chủ. Không dùng mây hình đao vì kiểu đó phổ biến ở đình làng thế kỷ 16–17, muộn hơn thời Trần.
 *  - Tệp này chỉ có hàm thuần và bảng màu; phần hiển thị, chuyển động ở components/portal/CloudSky.tsx.
 */
export interface SkyTone {
  /** ba màu trời từ trên xuống */
  sky: readonly [string, string, string];
  /** năm tầng mây, xa trước gần sau: màu mây, vân xoắn, viền */
  tiers: readonly string[]; line: readonly string[]; edge: readonly string[];
  shade: string; sun: string; stars?: boolean;
}
/** Bầu trời của từng bậc danh hiệu: trời trong, nắng sớm, ráng hồng, ráng vàng, trời sao */
export const SKIES: ReadonlyArray<SkyTone> = [
  { sky: ['#3fa6dc', '#86cfee', '#cdebf8'], tiers: ['#9ad6f0', '#b4e2f6', '#cdecfa', '#e2f4fc', '#f4fbff'], line: ['#b5e2f5', '#cbecf9', '#e6f7fe', '#bfe1f1', '#f1dc9f'], edge: ['#c2e8f8', '#dcf3fc', '#ffffff', '#f8e7b4', '#f0c75e'], shade: '#1f78a8', sun: '#fff0b3' },
  { sky: ['#5ab4e6', '#bfe2f2', '#ffeebb'], tiers: ['#bcdff0', '#d7ebf2', '#f2f0e2', '#fdf4da', '#fffcf1'], line: ['#d1eaf5', '#e8f4f7', '#fffdf2', '#f0dd9f', '#efd48a'], edge: ['#d8eff6', '#f2f9fa', '#fffef6', '#f6d98a', '#eebd4c'], shade: '#8a7a3a', sun: '#ffdf7d' },
  { sky: ['#6f9fe0', '#efb7c6', '#ffdfc6'], tiers: ['#dfb6d0', '#eec6d4', '#f9d8d7', '#ffe9e0', '#fff8f3'], line: ['#ecccdf', '#f7dbe3', '#fff0ec', '#f4c4b0', '#f3cd9f'], edge: ['#f0d3e2', '#fbe3e6', '#fff6f2', '#f9d19a', '#efb557'], shade: '#7d3f63', sun: '#ffedc4' },
  { sky: ['#e98a2c', '#f6bd57', '#ffe9ab'], tiers: ['#f3b857', '#f7ca74', '#fcdd99', '#ffedc0', '#fff9e6'], line: ['#f8cd7f', '#fbdd9e', '#fff1cf', '#efbe62', '#e9b552'], edge: ['#f9d68f', '#fde8b6', '#fffae6', '#eeb440', '#d08a1c'], shade: '#7a4508', sun: '#fffbe0' },
  { sky: ['#0d1a3c', '#203a72', '#4468a6'], tiers: ['#2a4882', '#3d5f9c', '#5f83ba', '#97b4dd', '#dfe9f9'], line: ['#3e5f9b', '#5a7db6', '#86a7d6', '#f0d791', '#d9b04e'], edge: ['#4a6ca7', '#e6c772', '#f3d88f', '#f3c552', '#e0a52b'], shade: '#040a1c', sun: '#fff3cc', stars: true },
];

export interface TierShape { W: number; H: number; base: number; radii: readonly number[]; lineW: number; edgeW: number }
/** Hình năm tầng mây (xa → gần); mỗi ô rộng W lặp lại theo bề ngang */
export const TIERS: ReadonlyArray<TierShape> = [
  { W: 1180, H: 200, base: 108, radii: [30, 46, 64, 44, 28, 36, 54, 40, 30, 50, 68, 46, 32, 42], lineW: 2.2, edgeW: 2 },
  { W: 1360, H: 250, base: 148, radii: [40, 62, 88, 60, 38, 50, 76, 54, 40, 68, 94, 62, 44], lineW: 2.8, edgeW: 2.6 },
  { W: 1540, H: 320, base: 196, radii: [52, 84, 120, 80, 50, 66, 100, 70, 52, 90, 126, 78], lineW: 3.4, edgeW: 3.4 },
  { W: 1720, H: 390, base: 238, radii: [66, 104, 148, 98, 62, 84, 128, 86, 64, 112, 154, 92], lineW: 4.2, edgeW: 4.4 },
  { W: 1960, H: 470, base: 296, radii: [84, 130, 186, 120, 78, 106, 160, 104, 80, 142, 192, 112], lineW: 5, edgeW: 5.4 },
];
/** Vị trí mỗi tầng (phần của chiều cao khung), tốc độ trôi (px mỗi giây) và quãng nâng lên khi cuộn hết trang (px): tầng gần đi nhanh nhất */
export const TIER_TOP = [0.145, 0.3, 0.48, 0.67, 0.865] as const;
export const TIER_SPEED = [3, 5, 8, 12, 17] as const;
export const TIER_LIFT = [8, 22, 46, 76, 110] as const;
/** Quãng nâng của một tầng sau khi cuộn `y` px: nhanh lúc đầu rồi chậm dần, không bao giờ vượt TIER_LIFT */
export const liftAt = (tier: number, y: number): number => TIER_LIFT[tier] * (1 - Math.exp(-Math.max(0, y) / 900));

interface Dome { x: number; y: number; r: number }
interface Point { x: number; y: number }
export interface CloudInk { fill: string; low?: string; line: string; edge: string; shade?: string }
export const inkOf = (t: SkyTone, i: number): CloudInk => ({ fill: t.tiers[i], line: t.line[i], edge: t.edge[i], shade: t.shade });

const n1 = (n: number): number => Math.round(n * 10) / 10;
/** Giao điểm phía trên của hai vòm mây cạnh nhau */
function meet(a: Dome, b: Dome): Point {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = (a.r * a.r - b.r * b.r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a.r * a.r - m * m));
  return { x: a.x + (m * dx) / d + (h * dy) / d, y: a.y + (m * dy) / d - (h * dx) / d };
}
const arc = (c: Dome, p: Point): string => `A${n1(c.r)} ${n1(c.r)} 0 0 1 ${n1(p.x)} ${n1(p.y)}`;
/** Vân xoắn ốc: rời viền vòm ở khe `from`, ôm theo vòm rồi cuộn vào giữa */
function curl(c: Dome, from: Point, dir: 1 | -1, turns: number): string {
  const N = 24, a0 = Math.atan2(from.y - c.y, from.x - c.x), p: Array<[number, number]> = [];
  for (let i = 0; i <= N; i += 1) {
    const t = i / N, a = a0 + dir * t * turns * Math.PI * 2, rho = c.r * (1 - 0.88 * t ** 0.66);
    p.push([c.x + dir * 0.12 * c.r * t + rho * Math.cos(a), c.y + 0.12 * c.r * t + rho * Math.sin(a)]);
  }
  let d = `M${n1(p[0][0])} ${n1(p[0][1])}`;
  for (let i = 0; i < N; i += 1) {
    const a = p[Math.max(0, i - 1)], b = p[i], e = p[i + 1], f = p[Math.min(N, i + 2)];
    d += `C${n1(b[0] + (e[0] - a[0]) / 6)} ${n1(b[1] + (e[1] - a[1]) / 6)} ${n1(e[0] - (f[0] - b[0]) / 6)} ${n1(e[1] - (f[1] - b[1]) / 6)} ${n1(e[0])} ${n1(e[1])}`;
  }
  return d;
}
const gradient = (a: string, b: string): string => `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;

/** Một tầng mây, nối liền khi lặp ngang theo W; `turn` xoay tầng mây dựng đứng (vòm quay sang phải) cho cổng mây */
export function tierSvg({ W, H, base, radii, lineW, edgeW }: TierShape, ink: CloudInk, turn = false): string {
  const n = radii.length, k = W / radii.reduce((s, r, i) => s + r + radii[(i + 1) % n], 0), domes: Dome[] = [];
  let x = 0;
  radii.forEach((r, i) => { domes.push({ x, y: base - r * 0.42, r }); x += (r + radii[(i + 1) % n]) * k; });
  const at = (i: number): Dome & { i: number } => { const j = ((i % n) + n) % n; return { ...domes[j], x: domes[j].x + Math.floor(i / n) * W, i: j }; };
  const start = meet(at(-2), at(-1)), mid = [...radii].sort((a, b) => a - b)[Math.floor(n * 0.36)];
  let ridge = `M${n1(start.x)} ${n1(start.y)}`, curls = '', tails = '';
  for (let i = -1; i <= n + 1; i += 1) ridge += arc(at(i), meet(at(i), at(i + 1)));
  for (let i = -2; i <= n + 1; i += 1) {
    const c = at(i), dir = c.i % 3 === 1 ? -1 : 1;
    if (c.r > mid) curls += curl(c, dir > 0 ? meet(at(i - 1), c) : meet(c, at(i + 1)), dir, c.r > mid * 1.7 ? 1.72 : 1.45);
    if (c.i % 3 === 0) { const w = c.r * 2.6; tails += `M${n1(c.x - w * 0.3)} ${n1(c.y + c.r * 1.16 + (c.i % 2) * 16)}q${n1(w * 0.25)} ${n1(-w * 0.06)} ${n1(w * 0.5)} 0t${n1(w * 0.5)} ${n1(w * 0.015)}`; }
  }
  const body = `${ridge}V${H}H-600Z`, shadow = ink.shade ? `<path d="${body}" fill="${ink.shade}" transform="translate(0 -10)" opacity=".16"/><path d="${body}" fill="${ink.shade}" transform="translate(0 -5)" opacity=".22"/>` : '';
  const art = `${shadow}<path d="${body}" fill="${ink.fill}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${curls}" stroke="${ink.line}" stroke-width="${lineW}"/>`
    + `<path d="${tails}" stroke="${ink.line}" stroke-width="${n1(lineW * 0.8)}" opacity=".7"/><path d="${ridge}" stroke="${ink.edge}" stroke-width="${edgeW}"/></g>`;
  const [w, h] = turn ? [H, W] : [W, H];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${turn ? `<g transform="translate(${H} 0) rotate(90)">${art}</g>` : art}</svg>`;
}

/** Đám mây rời (đỡ Hoàng thành, đỡ thuyền rồng, trôi trên trời): vòm phía trên, đáy cong nhẹ, hai đuôi mây kéo dài */
export function islandSvg(radii: readonly number[], ink: CloudInk, lineW: number, edgeW: number): { W: number; H: number; svg: string } {
  const big = Math.max(...radii), base = big * 1.5 + edgeW + 2, pad = big * 1.15, D: Dome[] = [];
  let x = pad + radii[0];
  radii.forEach((r, i) => { D.push({ x, y: base - r * 0.5, r }); x += (r + (radii[i + 1] ?? 0)) * 0.74; });
  const last = D[D.length - 1], W = Math.ceil(last.x + last.r + pad), H = Math.ceil(base + big * 0.62);
  const L = { x: D[0].x - D[0].r * 0.94, y: D[0].y + D[0].r * 0.34 }, R = { x: last.x + last.r * 0.94, y: last.y + last.r * 0.34 };
  const right = (i: number): Point => (D[i + 1] ? meet(D[i], D[i + 1]) : R), left = (i: number): Point => (i ? meet(D[i - 1], D[i]) : L);
  const d = `M${n1(L.x)} ${n1(L.y)}${D.map((c, i) => arc(c, right(i))).join('')}Q${n1(R.x + pad * 0.5)} ${n1(base + 2)} ${W - 4} ${n1(base + big * 0.2)}Q${n1(R.x)} ${n1(base + big * 0.36)} ${n1(W / 2)} ${n1(base + big * 0.5)}`
    + `Q${n1(L.x)} ${n1(base + big * 0.4)} 4 ${n1(base + big * 0.16)}Q${n1(L.x - pad * 0.4)} ${n1(base)} ${n1(L.x)} ${n1(L.y)}Z`;
  const curls = D.map((c, i) => (c.r < big * 0.62 ? '' : curl(c, i % 2 ? right(i) : left(i), i % 2 ? -1 : 1, 1.5))).join('');
  return { W, H, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${gradient(ink.fill, ink.low ?? ink.fill)}<path d="${d}" fill="url(#g)"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${curls}" stroke="${ink.line}" stroke-width="${lineW}"/><path d="${d}" stroke="${ink.edge}" stroke-width="${edgeW}"/></g></svg>` };
}
/** Chuỗi SVG thành ảnh nền CSS */
export const cssUrl = (svg: string): string => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// ---------------------------------------------------------------------- nhớ trên máy này (trình duyệt chặn lưu trữ thì coi như chưa có gì)
const KEY = 'donga.student.sky.';
const recall = (k: string): string | null => { try { return globalThis.localStorage?.getItem(KEY + k) ?? null; } catch { return null; } };
const remember = (k: string, v: string): void => { try { globalThis.localStorage?.setItem(KEY + k, v); } catch { /* bỏ qua */ } };
/** Bậc của em lần trước: mở trang là đúng bầu trời ngay, và biết khi nào em vừa lên bậc; null khi máy này chưa từng nhớ */
export const savedSky = (user: number): number | null => { const v = recall(String(user)), n = Number(v); return v && Number.isInteger(n) && n >= 0 && n < SKIES.length ? n : null; };
export const saveSky = (user: number, level: number): void => remember(String(user), String(level));
/** Máy có card đồ họa không, dò ở lần mở trang trước; null khi chưa dò bao giờ */
export const savedGpu = (): boolean | null => { const v = recall('gpu'); return v ? v === '1' : null; };
export const saveGpu = (ok: boolean): void => remember('gpu', ok ? '1' : '0');
