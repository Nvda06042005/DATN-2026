/**
 * Người, voi, ngựa, thuyền vẽ sẵn trong tranh của bước "Vào trận đánh" đã tách ra lớp riêng, và kịch bản cho họ cử động
 * đúng theo từng câu thoại, từng đợt giặc (06/12/2026, người dùng: "di chuyển và hành động cho giống thoại… tạo ra vẻ chân thật").
 * Tranh nền của trận đã xóa sẵn những nhân vật này (vá nền), nên khi đứng yên ở chỗ cũ họ trông y như tranh gốc.
 * Ảnh ghép của các nhân vật ở components/portal/BattleMedia.ts (BATTLE_CAST_ART). Tọa độ theo điểm ảnh của tranh (1672 × 941).
 */
import type { BattleArt, Spot } from '@/lib/battle-scenes';

/** Kiểu cử động khi đi: người nhún bước, ngựa phi, voi lắc chậm, trâu thong thả, thuyền dập dềnh */
export type CastGait = 'nguoi' | 'ngua' | 'voi' | 'trau' | 'thuyen';

export interface CastActor {
  id: string;
  /** Ô trên tấm ghép: x, y, rộng, cao */
  cell: [number, number, number, number];
  /** Góc trên trái chỗ đứng gốc trong tranh (ngoài khung tranh là chưa xuất hiện) */
  home: Spot;
  /** Hướng quay mặt trong tranh gốc: 1 sang phải, -1 sang trái */
  face: 1 | -1;
  gait: CastGait;
  /** Lúc đầu chưa hiện (toán quân tới sau) */
  hidden?: boolean;
}

/** Một việc của nhân vật. Tọa độ là chỗ đặt chân; `by` là đi thêm bao nhiêu từ chỗ đang đứng */
export type CastStep =
  | { do: 'go'; to?: Spot[]; by?: Spot; speed: number }
  | { do: 'turn'; face: 1 | -1 }
  | { do: 'wait'; sec: number }
  /** Chồm lên, lắc mình (voi trúng tên, ngựa hí) */
  | { do: 'rear'; sec: number }
  /** Nhảy tránh sang bên */
  | { do: 'hop'; by: Spot; sec: number }
  | { do: 'fade'; sec: number }
  | { do: 'show'; sec: number }
  /** Bắn tên về phía một nhân vật khác (chỉ để nhìn, không trừ máu) */
  | { do: 'shoot'; at: string; n: number; sec: number }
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
  // Phù Lỗ – Thăng Long 1258: cầu đã chặt, dân cất giấu lương thực rồi đi lánh, quân ta chở thóc xuống thuyền rời kinh thành ("vườn không nhà trống")
  'phu-lo': {
    actors: [
      { id: 'dan-ganh', cell: [1007, 0, 58, 48], home: [373, 236], face: 1, gait: 'nguoi' },
      { id: 'dan-nu', cell: [982, 0, 22, 49], home: [311, 209], face: 1, gait: 'nguoi' },
      { id: 'dan-cua', cell: [1068, 0, 27, 37], home: [355, 177], face: 1, gait: 'nguoi' },
      { id: 'doan-3', cell: [0, 0, 134, 180], home: [235, 558], face: 1, gait: 'nguoi' },
      { id: 'doan-2', cell: [380, 0, 116, 117], home: [131, 573], face: 1, gait: 'nguoi' },
      { id: 'doan-1', cell: [137, 0, 139, 171], home: [0, 477], face: 1, gait: 'nguoi' },
      { id: 'linh-ben-1', cell: [279, 0, 98, 152], home: [618, 660], face: 1, gait: 'nguoi' },
      { id: 'thuyen-mui', cell: [499, 0, 267, 114], home: [775, 651], face: -1, gait: 'thuyen' },
      { id: 'thuyen-nho', cell: [769, 0, 210, 69], home: [854, 736], face: -1, gait: 'thuyen' },
    ],
    acts: {
      // dân cất giấu lương thực: người gánh thóc đi vào bụi tre, người phụ nữ vào nhà
      'intro-1': [
        { who: 'dan-ganh', wait: true, steps: [{ do: 'go', to: [[340, 272], [262, 286]], speed: 45 }, { do: 'fade', sec: 0.8 }] },
        { who: 'dan-nu', wait: true, delay: 0.4, steps: [{ do: 'go', to: [[300, 226]], speed: 32 }, { do: 'fade', sec: 0.6 }] },
      ],
      // vào trận: đoàn lính đẩy xe thóc đi dần về bến
      battle: [
        { who: 'doan-3', steps: [{ do: 'go', to: [[420, 760], [560, 782]], speed: 16 }] },
        { who: 'doan-2', delay: 1, steps: [{ do: 'go', to: [[330, 732], [472, 772]], speed: 14 }] },
        { who: 'doan-1', delay: 2, steps: [{ do: 'go', to: [[210, 690], [384, 750]], speed: 15 }] },
      ],
      // đưa dân đi lánh: người còn ở cửa nhà cũng rời làng
      'task-kho-2': [{ who: 'dan-cua', steps: [{ do: 'go', to: [[330, 205], [250, 214]], speed: 20 }, { do: 'fade', sec: 1 }] }],
      // thóc và vũ khí đã lên thuyền: đoàn xe xuống bến
      'task-kho-3': [{ who: CART, now: true, stagger: 0.5, steps: [{ do: 'go', to: [[600, 790]], speed: 42 }, { do: 'fade', sec: 1 }] }],
      // rời kinh thành: lính ở bến lên thuyền, hai thuyền rời bến
      won: [
        { who: [...CART, 'dan-cua'], now: true, steps: [{ do: 'fade', sec: 0.8 }] },
        { who: 'linh-ben-1', steps: [{ do: 'go', to: [[740, 760]], speed: 50 }, { do: 'fade', sec: 0.6 }] },
        { who: 'thuyen-mui', delay: 1, steps: [{ do: 'turn', face: 1 }, { do: 'go', by: [70, -6], speed: 30 }] },
        { who: 'thuyen-nho', delay: 1.4, steps: [{ do: 'turn', face: 1 }, { do: 'go', by: [60, 0], speed: 30 }] },
      ],
      // vua: lui về giữ sông Thiên Mạc – hai thuyền xuôi dòng thật nhanh, đi hết rồi mới sang câu sau
      'outro-1': [
        { who: 'thuyen-mui', wait: true, steps: [{ do: 'go', to: [[1300, 650], [1500, 548], [1790, 512]], speed: 110 }] },
        { who: 'thuyen-nho', wait: true, delay: 0.3, steps: [{ do: 'go', to: [[1320, 690], [1520, 580], [1800, 540]], speed: 110 }] },
      ],
    },
    look: {
      'intro-0': [820, 330], 'intro-1': [330, 250], 'intro-2': [210, 640],
      'outro-0': [330, 240], 'outro-1': [1240, 640],
    },

  },
  // Đông Bộ Đầu 29/1/1258 (đêm): vua và Thái tử ngự lâu thuyền ngược sông đánh vào bến; quân ta đổ bộ tiến về phía thành Thăng Long
  'dong-bo-dau': {
    actors: [
      { id: 'quan-ben-a', cell: [1047, 0, 90, 59], home: [1080, 449], face: 1, gait: 'nguoi' },
      { id: 'quan-ben-b', cell: [776, 0, 72, 96], home: [1178, 382], face: 1, gait: 'nguoi' },
      { id: 'quan-ben-d', cell: [1182, 0, 33, 47], home: [1242, 350], face: 1, gait: 'nguoi' },
      { id: 'quan-ben-e', cell: [1140, 0, 39, 59], home: [1273, 367], face: 1, gait: 'nguoi' },
      { id: 'lau-thuyen', cell: [0, 0, 391, 223], home: [1207, 447], face: -1, gait: 'thuyen' },
      { id: 'thuyen-1', cell: [851, 0, 100, 84], home: [1523, 265], face: -1, gait: 'thuyen' },
      { id: 'thuyen-2', cell: [954, 0, 90, 79], home: [1480, 362], face: -1, gait: 'thuyen' },
      { id: 'thuyen-3', cell: [627, 0, 146, 104], home: [1442, 686], face: -1, gait: 'thuyen' },
      { id: 'thuyen-4', cell: [394, 0, 230, 152], home: [1031, 694], face: -1, gait: 'thuyen' },
    ],
    acts: {
      // vua: ngự lâu thuyền ngược sông đánh vào Đông Bộ Đầu – cả đoàn thuyền tiến vào bến
      'intro-1': [
        { who: 'lau-thuyen', wait: true, steps: [{ do: 'go', by: [-110, -30], speed: 34 }] },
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
    },
    look: {
      'intro-0': [420, 300], 'intro-1': [1330, 560], 'intro-2': [1080, 500],
      'outro-0': [460, 480], 'outro-1': [700, 360], 'outro-2': [1280, 580],
    },

  },
  // Bình Than 1282 – Diên Hồng 1285: Trần Quốc Toản bóp nát quả cam, về chiêu tập quân; vua gặp Trần Khánh Dư trên thuyền; các bô lão hô "Đánh!"
  'binh-than': {
    actors: [
      { id: 'quoc-toan', cell: [711, 0, 75, 153], home: [284, 521], face: 1, gait: 'nguoi' },
      { id: 'bo-lao-trai', cell: [0, 0, 239, 176], home: [974, 342], face: 1, gait: 'nguoi' },
      { id: 'bo-lao-phai', cell: [463, 0, 245, 162], home: [1423, 352], face: 1, gait: 'nguoi' },
      { id: 'thuyen-buom-1', cell: [242, 0, 218, 163], home: [526, 107], face: -1, gait: 'thuyen' },
      { id: 'thuyen-buom-2', cell: [789, 0, 158, 116], home: [694, 13], face: -1, gait: 'thuyen' },
    ],
    acts: {
      // Quốc Toản tức giận, bóp nát quả cam
      'intro-1': [{ who: 'quoc-toan', wait: true, delay: 0.6, steps: [{ do: 'rear', sec: 1.4 }] }],
      battle: [{ who: 'thuyen-buom-2', steps: [{ do: 'go', by: [220, -14], speed: 5 }] }],
      // vua nhận ra Trần Khánh Dư trên thuyền: thuyền ghé vào bờ
      'task-bt-khanhdu': [{ who: 'thuyen-buom-1', steps: [{ do: 'go', by: [10, 22], speed: 8 }] }],
      // Quốc Toản về chiêu tập gia nô, thân thuộc
      'task-bt-quoctoan': [{ who: 'quoc-toan', steps: [{ do: 'go', to: [[250, 700], [130, 782]], speed: 26 }, { do: 'fade', sec: 1 }] }],
      // các bô lão cùng hô "Đánh!"
      'task-dh-hall': [{ who: ['bo-lao-trai', 'bo-lao-phai'], stagger: 0.15, steps: [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.2 }, { do: 'hop', by: [0, 0], sec: 0.4 }] }],
      'outro-2': [{ who: ['bo-lao-trai', 'bo-lao-phai'], wait: true, delay: 0.4, stagger: 0.15, steps: [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }] }],
    },
    look: {
      'intro-0': [320, 470], 'intro-1': [330, 590], 'intro-2': [240, 540],
      'outro-0': [300, 520], 'outro-1': [1300, 380], 'outro-2': [1300, 420],
    },

  },
  // Đà Mạc 1285: thuyền hai vua rút về Thiên Trường, Trần Bình Trọng cùng quân Thánh Dực giữ bãi
  'da-mac': {
    actors: [
      { id: 'tbt', cell: [532, 0, 120, 139], home: [840, 320], face: 1, gait: 'nguoi' },
      { id: 'linh-tbt-1', cell: [655, 0, 73, 139], home: [649, 297], face: 1, gait: 'nguoi' },
      { id: 'linh-tbt-2', cell: [1422, 0, 59, 81], home: [729, 321], face: 1, gait: 'nguoi' },
      { id: 'thuyen-vua', cell: [0, 0, 271, 179], home: [1189, 159], face: 1, gait: 'thuyen' },
      { id: 'thuyen-ho-1', cell: [1261, 0, 158, 85], home: [896, 58], face: 1, gait: 'thuyen' },
      { id: 'thuyen-ho-2', cell: [1118, 0, 140, 96], home: [1029, 125], face: 1, gait: 'thuyen' },
      { id: 'thuyen-ho-3', cell: [731, 0, 169, 137], home: [1487, 285], face: 1, gait: 'thuyen' },
      { id: 'thuyen-trai', cell: [274, 0, 255, 177], home: [221, 547], face: 1, gait: 'thuyen' },
      { id: 'ngu-ong', cell: [903, 0, 212, 110], home: [489, 722], face: 1, gait: 'thuyen' },
    ],
    acts: {
      // giặc đuổi theo, thuyền hai vua bắt đầu rút
      'intro-0': [
        { who: 'thuyen-vua', steps: [{ do: 'go', by: [50, 12], speed: 8 }] },
        { who: ['thuyen-ho-1', 'thuyen-ho-2', 'thuyen-ho-3'], stagger: 0.4, steps: [{ do: 'go', by: [40, 10], speed: 8 }] },
      ],
      // Trần Bình Trọng ra lệnh giữ bãi, quân Thánh Dực hưởng ứng
      'intro-1': [
        { who: 'tbt', wait: true, delay: 0.4, steps: [{ do: 'rear', sec: 1.1 }] },
        { who: ['linh-tbt-1', 'linh-tbt-2'], wait: true, delay: 1.2, stagger: 0.15, steps: [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }] },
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
      // "Ta thà làm ma nước Nam…"
      'outro-2': [{ who: 'tbt', wait: true, delay: 0.8, steps: [{ do: 'rear', sec: 1.2 }] }],
    },
    look: {
      'intro-0': [1250, 300], 'intro-1': [800, 400],
      'outro-0': [850, 420], 'outro-1': [850, 420], 'outro-2': [880, 420],
    },

  },
  // Hàm Tử, Chương Dương 1285 (chung một tranh): quân trong trại xuống thuyền ra trận; thắng thì dân trên bến Chương Dương reo mừng
  'ham-tu': {
    actors: [
      { id: 'tuong', cell: [449, 0, 58, 88], home: [487, 699], face: 1, gait: 'nguoi' },
      { id: 'quan-van', cell: [510, 0, 93, 87], home: [549, 703], face: 1, gait: 'nguoi' },
      { id: 'linh-hang', cell: [868, 0, 114, 79], home: [411, 615], face: 1, gait: 'nguoi' },
      { id: 'linh-giua', cell: [123, 0, 61, 99], home: [351, 677], face: 1, gait: 'nguoi' },
      { id: 'linh-giua-2', cell: [606, 0, 33, 85], home: [430, 711], face: 1, gait: 'nguoi' },
      { id: 'nguoi-ben', cell: [1034, 0, 57, 74], home: [835, 724], face: 1, gait: 'nguoi' },
      { id: 'linh-le', cell: [985, 0, 46, 78], home: [194, 669], face: 1, gait: 'nguoi' },
      { id: 'linh-trai-2', cell: [810, 0, 55, 81], home: [314, 643], face: 1, gait: 'nguoi' },
      { id: 'linh-ngua', cell: [396, 0, 50, 89], home: [288, 740], face: 1, gait: 'nguoi' },
      { id: 'ngua', cell: [187, 0, 134, 90], home: [142, 746], face: 1, gait: 'ngua' },
      { id: 'nguoi-ganh', cell: [324, 0, 69, 90], home: [657, 719], face: 1, gait: 'nguoi' },
      { id: 'linh-ben', cell: [0, 0, 120, 121], home: [692, 665], face: 1, gait: 'nguoi' },
      { id: 'thuyen-ben-1', cell: [1172, 0, 201, 73], home: [925, 715], face: -1, gait: 'thuyen' },
      { id: 'thuyen-ben-2', cell: [1376, 0, 213, 67], home: [913, 765], face: -1, gait: 'thuyen' },
      { id: 'dan-ben-1', cell: [1722, 0, 66, 53], home: [1097, 163], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-2', cell: [1592, 0, 79, 61], home: [1166, 171], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-3', cell: [1674, 0, 45, 56], home: [1249, 161], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-4', cell: [717, 0, 90, 83], home: [1302, 163], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-5', cell: [642, 0, 72, 84], home: [1363, 189], face: 1, gait: 'nguoi' },
      { id: 'dan-ben-6', cell: [1094, 0, 75, 74], home: [1279, 227], face: 1, gait: 'nguoi' },
    ],
    acts: {
      // vào trận: hai thuyền ở bến chở quân ra sông
      battle: [
        { who: 'thuyen-ben-1', delay: 0.5, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1150, 700], [1320, 640]], speed: 20 }] },
        { who: 'thuyen-ben-2', delay: 1.4, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1160, 790], [1360, 760]], speed: 18 }] },
      ],
      // thắng: dân trên bến reo mừng, tướng giơ tay
      won: [
        { who: WHARF, stagger: 0.12, steps: CHEER },
        { who: 'tuong', delay: 0.4, steps: [{ do: 'rear', sec: 1 }] },
      ],
    },
    chapters: {
      // Hàm Tử: "lấy nhàn chống mệt"; Trần Nhật Duật cho người Tống mặc áo Tống ra trận
      6: {
        acts: { 'intro-2': BOARD },
        look: { 'intro-0': [480, 720], 'intro-1': [880, 420], 'intro-2': [700, 720], 'outro-0': [500, 720], 'outro-1': [960, 190], 'outro-2': [1250, 230] },
      },
      // Chương Dương: Trần Quang Khải ra lệnh đánh vào bến Chương Dương, Trần Quốc Toản dẫn dân binh theo
      7: {
        acts: {
          'intro-0': [{ who: 'tuong', wait: true, delay: 0.6, steps: [{ do: 'rear', sec: 1 }] }],
          'intro-2': [
            ...BOARD,
            { who: 'nguoi-ganh', wait: true, delay: 0.5, steps: [{ do: 'go', to: [[860, 760]], speed: 55 }, { do: 'fade', sec: 0.5 }] },
            { who: ['ngua', 'linh-ngua'], delay: 1, steps: [{ do: 'go', by: [260, 10], speed: 45 }] },
          ],
        },
        look: { 'intro-0': [520, 730], 'intro-1': [960, 160], 'intro-2': [640, 730], 'outro-0': [1250, 230], 'outro-1': [520, 730] },
      },
    },

  },
  // Vạn Kiếp 1285: đoàn quân Thoát Hoan rút chạy qua Vạn Kiếp, Hưng Đạo Vương đón đánh; mỗi đợt giặc là một khúc của đoàn quân đó
  'van-kiep': {
    actors: [
      { id: 'hdv', cell: [0, 0, 99, 135], home: [515, 606], face: 1, gait: 'nguoi' },
      { id: 'doan-1', cell: [395, 0, 106, 58], home: [25, 358], face: 1, gait: 'nguoi' },
      { id: 'doan-2', cell: [102, 0, 115, 96], home: [139, 290], face: 1, gait: 'nguoi' },
      { id: 'doan-3', cell: [220, 0, 172, 61], home: [255, 295], face: 1, gait: 'nguoi' },
    ],
    acts: {
      // Thoát Hoan bỏ Thăng Long chạy về phía bắc: đoàn quân giặc đi trên đường xa
      'intro-0': [{ who: ['doan-1', 'doan-2', 'doan-3'], stagger: 0.3, steps: [{ do: 'go', by: [60, -16], speed: 20 }] }],
      // Hưng Đạo Vương: đánh cho chúng không kịp trở tay
      'intro-1': [{ who: 'hdv', wait: true, delay: 0.5, steps: [{ do: 'rear', sec: 1.1 }] }],
      battle: [{ who: ['doan-1', 'doan-2', 'doan-3'], steps: [{ do: 'go', by: [50, -14], speed: 6 }] }],
      'wave-1': [{ who: 'doan-1', now: true, steps: [{ do: 'go', by: [50, 60], speed: 40 }] }],
      'wave-2': [{ who: 'doan-2', now: true, steps: [{ do: 'go', by: [40, 60], speed: 40 }] }],
      'wave-3': [{ who: 'doan-3', now: true, steps: [{ do: 'go', by: [20, 60], speed: 40 }] }],
      won: [{ who: 'hdv', delay: 0.4, steps: [{ do: 'rear', sec: 1 }] }],
    },
    look: {
      'intro-0': [240, 360], 'intro-1': [560, 670],
      'outro-0': [300, 420], 'outro-1': [300, 340], 'outro-2': [560, 670],
    },

  },
  // Vân Đồn 1287–1288: Trần Khánh Dư thu quân chờ đánh đoàn thuyền lương của Trương Văn Hổ; thắng thì chở lương bắt được về kho
  'van-don': {
    actors: [
      { id: 'nguoi-ben', cell: [0, 0, 87, 77], home: [1029, 279], face: 1, gait: 'nguoi' },
      { id: 'nguoi-ganh', cell: [90, 0, 68, 75], home: [1236, 304], face: 1, gait: 'nguoi' },
      { id: 'nguoi-1', cell: [523, 0, 45, 62], home: [1559, 321], face: 1, gait: 'nguoi' },
      { id: 'nguoi-bao', cell: [372, 0, 100, 68], home: [1113, 559], face: 1, gait: 'nguoi' },
      { id: 'nguoi-2', cell: [475, 0, 45, 67], home: [1548, 557], face: 1, gait: 'nguoi' },
      { id: 'thuyen-luong', cell: [161, 0, 208, 75], home: [1241, 635], face: -1, gait: 'thuyen' },
    ],
    acts: {
      // Khánh Dư: thu quân lại, chờ đánh thuyền lương – thuyền ở bến ra phục ngoài cửa biển
      'intro-2': [{ who: 'thuyen-luong', wait: true, delay: 0.4, steps: [{ do: 'go', by: [-190, 46], speed: 45 }] }],
      // người ở kho vẫn khuân vác
      battle: [
        { who: 'nguoi-ganh', repeat: 6, steps: [{ do: 'go', to: [[1180, 384]], speed: 16 }, { do: 'wait', sec: 0.8 }, { do: 'go', to: [[1300, 376]], speed: 16 }, { do: 'wait', sec: 0.8 }] },
        { who: 'nguoi-1', repeat: 6, steps: [{ do: 'go', to: [[1500, 404]], speed: 14 }, { do: 'wait', sec: 1 }, { do: 'go', to: [[1582, 383]], speed: 14 }, { do: 'wait', sec: 1 }] },
        { who: 'nguoi-2', delay: 1, repeat: 6, steps: [{ do: 'go', to: [[1480, 640]], speed: 14 }, { do: 'wait', sec: 1 }, { do: 'go', to: [[1570, 624]], speed: 14 }, { do: 'wait', sec: 1 }] },
      ],
      // thắng: thuyền chở lương bắt được về bến, người ở kho mừng rỡ
      won: [
        { who: 'thuyen-luong', now: true, steps: [{ do: 'go', to: [[1345, 710]], speed: 26 }] },
        { who: ['nguoi-ben', 'nguoi-bao'], delay: 0.6, stagger: 0.2, steps: [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }] },
      ],
      // bắt được quân lương, khí giới: khiêng bao lương vào kho
      'outro-0': [{ who: 'nguoi-bao', repeat: 3, steps: [{ do: 'go', by: [-50, -24], speed: 14 }, { do: 'go', by: [50, 24], speed: 14 }] }],
    },
    look: {
      'intro-0': [600, 420], 'intro-1': [1250, 420], 'intro-2': [1200, 600],
      'outro-0': [1250, 560], 'outro-1': [1200, 420],
    },

  },
  // Vạn Kiếp ban đêm 1288: chàng trai trên thuyền nhỏ lặn xuống nước đi đục thuyền giặc; Hưng Đạo Vương và ông lão bên lều mừng khi thuyền giặc chìm
  'quan-cang': {
    actors: [
      { id: 'chang-trai', cell: [0, 0, 47, 106], home: [1062, 727], face: 1, gait: 'nguoi' },
      { id: 'hai-nguoi', cell: [50, 0, 110, 90], home: [1254, 675], face: 1, gait: 'nguoi' },
    ],
    acts: {
      // vào trận: nhảy xuống nước lặn đi
      battle: [{ who: 'chang-trai', steps: [{ do: 'hop', by: [-24, 26], sec: 0.5 }, { do: 'fade', sec: 0.25 }] }],
      won: [{ who: 'hai-nguoi', delay: 0.4, steps: [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }] }],
    },
    look: {
      'intro-0': [420, 300], 'intro-2': [1100, 740],
      'outro-0': [520, 330], 'outro-1': [1240, 700],
    },

  },
  // Nội Bàng 1288: kỵ binh của Trình Bằng Phi trên đường núi; đặt bẫy xong thì kỵ binh giặc phi xuống, sa vào bẫy
  'noi-bang': {
    actors: [
      { id: 'ky-nui-1', cell: [264, 0, 147, 102], home: [498, 110], face: -1, gait: 'ngua' },
      { id: 'ky-nui-2', cell: [558, 0, 52, 41], home: [655, 88], face: -1, gait: 'ngua' },
      { id: 'thuyen-buom', cell: [0, 0, 261, 231], home: [79, 667], face: 1, gait: 'thuyen' },
      { id: 'thuyen-nho', cell: [414, 0, 141, 68], home: [355, 727], face: -1, gait: 'thuyen' },
    ],
    acts: {
      // thủy quân giặc theo đường sông ra biển, quân bộ theo đường bộ
      'intro-0': [{ who: 'thuyen-buom', steps: [{ do: 'go', by: [-60, 10], speed: 20 }] }],
      // kỵ binh Trình Bằng Phi đi trên bờ hộ tống
      'intro-1': [{ who: ['ky-nui-1', 'ky-nui-2'], wait: true, stagger: 0.3, steps: [{ do: 'go', by: [-30, 18], speed: 25 }] }],
      battle: [{ who: 'thuyen-nho', steps: [{ do: 'go', by: [130, 20], speed: 6 }] }],
      // bẫy đã đặt: kỵ binh giặc phi xuống theo đường rút, sa vào bẫy ngựa đầu tiên
      won: [
        { who: 'ky-nui-1', delay: 0.2, steps: [{ do: 'go', to: [[500, 236], [340, 300], [240, 350], [205, 392]], speed: 95 }, { do: 'rear', sec: 0.8 }, { do: 'fade', sec: 0.6 }] },
        { who: 'ky-nui-2', steps: [{ do: 'go', to: [[640, 180], [500, 236], [340, 300], [240, 350], [200, 396]], speed: 95 }, { do: 'rear', sec: 0.8 }, { do: 'fade', sec: 0.6 }] },
      ],
    },
    look: {
      'intro-0': [420, 320], 'intro-1': [600, 170], 'intro-2': [440, 320],
      'outro-0': [520, 260], 'outro-1': [420, 420],
    },

  },
  // Bạch Đằng 9/4/1288: Hưng Đạo Vương chỉ tay ra sông bày kế cắm cọc, nhử giặc
  'bach-dang': {
    actors: [
      { id: 'hdv', cell: [0, 0, 115, 137], home: [335, 591], face: 1, gait: 'nguoi' },
      { id: 'linh-phai', cell: [118, 0, 73, 91], home: [437, 658], face: 1, gait: 'nguoi' },
    ],
    acts: {
      // "Ta đã cho đóng cọc gỗ dưới lòng sông…"
      'intro-1': [{ who: 'hdv', wait: true, delay: 0.5, steps: [{ do: 'rear', sec: 1.1 }] }],
      // vào trận: hai lính ra bờ sông
      battle: [{ who: 'linh-phai', steps: [{ do: 'go', to: [[560, 762]], speed: 16 }] }],
      won: [
        { who: 'hdv', delay: 0.3, steps: [{ do: 'rear', sec: 1 }] },
        { who: 'linh-phai', delay: 0.5, steps: [{ do: 'hop', by: [0, 0], sec: 0.4 }, { do: 'wait', sec: 0.15 }, { do: 'hop', by: [0, 0], sec: 0.4 }] },
      ],
    },
    look: { 'intro-0': [900, 250], 'intro-1': [400, 650] },

  },
};
