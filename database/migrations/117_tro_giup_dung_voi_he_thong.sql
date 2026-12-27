-- 117 (28/12/2026, người dùng: "xóa luôn cái ngân hàng câu hỏi đi nha giờ chỉ còn thư viện học liệu" – trang Tạo phòng thi đấu – và
-- "trợ giúp này viết gì mà bên hệ thống có nha và thấy được không có không thấy được thì khỏi viết"):
-- phòng thi đấu trực tiếp chỉ lấy bộ đề trong Thư viện học liệu (bỏ cách chọn từng câu từ ngân hàng câu hỏi; chỉ đổi giao diện).
-- Migration này chỉ đổi chữ ở mục Hướng dẫn (hk_faq) cho khớp với các trang hiện có:
--   * câu chung "Tôi quên mật khẩu thì làm thế nào?": đúng tên nút, mã dùng được 5 phút; giáo viên không đặt lại được mật khẩu
--     cho học sinh – quản trị trường cấp lại mật khẩu tạm (tài khoản quản trị trường thì quản trị tổng cấp lại);
--   * câu chung "Vì sao hệ thống bắt tôi đổi mật khẩu…": quy tắc mật khẩu đang áp dụng (từ 6 ký tự, có chữ không dấu, số và ký tự
--     đặc biệt, không có khoảng trắng), không phải "tối thiểu 8 ký tự";
--   * giáo viên "Soạn câu hỏi và bộ đề ở đâu?": thêm cách tải file Word; bỏ câu "câu hỏi đã soạn vẫn được giữ" vì không còn trang nào xem được;
--   * giáo viên "Tổ chức thi đấu trực tiếp…": không còn mã QR (bỏ từ 16/11/2026), đúng tên nút, học sinh nhập mã ở ô "Thi cùng lớp" của mục Thách đấu;
--   * giáo viên "Gặp lỗi hệ thống thì báo ở đâu?": đúng tên thẻ "Gửi phản hồi" và "Yêu cầu của tôi";
--   * ẩn (không xóa) câu "Thiết kế hành trình học cho lớp như thế nào?" vì mục Hành trình học đã ẩn khỏi menu giáo viên từ 07/11/2026.
-- Câu quản trị đã tự sửa (updated_by có giá trị) giữ nguyên. Không xóa dòng nào. Chạy lại không đổi gì thêm.

UPDATE public.hk_faq AS f
SET answer = v.new_answer,
    updated_at = now()
FROM (VALUES
  ('all', 'Tôi quên mật khẩu thì làm thế nào?',
   'Ở màn hình đăng nhập, bấm "Quên mật khẩu?", nhập tên đăng nhập, email hoặc mã học sinh rồi bấm "Gửi mã xác thực". Hệ thống gửi mã 6 chữ số (dùng được trong 5 phút) tới email trong hồ sơ; nhập mã, bấm "Xác nhận mã", đặt mật khẩu mới rồi bấm "Lưu mật khẩu". Nếu email trong hồ sơ sai hoặc không nhận được thư, hãy nhờ quản trị viên trường cấp lại mật khẩu tạm (tài khoản quản trị trường thì nhờ quản trị viên tổng).'),
  ('all', 'Vì sao hệ thống bắt tôi đổi mật khẩu khi đăng nhập lần đầu?',
   'Mật khẩu tạm do nhà trường cấp chỉ để đăng nhập lần đầu. Bạn cần đặt mật khẩu riêng (từ 6 ký tự, có chữ không dấu, số và ký tự đặc biệt như @, #, !, không có khoảng trắng) rồi mới dùng được các mục khác.'),
  ('teacher', 'Soạn câu hỏi và bộ đề ở đâu?',
   'Mục "Thư viện học liệu" → "Tạo đề": tải file Word (.docx) lên hoặc soạn câu hỏi ngay trong trình biên tập đề, rồi bấm "Lưu bản nháp" hoặc "Xuất bản vào Thư viện". Đề đã có trong Thư viện thì mở lại bằng "Chỉnh sửa". Muốn kiểm tra lớp, bấm "Tổ chức thi" ở bộ đề để mở phòng thi đấu trực tiếp rồi đưa mã PIN cho học sinh.'),
  ('teacher', 'Tổ chức thi đấu trực tiếp trên lớp ra sao?',
   'Mục "Thi đấu trực tiếp" → "Tạo phòng thi": chọn lớp và một bộ đề trong Thư viện học liệu rồi bấm "Tạo phòng" (nút "Tổ chức thi" của bộ đề trong Thư viện học liệu cũng mở trang này). Hệ thống tự sinh mã PIN 6 số: chiếu mã lên lớp, học sinh vào mục "Thách đấu" và nhập mã ở ô "Thi cùng lớp". Bấm "Bắt đầu trận", điều khiển từng câu và xem bảng xếp hạng tức thời. Kết thúc trận, bấm "Xem báo cáo trận" để xuất báo cáo PDF hoặc Excel.'),
  ('teacher', 'Gặp lỗi hệ thống thì báo ở đâu?',
   'Mục "Trợ giúp" → "Gửi phản hồi": chọn loại yêu cầu, ghi tiêu đề và mô tả chi tiết (có thể đính kèm ảnh chụp màn hình), rồi bấm "Gửi yêu cầu". Quản trị viên tổng trả lời; bạn xem trạng thái xử lý và trả lời thêm ở "Yêu cầu của tôi".')
) AS v(audience, question, new_answer)
WHERE f.audience = v.audience
  AND f.question = v.question
  AND f.updated_by IS NULL
  AND f.answer IS DISTINCT FROM v.new_answer;

-- Mục "Hành trình học" đã ẩn khỏi menu giáo viên (07/11/2026): ẩn câu hướng dẫn của mục này, không xóa.
UPDATE public.hk_faq
SET is_published = false,
    updated_at = now()
WHERE audience = 'teacher'
  AND question = 'Thiết kế hành trình học cho lớp như thế nào?'
  AND is_published
  AND updated_by IS NULL;
