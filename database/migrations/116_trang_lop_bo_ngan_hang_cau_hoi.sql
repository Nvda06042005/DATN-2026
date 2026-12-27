-- 116 (27/12/2026, người dùng: "Hình ảnh 1 cần làm lại đi nè" – trang lớp của giáo viên – và "thư viện tài liệu á thì xóa cái ngân hàng câu hỏi đi"):
-- giáo viên không còn mục "Ngân hàng câu hỏi" (soạn câu hỏi trong trình biên tập đề của Thư viện học liệu). Trang lớp làm lại: thẻ mã tham gia có nút
-- "Sao chép mã", "Cập nhật mã"; học sinh theo việc học 30 ngày qua (tiến độ Hành trình, điểm quiz tổng) với nút lọc "Chưa học", "Dưới 5 điểm"; nút
-- "Xem Thống kê lớp".
-- Migration này chỉ đổi chữ ở mục Hướng dẫn của giáo viên (hk_faq): sửa ba câu nói về các trang đã đổi; ẩn câu "Giao bài tập" (không xóa) vì trang lớp
-- không còn mục Bài tập từ 16/11/2026. Câu quản trị đã tự sửa (updated_by có giá trị) giữ nguyên. Không xóa dòng nào; câu hỏi và bộ đề giáo viên đã soạn
-- giữ nguyên trong cơ sở dữ liệu. Chạy lại không đổi gì thêm.

UPDATE public.hk_faq AS f
SET question = v.new_question,
    answer = v.new_answer,
    updated_at = now()
FROM (VALUES
  ('Soạn câu hỏi và bộ đề ở đâu?',
   'Soạn câu hỏi và bộ đề ở đâu?',
   'Mục "Thư viện học liệu" → "Tạo đề": soạn câu hỏi ngay trong trình biên tập đề rồi bấm "Lưu bản nháp" hoặc "Xuất bản vào Thư viện". Đề đã có thì mở lại bằng "Chỉnh sửa". Muốn kiểm tra lớp, bấm "Tổ chức thi" để mở phòng thi đấu trực tiếp rồi đưa mã PIN cho học sinh. Câu hỏi và bộ đề đã soạn trước đây vẫn được giữ.'),
  ('Tạo lớp và mời học sinh vào lớp thế nào?',
   'Mời học sinh vào lớp thế nào?',
   'Quản trị trường tạo lớp và phân công giáo viên. Mục "Lớp học" → "Xem lớp": bấm "Sao chép mã" để lấy mã tham gia lớp, rồi gửi cho học sinh ở mục "Tin nhắn" (chọn "Gửi kèm mã tham gia lớp"). Học sinh mở mục "Khóa học", chọn lớp và nhập mã. Lớp đã đủ học sinh thì tắt "Cho học sinh tự tham gia bằng mã". Sang học kỳ mới hoặc đổi giáo viên, bấm "Cập nhật mã" để có mã theo quy ước mới.'),
  ('Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?',
   'Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?',
   'Mục "Thống kê lớp": chọn tất cả lớp hoặc một lớp và khoảng ngày để xem số em học hôm nay, học 7 ngày qua, tiến độ Hành trình, điểm quiz tổng và mục "Cần chú ý" (bấm "Xem tên" để biết em nào). Trang lớp ("Lớp học" → "Xem lớp") có bảng học sinh 30 ngày qua với nút lọc "Chưa học", "Dưới 5 điểm" và nút "Xem Thống kê lớp". Bấm tên một em để xem hồ sơ, nút "Gửi nhận xét" để gửi thư cho em; nút "Xuất PDF" tải báo cáo.')
) AS v(old_question, new_question, new_answer)
WHERE f.audience = 'teacher'
  AND f.question = v.old_question
  AND f.updated_by IS NULL
  AND (f.question, f.answer) IS DISTINCT FROM (v.new_question, v.new_answer);

-- Trang lớp không còn mục "Bài tập" (bỏ ngày 16/11/2026 theo yêu cầu): ẩn câu hướng dẫn giao bài, không xóa.
UPDATE public.hk_faq
SET is_published = false,
    updated_at = now()
WHERE audience = 'teacher'
  AND question = 'Giao bài tập và chấm điểm như thế nào?'
  AND is_published
  AND updated_by IS NULL;
