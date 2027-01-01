-- 118 (01/01/2027): bốn bước cho cả 13 chặng – người dùng (kèm ảnh "Bốn bước của chặng" của chặng Bình Lệ Nguyên):
-- "Toàn bộ bốn bước theo ảnh này áp dụng hết cho toàn bộ 13 chặng nha chứ không phải riêng lẻ 1 cái không nè".
--
-- Năm chặng Vườn không nhà trống, Hội nghị Bình Than, Hội nghị Diên Hồng, Thế giặc năm nay dễ phá (chuẩn bị 1287) và Giặc cạn lương ở Vạn Kiếp
-- chưa có `content.battle` (ba chặng không có khóa, hai chặng là null) nên bước 3 · Vào trận đánh hiện "không bắt buộc", qua quiz tổng là xong chặng
-- và thắng trận trên tranh không được ghi sao. Cả năm chặng đều đã có trận trên tranh (game 2D của bước 3, frontend/lib/topdown-chapters.ts):
-- Phù Lỗ – Thăng Long (chương 2), Bình Than – Diên Hồng (chương 4), Vân Đồn (chương 9), Vạn Kiếp ban đêm và Nội Bàng (chương 10, 11).
-- Thêm `battle` kiểu `topdown` (tên trận, các chương tính cho chặng) để bước 3 bắt buộc như 8 chặng còn lại: qua quiz tổng rồi thắng trận mới
-- hoàn thành chặng, số sao ghi ở bước 3 và trang kết quả. Trận kiểu `topdown` không có bản chơi theo lượt kiểu cũ (máy chủ trả 409).
--
-- Chỉ thêm khi chặng chưa có trận (không ghi đè nội dung đã sửa), không xóa dòng, không đổi tiến độ của học sinh: em đã hoàn thành các chặng này
-- vẫn giữ trạng thái hoàn thành và phần thưởng, bước 3 hiện "làm tiếp" để đánh lấy sao.
UPDATE public.hk_saga_stages s SET content = jsonb_set(s.content, '{battle}', v.battle::jsonb), updated_at = now()
FROM (VALUES
  ('vuon-khong-nha-trong', '{"mode": "topdown", "title": "Phù Lỗ – Thăng Long", "chapters": [2]}'),
  ('binh-than', '{"mode": "topdown", "title": "Bình Than – Diên Hồng", "chapters": [4]}'),
  ('dien-hong', '{"mode": "topdown", "title": "Bình Than – Diên Hồng", "chapters": [4]}'),
  ('chuan-bi-1287', '{"mode": "topdown", "title": "Vân Đồn", "chapters": [9]}'),
  ('van-kiep-1288', '{"mode": "topdown", "title": "Vạn Kiếp – Nội Bàng", "chapters": [10, 11]}')
) AS v(code, battle)
WHERE s.code = v.code AND (s.content->'battle' IS NULL OR jsonb_typeof(s.content->'battle') = 'null');
