/**
 * Người, voi, ngựa, thuyền vẽ sẵn trong tranh của bước "Vào trận đánh" đã tách ra lớp riêng, và kịch bản cho họ cử động
 * đúng theo từng câu thoại, từng đợt giặc (06/12/2026, người dùng: "di chuyển và hành động cho giống thoại… tạo ra vẻ chân thật").
 * Tranh nền của trận đã xóa sẵn những nhân vật này (vá nền), nên khi đứng yên ở chỗ cũ họ trông y như tranh gốc.
 * Ảnh ghép của các nhân vật ở components/portal/BattleMedia.ts (BATTLE_CAST_ART). Tọa độ theo điểm ảnh của tranh (1672 × 941).
 */
import { BATTLE_SCENES, type BattleArt, type Spot } from '@/lib/battle-scenes';

/** Kiểu cử động khi đi: người nhún bước, ngựa phi, voi lắc chậm, trâu thong thả, thuyền dập dềnh */
export type CastGait = 'nguoi' | 'ngua' | 'voi' | 'trau' | 'thuyen';

export interface CastActor {
  id: string;
  /** Ô trên tấm ghép: x, y, rộng, cao (người thêm vào bằng tấm nhân vật chung thì là cỡ vẽ ở chỗ đứng gốc) */
  cell: [number, number, number, number];
  /** Góc trên trái chỗ đứng gốc trong tranh (ngoài khung tranh là chưa xuất hiện) */
  home: Spot;
  /** Hướng quay mặt trong tranh gốc: 1 sang phải, -1 sang trái */
  face: 1 | -1;
  gait: CastGait;
  /** Lúc đầu chưa hiện (toán quân tới sau) */
  hidden?: boolean;
  /**
   * Người, thuyền tranh không vẽ sẵn mà lời thoại cần (kỵ binh giặc dò sông, thuyền giặc, vị tướng được nhắc tên):
   * vẽ bằng tấm nhân vật chung (SPRITES trong components/portal/BattleMedia.ts) thay cho ô tách từ tranh
   */
  sprite?: string;
  /**
   * Vai trong trận (01/01/2027, người dùng: "đánh nhau mà dân làng vẫn còn không lo chạy. Người chỉ huy thì cũng phải đi tham gia đánh trận"):
   * 'dan' là dân thường – vào trận thì chạy lánh theo `flee`; 'tuong', 'linh' là tướng, lính của ta – cùng xông vào đánh giặc gần đó
   */
  role?: 'dan' | 'tuong' | 'linh';
  /** Đường chạy lánh của dân (chạy hết đường thì khuất); thắng trận thì dân quay về chỗ cũ */
  flee?: Spot[];
  /** Dân chạy ngay khi vào trận ('start', mặc định) hay khi giặc tới gần ('near') */
  scare?: 'start' | 'near';
  /** Thắng trận thì dân đã chạy lánh quay về chỗ cũ (mặc định có; `false`: đã đi lánh hẳn, như dân rời kinh thành) */
  back?: boolean;
  /** Người thêm vào (`sprite`) vẽ to / nhỏ hơn cỡ theo chiều sâu cho cân với người vẽ sẵn trong tranh */
  zoom?: number;
}

/** Một việc của nhân vật. Tọa độ là chỗ đặt chân; `by` là đi thêm bao nhiêu từ chỗ đang đứng; `near` là tới cạnh một nhân vật khác (lệch `off`) */
export type CastStep =
  | { do: 'go'; to?: Spot[]; by?: Spot; near?: string; off?: Spot; speed: number }
  | { do: 'turn'; face: 1 | -1 }
  | { do: 'wait'; sec: number }
  /** Chồm lên, lắc mình (voi trúng tên, ngựa hí, vị tướng vung tay ra lệnh) */
  | { do: 'rear'; sec: number }
  /** Nhảy tránh sang bên */
  | { do: 'hop'; by: Spot; sec: number }
  | { do: 'fade'; sec: number }
  | { do: 'show'; sec: number }
  /** Đặt ngay tới một chỗ (lúc còn khuất, để hiện ra ở đó) */
  | { do: 'place'; at: Spot }
  /** Tiếng hô ngắn hiện trên đầu ("Chạy mau!", "Xông lên!") */
  | { do: 'say'; text: string; color?: string }
  /** Bắn tên về phía một nhân vật khác (`at`) hoặc xuống một chỗ (`to`: dò nước sông) – chỉ để nhìn, không trừ máu */
  | { do: 'shoot'; at?: string; to?: Spot; n: number; sec: number }
  /** Giơ ván che tên về phía nhân vật `from` đang bắn tới (Lê Tần che cho vua trên thuyền); tên bắn tới cắm vào ván */
  | { do: 'shield'; sec: number; from?: string }
  /** Đứng trên một nhân vật khác (người đứng trên thuyền) và đi theo; `at` là chỗ đứng so với chân thuyền */
  | { do: 'ride'; on: string; at: Spot }
  /** Nhãn tên trên đầu (Lê Tần, Thuyền vua) cho rõ ai đang làm gì */
  | { do: 'label'; text: string; sec: number };

export interface CastCue {
  who: string | string[];
  steps: CastStep[];
  /** Chờ trước khi làm (giây); nhiều người thì người sau chờ thêm `stagger` */
  delay?: number;
  stagger?: number;
  /** Bỏ những việc đang dở, làm ngay việc này */
  now?: boolean;
  /** Làm cùng lúc với việc đang làm, không chờ (chỉ dùng cho chờ, chồm lên, bắn tên, giơ ván, hiện / mờ) */
  also?: boolean;
  /** Làm lại mấy lần (người khuân vác đi đi lại lại) */
  repeat?: number;
  /** Câu thoại phải chờ việc này diễn xong mới sang câu sau (lui quân, voi bỏ chạy, thuyền rời bến…) */
  wait?: boolean;
}

export interface BattleCast {
  actors: CastActor[];
  /**
   * Kịch bản theo lúc diễn: `intro-0`… (câu thoại mở đầu), `tactic` (chọn kế), `battle` (vào trận), `wave-1`… (đợt giặc thứ mấy),
   * `task-<mã việc>` (em vừa làm xong một việc trên tranh), `won` (vừa thắng), `outro-0`… (câu thoại kết). Bỏ qua lời thoại thì các đoạn trước vẫn được diễn bù theo thứ tự.
   */
  acts: Record<string, CastCue[]>;
  /** Chỗ máy quay nhìn vào khi đang nói câu thoại đó */
  look?: Record<string, Spot>;
  /** Thắng trận thì nhân vật của em và tướng đi cùng cũng xuống thuyền (lời kết không còn họ đứng trên bờ) */
  heroBoards?: boolean;
  /** Hai trận dùng chung một tranh (Hàm Tử, Chương Dương): đoạn kịch bản, góc máy riêng của từng trận, ghép thêm vào phần chung */
  chapters?: Record<number, { acts?: Record<string, CastCue[]>; look?: Record<string, Spot> }>;
}

const SOLDIERS_DOWN = ['linh-duoi-1', 'linh-duoi-2', 'linh-duoi-3', 'linh-duoi-4'];
const DOCK = ['dan-ben-1', 'dan-ben-2', 'dan-ben-3', 'dan-ben-4', 'dan-ben-5', 'dan-ben-6'];
const CART = ['doan-1', 'doan-2', 'doan-3'];
const CAMP = ['linh-hang', 'linh-giua', 'linh-giua-2', 'linh-trai-2', 'linh-le'];
const WHARF = ['dan-ben-1', 'dan-ben-2', 'dan-ben-3', 'dan-ben-4', 'dan-ben-5', 'dan-ben-6'];
/** Quân trong trại xuống thuyền ở bến (Hàm Tử, Chương Dương) */
const BOARD: CastCue[] = [
  { who: CAMP, wait: true, stagger: 0.25, steps: [{ do: 'go', to: [[560, 742], [760, 752], [880, 758]], speed: 75 }, { do: 'fade', sec: 0.5 }] },
  { who: ['linh-ben', 'nguoi-ben'], wait: true, delay: 0.6, stagger: 0.3, steps: [{ do: 'go', to: [[930, 760]], speed: 60 }, { do: 'fade', sec: 0.5 }] },
];
const CHEER: CastStep[] = [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }];
const HOP2: CastStep[] = [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }];
/**
 * Vào trận ở bến Hàm Tử / Chương Dương: tướng xuống bến lên thuyền, thuyền chở tướng và thuyền thứ hai ra sông tới chỗ giặc kéo tới
 * (Hàm Tử: giặc vào cả khúc sông dưới; Chương Dương: giặc chỉ ở khúc sông trên, thuyền đi ngược lạch lên bến Chương Dương)
 */
const WHARF_BATTLE = (one: Spot[], two: Spot[], speed: number): CastCue[] => [
  { who: 'thuyen-giac', now: true, steps: [{ do: 'fade', sec: 0.6 }] },
  { who: 'tuong', steps: [{ do: 'go', to: [[700, 792], [900, 775], [980, 762]], speed: 110 }, { do: 'ride', on: 'thuyen-ben-1', at: [-45, -26] }] },
  { who: 'thuyen-ben-1', delay: 4.6, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: one, speed }] },
  { who: 'thuyen-ben-2', delay: 1.4, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: two, speed: speed - 5 }] },
];
/** Thắng: dân về bến reo mừng; tướng trở lại bờ giơ tay; hai thuyền theo đường sông về bến */
const WHARF_WON = (one: Spot[], two: Spot[], speed: number): CastCue[] => [
  { who: WHARF, delay: 0.2, stagger: 0.12, steps: CHEER },
  { who: 'tuong', now: true, steps: [{ do: 'fade', sec: 0.4 }, { do: 'ride', on: '', at: [0, 0] }, { do: 'place', at: [516, 787] }, { do: 'turn', face: 1 }, { do: 'show', sec: 0.6 }, { do: 'rear', sec: 1 }] },
  { who: 'thuyen-ben-1', now: true, delay: 0.3, steps: [{ do: 'go', to: one, speed }, { do: 'turn', face: -1 }] },
  { who: 'thuyen-ben-2', now: true, delay: 0.5, steps: [{ do: 'go', to: two, speed }, { do: 'turn', face: -1 }] },
];
/** Dân làng Vạn Kiếp bên những hình nộm rơm; người ở kho Vân Đồn */
const VILLAGE = ['dan-1', 'dan-2', 'dan-3', 'dan-4', 'dan-5', 'dan-6', 'dan-7'];
const HARBOUR = ['nguoi-ben', 'nguoi-ganh', 'nguoi-1', 'nguoi-bao', 'nguoi-2'];

/** Tấm nhân vật chung (SPRITES trong components/portal/BattleMedia.ts): rộng, cao khi vẽ ở cỡ 1 (thuyền tính theo bề ngang) */
const SPRITE_SIZE: Record<string, [number, number]> = {
  soldier: [47, 92], spear: [42, 98], foe: [47, 92], rider: [86, 106], rider2: [74, 109], lancer: [70, 130], boss: [103, 146],
  'gen-xanh': [97, 108], 'gen-vang': [97, 108], 'gen-luc': [97, 108], flag: [37, 74],
  boat: [190, 97], foeboat: [190, 99], junk: [230, 171], grain: [236, 233],
};
const depthOf = (art: BattleArt) => Object.values(BATTLE_SCENES).find((sc) => sc.art === art)?.depth ?? [0, 1, 941, 1];
/**
 * Người, thuyền thêm vào cho khớp lời thoại: chân đặt ở `foot`, cỡ theo chiều sâu của tranh (như quân địch trong trận), lúc đầu còn khuất.
 * Thuyền dùng chân thuyền như tấm chung (84 % chiều cao).
 */
const extra = (art: BattleArt, id: string, sprite: string, foot: Spot, face: 1 | -1, more: Partial<CastActor> = {}): CastActor => {
  const [y1, k1, y2, k2] = depthOf(art);
  const k = (k1 + (k2 - k1) * Math.max(0, Math.min(1, (foot[1] - y1) / (y2 - y1)))) * (more.zoom ?? 1);
  const [w0, h0] = SPRITE_SIZE[sprite] ?? [60, 100];
  const w = Math.round(w0 * k); const h = Math.round(h0 * k);
  const gait = /boat|junk|grain/.test(sprite) ? 'thuyen' : /rider|lancer/.test(sprite) ? 'ngua' : 'nguoi';
  return { id, sprite, cell: [0, 0, w, h], home: [Math.round(foot[0] - w / 2), Math.round(foot[1] - h)], face, gait, hidden: true, ...more };
};

export const BATTLE_CAST: Partial<Record<BattleArt, BattleCast>> = {
  // Bình Lệ Nguyên 17/1/1258: kỵ binh Mông Cổ kéo tới, bắn vào voi; voi đau quay lại giẫm hàng quân ta; vua lui xuống thuyền,
  // Lê Tần lấy ván che tên cho vua; Triệt Triệt Đô tới chặn đường lui nhưng không kịp.
  'binh-le-nguyen': {
    actors: [
      { id: 'voi-a', cell: [406, 0, 178, 241], home: [93, 314], face: 1, gait: 'voi' },
      { id: 'voi-b', cell: [237, 0, 166, 250], home: [225, 405], face: 1, gait: 'voi' },
      { id: 'voi-c', cell: [0, 0, 234, 259], home: [388, 398], face: 1, gait: 'voi' },
      { id: 'linh-trai', cell: [960, 0, 59, 114], home: [43, 440], face: 1, gait: 'nguoi' },
      { id: 'linh-khien-1', cell: [1932, 0, 81, 81], home: [62, 569], face: 1, gait: 'nguoi' },
      { id: 'linh-khien-2', cell: [1886, 0, 43, 82], home: [149, 576], face: 1, gait: 'nguoi' },
      { id: 'linh-duoi-1', cell: [1835, 0, 48, 91], home: [271, 661], face: 1, gait: 'nguoi' },
      { id: 'linh-duoi-2', cell: [1565, 0, 48, 92], home: [331, 661], face: 1, gait: 'nguoi' },
      { id: 'linh-duoi-3', cell: [1513, 0, 49, 93], home: [389, 669], face: 1, gait: 'nguoi' },
      { id: 'linh-duoi-4', cell: [1461, 0, 49, 94], home: [438, 686], face: 1, gait: 'nguoi' },
      { id: 'ky-1', cell: [387, 262, 94, 68], home: [510, 99], face: -1, gait: 'ngua' },
      { id: 'ky-2', cell: [0, 262, 123, 78], home: [752, 89], face: -1, gait: 'ngua' },
      { id: 'ky-3', cell: [737, 0, 220, 149], home: [1266, 123], face: -1, gait: 'ngua' },
      { id: 'ky-4', cell: [1022, 0, 151, 107], home: [1515, 165], face: -1, gait: 'ngua' },
      // toán kỵ binh tới muộn ở cuối trận (cùng hình toán cờ lớn), đứng ngoài mép phải tranh
      { id: 'ky-muon', cell: [737, 0, 220, 149], home: [1700, 190], face: -1, gait: 'ngua', hidden: true },
      { id: 'trau', cell: [525, 262, 148, 67], home: [908, 396], face: -1, gait: 'trau' },
      { id: 'thuyen-tren', cell: [1616, 0, 216, 92], home: [1310, 647], face: -1, gait: 'thuyen' },
      { id: 'thuyen-duoi', cell: [1176, 0, 282, 102], home: [1157, 733], face: -1, gait: 'thuyen' },
      { id: 'thuyen-nho', cell: [173, 262, 140, 71], home: [1324, 535], face: -1, gait: 'thuyen' },
      // người ở bến quanh lều thóc; người lính cầm giáo trên cầu tàu là Lê Tần (cuối trận đứng trên thuyền vua giơ ván che tên)
      { id: 'dan-ben-1', cell: [484, 262, 38, 68], home: [850, 726], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-2', cell: [676, 262, 31, 67], home: [926, 691], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-3', cell: [710, 262, 33, 61], home: [985, 710], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-4', cell: [746, 262, 27, 51], home: [1028, 699], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-5', cell: [316, 262, 68, 69], home: [1059, 697], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-6', cell: [776, 262, 31, 41], home: [1153, 677], face: 1, gait: 'nguoi' },
      { id: 'le-tan', cell: [126, 262, 44, 78], home: [1249, 636], face: 1, gait: 'nguoi' },
      { id: 'thuyen-buom', cell: [587, 0, 147, 158], home: [1485, 360], face: 1, gait: 'thuyen' },
    ],
    acts: {
      // Ngột Lương Hợp Thai kéo quân tới: bốn toán kỵ binh tiến lên, người cày dắt trâu tránh đi, voi vua bước lên đốc chiến
      'intro-0': [
        { who: 'ky-1', steps: [{ do: 'go', by: [-25, 45], speed: 22 }] },
        { who: 'ky-2', steps: [{ do: 'go', by: [-35, 50], speed: 24 }] },
        { who: 'ky-3', steps: [{ do: 'go', by: [-70, 35], speed: 26 }] },
        { who: 'ky-4', steps: [{ do: 'go', by: [-60, 30], speed: 24 }] },
        { who: 'trau', delay: 0.8, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1060, 482], [1150, 500]], speed: 30 }, { do: 'fade', sec: 1.2 }] },
        { who: 'voi-c', steps: [{ do: 'go', by: [18, 0], speed: 10 }] },
      ],
      // A Truật cho kỵ binh bắn vào mắt voi; voi đau quay lại, giẫm vào hàng quân ta (voi chạy hết khỏi tranh mới sang câu sau)
      'intro-1': [
        { who: 'ky-1', steps: [{ do: 'shoot', at: 'voi-a', n: 5, sec: 1.4 }] },
        { who: 'ky-2', steps: [{ do: 'shoot', at: 'voi-b', n: 5, sec: 1.4 }] },
        { who: 'voi-a', wait: true, steps: [{ do: 'wait', sec: 1 }, { do: 'rear', sec: 1.1 }, { do: 'turn', face: -1 }, { do: 'go', to: [[110, 548], [-150, 566]], speed: 120 }] },
        { who: 'voi-b', wait: true, steps: [{ do: 'wait', sec: 1.2 }, { do: 'rear', sec: 1.2 }, { do: 'turn', face: -1 }, { do: 'go', to: [[200, 684], [-150, 722]], speed: 115 }] },
        { who: 'linh-trai', steps: [{ do: 'wait', sec: 2.6 }, { do: 'hop', by: [-6, -44], sec: 0.45 }] },
        { who: 'linh-khien-2', steps: [{ do: 'wait', sec: 3 }, { do: 'hop', by: [12, -40], sec: 0.45 }] },
        { who: 'linh-khien-1', steps: [{ do: 'wait', sec: 3.4 }, { do: 'hop', by: [-4, -42], sec: 0.45 }] },
      ],
      // Lê Tần can vua; giặc vẫn tiến
      'intro-2': [
        { who: 'ky-3', steps: [{ do: 'go', by: [-40, 25], speed: 20 }] },
        { who: 'ky-4', steps: [{ do: 'go', by: [-30, 20], speed: 20 }] },
      ],
      // Vua: lui quân xuống thuyền. Voi vua, quân ta và người ở bến lui thật nhanh về bến, lên thuyền hết rồi mới sang việc khác
      'intro-3': [
        { who: 'voi-c', wait: true, steps: [{ do: 'go', to: [[640, 690], [800, 722], [872, 738]], speed: 70 }, { do: 'fade', sec: 0.6 }] },
        { who: 'linh-trai', wait: true, steps: [{ do: 'go', to: [[200, 602], [520, 676], [842, 708]], speed: 130 }, { do: 'fade', sec: 0.5 }] },
        { who: 'linh-khien-1', wait: true, delay: 0.2, steps: [{ do: 'go', to: [[250, 660], [540, 706], [850, 724]], speed: 130 }, { do: 'fade', sec: 0.5 }] },
        { who: 'linh-khien-2', wait: true, steps: [{ do: 'go', to: [[300, 646], [560, 690], [858, 716]], speed: 130 }, { do: 'fade', sec: 0.5 }] },
        { who: SOLDIERS_DOWN, wait: true, stagger: 0.15, steps: [{ do: 'go', by: [230, -36], speed: 120 }, { do: 'go', to: [[836, 730]], speed: 120 }, { do: 'fade', sec: 0.5 }] },
        { who: DOCK, wait: true, stagger: 0.12, steps: [{ do: 'go', to: [[1150, 728], [1236, 716]], speed: 95 }, { do: 'fade', sec: 0.5 }] },
        { who: 'le-tan', wait: true, delay: 1, steps: [{ do: 'go', to: [[1296, 706]], speed: 50 }, { do: 'fade', sec: 0.5 }] },
      ],
      // giặc xông lên từng đợt: mỗi toán kỵ binh phi tới rồi tách ra từng tên (xem gates trong battle-scenes.ts)
      'wave-1': [
        { who: 'ky-1', steps: [{ do: 'go', by: [40, 110], speed: 70 }] },
        { who: 'ky-2', steps: [{ do: 'go', by: [-60, 110], speed: 70 }] },
      ],
      'wave-2': [{ who: 'ky-4', steps: [{ do: 'go', by: [-110, 90], speed: 70 }] }],
      'wave-3': [{ who: 'ky-3', steps: [{ do: 'go', by: [-120, 90], speed: 70 }] }],
      // thắng: ai còn trên bờ cũng đã xuống thuyền; thuyền vua ra giữa dòng, Lê Tần đứng ở mũi thuyền; một toán kỵ binh giặc phi tới bờ sông
      won: [
        { who: ['voi-c', 'linh-trai', 'linh-khien-1', 'linh-khien-2', ...SOLDIERS_DOWN, ...DOCK], now: true, steps: [{ do: 'fade', sec: 0.8 }] },
        { who: 'le-tan', now: true, steps: [{ do: 'ride', on: 'thuyen-tren', at: [-63, -30] }, { do: 'show', sec: 0.6 }] },
        { who: 'thuyen-tren', delay: 0.3, steps: [{ do: 'go', to: [[1400, 650]], speed: 40 }] },
        { who: 'thuyen-duoi', delay: 0.8, steps: [{ do: 'go', by: [40, 12], speed: 20 }] },
        { who: 'thuyen-nho', delay: 0.4, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1560, 640], [1780, 700]], speed: 60 }] },
        { who: 'ky-muon', steps: [{ do: 'show', sec: 0.3 }, { do: 'go', to: [[1560, 330], [1380, 420], [1200, 500]], speed: 170 }] },
      ],
      // giặc bắn loạn xạ: kỵ binh trên bờ bắn theo thuyền vua; Lê Tần dựng ván thuyền che cho vua, tên cắm cả vào ván (bắn xong mới sang câu sau)
      'outro-0': [
        { who: 'ky-muon', wait: true, steps: [{ do: 'shoot', at: 'le-tan', n: 12, sec: 3.2 }] },
        { who: 'le-tan', also: true, steps: [{ do: 'shield', sec: 8, from: 'ky-muon' }, { do: 'label', text: 'Lê Tần', sec: 8 }] },
        { who: 'thuyen-tren', also: true, steps: [{ do: 'label', text: 'Thuyền vua', sec: 8 }] },
      ],
      // Triệt Triệt Đô tới chặn đường lui nhưng không kịp: thuyền vua lui nhanh xuống hạ lưu (về giữ sông Lô), kỵ binh ghìm ngựa ở bờ.
      // 07/12/2026 (người dùng: "lui thuyền không hết, còn sót 1 cái"): thuyền buồm lớn ở góc trên cũng theo đoàn lui ra khỏi tranh
      'outro-1': [
        { who: 'thuyen-tren', wait: true, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1560, 720], [1850, 870]], speed: 120 }] },
        { who: 'thuyen-duoi', wait: true, delay: 0.3, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1480, 890], [1810, 1000]], speed: 120 }] },
        { who: 'thuyen-buom', wait: true, delay: 0.15, steps: [{ do: 'go', to: [[1620, 520], [1900, 760]], speed: 120 }] },
        { who: 'ky-muon', also: true, steps: [{ do: 'rear', sec: 1 }] },
      ],
    },
    look: {
      'intro-0': [780, 330], 'intro-1': [300, 500], 'intro-2': [520, 540], 'intro-3': [700, 660],
      'outro-0': [1300, 585], 'outro-1': [1420, 650],
    },
    // Lê Tần (nhân vật của em) theo vua xuống thuyền: lời kết thấy ông đứng ở mũi thuyền vua giơ ván che tên
    heroBoards: true,
  },
  // Phù Lỗ – Thăng Long 1258 (Toàn thư): vua sai chặt cầu Phù Lỗ, giặc bắn tên xuống sông dò chỗ nước cạn rồi lội qua; quân ta rời kinh thành,
  // dân cất giấu lương thực rồi đi lánh, quân ta chở thóc xuống thuyền ("vườn không nhà trống"); vua hỏi kế Thái sư Trần Thủ Độ.
  // Việc làm lần lượt như sử chép: phá cầu → chuyển thóc → đưa dân đi → xếp lên thuyền → bàn với Thủ Độ
  'phu-lo': {
    actors: [
      { id: 'dan-ganh', cell: [1007, 0, 58, 48], home: [373, 236], face: 1, gait: 'nguoi' },
      { id: 'dan-nu', cell: [982, 0, 22, 49], home: [311, 209], face: 1, gait: 'nguoi' },
      { id: 'dan-cua', cell: [1068, 0, 27, 37], home: [355, 177], face: 1, gait: 'nguoi', role: 'dan', flee: [[330, 205], [250, 214]], scare: 'near', back: false },
      { id: 'doan-3', cell: [0, 0, 134, 180], home: [235, 558], face: 1, gait: 'nguoi' },
      { id: 'doan-2', cell: [380, 0, 116, 117], home: [131, 573], face: 1, gait: 'nguoi' },
      { id: 'doan-1', cell: [137, 0, 139, 171], home: [0, 477], face: 1, gait: 'nguoi' },
      { id: 'linh-ben-1', cell: [279, 0, 98, 152], home: [618, 660], face: 1, gait: 'nguoi', role: 'linh' },
      { id: 'thuyen-mui', cell: [499, 0, 267, 114], home: [775, 651], face: -1, gait: 'thuyen' },
      { id: 'thuyen-nho', cell: [769, 0, 210, 69], home: [854, 736], face: -1, gait: 'thuyen' },
      // kỵ binh giặc ở bờ bên kia bắn tên xuống sông dò chỗ nước cạn
      extra('phu-lo', 'giac-do-1', 'rider2', [1700, 130], -1),
      extra('phu-lo', 'giac-do-2', 'rider', [1740, 100], -1),
      // Thái sư Trần Thủ Độ chờ vua ở đường xuống bến
      extra('phu-lo', 'thu-do', 'gen-luc', [300, 762], 1),
      // giặc vào kinh thành, lục kho không thấy thóc
      extra('phu-lo', 'giac-kho-1', 'foe', [660, 252], -1, { zoom: 0.8 }),
      extra('phu-lo', 'giac-kho-2', 'foe', [700, 272], -1, { zoom: 0.8 }),
    ],
    acts: {
      // giặc phải bắn tên xuống sông dò chỗ nước cạn
      'intro-0': [
        { who: 'giac-do-1', steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[1560, 196], [1420, 268]], speed: 95 }, { do: 'shoot', to: [1180, 430], n: 6, sec: 2.4 }] },
        { who: 'giac-do-2', delay: 0.6, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[1600, 176], [1330, 300]], speed: 95 }, { do: 'shoot', to: [1070, 470], n: 6, sec: 2.4 }] },
      ],
      // dân cất giấu lương thực: người gánh thóc đi vào bụi tre, người phụ nữ vào nhà
      'intro-1': [
        { who: 'dan-ganh', wait: true, steps: [{ do: 'go', to: [[340, 272], [262, 286]], speed: 45 }, { do: 'fade', sec: 0.8 }] },
        { who: 'dan-nu', wait: true, delay: 0.4, steps: [{ do: 'go', to: [[300, 226]], speed: 32 }, { do: 'fade', sec: 0.6 }] },
      ],
      // vua ghé thuyền hỏi Thái úy Trần Nhật Hiệu; ông chấm nước viết lên mạn thuyền
      'intro-2': [
        { who: 'thuyen-nho', wait: true, steps: [{ do: 'label', text: 'Thuyền vua', sec: 7 }, { do: 'go', by: [-16, -34], speed: 30 }] },
        { who: 'thuyen-mui', also: true, steps: [{ do: 'label', text: 'Thái úy Trần Nhật Hiệu', sec: 7 }] },
      ],
      // vào trận: kỵ binh dò sông lui về đường bên kia (giặc kéo tới ở cổng), đoàn lính đẩy xe thóc đi dần về bến
      battle: [
        { who: ['giac-do-1', 'giac-do-2'], now: true, steps: [{ do: 'fade', sec: 0.6 }] },
        { who: 'thuyen-nho', steps: [{ do: 'go', by: [16, 34], speed: 20 }] },
        { who: 'doan-3', steps: [{ do: 'go', to: [[420, 760], [560, 782]], speed: 16 }] },
        { who: 'doan-2', delay: 1, steps: [{ do: 'go', to: [[330, 732], [472, 772]], speed: 14 }] },
        { who: 'doan-1', delay: 2, steps: [{ do: 'go', to: [[210, 690], [384, 750]], speed: 15 }] },
      ],
      // đưa dân đi lánh: người còn ở cửa nhà cũng rời làng
      'task-kho-2': [{ who: 'dan-cua', steps: [{ do: 'go', to: [[330, 205], [250, 214]], speed: 20 }, { do: 'fade', sec: 1 }] }],
      // thóc và vũ khí đã lên thuyền: đoàn xe xuống bến; Thái sư Trần Thủ Độ tới đường xuống bến chờ vua (việc cuối cùng)
      'task-kho-3': [
        { who: CART, now: true, stagger: 0.5, steps: [{ do: 'go', to: [[600, 790]], speed: 42 }, { do: 'fade', sec: 1 }] },
        { who: 'thu-do', delay: 0.5, steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[390, 740]], speed: 60 }, { do: 'label', text: 'Thái sư Trần Thủ Độ', sec: 5 }] },
      ],
      // "Đầu thần chưa rơi xuống đất, bệ hạ đừng lo gì khác."
      'task-thudo-plan': [{ who: 'thu-do', steps: [{ do: 'label', text: 'Trần Thủ Độ', sec: 5 }, { do: 'rear', sec: 1.1 }] }],
      // rời kinh thành: Thái sư và lính ở bến lên thuyền, hai thuyền rời bến
      won: [
        { who: [...CART, 'dan-cua'], now: true, steps: [{ do: 'fade', sec: 0.8 }] },
        { who: 'thu-do', delay: 0.4, steps: [{ do: 'go', to: [[560, 782], [740, 772]], speed: 70 }, { do: 'fade', sec: 0.6 }] },
        { who: 'linh-ben-1', now: true, steps: [{ do: 'go', to: [[740, 760]], speed: 60 }, { do: 'fade', sec: 0.6 }] },
        { who: 'thuyen-mui', delay: 1, steps: [{ do: 'turn', face: 1 }, { do: 'go', by: [70, -6], speed: 30 }] },
        { who: 'thuyen-nho', delay: 1.4, steps: [{ do: 'turn', face: 1 }, { do: 'go', by: [60, 0], speed: 30 }] },
      ],
      // giặc chiếm kinh thành nhưng kho tàng trống rỗng: hai tên lục kho thóc rồi bực tức
      'outro-0': [
        { who: 'giac-kho-1', steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[470, 262], [352, 268]], speed: 70 }, { do: 'rear', sec: 0.9 }, { do: 'turn', face: 1 }] },
        { who: 'giac-kho-2', delay: 0.5, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[500, 286], [420, 292]], speed: 70 }, { do: 'rear', sec: 0.9 }] },
      ],
      // vua: lui về giữ sông Thiên Mạc – hai thuyền xuôi dòng thật nhanh, đi hết rồi mới sang câu sau
      'outro-1': [
        { who: 'thuyen-mui', wait: true, steps: [{ do: 'go', to: [[1300, 650], [1500, 548], [1790, 512]], speed: 110 }] },
        { who: 'thuyen-nho', wait: true, delay: 0.3, steps: [{ do: 'go', to: [[1320, 690], [1520, 580], [1800, 540]], speed: 110 }] },
      ],
    },
    look: {
      'intro-0': [1200, 330], 'intro-1': [330, 250], 'intro-2': [880, 700],
      'outro-0': [380, 250], 'outro-1': [1240, 640],
    },
  },
  // Đông Bộ Đầu 29/1/1258 (đêm): giặc thiếu lương đi cướp bóc; vua và Thái tử ngự lâu thuyền ngược sông đánh vào bến, quân ta đổ bộ;
  // giặc thua chạy. Vua trên lâu thuyền và quân trên bến cùng đánh (role)
  'dong-bo-dau': {
    actors: [
      { id: 'quan-ben-a', cell: [1047, 0, 90, 59], home: [1080, 449], face: 1, gait: 'nguoi', role: 'linh' },
      { id: 'quan-ben-b', cell: [776, 0, 72, 96], home: [1178, 382], face: 1, gait: 'nguoi', role: 'linh' },
      { id: 'quan-ben-d', cell: [1182, 0, 33, 47], home: [1242, 350], face: 1, gait: 'nguoi' },
      { id: 'quan-ben-e', cell: [1140, 0, 39, 59], home: [1273, 367], face: 1, gait: 'nguoi' },
      { id: 'lau-thuyen', cell: [0, 0, 391, 223], home: [1207, 447], face: -1, gait: 'thuyen', role: 'tuong' },
      { id: 'thuyen-1', cell: [851, 0, 100, 84], home: [1523, 265], face: -1, gait: 'thuyen' },
      { id: 'thuyen-2', cell: [954, 0, 90, 79], home: [1480, 362], face: -1, gait: 'thuyen' },
      { id: 'thuyen-3', cell: [627, 0, 146, 104], home: [1442, 686], face: -1, gait: 'thuyen' },
      { id: 'thuyen-4', cell: [394, 0, 230, 152], home: [1031, 694], face: -1, gait: 'thuyen' },
      // giặc thiếu lương lục lọi trong xóm; cuối trận kỵ binh giặc bỏ chạy
      extra('dong-bo-dau', 'giac-cuop-1', 'foe', [560, 540], -1, { zoom: 0.8 }),
      extra('dong-bo-dau', 'giac-cuop-2', 'foe', [610, 560], -1, { zoom: 0.8 }),
      extra('dong-bo-dau', 'ky-chay-1', 'rider', [560, 600], -1, { zoom: 0.8 }),
      extra('dong-bo-dau', 'ky-chay-2', 'rider2', [640, 640], -1, { zoom: 0.8 }),
    ],
    acts: {
      // giặc Mông Cổ thiếu lương, ra vùng quanh kinh thành cướp bóc: hai tên lục lọi trong xóm
      'intro-0': [
        { who: 'giac-cuop-1', steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[470, 600], [400, 650]], speed: 45 }, { do: 'rear', sec: 0.8 }, { do: 'go', by: [60, 14], speed: 40 }, { do: 'rear', sec: 0.8 }] },
        { who: 'giac-cuop-2', delay: 0.5, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[540, 640], [470, 690]], speed: 45 }, { do: 'rear', sec: 0.8 }] },
      ],
      // vua: ngự lâu thuyền ngược sông đánh vào Đông Bộ Đầu – cả đoàn thuyền tiến vào bến
      'intro-1': [
        { who: ['giac-cuop-1', 'giac-cuop-2'], now: true, steps: [{ do: 'fade', sec: 0.6 }] },
        { who: 'lau-thuyen', wait: true, steps: [{ do: 'label', text: 'Lâu thuyền của vua', sec: 6 }, { do: 'go', by: [-110, -30], speed: 34 }] },
        { who: 'thuyen-1', steps: [{ do: 'go', by: [-90, 30], speed: 36 }] },
        { who: 'thuyen-2', delay: 0.3, steps: [{ do: 'go', by: [-80, 22], speed: 36 }] },
        { who: 'thuyen-3', delay: 0.2, steps: [{ do: 'go', by: [-120, -44], speed: 40 }] },
        { who: 'thuyen-4', delay: 0.4, steps: [{ do: 'go', by: [-60, -40], speed: 32 }] },
      ],
      // đánh lúc đêm tối: quân đã lên bờ tiến dần về phía thành
      'intro-2': [
        { who: 'quan-ben-a', wait: true, steps: [{ do: 'go', to: [[1030, 540], [930, 584], [860, 620]], speed: 38 }] },
        { who: 'quan-ben-b', wait: true, delay: 0.3, steps: [{ do: 'go', to: [[1120, 500], [1020, 548], [930, 600]], speed: 38 }] },
        { who: ['quan-ben-d', 'quan-ben-e'], wait: true, delay: 0.5, stagger: 0.4, steps: [{ do: 'go', by: [-180, 110], speed: 36 }] },
      ],
      // thắng: đoàn thuyền cập sát bến
      won: [
        { who: 'lau-thuyen', steps: [{ do: 'go', by: [-50, -30], speed: 12 }] },
        { who: ['thuyen-1', 'thuyen-2', 'thuyen-3', 'thuyen-4'], stagger: 0.4, steps: [{ do: 'go', by: [-40, -10], speed: 12 }] },
      ],
      // giặc thua chạy: kỵ binh giặc phóng ra khỏi kinh thành
      'outro-0': [
        { who: 'ky-chay-1', steps: [{ do: 'show', sec: 0.3 }, { do: 'go', to: [[380, 560], [120, 540], [-140, 540]], speed: 170 }] },
        { who: 'ky-chay-2', delay: 0.4, steps: [{ do: 'show', sec: 0.3 }, { do: 'go', to: [[440, 600], [160, 590], [-140, 600]], speed: 170 }] },
      ],
      // vua ban thưởng cho Hà Bổng: quân ta reo mừng
      'outro-2': [
        { who: 'lau-thuyen', steps: [{ do: 'label', text: 'Vua Trần Thái Tông', sec: 6 }] },
        { who: ['quan-ben-a', 'quan-ben-b', 'quan-ben-d', 'quan-ben-e'], delay: 0.4, stagger: 0.12, steps: CHEER },
      ],
    },
    look: {
      'intro-0': [480, 600], 'intro-1': [1330, 560], 'intro-2': [1080, 500],
      'outro-0': [460, 540], 'outro-1': [700, 360], 'outro-2': [1180, 560],
    },
  },
  // Bình Than 1282 – Diên Hồng 1285: vua họp vương hầu ở Bình Than; Trần Quốc Toản bóp nát quả cam; Hưng Đạo Vương làm Quốc công Tiết chế;
  // vua gặp Trần Khánh Dư trên thuyền chở than; Trần Quốc Tuấn tắm cho Trần Quang Khải; Quốc Toản chiêu tập gia nô; các bô lão hô "Đánh!".
  // Người thêm vào vẽ to bằng người trong tranh (zoom). Việc làm lần lượt: gặp vua → gặp Khánh Dư → gặp Quốc Toản → giúp làm hòa → hỏi các bô lão
  'binh-than': {
    actors: [
      { id: 'quoc-toan', cell: [711, 0, 75, 153], home: [284, 521], face: 1, gait: 'nguoi' },
      { id: 'bo-lao-trai', cell: [0, 0, 239, 176], home: [974, 342], face: 1, gait: 'nguoi' },
      { id: 'bo-lao-phai', cell: [463, 0, 245, 162], home: [1423, 352], face: 1, gait: 'nguoi' },
      { id: 'thuyen-buom-1', cell: [242, 0, 218, 163], home: [526, 107], face: -1, gait: 'thuyen' },
      { id: 'thuyen-buom-2', cell: [789, 0, 158, 116], home: [694, 13], face: -1, gait: 'thuyen' },
      extra('binh-than', 'vuong-hau-1', 'gen-xanh', [760, 772], -1, { zoom: 1.7 }),
      extra('binh-than', 'vuong-hau-2', 'gen-luc', [810, 766], -1, { zoom: 1.7 }),
      extra('binh-than', 'hdv', 'gen-vang', [104, 716], 1, { zoom: 1.7 }),
      extra('binh-than', 'quang-khai', 'gen-xanh', [300, 750], -1, { zoom: 1.7 }),
      extra('binh-than', 'gia-no-1', 'soldier', [228, 744], 1, { zoom: 1.7 }),
      extra('binh-than', 'gia-no-2', 'spear', [424, 738], -1, { zoom: 1.7 }),
      extra('binh-than', 'gia-no-3', 'soldier', [474, 724], -1, { zoom: 1.7 }),
    ],
    acts: {
      // vua ngự ra Bình Than họp vương hầu, trăm quan: hai vị vương hầu tới dự bàn
      'intro-0': [
        { who: 'vuong-hau-1', steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[620, 760], [520, 752]], speed: 85 }] },
        { who: 'vuong-hau-2', delay: 0.6, steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[660, 764], [440, 760]], speed: 85 }] },
      ],
      // Quốc Toản tức giận, bóp nát quả cam
      'intro-1': [{ who: 'quoc-toan', wait: true, delay: 0.6, steps: [{ do: 'rear', sec: 1.4 }] }],
      // Hưng Đạo Vương được phong Quốc công Tiết chế
      'intro-2': [{ who: 'hdv', wait: true, steps: [{ do: 'show', sec: 0.6 }, { do: 'label', text: 'Hưng Đạo Vương Trần Quốc Tuấn', sec: 6 }, { do: 'rear', sec: 1.1 }] }],
      battle: [{ who: 'thuyen-buom-2', steps: [{ do: 'go', by: [220, -14], speed: 5 }] }],
      // vua cùng vương hầu bàn kế đánh và giữ
      'task-bt-king': [{ who: ['vuong-hau-1', 'vuong-hau-2'], stagger: 0.2, steps: HOP2 }],
      // vua nhận ra Trần Khánh Dư trên thuyền chở than: thuyền ghé vào bờ
      'task-bt-khanhdu': [{ who: 'thuyen-buom-1', steps: [{ do: 'label', text: 'Trần Khánh Dư', sec: 5 }, { do: 'go', by: [10, 22], speed: 8 }] }],
      // Quốc Toản về chiêu tập gia nô, thân thuộc; Trần Quang Khải tới bến sông, Hưng Đạo Vương chờ ông ở đó (việc kế tiếp)
      'task-bt-quoctoan': [
        { who: 'quoc-toan', steps: [{ do: 'go', to: [[250, 700], [130, 782]], speed: 26 }, { do: 'fade', sec: 1 }] },
        { who: 'quang-khai', delay: 1.2, steps: [{ do: 'show', sec: 0.6 }] },
        { who: 'hdv', steps: [{ do: 'go', to: [[112, 748]], speed: 60 }, { do: 'turn', face: 1 }] },
      ],
      // Trần Quốc Tuấn tắm cho Trần Quang Khải bằng nước thơm, hai người hết hiềm khích
      'task-bt-bath': [
        { who: 'quang-khai', steps: [{ do: 'label', text: 'Trần Quang Khải', sec: 5 }, { do: 'go', by: [-60, 0], speed: 50 }, ...HOP2] },
        { who: 'hdv', steps: [{ do: 'label', text: 'Trần Quốc Tuấn', sec: 5 }, { do: 'wait', sec: 1.2 }, ...HOP2] },
      ],
      // các bô lão cùng hô "Đánh!"
      'task-dh-hall': [{ who: ['bo-lao-trai', 'bo-lao-phai'], stagger: 0.15, steps: HOP2 }],
      // xong việc ở Bình Than: những người đã gặp rời đi, nhường chỗ cho Quốc Toản và gia nô ở lời kết
      won: [{ who: ['hdv', 'quang-khai', 'vuong-hau-1', 'vuong-hau-2'], now: true, steps: [{ do: 'fade', sec: 0.8 }] }],
      // Quốc Toản trở lại với hơn nghìn gia nô, thân thuộc, lá cờ sáu chữ
      'outro-0': [
        { who: 'quoc-toan', wait: true, steps: [{ do: 'place', at: [330, 704] }, { do: 'show', sec: 0.6 }, { do: 'label', text: 'Phá cường địch, báo hoàng ân', sec: 7 }, { do: 'rear', sec: 1.2 }] },
        { who: ['gia-no-1', 'gia-no-2', 'gia-no-3'], delay: 0.5, stagger: 0.3, steps: [{ do: 'show', sec: 0.5 }, ...HOP2] },
      ],
      'outro-1': [{ who: 'bo-lao-trai', steps: [{ do: 'label', text: 'Các bô lão', sec: 6 }] }],
      'outro-2': [{ who: ['bo-lao-trai', 'bo-lao-phai'], wait: true, delay: 0.4, stagger: 0.15, steps: CHEER }],
    },
    look: {
      'intro-0': [560, 660], 'intro-1': [330, 590], 'intro-2': [240, 620],
      'outro-0': [340, 660], 'outro-1': [1300, 380], 'outro-2': [1300, 420],
    },
  },
  // Đà Mạc 1285: thuyền hai vua rút về Thiên Trường, Trần Bình Trọng cùng quân Thánh Dực giữ bãi và cùng xông vào đánh;
  // người đánh cá chèo thuyền lánh đi; cuối cùng giặc vây bắt Trần Bình Trọng
  'da-mac': {
    actors: [
      { id: 'tbt', cell: [532, 0, 120, 139], home: [840, 320], face: 1, gait: 'nguoi', role: 'tuong' },
      { id: 'linh-tbt-1', cell: [655, 0, 73, 139], home: [649, 297], face: 1, gait: 'nguoi', role: 'linh' },
      { id: 'linh-tbt-2', cell: [1422, 0, 59, 81], home: [729, 321], face: 1, gait: 'nguoi', role: 'linh' },
      { id: 'thuyen-vua', cell: [0, 0, 271, 179], home: [1189, 159], face: 1, gait: 'thuyen' },
      { id: 'thuyen-ho-1', cell: [1261, 0, 158, 85], home: [896, 58], face: 1, gait: 'thuyen' },
      { id: 'thuyen-ho-2', cell: [1118, 0, 140, 96], home: [1029, 125], face: 1, gait: 'thuyen' },
      { id: 'thuyen-ho-3', cell: [731, 0, 169, 137], home: [1487, 285], face: 1, gait: 'thuyen' },
      { id: 'thuyen-trai', cell: [274, 0, 255, 177], home: [221, 547], face: 1, gait: 'thuyen', role: 'linh' },
      { id: 'ngu-ong', cell: [903, 0, 212, 110], home: [489, 722], face: 1, gait: 'thuyen', role: 'dan', flee: [[760, 890], [980, 990]], back: false },
      // quân giặc vây bắt Trần Bình Trọng (lời kết)
      extra('da-mac', 'giac-vay-1', 'foe', [1250, 470], -1, { zoom: 1.6 }),
      extra('da-mac', 'giac-vay-2', 'foe', [1300, 520], -1, { zoom: 1.6 }),
      extra('da-mac', 'giac-vay-3', 'foe', [1200, 560], -1, { zoom: 1.6 }),
    ],
    acts: {
      // giặc đuổi theo, thuyền hai vua bắt đầu rút
      'intro-0': [
        { who: 'thuyen-vua', steps: [{ do: 'go', by: [50, 12], speed: 8 }] },
        { who: ['thuyen-ho-1', 'thuyen-ho-2', 'thuyen-ho-3'], stagger: 0.4, steps: [{ do: 'go', by: [40, 10], speed: 8 }] },
      ],
      // Trần Bình Trọng ra lệnh giữ bãi, quân Thánh Dực hưởng ứng
      'intro-1': [
        { who: 'tbt', wait: true, delay: 0.4, steps: [{ do: 'label', text: 'Trần Bình Trọng', sec: 5 }, { do: 'rear', sec: 1.1 }] },
        { who: ['linh-tbt-1', 'linh-tbt-2'], wait: true, delay: 1.2, stagger: 0.15, steps: HOP2 },
      ],
      battle: [
        { who: 'thuyen-vua', steps: [{ do: 'go', by: [80, 20], speed: 5 }] },
        { who: 'thuyen-trai', steps: [{ do: 'go', by: [40, -20], speed: 6 }] },
      ],
      // tiễn thuyền vua: thuyền hai vua và thuyền hộ tống đi xa
      'task-mt-evac1': [
        { who: 'thuyen-vua', now: true, steps: [{ do: 'go', to: [[1800, 300]], speed: 95 }] },
        { who: 'thuyen-ho-3', now: true, delay: 0.3, steps: [{ do: 'go', to: [[1800, 432]], speed: 95 }] },
        { who: 'thuyen-ho-1', now: true, delay: 0.5, steps: [{ do: 'go', to: [[1250, 122], [1800, 222]], speed: 90 }] },
        { who: 'thuyen-ho-2', now: true, delay: 0.6, steps: [{ do: 'go', to: [[1300, 192], [1800, 272]], speed: 90 }] },
      ],
      // sau 6 đợt tấn công, Trần Bình Trọng bị bắt: ông về giữa bãi, quân giặc kéo tới vây quanh
      'outro-0': [
        { who: 'tbt', now: true, wait: true, steps: [{ do: 'go', to: [[900, 459]], speed: 110 }, { do: 'turn', face: 1 }, { do: 'wait', sec: 2.6 }, { do: 'rear', sec: 1.2 }] },
        { who: 'giac-vay-1', delay: 0.6, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', near: 'tbt', off: [110, 10], speed: 90 }] },
        { who: 'giac-vay-2', delay: 0.9, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', near: 'tbt', off: [-110, 14], speed: 90 }, { do: 'turn', face: 1 }] },
        { who: 'giac-vay-3', delay: 1.2, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', near: 'tbt', off: [40, 46], speed: 90 }] },
      ],
      // giặc dọn cơm, hỏi han: ông quay mặt đi
      'outro-1': [{ who: 'tbt', delay: 0.6, steps: [{ do: 'turn', face: -1 }] }],
      // "Ta thà làm ma nước Nam…"
      'outro-2': [{ who: 'tbt', wait: true, delay: 0.8, steps: [{ do: 'rear', sec: 1.2 }] }],
    },
    look: {
      'intro-0': [1250, 300], 'intro-1': [800, 400],
      'outro-0': [920, 440], 'outro-1': [900, 420], 'outro-2': [900, 420],
    },
  },
  // Hàm Tử, Chương Dương 1285 (chung một tranh): vào trận thì dân trên bến, người gánh hàng, quan văn chạy lánh; tướng xuống thuyền ra trận,
  // hai thuyền ở bến cùng đánh; thắng thì dân về bến reo mừng, tướng trở lại bờ
  'ham-tu': {
    actors: [
      { id: 'tuong', cell: [449, 0, 58, 88], home: [487, 699], face: 1, gait: 'nguoi' },
      { id: 'quan-van', cell: [510, 0, 93, 87], home: [549, 703], face: 1, gait: 'nguoi', role: 'dan', flee: [[420, 780], [260, 760]] },
      { id: 'linh-hang', cell: [868, 0, 114, 79], home: [411, 615], face: 1, gait: 'nguoi' },
      { id: 'linh-giua', cell: [123, 0, 61, 99], home: [351, 677], face: 1, gait: 'nguoi' },
      { id: 'linh-giua-2', cell: [606, 0, 33, 85], home: [430, 711], face: 1, gait: 'nguoi' },
      { id: 'nguoi-ben', cell: [1034, 0, 57, 74], home: [835, 724], face: 1, gait: 'nguoi' },
      { id: 'linh-le', cell: [985, 0, 46, 78], home: [194, 669], face: 1, gait: 'nguoi' },
      { id: 'linh-trai-2', cell: [810, 0, 55, 81], home: [314, 643], face: 1, gait: 'nguoi' },
      { id: 'linh-ngua', cell: [396, 0, 50, 89], home: [288, 740], face: 1, gait: 'nguoi' },
      { id: 'ngua', cell: [187, 0, 134, 90], home: [142, 746], face: 1, gait: 'ngua' },
      { id: 'nguoi-ganh', cell: [324, 0, 69, 90], home: [657, 719], face: 1, gait: 'nguoi', role: 'dan', flee: [[470, 790], [250, 770]] },
      { id: 'linh-ben', cell: [0, 0, 120, 121], home: [692, 665], face: 1, gait: 'nguoi' },
      { id: 'thuyen-ben-1', cell: [1172, 0, 201, 73], home: [925, 715], face: -1, gait: 'thuyen', role: 'tuong' },
      { id: 'thuyen-ben-2', cell: [1376, 0, 213, 67], home: [913, 765], face: -1, gait: 'thuyen', role: 'linh' },
      { id: 'dan-ben-1', cell: [1722, 0, 66, 53], home: [1097, 163], face: 1, gait: 'nguoi', role: 'dan', flee: [[1480, 196], [1760, 210]] },
      { id: 'dan-ben-2', cell: [1592, 0, 79, 61], home: [1166, 171], face: 1, gait: 'nguoi', role: 'dan', flee: [[1480, 200], [1760, 214]] },
      { id: 'dan-ben-3', cell: [1674, 0, 45, 56], home: [1249, 161], face: 1, gait: 'nguoi', role: 'dan', flee: [[1480, 196], [1760, 206]] },
      { id: 'dan-ben-4', cell: [717, 0, 90, 83], home: [1302, 163], face: 1, gait: 'nguoi', role: 'dan', flee: [[1490, 204], [1760, 214]] },
      { id: 'dan-ben-5', cell: [642, 0, 72, 84], home: [1363, 189], face: 1, gait: 'nguoi', role: 'dan', flee: [[1500, 220], [1760, 226]] },
      { id: 'dan-ben-6', cell: [1094, 0, 75, 74], home: [1279, 227], face: 1, gait: 'nguoi', role: 'dan', flee: [[1420, 250], [1760, 250]] },
      // thuyền chiến của giặc (Hàm Tử: tiến vào cửa sông; lời kết của hai trận: bỏ chạy)
      extra('ham-tu', 'thuyen-giac', 'foeboat', [1520, 430], -1),
    ],
    // vào trận, thắng trận: đường thuyền riêng của từng trận (WHARF_BATTLE, WHARF_WON)
    acts: {},
    chapters: {
      // Hàm Tử: "lấy nhàn chống mệt"; thuyền giặc tiến vào cửa Hàm Tử; Trần Nhật Duật cho người Tống mặc áo Tống ra trận
      6: {
        acts: {
          battle: WHARF_BATTLE([[1150, 700], [1320, 640]], [[1160, 790], [1360, 760]], 60),
          won: WHARF_WON([[1060, 760]], [[1040, 822]], 70),
          'intro-1': [
            { who: 'thuyen-giac', steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[1150, 440]], speed: 60 }] },
            { who: 'thuyen-ben-2', delay: 1, steps: [{ do: 'turn', face: 1 }] },
          ],
          'intro-2': [
            ...BOARD,
            { who: 'tuong', also: true, steps: [{ do: 'label', text: 'Chiêu Văn Vương Trần Nhật Duật', sec: 6 }] },
            { who: 'linh-hang', also: true, steps: [{ do: 'label', text: 'Triệu Trung và quân áo Tống', sec: 5 }] },
          ],
          'outro-0': [{ who: 'thuyen-ben-2', steps: [{ do: 'label', text: 'Quân của Chiêu Văn Vương', sec: 6 }] }],
          // quân Nguyên kinh hãi, thua chạy
          'outro-1': [{ who: 'thuyen-giac', steps: [{ do: 'place', at: [1000, 330] }, { do: 'show', sec: 0.4 }, { do: 'go', to: [[1300, 300], [1760, 290]], speed: 150 }] }],
          'outro-2': [{ who: 'tuong', steps: [{ do: 'label', text: 'Chiêu Văn Vương Trần Nhật Duật', sec: 6 }, { do: 'rear', sec: 1 }] }],
        },
        look: { 'intro-0': [480, 720], 'intro-1': [1000, 560], 'intro-2': [700, 720], 'outro-0': [900, 760], 'outro-1': [1250, 330], 'outro-2': [520, 730] },
      },
      // Chương Dương: Trần Quang Khải ra lệnh đánh vào bến Chương Dương, Trần Quốc Toản dẫn dân binh theo
      7: {
        acts: {
          battle: WHARF_BATTLE([[1150, 700], [1000, 590], [960, 480], [1000, 400], [1180, 340]], [[1160, 790], [1120, 680], [990, 580], [940, 470], [1060, 420]], 75),
          won: WHARF_WON([[1000, 400], [960, 480], [1000, 590], [1150, 700], [1060, 760]], [[940, 470], [990, 580], [1120, 680], [1040, 822]], 90),
          'intro-0': [{ who: 'tuong', wait: true, delay: 0.6, steps: [{ do: 'label', text: 'Thượng tướng Trần Quang Khải', sec: 6 }, { do: 'rear', sec: 1 }] }],
          'intro-2': [
            ...BOARD,
            { who: 'nguoi-ganh', wait: true, delay: 0.5, steps: [{ do: 'go', to: [[860, 760]], speed: 55 }, { do: 'fade', sec: 0.5 }] },
            { who: ['ngua', 'linh-ngua'], delay: 1, steps: [{ do: 'go', by: [260, 10], speed: 45 }] },
          ],
          // giặc tan vỡ: thuyền giặc bỏ bến Chương Dương chạy
          'outro-0': [{ who: 'thuyen-giac', steps: [{ do: 'place', at: [980, 300] }, { do: 'show', sec: 0.4 }, { do: 'go', to: [[1300, 290], [1760, 280]], speed: 150 }] }],
          'outro-1': [{ who: 'tuong', steps: [{ do: 'label', text: 'Thượng tướng Trần Quang Khải', sec: 6 }, { do: 'rear', sec: 1 }] }],
        },
        look: { 'intro-0': [520, 730], 'intro-1': [960, 160], 'intro-2': [640, 730], 'outro-0': [1200, 260], 'outro-1': [520, 730] },
      },
    },
  },
  // Vạn Kiếp 1285: đoàn quân Thoát Hoan rút chạy qua Vạn Kiếp, Hưng Đạo Vương cùng xông vào đánh; dân làng chạy vào rừng tre, thắng trận thì về reo mừng;
  // mỗi đợt giặc là một khúc của đoàn quân đó; lời kết: kỵ binh giặc bỏ chạy, tướng Lý Quán đưa Thoát Hoan chạy về nước
  'van-kiep': {
    actors: [
      { id: 'hdv', cell: [0, 0, 99, 135], home: [515, 606], face: 1, gait: 'nguoi', role: 'tuong' },
      { id: 'doan-1', cell: [889, 0, 106, 58], home: [25, 358], face: 1, gait: 'nguoi' },
      { id: 'doan-2', cell: [596, 0, 115, 96], home: [139, 290], face: 1, gait: 'nguoi' },
      { id: 'doan-3', cell: [714, 0, 172, 61], home: [255, 295], face: 1, gait: 'nguoi' },
      // dân làng bên những hình nộm rơm (tách từ tranh ngày 01/01/2027)
      { id: 'dan-1', cell: [556, 0, 37, 97], home: [1043, 403], face: 1, gait: 'nguoi', role: 'dan', flee: [[1560, 470], [1760, 440]] },
      { id: 'dan-2', cell: [102, 0, 84, 128], home: [1076, 420], face: 1, gait: 'nguoi', role: 'dan', flee: [[1560, 480], [1760, 450]] },
      { id: 'dan-3', cell: [189, 0, 88, 120], home: [1162, 396], face: 1, gait: 'nguoi', role: 'dan', flee: [[1560, 460], [1760, 430]] },
      { id: 'dan-4', cell: [404, 0, 45, 108], home: [1246, 435], face: 1, gait: 'nguoi', role: 'dan', flee: [[1570, 490], [1760, 460]] },
      { id: 'dan-5', cell: [452, 0, 55, 106], home: [1293, 454], face: 1, gait: 'nguoi', role: 'dan', flee: [[1580, 500], [1760, 470]] },
      { id: 'dan-6', cell: [510, 0, 43, 106], home: [1352, 456], face: 1, gait: 'nguoi', role: 'dan', flee: [[1590, 510], [1760, 480]] },
      { id: 'dan-7', cell: [280, 0, 121, 117], home: [1395, 433], face: 1, gait: 'nguoi', role: 'dan', flee: [[1590, 500], [1760, 470]] },
      // quân ta phục trong lau sậy bắn theo giặc; kỵ binh giặc, tướng Lý Quán bỏ chạy (lời kết)
      extra('van-kiep', 'linh-ban-1', 'soldier', [560, 560], 1, { zoom: 1.4 }),
      extra('van-kiep', 'linh-ban-2', 'soldier', [624, 582], 1, { zoom: 1.4 }),
      extra('van-kiep', 'ky-chay', 'rider2', [470, 380], -1),
      extra('van-kiep', 'ly-quan', 'boss', [430, 366], -1),
    ],
    acts: {
      // Thoát Hoan bỏ Thăng Long chạy về phía bắc: đoàn quân giặc đi trên đường xa
      'intro-0': [{ who: ['doan-1', 'doan-2', 'doan-3'], stagger: 0.3, steps: [{ do: 'go', by: [60, -16], speed: 20 }] }],
      // Hưng Đạo Vương: đánh cho chúng không kịp trở tay
      'intro-1': [{ who: 'hdv', wait: true, delay: 0.5, steps: [{ do: 'label', text: 'Hưng Đạo Vương', sec: 5 }, { do: 'rear', sec: 1.1 }] }],
      battle: [
        { who: ['doan-1', 'doan-2', 'doan-3'], steps: [{ do: 'go', by: [50, -14], speed: 6 }] },
        // Hưng Đạo Vương dẫn quân theo đường bờ sông ra chặn đường giặc rút (người chỉ huy cũng xông trận)
        { who: 'hdv', steps: [{ do: 'say', text: 'Xông lên!' }, { do: 'go', to: [[440, 716], [330, 668], [250, 604]], speed: 110 }] },
      ],
      'wave-1': [{ who: 'doan-1', now: true, steps: [{ do: 'go', by: [50, 60], speed: 40 }] }],
      'wave-2': [{ who: 'doan-2', now: true, steps: [{ do: 'go', by: [40, 60], speed: 40 }] }],
      'wave-3': [{ who: 'doan-3', now: true, steps: [{ do: 'go', by: [20, 60], speed: 40 }] }],
      // thắng: Hưng Đạo Vương về chỗ cũ giơ tay, dân làng về reo mừng
      won: [
        { who: 'hdv', now: true, steps: [{ do: 'go', to: [[564, 741]], speed: 110 }, { do: 'turn', face: 1 }, { do: 'rear', sec: 1 }] },
        { who: VILLAGE, delay: 0.3, stagger: 0.15, steps: CHEER },
      ],
      // giặc thua chạy, Lý Hằng trúng tên: quân ta trong lau sậy bắn theo kỵ binh giặc
      'outro-0': [
        { who: 'ky-chay', steps: [{ do: 'show', sec: 0.3 }, { do: 'go', to: [[250, 340], [-140, 330]], speed: 150 }] },
        { who: ['linh-ban-1', 'linh-ban-2'], stagger: 0.3, steps: [{ do: 'show', sec: 0.4 }, { do: 'shoot', at: 'ky-chay', n: 5, sec: 1.8 }] },
      ],
      // Lý Quán đưa Thoát Hoan chạy về nước
      'outro-1': [{ who: 'ly-quan', steps: [{ do: 'show', sec: 0.3 }, { do: 'label', text: 'Lý Quán', sec: 5 }, { do: 'go', to: [[200, 330], [-160, 320]], speed: 120 }] }],
      // giặc Nguyên thua chạy về nước lần thứ hai
      'outro-2': [
        { who: 'hdv', steps: [{ do: 'label', text: 'Hưng Đạo Vương', sec: 5 }, { do: 'rear', sec: 1.1 }] },
        { who: ['linh-ban-1', 'linh-ban-2'], delay: 0.5, stagger: 0.15, steps: CHEER },
      ],
    },
    look: {
      'intro-0': [240, 360], 'intro-1': [560, 670],
      'outro-0': [420, 460], 'outro-1': [300, 360], 'outro-2': [580, 650],
    },
  },
  // Vân Đồn 1287–1288: thủy quân Ô Mã Nhi đi qua; Trần Khánh Dư xin lập công, xuống thuyền ra phục đánh đoàn thuyền lương của Trương Văn Hổ;
  // người ở kho chạy vào kho khi giặc tới, thắng thì ra mừng; bắt được thuyền lương, thả tù binh về báo tin
  'van-don': {
    actors: [
      { id: 'nguoi-ben', cell: [0, 0, 87, 77], home: [1029, 279], face: 1, gait: 'nguoi', role: 'dan', flee: [[1150, 330], [1210, 290]] },
      { id: 'nguoi-ganh', cell: [90, 0, 68, 75], home: [1236, 304], face: 1, gait: 'nguoi', role: 'dan', flee: [[1330, 350], [1420, 318]] },
      { id: 'nguoi-1', cell: [523, 0, 45, 62], home: [1559, 321], face: 1, gait: 'nguoi', role: 'dan', flee: [[1590, 300]] },
      { id: 'nguoi-bao', cell: [372, 0, 100, 68], home: [1113, 559], face: 1, gait: 'nguoi', role: 'dan', flee: [[1230, 580], [1270, 548]] },
      { id: 'nguoi-2', cell: [475, 0, 45, 67], home: [1548, 557], face: 1, gait: 'nguoi', role: 'dan', flee: [[1520, 520]] },
      { id: 'thuyen-luong', cell: [161, 0, 208, 75], home: [1241, 635], face: -1, gait: 'thuyen', role: 'tuong' },
      extra('van-don', 'chien-thuyen-1', 'junk', [-200, 560], 1),
      extra('van-don', 'chien-thuyen-2', 'foeboat', [-260, 660], 1),
      extra('van-don', 'khanh-du', 'gen-luc', [1010, 642], 1, { zoom: 0.75 }),
      extra('van-don', 'thuyen-luong-giac', 'grain', [640, 660], 1),
      extra('van-don', 'tu-binh-1', 'foe', [1180, 600], -1, { zoom: 0.75 }),
      extra('van-don', 'tu-binh-2', 'foe', [1222, 612], -1, { zoom: 0.75 }),
    ],
    acts: {
      // thủy quân Ô Mã Nhi đánh vào Vân Đồn rồi đi qua
      'intro-0': [
        { who: 'chien-thuyen-1', steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[300, 470], [560, 260], [700, -160]], speed: 150 }, { do: 'fade', sec: 0.3 }] },
        { who: 'chien-thuyen-2', delay: 0.8, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[260, 560], [520, 330], [660, -160]], speed: 150 }, { do: 'fade', sec: 0.3 }] },
      ],
      // Trần Khánh Dư xin khất vài ngày để lập công
      'intro-1': [{ who: 'khanh-du', steps: [{ do: 'show', sec: 0.5 }, { do: 'label', text: 'Trần Khánh Dư', sec: 6 }, { do: 'rear', sec: 1 }] }],
      // "Thu quân lại, chờ đánh thuyền lương!": Khánh Dư xuống thuyền, thuyền ra phục ngoài cửa biển
      'intro-2': [
        { who: 'khanh-du', wait: true, steps: [{ do: 'go', to: [[1180, 660], [1300, 688]], speed: 100 }, { do: 'ride', on: 'thuyen-luong', at: [-45, -22] }] },
        { who: 'thuyen-luong', wait: true, delay: 3, steps: [{ do: 'go', by: [-190, 46], speed: 45 }] },
      ],
      battle: [
        { who: ['chien-thuyen-1', 'chien-thuyen-2'], now: true, steps: [{ do: 'fade', sec: 0.4 }] },
        // Khánh Dư đích thân dẫn thuyền ra chặn đoàn thuyền lương (vừa đi vừa bắn tên)
        { who: 'khanh-du', also: true, steps: [{ do: 'say', text: 'Chặn thuyền lương!' }] },
        { who: 'thuyen-luong', steps: [{ do: 'go', to: [[980, 740], [760, 730]], speed: 70 }] },
      ],
      // thắng: thuyền chở Khánh Dư về bến, người ở kho ra mừng
      won: [
        { who: 'thuyen-luong', now: true, steps: [{ do: 'go', to: [[1345, 710]], speed: 60 }] },
        { who: HARBOUR, delay: 0.3, stagger: 0.2, steps: HOP2 },
      ],
      // bắt được quân lương, khí giới: thuyền lương của giặc kéo vào cầu tàu, người ở kho khiêng bao lương vào kho
      'outro-0': [
        { who: 'thuyen-luong-giac', steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[880, 690]], speed: 50 }] },
        { who: 'nguoi-bao', delay: 1, repeat: 3, steps: [{ do: 'go', by: [-50, -24], speed: 14 }, { do: 'go', by: [50, 24], speed: 14 }] },
      ],
      // tha tội cho Khánh Dư; thả tù binh về báo tin cho giặc
      'outro-1': [
        { who: 'khanh-du', steps: [{ do: 'label', text: 'Trần Khánh Dư', sec: 5 }] },
        { who: ['tu-binh-1', 'tu-binh-2'], stagger: 0.4, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[1080, 640], [990, 660]], speed: 55 }, { do: 'fade', sec: 0.6 }] },
      ],
    },
    look: {
      'intro-0': [560, 380], 'intro-1': [1080, 600], 'intro-2': [1200, 620],
      'outro-0': [1020, 620], 'outro-1': [1100, 620],
    },
  },
  // Vạn Kiếp ban đêm 1288: thuyền ta đánh úp trại giặc; chàng trai trên thuyền nhỏ (Yết Kiêu) lặn xuống nước đi đục thuyền giặc;
  // Hưng Đạo Vương và ông lão bên lều mừng khi thuyền giặc chìm; giặc bàn nhau rút quân
  'quan-cang': {
    actors: [
      { id: 'chang-trai', cell: [0, 0, 47, 106], home: [1062, 727], face: 1, gait: 'nguoi' },
      { id: 'hai-nguoi', cell: [50, 0, 110, 90], home: [1254, 675], face: 1, gait: 'nguoi' },
      extra('quan-cang', 'thuyen-dem', 'boat', [800, 640], -1),
      extra('quan-cang', 'thuyen-rut-1', 'foeboat', [600, 420], 1),
      extra('quan-cang', 'thuyen-rut-2', 'foeboat', [480, 470], 1),
    ],
    acts: {
      // đêm đêm quân ta đánh úp vào trại giặc: thuyền ta áp tới bắn tên vào trại rồi lui
      'intro-0': [{ who: 'thuyen-dem', steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[650, 480], [560, 370]], speed: 80 }, { do: 'shoot', to: [430, 190], n: 6, sec: 2 }, { do: 'go', to: [[700, 520], [840, 660]], speed: 90 }, { do: 'fade', sec: 0.5 }] }],
      'intro-1': [
        { who: 'chang-trai', steps: [{ do: 'label', text: 'Yết Kiêu', sec: 6 }] },
        { who: 'hai-nguoi', steps: [{ do: 'label', text: 'Hưng Đạo Vương', sec: 6 }] },
      ],
      'intro-2': [{ who: 'chang-trai', wait: true, delay: 0.4, steps: [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'rear', sec: 0.9 }] }],
      // vào trận: nhảy xuống nước lặn đi
      battle: [
        { who: 'thuyen-dem', now: true, steps: [{ do: 'fade', sec: 0.3 }] },
        { who: 'chang-trai', steps: [{ do: 'hop', by: [-24, 26], sec: 0.5 }, { do: 'fade', sec: 0.25 }] },
      ],
      // bốn thuyền giặc đã chìm: Yết Kiêu trở về thuyền nhỏ, mọi người mừng
      won: [
        { who: 'chang-trai', now: true, steps: [{ do: 'place', at: [1085, 833] }, { do: 'show', sec: 0.6 }, ...HOP2] },
        { who: 'hai-nguoi', delay: 0.4, steps: HOP2 },
      ],
      // Thoát Hoan quyết định rút quân: thuyền giặc còn lại lui đi
      'outro-1': [
        { who: 'thuyen-rut-1', steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[1000, 330], [1160, 110], [1200, -160]], speed: 90 }] },
        { who: 'thuyen-rut-2', delay: 0.6, steps: [{ do: 'show', sec: 0.5 }, { do: 'go', to: [[900, 380], [1120, 150], [1180, -160]], speed: 90 }] },
      ],
    },
    look: {
      'intro-0': [560, 380], 'intro-1': [1100, 740], 'intro-2': [1100, 740],
      'outro-0': [520, 330], 'outro-1': [880, 300],
    },
  },
  // Nội Bàng 1288: kỵ binh của Trình Bằng Phi trên đường núi; đặt phục binh ở cửa Nội Bàng; đặt bẫy xong thì kỵ binh giặc phi xuống, sa vào bẫy;
  // đoàn thuyền Ô Mã Nhi đi một mình; quân bộ Thoát Hoan lọt vào trận phục kích
  'noi-bang': {
    actors: [
      { id: 'ky-nui-1', cell: [264, 0, 147, 102], home: [498, 110], face: -1, gait: 'ngua' },
      { id: 'ky-nui-2', cell: [558, 0, 52, 41], home: [655, 88], face: -1, gait: 'ngua' },
      { id: 'thuyen-buom', cell: [0, 0, 261, 231], home: [79, 667], face: 1, gait: 'thuyen' },
      { id: 'thuyen-nho', cell: [414, 0, 141, 68], home: [355, 727], face: -1, gait: 'thuyen' },
      extra('noi-bang', 'phuc-1', 'soldier', [520, 585], -1, { zoom: 0.85 }),
      extra('noi-bang', 'phuc-2', 'spear', [545, 600], -1, { zoom: 0.85 }),
      extra('noi-bang', 'phuc-3', 'soldier', [570, 615], -1, { zoom: 0.85 }),
    ],
    acts: {
      // thủy quân giặc theo đường sông ra biển, quân bộ theo đường bộ
      'intro-0': [{ who: 'thuyen-buom', steps: [{ do: 'go', by: [-60, 10], speed: 20 }] }],
      // kỵ binh Trình Bằng Phi đi trên bờ hộ tống
      'intro-1': [{ who: ['ky-nui-1', 'ky-nui-2'], wait: true, stagger: 0.3, steps: [{ do: 'go', by: [-30, 18], speed: 25 }] }],
      // đặt phục binh ở cửa Nội Bàng: một toán quân lên đường rừng rồi nấp đi
      'intro-2': [{ who: ['phuc-1', 'phuc-2', 'phuc-3'], stagger: 0.4, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[400, 540], [260, 470], [205, 400], [250, 348], [350, 300], [430, 268]], speed: 130 }, { do: 'fade', sec: 0.6 }] }],
      battle: [{ who: 'thuyen-nho', steps: [{ do: 'go', by: [130, 20], speed: 6 }] }],
      // bẫy đã đặt: kỵ binh giặc phi xuống theo đường rút, sa vào bẫy ngựa đầu tiên
      won: [
        { who: 'ky-nui-1', delay: 0.2, steps: [{ do: 'go', to: [[500, 236], [340, 300], [240, 350], [205, 392]], speed: 95 }, { do: 'rear', sec: 0.8 }, { do: 'fade', sec: 0.6 }] },
        { who: 'ky-nui-2', steps: [{ do: 'go', to: [[640, 180], [500, 236], [340, 300], [240, 350], [200, 396]], speed: 95 }, { do: 'rear', sec: 0.8 }, { do: 'fade', sec: 0.6 }] },
      ],
      // kỵ binh giặc phải quay về; đoàn thuyền Ô Mã Nhi đi một mình về phía sông Bạch Đằng
      'outro-0': [{ who: 'thuyen-buom', steps: [{ do: 'go', to: [[-80, 880], [-360, 880]], speed: 60 }] }],
      // quân bộ Thoát Hoan lọt vào trận phục kích ở cửa Nội Bàng: phục binh xông ra
      'outro-1': [
        { who: 'phuc-1', steps: [{ do: 'place', at: [430, 290] }, { do: 'show', sec: 0.3 }, { do: 'say', text: 'Xông lên!' }, { do: 'hop', by: [24, 10], sec: 0.4 }, { do: 'rear', sec: 0.8 }] },
        { who: 'phuc-2', delay: 0.2, steps: [{ do: 'place', at: [476, 300] }, { do: 'show', sec: 0.3 }, { do: 'hop', by: [22, 12], sec: 0.4 }, { do: 'rear', sec: 0.8 }] },
        { who: 'phuc-3', delay: 0.4, steps: [{ do: 'place', at: [394, 312] }, { do: 'show', sec: 0.3 }, { do: 'hop', by: [20, 12], sec: 0.4 }, { do: 'rear', sec: 0.8 }] },
      ],
    },
    look: {
      'intro-0': [420, 320], 'intro-1': [600, 170], 'intro-2': [400, 420],
      'outro-0': [300, 760], 'outro-1': [440, 320],
    },
  },
  // Bạch Đằng 9/4/1288: đoàn thuyền Ô Mã Nhi tiến vào sông; Hưng Đạo Vương chỉ tay ra sông bày kế cắm cọc, nhử giặc;
  // nước rút thì Hưng Đạo Vương và quân ta cùng xông ra đánh
  'bach-dang': {
    actors: [
      { id: 'hdv', cell: [0, 0, 115, 137], home: [335, 591], face: 1, gait: 'nguoi', role: 'tuong' },
      { id: 'linh-phai', cell: [118, 0, 73, 91], home: [437, 658], face: 1, gait: 'nguoi', role: 'linh' },
      extra('bach-dang', 'thuyen-o-ma-nhi', 'junk', [900, -150], -1),
    ],
    acts: {
      // đoàn thuyền Ô Mã Nhi tiến vào sông Bạch Đằng
      'intro-0': [{ who: 'thuyen-o-ma-nhi', steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[880, 200]], speed: 70 }, { do: 'label', text: 'Thuyền Ô Mã Nhi', sec: 5 }] }],
      // "Ta đã cho đóng cọc gỗ dưới lòng sông…"
      'intro-1': [{ who: 'hdv', wait: true, delay: 0.5, steps: [{ do: 'label', text: 'Hưng Đạo Vương', sec: 5 }, { do: 'rear', sec: 1.1 }] }],
      // vào trận: thuyền giặc (trong trận) thay cho thuyền kể chuyện; lính ra bờ sông
      battle: [
        { who: 'thuyen-o-ma-nhi', now: true, steps: [{ do: 'fade', sec: 0.6 }] },
        { who: 'linh-phai', steps: [{ do: 'go', to: [[560, 762]], speed: 16 }] },
      ],
      // nước triều lên: ra khiêu chiến rồi giả thua chạy, nhử giặc đuổi theo; Hưng Đạo Vương và quân bên bờ ra bãi sát mép nước chờ lệnh
      'tide-lure': [
        { who: 'hdv', steps: [{ do: 'label', text: 'Hưng Đạo Vương', sec: 4 }, { do: 'rear', sec: 1 }, { do: 'go', to: [[470, 640], [520, 520]], speed: 80 }] },
        { who: 'linh-phai', steps: [...HOP2, { do: 'go', to: [[540, 640], [470, 470]], speed: 80 }] },
      ],
      // nước rút, cọc nhô lên: Hưng Đạo Vương hô quân ta xông ra đánh, cùng quân bên bờ bắn tên vào thuyền giặc mắc cọc
      'tide-counter': [
        { who: 'hdv', now: true, steps: [{ do: 'go', to: [[520, 520]], speed: 160 }, { do: 'say', text: 'Đánh!' }, { do: 'rear', sec: 0.6 }] },
        { who: 'linh-phai', now: true, steps: [{ do: 'go', to: [[470, 470]], speed: 160 }, { do: 'hop', by: [0, 0], sec: 0.4 }] },
      ],
      won: [
        { who: 'hdv', delay: 0.3, steps: [{ do: 'rear', sec: 1 }] },
        { who: 'linh-phai', delay: 0.5, steps: HOP2 },
      ],
    },
    look: { 'intro-0': [900, 250], 'intro-1': [400, 650] },
  },
};
