-- 14/12/2026 (người dùng: "xóa luôn dữ liệu cũ hội đồng quân sư đi"): xóa hẳn các lượt chơi cũ của "Hội đồng quân sự" trong hk_saga_sessions.
-- Người dùng cho phép xóa; không lấy lại được. Từ 09/12/2026 bước trả lời câu hỏi là bài quiz tổng (phiên practice v3), không còn chỗ nào tạo các phiên dưới đây:
--   1. phiên practice kiểu cũ: v1 (bước "Hội đồng quân sự" trả lời câu hỏi của chặng, 16/11 – 29/11/2026, cả trang "Binh thư Sát Thát" cũ)
--      và v2 (Hội đồng 10 giây mỗi câu, 30/11 – 08/12/2026);
--   2. phiên trận đánh kiểu "trận hội đồng" (state.mode = 'council') của trang "Binh thư Sát Thát" cũ – ba chặng đó đã bỏ trận từ migration 090.
-- Nhật ký thao tác của các phiên này (hk_saga_actions) xóa theo (ON DELETE CASCADE).
-- Giữ nguyên: câu hỏi của chặng (hk_saga_items, nay là câu hỏi của quiz tổng và Thách đấu); câu trả lời đã ghi (hk_saga_answers – lịch sử học
-- và thống kê đúng / sai, chỉ bỏ liên kết tới phiên đã xóa: session_id thành NULL theo khóa ngoại); tiến độ (hk_saga_progress: đã qua bước,
-- phần trăm cao nhất, sao, hoàn thành), điểm kinh nghiệm, vàng, tim, túi gợi ý câu cá; lượt quiz tổng (v3), Thách đấu, Xếp diễn biến,
-- trận đánh chiến thuật / Bạch Đằng. Chạy lại không đổi gì thêm.
DELETE FROM public.hk_saga_sessions
WHERE (kind = 'practice' AND (state->>'v') IS DISTINCT FROM '3')
   OR (kind = 'battle' AND state->>'mode' = 'council');
