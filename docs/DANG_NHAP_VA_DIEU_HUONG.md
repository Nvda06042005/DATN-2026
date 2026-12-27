# Đăng nhập tại đường dẫn riêng và lịch sử menu

Cập nhật 07/11/2026 theo yêu cầu giữ khu vực của từng trường trong đường dẫn do quản trị tổng tạo.

- `/admin` là cổng quản lý tổng.
- `/donga_<mã>_<tên>_<khu vực>` mở Quản trị trường nếu không ghi vai trò. Bộ chọn vẫn có Học sinh, Giáo viên, Quản trị trường; URL `?role=...` chọn rõ vai trò. Chuyển vai trò không cấp quyền: API vẫn kiểm tra vai trò, trường, khóa tài khoản và 2FA.
- Đăng nhập mật khẩu/Google, đổi mật khẩu tạm, xác nhận hồ sơ, đổi mật khẩu chủ động và đăng xuất đều ở cùng cổng trường. Tên/logo và phần tên của đường dẫn lấy từ API theo mã trường; đường dẫn cũ sau đổi tên được thay bằng đường dẫn chuẩn, giữ role/tab.
- `/portal` vẫn là đăng nhập chung. Sau khi đăng nhập tài khoản có trường, client lấy link chuẩn từ máy chủ rồi mở link đó với vai trò được xác thực. `/school-manager-admin` chỉ còn chuyển tiếp các dấu trang cũ: đọc phiên đã lưu, tìm link đúng theo mã trường, thay địa chỉ trước khi vẽ trang hay yêu cầu đổi mật khẩu. Chưa có phiên thì tới `/portal?role=school_admin`.

## Phiên và Back/Forward

`usePortalTab` ghi mục menu vào tham số `tab` bằng router push, giữ role và đường dẫn hiện tại. Back/Forward trở lại mục trước/sau; tải lại dùng cùng tab. Link và cookie không chứa token; web lưu phiên trong localStorage (phiên nhớ trên máy) và từ 27/12/2026 thêm một bản riêng của từng tab trong sessionStorage, điện thoại dùng SecureStore như trước. Phiên riêng dùng khóa theo vai trò và mã trường; khóa vai trò cũ chỉ dùng tương thích, luôn kiểm tra `/api/auth/me` và mã trường trước khi nhận. Đăng xuất một trường không xóa phiên của trường khác. API/RLS tiếp tục là nơi quyết định quyền truy cập.

`PortalApp` kiểm tra lại phiên khi màn được focus, thay vì chỉ khi mount. Theo sửa lỗi chờ trắng ngày 07/11, các màn menu dùng lại kết quả `/me` đã xác thực tối đa 30 giây theo chính token, gộp request đồng thời; nhận diện công khai của trường được dùng lại 60 giây theo slug. Không lưu user/quyền vào localStorage. Khi render màn mới, chỉ khôi phục tức thì user đã được API xác thực trong bộ nhớ và khớp token đang lưu, vai trò, mã trường. Kết quả dưới 5 phút có thể giữ giao diện trong lúc xác minh nền, không phủ màn trắng; mở mới/tải lại trang vẫn kiểm tra máy chủ. Trở lại tab trình duyệt buộc xác minh lại; storage thay đổi ở tab khác chỉ làm tab chưa có phiên riêng (đang ở form đăng nhập) xác minh lại. Logout, đổi token và mọi API trả 401 loại kết quả cũ; phản hồi chậm không được ghi đè phiên/hồ sơ mới. Đổi thông tin trường xóa cache nhận diện. API/RLS tiếp tục kiểm tra mọi request nghiệp vụ, cache không cấp quyền.

Điều này ngăn Back mở lại dữ liệu của màn cũ đã nằm trong bộ nhớ của Expo Stack sau khi đăng xuất hoặc đổi mật khẩu. Back khi còn phiên hợp lệ không thực hiện logout. Màn chi tiết có nút quay lại riêng vẫn dùng nút của chính màn đó; lịch sử này áp dụng cho các mục menu chính.

Thư cấp tài khoản/đặt lại mật khẩu tạm tra lại trường của người nhận ở lúc gửi. Thư đang chờ từ trước khi trường đổi tên cũng nhận tên và URL hiện tại, kèm role; thư của quản lý tổng vẫn tới `/admin`. Không cập nhật template đã lưu hoặc seed; không cần migration mới.

## Ở lại trong tài khoản (03/12/2026)

Yêu cầu: "hay bị văng ra rồi phải đăng nhập lại lâu lắm… đăng nhập vô là vẫn bên trong tài khoản", áp dụng cho quản trị tổng, quản trị trường, giáo viên và học sinh.

- **Phiên giữ 30 ngày** (`TOKEN_TTL_HOURS`, mặc định 720; trước đó 12 giờ). Đăng xuất, đổi mật khẩu, khóa tài khoản vẫn làm phiên mất hiệu lực ngay. Máy dùng chung phải bấm Đăng xuất khi dùng xong.
- **`/portal` không hiện form đăng nhập khi máy còn phiên** (`components/saved-accounts.tsx`): một tài khoản thì vào thẳng (router.replace nên bấm Quay lại không rơi về trang này), nhiều tài khoản thì chọn. "Dùng tài khoản khác" mở form mà không xóa phiên. `?role=` ghi rõ vai trò thì chỉ xét phiên của vai trò đó, nên vẫn đăng nhập thêm được vai trò khác trên cùng máy.
- **Máy chủ khởi động lại / mất mạng không làm đăng xuất**: chỉ mã 401 của `/api/auth/me` mới bỏ phiên. Lỗi khác thì hiện "Đang nối lại với máy chủ…" và tự thử lại mỗi 5 giây, ở cả `PortalApp` và trang riêng của trường (trước đó trang trường báo "Rất tiếc, đã có sự cố").
- **Một chức năng lẻ trả 401** thì giao diện hỏi lại `/api/auth/me` trước khi đăng xuất. Gõ sai mật khẩu ở "Tắt xác thực hai lớp" nay trả 400 (trước là 401 nên bị đăng xuất).
- Kiểm thử: `frontend/tests/stay-signed-in.test.cjs`, `backend/test/recovery_email.spec.ts` (hạn phiên).

## Mỗi tab một phiên (27/12/2026)

Yêu cầu: "cùng 1 trang chrome á thì 1 tab đăng xuất thì tab nếu nhân đôi cũng không có được đăng xuất theo". Trước đó cả trình duyệt dùng chung một phiên trong localStorage: tab A đăng xuất là xóa phiên đó và thu hồi trên máy chủ, tab B nhận sự kiện `storage` nên đăng xuất theo.

- **Bản phiên riêng của tab** (`lib/storage.ts`): đăng nhập ghi phiên vào sessionStorage của tab và localStorage (phiên nhớ trên máy). Tab mới mở chưa có bản riêng thì đọc phiên nhớ trên máy, `/api/auth/me` xác minh xong thì giữ một bản riêng (`keepInTab`). Tab nhân đôi được Chrome chép sessionStorage nên có sẵn bản riêng.
- **Tab đã có phiên riêng không đi theo tab khác**: sự kiện `storage` (tab khác đăng nhập, đăng xuất) chỉ làm tab chưa có phiên riêng xác minh lại; tab đang ở form đăng nhập (chưa bấm Đăng xuất ở tab đó) vẫn tự vào theo khi tab khác đăng nhập.
- **Tab vừa bấm Đăng xuất** không tự vào lại bằng phiên nhớ trên máy (có thể là tài khoản khác đang đăng nhập ở tab khác), kể cả khi tab hiện lại hay tải lại, cho tới khi đăng nhập ở chính tab đó (dấu `donga_signed_out_…` trong sessionStorage của tab, `saveToken` xóa khi đăng nhập); `/portal` cũng không tự mở tài khoản nhớ trên máy của vai trò đó.
- **Đăng xuất** (`PortalApp.logout`): mỗi tab đang đăng nhập ghi một mục `donga_tab_<mã>` trong localStorage (dấu vân tay của phiên và thời điểm, không có token; xóa khi đóng tab / tải lại, mục không làm mới quá 7 ngày bị bỏ). Còn tab khác dùng cùng phiên thì chỉ đăng xuất tab này, lời nhắn "Đã đăng xuất ở tab này. Tab khác đang mở vẫn giữ đăng nhập."; tab cuối cùng đăng xuất thì thu hồi phiên trên máy chủ như trước. Đăng xuất bỏ phiên của tab và phiên nhớ trên máy nếu đó là cùng phiên, nên tab mới mở sau đó phải đăng nhập.
- **Phiên riêng của tab hết hiệu lực** (vd: đổi mật khẩu ở tab khác) trong khi máy còn nhớ phiên khác: tab thử phiên đó trước khi hiện form.
- Điện thoại (SecureStore) không có tab nên giữ như cũ.
- Kiểm thử: `frontend/tests/stay-signed-in.test.cjs` (chạy thật `lib/storage.ts` với nhiều tab giả: tab nhân đôi, tab mở thêm, mục cũ), trình duyệt `wt9_tmp/v65/s240_tab_dang_xuat.cjs` (51 mục).

## Mã đăng nhập qua email (03/12/2026)

Yêu cầu: "email phụ chưa thấy mã hoặc thấy rất lâu".

- Mã nằm ngay đầu **tiêu đề thư** ("482915 là mã xác thực đăng nhập quản trị – Đông A EDU"). Tiêu đề giống nhau thì Gmail gộp mọi mã vào một chuỗi thư và ẩn phần chữ lặp lại, dễ tưởng chưa có thư mới.
- Email chính và email khôi phục được gửi **song song**; một hộp thư lỗi không chặn hộp thư kia. Màn nhập mã ghi rõ hộp thư đã nhận (che bớt).
- Đăng nhập lại khi mã còn hạn thì gửi lại **đúng mã cũ** (tối đa 5 phút từ lần gửi đầu), nên thư tới chậm vẫn dùng được; số lần nhập sai giữ nguyên.
- Nút **Gửi lại mã** hiện sau 30 giây (trước phải chờ hết hạn 5 phút). Cả hai hộp thư đều lỗi thì vẫn vào được bước nhập mã để dùng mã dự phòng.
- `GET /api/health` → `mail`: gửi qua đâu, hôm nay còn gửi được bao nhiêu thư (Gmail cá nhân khoảng 100 người nhận mỗi ngày), lần gửi gần nhất mất bao lâu, mã lỗi gần nhất. Không có địa chỉ, khóa hay nội dung thư.

## Mật khẩu mới

Theo điều chỉnh tiếp ngày 07/11, đổi mật khẩu lần đầu, đổi chủ động và đặt lại bằng OTP (cả cổng quản lý tổng lẫn nhà trường) dùng cùng quy tắc: từ 6 đến 72 ký tự ASCII hiển thị, có chữ không dấu, số và ký tự đặc biệt; không bắt buộc chữ hoa/chữ thường. Không nhận dấu tiếng Việt, khoảng trắng (kể cả ở đầu/cuối), tab, xuống dòng, khoảng trắng Unicode hay emoji. Form có hướng dẫn bên dưới ô nhập; API cũng từ chối mật khẩu thiếu điều kiện, không chỉ kiểm tra ở trình duyệt. Báo lỗi thay vì tự bỏ dấu, trim hoặc cắt mật khẩu. Giới hạn 72 ký tự ASCII tương ứng 72 byte của Bcrypt. Chỉ áp dụng lúc đặt mật khẩu mới; tài khoản cũ (kể cả mật khẩu có dấu) và mật khẩu tạm vẫn đăng nhập được. Không cần migration.

Thông báo form liệt kê riêng điều kiện còn thiếu, không nhắc lại điều kiện đã đạt hoặc lộ giá trị mật khẩu; nhập lại sẽ xóa thông báo cũ. Ví dụ mật khẩu 5 ký tự thiếu dấu đặc biệt báo cả số lượng hiện có và điều kiện ký tự đặc biệt. Không nới quy tắc khi chỉ cải thiện thông báo.

## Các mục tạm ẩn

- Học sinh: Bộ thẻ, Kế hoạch học, Dòng thời gian, Bản đồ, Trận đánh. Cả thanh bên, Xem thêm trên điện thoại và lối tắt Trận đánh ở Luyện tập đều ẩn. URL tab cũ không mở lại mục đã ẩn.
- Giáo viên: Hành trình học và Bộ đề ẩn cả menu chính lẫn menu Tạo. Gỡ mục Trò chơi hóa của giáo viên. Giữ Quiz tương tác, soạn bằng AI, ngân hàng câu hỏi và thi đấu; trình soạn Quiz dùng mục nội bộ `studio`, không mở lại danh sách Bộ đề.
- Dữ liệu, tiến độ và chức năng quản trị trường tương ứng được giữ để bật lại sau.

## Kiểm tra

- `npm --prefix frontend run typecheck`, `npm --prefix frontend test`, `npm --prefix frontend run build`.
- `frontend/tests/school-session.test.cjs`: tách phiên trường/vai trò, chọn URL và role từ nhận diện mới trên máy chủ.
- `frontend/tests/school-navigation.browser.cjs`: chạy trên web export local; API giả lập với tài khoản `example.invalid`. Đặt `PLAYWRIGHT_MODULE`, `QA_URL`, tùy chọn `CHROME_PATH`, `QA_ARTIFACT_DIR`. Kiểm tra cả bốn vai trò ở 1440/390 px, đổi mật khẩu tạm ở trường, tên mới/URL cũ, Back/Forward/reload, chuyển tiếp link cũ, các mục ẩn, đăng xuất rồi Back, từ chối phiên trường khác. Không tạo tài khoản hay gửi thư production.
- `backend/test/smtp.spec.ts`: transport JSON giả lập kiểm tra thư của ba vai trò nhà trường tới link theo tên mới; quản lý tổng vẫn tới `/admin`. Kiểm thử phạm vi trường hiện có ở `school_link.spec.ts`.
