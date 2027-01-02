/**
 * Trang phục thời Trần (14/12/2026). Người dùng: "chỗ trang phục bạn học hỏi ở chỗ trang web này (luocsuviet.online)
 * … chỉ học trang phục thời nhà Trần". Tên bộ và màu chủ đạo học theo mục trang phục thời Trần của Lược sử Việt; ảnh là tranh
 * của dự án (tô lại từ ảnh áo cũ, vẽ thêm hộ tâm, giáp ngực, đai), không lấy ảnh của trang đó.
 * Tên, giá, cấp, lời giới thiệu nằm ở hk_shop_items (migration 110_trang_phuc_thoi_tran.sql); ở đây là ai mặc bộ đó và ô hình vị tướng
 * mặc bộ đó trong trận (assets/battle/tuong-trang-phuc.webp).
 * 02/01/2027 (người dùng: "kiếm toàn bộ note như này xóa đi ở 13 chặng"): bỏ ô ghi chú ba chi tiết đánh số và lời giới thiệu của bộ đang xem
 * ở bảng Chuẩn bị vào trận, nên không còn giữ ba chi tiết và nguồn dựng ở đây.
 */

export interface TranCostume {
  /** Ai mặc: dân, lính, tướng hay triều đình */
  who: 'Dân' | 'Lính' | 'Tướng' | 'Triều đình';
  /** Ô trong tấm tuong-trang-phuc.webp: vị tướng cưỡi ngựa mặc bộ này (ô 0 là hình gốc) */
  cell: number;
}

export const TRAN_COSTUMES: Readonly<Record<string, TranCostume>> = {
  'ao-dan-binh': { who: 'Dân', cell: 1 },
  'ao-dan-nu': { who: 'Dân', cell: 2 },
  'ao-giao-linh': { who: 'Dân', cell: 3 },
  'giap-da': { who: 'Lính', cell: 4 },
  'giap-sat': { who: 'Lính', cell: 5 },
  'chien-bao-do': { who: 'Tướng', cell: 6 },
  'chien-bao-vang': { who: 'Tướng', cell: 7 },
  'quan-phuc-bao-tia': { who: 'Triều đình', cell: 8 },
  'thuong-trieu-vua': { who: 'Triều đình', cell: 9 },
};

export const tranCostume = (code?: string | null): TranCostume | undefined => (code ? TRAN_COSTUMES[code] : undefined);

/** Ô hình vị tướng trong trận theo trang phục đang chọn; không có thì dùng hình gốc */
export const heroCell = (code?: string | null): number => tranCostume(code)?.cell ?? 0;
