-- 30/11/2026 (người dùng: "ở bước 1 nhận lệnh cho kể về nguồn gốc… nhận quân lệnh mới vô xin chào", gửi đoạn trích tài liệu nguồn gốc nhà Trần):
-- bước 1 · Quân lệnh có câu chuyện "nguồn gốc" do Sửu Nhi kể, từng trang có tranh minh họa của website (mã tranh `art` phía giao diện).
-- Chặng đầu tiên (Bình Lệ Nguyên, Phần 1 · 1258) kể nhà Trần ra đời – phần mở đầu của cả hành trình; các chặng khác dùng tóm tắt chặng
-- cho tới khi có tài liệu (backend storyView). Chỉ thêm khóa `story` vào content, không đổi phần còn lại, không đổi dữ liệu học sinh.
-- Dữ kiện đã đối chiếu Wikipedia tiếng Việt (Nhà Lý, Lý Chiêu Hoàng, Trần Thái Tông, Trần Thừa – xem ngày 30/11/2026):
-- tài liệu ghi nhà Lý "kéo dài 126 năm", sửa thành 216 năm (1009–1225) theo Wikipedia; các dữ kiện khác giữ nguyên văn.

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Xin chào! Tớ là Sửu Nhi, cậu bé theo hầu sử quan triều Trần. Trước khi nhận quân lệnh đầu tiên, nghe tớ kể nhà Trần đã ra đời thế nào nhé!",
  "pages": [
    {
      "title": "Cuối triều Lý, Đại Việt suy yếu",
      "art": "march",
      "text": "Vào cuối triều Lý, Đại Việt bước vào suy thoái. Trong nước thì loạn lạc bởi vua Lý Huệ Tông thường xuyên đau yếu, hơn nữa tính tình lại nhu nhược nên không coi trọng việc triều chính. Bên ngoài, các nước phía nam là Chiêm Thành, Chân Lạp thường đem quân sang quấy nhiễu. Còn ở phương bắc, đế quốc Mông Cổ ngày một lớn mạnh và bành trướng từ khắp Âu sang Á, trở thành mối đe dọa cho các nước ở phương Nam, trong đó có nước Tống (Trung Quốc), Đại Lý (Vân Nam, nay thuộc Trung Quốc) và Đại Việt."
    },
    {
      "title": "Nhà Trần thay nhà Lý (1224 – 1225)",
      "art": "tran-thu-do",
      "text": "Lúc này, họ Trần đã nắm giữ mọi chức vụ trọng yếu trong triều. Đến năm 1224, vua Lý Huệ Tông đi tu, nhường ngôi lại cho người con gái mới bảy tuổi là Lý Phật Kim, tức vua Lý Chiêu Hoàng, vua cuối cùng của nhà Lý. Ngay sau đó, quan Điện tiền Chỉ huy sứ là Trần Thủ Độ đã thu xếp cho Lý Chiêu Hoàng lấy cháu mình là Trần Cảnh – lúc đó cũng mới bảy tuổi. Năm sau (1225), Thủ Độ dàn cảnh để Lý Chiêu Hoàng nhường ngôi lại cho Trần Cảnh. Như vậy, triều Lý chấm dứt sau 9 đời vua, kéo dài 216 năm (1009 – 1225)."
    },
    {
      "title": "Vua Trần Thái Tông",
      "art": "vua-tran",
      "text": "Trần Cảnh lên ngôi, tức Trần Thái Tông. Chiêu Hoàng được phong làm Hoàng hậu, gọi là Chiêu Thánh. Còn Trần Thủ Độ được phong làm Thái sư. Vua Trần Thái Tông (1218 – 1277) rất khôi ngô, tuấn tú, mũi cao, nét uy nghi, dáng đi đường bệ; tư chất thông minh, tính tình gan dạ. Dù là vua đầu tiên của triều đại mới nhưng Trần Cảnh không có miếu hiệu là Thái Tổ mà chỉ là Thái Tông, vì cha của Trần Cảnh là Trần Thừa vẫn còn sống và đang giữ chức Phụ quốc Thái úy trong triều."
    }
  ],
  "source": "Tài liệu “nguồn gốc nhà Trần” do giáo viên cung cấp (bản PDF); đối chiếu Wikipedia tiếng Việt: Nhà Lý, Lý Chiêu Hoàng, Trần Thái Tông, Trần Thừa. Số năm nhà Lý sửa thành 216 năm theo Wikipedia.",
  "fiction": "Sửu Nhi, lời chào và lời dẫn là nhân vật, lời thoại sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website, không phải chân dung thật."
}$hq$::jsonb)
WHERE code = 'binh-le-nguyen' AND NOT (content ? 'story');
