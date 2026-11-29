-- 29/11/2026: nhánh main được thay bằng nhánh feat/giao_dien_hs_than_thien (người dùng: "nhánh feat/giao_dien_hs_than_thien có bao nhiêu thì
-- bỏ vô hết, nhánh main và fuctionlist có gì thì bỏ hết"). Supabase đã chạy 083–085 của main (chiến dịch theo khối "Binh thư Sát Thát",
-- ôn giãn cách, phần suy nghĩ của Gemma) nên ba tệp đó giữ nguyên (trình chạy migration không cho thiếu / đổi migration đã áp dụng);
-- bốn migration của nhánh đổi số 083–086 → 086–089.
--
-- Tệp này đưa phần dữ liệu nội dung mà 083 của main đã đổi về đúng trạng thái mã của nhánh dùng. Không xóa dòng nào; các cột / bảng
-- mới của 083–085 (hk_saga_grades, hk_saga_stages.grade, hk_saga_progress.lore, hk_saga_review.box / due_at, hk_ai_messages.thinking…)
-- giữ nguyên, mã của nhánh không dùng tới.

-- 1. Năm chặng của chiến dịch theo khối (Bạch Đằng 938 và bốn chặng Khối 9, campaign_no rỗng) về bản nháp: mã nhánh chỉ hiện chặng
--    đã công bố và nhóm chặng theo phần 1–3. Câu hỏi của các chặng này cũng không vào ôn tập (truy vấn ôn tập chỉ lấy chặng đã công bố).
UPDATE public.hk_saga_stages SET status = 'draft'
WHERE code IN ('bach-dang-938', 'so-sanh-ba-lan', 'hoi-dong-dai-cuc', 'tu-lieu-tranh-bien', 'thu-thach-lich-su') AND status = 'published';

-- 2. Thứ tự chặng như migration 066 (083 của main đã dời 13 chặng xuống một bậc để Bạch Đằng 938 đứng đầu); năm chặng bản nháp xếp cuối.
--    Cột position là UNIQUE nên đẩy tạm lên trên 50 trước rồi mới đặt lại.
UPDATE public.hk_saga_stages SET position = position + 50
WHERE position < 50 AND code IN ('binh-le-nguyen', 'vuon-khong-nha-trong', 'dong-bo-dau', 'binh-than', 'dien-hong', 'rut-lui-1285', 'ham-tu',
    'chuong-duong', 'tay-ket', 'chuan-bi-1287', 'van-don', 'van-kiep-1288', 'bach-dang',
    'bach-dang-938', 'so-sanh-ba-lan', 'hoi-dong-dai-cuc', 'tu-lieu-tranh-bien', 'thu-thach-lich-su');
UPDATE public.hk_saga_stages s SET position = v.pos
FROM (VALUES ('binh-le-nguyen', 1), ('vuon-khong-nha-trong', 2), ('dong-bo-dau', 3), ('binh-than', 4), ('dien-hong', 5), ('rut-lui-1285', 6),
    ('ham-tu', 7), ('chuong-duong', 8), ('tay-ket', 9), ('chuan-bi-1287', 10), ('van-don', 11), ('van-kiep-1288', 12), ('bach-dang', 13),
    ('bach-dang-938', 90), ('so-sanh-ba-lan', 91), ('hoi-dong-dai-cuc', 92), ('tu-lieu-tranh-bien', 93), ('thu-thach-lich-su', 94)) AS v(code, pos)
WHERE s.code = v.code AND s.position > 50;

-- 3. Ba chặng trước đây không có trận (Diên Hồng, Vườn không nhà trống, Vạn Kiếp 1288): bỏ "trận hội đồng" (mode council) mà 083 của main
--    thêm vào – mã nhánh chỉ chơi trận chiến thuật / Bạch Đằng. Nội dung trước khi thêm trận đã lưu ở hk_saga_stage_versions (083).
UPDATE public.hk_saga_stages SET content = content - 'battle', version = version + 1
WHERE code IN ('dien-hong', 'vuon-khong-nha-trong', 'van-kiep-1288') AND content->'battle'->>'mode' = 'council';

-- 4. 13 câu Khối 7–8 mà 083 của main chuyển sang chỉ dùng ôn tập trở lại luyện tập trong chặng (giá trị của 066: câu *-p1 'practice', còn lại 'both').
UPDATE public.hk_saga_items SET usage = 'practice'
WHERE usage = 'review' AND code IN ('s04-p1', 's05-p1', 's06-p1', 's07-p1', 's08-p1', 's09-p1', 's13-p1');
UPDATE public.hk_saga_items SET usage = 'both'
WHERE usage = 'review' AND code IN ('s04-q3', 's05-q3', 's06-q2', 's07-q3', 's08-q2', 's09-q2');

-- 5. Nhiệm vụ hằng ngày (mẫu hệ thống): mở lại ba mẫu của 021 mà 083 của main tắt; tắt hai mẫu của main (nhặt thẻ Binh thư, hỏi Tiểu Tướng –
--    mã nhánh không đếm hai chỉ số này); "Trả lời đúng 10 câu" về phần thưởng của 021. Mười mẫu ngày + mười mẫu tuần như 089 dự kiến.
UPDATE public.hk_quest_templates SET is_active = true WHERE school_id IS NULL AND code IN ('ngay-1-nut', 'ngay-100-diem', 'ngay-hoan-hao');
UPDATE public.hk_quest_templates SET is_active = false WHERE school_id IS NULL AND code IN ('ngay-2-the-binh-thu', 'ngay-hoi-tieu-tuong');
UPDATE public.hk_quest_templates SET reward_xp = 30, reward_gold = 10, sort_order = 1 WHERE school_id IS NULL AND code = 'ngay-10-cau-dung';
