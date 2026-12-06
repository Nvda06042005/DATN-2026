-- 07/12/2026: thanh đầu trang học sinh đổi tên mục ngày 06/12/2026 ("Khóa học của tôi" → "Khóa học", "Hỏi Tiểu Tướng" → "Trợ lý học tập")
-- và người dùng chốt gọi trợ lý là "Trợ lý học tập" ở trang Câu hỏi thường gặp, Điều khoản sử dụng ("Sửa").
-- Mục Hướng dẫn của học sinh (hk_faq) gọi theo tên mới. Chỉ đổi chữ của câu mẫu hệ thống; câu quản trị đã tự sửa
-- (updated_by có giá trị) giữ nguyên, không xóa dòng nào.

UPDATE public.hk_faq
SET answer = replace(answer, 'Mở "Khóa học của tôi"', 'Mở "Khóa học"'),
    updated_at = now()
WHERE audience = 'student'
  AND updated_by IS NULL
  AND answer LIKE '%Mở "Khóa học của tôi"%';

-- Trợ lý bên trong mục vẫn tên Tiểu Tướng nên câu trả lời ghi cả hai; xưng "em" như các câu hướng dẫn khác (migration 101)
UPDATE public.hk_faq
SET category = 'Trợ lý học tập',
    question = 'Trợ lý học tập có an toàn và chính xác không?',
    answer = replace(replace(replace(answer,
        'Tiểu Tướng chỉ trả lời', 'Trợ lý học tập (Tiểu Tướng) chỉ trả lời'),
        'Mỗi ngày bạn có', 'Mỗi ngày em có'),
        'Nếu thấy câu trả lời chưa đúng, hãy bấm', 'Nếu thấy câu trả lời chưa đúng, em hãy bấm'),
    updated_at = now()
WHERE audience = 'student'
  AND updated_by IS NULL
  AND question = 'Hỏi Tiểu Tướng có an toàn và chính xác không?';
