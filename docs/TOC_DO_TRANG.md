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

- `frontend/public/index.html` là mẫu HTML của Expo: giữ `%LANG_ISO_CODE%`, `%WEB_TITLE%`, `#root` và kiểu `expo-reset`; khi export Expo chèn mã, biểu tượng trang, màu chủ đề vào. Mẫu có **màn chờ** chỉ bằng HTML / CSS nên hiện ngay khi trang về (khoảng 0,04 giây): nền trời như `CloudSky` (bậc đầu `SKIES[0]` của `lib/cloud-sky.ts`), hai dải mây viền vàng, tiêu đề "Hào Khí Đông A" giống tiêu đề bìa trang chủ (xem mục dưới), ô "Đang tải…".
- Đoạn mã ES5 cuối trang bỏ màn chờ khi `#root` có chữ (ứng dụng đã vẽ): mờ dần 0,25 giây ngay lúc đó – khung hình đầu tiên có nội dung cũng là khung đầu của hiệu ứng mờ, nên không lộ khung trống. Không chờ thêm khung hình (`requestAnimationFrame`): không cần. Bản đầu có chờ 2 khung; quay phim với CPU chậm 4 lần thì cả hai cách đều đổi sang trang khoảng 0,3–0,7 giây sau khi có chữ (máy còn bận vẽ trang). Mốc gỡ hẳn khối màn chờ khỏi trang có lúc muộn gần 2 giây vì lệnh hẹn giờ phải chờ máy rảnh, nhưng lúc đó màn chờ đã trong suốt, không che gì (ghi sửa ngày 11/12/2026: trước đây ghi nhầm là màn chờ che trang gần 2 giây). Quá 20 giây chưa xong thì đổi thành "Mạng hơi chậm, em chờ chút nhé…" kèm nút "Tải lại trang". Màn chờ không chặn chuột / chạm (`pointer-events: none`); tắt JavaScript thì ẩn (`<noscript><style>`); bật giảm chuyển động thì vòng xoay đứng yên. CSS chỉ dùng thứ Chrome 80 / Safari 14.1 hiểu (không `inset`, không `gap` của flex).
- Đo bằng Chrome riêng (`wt9_tmp/v65/s178_ab_may.cjs`), trang đăng nhập, trung vị lúc hiện nút Đăng nhập: có card đồ họa 1,22 giây có màn chờ so với 1,15 giây không có; tắt đồ họa (như máy yếu) 1,17 so với 1,08 giây. Màn chờ hiện từ 0,04 giây thay cho màn trắng. Trên trang thật, lần đầu vào: màn chờ hiện sau 0,2 giây (CPU chậm 4 lần: 0,3–0,6 giây) thay cho màn trắng tới lúc trang hiện (2–4 giây; CPU chậm 4 lần: 6–9 giây), đo bằng `s179_tai_that_man_cho.cjs`; quay chuyển cảnh bằng `s180_phim_chuyen.cjs` (không có khung trắng). Riêng Chrome SwiftShader của bộ thử `wt9_tmp/v65` thì chậm hẳn (3–6 giây); máy thật không vẽ bằng cách đó. Kịch bản trong bộ thử nên chờ `#donga-splash` biến mất thay vì đợi cố định.
- **Không tải trước phông bằng `<link rel="preload">`.** Đã thử: lợi khoảng 0,2–0,4 giây, nhưng máy chủ / bộ nhớ đệm không cho dùng lại thì phông tải hai lần, và trên mạng chỉ có HTTP/1.1 (một số proxy ở trường) tám phông chiếm hết sáu kết nối làm mã chính chậm hơn.
- Sửa màn chờ thì giữ nhẹ: không ảnh tải về, không bóng mờ lớn, không thêm hoạt ảnh. Ngoại lệ duy nhất là vệt ánh kim của tiêu đề (11/12/2026, người dùng yêu cầu, mục dưới): lớp riêng, chỉ đổi `transform`, giảm chuyển động thì ẩn. Sửa xong chạy `node --test tests/old-browser.test.cjs` và đo lại bằng `s178_ab_may.cjs` (`LOAI=card` và `LOAI=yeu`).
- Kiểu của màn chờ bỏ luôn lề 8 px mặc định của `body` (`body { margin: 0; }`). Trước đó lề này chỉ mất khi mã của react-native-web chạy, nên trang nào cũng xê dịch một lần (chỉ số 0,006) lúc mã chạy.

## Lần đầu mở trang: tiêu đề màn chờ như tiêu đề bìa (11/12/2026)

Người dùng gửi ảnh màn chờ (chữ "Hào Khí" phông hệ thống, "Đông A" nghiêng kiểu Georgia) và ảnh tiêu đề bìa trang chủ: "lúc load trang … chữ hiện giống như ảnh bìa, có hiệu ứng giống ảnh 2, phong cách chữ cũng vậy". Màn chờ hiện trước khi có mã và phông chữ, nên không dùng lại được `hero-title.web.tsx` (Manrope tải sau, hiệu ứng kim loại lỏng là WebGL chạy sau khi có mã).

- Tiêu đề là **hình vector viết sẵn trong `public/index.html`**, sinh bằng `node frontend/scripts/build-splash-title.cjs` (cần `fontkit`, có trong `backend/node_modules`):
  - "Hào Khí" là nét chữ thật của Manrope ExtraBold (`FONT.heavy`), cỡ 96, giãn chữ −3,6 như tiêu đề bìa ở màn rộng.
  - "Đông A" là nét logo của `constants/brand.ts` (`BRAND_CORE_INK`, `BRAND_SWASH`), cao 106. Nét gốc dò theo điểm ảnh dài 14,6 KB, làm gọn còn 3,1 KB (sai lệch ≤ 0,4 px khi hiện).
  - Vị trí đo trên trang chủ 1366 px (`wt9_tmp/v65/s198_do_tieu_de_bia.cjs`): logo cách đầu chữ 353,14, chân chữ "Hào Khí" thấp hơn đỉnh logo 93,53.
  - Màu đo trên 4 khung hình của tiêu đề bìa (`s198_do_tieu_de_bia.cjs`): "Hào Khí" mực gần đen (#110802) có quầng trắng và đường kem dưới chân nét; logo đỏ son tối ở mép trên, sáng dần xuống phần dưới nét, mép dưới hơi hồng, nét cong chữ A đỏ thẫm.
  - Cả khối là một hình có nhãn `aria-label="Hào Khí Đông A"`; co theo bề ngang, tối đa 766 px để chữ cùng cỡ tiêu đề bìa ở màn 1366 px; điện thoại 320–390 px vẫn một dòng.
  - **Đổi phông, logo hoặc chữ tiêu đề thì chạy lại script**; không sửa tay khối giữa hai dòng chú thích `dsp-title`. Chạy lại khi không đổi gì cho ra đúng tệp cũ.
- **Ánh kim** thay hiệu ứng kim loại lỏng (WebGL) của bìa, vốn chỉ chạy được khi đã có mã: các mảng ánh đồng ở nửa dưới nét "Hào Khí" (dồn nhiều ở "Hào" như bìa), vệt bóng hồng ở phần dưới nét logo và trong đỉnh chữ A. Ba nhóm trôi qua lại, mỗi nhóm 4,6–6,4 giây một lượt, nên ánh sáng đổi chỗ trong nét chữ như mặt kim loại. Lớp này là thẻ svg riêng (`.dsp-sheen`, `will-change: transform`), chỉ đổi `transform`, không vẽ lại quầng sáng. Bật giảm chuyển động thì các mảng đứng yên, vẫn thấy ánh kim.
- Bản đầu cùng ngày (cc57a96) chỉ có một vệt sáng hẹp lướt qua mỗi 3,4 giây: trên màn thường (DPR 1) khó thấy. Chữ khi đó lại tô ngược với bìa (sáng ở trên, tối ở dưới) và nhỏ hơn bìa 11 %. Bản đầu được thay sau khi so từng khung với tiêu đề bìa.
- Đo, CPU chậm 4 lần, không bộ nhớ đệm, trang chủ của bản build, xen kẽ bản cũ (chữ phông hệ thống) / mới 5–6 lần mỗi bản (`s200_ab_man_cho.cjs`), trung vị:

  | Máy | Chữ đầu của ứng dụng (cũ → mới) | Gỡ màn chờ (cũ → mới) |
  |---|---|---|
  | Không card, 2 nhân CPU yếu (`LOAI=yeu NHAN=300`) | 1569 → 1607 ms | 1965 → 1922 ms |
  | Có card đồ họa, máy đang bận (từng lượt dao động 4,4–8,6 giây) | 3916 → 4670 ms, đo lại 5478 → 5162 ms | 5962 → 6499 ms, đo lại 7226 → 6929 ms |

  Chênh lệch nằm trong mức dao động giữa các lần đo (bản vệt sáng trước đó: 2672 → 2649 ms có card, 1498 → 1518 ms không card).
- Lúc màn chờ đứng (mở thẳng tệp, không có mã ứng dụng):
  - Luồng chính, nơi chạy mã của trang, gần như không đổi (`s201_cpu_man_cho.cjs`, 6 giây): bản mới bận 17–20 ms có card, 6–8 ms không card; bản chữ phông hệ thống 24–29 ms và 9–20 ms.
  - CPU của cả Chrome (`s203_gia_man_cho.cjs`, tính trên một nhân): không card thì 38–47 % khi ánh kim trôi, ngang vệt sáng cũ (37–48 %); chữ không hiệu ứng là 26–28 %. Có card và màn 144 Hz thì ánh kim tốn thêm khoảng 0,4 nhân, ở luồng vẽ và card đồ họa.
- `index.html` từ 8,5 KB lên 19,3 KB; khi gửi qua mạng (nén gzip) từ 3,3 KB lên 6,7 KB, rất nhỏ so với 1,2 MB mã. Kiểm thử chặn tệp quá 24 KB.
- Kiểm thử `tests/old-browser.test.cjs` ("tiêu đề màn chờ…") kiểm:
  - có nhãn; không thẻ `text`, ảnh hay địa chỉ ngoài; mọi `url(#…)` có chỗ khai báo;
  - hai thẻ svg cùng khung;
  - mỗi nhóm ánh kim có hoạt ảnh riêng và chỉ đổi `transform`;
  - giảm chuyển động thì đứng yên;
  - tiêu đề tối đa 766 px.
- Chụp thử: `s199_man_cho_tieu_de.cjs` mở thẳng tệp (`W`, `H`, `DPR`, `GIAM=1` cho giảm chuyển động); `s202_man_cho_that.cjs` chụp trên trang thật, chặn gói mã để màn chờ đứng lại.

## Lần đầu mở trang: khung đầu trang chủ không nhảy (11/12/2026)

Quay phim lúc màn chờ nhường chỗ cho trang chủ thì thấy: trang vừa hiện, tranh Hoàng thành vẽ to đè lên tiêu đề "Hào Khí Đông A" và lời giới thiệu, rồi mới co lại, tụt xuống dưới chữ. Đo bằng Layout Instability API (`wt9_tmp/v65/s181_dich_chuyen.cjs`): chỉ số xê dịch bố cục (CLS) của trang chủ là 0,10 trên màn 1366 px, đúng ngưỡng bị coi là kém. Trang đăng nhập, Điều khoản, Câu hỏi thường gặp và trang chủ trên điện thoại không bị (màn hẹp không dùng số đo này).

- Lý do: `HeroSection` (`components/home.tsx`) tính cỡ Hoàng thành theo chỗ trống giữa đáy phần chữ và sân. Đáy phần chữ lấy từ `onLayout`, mà react-native-web chỉ báo `onLayout` sau khi trang đã vẽ (ResizeObserver rồi `setTimeout`). Lần vẽ đầu chưa có số đo nên chỗ trống là "vô hạn", tranh vẽ ở cỡ lớn nhất. Máy bận dựng trang thì số đo tới muộn: CPU chậm 4 lần thì tranh đè chữ gần 2 giây.
- Cách sửa: trên web, `useLayoutEffect` đọc `offsetHeight` của khung và `offsetTop + offsetHeight` của phần chữ ngay sau khi React dựng xong, trước lần vẽ đầu; đặt lại `box` ở đây thì React vẽ lại ngay trong cùng lượt, nên trình duyệt vẽ lần đầu đã đúng cỡ. `onLayout` vẫn giữ để theo kịp khi đổi cỡ cửa sổ. Cách này giống `CloudSky` ("đo ngay lần đầu").
- Kết quả (Chrome có card đồ họa, CPU chậm 4 lần, quay phim xen kẽ bản cũ / bản mới bằng `s183_phim_ab.cjs`, phân tích bằng `s183_phan_tich.py`): trang hiện ra trung vị 3,06 giây ở bản cũ, 3,14 giây ở bản mới; trang đứng yên ở hình cuối lúc 4,85 giây ở bản cũ, 3,36 giây ở bản mới. CLS trang chủ còn 0 ở 1366 px và 390 px. Bố cục cuối giữ nguyên như trước.
- Khối mới ở màn đầu mà cỡ hay vị trí phụ thuộc số đo thì cũng đo trong `useLayoutEffect` (chỉ web), không để lần vẽ đầu dùng giá trị tạm. Đo lại bằng `s181_dich_chuyen.cjs` (`TRANG=home,portal,dieu-khoan`, `CPU=4`, `CO=dt` cho điện thoại): phải ra 0.

## Mở các mục của học sinh: không xê dịch bố cục (11/12/2026)

Đo cùng cách (`wt9_tmp/v65/s184_dich_chuyen_hs.cjs`: đăng nhập học sinh, tải lại từng mục, Chrome có card, CPU chậm 4 lần, 1366 × 657 và 390 × 844). Bốn mục xê dịch nhiều, đã sửa:

| Mục | Trước | Sau | Lý do và cách sửa |
|---|---|---|---|
| Hồ sơ | 0,28 | 0,04 | Lúc chờ dữ liệu `SagaPage` rộng mặc định 1120 px, tải xong rộng 1180 px: cả trang và nền mây xê dịch. Hai lúc dùng chung `PROFILE_MAX`. |
| Tin nhắn | 0,13 | 0 | Vòng quay nằm riêng phía trên danh sách rồi biến mất (danh sách nhảy lên 64 px), lúc đang tải còn hiện "Chưa có tin nhắn nào.". Vòng quay nằm trong khung danh sách, cao bằng ô hộp thư trống, và không giữ chân trang (hộp thư thường ngắn: giữ rồi thả thì chân trang nhảy lên). |
| Trợ giúp | 0,10 | 0,05 | Dòng "Không thấy câu trả lời?" hiện ngay dưới vòng quay rồi bị danh sách hướng dẫn đẩy xuống. Dòng này hiện cùng lúc với danh sách (cả trang Trợ giúp của giáo viên, quản trị trường). |
| Khóa học | 0,08 | 0 | Tranh lớp học cắt cho vừa màn theo `onLayout` nên lần vẽ đầu còn nguyên khổ, lời chào ở dưới mép màn rồi nhảy lên. Đo khung cuộn và bề ngang tranh trong `useLayoutEffect`. |

Các mục khác còn 0,01–0,06 (dưới ngưỡng "tốt" 0,1): chủ yếu dải mây của chân trang ló ở đáy màn khi trang còn ngắn rồi bị nội dung đẩy xuống, và cụm chỉ số trên thanh đầu rộng thêm 8 px khi số vàng về. Đây là cách chân trang được thiết kế (trang ngắn thì thấy chân trang) nên để nguyên. Trên điện thoại các mục đều dưới 0,035.

Viết màn mới cho học sinh: lúc chờ dữ liệu giữ cùng bề rộng (`max`) và cùng chỗ với lúc đã tải; vòng quay đặt đúng chỗ nội dung sẽ hiện, không đặt riêng rồi biến mất; chữ phụ ở cuối danh sách hiện cùng danh sách. Kiểm thử ở `tests/student-nav.test.cjs`.

## Trang đăng nhập: nút "Đăng nhập bằng Google" không làm khung nhảy (11/12/2026)

Sau hai lần sửa trên, trang đăng nhập (`/portal`, đường dẫn riêng của trường, `/admin`) còn nhảy 0,005 mỗi lần mở. Đo trên trang thật (`wt9_tmp/v65/s188_nut_google_chitiet.cjs` ghi vị trí từng phần tử Google chèn vào, mỗi khung hình) thì thấy Google vẽ nút hai lần:

1. Nút tạm vẽ ngay trong trang, cao 32 px, rộng theo chữ (202 px với phông của máy).
2. Khi iframe nút thật tải về, Google chèn iframe **xuống dưới** nút tạm (iframe cao 44 px, lề âm 6 px nên chiếm 32 px), đồng thời nới nút tạm ra 209 px. Trong đúng một khung hình khung nút cao 64 px: cả khung đăng nhập (căn giữa theo chiều dọc) bị đẩy lên 10 px.
3. Khung hình sau Google bỏ nút tạm, khung nút về 44 px, khung đăng nhập về chỗ cũ.

Cách sửa (`components/google-sign-in.tsx`), thử trước ngay trên trang thật bằng cách chèn CSS và vá thư viện Google khi tải (`s189_thu_css_google.cjs`, `KIEU`, `RONG`):

| Cách | Xê dịch |
|---|---|
| Như cũ (`minHeight: 44`) | 0,0051 (khung đăng nhập nhảy 10 px rồi về) |
| Khung cao đúng 44 px | 0,0004 (khung đăng nhập yên, nhưng nút tạm nhảy 16 px, iframe nhảy theo) |
| Khung 44 px, nút tạm và iframe chồng trong một ô lưới | 0,00003 (chỉ còn bề ngang nút 202 → 209 px) |
| Thêm `width: 240` cho `renderButton` | **0**, ở cả `/portal`, `/admin`, máy tính và điện thoại 320 / 360 px |

- Khung nút cao đúng 44 px (`height`, không phải `minHeight`): những gì Google chèn thêm không đẩy được phần còn lại của trang.
- CSS `[data-google-host] > div { display: grid } … > * { grid-area: 1 / 1 }` (chèn một lần, trước khi Google vẽ): nút tạm và iframe nằm chồng trong cùng một ô, nên iframe hiện đúng chỗ của nút thật ngay khi được chèn, khung của Google luôn cao 32 px. Iframe vẽ sau nên nằm trên; lúc chưa tải xong iframe trong suốt, vẫn thấy nút tạm.
- `width: 240`: Google vẽ cả nút tạm và nút thật cùng bề rộng (iframe 260 px gồm viền sáng 10 px mỗi bên), nên nút không rộng ra lúc thay. Ở màn 320 px nút rộng bằng nút Đăng nhập, vẫn nằm gọn trong khung.
- Không đặt `overflow: hidden` cho khung nút: iframe tràn ra 10 px mỗi bên và 6 px trên dưới để vẽ viền sáng khi rê chuột / bấm Tab; cắt đi thì mất viền này.
- Chụp ảnh nút Google bằng Chrome headless phải dùng `deviceScaleFactor: 1`: ở mật độ điểm ảnh 2 ảnh chụp chỉ hiện góc trên bên trái của iframe phóng to (lỗi khi chụp, trang thật không bị).
- Đo lại: `MSYS_NO_PATHCONV=1 BASE=https://datn-2026-indol.vercel.app TRANG=portal,admin CPU=4 node s181_dich_chuyen.cjs` phải ra 0. Bản chạy cục bộ không có `EXPO_PUBLIC_GOOGLE_CLIENT_ID` nên không có nút Google, phải đo trên trang thật. Kiểm thử ở `tests/home-hall.test.cjs`.

## Trang giáo viên và quản trị: không xê dịch, cuộn tới được mọi chỗ (11/12/2026)

Đo như trang học sinh (`wt9_tmp/v65/s192_dich_chuyen_qt.cjs`: `VAI=gv|qtt|qtg` là giáo viên, quản trị trường, quản trị tổng; tải lại từng mục, Chrome có card, CPU chậm 4 lần, 1366 × 657 và `CO=dt` 390 × 844; `MIN` là ngưỡng in từng lần xê dịch). Các mục đã sửa:

| Mục | Trước (máy tính / điện thoại) | Sau | Lý do và cách sửa |
|---|---|---|---|
| Quản trị trường · Trường và năm học | 0,067 / 0,107 | 0 / 0 | Thẻ thông tin trường về sau bảng năm học, đẩy bảng xuống 196 px. Một vòng quay "Đang tải thông tin trường…" tới khi có cả thông tin trường và năm học. |
| Quản trị trường · Lớp học | 0,011 / 0,042 | 0 / 0 | Lúc năm học chưa về, trang báo tạm "Chưa có năm học nào" (cao 60 px) rồi biến mất, nút "Xuất PDF" hiện ra sau. Nay chờ năm học (`yearsLoading`), vòng quay đứng sẵn chỗ bảng lớp, nút Xuất PDF luôn có mặt và tắt khi chưa có năm học. |
| Quản trị trường · Phân công giáo viên | 0,031 / 0,055 | 0 / 0 | Như Lớp học (cùng `SchoolClasses`). |
| Quản trị trường · Thống kê trường | 0,005 / 0 | 0,0001 / 0 | Như Thống kê hệ thống; chờ cả bảng "Theo từng lớp" và số liệu của biểu đồ. |
| Quản trị tổng · Thống kê hệ thống | 0,026 / 0,001 | 0,0001 / 0 | (1) Bảng về sau dài hơn màn hình, thanh cuộn hiện ra, cả trang hẹp lại 15 px: `PAGE_SCROLL` chừa sẵn chỗ thanh cuộn (`scrollbar-gutter: stable`). (2) Bảng "Theo từng trường" về sau, hàng biểu đồ co lại 65 px: trang tải bảng cùng lúc và chờ có bảng rồi mới vẽ (`SchoolsCard` nhận `list`). (3) Biểu đồ vẽ cao 220 rồi mới co / giãn, đồng hồ vẽ rộng 140 rồi mới đổi: đo cỡ trước lần vẽ đầu (`useSizeBeforePaint`, cả `TrendChart`, `DashboardGauge` dùng ở bốn trang thống kê). (4) Trên điện thoại câu dưới tiêu đề dài thêm một dòng khi có số liệu, đẩy hàng nút xuống 17 px: dùng cùng một câu lúc chờ (ngày hôm nay, như Thống kê trường). |
| Giáo viên · Thống kê lớp | 0,003 / 0,014 | 0 / 0 | Nút "Xuất PDF" hiện ra khi mã lớp về, đẩy nhóm "Xuất PDF / Làm mới" xuống dòng. Nút luôn có mặt, tắt khi chưa có lớp (`pdfReady` của `ReportActions`). |
| Giáo viên · Thư viện học liệu | 0 / 0,086 | 0 / 0 | Trang tràn ngang 485 px trên điện thoại, màn chờ xê dịch theo. Xem dưới. |

Các mục còn lại của ba cổng: 0 ở cả hai cỡ màn.

**Thư viện học liệu không cuộn được.** `AdminWorkspace` không tự cuộn, mỗi mục phải có vùng cuộn riêng (`Page` hoặc `ScrollView style={PAGE_SCROLL}` trong `components/admin/kit.tsx`). Thư viện dựng bằng `View` `flex: 1`: trên máy tính phần cuối nằm tới y = 906 trong màn cao 657, trên điện thoại tới 1702; con lăn chuột không cuộn, đề ở dưới không tới được, chân trang đè lên hàng cuối. Nay cả trang là `ScrollView`, bảng thư mục vuốt ngang trong thẻ (`minWidth: 720`), cột trái rộng hết màn khi màn hẹp hơn 640 px, các nhóm nút có `flexShrink: 1` để xuống dòng.

**Ô lọc bị cắt trên điện thoại.** Giáo viên, Học sinh, Lớp học, Phân công giáo viên của quản trị trường: hàng ô chọn Năm học / Học kỳ / Khối / Lớp có `flexWrap`, nhưng View của react-native-web mặc định không co (`flexShrink: 0`), nên cả hàng rộng 766 px và bị vùng cuộn của trang cắt ở mép phải: thấy nửa ô Học kỳ, không thấy Khối, Lớp, không lọc được. `SearchFilterBar` bọc phần `extra` trong khung `flexShrink: 1, maxWidth: '100%'`: các ô xuống dòng trong bề ngang màn, mọi trang dùng thanh tìm kiếm này đều được sửa.

**Kiểm tra "cuộn tới được mọi chỗ"** (`wt9_tmp/v65/s197_cuon_toi_day.cjs`, cùng `VAI`, `CO=dt`, `TABS`; `CHUP=1` chụp màn): mở từng mục, cuộn mọi vùng cuộn tới đáy và mép phải, rồi tìm chữ, nút, ô nhập còn nằm ngoài màn hình mà không bị khung nào bên trong cắt có chủ ý (ngăn gập, thẻ cắt), và trang tràn ngang. Phải ra "0 mục có chỗ không tới được" ở cả ba cổng, hai cỡ màn. Chiều ngang xét cả khi ô đã bị cuộn lên khỏi màn (bản đầu bỏ sót mục Học sinh vì vậy). `GIA_LOI=1` tắt mọi vùng cuộn để thử độ nhạy: Thư viện học liệu phải báo vài chục chỗ (đã thử: 29, Ngân hàng câu hỏi 61). Lưu ý: muốn tắt một vùng cuộn phải đặt cả `overflowX` và `overflowY` là `visible` (một trục `hidden` thì trục kia `visible` vẫn tính là `auto`).

Viết mục mới cho giáo viên / quản trị: dùng `Page` hoặc `PAGE_SCROLL`, không dựng mục bằng `View` `flex: 1`; hàng nút / ô chọn nằm trong hàng ngang cần `flexShrink: 1` (hoặc khung `maxWidth: '100%'`) mới xuống dòng được; bảng rộng thì vuốt ngang trong thẻ; phần phụ thuộc dữ liệu khác (năm học, bảng cuối trang thống kê) chờ dữ liệu đó rồi mới vẽ, không báo tạm "Chưa có…"; nút cần dữ liệu thì luôn có mặt và tắt (`disabled`); khối có cỡ tính theo số đo dùng `useSizeBeforePaint` (kit.tsx), không chỉ dựa vào `onLayout`. Kiểm thử ở `tests/admin-shell.test.cjs`.

## Safari, iPhone: phông chữ làm trang chờ 12 giây (11/12/2026)

**Triệu chứng.** Rà các trang công khai trên trang thật bằng Playwright: Firefox gỡ màn chờ sau 2–11 giây, WebKit (bộ máy của Safari trên máy Mac và của mọi trình duyệt trên iPhone / iPad) sau 14–22 giây ở mọi trang. WebKit tải xong mã sau 1,7 giây và tám tệp phông sau 2,3 giây, nhưng tới 14,2 giây mới xin mã của trang (`portal-….js`): ứng dụng đứng chờ ở bố cục gốc. Chạy JavaScript không chậm (vòng lặp mẫu 30 triệu bước: WebKit 200 ms, Firefox 132 ms).

**Nguyên nhân.** Bố cục gốc chỉ vẽ trang khi `useFonts` của expo-font báo phông đã nạp hoặc lỗi. expo-font 58 trên web (`ExpoFontLoader.web.js`) nối từng `@font-face` vào cùng một thẻ `<style id="expo-generated-fonts">` rồi chờ `document.fonts.load()` của phông đó, tối đa 12 giây (`FONT_LOAD_TIMEOUT_MS`). Mỗi lần thẻ `<style>` đổi, WebKit dựng lại các phông của bảng kiểu, nên lời hứa `load()` của các phông thêm trước không bao giờ xong, dù tệp đã về và `document.fonts.check()` báo có. Thử riêng ba cách nạp tám phông (`wt9_tmp/pw/kt_font_load.cjs`):

- nối dần như expo-font: trên WebKit chỉ phông cuối báo xong, bảy phông kia quá 6 giây vẫn treo;
- ghi cả tám `@font-face` một lần: 110–188 ms;
- `FontFace`: 144–191 ms.

Firefox xong cả ba cách.

**Sửa.** `frontend/hooks/use-app-fonts.web.ts` nạp mỗi phông bằng một `FontFace` thêm vào `document.fonts` (không qua thẻ `<style>`), chờ tất cả, cùng giờ chờ 12 giây và cùng kết quả `[đã nạp, lỗi]` như `useFonts`; trình duyệt không có `FontFace` thì vẽ ngay bằng phông dự phòng. Bản build xuất mỗi tệp .ttf thành chuỗi địa chỉ nên đọc thẳng; lúc chạy phát triển gặp mã số tài nguyên thì để expo-font nạp như cũ. Ứng dụng điện thoại vẫn dùng `useFonts` (`frontend/hooks/use-app-fonts.ts`). Ứng dụng không dùng phông biểu tượng (biểu tượng là SVG), nên trên web không còn chỗ nào nạp phông qua expo-font.

**Kết quả.** Hai bản dựng từ cùng mã, chỉ khác cách nạp phông, chạy trên cùng máy chủ tĩnh trong máy (`wt9_tmp/pw/ab_phong.cjs`, màn 1366 × 768). Số đo là thời điểm ứng dụng vẽ chữ đầu:

| Trình duyệt | Trang | `useFonts` (cũ) | `FontFace` (mới) |
|---|---|---|---|
| WebKit | `/portal` | 13,4–13,6 giây | 1,39–1,43 giây |
| WebKit | `/` | 14,7–14,9 giây | 2,76–2,80 giây |
| Firefox | `/portal` | 1,4–1,6 giây | 1,2–1,8 giây |
| Firefox | `/` | 1,3–1,5 giây | 1,4 giây |
| Chrome | `/portal` | 0,97–1,04 giây | 0,97–0,99 giây |
| Chrome | `/` | 1,04–1,06 giây | 1,06–1,07 giây |

Ở cả hai bản, mọi chữ của ứng dụng đều dùng đúng Manrope / Newsreader đã nạp. Rà sáu trang công khai trên WebKit và Firefox (`kt_trang_cong_khai.cjs`, máy tính và điện thoại): không lỗi, không ảnh hỏng, không tràn ngang; màn chờ trên WebKit gỡ sau 1,9–4,9 giây. Bước rà báo "tràn" ở trang chủ trên điện thoại là do các thẻ hai bên của dải xoay 13 chặng ló ra mép màn và bị khung `overflow: hidden` rộng bằng màn cắt; đó là thiết kế, trang không cuộn ngang.

**Hai chỗ nhỏ tìm ra cùng lúc:**

- Màn chờ: có lúc Chrome vẽ khung đầu khi mới đọc tới tiêu đề (CPU chậm 4 lần). Dòng "Đang tải…" vào sau làm cả cụm căn giữa lại, tiêu đề nhích lên 23 px (CLS 0,0024 ở `/portal`, lúc có lúc không). Nút "Tải lại trang" hiện lúc mạng chậm cũng đẩy tiêu đề lên 29 px. Nay chỉ khối tiêu đề `.dsp-stack` được căn giữa, phần dưới treo trong `.dsp-under` (`position: absolute`). Lề dưới 65 px (18 px + dòng Đang tải cao 47 px) giữ tiêu đề đúng chỗ cũ, lệch không quá 1 px ở năm cỡ màn. Đo lại 16 lần (`s181_dich_chuyen.cjs`, `/portal` và `/`, máy tính và điện thoại, CPU chậm 4 lần): đều 0. Đoạn mã sinh tiêu đề giữ thụt lề của dòng đánh dấu nên chạy lại không đổi tệp.
- Dải 13 chặng ở trang chủ: hai nút "‹ ›" là ký tự theo phông mặc định của máy (Arial trên Chrome Windows, MS Shell Dlg trên WebKit / Firefox Windows), là chữ duy nhất của trang không dùng Manrope / Newsreader. Nay là SVG cùng nét `ChevronLeft` / `ChevronRight` của lucide, 22 px nằm giữa nút 44 px.

**Kiểm thử** (`frontend/tests/old-browser.test.cjs`):

- Nạp phông: chạy thật `loadWebFonts` với `document` / `FontFace` giả. Mỗi phông là một `FontFace` `url("…")`; một phông lỗi thì báo lỗi; quá giờ chờ thì báo lỗi; không có `FontFace` thì không chặn trang. Bố cục gốc không gọi `useFonts`. Đã thử làm hỏng mã bốn cách (bố cục quay lại `useFonts`, bỏ giờ chờ, không thêm vào `document.fonts`, nạp bằng `loadAsync`): kiểm thử đều báo lỗi.
- Bố cục màn chờ: kiểm tra cấu trúc `.dsp-stack` / `.dsp-under` và kiểu CSS.

**Trình duyệt thử.** Cài trong `wt9_tmp/pw`: `npm i playwright@1`, rồi `PLAYWRIGHT_BROWSERS_PATH=<wt9_tmp/pw>/browsers npx playwright install webkit firefox` (540 MB, xóa được khi không cần). Chrome dùng bản cài trên máy (`channel: 'chrome'`, hồ sơ tạm riêng).
