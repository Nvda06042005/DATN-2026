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
  /** Giơ ván che tên (Lê Tần che cho vua trên thuyền) */
  | { do: 'shield'; sec: number };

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
}

export interface BattleCast {
  actors: CastActor[];
  /**
   * Kịch bản theo lúc diễn: `intro-0`… (câu thoại mở đầu), `tactic` (chọn kế), `battle` (vào trận), `wave-1`… (đợt giặc thứ mấy),
   * `won` (vừa thắng), `outro-0`… (câu thoại kết). Bỏ qua lời thoại thì các đoạn trước vẫn được diễn bù theo thứ tự.
   */
  acts: Record<string, CastCue[]>;
  /** Chỗ máy quay nhìn vào khi đang nói câu thoại đó */
  look?: Record<string, Spot>;
}

const SOLDIERS_DOWN = ['linh-duoi-1', 'linh-duoi-2', 'linh-duoi-3', 'linh-duoi-4'];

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
      { id: 'ky-1', cell: [269, 262, 94, 68], home: [510, 99], face: -1, gait: 'ngua' },
      { id: 'ky-2', cell: [0, 262, 123, 78], home: [752, 89], face: -1, gait: 'ngua' },
      { id: 'ky-3', cell: [737, 0, 220, 149], home: [1266, 123], face: -1, gait: 'ngua' },
      { id: 'ky-4', cell: [1022, 0, 151, 107], home: [1515, 165], face: -1, gait: 'ngua' },
      // toán kỵ binh tới muộn ở cuối trận (cùng hình toán cờ lớn), đứng ngoài mép phải tranh
      { id: 'ky-muon', cell: [737, 0, 220, 149], home: [1700, 190], face: -1, gait: 'ngua', hidden: true },
      { id: 'trau', cell: [366, 262, 148, 67], home: [908, 396], face: -1, gait: 'trau' },
      { id: 'thuyen-tren', cell: [1616, 0, 216, 92], home: [1310, 647], face: -1, gait: 'thuyen' },
      { id: 'thuyen-duoi', cell: [1176, 0, 282, 102], home: [1157, 733], face: -1, gait: 'thuyen' },
      { id: 'thuyen-nho', cell: [126, 262, 140, 71], home: [1324, 535], face: -1, gait: 'thuyen' },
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
      // A Truật cho kỵ binh bắn vào mắt voi; voi đau quay lại, giẫm vào hàng quân ta
      'intro-1': [
        { who: 'ky-1', steps: [{ do: 'shoot', at: 'voi-a', n: 5, sec: 1.4 }] },
        { who: 'ky-2', steps: [{ do: 'shoot', at: 'voi-b', n: 5, sec: 1.4 }] },
        { who: 'voi-a', steps: [{ do: 'wait', sec: 1 }, { do: 'rear', sec: 1.1 }, { do: 'turn', face: -1 }, { do: 'go', to: [[110, 548], [-150, 566]], speed: 120 }] },
        { who: 'voi-b', steps: [{ do: 'wait', sec: 1.2 }, { do: 'rear', sec: 1.2 }, { do: 'turn', face: -1 }, { do: 'go', to: [[200, 684], [-150, 722]], speed: 115 }] },
        { who: 'linh-trai', steps: [{ do: 'wait', sec: 2.6 }, { do: 'hop', by: [-6, -44], sec: 0.45 }] },
        { who: 'linh-khien-2', steps: [{ do: 'wait', sec: 3 }, { do: 'hop', by: [12, -40], sec: 0.45 }] },
        { who: 'linh-khien-1', steps: [{ do: 'wait', sec: 3.4 }, { do: 'hop', by: [-4, -42], sec: 0.45 }] },
      ],
      // Lê Tần can vua; giặc vẫn tiến
      'intro-2': [
        { who: 'ky-3', steps: [{ do: 'go', by: [-40, 25], speed: 20 }] },
        { who: 'ky-4', steps: [{ do: 'go', by: [-30, 20], speed: 20 }] },
      ],
      // Vua: lui quân xuống thuyền. Voi vua và quân ta đi dần về bến (trong lúc em chặn kỵ binh), tới bến thì lên thuyền
      'intro-3': [
        { who: 'voi-c', steps: [{ do: 'go', to: [[640, 690], [800, 722], [872, 738]], speed: 11 }, { do: 'fade', sec: 1.6 }] },
        { who: 'linh-trai', steps: [{ do: 'go', to: [[200, 602], [520, 676], [842, 708]], speed: 24 }, { do: 'fade', sec: 1 }] },
        { who: 'linh-khien-1', delay: 0.6, steps: [{ do: 'go', to: [[250, 660], [540, 706], [850, 724]], speed: 23 }, { do: 'fade', sec: 1 }] },
        { who: 'linh-khien-2', delay: 0.3, steps: [{ do: 'go', to: [[300, 646], [560, 690], [858, 716]], speed: 24 }, { do: 'fade', sec: 1 }] },
        { who: SOLDIERS_DOWN, stagger: 0.35, steps: [{ do: 'go', by: [230, -36], speed: 22 }, { do: 'go', to: [[836, 730]], speed: 22 }, { do: 'fade', sec: 1 }] },
      ],
      // giặc xông lên từng đợt: mỗi toán kỵ binh phi tới rồi tách ra từng tên (xem gates trong battle-scenes.ts)
      'wave-1': [
        { who: 'ky-1', steps: [{ do: 'go', by: [40, 110], speed: 70 }] },
        { who: 'ky-2', steps: [{ do: 'go', by: [-60, 110], speed: 70 }] },
      ],
      'wave-2': [{ who: 'ky-4', steps: [{ do: 'go', by: [-110, 90], speed: 70 }] }],
      'wave-3': [{ who: 'ky-3', steps: [{ do: 'go', by: [-120, 90], speed: 70 }] }],
      // thắng: quân ta đã lên thuyền hết, thuyền nhổ neo; một toán kỵ binh giặc phi tới bờ sông
      won: [
        { who: ['voi-c', 'linh-trai', 'linh-khien-1', 'linh-khien-2', ...SOLDIERS_DOWN], now: true, steps: [{ do: 'fade', sec: 0.8 }] },
        { who: 'thuyen-tren', delay: 0.8, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1500, 762], [1620, 800], [1830, 872]], speed: 28 }] },
        { who: 'thuyen-duoi', delay: 1.8, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1430, 876], [1600, 930], [1790, 990]], speed: 26 }] },
        { who: 'thuyen-nho', delay: 0.5, steps: [{ do: 'turn', face: 1 }, { do: 'go', to: [[1560, 640], [1780, 700]], speed: 30 }] },
        { who: 'ky-muon', delay: 1.2, steps: [{ do: 'show', sec: 0.4 }, { do: 'go', to: [[1560, 330], [1380, 400], [1236, 466]], speed: 115 }] },
      ],
      // giặc bắn loạn xạ, Lê Tần lấy ván thuyền che cho vua
      'outro-0': [
        { who: 'ky-muon', steps: [{ do: 'shoot', at: 'thuyen-tren', n: 9, sec: 3 }] },
        { who: 'thuyen-tren', also: true, steps: [{ do: 'shield', sec: 9 }] },
      ],
      // Triệt Triệt Đô tới chặn đường lui nhưng không kịp: kỵ binh ghìm ngựa ở bờ sông
      'outro-1': [{ who: 'ky-muon', steps: [{ do: 'rear', sec: 1 }] }],
    },
    look: {
      'intro-0': [780, 330], 'intro-1': [300, 500], 'intro-2': [520, 540], 'intro-3': [600, 640],
      'outro-0': [1420, 650], 'outro-1': [1320, 610],
    },
  },
};
