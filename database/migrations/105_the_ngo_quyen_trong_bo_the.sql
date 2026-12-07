-- 105 (07/12/2026, người dùng: "vẫn giống như bộ thẻ bình thường là có Ngô Quyền"): thẻ Ngô Quyền là thẻ thứ 14 của Bộ thẻ, mở được như mọi thẻ khác.
-- Chặng riêng của thẻ (Bạch Đằng 938) đã về bản nháp ở 090 nên thẻ không còn chỗ mở. Nay thẻ mở cùng thẻ Trần Hưng Đạo khi em xong chặng Bạch Đằng:
-- câu chuyện của chặng này mở đầu bằng trận Bạch Đằng năm 938 của Ngô Quyền.
-- Chỉ thêm cột và dòng: em đã xong chặng Bạch Đằng nhận thẻ ngay, em đã có thẻ từ trước giữ nguyên ngày nhận.
ALTER TABLE public.hk_saga_cards ADD COLUMN bonus_stage TEXT REFERENCES public.hk_saga_stages(code) ON UPDATE CASCADE ON DELETE SET NULL;
COMMENT ON COLUMN public.hk_saga_cards.bonus_stage IS 'Mã chặng tặng thêm thẻ này khi học sinh hoàn thành; rỗng = thẻ chính của một chặng (hk_saga_stages.card_code)';

UPDATE public.hk_saga_cards SET bonus_stage = 'bach-dang', sort_order = 14 WHERE code = 'ngo-quyen';

INSERT INTO public.hk_saga_user_cards (user_id, card_code, stage_id, unlocked_at)
SELECT p.user_id, c.code, p.stage_id, p.completed_at
FROM public.hk_saga_progress p
JOIN public.hk_saga_stages s ON s.id = p.stage_id
JOIN public.hk_saga_cards c ON c.bonus_stage = s.code
WHERE p.completed_at IS NOT NULL
ON CONFLICT (user_id, card_code) DO NOTHING;
