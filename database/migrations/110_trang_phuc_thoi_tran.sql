-- Trang phục thời Trần (14/12/2026). Người dùng: "chỗ trang phục bạn học hỏi ở chỗ trang web này (luocsuviet.online)
-- … chỉ học trang phục thời nhà Trần". Tên bộ, ba chi tiết và màu chủ đạo học theo mục trang phục thời Trần của
-- Lược sử Việt; ảnh trong ứng dụng là tranh của dự án (tô lại từ ảnh áo cũ, vẽ thêm hộ tâm, giáp ngực, đai), không lấy ảnh của trang đó.
-- 5 trang phục cũ giữ nguyên mã, giá, cấp và quyền sở hữu (học sinh đã mua vẫn còn, đang mặc vẫn mặc), chỉ đổi tên,
-- lời giới thiệu, màu và thứ tự; thêm 4 bộ mới mua bằng vàng. Chỉ đụng mẫu hệ thống (school_id IS NULL), chạy lại không đổi gì thêm.

UPDATE public.hk_shop_items AS s
SET name = v.name, description = v.description, icon = v.icon, color = v.color, sort_order = v.sort_order
FROM (VALUES
    ('ao-dan-binh', 'Áo dân nam', 'Người dân thời Trần mặc áo đen xẻ bốn vạt, quần là trắng; ai có chức thì đội khăn xanh. Trang phục mặc định của mọi nhân vật.', 'shirt', '#2a2a2c', 1),
    ('giap-da', 'Quân phục lính Lý – Trần', 'Lính thời Lý – Trần đội mũ Tứ Phương Bình Đính, mang khiên gỗ, cầm giáo tre đầu sắt.', 'shield', '#6b4a2a', 3),
    ('giap-sat', 'Giáp vảy võ sĩ', 'Dựng theo hình võ sĩ trên tấm ngói thời Trần ở Bảo tàng Lịch sử: mũ đầu hổ, giáp vảy có tấm hộ tâm che ngực, chân quấn xà cạp vải.', 'shield', '#4a3a2a', 4),
    ('chien-bao-do', 'Chiến bào Trần Quốc Toản', 'Theo tranh Đông Hồ vẽ Trần Quốc Toản: mũ trụ cắm lông đỏ, giáp ngực bằng đồng, lá cờ đỏ viền vàng đề sáu chữ "Phá cường địch, báo hoàng ân".', 'shirt', '#c0392b', 6),
    ('chien-bao-vang', 'Võ phục Trần Hưng Đạo', 'Dựng theo tượng đài Trần Hưng Đạo ở Bạch Đằng: khăn bọc búi tóc, hộ tâm kính chạm vân mây trước ngực, gươm chuôi đồng.', 'shirt', '#2f3b5c', 8)
) AS v(code, name, description, icon, color, sort_order)
WHERE s.school_id IS NULL AND s.kind = 'outfit' AND s.code = v.code;

INSERT INTO public.hk_shop_items (school_id, code, kind, name, description, icon, color, price, min_level, sort_order) VALUES
    (NULL, 'ao-dan-nu', 'outfit', 'Áo dân nữ', 'Phụ nữ thường dân thời Trần mặc áo cổ tròn bốn vạt màu đen huyền, lộ cổ áo lót trắng, mặc với váy quây đen.', 'shirt', '#2a2a2c', 100, 1, 2),
    (NULL, 'ao-giao-linh', 'outfit', 'Áo tứ thân giao lĩnh', 'Áo tứ thân có hai vạt trước, cổ giao lĩnh (cổ chéo) bản to, tóc cài trâm bạc: trang phục của phụ nữ khá giả thời Lý – Trần.', 'shirt', '#5a4030', 160, 2, 5),
    (NULL, 'quan-phuc-bao-tia', 'outfit', 'Quan phục bào tía', 'Quan lại thời Trần đội mũ Đinh Tự sơn xanh sẫm, mặc áo bào tía tay thụng rộng, thắt đai sừng tê, đi hia đen (theo sách Ngàn năm áo mũ của Trần Quang Đức).', 'shirt', '#5b1f2c', 320, 4, 7),
    (NULL, 'thuong-trieu-vua', 'outfit', 'Thường triều vua Trần', 'Trong buổi chầu thường ngày, vua Trần đội mũ Quyển Vân, mặc áo bào trắng, thắt đai Kim Long.', 'shirt', '#8a7a55', 500, 6, 9)
ON CONFLICT (code) WHERE school_id IS NULL DO NOTHING;
