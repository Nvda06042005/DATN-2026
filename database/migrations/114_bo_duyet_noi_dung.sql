-- 114 (27/12/2026, người dùng: "bỏ hết đi giáo viên tự tổ chức rồi đưa mã pin luôn đi" – trả lời câu hỏi bỏ trang "Duyệt nội dung" theo hướng nào):
-- bỏ trang "Duyệt nội dung" của quản trị trường. Giáo viên không còn gửi câu hỏi / bộ đề / hành trình vào kho trường, không còn đính kèm
-- nội dung trong Tin nhắn, không còn gửi đề kiểm tra giữa kỳ / cuối kỳ cho quản trị trường duyệt. Giáo viên tự mở phòng thi đấu trực tiếp
-- và đưa mã PIN; học sinh nhập mã ở ô "Thi cùng lớp" trong mục "Thách đấu".
-- Migration này chỉ đổi chữ: mục Hướng dẫn (hk_faq) và ghi chú của bảng quyền (hk_permission_features). Câu quản trị đã tự sửa
-- (updated_by có giá trị) giữ nguyên. Không xóa dòng nào: yêu cầu chia sẻ cũ (hk_shares), đề kiểm tra cũ (hk_exams), thư cũ có đính kèm
-- và nội dung đã có trong kho trường giữ nguyên trong cơ sở dữ liệu. Chạy lại không đổi gì thêm.

-- Quản trị trường: câu "Duyệt nội dung của giáo viên gửi lên?" nói về trang đã bỏ, nên ẩn đi (không xóa).
UPDATE public.hk_faq
SET is_published = false,
    updated_at = now()
WHERE audience = 'school_admin'
  AND question = 'Duyệt nội dung của giáo viên gửi lên?'
  AND is_published
  AND updated_by IS NULL;

-- Học sinh: "Bài kiểm tra của lớp" đã bỏ khỏi mục Thách đấu; câu này chỉ cách vào phòng thi của thầy cô bằng mã PIN.
UPDATE public.hk_faq
SET question = 'Thầy cô cho thi trên lớp thì vào đâu?',
    answer = 'Thầy cô mở phòng thi và cho em mã PIN 6 số. Em mở "Thách đấu", nhập mã ở ô "Thi cùng lớp" rồi bấm "Vào".',
    updated_at = now()
WHERE audience = 'student'
  AND question = 'Bài kiểm tra của lớp ở đâu?'
  AND updated_by IS NULL;

-- Bảng quyền: quản trị trường không còn duyệt nội dung vào kho trường.
UPDATE public.hk_permission_features
SET note = 'Giáo viên: của mình; QTV trường: kho trường; QTV tổng: kho hệ thống'
WHERE key = 'question_bank'
  AND note = 'Giáo viên: của mình; QTV trường: duyệt kho trường; QTV tổng: kho hệ thống';
