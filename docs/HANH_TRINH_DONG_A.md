# Hành trình Đông A – trang học sinh (xây dựng lại 15–16/11/2026)

> **Từ 04/12/2026 xem mục 16 trước.** Trang học sinh đã đổi menu, tên năm bước, tên danh hiệu và bỏ phần khám phá 3D. Chỗ nào ở các mục cũ khác mục 16 thì theo mục 16.
>
> **Từ 12/12/2026 vòng chặng còn bốn bước – xem mục 18.** Chỗ nào ở mục 15 – 17 khác mục 18 thì theo mục 18.

Trang học sinh (`/hoc-sinh` và đường dẫn riêng của trường với `role=student`) là một vòng chơi học lịch sử về ba lần kháng chiến chống quân Mông – Nguyên (1258, 1285, 1287–1288):

**đăng nhập → chọn lớp (chưa tham gia thì nhập mã thầy cô gửi) → chọn cuộc kháng chiến → chọn chặng trên bản đồ → học kiến thức ngắn → minigame luyện tập → nhập vai khám phá và ghi nhớ → chạm trán (nếu có) → tổng kết, ôn tập → nhận thưởng, lưu tiến độ, mở chặng tiếp theo.**

Giao diện bám theo các khung hình của video giới thiệu (`HaoKhiDongA_promo_1080p_v3.mp4`); nền bản đồ là **bản đồ gốc của ba bài Wikipedia tiếng Việt** "Chiến tranh Nguyên Mông – Đại Việt lần 1 / 2 / 3" (tác giả Lưu Ly, phạm vi công cộng), không dùng bản đồ do AI vẽ.

## 1. Các mục của trang học sinh

| Mục (tab trên URL) | Nội dung |
| --- | --- |
| Học (`chien-dich`) | Danh sách lớp, ba cuộc kháng chiến, bản đồ, năm bước của từng chặng |
| Nhiệm vụ (`nhiem-vu`) | Nhiệm vụ ngày / tuần, bảng xếp hạng tuần, chuỗi ngày học và quà mỗi ngày |
| Bộ thẻ (`bo-the`) | Thẻ nhân vật đã mở, huy chương |
| Tin nhắn (`tin-nhan`) | Hộp thư như của giáo viên (Hộp thư đến / Đã gửi, soạn tin nhắn gửi thầy cô, trả lời – 01/01/2027) và mã tham gia lớp |
| Thách đấu (`thach-dau`), Cửa hàng (`cua-hang`) | Nằm trên thanh đầu trang |
| Trợ lý học tập (`hoi`), Hồ sơ (`ho-so`), Trợ giúp (`tro-giup`) | Nằm trên thanh đầu trang (06/12/2026 đổi tên từ Hỏi Tiểu Tướng; không còn mục Trang chủ – logo mở trang chủ chung) |
| Khung học sinh | Logo ở menu, tên mục và trường ở thanh đầu; các chỉ số thành tích thật trên màn hình rộng, cài đặt, thông báo, hồ sơ, đăng xuất; menu có Đổi mật khẩu. Âm thanh mặc định tắt, không có nút loa trên thanh đầu |

**Giao diện hiện hành (20/11/2026):** khung riêng `StudentWorkspace`, bảng màu sáng xanh ngọc – vàng, nút có chiều sâu, sảnh chọn lớp và ba cổng chiến dịch có phong cảnh minh họa. Cấp độ, vàng, chuỗi ngày, tiến độ và nhiệm vụ lấy từ máy chủ. Các màn học dùng tiêu đề Manrope và bộ thành phần hiện có với bảng màu học sinh; giữ nguyên bản đồ gốc. Mục Khảo sát không khôi phục. Khung `AdminWorkspace` của giáo viên / quản trị giữ nguyên. Xem [thiết kế và giới hạn kiểm tra](GIAO_DIEN_HOC_SINH.md).

Mục đang mở nằm trên URL: `tab`, `c` (cuộc kháng chiến 1–3), `s` (mã số chặng), `v` (bước: `hoc`, `luyen`, `kham-pha`, `tran`, `tong-ket`). Back / Forward / tải lại giữ đúng chỗ. Mở và đóng bảng thông tin chặng, đổi bản đồ không thêm bước vào lịch sử trình duyệt; một bước chơi vừa kết thúc thì bước sau thay thế nó (không quay lại "màn kết quả cũ").

## 2. Nguyên tắc bắt buộc

- **Máy chủ quyết định mọi kết quả.** Đáp án, điểm, sao, phần thưởng, thắng thua và việc mở khóa đều tính ở máy chủ (`/api/saga`). Đề gửi cho học sinh không chứa đáp án; lời giải thích và nguồn chỉ gửi sau khi đã trả lời. Thẻ ghép cặp mang mã ngẫu nhiên theo phiên.
- **Mỗi lệnh có mã riêng và số thứ tự.** `POST /api/saga/sessions/:id/actions` nhận `{ action_id, seq, action }`. Gửi lặp (bấm hai lần, mạng chập chờn) nhận lại đúng kết quả cũ; lệnh lệch trạng thái bị từ chối (409) và giao diện tải lại trạng thái chuẩn.
- **Phần thưởng chỉ trao một lần.** Điểm và vàng đi qua sổ cái sẵn có của trò chơi hóa (`hk_points` có khóa duy nhất theo `hq:lesson:<id>`, `hq:practice:<id>`, `hq:explore:<id>`, `hq:battle:<id>`, `hq:stage:<id>`, `hq:rv:<câu>:<ngày>`). Làm lại không được thưởng lần hai.
- **Mức hiểu kiến thức tách khỏi điểm trận đánh.** Sao của chặng tính theo phần luyện tập (đạt ngưỡng: 1 sao, từ 85%: 2 sao, từ 95%: 3 sao); trận đánh có sao và điểm riêng.
- **Quyền.** `/api/saga` chỉ dành cho học sinh: học sinh chỉ đọc nội dung đã công bố và chỉ chạm được phiên, tiến độ của mình. Mục Hành trình Đông A của quản trị tổng và giáo viên đã xóa ngày 16/11/2026 (không còn API `/api/saga/admin/*`, `/api/saga/teacher/*`). Bảng dữ liệu người dùng đều bật RLS theo trường (`dong_a_workspace_scope`).
- **Dữ kiện lịch sử có nguồn; phần sáng tạo ghi rõ.** Thẻ kiến thức, câu hỏi và phần tổng kết dẫn nguồn. Nhân vật em điều khiển, nhân vật phụ, lời thoại, chỉ số và lưới ô của trận đánh là phần sáng tạo, được ghi chú ở cảnh nhập vai, màn trận và màn tổng kết.

## 3. Kiến trúc

### Cơ sở dữ liệu (migration 065, 066)

- `065_saga_journey.sql`: nội dung `hk_saga_maps` (ảnh nền, kích thước, ghi nguồn), `hk_saga_stages` (chặng: vị trí `map_x`, `map_y`, điểm địa danh `anchor_x`, `anchor_y` theo **tỉ lệ 0–1 trên ảnh**, điều kiện mở `unlock_after`, ngưỡng đạt, thưởng, nội dung JSON, phiên bản, trạng thái `draft` / `reviewed` / `published`), `hk_saga_stage_versions`, `hk_saga_items` (câu luyện tập và ôn tập), `hk_saga_cards`, `hk_saga_docs`; dữ liệu người dùng `hk_saga_progress`, `hk_saga_sessions`, `hk_saga_actions`, `hk_saga_answers`, `hk_saga_review`, `hk_saga_user_cards`. Tất cả bật RLS; bảng nội dung chỉ đọc với vai trò phạm vi trường; bảng người dùng theo quy tắc chủ sở hữu trong trường; có lưu kho dữ liệu đã xóa (`app_install_delete_archives()`).
- `066_seed_saga_journey.sql`: nội dung khởi tạo gồm 3 bản đồ, 13 chặng (3 + 6 + 4), 79 câu (33 trắc nghiệm, 14 quyết định chiến thuật, 12 xếp trình tự, 12 ghép cặp, 8 chọn địa điểm), 13 thẻ nhân vật, 14 mục tư liệu (8 văn bản, 6 mốc niên biểu) và 5 huy hiệu. Tệp sinh từ `backend/scripts/saga-seed/` (đã kiểm tra bằng đúng các hàm chuẩn hóa của máy chủ). **Không sinh lại migration đã áp dụng**: sửa nội dung qua trang quản trị, hoặc soạn thêm rồi sinh một migration số mới (`cd backend && npm run build && node scripts/saga-seed/build.cjs <số> <tên>`).

### Máy chủ (`backend/src/saga/`)

| Tệp | Vai trò |
| --- | --- |
| `practice.ts` | Năm mẫu minigame: kiểm tra dữ liệu, dạng gửi cho học sinh (không đáp án), chấm điểm, tổng kết lượt |
| `explore.ts` | Cảnh nhập vai: kiểm tra kịch bản, các bước nhiệm vụ, xử lý tương tác, đếm gợi ý và lần sai |
| `tactics.ts` | Trận đánh theo lượt: binh chủng, khắc chế, hàng trước / sau, quân lương, kỹ năng, mưu kế, máy điều khiển quân địch |
| `bachdang.ts` | Màn Bạch Đằng 1288: con nước, đóng cọc, nhử địch theo vệt nước, mắc cạn, phản công, kết quả và lời giải thích |
| `content.ts` | Cấu trúc nội dung một chặng (mục tiêu, thẻ kiến thức, nguồn, cảnh, trận, tổng kết) |
| `saga.service.ts`, `saga.controller.ts` | Tiến độ, khóa chặng, phiên chơi, lệnh, phần thưởng, ôn tập, bộ thẻ, kho tư liệu |

API chính (đều cần đăng nhập): `GET /api/saga/home`, `GET /campaigns/:no`, `GET /stages/:id`, `GET /stages/:id/lesson`, `POST /stages/:id/practice|explore|battle`, `GET /stages/:id/summary`, `GET /sessions/:id`, `POST /sessions/:id/actions`, `GET /review`, `POST /review/start`, `GET /cards`, `GET /archive` (học sinh); `GET /teacher/classes/:classId` (giáo viên, quản trị trường); `GET /admin/overview`, `GET /admin/stages/:id`, `PUT /admin/maps/:no`, `PUT /admin/stages/:id/position`, `PUT /admin/stages/:id`, `PATCH /admin/stages/:id/status`, `PUT /admin/items/:id` (quản trị tổng).

Thứ tự trong một chặng do máy chủ giữ: luyện tập cần học xong; nhập vai cần đạt ngưỡng luyện tập (mặc định 70%); trận đánh lần đầu chỉ mở khi cảnh nhập vai đang ở bước chạm trán; chặng sau mở khi chặng điều kiện hoàn thành. Gọi thẳng API không vượt được các điều kiện này.

### Giao diện (`frontend/`)

| Tệp | Vai trò |
| --- | --- |
| `components/portal/StudentApp.tsx` | Khung trang: `AdminWorkspace` (menu bên trái, thanh trên cùng), điều hướng theo URL, thông báo "Lên cấp" |
| `components/portal/SagaKit.tsx` | Phần riêng của trò chơi: màu trạng thái chặng và ba cuộc kháng chiến, chân dung và huy chương (tranh tự vẽ bằng SVG), ô phương án, thanh tiến độ, nguồn tham khảo, phím tắt; đầu trang dùng `PageHeader` của trang quản trị |
| `components/portal/SagaHome.tsx` | Chọn cuộc kháng chiến, bản đồ chiến dịch, bảng thông tin chặng, mục Nhập vai |
| `components/portal/SagaLearn.tsx` | Thẻ kiến thức, năm mẫu minigame, tổng kết và nhận thưởng |
| `components/portal/SagaPlay.tsx` | Nhập vai, trận đánh theo lượt, màn Bạch Đằng (nối với game Phaser) |
| `components/portal/SagaExtras.tsx` | Câu hỏi ôn tập, Bộ thẻ và bảng xếp hạng, Kho tư liệu |
| `components/portal/GameViewport.web.tsx` | Khung chứa game: **một khung một game Phaser**, nạp động, hủy sạch khi rời màn |
| `game/*.ts` | Ba cảnh Phaser (nhập vai, chiến trường, khúc sông Bạch Đằng), tranh điểm ảnh vẽ bằng mã, cầu nối sự kiện với React |
| `lib/saga-api.ts`, `types/saga.ts`, `lib/saga-sound.ts` | Gọi API, kiểu dữ liệu, âm thanh tổng hợp (mặc định tắt) |

Phaser 3.90 chỉ nằm trong một gói tải riêng (khoảng 1,5 MB), nạp khi học sinh mở cảnh nhập vai hoặc trận đánh; các trang khác không tải. Chữ tiếng Việt luôn do React hiển thị (canvas chỉ có hình và con số). React và Phaser trao đổi theo sự kiện qua `GameBridge`, không cập nhật React theo từng khung hình. Mỗi lần chuyển mục, màn cũ không còn được xem sẽ gỡ hết nội dung nên lúc nào cũng chỉ có một game đang chạy.

## 4. Nội dung khởi tạo

| # | Lần | Chặng | Thời gian | Loại | Trận đánh | Thẻ nhân vật |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | I | Bình Lệ Nguyên | 17/1/1258 | Trận đánh | Trụ vững ở Bình Lệ Nguyên | Lê Phụ Trần |
| 2 | I | Vườn không nhà trống | 18 – 27/1/1258 | Kế sách | không | Trần Thủ Độ |
| 3 | I | Đông Bộ Đầu | 29/1/1258 (24 tháng Chạp) | Trận đánh | Đánh úp Đông Bộ Đầu | Trần Thái Tông |
| 4 | II | Hội nghị Bình Than | Cuối năm 1282 | Hội nghị | không | Trần Quốc Toản |
| 5 | II | Hội nghị Diên Hồng | Đầu năm 1285 | Hội nghị | không | Trần Thánh Tông |
| 6 | II | Rút lui chiến lược | Tháng 2/1285 | Kế sách | Chặn giặc ở bãi Đà Mạc | Trần Bình Trọng |
| 7 | II | Hàm Tử | Tháng 5/1285 | Trận đánh | Trận Hàm Tử | Trần Nhật Duật |
| 8 | II | Chương Dương | Tháng 6/1285 | Trận đánh | Trận Chương Dương | Trần Quang Khải |
| 9 | II | Tây Kết | 24/6/1285 | Trận đánh | Trận Tây Kết | Trần Nhân Tông |
| 10 | III | Thế giặc năm nay dễ phá | Năm 1287 | Chuẩn bị | không | Phạm Ngũ Lão |
| 11 | III | Vân Đồn | Cuối 12/1287 – đầu 1/1288 | Trận đánh | Trận Vân Đồn | Trần Khánh Dư |
| 12 | III | Giặc cạn lương ở Vạn Kiếp | Tháng 2 – 3/1288 | Kế sách | không | Nguyễn Khoái |
| 13 | III | Bạch Đằng | 9/4/1288 | Trận đánh | Trận Bạch Đằng 1288 (ba giai đoạn) | Trần Hưng Đạo |

Mỗi chặng có 4–5 thẻ kiến thức (ai, ở đâu, khi nào, vì sao, diễn biến), 6–7 câu luyện tập, một cảnh nhập vai 7 bước trở xuống và phần tổng kết có nguồn. Chặng đầu của mỗi cuộc kháng chiến mở sẵn; các chặng sau mở lần lượt.

**Nguồn đã đối chiếu** (tải ngày 15/11/2026): ba bài "Chiến tranh Nguyên Mông – Đại Việt lần 1 / 2 / 3", bài "Trận Bạch Đằng (1288)" và các bài nhân vật của Wikipedia tiếng Việt; hai bài của Bảo tàng Lịch sử quốc gia ("Cọc Bạch Đằng", "Trận thủy chiến Bạch Đằng: Những mảnh ghép"). Liên kết nằm trong từng thẻ, từng câu hỏi và phần tổng kết.

**Chỗ các nguồn chép khác nhau thì không khẳng định**: người chỉ huy trận Tây Kết (không nêu tên), hoàn cảnh Trần Quốc Toản mất, chuyện Thoát Hoan chui ống đồng (ghi "tương truyền"). Không dùng lời trích dài của Hịch tướng sĩ vì chưa đối chiếu được bản dịch.

**Cần giáo viên Lịch sử rà lại.** Nội dung do nhóm phát triển biên soạn từ các nguồn trên và đang ở trạng thái Công bố để trang học sinh dùng được ngay; mỗi chặng có ghi chú duyệt nói rõ điều này. Giáo viên rà xong có thể ghi chú và đổi trạng thái ở trang quản trị.

## 5. Năm mẫu minigame (dùng lại cho mọi chặng)

| Dạng (`kind`) | Cách chơi | Chấm điểm |
| --- | --- | --- |
| `quiz` | Trắc nghiệm 2–4 phương án (phím 1–4 hoặc A–D) | Đúng 1, sai 0 |
| `tactic` | Tình huống, chọn quyết định; mỗi phương án có phản hồi | Tốt nhất 1, tạm được 0,5, sai 0 |
| `sequence` | Xếp trình tự bằng nút lên / xuống (không cần kéo thả) | Đúng cả chuỗi 1, còn lại 0 |
| `pairs` | Lật thẻ rồi ghép một thẻ mỗi cột | Sai tối đa 2 lần: 1; tối đa 5 lần: 0,5; hơn nữa: 0 |
| `locate` | Chọn điểm đánh chữ trên bản đồ của cuộc kháng chiến (hoặc nút chữ) | Đúng 1, sai 0 |

Ngưỡng đạt của lượt luyện tập là cột `pass_percent` của chặng (mặc định 70). Câu trả lời sai vào danh sách ôn; trả lời đúng ở mục Câu hỏi thì ra khỏi danh sách. Đồng hồ ôn tập do máy chủ giữ và chỉ chạy khi câu được mở (đọc lời giải thích của câu trước không bị trừ giờ; trình duyệt bỏ qua bước báo mở câu cũng không né được đồng hồ).

## 6. Cảnh nhập vai

Đã bỏ ngày 04/12/2026 cùng phần khám phá 3D. Dữ liệu `content.explore`, `content.world` và bảng `hk_world_*` giữ nguyên trong cơ sở dữ liệu.

## 7. Trận đánh theo lượt

Mỗi phe có hàng trước và hàng sau; đơn vị đánh gần chỉ với tới hàng trước khi hàng trước còn quân, đơn vị bắn xa với tới mọi hàng. Mỗi lượt chọn **Tấn công**, **Phòng thủ** (giảm nửa sát thương, thêm 1 quân lương) hoặc **Kỹ năng** (tốn quân lương, có thời gian hồi). Khắc chế: bộ binh thắng kỵ binh, kỵ binh thắng cung thủ, cung thủ thắng bộ binh và tượng binh, tượng binh thắng bộ binh và kỵ binh (sát thương × 1,3). **Mưu kế** dùng một lần mỗi trận kèm một câu hỏi kiến thức: trả lời đúng thì hiệu quả trọn vẹn, sai thì yếu. Hiểu bài tốt được lợi thế đầu trận (luyện tập từ 70%: +1 quân lương; từ 90%: +2 quân lương và +10% sức đánh). Mục tiêu theo trận: diệt hết, trụ vững đủ số vòng, diệt đủ mục tiêu (đoàn thuyền lương) hoặc hạ một đơn vị. Quân địch do máy chủ điều khiển theo luật (ưu tiên mục tiêu kết liễu được, mục tiêu cần bảo vệ, rồi mục tiêu chịu sát thương lớn nhất). Sao trận: không mất đơn vị nào 3 sao, mất một 2 sao, còn lại 1 sao.

## 8. Màn Bạch Đằng 1288

Khúc sông là lưới 12 × 5 ô: lạch sâu, bãi cạn, hai cửa sông nhánh, ghềnh đá, hai bờ. Con nước đổi theo từng lượt và có thanh dự báo.

1. **Đóng cọc lòng sông.** Khi nước cao, bãi cạn và lạch sâu trông như nhau; chờ nước thấp mới thấy và mới đóng được cọc, chỉ trên bãi cạn, tối đa 3 cụm mỗi con nước thấp, tổng 6 cụm. Đóng cọc ở cửa sông nhánh sẽ chặn chính cánh quân mai phục của ta (có cảnh báo).
2. **Nhử địch vào trận.** Nước cao, cọc chìm. Thuyền nhẹ khiêu chiến rồi lui; thuyền địch đã bị khiêu chiến bám theo **vệt nước** của thuyền nhẹ, 2 ô mỗi lượt. Trước khi đi, giao diện cho xem trước vị trí thuyền địch sau lượt đó (máy chủ tính). Đứng trong tầm áp sát thì thuyền nhẹ bị đánh.
3. **Phản công khi nước rút.** Thuyền địch đang ở ô có cọc thì vướng cọc (đứng yên, hư hại, bị đánh áp mạn nặng hơn một nửa); ở bãi cạn thì mắc cạn; ở lạch sâu thì chạy ra biển. Thủy quân mai phục đổ ra từ hai cửa sông nhánh; bè lửa chỉ trúng thuyền đã vướng cọc hoặc mắc cạn; cung nỏ hai bờ bắn thuyền vướng cọc mỗi lượt.

Thua khi thuyền chỉ huy địch hoặc hai đoàn thuyền thoát ra biển, khi mất thuyền nhẹ lúc đang nhử, khi mất cánh quân chủ lực, hoặc khi nước lên lại mà chưa diệt xong. Màn kết quả giải thích từng lỗi (bãi cọc quá thưa, chắn cửa sông, chưa khiêu chiến, không thuyền nào vướng cọc, thuyền chỉ huy thoát, thuyền nhẹ đứng quá gần, bè lửa thả sớm…). Ba sao khi cả đoàn thuyền địch vướng cọc, không để thoát và giữ được lực lượng. Lưới ô, số lượt và các chỉ số là **mô hình dạy học**, không phải số liệu lịch sử; điều này ghi ngay trên màn chơi.

## 9. Tiến độ và phần thưởng

- Điểm kinh nghiệm: học xong thẻ 10, đạt luyện tập lần đầu 30, xong nhập vai lần đầu 20, thắng trận lần đầu 50, hoàn thành chặng theo cấu hình chặng (100–200) kèm vàng, thẻ nhân vật, huy hiệu (5 chặng) và tư liệu mở thêm; ôn tập đúng 5 điểm mỗi câu, một lần mỗi ngày.
- Bộ thẻ có 14 thẻ: mỗi chặng một thẻ chính (`hk_saga_stages.card_code`); thẻ Ngô Quyền là thẻ tặng thêm của chặng Bạch Đằng (`hk_saga_cards.bonus_stage`, migration 105), mở cùng lúc với thẻ Trần Hưng Đạo.
- Cấp độ, chuỗi ngày, nhiệm vụ hằng ngày, huy hiệu và bảng xếp hạng dùng lại hệ trò chơi hóa sẵn có (`/api/game`).
- Trạng thái chặng (luôn hiện bằng màu, biểu tượng và chữ): Chưa mở, Sẵn sàng, Đang học, Đã xong, Cần ôn.

## 10. Quản trị và giáo viên

Ngày 16/11/2026 người dùng yêu cầu **xóa vĩnh viễn** mục "Hành trình Đông A" ở quản trị tổng và giáo viên ("không có liên quan"). Đã xóa trang `SagaAdmin.tsx` (chỉnh ảnh nền bản đồ, vị trí chặng, nội dung, trạng thái duyệt; báo cáo lớp của giáo viên) cùng các API `/api/saga/admin/*` và `/api/saga/teacher/*`. Bảng `hk_saga_*` giữ nguyên.

- Muốn đổi ảnh bản đồ, vị trí chặng, ngưỡng đạt, phần thưởng hay nội dung: viết **migration số mới** (`UPDATE hk_saga_stages …`, `hk_saga_items`, `hk_saga_maps`), không sửa migration 066. Vị trí chặng vẫn lưu theo tỉ lệ 0–1 trên ảnh nên đổi ảnh không phải đặt lại điểm.
- Tiến độ của học sinh vẫn tính vào điểm, cấp độ, huy hiệu và bảng xếp hạng chung của trò chơi hóa (`/api/game`).

## 11. Chạy thử trên máy

```
cd backend && npm ci && npm run build
# đặt DATABASE_URL tới một PostgreSQL thử nghiệm, AUTH_SECRET_KEY, ADMIN_PASSWORD (xem backend/.env.example; không ghi bí mật vào Git)
node dist/main.js            # tự chạy migration 001–066 khi khởi động

cd frontend && npm ci
set EXPO_PUBLIC_API_URL=http://localhost:8000 && npm run web
```

**Tài khoản thử.** Migration không tạo tài khoản mẫu (quy tắc của dự án: không đưa dữ liệu tài khoản vào migration / Git). Tạo như khi dùng thật: đăng nhập `/admin` bằng tài khoản quản trị tổng đặt qua biến môi trường → thêm trường (kèm quản trị viên trường) → quản trị trường tạo năm học, giáo viên, lớp, học sinh → học sinh đăng nhập bằng đường dẫn của trường. Bài kiểm thử `backend/test/saga.spec.ts` làm đúng các bước này trên PostgreSQL tạm.

## 12. Kiểm thử

- `backend/test/saga_engine.spec.ts`: luật minigame, cảnh nhập vai, trận theo lượt, màn Bạch Đằng (thắng 3 sao theo lời giải mẫu; các lỗi điển hình thua đúng lý do), toàn bộ 13 chặng khởi tạo hợp lệ và mọi trận đánh thắng được.
- `backend/test/saga.spec.ts`: chạy qua API thật trên PostgreSQL tạm: khóa chặng, thứ tự các bước, đề không lộ đáp án, gửi lặp, lệch thứ tự, phiên của người khác (404), trọn một vòng có trận đánh, đăng nhập lại còn tiến độ, chặng không có trận, ôn tập và đồng hồ, màn Bạch Đằng (thua rồi thắng), chỉ học sinh dùng được `/api/saga` và các đường dẫn quản trị / giáo viên đã xóa trả 404, RLS.
- `frontend/tests/stale-bundle.test.cjs`: `frontend/api/` không quá 12 tệp (giới hạn Serverless Function của Vercel gói Hobby; vì vậy tệp gọi API của Hành trình Đông A nằm ở `lib/saga-api.ts`).
- `frontend/tests/student-nav.test.cjs`: khung trang, năm mục, ba kiểu điều hướng, màn không còn được xem phải gỡ nội dung, Phaser chỉ nạp động và đo lại vị trí canvas trước mỗi thao tác, giao diện không giữ đáp án, trang học sinh dùng khung và thành phần của cổng quản trị (không còn bộ nút khối, nền trời, pháo giấy); `frontend/tests/admin-shell.test.cjs`: quản trị tổng và giáo viên không còn mục Hành trình Đông A, không còn `SagaAdmin.tsx`.
- Chạy thật trên trình duyệt (PostgreSQL tạm + backend + bản web + Chrome điều khiển qua CDP) ở 1280 px và 390 px, giao diện sáng và tối: đi trọn chặng đầu bằng thao tác thật (học, sáu câu luyện tập đủ năm dạng, nhập vai bằng chạm và phím, trận theo lượt bằng nút lệnh và bằng bấm lên chiến trường, nhận thưởng), màn Bạch Đằng thắng và thua (kể cả tải lại giữa trận rồi chơi tiếp, đóng cọc bằng bàn phím), ôn tập, bộ thẻ và bảng xếp hạng lớp, tư liệu, Back / Forward / tải lại, bấm lên canvas sau khi cuộn trang, chế độ giảm chuyển động, trang quản trị (bấm lên ảnh đổi vị trí, học sinh thấy ngay), báo cáo lớp của giáo viên.
- **Chưa kiểm**: ứng dụng Android / iOS dựng thật (chỉ kiểm bản web ở bề ngang điện thoại); trình duyệt Safari và Firefox; nhiều học sinh chơi cùng lúc với tải lớn; trình đọc màn hình thật (mới kiểm nhãn trợ năng trong mã).

## 13. Ghi công và giấy phép

- **Bản đồ**: `Chongquannguyenlan1.svg`, `…2.svg`, `…3.svg` của Lưu Ly trên Wikimedia Commons, phạm vi công cộng; bản hiển thị là ảnh WebP đã đổi kích thước trong `frontend/assets/`. Liên kết gốc nằm ở từng bản đồ, mục Tư liệu → Bản đồ, `frontend/constants/map-credits.ts` và trang `/thong-tin-hinh-anh`.
- **Phaser 3.90** (giấy phép MIT, © Richard Davey, Phaser Studio Inc.): thông báo giấy phép giữ ở `frontend/third-party/phaser/LICENSE.md`.
- **Hình trong game** (nhân vật, lính, thuyền, voi, cây, nhà, cọc…), linh vật Tiểu Tướng, chân dung trên thẻ và huy chương đều do dự án tự vẽ bằng mã (canvas / SVG); **chân dung là tranh minh họa cách điệu, không phải chân dung lịch sử**. Âm thanh là tiếng tổng hợp bằng Web Audio, không dùng tệp âm thanh.
- Phần nhập vai chỉ tham khảo **kiểu tương tác** của trò "văn phòng điểm ảnh" (đi lại trên bản đồ ô, tới gần để tương tác). Không sao chép mã nguồn, hệ thống hooks, Electron, nhân vật hay tài sản hình ảnh của bất kỳ dự án hay trò chơi nào khác.

## 14. Khác với đặc tả và việc chưa làm

- **Trợ lý hỏi đáp (RAG)**: dùng lại trợ lý Tiểu Tướng sẵn có của dự án (tra cứu trong kho tư liệu nhà trường công bố, có trích nguồn), mở từ mục "Hỏi Tiểu Tướng" ở menu bên trái. Nội dung của Hành trình Đông A **chưa được đưa vào chỉ mục** của trợ lý; kho tư liệu của trợ lý trống thì trợ lý báo chưa trả lời được.
- **Ứng dụng điện thoại (Android / iOS)**: phần học, luyện tập, ôn tập, bộ thẻ, tư liệu dùng được; cảnh nhập vai và trận đánh cần trình duyệt (Phaser chạy trên canvas của web), bản điện thoại hiện thông báo thay cho màn chơi. Trên **trình duyệt của điện thoại** thì chơi được đầy đủ bằng chạm.
- **Bàn phím**: mọi nút lệnh, trắc nghiệm, xếp trình tự, lời thoại và di chuyển trong cảnh dùng được bằng bàn phím. Trận theo lượt có danh sách mục tiêu bấm bằng nút (không bắt buộc bấm lên canvas). Khúc sông Bạch Đằng có **ô chọn bằng bàn phím**: phím mũi tên hoặc W A S D di chuyển ô chọn, phím E chọn ô. Minigame "định vị trên bản đồ" có hàng nút chữ bên dưới bản đồ. Riêng việc **kéo** bản đồ chiến dịch cần chuột / chạm; thay vào đó có nút phóng to, thu nhỏ và danh sách chặng bấm được ở bên dưới bản đồ.
- **Giảm chuyển động**: khi hệ điều hành / trình duyệt bật "giảm chuyển động", cảnh game bỏ rung và chớp màn hình, thẻ ghép cặp lật ngay không có hoạt ảnh; các chuyển động còn lại là di chuyển của đơn vị để học sinh theo dõi được diễn biến.
- **Thi đấu trực tiếp** của học sinh (phòng thi kiểu Kahoot) chưa có giao diện trong trang học sinh mới; API và phần của giáo viên vẫn còn.
- Không còn trang chỉnh nội dung / bản đồ cho quản trị tổng và báo cáo Hành trình Đông A cho giáo viên (xóa theo yêu cầu 16/11/2026): nội dung chỉ đổi bằng migration số mới.
- Giao diện học sinh dùng giao diện sáng như các cổng quản trị; lựa chọn sáng / tối trong Cài đặt đã bỏ (giá trị cũ vẫn lưu nhưng không dùng).
- Các bảng và API của hành trình học, bản đồ nhiệm vụ, thẻ tướng cũ vẫn giữ nguyên trong cơ sở dữ liệu (không xóa), trang học sinh mới không dùng tới.

## 15. Vòng chặng mới: Sửu Nhi, Quân lệnh – câu cá, học thẻ lật, Hội đồng 10 giây (30/11/2026)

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
- **Bước 2 · Học thẻ Binh thư** là trò **"Khắc ấn Binh thư"** (`LessonScreen` trong `SagaSeal.tsx`, migration 097, 03/12/2026 – thay thẻ lật tự bấm "Đã nhớ"). **Đã gỡ hẳn**: giao diện ngày 13/12/2026 (mục 20), phần máy chủ ngày 14/12/2026 (mục 24); đoạn dưới là lịch sử:
  - Em đọc thẻ, thẻ úp lại (giấu cả tiêu đề vì tiêu đề có thể lộ đáp án), rồi điền một chỗ trống trong ba lựa chọn. Không tính giờ.
  - Đúng ngay lần đầu: ấn vàng. Sai: thẻ mở lại để đọc rồi chọn tiếp, đúng thì được ấn son.
  - Đủ thẻ: màn hoàn thành có sao (3 sao = ấn vàng mọi thẻ, 2 sao = từ một nửa), kinh nghiệm, gợi ý mang theo, quyển Binh thư mở lại được từng thẻ, nút khắc lại và nút vào Hội đồng quân sự. Khắc lại không cộng thêm kinh nghiệm.
  - Khắc lại thẻ đã có ấn là trò **"Bắt lỗi Rồng Con"** (04/12/2026, migration 099), để không lặp câu điền cũ:
    - Rồng Con kể lại thẻ bằng ba câu và nhớ nhầm một chỗ. Em chỉ ra câu sai, không tính giờ.
    - Chỉ nhầm thì câu đó hiện "Câu này đúng", thẻ mở ra để so lại. Chỉ đúng thì câu kể được sửa ngay tại chỗ.
    - Chỉ ra ngay lần đầu: ấn son thành ấn vàng. Ấn vàng đã có thì không mất.
    - Còn thẻ chưa có ấn vàng thì chỉ chơi các thẻ đó; đủ ấn vàng rồi thì chơi lại cả quyển. Thẻ chưa có ấn nào (học theo kiểu thẻ lật cũ) vẫn đọc thẻ rồi điền chỗ trống.
  - Máy chủ chấm (đã gỡ 14/12/2026): `POST /api/saga/stages/:id/lore/:cardId` với `{ answer }` (câu điền) hoặc `{ line }` (bắt lỗi, chỉ nhận khi thẻ đã có ấn); ấn lưu ở `hk_players.appearance.saga_seals` (đã xóa ở migration 111); dữ liệu gửi học sinh không có đáp án. Bước chỉ xong khi mọi thẻ đã đóng ấn.
  - Em học xong trước ngày này vẫn giữ tiến độ, có thể khắc ấn thêm. Em đã xem đủ thẻ nhưng chưa bấm hoàn thành thì khắc ấn từ thẻ đầu.
  - Điện thoại: thẻ nằm trên khung câu hỏi nên giữ gấp; chữ cần đọc lại hiện ngay trong khung câu hỏi.
  - Thêm thẻ mới cho một chặng (bằng migration) phải có `seal` và `pic` (từ 14/12/2026 không cần `slip`); `seal` là câu hỏi của quiz tổng, lấy ý từ chính nội dung thẻ.
- **Bước 3 · Hội đồng quân sự** (state `v: 2` trong `hk_saga_sessions`; các phiên này đã xóa ở migration 112, 14/12/2026):
  - Mỗi câu 10 giây do máy chủ giữ giờ (lệnh `ready`, `timeout`).
  - Sai hoặc hết giờ thì bổ sung câu mới, theo thứ tự: câu chưa hỏi của chặng → câu điền chỗ trống của một thẻ Binh thư vừa học, chọn ngẫu nhiên (`cardQuizzes`) → hỏi lại câu đã sai, đổi thứ tự phương án.
    - 11 trong 13 chặng chỉ có 5 câu dùng được nên lượt nào cũng có ít nhất một câu điền. Trước 04/12/2026 chỗ này hỏi "Dữ kiện … nằm trong thẻ Binh thư nào?".
  - Viết câu mới: đáp án đúng không dài hơn hẳn các lựa chọn khác và không nằm sẵn trong câu hỏi (`saga.spec.ts` kiểm tra); câu ngắn để kịp đọc trong 10 giây.
  - Đúng đủ 6 câu là xong, không còn ngưỡng 70%. Câu lật thẻ ghép cặp không dùng ở Hội đồng.
  - Điểm mỗi câu đúng: 100 + 10 × số giây còn lại.
  - Sao chặng theo độ chính xác (`councilStars`): không sai câu nào 3 sao, ≥ 75% 2 sao, còn lại 1 sao.
- **Bước 5 · Sử quan tổng kết**: dải đầu đỏ có sao, tổng điểm (Hội đồng + Xuất trận), bảng Quyết định – Của em – Lịch sử, nhận xét của Tiểu Tướng, phần thưởng.
- **Dữ kiện:** đoạn tài liệu ghi nhà Lý "kéo dài 126 năm"; đã sửa thành 216 năm (1009–1225) theo Wikipedia tiếng Việt, các dữ kiện khác giữ nguyên văn.
- **Tranh:** trang 1 dùng tranh hành quân, không dùng tranh Hoàng thành vì tranh đó có cờ đỏ sao vàng, sai thời đại.
- **Câu chuyện đầy đủ:** Phần 1 ở migration 092, Phần 2 – 3 (mười chặng) ở migration 093 – cả 13 chặng đã có `content.story`; `storyView` chỉ còn dùng cho chặng chưa có câu chuyện.

### Nhân vật trên bản đồ là Rồng Con (tối 30/11/2026)

**Cập nhật tối 30/11/2026** (người dùng gửi ảnh nhân vật trên bản đồ: "đổi lại là con rồng di chuyển chứ không phải bé này"): nhân vật em điều khiển trên bản đồ chiến dịch là **Rồng Con** (ảnh `assets/student-pack/avatars/rong-con-vui.png`, `WALKER_ART` trong `SagaHome.tsx`), không còn là cậu bé Sửu Nhi; cách điều khiển, testID (`suu-nhi`, `suu-pad-*`) giữ nguyên. Sửu Nhi vẫn là người kể chuyện ở bước Quân lệnh. Các dòng ở trên nói "Sửu Nhi đi dọc vạch trắng" là cách làm cũ.

- Cùng tối (người dùng gửi ảnh bản đồ và bộ tranh 5 bậc Khoa bảng: "những chương đó thiếu ảnh số 2, đưa về đúng vị trí cũ"): khôi phục nhân vật chibi **dẫn đường** của từng phần (Phần 1 Học trò, Phần 2 Thái học sinh, Phần 3 Bảng nhãn – `PART_GUIDE_ART`, testID `path-guide`) đứng ở vị trí cũ cạnh chặng đang học (`STAGE_SPOT[...].chibi`), bị bỏ khi thêm nhân vật tự điều khiển; nhân vật **đồng hành** nữ (nữ Thái học sinh, nữ Thám hoa, nữ Trạng nguyên) giữ nguyên. Rồng Con em điều khiển là nhân vật thứ ba, đi trên vạch.
- Tiếp (người dùng: "tôi có 5 nhân vật mà vô bản đồ chỉ còn 3", chọn "đủ 5 bậc trên mỗi bản đồ"): mỗi bản đồ thêm 3 nhân vật chibi Khoa bảng ở chỗ trống cố định (`PART_EXTRA_ART`, testID `path-rank-<phần>-<1..3>`) để cùng nhân vật dẫn đường và đồng hành có đủ 5 bậc Học trò, Thái học sinh, Thám hoa, Bảng nhãn, Trạng nguyên. Phần 1 thêm nữ Thám hoa, Bảng nhãn, nữ Trạng nguyên; Phần 2 thêm Học trò, Bảng nhãn, nữ Trạng nguyên; Phần 3 thêm Học trò, nữ Thái học sinh, nữ Thám hoa. Dùng 6 hình chibi tách nền có sẵn (mỗi bậc một người). Kiểm thử `student-nav` kiểm đủ 5 bậc mỗi phần.
- Khuya 30/11/2026 (người dùng: "chia mỗi nơi học đến đâu mới được nhận á chứ không phải là cố định 5 nhân vật chung 1 bản đồ"): bỏ nhân vật dẫn đường / đồng hành / 3 nhân vật thêm cố định; 5 nhân vật Khoa bảng **nhận dần theo tiến độ** (`RANK_ON_MAP` trong `SagaHome.tsx`, bậc tính bằng `scholarRank` ở `lib/scholar-rank.ts` từ số phần đã xong và số sao máy chủ trả về), mỗi nhân vật đứng ở nơi em đạt bậc đó, có nhãn tên dưới chân: Học trò cạnh chặng đầu Phần 1 ngay từ đầu; Thái học sinh ở bờ sông giữa Phù Lỗ và Đông Bộ Đầu khi xong Phần 1; Thám hoa trên bản đồ Phần 2 khi xong Phần 2; Bảng nhãn gần Bạch Đằng khi xong Phần 3; Trạng nguyên về Thăng Long (bản đồ Phần 3) khi đủ sao cả ba phần. Chưa đạt thì chưa hiện. Cùng đợt: khối "Bậc danh hiệu" và "Muốn làm Trạng nguyên?" của trang chủ dùng chung thang danh hiệu này (trước còn ghi điều kiện "Khối 6 – 9 / bốn khối" của trang học sinh cũ).
- Sau đó cùng đêm (người dùng dán bảng 5 nhân vật và gửi ảnh: "này cũng phải có hiện diện trên bản đồ để cho thấy vậy có động lực chơi"): cả 5 nhân vật luôn đứng sẵn ở chỗ của mình trên bản đồ; **chưa nhận** thì mờ xám, có ổ khóa và điều kiện ngắn ("Xong Phần 2"…); nhân vật **kế tiếp** em sắp nhận nảy nhẹ, nhãn "Sắp nhận · …" theo màu phần; **đã nhận** thì đủ màu, nhãn "Đã nhận".
- 01/12/2026 (người dùng gửi ảnh lời chào ở bước Quân lệnh: "đổi thành con rồng"): người kể chuyện của bước Quân lệnh là **Rồng Con** (ảnh `rong-con-vui.png` – `RONG_CON_ART` trong `SagaOrder.tsx`, tên "RỒNG CON", nút "Nghe Rồng Con kể", Rồng Con cầm cần câu ở cảnh câu cá), cùng nhân vật em điều khiển trên bản đồ; lời chào / dòng ghi chú phần sáng tạo của 13 câu chuyện đổi ở migration 094 ("Xin chào! Tớ là Rồng Con, linh vật của Đông A…"), lời chào dự phòng của máy chủ (`storyView`) cũng vậy. Không còn nhân vật Sửu Nhi trên giao diện.
- 01/12/2026 (người dùng: "bỏ thuộc gì đi và bỏ luôn sáp nhập, vẫn để giống tên cũ 'Bình Lệ Nguyên'; kiểm tra coi nào giống vậy nữa thì làm tương tự"): địa danh chỉ ghi **tên cũ**, bỏ chú thích tỉnh / huyện hiện nay trong ngoặc. Cơ sở dữ liệu (migration 095): tên địa điểm 5 chặng, thẻ / câu chuyện / tổng kết / nguồn của 11 chặng, 2 lời giải thích câu hỏi. Frontend: `constants/heroes.ts` (quê quán 7 nhân vật), `lib/personalized-roadmap.ts` (3 mốc lộ trình AI), `lib/topdown-chapters.ts` (22 tên địa điểm các chương Nhập vai). Giữ "(Thăng Long)" (tên kinh đô cũ) và chú thích địa danh nước ngoài ("Đại Lý (vùng Vân Nam ngày nay)", "Kyiv nay thuộc Ukraine"). Kiểm thử: `saga.spec` (tên địa điểm + câu chuyện 13 chặng), `student-nav` (3 tệp frontend).
- 01/12/2026 (người dùng: "thống nhất theo sách Toàn thư theo cơ chế hỏi Tiểu Tướng"): ngày trận **Đông Bộ Đầu** ghi theo Đại Việt sử ký toàn thư – "ngày 24 tháng Chạp năm Đinh Tỵ" = **29/1/1258**, giống dữ liệu Tiểu Tướng (`ai/data`) và SGK; không còn "(nửa) đêm 28/1/1258" (cách ghi theo Wikipedia). Khoảng vườn không nhà trống: **18 – 28/1/1258**. Cơ sở dữ liệu (migration 096): nhãn thời gian chặng `dong-bo-dau` / `vuon-khong-nha-trong`, thẻ / câu chuyện / câu hỏi chặng, kịch bản 1258, mini-game ghép cặp / sắp xếp (khóa 12580129), kho trận đánh; giữ chi tiết tập kích ban đêm. Frontend: `components/home.tsx`, `constants/campaigns.ts`, `constants/heroes.ts`, `lib/personalized-roadmap.ts`, `lib/topdown-chapters.ts`. Cùng ngày: lộ trình gợi ý ghi Vân Đồn **cuối 12/1287 – đầu 1/1288** (trước ghi tháng 2/1288 – đó là lần mất thuyền lương thứ hai ở cửa An Bang).

### Video "Rồng Con kể chuyện" ở bước Quân lệnh (01/12/2026)

Người dùng gửi video mẫu trên YouTube (video hướng dẫn có nhân vật robot: robot bay vào giới thiệu trên nền trời mây, thẻ tiêu đề từng phần, robot trò chuyện cạnh nhân vật, lời thuyết minh) và 8 tranh câu chuyện chặng Bình Lệ Nguyên: "làm thành video tương tự nhưng là con rồng, video chi tiết, có thể skip".

- Vào bước 1 là video (`components/portal/SagaStoryVideo.tsx`, testID `story-video`), **dựng ngay trên trang**, không có tệp video: lấy `content.story` của chặng và tranh của website, nên cả 13 chặng đều có video.
  - Mở đầu: trời mây, Rồng Con bay vào, "QUÂN LỆNH · PHẦN n · CHẶNG n", tên chặng, nơi · ngày; Rồng Con đọc lời chào.
  - Mỗi trang một chương: thẻ tiêu đề "TRANG n/N" (Rồng Con bay ngang) rồi tranh của trang – tranh cảnh dọc 4:5 lia chậm từ trên xuống / dưới lên, tranh Hoàng thành 3:1 lia ngang, chân dung (nền trong suốt) đứng trên bãi cỏ cạnh Rồng Con bay lượn như cảnh trò chuyện của video mẫu, bản đồ hiện trọn và phóng chậm. Rồng Con đọc **đủ nguyên văn** tiêu đề và nội dung trang, phụ đề chạy theo từng câu (câu dài chia đôi ở dấu phẩy).
  - Rồng Con đổi dáng theo cảnh: vui (kể chuyện), đội mũ trụ (trang có trận đánh), mũ học giả (bản đồ), đáng yêu (kết).
  - Kết: "HẾT CHUYỆN – Giờ mình cùng nhận quân lệnh nhé!", nút **Nhận quân lệnh** và **Xem lại**.
- Điều khiển: nút **Bỏ qua** luôn ở góc khung (sang nhận quân lệnh), trước khi xem có "Bỏ qua, nhận quân lệnh"; tạm dừng / phát (bấm vào khung cũng được), chương trước / sau, bấm thanh tiến độ (mỗi đoạn một chương) để nhảy chương, tắt tiếng, tắt phụ đề, **Đọc từng trang** (bản đọc cũ, có nút "Xem video" quay lại). Phím: Space / K, ← →, M, C. Tắt tiếng / phụ đề nhớ trên trình duyệt (`localStorage`, không lưu máy chủ).
- Giọng Rồng Con: tệp MP3 tạo sẵn bằng `scripts/build-story-voice.py` (giọng vi-VN-HoaiMyNeural của dịch vụ đọc văn bản Microsoft Edge, chậm 4 %, cao hơn một chút cho hợp nhân vật linh vật; chỉ gửi chữ câu chuyện công khai), lưu ở `frontend/assets/story-voice/<mã chặng>/NN.mp3` (00 = lời chào) + `ket-thuc.mp3`, bảng tra `frontend/lib/story-voice-data.ts` (tự sinh). Ngày tháng, khoảng năm, đơn vị được đổi sang lời đọc trước khi đọc ("17/1/1258" → "ngày 17 tháng 1 năm 1258", "1224 – 1225" → "1224 đến 1225"), phụ đề vẫn là chữ gốc.
- Âm thanh chỉ bắt đầu khi em bấm xem (không tự phát khi vào trang). Bật giảm chuyển động: tranh đứng yên, Rồng Con không bay / nhún, vẫn có giọng và phụ đề. Ứng dụng gốc (không có thẻ audio của trình duyệt) chạy phụ đề theo thời gian ước tính, không có giọng.
- **Khi migration mới đổi chữ câu chuyện**: chạy lại `python scripts/build-story-voice.py <địa chỉ PostgreSQL đã chạy đủ migration>` (chỉ đọc lại đoạn đã đổi) rồi commit tệp MP3 + bảng tra. Đoạn có khóa chữ (FNV-1a) không khớp thì trang không phát giọng cũ mà chạy phụ đề theo thời gian ước tính; `backend/test/saga.spec.ts` so khóa của cả 13 chặng với dữ liệu sau migration và báo đỏ nếu chưa đọc lại.

- **01/01/2027 – tranh sống** (người dùng: video "giống slide pptx trình chiếu", muốn "thật hơn" và "chuyển động"): trên web, cảnh mở đầu, tranh cảnh, nền sau nhân vật đứng và cảnh kết là bức tranh trận của chặng vẽ trên canvas (`SagaStoryScene.web.tsx`, `lib/story-scene.ts`) – máy quay đổi góc theo câu phụ đề, người / thuyền trong tranh cử động, nước lấp lánh, khói ở trang nói về trận, cảnh hòa tan khi sang trang. Bỏ thẻ "TRANG n/N" phủ kín khung và nhãn số trang; tên trang là dòng chữ nhỏ ở góc, mờ đi khi bắt đầu kể. Giảm chuyển động: máy quay đứng yên ở mỗi câu. Ứng dụng điện thoại giữ tranh lia chậm trên nền trời mây. Chi tiết ở `docs/TIEN_DO_HAO_KHI.md`.

## 16. Trang học sinh từ 04/12/2026

Người dùng gửi 19 ảnh và yêu cầu chín việc. Ý chung: chữ ngắn, từ dễ hiểu với học sinh THCS, ít giải thích.

| Việc | Cách làm |
| --- | --- |
| Đồng hồ 10 giây quá ngắn | Em đọc đề trước; bấm "Bắt đầu" hoặc hết thời gian đọc thì máy chủ mới tính 10 giây. Thời gian đọc theo số chữ (`readSeconds`) |
| Bỏ Câu hỏi ôn tập, Tư liệu, Kỳ thi; thêm Thách đấu | Thách đấu và Cửa hàng nằm trên thanh đầu trang. Đường dẫn cũ mở Thách đấu |
| Xóa "Lối tắt học tập nhanh" ở Bảng điều khiển | Đã xóa |
| Xem kết quả quá chi tiết | Chỉ còn tên trận, sao, tổng điểm, điểm trả lời câu hỏi, điểm trận đánh, phần thưởng |
| Xóa "Khám phá thêm (3D)" | Xóa cả mã 3D; bảng và dữ liệu giữ nguyên |
| Tên năm bước | Nghe kể chuyện, Học thẻ kiến thức, Trả lời câu hỏi, Vào trận đánh, Xem kết quả |
| Tên danh hiệu | Học trò, Học trò chăm chỉ, Học trò giỏi, Học trò xuất sắc, Trạng nguyên |
| Hồ sơ dài dòng, chuỗi ngày học luôn 0 | Hồ sơ gọn trong một màn. Mỗi ngày vào học lần đầu: +5 điểm và tính vào chuỗi |
| Bảng xếp hạng ở Bộ thẻ | Chuyển sang Nhiệm vụ |
| Vào trận đánh vẽ 2D xấu, dùng ảnh 7–12 | 12 trận chơi ngay trên tranh vẽ; luật chơi giữ nguyên, lời thoại viết lại ngắn (05/12/2026) |

**Thách đấu** (`DuelScreen` trong `SagaExtras.tsx`, `/api/saga/duels`, bảng `hk_duels`):

- Chọn một bạn cùng lớp hoặc Rồng Con, trả lời 5 câu của các chặng đã học. Bạn được mời trả lời đúng 5 câu đó trong 7 ngày; ai nhiều điểm hơn thì thắng.
- Máy chủ chọn câu, giữ giờ và chấm. Mỗi ngày 3 ván có thưởng vàng.
- Bài kiểm tra thầy cô tổ chức cho lớp hiện cùng trang này.

**Hai chuỗi ngày** (07/12/2026, migration 104):

- **Chuỗi ngày đăng nhập** (`POST /api/game/check-in`): ngày nào em vào trang thì ngày đó được tính, kể cả khi em để trang mở qua đêm. Migration 101 từng tính lại chuỗi này từ các ngày em có điểm.
- **Chuỗi ngày học** (`GameService.markStudy`): ngày nào em làm đúng một thẻ kiến thức, trả lời câu hỏi, đánh trận, làm bài hoặc thi cùng lớp thì được tính.
- **Phục hồi chuỗi** (120 vàng, mỗi tuần 2 lần): thêm lại một ngày em quên để nối chuỗi đăng nhập.

**Tim** (07/12/2026, người dùng: "trái tim có trong hỗ trợ mà ở thanh đầu chưa hiện, cần liên kết với nhau"):

- Em có 5 tim, hiện ở thanh đầu, Cửa hàng và bước 3 · Trả lời câu hỏi; ba chỗ cùng một số do máy chủ giữ.
- Bước 3: mỗi câu sai hoặc hết giờ mất 1 tim. Hết tim thì chưa mở được lượt mới; lượt đang làm vẫn làm tiếp tới khi đủ 6 câu đúng.
- Lấy lại tim: làm đúng một thẻ ở bước 2 được 1 tim (làm lại thẻ cũ cũng được), chờ 4 giờ được 1 tim, hoặc mua "Hồi đầy tim".
- Thách đấu, trận đánh, câu cá không mất tim. Thầy cô tắt tim của lớp thì không hiện và không mất.

**Vào trận đánh trên tranh** (05/12/2026):

- Mỗi trận là một tranh vẽ do nhóm cung cấp (`frontend/assets/battle/*.webp`, `components/portal/BattleMedia.ts`). Nhân vật, ngựa, thuyền, cọc cắt từ chính các tranh (`nhan-vat.webp`, `coc-bach-dang.webp`). Bờ, nước, chỗ đi được, chỗ bắt đầu, việc phải làm và mái nhà che nhân vật khai báo ở `lib/battle-scenes.ts`.
- Luật chơi ở `lib/battle-engine.ts`, dùng chung cho bản web và bản điện thoại. `TopDownCanvas.web.tsx` chỉ vẽ và nhận phím / chạm. Năm kiểu trận giữ nguyên: đánh lui giặc, vườn không nhà trống, đi bàn kế, lặn đục thuyền, Bạch Đằng ba giai đoạn (cắm cọc, nhử giặc, thả bè lửa).
- Dữ liệu 12 trận ở `lib/topdown-chapters.ts`: lời thoại ngắn (`intro`, `outro`; tên người nói lấy từ `SPEAKERS`), một câu chọn kế (`tactic`), câu báo khi làm xong từng việc (`tasks`), trang sổ tay (`handbook`) và câu hỏi sau trận Bạch Đằng về Ô Mã Nhi (`epilogue`).
- Dữ kiện theo Toàn thư như Tiểu Tướng: Đông Bộ Đầu 29/1/1258 (24 tháng Chạp); năm 1283 Trần Quốc Tuấn được giao chỉ huy toàn quân; năm 1289 Ô Mã Nhi được đưa về nước, thuyền đắm, chết đuối. Chuyện chỉ do người đời kể lại thì ghi "Tương truyền". Trận đánh không dùng "Thượng Quốc Công", "Lãnh Mỹ", "A Châu", "50 vạn".
- Cấp trận đánh (máy chủ, `saga.service.ts`) theo số trận đã thắng 0, 1, 3, 5, 7, 9, 11, 12: Lính mới, Lính giỏi, Đội trưởng, Đội trưởng giỏi, Tướng trẻ, Tướng giỏi, Đại tướng, Đại tướng toàn thắng. API và chỗ lưu (`hk_players.appearance.saga_topdown`) giữ nguyên, không có migration.
- Nhân vật và tướng đi cùng chỉ tự đánh khi em đang chơi (đi, chạm hoặc bấm nút trong 3 giây gần nhất), nên đứng yên không thắng được trận nào. Chọn sai kế tối đa 2 sao.
- Bảng chọn trận: 5 thẻ một hàng trên máy tính, 2 thẻ trên điện thoại.
- Đường vào (06/12/2026, người dùng hỏi trận đánh "nằm ở đâu, cần nằm ở mục số 4"): Khóa học → VÀO LỚP → Học → Rồng Con đứng ở chặng → Vào chặng → bảng "Năm bước của chặng" → **4. Vào trận đánh** (mở khi xong bước 3). Mỗi chặng mở trận của chặng đó (`chapterForStageCode`). Trận phủ kín màn hình; lúc này trang không dựng cột mục và thanh mục dưới đáy (`inBattle` trong `StudentApp.tsx`), vì trên điện thoại thanh mục từng đè lên nút Tiếp và nút hành động của trận.
- Bản đồ ở mục Học (06/12/2026, người dùng: "sửa luôn 2 chữ bóng chồng lên nhau"): Rồng Con đứng đúng chặng học tiếp thì chỉ có một bóng chữ "HỌC TIẾP" (hoặc "BẮT ĐẦU") kèm dòng nhỏ "Bấm ô chặng để vào"; trước đây bóng "BẤM Ô CHẶNG ĐỂ VÀO" của Rồng Con nằm chồng lên bóng của ô chặng. Rồng Con đứng ở chặng khác thì vẫn có bóng "BẤM Ô CHẶNG ĐỂ VÀO" riêng.
- Làm đẹp (06/12/2026, người dùng: "làm tiếp trận đánh cho đẹp hơn"; chỉ đổi phần vẽ, luật chơi giữ nguyên): kỹ năng Ván che tên / Giơ khiên là sáu tấm khiên ván quay quanh nhân vật (trước là bong bóng trắng); nhát chém có vệt sáng và tia lửa, khói bụi là đốm mềm, mũi tên có vệt bay; chỗ cần tới có quầng vàng và vòng nét đứt, nhãn gần nhất viền vàng chấm son; thanh máu bo tròn; cánh hoa đào bay trên cảnh ban ngày ở đất liền, đom đóm trên cảnh đêm, bốn góc màn hình tối nhẹ. Nút kỹ năng / nút đánh kiểu huy hiệu đồng, vòng vàng chạy quanh khi hồi chiêu (`hud().cooldownMax`); băng son "VÀO TRẬN" (tên trận, ngày) hiện khoảng 2 giây lúc vào trận; lời thoại hiện dần (bấm Tiếp để hiện hết); bảng chọn kế có dải tranh của trận; bảng thắng trận có băng son, sao bật lên lần lượt, điểm đếm lên. Máy bật giảm chuyển động thì không có cánh hoa / đom đóm, chữ hiện ngay, sao và băng son đứng yên. Không dùng `roundRect`, `createConicGradient`, `ctx.filter` (trình duyệt cũ).
- Lời thoại (06/12/2026, người dùng: "những lời thoại ở đó phải thật chính xác … chứ không phải thoại không"): bỏ hẳn Minh Vũ (nhân vật hư cấu chỉ nói câu đệm như "Mình ra sông Bạch Đằng thôi!"). Mỗi câu là một dữ kiện của chính trận đó: **Rồng Con** kể bối cảnh (ngày, nơi, ai, "Sử chép…", "Tương truyền…" cho chuyện chỉ do người đời kể lại – như Yết Kiêu lặn đục thuyền), nhân vật là người có mặt ở trận ấy (thêm Thượng hoàng Trần Thánh Tông, vua Trần Nhân Tông), lời trong ngoặc kép là lời sử chép lại. Đối chiếu Đại Việt sử ký toàn thư (`ai/data/dvsktt_tran_dynasty_corpus.json`, như Tiểu Tướng), chỗ Toàn thư không chép thì theo Wikipedia tiếng Việt (voi trúng tên ở Bình Lệ Nguyên, chặt cầu Phù Lỗ, 600 quân Thánh Dực ở Đà Mạc, kỵ binh Trình Bằng Phi, phục kích Nội Bàng 11/4/1288). Đã sửa các chỗ lệch Toàn thư: "giặc Phật" (gọi vì chỉ cướp phá rồi đi, không phải "chạy vội không kịp cướp"), Vân Đồn "bắt được quân lương, khí giới" (không phải Trương Văn Hổ đổ thóc xuống biển), Bạch Đằng "400 chiếc thuyền", Đỗ Hành bắt Ô Mã Nhi, Vạn Kiếp 1285 do Hưng Đạo Vương đánh (Lý Quán giấu Thoát Hoan vào "một đồ đồng"), lời Trần Bình Trọng "Ta thà làm ma nước Nam chứ không thèm làm vương đất Bắc" (chữ "ma" theo Toàn thư, người dùng chốt 06/12/2026, migration 102). Trên màn trận, Rồng Con hiện bằng ảnh rồng ở bên phải, nhãn tên xanh; nhân vật bên trái, nhãn son. Tên riêng trong lời thoại đã rà máy với hai nguồn.
- Nhân vật trong tranh cử động theo lời thoại (06/12/2026, người dùng: "hiện tại chỉ có mới 2 nhân vật đi được à còn lại tôi muốn di chuyển và hành động cho giống thoại … tự nhiên có quân địch ngẫu nhiên xuất hiện thì không hay lắm"): người, voi, ngựa, thuyền vẽ sẵn trong tranh được tách ra lớp riêng (tấm `assets/battle/<tranh>-vat.webp`), tranh nền của trận đã xóa họ đi và vá lại nền (mô hình vá ảnh LaMa chạy trên máy, cọc bến bị thuyền che được vẽ nối xuống mặt nước), nên khi đứng yên ở chỗ cũ trông y như tranh gốc. Vị trí và kịch bản ở `frontend/lib/battle-cast.ts`: mỗi đoạn (`intro-0`… theo từng câu thoại mở đầu, `tactic`, `battle`, `wave-1`… theo đợt giặc, `won`, `outro-0`… theo câu thoại kết) giao việc cho nhân vật (đi, quay đầu, chồm lên, nhảy tránh, mờ đi khi lên thuyền, bắn tên chỉ để nhìn, giơ ván che tên); máy quay nhìn vào chỗ câu thoại nói tới. Em bấm Bỏ qua thì các đoạn trước được diễn bù theo thứ tự; chọn kế xong trận tạo lại nhưng nhân vật giữ nguyên chỗ và việc đang làm. Trận Bình Lệ Nguyên làm trước: bốn toán kỵ binh cờ đen tiến lên, người cày dắt trâu tránh đi; kỵ binh bắn vào voi, hai con voi chồm lên, quay đầu chạy giẫm qua hàng quân ta (lính nhảy dạt ra); vua bảo lui xuống thuyền thì voi vua và quân ta đi dần về bến rồi lên thuyền trong lúc em chặn giặc; thắng trận thì thuyền nhổ neo, một toán kỵ binh phi tới bờ sông bắn theo, ván dựng dọc mạn thuyền che tên, kỵ binh ghìm ngựa ở bờ vì không kịp. **Quân địch không còn hiện ra ngẫu nhiên giữa tranh** (`gates`, `waveGates` trong `lib/battle-scenes.ts`): mỗi đợt kéo ra từ một toán quân vẽ trong tranh (toán đó phi lên rồi tách ra từng tên, mờ dần) hoặc từ cửa thành, trại giặc, mép tranh, theo đường vào trận (`lane`) rồi mới đánh – Đông Bộ Đầu từ trại ở bến, các cửa thành, đường phía nam; Phù Lỗ theo đường bên kia sông; Đà Mạc lội lên hai đầu bãi; Hàm Tử, Chương Dương theo dòng sông từ thượng nguồn và hai nhánh bên phải; Vạn Kiếp theo đường lớn phía tây; Vân Đồn từ ngoài biển; Bạch Đằng thuyền giặc xuôi từ thượng nguồn; Nội Bàng kỵ binh phi vào từ mép trên. Kiểm thử `tests/battle-engine.test.cjs`: ô ảnh nằm trong tấm, kịch bản chỉ gọi nhân vật có thật, đường vào trận kết thúc ở chỗ đi được, giặc không hiện ra giữa tranh, kịch bản Bình Lệ Nguyên diễn đúng thứ tự. Thêm nhân vật cho tranh khác: cắt bằng công cụ trong thư mục làm việc ngoài repo (`wt9_tmp/v65/act/cast.py`, mỗi tranh một tệp `cast<số>.py`), xuất tranh nền + tấm nhân vật, rồi viết kịch bản trong `battle-cast.ts`. Đợt 2 (cùng ngày, người dùng: "tiếp tục"): cả 11 bức tranh của 12 trận đều có nhân vật cử động. Phù Lỗ – dân làng gánh thóc, vào nhà rồi đi lánh, đoàn lính đẩy xe thóc về bến, xếp thóc xong thì xuống thuyền, thắng thì hai thuyền xuôi dòng; Đông Bộ Đầu – lâu thuyền của vua và bốn thuyền chiến tiến vào bến khi vua nói "đánh vào Đông Bộ Đầu", quân đã đổ bộ tiến về phía thành; Bình Than – Diên Hồng – Trần Quốc Toản tức giận lúc bóp nát quả cam rồi về chiêu tập quân, thuyền Trần Khánh Dư ghé bờ, các bô lão nhảy lên hô "Đánh!"; Đà Mạc – thuyền hai vua cùng ba thuyền hộ tống rút đi (tiễn xong thì đi xa), Trần Bình Trọng ra lệnh, quân Thánh Dực hưởng ứng, ông khẳng khái ở lời cuối; Hàm Tử, Chương Dương (chung một tranh, mỗi trận một kịch bản riêng `chapters`) – quân trong trại xuống thuyền, hai thuyền ở bến chở quân ra sông, thắng thì dân trên bến Chương Dương reo mừng; Vạn Kiếp – đoàn quân Thoát Hoan đang rút trên đường xa, từng khúc quay lại đánh (cổng của các đợt giặc), Hưng Đạo Vương ra lệnh; Vân Đồn – thuyền ở bến ra phục, người ở kho khuân vác suốt trận (việc lặp lại `repeat`), thắng thì chở lương bắt được về; Vạn Kiếp ban đêm – chàng trai trên thuyền nhỏ nhảy xuống nước lặn đi khi vào trận, Hưng Đạo Vương và ông lão mừng khi thuyền giặc chìm; Nội Bàng – kỵ binh Trình Bằng Phi trên đường núi, đặt bẫy xong thì phi xuống sa vào bẫy ngựa; Bạch Đằng – Hưng Đạo Vương chỉ tay ra sông bày kế, lính ra bờ sông. Kịch bản còn chờ việc em vừa làm xong trên tranh (`task-<mã việc>`). Tranh đêm / chiều cắt với ngưỡng nét viền riêng (`thr`), hình vẽ xa mờ trong sương cắt theo độ tối so với nền (`mode: dark`), cờ nhỏ nét nhạt thì ép lấy (`force`). Đợt 3 (người dùng gửi ảnh lời kết Bình Lệ Nguyên: "khi nói lui binh là phải lui cho nhanh khi xong mới tới câu khác", "làm rõ che chắn như thế nào", "sao quân làng không đi hết khi quân giặc đến"): **câu thoại chờ nhân vật diễn xong** – đoạn kịch bản có `wait: true` thì nút Tiếp đổi thành "Đang diễn…" (vẫn bấm được; bấm rồi thì diễn xong tự sang câu sau), tối đa 12 giây; dùng cho voi bỏ chạy, lui quân, thuyền rời bến, tướng ra lệnh… ở các trận. Bình Lệ Nguyên: câu "Lui quân xuống thuyền" giờ lui thật nhanh (khoảng 7 giây: voi vua, quân lính, người ở bến quanh lều thóc và người lính trên cầu tàu đều xuống thuyền), mục tiêu trận đổi thành "Chặn kỵ binh giặc để thuyền vua kịp rời bến"; thắng trận thì nhân vật của em cùng tướng đi theo xuống thuyền (`heroBoards`), thuyền vua ra giữa dòng, Lê Tần đứng ở mũi thuyền (`ride`); lời kết 1 có nhãn tên "Lê Tần", "Thuyền vua" (`label`), Lê Tần giơ hàng ván thuyền về phía toán kỵ binh trên bờ, tên bắn tới cắm cả vào ván (`shield` có `from`); lời kết 2 thuyền vua lui nhanh khỏi tranh. Phù Lỗ: hai thuyền xuôi dòng nhanh đúng câu "lui về giữ sông Thiên Mạc"; các cảnh tiến / lui ở Đông Bộ Đầu, Đà Mạc, Hàm Tử, Chương Dương, Vân Đồn, Nội Bàng cũng nhanh hơn.
- Kiểm thử `frontend/tests/battle-engine.test.cjs`: "học sinh máy" chơi cả 12 trận theo bốn kiểu (đúng / sai kế, nhanh / chậm, có / không dùng kỹ năng) đều thắng; đứng yên thì không thắng.

**Thi cùng lớp** (05/12/2026, người dùng: "làm tiếp phần thách đấu và làm mã PIN do thầy cô tổ chức"; `components/portal/SagaLive.tsx`):

- Đầu trang Thách đấu có ô "Thi cùng lớp": em nhập mã PIN 6 số thầy cô chiếu trên bảng, xem tên phòng, chọn hình (và biệt danh nếu thầy cô cho đổi) rồi vào phòng chờ. Phòng đã khóa thì bấm "Xin vào phòng" và chờ thầy cô duyệt (trang tự hỏi lại mỗi 5 giây).
- Trong trận: đồng hồ theo giờ máy chủ, đáp án có hình khối và chữ cái giống màn chiếu (thứ tự có thể xáo theo từng máy). Thầy cô ẩn câu hỏi trên máy học sinh (mặc định) thì em chỉ thấy nút hình – màu. Câu chọn một đáp án bấm là gửi; câu nhiều đáp án, điền, sắp xếp, bản đồ thì bấm Gửi. Sau mỗi câu: đúng / sai, điểm, đáp án, hạng; cuối trận: bục vinh quang, hạng của em, điểm thưởng; xem lại từng câu.
- Rời tab khi đang trả lời thì thầy cô thấy cảnh báo (nếu phòng bật). Em rời trang giữa trận thì bấm "Vào lại". Đường dẫn có `?pin=` mở thẳng Thách đấu với mã đã điền (mã chỉ dùng một lần).
- Máy chủ là phần thi đấu trực tiếp có sẵn (`/api/live`, kênh `/api/live/ws`, `hooks/use-live-room.ts`): giữ giờ, chấm điểm, trao thưởng; không có migration mới. Màn chiếu của giáo viên ghi "mục “Thách đấu”, nhập mã PIN".

## 17. Vòng chặng mới: câu hỏi trong video, quiz tổng 15 phút, Xếp diễn biến (09/12/2026)

Người dùng gửi ảnh từng màn và chọn qua câu hỏi. Migration 107 (`107_cau_hoi_video_quiz_tong_xep_dien_bien.sql`, nội dung sinh bằng `wt9_tmp/r1210/tao_107.py`).

- **Bước 1 · Nghe kể chuyện**: video "Rồng Con kể chuyện" và bản "Đọc từng trang" có 3 – 5 câu hỏi xen giữa (`content.checks`: `page` = trang đứng trước câu hỏi). Video dừng ở cuối trang có câu hỏi; em trả lời (máy chủ chấm ở `POST /api/saga/stages/:id/story/check`, ghi lần trả lời đầu vào `hk_players.appearance.saga_story`, gửi lại đáp án đúng và lời giải thích) rồi bấm Xem tiếp. Không còn nút Bỏ qua; chưa có sao thì chỉ quay lại / nhảy tới chương đã xem (chương xa nhất nhớ trên máy). Tốc độ x1 – x1,5 – x2 (`playbackRate`, giọng giữ cao độ). Bản đọc: trang mới phải đọc 4 – 20 giây (8 chữ mỗi giây) mới bấm Trang sau. Xem / đọc xong: `POST …/story/done` – máy chủ kiểm đủ câu đã trả lời, lần đầu ghi lúc xong, trao 5 điểm kinh nghiệm (lý do `lesson`, khóa `hq:story:<chặng>`) và giao diện hiện ngôi sao "đã xem xong". Câu cá chỉ mở khi đã xem xong (chặng đã câu cá trước ngày này không bắt xem lại).
- **Bước 2 · Học thẻ kiến thức rồi bài quiz tổng**: phiên `practice` kiểu v3 (`QuizState`): mọi câu của chặng (trắc nghiệm, ghép cặp, xếp thứ tự, chọn trên bản đồ, chiến thuật) xen câu điền của từng thẻ; một đồng hồ 15 phút cho cả bài (`started_at` + `limit_ms` do máy chủ giữ; Đồng Hồ Cát +1 phút); mỗi câu trả lời một lần; hết giờ thì câu còn lại tính là chưa làm. Đúng từ 6 câu là qua; sao theo độ chính xác (≥ 95%: 3 sao, ≥ 75%: 2 sao); nộp sớm được thưởng điểm theo số giây còn lại. Sai một câu mất một tim như trước. Phiên kiểu cũ (10 giây mỗi câu) đang mở thì bị thay bằng phiên mới (14/12/2026: mọi phiên kiểu cũ đã xóa ở migration 112, xem mục 26).
- **Bước 3 · Xếp diễn biến**: phiên `timeline` (`TimelineState`: `order` chỉ máy chủ biết, `deck` đã xáo, `locked`); lệnh `check` gửi sự kiện của từng ô; ô đúng khóa lại kèm mốc thời gian, thẻ sai về khay, mỗi thẻ sai một lỗi. Xong: 3 sao khi không sai, 2 sao khi sai tối đa 2 lần; 20 điểm kinh nghiệm lần đầu (`hq:timeline:<chặng>`); ghi `timeline_best`, `timeline_tries`, `timeline_passed_at`. Trận đánh mở khi xếp xong; chặng không có trận hoàn thành ngay lúc này.
- **Hoàn thành chặng** cần: học đủ thẻ, qua quiz tổng, xếp xong diễn biến và (nếu có) thắng trận. Học sinh đã qua phần trả lời câu hỏi cũ coi như đã qua quiz tổng; chặng đã hoàn thành coi như xong mọi bước.
- **Thanh bước** (`SagaSteps.tsx`) ở cả năm màn: năm vòng tròn nối nhau, Bước trước / Bước sau; Bước sau chỉ mở khi máy chủ báo đã mở. Màn trận đánh toàn màn hình có nút "Bước 4/5" về bước 3.
- **Bản đồ**: một lần bấm phím → / ↓ (hoặc nút "Chặng sau", hoặc bấm thẳng ô đã mở) là Rồng Con tự đi tới chặng kế; tới nơi đứng giữa ô chặng, vẽ trên cùng. Từ 10/12/2026 phím cách như Enter: mở bảng chặng nơi Rồng Con đang đứng (đang đi thì tới nơi mới mở); xong chặng quay lại bản đồ thì Rồng Con tự đi tới chặng học tiếp.

## 18. Vòng chặng bốn bước, video kiểu H5P, quiz kiểu Moodle, trang kết quả chi tiết (12/12/2026)

Người dùng gửi 14 ảnh (ảnh mẫu H5P, ảnh quiz và trang khóa học eLearning VLU, trang Năng lực & Lộ trình ôn tập). Migration 108 chỉ sửa hai câu Hướng dẫn của học sinh; bốn bước do máy chủ tính từ tiến độ đã lưu (`steps()` trong `saga.service.ts`: `next` ∈ order | lesson | practice | battle | summary).

- **Bước 1 · Nghe kể chuyện** (`SagaOrder.tsx`, `SagaStoryVideo.tsx`): câu hỏi hiện trong khung video; chọn sai → "Nghe lại câu này" tua về đúng câu có đáp án (`lineCues`), phụ đề tô vàng câu đó, nghe xong hỏi lại; đúng mới có sao của câu. Bản đọc: chọn sai thì tô vàng câu có đáp án (`story-line-hl`) rồi hỏi lại. Máy chủ lưu từng lần chọn (`saga_story.a[câu]`: `c`, `ok`, `f` = đúng ngay lần đầu, `x` = các lựa chọn sai). Hết video là `StoryFinale`: Xếp diễn biến (`TimelineBoard` của `SagaTimeline.tsx`, phiên `timeline` như cũ) → bảng tổng kết (đúng ngay 100, đúng sau khi nghe lại 50; xếp diễn biến max(n·20, n·100 − lỗi·20)) → hộp "Kết thúc?" → `story/done` (máy chủ từ chối khi còn câu sai hoặc chưa xếp xong) → ngôi sao, rồi nhận nhiệm vụ và câu cá như trước.
- **Bước 2 · Học thẻ kiến thức rồi quiz tổng kiểu Moodle** (`SagaSeal.tsx`, `QuizScreen` trong `SagaLearn.tsx`): tổng quan (luật, các lượt, điểm cao nhất thang 10) → bài làm có khung "Điều hướng bài làm" (đồng hồ, ô số câu) → "Tóm tắt bài làm" → "Nộp bài và kết thúc" (`type: 'submit'`, câu để trống tính sai) → trang xem lại từng câu (Em chọn / Đáp án đúng / lời giải; câu để trống cũng có đáp án đúng nhờ `solutionOf`). Trả lời hết câu thì bài tự nộp. Qua từ 6/10 câu.
- **Bước 3 · Vào trận đánh** (`SagaPlay.tsx`, `TopDownGameScreen.tsx`): mở khi qua quiz tổng (máy chủ kiểm `practice_passed_at`); chưa qua thì có nút "Về bước 2: Học thẻ và quiz tổng".
- **Bước 4 · Xem kết quả** (`SummaryScreen` trong `SagaLearn.tsx`, `GET /api/saga/stages/:id/summary`, `POST …/analysis`): bảng cách tính điểm (quiz: điểm câu đúng / tối đa, thưởng nộp sớm ghi riêng), biểu đồ từng phần (≤ 100 %), mức nắm từng mục tiêu theo lượt quiz tốt nhất, việc đã làm ở bước 1 – 3, điểm mạnh / phần cần ôn / việc nên làm (nút mở đúng bước), Tiểu Tướng nhận xét (AI chỉ dùng số liệu của trang; chưa bật thì vài câu ngắn), so với bài kiểm tra đầu vào của Năng lực & Lộ trình ôn tập (`loadAdaptiveState`), phần thưởng.
- **Thanh bước** (`StageBar` / `StepNav` trong `SagaSteps.tsx`): đường dẫn Bản đồ Phần › chặng › Bước n/4, tên bước + trạng thái, bốn thẻ bước; cuối trang Bước trước / Bước sau. Bước 1 có thêm dòng bước nhỏ (Xem chuyện · Xếp diễn biến · Nhận nhiệm vụ · Câu gợi ý).
- **Bảng chặng trên bản đồ** (`StageSheet` trong `SagaHome.tsx`): "Trọng tâm: em sẽ học được gì" – mục tiêu đánh số, dưới mỗi mục tiêu là các thẻ kiến thức của nó; tóm tắt; bốn bước gọn; một dòng thưởng lần đầu; nút "Bước n: …" theo bước học tiếp.
- Kiểm thử: `backend/test/saga.spec.ts` (28), `backend/test/migrations.spec.ts` (108), `frontend/tests/student-nav.test.cjs`. Chạy thử trên trình duyệt: `wt9_tmp/v65/s204_bon_buoc.cjs` [video | doc | quiz | ketqua | bang | tran] ở 1366 × 768 và 390 × 844.

## 19. Một trang bản đồ, trận đánh một nút quay lại, quiz nộp ở trang Tóm tắt (12/12/2026, lần 2)

Người dùng gửi 5 ảnh: trang "Lộ trình Hành trình" hiện ra sau khi thoát trận đánh (người dùng: "bị lặp lại này hay tạo mới gì á thì xóa đi"), hai nút quay lại trên thanh trận ("trong trận đánh quá trời chỗ quay lại"), và trang "Summary of attempt" của Moodle cho bài quiz tổng (chọn "Cả hai cách trên"). Không đổi cơ sở dữ liệu.

- **Một trang bản đồ**: đã xóa `CampaignScreen`. `StudentApp` mở `HomeScreen` cả khi đường dẫn có `?c=`; bảng chặng mở theo đường dẫn (`?c=phần&s=chặng`, `nav.go(…, 'params')`), nên từ một bước bấm tên chặng là về trang chủ có bảng chặng đó, bấm "Bản đồ Phần n" là về trang chủ không có bảng. `?c=2` / `?c=3` đưa đầu phần đó lên sát mép trên khung cuộn (`reveal(…, 'start')` trong `SagaKit.tsx`): cuộn ngay khi bản đồ hiện, cuộn lại khi một phần đổi cỡ trong lúc tải và tới 2 giây sau khi trang đầu cùng ba phần đã tải xong; về sau mở / đóng bảng chặng hay mở hòm không cuộn trang. **Lịch sử trình duyệt một mục bản đồ** (cùng ngày, rà lại): trước đây thoát trận rồi bấm quay lại vẫn gặp bản đồ kèm bảng chặng (lịch sử có hai mục bản đồ). Nay `StageSheet` bỏ `?s=` khỏi mục bản đồ (`nav.go(…, 'params')`) ngay trước khi mở bước, nút "Về bản đồ" ở kết quả dùng `nav.back` như thoát trận và "Bản đồ Phần n": cả ba quay về đúng mục bản đồ cũ (`router.back`), bấm quay lại tiếp là rời bản đồ. Từ một bước bấm quay lại của trình duyệt thì về bản đồ, bảng chặng đã đóng. **Nút về bảng chặng** (lần "tiếp tục" sau đó): tên chặng ở thanh bước, "Thông tin chặng" cuối bước 1 và "Chặng tiếp" ở bước 4 vẫn tạo mục bản đồ thứ hai (mục bản đồ cũ đã không còn `?s=` nên `nav.back` không khớp, rơi về `nav.go(…, 'replace')`): đóng bảng rồi bấm quay lại vẫn gặp bản đồ – đã đo trên bản cũ, cả ba nút đều sai. Nay `back` trong `StudentApp.tsx`: mục liền trước là bản đồ (cùng trang học sinh, `tab=chien-dich`, có `?c=`, chưa vào bước) thì gửi `SET_PARAMS` có `source` là khóa mục đó (phần, chặng) rồi `router.back()` – hai lệnh cùng vào hàng đợi điều hướng của expo-router nên chạy đúng thứ tự, lịch sử trình duyệt lùi một mục rồi mới ghi đè địa chỉ. "Chặng tiếp" dùng `nav.back` thay `nav.go(…, 'replace')`. Kết quả: về bảng chặng (của chặng này hay chặng tiếp) trên chính mục bản đồ cũ; đóng bảng rồi bấm quay lại là rời bản đồ; mở lại một bước rồi bấm quay lại hai lần là bản đồ rồi rời bản đồ; tiến lại (forward) là bản đồ có bảng chặng. "Chặng tiếp" chỉ có khi chặng sau mở nhờ chặng này (`unlock_after`), nên luôn cùng phần. Thử: `wt9_tmp/v65/s206_lich_su_bang_chang.cjs` (1366 và 390 px), `wt9_tmp/pw/kt_lich_su_bang_chang.cjs` (WebKit iPhone 13 chạm thật, Firefox). Cùng lần: đang ở bản đồ mà bấm lại mục "Học" (mục đang chọn) cũng đẩy thêm một mục bản đồ – nay `pick` chọn lại mục đang mở khi chưa vào bước thì dùng `nav.go(…, 'params')` (đóng bảng chặng, không thêm mục). Kịch bản Chrome phải bấm thật (`b.click` theo tọa độ): Chrome bỏ qua khi quay lại các mục mà trang thêm lúc chưa có thao tác thật của người dùng (`el.click()` qua CDP, phím Esc không tính), nên kịch bản bấm giả có lúc nhảy về trang trước đó của bộ thử – bản cũ cũng vậy, không phải lỗi của trang.
- **Trận đánh**: thanh trận chỉ còn một nút quay lại (`topdown-exit`, nhãn "Về bản đồ Hành trình", chữ "Bản đồ" trên màn rộng) – `nav.back('chien-dich', { c, s: null, v: null })`; "Bước 3/4 · tên trận" là chữ trong ô tên trận (`topdown-step`, không bấm được); bảng thua và nút sau trận 12 ghi "Về bản đồ". Đã bỏ `onPrevStep`.
- **Quiz tổng**: máy chủ không tự nộp khi trả lời câu cuối (`actQuiz` trả `finished: null`, phiên vẫn `active`, `index` = số câu); chỉ nộp khi `submit` hoặc `timeout`. Trang làm bài: hết câu cuối → "Kết thúc bài làm…" → trang Tóm tắt; vào lại lượt đã làm hết câu cũng mở thẳng trang Tóm tắt. Trang Tóm tắt: bảng Câu | Trạng thái, rồi "Quay lại bài làm" và "Nộp bài và kết thúc" giữa trang, xếp dọc. Trang xem lại: bảng Câu | Trạng thái | Điểm (thang 1: 1 / 0,5 / 0), bấm một dòng mới mở em chọn gì, đáp án đúng, thứ tự / cặp đúng và lời giải.
- Kiểm thử: `backend/test/saga.spec.ts` (`playQuiz` kiểm tra không tự nộp rồi gửi `submit`), `frontend/tests/student-nav.test.cjs`. Chạy thử trên trình duyệt: `wt9_tmp/v65/s205_ban_do_quiz.cjs` [quiz | tran | ban-do] ở 1366 × 768 và 390 × 844.

## 20. Mười bảy chỗ sửa theo ảnh của người dùng (13/12/2026)

Người dùng gửi 17 ảnh (12/12/2026 tối). Migration 109.

- **Bước 1 · Nghe kể chuyện**: bỏ dòng "Nguồn: …" và dòng "Rồng Con và lời kể là phần sáng tạo…" (cả video, bản đọc và phần Quân lệnh). **Nhân vật đi theo phụ đề**: `lib/story-cast.ts` dò tên người (`PEOPLE`: tên → chân dung, phe ta / giặc) và địa danh (`PLACES`: tọa độ trên ba bản đồ) trong câu đang đọc; `components/portal/SagaCast.tsx` cho người được nhắc trượt vào trang chân dung / trang cảnh (`CastCameos`, `CastFigure`) và cho quân cờ của hai bên đi tới địa danh trên trang bản đồ (`CastMap`, `MapToken`, `PlacePing`). Bản đọc cũng vậy: câu đang đọc được tô, tự sang câu sau theo độ dài câu, bấm câu nào đọc câu đó. **Lần xem đầu không tua vượt** (chỉ xem lại đoạn đã xem; mốc xa nhất nhớ theo từng học sinh, `donga_story_reach_<id>_<chặng>`), xem xong mới tua tự do. **Câu hỏi hiện ở mọi lần xem**: câu đã đúng lần trước được hỏi lại, máy chủ chấm nhưng không đổi kết quả lần đầu (`replay: true`).
- **Xếp diễn biến sai 3 lần thì học lại** (`TIMELINE_MAX_MISTAKES = 3` trong `saga.service.ts`, `TIMELINE_MAX` trong `SagaTimeline.tsx`): lượt hỏng (`failed`, 0 điểm), `relearn.timeline` bật; em xem lại câu chuyện và trả lời lại các câu hỏi (`run.r` nhớ câu đã trả lời lại) – xong thì `relearn_done` và được xếp lại. Không sai: 3 sao, sai 1 – 2 lần: 2 sao. Sự kiện để xếp phải có trong lời kể: migration 109 thay sự kiện của 7 chặng (Hàm Tử, Chuẩn bị 1287 còn 5 sự kiện).
- **Dải phần nhỏ bấm được**: "Xem chuyện › Xếp diễn biến › Nhận nhiệm vụ › Câu gợi ý" là các nút 44 px (`order-part-*`), phần chưa tới có ổ khóa; xem xong luôn có "Nhận nhiệm vụ" (câu cá) và "Sang bước 2".
- **Bước 2 · quiz tổng kiểu Moodle**: bỏ 4 ô thẻ và các ô ấn "1 2 3 4" (`SagaSeal.tsx` đã xóa, `LessonScreen` không dùng). Tổng quan: số lượt cho phép 3, lấy điểm cao nhất, bảng các lượt (Xem lại), "Bắt đầu làm bài" / "Làm lại (lượt n/3)"; trang làm bài có **mọi câu trên một trang** (`QuestionBlock`), chọn đáp án chỉ lưu nháp (`type: 'save'`, `slot.draft`), nộp bài mới chấm (`finishQuiz`; ghép cặp đúng n − 1 cặp được 0,5); trang xem lại mặc định lọc câu sai. Hết 3 lượt (`quizUsed` đếm lượt sau mốc `qw`) thì xem lại video và trả lời lại câu hỏi để có 3 lượt mới (`relearn.quiz`). Hết tim: khung "Em hết tim rồi" chỉ tới "Xem lại video" – mỗi câu hỏi video trả lời đúng được 1 tim (`heartBack`).
- **Bước 4 · Xem kết quả**: phép tính nhân trước rồi cộng / trừ, có cả thưởng nộp sớm; điểm quiz của lượt cũ thiếu `points` tính lại từ số câu đúng (trước đây "Quiz tổng 0 %"); băng kết quả sáng (trời nhạt → kem, viền vàng, chữ đỏ son); **biểu đồ mạng nhện** (`SpiderChart` có `axes`); **bản đồ đánh giá** (`AssessMap`: mục tiêu × câu hỏi video / xếp diễn biến / quiz tổng → mức nắm; bằng chứng tính ở `summary()`: câu hỏi video theo `checks[].objective` – đúng ngay 1, đúng sau 0,5; xếp diễn biến theo `timeline_objective`; câu quiz đúng 1, đúng một phần 0,5) + "Em đã biết / Cần ôn"; bấm tên thẻ mở khung đọc thẻ (`CardSheet`, `GET /api/saga/stages/:id/lesson`) – "Bộ thẻ" là thẻ nhân vật nên không gửi em sang đó. Nút "Mở Bước n" mở mục lịch sử mới; quay lại của trình duyệt về trang kết quả.
- **Điều hướng bước**: mọi lần chuyển bước dùng `'push'`; `back` trong `StudentApp.tsx` lùi qua mọi mục bước của cùng chặng về mục bản đồ (`POP` với `count`, `SET_PARAMS` trước lên mục bản đồ).
- **Tiểu Tướng không nói địa danh hiện nay**: `stripModernPlaces` (`backend/src/ai/ai-text.ts`) gỡ "(nay thuộc …)", "(… ngày nay)", "thuộc tỉnh …", tên tỉnh / thành hiện nay trong ngoặc khỏi câu trả lời, câu gợi ý, tên nguồn trước khi lưu; lời nhắc hệ thống dặn chỉ dùng tên sử chép. Dữ liệu AI (`ai/data/game_content.json`, `knowledge_base.json`, `ai/context_manager.py`, `ai/data_splitter.py`) đã bỏ các chú thích này; mô hình `.joblib` không sửa, bộ lọc lúc chạy chặn.
- **Cột Mục học tập** theo bầu trời của nền (`sideBg` từ `SKIES`), băng tên đỏ chữ vàng, mục trắng đậm viền.
- **Mặt trời / trăng theo giờ**: `skyClock` (sáng 5 giờ 30 – 12 giờ bên trái lên dần, 12 – 18 giờ 30 bên phải xuống dần, tối trăng tròn có sao), `dayClock` đổi mỗi phút, không hoạt ảnh. Trang có cột Mục học tập: `SideSky` dưới các mục của cột (chỉ khi đủ chỗ); trang không có cột: nằm cao ở lề trời (`cy = h × (0,115 − 0,055 × rise)`), trên tầng mây xa. Đêm chỉ ngả xanh nhẹ ở phía trên, trang vẫn sáng. Trên điện thoại nội dung che gần hết nền nên mặt trời / trăng chỉ lộ ở mép trên.
- Kiểm thử: `backend/test/saga.spec.ts` (3 lượt quiz, học lại, xếp sai 3 lần, câu hỏi video hồi tim), `backend/test/ai_text.spec.ts` (địa danh), `frontend/tests/student-nav.test.cjs`. Chạy thử trên trình duyệt: `wt9_tmp/v65/s208_vong_1213.cjs` [cast | buoc1 | quiz | ketqua | tim | nen], `wt9_tmp/v65/s209_troi_gio.cjs` (sáng / trưa / chiều / tối; `LOAI=card | yeu`, `W=390 H=844`).

## 21. Quiz như Moodle (tổng quan, trang Xem lại), ảnh chibi 2D, mặt trời ở trang công khai (13/12/2026, lần 2)

Người dùng gửi 6 ảnh (ô nhân vật bị Rồng Con che, chân dung "3D", bảng Tóm tắt bài làm trống nhiều, khối "Xem lại câu sai", trang review và trang tổng quan của Moodle) và báo nút "Về bản đồ" bị lặp ở trang kết quả. Không đổi cơ sở dữ liệu.

- **Quiz tổng**: trang tổng quan theo trang bài kiểm tra Moodle sau khi làm – nút "Làm lại bài (lượt n/3)" ở đầu trang, số lượt cho phép, cách tính điểm, bảng Lượt | Trạng thái | Số câu đúng | Điểm / 10 | Xem lại (lượt cao nhất tô nền), "Điểm cao nhất". Nộp bài (hay hết giờ) xong về trang tổng quan, có một dòng kết quả của lượt vừa nộp. "Xem lại" mở trang riêng `QuizReview` – một mục lịch sử mới có `?n=` số lượt (`SagaRoute.n`, `go` / `back` trong `StudentApp.tsx` mang theo `n`): bảng thông tin lượt làm, mọi câu mở sẵn (ô trái trạng thái và điểm, phương án em chọn ✓ / ✗, đáp án đúng, thứ tự em xếp / cặp em ghép so với đáp án, lời giải), khung "Điều hướng bài làm" (ô số câu xanh / vàng / đỏ) và "Kết thúc xem lại" (`nav.back` về tổng quan). Máy chủ gửi kèm `answer` (câu trả lời đã nộp của câu đã chấm) và `started_at` của phiên (`quizView`). Bảng Tóm tắt bài làm ba cột Câu | Câu hỏi | Trạng thái.
- **Trang kết quả**: bỏ nút "Về bản đồ" riêng (`summary-map`); về bản đồ bằng nút cuối thanh Bước trước / Bước sau.
- **Ảnh chibi 2D**: `CHIBI_HEAD` / `CHIBI_FULL` trong `HallMedia.ts` (đầu cắt bằng `wt9_tmp/cast/crop_heads.py`, tìm vùng da lớn nhất ở nửa trên ảnh; Ngột Lương Hợp Thai và Trần Thánh Tông chỉnh khung tay). `Portrait` (SagaKit) hiện ảnh chibi khi có, thẻ chưa mở vẫn là bóng tối. Danh sách nhân vật theo phụ đề (`lib/story-cast.ts`) không còn gắn ảnh; ô nhân vật chỉ hiện cho người có ảnh (`hasHead`), nhân vật đứng chọn người có ảnh toàn thân (`castArt`); thêm "các bô lão". Ba ảnh toàn thân cũ đặt nhầm tên (Thoát Hoan, Trần Thánh Tông, Ô Mã Nhi) dùng đúng người; trang về Trần Quang Khải, Trần Nhật Duật, Yết Kiêu dùng tranh cảnh.
- **12 nhân vật người dùng gửi thêm (lần 3 cùng ngày, `Downloads/12_nhan_vat_chibi_3D`, tên tệp ghi rõ nhân vật)**: ảnh toàn thân WebP 480 × 720 (`assets/student-hall/<mã>.webp`, cùng cỡ hình với ảnh cũ: cao khoảng 94 % khung, chân cách đáy 12 px) và đầu 200 × 200 (`assets/cast/<mã>.png`) – `wt9_tmp/cast/process12.py` (vùng da lớn nhất ở nửa trên ảnh là mặt; A Truật, Hốt Tất Liệt, Yết Kiêu chỉnh khung tay vì máy nhận nhầm bàn tay / cánh tay). Ba ảnh tên cũ đặt nhầm đổi tên đúng người (`tran-thanh-tong.png`, `thoat-hoan.png`, `o-ma-nhi.png`); `HALL_ART.tranQuangKhai`, `tranNhatDuat`, `yetKieu` nay là ảnh đúng người (trang chủ, trang truyện). Bộ thẻ đủ 14 ảnh chibi.
- **Bố cục trang chân dung của video**: Rồng Con sát mép phải; chân dung tròn xếp cột trong khoảng trống giữa nhân vật đứng và Rồng Con, cỡ theo khoảng trống, nhãn tên tối đa hai dòng; nhân vật đứng có nhãn tên (màn rộng từ 560 px).
- **Mặt trời / trăng ở trang công khai**: ở hàng thanh đầu (`pub` trong `CloudSky`): máy tính 25 % (sáng) / 75 % (chiều, tối) bề ngang, điện thoại giữa logo và lá cờ.
- Kiểm thử: `frontend/tests/student-nav.test.cjs`, `backend/test/saga.spec.ts` (`answer`, `started_at`). Chạy thử: `wt9_tmp/v65/s210_vong_1213b.cjs` [cong-khai | quiz | video | ketqua], `s211_bo_the.cjs` (Bộ thẻ).

## 22. Đủ ảnh chibi, Bộ thẻ bỏ Huy chương, Tin nhắn lên thanh đầu (13/12/2026, lần 4)

Người dùng gửi 12 ảnh chibi có tên (`Downloads/12_nhan_vat_Dai_Viet_Mong_Nguyen`: Linh Từ, Trần Nhật Hiệu, Hà Bổng, Đỗ Khắc Chung, Đỗ Hành, Trần Ích Tắc; Thành Cát Tư Hãn, Mông Kha, Triệt Triệt Đô, Trương Văn Hổ, Phàn Tiếp, Trình Bằng Phi): "cập nhật thêm những ảnh này … kiểm tra bộ thẻ, video, bài học, chặng xuất trận … áp dụng cho toàn bộ", "ở bộ thẻ có huy chương thì xóa", "tin nhắn đang nằm ở trong khóa học, chuyển ra header". Không đổi cơ sở dữ liệu.

- **Ảnh**: toàn thân WebP 480 × 720 ở `assets/student-hall/<mã>.webp`, đầu 200 × 200 ở `assets/cast/<mã>.png` (`wt9_tmp/cast/process24.py`; Thành Cát Tư Hãn chỉnh khung tay). Nay **mọi người trong `lib/story-cast.ts` đều có ảnh đầu** (`CHIBI_HEAD`), chỉ Trần Bình Trọng, Trần Quốc Toản và các bô lão không có ảnh toàn thân. Phe theo nhóm thư mục người dùng gửi (Trần Ích Tắc ở nhóm Đại Việt).
- **Video / bản đọc**: nhân vật đứng và chân dung tròn tự dùng ảnh mới (ví dụ trang "Hai chữ nhập Tống" hiện Trần Nhật Hiệu, trang có Phàn Tiếp, Trình Bằng Phi hiện hai chân dung).
- **Thẻ kiến thức (trang kết quả)** và **lời thoại trận đánh**: dưới lời thẻ / cạnh tên người nói có chip ảnh của người được nhắc trong câu (`CastChips` trong `SagaCast.tsx`: chỉ người có ảnh, bỏ người đang nói, không hoạt ảnh; trận đánh tối đa 3 – điện thoại 2). Người nói trong trận vẫn là chân dung tròn như cũ (đều đã có ảnh).
- **Câu hỏi** (14/12/2026, người dùng: "tiếp tục"): bài quiz tổng ở bước 2, trang Xem lại và Thách đấu hiện chip ảnh dưới câu hỏi cho người **có đúng tên trong câu** (`CastChips exact`) – câu gọi bằng tước hiệu ("Hoài Văn hầu là ai?") không hiện chip, vì nhãn tên sẽ lộ đáp án; chỉ xét chữ câu hỏi, không xét phương án.
- **Tước hiệu** (14/12/2026, cùng lần "tiếp tục"): `lib/story-cast.ts` nhận thêm tên khác có trong lời kể – "Trấn Nam vương" (Thoát Hoan), "vua Nguyên" (Hốt Tất Liệt – làm vua nhà Nguyên 1271–1294), "Trần Khâm" (Trần Nhân Tông), "Thái tử Hoảng" (Trần Thánh Tông), "Nhân Huệ Vương", "Chiêu Văn Vương" viết hoa. Tước hiệu **đứng một mình** thì tính theo cuộc kháng chiến của chặng (`peopleIn(text, campaignNo)`, bảng `BARE`): "Thái tử" ở phần 1258 là Thái tử Trần Hoảng (sau là vua Trần Thánh Tông); "Thượng hoàng" ở phần 1285 và 1288 là Trần Thánh Tông (nhường ngôi năm 1278, mất năm 1290) – hội nghị Diên Hồng, hỏi tội Trần Khánh Dư ở Vân Đồn; phần 1258 không tính "Thượng hoàng" (câu về Trần Thừa nói năm 1226); có tên viết hoa ngay sau thì không đoán. Đo trên toàn bộ chữ của trang học sinh: 26 câu thêm đúng người, không câu nào gán sai. Video, bản đọc, bản đồ, thẻ kiến thức và lời thoại trận đánh đều truyền `campaignNo`; câu hỏi (`exact`) không đổi.
- **Bộ thẻ**: bỏ khối "Huy chương" (huy hiệu thành tích vẫn có ở Hồ sơ / Nhiệm vụ).
- **Tin nhắn**: là mục thứ 6 trên thanh đầu (Bảng điều khiển, Khóa học, Thách đấu, Cửa hàng, Trợ lý học tập, **Tin nhắn**, Hồ sơ, Trợ giúp), có số tin chưa đọc; cột Mục học tập và thanh dưới đáy điện thoại còn Học, Nhiệm vụ, Bộ thẻ; danh sách lớp ở Khóa học không còn nút Tin nhắn riêng. Học sinh chưa vào lớp vẫn mở được Tin nhắn. 01/01/2027 (người dùng: "tin nhắn bên trang học sinh làm giống giáo viên"): Tin nhắn là hộp thư như của giáo viên, dùng chung phần hộp thư (`useMailbox`, `MailRow`, `InboxView`, `MessageView`, `ComposeSheet` trong `ShareInbox.tsx`) – nút thư mục "Hộp thư đến · n chưa đọc" / "Đã gửi", ô tìm, "Soạn tin nhắn" (chọn thầy cô trong "Thầy cô của em" / "Tất cả thầy cô", tối đa 10; không có ô mã lớp), "Trả lời" trong tin nhắn đến, thư đã gửi có chip "Đã đọc"; màn ≥ 960 px danh sách bên trái, khung đọc bên phải (em tự bấm mở, không mở sẵn thư đầu), màn hẹp đọc ngay trong trang với nút "Hộp thư". Thanh đầu 8 mục vẫn một hàng với logo từ 1366 px: dưới 1680 px mục gọn (khoảng cách giữa mục 4 px, lề trong nhỏ hơn; chữ và biểu tượng giữ cỡ) – đo: 8 mục cỡ thường cần 1132 px, màn 1600 px chỉ có 1111 px; laptop 1366 px cần 931 / 953 px.
- Kiểm thử: `frontend/tests/student-nav.test.cjs`. Chạy thử: `wt9_tmp/v65/s213_tin_nhan_anh.cjs` [header | bothe | video | the | tran], `s214_cau_hoi_anh.cjs` [quiz | review | duel] W H, `s215_tuoc_hieu.cjs` [video | tran1 | tran3] W H (trận Đông Bộ Đầu: "ta cùng Thái tử…" hiện chip Trần Thánh Tông; Vân Đồn: Ô Mã Nhi, Trần Khánh Dư, Trần Thánh Tông). Trang Thông tin hình ảnh có thêm một dòng về ảnh chibi của trang học sinh.

## 23. Bảng "Chuẩn bị vào trận" và trang phục thời Trần (14/12/2026)

Người dùng: "ở chỗ vào trận á thì cho tôi chỗ nào chọn vũ khí đi. Và chỗ trang phục bạn học hỏi ở chỗ trang web này đi mà trang web này chỉ học trang phục thời nhà Trần thui nha https://luocsuviet.online/. Vũ khí chỉ chọn thui nè chứ không càn trả lời câu hỏi rồi mới cho chạy nha". Migration 110.

- **Bảng "Chuẩn bị vào trận"** (`ReadySheet` trong `TopDownGameScreen.tsx`, thay bảng chọn kế; `testID` vẫn là `topdown-tactic-modal`): mục **Vũ khí** hiện mọi vũ khí (món đã có chọn ngay và lưu như ở Cửa hàng; món chưa có mờ, có ổ khóa và giá, bấm thì báo giá), nút Cửa hàng; mục **Trang phục thời Trần** hiện 9 bộ; dưới là ô chi tiết của bộ đang xem: tên, dựng theo đâu, ba chi tiết đánh số (như cách trưng bày của Lược sử Việt) và lời giới thiệu – bấm bộ chưa có vẫn xem được để học. Mục **Bày kế** ghi "Không bắt buộc": chọn đúng kế vẫn được thêm máu và mới có thể đạt 3 sao như trước. Chân bảng có hàng "đang mang" (vũ khí, trang phục, "Kế đúng: thêm máu") và nút **Vào trận luôn bấm được**; phần chọn cuộn riêng nên nút không bị đẩy khuất. Màn từ 900 px: hai cột (trang bị | tranh trận + bày kế); hẹp hơn: một cột, tranh trận ở đầu; dưới 600 px các ô vũ khí / trang phục vuốt ngang. Danh sách đồ chưa tải xong thì ghi "Đang tải…", lỗi thì "Chưa tải được, em vẫn vào trận được". Nút chọn vũ khí trên thanh trận giữ nguyên. (02/01/2027: bỏ ô chi tiết của bộ đang xem, chọn là mặc; nút trên thanh trận mở bảng "Vũ khí và trang phục" – mục 28.)
- **Vị tướng mặc bộ đã chọn**: `assets/battle/tuong-trang-phuc.webp` là 10 ô 225 × 250 cùng cỡ ô `hero` của tấm nhân vật (ô 0 là hình gốc); `TopDownCanvas.web.tsx` vẽ ô theo `heroCell(outfitCode)` (`lib/tran-costumes.ts`), tối / chiều thì tô màu theo cảnh như các hình khác; tấm hình chưa tải được thì vẫn vẽ hình gốc.
- **9 bộ trang phục** (`hk_shop_items`, kind `outfit`): giữ 5 mã cũ – đồ đã mua, đang mặc, giá, cấp không đổi – chỉ đổi tên, lời giới thiệu, màu, thứ tự: Áo dân nam (`ao-dan-binh`, mặc định), Quân phục lính Lý – Trần (`giap-da`), Giáp vảy võ sĩ (`giap-sat`), Chiến bào Trần Quốc Toản (`chien-bao-do`), Võ phục Trần Hưng Đạo (`chien-bao-vang`); thêm Áo dân nữ (100 vàng), Áo tứ thân giao lĩnh (160 vàng, cấp 2), Quan phục bào tía (320 vàng, cấp 4), Thường triều vua Trần (500 vàng, cấp 6). Ba chi tiết, "dựng theo" và ô hình trong trận ở `lib/tran-costumes.ts`. Không lấy đồ của quân Mông Cổ – Nguyên, cà sa (đồ tu hành) hay bộ quan hầu (gần giống quan phục) của trang đó.
- **Ảnh**: 9 ảnh `assets/student-pack/shop/` (256 × 256) là tranh của dự án: tô lại màu từ 5 ảnh áo cũ (giữ độ sáng, đổi sắc theo màu chủ đạo của từng bộ) rồi vẽ thêm cổ áo tròn, giáp ngực đồng, hộ tâm, đai; không lấy ảnh của Lược sử Việt (ảnh ở đó cũng là tranh minh họa). Kịch bản ngoài repo: `wt9_tmp/v65/trang-phuc/tp_art.py` (ảnh áo; bản gốc lưu ở `goc/`) và `tp_hero.py` (10 ô vị tướng). Trang Thông tin hình ảnh có mục "Trang phục thời Trần" ghi công Lược sử Việt.
- **Nguồn lời giới thiệu**: tên, ba chi tiết theo mục trang phục thời Trần của Lược sử Việt; quan phục theo sách *Ngàn năm áo mũ* (Trần Quang Đức); lá cờ sáu chữ "Phá cường địch, báo hoàng ân" của Trần Quốc Toản theo Toàn thư. Câu "theo ghi chép của sứ nhà Nguyên Trần Cương Trung" của trang đó về áo dân nữ chưa đối chiếu được nguyên văn nên không đưa vào. Nội dung cần giáo viên Lịch sử rà lại như các nội dung khởi tạo khác.
- Kiểm thử: `frontend/tests/student-nav.test.cjs` (bảng chuẩn bị, 9 mã, ô hình không trùng, migration không có BEGIN / COMMIT), backend `game.spec.ts` (thứ tự, tên, giá, cấp của 9 bộ; bộ mới chưa mua thì không mặc được), `saga.spec.ts`.

## 24. Gỡ nốt trò đóng ấn ở máy chủ, trận đánh bớt giật (14/12/2026, lần 2)

Người dùng: "2 cái đó bỏ rồi thì bỏ luôn trên website trên word luôn đi" (Phiếu Binh thư – trò "Khắc ấn Binh thư" / "Bắt lỗi Rồng Con" – và "Hội đồng quân sự", giao diện đã gỡ ngày 13/12/2026) và "xuất trận kiểm tra coi sao mà nó cứ lag suốt khi nhân vật đọc trò chuyện gì á rồi vô diễn biến xong r nó cứ bị lag map suốt chỉnh lại đi". Không có migration.

**Gỡ trò đóng ấn ở máy chủ.**

- Bỏ `POST /api/saga/stages/:id/lore/:card` (chấm câu điền, bắt lỗi Rồng Con) và `POST /api/saga/stages/:id/lesson/complete`; trang cũ còn mở gọi vào thì nhận 404, không ghi gì. `GET …/lesson` chỉ trả thẻ để đọc (`lessonView`: không kèm `seal`, `slip`, đáp án, `seals`, `reward_xp`). Trang kết quả và lời nhận xét không còn phần ấn vàng / ấn son.
- Phần học thẻ của bước 2 xong khi em vào quiz tổng lần đầu (như từ 12/12/2026), thưởng `hq:lesson` một lần. Câu điền của thẻ (`cards[].seal`) vẫn là câu hỏi của quiz tổng và Thách đấu.
- **Dữ liệu cũ**: lúc gỡ còn giữ (thay đổi phá hủy dữ liệu cần người dùng cho phép), cùng ngày người dùng cho xóa nên đã xóa ở migration 111 – xem mục 25.
- Phiếu Word cho giáo viên (ngoài Git, thư mục làm việc của người dùng): hai phiếu "Khắc ấn Binh thư" và "Hội đồng quân sự" được viết lại thành "Phiếu rà soát câu hỏi lịch sử - Thẻ kiến thức.docx" (53 thẻ và câu điền) và "… - Quiz tổng.docx" (79 câu của chặng, có 12 câu ghép cặp), rồi **xóa hẳn cùng ngày theo yêu cầu người dùng** ("xóa", sau đó "xóa luôn bản sao của phiếu cũ", rồi "xóa luôn mã tạo phiếu đi"): không còn bản nào của bốn phiếu (Word, PDF, ảnh chụp trang), kể cả bản sao lưu phiếu cũ ngày 04/12/2026; mã tạo phiếu và dữ liệu đi kèm (`wt9_tmp/word`, `wt9_tmp/word2`) cũng đã xóa. Không tạo lại phiếu khi người dùng chưa yêu cầu; câu hỏi và thẻ vẫn nằm nguyên trong cơ sở dữ liệu.

**Trận đánh bớt giật.** Đo trên máy của dự án ở cửa sổ 1366 × 657 (Chrome thật có card đồ họa, Chrome không có card đồ họa, và hạ tốc CPU 2 – 4 lần):

| Nguyên nhân | Sửa |
|---|---|
| Chữ chạy của lời thoại đổi state của cả `TopDownGameScreen` 30 ms một lần: vẽ lại cả màn trận, thanh nút, biểu tượng | `TypeLine` (React.memo) giữ chữ chạy riêng; màn trận chỉ biết câu đã hiện hết (`typedKey === sayKey`); `BarBtn`, `TopDownCanvas` là `React.memo`, hàm mở bảng dùng `useCallback` |
| Thanh trận (`setUi`, `onHudTick`) vẽ lại cả khối nút và biểu tượng SVG mỗi lần số đổi | `HudTip`, `StrikeBtn`, `SkillBtn` (React.memo); máu / số quân chỉ đặt state khi số đổi |
| Mỗi khung hình tạo lại dải màu (bóng nhân vật, thanh máu, khiên, đèn, vệt tên, chỗ cần tới) và bóng mờ `shadowBlur` của nhãn trên tranh | Dải màu tạo một lần (`radial`, `linear`, `glow`); nhãn vẽ sẵn vào khung phụ (`pins`, cả bóng mờ) rồi dán |
| Máy không có card đồ họa: góc tối (dải màu tròn cả màn hình) mất khoảng 14 ms, phóng tranh nền mất khoảng 12 ms mỗi khung hình | Góc tối vẽ sẵn theo cỡ màn hình (`vig`); tranh nền phóng sẵn đúng mức phóng của máy quay (`paintBg`, dán ở điểm ảnh nguyên; đang đổi mức phóng thì vẽ thẳng) |
| Bảng chọn / câu hỏi che trận mà khung vẽ vẫn chạy đủ tốc độ | Khi bị che (trừ lúc mở đầu / kết thúc), vẽ cách một khung hình |
| Máy mất ngữ cảnh card đồ họa (thiếu RAM, card tích hợp): khung phụ để trên card bị xóa, tranh nền vẽ sẵn thành màu đen | Mọi khung phụ dùng `KEEP = { willReadFrequently: true }` (giữ trên bộ nhớ thường); khung vẽ chính vẽ lại mỗi khung hình nên không cần |

Số đo (cũ → mới): có card đồ họa, lúc nhân vật nói thời gian chạy mã 2,1 → 1,3 giây mỗi 10 giây, lúc đánh 1,13 → 0,35 giây, 116 → 144 khung hình / giây, khung lâu nhất 35 → 14 ms. Không có card đồ họa: 30 → 60 khung hình / giây lúc nói và lúc đánh; hạ CPU 2 lần: 12 – 14 → 31 – 42. Có card, hạ CPU 4 lần: lúc nói 49 – 74 → 88 – 102, khung trên 50 ms 27/62 → 1 – 5.

- Máy của dự án có lúc đứng 0,6 – 0,9 giây khi card đồ họa khởi động lại (cả bản cũ và mới, do máy thiếu RAM); bản mới vẽ lại đúng sau đó (thử bằng `Browser.crashGpuProcess`).
- Kịch bản đo (ngoài repo, `wt9_tmp/v65`): `s220_so_sanh.cjs` (so hai bản, `CHAM` hạ CPU), `s222_khung_dai.cjs` (khung hình dài theo từng đoạn), `s223_tach_ve.cjs` (tắt từng lớp vẽ để tìm lớp tốn), `s224_anh_tran.cjs`, `s226_mat_noi_dung.cjs`, `s227_gpu_hong.cjs`. Chạy xong nhớ đưa thẻ Chrome thử về trang trắng (`blank_tab.cjs`): để thẻ đứng ở trận đánh trong Chrome không có card đồ họa ăn 6 – 8 nhân CPU.
- Kiểm thử: `frontend/tests/student-nav.test.cjs` (ca "14/12/2026 … chữ chạy, thanh trận và khung vẽ không làm việc thừa"), backend `saga.spec.ts` (ca "Thẻ kiến thức (14/12/2026 …)": không còn khóa đáp án, `/lore/c1` và `/lesson/complete` trả 404; trang kết quả không nhắc ấn).

## 25. Xóa dữ liệu cũ của trò Khắc ấn (14/12/2026, lần 3)

Người dùng: "xóa luôn dữ liệu cũ trong khắc ấn database luôn". Migration `111_xoa_du_lieu_cu_khac_an.sql` (người dùng cho phép xóa, không lấy lại được):

- Xóa khóa `slip` (ba câu Rồng Con kể lại có một câu sai, migration 099) của 53 thẻ trong `hk_saga_stages.content.cards`.
- Xóa khóa `saga_seals` (ấn vàng / ấn son của từng thẻ) và `saga_lore` (thẻ đã đóng ấn ở từng chặng) trong `hk_players.appearance`; các khóa khác (trang phục, vũ khí, câu cá, video…) giữ nguyên.
- Bỏ cột `hk_saga_progress.lore` (thẻ Binh thư đã nhặt của trang "Binh thư Sát Thát" cũ, migration 083); mọi cột tiến độ khác giữ nguyên.
- **Giữ**: câu điền `seal` (câu hỏi của quiz tổng và Thách đấu) và tranh `pic` của thẻ (migration 097). Kho dữ liệu đã xóa (`app_deleted_records`) và bản sao lưu cũ (`hk_backups`) không sửa.
- Máy chủ thôi đọc `saga_lore`: ô "x/y thẻ" của bước 2 ở bảng chặng là 0 cho tới khi bước 2 xong (vào quiz tổng lần đầu) rồi đủ; trạng thái "đang học" của chặng chỉ tính theo tiến độ bước 2 – 3. `GET …/lesson` không còn trường `lore`.
- Kiểm thử: `migrations.spec.ts` ca "111 …" (gieo dữ liệu cũ ở bản 110, chạy 111: mất đúng các khóa / cột trên, câu điền, tranh, trang phục, câu cá và tiến độ giữ nguyên, chạy lại không đổi gì), `saga.spec.ts` ca "Thẻ kiến thức" (không còn khóa `lore`).

## 26. Xóa dữ liệu cũ của Hội đồng quân sự (14/12/2026, lần 4)

Người dùng: "xóa luôn dữ liệu cũ hội đồng quân sư đi". Migration `112_xoa_du_lieu_cu_hoi_dong_quan_su.sql` (người dùng cho phép xóa, không lấy lại được):

- Xóa các lượt chơi cũ trong `hk_saga_sessions`: phiên `practice` kiểu v1 (bước "Hội đồng quân sự" trả lời câu hỏi của chặng, 16/11 – 29/11/2026, cả trang "Binh thư Sát Thát" cũ) và v2 (Hội đồng 10 giây mỗi câu, 30/11 – 08/12/2026); phiên `battle` kiểu "trận hội đồng" (`state.mode = 'council'`) của trang "Binh thư Sát Thát" cũ. Nhật ký thao tác `hk_saga_actions` của các phiên đó xóa theo.
- **Giữ**: câu hỏi của chặng (`hk_saga_items`) vì nay là câu hỏi của quiz tổng và Thách đấu; tiến độ (`hk_saga_progress`: đã qua bước, phần trăm cao nhất, sao, hoàn thành), điểm kinh nghiệm, vàng, tim, túi gợi ý câu cá; lượt quiz tổng (v3), Thách đấu, Xếp diễn biến, trận đánh chiến thuật / Bạch Đằng. Hai chặng loại "council" (Hội nghị Bình Than, Hội nghị Diên Hồng) là loại chặng, không phải Hội đồng quân sự, giữ nguyên.
- Ảnh hưởng thấy được: chặng em đã qua bằng Hội đồng cũ mà chưa làm quiz tổng thì trang kết quả không còn phần quiz của lượt cũ (sao, phần trăm kiến thức, hoàn thành giữ nguyên); thống kê thời gian học và lượt hoạt động của giáo viên / quản trị trường không còn tính các phiên đã xóa.
- **Câu trả lời của các lượt đó**: 112 còn giữ (khóa ngoại chỉ đặt `session_id` thành NULL); người dùng trả lời "xóa lun câu trả lời đi" nên migration `113_xoa_cau_tra_loi_hoi_dong_cu.sql` xóa `hk_saga_answers` mode `practice` không còn phiên (máy chủ luôn ghi câu trả lời kèm phiên nên đây đúng là câu của các lượt đã xóa). Câu trả lời của quiz tổng, Thách đấu (`duel`), ôn tập (`review`) giữ nguyên. Thống kê số câu trả lời, đúng / sai và lượt hoạt động theo ngày của giáo viên / quản trị trường không còn tính các câu này.
- Máy chủ: bỏ nhánh thay phiên Hội đồng cũ đang mở khi vào quiz tổng (không còn phiên kiểu cũ).
- Kiểm thử: `migrations.spec.ts` ca "112 …" (gieo đủ loại phiên ở bản 111: chỉ mất phiên v1, v2, trận hội đồng và nhật ký của chúng; câu trả lời, câu hỏi, tiến độ, quiz tổng, trận chiến thuật, Xếp diễn biến, Thách đấu, ôn tập giữ nguyên; chạy lại không đổi gì), ca "113 …" (gieo câu trả lời ở bản 111, chạy 112 rồi 113: chỉ mất câu của lượt v1, v2; câu quiz tổng, Thách đấu, ôn tập giữ nguyên).

## 27. Trận đánh: nhân vật làm đúng lời thoại, việc làm lần lượt (01/01/2027)

Người dùng: "xuất trận hiện giờ thoại nhân vật sao á thì nó áp dụng theo nhân vật đi cho nó khớp nhau. Để giả sử nha thoại đánh nhau mà dân làng vẫn còn không lo chạy. Người chỉ huy thì cũng phải đi tham gia đánh trận luôn. Rồi chỗ nào hiện làm nhiệm vụ thì để xong rồi mới tới cái khác hiện tại đang để chung quá rồi phải đi theo trình tự chứ như lịch sử vậy. Áp dụng cho toàn bộ 13 chặng nha". Không đổi cơ sở dữ liệu.

- **Vai của nhân vật trong tranh** (`role` trong `lib/battle-cast.ts`): `'dan'` – dân thường; vào trận (đoạn `battle`) thì hô "Chạy mau!", chạy theo `flee` rồi khuất; `scare: 'near'` chỉ chạy khi giặc tới gần (320 px); thắng trận (`won`) thì hiện lại ở chỗ cũ, trừ `back: false` (đã đi lánh hẳn: người dân Thăng Long ở Phù Lỗ, ngư ông Đà Mạc). Dân đã rời chỗ trong lúc kể chuyện (xuống thuyền, vào kho) thì không chạy nữa.
- `'tuong'` / `'linh'` – tướng, lính của ta; khi đánh nhau (`fighting()`) họ xông vào giặc gần chỗ đóng quân (tầm nhìn 460 px, không đi quá 700 px): đi bộ thì chém, thuyền hoặc người trên bờ gặp giặc dưới nước thì bắn tên (tầm 340 px); đường thẳng bị chặn thì đi vòng theo đường ngắn nhất (`routes`, `distanceField`); người không lội xuống sông, thuyền không lên bờ (`stride`). Đang đi theo kịch bản thì chưa xông vào (thuyền vẫn vừa đi vừa bắn); đi xong thì đóng quân ở chỗ kịch bản để lại (`post`). Em đứng yên 3 giây thì họ cũng chờ, nên không ai thắng hộ em.
- **Người chỉ huy vào trận**: Hưng Đạo Vương ở Vạn Kiếp dẫn quân theo đường bờ sông ra chặn đường giặc rút; ở Bạch Đằng ra bãi sát mép nước khi nước lên, nước rút thì hô "Đánh!" và cùng quân bên bờ bắn tên vào thuyền giặc mắc cọc; thuyền Trần Khánh Dư ở Vân Đồn ra chặn đoàn thuyền lương; thuyền chở Trần Nhật Duật / Trần Quang Khải ở Hàm Tử / Chương Dương ra sông (Chương Dương đi ngược lạch lên bến nơi giặc đóng); Trần Bình Trọng và lính ở Đà Mạc; lâu thuyền của vua và quân bến ở Đông Bộ Đầu.
- **Người, thuyền thêm vào cho khớp lời thoại** (tranh không vẽ sẵn): tấm nhân vật chung (`sprite`, cỡ theo chiều sâu nhân `zoom`, hàm `extra`), lúc đầu khuất – kỵ binh giặc bắn tên dò nước sông Phù Lỗ, Trần Thủ Độ, các vương hầu ở Bình Than, thuyền giặc, thuyền lương giặc và tù binh ở Vân Đồn, phục binh Nội Bàng, thuyền Ô Mã Nhi… Dân làng Vạn Kiếp tách khỏi tranh (7 người, `van-kiep-vat.webp`, nền `van-kiep.webp` vá lại).
- **Việc làm lần lượt**: thứ tự việc là thứ tự khóa trong `chapter.tasks` (`lib/topdown-chapters.ts`, theo diễn biến lịch sử; `taskRank` trong `battle-engine.ts`): Phù Lỗ phá cầu trước rồi mới chuyển thóc, Trần Thủ Độ bàn kế sau cùng; Bình Than, Đà Mạc, Nội Bàng theo lời kể. Chỉ việc đầu tiên chưa xong hiện dấu, có mũi tên và làm được; chạm vào việc sau không chọn được; thanh trên ghi "Việc tiếp theo: …" (`hud().task`). Bạch Đằng cắm cọc lần lượt từng chỗ.
- **Vũ khí mua ở bảng Chuẩn bị vào trận** (02/01/2027, tìm ra khi thử trên Chrome): khi em bấm vào giặc, nỏ và hỏa tiễn dừng cách giặc `200 × cỡ người trong tranh` (trước là 220 cố định, ở tranh người vẽ nhỏ như Bình Lệ Nguyên thì dừng ngoài tầm tự bắn `250 × cỡ người` nên em đứng yên chịu tên); bảo kiếm Long Tuyền là kiếm có phóng kiếm khí nên áp sát để chém như các loại kiếm (trước cũng dừng cách 220 mà chỉ tự chém trong tầm kiếm: ở Vân Đồn thua 0/8). Hàm `archer()` trong `battle-engine.ts`; kiểm thử "vũ khí nào cũng thắng được cả 12 trận" chạy đủ 8 vũ khí, kiểu chơi nhanh và chậm.
- Kiểm thử: `frontend/tests/battle-engine.test.cjs` (việc xếp theo lịch sử và chỉ làm được việc đầu; dân chạy lánh, hô "Chạy mau!", thắng thì về chỗ cũ; tướng, lính vào đánh khi em chơi, em đứng yên thì chờ; học sinh máy xem hết lời kể trước khi vào trận; người thêm vào có tấm chung và khuất lúc đầu), `student-nav.test.cjs` (thanh trên chỉ vẽ lại khi việc đổi). Thử trên Chrome: `wt9_tmp/v65/s254_tran_theo_nhan_vat.cjs`.

## 28. Chọn là mặc, bảng đồ trong trận, chữ "Đang có", xác thực hai lớp cho giáo viên và học sinh (02/01/2027)

Người dùng gửi ảnh bảng "Chuẩn bị vào trận" và ảnh tab "Đăng nhập và bảo mật" của quản trị tổng: (1) bỏ ghi chú "Thang trợ giúp khi làm bài quiz tổng" ở Cửa hàng; (2) "Em đang có" và "đang có" thống nhất là "Đang có"; (3) "giờ chọn là sẽ mặc được vô trong đó luôn nha, và kiếm toàn bộ note như này xóa đi" (thẻ mô tả Áo dân nữ: ba chi tiết đánh số và lời tả) ở 13 chặng; (4) "khi chọn xong thì vô vẫn thấy nha là đã thấy mình đã chọn"; (5) "Làm cho giáo viên và học sinh giống tương tự ảnh 2"; (6) không thêm migration (cả năm mục không đổi cơ sở dữ liệu).

- **Cửa hàng → Hỗ trợ**: bỏ thẻ `shop-aid-ladder` (ghi chú Thang trợ giúp 4 bậc). Thang trợ giúp vẫn chạy như cũ ở bài quiz tổng; câu Hướng dẫn về thang trợ giúp (migration 117) giữ nguyên.
- **"Đang có"**: số vàng ở Cửa hàng, dòng tim / Giữ lửa / gợi ý ("Đang có 3/5 tim.", "Đang có 2 cái."), hỏi mua ở Cửa hàng và ở bảng chuẩn bị ("· Đang có 580 vàng"), câu cá ("Đã cất vào Kho đồ · Đang có 2"), cả nhãn đọc màn hình và lời báo của máy chủ khi thiếu vàng ("Chưa đủ vàng: cần 120 vàng. Đang có 50 vàng"), thiếu Binh thư hay mảnh thẻ.
- **Chọn là mặc, không còn thẻ mô tả**: bảng Chuẩn bị vào trận (dùng chung cho 13 chặng) bỏ ô chi tiết của bộ đang xem (`battle-outfit-info`: tên, "dựng theo", ba chi tiết đánh số, lời giới thiệu). Bấm món đã có là cầm / mặc ngay (dấu tích, chân bảng, máy chủ lưu `appearance`); món chưa có hỏi mua ngay tại bảng ("Mua và mặc" / "Mua và cầm") rồi dùng luôn. `lib/tran-costumes.ts` chỉ còn `who` (Dân, Lính, Tướng, Triều đình) và ô hình của vị tướng; lời giới thiệu của từng bộ vẫn ở Cửa hàng (`hk_shop_items.description`).
- **Vào trận vẫn thấy món đã chọn**: nút trên thanh trận đổi tên "Vũ khí và trang phục" (`topdown-weapon-btn`), mở bảng `topdown-weapon-modal` giống bảng chuẩn bị: vũ khí và trang phục thời Trần, món đang dùng có dấu tích, số vàng, chân bảng ghi món đang mang, nút Đóng (X) và "Đánh tiếp"; đổi món thì vị tướng cầm / mặc món mới ngay trong trận, món chưa có mua được tại đây. Vào lại trận, bảng chuẩn bị giữ món đã chọn. Phần chọn (`gearPicker`) và chân bảng (`loadout`) dùng chung cho hai bảng.
- **Xác thực hai lớp cho giáo viên và học sinh**: xem `docs/CAU_HINH_VAN_HANH.md` mục "Bảo mật trong Hồ sơ cá nhân". Học sinh mở ở Hồ sơ → Tài khoản → "Đăng nhập và bảo mật" (kèm nút Đổi mật khẩu) hoặc nút hồ sơ ở đầu trang; giáo viên ở Hồ sơ cá nhân như quản trị.
- Kiểm thử: `frontend/tests/student-nav.test.cjs` (bảng chuẩn bị không còn ô chi tiết, hai bảng dùng chung phần chọn và chân bảng, nút trên thanh trận, không còn "Em đang có", không còn ghi chú Thang trợ giúp, tab bảo mật của giáo viên / học sinh, nút tắt giúp của quản trị trường), backend `platform.spec.ts` (học sinh bật ứng dụng xác thực rồi đăng nhập phải nhập mã, giáo viên nhận mã qua email, quản trị trường chỉ tắt giúp giáo viên / học sinh của trường mình, giáo viên không tắt giúp được).
