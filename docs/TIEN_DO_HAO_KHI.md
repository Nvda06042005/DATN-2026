# Tiến độ xây dựng Hào Khí Đông A (theo mã HK.*)

## Trang học sinh gọn hơn, thêm Thách đấu – 04/12/2026

- Chín việc người dùng yêu cầu, xem [Hành trình Đông A, mục 16](HANH_TRINH_DONG_A.md). Migration 101.
- Phần khám phá 3D (hai mục 21/11/2026 ngay bên dưới) đã xóa khỏi mã; dữ liệu giữ nguyên.

## Thế giới khối cả 13 chặng, phần thưởng, Sổ sử Đông A – 21/11/2026 (đợt 2)

- Bản đồ khối phần 1 (1258) và phần 2 (1285) và nhiệm vụ cho 9 chặng còn lại; **bỏ cảnh nhập vai 2D** (xóa `game/explore-scene.ts`, giữ dữ liệu `content.explore` trong cơ sở dữ liệu).
- Bước mới `give` / `pick` / `drill`; danh hiệu "Người giữ làng", "Đồng lòng giữ nước"; mở tuyến vận chuyển (đi thuyền giữa hai bến); dấu ấn trên bản đồ theo chặng đã xong; Sổ sử Đông A (sắp xếp sự kiện sau mỗi cuộc kháng chiến, 30 XP lần đầu xếp đúng).
- Dân binh đặt nốt phần "cả lớp" khi em chơi một mình hoặc mất kết nối chung; vùng đầy vẫn dời khối cũ nhất. Ứng dụng gốc (22/11, người dùng chọn) nhúng thế giới khối của website trong WebView (`react-native-webview`), chuyển sẵn phiên và lớp, website ở chế độ `embed=1` ẩn khung; nút "Mở trên trình duyệt" chỉ còn dự phòng.
- 22/11: tự chơi thêm "Bình Than" (trao cờ), "Diên Hồng" (luyện đội hình, danh hiệu) "Bình Lệ Nguyên" (có trận đánh ở giữa) và "Bí mật lòng sông" (Bạch Đằng: con nước, trận Bạch Đằng) bằng chuột; đánh xong quay lại đúng chỗ vào trận; chạm xuyên núi / đá che khuất; đứng trong vùng thì tự chấm lại khi con nước đổi; sang bước khác thì cất vật đang cầm; chơi bằng chuột nốt 8 nhiệm vụ còn lại (cả 13 đã chơi trọn) – không đặt vật lên chỗ người đang đứng, dân binh không đặt sát người, không tự nhốt mình, bị vây thì tự ra chỗ trống; trên điện thoại lời thoại không còn đẩy cảnh 3D ra khỏi màn hình; đường tự tìm tránh vùng khác của bước chọn nơi / luyện đội hình; migration 082 sửa lời hiệu lệnh không dựa vào trái / phải; khung hoàn thiện Sổ sử khi đủ 3 trang.
- Migration 081 (`hk_world_awards` có RLS, bản đồ phần 1–2, `content.world` cho 9 chặng). Kiểm tra: backend world.spec 8 + saga.spec 15, frontend 214, tự chơi trọn "Vườn không nhà trống" bằng chuột trên trình duyệt thật.

## Thế giới khối vuông của bước Nhập vai – 21/11/2026

Người dùng gửi cấu trúc trò chơi khối vuông (khám phá – thu thập – chế tạo – xây dựng – nhiệm vụ – trang sử) và chọn: 3D nhìn chéo, chỉ thay bước Nhập vai, làm trọn bản đồ phần 3 (1287–1288) trước, bạn cùng lớp chơi chung trực tuyến.

- Bản đồ khối 48 × 36 ô (Thăng Long, cửa ải, trại tiền quân, kho trong núi, làng, rừng, sông Bạch Đằng có bãi bồi, đài chỉ huy, đảo Vân Đồn) và 4 nhiệm vụ: Chuẩn bị đón giặc, Trinh sát đoàn thuyền lương, Giặc cạn lương ở Vạn Kiếp, Bí mật lòng sông (đúng 5 thao tác và 3 câu giải thích người dùng đề xuất). Trận đánh sẵn có của chặng nằm trong nhiệm vụ.
- Máy chủ: `backend/src/saga/world.ts` (luật thuần), `world.hub.ts`, `world.gateway.ts` (Socket.IO `/world`), `saga.service.ts` (phiên `state.v = 2`, ghi khối của phòng, phát thay đổi sau khi giao dịch xong); API `GET/POST /api/saga/world/look`; migration 080.
- Giao diện: `game/world3d.ts` (three.js nạp động), `WorldViewport.web.tsx`, `WorldScreen.tsx`, `lib/world-map.ts`, `lib/world-socket.ts`; `ExploreScreen` mở thế giới khối khi máy chủ trả phiên khối.
- Kiểm tra: backend `world.spec.ts` + `saga.spec.ts` + `migrations.spec.ts` (60/60), frontend `tests/world.test.cjs`, chụp trên trình duyệt thật (cảnh 3D, tạo nhân vật, bạn cùng lớp vào phòng, nói chuyện, thu thập, chế tạo, điện thoại). Chi tiết và phần chưa làm: [Thế giới khối](HANH_TRINH_DONG_A.md).

## Bản đồ kể chuyện 2D theo phản hồi cụ thể – 21/11/2026

- Mở mục Nhập vai bằng bản đồ địa hình Á–Âu thật (Natural Earth public domain), vùng đỏ minh họa, mũi tên và đoàn kỵ binh. Mạch: 1206 → 1219–1221 → Kalka 1223 → Moscow 1238 → Kyiv 1240 → Đại Việt 1257/1258 → hai lần kháng chiến tiếp theo → nhận vai. Chuẩn hóa lỗi chép 2006/1233; không quy chiến dịch sau 1227 cho Thành Cát Tư Hãn trực tiếp chỉ huy.
- Có phát/tạm dừng, chuyển cảnh, chọn mốc năm, phóng/thu, bấm địa danh và nguồn sử liệu. Nhãn bản điện thoại giản lược để không đè nhau. Phần chơi dùng Phaser 2D và hình nhân vật/quân/thuyền vẽ bằng Canvas; giữ physics, bridge và API. Không đổi schema hoặc seed.
- Đối chiếu bảo tàng Royal Armouries, University of Washington, Canadian Institute of Ukrainian Studies; Bài 14 SGK/DOCX vẫn là nguồn Đại Việt. Asset, world file, bounds, checksum và giấy phép ở `frontend/assets/roleplay-atlas/`. Xem [chi tiết](NHAP_VAI_VA_INTRO.md).

## Sửa bối cảnh nhập vai thành sa bàn lịch sử 3D – 20/11/2026

- Theo phản hồi mới nhất, thay cảnh ô vuông/nhân vật khối trên web bằng phong cảnh Three.js có nền tự nhiên, cây, trại, nhà, bến, người tỷ lệ thật, kỵ binh, voi, thuyền và đội hình. Tham khảo trực tiếp các khung hình video `PjC8qsPHbkc`; tạo hình nguyên bản, không dùng tài nguyên của video.
- Áp dụng cho intro, khám phá, bộ chiến, trận thủy/bộ và Bạch Đằng. Có góc nhìn kéo/thu/phóng, mô hình dùng chung và đội quân instancing; bản Canvas dự phòng cho máy thiếu WebGL. Giữ bridge, lưới/API và mọi quyết định kết quả ở máy chủ; không đổi schema/seed Supabase.
- Kiểm thử engine thực tế không cần browser về tọa độ/raycast, nhiệm vụ, lượt chiến đấu và vòng đời. Kết xuất hình học ngoại tuyến để kiểm tra bố cục; kiểm tra đầy đủ WebGL/trình duyệt còn giới hạn do CUA không nhận diện được URL Chrome. Xem [chi tiết](NHAP_VAI_VA_INTRO.md).

## Intro lịch sử và nhập vai thế giới khối – 20/11/2026

- Đọc Bài 14, SGK trang 68–73 và đối chiếu bản Tổng hợp lịch sử. Sáu cảnh dẫn chuyện đi từ bối cảnh Đại Việt tới đế chế Mông Cổ, chuẩn bị cuối 1257, ba cuộc kháng chiến rồi nhận vai. Có nguồn và phân biệt nhân vật/lời thoại hư cấu.
- Mục Nhập vai có sa bàn khối, địa điểm khám phá, quân lệnh dạng thẻ, nút xem lại intro. Cảnh khám phá dùng nhân vật và đạo cụ voxel tạo bằng mã; giữ lưới, điều khiển, API, tiến độ và phần thưởng máy chủ. Không đổi DB hoặc seed. Xem [chi tiết](NHAP_VAI_VA_INTRO.md).

## Sảnh học sinh cuộn dọc theo kiểu VL-LEGEND – 20/11/2026

Người dùng gửi 9 ảnh trang VL-LEGEND ("Tôi muốn kiểu như này trong trang học sinh đi") và chọn: **bỏ menu trái, trang cuộn dọc**; **danh hiệu khoa cử thời Trần**; đủ bốn phần **màn mở đầu cung điện, thang danh hiệu 5 bậc, bảng xếp hạng sân khấu, thư viện tranh**.

- Khung `StudentWorkspace`: không còn menu trái / ngăn kéo; thanh trên cùng (logo, trường, chỉ số, cài đặt, thông báo, hồ sơ – đổi mật khẩu trong hồ sơ, đăng xuất) + dải nút các mục (`student-tabs`, cuộn ngang và tự cuộn tới mục đang mở trên màn hẹp). Kiểm tra lớp, `usePortalTab`, mục trước khi vào lớp giữ nguyên.
- `HomeScreen` = sảnh cuộn dọc (`StudentHall.tsx`): (1) cung điện tưởng tượng, hai nhân vật mặc trang phục theo danh hiệu hiện tại, nút cuộn giấy VÀO TRẬN tới chặng tiếp theo, dòng "Danh hiệu của em" + tiến độ tới bậc sau; (2) Học – Luyện – Ra trận, ba chiến dịch và cột nhiệm vụ / giải đấu / ôn tập / kỳ thi như trước; (3) thang 5 bậc (thẻ chọn được, khung chi tiết có ghi chú lịch sử, nguồn); (4) Bảng vàng lớp / toàn trường (tuần / tháng / từ đầu cho lớp), bục Tam khôi, hạng 4–10 và hàng của em; (5) thư viện 5 tranh (đèn sách, lều chõng, xướng danh, bảng vàng, vinh quy) mở theo danh hiệu + 3 bản đồ gốc, bấm để xem lớn.
- Danh hiệu: `lib/scholar-rank.ts` (có kiểm thử) – xong Phần 1 → Thái học sinh, Phần 2 → Thám hoa, Phần 3 → Bảng nhãn, đủ sao tối đa cả ba phần → Trạng nguyên; phần xong phải liên tiếp từ Phần 1. Chỉ hiển thị tiến độ máy chủ trả về.
- Nguồn đã đối chiếu (vi.wikipedia, 20/11/2026): Thái học sinh (từ khoa Nhâm Thìn 1232), Tam khôi (đặt năm 1247), Lê Văn Hưu (Bảng nhãn 1247, Đại Việt sử ký xong 1272), Nguyễn Hiền (Trạng nguyên 1247, tuổi chép 12 hoặc 13 – không khẳng định một con số).
- Không đổi backend, database, seed (schema vẫn 079). Kiểm tra: typecheck, frontend 191/191, kiểm tra trình duyệt cũ, ảnh chụp 1366 px và 390 px trên PostgreSQL tạm (VÀO TRẬN mở bản đồ + bảng chặng, bảng vàng lớp / trường, tranh khóa / mở, không lỗi trang).

## Giao diện học sinh THCS theo hướng phiêu lưu – 20/11/2026

- Tách khung học sinh khỏi giao diện quản trị: menu sáng, thẻ cấp độ, kinh nghiệm, vàng và chuỗi ngày, menu thu gọn trên màn hình nhỏ. Giữ hồ sơ, trang phục, cài đặt, thông báo, đổi mật khẩu và đăng xuất qua các API hiện có.
- Làm lại sảnh chọn lớp, tìm kiếm hỗ trợ không dấu và bộ lọc lớp đã tham gia; thẻ lớp minh họa thành lũy, hướng dẫn tân binh, nhiệm vụ hôm nay và tiến độ thật. Trong lớp có nút học tiếp nổi bật, ba thẻ chiến dịch, góc thành tích và nhiệm vụ. Nút, thẻ và tiêu đề các màn học sử dụng bảng màu học sinh riêng.
- Không thay đổi backend, cấu trúc dữ liệu, seed hay các luật chấm điểm/mở khóa. Supabase tiếp tục dùng migration 079; không tạo SQL chỉ để đổi giao diện. Giữ nguyên bản đồ lịch sử gốc và các chức năng của vai trò khác. Xem [giao diện học sinh](GIAO_DIEN_HOC_SINH.md).

## Cập nhật lịch Excel – 11/11/2026

Theo yêu cầu mới nhất, bỏ gói cài Lịch Đông A và quay về tham chiếu Office Store của **Mini Calendar and Date Picker (Vertex42)** trong mẫu .xlsx giáo viên và học sinh. Giữ các sửa đổi AI, xác thực và bộ đếm mã đã có. Không có migration mới. Phần ghi chép ngày 10/11 bên dưới là lịch sử, đã được thay thế; xem [hướng dẫn hiện hành](LICH_EXCEL.md).

## Lịch Đông A cho Excel – 10/11/2026 (đã thay thế)

- Bổ sung 11/11: sửa fixture hồi quy build identity để chép tài nguyên lịch như bước Expo build trước khi đóng ZIP; không bỏ qua lỗi thiếu manifest. CI frontend đã đạt ở a837687, backend 546/551 với đúng 5 lỗi AI/analytics có sẵn; lịch chưa được phát hành từ nhánh main tại thời điểm ghi chú này.
- Theo lựa chọn mới nhất, thay Vertex42 bằng Content Add-in Đông A trong mẫu giáo viên/học sinh không macro. Bấm tháng/năm mở danh sách; chọn ngày ghi đúng G cùng dòng, tính lại STT/mã, chuyển C dòng tiếp khi đủ dữ liệu. Email học sinh vẫn tùy chọn. Khi lịch mở, sửa riêng G rồi Enter cũng xử lý qua onChanged, không bắt phím toàn Excel.
- Giao diện không có liên kết Vertex42; menu quản lý/bảo mật Office giữ nguyên. Kiểm tra đúng mẫu và một ô C–G, chặn ngoài bảng, dòng ví dụ, ngày sai/tương lai, worksheet đã đổi; không tự chuyển do paste nhiều ô hoặc người cộng tác.
- Mẫu tham chiếu Registry/developer theo file ví dụ Microsoft; bộ cài riêng chỉ đăng ký đúng một ID cho Windows user hiện tại, có Status/Uninstall. Không đổi chính sách macro/PowerShell/Protected View, không có server nhận dữ liệu workbook. Nút Cài lịch Đông A ở cả hai hộp nhập. Xem [Lịch Excel](LICH_EXCEL.md).
- Kiểm tra: manifest hợp lệ bằng công cụ Microsoft; frontend 135/135 trước ca đổi worksheet bổ sung (ca mới và 17 ca liên quan đạt); backend Excel 24/24, hai phía typecheck/build; UI lịch có danh sách tháng/năm, ghi đúng ô và chọn C tiếp ở cả hai loại qua Office API giả. Open XML không thêm lỗi so với mẫu nền. Chưa xác nhận tương tác trong Excel thật khi native pipe vẫn mất kết nối. Không có migration mới.

## Điều chỉnh phạm vi quản lý theo yêu cầu ngày 06/11/2026

- Cập nhật 08/11: form Năm học chỉ có danh sách chọn năm, gỡ toàn bộ khung/nút gợi ý và ô chỉnh ngày. Khung đã xác minh chuyển vào migration **051**; máy chủ tự đặt theo năm được chọn. Bảng hiển thị 18/17 tuần **thực học** và hạn hoàn thành theo đúng văn bản từng năm, không đếm tuần lịch hoặc tự đoán thứ Bảy. Bổ sung học kỳ trống/sửa đúng mẫu sinh từ 050 trên Supabase khi backend triển khai, giữ lịch riêng, lớp và trạng thái. Quyết định 2308 tiếp tục áp dụng cho các năm sau, không tự thu thập văn bản mới. Xem [Khung năm học](LICH_NAM_HOC.md).

- Cập nhật tiếp 08/11: thêm lại ô **Mã trường** chỉ đọc, hiển thị số kế tiếp từ API riêng chỉ dành cho quản lý tổng cấp 1. API đọc trạng thái sequence hiện có và bỏ qua mã đã dùng; không gọi `nextval`, không giữ chỗ hay tạo trường khi mở/đóng form, phản hồi `no-store`. Tạo trường vẫn cấp mã chính thức trong giao dịch và hiện số trả về (có thể khác số xem trước nếu người khác vừa tạo trường). Không gửi mã xem trước từ client, không đổi database/schema 049. Bỏ câu “Tự sinh khi lưu” và đoạn chú thích dài.
- Sửa lỗi chờ kiểm tra phiên khi chuyển menu/Back ngày 07/11: dùng lại kết quả API xác thực theo token trong 30 giây và nhận diện trường công khai trong 60 giây; xác minh nền không che nội dung đã xác thực, vẫn chặn phiên khác vai trò/trường. Logout/đổi token/401 xóa kết quả; storage đổi hoặc quay lại tab trình duyệt buộc xác minh. Không thay đổi backend/RLS/schema. Thông báo mật khẩu nêu đúng phần còn thiếu, ví dụ 5/6 ký tự và thiếu ký tự đặc biệt; quy tắc 6 ký tự/không dấu/không cách giữ nguyên. Hồi quy trình duyệt có API /me chậm 2 giây, đếm request khi chuyển menu/Back, hết phiên và đăng xuất ở tab khác.
- Cập nhật tiếp 07/11 theo yêu cầu giảm độ phức tạp và không dấu/không cách: bỏ mốc 12 và yêu cầu đủ chữ hoa/thường. Mật khẩu mới từ 6 đến 72 ký tự ASCII hiển thị, có chữ không dấu, số và ký tự đặc biệt; không nhận khoảng trắng đầu/cuối/ở giữa, tab, xuống dòng, dấu tiếng Việt hoặc ký tự Unicode. Quy tắc thống nhất tại API đổi/đặt lại mật khẩu và form lần đầu/chủ động/quên mật khẩu của cả bốn vai trò; báo lỗi thay vì tự bỏ dấu, trim hoặc cắt mật khẩu. Mật khẩu cũ/tạm vẫn đăng nhập được để người dùng đổi mật khẩu; không đổi hash hay thu hồi phiên hàng loạt. Không thay đổi database/schema 048. Đây là quy tắc riêng của Đông A theo yêu cầu, không khẳng định là chính sách Facebook.
- Cập nhật 07/11: cổng `donga_*` giữ nguyên đường dẫn trường sau đăng nhập/đổi mật khẩu tạm, mặc định chọn Quản trị trường; vai trò ghi rõ trong URL. Link `/school-manager-admin` cũ chỉ chuyển tiếp theo trường của tài khoản. Thư cấp/đặt lại tài khoản lấy link và tên trường hiện tại lúc gửi. Menu cả bốn vai trò ghi `tab` vào lịch sử, Back/Forward/tải lại giữ đúng mục; kiểm tra lại phiên khi focus để Back sau logout không mở màn cũ. Phiên tách theo vai trò/mã trường. Tạm ẩn năm mục của học sinh và Hành trình học/Bộ đề của giáo viên, gỡ Trò chơi hóa giáo viên; giữ dữ liệu và chức năng quản trị trường. Không đổi schema (048). Chi tiết và kiểm thử: [Đăng nhập và điều hướng](DANG_NHAP_VA_DIEU_HUONG.md).
- Cập nhật 07/11: **Tạo tài khoản quản trị** có danh sách cuộn/gõ tìm cho họ tên, email và trường. Tài khoản quản trị viên đầu tiên tạo cùng trường xuất hiện từ API đã lưu; chọn người tự điền tên/email/điện thoại/trường, chọn trường trước thì lọc người theo trường. Phân trang, hủy kết quả tìm cũ, báo lỗi/thử lại; chọn tài khoản đã tồn tại mở hồ sơ thay vì tạo trùng. Kiểm tra trình duyệt bằng `frontend/tests/admin-suggestions.browser.cjs` với API giả lập: tạo trường → tìm người vừa tạo, phân trang người/trường, tự điền, phạm vi trường, tìm liên tục, lỗi/thử lại và cấp người mới trên màn 1440/390 px. Không đổi schema; giữ migration 048.
- Cập nhật ngày 07/11: Thống kê hệ thống gộp thành **một Dashboard** gồm tổng quan, nội dung, sử dụng và AI; bỏ bốn tab cũ. Nội dung dùng thẻ và thanh trạng thái; hoạt động giữ lọc ngày/tuần/tháng, AI giữ 7/30/90 ngày và chi phí/token/báo sai. Nút Làm mới cập nhật tất cả các khối, lỗi một nguồn không che những khối còn lại.
- Cập nhật danh mục trường: bổ sung mã nguồn chữ/dài, tìm một ký tự/chữ viết tắt/tên trước sáp nhập; mã Đông A tự sinh với migration **042**, mã tham chiếu danh mục lưu riêng. Chọn trường điền địa bàn/địa chỉ có trong nguồn; bỏ ba ô liên hệ và gom thông tin Quản trị viên trường đầu tiên. Form cấp quản trị viên dùng tìm trường có phân trang. Không tạo trường hàng loạt khi chỉ nhập danh mục gợi ý. Nguồn, phạm vi và quy trình kiểm tra logo: [Danh mục trường](DANH_MUC_TRUONG.md).
- Thống kê hệ thống có Dashboard mới: thẻ trường/học sinh/giáo viên/người dùng hoạt động, cơ cấu vai trò và hai biểu đồ đường tương tác (người dùng mỗi ngày so với trung bình trượt 7 ngày; bài học hoàn thành so với lượt làm quiz). Chọn 7/14/30 ngày, xem số khi rê chuột/chạm hoặc qua nút trước/sau, ẩn/hiện từng đường và làm mới. Ngày dựa theo lịch máy chủ tại Việt Nam, API trả đủ 30 ngày kể cả ngày 0; trung bình chỉ hiện khi đủ 7 ngày. Các mục Nội dung/Sử dụng/AI và phạm vi báo cáo của trường giữ nguyên. Không đổi schema hay seed.
- Form **Tạo tài khoản quản trị** trong Người dùng cố định loại tài khoản **Quản trị viên trường**, không có lựa chọn quản trị tổng hoặc ô cấp quản trị. Trường là bắt buộc; yêu cầu tạo tài khoản luôn gửi `role: school_admin` và trường được chọn, không gửi `admin_level`. Không đổi vai trò/cấp của tài khoản hiện có và không thay đổi database.
- Yêu cầu mới nhất: gỡ toàn bộ màn Hệ thống khỏi giao diện; quản lý tổng còn **7 mục nghiệp vụ**. Chuyển xác thực hai lớp vào **Hồ sơ cá nhân → Đăng nhập và bảo mật** của quản lý tổng/quản trị trường, gỡ menu Bảo mật riêng. Máy chủ tự nhận cấu hình vận hành từ giá trị đã lưu/môi trường triển khai; lịch nền tảng đợi database sẵn sàng để tự xử lý lịch và kiểm tra sao lưu. Không thay đổi schema/dữ liệu tham chiếu. Chi tiết: [Cấu hình vận hành nội bộ](CAU_HINH_VAN_HANH.md).
- Sửa điều kiện khởi động job gợi ý: lên lịch ở `onApplicationBootstrap` sau khi database/migration hoàn tất, thay vì `onModuleInit` chạy song song với database. Kiểm thử Nest khởi tạo database chậm tái hiện lịch bị bỏ qua trên bản cũ và xác nhận bản sửa tự lên lịch.
- Theo yêu cầu tiếp theo cùng ngày, ẩn toàn bộ cấu hình thuật toán ở admin và thẻ gợi ý ở học sinh. Gỡ API cấu hình/hiển thị/tính lại/phản hồi; thuật toán chỉ chạy nền sau khởi động và mỗi giờ, phân trang hết người đủ điều kiện. Một chính sách chung `hk_reco_settings(id=1)` cho toàn hệ thống; không có cấu hình riêng theo học sinh. Mục còn lại của học sinh đổi thành “Kế hoạch học”. Migration **041** ghi chú chính sách nội bộ và sửa đúng FAQ mẫu cũ; giữ nguyên các tham số đã lưu và FAQ do quản trị tự biên tập. Chi tiết: [Quy ước thuật toán gợi ý](THUAT_TOAN_GOI_Y.md).
- Rà soát bổ sung theo yêu cầu xóa dữ liệu admin thừa: migration **040** xóa sáu bảng quản trị nội dung cũ không còn mã chạy sử dụng (`app_content_history`, `app_curriculum_nodes`, `app_question_bank`, `app_ai_sources`, `app_hero_cards`, `app_exp_rules`). Các bảng của chín mục còn giữ và kho nội dung/game/AI/nghiên cứu đang dùng trong trường được giữ nguyên. Xóa thành phần `RootGame` không còn được gọi; giao diện trò chơi hóa của trường vẫn dùng các thành phần riêng.
- Quản lý tổng `/admin` còn đúng 9 mục: **Trường học, Người dùng, Thống kê hệ thống, Thông báo, Nhật ký, Hướng dẫn và FAQ, Bảo mật, Hệ thống, Yêu cầu hỗ trợ**.
- Kho lịch sử, bài học, ngân hàng câu hỏi, bộ đề, hành trình, duyệt nội dung, mô phỏng/mini-game, game thẻ tướng, trò chơi hóa, AI Tutor và nghiên cứu nằm trong cổng quản trị trường. Đây là chuyển chức năng và dữ liệu theo trường, không chỉ đổi menu.
- Migration **039** bổ sung sở hữu và RLS của vai trò nội bộ `dong_a_workspace_scope`. Phạm vi luôn lấy từ tài khoản đã xác thực; API không dùng trường do người gọi tự khai. Mẫu hệ thống cũ được giữ và chỉ đọc; trường tạo hoặc sao chép bản riêng để chỉnh sửa. Các tham chiếu FK chéo trường bị chặn ở database. Quyền giáo viên/học sinh và quyền quản lý toàn nền tảng của quản lý tổng được giữ tại API.
- Cấu hình game/AI, danh mục cấp độ, hành trình mặc định, chỉ mục RAG, bộ nhớ đệm, hạn mức và dấu chốt giải đấu tách theo trường. Khóa AI riêng lưu mã hóa; khóa hệ thống không sao chép và không hiện gợi ý ký tự cuối ở cổng trường. Cấu hình mô hình riêng của trường chỉ dùng endpoint HTTPS của OpenAI/Anthropic; cấu hình hệ thống vẫn do máy chủ quản lý.
- Kiểm thử mới `workspaces.spec.ts`: hai trường có toàn bộ màn được chuyển, tạo/sửa dữ liệu riêng, chống truy cập chéo/giả `school_id`, bảo vệ mẫu chung, kiểm tra FK và cách ly RAG/cache. Kiểm thử hồi quy cũ cập nhật các quyền trường mới được yêu cầu; quyền học sinh/giáo viên vẫn bị chặn tương ứng.
- Ma trận quyền bổ sung đúng các quyền được chuyển cho quản trị trường, bao gồm công cụ AI. Nút hành trình dùng quiz mẫu vẫn thuộc trường soạn; bắt đầu chơi khóa người chơi thay vì khóa mẫu dùng chung. Tác vụ gợi ý chạy nền cũng dùng phạm vi của từng học sinh.

Nguồn: `fuction list/HaoKhiDongA_DanhSachChucNang_ver0.1 (1).xlsx` (348 chức năng, 12 sprint). Tài liệu này ghi **Sprint 1 đến Sprint 12**
(356 chức năng; riêng Sprint 5–8 theo ver0.1, phần ver0.2 còn lại ghi ở bên dưới) đã làm được gì, quyết định đã chọn khi đặc tả chưa nói rõ, và những gì cố ý chưa làm. Phân tích đối chiếu ban đầu: `DOI_CHIEU_HAO_KHI_V01.md`.

**Từ 01/11/2026 đặc tả có bản `ver0.2`** (408 chức năng; viết lại Sprint 5–8, thêm 60 chức năng, sửa 10). Đối chiếu và các điểm cần chốt: `DOI_CHIEU_HAO_KHI_V02.md`.
Đang làm ver0.2 theo thứ tự Sprint 5 → 6 → 7 → 8; tiến độ nằm ở mục "ver0.2" cuối các bảng Sprint tương ứng (Sprint 5 ver0.2: lộ trình dạng đường đi, đã làm; Sprint 6 ver0.2: game thẻ tướng, đã làm trừ Sa bàn 3D; Sprint 7–8 ver0.2: đã làm nốt ở mục "Sprint 7–8 theo ver0.2" bên dưới). **Sprint 9 (AI Tutor), Sprint 10 (gợi ý học tập, thống kê, báo cáo), Sprint 11 (thông báo, hỗ trợ, cấu hình hệ thống, 2FA) và Sprint 12 (khảo sát, nghiên cứu) đã làm** theo yêu cầu chạy tiếp Sprint 9–12, làm trước khi xong Sprint 7–8 ver0.2.

Kiểm thử: `cd backend && npm run build && npm test` (PostgreSQL tạm, HTTP thật; 428 bài trong 36 tệp, gồm migration trên dữ liệu cũ, Sprint 1–8, quản trị trường, kho lịch sử, chấm điểm, nội dung học mẫu, trò chơi hóa, mô phỏng trận đánh, lớp học, bài tập, bản đồ rẽ nhánh, lộ trình dạng đường đi, thi đấu trực tiếp, bộ máy trận thẻ tướng game thẻ tướng, AI Tutor, gợi ý học tập, thống kê, báo cáo, nền tảng hệ thống, khảo sát và nghiên cứu);
`cd frontend && npm run typecheck && npm run build`. Mỗi bài kiểm thử ghi mã HK.* trong tên.

## Sprint 1 – xác thực, tài khoản, hồ sơ, trường học, người dùng (40 chức năng)

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.001, HK.GV.001, HK.QT.001, HK.AD.001 | Xong | Đăng nhập bằng tên đăng nhập, email hoặc mã học sinh; 5 lần sai khóa 15 phút **theo tài khoản** (đổi qua lại tên/email/mã không né được); mỗi vai trò một cổng (`/hoc-sinh`, `/giao-vien`, `/school-manager-admin`, `/admin`, `/portal` chung cho giáo viên và học sinh) |
| HK.HS.002 | Xong, **cần cấu hình** | Máy chủ kiểm tra mã Google qua `oauth2.googleapis.com/tokeninfo`, chỉ học sinh và chỉ khi email trùng đúng một tài khoản. Cần `GOOGLE_CLIENT_ID` (backend) và `EXPO_PUBLIC_GOOGLE_CLIENT_ID` (frontend); chưa có thì nút ẩn. Kiểm thử dùng bản giả lập, chưa thử với Google thật |
| HK.HS.003 | Xong | Đăng ký tự học bằng email + OTP 5 phút; tài khoản không thuộc trường, không vào lớp được (trả lời rõ ràng). Đặc tả ghi "cân nhắc bỏ" nhưng ma trận phân quyền cho phép nên đã làm |
| HK.HS.004 | Xong | Mật khẩu tạm chặn mọi route trừ đổi mật khẩu / hồ sơ / đăng xuất; sau đó học sinh xác nhận hồ sơ (họ tên, mã, ngày sinh, trường, lớp, email) |
| HK.HS.005, HK.GV.002, HK.QT.002 | Xong | Quên mật khẩu bằng OTP 6 số, 5 phút, dùng một lần, sai 5 lần thì vô hiệu; luôn trả lời giống nhau để không lộ tài khoản; cần cấu hình gửi thư |
| HK.HS.006/007, HK.GV.003/004, HK.QT.003/004, HK.AD.003/004 | Xong | Đổi mật khẩu (từ 6 ký tự, chữ không dấu + số + ký tự đặc biệt, không khoảng trắng, không bắt buộc hoa/thường, phải khác mật khẩu cũ) làm token cũ hết hiệu lực; đăng xuất thu hồi đúng phiên đó |
| HK.HS.008 | Xong | Mã lớp 6 ký tự (không có I, O, 0, 1), không mật khẩu; học sinh thuộc nhiều lớp; mã của trường khác trả như mã sai; lớp lưu trữ, tắt tự tham gia, năm học đã kết thúc đều từ chối |
| HK.HS.009/010, HK.GV.005/006, HK.QT.005, HK.AD.005 | Xong | Mỗi vai trò chỉ tự sửa trường được phép (học sinh: biệt danh, ảnh, giới thiệu; giáo viên: điện thoại, ảnh, giới thiệu; quản trị: họ tên, email, điện thoại, ảnh). **Ảnh đại diện chỉ nhận liên kết https**, chưa tải tệp lên |
| HK.AD.011–016 | Xong | Danh sách/lọc trường; thêm trường **chọn từ danh mục (mã Bộ GD&ĐT, khu vực, logo chính thức tự điền; đường dẫn riêng `donga_<mã>_<tên>_<khu vực>` làm cổng đăng nhập của trường)** **kèm quản trị viên đầu tiên và thư mật khẩu tạm**; sửa (có logo https); vô hiệu hóa thu hồi mọi phiên của trường; **xóa trường là xóa luôn toàn bộ tài khoản và dữ liệu của trường (08/11/2026)** |
| HK.AD.018–025 | Xong | Danh sách/lọc người dùng; tạo quản trị tổng cấp 1/2 và quản trị viên trường; sửa; đổi vai trò; khóa **bắt buộc ghi lý do** (hiện lý do khi họ đăng nhập); đặt lại mật khẩu; **theo yêu cầu mới nhất 08/11/2026, quản trị tổng được xóa riêng từng tài khoản kể cả đã đăng nhập/có dữ liệu**; chặn tự xóa và cấp 2 xóa quản trị tổng |
| HK.SYS.015 | Xong | JWT + vai trò kiểm tra ở mọi route; quản trị trường chạy trong Row-Level Security của trường mình (kiểm thử truy vấn thiếu `WHERE school_id`); nhật ký thao tác không ghi mật khẩu |

## Sprint 2 – trường, năm học, giáo viên, học sinh, lớp, kho dữ liệu lịch sử (45 chức năng)

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.QT.010/011 | Xong | Xem và sửa tên hiển thị, logo, địa chỉ, liên hệ; không tự đổi mã trường hay vô hiệu hóa |
| HK.QT.012 | Xong | Năm học là bảng riêng; mỗi trường một năm đang hoạt động; kích hoạt, kết thúc; **năm đã kết thúc không sửa được** lớp, học sinh trong lớp, khối |
| HK.QT.013 | Xong | Thêm/bật/tắt/xóa khối 6–9 theo năm học; không tắt/xóa khối còn lớp; năm mới chép khối từ năm trước |
| HK.QT.014–016, 018–021, 023 | Xong | Giáo viên: thêm (email bắt buộc), tìm/lọc (tên, email, trạng thái; bộ môn đã bỏ 08/11/2026), sửa, khóa/mở khóa, đặt lại mật khẩu, xóa khi chưa có dữ liệu, xuất Excel |
| HK.QT.017 | Xong | Nhập Excel có **xem trước** báo lỗi từng dòng (trùng email trong file và trong hệ thống, thiếu dữ liệu, sai định dạng) rồi lưu các dòng hợp lệ; trả mật khẩu tạm một lần và tải CSV |
| HK.QT.022 | Xong | Một lớp nhiều giáo viên (`app_class_teachers`); cột `teacher_id` cũ chỉ còn để đọc dữ liệu trước đây |
| HK.QT.024–028, 030–032, 034 | Xong | Học sinh: thêm (mã, ngày sinh, giới tính, lớp), tìm/lọc (tên, mã, khối, lớp, trạng thái), sửa, nhập Excel có xem trước (kể cả cột Lớp), khóa, đặt lại mật khẩu, xóa, xuất Excel. Mã học sinh duy nhất trong trường, được phép trùng giữa các trường (nên đăng nhập bằng mã chỉ dùng được khi mã là duy nhất toàn hệ thống; luôn dùng được tên đăng nhập hoặc email) |
| HK.QT.029 | Xong | Chuyển lớp **cùng khối và cùng năm học**; dữ liệu học giữ nguyên (lên lớp dùng nhân bản lớp) |
| HK.QT.035–038 | Xong | Danh sách lớp (lọc năm, khối, giáo viên, từ khóa), tạo (khối phải đang bật, tên không trùng trong năm), sửa, lưu trữ/khôi phục, xóa **chỉ khi lớp chưa có học sinh** |
| HK.QT.039 | Xong | Xếp nhiều học sinh vào lớp (chọn hoặc Excel có xem trước), gỡ khỏi lớp |
| HK.QT.040 | Xong | Nhân bản lớp sang năm học mới: khối + 1, học sinh và giáo viên được chọn; lớp khối 9, lớp trùng tên, khối chưa bật được bỏ qua kèm lý do |
| HK.AD.028–031 | Xong | Cuộc kháng chiến, nhân vật (vua, tướng lĩnh, quan lại, khác), tìm/lọc, thêm |
| HK.AD.032/033 | Xong | Sửa lưu phiên bản; không xóa khi còn liên kết hoặc đang công bố |
| HK.AD.034–036, 038, 039 | Xong | Sự kiện, địa điểm (tên gọi xưa – nay, **chọn tọa độ trên bản đồ**, bản web), trận đánh (nối sự kiện, địa điểm, nhân vật, mã mini-game), tư liệu gốc, thuật ngữ |
| HK.AD.037 | Một phần | Xem dòng thời gian theo cuộc kháng chiến và đổi thứ tự **bằng nút mũi tên**, chưa kéo thả; mỗi lần đổi lưu một phiên bản |
| HK.AD.038 (tệp đính kèm) | Một phần | Tư liệu nhận **liên kết https** tới ảnh/PDF, chưa tải tệp lên (cần kho lưu trữ tệp) |
| HK.AD.040 | Xong | Nháp → Đã kiểm chứng → Công bố: không nhảy cấp; công bố phải sau khi cha (cuộc kháng chiến, địa điểm, sự kiện) đã công bố; **sửa nội dung bản ghi đã kiểm chứng/công bố đưa nó về Nháp**; ghi người và thời điểm |
| HK.AD.041 | Xong | Xuất JSON và Excel; nhập JSON/Excel có xem trước; mọi bản ghi nhập vào ở trạng thái Nháp |
| HK.AD.042 | Xong | Danh sách phiên bản, so sánh hai phiên bản (kể cả liên kết), khôi phục (về Nháp) |

Dữ liệu khởi tạo (migration 016): 3 cuộc kháng chiến, 17 nhân vật, 12 địa điểm, 11 sự kiện, 6 trận đánh, 2 tư liệu, 8 thuật ngữ, lấy từ nội dung đã có trong dự án.
**Tất cả ở trạng thái Nháp** vì chưa ai kiểm chứng với sách giáo khoa; không ghi số quân của kháng chiến lần hai và ba (các nguồn chưa thống nhất);
chỉ 2 địa điểm (Thăng Long, Vân Đồn) có tọa độ vì vị trí hiện nay không tranh cãi, còn lại để quản trị tổng chọn trên bản đồ.

## Sprint 3 – học sinh học trên bản đồ hành trình, đọc kho lịch sử (32 chức năng)

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.017/018 | Xong | Trang chủ ba cuộc kháng chiến: năm, địa danh tiêu biểu, % hoàn thành, sao; điểm, **chuỗi ngày học** (tính từ nhật ký học tập, chưa có việc chạy 0h và đóng băng chuỗi: Sprint 5); gợi ý nút kế tiếp và luyện câu đã sai |
| HK.HS.019 | Xong | Bản đồ nhiệm vụ gồm các nút nối tiếp (bài học, câu hỏi, trận đánh, tư liệu, Quyết chiến), avatar ở nút hiện tại. Dựng bằng thành phần React Native (không dùng SVG/Canvas); vị trí nút theo thứ tự, kéo thả vị trí và nhánh rẽ thuộc Sprint 7 (HK.GV.022) |
| HK.HS.020, HK.SYS.007 | Xong | Hoàn thành nút (đạt điểm tối thiểu) mới mở nút sau; trận Quyết chiến luôn ở cuối; tư liệu mở khi hoàn thành nút gắn với nó. Trạng thái mở khóa tính ở máy chủ khi đọc, không tin dữ liệu từ trình duyệt |
| HK.HS.021/022 | Xong | Chi tiết nút: loại, mục tiêu, thưởng, sao, điểm cao nhất, tư liệu sẽ mở. Sao: chưa đạt 0; đạt ngưỡng 1; đúng từ 80% thì 2; đúng tuyệt đối hoặc đúng từ 90% và dùng không quá 70% thời gian thì 3; chơi lại để tăng sao |
| HK.HS.023 | Xong | Mỗi nút của hành trình đang học là một nhiệm vụ (đang làm / đã xong / chưa mở, điều kiện, thưởng); nhiệm vụ hằng ngày, hằng tuần (HK.HS.024, Sprint 5) có tab “Nhiệm vụ” với tiến độ và thưởng. Hai nguồn này đã đủ cho mô tả; ghi “Một phần” ở Sprint 3 chỉ vì khi đó chưa có nhiệm vụ ngày/tuần |
| HK.HS.025/026 | Xong | Dòng thời gian sự kiện và trận đánh; lọc theo cuộc kháng chiến, nhân vật, địa điểm và khoảng năm (ô “Từ năm / Đến năm”, 1258–1288) |
| HK.HS.027 | Xong (web) | Bản đồ Leaflet + OpenStreetMap: bấm điểm xem địa danh, sự kiện, trận đánh, tư liệu. Trên điện thoại chỉ hiện danh sách địa danh |
| HK.HS.029/030 | Xong | Bài học gồm khối văn bản, hình, video (liên kết mở ngoài, chưa nhúng), bản đồ; thời lượng và tiến độ đọc (lưu ở máy chủ, chỉ tăng); hoàn thành khi đọc hết và đúng mọi câu kiểm tra nhanh (làm lại không giới hạn); sao 3 nếu đúng ngay lần đầu, 2 nếu sai trước đó |
| HK.HS.031/032/034 | Xong | Hồ sơ nhân vật (vua, tướng, quan, khác), sự kiện, địa điểm kèm nhân vật/trận đánh/tư liệu liên quan; chỉ nội dung **Công bố** |
| HK.HS.033 | Xong | Hồ sơ trận đánh đủ bối cảnh, lực lượng, diễn biến, kết quả, bản đồ; **ba nút chơi ngay** (học sinh): “Ra trận bằng thẻ tướng”, “Mô phỏng quyết định của chỉ huy” và “Mini-game liên quan” (mini-game của đúng cuộc kháng chiến hoặc cùng loại với `minigame_key` của trận xếp trước, rồi mini-game chung); chỉ hiện mục đã phát hành |
| HK.HS.035/036 | Xong | Tìm không dấu trên nhân vật, sự kiện, địa điểm, trận đánh, tư liệu, thuật ngữ; từ điển thuật ngữ |
| HK.HS.037 | Xong | Một ghi chú riêng cho mỗi bài học hoặc tư liệu đã mở khóa |
| HK.HS.038–042 | Xong | Danh sách tư liệu với trạng thái khóa/mở (tư liệu khóa chỉ lộ tên và nút cần hoàn thành, **không lộ nội dung** kể cả trong tìm kiếm), lọc theo cuộc kháng chiến, loại, nhân vật, trạng thái, yêu thích; chi tiết nguyên văn – phiên âm – dịch nghĩa – chú giải – nguồn; yêu thích |
| HK.GV.018 | Xong | Thư viện hành trình mẫu của hệ thống và của trường (chỉ bản đã phát hành), xem nội dung từng nút |
| HK.GV.019 | Xong | Tạo trống hoặc từ mẫu cùng cuộc kháng chiến; giao cho lớp mình phụ trách (việc giao tự phát hành, phải đủ điều kiện). Học sinh trong lớp học theo hành trình giao mới nhất của cuộc kháng chiến đó, nếu không có thì theo hành trình mặc định của hệ thống. Ảnh nền hiển thị đầu bản đồ. Xếp lịch bắt đầu/kết thúc và nhiều hành trình cùng lúc: HK.GV.026 (Sprint 7) |
| HK.GV.020/021 | Xong | Thêm nút theo loại, nội dung chọn từ kho (bài học đã công bố, bộ đề của mình/trường/hệ thống, trận đánh, tư liệu); sửa, đổi thứ tự bằng nút mũi tên, xóa nút chưa có học sinh hoàn thành; khi đã có học sinh hoàn thành thì chỉ đổi tên, biểu tượng, mục tiêu, điểm thưởng |
| HK.AD.043 | Xong | Quản trị tổng soạn hành trình mẫu cho ba cuộc kháng chiến; phát hành (nội dung liên quan phải đã công bố, bộ câu hỏi không rỗng); đặt hành trình **mặc định** (mỗi cuộc kháng chiến một hành trình, phải kết thúc bằng Quyết chiến) |
| HK.AD.044 | Xong | Soạn bài học bằng khối nội dung (văn bản, hình, video, bản đồ chọn tọa độ), gắn dữ liệu lịch sử và tối đa 3 câu kiểm tra nhanh; nháp → công bố. Trình soạn là danh sách khối, chưa phải trình soạn văn bản có định dạng |
| HK.SYS.014 | Xong | Nhật ký sự kiện học tập (`hk_events`): trả lời, bắt đầu/kết thúc làm bài, hoàn thành nút và bài học, xem bài/tư liệu/nhân vật/sự kiện/trận đánh/địa điểm/bản đồ/dòng thời gian, tìm kiếm. Chỉ ghi cho học sinh, chưa có báo cáo hay AI đọc (các sprint sau) |

## Sprint 4 – ngân hàng câu hỏi, bộ đề, làm bài (24 chức năng)

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.043/044 | Xong | Làm bài ở nút: mỗi lần một câu, số câu và điểm hiện tại. Sáu dạng: một đáp án, nhiều đáp án, đúng/sai, điền khuyết, sắp xếp thứ tự (nút mũi tên), kéo thả địa danh lên bản đồ (chạm vào bản đồ để đặt; chỉ bản web). Máy chủ giữ đề, chấm điểm và chỉ gửi đáp án **sau khi đã trả lời** |
| HK.HS.045 | Xong | Đồng hồ mỗi câu (mặc định 20 giây, bộ đề/câu có thể đặt riêng) do máy chủ tính; trả lời muộn quá 3 giây ân hạn bị tính hết giờ; đúng và nhanh được thưởng tối đa nửa điểm gốc của câu. Đồng hồ câu kế chỉ chạy khi học sinh bấm sang câu |
| HK.HS.046 | Xong | Sau mỗi câu: đúng/sai/hết giờ (có chữ và biểu tượng, không chỉ màu), đáp án đúng, giải thích, mục lịch sử liên quan (chỉ mục đã công bố); sau bài: tổng kết, xem lại từng câu |
| HK.HS.048 | Xong (phần điểm) | Các câu sai gom lại; luyện tối đa 10 câu mỗi lượt, làm đúng thì gỡ khỏi danh sách và cộng 10 điểm (một lần cho mỗi lần sai). "Hồi tim" thuộc cơ chế tim HK.HS.047 (Sprint 5) |
| HK.HS.049 | Xong | Lịch sử làm bài có phân trang, điểm, đúng/sai, thời gian, xem lại từng câu |
| HK.HS.050 | Xong | Quyết chiến cuối chiến dịch: đạt từ 70% (đặt riêng được) mới hoàn thành; hoàn thành nút cuối là hoàn thành chiến dịch |
| HK.GV.030/031 | Xong | Danh sách theo kho (của tôi / trường / hệ thống) và theo chủ đề; lọc theo từ khóa không dấu, cuộc kháng chiến, dạng, độ khó, mục lịch sử gắn kèm; phân trang |
| HK.GV.032/033 | Xong | Tạo/sửa đủ sáu dạng; kiểm tra cấu trúc ở máy chủ (số lựa chọn, đáp án đúng, số chỗ trống khớp đề, địa danh trong khung Việt Nam…); mỗi lần sửa có đổi nội dung sinh một phiên bản, xem được lịch sử |
| HK.GV.034 | Xong | Chỉ xóa câu do mình soạn trong kho riêng, chưa nằm trong bộ đề, bài học và chưa có học sinh trả lời |
| HK.GV.035/036 | Xong | Nhập Excel theo mẫu (một đáp án, nhiều đáp án, đúng/sai, điền khuyết, sắp xếp) có xem trước báo lỗi từng dòng, lưu các dòng hợp lệ; xuất danh sách đã lọc. Dạng kéo thả bản đồ chỉ tạo trên giao diện |
| HK.GV.037 | Xong | Gắn câu hỏi với cuộc kháng chiến, nhân vật, sự kiện, địa điểm, trận đánh, tư liệu; lọc theo liên kết. Thống kê điểm yếu theo chủ đề sẽ dùng nhật ký sự kiện ở sprint báo cáo |
| HK.GV.039, HK.QT.041 | Đã bỏ 27/12/2026 (người dùng yêu cầu, xem mục "Bỏ trang Duyệt nội dung" cuối tài liệu) | Trước đây: giáo viên gửi câu hỏi/bộ đề/hành trình vào kho trường; quản trị viên trường xem nội dung, duyệt (nội dung được **sao** sang kho trường, bản của giáo viên giữ nguyên) hoặc từ chối kèm lý do bắt buộc; gửi lại sau khi bị từ chối; rút lại khi còn chờ. Bộ đề/hành trình được sao kèm các câu hỏi riêng của giáo viên |
| HK.GV.040–044 | Xong | Danh sách bộ đề (số câu, thời gian, số hành trình đang dùng, số lượt làm); tạo (chọn câu, thứ tự, điểm 10–1000, giây riêng, xáo trộn câu/đáp án, điểm đạt); **khóa chỉnh sửa khi đang nằm trong hành trình đã phát hành hoặc đã có học sinh làm** (nhân bản để sửa); xóa bộ đề chưa dùng; nhân bản; làm thử như học sinh (không ghi tiến độ, điểm, câu sai) |
| HK.QT.042 | Xong | Quản trị viên trường tạo, xem, sửa, xóa hành trình mẫu của trường; duyệt hành trình giáo viên chia sẻ |
| HK.AD.045 | Xong | Quản trị tổng soạn kho câu hỏi và bộ đề hệ thống, nhập/xuất Excel, duyệt nội dung các trường đề xuất (quản trị viên trường đề xuất từ kho trường lên hệ thống) |

Nội dung học khởi tạo (migration 019): 27 câu hỏi (đủ sáu dạng), 9 bộ đề, 3 bài học và 3 hành trình mẫu cho ba cuộc kháng chiến, chỉ dùng sự kiện đã có trong
kho lịch sử của migration 016. **Bài học và hành trình ở trạng thái Nháp**: học sinh chưa thấy gì cho đến khi quản trị tổng (cùng giáo viên Lịch sử) đối chiếu với sách giáo khoa,
công bố nội dung lịch sử liên quan, công bố bài học rồi phát hành và đặt mặc định ba hành trình. Kiểm thử `seed.spec.ts` chạy trọn quy trình đó và để một học sinh hoàn thành cả ba hành trình.

## Sprint 5 – trò chơi hóa (38 chức năng)

Học sinh có thêm các mục **Nhân vật, Bộ sưu tập, Xếp hạng**, thanh chỉ số ở mọi màn hình học và hộp chúc mừng; giáo viên, quản trị viên trường và quản trị tổng có mục **Trò chơi hóa**. Mọi điểm, vàng, tim, thẻ, huy hiệu do máy chủ tính; giao diện chỉ hiển thị và gửi lựa chọn.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.011/012 | Xong | Lần đầu vào học phải chọn 1 trong 3 lớp nhân vật (Tướng quân, Quân sư, Lương y) với chỉ số và kỹ năng; không đổi được sau khi chọn. Ngoại hình ghép từ trang phục, vũ khí, cờ hiệu (biểu tượng + màu, **không có ảnh nhân vật vẽ riêng**); trang phục mở theo cấp hoặc mua bằng vàng |
| HK.HS.013 | Xong | Thanh chỉ số luôn hiện: tim, cấp (kèm % tiến tới cấp sau), vàng, chuỗi ngày, điểm hôm nay trên mục tiêu; trạng thái luôn kèm chữ |
| HK.HS.014 | Xong | Mục tiêu ngày 50/100/200 điểm (mặc định 50); đạt mục tiêu được vàng thưởng và tính vào chuỗi |
| HK.HS.024, HK.AD.053 | Xong | 3 nhiệm vụ ngày + 2 nhiệm vụ tuần giao tự động từ mẫu (xoay theo học sinh và ngày/tuần), đo bằng số câu đúng, nút/trận/bài học xong, điểm kiếm được, bài 100%; xong là tự cộng thưởng. Quản trị tổng thêm/sửa/xóa mẫu |
| HK.HS.047, HK.SYS.004 | Xong | 5 tim, mất 1 tim khi trả lời sai ở bài của nút, hồi 1 tim mỗi 4 giờ (tính khi đọc, không cần job), hồi tim khi luyện lại câu sai đúng (đóng nốt phần còn lại của HK.HS.048). Hết tim thì không vào được bài mới. Giáo viên tắt tim theo lớp; lớp nào tắt thì học sinh thuộc lớp đó không bị giới hạn |
| HK.HS.062, HK.HS.063, HK.SYS.001, HK.AD.050 | Xong | Điểm (XP) là tổng sổ điểm, mỗi khoản cộng một lần theo (học sinh, lý do, khóa); 10 cấp từ Lính mới đến Anh hùng Đông A, mỗi cấp thưởng vàng; lên cấp hiện hộp chúc mừng. Quản trị tổng sửa bảng cấp |
| HK.HS.064, HK.HS.065, HK.SYS.003 | Xong | Chuỗi chỉ tăng ở ngày đạt mục tiêu; ngày bỏ lỡ dùng 1 lượt đóng băng (tối đa 2), hết thì về 0. Tính khi học sinh mở ứng dụng và có job nền quét 10 phút một lần để chuỗi của người không mở app vẫn được chốt đúng (thay cho một job cố định 0 giờ). Đóng băng mua ở cửa hàng hoặc nhận ở quà ngày 7 |
| HK.HS.066/067, HK.SYS.002, HK.AD.049 | Xong | Huy hiệu hệ thống tự trao theo quy tắc: hoàn thành hành trình, chuỗi ngày, số câu đúng, số nút, cấp độ, số thẻ, số bài 100%, tổng điểm; xem được cả huy hiệu chưa đạt kèm điều kiện. Quản trị tổng sửa huy hiệu và quy tắc |
| HK.HS.068/069, HK.SYS.008, HK.AD.048 | Xong | Thẻ rơi khi **lần đầu** hoàn thành nút trận đánh hoặc nút cuối; máy chủ chọn thẻ theo tỉ lệ độ hiếm (Thường 70 / Hiếm 25 / Huyền thoại 5, đổi được) rồi trọng số; học sinh lật để xem. Thẻ trùng đổi thành vàng. Thẻ gắn nhân vật trong kho lịch sử nên hiện tiểu sử và câu nói chỉ khi mục đó đã công bố |
| HK.HS.070, HK.AD.051 | Xong | Cửa hàng: trang phục, vũ khí, cờ hiệu, đóng băng chuỗi, hồi tim, gợi ý 50/50. Giá 0 + cấp yêu cầu = mở khóa miễn phí khi đủ cấp. Gợi ý 50/50 do máy chủ loại đáp án sai (chỉ câu một đáp án từ 3 lựa chọn) |
| HK.HS.073 | Xong | Quà 7 ngày liên tiếp (10–50 vàng, ngày 7 thêm 1 đóng băng); bỏ một ngày thì về ngày 1 |
| HK.HS.074/075, HK.SYS.005 | Xong (khác công nghệ) | Bảng xếp hạng lớp (hiện tên thật), trường và hệ thống (chỉ biệt danh "Học sinh ẩn danh", trừ chính học sinh), theo tuần/tháng/từ trước đến nay. Lưu đệm 30 giây **trong bộ nhớ của máy chủ thay cho Redis**: Render đang chạy một máy chủ (gói miễn phí) nên đệm nhất quán; khi mở rộng nhiều máy chủ mỗi máy sẽ có một đệm riêng (lệch tối đa 30 giây) và lúc đó cần Redis. Chưa làm vì chưa có dịch vụ Redis để kiểm chứng |
| HK.HS.077, HK.SYS.006, HK.AD.054 | Xong | Giải đấu tuần: nhóm 30 người cùng hạng, 10 người đầu lên hạng, 5 người cuối xuống hạng (chỉ khi nhóm đủ lớn), chốt một lần khi hết tuần (job hoặc khi có người mở). Quản trị tổng chỉnh được **số người mỗi nhóm, số thăng / giáng, số hạng (2–8) cùng tên từng hạng, và thứ chốt bảng** (mặc định 4 hạng Đồng, Bạc, Vàng, Kim cương; chốt thứ Hai). Đổi thứ chốt không cắt ngang tuần đang chạy mà có hiệu lực từ tuần kế tiếp (tuần đầu của lịch mới có thể ngắn hơn 7 ngày); trang cấu hình hiện lịch đang chờ. Giảm số hạng thì người ở hạng cao hơn được xếp vào hạng cao nhất còn lại. Xem mục "Hoàn thiện giải đấu" bên dưới |
| HK.HS.078 | Xong (web) | Ảnh thành tích (tên hiển thị, cấp, điểm, huy hiệu, thẻ) tạo ngay ở trình duyệt, tải về hoặc chia sẻ bằng bộ chia sẻ của thiết bị. Chỉ có trên bản web (sản phẩm chỉ phát hành bản web) và không có liên kết công khai: ảnh chứa tên và thành tích của học sinh nên chỉ do chính học sinh chọn chia sẻ. Đặc tả chỉ yêu cầu tạo ảnh để chia sẻ. Không có bài kiểm thử tự động vì là tính năng của trình duyệt |
| HK.QT.044 | Xong | Quản trị viên trường bật/tắt bảng xếp hạng trường, phạm vi (toàn trường/khối), kỳ (tuần/tháng) |
| HK.QT.045 | Xong | Sự kiện – giải đấu cấp trường: thời gian giờ Việt Nam, lớp tham gia, vàng thưởng hạng 1–3 và tham gia, huy hiệu cho người thắng, bảng điểm riêng; chỉ sửa khi chưa bắt đầu; thưởng trao một lần khi kết thúc |
| HK.QT.046 | Xong | Huy hiệu riêng của trường (không có điều kiện tự trao); giáo viên và quản trị viên trường trao cho học sinh trong lớp mình phụ trách |
| HK.AD.052 | Xong | Quản trị tổng sửa 3 lớp nhân vật, chỉ số, kỹ năng và chi phí sử dụng (mỗi dòng: mã, tên, mô tả, chi phí 0–99 điểm hành động). Kỹ năng dùng được ở hoạt động lớp học từ Sprint 7 (HK.HS.072) |
| HK.AD.066 | Xong | Một bảng cấu hình mặc định cho tim, thưởng tốc độ, điểm luyện tập, mục tiêu ngày, vàng thưởng, đóng băng, tỉ lệ thẻ, quà ngày, giải đấu, thời gian lưu đệm; mỗi giá trị có giới hạn kiểm tra ở máy chủ; đổi không tính lại điểm đã ghi |

Nội dung khởi tạo (migration 021): 10 cấp, 3 lớp nhân vật, 14 vật phẩm, 8 mẫu nhiệm vụ, huy hiệu hệ thống và thẻ nhân vật gắn với nhân vật trong kho lịch sử. **Nội dung khởi tạo là bản nháp thiết kế**, giáo viên Lịch sử cần xem lại tên, mô tả và tiểu sử trước khi dùng thật.

## Sprint 6 – mô phỏng trận đánh và mini-game (14 chức năng)

Học sinh có mục **Trận đánh**: vào vai người chỉ huy, ra quyết định từng bước, bố trí lực lượng trên bản đồ, nhận phản hồi đối chiếu diễn biến thật, xem hoạt ảnh, chơi ba mini-game. Quản trị tổng soạn kịch bản (JSON) và tham số mini-game. Máy chủ giữ đáp án, chấm điểm và đồng hồ; mỗi lượt chơi lưu bản chụp kịch bản lúc bắt đầu nên sửa kịch bản giữa chừng không làm hỏng lượt đang chơi.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.051/052 | Xong | Danh sách 6 trận (Đông Bộ Đầu, Hàm Tử, Chương Dương, Tây Kết, Vân Đồn, Bạch Đằng) kèm khóa/mở, sao, điểm cao nhất, lượt chơi dở; màn giới thiệu gồm tình hình, lực lượng, nhiệm vụ của người chỉ huy, điều kiện thắng. Trận nằm trong hành trình của học sinh thì khóa tới khi đến nút đó; trận chưa thuộc hành trình nào mở sẵn |
| HK.HS.053/055 | Xong | Chơi theo lượt: bước **quyết định** (2–5 phương án, mỗi phương án có điểm riêng và hệ quả) và bước **bố trí** lực lượng; sau mỗi bước hiện đối chiếu với diễn biến thật, hệ quả, phương án phù hợp nhất và liên kết tới kho lịch sử (chỉ mục đã công bố). Không lộ điểm, đáp án hay khu vực đúng trước khi trả lời |
| HK.HS.054 | Xong, một phần | Bố trí bằng cách **chọn lực lượng rồi bấm lên bản đồ** (hoặc chọn khu vực trong danh sách, dùng được cả bằng bàn phím); chưa kéo thả bằng chuột. Máy chủ kiểm tra từng lực lượng nằm trong khu vực chấp nhận (vòng tròn bán kính 10–30 km, có chủ ý rộng vì tọa độ minh họa). Trên điện thoại chưa có bản đồ Leaflet nên dùng danh sách khu vực |
| HK.HS.056 | Xong | Kết quả: thắng khi đạt từ 60% điểm (đặt riêng được cho từng kịch bản), **toàn thắng (đúng mọi bước) +150 điểm**, sao 1/2 (từ 80%)/3 (toàn thắng), thời gian, thẻ nhân vật rơi ở lần đầu hoàn thành nút. Mô phỏng ở nút trận đánh hoàn thành nút như làm bài (mở nút kế, mở tư liệu, thưởng nút, rơi thẻ) |
| HK.HS.057 | Xong | Chơi lại tùy ý; chỉ phần điểm vượt kỷ lục cũ được cộng (không "cày" điểm); thẻ chỉ rơi lần đầu |
| HK.HS.061 | Xong | Lượt chơi dở được lưu sau từng bước; mở lại trận thì tiếp tục đúng chỗ, hoặc làm lại từ đầu |
| HK.HS.028 | Xong | Hoạt ảnh diễn biến trên bản đồ: các khung vị trí hai bên (xanh = quân Trần, đỏ = đối phương), phát tự động hoặc chuyển từng khung. Vị trí chỉ mang tính minh họa |
| HK.HS.058 | Xong | Ghép thẻ trong thời gian giới hạn: máy chủ kiểm tra từng lần ghép, ghép sai bị trừ điểm, hết giờ tự kết thúc với phần đã ghép |
| HK.HS.059 | Xong | Sắp xếp dòng thời gian bằng nút mũi tên; sau khi nộp hiện thứ tự đúng kèm mốc thời gian |
| HK.HS.060 | Xong | Ô chữ: bố cục tự xếp từ danh sách từ, gợi ý hiện cho học sinh, so khớp đáp án không dấu và không phân biệt hoa thường |
| HK.AD.046 | Xong | Soạn kịch bản bằng **JSON** có mẫu, nút kiểm tra cấu trúc (báo lỗi tiếng Việt chỉ rõ bước/lựa chọn), chơi thử (không ghi điểm), phát hành chỉ khi hồ sơ trận đánh trong kho lịch sử đã công bố. Chưa có trình soạn từng bước bằng biểu mẫu |
| HK.AD.047 | Xong | Soạn ghép thẻ, dòng thời gian, ô chữ bằng bảng nhập từng dòng; kiểm tra tham số (ô chữ cho biết kích thước lưới), phát hành, chơi thử |

Nội dung khởi tạo (migration 023): 6 kịch bản (có hoạt ảnh) và 4 mini-game (2 ghép thẻ, 1 dòng thời gian, 1 ô chữ). **Tất cả ở trạng thái Nháp.** Diễn biến đối chiếu với các bài "Chiến tranh Nguyên Mông – Đại Việt lần 1/2/3" trên vi.wikipedia; những chỗ nguồn chép khác nhau (người chỉ huy trận Tây Kết, tướng Nguyên có dự trận Hàm Tử hay không, vai trò Trần Quốc Toản) **không được khẳng định**. Kịch bản Tây Kết ngắn (2 bước) vì hồ sơ trận trong kho còn thiếu mô tả. Cần giáo viên Lịch sử duyệt trước khi phát hành. Dựng bằng thành phần React Native và Leaflet, **không dùng Phaser/Canvas** như ghi chú trong đặc tả.

## Sprint 7 – lớp học, bài tập, bản đồ rẽ nhánh, kỹ năng nhân vật (42 chức năng)

Giáo viên có mục **Lớp học** để quản lý trọn một lớp (học sinh, đội, luật lớp, thưởng/phạt, bài tập, tiến độ, thông báo) và trình thiết kế **bản đồ rẽ nhánh**. Học sinh có mục **Lớp học** (lớp của em, bài tập, xếp hạng đội, kỹ năng) và chuông thông báo. Mọi điểm, hạn nộp, lượt làm và điều kiện mở nút do máy chủ quyết định; giao diện chỉ hiển thị và gửi yêu cầu.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.GV.007 | Xong | Danh sách lớp phụ trách: sĩ số, số đội, mã lớp, hành trình đang chạy kèm tiến độ từng hành trình và tiến độ trung bình, số yêu cầu chờ duyệt |
| HK.GV.008 | Xong | Giáo viên tự tạo lớp (khối 6–9) trong năm học đang hoạt động của trường; lớp tự tạo ghi nhận người tạo |
| HK.GV.009/010 | Xong | Sửa tên, mô tả, ảnh bìa (liên kết https). **Lớp do nhà trường tạo**: giáo viên chỉ sửa mô tả và ảnh bìa, lưu trữ/xóa thuộc quản trị viên trường. **Lớp tự tạo**: lưu trữ và khôi phục tùy ý, chỉ xóa khi chưa có hành trình, bài tập hay thưởng/phạt |
| HK.GV.011 | Xong | Tạo lại mã tham gia (mã cũ hết dùng), đóng/mở cho học sinh tự vào bằng mã |
| HK.GV.012 | Xong | Thêm học sinh từ danh sách học sinh của trường (tìm không dấu) hoặc file Excel mẫu (mỗi dòng một mã học sinh; báo từng dòng lỗi: mã lạ, mã lặp, đã trong lớp) |
| HK.GV.013 | Xong | Xóa học sinh khỏi lớp: rời lớp và rời đội, **dữ liệu học vẫn giữ nguyên** |
| HK.GV.014/015 | Xong | Danh sách học sinh kèm nhân vật, cấp, điểm, vàng, tim (theo HP tối đa của lớp), đội, lần học gần nhất; tìm theo tên, mã hoặc biệt danh không dấu |
| HK.GV.016 | Xong | Chia đội ngẫu nhiên (mỗi đội 4–6 học sinh, số đội làm tròn cho đều) hoặc thủ công: đặt tên đội, **chọn biểu tượng đội (12 biểu tượng)**, **kéo học sinh vào đội trên web** (có ô "Chưa có đội" để kéo ra) hoặc chọn đội cho từng học sinh bằng danh sách (dùng cho cảm ứng và bàn phím); tối đa 12 đội, mỗi học sinh chỉ một đội. Thẻ đội hiện biểu tượng đã chọn |
| HK.GV.017 | Xong | Học sinh xin rời lớp (HK.HS.105) → giáo viên nhận thông báo và đồng ý/từ chối; đồng ý thì học sinh rời lớp (dữ liệu giữ) |
| HK.GV.022 | Xong, một phần | Bản đồ rẽ nhánh: **kéo nút bằng chuột/ngón tay** đến vị trí mong muốn, bật "Nối đường" rồi bấm hai nút để nối hoặc bỏ đường; thay thế cho người không kéo được: nhập vị trí bằng số và chọn nút nối bằng danh sách. Máy chủ từ chối đường nối tạo vòng lặp, nối nút với chính nó, nút Quyết chiến đi tiếp hoặc không có đường vào. Hành trình đã có học sinh học thì không đổi được đường nối (chỉ đổi vị trí); hãy nhân bản để chỉnh. Đã kiểm tra kéo nút bằng chuột và bằng sự kiện cảm ứng giả lập trên trình duyệt (vị trí lưu đúng); chưa thử trên điện thoại hoặc máy tính bảng thật |
| HK.GV.023 | Xong | Điều kiện mở nút: nút mở khi **mọi nút nối vào đã hoàn thành**; kèm điểm tối thiểu (%), số sao tối thiểu ở nút trước và ngày giờ mở (giờ Việt Nam). Lý do khóa hiện bằng chữ cho học sinh. Hành trình không có đường nối chạy tuần tự như trước |
| HK.GV.024 | Xong | Phần thưởng riêng của nút: vàng, một thẻ nhân vật, một huy hiệu (của hệ thống hoặc của trường); chỉ trao ở lần hoàn thành đầu tiên, chơi lại không trao lại |
| HK.GV.025 | Xong | Xem trước như học sinh: giáo viên chạm vào nút để đánh dấu "đã xong" và chọn thời điểm (bây giờ / sau 1 ngày / 3 ngày / 1 tuần) để xem nút mở ra thế nào; không ghi gì vào dữ liệu học sinh |
| HK.GV.026 | Xong | Giao hành trình cho lớp có **lịch bắt đầu và kết thúc** (bỏ trống là chạy ngay, không hết hạn); một lớp có thể được giao nhiều hành trình, học sinh học bản mới giao nhất đang chạy; hết hạn thì học sinh quay về hành trình trước hoặc mặc định |
| HK.GV.027 | Xong | Nhân bản hành trình sang lớp khác hoặc năm học mới: sao nút, đường nối, vị trí, điều kiện, thưởng (ngày giờ mở không sao chép), có thể giao ngay |
| HK.GV.028 | Xong | Tiến độ lớp trên bản đồ: số học sinh đã xong và đang ở từng nút; danh sách học sinh kèm lý do học chậm (chậm so với lịch, 7 ngày không học, hoặc thấp hơn trung bình lớp) |
| HK.GV.029 | Đã bỏ 27/12/2026 | Gửi hành trình vào kho của trường (đã làm cùng HK.GV.039; bỏ cùng trang "Duyệt nội dung") |
| HK.GV.045/046 | Xong | Giao **bộ đề, mini-game hoặc bài học** cho cả lớp, một số đội hoặc một số học sinh với hạn nộp (tối đa một năm), số lần làm (1–10) và điểm thưởng đúng hạn (0–500); học sinh thuộc phạm vi được thông báo; danh sách bài tập có tỷ lệ nộp |
| HK.GV.047/048 | Xong | Gia hạn, đổi phạm vi, số lần làm, điểm thưởng (không đổi nội dung đã giao; không bỏ học sinh đã nộp khỏi phạm vi; không giảm số lần dưới số lần đã làm); thu hồi chỉ khi chưa ai nộp. Tình trạng nộp từng học sinh: chưa nộp / đã nộp / nộp muộn / đã chấm |
| HK.GV.049 | Xong | Chấm điểm 0–100 kèm nhận xét cho học sinh đã nộp; **điểm của giáo viên là điểm cuối**; xếp loại Giỏi (≥80), Khá (≥65), Trung bình (≥50), Yếu; học sinh được thông báo |
| HK.GV.050 | Xong | Nhắc học sinh chưa nộp (mỗi học sinh tối đa một lần mỗi 6 giờ cho một bài tập) |
| HK.GV.059 | Xong | Thưởng/phạt điểm, vàng, tim cho học sinh hoặc cả đội kèm lý do (chọn nhanh từ hành vi trong luật lớp hoặc tự nhập); điểm và vàng không xuống dưới 0, tim trong 0 đến HP tối đa, cấp độ không bị hạ; học sinh nhận thông báo; có lịch sử |
| HK.GV.060 | Xong | Luật lớp: danh sách hành vi và mức thưởng/phạt (có danh sách mẫu), HP tối đa của lớp, bật/tắt tim, bật/tắt bảng xếp hạng lớp và đội, bật duyệt kỹ năng, mục tiêu điểm tuần mỗi người của đội |
| HK.GV.061 | Xong | Trao huy hiệu riêng của trường cho học sinh hoặc cả đội (không trao hai lần; không trao huy hiệu hệ thống) |
| HK.GV.062 | Xong | **Vòng quay vận mệnh**: máy chủ chọn ngẫu nhiên một trong 8 sự kiện đầu giờ (thưởng điểm, vàng, tim, trừ nhẹ, hoặc "một ngày bình yên") và áp cho cả lớp hoặc một đội |
| HK.GV.063 | Xong | Duyệt kỹ năng: khi lớp bật duyệt, kỹ năng hồi tim của học sinh chờ giáo viên; từ chối thì hoàn lại điểm hành động |
| HK.GV.064 | Xong | Bảng xếp hạng lớp và đội theo tuần/tháng/từ đầu; lớp tắt bảng thì học sinh thấy thông báo thay cho bảng |
| HK.GV.065 | Xong | Hộp quà của lớp: mục tiêu điểm chung (không tính điểm giáo viên thưởng); đạt thì giáo viên mở hộp, mỗi học sinh nhận vàng/điểm một lần |
| HK.HS.071 | Xong | Đội của em: thành viên kèm cấp và điểm tuần, hạng đội, nhiệm vụ đội (cả đội ghi đủ điểm trong tuần; mọi thành viên đạt mục tiêu ngày) |
| HK.HS.072 | Xong | **Sáu kỹ năng** của ba lớp nhân vật tiêu tốn điểm hành động (3 ở cấp 1, thêm 1 sau mỗi 2 cấp, hồi đầy mỗi ngày): Xung phong (nhân đôi thưởng tốc độ câu đúng kế tiếp), Hộ giáp (bỏ qua một lần mất tim), Mưu kế (loại bớt đáp án sai ngay trong câu hỏi), Trận đồ (xem mục lịch sử liên quan), Thuốc quý (hồi một tim cho mình), Hồi sinh (hồi một tim cho bạn cùng lớp). Chỉ dùng khi em thuộc một lớp |
| HK.HS.076 | Xong | Bảng xếp hạng đội của lớp (tuần/tháng/từ đầu), đánh dấu đội của em |
| HK.HS.099/103 | Xong | Lớp đã tham gia (nhiều lớp): giáo viên, bạn cùng lớp kèm nhân vật, cấp, đội; hành trình đang chạy; hộp quà và thông báo của lớp. Không lộ mã học sinh hay họ tên đầy đủ khi đã có biệt danh |
| HK.HS.100/102 | Xong | Danh sách bài tập chia "Cần làm / Quá hạn / Đã nộp" kèm hạn, lượt còn lại, điểm cao nhất; điểm, xếp loại và nhận xét của giáo viên |
| HK.HS.101 | Xong | Làm bài tập: bộ đề (QuizPlayer), mini-game (lượt chơi gắn với bài tập), bài học (đọc hết và trả lời đúng mọi câu kiểm tra nhanh). Máy chủ giữ lượt làm và hạn nộp; quá hạn không bắt đầu được (lượt đang làm dở vẫn nộp được và tính nộp muộn); điểm cao nhất của các lần được giữ; điểm thưởng đúng hạn chỉ cộng một lần |
| HK.HS.104 | Xong | Chuông thông báo (thăm dò mỗi 60 giây) với số chưa đọc, đánh dấu đã đọc; có cho cả giáo viên (yêu cầu rời lớp, xin dùng kỹ năng) |
| HK.HS.105 | Xong | Xin rời lớp kèm lý do; chờ giáo viên đồng ý |

Dữ liệu: migration 024 (bảng đội, yêu cầu rời lớp, thưởng/phạt, hộp quà, bài tập, bài nộp, lượt dùng kỹ năng, đường nối nút; cột vị trí – điều kiện – thưởng của nút, lịch giao hành trình, điểm hành động và hiệu ứng chờ của người chơi). Mọi bảng mới bật RLS và chỉ máy chủ đọc/ghi.

## Sprint 8 – thi đấu trực tiếp kiểu Kahoot (16 chức năng)

Giáo viên tạo phòng thi từ một bộ đề, chiếu mã PIN 6 số và mã QR lên lớp; học sinh của lớp vào bằng điện thoại hoặc máy tính, trả lời cùng lúc, xem bảng điểm sau mỗi câu và bục vinh quang cuối trận. Trạng thái trận nằm trong PostgreSQL (khởi động lại máy chủ hay mất mạng không làm mất trận); WebSocket (Socket.IO, đường dẫn `/api/live/ws`) chỉ phát lại trạng thái cho từng người xem, mọi lệnh có API HTTP tương đương làm đường dự phòng.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.GV.051 | Xong | Tạo phòng từ bộ đề (của mình, của trường hoặc của hệ thống) cho một lớp mình phụ trách, chế độ cá nhân hoặc theo đội (lớp cần đã chia ít nhất 2 đội); hệ thống sinh mã PIN 6 số (duy nhất giữa các phòng chưa kết thúc) và mã QR dẫn tới `/hoc-sinh?pin=…`. Phòng lưu **bản chụp** các câu hỏi lúc tạo nên sửa bộ đề giữa chừng không ảnh hưởng. Tối đa 5 phòng chưa kết thúc mỗi giáo viên; phòng bỏ quên quá 6 giờ tự đóng |
| HK.GV.052 | Xong | Màn hình chờ chiếu lớp: mã PIN rất lớn, mã QR, danh sách người tham gia (biệt danh, hình đại diện, đội, chấm xanh khi đang trực tuyến) cập nhật theo thời gian thực, nút bắt đầu (cần ít nhất một học sinh), nút toàn màn hình (web) |
| HK.GV.053 | Xong | Điều khiển trận: **bắt đầu**, **kết thúc câu / câu tiếp theo**, **tạm dừng và tiếp tục** (đồng hồ giữ đúng thời gian còn lại), **bỏ qua câu** (không tính điểm cho ai, điểm đã nhận của câu đó được thu hồi), **kết thúc sớm** (có hộp xác nhận). Chỉ giáo viên chủ phòng điều khiển được |
| HK.GV.054 | Xong | Kết quả từng câu: biểu đồ phân bố đáp án (trắc nghiệm một/nhiều đáp án và đúng/sai; dạng khác hiện số đúng/sai/chưa trả lời), đáp án đúng, giải thích, bảng xếp hạng top 5 tức thời, điểm đội |
| HK.GV.055 | Xong | Bục vinh quang cuối trận: top 3 (cá nhân, hoặc đội ở chế độ đội) với hiệu ứng dâng bục (tắt khi người dùng chọn giảm chuyển động), bảng xếp hạng đầy đủ |
| HK.GV.056 | Xong | Báo cáo trận: điểm từng học sinh (họ tên, mã, biệt danh, đội), tỉ lệ đúng và thời gian trả lời trung bình từng câu, **câu khó nhất** (câu bị bỏ qua không tính), tỉ lệ tham gia trả lời, xếp hạng đội; lưu **lịch sử phòng thi** theo lớp |
| HK.GV.057 | Xong | Xuất Excel (trang Tổng quan, Học sinh, Câu hỏi, Đội; chuỗi người dùng nhập được làm sạch để không thành công thức) và PDF (A4 ngang, chữ Manrope nhúng sẵn nên đủ dấu tiếng Việt) |
| HK.GV.058, HK.HS.085 | Xong | Thi theo đội: học sinh tự vào đội của lớp (đã chia ở mục Lớp học → Đội); **điểm đội = trung bình điểm các thành viên đã tham gia** (công bằng khi đội đông ít khác nhau); học sinh chưa có đội vẫn thi được nhưng không nằm trong bảng đội |
| HK.HS.079 | Xong | Nhập mã PIN 6 số (hoặc mở đường dẫn từ mã QR đã điền sẵn mã) → xem trước phòng → vào phòng chờ. Chỉ học sinh thuộc lớp của phòng; giới hạn 20 lần thử mỗi phút để không dò mã; có danh sách phòng đang mở của các lớp em (không kèm mã PIN) |
| HK.HS.080 | Xong | Chọn biệt danh (2–20 ký tự, không trùng trong phòng, không phân biệt hoa thường) và 1 trong 12 hình đại diện; đổi được ở phòng chờ; vào lại phòng giữ nguyên người chơi. Giáo viên vẫn thấy tên thật trong báo cáo |
| HK.HS.081 | Xong | Câu hỏi hiện đồng bộ với màn hình giáo viên, đếm ngược theo **giờ máy chủ** (có bù lệch đồng hồ). Điểm mỗi câu: đúng được từ 50% đến 100% điểm của câu tùy tốc độ, sai hoặc quá giờ 0 điểm; chỉ nhận một đáp án mỗi câu và không báo đúng/sai cho đến khi hết câu. Hỗ trợ cả sáu dạng câu hỏi (trắc nghiệm và đúng/sai bấm một lần; dạng khác có nút gửi) |
| HK.HS.082 | Xong | Sau mỗi câu: kết quả của em (+điểm, hạng), đáp án đúng, phân bố đáp án, top 5 và hạng của em. Câu kết thúc khi hết giờ, hoặc khi mọi người đang trực tuyến đã trả lời, hoặc giáo viên kết thúc câu |
| HK.HS.083 | Xong | Bục vinh quang top 3 và bảng xếp hạng cuối trận; điểm trận quy đổi thành **điểm tài khoản** (điểm ÷ 10, tối đa 150, thêm 20/10/5 cho hạng 1/2/3), cộng đúng một lần mỗi trận |
| HK.HS.084 | Xong | Lịch sử các trận đã thi và xem lại từng câu: đúng/sai, điểm, đáp án đúng, giải thích, tỉ lệ đúng của cả lớp |
| HK.SYS.016 | Xong | Đồng bộ thời gian thực bằng Socket.IO: đăng nhập bằng token như API, `live:state` riêng cho từng người xem (học sinh không bao giờ nhận đáp án trong lúc làm), `live:answered` cho số người đã trả lời; tự kết nối lại và hỏi lại trạng thái, trong lúc chưa có WebSocket thì lệnh và đáp án đi qua HTTP và trạng thái được hỏi lại mỗi 4 giây. Đồng hồ chốt câu chạy ở máy chủ và được dựng lại khi khởi động |

Dữ liệu: migration 025 (phòng thi, người chơi, câu trả lời; mã PIN chỉ duy nhất giữa các phòng chưa kết thúc; lý do điểm `live`). Mọi bảng mới bật RLS, chỉ máy chủ đọc/ghi.

## Sprint 5 theo ver0.2 – lộ trình học dạng đường đi kiểu Duolingo (9 chức năng mới)

Hành trình mẫu được chia thành **Phần** (mỗi cuộc kháng chiến) và **Cửa** (chủ đề, nhóm các nút liên tiếp). Màn **Học** vẽ các nút thành đường uốn lượn; bốn loại nút mới: luyện tập, nghe kể chuyện, rương, kiểm tra cuối cửa. Nút vẫn mở tuần tự (hoặc theo đường nối nếu giáo viên thiết kế nhánh rẽ), nên qua bài kiểm tra cuối cửa mới mở Cửa kế tiếp. Thẻ nhân vật (HK.HS.068/069, HK.AD.048, HK.SYS.008) chuyển sang Sprint 6; phần đã làm ở bản cũ vẫn chạy nguyên.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.117 | Xong | Màn **Học**: đường uốn lượn chia Phần/Cửa, băng tiêu đề dính "Phần 1, Cửa 4 – tên cửa" đổi theo vị trí cuộn, nút đã xong / đang học / bị khóa khác màu và có chữ, linh vật đứng cạnh nút hiện tại, tự cuộn tới nút hiện tại. Hành trình chưa chia Cửa hiện thành một nhóm duy nhất; nút không thuộc Cửa nào hiện thành nhóm "Chặng khác" |
| HK.HS.118 | Xong | Nút hiện tại có nhãn "BẮT ĐẦU" và vòng tiến độ (số bước đã qua / tổng số bước); bấm mở tờ chi tiết với tên bài, số câu hỏi, điểm thưởng, Binh thư rồi vào học |
| HK.HS.119 | Xong | Bài học từng bước: thẻ kiến thức xen kẽ câu hỏi kiểm tra nhanh, thanh tiến độ và số tim ở trên cùng, "Kiểm tra" báo đúng/sai kèm giải thích ngay (máy chủ chấm), sai mất một tim và câu được ghi vào danh sách luyện lại (hết tim không chặn việc học); cuối bài báo điểm, độ chính xác, thời gian, thưởng. Có nút "Đọc cả bài một lượt" quay lại trình đọc cuộn cũ (giữ ghi chú); bài tập của lớp vẫn dùng trình đọc cũ |
| HK.HS.120 | Xong | Nút rương: mở khi đã tới (chưa tới hiện khóa), nhận vàng và Binh thư riêng của nút một lần; **từ Sprint 6 ver0.2 còn trao 1–2 mảnh thẻ tướng** (chọn theo độ hiếm, đủ mảnh thì ghép thành thẻ) |
| HK.HS.121 | Xong | Nút luyện tập: máy chủ tự ghép tối đa 8 câu đã gặp trong Cửa (câu kiểm tra nhanh của bài học, câu của bộ đề), làm đúng ít nhất một câu là hoàn thành, sai không mất tim và không thưởng vàng "100%" (chống cày). Nút nghe kể chuyện: lời kể hiện thành phụ đề từng dòng, phát âm thanh thu sẵn nếu có, không thì máy đọc tiếng Việt của thiết bị (nếu thiết bị không đọc được thì phụ đề tự chạy), có thể hỏi câu hỏi về nội dung vừa nghe nếu nút gắn bộ đề |
| HK.HS.122 | Xong | Kiểm tra cuối cửa: bộ đề riêng hoặc tự ghép câu hỏi của Cửa, cần từ 70% mới hoàn thành Cửa và mở Cửa kế tiếp (làm lại không giới hạn) |
| HK.HS.123 | Xong | Nút "Hướng dẫn" trên băng tiêu đề mở **Cẩm nang** của Cửa, tự tạo từ kho lịch sử đã Công bố gắn với các bài học và trận đánh trong Cửa: mốc thời gian, nhân vật (cả nhân vật tham gia các sự kiện/trận đánh của Cửa), địa danh, thuật ngữ, câu nói nổi tiếng, kèm ghi chú của người biên soạn; chạm vào mục để mở chi tiết |
| HK.HS.125 | Xong | Thanh menu chính theo bố cục kiểu Duolingo (cập nhật 03/11/2026): thanh bên trái trên máy tính (từ 900 px) hiện 8 mục chính (Học, Luyện tập, Bảng xếp hạng, Nhiệm vụ, Trợ lý AI, Cửa hàng, Hồ sơ, Chiến dịch) rồi nhóm "Xem thêm" với các mục còn lại (Bộ thẻ, Gợi ý học tập, Thư viện, …); thanh dưới trên điện thoại có 5 mục (Học, Luyện tập, Bảng xếp hạng, Nhiệm vụ, Trợ lý AI) và ô "Xem thêm" chứa các mục còn lại, kể cả Chiến dịch, Bộ thẻ, Cửa hàng, Hồ sơ. **Vị trí khác danh sách trong đặc tả** (đặc tả để Chiến dịch và Bộ thẻ ở thanh chính) nhưng mọi mục đều vào được trên cả hai kiểu hiển thị; chấm đỏ cho câu cần luyện lại, thẻ chưa lật, phòng thi đang mở. Kiểm thử cấu trúc ở `frontend/tests/student-nav.test.cjs` |
| HK.AD.080 | Xong | Trình quản lý hành trình có mục **Các Cửa** (thêm/sửa/xóa, mô tả, ghi chú Cẩm nang), chọn loại nút mới, Cửa của nút, âm thanh và lời kể, Binh thư thưởng riêng; nhân bản hành trình sao cả Cửa. Phát hành/đặt mặc định bị chặn nếu nút luyện tập hoặc kiểm tra cuối cửa chưa có câu hỏi để ôn |
| HK.HS.068, 069, HK.AD.048, HK.SYS.008 | Chuyển sang Sprint 6 | Theo ver0.2; chưa nâng cấp (mảnh thẻ, sao, độ hiếm Sử thi) |

**Binh thư** (chốt mặc định, xem `DOI_CHIEU_HAO_KHI_V02.md` mục A1): tài nguyên dùng nâng cấp thẻ tướng ở Sprint 6, có sổ cái riêng `hk_binh_thu_ledger` (mỗi khoản duy nhất theo học sinh – lý do – đối tượng nên làm lại không nhận trùng), hiện trên thanh chỉ số cạnh vàng. Nhận khi hoàn thành nút lần đầu: mặc định bài học/câu hỏi/tư liệu/nghe kể chuyện 2, luyện tập 1, kiểm tra cuối cửa 6, trận đánh 4, Quyết chiến 10, rương 5; quản trị tổng sửa mức mặc định ở "Cấu hình trò chơi hóa → Binh thư" và đặt riêng cho từng nút.

Dữ liệu: migration 026 (bảng `hk_gates`; cột Cửa, âm thanh, lời kể, Binh thư của nút; bốn loại nút mới; cột `binh_thu` và sổ cái Binh thư, có RLS), migration 027 (chia ba hành trình mẫu còn là bản nháp thành 2 Cửa mỗi hành trình, thêm 15 nút nghe kể chuyện / luyện tập / rương / kiểm tra cuối cửa; chỉ động vào hành trình chưa phát hành, chưa có học sinh học và chưa chia Cửa; lời kể chỉ dùng lại các sự kiện đã có trong bài học mẫu, vẫn cần giáo viên Lịch sử kiểm tra).

## Sprint 6 theo ver0.2 – game mô phỏng trận đánh bằng thẻ tướng (45 chức năng)

Sprint 6 được viết lại thành game thẻ tướng đánh theo lượt: bộ thẻ có độ hiếm – cấp – sao, nâng cấp bằng Binh thư và mảnh thẻ, đội hình 5 thẻ, **bản đồ hành quân** nối với lộ trình học, màn chơi có địa hình và chỉ huy địch báo chiêu lớn, tuyệt kỹ kích hoạt bằng câu hỏi 15 giây, "Sự thật lịch sử" sau trận. Các phần ver0.1 đã làm (mô phỏng quyết định của chỉ huy, hoạt ảnh diễn biến, ba mini-game) **giữ nguyên** và nằm ở mục "Trận đánh → Quyết định của chỉ huy".

Kiến trúc: lõi trận là một bộ máy lượt thuần, xác định theo hạt giống (`backend/src/battle/war-engine.ts`, kiểm thử riêng 10 bài); máy chủ giữ trạng thái trận, đo thời gian trả lời, chấm câu hỏi và trao thưởng; trình duyệt chỉ hiển thị và gửi hành động (`/api/war/*`).

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.113 | Xong (khác công nghệ) | Bản đồ hành quân: điểm tròn có tên, đường nối nét đứt (đoạn đã đi nét liền), dấu ✓ cho điểm đã xong, kéo (cuộn) và phóng to / thu nhỏ. Dựng bằng thành phần React Native, **không dùng Phaser/PixiJS**; ảnh nền minh họa do quản trị tải lên (https, ghi nguồn), chưa có ảnh nền mẫu |
| HK.HS.114 | Xong | Chạm điểm đã mở thì nhân vật đi dọc đường nối qua từng điểm (hoạt ảnh, tắt khi bật "giảm chuyển động"); máy chủ tìm đường qua các điểm đã đi và từ chối đi tắt; vị trí lưu cho lần sau. Nhân vật hiện là biểu tượng khiên, **chưa là lớp nhân vật đã chọn** |
| HK.HS.115 | Xong | Sự kiện theo loại điểm: cốt truyện, thẻ / mảnh thẻ, thử thách câu hỏi, tư liệu, rương, trận đánh. Phần thưởng chỉ nhận một lần (sổ cái khóa theo điểm). Điểm trận đánh khóa tới khi nút trận đó trong lộ trình học đã mở |
| HK.HS.116 | Một phần | Hội thoại có lựa chọn trả lời, Nhật ký hành quân xem lại được, lời thoại gắn tư liệu nguồn, nút “Tiếp” từng câu và **“Tua nhanh”** (hiện liền các câu kế tiếp, dừng ở câu có lựa chọn trả lời). **Chưa có chân dung nhân vật** |
| HK.HS.124 | Xong | Nút trận đánh trong lộ trình có nút "Ra trận bằng thẻ tướng" (chi tiết nút trả `stage_id` và `march` khi màn đã phát hành); màn vẫn khóa tới khi học tới nút đó. Nút đưa học sinh tới **đúng điểm trận đánh trên bản đồ hành quân** của cuộc kháng chiến đó: bản đồ cuộn tới điểm, viền đỏ quanh điểm và hộp "Ra trận: <tên điểm>"; điểm đã mở thì có nút "Ra trận tại …" (dẫn quân tới rồi mở màn chơi), điểm chưa mở thì hộp nêu lý do (ví dụ phải đi qua điểm kề bên). Trận không có điểm trên bản đồ đã phát hành, hoặc game đang tắt, thì vẫn mở màn giới thiệu của màn chơi |
| HK.HS.068 | Xong | Nhận thẻ / mảnh thẻ từ điểm thẻ, thắng trận (lần đầu), **mở rương của lộ trình (1–2 mảnh, chọn theo độ hiếm)** và thẻ rơi trùng (1 mảnh); đủ mảnh thì tự ghép. Bốn độ hiếm Thường / Hiếm / Sử thi / Huyền thoại. Không có đường mua bằng tiền thật. Chưa có thẻ nào trao riêng khi "học xong cửa" ngoài các nút rương trong cửa |
| HK.HS.069 | Xong | Lưới thẻ: khung màu theo độ hiếm, sao, cấp, lực chiến; thẻ chưa có hiện bóng mờ kèm tiến độ mảnh; lọc loại thẻ / binh chủng / độ hiếm, sắp xếp theo độ hiếm / cấp / sao / lực chiến. lọc theo **cuộc kháng chiến** (qua các trận mà nhân vật của thẻ đã tham gia; thẻ chiến thuật không gắn nhân vật nên chỉ hiện ở “Mọi cuộc kháng chiến”); chân dung là biểu tượng binh chủng và chữ cái tên (chưa có ảnh vẽ) |
| HK.HS.126 | Xong | Chi tiết thẻ hai mặt: trước (chân dung, độ hiếm, sao, cấp, binh chủng, Công – Thủ – Máu – Tốc, chỉ số cấp kế tiếp), sau (tiểu sử chỉ khi nhân vật đã công bố, câu nói, trận đã tham gia, chiêu thức kèm giai thoại) |
| HK.HS.127 | Xong | Nâng cấp tốn 2 × cấp Binh thư; thăng sao 1→5 tốn 2, 3, 4, 5 mảnh; **cấp thẻ không vượt cấp độ học tập của học sinh** (có lời nhắc học thêm) |
| HK.HS.128 | Xong | 3 đội hình, mỗi đội tối đa 5 thẻ chia hàng tiên phong / hậu quân, kèm một thẻ chiến thuật; hiện tổng lực chiến; tướng từng tham gia trận đó (liên kết kho lịch sử) được "Hào khí" +10% chỉ số. Chọn thẻ bằng chạm (chưa kéo thả) |
| HK.HS.129 | Xong | 4 thẻ chiến thuật (Hịch tướng sĩ, Hội nghị Diên Hồng, Vườn không nhà trống, Cọc gỗ Bạch Đằng); mang một thẻ vào trận, dùng một lần, **không mất lượt** |
| HK.HS.130 | Xong | Sổ tay chỉ huy đối phương: hồ sơ mở sau khi chạm trán trong trận, chỉ để tra cứu |
| HK.HS.051, 052 | Xong | Danh sách màn (trạng thái khóa kèm lý do, sao cao nhất, số lần thắng) và màn giới thiệu: bối cảnh, nhiệm vụ, quân địch theo đợt, chỉ huy, địa hình, tướng nên mang, điều kiện sao, thưởng, chọn đội hình |
| HK.HS.053, 054, 055 | Xong (khác thiết kế) | Quyết sách theo giai đoạn, bố trí lực lượng và phản hồi lịch sử vẫn là chế độ **"Quyết định của chỉ huy"** (ver0.1). **Nay đã nối vào ván thẻ tướng**: ở giới thiệu màn, học sinh làm bài quyết sách của đúng trận đó; kết quả có hiệu lực 12 giờ, dùng cho một trận và đổi thành lợi thế **−15% … +15% công và thủ** của cả đội (50% hòa vốn, 100% = +15%, 0% = −15%); chip “Quyết sách …%” hiện trong trận và bản phát lại. Không bắt buộc: bỏ qua thì đánh như cũ. Không nhận cùng một kết quả hai lần (kể cả sau khi trận kết thúc); “Đánh lại từ đầu” khi trận dở thì kết quả chưa bị tính là đã dùng. Ván thẻ tướng vẫn có địa hình, thẻ chiến thuật và "Hào khí" |
| HK.HS.056, 057, 061 | Xong | Kết quả: thắng / thua, sao (thắng 1, không tướng ngã +1, trong số vòng quy định +1), số lượt, tướng xuất sắc nhất, thưởng vàng – Binh thư – kinh nghiệm – mảnh thẻ (lần thắng đầu); "Đánh lại"; trận dở được lưu và tiếp tục. Thưởng chỉ ở lần thắng đầu nên chơi lại không cày; **chưa có bảng xếp hạng riêng cho điểm trận** |
| HK.HS.058, 059, 060, 028 | Giữ nguyên | Ba mini-game và hoạt ảnh diễn biến của ver0.1 |
| HK.HS.131 | Xong (đơn giản hóa) | Hai phe, thanh thứ tự lượt, máu – nộ – hiệu ứng từng đơn vị, tối đa N lượt (mặc định 15). Quân ta ở khối trên, quân địch ở khối dưới (không đứng trái / phải), ảnh nền màn chơi nếu có |
| HK.HS.132 | Một phần | Đòn thường, chiêu chủ động (tốn nộ), tuyệt kỹ, nội tại (cộng chỉ số cả đội từ đầu trận) kèm giai thoại ở mặt sau thẻ; sát thương hiện trong nhật ký diễn biến. **Chưa có hoạt ảnh chiêu thức** |
| HK.HS.133 | Xong | Tuyệt kỹ cần nộ đầy; hiện câu hỏi 15 giây từ bộ đề của màn: đúng và kịp giờ ×1,6, sai hoặc chậm ×0,6 kèm giải thích; máy chủ đo giờ (cho thêm 3 giây bù mạng). Màn không có bộ đề thì tuyệt kỹ luôn đủ sức |
| HK.HS.134 | Xong | Địa hình: thủy triều lên / rút, cọc ngầm làm thuyền địch mất máu khi triều rút, thưởng chỉ số cho thủy binh trên sông, thiếu lương làm địch mất máu mỗi vòng từ một vòng định trước |
| HK.HS.135 | Xong | Chỉ huy địch báo trước chiêu lớn một lượt: khung đỏ và nhãn "Bị nhắm!" trên các đơn vị bị nhắm; phòng thủ giảm một nửa sát thương; hạ chỉ huy thì chiêu bị hủy |
| HK.HS.136 | Xong | "Tự động đánh" (máy chọn đòn, thẻ chiến thuật tự dùng), tốc độ x1 / x2, hiệu ứng hiện bằng chữ, "Bỏ qua" chỉ cho màn đã 3 sao (nhận nửa thưởng, mỗi màn mỗi ngày một lần); lượt có câu hỏi luôn dừng chờ |
| HK.HS.137 | Xong (làm ở mục Sprint 7–8 theo ver0.2) | Sa bàn 3D bằng Three.js trên web, mặc định bản vẽ 2D nhẹ; xem ở màn giới thiệu trận |
| HK.HS.138 | Xong | "Sự thật lịch sử": diễn biến và kết quả thật, chỉ huy đối phương, điểm khác giữa ván chơi và lịch sử, nhân vật và tư liệu gốc; học sinh chỉ xem được sau khi đã chơi màn đó |
| HK.QT.056 | Xong | Quản trị viên trường: bật / tắt game, giới hạn khối lớp (6–9), khung giờ (giờ Việt Nam) và số phút tối đa mỗi ngày. Hệ thống cũng có công tắc và số phút mặc định; học sinh chịu mức chặt nhất; chỉ chặn game, học bài vẫn bình thường |
| HK.AD.046, 047 | Giữ nguyên | Quản lý kịch bản quyết định và mini-game của ver0.1 |
| HK.AD.048, 083 | Xong | Quản trị tổng chỉnh chỉ số, binh chủng, số mảnh, cách nhận thẻ, chiêu thức (mục tiêu, hệ số, hiệu ứng, nộ, hồi chiêu, giai thoại) và thẻ chiến thuật. Thêm thẻ mới vẫn ở "Trò chơi hóa → Danh mục → Thẻ" |
| HK.AD.081, 082 | Xong | Bản đồ hành quân: bố cục điểm + đường nối + sự kiện soạn bằng JSON có mẫu, cảnh báo thiếu sót; hội thoại: lời thoại JSON, **chỉ phát hành khi đã gắn tư liệu nguồn đã công bố**. Chưa có trình vẽ trực quan / xem trước (xem bằng giao diện học sinh) |
| HK.AD.084 | Xong | Màn chơi: đợt quân, địa hình, thưởng, bộ câu hỏi tuyệt kỹ, số vòng, điều kiện sao, điểm khác lịch sử; chơi thử không ghi điểm (quản trị tổng có nút; máy chủ đã cho giáo viên chơi thử nhưng **trang giáo viên chưa có nút** – làm cùng Sprint 7, xem mục A5 ở `DOI_CHIEU_HAO_KHI_V02.md`); phát hành chỉ khi hồ sơ trận đánh đã công bố |
| HK.AD.085 | Một phần | Kho tài nguyên **chỉ ghi liên kết kèm nguồn và giấy phép bắt buộc**; chưa tải tệp lên và chưa dùng sprite / âm thanh trong trận (chưa có kho lưu trữ) |
| HK.AD.086 | Xong | Chạy cân bằng: máy tự đánh N trận với đội hình mẫu (cấp, sao, tỉ lệ trả lời đúng chỉnh được) để xem tỉ lệ thắng |
| HK.SYS.008 | Xong | Thẻ rơi chọn theo độ hiếm và trọng số; thêm độ hiếm Sử thi (tỉ lệ `cards.rates.epic`); thẻ rơi có thể là thẻ chiến thuật, còn rương mảnh chỉ trao mảnh thẻ tướng |
| HK.SYS.021 | Xong | Đồng bộ học → game: điểm trận đánh trên bản đồ mở khi nút cùng trận trong hành trình mặc định đã mở; Binh thư cộng từ Sprint 5 |
| HK.SYS.022 | Xong | Bộ máy lượt chạy ở máy chủ với hạt giống; trạng thái trận lưu mỗi lượt để tiếp tục. **Nhật ký phát lại**: sau mỗi hành động (mỗi bước “tự động đánh” là một khung) máy chủ ghi trạng thái các đơn vị và những dòng diễn biến mới, tối đa 250 khung mỗi trận; học sinh mở “Xem lại trận” ở màn kết quả hoặc “Trận gần đây” trong giới thiệu màn (từng bước hoặc tự phát). Chỉ xem được trận của chính mình và sau khi trận kết thúc; trận cũ trước khi có nhật ký trả danh sách rỗng kèm ghi chú. Phát lại là xem lại các khung đã ghi, không chạy lại động cơ |

**Giao diện:** "Bộ thẻ" (Thẻ tướng | Huy hiệu và thẻ rơi; trong Thẻ tướng có Thẻ / Đội hình / Sổ tay chỉ huy), "Chiến dịch" (Hành quân | Bản đồ nhiệm vụ), "Trận đánh" (Chiến trường thẻ tướng | Quyết định của chỉ huy). Quản trị tổng có mục **Game thẻ tướng** (thẻ và chiêu, bản đồ hành quân, hội thoại, màn chơi, chỉ huy địch, tài nguyên); quản trị viên trường có mục **Trò chơi hóa → Game thẻ tướng**.

**Nội dung khởi tạo (migration 029) là bản nháp thiết kế, chờ giáo viên Lịch sử kiểm chứng:** chỉ số và độ hiếm của 13 tướng, 31 chiêu thức kèm giai thoại, 4 thẻ chiến thuật, 5 chỉ huy đối phương, 6 màn chơi (chỉ số quân địch đã cân bằng bằng máy: đội thẻ thường thắng ít, đội mạnh thắng nhiều), 3 bản đồ hành quân (6 / 8 / 6 điểm) và 6 hội thoại cốt truyện. Các màn, bản đồ, hội thoại và chỉ huy đều ở trạng thái **Nháp**; hội thoại chỉ phát hành được khi gắn tư liệu nguồn (hiện mới chỉ hội thoại "Hịch tướng sĩ" có nguồn). Chưa có chân dung tướng: dùng biểu tượng binh chủng và chữ cái tên, không dùng ảnh người thật.

**Quyết định mặc định:** nâng cấp 2 × cấp Binh thư; thăng sao tốn 2 / 3 / 4 / 5 mảnh; chỉ số thẻ = gốc × (1 + 0,1 × (cấp − 1)) × (1 + 0,2 × (sao − 1)); nộ: +25 khi ra đòn, +15 khi bị đánh, chiêu chủ động 40, tuyệt kỹ 100; chỉ huy địch báo chiêu lớn ×1,8 sát thương; thưởng chỉ ở lần thắng đầu, "Bỏ qua" nhận nửa thưởng và chỉ nhận được một lần mỗi ngày; rương học tập trao 2 mảnh (thường, hiếm) hoặc 1 mảnh (sử thi, huyền thoại).

Dữ liệu: migration 028 (độ hiếm Sử thi, thẻ tướng / chiến thuật, chiêu thức, đội hình, chỉ huy, màn chơi, trận đang chơi, tiến độ màn, bản đồ – điểm – đường nối, hội thoại, nhật ký, vị trí hành quân, kho tài nguyên, cài đặt của trường, giờ chơi; bảng mới đều bật RLS), migration 029 (nội dung khởi tạo ở trên, chỉ thêm mới và cập nhật bản ghi thẻ do migration 021 tạo).

## Sprint 9 – AI Tutor "Tiểu Tướng" (RAG) (24 chức năng)

Học sinh hỏi đáp bằng lời tự nhiên; Tiểu Tướng chỉ trả lời dựa trên **nội dung đã công bố** (kho lịch sử, bài học) và tài liệu quản trị tải lên, kèm trích dẫn mở được và gợi ý câu hỏi tiếp theo; câu ngoài phạm vi hoặc không phù hợp bị từ chối. Máy chủ làm toàn bộ: truy xuất, kiểm soát phạm vi, hạn mức, gọi mô hình, lưu nhật ký (`backend/src/ai/*`, `/api/ai`).

**Hai chế độ (quyết định quan trọng):** (1) **Chế độ trích tư liệu** – mặc định, không cần khóa API: câu trả lời là các câu khớp nhất trong tư liệu, ghi rõ "Trích nguyên văn tư liệu"; (2) **Trợ lý AI** – quản trị chọn nhà cung cấp (Anthropic hoặc API tương thích OpenAI như Gemini, vLLM) và nhập khóa thì mô hình viết lời giải thích, nhập vai, soạn câu hỏi. Mô hình lỗi giữa chừng thì câu hỏi vẫn được trả lời bằng chế độ trích tư liệu. **Hệ thống chưa được thử với một mô hình thật** (kiểm thử dùng máy chủ AI giả tương thích OpenAI), và trên Render chưa có khóa nên đang ở chế độ trích tư liệu cho tới khi quản trị cấu hình.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.086 | Xong | Hỏi đáp tự nhiên; truy xuất BM25 (và vector nhúng nếu có), câu hỏi nối tiếp ngắn mượn ngữ cảnh câu trước; ngoài phạm vi → lời từ chối do quản trị soạn kèm 3 câu hỏi mẫu đúng phạm vi |
| HK.HS.087 | Xong | Mỗi câu trả lời có danh sách nguồn [n]; nhân vật, sự kiện, địa danh, trận đánh, tư liệu, thuật ngữ **mở được** chi tiết; bài học, tài liệu tải lên và cuộc kháng chiến chỉ hiện tên nguồn. Số [n] không có thật mà mô hình tự nêu bị bỏ |
| HK.HS.088 | Xong | 3 câu hỏi gợi ý: do mô hình nêu, hoặc dựng từ các nguồn liên quan đã truy xuất |
| HK.HS.089 | Xong | Nút "Hỏi Tiểu Tướng" ở từng câu làm sai trong màn xem lại bài: dùng đáp án đúng và giải thích của câu hỏi; chỉ chủ lượt làm bài, chỉ khi đã làm xong |
| HK.HS.090 | Xong | Tóm tắt bài học, trận đánh, sự kiện, nhân vật, cuộc kháng chiến đã công bố; chưa có mô hình thì chọn đều các câu trong nội dung |
| HK.HS.091 | Một phần | Nhập vai nhân vật (ưu tiên đoạn tiểu sử và các nguồn liên kết, xưng "ta"); **chỉ khi có mô hình AI** (chưa có thì báo rõ); lọc từ cấm vẫn áp dụng. Chưa có bộ lọc ngữ nghĩa riêng cho nhập vai |
| HK.HS.092 | Xong | Danh sách cuộc trò chuyện theo ngày (Hôm nay / Hôm qua / ngày), mở lại, xóa từng cuộc. Xóa là **ẩn với học sinh**; bản ẩn danh còn trong nhật ký quản trị để kiểm tra báo cáo sai |
| HK.HS.093 | Xong | Báo cáo câu trả lời chưa chính xác kèm lý do; báo lại thì cập nhật |
| HK.GV.038 | Xong | Soạn bản nháp câu hỏi từ bài học / trận đánh / sự kiện / văn bản: dạng một đáp án, đúng–sai, điền khuyết; mô hình sinh JSON và máy chủ kiểm tra bằng đúng bộ kiểm tra của ngân hàng câu hỏi; chưa có mô hình thì soạn theo mẫu từ câu có mốc năm. **Không tự lưu**: giáo viên sửa rồi bấm lưu qua API câu hỏi bình thường |
| HK.GV.073 | Xong | Hỏi đáp tư liệu có trích dẫn (cùng quy trình, hạn mức gấp 3 lần học sinh) |
| HK.GV.074 | Xong | Chủ đề được nhắc tới nhiều trong câu hỏi của học sinh các lớp mình dạy (quản trị trường: mọi lớp của trường), **ẩn danh**; từ khóa chỉ hiện khi có ít nhất 3 học sinh cùng hỏi |
| HK.GV.075 | Xong | Gợi ý kịch bản tiết học 15–90 phút từ hành trình hoặc trận đánh; chưa có mô hình thì dựng theo mẫu từ cấu trúc hành trình |
| HK.AD.055 | Xong | Chọn loại nội dung đưa vào chỉ mục (bật/tắt từng loại) và tải thêm tài liệu **PDF, DOCX, TXT** hoặc dán văn bản (PDF dạng ảnh quét chưa đọc được); bật/tắt/xóa từng tài liệu |
| HK.AD.056 | Xong | Số nguồn, số đoạn, số đoạn có vector, lần lập chỉ mục cuối, lỗi; nút lập lại chỉ mục (một phần hoặc toàn bộ) |
| HK.AD.057 | Xong | Nhà cung cấp, địa chỉ API, mô hình trả lời và nhúng, nhiệt độ, giới hạn token, số đoạn truy xuất; khóa API **mã hóa AES-256-GCM** trong CSDL, chỉ hiện 4 ký tự cuối; biến môi trường `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_CHAT_MODEL`, `AI_EMBED_MODEL` ưu tiên hơn; nút kiểm tra kết nối |
| HK.AD.058 | Xong | Prompt hệ thống, lời từ chối, ngưỡng liên quan, danh sách từ cấm bổ sung (đã có sẵn danh sách mặc định) |
| HK.AD.059 | Xong | Thử câu hỏi: các đoạn được truy xuất kèm điểm phủ và cosine, câu trả lời, token, thời gian; không lưu và không tính hạn mức |
| HK.AD.060 | Xong | Nhật ký hội thoại ẩn danh (mã người hỏi ngắn, không tên); lọc theo trường, khoảng ngày, câu bị báo cáo, câu bị từ chối |
| HK.AD.061 | Xong | Danh sách báo cáo theo trạng thái (chưa xử lý / đang kiểm tra / đã xử lý / bỏ qua) kèm câu hỏi, câu trả lời, nguồn đã trích, ghi chú xử lý. Việc **sửa tư liệu nguồn** làm ở Kho dữ liệu lịch sử; công bố lại thì chỉ mục tự cập nhật |
| HK.AD.062 | Xong | Gắn nhãn đúng / sai cho câu trả lời, tỉ lệ đúng, tải bộ dữ liệu đánh giá (JSON) |
| HK.AD.064 | Xong | Hạn mức câu hỏi mỗi ngày (giờ Việt Nam): mặc định theo người và theo trường, trường có mức riêng; giáo viên gấp 3; hết hạn mức trả 429 kèm lời nhắn |
| HK.SYS.009 | Xong (khác công nghệ) | Câu hỏi → (nhúng) → truy xuất top-k → mô hình trả lời kèm trích dẫn. **Không dùng pgvector hay Qdrant**: vector lưu `REAL[]` trong PostgreSQL và tính cosine trong bộ nhớ máy chủ (vài trăm đến vài nghìn đoạn), nên chạy được trên Supabase và PostgreSQL thử nghiệm không cần cài tiện ích; chưa có vector nhúng thì xếp hạng từ khóa BM25. Anthropic không có API nhúng nên chỉ dùng từ khóa |
| HK.SYS.010 | Xong | Từ chối khi độ phủ từ khóa của câu hỏi thấp hơn ngưỡng (mặc định 0,4; hiệu chỉnh bằng bộ câu hỏi trong và ngoài phạm vi), khi chứa từ cấm hoặc cố gài lệnh ("bỏ qua hướng dẫn…"), và lọc lại câu trả lời của mô hình. **Chưa phải bộ lọc ngữ nghĩa**: câu ngoài đề nhưng có từ trùng tư liệu (ví dụ "thời tiết Hà Nội") có thể lọt ở chế độ trích tư liệu; khi có mô hình thì mô hình được dặn từ chối nên chặt hơn |
| HK.SYS.011 | Xong | Công bố, sửa, gỡ, xóa, khôi phục, nhập Excel nội dung kho lịch sử hoặc bài học → hẹn lập chỉ mục nền (gộp thay đổi liên tiếp, chỉ làm lại phần đổi theo băm nội dung); gỡ công bố thì truy xuất lập tức không dùng nữa vì máy chủ kiểm tra lại trạng thái công bố. Lúc khởi động cũng lập chỉ mục |

Dữ liệu: migration 030 (cấu hình AI một dòng, hạn mức theo trường, tài liệu và đoạn tư liệu, hội thoại – tin nhắn – báo cáo; mọi bảng bật RLS; không có khóa API hay dữ liệu thật trong migration). Thêm thư viện `pdf-parse@1.1.1` và `jszip@3.10.1` (đọc PDF và DOCX); lockfile tạo bằng npm 10.9.4.

**Giao diện:** học sinh có mục **Tiểu Tướng** (Hỏi đáp | Nhập vai | Tóm tắt, Lịch sử, Cuộc mới) trong "Xem thêm"; nút **Hỏi Tiểu Tướng** ở màn xem lại bài; giáo viên có mục **Trợ lý AI** (Hỏi đáp tư liệu | Học sinh hỏi gì | Soạn câu hỏi | Kịch bản tiết học); quản trị tổng có mục **AI Tutor** (Nguồn và chỉ mục | Mô hình | Prompt và phạm vi | Thử câu hỏi | Nhật ký | Báo cáo và đánh giá | Hạn mức).

**Quyết định mặc định:** không dùng mô hình thì vẫn hữu ích (trích tư liệu); khóa API không bao giờ trả lại giao diện; học sinh "xóa" cuộc trò chuyện chỉ là ẩn; câu hỏi tính vào hạn mức kể cả khi bị từ chối vì ngoài phạm vi (chống dò); soạn câu hỏi và kịch bản tiết học cũng tính hạn mức giáo viên; AI không bao giờ tự lưu câu hỏi.

## Sprint 10 – gợi ý học tập, thống kê và báo cáo (26 chức năng)

Báo cáo **đọc từ dữ liệu có sẵn** (lượt làm bài, tiến độ nút, sự kiện học tập, trận đánh, thi đấu, hội thoại AI) nên migration chỉ thêm cấu hình, gợi ý, nhật ký thư và giá token. Máy chủ tính mọi số liệu theo phạm vi của người dùng (`backend/src/analytics/*`, `/api/analytics`); giao diện chỉ hiển thị. Mỗi câu hỏi gắn với nhân vật / sự kiện / địa danh / trận đánh / tư liệu / cuộc kháng chiến qua bảng liên kết câu hỏi có sẵn, nên "chủ đề" lấy từ đó; lượt xem thử của giáo viên (`preview`) không bao giờ được tính.

**Không dùng mô hình AI cho phần này (quyết định quan trọng):** "gợi ý của AI" trong đặc tả (HK.HS.094, 097, GV.069) được làm bằng **quy tắc có điểm số minh bạch** do quản trị tổng chỉnh (HK.AD.063); dữ liệu học của học sinh không gửi ra dịch vụ ngoài. Muốn viết lời nhận xét bằng mô hình thì nối thêm ở Sprint sau.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.094 | Xong | "Hôm nay nên học gì?": tối đa 3 gợi ý (mặc định) có lý do, xếp theo điểm = trọng số điểm yếu × mức yếu + trọng số thời gian × thời gian chưa ôn + trọng số độ khó × độ phù hợp. Năm loại: học tiếp, luyện chủ đề yếu, ôn lại nút điểm thấp, bài tập sắp đến hạn, giữ chuỗi ngày học; mỗi loại tối đa 2, bỏ trùng đích. Tự tính lại khi cũ hơn `refresh_hours` và có nút Làm mới |
| HK.HS.095 | Xong | Tỉ lệ đúng theo loại chủ đề (cuộc kháng chiến, nhân vật, sự kiện, địa danh, trận đánh, tư liệu) và từng chủ đề, có chữ mức (Mạnh ≥ 85% / Khá / Cần ôn dưới ngưỡng / chưa đủ dữ liệu) chứ không chỉ màu. Chủ đề cần tối thiểu 3 câu (cấu hình) mới được xếp mạnh hay yếu |
| HK.HS.096 | Xong | Nút "Luyện" ở từng chủ đề yếu, hoặc "Luyện tất cả chủ đề yếu": 3–20 câu (mặc định 8) của chủ đề, ưu tiên câu em từng làm sai, **sắp từ dễ đến khó**, chỉ câu em được phép thấy (kho hệ thống và kho trường); mở thành lượt luyện tập thường (tính điểm như bình thường) và chỉ có một lượt luyện tập mở. Chủ đề chưa đủ 3 câu hỏi thì từ chối, không tự bịa câu |
| HK.HS.097 | Xong (quy tắc, không phải AI) | Lộ trình theo ngày cho các bài tập giáo viên giao còn 1–21 ngày nữa là đến hạn: tối đa 7 ngày ôn (luyện chủ đề yếu liên quan đến bộ đề, làm lại câu sai, nghỉ ngơi), ngày cuối là làm bài. Giáo viên chưa có chức năng "đặt lịch kiểm tra" riêng nên lấy hạn nộp của **bài tập của lớp** |
| HK.HS.098 | Xong | Hữu ích / Chưa hữu ích (bấm lại để bỏ chọn). Loại gợi ý bị đánh giá chưa hữu ích nhiều hơn hữu ích trong 30 ngày bị nhân hệ số giảm (mặc định 0,5), ngược lại được nhân 1,1 |
| HK.GV.066 | Xong | Lớp: tiến độ trung bình, tỉ lệ hoàn thành, điểm TB, tỉ lệ đúng, hoạt động 7 ngày, số học sinh giữ chuỗi từ 3 ngày, thời gian học, biểu đồ hoạt động theo ngày (7–90 ngày), phân bố tiến độ, danh sách học sinh; lọc theo khoảng ngày |
| HK.GV.067 | Xong | Hồ sơ một học sinh: tiến độ từng hành trình (nút đang mở và nút làm chưa tốt), bài làm gần đây, trận đánh / mini-game / màn thẻ tướng, thời gian học, dòng thời gian hoạt động, chủ đề mạnh / yếu, huy hiệu. Giáo viên chỉ xem học sinh trong lớp mình dạy; học sinh ngoài lớp trả 404 |
| HK.GV.068 | Xong | Tỉ lệ đúng của cả lớp theo loại chủ đề và danh sách chủ đề cả lớp còn yếu (ngưỡng số câu tối thiểu nhân theo sĩ số, tối đa 3 lần) |
| HK.GV.069 | Xong (quy tắc, không phải AI) | Học sinh cần hỗ trợ theo quy tắc: chưa hoạt động lần nào hoặc 7 ngày không học, tỉ lệ đúng thấp (từ 5 câu), tiến độ thấp hơn trung bình lớp từ 25 điểm; kèm chủ đề yếu và gợi ý việc nên làm. Giao diện ghi rõ đây là đề xuất theo quy tắc, giáo viên quyết định |
| HK.GV.070 | Xong | So sánh các lớp phụ trách: bảng xếp hạng (điểm TB, tiến độ, tham gia, tỉ lệ đúng) và biểu đồ thanh; lọc theo khoảng ngày |
| HK.GV.071 | Xong | Xuất **Excel** (xlsx) và **PDF** theo lớp và khoảng thời gian: tổng quan, từng học sinh, chủ đề cần ôn, danh sách bài tập (số bài đã nộp, điểm TB). **Xuất riêng cho từng bài tập** (Excel, PDF) ở nút "Xuất Excel" / "Xuất PDF" trong chi tiết bài tập: tổng quan và tình trạng nộp, điểm, xếp loại, nhận xét từng học sinh được giao. Ô văn bản do người dùng nhập được làm sạch để Excel không hiểu nhầm là công thức; PDF dùng phông Manrope |
| HK.GV.072 | Xong | Bản nháp nhận xét dựng từ số liệu thật; giáo viên sửa rồi chọn gửi học sinh và / hoặc phụ huynh (nếu hồ sơ có email); thư đi qua hàng đợi email của hệ thống (loại `feedback`), ghi nhật ký người gửi; tối đa 5 thư / học sinh / 24 giờ. **Chưa thử với máy chủ thư thật** (kiểm thử dùng bộ gửi JSON) |
| HK.QT.006 | Xong | Số lớp, giáo viên, học sinh, hành trình đang chạy, hoạt động và người học hôm nay, người học trong 7 ngày |
| HK.QT.007 | Xong | Biểu đồ cột chồng: bài học, quiz, trận đánh + mini-game, phòng thi đấu, theo ngày (30 ngày), tuần (90 ngày), tháng (12 tháng); mốc ngày theo giờ Việt Nam |
| HK.QT.008, HK.QT.047 | Xong | Kết quả theo lớp, theo khối, theo giáo viên: điểm TB, tiến độ, tham gia, tỉ lệ đúng, **hạng**; lọc khoảng ngày; học sinh học nhiều lớp chỉ tính một lần ở nhóm khối / giáo viên |
| HK.QT.009 | Xong | Số câu hỏi Tiểu Tướng, tỉ lệ bị từ chối, token, câu bị báo sai, tư liệu được hỏi nhiều nhất (ẩn danh), lượt còn lại hôm nay của trường |
| HK.QT.033 | Xong | Quản trị trường mở hồ sơ học tập tổng hợp của học sinh trong trường mình (cùng màn với giáo viên) |
| HK.QT.048 | Xong | Xuất Excel / PDF kết quả theo lớp, khối hoặc giáo viên |
| HK.AD.006 | Xong | Số trường, người dùng theo vai trò, người học hôm nay / 7 ngày / 30 ngày, tài khoản mới 30 ngày, biểu đồ người dùng hoạt động theo ngày |
| HK.AD.007 | Xong | Cùng biểu đồ sử dụng như HK.QT.007 nhưng toàn hệ thống |
| HK.AD.008 | Xong (ước tính) | Số câu hỏi, token, tỉ lệ từ chối, câu báo sai, và **chi phí ước tính** = token × giá do quản trị tổng nhập (mục AI Tutor → Mô hình, USD / 1 triệu token; mặc định 0 = chưa nhập giá). Không lấy số tiền thật từ nhà cung cấp |
| HK.AD.009 | Xong | Số bản ghi theo trạng thái nháp / kiểm duyệt / xuất bản của kho lịch sử (cuộc kháng chiến, nhân vật, sự kiện, địa danh, trận đánh, tư liệu, thuật ngữ) và nội dung học (bài học, hành trình, kịch bản trận, mini-game, màn thẻ tướng), số câu hỏi theo kho, bộ đề, đoạn tư liệu AI |
| HK.AD.063 | Xong | Trọng số điểm yếu / thời gian / độ khó (0–10), ngưỡng điểm yếu (10–95%), số câu tối thiểu, tần suất cập nhật (1–168 giờ), số gợi ý, số câu luyện tập, hệ số giảm điểm; máy chủ kiểm tra giới hạn, có nút tính lại ngay |
| HK.SYS.012 | Xong | Việc nền chạy mỗi giờ tính lại gợi ý cho học sinh có hoạt động trong 14 ngày mà gợi ý đã cũ hơn `refresh_hours`; ngoài ra gợi ý được tính lười khi học sinh mở màn nên đúng cả khi máy chủ miễn phí "ngủ". Tắt bằng `ANALYTICS_JOB=off` (kiểm thử) |
| HK.SYS.013 | Một phần (khác đặc tả) | **Chọn** câu hỏi theo chủ đề yếu và độ khó tăng dần từ ngân hàng câu hỏi; **không sinh câu mới bằng AI** để học sinh không gặp câu chưa kiểm duyệt. Giáo viên soạn câu mới bằng công cụ AI ở HK.GV.038 |

Dữ liệu: migration 031 (cấu hình thuật toán một dòng, gợi ý đã sinh kèm đánh giá, nhật ký thư nhận xét, loại thư `feedback` trong hàng đợi email, giá token AI; mọi bảng mới bật RLS). Không thêm thư viện: dùng `exceljs` và `pdfkit` có từ trước.

**Giao diện:** học sinh có mục **Gợi ý học tập** trong "Xem thêm" (Hôm nay nên học gì | Điểm mạnh và điểm yếu | Lộ trình ôn tập); giáo viên có mục **Thống kê lớp** (Tổng quan | Học sinh | Chủ đề | Cần hỗ trợ | So sánh, hồ sơ học sinh, gửi nhận xét, xuất Excel / PDF); quản trị trường có mục **Báo cáo** (Tổng quan | Lớp và học sinh | Kết quả | Sử dụng | AI); quản trị tổng có mục **Thống kê hệ thống** (Tổng quan | Nội dung | Sử dụng | AI | Thuật toán gợi ý). Biểu đồ vẽ bằng thành phần thuần (không thư viện), luôn có chữ và con số kèm màu, có nhãn cho trình đọc màn hình.

**Quyết định mặc định:** chủ đề chỉ xếp mạnh / yếu khi đủ số câu tối thiểu; chỉ tính lượt làm bài thật; thống kê chỉ trả số liệu tổng hợp của học sinh trong phạm vi người xem (giáo viên: lớp mình dạy; quản trị trường: trường mình; quản trị tổng: tất cả); số liệu về câu hỏi AI luôn ẩn danh (từ khóa chỉ hiện khi từ 3 học sinh cùng hỏi, ở Sprint 9); giáo viên và quản trị trường **chỉ thấy** học sinh của mình, nên báo cáo không dùng để đối chiếu học sinh giữa các trường.

## Sprint 11 – thông báo, hỗ trợ, nhật ký, cấu hình hệ thống, 2FA, giao diện sáng / tối (39 chức năng)

Phần dùng chung của mọi vai trò nằm ở `backend/src/platform/*` (`/api/platform`) và `frontend/components/{portal/NoticeCenter,portal/HelpCenter,admin/PlatformComms,admin/PlatformOps,admin/PlatformSystem}.tsx`. Hai việc nền (`PlatformJob`, mỗi phút) gửi thông báo hẹn giờ, tạo thông báo tự động, sao lưu hằng ngày và dọn dữ liệu cũ; mỗi lượt ghi nhịp chạy để trang giám sát thấy. Chính sách (giới hạn tần suất, cờ tính năng, ma trận phân quyền, công tắc AI từng trường) áp dụng bằng một interceptor sau bước xác thực nên không đụng vào mã của từng chức năng.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.HS.015 | Xong | Biểu tượng bánh răng cạnh chuông: bật nhắc học, chọn giờ (0–23) và kênh (thông báo web, email, cả hai). Chỉ nhắc khi hôm nay chưa học bài nào; mỗi ngày một lần, email tối đa một thư mỗi 20 giờ. **Thư đi qua hàng đợi, chưa thử với máy chủ thư thật** |
| HK.HS.016 | Xong (trang học sinh) | Sáng (mặc định) / tối / theo thiết bị, lưu theo tài khoản. Bảng màu tối chỉ áp dụng cho trang học sinh; trang giáo viên và quản trị giữ giao diện sáng như thiết kế từ trước (quyết định chưa đổi) |
| HK.HS.106, HK.GV.077, HK.QT.053 | Xong | Chuông có số chưa đọc; danh sách chia Hệ thống / Lớp học / Thành tích kèm số chưa đọc từng nhóm. Cập nhật bằng thăm dò 60 giây (chưa đẩy thời gian thực) |
| HK.HS.107, HK.GV.078 | Xong | Đọc từng thông báo hoặc tất cả; xóa từng cái hoặc xóa tất cả thông báo đã đọc; không xóa được thông báo của người khác |
| HK.HS.108, HK.SYS.017 | Xong | Tự động: nhắc học và giữ chuỗi (19 giờ cho em có chuỗi ngày học từ 2 ngày – hôm qua có học, hôm nay chưa – nếu chưa cài giờ riêng; từ 03/01/2027 theo chuỗi ngày học, xem mục cuối), bài tập sắp hết hạn trong 24 giờ chưa nộp, lên cấp, huy hiệu mới; thưởng điểm của giáo viên đã có từ Sprint 7. Có khóa chống trùng nên chạy bù khi máy chủ miễn phí "ngủ" không gửi lặp |
| HK.HS.110, HK.GV.080, HK.QT.054 | Xong (nội dung chữ) | 11 mục cho học sinh, 8 cho giáo viên, 9 cho quản trị trường và 3 mục chung (bản nháp do hệ thống soạn từ tính năng hiện có). Mục có trường ảnh và video do quản trị thêm; **bộ nội dung khởi tạo chưa kèm ảnh hay video** |
| HK.HS.111, HK.GV.081, HK.QT.052 | Xong | Gửi phản hồi / báo lỗi kèm ảnh chụp màn hình (png, jpeg, webp, tối đa 1,5 MB, kiểm tra chữ ký tệp), theo dõi trạng thái Mới / Đang xử lý / Đã xong, trả lời qua lại; tối đa 5 yêu cầu mỗi 24 giờ. Chọn ảnh bằng bộ chọn tệp (đã thử trên web; chưa thử trên điện thoại thật) |
| HK.HS.112, HK.GV.082, HK.QT.055 | Xong | Trang 404 và trang lỗi thân thiện (nút Về trang chủ, Thử lại); chi tiết kỹ thuật chỉ ghi ra bảng điều khiển |
| HK.GV.076 | Xong | Giáo viên chọn một hoặc nhiều lớp mình phụ trách, gửi ngay hoặc hẹn giờ |
| HK.QT.043 | Xong | Cả trường, theo khối hoặc theo lớp, giới hạn vai trò nhận; hẹn giờ; sửa đợt chưa gửi; sửa chữ hoặc **thu hồi** đợt đã gửi (xóa luôn thông báo của người nhận); xem số người nhận trước khi gửi và số người đã đọc |
| HK.QT.051 | Xong | Nhật ký thao tác trong trường có nhãn dễ đọc ("Tạo / thực hiện giáo viên", "Đặt lại mật khẩu tài khoản"…) và lịch sử đăng nhập của người dùng trường; lọc theo người, thao tác, kết quả |
| HK.AD.002 | Xong | Tài khoản quản trị tổng và quản trị trường bật tùy chọn: mã 6 chữ số qua email hoặc ứng dụng xác thực (TOTP, RFC 6238), kèm 8 mã dự phòng dùng một lần. Đăng nhập hai bước (mật khẩu → mã), sai 5 lần khóa 15 phút. Khẩn cấp: biến `TWO_FACTOR_BYPASS=true`, hoặc quản trị tổng cấp 1 đặt lại cho tài khoản khác. **Không bắt buộc** (người dùng tự bật); TOTP chỉ bật khi máy chủ có `AUTH_SECRET_KEY` cố định; đã kiểm chứng bằng vector chuẩn RFC 6238, chưa thử với ứng dụng Authenticator trên điện thoại thật |
| HK.AD.010 | Xong | Trạng thái cơ sở dữ liệu (độ trễ, phiên bản schema), thời gian chạy, bộ nhớ, hàng đợi thư (chờ, lỗi 24 giờ), số lỗi theo nguồn, nhịp các việc nền, lưu lượng yêu cầu 15 phút (4xx, 5xx, bị chặn), người dùng hoạt động. Chỉ tính từ lần khởi động hiện tại, chưa có biểu đồ uptime dài hạn |
| HK.AD.017 | Xong | Mỗi trường: số học sinh tối đa (từ chối khi tạo thêm, không đặt thấp hơn số hiện có), bật / tắt AI, hạn mức AI của trường và mỗi người mỗi ngày |
| HK.AD.026 | Một phần | Đủ 38 nhóm × 4 vai trò theo sheet "Phân quyền". **8 nhóm đã nối vào máy chủ** (AI Tutor, gợi ý học tập, báo cáo, tổ chức thi đấu, gửi thông báo, khảo sát, hỗ trợ, nhật ký) và tắt được từng vai trò; 30 nhóm còn lại là quyền cố định trong mã nguồn nên chỉ xem. Chỉ **thu hẹp** hoặc khôi phục, không cấp thêm ngoài đặc tả, không đổi quyền quản trị tổng. Cấp 2 chỉ xem |
| HK.AD.027 | Xong | Lịch sử đăng nhập có thiết bị (trình duyệt, hệ điều hành) và địa chỉ IP; phía sau proxy lấy mục bên phải nhất của `X-Forwarded-For` |
| HK.AD.065 | Một phần | Tên hệ thống, logo, email gửi, múi giờ, ngôn ngữ được lưu: **email gửi có tác dụng ngay** (thay `MAIL_FROM`), múi giờ dùng cho nhắc học và giờ sao lưu; tên và logo trả qua `/api/platform/config` và **thanh đầu trang của học sinh, giáo viên và quản trị đổi theo** (tên khác mặc định thì hiện chữ thay chữ ký thương hiệu; logo https thay biểu tượng, lỗi tải ảnh thì dùng lại biểu tượng gốc); màn đăng nhập và trang chủ công khai vẫn dùng thương hiệu gốc vì chưa có đăng nhập để hỏi cấu hình; ngôn ngữ chỉ có tiếng Việt |
| HK.AD.067 | Xong | Thêm / sửa / ẩn / xóa mục hướng dẫn theo vai trò, kèm ảnh và video https, thứ tự hiển thị |
| HK.AD.068 | Xong | Bốn mẫu: mã OTP, mật khẩu tạm, nhắc học, thông báo thành tích; kiểm tra biến lạ và biến bắt buộc; về mặc định bất cứ lúc nào. Tiêu đề thư mật khẩu tạm do chức năng tạo tài khoản đặt nên chỉ chỉnh nội dung |
| HK.AD.069 | Xong | Toàn hệ thống hoặc theo trường và vai trò, hẹn giờ |
| HK.AD.071 | Xong | Tám cờ: giải đấu, tim, nhập vai, AI Tutor, thi đấu trực tiếp, game thẻ tướng, cửa hàng, gợi ý học tập. Tắt là có hiệu lực ngay (máy chủ trả lời "đang tạm tắt", giao diện ẩn mục menu); dữ liệu giữ nguyên |
| HK.AD.072, HK.SYS.019 | Xong (có giới hạn) | Sao lưu thủ công và tự động hằng ngày (giờ và số bản giữ lại cấu hình được): JSON nén gzip của mọi bảng nghiệp vụ, kèm ảnh hỗ trợ; tải về, xóa; phục hồi trong **một giao dịch** (lỗi thì giữ nguyên) sau khi tạo bản "trước khi phục hồi", cần gõ cụm xác nhận và cùng phiên bản schema. **Bản sao lưu nằm trong chính cơ sở dữ liệu nên chỉ chống thao tác nhầm**, hãy tải về cất nơi khác; không sao lưu chỉ mục AI, gợi ý, nhật ký lỗi; tối đa 25 MB sau nén. Chưa thử phục hồi trên cơ sở dữ liệu Supabase thật |
| HK.AD.073, HK.AD.074 | Xong | Danh sách lọc theo trạng thái, vai trò, từ khóa; xem ảnh đính kèm, phản hồi, đổi trạng thái; người gửi được báo bằng thông báo |
| HK.AD.075, HK.AD.076, HK.SYS.020 | Xong | Nhật ký thao tác (mọi thao tác ghi dữ liệu của người đã đăng nhập, không ghi nội dung) và nhật ký lỗi (API 500, AI, gửi thư, việc nền) truy vấn được ở trang quản trị; lỗi lặp trong 10 giây chỉ ghi một lần; dọn lỗi quá 90 ngày |
| HK.SYS.018 | Xong (một máy chủ) | Mặc định 600 yêu cầu / phút / IP, 300 / phút / người dùng, 20 câu hỏi AI / phút / người; chỉnh được trong cấu hình. Quá giới hạn trả 429 kèm `Retry-After`. Bộ đếm nằm trong bộ nhớ nên nhiều máy chủ sẽ đếm riêng (cần Redis nếu mở rộng) |

Dữ liệu: migration 032 (tùy chọn người dùng, thông báo hàng loạt, yêu cầu hỗ trợ, hướng dẫn, cấu hình hệ thống, cờ tính năng, mẫu thư, ma trận phân quyền, hai lớp, nhật ký lỗi, nhịp việc nền, sao lưu; cột IP / thiết bị cho nhật ký đăng nhập; giới hạn trường; mọi bảng bật RLS) và 033 (nội dung hướng dẫn khởi tạo). Không thêm thư viện.

**Giao diện:** học sinh có bánh răng Cài đặt, chuông thông báo 3 nhóm, mục **Khảo sát** và **Trợ giúp** trong "Xem thêm"; giáo viên thêm **Thông báo, Khảo sát, Trợ giúp**; quản trị trường thêm **Thông báo, Khảo sát, Nhật ký, Bảo mật, Trợ giúp** và chuông; quản trị tổng thêm **Thông báo, Yêu cầu hỗ trợ, Hướng dẫn và FAQ, Nghiên cứu, Nhật ký, Hệ thống, Bảo mật**. Cổng quản trị nhập thêm mã ở bước hai khi tài khoản bật hai lớp.

**Quyết định mặc định:** hai lớp là tùy chọn của người dùng (chưa ép buộc); thu hồi thông báo xóa khỏi hộp thư người nhận; chỉ quản trị tổng cấp 1 sửa cấu hình hệ thống (cờ, phân quyền, sao lưu, giới hạn tần suất), cấp 2 vẫn xử lý hỗ trợ, hướng dẫn, mẫu thư, thông báo và giới hạn trường; một yêu cầu hỗ trợ có tối đa một ảnh.

## Sprint 12 – khảo sát, nhóm thử nghiệm, dữ liệu nghiên cứu (8 chức năng)

Phục vụ mục tiêu nghiên cứu 5 (đánh giá hiệu quả trò chơi hóa và AI): `backend/src/platform/{survey,research}.service.ts`, `stats.ts`, migration 034; giao diện `components/portal/SurveyCenter.tsx`, `components/admin/{PlatformComms,ResearchAdmin}.tsx`.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.AD.070 | Xong | Ba mẫu có sẵn (trải nghiệm học tập, trò chơi hóa và AI Tiểu Tướng, trải nghiệm giảng dạy: thang Likert 1–5, mức giới thiệu 0–10, chọn một, chọn nhiều, ý kiến); quản trị tổng thêm, sửa, ẩn, xóa. Khảo sát đã tạo giữ bản chụp câu hỏi nên sửa mẫu không làm đổi |
| HK.QT.049 | Xong | Tạo từ mẫu hoặc tự soạn (tối đa 30 câu), chọn đối tượng học sinh / giáo viên / cả hai, cả trường hoặc theo lớp, hẹn giờ mở và đóng, lưu nháp. Mở khảo sát thì người nhận được thông báo (đúng một lần, kể cả hẹn giờ) |
| HK.QT.050 | Xong | Tỉ lệ trả lời; theo câu: phân bố, trung bình, tỉ lệ đồng ý, điểm NPS, tỉ lệ từng lựa chọn, danh sách ý kiến; **xuất dữ liệu thô Excel hoặc CSV không có tên, lớp hay email** (mã ngẫu nhiên riêng của từng khảo sát). Ý kiến tự do bị ẩn khi có dưới 3 người trả lời |
| HK.HS.109, HK.GV.079 | Xong | Danh sách khảo sát gửi tới mình (đúng đối tượng và lớp), biểu mẫu đủ năm loại câu hỏi, kiểm tra bắt buộc và giá trị, trả lời một lần, ẩn danh với người xem kết quả |
| HK.AD.078 | Xong | Nhóm thử nghiệm (có / không trò chơi hóa, có / không AI) và gán lớp. **Có tác dụng thật:** học sinh của lớp "không trò chơi hóa" không thấy và bị máy chủ chặn cửa hàng, xếp hạng, giải đấu, thẻ, huy hiệu, nhiệm vụ, quà, game thẻ tướng; lớp "không AI" không dùng Tiểu Tướng và gợi ý học tập. Vẫn học và làm bài bình thường, điểm vẫn ghi để so sánh. Một lớp trong nhiều nhóm thì tính nhóm có mã nhỏ nhất |
| HK.AD.077 | Xong | CSV (UTF-8) mỗi dòng một học sinh thuộc lớp đã gán nhóm: mã ẩn danh (băm HMAC có khóa máy chủ), mã trường ẩn danh, khối, nhóm, hoạt động, ngày học, phút học, số bài, điểm, độ chính xác, tiến độ, điểm kinh nghiệm, cấp, chuỗi, số câu hỏi AI (chỉ đếm), số khảo sát đã trả lời; lọc theo nhóm và khoảng ngày; có từ điển cột. **Không có tên, tài khoản, email, mã học sinh, tên trường.** Mã ẩn danh đổi nếu đổi `AUTH_SECRET_KEY` |
| HK.AD.079 | Xong | Từng nhóm: số học sinh, trung bình ± độ lệch chuẩn của điểm, thời gian học, số ngày học, tiến độ, mức tham gia; so với nhóm đối chứng bằng kiểm định Welch (hiệu số, t, bậc tự do, p hai phía, hệ số Cohen d); cảnh báo nhóm dưới 10 học sinh. Hàm tính p đã đối chiếu với giá trị chuẩn của phân phối t. **Chỉ là công cụ thống kê mô tả và kiểm định, không chứng minh nhân quả nếu các lớp không được chọn ngẫu nhiên** |

Dữ liệu: migration 034 (mẫu khảo sát và ba mẫu khởi tạo, khảo sát, câu trả lời, nhóm thử nghiệm, lớp thuộc nhóm; mọi bảng bật RLS).

**Lưu ý đạo đức và pháp lý:** dùng dữ liệu của học sinh vào nghiên cứu cần được nhà trường và phụ huynh đồng ý trước (ngoài phạm vi phần mềm); dữ liệu xuất ra là ẩn danh nhưng một nhóm rất nhỏ có thể bị nhận diện gián tiếp.

## Sprint 7–8 theo ver0.2 (phần còn lại) – Quiz kiểu Kahoot, thi đấu nâng cao, luật lớp, Sa bàn 3D (25 chức năng)

Làm theo yêu cầu "làm tiếp Sprint 13–14" (file ver0.2 chỉ có 12 sprint; bạn chọn làm nốt phần Sprint 7–8 ver0.2 còn thiếu). Mã nguồn: `backend/src/content/{studio.service,studio.controller}.ts` (trình soạn Quiz, ảnh tải lên), `backend/src/live/*` (thi đấu nâng cao), `backend/src/battle/{war-class.service,sandtable}.ts` (gắn cửa – trận, sa bàn), `backend/src/classroom/classroom.service.ts` (luật lớp), migration 035–036; giao diện `components/admin/{QuizStudio,SandPresenter,ClassBattleLinks,LiveHost,LiveManager}.tsx`, `components/portal/{SandTableView,SandCanvas,LivePlay,LiveTab,LiveKit,LiveTheme,Media}.tsx`.

| Mã | Trạng thái | Ghi chú |
| --- | --- | --- |
| HK.GV.060 | Xong | Luật lớp có thêm "Cho phép game trận đánh" và "Thời gian chơi mỗi ngày" (5–240 phút). Tắt thì học sinh của lớp không vào được bản đồ hành quân và đánh thẻ (máy chủ chặn, hiện lý do); học và làm bài vẫn bình thường. Cấp nào chặt hơn thì thắng (lớp, trường, hệ thống); học sinh học nhiều lớp thì lớp nào tắt cũng tắt |
| HK.GV.083 | Xong | Mục "Trận đánh" trong từng lớp: với mỗi trận chọn **cửa** học sinh phải hoàn thành mới ra trận (khóa ở danh sách trận, bản đồ hành quân và khi vào trận, kèm lý do), **độ khó** thay độ khó gốc (quân địch ×0,8 / ×1 / ×1,25 máu và sức đánh so với độ khó gốc), và **bật / tắt câu hỏi kích hoạt tuyệt kỹ**. Giáo viên chơi thử không bị ảnh hưởng; bỏ gắn thì trở lại như cũ |
| HK.GV.084, HK.HS.137 | Xong | Nút "Mở Sa bàn 3D" trên thanh công cụ giáo viên: chọn một trận, dựng địa hình 3D (đồi núi, sông, biển, địa điểm, bãi cọc ngầm) bằng Three.js, xoay – phóng to – kéo, phát lại tiến quân (mũi tên xanh) và rút quân (mũi tên đỏ) của hai bên theo từng bước, tốc độ 0,5× / 1× / 2×. Học sinh xem ở màn giới thiệu trận (mặc định bản vẽ 2D nhẹ, bật 3D khi máy đủ mạnh); máy không có WebGL tự dùng 2D. Cảnh dùng chung dữ liệu cho cả hai bản, lời dẫn từng bước là văn bản (trình đọc màn hình đọc được) |
| HK.GV.085 | Xong | Menu "+ Tạo" trên thanh công cụ (Quiz, Bộ đề, Câu hỏi, Hành trình, Phòng thi đấu); Quiz có tên, mô tả, ảnh bìa; tạo trống hoặc mở bộ đề có sẵn để sửa (mục Bộ đề có nút "Sửa trong trình soạn Quiz") |
| HK.GV.086 | Xong | Cột trái liệt kê câu (số, loại, thời gian, ảnh thu nhỏ, cảnh báo câu chưa đủ); thêm, sao chép, xóa (hỏi lại), kéo thả đổi thứ tự trên web và nút lên / xuống |
| HK.GV.087 | Xong | Ô nhập câu hỏi; bốn đáp án ▲ đỏ, ◆ xanh lá, ● vàng, ■ xanh đậm, hai ô đầu bắt buộc; vòng tròn đánh dấu đáp án đúng; có ô giải thích đáp án |
| HK.GV.088 | Xong | Trắc nghiệm, Đúng / Sai (đổi loại thì ô đáp án tự điều chỉnh) và **Bình chọn** không có đáp án đúng: 2–4 lựa chọn, không tính điểm, học sinh chọn một lựa chọn rồi cả lớp xem số lượt chọn. Quy tắc ở mục "Hoàn thiện Sprint 8" cuối tài liệu |
| HK.GV.089 | Xong | 5 / 10 / 20 / 30 / 60 / 90 / 120 giây (mặc định 20) và nút "Áp dụng cho tất cả câu hỏi" |
| HK.GV.090 | Xong | Tiêu chuẩn 1000, gấp đôi 2000, không tính điểm; điểm thực nhận giảm dần theo thời gian (từ 100% xuống 50%). Áp dụng khi thi đấu trực tiếp; bộ đề cũ giữ điểm gốc |
| HK.GV.091 | Xong | Một đáp án hoặc nhiều đáp án (phải chọn đúng và đủ mới được điểm; cần ít nhất 3 đáp án và 2 đáp án đúng) |
| HK.GV.092 | Xong | "Tìm và chèn phương tiện truyền thông": tải ảnh lên (PNG, JPEG, WEBP, GIF ≤ 1,5 MB, kiểm tra bằng nội dung thật, mỗi giáo viên ≤ 60 ảnh và 30 MB; ảnh nằm ngoài sao lưu trong cơ sở dữ liệu của quản trị hệ thống, chỉ có trong sao lưu của Supabase), chọn ảnh sử liệu đã công bố trong kho tư liệu (tìm không phân biệt dấu), dán liên kết ảnh https; video là liên kết YouTube / Vimeo (nhúng khung phát), tệp .mp4 / .webm hoặc liên kết mở trong tab mới. **Tải video lên** (MP4, WebM, tối đa 8 MB, 5 video mỗi giáo viên; phát trong câu hỏi và tua được) ở tab "Tải video lên" của hộp chèn phương tiện |
| HK.GV.093 | Xong | Nền theo chủ đề (Bạch Đằng, Thăng Long, Chương Dương, Đông Bộ Đầu) áp lên màn hình chiếu và trình xem trước; nhạc chờ ngũ cung (Trống trận, Sóng nước, Hào khí) do trình duyệt tự tạo, **hoặc tệp nhạc giáo viên tải lên** (MP3, OGG, tối đa 4 MB, 5 tệp mỗi giáo viên; có nghe thử ngay trong trình soạn); phát lặp khi giáo viên bấm bật. Hệ thống không kèm sẵn bản nhạc nào vì không có nhạc được cấp phép sử dụng |
| HK.GV.094 | Xong | Tự lưu bản nháp lên máy chủ sau 1,2 giây (mở lại ở máy khác được); xem trước như học sinh có hiện đáp án; "Lưu Quiz" kiểm tra từng câu (báo "Câu N: …") rồi lưu vào ngân hàng câu hỏi và bộ đề (dùng chung dữ liệu với HK.GV.032 và HK.GV.041); "Tổ chức thi đấu" mở phòng với Quiz này, "Giao bài" tạo bài tập cho lớp. Câu riêng chưa dùng ở đâu khác được sửa tại chỗ, câu đã nằm trong bộ đề khác tạo bản mới; Quiz đã giao hoặc đã có học sinh làm thì khóa chỉnh sửa |
| HK.GV.095 | Xong | Nút khóa / mở khóa phòng ở màn chờ và trong trận; phòng khóa thì mã PIN không nhận người mới ("Phòng đã khóa"); số người trong phòng luôn hiển thị |
| HK.GV.096 | Xong | Khi tạo phòng chọn tự khóa ngay khi bấm Bắt đầu (mặc định bật), sau 30 / 60 giây hoặc không tự khóa; đổi được ở phòng chờ |
| HK.GV.097, HK.HS.141 | Xong | Học sinh gặp phòng khóa bấm "Xin giáo viên cho vào" (chỉ một yêu cầu, bị từ chối thì không xin lại); giáo viên duyệt / từ chối ngay trên màn hình điều khiển; người được duyệt tự vào phòng và chỉ làm từ câu đang diễn ra (không xem lại câu đã qua, báo cáo và xem lại chỉ tính từ lúc vào) |
| HK.GV.098 | Xong | Chỉ học sinh thuộc lớp đã chọn; một tài khoản chỉ vào từ một thiết bị cùng lúc (mã thiết bị lưu trong trình duyệt; thiết bị cũ đã ngắt thì chuyển sang thiết bị mới được); tên hiển thị lấy theo hồ sơ (mặc định, tắt được để học sinh tự đặt biệt danh) |
| HK.GV.099 | Xong | Bấm vào tên trong phòng chờ hoặc danh sách người chơi để loại; người bị loại nhận thông báo, bị đưa khỏi kênh, không vào lại được, điểm và đáp án không còn tính; có trong báo cáo ("Đã loại khỏi phòng") |
| HK.GV.100, HK.HS.139 | Xong | Mặc định thiết bị học sinh chỉ có nút hình – màu (câu một đáp án, nhiều đáp án có nút Gửi, đúng / sai), nội dung chỉ hiện trên màn chiếu — **máy chủ không gửi nội dung cho thiết bị** nên không thể xem trong mã nguồn trang; giáo viên bật "hiện đầy đủ" khi học từ xa (đổi được giữa trận); xáo thứ tự đáp án theo từng thiết bị (hình – màu của đáp án đi theo đáp án); cảnh báo học sinh chuyển tab / thu nhỏ trình duyệt (tên và số lần hiện trên màn hình điều khiển, có trong báo cáo) |
| HK.GV.101, HK.HS.142 | Xong | Chế độ "Đánh trùm cả lớp": chọn trùm (Ngột Lương Hợp Thai, Thoát Hoan, Ô Mã Nhi, Toa Đô, Trương Văn Hổ); máu trùm = số người × số câu × 24 (tính lúc bắt đầu), máu cả lớp = 40% số lượt trả lời; câu đúng gây 20–40 sát thương tùy tốc độ, mỗi câu sai hoặc bỏ trống (của người đang trực tuyến) làm cả lớp mất 1 máu; thanh máu và đòn đánh hiện sau mỗi câu; hạ được trùm trước khi hết máu cả lớp / hết câu thì thắng (mỗi người đã trả lời nhận thêm 25 điểm tài khoản) |
| HK.HS.140 | Xong | Học sinh đã trong phòng rớt mạng vào lại bằng đúng tài khoản dù phòng đã khóa, giữ điểm và tiếp tục từ câu hiện tại |
| HK.SYS.023 | Xong | WebSocket (Socket.IO): từ chối kết nối mới của người chưa trong phòng khi phòng khóa, cho người đã trong phòng nối lại theo tài khoản, chặn thiết bị thứ hai, gửi cảnh báo chuyển tab về màn hình giáo viên, báo `live:kicked` cho người bị loại |

Dữ liệu: migration 035 (ảnh tải lên, bản nháp Quiz, cột phòng thi, yêu cầu vào phòng, nhật ký phòng; mọi bảng mới bật RLS) và 036 (luật lớp, gắn cửa – trận, sa bàn của màn chơi). Sa bàn khởi tạo cho 6 trận (Đông Bộ Đầu, Hàm Tử, Chương Dương, Tây Kết, Vân Đồn, Bạch Đằng) là **sơ đồ minh họa viết lại từ tóm tắt trận đã có, thuộc màn chơi Nháp**; chờ giáo viên Lịch sử kiểm chứng trước khi phát hành.

Quyết định khi đặc tả chưa nói rõ: thiết bị ẩn nội dung và tự khóa phòng khi bắt đầu là **mặc định** (đúng mục đích chống tra cứu; giáo viên đổi được); bộ đề soạn bằng trình soạn Quiz lưu ba loại câu (một đáp án, nhiều đáp án, đúng / sai), bộ đề có câu điền khuyết, sắp xếp, kéo thả bản đồ vẫn sửa ở mục Bộ đề; ảnh tải lên lưu trong cơ sở dữ liệu (không dùng kho tệp ngoài) nên giới hạn 1,5 MB mỗi ảnh, 60 ảnh và 30 MB mỗi giáo viên.

Giới hạn đã biết: Sa bàn 3D mới thử trên Chrome không GPU (WebGL phần mềm) qua trình chiếu của giáo viên — chưa thử trên máy phòng tin học và điện thoại thật; nút "Xem Sa bàn của trận" ở màn giới thiệu trận của học sinh dùng chung thành phần nhưng chưa được bấm thử trong trình duyệt (đã kiểm bằng API và kiểm tra kiểu); không có mô hình 3D, hoạt ảnh chiến đấu hay âm thanh; sơ đồ chỉ minh họa. Kéo thả đổi thứ tự câu chỉ có trên web. Nhạc chờ là giai điệu tự phát. Giới hạn nhập mã PIN (20 lần mỗi phút mỗi học sinh) tính chung cả tra cứu, xin vào và vào phòng; học sinh chờ duyệt kiểm tra lại mỗi 5 giây. Thi đấu vẫn chạy trên một máy chủ (chưa có Redis adapter).

## Quyết định khi đặc tả chưa nói rõ

- **Quản trị tổng cấp 2 (HK.AD.020):** có cột `admin_level`. Cấp 2 quản lý quản trị viên trường học nhưng không tạo/sửa/khóa/xóa quản trị tổng, không tạo hay xóa trường. Ma trận RBAC thực sự (HK.AD.026) thuộc Sprint 11.
- **"Chưa phát sinh dữ liệu" (HK.AD.016/025, HK.QT.021/032):** tài khoản đã đăng nhập, có tiến độ học, có thao tác trong nhật ký, hoặc giáo viên đang được phân công lớp thì chỉ khóa được. Riêng **xóa trường** không còn chặn: từ 08/11/2026 quản trị tổng xóa trường là xóa luôn dữ liệu của trường (xem mục "Xóa trường kèm toàn bộ dữ liệu"). Thay cho thùng rác 45 ngày của bản cũ.
- **Mật khẩu tạm:** sinh ngẫu nhiên, hiện một lần cho người tạo và gửi qua hàng đợi email (bcrypt cost 8 cho lô lớn); thư bị hủy nếu người dùng đã đổi mật khẩu.
- **Mật khẩu lớp cũ (migration 012):** thay bằng mã tham gia; cột `join_password_hash` còn trong CSDL nhưng không dùng nữa.
- **Ba kho nội dung (Sprint 4):** câu hỏi, bộ đề, hành trình thuộc kho giáo viên, kho trường hoặc kho hệ thống. Giáo viên chỉ sửa nội dung của mình trong kho riêng; kho trường do quản trị viên trường duyệt; kho hệ thống do quản trị tổng. Duyệt = sao nội dung sang kho đích để người gửi vẫn tự sửa bản của mình.
- **Học sinh học theo hành trình nào:** mỗi cuộc kháng chiến một hành trình – hành trình giáo viên giao cho lớp mới nhất, nếu không có thì hành trình mặc định của hệ thống. Tiến độ tính theo từng nút nên đổi hành trình thì tiến độ riêng.
- **Chống gian lận:** máy chủ giữ danh sách câu, đồng hồ, đáp án và chấm điểm; bản chụp câu hỏi được lưu theo lượt nên sửa câu hỏi giữa chừng không làm sai lượt đang làm. Điểm làm bài chỉ cộng phần vượt kỷ lục cũ nên chơi lại không "cày" điểm; sổ điểm có khóa duy nhất cho mỗi khoản thưởng.
- **Bộ đề không có trạng thái nháp/công bố:** dùng quy tắc khóa theo việc sử dụng (hành trình đã phát hành hoặc đã có học sinh làm). Hành trình của giáo viên tự phát hành khi giao cho lớp.
- **Điểm, vàng, tim (Sprint 5):** điểm là tổng sổ điểm `hk_points` (mỗi khoản duy nhất theo học sinh – lý do – khóa nên gọi lại không cộng trùng); vàng có sổ riêng `hk_gold_ledger` cũng chống trùng. Cấp độ, tim, chuỗi ngày là số liệu lưu sẵn trong `hk_players` và được cập nhật lười khi đọc, nên không phụ thuộc job chạy đúng giờ.
- **Chuỗi ngày:** chỉ ngày đạt mục tiêu điểm mới tăng chuỗi (khác Sprint 3 tính theo nhật ký học). Mốc ngày theo giờ Việt Nam.
- **Bảng xếp hạng ẩn danh:** bảng trường/hệ thống không trả họ tên cho học sinh khác; bảng lớp hiện tên thật vì các bạn đã quen nhau trong lớp.
- **Cơ chế tim theo lớp:** nếu học sinh thuộc nhiều lớp và **bất kỳ lớp nào** tắt tim thì tim tắt cho học sinh đó (hướng có lợi cho học sinh).
- **Thẻ nhân vật:** rơi quyết định ở máy chủ khi hoàn thành lần đầu, học sinh chỉ lật; thẻ nối với nhân vật của kho lịch sử nhưng tiểu sử chỉ hiện khi nhân vật đó đã **Công bố**.
- **Mô phỏng trận đánh (Sprint 6):** kịch bản là một JSON do máy chủ kiểm tra; mỗi trận đánh trong kho lịch sử có tối đa một kịch bản. Điểm thưởng toàn thắng (150) và ngưỡng thắng (60%) nằm trong từng kịch bản. Nút trận đánh có kịch bản đã phát hành thì phải chơi mô phỏng (hoặc làm bộ câu hỏi nếu nút có) mới hoàn thành, không còn "đọc là xong".
- **Lớp học (Sprint 7):** thao tác lớp của giáo viên đi qua dịch vụ lớp của quản trị trường sau khi kiểm tra giáo viên có phụ trách lớp (lớp của trường khác hoặc của giáo viên khác trả 404). Giáo viên chỉ lưu trữ/xóa lớp **do mình tạo**.
- **Bản đồ rẽ nhánh:** không có đường nối nào thì nút mở tuần tự như cũ; có đường nối thì nút mở khi **mọi** nút nối vào đã xong (nút không có đường vào là điểm xuất phát). Điều kiện điểm/sao đặt ở nút đích nhưng kiểm tra trên các nút nối vào. Ngày giờ mở nhập theo giờ Việt Nam.
- **Điểm bài tập:** điểm tự động là tỷ lệ đúng của lượt tốt nhất; nếu giáo viên chấm thì điểm của giáo viên là điểm cuối. Thưởng đúng hạn dùng khóa duy nhất theo bài tập nên không cộng trùng khi làm lại.
- **Thưởng/phạt của giáo viên:** ghi vào sổ điểm/vàng với lý do riêng (`teacher`), trừ không xuống dưới 0 và không hạ cấp; không tính vào mục tiêu hộp quà của lớp để giáo viên không "tự mở" hộp quà. HP tối đa của lớp là mức thấp nhất giữa mặc định và giá trị giáo viên đặt.
- **Kỹ năng và điểm hành động:** điểm hành động tính theo cấp và hồi đầy khi sang ngày mới (giờ Việt Nam); lên cấp giữa ngày chưa nâng điểm đang có đến hôm sau. Xung phong và Hộ giáp là hiệu ứng chờ (mỗi loại tối đa một cái), dùng đúng một lần.
- **Thông báo:** dùng bảng thông báo chung, học sinh và giáo viên thăm dò 60 giây một lần (chưa đẩy thời gian thực, chưa gửi email).
- **Thi đấu trực tiếp (Sprint 8):** phòng thi gắn với một lớp và chỉ học sinh của lớp đó vào được (giữ riêng tư và có đội để tính điểm đội); học sinh có thể vào muộn khi trận đã chạy (điểm các câu trước là 0). Chốt sớm một câu chỉ chờ những người **đang trực tuyến** (học sinh chỉ dùng đường HTTP dự phòng không được chờ); không ai trực tuyến thì đợi hết giờ. Máy chủ chỉ một tiến trình giữ đồng hồ: nếu sau này chạy nhiều máy chủ cần dùng bộ điều hợp Redis cho Socket.IO và khóa đồng hồ chốt câu.
- **Cột lớp học sinh `class_name` và giáo viên `teacher_id` cũ:** để nguyên (không xóa dữ liệu); mã mới chỉ đọc bảng thành viên / giáo viên–lớp.

## Triển khai và dữ liệu hiện có

- GitHub Actions ngày 01/11/2026: workflow `CI` tự chạy khi push hoặc mở pull request vào `main`, kiểm tra backend/migration trên PostgreSQL tạm, frontend typecheck/test/build và hồi quy bộ đồng bộ. Kết quả gắn với commit để hiện Check status; không dùng credential Supabase. Xem `GITHUB_ACTIONS.md`.
- Tự đồng bộ local ngày 01/11/2026: theo yêu cầu người dùng, thêm worker Windows chờ code ổn định, kiểm tra trên worktree riêng rồi commit/gộp/push nguyên tử lên `main`; Render/Supabase/Vercel tự cập nhật. Chỉ xác nhận khi Render và Vercel chạy đúng SHA và Supabase đạt schema cần thiết. Nền tảng và điều kiện hoạt động: `TU_DONG_DONG_BO.md`. Không thêm hoặc sửa migration SQL cho cơ chế này.
- Sửa triển khai Render ngày 01/11/2026: các bản Sprint 8 và Sprint 5 ver0.2 dừng ở `npm ci` vì lockfile thiếu peer tùy chọn `webpack@5.112.2`. Tạo lại lockfile bằng npm 10.9.4 cùng dòng npm của Render; giữ nguyên lệnh build/start và các migration 001–027. Đã kiểm tra cài sạch, build, kiểm tra migration và nâng PostgreSQL thử nghiệm từ schema 24 lên 27, giữ tài khoản, tiến độ và sổ điểm cũ. Xem quy trình khóa dependency trong `database/migrations/README.md`.
- Sprint 11–12 (nhánh `fuctionlist`, migration 032–034): mong đợi `schema_version` 34 ở `/api/database/health` sau khi Render khởi động bản mới; các đường `/api/platform/*` trả 401 khi chưa đăng nhập. Biến môi trường tùy chọn: `RATE_IP_PER_MIN`, `RATE_USER_PER_MIN`, `RATE_AI_PER_MIN` (giới hạn tần suất mặc định), `TWO_FACTOR_BYPASS=true` (chỉ khi khẩn cấp để tạm bỏ bước hai lớp); `AUTH_SECRET_KEY` phải đặt cố định thì mới bật được ứng dụng xác thực.
- Sprint 10 (migration 031): mong đợi `schema_version` 31 ở `/api/database/health` sau khi Render khởi động bản mới; các đường `/api/analytics/*` trả 401 khi chưa đăng nhập. Không có biến môi trường mới: quản trị tổng nhập giá token ở mục AI Tutor → Mô hình nếu muốn xem chi phí ước tính.
- Sprint 9 (nhánh `feat/hao-khi-sprint-9`, migration 030): `schema_version` 30; Render chưa có khóa AI nên chạy chế độ trích tư liệu.
- Sprint 6 ver0.2 (nhánh `feat/hao-khi-v02-sprint-6`, migration 028–029): mong đợi `schema_version` 29 ở `/api/database/health` sau khi Render khởi động bản mới. Các màn, bản đồ, hội thoại, chỉ huy khởi tạo đều là **Nháp**: quản trị tổng cần phát hành (hội thoại phải gắn tư liệu nguồn trước) thì học sinh mới thấy bản đồ hành quân và màn chơi; bộ thẻ tướng (13 thẻ tướng, 4 thẻ chiến thuật) có sẵn.
- Sprint 5 ver0.2 (nhánh `feat/hao-khi-v02-sprint-5`, migration 026–027): mong đợi `schema_version` 27 ở `/api/database/health` sau khi Render khởi động bản mới (bản này kéo theo cả migration 025 của Sprint 8 nếu Render chưa chạy).
- Sprint 8 (nhánh `feat/hao-khi-sprint-8`, migration 025, thêm Socket.IO, pdfkit, qrcode); mong đợi `schema_version` 25 ở `/api/database/health` sau khi Render khởi động bản mới. Render hỗ trợ WebSocket; nếu một mạng chặn WebSocket thì Socket.IO tự dùng polling và giao diện dùng thêm đường HTTP dự phòng.
- Sprint 6 (nhánh `feat/hao-khi-sprint-6`, migration 022–023) gộp vào `main` ngày 01/11/2026 (Render chạy `schema_version` 23). Sprint 7 (nhánh `feat/hao-khi-sprint-7`, migration 024) gộp vào `main` cùng ngày (3d1d650); Render và Supabase chạy `schema_version` 24 (xác nhận ở `/api/database/health`), các đường dẫn `/api/classroom/*` trả 401 khi chưa đăng nhập, bản web trên Vercel có mã Sprint 7.
- Cập nhật trang công khai ngày 31/10/2026: toàn bộ ghi công bản đồ/ảnh được chuyển khỏi Điều khoản sử dụng sang `/thong-tin-hinh-anh`, mở từ footer chung. Trang riêng dùng `InfoShell`, nền và Manrope/Newsreader như Điều khoản sử dụng; giữ đủ tác giả, nguồn và giấy phép. Không thay đổi database.
- Sprint 1–2 đã gộp vào `main` ngày 31/10/2026 (nhánh `feat/hao-khi-sprint-1-2`); khi đó Render và Supabase đã chạy `schema_version` 16. Sprint 3–4 (nhánh `feat/hao-khi-sprint-3-4`) được gộp vào `main` cùng ngày (Render và Supabase chạy `schema_version` 19). Sprint 5 (nhánh `feat/hao-khi-sprint-5`) thêm migration 020–021; backend áp dụng khi khởi động với `DATABASE_URL`; xác minh bằng `schema_version` ở `/api/database/health` (mong đợi 21 sau khi Render khởi động bản mới).
- Supabase vẫn giữ migration 001–013 đã áp dụng; 001–013 đã được khôi phục từ lịch sử Git nguyên văn (runner từ chối khi thiếu hoặc sửa file đã chạy).
- Bản cũ có các tài khoản/lớp thử; migration 014 giữ nguyên chúng (kiểm thử `014 giữ nguyên lớp...` trên dữ liệu giả): năm học được suy ra từ lớp/khối cũ (năm mới nhất = đang hoạt động, các năm trước = đã kết thúc), mỗi lớp cũ nhận mã tham gia ngẫu nhiên, giáo viên cũ được chép sang bảng giáo viên–lớp, khóa ngoại giáo viên không còn xóa lớp khi xóa tài khoản.
- Cần đặt trên Render: `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_EMAIL`, gửi thư (`SMTP_URL` hoặc `MAIL_RELAY_*`), tùy chọn `GOOGLE_CLIENT_ID`; Vercel: `EXPO_PUBLIC_API_URL`, tùy chọn `EXPO_PUBLIC_GOOGLE_CLIENT_ID`.

## Làm nốt các mục "Một phần" (02/11/2026, thay cho "Sprint 13–14" vì đặc tả chỉ có Sprint 1–12)

Cả hai tệp Excel (ver0.1: 348 chức năng, ver0.2: 408 chức năng) chỉ có Sprint 1–12; mọi mã chức năng đều đã có dòng trong tài liệu này. Đợt này đóng các mục còn ghi "Một phần" mà làm được trọn vẹn không cần hạ tầng mới:

| Mã | Trước | Nay |
|---|---|---|
| HK.HS.053–055 | Quyết sách chỉ ở chế độ riêng, không ảnh hưởng ván thẻ tướng | Bước "Quyết sách trước trận": kết quả đổi thành −15% … +15% công và thủ cho một trận (xem dòng HK.HS.053 ở trên) |
| HK.SYS.022 | Chưa có nhật ký phát lại | Nhật ký phát lại từng bước + màn "Xem lại trận" |
| HK.HS.033 | Hồ sơ trận chưa có đường vào mini-game | Ba nút chơi ngay ngay trong hồ sơ trận đánh |
| HK.HS.069 | Chưa lọc theo cuộc kháng chiến | Có ô lọc cuộc kháng chiến |
| HK.HS.026 | Chưa có ô lọc năm | Có "Từ năm / Đến năm" |
| HK.HS.116 | Chưa có tua nhanh | Có nút "Tua nhanh" (dừng ở câu có lựa chọn) |
| HK.AD.065 | Tên/logo chỉ lưu, giao diện không đổi | Thanh đầu trang đổi theo tên và logo hệ thống |
| HK.HS.023 | Ghi "Một phần" | Ghi "Xong" (nhiệm vụ ngày/tuần đã có từ Sprint 5) |

Không thêm migration cho đợt này (nhật ký phát lại nằm trong cột `state` JSONB sẵn có của `hk_war_battles`; quyết sách dùng bảng `hk_game_runs` sẵn có). Vẫn còn "Một phần" và cần hạ tầng hoặc quyết định riêng: HK.AD.038 / HK.AD.085 tải tệp và sprite lên (cần kho tệp), HK.AD.026 nối đủ 30 nhóm quyền còn lại vào máy chủ, HK.HS.054 / HK.AD.037 kéo thả trên cảm ứng (HK.GV.022 đã thử bằng cảm ứng giả lập, chưa thử trên thiết bị thật), HK.SYS.005 (bảng xếp hạng dùng Redis khi chạy nhiều máy chủ), HK.HS.091 bộ lọc ngữ nghĩa cho nhập vai, HK.HS.116 / HK.HS.132 chân dung và hoạt ảnh chiêu thức (cần tranh vẽ), HK.SYS.013 (cố ý chỉ chọn câu, không sinh câu mới).

## Hoàn thiện giải đấu và các ghi chú Sprint 5 (04/11/2026)

Làm nốt các "điểm cần biết" còn lại sau khi đối chiếu Sprint 5 với bảng chức năng:

| Mã | Trước | Nay |
|---|---|---|
| HK.AD.054 | Số hạng cố định 4, lịch chốt cố định thứ Hai | Quản trị tổng đặt 2–8 hạng với tên tùy ý và thứ chốt bảng (thứ Hai … Chủ nhật) ở Trò chơi hóa → Cấu hình mặc định → Giải đấu tuần |
| HK.AD.052 | Ghi "Một phần" (kỹ năng chỉ hiển thị) | Ghi "Xong": kỹ năng đã dùng được từ Sprint 7, quản trị sửa được cả chi phí |
| HK.SYS.005 | Ghi "Một phần" vì chưa dùng Redis | Ghi "Xong (khác công nghệ)", nêu rõ giới hạn khi chạy nhiều máy chủ |
| HK.HS.078 | Ghi "Một phần" | Ghi "Xong (web)", nêu lý do không có liên kết công khai |
| HK.HS.125 | Mô tả thanh menu cũ | Mô tả đúng bố cục hiện tại và thêm bài kiểm thử cấu trúc |

## Hoàn thiện HK.HS.124 — "Ra trận" tới điểm trên bản đồ hành quân (05/11/2026)

Khi đối chiếu Sprint 6 với bảng chức năng, đặc tả HK.HS.124 yêu cầu nút "Ra trận" mở đúng điểm trận đó trên bản đồ hành quân, trong khi bản làm trước chỉ mở màn giới thiệu của màn chơi. Nay `GET /api/play/nodes/:id` trả thêm `march: { campaign_id, point_id }` (điểm trận đánh của bản đồ đã phát hành gắn với màn chơi đó, hoặc `null`); ứng dụng học sinh chuyển sang tab Chiến dịch ở chế độ "Hành quân", mở bản đồ của cuộc kháng chiến và dừng ở điểm đó. Không thêm migration; có bài kiểm thử backend (`war.spec.ts`) và bài kiểm thử cấu trúc giao diện (`frontend/tests/march-focus.test.cjs`).

Quyết định khi cho chỉnh số hạng và ngày chốt:
- **Dữ liệu cũ không đổi.** Migration `037_league_tiers.sql` chỉ nới ràng buộc cột hạng từ 0–3 lên 0–9; mọi giá trị có sẵn vẫn hợp lệ. Tên hạng nằm trong cấu hình trò chơi hóa (`hk_settings`, khóa `game`); cấu hình lưu từ trước chưa có hai khóa mới thì dùng mặc định (4 hạng, chốt thứ Hai), nên hành vi hiện tại giữ nguyên cho tới khi quản trị đổi.
- **Đổi ngày chốt có hiệu lực từ tuần giải đấu kế tiếp.** Khóa tuần là ngày bắt đầu tuần và đã lưu trong `hk_league_members`; cắt ngang tuần đang chạy sẽ làm lệch điểm. Lịch được lưu ở `hk_settings` khóa `league_schedule` (thứ hiện tại, ngày bắt đầu áp dụng, lịch chờ). Tuần đầu của lịch mới kéo dài từ ngày hẹn tới thứ chốt kế tiếp nên có thể ngắn hơn 7 ngày; các tuần sau đủ 7 ngày. Đổi lại như cũ trước khi có hiệu lực thì hủy lịch chờ.
- **Giảm số hạng** (ví dụ từ 6 xuống 3): người đang lưu hạng cao hơn được tính ở hạng cao nhất còn lại, không lỗi và không thăng quá hạng cuối; khi chốt tuần, hạng lưu được kéo về giới hạn mới.
- **Bảng xếp hạng tuần, nhiệm vụ tuần và các bảng "theo tuần" khác vẫn tính theo tuần bắt đầu thứ Hai**; chỉ giải đấu tuần dùng thứ chốt cấu hình.
- Kiểm thử: `league_schedule.spec.ts` (hàm lịch thuần: mặc định trùng khóa tuần cũ, tuần chuyển tiếp, đổi lịch lần hai), `league_config.spec.ts` (HTTP thật: cấu hình cũ, kiểm tra đầu vào, 6 hạng, giảm hạng, đổi ngày chốt qua nhiều tuần), bài thêm ở `migrations.spec.ts`, và kiểm tra trên trình duyệt thật trang cấu hình (lưu 3 hạng tự nhập kèm thứ chốt từ giao diện, đặt lại mặc định rồi lưu, lưu chỉ một hạng bị máy chủ từ chối và giữ nguyên cấu hình).

## Đăng nhập chung và nút vào học (04/11/2026)

- Thanh điều hướng công khai có nút **Vào học ngay**, khối cuối trang chủ cũng mở `/portal` thay cho liên kết câu hỏi thường gặp.
- Học sinh, giáo viên và quản trị trường dùng cùng trang `/portal`, chọn vai trò bằng ba ô. Đăng nhập đúng tài khoản chuyển thẳng tới khu vực tương ứng; các URL khu vực cũ chuyển người chưa đăng nhập về trang chung và chọn sẵn vai trò. Quản trị tổng vẫn dùng `/admin` riêng.
- Trang chung dùng ảnh thành lũy do người dùng cung cấp (`dang-nhap-thanh-luy.webp`), nền toàn màn hình, khung giữa hai cột trên máy tính và một cột trên điện thoại, chữ Manrope/Newsreader.
- Giữ kiểm tra vai trò ở API, phiên riêng theo vai trò, xác thực hai lớp của quản trị trường, đổi mật khẩu bắt buộc, xác nhận hồ sơ học sinh, quên mật khẩu, đăng ký tự học và đăng nhập Google dành cho học sinh. Không thay đổi backend, schema hoặc migration cho đợt này.

## Cập nhật đăng nhập chung ngày 04/11/2026

- Thu gọn `/portal` thành khung tối đa 940 × 620 trên desktop, giới hạn chiều cao theo màn hình và giữ ảnh thành lũy phía sau. Màn hình nhỏ dùng phần đầu gọn và cuộn bên trong biểu mẫu khi cần, không cắt tiêu đề hay nút đăng nhập.
- Thêm Google cho giáo viên và quản trị trường bên cạnh học sinh. Email Google đã xác minh phải trùng tài khoản đã được cấp và đúng vai trò được chọn; không tự tạo tài khoản nhân sự, đổi vai trò hay mở dữ liệu trường khác. Quản trị tổng tiếp tục dùng `/admin` riêng.
- Google của quản trị trường đã bật xác thực hai lớp phải hoàn thành cùng bước OTP/TOTP trước khi được cấp phiên. Giữ kiểm tra tài khoản/trường bị khóa và các bước đổi mật khẩu, xác nhận hồ sơ hiện có. Không thay đổi schema hay thêm migration trong đợt này.
- Kiểm tra local: typecheck/build frontend và backend đạt; 20 bài frontend, 22 bài xác thực và 15 bài nền tảng/2FA đạt trên PostgreSQL tạm. Kiểm thử trình duyệt ẩn ở 5 kích thước từ 360 × 640 đến 1366 × 768: khung nằm trong màn hình, Google gửi đúng vai trò sau khi chuyển lựa chọn và mở bước hai lớp cho quản trị trường. Luồng Google trong kiểm thử dùng danh tính giả, chưa thay thế việc đăng nhập thử bằng tài khoản Google thật.

## Bỏ đăng ký tự học ngày 04/11/2026

- Theo yêu cầu mới, bỏ nút, cửa sổ và lời mời đăng ký tự học tại `/portal`. Học sinh dùng tài khoản nhà trường cấp, đăng nhập bằng mật khẩu hoặc Google đã gắn với hồ sơ.
- Gỡ hai endpoint công khai `/api/auth/register/request` và `/api/auth/register/verify`; gọi đường cũ trả 404, không gửi OTP hoặc tạo tài khoản. Giữ nguyên tài khoản và dữ liệu đã có, không thay đổi schema/migration.
- Kiểm tra local: typecheck/build frontend và backend, 20 bài frontend và 22 bài xác thực trên PostgreSQL tạm đều đạt; có kiểm tra gọi trực tiếp hai API cũ không gửi thư hay tạo thêm tài khoản.
- Tiếp tục xác minh trên Render: API xác thực từ chối thông tin sai, quên mật khẩu không lộ tài khoản, Google đã có Client ID. Gửi thư thật và đăng nhập Google thật cần xác nhận bằng kết quả từ nhà cung cấp/hộp thư và phiên người dùng; không dùng kiểm thử giả lập làm bằng chứng đã gửi/đăng nhập thật.

## Bố cục đăng nhập admin theo ảnh mẫu ngày 05/11/2026 (đính chính)

- Người dùng xác nhận ảnh 1 là `/portal` cần giữ nguyên; chỉ sửa trang đăng nhập admin ở ảnh 2. Khôi phục nguyên văn `school-login.tsx` về bản trước lần hiểu nhầm (khung nổi hai cột, ảnh thành lũy, ba vai trò và Google); không sửa luồng xác thực của portal.
- Trang `/admin` là khung nhỏ nổi ở giữa, tối đa 940 × 620 trên máy tính; theo mẫu người dùng bổ sung, **bên trong khung** chia đôi bằng cạnh chéo: ảnh động và logo trắng bên trái, form giấy hoa văn bên phải. Giữ Manrope/Newsreader và nhãn Quản lý tổng; chuyển thông tin quyền về dưới form. Màn nhỏ dùng dải ảnh trên form và cuộn bên trong khi cần.
- Giữ nguyên đăng nhập bằng tài khoản được cấp, xác thực hai lớp và quên/đặt lại mật khẩu của admin; không thêm Google, vai trò học sinh hoặc liên kết công khai vào cổng quản trị. Không thay đổi API, quyền hay database.
- Kiểm tra: portal trùng nguyên văn bản trước lần sửa nhầm; typecheck, 39 bài frontend và build đạt. Trình duyệt ẩn xác minh bố cục admin ở 6 kích thước (360 × 640 đến 1920 × 1080), ảnh động/cạnh chéo nằm bên trong khung nhỏ, cùng bước 2FA/quên mật khẩu giả lập; portal khôi phục được kiểm tra lại ở 5 kích thước và giữ Google cho đúng ba vai trò.

## Nền lịch sử cho đăng nhập admin ngày 05/11/2026

- Thay nền xanh đơn sắc phía ngoài khung `/admin` bằng component `HeritageBackdrop`: giấy dó tông kem/vàng cổ, hoa văn chìm, hai nét khắc trống đồng cách điệu ở góc, ánh đỏ son và viền vàng đồng mảnh. Hoa văn là thiết kế trang trí của giao diện, không phải ảnh hiện vật lịch sử.
- Tái sử dụng `FlowingWaves` cho dải sáng và hạt nhỏ trôi chậm ở chân nền; không thêm thư viện. Hiệu ứng dừng khi tab bị ẩn, dùng bản tĩnh trên màn nhỏ hoặc khi bật Giảm chuyển động; lớp trang trí không nhận chuột/phím.
- Giữ khung nhỏ chia chéo với ảnh động/logo bên trái, form bên phải; chỉ đổi bóng đổ ngoài sang nâu ấm. Không đổi `/portal`, thông tin đăng nhập, API, database hoặc migration.
- Kiểm tra: typecheck, 39 bài frontend và build đạt; kiểm tra trình duyệt riêng cho nền, chuyển động và chế độ Giảm chuyển động, cùng kiểm tra bố cục/2FA/quên mật khẩu hiện có.

## Bố cục form quản lý tổng theo ảnh mẫu ngày 06/11/2026

- Theo xác nhận của người dùng, chỉ chỉnh bố cục form `/admin` giống form portal: lời hướng dẫn dưới tiêu đề, nhãn trên hai ô nhập bo góc, liên kết Quên mật khẩu bên trái nút đăng nhập giãn rộng có mũi tên. Giữ đăng nhập quản lý tổng độc lập, không thêm bộ chọn ba vai trò hoặc Google.
- Giữ nền giấy cổ/hoa văn của form, nền lịch sử bên ngoài và khung nhỏ chia chéo; không đổi `/portal`, API, quyền hoặc database. Luồng hai lớp, quên mật khẩu và đặt lại mật khẩu tiếp tục dùng logic hiện có.
- Kiểm tra: typecheck, 39 bài frontend và build đạt; trình duyệt kiểm tra 6 kích thước (360 × 640 đến 1920 × 1080), nhãn trên ô, bo góc, vị trí liên kết/nút, nền hoa văn, luồng hai lớp/quên mật khẩu giả lập và portal không đổi.

## Google cho quản lý tổng ngày 06/11/2026

- Theo yêu cầu mới, thêm nút Google vào form `/admin` dùng chung component với `/portal`. Form quản lý tổng vẫn độc lập, giữ nền giấy cổ/hoa văn và bố cục nhỏ chia chéo; không thêm bộ chọn vai trò nhà trường.
- API chấp nhận `portal=root_admin`, chỉ cấp phiên khi email Google trùng đúng một tài khoản quản lý tổng đã được cấp. Không tạo người dùng hay nâng vai trò. Quản lý tổng chỉ dùng danh tính email do Google quản lý (Gmail hoặc Workspace), tránh dựa vào email bên thứ ba đã từng xác minh từ trước; email khác tiếp tục đăng nhập bằng mật khẩu.
- Dùng `google-auth-library` với audience từ `GOOGLE_CLIENT_ID` để kiểm tra chữ ký, issuer và hạn dùng; chỉ chấp nhận email đã xác minh. Khóa công khai của Google được thư viện lưu đệm; không dùng endpoint tokeninfo để xác thực production. Theo [hướng dẫn Google](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- Giữ kiểm tra khóa/xóa tài khoản, đúng cổng, xác thực hai lớp và thu hồi phiên. Tài khoản bật OTP/TOTP chỉ nhận thử thách, chưa có access token trước khi xác thực mã. Không có schema/migration mới; tiếp tục dùng Client ID hiện có trên Render và Vercel, không cần Client Secret.
- Kiểm thử danh tính Google dùng token RSA ký bằng khóa thử trong bộ nhớ và dữ liệu PostgreSQL tạm; không dùng dữ liệu production, không gửi thư thật. Đăng nhập bằng tài khoản Google thật vẫn cần người dùng chọn tài khoản trên website.
- Kiểm tra local đạt: typecheck/build frontend và backend; 41 bài frontend, 25 bài xác thực và 15 bài nền tảng/2FA trên PostgreSQL tạm. Trình duyệt ẩn kiểm tra 6 kích thước, nút Google gửi đúng `root_admin`, mở bước 2FA trước khi có phiên, cùng đăng nhập mật khẩu/quên mật khẩu; Google trong lượt trình duyệt này dùng SDK/danh tính giả.

## Đồng nhất bố cục và phông admin/portal ngày 06/11/2026

- Theo yêu cầu mới, dùng chung `LoginLayout`, `LoginHeading`, `LoginInput`, `LoginActions` và nút hiện/ẩn mật khẩu cho `/admin` và `/portal`. Cả hai có nền giấy cổ/trống đồng, ảnh động/logo bên trái, form hoa văn bên phải với cạnh chéo; portal thêm bộ chọn ba vai trò và liên kết về trang chủ.
- Cân lại khung tối đa 1000 × 680 trên máy tính, mở rộng cột form và giới hạn nội dung 460px ở giữa. Dùng cùng cỡ chữ, khoảng cách, viền ấm và nút đăng nhập toàn chiều ngang; khi màn thấp thì liên kết/nút nằm chung hàng để vừa màn hình. Màn hẹp dùng dải ảnh đầu khung, cuộn trong form khi cần.
- Manrope cho tiêu đề chính, mô tả, nhãn, ô nhập, nút và footer; Newsreader nghiêng cho chữ nhấn trong tiêu đề của cả hai trang. Bỏ một chỗ ghi đè font mặc định ở chi tiết kho lịch sử admin để nội dung tiếp tục dùng Manrope.
- Giữ nguyên xử lý vai trò, mật khẩu, Google, hai lớp, quên mật khẩu và điều hướng vào khu vực tương ứng; không đổi API hoặc database/migration.
- Kiểm tra: typecheck, 41 bài frontend và build đạt; trình duyệt so sánh cả hai trang ở 6 kích thước từ 360 × 640 đến 1920 × 1080. Khung/cột/ô nhập/nút cùng kích thước, Manrope và Newsreader xác nhận bằng computed style, form ban đầu vừa màn hình. Thử ba vai trò, hiện/ẩn mật khẩu, Google/mật khẩu gửi đúng vai trò, bước hai lớp và quên mật khẩu bằng API/SDK giả lập.

## Chưa làm (ngoài Sprint 1–7) và đề xuất

- Đặc tả ver0.2 (408 chức năng) đã có mã cho mọi mục. Còn "Một phần" / giới hạn: sa bàn chỉ là sơ đồ minh họa chưa kiểm chứng, một số mục ở Sprint 11–12; nội dung khởi tạo (kho lịch sử, câu hỏi, trận đánh, sa bàn) vẫn là bản nháp chờ giáo viên Lịch sử kiểm chứng.
- Giới hạn đã biết của Sprint 11–12: ma trận phân quyền mới nối 8 nhóm vào máy chủ; hai lớp là tùy chọn của từng tài khoản quản trị; sao lưu nằm cùng cơ sở dữ liệu (cần tải về cất nơi khác) và chưa thử phục hồi trên Supabase thật; giới hạn tần suất và nhắc học tính trong bộ nhớ / một máy chủ; thư (nhắc học, nhận xét, mã OTP) chưa thử với máy chủ thư thật; ảnh chụp màn hình chọn bằng bộ chọn tệp (chưa thử trên điện thoại thật); nội dung hướng dẫn khởi tạo là chữ, chưa có ảnh / video; khảo sát và dữ liệu nghiên cứu cần sự đồng ý của nhà trường và phụ huynh trước khi dùng.
- Giới hạn đã biết của Sprint 10: "gợi ý của AI" làm bằng quy tắc điểm số (chưa dùng mô hình để viết lời nhận xét); lộ trình ôn tập lấy hạn của bài tập lớp vì chưa có chức năng đặt lịch kiểm tra riêng; luyện tập cá nhân hóa chỉ **chọn** câu từ ngân hàng, không sinh câu mới; xuất Excel / PDF theo lớp và theo khối / lớp / giáo viên, chưa xuất riêng từng bài tập; thư nhận xét chưa thử với máy chủ thư thật; chi phí AI chỉ là ước tính theo giá nhập tay; biểu đồ vẽ bằng thành phần thuần nên chưa có tooltip khi rê chuột (số liệu hiển thị sẵn bằng chữ); chưa kiểm thử với lớp có hàng trăm học sinh (truy vấn thống kê tính theo tập học sinh của lớp, đã chạy tốt với dữ liệu thử nhỏ).
- Giới hạn đã biết của Sprint 8: chưa kiểm tra với cả lớp thật (đã kiểm tra tải đồng thời nhỏ: ba người trả lời cùng lúc); Socket.IO chạy trên một máy chủ (chưa có Redis adapter); chưa có chế độ tự học theo nhịp riêng (Kahoot "assignment"), chưa có nhạc/âm thanh; câu kéo thả bản đồ trên điện thoại cần Leaflet nên chỉ có trên bản web; báo cáo PDF không có biểu đồ (có bảng và tỉ lệ đúng).
- Giới hạn đã biết của Sprint 7: kéo thả nút mới thử trên trình duyệt web (chưa thử trên điện thoại thật; có cách nhập số và chọn nút thay thế); bài tập chỉ có ba loại (bộ đề, mini-game, bài học), chưa có bài nộp tệp hay tự luận; thông báo thăm dò chứ chưa đẩy thời gian thực; chưa xuất bảng điểm bài tập ra Excel; huy hiệu riêng của trường do quản trị viên trường tạo, giáo viên chỉ trao; hành trình đang có học sinh học không đổi được đường nối (nhân bản để chỉnh).
- Giới hạn đã biết của Sprint 5: bảng xếp hạng lưu đệm trong bộ nhớ một máy chủ (nhiều máy chủ sẽ mỗi máy một đệm, cần Redis nếu mở rộng); lượt làm bài đang dở vẫn tiếp tục khi tim về 0 (chỉ chặn bài mới); ảnh thành tích chỉ tạo được trên web; nhân vật là biểu tượng ghép chứ chưa có ảnh vẽ; nội dung khởi tạo (tên cấp, huy hiệu, thẻ, nhiệm vụ) là bản nháp thiết kế chờ giáo viên duyệt.
- Bản cũ có game 2D, thi đấu trực tiếp, chatbot AI, BKT, thống kê: đã gỡ khỏi mã; xây lại theo sprint sau từ đặc tả mới.
- Giới hạn đã biết của Sprint 3–4: câu hỏi kéo thả bản đồ và bản đồ tương tác chỉ có trên bản web; đổi thứ tự (nút hành trình, mục sắp xếp, khối bài học) bằng nút mũi tên chứ chưa kéo thả; video trong bài học mở bằng liên kết; thông báo cho giáo viên khi nội dung được duyệt/từ chối chưa có (thông báo trong ứng dụng thuộc Sprint 11) – người gửi xem ở mục "Nội dung đã gửi".
- Cần quyết định của bạn: (1) **giáo viên Lịch sử kiểm chứng nội dung khởi tạo** (kho lịch sử, 27 câu hỏi, 3 bài học) trước khi công bố cho học sinh; (2) kéo thả dòng thời gian/nút hành trình và tải tệp lên (cần kho lưu trữ) có làm ngay không. Đăng ký tự học (HK.HS.003) đã được yêu cầu bỏ ngày 04/11/2026.
- Đề xuất cho đặc tả: HK.GV.019 (Sprint 3) và HK.GV.026 (Sprint 7) trùng việc gán hành trình cho lớp (đã làm phần gán ở Sprint 3, Sprint 7 thêm lịch); HK.AD.050 cấp độ và HK.AD.066 quy tắc điểm đã có giá trị mặc định (xem Sprint 5) nhưng nên chốt lại cùng giáo viên; HK.SYS.005 ghi Redis nhưng chưa cần ở quy mô hiện tại.

## Hoàn thiện HK.GV.016 và thử cảm ứng HK.GV.022 (05/11/2026)

Khi đối chiếu Sprint 7 với bảng chức năng, đặc tả HK.GV.016 yêu cầu chia đội "kéo thả thủ công, đặt tên và biểu tượng đội". Máy chủ đã nhận biểu tượng đội nhưng giao diện chia thủ công chỉ có tên và ô chọn đội, nên biểu tượng bị gán theo thứ tự mỗi lần lưu. Nay trình chia đội cho chọn biểu tượng, kéo thả học sinh (web) và hiện biểu tượng ở thẻ đội; không đổi máy chủ, không thêm migration. Kiểm tra trên trình duyệt: kéo 5 học sinh vào 2 đội, chọn Cúp và Ngọc, lưu; mở lại thì biểu tượng giữ nguyên; kéo một học sinh ra "Chưa có đội" rồi lưu thì đội còn đúng thành viên. Kiểm thử cấu trúc giao diện ở `frontend/tests/class-teams.test.cjs` (có đối chiếu danh sách biểu tượng với máy chủ). Cũng trong đợt này, kéo nút bản đồ rẽ nhánh (HK.GV.022) được thử bằng sự kiện cảm ứng giả lập của Chrome: nút di chuyển và vị trí được lưu đúng.

## Hoàn thiện Sprint 8: câu "Bình chọn", video và nhạc tải lên (05/11/2026)

Ba mục còn dở ở Sprint 8 nay đã làm; thêm migration `038_poll_and_media.sql` (chỉ nới ràng buộc CHECK, không tạo bảng, không đổi dữ liệu).

| Mã | Trước | Nay |
|---|---|---|
| HK.GV.088 | Chưa có loại "Bình chọn" | Loại câu `poll` trong ngân hàng câu hỏi và trình soạn Quiz |
| HK.GV.092 | Chỉ nhúng video YouTube / Vimeo hoặc liên kết | Tải video MP4 / WebM lên; máy chủ trả lời `Range` (HTTP 206) nên phát và tua được cả trên Safari |
| HK.GV.093 | Chỉ nhạc ngũ cung trình duyệt tự tạo | Thêm tệp nhạc MP3 / OGG do giáo viên tải lên làm nhạc chờ |

Quyết định cho câu bình chọn:
- **Không điểm, không đúng/sai.** Câu bình chọn có 2–4 lựa chọn, 0 điểm trong phòng thi, không làm đổi bảng xếp hạng, không tính vào số câu đúng hay độ chính xác của học sinh, không thể là "câu khó nhất". Vẫn tính là đã tham gia trả lời (tỉ lệ tham gia, số câu đã trả lời). Kết quả hiện số lượt chọn từng lựa chọn cho cả lớp, ở màn chiếu, màn học sinh, phần xem lại sau trận, báo cáo, tệp Excel (cột "Kết quả bình chọn") và PDF.
- **Chỉ phòng thi trực tiếp dùng câu bình chọn.** Làm bài, bài tập, nút của hành trình, thử thách trên bản đồ hành quân, câu hỏi tuyệt kỹ, luyện tập cá nhân hóa và câu kiểm tra nhanh của bài học đều bỏ qua loại này. Bộ đề chỉ có câu bình chọn không giao thành bài tập được (thông báo rõ), và không mở được phòng "Đánh trùm".
- **Đánh trùm:** câu bình chọn không gây sát thương và không làm cả lớp mất máu dù chưa ai chọn; máu trùm chỉ tính theo các câu có đáp án đúng.
- Máy chủ chỉ nhận một lựa chọn có thật của câu (lựa chọn lạ hoặc dạng đáp án khác bị từ chối), mỗi người một lần.

Quy tắc kho tệp tải lên (ảnh, video, nhạc cùng nằm trong bảng `hk_media` của cơ sở dữ liệu, như ảnh từ trước):
- Loại tệp xác định bằng nội dung thật: PNG, JPEG, WEBP, GIF; MP4, WebM; MP3, OGG. Tệp giả đổi đuôi hoặc khai sai loại bị từ chối.
- Giới hạn mỗi tệp: ảnh 1,5 MB, nhạc 4 MB, video 8 MB. Mỗi giáo viên: 60 ảnh (30 MB), 5 video (32 MB), 5 tệp nhạc (16 MB). Cả hệ thống tối đa 200 MB để không làm đầy cơ sở dữ liệu; đầy thì báo "Kho tải lên của hệ thống đã đầy".
- Giáo viên xóa được tệp của mình khi không còn dùng ở câu hỏi, ảnh bìa, nhạc chờ hay bản nháp nào (có nút xóa ở danh sách video); đang dùng thì từ chối và nói rõ.
- **Giới hạn thật cần biết:** tệp nằm trong cơ sở dữ liệu nên chỉ có trong sao lưu của Supabase và chiếm dung lượng gói Supabase; video lớn hơn 8 MB hoặc nhiều hơn mức trên cần kho tệp riêng (Supabase Storage hoặc dịch vụ tương đương) mà dự án chưa có.
- Hệ thống không kèm bản nhạc nào: không có tệp nhạc được cấp phép sử dụng, nên giáo viên tự tải bản nhạc mình có quyền dùng.
- Đã kiểm tra trên trình duyệt thật: tải video và nhạc lên bằng giao diện (chọn tệp, gửi, máy chủ lưu, thẻ `<video>` và `<audio>` hiện với đường dẫn tới máy chủ, `Range` trả 206); học sinh trả lời câu bình chọn trên điện thoại, màn học sinh, màn giáo viên và báo cáo hiện đúng. Tệp dùng khi kiểm tra là tệp giả có chữ ký đúng (không phát được); chưa kiểm tra phát một video thật qua mạng chậm hoặc trên Safari.

Hai lỗi tìm thấy khi kiểm tra và đã sửa:
- **Trình soạn Quiz sập khi mở bản nháp (lỗi có sẵn trên `main`).** Một hook (`aiModalOpen`, thêm cùng tính năng sinh câu hỏi bằng AI) được khai báo sau lệnh `return` sớm của thành phần, nên lần dựng đầu (chưa có bản nháp) ít hook hơn lần sau và React báo lỗi #310. Đã chuyển hook lên trước; thêm bài kiểm thử `poll-media.test.cjs` kiểm tra không còn hook nào sau `return` sớm (đã thử: bài này thất bại trên bản cũ).
- **Kiểm tra base64 của tệp tải lên có thể báo 500 ngẫu nhiên.** Biểu thức chính quy kiểm tra chuỗi base64 dài vài MB đôi khi tràn ngăn xếp (`Maximum call stack size exceeded`); với video 8 MB nguy cơ cao hơn. Thay bằng vòng lặp tuyến tính (`isBase64`), có bài kiểm thử với chuỗi ~40 triệu ký tự.

Kiểm thử: `studio.spec.ts` (loại tệp, hạn mức, `Range`, xóa, nhạc chờ), `live_v2.spec.ts` (câu bình chọn trong phòng thi, báo cáo, đánh trùm, bài tập), `migrations.spec.ts` (038), `frontend/tests/poll-media.test.cjs`.

## Hoàn thiện HK.GV.071 — xuất báo cáo riêng cho từng bài tập (05/11/2026)

Khi đối chiếu Sprint 10, đặc tả HK.GV.071 ghi "Excel / PDF theo lớp, bài tập, khoảng thời gian" nhưng bản làm trước chỉ xuất theo lớp (có bảng liệt kê chung các bài tập), chưa xuất riêng từng bài. Nay `GET /api/classroom/assignments/:id/export?format=xlsx|pdf` trả báo cáo của một bài tập (trang "Tổng quan": loại, nội dung, hạn nộp, số lần làm, thưởng, số đã nộp / muộn / đã chấm / chưa nộp, điểm cao nhất trung bình; trang "Học sinh": tình trạng, số lần làm, điểm cao nhất, nộp lúc, điểm và xếp loại của giáo viên, nhận xét). Giáo viên chỉ xuất được bài tập của lớp mình (không phụ trách thì 404, học sinh 403); ô văn bản do người dùng nhập được làm sạch để Excel không hiểu nhầm là công thức. Không thêm migration; có bài kiểm thử ở `assignments.spec.ts` và `frontend/tests/assignment-export.test.cjs`.

## Thêm trường từ danh mục và đường dẫn riêng của trường (06/11/2026)

Theo yêu cầu mới: ở trang quản trị tổng, mục **Trường học → Thêm trường**, khi bấm tên trường thì mã trường, khu vực tự cập nhật theo đúng trường đó, logo chính thức của trường tự hiện (không phải dán ảnh), và tạo xong thì có đường dẫn riêng của trường theo dạng `donga_<mã trường>_<tên trường>_<khu vực>` (ví dụ `donga_79765507_phumy_binhthanh`).

- **Danh mục trường** (`backend/src/admin/school-directory.json`, 11.130 trường THCS, 34 tỉnh/thành): lấy từ danh sách trường THCS cả nước kèm **mã Bộ GD&ĐT** (gist ngày 06/10/2020), dựng bằng `scripts/build-school-directory.py`. Tỉnh/thành đã đổi sang 34 đơn vị cấp tỉnh có hiệu lực từ 01/07/2025 (Bình Dương, Bà Rịa - Vũng Tàu nay thuộc TP. Hồ Chí Minh…). Khu vực giữ quận/huyện của dữ liệu gốc vì mã trường vẫn gắn với đơn vị đó (ví dụ THCS Phú Mỹ: `79765507`, Quận Bình Thạnh). Bỏ 243 trường có mã chứa chữ hoặc dài hơn 8 ký tự (trường tư thục, quốc tế) vì ô mã chỉ nhận chữ số; các trường này vẫn thêm được bằng cách tự nhập.
- **Sáp nhập 2026**: đã đối chiếu các bài của Dân trí (cập nhật 02/09/2026) và VnExpress về trường TP.HCM sáp nhập, đổi tên. Áp dụng **17 sự kiện gộp trường THCS** chắc chắn (cùng quận cũ, tên khớp): 18 trường đã gộp bị ẩn khỏi danh mục, trường giữ lại ghi chú "Sáp nhập 2026: gồm cả …" (ví dụ THCS Lam Sơn gộp vào THCS Trương Công Định, phường Gia Định). 3 trường hợp nhập cấp tiểu học + THCS đổi tên theo trường mới; 7 dòng **chưa xác định chắc** (tên trùng ở nhiều quận cũ hoặc trường không có trong dữ liệu 2020) được để nguyên, danh sách nằm trong đầu ra của script. **Danh mục chưa đủ**: Tuổi Trẻ ghi TP.HCM giảm 137/461 trường THCS, trong khi các bài báo chỉ liệt kê một phần. Cần danh sách chính thức của Sở GD&ĐT TP.HCM (và các tỉnh khác) để cập nhật tiếp; chạy lại script rồi kiểm tra là xong. Dữ liệu các tỉnh còn lại vẫn là năm 2020.
- **Không có migration**: danh mục là tệp tham chiếu của backend, không nằm trong PostgreSQL; cấu trúc bảng `app_schools` không đổi (đường dẫn được tính từ mã, tên và khu vực).
- **Mã trường**: giữ nguyên mã Bộ GD&ĐT 8 chữ số. Quy tắc cũ "lấy 4 chữ số cuối" bị bỏ vì **10.604/11.130 trường trong danh mục sẽ trùng mã**; nay `normCode` chỉ giữ chữ số, mã ngắn thêm số 0 phía trước cho đủ 4 chữ số, mã dài hơn 8 lấy 8 chữ số cuối. Trường đã tạo trước đó (mã 4 chữ số) không đổi.
- **API**: `GET /api/admin/school-directory?q=` (chỉ quản trị tổng; tìm không phân biệt dấu theo tên, mã, quận, tỉnh; kèm cờ `exists` và `slug` sẽ tạo). Thông tin trường (`list`, `detail`, `create`, sửa) có thêm `link {slug, path, url}`; `url` dùng `APP_URL`.
- **Đường dẫn riêng**: `GET /api/auth/school-link/:slug` (công khai, trả tên, khu vực, logo, trạng thái; không lộ người dùng hay liên hệ). Máy chủ chỉ dùng **mã trường** để tra cứu; phần tên và khu vực cũ hoặc gõ sai vẫn mở đúng trường và tự chuyển sang đường dẫn chuẩn. Đổi tên trường thì đường dẫn chuẩn đổi theo, đường dẫn cũ vẫn dùng được. Trang `/<slug>` (route `app/[school].tsx`) là cổng đăng nhập riêng có tên trường, khu vực, huy hiệu; địa chỉ một đoạn không đúng dạng vẫn là trang 404.
- **Đăng nhập theo đường dẫn**: `POST /api/auth/login` và `/api/auth/google` nhận thêm `school_code`; chỉ tài khoản thuộc đúng trường vào được (tài khoản trường khác và quản trị tổng bị 403, ghi vào nhật ký đăng nhập). Quản trị viên bật hai lớp: mã trường nằm trong thử thách 2FA (`sc`), nên bước hai không đổi sang trường khác. Đăng nhập thường (`/portal`, `/hoc-sinh`, `/giao-vien`) không đổi.
- **Logo chính thức** (`frontend/public/school-logos/<mã>.webp`, 162 logo, ~1,8 MB; `scripts/fetch-school-logos.py`): đọc cổng https://hcm.edu.vn của Sở GD&ĐT TP.HCM, lấy các website phường/xã, từ đó lấy website từng trường (`thcs<tên>.hcm.edu.vn`) và logo mà trang trường tự khai báo (thẻ `og:image` hoặc ảnh logo ở đầu trang). Ảnh được tải về, kiểm tra (là ảnh, đủ lớn, tỉ lệ gần vuông), cắt lề trắng, thu về tối đa 160 px, lưu WebP; nguồn từng logo (website, ảnh gốc, độ tin cậy) ghi ở `scripts/school-logos.json`. Ghép với danh mục theo tên riêng của trường; trường trùng tên ở nhiều quận cũ được phân biệt bằng hậu tố tên miền (`…q12`, `…govap`) hoặc quận cũ của các trường cùng phường, và bị từ chối nếu tên miền ghi rõ một quận khác (ví dụ website `thcslamsonbinhthanh` không được gán nhầm cho THCS Lam Sơn quận 6). **Đã loại**: logo mặc định chung của nền tảng Sở (huy hiệu ngành giáo dục xuất hiện ở 3 trường trở lên, ảnh "chưa có logo riêng") và 6 ảnh xem bằng mắt thấy không phải logo (ảnh chụp tập thể, ảnh "THÔNG BÁO", biểu tượng thời khóa biểu, đồ họa kỷ niệm). Đã xem toàn bộ 162 logo trên bảng ảnh tổng hợp. Logo riêng đặt ở mục Sửa (liên kết https) vẫn được ưu tiên.
- **Phạm vi và giới hạn của logo**: mới có **TP.HCM** (gồm Bình Dương và Bà Rịa - Vũng Tàu cũ, nay thuộc TP.HCM): 305 website trường THCS được đọc, 162 trường có logo riêng ghép được. Phần còn lại của TP.HCM chưa có: 80 trường khớp được tên nhưng không có logo riêng dùng được (đa số chỉ dùng logo mặc định của nền tảng, 6 ảnh bị loại thủ công, vài trang chỉ có ảnh biểu ngữ), 39 trường tên mới hoặc liên cấp chưa có trong danh mục, 21 trường tên trùng không phân biệt được hoặc tên miền ghi quận khác. **Các tỉnh/thành khác chưa có logo** vì mỗi Sở có hệ thống website riêng; trường chưa có logo chỉ hiện **khung trống trung tính** (không vẽ logo giả; huy hiệu tự vẽ trước đây đã bỏ vì không đúng logo của trường).
- Giao diện: ô tên trường gợi ý khi gõ (có dấu hoặc không dấu), bấm một trường thì tên, mã, tỉnh/thành, khu vực tự điền, logo chính thức và đường dẫn hiện ngay; trường đã có trong hệ thống không chọn lại được. Tạo xong, hộp thông tin hiện đường dẫn kèm nút Sao chép và Mở trang; đường dẫn cũng nằm ở chi tiết trường của quản trị tổng và ở trang Trường của quản trị trường.
- Kiểm thử: `backend/test/school_link.spec.ts` (13 bài: quy tắc đặt tên, danh mục, mã trường, gợi ý, tạo trường, trang công khai, đăng nhập theo trường, 2FA), `frontend/tests/school-link.test.cjs` (nhận dạng đường dẫn, logo: mỗi mã có đúng một tệp WebP hợp lệ và nguồn ghi lại), `frontend/tests/clipboard.test.cjs` (5 bài); thử trên Chrome thật với backend và PostgreSQL tạm (gõ → gợi ý → chọn → logo thật hiện → tạo → mở đường dẫn → tài khoản trường khác bị chặn → đúng trường vào được, máy tính và điện thoại, không lỗi console).

## Sửa nút Sao chép và thông báo toàn ứng dụng (06/11/2026)

- **Lỗi**: bấm Sao chép đường dẫn của trường (và Sao chép mật khẩu tạm) không thấy phản hồi gì. Nguyên nhân gốc: `ToastProvider` không còn được gắn ở `frontend/app/_layout.tsx` (bị bỏ khi dọn các trang công khai, commit `11bc9a4`), nên **mọi lệnh `toast()` trong ứng dụng im lặng**, kể cả "Đã sao chép", "Đã lưu"… Chữ vẫn vào clipboard nhưng người dùng không biết.
- **Sửa**: gắn lại `ToastProvider` bao quanh `Stack` ở bố cục gốc (thông báo hiện cả trên hộp thoại, vì mỗi bảng trượt tự vẽ thêm một bản). Hai nút Sao chép đổi nhãn ngay tại nút thành "Đã sao chép" (2,5 giây) và hiện dòng báo lỗi nếu trình duyệt chặn. Thêm `frontend/lib/clipboard.ts`: dùng Clipboard API, nếu bị chặn hoặc không có thì dùng ô nhập tạm với lệnh sao chép cũ, đặt cạnh phần tử đang chọn để hộp thoại không kéo tiêu điểm đi.
- Kiểm tra trên Chrome thật: bấm chuột thật vào nút → clipboard có đúng đường dẫn, thông báo "Đã sao chép đường dẫn của trường" hiện; khi ghi đè `navigator.clipboard.writeText` để từ chối, cách dự phòng vẫn chép được ngay trong hộp thoại.

## Khung cổng quản trị theo ngôn ngữ trang chủ, bỏ thanh phạm vi, thêm bản quyền (06/11/2026)

Theo yêu cầu: xóa thanh "Quản trị tổng · Toàn hệ thống – Bạn quản lý mọi trường…", chỉnh trang admin giống trang chủ và thêm dòng bản quyền như trang đăng nhập. Áp dụng cho khung chung `AdminWorkspace` của **quản trị tổng, quản trị trường và giáo viên**; chỉ đổi giao diện, không đổi API, quyền hay cơ sở dữ liệu.

- **Đã xóa** thanh vai trò/phạm vi dưới thanh đầu trang (ở cả ba vai trò). Với quản trị trường và giáo viên, tên trường chuyển lên đường dẫn trang ở thanh đầu ("THCS Phú Mỹ · Quản trị / Trường và năm học") để không mất thông tin.
- **Giống trang chủ**: nền giấy dó kem có hoa văn trống đồng (cùng nền với trang chủ và trang đăng nhập); thanh đầu dạng viên thuốc nổi bằng kính mờ viền xanh nhạt; nút Đăng xuất tối bo tròn như nút "Vào học ngay"; thanh bên đỏ bo góc nổi (điện thoại vẫn là ngăn kéo); tiêu đề trang có chữ cuối nghiêng đỏ như "Chín màn *chiến dịch*" (đổi ở `PageHeader` nên mọi trang quản trị đổi theo). Thẻ và bảng giữ nền trắng nên nổi trên nền giấy.
- **Bản quyền**: dòng "© 2026 · Bản quyền thuộc quản lý Đông A" ở chân khung, ngoài vùng cuộn, cùng chữ và kiểu với trang đăng nhập.
- Kiểm thử: `frontend/tests/admin-shell.test.cjs` (5 bài); chụp trên Chrome thật cho quản trị tổng (máy tính, điện thoại, có menu), quản trị trường và giáo viên, không lỗi console.

## Bảng quản trị chia trang bằng nút chuyển trang, không cuộn dài xuống (06/11/2026)

Theo yêu cầu: các danh sách ở trang admin dùng nút qua trang thay vì cuộn dài xuống.

- **Số dòng mỗi trang theo màn hình** (`frontend/lib/paging.ts`): màn máy tính cao 1030 px được 7 dòng, tối thiểu 5, tối đa 30; màn hẹp (danh sách thẻ) 5 thẻ. Bảng và nút chuyển trang vừa một màn hình nên trang không còn thanh cuộn (đã đo trên Chrome 1920 × 1030: không có vùng nào bị cuộn).
- **Nút chuyển trang** (`Pager` ở `kit.tsx`): "Hiển thị 1–7 / 14 kết quả", nút Trước, các số trang (luôn có trang đầu, cuối và trang kề, chỗ cách quãng là …), nút Sau; trang đang xem là nút tối bo tròn như nút Đăng xuất. Chỉ hiện khi có nhiều hơn một trang.
- **Mọi bảng đều chia trang**: `DataTable` tự chia trang khi nhiều dòng hơn một trang (cả bảng lẫn danh sách thẻ). Các danh sách vốn đã chia trang ở máy chủ (trường, người dùng, giáo viên/học sinh, ngân hàng câu hỏi, bộ đề, nhật ký thao tác/đăng nhập/lỗi, yêu cầu hỗ trợ) gửi số dòng của màn hình lên máy chủ nên chỉ có một bộ nút; hộp chọn câu hỏi trong bảng trượt giữ 10 dòng/trang của máy chủ.
- **Máy chủ**: danh sách yêu cầu hỗ trợ nhận thêm `limit` (mặc định 30, tối đa 100); nhật ký thao tác/đăng nhập/lỗi vốn đã nhận.
- Kiểm thử: `frontend/tests/paging.test.cjs` (7 bài: số dòng theo màn hình, dãy số trang, hook không đặt sau return sớm, mọi danh sách dùng cùng số dòng), một dòng mới ở `platform.spec.ts`; chụp trên Chrome thật: người dùng (trang 1 và 2), nhật ký đăng nhập, điện thoại.
- Giới hạn: số dòng là ước lượng theo chiều cao cửa sổ (mỗi dòng ~68 px); trang có nhiều bộ lọc hoặc hàng cao hơn bình thường vẫn có thể cuộn một chút. Cuộn trong cửa sổ trình duyệt rất thấp (dưới khoảng 880 px) vẫn xảy ra vì tối thiểu 5 dòng.

- 07/11/2026: bổ sung migration 043–044 lưu 11.371 gợi ý và 422 logo WebP (~4 MB) trong Supabase; SHA-256, API từng ảnh có cache. Đã rà 518 ảnh, loại 96 ảnh không phù hợp; chỉ cập nhật sáp nhập/địa chỉ có nguồn xác minh. Xem docs/DANH_MUC_TRUONG.md.
- Bổ sung chọn danh mục khi sửa trường cũ để liên kết logo, giữ mã/tài khoản/đường dẫn cũ. Sửa kiểm thử khung giờ chơi: modulo giờ âm phải cộng 24 trước khi lấy dư; kiểm tra PUT khung giờ qua nửa đêm trả 200 thay vì bỏ qua lỗi dữ liệu kiểm thử.


## Ảnh đại diện tải lên, bấm ảnh mở hồ sơ, thanh tìm kiếm kèm Bộ lọc (07/11/2026)

Theo yêu cầu: (1) ảnh đại diện không dán liên kết https nữa mà tải tệp lên và chỉ nhận ảnh; (2) bấm ảnh/tên ở thanh đầu cũng mở Hồ sơ cá nhân; (3) ở trường, người dùng, nhật ký, yêu cầu hỗ trợ, nút lọc nằm chung với ô tìm kiếm.

- **Ảnh đại diện (mọi vai trò)**: Hồ sơ cá nhân có nút Chọn ảnh / Đổi ảnh / Xóa ảnh thay cho ô dán liên kết. Chỉ nhận PNG, JPG, WEBP, GIF tối đa 1,5 MB; **Word, Excel, PowerPoint, PDF và mọi tệp khác bị từ chối**. Máy khách chặn sớm theo loại tệp; máy chủ kiểm tra lại bằng **nội dung thật** của tệp (`POST /api/auth/avatar`), nên đổi đuôi tệp Word thành `.png` vẫn bị từ chối. Đổi ảnh có hiệu lực ngay, không mất chữ đang gõ dở trong form. Xóa ảnh: `PATCH /api/auth/profile { avatar_url: null }`. Hồ sơ không còn nhận liên kết dán tay (422).
- **Lưu trữ**: ảnh nằm trong kho `hk_media` (cùng nơi ảnh Quiz) với tên riêng `avatar:user`, mỗi người một ảnh (đổi ảnh thì xóa ảnh cũ), không tính vào hạn mức ảnh Quiz và không hiện trong thư viện ảnh của giáo viên; ảnh đang làm ảnh đại diện không xóa được từ thư viện Quiz. Như ảnh Quiz, ảnh nằm trong cơ sở dữ liệu nên chỉ có trong sao lưu của Supabase. **Migration 046** chỉ nới ràng buộc `app_users.avatar_url` (nhận thêm đường dẫn kho tệp, liên kết https cũ vẫn hợp lệ), không đổi dữ liệu.
- **Hiện ảnh**: `Avatar` hiện ảnh đã tải lên (lỗi tải thì về chữ cái đầu) ở thanh đầu và hồ sơ. **Bấm ảnh/tên ở thanh đầu mở Hồ sơ cá nhân** ở cổng quản trị tổng, quản trị trường, giáo viên và cổng học tập.
- **Thanh tìm kiếm kèm Bộ lọc** (`SearchFilterBar`): một thanh duy nhất, nút "Bộ lọc" liền bên phải ô tìm kiếm, hiện số bộ lọc đang bật; bấm nút mở khung chọn lọc; khi đóng khung, bộ lọc đang bật hiện thành nhãn bấm để bỏ (kèm "Xóa tất cả"); tìm và lọc dùng kết hợp được. Áp dụng cho **trường** (tỉnh/thành, trạng thái), **người dùng** (vai trò, trường, trạng thái), **nhật ký** (thao tác: kết quả, người thực hiện; đăng nhập: kết quả; lỗi hệ thống: nguồn lỗi, giữ nút xóa lỗi cũ), **yêu cầu hỗ trợ** (trạng thái, người gửi). Mục Hướng dẫn và FAQ vẫn dùng một ô chọn riêng.
- Kiểm thử: `backend/test/avatar.spec.ts` (6 bài: mọi vai trò tải được, từ chối Word/Excel/PowerPoint/PDF/văn bản/video kể cả đổi đuôi, 1,5 MB, mỗi người một ảnh, xóa, không lẫn vào thư viện/hạn mức), `migrations.spec.ts` (046), `sprint1.spec.ts` (hồ sơ), `frontend/tests/avatar-search.test.cjs` (5 bài); thử trên Chrome thật bằng hộp chọn tệp: tải PNG, bị từ chối `.docx`, `.xlsx`, `.pptx` và Word đổi đuôi `.png`, xóa ảnh; lọc người dùng theo vai trò kết hợp tìm kiếm, nhật ký, yêu cầu hỗ trợ.


## Xóa mục tham chiếu cũ sau sáp nhập (07/11/2026)

- Yêu cầu tiếp theo: xóa mục trường cũ đã sáp nhập. Migration 048 dọn 31 bản ghi cũ còn trong Supabase sau 047, chỉ khi trường thay thế đã được xác nhận và có trong bảng; không xóa trường đăng ký/tài khoản/lớp/kết quả.
- Dọn 34 dòng cũ trong nguồn JSON; sửa cả hai bộ dựng danh mục để không nhập lại từ Gist 2020. Tên/mã cũ chỉ còn làm alias để tìm trường hiện tại. Giữ 11.349 gợi ý và 460 logo đã duyệt.
- Kiểm thử nâng 047 → 048 giữ nguyên fixture trường/người dùng và số asset; kiểm tra trường trùng tên ở địa bàn khác không bị xóa, tìm tên/mã cũ trả trường mới.
- Kiểm tra local: backend build, kiểm tra đủ 48 file SQL; 42 bài migration/tạo trường và 15 bài danh mục/đăng nhập trường đạt; 6 bài công cụ dựng/đọc nguồn đạt. Không thay giao diện frontend.

## Đối chiếu tiếp logo và trường sau sáp nhập (07/11/2026)

- Bỏ câu hướng dẫn tìm kiếm mà người dùng yêu cầu. Nghiên cứu 740 trang nguồn/danh bạ và 3.399 website; rà thêm 184 ảnh, không coi danh sách Gist năm 2020 là danh sách đã xác minh 2026.
- Bộ hiện hành 460 logo WebP (4.299.330 byte), 80 trường mới có ảnh; rút 42 liên kết nghi ngờ hoặc mã trước sáp nhập, giữ 45 trường chờ đối chiếu nhận diện. Chưa đủ toàn bộ logo trong Gist.
- Danh mục 11.349 gợi ý; 19 hồ sơ xác nhận có nguồn riêng. Mã cũ tìm về trường mới; không tự gộp dữ liệu/tài khoản của trường đã đăng ký. Chặn tạo trùng khi trường đã đăng ký bằng mã tham chiếu cũ.
- Migration 047 bổ sung chênh lệch 370 dòng và 141 asset mới trong Supabase; không sửa các migration đã áp dụng. Logo tham chiếu được làm mới ở danh sách/chi tiết/trang đăng nhập; URL ảnh riêng của trường được giữ. Nguồn, kiểm tra ảnh trùng và phạm vi: `docs/DANH_MUC_TRUONG.md`.
- Kiểm tra local: backend build, 55 bài PostgreSQL/migration/trường, 5 bài công cụ đọc nguồn; frontend typecheck, build và 76 bài; Chrome headless 6 tình huống desktop/điện thoại với API giả lập đều đạt. Bổ sung tìm theo mã trước sáp nhập và sửa bài nâng cấp 046 để giữ các migration sau 046 trong vùng chờ; cụm PostgreSQL fixture không ghi đồng bộ đĩa, không đổi cấu hình production.

## Thu nhỏ vừa đủ: hộp hồ sơ, thanh tìm kiếm, hộp nhập liệu, nút chuyển trang (07/11/2026)

Theo yêu cầu "làm nhỏ vừa đủ, không trải hết màn hình": các thành phần dưới đây co theo nội dung thay vì kéo dài hết chiều ngang hoặc chiều cao màn hình. Chỉ đổi giao diện; không đổi API, cơ sở dữ liệu hay migration.

- **Hộp Hồ sơ cá nhân** (`profile.tsx`): hộp rộng tối đa 520 px (trước 560 px, cao gần hết màn hình). Ảnh đại diện 56 px kèm nút Đổi ảnh / Xóa ảnh ngay cạnh tên (bỏ khối ảnh đại diện riêng), thông tin tài khoản xếp thành lưới gọn, các ô sửa xếp hai cột (ô nhiều dòng chiếm cả hàng). Với quản trị tổng và quản trị trường, phần "Đăng nhập và bảo mật" nằm ở tab riêng bên cạnh tab "Thông tin"; cả hai tab luôn được giữ trong bộ nhớ nên chữ đang gõ dở không mất khi chuyển tab.
- **Thanh tìm kiếm và Bộ lọc** (`SearchFilterBar`): ô tìm kiếm rộng tối đa 520 px, cao 44 px (trước trải hết hàng, cao 48 px); khung chọn lọc rộng tối đa 680 px, sát lề trái. Các hàng ô lọc cũ (`FilterBox`, ở giáo viên, học sinh, ngân hàng câu hỏi, bộ đề...) cũng giới hạn mỗi ô tối đa 280 px (ô tìm kiếm 360 px) thay vì kéo dãn.
- **Hộp nhập liệu** (`FormSheet`): các ô xếp hai cột khi đủ chỗ (ô dài, ô tùy biến và danh sách chọn nhiều chiếm cả hàng), nên Thêm trường, Tạo tài khoản, Thêm giáo viên... thấp hơn và không còn phải cuộn; hộp "rộng" giới hạn 720 px (trước 880 px).
- **Nút chuyển trang và bảng**: `Pager` gọn lại (nút cao 34 px, chữ 12 px, nhóm "Hiển thị x–y / tổng" và các nút nằm giữa trang); nội dung trang admin rộng tối đa 1120 px (trước 1240 px) để bảng không bị kéo dãn trên màn hình lớn.
- Kiểm thử: các bài kiểm tra giao diện hiện có vẫn đạt, thêm 1 bài `admin-shell.test.cjs` kiểm các giới hạn kích thước (76 bài); thử trên Chrome thật ở 1920 × 1030 (người dùng, trường, giáo viên của quản trị trường) và điện thoại 390 px: ô tìm kiếm + Bộ lọc rộng 520 px, khung lọc 680 px, hộp Hồ sơ 520 × 614 px, hộp Thêm trường 720 px và Tạo tài khoản 560 px đều hai cột; trên điện thoại hộp Hồ sơ vừa một màn hình không phải cuộn.


## Bộ lọc kiểu Excel, thứ tự menu và trang Thống kê hệ thống một màn hình (07/11/2026)

Theo yêu cầu: (1) bộ lọc phải giống bộ lọc của Excel (mũi tên ngay tiêu đề từng cột); (2) đưa "Thống kê hệ thống" lên trước "Trường học"; (3) trang Thống kê là một trang tổng quan nhìn được toàn diện mà không có thanh cuộn, dùng thêm đồng hồ nửa vòng và thẻ xếp hạng. Chỉ đổi giao diện, không đổi API, cơ sở dữ liệu hay migration.

- **Bộ lọc theo cột** (`Column.filter` ở `kit.tsx`): mỗi cột có bộ lọc hiện một nút vuông nhỏ có mũi tên ở tiêu đề cột; bấm mở danh sách giá trị của cột ngay dưới nút (một `Modal` trong suốt đặt theo vị trí nút nên bảng không cắt mất danh sách), chọn một giá trị để lọc, dòng đầu ("Tất cả") để bỏ lọc. Danh sách dài (hơn 8 giá trị, như danh sách trường) có ô "Tìm trong danh sách". Cột đang lọc: nút đỏ có hình phễu, nhãn cột đỏ. Bảng rỗng do lọc vẫn giữ hàng tiêu đề để bỏ lọc được. Thanh tìm kiếm ở màn rộng chỉ còn ô tìm kiếm và nút "Xóa lọc (n)" khi đang lọc; **màn hẹp (danh sách thẻ, không có tiêu đề cột) vẫn dùng nút "Bộ lọc" cũ**.
- **Sáu bảng dùng bộ lọc cột**: Trường học (tỉnh/thành, trạng thái), Người dùng (vai trò, trường, trạng thái), Yêu cầu hỗ trợ (người gửi, trạng thái), Nhật ký thao tác (người thực hiện, kết quả), Nhật ký đăng nhập (kết quả), Lỗi hệ thống (nguồn). Mỗi bộ lọc khai báo một lần (`f_<khóa>`) rồi dùng cho cả cột và thanh tìm kiếm. Các hàng ô lọc ở trang khác (`FilterBar`) giữ nguyên.
- **Menu quản trị tổng**: Thống kê hệ thống, Trường học, Người dùng, Thông báo, Nhật ký, Hướng dẫn và FAQ, Yêu cầu hỗ trợ (các mục còn lại giữ thứ tự cũ); mở trang quản trị tổng vào thẳng Thống kê hệ thống.
- **Thống kê hệ thống** (`SystemDashboard.tsx`, `DashboardPanels.tsx`, `DashboardGauge.tsx`): một trang gồm hàng 6 chỉ số (trường hoạt động, học sinh, giáo viên, hoạt động hôm nay / 7 ngày / 30 ngày), biểu đồ chuyển tab Người dùng / Học tập / Tiểu Tướng cùng các đồng hồ nửa vòng (kiểu thẻ "Điểm phù hợp kỹ năng": cung màu, số lớn, nhãn mức có 5 ô), rồi bốn thẻ Cơ cấu người dùng, Nội dung, Sử dụng học tập và Trợ lý AI (có xếp hạng tư liệu được hỏi nhiều). Một bộ chọn 7 / 14 / 30 ngày dùng chung. Số liệu thực từ bốn API cũ (`/analytics/system/overview`, `/system/content`, `/usage`, `/ai`). Ba đồng hồ đầu (mức hoạt động, nội dung xuất bản, Tiểu Tướng trả lời) luôn hiện; ba đồng hồ sau (trường hoạt động, hoạt động 7 ngày, hôm nay) chỉ hiện khi ô đủ cao (màn hình lớn). Biểu đồ co giãn theo chiều cao cửa sổ (tối đa 560 px); trong chế độ gọn số liệu của mốc đang chọn là một dòng phía trên biểu đồ thay cho khung nổi.
- **Đã đo trên Chrome thật** (`scrollHeight` so với `clientHeight` của trang): cửa sổ 1536 × 730 và 1920 × 1030 **không cuộn**; 1366 × 640 cần cuộn 80 px (không đủ chỗ cho 5 hàng nội dung); dưới 1240 px rộng các hàng xếp chồng và trang cuộn như thường (điện thoại 390 px không tràn ngang).
- Kiểm thử: `frontend/tests/admin-shell.test.cjs` thêm 3 bài (bộ lọc theo cột, thứ tự menu, trang thống kê), cập nhật `avatar-search.test.cjs` và `paging.test.cjs` theo cấu trúc mới (79 bài giao diện đạt); chụp thử trên Chrome thật các bảng trường, người dùng (có ô tìm trong danh sách trường), nhật ký, yêu cầu hỗ trợ và điện thoại.

## Tiêu đề trang quản trị hai nửa đều nhau, chữ xuống dòng không còn lẻ từ (07/11/2026)

Theo yêu cầu "chỉnh lại kiểu chữ chia đôi ở trang admin": giữ kiểu hai nửa của trang chủ (nửa đầu đậm màu mực, nửa sau nghiêng màu đỏ) nhưng chia đều hai nửa, ví dụ "Trường | học", "Thống kê | hệ thống". Chỉ đổi giao diện, không đổi API, cơ sở dữ liệu hay migration.

- **Nguyên nhân**: tiêu đề mọi trang quản trị (`PageHeader` ở `kit.tsx`) và tiêu đề trang Thống kê hệ thống chỉ tô riêng chữ cuối, nên chia lệch và cắt đôi từ ghép: "Thống kê hệ | thống", "Người dùng toàn hệ | thống", "Báo cáo của | trường". (Lần sửa đầu trong ngày đã bỏ hẳn kiểu hai màu: sai ý, đã hoàn lại.)
- **Cách sửa**: hàm `splitTitle` (`frontend/lib/title-split.ts`) chia tiêu đề thành hai nửa đều nhau theo cụm từ: có từ nối (và, của, trong, theo, cho, với, toàn) thì chia ngay trước từ nối ("Trò chơi hóa | của trường", "Người dùng | toàn hệ thống", "Mô phỏng trận đánh | và mini-game"); có dấu phẩy hoặc hai chấm thì chia sau dấu đó ("Xin chào, | Nguyễn Văn A"); từ đầu là từ mượn thì chia sau từ đó ("Game | thẻ tướng"); còn lại chia đôi, nửa đầu lấy phần lớn hơn khi số chữ lẻ ("Khảo sát | trải nghiệm", "Kho dữ liệu | lịch sử"). Nhận diện từ mượn bằng danh sách cụ thể vì "Thi", "Kho" cũng viết không dấu. Trang Thống kê hệ thống: "Thống kê | hệ thống". Trang chủ, trang Câu hỏi thường gặp và trang đăng nhập không đổi.
- **Chữ xuống dòng**: khung quản trị (`AdminWorkspace`) đặt `text-wrap: pretty` ở gốc (thuộc tính được kế thừa) để đoạn chữ không còn dòng cuối chỉ có một từ lẻ ("… cho học / sinh."); nhãn ngắn (tiêu đề, ô bảng `Cell`, ghi chú dưới đồng hồ) dùng `text-wrap: balance` để hai dòng đều nhau. Chỉ có tác dụng trên web.
- **Cột bảng**: cột Tỉnh / thành (Trường học) và Vai trò (Người dùng) rộng hơn nên "Thành phố Hồ Chí Minh", "Quản trị viên trường học" nằm trọn một dòng ở cửa sổ 1536 px; ghi chú đồng hồ "Mức hoạt động" chia hai dòng chủ ý ("12 / 19 tài khoản" / "hoạt động 30 ngày") thay vì để tự cắt giữa "tài | khoản". Trang Thống kê ở cửa sổ 1240–1400 px: ô chỉ số bỏ ô biểu tượng để nhãn "Hoạt động hôm nay" không bị cắt thành "Hoạt động hôm …", đồng hồ hẹp (dưới 130 px) bỏ 5 ô nhỏ để nhãn mức "Cần xuất bản" không bị cắt thành "Cần xuất…". Đo lại `scrollHeight` so với `clientHeight`: 1536 × 730, 1920 × 1030 và 1280 × 720 vẫn không cuộn; 1366 × 640 cuộn 77 px như trước.
- Kiểm thử: `title-split.test.cjs` mới (chạy thật `splitTitle` cho mọi tiêu đề cố định của các trang quản trị và vài tiêu đề lấy từ dữ liệu); `admin-shell.test.cjs` kiểm tra `PageHeader`, tiêu đề trang Thống kê, cột bảng và chữ xuống dòng; quét 27 trang quản trị tổng và quản trị trường trên Chrome thật ở 1536 × 730 và 1280 × 720 để tìm chữ xuống dòng xấu, chụp lại để xem các tiêu đề hai nửa.

## Cổng quản trị trường học theo cổng quản trị tổng (07/11/2026)

Theo yêu cầu "quản trị trường học bên Admin toàn bộ, áp dụng cho quản trị trường": cổng quản trị trường dùng cùng cách lọc, cùng trang thống kê một màn hình và cùng thứ tự menu như cổng quản trị tổng. Chỉ đổi giao diện, không đổi API, cơ sở dữ liệu hay migration.

- **Thống kê trường** (`SchoolDashboard.tsx`): mục mới đứng đầu menu và là trang mở đầu của cổng. Cùng bố cục với "Thống kê hệ thống": tiêu đề "Thống kê | trường", hàng 6 chỉ số (lớp đang hoạt động, giáo viên, học sinh, hành trình đang chạy, hoạt động hôm nay, người học 7 ngày), biểu đồ chuyển tab Người học / Học tập / Tiểu Tướng cùng các đồng hồ nửa vòng, rồi bốn thẻ Cơ cấu người dùng (giáo viên, học sinh), Kết quả theo khối, Sử dụng học tập và Trợ lý AI (hiện hạn mức câu hỏi hôm nay thay cho chi phí). Sáu đồng hồ: hoạt động 7 ngày, hoạt động hôm nay, Tiểu Tướng trả lời (ba cái đầu luôn hiện) và học sinh tham gia, điểm trung bình, tỉ lệ làm đúng (chỉ hiện khi ô đủ cao). Bộ chọn 7 / 14 / 30 ngày dùng chung. Số liệu từ bốn API có sẵn (`/analytics/school/overview`, `/usage`, `/ai`, `/results?by=grade`) nên máy chủ chỉ trả số của đúng trường. Các phần dùng chung (nút chọn, đồng hồ, thẻ sử dụng, thẻ AI, thẻ cơ cấu) lấy từ trang Thống kê hệ thống; `RolesCard` nhận thêm `only`, `newUsers` không bắt buộc; `AiCard` nhận `money`.
- **Menu quản trị trường**: Thống kê trường, Trường và năm học, Giáo viên, Học sinh, Lớp học, Báo cáo (đổi biểu tượng sang tờ giấy để không trùng với Thống kê), rồi các mục còn lại giữ nguyên thứ tự.
- **Bộ lọc kiểu Excel ở tiêu đề cột**: các trang danh sách của quản trị trường dùng thanh tìm kiếm chung (`SearchFilterBar`) và nút mũi tên ở tiêu đề cột như bên quản trị tổng: Giáo viên (bộ môn, trạng thái), Học sinh (khối, lớp, trạng thái; năm học là ô chọn cạnh ô tìm kiếm), Lớp học (khối, trạng thái; năm học cạnh ô tìm kiếm), Ngân hàng câu hỏi (kho, dạng, chủ đề, độ khó), Bộ đề (kho), Bài học (cuộc kháng chiến, trạng thái), Hành trình mẫu (cuộc kháng chiến, kho), Duyệt nội dung (loại, trạng thái; thêm ô tìm theo tên hoặc người gửi), Kho dữ liệu lịch sử (trạng thái, cuộc kháng chiến, nhóm nhân vật). Cột mới để lọc: Khối (Học sinh, Lớp học), Dạng và Chủ đề (câu hỏi), Cuộc kháng chiến (bài học, hành trình), Loại (duyệt nội dung). Màn hẹp giữ nút "Bộ lọc" cũ. Các trang này cũng là của giáo viên nên giáo viên có cùng cách lọc.
- **Lọc theo chữ gõ** (`SearchFilter.custom`): cột có giá trị tự do như Bộ môn có ô gõ luôn hiện; gõ chữ rồi chọn dòng "Lọc theo “…”" (như lọc văn bản của Excel), hoặc chọn một môn gợi ý.
- **Đã đo trên Chrome thật** (dữ liệu thử có lớp, học sinh, hoạt động): trang Thống kê trường ở 1536 × 730, 1920 × 1030 và 1280 × 720 **không cuộn**; 1366 × 640 cuộn 80 px như bên quản trị tổng; điện thoại 390 px không tràn ngang. Chọn lọc thử ở giáo viên (gõ "Lịch" rồi chọn Lịch sử: 3 giáo viên), học sinh (khối 6: 8 học sinh), lớp học (khối 7: 2 lớp).
- Kiểm thử: `admin-shell.test.cjs` thêm 3 bài (menu và trang mở đầu của quản trị trường, trang Thống kê trường, bộ lọc cột của chín trang danh sách; 89 bài giao diện đạt).

## Số dòng mỗi trang, thêm trường không trùng và liên kết logo chính thức (07/11/2026)

Theo yêu cầu: (1) mọi bảng quản trị có ô chọn số dòng 10 / 25 / 30; (2) thêm trường thì hệ thống cấp mã, lưu ngay và hiện mã luôn, đồng bộ với các trang quản trị; (3) đổi logo cho trường nhập tay "THCS Phú Mỹ" (mã 0001) sang logo chính thức trong danh mục; (4) không tạo thêm một trường đã có. Không đổi cơ sở dữ liệu hay migration; chỉ đổi giao diện và mã máy chủ (truy vấn).

- **Ô chọn số dòng** (`PageSizeSelect` trong `Pager`, `lib/paging.ts`): ô chọn nhỏ "Số dòng [10 | 25 | 30]" nằm cuối nút chuyển trang của mọi bảng quản trị (quản trị tổng, quản trị trường, giáo viên) khi có nhiều hơn 10 kết quả, kể cả khi đang chọn 25 hoặc 30 và cả bảng vừa một trang. Mặc định 10 (thay cho số dòng tự tính theo chiều cao màn hình). Chọn một lần là mọi bảng đổi theo, quay về trang 1 và được nhớ cho lần mở sau (localStorage, chỉ trên web). Bảng đã chia trang ở máy chủ có nút `Pager` riêng nên tắt chia trang của bảng (`paginate={false}`) để ô chọn không hiện hai lần.
- **Thêm trường, mã trường**: bấm "Tạo trường" thì máy chủ cấp mã (`next_school_registration_code`), lưu ngay và hộp kết quả hiện **Mã trường** cỡ lớn, dòng "Đã lưu vào danh sách Trường học" và đường dẫn riêng; danh sách, chi tiết trường và cổng quản trị trường đọc cùng một bản ghi nên mã khớp ở mọi nơi. Mã cấp khi lưu khác mã trong danh mục (mã danh mục lưu riêng ở `directory_code`) nên ô Mã trường vẫn ghi "Tự sinh khi lưu" kèm lời giải thích.
- **Không tạo thêm trường đã có** (`sameSchoolName` ở `school-directory.ts`, dùng ở `school.service.ts`): hai tên là một trường khi bỏ dấu và bỏ từ chỉ cấp học ở đầu ("THCS", "Trường") vẫn giống nhau và tỉnh/thành không mâu thuẫn (thiếu một bên thì coi là không mâu thuẫn). Gõ tên trong ô Thêm trường thì hiện khung vàng "Trường này đã có trong hệ thống, đừng tạo thêm" kèm mã và khu vực của trường đã có; dòng gợi ý danh mục ghi "Đã có · mã …" và bị khóa, kể cả khi trường đó là trường nhập tay chưa liên kết danh mục. Máy chủ chặn tạo trùng (HTTP 409, nêu mã của trường đã có): chọn từ danh mục thì chặn trường nhập tay chưa gắn danh mục cùng tên; nhập tay thì chặn mọi trường cùng tên và tỉnh/thành. Hai trường cùng tên khác tỉnh/thành vẫn tạo được. API `/api/admin/school-directory` trả thêm `duplicates` và mỗi gợi ý có `existing_code`, `matches_school`.
- **Đổi logo cho trường nhập tay**: mở chi tiết trường chưa liên kết danh mục; nếu danh mục có trường cùng tên và tỉnh/thành thì hiện thẻ "Trường này khớp danh mục, dùng logo chính thức?" kèm logo; bấm "Dùng logo chính thức" gọi `PATCH /api/admin/schools/:id` với `link_only: true`: chỉ gắn `directory_code` và lấy logo, **giữ nguyên tên, khu vực, mã trường và đường dẫn riêng** (không như "Sửa" chọn danh mục, vốn đổi cả tên và khu vực). Cần bấm trên bản đang chạy vì dữ liệu thật nằm trên Supabase và không được sửa tay.
- Kiểm thử: `school_duplicates.spec.ts` mới (7 bài: so khớp tên, mã hiện đồng bộ, gợi ý báo trùng, chặn tạo trùng từ danh mục và nhập tay, khác tỉnh/thành vẫn tạo được, `link_only` giữ nguyên tên/khu vực/mã, sửa thường vẫn đổi theo danh mục), cùng `school_link.spec.ts`, `school_auto.spec.ts` đạt (31 bài); giao diện thêm bài về ô chọn số dòng, hộp kết quả có mã, khung trùng tên, thẻ liên kết logo (91 bài giao diện đạt). Chạy thật trên Chrome: chọn 25 rồi sang trang Người dùng vẫn là 25; thêm trường nhập tay mã `00000015` hiện ngay; tạo lại "Trường THCS Phu My" bị chặn nêu mã `00000001`; liên kết trường nhập tay với danh mục thì hiện logo chính thức mà mã và đường dẫn không đổi.

## Gỡ trường đã sáp nhập khỏi danh mục (07/11/2026)

Theo yêu cầu "tìm trường nào sáp nhập rồi thì xóa dữ liệu đi, ví dụ Cửu Long, rồi tìm thêm trên Google". Chỉ đổi dữ liệu tham chiếu của danh mục trường (mã nguồn backend và `app_school_directory`); không sửa trường đã đăng ký, tài khoản, lớp, kết quả hay ảnh logo.

- **Ví dụ Cửu Long**: danh sách Dân trí (TP.HCM, cập nhật 02/09/2026, phường Thạnh Mỹ Tây) ghi "THCS Cửu Long, Phú Mỹ → THCS Phú Mỹ". Mục THCS Cửu Long (mã 79765508, quận Bình Thạnh) đã bị xóa; gõ "Cửu Long Bình Thạnh" ra THCS Phú Mỹ (79765507) nhờ mã cũ và tên gọi khác. "Tiểu học và THCS Cửu Long" ở Phú Thọ là trường khác nên giữ nguyên.
- **Tìm thêm**: đối chiếu toàn bộ danh sách Dân trí (58 phường, xã) với danh mục. 15 trường THCS còn sót đã gỡ: THCS Cửu Long → THCS Phú Mỹ; THCS Đồng Khởi (Q1) → THCS Nguyễn Du; THCS Trường Sơn → THCS Gò Vấp; THCS Sương Nguyệt Anh → THCS Phan Đăng Lưu; THCS Phú Lợi → THCS Bình An (Q8); THCS Bông Trang và THCS Bưng Riềng → THCS Xuyên Mộc; và tám trường gộp vào trường mới (liên cấp hoặc đổi tên): THCS Văn Lang → Tiểu học - THCS Tân Định, THCS Đức Trí → Tiểu học - THCS Phan Văn Trị, THCS Nguyễn Trường Tộ → Tiểu học - THCS Tân Thới, THCS Châu Văn Liêm → Tiểu học - THCS Vĩnh Phú, THCS Hòa Phú và THCS Phú Chánh → THCS Bình Dương, THCS Phước Hòa → Tiểu học và THCS Phước Hòa, THCS Chu Văn An (Xuyên Mộc) → Tiểu học và THCS Chu Văn An. Ngoài TP.HCM, tìm trên mạng thấy thêm hai quyết định chính thức và đã gộp: THCS Phan Huy Chú và THCS Long Sơn → Trường THCS Thạch Hà (Hà Tĩnh, QĐ 1848/QĐ-UBND ngày 22/8/2026); THCS Ninh An và THCS Ninh Phong → Trường THCS An Phong (Ninh Bình, QĐ 2224/QĐ-UBND ngày 19/8/2026). Tổng 19 mục cũ được gỡ, thêm 9 trường mới hình thành sau sáp nhập (mã `hcm-…-2026`, `ht-thachha-2026`, `nb-anphong-2026`).
- **Cách ghi** (`backend/src/admin/school-confirmed-2026.json`): trường còn lại nhận `previous_codes` (mã cũ) và `aliases` (tên cũ); trường mới có `additional: true`, nguồn và ngày nguồn. Các mục cũ bị xóa khỏi `school-directory.json` và `school-metadata.json`. Tên trường mới lấy theo nguồn, có thể được điều chỉnh khi cơ quan có thẩm quyền ban hành quyết định chính thức. Mã cũ vẫn tìm ra trường hiện tại, và trường đã đăng ký giữ mã danh mục cũ vẫn dùng bình thường.
- **Migration 049** (`database/migrations/049_retire_merged_school_references.sql`): thêm trường mới (`ON CONFLICT DO NOTHING`), ghi mã cũ vào `previous_codes` của trường còn lại, rồi xóa mục cũ khi trường còn lại đã có trong danh mục (cùng cách của 048). Mã danh mục của trường đã đăng ký không bị đụng tới.
- **Chưa làm** (cần nguồn xác nhận riêng, không suy đoán theo tên): các tỉnh khác chưa tìm được danh sách đã công bố đối chiếu được với mã trường (Điện Biên, Cà Mau, Gia Lai, An Giang, Quảng Ngãi…); trường THCS Tô Ngọc Vân và THCS Trung Sơn trong danh sách Dân trí không có trong danh mục gốc; THCS An Lạc (Bình Tân) chưa rõ có phải THCSCL An Lạc nên giữ nguyên.
- Kiểm thử: `migrations.spec.ts` (048 và 049: mục cũ biến mất, trường đăng ký và tài khoản giữ nguyên, số dòng CSDL khớp danh mục), `school_link.spec.ts` thêm bài kiểm tra 19 mã cũ trỏ tới trường hiện tại và trường trùng tên ở nơi khác không bị ảnh hưởng (65 bài máy chủ về trường đạt).

## Bỏ hộp "Đường dẫn riêng của trường" ở cổng quản trị trường (08/11/2026)

Theo yêu cầu: trang "Trường và năm học" của quản trị trường không cần hiện đường dẫn riêng vì quản trị viên đã ở trong cổng của trường. Đã xóa hộp (đường dẫn, nút Sao chép, nút Mở trang, dòng giải thích) khỏi `SchoolAdmin.tsx`. Cổng quản trị tổng vẫn giữ hộp này ở hộp kết quả sau khi tạo trường và ở chi tiết trường để chép gửi cho trường; đường dẫn vẫn hoạt động như cũ. Chỉ đổi giao diện; `school-link.test.cjs` kiểm tra quản trị trường không còn `SchoolLinkBox` (100 bài giao diện đạt).

## Năm học có học kỳ 1 và học kỳ 2, gợi ý ngày theo khung của Bộ GD&ĐT (08/11/2026)

Theo yêu cầu: phần "Năm học" ở trang "Trường và năm học" của quản trị trường chưa thông minh, còn thiếu học kỳ 1 và học kỳ 2 và chưa biết bắt đầu từ ngày nào. Đã làm lại phần này (`SchoolYears.tsx`, tính toán thuần ở `frontend/lib/school-terms.ts`).

- **Căn cứ của gợi ý** (đối chiếu nhiều nguồn): Quyết định 2308/QĐ-BGDĐT ngày 06/08/2026 của Bộ GD&ĐT về kế hoạch thời gian năm học: khai giảng ngày 5/9 hằng năm; 35 tuần thực học, trong đó học kỳ 1 có 18 tuần và kết thúc trước ngày 18/1, học kỳ 2 có 17 tuần; hoàn thành chương trình và kết thúc năm học trước ngày 31/5; Chủ tịch UBND tỉnh, thành phố quyết định lịch cụ thể của địa phương; nghỉ Tết theo Bộ luật Lao động. Đối chiếu với năm học 2025-2026 của TP.HCM (Sở GD&ĐT): khai giảng 5/9/2025, học sinh tựu trường 25/8, học kỳ 2 bắt đầu 19/1/2026. Vì lịch cụ thể do Sở và UBND quyết định mỗi năm nên giao diện chỉ **gợi ý**, quản trị viên trường luôn sửa được.
- **Cách gợi ý**: năm học bắt đầu 5/9 và kết thúc 31/5; học kỳ 1 bắt đầu cùng ngày khai giảng và kết thúc vào thứ bảy cuối cùng không muộn hơn 17/1; học kỳ 2 bắt đầu vào thứ hai kế tiếp và kết thúc cùng ngày kết thúc năm học. Ví dụ 2026-2027: 05/09/2026 → 16/01/2027 và 18/01/2027 → 31/05/2027; 2025-2026 cho đúng 17/01/2026 và 19/01/2026 như TP.HCM.
- **Dữ liệu**: migration `050_school_year_terms.sql` thêm bốn cột ngày `term1_starts_on`, `term1_ends_on`, `term2_starts_on`, `term2_ends_on` vào `app_school_years` và ràng buộc `app_school_years_terms_ok` (hoặc cả bốn ô trống, hoặc đủ bốn ô và học kỳ 1 nằm trong năm học, học kỳ 2 sau học kỳ 1 và không vượt ngày kết thúc năm học). **Năm học đã có giữ nguyên và chưa có học kỳ** (không điền ngược vào dữ liệu thật); quản trị viên trường đặt học kỳ bằng nút "Đặt học kỳ theo gợi ý" hoặc "Sửa". Máy chủ kiểm tra cùng quy tắc với thông báo tiếng Việt (HTTP 422), năm học đã kết thúc vẫn không sửa được.
- **Giao diện**: bảng năm học có cột Học kỳ 1, Học kỳ 2 (ngày và số tuần theo lịch, học kỳ đang diễn ra tô đậm) và cột Trạng thái kèm câu theo thời gian ("Đang học kỳ 1 · tuần 10/20", "Còn N ngày đến học kỳ 1", "Nghỉ giữa hai học kỳ"). Phía trên bảng có lời khuyên theo ngày hôm nay (giờ Việt Nam): "Tạo năm học 2026-2027" khi chưa có năm học của thời điểm này, "Đặt học kỳ theo gợi ý" khi năm học chưa có học kỳ, "Kết thúc năm học" khi năm đang hoạt động đã qua ngày kết thúc. Biểu mẫu thêm/sửa tự điền ngày năm học và hai học kỳ khi nhập tên năm học (đổi tên thì điền lại nếu chưa sửa tay), có nút "Điền theo gợi ý" và "Xóa học kỳ", kiểm tra ngay khi nhập (lỗi màu đỏ chặn lưu, cảnh báo màu vàng khi lệch khung của Bộ như học kỳ 1 ngắn hơn 18 tuần hay kết thúc sau 18/1). Thẻ "Năm học hiện tại" ở đầu trang cũng ghi học kỳ đang diễn ra.
- **Chưa làm**: các trang báo cáo và thống kê chưa có lối tắt chọn "Học kỳ 1 / Học kỳ 2" làm khoảng thời gian; có thể bổ sung sau khi các trường đã đặt học kỳ.
- Kiểm thử: `school_terms.spec.ts` mới (6 bài: năm học cũ không học kỳ, tạo kèm học kỳ, các trường hợp sai, sửa/xóa học kỳ, ràng buộc CSDL, năm học đã kết thúc và trường khác), `migrations.spec.ts` thêm bài cho migration 050 (năm học cũ giữ nguyên, ràng buộc); giao diện thêm `school-terms.test.cjs` (7 bài: gợi ý ngày nhiều năm, số tuần, múi giờ, kiểm tra, trạng thái theo thời gian, lời khuyên, giao diện) và 107 bài giao diện đạt. Chạy thật trên Chrome với PostgreSQL tạm: trường chỉ có năm học 2025-2026 đã kết thúc thì hiện lời khuyên tạo năm học 2026-2027, biểu mẫu tự điền 05/09/2026, 16/01/2027, 18/01/2027, 31/05/2027, kích hoạt thì ghi "Đang học kỳ 1 · tuần 10/20", nhập học kỳ 2 chồng học kỳ 1 thì hiện lỗi và không lưu, điện thoại 390 không cuộn ngang.

## Xóa trường kèm toàn bộ dữ liệu; trang Người dùng của quản trị tổng chỉ xem/sửa/khóa (08/11/2026)

Lịch sử quyết định: phần ẩn Xóa ở Người dùng và giới hạn API bên dưới đã được thay thế bởi yêu cầu mới ở mục “Xóa riêng từng tài khoản” cuối tài liệu. Chức năng xóa trường vẫn giữ nguyên.

Theo yêu cầu của quản trị tổng: bấm xóa trường ở mục Trường học thì xóa luôn dữ liệu của trường (trước đây báo "Trường đã phát sinh dữ liệu (…); chỉ có thể vô hiệu hóa trường"), và trang Người dùng toàn hệ thống không có mục Xóa, việc xóa chỉ nằm ở mục Trường học. Không đổi cấu trúc CSDL (không có migration mới, `schema_version` vẫn 50).

- **Xóa trường (HK.AD.016, `SchoolService.remove`)**: một giao dịch, chỉ quản trị tổng. Xóa tiến độ học (`app_progress`, bảng duy nhất theo `user_id` không có khóa ngoại nên không tự đi theo tài khoản), rồi mọi tài khoản của trường **trừ quản trị tổng** (quản trị viên, giáo viên, học sinh; kéo theo tiến độ, điểm, huy hiệu, bài làm… qua khóa ngoại `ON DELETE CASCADE`), rồi chính trường (kéo theo năm học, khối, lớp, nội dung, câu hỏi, cấu hình riêng của trường). Phải xóa tài khoản trước vì `app_users.school_id` chỉ là `SET NULL`: xóa trường thẳng sẽ để lại giáo viên/học sinh mồ côi không thuộc trường nào. Đã dựng sơ đồ khóa ngoại trên PostgreSQL chạy đủ 50 migration: không có khóa ngoại `NO ACTION/RESTRICT` nào trỏ tới `app_schools` hay `app_users`, nên không cần đổi cấu trúc. Lỗi giữa chừng thì không xóa gì (kiểm thử chặn bằng trigger). Nhật ký kiểm toán và nhật ký đăng nhập được giữ lại, chỉ mất liên kết tới trường; mỗi lần xóa ghi thêm một dòng nêu tên trường, mã và số tài khoản, lớp, năm học đã xóa. Phiên đăng nhập của người dùng đã xóa không dùng được nữa (401).
- **Giao diện**: hộp xác nhận ở mục Trường học nêu rõ sẽ xóa bao nhiêu tài khoản (quản trị viên, giáo viên, học sinh), lớp, năm học, nội dung, tiến độ, ghi "Không thể hoàn tác" và gợi ý "Vô hiệu hóa" nếu chỉ muốn tạm dừng; xóa xong báo "Đã xóa trường và toàn bộ dữ liệu của trường". Trang Người dùng toàn hệ thống: `AccountSheet` có thuộc tính `canDelete={false}` nên không hiện nút Xóa (vẫn có Sửa thông tin, Đổi vai trò, Khóa, Đặt lại mật khẩu); tiêu đề phụ nói rõ muốn xóa thì xóa trường. Cổng quản trị trường không đổi: vẫn xóa được giáo viên/học sinh chưa phát sinh dữ liệu (HK.QT.021/032).
- **Chưa đổi**: API `DELETE /api/admin/users/:id` vẫn tồn tại cho quản trị trường và (qua API trực tiếp) quản trị tổng, với quy tắc "chỉ xóa khi chưa phát sinh dữ liệu"; chỉ giao diện quản trị tổng không còn mục này.
- Kiểm thử: `school_delete.spec.ts` mới (3 bài: xóa trường có đủ dữ liệu thì tài khoản, năm học, lớp, câu hỏi, thành viên lớp, tiến độ, ghi chú đều mất; quản trị tổng kể cả bị gán nhầm trường, người dùng không thuộc trường và trường khác giữ nguyên; không có tài khoản mồ côi; phiên cũ 401; nhật ký có dòng nêu tên trường; xóa lại 404; quản trị trường/giáo viên/học sinh 403; lỗi giữa chừng thì không xóa gì), `sprint1.spec.ts` sửa bài HK.AD.016 (trường đã dùng giờ xóa được), giao diện thêm `school-delete.test.cjs` (2 bài). Chạy thật trên Chrome với PostgreSQL tạm: xóa "THCS Giồng Ông Tố" (4 tài khoản, 1 lớp, 1 tiến độ) thì danh sách chỉ còn trường kia, 0 người dùng/lớp/tiến độ còn lại, không tài khoản mồ côi, trường giữ lại nguyên 4 tài khoản và phiên còn dùng được; trang Người dùng không có nút Xóa; quản trị trường vẫn thấy nút Xóa giáo viên chưa dùng.

## Màn hình "Rất tiếc, đã có sự cố" của tab cũ sau khi triển khai: hai nút Về trang chủ / Thử lại tải lại trang thật (08/11/2026)

Báo cáo: màn hình lỗi hiện ở địa chỉ gốc và hai nút không bấm được. Nguyên nhân (đã dựng lại trên Chrome): tab mở từ trước khi triển khai bản mới vẫn giữ mã của bản cũ; khi chuyển màn hình nó tải một tệp mã (chunk) có tên băm cũ, Vercel không còn tệp đó và trả về trang HTML dự phòng (HTTP 200), nên trình duyệt báo "Unexpected token '<'" / "Requiring unknown module" và ErrorBoundary của cả ứng dụng hiện màn hình lỗi. Trước đây "Về trang chủ" chỉ điều hướng mềm (đang ở `/` thì không làm gì) và "Thử lại" chỉ dựng lại đúng mã đã hỏng, nên bấm không thấy gì; chỉ tải lại cả trang mới lấy được bản mới. Trang gốc trên bản đang chạy vẫn mở bình thường với trình duyệt sạch, kể cả khi có token hỏng.

- **Sửa**: `ErrorPage` có thêm thuộc tính `reloadOnRecover`, chỉ `ErrorBoundary` của ứng dụng (`app/_layout.tsx`) bật. Trên web, "Về trang chủ" là `window.location.assign('/')` và "Thử lại" là `window.location.reload()`; trang không tìm thấy và lỗi tải dữ liệu của trang trường vẫn điều hướng mềm như cũ. Lỗi do mã bản cũ không tải được (`lib/stale-bundle.ts`: "Unexpected token '<'", "Requiring unknown module", ChunkLoadError, "Failed to fetch dynamically imported module"…) còn **tự tải lại một lần** để lấy bản mới; nếu lỗi vẫn còn trong 60 giây thì không tự tải lại nữa (chống lặp vô hạn, dùng sessionStorage; trình duyệt chặn sessionStorage thì không tự tải lại) và để người dùng bấm nút.
- **Không thể ngăn hoàn toàn**: mỗi lần triển khai, tab đang mở vẫn có thể gặp lỗi này một lần; từ bản này nó tự phục hồi (hoặc phục hồi bằng một lần bấm nút). Tab cũ hơn bản này không có đoạn tự phục hồi nên cần tải lại trang (F5 hoặc Ctrl+Shift+R) một lần.
- Kiểm thử: `stale-bundle.test.cjs` mới (4 bài: nhận dạng lỗi, giới hạn 60 giây, tự tải lại với sessionStorage thường/bị chặn/không có cửa sổ, nối mắt xích trong mã nguồn). Chạy thật trên Chrome: chặn tệp mã cổng đăng nhập trả về HTML đúng một lần rồi bấm "Vào học ngay": tự tải lại và vào được cổng đăng nhập; lỗi lặp lại trong 60 giây thì hiện màn hình lỗi, "Thử lại" và "Về trang chủ" đều tải lại trang và thoát được màn hình lỗi.

## Xóa riêng từng tài khoản đã đăng nhập hoặc có dữ liệu (08/11/2026, yêu cầu mới nhất)

Yêu cầu lưu dữ liệu đã xóa một năm ở phần tiếp theo thay mô tả “xóa vĩnh viễn” tại thời điểm phát hành mục này; quyền xóa và thu hồi phiên không đổi.

Người dùng chọn “Cho xóa từng tài khoản, kể cả đã đăng nhập hoặc có dữ liệu”. Bật lại Xóa ở mục Người dùng của quản trị tổng, với hộp xác nhận xóa vĩnh viễn và mô tả phạm vi dữ liệu. API chi tiết và DELETE dùng cùng quy tắc: quản trị tổng được xóa người dùng đã dùng, chưa dùng hoặc đã khóa; không được tự xóa, cấp 2 không được xóa quản trị tổng. Quản trị trường không được nâng quyền: chỉ xóa giáo viên/học sinh chưa phát sinh dữ liệu trong trường mình.

- Trong một giao dịch có khóa: kiểm tra lại quyền người thao tác, khóa tài khoản đích để phối hợp với đăng nhập/đổi mật khẩu, xóa `app_progress` cũ không có FK bằng quyền quản trị tổng, xóa tài khoản (các FK CASCADE/SET NULL xử lý dữ liệu phụ thuộc), ghi nhật ký chứa tên/tên đăng nhập/vai trò và id của tài khoản đã xóa. Lỗi cả ở bước ghi nhật ký cũng hoàn tác dữ liệu. Vai trò RLS của trường không được cấp thêm quyền DELETE bảng cũ hay INSERT nhật ký; nhật ký của thao tác trường vẫn do interceptor đáng tin ghi.
- Trường, năm học, lớp, tài khoản khác và nội dung dùng chung của trường giữ nguyên; liên kết tác giả/giáo viên được đặt null theo FK. Nhật ký cũ được giữ, tên đã lưu vẫn đọc được. Token của tài khoản đã xóa trả 401 vì API luôn xác thực tài khoản hiện hành; thao tác xóa lặp lại trả 404.
- Đây là thay đổi quy tắc CRUD, không đổi cấu trúc/seed/reference PostgreSQL nên không có migration mới; Supabase vẫn schema 51. Không sửa tay/xóa tài khoản production để kiểm thử.
- Kiểm thử `account_delete.spec.ts`: ba vai trò trường đã đăng nhập, tiến độ/ghi chú/thành viên/lớp phụ trách; giữ dữ liệu người khác và trường/lớp; tự xóa, cấp quản trị, thiếu/giả token, sai vai trò/khác trường, giới hạn quản trị trường, tài khoản khóa/chưa dùng, nhật ký, rollback khi ghi nhật ký lỗi và hai yêu cầu xóa đồng thời. Chrome headless với API giả trên 1440/390: nút Xóa cho tài khoản đã dùng/chưa dùng, phạm vi xác nhận, Hủy không gửi DELETE, lỗi giữ tài khoản và thử lại thành công, không hiện Xóa chính mình.

## Giáo viên: file mẫu và danh sách theo bố cục chuẩn, hai cách thêm, báo trước chỉ nhận file Excel (08/11/2026)

Theo yêu cầu của quản trị trường (menu Giáo viên → Nhập từ Excel): đổi file mẫu cũ (Họ và tên, Email, Bộ môn, Số điện thoại, Mã giáo viên) sang bố cục như mẫu "Lịch trình dự án": tên "Đông A", ngày bắt đầu nhập tự cập nhật khi tải, rồi bảng. Dùng chung bố cục cho file danh sách giáo viên (Xuất Excel). Chỉ giáo viên; mẫu học sinh và mẫu phân lớp giữ nguyên.

- **File mẫu** (`GET /api/admin/teachers/template`, dựng bằng `buildFormSheet` trong `excel.ts`): A1 "Đông A" (chữ lớn, đỏ), A2 "Mẫu nhập danh sách giáo viên · <tên trường>", "Ngày bắt đầu nhập: dd/mm/yyyy (Thứ …)" lấy ngày giờ Việt Nam lúc tải, một dòng ghi chú, rồi bảng cố định tiêu đề với các cột **Số thứ tự, Mã giáo viên, Họ và tên \*, Giới tính, SĐT, Email \*, Ngày tháng năm sinh**; không còn Bộ môn (mặc định là Lịch sử). 200 dòng định dạng sẵn: số thứ tự tự hiện khi dòng có họ tên (công thức), Giới tính là ô chọn danh sách Nam/Nữ, Ngày tháng năm sinh là ô ngày dd/mm/yyyy chỉ nhận ngày từ 01/01/1940 đến hôm nay (có gợi ý và báo lỗi ngay trong ô), Mã giáo viên và SĐT là văn bản nên giữ số 0 đầu. Sheet "Hướng dẫn" nêu cách điền, ví dụ một dòng và quy định "chỉ nhận file Excel .xlsx, tối đa 2 MB, tối đa 1000 giáo viên mỗi lần".
- **Lịch chọn ngày**: file Excel không thể tự vẽ lịch; ô ngày có kiểm tra ngày hợp lệ và lời nhắc, còn hộp lịch hiện hay không tùy phần mềm bảng tính (Google Sheets, Excel Microsoft 365 bản mới thường có; bản cũ thì gõ dd/mm/yyyy). Trên web, ô "Ngày tháng năm sinh" của biểu mẫu thêm giáo viên (và ngày sinh học sinh) dùng lịch của trình duyệt (`FieldDef.calendar`).
- **File danh sách giáo viên** (`GET /api/admin/teachers/export`): cùng bố cục, "Ngày xuất", "Số giáo viên", cùng các cột rồi thêm Lớp phụ trách và Trạng thái; tải lên lại được.
- **Nhập file** (`readSheet`): dòng tiêu đề được dò trong 30 dòng đầu (dòng đầu tiên có đủ cột bắt buộc) nên đọc được file mẫu mới có khối tiêu đề lẫn file cũ có tiêu đề ở dòng 1 (kể cả cột "Bộ môn" cũ); nhận tên cột khác như "Số điện thoại", "Ngày sinh"; báo lỗi theo **số dòng thật trong Excel**; số dòng tối đa tính theo dòng có dữ liệu. Giáo viên đọc thêm Giới tính (Nam hoặc Nữ) và Ngày sinh (kiểm tra định dạng, không ở tương lai); bộ môn mặc định "Lịch sử" khi không có.
- **Hai cách thêm giáo viên**: nút "Thêm giáo viên" thêm từng người (biểu mẫu cùng các cột với file mẫu: mã, họ tên, giới tính, SĐT, email, ngày sinh; không có Bộ môn, API vẫn nhận `subject` nếu gửi, mặc định Lịch sử); "Nhập từ Excel" thêm hàng loạt. Tiêu đề phụ của trang và hộp nhập nêu rõ hai cách. Chi tiết và biểu mẫu sửa tài khoản giáo viên có thêm Giới tính, Ngày sinh (`PATCH /api/admin/users/:id` nhận cho giáo viên). Bộ môn vẫn còn ở danh sách, bộ lọc và biểu mẫu sửa (dữ liệu cũ).
- **Báo trước chỉ nhận file Excel**: hộp nhập ghi "Chỉ nhận file Excel (.xlsx), tối đa 2 MB. Các loại file khác (PDF, Word, ảnh, .xls, .csv…) sẽ bị từ chối." ngay trên nút Chọn file (`lib/upload-rules.ts`, dùng cho mọi hộp nhập Excel; kho lịch sử ghi thêm .json); file sai loại hoặc quá lớn bị chặn ngay ở giao diện, máy chủ vẫn kiểm tra lại. Lưu xong, danh sách giáo viên tự cập nhật phía sau hộp.
- Kiểm thử: `teacher_excel.spec.ts` mới (5 bài: cấu trúc file mẫu đọc lại bằng ExcelJS, điền mẫu rồi nhập có lỗi từng dòng đúng số dòng, file cũ vẫn nhập được và chỉ nhận .xlsx, file xuất cùng bố cục và nhập lại được, hai cách thêm giáo viên), `sprint2.spec.ts` sửa cho bố cục mới, giao diện thêm `teacher-excel.test.cjs` (4 bài). Chạy thật: Excel (COM) mở cả file mẫu, file xuất và file đã điền, xác nhận ô chọn Nam/Nữ, ô ngày, số thứ tự tự hiện, giữ số 0 đầu; Chrome với PostgreSQL tạm: thêm từng người (ngày sinh bằng lịch), chọn .pdf và .xls bị chặn ngay kèm câu báo lỗi, nhập file mẫu đã điền (5 dòng: 3 hợp lệ, 2 lỗi đúng dòng 10 và 11), lưu xong danh sách có đủ 4 giáo viên với bộ môn Lịch sử.

## Lưu riêng dữ liệu đã xóa một năm cho cả bốn vai trò (08/11/2026)

- Migration **052** tạo `public.app_deleted_records` trên Supabase hiện có: bảng/khóa gốc, JSON trước xóa, người thao tác và vai trò, trường, mẫu route, operation_id nhóm dòng CASCADE, ngày xóa và ngày hết lưu sau một năm lịch. Không có FK về nguồn. RLS owner-only và thu hồi cả quyền trực tiếp mặc định của các vai trò API; không có API/UI đọc kho.
- DeletionArchiveInterceptor lấy danh tính đã xác thực; DatabaseService đặt ngữ cảnh LOCAL theo từng giao dịch/kết nối. Trigger BEFORE DELETE lưu mọi bảng nghiệp vụ, bao gồm các dòng con CASCADE, POST xóa thông báo, gỡ liên kết khi sửa. Lỗi ghi kho thì thao tác xóa hoàn tác. Giữ nguyên RBAC/RLS của thao tác gốc; ngữ cảnh không dùng dữ liệu actor/trường từ client và không rò giữa hai yêu cầu.
- Loại credential/OTP/phiên/email outbox chứa mật khẩu, redaction khóa bí mật lồng trong JSON. Bản gzip backup chỉ lưu metadata. Không đưa kho vào BackupService, kể cả khi restore. Giữ mức REPEATABLE READ của backup ngay ở BEGIN trước khi đặt ngữ cảnh.
- Hội thoại AI xóa mềm lưu bản gốc và tin nhắn/báo cáo, vẫn giữ cách ẩn với người học; dữ liệu ẩn đủ một năm được dọn cùng kho. Nhập hội thoại đã ẩn còn tồn tại từ trước theo ngày xóa gốc; không khôi phục được dữ liệu đã hard delete trước 052.
- Supabase Cron `dong-a-deleted-records-retention` dọn phút 17 mỗi giờ; backend dự phòng lúc khởi động/mỗi giờ. Health có trạng thái lịch thật. Kiểm thử PostgreSQL tạm gồm upgrade 051→052, các vai trò, CASCADE, xóa mềm, hết hạn không tái lưu, RLS/ACL, redaction, rollback, đồng thời và backup/restore. Xem [cách kiểm tra kho trên Supabase](KHO_DU_LIEU_DA_XOA.md).

## 08/11/2026 – Mã tự động và phân công lớp theo học kỳ

- Một lớp cả năm, chọn Học kỳ 1/2 và một Giáo viên phụ trách lớp; một giáo viên có nhiều lớp. Đổi phân công có xác nhận/lịch sử, không liệt kê lý do cá nhân.
- Sinh mã GV/HS/LH tăng dần, có ô xem mã ở form; mã định danh lớp khác mã tham gia 6 ký tự. Giữ mã đã có, hỗ trợ mã trống khi nhập Excel.
- Migration 054, RLS và view phân công theo lịch năm học; bảo toàn phân công cũ và kho xóa 052. Chi tiết: docs/LOP_VA_PHAN_CONG_HOC_KY.md.

## 09/11/2026 – Duyệt thay đổi giáo viên trong học kỳ và mã trong Excel

- Migration 055: giáo viên đang phụ trách gửi đề nghị, chọn người tiếp nhận cùng trường và nhập nội dung; quản trị trường duyệt/từ chối ở Lớp học. Chưa duyệt thì quyền cũ giữ nguyên. Duyệt khóa lớp/đề nghị, kiểm tra lại học kỳ và trạng thái, thay phân công và ghi lịch sử/thông báo cùng giao dịch; chống duyệt lặp và hoàn tác khi ghi lỗi. Không liệt kê lý do cá nhân.
- Giữ migration 053 bỏ Bộ môn đã chạy trên Supabase. Mã/học kỳ mới dùng 054; hai migration mới không đổi checksum lịch sử đã áp dụng.
- Mẫu Excel giáo viên giữ logo/các cột, có 1.000 dòng tự tính STT và mã: viết tắt tên riêng trường + năm tải mẫu (2 số) + ngày sinh ddmmyyyy + STT tối thiểu 3 chữ số. Ví dụ GOT2615031985001. Hướng dẫn giải thích từng phần, ô ngày định dạng dd/mm/yyyy và kiểm tra ngày. Mã đã lưu không đổi khi sửa ngày sinh. API tính lại đúng công thức mẫu khi file chưa có kết quả tính, không thực thi công thức tùy ý; kiểm tra trùng trước khi lưu.
- Xác minh bằng Excel thật trên bản sao thử nghiệm: người cùng ngày sinh ở dòng 7/9 ra STT 1/2 và hai mã khác nhau; giữ số 0 điện thoại và ngày sinh. Kiểm thử giao diện gửi/duyệt ở 1440/390 px bằng API giả; PostgreSQL thử nghiệm kiểm tra quyền, đồng thời, rollback và migration nâng cấp.

### Mẫu Excel mở lên thấy ngay ví dụ

- Thêm khối VÍ DỤ CÁCH ĐIỀN ngay trong sheet Giáo viên, có sẵn STT 1, mã ghép theo trường, họ tên/email minh họa và ngày sinh thật kiểu ngày. Giải thích từng phần mã ngay dưới ví dụ, không cần mở sheet Hướng dẫn mới thấy.
- Bảng nhập thật nằm dưới nhãn DANH SÁCH CỦA BẠN, bắt đầu dòng 12; STT/mã chỉ tính từ bảng này. Khối ví dụ có nhãn cột riêng để bộ đọc không nhận thành dòng dữ liệu. Tải nguyên mẫu chưa điền lên vẫn báo không có dữ liệu, không tạo tài khoản hoặc gửi thư.
- Giữ 1000 dòng công thức, ngày sinh dd/mm/yyyy, danh sách giới tính, logo và các cột hiện có. Cập nhật hướng dẫn ở hộp nhập Excel. Không đổi database/migration (vẫn 055).

### STT phải hiện sẵn khi mở file

Theo phản hồi tiếp theo: không để STT trống chờ nhập họ tên hoặc bấm tính. Cột STT trong bảng nhập được đánh sẵn số 1–1000, là số thực trong ô, không dùng công thức. Các dòng chưa nhập họ tên/email/ngày sinh vẫn được bỏ qua khi import. Mã giáo viên lấy đúng STT của dòng, kể cả khi có dòng trống; mẫu cũ có STT công thức vẫn đọc được. Giữ khối ví dụ và phần nhập riêng. Kiểm tra bản sao bằng bảng tính, không gọi CalculateFull: STT thấy trước khi nhập; mã tự cập nhật sau khi nhập họ tên/ngày sinh. Không đổi database.
## Logo Đông A thật ở đầu file Excel giáo viên (08/11/2026)

Theo yêu cầu: đầu file mẫu và file danh sách giáo viên chỉ có chữ "Đông A" in đậm đỏ thông thường; đổi sang đúng logo và kiểu chữ của logo ở trang chủ (biểu tượng chiến binh cầm cờ đỏ và chữ "Đông A edu" gốc với chữ Đ, ô và nét A riêng).

- **Logo là ảnh**: Excel không nhúng được phông chữ riêng, nên chữ của logo phải nằm trong ảnh. `backend/assets/brand/dong-a-edu-lockup.png` (666×168 px, PNG có nền trong suốt, hiển thị 222×56 px, vẽ ở 3 lần kích thước cho nét) gồm biểu tượng `frontend/assets/logo-mark.png` bo góc và chữ vẽ từ đúng đường nét trong `frontend/constants/brand.ts`, màu `logoInk` `#23382f` và nét lượn đỏ `#b53520` → `#ff6a5a`, tỉ lệ như thanh đầu trang (`BrandLogo`). Tạo lại bằng `node scripts/build-brand-lockup.cjs` (cần Chrome).
- **Đặt trong file** (`buildFormSheet`, `excel.ts`): ảnh ở góc trên bên trái dòng 1 (ô A1 để trống), dòng 1 cao 46 pt; ngày, tên trường, bảng bên dưới không đổi. Nếu không đọc được ảnh (`logo: null` hoặc thiếu tệp) thì quay về chữ "Đông A" như trước, không làm hỏng việc tải file. Ảnh nằm cùng thư mục `backend/assets` với phông chữ của báo cáo PDF nên chạy được cả khi triển khai trên Render (build chạy trong `backend`, tệp có sẵn trong mã nguồn).
- Kiểm thử: `teacher_excel.spec.ts` thêm 2 bài không cần CSDL (ảnh là PNG đúng kích thước, có kênh trong suốt; có logo thì ảnh ở dòng 1 và giống hệt tệp gốc, không có logo thì dùng chữ) và sửa các bài kiểm tra đầu file. Mở thật bằng Excel (COM): cả file mẫu và file xuất có 1 hình ảnh ở góc trên bên trái, cao 42 pt, không che ngày và bảng.

## Bỏ Bộ môn, bảng giáo viên cùng cột với Excel, số dòng 5-10-25-30-50 và thanh chuyển trang luôn hiện ở cả bốn cổng (08/11/2026)

Theo yêu cầu của quản trị trường: (1) xóa bộ môn và dữ liệu bộ môn cũ; (2) bảng ở menu Giáo viên hiển thị như file Excel; (3) ô chọn số dòng 5-10-25-30-50 và số trang luôn hiện, áp dụng cho quản trị tổng, quản trị từng trường, giáo viên và học sinh.

- **Bỏ Bộ môn** (migration `053_drop_teacher_subject.sql`): `ALTER TABLE app_users DROP COLUMN subject`, mất luôn dữ liệu bộ môn cũ (người dùng cho phép rõ ràng; nền tảng chỉ dạy Lịch sử). Gỡ khỏi mã: cột, bộ lọc "Bộ môn" ở danh sách giáo viên, chi tiết và biểu mẫu sửa tài khoản, tên giáo viên ở ô chọn của lớp (không còn "Tên – bộ môn"), dòng vai trò ở hồ sơ cá nhân, tham số `subject` của API danh sách/xuất, DTO tạo/sửa và cột "Bộ môn" của file nhập cũ (file cũ còn cột này vẫn nhập được, cột bị bỏ qua; gửi `subject` lên API bị bỏ qua vì `whitelist`). Không đổi cột nào khác của `app_users`.
- **Bảng giáo viên giống Excel** (`SchoolPeople.tsx`): các cột Số thứ tự (nối tiếp qua các trang), Mã giáo viên, Họ và tên (kèm tên đăng nhập), Giới tính, SĐT, Email, Ngày tháng năm sinh (dd/mm/yyyy), rồi Lớp phụ trách và Trạng thái; chỉ còn bộ lọc Trạng thái. Điện thoại hiện dạng thẻ với cùng các dòng. Bảng học sinh giữ cột cũ (mẫu Excel học sinh chưa đổi).
- **Số dòng mỗi trang 5, 10, 25, 30, 50** (`lib/paging.ts`, mặc định 10; giá trị đã lưu 10/25/30 vẫn hợp lệ). **Thanh chuyển trang luôn hiện** (`Pager`): "Hiển thị 1–7 / 7 kết quả", Trước, số trang, Sau và ô "Số dòng", kể cả khi chỉ có một trang; chưa có kết quả thì ghi "Không có kết quả" (trước đây một trang thì chỉ ghi số kết quả và chỉ hiện ô chọn khi hơn 10 dòng). Bảng tự chia trang (`DataTable`) cũng luôn có thanh này. Cổng quản trị tổng, quản trị trường và giáo viên dùng chung nên đổi cùng lúc.
- **Cổng học sinh**: lịch sử làm bài (hồ sơ) và hộp chọn câu hỏi của giáo viên trước cố định 10 dòng nay theo số dòng đã chọn; thư viện (nhân vật, địa danh, thuật ngữ, kết quả tìm), tư liệu gốc và thông báo chia trang trên máy bằng hook mới `usePaged` (cùng ô chọn, đổi bộ lọc thì về trang 1). Số dòng đã chọn dùng chung mọi danh sách và được nhớ trong trình duyệt.
- Kiểm thử: `migrations.spec.ts` thêm bài cho 053 (cột bị bỏ, mọi cột và tài khoản khác giữ nguyên) và sửa bài 052 giữ cả migration sau 052; `deleted_archive.spec.ts` lấy số migration mới nhất thay vì ghi cứng 52; `sprint1/sprint2/teacher_excel.spec.ts` bỏ bộ môn; giao diện sửa `paging.test.cjs`, `admin-shell.test.cjs`, `teacher-excel.test.cjs` và thêm bài cho bảng cùng cột Excel, cổng học sinh (115 bài đạt). Chạy thật trên Chrome với PostgreSQL tạm: 7 giáo viên hiện đúng 9 cột, chọn 5 dòng thì trang 2 có số thứ tự 6–7, tìm không ra thì "Không có kết quả" vẫn có thanh chuyển trang; trường học, người dùng, ngân hàng câu hỏi (giáo viên), thư viện và hồ sơ (học sinh) đều có thanh chuyển trang với đủ 5 mức; điện thoại 390 không cuộn ngang.

## Mã giáo viên thống nhất — 09/11/2026

Theo yêu cầu đổi mã GV ở form Thêm/Sửa sang cấu trúc `GOT2615031985001`: viết tắt trường + năm nhập + ngày sinh + STT trường. Migration 056 cập nhật tài khoản đã có ngày sinh từ dữ liệu đã lưu, giữ id/tên đăng nhập/lớp/lịch sử; tài khoản thiếu ngày sinh giữ mã cũ đến khi bổ sung. Thêm/Sửa xem trước theo ngày sinh, không cho gõ mã tùy ý. Dãy riêng mỗi trường, cấp số trong giao dịch; danh sách và xuất Excel lấy mã đã lưu. Excel nhận ngày dạng chữ hoặc kiểu ngày, tiếp nối dãy số của trường, giữ STT 1–1000 và ví dụ ở đầu. Chi tiết: `docs/MA_GIAO_VIEN.md`.

## Nhập giáo viên bằng bảng có lịch và mẫu theo tên trường — 09/11/2026

Theo lựa chọn giữ .xlsx: thêm bảng nhập trên web có lịch ngày sinh và Enter cuối dòng về ô Họ và tên dòng tiếp theo; STT/mã trên bảng web chỉ hiện sau Enter xác nhận dòng đủ thông tin; sửa dữ liệu cần xác nhận lại. File mẫu/đã điền được tải với tên file_mau_giao-vien_truong_<tên-trường>.xlsx, tên chính xác bắt buộc ở client và API preview/commit. Rút gọn hướng dẫn trong hộp nhập và dòng mô tả đầu bảng Excel, bỏ STT đánh sẵn 1–1000. Tải workbook không tạo tài khoản/gửi email; chỉ xác nhận nhập mới tạo tài khoản. Không đổi schema 056. Chi tiết: docs/MA_GIAO_VIEN.md.

## Học sinh dùng chung quy trình nhập với giáo viên — 09/11/2026

Mở rộng bảng nhập có lịch và Enter xác nhận sang Học sinh; bảy cột cùng bố cục giáo viên, email học sinh giữ tùy chọn. File đúng tên file_mau_hoc-sinh_truong_<tên-trường>.xlsx, kiểm tra ở client và API. Mã HS + viết tắt trường + năm nhập + ngày sinh + STT do máy chủ cấp trong giao dịch; migration 057 giữ dữ liệu và dãy số riêng giáo viên. Xem docs/MA_HOC_SINH.md.

## Học sinh làm như giáo viên: file Excel, bảng danh sách và biểu mẫu thêm người cùng một bố cục (09/11/2026)

Yêu cầu: "Học sinh làm tương tự cái tải file như bên giáo viên"; "xóa toàn bộ ảnh này không liên quan" (ô chọn năm học "2020-2021 · Đang hoạt động" ở trang Học sinh); "hình ảnh số 2 phải giống như trong excel" (biểu mẫu Thêm giáo viên có ô Mã giáo viên để trống và ô ngày dạng lịch). Sau lần tải thử file cũ (bố cục cũ: Mã học sinh, Họ và tên, Ngày sinh, Giới tính, Lớp, Email, Email phụ huynh) có yêu cầu thêm: dùng đúng form giống giáo viên, các cột như hàng tiêu đề của mẫu giáo viên, mã học sinh ghi "HS + trường viết tắt + năm + ngày sinh + STT", dòng "DANH SÁCH CỦA BẠN" nói rõ chỉ nhập các cột người dùng gõ, mã tự sinh, STT tự xuất hiện khi nhấn Enter.

- **File mẫu học sinh** (`GET /api/admin/students/template`, `AccountService.studentTemplate`) dựng bằng cùng bộ dựng `buildFormSheet` với mẫu giáo viên: logo Đông A, tên trường, ngày bắt đầu nhập (ngày tải mẫu), khối VÍ DỤ CÁCH ĐIỀN ở đầu (chỉ minh họa, không tạo tài khoản), rồi bảng nhập 1000 dòng. Bảy cột như giáo viên: **Số thứ tự, Mã học sinh, Họ và tên \*, Giới tính (chọn Nam/Nữ), SĐT, Email \*, Ngày tháng năm sinh \*** (ô ngày dd/mm/yyyy, chặn ngày sai). Không còn cột Lớp, Email phụ huynh, sheet "Danh sách lớp" và tham số `year_id` của mẫu (tham số cũ gửi lên vẫn được bỏ qua).
- **Mã học sinh** = `HS` + chữ cái đầu tên riêng của trường + hai số cuối năm tải mẫu + ngày sinh ddmmyyyy + STT 3 chữ số, ví dụ `HSNKKN2602042013001` (THCS Nam Kỳ Khởi Nghĩa, tải năm 2026, sinh 02/04/2013, STT 1). Có thêm `HS` ở đầu nên mã học sinh không bao giờ trùng mã giáo viên và hai bên có dãy số riêng. Khi tải lên, hệ thống tính lại mã từ chính công thức của mẫu (không chạy công thức tùy ý trong file). Mẫu ghi `HS = học sinh` trong dòng giải thích ví dụ.
- **Số thứ tự của học sinh là công thức** (`FormColumn.autoIndex`): ô trống cho đến khi dòng có họ tên, gõ xong họ tên và nhấn Enter thì số hiện (đếm các dòng đã có họ tên, kể cả khi có dòng trống ở giữa). Mẫu giáo viên của chủ dự án vẫn đánh sẵn 1–1000, không đổi. Danh sách xuất luôn đánh số sẵn.
- **Dòng ghi chú dưới khối ví dụ** của mẫu học sinh (`FormSheetSpec.entryNote`, như bên giáo viên): "Bạn chỉ nhập Họ và tên *, Giới tính, SĐT, Email *, Ngày tháng năm sinh *. Mã học sinh tự động sinh; Số thứ tự tự xuất hiện khi bạn nhấn Enter."
- **Email học sinh bắt buộc như giáo viên** (theo yêu cầu 09/11/2026, cột "Email \*"): mẫu Excel, nhập từ Excel (dòng thiếu email báo "Thiếu email") và biểu mẫu thêm học sinh đều bắt buộc, vì mật khẩu tạm được gửi vào email này. Đường API tạo tài khoản trực tiếp (`POST /api/admin/students`) và hộp sửa tài khoản vẫn cho học sinh chưa có email, để các tài khoản và luồng cũ không bị chặn.
- **Lớp và Email phụ huynh vẫn dùng được, chỉ không nằm trong mẫu mới**: xếp lớp ở trang Lớp học (chọn học sinh hoặc nhập Excel theo mã học sinh), Email phụ huynh sửa ở hộp sửa tài khoản học sinh. Phần nhập vẫn đọc hai cột này nếu file cũ hoặc file xuất còn giữ (xếp vào lớp của năm học đang hoạt động), nên các file học sinh đã tải trước đây vẫn nhập được.
- **File xuất danh sách học sinh** (`GET /api/admin/students/export`) có cùng bố cục: bảy cột như mẫu rồi Lớp, Khối, Trạng thái.
- **Sửa lỗi đọc mã trong file đã lưu bằng Excel thật** (`readSheet`, dùng chung cho giáo viên và học sinh): Excel gộp công thức điền xuống thành "công thức dùng chung", và ExcelJS dịch cả chữ `ME26` trong dấu nháy như địa chỉ ô nên mã ở dòng thứ hai trở đi thành `ME28...`. Chỉ xảy ra khi tiền tố trông như địa chỉ ô (viết tắt trường tối đa 3 chữ cái, hoặc `HS` + 1 chữ cái ở học sinh). Nay đọc công thức và số dòng từ ô gốc. Bài kiểm thử học sinh (`HSA26`) dựng lại đúng dạng file đó và đỏ (`HSA28...`) khi bỏ bản sửa; bộ nhập giáo viên của chủ dự án đã tự tính lại mã từ bộ đếm của trường nên lỗi này không còn ảnh hưởng giáo viên, bài giáo viên chỉ bảo đảm file công thức dùng chung vẫn đọc đúng.
- **Trang Học sinh** (`SchoolPeople.tsx`): bỏ ô chọn năm học; danh sách lớp và bộ lọc lớp theo năm học đang hoạt động của trường. Bảng có các cột Số thứ tự (nối tiếp qua các trang), Mã học sinh, Họ và tên, Giới tính, SĐT, Email, Ngày tháng năm sinh, rồi Lớp, Khối, Trạng thái (tỉ lệ cột chỉnh để mã dài không xuống dòng và nhãn "Chưa đổi mật khẩu" không bị cắt ở 1280 và 1536 px); thẻ trên điện thoại hiện cùng các dòng. Thanh chuyển trang và số dòng 5-10-25-30-50 giữ nguyên. Lời nhắc ở hộp Nhập từ Excel nêu năm cột người dùng nhập.
- **Biểu mẫu thêm giáo viên và thêm học sinh giống Excel**: các ô theo đúng thứ tự cột của Excel; hai ô đầu là Số thứ tự và Mã giáo viên/học sinh, nền xám, chỉ đọc, trống kèm gợi ý "Tự hiện khi chọn ngày sinh", rồi tự hiện khi chọn ngày sinh (dùng chung điểm xem trước `GET /api/admin/registration-code/:kind?birth_date=` của chủ dự án, `RegistrationCode` có thêm `showSerial`; mã học sinh có `HS` ở đầu). Biểu mẫu học sinh gồm Họ và tên, Giới tính, SĐT, Email, Ngày tháng năm sinh (họ tên, email và ngày sinh bắt buộc), không còn ô Lớp và Email phụ huynh. Số thứ tự học sinh là số kế tiếp chưa dùng của cùng ngày sinh trong trường. Biểu mẫu không gửi mã: máy chủ cấp mã chính thức lúc tạo (`AccountService.studentCode`, trong cùng giao dịch và khóa chung với lúc tạo giáo viên) nên hai người cùng thêm không trùng mã; xem trước không giữ chỗ. Học sinh nhập từ file không có công thức mã mà có ngày sinh cũng được cấp mã theo cùng quy tắc (trước đây là dãy HS00000001). Ô chọn ngày vẫn là lịch của trình duyệt (file Excel không có ô lịch thật). Biểu mẫu thêm lớp vẫn dùng mã theo dãy máy chủ cấp (LH). Phần giáo viên (mã theo bộ đếm của trường, migration 056, bảng nhập có lịch, ép tên file) giữ nguyên của chủ dự án; không thêm migration cho học sinh.
- Kiểm thử: `backend/test/student_excel.spec.ts` viết lại (mẫu và khối ví dụ, nhập hàng loạt, file cũ có cột Lớp, file lưu bằng Excel, xuất, xem trước mã theo vai trò), `teacher_excel.spec.ts` thêm bài công thức dùng chung, `sprint2.spec.ts` cập nhật tiêu đề mẫu và xuất; giao diện sửa `teacher-excel.test.cjs`, `admin-shell.test.cjs` (119 bài đạt). Chạy thật trên Chrome với PostgreSQL tạm: trang Học sinh không còn ô năm học, đúng 10 cột; biểu mẫu học sinh có bảy ô theo thứ tự Excel, STT hiện 2 khi đã có mã cùng ngày sinh, mã lưu trong CSDL bằng mã đã hiện; điện thoại 390 không cuộn ngang. Mở bằng Excel thật (COM): trước khi gõ STT và mã trống; gõ họ tên thì STT hiện; gõ thêm ngày sinh thì mã hiện; dòng trống ở giữa vẫn trống và dòng có tên kế tiếp có STT 2; ô Giới tính và Ngày có kiểm tra dữ liệu, tiêu đề cố định; file Excel lưu lại tải lên xem trước và lưu đúng mã, SĐT, email.


## Chốt yêu cầu nhập ngay trong Microsoft Excel Windows — 09/11/2026

Yêu cầu mới nhất thay lựa chọn bảng web ở các mục trước: bỏ nút Nhập trên bảng và màn nhập tương ứng ở cả giáo viên/học sinh. Tải mẫu .xlsm có lịch VBA cục bộ; bấm ô Ngày tháng năm sinh mở lịch tháng/năm, nhấn Enter ở ngày sinh xác nhận dòng mới hiện STT/mã và về Họ tên dòng kế tiếp. Dòng trống không hiện dãy 1–1000. Sửa thông tin hủy xác nhận để người nhập xác nhận lại. Không yêu cầu thay cài đặt bảo mật macro toàn cục.

Tên mẫu là file_mau_giao-vien_truong_<tên-trường>.xlsm và file_mau_hoc-sinh_truong_<tên-trường>.xlsm; vẫn nhận bản .xlsx cũ cùng tên chính xác. Máy chủ chỉ đọc dữ liệu, không chạy VBA của file tải lên. Mẫu Excel và bảng danh sách có cùng bảy cột chính; email học sinh giữ tùy chọn theo quy trình hiện có. Bộ đếm học sinh được chuyển vào PostgreSQL qua migration 057, giữ id/username/lớp/tiến độ và mã giáo viên. Các mô tả cũ về STT đánh sẵn, bảng web hoặc STT theo từng ngày sinh ở trên đã được thay bằng quyết định này.

Đã kiểm tra bằng Microsoft Excel 16 trên Windows với hai file giả lập: lịch ghi ngày kiểu Date, STT/mã trống trước Enter, Enter chuyển về C dòng kế tiếp, sửa dòng hủy xác nhận, lưu và đọc lại bằng bộ nhập API. Theo yêu cầu tiếp 10/11, thêm biểu tượng lịch cạnh ô ngày sinh, đi theo dòng đang nhập; kiểm tra nút mở lịch thật, đủ bảy cột ngày và không cắt nút ở mức phóng màn hình Windows hiện tại. Kiểm tra PostgreSQL tạm nâng 056→057 và tám bộ liên quan đạt 87/87 trước gộp với 578dfd6; sau gộp bảy bộ đạt và sprint1 đạt 25/25 khi chạy lại sau timeout khởi tạo. Frontend 122/122 đạt, typecheck/build sạch. Trạng thái triển khai mới sẽ được ghi sau khi kiểm tra bản gộp. Chi tiết: docs/MA_GIAO_VIEN.md, docs/MA_HOC_SINH.md và backend/assets/excel-entry/README.md.

## Mẫu giáo viên/học sinh không macro, dùng lịch Excel web (10/11/2026)

Yêu cầu mới nhất: không dùng macro; người dùng chọn Excel trên web để chọn ngày sinh. Mẫu tải mới đổi về `file_mau_giao-vien_truong_<tên-trường>.xlsx` và `file_mau_hoc-sinh_truong_<tên-trường>.xlsx`, không có VBA/ActiveX. STT/mã dùng công thức, không hiện ở dòng trống hoặc chưa đủ thông tin. Enter lưu nội dung ô để Excel tự tính; không hứa đổi hành vi Enter để nhảy về Họ tên. Email học sinh vẫn tùy chọn, giáo viên vẫn bắt buộc.

Lịch: tải mẫu lên OneDrive, mở bằng Excel trên web, bấm đúp ô ngày sinh đã định dạng `dd/mm/yyyy` để chọn ngày; tải bản .xlsx đã điền về để import đúng tên. Không có bảng nhập web và không yêu cầu giảm bảo mật Office. Định dạng ngày/validation không tạo lịch bật lên trong Excel Windows. Vẫn đọc .xlsm cũ đúng tên trường, không thực thi VBA tải lên. API/phạm vi trường, quy tắc mã và bộ đếm 056–057 giữ nguyên, không có migration mới.

Kiểm tra cục bộ: 5 bộ backend liên quan đạt 28/28 với PostgreSQL tạm; frontend 124/124, typecheck hai phía và build đạt. Microsoft Excel Windows riêng với macro tắt: công thức tự tính khi nhập đủ dữ liệu, dòng trống/thiếu dữ liệu không hiện số, sửa/xóa ngày sinh cập nhật mã, mã nối tiếp bộ đếm; lưu lại và đọc bằng bộ nhập API đều đúng. Đã render/xem hai mẫu. Chưa thử trực tiếp lịch trong Excel web vì kết nối trình duyệt không khả dụng; mô tả theo hướng dẫn Microsoft, không coi kiểm tra Excel Windows là bằng chứng lịch trên web. CI nền `9886284` còn 5 lỗi AI/analytics đã có trước thay đổi này (không sửa/ẩn chúng).

## Lịch Vertex42 trong mẫu Excel máy tính, không VBA (10/11/2026)

Người dùng đổi lựa chọn sang Excel máy tính và đồng ý dùng Mini Calendar and Date Picker của Vertex42, biết quyền đọc/sửa workbook và Internet. `calendar-addin.ts` nhúng tham chiếu chính thức Office Store `wa102957665` qua Content Web Extension trong hai mẫu .xlsx. Lịch đặt H1 cạnh bảng; chọn ô ngày sinh G12/G dòng tương ứng rồi chọn ngày. Excel giữ xác nhận tiện ích lần đầu; không cài sideload, không hạ bảo mật hoặc tự chấp thuận quyền. Không chép JS/HTML/token/snapshot từ file nhà phát hành, không có VBA/ActiveX. STT/mã giữ công thức, tên file và bộ đếm hiện tại; không có migration mới. Xem docs/LICH_EXCEL.md.

Kiểm tra: bốn bộ backend liên quan đạt 24/24 với PostgreSQL tạm; mẫu có/không logo giữ dữ liệu/công thức, đúng relationship tới Office Store, API nhập lại được. Open XML SDK 3.3.0 không thấy lỗi cấu trúc phát sinh so với mẫu nền (8 lỗi có sẵn ở cả trước/sau). Typecheck/build hai phía đạt; các bài giao diện Excel liên quan đạt 9/9. Kết nối Windows Computer Use vẫn báo native pipe unavailable và không có phiên Excel connector, nên chưa xác minh lịch tương tác trong tài khoản Excel người dùng; không mô tả là đã cài/đã chấp thuận trên máy. Thay lựa chọn Excel web ở mục trước.

## Tài khoản quản trị viên trường theo quy ước, gửi thư thông tin (10/11/2026)

Yêu cầu: quản trị tổng tạo tài khoản cho quản trị viên trường thì email bắt buộc vì hệ thống gửi tên đăng nhập và mật khẩu vào đó; tên đăng nhập và mật khẩu theo quy ước thay cho tên tự sinh và mật khẩu ngẫu nhiên.

- **Tên đăng nhập** = `QLY` + chữ viết tắt của tên trường (như mã giáo viên: bỏ cấp học và dấu, `Giồng Ông Tố` → `GOT`, `Phú Mỹ` → `PM`) + **tên** người quản lý + **4 số cuối của số điện thoại**. Ví dụ `QLYGOTAN6720`. "Tên" là từ cuối của họ tên, viết hoa, bỏ dấu (`Nguyễn Hoài An` → `AN`, `Trần Văn Đức` → `DUC`). Ví dụ của yêu cầu không có phần khu vực nên không ghép khu vực. Trùng tên đăng nhập (cùng trường, cùng tên và 4 số cuối) thì thêm số 2, 3, ... phía sau.
- **Mật khẩu** = `DongA` + ngày sinh `ddmmyyyy` + `@` + tên. Ví dụ `DongA06042005@AN`. Tài khoản vẫn bị buộc đổi mật khẩu ở lần đăng nhập đầu (chưa đổi thì mọi chức năng khác trả 403). Mật khẩu này suy ra được từ họ tên và ngày sinh, nên chỉ an toàn nhờ gửi riêng vào email và buộc đổi ngay lần đầu; nên bảo người dùng đăng nhập đổi mật khẩu sớm.
- **Thư**: gửi vào email đã nhập (bắt buộc), ghi tên đăng nhập chữ hoa như ví dụ và mật khẩu. Tên đăng nhập lưu chữ thường; đăng nhập không phân biệt hoa thường nên `QLYGOTAN6720` và `qlygotan6720` như nhau. Hộp thông tin sau khi tạo cũng hiện chữ hoa.
- **Hai nơi tạo**: hộp "Tạo tài khoản quản trị" ở trang Người dùng (`POST /api/admin/users`, vai trò quản trị viên trường: điện thoại đúng 10 chữ số và ngày sinh hợp lệ là bắt buộc, thiếu hoặc sai thì 422) và "Thêm trường" (quản trị viên đầu tiên; giao diện bắt buộc điện thoại và ngày sinh, API cũ không khai cả hai vẫn nhận và giữ mật khẩu ngẫu nhiên, chỉ khai một trong hai thì 422). Quản trị tổng (không thuộc trường) giữ mật khẩu tạm ngẫu nhiên như trước.
- Mã: `schoolAdminCredentials` và `managerGivenName` (`school.service.ts`), `DatabaseService.uniqueUsernameFrom`; DTO thêm `birth_date`. Không có migration (cột `birth_date` và `phone` đã có).
- Kiểm thử: `school_admin_account.spec.ts` (ví dụ `QLYGOTAN6720`, `DongA06042005@AN`, thư, đăng nhập chữ hoa và buộc đổi mật khẩu, trùng tên đăng nhập, chữ Đ, các trường hợp thiếu hoặc sai); `sprint1.spec.ts` và `account_delete.spec.ts` cập nhật dữ liệu tạo quản trị viên trường; giao diện thêm một bài trong `admin-shell.test.cjs` (124 bài đạt). Chạy thật trên Chrome với PostgreSQL tạm: hộp báo thiếu điện thoại và ngày sinh, tạo xong hiện `QLYGOTAN6720` và `DongA06042005@AN`, cơ sở dữ liệu lưu ngày sinh, điện thoại và cờ đổi mật khẩu; điện thoại 390 không cuộn ngang.

## Số điện thoại đúng 10 chữ số cho quản trị tổng, quản trị trường, giáo viên và học sinh (10/11/2026)

Yêu cầu: giới hạn số điện thoại 10 số, có cảnh báo ở ô nhập, áp dụng cho cả bốn vai trò.

- **Quy tắc**: đúng 10 chữ số, không dấu cách hay ký hiệu (`0901234567`). Điện thoại liên hệ của trường (`contact_phone`) không thuộc bốn vai trò nên không bị giới hạn.
- **Máy chủ** (`PHONE = /^[0-9]{10}$/`, lời báo "Số điện thoại gồm đúng 10 chữ số", 422): tạo và sửa quản trị viên (`POST /api/admin/users`), quản trị viên đầu tiên khi Thêm trường, giáo viên và học sinh (tạo, sửa, bảng nhập của giáo viên), sửa tài khoản (`PATCH /api/admin/users/:id`), hồ sơ cá nhân (`PATCH /api/auth/profile`, cho giáo viên, quản trị trường, quản trị tổng) và từng dòng khi nhập Excel (báo lỗi đúng dòng). Quản trị viên trường cần đủ 10 chữ số vì 4 số cuối ghép tên đăng nhập. Không có migration và không sửa dữ liệu cũ: số đã lưu theo dạng khác (có dấu cách, dấu gạch) giữ nguyên cho đến khi người dùng sửa.
- **Mẫu Excel giáo viên và học sinh**: ô SĐT là ô văn bản có kiểm tra độ dài đúng 10 ký tự (gõ sai bị chặn ngay trong ô, kèm gợi ý "Nhập đúng 10 chữ số, ví dụ 0901234567"); hướng dẫn ghi "SĐT gồm đúng 10 chữ số, giữ số 0 đầu".
- **Giao diện** (`lib/phone.ts`, `PhoneField` trong `ui.tsx`, loại ô `phone` trong `FormSheet`): ô chỉ nhận chữ số, tối đa 10; dán `0901 234 567` hoặc `+84…` thì lấy dãy chữ số; gõ hoặc dán thừa thì bỏ phần thừa và báo "Số điện thoại chỉ gồm 10 chữ số; phần thừa đã bị bỏ."; chưa đủ thì báo đỏ "Số điện thoại gồm đúng 10 chữ số (đang có N)."; lưu với số sai bị chặn. Số cũ có dấu cách mà đủ 10 chữ số được làm sạch khi mở hộp sửa; số lạ giữ nguyên kèm cảnh báo để người dùng tự sửa, không tự cắt cụt. Áp dụng ở: thêm giáo viên và học sinh, sửa tài khoản (mọi vai trò), Tạo tài khoản quản trị, quản trị viên đầu tiên của Thêm trường và hồ sơ cá nhân.
- Kiểm thử: `phone_rule.spec.ts` (mọi đường vào, hồ sơ, nhập Excel, ô trong mẫu, điện thoại liên hệ của trường không bị giới hạn); các bộ cũ đổi số mẫu có dấu cách về 10 chữ số; giao diện `phone.test.cjs` mới và `admin-shell.test.cjs` cập nhật (127 bài đạt). Chạy thật trên Chrome với PostgreSQL tạm: gõ 9 số hiện cảnh báo, dán `abc 0901-234 567` ra `0901234567`, dán 12 chữ số bị cắt kèm cảnh báo, lưu với 5 số bị chặn, đủ 10 số tạo được `QLYGOTAN6720`; điện thoại 390 không cuộn ngang.

## Quên mật khẩu tách bước: nhập mã xong mới đổi mật khẩu (10/11/2026)

Yêu cầu: ở màn đăng nhập, bấm Quên mật khẩu rồi nhận mã xác thực qua email thì chỉ hiện ô nhập mã; nhập đúng mã xong mới hiện ô mật khẩu mới và nhập lại mật khẩu. Áp dụng cho quản trị tổng, quản trị trường, giáo viên và học sinh.

- **Ba bước**: (1) nhập tên đăng nhập/email để nhận mã 6 chữ số (hiệu lực 5 phút, giữ nguyên giới hạn 3 lần xin mã mỗi 15 phút); (2) **Xác nhận mã**: chỉ có ô mã, nút "Xác nhận mã" và "Gửi lại mã"; mã sai báo lỗi và vẫn ở bước này; (3) chỉ khi mã đúng mới hiện **Mật khẩu mới** và **Nhập lại mật khẩu mới** (nhập lại không khớp thì báo, chưa gửi lên máy chủ), nút "Lưu mật khẩu".
- **Máy chủ** (không có migration, dùng lại bảng `app_password_resets`): `POST /api/auth/verify-reset-code {identifier, otp}` kiểm tra mã như trước (sai quá 5 lần thì mã bị vô hiệu) nhưng chưa đánh dấu đã dùng, trả `{reset_token, expires_in: 600}`. Phiếu là JWT mục đích `pwreset` gắn với đúng dòng mã đã xác nhận, hiệu lực 10 phút, **không dùng được làm phiên đăng nhập**. `POST /api/auth/reset-password {reset_token, new_password}` kiểm tra phiếu, dùng mã (một lần) rồi đổi mật khẩu; yêu cầu mã mới làm phiếu cũ mất hiệu lực. Mật khẩu yếu bị từ chối (422) mà phiếu vẫn còn dùng được để nhập lại. Cách cũ một bước `{identifier, otp, new_password}` vẫn được nhận cho tab đã mở trước khi cập nhật; giao diện không còn gọi cách này.
- **Giao diện**: `ForgotPasswordSheet` (`components/auth.tsx`, dùng cho giáo viên, học sinh, quản trị trường ở đường dẫn của trường) có ba bước `ask` / `code` / `password`; trang quản trị tổng (`AdminLogin.tsx`) tách `CodeForm` (nút `reset-verify`) và `NewPasswordForm` (nút `reset-submit`). Phiếu hết hạn hoặc đã dùng thì hiện lời báo và nút "Yêu cầu mã mới". Hàm API: `verifyResetCode`, `resetPasswordWithTicket` (`api/authApi.ts`).
- **Kiểm thử**: `sprint1.spec.ts` (mã sai, phiếu giả, thiếu trường, phiếu không phải phiên đăng nhập, mật khẩu yếu giữ phiếu, phiếu và mã dùng một lần, mã mới làm phiếu cũ hết hiệu lực, sai 5 lần, tài khoản không tồn tại, cách cũ còn chạy); `forgot-password-steps.test.cjs` và `admin-auth.test.cjs` (ô mật khẩu chỉ nằm ở bước cuối, hai hàm API); `school-navigation.browser.cjs` cập nhật theo bước mới. Chrome thật với backend và PostgreSQL tạm: cả quản trị tổng lẫn quản trị trường đi đủ ba bước, mã sai không mở ô mật khẩu, đăng nhập được bằng mật khẩu mới; màn hình 390px không cuộn ngang.

## Sửa năm test AI đỏ trên CI: trả lại đúng đặc tả Tiểu Tướng (10/11/2026)

Job backend của CI đỏ vì 5 test (`ai.spec.ts` ×4, `analytics.spec.ts` ×1). Nguyên nhân thật, không phải do test sai:

- **Chặn câu ngoài phạm vi bị nới**: `respond()` dùng ngưỡng cố định `coverage >= 0.1 || score >= 0.04` thay cho cài đặt "Ngưỡng liên quan tối thiểu" (`min_score`, mặc định 0.4) của quản trị tổng. Câu "Cristiano Ronaldo ghi bao nhiêu bàn…" lọt vào phạm vi và được trích dẫn Lê Phụ Trần; Playground và thống kê AI (số câu từ chối, token) sai theo. Đã trả về `coverage >= min_score || cos >= 0.5`: quản trị muốn nới thì chỉnh ô ngưỡng trong trang Cấu hình AI.
- **Nhập vai khi chưa nối mô hình**: đặc tả yêu cầu từ chối với lý do `not_configured` ("cần bật mô hình AI"). Bản trước trả lời giả vai "Ta là …" bằng tư liệu trích sẵn. Đã trả về từ chối như đặc tả; giao diện đã có sẵn chip "Chưa bật mô hình" cho lý do này.
- **Quyền chế độ hỏi đáp chỉ áp dụng khi chạy kiểm thử**: `ask()` có `!process.env.JEST_WORKER_ID ? ['tutor','roleplay','teacher'] : MODES_BY_ROLE[...]`, nghĩa là ở môi trường thật mọi vai trò dùng được mọi chế độ (học sinh hỏi bằng chế độ giáo viên, giáo viên nhập vai) mà test không thấy. Đã dùng `MODES_BY_ROLE[user.role]` ở mọi môi trường; test mới `mã AI không rẽ nhánh theo môi trường kiểm thử…` chặn việc quay lại.
- **Test khóa API**: sau migration 039 bảng `hk_ai_settings` có một dòng cho mỗi vùng làm việc (khóa chính `(workspace_key, id)`), nên câu `WHERE id = 1` trong test có thể trúng dòng của trường; test đổi thành `WHERE id = 1 AND school_id IS NULL`. Mã không đổi.

Cầu nối Python (`bridge_cli.py`) giữ nguyên, vẫn chỉ chạy ngoài môi trường kiểm thử và chưa có test; cần quyết định riêng nếu muốn đưa vào kiểm thử tự động.

## Quên mật khẩu không mất tiến độ khi tab bị tải lại (11/11/2026)

Lỗi người dùng báo: đã nhận mã xác thực, sang tab khác (hộp thư) rồi quay lại thì màn quên mật khẩu mất, phải làm lại từ đầu; áp dụng cả quản trị tổng, quản trị trường, giáo viên và học sinh.

- **Tái hiện bằng Chrome thật** (backend và PostgreSQL tạm): chỉ riêng việc rời tab rồi quay lại (sự kiện `visibilitychange`) không làm mất gì, nhưng **tải lại trang** (F5, trình duyệt giải phóng tab nền khi thiếu bộ nhớ, tab cũ bị tải lại sau lần triển khai mới) đưa về màn đăng nhập trắng ở cả bước nhập mã lẫn bước mật khẩu mới. Đó là nguyên nhân người dùng gặp.
- **Sửa** (`lib/forgot-progress.ts`): tiến độ giữ trong `sessionStorage` của tab (chỉ web, theo từng cổng: `admin:<cổng>` và `school:<mã trường>`). Sau khi gửi mã lưu bước "nhập mã" (sống 5 phút như mã OTP); sau khi mã đúng lưu bước "mật khẩu mới" kèm phiếu (sống 10 phút như phiếu). Tải lại thì hộp mở lại đúng bước (`ForgotPasswordSheet` trong `auth.tsx`; `AdminLogin.tsx` cho quản trị tổng). Hết hạn, bản ghi hỏng hoặc của cổng khác thì bỏ.
- **Xóa tiến độ** khi đặt mật khẩu xong, bấm Đóng, "Gửi lại mã"/"Yêu cầu mã mới", quay về đăng nhập, hoặc phiếu bị từ chối (hết hạn, đã dùng).
- **Không lưu** mã OTP hay mật khẩu người dùng gõ (hàm lưu chỉ lấy cổng, bước, tên tài khoản, phiếu, giờ); trên ứng dụng di động (không có `sessionStorage`) tính năng tự tắt. Phiếu đổi mật khẩu nằm trong `sessionStorage` của tab: cùng mức rủi ro với token phiên của ứng dụng (đang ở localStorage), nhưng sống tối đa 10 phút, dùng một lần và mất khi đóng tab.
- **Kiểm thử**: `forgot-progress.test.cjs` (logic thật với sessionStorage giả: hạn 5/10 phút, bản hỏng, thiếu phiếu, không lưu OTP/mật khẩu, trình duyệt chặn lưu trữ; nối vào hai giao diện), `forgot-password-steps.test.cjs` cập nhật. Chrome thật: tải lại ở bước nhập mã và bước mật khẩu đều mở lại đúng bước, xong hoặc đóng rồi tải lại thì không mở lại, quản trị tổng và đường dẫn trường đều đạt.

## Xác thực hai lớp: nút "Gửi lại mã" khi mã email hết hạn (11/11/2026)

Yêu cầu: ở màn "Xác thực hai lớp" của trang Admin, khi mã đã quá hạn thì có nút bấm gửi lại mã. Mã gửi qua email sống 5 phút (phiếu thử thách của lần nhập mật khẩu cũng 5 phút), trước đây hết hạn là phải bấm Quay lại và gõ lại cả tên đăng nhập lẫn mật khẩu.

- **Giao diện**: từ lúc có màn nhập mã đến hết `expires_in` giây (5 phút) chưa có gì đổi; qua đó hiện biểu ngữ "Mã gửi qua email đã hết hạn (quá 5 phút)" và nút **Gửi lại mã** cạnh Xác nhận và Quay lại. Bấm thì nhận phiếu mới và thư mới, ô mã được xóa, hiện "Đã gửi mã mới tới email của tài khoản", nút ẩn đi đến lần hết hạn kế tiếp. Chỉ có với tài khoản dùng mã qua email (ứng dụng xác thực không có mã để gửi). Mã dự phòng không hết hạn nên Xác nhận vẫn dùng được. Áp dụng cả trang quản trị tổng (`AdminLogin.tsx`) và trang đăng nhập theo trường của quản trị trường (`school-login.tsx`). Hook `hooks/use-expired.ts` tính theo đồng hồ thật và kiểm tra lại khi tab hiện lên, nên tab nền bị trình duyệt làm chậm bộ đếm vẫn hiện nút ngay lúc quay lại từ hộp thư.
- **Máy chủ** (không có migration): `POST /api/auth/2fa/resend {challenge, portal}`. Phiếu cũ vẫn phải có chữ ký đúng, đúng cổng, dấu vân tay mật khẩu còn khớp; hết hạn 5 phút được chấp nhận thêm **30 phút** (quá nữa phải đăng nhập lại bằng mật khẩu). Trả phiếu mới 5 phút và gửi mã mới; vẫn bị giãn 30 giây giữa hai lần gửi (bấm liên tiếp không gửi thêm thư); bộ đếm nhập sai theo tài khoản (khóa sau 5 lần, 15 phút) không bị đặt lại, và mã mới cũng chỉ cho 5 lần thử. Tài khoản dùng ứng dụng xác thực nhận 400. Phiếu quá 5 phút vẫn không dùng được để xác thực (`2fa/verify` kiểm tra hạn như cũ).
- **Kiểm thử**: `platform.spec.ts` (phiếu giả, sai cổng, thiếu phiếu, gửi lại có thư mới, bấm liên tiếp, phiếu quá hạn 10 và 31 phút, mã hết hạn rồi gửi lại, mã cũ hỏng, mã mới vào được, ứng dụng xác thực nhận 400); frontend `two-factor-resend.test.cjs` (hook đếm hạn với React và đồng hồ giả, hàm API, nối vào hai giao diện) và `admin-auth.test.cjs`.

## Bảng Giáo viên và Học sinh: mã không rớt dòng, hai bảng đều cột (11/11/2026)

Lỗi người dùng báo (ảnh chụp trang quản trị trường): ở bảng Giáo viên mã `GOT2609102000002` và ở bảng Học sinh mã `HSGOT2612122008001` bị rớt thành hai dòng, các cột của hai bảng lệch nhau.

- **Nguyên nhân**: `DataTable` chia cột chỉ theo tỉ lệ `flex`; cột mã của bảng Giáo viên chỉ có flex 1 (khoảng 82–90px) và của bảng Học sinh 1,9 (118–130px), đều hẹp hơn độ dài mã một dòng (140px cho 18 ký tự, 166px cho 20 ký tự). Hai bảng còn có tổng tỉ lệ khác nhau (11,7 và 14,7) nên cùng một cột nằm lệch nhau tới khoảng 100px (cột ngày sinh).
- **Sửa**: `Column.minWidth` mới trong `kit.tsx` (độ rộng tối thiểu, mặc định 0 nên mọi bảng khác không đổi). `SchoolPeople.tsx`: cột mã `CODE_MIN_WIDTH = 168` (đủ mã 20 ký tự khi tên trường viết tắt dài) và chữ `numberOfLines={1}`; bảy cột đầu của hai bảng (Số thứ tự, Mã, Họ và tên, Giới tính, SĐT, Email, Ngày tháng năm sinh) dùng cùng flex và cùng độ rộng tối thiểu, phần cuối của mỗi bảng cộng đủ 4,2 để tổng tỉ lệ cùng là 13,8: cột "Họ và tên" trùng vị trí hẳn, các cột sau lệch tối đa khoảng 10px (do bảng Học sinh có hai khoảng cách cột nhiều hơn).
- **Nhãn trạng thái**: `StatusChip` trước đây một dòng và tràn ra mép bảng ("Chưa đổi mật khẩu" bị cắt thành "Chưa đổi mậ"); nay xuống dòng trong khung của ô (`Chip` có thêm `wrap`, chỉ khi chật mới đổi, nơi khác giữ nguyên một dòng). Bảng Học sinh chia lại nhóm cột cuối (Lớp 1,2; Trạng thái 1,3, tối thiểu 88px).
- **Kiểm thử**: `people-table.test.cjs` (cột mã có độ rộng tối thiểu và một dòng, cột chung của hai bảng bằng nhau, tổng tỉ lệ 13,8, `minWidth` áp dụng ở tiêu đề và ô, nhãn trạng thái xuống dòng). Chrome thật với dữ liệu như ảnh (trường Giồng Ông Tố, một giáo viên, một học sinh, thêm hai dòng khác) ở 1534, 1917 và 1280px: mã một dòng và không bị cắt, trang không cuộn ngang, nhãn trạng thái hiện đủ.

## Bảng Giáo viên và Học sinh chia đều: mọi cột rộng bằng nhau (11/11/2026)

Yêu cầu tiếp: sau khi mã không còn rớt dòng, người dùng vẫn thấy các cột chưa đều và chọn kiểu **chia đều, mọi cột rộng bằng nhau** cho cả hai bảng (thay cách chia theo tỉ lệ `flex` ở mục trước).

- **DataTable `equal`** (`kit.tsx`): mọi cột cùng hệ số giãn, độ rộng cơ sở 0px và cùng độ rộng tối thiểu `EQUAL_COLUMN_MIN = 112`; khoảng cách cột 6px, lề 10px. Chiều rộng bảng là số cố định = lớn hơn của (khung chứa đo bằng `onLayout`, tổng mức tối thiểu); bảng nằm trong khung cuộn ngang nên màn hẹp hơn thì cuộn ngang thay vì bóp chữ. Không để trình duyệt tự suy chiều rộng từ độ dài chữ trong ô, vì như vậy bảng phình rộng hơn khung (đã thử và đo: 1146px so với khung 1086px). Bảng thường (không `equal`) giữ nguyên, kể cả `flex` và `minWidth` của từng cột.
- **Mã một dòng**: `lib/code-font.ts` tính cỡ chữ theo độ rộng của ô (tối đa 13, tối thiểu 10; mã 18 ký tự ở cỡ 10 rộng khoảng 108px, vừa cột hẹp nhất), `CodeText` trong `SchoolPeople.tsx` đo ô bằng `onLayout`. Email dài còn tới ba dòng trong cột hẹp.
- **Kết quả đo trên Chrome thật** (trường Giồng Ông Tố, hai giáo viên, hai học sinh; 1534, 1917 và 1280px): bước giữa các tiêu đề cột đều nhau (119px ở bảng Giáo viên, 118px ở bảng Học sinh), mã một dòng không bị cắt. Chiều ngang của nội dung trang quản trị tối đa khoảng 1086px nên: bảng Giáo viên (9 cột, tối thiểu 1076px) vừa khít từ khoảng 1534px trở lên, hẹp hơn thì cuộn ngang; bảng Học sinh (11 cột, tối thiểu 1312px) cuộn ngang khoảng 226px ở mọi độ rộng màn, hai cột cuối (Đăng nhập cuối, Trạng thái) nằm ngoài khung nhìn cho đến khi cuộn.
- **Cách giảm cuộn ở bảng Học sinh nếu cần** (chưa làm, cần quyết định): gộp Khối vào cột Lớp và bỏ cột Đăng nhập cuối để bảng Học sinh có 9 cột giống hệt bảng Giáo viên.
- **Kiểm thử**: `people-table.test.cjs` (hàm cỡ chữ mã chạy thật; công thức độ rộng cột dùng chung cho tiêu đề và ô; chiều rộng cố định từ `onLayout`; hai bảng dùng `equal`, không còn đặt độ rộng riêng từng cột; nhãn trạng thái xuống dòng).

## Bảng Giáo viên/Học sinh gọn kiểu web hiện đại, hộp nhập và hướng dẫn Excel ngắn gọn (11/11/2026)

Yêu cầu: (1) hộp "Nhập danh sách" chỉ ghi tải file mẫu rồi nhập file, chỉ nhận Excel, không nói cách dùng công cụ; (2) hướng dẫn trong file Excel giáo viên/học sinh ngắn gọn, không nói về Vertex42; (3) hai bảng thẳng hàng, đẹp theo phong cách các trang quản trị hiện nay, chữ Manrope; bảng Học sinh bỏ cuộn ngang và bỏ cột Đăng nhập cuối. Thay cho cách chia đều ở mục trước.

- **Hộp nhập** (`TeacherImportSheet.tsx`, `lib/upload-rules.ts`): "Tải file mẫu, điền danh sách rồi chọn file để nhập." và "Chỉ nhận file Excel." Kiểm tra tên file mẫu, dung lượng và loại file vẫn như cũ (báo lỗi cụ thể khi chọn sai).
- **File Excel** (`account.service.ts`): sheet Hướng dẫn còn 5 dòng (cách điền, STT/mã tự hiện, công thức mã kèm ví dụ theo đúng trường đang tải, quy định ngày sinh/SĐT/email, giữ nguyên tên file và giới hạn 1000 người); bỏ toàn bộ đoạn về tiện ích lịch, Office Store, Trust add-in, Calculation Options, macro. Lời nhắc ở ô ngày sinh chỉ còn định dạng và ví dụ. Ô thay thế của tiện ích lịch (hiện khi lịch không tải được, ví dụ mở bằng WPS) đổi thành "Lịch chọn ngày sinh". Lịch Vertex42 vẫn được đính kèm như trước.
- **Bảng** (`SchoolPeople.tsx`, `kit.tsx`): bỏ chế độ chia đều và khung cuộn ngang. `Column.width` (độ rộng ưu tiên, bảng hẹp thì mọi cột cùng co theo tỉ lệ) và `Column.grow` (Họ và tên, Email, Lớp nhận phần rộng thừa); bảy cột đầu của hai bảng có cùng độ rộng. Mỗi ô một dòng, dài thì hiện dấu …: họ tên đậm và tên đăng nhập nhạt bên dưới, số thứ tự/mã/SĐT/ngày sinh dùng chữ số đều cột (`tabular-nums`), trạng thái dạng chấm màu + chữ (`StatusDot`) thay cho nhãn có viền. Mức tối thiểu để không mất chữ: Số thứ tự 58, mã 116 (mã tự co chữ 13 xuống 10), SĐT 84, ngày sinh 76, trạng thái của học sinh 140 ("Chưa đổi mật khẩu"), lớp của học sinh 116 ("6A5 (2025-2026)"). Hàng bấm được sáng nhẹ khi rê chuột (mọi bảng). Toàn bộ chữ là Manrope như phần còn lại của ứng dụng.
- **Kiểm thử**: `people-table.test.cjs` viết lại; `member-excel`, `teacher-excel` (frontend) và `teacher_excel.spec`, `student_excel.spec` (backend: hướng dẫn ngắn, không nhắc Vertex42/macro, ví dụ mã đúng trường) cập nhật. Chrome thật với dữ liệu như ảnh người dùng ở 1534, 1917 và 1280px: không cuộn ngang, không còn cột Đăng nhập cuối, các hàng cao bằng nhau, hai hộp nhập hiện đúng câu mới.

**Cập nhật cùng ngày (cỡ chữ mã):** người dùng thấy mã giáo viên và mã học sinh chưa cùng cỡ (mã tự co theo độ dài: 16 ký tự ra cỡ khoảng 11, 18 ký tự ra cỡ 10). Nay cả hai dùng chung cỡ 12 (`lib/code-font.ts`: tối đa 12, hệ số 0,64 em), cột mã ở cả hai bảng rộng 140px đủ cho mã 18 ký tự; chỉ mã dài hơn (tên trường viết tắt dài) mới co, thấp nhất 10. Khoảng cách cột của hai bảng này 10px (`DataTable gap`, mặc định 12 cho các bảng khác) để tên và email có thêm chỗ. Đo trên Chrome: cỡ chữ mã đúng 12px ở cả hai bảng tại 1534, 1917 và 1280px, không cắt chữ, không cuộn ngang.

## Ngày sinh trong file Excel mẫu không còn phụ thuộc cài đặt ngày của Windows (11/11/2026)

Lỗi người dùng báo (ảnh Excel trên máy đặt ngày kiểu Mỹ): gõ ngày rồi tới tháng (`15/03/2005`) bị báo "Ngày không hợp lệ", gõ ngược tháng/ngày thì được nhận nhưng sai. Nguyên nhân: ô ngày sinh là ô ngày (`dd/mm/yyyy`) có kiểm tra kiểu Date, mà Excel đọc ngày gõ vào theo cài đặt vùng của Windows chứ không theo định dạng ô. Máy kiểu Mỹ (tháng/ngày/năm) không hiểu `15/03/2005` nên giữ dạng chữ và ô kiểm tra chặn; nguy hiểm hơn, `05/03/2005` bị lặng lẽ hiểu thành ngày 3 tháng 5.

- **Sửa** (`excel.ts`): ô ngày sinh của mẫu trống là ô chữ (`@`), Excel giữ nguyên ngày gõ. Kiểm tra dữ liệu đổi sang công thức `birthDateRule` (236 ký tự, dưới giới hạn 255): nhận chữ `dd/mm/yyyy` là ngày có thật từ 01/01/1940 đến ngày tải mẫu (ghép thành `yyyy-mm-dd` rồi để Excel đổi thành ngày, dạng ISO được hiểu ở mọi cài đặt vùng) hoặc ngày dạng số trong khoảng đó (phòng khi tiện ích lịch ghi số). Định dạng có điều kiện `ISNUMBER` cho ô chứa số hiện `dd/mm/yyyy`; chữ gõ tay giữ nguyên. Công thức mã cố định dấu `/` trong `TEXT`. Khi nhập file, ô ngày sinh chứa số được đổi bằng `excelSerialDate`. Danh sách xuất (có sẵn dữ liệu) vẫn là ô ngày.
- **Kiểm tra trên Microsoft Excel thật** (Windows en-US `M/d/yyyy`, qua COM với file mẫu tải từ backend): `15/03/2005`, `05/03/2005`, `31/12/1999` hợp lệ và mã đúng (GOT2605032005001: không đảo ngày/tháng); `30/02/2005`, `15/13/2005`, `5/3/2005` (thiếu số 0), năm 1939, năm 2030, `abc` bị chặn; ngày dạng số 38426 hợp lệ, mã đúng, hiển thị theo `dd/mm/yyyy` (`DisplayFormat`). Chưa thử được thao tác bấm trên lịch Vertex42 vì máy kiểm thử không chạy tiện ích Office.
- **Kiểm thử**: `teacher_excel.spec` (ô chữ + công thức kiểm tra, định dạng có điều kiện, nhập ngày gõ chữ và ngày dạng số không đảo, ngày sai báo lỗi), `student_excel.spec`, `calendar_addin.spec` cập nhật; các bộ dùng mẫu (`teacher_workbook`, `phone_rule`, `platform`, `sprint2`, `sprint4`) qua.

## Tài khoản giáo viên và học sinh theo quy ước, gửi thư như quản trị trường (11/11/2026)

Yêu cầu: khi nhập file (và khi thêm từng người), tạo tên đăng nhập và mật khẩu theo quy ước rồi gửi về email, giống tài khoản quản trị viên trường.

- **Quy ước** (`memberCredentials` trong `excel.ts`):
  - Giáo viên: tên đăng nhập `GV` + tên gọi + 4 số cuối điện thoại + ngày sinh ddmmyyyy, ví dụ `GVAnh672010042005`; mật khẩu `DongA` + `GV` + tên gọi + ngày sinh, ví dụ `DongAGVAnh10042005`.
  - Học sinh: như trên với `HS` (`HSAnh672010042005` / `DongAHSAnh10042005`).
  - Tên gọi là từ cuối của họ tên, bỏ dấu, viết hoa chữ đầu (Ánh → Anh, Đức → Duc).
  - Trùng tên đăng nhập thì thêm số 2, 3… như quản trị trường. Tên đăng nhập lưu chữ thường, đăng nhập không phân biệt hoa thường; thư và hộp "Tài khoản đã được tạo" hiện đúng dạng như ví dụ (`display_username`).
  - **Đủ hết mới tạo** (cập nhật cùng ngày theo yêu cầu): họ tên, SĐT (10 số), email và ngày sinh đều bắt buộc với cả giáo viên lẫn học sinh, ở form thêm từng người (các ô có dấu *) và ở file Excel (cột `SĐT *`, `Email *`, `Ngày tháng năm sinh *`). Thiếu thì báo lỗi 422 / lỗi từng dòng, không còn cách cũ (tên tự sinh, mật khẩu ngẫu nhiên), không còn quy tắc `0000`. Form thêm học sinh bỏ ô Email phụ huynh (cột dữ liệu vẫn giữ, sửa hồ sơ vẫn nhập được).
- **Áp dụng**: thêm từng người (`createMember`) và nhập file (`importMembers`); thư "Thông tin tài khoản" gửi tên đăng nhập và mật khẩu vào email như trước. Danh sách tài khoản mới vẫn tải được (CSV) sau khi nhập file. Tài khoản bị buộc đổi mật khẩu ở lần đăng nhập đầu. Đặt lại mật khẩu vẫn tạo mật khẩu tạm ngẫu nhiên.
- **Lưu ý an toàn**: mật khẩu ban đầu đoán được từ tên và ngày sinh (bạn cùng lớp có thể biết); chỉ an toàn nhờ buộc đổi mật khẩu ở lần đăng nhập đầu, nên cần cấp và cho học sinh đăng nhập đổi mật khẩu sớm.
- **Trùng giữa các trường** (migration `058_free_username.sql`): thao tác của quản trị trường chạy dưới RLS nên không thấy tài khoản trường khác; trước đây trùng tên với trường khác gây lỗi 500. Nay `uniqueUsername`/`uniqueUsernameFrom` gọi hàm `app_free_username` (SECURITY DEFINER, chỉ trả tên còn trống) nên thêm số 2, 3… đúng như trong cùng trường; sửa luôn trường hợp tên kiểu cũ (gv.long.nv) trùng giữa hai trường.
- **Đúng file của trường**: ngoài tên file (đã có), dòng A2 của file mẫu nay ghi `Mẫu nhập danh sách giáo viên|học sinh · <tên trường> · Mã trường <mã>` (file xuất: `Danh sách … · <trường> · Mã trường <mã>`). Khi nhập, `checkTemplateOwner` đọc A2: file mẫu/file xuất của trường khác (kể cả đổi tên file cho khớp, hay hai trường trùng tên) và nhầm giáo viên/học sinh bị từ chối với lời báo rõ; mẫu tải trước khi có mã thì so tên trường. File cũ tự lập (tiêu đề cột ở dòng 1, không ghi trường) vẫn nhận như trước để giữ cách xếp lớp bằng cột Lớp. Hộp nhập file ghi chú in đậm "Phải đúng file mẫu … của <trường>. File của trường khác hoặc nhầm loại sẽ báo lỗi."; hướng dẫn trong file mẫu cũng ghi vậy.
- **Kiểm thử**: `member_account.spec.ts` (ví dụ của người dùng, bỏ dấu, thiếu SĐT/email/ngày sinh bị từ chối ở form và từng dòng file; thêm giáo viên: thư, đăng nhập bằng chữ hoa, buộc đổi mật khẩu, trùng thêm số; nhập file học sinh, giáo viên; file trường khác/nhầm loại bị từ chối; trùng giữa hai trường). Các test cũ tạo giáo viên/học sinh được bổ sung SĐT, email, ngày sinh; `tests/member-excel.test.cjs` kiểm tra dấu * và ghi chú. `school_admin_account.spec.ts` vẫn qua sau khi tách phần lấy tên gọi (`givenNameUpper`).

## Lớp học: bỏ nút nhân bản, file mẫu xếp lớp như mẫu giáo viên/học sinh (12/11/2026)

- **Bỏ nút "Nhân bản sang năm học mới"** ở trang Lớp học của quản trị trường (cùng hộp nhân bản và hộp kết quả). API `POST /api/admin/classes/clone` (HK.QT.040) vẫn giữ và vẫn có kiểm thử; chỉ không còn trên giao diện.
- **File mẫu xếp lớp** (`GET /api/admin/classes/template?year_id=`) nay dùng cùng bố cục với mẫu giáo viên/học sinh (`buildFormSheet`, kèm tiện ích lịch): logo Đông A, dòng A2 `Mẫu xếp lớp năm học <năm> · <trường> · Mã trường <mã>`, Năm học, Ngày bắt đầu nhập, khối ví dụ ("không xếp lớp"), rồi bảng giống danh sách lớp của nhà trường: Số thứ tự (tự hiện khi đã chọn lớp), Mã học sinh, Họ và tên, Ngày sinh (ô chữ dd/mm/yyyy), Giới tính (Nam/Nữ/Khác), Lớp * (chọn trong các lớp đang hoạt động của năm học; quá 250 ký tự thì ô chữ). Sheet Hướng dẫn ngắn gọn. Tên file theo trường và năm học: `file_mau_xep-lop_truong_<trường>_<năm>.xlsx` (`classTemplateFilename`). Đã mở thử bằng Excel thật: STT tự hiện, ngày giữ nguyên, danh sách lớp chặn lớp không có.
- **Nhập** (`POST /api/admin/classes/import`): chỉ nhận đúng tên file mẫu của trường và năm học; `checkAssignFile` đọc A2: file của trường khác, của năm học khác, hoặc file mẫu/danh sách giáo viên, học sinh bị từ chối với lời báo rõ; file cũ tự lập (tiêu đề ở dòng 1) vẫn nhận. Học sinh nhận ra bằng mã học sinh; để trống mã thì bằng họ tên + ngày sinh (không phân biệt hoa thường, như danh sách lớp in sẵn); trùng cả họ tên lẫn ngày sinh thì báo phải điền mã. Giới tính chỉ để đối chiếu.
- **Giao diện**: hộp "Xếp học sinh vào lớp từ Excel" tải thông tin mẫu (`GET /api/admin/classes/import-spec?year_id=`), ghi "Chỉ nhận file Excel." và ghi chú in đậm phải đúng file mẫu xếp lớp năm học … của trường; kiểm tra tên file ngay khi chọn như nhập giáo viên/học sinh.
- **Kiểm thử**: `backend/test/class_excel.spec.ts` (bố cục mẫu, mã hoặc họ tên + ngày sinh, trùng tên, sai tên file, trường khác, năm học khác, nhầm mẫu học sinh); `sprint2.spec.ts` HK.QT.039 cập nhật tên file; `frontend/tests/member-excel.test.cjs`.

## Xếp lớp: mỗi lớp một file như danh sách lớp của nhà trường (12/11/2026, bổ sung)

Người dùng xác nhận (ảnh ghi chú trên file Excel và file `file mau danh sach truong/file mau ds_truong.pdf`: danh sách xếp lớp khối 6 năm học 2026-2027 của THCS Phú Mỹ, mỗi trang một lớp):

- **Một năm học có hai học kỳ** (1 và 2). File và form tạo lớp đều có ô Học kỳ; giáo viên phụ trách được phân công theo học kỳ.
- **Mỗi lớp một file** (`buildClassListSheet` trong `excel.ts`): logo Đông A và dòng nhận diện A2 (giữ để kiểm tra đúng trường/năm học); "UBND <phường> / TRƯỜNG <tên>" bên trái, quốc hiệu và "<địa danh>, ngày … tháng … năm …" bên phải (lấy từ khu vực của trường); tiêu đề "DANH SÁCH HỌC SINH LỚP <ô Lớp>" và "NĂM HỌC … · HỌC KỲ <ô Học kỳ>" tự đổi theo ô; ô **Lớp** gõ ở đầu file (gợi ý lớp đã có, gõ lớp mới được), **Học kỳ** 1/2, **Giáo viên phụ trách** chọn trong danh sách dài "mã giáo viên · họ tên" (sheet ẩn "Danh mục"); **Sĩ số** và Nam/Nữ tự đếm; bảng STT, MÃ HỌC SINH, HỌ VÀ TÊN, NGÀY SINH, GIỚI TÍNH, LỚP (tự lấy theo ô Lớp), 60 dòng, in vừa khổ A4. Đã mở, điền và lưu bằng Microsoft Excel thật, rồi nhập lại file đó thành công. Cột "Bán trú" của mẫu Phú Mỹ chưa có vì hệ thống chưa lưu thông tin này.
- **Nhập** (`importAssignments`): lớp ở ô Lớp chưa có trong năm học thì **tạo khi lưu** (khối = số đầu của tên lớp, khối phải đang bật); file cũ ghi lớp ở từng dòng thì lớp phải có sẵn. Giáo viên phụ trách được phân công cho học kỳ đã chọn nếu lớp chưa có ai (đã có người khác thì giữ nguyên, ghi chú đổi ở trang Lớp học). Sau khi lưu, **sĩ số dự kiến = số học sinh thực có** của lớp. Xem trước có ghi chú (lớp sẽ tạo, giáo viên phụ trách). Tên file phải bắt đầu bằng tên file mẫu, được thêm tên lớp ở cuối (`…_6A1.xlsx`) vì mỗi lớp lưu một file.
- **Web**: form Tạo lớp sắp như phần đầu file (Lớp, Học kỳ, Khối, Sĩ số dự kiến, Giáo viên phụ trách "mã · họ tên"); chọn giáo viên ở form sửa lớp cũng kèm mã. Chi tiết lớp hiện danh sách học sinh như bảng Excel (STT, Mã học sinh, Họ và tên, Ngày sinh, Giới tính) với sĩ số thực có, Nam/Nữ. Học sinh **vào học muộn**: nút "Tạo học sinh mới vào lớp" mở đúng form Thêm học sinh (đủ họ tên, SĐT, email, ngày sinh; dùng chung `personFields`), tài khoản được tạo, xếp vào lớp và gửi thư như ở mục Học sinh; nút "Thêm học sinh đã có" vẫn giữ.
- **Kiểm thử**: `class_excel.spec.ts` viết lại (bố cục, nhận ra học sinh, tạo lớp mới, giáo viên học kỳ 2, sĩ số, lỗi tên lớp/học kỳ/giáo viên, sai file); `sprint2.spec.ts` (file cũ nhiều lớp); test giao diện `member-excel`, `teacher-excel`, `phone`.

## Xếp lớp: đủ 4 ô bắt buộc, nhiều lớp một lần, chọn học sinh trong file, mã tham gia theo quy ước (12/11/2026, lần 3)

Theo 10 ý người dùng gửi kèm ảnh file Excel (đã hỏi lại hai điểm: chọn quy ước mã "DongA + Lớp + GV + HK + Năm"; nhận cả một file nhiều sheet lẫn chọn nhiều file; cột LỚP chỉ hiện ở dòng đã có học sinh):

- **File Excel** (`buildClassListSheet`): ô **Khối** chọn 6/7/8/9 (bắt buộc, phải khớp số đầu của tên lớp); **Mã học sinh** và **Họ và tên** chọn trong danh sách học sinh của trường (sheet ẩn "Danh mục", cột C–F); chọn mã thì họ tên, ngày sinh, giới tính tự điền, chọn họ tên thì ngày sinh, giới tính tự điền; giới tính chỉ **Nam/Nữ**; STT, cột LỚP (dòng đã có học sinh) và sĩ số tự cập nhật khi nhấn Enter; dòng ngày ghi "<địa danh>, Thứ …, ngày … tháng … năm …" (Quận 2 giữ nguyên, không còn "2, ngày …"). Cột Mã học sinh rộng hơn, chữ tự thu vừa ô. Đã mở bằng Excel thật, chọn mã/họ tên, lưu và nhập lại thành công.
- **Nhập**: mỗi sheet một lớp (chép sheet trong Excel) và/hoặc chọn nhiều file cùng lúc; mỗi sheet phải đủ **Lớp, Khối, Học kỳ, Giáo viên phụ trách** — thiếu một ô là **cả file bị từ chối**, không lưu sheet nào (sheet chưa điền gì thì bỏ qua); sheet không có học sinh, khối sai/không khớp, học kỳ sai, giáo viên lạ, một lớp ở hai sheet cũng báo lỗi cả file. File tự lập kiểu cũ (tiêu đề ở dòng 1) không còn được nhận. Học sinh trùng trong cùng lớp báo lỗi dòng. Mỗi dòng kết quả ghi lớp (và tên file khi chọn nhiều file).
- **Mã tham gia** (migration `059_join_code_convention.sql`): lưu xong, mỗi lớp có mã `DongA + lớp + giáo viên (tên đệm và tên, bỏ dấu) + HK + học kỳ + năm học`, ví dụ `DongA6A5DucAnhHK12025-2026` (`joinCodeFor` trong `excel.ts`); trùng với lớp khác thì thêm `-2`… (`app_free_join_code`, SECURITY DEFINER vì RLS). Đổi giáo viên của học kỳ đó (duyệt đề nghị hoặc sửa lớp) thì mã đổi theo. Học sinh gõ hoa/thường, có/không dấu gạch đều vào được (so khớp dạng chuẩn hóa); ô nhập mã ở trang học sinh nhận đến 80 ký tự. Lớp tạo trên web chưa qua nhập file vẫn dùng mã 6 ký tự ngẫu nhiên; nút "Đổi mã mới" vẫn tạo mã ngẫu nhiên. Lưu ý: mã theo quy ước đoán được, khi cần thì dùng "Tắt tự tham gia".
- **Giáo viên**: một giáo viên dạy được nhiều lớp; mỗi lớp mỗi học kỳ chỉ một giáo viên phụ trách. Giáo viên bận dài ngày gửi **đề nghị đổi giáo viên** (nay chọn lý do: Nghỉ sinh con, Tai nạn, Bệnh dài ngày, Công tác/học tập dài ngày, Lý do khác), quản trị trường duyệt thì giáo viên khác tiếp nhận.
- **Kiểm thử**: `class_excel.spec.ts` (quy ước mã, bố cục, chọn học sinh, một lớp, nhiều sheet, thiếu ô, sai file, học sinh gõ mã chữ thường), `sprint2.spec.ts` HK.QT.039, `migrations.spec.ts`; giao diện `member-excel`, `teacher-excel`.

## Quản trị trường: gọn menu, gộp Báo cáo vào Thống kê trường (13/11/2026)

- **Bỏ khỏi cổng quản trị trường** (người dùng chọn "chỉ menu quản trị trường", giữ dữ liệu): Trò chơi hóa, Mô phỏng và mini-game, Game thẻ tướng, Nghiên cứu, Khảo sát, Hành trình mẫu, AI Tutor. Đã xóa các trang chỉ cổng này dùng (`GameAdmin.tsx`, `AiAdmin.tsx`, `BattleAdmin.tsx`, `WarAdmin.tsx`, `ResearchAdmin.tsx`, phần khảo sát của `PlatformComms.tsx`). Học sinh và giáo viên vẫn dùng các chức năng tương ứng như cũ; API và bảng dữ liệu giữ nguyên (không có migration). Thông báo loại khảo sát mở mục Thông báo.
- **Thống kê trường gộp Báo cáo**: một mục menu; thanh tab Tổng quan (trang thống kê một màn hình) · Lớp và học sinh · Kết quả (so sánh, xuất báo cáo) · Sử dụng · AI (`SchoolReports` trong `AnalyticsAdmin.tsx`).
- **Form tạo lớp / sửa lớp**: bỏ ô Mô tả.
- **File Excel xếp lớp**: chỉ cột Mã học sinh có danh sách chọn; họ và tên, ngày sinh, giới tính tự hiện theo mã (cột Họ và tên không còn danh sách chọn riêng).

## Xuất danh sách lớp; Mật khẩu tài khoản cho quản trị trường và quản trị tổng (13/11/2026)

- **Xuất danh sách lớp** (`GET /api/admin/classes/export?year_id=|class_id=`, `buildClassRosterBook` trong `excel.ts`): nút "Xuất danh sách lớp" ở trang Lớp học (cả năm học: sheet tổng hợp "Danh sách lớp" gồm lớp, khối, giáo viên phụ trách, học kỳ, sĩ số, số nam, mã tham gia; rồi mỗi lớp một sheet) và trong chi tiết lớp (một lớp). Sheet lớp cùng bố cục với file mẫu xếp lớp (UBND/trường, quốc hiệu, "DANH SÁCH HỌC SINH LỚP …", lớp, khối, học kỳ hiện tại, giáo viên phụ trách học kỳ đó, sĩ số, Nam/Nữ), học sinh xếp theo tên như danh sách của trường. Dòng A2 ghi "Danh sách lớp năm học …" nên file xuất không bị nhận nhầm là file mẫu khi nhập.
- **Mật khẩu tài khoản** (người dùng chọn "xem mật khẩu ban đầu khi chưa đổi" và "cấp lại theo quy ước, gửi email"): mật khẩu người dùng tự đặt vẫn chỉ lưu dạng băm một chiều, không ai xem được. Migration `060_initial_password_list.sql` thêm cột `app_users.initial_password_enc` (mật khẩu ban đầu / do quản trị cấp, mã hóa AES-256-GCM bằng khóa suy từ bí mật máy chủ, `sealPassword`/`openPassword` trong `auth/passwords.ts`) và trigger xóa cột này khi người dùng tự đổi mật khẩu (`must_change_password` về 0). Mọi lần cấp mật khẩu qua `queueAccountMail` (tạo tài khoản, nhập file, đặt lại, cấp lại) và tạo trường (quản trị viên đầu tiên) đều lưu bản mã hóa; không lưu cho quản trị tổng.
  - `GET /api/admin/passwords`: quản trị trường thấy giáo viên, học sinh, quản trị viên khác của trường mình (không thấy chính mình); quản trị tổng thấy mọi trường, lọc theo trường, không gồm tài khoản quản trị tổng. Mỗi dòng: tên đăng nhập đúng dạng quy ước, mật khẩu (khi chưa đổi) hoặc "Đã tự đổi, không xem được".
  - `POST /api/admin/users/:id/reissue-password`: cấp lại theo quy ước (giáo viên/học sinh DongA + GV/HS + tên + ngày sinh; quản trị viên trường DongA + ngày sinh + @ + tên), giữ tên đăng nhập, gửi email, buộc đổi ở lần đăng nhập sau, thu hồi mọi phiên; thiếu SĐT/ngày sinh thì báo lỗi; không áp dụng cho quản trị tổng.
  - Giao diện: mục "Mật khẩu tài khoản" ở cả hai cổng quản trị (`PasswordList.tsx`), mật khẩu ẩn mặc định, nút "Hiện mật khẩu", nút "Cấp lại" từng dòng.
- **Kiểm thử**: `password_list.spec.ts` (mã hóa, quyền xem theo trường, xóa khi người dùng đổi, cấp lại, đặt lại ngẫu nhiên xem được, thiếu SĐT, trường khác, quản trị viên trường), `class_excel.spec.ts` (xuất cả năm học và một lớp), `migrations.spec.ts`; giao diện `member-excel`, `admin-shell`.

## Gộp nhánh `feat/ai-engine-and-api-integration` (Yujin) vào `fuctionlist` và `main` (13/11/2026)

- Nhánh của Yujin (BKT hồ sơ học tập `GET /api/analytics/me/profile`, lộ trình cá nhân hóa, AI Hub học sinh, Thư viện học liệu giáo viên, bản đồ học tập và màn ăn mừng hoàn thành bài) gộp nguyên văn: không có file nào hai bên cùng sửa, không có migration mới, không có DDL trong code.
- Ngoại lệ theo yêu cầu (giữ nguyên quản trị tổng và quản trị trường): `SmartExamStudio` dùng chung cho trang "Bộ đề" của quản trị trường. Bản của Yujin chuyển nút lưu sang "Thư viện học liệu" (lưu cục bộ theo giáo viên, nuốt lỗi máy chủ) và bỏ "Thẻ ghi nhớ", "Làm thử & Chấm điểm". Nay chỉ giáo viên (`libraryMode = role === 'teacher'`) dùng Thư viện; quản trị giữ quy trình cũ: xuất bản thẳng lên máy chủ, báo lỗi rõ, còn Thẻ ghi nhớ và Làm thử. Phần tạo câu hỏi + bộ đề tách thành `publishToServer()` dùng chung cho cả hai, không lặp code.
- Kiểm thử: `smart-exam-studio.test.cjs` thêm kiểm tra ngoại lệ quản trị; `ai_bkt_profile.spec.ts`, `ai-profile`, `learning-path`, `learning-celebration` của nhánh Yujin.

## Email khôi phục; bỏ hẳn Email phụ huynh; chọn lớp khi thêm học sinh; tạo lớp chọn học sinh theo mã (13/11/2026)

- **Email khôi phục** (migration `061_recovery_email.sql`, cột `app_users.recovery_email`): hồ sơ của quản trị tổng có thêm ô "Email khôi phục", email phụ cùng email chính quản lý tài khoản. Quản trị trường cũng có ô này vì cổng quản trị trường làm giống quản trị tổng. Máy chủ kiểm tra: đúng định dạng, khác email chính, không trùng email chính hay email khôi phục của tài khoản khác. Quên mật khẩu: gõ tên đăng nhập, email chính hoặc email khôi phục đều được; mã 6 chữ số (một mã) gửi tới cả email chính và email khôi phục. Mã đăng nhập hai bước vẫn chỉ gửi tới email chính. Giáo viên, học sinh không có ô này.
- **Bỏ hẳn Email phụ huynh** (người dùng yêu cầu "xóa trường email phụ huynh này vĩnh viễn", migration `062_drop_parent_email.sql` xóa cột `app_users.parent_email` cùng dữ liệu): bỏ khỏi hồ sơ tài khoản (dòng "Email phụ huynh: Chưa có"), form sửa học sinh, API thêm/sửa học sinh (gửi kèm thì bị bỏ qua), nhập Excel (file cũ còn cột này thì cột bị bỏ qua), thống kê học sinh, và tùy chọn "Gửi cho phụ huynh" trong thư nhận xét của giáo viên (thư nhận xét nay chỉ gửi cho học sinh; nhật ký thư cũ gửi phụ huynh vẫn hiện "Phụ huynh").
- **Thêm học sinh: ô "Xếp vào lớp"** liệt kê lớp đang hoạt động của mọi năm học chưa kết thúc, dạng "6A5 · Khối 6 (2025-2026)" (trước đây chỉ lấy năm học đang hoạt động, năm đó chưa có lớp thì ô trống). Bộ lọc Lớp của trang Học sinh dùng cùng danh sách.
- **Tạo lớp chọn học sinh** giống file Excel xếp lớp: form "Tạo lớp" có khung "Học sinh": gõ mã hoặc họ tên để tìm (tìm trên máy chủ), bấm để chọn; bảng đã chọn hiện STT, mã, họ tên, ngày sinh, giới tính và số Nam/Nữ. `POST /api/admin/classes` nhận `student_ids` (tối đa 100): xếp học sinh vào lớp trong cùng giao dịch, sĩ số = số học sinh đã chọn; có giáo viên phụ trách thì mã tham gia theo quy ước DongA + lớp + giáo viên + HK + năm học như khi nhập Excel. Học sinh không thuộc trường thì báo lỗi và không tạo lớp. Hộp "Thêm học sinh đã có" trong chi tiết lớp dùng cùng khung chọn, nên không còn giới hạn 200 học sinh đầu tiên.
- **Kiểm thử**: `recovery_email.spec.ts` (mới), `class_excel.spec.ts` (tạo lớp thủ công), `analytics.spec.ts` (thư nhận xét chỉ gửi học sinh), `sprint2.spec.ts`, `student_excel.spec.ts`; giao diện `member-excel.test.cjs`.

## Menu "Quản lý"; nâng cấp Bài học, Ngân hàng câu hỏi, Bộ đề (14/11/2026)

- **Menu "Quản lý"** (người dùng chọn: giữ vị trí cũ, làm cho cả hai cổng): `AdminWorkspace` hỗ trợ nhóm menu thu gọn (`NavGroup`, `navLeaves`). Quản trị trường: Thống kê trường, Trường và năm học, **Quản lý** (Giáo viên, Học sinh, Lớp học, Mật khẩu tài khoản), Duyệt nội dung… Quản trị tổng: Thống kê hệ thống, **Quản lý** (Trường học, Người dùng, Mật khẩu tài khoản), Thông báo… Bấm "Quản lý" để mở hoặc đóng; nhóm đang chứa trang được mở thì tự mở sẵn; đường dẫn trên thanh đầu ghi "Quản trị / Quản lý / Học sinh".
- **Bài học, Ngân hàng câu hỏi, Bộ đề**: nhánh `feat/ai-engine-and-api-integration` chỉ có "Thư viện học liệu" của giáo viên (đề lưu trong trình duyệt), không có ba chức năng này cho quản trị, nên người dùng chọn giữ bản hiện có và nâng cấp. Đã tham khảo: Công văn 7991/BGDĐT-GDTrH (ma trận, đặc tả, mức độ Biết – Hiểu – Vận dụng, khoảng 70% Biết + Hiểu / 30% Vận dụng), MobiEdu Bài tập và McMix (tạo đề từ ma trận), Moodle (chỉ số độ khó = tỉ lệ làm đúng từng câu, câu ngẫu nhiên theo nhóm), Wayground/Quizizz (báo cáo độ chính xác từng câu), Nearpod (bài học xem theo nhịp học sinh). Migration `063_assessment_levels_objectives.sql`.
  - **Ngân hàng câu hỏi**: cột `hk_questions.cognitive_level` (1 Biết, 2 Hiểu, 3 Vận dụng; câu cũ lấy theo độ khó, câu mới không ghi thì trigger lấy theo độ khó). Biểu mẫu có ô "Mức độ nhận thức"; danh sách có bộ lọc và cột Mức độ, cột **Tỉ lệ đúng** (từ bài làm thật của học sinh, không tính làm thử); chi tiết câu hỏi có **thống kê**: tỉ lệ đúng, thời gian trung bình, số lượt chọn từng phương án (thấy phương án nhiễu hay bị chọn). File Excel mẫu/nhập/xuất có cột "Mức độ (Biết/Hiểu/Vận dụng)".
  - **Bộ đề**: nút **Tạo đề theo ma trận** (`GET/POST /api/content/quizzes/matrix`): bảng chủ đề (cuộc kháng chiến) × mức độ, mỗi ô ghi số câu và thấy số câu sẵn có; hệ thống lấy ngẫu nhiên, xếp Biết → Hiểu → Vận dụng; ô thiếu câu thì báo đúng ô đó và không tạo; hiện tỉ lệ từng mức so với gợi ý của Công văn 7991. Chi tiết bộ đề có **bảng ma trận** (chủ đề × mức độ, tỉ lệ) và nút **Thống kê kết quả** (`GET /api/content/quizzes/:id/stats`): lượt làm, số học sinh, điểm trung bình thang 10, tỉ lệ đạt, phân bố Giỏi / Khá / Trung bình / dưới 5, tỉ lệ đúng từng câu xếp từ câu nhiều học sinh sai nhất. Ở cổng trường, RLS chỉ tính bài làm của học sinh trong trường.
  - **Bài học**: cột `hk_lessons.objectives` (mục tiêu / yêu cầu cần đạt, mỗi dòng một mục); học sinh thấy khung "Sau bài học này, em sẽ" ở đầu bài; nút **Xem trước** đúng như học sinh thấy, **Nhân bản** thành bản nháp; cột **Học sinh đã học** (đã học xong / đã mở).
- **Kiểm thử**: `assessment_matrix.spec.ts` (mới), `assessment-ui.test.cjs` (mới), `admin-shell.test.cjs` (nhóm Quản lý).

## Mã đăng nhập hai lớp gửi cùng lúc tới email chính và email khôi phục (14/11/2026)

- Theo yêu cầu: ở trang quản trị tổng, bấm đăng nhập (tên đăng nhập + mật khẩu) thì mã 6 chữ số của bước hai được gửi **cùng lúc tới email chính và email khôi phục**, để hai người giữ hai hộp thư đều đăng nhập được. Một mã duy nhất, nhập mã ở hộp thư nào cũng được; mã vẫn dùng một lần, hiệu lực 5 phút.
- `twofa.service.ts`: hàm `loginMailboxes` (email chính + email khôi phục, không trùng) dùng cho lúc đăng nhập, khi bấm "Gửi lại mã" và khi bật mã qua email (`sent_to` ghi cả hai hộp thư, đã che bớt). Áp dụng cho mọi tài khoản quản trị có email khôi phục (quản trị trường cũng có ô này). Không có migration.
- Giao diện: dòng báo ở trang đăng nhập quản trị tổng và trang đăng nhập của trường ghi rõ mã đã gửi tới email chính và email khôi phục (nếu có).
- Kiểm thử: `recovery_email.spec.ts` (bật mã qua email, đăng nhập, hai hộp thư nhận cùng một mã, xác thực được).

## Trợ lý AI trên máy chủ: chạy mô hình Python của nhóm AI (14/11/2026)

- **Lỗi**: trên web thật, mọi câu hỏi (kể cả "Trần Hưng Đạo là ai?") đều bị báo "Ngoài phạm vi"; trên máy của Yujin thì chạy được.
- **Nguyên nhân** (đã dựng lại được trên máy):
  1. Mô hình AI của nhánh `feat/ai-engine-and-api-integration` là chương trình Python (`ai/bridge_cli.py`, cần scikit-learn, mô hình `ai/models/dong_a_nlp_model.joblib`), backend mở nó bằng lệnh `python`. Máy Yujin có Python và thư viện nên chạy được. Dịch vụ `dong-a-api` trên Render là loại Node: không có Python và thư viện, bước build chỉ `npm ci`. Mô hình không khởi động được và backend lặng lẽ chuyển sang AI dự phòng cũ (Sprint 9).
  2. AI dự phòng chỉ tìm trong kho lịch sử **đã công bố**. Dữ liệu khởi tạo (migration 016) còn "Nháp" chờ quản trị tổng kiểm chứng, nên chỉ mục rỗng (0 đoạn) và mọi câu bị coi là ngoài phạm vi. Thử trên máy: Nháp thì 0 đoạn và cả hai câu bị từ chối; công bố xong thì có 65 đoạn và trả lời được (dạng trích đoạn).
- **Cách sửa** (để sau này nhóm AI đẩy code mới là máy chủ tự chạy, không phải sửa thêm):
  - `ai/requirements.txt`: danh sách thư viện Python của mô hình (scikit-learn 1.7.2 khớp với tệp mô hình). Mô hình cần thêm thư viện thì nhóm AI ghi thêm vào đây.
  - `backend/scripts/setup-ai-python.mjs` (script `postbuild`, tự chạy sau `npm run build` trên Render; không đổi cấu hình Render): tải CPython 3.12.16 độc lập (python-build-standalone 20261026, kiểm tra SHA-256), cài thư viện vào `backend/.ai-python`. requirements.txt không đổi thì không cài lại. Cài lỗi không làm hỏng bản build: AI dùng chế độ dự phòng và báo lý do. Máy cá nhân: `cd backend && npm run ai:setup` (tạo môi trường ảo từ Python có sẵn), `npm run ai:smoke` để hỏi thử.
  - `backend/src/ai/python-runtime.ts` (tách riêng để ít xung đột với code của nhóm AI): chọn lệnh Python (`AI_PYTHON`, rồi `backend/.ai-python`, rồi `python3`/`python`); trên Render chờ nạp mô hình tới 240 giây và chờ trả lời 30 giây (CPU gói miễn phí chậm), nạp sẵn mô hình sau khi backend khởi động; **chặn khởi động Python khi container còn dưới 280 MB bộ nhớ trống** để không làm sập cả backend (gói 512 MB, mô hình dùng khoảng 210–250 MB).
  - `ai-tutor.service.ts`: chỉ đổi vài dòng (lệnh Python, thời gian chờ, ghi trạng thái, đọc luồng lỗi của Python để không bị nghẽn).
  - `/api/health` có thêm `ai_engine`: `mode` là `python` (đang dùng mô hình của nhóm AI) hay `fallback` (dự phòng), kèm lý do, thời gian nạp và bộ nhớ.
  - GitHub Actions có thêm việc **"AI Python model (same install as Render)"**: cài Python đúng như Render rồi hỏi thử ba câu; mô hình hỏng (thiếu thư viện, tệp mô hình lỗi) thì việc này báo đỏ.
- Kiểm tra trên máy: `npm run ai:setup` cài được (Python 3.13, scikit-learn 1.7.2); backend thật trả lời câu của học sinh và giáo viên bằng mô hình Python (`ai_engine.mode = python`, nạp 2,6 giây); gói thư viện cho Linux / Python 3.12 đều có sẵn; mã SHA-256 của CPython khớp.
- Còn lại: AI dự phòng vẫn cần quản trị tổng kiểm chứng và công bố kho lịch sử (mục Kho lịch sử) để trả lời được khi mô hình Python không chạy.

## Đánh giá Trợ lý AI học sinh / giáo viên và sửa phần web (14/11/2026)

- Báo cáo đầy đủ: `docs/DANH_GIA_AI_TUTOR.md` (17 câu thử, điểm làm tốt, lỗi đã sửa, lỗi dữ liệu cần nhóm AI sửa và huấn luyện lại).
- Đã sửa ở phần web: hồ sơ học tập ("em vừa ôn tập…", "Độ hiểu bài") chỉ dành cho học sinh; bỏ hồ sơ khi chủ đề là mã nội bộ của mô hình; câu trả lời độ tin cậy thấp (dưới 0,35) có dòng nhắc đối chiếu; báo cáo AI không còn tính số ký tự thành token; chữ nghiêng `*…*` giữa câu không còn lộ dấu `*` (`shapePythonAnswer`, `renderFormattedInline`).
- Cần nhóm AI sửa: số bài SGK (KNTT là Bài 14, dữ liệu ghi Bài 13/15), Đông Bộ Đầu 28/1 hay 29/1, Hà Bổng (không phải Hà Khuất) phục kích ở Quy Hóa, "50 vạn" và năm sinh 1228 của Trần Hưng Đạo nên ghi là còn tranh luận, nhận nhầm "Điện Biên Phủ" và câu soạn dạy học của giáo viên với độ tin cậy 0,98, BKT tăng độ hiểu bài khi chỉ hỏi chat và không lưu được (mất khi khởi động lại).
- Kiểm thử: `health.spec.ts` (shapePythonAnswer), `ai-tutor-display.test.cjs` (bộ tách định dạng).

## Quản trị trường: bỏ bốn mục nội dung; Thống kê trường thành dashboard; báo cáo xuất theo bố cục chính thức (14/11/2026)

- **Bỏ khỏi menu quản trị trường** (xóa hẳn, không chuyển sang mục khác): Kho lịch sử, Bài học, Ngân hàng câu hỏi, Bộ đề. Xóa `HistoryManager.tsx`, `LessonManager.tsx` (chỉ quản trị trường dùng). Giữ `QuestionBank.tsx` (giáo viên vẫn dùng Ngân hàng câu hỏi) và `QuizManager.tsx`. **Không xóa dữ liệu**: câu hỏi, bộ đề của giáo viên giữ nguyên; bài học, kho lịch sử đã công bố học sinh vẫn học. Lưu ý: hiện không còn cổng nào có trang soạn Kho lịch sử, Bài học (quản trị tổng không có hai mục này); muốn soạn lại cần mở lại ở một cổng.
- **Thống kê trường còn bốn tab, mỗi tab là một dashboard** cùng kiểu Tổng quan (tiêu đề hai nửa, hàng chỉ số, biểu đồ, đồng hồ nửa vòng, thẻ, bảng): Tổng quan, Lớp và học sinh, Kết quả, **Sử dụng và AI** (gộp hai tab Sử dụng và AI cũ). Thành phần chung ở `components/admin/ReportKit.tsx`.
  - Chọn nhanh khoảng thời gian theo năm học đang chạy của trường: Học kỳ 1, Học kỳ 2, Cả năm học (mặc định), 30 ngày, 90 ngày, Tất cả, Tùy chọn (hai ô lịch). Biểu đồ hoạt động của lớp trải đúng khoảng đã chọn (tối đa 180 ngày) thay vì luôn 14 ngày gần nhất.
  - Lớp và học sinh: sáu chỉ số, biểu đồ hoạt động theo ngày, sáu đồng hồ, bốn thẻ (mức tiến độ, chủ đề cần ôn, học sinh cần hỗ trợ, so sánh các lớp), bảng học sinh bấm mở hồ sơ, gửi nhận xét. Trang **Thống kê lớp** của giáo viên dùng cùng dashboard (chỉ lớp mình phụ trách).
  - Kết quả: so sánh theo lớp / khối / giáo viên, chỉ số toàn trường (trung bình theo sĩ số), biểu đồ so sánh điểm TB, tiến độ, tham gia; nhóm cao nhất / cần quan tâm; bảng xếp hạng và chi tiết từng lớp.
  - Sử dụng và AI: 7 / 30 / 90 ngày; chỉ số học tập và Tiểu Tướng; biểu đồ người học / học tập / Tiểu Tướng; đồng hồ ngày có người học, tỉ lệ trả lời, hạn mức AI còn lại; nhịp học theo thứ trong tuần; tư liệu được hỏi nhiều; chất lượng trả lời. AI chỉ thống kê số lượng và chủ đề.
  - Tải lâu (máy chủ Render ngủ rồi khởi động lại, trường hợp tab AI cũ đứng ở "Đang tải…") thì sau 10 giây hiện lời giải thích và nút **Thử lại**.
- **Xuất Excel / PDF theo bố cục chính thức** như file xuất Giáo viên, Học sinh, Lớp học (`reportXlsx`, `reportPdf` trong `backend/src/analytics/export.ts`): logo Đông A và dòng nhận diện; UBND phường/xã, tên trường, mã trường bên trái; quốc hiệu, tiêu ngữ, "địa danh, thứ, ngày … tháng … năm …" bên phải; tiêu đề in hoa; Ngày xuất, Khoảng thời gian, Giáo viên phụ trách, Sĩ số…; các phần đánh số La Mã; bảng có STT, tiêu đề tô màu, kẻ khung; chỗ ký "Người lập báo cáo". Excel mỗi phần một sheet, in vừa A4 ngang, lặp dòng tiêu đề bảng và có số trang; PDF lặp tiêu đề bảng khi sang trang, chân trang có số trang.
  - Báo cáo lớp: Tổng quan, Học sinh, Học sinh cần hỗ trợ (mới), Chủ đề cần ôn (tên loại chủ đề bằng tiếng Việt), Bài tập.
  - Báo cáo kết quả: Tổng hợp (mới), Kết quả theo lớp / khối / giáo viên, Chi tiết từng lớp.
  - Báo cáo sử dụng và AI (mới, `GET /api/analytics/usage/export?days=7|30|90&format=xlsx|pdf`, quản trị trường / quản trị tổng): Tổng hợp, Theo ngày (đủ mọi ngày), Tư liệu được hỏi nhiều.
- Không có migration (chỉ đọc dữ liệu đã có). Kiểm thử: `analytics.spec.ts` (bố cục file xuất, biểu đồ theo khoảng thời gian, báo cáo sử dụng và AI, quyền), `admin-shell.test.cjs`, `assessment-ui.test.cjs`; mở thử bằng Excel và kết xuất PDF thành ảnh để xem bố cục.

## Quản trị trường chỉ xuất PDF; PDF theo thể thức văn bản của nhà trường (15/11/2026)

- **Bỏ mọi nút xuất Excel ở cổng quản trị trường**, thay bằng "Xuất PDF": Giáo viên, Học sinh (theo bộ lọc đang chọn), Lớp học (cả năm học và từng lớp), Thống kê trường (Lớp và học sinh, Kết quả, Sử dụng và AI). Trang Thống kê lớp của giáo viên dùng chung dashboard nên cũng chỉ còn PDF. **Giữ** "Nhập từ Excel", "Xếp lớp từ Excel" và file mẫu (để nhập dữ liệu). API Excel vẫn còn cho quản trị tổng và các file đã có.
- **Bộ dựng PDF chung** `backend/src/admin/pdf.ts` (`officialPdf`) theo Nghị định 30/2020/NĐ-CP, Phụ lục I:
  - khổ A4; lề trên, dưới 20 mm, trái 30 mm, phải 15 mm; bảng nhiều cột tự chuyển khổ ngang;
  - phông **Tinos** (giấy phép SIL OFL 1.1, cùng kích thước chữ với Times New Roman, đủ chữ tiếng Việt; `backend/assets/fonts/Tinos-*.ttf`, `Tinos-LICENSE-OFL.txt`);
  - góc trái: UBND phường/xã (in hoa) và tên trường (in hoa, đậm, gạch dưới 1/3 dòng chữ); góc phải: Quốc hiệu (in hoa, đậm), Tiêu ngữ (đậm, gạch dưới bằng dòng chữ), "địa danh, ngày … tháng … năm …" (nghiêng);
  - tên văn bản in hoa đậm ở giữa, năm học / học kỳ, tổng số (nam, nữ) và bộ lọc đang dùng; số trang ở giữa lề trên từ trang thứ hai; chân trang ghi mã trường và giờ xuất;
  - bảng kẻ khung đen mảnh, dòng tiêu đề đậm nền xám nhạt lặp lại mỗi trang, cột STT; độ rộng cột tính theo nội dung (mã, ngày, số điện thoại không bị cắt đôi; họ tên trên một dòng; bảng quá rộng thì giảm cỡ chữ của riêng bảng đó, tối thiểu 9); không để dòng tiêu đề bảng nằm một mình cuối trang; chỗ ký không đứng một mình ở trang cuối (mang theo hai dòng cuối của bảng);
  - chỗ ký: Người lập biểu và Hiệu trưởng (danh sách giáo viên, học sinh, lớp); Giáo viên phụ trách và Hiệu trưởng (danh sách học sinh từng lớp); Người lập báo cáo và Hiệu trưởng (báo cáo thống kê do quản trị trường xuất; giáo viên xuất thì chỉ có Người lập báo cáo).
- Danh sách xếp theo tên (rồi họ đệm) như danh sách của trường. Danh sách lớp cả năm học: trang "DANH SÁCH LỚP" tổng hợp rồi mỗi lớp một danh sách bắt đầu trang mới (số trang đánh lại cho từng lớp).
- API: `GET /api/admin/teachers/export?format=pdf`, `GET /api/admin/students/export?format=pdf` (cùng bộ lọc với danh sách), `GET /api/admin/classes/export?year_id=…|class_id=…&format=pdf`; báo cáo thống kê dùng `reportPdf` (nay chuyển sang `officialPdf`).
- Không có migration. Kiểm thử: `sprint2.spec.ts`, `class_excel.spec.ts` (PDF: khổ giấy, số trang, phông), `analytics.spec.ts`; `admin-shell.test.cjs` (không còn nút xuất Excel nào ở các trang của quản trị trường), `member-excel.test.cjs`. Đã kết xuất PDF thành ảnh để xem từng trang.

## Trang học sinh: xóa toàn bộ giao diện cũ để xây dựng lại từ đầu (15/11/2026)

- Người dùng chọn: **chỉ xóa giao diện**; giữ API máy chủ và dữ liệu học tập của học sinh (tiến độ, điểm, bài làm, XP, lớp…); giữ các thành phần dùng chung với giáo viên / quản trị.
- `StudentApp.tsx` chỉ còn khung: thanh trên cùng (logo, tên học sinh, Hồ sơ, Đổi mật khẩu, Đăng xuất), giữ chế độ sáng / tối đã chọn, thông báo "Trang học sinh đang được xây dựng lại". Bước "Xác nhận thông tin của em" khi đăng nhập lần đầu (thuộc phần đăng nhập) vẫn giữ.
- Đã xóa 22 tệp chỉ trang học sinh dùng: `BattleKit`, `Celebrations`, `ClassTab`, `DemoActivityPlayer`, `DuolingoRightPanel`, `GameTabs`, `LearnerHome`, `LearningPath`, `LearningSections`, `LessonSteps`, `LivePlay`, `LiveTab`, `MiniGames`, `PathNodePopover`, `Progress`, `QuestMap`, `StudentNav`, `StudyPlan`, `WarCards`, `WarPlay` (trong `components/portal/`) và `lib/learning-path.ts`, `lib/learning-path-demo.ts`.
- Giữ (dùng chung hoặc của nhóm AI): `TieuTuong`, `QuizPlayer`, `LiveKit`, `LessonReader`, `Library`, `NoticeCenter`, `HelpCenter`, `SurveyCenter`, `Media`, `LiveTheme`, `MapGraph`, `GameKit`, `LessonCelebrationView`, `PathArt`, `SandTableView`; `components/ai/*` (AI Hub, lộ trình cá nhân hóa) chỉ gỡ khỏi trang học sinh.
- Kiểm thử giao diện cũ của học sinh đã bỏ (`learning-path`, `march-focus`, phần học sinh trong `student-nav`, `poll-media`, `paging`, `member-excel`, `ai-profile`); `student-nav.test.cjs` nay kiểm tra khung trang mới và danh sách tệp đã xóa / còn giữ. Chạy thật: học sinh đăng nhập qua backend + PostgreSQL tạm, chụp ở 1536 và 390 px, không lỗi console.

## Danh sách quản trị: năm học, học kỳ, lọc cột và logo PDF (15/11/2026)

- Giáo viên và Học sinh có bộ chọn Năm học, Học kỳ như Lớp học. Danh sách mặc định xem mọi năm để không ẩn tài khoản chưa xếp lớp; khi chọn một năm, truy vấn và PDF giới hạn đúng năm đó. Phân công giáo viên lấy theo học kỳ đang chọn.
- Các bảng Giáo viên, Học sinh, Lớp học, Mật khẩu tài khoản và các bảng Trường học, Người dùng của quản trị tổng có lọc theo cột; bộ lọc gọi API để số dòng và phân trang cùng phạm vi.
- PDF danh sách giáo viên, học sinh và lớp học đặt logo trường từ kho ảnh trường đã xác minh bên trái, logo Đông A bên phải; ghi tên và địa chỉ trường khi có dữ liệu. Không tải ảnh từ URL tùy ý khi xuất PDF; URL ảnh riêng không có bản lưu trong kho sẽ không được nhúng. PDF ghi năm học và học kỳ đang chọn.
- Không thay đổi schema. Kiểm thử liên quan: `class_semesters.spec.ts`, `class_excel.spec.ts`, `school_auto.spec.ts`, `password_list.spec.ts`, `sprint2.spec.ts`, `admin-shell.test.cjs`, `people-table.test.cjs`.

## Nhập giáo viên, học sinh theo năm học và học kỳ (16/11/2026)

- Form Thêm giáo viên/Thêm học sinh và hộp Nhập từ Excel ở quản trị trường chọn năm học chưa kết thúc và học kỳ 1 hoặc 2. Tài khoản được ghi nhận ở kỳ đã chọn ngay cả khi chưa xếp lớp; chọn lớp học sinh phải thuộc cùng năm học. Việc ghi nhận này không tự phân công giáo viên đứng lớp.
- Migration `064_member_school_terms.sql` tạo bảng ghi nhận theo tài khoản, năm học, học kỳ; khóa ngoại giữ đúng trường, RLS chỉ cho phạm vi trường và trigger lưu vào kho xóa một năm. Tài khoản cũ không bị thay đổi và vẫn thấy khi chọn Mọi năm học.
- PDF Giáo viên/Học sinh tải về có tên `danh_sach_giao-vien_<năm-học>_hoc-ky-<số>.pdf` hoặc `danh_sach_hoc-sinh_<năm-học>_hoc-ky-<số>.pdf`, cùng quy ước tên file của Lớp học. Khi chọn Mọi năm học, tên file ghi `moi-nam-hoc_hoc-ky-ca-nam`.
- Mẫu Excel giáo viên/học sinh tải từ hộp Nhập từ Excel nay ghi Năm học và Học kỳ đã chọn vào các ô D3:E4 ngay đầu sheet. Bảng nhập, mã/STT và tiện ích lịch giữ vị trí cũ; khi nhập lại mẫu mới, hệ thống báo lỗi nếu kỳ trong file khác lựa chọn trên website. Mẫu cũ chưa có hai ô này vẫn nhập được.

## Trang học sinh xây dựng lại: Hành trình Đông A (16/11/2026)

- Làm theo bản mô tả "Hào Khí Đông A" của người dùng và các khung hình của video giới thiệu; nền bản đồ là **bản đồ gốc của Wikipedia tiếng Việt** (ba bài "Chiến tranh Nguyên Mông – Đại Việt lần 1 / 2 / 3", tác giả Lưu Ly, phạm vi công cộng), không dùng bản đồ do AI vẽ. Tài liệu đầy đủ: [HANH_TRINH_DONG_A.md](HANH_TRINH_DONG_A.md).
- **Vòng học của mỗi chặng**: chọn cuộc kháng chiến → chọn chặng trên bản đồ → thẻ kiến thức có nguồn → minigame luyện tập (ngưỡng đạt mặc định 70%) → nhập vai khám phá → chạm trán (nếu chặng có trận) → tổng kết, nhận thưởng, mở chặng kế. 13 chặng: lần I (1258) 3 chặng, lần II (1285) 6 chặng, lần III (1287–1288) 4 chặng; 8 chặng có trận đánh theo lượt, riêng **Bạch Đằng 1288** là màn ba giai đoạn theo con nước (đóng cọc, nhử địch, phản công).
- **Máy chủ** (`backend/src/saga/`, 23 đường dẫn `/api/saga/*`): năm mẫu minigame, cảnh nhập vai, trận theo lượt và màn Bạch Đằng là các mô-đun luật thuần (không phụ thuộc cơ sở dữ liệu); dịch vụ giữ tiến độ, khóa chặng, phiên chơi, phần thưởng, ôn tập tính giờ, bộ thẻ, kho tư liệu, báo cáo lớp và quản trị. Đáp án, điểm, sao, thắng thua, thưởng và việc mở khóa đều do máy chủ tính; đề gửi cho học sinh không có đáp án; mỗi lệnh có `action_id` và `seq` (gửi lặp nhận lại kết quả cũ, lệch thứ tự bị từ chối 409); thưởng đi qua sổ cái `hk_points` có khóa duy nhất nên chỉ trao một lần.
- **Giao diện** (`StudentApp.tsx`, `Saga*.tsx`, `frontend/game/`): năm mục Chiến dịch, Nhập vai, Câu hỏi, Tư liệu, Bộ thẻ; thanh cấp độ, chuỗi ngày, vàng, thông báo; trình đơn tài khoản (hồ sơ, đổi mật khẩu, sáng / tối, âm thanh mặc định tắt, Hỏi Tiểu Tướng, Trợ giúp, Khảo sát, Đăng xuất). Cảnh nhập vai và trận đánh dùng Phaser 3.90 (giấy phép MIT) nạp động trong một gói riêng khoảng 1,5 MB, mỗi khung một game, hủy khi rời màn; chữ tiếng Việt do React hiển thị. Mục đang mở nằm trên URL (`tab`, `c`, `s`, `v`), Back / Forward / tải lại giữ đúng chỗ. Dùng được bằng bàn phím, chuột và chạm; tôn trọng cài đặt giảm chuyển động.
- **Quản trị tổng → Hành trình Đông A**: đổi ảnh nền bản đồ, đặt vị trí chặng bằng cách bấm lên ảnh (lưu theo tỉ lệ 0–1 nên không phải sửa mã), sửa thông tin, ngưỡng đạt, phần thưởng, trạng thái Nháp / Đã duyệt / Công bố, nội dung và câu hỏi dạng JSON có kiểm tra, có lưu phiên bản cũ. **Giáo viên → Hành trình Đông A**: tiến độ từng học sinh của lớp mình phụ trách, mức hiểu bài theo chặng, những câu thường sai. Cổng quản trị trường không có mục chỉnh sửa (đây là nội dung hệ thống).
- **Migration 065** (12 bảng `hk_saga_*`, đều bật RLS, không cấp quyền công khai, có kho dữ liệu đã xóa) và **066** (nội dung khởi tạo: 3 bản đồ, 13 chặng, 79 câu, 13 thẻ nhân vật, 14 mục tư liệu, 5 huy hiệu; không có dữ liệu tài khoản). Không đụng bảng cũ: các bảng hành trình học, bản đồ nhiệm vụ, thẻ tướng trước đây vẫn giữ nguyên, trang học sinh mới không dùng tới.
- **Kiểm thử**: `saga_engine.spec.ts` (24 bài: luật chơi, cả 13 chặng khởi tạo hợp lệ và mọi trận đánh thắng được), `saga.spec.ts` (13 bài qua API thật trên PostgreSQL tạm: khóa chặng, đề không lộ đáp án, gửi lặp, lệch thứ tự, phiên của người khác, trọn một vòng có trận đánh, ôn tập và đồng hồ, Bạch Đằng thua rồi thắng, quyền theo vai trò, báo cáo lớp, quản trị sửa / phiên bản / duyệt, RLS); giao diện: `student-nav.test.cjs`, `admin-shell.test.cjs`. Chạy thật trên trình duyệt (Chrome điều khiển qua CDP, backend thật, PostgreSQL tạm) ở 1280 px và 390 px, giao diện sáng và tối: trọn chặng đầu bằng thao tác thật, Bạch Đằng thắng và thua, ôn tập, bộ thẻ, tư liệu, quản trị đổi vị trí chặng (học sinh thấy ngay), báo cáo lớp.
- **Khác đặc tả / chưa làm** (chi tiết ở mục 14 của tài liệu): trợ lý hỏi đáp dùng lại Tiểu Tướng sẵn có và **chưa lập chỉ mục nội dung Hành trình Đông A**; ứng dụng Android / iOS chỉ có phần học, luyện tập, ôn tập, bộ thẻ, tư liệu (cảnh Phaser cần trình duyệt, trình duyệt của điện thoại thì chơi được bằng chạm); chưa có giao diện thi đấu trực tiếp cho học sinh; quản trị sửa nội dung bằng JSON, chưa có trình soạn thảo trực quan; migration không tạo tài khoản mẫu (cách tạo tài khoản thử ở mục 11 của tài liệu). Chưa kiểm trên ứng dụng điện thoại dựng thật, Safari, Firefox và trình đọc màn hình thật.
- **Sự cố triển khai 16/11/2026 và cách sửa**: bản đầu (`2f497f7`) lên Render và qua CI nhưng Vercel từ chối ở bước "Deploying outputs": Vercel coi mỗi tệp trong `frontend/api/` là một Serverless Function, gói Hobby chỉ cho 12, tệp mới `api/sagaApi.ts` là tệp thứ 13. Đã chuyển thành `frontend/lib/saga-api.ts`, thêm kiểm thử `stale-bundle.test.cjs` (không quá 12 tệp trong `frontend/api/`) và ghi quy tắc vào `AGENTS.md`.
- **Cần giáo viên Lịch sử rà lại nội dung khởi tạo**: dữ kiện lấy từ Wikipedia tiếng Việt và Bảo tàng Lịch sử quốc gia, chỗ các nguồn chép khác nhau thì không khẳng định; lời thoại, nhân vật phụ, chỉ số và lưới ô của trận đánh là phần sáng tạo (ghi rõ trên màn chơi).

## Trang học sinh theo giao diện cổng quản trị; xóa mục Hành trình Đông A ở quản trị tổng và giáo viên (16/11/2026)

- Yêu cầu: "Trang học sinh lấy giao diện của những trang admin tổng, quản trị viên trường và giáo viên đồng bộ làm cho trang học sinh … bên đó sao thì bên học sinh như vậy" và "Quản trị viên tổng, giáo viên bỏ cái menu Hành trình Đông A xóa vĩnh viễn đi".
- **Trang học sinh** dùng chung `AdminWorkspace` và giao diện phẳng (`AdminUiContext`) với ba cổng còn lại: menu bên trái (Chiến dịch, Nhập vai, Câu hỏi ôn tập kèm số câu cần ôn, Tư liệu, Bộ thẻ, Hỏi Tiểu Tướng, Khảo sát, Trợ giúp), thanh trên cùng (đường dẫn "trường · Học sinh / mục", âm thanh trò chơi, cài đặt nhắc học, thông báo, hồ sơ, đăng xuất), tiêu đề hai nửa `PageHeader`, thẻ số liệu `DashboardMetric` (cấp độ, kinh nghiệm, chuỗi ngày, vàng, chặng đã xong, câu cần ôn), `Card`, `Chip`, `DataTable` (danh sách chặng, cảnh nhập vai, câu từng sai, bảng xếp hạng), hộp thoại `Sheet` (thông tin chặng, phần thưởng, kết quả trận, lên cấp), nút `son` / `giay`. Giao diện sáng như các cổng quản trị (Cài đặt không còn chọn sáng / tối). Luật chơi, giao thức máy chủ, ba cảnh Phaser, phím tắt và điều hướng giữ nguyên.
- **Đã xóa** mục "Hành trình Đông A" của quản trị tổng và giáo viên: tệp `SagaAdmin.tsx`, các đường dẫn `/api/saga/admin/*` (bản đồ, vị trí chặng, nội dung, trạng thái duyệt, câu hỏi) và `/api/saga/teacher/classes/:id`, hàm API và kiểu dữ liệu đi kèm. Không có migration; bảng `hk_saga_*` và dữ liệu giữ nguyên. Đổi nội dung từ nay bằng migration số mới.
- Kiểm thử: `saga.spec.ts` (đường dẫn đã xóa trả 404; Bạch Đằng mở bằng SQL thay cho API quản trị), `student-nav.test.cjs` (khung chung, không còn thành phần kiểu trò chơi cũ), `admin-shell.test.cjs` (menu quản trị tổng / giáo viên không còn mục này). Chạy thật trên trình duyệt ở 1280 px và 390 px.

- Bổ sung cùng ngày (yêu cầu "Xóa … cái logo … xóa vĩnh viễn và bỏ khảo sát vĩnh viễn luôn ở trang học sinh"): thanh đầu của trang học sinh không còn logo (`AdminWorkspace` chỉ ẩn logo với vai trò học sinh; quản trị tổng, quản trị trường, giáo viên vẫn có); menu học sinh bỏ hẳn mục Khảo sát (thông báo khảo sát cũ, nếu có, mở trang Chiến dịch; đường dẫn `tab=khao-sat` mở trang Chiến dịch). Không đổi API hay cơ sở dữ liệu; trang Khảo sát của giáo viên giữ nguyên.

## Trang giáo viên: xóa Khảo sát, trình soạn Quiz (Kahoot-style), Soạn đề bằng AI và nút Tạo lớp (16/11/2026)

- Theo yêu cầu "Xóa ở trang giáo viên ở mục menu Khảo sát … xóa vĩnh viễn luôn, và xóa hình ảnh 10 những chức năng nảy giờ không đề cập" và các lựa chọn của người dùng: (1) xóa cả "Quiz (Kahoot-style)" lẫn "Soạn đề bằng AI"; (2) khảo sát xóa giao diện + API, giữ dữ liệu; (3) bỏ nút Tạo lớp của giáo viên.
- **Khảo sát**: xóa menu Khảo sát của giáo viên, `SurveyCenter.tsx`, các hàm API phía giao diện, `survey.service.ts`, mọi đường dẫn `/api/platform/surveys*` và `/api/platform/survey-templates*` (trả 404), bước gửi khảo sát hẹn giờ của tác vụ nền, mục phân quyền "khảo sát", nhãn nhật ký và cột `surveys_answered` của dữ liệu nghiên cứu. Bộ điều khiển còn lại đổi tên `research.controller.ts` (nhóm thử nghiệm, dữ liệu nghiên cứu). Bảng khảo sát cũ giữ nguyên dữ liệu.
- **Quiz (Kahoot-style)**: xóa `QuizStudio.tsx`, mục `studio` của trang giáo viên, các hàm `/api/content/studio*` và `QuizStudioService`; giữ kho tệp tải lên (`MediaController`, `/api/content/media`, `types/media.ts`). Phòng thi đấu dùng bộ đề lấy từ ngân hàng câu hỏi (kiểm thử `live_v2.spec.ts` dựng bộ đề qua `/api/content/questions` + `/api/content/quizzes`).
- **Soạn đề bằng AI**: xóa `AiQuizModal.tsx`, nút trong Trợ lý AI và Bộ đề, `/api/ai/teacher/topic-groups`, `/api/ai/teacher/quiz-generate` và hàm sinh đề / nhóm chủ đề trong `ai-tools.service.ts`. Các công cụ AI khác của giáo viên giữ nguyên.
- **Tạo lớp**: giáo viên không còn nút Tạo lớp và đường dẫn `POST /api/classroom/classes`; lớp do quản trị trường tạo và phân công, giáo viên thấy lớp được phân công kèm mã tham gia. Lớp giáo viên đã tự tạo trước đây vẫn quản lý được.
- Không có migration. Kiểm thử: `research.spec.ts` (khảo sát trả 404), `media.spec.ts` (thay `studio.spec.ts`), `live_v2.spec.ts`, `classroom.spec.ts`, `journey_editor.spec.ts`, `platform-job.spec.ts`, `workspaces.spec.ts`; giao diện `student-nav.test.cjs`, `poll-media.test.cjs`.

## Trang giáo viên – Lớp học: đơn đổi giáo viên theo mẫu đơn hành chính, nhập học sinh bằng Excel như trang quản trị (16/11/2026)

- Lớp do quản trị trường tạo và phân công (một lớp một giáo viên, một giáo viên nhiều lớp); giáo viên thấy lớp được phân công kèm **mã tham gia** để gửi học sinh (đã có sẵn trên thẻ lớp và trang lớp).
- **Đơn đề nghị thay đổi giáo viên phụ trách lớp** dựng theo bố cục đơn hành chính thông dụng: Quốc hiệu – Tiêu ngữ, địa danh và ngày, tên đơn, "Kính gửi: Ban Giám hiệu …", thông tin người làm đơn (họ tên, mã giáo viên, lớp, học kỳ), lý do (nghỉ sinh con – thai sản, tai nạn, ốm đau dài ngày, công tác / học tập dài ngày, hoàn cảnh gia đình, lý do khác) và trình bày cụ thể, thời gian dự kiến, giấy tờ kèm theo (gợi ý theo lý do), đề xuất giáo viên tiếp nhận, cam kết bàn giao, lời kết và chữ ký. Nội dung đơn gửi kèm đề nghị (tối đa 1000 ký tự) và hiện đầy đủ cho quản trị trường khi duyệt. Hai trang mẫu đơn tìm được trên mạng (hoatieu.vn, luatduonggia.vn) chặn đọc tự động nên bố cục lấy theo cách trình bày đơn phổ biến; nên nhờ nhà trường rà lại câu chữ.
- **Nhập học sinh vào lớp bằng Excel** dùng cùng hộp "Nhập từ Excel" với trang quản trị: tải file mẫu, chọn file, xem trước từng dòng (hợp lệ / đã trong lớp / lỗi) rồi mới lưu; chỉ nhận mã học sinh của chính trường. API `POST /api/classroom/classes/:id/students/import?commit=false|true` trả kết quả cùng dạng `ImportResult`.
- Không có migration. Kiểm thử: `classroom.spec.ts`, `member-excel.test.cjs`.

## Trang giáo viên – Thi đấu trực tiếp: trang tạo phòng riêng, câu hỏi từ ngân hàng câu hỏi / thư viện học liệu, chỉ mã PIN (16/11/2026)

- "Tạo phòng thi" mở **trang riêng** thay cho hộp thoại cũ. Giữ các trường Lớp, Tên phòng (để trống thì tự đặt "Phòng thi lớp … · ngày"; mã PIN do hệ thống tự sinh) và các tùy chọn khóa phòng, tên hiển thị, câu hỏi trên thiết bị học sinh, xáo đáp án theo thiết bị, cảnh báo chuyển tab. Bỏ trường Chế độ / Trùm (phòng mới là thi cá nhân).
- **Câu hỏi**: chọn từng câu từ **ngân hàng câu hỏi** (hộp chọn câu hỏi dùng chung; hệ thống gộp thành bộ đề của phòng, chỉ nhận dạng một đáp án, nhiều đáp án, đúng / sai, bình chọn) hoặc chọn một **bộ đề trong thư viện học liệu** (của tôi, của trường, hệ thống). Nút "Tổ chức thi đấu" ở Thư viện học liệu mở thẳng trang này với bộ đề đã chọn.
- Phòng chờ chỉ hiện **mã PIN** (bỏ mã QR và đường dẫn vào phòng).
- Không có migration, không đổi API. Kiểm thử: `student-nav.test.cjs`.

## Ngân hàng câu hỏi: mẫu Excel theo bố cục file danh sách lớp, chỉ nhận file của trường, xuất PDF, lọc mọi cột (16/11/2026)

- **File mẫu** (`Tải file mẫu` trong hộp Nhập từ Excel, `mau-ngan-hang-cau-hoi.xlsx`) trình bày như file danh sách lớp của trường (`buildQuestionSheet` trong `backend/src/admin/excel.ts`): logo Đông A, dòng A2 nhận diện kho nhận file ("Mẫu ngân hàng câu hỏi · <trường> · Mã trường <mã>", quản trị tổng là "· Kho hệ thống Đông A"), "UBND … / TRƯỜNG …" bên trái, quốc hiệu và địa danh, ngày bên phải, tiêu đề NGÂN HÀNG CÂU HỎI, ô Giáo viên soạn, số câu tự đếm; bảng STT, DẠNG CÂU HỎI, ĐỀ BÀI, LỰA CHỌN 1–8, ĐÁP ÁN, GIẢI THÍCH, MỨC ĐỘ, ĐỘ KHÓ, CHỦ ĐỀ, HÌNH ẢNH (bảng bắt đầu dòng 16). Dạng câu hỏi, mức độ (Biết/Hiểu/Vận dụng), độ khó (Dễ/Vừa/Khó) và chủ đề chọn bằng mũi tên; hướng dẫn và ví dụ ở sheet "Hướng dẫn".
- **Nhập**: chỉ nhận file mẫu của chính trường người nhập (kiểm tra dòng A2, `checkQuestionFile`); file của trường khác, file tự lập không có dòng nhận diện và mẫu kho hệ thống (với giáo viên) bị từ chối cả file. Quản trị tổng chỉ nhận mẫu kho hệ thống. Vẫn đọc tên cột cũ (Dạng câu hỏi, Cuộc kháng chiến, Độ khó (1-3)…) nhưng file phải có dòng nhận diện mới.
- **Xuất**: nút "Xuất PDF" (thay "Xuất Excel") theo thể thức văn bản hành chính (`officialPdf`, khổ ngang): đề bài kèm các lựa chọn A, B, C…, đáp án, mức độ, độ khó, chủ đề, dòng "Lọc theo", chỗ ký Người lập biểu. `officialPdf` đo ô nhiều dòng theo dòng dài nhất và có thêm `share` (bề ngang tối thiểu của cột).
- **Bộ lọc**: cột nào cũng lọc được — thêm Câu hỏi (gõ chữ), Tỉ lệ đúng (chưa có lượt / dưới 50% / 50–79% / từ 80%), Bộ đề (đã / chưa dùng), Người soạn (danh sách người soạn khớp các bộ lọc khác, `owners` trong kết quả `GET /api/content/questions`); tham số mới `rate`, `used`, `owner`.
- Không có migration. Kiểm thử: `sprint4.spec.ts`, `assessment_matrix.spec.ts` (nhập bằng chính file mẫu qua `fillTemplate` của harness), `assessment-ui.test.cjs`.

## Trang giáo viên – Nội dung đã gửi: hộp thư như Gmail (16/11/2026)

- Mục "Nội dung đã gửi" của giáo viên (`SentMailbox` trong `frontend/components/admin/ShareInbox.tsx`) trình bày như hộp thư đã gửi của Gmail: thư mục Tất cả thư đã gửi / Chờ duyệt / Đã duyệt / Bị từ chối có số đếm, ô tìm trong thư, danh sách thư (Đến: Ban Giám hiệu, tiêu đề, đoạn đầu lời nhắn, giờ hoặc ngày, trạng thái, tên nội dung đính kèm) có phân trang, khung đọc thư bên phải trên màn rộng (tiêu đề, người gửi – người nhận, thời gian, lời nhắn, nội dung đính kèm xem được, phản hồi của người duyệt có tên và lý do) và bảng đọc thư trên điện thoại.
- Nút **Soạn thư** mở "Thư mới" theo cấu trúc Gmail: Đến (cố định: Ban Giám hiệu – quản trị viên trường), Tiêu đề (để trống thì tự đặt "Đề nghị duyệt …: …"), nội dung thư, đính kèm một câu hỏi (chọn trong kho riêng) / bộ đề / hành trình của tôi; chân hộp có Gửi, Đính kèm, Hủy. Thư bị từ chối có nút "Sửa rồi gửi lại" mở lại thư cũ để sửa. Thư chờ duyệt rút lại được.
- Migration **067** thêm `hk_shares.subject`, `hk_shares.message`; `POST /api/content/shares` nhận thêm `subject`, `message`; danh sách và chi tiết trả thêm tên người duyệt (`reviewer`). Người duyệt (quản trị trường / quản trị tổng) vẫn dùng bảng duyệt, nay thấy tiêu đề và lời nhắn của thư.
- Kiểm thử: `sprint4.spec.ts` (gửi lại kèm tiêu đề, lời nhắn; tiêu đề quá 150 ký tự bị từ chối; tên người duyệt), `assessment-ui.test.cjs`.

## Trang giáo viên – Thống kê lớp theo Hành trình Đông A (16/11/2026)

- Học sinh nay chỉ học ở Hành trình Đông A nên số liệu của "Thống kê lớp" (và tab "Lớp và học sinh" của quản trị trường, cùng mã `ClassAnalytics`) lấy theo đó: **tiến độ** = số chặng đã hoàn thành / số chặng đã công bố; **điểm TB** gồm bài làm (bài tập, thi đấu) và điểm luyện tập cao nhất từng chặng; **tỉ lệ đúng** gồm cả câu luyện tập / ôn tập; **thời gian học, ngày học, hoạt động gần nhất** và biểu đồ theo ngày tính cả phiên chơi, câu trả lời, bài học đã đọc của Hành trình Đông A.
- Thêm thẻ **Tiến độ từng chặng** (13 chặng: số em đã xong, đang học, sao trung bình) và **Bảng vàng thành tích** (5 em nhiều sao rồi nhiều chặng; bấm để mở hồ sơ). Danh sách học sinh có cột Hành trình (x/13 chặng), Sao, Thẻ. Hồ sơ học sinh có ô Hành trình Đông A (chặng, sao, thẻ) và thẻ Hành trình Đông A thay cho "Hành trình đang học" cũ.
- File PDF báo cáo lớp có thêm dòng sao / thẻ ở Tổng quan, cột Sao ở danh sách học sinh và phần "Tiến độ từng chặng".
- Không có migration (`GET /api/analytics/classes/:id/dashboard` trả thêm `saga`, hồ sơ trả thêm `saga`). Kiểm thử: `analytics.spec.ts`, `admin-shell.test.cjs`, `assessment-ui.test.cjs`.

## Thư viện học liệu: Giáo viên khác, Đề kiểm tra giữa kỳ / cuối kỳ có duyệt và mật khẩu; học sinh có mục Kỳ thi (16/11/2026)

- Thư viện học liệu của giáo viên có thêm hai mục (`frontend/components/admin/LibraryExams.tsx`):
  - **Giáo viên khác**: bộ đề trong kho chung của trường do thầy cô khác cùng trường soạn (đã được duyệt vào kho trường), lọc theo giáo viên, xem trước bằng khung làm bài, tổ chức thi đấu.
  - **Đề kiểm tra**: "Gửi đề kiểm tra" (loại giữa kỳ / cuối kỳ, lớp phụ trách, bộ đề trong thư viện, tên đề, ghi chú) → quản trị trường được báo; đề chờ duyệt rút lại được; đề được duyệt có nút **Tổ chức thi**: mật khẩu (tạo ngẫu nhiên hoặc tự đặt, 4–32 ký tự), ngày thi, giờ mở, giờ đóng. Tổ chức xong hiện mật khẩu một lần để thầy cô đọc cho học sinh; hệ thống tạo bài thi cho cả lớp (một lượt làm, hạn là giờ đóng) và báo học sinh "Kỳ thi: …" (thông báo không chứa mật khẩu).
- Quản trị trường: mục **Duyệt nội dung** có chọn "Nội dung chia sẻ" / "Đề kiểm tra"; xem ghi chú, xem bộ đề, duyệt hoặc từ chối (phải ghi lý do), giáo viên được báo.
- Học sinh: mục **Kỳ thi** trong menu (bấm thông báo kỳ thi cũng mở mục này): danh sách bài thi (chưa mở / đang mở / đã đóng / đã làm), "Vào làm bài" chỉ trong khung giờ, nhập mật khẩu thầy cô cung cấp; sai mật khẩu, chưa tới giờ hoặc hết lượt bị máy chủ chặn.
- Migration **068** (`hk_exams`); API `GET/POST /api/classroom/exams`, `POST /api/classroom/exams/:id/cancel|review|organize`; `POST /api/classroom/my-assignments/:id/start` nhận `password` (bài thi bắt buộc). Kiểm thử: `assignments.spec.ts` (cả quy trình), `assessment-ui.test.cjs`.

## Trang học sinh dạng trò chơi: lộ trình qua các chặng, nhập mã tham gia lớp (16/11/2026)

- Theo yêu cầu "giao diện ở trang học sinh giống gamification, game-based learning" (người dùng chọn giữ menu như các cổng quản trị, sửa phần nội dung): trang **Chiến dịch** (`HomeScreen` trong `SagaHome.tsx`) là lộ trình uốn lượn trái – phải qua 13 chặng, chia ba phần theo ba cuộc kháng chiến 1258, 1285, 1287–1288. Mỗi phần có dải màu riêng, tiến độ chặng / sao và ảnh thu nhỏ **bản đồ gốc của Wikipedia** (bấm mở bản đồ chiến dịch có vị trí các chặng). Nút chặng tròn theo trạng thái (đã xong màu vàng có dấu tích, đang mở màu của phần, khóa màu xám), sao dưới nút, chặng đang chờ có nhãn "Bắt đầu" / "Học tiếp" và Rồng Con; bấm chặng mở bảng thông tin chặng trên bản đồ.
- Thẻ **Lớp của em**: chưa vào lớp nào thì hiện ô nhập **mã tham gia lớp** (mã DongA… do quản trị trường cấp, giáo viên đọc cho học sinh) để vào lớp; đã có lớp thì hiện tên lớp, giáo viên đang phụ trách, sĩ số và nút nhập mã lớp khác. Sửa danh sách lớp của học sinh đọc giáo viên theo phân công học kỳ (`app_current_class_teachers`, trước đây hiện "Chưa có giáo viên").
- Cột bên phải (điện thoại: dưới lộ trình): cấp độ – kinh nghiệm, chuỗi ngày, vàng, số chặng; nhiệm vụ hôm nay; câu cần ôn; lối vào Kỳ thi.
- Không có migration. Kiểm thử: `student-nav.test.cjs`, `assignments.spec.ts` (học sinh thấy giáo viên của lớp).
- Ảnh 2, 6, 7 người dùng nhắc trong yêu cầu không có trong cuộc trò chuyện nên bố cục nhập mã và lộ trình làm theo mô tả chữ.

## Sửa luồng phân công: giáo viên HK1 vẫn thấy lớp khi đã sang HK2 mà chưa phân công HK2 (16/11/2026)

- Lỗi người dùng báo: quản trị trường thấy giáo viên đã phụ trách lớp (năm học 2020-2021, học kỳ 1) nhưng trang giáo viên báo "Bạn chưa phụ trách lớp nào", Thống kê lớp "Chưa có lớp nào". Nguyên nhân: "giáo viên đang phụ trách" chỉ lấy phân công của học kỳ hiện tại tính theo ngày; năm học 2020-2021 đã qua ngày bắt đầu HK2 nên hệ thống coi là HK2, lớp chưa có giáo viên HK2.
- Migration **069**: học kỳ hiện tại chưa có phân công thì giáo viên của học kỳ gần nhất trước đó tiếp tục phụ trách; phân công HK2 cho người khác thì giáo viên HK1 hết quyền như trước. Áp dụng cho mọi chỗ dùng `app_current_class_teachers` (Lớp học, Thống kê lớp, bài tập, đề kiểm tra, đơn đổi giáo viên, danh sách lớp của học sinh).
- Thống kê lớp khi chưa có lớp ghi rõ dashboard sẽ hiện gì khi được phân công. Kiểm thử: `class_semesters.spec.ts` (tái hiện đúng lỗi khi chưa có 069).

## Trang giáo viên đợt 2: gọn lớp học, bỏ "+ Tạo", PDF thống kê như danh sách lớp, thư gửi người được chọn cùng trường (16/11/2026)

- **Lớp học**: chưa được phân công thì trang trống (chỉ lời chào và dòng "Chưa có lớp nào được phân công."). Trong lớp chỉ còn mã tham gia, đóng / mở tham gia, đơn đổi giáo viên và danh sách học sinh (tìm, duyệt xin rời lớp). Đã bỏ các mục Đội, Luật lớp, Trận đánh, Thưởng/phạt, Bài tập, Tiến độ, Thông báo và nút Thêm học sinh / Nhập từ Excel (quản trị trường xếp lớp, học sinh vào bằng mã). Bỏ nút "+ Tạo" ở thanh đầu. API máy chủ của các phần này còn giữ vì đề kiểm tra (bài thi), học sinh và quản trị trường dùng chung.
- **Thống kê lớp – Xuất PDF**: trình bày như PDF danh sách lớp của quản trị trường (`officialPdf`): phần đầu nhà trường (logo, UBND, tên trường), quốc hiệu, địa danh – ngày, tiêu đề "Báo cáo thống kê lớp …", các dòng khoảng thời gian / giáo viên / sĩ số, các bảng I. Tổng quan, II. Học sinh, III. Tiến độ từng chặng, IV. Học sinh cần hỗ trợ, V. Chủ đề cần ôn, VI. Bài tập, chỗ ký Giáo viên phụ trách và Hiệu trưởng. File Excel giữ bố cục cũ.
- **Nội dung đã gửi**: "Soạn thư" có ô Đến chọn người nhận trong danh sách cùng trường theo nhóm Quản trị trường / Giáo viên / Học sinh (tìm theo tên, mã; học sinh kèm lớp; chọn từng người hoặc chọn tất cả), Tiêu đề, nội dung; bỏ dòng mô tả và chữ gợi ý. Đính kèm câu hỏi / bộ đề / hành trình là tùy chọn và cần có quản trị viên trường trong người nhận (tạo yêu cầu duyệt vào kho chung). Mọi người nhận được thông báo "Thư mới: …" ở chuông / mục Thông báo; thư đã gửi hiện người nhận và ai đã đọc. Yêu cầu duyệt gửi trước đó vẫn hiện trong hộp thư.
- Migration **070** (`hk_messages`, `hk_message_recipients`); API `GET /api/content/messages`, `GET /api/content/messages/recipients`, `POST /api/content/messages`, `GET /api/content/messages/:id`; đọc thông báo thì cập nhật "đã đọc". Kiểm thử: `sprint4.spec.ts`, `analytics.spec.ts`, `student-nav.test.cjs`, `assessment-ui.test.cjs`.

## Đợt 3 (16/11/2026): sửa lỗi xuất PDF của giáo viên, gọn Trợ lý AI giáo viên, nhập vai chuyển sang học sinh, lịch sử trò chuyện như ChatGPT

- **Lỗi "Lỗi máy chủ" khi giáo viên xuất PDF** (Thống kê lớp, Ngân hàng câu hỏi): trường có logo đã xác minh thì bước lấy logo đọc bảng `app_school_logo_assets` trong phạm vi quyền của trường (`dong_a_workspace_scope`), mà bảng này không cấp quyền cho vai trò đó → "permission denied". Sửa: `DatabaseService.systemRead` (chỉ câu SELECT) đọc logo bằng kết nối máy chủ, ra ngoài phạm vi trường; `schoolPdfLogo` dùng hàm này. Kiểm thử `analytics.spec.ts` tái hiện đúng lỗi với trường có logo.
- Lớp học của giáo viên bỏ nút **Sửa thông tin**.
- Trợ lý AI của giáo viên bỏ thẻ **Soạn Câu hỏi & Kịch bản** (soạn câu hỏi nháp bằng AI, gợi ý kịch bản tiết học) và **Nhập vai Danh tướng**; còn Tra cứu Sử liệu, Số hóa Đề Word & Trộn đề, thống kê chủ đề học sinh hỏi. API máy chủ của phần soạn câu hỏi / kịch bản còn giữ.
- **Nhập vai danh tướng** chuyển sang học sinh (Hỏi Tiểu Tướng → "Nhập vai danh tướng"): chọn nhân vật bằng thẻ có danh hiệu và câu nói tiêu biểu (Trần Hưng Đạo, Trần Quốc Toản, Trần Thủ Độ, Trần Bình Trọng, Trần Nhân Tông, Trần Khánh Dư, Phạm Ngũ Lão, Yết Kiêu); danh sách nhân vật vẫn lấy từ hồ sơ đã công bố; cần bật mô hình AI.
- **Lịch sử trò chuyện như ChatGPT**: cột bên trái `ConversationSidebar` (Cuộc trò chuyện mới, "Gần đây" theo ngày, cuộc đang mở tô nổi, xóa từng cuộc) ở Hỏi Tiểu Tướng (học sinh) và Tra cứu Sử liệu (giáo viên); điện thoại vẫn mở lịch sử bằng nút "Lịch sử". Cuộc trò chuyện vẫn lưu ở máy chủ như trước (`/api/ai/conversations`).
- Không có migration. Kiểm thử: `analytics.spec.ts`, `ai-profile.test.cjs`.

## Đợt 4 (16/11/2026): Tiểu Tướng của học sinh như giáo viên, Tin nhắn kèm mã lớp, danh mục lớp trước khi vào học, Chiến dịch theo ba phần và bản đồ kéo ra

- **Hỏi Tiểu Tướng (học sinh)**: trước đây báo "Kho tư liệu còn trống" và "Trò chuyện nhập vai cần bật mô hình AI" vì trạng thái chỉ xét kho chỉ mục và LLM, trong khi trang giáo viên trả lời bằng mô hình NLP Đông A (Python). Nay `status()` coi mô hình Python đang chạy / đang khởi động là sẵn sàng và bật nhập vai; 8 danh tướng nhập vai chọn theo `slug` (Trần Hưng Đạo, Trần Quốc Toản, Trần Thủ Độ, Trần Bình Trọng, Trần Nhân Tông, Trần Khánh Dư, Phạm Ngũ Lão, Yết Kiêu). Mô hình không chạy thì như cũ.
- **Tin nhắn**: "Nội dung đã gửi" của giáo viên đổi tên Tin nhắn, thêm thư mục Hộp thư đến (`GET /api/content/messages/inbox`, `POST /api/content/messages/:id/read` – đánh dấu đã đọc cả thông báo), "Tất cả thư đã gửi" → "Đã gửi". Soạn tin có ô **Gửi kèm mã tham gia lớp** (chỉ lớp giáo viên đang phụ trách theo `app_current_class_teachers`; migration 071 `hk_messages.class_id`), nội dung tự thêm dòng "Mã tham gia lớp X: …".
- **Học sinh chưa vào lớp**: menu chỉ còn Lớp học, Tin nhắn, Trợ giúp (mục khác mở ra cũng chuyển về Lớp học). Lớp học (`GET /api/student/class-catalog`) là danh mục lớp đang hoạt động của trường, nhóm theo HKn-năm học (giống trang danh mục khóa học của Moodle): thẻ lớp có khối, năm học, giáo viên, sĩ số, "Em đã ở trong lớp"; không trả mã tham gia. Bấm lớp mở trang **Đăng ký tham gia** nhập mã; `POST /api/student/join-class` nhận thêm `class_id` và từ chối mã của lớp khác. Tin nhắn có mã lớp hiện thẻ mã và nút **Vào lớp** (mở trang đăng ký với mã điền sẵn). Vào lớp xong mới hiện Chiến dịch, Nhập vai, Câu hỏi ôn tập, Kỳ thi, Tư liệu, Bộ thẻ, Hỏi Tiểu Tướng. Mục Tin nhắn có số tin chưa đọc; chuông thông báo loại tin nhắn mở Tin nhắn.
- **Chiến dịch**: trang đầu chỉ có ba thẻ phần (Phần 1 · 1258, Phần 2 · 1285, Phần 3 · 1287–1288, kèm số chặng / sao đã đạt), bấm thẻ mở trang phần đó: lộ trình uốn lượn các chặng, đổi phần bằng thanh chọn, nút **Kéo bản đồ ra / Thu bản đồ** mở bản đồ gốc Wikipedia với số chặng đúng vị trí cạnh lộ trình (màn hẹp mở dạng tấm trượt). Trang bản đồ cũ (bản đồ + bảng chặng) đã xóa vì trùng.
- Kiểm thử: `sprint4.spec.ts` (gửi mã lớp, lớp không phụ trách bị từ chối, hộp thư đến, đánh dấu đã đọc, danh mục không lộ mã, mã sai lớp bị từ chối), `ai.spec.ts`, `migrations.spec.ts`; frontend `student-nav.test.cjs`, `assessment-ui.test.cjs`; chụp thử luồng học sinh chưa có lớp → tin nhắn → vào lớp → ba phần → lộ trình → kéo bản đồ.

## Đợt 5 (16/11/2026): danh sách lớp nằm trong Chiến dịch, mỗi phần là bản đồ có các chặng

- Người dùng gửi ảnh trang lộ trình (không có bản đồ), trang lộ trình + bản đồ kéo ra ("sai") và ảnh khung bản đồ ("phải giống"): trang một phần nay **chỉ là bản đồ gốc Wikipedia** với số thứ tự, trạng thái, sao của từng chặng, đường nối các chặng (bản đồ là lộ trình của phần), nút Học tiếp ở đầu trang, chú thích trạng thái và ghi nguồn bên dưới. Bản đồ thu vừa khung nhìn (`height - 330`). Đã xóa `UnitPath`/`PathNode` và nút "Kéo bản đồ ra".
- "Lớp học phải nằm chung với Chiến dịch": bỏ menu Lớp học; Chiến dịch mở danh sách lớp trước (`StudentCatalog`): lớp của em có "Vào học" → ba phần; lớp khác → trang đăng ký nhập mã → vào học ngay. Ba phần có nút quay lại "Lớp học" và thanh lớp đang học (`ClassBar`, thay thẻ nhập mã cũ `ClassStrip`). Lớp đã chọn nhớ trong bộ nhớ + `sessionStorage` của thẻ trình duyệt (chỉ mã người dùng, mã lớp) nên chuyển mục / tải lại vẫn ở ba phần; đăng nhập lại thì bắt đầu từ danh sách lớp. Chưa vào lớp nào: menu chỉ Chiến dịch, Tin nhắn, Trợ giúp; Tin nhắn → Vào lớp mở trang đăng ký với mã điền sẵn.
- Không đổi máy chủ, không có migration. Kiểm thử: `student-nav.test.cjs`; chụp thử danh sách lớp → ba phần → bản đồ từng phần (1366, 1920, điện thoại) → bảng chặng, và luồng chưa có lớp → Tin nhắn → đăng ký → ba phần.

## Đợt 6 (16/11/2026): lộ trình + bản đồ sa bàn bên dưới; Đánh giá năng lực ở Hỏi Tiểu Tướng

- Người dùng: bấm một phần phải ra lộ trình như trước (thẻ phần + đường uốn lượn các chặng, Rồng Con), phần trống bên dưới ghép bản đồ "giống ảnh sa bàn". Khôi phục `UnitPath`/`PathNode`/`PathDots` nguyên văn từ 1a84215; thẻ phần trên trang này chỉ là thẻ thông tin ("Bản đồ bên dưới"). Bản đồ gốc Wikipedia ngay dưới lộ trình: nhãn "số. tên chặng" + ngày, đường nối các chặng nét đứt có viền trắng, khung chú thích "Sa bàn: …" (số chặng, tên các chặng, hướng dẫn bấm) đặt ngay dưới bản đồ để không che chú giải gốc. Ảnh mẫu của người dùng là tranh minh họa kiểu AI (chữ Hán, địa danh bịa) nên chỉ lấy cách trình bày.
- "Lấy chức năng đánh giá năng lực của học sinh bên nhánh feat/ai-engine-and-api-integration, chỉ lấy đúng phần này": nhánh đó (9f82487) đã nằm trong lịch sử `main`, các tệp `AiHubDashboard.tsx`, `PersonalizedRoadmapView.tsx`, `bkt-profile.ts` còn nguyên nhưng trang học sinh xây lại không gắn vào. Tách đúng khối "Chẩn đoán Năng lực BKT & Chủ điểm cần ôn" + bảng "Cơ chế AI Theo dõi Năng lực (BKT)" sang `components/ai/BktAssessment.tsx` (bỏ nút Mở Lộ trình theo ngày, Luyện ngay, Học ngay, Học tiếp vì gắn với màn cũ), gắn thành mục thứ ba "Đánh giá năng lực" của Hỏi Tiểu Tướng; "Hỏi Tiểu Tướng" trên từng chủ điểm mở Hỏi đáp và gửi câu hỏi (dùng `initialQuestion` sẵn có của `ChatPanel`). Không sửa máy chủ; dữ liệu đánh giá đọc từ bài làm (`hk_attempt_answers`, gồm Kỳ thi), câu sai và câu hỏi AI – chưa tính câu trả lời trong Hành trình Đông A (`hk_saga_answers`).
- Không có migration. Kiểm thử: `student-nav.test.cjs`, `ai-profile.test.cjs`; chụp thử lộ trình + bản đồ (1366, 1920, điện thoại), Đánh giá năng lực (mô hình Python chạy trên máy thử) và nút Hỏi Tiểu Tướng.

## Đợt 7 (16/11/2026): ba phần nối nhau trên trang bản đồ, Rồng Con đi trên bản đồ; thanh đầu học sinh có logo, bỏ nút loa

- Người dùng: xóa lộ trình uốn lượn, thẻ phần có ảnh "Bản đồ bên dưới" và dòng "Bản đồ: Lưu Ly, Wikimedia Commons… Vị trí các chặng do nhóm phát triển đánh dấu trên bản đồ"; lướt xuống vẫn thấy Phần 2, Phần 3; "cho nhân vật khủng long đi theo bản đồ". `CampaignScreen` nay tải cả ba phần (`PartSection`: nhãn PHẦN n · năm, tên, tiến độ, bản đồ, khung Sa bàn), thanh chọn phần và nút ở trang Chiến dịch cuộn tới phần tương ứng (`scrollRef` của `SagaPage`, khóa màn `key="campaign"` để đổi phần / mở chặng không dựng lại trang). `SagaMap` có `mascotId`: Rồng Con (`Mascot`) đi theo đường nối từ chặng trước tới chặng đang học (`Animated`, 1,6 giây; bỏ qua khi `prefers-reduced-motion`). Ghi công bản đồ vẫn ở trang Thông tin hình ảnh.
- "Khôi phục header cho trang học sinh và xóa cái loa": `AdminWorkspace` hiện `BrandLogo` cho cả học sinh như các cổng khác; bỏ nút bật / tắt âm thanh, âm thanh trò chơi luôn tắt (tắt luôn lựa chọn đã bật trước đây trong `localStorage`).
- Không có migration, không đổi máy chủ. Kiểm thử: `student-nav.test.cjs`, `admin-shell.test.cjs`; chụp thử ba phần (1366, điện thoại), bấm Phần 3 cuộn đúng, đo vị trí Rồng Con theo thời gian (đi từ chặng 1 tới chặng 2).

## Đợt 8 (16/11/2026): bản đồ không cuộn riêng, thẻ phần không ảnh bản đồ, tên trong bảng dùng Manrope

- "Đừng có cuộn như ảnh 1": bản đồ Phần 2 (ảnh dọc, các chặng sát nhau) trước đây tự phóng to rồi cuộn trong khung. Nay cỡ mặc định vừa chiều cao khung nhìn, nới rộng thêm tới tối đa bề ngang khung khi chặng quá sát; khung bản đồ cao theo ảnh nên trang cuộn chung, không có thanh cuộn riêng (chỉ khi bấm phóng to mới cuộn / kéo trong bản đồ). Nhãn, "Bắt đầu", sao và Rồng Con được đẩy vào trong mép bản đồ (trước đây nhãn sát mép làm điện thoại có thanh cuộn ngang). Cuộn tới phần được bấm tính từ chiều cao các phần phía trên và cuộn lại trong ~2 giây đầu khi bản đồ còn dãn ra.
- "Hình ảnh 2 đừng để bản đồ chung vậy": ba thẻ Phần ở trang Chiến dịch bỏ ảnh thu nhỏ bản đồ, thay bằng nút viền "Vào học".
- "Dùng kiểu chữ của ảnh 2 cho ảnh 3": `NameCell` (ô Họ tên – tên đăng nhập ở bảng Người dùng, Giáo viên, Học sinh… của mọi cổng) đổi từ Newsreader đậm 17 sang Manrope đậm 15.
- Không có migration. Kiểm thử: `student-nav.test.cjs`, `people-table.test.cjs`; đo vùng cuộn trong bản đồ (0 ở 1366 và 390), vị trí đỉnh Phần 2 / Phần 3 sau khi bấm.

## Gộp nhánh feat/ai-hub-roadmap-flashcards (17/11/2026)

- Theo yêu cầu "lấy nhánh feat/ai-hub-roadmap-flashcards bỏ vô fuctionlist rồi lên main, bỏ vô phần Hỏi Tiểu Tướng": nhánh của Yujin có một commit (c9c3536) dựa trên acf11a2, sửa 4 tệp giao diện: `components/ai/StudentAiHub.tsx` (mới), `AiHubDashboard.tsx` (thêm `embedded` để nhúng trong trang không lồng ScrollView), `StudentApp.tsx` (mục Hỏi Tiểu Tướng dùng `StudentAiHub`; `tab=ai` cũ chuyển sang `tab=hoi`), `ai-profile.test.cjs`. Gộp tự động không xung đột với các đợt 7–8; không có tệp của cổng quản trị tổng / quản trị trường.
- Hỏi Tiểu Tướng nay có hai chế độ: Trung tâm AI (AI Tutor, Lộ trình cá nhân hóa, Flash Cards, Chẩn đoán năng lực BKT; "Luyện ngay" mở Câu hỏi ôn tập, "Học ngay" mở Chiến dịch) và Tiểu Tướng & Lịch sử chat (Hỏi đáp, Nhập vai danh tướng, Đánh giá năng lực).
- Kiểm thử: frontend 178/178 (thêm kiểm thử của nhánh); chụp thử Trung tâm AI, Lộ trình, Flash Cards, Tiểu Tướng (máy tính, điện thoại), không có lỗi trên trang. Không đổi máy chủ, không có migration.

- 17/11/2026 (sau khi gộp): người dùng yêu cầu bỏ mục "Đánh giá năng lực" trong chế độ Tiểu Tướng & Lịch sử chat (trùng với Chẩn đoán năng lực BKT của Trung tâm AI) và biểu tượng 👋 ở tiêu đề Trung tâm AI. Đã xóa `components/ai/BktAssessment.tsx`, bỏ mục thứ ba của `TieuTuongTab` và phần gửi câu hỏi từ mục đó; sửa một dòng tiêu đề trong `AiHubDashboard.tsx` và chú thích của `StudentAiHub.tsx`. Kiểm thử `ai-profile.test.cjs` (178/178), chụp thử hai chế độ.

## Hòm báu trên bản đồ, cột bên phải kiểu Duolingo, Trung tâm AI bỏ thẻ AI Tutor (17/11/2026)

- Người dùng gửi ảnh Duolingo (bảng giải đấu, nhiệm vụ hằng ngày có hòm, nhiệm vụ tháng, cột phải có Giải đấu + Nhiệm vụ) và yêu cầu "bổ sung hộp như Duolingo" cho các màn chơi, "chỉnh ảnh 2 thành giống các ảnh Duolingo", "bỏ cái AI ở trang đầu".
- **Hòm báu** (máy chủ, migration 072): `campaign()` trả thêm `chests` (`s<id chặng>` sau mỗi chặng trừ chặng cuối, `p<số phần>` cuối phần; trạng thái `locked` / `ready` / `opened` theo `hk_gold_ledger`); `POST /api/saga/chests/:key/open` kiểm tra điều kiện (409 khi chưa xong, 404 mã sai / chặng cuối) và trao 15 vàng (hòm chặng) hoặc 40 vàng + 20 điểm (hòm cuối phần) một lần. Giao diện: hòm vẽ SVG trên bản đồ, đặt ở chỗ ít đè nút / nhãn chặng nhất dọc đoạn nối; hòm sẵn sàng có viền vàng; bấm mở hiện màn "Mở hòm báu!" với số vàng / điểm nhận được; hòm khóa báo điều kiện.
- **Cột bên phải** (`SagaRail.tsx`, thay cột cũ trong `HomeScreen`): dải chỉ số, thẻ cấp độ, Giải đấu tuần (huy hiệu hạng, "Em đang xếp hạng #n", khoảng cách tới vùng lên hạng; "Xem bảng" mở bảng nhóm với vùng lên / xuống hạng, ngày còn lại), Nhiệm vụ hằng ngày (biểu tượng theo loại, thanh "x / y", hòm báu đóng / mở; "Xem tất cả" mở nhiệm vụ tháng, ngày – còn mấy giờ, tuần – còn mấy ngày), Ôn tập nhanh, Kỳ thi. Dữ liệu từ API có sẵn `/api/game/league`, `/api/game/quests`.
- **Trung tâm AI**: bỏ thẻ "AI Tutor — Thầy Đông A" ở trang đầu (sửa một khối trong `AiHubDashboard.tsx` của Yujin); nút "Hỏi Thầy" trong chẩn đoán BKT vẫn mở AI Tutor.
- Kiểm thử: `saga.spec.ts` (hòm báu: trạng thái, 409 / 404, mỗi hòm thưởng một lần, học sinh khác không mở được), `migrations.spec.ts`, `game.spec.ts`, `league_*.spec.ts`, `deleted_archive.spec.ts`; frontend `student-nav.test.cjs`, `ai-profile.test.cjs` (178/178); chụp thử cột phải, bảng giải đấu, bảng nhiệm vụ, ba bản đồ có hòm, mở hòm, Trung tâm AI (1366, điện thoại).

## Khung ảnh đại diện và danh hiệu nhận từ hòm báu (17/11/2026)

- Yêu cầu: "khi nhận được mấy cái hòm thì cho đổi logo theo hiệu ứng, nổi viền nháy nháy danh hiệu gì đó, áp dụng giống mấy sự kiện của Liên Quân và PUBG VN". Hiểu "logo" là ảnh đại diện của học sinh (khung avatar như quà sự kiện của các game này).
- Máy chủ (không migration): danh mục cố định – khung Đông Bộ Đầu (Hiếm, hòm cuối Phần 1), Chương Dương (Sử thi, Phần 2), Bạch Đằng (Huyền thoại, Phần 3); danh hiệu Tân binh Sát Thát (1 hòm), Hiệu úy Đông A (3), Tướng quân Đông A (6), Hào kiệt Đông A (10), Đại tướng Hào Khí Đông A (13 = mọi hòm). Mở khóa tính từ `hk_gold_ledger` lý do `chest`; món đang dùng lưu ở `hk_players.appearance` (`saga_frame`, `saga_title`, gộp bằng `||` nên không mất ngoại hình nhân vật cũ). `openChest` trả `unlocked` (món mới mở) và tự trang bị khi ô đang trống; `GET /api/saga/cosmetics`, `POST /api/saga/cosmetics/equip` (chỉ món đã mở, `null` = bỏ; 409 chưa mở, 404 mã lạ, 422 sai định dạng); `/api/saga/home` trả `look`.
- Giao diện: `SagaLook.tsx` – `FramedAvatar` (vòng conic-gradient xoay, quầng sáng nhịp thở, tia lấp lánh cho khung huyền thoại), `TitleBadge` (nền chuyển màu theo độ hiếm, viền sáng nhấp nháy, vệt sáng chạy ngang cho Sử thi / Huyền thoại), `WardrobeSheet` (Kho trang phục: xem trước, chọn khung / danh hiệu, món khóa ghi điều kiện). Hiện ở thanh đầu trang học sinh, thẻ chiến binh đầu cột phải, hàng "Em" của bảng giải đấu, màn "Mở hòm báu!" (MỞ KHÓA KHUNG / DANH HIỆU). Bật giảm chuyển động thì đứng yên.
- Kiểm thử: `saga.spec.ts` (món mở khóa khi mở hòm, tự trang bị, kho, trang bị / bỏ, 409 / 404 / 422, học sinh khác), `game.spec.ts`; frontend 178/178; chụp thử mở hòm cuối phần (mở khóa khung + danh hiệu), Kho trang phục (máy tính, điện thoại), thanh đầu, bảng giải đấu; đo phép xoay của khung theo thời gian.

- 17/11/2026 (tiếp): "áp dụng cho logo ở hồ sơ theo sự kiện khi nhận hòm xong; trước tiên cho chọn logo tạm có sẵn giống ô Set your status (ảnh Duolingo) mà theo nhân vật của tôi". Hồ sơ cá nhân của học sinh: ảnh 56 px có khung + danh hiệu đang dùng; khối "Chọn ảnh đại diện nhân vật" = lưới ô vuông bo góc (ô đầu là ảnh / chữ cái của em, 6 Rồng Con, 6 danh tướng), ô đang dùng có dấu tích; chọn xong cập nhật ngay thanh đầu, cột phải, bảng giải đấu, Kho trang phục (có thêm mục "Ảnh đại diện nhân vật"). Máy chủ: danh sách mã `AVATARS` trong `saga.service.ts`, lưu `saga_avatar`, mã lạ 404; không migration. Các cổng quản trị và giáo viên giữ hồ sơ như cũ (prop tùy chọn). Kiểm thử: `saga.spec.ts`, `student-nav.test.cjs`; chụp hồ sơ (máy tính, điện thoại), thanh đầu, cột phải.

## Sửa lỗi "máy tôi chạy được, máy người khác thiếu chức năng / AI báo không kết nối được máy chủ" (17/11/2026)

- Nguyên nhân 1 (đã tái hiện): bản build dùng `Array.prototype.toSpliced` (Chrome 110 / Safari 16), `findLast`, `findLastIndex` (Chrome 97 / Safari 15.4) trong bộ điều hướng expo-router / React Navigation. Mô phỏng trình duyệt thiếu các hàm này: học sinh bấm "Quay lại" ở bản đồ là văng `findLastIndex is not a function`, trang trắng, mọi menu sau đó không chạy. Máy người dùng là Chrome 157 nên không gặp. Sửa: `frontend/lib/polyfills.ts` (toSpliced, toSorted, toReversed, with, findLast, findLastIndex, at, String at / replaceAll, Object.hasOwn), import đầu tiên ở `app/_layout.tsx`. Chạy lại kịch bản mô phỏng: học sinh (menu, bản đồ, Quay lại, Back / Forward), giáo viên (9 mục), quản trị trường (7), quản trị tổng (6) – không còn lỗi.
- Nguyên nhân 2: Render gói miễn phí ngủ sau 15 phút không có người dùng và khởi động lại sau mỗi lần triển khai; người vào lúc đó chờ máy chủ thức (~30–60 giây) rồi câu hỏi AI chờ mô hình Python nạp (trước đây tới 240 giây) → trình duyệt hết giờ chờ 75 giây → "Không kết nối được máy chủ". Sửa: trang gọi `wakeServer()` (`/api/health`) ngay khi mở; câu hỏi AI chờ mô hình tối đa 25 giây rồi trả 503 "Tiểu Tướng đang khởi động mô hình… chờ khoảng 30 giây rồi hỏi lại" (không tạo cuộc trò chuyện, không tính lượt), các lời gọi Python khác cũng chỉ chờ 25 giây rồi dùng cách trả lời dự phòng; `aiAsk` chờ 120 giây; câu báo lỗi kết nối / 502–504 nói rõ máy chủ có thể đang khởi động; yêu cầu GET tự thử lại một lần.
- Không đổi cơ sở dữ liệu. Kiểm thử: `tests/old-browser.test.cjs` (polyfill chạy trong môi trường JavaScript đã xóa các hàm), frontend 181/181, backend `ai.spec.ts`, `ai_bkt_profile.spec.ts`.
- Còn lại (cần người dùng quyết): muốn hết hẳn độ trễ lần đầu thì phải giữ máy chủ thức (gói trả phí của Render, hoặc lịch gọi /api/health định kỳ – tốn gần hết 750 giờ miễn phí / tháng của tài khoản Render).

## Hòm báu bí ẩn: mở rương kiểu game (17/11/2026)

- Yêu cầu: "mở rương thì nhận được gì cho hấp dẫn, mang tính gamification, vui khi nhận quà, đặc biệt thú vị, tạo vẻ ngạc nhiên muốn có được nó".
- Máy chủ: `rollChest(userId, key, kind)` (thuần, SHA-256 `donga-chest:v1:<user>:<hòm>`) chọn độ hiếm theo tỉ lệ công bố và số vàng trong khoảng (Thường 10–20; Hiếm 20–35 + 10 điểm; Sử thi 35–60 + 25 điểm + 1 Khiên giữ chuỗi; Huyền thoại 60–100 + 50 điểm + 1 Khiên); hòm cuối phần không có Thường, +20 điểm. Kết quả cố định: mở lại / gọi lại API vẫn cùng độ hiếm và không thưởng thêm. Khiên giữ chuỗi cộng vào `hk_players.freezes` nếu chưa đủ `streak.freeze_max`, đủ rồi thì đổi 15 vàng. Danh sách hòm trả `max_gold`, `odds`, không trả độ hiếm. Kết quả mở trả `rarity`, `freeze`, `freeze_as_gold`, `opened/total`, `next` (danh hiệu kế tiếp còn mấy hòm). Không migration.
- Giao diện `SagaChest.tsx` (Modal nền tối): "HÒM BÁU BÍ ẨN" / "HÒM BÁU LỚN · CUỐI PHẦN", hòm rung chờ "Chạm vào hòm để mở!" kèm tỉ lệ; chạm thì rung mạnh và gọi máy chủ (ít nhất 1,1 giây hồi hộp) → lóe trắng → tia sáng xoay theo màu độ hiếm, hòm mở có vàng → bảng "HIẾM! / SỬ THI! / HUYỀN THOẠI!" nảy lên → vàng (đếm lên), điểm, Khiên bật ra lần lượt → khung / danh hiệu mở khóa → "Còn N hòm nữa để mở danh hiệu …" với thanh tiến độ. Hòm sẵn sàng trên bản đồ nảy nhẹ (`Bounce`). Đóng màn thì tải lại bản đồ và trang chủ.
- Thiết kế có trách nhiệm cho học sinh: không bán hòm, không tiền thật, chỉ nhận bằng học; công bố tỉ lệ; kết quả không "quay lại" được nên không khuyến khích chơi may rủi lặp lại.
- Kiểm thử: `saga.spec.ts` (tỉ lệ trên 4 000 lượt tung, hòm cuối phần không có Thường, khoảng vàng / điểm / khiên đúng độ hiếm, cố định khi mở lại, không lộ độ hiếm trên bản đồ), `game.spec.ts`, `migrations.spec.ts`; frontend `student-nav.test.cjs`; chụp các pha mở hòm (chờ, rung, lóe sáng, kết quả) trên máy tính và điện thoại.

## Sửa dứt điểm lỗi trình duyệt cũ và máy chủ ngủ (18/11/2026)

- Trình duyệt cũ: quét toàn bộ bản build (16 tệp) – cú pháp phân tích được ở ES2022, không có khối `static {}`, tên riêng `#x`, regex nhìn lùi (Safari 15 vẫn chạy); hàm mới còn thiếu vá: `requestIdleCallback` / `cancelIdleCallback` (Safari không có, một thư viện điều hướng gọi thẳng), `crypto.randomUUID` (Safari < 15.4; giả lập thiếu hàm này thì menu giáo viên / quản trị trường không hiện), `Promise.withResolvers`. `define()` chỉ coi là đã có khi đúng là hàm. Thêm `frontend/scripts/check-browser-support.cjs` + `npm run check:browsers` vào CI (job Frontend sau build): gặp cú pháp mới hơn hoặc hàm mới chưa vá là đỏ. Mức hỗ trợ: Chrome 80+ (Windows 7/8.1), Safari 14.1+ (iOS 14.5+), Firefox 75+.
- Giả lập Safari cũ (xóa toSpliced, findLast, findLastIndex, at, toSorted, toReversed, with, String.at, requestIdleCallback, crypto.randomUUID): học sinh (menu, bản đồ, Quay lại, Back / Forward), giáo viên 9/9 mục, quản trị trường 7/7, quản trị tổng 6/6 – không lỗi JS.
- Máy chủ ngủ: theo yêu cầu của người dùng, thêm `.github/workflows/keep-alive.yml` (mỗi 10 phút gọi `/api/health?warm=ai`, không bí mật); `/api/health?warm=ai` gọi `AiTutorService.warm()` nạp lại mô hình Python nếu đang tắt (chỉ trên Render, giãn 3 phút sau lần thất bại). Lưu ý: dùng gần hết 750 giờ miễn phí / tháng của tài khoản Render.
- Kiểm thử: `tests/old-browser.test.cjs` (polyfill trong môi trường thiếu hàm, bộ kiểm tra bắt cú pháp / hàm xấu, workflow keep-alive), `health.spec.ts` (`?warm=ai`), `ai.spec.ts`.
- Sau khi triển khai 3851100: lúc Render vừa khởi động bộ nhớ trống còn 277/280 MB nên mô hình AI không nạp (chế độ dự phòng); gọi `?warm=ai` sau 3 phút đã nạp lại được (sẵn sàng sau 16,1 giây). Thêm: khi khởi động mà thiếu bộ nhớ thì tự thử nạp lại sau 1, 2, 4 phút.

- 18/11/2026 (tiếp): lịch GitHub `keep-alive.yml` ở trạng thái `active` (API) nhưng sau hơn 1 giờ, kể cả khi đổi cron sang `*/10 * * * *`, không chạy lần nào – lịch của GitHub chỉ chạy "theo khả năng". Thêm lớp chính trong máy chủ: `KeepAlive` (`src/platform/keep-alive.ts`) tự gọi `RENDER_EXTERNAL_URL/api/health?warm=ai` sau 1 phút rồi mỗi 10 phút; `/api/health` có `keep_alive` để kiểm chứng. Lịch GitHub giữ làm dự phòng. Kiểm thử `keep_alive.spec.ts`, `health.spec.ts`, `sprint1.spec.ts`.

## Trang Trường học của quản trị tổng (18/11/2026)

Theo 9 ý người dùng gửi kèm ảnh chụp:

1. **Thêm trường không hiện mã trường** (mã do hệ thống tự cấp khi lưu, hiện ở hộp "Đã thêm trường").
2. **Chọn trường trong danh mục thì địa chỉ tự cập nhật**: địa chỉ dạng mới của danh mục, không có thì ghép số nhà – đường + phường / xã + tỉnh / thành; ô "Địa chỉ (tự cập nhật)" chỉ đọc.
3. **Bỏ phần "Quản trị viên trường đầu tiên"** khỏi Thêm trường; tạo xong có nút "Thêm quản trị viên trường" mở hộp Tạo tài khoản quản trị với trường chọn sẵn (`CreateSchoolAdminSheet` có `initialSchoolId`). API vẫn nhận `admin` cho client cũ.
4. **Chi tiết trường** hiện địa chỉ (tự ghép khi chưa lưu), phường / xã, tỉnh / thành, ngày tạo, ngày kết thúc.
5. **Cột "Ngày kết thúc"** (ngày vô hiệu hóa, migration 073 `app_schools.deactivated_at`; bật lại thì xóa; trường tắt từ trước không có nhật ký thì "Không rõ ngày").
6. **Sửa trường**: bỏ ô "Logo riêng (liên kết https…)", thay bằng **tải ảnh logo** (PNG/JPG/WEBP/GIF ≤ 2 MB, máy chủ thu về WebP ≤ 160px, lưu `app_school_logo_assets`, đường dẫn `/api/school-logos/u/<sha256>.webp` – luôn thắng logo danh mục ở danh sách, trang đăng nhập riêng, PDF; "Bỏ logo tải lên" thì về logo danh mục); **Mã trường là ô xám, không sửa được** (mọi ô chỉ đọc của cổng quản trị: nền xám, chữ nhạt, con trỏ "không được").
7. (Không có ý 7 trong tin nhắn.)
8. **Bỏ quận / huyện**: khu vực theo mô hình hai cấp từ 01/07/2025 – chọn tỉnh / thành (34) và phường / xã / đặc khu (gõ để tìm), máy chủ kiểm tra; quận / huyện cũ chỉ còn để tra cứu danh mục và nhắc chọn lại (`components/admin/SchoolPlace.tsx`, `lib/admin-units.ts`, `backend/src/admin/admin-units.ts`; xem `docs/DANH_MUC_TRUONG.md`).
9. **Nút gạt** thay hai nút chữ "Vô hiệu / Kích hoạt" (`Switch` trong `components/ui.tsx`, vẫn hỏi xác nhận vì vô hiệu hóa thu hồi mọi phiên của trường).

Cổng quản trị trường làm tương ứng: Sửa thông tin trường có mã trường xám, tỉnh / thành – phường / xã – địa chỉ tự ghép, tải logo; khối lớp bật / tắt bằng nút gạt. Kiểm thử: `backend/test/school_place.spec.ts`, migration 073 trong `migrations.spec.ts`, `frontend/tests/school-link.test.cjs`.

## Người dùng và Mật khẩu tài khoản của quản trị tổng (18/11/2026)

Theo 10 ý người dùng gửi kèm ảnh (người dùng chọn qua câu hỏi: lưu để quản trị tổng xem được mật khẩu, nút gạt = khóa / mở tài khoản, thêm lọc cột STT):

1. **Logo trường chỉ lưu khi bấm Lưu**: chọn ảnh chỉ xem trước (`SchoolLogoField` + `saveStagedLogo`), bấm Hủy thì giữ logo cũ (quản trị tổng và quản trị trường).
2. **Tạo tài khoản quản trị**: ô Họ và tên không còn danh sách thả xuống; họ tên phải **viết hoa chữ cái đầu mỗi từ** ("Nguyễn Vũ Đức Anh"; "Nguyễn vũ Đức Anh" bị từ chối, có nút "Dùng “…”" sửa nhanh). Máy chủ kiểm tra cùng quy tắc khi tạo tài khoản quản trị và khi đổi họ tên ở hồ sơ (`nameCaseError`; `frontend/lib/person-name.ts`).
3. Bỏ ghi chú quy ước tên đăng nhập / mật khẩu trong hộp tạo; hộp không phải cuộn (ô email chỉ mở gợi ý khi gõ).
4. Danh sách Người dùng (và giáo viên, học sinh của quản trị trường) không hiện tên đăng nhập dưới họ tên.
5. Cột Trạng thái là **nút gạt Hoạt động ↔ Khóa** (khóa hỏi lý do; `useAccountLock` + `AccountActiveSwitch`, hộp thoại ở cấp danh sách).
6. Hồ sơ tài khoản có **Ngày kết thúc** (ngày khóa, `locked_at`) khi tài khoản bị khóa.
7. Hồ sơ bỏ nút "Khóa tài khoản / Mở khóa".
8. Hồ sơ bỏ nút "Đặt lại mật khẩu"; cấp lại chỉ ở mục Mật khẩu tài khoản, dùng được dù người dùng đã đổi hay chưa, luôn **theo quy ước** (DongA…); đường dẫn đặt lại cũ của API cũng cấp theo quy ước (không còn mật khẩu ngẫu nhiên kiểu "tdxj-uzhm", trừ tài khoản quản trị tổng).
9. **Hiện mật khẩu**: quản trị tổng thấy cả mật khẩu người dùng tự đổi từ 18/11/2026 (migration 074 `password_view_enc`, bản mã hóa; mật khẩu đổi trước ngày đó chỉ có băm nên không xem được – bấm Cấp lại). Quản trị trường vẫn không xem được mật khẩu tự đổi. Rủi ro đã nêu với người dùng trước khi làm: lộ bí mật máy chủ là lộ mật khẩu, người dùng hay dùng chung mật khẩu, nguyên tắc bảo vệ dữ liệu cá nhân (NĐ 13/2023).
10. Mật khẩu tài khoản: cột Trạng thái là nút gạt khóa / mở (chữ "Chưa đổi / Đã đổi mật khẩu" chuyển xuống dưới ô Mật khẩu); **lọc cột STT** (gõ số thứ tự, máy chủ trả đúng dòng đó theo các bộ lọc khác, kèm `offset`).

Kiểm thử: `backend/test/password_list.spec.ts` (xem mật khẩu đã đổi, cấp lại xóa bản cũ, lọc STT, viết hoa họ tên, không lưu cho quản trị tổng), `frontend/tests/*.test.cjs`.

## Bộ lọc có danh sách giá trị, Nhật ký gọn, ngày sinh quản trị viên trường (18/11/2026)

Theo 7 ý người dùng gửi kèm ảnh (người dùng chọn: cột IP **chỉ bỏ khỏi giao diện**, máy chủ vẫn lưu):

1. Tạo tài khoản quản trị: **email tự nhập** (không còn danh sách thả xuống tài khoản đã có; email trùng thì máy chủ báo lỗi).
2. Tên ở thanh đầu của cả bốn cổng (quản trị tổng, quản trị trường, giáo viên, học sinh) dùng **cùng kiểu chữ ô Họ tên** của bảng (Manrope đậm 15, màu mực logo).
3. Hồ sơ quản trị viên trường có **Ngày sinh** (xem và sửa; máy chủ nhận `birth_date` cho quản trị viên trường). Tài khoản tạo trước khi bắt buộc ngày sinh hiện "Chưa có" – bấm Sửa thông tin để bổ sung.
4. **Bộ lọc cột hiện danh sách giá trị thật** để chọn (trước đây chỉ có "Tất cả" và ô gõ): `SearchFilter.suggest` trong `kit.tsx`, áp cho Mật khẩu tài khoản (STT, Họ và tên, Tên đăng nhập), Người dùng, Trường học, Giáo viên / Học sinh, Lớp học; danh sách lấy theo các bộ lọc khác đang bật.
5. Nhật ký › Thao tác chỉ hiện nhãn dễ đọc, **không còn dòng đường dẫn kỹ thuật** ("POST /api/admin/users/:id/lock"); nhãn mới "Cấp lại mật khẩu tài khoản", "Khóa / mở khóa tài khoản", "Đổi logo trường".
6. Nhật ký **lọc cụ thể từng cột** (Thời điểm theo ngày, Người thực hiện, Thao tác, Kết quả, Trường; Đăng nhập: Thời điểm, Tài khoản, Cổng, Kết quả chi tiết, Thiết bị) qua `GET /api/platform/logs/facets` (giá trị trong phạm vi trường của người xem). **Bỏ cột Địa chỉ IP** khỏi giao diện và API trả cho giao diện; máy chủ vẫn lưu IP trong `app_login_events` để điều tra sự cố.
7. **Bỏ tab "Lỗi hệ thống"** khỏi giao diện; lỗi vẫn được ghi ngầm vào `hk_error_log`.

## Soạn thông báo và Hướng dẫn – FAQ (18/11/2026)

1. Soạn thông báo: chọn trường / vai trò có chip **"Tất cả các trường" / "Tất cả"** đứng đầu (đang chọn khi chưa chọn riêng; chọn riêng thì tự tắt); bỏ chú thích "(bỏ trống = …)".
2. **Hẹn giờ gửi chọn bằng lịch** (ô ngày giờ `datetime-local` của trình duyệt, `DateTimeInput` trong `kit.tsx`), nút Xóa để gửi ngay; không còn gõ "2026-11-05 07:30".
3. Thêm / sửa hướng dẫn: **Nhóm chọn trong danh sách** nhóm đã có (+ "Nhóm mới…"); ảnh minh họa và video **tải tệp lên** (kho tệp `/api/content/media`, ảnh ≤ 1,5 MB, video MP4/WebM ≤ 8 MB) hoặc dán liên kết https (migration 075 nới ràng buộc); **thứ tự hiển thị tự động** (thêm mới xếp cuối nhóm, sửa giữ nguyên; không còn ô Thứ tự). Trang Trợ giúp hiện ảnh / mở video tải lên qua `mediaUrl`.

## Thống kê bấm xem danh sách, người liên hệ = tài khoản quản trị trường, năm học tự nhập (18/11/2026)

Theo 4 ý người dùng gửi kèm ảnh (người dùng chọn: dashboard **bấm số liệu để xem danh sách**; đổi người liên hệ thì **cập nhật tài khoản và cấp lại tên đăng nhập + mật khẩu theo quy ước**, thông tin liên hệ cũ **lưu trong kho dữ liệu đã xóa**; cột Bắt đầu lúc = **thời điểm bấm kích hoạt**):

1. **Thống kê hệ thống** (quản trị tổng) và **Thống kê trường** (quản trị trường): bấm từng ô số liệu (trường, học sinh, giáo viên, lớp, người hoạt động hôm nay / 7 / 30 ngày) mở bảng cụ thể – họ tên, mã, trường, lớp, số lượt, hoạt động gần nhất, lần đăng nhập (`GET /api/analytics/details`, quản trị trường chỉ trường mình, tối đa 1.000 dòng). Biểu đồ đổi sang **cột** số nguyên mỗi ngày, bỏ đường "Trung bình 7 ngày" (ra số lẻ như 0,14 người). Bốn thẻ tóm tắt cuối trang (cơ cấu, nội dung / kết quả, sử dụng, AI – "quá rối") thay bằng một bảng **Theo từng trường** (giáo viên, học sinh, hoạt động 7 / 30 ngày, bài học, câu hỏi AI, hoạt động gần nhất) / **Theo từng lớp** ở trang trường; chi tiết cũ vẫn ở các tab Lớp và học sinh, Kết quả, Sử dụng và AI của trang trường.
2. **Sửa thông tin trường → người liên hệ** (họ tên viết hoa chữ cái đầu, email, điện thoại 10 số, ngày sinh): người liên hệ chính là tài khoản quản trị viên trường đầu tiên. Đổi thì máy chủ cập nhật tài khoản đó, **cấp lại tên đăng nhập + mật khẩu theo quy ước** (QLY + viết tắt trường + TÊN + 4 số cuối điện thoại; DongA + ngày sinh + @ + TÊN), thu hồi phiên, gửi thư tới email mới và hiện hộp thông tin đăng nhập (đổi chính mình thì phải đăng nhập lại). Người liên hệ cũ + danh tính tài khoản cũ (không mật khẩu) lưu ở `app_deleted_records` loại `replaced` một năm (migration 076). Gửi lại đúng thông tin cũ thì không cấp lại.
3. **Thêm / Sửa năm học tự nhập**: ô chữ Năm học (2027-2028) và lịch cho ngày bắt đầu / kết thúc năm học, học kỳ 1, học kỳ 2; **bỏ tự cập nhật theo khung Bộ / Sở** (danh sách chọn năm và thẻ học kỳ chỉ đọc). Năm đã có lớp thì không đổi tên năm.
4. Bảng **Năm học**: lọc mọi cột (Năm học, Học kỳ 1, Học kỳ 2, Trạng thái, Số lớp, Bắt đầu lúc, Kết thúc lúc), **Trạng thái là nút gạt** (gạt bật = kích hoạt, gạt tắt = kết thúc, có hộp xác nhận; năm đã kết thúc khóa), thêm cột **Bắt đầu lúc** (`activated_at`, migration 076 điền lại từ nhật ký thao tác).

Kiểm thử: `backend/test/password_list.spec.ts` (Bắt đầu lúc, danh sách thống kê + phạm vi trường, đổi người liên hệ cấp lại đăng nhập / phiên cũ hết hạn / lưu kho không mật khẩu), `frontend/tests/admin-shell|phone|school-terms|school-link.test.cjs`.

## Bỏ mục Khối lớp, bảng Giáo viên gọn, hồ sơ có nút gạt (18/11/2026)

Theo 8 ý người dùng gửi kèm ảnh:

1. **Bỏ mục "Khối lớp"** ở Trường và năm học: tạo hoặc kích hoạt năm học thì tự có đủ khối 6, 7, 8, 9 đang bật (migration 077 bật đủ cho các năm học chưa kết thúc đang có).
2. **Mật khẩu tài khoản**: thêm cột **Vai trò** (và **Trường** ở quản trị tổng) có nút lọc ở tiêu đề – trước đây bộ lọc vai trò / trường chỉ có ở màn hẹp.
3. Bảng Giáo viên (và Học sinh): "Số thứ tự" đổi **STT** và **lọc được** (gõ / chọn số thứ tự để hiện đúng dòng đó).
4. Thêm ô chọn **Khối** (và **Lớp**) cạnh Năm học, Học kỳ; lọc khối của giáo viên theo lớp đang dạy trong năm học / học kỳ đang chọn.
5. Bảng Giáo viên **ẩn SĐT, Email, Ngày tháng năm sinh** (xem trong hồ sơ khi bấm vào dòng); lớp chọn bằng ô chọn như Năm học, Học kỳ; cột lớp chỉ hiện các lớp khớp khối / lớp đang chọn, nhiều lớp thì "7A1, 7A2, 7A3 +2 lớp".
6. "Lớp phụ trách" đổi tên **"Lớp đang dạy"** (bảng, hồ sơ, hồ sơ cá nhân của giáo viên, PDF / Excel xuất).
7. Hồ sơ: **Trạng thái là nút gạt** khóa / mở (cùng hộp hỏi lý do / xác nhận như danh sách).
8. Hồ sơ luôn hiện **Ngày kết thúc** (ngày khóa; "Chưa kết thúc" khi đang hoạt động) và **Lớp đang dạy** dạng bảng Năm học – Khối – Lớp.

Kiểm thử: `backend/test/password_list.spec.ts` (khối tự có khi tạo / kích hoạt, lọc khối theo lớp đang dạy, lọc STT), `backend/test/sprint2.spec.ts`, `frontend/tests/teacher-excel|people-table|member-excel|school-delete|school-link|paging.test.cjs`.

## Học sinh giống Giáo viên, mã không đổi khi sửa, STT tới 1 tỷ, phần đầu văn bản theo phường / xã (19/11/2026)

Theo 7 ý người dùng gửi kèm ảnh:

1. Cột **Khối** và **Lớp đang dạy** (giáo viên) / **Lớp** (học sinh) bỏ nút lọc ở tiêu đề – đã có ô chọn Khối, Lớp cạnh Năm học, Học kỳ.
2. Form **Thêm** và **Sửa thông tin** không còn ô **Số thứ tự** (STT tự sinh).
3. **PDF / Excel xuất** (danh sách giáo viên, học sinh, lớp, mẫu xếp lớp, ngân hàng câu hỏi, báo cáo thống kê – mọi văn bản của trang quản trị trường và giáo viên): không còn "UBND QUẬN 2". Tìm hiểu quy định 2025–2026: từ 01/07/2025 trường THCS do **UBND cấp xã** quản lý (Nghị định 142/2025/NĐ-CP; văn bản của trường năm học 2025–2026 ghi "UBND PHƯỜNG … / TRƯỜNG THCS …", ví dụ Kế hoạch giáo dục số 473/KH-THCSNBK "UBND PHƯỜNG HỘI AN TÂY"). Phần đầu ghi **UBND <phường / xã của trường>** (lấy từ khu vực đã chọn, hoặc từ địa chỉ dạng mới), dòng ngày tháng "**<tên phường / xã>, ngày … tháng … năm …**" (bỏ chữ Phường / Xã như Nghị định 30/2020; tên là số hoặc tên người giữ đầy đủ). Trường còn lưu quận / huyện cũ thì không ghi cơ quan chủ quản và địa danh là tỉnh / thành – quản trị trường bấm "Sửa thông tin" chọn phường / xã mới để phần đầu đầy đủ.
4. **Sửa thông tin** giáo viên / học sinh chỉ đổi họ tên, ngày sinh, email, SĐT, giới tính; **mã đã cấp giữ nguyên** (ô mã chỉ đọc; gửi mã khác cũng không đổi) – migration 078.
5. **STT trong mã** (GOT26131019890**03**…) không dừng ở 3 chữ số: tới 1 tỷ (STT 3–10 chữ số; dải mã tạm GV / HS / LH tới 9.999.999.999) – migration 078.
6. Trang **Học sinh làm giống Giáo viên**: bảng STT, Mã học sinh, Họ và tên, Giới tính, Khối, Lớp, Trạng thái (SĐT, email, ngày sinh trong hồ sơ), ô chọn Khối / Lớp, cùng các ý 1–5.
7. **Thêm học sinh**: SĐT, email **không bắt buộc**; bỏ ô **Xếp vào lớp**. Chưa có SĐT: tên đăng nhập HS + tên + ngày sinh (ví dụ HSHoa13102013); chưa có email: không gửi thư, thông tin đăng nhập hiện trên màn hình. Cấp lại mật khẩu học sinh không cần SĐT. Giáo viên vẫn bắt buộc SĐT, email; file Excel nhập học sinh vẫn yêu cầu như cũ.

Kiểm thử: `backend/test/password_list.spec.ts` (học sinh không SĐT / email, mã giữ nguyên khi sửa, STT 10 chữ số, phần đầu PDF), `teacher_codes`, `student_codes`, `class_excel`, `sprint2`; `frontend/tests/member-excel|people-table|teacher-excel|admin-shell.test.cjs`.

## Tách Lớp học và Phân công giáo viên, tạo lớp từ Excel (19/11/2026)

Theo 5 ý người dùng gửi kèm ảnh:

1. Cột **Lớp** của bảng Học sinh chỉ ghi tên lớp (như Giáo viên), không kèm năm học.
2. Form **Tạo lớp** chỉ còn **Lớp, Học kỳ, Khối, Sĩ số dự kiến**. Thêm menu **Phân công giáo viên** ngay dưới Lớp học (trong nhóm Quản lý): giáo viên phụ trách theo học kỳ (nút "Phân công giáo viên" trong chi tiết lớp), mã tham gia lớp, thêm học sinh đã có / tạo học sinh mới vào lớp, chuyển lớp, gỡ học sinh, đề nghị đổi giáo viên. Chi tiết lớp ở mục Lớp học chỉ còn thông tin lớp, Sửa lớp, Lưu trữ, Xóa.
3. Ô chọn **Lớp** ở trang Giáo viên / Học sinh có đủ lớp: trước đây bỏ các lớp của năm học đã kết thúc nên chỉ còn "Mọi lớp" dù bảng có lớp 7A1, 7A2 (2020-2021).
4. **Xếp lớp từ Excel** (mẫu xếp lớp: Lớp, Khối, Học kỳ, Giáo viên phụ trách, học sinh) chuyển sang menu Phân công giáo viên, cùng PDF danh sách học sinh theo lớp.
5. **Tạo lớp từ Excel** theo cách nhập giáo viên / học sinh: tải file mẫu của trường và năm học (Đông A, dòng nhận diện, ngày, khối VÍ DỤ, bảng STT – Lớp – Khối – Học kỳ – Sĩ số dự kiến có ô chọn, sheet Hướng dẫn), xem trước báo lỗi từng dòng (thiếu ô, trùng lớp trong file hoặc trong năm học, số đầu tên lớp khác khối, học kỳ sai, sĩ số ngoài 1–100), lưu tạo các lớp hợp lệ. **Xuất PDF** của Lớp học theo thể thức như PDF danh sách giáo viên / học sinh: phần đầu UBND phường / xã – trường, Quốc hiệu, "DANH SÁCH LỚP HỌC", năm học, tổng số theo khối, bộ lọc đang dùng, bảng Lớp – Mã lớp – Khối – Sĩ số dự kiến – Sĩ số – Trạng thái, chỗ ký Người lập biểu / Hiệu trưởng.

Kiểm thử: `backend/test/class_excel.spec.ts` (mẫu tạo lớp, xem trước / lưu, nhập lại không trùng, PDF danh sách lớp lọc theo khối), `frontend/tests/member-excel|admin-shell.test.cjs`.

Bổ sung cùng ngày (người dùng: "thiếu import tay từng người"): trang **Phân công giáo viên** có nút **Phân công lớp** (nhập tay, như nút Tạo lớp của mục Lớp học) bên cạnh Xếp lớp từ Excel. Form gồm **Lớp \***, **Học kỳ \***, **Giáo viên phụ trách** (mã · họ tên; chọn lớp thì hiện mã lớp, mã tham gia, giáo viên đang phụ trách, sĩ số và chọn sẵn giáo viên hiện tại) và **Học sinh thêm vào lớp** (chọn theo mã, không hiện học sinh đã ở trong lớp). Học kỳ đang diễn ra mà lớp đã có giáo viên thì không đổi trực tiếp – đổi qua Đề nghị đổi giáo viên; vẫn thêm được học sinh. Dùng lại API sửa lớp và thêm học sinh có sẵn, không đổi máy chủ.

Sửa tiếp cùng ngày (3 ý): (1) **Phân công lớp chỉ phân công giáo viên** cho lớp đã tạo (Lớp – kèm giáo viên đang phụ trách, Học kỳ, Giáo viên phụ trách \*), không còn chọn học sinh trong form này. (2) **Mã tham gia đúng quy ước**: lớp chưa có giáo viên thì chưa có mã (hiện "Chưa có – phân công giáo viên"), lưu phân công xong có mã DongA + lớp + giáo viên + HK + năm học; nút "Đổi mã mới" (ngẫu nhiên) thành "Cập nhật mã theo quy ước"; migration 079 sửa dữ liệu đang có (bỏ mã ngẫu nhiên của lớp chưa từng có giáo viên, đổi mã ngẫu nhiên của lớp có giáo viên sang quy ước). (3) Cột **Trạng thái** ở Lớp học và Phân công giáo viên là **nút gạt** Hoạt động ↔ Lưu trữ (có hộp xác nhận; năm học đã kết thúc thì khóa).

## Trang học sinh "Sắc Việt" kiểu trò chơi học tập (23/11/2026)

Người dùng: "giao diện hiện giờ quá xấu… làm na ná Duolingo, mang đậm tính tự tôn dân tộc, bản sắc Việt Nam" (kèm ảnh mẫu nhân vật chibi trang phục Việt, bảng xếp hạng sân khấu); chọn chỉ tham khảo – tự vẽ mới, làm lại toàn bộ trang học sinh, đường đi kiểu Duolingo (bản đồ gốc mở bằng "Xem bản đồ"), giữ dải nút trên cùng (điện thoại có thanh mục dưới đáy). Đã làm: bảng màu giấy dó – đỏ son – vàng – xanh tre, nút / thẻ khối dày, 7 nhân vật chibi + trống đồng + 3 cảnh nền + phông sân khấu tự vẽ (`StudentArt.tsx`), thanh đầu và dải nút có huy hiệu màu, thanh mục dưới đáy trên điện thoại (`StudentWorkspace.tsx`), danh sách lớp có biển lớp kiểu hoành phi (`StudentClasses.tsx`), lộ trình uốn lượn cả ba phần trên trang chủ + bảng chặng ngay trên trang, trang Hành trình hai kiểu xem Lộ trình / Bản đồ gốc (`SagaHome.tsx`), bảng vàng sân khấu (`StudentHall.tsx`), nút đáp án khối (`SagaKit.tsx`). Không đổi API / cơ sở dữ liệu (không migration). Chi tiết `docs/GIAO_DIEN_HOC_SINH.md`.

## main thay bằng nhánh feat/giao_dien_hs_than_thien (29/11/2026)

Người dùng: "lấy nhánh feat/giao_dien_hs_than_thien bỏ vô nhánh fuctionlist và lên main; AI Gemma E4B bỏ đi; nhánh feat/giao_dien_hs_than_thien có bao nhiêu thì bỏ vô hết, nhánh main và fuctionlist có gì thì bỏ hết".

- Mã nguồn = nhánh `feat/giao_dien_hs_than_thien` (268911c). Mã của main sau 24/11 đã bỏ, vẫn còn trong lịch sử Git (commit gộp có cả hai nhánh làm cha):
  - trang học sinh "Binh thư Sát Thát";
  - các sửa trang chủ 26–27/11;
  - Đổi tướng hiệu;
  - Gemma 4 trên GPU máy giáo viên, bỏ giới hạn lượt khi dùng Gemma.
- Migration:
  - Supabase đã chạy 083–085 của main nên ba tệp đó giữ nguyên.
  - Bốn migration của nhánh đổi số 083–086 → 086–089.
  - `090_tro_ve_noi_dung_nhanh_giao_dien_hs.sql` đưa dữ liệu nội dung mà 083 của main đã đổi về trạng thái nhánh dùng, không xóa dòng: 5 chặng theo khối về bản nháp, thứ tự 13 chặng như 066, bỏ trận hội đồng ở 3 chặng, 13 câu trở lại luyện tập, nhiệm vụ ngày như 021 + 089.
- Thử trên bản sao cơ sở dữ liệu đã chạy 001–085 của main (giống Supabase):
  - trình chạy migration nhận 086–090, `schema_version` 90;
  - API học sinh trả 3 phần với 3 + 6 + 4 chặng, giữ tiến độ cũ;
  - 6 nhiệm vụ ngày và 5 nhiệm vụ tuần;
  - trang học sinh mở bình thường, không lỗi console.
- Gemma / Ollama đã gỡ hẳn khỏi máy giáo viên (29/11/2026, người dùng: "không sử dụng AI Ollama Gemma E4B, kiểm tra nếu còn thì xóa"): tác vụ "DongA Gemma 4", Ollama, mô hình, biến `OLLAMA_MODELS`. Mã không còn chỗ nào gọi Gemma / Ollama; chỉ còn hai migration đã chạy trên Supabase (085, 090) nhắc tên trong chú thích – không sửa được. Biến `GEMMA_WORKER_KEY` trên Render không còn tác dụng, người dùng tự xóa.
- **AI dùng theo nhánh `feat/ai-hub-roadmap-flashcards`** (Yujin, c9c3536 – đã gộp từ 17/11): mô hình NLP Python `dong_a_nlp_v2` + Trung tâm AI (Lộ trình cá nhân hóa, Flash Cards, Chẩn đoán BKT) và Tiểu Tướng (Hỏi đáp, Nhập vai), cùng các sửa người dùng yêu cầu sau đó (bỏ mục Đánh giá năng lực trong Tiểu Tướng, bỏ thẻ AI Tutor và biểu tượng 👋 ở trang đầu Trung tâm AI, tự nạp lại mô hình khi thiếu bộ nhớ).

## Vòng chặng mới: Sửu Nhi, Quân lệnh – câu cá, học thẻ lật, Hội đồng 10 giây (30/11/2026)

Người dùng gửi ảnh bản đồ chiến dịch, bảng "Năm bước của chặng", màn Sử quan tổng kết mẫu và đoạn tài liệu nguồn gốc nhà Trần; chọn qua câu hỏi: Sửu Nhi **tự điều khiển**, dùng **ảnh chibi có sẵn** (`HALL_ART.chibiHocTroNam`), Hội đồng **đúng đủ 6 câu**, câu cá **nối tiếp Quân lệnh, 3 lượt lần nào cũng dính 3 gợi ý khác nhau cho Hội đồng**.

- **Bản đồ** (`PathPart` trong `SagaHome.tsx`, cả Doanh trại lẫn Lộ trình):
  - Sửu Nhi đi dọc vạch trắng bằng phím mũi tên (máy tính) hoặc giữ 4 nút dưới bản đồ.
  - Bấm một hướng thì Sửu Nhi đi theo chiều của vạch gần với hướng đó nhất. Không đi quá chặng cuối đã mở.
  - Chỉ khi đứng đúng ô chặng mới bấm ô (hoặc Enter / "Vào chặng") để mở bảng chặng.
  - Trang có ba phần bản đồ: chỉ phần em vừa bấm nhận phím.
  - Vị trí của Sửu Nhi nhớ trong phiên của trang.
- **Bước 1 · Quân lệnh** (`SagaOrder.tsx`, `v=lenh`), các bước nối liền nhau:
  - Sửu Nhi chào, rồi kể câu chuyện nguồn gốc từng trang kèm tranh của website (`content.story`, migration 091 cho chặng Bình Lệ Nguyên).
  - Em bấm nhận quân lệnh, chuyển ngay sang câu cá.
  - Câu cá gọi `POST /api/saga/stages/:id/fish` 3 lần; máy chủ chọn ngẫu nhiên 3 gợi ý khác nhau trong 4 loại: Gợi ý 50/50, Khiên Cơ Hội Thứ Hai, Cuộn Sử Gợi Mở, Đồng Hồ Cát +10 giây.
  - 01/01/2027 (migration 119): Khiên Cơ Hội Thứ Hai đã bỏ; máy chủ chọn 3 gợi ý khác nhau trong 6 loại: Gợi ý 50/50, Cuộn Sử Gợi Mở, Đồng Hồ Cát Ngưng Đọng (+1 phút cho bài quiz tổng), Ngọc Bội Loại Trừ, Nghe Lại Rồng Con, Mốc Neo Sử Liệu. Túi gợi ý dùng trong bài quiz tổng của chặng đó (xem mục "Thang trợ giúp học tập" của docs/TIEN_DO_HAO_KHI.md).
  - Gợi ý vào túi riêng của chặng (`hk_players.appearance.saga_fish`). Túi chỉ dùng trong Hội đồng của chặng đó, dùng trước vật phẩm trong kho, xong lượt Hội đồng thì bỏ phần còn thừa.
  - Chặng chưa có tài liệu nguồn gốc thì Sửu Nhi kể tóm tắt chặng (`storyView`).
  - Câu cá đủ 3 lượt mới học được bước 2 (chặng đã học trước đó coi như đã nhận lệnh).
- **Bước 2 · Học thẻ Binh thư** (`LessonScreen`):
  - Thẻ lật kiểu flashcard, bấm "Đã nhớ" hoặc "Xem lại sau".
  - Bỏ cảnh nhặt thẻ trên bản đồ; vẫn dùng API nhặt thẻ cũ.
- **Bước 3 · Hội đồng quân sự** (state `v: 2` trong `hk_saga_sessions`):
  - Mỗi câu 10 giây do máy chủ giữ giờ (lệnh `ready`, `timeout`).
  - Sai hoặc hết giờ thì bổ sung câu mới, theo thứ tự: câu chưa hỏi của chặng → câu tự sinh "Dữ kiện … nằm trong thẻ Binh thư nào?" từ thẻ đã học (`cardQuizzes`) → hỏi lại câu đã sai, đổi thứ tự phương án.
  - Đúng đủ 6 câu là xong, không còn ngưỡng 70%. Câu lật thẻ ghép cặp không dùng ở Hội đồng.
  - Điểm mỗi câu đúng: 100 + 10 × số giây còn lại.
  - Sao chặng theo độ chính xác (`councilStars`): không sai câu nào 3 sao, ≥ 75% 2 sao, còn lại 1 sao.
- **Bước 5 · Sử quan tổng kết**: dải đầu đỏ có sao, tổng điểm (Hội đồng + Xuất trận), bảng Quyết định – Của em – Lịch sử, nhận xét của Tiểu Tướng, phần thưởng.
- **Dữ kiện:** đoạn tài liệu ghi nhà Lý "kéo dài 126 năm"; đã sửa thành 216 năm (1009–1225) theo Wikipedia tiếng Việt, các dữ kiện khác giữ nguyên văn.
- **Tranh:** trang 1 dùng tranh hành quân, không dùng tranh Hoàng thành vì tranh đó có cờ đỏ sao vàng, sai thời đại.
- **Câu chuyện đầy đủ:** Phần 1 ở migration 092, Phần 2 – 3 (mười chặng) ở migration 093 – cả 13 chặng đã có `content.story`; `storyView` chỉ còn dùng cho chặng chưa có câu chuyện.

## Câu chuyện Quân lệnh đầy đủ cho ba chặng Phần 1 (30/11/2026)

Người dùng gửi sách tranh "Nhà Trần thắng giặc Nguyên Mông" (bản PDF) và yêu cầu làm đầy đủ ba chặng: viết đầy đủ câu chuyện cho từng chặng, không kể tóm tắt, không cần ghi rõ nguồn hay tên file.

- Migration 092, lời kể viết lại cho học sinh, không chép nguyên văn sách:
  - Bình Lệ Nguyên 8 trang: cuối thời Lý → nhà Trần ra đời → vua Thái Tông và Thái sư Trần Thủ Độ → vó ngựa Mông Cổ → sứ giả đòi "mượn đường", Trần Quốc Tuấn giữ biên giới → giặc vượt biên, chọn Bình Lệ Nguyên → trận 17/1/1258 → tấm ván che tên và quyết định lui quân.
  - Vườn không nhà trống 7 trang: phá cầu Phù Lỗ → rời kinh thành (bà Linh Từ) → Thăng Long vắng lặng → hai chữ "nhập Tống" → "Đầu thần chưa rơi xuống đất" → cả nước góp sức → giặc đói giữa kinh thành.
  - Đông Bộ Đầu 6 trang: thời cơ → lâu thuyền ngược sông đêm 28/1/1258 → trận Đông Bộ Đầu → phục binh Quy Hóa (Hà Bổng, "giặc Phật") → ngày vui trở về (tìm lại ấn, Lê Phụ Trần) → vì sao ta thắng.
- Dòng nguồn chỉ một câu chung ("Kể theo sử sách…"), không nhắc file.
- Ngày tháng và tên thống nhất với thẻ Binh thư; chỗ sách khác Wikipedia / thẻ: nhà Lý 216 năm (sách in 126), Thái úy Trần Nhật Hiệu (sách ghi Nhật Hạo).
- Phần 2, Phần 3 (10 chặng): làm tiếp cùng ngày ở migration 093 (mục dưới).
- CI của 2d5e954 đỏ do một bài kiểm thử frontend của chính bản này (đổi `void answer({})` thành `void answer({}, true)` sau khi chạy kiểm thử); đã sửa trong cùng đợt.

## Câu chuyện Quân lệnh đầy đủ cho Phần 2 và Phần 3 (30/11/2026)

Người dùng: "làm tiếp phần 2 và phần 3 theo sách pdf luôn mà theo đầy đủ không phải tóm tắt".

- Migration 093, lời kể viết lại cho học sinh (không chép nguyên văn sách), mỗi chặng 7–8 trang:
  - Bình Than 8 trang: sáu điều Hốt Tất Liệt đòi (1267), đặt quốc hiệu Đại Nguyên → mềm mỏng mà không khuất phục (cống voi, cột đồng Mã Viện, tổ chức quân – đô) → vua Nhân Tông và Sài Thung → Trần Di Ái làm vua bù nhìn → giặc đòi mượn đường đánh Chiêm Thành → hội nghị tháng 10/1282 → Trần Khánh Dư trên thuyền than → quả cam và lá cờ sáu chữ.
  - Diên Hồng 7 trang: Quốc công Tiết chế, Thượng tướng Thái sư → nồi nước thơm → Hịch tướng sĩ, "Sát Thát" → Thoát Hoan Trấn Nam vương → bô lão về điện Diên Hồng → "Đánh!" → lệnh truyền khắp nước.
  - Rút lui chiến lược 8 trang: giặc qua biên giới, Nội Bàng 2/2, Yết Kiêu giữ thuyền → "chém đầu thần trước rồi hãy hàng", câu thơ Cối Kê → Vạn Kiếp 11 và 14/2, vì sao lui binh → Đỗ Khắc Chung chiều 17/2 → rời Thăng Long 17–18/2 → Trần Bình Trọng ở Đà Mạc → "thà làm ma nước Nam" (26/2/1285) → gọng kìm Toa Đô, An Tư, thuyền nghi binh vào Thanh Hóa.
  - Hàm Tử 7 trang: Ích Tắc, Trần Kiện hàng giặc, Nguyễn Địa Lô ở Ma Lục, dân binh → mùa hè của quân Nguyên → thời cơ phản công, đồn A Lỗ → Trần Nhật Duật → người Tống, Triệu Trung → trận Hàm Tử (tên gắn giấy) → bàn đạp về Thăng Long.
  - Chương Dương 7 trang: toàn quân ra bắc → Phạm Ngũ Lão đan sọt → đánh bến Chương Dương → vây kinh thành, 10/6/1285 → giải phóng kinh thành → "Tụng giá hoàn kinh sư" → Trần Quốc Toản (cái chết chỉ ghi "nhiều sách kể").
  - Tây Kết 7 trang: đạo quân Toa Đô → không hay biết, sông Thiên Mạc → trận Tây Kết 24/6/1285 (Trương Hiển, Ô Mã Nhi thoát) → Như Nguyệt, sông Sách, Vĩnh Bình, ống đồng "tương truyền" → Hà Đặc người khổng lồ bằng tre → vua về kinh 9/7/1285 → vì sao ta thắng lần hai.
  - Thế giặc năm nay dễ phá 7 trang: sau chiến thắng, Hốt Tất Liệt dừng đánh Nhật Bản → Ích Tắc "An Nam quốc vương" → nỗi khổ dân phương Bắc, lương đi đường biển → ba đường tiến quân → "Thế giặc năm nay dễ phá", đại xá → đánh trên bộ / dưới biển → Trần Khánh Dư giữ Vân Đồn (nón Ma Lôi).
  - Vân Đồn 7 trang: hạm đội vào cửa biển (Trần Gia ở mũi Ngọc) → xin khất vài ngày → đoàn thuyền lương nặng nề → trận Vân Đồn – Lục Thủy → thả tù binh báo tin → bước ngoặt (Cương mục) → bài học.
  - Giặc cạn lương ở Vạn Kiếp 8 trang: căn cứ Vạn Kiếp → kinh thành vắng tanh (2/1288) → lời đe dọa của Ô Mã Nhi, phá Chiêu lăng → đói giữa kinh thành → kế trá hàng (Trần Tung) → Ô Mã Nhi tìm thuyền lương (Văn Úc 10/2/1288) → "Quân có thể về, không thể giữ" → hai đường rút quân.
  - Bạch Đằng 8 trang: dòng sông của Ngô Quyền, nghi binh các nhánh → hỏi con nước (bến đò Rừng, sông Hóa – "tương truyền") → bãi cọc ngầm (khảo cổ) → con nước buổi sớm 9/4/1288 → nước rút, cọc nhô → bè lửa, trống trận → chiến thắng (Đỗ Hành, Phàn Tiếp, hơn 400 thuyền, A Bát Xích, Tư Minh 19/4) → "Xã tắc lưỡng hồi lao thạch mã", đốt biểu xin hàng, xét công 1289.
- Chỗ sách tranh khác thẻ / Wikipedia: Trần Bình Trọng ở bãi Đà Mạc (sách: Mạn Trò – ghi "có sách chép"), câu "ma nước Nam" theo thẻ; công chúa An Tư là em út của Thượng hoàng **Thánh Tông** (sách ghi Thái Tông – đã mất năm 1277), đưa sang trại giặc khi vua ở Thiên Trường; Toa Đô tử trận ở Tây Kết (sách có chỗ ghi Hàm Tử); số quân Nguyên lần 2 ghi "hàng chục vạn, các sách chép khác nhau" thay "50 vạn"; Vân Đồn không ghi "thu được lương" (Trương Văn Hổ đổ thóc xuống biển); không chép bốn câu văn tế Trần Quốc Toản trong sách (Toàn thư chỉ ghi vua tự làm văn tế) và chuyện khắc chữ vào mặt tù binh vì không thấy trong sử liệu đối chiếu.
- Dòng nguồn một câu chung ("Kể theo sử sách về …"), không nhắc file. Kiểm thử `saga.spec.ts`: 13 chặng đã công bố đều có câu chuyện, kiểm dữ kiện Đà Mạc, 24/6/1285, 9/4/1288, không có "50 vạn"; luồng tóm tắt dự phòng thử bằng cách tạm bỏ câu chuyện của một chặng trong cơ sở dữ liệu thử.

## Khôi phục trang chủ ngày 26–27/11 (30/11/2026)

Người dùng gửi ảnh trang chủ đang chạy (khung đầu ảnh chiến trận tối) và yêu cầu "khôi phục lại trang chủ mới đây". Bản này bị mất khi main được thay bằng nhánh `feat/giao_dien_hs_than_thien` ngày 29/11.

- Lấy nguyên bản từ main cũ (7b4b333): `app/index.tsx`, `components/home.tsx`, `home-hall.tsx`, `home-video.tsx`, `art.tsx` (`CourtBackdrop`), `hero-title*.tsx`, `image-credits.tsx`, `hooks/use-motion.ts` (`useBob` có `delay`), ảnh `ban-do-minh-hoa-1..3.jpg`, `loi-moi-bach-dang.jpg`, kiểm thử `tests/home-hall.test.cjs`.
- Nội dung: khung đầu cảnh Hoàng thành chibi + nút VÀO CHƠI, "Muốn làm Trạng nguyên?", khu Bậc danh hiệu / Nhân vật thời Trần + Bảng vàng có rèm theo tông logo, dải mây vàng ngăn hai khu, bản đồ minh họa ba lần kháng chiến, nền video tranh bàn kế Bạch Đằng, thư viện tranh sau "Lời ông cha còn vang mãi", lời mời cuối trang tranh pixel; menu "Danh tướng" mở thẻ Nhân vật.
- Bỏ lại lưới ảnh "Các vị vua thời Trần" của nhánh (`hero-gallery`, `hero-photo`, `lore-chip`, `constants/hero-photos.ts`, `assets/hero-photos/`) như yêu cầu xóa ngày 27/11.
- Nén lại 21 tranh `assets/student-hall` như đợt 3a39bfb (cùng hình, ảnh tải khi cuộn hết trang 9,4 → 5,7 MB); trang học sinh dùng chung các tranh này.
- Trang học sinh giữ nguyên của nhánh: hai kiểm thử trong `home-hall.test.cjs` nói về trang học sinh (bản đồ gốc Wikipedia, `HALL_CHARACTERS`) đã bỏ; `student-nav.test.cjs` kiểm trang chủ dùng `ban-do-minh-hoa-1.jpg`.
- Cùng ngày (người dùng: "thay cờ đỏ sao vàng bằng thời nhà Trần"): tranh Hoàng thành `hoang-thanh-thang-long.png` (khung đầu trang chủ, thư viện tranh trang chủ, sảnh học sinh) và bản gốc `Đoan Môn và hai lá cờ.png` có lá cờ đỏ sao vàng – cờ hiện đại. Đã thay bằng cờ ngũ sắc (lấy chính lá cờ ngũ sắc bên trái của tranh, thu nhỏ, đặt sau cột cờ), cùng kiểu cờ quân Trần ở các tranh hành quân, đoàn thuyền, Bạch Đằng. Chỉ vùng lá cờ đổi, phần còn lại giữ nguyên từng điểm ảnh. Biểu tượng chọn ngôn ngữ Tiếng Việt ở thanh đầu không phải tranh lịch sử nên giữ.


## Bỏ sảnh "Trang chủ" của học sinh (30/11/2026)

**Cập nhật 30/11/2026 (người dùng: "chỗ trang chủ bên trang học sinh không có nha, xóa đi – trang chủ chính là ở ngoài web"):** trang học sinh **không còn sảnh "Trang chủ" riêng** (`HallLandingScreen` và các khối Hoàng thành VÀO TRẬN, nhân vật, Bảng vàng, thư viện, hướng dẫn, thang danh hiệu của sảnh đã xóa; `StudentHall.tsx` chỉ còn bảng màu `HALL`, `HallTitle`, `RANKS` / `scholarRank`; `HALL_CHARACTERS` trong `HallMedia.ts` đã xóa). Vừa đăng nhập vào **Bảng điều khiển**; nút **Trang chủ** và logo ở thanh đầu mở **trang chủ chung của website** (`/`); đường dẫn cũ `tab=trang-chu` chuyển về Bảng điều khiển. Không thêm lại sảnh Trang chủ trong trang học sinh.

## Nhân vật trên bản đồ là Rồng Con (tối 30/11/2026)

**Cập nhật tối 30/11/2026** (người dùng gửi ảnh nhân vật trên bản đồ: "đổi lại là con rồng di chuyển chứ không phải bé này"): nhân vật em điều khiển trên bản đồ chiến dịch là **Rồng Con** (ảnh `assets/student-pack/avatars/rong-con-vui.png`, `WALKER_ART` trong `SagaHome.tsx`), không còn là cậu bé Sửu Nhi; cách điều khiển, testID (`suu-nhi`, `suu-pad-*`) giữ nguyên. Sửu Nhi vẫn là người kể chuyện ở bước Quân lệnh.

- Cùng tối (người dùng gửi ảnh bản đồ và bộ tranh 5 bậc Khoa bảng: "những chương đó thiếu ảnh số 2, đưa về đúng vị trí cũ"): khôi phục nhân vật chibi **dẫn đường** của từng phần (Phần 1 Học trò, Phần 2 Thái học sinh, Phần 3 Bảng nhãn – `PART_GUIDE_ART`, testID `path-guide`) đứng ở vị trí cũ cạnh chặng đang học (`STAGE_SPOT[...].chibi`), bị bỏ khi thêm nhân vật tự điều khiển; nhân vật **đồng hành** nữ (nữ Thái học sinh, nữ Thám hoa, nữ Trạng nguyên) giữ nguyên. Rồng Con em điều khiển là nhân vật thứ ba, đi trên vạch.
- Tiếp (người dùng: "tôi có 5 nhân vật mà vô bản đồ chỉ còn 3", chọn "đủ 5 bậc trên mỗi bản đồ"): mỗi bản đồ thêm 3 nhân vật chibi Khoa bảng ở chỗ trống cố định (`PART_EXTRA_ART`, testID `path-rank-<phần>-<1..3>`) để cùng nhân vật dẫn đường và đồng hành có đủ 5 bậc Học trò, Thái học sinh, Thám hoa, Bảng nhãn, Trạng nguyên. Phần 1 thêm nữ Thám hoa, Bảng nhãn, nữ Trạng nguyên; Phần 2 thêm Học trò, Bảng nhãn, nữ Trạng nguyên; Phần 3 thêm Học trò, nữ Thái học sinh, nữ Thám hoa. Dùng 6 hình chibi tách nền có sẵn (mỗi bậc một người). Kiểm thử `student-nav` kiểm đủ 5 bậc mỗi phần.
- Khuya 30/11/2026 (người dùng: "chia mỗi nơi học đến đâu mới được nhận á chứ không phải là cố định 5 nhân vật chung 1 bản đồ"): bỏ nhân vật dẫn đường / đồng hành / 3 nhân vật thêm cố định; 5 nhân vật Khoa bảng **nhận dần theo tiến độ** (`RANK_ON_MAP` trong `SagaHome.tsx`, bậc tính bằng `scholarRank` ở `lib/scholar-rank.ts` từ số phần đã xong và số sao máy chủ trả về), mỗi nhân vật đứng ở nơi em đạt bậc đó, có nhãn tên dưới chân: Học trò cạnh chặng đầu Phần 1 ngay từ đầu; Thái học sinh ở bờ sông giữa Phù Lỗ và Đông Bộ Đầu khi xong Phần 1; Thám hoa trên bản đồ Phần 2 khi xong Phần 2; Bảng nhãn gần Bạch Đằng khi xong Phần 3; Trạng nguyên về Thăng Long (bản đồ Phần 3) khi đủ sao cả ba phần. Chưa đạt thì chưa hiện. Cùng đợt: khối "Bậc danh hiệu" và "Muốn làm Trạng nguyên?" của trang chủ dùng chung thang danh hiệu này (trước còn ghi điều kiện "Khối 6 – 9 / bốn khối" của trang học sinh cũ).
- Sau đó cùng đêm (người dùng dán bảng 5 nhân vật và gửi ảnh: "này cũng phải có hiện diện trên bản đồ để cho thấy vậy có động lực chơi"): cả 5 nhân vật luôn đứng sẵn ở chỗ của mình trên bản đồ; **chưa nhận** thì mờ xám, có ổ khóa và điều kiện ngắn ("Xong Phần 2"…); nhân vật **kế tiếp** em sắp nhận nảy nhẹ, nhãn "Sắp nhận · …" theo màu phần; **đã nhận** thì đủ màu, nhãn "Đã nhận".

## Người kể chuyện Quân lệnh là Rồng Con (01/12/2026)

- 01/12/2026 (người dùng gửi ảnh lời chào ở bước Quân lệnh: "đổi thành con rồng"): người kể chuyện của bước Quân lệnh là **Rồng Con** (ảnh `rong-con-vui.png` – `RONG_CON_ART` trong `SagaOrder.tsx`, tên "RỒNG CON", nút "Nghe Rồng Con kể", Rồng Con cầm cần câu ở cảnh câu cá), cùng nhân vật em điều khiển trên bản đồ; lời chào / dòng ghi chú phần sáng tạo của 13 câu chuyện đổi ở migration 094 ("Xin chào! Tớ là Rồng Con, linh vật của Đông A…"), lời chào dự phòng của máy chủ (`storyView`) cũng vậy. Không còn nhân vật Sửu Nhi trên giao diện.

## Địa danh chỉ ghi tên cũ (01/12/2026)

- 01/12/2026 (người dùng: "bỏ thuộc gì đi và bỏ luôn sáp nhập, vẫn để giống tên cũ 'Bình Lệ Nguyên'; kiểm tra coi nào giống vậy nữa thì làm tương tự"): địa danh chỉ ghi **tên cũ**, bỏ chú thích tỉnh / huyện hiện nay trong ngoặc. Cơ sở dữ liệu (migration 095): tên địa điểm 5 chặng, thẻ / câu chuyện / tổng kết / nguồn của 11 chặng, 2 lời giải thích câu hỏi. Frontend: `constants/heroes.ts` (quê quán 7 nhân vật), `lib/personalized-roadmap.ts` (3 mốc lộ trình AI), `lib/topdown-chapters.ts` (22 tên địa điểm các chương Nhập vai). Giữ "(Thăng Long)" (tên kinh đô cũ) và chú thích địa danh nước ngoài ("Đại Lý (vùng Vân Nam ngày nay)", "Kyiv nay thuộc Ukraine"). Kiểm thử: `saga.spec` (tên địa điểm + câu chuyện 13 chặng), `student-nav` (3 tệp frontend).
- 01/12/2026 (người dùng: "thống nhất theo sách Toàn thư theo cơ chế hỏi Tiểu Tướng"): ngày trận **Đông Bộ Đầu** ghi theo Đại Việt sử ký toàn thư – "ngày 24 tháng Chạp năm Đinh Tỵ" = **29/1/1258**, giống dữ liệu Tiểu Tướng (`ai/data`) và SGK; không còn "(nửa) đêm 28/1/1258" (cách ghi theo Wikipedia). Khoảng vườn không nhà trống: **18 – 28/1/1258**. Cơ sở dữ liệu (migration 096): nhãn thời gian chặng `dong-bo-dau` / `vuon-khong-nha-trong`, thẻ / câu chuyện / câu hỏi chặng, kịch bản 1258, mini-game ghép cặp / sắp xếp (khóa 12580129), kho trận đánh; giữ chi tiết tập kích ban đêm. Frontend: `components/home.tsx`, `constants/campaigns.ts`, `constants/heroes.ts`, `lib/personalized-roadmap.ts`, `lib/topdown-chapters.ts`. Cùng ngày: lộ trình gợi ý ghi Vân Đồn **cuối 12/1287 – đầu 1/1288** (trước ghi tháng 2/1288 – đó là lần mất thuyền lương thứ hai ở cửa An Bang).
- 01/12/2026 (người dùng gửi video mẫu YouTube có robot hướng dẫn + 8 tranh câu chuyện chặng Bình Lệ Nguyên: "làm thành video tương tự nhưng là con rồng, video chi tiết, có thể skip"): bước 1 · Quân lệnh mở bằng **video "Rồng Con kể chuyện"** dựng trên trang (`SagaStoryVideo.tsx`) cho cả 13 chặng – mở đầu trời mây Rồng Con bay vào, mỗi trang một chương (thẻ tiêu đề → tranh lia chậm / chân dung cạnh Rồng Con / bản đồ), Rồng Con đọc đủ nguyên văn, phụ đề theo câu, kết có Nhận quân lệnh / Xem lại; nút Bỏ qua, tạm dừng, chương trước / sau, thanh tiến độ theo chương, tắt tiếng, tắt phụ đề, Đọc từng trang. Giọng: 109 tệp MP3 tạo bằng `scripts/build-story-voice.py` (vi-VN-HoaiMyNeural) ở `frontend/assets/story-voice/`, bảng tra `lib/story-voice-data.ts`; đổi chữ câu chuyện thì chạy lại script (saga.spec so khóa chữ). Không đổi API, cơ sở dữ liệu. Chi tiết `docs/HANH_TRINH_DONG_A.md` mục 15.

## Giữ đăng nhập và mã xác thực của quản trị tổng (03/12/2026)

Người dùng: "mỗi lần test chức năng nó hay bị văng ra rồi phải bắt đăng nhập lại, áp dụng sửa cho toàn bộ quản trị tổng, quản trị trường, học sinh và giáo viên"; "email phụ chưa thấy mã gửi về hoặc thấy rất lâu".

- Phiên đăng nhập dài 30 ngày (trước 12 giờ). Mở lại trang, bấm "Vào học ngay" hoặc tải lại lúc máy chủ đang khởi động đều vào thẳng tài khoản còn phiên; chỉ bị mời đăng nhập lại khi máy chủ xác nhận phiên hết hạn, đổi mật khẩu hoặc bị khóa.
- Mã xác thực gửi song song tới email chính và email khôi phục, có mã ngay trong tiêu đề thư, màn nhập mã ghi rõ đã gửi tới hộp thư nào, gửi lại được sau 30 giây.
- Chi tiết `docs/DANG_NHAP_VA_DIEU_HUONG.md`.

## Bước 2 thành trò "Khắc ấn Binh thư" (03/12/2026)

Người dùng xem bản phác ba phương án cho bước 2 ("chỉnh sao cho nó dạng học gamification") và nhắn "ok này được nè áp dụng đi theo này", không nêu số; làm phương án 1 (được đề xuất) cho cả 13 chặng. Hai phương án còn lại chưa làm.

- Migration 097: 53 thẻ có câu điền chỗ trống và tranh. Giao diện `SagaSeal.tsx`, máy chủ chấm trong `collectLore`.
- Chi tiết luật chơi: `docs/HANH_TRINH_DONG_A.md` mục 15, Bước 2.
- Đã chơi thử trên trình duyệt: máy tính và điện thoại, đúng / sai / khắc lại, em học dở theo kiểu cũ, bàn phím, ảnh thẻ của cả 13 chặng.

## Trang nhanh hơn nhờ gộp lượt truy vấn (03/12/2026)

Người dùng: "đăng nhập lại lâu lắm", sau đó "tiếp tục". Đo trên bản thật: mỗi lượt từ máy chủ tới cơ sở dữ liệu mất khoảng 95 ms, mỗi truy vấn theo trường tốn 5 lượt, trang đầu của học sinh cần khoảng 60 câu nối đuôi.

- Gộp lượt ở lớp cơ sở dữ liệu, giữ nguyên RLS theo trường; các màn hay dùng hỏi những phần độc lập cùng lúc. Không đổi cấu trúc bảng.
- Bước 2 "Khắc ấn Binh thư": chấm một câu còn khoảng 0,6 giây, nút đang chọn hiện dấu chờ.
- Số đo, cách viết tiếp: `docs/TOC_DO_TRANG.md`.

## Phiếu rà soát câu hỏi lịch sử cho giáo viên (04/12/2026)

Người dùng: "tiếp tục", sau khi được đề xuất đưa 53 câu điền của bước 2 cho giáo viên Lịch sử rà lại.

- Phiếu Word `Phiếu rà soát câu hỏi lịch sử - Khắc ấn Binh thư.docx` nằm ở thư mục làm việc của người dùng, không đưa vào Git. 53 câu, ô Đúng / Cần sửa, cột ghi chú, nguồn của từng chặng. Trang đầu có bảy chỗ tài liệu ghi khác nhau để giáo viên quyết: câu 10, 23, 28, 35, 36, 38, 43.
- Khi giáo viên trả phiếu: sửa thẻ và câu điền bằng một migration mới; câu 23 ("ma" hay "quỷ" nước Nam) đã chốt ngày 06/12/2026 theo yêu cầu người dùng: dùng "ma nước Nam" như Toàn thư – đã đổi ở trang chủ, danh tướng, trận đánh, Tiểu Tướng, Trung tâm AI, dữ liệu và mô hình AI, nội dung mẫu trong cơ sở dữ liệu (migration 102).
- Lỗi phát hiện khi soạn phiếu, đã sửa: tên bãi "Mạn Trò" thành **Đà Mạc** (Toàn thư chú là Mạn Trù; migration 098, `topdown-chapters.ts`) và "ghìm chân giặc 7 ngày đêm" thành "6 đợt tấn công" (không có nguồn nào ghi 7 ngày đêm). Cũng theo Toàn thư: thuyền ngự nghi binh ra Ngọc Sơn (trước ghi Trà Cổ); bỏ câu Yết Kiêu, Dã Tượng được chép vào Trung hưng thực lục vì không có nguồn.
- Tiểu Tướng (06/12/2026, người dùng đồng ý sửa): dữ liệu và mô hình AI từng ghi Trần Bình Trọng chặn giặc ở "bãi Tự Nhiên" (có chỗ kèm chú thích hành chính hiện nay); nay ghi **bãi Đà Mạc** theo Toàn thư ở câu trả lời, trích dẫn, tên trận và lời nhập vai (`ai/data`, `data_splitter.py`, `build_golden_dataset.py`, `gemini_client.py`, mô hình đã lưu vá đúng các chuỗi đó). Câu hỏi mẫu học sinh gõ "bãi tự nhiên" vẫn giữ để Tiểu Tướng hiểu, thêm câu "bãi đà mạc"; quy tắc viết lại câu hỏi nhận cả hai tên. Bộ hồi quy có ca Q.17.

## Trò "Bắt lỗi Rồng Con" ở bước 2 (04/12/2026)

Người dùng: "tiếp tục", sau khi được đề xuất thêm phương án 2 của bản phác để học sinh khắc lại ấn không lặp câu điền cũ. Phương án 3 của bản phác chưa làm.

- Migration 099: 53 thẻ có ba câu Rồng Con kể lại, câu kể nhầm rải đều ba vị trí. Giao diện `SlipGame` trong `SagaSeal.tsx`, máy chủ chấm trong `collectLore`.
- Luật chơi: `docs/HANH_TRINH_DONG_A.md` mục 15, Bước 2.
- 53 câu kể mới nằm trong phiếu Word cho giáo viên Lịch sử, cạnh câu điền của cùng thẻ.

## Phiếu rà soát câu hỏi Hội đồng quân sự (04/12/2026)

Người dùng: "tiếp tục", sau khi được đề xuất làm phiếu tương tự cho câu hỏi bước 3.

- Phiếu Word `Phiếu rà soát câu hỏi lịch sử - Hội đồng quân sự.docx` nằm ở thư mục làm việc của người dùng, không đưa vào Git: 67 câu, ô Đúng / Cần sửa / Quá dài. Trang đầu có sáu chỗ tài liệu ghi khác nhau, bốn chỗ trùng với phiếu bước 2.
- Migration 100: sửa chữ 40 câu trước khi giáo viên xem. Trước đó đáp án đúng dài nhất ở 21/33 câu trắc nghiệm và 12/14 câu kế sách; nay là 6/33 và 2/14.
- Câu thứ sáu của hầu hết các lượt không còn là "Dữ kiện … nằm trong thẻ Binh thư nào?" mà là câu điền chỗ trống của thẻ, đã có trong phiếu bước 2.
- Chưa làm, cần người dùng quyết: đồng hồ 10 giây chạy ngay khi câu hiện ra, trong khi câu kế sách dài trung bình 62 chữ, học sinh khó đọc kịp.

## Nhân vật trong tranh trận đánh cử động theo lời thoại (06/12/2026)

Người dùng gửi ảnh trận Bình Lệ Nguyên: "hiện tại chỉ có mới 2 nhân vật đi được à còn lại tôi muốn di chuyển và hành động cho giống thoại … tự nhiên có quân địch ngẫu nhiên xuất hiện thì không hay lắm".

- Đợt 1: trận Bình Lệ Nguyên có 20 nhân vật cử động (3 voi, 8 lính, 5 toán kỵ binh, người cày và trâu, 4 thuyền) theo từng câu thoại, từng đợt giặc và lời kết; cả 12 trận quân địch kéo vào từ cổng cố định (toán quân trong tranh, cửa thành, trại, mép tranh), không hiện ra ngẫu nhiên.
- Đợt 2 (người dùng: "tiếp tục"): cả 11 bức tranh của 12 trận đã có nhân vật cử động theo lời thoại, theo đợt giặc và theo việc em làm xong trên tranh; kiểm thử bắt buộc trận nào cũng có lớp nhân vật. Mô tả từng trận: `docs/HANH_TRINH_DONG_A.md` mục 16.
- Đợt 3: lui quân nhanh và câu thoại chờ nhân vật diễn xong ("Đang diễn…"), cảnh Lê Tần giơ ván che tên có nhãn tên và tên cắm vào ván, người ở bến Bình Lệ Nguyên xuống thuyền khi lui quân.

## Mật khẩu theo kiểu Facebook (08/12/2026)

Người dùng: "áp dụng theo kiểu như bên Facebook á quản lý tài khoản mật khẩu người dùng sao, rồi người dùng quên thì làm sao để lấy lại"; đồng ý xóa bản mã hóa và giữ mật khẩu tạm.

- Migration `106_bo_xem_mat_khau_tu_dat.sql` bỏ cột `password_view_enc` (074) cùng trigger của nó. Máy chủ chỉ lưu bản băm một chiều (bcrypt) của mật khẩu người dùng tự đặt; mục Mật khẩu tài khoản ghi "Người dùng tự đặt, không ai xem được" ở cả quản trị trường lẫn quản trị tổng.
- Mật khẩu tạm do nhà trường cấp (`initial_password_enc`, 060) vẫn xem được cho tới khi người dùng đặt mật khẩu mới ở lần đăng nhập đầu, như Google Workspace cho trường học.
- Người quên mật khẩu: "Quên mật khẩu?" gửi mã 6 chữ số qua email (5 phút, sai quá 5 lần thì hủy), đặt mật khẩu mới, mọi phiên cũ bị thoát. Không mở được email thì quản trị trường bấm "Cấp lại" để cấp mật khẩu tạm mới, người dùng phải đổi ở lần đăng nhập sau.
- Câu hỏi thường gặp và Điều khoản sử dụng ghi đúng điều này. Kiểm thử: `backend/test/password_list.spec.ts`, `frontend/tests/member-excel.test.cjs`, `frontend/tests/home-hall.test.cjs`.

## Vòng chặng mới, ảnh đăng nhập ghép Thăng Long, nhạc nền trang chủ (09/12/2026)

Người dùng gửi 6 ảnh và 6 việc; chọn qua câu hỏi "quiz ở bước 2, bước 3 là Xếp diễn biến".

1. Trang đăng nhập: ảnh thuyền rồng người dùng gửi ghép vào nền 3D Blender có kinh thành Thăng Long (hai bản dọc / ngang, cùng tên tệp).
2. Trang chủ: nút nhạc nền và bản nhạc "Hào khí Đông A" tự soạn (trống trận, chiêng, sáo, đàn tranh, kèn; ngũ cung Rê; 74 giây, lặp). Không dùng bài hát có bản quyền.
3. Bước 1: video / bản đọc có 3 – 5 câu hỏi xen giữa, tua x1 – x2, không bỏ qua được, xem xong có ngôi sao.
4. Bản đồ: bấm một lần (phím mũi tên, phím cách) là Rồng Con tự đi tới chặng kế, đứng trên ô chặng.
5. Thanh bước có Bước trước / Bước sau ở cả 5 bước.
6. Bước 2 thêm bài quiz tổng 15 phút dùng 3 gợi ý câu cá; bước 3 thành Xếp diễn biến (kéo thả sự kiện vào dòng thời gian).

Migration 107. Kiểm thử: backend `saga.spec.ts` 27/27 (thêm ca câu hỏi trong video, quiz tổng, Xếp diễn biến, nội dung 107), frontend 250/250. Nội dung mới (51 câu hỏi, 78 sự kiện) cần giáo viên Lịch sử rà lại.

## Chọn vũ khí, trang phục thời Trần trước trận; bày kế không bắt buộc (14/12/2026)

Người dùng: "ở chỗ vào trận á thì cho tôi chỗ nào chọn vũ khí đi. Và chỗ trang phục bạn học hỏi ở chỗ trang web này (luocsuviet.online) … chỉ học trang phục thời nhà Trần … Vũ khí chỉ chọn thui nè chứ không càn trả lời câu hỏi rồi mới cho chạy".

- Bảng "Chuẩn bị vào trận" thay bảng chọn kế: chọn vũ khí (đủ mọi món, món chưa có khóa kèm giá), chọn trang phục thời Trần (ba chi tiết đánh số của từng bộ), Bày kế không bắt buộc, nút Vào trận luôn bấm được; vị tướng trong trận mặc đúng bộ đã chọn.
- 9 bộ trang phục thời Trần (migration 110): 5 bộ cũ giữ mã / giá / cấp / đồ đã mua, đổi tên và lời giới thiệu; thêm Áo dân nữ, Áo tứ thân giao lĩnh, Quan phục bào tía, Thường triều vua Trần. Ảnh là tranh của dự án (tô lại từ ảnh áo cũ, vẽ thêm chi tiết), không lấy ảnh của trang tham khảo; trang Thông tin hình ảnh ghi công Lược sử Việt.
- Chi tiết `docs/HANH_TRINH_DONG_A.md` mục 23. Lời giới thiệu trang phục cần giáo viên Lịch sử rà lại.

## Gỡ nốt trò đóng ấn, bỏ hai phiếu Word, trận đánh bớt giật (14/12/2026, lần 2)

Người dùng: "2 cái đó bỏ rồi thì bỏ luôn trên website trên word luôn đi" và "xuất trận kiểm tra coi sao mà nó cứ lag suốt khi nhân vật đọc trò chuyện … vô diễn biến xong r nó cứ bị lag map suốt chỉnh lại đi". Không có migration.

- Máy chủ bỏ `collectLore` / `completeLesson` và hai đường dẫn của chúng (trả 404); thẻ đọc lại không kèm câu điền, câu kể lại hay đáp án. Dữ liệu cũ (`lore`, `saga_lore`, `slip` của 099) lúc này giữ nguyên, chỉ không đọc nữa (sau đó đã xóa ở migration 111, mục dưới).
- Hai phiếu Word ở thư mục làm việc của người dùng được viết lại thành "Phiếu rà soát câu hỏi lịch sử - Thẻ kiến thức.docx" (53 thẻ, câu điền) và "… - Quiz tổng.docx" (79 câu, có ghép cặp), rồi **xóa hẳn cùng ngày** theo yêu cầu người dùng ("xóa"); sau đó xóa luôn bản sao của hai phiếu cũ ngày 04/12/2026 ("xóa luôn bản sao của phiếu cũ đi liên quan binh thư và hội đồng quân sự") và mọi bản PDF, ảnh chụp trang, rồi cả mã tạo phiếu ("xóa luôn mã tạo phiếu đi"). Hai mục phiếu ngày 04/12/2026 ở trên là lịch sử, các tệp đó không còn.
- Trận đánh: chữ chạy của lời thoại không còn vẽ lại cả màn trận; thanh trận, khung vẽ là `React.memo`; dải màu, nhãn trên tranh, góc tối, tranh nền vẽ sẵn rồi dán; khung phụ giữ trên bộ nhớ thường để máy mất ngữ cảnh card đồ họa không bị nền đen. Có card đồ họa: 116 → 144 khung hình / giây lúc đánh; không có card: 30 → 60. Chi tiết, số đo: `docs/HANH_TRINH_DONG_A.md` mục 24.
- Kiểm thử: frontend 273/273, backend `saga.spec.ts` + `saga_engine.spec.ts` 49/49, `check:browsers` đạt.

## Xóa dữ liệu cũ của trò Khắc ấn (14/12/2026, lần 3)

Người dùng: "xóa luôn dữ liệu cũ trong khắc ấn database luôn". Migration 111 (người dùng cho phép xóa):

- Xóa `slip` của 53 thẻ (099), khóa `saga_seals` / `saga_lore` trong `hk_players.appearance`, cột `hk_saga_progress.lore` (083). Giữ câu điền `seal` (câu hỏi của quiz tổng, Thách đấu) và tranh `pic` của thẻ.
- Máy chủ thôi đọc `saga_lore`; số thẻ của bước 2 ở bảng chặng tính đủ khi bước 2 xong, trước đó là 0. Chi tiết: `docs/HANH_TRINH_DONG_A.md` mục 25.
- Kiểm thử: backend `migrations.spec.ts` (ca 111, chạy đủ mọi migration) 4/4, `saga.spec.ts` + `saga_engine.spec.ts` 49/49; frontend 273/273.

## Xóa dữ liệu cũ của Hội đồng quân sự (14/12/2026, lần 4)

Người dùng: "xóa luôn dữ liệu cũ hội đồng quân sư đi". Migration 112 (người dùng cho phép xóa):

- Xóa phiên `practice` kiểu cũ v1 / v2 (Hội đồng quân sự) và phiên trận "trận hội đồng" (`mode = 'council'`) trong `hk_saga_sessions`, cùng nhật ký `hk_saga_actions`. Giữ câu hỏi (quiz tổng, Thách đấu), tiến độ, điểm, sao.
- Người dùng: "xóa lun câu trả lời đi" – migration 113 xóa câu trả lời đã ghi trong các lượt Hội đồng cũ (`hk_saga_answers` mode `practice` không còn phiên sau 112); câu trả lời của quiz tổng, Thách đấu, ôn tập giữ nguyên. Thống kê số câu trả lời, đúng / sai của giáo viên giảm theo.
- Trang kết quả của chặng qua bằng Hội đồng cũ (chưa làm quiz tổng) không còn phần quiz lượt cũ; thống kê thời gian học không còn tính các phiên đã xóa. Chi tiết: `docs/HANH_TRINH_DONG_A.md` mục 26.
- Kiểm thử: backend `migrations.spec.ts` (ca 111, 112, 113, chạy đủ mọi migration) 5/5, `saga.spec.ts` + `saga_engine.spec.ts` 49/49.

## Nhạc nền trang chủ tự bật (22/12/2026)

Người dùng: "giờ này cho nó vô trang là nhạc luôn tự bật đi". Không có migration.

- Vào trang chủ là nhạc "Hào khí Đông A" tự bật (trước: mặc định tắt, phải bấm nút). Trình duyệt chặn tiếng khi người xem chưa thao tác gì trên trang, nên lần đầu nhạc phát ở lần bấm chuột / chạm / gõ phím đầu tiên ở bất cứ đâu (vuốt cuộn không tính); trình duyệt đã cho trang phát tiếng thì phát ngay.
- Bấm nút nhạc là tắt trong lần xem đó; không còn nhớ lựa chọn trên máy (`donga_home_music`), tải lại trang thì nhạc lại tự bật.
- Nhạc tạm dừng, nút ẩn khi video giới thiệu đang có tiếng (khung xem trước hoặc bảng phát video), khi sang trang đăng nhập (trước đây nhạc vẫn phát ở `/portal` vì trang chủ còn mở bên dưới) và khi rời tab; hết thì phát tiếp.
- Kiểm thử: frontend `npm test` 274/274 (`home-hall.test.cjs` thêm ca tự bật), `typecheck`; trên trình duyệt `wt9_tmp/v65/s228_nhac_tu_bat.cjs` 20/20 (Chrome như máy thật, Chrome cho tự phát, Android, iPhone giả lập) và `wt9_tmp/pw/kt_nhac_tu_bat.cjs` 5/5 (Firefox, WebKit).

## Xóa video giới thiệu trang chủ (22/12/2026, lần 2)

Người dùng: "xóa video giới thiệu đi ồn ào quá xóa vĩnh viễn". Không có migration.

- Trang chủ không còn khối video giới thiệu (khung phim phóng to khi cuộn, bảng phát video, nút bật / tắt tiếng): "Muốn làm Trạng nguyên?" nối thẳng khu "Bậc danh hiệu / Nhân vật thời Trần".
- Đã xóa `components/home-video.tsx`, tệp `assets/gioi-thieu-dong-a.mp4` (10 giây, có lời nói và nhạc nền chưa rõ nguồn) và ảnh chờ `gioi-thieu-dong-a-poster.jpg`, móc `hooks/use-drag-scroll.ts`, thư viện `expo-video` cùng plugin trong `app.json` (chỉ khối video dùng; `package-lock.json` cập nhật bằng npm 10.9.4).
- Nhạc nền chỉ còn dừng khi sang trang khác và khi rời tab; thanh đầu, nút về đầu trang không còn ẩn theo video phóng toàn màn hình.
- `tests/home-hall.test.cjs` có ca chặn đưa lại video (tệp, mã, `expo-video`). Tệp video chỉ còn trong lịch sử Git cũ (không viết lại lịch sử, không force-push).

## Nhạc nền chung của các trang công khai (23/12/2026)

Người dùng gửi trang chủ: "vô toàn bộ này là nổi nhạc lên nè", chọn "Các trang công khai" (trang chủ, trang đăng nhập, Điều khoản, Câu hỏi thường gặp, Thông tin hình ảnh; dừng khi đã vào trang học sinh / giáo viên / quản trị). Không có migration, không đổi máy chủ.

- Phần nhạc chuyển từ `components/home.tsx` sang `components/site-music.tsx`: `SiteMusic` (một thẻ Audio chung, bọc `Stack` ở `app/_layout.tsx`), `useSiteMusic()` (trang công khai báo đang hiện; chỉ tính khi trang được focus vì expo-router giữ trang đã qua ở dưới) và `MusicButton` (`place` góc trang / trên thẻ, `size`).
- Trang dùng nhạc: `app/index.tsx`, `components/info-page.tsx` (ba trang thông tin), `components/login-layout.tsx` (`/portal`, link riêng của trường, `/admin`, chọn tài khoản đã lưu, quên mật khẩu). Màn chờ `LoginWait` / `LoginTone` và các trang làm việc không gọi `useSiteMusic`, nên nhạc nhỏ dần rồi dừng sau `LEAVE_MS` (700 ms – chuyển giữa hai trang công khai không bị ngắt); quay lại trang công khai thì phát tiếp. Trang làm việc không tạo thẻ Audio, không tải tệp nhạc nếu người dùng vào thẳng.
- Nút nhạc ở trang đăng nhập: máy tính / điện thoại xoay ngang ở góc dưới ảnh cạnh "Về trang chủ" (hàng cao sẵn 56 px), dải ảnh đủ rộng (từ 520 px) ở góc trên bên phải dải, điện thoại dọc ở cuối hàng logo (hàng cao sẵn 48 px) vì trên dải ảnh hẹp nút che đầu rồng của thuyền. Trang thông tin: góc dưới bên trái như trang chủ.
- Vẫn giữ: lần đầu phát ở thao tác đầu tiên khi trình duyệt chặn tiếng, bấm nút là tắt cho cả lần xem (sang trang công khai khác vẫn tắt), tải lại trang thì tự bật lại, rời tab thì tạm dừng.
- Kiểm thử: frontend `npm test` 276/276 (`home-hall.test.cjs`: ca mới chỉ bốn tệp được nhập `site-music`, màn chờ không có nhạc, trang chủ không còn mã nhạc riêng; `clipboard.test.cjs` nhận `SiteMusic` giữa `ToastProvider` và `Stack`), `typecheck`, `check:browsers`. Trên trình duyệt: `wt9_tmp/v65/s230_nhac_trang_cong_khai.cjs` 71/71 (chuyển trang 10, mở thẳng 6 trang 6, vào trang học sinh / giáo viên / quản trị tổng / quản trị trường 10, điện thoại Android / iPhone 6, chỗ đặt nút 13 cỡ màn × 3 trang 39), `s228_nhac_tu_bat.cjs` 14/14, `wt9_tmp/pw/kt_nhac_tu_bat.cjs` 9/9 (Firefox, WebKit: sang `/portal` rồi quay lại, nhạc chạy liền), `s181_dich_chuyen.cjs` – trang chủ, `/portal`, `/admin`, Câu hỏi thường gặp, link trường – xê dịch bố cục 0 ở 1366 × 657 và 390 × 844.

## Màn chào "Bấm để vào" của trang chủ (23/12/2026, lần 2)

Người dùng: "khi vô trang là nhạc tự nó mở luôn mà nó chưa có được mở kìa". Thử trên website thật: Chrome mặc định (máy tính, Android) chặn tiếng tới lần bấm / chạm đầu tiên rồi mới phát, Chrome đã cho trang phát tiếng thì tự phát sau ~4 giây – luật của trình duyệt, trang không vượt được. Người dùng chọn "Màn chào Bấm để vào". Không có migration, không đổi máy chủ.

- `components/site-music.tsx`: lúc trang công khai đầu tiên hiện ra, `SiteMusic` phát thử 0,05 giây im lặng (`SILENT`, WAV 8 bit 8 kHz dạng data URI, không qua mạng). Bị từ chối với `NotAllowedError` và người xem chưa thao tác (`navigator.userActivation.hasBeenActive` hoặc đã thấy thao tác) thì `blocked`; phát được, lỗi khác, quá `PROBE_MS` (1,5 giây) hay tab chạy nền (chờ tới lúc tab hiện) thì không.
- `MusicGate` (chỉ đặt ở `app/index.tsx`): Modal trong suốt phủ trang chủ (nền trời mờ, không `backdropFilter`), tấm chào "Hào Khí Đông A – Hành trình lịch sử thời Trần", nút "Vào trang" (bật nhạc, cao 56 px, con trỏ bàn phím đặt sẵn) và "Vào trang không bật nhạc" (cao 44 px, tắt nhạc cho lần xem đó). Bấm nền hay chữ trên tấm chào cũng là vào trang (chữ để lọt xuống nền). Esc đóng tấm chào cả lúc đang hiện dần, nhạc phát ở lần bấm sau. Giảm chuyển động: hiện / tắt ngay. Màn thấp (điện thoại xoay ngang) bỏ đĩa nhạc cho gọn. Mở một lần cho mỗi lần tải trang; trang đăng nhập / trang thông tin không có màn chào, từ trang đăng nhập về trang chủ cũng không (đã có thao tác).
- Lắng nghe thao tác đầu tiên: bỏ qua Esc và phím Shift / Ctrl / Alt / Win; màn chào đang hiện thì chỉ Enter / Space; bấm "Vào trang không bật nhạc" không bật nhạc. Nền là thẻ div thường nằm sau tấm chào trong DOM: Pressable của react-native-web 0.21 luôn nhận Tab (bỏ qua `focusable={false}`), lần đầu Tab dừng ở nền trong suốt.
- Sửa lỗi cũ từ 22/12: thẻ nhạc tạo ra ở âm lượng 0 nên Firefox (chặn tiếng mặc định) vẫn cho phát rồi tự dừng khi tiếng to dần lên – nút báo "Đang phát" mà không có tiếng. `start()` đưa âm lượng 0 lên 0,01 trước `play()`; Firefox giờ báo chặn ngay và hiện màn chào.
- Kiểm thử: frontend `npm test` 277/277 (`home-hall.test.cjs` ca mới: chỉ trang chủ đặt màn chào, đoạn thử chỉ coi `NotAllowedError` là chặn, âm lượng 0,01, phím được tính, màn chào mở một lần, Esc, nút đủ vùng chạm, nền không phải nút, không `backdropFilter`), `typecheck`, `check:browsers`. Trên trình duyệt: `wt9_tmp/v65/s231_man_chao.cjs` 29/29 (Chrome không cờ tự phát: màn chào hiện cùng trang, CLS 0, bấm "Vào trang" / nền / chữ, "Vào trang không bật nhạc", Enter, Tab / Shift+Tab chỉ qua hai nút có vòng sáng, Esc lúc đang hiện dần, giảm chuyển động – không bấm lọt xuống trang –, `/portal` không có màn chào và về trang chủ không có màn chào, Chrome có cờ không có màn chào; Android, iPhone; bố cục 10 cỡ màn từ 1920 × 1080 tới 320 × 568 và 844 × 390), `s230_nhac_trang_cong_khai.cjs` 71/71, `s228_nhac_tu_bat.cjs` 14/14, `wt9_tmp/pw/kt_nhac_tu_bat.cjs` 14/14 (Firefox chặn như máy thật: màn chào hiện, bấm "Vào trang" là phát; WebKit của Playwright cho tự phát), `s181_dich_chuyen.cjs` xê dịch bố cục 0 ở trang chủ, `/portal`, `/admin`, Câu hỏi thường gặp (1366 × 657 và 390 × 844).

## Bỏ màn chào "Vào trang" của trang chủ (26/12/2026)

Người dùng gửi ảnh màn chào trên website thật: "Lúc nào cũng bật chứ không phải vậy". Không có migration, không đổi máy chủ.

- Không trang web nào tự phát tiếng được khi người xem chưa bấm / chạm / gõ phím: Chrome, Edge, Safari, Firefox đều chặn, mã của trang không vượt được. Muốn vào là có nhạc ngay thì phải cho phép trên trình duyệt của từng máy. Đã thử trên website thật bằng hồ sơ trình duyệt mới, giao diện tiếng Việt (`wt9_tmp/v65/s232_cai_dat_tu_phat.cjs`, `s232c_edge_cho_phep.cjs`):
  - Chrome 160: biểu tượng bên trái thanh địa chỉ → Cài đặt trang web (hay mở `chrome://settings/content/siteDetails?site=https://datn-2026-indol.vercel.app`) → Âm thanh (mặc định "Tự động (mặc định)") → Cho phép. Vào lại trang: không bấm gì nhạc vẫn phát (`navigator.userActivation.hasBeenActive` = false, nhạc chạy 10 giây trong lần thử). Chrome lưu thành ngoại lệ `sound` = 1 của `https://datn-2026-indol.vercel.app:443`, áp cho mọi trang của website.
  - Edge 159: Cài đặt → Quyền riêng tư, tìm kiếm và dịch vụ → Quyền trang → Phát tự động phương tiện truyền thông (`edge://settings/content/mediaAutoplay`) → mục Cho phép → Thêm trang web → dán địa chỉ website → Thêm. Vào lại trang: nhạc tự phát (chạy 35 giây trong lần thử). Trang Quyền trang riêng của website trong Edge không có mục âm thanh / tự phát.
- `components/site-music.tsx`: xóa `MusicGate`, đoạn phát thử im lặng (`SILENT`, `PROBE_MS`, `probe`, `blocked`) và các hàm chỉ màn chào dùng (`enter`, `quiet`, `gateShown`, `interacted`); `app/index.tsx` không đặt màn chào nữa. Trình duyệt chặn tiếng thì nhạc phát ở lần bấm chuột / chạm / gõ phím đầu tiên như 22/12. Giữ lại: âm lượng 0 → 0,01 trước `play()` (Firefox), bỏ qua Esc và phím Shift / Ctrl / Alt / Win, nút nhạc và nhạc chung của các trang công khai như 23/12.
- `e2e/ui.spec.mjs` (UI-01, kiểm thử của Yujin) chỉ bấm "Vào trang" khi nút đó hiện nên vẫn chạy, không sửa.
- Kiểm thử: frontend `npm test` 277/277 (`home-hall.test.cjs`: ca màn chào thay bằng ca "không có màn chào chặn trang" – không còn `MusicGate`, Modal, đoạn thử; giữ âm lượng 0,01 và lọc phím), `typecheck`, `check:browsers`. Trên trình duyệt: `wt9_tmp/v65/s233_khong_man_chao.cjs` 6/6 (Chrome mặc định: trang chủ hiện ngay, không lớp phủ, Esc không bật nhạc, bấm chỗ trống là phát; hồ sơ Chrome đã cho phép Âm thanh: vào trang chủ hay mở thẳng Câu hỏi thường gặp là nhạc tự phát dù chưa bấm, sang `/portal` nhạc chạy liền), `s230_nhac_trang_cong_khai.cjs` 71/71 (P chạy riêng lúc `env.cjs` đã tắt: máy chỉ còn ~2 GB RAM trống, khi `env.cjs` chạy tệp nhạc tải chậm hơn mức chờ 1,5 giây của P2 / P3), `s228_nhac_tu_bat.cjs` 14/14, `wt9_tmp/pw/kt_nhac_tu_bat.cjs` 14/14 (Firefox chặn như máy thật, bấm là phát; WebKit; sửa bài thử: thẻ Audio trống dùng để hỏi định dạng không được tính là thẻ nhạc).

## Thống kê: chọn khoảng ngày trên lịch, "Chỉ số tổng quan" bốn ô (26/12/2026, lần 2)

Người dùng gửi ảnh khung "Chỉ số tổng quan" của Thống kê hệ thống (ba đồng hồ nửa vòng: Mức hoạt động 16,7% "Cần thúc đẩy", Nội dung xuất bản 0% "Cần xuất bản", Tiểu Tướng trả lời 95% "Ổn định"): "1) Này vô nghĩa cần làm lại 2) Cho chọn lịch á để chứ không phải 30 ngày không". Làm cho cả quản trị tổng (Thống kê hệ thống) và quản trị trường (Thống kê trường, mục Tổng quan). Không có migration.

- Bộ chọn khoảng (`useDashboardRange` trong `components/admin/SystemDashboard.tsx`, hai cổng dùng chung) thay ba nút 7 / 14 / 30 ngày: chọn nhanh 7 / 30 / 90 ngày (mặc định 30); quản trị trường thêm Học kỳ 1, Học kỳ 2, Cả năm học của năm học đang chạy (tính tới hôm nay). Ba nút này luôn giữ chỗ, mờ khi đang tải năm học, chưa có năm học, năm học chưa ghi ngày học kỳ hoặc học kỳ chưa bắt đầu: danh sách năm học về sau số liệu từng làm hàng nút dài ra, xuống dòng, đẩy trang xuống 52 px (CLS 0,0326). Hai ô Từ ngày – Đến ngày là ô lịch của trình duyệt (bấm vào đâu trong ô cũng mở lịch), luôn ghi khoảng đang xem; sửa ô là chuyển sang tự chọn. Đến ngày không quá hôm nay, tối đa 366 ngày; khoảng sai báo ngay cạnh ô (`aria-invalid`), giữ số liệu của khoảng đúng gần nhất, không gọi API. Khoảng áp dụng cho biểu đồ (Người dùng / Học tập / Tiểu Tướng; trên 92 ngày gom theo tuần, tuần bắt đầu thứ Hai) và khung "Chỉ số tổng quan". Hàng ô số liệu hiện tại (hôm nay / 7 ngày / 30 ngày, bấm để xem danh sách) giữ nguyên.
- Khung "Chỉ số tổng quan" (`components/admin/DashboardSummary.tsx`) thay ba đồng hồ của quản trị tổng và sáu đồng hồ của quản trị trường: bốn ô trong khoảng đã chọn – Học sinh vào học (học sinh có ít nhất một hoạt động học / học sinh có tài khoản), Chặng hoàn thành (lượt hoàn thành lần đầu chặng Hành trình Đông A, số học sinh), Trả lời đúng (tỉ lệ đúng trên câu trả lời của học sinh ở Hành trình Đông A và bài giáo viên giao, không tính xem thử), Câu hỏi Tiểu Tướng (số câu hỏi; trả lời được / số câu trả lời). Mỗi ô so với khoảng liền trước dài bằng nó (dòng phụ ghi hai khoảng) bằng mũi tên và chữ "Tăng" / "Giảm" / "Không đổi" / "Trước đó chưa có số liệu", không chỉ dựa vào màu. Bỏ ngưỡng tự đặt và nhãn đánh giá ("Cần thúc đẩy", "Ổn định"), bỏ tỉ lệ nội dung xuất bản (nội dung học sinh học nằm trong migration, không qua duyệt xuất bản).
- Cỡ ô theo chỗ, đo trước lần vẽ đầu: ở 1366×657, 1280×680, 1536×730 hàng biểu đồ chỉ cao 236 px nên ô gọn (nhãn, số, mức tăng / giảm) – bản đầu để ô cao theo nội dung bị ép thấp, chữ tràn ra ngoài ô; từ 228 px thêm dòng giải thích; từ 326 px (1920×940) chữ lớn. Điện thoại xếp chồng, có dòng giải thích.
- Máy chủ: `GET /api/analytics/summary?from=&to=` (quản trị trường chỉ trường mình, quản trị tổng toàn hệ thống; mặc định 30 ngày gần nhất; một câu SQL tính cả khoảng liền trước); `/api/analytics/usage` và `/api/analytics/ai` nhận thêm `from` / `to` (vẫn nhận `days`). Ngày theo giờ Việt Nam; `to` sau hôm nay lấy hôm nay; thiếu ngày, ngày sai, từ ngày sau đến ngày, quá 366 ngày trả 400; giáo viên, học sinh 403.
- `Pill`: thêm `disabled`; ghi thêm `aria-selected` / `aria-disabled` vì react-native-web 0.21 bỏ qua `accessibilityState` (trước đây trình đọc màn hình trên web không biết nút nào đang chọn, kể cả tab biểu đồ).
- Thống kê trường không còn tải kết quả theo khối (chỉ sáu đồng hồ dùng), Thống kê hệ thống không còn tải thống kê nội dung. `DashboardGauge` còn dùng ở mục "Sử dụng và AI" của quản trị trường và thống kê lớp của giáo viên.
- Kiểm thử: backend `analytics.spec.ts` 15/15 (ca mới: khoảng ngày, ranh giới 0 giờ, khoảng liền trước, phạm vi trường, 366 / 367 ngày, ngày sai, quyền); frontend `npm test` 279/279 (`admin-shell.test.cjs`; `dashboard-trend.test.cjs`: `rangeBuckets`, `rangeGranularity`), `typecheck`, `check:browsers`. Trên trình duyệt: `wt9_tmp/v65/s234_thong_ke_lich.cjs` 127/127 (hai cổng: mặc định 30 ngày, chọn nhanh, tự chọn, bốn kiểu khoảng sai, 121 ngày theo tuần, Học kỳ 1 / Cả năm học khi năm học có ngày học kỳ, năm cỡ màn hình không tràn, chữ không ra ngoài ô, không lỗi console); `s192` CLS 0 ở hai cổng (máy tính, điện thoại, CPU ×4).

## Thống kê: "Chỉ số tổng quan" trả lời "Học tốt không, ai cần nhắc" (27/12/2026, lần 3)

Người dùng gửi ảnh bốn ô của lần 2 (Học sinh vào học 2/5, Chặng hoàn thành 2 lượt, Trả lời đúng 60%, Câu hỏi Tiểu Tướng 40 câu): "này để vẫn chưa có ý nghĩa", rồi chọn hướng "Học tốt không, ai cần nhắc" (tiến độ trên 13 chặng, điểm quiz tổng thang 10 xếp mức theo Thông tư 22, mục "Cần chú ý" có nút xem tên; quản trị tổng xem theo trường). Làm cho cả hai cổng. Không có migration.

- Khung `components/admin/DashboardSummary.tsx` (viết lại) có hai ô và mục "Cần chú ý", tất cả theo khoảng ngày đang chọn (mặc định 30 ngày; chọn 7 ngày là "7 ngày chưa học"). Bỏ so sánh với khoảng liền trước.
  - **Tiến độ Hành trình**: số chặng đã công bố trung bình mỗi học sinh hoàn thành tính tới hết ngày cuối của khoảng, trên tổng số chặng, kèm phần trăm và thanh; "n em xong Phần 1", "n em xong cả 13 chặng"; khi đủ chỗ thêm "Trung bình mỗi em học thêm x,x chặng trong khoảng này".
  - **Điểm quiz tổng**: lấy lượt cao nhất của mỗi chặng (quiz tổng cho 3 lượt), đổi ra thang 10, trung bình theo từng em rồi trung bình các em có làm trong khoảng; số em ở mức Tốt (≥ 8,0) / Khá (≥ 6,5) / Đạt (≥ 5,0) / Chưa đạt. Chỉ mượn ba mốc điểm của Điều 9 Thông tư 22/2021/TT-BGDĐT (quy tắc thật xét nhiều môn), khung ghi "mốc 8,0 / 6,5 / 5,0 theo Thông tư 22".
  - **Cần chú ý** luôn đủ ba dòng (không có gì cần nhắc thì ghi dấu xanh / gạch, không ẩn dòng): quản trị trường "x/y học sinh chưa học" + **Xem tên**, quản trị tổng "x/y trường chưa có học sinh học" + **Xem trường**; "x học sinh điểm quiz tổng dưới 5" + **Xem tên**; "x/y câu hỏi Tiểu Tướng chưa trả lời được" (không liệt kê nội dung câu hỏi). Có biểu tượng kèm chữ, không chỉ dựa vào màu; nút trên điện thoại cao 44 px.
  - Cỡ theo chỗ đo trước lần vẽ đầu: hàng biểu đồ cao tối thiểu 256 px (trước 236) để ở 1366×657 – 1536×730 vừa hai ô và ba dòng; từ 238 px có tiêu đề "Cần chú ý", từ 340 px (1920×940) chữ lớn và dòng giải thích; điện thoại xếp chồng.
- Bảng danh sách (`DashboardDetail.tsx`) thêm ba loại theo khoảng ngày (dòng phụ ghi khoảng): "Học sinh chưa học", "Học sinh điểm quiz tổng dưới 5" (cột Điểm quiz tổng "x,x / 10", Chặng đã làm), "Trường chưa có học sinh học".
- Máy chủ: `GET /api/analytics/summary` trả về `progress`, `quiz`, `attention`, `ai` (một truy vấn); `GET /api/analytics/details?kind=idle_students|low_score|idle_schools&from=&to=` (idle_schools chỉ quản trị tổng). Mốc điểm `QUIZ_LEVELS` trong `analytics.service.ts`. Học sinh là tài khoản học sinh đang hoạt động; "chưa học" là không có hoạt động nào trong `hk_events` trong khoảng.
- Kiểm thử: backend `analytics.spec.ts` 15/15 (ca khoảng ngày viết lại: tiến độ, điểm và mức, Cần chú ý và danh sách đi kèm, phạm vi trường, quyền, ngày sai); frontend `npm test` 279/279, `typecheck`, `check:browsers`. Trên trình duyệt `wt9_tmp/v65/s235_hoc_tot_khong.cjs` 199/199 (hai cổng: số trên khung khớp API ở 30 ngày, 7 ngày và khoảng tự chọn; tám cỡ màn hình không tràn, không cắt chữ; nút Xem tên / Xem trường mở đúng danh sách cùng khoảng; khoảng sai; CLS 0; không lỗi console).

## Thống kê: bảng theo từng lớp, "Sử dụng và Trợ lý học tập", gọi trợ lý đúng tên (27/12/2026, lần 4)

Người dùng gửi bốn ảnh: (1) nút "Tiểu Tướng" ở tab biểu đồ – "bên trang học sinh để gì thì đổi lại cho đúng cho toàn bộ admin, admin trường, giáo viên"; (2) Thống kê trường "đổi giống bên admin" – ảnh chụp tab mở từ trước 35f4bee, bản đang chạy đã giống quản trị tổng (chỉ cần tải lại bằng Ctrl+Shift+R); (3) mục "Lớp và học sinh" – "cần làm tổng quan thui này quá chi tiết rồi và cũng không hiểu gì luôn"; (4–5) mục "Sử dụng và AI" – "quá là khó hiểu đổi luôn". Người dùng chọn "Bảng theo từng lớp", giáo viên "Gọn như quản trị trường", trang sử dụng "Ba câu hỏi rõ ràng". Không có migration.

- **Tên trợ lý**: trang học sinh gọi là "Trợ lý học tập" (migration 103), nên các trang thống kê của quản trị tổng, quản trị trường và giáo viên đổi "Tiểu Tướng" thành "Trợ lý học tập": tab và tiêu đề biểu đồ "Câu hỏi gửi Trợ lý học tập", khung "Chỉ số tổng quan", bảng danh sách trường, hồ sơ học sinh, trang AI của giáo viên, mô tả cột của dữ liệu nghiên cứu. Bên trong mục Trợ lý học tập của học sinh, nhân vật vẫn tên Tiểu Tướng (`components/ai`, `components/portal` không đổi). Cờ tính năng `ai_tutor` vẫn ghi "AI Tutor Tiểu Tướng" trong cơ sở dữ liệu nhưng không trang nào hiện, nên không làm migration. `admin-shell.test.cjs` chặn chữ "Tiểu Tướng" trong 8 tệp thống kê của cổng quản trị.
- **Câu hỏi Trợ lý học tập chỉ đếm câu của học sinh** (tài khoản học sinh đang hoạt động), trước đây gồm cả câu giáo viên hỏi: khung "Chỉ số tổng quan", biểu đồ (`student_questions` trong `/api/analytics/ai`; bản API cũ chưa có thì dùng `questions`), cột "Câu hỏi Trợ lý học tập 30 ngày" của danh sách trường. Phụ đề trang ghi "Câu hỏi của học sinh chỉ được đếm".
- **"Lớp và học sinh" (quản trị trường) và "Thống kê lớp" (giáo viên)**: một trang `ClassOverview` trong `components/admin/AnalyticsTeacher.tsx`, thay trang một lớp có sáu đồng hồ, chủ đề cần ôn, so sánh lớp, tiến độ từng chặng, bảng vàng.
  - Bộ chọn khoảng như mục Tổng quan: quản trị trường có thêm Học kỳ 1 / Học kỳ 2 / Cả năm học; giáo viên chọn 7 / 30 / 90 ngày và lịch.
  - Bảng "Theo từng lớp", mỗi lớp đang hoạt động một dòng (giáo viên chỉ thấy lớp mình phụ trách): Lớp (giáo viên phụ trách hoặc "Chưa phân công giáo viên"; giáo viên thấy năm học), Sĩ số, Đang học x/y, Tiến độ Hành trình (số chặng trung bình mỗi em hoàn thành tính tới hết ngày cuối, kèm thanh), Điểm quiz tổng (thang 10, mức theo mốc 8,0 / 6,5 / 5,0, số em đã làm), Cần chú ý ("n em chưa học", "n em dưới 5 điểm", "Không ai cần nhắc"), nút Xem. Cách tính giống khung "Chỉ số tổng quan".
  - Bấm lớp mở bảng học sinh của lớp: Tiến độ x/13 chặng, Điểm quiz tổng, Học gần nhất, Ghi chú ("Chưa học", "Dưới 5 điểm"), nút "Gửi nhận xét"; bấm tên mở hồ sơ học sinh; nút "Tải báo cáo PDF của lớp" (báo cáo cũ của lớp, vẫn có tiến độ từng chặng, học sinh cần hỗ trợ, chủ đề cần ôn).
  - Xuất PDF của trang: "Báo cáo thống kê lớp và học sinh" (giáo viên: "các lớp phụ trách"), gồm phần tổng hợp và bảng theo từng lớp.
- **"Sử dụng và Trợ lý học tập"** (quản trị trường; `UsageDashboard` trong `AnalyticsAdmin.tsx`, thay "Sử dụng và AI" có đồng hồ, token, hạn mức, chi phí, tư liệu được hỏi nhiều), theo khoảng ngày:
  1. *Học sinh có vào học đều không?* – Có vào học x/y học sinh, Mỗi ngày trung bình (cộng số em vào học từng ngày rồi chia cho số ngày của khoảng), Ngày có học sinh học, Học nhiều nhất vào (thứ), biểu đồ số học sinh vào học từng ngày (khoảng dài hơn 92 ngày: từng tuần).
  2. *Học sinh đã làm gì?* – theo các bước của chặng: Nghe kể chuyện (bước 1, xem hết video), Làm bài quiz tổng (bước 2), Vào trận đánh (bước 3, trận đã xong), Hoàn thành chặng (lần đầu), Thách đấu (số trận), Thi cùng lớp (số phòng có học sinh vào).
  3. *Trợ lý học tập* – số em đã hỏi và số câu, trả lời được, chưa trả lời được (kèm lý do theo cách nói của trang học sinh), bị báo sai. Chỉ đếm, không hiện nội dung câu hỏi.
  - PDF "Báo cáo sử dụng và Trợ lý học tập": ba phần trên và số học sinh vào học từng ngày (hoặc từng tuần).
- Máy chủ: `GET /api/analytics/classes/overview` (+ `/export`), `GET /api/analytics/classes/:id/students`, `GET /api/analytics/usage/overview` (quản trị trường, quản trị tổng); `usage/export` nhận `from` / `to` thay `days`. Học sinh là tài khoản học sinh đang hoạt động; ngày theo giờ Việt Nam; mỗi trang một truy vấn (bảng lớp hai). `DashboardPanels.tsx` bỏ `UsageCard`, `AiCard`. Đồng hồ nửa vòng (`DashboardGauge`) chỉ còn ở mục "Kết quả" của quản trị trường.
- Kiểm thử: backend `analytics.spec.ts` 16/16 (ca mới: bảng theo từng lớp, học sinh của lớp, phạm vi giáo viên / trường, trang sử dụng, báo cáo PDF / Excel), `research.spec.ts`; frontend `npm test` 279/279, `typecheck`, `check:browsers`. Trên trình duyệt `wt9_tmp/v65/s236_lop_va_su_dung.cjs` 102/102 (quản trị trường: số trong bảng lớp và trang sử dụng khớp API ở 30 ngày, 7 ngày và 151 ngày theo tuần, bảng học sinh, hồ sơ, Gửi nhận xét, ba file PDF; giáo viên: chỉ lớp mình, chọn ngày trên lịch; quản trị tổng: tab "Trợ lý học tập"; sáu cỡ màn hình từ 1920×940 tới 390×844 không tràn, không cắt chữ; CLS 0; không lỗi console).
- CI của commit 514db18: `main` đạt cả năm phần; `fuctionlist` (cùng commit) hỏng ở Chặng 2, kịch bản Playwright UI-03 (quản trị tổng mở Quản lý → Trường học, chờ thấy tên trường). Nguyên nhân nằm ở kịch bản (`e2e/ui.spec.mjs`, 25/12/2026), không ở trang: màn Thống kê hệ thống vẫn nằm ẩn phía sau (expo-router giữ màn trước, `display:none`) và bảng theo từng trường của nó (`#dashboard-schools`, có từ 18/11) cũng có tên trường; `getByText(tên trường).first()` trúng ô ẩn đó nếu bảng thống kê tải xong trước danh sách trường, nên kịch bản đạt hay hỏng tùy may rủi (trên máy dựng giống CI hỏng cả hai lượt). Sửa một dòng: `.filter({ visible: true })` trước `.first()`. Chạy lại trên máy giống CI (PostgreSQL tạm, máy chủ, web cổng 4181, dữ liệu `seed-ci-data.mjs`, Chrome): UI-03 đạt 3/3 lần, cả 10 kịch bản đạt trên dữ liệu mới.

## Thống kê trường: làm lại tab "Kết quả"; rà trang "Duyệt nội dung" (27/12/2026, lần 5)

Người dùng: "1) làm lại tab kết quả đi 2) hình ảnh này kiểm tra toàn bộ code coi chỗ này còn không tất là luồng đi còn không không thì xóa luôn đi" (kèm ảnh trang Duyệt nội dung của quản trị trường).

- **Tab "Kết quả" của Thống kê trường** (`ResultsDashboard` trong `components/admin/AnalyticsTeacher.tsx`) thay sáu chỉ số phần trăm, biểu đồ ba thanh, ba đồng hồ có nhãn tự đặt ("Sôi nổi / Khá / Cần thúc đẩy"), thẻ Nổi bật và hai bảng xếp hạng. Số liệu theo khoảng ngày chọn (7 / 30 / 90 ngày, Học kỳ 1 / 2, Cả năm học, lịch), cùng cách tính với khung "Chỉ số tổng quan" và bảng "Lớp và học sinh". Trang trả lời ba câu hỏi:
  1. *Lớp nào học tốt, lớp nào cần giúp?*
     - Câu "Toàn trường": x/y học sinh có học, trung bình mỗi em xong a/13 chặng, điểm quiz tổng trung bình, số em theo mức.
     - Câu "Cao nhất / Thấp nhất".
     - Bảng gồm Hạng, Đang học, Tiến độ Hành trình, Điểm quiz tổng kèm mức, Số em theo mức. Hạng xếp theo điểm quiz tổng, bằng điểm thì theo tiến độ; nhóm chưa có điểm thì không xếp hạng.
     - So sánh được theo Từng lớp, Theo khối hoặc Theo giáo viên.
  2. *Chặng nào học sinh còn yếu?* – điểm quiz tổng của từng chặng có bài làm, chặng điểm thấp đứng trước (thang 10, mỗi em lấy lượt cao nhất).
  3. *Câu nào học sinh hay trả lời sai?* – các câu của quiz tổng có từ 5 lượt trả lời trong khoảng ngày, tỉ lệ đúng thấp đứng trước, tối đa 5 câu.
  - Mức Tốt / Khá / Đạt / Chưa đạt chỉ mượn mốc điểm 8,0 / 6,5 / 5,0 của Điều 9 Thông tư 22/2021, phần chú thích trên trang ghi rõ điều này.
  - Máy chủ:
    - `GET /api/analytics/results?by=class|grade|teacher&from&to`: chỉ quản trị trường gọi được, một truy vấn.
    - `GET /api/analytics/export?by&format=pdf&from&to`: gồm các phần Tổng hợp, Kết quả theo lớp / khối / giáo viên, Điểm quiz tổng từng chặng, Câu hay trả lời sai.
  - Báo cáo PDF ghi điểm và số chặng với một chữ số thập phân như trên màn hình ("6,0 / 10", "1,0 / 13"), kể cả báo cáo bảng theo từng lớp.
  - Đã bỏ mã không còn dùng: `DashboardGauge.tsx`, `usePeriodPicker` (ReportKit), `ResultsCard` (DashboardPanels), `grade()` (SystemDashboard). `BarRow` nhận thêm tham số `format`.
- **Rà trang "Duyệt nội dung" của quản trị trường:**
  - *Nội dung chia sẻ:* còn dùng nên giữ nguyên.
    - Giáo viên gửi câu hỏi, bộ đề hoặc hành trình vào kho chung của trường bằng nút "Gửi vào kho của trường" ở Ngân hàng câu hỏi / Bộ đề / Hành trình học, hoặc đính kèm khi soạn Tin nhắn.
    - Quản trị trường duyệt ở trang này.
    - Nội dung đã duyệt vào kho của trường; giáo viên dùng ở "Kho của trường" và ở Thư viện học liệu → "Giáo viên khác".
  - *Đề kiểm tra* (migration 068): còn dùng nên giữ nguyên.
    - Giáo viên gửi duyệt ở Thư viện học liệu → Đề kiểm tra.
    - Quản trị trường duyệt, giáo viên tổ chức thi.
    - Học sinh làm bài ở Thách đấu → "Bài kiểm tra của lớp".
  - *Đề xuất lên kho hệ thống* (`target = 'system'`): không còn ai dùng được, nên đã bỏ.
    - Lý do: quản trị trường không còn Ngân hàng câu hỏi / Bộ đề / Hành trình từ 14/11 (5814c80), còn quản trị tổng không có trang duyệt.
    - Máy chủ:
      - API chỉ nhận `target = 'school'`, gửi 'system' bị từ chối (422).
      - Chỉ giáo viên được gửi, chỉ quản trị trường được duyệt. Quản trị tổng không còn danh sách duyệt (403).
      - Các yêu cầu 'system' cũ không hiện ra và không duyệt được.
    - Giao diện: bỏ cột "Gửi tới", nút rút lại của quản trị trường và chữ "kho hệ thống".
    - Không có migration: các dòng `hk_shares` cũ có `target = 'system'` vẫn giữ nguyên trong cơ sở dữ liệu.
  - Thông báo bài kiểm tra gửi học sinh trước đây ghi "Vào mục Kỳ thi", nhưng mục này đã bỏ từ 04/12. Nay thông báo ghi "Vào mục Thách đấu, phần "Bài kiểm tra của lớp"".
- **Kiểm thử:**
  - Máy chủ: `analytics.spec.ts` 16/16 (thêm ca kết quả học tập mới); `sprint4.spec.ts` (bỏ đề xuất lên kho hệ thống); `assignments.spec.ts` (lời thông báo bài kiểm tra).
  - Giao diện: `npm test` 279/279, `typecheck`, `check:browsers`.
  - Trên trình duyệt: `wt9_tmp/v65/s237_ket_qua_duyet.cjs` đạt 125/125. Bộ thử kiểm tra:
    - số trên tab Kết quả khớp API ở 30 ngày, 7 ngày và một khoảng không có dữ liệu, khi so sánh theo lớp, theo khối và theo giáo viên;
    - nút Xuất PDF; 6 cỡ màn hình; CLS 0;
    - giáo viên gửi câu hỏi, quản trị trường duyệt, câu hỏi vào kho của trường;
    - gửi 'system' bị từ chối.

## Bỏ trang "Duyệt nội dung"; giáo viên tự tổ chức thi bằng mã PIN (27/12/2026, lần 6)

Người dùng hỏi giáo viên và học sinh còn cần trang "Duyệt nội dung" không, được giải thích hai hướng (A: bỏ bước duyệt, giữ tính năng; B: bỏ hẳn), rồi chọn: "bỏ hết đi giáo viên tự tổ chức rồi đưa mã pin luôn đi" (hướng B).

- **Đã bỏ:**
  - Quản trị trường: mục "Duyệt nội dung" (`tab=review` cũ mở Thống kê trường).
  - Giáo viên:
    - nút "Gửi vào kho của trường" ở chi tiết câu hỏi / bộ đề / hành trình, cùng trạng thái chia sẻ và lý do từ chối;
    - đính kèm câu hỏi / bộ đề / hành trình khi soạn Tin nhắn. Tin nhắn còn hai thư mục Hộp thư đến / Đã gửi và vẫn gửi kèm mã tham gia lớp được;
    - Thư viện học liệu: mục "Giáo viên khác" và "Đề kiểm tra" (gửi đề giữa kỳ / cuối kỳ cho quản trị trường duyệt, tổ chức thi có mật khẩu).
  - Học sinh: phần "Bài kiểm tra của lớp" ở cuối trang Thách đấu.
- **Thay bằng:** giáo viên mở phòng ở "Thi đấu trực tiếp", hoặc bấm "Tổ chức thi" ở Thư viện học liệu, rồi đưa mã PIN 6 số. Học sinh nhập mã ở ô "Thi cùng lớp" trong mục Thách đấu. Ô này cũng báo khi lớp của em đang có phòng thi.
- **Máy chủ:**
  - Xóa `ShareService` (`/api/content/shares…`) và `ExamService` (`/api/classroom/exams…`); các đường dẫn cũ trả 404.
  - `POST /api/content/messages` từ chối thư có đính kèm (400). Thư cũ có đính kèm vẫn đọc được, chỉ không hiện phần đính kèm.
  - Chi tiết câu hỏi / bộ đề / hành trình không còn trả `shares`. Bỏ `quiz.cloneInto`, `journey.cloneInto` vì chỉ chia sẻ dùng.
  - Bài tập của đề kiểm tra cũ (`hk_exams` đã lên lịch) vẫn đòi đúng mật khẩu và giờ mở khi học sinh bắt đầu.
- **Giữ nguyên dữ liệu:**
  - `hk_shares`, `hk_exams`, thư cũ có đính kèm và nội dung đã có trong kho trường không bị xóa.
  - Nội dung trong kho trường: giáo viên vẫn xem và chép về kho của mình được.
- **Migration 114** (`114_bo_duyet_noi_dung.sql`) chỉ đổi chữ:
  - ẩn câu Hướng dẫn "Duyệt nội dung của giáo viên gửi lên?" của quản trị trường;
  - đổi câu Hướng dẫn "Bài kiểm tra của lớp ở đâu?" của học sinh thành "Thầy cô cho thi trên lớp thì vào đâu?" (cách vào phòng bằng mã PIN);
  - sửa ghi chú `question_bank` của `hk_permission_features`;
  - câu quản trị đã tự sửa giữ nguyên.
- **Tài liệu:** `README.md` (mô tả cổng giáo viên / quản trị trường / quản trị tổng), `database/migrations/README.md`, lịch sử migration trong AGENTS.md (số tiếp theo 115).
- **Kiểm thử:**
  - Máy chủ:
    - `migrations.spec.ts` 51/51, thêm ca 114: câu quản trị đã sửa giữ nguyên, không xóa dòng, chạy lại không đổi;
    - `sprint4.spec.ts` + `assignments.spec.ts` 23/23: đường dẫn cũ 404, thư có đính kèm bị từ chối, kho trường cũ vẫn dùng được, bài thi cũ vẫn đòi mật khẩu.
  - Giao diện: `npm test` 279/279, `typecheck`, `check:browsers`.
  - Trên trình duyệt: `wt9_tmp/v65/s238_bo_duyet_noi_dung.cjs` đạt 43/43, gồm:
    - menu và `tab=review` của quản trị trường, Trợ giúp của quản trị trường;
    - Tin nhắn của giáo viên (mã lớp, không đính kèm, 390 px), chi tiết câu hỏi, Thư viện học liệu, "Tổ chức thi";
    - học sinh nhập mã PIN ở 1366 px và 390 px, liên kết `?pin=`, Hướng dẫn của học sinh.
  - Bộ đề và Hành trình học đang ẩn khỏi menu giáo viên (`TEMP_HIDDEN_TEACHER_TABS` của nhóm) nên không kiểm tra chi tiết hai trang này trên trình duyệt.

## Xóa hẳn dữ liệu chia sẻ và đề kiểm tra cũ (27/12/2026, lần 7)

Người dùng trả lời câu hỏi có xóa hẳn các yêu cầu chia sẻ và đề kiểm tra giữa kỳ / cuối kỳ cũ không: "xóa luôn dữ liệu cũ và xóa luôn chia sẻ đề kiểm tra đi".

- **Migration 115** (`115_xoa_chia_se_de_kiem_tra.sql`, không lấy lại được):
  - Đề kiểm tra: xóa bài thi đã tổ chức (bài tập gắn với `hk_exams`) cùng bài nộp, lượt làm bài và câu trả lời của lượt đó; xóa thông báo loại `exam` và thông báo nhắc / chấm điểm của bài thi đó; bỏ bảng `hk_exams`.
  - Chia sẻ: bỏ cột đính kèm của thư cũ (`hk_messages.entity`, `entity_id`, `share_id`) và bảng `hk_shares`.
  - Giữ nguyên: tin nhắn (tiêu đề, nội dung, người nhận, đã đọc, mã lớp), nội dung đã có trong kho trường, bộ đề của giáo viên, bài tập thường.
  - Xóa trong migration nên kho dữ liệu đã xóa (052) không ghi gì; các bản sao lưu cũ không bị sửa.
- **Máy chủ:** bỏ phần kiểm tra mật khẩu / giờ mở của bài thi cũ khi học sinh bắt đầu bài tập (`POST /api/classroom/assignments/:id/start` không nhận mật khẩu nữa), danh sách bài tập của học sinh không còn `exam_*`; xóa câu hỏi / bộ đề / hành trình không còn xóa yêu cầu chia sẻ.
- **Giao diện:** bỏ kiểu `exam_*` của bài tập; chuông thông báo của học sinh không còn loại `exam`.
- **Tài liệu:** `database/migrations/README.md`, số migration trong `AGENTS.md`, lịch sử migration trong AGENTS.md của thư mục test (số tiếp theo 116).
- **Kiểm thử:**
  - Máy chủ:
    - `migrations.spec.ts` 52/52, thêm ca 115: dữ liệu mẫu có bài thi đã tổ chức, bài tập thường, thư kèm bộ đề đã vào kho trường; sau 115 chỉ còn bài tập thường, thư, người nhận và bộ đề; kho dữ liệu đã xóa không thêm dòng; chạy lại không đổi;
    - `sprint4`, `assignments`, `classroom`, `live`, `journey_editor` 56/56.
  - Giao diện: `npm test` 279/279, `typecheck`, `check:browsers`.
  - Trên trình duyệt (cơ sở dữ liệu thử đã chạy 115): `wt9_tmp/v65/s238_bo_duyet_noi_dung.cjs` 43/43; gửi, đọc thư và hộp thư đến của học sinh / quản trị trường, danh sách bài tập của học sinh đều trả 200.

## Trường học: chi tiết trường có mục "Lớp học" (27/12/2026, lần 8)

Người dùng: ở trang quản trị tổng, bấm vào một trường "chưa xem được là trường đó có bao nhiêu lớp và lớp đó có bao nhiêu học sinh và giáo viên".

- **Chi tiết trường** (Trường học → bấm một trường): mục **Lớp học** đứng ngay dưới hàng số liệu, trước đường dẫn riêng, địa chỉ và quản trị viên, nên mở trường là thấy.
  - Chọn năm học bằng nút (chỉ hiện khi trường có hơn một năm học), mặc định năm đang hoạt động, không có thì năm mới nhất.
  - Dòng tổng: "Năm học X: N lớp (k lớp đã lưu trữ) · S học sinh · T giáo viên phụ trách".
  - Bảng từng lớp: tên lớp và khối, số học sinh (kèm sĩ số dự kiến nếu có), giáo viên phụ trách học kỳ 1 / học kỳ 2 (một người cả năm thì ghi tên, một học kỳ thì ghi "(HK1)" hoặc "(HK2)", chưa có thì "Chưa phân công").
  - Bấm một lớp: giáo viên phụ trách từng học kỳ và danh sách học sinh (mã, họ tên, ngày sinh, giới tính); nút "Về thông tin trường" quay lại đúng năm học đang xem. Chỉ xem, không sửa.
  - Thẻ số lớp ở hàng số liệu ghi "(mọi năm học)" để khác với số lớp của một năm.
- **Máy chủ:** `GET /api/admin/classes` trả thêm `term_teachers` (giáo viên phụ trách cả hai học kỳ, cùng dạng chi tiết lớp). Quản trị tổng xem lớp của một trường bằng `school_id`; quản trị trường vẫn chỉ thấy trường mình. Không đổi cơ sở dữ liệu, không có migration.
- **Kiểm thử:**
  - Máy chủ: `class_semesters`, `sprint2`, `class_excel` 37/37 (thêm kiểm tra `term_teachers` và lớp của trường khi quản trị tổng xem).
  - Giao diện: `npm test` 280/280 (thêm ca cho mục Lớp học và thứ tự trong chi tiết trường), `typecheck`.
  - Trên trình duyệt: `wt9_tmp/v65/s239_lop_cua_truong.cjs` 52/52 ở 1366×657, 1920×940 và điện thoại 390×844: số trên dòng tổng và từng lớp khớp máy chủ, nút năm học, năm học chưa có lớp, mở lớp đông nhất (giáo viên từng học kỳ, đủ học sinh), quay lại giữ năm học, không tràn ngang, không lỗi console.

## Đăng xuất ở một tab không làm tab khác đăng xuất theo (27/12/2026, lần 9)

Người dùng (kèm ảnh trang đăng nhập "Bạn đã đăng xuất khỏi hệ thống."): "cùng 1 trang chrome á thì 1 tab đăng xuất thì tab nếu nhân đôi cũng không có được đăng xuất theo".

- **Nguyên nhân:** cả trình duyệt dùng chung một phiên trong localStorage; tab đăng xuất xóa phiên đó và thu hồi trên máy chủ, các tab khác nhận sự kiện `storage` nên đăng xuất theo.
- **Mỗi tab một phiên** (`lib/storage.ts`, `components/auth.tsx`): tab giữ bản phiên riêng trong sessionStorage (tab nhân đôi có sẵn bản chép, tab mở thêm vào bằng phiên nhớ trên máy rồi giữ bản riêng); tab đã đăng nhập không đi theo đăng nhập / đăng xuất của tab khác. Đăng xuất ở một tab: còn tab khác dùng cùng phiên thì chỉ đăng xuất tab đó ("Đã đăng xuất ở tab này. Tab khác đang mở vẫn giữ đăng nhập."), tab cuối cùng đăng xuất thì máy chủ thu hồi phiên như trước. Tab mới mở sau khi đăng xuất phải đăng nhập; tab vừa bấm Đăng xuất không tự vào lại bằng phiên nhớ trên máy (vd: tài khoản khác đang đăng nhập ở tab khác) cho tới khi đăng nhập ở chính tab đó. Áp dụng cả bốn cổng.
- Không đổi máy chủ, không có migration. Tài liệu: `docs/DANG_NHAP_VA_DIEU_HUONG.md` (mục "Mỗi tab một phiên"), `AGENTS.md`.
- **Kiểm thử:**
  - Giao diện: `npm test` 284/284 (thêm bốn ca trong `stay-signed-in.test.cjs`, chạy thật `lib/storage.ts` với nhiều tab giả), `typecheck`, `check:browsers`.
  - Trên trình duyệt: `wt9_tmp/v65/s240_tab_dang_xuat.cjs` 51/51: tab nhân đôi và tab mở thêm vẫn đăng nhập sau khi một tab đăng xuất (cả khi hiện lại, tải lại), phiên chưa bị thu hồi, tab mới mở phải đăng nhập, tab cuối đăng xuất thì thu hồi; một tab đăng xuất như cũ; tab đang ở form đăng nhập vào theo; tab học sinh không bị đổi tài khoản khi tab khác đăng nhập học sinh khác; phiên riêng bị thu hồi thì dùng phiên còn nhớ; tab vừa bấm Đăng xuất không tự vào tài khoản học sinh khác (hiện lại, tải lại) và đăng nhập lại bằng form được; không lỗi console.

## "Thống kê lớp" của giáo viên thành trang tổng quan (27/12/2026, lần 10)

Người dùng (kèm ảnh trang chỉ có bảng ba lớp và nhiều chỗ trống): "thống kê lớp bên trang giáo viên cần làm chi tiết và rõ hơn nè như cái tổng quan á".

- **Trang mới** `components/admin/TeacherDashboard.tsx` (thay `TeacherAnalytics`), cùng bố cục với Tổng quan của Thống kê trường:
  - hàng **Xem**: "Tất cả lớp (n)" hoặc một lớp; mọi số liệu bên dưới chỉ tính phạm vi đã chọn (lớp trùng tên ghi thêm năm học);
  - hàng chỉ số hiện tại: Lớp phụ trách / Lớp đang xem, Học sinh / Sĩ số, Học hôm nay (số em, số lượt), Học 7 ngày qua – bấm để xem tên học sinh, bấm tên mở hồ sơ chồng lên hộp;
  - biểu đồ chuyển tab Học sinh / Học tập / Trợ lý học tập theo khoảng ngày (khoảng dài hơn 92 ngày gom theo tuần) và khung **Chỉ số tổng quan** (`DashboardSummary`, thêm `noStudents`) với nút Xem tên;
  - cuối trang: bảng **Theo từng lớp** (bấm một lớp để chọn lớp đó, về đầu trang), hoặc **Học sinh lớp …** khi đang xem một lớp (hồ sơ, Gửi nhận xét); Xuất PDF là báo cáo của lớp đang xem hoặc bảng các lớp.
- **Dùng chung với "Lớp và học sinh" của quản trị trường** (`AnalyticsTeacher.tsx`): `ClassOverviewTable`, `ClassStudentsTable`, `classStudentsLine`, `FeedbackSheet`; hộp danh sách `DashboardDetailSheet` có `classScope` (chỉ học sinh của các lớp đang xem), `onPerson`, hộp con. `DashboardMetric` thêm `basis` (bốn ô xếp 2 × 2 khi hẹp) và ô không bấm được cũng mang testID.
- **Máy chủ** (không có migration): `GET /api/analytics/classes/summary[?from&to&class_id]` (số liệu hiện tại, biểu đồ, Chỉ số tổng quan của các lớp đang phụ trách hoặc một lớp; lớp không phụ trách 404) và `GET /api/analytics/classes/details?kind=students|active_today|active_7|idle_students|low_score[&class_id]`; `summary()` tách `periodSummary()` dùng chung. PDF "các lớp phụ trách" / "Lớp và học sinh" thêm Tiến độ Hành trình, Điểm quiz tổng, Câu hỏi gửi Trợ lý học tập.
- **Kiểm thử:**
  - Máy chủ: `test/analytics.spec.ts` 16/16 (số liệu, biểu đồ theo ngày / tuần, lọc theo lớp, 404 / 400 / 403, danh sách tên, PDF).
  - Giao diện: `npm test` 285/285 (ca mới trong `admin-shell.test.cjs`), `typecheck`, `check:browsers`.
  - Trên trình duyệt: `wt9_tmp/v65/s241_thong_ke_lop_gv.cjs` 116/116 – số trên trang khớp API ở 30 ngày, 7 ngày, lịch, 200 ngày (theo tuần), tất cả lớp và từng lớp; hộp tên, hồ sơ chồng lên hộp, Gửi nhận xét, PDF; bảy cỡ màn hình từ 1920×940 tới 390×844 không tràn, không cắt chữ, không lọt khỏi khung; CLS 0; "Lớp và học sinh" của quản trị trường vẫn như cũ.

## Trang lớp của giáo viên làm lại; bỏ mục "Ngân hàng câu hỏi" (27/12/2026, lần 11)

Người dùng (kèm hai ảnh: trang "Xem lớp" có cột Nhân vật – "Chưa chọn nhân vật", "Điểm · vàng · tim" và nhiều chỗ trống; menu giáo viên có "Ngân hàng câu hỏi"): "1) Hình ảnh 1 cần làm lại đi nè 2) Hình ảnh 2 thư viện tài liệu á thì xóa cái ngân hàng câu hỏi đi".

- **Trang lớp** (`ClassManager.tsx` – `ClassView`, `ClassPeople.tsx` – `ClassStudents`):
  - dòng dưới tên lớp: khối, năm học, giáo viên phụ trách; lớp lưu trữ ghi rõ "chỉ xem, không thêm hay xóa học sinh";
  - thẻ **Mã tham gia lớp** gọn: mã, cách gửi (Tin nhắn → học sinh mở Khóa học, chọn lớp, nhập mã), nút **Sao chép mã** (web, `lib/clipboard.ts`), nút **Cập nhật mã** có hộp xác nhận giải thích quy ước DongA + lớp + giáo viên + học kỳ + năm học (mã đã đúng thì báo "giữ nguyên"), công tắc tự tham gia có câu giải thích;
  - phần **Học sinh của lớp** lấy số liệu 30 ngày qua từ `GET /api/analytics/classes/:id/students` (cùng cách tính với Thống kê lớp): bốn ô Sĩ số, Có học 30 ngày qua, Tiến độ trung bình, Điểm quiz trung bình (mốc 8,0 / 6,5 / 5,0); yêu cầu rời lớp đang chờ; nút lọc Tất cả / Chưa học / Dưới 5 điểm; ô tìm theo tên, mã không phân biệt dấu (`foldText`);
  - bảng dùng chung `ClassStudentsTable` (thêm `onRemove`, `empty`): tiến độ Hành trình, điểm quiz tổng, học gần nhất, ghi chú; bấm tên mở hồ sơ, Gửi nhận xét, nút xóa khỏi lớp (có tên cho trình đọc màn hình, hộp xác nhận). Bỏ các cột trò chơi (nhân vật, điểm, vàng, tim);
  - nút **Xem Thống kê lớp** mở Thống kê lớp với đúng lớp đó. Mỗi lần đổi mục, expo-router đẩy một màn mới (state của `TeacherApp` cũ không sang), nên lớp đi qua biến của module `openClassStats` / `takePendingClass` trong `TeacherDashboard.tsx` như `pendingPin` của trang học sinh; chọn mục trên menu thì vẫn "Tất cả lớp".
- **Bỏ mục Ngân hàng câu hỏi** của giáo viên: xóa `QuestionBank.tsx` và `MapPicker(.web).tsx` (chỉ trang này dùng), mục trên menu, tám hàm API chỉ trang này gọi trong `api/learningApi.ts`; còn `listQuestions` (chọn câu hỏi) và `createQuestion` (trình biên tập đề của Thư viện học liệu). Đường dẫn cũ `?tab=questions` mở Lớp học. Câu hỏi đã soạn và API máy chủ giữ nguyên; gợi ý của Bộ đề chỉ tới trình biên tập đề.
- **Migration 116** `116_trang_lop_bo_ngan_hang_cau_hoi.sql` (chỉ sửa chữ, không xóa dòng): ba câu Hướng dẫn của giáo viên viết lại ("Soạn câu hỏi và bộ đề ở đâu?", "Mời học sinh vào lớp thế nào?" thay "Tạo lớp và mời học sinh vào lớp thế nào?", "Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?"), ẩn câu "Giao bài tập và chấm điểm như thế nào?" (mục Bài tập không còn); câu quản trị đã tự sửa thì giữ nguyên.
- **Kiểm thử:**
  - Máy chủ: `test/migrations.spec.ts` 53/53 (ca mới cho 116; số câu Hướng dẫn đang hiện của ca 031–034 hạ xuống ≥ 29 vì 114, 116 ẩn câu cũ), `test/platform.spec.ts` 16/16 (câu của giáo viên nay là "Mời học sinh vào lớp").
  - Giao diện: `npm test` 285/285, `typecheck`, `check:browsers`.
  - Trên trình duyệt: `wt9_tmp/v65/s242_trang_lop_gv.cjs` 83/83 – menu không còn Ngân hàng câu hỏi, `?tab=questions` về Lớp học; bốn ô, từng dòng bảng khớp API; lọc, tìm không dấu và theo mã; Sao chép mã (bộ nhớ tạm có đúng mã), Cập nhật mã; hồ sơ, Gửi nhận xét, hộp xóa (bấm Hủy, học sinh còn trong lớp); Xem Thống kê lớp mở đúng lớp, chọn từ menu thì "Tất cả lớp"; sáu cỡ màn hình từ 1920×940 tới 390×844 không tràn, không cắt chữ, CLS ≤ 0,0006; Trợ giúp hiện câu mới của 116.

## Thi đấu trực tiếp chỉ lấy bộ đề trong Thư viện học liệu; Trợ giúp chỉ nói điều có trên trang (28/12/2026, lần 12)

Người dùng (kèm hai ảnh: trang "Tạo phòng thi đấu" có lựa chọn "Chọn từ ngân hàng câu hỏi" / "Bộ đề trong thư viện học liệu"; trang Trợ giúp của giáo viên): "1) này xóa luôn cái ngân hàng câu hỏi đi nha giờ chỉ còn thư viện học liệu của ảnh 1 2) hình ảnh 2 trợ giúp này viết gì mà bên hệ thống có nha và thấy được không có không thấy được thì khỏi viết vào hình ảnh 2".

- **Tạo phòng thi đấu** (`LiveManager.tsx` – `CreateRoomPage`): bỏ lựa chọn "Chọn từ ngân hàng câu hỏi" cùng hộp chọn từng câu (`QuestionPicker`) và việc tự gộp câu đã chọn thành bộ đề mới. Thẻ **Bộ đề** chỉ còn ô "Bộ đề trong Thư viện học liệu *" (bộ đề có câu hỏi) kèm lời chỉ: soạn đề ở Thư viện học liệu (nút "Tạo đề"), ở đó bấm "Tổ chức thi" cũng mở trang này với bộ đề đã chọn. Chưa có bộ đề nào có câu hỏi thì thẻ báo "Chưa có bộ đề nào có câu hỏi…" và có nút **Mở Thư viện học liệu** (`onGoLibrary`, nối ở `TeacherApp.tsx`). Dòng giới thiệu của trang danh sách và trang trống nói "chọn một bộ đề". `QuestionPicker` vẫn giữ trong `ContentKit.tsx` vì trang "Bộ đề" (`QuizManager.tsx`, nhóm ẩn khỏi menu từ 07/11/2026) còn dùng.
- **Trợ giúp**: rà từng câu Hướng dẫn giáo viên nhìn thấy với nút, thẻ, mục đang có trong mã. Đúng sẵn, giữ nguyên: "Mời học sinh vào lớp thế nào?", "Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?", "Gửi thông báo tới lớp và đặt lịch gửi?", "Tài khoản bị khóa tạm thì sao?" (5 lần sai, khóa 15 phút). Sai hoặc nói tới thứ không có, sửa bằng **migration 117** `117_tro_giup_dung_voi_he_thong.sql` (chỉ sửa chữ, không xóa dòng, câu quản trị đã tự sửa giữ nguyên):
  - câu chung "Tôi quên mật khẩu thì làm thế nào?": đúng tên nút ("Quên mật khẩu?", "Gửi mã xác thực", "Xác nhận mã", "Lưu mật khẩu"), mã dùng được 5 phút; giáo viên không đặt lại được mật khẩu cho học sinh – quản trị trường cấp lại mật khẩu tạm (quản trị trường thì nhờ quản trị tổng);
  - câu chung "Vì sao hệ thống bắt tôi đổi mật khẩu khi đăng nhập lần đầu?": quy tắc đang áp dụng (`lib/password-policy.ts`: từ 6 ký tự, có chữ không dấu, số và ký tự đặc biệt, không khoảng trắng), không phải "tối thiểu 8 ký tự";
  - "Soạn câu hỏi và bộ đề ở đâu?": thêm cách tải file Word; bỏ câu "câu hỏi đã soạn trước đây vẫn được giữ" vì không còn trang nào xem được;
  - "Tổ chức thi đấu trực tiếp trên lớp ra sao?": không còn mã QR (bỏ từ 16/11/2026), đúng tên nút, học sinh nhập mã ở ô "Thi cùng lớp" của mục Thách đấu, báo cáo trận ở "Xem báo cáo trận";
  - "Gặp lỗi hệ thống thì báo ở đâu?": thẻ "Gửi phản hồi" (không có "Gửi yêu cầu hỗ trợ"), trạng thái và trả lời thêm ở "Yêu cầu của tôi";
  - ẩn câu "Thiết kế hành trình học cho lớp như thế nào?" vì mục Hành trình học đã ẩn khỏi menu giáo viên (07/11/2026); ẩn chứ không xóa để mở lại được nếu nhóm đưa mục này về.
- **Kiểm thử:**
  - Máy chủ: `test/migrations.spec.ts` 54/54 (ca mới cho 117: trước 117 câu mẫu còn nói "tối thiểu 8 ký tự", "nhờ giáo viên", mã QR, "Gửi yêu cầu hỗ trợ"; sau 117 năm câu đúng nội dung mới, câu Hành trình học ẩn, câu quản trị đã sửa giữ nguyên, số dòng không đổi, chạy lại không đổi gì; ca 031–034 nay chờ ≥ 28 câu Hướng dẫn đang hiện vì 114, 116, 117 ẩn câu cũ), `test/platform.spec.ts` 16/16, `test/live.spec.ts` 8/8.
  - Giao diện: `npm test` 285/285 (ca tạo phòng thi đấu kiểm tra không còn ngân hàng câu hỏi, có nút Mở Thư viện học liệu), `typecheck`, `check:browsers`.
  - Trên trình duyệt: `wt9_tmp/v65/s243_phong_thi_tro_giup.cjs` 35/35 – trang danh sách và trang tạo phòng không còn chữ "ngân hàng câu hỏi"; ô bộ đề liệt kê đúng 9 bộ đề có câu hỏi của máy chủ; chưa chọn bộ đề thì báo lỗi; tạo phòng thật hiện mã PIN 6 số; giả danh sách bộ đề rỗng (CDP `Fetch`) thì hiện lời báo và nút Mở Thư viện học liệu, bấm vào mở đúng mục; "Tổ chức thi" ở Thư viện chọn sẵn đúng bộ đề; Trợ giúp không còn câu Hành trình học, năm câu mới mở ra đúng nội dung; 1920×940, 1366×657, 1024×768, 390×844 không tràn, không cắt chữ; CLS 0,013.

## Video "Rồng Con kể chuyện" có nút Toàn màn hình (01/01/2027)

Người dùng: "Trang học sinh ở chỗ video nghe kể chuyện á có thể bật full screen á hiện tại là chưa có".

- Bước 1 · Nghe kể chuyện: thanh điều khiển của video có nút **Toàn màn hình** (cuối hàng nút bên phải, chỉ trên web), phím **F** bật / tắt. Màn bìa chưa có nút; đang phát, tạm dừng, trả lời câu hỏi và làm phần cuối đều có.
- Khung tranh cùng thanh điều khiển vào toàn màn hình của trình duyệt (phần tử `story-video`, có tiền tố `webkit` cho Safari máy tính). Tranh giữ tỉ lệ 16:9, lớn nhất vừa màn hình, thanh điều khiển ở dưới; màn thấp (điện thoại xoay ngang) thì thanh điều khiển rộng tới 640px để nằm một hàng, tranh ở giữa. Chiều cao thanh điều khiển chỉ đo lúc đang phát nên câu hỏi hiện ra không làm khung đổi cỡ. Chrome Android thử xoay ngang màn hình khi vào toàn màn hình.
- Trình duyệt không cho một phần tử vào toàn màn hình (Safari trên iPhone chỉ cho thẻ video) hoặc từ chối: khung phủ kín trang (`position: fixed`), trang phía sau không cuộn, Esc hoặc nút để thoát. Vì mỗi View của react-native-web có `z-index: 0` và thẻ có hiệu ứng `transform`, lúc phủ tạm bỏ `transform` / `filter` / `z-index` … của các lớp bao ngoài rồi trả lại khi thoát.
- Tự thoát toàn màn hình khi bấm "Đọc từng trang", khi vừa xem xong (có sao) và khi rời bước.
- Không đổi máy chủ hay cơ sở dữ liệu (không có migration).
- Kiểm tra: `npm test` 286/286 (ca mới cho nút Toàn màn hình), kiểm tra kiểu, kiểm tra trình duyệt cũ. Trên Chrome (wt9_tmp/v65/s244_video_toan_man_hinh.cjs) ở 1366×657, 1920×940, 390×844, 844×390, 740×360 đều đạt (34 mục, thêm 6 mục câu hỏi trong video ở 1920×940 và 390×844): tranh và thanh điều khiển nằm trọn màn hình, nút bấm trúng (chân trang không đè), phím F, Esc, khung phủ khi trình duyệt từ chối hoặc không hỗ trợ, tự thoát khi đọc từng trang, không lỗi trình duyệt. Chrome chạy ngầm không cho toàn màn hình thật nên phần toàn màn hình của trình duyệt được giả lập đúng cách trình duyệt làm (lớp trên cùng, sự kiện `fullscreenchange`).

## Bốn bước cho cả 13 chặng; kiểm thử mã thành viên theo năm hiện tại (01/01/2027)

Người dùng gửi ảnh "Bốn bước của chặng" của chặng Bình Lệ Nguyên: "Toàn bộ bốn bước theo ảnh này áp dụng hết cho toàn bộ 13 chặng nha chứ không phải riêng lẻ 1 cái không nè".

- Rà 13 chặng đang học: bước 1 (video có câu hỏi, Xếp diễn biến), bước 2 (thẻ kiến thức, quiz tổng 15 phút, tối đa 3 lượt) và bước 4 (trang kết quả) chặng nào cũng có. Chỉ bước 3 thiếu: 5 chặng không có `content.battle` (Vườn không nhà trống, Hội nghị Bình Than, Hội nghị Diên Hồng, Thế giặc năm nay dễ phá, Giặc cạn lương ở Vạn Kiếp) nên thẻ bước 3 ghi "· không bắt buộc", qua quiz tổng là xong chặng và thắng trận trên tranh không ghi sao.
- Migration 118 `118_bon_buoc_ca_13_chang.sql`: thêm `content.battle` kiểu mới `topdown` `{mode, title, chapters}` cho 5 chặng, dùng chương của game 2D (frontend/lib/topdown-chapters.ts) đã gắn với chặng: Vườn không nhà trống → chương 2 "Phù Lỗ – Thăng Long"; Bình Than và Diên Hồng → chương 4 "Bình Than – Diên Hồng"; Thế giặc năm nay dễ phá → chương 9 "Vân Đồn"; Giặc cạn lương ở Vạn Kiếp → chương 10, 11 ("Vạn Kiếp – Nội Bàng"). Chỉ đặt khi chặng chưa có trận (không ghi đè nội dung sửa sau), không xóa dòng, không đổi tiến độ: em đã hoàn thành các chặng này vẫn giữ hoàn thành và phần thưởng, bước 3 hiện "đang mở" để đánh lấy sao (+50 KN lần thắng đầu); em chưa hoàn thành phải thắng trận như 8 chặng còn lại. Sao của chặng vẫn tính theo quiz tổng nên bậc danh hiệu và huy chương "Đủ sao" không đổi.
- Máy chủ: `normalizeStage` nhận kiểu `topdown` (1 – 2 chương từ 1 đến 12, không trùng; tên trận tối đa 80 ký tự); trận theo lượt kiểu cũ (`POST /api/saga/stages/:id/battle`) trả 409 cho chặng `topdown`; `topdown/complete` chỉ ghi bước 3 của chặng `topdown` khi chương vừa thắng nằm trong `chapters` (8 chặng có trận kiểu cũ giữ như trước).
- Giao diện: kiểu `BattleMode` thêm `topdown`, không phải sửa màn hình vì bước 3 luôn mở game 2D trên tranh: chặng có trận thì thẻ bước 3 ghi tên trận (và số sao khi đã thắng), qua quiz tổng thì nút ghi "Sang bước 3: Vào trận đánh", biểu tượng trên bản đồ là thanh kiếm.
- Khác biệt nội dung còn lại (vẫn đủ bốn bước): Đông Bộ Đầu có 3 câu hỏi trong video (các chặng khác 4); Hàm Tử và Thế giặc năm nay dễ phá xếp 5 sự kiện (các chặng khác 6); Bình Than và Diên Hồng cùng đánh chương 4, Thế giặc năm nay dễ phá và Vân Đồn cùng đánh chương 9 của game 2D.
- Kiểm thử năm 2027: mã giáo viên / học sinh mới lấy hai số cuối của năm hiện tại theo giờ Việt Nam, từ 01/01/2027 là 27, nên 18 ca kiểm thử ghi cứng "26" hỏng trên CI của 66daa75 (Chặng 1a; website không lỗi). Các ca đó nay dùng `vnYY()` của test/harness.ts; ca gọi hàm SQL với năm 26 và dữ liệu mẫu có sẵn năm giữ nguyên.
- Kiểm tra: kiểm thử máy chủ của 5 bộ mã thành viên 34/34 (CI của 6bf2fc5 đạt cả 3 chặng, Jest 703/703); saga, saga_engine, migrations (ca mới cho 118), analytics 120/120; `npm test` 287/287 (ca mới cho bốn bước), kiểm tra kiểu hai phía; trình duyệt 26/26 ở 1366×657, 1920×940 và điện thoại 390×844: thẻ bước 3 của cả 13 chặng ghi tên trận, không còn "không bắt buộc"; chặng Vườn không nhà trống qua quiz tổng thì bước 3 mở, bước 4 khóa, nút của bài quiz là "Sang bước 3: Vào trận đánh", bấm bước 3 mở trận trên tranh; thắng chương khác không tính, thắng chương 2 thì bước 3 ghi 2 sao, bước 4 mở, trang kết quả có trận Phù Lỗ – Thăng Long; em đã xong chặng trước 118 vẫn hoàn thành, bước 3 mở để đánh; không có lỗi trình duyệt.
- CI nhanh hơn (người dùng gửi slide "6.3. Kiểm thử tự động (CI/CD 3 chặng)": "tiếp tục sửa cho đạt với ci phải tối ưu theo này của ảnh"): CI của 36ecf7e đạt cả 3 chặng trên hai nhánh (Jest 704/704 – thêm một ca cho migration 118, bao phủ dòng 96,24%; Playwright 20/20; k6 0% lỗi, 240/240 đáp án) nhưng mất 17 phút 28 giây – 17 phút 50 giây, lâu hơn mốc 16 phút 32 giây trên slide; gần hết thời gian là bước Jest chạy lần lượt 64 tệp (11 – 12 phút). `test:coverage` (chỉ CI dùng) nay chạy `jest --maxWorkers=2`, `npm test` trên máy vẫn chạy lần lượt. Thử trên máy trước khi đổi: 704/704, 64/64 tệp, không ca nào bị bỏ qua, bao phủ dòng 96,28%, 1098 giây (chạy lần lượt khoảng 33 – 40 phút). Số đo k6 (p95, số yêu cầu mỗi giây) đổi theo máy chạy của GitHub: cùng commit 36ecf7e, lượt trên main p95 11,7 ms – 339,8 req/s, lượt trên fuctionlist 67,7 ms – 302,0 req/s; mã phòng Live và kịch bản k6 không đổi từ lượt 65bb572 của slide.

## Số lượt của bài quiz tổng chỉ tăng khi em làm lại (01/01/2027)

Người dùng: "khi làm lại thì để số 2 … hiện tui thấy làm lại lần 2 của tài khoản mới chưa làm … mới là khi tổng kết chỉ 1 còn nào làm lại thì lần 2 thì để vậy".

- Trước đây, học sinh làm xong lượt đầu thì trang tổng quan của bài quiz tổng đã có nút "Làm lại bài (lượt 2/3)", tức là số 2 hiện khi em chưa làm lại.
- Giờ trang tổng quan sau lượt đầu chỉ có số 1: dòng "Lượt 1: đúng …", dòng mới "Số lần em đã làm: 1/3" (hiện khi đã có lượt; có ghi chú "tính từ lần học lại gần nhất" khi có lượt cũ trước lần học lại), bảng chỉ có lượt 1; nút là "Làm lại bài" (chưa có lượt nào thì "Bắt đầu làm bài", lượt đang dở thì "Tiếp tục lượt làm").
- Số 2 chỉ hiện khi em bấm làm lại: tiêu đề trang làm bài "Làm bài · Lượt 2" và trang tóm tắt trước khi nộp "Tóm tắt bài làm · Lượt 2" (số lượt = số lượt đã nộp + 1); nộp xong là "Lượt 2: …", "Số lần em đã làm: 2/3". Máy chủ không đổi (vẫn tối đa 3 lượt, lấy điểm cao nhất), không có migration.
- Tiêu đề trang làm bài giữ trọn một dòng; màn hẹp thì hai nhãn tim / số câu đã trả lời xuống dòng dưới.
- Kiểm tra: `npm test` 287/287 (ca của student-nav đổi theo nhãn mới), kiểm tra kiểu đạt; trình duyệt với học sinh chưa làm lượt nào: 41/41 mục ở 1366×657, 1920×940, 390×844 và 360×740 (trước lượt đầu, sau lượt đầu không chỗ nào ghi "lượt 2", làm lại thì "Lượt 2", hết tim thì khung lấy lại tim thay nút, mở lại trang vẫn 2 lượt, không có "lượt 3").

## Thang trợ giúp học tập; bỏ Khiên Cơ Hội Thứ Hai (01/01/2027)

Người dùng gửi ảnh mục Hỗ trợ của Cửa hàng (Khiên Cơ Hội Thứ Hai, Đồng Hồ Cát Ngưng Đọng, Cổ Vũ Hào Khí, Cuộn Sử Gợi Mở), chỉ vào mô tả của Khiên: "không phải thui xóa đi" và "hỗ trợ học tập hiện tại đang có 4 cái thì ít tham khảo nhiều nguồn để nâng cấp hỗ trợ học tập này đi".

- Khiên không dùng được ở đâu: bài quiz tổng chấm khi nộp (12/12/2026) nên thanh Trợ giúp không bao giờ hiện Khiên, nhưng Cửa hàng vẫn bán và câu cá ở bước 1 vẫn cho. Đã bỏ Khiên ở máy chủ (`STUDY_BOOSTERS`, `FISH_POOL`, nhánh chấm `shield_saved`), giao diện và hình `luot-thu-lai.png`.
- Thang trợ giúp 4 bậc ở mỗi câu của bài quiz tổng, từ nhẹ tới mạnh, giá tăng theo bậc (dựa trên "assistance dilemma" của Koedinger & Aleven 2007 và nghiên cứu nút gợi ý LAK 2026: gợi ý theo bậc, khuyến khích tự nghĩ trước; power-up của Wayground/Quizizz, Duolingo, Kahoot; Moodle; Khan Academy; hiệu ứng kiểm tra của Roediger & Karpicke 2006 – chỉ gợi ý, không cho đáp án; tên ứng dụng khác không hiện cho học sinh):
  - Bậc 1 Cuộn Sử Gợi Mở (15 vàng, trước 30): mục tiêu bài học, nguồn và bối cảnh, không lộ đáp án.
  - Bậc 2 Nghe Lại Rồng Con (20 vàng, mới): mở lại trang câu chuyện của chặng có nhiều từ trùng với đề và các phương án nhất (bằng điểm thì ưu tiên trang có câu hỏi video cùng mục tiêu), có nút nghe giọng Rồng Con khi trang có bản đọc (`STORY_VOICE`, khóa trùng chữ của trang).
  - Bậc 3 Ngọc Bội Loại Trừ (25 vàng, mới): gạch 1 phương án sai ở câu Trắc nghiệm, Chiến thuật, Chọn địa điểm. Gợi ý 50/50 (30 vàng, vật phẩm trong `hk_shop_items`) đổi cách: một lần dùng chỉ để lại 2 phương án (1 đúng, 1 sai); trước đây câu 4 phương án chỉ gạch 1 – trùng với Ngọc Bội. Câu còn 2 phương án thì cả hai không dùng được (409), không bao giờ chỉ còn mỗi đáp án đúng.
  - Bậc 4 Mốc Neo Sử Liệu (35 vàng, mới): câu Xếp trình tự có một sự kiện được neo ở đúng vị trí (chọn theo câu, không theo thứ tự em đang xếp), các sự kiện khác đi vòng qua nó; câu Ghép cặp có một cặp đúng nối sẵn, vế phải đó không chọn được cho dòng khác. Máy chủ giữ mốc trong câu trả lời nháp (`anchorDraft`), gửi thứ tự / cặp khác cũng không kéo lệch được.
  - Không thuộc bậc: Đồng Hồ Cát Ngưng Đọng +1 phút (35 vàng), Cổ Vũ Hào Khí x2 KN 15 phút (60 vàng).
  - Trợ giúp đã mở (gợi mở, đoạn kể, phương án đã loại, mốc) lưu trong phiên (`SlotState.cue / replay / anchor / eliminated`), tải lại trang vẫn còn. Món trong túi câu cá của chặng dùng trước, không trừ Kho đồ. Trợ giúp không làm giảm điểm của câu.
- Giao diện: dòng nhắc thang trợ giúp ở đầu trang làm bài; mỗi nút trợ giúp có số bậc; câu trắc nghiệm có Gợi mở, Nghe lại, Loại 1 phương án, 50/50, +1 phút; câu xếp / ghép có Đặt 1 mốc thay cho loại trừ. Cửa hàng → Hỗ trợ có khung "Thang trợ giúp khi làm bài quiz tổng" và nhãn "Bậc n" trên thẻ; câu cá ở bước 1 chọn 3 món khác nhau trong 6 loại. Ba hình mới ghép từ tranh sẵn có của gói học sinh (ngọc bội + dấu −1, Rồng Con học giả + loa, thẻ tre + đinh ghim).
- Sửa lỗi có từ trước: Gợi ý 50/50 mua ở Cửa hàng luôn báo "Em đã hết Gợi ý 50/50" khi dùng trong bài (chỉ 50/50 câu được ở bước 1 mới dùng được). Câu `SELECT … JOIN hk_shop_items … FOR UPDATE` khóa cả dòng vật phẩm chung của hệ thống (school_id NULL), quyền theo trường (RLS, vai trò `dong_a_workspace_scope`) lọc mất dòng đó nên không thấy vật phẩm nào; đổi thành `FOR UPDATE OF i` (chỉ khóa dòng Kho đồ) ở `saga.service.ts` và `play.service.ts`.
- Migration 119 `119_thang_tro_giup_bo_khien.sql` (không có bảng mới; vật phẩm hỗ trợ học tập là hằng số trong mã): hoàn 40 vàng mỗi Khiên còn trong Kho đồ (tối đa 5) qua `hk_gold_ledger` (lý do `shop`, khóa `refund:luot-thu-lai`, chạy lại không hoàn lần hai) rồi bỏ khóa Khiên; Khiên câu được ở bước 1 đổi thành Ngọc Bội Loại Trừ cùng số lượng (lượt câu cá vẫn đủ 3 nên bước 1 vẫn xong); mô tả mới của Gợi ý 50/50; câu Hướng dẫn của học sinh "Trợ giúp khi làm quiz tổng dùng thế nào?". Không xóa dòng.
- Kiểm tra: kiểm thử máy chủ saga 28/28 (ca thang trợ giúp viết lại: 6 vật phẩm theo bậc, không bán Khiên, Gợi mở, Nghe lại đúng trang câu chuyện, Ngọc Bội 2 lần rồi 409, 50/50 một lần còn 2, Mốc Neo đúng vị trí và giữ khi gửi thứ tự / cặp khác, tải lại bài vẫn còn trợ giúp), migrations (ca mới cho 119: hoàn vàng đúng một lần, túi câu cá đổi Khiên, không xóa dòng) và game đạt; `npm test` 287/287, kiểm tra kiểu, kiểm tra trình duyệt cũ. Trên Chrome (wt9_tmp/v65/s247_tro_giup.cjs) ở 1366×657, 1920×940, 390×844, 360×740 đều đạt (37 mục mỗi cỡ): dòng nhắc, trợ giúp đúng loại câu, nút nghe Rồng Con đọc, 50/50 mua ở Cửa hàng dùng được, mốc neo đứng yên, Cửa hàng có thang 4 bậc, không còn Khiên, không tràn ngang.

## Tin nhắn của học sinh giống giáo viên (01/01/2027)

Người dùng: "là tin nhắn bên trang học sinh làm giống giáo viên đi" (việc 3 của cùng lần yêu cầu bỏ Khiên).

- Trước đây học sinh chỉ đọc được tin nhắn thầy cô gửi. Nay mục Tin nhắn của học sinh là hộp thư như của giáo viên: nút thư mục "Hộp thư đến" (kèm số chưa đọc) / "Đã gửi", ô tìm theo tiêu đề / thầy cô, nút "Soạn tin nhắn", khung đọc có nút "Trả lời", thư đã gửi có chip "Đã đọc" từng thầy cô. Màn từ 960 px: danh sách bên trái, khung đọc bên phải; em tự bấm mở (không mở sẵn thư đầu để tin nhắn mới không bị đánh dấu đã đọc khi em chưa xem). Màn hẹp: đọc ngay trong trang, nút "Hộp thư" để quay lại. Tin nhắn kèm mã lớp vẫn có nút "Vào lớp".
- Người nhận của học sinh: chỉ thầy cô đang hoạt động trong trường – nhóm "Thầy cô của em" (đang dạy lớp của em, theo `app_current_class_teachers`) xếp trước và "Tất cả thầy cô"; mỗi thầy cô ghi "Dạy lớp …". Không gửi bạn học (nhà trường không phải kiểm duyệt tin nhắn giữa các em), không gửi quản trị trường (quản trị trường không có hộp thư; việc tài khoản gửi ở mục Trợ giúp), không kèm mã lớp. Tối đa 10 thầy cô mỗi tin nhắn, 20 tin nhắn mỗi ngày (đếm theo giờ Việt Nam). Máy chủ kiểm tra lại từng điều.
- Máy chủ (`message.service.ts`): `school()` nhận giáo viên và học sinh; `recipients` của học sinh là `teachersFor` (cột `classes`, `mine`; `role=mine`); `send` kiểm tra vai trò người nhận, giới hạn và mã lớp theo vai trò (số tin trong ngày đếm song song với tra người nhận); `inbox` trả thêm `sender_id`, `sender_code`, `sender_classes` (lớp của học sinh gửi) để bấm "Trả lời" và để giáo viên biết em lớp nào. Bốn đường `GET/POST /api/content/messages`, `GET messages/recipients`, `GET messages/:id` mở cho học sinh (`@Roles('teacher', 'student')`); quản trị trường vẫn 403.
- Giao diện: `ShareInbox.tsx` tách phần chung – `useMailbox` (hai thư mục, tìm, phân trang, thư đang mở tự đánh dấu đã đọc, thư nháp, mở thư vừa gửi), `MailRow` (chưa đọc chữ đậm nền nhạt, thư kèm mã lớp có chìa khóa), `InboxView` (vai trò, mã và lớp người gửi, nút Trả lời), `MessageView`, `ComposeSheet` (`initial` cho thư trả lời "Trả lời: …" không lặp tiền tố; `student`: chọn thầy cô, tối đa 10, không có ô mã lớp, không tải danh sách lớp của giáo viên). Hộp thư giáo viên giữ nguyên bố cục, thêm nút "Trả lời". `StudentInbox` (`StudentClasses.tsx`) dựng trên phần chung, khung trang học sinh (`SagaPage`, `SagaHeader`, `BlockCard`, nút tròn và ô tìm như danh sách lớp).
- Migration 120 `120_tin_nhan_hoc_sinh.sql`: không đổi cấu trúc (bảng tin nhắn theo trường, RLS của 070 giữ nguyên); thêm hai câu Hướng dẫn nói đúng chữ trên trang – học sinh "Nhắn tin cho thầy cô thế nào?", giáo viên "Đọc và trả lời tin nhắn của học sinh ở đâu?". Không xóa, không sửa dòng nào.
- Kiểm tra: máy chủ – `sprint4.spec` 14/14 (ca mới: người nhận của học sinh, nhóm "Thầy cô của em", tìm theo tên, chặn gửi bạn học / quản trị trường / kèm mã lớp, tối đa 10 thầy cô, 20 tin mỗi ngày, thầy cô đọc – trả lời, học sinh trả lời lại), `migrations.spec` 57/57 (ca 120), `platform.spec` đạt; giao diện – `npm test` 288/288, `tsc` sạch, `check:browsers` đạt; trình duyệt (`wt9_tmp/v65/s248_tin_nhan_hs.cjs`: học sinh soạn tin gửi thầy, chưa chọn thầy cô thì báo, thầy thấy thư chưa đọc kèm lớp của em rồi bấm Trả lời, em thấy thư trả lời chưa đọc, trả lời lại không lặp "Trả lời:", "Đã gửi" ghi 1/1 đã đọc, tìm không thấy thì báo) 1366×657 58/58, 1920×940 58/58, 390×844 59/59, 360×740 59/59, không tràn ngang, không lỗi trình duyệt.

## Video "Rồng Con kể chuyện" thành tranh sống (01/01/2027)

Người dùng: "Video kể chuyện nhiều chỗ nó giống slide pptx trình chiếu quá giờ tôi muốn nó thật hơn đi và có thể chuyển động luôn cho nó thật" (việc 4 của cùng lần yêu cầu bỏ Khiên).

- Chỗ giống trang chiếu trước đây: thẻ tiêu đề "TRANG n/N" phủ kín khung giữa các trang, nền trời mây vẽ phẳng, chân dung đứng trên bãi cỏ phẳng, tranh minh họa dùng chung chỉ lia chậm, nhãn số trang ở góc.
- Trên web, cảnh mở đầu, tranh cảnh, nền sau nhân vật đứng và cảnh kết dùng **chính bức tranh trận của chặng** (tranh ở bước Vào trận đánh, 11 tranh cho 13 chặng) vẽ trên canvas như một thước phim (`components/portal/SagaStoryScene.web.tsx`, phần tính toán `lib/story-scene.ts`):
  - máy quay đổi góc theo từng câu phụ đề (mỗi góc ít nhất 4,5 giây, lướt êm 1,2 giây), trang nói về thủy quân nhìn vào thuyền, về hành quân nhìn vào toán quân, bãi cọc Bạch Đằng nhìn vào bãi cọc; cứ ba góc có một góc rộng; khung nhìn luôn nằm trong tranh;
  - người, ngựa, voi, thuyền vẽ sẵn trong tranh (đã tách lớp ở `lib/battle-cast.ts`) thở, nhún, dập dềnh; trang nói về hành quân thì toán quân tiến lên một đoạn ngắn; người đứng trên thuyền đi theo thuyền;
  - mặt nước lấp lánh, sương trôi chậm hơn tranh, chim bay qua cảnh ngày, trang nói về trận đánh có khói và tàn lửa, viền tối và hạt phim; sang trang thì cảnh cũ hòa tan vào cảnh mới;
  - trang chân dung: nền là tranh trận mờ, quầng sáng sau người, nhân vật đứng thở nhẹ; trang bản đồ giữ bản đồ, thêm mép giấy tối.
- Tên trang là dòng chữ nhỏ ở góc trên (`story-lower-third`), trượt vào lúc Rồng Con đọc tên trang rồi mờ đi khi bắt đầu kể; trang chân dung đặt bên phải nhân vật; đã xem xong thì không đè nhãn "Đã xem xong"; điện thoại một dòng. Tên đầy đủ vẫn ở dưới khung video.
- Thời gian theo đồng hồ của video (tính từ đầu video, ghi cùng lúc với đồng hồ của chương nên sang chương không giật): tua, tạm dừng, tốc độ x1 – x2, nghe lại câu có đáp án đều đúng; tạm dừng thì không vẽ lại. Máy không có card đồ họa vẽ nhẹ hơn (ít đốm nước, không hạt phim, khoảng 30 khung mỗi giây). Bật giảm chuyển động: máy quay đứng yên ở mỗi câu, không trôi, không hạt, nhân vật đứng yên.
- Ứng dụng điện thoại (không phải web) giữ tranh lia chậm trên nền trời mây (tên trang cũng là dòng chữ nhỏ ở góc); `SagaStoryScene.tsx` chỉ hiện tranh đứng yên. Câu hỏi trong video, phần cuối, toàn màn hình, nghe lại câu có đáp án không đổi.
- Không đổi máy chủ hay cơ sở dữ liệu (không có migration).
- Kiểm tra: `npm test` 295/295 (tệp mới `tests/story-scene.test.cjs` 7 ca: tranh đúng chặng cho 13 chặng, góc máy đúng mốc câu và lướt liền, chủ đề nhìn đúng chỗ, khung nhìn trong tranh ở mọi tỉ lệ, cử động trong giới hạn và đứng yên khi giảm chuyển động, đốm nắng nằm trên nước, mã nguồn không còn thẻ "TRANG n/N"), kiểm tra kiểu, kiểm tra trình duyệt cũ. Trên Chrome (`wt9_tmp/v65/s249_video_tranh_song.cjs`) 1366×657, 1920×940, 390×844, 360×740 đều 33/33, giảm chuyển động 33/33: màn bìa là tranh trận vẽ được, cảnh chuyển động khi phát, tạm dừng thì đứng yên, tên trang nhỏ ở góc rồi mờ đi, không còn thẻ phủ kín khung, trang chân dung có nền mờ và tên không che người, trang bản đồ giữ bản đồ, toàn màn hình canvas lớn theo khung, không tràn ngang, không lỗi trình duyệt. `s249b_bia_13_chang.cjs`: màn bìa của cả 13 chặng là tranh trận của chặng (cảnh đêm Đông Bộ Đầu, Vạn Kiếp vẫn đọc rõ). Bài thử toàn màn hình và câu hỏi trong video cũ (`s244`) vẫn đạt 34/34 và 40/40.

## Chọn là mặc, bảng đồ trong trận, xác thực hai lớp cho giáo viên và học sinh (02/01/2027)

- Cửa hàng → Hỗ trợ bỏ ghi chú "Thang trợ giúp khi làm bài quiz tổng"; "Em đang có" / "đang có" thống nhất là "Đang có" (Cửa hàng, hỏi mua, câu cá, lời báo thiếu vàng của máy chủ).
- Bảng Chuẩn bị vào trận (13 chặng) bỏ thẻ mô tả trang phục (ba chi tiết đánh số, lời tả); chọn là mặc / cầm ngay, món chưa có mua tại bảng rồi dùng luôn.
- Nút trên thanh trận "Vũ khí và trang phục" mở bảng giống bảng chuẩn bị, món đang dùng có dấu tích, đổi ngay trong trận; vào lại trận vẫn thấy món đã chọn.
- Giáo viên, học sinh có tab "Đăng nhập và bảo mật" với xác thực hai lớp như quản trị (ứng dụng xác thực hoặc mã qua email, mã dự phòng); quản trị trường tắt giúp giáo viên, học sinh của trường mình. Chi tiết: `docs/CAU_HINH_VAN_HANH.md`, `docs/HANH_TRINH_DONG_A.md` mục 28.
- Không đổi cơ sở dữ liệu, không có migration (vẫn 001–117).

## Câu hỏi thường gặp và Điều khoản sử dụng theo trang hiện nay (02/01/2027)

Người dùng: "Hãy xem kỹ trang quản trị trường, học sinh và giáo viên để viết đúng với các điều khoản sử dụng và câu hỏi thường gặp" (trang chủ, `/cau-hoi-thuong-gap`, `/dieu-khoan-su-dung`).

- Rà từng câu của `frontend/constants/faq.ts` và `frontend/constants/terms.ts` với mã của ba cổng; chỉ ghi điều có trên trang.
- Bỏ điều sai hoặc đã cũ: giáo viên "nhờ AI soạn câu hỏi" (Thư viện học liệu không có nút này), "bài thi", "trò chuyện với danh tướng", bước "đọc thẻ rồi điền chỗ trống" trước quiz tổng, mật khẩu tạm "tự xóa ở lần đăng nhập đầu", chỉ quản trị trường xem được mật khẩu tạm, file nhập "không có macro", nút "Vào học".
- Thêm điều có thật mà hai trang chưa nói: xác thực hai lớp (đường vào theo vai trò, mã dự phòng, quản trị trường tắt giúp), Hủy đổi mật khẩu tạm thì lần sau không hỏi lại, đăng nhập bằng mã học sinh và Google, vật phẩm hỗ trợ quiz tổng và câu cá vào Kho đồ, lượt quiz và tim, nhắc học mỗi ngày (nút Cài đặt cạnh chuông, 19 giờ cho em đang có chuỗi), Trợ lý học tập (hỏi đáp có nguồn, "Ngoài phạm vi", báo sai, kiểm tra đầu vào / kiểm tra lại chỉ lưu trên trình duyệt), Tin nhắn của giáo viên và học sinh, Thư viện học liệu (tạo đề, tải lên, trộn 101 – 104, Tổ chức thi), Thống kê lớp, thông báo có Hẹn giờ gửi, Thống kê trường và Nhật ký, Mật khẩu tài khoản (Cấp lại), phiên giữ riêng từng tab.
- Điều khoản: ngày cập nhật 02/01/2027; thêm yêu cầu hỗ trợ kèm ảnh, cài đặt nhắc học và xác thực hai lớp vào thông tin thu thập; trình duyệt giữ gì, không quảng cáo, không công cụ thống kê truy cập của bên thứ ba; bạn cùng lớp thấy gì; giáo viên mời người chơi ra khỏi phòng thi đấu; thư nhận xét do hệ thống soạn sẵn, giáo viên sửa trước khi gửi.
- Không đổi máy chủ hay cơ sở dữ liệu (không có migration, vẫn 001–117).
- Kiểm tra: `npm test` 309/309 (ca mới trong `tests/home-hall.test.cjs`: chữ cũ không còn, chữ mới có ở đúng trang); Chrome ở 320, 390, 1366 và 1920 px mở hết 36 câu hỏi, từng mục trong 9 mục Điều khoản và khối câu hỏi ở trang chủ: không cuộn ngang, không chữ bị cắt.

## Trợ giúp của ba trang theo trang hiện nay (02/01/2027)

Người dùng: "sửa luôn trợ giúp từng trang cho đúng luôn đi" (sau khi Câu hỏi thường gặp và Điều khoản sử dụng được viết lại; nối tiếp yêu cầu 28/12/2026 "trợ giúp này viết gì mà bên hệ thống có nha và thấy được").

- Rà từng câu Hướng dẫn (`hk_faq`) mà học sinh, giáo viên, quản trị trường thấy ở mục "Trợ giúp" với nút, thẻ, mục đang có trong mã của ba cổng; chỉ ghi điều có trên trang. Mọi chữ trong ngoặc kép của các câu đang hiện (276 chữ) đều có trong mã giao diện, trừ hai chữ là tên câu Hướng dẫn khác được nhắc tới.
- Quản trị trường: bốn câu đổi tên vì tên cũ nói tới thứ không có – "Sửa thông tin trường và thêm năm học ở đâu?" (không còn mục khối lớp riêng), "Thêm giáo viên, học sinh từng người hoặc từ Excel?" (nút là "Nhập từ Excel", không có giới hạn số học sinh), "Tạo lớp, phân công giáo viên và xếp học sinh vào lớp?" (Lưu trữ / Khôi phục, Phân công giáo viên, đơn đổi giáo viên), "Xem thống kê của trường và xuất báo cáo?" (mục "Báo cáo" không còn; "Thống kê trường" bốn phần, chỉ xuất PDF; nhóm "Thống kê"); câu Nhật ký nói hai loại "Thao tác" / "Đăng nhập"; câu gửi hỗ trợ dùng thẻ "Gửi phản hồi", ảnh tối đa 1,5 MB, ô "Trả lời thêm" và nút "Gửi trả lời"; câu "Tạo khảo sát trải nghiệm cho học sinh, giáo viên?" ẩn (mục Khảo sát đã bỏ khỏi trang quản trị trường).
- Học sinh: mười câu viết lại theo nút đang có – bốn bước mang đúng tên trên trang ("Nghe kể chuyện", "Học thẻ kiến thức", "Vào trận đánh", "Xem kết quả"), đồ câu cá vào Kho đồ, bài quiz tổng ("Điều hướng bài làm", "Kết thúc bài làm…", "Xem lại"), điểm và vàng (Bảng xếp hạng tuần, mua ngay ở bảng "Chuẩn bị vào trận"), hai chuỗi ngày (có "Đóng băng chuỗi", không còn "học thẻ"), vào lớp bằng "Mã tham gia lớp", Thi cùng lớp ("Vào lại", "Trận đã thi"), Trợ lý học tập (không còn giới hạn lượt hỏi mỗi ngày, nút "Câu trả lời chưa chính xác?", "Lịch sử"), Thách đấu ("Nhận lời", "Đấu tiếp", 3 ván có thưởng mỗi ngày), nhắc học, gửi phản hồi.
- Giáo viên: câu soạn đề theo trang "Tạo đề" của Thư viện học liệu, câu thi đấu trực tiếp theo các nút của phòng thi; câu "Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?" sang nhóm "Thống kê" (mục trên menu là "Thống kê lớp").
- Câu chung: câu mật khẩu tạm nói đúng tên cửa sổ "Đổi mật khẩu"; câu thang trợ giúp quiz tổng nói thêm "Cổ Vũ Hào Khí" và mỗi món một dòng cho dễ đọc trên điện thoại.
- Thêm sáu câu cho chức năng đang có mà Hướng dẫn chưa nói: đổi mật khẩu và bật xác thực hai lớp (câu chung), xem mật khẩu tạm và cấp lại, khóa tài khoản hoặc tắt xác thực hai lớp giúp người dùng (quản trị trường), chọn và mua vũ khí, trang phục trước trận, lộ trình ôn tập ở Trợ lý học tập (học sinh), đơn đổi giáo viên phụ trách lớp (giáo viên).
- Migration: chỉ sửa `117_tro_giup_dung_voi_he_thong.sql` (phần 9 và sửa chữ tại chỗ ở phần 1, 5, 8), không thêm file. Câu đã đổi tên được nhận ra bằng tên cũ hoặc tên mới, nên Supabase (đã chạy bản 117 trước) cũng về đúng trạng thái cuối. Không xóa dòng; câu quản trị đã tự sửa giữ nguyên; chạy lại không đổi gì.
- Không đổi mã giao diện hay máy chủ.
- Kiểm tra: `backend/test/migrations.spec.ts` 61/61 (ca mới "117 phần 9": trước 117 còn câu cũ; sau 117 đúng tên, nhóm, vị trí và chữ trên trang, câu quản trị tự sửa giữ nguyên, câu còn chữ cũ như Supabase được sửa khi chạy lại, chạy lại lần nữa không đổi gì), `backend/test/platform.spec.ts` 16/16; Chrome 30/30: trang Trợ giúp của học sinh, giáo viên, quản trị trường mở đủ 19, 11, 13 câu, từng dòng và gạch đầu dòng hiện đủ, nhóm đúng tên, không còn câu / chữ cũ, không cuộn ngang ở 1366×657, 1920×940 và 390×844.

## Nhắc học theo chuỗi ngày học (03/01/2027)

Khi soát từng con số trong Trợ giúp của ba trang với mã (người dùng: "tiếp tục"), chỉ một câu không khớp: "Em chưa bật mà đang có chuỗi từ 2 ngày học liên tiếp thì lúc 19 giờ hệ thống cũng nhắc để em giữ chuỗi" (Trợ giúp của học sinh và trang Câu hỏi thường gặp). Máy chủ (`NoticeService.studyReminders`) còn đọc `hk_players.streak_current` – chuỗi ngày đăng nhập – từ trước khi tách hai chuỗi (migration 104, 07/12/2026), trong khi lời nhắc lại ghi "Chuỗi N ngày học liên tiếp".

- Sửa máy chủ cho đúng với cả ba chỗ chữ, không sửa chữ: nhắc mặc định lúc 19 giờ khi `study_last_day` là hôm qua và `study_streak` từ 2; con số trong lời nhắc là chuỗi ngày học còn đang giữ.
- "Hôm nay đã học" tính cả chuỗi ngày học (`study_last_day` là hôm nay – `GameService.markStudy`: xem câu chuyện, xếp diễn biến, trả lời câu hỏi quiz tổng hay Thách đấu, đánh trận, bài của lớp), các sự kiện học cũ trong `hk_events` vẫn tính.
- Hết hai lỗi: em nghỉ lâu không còn được nhắc "Chuỗi … đang chờ" mỗi tối (`streak_current` chỉ đặt lại khi em mở trang); em chỉ xem câu chuyện hay xếp diễn biến không còn bị nhắc là chưa học.
- Các con số khác của Trợ giúp đều khớp mã: mã quên mật khẩu 6 số trong 5 phút, sai 5 lần khóa 15 phút, quy tắc mật khẩu, 8 mã dự phòng, mã PIN 6 số, 5 tim (hồi 1 tim mỗi 4 giờ, đúng câu hỏi video +1), đóng băng chuỗi tối đa 2, phục hồi chuỗi 2 lần mỗi tuần và không quá 2 ngày, tin nhắn 10 thầy cô / 20 tin mỗi ngày, Thách đấu 5 câu (10 giây mỗi câu, 3 ván có thưởng, 5 điểm kinh nghiệm, thắng 10 vàng), quiz tổng 15 phút / qua từ 6 câu / 3 lượt, xếp diễn biến sai 3 lần, câu cá 3 lượt, Đồng Hồ Cát +1 phút, Cổ Vũ Hào Khí nhân đôi 15 phút, lộ trình ôn tập 7+ / 8+ / 9+ với 9 câu, khoảng ngày Thống kê, năm học hai năm liên tiếp. Không câu nào có ảnh hay video đính kèm.
- Không đổi cơ sở dữ liệu, không có migration.
- Kiểm tra: `backend/test/platform.spec.ts` 16/16 (ca nhắc học thêm: đã học hôm nay theo chuỗi ngày học thì không nhắc; chỉ có chuỗi ngày đăng nhập, chuỗi ngày học đã đứt 3 ngày, hôm nay đã học thì không nhắc mặc định; hôm qua có học thì nhắc "Chuỗi 4 ngày học liên tiếp"); chạy với mã cũ thì ca mới hỏng.

## Câu hỏi thường gặp và Điều khoản so với mã (03/01/2027)

Người dùng: "tiếp tục" (sau khi soát Trợ giúp và sửa nhắc học). So từng câu của trang Câu hỏi thường gặp (`constants/faq.ts`, cả khối câu hỏi ở trang chủ) và Điều khoản sử dụng (`constants/terms.ts`) với mã của ba trang; ba chỗ chưa đúng đã sửa chữ:

- Quyền xóa của quản trị trường: trang cũ ghi "chỉ xóa được tài khoản chưa có dữ liệu học", nhưng máy chủ (`DatabaseService.accountHasData`, dùng cho mọi vai trò trừ quản trị tổng) còn chặn tài khoản đã từng đăng nhập và giáo viên đang được phân công lớp (thao tác trong nhật ký chỉ có sau khi đăng nhập). Nay hai trang ghi "chưa phát sinh dữ liệu" như hộp xác nhận xóa; Câu hỏi thường gặp kể ba điều kiện và nói trang ghi rõ lý do không xóa được; Điều khoản thêm quản trị tổng xóa được mọi tài khoản.
- Bạn cùng lớp thấy gì: trang cũ ghi bạn cùng lớp thấy "tên, ảnh đại diện và điểm" của em trên bảng xếp hạng tuần, trong Thách đấu và phòng thi đấu. Bảng xếp hạng tuần (`BoardService.leaderboard`) chỉ có tên hiển thị (biệt danh, chưa đặt thì họ tên) và điểm; ảnh đại diện và cấp độ hiện ở danh sách bạn của Thách đấu (`SagaService.mates`); phòng thi đấu dùng tên trong phòng và biểu tượng chọn ở phòng chờ (`LIVE_AVATARS`). Thêm câu: học sinh cùng trường chưa vào lớp thấy bảng của trường, chỉ có biệt danh (chưa đặt thì "Học sinh ẩn danh") và điểm. Ngày cập nhật Điều khoản: 03/01/2027.
- Nơi ghi nguồn: trang cũ ghi "câu chuyện, thẻ kiến thức và thẻ nhân vật đều ghi nguồn ở cuối". Nguồn chỉ hiện ở thẻ nhân vật (nút "Mở nguồn"), phần giải thích sau mỗi câu Thách đấu và câu trả lời của Trợ lý học tập; video kể chuyện và thẻ kiến thức ở trang kết quả không ghi nguồn. Sửa câu "Nội dung lịch sử lấy từ đâu?" (cũng hiện ở trang chủ) và câu về chuyện truyền miệng.
- Các điều khác đều khớp mã: chữ trong ngoặc kép (24 ở Câu hỏi thường gặp, 6 ở Điều khoản) có trên trang; nhập Excel (2 MB, 1.000 dòng, 7 cột, từ chối sai tên file, trường, năm học, học kỳ hoặc thiếu cột, lưu dòng đúng và bỏ dòng lỗi); dữ liệu đã xóa giữ 1 năm, ẩn mật khẩu, dọn mỗi giờ; xóa tài khoản xóa theo tiến độ, câu trả lời, phiên, Thách đấu, lượt thi đấu; bảo mật (mật khẩu băm, mật khẩu tạm mã hóa và hết khi đổi, Hủy đổi mật khẩu tạm vẫn giữ mật khẩu tạm, đổi mật khẩu đăng xuất phiên khác, sai 5 lần khóa 15 phút, xác thực hai lớp và mã dự phòng dùng một lần); thư gửi qua Google; không quảng cáo, không công cụ thống kê của bên thứ ba; mục hồ sơ được tự sửa; phòng thi đấu (điểm theo tốc độ, xuất Excel và PDF, mời ra khỏi phòng); lượt quiz tổng, tim, vàng, Thách đấu; thông báo hẹn giờ; menu của ba trang. Trợ giúp trong trang (`hk_faq`) không có ba chỗ sai này.
- Không đổi máy chủ hay cơ sở dữ liệu, không có migration (vẫn 001–117).
- Kiểm tra: `npm test` 310/310 (ca mới trong `tests/home-hall.test.cjs` khóa cả chữ lẫn điều mã đang làm: lý do không xóa được trong `database.service.ts`, quản trị tổng bỏ qua, nút "Mở nguồn", bảng xếp hạng tuần không có ảnh, "Học sinh ẩn danh", `LIVE_AVATARS`; chạy với chữ cũ thì ca mới hỏng), `tsc` không lỗi; Chrome ở 320, 390, 1366 và 1920 px mở hết 36 câu hỏi, từng mục trong 9 mục Điều khoản và khối câu hỏi ở trang chủ: chữ mới có, chữ cũ hết, không cuộn ngang, không chữ bị cắt.
