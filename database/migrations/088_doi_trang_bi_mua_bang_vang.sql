-- Chuyển 2 trang phục miễn phí theo cấp (giap-da, chien-bao-vang) sang mua bằng vàng trong Cửa hàng (29/11/2026)
-- theo yêu cầu người dùng giảm đồ miễn phí, chỉ giữ đúng 3 trang bị khởi đầu mặc định (ao-dan-binh, gay-tre, co-dong-a).
-- Chỉ cập nhật mẫu hệ thống (school_id IS NULL), giữ nguyên dữ liệu sở hữu/túi đồ hiện có của học sinh.

UPDATE public.hk_shop_items
SET price = 120,
    min_level = 1,
    description = 'Giáp da bền bỉ giúp quân sĩ nhà Trần hành quân linh hoạt.'
WHERE school_id IS NULL AND code = 'giap-da';

UPDATE public.hk_shop_items
SET price = 380,
    min_level = 1,
    description = 'Chiến bào sắc vàng rực rỡ của bậc danh tướng thời Trần.'
WHERE school_id IS NULL AND code = 'chien-bao-vang';
