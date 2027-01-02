# Cấu hình vận hành nội bộ và hồ sơ cá nhân

Theo yêu cầu ngày 06/11/2026, cổng quản lý tổng không còn màn **Hệ thống** và các tab cấu hình chung, tính năng, mẫu thư, giới hạn trường, phân quyền, giám sát, sao lưu. Thành phần giao diện kỹ thuật đã được gỡ, gồm các ô trống và ghi chú triển khai. Không xóa các bảng đang phục vụ vận hành, phân quyền hoặc bảo vệ dữ liệu trường.

Menu quản lý tổng hiện có bảy mục nghiệp vụ: Trường học, Người dùng, Thống kê hệ thống, Thông báo, Nhật ký, Hướng dẫn và FAQ, Yêu cầu hỗ trợ.

## Tự nhận cấu hình

`SystemService.settings()` trả cấu hình có hiệu lực. Khi chưa có ghi đè đã lưu, máy chủ tự nhận:

| Nội dung | Nguồn nội bộ |
| --- | --- |
| Giới hạn theo IP | `RATE_IP_PER_MIN`, nếu chưa đặt dùng chính sách 600 yêu cầu/phút |
| Giới hạn theo tài khoản | `RATE_USER_PER_MIN`, nếu chưa đặt dùng 300 yêu cầu/phút |
| Giới hạn câu hỏi AI | `RATE_AI_PER_MIN`, nếu chưa đặt dùng 20 yêu cầu/phút |
| Địa chỉ gửi thư | Giá trị đã lưu hoặc `MAIL_FROM` của dịch vụ gửi thư được cấu hình trên máy chủ |
| Tên, logo, múi giờ | Thông tin đã lưu; logo trống dùng tài nguyên thương hiệu có sẵn ở frontend |
| Lịch sao lưu | Chính sách đã lưu trong `hk_system_settings`; khởi tạo là bật, giờ 02 theo múi giờ hệ thống và giữ 7 bản |

Giá trị tự nhận không bị ghi ngược thành ghi đè trong database khi sửa một thông tin khác. Khi thay cấu hình triển khai, những giá trị chưa có ghi đè tiếp tục nhận giá trị mới. Cấu hình hiện có được giữ nguyên, không đặt lại đồng loạt.

Các API bảo trì vẫn kiểm tra vai trò/cấp quản trị như trước; chúng không có màn điều khiển trong giao diện người dùng. Phân quyền tài khoản nghiệp vụ vẫn nằm trong mục Người dùng, RLS và giới hạn phạm vi trường vẫn được máy chủ kiểm tra.

## Tác vụ vận hành

`PlatformJob` lên lịch ở `onApplicationBootstrap`, sau khi migration/database khởi tạo xong. Mỗi phút xử lý lịch thông báo/khảo sát, mỗi 5 phút kiểm tra thông báo tự động, mỗi giờ kiểm tra sao lưu hằng ngày và dọn dữ liệu vận hành hết hạn. Sao lưu vẫn tuân theo giờ, múi giờ, giới hạn dung lượng và số bản giữ lại; không tạo một bản cho mỗi phút. Máy chủ dừng/ngủ thì lịch tạm dừng và được khởi tạo khi máy chủ hoạt động trở lại.

Kiểm thử khởi động Nest với database khởi tạo chậm xác nhận lịch vẫn được tạo, sao lưu được kiểm tra tự động và lịch dừng khi máy chủ đóng. `PLATFORM_JOB=off` giữ lịch tắt trong kiểm thử.

## Bảo mật trong Hồ sơ cá nhân

Quản lý tổng và quản trị trường mở **Hồ sơ cá nhân** để xem/cập nhật thông tin và dùng phần **Đăng nhập và bảo mật**. Menu Bảo mật riêng được gỡ. Xác thực bằng ứng dụng/email, xác nhận mã trước khi bật, mật khẩu + mã khi tắt, mã dự phòng và kiểm tra vai trò đều giữ nguyên. Cập nhật email trong hồ sơ sẽ tải lại trạng thái để lựa chọn nhận mã qua email phản ánh email đã lưu.

Cập nhật 02/01/2027: người dùng gửi ảnh tab này của quản trị tổng và yêu cầu "Làm cho giáo viên và học sinh giống tương tự ảnh 2", nên giáo viên và học sinh cũng có tab **Đăng nhập và bảo mật** với xác thực hai lớp (thay cho quy tắc cũ "không đưa 2FA vào hồ sơ học sinh/giáo viên"):

- Giao diện: `AccountSecurity` chuyển từ `components/admin/PlatformOps.tsx` sang `components/profile.tsx`; `AdminWorkspace` luôn truyền nó vào `ProfileSheet` (quản trị tổng, quản trị trường, giáo viên); trang học sinh đặt nó ở Hồ sơ → Tài khoản và nút hồ sơ ở đầu trang, kèm nút Đổi mật khẩu. Lời khuyên theo vai trò: quản trị giữ câu cũ; giáo viên "quản trị trường có thể tắt giúp bạn"; học sinh xưng "em", "em báo thầy cô để quản trị trường tắt giúp".
- Máy chủ: `/api/platform/2fa`, `2fa/setup`, `2fa/enable`, `2fa/disable`, `2fa/backup-codes` mở cho mọi vai trò (`TwoFactorService`, `ELIGIBLE`); đăng nhập bằng mật khẩu hay Google đều qua bước hai khi đã bật (trang đăng nhập của trường đã có sẵn bước nhập mã). Thư mã của giáo viên, học sinh dùng mẫu `login_member` (không gọi là tài khoản quản trị).
- Người mất cả thiết bị lẫn mã dự phòng: quản trị trường mở Tài khoản của giáo viên / học sinh **trường mình** → "Tắt xác thực hai lớp" (`DELETE /api/platform/2fa/users/:id`); tài khoản quản trị vẫn chỉ quản trị tổng cấp 1 đặt lại, giáo viên không tắt giúp được ai. Tài khoản ghi "Đã bật xác thực hai lớp (ứng dụng xác thực / mã qua email)" (`two_factor` trong chi tiết tài khoản, đọc bằng kết nối chính vì vai trò cơ sở dữ liệu của quản trị trường không đọc bảng `hk_two_factor`).
- `ProfileSheet` vẫn chỉ nhận nội dung bổ sung, không tự biết token hoặc cấp quyền. Không đổi cơ sở dữ liệu: `hk_two_factor`, `hk_two_factor_codes` (migration 032, có RLS) không giới hạn vai trò, nên không có migration.

Thay đổi này không sửa cấu trúc hay dữ liệu tham chiếu PostgreSQL, nên không tạo migration mới; schema hiện tại vẫn là 41.
