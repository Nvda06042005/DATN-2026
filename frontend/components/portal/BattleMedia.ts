/**
 * Tranh và nhân vật của bước "Vào trận đánh". Mỗi trận chỉ tải tranh của trận đó.
 * Nhân vật, ngựa, thuyền cắt từ chính các bức tranh, ghép chung một tấm (nhan-vat.webp).
 */
import type { ImageSourcePropType } from 'react-native';
import type { BattleArt } from '@/lib/battle-scenes';

export const BATTLE_ART: Record<BattleArt, ImageSourcePropType> = {
  'binh-le-nguyen': require('@/assets/battle/binh-le-nguyen.webp') as ImageSourcePropType,
  'phu-lo': require('@/assets/battle/phu-lo.webp') as ImageSourcePropType,
  'dong-bo-dau': require('@/assets/battle/dong-bo-dau.webp') as ImageSourcePropType,
  'binh-than': require('@/assets/battle/binh-than.webp') as ImageSourcePropType,
  'da-mac': require('@/assets/battle/da-mac.webp') as ImageSourcePropType,
  'ham-tu': require('@/assets/battle/ham-tu.webp') as ImageSourcePropType,
  'van-kiep': require('@/assets/battle/van-kiep.webp') as ImageSourcePropType,
  'van-don': require('@/assets/battle/van-don.webp') as ImageSourcePropType,
  'quan-cang': require('@/assets/battle/quan-cang.webp') as ImageSourcePropType,
  'noi-bang': require('@/assets/battle/noi-bang.webp') as ImageSourcePropType,
  'bach-dang': require('@/assets/battle/bach-dang.webp') as ImageSourcePropType,
};
export const BATTLE_SPRITES = require('@/assets/battle/nhan-vat.webp') as ImageSourcePropType;
/** Vị tướng cưỡi ngựa (ô 'hero') mặc 9 bộ trang phục thời Trần, mỗi ô 225 × 250, ô 0 là hình gốc (14/12/2026, xem lib/tran-costumes.ts) */
export const BATTLE_HERO_LOOKS = require('@/assets/battle/tuong-trang-phuc.webp') as ImageSourcePropType;
/** Ảnh nhỏ 12 trận cho bảng chọn trận: một tấm 4 × 3 */
export const BATTLE_THUMBS = require('@/assets/battle/tran-nho.webp') as ImageSourcePropType;
/** Riêng các cọc gỗ của trận Bạch Đằng */
export const BATTLE_STAKES = require('@/assets/battle/coc-bach-dang.webp') as ImageSourcePropType;
/** Lớp tranh thêm: cảnh thắng trận (Bạch Đằng), bốn chiến thuyền neo (quân cảng đêm) */
export const BATTLE_EXTRA: Partial<Record<BattleArt, ImageSourcePropType>> = {
  'bach-dang': require('@/assets/battle/bach-dang-thang.webp') as ImageSourcePropType,
  'quan-cang': require('@/assets/battle/thuyen-dem.webp') as ImageSourcePropType,
};

/** Người, voi, ngựa, thuyền vẽ sẵn trong tranh đã tách ra để cử động (vị trí và kịch bản ở lib/battle-cast.ts); tranh nền đã xóa họ đi */
export const BATTLE_CAST_ART: Partial<Record<BattleArt, ImageSourcePropType>> = {
  'binh-le-nguyen': require('@/assets/battle/binh-le-nguyen-vat.webp') as ImageSourcePropType,
  'phu-lo': require('@/assets/battle/phu-lo-vat.webp') as ImageSourcePropType,
  'dong-bo-dau': require('@/assets/battle/dong-bo-dau-vat.webp') as ImageSourcePropType,
  'binh-than': require('@/assets/battle/binh-than-vat.webp') as ImageSourcePropType,
  'da-mac': require('@/assets/battle/da-mac-vat.webp') as ImageSourcePropType,
  'ham-tu': require('@/assets/battle/ham-tu-vat.webp') as ImageSourcePropType,
  'van-kiep': require('@/assets/battle/van-kiep-vat.webp') as ImageSourcePropType,
  'van-don': require('@/assets/battle/van-don-vat.webp') as ImageSourcePropType,
  'quan-cang': require('@/assets/battle/quan-cang-vat.webp') as ImageSourcePropType,
  'noi-bang': require('@/assets/battle/noi-bang-vat.webp') as ImageSourcePropType,
  'bach-dang': require('@/assets/battle/bach-dang-vat.webp') as ImageSourcePropType,
};

export interface SpriteSpec {
  /** Ô trên tấm ghép: x, y, rộng, cao */
  at: [number, number, number, number];
  /** Chiều cao khi đứng gần (người, ngựa, cờ) hoặc bề ngang (thuyền, người bơi), theo điểm ảnh của tranh */
  size: number;
  /** Hướng quay mặt trên tấm ghép */
  face: 1 | -1;
  boat?: boolean;
}

export const SPRITES: Record<string, SpriteSpec> = {
  hero: { at: [495, 521, 225, 250], size: 112, face: 1 },
  'gen-xanh': { at: [724, 521, 225, 250], size: 108, face: 1 },
  'gen-vang': { at: [953, 521, 225, 250], size: 108, face: 1 },
  'gen-luc': { at: [1182, 521, 225, 250], size: 108, face: 1 },
  soldier: { at: [1178, 780, 112, 220], size: 92, face: 1 },
  spear: { at: [1072, 780, 102, 236], size: 98, face: 1 },
  rider: { at: [877, 780, 191, 236], size: 106, face: 1 },
  lancer: { at: [1052, 4, 156, 290], size: 130, face: -1 },
  rider2: { at: [233, 780, 166, 244], size: 109, face: -1 },
  boss: { at: [1212, 4, 200, 284], size: 146, face: -1 },
  foe: { at: [1294, 780, 112, 220], size: 92, face: 1 },
  boat: { at: [403, 780, 470, 239], size: 190, face: -1, boat: true },
  foeboat: { at: [4, 521, 487, 255], size: 190, face: -1, boat: true },
  junk: { at: [528, 4, 520, 387], size: 230, face: -1, boat: true },
  grain: { at: [4, 4, 520, 513], size: 236, face: 1, boat: true },
  swim: { at: [304, 1034, 300, 93], size: 112, face: 1, boat: true },
  flag: { at: [204, 1034, 96, 190], size: 74, face: 1 },
};
