/**
 * Cảnh "tranh sống" của video Rồng Con kể chuyện – phần tính toán, không vẽ (01/01/2027, người dùng: "Video kể chuyện nhiều chỗ nó giống slide pptx
 * trình chiếu quá giờ tôi muốn nó thật hơn đi và có thể chuyển động luôn cho nó thật"). Vẽ ở components/portal/SagaStoryScene.web.tsx.
 *
 * Video dùng chính bức tranh trận của chặng (bước Vào trận đánh, lib/battle-scenes.ts) thay cho tranh minh họa dùng chung: người, ngựa, voi, thuyền
 * vẽ sẵn trong tranh đã tách lớp (lib/battle-cast.ts) nên cử động được mà nền không thủng. Máy quay đổi góc theo từng câu phụ đề như phim tài liệu:
 * mở trang bằng góc rộng, rồi lướt tới nhóm người / thuyền hợp với trang (trang nói về hành quân nhìn vào toán quân, về thủy quân nhìn vào thuyền),
 * trong mỗi góc máy trôi chậm và phóng nhẹ. Mọi thứ là hàm của thời gian nên tua tới / lui, tạm dừng đều đúng.
 * Tọa độ theo điểm ảnh của tranh (1672 × 941).
 */
import { BATTLE_CAST, type CastActor, type CastGait } from '@/lib/battle-cast';
import { BACH_DANG_STAKES, BATTLE_H, BATTLE_SCENES, BATTLE_W, type Shape, type Spot } from '@/lib/battle-scenes';
import { chapterForStageCode } from '@/lib/topdown-chapters';

/** `title`: cảnh mở đầu · `scene`: trang có tranh cảnh · `portrait`: nền mờ sau nhân vật đứng · `outro`: cảnh kết */
export type SceneMode = 'title' | 'scene' | 'portrait' | 'outro';
/** Trang nói về gì (mã tranh của trang trong câu chuyện): máy quay nhìn vào đó */
export type SceneFocus = 'march' | 'fleet' | 'river' | 'bach-dang' | null;
/** Máy quay: tâm nhìn và độ phóng (1 = khung vừa khít cả tranh) */
export interface Cam { x: number; y: number; z: number }
/** Một góc máy: từ `at` tới `until` (ms trong chương), máy trôi từ `from` tới `to` */
export interface Shot { at: number; until: number; from: Cam; to: Cam }
/** Chỗ đáng nhìn trong tranh: một nhóm thuyền, một toán quân, một đám người, mặt nước, bãi cọc */
export interface Poi { x: number; y: number; w: number; h: number; kind: 'boats' | 'troops' | 'people' | 'water' | 'stakes' }
/** Đốm nắng lấp lánh trên mặt nước */
export interface Glint { x: number; y: number; ph: number; sp: number; len: number }
/** Chỗ và dáng của một nhân vật trong tranh: chân đặt ở (x, y) */
export interface Pose { x: number; y: number; rot: number; lift: number; dir: 1 | -1 }

/** Cảnh tranh sống trong khung video (components/portal/SagaStoryScene.web.tsx; bản điện thoại chỉ hiện tranh đứng yên) */
export interface StorySceneProps {
  /** Trận (tranh) của chặng – storySceneId */
  sceneId: number;
  /** Khóa chương: đổi thì cảnh cũ hòa tan sang cảnh mới */
  shotKey: string;
  mode: SceneMode;
  focus: SceneFocus;
  /** Mốc bắt đầu các câu phụ đề của chương (ms), lúc bắt đầu phần kể, độ dài chương */
  cues: readonly number[];
  body: number;
  len: number;
  /** Đồng hồ của video: ms tính từ đầu video (video chạy thì đồng hồ chạy, tua thì nhảy); ms trong chương = clock − base, giữ trong [0, len] */
  clock: { current: number };
  /** ms đầu chương trong cả video (nhún, dập dềnh, sóng nước liền mạch qua các chương) */
  base: number;
  playing: boolean;
  w: number;
  h: number;
  /** Giảm chuyển động: máy quay đứng yên (chỉ đổi góc theo câu), không hạt, không cử động */
  still: boolean;
  /** Máy yếu (không có card đồ họa): ít đốm nước, không hạt phim, vẽ khoảng 30 khung mỗi giây */
  lite: boolean;
  /** Trang nói về trận đánh: khói, tàn lửa */
  battle: boolean;
  label: string;
}

/** Mã tranh của trang → chủ đề cho máy quay; tranh chân dung / bản đồ không dùng */
export function focusOf(art: string | null | undefined): SceneFocus {
  return art === 'march' || art === 'fleet' || art === 'river' || art === 'bach-dang' ? art : null;
}

/** Trận (tranh) của chặng: đúng tranh ở bước Vào trận đánh của chặng đó */
export function storySceneId(code: string, campaignNo?: number): number {
  const id = chapterForStageCode(code, campaignNo).id;
  return BATTLE_SCENES[id] ? id : 1;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const TAU = Math.PI * 2;
/** Số giả ngẫu nhiên cố định theo hạt giống: cùng trang thì cùng góc máy mỗi lần xem */
export function seeded(seed: number): () => number {
  let n = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => { n = (n * 48271) % 2147483647; return (n - 1) / 2147483646; };
}
export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

const foot = (a: CastActor): Spot => [a.home[0] + a.cell[2] / 2, a.home[1] + a.cell[3]];
const mid = (a: CastActor): Spot => [a.home[0] + a.cell[2] / 2, a.home[1] + a.cell[3] / 2];
/** Nhân vật có mặt trong tranh ngay từ đầu (toán tới muộn đứng ngoài mép tranh thì không tính) */
const onCanvas = (a: CastActor): boolean => !a.hidden && a.home[0] >= -a.cell[2] * 0.3 && a.home[0] + a.cell[2] * 0.7 <= BATTLE_W && a.home[1] >= -a.cell[3] * 0.3 && a.home[1] + a.cell[3] * 0.7 <= BATTLE_H;
export function sceneActors(sceneId: number): CastActor[] {
  const scene = BATTLE_SCENES[sceneId];
  return scene ? (BATTLE_CAST[scene.art]?.actors ?? []).filter(onCanvas) : [];
}

/** Người lính, kỵ binh, voi chiến: trang nói về hành quân thì tiến lên một đoạn ngắn; dân ở bến, thuyền neo đứng yên tại chỗ */
export const MARCHER = /^(ky|linh|voi|quan-ben)/;
/** Thuyền đang đi (không phải thuyền neo ở bến, lầu thuyền) */
const SAILING = (id: string): boolean => !/ben|lau|neo/.test(id);
const kindOf = (g: CastGait, id: string): Poi['kind'] => (g === 'thuyen' ? 'boats' : g === 'nguoi' && !MARCHER.test(id) ? 'people' : 'troops');

function polyArea(s: Shape): number {
  let a = 0;
  for (let i = 0; i < s.length; i += 2) { const j = (i + 2) % s.length; a += s[i] * s[j + 1] - s[j] * s[i + 1]; }
  return Math.abs(a) / 2;
}
function polyBox(s: Shape): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < s.length; i += 2) { x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); }
  return [x0, y0, x1, y1];
}
/** Điểm (x, y) có nằm trong đa giác không (đếm số cạnh cắt) */
export function insidePoly(s: Shape, x: number, y: number): boolean {
  let yes = false;
  for (let i = 0, j = s.length - 2; i < s.length; j = i, i += 2) {
    const xi = s[i], yi = s[i + 1], xj = s[j], yj = s[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) yes = !yes;
  }
  return yes;
}
/**
 * Vùng nước cho video ở hai tranh mà trận đánh diễn ra trên bộ (lib/battle-scenes.ts không khai báo nước): sông bên phải tranh Bình Lệ Nguyên
 * (trừ cầu tàu), sông dưới góc trái tranh Vạn Kiếp (trừ hai chiếc thuyền vẽ trong tranh)
 */
const STORY_WATER: Record<number, { water: Shape[]; wall: Shape[] }> = {
  1: {
    water: [[1672, 330, 1480, 372, 1380, 425, 1290, 500, 1235, 565, 1205, 640, 1130, 720, 1060, 790, 990, 840, 930, 900, 880, 941, 1672, 941]],
    wall: [[1090, 670, 1330, 670, 1330, 830, 1090, 830]],
  },
  8: {
    water: [[0, 700, 100, 688, 200, 700, 290, 742, 380, 782, 470, 812, 560, 846, 650, 884, 720, 941, 0, 941]],
    wall: [[0, 600, 262, 600, 262, 870, 0, 870], [318, 772, 500, 772, 500, 842, 318, 842]],
  },
};
/** Vùng nước, chỗ không tính là nước của tranh (trận không khai báo nước thì lấy vùng nước riêng cho video) */
export function waterOf(sceneId: number): { water: Shape[]; wall: Shape[] } {
  const scene = BATTLE_SCENES[sceneId];
  if (!scene) return { water: [], wall: [] };
  return scene.water.length ? { water: scene.water, wall: scene.wall ?? [] } : STORY_WATER[sceneId] ?? { water: [], wall: [] };
}
const inWater = (sceneId: number, x: number, y: number): boolean => {
  const w = waterOf(sceneId);
  return w.water.some((s) => insidePoly(s, x, y)) && !w.wall.some((s) => insidePoly(s, x, y));
};

/** Những chỗ đáng nhìn của tranh: gom nhân vật cùng loại đứng gần nhau thành nhóm, thêm mặt nước rộng nhất, bãi cọc Bạch Đằng */
export function scenePois(sceneId: number): Poi[] {
  const scene = BATTLE_SCENES[sceneId];
  if (!scene) return [];
  const groups: { kind: Poi['kind']; list: CastActor[] }[] = [];
  for (const a of sceneActors(sceneId)) {
    const kind = kindOf(a.gait, a.id);
    const [cx, cy] = mid(a);
    const near = groups.find((g) => g.kind === kind && g.list.some((b) => { const [bx, by] = mid(b); return Math.hypot(bx - cx, by - cy) < 320; }));
    if (near) near.list.push(a); else groups.push({ kind, list: [a] });
  }
  const out: Poi[] = groups.map(({ kind, list }) => {
    const x0 = Math.min(...list.map((a) => a.home[0])), y0 = Math.min(...list.map((a) => a.home[1]));
    const x1 = Math.max(...list.map((a) => a.home[0] + a.cell[2])), y1 = Math.max(...list.map((a) => a.home[1] + a.cell[3]));
    return { kind, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  });
  // nhóm đông người đứng trước
  out.sort((a, b) => b.w * b.h - a.w * a.h);
  const wide = [...waterOf(sceneId).water].sort((a, b) => polyArea(b) - polyArea(a))[0];
  if (wide) {
    const [x0, y0, x1, y1] = polyBox(wide);
    // tâm của phần nước: lấy điểm giữa khung, không nằm trong nước thì dò các điểm quanh đó
    let best: Spot = [(x0 + x1) / 2, (y0 + y1) / 2];
    for (let k = 0; k < 40 && !inWater(sceneId, best[0], best[1]); k += 1) best = [x0 + ((x1 - x0) * ((k * 7) % 10 + 0.5)) / 10, y0 + ((y1 - y0) * ((k * 3) % 10 + 0.5)) / 10];
    out.push({ kind: 'water', x: best[0], y: best[1], w: Math.min(520, x1 - x0), h: Math.min(300, y1 - y0) });
  }
  if (scene.art === 'bach-dang') {
    const xs = BACH_DANG_STAKES.map((s) => s.at[0]), ys = BACH_DANG_STAKES.map((s) => s.at[1]);
    out.push({ kind: 'stakes', x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs) + 80, h: Math.max(...ys) - Math.min(...ys) + 80 });
  }
  return out;
}

/** Chủ đề của trang → loại chỗ máy quay nhìn trước */
const FOCUS_KINDS: Record<Exclude<SceneFocus, null>, Poi['kind'][]> = {
  march: ['troops', 'people'], fleet: ['boats', 'water'], river: ['water', 'boats'], 'bach-dang': ['stakes', 'boats', 'water'],
};
/** Góc rộng: thấy gần cả tranh */
export const WIDE: Cam = { x: BATTLE_W / 2, y: BATTLE_H / 2, z: 1.03 };
/** Góc nhìn vào một nhóm: khung rộng khoảng 2,4 lần nhóm, phóng 1,18 – 1,6 (tranh 1672 điểm ảnh, phóng hơn thì nhòe) */
export function camOn(p: Poi): Cam {
  const z = clamp(Math.min(BATTLE_W / (p.w * 2.4 + 240), BATTLE_H / (p.h * 2.4 + 180)), 1.18, 1.6);
  return { x: p.x, y: p.y, z };
}
/**
 * Giữ khung nhìn trong tranh. Độ phóng 1 = tranh phủ kín khung (khung rộng hơn tranh thì vừa chiều ngang, hẹp hơn thì vừa chiều cao);
 * khung nhìn (vw × vh điểm ảnh của tranh) không lòi ra ngoài mép tranh.
 */
export function viewSize(z: number, aspect: number): { vw: number; vh: number } {
  const wide = aspect >= BATTLE_W / BATTLE_H;
  return { vw: (wide ? BATTLE_W : BATTLE_H * aspect) / z, vh: (wide ? BATTLE_W / aspect : BATTLE_H) / z };
}
export function fitCam(c: Cam, aspect: number): Cam {
  const z = Math.max(1, c.z);
  const { vw, vh } = viewSize(z, aspect);
  return { x: clamp(c.x, vw / 2, BATTLE_W - vw / 2), y: clamp(c.y, vh / 2, BATTLE_H - vh / 2), z };
}
const lerp = (a: number, b: number, p: number): number => a + (b - a) * p;
export const lerpCam = (a: Cam, b: Cam, p: number): Cam => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), z: lerp(a.z, b.z, p) });
const easeInOut = (p: number): number => 0.5 - Math.cos(Math.PI * clamp(p, 0, 1)) / 2;
const easeCubic = (p: number): number => { const q = clamp(p, 0, 1); return q < 0.5 ? 4 * q * q * q : 1 - (-2 * q + 2) ** 3 / 2; };

/** Góc máy ngắn nhất, đoạn cuối chương ngắn nhất (ms) */
export const SHOT_MIN = 4500;
/** Thời gian máy lướt từ góc cũ sang góc mới (ms) */
export const MOVE_MS = 1200;

/**
 * Các góc máy của một chương. `cues`: mốc bắt đầu các câu phụ đề (ms) – máy đổi góc khi sang câu mới (ít nhất cách nhau SHOT_MIN);
 * `body`: lúc đọc xong tên trang, bắt đầu phần kể.
 */
export function planShots(o: { sceneId: number; mode: SceneMode; focus: SceneFocus; cues: readonly number[]; body: number; len: number; seed: number }): Shot[] {
  const len = Math.max(1, o.len);
  const rnd = seeded(o.seed);
  const pois = scenePois(o.sceneId);
  const main = pois.find((p) => p.kind === 'troops' || p.kind === 'boats') ?? pois[0];
  if (o.mode !== 'scene') {
    // mở đầu / kết: góc rộng phóng chậm về phía nhóm chính; nền sau nhân vật: trôi chậm qua một vùng rộng
    if (o.mode === 'portrait') {
      const a = pois[Math.floor(rnd() * pois.length)] ?? main;
      const from = a ? { ...camOn(a), z: 1.22 } : { ...WIDE, z: 1.22 };
      const dx = (rnd() < 0.5 ? -1 : 1) * 150;
      return [{ at: 0, until: len, from, to: { x: from.x + dx, y: from.y + (rnd() - 0.5) * 60, z: 1.3 } }];
    }
    const toward = main ? { x: lerp(WIDE.x, main.x, 0.35), y: lerp(WIDE.y, main.y, 0.35), z: 1.12 } : { ...WIDE, z: 1.12 };
    return o.mode === 'title' ? [{ at: 0, until: len, from: WIDE, to: toward }] : [{ at: 0, until: len, from: toward, to: WIDE }];
  }
  // thứ tự chỗ nhìn: đúng chủ đề của trang trước, rồi những chỗ khác
  const want = o.focus ? FOCUS_KINDS[o.focus] : [];
  const ordered = [...pois.filter((p) => want.includes(p.kind)).sort((a, b) => want.indexOf(a.kind) - want.indexOf(b.kind)), ...pois.filter((p) => !want.includes(p.kind))];
  // mốc đổi góc: đầu phần kể rồi từng câu, góc nào cũng đủ dài, đoạn cuối chương không quá ngắn
  const marks: number[] = [0];
  for (const at of [o.body, ...o.cues]) {
    if (at <= marks[marks.length - 1] + SHOT_MIN - 1 || at > len - SHOT_MIN) continue;
    marks.push(at);
  }
  const shots: Shot[] = [];
  let k = 0;
  marks.forEach((at, i) => {
    const until = marks[i + 1] ?? len;
    if (i === 0) {
      // mở trang: góc rộng, phóng nhẹ về phía chỗ sẽ nhìn
      const first = ordered[0];
      shots.push({ at, until, from: WIDE, to: first ? { x: lerp(WIDE.x, first.x, 0.25), y: lerp(WIDE.y, first.y, 0.25), z: 1.1 } : { ...WIDE, z: 1.1 } });
      return;
    }
    // cứ ba góc thì có một góc lùi rộng cho thấy cả cảnh
    const p = i % 3 === 0 || !ordered.length ? null : ordered[k++ % ordered.length];
    const base = p ? camOn(p) : { x: lerp(WIDE.x, main?.x ?? WIDE.x, 0.2), y: lerp(WIDE.y, main?.y ?? WIDE.y, 0.2), z: 1.14 };
    const dir = rnd() < 0.5 ? -1 : 1;
    const span = (BATTLE_W / base.z) * 0.07;
    shots.push({
      at, until,
      from: { x: base.x - dir * span, y: base.y - (rnd() - 0.5) * span * 0.4, z: base.z },
      to: { x: base.x + dir * span, y: base.y + (rnd() - 0.5) * span * 0.4, z: base.z * 1.05 },
    });
  });
  return shots;
}

/** Vị trí máy quay ở mốc `ms` của chương: trong một góc máy trôi đều; sang góc mới thì lướt êm từ chỗ cũ tới (MOVE_MS) */
export function camAt(shots: readonly Shot[], ms: number): Cam {
  if (!shots.length) return WIDE;
  let i = 0;
  while (i + 1 < shots.length && shots[i + 1].at <= ms) i += 1;
  const s = shots[i];
  const drift = lerpCam(s.from, s.to, easeInOut((ms - s.at) / Math.max(1, s.until - s.at)));
  if (i === 0 || ms - s.at >= MOVE_MS) return drift;
  const prev = shots[i - 1];
  return lerpCam(prev.to, drift, easeCubic((ms - s.at) / MOVE_MS));
}

/**
 * Dáng của một nhân vật: `sec` giây từ đầu chương (toán quân tiến lên rồi dừng), `T` giây từ đầu video (nhún, dập dềnh liền mạch qua các chương).
 * Người thở, ngựa lắc đầu, voi đung đưa, thuyền dập dềnh tại chỗ; trang nói về hành quân thì lính, kỵ binh, voi tiến lên một đoạn ngắn
 * (tối đa 18 – 40 điểm ảnh, nền quanh họ đã vá nên không lộ chỗ trống); thuyền đang đi trôi chậm theo hướng mũi.
 */
export function poseAt(a: CastActor, sec: number, T: number, march: boolean, still: boolean): Pose {
  const [x0, y0] = foot(a);
  if (still) return { x: x0, y: y0, rot: 0, lift: 0, dir: a.face };
  const ph = ((a.home[0] * 0.013 + a.home[1] * 0.021) % TAU + TAU) % TAU;
  const s = Math.max(0, sec);
  if (a.gait === 'thuyen') {
    const go = SAILING(a.id) ? Math.min(s * 2.4, 36) : 0;
    return { x: x0 + a.face * go, y: y0, rot: Math.sin(T * 1.3 + ph) * 0.018, lift: Math.sin(T * 1.1 + ph) * 1.4, dir: a.face };
  }
  const walks = march && MARCHER.test(a.id) && a.gait !== 'trau';
  const speed = a.gait === 'ngua' ? 10 : a.gait === 'voi' ? 4 : 7;
  const far = a.gait === 'ngua' ? 40 : a.gait === 'voi' ? 18 : 26;
  const go = walks ? Math.min(s * speed, far) : 0;
  const moving = walks && s * speed < far;
  if (moving) {
    // đang bước: nhún theo nhịp chân như ở bước Vào trận đánh
    const pace = a.gait === 'ngua' ? 11 : a.gait === 'voi' ? 4.2 : 9;
    const bob = Math.sin(s * pace + ph);
    return { x: x0 + a.face * go, y: y0, rot: bob * (a.gait === 'voi' ? 0.016 : 0.03), lift: Math.abs(bob) * (a.gait === 'ngua' ? 4 : a.gait === 'voi' ? 2 : 2.6), dir: a.face };
  }
  // đứng yên: thở, lắc nhẹ
  const slow = a.gait === 'voi' ? 0.55 : a.gait === 'trau' ? 0.5 : a.gait === 'ngua' ? 1.2 : 1.7;
  return {
    x: x0 + a.face * go, y: y0,
    rot: Math.sin(T * slow * 0.6 + ph) * (a.gait === 'nguoi' ? 0.01 : 0.012),
    lift: Math.abs(Math.sin(T * slow + ph)) * (a.gait === 'nguoi' ? 0.7 : 0.9),
    dir: a.face,
  };
}

/** Người vẽ đứng trên thuyền (chân nằm trong khung thuyền): thuyền trôi, dập dềnh thì người đi theo, không tách khỏi thuyền */
export function boatRiders(actors: readonly CastActor[]): Record<string, string> {
  const boats = actors.filter((b) => b.gait === 'thuyen');
  const out: Record<string, string> = {};
  for (const a of actors) {
    if (a.gait === 'thuyen') continue;
    const [fx, fy] = foot(a);
    const b = boats.find((x) => fx >= x.home[0] && fx <= x.home[0] + x.cell[2] && fy >= x.home[1] && fy <= x.home[1] + x.cell[3] + 6);
    if (b) out[a.id] = b.id;
  }
  return out;
}

/** Đốm nắng trên mặt nước: rải ngẫu nhiên (cố định theo hạt giống) trong vùng nước của tranh, tránh chỗ không vào được */
export function waterGlints(sceneId: number, n: number, seed: number): Glint[] {
  const { water } = waterOf(sceneId);
  if (!water.length) return [];
  const rnd = seeded(seed);
  const boxes = water.map(polyBox);
  const areas = water.map(polyArea);
  const total = areas.reduce((a, b) => a + b, 0) || 1;
  const out: Glint[] = [];
  for (let tries = 0; out.length < n && tries < n * 40; tries += 1) {
    // chọn vùng nước theo diện tích
    let r = rnd() * total, w = 0;
    while (w < areas.length - 1 && r > areas[w]) { r -= areas[w]; w += 1; }
    const [x0, y0, x1, y1] = boxes[w];
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
    if (!inWater(sceneId, x, y)) continue;
    out.push({ x, y, ph: rnd() * TAU, sp: 0.9 + rnd() * 1.6, len: 5 + rnd() * 9 });
  }
  return out;
}

/** Chỗ bốc khói ở trang nói về trận đánh: trên đầu các toán quân (không có thì giữa tranh) */
export function smokeSpots(sceneId: number, seed: number): Spot[] {
  const rnd = seeded(seed + 7);
  const troops = scenePois(sceneId).filter((p) => p.kind === 'troops' || p.kind === 'boats').slice(0, 3);
  const at = troops.length ? troops : [{ x: BATTLE_W * 0.55, y: BATTLE_H * 0.5, w: 300, h: 200 }];
  return at.map((p): Spot => [p.x + (rnd() - 0.5) * p.w * 0.5, p.y - p.h * 0.3]);
}
