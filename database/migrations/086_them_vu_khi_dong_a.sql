-- Bổ sung 5 vũ khí đặc trưng quân đội nhà Trần (28/11/2026):
-- Trường thương Đông A, Đại đao Sát Thát, Song chùy đồng cổ, Hỏa tiễn Thần cơ và Bảo kiếm Long Tuyền.
-- Học sinh mua trong Cửa hàng và có thể chọn trực tiếp ngay trong bước Xuất trận (chiến dịch 2D).
-- Dữ liệu mẫu hệ thống (school_id IS NULL, chia sẻ qua RLS như 039_school_workspaces.sql), idempotent, không đổi bảng hay dữ liệu cũ.

INSERT INTO public.hk_shop_items (school_id, code, kind, name, description, icon, color, price, min_level, sort_order) VALUES
    (NULL, 'truong-thuong', 'weapon', 'Trường thương Đông A', 'Ngọn giáo cán dài chuyên phá kỵ binh Mông Cổ, tầm đánh xa và xuyên hàng địch.', 'swords', '#b45309', 120, 1, 4),
    (NULL, 'dai-dao', 'weapon', 'Đại đao Sát Thát', 'Thanh đại đao bản rộng chém vòng cung uy lực, quét sạch nhiều quân địch xung quanh.', 'swords', '#991b1b', 150, 2, 5),
    (NULL, 'song-chuy', 'weapon', 'Song chùy đồng cổ', 'Cặp chùy đồng uy mãnh làm choáng quân giặc và hất lùi kỵ binh tiến công.', 'shield', '#92400e', 180, 3, 6),
    (NULL, 'hoa-tien', 'weapon', 'Hỏa tiễn Thần cơ', 'Ống tên lửa chiến trường thời Trần, bắn loạt mũi tên cháy thiêu rụi chiến thuyền địch.', 'flame', '#dc2626', 220, 4, 7),
    (NULL, 'long-tuyen-kiem', 'weapon', 'Bảo kiếm Long Tuyền', 'Thanh bảo kiếm danh tướng nhà Trần, ra đòn cực nhanh kèm sóng kiếm khí vàng rực.', 'sparkles', '#d97706', 260, 5, 8)
ON CONFLICT (code) WHERE school_id IS NULL DO NOTHING;
