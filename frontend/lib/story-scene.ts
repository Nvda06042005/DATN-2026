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
  /** Chữ của từng câu phụ đề (cùng thứ tự với `cues`): người, thuyền trong tranh diễn đúng điều câu đang kể */
  lines?: readonly string[];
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

/** Hành động nào đáng để máy quay nhìn hơn khi một góc máy có nhiều hành động */
const SHOT_PRIORITY: Partial<Record<BeatKind, number>> = {
  fight: 6, ambush: 6, arrows: 5, capture: 5, sink: 5, stakes: 5, fire: 5, flee: 4, march: 3, sail: 3, retreat: 3, evacuate: 3, messenger: 2,
};
/** Góc máy ngắn nhất, đoạn cuối chương ngắn nhất (ms) */
export const SHOT_MIN = 4500;
/** Thời gian máy lướt từ góc cũ sang góc mới (ms) */
export const MOVE_MS = 1200;

/**
 * Các góc máy của một chương. `cues`: mốc bắt đầu các câu phụ đề (ms) – máy đổi góc khi sang câu mới (ít nhất cách nhau SHOT_MIN);
 * `body`: lúc đọc xong tên trang, bắt đầu phần kể.
 */
export function planShots(o: {
  sceneId: number; mode: SceneMode; focus: SceneFocus; cues: readonly number[]; body: number; len: number; seed: number;
  /** Hành động theo lời kể (planActs): góc máy nào có hành động thì nhìn vào chỗ hành động đó */
  acts?: readonly Act[]; stage?: StoryStage;
}): Shot[] {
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
  // hành động đáng nhìn nhất trong một góc máy: giao chiến, tên bay, thuyền chìm, lửa… rồi giặc kéo tới, dân đi lánh
  const actIn = (at: number, until: number): Act | null => {
    let best: Act | null = null, bp = 0;
    for (const a of o.acts ?? []) {
      if (a.at < at - 200 || a.at >= until) continue;
      const pr = SHOT_PRIORITY[a.kind] ?? 1;
      if (pr > bp) { bp = pr; best = a; }
    }
    return best;
  };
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
    // góc có hành động: nhìn vào chỗ hành động; không có thì cứ ba góc có một góc lùi rộng cho thấy cả cảnh
    const act = o.stage ? actIn(at, until) : null;
    const seen = act && o.stage ? actFocus(o.stage, act) : null;
    const p = seen ?? (i % 3 === 0 || !ordered.length ? null : ordered[k++ % ordered.length]);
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

// ==================================================================================== lời kể → hành động trong tranh
/*
 * 01/01/2027 (người dùng: "Video kể chuyện của rồng con á thoại sao thì hành động cũng vậy, không có thì bạn tự tạo mới cho nó khớp với thoai.
 * Áp dụng cho toàn bộ 13 chặn"): mỗi câu phụ đề được đọc ra hành động – ai làm (giặc, quân ta, dân) và làm gì – rồi diễn đúng lúc câu đó được đọc:
 * giặc kéo tới, giao chiến, bắn tên, tháo chạy; quân ta tiến, rút, mai phục, reo mừng; dân gánh đồ đi lánh; thuyền giặc bốc cháy, chìm, mắc cọc khi
 * nước triều rút; người đưa tin phi ngựa… Người, thuyền vẽ sẵn trong tranh cử động theo phe của họ; tranh không có người cần cho câu thì vẽ thêm bằng
 * hình quân của bước Vào trận đánh (assets/battle/nhan-vat.webp) và người dân cắt từ tranh Phù Lỗ, đi theo đường đất / đường nước của tranh
 * (không đi xuyên nhà, không đi trên nước). Mọi thứ là hàm của thời gian trong chương nên tua, tạm dừng đều đúng.
 */
export type Side = 'foe' | 'ours' | 'people';
export type BeatKind = 'stakes' | 'sink' | 'fire' | 'plan' | 'flee' | 'retreat' | 'evacuate' | 'ambush' | 'arrows' | 'fight' | 'march' | 'sail'
  | 'weary' | 'gather' | 'cheer' | 'prepare' | 'messenger' | 'capture' | 'mourn';
export interface Beat { kind: BeatKind; who: Side | null }
/** Bên nào đi thuyền trong câu ("thuyền giặc", "thủy quân Đại Việt", "thuyền vua") */
export type ShipSides = Record<Side, boolean>;
export interface StoryBeats {
  /** Tối đa hai hành động của câu, theo thứ tự trong câu */
  list: Beat[];
  night: boolean;
  rain: boolean;
  /** Câu nhắc tên tướng giặc / người chỉ huy của ta: người đó đi đầu toán quân */
  foeLead: boolean;
  ourLead: boolean;
  /** Câu nói về thuyền, thủy quân; thuyền chở lương; rèn, mài vũ khí */
  ships: boolean;
  shipsBy: ShipSides;
  grain: boolean;
  forge: boolean;
}

/** Chữ cái tiếng Việt (sau khi viết thường): dùng làm ranh giới từ, không dùng \p{L} vì Firefox 75 chưa có */
const LETTER = 'a-z\\u00c0-\\u024f\\u1e00-\\u1eff';
const longFirst = (list: string[]): string => [...list].sort((a, b) => b.length - a.length).join('|');
const FOE_NAMES = longFirst([
  'giặc', 'quân mông cổ', 'quân nguyên', 'quân nguyên mông', 'nguyên mông', 'quân thát', 'người thát', 'mông cổ', 'nhà nguyên', 'quân địch', 'địch',
  'đối phương', 'tàn quân', 'sứ nguyên', 'thoát hoan', 'ô mã nhi', 'toa đô', 'ngột lương hợp thai', 'a truật', 'triệt triệt đô', 'sài thung',
  'hốt tất liệt', 'mông kha', 'thành cát tư hãn', 'thiết mộc chân', 'a lý hải nha', 'lý hằng', 'lý quán', 'trương văn hổ', 'phàn tiếp', 'a bát xích',
  'tích lệ cơ', 'áo lỗ xích', 'trình bằng phi', 'chiêm thành', 'chân lạp', 'đội quân ấy', 'đạo quân ấy', 'chúng', 'hắn',
]);
const OUR_NAMES = longFirst([
  'quân ta', 'quân trần', 'quân đại việt', 'thủy quân đại việt', 'nhà trần', 'triều trần', 'triều đình', 'vua', 'nhà vua', 'thượng hoàng', 'thái tử',
  'hưng đạo vương', 'hưng đạo', 'trần quốc tuấn', 'quốc tuấn', 'trần quang khải', 'quang khải', 'trần nhật duật', 'nhật duật', 'trần khánh dư', 'khánh dư',
  'trần bình trọng', 'bình trọng', 'lê tần', 'phạm ngũ lão', 'ngũ lão', 'yết kiêu', 'dã tượng', 'trần quốc toản', 'quốc toản', 'hoài văn hầu', 'dân binh',
  'tướng sĩ', 'quân sĩ', 'ba quân', 'đại quân', 'toàn quân', 'hà bổng', 'triệu trung', 'phú lương hầu', 'thủy quân', 'cánh quân', 'đạo quân', 'tướng',
  'quân', 'vương hầu', 'trăm quan', 'quan quân', 'thái sư', 'trần thủ độ', 'thủ độ', 'linh từ', 'chiêu văn vương', 'chiêu minh vương', 'nguyễn khoái',
]);
const PEOPLE_NAMES = longFirst([
  'dân chúng', 'nhân dân', 'người dân', 'dân làng', 'bô lão', 'phụ lão', 'các cụ', 'cụ già', 'làng xóm', 'xóm làng', 'con cháu', 'nhà giàu', 'người nghèo',
  'gia nô', 'dân', 'ngư dân', 'trẻ em', 'người già',
]);
const FOE_LEAD = /thoát hoan|ô mã nhi|toa đô|ngột lương hợp thai|a truật|triệt triệt đô|sài thung|phàn tiếp|a bát xích|trình bằng phi|lý hằng|lý quán|trương văn hổ|áo lỗ xích|tích lệ cơ|a lý hải nha/;
const OUR_LEAD = /vua|thượng hoàng|thái tử|hưng đạo|quốc tuấn|quang khải|nhật duật|khánh dư|bình trọng|lê tần|ngũ lão|yết kiêu|dã tượng|quốc toản|hoài văn|hà bổng|phú lương|thủ độ|chiêu văn|chiêu minh|thái tông|thánh tông|nhân tông/;
const SHIPS = /thuyền|thủy quân|thủy binh|hạm đội|chiến thuyền|mái chèo|giong buồm|xuôi dòng|ngược dòng/;
const RAIN = /mưa rào|mưa nhiệt đới|trời mưa|mưa to|mưa lớn/;
/** Chuyện chưa xảy ra ("còn hơn hai năm nữa giặc mới tràn sang", "nếu giặc tới"): không cho giặc kéo vào tranh */
const HYPO = new RegExp(`(?:^|[^${LETTER}])(?:sẽ|nếu|sau khi)(?![${LETTER}])|còn [^.;]*nữa`);
const bounded = (src: string): RegExp => new RegExp(`(?:^|[^${LETTER}])(${src})(?![${LETTER}])`, 'g');
const FOE_RX = bounded(FOE_NAMES), OUR_RX = bounded(OUR_NAMES), PEOPLE_RX = bounded(PEOPLE_NAMES);
const FOE_AFTER = new RegExp(`^[^,;.:]{0,14}(?:${FOE_NAMES})(?![${LETTER}])`);
/** Chữ chung chỉ quân: theo tên đi liền sau ("đại quân Mông Cổ"), không có thì theo bên vừa nhắc trước đó trong câu */
const GENERIC = new Set(['quân', 'tướng', 'đại quân', 'toàn quân', 'thủy quân', 'cánh quân', 'đạo quân', 'ba quân', 'tướng sĩ', 'quân sĩ']);

const KIND_RX: [BeatKind, RegExp][] = ([
  ['stakes', 'cọc|thủy triều|nước triều|triều (?:rút|xuống|lên|cường)|nước rút|mắc cạn|mắc cọc'],
  ['sink', 'chìm|đắm|đục thuyền'],
  ['fire', 'đốt|lửa|cháy|bốc khói|hỏa công|bè lửa'],
  ['plan', 'bàn (?:kế|việc|bạc|thế|chuyện)|kế đánh|hỏi (?:ý|kế)|dự bàn|cùng bàn|bày kế|hiến kế'],
  ['flee', 'tháo chạy|bỏ chạy|rút chạy|chạy về|chạy trốn|thua chạy|tan vỡ|tan tác|vỡ trận|thế trận vỡ|tan thành mây khói|rối loạn|hoảng hốt|hoảng sợ|lồng lên|bỏ về|bỏ cả|chạy dài|thoát thân|chui vào ống đồng'],
  ['retreat', 'lui quân|lui binh|lui về|lui ra|lui giữ|rút lui|rút quân|rút đi|rút về|rút khỏi|rời khỏi|rời bỏ|rời bình|rời kinh|di tản|bỏ thuyền lên bộ|lánh vào|về nơi an toàn'],
  ['evacuate', 'về các làng quê|dời dân|cất giấu|vườn không|nhà trống|vắng ngắt|vắng lặng|trống vắng|không một bóng người|nhẵn không|đi lánh|sơ tán|tản cư'],
  ['ambush', 'mai phục|phục binh|phục sẵn|nấp|chờ sẵn|đánh úp|bất ngờ|đón đánh|chặn đường'],
  ['arrows', 'bắn tên|tên như mưa|mũi tên|bắn theo|tên nỏ|bắn chết|trúng tên|bắn lén|cắm đầy tên|tên gắn giấy|thiện xạ|bắn cung|cung nỏ|bắn (?:xuống|vào|trả)'],
  ['fight', 'đánh thẳng|đánh vào|đánh tan|đánh trả|đánh đuổi|đánh lui|đánh sang|đánh giặc|đánh nhau|đánh bại|đánh chiếm|giao chiến|xông (?:lên|ra|vào)|tấn công|quyết chiến|liều chết|chiến đấu|cầm chân|chặn đánh|hạ đồn|bị hạ|phá tan|phá vỡ|diệt|giết|chém|quyết liệt|càng đánh càng|giáp chiến|huyết chiến|đại phá|truy kích|trận đánh|tiêu diệt'],
  ['march', 'kéo (?:quân|tới|vào|đến|sang|về|ra)|tràn (?:vào|sang|qua|xuống|lên|tới|từ)|tiến (?:về|vào|đánh|lên|quân|ra|tới|sát|công)|hành quân|xua quân|đem (?:quân|đại quân|toàn quân|một)|dẫn (?:quân|một cánh|đại quân|đoàn)|đưa quân|vượt (?:sông|biên giới|qua|ải|biển)|áp sát|đuổi theo|đuổi xuống|lội qua|thúc ngựa|phi ngựa|ập tới|tiếp ứng|ra bắc|xuất quân|lên đường|trở ra|tuần phòng|đi tuần|chia (?:sáu|nhiều|làm nhiều) (?:mũi|cánh)|ào lên|vó ngựa|lên giữ|ồ ạt|rầm rộ'],
  ['sail', 'thuyền|thủy quân|xuôi dòng|ngược dòng|mái chèo|chèo|giong buồm|vượt biển|đường biển|trên biển|trên sông|dưới sông|cập bến|nhổ neo|ra khơi'],
  ['weary', 'đói|mệt|bệnh|ốm|nhớ nhà|rã rời|sa sút|kiệt (?:sức|quệ)|mất (?:hết )?(?:ý chí|nhuệ khí)|nơm nớp|lo sợ|hoang mang|oi bức|nắng nóng|cạn lương|thiếu lương|hết lương|yếu đi|suy yếu|sa lầy'],
  ['gather', 'hội nghị|họp|triệu tập|tập hợp|bô lão|phụ lão|ban yến|trăm quan|vương hầu|quân doanh|định công|ban thưởng|xuống chiếu|ngự thuyền|hỏi các cụ|mời|tụ họp|yết kiến|vào chầu'],
  ['cheer', 'chiến thắng|thắng (?:lớn|trận|lợi)|toàn thắng|niềm vui|reo hò|hô vang|đồng thanh|nức lòng|phấn chấn|vui mừng|mừng rỡ|hân hoan|sục sôi|khí thế|khải hoàn|thích lên|thêm phấn'],
  ['prepare', 'rèn|mài|vót|đóng (?:chiến )?thuyền|sắm vũ khí|luyện tập|tập trận|tuyển (?:thêm )?quân|góp (?:gạo|tiền|sức|công)|đắp đê|sửa sang|xay lúa|giã gạo|chuẩn bị|phòng bị|sẵn sàng|tích trữ|gom lương|đóng quân|đóng giữ|lập phòng tuyến|phá cầu|chia quân|dàn trận|bày trận'],
  ['messenger', 'sứ giả|sai sứ|đi sứ|sứ đoàn|sứ nguyên|đưa thư|mang thư|thư giả|cấp báo|báo tin|thám mã|bay về|truyền (?:đi|khắp|ý chí)|lệnh truyền|ra lệnh|hịch|nhận tin|phi báo'],
  ['capture', 'bắt (?:sống|giam|giữ|được)|bị bắt|sa vào tay|bị trói'],
  ['mourn', 'hy sinh|giết hại|tự tử|thương tiếc|qua đời|uống thuốc độc|tưởng nhớ|đau xót'],
] as [BeatKind, string][]).map(([k, s]) => [k, bounded(s)]);

/** "đêm", "nửa đêm", "trăng" – nhưng "ngày đêm" (suốt ngày suốt đêm) không phải cảnh đêm */
function isNight(t: string): boolean {
  if (/trăng/.test(t)) return true;
  const rx = /đêm/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(t))) if (!t.slice(Math.max(0, m.index - 5), m.index).endsWith('ngày ')) return true;
  return false;
}

interface NameHit { at: number; end: number; w: Side; word: string }
function namesIn(t: string): NameHit[] {
  const hits: NameHit[] = [];
  for (const [w, src] of [['foe', FOE_RX], ['ours', OUR_RX], ['people', PEOPLE_RX]] as const) {
    const rx = new RegExp(src.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = rx.exec(t))) {
      const at = m.index + m[0].length - m[1].length;
      hits.push({ at, end: at + m[1].length, w, word: m[1] });
      rx.lastIndex = at + Math.max(1, m[1].length);
    }
  }
  // chữ nằm trong một cụm dài hơn ("chúng" trong "dân chúng", "quân" trong "quân nguyên") thì bỏ
  const keep = hits.filter((h) => !hits.some((o) => o !== h && o.at <= h.at && o.end >= h.end && o.end - o.at > h.end - h.at))
    .filter((h) => !(h.w === 'ours' && GENERIC.has(h.word) && hits.some((o) => o.w === 'foe' && o.at < h.end && o.end > h.at)));
  keep.sort((a, b) => a.at - b.at);
  keep.forEach((h, i) => {
    if (h.w !== 'ours' || !GENERIC.has(h.word)) return;
    if (FOE_AFTER.test(t.slice(h.end))) { h.w = 'foe'; return; }
    const prev = [...keep.slice(0, i)].reverse().find((o) => !(o.w === 'ours' && GENERIC.has(o.word)));
    if (prev) h.w = prev.w === 'people' ? 'ours' : prev.w;
  });
  return keep;
}

const SHIP_RX = bounded('chiến thuyền|thuyền|thủy quân|thủy binh|hạm đội|mái chèo|chèo|giong buồm|xuôi dòng|ngược dòng|ra khơi|cập bến|nhổ neo');
/** Phủ định ngay trước động từ: "không bắt được vua Trần" */
const NEG = new RegExp(`(?:^|[^${LETTER}])(?:không|chẳng|chưa|chả)(?: (?:hề|thể|kịp|dám|chịu|cho))? $`);
/** Ý định, không phải đang đánh: "lo việc đánh giặc", "một lòng đánh giặc", "hòng giết vua" */
const INTENT = new RegExp(`(?:^|[^${LETTER}])(?:lo việc|một lòng|quyết tâm|chuyện|việc|tinh thần|ý chí|kế|cách|mưu|muốn|hòng|nhằm|định|giỏi) $`);
/** Động từ đánh vào người khác: tên giặc đứng liền sau là người bị đánh */
const ATTACK = new Set<BeatKind>(['fight', 'ambush', 'arrows', 'capture']);
const clauseStart = (t: string, at: number): number => {
  for (let k = at - 1; k >= 0; k -= 1) if (',;:.–—!?'.includes(t[k])) return k + 1;
  return 0;
};
const clauseEnd = (t: string, at: number): number => {
  for (let k = at; k < t.length; k += 1) if (',;:.–—!?'.includes(t[k])) return k;
  return t.length;
};

/** Bên nào có thuyền: tên dính liền chữ thuyền ("thuyền giặc", "thủy quân Ô Mã Nhi"), không có thì tên gần nhất trong cùng vế câu */
function shipSides(t: string, names: NameHit[]): ShipSides {
  const by: ShipSides = { foe: false, ours: false, people: false };
  const rx = new RegExp(SHIP_RX.source, 'g');
  let m: RegExpExecArray | null;
  while ((m = rx.exec(t))) {
    const at = m.index + m[0].length - m[1].length, end = at + m[1].length;
    rx.lastIndex = at + Math.max(1, m[1].length);
    const cs = clauseStart(t, at), ce = clauseEnd(t, end);
    const self = names.find((n) => n.at <= at && n.end > at) ?? names.find((n) => n.at >= at && n.at < end);
    const after = names.find((n) => n.at >= end && n.at - end <= 3);
    const before = names.filter((n) => n.end <= at && n.at >= cs).pop();
    const later = names.find((n) => n.at >= end && n.at < ce);
    const n = self ?? after ?? before ?? later;
    if (n) by[n.w] = true;
  }
  return by;
}

/** Đọc một câu kể ra hành động: làm gì (theo thứ tự trong câu), ai làm (tên gần nhất đứng trước động từ, không có thì tên đứng sau) */
export function storyBeats(text: string): StoryBeats {
  const t = text.normalize('NFC').toLowerCase();
  const names = namesIn(t);
  const found: { kind: BeatKind; at: number; len: number }[] = [];
  for (const [kind, src] of KIND_RX) {
    const rx = new RegExp(src.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = rx.exec(t))) {
      const at = m.index + m[0].length - m[1].length;
      found.push({ kind, at, len: m[1].length });
      rx.lastIndex = at + Math.max(1, m[1].length);
    }
  }
  // hai động từ cùng chỗ ("giết" và "giết hại"): lấy cụm dài hơn
  const hits = found.filter((f) => !found.some((o) => o !== f && o.at === f.at && o.len > f.len));
  hits.sort((a, b) => a.at - b.at);
  const out: Beat[] = [];
  for (const f of hits) {
    const pre = t.slice(Math.max(0, f.at - 14), f.at);
    if (NEG.test(pre)) continue;
    if (ATTACK.has(f.kind) && INTENT.test(pre)) continue;
    const cs = clauseStart(t, f.at);
    if (f.kind === 'sink' && /cọc[^,;.]{0,4}$/.test(t.slice(cs, f.at))) continue; // "cọc chìm khuất": cọc, không phải thuyền
    const self = names.find((n) => n.at <= f.at && n.end > f.at);
    const prev = names.filter((n) => n.end <= f.at + 1 && n !== self).pop();
    // tên đứng sau động từ: trong cùng vế câu, hoặc ở vế sau khi động từ nằm ở vế đầu ("Thế trận vỡ, quân Đại Việt phải lui")
    const ce = clauseEnd(t, f.at + f.len);
    const next = names.find((n) => n.at >= f.at && n !== self && (n.at < ce || cs === 0));
    let kind = f.kind;
    let who: Side | null = self?.w ?? prev?.w ?? next?.w ?? null;
    // "đánh giặc", "đánh tan quân Nguyên": giặc đứng liền sau là người bị đánh
    if (!self && !prev && next && next.w === 'foe' && ATTACK.has(kind) && next.at - (f.at + f.len) <= 4) who = 'ours';
    // câu bị động ngay trước động từ: "quân giặc … bị đánh úp", "quân Trần bị phá vỡ", "Trần Bình Trọng sa vào tay giặc"
    const passive = /bị $/.test(pre) || t.startsWith('bị ', f.at) || t.startsWith('sa vào tay', f.at) || t.startsWith('trúng tên', f.at);
    // tên đứng sau chữ "bị" là người làm, không phải chủ ngữ ("bị quân Trần đón đánh")
    const agent = (n: NameHit | undefined): boolean => !!n && /bị $/.test(t.slice(Math.max(0, n.at - 3), n.at));
    const subj = prev && (prev.at >= cs || !agent(prev)) ? (agent(prev) ? null : prev) : null;
    if (kind === 'mourn') {
      if (t.slice(cs, f.at).includes('bị ')) who = 'ours';
      else if (who === 'foe') continue; // tướng giặc tự tử: không ai để tang
    } else if (passive && kind === 'capture') {
      if (subj?.w === 'foe') who = 'ours';
      else if (subj?.w === 'ours' || !prev) { kind = 'mourn'; who = 'ours'; }
      else who = prev.w; // "bị quân Trần đón đánh: Di Ái bị bắt" – quân Trần bắt
    } else if (passive && ATTACK.has(kind) && subj) who = subj.w === 'foe' ? 'ours' : 'foe';
    if (out.some((o) => o.kind === kind)) continue;
    out.push({ kind, who });
  }
  // "bàn kế đánh giặc": bàn bạc, không phải đánh; chuyện chưa xảy ra thì giặc chưa kéo vào
  let list = out.some((o) => o.kind === 'plan') ? out.filter((o) => o.kind !== 'fight' && o.kind !== 'march') : out;
  if (HYPO.test(t)) list = list.filter((o) => !(o.who === 'foe' && (o.kind === 'march' || o.kind === 'fight' || o.kind === 'arrows')));
  const ships = SHIPS.test(t);
  return {
    list: list.slice(0, 2), night: isNight(t), rain: RAIN.test(t), foeLead: FOE_LEAD.test(t), ourLead: OUR_LEAD.test(t), ships, shipsBy: shipSides(t, names),
    grain: ships && /lương/.test(t), forge: /rèn|mài|đúc/.test(t),
  };
}

/** Một hành động diễn trong tranh: từ `at` tới `until` (ms trong chương) */
export interface Act {
  at: number;
  until: number;
  kind: BeatKind;
  who: Side;
  /** Diễn trên mặt nước (thuyền) */
  water: boolean;
  /** Giặc của hành động này ở trên nước (toán giặc vào theo đường nước) */
  foeWater: boolean;
  /** Người chỉ huy đi đầu toán quân */
  lead: boolean;
  forge: boolean;
  grain: boolean;
  /** Câu phụ đề thứ mấy của chương */
  line: number;
}
export interface ActPlan { acts: Act[]; night: number | null; rain: number | null }

const DEFAULT_WHO: Partial<Record<BeatKind, Side>> = { flee: 'foe', evacuate: 'people' };
function settle(b: Beat, carried: Side | null): { kind: BeatKind; who: Side } {
  let kind = b.kind;
  let who: Side = b.who ?? carried ?? DEFAULT_WHO[kind] ?? 'ours';
  if (kind === 'cheer') who = who === 'people' ? 'people' : 'ours';
  if (kind === 'flee' && who === 'ours') kind = 'retreat';
  if ((kind === 'flee' || kind === 'retreat') && who === 'people') kind = 'evacuate';
  if (kind === 'retreat' && who === 'foe') kind = 'flee';
  // "giặc vào thành chỉ thấy nhà trống": giặc kéo vào nơi dân đã đi lánh
  if (kind === 'evacuate' && who !== 'people') { kind = who === 'foe' ? 'march' : 'evacuate'; who = who === 'foe' ? 'foe' : 'people'; }
  if (kind === 'ambush' && who === 'people') who = 'ours';
  if (kind === 'stakes') who = 'ours';
  if (kind === 'march' && who === 'people') kind = 'gather';
  return { kind, who };
}

/**
 * Kế hoạch diễn của một chương trang: mỗi câu phụ đề (trừ câu đầu là tên trang) cho tối đa hai hành động; hành động thứ hai bắt đầu khoảng giữa câu.
 * Câu chia đôi ở dấu phẩy (câu dài) mà nửa sau không có tên ai thì theo người làm ở nửa trước.
 */
export function planActs(o: { sceneId: number; cues: readonly number[]; lines: readonly string[]; body: number; len: number }): ActPlan {
  const scene = BATTLE_SCENES[o.sceneId];
  const hasWater = waterOf(o.sceneId).water.length > 0;
  const acts: Act[] = [];
  let night: number | null = null, rain: number | null = null, lastWho: Side | null = null;
  for (let i = 0; i < o.cues.length; i += 1) {
    const at = o.cues[i];
    if (at < o.body - 50) continue;
    const text = (o.lines[i] ?? '').trim();
    const until = Math.min(o.len, o.cues[i + 1] ?? o.len);
    if (!text || until - at < 300) continue;
    const b = storyBeats(text);
    if (b.night && night === null) night = at;
    if (b.rain && rain === null) rain = at;
    const c = text.charAt(0);
    const carried = c.toLowerCase() === c && c.toUpperCase() !== c ? lastWho : null;
    b.list.forEach((beat, k) => {
      const s = settle(beat, carried);
      const start = k === 0 ? at : Math.max(at + 600, Math.min(until - 500, at + Math.max(1400, (until - at) * 0.45)));
      const prev = acts[acts.length - 1];
      if (k > 0 && prev && prev.line === i && prev.kind === s.kind && prev.who === s.who) return;
      const onWater = s.kind === 'sail' || s.kind === 'sink' || s.kind === 'stakes' || (b.shipsBy[s.who] && s.kind !== 'gather' && s.kind !== 'prepare' && s.kind !== 'plan')
        || (s.who === 'foe' && scene?.foeMove === 'water' && s.kind !== 'messenger');
      const foeWater = s.kind === 'sink' || s.kind === 'stakes' || scene?.foeMove === 'water' || b.shipsBy.foe || (s.who === 'foe' && onWater);
      acts.push({ at: start, until, kind: s.kind, who: s.who, water: hasWater && onWater, foeWater: hasWater && foeWater, lead: s.who === 'foe' ? b.foeLead : s.who === 'ours' && b.ourLead, forge: b.forge, grain: b.grain, line: i });
      lastWho = s.who;
    });
  }
  // hành động thứ nhất của câu dừng khi hành động thứ hai bắt đầu
  for (let k = 0; k + 1 < acts.length; k += 1) if (acts[k + 1].line === acts[k].line) acts[k].until = acts[k + 1].at;
  return { acts, night, rain };
}

// ---------------------------------------------------------------- đường đi trong tranh
const GRID = 22;
const GW = Math.ceil(BATTLE_W / GRID), GH = Math.ceil(BATTLE_H / GRID);
/** 1 đất, 2 nước */
type Medium = 1 | 2;
export interface Route { pts: Spot[]; cum: number[]; len: number }
const cellAt = (x: number, y: number): number => clamp(Math.floor(y / GRID), 0, GH - 1) * GW + clamp(Math.floor(x / GRID), 0, GW - 1);
const centerOf = (c: number): Spot => [((c % GW) + 0.5) * GRID, (Math.floor(c / GW) + 0.5) * GRID];

/** Bảng ô vuông của tranh cho video: 0 không đi được, 1 đất, 2 nước (nước của trận hoặc nước riêng cho video) */
function storyGround(sceneId: number): Uint8Array {
  const scene = BATTLE_SCENES[sceneId];
  const g = new Uint8Array(GW * GH);
  if (!scene) return g;
  const w = waterOf(sceneId);
  for (let cy = 0; cy < GH; cy += 1) {
    for (let cx = 0; cx < GW; cx += 1) {
      const x = (cx + 0.5) * GRID, y = (cy + 0.5) * GRID;
      if (scene.wall?.some((s) => insidePoly(s, x, y))) continue;
      if (scene.land.some((s) => insidePoly(s, x, y))) g[cy * GW + cx] = 1;
      else if (w.water.some((s) => insidePoly(s, x, y)) && !w.wall.some((s) => insidePoly(s, x, y))) g[cy * GW + cx] = 2;
    }
  }
  return g;
}
/** Ô cùng loại gần nhất quanh một điểm (trong vòng `r` ô), -1 nếu không có */
function nearestOf(g: Uint8Array, m: Medium, x: number, y: number, r = 30): number {
  const at = cellAt(x, y);
  if (g[at] === m) return at;
  const cx = at % GW, cy = Math.floor(at / GW);
  for (let k = 1; k <= r; k += 1) {
    let best = -1, bd = Infinity;
    for (let dy = -k; dy <= k; dy += 1) {
      for (let dx = -k; dx <= k; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || g[ny * GW + nx] !== m) continue;
        if (dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = ny * GW + nx; }
      }
    }
    if (best >= 0) return best;
  }
  return -1;
}
/** Khoảng cách (số ô) từ mọi ô cùng loại tới ô `from`; -1 là không tới được */
function fieldFrom(g: Uint8Array, m: Medium, from: number): Int16Array {
  const f = new Int16Array(GW * GH).fill(-1);
  if (from < 0) return f;
  const q = new Int32Array(GW * GH);
  let head = 0, tail = 0;
  q[tail++] = from; f[from] = 0;
  while (head < tail) {
    const i = q[head++];
    const cx = i % GW, cy = (i - cx) / GW;
    for (let k = 0; k < 8; k += 1) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k];
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx;
      if (f[n] >= 0 || g[n] !== m) continue;
      if (dx && dy && (g[cy * GW + nx] !== m || g[ny * GW + cx] !== m)) continue;
      f[n] = f[i] + 1; q[tail++] = n;
    }
  }
  return f;
}
/** Đi từ ô `start` xuống dốc của bảng khoảng cách tới đích */
function walkDown(f: Int16Array, start: number): number[] {
  if (start < 0 || f[start] < 0) return [];
  const out = [start];
  let i = start;
  for (let guard = 0; guard < GW * GH && f[i] > 0; guard += 1) {
    const cx = i % GW, cy = (i - cx) / GW;
    let next = -1;
    for (let k = 0; k < 8; k += 1) {
      const nx = cx + [1, -1, 0, 0, 1, 1, -1, -1][k], ny = cy + [0, 0, 1, -1, 1, -1, 1, -1][k];
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
      const n = ny * GW + nx;
      if (f[n] >= 0 && f[n] < f[i] && (next < 0 || f[n] < f[next])) next = n;
    }
    if (next < 0) break;
    out.push(next); i = next;
  }
  return out;
}
export function makeRoute(pts: Spot[]): Route {
  // làm mềm góc gãy của đường theo ô (cắt góc hai lần), giữ hai đầu
  let p = pts;
  for (let r = 0; r < 2 && p.length > 2; r += 1) {
    const q: Spot[] = [p[0]];
    for (let i = 0; i + 1 < p.length; i += 1) {
      const [ax, ay] = p[i], [bx, by] = p[i + 1];
      q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  const cum = [0];
  for (let i = 1; i < p.length; i += 1) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { pts: p, cum, len: cum[cum.length - 1] ?? 0 };
}
/** Điểm ở quãng `s` trên đường và hướng đi tại đó */
export function routeAt(r: Route, s: number): { x: number; y: number; dx: number; dy: number } {
  const n = r.pts.length;
  if (n === 1) return { x: r.pts[0][0], y: r.pts[0][1], dx: 1, dy: 0 };
  const d = clamp(s, 0, r.len);
  let i = 1;
  while (i < n - 1 && r.cum[i] < d) i += 1;
  const [ax, ay] = r.pts[i - 1], [bx, by] = r.pts[i];
  const seg = Math.max(1e-6, r.cum[i] - r.cum[i - 1]);
  const k = clamp((d - r.cum[i - 1]) / seg, 0, 1);
  const l = Math.hypot(bx - ax, by - ay) || 1;
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dx: (bx - ax) / l, dy: (by - ay) / l };
}
const onBorder = (c: number): boolean => { const cx = c % GW, cy = Math.floor(c / GW); return cx === 0 || cy === 0 || cx === GW - 1 || cy === GH - 1; };
/** Điểm ngoài mép tranh sau ô `c` ở mép: người đi từ ngoài tranh vào (hoặc đi ra khỏi tranh) */
function beyond(c: number): Spot {
  const [x, y] = centerOf(c);
  const cx = c % GW, cy = Math.floor(c / GW);
  const out: Spot = [x, y];
  if (cx === 0) out[0] = -70; else if (cx === GW - 1) out[0] = BATTLE_W + 70;
  else if (cy === 0) out[1] = -70; else out[1] = BATTLE_H + 70;
  return out;
}

/** Ai là ai trong tranh: kỵ binh Mông Cổ ở Bình Lệ Nguyên, các toán quân giặc ở Vạn Kiếp, kỵ binh giặc trên đường núi Nội Bàng; dân; còn lại là quân ta */
const FOE_CAST: Partial<Record<string, RegExp>> = { 'binh-le-nguyen': /^ky-/, 'van-kiep': /^doan-/, 'noi-bang': /^ky-nui/ };
const PEOPLE_CAST = /^(dan-|nguoi-|bo-lao|ngu-ong|chang-trai|hai-nguoi)/;
export function castSide(art: string, a: Pick<CastActor, 'id' | 'gait'>): Side {
  if (FOE_CAST[art]?.test(a.id)) return 'foe';
  if (PEOPLE_CAST.test(a.id) || a.gait === 'trau') return 'people';
  return 'ours';
}

/** Chỗ dừng của một người / thuyền vẽ sẵn khi tiến (+) hoặc lùi (−) theo một hướng: không đi xuống nước, không đi xuyên nhà */
interface Reach { fwd: number; back: number }
function reachOf(g: Uint8Array, m: Medium, x: number, y: number, ux: number, uy: number, max: number): Reach {
  if (g[cellAt(x, y)] !== m) return { fwd: Math.min(max, 28), back: Math.min(max, 28) };
  const go = (sg: number): number => {
    let d = 0;
    for (let k = 10; k <= max; k += 10) {
      const px = x + ux * k * sg, py = y + uy * k * sg;
      if (px < 8 || py < 8 || px > BATTLE_W - 8 || py > BATTLE_H - 4 || g[cellAt(px, py)] !== m) break;
      d = k;
    }
    return d;
  };
  return { fwd: go(1), back: go(-1) };
}

export interface StoryStage {
  sceneId: number;
  art: string;
  ground: Uint8Array;
  /** Chỗ đứng của quân ta, hướng quân ta nhìn ra mặt trận (vector đơn vị) */
  ours: Spot;
  toward: Spot;
  /** Đường giặc kéo vào trên đất / trên nước và quãng dừng trước mặt quân ta */
  foe: { land: Route | null; water: Route | null };
  front: { land: number; water: number };
  /** Đường người đưa tin phi ngang tranh */
  cross: Route | null;
  /** Phe của người / thuyền vẽ sẵn; quân ta trên bộ, thuyền ta, dân, giặc vẽ sẵn */
  side: Record<string, Side>;
  troops: string[];
  boats: string[];
  people: string[];
  foes: string[];
  /** Tiến / lùi được bao xa (điểm ảnh) theo hướng ra mặt trận; thuyền: theo hướng mũi; dân: theo đường đi lánh */
  reach: Record<string, Reach>;
  /** Hướng đi riêng: dân đi lánh (ra mép tranh, tránh phía giặc), giặc vẽ sẵn tiến về phía quân ta */
  way: Record<string, Spot>;
  /** Chỗ người dân vẽ thêm đứng (tranh không có dân) */
  villagers: Spot[];
}

const STAGES = new Map<number, StoryStage>();
/** Đường, chỗ đứng, phe của từng tranh cho phần diễn theo lời kể (tính một lần cho mỗi tranh) */
export function storyStage(sceneId: number): StoryStage {
  const old = STAGES.get(sceneId);
  if (old) return old;
  const scene = BATTLE_SCENES[sceneId] ?? BATTLE_SCENES[1];
  const art = scene.art;
  const g = storyGround(sceneId);
  const actors = sceneActors(sceneId);
  const side: Record<string, Side> = {};
  for (const a of actors) side[a.id] = castSide(art, a);
  const troops = actors.filter((a) => side[a.id] === 'ours' && a.gait !== 'thuyen').map((a) => a.id);
  const boats = actors.filter((a) => side[a.id] === 'ours' && a.gait === 'thuyen').map((a) => a.id);
  const people = actors.filter((a) => side[a.id] === 'people').map((a) => a.id);
  const foes = actors.filter((a) => side[a.id] === 'foe').map((a) => a.id);
  const byId = new Map(actors.map((a) => [a.id, a] as const));
  const feet = (ids: string[]): Spot[] => ids.map((id) => foot(byId.get(id) as CastActor));
  const centroid = (pts: Spot[]): Spot => [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  const ours: Spot = troops.length ? centroid(feet(troops)) : [scene.start[0], scene.start[1]];

  // đường giặc vào: cổng giặc của trận (cổng ở ngoài tranh trước) tới chỗ gần quân ta nhất mà đi tới được (cầu đã phá thì dừng ở bờ bên kia);
  // trận không có cổng thì từ mép tranh xa quân ta nhất
  const outside = (p: Spot): boolean => p[0] < 0 || p[1] < 0 || p[0] > BATTLE_W || p[1] > BATTLE_H;
  const foeRoute = (m: Medium): Route | null => {
    const gates = (scene.gates ?? []).filter((gt): gt is { from: Spot; lane?: Spot[] } => typeof gt.from !== 'string');
    gates.sort((a, b) => Number(outside(b.from)) - Number(outside(a.from)));
    for (const gt of gates) {
      const lane = gt.lane ?? [];
      const last = lane[lane.length - 1] ?? gt.from;
      const c = nearestOf(g, m, last[0], last[1], 3);
      if (c < 0) continue;
      const f = fieldFrom(g, m, c);
      let best = -1, bd = Infinity;
      for (let k = 0; k < GW * GH; k += 1) {
        if (f[k] < 0) continue;
        const [x, y] = centerOf(k);
        const d = Math.hypot(x - ours[0], y - ours[1]);
        if (d < bd) { bd = d; best = k; }
      }
      if (best < 0) continue;
      // điểm của cổng nằm trong tranh mà không phải đất / nước của toán này thì bỏ (thuyền không đứng trên bờ)
      const head = [gt.from, ...lane].filter((p) => outside(p) || g[cellAt(p[0], p[1])] === m);
      const r = makeRoute([...head, ...walkDown(f, best).reverse().map(centerOf)]);
      if (r.len >= 160) return r;
    }
    const goal = nearestOf(g, m, ours[0], ours[1], 40);
    if (goal < 0) return null;
    const f = fieldFrom(g, m, goal);
    let best = -1;
    for (let c = 0; c < GW * GH; c += 1) if (onBorder(c) && f[c] > 0 && (best < 0 || f[c] > f[best])) best = c;
    if (best < 0 || f[best] < 8) return null;
    return makeRoute([beyond(best), ...walkDown(f, best).map(centerOf)]);
  };
  const land = foeRoute(1), water = foeRoute(2);
  /** Giặc dừng trước mặt quân ta: chỗ đầu tiên trên đường cách quân ta khoảng 230 điểm ảnh (không tới gần được thì ở cuối đường) */
  const frontOf = (r: Route | null): number => {
    if (!r) return 0;
    for (let s = 0; s <= r.len; s += 10) {
      const p = routeAt(r, s);
      if (Math.hypot(p.x - ours[0], p.y - ours[1]) <= 230) return Math.max(s, Math.min(r.len, 160));
    }
    return r.len;
  };
  const front = { land: frontOf(land), water: frontOf(water) };
  const frontPt = land ? routeAt(land, front.land) : water ? routeAt(water, front.water) : null;
  let toward: Spot = [1, 0];
  if (frontPt) {
    const dx = frontPt.x - ours[0], dy = frontPt.y - ours[1], l = Math.hypot(dx, dy);
    if (l > 1) toward = [dx / l, dy / l];
  }

  // đường ngang tranh cho người đưa tin: nối hai ô mép tranh xa nhau nhất trên đất
  let cross: Route | null = null;
  {
    const border: number[] = [];
    for (let c = 0; c < GW * GH; c += 1) if (onBorder(c) && g[c] === 1) border.push(c);
    const left = border.filter((c) => c % GW === 0), right = border.filter((c) => c % GW === GW - 1);
    const a = left[Math.floor(left.length / 2)] ?? border[0];
    if (a !== undefined) {
      const f = fieldFrom(g, 1, a);
      let b = -1;
      for (const c of right.length ? right : border) if (f[c] > 0 && (b < 0 || f[c] > f[b])) b = c;
      if (b >= 0 && f[b] > 20) cross = makeRoute([beyond(b), ...walkDown(f, b).map(centerOf), beyond(a)]);
    }
  }

  const reach: Record<string, Reach> = {};
  const way: Record<string, Spot> = {};
  for (const a of actors) {
    const [fx, fy] = foot(a);
    if (a.gait === 'thuyen') { reach[a.id] = reachOf(g, 2, fx, fy, a.face, 0, 220); continue; }
    if (side[a.id] === 'people') {
      // đi lánh: ra phía mép tranh gần nhất nhưng tránh phía giặc
      const opts: Spot[] = [[-1, 0], [1, 0], [0, 1], [0, -1], [-0.7, 0.7], [0.7, 0.7]];
      let bestDir: Spot = [-toward[0], -toward[1]], bestGo = -1;
      for (const [ux, uy] of opts) {
        const r = reachOf(g, 1, fx, fy, ux, uy, 220);
        const score = r.fwd - (ux * toward[0] + uy * toward[1]) * 60;
        if (score > bestGo) { bestGo = score; bestDir = [ux, uy]; }
      }
      way[a.id] = bestDir;
      reach[a.id] = reachOf(g, 1, fx, fy, bestDir[0], bestDir[1], 220);
      continue;
    }
    if (side[a.id] === 'foe') {
      const dx = ours[0] - fx, dy = ours[1] - fy, l = Math.hypot(dx, dy) || 1;
      way[a.id] = [dx / l, dy / l];
      reach[a.id] = reachOf(g, 1, fx, fy, dx / l, dy / l, 130);
      continue;
    }
    reach[a.id] = reachOf(g, 1, fx, fy, toward[0], toward[1], 130);
  }

  // người dân vẽ thêm đứng sau lưng quân ta (tranh không có dân): ba chỗ trên đất
  const villagers: Spot[] = [];
  if (people.length < 2) {
    const back: Spot = [ours[0] - toward[0] * 150, ours[1] - toward[1] * 150];
    for (const [ox, oy] of [[0, 0], [-48, 22], [46, 30], [-20, -34], [70, -10]] as Spot[]) {
      const c = nearestOf(g, 1, back[0] + ox, back[1] + oy, 6);
      if (c < 0) continue;
      const p = centerOf(c);
      if (villagers.some((v) => Math.hypot(v[0] - p[0], v[1] - p[1]) < 30)) continue;
      villagers.push(p);
      if (villagers.length >= 3) break;
    }
  }

  const stage: StoryStage = {
    sceneId, art, ground: g, ours, toward, foe: { land, water }, front,
    cross,
    side, troops, boats, people, foes, reach, way, villagers,
  };
  STAGES.set(sceneId, stage);
  return stage;
}

// ---------------------------------------------------------------- diễn theo thời gian
/** Hình quân vẽ thêm: tên ô trên tấm nhan-vat.webp (components/portal/BattleMedia.ts, SPRITES) */
export type PuppetKey = 'hero' | 'gen-xanh' | 'gen-vang' | 'gen-luc' | 'soldier' | 'spear' | 'rider' | 'lancer' | 'rider2' | 'boss' | 'foe' | 'boat' | 'foeboat' | 'junk' | 'grain';
/** Cỡ (chiều cao người / bề ngang thuyền) của từng hình khi đứng gần, như ở bước Vào trận đánh */
export const PUPPET_SIZE: Record<PuppetKey, number> = {
  hero: 112, 'gen-xanh': 108, 'gen-vang': 108, 'gen-luc': 108, soldier: 92, spear: 98, rider: 106, lancer: 130, rider2: 109, boss: 146, foe: 92,
  boat: 190, foeboat: 190, junk: 230, grain: 236,
};
export const PUPPET_BOAT = new Set<PuppetKey>(['boat', 'foeboat', 'junk', 'grain']);
export interface Puppet { key: PuppetKey; x: number; y: number; dir: 1 | -1; scale: number; alpha: number; lift: number; rot: number; flash: number; side: Side }
/** Người / thuyền vẽ sẵn: dời khỏi chỗ đứng, quay lại, mờ đi (đi khuất), nhún / cúi */
export interface Nudge { dx: number; dy: number; flip: boolean; alpha: number; lift: number; rot: number }
/** Người dân vẽ thêm (hình cắt từ tranh Phù Lỗ) */
export interface Villager { id: string; x: number; y: number; dir: 1 | -1; alpha: number; lift: number; rot: number }
export interface StoryFrame {
  /** Có hành động theo lời kể: toán quân không tự tiến theo chủ đề trang nữa */
  acting: boolean;
  puppets: Puppet[];
  villagers: Villager[];
  nudges: Record<string, Nudge>;
  arrows: { x: number; y: number; a: number }[];
  dust: { x: number; y: number; r: number; a: number }[];
  clash: { x: number; y: number; a: number }[];
  flames: { x: number; y: number; h: number }[];
  splashes: { x: number; y: number; r: number; a: number }[];
  sparks: Spot[];
  /** Màn đêm, mưa, u buồn (0 – 1); bãi cọc Bạch Đằng lộ ra khi nước triều rút (0 – 1) */
  night: number;
  rain: number;
  dim: number;
  stakes: number;
}
/** Người dân vẽ thêm lấy từ tranh Phù Lỗ */
export const VILLAGER_IDS = ['dan-ganh', 'dan-nu', 'dan-cua'] as const;

const FOE_GROUP = new Set<BeatKind>(['fight', 'arrows', 'ambush', 'flee', 'capture', 'sink', 'stakes']);
type FoeMode = 'in' | 'rush' | 'hold' | 'fight' | 'flee' | 'sink' | 'captured' | 'weary' | 'stuck';
interface FoeState { m: Medium; s: number; spawnS: number; spawnAt: number; mode: FoeMode; since: number; fleeEnd: number; lead: boolean; grain: boolean; burn: number | null; gone: boolean; pf: number }
type OurMode = 'idle' | 'advance' | 'charge' | 'retreat' | 'cheer' | 'drill' | 'gather' | 'weary' | 'mourn' | 'shoot';
type PeopleMode = 'idle' | 'leave' | 'gather' | 'cheer' | 'work' | 'mourn';
const ramp = (v: number): number => clamp(v, 0, 1);

/** Cỡ nhân vật theo chiều sâu của tranh (như ở bước Vào trận đánh) */
export function depthScale(sceneId: number, y: number): number {
  const d = (BATTLE_SCENES[sceneId] ?? BATTLE_SCENES[1]).depth;
  return d[1] + (d[3] - d[1]) * clamp((y - d[0]) / (d[2] - d[0]), 0, 1);
}

/**
 * Cảnh diễn ở mốc `ms` của chương (hàm thuần – tua, dừng đều đúng): giặc (vẽ thêm theo đường giặc vào, và giặc vẽ sẵn trong tranh),
 * quân ta (vẽ sẵn, tranh ít quân thì vẽ thêm), thuyền, dân, tên bay, bụi, lửa, nước bắn. `still` (giảm chuyển động): không đi, không nhún –
 * mỗi câu hiện ngay cảnh cuối của hành động. `lite` (máy yếu): ít người, ít tên.
 */
export function storyFrame(st: StoryStage, plan: ActPlan, ms0: number, T0: number, opt: { still: boolean; lite: boolean }): StoryFrame {
  const out: StoryFrame = { acting: plan.acts.length > 0, puppets: [], villagers: [], nudges: {}, arrows: [], dust: [], clash: [], flames: [], splashes: [], sparks: [], night: 0, rain: 0, dim: 0, stakes: 0 };
  if (!plan.acts.length && plan.night === null && plan.rain === null) return out;
  const scene = BATTLE_SCENES[st.sceneId] ?? BATTLE_SCENES[1];
  const still = opt.still;
  // giảm chuyển động: cảnh cuối của hành động đang đọc, không dao động
  let ms = ms0;
  if (still) { const cur = [...plan.acts].reverse().find((a) => a.at <= ms0); if (cur) ms = Math.max(ms0, cur.until - 1); }
  const T = still ? 0 : T0;
  const osc = still ? 0 : 1;
  const actors = sceneActors(st.sceneId);
  const byId = new Map(actors.map((a) => [a.id, a] as const));
  const routeOf = (m: Medium): Route | null => (m === 2 ? st.foe.water : st.foe.land);
  const frontOf = (m: Medium): number => (m === 2 ? st.front.water : st.front.land);

  // ----- giặc: một toán (trên đất hoặc trên nước) vào, dừng trước mặt quân ta, đánh, chạy, chìm…
  let foe: FoeState | null = null;
  let t0 = 0;
  const speed = (m: Medium): number => (m === 2 ? 55 : 85);
  const advance = (to: number) => {
    const f = foe;
    if (f && !f.gone && to > t0) {
      const dt = (to - t0) / 1000, v = speed(f.m), front = frontOf(f.m);
      if (f.mode === 'in') { f.s = Math.min(front, f.s + v * dt); if (f.s >= front) f.mode = 'hold'; }
      else if (f.mode === 'rush') { f.s = Math.min(front, f.s + v * 2 * dt); if (f.s >= front) f.mode = 'fight'; }
      else if (f.mode === 'weary') f.s = Math.min(front, f.s + v * 0.35 * dt);
      else if (f.mode === 'flee') { f.s -= v * 1.8 * dt; if (f.s < f.fleeEnd) f.gone = true; }
      else if (f.mode === 'sink' && to - f.since > 3400) f.gone = true;
      // giặc vẽ sẵn: tiến dần về phía quân ta khi toán giặc đang vào / đánh, lùi khi chạy
      if (f.mode === 'flee') f.pf -= 95 * dt; else if (f.mode !== 'captured' && f.mode !== 'stuck') f.pf = Math.min(70, f.pf + 36 * dt);
    }
    t0 = Math.max(t0, to);
  };
  const spawn = (a: Act, m: Medium, mode: FoeMode, where: 'edge' | 'near' | 'front') => {
    const front = frontOf(m);
    const s = where === 'edge' ? Math.max(0, front - 430) : where === 'near' ? Math.max(0, front - 150) : front;
    foe = { m, s, spawnS: s, spawnAt: a.at, mode, since: a.at, fleeEnd: -80, lead: a.lead, grain: a.grain, burn: null, gone: false, pf: 0 };
  };
  // ----- quân ta, dân
  let ours = 'idle' as OurMode, oursSince = 0, off = 0, oT = 0, oursLead = false, oursShown: number | null = null, oursWater = false;
  let boatsOn: number | null = null, boatOff = 0, boatBack = false, bT = 0;
  let people = 'idle' as PeopleMode, peopleSince = 0, peopleShown: number | null = null, leftAt: number | null = null, backAt: number | null = null;
  let ambushAt: number | null = null, ambushLead = false;
  let messenger: Act | null = null;
  const fires: Act[] = [];
  let mournOn: Act | null = null;
  const moveOurs = (to: number) => {
    const dt = Math.max(0, (to - oT) / 1000);
    if (ours === 'advance') off = Math.min(60, off + 24 * dt);
    else if (ours === 'charge') off = Math.min(95, off + 60 * dt);
    else if (ours === 'retreat') off = Math.max(-110, off - 50 * dt);
    oT = Math.max(oT, to);
    const bdt = Math.max(0, (to - bT) / 1000);
    if (boatsOn !== null) boatOff = boatBack ? Math.max(-60, boatOff - 24 * bdt) : Math.min(220, boatOff + 24 * bdt);
    bT = Math.max(bT, to);
  };

  for (const a of plan.acts) {
    if (a.at > ms) break;
    advance(a.at);
    moveOurs(a.at);
    const wet = a.who === 'foe' ? a.water : a.foeWater;
    const m: Medium | 0 = wet && st.foe.water ? 2 : st.foe.land ? 1 : st.foe.water ? 2 : 0;
    const cur = foe as FoeState | null;
    const fresh = !cur || cur.gone || (m !== 0 && cur.m !== m && a.who === 'foe' && (a.kind === 'march' || a.kind === 'sail'));
    // giặc
    if (m && (a.who === 'foe' || FOE_GROUP.has(a.kind) || (a.kind === 'fire' && a.who === 'ours'))) {
      const f = cur;
      switch (a.kind) {
        case 'march': case 'sail':
          if (fresh) spawn(a, m, 'in', 'edge'); else if (f && f.mode !== 'flee' && f.mode !== 'sink') f.mode = f.s >= frontOf(f.m) ? 'hold' : 'in';
          break;
        case 'fight':
          if (fresh) spawn(a, m, 'rush', 'near'); else if (f && f.mode !== 'flee' && f.mode !== 'sink' && f.mode !== 'captured') { f.mode = f.s >= frontOf(f.m) - 1 ? 'fight' : 'rush'; f.since = a.at; }
          break;
        case 'arrows':
          if (fresh) spawn(a, m, a.who === 'foe' ? 'hold' : 'in', a.who === 'foe' ? 'near' : 'edge');
          break;
        case 'ambush':
          if (fresh) spawn(a, m, 'in', 'edge');
          break;
        case 'flee':
          if (fresh) spawn(a, m, 'flee', 'front');
          else if (f) { f.mode = 'flee'; f.since = a.at; }
          if (foe) { const g2 = foe as FoeState; g2.fleeEnd = Math.min(g2.s - 260, Math.max(-80, g2.s - 620)); }
          break;
        case 'capture':
          if (fresh) spawn(a, m, 'captured', 'front'); else if (f) { f.mode = 'captured'; f.since = a.at; }
          break;
        case 'sink':
          if (m === 2) { if (fresh) spawn(a, m, 'sink', 'front'); else if (f) { f.mode = 'sink'; f.since = a.at; } }
          else if (fresh) spawn(a, m, 'rush', 'near'); else if (f) f.mode = 'fight';
          break;
        case 'fire':
          if (a.who === 'ours') { if (fresh) spawn(a, m, 'hold', 'front'); if (foe) (foe as FoeState).burn = a.at; }
          else if (fresh) spawn(a, m, 'hold', 'front');
          break;
        case 'stakes':
          if (m === 2) { if (fresh) spawn(a, m, 'in', 'edge'); else if (f && f.mode !== 'sink' && f.mode !== 'flee') { f.mode = 'stuck'; f.since = a.at; } }
          break;
        case 'weary':
          if (fresh) spawn(a, m, 'weary', 'near'); else if (f && f.mode !== 'flee' && f.mode !== 'sink') f.mode = 'weary';
          break;
        case 'messenger':
          break;
        default:
          if (a.who === 'foe' && fresh) spawn(a, m, 'hold', 'front');
      }
      if (foe && a.lead && a.who === 'foe') (foe as FoeState).lead = true;
    }
    if (a.kind === 'fire' && a.who === 'foe') fires.push(a);
    if (a.kind === 'messenger') messenger = a;
    // quân ta
    const oursAct = (mode: OurMode) => { ours = mode; oursSince = a.at; if (oursShown === null) oursShown = a.at; oursLead = oursLead || (a.who === 'ours' && a.lead); oursWater = a.water; };
    if (a.who === 'ours' || a.kind === 'fight' || a.kind === 'capture') {
      switch (a.kind) {
        case 'march': if (a.water) { boatsOn = boatsOn ?? a.at; boatBack = false; } else oursAct('advance'); break;
        case 'sail': boatsOn = boatsOn ?? a.at; boatBack = false; break;
        case 'fight': case 'capture': oursAct('charge'); break;
        case 'arrows': oursAct('shoot'); break;
        case 'ambush': ambushAt = ambushAt ?? a.at; ambushLead = ambushLead || a.lead; oursAct('charge'); break;
        case 'retreat': if (a.water) { boatsOn = boatsOn ?? a.at; } oursAct('retreat'); break;
        case 'cheer': oursAct('cheer'); break;
        case 'gather': case 'plan': oursAct('gather'); break;
        case 'prepare': oursAct('drill'); break;
        case 'weary': oursAct('weary'); break;
        case 'mourn': oursAct('mourn'); mournOn = a; break;
        default: break;
      }
    }
    // dân
    if (a.who === 'people') {
      const to: PeopleMode | null = a.kind === 'evacuate' ? 'leave' : a.kind === 'gather' || a.kind === 'plan' ? 'gather' : a.kind === 'cheer' ? 'cheer'
        : a.kind === 'prepare' ? 'work' : a.kind === 'mourn' || a.kind === 'weary' ? 'mourn' : null;
      if (to && to !== 'leave' && leftAt !== null) { leftAt = null; backAt = a.at; }
      if (to) { people = to; peopleSince = a.at; if (peopleShown === null) peopleShown = a.at; if (to === 'leave' && leftAt === null) leftAt = a.at; }
      if (a.kind === 'mourn') mournOn = a;
    } else if (leftAt === null && (a.kind === 'fight' || a.kind === 'arrows' || a.kind === 'ambush' || (a.who === 'foe' && (a.kind === 'fire' || (a.kind === 'march' && !a.water))))) {
      // đánh nhau, giặc kéo tới, giặc đốt làng: dân không đứng yên mà lo chạy đi lánh
      leftAt = a.at; backAt = null;
    }
  }
  advance(ms);
  moveOurs(ms);

  // ----- vẽ toán giặc
  const foePos: Spot[] = [];
  const f = foe as FoeState | null;
  if (f && !f.gone) {
    const r = routeOf(f.m);
    if (r) {
      const water = f.m === 2;
      const n = water ? (opt.lite ? 2 : 3) : (opt.lite ? 4 : 6);
      const looks: PuppetKey[] = water ? (f.grain ? ['grain', 'foeboat', 'grain'] : ['junk', 'foeboat', 'foeboat'])
        : f.lead ? ['boss', 'rider', 'lancer', 'foe', 'rider2', 'foe'] : ['rider', 'lancer', 'rider2', 'foe', 'rider', 'foe'];
      const gap = water ? 165 : 58, side = water ? 70 : 36;
      const fadeIn = f.spawnS > 30 ? ramp((ms - f.spawnAt) / 600) : 1;
      const fleeFade = f.mode === 'flee' ? ramp((f.s - f.fleeEnd) / 260) : 1;
      for (let k = 0; k < n; k += 1) {
        const sk = f.s - k * gap;
        let x: number, y: number, dx: number, dy: number, tail = 1;
        if (sk >= 0) ({ x, y, dx, dy } = routeAt(r, sk));
        else {
          const p0 = routeAt(r, 0);
          // đường bắt đầu trong tranh (cổng vẽ trong tranh): người đi sau hiện dần ở cổng; đường bắt đầu ngoài tranh thì đi tiếp ra ngoài
          if (p0.x >= 0 && p0.y >= 0 && p0.x < BATTLE_W && p0.y < BATTLE_H) { x = p0.x; y = p0.y; tail = ramp((sk + 60) / 60); }
          else { x = p0.x + p0.dx * sk; y = p0.y + p0.dy * sk; }
          dx = p0.dx; dy = p0.dy;
        }
        if (tail <= 0.01) continue;
        const lat = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * side;
        for (const kk of [1, 0.5, 0]) {
          const px = x - dy * lat * kk, py = y + dx * lat * kk;
          if (kk === 0 || st.ground[cellAt(px, py)] === f.m) { x = px; y = py; break; }
        }
        // đường đã làm tròn có thể cắt qua góc ô không đi được (bờ hẹp, sát mép tranh): kéo về ô đúng loại gần nhất
        if (x >= 0 && y >= 0 && x < BATTLE_W && y < BATTLE_H && st.ground[cellAt(x, y)] !== f.m) { const c = nearestOf(st.ground, f.m, x, y, 2); if (c >= 0) [x, y] = centerOf(c); }
        const moving = f.mode === 'in' || f.mode === 'rush' || f.mode === 'flee' || f.mode === 'weary';
        let dir: 1 | -1 = f.mode === 'flee' ? (dx >= 0 ? -1 : 1) : moving && Math.abs(dx) > 0.15 ? (dx >= 0 ? 1 : -1) : (st.ours[0] >= x ? 1 : -1);
        if (!moving && f.mode !== 'flee') dir = st.ours[0] >= x ? 1 : -1;
        const scale = depthScale(st.sceneId, y);
        const ph = k * 1.7 + st.sceneId;
        let lift = 0, rot = 0, flash = 0, alpha = fadeIn * fleeFade * tail;
        if (moving) {
          const pace = water ? 1.3 : f.mode === 'weary' ? 4 : 10;
          const bob = Math.sin(T * pace + ph) * osc;
          lift = water ? Math.sin(T * 1.1 + ph) * 1.6 * osc : Math.abs(bob) * (f.mode === 'weary' ? 1.5 : 4);
          rot = water ? Math.sin(T * 1.3 + ph) * 0.02 * osc : bob * 0.03;
        } else if (f.mode === 'fight') {
          const j = Math.sin(T * 6 + ph) * osc;
          // xông tới lùi lại khi giao chiến, không bước ra ngoài đất / nước của mình
          const jx = x + (st.ours[0] >= x ? 1 : -1) * j * 9;
          if (st.ground[cellAt(jx, y)] === f.m) x = jx;
          rot = j * 0.05; flash = j > 0.93 ? 0.35 : 0;
        } else if (f.mode === 'captured') { lift = -3; rot = 0.12 * dir; }
        else if (f.mode === 'sink') {
          const p = ramp((ms - f.since - k * 250) / 3000);
          // chìm dần: hình tụt xuống dưới mặt nước (chỗ thuyền vẫn ở trên nước)
          rot = p * 0.5 * dir; lift = -p * 40; alpha *= 1 - p * p;
          if (p > 0 && p < 1) out.splashes.push({ x, y: y - 8, r: 20 + p * 60, a: (1 - p) * 0.7 });
        } else if (f.mode === 'stuck') {
          const p = ramp((ms - f.since) / 1500);
          rot = p * 0.16 * (k % 2 ? 1 : -1) + Math.sin(T * 2 + ph) * 0.01 * osc;
          if (!still) out.splashes.push({ x, y: y - 4, r: 24 + ((T * 30 + k * 11) % 24), a: 0.35 });
        } else if (water) { lift = Math.sin(T * 1.1 + ph) * 1.6 * osc; rot = Math.sin(T * 1.3 + ph) * 0.02 * osc; }
        else { lift = Math.abs(Math.sin(T * 1.6 + ph)) * 0.8 * osc; }
        if (alpha <= 0.01) continue;
        const key = looks[k % looks.length];
        out.puppets.push({ key, x, y, dir, scale, alpha, lift, rot, flash, side: 'foe' });
        foePos.push([x, y]);
        if (f.burn !== null && ms >= f.burn) {
          const grow = ramp((ms - f.burn) / 1500);
          const hgt = (water ? 64 : 36) * scale * grow * (1 + Math.sin(T * 11 + ph) * 0.12 * osc);
          out.flames.push({ x: x + (water ? -dir * 20 : 0), y: y - (water ? 50 : 30) * scale, h: hgt });
        }
      }
    }
  }
  // giặc vẽ sẵn trong tranh
  for (const id of st.foes) {
    const a = byId.get(id);
    if (!a) continue;
    const w = st.way[id] ?? [0, 1];
    const rch = st.reach[id] ?? { fwd: 30, back: 30 };
    const pf = f ? f.pf : 0;
    const d = pf >= 0 ? Math.min(pf, rch.fwd) : pf;
    let dx = w[0] * d, dy = w[1] * d;
    if (f && f.mode === 'fight') { const j = Math.sin(T * 6 + a.home[0]) * osc; dx += w[0] * j * 8; dy += w[1] * j * 8; }
    const away = !!f && (f.mode === 'flee' || (f.gone && f.pf < 0));
    const alpha = d < -40 ? ramp(1 + (d + 40) / 100) : 1;
    out.nudges[id] = { dx, dy, flip: away, alpha: f && f.gone && f.pf < -140 ? 0 : alpha, lift: 0, rot: 0 };
    const [fx, fy] = foot(a);
    if (alpha > 0.1) foePos.push([fx + dx, fy + dy]);
  }

  // ----- quân ta vẽ sẵn
  const ourPos: Spot[] = [];
  const [ux, uy] = st.toward;
  const centroid: Spot = st.ours;
  const since = (ms - oursSince) / 1000;
  for (const id of st.troops) {
    const a = byId.get(id);
    if (!a) continue;
    const rch = st.reach[id] ?? { fwd: 30, back: 30 };
    const d = off >= 0 ? Math.min(off, rch.fwd) : Math.max(off, -rch.back);
    let dx = ux * d, dy = uy * d, lift = 0, rot = 0;
    const ph = (a.home[0] * 0.013 + a.home[1] * 0.021) % TAU;
    let flip = false;
    if (ours === 'advance' || ours === 'charge' || ours === 'shoot') flip = Math.abs(ux) > 0.3 && (ux > 0 ? 1 : -1) !== a.face;
    else if (ours === 'retreat') flip = Math.abs(ux) > 0.3 && (ux > 0 ? 1 : -1) === a.face;
    if (ours === 'charge' && off >= Math.min(95, rch.fwd) - 1) { const j = Math.sin(T * 6 + ph) * osc; dx += ux * j * 9; dy += uy * j * 9; rot = j * 0.04; }
    else if (ours === 'cheer') lift = Math.abs(Math.sin(T * 7 + ph)) * 9 * osc;
    else if (ours === 'drill') { const j = Math.sin(T * 5 + ph * 0.2) * osc; dx += ux * j * 6; dy += uy * j * 6; }
    else if (ours === 'gather') {
      const [fx, fy] = foot(a), gx = centroid[0] - fx, gy = centroid[1] - fy, l = Math.hypot(gx, gy);
      const k = l > 1 ? Math.min(0.3, 40 / l) * ramp(since / 1.5) : 0;
      dx += gx * k; dy += gy * k;
    } else if (ours === 'weary') rot = 0.05 * a.face;
    else if (ours === 'mourn') rot = 0.08 * a.face;
    out.nudges[id] = { dx, dy, flip, alpha: 1, lift, rot };
    const [fx, fy] = foot(a);
    ourPos.push([fx + dx, fy + dy]);
  }
  // thuyền ta vẽ sẵn: ra khơi theo hướng mũi thuyền
  for (const id of st.boats) {
    const a = byId.get(id);
    if (!a || boatsOn === null) continue;
    const rch = st.reach[id] ?? { fwd: 40, back: 40 };
    const d = boatOff >= 0 ? Math.min(boatOff, rch.fwd) : Math.max(boatOff, -rch.back);
    out.nudges[id] = { dx: a.face * d, dy: 0, flip: false, alpha: 1, lift: 0, rot: 0 };
  }
  // quân ta vẽ thêm (tranh ít quân): đứng quanh chỗ quân ta, tiến ngược đường giặc về phía mặt trận
  const land = st.foe.land;
  if (st.troops.length < 3 && oursShown !== null && !oursWater && land) {
    const looks: PuppetKey[] = oursLead ? ['hero', 'spear', 'soldier', 'spear'] : ['spear', 'soldier', 'spear', 'soldier'];
    const n = opt.lite ? 3 : 4;
    const fade = ramp((ms - oursShown) / 600);
    const frontS = st.front.land;
    const rest = land.len - 30;
    const go = ours === 'charge' ? Math.min(rest - frontS - 60, off * 4) : ours === 'retreat' ? off : Math.max(0, off);
    for (let k = 0; k < n; k += 1) {
      const sk = clamp(rest - go - k * 46, 0, land.len);
      const p = routeAt(land, sk);
      const lat = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 34;
      let x = p.x, y = p.y;
      for (const kk of [1, 0.5, 0]) {
        const px = p.x - p.dy * lat * kk, py = p.y + p.dx * lat * kk;
        if (kk === 0 || st.ground[cellAt(px, py)] === 1) { x = px; y = py; break; }
      }
      if (st.ground[cellAt(x, y)] !== 1) { const c = nearestOf(st.ground, 1, x, y, 3); if (c >= 0) [x, y] = centerOf(c); }
      const ph = k * 1.3;
      const toFoe: 1 | -1 = p.dx >= 0 ? -1 : 1;
      const dir: 1 | -1 = ours === 'retreat' ? (toFoe === 1 ? -1 : 1) : toFoe;
      let lift = Math.abs(Math.sin(T * 1.6 + ph)) * 0.8 * osc, rot = 0, flash = 0;
      if (ours === 'charge') { const j = Math.sin(T * 6 + ph) * osc; x += toFoe * j * 8; rot = j * 0.04; flash = j > 0.93 ? 0.3 : 0; }
      else if (ours === 'cheer') lift = Math.abs(Math.sin(T * 7 + ph)) * 9 * osc;
      else if (ours === 'advance' || ours === 'retreat') lift = Math.abs(Math.sin(T * 9 + ph)) * 2.6 * osc;
      out.puppets.push({ key: looks[k % looks.length], x, y, dir, scale: depthScale(st.sceneId, y), alpha: fade, lift, rot, flash, side: 'ours' });
      ourPos.push([x, y]);
    }
  }
  // thuyền ta vẽ thêm (tranh không có thuyền ta): ra khơi ngược đường thuyền giặc
  const sea = st.foe.water;
  if (st.boats.length < 2 && boatsOn !== null && sea) {
    const fade = ramp((ms - boatsOn) / 700);
    for (let k = 0; k < (opt.lite ? 1 : 2); k += 1) {
      const p = routeAt(sea, clamp(sea.len - 60 - Math.max(0, boatOff) - k * 170, 0, sea.len));
      const ph = k * 2.1;
      out.puppets.push({ key: 'boat', x: p.x, y: p.y, dir: p.dx >= 0 ? -1 : 1, scale: depthScale(st.sceneId, p.y), alpha: fade, lift: Math.sin(T * 1.1 + ph) * 1.6 * osc, rot: Math.sin(T * 1.3 + ph) * 0.02 * osc, flash: 0, side: 'ours' });
      ourPos.push([p.x, p.y]);
    }
  }
  // quân ta mai phục: nấp hai bên đường giặc gần chỗ giặc dừng, hiện ra rồi xông vào
  if (ambushAt !== null && land && !(f && f.m === 2)) {
    const show = ambushAt + 900;
    const rise = ramp((ms - show) / 600);
    if (rise > 0) {
      const looks: PuppetKey[] = ambushLead ? ['hero', 'spear', 'soldier', 'spear'] : ['spear', 'soldier', 'spear', 'soldier'];
      const frontS = st.front.land;
      for (let k = 0; k < (opt.lite ? 3 : 4); k += 1) {
        const p = routeAt(land, clamp(frontS - 40 - k * 60, 0, land.len));
        const lat = (k % 2 ? 1 : -1) * 120;
        const c = nearestOf(st.ground, 1, p.x - p.dy * lat, p.y + p.dx * lat, 3);
        if (c < 0) continue;
        let [x, y] = centerOf(c);
        // xông vào: tiến về phía giặc gần nhất
        const charge = ramp((ms - show - 700) / 1200);
        const tgt = foePos.length ? foePos.reduce((b, q) => (Math.hypot(q[0] - x, q[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? q : b), foePos[0]) : [p.x, p.y] as Spot;
        const gx = tgt[0] - x, gy = tgt[1] - y, l = Math.hypot(gx, gy);
        const go = Math.max(0, l - 46) * charge;
        // xông tới chỗ xa nhất vẫn còn là đất (không lội xuống nước, không đứng trên ô không đi được)
        if (l > 1) for (let d = go; d > 0; d -= GRID / 2) { const tx = x + (gx / l) * d, ty = y + (gy / l) * d; if (st.ground[cellAt(tx, ty)] === 1) { x = tx; y = ty; break; } }
        const j = charge >= 1 ? Math.sin(T * 6 + k) * osc : 0;
        const dir: 1 | -1 = gx >= 0 ? 1 : -1;
        out.puppets.push({ key: looks[k % looks.length], x: x + dir * j * 8, y, dir, scale: depthScale(st.sceneId, y), alpha: rise, lift: (1 - rise) * -14 + (charge > 0 && charge < 1 ? Math.abs(Math.sin(T * 10 + k)) * 3 * osc : 0), rot: j * 0.04, flash: j > 0.93 ? 0.3 : 0, side: 'ours' });
        ourPos.push([x, y]);
      }
    }
  }
  // người đưa tin phi ngựa: theo đường ngang tranh, không có thì theo đường giặc vào
  const msg = messenger as Act | null;
  if (msg && ms < msg.until + 800) {
    const r = st.cross ?? land;
    if (r) {
      const s = ((ms - msg.at) / 1000) * 190;
      if (s <= r.len + 100) {
        const p = routeAt(r, s);
        const alpha = ramp(s / 60) * ramp((r.len + 100 - s) / 100);
        out.puppets.push({ key: msg.who === 'foe' ? 'rider2' : 'gen-vang', x: p.x, y: p.y, dir: p.dx >= 0 ? 1 : -1, scale: depthScale(st.sceneId, p.y), alpha, lift: Math.abs(Math.sin(T * 11)) * 4 * osc, rot: Math.sin(T * 11) * 0.03 * osc, flash: 0, side: msg.who === 'foe' ? 'foe' : 'ours' });
      }
    }
  }

  // ----- dân vẽ sẵn, dân vẽ thêm
  const peopleSec = (ms - peopleSince) / 1000;
  const leftSec = leftAt === null ? 0 : (ms - leftAt) / 1000;
  const pc: Spot = st.people.length
    ? [st.people.reduce((s, id) => s + foot(byId.get(id) as CastActor)[0], 0) / st.people.length, st.people.reduce((s, id) => s + foot(byId.get(id) as CastActor)[1], 0) / st.people.length]
    : st.villagers[0] ?? st.ours;
  const personNudge = (fx: number, fy: number, face: 1 | -1, ph: number, w: Spot, rch: Reach): Nudge => {
    let dx = 0, dy = 0, lift = 0, rot = 0, alpha = 1, flip = false;
    if (leftAt !== null) {
      const max = Math.max(60, rch.fwd);
      const d = Math.min(max, 28 * leftSec);
      dx = w[0] * d; dy = w[1] * d;
      alpha = d > max * 0.55 ? ramp(1 - (d - max * 0.55) / (max * 0.45)) : 1;
      flip = Math.abs(w[0]) > 0.3 && (w[0] > 0 ? 1 : -1) !== face;
      if (d < max) lift = Math.abs(Math.sin(T * 8 + ph)) * 2.2 * osc;
    }
    if (backAt !== null) alpha *= ramp((ms - backAt) / 700);
    if (people === 'gather') { const gx = pc[0] - fx, gy = pc[1] - fy, l = Math.hypot(gx, gy); const k = l > 1 ? Math.min(0.3, 40 / l) * ramp(peopleSec / 1.5) : 0; dx += gx * k; dy += gy * k; }
    else if (people === 'cheer') lift = Math.abs(Math.sin(T * 7 + ph)) * 8 * osc;
    else if (people === 'work') { lift = Math.abs(Math.sin(T * 8 + ph)) * 3 * osc; rot = Math.sin(T * 8 + ph) * 0.05 * osc; }
    else if (people === 'mourn') rot = 0.08 * face;
    return { dx, dy, flip, alpha, lift, rot };
  };
  for (const id of st.people) {
    const a = byId.get(id);
    if (!a) continue;
    const [fx, fy] = foot(a);
    const n = personNudge(fx, fy, a.face, (a.home[0] * 0.013 + a.home[1] * 0.021) % TAU, st.way[id] ?? [-ux, -uy], st.reach[id] ?? { fwd: 60, back: 60 });
    out.nudges[id] = n;
    if (people === 'work' && a.gait === 'nguoi' && plan.acts.some((x) => x.forge && x.at <= ms) && !still && Math.sin(T * 8 + fx) > 0.7) out.sparks.push([fx + n.dx + 10, fy + n.dy - 22]);
  }
  if (st.villagers.length && peopleShown !== null) {
    const fade = ramp((ms - peopleShown) / 600);
    st.villagers.forEach((p, k) => {
      const id = VILLAGER_IDS[k % VILLAGER_IDS.length];
      const w: Spot = [-ux, -uy];
      const n = personNudge(p[0], p[1], 1, k * 1.9, w, reachOf(st.ground, 1, p[0], p[1], w[0], w[1], 220));
      if (n.alpha * fade <= 0.01) return;
      out.villagers.push({ id, x: p[0] + n.dx, y: p[1] + n.dy, dir: (Math.abs(w[0]) > 0.3 && leftAt !== null ? (w[0] > 0 ? 1 : -1) : 1) as 1 | -1, alpha: n.alpha * fade, lift: n.lift, rot: n.rot });
    });
  }

  // ----- tên bay
  for (const a of plan.acts) {
    if (a.kind !== 'arrows' || a.at > ms || ms > a.until + 900) continue;
    const from = a.who === 'foe' ? foePos : ourPos;
    const to = a.who === 'foe' ? ourPos : foePos;
    const src = from.length ? from : [a.who === 'foe' ? (land ? [routeAt(land, st.front.land).x, routeAt(land, st.front.land).y] as Spot : st.ours) : st.ours];
    const dst = to.length ? to : [[st.ours[0] + ux * 160, st.ours[1] + uy * 160] as Spot];
    const every = opt.lite ? 240 : 140, fly = 900;
    const first = Math.max(0, Math.floor((ms - a.at - fly) / every));
    for (let j = first; a.at + j * every <= Math.min(ms, a.until); j += 1) {
      const p = (ms - a.at - j * every) / fly;
      if (p < 0 || p > 1) continue;
      const rnd = seeded(j * 131 + a.line * 17 + 5);
      const s0 = src[j % src.length], d0 = dst[(j * 5 + 3) % dst.length];
      const x0 = s0[0], y0 = s0[1] - 34 * depthScale(st.sceneId, s0[1]);
      const x1 = d0[0] + (rnd() - 0.5) * 60, y1 = d0[1] - 20 + (rnd() - 0.5) * 28;
      const dist = Math.hypot(x1 - x0, y1 - y0), hgt = 30 + dist * 0.18;
      const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * hgt;
      const vx = x1 - x0, vy = y1 - y0 - Math.cos(p * Math.PI) * Math.PI * hgt;
      out.arrows.push({ x, y, a: Math.atan2(vy, vx) });
    }
  }
  // ----- giao chiến: bụi tung, ánh binh khí ở chỗ hai bên gặp nhau
  if (f && !f.gone && (f.mode === 'fight' || (ours === 'charge' && ms - oursSince > 600)) && foePos.length && (ourPos.length || ambushAt !== null) && !still) {
    const pairs = foePos.slice(0, opt.lite ? 2 : 4);
    pairs.forEach((q, i) => {
      const o = ourPos.length ? ourPos.reduce((b, p) => (Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(b[0] - q[0], b[1] - q[1]) ? p : b), ourPos[0]) : st.ours;
      const mx = (q[0] + o[0]) / 2, my = (q[1] + o[1]) / 2;
      if (Math.hypot(q[0] - o[0], q[1] - o[1]) > 420) return;
      const life = ((T * 0.9 + i * 0.37) % 1 + 1) % 1;
      if (!opt.lite) out.dust.push({ x: mx + Math.sin(T + i) * 12, y: my - 6, r: 16 + life * 30, a: (1 - life) * 0.45 });
      if (Math.sin(T * 9 + i * 2.3) > 0.55) out.clash.push({ x: mx + Math.sin(T * 3 + i) * 10, y: my - 30 - Math.cos(T * 4 + i) * 8, a: Math.sin(T * 9 + i * 2.3) });
    });
  }
  // ----- lửa giặc đốt phá làng
  for (const a of fires) {
    if (a.at > ms) continue;
    const grow = ramp((ms - a.at) / 1600);
    const at: Spot = st.people.length ? pc : st.villagers[0] ?? [st.ours[0] - ux * 140, st.ours[1] - uy * 140];
    for (let k = 0; k < 3; k += 1) out.flames.push({ x: at[0] + (k - 1) * 46, y: at[1] - 20 - (k % 2) * 16, h: (30 + k * 8) * grow * (1 + Math.sin(T * 11 + k) * 0.12 * osc) });
  }
  // ----- đêm, mưa, u buồn, cọc Bạch Đằng
  if (plan.night !== null && scene.tone !== 'dem' && ms >= plan.night) out.night = ramp((ms - plan.night) / 1500) * 0.45;
  if (plan.rain !== null && ms >= plan.rain) out.rain = ramp((ms - plan.rain) / 1200);
  const mo = mournOn as Act | null;
  if (mo && ms >= mo.at) out.dim = Math.min(ramp((ms - mo.at) / 800), ramp((mo.until + 800 - ms) / 800)) * 0.22;
  if (st.art === 'bach-dang') { const k = plan.acts.find((a) => a.kind === 'stakes' && a.at <= ms); if (k) out.stakes = ramp((ms - k.at) / 3000); }
  return out;
}

/** Chỗ máy quay nhìn khi một hành động bắt đầu: toán giặc đang vào, chỗ hai bên giao chiến, quân ta, dân, đoàn thuyền */
export function actFocus(st: StoryStage, a: Act): Poi | null {
  const box = (pts: Spot[], kind: Poi['kind'], pad = 90): Poi | null => {
    if (!pts.length) return null;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad * 1.2, y1 = Math.max(...ys) + pad * 0.4;
    return { kind, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  };
  const m: Medium = (a.who === 'foe' ? a.water : a.foeWater) && st.foe.water ? 2 : st.foe.land ? 1 : 2;
  const r = m === 2 ? st.foe.water : st.foe.land;
  const front = m === 2 ? st.front.water : st.front.land;
  const seg = (from: number, to: number): Spot[] => (r ? [from, (from + to) / 2, to].map((s) => { const p = routeAt(r, clamp(s, 0, r.len)); return [p.x, p.y] as Spot; }) : []);
  const actors = sceneActors(st.sceneId);
  const feet = (ids: string[]): Spot[] => ids.map((id) => actors.find((x) => x.id === id)).filter((x): x is CastActor => !!x).map(foot);
  const kind: Poi['kind'] = m === 2 ? 'boats' : 'troops';
  switch (a.kind) {
    case 'march': case 'sail':
      if (a.who === 'foe') return box(seg(front - 430, front), kind);
      if (a.water) return box(feet(st.boats).length ? feet(st.boats) : seg(r ? r.len - 300 : 0, r ? r.len : 0), 'boats');
      return box(feet(st.troops).length ? feet(st.troops) : [st.ours], 'troops', 120);
    case 'fight': case 'arrows': case 'ambush': case 'capture':
      return box([...seg(front - 160, front), st.ours], kind, 70);
    case 'flee': return box(seg(front - 520, front), kind);
    case 'sink': case 'stakes': case 'fire':
      if (a.kind === 'fire' && a.who === 'foe') return box(feet(st.people).length ? feet(st.people) : st.villagers.length ? st.villagers : [st.ours], 'people', 120);
      return box(seg(front - 330, front), kind);
    case 'evacuate': case 'gather': case 'cheer': case 'prepare': case 'plan': case 'mourn': case 'weary':
      if (a.who === 'people') return box(feet(st.people).length ? feet(st.people) : st.villagers.length ? st.villagers : [st.ours], 'people', 110);
      if (a.who === 'foe') return box(seg(front - 200, front), kind);
      return box(feet(st.troops).length ? feet(st.troops) : [st.ours], 'troops', 120);
    case 'retreat':
      return box(feet(st.troops).length ? feet(st.troops) : [st.ours], 'troops', 140);
    default:
      return null;
  }
}
