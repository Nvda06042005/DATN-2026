# React Bits dùng ở trang chủ

Copyright (c) 2026 David Haz. Giữ thông báo MIT + Commons Clause tại [LICENSE.md](LICENSE.md).

- Metallic Paint: `components/react-bits/metallic-paint.web.tsx` điều chỉnh từ [component TypeScript chính thức](https://github.com/DavidHDev/react-bits/blob/main/src/ts-default/Animations/MetallicPaint/MetallicPaint.tsx). Hiệu ứng chữ trang chủ giữ chữ/SVG dự phòng khi WebGL lỗi, trên điện thoại và khi giảm chuyển động.
- Dải sóng của nền trang quản trị dùng Canvas/SVG tự viết tại `components/flowing-waves.web.tsx` và `lib/flowing-waves.ts`, tham khảo hình người dùng cung cấp và phong cách https://nhathaodev.com/; không sao chép mã hay tài nguyên trang đó.

Các module Threads, Shape Magic (mây đổi dáng giữa các khối trang chủ) và cấu hình âm thanh cũ đã được xóa.
