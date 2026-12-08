-- 08/12/2026, người dùng: "áp dụng theo kiểu như bên Facebook" và đồng ý xóa ("Xóa, làm như Facebook"): không ai xem được mật khẩu người dùng tự đặt.
-- Bỏ hẳn bản mã hóa mật khẩu tự đặt của migration 074 (cột app_users.password_view_enc và trigger của nó): mật khẩu chỉ còn bản băm một chiều.
-- Người quên mật khẩu tự đặt lại bằng mã gửi qua email, hoặc nhờ quản trị cấp mật khẩu tạm mới.
-- Giữ nguyên mật khẩu tạm do nhà trường cấp (app_users.initial_password_enc, migration 060): quản trị xem được cho tới khi người dùng đổi ở lần đăng nhập đầu
-- (người dùng chọn "Còn xem được tới khi đổi"; trigger của 060 xóa bản đó khi người dùng đặt mật khẩu mới).
-- Bản sao lưu cũ trong hk_backups còn khóa này, nhưng phục hồi chỉ chép các cột đang có (jsonb_populate_recordset) nên không đưa bản mã hóa trở lại.
DROP TRIGGER IF EXISTS app_users_forget_password_view ON public.app_users;
DROP FUNCTION IF EXISTS public.app_forget_password_view();
ALTER TABLE public.app_users DROP COLUMN IF EXISTS password_view_enc;
