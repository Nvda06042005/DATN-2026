/**
 * Bộ hình minh họa Hào Khí Đông A (nền trong suốt PNG và tranh bối cảnh JPG): Hoàng thành Thăng Long, chân dung chibi nhân vật thời Trần,
 * khung Bảng vàng, tranh cảnh, bản đồ minh họa, năm danh hiệu. Dùng ở trang chủ website (khung đầu, khu nhân vật, Bảng vàng, thư viện tranh)
 * và trang học sinh (Bảng điều khiển, Nghe kể chuyện, Học). Sảnh "Trang chủ" riêng của học sinh đã xóa ngày 30/11/2026.
 */
import type { ImageSourcePropType } from 'react-native';

export const HALL_ART = {
  citadel: require('@/assets/student-hall/hoang-thanh-thang-long.png') as ImageSourcePropType,
  boardFrame: require('@/assets/student-hall/khung-bang-vang.png') as ImageSourcePropType,
  treasureChest: require('@/assets/student-hall/treasure-chest.png') as ImageSourcePropType,
  classCardFrame: require('@/assets/student-hall/class-card-frame.png') as ImageSourcePropType,
  classroomBanner: require('@/assets/student-hall/classroom-banner.jpg') as ImageSourcePropType,
  bachDangPlan: require('@/assets/student-hall/ban-ke-bach-dang.jpg') as ImageSourcePropType,
  sceneRiver: require('@/assets/student-hall/gallery-river.jpg') as ImageSourcePropType,
  sceneMarch: require('@/assets/student-hall/gallery-march.jpg') as ImageSourcePropType,
  sceneFleet: require('@/assets/student-hall/gallery-fleet.jpg') as ImageSourcePropType,
  sceneBachDang: require('@/assets/student-hall/gallery-bach-dang.jpg') as ImageSourcePropType,
  map1: require('@/assets/student-hall/gallery-map-1.jpg') as ImageSourcePropType,
  map2: require('@/assets/student-hall/gallery-map-2.jpg') as ImageSourcePropType,
  map3: require('@/assets/student-hall/gallery-map-3.jpg') as ImageSourcePropType,
  featureGame: require('@/assets/student-hall/feature-game.png') as ImageSourcePropType,
  featureMap: require('@/assets/student-hall/feature-map.png') as ImageSourcePropType,
  featureAi: require('@/assets/student-hall/feature-ai.png') as ImageSourcePropType,
  rankHocTro: require('@/assets/student-hall/rank-hoc-tro.jpg') as ImageSourcePropType,
  rankThaiHocSinh: require('@/assets/student-hall/rank-thai-hoc-sinh.jpg') as ImageSourcePropType,
  rankThamHoa: require('@/assets/student-hall/rank-tham-hoa.jpg') as ImageSourcePropType,
  rankBangNhan: require('@/assets/student-hall/rank-bang-nhan.jpg') as ImageSourcePropType,
  rankTrangNguyen: require('@/assets/student-hall/rank-trang-nguyen.jpg') as ImageSourcePropType,
  chibiHocTroNam: require('@/assets/student-hall/chibi-hoc-tro-nam.png') as ImageSourcePropType,
  chibiThaiHocNu: require('@/assets/student-hall/chibi-thai-hoc-nu.png') as ImageSourcePropType,
  chibiThaiHocNam: require('@/assets/student-hall/chibi-thai-hoc-nam.png') as ImageSourcePropType,
  chibiThamHoaNu: require('@/assets/student-hall/chibi-tham-hoa-nu.png') as ImageSourcePropType,
  chibiBangNhanNam: require('@/assets/student-hall/chibi-bang-nhan-nam.png') as ImageSourcePropType,
  chibiTrangNguyenNu: require('@/assets/student-hall/chibi-trang-nguyen-nu.png') as ImageSourcePropType,
  tranHungDao: require('@/assets/student-hall/tran-hung-dao.png') as ImageSourcePropType,
  vuaTran: require('@/assets/student-hall/vua-tran.png') as ImageSourcePropType,
  tranNhanTong: require('@/assets/student-hall/tran-nhan-tong.png') as ImageSourcePropType,
  tranThuDo: require('@/assets/student-hall/tran-thu-do.png') as ImageSourcePropType,
  // 13/12/2026: ba ảnh tên cũ đặt nhầm đã đổi tên đúng người theo ảnh gốc (Trần Thánh Tông, Thoát Hoan, Ô Mã Nhi); Trần Quang Khải, Trần Nhật Duật, Yết Kiêu
  // là ảnh người dùng gửi cùng ngày (Downloads/12_nhan_vat_chibi_3D)
  tranQuangKhai: require('@/assets/student-hall/tran-quang-khai.webp') as ImageSourcePropType,
  tranThanhTong: require('@/assets/student-hall/tran-thanh-tong.png') as ImageSourcePropType,
  tranKhanhDu: require('@/assets/student-hall/tran-khanh-du.png') as ImageSourcePropType,
  tranNhatDuat: require('@/assets/student-hall/tran-nhat-duat.webp') as ImageSourcePropType,
  yetKieu: require('@/assets/student-hall/yet-kieu.webp') as ImageSourcePropType,
  thoatHoan: require('@/assets/student-hall/thoat-hoan.png') as ImageSourcePropType,
  oMaNhi: require('@/assets/student-hall/o-ma-nhi.png') as ImageSourcePropType,
  tuongNguyenMong: require('@/assets/student-hall/tuong-nguyen-mong.png') as ImageSourcePropType,
} as const;

/** 5 bức minh họa ứng với 5 danh hiệu của học sinh (lib/scholar-rank.ts); tên tệp giữ theo danh hiệu khoa cử cũ */
export const HALL_RANK_ART: ReadonlyArray<ImageSourcePropType> = [
  HALL_ART.rankHocTro,
  HALL_ART.rankThaiHocSinh,
  HALL_ART.rankThamHoa,
  HALL_ART.rankBangNhan,
  HALL_ART.rankTrangNguyen,
];

/**
 * Ảnh chibi của người dùng theo từng nhân vật (13/12/2026, người dùng: "sử dụng ảnh của tôi á là chibi 2D … chứ này đang 3D"; cùng ngày gửi thêm 12 nhân vật
 * "để cho hoàn thiện hết toàn bộ", rồi 12 nhân vật nữa "cập nhật thêm … áp dụng cho toàn bộ"). Đúng người theo tên ảnh gốc: 9 ảnh `assets/<tên nhân vật>-<số>.png`,
 * 12 ảnh `Downloads/12_nhan_vat_chibi_3D/<số>_<Tên>.png` và 12 ảnh `Downloads/12_nhan_vat_Dai_Viet_Mong_Nguyen/{01_Dai_Viet,02_Mong_Co_va_nha_Nguyen}/<số>_<Tên>.png`
 * – mọi người có tên trong lời kể (`lib/story-cast.ts`) đều có ảnh (Trần Bình Trọng, Trần Quốc Toản, các bô lão chỉ có ảnh đầu).
 *   - `CHIBI_HEAD`: đầu chân dung tròn (cắt từ ảnh gốc vào `assets/cast/`; Trần Bình Trọng, Trần Quốc Toản, các bô lão dùng ảnh đại diện có sẵn) – `Portrait` ở mọi chỗ
 *     (ô nhân vật trong video, Bộ thẻ, thẻ thưởng, lời thoại trận đánh); nhân vật chưa có ảnh vẫn là hình vẽ cũ, riêng video thì không hiện ô cho họ.
 *   - `CHIBI_FULL`: ảnh toàn thân 480 × 720 (`assets/student-hall/`, ảnh mới là WebP nền trong) – nhân vật đứng trong trang chân dung của video / bản đọc.
 * Thêm ảnh của nhân vật mới: `wt9_tmp/cast/process12.py` (toàn thân + đầu; khung đầu chỉnh tay khi máy nhận nhầm tay là mặt) rồi thêm vào hai bảng này.
 */
export const CHIBI_HEAD: Readonly<Partial<Record<string, ImageSourcePropType>>> = {
  'tran-thu-do': require('@/assets/cast/tran-thu-do.png') as ImageSourcePropType,
  'tran-thai-tong': require('@/assets/cast/tran-thai-tong.png') as ImageSourcePropType,
  'tran-thanh-tong': require('@/assets/cast/tran-thanh-tong.png') as ImageSourcePropType,
  'tran-nhan-tong': require('@/assets/cast/tran-nhan-tong.png') as ImageSourcePropType,
  'tran-hung-dao': require('@/assets/cast/tran-hung-dao.png') as ImageSourcePropType,
  'tran-khanh-du': require('@/assets/cast/tran-khanh-du.png') as ImageSourcePropType,
  'ngot-luong-hop-thai': require('@/assets/cast/ngot-luong-hop-thai.png') as ImageSourcePropType,
  'thoat-hoan': require('@/assets/cast/thoat-hoan.png') as ImageSourcePropType,
  'o-ma-nhi': require('@/assets/cast/o-ma-nhi.png') as ImageSourcePropType,
  'ly-hue-tong': require('@/assets/cast/ly-hue-tong.png') as ImageSourcePropType,
  'ly-chieu-hoang': require('@/assets/cast/ly-chieu-hoang.png') as ImageSourcePropType,
  'le-phu-tran': require('@/assets/cast/le-phu-tran.png') as ImageSourcePropType,
  'tran-quang-khai': require('@/assets/cast/tran-quang-khai.png') as ImageSourcePropType,
  'tran-nhat-duat': require('@/assets/cast/tran-nhat-duat.png') as ImageSourcePropType,
  'yet-kieu': require('@/assets/cast/yet-kieu.png') as ImageSourcePropType,
  'pham-ngu-lao': require('@/assets/cast/pham-ngu-lao.png') as ImageSourcePropType,
  'nguyen-khoai': require('@/assets/cast/nguyen-khoai.png') as ImageSourcePropType,
  'ngo-quyen': require('@/assets/cast/ngo-quyen.png') as ImageSourcePropType,
  'a-truat': require('@/assets/cast/a-truat.png') as ImageSourcePropType,
  'toa-do': require('@/assets/cast/toa-do.png') as ImageSourcePropType,
  'hot-tat-liet': require('@/assets/cast/hot-tat-liet.png') as ImageSourcePropType,
  'linh-tu': require('@/assets/cast/linh-tu.png') as ImageSourcePropType,
  'tran-nhat-hieu': require('@/assets/cast/tran-nhat-hieu.png') as ImageSourcePropType,
  'ha-bong': require('@/assets/cast/ha-bong.png') as ImageSourcePropType,
  'do-khac-chung': require('@/assets/cast/do-khac-chung.png') as ImageSourcePropType,
  'do-hanh': require('@/assets/cast/do-hanh.png') as ImageSourcePropType,
  'tran-ich-tac': require('@/assets/cast/tran-ich-tac.png') as ImageSourcePropType,
  'thanh-cat-tu-han': require('@/assets/cast/thanh-cat-tu-han.png') as ImageSourcePropType,
  'mong-kha': require('@/assets/cast/mong-kha.png') as ImageSourcePropType,
  'triet-triet-do': require('@/assets/cast/triet-triet-do.png') as ImageSourcePropType,
  'truong-van-ho': require('@/assets/cast/truong-van-ho.png') as ImageSourcePropType,
  'pham-tiep': require('@/assets/cast/pham-tiep.png') as ImageSourcePropType,
  'trinh-bang-phi': require('@/assets/cast/trinh-bang-phi.png') as ImageSourcePropType,
  'tran-binh-trong': require('@/assets/student-pack/avatars/tran-binh-trong.png') as ImageSourcePropType,
  'tran-quoc-toan': require('@/assets/student-pack/avatars/tran-quoc-toan.png') as ImageSourcePropType,
  'bo-lao': require('@/assets/student-pack/avatars/bo-lao-dien-hong.png') as ImageSourcePropType,
};
export const CHIBI_FULL: Readonly<Partial<Record<string, ImageSourcePropType>>> = {
  'tran-thu-do': HALL_ART.tranThuDo,
  'tran-thai-tong': HALL_ART.vuaTran,
  'tran-thanh-tong': HALL_ART.tranThanhTong,
  'tran-nhan-tong': HALL_ART.tranNhanTong,
  'tran-hung-dao': HALL_ART.tranHungDao,
  'tran-khanh-du': HALL_ART.tranKhanhDu,
  'ngot-luong-hop-thai': HALL_ART.tuongNguyenMong,
  'thoat-hoan': HALL_ART.thoatHoan,
  'o-ma-nhi': HALL_ART.oMaNhi,
  'tran-quang-khai': HALL_ART.tranQuangKhai,
  'tran-nhat-duat': HALL_ART.tranNhatDuat,
  'yet-kieu': HALL_ART.yetKieu,
  'ly-hue-tong': require('@/assets/student-hall/ly-hue-tong.webp') as ImageSourcePropType,
  'ly-chieu-hoang': require('@/assets/student-hall/ly-chieu-hoang.webp') as ImageSourcePropType,
  'le-phu-tran': require('@/assets/student-hall/le-phu-tran.webp') as ImageSourcePropType,
  'pham-ngu-lao': require('@/assets/student-hall/pham-ngu-lao.webp') as ImageSourcePropType,
  'nguyen-khoai': require('@/assets/student-hall/nguyen-khoai.webp') as ImageSourcePropType,
  'ngo-quyen': require('@/assets/student-hall/ngo-quyen.webp') as ImageSourcePropType,
  'a-truat': require('@/assets/student-hall/a-truat.webp') as ImageSourcePropType,
  'toa-do': require('@/assets/student-hall/toa-do.webp') as ImageSourcePropType,
  'hot-tat-liet': require('@/assets/student-hall/hot-tat-liet.webp') as ImageSourcePropType,
  'linh-tu': require('@/assets/student-hall/linh-tu.webp') as ImageSourcePropType,
  'tran-nhat-hieu': require('@/assets/student-hall/tran-nhat-hieu.webp') as ImageSourcePropType,
  'ha-bong': require('@/assets/student-hall/ha-bong.webp') as ImageSourcePropType,
  'do-khac-chung': require('@/assets/student-hall/do-khac-chung.webp') as ImageSourcePropType,
  'do-hanh': require('@/assets/student-hall/do-hanh.webp') as ImageSourcePropType,
  'tran-ich-tac': require('@/assets/student-hall/tran-ich-tac.webp') as ImageSourcePropType,
  'thanh-cat-tu-han': require('@/assets/student-hall/thanh-cat-tu-han.webp') as ImageSourcePropType,
  'mong-kha': require('@/assets/student-hall/mong-kha.webp') as ImageSourcePropType,
  'triet-triet-do': require('@/assets/student-hall/triet-triet-do.webp') as ImageSourcePropType,
  'truong-van-ho': require('@/assets/student-hall/truong-van-ho.webp') as ImageSourcePropType,
  'pham-tiep': require('@/assets/student-hall/pham-tiep.webp') as ImageSourcePropType,
  'trinh-bang-phi': require('@/assets/student-hall/trinh-bang-phi.webp') as ImageSourcePropType,
};
