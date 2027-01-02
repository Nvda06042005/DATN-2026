-- 117 – migration LẶP LẠI: Hướng dẫn (hk_faq) và dữ liệu tham chiếu của hệ thống.
--
-- 01/01/2027, người dùng: "KIỂM TRA để migration 117 thui nha không thêm nữa nếu có thêm thì xóa", hỏi lại thì trả lời
-- "toàn bộ này không thêm gì hết mà vô 117 á": không tạo thêm file migration. 118 (bốn bước cho cả 13 chặng), 119 (thang trợ giúp,
-- bỏ Khiên) và 120 (Hướng dẫn tin nhắn của học sinh) gộp vào file này, thay đổi cơ sở dữ liệu sau đó cũng ghi vào đây.
-- Runner (backend/src/database/migrator.ts: REPEATABLE, ABSORBED) coi 117 là migration lặp lại như repeatable migration của Flyway:
-- checksum của file khác lịch sử thì chạy lại CẢ FILE trong giao dịch của runner rồi ghi checksum mới; dòng lịch sử 118–120 ở cơ sở
-- dữ liệu đã chạy chúng được xóa trong cùng giao dịch. Vì vậy:
--   * mọi lệnh ở đây phải chạy lại được nhiều lần mà không đổi gì thêm (UPDATE có điều kiện IS DISTINCT FROM, INSERT ... WHERE NOT
--     EXISTS hoặc ON CONFLICT DO NOTHING, ADD COLUMN IF NOT EXISTS, CREATE ... IF NOT EXISTS, CREATE OR REPLACE ...);
--   * file ghi TRẠNG THÁI CUỐI mong muốn: đổi chữ thì sửa ngay trong lệnh sẵn có, không thêm lệnh sửa chồng lên;
--   * thêm phần mới ở cuối file, ghi ngày và lời yêu cầu của người dùng như các phần dưới.

-- ============================================================ Phần 1 (28/12/2026, bản đầu của 117)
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
-- 02/01/2027 (phần 9): hai câu của giáo viên sửa chữ ngay tại đây – "Soạn câu hỏi…" nói đúng các thẻ của trình soạn đề và nút ba chấm,
-- "Tổ chức thi đấu…" nói đúng các nút điều khiển trận và nút xuất báo cáo.

UPDATE public.hk_faq AS f
SET answer = v.new_answer,
    updated_at = now()
FROM (VALUES
  ('all', 'Tôi quên mật khẩu thì làm thế nào?',
   'Ở màn hình đăng nhập, bấm "Quên mật khẩu?", nhập tên đăng nhập, email hoặc mã học sinh rồi bấm "Gửi mã xác thực". Hệ thống gửi mã 6 chữ số (dùng được trong 5 phút) tới email trong hồ sơ; nhập mã, bấm "Xác nhận mã", đặt mật khẩu mới rồi bấm "Lưu mật khẩu". Nếu email trong hồ sơ sai hoặc không nhận được thư, hãy nhờ quản trị viên trường cấp lại mật khẩu tạm (tài khoản quản trị trường thì nhờ quản trị viên tổng).'),
  ('all', 'Vì sao hệ thống bắt tôi đổi mật khẩu khi đăng nhập lần đầu?',
   'Mật khẩu tạm do nhà trường cấp chỉ để đăng nhập lần đầu. Bạn cần đặt mật khẩu riêng (từ 6 ký tự, có chữ không dấu, số và ký tự đặc biệt như @, #, !, không có khoảng trắng) rồi mới dùng được các mục khác.'),
  ('teacher', 'Soạn câu hỏi và bộ đề ở đâu?',
   'Mục "Thư viện học liệu" → "Tạo đề". Ở thẻ "Tải lên & Số hóa Word/PDF", đưa file Word, PDF, Excel, CSV hoặc .txt vào để hệ thống đọc câu hỏi và đáp án, hoặc soạn từng câu ở thẻ "Biên tập Đề"; thẻ "Làm thử & Chấm điểm" để làm thử đề. Xong bấm "Lưu bản nháp" hoặc "Xuất bản vào Thư viện". Đề đã có trong Thư viện: bấm "Biên tập" (hoặc "Chỉnh sửa") để sửa; nút ba chấm có thêm "Trộn mã đề 101–104 & Xuất Word", "Nhân bản đề thi", "Xuất bản đề thi" / "Chuyển về Bản nháp" và "Xóa khỏi Thư viện". Muốn kiểm tra lớp, bấm "Tổ chức thi" ở bộ đề để mở phòng thi đấu trực tiếp rồi đưa mã PIN cho học sinh.'),
  ('teacher', 'Tổ chức thi đấu trực tiếp trên lớp ra sao?',
   'Mục "Thi đấu trực tiếp" → "Tạo phòng thi": chọn lớp và một bộ đề trong Thư viện học liệu rồi bấm "Tạo phòng" (nút "Tổ chức thi" của bộ đề trong Thư viện học liệu cũng mở trang này). Hệ thống tự sinh mã PIN 6 số: chiếu mã lên lớp, học sinh vào mục "Thách đấu" và nhập mã ở ô "Thi cùng lớp". Khi đã có học sinh vào phòng, bấm "Bắt đầu trận"; sau mỗi câu bấm "Câu tiếp theo" và xem bảng xếp hạng tức thời, câu cuối bấm "Xem bục vinh quang". Cần thì loại một người khỏi phòng bằng nút cạnh tên (người bị loại không vào lại được). Kết thúc trận, bấm "Xem báo cáo trận" rồi "Xuất Excel" hoặc "Xuất PDF". Phòng đã tạo nằm trong danh sách của mục này với nút "Mở phòng" hoặc "Báo cáo".'),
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

-- ============================================================ Phần 2 (gộp từ 118, 01/01/2027)
-- (Từ 118) (01/01/2027): bốn bước cho cả 13 chặng – người dùng (kèm ảnh "Bốn bước của chặng" của chặng Bình Lệ Nguyên):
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

-- ============================================================ Phần 3 (gộp từ 119, 01/01/2027)
-- (Từ 119) (01/01/2027, người dùng chỉ vào thẻ "Khiên Cơ Hội Thứ Hai" của Cửa hàng: "không phải thì xóa đi" và "hỗ trợ học tập hiện tại đang có
-- 4 cái thì ít, tham khảo nhiều nguồn để nâng cấp hỗ trợ học tập này đi"):
-- Khiên Cơ Hội Thứ Hai bị bỏ – bài quiz tổng chấm khi nộp (12/12/2026) nên thanh Trợ giúp không bao giờ có Khiên, nhưng Cửa hàng vẫn bán và câu cá
-- ở bước 1 vẫn cho. Vật phẩm hỗ trợ học tập là hằng số trong mã (STUDY_BOOSTERS, lưu số lượng ở hk_players.appearance), không có bảng riêng;
-- ba vật phẩm mới (Ngọc Bội Loại Trừ, Nghe Lại Rồng Con, Mốc Neo Sử Liệu) cũng nằm trong mã. Migration này chỉ xử lý dữ liệu đang có:
--   1) mỗi Khiên còn trong Kho đồ (appearance.saga_boosters.qty['luot-thu-lai'], tối đa 5) được hoàn 40 vàng – đúng giá đã mua – qua sổ cái
--      hk_gold_ledger (lý do 'shop', khóa 'refund:luot-thu-lai': chạy lại không hoàn lần hai), rồi khóa 'luot-thu-lai' được bỏ khỏi Kho đồ;
--   2) Khiên đã câu được ở bước 1 (appearance.saga_fish[chặng].casts / .bag, miễn phí, chỉ dùng trong chặng đó) đổi thành Ngọc Bội Loại Trừ
--      cùng số lượng – lượt câu cá đã đủ 3 gợi ý vẫn đủ 3, túi gợi ý không mất món nào;
--   3) mô tả của Gợi ý 50/50 theo cách mới: chỉ để lại 2 phương án (1 đúng, 1 sai) trong một lần dùng (trước đây gạch một nửa số phương án sai,
--      câu 4 phương án chỉ gạch 1 – trùng với Ngọc Bội Loại Trừ);
--   4) thêm câu Hướng dẫn của học sinh "Trợ giúp khi làm quiz tổng dùng thế nào?" mô tả thang trợ giúp đang có trên trang làm bài.
-- Không xóa dòng nào. Chạy lại không đổi gì thêm.

-- 1) hoàn vàng cho Khiên đã mua còn trong Kho đồ

WITH held AS (
  SELECT user_id,
         LEAST(5, floor((appearance #>> '{saga_boosters,qty,luot-thu-lai}')::numeric))::int AS n
  FROM public.hk_players
  WHERE (appearance #>> '{saga_boosters,qty,luot-thu-lai}') ~ '^[0-9]+(\.[0-9]+)?$'
), paid AS (
  INSERT INTO public.hk_gold_ledger (user_id, delta, reason, ref_key, created_at)
  SELECT user_id, 40 * n, 'shop', 'refund:luot-thu-lai', now()
  FROM held
  WHERE n > 0
  ON CONFLICT (user_id, reason, ref_key) DO NOTHING
  RETURNING user_id, delta
)
UPDATE public.hk_players AS p
SET gold = p.gold + paid.delta,
    updated_at = now()
FROM paid
WHERE p.user_id = paid.user_id;

UPDATE public.hk_players
SET appearance = jsonb_set(appearance, '{saga_boosters,qty}', (appearance #> '{saga_boosters,qty}') - 'luot-thu-lai'),
    updated_at = now()
WHERE jsonb_typeof(appearance #> '{saga_boosters,qty}') = 'object'
  AND (appearance #> '{saga_boosters,qty}') ? 'luot-thu-lai';

-- 2) Khiên trong túi câu cá của từng chặng đổi thành Ngọc Bội Loại Trừ
UPDATE public.hk_players AS p
SET appearance = jsonb_set(p.appearance, '{saga_fish}', f.fish),
    updated_at = now()
FROM (
  SELECT h.user_id,
         jsonb_object_agg(e.k, CASE
           WHEN jsonb_typeof(e.v) = 'object' AND e.v::text LIKE '%luot-thu-lai%' THEN
             e.v
             || CASE WHEN jsonb_typeof(e.v -> 'casts') = 'array' THEN jsonb_build_object('casts', (
                  SELECT COALESCE(jsonb_agg(CASE WHEN x.c = '"luot-thu-lai"'::jsonb THEN '"ngoc-boi-loai-tru"'::jsonb ELSE x.c END ORDER BY x.i), '[]'::jsonb)
                  FROM jsonb_array_elements(e.v -> 'casts') WITH ORDINALITY AS x(c, i))) ELSE '{}'::jsonb END
             || CASE WHEN jsonb_typeof(e.v -> 'bag') = 'object' AND (e.v -> 'bag') ? 'luot-thu-lai' THEN jsonb_build_object('bag',
                  ((e.v -> 'bag') - 'luot-thu-lai') || jsonb_build_object('ngoc-boi-loai-tru', e.v -> 'bag' -> 'luot-thu-lai')) ELSE '{}'::jsonb END
           ELSE e.v
         END) AS fish
  FROM public.hk_players AS h
  CROSS JOIN LATERAL jsonb_each(h.appearance -> 'saga_fish') AS e(k, v)
  WHERE jsonb_typeof(h.appearance -> 'saga_fish') = 'object'
    AND (h.appearance -> 'saga_fish')::text LIKE '%luot-thu-lai%'
  GROUP BY h.user_id
) AS f
WHERE p.user_id = f.user_id;

-- 3) Gợi ý 50/50: chỉ để lại 2 phương án
UPDATE public.hk_shop_items
SET description = 'Chỉ để lại 2 phương án (1 đúng, 1 sai) ở một câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm (tối đa 10 cái).'
WHERE code = 'goi-y-50-50'
  AND kind = 'hint'
  AND description IS DISTINCT FROM 'Chỉ để lại 2 phương án (1 đúng, 1 sai) ở một câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm (tối đa 10 cái).';

-- 4) câu Hướng dẫn của học sinh về thang trợ giúp (sau câu "Trả lời sai thì sao? Tim là gì?", cùng vị trí 3 – trang Hướng dẫn xếp theo vị trí rồi mã)
INSERT INTO public.hk_faq (audience, category, question, answer, position)
SELECT 'student', 'Bắt đầu', 'Trợ giúp khi làm quiz tổng dùng thế nào?',
       'Dưới đề mỗi câu có hàng "Trợ giúp". Em tự nghĩ trước, cần thì dùng từ nhẹ tới mạnh: "Cuộn Sử Gợi Mở" mở mục tiêu bài học và bối cảnh (không lộ đáp án) → "Nghe Lại Rồng Con" mở lại đúng đoạn kể chuyện có kiến thức của câu → "Ngọc Bội Loại Trừ" gạch 1 phương án sai, "Gợi ý 50/50" chỉ để lại 2 phương án → "Mốc Neo Sử Liệu" đặt sẵn 1 mốc đúng ở câu Xếp trình tự hoặc Ghép cặp. "Đồng Hồ Cát Ngưng Đọng" cộng 1 phút cho bài. Món trong túi gợi ý câu được ở bước 1 được dùng trước, không trừ Kho đồ; mua thêm ở "Cửa hàng" → "Hỗ trợ". Trợ giúp không làm giảm điểm của câu.',
       3
WHERE NOT EXISTS (
  SELECT 1 FROM public.hk_faq WHERE audience = 'student' AND question = 'Trợ giúp khi làm quiz tổng dùng thế nào?'
);

-- ============================================================ Phần 4 (gộp từ 120, 01/01/2027)
-- (Từ 120) 01/01/2027 (người dùng: "là tin nhắn bên trang học sinh làm giống giáo viên đi"): mục "Tin nhắn" của học sinh thành hộp thư như của giáo viên –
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

-- ============================================================ Phần 5 (01/01/2027): "Hủy" ở cửa sổ đổi mật khẩu tạm
-- Người dùng: "Toàn bộ khi có mật khẩu tạm rồi thì trước vô bắt tự đổi mật khẩu mới liền giờ không cần nữa nha người dùng có thể hủy. Ví dụ tạo có
-- quản trị trường rồi hệ thống cung cấp mật khẩu và tên đăng nhập rồi á thì vô trang đó của quản trị là bắt tự động đăng mật khẩu á giờ thêm trường
-- hợp là có hủy bấm hủy tất là bỏ qua á"; hỏi lại lần đăng nhập sau có hỏi nữa không thì trả lời "Không hỏi lại nữa".
-- Cửa sổ "Đặt mật khẩu mới" của tài khoản còn mật khẩu tạm (quản trị trường, giáo viên, học sinh) có nút "Hủy": bấm Hủy ghi thời điểm vào cột mới
-- app_users.password_prompt_skipped_at, tài khoản vào trang và dùng mọi chức năng với mật khẩu tạm, lần đăng nhập sau không hỏi lại (vẫn đổi được ở
-- mục "Đổi mật khẩu"). Đổi mật khẩu hoặc được cấp mật khẩu tạm mới thì cột về NULL (mật khẩu tạm mới thì hỏi lại một lần).
-- Cột được để trống: tài khoản sẵn có giữ NULL (chưa bấm Hủy), không đổi dòng nào. RLS của app_users giữ nguyên.
ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS password_prompt_skipped_at timestamptz;
COMMENT ON COLUMN public.app_users.password_prompt_skipped_at IS 'Bấm "Hủy" ở cửa sổ đổi mật khẩu tạm (01/01/2027): không hỏi lại ở lần đăng nhập sau; NULL khi chưa bấm, khi đã đổi mật khẩu hoặc được cấp mật khẩu tạm mới';

-- Câu Hướng dẫn chung "Vì sao hệ thống bắt tôi đổi mật khẩu…" (phần 1 sửa chữ) nói theo cách mới; câu quản trị đã tự sửa giữ nguyên.
-- 02/01/2027 (phần 9): cửa sổ tên là "Đổi mật khẩu" (không phải "Đặt mật khẩu mới"), chỉ tới câu mới "Đổi mật khẩu và bật xác thực hai lớp ở đâu?";
-- câu đã đổi tên ở lần chạy trước (như Supabase) cũng được sửa chữ.
UPDATE public.hk_faq
SET question = 'Có phải đổi mật khẩu tạm ngay khi đăng nhập lần đầu không?',
    answer = 'Đăng nhập bằng mật khẩu tạm do nhà trường cấp thì cửa sổ "Đổi mật khẩu" hiện ra. Nên đặt mật khẩu riêng (từ 6 ký tự, có chữ không dấu, số và ký tự đặc biệt như @, #, !, không có khoảng trắng) rồi bấm "Lưu mật khẩu". Muốn để sau thì bấm "Hủy": vào trang luôn, lần đăng nhập sau không hỏi lại; khi cần vẫn đổi được bằng nút "Đổi mật khẩu" (xem câu "Đổi mật khẩu và bật xác thực hai lớp ở đâu?").',
    updated_at = now()
WHERE audience = 'all'
  AND question IN ('Vì sao hệ thống bắt tôi đổi mật khẩu khi đăng nhập lần đầu?', 'Có phải đổi mật khẩu tạm ngay khi đăng nhập lần đầu không?')
  AND updated_by IS NULL
  AND (question, answer) IS DISTINCT FROM ('Có phải đổi mật khẩu tạm ngay khi đăng nhập lần đầu không?', 'Đăng nhập bằng mật khẩu tạm do nhà trường cấp thì cửa sổ "Đổi mật khẩu" hiện ra. Nên đặt mật khẩu riêng (từ 6 ký tự, có chữ không dấu, số và ký tự đặc biệt như @, #, !, không có khoảng trắng) rồi bấm "Lưu mật khẩu". Muốn để sau thì bấm "Hủy": vào trang luôn, lần đăng nhập sau không hỏi lại; khi cần vẫn đổi được bằng nút "Đổi mật khẩu" (xem câu "Đổi mật khẩu và bật xác thực hai lớp ở đâu?").');

-- ============================================================ Phần 6 (01/01/2027): giáo viên không còn soạn thông báo
-- Người dùng: "Trang giáo viên bỏ cách soạn thông báo đi và vĩnh viễn luôn nha". Trang giáo viên bỏ mục "Thông báo"; máy chủ chỉ cho quản trị trường và
-- quản trị tổng soạn thông báo (/api/platform/broadcasts) và bỏ thông báo của lớp do giáo viên gửi (/api/classroom/classes/:id/announcements).
-- Không xóa dữ liệu: thông báo giáo viên đã gửi vẫn ở hộp thông báo của người nhận (hk_broadcasts, app_notifications giữ nguyên), đợt đã hẹn giờ
-- trước đó vẫn gửi đúng giờ.
-- Ô "Gửi thông báo / Giáo viên" của ma trận phân quyền tắt và không bật lại được (baseline = false: mã nguồn không còn chức năng này cho giáo viên);
-- ẩn (không xóa) câu Hướng dẫn "Gửi thông báo tới lớp và đặt lịch gửi?" của giáo viên.
UPDATE public.hk_permissions
SET allowed = false, baseline = false, updated_at = now()
WHERE feature_key = 'announce'
  AND role = 'teacher'
  AND (allowed OR baseline);

UPDATE public.hk_permission_features
SET note = 'QTV trường: cả trường, theo khối hoặc theo lớp; QTV tổng: toàn hệ thống hoặc theo trường. Giáo viên không soạn thông báo (01/01/2027)'
WHERE key = 'announce'
  AND note IS DISTINCT FROM 'QTV trường: cả trường, theo khối hoặc theo lớp; QTV tổng: toàn hệ thống hoặc theo trường. Giáo viên không soạn thông báo (01/01/2027)';

UPDATE public.hk_faq
SET is_published = false,
    updated_at = now()
WHERE audience = 'teacher'
  AND question = 'Gửi thông báo tới lớp và đặt lịch gửi?'
  AND is_published;

-- ============================================================ Phần 7 (01/01/2027): trang Thông báo kiểu hộp thư, hẹn ngày giờ gửi
-- Người dùng: "Trang quản trị trường soạn thông báo làm ơn cho nó giống gửi mail đi và có hẹn được ngày giờ gửi". Mục "Thông báo" của quản trị trường
-- (và quản trị tổng) thành hộp thư: "Soạn thông báo" mở thư mới có dòng "Đến" (nút "Chọn người nhận"), "Tiêu đề", nội dung, nút "Gửi" và "Hẹn giờ gửi"
-- (sáng mai, chiều mai, sáng thứ Hai hoặc tự chọn ngày giờ); thư mục "Đã gửi" và "Đã hẹn giờ". Không đổi cấu trúc: hk_broadcasts đã có send_at, status.
-- Chỉ sửa chữ câu Hướng dẫn của quản trị trường cho khớp trang mới (câu quản trị đã tự sửa giữ nguyên).
UPDATE public.hk_faq
SET question = 'Gửi thông báo và hẹn ngày giờ gửi thế nào?',
    answer = 'Mục "Thông báo" → "Soạn thông báo". Ở dòng "Đến", bấm "Chọn người nhận" để chọn cả trường, theo khối hoặc theo lớp và vai trò nhận (học sinh, giáo viên) rồi bấm "Xong"; viết tiêu đề, nội dung rồi bấm "Gửi". Muốn gửi sau thì bấm "Hẹn giờ gửi", chọn sáng mai, chiều mai, sáng thứ Hai hoặc tự chọn ngày giờ trên lịch, rồi bấm "Đặt lịch gửi". Thư mục "Đã hẹn giờ" có các nút "Gửi ngay", "Đổi giờ gửi", "Sửa", "Hủy lịch gửi"; thư mục "Đã gửi" cho biết bao nhiêu người đã đọc, sửa được nội dung hoặc thu hồi.',
    updated_at = now()
WHERE audience = 'school_admin'
  AND question = 'Gửi thông báo cho cả trường, một khối hoặc một số lớp?'
  AND updated_by IS NULL;

-- ============================================================ Phần 8 (01/01/2027): đồ câu cá vào Kho đồ, ba quyền hỏi ý kiến
-- Người dùng: "5) Trang học sinh á thêm hỗ trợ để hỗ trợ cho quiz đi tham khảo nguồn ai là triệu phú, rồi tự tìm kiếm trên mạng đi 6) Toàn bộ nào
-- hỗ trợ quiz á thì cho rồng con câu cá với những đồ vật ngẫu nhiên 7) Khi rồng con câu lên rồi thì những đồ dùng đó vẫn có trong kho đồ nha là số bao
-- nhiêu á tất là bữa giờ câu cá là trúng 3 đồ vật rồi nó vẫn chưa lưu á. Hiển thị trong kho đồ có thể lần sau sài được nè".
-- Ba quyền hỏi ý kiến (Hỏi Ý Kiến Quân Sĩ, Hỏi Nhà Thông Thái, Hỏi Rồng Con Đồng Hành) nằm trong mã nguồn (STUDY_BOOSTERS) và lưu số lượng ở
-- appearance.saga_boosters.qty như các món hỗ trợ khác, nên không đổi cấu trúc. Từ nay đồ câu được ở bước 1 vào thẳng Kho đồ; phần này:
--   1) chuyển túi gợi ý riêng của từng chặng (appearance.saga_fish[chặng].bag, trước chỉ dùng trong chặng đó) vào Kho đồ: Gợi ý 50/50 vào hk_inventory
--      của món Gợi ý 50/50 trong Cửa hàng, món hỗ trợ khác cộng vào appearance.saga_boosters.qty (tối đa 99 mỗi món), rồi bỏ các món đã chuyển khỏi túi
--      (lượt câu `casts`, thời điểm `at` và khóa lạ trong túi giữ nguyên). Chạy lại: túi đã không còn các món đó nên không cộng lần hai;
--   2) sửa chữ câu Hướng dẫn "Trợ giúp khi làm quiz tổng dùng thế nào?" (phần 3) cho khớp trang: ba quyền hỏi ý kiến, đồ câu được nằm trong Kho đồ.
-- Không xóa dòng nào.

-- 1a) Gợi ý 50/50 trong túi → Kho đồ (hk_inventory), cộng dồn các chặng
INSERT INTO public.hk_inventory (user_id, item_id, qty)
SELECT b.user_id, h.id, LEAST(99, b.n)
FROM (
  SELECT p.user_id, sum(floor((e.value #>> '{}')::numeric))::int AS n
  FROM public.hk_players p
  CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(p.appearance -> 'saga_fish') = 'object' THEN p.appearance -> 'saga_fish' ELSE '{}'::jsonb END) AS s(k, v)
  CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(s.v -> 'bag') = 'object' THEN s.v -> 'bag' ELSE '{}'::jsonb END) AS e(key, value)
  WHERE e.key = 'goi-y-50-50'
    AND jsonb_typeof(e.value) = 'number'
    AND (e.value #>> '{}')::numeric >= 1
  GROUP BY p.user_id
) b
CROSS JOIN (
  SELECT id FROM public.hk_shop_items WHERE code = 'goi-y-50-50' AND kind = 'hint' ORDER BY school_id NULLS FIRST, id LIMIT 1
) h
ON CONFLICT (user_id, item_id) DO UPDATE SET qty = LEAST(99, public.hk_inventory.qty + EXCLUDED.qty);

-- 1b) món hỗ trợ khác trong túi → appearance.saga_boosters.qty, cộng dồn các chặng và số đang có (tối đa 99)
UPDATE public.hk_players p
SET appearance = jsonb_set(
      p.appearance,
      '{saga_boosters}',
      (CASE WHEN jsonb_typeof(p.appearance -> 'saga_boosters') = 'object' THEN p.appearance -> 'saga_boosters' ELSE '{}'::jsonb END)
        || jsonb_build_object('qty', (CASE WHEN jsonb_typeof(p.appearance #> '{saga_boosters,qty}') = 'object' THEN p.appearance #> '{saga_boosters,qty}' ELSE '{}'::jsonb END) || a.add),
      true),
    updated_at = now()
FROM (
  SELECT m.user_id,
         jsonb_object_agg(m.code, LEAST(99, m.n + COALESCE(CASE WHEN (h.appearance #>> ARRAY['saga_boosters', 'qty', m.code]) ~ '^[0-9]+(\.[0-9]+)?$'
                                                             THEN floor((h.appearance #>> ARRAY['saga_boosters', 'qty', m.code])::numeric)::int END, 0))) AS add
  FROM (
    SELECT p2.user_id, e.key AS code, sum(floor((e.value #>> '{}')::numeric))::int AS n
    FROM public.hk_players p2
    CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(p2.appearance -> 'saga_fish') = 'object' THEN p2.appearance -> 'saga_fish' ELSE '{}'::jsonb END) AS s(k, v)
    CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(s.v -> 'bag') = 'object' THEN s.v -> 'bag' ELSE '{}'::jsonb END) AS e(key, value)
    WHERE e.key IN ('cuon-su-goi-mo', 'nghe-lai-rong-con', 'ngoc-boi-loai-tru', 'moc-neo-su-lieu', 'dong-bang-gio', 'nhan-doi-kn',
                    'hoi-y-kien-quan-si', 'hoi-rong-con', 'hoi-nha-thong-thai')
      AND jsonb_typeof(e.value) = 'number'
      AND (e.value #>> '{}')::numeric >= 1
    GROUP BY p2.user_id, e.key
  ) m
  JOIN public.hk_players h ON h.user_id = m.user_id
  GROUP BY m.user_id
) a
WHERE a.user_id = p.user_id;

-- 1c) bỏ các món đã chuyển khỏi túi của mọi chặng (Gợi ý 50/50 chỉ bỏ khi Cửa hàng có món này, tức là đã chuyển ở 1a)
UPDATE public.hk_players p
SET appearance = jsonb_set(p.appearance, '{saga_fish}', f.fish),
    updated_at = now()
FROM (
  SELECT h.user_id,
         jsonb_object_agg(s.k, CASE WHEN jsonb_typeof(s.v -> 'bag') = 'object' THEN jsonb_set(s.v, '{bag}', (s.v -> 'bag') - m.codes) ELSE s.v END) AS fish
  FROM public.hk_players h
  CROSS JOIN (
    SELECT ARRAY['cuon-su-goi-mo', 'nghe-lai-rong-con', 'ngoc-boi-loai-tru', 'moc-neo-su-lieu', 'dong-bang-gio', 'nhan-doi-kn',
                 'hoi-y-kien-quan-si', 'hoi-rong-con', 'hoi-nha-thong-thai']
           || CASE WHEN EXISTS (SELECT 1 FROM public.hk_shop_items WHERE code = 'goi-y-50-50' AND kind = 'hint') THEN ARRAY['goi-y-50-50'] ELSE ARRAY[]::text[] END AS codes
  ) m
  CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(h.appearance -> 'saga_fish') = 'object' THEN h.appearance -> 'saga_fish' ELSE '{}'::jsonb END) AS s(k, v)
  GROUP BY h.user_id, m.codes
  HAVING bool_or(jsonb_typeof(s.v -> 'bag') = 'object' AND (s.v -> 'bag') ?| m.codes)
) f
WHERE f.user_id = p.user_id;

-- 2) câu Hướng dẫn thang trợ giúp của học sinh nói đúng trang mới (câu quản trị đã tự sửa giữ nguyên); 02/01/2027 (phần 9) thêm "Cổ Vũ Hào Khí"
--    và tách mỗi món một dòng (gạch đầu dòng) cho dễ đọc trên điện thoại
UPDATE public.hk_faq
SET answer = E'Dưới đề mỗi câu có hàng "Trợ giúp". Em tự nghĩ trước, cần thì dùng từ nhẹ tới mạnh:\n- "Cuộn Sử Gợi Mở": mở mục tiêu bài học và bối cảnh (không lộ đáp án).\n- "Nghe Lại Rồng Con": mở lại đúng đoạn kể chuyện có kiến thức của câu.\n- "Ngọc Bội Loại Trừ" gạch 1 phương án sai; "Gợi ý 50/50" chỉ để lại 2 phương án.\n- "Mốc Neo Sử Liệu": đặt sẵn 1 mốc đúng ở câu Xếp trình tự hoặc Ghép cặp.\n- Nhóm "Hỏi ý kiến" (câu Trắc nghiệm, Chiến thuật, Chọn địa điểm): "Hỏi Ý Kiến Quân Sĩ" cho xem 100 quân sĩ bình chọn, "Hỏi Nhà Thông Thái" cho hai ý kiến của Sử quan và Thầy đồ, "Hỏi Rồng Con Đồng Hành" nhắc một câu trong câu chuyện và nói phương án Rồng Con nghiêng về; ý kiến có thể sai, em tự quyết.\n- "Đồng Hồ Cát Ngưng Đọng" cộng 1 phút cho bài; "Cổ Vũ Hào Khí" nhân đôi điểm kinh nghiệm trong 15 phút khi làm quiz tổng và đánh trận.\nMón nào cũng lấy trong "Kho đồ": món Rồng Con câu được ở bước 1 vào thẳng Kho đồ, dùng được ở mọi chặng và lần sau; mua thêm ở "Cửa hàng" → "Hỗ trợ". Trợ giúp không làm giảm điểm của câu.',
    updated_at = now()
WHERE audience = 'student'
  AND question = 'Trợ giúp khi làm quiz tổng dùng thế nào?'
  AND updated_by IS NULL
  AND answer IS DISTINCT FROM E'Dưới đề mỗi câu có hàng "Trợ giúp". Em tự nghĩ trước, cần thì dùng từ nhẹ tới mạnh:\n- "Cuộn Sử Gợi Mở": mở mục tiêu bài học và bối cảnh (không lộ đáp án).\n- "Nghe Lại Rồng Con": mở lại đúng đoạn kể chuyện có kiến thức của câu.\n- "Ngọc Bội Loại Trừ" gạch 1 phương án sai; "Gợi ý 50/50" chỉ để lại 2 phương án.\n- "Mốc Neo Sử Liệu": đặt sẵn 1 mốc đúng ở câu Xếp trình tự hoặc Ghép cặp.\n- Nhóm "Hỏi ý kiến" (câu Trắc nghiệm, Chiến thuật, Chọn địa điểm): "Hỏi Ý Kiến Quân Sĩ" cho xem 100 quân sĩ bình chọn, "Hỏi Nhà Thông Thái" cho hai ý kiến của Sử quan và Thầy đồ, "Hỏi Rồng Con Đồng Hành" nhắc một câu trong câu chuyện và nói phương án Rồng Con nghiêng về; ý kiến có thể sai, em tự quyết.\n- "Đồng Hồ Cát Ngưng Đọng" cộng 1 phút cho bài; "Cổ Vũ Hào Khí" nhân đôi điểm kinh nghiệm trong 15 phút khi làm quiz tổng và đánh trận.\nMón nào cũng lấy trong "Kho đồ": món Rồng Con câu được ở bước 1 vào thẳng Kho đồ, dùng được ở mọi chặng và lần sau; mua thêm ở "Cửa hàng" → "Hỗ trợ". Trợ giúp không làm giảm điểm của câu.';

-- ============================================================ Phần 9 (02/01/2027): Trợ giúp của từng trang nói đúng chữ trên trang
-- Người dùng: "sửa luôn trợ giúp từng trang cho đúng luôn đi" (sau khi Câu hỏi thường gặp và Điều khoản sử dụng được viết lại theo ba cổng; trước đó,
-- 28/12/2026: "trợ giúp này viết gì mà bên hệ thống có nha và thấy được không có không thấy được thì khỏi viết").
-- Rà từng câu Hướng dẫn (hk_faq) mà quản trị trường, giáo viên và học sinh thấy ở mục "Trợ giúp" với nút, thẻ, mục đang có trong mã:
--   * quản trị trường: năm học không còn mục khối lớp riêng (khối 6 – 9 tự có) → "Sửa thông tin trường và thêm năm học ở đâu?"; không có nút "Nhập Excel"
--     (nút là "Nhập từ Excel"), không có giới hạn số học sinh → "Thêm giáo viên, học sinh từng người hoặc từ Excel?"; lớp có "Lưu trữ" / "Khôi phục",
--     phân công ở mục riêng → "Tạo lớp, phân công giáo viên và xếp học sinh vào lớp?"; mục "Báo cáo" không còn (thay bằng "Thống kê trường" bốn phần, chỉ xuất
--     PDF) → "Xem thống kê của trường và xuất báo cáo?"; "Nhật ký" có hai loại Thao tác / Đăng nhập; thẻ là "Gửi phản hồi" (không có "Gửi yêu cầu hỗ trợ");
--     mục "Khảo sát" đã bỏ khỏi trang quản trị trường (13/11/2026) → ẩn câu "Tạo khảo sát trải nghiệm…" (không xóa);
--   * học sinh: bốn bước mang đúng tên trên trang ("Học thẻ kiến thức" là bài quiz tổng), đồ câu cá vào Kho đồ; bài quiz tổng theo nút đang có; điểm, vàng
--     và chuỗi ngày (không còn "học thẻ", có "Đóng băng chuỗi"); vào lớp bằng "Mã tham gia lớp"; Thi cùng lớp có "Vào lại", "Trận đã thi"; Trợ lý học tập
--     không còn giới hạn lượt hỏi mỗi ngày, nút báo là "Câu trả lời chưa chính xác?" (không có nút "Báo cáo"); Thách đấu có thưởng 3 ván mỗi ngày; nhắc học;
--   * thêm sáu câu cho chức năng đang có mà Hướng dẫn chưa nói: đổi mật khẩu và xác thực hai lớp (câu chung), mật khẩu tạm / cấp lại và khóa tài khoản /
--     tắt xác thực hai lớp (quản trị trường), chọn và mua vũ khí, trang phục trước trận, lộ trình ôn tập (học sinh), đơn đổi giáo viên phụ trách (giáo viên);
--   * giáo viên: câu "Xem tiến độ lớp…" chuyển từ nhóm "Báo cáo" sang nhóm "Thống kê" (mục trên menu là "Thống kê lớp").
-- Sửa chữ tại chỗ ở phần 1 (hai câu của giáo viên), phần 5 (câu mật khẩu tạm) và phần 8 (thêm "Cổ Vũ Hào Khí", mỗi món một dòng).
-- Câu quản trị đã tự sửa (updated_by có giá trị) giữ nguyên. Không xóa dòng nào. Chạy lại không đổi gì thêm; câu đã đổi tên vẫn được nhận ra (tên cũ hoặc tên mới).

-- 1) sửa câu của quản trị trường và học sinh (đổi tên câu hỏi khi tên cũ nói tới thứ không có trên trang)
UPDATE public.hk_faq AS f
SET question = v.question,
    category = v.category,
    answer = v.answer,
    updated_at = now()
FROM (VALUES
  ('school_admin', 'Thiết lập năm học và khối lớp như thế nào?', 'Sửa thông tin trường và thêm năm học ở đâu?', 'Trường và năm học',
   E'Mục "Trường và năm học":\n- "Sửa thông tin": đổi tên hiển thị và logo của trường; mã trường do hệ thống cấp, không sửa được.\n- "Thêm năm học": nhập năm học (hai năm liên tiếp, ví dụ 2027-2028) rồi chọn trên lịch ngày bắt đầu, ngày kết thúc của năm học, học kỳ 1 và học kỳ 2. Năm học tự có đủ khối 6, 7, 8, 9. Năm học chưa kết thúc thì bấm "Sửa" để sửa năm học và các ngày.\n- Gạt nút ở cột "Trạng thái" để kích hoạt năm học (mỗi trường chỉ một năm học đang hoạt động) hoặc kết thúc năm học. Kết thúc rồi thì không sửa được lớp, học sinh trong lớp và khối của năm học đó, và không hoàn tác được.'),
  ('school_admin', 'Tạo tài khoản giáo viên, học sinh hàng loạt?', 'Thêm giáo viên, học sinh từng người hoặc từ Excel?', 'Tài khoản',
   E'Mục "Quản lý" → "Giáo viên" (hoặc "Học sinh"):\n- Từng người: bấm "Thêm giáo viên" (hoặc "Thêm học sinh"), chọn năm học, học kỳ, điền các ô có dấu * rồi bấm "Tạo tài khoản".\n- Nhiều người: bấm "Nhập từ Excel", chọn năm học và học kỳ nhập danh sách, bấm "Tải file mẫu", điền danh sách rồi bấm "Chọn file". Hệ thống xem trước và báo lỗi từng dòng; bấm "Lưu … dòng hợp lệ" để tạo tài khoản.\nTên đăng nhập và mật khẩu tạm được gửi vào email của người dùng (nếu có) và hiện ngay sau khi tạo; với danh sách Excel, bấm "Tải danh sách tài khoản (CSV)" để lưu lại. Khi người dùng chưa đổi mật khẩu, bạn vẫn xem lại được ở "Mật khẩu tài khoản". Bấm vào một dòng để xem và sửa thông tin của người đó; "Xuất PDF" tải danh sách.'),
  ('school_admin', 'Xếp lớp, chuyển lớp và mở lại lớp?', 'Tạo lớp, phân công giáo viên và xếp học sinh vào lớp?', 'Lớp học',
   E'- Mục "Quản lý" → "Lớp học": bấm "Tạo lớp" (hoặc "Nhập từ Excel" để tạo lớp từ file). Bấm vào một lớp để "Sửa lớp", "Thêm học sinh đã có", "Tạo học sinh mới vào lớp", chuyển một em sang lớp khác cùng khối và năm học, gỡ em khỏi lớp, "Cập nhật mã theo quy ước" hoặc bấm "Bật tự tham gia" / "Tắt tự tham gia". "Lưu trữ" thì lớp không nhận học sinh mới và mã tham gia ngừng dùng được, dữ liệu giữ nguyên; "Khôi phục" để mở lại. "Xóa lớp" chỉ dùng được khi lớp chưa có học sinh.\n- Mục "Quản lý" → "Phân công giáo viên": bấm "Phân công lớp" để chọn giáo viên phụ trách từng lớp theo học kỳ, hoặc "Xếp lớp từ Excel" (mỗi lớp một trang hoặc một file, ghi lớp, khối, học kỳ, giáo viên phụ trách; lớp chưa có thì hệ thống tạo).\n- Giáo viên gửi đơn đổi giáo viên thì nút "Đề nghị đổi giáo viên" hiện số đơn đang chờ: mở đơn rồi bấm "Duyệt thay đổi" hoặc "Từ chối".'),
  ('school_admin', 'Xem báo cáo của trường và xuất file?', 'Xem thống kê của trường và xuất báo cáo?', 'Thống kê',
   E'Mục "Thống kê trường" có bốn phần: "Tổng quan", "Lớp và học sinh", "Kết quả", "Sử dụng và Trợ lý học tập". Chọn khoảng thời gian ở hàng nút (7 ngày, 30 ngày, 90 ngày, Học kỳ 1, Học kỳ 2, Cả năm học) hoặc chọn từ ngày – đến ngày trên lịch.\n- "Tổng quan": học sinh vào học, tiến độ Hành trình, điểm quiz tổng và mục "Cần chú ý"; bấm "Xem tên" để biết em nào chưa học hoặc có điểm quiz tổng dưới 5.\n- "Lớp và học sinh": bảng từng lớp; bấm "Xem" để xem học sinh của lớp, bấm tên một em để mở hồ sơ học tập.\n- "Kết quả": bảng xếp hạng theo lớp, khối hoặc giáo viên, chặng có điểm thấp và câu hỏi học sinh hay trả lời sai.\n- "Sử dụng và Trợ lý học tập": học sinh có vào học đều không, đã làm gì ở các chặng, bao nhiêu em hỏi Trợ lý học tập và trợ lý trả lời được bao nhiêu câu.\nBa phần sau có nút "Xuất PDF" để tải báo cáo.'),
  ('school_admin', 'Xem ai đã làm gì trong trường?', 'Xem ai đã làm gì trong trường?', 'Nhật ký',
   E'Mục "Nhật ký" có hai loại:\n- "Thao tác": ai đã tạo, sửa, xóa gì (tài khoản, lớp, phân công…) và lúc nào. Tìm theo người thực hiện hoặc thao tác; lọc theo thời điểm, người thực hiện, vai trò thực hiện (giáo viên và quản trị, hoặc cả học sinh), thao tác và kết quả (thành công, thất bại).\n- "Đăng nhập": các lần đăng nhập của người dùng trong trường. Tìm theo tên đăng nhập; lọc theo thời điểm, tài khoản, cổng đăng nhập, kết quả và thiết bị.'),
  ('school_admin', 'Gửi yêu cầu hỗ trợ tới quản trị tổng?', 'Gửi yêu cầu hỗ trợ tới quản trị tổng?', 'Hỗ trợ',
   'Mục "Trợ giúp" → "Gửi phản hồi": chọn loại yêu cầu (Báo lỗi, Góp ý, Câu hỏi, Tài khoản), ghi tiêu đề và mô tả chi tiết, đính kèm ảnh chụp màn hình nếu có (PNG, JPEG hoặc WebP, tối đa 1,5 MB) rồi bấm "Gửi yêu cầu". Quản trị viên tổng trả lời; ở "Yêu cầu của tôi" bạn xem trạng thái (Mới, Đang xử lý, Đã xong), bấm vào yêu cầu để đọc câu trả lời, viết vào ô "Trả lời thêm" rồi bấm "Gửi trả lời".'),
  ('student', 'Bắt đầu học từ đâu?', 'Bắt đầu học từ đâu?', 'Bắt đầu',
   E'Mở "Khóa học", vào lớp của em rồi bấm chặng đang mở trên bản đồ. Mỗi chặng có 4 bước, làm lần lượt:\n- "Nghe kể chuyện": xem video Rồng Con kể chuyện (xem được toàn màn hình). Trong video có câu hỏi; chọn sai thì video tua lại đoạn có đáp án để em nghe lại rồi chọn lại. Cuối video em xếp diễn biến theo đúng thứ tự (sai đủ 3 lần thì xem lại video, trả lời lại các câu hỏi rồi xếp lại), rồi bấm "Nhận nhiệm vụ" để cùng Rồng Con câu cá 3 lượt; đồ câu được cất vào "Kho đồ".\n- "Học thẻ kiến thức": làm bài quiz tổng (xem câu "Bài quiz tổng làm thế nào?").\n- "Vào trận đánh": chọn vũ khí, trang phục rồi đánh trận trên tranh.\n- "Xem kết quả": điểm từng phần, thẻ kiến thức để đọc lại, điểm mạnh và điều em cần ôn.\nXem lại video thì câu hỏi vẫn hiện để em ôn. Xong chặng này thì chặng sau mở ra.'),
  ('student', 'Bài quiz tổng làm thế nào?', 'Bài quiz tổng làm thế nào?', 'Bắt đầu',
   'Bước "Học thẻ kiến thức" là bài quiz tổng 15 phút, đúng từ 6 câu là qua. Đồng hồ chỉ chạy khi em bấm "Bắt đầu làm bài". Em chọn và đổi câu trả lời thoải mái, bấm số câu ở bảng "Điều hướng bài làm" để chuyển câu. Làm xong, bấm "Kết thúc bài làm…", xem bảng tóm tắt rồi bấm "Nộp bài và kết thúc" thì máy mới chấm; câu bỏ trống tính là sai. Em làm tối đa 3 lượt, lấy điểm cao nhất; bấm "Xem lại" ở bảng các lượt để xem từng câu đúng, sai. Làm hết 3 lượt mà muốn làm thêm thì xem lại video ở bước "Nghe kể chuyện" và trả lời lại các câu hỏi.'),
  ('student', 'Điểm và vàng dùng để làm gì?', 'Điểm và vàng dùng để làm gì?', 'Điểm và thưởng',
   'Điểm kinh nghiệm giúp em lên cấp và lên hạng ở "Bảng xếp hạng tuần" của lớp (trong "Khóa học" → "Nhiệm vụ"). Em được cộng điểm, vàng khi xong các bước của chặng, làm xong nhiệm vụ, nhận quà hôm nay, mở hòm báu trên bản đồ, lên cấp và thắng Thách đấu. Vàng dùng để mua đồ ở "Cửa hàng" hoặc ngay ở bảng "Chuẩn bị vào trận"; đồ đã có nằm trong "Kho đồ" ở "Hồ sơ".'),
  ('student', 'Hai chuỗi ngày tính thế nào?', 'Hai chuỗi ngày tính thế nào?', 'Điểm và thưởng',
   E'- Chuỗi ngày đăng nhập: ngày nào em vào trang là được tính, để trang mở qua đêm cũng được tính. Lỡ một ngày không vào, mỗi "Đóng băng chuỗi" em đang có (giữ tối đa 2) tự giữ chuỗi cho 1 ngày. Chuỗi đã đứt thì mua "Phục hồi chuỗi" ở "Cửa hàng" để nối lại: mỗi tuần tối đa 2 lần, nghỉ quá 2 ngày thì không nối được.\n- Chuỗi ngày học: ngày nào em học thật thì được tính – trả lời câu hỏi của bài quiz tổng hoặc Thách đấu, xếp xong diễn biến, đánh xong trận, thi cùng lớp hoặc xem xong câu chuyện của một chặng mới.\nHai chuỗi hiện ở "Bảng điều khiển".'),
  ('student', 'Vào lớp của thầy cô thế nào?', 'Vào lớp của thầy cô thế nào?', 'Lớp học',
   'Mở "Khóa học" → "Tất cả lớp", bấm lớp của thầy cô, nhập mã ở ô "Mã tham gia lớp" rồi bấm "Tham gia lớp". Thầy cô gửi mã trong "Tin nhắn" thì em bấm luôn nút "Vào lớp …" trong tin nhắn. Lớp nhà trường đã xếp em vào thì không cần mã, em bấm "Vào học". Các lớp em đã vào nằm ở "Lớp đã tham gia".'),
  ('student', 'Thầy cô cho thi trên lớp thì vào đâu?', 'Thầy cô cho thi trên lớp thì vào đâu?', 'Lớp học',
   'Thầy cô mở phòng thi và chiếu mã PIN 6 số. Em mở "Thách đấu", nhập mã vào ô "Mã PIN" ở khung "Thi cùng lớp" rồi bấm "Vào". Trả lời đúng và nhanh thì được nhiều điểm. Lỡ thoát ra hay mất mạng thì bấm "Vào lại" hoặc nhập lại mã PIN để vào đúng phòng. Các trận đã thi nằm ở "Trận đã thi", bấm "Xem lại" để xem từng câu.'),
  ('student', 'Trợ lý học tập có an toàn và chính xác không?', 'Trợ lý học tập có an toàn và chính xác không?', 'Trợ lý học tập',
   'Ở "Trợ lý học tập" → "Hỏi đáp & Lịch sử chat", Tiểu Tướng tìm trong kho sử liệu của đề tài rồi mới trả lời và ghi nguồn dưới câu trả lời. Câu hỏi ngoài bài học thì trợ lý báo "Ngoài phạm vi". Trợ lý vẫn có thể sai, nên em đối chiếu với sách giáo khoa; thấy câu trả lời chưa đúng thì bấm "Câu trả lời chưa chính xác?" rồi "Gửi báo cáo" để quản trị viên kiểm tra lại. Cuộc trò chuyện được lưu, bấm "Lịch sử" để xem lại.'),
  ('student', 'Thách đấu với bạn thế nào?', 'Thách đấu với bạn thế nào?', 'Thách đấu',
   'Mở "Thách đấu", bấm "Thách đấu" cạnh tên một bạn cùng lớp (hoặc Rồng Con, lúc nào cũng rảnh) rồi trả lời 5 câu hỏi, mỗi câu có đồng hồ đếm giờ; đúng và nhanh thì được nhiều điểm. Bạn ấy trả lời đúng 5 câu đó, ai nhiều điểm hơn thì thắng. Có bạn thách em thì bấm "Nhận lời"; ván đang dở thì bấm "Đấu tiếp". Mỗi ngày 3 ván đầu có thưởng: đấu xong được 5 điểm kinh nghiệm, thắng bạn được 10 vàng. Em cần học chặng đầu tiên trước rồi mới thách đấu được.'),
  ('student', 'Bật nhắc học ở đâu?', 'Bật nhắc học ở đâu?', 'Cài đặt',
   'Bấm nút bánh răng cạnh chuông ở đầu trang ("Cài đặt nhắc học"), bật "Nhắc em học mỗi ngày", chọn "Giờ nhắc" và "Cách nhận nhắc" (Thông báo, Email hoặc Cả hai) rồi bấm "Lưu". Hệ thống chỉ nhắc khi hôm nay em chưa học bài nào. Em chưa bật mà đang có chuỗi từ 2 ngày học liên tiếp thì lúc 19 giờ hệ thống cũng nhắc để em giữ chuỗi.'),
  ('student', 'Gặp lỗi thì báo ở đâu?', 'Gặp lỗi thì báo ở đâu?', 'Hỗ trợ',
   'Mở "Trợ giúp" → "Gửi phản hồi": chọn loại yêu cầu, ghi tiêu đề và mô tả điều em gặp, đính kèm ảnh chụp màn hình nếu có rồi bấm "Gửi yêu cầu". Trạng thái xử lý và câu trả lời nằm ở "Yêu cầu của tôi"; có trả lời thì chuông ở đầu trang cũng báo cho em.')
) AS v(audience, old_question, question, category, answer)
WHERE f.audience = v.audience
  AND f.question IN (v.old_question, v.question)
  AND f.updated_by IS NULL
  AND (f.question, f.category, f.answer) IS DISTINCT FROM (v.question, v.category, v.answer);

-- 1b) nhóm của câu thống kê lớp mang tên mục trên menu giáo viên ("Thống kê lớp"), như nhóm "Thống kê" của quản trị trường; chữ câu trả lời giữ nguyên
UPDATE public.hk_faq
SET category = 'Thống kê',
    updated_at = now()
WHERE audience = 'teacher'
  AND question = 'Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?'
  AND updated_by IS NULL
  AND category IS DISTINCT FROM 'Thống kê';

-- 2) mục "Khảo sát" không còn ở trang quản trị trường: ẩn câu hướng dẫn, không xóa
UPDATE public.hk_faq
SET is_published = false,
    updated_at = now()
WHERE audience = 'school_admin'
  AND question = 'Tạo khảo sát trải nghiệm cho học sinh, giáo viên?'
  AND is_published
  AND updated_by IS NULL;

-- 3) sáu câu mới (vị trí đặt ngay sau câu cùng nhóm; trang Hướng dẫn xếp theo vị trí rồi mã)
INSERT INTO public.hk_faq (audience, category, question, answer, position)
SELECT v.audience, v.category, v.question, v.answer, v.position
FROM (VALUES
  (1, 'all', 'Tài khoản', 'Đổi mật khẩu và bật xác thực hai lớp ở đâu?',
   E'- Học sinh: mở "Hồ sơ" → "Tài khoản" → thẻ "Đăng nhập và bảo mật"; ở đây có nút "Đổi mật khẩu" và phần xác thực hai lớp.\n- Giáo viên, quản trị trường: nút "Đổi mật khẩu" ở cuối menu bên trái; bấm tên của bạn ở góc trên (hoặc "Hồ sơ cá nhân" trong menu) rồi chọn thẻ "Đăng nhập và bảo mật" để bật xác thực hai lớp.\nBật xác thực hai lớp: chọn "Dùng ứng dụng xác thực (khuyên dùng)" hoặc "Nhận mã qua email", nhập mã 6 chữ số rồi bấm "Bật", cất kỹ 8 mã dự phòng và bấm "Tôi đã lưu". Từ đó mỗi lần đăng nhập, bạn nhập thêm một mã sau mật khẩu. Muốn tắt thì bấm "Tắt xác thực hai lớp", nhập mật khẩu hiện tại và một mã xác thực (hoặc mã dự phòng). Mất cả điện thoại lẫn mã dự phòng thì nhờ quản trị viên trường tắt giúp (tài khoản quản trị trường thì nhờ quản trị viên tổng).', 4),
  (2, 'school_admin', 'Tài khoản', 'Xem mật khẩu tạm và cấp lại mật khẩu ở đâu?',
   'Mục "Quản lý" → "Mật khẩu tài khoản". Bấm "Hiện mật khẩu" để xem mật khẩu tạm nhà trường đã cấp cho những người chưa đổi sang mật khẩu riêng; mật khẩu người dùng tự đặt thì không ai xem được. Người quên mật khẩu: bấm "Cấp lại" ở dòng của họ rồi "Cấp lại và gửi email" – hệ thống đặt lại mật khẩu tạm theo quy ước, gửi qua email và đăng xuất mọi phiên của tài khoản đó. Lọc theo "Mật khẩu" (Chưa đổi, Đã đổi, Chưa có bản xem được) hoặc theo trạng thái tài khoản để tìm nhanh.', 2),
  (3, 'school_admin', 'Tài khoản', 'Khóa tài khoản hoặc tắt xác thực hai lớp giúp người dùng?',
   E'- Khóa tài khoản: gạt nút ở cột "Trạng thái" (trang "Giáo viên", "Học sinh" hoặc "Mật khẩu tài khoản"), ghi "Lý do khóa" rồi bấm "Khóa tài khoản". Người bị khóa không đăng nhập được và thấy lý do khi đăng nhập; dữ liệu giữ nguyên. Gạt lại rồi bấm "Mở khóa" để cho đăng nhập trở lại.\n- Tắt xác thực hai lớp: giáo viên, học sinh mất cả điện thoại lẫn mã dự phòng thì bấm vào dòng của người đó ở trang "Giáo viên" hoặc "Học sinh", rồi bấm "Tắt xác thực hai lớp". Người đó đăng nhập lại chỉ bằng mật khẩu và tự bật lại khi cần.', 2),
  (4, 'student', 'Bắt đầu', 'Chọn và mua vũ khí, trang phục trước trận thế nào?',
   'Vào bước "Vào trận đánh", bảng "Chuẩn bị vào trận" hiện số vàng em đang có. Bấm một vũ khí hoặc trang phục em đã có là cầm, mặc ngay; món chưa có thì bấm vào rồi chọn "Mua và cầm" hoặc "Mua và mặc" (trừ vàng). Chọn xong bấm "Vào trận". Giữa trận, nút "Vũ khí và trang phục" mở lại bảng để đổi món, rồi bấm "Đánh tiếp". Các món này cũng bán ở "Cửa hàng"; đồ đã có nằm trong "Kho đồ" ở "Hồ sơ".', 3),
  (5, 'student', 'Trợ lý học tập', 'Lộ trình ôn tập ở Trợ lý học tập dùng thế nào?',
   'Mở "Trợ lý học tập" → "Năng lực & Lộ trình ôn tập". Chọn mục tiêu 7+, 8+ hoặc 9+ rồi bấm "Làm bài kiểm tra đầu vào" (9 câu). Biểu đồ mạng nhện cho em thấy phần nào đã chắc; ở "Thứ tự nên học", phần yếu đứng trước, có nút "Luyện ngay", "Học ngay" và "Hỏi Tiểu Tướng". Học xong, bấm "Bước 4: Kiểm tra lại sau khi học (9 câu mới)" để so trước và sau trên biểu đồ. Mục tiêu và kết quả các bài kiểm tra này chỉ lưu trên trình duyệt của máy em đang dùng.', 8),
  (6, 'teacher', 'Lớp học', 'Muốn đổi giáo viên phụ trách lớp thì làm sao?',
   'Mục "Lớp học" → "Xem lớp" → "Đề nghị đổi giáo viên". Điền đơn: lý do, trình bày cụ thể, thời gian dự kiến, giấy tờ kèm theo (nếu có), giáo viên đề xuất tiếp nhận lớp, đánh dấu "Tôi cam kết bàn giao lớp" rồi bấm "Gửi đơn". Đơn chờ quản trị trường duyệt; trong lúc chờ, phân công hiện tại giữ nguyên và bạn có thể bấm "Rút đơn". Quản trị trường duyệt thì lớp chuyển cho giáo viên mới ở học kỳ đó; cả hai giáo viên đều nhận thông báo.', 1)
) AS v(n, audience, category, question, answer, position)
WHERE NOT EXISTS (
  SELECT 1 FROM public.hk_faq f WHERE f.audience = v.audience AND f.question = v.question
)
ORDER BY v.n;
