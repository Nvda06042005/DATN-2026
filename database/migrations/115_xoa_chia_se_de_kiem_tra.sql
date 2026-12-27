-- 115 (27/12/2026, người dùng: "xóa luôn dữ liệu cũ và xóa luôn chia sẻ đề kiểm tra đi" – trả lời câu hỏi có xóa hẳn các yêu cầu chia sẻ
-- và đề kiểm tra giữa kỳ / cuối kỳ cũ không): xóa hẳn dữ liệu của việc chia sẻ nội dung vào kho trường và đề kiểm tra. Giao diện và máy chủ
-- của hai việc này đã bỏ ở migration 114 (trang "Duyệt nội dung"). Người dùng cho phép xóa; không lấy lại được.
--   1. Đề kiểm tra: bài thi đã tổ chức (hk_assignments gắn với hk_exams) cùng bài nộp (hk_submissions, xóa theo khóa ngoại), lượt làm bài
--      (hk_attempts) và câu trả lời của lượt đó (xóa theo khóa ngoại); thông báo loại 'exam' và thông báo nhắc / chấm điểm của bài thi đó;
--      rồi bỏ bảng hk_exams.
--   2. Chia sẻ: bỏ phần đính kèm của thư cũ (cột hk_messages.entity, entity_id) và liên kết tới yêu cầu duyệt (share_id); rồi bỏ bảng hk_shares.
-- Giữ nguyên: tin nhắn (tiêu đề, nội dung, người nhận, đã đọc, mã lớp), nội dung đã có trong kho trường, bộ đề của giáo viên, bài tập thường.
-- Chạy trong migration nên trigger lưu dữ liệu đã xóa (052) không ghi gì: trigger chỉ lưu thao tác xóa qua giao diện. Chạy lại không đổi gì thêm.

DO $$
BEGIN
    IF to_regclass('public.hk_exams') IS NOT NULL THEN
        DELETE FROM public.app_notifications
        WHERE jsonb_typeof(ref) = 'object'
          AND ref->>'assignment_id' IN (SELECT assignment_id::text FROM public.hk_exams WHERE assignment_id IS NOT NULL);
        DELETE FROM public.hk_attempts
        WHERE assignment_id IN (SELECT assignment_id FROM public.hk_exams WHERE assignment_id IS NOT NULL);
        DELETE FROM public.hk_assignments
        WHERE id IN (SELECT assignment_id FROM public.hk_exams WHERE assignment_id IS NOT NULL);
    END IF;
END $$;

DELETE FROM public.app_notifications WHERE kind = 'exam';

DROP TABLE IF EXISTS public.hk_exams;

ALTER TABLE public.hk_messages
    DROP COLUMN IF EXISTS share_id,
    DROP COLUMN IF EXISTS entity,
    DROP COLUMN IF EXISTS entity_id;

COMMENT ON TABLE public.hk_messages IS 'Thư giáo viên gửi người cùng trường (quản trị trường, giáo viên, học sinh), có thể kèm mã tham gia lớp';

DROP TABLE IF EXISTS public.hk_shares;
