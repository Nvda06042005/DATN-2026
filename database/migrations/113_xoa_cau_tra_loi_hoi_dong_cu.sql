-- 14/12/2026 (người dùng: "xóa lun câu trả lời đi" – trả lời câu hỏi có xóa luôn câu trả lời học sinh đã ghi trong Hội đồng quân sự cũ không):
-- xóa câu trả lời đã ghi trong các lượt chơi cũ của Hội đồng quân sự (hk_saga_answers). Người dùng cho phép xóa; không lấy lại được.
-- Migration 112 đã xóa các lượt đó (phiên practice v1 / v2, trận hội đồng) nên khóa ngoại đặt session_id của các câu này thành NULL.
-- Máy chủ luôn ghi câu trả lời kèm phiên (quiz tổng, Thách đấu, ôn tập), nên câu mode 'practice' không còn phiên chính là câu của các lượt đã xóa.
-- Giữ nguyên câu trả lời của quiz tổng (v3), Thách đấu ('duel'), ôn tập ('review'); câu hỏi, tiến độ, điểm kinh nghiệm, vàng, sao.
-- Thống kê của giáo viên / quản trị trường (số câu trả lời, đúng / sai, lượt hoạt động theo ngày) không còn tính các câu này. Chạy lại không đổi gì thêm.
DELETE FROM public.hk_saga_answers WHERE mode = 'practice' AND session_id IS NULL;
