-- 108 (12/12/2026): mục Hướng dẫn của học sinh theo vòng chặng 4 bước.
-- Người dùng gửi ảnh video tương tác và bài quiz của Moodle: "xếp diễn biến cho nó vô chung video luôn đi nha và xóa mục số 3 đi giờ còn cụ thể là 1,2,3,4".
--   Bước 1 · Nghe kể chuyện: câu hỏi hiện ngay trong video / trang đọc; chọn sai thì video tua lại câu có đáp án để em nghe lại rồi chọn lại;
--            cuối video là Xếp diễn biến, rồi bảng điểm và hỏi "Kết thúc?".
--   Bước 2 · Học thẻ kiến thức rồi làm quiz tổng: trang tổng quan (các lượt đã làm, điểm cao nhất), bảng câu, xem lại trước khi nộp.
--   Bước 3 · Vào trận đánh. Bước 4 · Xem kết quả.
-- Chỉ sửa chữ của hai câu hỏi mà quản trị chưa sửa tay (updated_by IS NULL); không đổi cấu trúc, không xóa dòng.

UPDATE public.hk_faq f SET answer = v.answer, updated_at = now() FROM (VALUES
    ('Bắt đầu học từ đâu?',
     'Mở "Khóa học", vào lớp của em rồi chọn chặng đang mở trên bản đồ. Mỗi chặng có 4 bước: 1. Nghe kể chuyện (trong video có câu hỏi, cuối video xếp diễn biến), 2. Học thẻ kiến thức và làm quiz tổng, 3. Vào trận đánh, 4. Xem kết quả. Chọn sai câu hỏi trong video thì video tua lại đoạn có đáp án để em nghe lại rồi chọn lại. Xong chặng này thì chặng sau mở ra.'),
    ('Bài quiz tổng làm thế nào?',
     'Học xong thẻ kiến thức, em làm bài quiz tổng trong 15 phút. Đồng hồ chỉ chạy khi em bấm "Bắt đầu". Em làm câu nào trước cũng được, xem bảng câu đã làm rồi bấm "Nộp bài và kết thúc"; câu bỏ trống tính là sai. Em dùng được 3 gợi ý câu cá ở bước 1. Đúng từ 6 câu là qua bước 2.')
) AS v(question, answer)
WHERE f.audience = 'student' AND f.question = v.question AND f.updated_by IS NULL;
