-- 102 (06/12/2026, người dùng: "đổi lại thành ma nha theo đúng sách Toàn thư chép"): lời Trần Bình Trọng theo Đại Việt sử ký toàn thư
-- là "Ta thà làm ma nước Nam chứ không thèm làm vương đất Bắc". Đổi chữ "quỷ" thành "ma" trong nội dung mẫu của hệ thống đã nạp ở
-- 016 (kho lịch sử), 019 (ngân hàng câu hỏi) và 029 (thẻ tướng, hội thoại bản đồ hành quân). Nội dung chặng (066, 093…) đã ghi "ma" từ trước.
--  - Chỉ sửa dòng mẫu của hệ thống (school_id trống / scope 'system'); bản riêng do trường, giáo viên tự soạn giữ nguyên. Không xóa dòng nào.
--  - Lịch sử phiên bản câu hỏi (hk_question_versions) là lịch sử nên giữ nguyên.

UPDATE public.hist_figures
   SET famous_quote = replace(famous_quote, 'quỷ nước Nam', 'ma nước Nam')
 WHERE school_id IS NULL AND famous_quote LIKE '%quỷ nước Nam%';

UPDATE public.hk_questions
   SET prompt = replace(prompt, 'quỷ nước Nam', 'ma nước Nam'),
       search_text = replace(search_text, 'quy nuoc nam', 'ma nuoc nam')
 WHERE scope = 'system' AND prompt LIKE '%quỷ nước Nam%';

UPDATE public.hk_card_moves m
   SET name = replace(m.name, 'quỷ nước Nam', 'ma nước Nam'),
       anecdote = replace(m.anecdote, 'quỷ nước Nam', 'ma nước Nam')
  FROM public.hk_cards c
 WHERE c.id = m.card_id AND c.school_id IS NULL
   AND (m.name LIKE '%quỷ nước Nam%' OR m.anecdote LIKE '%quỷ nước Nam%');

UPDATE public.hk_dialogs
   SET title = replace(title, 'quỷ nước Nam', 'ma nước Nam'),
       lines = replace(lines::text, 'quỷ nước Nam', 'ma nước Nam')::jsonb
 WHERE school_id IS NULL AND (title LIKE '%quỷ nước Nam%' OR lines::text LIKE '%quỷ nước Nam%');
