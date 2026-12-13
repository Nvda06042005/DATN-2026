-- 109 (13/12/2026): vòng chặng theo 17 ý người dùng gửi ngày 12/12/2026.
--   1. Xếp diễn biến chỉ hỏi sự kiện có trong lời kể của chặng (người dùng: "sao thấy nội dung học lại chưa có đề cập 1 số sự kiện như ảnh 3 vậy"):
--      7 chặng có sự kiện thuộc chặng sau (vd. "Quân Trần chặt cầu Phù Lỗ" ở chặng Bình Lệ Nguyên) được thay bằng sự kiện câu chuyện của chặng đó kể;
--      chặng "Thế giặc năm nay dễ phá" còn 5 sự kiện. Lượt xếp đang dở của 7 chặng này được đóng lại (bắt đầu lượt mới theo sự kiện mới).
--   2. Câu hỏi trong video có mục tiêu bài học (`objective`), trò Xếp diễn biến có mục tiêu (`timeline_objective`): trang kết quả gộp thành "bản đồ đánh giá".
--   3. Bỏ chú thích địa danh hiện nay còn sót trong lời kể (người dùng: "Kiếm chỗ nào tương tự xóa địa điểm hiện nay đi"): "(vùng Vân Nam ngày nay)",
--      "(sông Cầu)", "vùng Hưng Yên", tên các bãi cọc khảo cổ hôm nay. Giọng đọc của 5 trang này đọc lại bằng scripts/build-story-voice.py.
--   4. Mục Hướng dẫn của học sinh: câu hỏi trong video hỏi lại mỗi lần xem, xếp diễn biến sai 3 lần thì học lại, quiz tổng mọi câu trên một trang, tối đa 3 lượt;
--      bước 2 không còn ô thẻ nên hết tim thì xem lại video (mỗi câu hỏi trả lời đúng được 1 tim).
-- Chỉ đổi nội dung chặng do migration nạp và câu Hướng dẫn quản trị chưa tự sửa; không xóa dòng dữ liệu của học sinh.

-- 1. sự kiện Xếp diễn biến
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{timeline}', '[{"id": "e1", "text": "Lý Chiêu Hoàng nhường ngôi cho Trần Cảnh, nhà Trần ra đời", "when": "Cuối năm 1225"}, {"id": "e2", "text": "Mông Kha lên làm Đại Hãn Mông Cổ", "when": "1251"}, {"id": "e3", "text": "Sứ Mông Cổ sang dụ hàng, vua Trần bắt giam sứ giả", "when": "1257"}, {"id": "e4", "text": "Chờ mãi không thấy sứ giả về, giặc xua quân theo sông Thao tràn sang", "when": null}, {"id": "e5", "text": "Trận Bình Lệ Nguyên", "when": "17/1/1258"}, {"id": "e6", "text": "Lê Tần can vua, vua quyết định lui quân để giữ lực lượng", "when": "Sau trận Bình Lệ Nguyên"}]'::jsonb), updated_at = now()
  WHERE code = 'binh-le-nguyen' AND jsonb_typeof(content->'timeline') = 'array';
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{timeline}', '[{"id": "e1", "text": "Quân Trần phá cầu Phù Lỗ, lập phòng tuyến ở bờ nam", "when": "18/1/1258"}, {"id": "e2", "text": "Giặc bắn tên dò chỗ nông rồi lội sông đuổi theo", "when": null}, {"id": "e3", "text": "Phú Lương hầu ở lại chặn giặc và hy sinh", "when": null}, {"id": "e4", "text": "Quân Mông Cổ vào Thăng Long, kho lẫm trống trơn", "when": null}, {"id": "e5", "text": "Giặc tìm thấy sứ giả của mình bị trói trong ngục", "when": null}, {"id": "e6", "text": "Giặc đói giữa kinh thành trống, Tết đến gần, lính Mông Cổ nhớ nhà", "when": "Cuối tháng 1/1258"}]'::jsonb), updated_at = now()
  WHERE code = 'vuon-khong-nha-trong' AND jsonb_typeof(content->'timeline') = 'array';
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{timeline}', '[{"id": "e1", "text": "Trận Bình Lệ Nguyên", "when": "17/1/1258"}, {"id": "e2", "text": "Giặc đóng ở kinh thành trống vắng, thiếu lương, mỏi mệt và chủ quan", "when": "Sau 18/1/1258"}, {"id": "e3", "text": "Vua Trần và Thái tử ngự lâu thuyền ngược sông Hồng", "when": "Đêm 29/1/1258"}, {"id": "e4", "text": "Thủy quân đánh úp quân Mông Cổ ở Đông Bộ Đầu", "when": "29/1/1258"}, {"id": "e5", "text": "Giặc rút chạy, bị chủ trại Hà Bổng đánh ở Quy Hóa", "when": "Sau 29/1/1258"}, {"id": "e6", "text": "Vua định công ban thưởng, Lê Tần được đặt tên Lê Phụ Trần", "when": "Tết Mậu Ngọ (1258)"}]'::jsonb), updated_at = now()
  WHERE code = 'dong-bo-dau' AND jsonb_typeof(content->'timeline') = 'array';
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{timeline}', '[{"id": "e1", "text": "Hội nghị Bình Than", "when": "Tháng 10/1282"}, {"id": "e2", "text": "Trần Quốc Tuấn được trao chức Quốc công Tiết chế", "when": "Sau hội nghị Bình Than"}, {"id": "e3", "text": "Hốt Tất Liệt phong Thoát Hoan làm Trấn Nam vương", "when": "1284"}, {"id": "e4", "text": "Hội nghị Diên Hồng", "when": "Đầu năm 1285"}, {"id": "e5", "text": "Triều đình ra lệnh: giặc đến thì liều chết mà đánh, không được đầu hàng", "when": "Sau hội nghị Diên Hồng"}, {"id": "e6", "text": "Đại quân Thoát Hoan bắt đầu tràn qua biên giới", "when": "Cuối tháng 1/1285"}]'::jsonb), updated_at = now()
  WHERE code = 'dien-hong' AND jsonb_typeof(content->'timeline') = 'array';
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{timeline}', '[{"id": "e1", "text": "Trần Nhật Duật chặn cánh quân Nguyên từ Vân Nam ở Thu Vật", "when": "Đầu năm 1285"}, {"id": "e2", "text": "Trần Ích Tắc đem cả nhà ra hàng giặc", "when": "15/3/1285"}, {"id": "e3", "text": "Từ Thanh Hóa, quân Trần bắt đầu phản công ra bắc", "when": null}, {"id": "e4", "text": "Trận Hàm Tử", "when": "Tháng 5/1285"}, {"id": "e5", "text": "Hưng Đạo vương bàn đem toàn quân ra bắc, nhắm tới bến Chương Dương", "when": "Sau trận Hàm Tử"}]'::jsonb), updated_at = now()
  WHERE code = 'ham-tu' AND jsonb_typeof(content->'timeline') = 'array';
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{timeline}', '[{"id": "e1", "text": "Trận Hàm Tử", "when": "Tháng 5/1285"}, {"id": "e2", "text": "Quân Trần đánh úp bến thuyền Chương Dương", "when": "Tháng 6/1285"}, {"id": "e3", "text": "Quân Trần vây đánh thành Thăng Long", "when": null}, {"id": "e4", "text": "Thua ở bờ bắc sông Hồng, Thoát Hoan bỏ chạy", "when": "10/6/1285"}, {"id": "e5", "text": "Quân Đại Việt giải phóng kinh thành Thăng Long", "when": "Sau 10/6/1285"}, {"id": "e6", "text": "Trần Quang Khải làm thơ “Phò giá về kinh”", "when": "Khi phò giá về kinh (7/1285)"}]'::jsonb), updated_at = now()
  WHERE code = 'chuong-duong' AND jsonb_typeof(content->'timeline') = 'array';
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{timeline}', '[{"id": "e1", "text": "Thoát Hoan cùng tàn quân thua chạy về nước", "when": "1285"}, {"id": "e2", "text": "Hốt Tất Liệt đình việc đánh Nhật Bản, dồn sức đánh Đại Việt", "when": "1286"}, {"id": "e3", "text": "Nhà Nguyên bắt dân vùng biên mộ quân, chở lương bằng đường biển", "when": "1287"}, {"id": "e4", "text": "Hưng Đạo vương sai các tướng giữ nơi hiểm yếu", "when": "Tháng 10 năm Đinh Hợi (1287)"}, {"id": "e5", "text": "Thủy quân Ô Mã Nhi theo đường biển tiến vào Đại Việt", "when": "Tháng 12/1287"}]'::jsonb), updated_at = now()
  WHERE code = 'chuan-bi-1287' AND jsonb_typeof(content->'timeline') = 'array';
UPDATE public.hk_saga_sessions SET status = 'abandoned', finished_at = now(), updated_at = now()
  WHERE kind = 'timeline' AND status = 'active'
    AND stage_id IN (SELECT id FROM public.hk_saga_stages WHERE code IN ('binh-le-nguyen', 'vuon-khong-nha-trong', 'dong-bo-dau', 'dien-hong', 'ham-tu', 'chuong-duong', 'chuan-bi-1287'));

-- 2. mục tiêu của câu hỏi trong video và của trò Xếp diễn biến
UPDATE public.hk_saga_stages s SET content = jsonb_set(s.content, '{checks}', (
    SELECT jsonb_agg(CASE WHEN m.obj IS NULL THEN x.c ELSE x.c || jsonb_build_object('objective', m.obj) END ORDER BY x.ord)
    FROM jsonb_array_elements(s.content->'checks') WITH ORDINALITY AS x(c, ord)
    LEFT JOIN (VALUES
      ('binh-le-nguyen', 'v1', 'o1'),
      ('binh-le-nguyen', 'v2', 'o1'),
      ('binh-le-nguyen', 'v3', 'o1'),
      ('binh-le-nguyen', 'v4', 'o2'),
      ('vuon-khong-nha-trong', 'v1', 'o1'),
      ('vuon-khong-nha-trong', 'v2', 'o1'),
      ('vuon-khong-nha-trong', 'v3', 'o2'),
      ('vuon-khong-nha-trong', 'v4', 'o1'),
      ('dong-bo-dau', 'v1', 'o1'),
      ('dong-bo-dau', 'v2', 'o1'),
      ('dong-bo-dau', 'v3', 'o2'),
      ('binh-than', 'v1', 'o1'),
      ('binh-than', 'v2', 'o1'),
      ('binh-than', 'v3', 'o1'),
      ('binh-than', 'v4', 'o2'),
      ('dien-hong', 'v1', 'o2'),
      ('dien-hong', 'v2', 'o2'),
      ('dien-hong', 'v3', 'o1'),
      ('dien-hong', 'v4', 'o1'),
      ('rut-lui-1285', 'v1', 'o1'),
      ('rut-lui-1285', 'v2', 'o1'),
      ('rut-lui-1285', 'v3', 'o1'),
      ('rut-lui-1285', 'v4', 'o2'),
      ('ham-tu', 'v1', 'o1'),
      ('ham-tu', 'v2', 'o2'),
      ('ham-tu', 'v3', 'o1'),
      ('ham-tu', 'v4', 'o1'),
      ('chuong-duong', 'v1', 'o1'),
      ('chuong-duong', 'v2', 'o1'),
      ('chuong-duong', 'v3', 'o1'),
      ('chuong-duong', 'v4', 'o2'),
      ('tay-ket', 'v1', 'o1'),
      ('tay-ket', 'v2', 'o1'),
      ('tay-ket', 'v3', 'o2'),
      ('tay-ket', 'v4', 'o2'),
      ('chuan-bi-1287', 'v1', 'o1'),
      ('chuan-bi-1287', 'v2', 'o1'),
      ('chuan-bi-1287', 'v3', 'o2'),
      ('chuan-bi-1287', 'v4', 'o2'),
      ('van-don', 'v1', 'o1'),
      ('van-don', 'v2', 'o1'),
      ('van-don', 'v3', 'o1'),
      ('van-don', 'v4', 'o2'),
      ('van-kiep-1288', 'v1', 'o1'),
      ('van-kiep-1288', 'v2', 'o1'),
      ('van-kiep-1288', 'v3', 'o1'),
      ('van-kiep-1288', 'v4', 'o1'),
      ('bach-dang', 'v1', 'o1'),
      ('bach-dang', 'v2', 'o1'),
      ('bach-dang', 'v3', 'o2'),
      ('bach-dang', 'v4', 'o2')
    ) AS m(code, id, obj) ON m.code = s.code AND m.id = x.c->>'id'
  )), updated_at = now()
  WHERE jsonb_typeof(s.content->'checks') = 'array' AND jsonb_array_length(s.content->'checks') > 0;
UPDATE public.hk_saga_stages s SET content = s.content || jsonb_build_object('timeline_objective', v.obj), updated_at = now() FROM (VALUES
  ('binh-le-nguyen', 'o1'),
  ('vuon-khong-nha-trong', 'o1'),
  ('dong-bo-dau', 'o1'),
  ('binh-than', 'o1'),
  ('dien-hong', 'o1'),
  ('rut-lui-1285', 'o1'),
  ('ham-tu', 'o1'),
  ('chuong-duong', 'o1'),
  ('tay-ket', 'o1'),
  ('chuan-bi-1287', 'o1'),
  ('van-don', 'o1'),
  ('van-kiep-1288', 'o1'),
  ('bach-dang', 'o2')
) AS v(code, obj) WHERE s.code = v.code AND jsonb_typeof(s.content->'timeline') = 'array';

-- 3. lời kể: bỏ chú thích địa danh hiện nay
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{story,pages,4,text}', to_jsonb(replace(content #>> '{story,pages,4,text}', 'Sau khi chiếm nước Đại Lý (vùng Vân Nam ngày nay), tướng', 'Sau khi chiếm nước Đại Lý, tướng'))), updated_at = now()
  WHERE code = 'binh-le-nguyen' AND position('Sau khi chiếm nước Đại Lý (vùng Vân Nam ngày nay), tướng' in coalesce(content #>> '{story,pages,4,text}', '')) > 0;
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{story,pages,6,text}', to_jsonb(replace(content #>> '{story,pages,6,text}', 'chặn đánh giặc ở sông Như Nguyệt (sông Cầu).', 'chặn đánh giặc ở sông Như Nguyệt.'))), updated_at = now()
  WHERE code = 'chuong-duong' AND position('chặn đánh giặc ở sông Như Nguyệt (sông Cầu).' in coalesce(content #>> '{story,pages,6,text}', '')) > 0;
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{story,pages,1,text}', to_jsonb(replace(content #>> '{story,pages,1,text}', 'Hắn vẫn đóng quân trên sông Thiên Mạc – đoạn sông Hồng chảy qua vùng Hưng Yên – tìm cách liên lạc', 'Hắn vẫn đóng quân trên sông Thiên Mạc, một khúc của sông Hồng, tìm cách liên lạc'))), updated_at = now()
  WHERE code = 'tay-ket' AND position('Hắn vẫn đóng quân trên sông Thiên Mạc – đoạn sông Hồng chảy qua vùng Hưng Yên – tìm cách liên lạc' in coalesce(content #>> '{story,pages,1,text}', '')) > 0;
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{story,pages,3,text}', to_jsonb(replace(content #>> '{story,pages,3,text}', 'Đến sông Như Nguyệt (sông Cầu), quân Nguyên', 'Đến sông Như Nguyệt, quân Nguyên'))), updated_at = now()
  WHERE code = 'tay-ket' AND position('Đến sông Như Nguyệt (sông Cầu), quân Nguyên' in coalesce(content #>> '{story,pages,3,text}', '')) > 0;
UPDATE public.hk_saga_stages SET content = jsonb_set(content, '{story,pages,2,text}', to_jsonb(replace(content #>> '{story,pages,2,text}', 'Khảo cổ học ngày nay đã tìm thấy các bãi cọc Yên Giang, Đồng Vạn Muối, Đồng Má Ngựa; cọc không chặn', 'Các nhà khảo cổ học đã tìm thấy nhiều bãi cọc gỗ còn vùi dưới lòng đất ven sông; cọc không chặn'))), updated_at = now()
  WHERE code = 'bach-dang' AND position('Khảo cổ học ngày nay đã tìm thấy các bãi cọc Yên Giang, Đồng Vạn Muối, Đồng Má Ngựa; cọc không chặn' in coalesce(content #>> '{story,pages,2,text}', '')) > 0;

-- 4. mục Hướng dẫn của học sinh (chỉ câu quản trị chưa tự sửa)
UPDATE public.hk_faq f SET answer = v.answer, updated_at = now() FROM (VALUES
    ('Bắt đầu học từ đâu?',
     'Mở "Khóa học", vào lớp của em rồi chọn chặng đang mở trên bản đồ. Mỗi chặng có 4 bước: 1. Nghe kể chuyện (trong video có câu hỏi, cuối video xếp diễn biến, rồi nhận nhiệm vụ và câu gợi ý), 2. Làm quiz tổng, 3. Vào trận đánh, 4. Xem kết quả. Xem lại video thì câu hỏi vẫn hiện để em ôn. Chọn sai thì video tua lại đoạn có đáp án để em nghe lại rồi chọn lại. Xếp diễn biến sai đủ 3 lần thì em xem lại video, trả lời lại các câu hỏi rồi xếp lại. Xong chặng này thì chặng sau mở ra.'),
    ('Bài quiz tổng làm thế nào?',
     'Bước 2 là bài quiz tổng 15 phút, mọi câu nằm trên một trang. Đồng hồ chỉ chạy khi em bấm "Bắt đầu làm bài". Em chọn và đổi câu trả lời thoải mái, xem bảng câu đã làm rồi bấm "Nộp bài và kết thúc" thì máy mới chấm; câu bỏ trống tính là sai. Em được làm tối đa 3 lượt, lấy điểm cao nhất; làm hết 3 lượt mà muốn làm thêm thì xem lại video ở bước 1 và trả lời lại các câu hỏi. Đúng từ 6 câu là qua bước 2. Nộp xong em xem lại ngay các câu sai.'),
    ('Trả lời sai thì sao? Tim là gì?',
     'Em có 5 tim. Ở bài quiz tổng, mỗi câu sai mất 1 tim. Hết tim, em vẫn làm xong bài đang làm. Muốn làm bài mới, em xem lại video ở bước 1: mỗi câu hỏi trả lời đúng được 1 tim. Hoặc chờ 4 giờ được 1 tim, hoặc mua "Hồi đầy tim" trong "Cửa hàng".')
) AS v(question, answer)
WHERE f.audience = 'student' AND f.question = v.question AND f.updated_by IS NULL;
