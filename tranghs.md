# TRANG HỌC SINH — NHẬT KÝ TRIỂN KHAI GAME 2D TOP-DOWN BƯỚC 4: XUẤT TRẬN

> **Tệp tài liệu sống (`tranghs.md`)** ghi nhận chi tiết từng giai đoạn triển khai nâng cấp **Bước 4: Xuất trận** trên trang học sinh **Hào Khí Đông A** thành **Không gian Game 2D Top-Down toàn màn hình (60fps)** kèm **Cốt truyện Visual Novel**, **Lựa chọn Chiến thuật**, **12 Chương Chiến Dịch**, **Bản Đồ Chiến Dịch**, **12 trang Sổ Tay Sử Việt** và **Hệ thống Quân hàm thăng cấp lên Thượng Quốc Công**.

> **Cập nhật 05/12/2026** (người dùng: "Xuất trận … 2D quá xấu", gửi tranh; đổi tên cho học sinh THCS dễ hiểu): bước này nay tên **Vào trận đánh**. 12 trận chơi ngay trên tranh vẽ (`lib/battle-scenes.ts`, `lib/battle-engine.ts`, `components/portal/BattleMedia.ts`); lời thoại, chọn kế và sổ tay viết lại ngắn, `lib/topdown-chapters.ts` đổi cấu trúc (`SPEAKERS`, `intro`, `outro`, `tactic`, `tasks`, `epilogue`). Cấp trận đánh đổi thành Lính mới → Lính giỏi → Đội trưởng → Đội trưởng giỏi → Tướng trẻ → Tướng giỏi → Đại tướng → Đại tướng toàn thắng. Bãi "Mạn Trò" ghi đúng là **Đà Mạc**. Các mục 2–4 dưới đây là thiết kế cũ, giữ lại để tra cứu; bản hiện tại xem `docs/HANH_TRINH_DONG_A.md` mục 16.

---

## 1. Nguồn tư liệu lịch sử gốc (đã trích xuất từ tệp nén RAR)

- **Tệp nén nguồn:** `LichSuBangTranhT5_(1).rar`
- **Tệp PDF bên trong:** `LichSuBangTranhT5 (1).pdf` (25.37 MB, 318 trang)
- **Tác phẩm:** *Lịch Sử Việt Nam Bằng Tranh — Bộ dày — Tập 5: Nhà Trần thắng giặc Nguyên Mông*
  - **Chủ biên:** Trần Bạch Đằng · **Biên soạn:** Tôn Nữ Quỳnh Trân
  - **Họa sĩ:** Nguyễn Đức Hòa, Nguyễn Trung Tín, Nguyễn Huy, Nguyễn Quang Cảnh (họa sĩ thể hiện: Lê Phi Hùng)
  - **Nhà xuất bản:** Nhà xuất bản Trẻ (tái bản lần 1, 2015, 316 trang nội dung + bìa)
- **Kết quả trích xuất văn bản (sử dụng `pdfminer` trên toàn bộ 318 trang):**
  - **Tr. 65–109:** Cuộc kháng chiến lần thứ nhất (1258) — Trận Bình Lệ Nguyên (17/1/1258), bến Lãnh Mỹ, Lê Tần lấy ván thuyền che tên, lời can không đánh "ván dốc túi", cầu Phù Lỗ trên sông Cà Lồ, Phú Lương hầu chặn địch, bà Linh Từ lo hậu cần, Thăng Long vườn không nhà trống, sông Thiên Mạc & lời Thái sư Trần Thủ Độ *"Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo gì khác"*, đêm 24 tháng Chạp (29/1/1258) vua Trần Thái Tông & Thái tử Hoảng ngược sông Hồng đánh úp bến Đông Bộ Đầu, Hà Bổng phục kích châu Quy Hóa ("giặc Phật").
  - **Tr. 125–195:** Cuộc kháng chiến lần thứ hai (1285) — Hội nghị Bình Than (cuối 1282), Trần Quốc Toản bóp nát quả cam dựng cờ 6 chữ vàng *"Phá cường địch, báo hoàng ân"*, Quốc công Tiết chế Trần Quốc Tuấn & Thượng tướng Thái sư Trần Quang Khải tắm nước thơm hòa giải, *Hịch tướng sĩ* & thích chữ *Sát Thát*, Hội nghị Diên Hồng (12/1284) hô *"Quyết chiến"*, Đỗ Khắc Chung đi sứ, rút khỏi Thăng Long vườn không nhà trống, Bảo Nghĩa vương Trần Bình Trọng trấn giữ bãi nổi Mạn Trò 7 ngày đêm (*"Ta thà làm quỷ nước Nam còn hơn làm vương đất Bắc"*), Trần Nhật Duật lui từ Thu Vật – Bạch Hạc, nghi binh cửa Ba Lạt – Đồ Sơn – Thanh Hóa, đánh đồn A Lỗ, Trần Quốc Toản & Nguyễn Khoái thắng Tây Kết, Trần Nhật Duật & tướng Tống Triệu Trung phá cửa Hàm Tử, Trần Quang Khải & Trần Quốc Toản thắng Chương Dương giải phóng Thăng Long, Phạm Ngũ Lão phục 3 vạn quân trong lau sậy Vạn Kiếp khiến Lý Hằng chết & Thoát Hoan chui ống đồng, kế nghi binh hình nhân tre của Hà Đặc ở Phù Ninh, chém Toa Đô.
  - **Tr. 196–253:** Cuộc kháng chiến lần thứ ba (1287–1288) — Hốt Tất Liệt cử 500 thuyền chiến Ô Mã Nhi – Phàn Tiếp và 70 thuyền lương Trương Văn Hổ, lời khẳng định của Hưng Đạo vương *"Theo như thần thấy, phá được chúng là điều chắc chắn"*, ải tre gai Thích Trúc, Trần Khánh Dư xin hoãn quân luật lập công chuộc tội đánh tan 70 thuyền lương ở biển đảo Vân Đồn, tập kích đêm ở Vạn Kiếp, Trình Bằng Phi bị phá cầu xẻ đường bỏ rơi thủy quân, trận địa cọc gỗ lim/táu cao ~3m đường kính ~30cm ở ngã ba sông Chanh – sông Bạch Đằng, Nguyễn Khoái nhử địch theo con nước triều cường sáng 8/3 âm lịch (9/4/1288), nước rút cọc nhô lên + bè hỏa công diệt 400 thuyền bắt sống Ô Mã Nhi & Phàn Tiếp, phục kích Nội Bàng bẫy hầm chông giết A Bát Xích, phong **Đại vương Thượng Quốc công**, thưởng công Yết Kiêu – Dã Tượng, đốt biểu hàng.
  - **Tr. 255–316:** Phần Danh nhân thời Trần (Hưng Đạo Vương Trần Quốc Tuấn, Phạm Ngũ Lão đan sọt & thơ *Thuật hoài*, Trương Hán Siêu & *Bạch Đằng giang phú*, Yết Kiêu bơi lặn đục thuyền & giữ thuyền đón chủ tướng, lời thề sông Hóa, lễ phong Đại vương Thượng Quốc công, và lời di huấn năm 1300 về **"Khoan thư sức dân để làm kế sâu rễ bền gốc, ấy là thượng sách của việc giữ nước vậy!"**).

---

## 2. Thiết kế 12 Chương Chiến Dịch, 11 Danh Tướng & 12 Trang Sổ Tay Sử Việt

Mỗi chương kết nối trực tiếp với nhân vật người chơi **Minh Vũ**, 1–2 **Danh tướng** đồng hành, 1 **chiến trường 2D Top-Down riêng biệt**, **hội thoại Visual Novel đầu/cuối chương kèm chân dung**, **1 tình huống Lựa chọn Chiến thuật** (*Lấy nhu chế cương*, *Vườn không nhà trống*, *Khoan thư sức dân*) và mở khóa **1 trang Sổ Tay Sử Việt**.

| Chương | Tên Chiến Dịch | Mốc lịch sử | Chiến trường 2D | Danh tướng đồng hành | Tư duy quân sự | Trang nguồn PDF | Ánh xạ chặng local |
|---:|---|---|---|---|---|---|---|
| **1** | Rạch Bình Lệ Nguyên | 17/1/1258 | Rạch Bình Lệ Nguyên & bến Lãnh Mỹ | Vua Trần Thái Tông & Lê Tần | Lấy nhu chế cương | Tr. 73–88 | `binh-le-nguyen` |
| **2** | Cầu Phù Lỗ & Vườn Không Nhà Trống | 18–27/1/1258 | Thăng Long & cầu Phù Lỗ (sông Cà Lồ) | Thái sư Trần Thủ Độ | Vườn không nhà trống | Tr. 89–98 | `vuon-khong-nha-trong` |
| **3** | Đêm Phản Công Đông Bộ Đầu | 29/1/1258 | Bến Đông Bộ Đầu bên sông Hồng | Vua Trần Thái Tông & Lê Tần | Lấy nhu chế cương | Tr. 99–103 | `dong-bo-dau` |
| **4** | Bình Than – Cờ Sáu Chữ Vàng | 1282 – 1284 | Bến Bình Than & thao trường Sát Thát | Trần Quốc Toản (cờ 6 chữ vàng) | Khoan thư sức dân | Tr. 131–140 | `binh-than`, `dien-hong` |
| **5** | Bãi Nổi Mạn Trò | Tháng 2/1285 | Bãi nổi Mạn Trò giữa sông Hồng | Trần Bình Trọng | Lấy nhu chế cương | Tr. 151–157 | `rut-lui-1285` |
| **6** | Cửa Hàm Tử Quan | Tháng 5/1285 | Cửa Hàm Tử – bến sông Hồng | Trần Nhật Duật | Lấy nhu chế cương | Tr. 158–159, 174–177 | `ham-tu` |
| **7** | Bến Chương Dương Độ | Tháng 6/1285 | Cửa Hàm Tử – Chương Dương & Thăng Long | Trần Quang Khải & Trần Quốc Toản | Lấy nhu chế cương | Tr. 178–181 | `chuong-duong` |
| **8** | Phục Kích Vạn Kiếp – Tây Kết | Tháng 6/1285 | Rừng lau sậy Vạn Kiếp & bến Tây Kết | Phạm Ngũ Lão | Khoan thư sức dân | Tr. 182–191, 266–269 | `tay-ket` |
| **9** | Hải Chiến Vân Đồn | Cuối 1287 – Đầu 1288 | Biển đảo Vân Đồn & thương cảng gỗ | Trần Khánh Dư | Lấy nhu chế cương | Tr. 198–212, 304–305 | `chuan-bi-1287`, `van-don` |
| **10** | Thủy Đặc Công Yết Kiêu | Đầu năm 1288 | Bến thuyền Vạn Kiếp – Lục Đầu đêm sương | Yết Kiêu | Lấy nhu chế cương | Tr. 219–225, 272–276 | `van-kiep-1288` |
| **11** | Phá Cầu Xẻ Đường Nội Bàng | Tháng 3–4/1288 | Hẻm núi tre gai Nội Bàng – Chi Lăng | Hưng Đạo Đại Vương & Phạm Ngũ Lão | Vườn không nhà trống | Tr. 226–227, 239–243 | `van-kiep-1288` |
| **12** | Đại Thắng Sông Bạch Đằng | 9/4/1288 | Sông Bạch Đằng – thủy triều rút & bãi cọc gỗ lim | Hưng Đạo Đại Vương Trần Quốc Tuấn | Khoan thư sức dân | Tr. 228–238, 308–316 | `bach-dang` |

### Hệ thống thăng cấp Quân hàm (0 → 12 chương)
1. `0 chương`: **Tiểu tốt Đông A**
2. `1–2 chương`: **Đội trưởng Thánh Dực**
3. `3–4 chương`: **Hiệu úy Tiên phong**
4. `5–6 chương`: **Đô úy Thủy bộ**
5. `7–8 chương`: **Phó Đô tướng quân**
6. `9–10 chương`: **Thượng tướng Thái sư**
7. `11 chương`: **Quốc công Tiết chế**
8. `12/12 chương`: **Đại vương Thượng Quốc Công**

---

## 3. Kiến trúc kỹ thuật & Quy trình đồng bộ cục bộ

- **Không tạo migration DB dư thừa** (tuân thủ `AGENTS.md`): Toàn bộ tiến trình 12 chương chiến dịch, điểm cao, số sao, 12 trang Sổ Tay Sử Việt và quân hàm được lưu an toàn phía máy chủ trong trường JSONB `hk_players.appearance.saga_topdown`.
- **Giữ nguyên các API trận đánh cũ** (`/api/saga/stages/:id/battle`, `/api/saga/sessions/:id/actions` cho `tactics` & `bachdang`) để toàn bộ bài kiểm thử tích hợp cũ không bị phá vỡ.
- **Bổ sung 2 API mới trong `SagaController` / `SagaService`:**
  - `GET /api/saga/topdown` — tải tiến trình 12 chương, Sổ Tay Sử Việt và Quân hàm của học sinh.
  - `POST /api/saga/topdown/complete` — xác thực và lưu kết quả hoàn thành chương (`chapter` 1..12, `stars` 1..3, `score`, `tactic_ok`, tùy chọn `stage_id`); nếu gắn với chặng local đang học đã qua Hội đồng quân sự, máy chủ tự ghi nhận thắng Bước 4 (`battle_won_at`), cộng `+50 KN` lần đầu, tăng tiến độ nhiệm vụ `battles_completed` và gọi `maybeComplete()` để hoàn thành chặng, mở Bước 5 (*Sử quan tổng kết*), trao thưởng KN/Vàng/Thẻ/Huy hiệu và mở chặng tiếp theo.
- **Engine 2D Top-Down 60fps (`TopDownCanvas.web.tsx` + fallback gốc `TopDownCanvas.tsx`):**
  - Vẽ trực tiếp trên HTML5 `<canvas>` chuẩn HiDPI (`devicePixelRatio`), vòng lặp `requestAnimationFrame` mượt 60fps có kẹp `dt`, tạm dừng khi mở hộp thoại.
  - Điều khiển song song: **WASD / Phím mũi tên + Space** và **Chạm / Nhấp chuột thẳng vào mặt đất** (tự tìm hướng chạy tới điểm chạm có vòng sáng vàng, nhấp trực tiếp vào kẻ địch để truy kích).
  - Mũi tên vàng định hướng quanh **Minh Vũ** chỉ về mục tiêu / boss / điểm tập kết.
  - Nút kỹ năng lớn trên màn hình (kích thước ≥ 76×76px, hồi chiêu dạng cung tròn + tên kỹ năng đặc trưng của danh tướng từng chương) kèm nút đánh nhanh và chế độ toàn màn hình.
  - Riêng **Chương 12 (Sông Bạch Đằng)** mô phỏng trực quan **con nước thủy triều rút dần** theo thời gian làm lộ rõ **bãi cọc gỗ lim bịt sắt**, khiến thuyền chiến giặc bị mắc cọc/giảm tốc và chịu sát thương hỏa công cực lớn.
- **Sửa cảnh báo DOM trên Web (`React does not recognize the 'accessibilityViewIsModal' / 'accessibilityElementsHidden'`):** Bảo vệ toàn bộ các prop chỉ dành cho native trong `ui.tsx`, `SagaChest.tsx`, `RolePlayWorld.tsx` bằng `Platform.OS !== 'web'`.

---

## 4. Nhật ký tiến độ chi tiết theo từng giai đoạn

### [Hoàn thành] Giai đoạn 1 — Khảo sát mã nguồn & trích xuất dữ liệu PDF
- [x] Giải nén `LichSuBangTranhT5_(1).rar` → `LichSuBangTranhT5 (1).pdf` (318 trang).
- [x] Trích xuất hình bìa và toàn văn 318 trang PDF bằng `pdfminer`, lập chỉ mục toàn bộ 3 cuộc kháng chiến & các danh nhân thời Trần.
- [x] Khảo sát `backend/src/saga/saga.controller.ts`, `saga.service.ts`, `database/migrations/066_seed_saga_journey.sql`, `frontend/components/portal/SagaHome.tsx`, `SagaPlay.tsx`, `SagaKit.tsx`, `ui.tsx`, `frontend/tests/student-nav.test.cjs`.
- [x] Xác định chính xác nguồn gốc cảnh báo DOM trên web (`accessibilityViewIsModal` ở `ui.tsx:619` và `SagaChest.tsx:159`; `accessibilityElementsHidden`/`importantForAccessibility` ở `ui.tsx:342,441,616`, `RolePlayWorld.tsx:28`; `accessibilityIgnoresInvertColors` ở `ui.tsx:437`).

### [Hoàn thành] Giai đoạn 2 — Khởi tạo `tranghs.md` & dữ liệu 12 chương (`frontend/lib/topdown-chapters.ts`)
- [x] Tạo tài liệu theo dõi `tranghs.md` tại gốc dự án.
- [x] Hoàn thiện tệp dữ liệu `frontend/lib/topdown-chapters.ts` gồm trọn vẹn 12 chương chiến dịch trích từ *Lịch Sử Việt Nam Bằng Tranh Tập 5*, 11 danh tướng + Minh Vũ, 12 cốt truyện Visual Novel đầu/cuối, 12 tình huống lựa chọn chiến thuật (*Lấy nhu chế cương*, *Vườn không nhà trống*, *Khoan thư sức dân*), 12 trang Sổ Tay Sử Việt kèm số trang PDF tham chiếu và thang 8 bậc Quân hàm lên **Đại vương Thượng Quốc Công**.

### [Hoàn thành] Giai đoạn 3 — Backend API lưu tiến trình 12 chương & đồng bộ hoàn thành chặng
- [x] Bổ sung `GET /api/saga/topdown` và `POST /api/saga/topdown/complete` trong `backend/src/saga/saga.controller.ts` & `saga.service.ts` (lưu JSONB trong `hk_players.appearance.saga_topdown`, không phát sinh migration DB, chống cộng KN trùng bằng khóa `hq:topdown:c<chapter>` và tự đồng bộ `battle_won_at` + `maybeComplete()` khi khớp chặng local).
- [x] Cập nhật kiểu dữ liệu `TopDownProgress`, `TopDownCompleteResult` trong `frontend/types/saga.ts` và hàm `topDownProgress()`, `completeTopDown()` trong `frontend/lib/saga-api.ts`.
- [x] Bổ sung ca kiểm thử tích hợp end-to-end trong `backend/test/saga.spec.ts` kiểm tra lưu 12 chương, 12 trang Sổ Tay Sử Việt, thăng quân hàm lên *Đại vương Thượng Quốc Công*, chống thưởng trùng và phân quyền học sinh.

### [Hoàn thành] Giai đoạn 4 — Engine Game 2D Top-Down 60fps toàn màn hình
- [x] Tạo `frontend/components/portal/TopDownCanvas.web.tsx` (HTML5 Canvas HiDPI 60fps) và bản dự phòng `frontend/components/portal/TopDownCanvas.tsx`.
- [x] Dựng 12 địa hình chiến trường 2D riêng biệt (rạch Bình Lệ Nguyên & bến Lãnh Mỹ, Thăng Long & cầu Phù Lỗ, bến Đông Bộ Đầu đêm đuốc, bến Bình Than – Diên Hồng, bãi nổi Mạn Trò giữa sông Hồng, cửa Hàm Tử, bến Chương Dương, rừng lau sậy Vạn Kiếp – Tây Kết, biển đảo Vân Đồn, sông Lục Đầu đêm sương, hẻm núi Nội Bàng – Chi Lăng, sông Bạch Đằng có **thủy triều rút thực tế** làm lộ **bãi cọc gỗ lim bịt sắt** và bè hỏa công).
- [x] Dựng nhân vật Minh Vũ + 11 danh tướng (Trần Quốc Toản có lá cờ bay phấp phới thêu 6 chữ vàng *"PHÁ CƯỜNG ĐỊCH · BÁO HOÀNG ÂN"*), hỗ trợ song song WASD/Phím mũi tên + Space và Chạm/Nhấp chuột mặt đất tự chạy tới, mũi tên vàng chỉ đường quanh nhân vật và nút kỹ năng lớn 88×88px trên màn hình.

### [Hoàn thành] Giai đoạn 5 — Visual Novel, Lựa chọn Chiến thuật, Bản Đồ Chiến Dịch & Sổ Tay Sử Việt
- [x] Bổ sung 6 chân dung nhân vật minh họa (`minh-vu`, `yet-kieu`, `ngot-luong-hop-thai`, `thoat-hoan`, `o-ma-nhi`, `truong-van-ho`) vào `frontend/components/portal/SagaKit.tsx` để đủ chân dung cho toàn bộ 12 chương.
- [x] Tạo `frontend/components/portal/TopDownGameScreen.tsx` chạy toàn màn hình (`position: fixed; inset: 0` trên web + nút Fullscreen API trình duyệt):
  - **Cảnh cắt Visual Novel đầu và cuối mỗi chương** kèm chân dung minh họa, tên & chức danh lịch sử, hỗ trợ bấm nút hoặc phím `Space`/`Enter`.
  - **Tình huống Lựa chọn Chiến thuật** sau đoạn thoại mở đầu (mỗi chương 1 tình huống gắn với tư duy *"Lấy nhu chế cương"*, *"Vườn không nhà trống"* hoặc *"Khoan thư sức dân"*, giải thích sử học tức thì & tặng lợi thế chiến trường).
  - **Bản Đồ Chiến Dịch (12 Chương)** cho phép chọn tự do bất kỳ trận đánh nào (chia 3 cuộc kháng chiến 1258 / 1285 / 1287–1288) hoặc bấm đi liền mạch `Chương N → Chương N+1`, kèm thang **8 bậc Quân hàm** lên **Đại vương Thượng Quốc Công**.
  - **Sổ Tay Sử Việt (12 Trang)** mở khóa từng trang sau khi thắng chương, trình bày tóm tắt lịch sử, dữ kiện cần nhớ, câu nói bất hủ và trích dẫn số trang nguồn từ *Lịch Sử Việt Nam Bằng Tranh Tập 5*.

### [Hoàn thành] Giai đoạn 6 — Tích hợp Bước 4 Xuất trận & sửa cảnh báo Web
- [x] Nối `BattleScreen` trong `frontend/components/portal/SagaPlay.tsx` mở thẳng `TopDownGameScreen` theo chương tương ứng của chặng đang học (`chapterForStageCode`), vẫn bảo toàn hợp đồng `saga.act<` và các host cũ để không phá kiểm thử nền tảng.
- [x] Cập nhật `StageSheet` trong `frontend/components/portal/SagaHome.tsx` hiển thị tên Chiến dịch 2D Top-Down ngay tại Bước 4 (`Xuất trận`) và cho phép vào chơi Chương 2D tương ứng ngay cả trên 6 chặng không có trận bắt buộc cũ.
- [x] Khắc phục triệt để các cảnh báo React DOM trên Web (`accessibilityViewIsModal`, `accessibilityElementsHidden`, `importantForAccessibility`, `accessibilityIgnoresInvertColors`) trong `frontend/components/ui.tsx`, `SagaChest.tsx`, `RolePlayWorld.tsx`.
- [x] Bổ sung bộ kiểm thử hợp đồng mới vào `frontend/tests/student-nav.test.cjs` xác minh đủ 12 chương, 11 danh tướng + Minh Vũ, 3 tư duy quân sự nhà Trần, điều khiển kép, bãi cọc gỗ lim Bạch Đằng, Bản Đồ Chiến Dịch, Sổ Tay Sử Việt và quân hàm Thượng Quốc Công.

### [Hoàn thành] Giai đoạn 7 — Xây dựng, khởi động lại máy chủ cục bộ & kiểm thử toàn diện
- [x] **Biên dịch Backend (`npm run build`):** Thành công `0` lỗi.
- [x] **Kiểm thử Backend (`48/48` ca vượt qua):**
  - `test/saga_engine.spec.ts`: **24/24 passed**.
  - `test/saga.spec.ts`: **16/16 passed** (bao gồm ca kiểm thử mới cho `GET /api/saga/topdown`, `POST /api/saga/topdown/complete`, lưu 12 chương, 12 trang Sổ Tay Sử Việt, thăng quân hàm lên *Đại vương Thượng Quốc Công*, chống cộng thưởng trùng và kiểm soát quyền học sinh).
  - `test/world.spec.ts`: **8/8 passed**.
- [x] **Khởi động lại máy chủ cục bộ cổng 8000:** Đã ánh xạ thành công `GET /api/saga/topdown` và `POST /api/saga/topdown/complete` (`0` file migration DB mới), xác thực tài khoản học sinh `HSVu463116052007` thành công.
- [x] **Kiểm tra kiểu dữ liệu & kiểm thử Frontend:**
  - `npm run typecheck` (`tsc --noEmit`): **0 lỗi**.
  - `npm test` (`node --test tests/*.test.cjs`): **225/225 passed (`fail 0`)**, bao gồm ca kiểm thử hợp đồng mới trong `frontend/tests/student-nav.test.cjs` xác minh đủ 12 chương từ PDF Tập 5, Minh Vũ + 11 danh tướng, 3 tư duy quân sự, điều khiển kép WASD/Mũi tên + Space & chạm mặt đất, mũi tên vàng, nút kỹ năng lớn, thủy triều rút & bãi cọc gỗ lim Bạch Đằng, Bản Đồ Chiến Dịch, Sổ Tay Sử Việt và quân hàm Thượng Quốc Công.
- [ ] **Lưu ý kiểm chứng trình duyệt tự động:** Kết nối `chrome_devtools` bị chờ xác nhận *"Allow remote debugging?"* trên Chrome; người dùng có thể mở thẳng trang cục bộ `http://localhost:8081/donga_00000001_dongalocal_mienbac?role=student` để trải nghiệm trực tiếp ngay.

---

## 5. Danh sách tệp đã tạo mới / cập nhật trong đợt triển khai này

| Tệp | Loại | Vai trò |
|---|---|---|
| `tranghs.md` | Tạo mới | Nhật ký triển khai chi tiết từng giai đoạn, nguồn trích xuất PDF và kết quả kiểm thử |
| `frontend/lib/topdown-chapters.ts` | Tạo mới | Dữ liệu chuẩn 12 chương chiến dịch, 11 danh tướng + Minh Vũ, 12 cốt truyện Visual Novel đầu/cuối, 12 tình huống Chiến thuật, 12 trang Sổ Tay Sử Việt & 8 bậc Quân hàm |
| `frontend/components/portal/TopDownCanvas.web.tsx` | Tạo mới | Engine Game 2D Top-Down 60fps trên HTML5 Canvas HiDPI (12 địa hình lịch sử, thủy triều rút & bãi cọc gỗ lim Bạch Đằng, điều khiển kép WASD/Mũi tên + Space & chạm đất, mũi tên vàng chỉ đường, nút kỹ năng 88×88px) |
| `frontend/components/portal/TopDownCanvas.tsx` | Tạo mới | Bản dự phòng tương thích nền tảng di động gốc |
| `frontend/components/portal/TopDownGameScreen.tsx` | Tạo mới | Giao diện toàn màn hình ghép Visual Novel, Lựa chọn Chiến thuật, Game 2D 60fps, Bản Đồ Chiến Dịch 12 chương, Sổ Tay Sử Việt 12 trang và Quân hàm Thượng Quốc Công |
| `backend/src/saga/saga.controller.ts` | Cập nhật | Thêm tuyến `GET /api/saga/topdown` và `POST /api/saga/topdown/complete` kèm kiểm tra DTO |
| `backend/src/saga/saga.service.ts` | Cập nhật | Lưu tiến trình 12 chương, Sổ Tay Sử Việt và Quân hàm trong `hk_players.appearance.saga_topdown` (không tạo migration DB) và đồng bộ hoàn thành Bước 4 chặng local |
| `backend/test/saga.spec.ts` | Cập nhật | Bổ sung ca kiểm thử tích hợp end-to-end cho API chiến dịch 12 chương & quân hàm Thượng Quốc Công |
| `frontend/types/saga.ts` | Cập nhật | Khai báo kiểu `TopDownProgress` và `TopDownCompleteResult` |
| `frontend/lib/saga-api.ts` | Cập nhật | Thêm hàm `topDownProgress()` và `completeTopDown()` |
| `frontend/components/portal/SagaKit.tsx` | Cập nhật | Bổ sung chân dung minh họa `minh-vu`, `yet-kieu`, `ngot-luong-hop-thai`, `thoat-hoan`, `o-ma-nhi`, `truong-van-ho` |
| `frontend/components/portal/SagaPlay.tsx` | Cập nhật | Nối `BattleScreen` (Bước 4: Xuất trận) sang `TopDownGameScreen` theo chương của chặng đang học |
| `frontend/components/portal/SagaHome.tsx` | Cập nhật | Cập nhật mô tả Bước 4 (`StageSheet`) hiển thị tên chương 2D Top-Down và mở vào chơi trên toàn bộ lộ trình |
| `frontend/components/ui.tsx`, `SagaChest.tsx`, `RolePlayWorld.tsx` | Cập nhật | Chặn prop chỉ dành cho native trên web (`accessibilityViewIsModal`, `accessibilityElementsHidden`, `importantForAccessibility`, `accessibilityIgnoresInvertColors`) để xóa sạch cảnh báo DOM |
| `frontend/tests/student-nav.test.cjs` | Cập nhật | Bổ sung ca kiểm thử hợp đồng cho Game 2D Top-Down 12 chương, Sổ Tay Sử Việt & Thượng Quốc Công |

---

## 6. Đợt nâng cấp 2 — Đồ họa 2D chi tiết, 5 chế độ chơi đa dạng (tránh đánh lặp lại), Bạch Đằng 4 giai đoạn có sai-phạt & Hậu sự Ô Mã Nhi (28/11/2026)

### 6.1. Nâng cấp đồ họa 2D Top-Down chi tiết hơn (Offscreen Pre-baked Diorama + Hoạt ảnh 60fps)
- Dựng lớp nền minh họa 2D chi tiết theo từng chiến trường (tối ưu bằng offscreen canvas nên vẫn đạt mượt 60fps):
  - **Kiến trúc cổ Việt Nam 2D Top-Down:** Mái đình ngói đỏ cong 2 tầng có sống mái vàng & sân gạch (*Điện Đại Minh*, *Điện Diên Hồng*, *Thao trường Sát Thát*, *Doanh trại Hàm Tử*, *Thành Thăng Long*, *Sa bàn Hưng Đạo Vương*), nhà mái tranh, lều tròn Mông Cổ, cầu gỗ có ván và lan can (*Cầu Phù Lỗ*), rặng cây tán nhiều lớp có bóng đổ, đảo đá vôi Hạ Long (*Vân Đồn*), lạch bè hỏa công hai bờ *Sông Bạch Đằng*.
  - **Nhân vật & Chiến thuyền giàu chi tiết:** Áo choàng phất sau lưng Minh Vũ, thuyền rồng có mái chèo nhịp nhàng và vệt sóng rẽ nước, chiến thuyền Nguyên có cánh buồm nẹp tre chữ *"元"*, thuyền lương chở bao thóc vàng, kỵ binh Mông Cổ có hình ngựa, vòng đèn tuần tra đêm sông Lục Đầu, và lá cờ thêu 6 chữ vàng *"PHÁ CƯỜNG ĐỊCH · BÁO HOÀNG ÂN"* của Trần Quốc Toản.
  - **Minimap chiến thuật góc trên trái (`168×100px`):** Hiển thị địa hình, vị trí Minh Vũ, điểm bàn kế sách/kho lương, kẻ địch và cọc gỗ lim Bạch Đằng; hỗ trợ **chạm/nhấp trực tiếp lên minimap** để điều quân nhanh.

### 6.2. 5 Chế độ chơi 2D Top-Down riêng biệt (chấm dứt đánh nhau lặp lại)
1. **Bàn kế sách & Lên kế hoạch (`council-plan`):**
   - **Chương 4 (Bến Bình Than & Điện Diên Hồng):** Minh Vũ đi qua 5 điểm hội nghị trên bản đồ 2D (Lầu thuyền Vua Trần Nhân Tông → Thuyền tắm nước thơm hòa giải Quốc Tuấn & Quang Khải → Bến thuyền tha tội giao ấn Vân Đồn cho Trần Khánh Dư → Đội nghĩa binh cờ 6 chữ vàng Trần Quốc Toản → Điện Diên Hồng họp bô lão hô *"QUYẾT CHIẾN!"*).
   - **Chương 11 (Sa bàn Hưng Đạo Vương & Phá cầu xẻ đường Nội Bàng):** Họp sa bàn, phá cầu đường bộ chặn Trình Bằng Phi, đào hầm chông bẫy ngựa hẻm núi tre gai Thích Trúc, bố trí phục kích Nội Bàng chặn Thoát Hoan – A Bát Xích và đốt đài lửa báo hiệu Bạch Đằng.
2. **Thực thi Thanh dã / Vườn không nhà trống (`thanh-da`):**
   - **Chương 2 (Thăng Long & Cầu Phù Lỗ — 1258):** Sơ tán 3 kho lương & dân cư Thăng Long xuống thuyền về Thiên Mạc, gặp Thái sư Trần Thủ Độ bàn kế (*"Đầu thần chưa rơi xuống đất"*), và phá sập 2 nhịp Cầu Phù Lỗ trên sông Cà Lồ cản kỵ binh Mông Cổ.
   - **Chương 5 (Rút lui Thanh dã 1285 & Bãi nổi Mạn Trò):** Hộ tống thuyền ngự hai vua rút về Thiên Trường, dọn sạch kho lương ven sông và giữ 3 chốt phòng tuyến Bãi nổi Mạn Trò cùng Bảo Nghĩa vương Trần Bình Trọng.
3. **Thủy đặc công tàng hình đục thuyền đêm (`stealth-sabotage`):**
   - **Chương 10 (Yết Kiêu trên sông Lục Đầu đêm sương):** Nhấn `Space` để **Lặn sâu tàng hình dưới mặt nước** tránh chùm đèn tuần tra xoay quanh 5 chiến thuyền lớn của Ô Mã Nhi, áp sát thân tàu bấm `Space` đục thủng đáy đánh chìm thuyền giặc.
4. **Đại chiến Sông Bạch Đằng 4 giai đoạn chi tiết có cơ chế SAI-PHẠT THẬT (`bach-dang-master`):**
   - **Giai đoạn 1 — Triều rút (`stake`):** Nước cạn để lộ **Bãi cạn ngã ba sông Chanh**. Người chơi tự di chuyển hoặc chạm lòng sông cắm đủ **8 cụm cọc gỗ lim bịt sắt**.
     - *Hậu quả nếu làm sai:* Cắm cọc vào 2 vùng **Cửa lạch bè hỏa công** sẽ bị cảnh báo đỏ *"SAI CHIẾN THUẬT"* và làm giảm số bè hỏa công ở Giai đoạn 3; cắm quá thưa ở bãi cạn trung tâm sẽ tạo khe hở cho thuyền giặc thoát ra biển!
   - **Giai đoạn 2 — Triều cường (`lure`):** Nước dâng cao che khuất bãi cọc. Minh Vũ & Nguyễn Khoái bấm `Space` khiêu chiến nhử 4 chiến thuyền lớn (gồm kỳ hạm Ô Mã Nhi – Phàn Tiếp) đi xuyên qua đúng bãi cọc.
     - *Hậu quả nếu làm sai:* Đánh trực diện quá sớm lúc triều còn cao bị cảnh báo chiến thuật; không nhử địch vào vùng cọc trước khi nước rút sẽ khiến hạm đội giặc tiến thẳng ra cửa biển!
   - **Giai đoạn 3 — Triều rút mạnh & Phản công hỏa công (`counter`):** Giữa trưa nước rút mạnh, toàn bộ cọc gỗ lim do người chơi cắm nhô lên kèm bọt trắng; thuyền địch đâm vào bị **MẮC CỌC GỖ LIM** gần như đứng yên. Bấm `Space` thả **Bè Hỏa Công** từ hai cửa lạch thiêu rụi đội hình giặc!
     - *Hậu quả nếu thất bại:* Nếu để ≥ 2 chiến thuyền lọt khe hở thoát ra cửa biển phía Đông → **THUA TRẬN** kèm bảng *Rút kinh nghiệm chiến thuật* liệt kê rõ các sai lầm đã mắc!
   - **Giai đoạn 4 — Hậu sự lịch sử Bắt giam & Xử lý Ô Mã Nhi (1288–1289) (`topdown-epilogue-modal`):**
     - Sau khi bắt sống **Ô Mã Nhi** và **Phàn Tiếp** áp giải về giam giữ ở Thăng Long (Phàn Tiếp bệnh chết trong ngục), Hốt Tất Liệt sai sứ đòi trả Ô Mã Nhi năm 1289.
     - Học sinh trực tiếp giải quyết tình huống ngoại giao – quân sự hóc búa: **Cấp thuyền tiễn Ô Mã Nhi về nước mùa xuân 1289 để giữ hòa khí không cho nhà Nguyên lấy cớ đánh lần 4, nhưng bí mật sai thợ lặn đục thủng đáy thuyền giữa biển khiến tên tướng tàn ác từng quật phá Chiêu Lăng chết chìm** (trích *Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 247–250*).
5. **Các trận phản công then chốt (`combat-push`):**
   - Chương 1 (Bình Lệ Nguyên), Chương 3 (Đêm phản công Đông Bộ Đầu — cuối tháng 1/1258), Chương 6 (Hàm Tử Quan), Chương 7 (Chương Dương & Giải phóng Thăng Long), Chương 8 (Phục kích Vạn Kiếp – Tây Kết diệt Toa Đô, Thoát Hoan chui ống đồng tháo chạy), Chương 9 (Hải chiến Vân Đồn đánh tan 70 thuyền lương Trương Văn Hổ).

### 6.3. Bản Đồ Chiến Dịch 3 Cuộc Kháng Chiến & Kiểm chứng đợt 2
- Bản Đồ Chiến Dịch trong `TopDownGameScreen.tsx` hiển thị rõ hộp tóm tắt **Diễn biến & chiến thuật** và **Trận then chốt & kết quả** cho cả 3 cuộc kháng chiến (1258, 1285, 1287–1288) kèm nhãn chế độ chơi của từng chương.
- `npm run typecheck`: **0 lỗi**.
- `node --test tests/student-nav.test.cjs tests/title-split.test.cjs`: xác minh toàn bộ ca kiểm thử mới & cũ đều vượt qua.

---

## 7. Tích hợp bộ ảnh minh họa PNG từ `Hao_Khi_Dong_A_60_anh.zip` (28/11/2026)

### 7.1. Tối ưu & nhập tài nguyên vào `frontend/assets/student-pack/`
Đã trích xuất, giữ nguyên kênh trong suốt RGBA và nén tối ưu (`16.95 MB → 4.18 MB`, giữ sắc nét chuẩn Retina 256×256 / 320×320 / 512×107) toàn bộ **56 tệp PNG hoạt động** phù hợp Hành trình Đông A 3 phần (không đưa 4 tệp thuộc nhánh Khối 6–9 là `dong-co`, `rong-thoi-tran`, `thuyen-chien`, `rong-cuon` để tuân thủ hợp đồng kiểm thử local):
- **17 huy hiệu thành tích** (`assets/student-pack/badges/*.png`): đủ 12 huy hiệu trò chơi hóa (`lan-1-chien-thang`, `lan-2-chien-thang`, `lan-3-chien-thang`, `bay-ngay-lien-tiep`, `ba-muoi-ngay`, `tram-cau-dung`, `diem-tuyet-doi`, `chan-hoc`, `cap-5`, `cap-10`, `nha-suu-tam`, `hoc-gia`) và 5 huy chương Hành trình Đông A (`saga-dong-bo-dau`, `saga-dien-hong`, `saga-tay-ket`, `saga-van-don`, `saga-bach-dang`).
- **13 ảnh đại diện nhân vật** (`assets/student-pack/avatars/*.png`): huy chương chữ cái `VĐ` mặc định (`chu-cai-vd.png`, tự kích hoạt khi học sinh chưa tải ảnh và có chữ cái đầu `VĐ`, giữ nguyên chữ cái động cho học sinh khác) + 6 Rồng Con (`rong-con-vui`..`rong-con-dang-yeu`) + 6 danh tướng/quân sĩ (`tran-hung-dao`..`tran-khanh-du`).
- **14 vật phẩm Cửa hàng Đông A** (`assets/student-pack/shop/*.png`): `co-dong-a`, `co-sat-that`, `co-pha-cuong-dich`, `hoi-tim`, `goi-y-50-50`, `ao-dan-binh`, `giap-da`, `giap-sat`, `chien-bao-do`, `chien-bao-vang`, `dong-bang-chuoi`, `gay-tre`, `kiem-sat`, `cung-no`.
- **6 khung ảnh đại diện** (`assets/student-pack/frames/*.png`): `go-moc`, `dong-bo-dau`, `chuong-duong`, `bach-dang`, `lua-dong-a`, `hoa-sen-vang` (vòng giữa trong suốt phủ khớp lên ảnh đại diện).
- **4 logo cờ hiệu góc ảnh** (`assets/student-pack/flags/*.png`): `sat-that`, `pha-cuong-dich`, `coc-bach-dang`, `an-dong-a`.
- **2 dải danh hiệu chiến công** (`assets/student-pack/titles/*.png`): `nguoi-giu-lang`, `dong-long-giu-nuoc`.

### 7.2. Tệp mã nguồn đã tạo / cập nhật
- `frontend/components/portal/StudentPackMedia.ts` *(mới)*: bảng ánh xạ tĩnh (`INITIALS_VD_ART`, `AVATAR_ART`, `BADGE_ART`, `SHOP_ITEM_ART`, `FRAME_ART`, `FLAG_ART`, `TITLE_ART`) theo đúng mã DB.
- `frontend/components/portal/SagaLook.tsx`: cập nhật `CharacterAvatar`, `DefaultStudentAvatar`, `AvatarPicker` (Ảnh 1 — Ảnh nhân vật), `FramedAvatar` (phủ khung ảnh trong suốt đúng tỉ lệ lỗ giữa + giữ hiệu ứng ánh sáng/lấp lánh và tôn trọng `isReduceMotionEnabled`), `FlagMark` (logo cờ hiệu PNG), `TitleBadge` (dải danh hiệu PNG) và xem trước khung khóa trong `SlotCard`.
- `frontend/components/portal/StudentApp.tsx`: đồng bộ ảnh đại diện mặc định trên thanh đầu trang qua `FramedAvatar`.
- `frontend/components/portal/StudentProfile.tsx`: nâng cấp `BadgeEmblem` (Ảnh 2 — 17 huy hiệu trong `HUY HIỆU CỦA EM`, kích thước 56px trên lưới và 96px trong hộp chi tiết; huy hiệu chưa mở hiển thị dịu màu kèm ổ khóa, huy hiệu đã đạt sáng rực đầy màu).
- `frontend/components/portal/SagaKit.tsx`: nâng cấp `Medal` dùng cùng `BADGE_ART` để đồng bộ cả mục *Huy chương* trong màn *Bộ thẻ*.
- `frontend/components/portal/StudentQuestsShop.tsx`: nâng cấp 14 thẻ vật phẩm trong `Cửa hàng Đông A` (Ảnh 3 — khung 60×60 hiển thị ảnh PNG 54×54 sắc nét + ảnh lớn 76×76 trong hộp xác nhận mua hàng), đồng thời tab `Khung, Cờ & Danh hiệu` hiển thị đồng bộ bộ ảnh đại diện, cờ hiệu, khung ảnh và danh hiệu mới.
- `frontend/tests/student-nav.test.cjs`: bổ sung ca kiểm thử xác minh đủ 56 tệp PNG tồn tại trên đĩa và được nối đúng vào toàn bộ màn hình liên quan.

### 7.3. Kiểm chứng đợt 3
- `npm --prefix frontend run typecheck`: **0 lỗi**.
- `node --test frontend/tests/student-nav.test.cjs`: **14/14 ca kiểm thử đạt**.

---

## 8. Mở rộng đủ 60/60 ảnh, Cửa hàng phong phú, Kho đồ của em & Khung đại diện trực tiếp (28/11/2026)

### 8.1. Hoàn thiện đủ 60/60 ảnh PNG từ `Hao_Khi_Dong_A_60_anh.zip`
- Nhập thêm 4 tệp ảnh còn lại vào `frontend/assets/student-pack/` và ánh xạ trong `StudentPackMedia.ts`:
  - **2 Khung ảnh đại diện mới**: `Khung Đồng cổ` (`dong-co.png`), `Khung Rồng thời Trần` (`rong-thoi-tran.png`) → tổng **8/8 khung ảnh**.
  - **2 Logo cờ hiệu góc ảnh mới**: `Cờ Thuyền chiến` (`thuyen-chien.png`), `Cờ Rồng cuộn` (`rong-cuon.png`) → tổng **6/6 logo cờ hiệu**.

### 8.2. Cửa hàng phong phú hơn & API đổi vàng lưu vào Kho đồ (`backend/`)
- `backend/src/saga/saga.service.ts` & `saga.controller.ts`:
  - Mở rộng `FRAMES` (8 khung) và `FLAGS` (6 logo cờ hiệu) với **cơ chế mở khóa kép**: vừa nhận miễn phí khi chơi đạt thành tích (hoàn thành chặng / chiến dịch Xuất trận 2D / hòm báu / chuỗi ngày / cấp độ / thẻ nhân vật / Trạng nguyên), vừa có thể **đổi bằng vàng trực tiếp ở Cửa hàng**.
  - Bổ sung `POST /api/saga/cosmetics/buy` (`kind: 'frame' | 'flag', code`): máy chủ xác thực số dư vàng, trừ vàng nguyên tử qua `hk_gold_ledger` (`reason: 'shop'`), lưu sở hữu vĩnh viễn vào `hk_players.appearance.saga_owned_cosmetics` (không cần migration DB) và tự động gắn ngay lên khung ảnh đại diện.
  - Mỗi mục trong `GET /api/saga/cosmetics` trả thêm `price` và `source` (`'free' | 'achievement' | 'shop' | null`) để hiển thị rõ nguồn gốc trong Kho đồ.
  - `GET /api/saga/home` trả thêm `equipment` (`outfit`, `weapon`, `banner` kèm `code`) từ `game.service.ts` để đồng bộ hiển thị trang bị xuyên suốt toàn trang học sinh.
- `backend/src/game/game.service.ts`: bổ sung `code` trong `appearance()` để frontend hiển thị đúng hình PNG của trang phục / vũ khí / cờ hiệu đang mặc.

### 8.3. Kho đồ của em & Khung đại diện cập nhật trực quan (`frontend/`)
- `frontend/components/portal/SagaLook.tsx`:
  - Bổ sung `AvatarEquipmentStage` (khung trưng bày nhân vật hiển thị đồng thời ảnh đại diện, khung ảnh, logo góc ảnh và 3 huy hiệu trang bị **Cờ hiệu · Trang phục · Vũ khí** bằng ảnh PNG thật bám quanh khung) và `EquippedGearRow`.
  - Bổ sung bộ chọn **Khung ảnh đại diện** ngay trong `ProfileLook`.
- `frontend/components/portal/StudentQuestsShop.tsx`:
  - Tab **Tất cả** hiển thị trọn bộ 14 vật phẩm Cửa hàng + 8 Khung ảnh đặc biệt + 6 Logo cờ hiệu góc ảnh (với nút **Mua bằng vàng**, **Xem thử**, **Trang bị ngay**).
  - Bổ sung tab **Kho đồ của em** (`testID="shop-inventory-section"`) + nút truy cập nhanh trên đầu trang: gom toàn bộ vật phẩm học sinh đã đạt khi chơi hoặc đã mua (Trang phục/Vũ khí/Cờ hiệu, Khung ảnh, Logo góc ảnh, Danh hiệu, 13 Ảnh nhân vật, Vật phẩm hỗ trợ kèm số lượng, Huy hiệu đã đạt) với nhãn nguồn (`Đạt khi chơi` / `Đã mua` / `Có sẵn`) và nút **Trang bị** gắn trực tiếp lên khung đại diện.
  - Khung trưng bày bên trái (`shop-preview-card`) dùng `AvatarEquipmentStage` + danh sách trang bị có ảnh thu nhỏ PNG thật; mua xong vật phẩm mặc được hoặc khung/cờ sẽ tự lưu vào Kho đồ và hiển thị ngay trên khung đại diện.
- `frontend/components/portal/StudentProfile.tsx` & `StudentDashboard.tsx`:
  - Thêm mục chọn **Khung ảnh đại diện** (`profile-frames`) trực tiếp trong Hồ sơ của em và hiển thị dải trang bị `EquippedGearRow` ngay trên thẻ đầu Hồ sơ & Bảng điều khiển.

### 8.4. Kiểm chứng đợt 4 & rà soát hiển thị đủ 60/60 ảnh PNG
- Đã kiểm tra đối chiếu từng điểm ảnh 1-1 giữa `Hao_Khi_Dong_A_60_anh.zip` và `frontend/assets/student-pack/`: **60/60 khớp hoàn toàn, 0 ảnh thiếu**.
- Bổ sung hiển thị & mua bằng vàng cho cả **2 dải danh hiệu vẽ tay** (`Người giữ làng`, `Đồng lòng giữ nước`) cùng 5 danh hiệu chiến công ngay trên tab **Tất cả** (`shop-all-titles`), tab **Khung, Cờ & Danh hiệu** và hiển thị trọn bộ 8 khung / 7 danh hiệu / 6 cờ hiệu trong **Hồ sơ của em** (kèm mở khóa ở Cửa hàng), đồng thời cập nhật `AvatarFigure` trong `GameKit.tsx` dùng ảnh PNG thật.
- `npm --prefix backend run build`: **0 lỗi**.
- `npm --prefix backend test -- --runInBand test/saga.spec.ts test/game.spec.ts`: **37/37 ca kiểm thử tích hợp đạt** (xác minh đủ 8 khung ảnh, 6 logo cờ hiệu, 7 danh hiệu, `POST /api/saga/cosmetics/buy` cho cả `frame | flag | title`, trừ vàng sổ cái, lưu Kho đồ, tự gắn lên khung đại diện, chống mua trùng & `home.equipment`).
- `npm --prefix frontend run typecheck`: **0 lỗi**.
- `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20 ca kiểm thử đạt** (xác minh đủ 60/60 tệp PNG).

---

## 9. Bổ sung 5 Sách lược Hỗ trợ Học tập Đông A trong Cửa hàng, Kho đồ & Phiên học thật (28/11/2026)

### 9.1. Tham khảo mô hình trò chơi hóa giáo dục quốc tế (công bằng, không bán đáp án)
Từ các nền tảng học tập gamified tiêu biểu (**Quizizz**, **Duolingo**, **Gimkit**, **Classcraft**), bổ sung **5 vật phẩm hỗ trợ học tập** mới bên cạnh 3 vật phẩm cũ (*Hồi đầy tim*, *Gợi ý 50/50*, *Đóng băng chuỗi ngày*) — nâng mục **Hỗ trợ** lên **8 vật phẩm**, tất cả đều có hiệu ứng thật do máy chủ xử lý và **tuyệt đối không tiết lộ đáp án**:
1. **Khiên Cơ Hội Thứ Hai** (`luot-thu-lai`, 40 vàng, tối đa 5) — *tham khảo Immunity (Quizizz)*: đỡ 1 lần chọn nhầm ở câu Trắc nghiệm / Chiến thuật / Bản đồ, gạch bỏ phương án sai vừa chọn để học sinh suy luận chọn lại.
2. **Đồng Hồ Cát Ngưng Đọng** (`dong-bang-gio`, 35 vàng, tối đa 5) — *tham khảo Time Freeze (Quizizz) & Extra Time (Classcraft)*: cộng thêm **+30 giây** suy nghĩ vào đồng hồ máy chủ khi làm *Câu hỏi ôn tập tính giờ*.
3. **Cổ Vũ Hào Khí (x2 KN · 15 phút)** (`nhan-doi-kn`, 60 vàng, tối đa 3) — *tham khảo XP Boost (Duolingo) & 2X (Quizizz)*: kích hoạt nhân đôi điểm KN trong **15 phút** học tập trung (*Hội đồng quân sự*, *Câu hỏi ôn tập*, *Xuất trận 2D*).
4. **Cuộn Sử Gợi Mở** (`cuon-su-goi-mo`, 30 vàng, tối đa 8) — *tham khảo Study Cue / Scaffolding (Classcraft)*: mở mục tiêu bài học, nguồn sử liệu và đoạn bối cảnh từ thẻ Binh thư cùng mục tiêu (không lộ đáp án) để học sinh tự suy luận.
5. **Bùa Giữ Chuỗi Đúng** (`bao-ve-chuoi-cau`, 45 vàng, tối đa 5) — *tham khảo Streak Saver (Quizizz) & Insurance (Gimkit)*: bảo vệ chuỗi trả lời đúng liên tiếp trong *Câu hỏi ôn tập* không bị đặt lại về 0 khi lỡ sai 1 câu.

### 9.2. Hình ảnh minh họa & Tệp mã nguồn đã cập nhật
- Tạo mới **5 biểu tượng vẽ tay PNG nền trong suốt** đồng bộ phong cách nhà Trần vào `frontend/assets/student-pack/shop/` (`luot-thu-lai.png`, `dong-bang-gio.png`, `nhan-doi-kn.png`, `cuon-su-goi-mo.png`, `bao-ve-chuoi-cau.png`) và đăng ký trong `StudentPackMedia.ts` (tổng **65/65 PNG**).
- `backend/src/saga/practice.ts`, `saga.service.ts`, `saga.controller.ts`:
  - Lưu tồn kho sách lược & mốc hết hạn `xp_boost_until` trong `hk_players.appearance.saga_boosters` (không cần migration DB, trừ vàng nguyên tử qua `hk_gold_ledger`).
  - Thêm `GET /api/saga/boosters`, `POST /api/saga/boosters/buy`, `POST /api/saga/boosters/activate`.
  - Xử lý lệnh `action.type === 'booster'` trong cả `actPractice` (Hội đồng quân sự) và `actReview` (Câu hỏi ôn tập) cho cả `goi-y-50-50` lẫn 4 sách lược dùng trong câu hỏi, đồng thời áp dụng hệ số `xpMultiplier` (x2 KN) khi còn hiệu lực.
- `frontend/components/portal/StudentQuestsShop.tsx`: hiển thị trọn bộ 5 sách lược mới trong tab **Hỗ trợ**, tab **Tất cả** và **Kho đồ của em** (kèm nút **Mua**, **Kích hoạt x2 KN** và đồng hồ đếm ngược `x2 KN`).
- `frontend/components/portal/SagaLearn.tsx` & `SagaExtras.tsx`: thêm thanh `StudyAidBar` ngay trong *Hội đồng quân sự* và *Câu hỏi ôn tập* để dùng trực tiếp **Gợi ý 50/50**, **Khiên Cơ Hội Thứ Hai**, **Cuộn Sử Gợi Mở**, **Đồng Hồ Cát +30s**, **Bùa Giữ Chuỗi Đúng** và **Bật x2 KN**, kèm gạch bỏ phương án đã loại và hộp gợi mở sử liệu.

### 9.3. Kiểm chứng đợt 5
- `npm --prefix backend run build`: **0 lỗi**.
- `npm --prefix backend test -- --runInBand test/saga.spec.ts`: **17/17 ca đạt** (gồm ca kiểm thử mua sách lược, kích hoạt `x2 KN` 15 phút, dùng **Cuộn Sử Gợi Mở** & **Khiên Cơ Hội Thứ Hai** đỡ chọn nhầm trong phiên luyện tập thật).
- `npm --prefix frontend run typecheck`: **0 lỗi**.
- `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20 ca đạt** (xác minh đủ **65/65 PNG**).

---

## 10. Nền Vách Gỗ Kết Hợp Hoa Văn Đông A, Tăng Tương Phản Huy Hiệu & Thanh Mục Học Tập 3D (28/11/2026)

### 10.1. Nền kết hợp Ảnh 1 (hoa văn Đông A) + Ảnh 3 (vách gỗ dọc) cho 4 khu vực chính
- Xử lý cắt bỏ dải viền đen bên trái của ảnh vách gỗ (Ảnh 3) theo đúng rãnh ván 128 px lặp mượt liền mạch ngang–dọc, sau đó kết hợp cùng hoa văn chiến binh thời Trần, trống đồng Đông Sơn, cờ chiến, ngọn lửa và mây cuộn của Ảnh 1 tạo ra 3 tệp nền trong `frontend/assets/student-pack/bg/`:
  - `donga-wood-bg.jpg` (`512×638`, sắc gỗ sáng ánh giấy dó khắc hoa văn Đông A rõ nét, giữ độ tương phản cao cho tiêu đề mực nâu/đỏ son và thẻ nội dung).
  - `donga-wood-rich.jpg` (`512×638`, vách gỗ ấm đậm màu khắc nổi họa tiết Đông A cho sảnh chọn lớp *Khóa học của tôi* và cột *MỤC HỌC TẬP*).
  - `wood-planks.jpg` (`512×512`, vách gỗ dọc liền mạch).
- Áp dụng đồng bộ cho trọn vẹn cả 5 khu vực trong khung học sinh:
  - **Bảng điều khiển** (`StudentWorkspace.tsx` + `StudentDashboard.tsx` mở rộng bề ngang tối đa `1420px` cân đối trên màn hình lớn, không còn khoảng kem trống hai bên).
  - **Khóa học của tôi** (`StudentClasses.tsx` dùng `dongaWoodRich`; toàn bộ các mục trong lớp như *Học, Nhiệm vụ, Cửa hàng, Câu hỏi ôn tập, Kỳ thi, Tư liệu, Bộ thẻ, Tin nhắn* dùng nền `dongaWood` trong `StudentWorkspace.tsx` kết hợp cột vách gỗ `dongaWoodRich` bên trái).
  - **Hỏi Tiểu Tướng** (`StudentWorkspace.tsx` + `SagaPage` trong suốt).
  - **Hồ sơ của em** (`StudentProfile.tsx` bỏ nền đục `#F7EFE0` chuyển sang `transparent`, thêm bóng đổ và viền sắc nét cho các thẻ).
  - **Trợ giúp** (`StudentWorkspace.tsx` + `HelpPage` trong suốt).
- Đồng bộ nền `html`/`body` trên web (`#DFC7A4`) và đặt `imageStyle={{ width: '100%', height: '100%', resizeMode: 'repeat' }}` khắc phục lỗi `ImageBackground` của React Native Web chỉ vẽ 1 ô góc trái.

### 10.2. Sửa lỗi tương phản mờ khó thấy trên Hồ sơ của em (Ảnh 2) & Bảng điều khiển (Ảnh 4)
- `frontend/components/portal/SagaLook.tsx`:
  - Nâng cấp bảng màu `RARITY_LOOK` cho `TitleBadge` (đặc biệt độ hiếm *Thường* như `Tân binh Sát Thát` chuyển từ nền xám nhạt chữ trắng khó đọc sang nền xanh lam sẫm hoàng gia `#1E3A5F → #2E5B88` kèm viền vàng kim `#E8C574`, chữ trắng ngà đậm cỡ lớn hơn `11.5px / 13.5px`, tương phản > 11:1 trên cả nền đỏ sẫm lẫn nền kem).
  - Thiết kế lại `EquippedGearRow` (`Giáp da · Trang phục`, `Gậy tre · Vũ khí`, `Cờ Đông A · Cờ hiệu`): chuyển sang thẻ viên thuốc nền sáng viền vàng đồng nổi khối (`#FFF8EB` viền `#E5B24C` trên thẻ đỏ sẫm; `#FFFFFF` viền `#C98A2E` đáy 3 px trên thẻ sáng), lồng mỗi ảnh trang bị PNG vào huy chương tròn sáng `#FEF0C7` `28×28`, chữ tên vật phẩm đậm `#24130B` (`12.5px`) và nhãn loại `#8C3B0C` (`11px`).
- `frontend/components/portal/StudentProfile.tsx`: nâng cấp thẻ `Khoa bảng: Học trò` trên nền đỏ son sang nền vàng sáng `#FEF3C7` viền `#F59E0B` chữ nâu đậm `#78290F`; làm sáng dòng tên lớp/trường (`#FFF4DC`).
- `frontend/components/portal/StudentDashboard.tsx`: nâng cấp thẻ `Danh hiệu: Học trò` sang `#FDE68A` viền `#B45309` chữ `#5C2406`, làm rõ chữ mô tả `#4A3525` và viền thẻ chào mừng `#D8B67C`.

### 10.3. Nâng cấp thanh `MỤC HỌC TẬP` (Ảnh 5) & Thanh điều hướng chính trên cùng với 14 biểu tượng 3D nổi khối
- Tạo trọn bộ **14 biểu tượng 3D bóng nổi nền trong suốt PNG (`192×192`)** trong `frontend/assets/student-pack/nav/` và đăng ký qua `NAV_3D_ICON` & `PRIMARY_3D_ICON` trong `StudentPackMedia.ts`:
  - **8 biểu tượng cột `MỤC HỌC TẬP`**: `chien-dich.png` (sách lịch sử bìa đỏ viền vàng 3D), `nhiem-vu.png` (bia bắn tên vàng 3D), `cua-hang.png` (gian hàng gỗ cổ treo đèn lồng & đồng xu vàng 3D), `cau-hoi.png` (huy chương hỏi chấm hổ phách 3D), `ky-thi.png` (bảng kẹp đề thi dấu sáp đỏ & dấu tích vàng 3D), `tu-lieu.png` (cuộn sử tre ngọc thắt nơ lụa đỏ 3D), `bo-the.png` (quạt thẻ bài sao vàng phát sáng 3D), `tin-nhan.png` (phong thư xanh hoàng gia viền vàng gắn dấu sáp đỏ 3D).
  - **6 biểu tượng thanh điều hướng chính trên cùng**: `trang-chu.png` (đình mái ngói đỏ cong viền vàng 3D), `bang-dieu-khien.png` (bảng điều khiển xanh chàm viền vàng 4 ô ngọc nổi 3D), `khoa-hoc.png` (sách sử mở bìa xanh ngọc bích kẹp dải lụa đỏ 3D), `hoi.png` (huy chương ngọc tím lấp lánh 3 ngôi sao AI 3D), `ho-so.png` (huy chương ngọc lam viền vàng chân dung học giả 3D), `tro-giup.png` (phao cứu trợ ngà – đỏ – vàng đồng 3D).
  - **8 biểu tượng 3D cho 4 chỉ số thành tích & Nhiệm vụ hằng ngày** trong `frontend/assets/student-pack/stats/` (`STAT_3D_ICON` & `QUEST_3D_ICON`): `streak.png` (ngọn lửa chuỗi ngày 3D), `gold.png` (chồng đồng tiền vàng lỗ vuông Đông A 3D), `xp.png` (huy chương sao đỏ son viền vàng 3D), `flag.png` (lá cờ chiến thắng xanh ngọc viền vàng 3D), `zap.png` (tia sét vàng 3D), `star.png` (ngôi sao vàng nổi khối 3D), `target.png` (bia ngắm xanh lục – vàng 3D), `swords.png` (song kiếm bạc chuôi đỏ vàng 3D) — đồng bộ trên *Bảng điều khiển*, *Góc thành tích*, *Nhiệm vụ hằng ngày* (`SagaRail.tsx`) và trang *Nhiệm vụ* (`StudentQuestsShop.tsx`).
- `frontend/components/portal/StudentWorkspace.tsx` & `StudentDashboard.tsx`:
  - Thanh đầu trang hiển thị trọn bộ 6 biểu tượng 3D cỡ `32×32` có bóng đổ, chữ rõ hơn (`14px` đậm); 4 thẻ chỉ số KPI (`36×36`) và 9 thẻ *Lối tắt học tập nhanh* (`42×42`) trên *Bảng điều khiển* cùng đồng bộ biểu tượng 3D.
  - Mở rộng bề ngang cột trái (`264px` màn lớn / `232px` màn vừa) trên nền vách gỗ Đông A `dongaWoodRich`, bảng tiêu đề `MỤC HỌC TẬP` khắc chữ vàng sáng nổi bật, icon 3D `40×40` và chữ **`16px` đậm**.

### 10.4. Kiểm chứng đợt 6
- `npm --prefix frontend run typecheck`: **0 lỗi**.
- `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20 ca đạt** (xác minh đủ **90/90 tài nguyên hình ảnh** trong `StudentPackMedia.ts`).
- Khởi động lại Expo Web local (`http://localhost:8081 --clear`) và xác minh trực quan bằng trình duyệt trên cả 5 màn hình (*Bảng điều khiển*, *Khóa học của tôi*, *Hồ sơ của em*, *Hỏi Tiểu Tướng*, *Trợ giúp*) ở kích thước cửa sổ thật (phủ kín 100% bề ngang, 0 ảnh lỗi).

---

## 11. Thẻ Chuỗi Ngày Học Rồng Sử Nhi Nạp Năng Lượng 7 Ngày & Tự Động Mở Rương (28/11/2026)

### 11.1. Cơ chế Rương Năng Lượng 7 ngày do máy chủ xác thực
- `backend/src/saga/saga.service.ts`:
  - Thêm trạng thái `streak_chest` trong `GET /api/saga/home` tính theo chu kỳ 7 ngày liên tiếp (`streak1` ở 7 ngày, `streak2` ở 14 ngày, …): trả về `key`, `cycle`, `days` (`0..7`), `target: 7`, `percent`, `ready` (chạm mốc 7/7 và chưa mở), `opened`, `total_opened`, `max_gold`, `odds`.
  - Mở rộng `POST /api/saga/chests/:key/open` hỗ trợ mã `streak<cycle>`: kiểm tra `streak_current >= cycle * 7` (chưa đủ trả `409`), quay thưởng hạng rương lớn (*Hiếm / Sử thi / Huyền thoại*: vàng + KN + Khiên giữ chuỗi + tự trang bị *Khung Lửa Đông A* nếu chưa đeo khung), ghi sổ cái nguyên tử `hk_gold_ledger` (`reason = 'chest'`, `ref_key = 'hq:chest:streak<cycle>'`), chống nhận trùng và không làm lệch bộ đếm 13 hòm báu trên bản đồ trong `wardrobe()`.

### 11.2. Giao diện Rồng Sử Nhi & Thanh năng lượng chạy mượt
- `frontend/components/portal/StudentDashboard.tsx` (`DragonStreakCard`):
  - Thay biểu tượng ngọn lửa bằng linh vật **Rồng Sử Nhi** (`rong-con-vui.png` khi đang nạp, đổi sang Rồng đội vương miện `rong-con-vua.png` khi đầy 7/7) có hiệu ứng nhún thở nhẹ nhàng.
  - Thanh năng lượng 7 vạch ngày chạy mượt dần từ `0%` lên mức `days/7` kèm luồng ánh sáng lướt qua (`Animated`, tôn trọng tùy chọn giảm chuyển động) và **Rương báu 3D** (`ChestArt`) gắn ở đầu thanh.
  - Khi đủ `7/7` ngày (`streak_chest.ready === true`), sau nhịp nạp đầy năng lượng sẽ **tự động mở** cửa sổ `ChestOpening` (`autoStart`) kèm biểu ngữ **RƯƠNG RỒNG SỬ NHI · CHUỖI 7 NGÀY** trong `SagaChest.tsx`, tung phần thưởng thật từ máy chủ và tự làm mới số vàng / KN.
- `frontend/components/portal/SagaRail.tsx`: đồng bộ biểu tượng Rồng Sử Nhi kèm thanh năng lượng thu gọn `x/7` + rương mini trong *Góc thành tích* bên trong *Khóa học của tôi*.

### 11.3. Kiểm chứng đợt 7
- `npm --prefix backend run build`: **0 lỗi**.
- `npm --prefix backend test -- --runInBand test/saga.spec.ts`: **18/18 ca đạt** (gồm ca kiểm thử đầy đủ chu kỳ Rương Rồng Sử Nhi 1/7 → 7/7 → mở thưởng nguyên tử → chống mở lặp → chu kỳ 2 ngày 8).
- `npm --prefix frontend run typecheck`: **0 lỗi**; `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20 ca đạt**.
- Khởi động lại backend local (`http://localhost:8000`) và kiểm tra trực quan trên Chrome (`http://localhost:8081`).


---

## 12. Trang phục khoác trực tiếp lên nhân vật, thêm 5 vũ khí Đông A chọn trong Xuất trận và Nhiệm vụ & Thi đua trong lớp học (28/11/2026)

### 12.1. Khoác trực tiếp Trang phục lên nhân vật trên toàn bộ giao diện (chỉ Trang phục, tuyệt đối không gắn kỹ năng)
- Cập nhật `CharacterAvatar` và `FramedAvatar` trong `frontend/components/portal/SagaLook.tsx`:
  - Khai báo danh sách cho phép `WEARABLE_OUTFIT_CODES` chỉ gồm 5 mã Trang phục (`ao-dan-binh`, `giap-da`, `giap-sat`, `chien-bao-do`, `chien-bao-vang`), bảo đảm tuyệt đối không bao giờ phủ kỹ năng hay vật phẩm hỗ trợ học tập lên thân nhân vật.
  - Căn chỉnh vị trí khoác áo giáp / chiến bào vừa vặn theo tỉ lệ thân của cả 6 nhân vật Rồng Sử Nhi lẫn 6 chân dung danh tướng thời Trần, nằm gọn trong vòng tròn ảnh đại diện và bên dưới lớp khung ảnh.
- Truyền `outfit={home.equipment?.outfit}` (hoặc `shownOutfit` khi thử đồ trong Cửa hàng) đồng bộ vào toàn bộ vị trí hiển thị `FramedAvatar`:
  - `StudentDashboard.tsx` (thẻ chào mừng Bảng điều khiển),
  - `StudentProfile.tsx` (thẻ anh hùng Hồ sơ & hộp chỉnh tài khoản),
  - `SagaRail.tsx` (thẻ hồ sơ cột phải, Giải đấu tuần & Kho trang phục),
  - `StudentApp.tsx` (thanh đỉnh trang & hộp hồ sơ nhanh),
  - `SagaLook.tsx` (`AvatarEquipmentStage` và `WardrobeSheet`) và `StudentQuestsShop.tsx` (xem trước khung trong Cửa hàng).

### 12.2. Bổ sung 5 vũ khí đặc trưng nhà Trần và cho chọn vũ khí trực tiếp trong bước Xuất trận
- **Migration PostgreSQL mới:** `database/migrations/086_them_vu_khi_dong_a.sql` (trước là 083, đổi số ngày 29/11/2026 khi lên main) (cập nhật kèm `database/migrations/README.md` và `AGENTS.md`):
  - Chèn idempotent (`ON CONFLICT (code) WHERE school_id IS NULL DO NOTHING`, chia sẻ theo RLS `039_school_workspaces.sql`) 5 vũ khí mới vào `hk_shop_items` nâng tổng kho vũ khí từ 3 lên **8 vũ khí**:
    1. `truong-thuong` — **Trường thương Đông A** (`120 vàng`, cấp 1): đâm xa, xuyên hàng địch.
    2. `dai-dao` — **Đại đao Sát Thát** (`150 vàng`, cấp 2): chém vòng cung rộng, sát thương cao (+38%).
    3. `song-chuy` — **Song chùy đồng cổ** (`180 vàng`, cấp 3): gây choáng và đẩy lùi kỵ binh.
    4. `hoa-tien` — **Hỏa tiễn Thần cơ** (`220 vàng`, cấp 4): bắn 3 mũi tên lửa cháy tầm xa.
    5. `long-tuyen-kiem` — **Bảo kiếm Long Tuyền** (`260 vàng`, cấp 5): tốc độ ra đòn nhanh kèm sóng kiếm khí.
- **Đồ họa 3D mới:** tạo 5 ảnh PNG nền trong suốt 256×256 đồng bộ phong cách tại `frontend/assets/student-pack/shop/` (`truong-thuong.png`, `dai-dao.png`, `song-chuy.png`, `hoa-tien.png`, `long-tuyen-kiem.png`) và đăng ký vào `SHOP_ITEM_ART` (`StudentPackMedia.ts`, nâng tổng bộ tài nguyên lên **95 ảnh**).
- **Chọn và đổi vũ khí ngay trong Xuất trận (`Học` → Bước 4):**
  - `TopDownGameScreen.tsx`: nạp danh sách vũ khí từ `/api/game/shop`, bổ sung khung **Chọn vũ khí Xuất trận** (`testID="battle-weapon-picker"`) ngay tại bảng chiến thuật trước trận và nút **Kho vũ khí** (`testID="topdown-weapon-btn"`) trên thanh HUD đỉnh để đổi trực tiếp giữa các vũ khí đã sở hữu ngay trong trận (đồng bộ ngược về máy chủ qua `PUT /api/game/appearance`).
  - `TopDownCanvas.web.tsx` & `TopDownCanvas.tsx`: thêm prop `weaponCode`, dựng bảng thông số `BATTLE_WEAPONS` cho cả 8 vũ khí (sát thương, tầm đánh, hồi chiêu, vệt chém vòng cung, gây choáng, đạn tên / 3 mũi hỏa tiễn cháy / kiếm khí) và vẽ đúng hình dáng vũ khí đang cầm trên tay nhân vật Minh Vũ.

### 12.3. Thêm chức năng Nhiệm vụ & Thi đua trong lớp học tại màn hình Nhiệm vụ
- **Backend (`backend/src/saga/saga.service.ts`, `backend/src/saga/saga.controller.ts`):**
  - `GET /api/saga/class-missions` (hỗ trợ `?class_id=`): tổng hợp từ dữ liệu thật (`app_classes`, `app_class_members`, `app_class_teacher_assignments`, `hk_players`, `hk_points`, `hk_saga_progress`, `hk_exams`, `hk_gold_ledger`) ra thông tin lớp học hiện tại, danh sách giáo viên, **3 nhiệm vụ tập thể tuần của cả lớp** (`class-xp`, `class-stages`, `class-streak`), **bảng thi đua bạn cùng lớp** (kèm ảnh đại diện, khung, cờ, trang phục đang mặc, cấp độ, chuỗi ngày, số chặng, KN tuần) và lịch **Kỳ thi sắp diễn ra / đang mở** của lớp.
  - `POST /api/saga/class-missions/:key/claim`: máy chủ kiểm tra quyền thành viên lớp, xác minh tiến độ lớp đã đạt mốc và trao vàng + kinh nghiệm nguyên tử một lần mỗi tuần qua sổ cái `hk_gold_ledger` (`ref_key = hq:cls:<classId>:<weekKey>:<key>`).
- **Frontend (`frontend/types/saga.ts`, `frontend/lib/saga-api.ts`, `frontend/components/portal/StudentQuestsShop.tsx`):**
  - Bổ sung khối **Nhiệm vụ & Thi đua trong lớp học** (`testID="quests-class-section"`) ngay trong `QuestsScreen`: hiển thị tên lớp, khối, giáo viên, chuyển lớp nếu học nhiều lớp, 3 thanh tiến độ mục tiêu tập thể kèm nút **Nhận thưởng** / **Góp sức**, thẻ báo Kỳ thi đang mở, **Bảng thi đua bạn cùng lớp** (`testID="quests-class-leaderboard"`) và lối tắt nhanh sang **Kỳ thi lớp** / **Tin nhắn lớp**.

### 12.4. Kiểm thử xác minh
- `npm --prefix backend run build`: biên dịch TypeScript 0 lỗi.
- `npm --prefix frontend run typecheck`: `tsc --noEmit` 0 lỗi.
- `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20** bài kiểm thử đạt (kiểm tra đủ 95 tài nguyên, khoác Trang phục, Chọn vũ khí Xuất trận và Nhiệm vụ lớp học).
- `npm --prefix backend test -- --runInBand test/saga.spec.ts`: chạy kiểm thử tích hợp PostgreSQL thật cho migration `083`, mua/trang bị vũ khí mới và nhận thưởng nhiệm vụ lớp học.


---

## 13. Tinh gọn màn Nhiệm vụ: gỡ bỏ hoàn toàn "Chơi cùng nhau" và "Chung cả lớp" (29/11/2026)

### 13.1. Gỡ bỏ hoàn toàn các mục nhiệm vụ tập thể / Chơi cùng nhau theo yêu cầu người dùng
- **Frontend:**
  - Xóa màn hình `ClassCoopShow.tsx`, thư mục 15 ảnh `frontend/assets/student-pack/show/`, hằng `SHOW_SCENE_ART` / `SHOW_CHARACTER_ART` trong `StudentPackMedia.ts` (trở về chuẩn **95 tài nguyên tĩnh**).
  - Trong `frontend/components/portal/StudentQuestsShop.tsx` (`QuestsScreen`), gỡ hoàn toàn thanh lọc phạm vi (`quests-scope-filter`, `quests-scope-legend`), khối *Nhiệm vụ chung Lớp / Bảng thi đua lớp* (`quests-class-section`), nút và thẻ *Chơi cùng nhau*, và các nhãn phân tách `Chung cả lớp` / `Cá nhân · Riêng` để màn Nhiệm vụ tập trung gọn gàng vào Thử thách tháng, Nhiệm vụ hằng ngày, Nhiệm vụ tuần này, Quà điểm danh 7 ngày, Mục tiêu mỗi ngày, Lịch chuỗi ngày học và Cách kiếm KN & Vàng.
  - Xóa `classMissions`, `claimClassMission` và `classShow*` trong `frontend/lib/saga-api.ts` cùng các kiểu dữ liệu tương ứng trong `frontend/types/saga.ts`.
- **Backend & Database:**
  - Xóa `backend/src/saga/coop-show.ts`, các route `/api/saga/class-show/*` và `/api/saga/class-missions*` trong `saga.controller.ts` / `saga.service.ts`.
  - Xóa file migration chưa commit `084_choi_cung_nhau_trinh_dien.sql` và dọn 3 bảng `hk_class_show_*` cùng dòng `version = 84` khỏi bản PostgreSQL local thử nghiệm, giữ nguyên 100% dữ liệu học sinh local và kho vũ khí `083`.

### 13.2. Kiểm thử xác minh
- `npm --prefix backend run build`: biên dịch TypeScript 0 lỗi.
- `npm --prefix frontend run typecheck`: `tsc --noEmit` 0 lỗi.
- `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20** đạt (đủ **95 tài nguyên tĩnh**, xác nhận không còn `Chơi cùng nhau`, `Chung cả lớp`, `quests-class-section` hay `ClassCoopShow.tsx`).
- `npm --prefix backend test -- --runInBand test/saga.spec.ts`: **19/19** đạt trên PostgreSQL thật.

---

## 14. Cập nhật bộ 60 tài nguyên hình ảnh mới (`Hao_Khi_Dong_A_120_anh.zip` → tổng 155 ảnh tĩnh) (29/11/2026)

### 14.1. Bổ sung 60 PNG vẽ tay mới (giữ nguyên độ phân giải gốc 95 ảnh hiện có)
- Sao chép 60 tệp PNG mới từ `Hao_Khi_Dong_A_120_anh.zip` vào `frontend/assets/student-pack/` (nâng tổng số tài nguyên tĩnh trong `frontend/components/portal/StudentPackMedia.ts` từ 95 lên **155 ảnh**):
  - **+3 huy hiệu thành tựu** (`badges/` → 20 mẫu): `thong-thao-dia-danh`, `xau-chuoi-su-kien`, `tinh-thong-ba-cuoc-khang-chien`.
  - **+7 ảnh đại diện nhân vật** (`avatars/` → 19 mẫu + huy chương `VĐ`): `su-gia-thang-long`, `bo-lao-dien-hong`, `hoa-tieu-van-don`, `tho-thuyen-bach-dang`, `nguoi-chep-su`, `dan-cong-tai-luong`, `nguoi-giu-trong`.
  - **+6 bảo vật / vật phẩm Cửa hàng** (`shop/` → 30 ảnh gồm trang bị, 8 vũ khí, 6 bảo vật mới & 5 sách lược): `ban-do-song`, `but-long-va-nghien-muc`, `den-dau-hoc-dem`, `the-tre-on-tap`, `trong-lenh`, `tui-luong-hanh-quan`.
  - **+12 khung ảnh đại diện** (`frames/` → 20 mẫu): `truc-dong`, `may-quy-hoa`, `canh-hac-bach-hac`, `ben-phu-lo`, `da-nui-chi-lang`, `gam-thien-truong`, `song-nuoc-van-kiep`, `ben-ngoc-van-don`, `trong-hoi-dien-hong`, `hoang-thanh-thang-long`, `cua-luc-binh-minh`, `but-nghien-dai-viet`.
  - **+14 logo cờ hiệu góc ảnh** (`flags/` → 20 mẫu): `hac-trang-bach-hac`, `cua-ai-chi-lang`, `cong-thanh-thang-long`, `bo-lua-thien-truong`, `trong-dien-hong`, `qua-cam-hoai-van`, `binh-gom-van-don`, `nut-day-thuy-quan`, `duoc-hieu`, `but-su-quan`, `mam-tre-dat-viet`, `mai-cheo-ham-tu`, `vang-trang-cua-luc`, `sen-vang-dai-viet`.
  - **+18 dải danh hiệu vẽ tay** (`titles/` → 20 dải danh hiệu vẽ tay / tổng 25 danh hiệu): `hoc-tro-dong-a` (có sẵn miễn phí), `nguoi-chep-su`, `nguoi-doc-ban-do`, `ban-dong-hoc`, `nguoi-xau-chuoi-su-kien`, `hoa-tieu-van-don`, `nguoi-ke-chuyen-su`, `nguoi-giu-ben`, `su-gia-thang-long`, `nguoi-giu-lua`, `tieng-trong-dien-hong`, `canh-hac-bach-hac`, `nguoi-qua-ai-chi-lang`, `canh-buom-chuong-duong`, `nguoi-giu-thu-kho`, `nguoi-doc-con-nuoc`, `su-gia-dai-viet`, `tinh-anh-dong-a`.

### 14.2. Migration PostgreSQL & tích hợp đồng bộ Backend / Frontend
- **Migration mới:** `database/migrations/087_bo_sung_60_vat_pham_huy_hieu_dong_a.sql` (trước là 084) (cập nhật kèm `database/migrations/README.md` và `AGENTS.md`), chèn idempotent 6 bảo vật mới vào `hk_shop_items` (`kind = 'banner'`, `school_id IS NULL`) và 3 huy hiệu thành tựu mới vào `hk_badges` (`scope = 'system'`).
- **Backend (`backend/src/saga/saga.service.ts`):** mở rộng danh mục chuẩn `FRAMES` (20), `FLAGS` (20), `AVATARS` (19) và bổ sung `EXTRA_TITLES` (18 dải danh hiệu mới) — toàn bộ vừa mở miễn phí theo tiến trình chơi vừa đổi được bằng vàng qua `/api/saga/cosmetics/buy` và trang bị ngay qua `/api/saga/cosmetics/equip`.
- **Frontend (`StudentPackMedia.ts`, `SagaLook.tsx`, `StudentQuestsShop.tsx`):** đăng ký đủ 155 tài nguyên tĩnh, bổ sung màu quầng sáng cho 12 khung ảnh mới & tên 7 nhân vật mới trong `AVATAR_PRESETS`, mở rộng mục **Cờ hiệu & Bảo vật** trong Cửa hàng và ưu tiên trưng bày trọn 20 dải danh hiệu vẽ tay.

### 14.3. Kiểm thử xác minh
- `npm --prefix backend run build`: biên dịch TypeScript 0 lỗi.
- `npm --prefix frontend run typecheck`: `tsc --noEmit` 0 lỗi.
- `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20** đạt (kiểm tra đủ **155 tài nguyên tĩnh** tồn tại trên đĩa).
- `npm --prefix backend test -- --runInBand test/saga.spec.ts`: **20/20** đạt trên PostgreSQL thật (xác minh migration `084`, 6 bảo vật Cửa hàng, 3 huy hiệu mới, 19 ảnh đại diện, 20 khung, 20 cờ hiệu, 25 danh hiệu).

---

## 15. Chuyển toàn bộ trang bị & trang trí sang mua bằng vàng và bỏ nhãn "mẫu" trong Cửa hàng (29/11/2026)

### 15.1. Giảm tối đa trang bị miễn phí, đồng nhất cơ chế đổi bằng vàng
- **Migration mới:** `database/migrations/088_doi_trang_bi_mua_bang_vang.sql` (trước là 085) (cập nhật kèm `database/migrations/README.md` và `AGENTS.md`) — chuyển 2 trang phục từng mở miễn phí theo cấp là `giap-da` (**120 vàng**) và `chien-bao-vang` (**380 vàng**) sang mua bằng vàng (`min_level = 1`), chỉ giữ 3 trang bị khởi đầu mặc định (`ao-dan-binh`, `gay-tre`, `co-dong-a`).
- **Backend (`backend/src/saga/saga.service.ts`, `saga.controller.ts`):**
  - Thêm loại `need: { kind: 'shop' }` và chuyển toàn bộ **20 khung ảnh**, **20 logo cờ hiệu góc ảnh**, **18 dải danh hiệu vẽ tay mới** và **18/19 ảnh đại diện nhân vật** (chỉ giữ 1 Rồng Con vui vẻ mặc định `rong-con-vui` cùng `Ảnh của em`) sang **mua bằng vàng** tại Cửa hàng.
  - Mở rộng `POST /api/saga/cosmetics/buy` hỗ trợ `kind: 'avatar'` (trừ vàng qua `hk_gold_ledger`, lưu vào `saga_owned_cosmetics` và trang bị ngay) và `POST /api/saga/cosmetics/equip` chặn trang bị nhân vật chưa mua (`409`).
- **Frontend (`frontend/components/portal/StudentQuestsShop.tsx`, `frontend/lib/saga-api.ts`, `frontend/types/saga.ts`):**
  - Trưng bày **Ảnh đại diện nhân vật** dưới dạng thẻ mua bằng vàng kèm `Xem thử` trực tiếp trên khung nhân vật ở cả tab **Tất cả** và tab **Khung, Cờ & Danh hiệu**; mục **Kho đồ của em** chỉ hiển thị các nhân vật đã sở hữu.
  - Xóa toàn bộ nhãn chữ `"mẫu"` (`(20 mẫu)`, `(25 mẫu)`, `(20 mẫu có sẵn)`) khỏi các tiêu đề trong Cửa hàng và Kho đồ.

### 15.2. Kiểm thử xác minh
- `npm --prefix backend run build`: **0 lỗi**.
- `npm --prefix frontend run typecheck`: **0 lỗi**.
- `node --test frontend/tests/student-nav.test.cjs frontend/tests/title-split.test.cjs`: **20/20** đạt (kiểm tra đủ 155 tài nguyên và không còn nhãn `mẫu)` / `mẫu có sẵn`).
- `npm --prefix backend test -- --runInBand test/saga.spec.ts`: **20/20** đạt trên PostgreSQL thật (xác minh migration `085`, chặn trang bị chưa mua `409`, mua bằng vàng cho `frame`, `flag`, `title`, `avatar` và trang bị đồng bộ).

---

## 16. Tăng số lượng Nhiệm vụ hằng ngày (3 → 6) và Nhiệm vụ tuần (2 → 5) (29/11/2026)

- **Migration mới:** `database/migrations/089_bo_sung_nhiem_vu_ngay_tuan.sql` (trước là 086) (cập nhật kèm `database/migrations/README.md` và `AGENTS.md`) — bổ sung 6 mẫu nhiệm vụ ngày (`ngay-5-cau-dung`, `ngay-20-cau-dung`, `ngay-1-bai-hoc`, `ngay-1-tran-danh`, `ngay-200-diem`, `ngay-2-chang`) và 6 mẫu nhiệm vụ tuần (`tuan-30-cau`, `tuan-100-cau`, `tuan-3-tran`, `tuan-500-diem`, `tuan-1000-diem`, `tuan-3-hoan-hao`) vào `hk_quest_templates` (tổng 20 mẫu: 10 ngày + 10 tuần).
- **Backend (`backend/src/game/game.service.ts`, `backend/src/saga/saga.service.ts`):**
  - `ensureQuests()` tăng mức giao từ `3` ngày / `2` tuần lên **6 nhiệm vụ hằng ngày** và **5 nhiệm vụ tuần**, đồng thời tự động bổ sung đủ số lượng ngay trong ngày/tuần hiện tại cho học sinh đã đăng nhập trước đó mà vẫn giữ nguyên tiến độ các nhiệm vụ cũ.
  - `SagaService.actPractice()` ghi nhận thêm `perfect_quizzes` khi học sinh đạt 100% ở bước Hội đồng quân sự.
- **Frontend (`frontend/components/portal/StudentQuestsShop.tsx`, `frontend/components/portal/SagaRail.tsx`, `frontend/types/gamification.ts`):**
  - Cập nhật bảng *Cách kiếm KN & Vàng* khớp mức thưởng mới (`+15–45 KN / +5–25 vàng` cho nhiệm vụ ngày; `+60–150 KN / +25–75 vàng` cho nhiệm vụ tuần).
  - Bổ sung đồng hồ đếm ngược trực tiếp theo giờ Việt Nam (`UTC+7`) và tự động tải lại nhiệm vụ ngay khi chạm mốc làm mới: **Nhiệm vụ hằng ngày làm mới mỗi 24 giờ lúc 00:00** (`resets.daily_at = YYYY-MM-DDT00:00:00+07:00`, `LÀM MỚI SAU ... (24H · 00:00)`) và **Nhiệm vụ tuần làm mới đúng Chủ nhật 18:00 chiều** (`questWeekKey(now)` trong `backend/src/game/clock.ts`, `resets.weekly_at = YYYY-MM-DDT18:00:00+07:00`, `LÀM MỚI CN 18:00 · CÒN ...`). Giữ nguyên `weekKey(d)` theo thứ Hai cho giải đấu tuần.

---

## 17. Đồng bộ toàn bộ bản đồ chiến dịch về bộ bản đồ minh họa của menu Học (29/11/2026)

- **Đồng bộ hóa hình ảnh bản đồ (`SagaKit.tsx`, `SagaLearn.tsx`, `SagaExtras.tsx`, `home.tsx`):**
  - Thay toàn bộ các vị trí từng hiển thị bản đồ cũ `ban-do-khang-chien-1/2/3.webp` sang cùng bộ 3 bản đồ minh họa Đông A của menu **Học** (`HALL_ART.map1` `1024×717`, `HALL_ART.map2` `691×1024`, `HALL_ART.map3` `1024×766`):
    1. **Câu hỏi ôn tập** (`ReviewQuiz` → `LocateBody`) — câu hỏi *Chọn địa điểm* trên bản đồ (kèm nhãn nổi `✓` / `✗` trực tiếp trên bản đồ khi trả lời đúng/sai).
    2. **Hội đồng quân sự** (Bước 3/5 trong menu **Học** → `PracticeScreen` → `LocateBody`) — toàn bộ 8 câu *Chọn địa điểm* của 3 cuộc kháng chiến.
    3. **Thám sử** (Bước 2/5 trong menu **Học** → `LoreScene` trong `SagaLearn.tsx`) — thay bản vẽ SVG cũ bằng bản đồ minh họa đúng cuộc kháng chiến (`campaignNo`).
    4. **Trắc nghiệm / Kỳ thi / Làm thử Quiz & Xem lại đáp án sai** (`QuizPlayer.tsx` → `PlacementInput` và `RevealMap` dùng `DongAInteractiveMap` trong `DongAMap.tsx`) — thay bản đồ OpenStreetMap bằng 3 bản đồ minh họa Đông A, quy đổi hai chiều `(x, y) ↔ (lat, lng)` khớp vùng chấm bán kính của máy chủ, hiển thị rõ vòng xanh đáp án đúng, vị trí học sinh đặt và đường nối khi trả lời sai.
    5. **Tư liệu → tab Bản đồ** (`ArchiveScreen` trong `SagaExtras.tsx`).
    6. **Trang chủ công khai** (`MockExplore` và `CampaignMap` trong `home.tsx`, đồng bộ cùng `StudentHall.tsx`).
  - Bổ sung `mapSize()` (giữ đúng tỉ lệ không méo hình) và `mapSpotPos()` trong `SagaKit.tsx` để căn chỉnh chính xác 17 tọa độ địa danh (*Quy Hóa, Bạch Hạc, Phù Lỗ, Đông Bộ Đầu; Vạn Kiếp, Thăng Long, Thiên Trường, Nội Bàng, Vùng Hàm Tử – Chương Dương – Tây Kết, Thu Vật; Vân Đồn – Cửa Lục, Chi Lăng, Trúc Động, Cửa sông Bạch Đằng*) vào đúng vị trí địa danh trên 3 bản đồ minh họa mà không che chữ tên địa điểm.
