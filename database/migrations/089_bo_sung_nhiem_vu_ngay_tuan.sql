-- Bổ sung thêm 6 mẫu nhiệm vụ hằng ngày và 6 mẫu nhiệm vụ hằng tuần (29/11/2026)
-- nâng tổng kho mẫu nhiệm vụ lên 20 (10 ngày + 10 tuần) để học sinh nhận 6 nhiệm vụ ngày & 5 nhiệm vụ tuần
-- và tích lũy thêm vàng / kinh nghiệm mua trang bị tại Cửa hàng Đông A.
-- Dữ liệu mẫu hệ thống (school_id IS NULL, chia sẻ qua RLS như 039_school_workspaces.sql), idempotent, không đổi dữ liệu cũ.

INSERT INTO public.hk_quest_templates (school_id, code, period, title, metric, target, reward_xp, reward_gold, sort_order) VALUES
    (NULL, 'ngay-5-cau-dung', 'daily', 'Khởi động: Trả lời đúng 5 câu hỏi', 'correct_answers', 5, 15, 10, 5),
    (NULL, 'ngay-20-cau-dung', 'daily', 'Tinh thông: Trả lời đúng 20 câu hỏi', 'correct_answers', 20, 45, 25, 6),
    (NULL, 'ngay-1-bai-hoc', 'daily', 'Thám sử: Hoàn thành 1 bài học lịch sử', 'lessons_completed', 1, 25, 15, 7),
    (NULL, 'ngay-1-tran-danh', 'daily', 'Xuất trận: Thắng 1 trận đánh lịch sử', 'battles_completed', 1, 40, 25, 8),
    (NULL, 'ngay-200-diem', 'daily', 'Tích lũy 200 điểm kinh nghiệm trong ngày', 'xp_earned', 200, 30, 20, 9),
    (NULL, 'ngay-2-chang', 'daily', 'Chinh phục 2 chặng trên bản đồ chiến dịch', 'nodes_completed', 2, 45, 25, 10),
    (NULL, 'tuan-30-cau', 'weekly', 'Ôn luyện vững vàng: Trả lời đúng 30 câu trong tuần', 'correct_answers', 30, 60, 30, 5),
    (NULL, 'tuan-100-cau', 'weekly', 'Bậc thầy sử học: Trả lời đúng 100 câu trong tuần', 'correct_answers', 100, 150, 70, 6),
    (NULL, 'tuan-3-tran', 'weekly', 'Danh tướng ra quân: Thắng 3 trận đánh trong tuần', 'battles_completed', 3, 110, 55, 7),
    (NULL, 'tuan-500-diem', 'weekly', 'Gặt hái 500 điểm kinh nghiệm trong tuần', 'xp_earned', 500, 90, 45, 8),
    (NULL, 'tuan-1000-diem', 'weekly', 'Bứt phá 1.000 điểm kinh nghiệm trong tuần', 'xp_earned', 1000, 140, 75, 9),
    (NULL, 'tuan-3-hoan-hao', 'weekly', 'Đạt 100% ở 3 lượt luyện tập trong tuần', 'perfect_quizzes', 3, 120, 60, 10)
ON CONFLICT (code) WHERE school_id IS NULL DO NOTHING;
