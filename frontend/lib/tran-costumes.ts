/**
 * Trang phục thời Trần (14/12/2026). Người dùng: "chỗ trang phục bạn học hỏi ở chỗ trang web này (luocsuviet.online)
 * … chỉ học trang phục thời nhà Trần". Tên bộ, ba chi tiết và màu chủ đạo học theo mục trang phục thời Trần của
 * Lược sử Việt; ảnh là tranh của dự án (tô lại từ ảnh áo cũ, vẽ thêm hộ tâm, giáp ngực, đai), không lấy ảnh của trang đó.
 * Tên, giá, cấp, lời giới thiệu nằm ở hk_shop_items (migration 110_trang_phuc_thoi_tran.sql); ở đây là phần để học
 * (ba chi tiết, dựng theo đâu) và ô hình vị tướng mặc bộ đó trong trận (assets/battle/tuong-trang-phuc.webp).
 */

export interface TranCostume {
  /** Ai mặc: dân, lính, tướng hay triều đình */
  who: 'Dân' | 'Lính' | 'Tướng' | 'Triều đình';
  /** Ba chi tiết để nhận ra bộ trang phục */
  details: readonly [string, string, string];
  /** Dựng lại theo đâu */
  basis: string;
  /** Ô trong tấm tuong-trang-phuc.webp: vị tướng cưỡi ngựa mặc bộ này (ô 0 là hình gốc) */
  cell: number;
}

export const TRAN_COSTUMES: Readonly<Record<string, TranCostume>> = {
  'ao-dan-binh': { who: 'Dân', details: ['Khăn xanh người có chức', 'Áo đen xẻ bốn vạt', 'Quần là trắng'], basis: 'Dân nam thời Trần', cell: 1 },
  'ao-dan-nu': { who: 'Dân', details: ['Cổ áo tròn, lót trắng', 'Bốn vạt áo', 'Váy quây đen'], basis: 'Phụ nữ thường dân thời Trần', cell: 2 },
  'ao-giao-linh': { who: 'Dân', details: ['Cổ giao lĩnh bản lớn', 'Hai vạt áo tứ thân', 'Trâm bạc'], basis: 'Phụ nữ khá giả thời Lý – Trần', cell: 3 },
  'giap-da': { who: 'Lính', details: ['Mũ Tứ Phương Bình Đính', 'Khiên gỗ', 'Giáo tre đầu sắt'], basis: 'Lính thời Lý – Trần', cell: 4 },
  'giap-sat': { who: 'Lính', details: ['Mũ đầu hổ', 'Giáp vảy và hộ tâm', 'Xà cạp vải'], basis: 'Theo tấm ngói thời Trần ở Bảo tàng Lịch sử', cell: 5 },
  'chien-bao-do': { who: 'Tướng', details: ['Mũ trụ lông đỏ', 'Giáp ngực đồng', 'Cờ đỏ viền vàng'], basis: 'Theo tranh Đông Hồ', cell: 6 },
  'chien-bao-vang': { who: 'Tướng', details: ['Khăn bọc búi tóc', 'Hộ tâm kính vân mây', 'Gươm chuôi đồng'], basis: 'Theo tượng đài Trần Hưng Đạo ở Bạch Đằng', cell: 7 },
  'quan-phuc-bao-tia': { who: 'Triều đình', details: ['Mũ Đinh Tự', 'Tay áo thụng', 'Hia đen'], basis: 'Theo sách Ngàn năm áo mũ', cell: 8 },
  'thuong-trieu-vua': { who: 'Triều đình', details: ['Mũ Quyển Vân', 'Áo bào trắng', 'Đai Kim Long'], basis: 'Thường triều của vua Trần', cell: 9 },
};

export const tranCostume = (code?: string | null): TranCostume | undefined => (code ? TRAN_COSTUMES[code] : undefined);

/** Ô hình vị tướng trong trận theo trang phục đang chọn; không có thì dùng hình gốc */
export const heroCell = (code?: string | null): number => tranCostume(code)?.cell ?? 0;
