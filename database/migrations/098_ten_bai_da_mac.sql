-- 04/12/2026 (rà nội dung trước khi đưa giáo viên Lịch sử duyệt): câu chuyện Quân lệnh của chặng "Rút lui chiến lược" ghi nhầm tên "bãi Mạn Trò".
-- Đại Việt sử ký toàn thư ghi Trần Bình Trọng đánh giặc ở bãi Đà Mạc, chú thích là bãi Mạn Trù. Chỉ đổi chữ, không đổi cấu trúc hay dữ liệu học sinh;
-- chạy lại không đổi gì thêm.
UPDATE public.hk_saga_stages
SET content = replace(content::text, 'có sách chép là bãi Mạn Trò', 'còn gọi là bãi Mạn Trù')::jsonb
WHERE code = 'rut-lui-1285' AND content::text LIKE '%Mạn Trò%';
