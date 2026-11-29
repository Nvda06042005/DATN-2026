-- Bổ sung 6 bảo vật / vật phẩm Cửa hàng Đông A và 3 huy hiệu thành tựu mới (29/11/2026)
-- theo bộ 120 tài nguyên hình ảnh Hào Khí Đông A (+60 ảnh mới gồm 3 huy hiệu, 7 ảnh đại diện,
-- 6 vật phẩm Cửa hàng, 12 khung ảnh, 14 cờ hiệu góc ảnh và 18 dải danh hiệu).
-- Dữ liệu mẫu hệ thống (school_id IS NULL / scope = 'system'), idempotent, không đổi cấu trúc bảng hay dữ liệu cũ.

INSERT INTO public.hk_shop_items (school_id, code, kind, name, description, icon, color, price, min_level, sort_order) VALUES
    (NULL, 'ban-do-song', 'banner', 'Bản đồ sông', 'Bản đồ thủy đạo sông Hồng – Bạch Đằng giúp quan sát địa thế hành quân.', 'flag', '#0369a1', 90, 1, 4),
    (NULL, 'but-long-va-nghien-muc', 'banner', 'Bút lông và nghiên mực', 'Nghiên mực chạm rồng và bút lông sử quan ghi chép chiến công thời Trần.', 'sparkles', '#15803d', 110, 1, 5),
    (NULL, 'den-dau-hoc-dem', 'banner', 'Đèn dầu học đêm', 'Ngọn đèn đồng chạm rồng thắp sáng bàn học sử mỗi tối của học trò Đông A.', 'flame', '#d97706', 130, 2, 6),
    (NULL, 'the-tre-on-tap', 'banner', 'Thẻ tre ôn tập', 'Bộ thẻ tre buộc dây lụa ghi tóm lược mốc niên đại và chiến thuật giữ nước.', 'star', '#b45309', 140, 2, 7),
    (NULL, 'trong-lenh', 'banner', 'Trống lệnh', 'Trống trận sơn son thếp vàng vang rền khí thế Sát Thát trên sông nước Đại Việt.', 'flag', '#b91c1c', 180, 3, 8),
    (NULL, 'tui-luong-hanh-quan', 'banner', 'Túi lương hành quân', 'Bao gạo nếp hậu cần tiếp sức quân dân trong những ngày hành quân dài.', 'shield', '#92400e', 100, 1, 9)
ON CONFLICT (code) WHERE school_id IS NULL DO NOTHING;

INSERT INTO public.hk_badges (code, scope, school_id, name, description, icon, color, rule, sort_order) VALUES
    ('thong-thao-dia-danh', 'system', NULL, 'Thông thạo địa danh', 'Chinh phục 6 mốc lịch sử và nắm vững địa danh chiến lược Đại Việt.', 'target', '#15803d', '{"type": "nodes_completed", "value": 6}'::jsonb, 13),
    ('xau-chuoi-su-kien', 'system', NULL, 'Xâu chuỗi sự kiện', 'Trả lời đúng 50 câu hỏi lịch sử, ghép nối mạch diễn biến ba cuộc kháng chiến.', 'scroll', '#b45309', '{"type": "correct_answers", "value": 50}'::jsonb, 14),
    ('tinh-thong-ba-cuoc-khang-chien', 'system', NULL, 'Tinh thông ba cuộc kháng chiến', 'Tích lũy 2.000 điểm kinh nghiệm và làm chủ trọn vẹn ba lần đánh thắng quân Nguyên Mông.', 'crown', '#b91c1c', '{"type": "xp_total", "value": 2000}'::jsonb, 15)
ON CONFLICT (code) DO NOTHING;
