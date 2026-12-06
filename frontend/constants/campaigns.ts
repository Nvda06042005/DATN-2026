/** Ba màn chiến dịch (1258, 1285, 1287 – 1288) */
import type { PhaseDef, PlaceId } from '@/types/game';

export const PHASES: PhaseDef[] = [
  {
    id: 'm1p1',
    campaign: 1,
    name: 'Bình Lệ Nguyên',
    date: 'Tháng 1/1258',
    place: 'binh_le_nguyen',
    story: 'Ba vạn quân Mông Cổ do Ngột Lương Hợp Thai chỉ huy tràn xuống. Vua Trần Thái Tông dàn quân chặn giặc ở Bình Lệ Nguyên.',
    objective: 'Giặc đang rất mạnh. Cầm cự 2 lượt rồi rút lui bảo toàn lực lượng.',
    enemies: [{ id: 'ngot_luong_hop_thai', hp: 1.5 }, { id: 'thiet_ky' }, { id: 'thiet_ky' }],
    units: ['KC1_BINH_LE_NGUYEN', 'KC1_OVERVIEW', 'KC1_WHY_INVADE'],
    recommended: ['tran_thai_tong', 'tran_thu_do', 'le_phu_tran'],
    rules: { retreatAfter: 2 },
    strat: { name: 'Rút lui bảo toàn lực lượng', desc: 'Không đánh liều với giặc mạnh: rút quân để giữ lực lượng.', unit: 'KC1_BINH_LE_NGUYEN', hero: 'le_phu_tran', effect: 'retreat', starHint: 'Rút lui khi chưa tướng nào phải lui về hậu tuyến' },
    bg: 'plain',
    reward: { luong: 120, quan: 6 },
    history: 'Tại Bình Lệ Nguyên, tướng Lê Phụ Trần lấy ván thuyền che tên cho vua và khuyên vua rút lui để bảo toàn lực lượng.',
  },
  {
    id: 'm1p2',
    campaign: 1,
    name: 'Thăng Long bỏ trống',
    date: 'Tháng 1/1258',
    place: 'thang_long',
    story: 'Quân dân Thăng Long sơ tán người và lương thực. Giặc vào kinh thành trống không, không có gì để ăn.',
    objective: 'Thực hiện “vườn không nhà trống”, cầm cự đến khi giặc kiệt sức.',
    enemies: [{ id: 'ngot_luong_hop_thai' }, { id: 'thiet_ky' }, { id: 'cung_thu' }],
    units: ['KC1_VUON_KHONG_NHA_TRONG', 'KC1_TRAN_THU_DO_QUOTE', 'KC1_OVERVIEW'],
    recommended: ['tran_thai_tong', 'tran_thu_do', 'le_phu_tran'],
    rules: { winWhenExhausted: true },
    strat: { name: 'Vườn không nhà trống', desc: 'Sơ tán người và lương thực: giặc không cướp được lương, mất sức bền mỗi lượt.', unit: 'KC1_VUON_KHONG_NHA_TRONG', hero: 'tran_thu_do', effect: 'vuon_khong', starHint: 'Thực hiện vườn không nhà trống trong 2 lượt đầu' },
    bg: 'plain',
    reward: { luong: 140, quan: 6 },
    history: 'Kế sách “vườn không nhà trống” làm giặc không cướp được lương ăn, rơi vào cảnh đói kiệt và hoang mang.',
  },
  {
    id: 'm1p3',
    campaign: 1,
    name: 'Đông Bộ Đầu',
    date: '29/1/1258',
    place: 'dong_bo_dau',
    story: 'Giặc đói kiệt, mệt mỏi. Thời cơ phản công đã đến!',
    objective: 'Phản công khi giặc đã kiệt sức, quét sạch giặc khỏi kinh thành.',
    enemies: [{ id: 'ngot_luong_hop_thai', hp: 0.7 }, { id: 'thiet_ky', hp: 0.8 }, { id: 'thiet_ky', hp: 0.8 }],
    units: ['KC1_DONG_BO_DAU', 'KC1_OVERVIEW'],
    recommended: ['tran_thai_tong', 'tran_thu_do', 'le_phu_tran'],
    rules: { startStamina: 10 },
    strat: { name: 'Phản công Đông Bộ Đầu', desc: 'Tổng phản công: cả đội tăng mạnh tấn công trong 3 lượt.', unit: 'KC1_DONG_BO_DAU', hero: 'tran_thai_tong', effect: 'counter', starHint: 'Phản công khi có quân địch đã kiệt sức' },
    bg: 'river',
    reward: { luong: 180, quan: 8 },
    history: 'Ngày 29/1/1258, quân Trần phản công đánh tan giặc ở Đông Bộ Đầu. Tàn quân chạy qua Quy Hóa bị Hà Khuất chặn đánh.',
  },
  {
    id: 'm2p1',
    campaign: 2,
    name: 'Chặn giặc, giữ đường rút',
    date: 'Tháng 2/1285',
    place: 'thang_long',
    story: 'Thoát Hoan đem đại quân từ phía Bắc, Toa Đô đánh lên từ phía Nam. Triều đình phải rút lui để bảo toàn lực lượng.',
    objective: 'Chặn giặc để hai vua và triều đình rút lui an toàn.',
    enemies: [{ id: 'thoat_hoan', hp: 1.6, fleeAt: 0 }, { id: 'bo_binh' }, { id: 'thiet_ky' }],
    units: ['KC2_TRAN_BINH_TRONG', 'KC2_OVERVIEW', 'DIEN_HONG_CONFERENCE'],
    recommended: ['tran_hung_dao', 'tran_quang_khai', 'tran_binh_trong'],
    rules: { retreatAfter: 2 },
    strat: { name: 'Chặn giặc giữ đường rút', desc: 'Một cánh quân ở lại chặn giặc để triều đình rút lui an toàn.', unit: 'KC2_TRAN_BINH_TRONG', hero: 'tran_binh_trong', effect: 'rear_guard', starHint: 'Rút lui an toàn khi chưa tướng nào phải lui về hậu tuyến' },
    bg: 'plain',
    reward: { luong: 200, quan: 8 },
    history: 'Trần Bình Trọng chặn đánh quân Nguyên để hai vua rút lui. Bị bắt và dụ hàng, ông khẳng khái: “Ta thà làm ma nước Nam, chứ không thèm làm vương đất Bắc!”.',
  },
  {
    id: 'm2p2',
    campaign: 2,
    name: 'Hàm Tử – Chương Dương',
    date: 'Tháng 5 – 6/1285',
    place: 'chuong_duong',
    story: 'Thời cơ đã đến. Quân Trần mở cuộc tổng phản công: Trần Nhật Duật đánh Hàm Tử, Trần Quang Khải đánh Chương Dương.',
    objective: 'Đánh tan quân Nguyên giữ các bến sông, mở đường về Thăng Long.',
    enemies: [{ id: 'giu_ben' }, { id: 'chien_thuyen' }, { id: 'bo_binh' }],
    units: ['KC2_HAM_TU_CHUONG_DUONG', 'KC2_OVERVIEW', 'HICH_TUONG_SI'],
    recommended: ['tran_quang_khai', 'tran_nhat_duat', 'tran_quoc_toan'],
    rules: {},
    strat: { name: 'Đoạt sáo Chương Dương độ', desc: 'Tổng phản công ở bến Chương Dương: đòn lớn vào toàn bộ quân giặc.', unit: 'KC2_HAM_TU_CHUONG_DUONG', hero: 'tran_quang_khai', effect: 'chuong_duong', starHint: 'Dùng kế sách Đoạt sáo Chương Dương độ' },
    bg: 'river',
    reward: { luong: 220, quan: 9 },
    history: 'Tháng 5 – 6/1285, Trần Nhật Duật thắng lớn ở Hàm Tử, Trần Quang Khải đại phá giặc ở Chương Dương, giải phóng Thăng Long.',
  },
  {
    id: 'm2p3',
    campaign: 2,
    name: 'Tây Kết – Vạn Kiếp',
    date: 'Tháng 6/1285',
    place: 'van_kiep',
    story: 'Quân Nguyên tan vỡ. Toa Đô bị chặn đánh ở Tây Kết; Thoát Hoan tháo chạy về phía Vạn Kiếp.',
    objective: 'Đánh bại Toa Đô và truy kích Thoát Hoan.',
    enemies: [{ id: 'toa_do' }, { id: 'thoat_hoan', defeatText: 'Thoát Hoan chui vào ống đồng, cho quân kéo chạy về nước' }, { id: 'thiet_ky' }],
    units: ['KC2_THOAT_HOAN_COPPER_PIPE', 'KC2_OVERVIEW', 'KC2_HAM_TU_CHUONG_DUONG'],
    recommended: ['tran_hung_dao', 'pham_ngu_lao', 'tran_quang_khai'],
    rules: {},
    strat: { name: 'Chặn đánh Vạn Kiếp', desc: 'Chặn đường tháo chạy của giặc ở Vạn Kiếp: đòn lớn vào chủ tướng giặc.', unit: 'KC2_THOAT_HOAN_COPPER_PIPE', hero: 'tran_hung_dao', effect: 'van_kiep', starHint: 'Dùng kế sách Chặn đánh Vạn Kiếp' },
    bg: 'plain',
    reward: { luong: 260, quan: 10 },
    history: 'Toa Đô bị giết ở Tây Kết. Tháo chạy qua Vạn Kiếp, Thoát Hoan phải chui vào ống đồng cho quân lính kéo về nước.',
  },
  {
    id: 'm3p1',
    campaign: 3,
    name: 'Phục kích Vân Đồn',
    date: 'Cuối 1287 – đầu 1288',
    place: 'van_don',
    story: 'Rút kinh nghiệm thiếu lương, quân Nguyên cho đoàn thuyền lương của Trương Văn Hổ theo sau. Trần Khánh Dư mai phục ở Vân Đồn.',
    objective: 'Đánh tan đoàn thuyền lương của Trương Văn Hổ.',
    enemies: [{ id: 'truong_van_ho' }, { id: 'thuyen_luong' }, { id: 'thuyen_luong' }],
    units: ['KC3_VAN_DON', 'GAME_TRAN_KHANH_DU', 'KC3_OVERVIEW'],
    recommended: ['tran_khanh_du', 'yet_kieu', 'tran_hung_dao'],
    rules: {},
    strat: { name: 'Phục kích Vân Đồn', desc: 'Phục kích đoàn thuyền lương: đánh đắm thuyền lương, địch mất nguồn hồi phục.', unit: 'KC3_VAN_DON', hero: 'tran_khanh_du', effect: 'van_don', starHint: 'Phục kích ngay trong lượt đầu tiên' },
    bg: 'sea',
    reward: { luong: 280, quan: 10 },
    history: 'Trần Khánh Dư phục kích ở Vân Đồn, đánh đắm và thu giữ đoàn thuyền lương của Trương Văn Hổ. Quân Nguyên ở Thăng Long lâm vào cảnh thiếu đói.',
  },
  {
    id: 'm3p2',
    campaign: 3,
    name: 'Trận địa cọc Bạch Đằng',
    date: 'Tháng 4/1288',
    place: 'bach_dang',
    story: 'Thiếu lương, quân Nguyên phải rút theo đường sông Bạch Đằng. Trần Hưng Đạo đã cho cắm bãi cọc gỗ đầu bịt sắt dưới lòng sông.',
    objective: 'Theo dõi thủy triều: nhử thuyền giặc lúc triều lên, tổng công kích khi triều rút.',
    enemies: [{ id: 'thuyen_lon' }, { id: 'chien_thuyen' }, { id: 'chien_thuyen' }],
    units: ['KC3_BACH_DANG_HOW', 'TRAN_HUNG_DAO_PORTRAIT', 'KC3_OVERVIEW'],
    recommended: ['tran_hung_dao', 'yet_kieu', 'tran_khanh_du'],
    rules: { tide: true },
    strat: { name: 'Đại trận Bạch Đằng', desc: 'Tổng công kích: cọc ngầm chỉ phát huy khi thủy triều rút.', unit: 'KC3_BACH_DANG_HOW', hero: 'tran_hung_dao', effect: 'bach_dang', starHint: 'Tung Đại trận Bạch Đằng đúng lúc triều rút' },
    bg: 'sea',
    reward: { luong: 320, quan: 12 },
    history: 'Tháng 4/1288, quân Trần nhử thuyền giặc vào bãi cọc lúc triều lên rồi tổng công kích khi triều rút. Thuyền giặc va cọc, vỡ đắm.',
  },
  {
    id: 'm3p3',
    campaign: 3,
    name: 'Bắt sống Ô Mã Nhi',
    date: 'Tháng 4/1288',
    place: 'bach_dang',
    story: 'Thủy quân giặc tan vỡ. Đã đến lúc bắt sống tướng giặc Ô Mã Nhi; Thoát Hoan tìm đường bộ chạy về nước.',
    objective: 'Bắt sống Ô Mã Nhi và đánh đuổi Thoát Hoan.',
    enemies: [{ id: 'o_ma_nhi' }, { id: 'thoat_hoan', hp: 0.85, defeatText: 'Thoát Hoan rút chạy về nước' }, { id: 'chien_thuyen' }],
    units: ['KC3_BACH_DANG_HOW', 'KC3_OVERVIEW', 'ALL_3_WARS_SUMMARY'],
    recommended: ['tran_hung_dao', 'pham_ngu_lao', 'yet_kieu'],
    rules: {},
    strat: { name: 'Bắt sống tướng giặc', desc: 'Vây chặt thuyền chỉ huy, bắt sống Ô Mã Nhi.', unit: 'KC3_BACH_DANG_HOW', hero: 'tran_hung_dao', effect: 'capture', starHint: 'Dùng kế sách bắt sống tướng giặc' },
    bg: 'sea',
    reward: { luong: 380, quan: 14 },
    history: 'Toàn bộ thủy quân giặc bị tiêu diệt, Ô Mã Nhi và Phàn Tiếp bị bắt sống. Cuộc kháng chiến lần thứ ba thắng lợi hoàn toàn.',
  },
];

/**
 * Lịch sử thật đứng sau từng màn, viết lại theo Wikipedia tiếng Việt: "Chiến tranh Nguyên Mông – Đại Việt lần 1", "lần 2", "lần 3" (và bài tổng quan).
 * Dùng ở trang chủ; KHÔNG thay các trường `date`, `story`, `history` ở trên vì chúng gắn với câu hỏi và kho tri thức của Trợ lý học tập.
 * Quy ước: chỉ ghi ngày mà bài có ghi; nơi bài không nêu ngày chính xác thì ghi khoảng thời gian; chuyện còn tranh cãi ghi "tương truyền".
 */
export const PHASE_REAL: Record<string, { title: string; date: string; text: string }> = {
  m1p1: {
    title: 'Bình Lệ Nguyên',
    date: '17/1/1258',
    text: 'Vua Trần Thái Tông thân chinh chỉ huy quân Đại Việt đón đánh quân Mông Cổ của Ngột Lương Hợp Thai. Quân Mông Cổ bắn tên vào mắt voi trận, voi hoảng sợ quay lại dày xéo đội hình quân Trần. Quân Trần thất lợi nhưng chủ động rút lui, bảo toàn lực lượng; tướng Lê Tần (tức Lê Phụ Trần) lấy ván thuyền che tên cho vua.',
  },
  m1p2: {
    title: 'Rút khỏi Thăng Long, vườn không nhà trống',
    date: '18 – 28/1/1258',
    text: 'Sau trận Phù Lỗ (18/1), quân Trần lại chủ động rút khỏi Thăng Long, đem đi hết lương thực trong thành. Quân Mông Cổ chiếm kinh đô chỉ sau hai trận nhưng kho tàng trống rỗng, thiếu lương; theo Nguyên sử, chúng chỉ ở lại 9 ngày.',
  },
  m1p3: {
    title: 'Đông Bộ Đầu',
    date: '29/1/1258',
    text: 'Ngày 24 tháng Chạp năm Đinh Tỵ, vua Trần Thái Tông cùng Thái tử Trần Hoảng ngự lâu thuyền ngược sông, bất ngờ đánh vào quân Mông Cổ đang chủ quan. Giặc thua to, bỏ Thăng Long tháo chạy về Vân Nam; trên đường rút, chúng bị chủ trại Quy Hóa là Hà Bổng tập kích dữ dội.',
  },
  m2p1: {
    title: 'Bãi Đà Mạc: chặn giặc cho triều đình rút',
    date: 'Tháng 2 – 3/1285',
    text: 'Sau trận Thăng Long (17 – 18/2), vua tôi nhà Trần rút theo sông Hồng. Trần Bình Trọng chỉ huy 600 quân Thánh Dực chặn quân Nguyên ở bãi Đà Mạc, kiềm chân mấy nghìn quân địch qua sáu đợt tấn công rồi bị bắt và hy sinh.',
  },
  m2p2: {
    title: 'Hàm Tử – Chương Dương',
    date: 'Tháng 5 – 6/1285',
    text: 'Quân Trần tổng phản công: Trần Nhật Duật đánh bại quân Nguyên ở Hàm Tử; Trần Quang Khải cùng Phạm Ngũ Lão và Trần Quốc Toản đánh tan quân Nguyên ở Chương Dương, đốt cháy hoặc chiếm phần lớn chiến thuyền địch, rồi giải phóng Thăng Long.',
  },
  m2p3: {
    title: 'Tây Kết và đường rút chạy của Thoát Hoan',
    date: '10 – 24/6/1285',
    text: 'Quân Nguyên rút chạy về phía Vạn Kiếp, bị chặn đánh ở sông Như Nguyệt, sông Sách và Vĩnh Bình; tương truyền quân Nguyên phải giấu Thoát Hoan trong ống đồng để chạy trốn. Ngày 24/6, quân Trần đánh tan đạo quân của Toa Đô ở Tây Kết, Toa Đô tử trận.',
  },
  m3p1: {
    title: 'Vân Đồn: tiêu diệt đoàn thuyền lương',
    date: 'Cuối 12/1287 – đầu 1/1288',
    text: 'Thủy quân Ô Mã Nhi đi trước, đoàn thuyền lương của Trương Văn Hổ theo sau thì bị Trần Khánh Dư tập kích ở Vân Đồn và nhanh chóng bị tiêu diệt. Văn Hổ đổ thóc xuống biển rồi bỏ chạy; các đoàn lương khác gặp bão hoặc đi lạc. Quân Nguyên mất nguồn lương: đây là bước ngoặt của cuộc chiến.',
  },
  m3p2: {
    title: 'Bạch Đằng: trận địa cọc ngầm',
    date: 'Sáng 9/4/1288',
    text: 'Thoát Hoan rút quân vì thiếu lương; thủy quân Ô Mã Nhi bị chặn đánh liên tục rồi phải vào sông Bạch Đằng. Quân Trần bố trí cọc ngầm, cho bộ binh mai phục hai bờ và thủy quân ẩn trong các nhánh sông; thuyền Nguyên đuổi đánh đội thuyền giả thua, va phải cọc, nước triều rút làm nhiều thuyền hư hại thêm.',
  },
  m3p3: {
    title: 'Bắt Ô Mã Nhi, diệt thủy quân Nguyên',
    date: 'Chiều 9/4/1288',
    text: 'Quân Trần từ các nhánh sông và hai bờ đổ ra đánh; đến chiều toàn bộ cánh quân thủy của Nguyên bị tiêu diệt, Đỗ Hành bắt được Ô Mã Nhi. Bộ binh của Thoát Hoan rút theo đường Lạng Sơn, bị phục kích ở Nội Bàng; đến 19/4 mới thoát khỏi biên giới về Tư Minh.',
  },
};

/**
 * 13 chặng của trang học sinh (Hành trình Đông A – bảng `hk_saga_stages`, chặng đã công bố của ba phần), chép lại cho trang chủ công khai
 * (06/12/2026, người dùng: "Chín màn chiến dịch" và "Ba lần kháng chiến" "cập nhật theo trang học sinh"); trang chủ không gọi API nên giữ bản chép ở đây.
 * Migration mới đổi tên / ngày / tóm tắt chặng thì sửa cả danh sách này. `no` là số thứ tự trong phần, như nhãn "1. Bình Lệ Nguyên" trên bản đồ của học sinh.
 */
export type SagaStageKind = 'battle' | 'strategy' | 'council' | 'prepare';
export const STAGE_KIND_LABEL: Record<SagaStageKind, string> = { battle: 'Trận đánh', strategy: 'Kế sách', council: 'Hội nghị', prepare: 'Chuẩn bị' };
export const SAGA_STAGES: ReadonlyArray<{ code: string; part: 1 | 2 | 3; no: number; title: string; place: string; date: string; kind: SagaStageKind; summary: string }> = [
  { code: 'binh-le-nguyen', part: 1, no: 1, title: 'Bình Lệ Nguyên', place: 'Bình Lệ Nguyên', date: '17/1/1258', kind: 'battle', summary: 'Trận đánh mở đầu: vua Trần Thái Tông đích thân chỉ huy, thế trận bất lợi nên chủ động lui quân để giữ lực lượng.' },
  { code: 'vuon-khong-nha-trong', part: 1, no: 2, title: 'Vườn không nhà trống', place: 'Thăng Long – sông Thiên Mạc', date: '18 – 28/1/1258', kind: 'strategy', summary: 'Triều đình rời Thăng Long, nhân dân cất giấu lương thực. Quân Mông Cổ chiếm kinh thành trống và lâm vào cảnh thiếu lương.' },
  { code: 'dong-bo-dau', part: 1, no: 3, title: 'Đông Bộ Đầu', place: 'Bến Đông Bộ Đầu (Thăng Long)', date: '29/1/1258', kind: 'battle', summary: 'Ngày 29/1/1258, quân Trần từ Thiên Mạc ngược sông đánh úp quân Mông Cổ ở Đông Bộ Đầu, giải phóng Thăng Long.' },
  { code: 'binh-than', part: 2, no: 1, title: 'Hội nghị Bình Than', place: 'Bến Bình Than', date: 'Cuối năm 1282', kind: 'council', summary: 'Chuẩn bị trước khi giặc sang: vua Trần Nhân Tông họp vương hầu, tướng lĩnh bàn kế đánh, kế phòng và chia quân giữ nơi hiểm yếu.' },
  { code: 'dien-hong', part: 2, no: 2, title: 'Hội nghị Diên Hồng', place: 'Điện Diên Hồng (Thăng Long)', date: 'Đầu năm 1285', kind: 'council', summary: 'Thượng hoàng Trần Thánh Tông hỏi các bô lão nên hòa hay nên đánh; muôn người cùng hô “Đánh!”. Hịch tướng sĩ khích lệ quân sĩ.' },
  { code: 'rut-lui-1285', part: 2, no: 3, title: 'Rút lui chiến lược', place: 'Thăng Long → Thiên Trường', date: 'Tháng 2/1285', kind: 'strategy', summary: 'Trước thế giặc mạnh, quân Trần rời Thăng Long, làm “vườn không nhà trống”. Trần Bình Trọng chặn giặc ở bãi Đà Mạc để triều đình rút lui an toàn.' },
  { code: 'ham-tu', part: 2, no: 4, title: 'Hàm Tử', place: 'Cửa Hàm Tử', date: 'Tháng 5/1285', kind: 'battle', summary: 'Mở đầu cuộc tổng phản công: Trần Nhật Duật đánh thắng ở Hàm Tử; trong quân có tướng Triệu Trung và những người Tống cũ.' },
  { code: 'chuong-duong', part: 2, no: 5, title: 'Chương Dương', place: 'Bến Chương Dương', date: 'Tháng 6/1285', kind: 'battle', summary: 'Trần Quang Khải cùng Phạm Ngũ Lão, Trần Quốc Toản đánh tan thủy quân Nguyên ở bến Chương Dương rồi giải phóng Thăng Long.' },
  { code: 'tay-ket', part: 2, no: 6, title: 'Tây Kết', place: 'Tây Kết', date: '24/6/1285', kind: 'battle', summary: 'Đạo quân Toa Đô bị cô lập và bị đánh tan ở Tây Kết; Thoát Hoan rút chạy về nước. Cuộc kháng chiến lần thứ hai thắng lợi.' },
  { code: 'chuan-bi-1287', part: 3, no: 1, title: 'Thế giặc năm nay dễ phá', place: 'Thăng Long', date: 'Năm 1287', kind: 'prepare', summary: 'Chuẩn bị trước khi giặc sang lần thứ ba: quân Nguyên chia ba đường, có thủy quân lớn và đoàn thuyền lương; Trần Quốc Tuấn tin chắc thắng.' },
  { code: 'van-don', part: 3, no: 2, title: 'Vân Đồn', place: 'Vân Đồn – Cửa Lục', date: 'Cuối 12/1287 – đầu 1/1288', kind: 'battle', summary: 'Trần Khánh Dư đón đánh đoàn thuyền lương của Trương Văn Hổ. Mất lương, quân Nguyên rơi vào thế bị động.' },
  { code: 'van-kiep-1288', part: 3, no: 3, title: 'Giặc cạn lương ở Vạn Kiếp', place: 'Thăng Long – Vạn Kiếp', date: 'Tháng 2 – 3/1288', kind: 'strategy', summary: 'Không có lương, Thoát Hoan bỏ Thăng Long về Vạn Kiếp, bị tập kích liên tục rồi quyết định rút quân theo hai đường thủy, bộ.' },
  { code: 'bach-dang', part: 3, no: 4, title: 'Bạch Đằng', place: 'Cửa sông Bạch Đằng', date: '9/4/1288', kind: 'battle', summary: 'Trận quyết chiến: quân Trần đóng cọc ở cửa sông, nhử thủy quân Ô Mã Nhi vào trận địa lúc nước lên và phản công khi nước rút.' },
];

/** Tọa độ chuẩn (0..1) của từng chặng và chỗ đứng nhân vật chibi trên ba bản đồ minh họa (HALL_ART.map1..3): lộ trình của học sinh và bản đồ ở trang chủ dùng chung */
export const STAGE_SPOT: Record<string, { x: number; y: number; chibi: [number, number] }> = {
  // Phần 1 · 1258
  'binh-le-nguyen': { x: 0.60, y: 0.24, chibi: [0.75, 0.24] },
  'vuon-khong-nha-trong': { x: 0.31, y: 0.62, chibi: [0.16, 0.60] },
  'dong-bo-dau': { x: 0.85, y: 0.77, chibi: [0.70, 0.86] },
  // Phần 2 · 1285
  'binh-than': { x: 0.59, y: 0.14, chibi: [0.85, 0.13] },
  'dien-hong': { x: 0.14, y: 0.24, chibi: [0.34, 0.21] },
  'rut-lui-1285': { x: 0.15, y: 0.56, chibi: [0.17, 0.72] },
  'ham-tu': { x: 0.64, y: 0.46, chibi: [0.46, 0.57] },
  'chuong-duong': { x: 0.84, y: 0.30, chibi: [0.69, 0.28] },
  'tay-ket': { x: 0.77, y: 0.68, chibi: [0.18, 0.71] },
  // Phần 3 · 1287–1288
  'chuan-bi-1287': { x: 0.15, y: 0.47, chibi: [0.27, 0.33] },
  'van-don': { x: 0.86, y: 0.38, chibi: [0.74, 0.29] },
  'van-kiep-1288': { x: 0.42, y: 0.37, chibi: [0.28, 0.71] },
  'bach-dang': { x: 0.77, y: 0.72, chibi: [0.28, 0.71] },
};

export const PHASE_BY_ID: Record<string, PhaseDef> = Object.fromEntries(PHASES.map((p) => [p.id, p]));

export const CAMPAIGNS: Array<{ id: 1 | 2 | 3; name: string; years: string; desc: string; place: PlaceId; joinHeroes?: string[] }> = [
  { id: 1, name: 'Kháng chiến lần thứ nhất', years: '1258', desc: 'Từ Bình Lệ Nguyên đến Đông Bộ Đầu', place: 'dong_bo_dau' },
  { id: 2, name: 'Kháng chiến lần thứ hai', years: '1285', desc: 'Phá gọng kìm 50 vạn quân', place: 'chuong_duong', joinHeroes: ['tran_nhan_tong', 'tran_quang_khai', 'tran_binh_trong', 'tran_nhat_duat'] },
  { id: 3, name: 'Kháng chiến lần thứ ba', years: '1287 – 1288', desc: 'Vân Đồn và Bạch Đằng', place: 'bach_dang' },
];

export const CAMPAIGN_ROUTES: Record<1 | 2 | 3, Array<{ path: string; enemy?: boolean }>> = {
  1: [{ path: 'M40 60 C80 100 110 130 132 150 C150 168 165 190 176 204', enemy: true }],
  2: [
    { path: 'M296 58 C292 90 288 110 282 128 C280 150 279 170 278 192 C250 198 214 202 186 206', enemy: true },
    { path: 'M246 492 C230 460 200 430 178 404 C200 380 226 350 244 324', enemy: true },
  ],
  3: [
    { path: 'M296 58 C292 90 288 110 282 128 C280 150 279 170 278 192', enemy: true },
    { path: 'M436 170 C420 182 404 192 392 200 C370 214 352 226 336 236', enemy: true },
  ],
};
