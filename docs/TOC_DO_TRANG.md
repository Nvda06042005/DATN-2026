# Tốc độ trang: gộp lượt truy vấn

Cập nhật 03/12/2026. Người dùng: "mỗi lần test chức năng … đăng nhập lại lâu lắm".

## Nguyên nhân

Máy chủ web (Render) và cơ sở dữ liệu (Supabase) ở hai khu vực khác nhau. Đo trên bản thật: mỗi lượt đi về mất khoảng **95 ms**, trong khi cùng khu vực chỉ vài ms. Vì vậy thời gian mở trang gần như bằng số lượt đi về nối đuôi nhau, không phải do câu SQL nặng.

Trước đợt này, mỗi truy vấn của học sinh, giáo viên và quản trị trường tốn 5 lượt: mở giao dịch, đặt vai trò RLS, đặt trường, truy vấn, đóng. Mỗi yêu cầu còn tốn 3 lượt để kiểm tra phiên đăng nhập.

## Đã làm

- `backend/src/database/batch.ts`: gửi cả chuỗi câu lệnh trong một lượt. Chỉ có một dấu Sync ở cuối, nên **một câu lỗi thì cơ sở dữ liệu bỏ qua mọi câu phía sau**: đặt vai trò RLS hỏng thì truy vấn không chạy.
- `database.service.ts`:
  - Một truy vấn theo trường đi một lượt.
  - Trong giao dịch, các câu gọi cùng lúc bằng `Promise.all` đi chung một lượt, đúng thứ tự gọi. Câu mở giao dịch đi cùng lượt đầu.
  - Ngoài giao dịch, các câu chỉ đọc mà một yêu cầu gọi cùng lúc dùng chung một kết nối, một lượt. Có câu lỗi thì từng câu chạy riêng.
  - `remember()` nhớ cấu hình trong phạm vi một yêu cầu.
  - Lúc khởi động có thử một chuỗi thật. Cơ sở dữ liệu hoặc cổng nối không nhận thì tự gửi lần lượt như cũ (`batching = false`, có cảnh báo trong nhật ký).
- Kiểm tra phiên đăng nhập là một câu (`sessionUser`).
- Các màn hay dùng hỏi những phần độc lập cùng lúc.
- Cấu hình đọc ở mọi lệnh (giới hạn tần suất, cờ tính năng, phân quyền) trả ngay bản đang giữ và đọc lại ở nền (`platform/kept.ts`); nơi sửa gọi `clear()` nên có hiệu lực ngay.
- Màn chỉ xem dùng `game.peek()` thay cho `game.fresh()`: không khóa dòng người chơi, để các lệnh tải cùng một trang chạy song song. Thao tác có ghi vẫn dùng `fresh()`.
- Giao diện gọi sẵn lệnh mà màn sắp hiện sẽ cần bằng `prefetch()` (`frontend/api/client.ts`), ví dụ nhiệm vụ và giải đấu ở Bảng điều khiển.

## Khi viết chức năng mới

- Những truy vấn không phụ thuộc nhau: đặt trong `Promise.all` (hoặc `together({ ten: truyVan })`), **không** `await` nối đuôi nhau, không `await` trong vòng lặp.
- Câu sau cần kết quả câu trước thì cứ `await`; cân nhắc viết thành một câu SQL có JOIN hoặc truy vấn con.
- Mỗi phần tử gửi đi là một câu lệnh đơn, không nối nhiều lệnh bằng dấu chấm phẩy.
- Kiểm thử giữ số lượt gửi và RLS: `backend/test/db_batch.spec.ts`.

## Cách đo

Trên bản thật, `/api/database/health` báo `ping_ms` (một lượt đi về), `batching` (đang gộp lượt hay không) và `school_scope` (truy vấn thử đúng vai trò của trường). Ở máy phát triển, cho máy chủ thử nối cơ sở dữ liệu qua một cầu làm trễ 95 ms rồi đo từng trang trên trình duyệt.

Kết quả ngày 03/12/2026, cùng độ trễ 95 ms, trước và sau:

| Lệnh / trang | Trước | Sau |
|---|---|---|
| Dữ liệu trang đầu học sinh (`/api/saga/home`) | 11,7 giây | 0,9 giây |
| Mở một chặng (`/api/saga/stages/:id`) | 5,2 giây | 0,3 giây |
| Trang Hội đồng quân sự | 10,0 giây | 2,2 giây |
| Trang đầu giáo viên | 4,1 giây | 1,2 giây |
| Trang đầu quản trị trường | 12,6 giây | 1,7 giây |
| Đăng nhập | 1,8 giây | 1,1 giây |

Đợt 04/12/2026, số lượt hỏi nối đuôi của từng lệnh, trước và sau: Cửa hàng 26 → 5, hồ sơ học sinh ở trang giáo viên 18 → 5, thư nhận xét 18 → 3, hồ sơ học tập cho AI 17 → 7, lịch sử câu hỏi 13 → 4, trang lớp của học sinh 12 → 5, chi tiết câu hỏi 11 → 5, Tư liệu và Ôn tập 6 → 2.

Đăng nhập trên bản thật còn thêm thời gian kiểm tra mật khẩu đã mã hóa (máy chủ miễn phí có ít CPU); phiên giữ 30 ngày nên hiếm khi gặp.

## Lần đầu mở trang: màn chờ (11/12/2026)

Rà ngày 11/12/2026 (người dùng: "tiếp tục"). Đo trang thật trên Vercel, lần đầu vào (chưa có bộ nhớ đệm): 4–13 giây mới thấy chữ, máy chậm gấp 4 lần thì 7–16 giây, suốt thời gian đó màn hình trắng trơn. Lý do: trình duyệt phải tải khoảng 1,2 MB mã (6 MB khi giải nén) và chạy xong mới biết cần 8 phông chữ; `app/_layout.tsx` chờ đủ phông mới vẽ.

- `frontend/public/index.html` là mẫu HTML của Expo: giữ `%LANG_ISO_CODE%`, `%WEB_TITLE%`, `#root` và kiểu `expo-reset`; khi export Expo chèn mã, biểu tượng trang, màu chủ đề vào. Mẫu có **màn chờ** chỉ bằng HTML / CSS nên hiện ngay khi trang về (khoảng 0,04 giây): nền trời như `CloudSky` (bậc đầu `SKIES[0]` của `lib/cloud-sky.ts`), hai dải mây viền vàng, chữ "Hào Khí Đông A", ô "Đang tải…".
- Đoạn mã ES5 cuối trang bỏ màn chờ khi `#root` có chữ (ứng dụng đã vẽ): mờ dần 0,25 giây ngay lúc đó – khung hình đầu tiên có nội dung cũng là khung đầu của hiệu ứng mờ, nên không lộ khung trống. Không chờ thêm khung hình (`requestAnimationFrame`): bản đầu có chờ 2 khung, đo trên trang thật với CPU chậm 4 lần thì màn chờ còn che trang chủ đã vẽ xong thêm gần 2 giây. Quá 20 giây chưa xong thì đổi thành "Mạng hơi chậm, em chờ chút nhé…" kèm nút "Tải lại trang". Màn chờ không chặn chuột / chạm (`pointer-events: none`); tắt JavaScript thì ẩn (`<noscript><style>`); bật giảm chuyển động thì vòng xoay đứng yên. CSS chỉ dùng thứ Chrome 80 / Safari 14.1 hiểu (không `inset`, không `gap` của flex).
- Đo bằng Chrome riêng (`wt9_tmp/v65/s178_ab_may.cjs`), trang đăng nhập, trung vị lúc hiện nút Đăng nhập: có card đồ họa 1,22 giây có màn chờ so với 1,15 giây không có; tắt đồ họa (như máy yếu) 1,17 so với 1,08 giây. Màn chờ hiện từ 0,04 giây thay cho màn trắng. Trên trang thật, lần đầu vào: màn chờ hiện sau 0,2 giây (CPU chậm 4 lần: 0,3–0,6 giây) thay cho màn trắng tới lúc trang hiện (2–4 giây; CPU chậm 4 lần: 6–9 giây), đo bằng `s179_tai_that_man_cho.cjs`; quay chuyển cảnh bằng `s180_phim_chuyen.cjs` (không có khung trắng). Riêng Chrome SwiftShader của bộ thử `wt9_tmp/v65` thì chậm hẳn (3–6 giây); máy thật không vẽ bằng cách đó. Kịch bản trong bộ thử nên chờ `#donga-splash` biến mất thay vì đợi cố định.
- **Không tải trước phông bằng `<link rel="preload">`.** Đã thử: lợi khoảng 0,2–0,4 giây, nhưng máy chủ / bộ nhớ đệm không cho dùng lại thì phông tải hai lần, và trên mạng chỉ có HTTP/1.1 (một số proxy ở trường) tám phông chiếm hết sáu kết nối làm mã chính chậm hơn.
- Sửa màn chờ thì giữ nhẹ: không ảnh tải về, không bóng mờ lớn, không thêm hoạt ảnh. Sửa xong chạy `node --test tests/old-browser.test.cjs` và đo lại bằng `s178_ab_may.cjs` (`LOAI=card` và `LOAI=yeu`).
