/**
 * Nền "tầng mây" của trang học sinh (07/12/2026, người dùng: "học gamification các tầng mây, vô đó toàn mây").
 *  - Năm tầng mây xếp lớp ứng với năm bậc danh hiệu (`RANKS`): em lên bậc nào thì thuyền rồng lên tầng mây ấy và bầu trời đổi màu.
 *  - Mây vẽ bằng mã, không tải thêm ảnh: các vòm tròn chồng nhau, vân xoắn ốc tách ra từ viền rồi cuộn vào trong, cùng kiểu mây của
 *    trang chủ. Không dùng mây hình đao vì kiểu đó phổ biến ở đình làng thế kỷ 16–17, muộn hơn thời Trần.
 *  - Vẽ một lần lên canvas (`paintTiers`, `paintStrip`, `paintIsland`) rồi dùng lại; trước đây là ảnh nền SVG, máy không có card đồ họa vẽ lại mỗi lần chuyển mục mất khoảng 0,4 giây.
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

/**
 * Mặt trời / mặt trăng theo giờ của máy (13/12/2026, người dùng: "sáng là mặt trời phía nào đó, rồi trưa mặt trời theo hướng nào đó, rồi tối thì trăng luôn tròn
 * và khi màn hình đêm xuống trăng tròn thì phải sáng sủa"): sáng (5 giờ 30 – 12 giờ) mặt trời mọc ở lề trái (hướng đông) rồi lên cao dần, chiều (12 – 18 giờ 30)
 * ở lề phải (hướng tây) thấp dần; tối trăng tròn mọc ở lề trái, sau nửa đêm sang lề phải lặn dần. `rise`: 0 = sát chân trời, 1 = cao nhất.
 */
export type DayPart = 'sang' | 'trua' | 'chieu' | 'toi';
export interface SkyClock { body: 'sun' | 'moon'; side: 'left' | 'right'; rise: number; part: DayPart }
export function skyClock(now: Date): SkyClock {
  const h = now.getHours() + now.getMinutes() / 60;
  const clamp = (v: number): number => Math.max(0, Math.min(1, v));
  if (h >= 5.5 && h < 18.5) {
    const part: DayPart = h < 10 ? 'sang' : h < 14 ? 'trua' : 'chieu';
    return h < 12 ? { body: 'sun', side: 'left', rise: clamp((h - 5.5) / 6.5), part } : { body: 'sun', side: 'right', rise: clamp(1 - (h - 12) / 6.5), part };
  }
  return h >= 18.5 ? { body: 'moon', side: 'left', rise: clamp((h - 18.5) / 5.5), part: 'toi' } : { body: 'moon', side: 'right', rise: clamp(1 - h / 5.5), part: 'toi' };
}
/** Màu đĩa và quầng sáng theo buổi: sáng vàng ấm, trưa gần trắng, chiều vàng cam, tối trăng trắng sữa */
export const DAY_LIGHT: Record<DayPart, { disc: string; glow: string; halo: number }> = {
  sang: { disc: '#ffe39a', glow: '#ffe7a8', halo: 2.9 },
  trua: { disc: '#fff6cc', glow: '#fffbe3', halo: 3.4 },
  chieu: { disc: '#ffcf7a', glow: '#ffd99a', halo: 3 },
  toi: { disc: '#fffcef', glow: '#fff6d6', halo: 3.8 },
};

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
/** Mép trên của ô mây cao hơn đường gốc (`TIER_TOP`) của tầng `i` chừng này px */
export const tierRise = (i: number, k: number): number => TIERS[i].base * 0.72 * k;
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

/** Nét của một tầng mây, nối liền khi lặp ngang theo W: thân mây, viền trên, vân xoắn, đuôi mây */
function tierPaths({ W, H, base, radii }: TierShape): { body: string; ridge: string; curls: string; tails: string } {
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
  return { body: `${ridge}V${H}H-600Z`, ridge, curls, tails };
}
/** Bóng đổ trên lưng tầng mây phía sau: [dịch lên px, độ đậm] */
const SHADE = [[10, 0.16], [5, 0.22]] as const;

/** Đám mây rời (đỡ Hoàng thành, đỡ thuyền rồng, trôi trên trời): vòm phía trên, đáy cong nhẹ, hai đuôi mây kéo dài */
export function islandPaths(radii: readonly number[], edgeW: number): { W: number; H: number; body: string; curls: string } {
  const big = Math.max(...radii), base = big * 1.5 + edgeW + 2, pad = big * 1.15, D: Dome[] = [];
  let x = pad + radii[0];
  radii.forEach((r, i) => { D.push({ x, y: base - r * 0.5, r }); x += (r + (radii[i + 1] ?? 0)) * 0.74; });
  const last = D[D.length - 1], W = Math.ceil(last.x + last.r + pad), H = Math.ceil(base + big * 0.62);
  const L = { x: D[0].x - D[0].r * 0.94, y: D[0].y + D[0].r * 0.34 }, R = { x: last.x + last.r * 0.94, y: last.y + last.r * 0.34 };
  const right = (i: number): Point => (D[i + 1] ? meet(D[i], D[i + 1]) : R), left = (i: number): Point => (i ? meet(D[i - 1], D[i]) : L);
  const body = `M${n1(L.x)} ${n1(L.y)}${D.map((c, i) => arc(c, right(i))).join('')}Q${n1(R.x + pad * 0.5)} ${n1(base + 2)} ${W - 4} ${n1(base + big * 0.2)}Q${n1(R.x)} ${n1(base + big * 0.36)} ${n1(W / 2)} ${n1(base + big * 0.5)}`
    + `Q${n1(L.x)} ${n1(base + big * 0.4)} 4 ${n1(base + big * 0.16)}Q${n1(L.x - pad * 0.4)} ${n1(base)} ${n1(L.x)} ${n1(L.y)}Z`;
  return { W, H, body, curls: D.map((c, i) => (c.r < big * 0.62 ? '' : curl(c, i % 2 ? right(i) : left(i), i % 2 ? -1 : 1, 1.5))).join('') };
}

// ---------------------------------------------------------------------- nét canvas (chỉ chạy trên trình duyệt)
export type Pen = CanvasRenderingContext2D;
const fill = (c: Pen, d: Path2D, color: string | CanvasGradient): void => { c.fillStyle = color; c.fill(d); };
const stroke = (c: Pen, d: Path2D, color: string, width: number): void => { c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = color; c.lineWidth = width; c.stroke(d); };
/**
 * Tầng mây phóng `k` lần, lặp ngang từ `x0` tới `to` (px).
 * Mỗi ô chỉ vẽ trong khuôn của nó; ranh giữa hai ô khớp điểm ảnh (`s` điểm mỗi px) nên không hở vệt.
 */
export function paintStrip(c: Pen, shape: TierShape, ink: CloudInk, k: number, s: number, x0: number, y: number, to: number): void {
  const p = tierPaths(shape), [body, ridge, curls, tails] = [p.body, p.ridge, p.curls, p.tails].map((d) => new Path2D(d)), w = shape.W * k;
  const snap = (v: number): number => Math.round(v * s) / s;
  for (let x = x0; x < to; x += w) {
    if (x + w <= 0) continue;
    c.save();
    c.beginPath();
    c.rect(snap(x), y, snap(x + w) - snap(x), shape.H * k);
    c.clip();
    c.translate(x, y);
    c.scale(k, k);
    if (ink.shade) for (const [up, o] of SHADE) { c.globalAlpha = o; c.translate(0, -up); fill(c, body, ink.shade); c.translate(0, up); }
    c.globalAlpha = 1;
    fill(c, body, ink.fill);
    stroke(c, curls, ink.line, shape.lineW);
    c.globalAlpha = 0.7;
    stroke(c, tails, ink.line, shape.lineW * 0.8);
    c.globalAlpha = 1;
    stroke(c, ridge, ink.edge, shape.edgeW);
    c.restore();
  }
}
/** Chỗ bắt đầu của ô mây đầu tiên, mỗi tầng lệch một đoạn để vòm mây không thẳng hàng */
export const tierStart = (i: number, k: number): number => -(i * 190 + 60) * k;
/** Năm tầng mây trên khung w × h, phía trên tầng xa nhất để trong suốt */
export function paintTiers(c: Pen, tone: SkyTone, w: number, h: number, k: number, s: number): void {
  TIERS.forEach((t, i) => {
    const y = TIER_TOP[i] * h - tierRise(i, k);
    paintStrip(c, t, inkOf(tone, i), k, s, tierStart(i, k), y, w);
    c.fillStyle = tone.tiers[i];
    c.fillRect(0, y + t.H * k - 1, w, h);
  });
}
export function paintIsland(c: Pen, { H, body, curls }: { H: number; body: string; curls: string }, ink: CloudInk, lineW: number, edgeW: number): void {
  const g = c.createLinearGradient(0, 0, 0, H), shape = new Path2D(body);
  g.addColorStop(0.2, ink.fill);
  g.addColorStop(1, ink.low ?? ink.fill);
  fill(c, shape, g);
  stroke(c, new Path2D(curls), ink.line, lineW);
  stroke(c, shape, ink.edge, edgeW);
}

// ---------------------------------------------------------------------- đường huy chương ở lề trái, như bản đồ màn chơi
/** Bốn mốc, từ tầng mây thấp nhất: ba huy chương mang năm thắng trận của ba phần, rồi ngôi sao khi em đủ sao */
export const MARKS = ['1258', '1285', '1288', 'Đủ sao'] as const;
/** won: đã xong. here: em đang học, thuyền rồng đậu ở đây. next: chưa tới */
export type StepState = 'won' | 'here' | 'next';
const BROWN = '#5c3208', GOLD = '#f7c948';
/** Dải băng: hai đuôi, mặt băng, chỉ vàng, viền, chữ (chữ trên mặt băng đều đạt 4,5:1) */
const RIBBON: Record<StepState, { tail: string; face: string; rim: string; edge: string; ink: string }> = {
  won: { tail: '#8f1712', face: '#c8281e', rim: '#f7c948', edge: '#4d0f0a', ink: '#fff3cf' },
  here: { tail: '#d08f1f', face: '#ffd660', rim: '#fff6d6', edge: '#6b3b0a', ink: '#4a2206' },
  next: { tail: '#d5e3ec', face: '#ffffff', rim: '#e2b64a', edge: '#a98a3c', ink: '#6d4d12' },
};
/** Dải băng cao 23, chính giữa ở gốc tọa độ, rộng theo chữ */
export function paintRibbon(c: Pen, text: string, state: StepState): void {
  const t = RIBBON[state];
  c.font = '800 15px Manrope_800ExtraBold, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = Math.max(28, c.measureText(text).width / 2 + 9);
  for (const s of [-1, 1]) {
    const tail = new Path2D(`M${s * (w - 7)} -6L${s * (w + 12)} -5L${s * (w + 6)} 4L${s * (w + 12)} 13L${s * (w - 7)} 12Z`);
    fill(c, tail, t.tail);
    stroke(c, tail, t.edge, 1.3);
  }
  const face = new Path2D(`M${-w} -11.5Q0 -8 ${w} -11.5V11.5Q0 15 ${-w} 11.5Z`);
  fill(c, face, t.face);
  stroke(c, new Path2D(`M${3 - w} -7.8Q0 -4.6 ${w - 3} -7.8M${3 - w} 8Q0 11.4 ${w - 3} 8`), t.rim, 1.3);
  stroke(c, face, t.edge, 1.7);
  c.fillStyle = t.ink;
  c.fillText(text, 0, 2.6);
}
/** Ổ khóa nhỏ của mốc chưa tới, chính giữa ở gốc tọa độ, cao khoảng 26 */
export function paintLock(c: Pen): void {
  const hoop = new Path2D('M-5.5 -2V-7A5.5 5.5 0 0 1 5.5 -7V-2'), box = new Path2D('M-8 -2H8Q10.5 -2 10.5 0.5V10Q10.5 13 7.5 13H-7.5Q-10.5 13 -10.5 10V0.5Q-10.5 -2 -8 -2Z');
  stroke(c, hoop, BROWN, 6);
  stroke(c, hoop, '#f2dfae', 3);
  fill(c, box, GOLD);
  stroke(c, box, BROWN, 1.8);
  fill(c, new Path2D('M-2.4 4.6A2.4 2.4 0 1 1 2.4 4.6L1.3 9.4H-1.3Z'), BROWN);
}
/** Chuỗi ngọc từ (0, -from) lượn lên tới (dx, -to), các hạt cách đều nhau: ngọc vàng là đoạn em đã đi, ngọc trắng là đoạn chưa tới */
export function paintPearls(c: Pen, dx: number, from: number, to: number, walked: boolean): void {
  const N = 48, way = [0], at = (j: number): Point => { const t = j / N; return { x: dx * t * t * (3 - 2 * t), y: -from - (to - from) * t }; };
  for (let j = 1; j <= N; j += 1) { const a = at(j - 1), b = at(j); way.push(way[j - 1] + Math.hypot(b.x - a.x, b.y - a.y)); }
  const n = Math.max(1, Math.round(way[N] / 14));
  for (let p = 0, j = 0; p <= n; p += 1) {
    while (j < N && way[j] < (way[N] * p) / n) j += 1;
    const dot = new Path2D(), { x, y } = at(j);
    dot.arc(x, y, 4.3, 0, Math.PI * 2);
    fill(c, dot, walked ? GOLD : '#ffffff');
    stroke(c, dot, walked ? '#9a5a12' : '#cf9f35', 1.4);
  }
}

// ---------------------------------------------------------------------- nhớ trên máy này (trình duyệt chặn lưu trữ thì coi như chưa có gì)
const KEY = 'donga.student.sky.';
const recall = (k: string): string | null => { try { return globalThis.localStorage?.getItem(KEY + k) ?? null; } catch { return null; } };
const remember = (k: string, v: string): void => { try { globalThis.localStorage?.setItem(KEY + k, v); } catch { /* bỏ qua */ } };
/** Bậc của em lần trước: mở trang là đúng bầu trời ngay, và biết khi nào em vừa lên bậc; null khi máy này chưa từng nhớ */
export const savedSky = (user: number): number | null => { const v = recall(String(user)), n = Number(v); return v && Number.isInteger(n) && n >= 0 && n < SKIES.length ? n : null; };
export const saveSky = (user: number, level: number): void => remember(String(user), String(level));
/** Máy tính này có card đồ họa đủ khỏe để cả năm tầng mây cùng trôi không, dò ở lần mở trang trước; null khi chưa dò bao giờ */
export const savedGpu = (): boolean | null => { const v = recall('gpu'); return v ? v === '1' : null; };
export const saveGpu = (ok: boolean): void => remember('gpu', ok ? '1' : '0');

// ---------------------------------------------------------------------- mức chuyển động theo sức máy
/** 0: đứng yên. 1: năm tầng mây là một ảnh đứng yên, vài đám mây nhỏ trôi. 2: cả năm tầng mây trôi */
export type Gear = 0 | 1 | 2;
/**
 * Tên card đồ họa (WebGL) của máy tính thuộc loại không nên chạy mức 2: vẽ bằng CPU; card chỉ có Direct3D 9 / 10; Intel HD đời 2000 – 4000 và loại không ghi số;
 * Intel HD / UHD 400 – 605 của máy Celeron, Pentium, Atom.
 */
export const weakGpu = (name: string): boolean => /swiftshader|llvmpipe|software|basic render|warp|direct3d ?9|[vp]s_[34]_|express chipset|hd graphics (?:direct3d|family|[234][05]00|[456]0[05]\b)|hd graphics[),]|[^u]hd graphics \(0x/i.test(name);
/** Trang có chậm không, xét khoảng cách (ms) giữa các khung hình: dưới khoảng 38 khung mỗi giây, hoặc hơn một phần tư số khung bị khựng trên 45 ms. Quá ít khung thì chưa kết luận */
export function isSlow(gaps: readonly number[]): boolean {
  const g = gaps.filter((x) => x < 400).sort((a, b) => a - b); // trên 400 ms là lúc em chuyển sang tab khác
  return g.length >= 12 && (g[g.length >> 1] > 26 || g.filter((x) => x > 45).length > g.length / 4);
}
const today = (): string => new Date().toISOString().slice(0, 10);
/** Nơi có nền mây. Trang chủ nặng hơn (phim, gallery 3D) nên đo riêng, nhớ riêng: trang chủ chậm không làm mây của học sinh đứng lại */
export type Place = 'student' | 'home';
const capKey = (at: Place): string => (at === 'home' ? 'cap.home' : 'cap');
/** Mức cao nhất cho máy này hôm nay (đo thấy chậm thì hạ); sang ngày khác thử lại từ đầu */
export const savedCap = (at: Place): Gear => { const [v, day] = (recall(capKey(at)) ?? '').split('@'); return day === today() && (v === '0' || v === '1') ? (Number(v) as Gear) : 2; };
export const saveCap = (at: Place, cap: Gear): void => remember(capKey(at), `${cap}@${today()}`);
