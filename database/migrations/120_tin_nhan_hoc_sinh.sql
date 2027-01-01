-- 01/01/2027 (người dùng: "là tin nhắn bên trang học sinh làm giống giáo viên đi"): mục "Tin nhắn" của học sinh thành hộp thư như của giáo viên –
-- "Hộp thư đến" và "Đã gửi", "Soạn tin nhắn" gửi thầy cô trong trường (nhóm "Thầy cô của em" / "Tất cả thầy cô", tối đa 10 thầy cô mỗi tin nhắn,
-- 20 tin nhắn mỗi ngày, không gửi bạn học, không gửi kèm mã lớp), "Trả lời" ngay trong tin nhắn; giáo viên cũng có nút "Trả lời" ở hộp thư đến.
-- Việc gửi dùng bảng có sẵn hk_messages / hk_message_recipients (theo trường, RLS của migration 070 giữ nguyên) nên không đổi cấu trúc.
-- Migration này chỉ thêm hai câu Hướng dẫn (hk_faq) nói đúng chữ trên trang: học sinh "Nhắn tin cho thầy cô thế nào?" (nhóm "Lớp học", ngay sau
-- "Vào lớp của thầy cô thế nào?") và giáo viên "Đọc và trả lời tin nhắn của học sinh ở đâu?" (nhóm "Lớp học", sau "Mời học sinh vào lớp thế nào?").
-- Không xóa, không sửa dòng nào; chạy lại không thêm câu trùng.
INSERT INTO public.hk_faq (audience, category, question, answer, position)
SELECT 'student', 'Lớp học', 'Nhắn tin cho thầy cô thế nào?',
       'Mở "Tin nhắn", bấm "Soạn tin nhắn" rồi bấm "Chọn thầy cô": nhóm "Thầy cô của em" là thầy cô đang dạy lớp của em, "Tất cả thầy cô" là mọi thầy cô trong trường. Em viết tiêu đề, lời nhắn rồi bấm "Gửi". Mỗi tin nhắn gửi tối đa 10 thầy cô, mỗi ngày em gửi tối đa 20 tin nhắn. Tin nhắn em đã gửi nằm ở "Đã gửi", có ghi thầy cô đã đọc chưa. Mở tin nhắn của thầy cô rồi bấm "Trả lời" để viết lại cho thầy cô.',
       6
WHERE NOT EXISTS (
  SELECT 1 FROM public.hk_faq WHERE audience = 'student' AND question = 'Nhắn tin cho thầy cô thế nào?'
);

INSERT INTO public.hk_faq (audience, category, question, answer, position)
SELECT 'teacher', 'Lớp học', 'Đọc và trả lời tin nhắn của học sinh ở đâu?',
       'Mục "Tin nhắn" → "Hộp thư đến": tin nhắn học sinh gửi có tên, mã và lớp của em. Mở tin nhắn rồi bấm "Trả lời" để viết lại cho em; thư trả lời nằm ở "Đã gửi", có ghi em đã đọc chưa. Học sinh chỉ nhắn được cho thầy cô trong trường, không nhắn cho bạn học.',
       1
WHERE NOT EXISTS (
  SELECT 1 FROM public.hk_faq WHERE audience = 'teacher' AND question = 'Đọc và trả lời tin nhắn của học sinh ở đâu?'
);
