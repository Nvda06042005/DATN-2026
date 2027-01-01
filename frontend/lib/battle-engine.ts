/**
 * Luật chơi của bước "Vào trận đánh": chỉ tính toán, không vẽ, nên kiểm thử chơi thử được cả 12 trận.
 * Năm kiểu trận: đánh giặc, dọn kho – phá cầu, đi bàn kế, lặn đục thuyền và trận Bạch Đằng ba bước.
 */
import { BATTLE_CAST, type CastActor, type CastCue, type CastStep } from '@/lib/battle-cast';
import {
  BACH_DANG_CREEKS, BACH_DANG_SHOAL, BACH_DANG_STAKES, BATTLE_H, BATTLE_SCENES, BATTLE_W, NOI_BANG_ROAD, PHU_LO_SPANS, QUAN_CANG_PATROLS, QUAN_CANG_SHIPS,
  type BattleScene, type Shape, type Spot,
} from '@/lib/battle-scenes';
import type { EnemyArchetype, TopDownChapter } from '@/lib/topdown-chapters';

export interface BattleOutcome {
  won: boolean;
  stars: number;
  score: number;
  defeated: number;
  hpPercent: number;
  elapsedSec: number;
  mistakes?: string[];
  failReason?: string;
}

/** Khung trận đánh (bản web và bản điện thoại dùng chung) */
export interface BattleCanvasProps {
  chapter: TopDownChapter;
  paused: boolean;
  weaponCode?: string | null;
  /** Trang phục thời Trần đang mặc: vị tướng trong trận mặc đúng bộ đó (lib/tran-costumes.ts) */
  outfitCode?: string | null;
  /** Câu thoại / bước đang hiện (intro-0…, tactic, battle, outro-0…): nhân vật vẽ trong tranh diễn theo */
  cue?: string | null;
  /** Nhân vật đang diễn việc mà câu thoại phải chờ (nút Tiếp đợi) */
  onCastBusy?: (busy: boolean) => void;
  onFinish: (result: BattleOutcome) => void;
  onHudTick?: (hud: { hp: number; maxHp: number; count: number; target: number; task?: string }) => void;
}

export interface WeaponSpec {
  code: string;
  name: string;
  dmgMul: number;
  cd: number;
  reach: number;
  slashColor: string;
  stunSec?: number;
  wideArc?: boolean;
  ranged?: { count: number; spread: number; speed: number; color: string; radius: number; life: number; fire?: boolean };
}

export const BATTLE_WEAPONS: Record<string, WeaponSpec> = {
  'gay-tre': { code: 'gay-tre', name: 'Gậy tre', dmgMul: 1.0, cd: 0.36, reach: 112, slashColor: '#fde047' },
  'kiem-sat': { code: 'kiem-sat', name: 'Kiếm sắt', dmgMul: 1.15, cd: 0.30, reach: 118, slashColor: '#e2e8f0' },
  'truong-thuong': { code: 'truong-thuong', name: 'Trường thương Đông A', dmgMul: 1.18, cd: 0.34, reach: 158, slashColor: '#fbbf24' },
  'dai-dao': { code: 'dai-dao', name: 'Đại đao Sát Thát', dmgMul: 1.38, cd: 0.44, reach: 140, slashColor: '#ef4444', wideArc: true },
  'song-chuy': { code: 'song-chuy', name: 'Song chùy đồng cổ', dmgMul: 1.28, cd: 0.42, reach: 118, slashColor: '#f59e0b', stunSec: 0.95 },
  'cung-no': {
    code: 'cung-no', name: 'Cung nỏ', dmgMul: 1.06, cd: 0.34, reach: 116, slashColor: '#fde68a',
    ranged: { count: 1, spread: 0, speed: 520, color: '#fef08a', radius: 6, life: 0.95 },
  },
  'hoa-tien': {
    code: 'hoa-tien', name: 'Hỏa tiễn Thần cơ', dmgMul: 0.86, cd: 0.48, reach: 116, slashColor: '#fb923c',
    ranged: { count: 3, spread: 0.16, speed: 465, color: '#f97316', radius: 7, life: 0.95, fire: true },
  },
  'long-tuyen-kiem': {
    code: 'long-tuyen-kiem', name: 'Bảo kiếm Long Tuyền', dmgMul: 1.32, cd: 0.28, reach: 136, slashColor: '#fde047',
    ranged: { count: 1, spread: 0, speed: 540, color: '#facc15', radius: 8, life: 0.65 },
  },
};
export const weaponOf = (code?: string | null): WeaponSpec => BATTLE_WEAPONS[code ?? 'gay-tre'] ?? BATTLE_WEAPONS['gay-tre'];

// ------------------------------------------------------------------ địa hình và đường đi
export const CELL = 22;
export const GRID_W = Math.ceil(BATTLE_W / CELL);
export const GRID_H = Math.ceil(BATTLE_H / CELL);
type Move = 'land' | 'water' | 'any';

export function inShape(x: number, y: number, s: Shape): boolean {
  let hit = false;
  for (let i = 0, j = s.length - 2; i < s.length; j = i, i += 2) {
    const yi = s[i + 1]; const yj = s[j + 1];
    if ((yi > y) !== (yj > y) && x < ((s[j] - s[i]) * (y - yi)) / (yj - yi) + s[i]) hit = !hit;
  }
  return hit;
}

/** Bảng ô vuông của tranh: 0 không vào được, 1 đất, 2 nước */
export function buildGround(scene: BattleScene, extraLand: Shape[] = []): Uint8Array {
  const g = new Uint8Array(GRID_W * GRID_H);
  const land = [...scene.land, ...extraLand];
  for (let cy = 0; cy < GRID_H; cy += 1) {
    for (let cx = 0; cx < GRID_W; cx += 1) {
      const x = (cx + 0.5) * CELL; const y = (cy + 0.5) * CELL;
      if (scene.wall?.some((s) => inShape(x, y, s))) continue;
      g[cy * GRID_W + cx] = land.some((s) => inShape(x, y, s)) ? 1 : scene.water.some((s) => inShape(x, y, s)) ? 2 : 0;
    }
  }
  return g;
}

const cellOf = (x: number, y: number) => {
  const cx = Math.min(GRID_W - 1, Math.max(0, Math.floor(x / CELL)));
  const cy = Math.min(GRID_H - 1, Math.max(0, Math.floor(y / CELL)));
  return cy * GRID_W + cx;
};
const passes = (g: number, move: Move) => (move === 'any' ? g > 0 : move === 'land' ? g === 1 : g === 2);

/** Ô đi được gần nhất quanh một điểm */
function nearestCell(ground: Uint8Array, move: Move, x: number, y: number): number {
  const at = cellOf(x, y);
  if (passes(ground[at], move)) return at;
  const cx = at % GRID_W; const cy = Math.floor(at / GRID_W);
  let best = -1; let bd = Infinity;
  for (let r = 1; r < 40 && best < 0; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = cx + dx; const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
        const i = ny * GRID_W + nx;
        if (!passes(ground[i], move)) continue;
        const d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
    }
  }
  return best;
}

/** Khoảng cách (tính theo ô) từ mọi chỗ tới một điểm; -1 là không tới được */
function distanceField(ground: Uint8Array, move: Move, x: number, y: number): Int16Array {
  const f = new Int16Array(GRID_W * GRID_H).fill(-1);
  const from = nearestCell(ground, move, x, y);
  if (from < 0) return f;
  const queue = new Int32Array(GRID_W * GRID_H);
  let head = 0; let tail = 0;
  queue[tail] = from; tail += 1; f[from] = 0;
  while (head < tail) {
    const i = queue[head]; head += 1;
    const cx = i % GRID_W; const cy = (i - cx) / GRID_W;
    for (let k = 0; k < 8; k += 1) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][k]; const dy = [0, 0, 1, -1, 1, -1, 1, -1][k];
      const nx = cx + dx; const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const n = ny * GRID_W + nx;
      if (f[n] >= 0 || !passes(ground[n], move)) continue;
      if (dx && dy && (!passes(ground[cy * GRID_W + nx], move) || !passes(ground[ny * GRID_W + cx], move))) continue;
      f[n] = f[i] + 1; queue[tail] = n; tail += 1;
    }
  }
  return f;
}

// ------------------------------------------------------------------ nhân vật và hiệu ứng
export type FoeLook = 'rider' | 'lancer' | 'rider2' | 'boss' | 'foe' | 'foeboat' | 'junk' | 'grain' | 'moored';
export interface Foe {
  id: number; name: string; kind: EnemyArchetype['kind']; boss: boolean; look: FoeLook; move: Move;
  x: number; y: number; hp: number; maxHp: number; speed: number; damage: number; ranged: boolean; r: number;
  dir: 1 | -1; walk: number; atk: number; flash: number; stun: number; burn: number; stuck: number;
  /** Đang ngã ngựa hoặc chìm (giây còn lại trước khi biến mất) */
  out: number;
  /** Hướng đèn tuần (quân cảng đêm), chặng đường đang đi, đã bị nhử (Bạch Đằng) */
  lamp: number; leg: number; lured: boolean;
  /** Đi theo tuyến có sẵn: thuyền tuần, đoàn kỵ binh rút chạy */
  route?: Spot[];
  /** Đường từ chỗ kéo ra (toán quân trong tranh, mép tranh) vào trận, đi hết mới đánh */
  lane?: Spot[];
}
export interface Ally { x: number; y: number; dir: 1 | -1; walk: number; atk: number; look: string }
export interface Shot { x: number; y: number; vx: number; vy: number; mine: boolean; damage: number; color: string; r: number; life: number; fire?: boolean; raft?: boolean }
export interface Puff { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string }
export interface Note { x: number; y: number; text: string; color: string; life: number; max: number; big?: boolean }
export interface Arc { x: number; y: number; angle: number; r: number; color: string; life: number; max: number; wide?: boolean }
export interface Task { id: string; x: number; y: number; verb: string; doneText: string; done: boolean }
/** Một nhân vật vẽ sẵn trong tranh đang cử động (x, y là chỗ đặt chân) */
export interface CastState {
  spec: CastActor; x: number; y: number; dir: 1 | -1; alpha: number; walk: number; moving: boolean;
  /** Đang chồm lên (giây còn lại), đang giơ ván che tên */
  rear: number; shield: number;
  queue: CastStep[]; t: number; path: Spot[] | null; hop: { from: Spot; to: Spot } | null;
  /** Việc làm cùng lúc với việc đang làm (giơ ván che tên trong lúc thuyền đang đi, bắn tên trong lúc phi ngựa) */
  side: CastStep[]; sideT: number;
  /** Toán quân là cổng của đợt giặc: số tên sẽ tách ra, số tên đã tách ra */
  split: number; spent: number;
  /** Đứng trên thuyền nào (đi theo thuyền), thứ tự vẽ (người trên thuyền vẽ sau thuyền) */
  ride: { id: string; dx: number; dy: number } | null; z: number;
  /** Nhãn tên trên đầu và số giây còn hiện */
  label: string; labelT: number;
  /** Giơ ván về phía nhân vật nào đang bắn; tên đã cắm vào ván (so với giữa tấm ván); lóe sáng khi trúng */
  guard: string | null; arrows: { dx: number; dy: number; ang: number }[]; hit: number;
  /** Dân đã chạy lánh (thắng trận thì quay về); tướng, lính của ta: số giây chờ tới nhát đánh sau */
  fled: boolean; atk: number;
  /** Tướng, lính của ta: chỗ đóng quân – nơi kịch bản để họ đứng lại (đánh xong giặc gần đó thì về chỗ này) */
  post: Spot | null;
}
/** Mũi tên chỉ để nhìn (giặc bắn vào voi, vào thuyền trong lúc kể chuyện); `tid` là nhân vật bị bắn (có ván thì tên cắm vào ván) */
export interface Dart { x: number; y: number; vx: number; vy: number; life: number; tid?: string; splash?: boolean }
export type TidePhase = 'stake' | 'lure' | 'counter';

const ALLY_LOOKS: Record<number, [string, string?]> = {
  1: ['gen-xanh'], 2: ['soldier', 'soldier'], 3: ['gen-vang', 'gen-xanh'], 5: ['soldier', 'spear'], 6: ['gen-luc'],
  7: ['gen-xanh', 'gen-vang'], 8: ['gen-luc', 'soldier'], 9: ['gen-xanh'], 12: ['gen-vang'],
};
const GRAIN_ROUTE: Spot[] = [[880, 80], [700, 220], [520, 400], [330, 600], [120, 720], [40, 450], [300, 380], [600, 560], [860, 260]];
const SEA_EXIT: Spot = [1650, 520];

export interface BattleOptions {
  weapon?: string | null;
  calm?: boolean;
  random?: () => number;
  onFinish: (r: BattleOutcome) => void;
}

/** Giặc lì đòn hơn và đánh nhẹ hơn số gốc của chương, để trận đánh kéo dài chừng một phút mà em vẫn kịp xoay xở */
const FOE_HP = 1.7;
const FOE_DAMAGE = 0.55;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Việc của nhân vật trong tranh xong ngay, không tốn thời gian */
const INSTANT = new Set<CastStep['do']>(['turn', 'shield', 'ride', 'label', 'place', 'say']);
/** Tướng, lính của ta vẽ trong tranh chỉ đánh giặc trong tầm này, không đuổi quá xa chỗ đóng quân */
const CHIEF_SIGHT = 460;
const CHIEF_LEASH = 700;
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** Thứ tự của một việc trên tranh: thứ tự ghi trong `chapter.tasks` (theo lịch sử); việc không ghi thì làm sau cùng */
const taskRank = (chapter: TopDownChapter, id: string) => {
  const i = Object.keys(chapter.tasks ?? {}).indexOf(id);
  return i < 0 ? 99 : i;
};

export function createBattle(chapter: TopDownChapter, opt: BattleOptions) {
  const scene = BATTLE_SCENES[chapter.id] ?? BATTLE_SCENES[1];
  const mode = chapter.gameplayMode;
  const rnd = opt.random ?? Math.random;
  // bỏ Bày kế (01/01/2027, người dùng: "bỏ câu hỏi trắc nghiệm đi, chỉ để chọn vũ khí để bắt đầu vào trận"): em nào cũng cùng máu và sức đánh,
  // vũ khí đổi sức đánh (weaponOf); 3 sao nhờ đánh tốt chứ không nhờ chọn đúng kế
  const maxHp = 120;
  const power = 27;
  const skillMax = Math.max(4, chapter.skill.cooldown);
  const fights = mode === 'combat-push' || mode === 'thanh-da';
  let weapon = weaponOf(opt.weapon);
  /** Vũ khí chỉ bắn (nỏ, hỏa tiễn): đứng xa mà bắn, không chém */
  const archer = () => weapon.code === 'cung-no' || weapon.code === 'hoa-tien';
  const cast = BATTLE_CAST[scene.art];

  const s = {
    time: 0, shake: 0, done: false,
    /** Số giây em chưa thao tác (đi, chạm, bấm nút) */
    quiet: 0,
    hero: { x: scene.start[0], y: scene.start[1], dir: 1 as 1 | -1, face: 0, walk: 0, moving: false, hp: maxHp, maxHp, atk: 0, skill: 0, shield: 0, buff: 0, dive: 0, flash: 0 },
    allies: (ALLY_LOOKS[chapter.id] ?? []).filter(Boolean).map((look, i): Ally => ({
      x: scene.start[0] - 60 - i * 10, y: scene.start[1] + (i ? 44 : -34), dir: 1, walk: i, atk: 0.4, look: look as string,
    })),
    foes: [] as Foe[], shots: [] as Shot[], puffs: [] as Puff[], notes: [] as Note[], arcs: [] as Arc[],
    // 01/01/2027 (người dùng: "chỗ nào hiện làm nhiệm vụ thì để xong rồi mới tới cái khác… phải đi theo trình tự như lịch sử"):
    // việc làm lần lượt theo thứ tự ghi trong `chapter.tasks` (thứ tự lịch sử), chỉ việc đầu tiên chưa xong là đang mở
    tasks: Object.entries(scene.spots ?? {})
      .sort(([a], [b]) => taskRank(chapter, a) - taskRank(chapter, b))
      .map(([id, spot]): Task => ({ id, x: spot.at[0], y: spot.at[1], verb: spot.verb, doneText: chapter.tasks?.[id] ?? '', done: false })),
    /** Đang làm dở một việc: 0 → 1 */
    work: null as null | { kind: 'task' | 'stake' | 'bore'; id: string; t: number; need: number },
    goal: null as null | { x: number; y: number; task?: string; foe?: number; stake?: number; pulse: number },
    spans: PHU_LO_SPANS.map((b) => ({ id: b.id, broken: chapter.id !== 2 })),
    /** Phù Lỗ: cầu đã sập hết, giặc bắn tên dò chỗ nước cạn rồi lội qua sông */
    ford: false,
    stakes: BACH_DANG_STAKES.map(() => false),
    tide: 0.1, tidePhase: 'stake' as TidePhase, lureTime: 0, escaped: 0, blocked: [] as string[],
    defeated: 0, target: chapter.objectiveTarget, bossDown: false, nextId: 1,
    /** Giặc tới theo từng đợt; tướng giặc đi cùng đợt cuối */
    wave: 0, waves: [] as number[], coming: 0, spawn: 0.4, nextGate: -1,
    score: 0, mistakes: [] as string[],
    tip: '', tipTime: 0, warn: '', warnTime: 0,
    ending: 0, result: null as BattleOutcome | null,
    /** Nhân vật vẽ trong tranh, mũi tên của họ, chỗ máy quay nhìn khi đang kể chuyện, các đoạn kịch bản đã diễn */
    cast: (cast?.actors ?? []).map((a): CastState => ({
      spec: a, x: a.home[0] + a.cell[2] / 2, y: a.home[1] + a.cell[3], dir: a.face, alpha: a.hidden ? 0 : 1, walk: 0, moving: false,
      rear: 0, shield: 0, queue: [], t: 0, path: null, hop: null, side: [], sideT: 0, split: 0, spent: 0,
      ride: null, z: a.home[1] + a.cell[3], label: '', labelT: 0, guard: null, arrows: [], hit: 0, fled: false, atk: 0, post: null,
    })),
    darts: [] as Dart[], look: null as Spot | null, cues: [] as string[],
    /** Đồng hồ của nhân vật trong tranh; những nhân vật mà câu thoại đang chờ diễn xong (và chờ tối đa tới lúc nào) */
    castClock: 0, hold: [] as string[], holdUntil: 0,
    /** Nhân vật của em và tướng đi cùng đã xuống thuyền (không vẽ trên bờ nữa) */
    heroAway: false,
  };
  if (mode === 'stealth-sabotage') s.target = QUAN_CANG_SHIPS.length;

  let ground = buildGround(scene, chapter.id === 2 ? PHU_LO_SPANS.map((b) => b.land) : []);
  const groundAt = (x: number, y: number) => ground[cellOf(x, y)];
  // tướng đi cùng đứng cùng phía với em: trên thuyền hoặc trên bờ
  for (const al of s.allies) {
    const c = nearestCell(ground, groundAt(scene.start[0], scene.start[1]) === 2 ? 'water' : 'land', al.x, al.y);
    if (c >= 0) { al.x = ((c % GRID_W) + 0.5) * CELL; al.y = (Math.floor(c / GRID_W) + 0.5) * CELL; }
  }
  const can = (move: Move, x: number, y: number) => x > 10 && y > 10 && x < BATTLE_W - 10 && y < BATTLE_H - 4 && passes(groundAt(x, y), move);
  /** Cỡ nhân vật theo chiều sâu của tranh */
  const sizeAt = (y: number) => {
    const [y1, k1, y2, k2] = scene.depth;
    return k1 + (k2 - k1) * clamp((y - y1) / (y2 - y1), 0, 1);
  };

  // đường đi tới nhân vật của em (cho quân địch) và tới chỗ em chạm (cho nhân vật của em)
  const fields: Partial<Record<Move, { cell: number; at: number; f: Int16Array }>> = {};
  const fieldToHero = (move: Move) => {
    const cell = cellOf(s.hero.x, s.hero.y);
    const old = fields[move];
    if (old && (old.cell === cell || s.time - old.at < 0.3)) return old.f;
    const f = distanceField(ground, move, s.hero.x, s.hero.y);
    fields[move] = { cell, at: s.time, f };
    return f;
  };
  let goalField: { key: string; f: Int16Array } | null = null;
  /** Đường đi của tướng, lính trong tranh tới tên giặc họ đang đánh (đường thẳng bị chặn thì đi vòng) */
  const routes = new Map<string, { key: number; f: Int16Array }>();

  const clear = (move: Move, ax: number, ay: number, bx: number, by: number) => {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 12);
    for (let i = 1; i <= n; i += 1) if (!can(move, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false;
    return true;
  };
  /** Điểm xa nhất trên đường ngắn nhất mà đi thẳng tới được ngay */
  const along = (f: Int16Array, x: number, y: number, move: Move): Spot | null => {
    const at = cellOf(x, y);
    let cx = at % GRID_W; let cy = Math.floor(at / GRID_W);
    let v = f[at] < 0 ? 32000 : f[at];
    let out: Spot | null = null;
    for (let hop = 0; hop < 6; hop += 1) {
      let bx = -1; let by = -1; let bv = v; let bd = 9;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = cx + dx; const ny = cy + dy;
          if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
          const n = f[ny * GRID_W + nx];
          if (n < 0 || n >= v || n > bv) continue;
          // không cắt góc qua chỗ bị chặn
          if (dx && dy && v < 32000 && (f[cy * GRID_W + nx] < 0 || f[ny * GRID_W + cx] < 0)) continue;
          const d = Math.abs(dx) + Math.abs(dy);
          if (n < bv || d < bd) { bv = n; bx = nx; by = ny; bd = d; }
        }
      }
      if (bx < 0) break;
      cx = bx; cy = by; v = bv;
      const px = (cx + 0.5) * CELL; const py = (cy + 0.5) * CELL;
      if (hop > 0 && !clear(move, x, y, px, py)) break;
      if (hop === 0 && f[at] >= 0 && !clear(move, x, y, px, py)) return [(at % GRID_W + 0.5) * CELL, (Math.floor(at / GRID_W) + 0.5) * CELL];
      out = [px, py];
    }
    return out;
  };
  const push = (u: { x: number; y: number }, dx: number, dy: number, move: Move) => {
    const free = !can(move, u.x, u.y);
    if (free || can(move, u.x + dx, u.y + dy)) { u.x += dx; u.y += dy; return true; }
    if (can(move, u.x + dx, u.y)) { u.x += dx; return true; }
    if (can(move, u.x, u.y + dy)) { u.y += dy; return true; }
    return false;
  };

  // ---------------------------------------------------------------- hiệu ứng
  const puff = (x: number, y: number, color: string, n: number, speed = 110, size = 3) => {
    const many = opt.calm ? Math.min(n, 3) : n;
    for (let i = 0; i < many; i += 1) {
      const a = rnd() * Math.PI * 2; const v = (0.3 + rnd() * 0.7) * speed; const life = 0.35 + rnd() * 0.4;
      s.puffs.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, life, max: life, size: size * (0.6 + rnd()), color });
    }
  };
  const note = (x: number, y: number, text: string, color = '#ffffff', big = false) => {
    if (s.notes.length > 14) s.notes.shift();
    s.notes.push({ x, y, text, color, life: big ? 1.5 : 0.9, max: big ? 1.5 : 0.9, big });
  };
  const tip = (text: string, sec = 4) => { s.tip = text; s.tipTime = sec; };
  const warn = (text: string, mistake?: string) => {
    s.warn = text; s.warnTime = 3.6;
    if (mistake && !s.mistakes.includes(mistake)) s.mistakes.push(mistake);
  };
  const jolt = (v: number) => { if (!opt.calm) s.shake = Math.max(s.shake, v); };

  const finish = (won: boolean, patch: Partial<BattleOutcome>, wait: number) => {
    if (s.result) return;
    s.result = {
      won, stars: 0, score: Math.round(s.score), defeated: s.defeated, hpPercent: Math.round((Math.max(0, s.hero.hp) / maxHp) * 100),
      elapsedSec: Math.round(s.time), ...(s.mistakes.length ? { mistakes: [...s.mistakes] } : {}), ...patch,
    };
    s.ending = wait; s.goal = null; s.work = null;
    if (won) cue('won');
  };
  const starsByHp = () => { const hp = (s.hero.hp / maxHp) * 100; return hp >= 65 ? 3 : hp >= 40 ? 2 : 1; };

  // ---------------------------------------------------------------- nhân vật trong tranh diễn theo lời thoại
  const actor = (id: string) => s.cast.find((a) => a.spec.id === id);
  /** Cỡ của nhân vật theo chiều sâu (so với chỗ đứng gốc), chiều cao đang vẽ */
  const castScale = (a: CastState) => sizeAt(a.y) / sizeAt(a.spec.home[1] + a.spec.cell[3]);
  const castHigh = (a: CastState) => a.spec.cell[3] * castScale(a);
  /** Tấm ván che tên: giữa hàng ván (chân ván), hướng về phía giặc bắn tới (ux, uy), cỡ */
  const shieldAt = (a: CastState) => {
    const k = castScale(a); const w = a.spec.cell[2] * k; const h = a.spec.cell[3] * k;
    const g = a.guard ? actor(a.guard) : undefined;
    let ux = -0.9; let uy = -0.44;
    if (g) { const dx = g.x - a.x; const dy = (g.y - castHigh(g) * 0.5) - (a.y - h * 0.6); const d = Math.hypot(dx, dy) || 1; ux = dx / d; uy = dy / d; }
    return { x: a.x + ux * Math.max(w * 0.5, 16 * k), y: a.y - h * 0.3 + uy * h * 0.1, ux, uy, k };
  };
  const dart = (from: CastState, to: CastState) => {
    const x = from.x + (rnd() - 0.5) * from.spec.cell[2] * 0.5; const y = from.y - castHigh(from) * 0.6;
    let tx = to.x + (rnd() - 0.5) * to.spec.cell[2] * 0.4; let ty = to.y - castHigh(to) * (0.35 + rnd() * 0.3);
    if (to.shield > 0) {
      // đang giơ ván: tên bay tới giữa hàng ván
      const sp = shieldAt(to);
      tx = sp.x - sp.uy * (rnd() - 0.5) * 40 * sp.k; ty = sp.y - (14 + rnd() * 44) * sp.k;
    }
    const d = Math.hypot(tx - x, ty - y) || 1; const v = 560;
    s.darts.push({ x, y, vx: ((tx - x) / d) * v, vy: ((ty - y) / d) * v, life: d / v, tid: to.spec.id });
  };
  /** Tên bắn xuống một chỗ (giặc dò nước sông): rơi xuống thì tung bọt nước */
  const dartTo = (from: CastState, to: Spot) => {
    const x = from.x + (rnd() - 0.5) * from.spec.cell[2] * 0.4; const y = from.y - castHigh(from) * 0.6;
    const tx = to[0] + (rnd() - 0.5) * 80; const ty = to[1] + (rnd() - 0.5) * 30;
    const d = Math.hypot(tx - x, ty - y) || 1; const v = 520;
    s.darts.push({ x, y, vx: ((tx - x) / d) * v, vy: ((ty - y) / d) * v, life: d / v, splash: true });
  };
  /**
   * Dân thường chạy lánh theo đường `flee` (01/01/2027, người dùng: "đánh nhau mà dân làng vẫn còn không lo chạy"):
   * giật mình, hô chạy, chạy tới chỗ khuất rồi mờ đi
   */
  const scare = (a: CastState, delay: number, shout: boolean) => {
    const p = a.spec.flee;
    if (!p?.length || a.fled) return;
    a.fled = true; a.t = 0; a.path = null; a.hop = null;
    a.queue = [
      ...(delay > 0 ? [{ do: 'wait', sec: delay } as CastStep] : []),
      { do: 'hop', by: [0, 0], sec: 0.35 },
      ...(shout ? [{ do: 'say', text: 'Chạy mau!' } as CastStep] : []),
      { do: 'go', to: p.map((q): Spot => [q[0], q[1]]), speed: a.spec.gait === 'thuyen' ? 70 : 105 },
      { do: 'fade', sec: 0.5 },
    ];
  };
  /** Thắng trận: dân đã chạy lánh hiện lại ở chỗ cũ */
  const comeBack = (a: CastState) => {
    a.fled = false; a.t = 0; a.path = null; a.hop = null; a.alpha = 0; a.dir = a.spec.face;
    a.x = a.spec.home[0] + a.spec.cell[2] / 2; a.y = a.spec.home[1] + a.spec.cell[3];
    a.queue = [{ do: 'show', sec: 0.6 }];
  };
  const intro = [...chapter.intro.map((_, i) => `intro-${i}`), 'tactic', 'battle'];
  const outro = ['won', ...chapter.outro.map((_, i) => `outro-${i}`)];
  // hai trận dùng chung tranh: ghép đoạn kịch bản, góc máy riêng của trận vào phần chung
  const acts: Record<string, CastCue[]> = { ...(cast?.acts ?? {}), ...(cast?.chapters?.[chapter.id]?.acts ?? {}) };
  const looks: Record<string, Spot> = { ...(cast?.look ?? {}), ...(cast?.chapters?.[chapter.id]?.look ?? {}) };
  const runCue = (name: string) => {
    s.cues.push(name);
    // câu thoại mới: chỉ chờ những việc của chính câu này
    if (/^(intro|outro)-/.test(name)) s.hold = [];
    if (name === 'battle' || name === 'won') s.look = null;
    if (name === 'won' && cast?.heroBoards) {
      s.heroAway = true;
      for (const u of [s.hero, ...s.allies]) puff(u.x, u.y - 20, '#d9b77a', 10, 110, 4);
    }
    // vào trận: dân thường chạy lánh; thắng trận: dân đã chạy lánh quay về chỗ cũ
    if (name === 'battle' && fights) {
      let n = 0;
      for (const a of s.cast) if (a.spec.role === 'dan' && a.spec.flee && a.spec.scare !== 'near' && a.alpha > 0.5) { scare(a, 0.4 + n * 0.25, n === 0); n += 1; }
    }
    if (name === 'won') for (const a of s.cast) if (a.fled && a.spec.back !== false) comeBack(a);
    const look = looks[name];
    if (look) s.look = look;
    for (const c of acts[name] ?? []) {
      (Array.isArray(c.who) ? c.who : [c.who]).forEach((id, i) => {
        const a = actor(id);
        if (!a || (a.fled && !/^(won|outro)/.test(name))) return;
        if (c.now) { a.queue = []; a.t = 0; a.path = null; a.hop = null; }
        if (c.wait) { if (!s.hold.includes(id)) s.hold.push(id); s.holdUntil = s.castClock + 12; }
        const list = c.also ? a.side : a.queue;
        const wait = (c.delay ?? 0) + i * (c.stagger ?? 0);
        if (wait > 0) list.push({ do: 'wait', sec: wait });
        for (let n = 0; n < Math.max(1, c.repeat ?? 1); n += 1) list.push(...c.steps);
      });
    }
  };
  /** Diễn một đoạn kịch bản; đoạn trước chưa diễn (em bấm Bỏ qua lời thoại) thì diễn bù trước, theo thứ tự */
  const cue = (name: string) => {
    if (s.cues.includes(name)) return;
    for (const list of [intro, outro]) {
      const i = list.indexOf(name);
      if (i > 0) for (const prev of list.slice(0, i)) if (!s.cues.includes(prev)) runCue(prev);
    }
    runCue(name);
  };
  /** Làm một việc của nhân vật thêm dt giây (đã làm được `before` giây); xong thì trả về true */
  const castStep = (a: CastState, st: CastStep, before: number, dt: number): boolean => {
    const t = before + dt;
    if (st.do === 'wait') return t >= st.sec;
    if (st.do === 'turn') { a.dir = st.face; return true; }
    if (st.do === 'rear') { if (before === 0) a.rear = st.sec; return t >= st.sec; }
    if (st.do === 'fade') { a.alpha = Math.max(0, a.alpha - dt / Math.max(0.05, st.sec)); return a.alpha <= 0; }
    if (st.do === 'show') { a.alpha = Math.min(1, a.alpha + dt / Math.max(0.05, st.sec)); return a.alpha >= 1; }
    if (st.do === 'shield') { a.shield = st.sec; a.guard = st.from ?? null; return true; }
    if (st.do === 'ride') { a.ride = actor(st.on) ? { id: st.on, dx: st.at[0], dy: st.at[1] } : null; return true; }
    if (st.do === 'label') { a.label = st.text; a.labelT = st.sec; return true; }
    if (st.do === 'place') { a.x = st.at[0]; a.y = st.at[1]; a.path = null; a.hop = null; return true; }
    if (st.do === 'say') { note(a.x, a.y - castHigh(a) - 10, st.text, st.color ?? '#fff3c4', true); return true; }
    if (st.do === 'hop') {
      if (!a.hop) a.hop = { from: [a.x, a.y], to: [a.x + st.by[0], a.y + st.by[1]] };
      const p = Math.min(1, t / Math.max(0.05, st.sec));
      a.x = a.hop.from[0] + (a.hop.to[0] - a.hop.from[0]) * p; a.y = a.hop.from[1] + (a.hop.to[1] - a.hop.from[1]) * p;
      if (p >= 1) a.hop = null;
      return p >= 1;
    }
    if (st.do === 'shoot') {
      const to = st.at ? actor(st.at) : undefined;
      const from = Math.floor((before / st.sec) * st.n); const upto = Math.min(st.n, Math.floor((t / st.sec) * st.n));
      for (let k = from; k < upto; k += 1) { if (to) dart(a, to); else if (st.to) dartTo(a, st.to); }
      return t >= st.sec;
    }
    if (!a.path) {
      if (st.near) {
        // tới cạnh một nhân vật khác (quân giặc vây lấy Trần Bình Trọng); không có nhân vật đó thì thôi
        const b = actor(st.near);
        if (!b) return true;
        a.path = [[b.x + (st.off?.[0] ?? 0), b.y + (st.off?.[1] ?? 0)]];
      } else a.path = st.to ? st.to.map((p): Spot => [p[0], p[1]]) : [[a.x + (st.by?.[0] ?? 0), a.y + (st.by?.[1] ?? 0)] as Spot];
    }
    const p = a.path[0];
    if (p) {
      const dx = p[0] - a.x; const dy = p[1] - a.y; const d = Math.hypot(dx, dy); const v = st.speed * dt;
      // quay đầu khi đi ngang là chính; toán kỵ binh xông xuống dốc thì giữ hướng cũ
      if (Math.abs(dx) > Math.abs(dy) * 0.5 && Math.abs(dx) > 2) a.dir = dx > 0 ? 1 : -1;
      if (d <= v) { a.x = p[0]; a.y = p[1]; a.path.shift(); } else { a.x += (dx / d) * v; a.y += (dy / d) * v; }
      a.moving = true; a.walk += dt;
    }
    if (a.path.length) return false;
    a.path = null;
    return true;
  };
  const animateCast = (dt: number) => {
    s.castClock += dt;
    for (const a of s.cast) {
      a.rear = Math.max(0, a.rear - dt); a.shield = Math.max(0, a.shield - dt); a.moving = false;
      a.labelT = Math.max(0, a.labelT - dt); a.hit = Math.max(0, a.hit - dt);
      if (a.shield <= 0 && a.arrows.length) a.arrows = [];
      // việc tức thời (quay đầu, giơ ván, lên thuyền, hiện nhãn) xong thì làm luôn việc kế trong cùng khung hình
      for (let n = 0; n < 6; n += 1) {
        const st = a.queue[0];
        if (!st) break;
        const before = a.t; a.t += dt;
        if (!castStep(a, st, before, dt)) break;
        a.queue.shift(); a.t = 0;
        if (!INSTANT.has(st.do)) break;
      }
      for (let n = 0; n < 6; n += 1) {
        const sd = a.side[0];
        if (!sd) break;
        const before = a.sideT; a.sideT += dt;
        if (!castStep(a, sd, before, dt)) break;
        a.side.shift(); a.sideT = 0;
        if (!INSTANT.has(sd.do)) break;
      }
    }
    // người đứng trên thuyền đi theo thuyền (thuyền quay đầu thì chỗ đứng lật theo)
    for (const a of s.cast) {
      const b = a.ride ? actor(a.ride.id) : undefined;
      if (a.ride && b) { const m = b.dir === b.spec.face ? 1 : -1; a.x = b.x + a.ride.dx * m; a.y = b.y + a.ride.dy; a.z = b.y + 0.5; } else a.z = a.y;
    }
    for (const d of s.darts) {
      d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      const t = d.life <= 0 && d.tid ? actor(d.tid) : undefined;
      if (t && t.shield > 0) {
        // tên cắm vào ván, mảnh gỗ văng ra
        const sp = shieldAt(t);
        t.arrows.push({ dx: d.x - sp.x, dy: d.y - sp.y, ang: Math.atan2(d.vy, d.vx) });
        if (t.arrows.length > 14) t.arrows.shift();
        t.hit = 0.18; puff(d.x, d.y, '#e7c48a', 3, 60, 2);
      }
      if (d.life <= 0 && d.splash) puff(d.x, d.y, '#e0f2fe', 3, 50, 2);
    }
    if (s.darts.length) s.darts = s.darts.filter((d) => d.life > 0);
  };
  /** Toán quân là cổng thứ `gi` của trận (nếu cổng đó là một nhân vật trong tranh) */
  const gateActor = (gi: number) => {
    const from = scene.gates?.[gi]?.from;
    return typeof from === 'string' ? actor(from) : undefined;
  };

  // ---------------------------------------------------------------- quân địch
  const lookOf = (kind: EnemyArchetype['kind'], boss: boolean): FoeLook => {
    if (scene.foeMove === 'water') return kind === 'supply-ship' ? 'grain' : boss || kind === 'ship' ? 'junk' : 'foeboat';
    if (boss) return 'boss';
    if (kind === 'cavalry') return (['rider', 'lancer', 'rider2'] as const)[Math.floor(rnd() * 3)];
    return 'foe';
  };
  const RADIUS: Record<FoeLook, number> = { rider: 24, lancer: 24, rider2: 24, boss: 30, foe: 20, foeboat: 46, junk: 56, grain: 58, moored: 64 };

  const addFoe = (o: { boss?: boolean; at?: Spot; gate?: number; kind?: EnemyArchetype['kind']; name?: string; hp?: number; speed?: number; look?: FoeLook } = {}) => {
    const arch = chapter.enemyTypes[Math.floor(rnd() * chapter.enemyTypes.length)];
    const boss = Boolean(o.boss);
    const kind = o.kind ?? (boss ? 'boss' : arch.kind);
    const look = o.look ?? lookOf(kind, boss);
    let at = o.at ?? (boss && o.gate === undefined ? scene.boss : undefined);
    // kéo ra từ một cổng: từ chính toán quân vẽ trong tranh (toán đó mờ dần khi từng tên tách ra) hoặc từ mép tranh
    const gate = o.gate === undefined ? undefined : scene.gates?.[o.gate];
    if (gate && !at) {
      const band = gateActor(o.gate as number);
      if (band && band.alpha > 0.02) {
        at = [band.x + (rnd() - 0.5) * band.spec.cell[2] * 0.5, band.y - 4];
        band.spent += 1; band.alpha = Math.max(0, 1 - band.spent / Math.max(1, band.split));
      } else if (typeof gate.from !== 'string') at = gate.from;
      else at = gate.lane?.[0];
      if (at) puff(at[0], at[1] - 8, '#d9b77a', 10, 120, 4);
    }
    if (!at) {
      const far = scene.foes.filter(([x, y]) => Math.hypot(x - s.hero.x, y - s.hero.y) > 300);
      const list = far.length ? far : scene.foes;
      at = list[Math.floor(rnd() * list.length)];
    }
    const hp = o.hp ?? Math.round(FOE_HP * (boss ? 230 + chapter.id * 16 : arch.hp * (1 + (chapter.id - 1) * 0.02)));
    const foe: Foe = {
      id: s.nextId, name: o.name ?? (boss ? chapter.bossName : ''), kind, boss, look, move: s.ford ? 'any' : scene.foeMove,
      x: at[0] + (rnd() - 0.5) * 24, y: at[1] + (rnd() - 0.5) * 18, hp, maxHp: hp,
      speed: o.speed ?? (boss ? 96 : arch.speed), damage: Math.round(FOE_DAMAGE * (boss ? 16 : arch.damage)), ranged: boss || Boolean(arch.ranged), r: RADIUS[look] * (boss ? 1.15 : 1),
      dir: at[0] > s.hero.x ? -1 : 1, walk: rnd() * 6, atk: 1.2, flash: 0, stun: 0, burn: 0, stuck: 0, out: 0, lamp: rnd() * 6.28, leg: 0, lured: false,
    };
    if (gate?.lane) foe.lane = gate.lane.map((p): Spot => [p[0], p[1]]);
    if (kind === 'supply-ship') {
      let bd = Infinity;
      GRAIN_ROUTE.forEach((p, i) => { const d = Math.hypot(p[0] - foe.x, p[1] - foe.y); if (d < bd) { bd = d; foe.leg = i; } });
    }
    s.nextId += 1;
    s.foes.push(foe);
    if (boss && mode === 'combat-push') { tip(`${chapter.bossName} tới!`, 3.4); puff(foe.x, foe.y - 30, '#ef4444', 18, 150); }
    return foe;
  };

  const hurtFoe = (e: Foe, raw: number, from?: { x: number; y: number }, color = '#ffffff') => {
    if (e.hp <= 0) return;
    const dmg = Math.max(5, Math.round(raw * (s.hero.buff > 0 ? 1.35 : 1)));
    e.hp -= dmg; e.flash = 0.16;
    const k = sizeAt(e.y);
    if (from && e.look !== 'moored') {
      const a = Math.atan2(e.y - from.y, e.x - from.x); const d = (e.boss ? 8 : e.move === 'water' ? 10 : 22) * k;
      push(e, Math.cos(a) * d, Math.sin(a) * d, e.move);
    }
    note(e.x + (rnd() - 0.5) * 16, e.y - 70 * k, `${dmg}`, color);
    puff(e.x, e.y - 30 * k, '#fbbf24', 6, 110);
    if (e.hp > 0) return;
    e.out = 0.9;
    s.defeated += 1;
    s.score += e.boss ? 520 : e.kind === 'supply-ship' ? 170 : 110;
    puff(e.x, e.y - 24 * k, e.move === 'water' ? '#bae6fd' : '#e7c48a', e.boss ? 30 : 14, 150, 4);
    if (e.boss) {
      s.bossDown = true; jolt(9);
      note(e.x, e.y - 100 * k, chapter.id === 8 ? 'Thoát Hoan bỏ chạy!' : chapter.id === 12 ? 'Bắt sống Ô Mã Nhi!' : `Thắng ${chapter.bossName}!`, '#fde047', true);
    }
    if (s.goal?.foe === e.id) s.goal = null;
  };
  const hurtHero = (raw: number) => {
    const h = s.hero;
    const dmg = h.shield > 0 ? Math.round(raw * 0.25) : raw;
    h.hp = Math.max(0, h.hp - dmg); h.flash = 0.2; jolt(4);
    note(h.x, h.y - 112 * sizeAt(h.y), `-${dmg}`, h.shield > 0 ? '#93c5fd' : '#fca5a5');
  };
  const shoot = (from: { x: number; y: number }, to: { x: number; y: number }, speed: number, damage: number, life = 1.5) => {
    const a = Math.atan2(to.y - 30 - (from.y - 30), to.x - from.x);
    s.shots.push({ x: from.x, y: from.y - 30, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, mine: false, damage, color: '#f87171', r: 5, life });
  };

  // ---------------------------------------------------------------- mở màn
  if (mode === 'combat-push') {
    const n = s.target >= 12 ? 4 : 3;
    s.waves = Array.from({ length: n }, (_, i) => Math.floor((s.target + i) / n));
  }
  else if (mode === 'thanh-da') {
    for (let i = 0; i < Math.min(2, scene.foes.length); i += 1) addFoe(scene.gates?.length ? { gate: (s.nextGate += 1) % scene.gates.length } : { at: scene.foes[i] });
  }
  else if (mode === 'stealth-sabotage') {
    QUAN_CANG_SHIPS.forEach((p, i) => addFoe({ at: p.at, kind: 'ship', look: 'moored', hp: 90, speed: 0, name: `Chiến thuyền ${i + 1}` }));
    s.foes.forEach((f, i) => { f.x = QUAN_CANG_SHIPS[i].at[0]; f.y = QUAN_CANG_SHIPS[i].at[1]; f.lamp = i * 1.7; });
    QUAN_CANG_PATROLS.forEach((route) => { addFoe({ at: route[0], kind: 'ship', look: 'foeboat', speed: 74, name: 'Thuyền tuần' }).route = route; });
  }
  tip(mode === 'bach-dang-master' ? 'Nước đang cạn: cắm cọc vào 8 chỗ sáng' : scene.goal, 5);

  const alive = () => s.foes.filter((e) => e.hp > 0);
  const fighting = () => fights || (mode === 'bach-dang-master' && s.tidePhase === 'counter');

  // ---------------------------------------------------------------- đánh thường
  const strike = () => {
    const h = s.hero;
    if (s.result || h.atk > 0 || s.work || !fighting()) return;
    h.atk = weapon.cd;
    const k = sizeAt(h.y);
    let near: Foe | null = null; let bd = (weapon.ranged ? 360 : Math.max(170, weapon.reach + 50)) * Math.max(0.8, k);
    for (const e of s.foes) { if (e.hp > 0) { const d = gap(h, e) - e.r * 0.5; if (d < bd) { bd = d; near = e; } } }
    if (near) { h.face = Math.atan2(near.y - h.y, near.x - h.x); h.dir = near.x >= h.x ? 1 : -1; }
    const boat = groundAt(h.x, h.y) === 2;
    const reach = (boat ? Math.max(140, weapon.reach + 20) : weapon.reach) * k;
    const dmg = Math.round(power * weapon.dmgMul);
    const arrowsOnly = archer();
    let hit = false;
    if (!arrowsOnly) {
      s.arcs.push({ x: h.x, y: h.y - 34 * k, angle: h.face, r: weapon.wideArc ? reach * 1.2 : reach, color: weapon.slashColor, life: 0.2, max: 0.2, wide: weapon.wideArc });
      for (const e of s.foes) {
        if (e.hp <= 0 || gap(h, e) > reach + e.r * k) continue;
        if (weapon.stunSec) e.stun = Math.max(e.stun, weapon.stunSec);
        hurtFoe(e, dmg, h); hit = true;
      }
    }
    if (weapon.ranged || (boat && !hit)) {
      const g = weapon.ranged ?? { count: 1, spread: 0, speed: 440, color: '#fbbf24', radius: 6, life: 0.75, fire: true };
      for (let i = 0; i < g.count; i += 1) {
        const a = h.face + (i - (g.count - 1) / 2) * g.spread;
        s.shots.push({
          x: h.x + Math.cos(a) * 20, y: h.y - 34 * k + Math.sin(a) * 20, vx: Math.cos(a) * g.speed, vy: Math.sin(a) * g.speed, mine: true,
          damage: weapon.ranged ? (weapon.code === 'long-tuyen-kiem' ? Math.round(dmg * 0.68) : dmg) : Math.round(dmg * 0.8), color: g.color, r: g.radius, life: g.life, fire: g.fire,
        });
      }
    }
    if (hit) jolt(weapon.wideArc || weapon.stunSec ? 5 : 3);
  };

  // ---------------------------------------------------------------- nút chính
  /** Việc đang mở: việc đầu tiên chưa làm theo thứ tự lịch sử; việc sau chỉ mở khi việc trước đã xong */
  const current = () => s.tasks.find((t) => !t.done);
  const nearTask = (d = 66) => { const t = current(); return t && gap(s.hero, t) <= d ? t : undefined; };
  const moored = () => s.foes.filter((e) => e.hp > 0 && e.look === 'moored');
  const nearShip = () => moored().find((e) => gap(s.hero, e) <= e.r + 60);
  /** Bạch Đằng: cọc cắm lần lượt, cắm xong chỗ này mới hiện chỗ sau */
  const nextStake = () => s.stakes.findIndex((v) => !v);
  const nearStake = (d = 78) => {
    const i = nextStake(); const p = BACH_DANG_STAKES[i];
    return p && Math.hypot(p.at[0] - s.hero.x, p.at[1] - s.hero.y) <= d ? i : -1;
  };
  const nearCreek = () => BACH_DANG_CREEKS.find((c) => Math.hypot(c.at[0] - s.hero.x, c.at[1] - s.hero.y) <= c.r);

  const startLure = () => {
    if (mode !== 'bach-dang-master' || s.tidePhase !== 'stake') return;
    s.tidePhase = 'lure'; s.lureTime = 0;
    tip('Nước lên che kín cọc. Chèo lại gần thuyền giặc để nhử chúng vào bãi cọc', 6);
    cue('tide-lure');
    // thuyền giặc từ thượng nguồn (mép trên tranh) xuôi xuống, không hiện ra giữa sông
    scene.foes.forEach((p, i) => {
      const e = addFoe({ at: [p[0], -90 - i * 60], boss: i === 0, kind: i === 0 ? 'boss' : 'ship', hp: i === 0 ? 360 : 190, speed: 78, look: 'junk', name: i === 0 ? chapter.bossName : undefined });
      e.x = p[0]; e.y = -90 - i * 60; e.lane = [[p[0], p[1]]];
    });
  };

  const skill = () => {
    const h = s.hero;
    if (h.skill > 0) return;
    h.skill = skillMax;
    const k = sizeAt(h.y); const kind = chapter.skill.kind;
    note(h.x, h.y - 130 * k, chapter.skill.name, '#fde047', true); jolt(8);
    const ring = (r: number, color: string) => s.arcs.push({ x: h.x, y: h.y - 20 * k, angle: 0, r: r * k, color, life: 0.36, max: 0.36, wide: true });
    const each = (r: number, fn: (e: Foe) => void) => { for (const e of s.foes) if (e.hp > 0 && gap(h, e) <= r * k + e.r) fn(e); };
    if (kind === 'shield-wave') {
      h.shield = 4.4; h.hp = Math.min(maxHp, h.hp + 22); ring(200, '#60a5fa');
      each(205, (e) => { e.stun = 2.2; hurtFoe(e, power * 1.9, h, '#93c5fd'); });
    } else if (kind === 'banner-charge') {
      h.buff = 5.5; const a = h.face;
      for (let i = 0; i < 11; i += 1) push(h, Math.cos(a) * 15, Math.sin(a) * 15, 'any');
      ring(180, '#f87171'); puff(h.x, h.y - 20, '#facc15', 22, 200, 4);
      each(215, (e) => { e.stun = 1.4; hurtFoe(e, power * 2.35, h, '#fde047'); });
    } else if (kind === 'fire-barrage') {
      for (let i = 0; i < 12; i += 1) {
        const a = h.face + (i - 5.5) * 0.24;
        s.shots.push({ x: h.x, y: h.y - 30 * k, vx: Math.cos(a) * 450, vy: Math.sin(a) * 450, mine: true, damage: Math.round(power * 1.55), color: '#fb923c', r: 9, life: 1.05, fire: true });
      }
    } else if (kind === 'water-strike') {
      ring(290, '#38bdf8'); puff(h.x, h.y - 10, '#bae6fd', 26, 190, 4);
      each(290, (e) => { e.burn = 3.5; hurtFoe(e, power * (e.kind === 'supply-ship' ? 2.9 : 2.1), h, '#7dd3fc'); });
    } else {
      h.buff = 5.5; h.hp = Math.min(maxHp, h.hp + 16); ring(240, '#facc15');
      each(240, (e) => { e.stun = 2; hurtFoe(e, power * 2, h, '#fde047'); });
    }
  };

  const act = () => {
    const h = s.hero;
    if (s.result || s.work) return;
    if (mode === 'council-plan' || mode === 'thanh-da') {
      const t = nearTask();
      if (t) { s.work = { kind: 'task', id: t.id, t: 0, need: 1.2 }; s.goal = null; return; }
      if (mode === 'thanh-da' && alive().some((e) => gap(h, e) < 240)) { skill(); return; }
      const next = current();
      if (next) s.goal = { x: next.x, y: next.y, task: next.id, pulse: 1 };
      return;
    }
    if (mode === 'stealth-sabotage') {
      const ship = nearShip();
      if (ship) { s.work = { kind: 'bore', id: String(ship.id), t: 0, need: 1.8 }; h.dive = Math.max(h.dive, 2); s.goal = null; return; }
      if (h.skill <= 0) { h.skill = 6; h.dive = 4.6; puff(h.x, h.y - 6, '#7dd3fc', 14, 110); }
      return;
    }
    if (mode === 'bach-dang-master') {
      if (s.tidePhase === 'stake') {
        const i = nearStake();
        if (i >= 0) { s.work = { kind: 'stake', id: String(i), t: 0, need: 0.6 }; s.goal = null; return; }
        const creek = nearCreek();
        if (creek) {
          if (!s.blocked.includes(creek.name)) s.blocked.push(creek.name);
          s.score = Math.max(0, s.score - 50);
          warn('Đừng cắm cọc ở đây! Bè lửa của quân ta giấu trong lạch này', 'Cắm cọc chặn lạch giấu bè lửa');
          return;
        }
        const bi = nextStake();
        if (bi >= 0) s.goal = { x: BACH_DANG_STAKES[bi].at[0], y: BACH_DANG_STAKES[bi].at[1], stake: bi, pulse: 1 };
        return;
      }
      if (h.skill > 0) return;
      if (s.tidePhase === 'lure') {
        h.skill = 3; note(h.x, h.y - 130, 'Đuổi theo ta đi!', '#fde047', true);
        for (const e of s.foes) e.lured = true;
        return;
      }
      h.skill = 5; jolt(8);
      const open = BACH_DANG_CREEKS.filter((c) => !s.blocked.includes(c.name));
      const from = open.length ? open : BACH_DANG_CREEKS.slice(0, 1);
      const n = Math.max(3, 8 - s.blocked.length * 2);
      for (let i = 0; i < n; i += 1) {
        const c = from[i % from.length]; const ships = alive();
        const e = ships.find((x) => x.stuck > 0 && rnd() < 0.7) ?? ships[i % Math.max(1, ships.length)];
        const a = e ? Math.atan2(e.y - 20 - c.at[1], e.x - c.at[0]) + (rnd() - 0.5) * 0.16 : 0.4;
        s.shots.push({ x: c.at[0] + (rnd() - 0.5) * 30, y: c.at[1] + (rnd() - 0.5) * 20, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, mine: true, damage: Math.round(power * 2.1), color: '#f97316', r: 14, life: 3.4, fire: true, raft: true });
      }
      return;
    }
    skill();
  };

  /** Chạm vào tranh: tới chỗ đó, tới việc cần làm hoặc đuổi theo quân địch */
  const tap = (x: number, y: number) => {
    if (s.result || s.work) return;
    const t = current();
    if (t && Math.hypot(t.x - x, t.y - 30 - y) <= 62) { s.goal = { x: t.x, y: t.y, task: t.id, pulse: 1 }; return; }
    if (mode === 'bach-dang-master' && s.tidePhase === 'stake') {
      const i = nextStake(); const p = BACH_DANG_STAKES[i];
      if (p && Math.hypot(p.at[0] - x, p.at[1] - 16 - y) <= 62) { s.goal = { x: p.at[0], y: p.at[1], stake: i, pulse: 1 }; return; }
    }
    const e = s.foes.find((f) => f.hp > 0 && Math.hypot(f.x - x, f.y - 34 * sizeAt(f.y) - y) <= f.r + 30);
    if (e && (fighting() || e.look === 'moored')) { s.goal = { x: e.x, y: e.y, foe: e.id, pulse: 1 }; return; }
    const f = fieldToHero('any');
    if (f[cellOf(x, y)] >= 0) { s.goal = { x, y, pulse: 1 }; return; }
    let best = -1; let bd = Infinity;
    for (let i = 0; i < f.length; i += 1) {
      if (f[i] < 0) continue;
      const d = Math.hypot(((i % GRID_W) + 0.5) * CELL - x, (Math.floor(i / GRID_W) + 0.5) * CELL - y);
      if (d < bd) { bd = d; best = i; }
    }
    if (best >= 0) s.goal = { x: ((best % GRID_W) + 0.5) * CELL, y: (Math.floor(best / GRID_W) + 0.5) * CELL, pulse: 1 };
  };

  const finishWork = (w: NonNullable<typeof s.work>) => {
    const h = s.hero;
    if (w.kind === 'task') {
      const t = s.tasks.find((k) => k.id === w.id);
      if (!t || t.done) return;
      t.done = true; s.score += 180;
      puff(t.x, t.y - 30, '#facc15', 20, 150, 4); tip(t.doneText, 4.2);
      cue(`task-${t.id}`);
      const span = s.spans.find((b) => b.id === t.id);
      if (span) {
        span.broken = true; jolt(7);
        const b = PHU_LO_SPANS.find((k) => k.id === t.id);
        if (b) for (let i = 0; i < 5; i += 1) puff(b.from[0] + ((b.to[0] - b.from[0]) * i) / 4, b.from[1] + ((b.to[1] - b.from[1]) * i) / 4 + 20, '#e0f2fe', 7, 130, 4);
        ground = buildGround(scene, PHU_LO_SPANS.filter((k) => !s.spans.find((q) => q.id === k.id)?.broken).map((k) => k.land));
        delete fields.land; delete fields.any; goalField = null; routes.clear();
        for (const e of s.foes) if (b && e.hp > 0 && inShape(e.x, e.y, b.land)) { note(e.x, e.y - 90, 'Rơi xuống sông!', '#7dd3fc', true); hurtFoe(e, 9999); }
        if (!s.ford && s.spans.every((q) => q.broken)) {
          // cầu sập hết: như sử chép, giặc phải bắn tên dò chỗ nước cạn rồi lội qua sông (dưới nước đi chậm)
          s.ford = true;
          for (const e of s.foes) if (e.hp > 0) e.move = 'any';
          tip('Cầu đã sập! Giặc phải dò chỗ nước cạn để lội qua sông', 4.5);
        }
      }
      const left = s.tasks.filter((k) => !k.done).length;
      if (!left) {
        finish(true, { stars: starsByHp(), score: s.score + 350, defeated: s.tasks.length }, chapter.id === 11 ? 9 : 1.6);
        if (chapter.id === 11) {
          tip('Kỵ binh giặc rút qua đây và rơi vào bẫy!', 9);
          // kỵ binh giặc phi vào từ mép trên tranh theo đường rút, lần lượt từng tên
          const road: Spot[] = [[NOI_BANG_ROAD[0][0], -60], ...NOI_BANG_ROAD];
          for (let i = 0; i < 6; i += 1) Object.assign(addFoe({ at: road[0], kind: 'cavalry', speed: 250 }), { route: road, leg: 0, atk: i * 0.45, x: road[0][0], y: road[0][1] });
        }
      } else if (mode === 'thanh-da' && alive().length < 3) addFoe(scene.gates?.length ? { gate: (s.nextGate += 1) % scene.gates.length } : {});
      return;
    }
    if (w.kind === 'bore') {
      const e = s.foes.find((f) => String(f.id) === w.id);
      if (e) { puff(e.x, e.y, '#7dd3fc', 26, 160, 4); hurtFoe(e, 400, undefined, '#7dd3fc'); note(e.x, e.y - 90, 'Thuyền giặc chìm!', '#7dd3fc', true); jolt(8); }
      return;
    }
    const i = Number(w.id);
    if (s.stakes[i]) return;
    s.stakes[i] = true; s.score += 65;
    const n = s.stakes.filter(Boolean).length;
    puff(h.x, h.y - 10, '#d4b475', 14, 110, 4); note(h.x, h.y - 110, `${n}/8`, '#fde047', true);
    if (n >= s.stakes.length) startLure();
  };

  // ---------------------------------------------------------------- mỗi khung hình
  const stepHero = (dt: number, stick: { x: number; y: number }) => {
    const h = s.hero;
    let mx = stick.x; let my = stick.y;
    const len = Math.hypot(mx, my);
    if (len > 0.1) { mx /= Math.max(1, len); my /= Math.max(1, len); s.goal = null; if (s.work) s.work = null; }
    else if (s.work) { mx = 0; my = 0; }
    else if (s.goal) {
      const g = s.goal;
      g.pulse = Math.max(0, g.pulse - dt);
      if (g.foe !== undefined) {
        const e = s.foes.find((f) => f.id === g.foe && f.hp > 0);
        if (!e) s.goal = null; else { g.x = e.x; g.y = e.y; }
      }
      if (s.goal) {
        const d = Math.hypot(g.x - h.x, g.y - h.y);
        const e = g.foe !== undefined ? s.foes.find((f) => f.id === g.foe) : null;
        // nỏ, hỏa tiễn dừng cách giặc để bắn, trong tầm tự bắn (tầm co theo cỡ người trong tranh); kiếm (cả bảo kiếm Long Tuyền
        // có phóng kiếm khí) áp sát để chém. Trước 02/01/2027 chỗ dừng luôn cách 220 nên ở tranh người vẽ nhỏ (Bình Lệ Nguyên) nỏ,
        // hỏa tiễn dừng ngoài tầm tự bắn, còn bảo kiếm Long Tuyền dừng ngoài tầm chém (Vân Đồn): em đứng yên chịu tên
        const stop = e ? (e.look === 'moored' ? e.r + 44 : archer() ? 200 * Math.max(0.75, sizeAt(h.y)) : weapon.reach * 0.7 * sizeAt(h.y)) : 10;
        if (d <= stop) {
          mx = 0; my = 0;
          if (g.task || g.stake !== undefined || e?.look === 'moored') { s.goal = null; act(); }
          else if (!e) s.goal = null;
        } else if (clear('any', h.x, h.y, g.x, g.y)) { mx = (g.x - h.x) / d; my = (g.y - h.y) / d; }
        else {
          const key = String(cellOf(g.x, g.y));
          if (goalField?.key !== key) goalField = { key, f: distanceField(ground, 'any', g.x, g.y) };
          const p = along(goalField.f, h.x, h.y, 'any');
          if (p) { const q = Math.hypot(p[0] - h.x, p[1] - h.y) || 1; mx = (p[0] - h.x) / q; my = (p[1] - h.y) / q; }
          else { mx = 0; my = 0; s.goal = null; }
        }
      }
    }
    h.moving = Math.abs(mx) + Math.abs(my) > 0.05;
    if (!h.moving) return;
    const boat = groundAt(h.x, h.y) === 2;
    const v = 254 * (h.buff > 0 ? 1.18 : 1) * (boat ? 0.9 : 1) * (0.45 + 0.55 * sizeAt(h.y));
    const ok = push(h, mx * v * dt, my * v * dt, 'any');
    if (!ok && s.goal) s.goal = null;
    h.face = Math.atan2(my, mx); h.walk += dt;
    if (Math.abs(mx) > 0.12) h.dir = mx > 0 ? 1 : -1;
    if (!opt.calm && rnd() < dt * 7) puff(h.x - h.dir * 24, h.y - 2, boat ? '#e0f2fe' : '#d9b77a', 1, 26, 4);
  };

  const stepAllies = (dt: number) => {
    const h = s.hero;
    s.allies.forEach((al, i) => {
      al.atk = Math.max(0, al.atk - dt);
      let foe: Foe | null = null; let bd = 240;
      if (fighting()) for (const e of s.foes) { if (e.hp > 0) { const d = gap(al, e); if (d < bd) { bd = d; foe = e; } } }
      const gx = foe ? foe.x : h.x - h.dir * (70 + i * 16); const gy = foe ? foe.y : h.y + (i ? 40 : -34);
      const d = Math.hypot(gx - al.x, gy - al.y);
      if (d > (foe ? 46 + foe.r : 24)) {
        let dx = (gx - al.x) / d; let dy = (gy - al.y) / d;
        if (!clear('any', al.x, al.y, gx, gy)) { const p = along(fieldToHero('any'), al.x, al.y, 'any'); if (p) { const q = Math.hypot(p[0] - al.x, p[1] - al.y) || 1; dx = (p[0] - al.x) / q; dy = (p[1] - al.y) / q; } }
        const v = 226 * (0.45 + 0.55 * sizeAt(al.y));
        push(al, dx * v * dt, dy * v * dt, 'any'); al.walk += dt;
        if (Math.abs(dx) > 0.15) al.dir = dx > 0 ? 1 : -1;
      }
      // tướng đi cùng đánh theo em: em đứng yên không bấm gì thì họ cũng chờ
      if (foe && d <= 86 + foe.r && al.atk <= 0 && s.quiet < 3) {
        al.atk = 0.95; al.dir = foe.x >= al.x ? 1 : -1;
        hurtFoe(foe, Math.round(power * (i ? 0.5 : 0.7)), al, '#fef3c7');
        s.arcs.push({ x: al.x, y: al.y - 30 * sizeAt(al.y), angle: Math.atan2(foe.y - al.y, foe.x - al.x), r: 66 * sizeAt(al.y), color: '#fde68a', life: 0.16, max: 0.16 });
      }
    });
  };

  const stepFoes = (dt: number) => {
    const h = s.hero;
    for (const e of s.foes) {
      if (e.hp <= 0) { e.out -= dt; continue; }
      e.flash = Math.max(0, e.flash - dt); e.stun = Math.max(0, e.stun - dt); e.stuck = Math.max(0, e.stuck - dt); e.atk = Math.max(0, e.atk - dt);
      if (e.burn > 0) {
        const before = Math.floor(e.burn * 2); e.burn = Math.max(0, e.burn - dt);
        if (rnd() < dt * 9) puff(e.x + (rnd() - 0.5) * e.r, e.y - 40, '#fb923c', 1, 40, 5);
        if (Math.floor(e.burn * 2) !== before) hurtFoe(e, e.stuck > 0 ? 22 : 11, undefined, '#fdba74');
        if (e.hp <= 0) continue;
      }
      const k = sizeAt(e.y); const d = gap(e, h);
      // đang trên đường vào trận (từ toán quân trong tranh, từ mép tranh)
      if (e.lane?.length) {
        const p = e.lane[0]; const q = Math.hypot(p[0] - e.x, p[1] - e.y);
        if (q < 16) e.lane.shift();
        else {
          const v = e.speed * (0.45 + 0.55 * k) * 1.1;
          e.x += ((p[0] - e.x) / q) * v * dt; e.y += ((p[1] - e.y) / q) * v * dt; e.walk += dt;
          if (Math.abs(p[0] - e.x) > 6) e.dir = p[0] > e.x ? 1 : -1;
          if (!opt.calm && rnd() < dt * 4) puff(e.x - e.dir * 20, e.y - 2, e.move === 'water' || groundAt(e.x, e.y) === 2 ? '#e0f2fe' : '#d9b77a', 1, 22, 4);
        }
        continue;
      }

      if (mode === 'stealth-sabotage') {
        if (e.route) {
          const p = e.route[e.leg % e.route.length]; const q = Math.hypot(p[0] - e.x, p[1] - e.y);
          if (q < 16) e.leg += 1;
          else { e.x += ((p[0] - e.x) / q) * e.speed * dt; e.y += ((p[1] - e.y) / q) * e.speed * dt; e.dir = p[0] > e.x ? 1 : -1; e.walk += dt; }
          e.lamp = (e.dir > 0 ? 0 : Math.PI) + Math.sin(s.time * 1.3 + e.id) * 0.7;
        } else e.lamp += dt * 0.75;
        if (h.dive <= 0 && d < (e.route ? 230 : 200) && !s.work) {
          let diff = Math.atan2(h.y - e.y, h.x - e.x) - e.lamp;
          diff = Math.atan2(Math.sin(diff), Math.cos(diff));
          if (Math.abs(diff) < 0.36 && e.atk <= 0) { e.atk = 1.2; note(e.x, e.y - 90, 'Bị lộ!', '#fca5a5', true); shoot(e, h, 320, 14, 1.2); }
        }
        continue;
      }

      if (mode === 'bach-dang-master') {
        const inside = inShape(e.x, e.y, BACH_DANG_SHOAL);
        if (s.tidePhase === 'counter' && s.tide < 0.5 && e.stuck <= 0 && inside) {
          const on = BACH_DANG_STAKES.some((p, i) => s.stakes[i] && Math.hypot(p.at[0] - e.x, p.at[1] - e.y) < 92);
          if (on) { e.stuck = 5; hurtFoe(e, 46, undefined, '#fde68a'); note(e.x, e.y - 130, 'Mắc cọc!', '#fde047', true); if (e.hp <= 0) continue; }
        }
        let tx = SEA_EXIT[0]; let ty = SEA_EXIT[1];
        if (s.tidePhase === 'lure') {
          if (d < 260) e.lured = true;
          if (e.lured) { tx = h.x; ty = h.y; } else { tx = 900; ty = 200; }
          if (inside && d > 120 && !e.lured) { tx = e.x; ty = e.y; }
        }
        const q = Math.hypot(tx - e.x, ty - e.y);
        if (q > (s.tidePhase === 'lure' ? 130 : 20)) {
          const v = (e.stuck > 0 ? 4 : e.speed) * k;
          push(e, ((tx - e.x) / q) * v * dt, ((ty - e.y) / q) * v * dt, 'water'); e.walk += dt;
          if (Math.abs(tx - e.x) > 20) e.dir = tx > e.x ? 1 : -1;
        }
        if (s.tidePhase === 'counter' && e.x > SEA_EXIT[0] - 40) {
          e.hp = 0; e.out = 0; s.escaped += 1;
          warn(`Một thuyền giặc chạy thoát ra biển (${s.escaped}/2)`, 'Để thuyền giặc chạy thoát ra biển');
          continue;
        }
        if (d < 270 && e.atk <= 0 && e.stuck <= 0) { e.atk = 2.4; shoot(e, h, 270, 6); }
        continue;
      }

      if (e.stun > 0) continue;
      if (e.kind === 'supply-ship') {
        const p = GRAIN_ROUTE[e.leg % GRAIN_ROUTE.length]; const q = Math.hypot(p[0] - e.x, p[1] - e.y);
        if (q < 40) { e.leg += 1; continue; }
        const v = e.speed * k;
        if (!push(e, ((p[0] - e.x) / q) * v * dt, ((p[1] - e.y) / q) * v * dt, 'water')) e.leg += 1;
        e.walk += dt; if (Math.abs(p[0] - e.x) > 14) e.dir = p[0] > e.x ? 1 : -1;
        continue;
      }
      const reach = (e.r + 34) * k;
      if (e.ranged && d < 280 * k + 40 && d > 130 * k && clear(e.move, e.x, e.y, h.x, h.y)) {
        e.dir = h.x >= e.x ? 1 : -1;
        if (e.atk <= 0) { e.atk = e.boss ? 1.6 : 2.2; shoot(e, h, 290, e.damage); }
      } else if (d > reach) {
        let gx = h.x; let gy = h.y;
        if (!clear(e.move, e.x, e.y, h.x, h.y)) { const p = along(fieldToHero(e.move), e.x, e.y, e.move); if (p) { [gx, gy] = p; } else { gx = e.x; gy = e.y; } }
        const q = Math.hypot(gx - e.x, gy - e.y);
        if (q > 3) {
          const wet = groundAt(e.x, e.y) === 2;
          const v = e.speed * (0.45 + 0.55 * k) * (e.move === 'any' && wet ? 0.55 : 1);
          push(e, ((gx - e.x) / q) * v * dt, ((gy - e.y) / q) * v * dt, e.move); e.walk += dt;
          if (Math.abs(gx - e.x) > 6) e.dir = gx > e.x ? 1 : -1;
          if (!opt.calm && rnd() < dt * (wet && e.move === 'any' ? 6 : 3)) puff(e.x - e.dir * 20, e.y - 2, e.move === 'water' || wet ? '#e0f2fe' : '#d9b77a', 1, 22, 4);
        } else if (e.atk <= 0 && d < 420) { e.atk = 2.4; shoot(e, h, 280, Math.round(e.damage * 0.7)); }
      } else if (e.atk <= 0) {
        e.atk = 1.1; e.dir = h.x >= e.x ? 1 : -1; hurtHero(e.damage);
        s.arcs.push({ x: e.x, y: e.y - 30 * k, angle: Math.atan2(h.y - e.y, h.x - e.x), r: 60 * k, color: '#fca5a5', life: 0.16, max: 0.16 });
      }
    }
    // giãn ra cho khỏi chồng lên nhau
    for (let i = 0; i < s.foes.length; i += 1) {
      for (let j = i + 1; j < s.foes.length; j += 1) {
        const a = s.foes[i]; const b = s.foes[j];
        if (a.hp <= 0 || b.hp <= 0 || a.look === 'moored') continue;
        const need = (a.r + b.r) * 0.8 * sizeAt(a.y); const d = gap(a, b);
        if (d < need && d > 0.1) {
          const m = Math.min(1.6, (need - d) * 0.1);
          push(a, ((a.x - b.x) / d) * m, ((a.y - b.y) / d) * m, a.move); push(b, ((b.x - a.x) / d) * m, ((b.y - a.y) / d) * m, b.move);
        }
      }
    }
    s.foes = s.foes.filter((e) => e.hp > 0 || e.out > 0);
  };

  const stepShots = (dt: number) => {
    const h = s.hero;
    for (const p of s.shots) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.fire && rnd() < 0.4) puff(p.x, p.y, '#fb923c', 1, 34, p.raft ? 6 : 3);
      if (p.mine) {
        for (const e of s.foes) {
          if (e.hp <= 0 || Math.hypot(p.x - e.x, p.y - (e.y - 26 * sizeAt(e.y))) > e.r * Math.max(0.7, sizeAt(e.y)) + p.r) continue;
          if (p.fire) e.burn = Math.max(e.burn, 3.2);
          hurtFoe(e, p.damage * (e.stuck > 0 ? 1.85 : 1), p, p.fire ? '#fdba74' : '#ffffff');
          p.life = 0; break;
        }
      } else if (Math.hypot(p.x - h.x, p.y - (h.y - 34 * sizeAt(h.y))) <= 26 + p.r) { hurtHero(p.damage); p.life = 0; }
    }
    s.shots = s.shots.filter((p) => p.life > 0);
  };

  /** Nội Bàng: xong việc thì cho thấy đoàn kỵ binh giặc sập từng cái bẫy em vừa đặt */
  const stepMarch = (dt: number) => {
    const traps = s.tasks.filter((t) => t.id !== 'nb-council' && t.id !== 'nb-signal');
    for (const e of s.foes) {
      if (e.hp <= 0 || !e.route) continue;
      if (e.atk > 0) { e.atk -= dt; continue; }
      const p = e.route[e.leg];
      if (!p) continue;
      const d = Math.hypot(p[0] - e.x, p[1] - e.y); const v = e.speed * (0.45 + 0.55 * sizeAt(e.y));
      if (d < 12) e.leg += 1;
      else { e.x += ((p[0] - e.x) / d) * v * dt; e.y += ((p[1] - e.y) / d) * v * dt; e.walk += dt; if (Math.abs(p[0] - e.x) > 4) e.dir = p[0] > e.x ? 1 : -1; }
      const i = traps.findIndex((t) => Math.hypot(t.x - e.x, t.y - e.y) < 44);
      // mỗi bẫy bắt được hai tên, số còn lại chạy tiếp tới bẫy sau
      if (i >= 0 && (e.id % 3 === i || i === traps.findIndex((t) => t.id === 'nb-bridge'))) {
        e.hp = 0; e.out = 0.9; jolt(5);
        puff(e.x, e.y - 16, '#e7c48a', 18, 150, 4); note(e.x, e.y - 60, 'Sập bẫy!', '#fde047', true);
      }
    }
  };

  /**
   * Tướng, lính của ta vẽ trong tranh cùng xông vào đánh (01/01/2027, người dùng: "Người chỉ huy thì cũng phải đi tham gia đánh trận"):
   * người đi bộ tới chém giặc gần chỗ mình đóng; thuyền, hoặc người trên bờ gặp giặc dưới nước, thì bắn tên.
   * Như tướng đi cùng: em đứng yên không bấm gì thì họ cũng chờ, nên không ai thắng hộ em.
   */
  /**
   * Tướng, lính trong tranh đi một bước: người không lội xuống sông, thuyền không lên bờ. Người vẽ đứng ở chỗ lưới coi là bị chặn
   * (lều, bãi trong tranh) vẫn đi ra được, nhưng đã tới chỗ đi được thì không vào lại chỗ bị chặn.
   */
  const stride = (a: CastState, dx: number, dy: number, boat: boolean) => {
    const other = boat ? 1 : 2; const here = groundAt(a.x, a.y);
    const ok = (x: number, y: number) => {
      if (x <= 10 || y <= 10 || x >= BATTLE_W - 10 || y >= BATTLE_H - 4) return false;
      const g = groundAt(x, y);
      return g !== other && (g !== 0 || here === 0);
    };
    if (ok(a.x + dx, a.y + dy)) { a.x += dx; a.y += dy; return true; }
    if (ok(a.x + dx, a.y)) { a.x += dx; return true; }
    if (ok(a.x, a.y + dy)) { a.y += dy; return true; }
    return false;
  };
  const stepChiefs = (dt: number) => {
    if (!fighting()) return;
    for (const a of s.cast) {
      const role = a.spec.role;
      if (role !== 'tuong' && role !== 'linh') continue;
      const boat = a.spec.gait === 'thuyen';
      // đang đi theo kịch bản (xuống thuyền, ra giữa sông) thì chưa xông vào đánh – thuyền vẫn vừa đi vừa bắn tên;
      // đi xong thì đóng quân ở chỗ kịch bản để lại
      const scripted = a.queue.length > 0 || Boolean(a.ride);
      if (scripted) a.post = null;
      if (scripted && !(boat && !a.ride && a.queue[0]?.do === 'go')) continue;
      if (a.alpha < 0.5 || a.hop) continue;
      if (!scripted && !a.post) a.post = [a.x, a.y];
      a.atk = Math.max(0, a.atk - dt);
      const hx = a.post ? a.post[0] : a.x; const hy = a.post ? a.post[1] : a.y;
      let foe: Foe | null = null; let bd = CHIEF_SIGHT;
      for (const e of s.foes) {
        if (e.hp <= 0 || e.lane?.length || e.look === 'moored' || Math.hypot(e.x - hx, e.y - hy) > CHIEF_LEASH) continue;
        const d = gap(a, e);
        if (d < bd) { bd = d; foe = e; }
      }
      const k = sizeAt(a.y);
      const arrows = boat || (foe !== null && groundAt(foe.x, foe.y) === 2);
      // không có giặc gần thì về chỗ đóng quân
      const reach = foe ? (arrows ? 340 : (64 + foe.r) * Math.max(0.7, k)) : 12;
      const gx = foe ? foe.x : hx; const gy = foe ? foe.y : hy;
      const d = Math.hypot(gx - a.x, gy - a.y);
      if (d > reach && !scripted) {
        const move: Move = boat ? 'water' : 'land';
        // đường thẳng bị nhà, lau sậy, sông chặn thì đi vòng theo đường ngắn nhất (Hưng Đạo Vương ở Vạn Kiếp phải vòng qua lối nhỏ)
        let tx = gx; let ty = gy;
        if (!clear(move, a.x, a.y, gx, gy)) {
          const key = cellOf(gx, gy);
          let r = routes.get(a.spec.id);
          if (!r || r.key !== key) { r = { key, f: distanceField(ground, move, gx, gy) }; routes.set(a.spec.id, r); }
          const p = along(r.f, a.x, a.y, move);
          if (p) { tx = p[0]; ty = p[1]; }
        }
        const dd = Math.hypot(tx - a.x, ty - a.y) || 1;
        const v = Math.min(dd, (boat ? 80 : 118) * (0.45 + 0.55 * k) * dt);
        const ux = (tx - a.x) / dd; const uy = (ty - a.y) / dd;
        if (stride(a, ux * v, uy * v, boat)) { a.moving = true; a.walk += dt; if (Math.abs(ux) > 0.2) a.dir = ux > 0 ? 1 : -1; }
      }
      if (!foe || d > reach || a.atk > 0 || s.quiet >= 3) continue;
      if (!scripted) a.dir = foe.x >= a.x ? 1 : -1;
      const lead = role === 'tuong';
      if (arrows) {
        a.atk = boat ? 1.6 : 1.4;
        const fx = a.x; const fy = a.y - castHigh(a) * 0.55;
        const ang = Math.atan2(foe.y - 26 * sizeAt(foe.y) - fy, foe.x - fx);
        s.shots.push({ x: fx, y: fy, vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430, mine: true, damage: Math.round(power * (lead ? 0.45 : 0.35)), color: '#fde68a', r: 5, life: 1 });
      } else {
        a.atk = 1.1; a.rear = 0.3;
        hurtFoe(foe, Math.round(power * (lead ? 0.5 : 0.3)), a, '#fef3c7');
        s.arcs.push({ x: a.x, y: a.y - castHigh(a) * 0.45, angle: Math.atan2(foe.y - a.y, foe.x - a.x), r: 60 * k, color: '#fde68a', life: 0.16, max: 0.16 });
      }
    }
  };
  /** Dân thường còn ở chỗ cũ: giặc tới gần thì chạy lánh */
  const stepFolk = () => {
    if (!fights) return;
    for (const a of s.cast) {
      if (a.spec.role !== 'dan' || a.spec.scare !== 'near' || a.fled || a.alpha < 0.5 || a.queue.length) continue;
      if (s.foes.some((e) => e.hp > 0 && !e.lane?.length && gap(a, e) < 320)) scare(a, 0, true);
    }
  };

  const stepFx = (dt: number) => {
    for (const p of s.puffs) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 2; p.vy = p.vy * (1 - dt * 2) - dt * 14; p.life -= dt; }
    if (s.puffs.length) s.puffs = s.puffs.filter((p) => p.life > 0).slice(-160);
    for (const a of s.arcs) a.life -= dt;
    if (s.arcs.length) s.arcs = s.arcs.filter((a) => a.life > 0);
    for (const n of s.notes) { n.y -= (n.big ? 20 : 40) * dt; n.life -= dt; }
    if (s.notes.length) s.notes = s.notes.filter((n) => n.life > 0);
    s.shake = Math.max(0, s.shake - dt * 26);
  };

  const step = (dt: number, stick: { x: number; y: number } = { x: 0, y: 0 }) => {
    if (s.done) return;
    s.time += dt;
    const h = s.hero;
    s.tipTime = Math.max(0, s.tipTime - dt); s.warnTime = Math.max(0, s.warnTime - dt);
    if (s.result) {
      stepFx(dt); stepMarch(dt); animateCast(dt); for (const e of s.foes) if (e.hp <= 0) e.out -= dt;
      s.foes = s.foes.filter((e) => e.hp > 0 || e.out > 0);
      s.ending -= dt;
      if (s.ending <= 0) { s.done = true; opt.onFinish(s.result); }
      return;
    }
    h.atk = Math.max(0, h.atk - dt); h.skill = Math.max(0, h.skill - dt); h.shield = Math.max(0, h.shield - dt);
    h.buff = Math.max(0, h.buff - dt); h.dive = Math.max(0, h.dive - dt); h.flash = Math.max(0, h.flash - dt);

    if (mode === 'bach-dang-master') {
      const want = s.tidePhase === 'stake' ? 0.1 : s.tidePhase === 'lure' ? 1 : 0;
      s.tide += (want - s.tide) * Math.min(1, dt * 1.2);
      if (s.tidePhase === 'lure') {
        s.lureTime += dt;
        const inside = alive().filter((e) => inShape(e.x, e.y, BACH_DANG_SHOAL)).length;
        if ((inside >= 3 && s.lureTime > 4) || (inside >= 2 && s.lureTime > 12) || s.lureTime > 24) {
          s.tidePhase = 'counter'; h.skill = 0; jolt(8);
          tip('Nước rút, cọc nhô lên! Thả bè lửa!', 5);
          cue('tide-counter');
          if (!inside) warn('Chưa nhử được thuyền giặc vào bãi cọc', 'Chưa nhử được giặc vào bãi cọc');
        }
      }
    }

    s.quiet = Math.hypot(stick.x, stick.y) > 0.1 || s.goal || s.work ? 0 : s.quiet + dt;
    stepHero(dt, stick);
    if (s.work) { const w = s.work; w.t += dt; if (w.t >= w.need) { s.work = null; finishWork(w); if (s.result) return; } }
    // tự chém quân địch đứng sát khi em đang chơi; đứng yên không bấm gì thì không tự đánh
    if (fighting() && h.atk <= 0 && s.quiet < 3) {
      const k = Math.max(0.75, sizeAt(h.y)); const boat = groundAt(h.x, h.y) === 2;
      const far = (archer() ? 250 : Math.max(boat ? 120 : 88, weapon.reach - 16)) * k;
      if (s.foes.some((e) => e.hp > 0 && gap(h, e) <= far + e.r * k)) strike();
    }
    stepAllies(dt);
    if (mode === 'combat-push') {
      s.spawn -= dt;
      const ways = scene.waveGates?.length ? scene.waveGates[Math.min(s.wave, scene.waveGates.length) - 1] : undefined;
      if (s.coming > 0) {
        if (s.spawn <= 0) {
          const k = s.waves[s.wave - 1] - s.coming;
          s.coming -= 1; s.spawn = 0.9;
          addFoe({ boss: s.coming === 0 && s.wave === s.waves.length, gate: ways ? ways[k % ways.length] : undefined });
        }
      } else if (s.wave < s.waves.length && !alive().length) {
        s.coming = s.waves[s.wave]; s.wave += 1; s.spawn = s.wave === 1 ? 0.2 : 1.4;
        // toán quân nào trong tranh sẽ tách ra bao nhiêu tên ở đợt này; rồi cả toán phi lên
        const now = scene.waveGates?.length ? scene.waveGates[Math.min(s.wave, scene.waveGates.length) - 1] : [];
        now.forEach((gi, j) => { const a = gateActor(gi); if (a) { a.split = Math.floor(s.coming / now.length) + (j < s.coming % now.length ? 1 : 0); a.spent = 0; } });
        cue(`wave-${s.wave}`);
        if (s.wave > 1) { h.hp = Math.min(maxHp, h.hp + 18); tip(s.wave === s.waves.length ? 'Đợt cuối, có tướng giặc!' : `Đợt ${s.wave} đang tới`, 2.6); }
      }
    }
    stepFoes(dt); stepShots(dt); stepFx(dt); animateCast(dt); stepChiefs(dt); stepFolk();

    if (h.hp <= 0) finish(false, { failReason: 'Em đã hết máu. Hãy né tên và dùng kỹ năng khi bị vây nhé!' }, 0.8);
    else if (mode === 'bach-dang-master' && s.escaped >= 2) finish(false, { failReason: 'Hai thuyền giặc đã chạy thoát. Lần sau hãy nhử chúng vào giữa bãi cọc nhé!' }, 0.8);
    else if (mode === 'bach-dang-master' && s.tidePhase === 'counter' && !alive().length) {
      finish(true, { stars: !s.mistakes.length ? 3 : s.mistakes.length <= 1 ? 2 : 1, score: s.score + 550 }, 3.2);
    } else if (mode === 'stealth-sabotage' && !moored().length) finish(true, { stars: (h.hp / maxHp) * 100 >= 70 ? 3 : 2, score: s.score + 420, defeated: s.target }, 1.8);
    else if (mode === 'combat-push' && s.bossDown && s.defeated >= s.target) {
      finish(true, { stars: starsByHp(), score: s.score + Math.round((h.hp / maxHp) * 400) }, 1.6);
    }
  };

  /** Số liệu cho thanh trạng thái và nút chính */
  const hud = () => {
    const plan = mode === 'council-plan' || mode === 'thanh-da';
    const planted = s.stakes.filter(Boolean).length;
    const tide = mode === 'bach-dang-master' ? s.tidePhase : null;
    const t = plan ? nearTask() : undefined;
    const label = plan ? (t?.verb ?? (mode === 'thanh-da' && alive().some((e) => gap(s.hero, e) < 240) ? chapter.skill.name : 'Tới chỗ tiếp theo'))
      : mode === 'stealth-sabotage' ? (nearShip() ? 'Đục thuyền' : 'Lặn xuống')
        : tide === 'stake' ? (nearStake() >= 0 ? 'Cắm cọc' : 'Tới chỗ cắm cọc') : tide === 'lure' ? 'Nhử giặc' : tide === 'counter' ? 'Thả bè lửa' : chapter.skill.name;
    const free = (plan && (Boolean(t) || mode === 'council-plan' || !alive().some((e) => gap(s.hero, e) < 240))) || tide === 'stake' || (mode === 'stealth-sabotage' && Boolean(nearShip()));
    return {
      hp: Math.ceil(s.hero.hp), maxHp,
      /** Việc đang mở (việc làm lần lượt theo lịch sử) */
      task: plan ? current()?.verb ?? '' : '',
      count: plan ? s.tasks.filter((k) => k.done).length : tide === 'stake' ? planted : Math.min(s.defeated, tide ? scene.foes.length : s.target),
      target: plan ? s.tasks.length : tide === 'stake' ? s.stakes.length : tide ? scene.foes.length : s.target,
      score: Math.round(s.score), boss: s.foes.find((e) => e.boss && e.hp > 0) ?? null,
      label, ready: free || s.hero.skill <= 0.01, cooldown: free ? 0 : s.hero.skill, cooldownMax: skillMax, canStrike: fighting(), tide,
      tip: s.warnTime > 0 ? s.warn : s.tipTime > 0 ? s.tip : '', bad: s.warnTime > 0,
    };
  };

  return {
    scene, state: s, step, hud, sizeAt, groundAt, cue, shieldAt,
    /** Câu thoại đang chờ nhân vật diễn xong (tối đa 12 giây) */
    busy: () => s.hold.length > 0 && s.castClock < s.holdUntil && s.hold.some((id) => { const a = actor(id); return Boolean(a && (a.queue.length || a.side.length)); }),
    /** Cho nhân vật trong tranh cử động khi trận đang dừng để kể chuyện (lúc đánh thì step() đã làm) */
    animate: (dt: number) => { animateCast(dt); stepFx(dt); },
    tap: (x: number, y: number) => { s.quiet = 0; tap(x, y); },
    act: () => { s.quiet = 0; act(); },
    strike: () => { s.quiet = 0; strike(); },
    setWeapon: (code?: string | null) => { weapon = weaponOf(code); },
  };
}

export type Battle = ReturnType<typeof createBattle>;
