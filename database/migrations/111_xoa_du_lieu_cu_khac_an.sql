-- 14/12/2026 (người dùng: "xóa luôn dữ liệu cũ trong khắc ấn database luôn"): xóa hẳn dữ liệu cũ của trò "Khắc ấn Binh thư" / "Bắt lỗi Rồng Con"
-- ở bước 2 (giao diện gỡ 13/12/2026, máy chủ gỡ 14/12/2026 – từ đó không còn chỗ nào ghi các dữ liệu này). Người dùng cho phép xóa; không lấy lại được.
--   1. khóa slip của thẻ kiến thức (ba câu Rồng Con kể lại có một câu sai, migration 099) trong hk_saga_stages.content.cards;
--   2. khóa saga_seals (ấn vàng / ấn son của từng thẻ) và saga_lore (thẻ đã đóng ấn ở từng chặng) trong hk_players.appearance;
--   3. cột hk_saga_progress.lore (thẻ Binh thư đã nhặt của trang "Binh thư Sát Thát" cũ, migration 083) – không còn mã nào đọc.
-- Giữ nguyên: câu điền seal (câu hỏi của quiz tổng và Thách đấu) và tranh pic của thẻ (migration 097), các khóa khác của appearance
-- (trang phục, vũ khí, câu cá, video…), mọi tiến độ khác của học sinh (bước 2 đã xong, điểm quiz, sao, thẻ nhân vật). Chạy lại không đổi gì thêm.
UPDATE public.hk_saga_stages s
SET content = jsonb_set(s.content, '{cards}', (
  SELECT jsonb_agg(CASE WHEN jsonb_typeof(c.card) = 'object' THEN c.card - 'slip' ELSE c.card END ORDER BY c.n)
  FROM jsonb_array_elements(s.content->'cards') WITH ORDINALITY AS c(card, n)))
WHERE jsonb_typeof(s.content->'cards') = 'array' AND s.content @? '$.cards[*] ? (exists(@.slip))';

UPDATE public.hk_players
SET appearance = appearance - 'saga_seals' - 'saga_lore'
WHERE jsonb_typeof(appearance) = 'object' AND appearance ?| ARRAY['saga_seals', 'saga_lore'];

ALTER TABLE public.hk_saga_progress DROP COLUMN IF EXISTS lore;
