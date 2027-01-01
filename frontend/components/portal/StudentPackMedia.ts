/**
 * Bộ 155 tài nguyên hình ảnh Hào Khí Đông A dùng cho trang học sinh (đã mở rộng thêm 60 ảnh mới ngày 29/11/2026):
 *  - 20 huy hiệu thành tích (12 huy hiệu trò chơi hóa + 5 huy chương Hành trình Đông A + 3 huy hiệu thành tựu mới)
 *  - 19 ảnh nhân vật (6 Rồng Con + 6 danh tướng + 7 nhân vật đời sống Đông A) + huy chương chữ cái VĐ
 *  - 25 vật phẩm Cửa hàng Đông A (gồm 8 vũ khí chiến trận & 6 bảo vật mới) + 5 Sách lược hỗ trợ học tập
 *  - 20 khung ảnh đại diện, 20 logo cờ hiệu góc ảnh và 20 dải danh hiệu vẽ tay
 *  - 8 biểu tượng 3D bóng nổi cho thanh Mục học tập + 6 biểu tượng 3D cho thanh điều hướng chính trên cùng
 *  - 8 biểu tượng 3D cho 4 chỉ số KPI (Chuỗi ngày, Vàng, KN, Tiến độ) và các Nhiệm vụ hằng ngày / tuần
 *  - 3 nền vách gỗ dọc kết hợp hoa văn Hào Khí Đông A cho toàn bộ không gian học sinh
 * 07/12/2026 (người dùng gửi ảnh 1–34): 15 nhân vật vẽ lại dạng chibi toàn thân (ảnh tròn lấy đầu và vai, thẻ Cửa hàng dùng ảnh toàn thân `AVATAR_FULL_ART`),
 * 7 biểu tượng mới của thanh đầu trang (thêm găng tay cho Thách đấu), vật phẩm Phục hồi chuỗi.
 */
import type { ImageSourcePropType } from 'react-native';

/** Huy chương chữ cái VĐ dùng làm ảnh đại diện mặc định khi chưa có ảnh tải lên */
export const INITIALS_VD_ART: ImageSourcePropType = require('@/assets/student-pack/avatars/chu-cai-vd.png') as ImageSourcePropType;

/** 19 ảnh đại diện nhân vật (6 Rồng Con + 6 danh tướng / quân sĩ thời Trần + 7 nhân vật Đông A mới) */
export const AVATAR_ART: Record<string, ImageSourcePropType> = {
  'rong-con-vui': require('@/assets/student-pack/avatars/rong-con-vui.png') as ImageSourcePropType,
  'rong-con-ra-tran': require('@/assets/student-pack/avatars/rong-con-ra-tran.png') as ImageSourcePropType,
  'rong-con-hoc-gia': require('@/assets/student-pack/avatars/rong-con-hoc-gia.png') as ImageSourcePropType,
  'rong-con-non-la': require('@/assets/student-pack/avatars/rong-con-non-la.png') as ImageSourcePropType,
  'rong-con-vua': require('@/assets/student-pack/avatars/rong-con-vua.png') as ImageSourcePropType,
  'rong-con-dang-yeu': require('@/assets/student-pack/avatars/rong-con-dang-yeu.png') as ImageSourcePropType,
  'tran-hung-dao': require('@/assets/student-pack/avatars/tran-hung-dao.png') as ImageSourcePropType,
  'tran-quoc-toan': require('@/assets/student-pack/avatars/tran-quoc-toan.png') as ImageSourcePropType,
  'tran-thu-do': require('@/assets/student-pack/avatars/tran-thu-do.png') as ImageSourcePropType,
  'tran-binh-trong': require('@/assets/student-pack/avatars/tran-binh-trong.png') as ImageSourcePropType,
  'tran-nhan-tong': require('@/assets/student-pack/avatars/tran-nhan-tong.png') as ImageSourcePropType,
  'tran-khanh-du': require('@/assets/student-pack/avatars/tran-khanh-du.png') as ImageSourcePropType,
  'su-gia-thang-long': require('@/assets/student-pack/avatars/su-gia-thang-long.png') as ImageSourcePropType,
  'bo-lao-dien-hong': require('@/assets/student-pack/avatars/bo-lao-dien-hong.png') as ImageSourcePropType,
  'hoa-tieu-van-don': require('@/assets/student-pack/avatars/hoa-tieu-van-don.png') as ImageSourcePropType,
  'tho-thuyen-bach-dang': require('@/assets/student-pack/avatars/tho-thuyen-bach-dang.png') as ImageSourcePropType,
  'nguoi-chep-su': require('@/assets/student-pack/avatars/nguoi-chep-su.png') as ImageSourcePropType,
  'dan-cong-tai-luong': require('@/assets/student-pack/avatars/dan-cong-tai-luong.png') as ImageSourcePropType,
  'nguoi-giu-trong': require('@/assets/student-pack/avatars/nguoi-giu-trong.png') as ImageSourcePropType,
};

/** Ảnh toàn thân của 15 nhân vật bán ở Cửa hàng (07/12/2026): thẻ Cửa hàng và hộp xác nhận hiện cả người; ảnh tròn ở các chỗ khác vẫn lấy `AVATAR_ART` */
export const AVATAR_FULL_ART: Record<string, ImageSourcePropType> = {
  'rong-con-dang-yeu': require('@/assets/student-pack/avatars/toan-than/rong-con-dang-yeu.png') as ImageSourcePropType,
  'rong-con-vua': require('@/assets/student-pack/avatars/toan-than/rong-con-vua.png') as ImageSourcePropType,
  'tran-hung-dao': require('@/assets/student-pack/avatars/toan-than/tran-hung-dao.png') as ImageSourcePropType,
  'tran-quoc-toan': require('@/assets/student-pack/avatars/toan-than/tran-quoc-toan.png') as ImageSourcePropType,
  'tran-thu-do': require('@/assets/student-pack/avatars/toan-than/tran-thu-do.png') as ImageSourcePropType,
  'tran-binh-trong': require('@/assets/student-pack/avatars/toan-than/tran-binh-trong.png') as ImageSourcePropType,
  'tran-nhan-tong': require('@/assets/student-pack/avatars/toan-than/tran-nhan-tong.png') as ImageSourcePropType,
  'tran-khanh-du': require('@/assets/student-pack/avatars/toan-than/tran-khanh-du.png') as ImageSourcePropType,
  'su-gia-thang-long': require('@/assets/student-pack/avatars/toan-than/su-gia-thang-long.png') as ImageSourcePropType,
  'bo-lao-dien-hong': require('@/assets/student-pack/avatars/toan-than/bo-lao-dien-hong.png') as ImageSourcePropType,
  'hoa-tieu-van-don': require('@/assets/student-pack/avatars/toan-than/hoa-tieu-van-don.png') as ImageSourcePropType,
  'tho-thuyen-bach-dang': require('@/assets/student-pack/avatars/toan-than/tho-thuyen-bach-dang.png') as ImageSourcePropType,
  'nguoi-chep-su': require('@/assets/student-pack/avatars/toan-than/nguoi-chep-su.png') as ImageSourcePropType,
  'dan-cong-tai-luong': require('@/assets/student-pack/avatars/toan-than/dan-cong-tai-luong.png') as ImageSourcePropType,
  'nguoi-giu-trong': require('@/assets/student-pack/avatars/toan-than/nguoi-giu-trong.png') as ImageSourcePropType,
};

/** 20 huy hiệu thành tích (12 huy hiệu trò chơi hóa + 5 huy chương Hành trình Đông A + 3 huy hiệu mới) */
export const BADGE_ART: Record<string, ImageSourcePropType> = {
  'lan-1-chien-thang': require('@/assets/student-pack/badges/lan-1-chien-thang.png') as ImageSourcePropType,
  'lan-2-chien-thang': require('@/assets/student-pack/badges/lan-2-chien-thang.png') as ImageSourcePropType,
  'lan-3-chien-thang': require('@/assets/student-pack/badges/lan-3-chien-thang.png') as ImageSourcePropType,
  'bay-ngay-lien-tiep': require('@/assets/student-pack/badges/bay-ngay-lien-tiep.png') as ImageSourcePropType,
  'ba-muoi-ngay': require('@/assets/student-pack/badges/ba-muoi-ngay.png') as ImageSourcePropType,
  'tram-cau-dung': require('@/assets/student-pack/badges/tram-cau-dung.png') as ImageSourcePropType,
  'diem-tuyet-doi': require('@/assets/student-pack/badges/diem-tuyet-doi.png') as ImageSourcePropType,
  'chan-hoc': require('@/assets/student-pack/badges/chan-hoc.png') as ImageSourcePropType,
  'cap-5': require('@/assets/student-pack/badges/cap-5.png') as ImageSourcePropType,
  'cap-10': require('@/assets/student-pack/badges/cap-10.png') as ImageSourcePropType,
  'nha-suu-tam': require('@/assets/student-pack/badges/nha-suu-tam.png') as ImageSourcePropType,
  'hoc-gia': require('@/assets/student-pack/badges/hoc-gia.png') as ImageSourcePropType,
  'saga-dong-bo-dau': require('@/assets/student-pack/badges/saga-dong-bo-dau.png') as ImageSourcePropType,
  'saga-dien-hong': require('@/assets/student-pack/badges/saga-dien-hong.png') as ImageSourcePropType,
  'saga-tay-ket': require('@/assets/student-pack/badges/saga-tay-ket.png') as ImageSourcePropType,
  'saga-van-don': require('@/assets/student-pack/badges/saga-van-don.png') as ImageSourcePropType,
  'saga-bach-dang': require('@/assets/student-pack/badges/saga-bach-dang.png') as ImageSourcePropType,
  'thong-thao-dia-danh': require('@/assets/student-pack/badges/thong-thao-dia-danh.png') as ImageSourcePropType,
  'xau-chuoi-su-kien': require('@/assets/student-pack/badges/xau-chuoi-su-kien.png') as ImageSourcePropType,
  'tinh-thong-ba-cuoc-khang-chien': require('@/assets/student-pack/badges/tinh-thong-ba-cuoc-khang-chien.png') as ImageSourcePropType,
};

/** 25 vật phẩm Cửa hàng Đông A (gồm 8 vũ khí chiến trận & 6 bảo vật mới) + 5 Sách lược hỗ trợ học tập */
export const SHOP_ITEM_ART: Record<string, ImageSourcePropType> = {
  'co-dong-a': require('@/assets/student-pack/shop/co-dong-a.png') as ImageSourcePropType,
  'co-sat-that': require('@/assets/student-pack/shop/co-sat-that.png') as ImageSourcePropType,
  'co-pha-cuong-dich': require('@/assets/student-pack/shop/co-pha-cuong-dich.png') as ImageSourcePropType,
  'ban-do-song': require('@/assets/student-pack/shop/ban-do-song.png') as ImageSourcePropType,
  'but-long-va-nghien-muc': require('@/assets/student-pack/shop/but-long-va-nghien-muc.png') as ImageSourcePropType,
  'den-dau-hoc-dem': require('@/assets/student-pack/shop/den-dau-hoc-dem.png') as ImageSourcePropType,
  'the-tre-on-tap': require('@/assets/student-pack/shop/the-tre-on-tap.png') as ImageSourcePropType,
  'trong-lenh': require('@/assets/student-pack/shop/trong-lenh.png') as ImageSourcePropType,
  'tui-luong-hanh-quan': require('@/assets/student-pack/shop/tui-luong-hanh-quan.png') as ImageSourcePropType,
  'hoi-tim': require('@/assets/student-pack/shop/hoi-tim.png') as ImageSourcePropType,
  'goi-y-50-50': require('@/assets/student-pack/shop/goi-y-50-50.png') as ImageSourcePropType,
  // trang phục thời Trần (14/12/2026, migration 110): mã cũ giữ nguyên để đồ học sinh đã mua vẫn còn, ảnh đặt tên theo bộ
  'ao-dan-binh': require('@/assets/student-pack/shop/ao-dan-nam.png') as ImageSourcePropType,
  'ao-dan-nu': require('@/assets/student-pack/shop/ao-dan-nu.png') as ImageSourcePropType,
  'ao-giao-linh': require('@/assets/student-pack/shop/ao-giao-linh.png') as ImageSourcePropType,
  'giap-da': require('@/assets/student-pack/shop/giap-linh-ly-tran.png') as ImageSourcePropType,
  'giap-sat': require('@/assets/student-pack/shop/giap-vay-vo-si.png') as ImageSourcePropType,
  'chien-bao-do': require('@/assets/student-pack/shop/chien-bao-tran-quoc-toan.png') as ImageSourcePropType,
  'chien-bao-vang': require('@/assets/student-pack/shop/vo-phuc-tran-hung-dao.png') as ImageSourcePropType,
  'quan-phuc-bao-tia': require('@/assets/student-pack/shop/quan-phuc-bao-tia.png') as ImageSourcePropType,
  'thuong-trieu-vua': require('@/assets/student-pack/shop/thuong-trieu-vua.png') as ImageSourcePropType,
  'dong-bang-chuoi': require('@/assets/student-pack/shop/dong-bang-chuoi.png') as ImageSourcePropType,
  'gay-tre': require('@/assets/student-pack/shop/gay-tre.png') as ImageSourcePropType,
  'kiem-sat': require('@/assets/student-pack/shop/kiem-sat.png') as ImageSourcePropType,
  'cung-no': require('@/assets/student-pack/shop/cung-no.png') as ImageSourcePropType,
  'truong-thuong': require('@/assets/student-pack/shop/truong-thuong.png') as ImageSourcePropType,
  'dai-dao': require('@/assets/student-pack/shop/dai-dao.png') as ImageSourcePropType,
  'song-chuy': require('@/assets/student-pack/shop/song-chuy.png') as ImageSourcePropType,
  'hoa-tien': require('@/assets/student-pack/shop/hoa-tien.png') as ImageSourcePropType,
  'long-tuyen-kiem': require('@/assets/student-pack/shop/long-tuyen-kiem.png') as ImageSourcePropType,
  'dong-bang-gio': require('@/assets/student-pack/shop/dong-bang-gio.png') as ImageSourcePropType,
  'nhan-doi-kn': require('@/assets/student-pack/shop/nhan-doi-kn.png') as ImageSourcePropType,
  'cuon-su-goi-mo': require('@/assets/student-pack/shop/cuon-su-goi-mo.png') as ImageSourcePropType,
  // 01/01/2027: thang trợ giúp – ghép từ tranh sẵn có (ngọc bội sen + dấu −1, Rồng Con học giả + loa, thẻ tre + đinh ghim mốc 1); Khiên Cơ Hội Thứ Hai đã bỏ
  'ngoc-boi-loai-tru': require('@/assets/student-pack/shop/ngoc-boi-loai-tru.png') as ImageSourcePropType,
  'nghe-lai-rong-con': require('@/assets/student-pack/shop/nghe-lai-rong-con.png') as ImageSourcePropType,
  'moc-neo-su-lieu': require('@/assets/student-pack/shop/moc-neo-su-lieu.png') as ImageSourcePropType,
  // 01/01/2027: ba quyền hỏi ý kiến – ghép từ tranh sẵn có (trống lệnh + huy hiệu biểu đồ bình chọn, bút lông nghiên mực + huy hiệu hai lời nói, Rồng Con + huy hiệu dấu hỏi)
  'hoi-y-kien-quan-si': require('@/assets/student-pack/shop/hoi-y-kien-quan-si.png') as ImageSourcePropType,
  'hoi-nha-thong-thai': require('@/assets/student-pack/shop/hoi-nha-thong-thai.png') as ImageSourcePropType,
  'hoi-rong-con': require('@/assets/student-pack/shop/hoi-rong-con.png') as ImageSourcePropType,
  'bao-ve-chuoi-cau': require('@/assets/student-pack/shop/bao-ve-chuoi-cau.png') as ImageSourcePropType,
  // 07/12/2026: bùa sen giữ chuỗi có dấu cộng – thêm lại một ngày em quên vào học
  'phuc-hoi-chuoi': require('@/assets/student-pack/shop/phuc-hoi-chuoi.png') as ImageSourcePropType,
};

/** 20 khung ảnh đại diện của Hành trình Đông A */
export const FRAME_ART: Record<string, ImageSourcePropType> = {
  'go-moc': require('@/assets/student-pack/frames/go-moc.png') as ImageSourcePropType,
  'dong-co': require('@/assets/student-pack/frames/dong-co.png') as ImageSourcePropType,
  'dong-bo-dau': require('@/assets/student-pack/frames/dong-bo-dau.png') as ImageSourcePropType,
  'chuong-duong': require('@/assets/student-pack/frames/chuong-duong.png') as ImageSourcePropType,
  'bach-dang': require('@/assets/student-pack/frames/bach-dang.png') as ImageSourcePropType,
  'lua-dong-a': require('@/assets/student-pack/frames/lua-dong-a.png') as ImageSourcePropType,
  'rong-thoi-tran': require('@/assets/student-pack/frames/rong-thoi-tran.png') as ImageSourcePropType,
  'hoa-sen-vang': require('@/assets/student-pack/frames/hoa-sen-vang.png') as ImageSourcePropType,
  'truc-dong': require('@/assets/student-pack/frames/truc-dong.png') as ImageSourcePropType,
  'may-quy-hoa': require('@/assets/student-pack/frames/may-quy-hoa.png') as ImageSourcePropType,
  'canh-hac-bach-hac': require('@/assets/student-pack/frames/canh-hac-bach-hac.png') as ImageSourcePropType,
  'ben-phu-lo': require('@/assets/student-pack/frames/ben-phu-lo.png') as ImageSourcePropType,
  'da-nui-chi-lang': require('@/assets/student-pack/frames/da-nui-chi-lang.png') as ImageSourcePropType,
  'gam-thien-truong': require('@/assets/student-pack/frames/gam-thien-truong.png') as ImageSourcePropType,
  'song-nuoc-van-kiep': require('@/assets/student-pack/frames/song-nuoc-van-kiep.png') as ImageSourcePropType,
  'ben-ngoc-van-don': require('@/assets/student-pack/frames/ben-ngoc-van-don.png') as ImageSourcePropType,
  'trong-hoi-dien-hong': require('@/assets/student-pack/frames/trong-hoi-dien-hong.png') as ImageSourcePropType,
  'hoang-thanh-thang-long': require('@/assets/student-pack/frames/hoang-thanh-thang-long.png') as ImageSourcePropType,
  'cua-luc-binh-minh': require('@/assets/student-pack/frames/cua-luc-binh-minh.png') as ImageSourcePropType,
  'but-nghien-dai-viet': require('@/assets/student-pack/frames/but-nghien-dai-viet.png') as ImageSourcePropType,
};

/** 20 logo cờ hiệu góc ảnh đại diện */
export const FLAG_ART: Record<string, ImageSourcePropType> = {
  'sat-that': require('@/assets/student-pack/flags/sat-that.png') as ImageSourcePropType,
  'thuyen-chien': require('@/assets/student-pack/flags/thuyen-chien.png') as ImageSourcePropType,
  'pha-cuong-dich': require('@/assets/student-pack/flags/pha-cuong-dich.png') as ImageSourcePropType,
  'rong-cuon': require('@/assets/student-pack/flags/rong-cuon.png') as ImageSourcePropType,
  'coc-bach-dang': require('@/assets/student-pack/flags/coc-bach-dang.png') as ImageSourcePropType,
  'an-dong-a': require('@/assets/student-pack/flags/an-dong-a.png') as ImageSourcePropType,
  'hac-trang-bach-hac': require('@/assets/student-pack/flags/hac-trang-bach-hac.png') as ImageSourcePropType,
  'cua-ai-chi-lang': require('@/assets/student-pack/flags/cua-ai-chi-lang.png') as ImageSourcePropType,
  'cong-thanh-thang-long': require('@/assets/student-pack/flags/cong-thanh-thang-long.png') as ImageSourcePropType,
  'bo-lua-thien-truong': require('@/assets/student-pack/flags/bo-lua-thien-truong.png') as ImageSourcePropType,
  'trong-dien-hong': require('@/assets/student-pack/flags/trong-dien-hong.png') as ImageSourcePropType,
  'qua-cam-hoai-van': require('@/assets/student-pack/flags/qua-cam-hoai-van.png') as ImageSourcePropType,
  'binh-gom-van-don': require('@/assets/student-pack/flags/binh-gom-van-don.png') as ImageSourcePropType,
  'nut-day-thuy-quan': require('@/assets/student-pack/flags/nut-day-thuy-quan.png') as ImageSourcePropType,
  'duoc-hieu': require('@/assets/student-pack/flags/duoc-hieu.png') as ImageSourcePropType,
  'but-su-quan': require('@/assets/student-pack/flags/but-su-quan.png') as ImageSourcePropType,
  'mam-tre-dat-viet': require('@/assets/student-pack/flags/mam-tre-dat-viet.png') as ImageSourcePropType,
  'mai-cheo-ham-tu': require('@/assets/student-pack/flags/mai-cheo-ham-tu.png') as ImageSourcePropType,
  'vang-trang-cua-luc': require('@/assets/student-pack/flags/vang-trang-cua-luc.png') as ImageSourcePropType,
  'sen-vang-dai-viet': require('@/assets/student-pack/flags/sen-vang-dai-viet.png') as ImageSourcePropType,
};

/** 20 dải danh hiệu vẽ tay Hào Khí Đông A */
export const TITLE_ART: Record<string, ImageSourcePropType> = {
  'nguoi-giu-lang': require('@/assets/student-pack/titles/nguoi-giu-lang.png') as ImageSourcePropType,
  'dong-long-giu-nuoc': require('@/assets/student-pack/titles/dong-long-giu-nuoc.png') as ImageSourcePropType,
  'hoc-tro-dong-a': require('@/assets/student-pack/titles/hoc-tro-dong-a.png') as ImageSourcePropType,
  'nguoi-chep-su': require('@/assets/student-pack/titles/nguoi-chep-su.png') as ImageSourcePropType,
  'nguoi-doc-ban-do': require('@/assets/student-pack/titles/nguoi-doc-ban-do.png') as ImageSourcePropType,
  'nguoi-xau-chuoi-su-kien': require('@/assets/student-pack/titles/nguoi-xau-chuoi-su-kien.png') as ImageSourcePropType,
  'hoa-tieu-van-don': require('@/assets/student-pack/titles/hoa-tieu-van-don.png') as ImageSourcePropType,
  'su-gia-thang-long': require('@/assets/student-pack/titles/su-gia-thang-long.png') as ImageSourcePropType,
  'nguoi-giu-lua': require('@/assets/student-pack/titles/nguoi-giu-lua.png') as ImageSourcePropType,
  'ban-dong-hoc': require('@/assets/student-pack/titles/ban-dong-hoc.png') as ImageSourcePropType,
  'nguoi-ke-chuyen-su': require('@/assets/student-pack/titles/nguoi-ke-chuyen-su.png') as ImageSourcePropType,
  'nguoi-giu-ben': require('@/assets/student-pack/titles/nguoi-giu-ben.png') as ImageSourcePropType,
  'tieng-trong-dien-hong': require('@/assets/student-pack/titles/tieng-trong-dien-hong.png') as ImageSourcePropType,
  'canh-hac-bach-hac': require('@/assets/student-pack/titles/canh-hac-bach-hac.png') as ImageSourcePropType,
  'nguoi-qua-ai-chi-lang': require('@/assets/student-pack/titles/nguoi-qua-ai-chi-lang.png') as ImageSourcePropType,
  'canh-buom-chuong-duong': require('@/assets/student-pack/titles/canh-buom-chuong-duong.png') as ImageSourcePropType,
  'nguoi-giu-thu-kho': require('@/assets/student-pack/titles/nguoi-giu-thu-kho.png') as ImageSourcePropType,
  'nguoi-doc-con-nuoc': require('@/assets/student-pack/titles/nguoi-doc-con-nuoc.png') as ImageSourcePropType,
  'su-gia-dai-viet': require('@/assets/student-pack/titles/su-gia-dai-viet.png') as ImageSourcePropType,
  'tinh-anh-dong-a': require('@/assets/student-pack/titles/tinh-anh-dong-a.png') as ImageSourcePropType,
};

/** 8 biểu tượng dạng 3D nổi khối cho thanh Mục học tập */
export const NAV_3D_ICON: Record<string, ImageSourcePropType> = {
  'chien-dich': require('@/assets/student-pack/nav/chien-dich.png') as ImageSourcePropType,
  'nhiem-vu': require('@/assets/student-pack/nav/nhiem-vu.png') as ImageSourcePropType,
  'bo-the': require('@/assets/student-pack/nav/bo-the.png') as ImageSourcePropType,
  'tin-nhan': require('@/assets/student-pack/nav/tin-nhan.png') as ImageSourcePropType,
};

/** Biểu tượng dạng 3D nổi khối cho thanh điều hướng chính trên cùng */
export const PRIMARY_3D_ICON: Record<string, ImageSourcePropType> = {
  'trang-chu': require('@/assets/student-pack/nav/trang-chu.png') as ImageSourcePropType,
  'bang-dieu-khien': require('@/assets/student-pack/nav/bang-dieu-khien.png') as ImageSourcePropType,
  'khoa-hoc': require('@/assets/student-pack/nav/khoa-hoc.png') as ImageSourcePropType,
  'thach-dau': require('@/assets/student-pack/nav/thach-dau.png') as ImageSourcePropType,
  'cua-hang': require('@/assets/student-pack/nav/cua-hang.png') as ImageSourcePropType,
  hoi: require('@/assets/student-pack/nav/hoi.png') as ImageSourcePropType,
  'ho-so': require('@/assets/student-pack/nav/ho-so.png') as ImageSourcePropType,
  'tro-giup': require('@/assets/student-pack/nav/tro-giup.png') as ImageSourcePropType,
  /** 13/12/2026: Tin nhắn chuyển từ cột mục học tập lên thanh đầu trang, dùng lại biểu tượng cũ */
  'tin-nhan': NAV_3D_ICON['tin-nhan'],
};

/** 4 biểu tượng 3D cho các thẻ chỉ số thành tích (Chuỗi ngày học, Vàng tích lũy, Điểm kinh nghiệm, Tiến độ hành trình) */
export const STAT_3D_ICON = {
  streak: require('@/assets/student-pack/stats/streak.png') as ImageSourcePropType,
  gold: require('@/assets/student-pack/stats/gold.png') as ImageSourcePropType,
  xp: require('@/assets/student-pack/stats/xp.png') as ImageSourcePropType,
  flag: require('@/assets/student-pack/stats/flag.png') as ImageSourcePropType,
  star: require('@/assets/student-pack/stats/star.png') as ImageSourcePropType,
} as const;

const QUEST_ZAP_3D: ImageSourcePropType = require('@/assets/student-pack/stats/zap.png') as ImageSourcePropType;
const QUEST_STAR_3D: ImageSourcePropType = require('@/assets/student-pack/stats/star.png') as ImageSourcePropType;
const QUEST_TARGET_3D: ImageSourcePropType = require('@/assets/student-pack/stats/target.png') as ImageSourcePropType;
const QUEST_SWORDS_3D: ImageSourcePropType = require('@/assets/student-pack/stats/swords.png') as ImageSourcePropType;

/** Biểu tượng 3D cho các loại Nhiệm vụ hằng ngày & hằng tuần */
export const QUEST_3D_ICON: Record<string, ImageSourcePropType> = {
  xp_earned: QUEST_ZAP_3D,
  correct_answers: QUEST_TARGET_3D,
  nodes_completed: NAV_3D_ICON['chien-dich'],
  lessons_completed: NAV_3D_ICON['chien-dich'],
  perfect_quizzes: QUEST_STAR_3D,
  battles_completed: QUEST_SWORDS_3D,
  study_minutes: SHOP_ITEM_ART['dong-bang-gio'],
  default: QUEST_STAR_3D,
};

/** Nền kết hợp hoa văn chiến binh & trống đồng Đông A (ảnh 1) trên vách gỗ dọc (ảnh 3) */
export const WORKSPACE_BG = {
  dongaWood: require('@/assets/student-pack/bg/donga-wood-bg.jpg') as ImageSourcePropType,
  dongaWoodRich: require('@/assets/student-pack/bg/donga-wood-rich.jpg') as ImageSourcePropType,
  woodPlanks: require('@/assets/student-pack/bg/wood-planks.jpg') as ImageSourcePropType,
  /** 07/12/2026: thuyền rồng cắt từ tranh Đông Bộ Đầu của người dùng, đậu trên tầng mây của em (CloudSky) */
  thuyenRong: require('@/assets/student-pack/bg/thuyen-rong.webp') as ImageSourcePropType,
  /** 08/12/2026: cảnh thời Trần trên nền mây. Voi chiến cắt từ tranh Bình Lệ Nguyên; thuyền giặc mắc cọc từ tranh thắng trận Bạch Đằng; thuyền chèo mang cờ sáu chữ của Trần Quốc Toản; tháp Phổ Minh (1305) vẽ mới: 2 tầng đá, 12 tầng gạch */
  voiChien: require('@/assets/student-pack/bg/voi-chien.webp') as ImageSourcePropType,
  thuyenMacCoc: require('@/assets/student-pack/bg/thuyen-mac-coc.webp') as ImageSourcePropType,
  thuyenQuocToan: require('@/assets/student-pack/bg/thuyen-quoc-toan.webp') as ImageSourcePropType,
  thapPhoMinh: require('@/assets/student-pack/bg/thap-pho-minh.webp') as ImageSourcePropType,
  /** 08/12/2026: đường huy chương ở lề trái (thay cờ nét đứt). Bản nhẹ của ba huy hiệu thắng trận và ngôi sao đã có trong bộ */
  huyChuong1258: require('@/assets/student-pack/bg/huy-chuong-1258.webp') as ImageSourcePropType,
  huyChuong1285: require('@/assets/student-pack/bg/huy-chuong-1285.webp') as ImageSourcePropType,
  huyChuong1288: require('@/assets/student-pack/bg/huy-chuong-1288.webp') as ImageSourcePropType,
  saoVang: require('@/assets/student-pack/bg/sao-vang.webp') as ImageSourcePropType,
} as const;
