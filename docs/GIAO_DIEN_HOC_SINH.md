# Giao diện học sinh – 20/11/2026

Theo yêu cầu làm lại giao diện học sinh cho lứa tuổi THCS và tăng tính trò chơi hóa, không gian học sinh có ngôn ngữ thiết kế riêng: xanh ngọc, vàng, nền sáng, nút có chiều sâu, thẻ bo góc, Rồng Con và phong cảnh thành lũy minh họa. Nhãn hành động bằng tiếng Việt; số liệu luôn lấy từ API của người đang đăng nhập.

Giữ các màu đỏ ngữ nghĩa hiện có cho câu trả lời sai, lỗi nhập liệu và lỗi API; không đổi phản hồi sai thành màu xanh của hành trình.

## Các màn chính

- **Sảnh chọn lớp:** chào học sinh, vào nhanh lớp đã tham gia; tìm theo lớp/giáo viên có hoặc không dấu; lọc tất cả/lớp đã tham gia; nhóm theo học kỳ; thẻ lớp có giáo viên và sĩ số. Lớp chưa tham gia vẫn cần mã thầy cô gửi trong Tin nhắn. Có trạng thái tải, lỗi kèm nút tải lại và kết quả tìm kiếm trống. Form mã lớp không gửi khi lớp đã đóng, đã tham gia hoặc đang gửi yêu cầu.
- **Trong lớp:** nút tiếp tục chặng từ `home.next`, ba chiến dịch với tiến độ và số sao; góc thành tích, nhiệm vụ ngày, giải đấu tuần, trang phục và các lối vào ôn tập/nhập vai/bộ thẻ. Chỉ chúc mừng đi trọn hành trình khi tổng chặng lớn hơn 0 và số chặng hoàn thành đã đạt tổng.
- **Khung chung của các màn học sinh (sửa 20/11/2026):** không còn menu trái; các mục là dải nút dưới thanh trên cùng (cuộn ngang trên màn hẹp, tự đưa mục đang mở vào khung nhìn). Hồ sơ (có Đổi mật khẩu), đăng xuất, cài đặt và thông báo giữ các API cũ. Bảng màu giới hạn ở cây `StudentApp`, các vai trò khác dùng khung và màu hiện có.
- **Sảnh trong lớp (20/11/2026, theo ảnh VL-LEGEND người dùng gửi – chỉ lấy thể loại):** trang cuộn dọc `StudentHall.tsx` gồm màn mở đầu cung điện + nút cuộn giấy VÀO TRẬN, giới thiệu Học – Luyện – Ra trận và ba chiến dịch, thang danh hiệu 5 bậc khoa cử thời Trần (`lib/scholar-rank.ts`), bảng vàng (bảng xếp hạng lớp / trường dạng sân khấu, ba bạn đầu là Tam khôi) và thư viện tranh. Bảng màu riêng của sảnh: sơn son `#b8261b`, vàng kim `#e3b244`, giấy `#fffaf0`, chữ `#2b1d16` / `#6b5644` (đạt ≥ 4,5 : 1 trên nền giấy).
- **Hình vẽ (`StudentArt.tsx`):** nhân vật chibi nam / nữ trong 5 bộ trang phục theo bậc, cung điện tưởng tượng, 5 tranh phong tục khoa cử – SVG tự vẽ, cách điệu, không phục dựng; áo Trạng nguyên đỏ son (không vàng hoàng bào). Nhân vật trên bục bảng vàng là một dáng chung đại diện danh hiệu, không đoán giới tính người đứng hạng. Nhân vật bập bênh nhẹ, đứng yên khi máy bật giảm chuyển động.

## Mã nguồn và dữ liệu

- `frontend/components/portal/StudentWorkspace.tsx`: bố cục và các hành động tài khoản, dùng lại `ProfileSheet` và API xác thực.
- `frontend/components/portal/StudentDesign.tsx`: màu, nút, chỉ số và phong cảnh SVG tự vẽ. Đây là minh họa trang trí của thế giới trò chơi, không phải bản đồ địa lý hay phục dựng một di tích cụ thể. Không dùng tài nguyên hoặc nhân vật sao chép từ website mẫu.
- `StudentClasses.tsx`, `SagaHome.tsx`, `SagaRail.tsx`, `SagaKit.tsx`: sảnh, lớp, chiến dịch, nhiệm vụ và bộ thành phần học tập; `StudentHall.tsx`, `StudentArt.tsx`, `lib/scholar-rank.ts`: sảnh cuộn dọc, hình vẽ và thang danh hiệu (20/11/2026).
- `StudentApp.tsx`: vẫn dùng `usePortalTab`, kiểm tra lớp, phiên và các API cũ; các màn đang ẩn không giữ game đang chạy. Cấp độ, kinh nghiệm, vàng, chuỗi ngày, tiến độ và mở khóa do máy chủ trả về. Không cộng thưởng ở frontend.
- Bản đồ chiến dịch tiếp tục dùng các ảnh Wikipedia gốc và nguồn đã ghi công. Không thay đổi database, seed, lịch sử migration hoặc dữ liệu học sinh; schema hiện hành là 079.

## Kiểm tra và phát hành

Chạy tại `frontend`: `npm run typecheck`, `npm test`, `npm run build`. Các kiểm tra điều hướng hiện có được cập nhật để xác minh khung học sinh riêng, cách giới hạn bảng màu, các API tài khoản và những luật học tập đã giữ.

Kết quả trước phát hành: TypeScript đạt, 189/189 bài kiểm thử đạt (không bỏ qua bài nào), Expo web export thành công. Bản dựng có cảnh báo CSS ảnh của Leaflet đã tồn tại, không gây lỗi export.

Triển khai từ `main` theo quy trình hiện có. Xác minh GitHub CI, SHA ở `/build-info.json` trên Vercel, `commit` ở `/api/health` trên Render và `schema_version` ở `/api/database/health` cho Supabase. Dữ liệu PostgreSQL không được sao chép hoặc dựng lại để đổi giao diện.

Giới hạn kiểm tra trong phiên thực hiện: trang VL Legend tham khảo không đọc được qua HTTPS tự động do lỗi chứng chỉ TLS. Công cụ điều khiển trình duyệt Windows đã dừng vì không xác định được URL hiện tại đủ tin cậy; chưa có kiểm tra hình ảnh trực tiếp hoặc thao tác bằng trình duyệt với giao diện mới. Không coi các kiểm tra mã và build là thay thế cho kiểm tra trực quan.

## "Sắc Việt" – giao diện kiểu trò chơi học tập mang bản sắc Việt – 23/11/2026

Yêu cầu của người dùng: "giao diện hiện giờ quá xấu… làm na ná Duolingo, mang đậm tính tự tôn dân tộc, bản sắc Việt Nam", kèm ảnh mẫu nhân vật chibi mặc áo nâu, áo tứ thân, quan phục, áo ngũ thân, một bảng xếp hạng sân khấu màu cam có rèm và đèn lồng. Người dùng chọn qua câu hỏi: **chỉ tham khảo – tự vẽ mới**, **làm lại toàn bộ trang học sinh**, **đường đi kiểu Duolingo** (bản đồ gốc Wikipedia vẫn mở bằng nút "Xem bản đồ"), **giữ dải nút trên cùng** (điện thoại dùng thanh mục dưới đáy, không thêm menu trái).

- **Bảng màu** (`STUDENT` / `STUDENT_PALETTE` trong `StudentDesign.tsx`, chỉ trong cây `StudentApp`): nền giấy dó `#fff8ec`, chữ nâu mực `#2b1d12` / `#6b5644`, đỏ son `#d6281e` (màu chính, vẫn là màu báo sai / lỗi), vàng `#ffc23a` cho phần thưởng và chặng đã xong, xanh tre `#46a840` cho tiến độ; thêm ngọc, chàm, cam cho huy hiệu các mục. Tên khóa cũ (`teal`, `mint`, `deep`) giữ lại để các màn khác không phải đổi, nay mang màu son. Màu chữ trên nền đều đạt ≥ 4,5 : 1.
- **Nút và thẻ khối dày** (`GameButton`, `BlockCard`, `IconBadge`; nút đáp án `OptionButton` của `SagaKit`): viền 2, viền đáy 4–6 đậm hơn, nhấn thì lún xuống; vùng chạm ≥ 44.
- **Hình tự vẽ** (`StudentArt.tsx`): 7 nhân vật chibi (`chibiG` / `Chibi`: trai làng áo nâu, thôn nữ áo tứ thân nón lá, thư sinh và thiếu nữ áo ngũ thân cầm quạt, quan văn, phu nhân áo đỏ, tướng nhà Trần cầm cờ) chung một kiểu mặt cười mắt nhắm; hoa văn mặt trống đồng (`DrumSun`); ba cảnh nền theo ba phần (`VnScene`: làng tre có cổng làng – 1258, đình làng có cờ – 1285, sông núi có bãi cọc và thuyền buồm – 1287–1288); phông sân khấu (`StageBackdrop`: tường cam son, rèm đỏ, đèn lồng, sàn gỗ). Trang phục cách điệu dân gian, không phục dựng riêng một thời kỳ; chỉ lấy thể loại của ảnh mẫu, không sao chép nét vẽ, nhân vật, tên gọi hay hình của sản phẩm nào.
- **Khung** (`StudentWorkspace.tsx`): dải hoa văn đỏ son chấm vàng trên cùng; thanh đầu có chỉ số gọn (chuỗi ngày, vàng, điểm), cài đặt, thông báo, hồ sơ, đăng xuất; dải nút các mục – mỗi mục một huy hiệu tròn màu, mục đang mở có viền khối. Màn dưới 760 px: dải nút trên cùng ẩn, **thanh mục dưới đáy** 4 mục đầu + "Thêm" (bảng các mục còn lại và Đăng xuất, mở ngay trong trang, không phải hộp thoại hay menu trái); chưa vào lớp (3 mục) thì hiện đủ 3 mục, Đăng xuất nằm trong Hồ sơ.
- **Danh sách lớp** (`StudentClasses.tsx`): ô chào có cảnh làng tre và đôi bạn chibi; thẻ lớp có cảnh nền theo khối, **biển lớp như bức hoành phi** (màu theo khối, viền vàng) và một nhân vật chibi; nút "VÀO HÀNH TRÌNH" khối đỏ son.
- **Trang chủ trong lớp** (`SagaHome.tsx` – `HomeScreen`): màn mở đầu VÀO TRẬN (gọn hơn, viền khối) → **lộ trình cả ba phần** cạnh cột "Góc thành tích" → giới thiệu → thang danh hiệu → bảng vàng → thư viện tranh. Lộ trình (`PathPart`): dải tiêu đề màu của phần (tiến độ, nút **Xem bản đồ** mở bản đồ gốc Wikipedia của phần đó), cảnh nền tự vẽ mờ dần vào nền giấy, con đường chấm uốn lượn qua các chặng; nút chặng tròn khối theo trạng thái máy chủ trả về (vàng + dấu tích: đã xong; màu của phần + sách / kiếm: đang mở; cam: cần ôn; be + khóa: chưa mở), nhãn "số. tên chặng" + sao hoặc ngày; chặng đang chờ có vòng sáng, bóng chữ **BẮT ĐẦU / HỌC TIẾP** nảy nhẹ và nhân vật dẫn đường (thư sinh / thiếu nữ / tướng theo phần); hòm báu nằm giữa hai chặng (mở bằng màn mở rương sẵn có). Bấm chặng mở **bảng thông tin chặng ngay trên trang chủ**.
- **Trang Hành trình** (`CampaignScreen`; **đã xóa 12/12/2026** – chỉ còn bản đồ ở trang chủ, xem mục 19 của `docs/HANH_TRINH_DONG_A.md`): hai kiểu xem **Lộ trình** (mặc định) / **Bản đồ gốc** (ba bản đồ Wikipedia như trước, Rồng Con, hòm, phóng to); nút "Xem bản đồ" ở trang chủ / màn mở đầu mở thẳng kiểu Bản đồ gốc; quay lại từ một bước của chặng giữ kiểu xem đã chọn.
- **Bảng vàng** (`StudentHall.tsx` – `HallBoard`): sân khấu cam có rèm, đèn lồng, quan văn và phu nhân cầm quạt hai bên (màn rộng), bảng hiệu BẢNG VÀNG nền sơn mài, bục Tam khôi vàng / bạc / đồng, danh sách tối với vòng số hạng nhiều màu, hàng "Em" nổi vàng.
- Không đổi API, cơ sở dữ liệu, luật chấm điểm, điều hướng URL hay bản đồ gốc; nhân vật đứng yên khi bật giảm chuyển động; âm thanh vẫn tắt.

Kiểm tra: `npm run typecheck`, `npm test` (thêm bài "Sắc Việt" trong `tests/student-nav.test.cjs`), chụp bản web xuất (Chrome CDP, 1366 × 860 và 390 × 844) với học sinh đang học dở và học sinh đã xong 13 chặng: danh sách lớp, trang chủ, lộ trình ba phần (13 nút chặng, 13 hòm, nhân vật dẫn đường), bảng chặng trên trang chủ, bảng vàng, trang Hành trình hai kiểu xem, thanh mục dưới đáy và bảng "Thêm", các mục Nhập vai / Câu hỏi ôn tập / luyện tập.

## Bỏ sảnh "Trang chủ" của học sinh (30/11/2026)

**Cập nhật 30/11/2026 (người dùng: "chỗ trang chủ bên trang học sinh không có nha, xóa đi – trang chủ chính là ở ngoài web"):** trang học sinh **không còn sảnh "Trang chủ" riêng** (`HallLandingScreen` và các khối Hoàng thành VÀO TRẬN, nhân vật, Bảng vàng, thư viện, hướng dẫn, thang danh hiệu của sảnh đã xóa; `StudentHall.tsx` chỉ còn bảng màu `HALL`, `HallTitle`, `RANKS` / `scholarRank`; `HALL_CHARACTERS` trong `HallMedia.ts` đã xóa). Vừa đăng nhập vào **Bảng điều khiển**; nút **Trang chủ** và logo ở thanh đầu mở **trang chủ chung của website** (`/`); đường dẫn cũ `tab=trang-chu` chuyển về Bảng điều khiển. Không thêm lại sảnh Trang chủ trong trang học sinh. Các đoạn ở trên nói về sảnh trong lớp, `HallBoard`, thư viện tranh của `StudentHall.tsx` là lịch sử.

## Thanh đầu trang, Nhiệm vụ và Hồ sơ gọn hơn (04/12/2026)

- Thanh đầu trang có tám mục, thêm **Thách đấu** và **Cửa hàng**. Màn dưới 1640 px dùng nhãn ngắn; điện thoại đặt các mục ở hàng thứ hai, vuốt ngang.
- Cột mục học tập trong lớp còn ba mục: Học, Nhiệm vụ, Bộ thẻ (13/12/2026: Tin nhắn lên thanh đầu). Điện thoại hiện ba mục này ở thanh dưới đáy.
- **Nhiệm vụ** (`QuestsScreen`): nhiệm vụ ngày / tuần bên trái; bảng xếp hạng tuần, chuỗi ngày học và quà bên phải.
- **Hồ sơ** (`StudentProfile.tsx`): nhân vật, số liệu, chuỗi ngày học, danh hiệu, huy hiệu trong một màn. Đổi hình, khung và danh hiệu nằm trong một bảng mở ra.

## Gam cảnh Hoàng thành, thanh đầu chia đều, Cửa hàng thẳng hàng (06/12/2026)

Người dùng gửi 7 ảnh: "Những gam màu này chỉnh lại cho hết toàn bộ trang chủ và trang học sinh luôn đi" (ảnh 1 là mép phải tranh Hoàng thành ở đầu trang chủ), chỉnh thanh đầu cho đều và bỏ chữ Trang chủ, đổi tên mục, xóa thẻ giải đấu, Cửa hàng "ngang hàng nhau".

- **Bảng màu** `SKY_COURT` (`constants/theme.ts`) lấy từ tranh: trời xanh, mây trắng, xanh lá cây, vàng gạch, đỏ thảm viền vàng, xanh sông. Trang học sinh dùng qua `STUDENT` / `STUDENT_PALETTE` (`StudentDesign.tsx`): nền trời nhạt, thẻ trắng, nút chính đỏ thảm, phần thưởng vàng, tiến độ xanh lá, nút phụ xanh sông; Phần 1 / 2 / 3 là xanh lá / xanh sông / đỏ (`TONE` trong `SagaKit.tsx`, giống trang chủ). Cột mục học tập trong lớp là dải xanh lá cây; dưới thanh đầu có dải thảm đỏ viền vàng. Màn chờ phiên, nối lại, đổi mật khẩu, xác nhận hồ sơ của học sinh cùng gam này (`LoginTone` trong `components/login-layout.tsx`). Tranh vẽ (nhân vật, rương, huy chương, bản đồ, trận đánh) giữ màu gốc. Giáo viên và quản trị **không đổi** (`PALETTES.light`). Thay phần "nền giấy dó, đỏ son, xanh tre" của mục "Sắc Việt" ở trên.
- **Thanh đầu**: 8 mục Bảng điều khiển, Khóa học, Thách đấu, Cửa hàng, Trợ lý học tập, Tin nhắn (13/12/2026, có số tin chưa đọc), Hồ sơ, Trợ giúp; **không còn mục Trang chủ** (logo vẫn mở trang chủ chung `/`). Các mục chia đều (`space-evenly`); đủ chỗ thì nằm cùng hàng với logo (đo bề ngang thật; từ 13/12/2026 dưới 1680 px mục gọn hơn – khoảng cách giữa mục 4 px, lề trong nhỏ hơn – để laptop 1366, 1440, 1536, 1600 px vẫn một hàng), thiếu chỗ (khoảng dưới 1366 px) thì xuống hàng riêng, vẫn chia đều; điện thoại vuốt ngang. Thay câu "tám mục, nhãn ngắn dưới 1640 px" của mục 04/12.
- **Tên mục**: Khóa học của tôi → **Khóa học**, Hồ sơ của em → **Hồ sơ**, Hỏi Tiểu Tướng → **Trợ lý học tập** (đường dẫn `tab=hoi` giữ nguyên; trợ lý bên trong vẫn tên Tiểu Tướng). Trang chủ cũng gọi là Trợ lý học tập; ngày 07/12/2026 (người dùng: "Sửa") trang Câu hỏi thường gặp, Điều khoản sử dụng (`constants/faq.ts`, `constants/terms.ts`) và mục Hướng dẫn của học sinh (`hk_faq`, migration 103) cũng đổi "Quân Sư AI" / "Hỏi Tiểu Tướng" / "Khóa học của tôi" sang tên mới. Bảng xếp hạng tuần ở Nhiệm vụ giữ nguyên (người dùng: "để").
- **Bỏ thẻ Giải đấu tuần** ở cột Góc thành tích (cùng bảng "Xem bảng", vùng lên / xuống hạng); bảng xếp hạng tuần của lớp ở Nhiệm vụ giữ nguyên.
- **Cửa hàng**: các lưới thẻ chia cột đều (`EvenGrid`), thẻ cùng hàng cao bằng nhau, giá và nút Thử / Mua nằm trên một đường đáy; chip vàng / cấp / đóng băng cùng cỡ, xuống dòng trên màn hẹp.

Kiểm tra: `tests/student-nav.test.cjs`, `tests/home-hall.test.cjs`; chụp bản web xuất ở 1280, 1366, 1440, 1920 và 390 px (thanh đầu, Bảng điều khiển, Khóa học, Thách đấu, Cửa hàng, Trợ lý học tập, Hồ sơ, Trợ giúp, năm bước của chặng, màn chờ phiên).

## Mười hai việc ngày 07/12/2026

Người dùng gửi 34 ảnh kèm 12 yêu cầu cho trang học sinh.

| Yêu cầu | Đã làm |
|---|---|
| 1. Đổi ảnh trong Cửa hàng (ảnh 1–15) | 15 nhân vật dùng hình mới: thẻ Cửa hàng hiện toàn thân (`assets/student-pack/avatars/toan-than/`), ảnh đại diện tròn lấy đầu và vai của đúng hình đó |
| 2. Biểu tượng thanh đầu (ảnh 16–22) | Bảy biểu tượng mới cho bảy mục (`nav/*.png`, thêm `thach-dau.png`) |
| 3. "Vào chơi" → "Vào học" | Nút ở đầu trang chủ ghi VÀO HỌC |
| 4. Kho đồ nằm ở Hồ sơ | `InventoryPanel` ở cuối trang Hồ sơ (Trang bị, Nhân vật, Khung ảnh, Cờ góc ảnh, Danh hiệu, Hỗ trợ). Bảng hồ sơ mở từ thanh đầu (`ProfileLook`) hiện đủ món em đã có. Cửa hàng chỉ còn phần mua, có nút "Xem Kho đồ" |
| 5. Tim ở phần Hỗ trợ nối với thanh đầu | Thanh đầu có số tim (bấm mở mục Hỗ trợ của Cửa hàng); cùng một số với Cửa hàng và bước Trả lời câu hỏi. Luật tim: `docs/HANH_TRINH_DONG_A.md` mục 16 |
| 6. Khung đầu trang lớp học sáng hơn | Tranh lớp học để nguyên màu, không phủ tối, không làm mờ; biển "LỚP HỌC" ở mép trên. Từ 10/12/2026 lời chào nằm trên tranh, ở giữa mép dưới (`catalog-welcome`): "Chào mừng em đến với **lớp học!**" theo phông và màu của tiêu đề bìa trang chủ (`ClassWelcomeTitle`, ánh kim trên màn rộng), dòng nhắc `ClassWelcomeSub`; chữ có viền kem nhiều lớp để đọc được trên nền gỗ, tranh không bị phủ. Từ 11/12/2026 tranh co lại cho vừa phần trang nhìn thấy (cửa sổ máy tính thường gặp như 1366 × 657, 1536 × 730, 1920 × 940 trước đó phải cuộn 70–90 px mới thấy lời chào): cắt tối đa 20 % chiều cao, phía trên tối đa 5 % (xà nhà) để biển "LỚP HỌC" không che thanh cuộn tranh, còn lại bớt sàn phía dưới; màn đủ cao thì để nguyên (`heroH`, `heroCropTop`; kiểm bằng `wt9_tmp/v65/s168_khoa_hoc_man_dau.cjs`) |
| 7. Thông báo nổi giữa màn hình lưu vào chuông | `useToastSink` đưa mọi thông báo ngắn vào `lib/student-notes.ts` (giữ trên máy theo tài khoản, tối đa 30 mục, trùng nội dung thì đưa lên đầu); trên màn hình chỉ có một dòng nhỏ dưới chuông, chuông rung nhẹ. Lên cấp, huy hiệu, nhiệm vụ, mục tiêu ngày cũng vào chuông (bỏ hộp "Lên cấp") |
| 8. Mọi trang có chân trang | `StudentFooter` qua `PageFooterContext`: lối tới bảy mục, ba trang thông tin, "Về đầu trang". Lúc đang đánh trận (toàn màn hình) không hiện |
| 9. Để trang mở vẫn tính chuỗi; vật phẩm phục hồi chuỗi | Trang đang mở qua 0 giờ tự điểm danh ngày mới. "Phục hồi chuỗi" 120 vàng thêm lại 1 ngày quên, mỗi tuần 2 lần |
| 10. Thêm chuỗi ngày học | `StreakPair` ở Nhiệm vụ và Hồ sơ; hai thẻ riêng ở Bảng điều khiển |
| 11. Lui thuyền còn sót một chiếc (Bình Lệ Nguyên) | Chiếc thuyền cuối rời bến cùng lúc với cả đoàn (`lib/battle-cast.ts`) |
| 12. Ảnh 34 làm nền cả trang học sinh | Cùng ngày đã thay bằng nền tầng mây (mục cuối). Chữ nằm ngoài thẻ trắng có tấm nền trắng phía sau (`PLATE`); màn trả lời câu hỏi, thách đấu, thi cùng lớp, Trợ lý học tập, Trợ giúp nằm trên một bảng trắng (`Board`). Đo trên ảnh chụp: mọi dòng chữ đạt từ 4,5 : 1 |

- **Phục hồi chuỗi** (`GameService.repairInfo` / `repairStreak`): máy chủ nhớ chuỗi đăng nhập vừa đứt. Quên 1 ngày mua 1 lần, quên 2 ngày mua 2 lần; chuỗi cũ nối với chuỗi đang có. Nghỉ quá 2 ngày hoặc tuần này không đủ lượt thì không cho mua, nên không mất vàng vô ích. Tuần tính từ thứ Hai. Món này không áp dụng cho chuỗi ngày học.
- **Ngày học** là ngày em làm đúng một thẻ kiến thức, trả lời câu hỏi, đánh trận, làm bài hoặc thi cùng lớp. Đăng nhập, mở hòm báu, nhận quà không tính.
- **Bộ thẻ** có 14 thẻ, em nào cũng thấy đủ. Mỗi chặng mở một thẻ; riêng chặng Bạch Đằng mở hai thẻ: Trần Hưng Đạo và Ngô Quyền (người dùng: "vẫn giống như bộ thẻ bình thường là có Ngô Quyền", migration 105). Chặng riêng của thẻ Ngô Quyền đã gỡ ngày 29/11, còn câu chuyện của chặng Bạch Đằng mở đầu bằng trận năm 938 nên thẻ chuyển sang đó.
- **Tên dài hiện đủ chữ, không cắt bằng dấu "…"**: tên chặng trên thẻ (Bộ thẻ), tên ba cuộc kháng chiến (Bảng điều khiển), tên trận đã thi (Thách đấu), tên huy hiệu (Hồ sơ), chủ điểm và trang sách giáo khoa cần đọc (Trợ lý học tập). Đã đo ở bề ngang 360, 390, 768, 1366 và 1920 px.
- **Mục Hỗ trợ trong Cửa hàng** chỉ ghi "Dùng tại: …", không còn tên ứng dụng khác (Quizizz, Duolingo, Classcraft).
- Website lên bản mới trước máy chủ vài phút: `withNew` trong `StudentApp.tsx` điền giá trị trống cho tim và chuỗi ngày học để trang vẫn mở được.

Kiểm tra: `tests/student-nav.test.cjs`, `tests/student-notes.test.cjs`, `tests/battle-engine.test.cjs`; máy chủ `game.spec.ts`, `saga.spec.ts`, `migrations.spec.ts`; chụp bản web xuất ở 1280, 1366, 1440, 1920 và 390 px.

## Nền tầng mây và chân trang tràn bề ngang (07/12/2026)

Người dùng gửi ảnh chụp trang lớp: "footer cho nó tràn luôn chứ không phải bị cắt" và "đổi background này đi, chưa phù hợp gamification thời nhà Trần… các tầng mây, vô đó toàn mây".

- **Chân trang** chạm hai mép màn hình, kể cả trong lớp. Cột "Mục học tập" nằm trong phần cuộn của trang (`PageSideContext`, `SagaPage` vẽ), tên mục dính ở đầu màn hình khi cuộn. Trên chân trang có viền mây (`CloudEdge`).
- **Nền** (`components/portal/CloudSky.tsx`, hình sinh từ mã ở `lib/cloud-sky.ts`): năm tầng mây, thuyền rồng bên trái, Hoàng thành Thăng Long trên mây bên phải. Thay tranh sân đình `san-dinh-dong-a.jpg` (còn trong lịch sử Git).
- **Mỗi bậc danh hiệu một bầu trời**: Học trò – trời trong, Học trò chăm chỉ – nắng sớm, Học trò giỏi – ráng hồng, Học trò xuất sắc – ráng vàng, Trạng nguyên – trời sao. Lên một bậc thì thuyền rồng lên một tầng mây. Hồ sơ → bấm vào từng bậc để xem thử, 6 giây sau trở về bầu trời của em.
- **Cổng mây** (`CloudGate`): vào trang thì mây che kín rồi mở sang hai bên; vừa lên bậc thì mây khép lại, mở ra bầu trời mới và chuông có thông báo. Chuyển mục không mở lại, không chặn bấm.
- **Chuyển động** có trên mọi máy từ 08/12/2026 (người dùng: "suy nghĩ cách nào dùng cho máy yếu nếu không có card đồ họa và dành cho điện thoại luôn để tránh bị giật lag"). Trang tự chọn một trong ba mức (`Gear`):

  | Máy | Nền mây |
  |---|---|
  | Máy tính có card đồ họa đủ khỏe | Cả năm tầng mây trôi, 20 nhịp mỗi giây; cuộn trang thì các tầng nâng lên khác nhau |
  | Điện thoại, máy tính bảng | Cả năm tầng mây trôi, 10 nhịp mỗi giây; hình mây bớt nét để nhẹ máy |
  | Máy tính không có card, hoặc card quá yếu (`weakGpu`) | Năm tầng mây là một ảnh đứng yên; năm đám mây nhỏ trôi bên trên (cửa sổ hẹp: ba đám), thuyền nhấp nhô |
  | Em bật "Giảm chuyển động" | Đứng yên, không có cổng mây |

  Trang tự đo số khung hình lúc yên và lúc cuộn. Chậm hai lần liền thì hạ một mức và nhớ tới hết ngày; hôm sau thử lại từ đầu.
- **Hình mây vẽ một lần** thành canvas rồi dùng lại (`Picture`). Trước đó là ảnh nền SVG, máy không có card phải vẽ lại ở mỗi lần chuyển mục.
- **Hình trang trí lặp mãi** (khung ảnh và danh hiệu phát sáng, hòm báu nảy, vệt sáng; ở trang chủ: hai nhân vật nhún, đốm sao, trống đồng xoay) dùng `Loop` trong `components/motion.tsx`: trình duyệt tự chạy, chỉ chạy khi hình đang nằm trong màn hình. Không dùng `Animated.loop` cho việc này, vì trên web nó dựng lại thành phần React ở mỗi khung hình. Đây mới là chỗ làm máy yếu giật nhất: Cửa hàng có khoảng 50 hình như vậy.
- **Chuyển mục không giật** (08/12/2026): mỗi lần chuyển mục là một màn mới, nên thanh đầu (`lastFit`, `tabX`), số trên chuông (`lastUnread`) và cảnh nền (`lastTall`) dùng lại số đo của màn trước. Trước đó máy yếu thấy thanh đầu thành hai hàng rồi về một hàng, điện thoại thấy dải mục nhảy về đầu. Trong trang còn `Spinner` thì phần nội dung cao bằng màn hình (`useHoldFooter`), để chân trang không hiện lên rồi bị đẩy xuống khi có dữ liệu.
- **Số đo** trên máy giả lập không có card đồ họa, 2 nhân chậm, màn 1366 × 768:

  | | Trước | Sau |
  |---|---|---|
  | Vẽ lại khi chuyển mục | 398 ms | 77 ms |
  | Cuộn trang Cửa hàng | 29–41 khung hình mỗi giây | 53–58 |
  | Cuộn trang Trợ giúp, mây đang trôi | nền đứng yên | 60 khung hình mỗi giây |

  Đo trên máy giả lập, chưa đo trên điện thoại thật.
- **Kiểu mây**: vòm tròn và vân xoắn cùng nét với trang chủ. Đây là hình vẽ trang trí, không phải hoa văn chép từ hiện vật thời Trần; không dùng mây hình đao vì kiểu đó phổ biến muộn hơn (thế kỷ 16–17).
- **Danh hiệu dài** ("Đại tướng Hào Khí Đông A") hiện đủ chữ ở thanh đầu và thẻ tên, không còn nằm dưới nút bên cạnh.

Kiểm tra: `tests/student-nav.test.cjs`; chụp bản web xuất ở 360, 390, 768, 1280, 1366, 1536, 1920 px. Đo tương phản chữ ngoài thẻ trắng: trời sao trên cả 21 màn, trời trong và ráng vàng trên 10 màn chính, đều đạt từ 4,5 : 1.

## Cảnh thời Trần trên nền mây (08/12/2026)

Người dùng: "background đó thêm chi tiết thời nhà Trần đi và một xíu cho game game tí, hiện tại đang có thuyền với thành Thăng Long rồi".

| Chỗ | Cảnh | Màn hình |
|---|---|---|
| Lề trái | **Đường huy chương như bản đồ màn chơi** (`Step`): bốn mốc 1258, 1285, 1288 và ngôi sao "Đủ sao". Mốc đã xong có băng đỏ và hào quang; mốc em đang học là thuyền rồng với băng vàng; mốc chưa tới có băng trắng và ổ khóa. Chuỗi ngọc nối các mốc: vàng là đoạn em đã đi | Lề từ 92 px, cửa sổ cao từ khoảng 560 px |
| Lề phải, dưới Hoàng thành | Voi chiến (Bình Lệ Nguyên, 1258); thuyền giặc cháy, mắc cọc gỗ (Bạch Đằng, 1288) | Như trên |
| Trên cao | Tháp Phổ Minh (Nam Định, dựng năm 1305): 2 tầng đá, 12 tầng gạch, đỉnh búp sen | Mọi màn hình, kể cả điện thoại |
| Viền mây trên chân trang | Thuyền chèo từ trái sang phải, mang cờ sáu chữ 破強敵報皇恩 "Phá cường địch, báo hoàng ân" của Trần Quốc Toản | Mọi màn hình, kể cả điện thoại |

- **Em vừa lên bậc**: trời đổi màu rồi huy chương của phần vừa xong rơi xuống tầng mây.
- **Cờ nét đứt đã bỏ** cùng ngày: người dùng gửi ảnh chụp tài khoản mới, "Sửa lại chỗ này đi, xấu quá". Khi chưa xong phần nào, lề trái chỉ có cờ rỗng nét đứt và vết chấm mờ. Nay mốc nào cũng có hình đầy đủ ngay từ đầu.
- **Hình**: voi, thuyền giặc, thuyền chèo cắt từ tranh các trận của người dùng; tháp, cọc gỗ rời, lá cờ sáu chữ vẽ mới. Bốn tệp webp trong `assets/student-pack/bg/`, tổng cộng 96 KB. Huy chương và ngôi sao là bản nhẹ của ba huy hiệu "Chiến thắng" và hình ngôi sao có sẵn (bốn tệp `huy-chuong-*.webp`, `sao-vang.webp`, 65 KB); dải băng, ổ khóa, chuỗi ngọc vẽ bằng mã (`paintRibbon`, `paintLock`, `paintPearls`). Tranh gốc Bình Lệ Nguyên vẽ voi thừa chân (năm, sáu chân), nên cả cảnh trên mây và tấm hình của trận (`assets/battle/binh-le-nguyen-vat.webp`) đã xóa chân thừa, mỗi con còn bốn chân; tấm hình của trận cũng được cắt lại vì trước đó voi bị thủng đùi, mất chân.
- **Không vẽ ngôi sao vàng lên cờ đỏ**: dễ nhầm với Quốc kỳ ngày nay. Không bịt sắt đầu cọc vì chưa có nguồn chắc chắn.
- **Nhẹ máy**: chỉ thuyền chèo chuyển động (10 nhịp mỗi giây), các cảnh khác đứng yên. Trên máy giả lập không có card đồ họa, cuộn trang vẫn 60 khung hình mỗi giây; trên máy có card từ khoảng 132 còn khoảng 120.
- **Bảng điều khiển** hẹp lại còn 1180 px (cửa sổ từ 1330 px) hoặc 1280 px (từ 1500 px), vì trước đó nội dung che gần hết nền ở trang học sinh thấy đầu tiên.
- Huy chương, thuyền và voi đứng đúng chỗ ngay từ khung hình đầu khi chuyển mục (`useLayoutEffect` trong `useSkyPage`).

## Nền tầng mây ở trang chủ và các trang công khai (08/12/2026)

Người dùng: "Coi áp dụng bên trang chủ luôn đi", rồi "áp dụng toàn bộ trang chủ, điều khoản, câu hỏi thường gặp".

- **Nền**: cùng thành phần với trang học sinh (`SkyStage home` ở `app/index.tsx`), đứng yên sau trang cuộn. Khách chưa có tiến độ nên trang chủ dùng trời trong xanh, thuyền rồng ở tầng dưới cùng, ba huy chương 1258 – 1285 – 1288 đều sáng. Cảnh hai bên hiện dần khi cuộn qua khung đầu trang. Màn hẹp và điện thoại chỉ có mây. Mở trang khác thì nền được gỡ.
- **Mọi khối trong suốt** (`SkyBand` trong `components/home.tsx`), nội dung rộng tối đa 1080 px để lộ hai lề. Thẻ nằm thẳng trên mây; tiêu đề và chữ rời nằm trên tấm trắng `SkyPlate`. Khu trưng bày và lời mời cuối trang là khung viền vàng `SkyFrame` nổi trên mây.
- (Đã xóa 22/12/2026 cùng video giới thiệu.) **Khung phim** nằm thẳng trên mây, phóng to dần khi cuộn. Hết phim, viền mây `CloudEdge home="phim"` che mép dưới rồi tan vào nền. Tranh bàn kế trận Bạch Đằng không còn làm nền khung phim, vẫn có trong THƯ VIỆN.
- **Chân trang**: viền mây `CloudEdge home="chan-trang"`, rồi dải đỏ viền vàng giống chân trang học sinh. Dùng chung cho trang chủ và các trang công khai.
- **Điều khoản, Câu hỏi thường gặp, Thông tin hình ảnh** (`InfoShell`, `InfoBand`): cùng nền mây, cảnh hai bên hiện ngay. Nội dung nằm trên tấm trắng, mỗi nhóm câu hỏi một tấm. Ô thông báo "sẽ quay lại ở các giai đoạn sau" đã bỏ, vì trò chơi và AI đã chạy; các câu trả lời viết lại theo trang web hiện nay.
- **Một hình mây, nhiều màn**: các màn đã qua vẫn nằm bên dưới màn đang xem, mà mỗi hình mây chỉ có một tấm canvas. Vì vậy `CloudEdge` chỉ vẽ ở màn đang xem (`useIsFocused`).
- **Đã bỏ**: mọi dải mây và dải sóng ngăn giữa các khối (`section-cloud.tsx`, `threaded-wave-band.tsx`, `lib/cloud-morph.ts`), vì nền giờ liền một mảnh.
- **Máy tính bảng dọc** (768–999 px), hai lỗi có từ trước đã sửa:
  - Chân trang từng mất cột bên phải. Giờ phần giới thiệu nằm trên, hai cột liên kết nằm dưới.
  - Ba nút chọn "Ba lần kháng chiến" từng bị ép còn 256 px. Giờ ba nút nằm ngang hàng, chi tiết và bản đồ ở dưới.
- **Nhẹ máy**: thêm nền mây mà trang chủ nhẹ hơn trước, vì hai chỗ tốn máy đã sửa:
  - Hai nhân vật ở khung đầu và các hình của thẻ "Nhân vật thời Trần" chuyển từ `Animated` sang `Loop`. Trước đó chúng đổi hình 60 lần mỗi giây, kể cả khi đã cuộn qua.
  - Thanh điều hướng nổi bỏ kính mờ (`backdropFilter`), nền trắng 97 %.
- **Máy không có card đồ họa** (mức 1), cả trang chủ và trang học sinh: mây nhỏ do đồng hồ của trang đặt chỗ 10 lần mỗi giây (`beat` trong `useLoop`). Để trình duyệt tự chạy thì hễ trang có thứ khác chuyển động, như vòng thẻ 3D "Mười ba chặng", mọi đám mây bị vẽ lại 60 lần mỗi giây.
- Trang chủ và trang học sinh đo tốc độ riêng, nhớ mức riêng (`cap.home`, `cap`).
- **Số đo** trên máy giả lập không có card đồ họa, 2 nhân chậm, màn 1366 × 650 (hai lượt, cùng lúc với bản cũ đang chạy):

  | Trang chủ | Trước | Sau |
  |---|---|---|
  | Cuộn nửa đầu trang | 42–46 khung hình mỗi giây | 50–52 |
  | Cuộn nửa sau trang | 16–23 | 49–52 |
  | CPU khi đứng yên ở đầu trang (lượt 2) | 43 % | 26 % |

  Điện thoại giả lập chậm cũng nhanh hơn bản cũ ở mọi lượt đo. Chưa đo trên điện thoại thật.

  Khu phim, cùng máy giả lập, so với bản ngay trước đó (hai lượt):

  | Khu phim | Trước | Sau |
  |---|---|---|
  | Cuộn qua phim | 41 và 50 khung hình mỗi giây | 57 và 56 |
  | CPU khi phim chạy trong khung nhỏ | 84 % và 50 % | 78 % và 34 % |
  | CPU khi phim tràn màn hình | 106 % và 52 % | 92 % và 48 % |

Kiểm tra: `tests/home-hall.test.cjs`, `tests/student-nav.test.cjs`; chụp trang chủ ở 320, 390, 768, 1024, 1280, 1366, 1536, 1920 px và ba trang công khai ở 390, 768, 1366 px, đi qua lại giữa các trang rồi bấm Quay lại, không có lỗi JavaScript.

Kiểm tra: `tests/student-nav.test.cjs`; chụp bản web xuất ở 390, 768, 1280, 1366, 1536, 1920 px, cả năm bầu trời, trong lớp học, bật "Giảm chuyển động", cửa sổ thấp. Chữ ngoài thẻ trắng vẫn đạt từ 4,5 : 1.

## Trang đăng nhập: nền tầng mây và ảnh 3D (08/12/2026)

Người dùng: "Áp dụng cho trang đăng nhập luôn đi và video này thì xóa luôn đi đổi thành ảnh 3d á cho toàn bộ trang đăng nhập nha".

- **Dùng chung** `components/login-layout.tsx` cho `/portal`, đường dẫn riêng của trường, tài khoản đã lưu, `/admin` và quên mật khẩu của quản lý tổng. Nền là bầu trời của trang chủ (`LoginSky`), thẻ trắng viền vàng.
- **Ảnh 3D**: Rồng Con, hai bạn học sinh và Trần Hưng Đạo trên thuyền rồng, giữa sóng, cọc gỗ và cổng thành Thăng Long. Hình khối dựng bằng mã, ánh sáng và chất liệu vẽ bằng Blender 4.5 (Cycles): da trong mờ, vàng ánh kim, sơn đỏ và mắt bóng. Không lấy ảnh có sẵn.
  - Bản dọc (1000 × 1360, 136 KB) cho máy tính và điện thoại xoay ngang. Lá cờ, thuyền và đầu rồng luôn nằm trọn bên trái đường chéo (`tallArt`); thẻ hẹp thì ảnh thu lại, phần trên nối thêm màu trời.
  - Bản ngang (1728 × 480, 74 KB) cho màn hẹp. Từ 520 px, tấm tên nằm trên ảnh; điện thoại dọc thì tên nằm ngay dưới ảnh, nút về trang chủ là nút tròn.
- **Tên trường dài** xuống dòng, không cắt.
- **Màn ngay trước khi vào tài khoản** (kiểm tra phiên, nối lại, đặt mật khẩu lần đầu, xác nhận hồ sơ): nội dung trên tấm trắng giữa bầu trời (`LoginWait`). Lần chờ ngắn chỉ vẽ mây sau 0,6 giây; trên máy chậm 4 lần, vào trang nhanh hơn khoảng 0,4 giây so với vẽ ngay.
- **Đã xóa**: ảnh bìa động (`FilmBackdrop`, 17 tệp `anh-bia-*`), `HeritageBackdrop`, `FlowingWaves`, `dang-nhap-thanh-luy.webp`.

## Vòng chặng, bản đồ, trang đăng nhập và nhạc nền (09/12/2026)

- Thanh "em đang ở bước nào" ở năm bước của chặng (`components/portal/SagaSteps.tsx`): vòng đỏ = bước đang làm, xanh có tích = đã xong, xám có khóa = chưa mở, nét đứt = tự chọn (chặng không có trận). Màn hẹp dưới 720 px: một dòng "Bước n/5 · tên bước", năm chấm, hai nút mũi tên.
- Video Rồng Con kể chuyện: câu hỏi hiện ở khung dưới video (khung video tối đi, có nhãn "CÂU HỎI n/N"), phím 1 – 3 chọn, Enter xem tiếp; chấm vàng trên thanh tiến độ là chỗ có câu hỏi (xanh khi đã trả lời); nút tốc độ x1 / x1,5 / x2 (phím S). Xem xong: ngôi sao bật lên.
- Bài quiz tổng: đồng hồ mm:ss của cả bài (đỏ khi còn dưới 1 phút), hàng chấm kết quả từng câu, chip tim / đúng / điểm. Xếp diễn biến: dòng thời gian bên trái, khay sự kiện bên phải (màn hẹp: khay ở dưới, ô trải hết bề ngang, "Lửa hiệu" và "Sai" cùng một hàng), lửa hiệu thắp khi ô đúng. Chuột kéo ngay; ngón tay vuốt là cuộn trang, giữ thẻ 0,22 giây thì thẻ nhấc lên (viền vàng, máy rung nhẹ nếu có) rồi kéo, kéo gần mép trên / dưới thì trang tự cuộn tới ô đang khuất. Kiểm thử trên điện thoại giả lập: `wt9_tmp/v65/s145_dt_that.cjs`, `s146_keo_ngon_tay.cjs`.
- Bản đồ: Rồng Con tự đi tới chặng kế khi bấm một lần, đứng trên ô chặng; nút dưới bản đồ là "Chặng trước" / "Chặng sau". Ô chặng sát mép trên bản đồ (chặng 1 trên điện thoại) thì bóng "HỌC TIẾP · Bấm ô chặng để vào" và "BẤM Ô CHẶNG ĐỂ VÀO" hiện ngay dưới nhãn chặng, vì khung bản đồ cắt phần tràn ra ngoài (`tipFits`, `kidTipFits` trong `SagaHome.tsx`).
- Trang đăng nhập: thuyền rồng kiểu đất nặn do người dùng gửi ghép vào nền 3D Blender có kinh thành Thăng Long (`wt9_tmp/r1210/ghep_thuyen.py`, nền và lớp sóng trước vẽ từ `wt9_tmp/r1209/canh.cjs` với `CHI=song,coc,may,nui,thanh` và `TRUOC=1`).
- Trang chủ: nút nhạc nền tròn đỏ góc dưới bên trái (`MusicButton`), bản "Hào khí Đông A" tự soạn (`wt9_tmp/r1210/nhac/soan_nhac.py`, nén AAC bằng ffmpeg; từ tối 09/12/2026 nén ở mức 0,32 bản gốc vì iPhone không cho trang chỉnh âm lượng). Từ 22/12/2026 vào trang là nhạc tự bật (lần đầu phát ở lần bấm chuột / chạm / gõ phím đầu tiên trên trang vì trình duyệt chặn tiếng tự phát); bấm nút là tắt trong lần xem đó. Từ 23/12/2026 nhạc là của mọi trang công khai (trang chủ, trang đăng nhập, Điều khoản sử dụng, Câu hỏi thường gặp, Thông tin hình ảnh; `components/site-music.tsx`), chạy liền khi chuyển giữa các trang đó; vào trang học sinh / giáo viên / quản trị thì nhạc dừng – trang học sinh vẫn không có nhạc nền. Video giới thiệu của trang chủ đã xóa hẳn cùng ngày (người dùng: "ồn ào quá"). Màn chào "Vào trang" (`MusicGate`, 23/12/2026 lần 2) đã bỏ ngày 26/12/2026 theo ý người dùng ("Lúc nào cũng bật chứ không phải vậy"); máy nào cần vào là có nhạc ngay thì cho phép trên trình duyệt (Chrome: Cài đặt trang web → Âm thanh → Cho phép; Edge: Phát tự động phương tiện truyền thông → Cho phép → Thêm trang web).
- Sửa trên điện thoại (tối 09/12/2026, người dùng: "sửa này trên điện thoại đi"), kiểm bằng thao tác chạm thật ở 390 × 844 và 360 × 640:
  - react-native-web bỏ qua `hitSlop`: chấm thanh bước 34 × 44, đoạn thanh tiến độ video cao 44, nút Trợ giúp quiz cao 44, điểm trên bản đồ câu chỉ vị trí 44.
  - Bóng "HỌC TIẾP" / "BẤM Ô CHẶNG ĐỂ VÀO" bấm được (trước đó chạm vào bóng không có gì xảy ra); Rồng Con và phần trống quanh bóng không chặn ô chặng bên dưới.
  - Màn cảm ứng không hiện lời nhắc phím (bản đồ, câu cá); `TOUCH` trong `SagaKit.tsx`.
  - Bản đọc: bấm Trang sau khi đang ở cuối trang thì trang mới hiện từ đầu; câu hỏi và lời giải của video cuộn vừa đủ thấy; quiz tổng: bấm Câu tiếp ở lời giải cuối trang thì đồng hồ và câu mới hiện ở đầu màn (`reveal`).
  - Nút nhạc: iPhone tắt được (giảm âm lượng đếm 20 nhịp rồi dừng, không chờ âm lượng về 0); nhạc đã bật lần trước phát lại từ lần chạm đầu tiên (ngón tay tính lúc nhấc lên).
- Sửa trên điện thoại, đợt 2 (khuya 09/12/2026, người dùng: "tiếp tục"), kiểm bằng thao tác chạm thật ở 390 × 844 và 360 × 640:
  - Bản đồ: Rồng Con không còn che băng chữ vẽ sẵn ở mép trên bản đồ ("KHÁNG CHIẾN LẦN 1 · 1258"). `BANNER_BOTTOM` trong `SagaHome.tsx` ghi chỗ băng kết thúc (phần 1 0,095, phần 2 0,065, phần 3 0,09 chiều cao bản đồ); ô chặng sát băng thì Rồng Con đứng cạnh ô, bên ít đè hòm báu, ô / nhãn chặng khác và tượng cấp bậc hơn (đã bỏ ngày 10/12/2026, xem mục dưới). Bóng "BẤM Ô CHẶNG ĐỂ VÀO" không bị nhãn chặng bên cạnh che.
  - Thanh đầu: tim có vùng chạm 41 × 44, ảnh đại diện 44 × 44. Bảng điều khiển: hòm chuỗi ngày 44 × 44, "Xem lớp học →" cao 44. Khóa học: ô tìm lớp phủ hết khung trắng, nút lọc cao 44 (nút Tin nhắn riêng bỏ ngày 13/12/2026).
  - Trận đánh: nút Đánh / Tuyệt kỹ không nhắc phím J / phím cách trên màn cảm ứng (`KEY_HINT`).
  - Nút "tiếp" ở cuối trang thì phần mới hiện từ đầu, ngay dưới thanh đầu: Thách đấu (Câu tiếp), Khắc ấn Binh thư (Thẻ tiếp theo; úp thẻ để đố thì thấy Rồng Con và câu điền; màn hoàn thành), Thi cùng lớp (câu mới và bảng kết quả thầy cô chuyển tới).

## Bản đồ: Rồng Con giữa ô, phím cách mở bảng chặng (10/12/2026)

Người dùng: "nó bị quay lại khi xong chặng đang nằm ngoài nè quá xấu", "Space là hiện bảng thông tin ở đâu khi mình tới đó". Kiểm bằng `wt9_tmp/v65/s158_rong_con_tren_o.cjs` ở 390, 360, 962 và 1366 px.

- Rồng Con luôn đứng giữa ô chặng, không đứng cạnh ô nữa (bỏ `besideAt`). Ô sát băng chữ ở mép trên bản đồ thì Rồng Con nhấc thấp hơn để đầu không che chữ, thấp nhất là đứng thẳng trên vạch (`liftAt`). Bản đồ hẹp thì Rồng Con nhỏ theo bản đồ (15 % bề ngang, ít nhất 50 px); từ lượt rà sau đó cùng ngày, bản đồ trên điện thoại rộng ít nhất 460 px nên Rồng Con gần như luôn giữ cỡ thường (xem mục dưới).
- Phím cách như Enter: mở bảng chặng nơi Rồng Con đang đứng, không đi tiếp. Rồng Con đang đi thì tới nơi mới mở; đứng giữa hai chặng thì đi tới chặng đã mở gần nhất rồi mở. Đi tiếp bằng → / ↓ hoặc nút "Chặng sau".
- Xong chặng quay lại bản đồ: Rồng Con tự đi từ chặng vừa xong tới chặng học tiếp (`SUU_POS` nhớ cả chặng học tiếp lúc lưu vị trí). Chặng học tiếp đổi lúc bản đồ đang mở cũng vậy.
- Lời nhắc trên máy tính: "Phím → / ←: tới chặng sau / chặng trước · Phím cách hoặc Enter: mở chặng Rồng Con đang đứng".

## Trang chủ: khu trưng bày là sân khấu vinh danh (10/12/2026)

Người dùng: "Đổi background này đi, tôi muốn nó đồng nhất và có hiệu ứng giống kiểu hoa hậu á, tôn vinh, bỏ màu xanh lá cây". Kiểm bằng `wt9_tmp/v65/s159_trang_chu_vinh_danh.cjs` ở 1366, 962 và 390 px.

- Khu "Bậc danh hiệu / Nhân vật thời Trần" (`TranShowcase` trong `components/home-hall.tsx`) là sân khấu vinh danh sáng một gam xanh trời (`STAGE`: trên #2f7fc4, giữa #5aa8de, sàn #aedcf4; từ tối 10/12/2026, người dùng chê bản xanh đêm #0e2a47 "vẫn còn tối quá"). Thẻ tranh danh hiệu, sân khấu nhân vật và khay chọn cùng gam này; chữ nằm trên tấm trắng viền vàng, ánh sáng của sân khấu là ánh trắng (vàng trong suốt trên nền xanh ngả màu rêu) và có chùm tia hào quang xoay chậm sau thẻ được vinh danh (`Rays`). Đã bỏ nền tán cây xanh lá chuyển màu và nền riêng của từng nhân vật; không đưa lại nền tối hay xanh lá.
- Hiệu ứng sân khấu (`StageLights`):
  - hai đèn rọi quét chậm từ hai góc trên;
  - vũng sáng vàng ở sàn;
  - đốm sao lấp lánh quanh mép;
  - kim tuyến vàng rơi chậm.
- Hiệu ứng quanh người hoặc bậc được vinh danh (`Honor`):
  - đèn chiếu từ trên xuống;
  - vầng sáng vàng nhịp nhàng quanh thẻ;
  - sao lấp lánh ở mép thẻ.
- Trong sân khấu nhân vật có thêm một luồng đèn, vũng sáng dưới chân và trống đồng mờ phía sau. Ruy-băng tên có vệt sáng lướt qua.
- Mọi hiệu ứng lặp dùng `Loop` và chỉ chạy khi khu này nằm trong màn hình. Bật giảm chuyển động thì tất cả đứng yên và không có kim tuyến.
- Độ tương phản: chữ kem trên nền khoảng 13 : 1, chữ vàng khoảng 9 : 1.

### Hiệu ứng sân khấu theo sức máy (10/12/2026, người dùng: "tiếp tục")

Đo trên Chrome chạy ẩn, màn 1366 × 650, khi khu "Bậc danh hiệu" nằm trong màn hình. Kịch bản: `wt9_tmp/v65/s160_gia_san_khau.cjs` (đo cả khu), `s161_gia_tung_hieu_ung.cjs` (tách từng hiệu ứng), `s162_luong_chinh.cjs` (luồng chính).

| Máy | Trước | Sau |
|---|---|---|
| Không có card đồ họa (vẽ bằng CPU, 2 nhân) | 54–59 khung hình mỗi giây, CPU 240–280 % | sân khấu đứng yên, CPU 80–82 % |
| Card đồ họa thật | 70–78 khung hình mỗi giây, CPU 180–240 % | 20–25 khung hình mỗi giây, bằng lúc dừng hẳn khu này; CPU 100–135 % |

- Không hiệu ứng nào nặng riêng. Chỉ cần còn một hiệu ứng chạy là trình duyệt phải ghép lại khung hình. Trên máy vẽ bằng CPU, chỉ 12 đốm sao nhỏ cũng làm CPU tăng khoảng 60 %. Luồng chính của trang không phải làm thêm việc.
- Máy tính không có card đồ họa (mức chuyển động của nền mây dưới 2, `useDecorGear` trong `CloudSky.tsx`): sân khấu đứng yên như khi bật giảm chuyển động. Đèn rọi chiếu chéo, vầng sáng và đốm sao vẫn hiện; không có kim tuyến. Kết quả dò card có ngay khi dò xong, khoảng 2,5 giây sau khi mở trang.
- Máy khác (card khỏe, điện thoại): mọi hiệu ứng của sân khấu đi qua `StageLoop` và đổi hình cùng nhịp 50 ms (`Loop` có `sync`: mỗi lần đổi hình rơi đúng lưới 50 ms của trang). Mốc nhịp của mây nền cũng rơi đúng lưới (bội số 200 ms), nên mây và sân khấu đổi hình trong cùng một khung.
- Bản đồ học sinh: ô sát dải chữ mà Rồng Con đứng thẳng trên vạch vẫn chạm dải (Bình Than trên màn 390 và 360 px) thì Rồng Con đứng thấp hơn vạch, tối đa một phần tư ô, chân vẫn trên ô (`liftAt`). Đo lại bằng `s158`: đầu cách mép dưới dải 2 px.

## Rà mọi cỡ màn: khu trưng bày và bản đồ lộ trình (10/12/2026, lần "tiếp tục" thứ hai)

Rà trang chủ, ba trang công khai và khu trưng bày ở 320–1920 px (`wt9_tmp/v65/s163_trang_chu_cac_co.cjs`, `s164_trang_cong_khai_ra_soat.cjs`): không trang nào tràn ngang, không chữ nào bị cắt. Rà bản đồ lộ trình ở 11 cỡ màn 360, 390, 430, 600, 768, 962, 1024, 1280, 1366, 1536, 1920 px (`s165_ban_do_chong_lan.cjs`: đo chỗ ô chặng, nhãn chặng, hòm báu, nhân vật danh hiệu và ổ khóa đè nhau, và mép bản đồ bị khung cắt).

| | Trước | Sau |
|---|---|---|
| Mép phải bản đồ bị khung cắt | 6 px ở mọi bản đồ không cuộn ngang | 0 px |
| Dòng báo chồng lấn | 84 dòng, đều ở màn 768 px trở xuống | 0 |
| Vị trí hòm và nhân vật ở 1024–1920 px | | không đổi (`s166_vi_tri.cjs`); ở 962 px nhân vật "Học trò chăm chỉ" dời khoảng 12 px |

- Khu trưng bày: ô đang chọn trong khay chỉ phóng to khung ảnh (trước phóng cả ô nên tên và chấm thấp hơn ô bên cạnh 2–3 px); nhãn tên giãn bằng nhãn cao nhất trong hàng, tên một dòng và hai dòng có chấm thẳng hàng.
- Nút "Phóng to bản đồ" ở trang chủ và "Về đầu trang" ở chân trang cao 44 px.
- Bản đồ vẽ theo bề rộng bên trong viền khung (`FRAME_EDGE` = 3 px mỗi bên). Trước đó vẽ theo bề rộng ngoài nên mép phải mất 6 px (ổ khóa của nhân vật sát mép phải bị cắt nửa ở 768 px).
- Hòm báu và nhân vật danh hiệu đặt qua `freeSpot` (`frontend/lib/map-spots.ts`). Chỗ ghi sẵn còn trống thì giữ nguyên. Đè ô chặng (cả vòng sáng), nhãn chặng (đủ số dòng của tên), dải tên phần, khung chú thích "Quân Đại Việt / Quân …" (`PAINTED`) hay hòm khác thì dời tới chỗ trống gần nhất; mỗi vòng thử các điểm cách nhau khoảng 6 px. Không còn chỗ trống thì chọn chỗ đè ít nhất, ô chặng nặng gấp 2, hòm báu gấp 3.
- Hòm giữa hai chặng chỉ dời trong tầm `min(72, 0,45 × đoạn nối hai chặng)`, để vạch cong đi qua hòm không vòng ra ngoài chặng. Nhân vật danh hiệu dời tối đa 180 px, tính cả nhãn dưới chân.
- Phần 2 (bản đồ dọc) trên khung hẹp hơn 440 px vẽ rộng 460 px và cuộn ngang, giống Phần 1, 3 vẽ 560 px. Ở bề rộng 320–390 px của điện thoại, sáu ô, sáu nhãn và sáu hòm không đủ chỗ: thử trước ngoài trình duyệt thì có hòm phải dời 120–190 px mới hết đè, nhân vật "Học trò giỏi" không có chỗ nào trống. Từ 460 px trở lên thì hết đè. Bản đồ tự cuộn tới chỗ Rồng Con đứng như ở Phần 1, 3.
- Bóng nhắc "BẤM Ô CHẶNG ĐỂ VÀO" trên đầu Rồng Con, và bóng "HỌC TIẾP / BẮT ĐẦU" trên ô đang học, nếu vướng ô hay nhãn của chặng khác thì lật xuống dưới nhãn của ô mình (`tipClear`). Trước đó trên điện thoại, bóng của Rồng Con đứng ở Tây Kết che nhãn "4. Hàm Tử".
- Đã kiểm:
  - `s158` ở 9 cỡ (360, 390, 430, 768, 962, 1024, 1280, 1366, 1920 px): Rồng Con đứng giữa ô, phím cách mở bảng, xong chặng tự đi tiếp. 0 lỗi.
  - `dbg167.cjs`: ảnh cận hai đầu bản đồ cuộn ngang.
  - 255 kiểm thử của trang web.

## Cột "Mục học tập" kiểu bình minh, thanh bước gọn (12/12/2026)

- Cột "MỤC HỌC TẬP" bên trái (`StudentWorkspace.tsx`; người dùng: "Đổi chỗ này cho màu sáng sủa đi và hiệu ứng khác với background tổng … na ná giống background tổng cũng ok"): nền `SIDE_BG` xanh trời nhạt → trắng → kem; `DawnGlow` = ba vầng sáng xanh trời / vàng / hồng đào trôi chậm (11 – 13 giây, `Loop`) và một dải nắng quét dọc 9 giây (kiểu nền aurora); vùng sáng tràn xuống dưới mục cuối rồi mờ dần nhờ mặt nạ `GLOW_FADE`. Tiêu đề trên tấm vàng nhạt, chữ `K.goldInk`; mục thường nền trắng, mục đang chọn có vệt ánh vàng lướt qua mỗi 6 giây. Máy yếu (`useDecorGear('student') < 2`) hoặc giảm chuyển động thì đứng yên. Không dùng `backdropFilter`; không đưa lại nền xanh tán cây. Tham khảo: nền aurora (vầng màu mờ trôi chậm 8 – 12 giây, tắt khi giảm chuyển động) và mục đang chọn rõ mà không gây rối mắt.
- Thanh bước của chặng gọn kiểu trang khóa học Moodle (eLearning VLU): xem `docs/HANH_TRINH_DONG_A.md` mục 18.
- Đã kiểm: `wt9_tmp/v65/s205_cot_binh_minh.cjs` (Chrome có card: 5 hiệu ứng + vệt ánh, 0,27 – 0,34 ms mỗi khung; Chrome không card: đứng yên), `s205b_khung.cjs` (6 khung hình), `s204_bon_buoc.cjs` ở 1366 và 390 px.
