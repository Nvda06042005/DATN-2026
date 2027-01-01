-- 119 (01/01/2027, người dùng chỉ vào thẻ "Khiên Cơ Hội Thứ Hai" của Cửa hàng: "không phải thì xóa đi" và "hỗ trợ học tập hiện tại đang có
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
