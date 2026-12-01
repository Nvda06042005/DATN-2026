-- 01/12/2026 (người dùng xem dòng "Bình Lệ Nguyên (nay thuộc Vĩnh Phúc)" ở trang học sinh: "bỏ thuộc gì đi và bỏ luôn sáp nhập, vẫn để giống tên cũ
-- 'Bình Lệ Nguyên'; kiểm tra coi nào giống vậy nữa thì làm tương tự"): bỏ các chú thích tỉnh / huyện hiện nay đặt trong ngoặc ("(nay thuộc …)",
-- "(… ngày nay)", "(Hưng Yên)", "(Thường Tín)"…) ở nội dung Hành trình Đông A – vì sau sáp nhập tỉnh / bỏ cấp huyện năm 2025 các chú thích
-- này dễ sai – chỉ giữ tên cũ của địa danh. Giữ "(Thăng Long)" (tên kinh đô cũ, không phải đơn vị hành chính hiện nay) và câu "Khảo cổ học ngày nay
-- đã tìm thấy…" (không phải chú thích địa danh). Chỉ đổi chữ, không đổi cấu trúc, không đổi dữ liệu học sinh; chạy lại không đổi gì thêm.

-- 1) tên địa điểm của chặng (dòng "Bước … · Quân lệnh · <nơi> · <ngày>")
UPDATE public.hk_saga_stages SET place = 'Bình Lệ Nguyên' WHERE code = 'binh-le-nguyen' AND place = 'Bình Lệ Nguyên (nay thuộc Vĩnh Phúc)';
UPDATE public.hk_saga_stages SET place = 'Cửa Hàm Tử' WHERE code = 'ham-tu' AND place = 'Cửa Hàm Tử (Hưng Yên)';
UPDATE public.hk_saga_stages SET place = 'Bến Chương Dương' WHERE code = 'chuong-duong' AND place = 'Bến Chương Dương (Thường Tín)';
UPDATE public.hk_saga_stages SET place = 'Tây Kết' WHERE code = 'tay-ket' AND place = 'Tây Kết (Khoái Châu)';
UPDATE public.hk_saga_stages SET place = 'Sông Bạch Đằng' WHERE code = 'bach-dang-938' AND place = 'Sông Bạch Đằng (Quảng Ninh – Hải Phòng)';

-- 2) thẻ Binh thư, câu chuyện Quân lệnh, tổng kết, ghi chú nguồn trong content (thay chữ trên bản JSON; các đoạn không chứa dấu nháy / gạch chéo)
UPDATE public.hk_saga_stages
SET content = replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(
  content::text,
  ' (nay thuộc Quảng Yên, Quảng Ninh và Thủy Nguyên, Hải Phòng)', ''),
  ' (khu vực dốc Hàng Than, gần cầu Long Biên ngày nay)', ''),
  ' (miền Yên Bái – Lào Cai ngày nay)', ''),
  ' (nay thuộc Thường Tín, Hà Nội)', ''),
  ' (nay thuộc Vĩnh Phúc)', ''),
  ' (thuộc Thường Tín)', ''),
  ' (Nghệ An, Hà Tĩnh)', ' ở phía nam'),
  ' (Hưng Yên)', ''),
  ' (Khoái Châu)', ''),
  ' (Nam Định)', ''),
  ' (Ninh Bình)', ''),
  ' (Quảng Ninh)', ''),
  ' (Thường Tín)', ''),
  ' (Hải Dương)', ''),
  ' (Lạng Sơn)', ''),
  ' (Móng Cái)', ''),
  ' (Phú Thọ)', ''),
  ' (Thái Bình)', ''),
  ' (Yên Bái)', '')::jsonb
WHERE content::text ~ ' \((nay thuộc Quảng Yên, Quảng Ninh và Thủy Nguyên, Hải Phòng|khu vực dốc Hàng Than, gần cầu Long Biên ngày nay|miền Yên Bái – Lào Cai ngày nay|nay thuộc Thường Tín, Hà Nội|nay thuộc Vĩnh Phúc|thuộc Thường Tín|Nghệ An, Hà Tĩnh|Hưng Yên|Khoái Châu|Nam Định|Ninh Bình|Quảng Ninh|Thường Tín|Hải Dương|Lạng Sơn|Móng Cái|Phú Thọ|Thái Bình|Yên Bái)\)';

-- 3) lời giải thích sau khi trả lời câu hỏi của chặng
UPDATE public.hk_saga_items
SET explanation = replace(replace(explanation, ' (vùng Lào Cai, Yên Bái ngày nay)', ''), ' (Nam Định ngày nay)', '')
WHERE explanation LIKE '% (vùng Lào Cai, Yên Bái ngày nay)%' OR explanation LIKE '% (Nam Định ngày nay)%';
