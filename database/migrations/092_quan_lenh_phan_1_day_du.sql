-- 30/11/2026 (người dùng: "làm đầy đủ 3 chặng dựa theo file pdf, không được kể tóm tắt, viết đầy đủ câu chuyện cho từng chặng; không cần liệt kê quá rõ
-- nguồn gốc xuất xứ"): câu chuyện của bước 1 · Quân lệnh cho cả ba chặng Phần 1 (kháng chiến chống Mông Cổ 1258) – Bình Lệ Nguyên (thay bản 3 trang
-- của 091, nay 8 trang: nhà Trần ra đời → Mông Cổ → sứ giả → trận Bình Lệ Nguyên), Vườn không nhà trống (7 trang), Đông Bộ Đầu (6 trang).
-- Lời kể viết lại cho học sinh THCS dựa theo sách tranh lịch sử về nhà Trần người dùng gửi, đối chiếu thẻ Binh thư của chặng và Wikipedia tiếng Việt;
-- ngày tháng thống nhất với thẻ (Bình Lệ Nguyên 17/1/1258, Đông Bộ Đầu đêm 28/1/1258); nhà Lý 216 năm (sách ghi 126 – lỗi in); tên Thái úy theo thẻ là
-- Trần Nhật Hiệu (sách ghi Nhật Hạo). Chỉ đổi khóa `story` trong content, không đổi phần còn lại, không đổi dữ liệu học sinh.

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Xin chào! Tớ là Sửu Nhi, cậu bé theo hầu sử quan triều Trần. Hôm nay tớ kể em nghe nhà Trần ra đời thế nào, vì sao vó ngựa Mông Cổ kéo tới bờ cõi Đại Việt, và trận đánh đầu tiên ở Bình Lệ Nguyên. Nghe xong mình cùng nhận quân lệnh nhé!",
  "pages": [
    {
      "title": "Cuối thời Lý, đất nước rối ren",
      "art": "march",
      "text": "Những năm cuối triều Lý, Đại Việt rơi vào cảnh suy yếu. Vua Lý Huệ Tông ốm đau liên miên, tính tình lại yếu đuối nên việc triều chính bị bỏ bê, trong nước loạn lạc khắp nơi. Ở phía nam, Chiêm Thành và Chân Lạp thường đem quân sang quấy phá vùng biên. Còn ở phương bắc, đế quốc Mông Cổ mỗi năm một lớn mạnh, vó ngựa của họ tràn từ châu Á sang tận châu Âu. Những nước ở phương Nam như nước Tống, nước Đại Lý và cả Đại Việt đều đứng trước mối đe dọa ấy."
    },
    {
      "title": "Nhà Trần thay nhà Lý (1224 – 1225)",
      "art": "tran-thu-do",
      "text": "Lúc bấy giờ, người họ Trần đã nắm giữ hầu hết các chức vụ quan trọng trong triều. Năm 1224, vua Lý Huệ Tông đi tu, nhường ngôi cho con gái mới bảy tuổi là Lý Phật Kim, tức vua Lý Chiêu Hoàng – vị vua cuối cùng của nhà Lý. Quan Điện tiền Chỉ huy sứ Trần Thủ Độ liền sắp đặt để Chiêu Hoàng kết duyên với cháu mình là Trần Cảnh, khi ấy cũng còn nhỏ tuổi. Cuối năm 1225, Chiêu Hoàng nhường ngôi cho chồng. Nhà Lý trải qua 9 đời vua, giữ nước 216 năm (1009 – 1225), đến đây thì kết thúc; triều Trần bắt đầu."
    },
    {
      "title": "Vua Trần Thái Tông và Thái sư Trần Thủ Độ",
      "art": "vua-tran",
      "text": "Trần Cảnh lên ngôi, tức vua Trần Thái Tông (1218 – 1277). Ông không mang miếu hiệu Thái Tổ mà chỉ là Thái Tông, vì cha ông là Trần Thừa vẫn còn sống và được tôn làm Thượng hoàng. Thái sư Trần Thủ Độ giúp vua nhỏ dẹp yên các cuộc nổi loạn và giữ phép nước rất nghiêm: người thân xin chức riêng ông không nể, người lính gác giữ đúng lệnh thì ông khen thưởng. Đất nước dần yên ổn. Nhà Trần cho đắp đê dọc sông Hồng, đào kênh, mở khoa thi chọn người tài, lập Quốc học viện. Quân đội có cả quân thủy, quân bộ, voi chiến và kỵ binh; lúc yên bình lính về làm ruộng, khi có giặc lại cầm vũ khí ra trận."
    },
    {
      "title": "Vó ngựa Mông Cổ",
      "art": "tuong-nguyen-mong",
      "text": "Cùng thời gian ấy, trên thảo nguyên phương bắc, Thiết Mộc Chân thống nhất các bộ lạc Mông Cổ và lên ngôi Đại Hãn – tức Thành Cát Tư Hãn. Người Mông Cổ sống du mục, ai cũng giỏi cưỡi ngựa bắn cung. Khi giao chiến, từng toán kỵ binh thay nhau ào lên đánh không ngớt cho tới khi đối phương kiệt sức; đánh không được thì vây chặt cho tới khi bên kia hết lương. Đội quân ấy chiếm nhiều nước ở châu Á rồi tràn vào châu Âu. Năm 1251, Mông Kha lên làm Đại Hãn; đế quốc Mông Cổ khi đó trải dài từ bờ Thái Bình Dương tới tận Hắc Hải."
    },
    {
      "title": "Sứ giả đòi “mượn đường”",
      "art": "tran-hung-dao",
      "text": "Mông Kha quyết đánh nước Tống. Sau khi chiếm nước Đại Lý (vùng Vân Nam ngày nay), tướng Ngột Lương Hợp Thai được giao đánh Đại Việt để lấy đường vòng lên sau lưng nước Tống. Hắn sai sứ tới Thăng Long dụ hàng, nói ngọt rằng quân Mông Cổ chỉ xin “mượn đường”. Vua Trần Thái Tông hiểu rõ mưu giặc, ra lệnh bắt giam sứ giả. Tháng 9 năm 1257, nhà vua sai tướng trẻ Trần Quốc Tuấn đem quân thủy bộ lên giữ biên giới. Khắp nơi trong nước, người người rèn dao, mài kiếm, vót tên; các tướng học thêm binh pháp, sẵn sàng đón giặc."
    },
    {
      "title": "Giặc vượt biên giới",
      "art": "map-1",
      "text": "Chờ mãi không thấy sứ giả trở về, Ngột Lương Hợp Thai nổi giận, xua quân theo dọc sông Thao tràn vào Đại Việt; con trai hắn là A Truật dẫn một cánh quân đi sau tiếp ứng. Nhận tin cấp báo, vua Trần Thái Tông chọn Bình Lệ Nguyên – một cánh đồng rộng có nhiều lạch ngòi chằng chịt như hào thiên nhiên – để dàn trận. Nhà vua thân chinh cầm quân, bên cạnh có tướng Lê Tần gan dạ, điềm tĩnh, nhiều mưu kế. Lúc vội vã lên đường, chiếc ấn nhà vua dùng hằng ngày rơi mất dọc đường, vua đành sai khắc tạm một chiếc ấn bằng gỗ để ra lệnh. Thuyền chiến được giấu sẵn ở bến sông phía dưới, phòng khi phải lui quân."
    },
    {
      "title": "Trận Bình Lệ Nguyên (17/1/1258)",
      "art": "river",
      "text": "Ngày 17 tháng 1 năm 1258, đại quân Mông Cổ kéo tới. Ngột Lương Hợp Thai đánh thẳng vào mặt trận, còn tướng tiên phong Triệt Triệt Đô dẫn một nghìn quân vượt sông mai phục, chờ thời cơ cướp thuyền, chặn đường lui và bắt sống vua Trần. Vua Trần Thái Tông không ngại hiểm nguy, tự mình dẫn quân đánh trả. Nhờ địa hình nhiều lạch ngòi, quân ta lúc đầu chiếm thế thượng phong. Nhưng giặc toàn là tay thiện xạ: chúng bắn tên như mưa vào voi, ngựa của quân ta khiến chúng hoảng sợ, lồng lên. Thế trận vỡ, quân Đại Việt phải lui ra bến sông theo đúng kế đã định, trong khi đội quân giữ thuyền tuy ít người vẫn liều chết chặn đánh toán giặc định cướp thuyền."
    },
    {
      "title": "Tấm ván che tên và quyết định lui quân",
      "art": "fleet",
      "text": "Thuyền vua xuôi dòng, kỵ binh giặc phi ngựa dọc bờ bắn theo hòng giết vua. Lê Tần nhanh trí giương tấm ván thuyền che cho nhà vua; khi thuyền ra khỏi tầm tên, tấm ván cắm đầy tên như lông nhím. Không bắt được vua Trần, Triệt Triệt Đô sợ tội phải uống thuốc độc tự tử. Về tới nơi an toàn, có tướng muốn dốc hết quân ra đánh một trận sống mái. Lê Tần can rằng làm thế chẳng khác gì con bạc dốc túi ném hết đồng tiền cuối cùng vào một ván, thua là mất sạch. Vua Trần Thái Tông nghe theo, quyết định lui quân để giữ gìn lực lượng, tính kế lâu dài. Rút lui lúc này không phải thua, mà là để chuẩn bị phản công."
    }
  ],
  "source": "Kể theo sử sách về nhà Trần và cuộc kháng chiến chống quân Mông Cổ năm 1258.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'binh-le-nguyen';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, lại là Sửu Nhi đây! Thua trận đầu nhưng quân ta chưa hề nao núng. Lần này tớ kể em nghe kế “vườn không nhà trống” đã làm đội quân Mông Cổ khốn đốn ra sao giữa kinh thành Thăng Long.",
  "pages": [
    {
      "title": "Phá cầu Phù Lỗ",
      "art": "river",
      "text": "Rời Bình Lệ Nguyên, quân Trần lui về tới cầu Phù Lỗ trên sông Cà Lồ. Vua Trần Thái Tông cho phá cầu và lập phòng tuyến ở bờ nam để chặn giặc, giúp đại quân rút đi an toàn. Vừa xong thì kỵ binh Mông Cổ ập tới. Không có cầu, không có thuyền, giặc cho người đi dọc bờ bắn tên xuống nước để dò chỗ nông: chỗ nào nước cạn, mũi tên cắm xuống đất mà không nổi lên. Cứ thế, chúng thúc ngựa lội qua sông đuổi theo. Phú Lương hầu, một tướng trong hoàng tộc, dẫn quân ở lại chặn giặc và hy sinh, nhờ vậy đại quân lui về bến Đông Bộ Đầu rồi xuôi về đóng ở sông Thiên Mạc, cách kinh thành chừng hai mươi dặm về phía nam."
    },
    {
      "title": "Rời khỏi kinh thành",
      "art": "march",
      "text": "Theo lệnh triều đình, dân chúng Thăng Long lần lượt rời kinh thành về các làng quê, mang theo hoặc cất giấu hết lương thực, không để lại gì cho giặc. Giữa lúc khẩn cấp ấy, bà Linh Từ – phu nhân của Thái sư Trần Thủ Độ – đứng ra lo cho gia đình nhà vua và vợ con các tướng rút đi an toàn. Bà còn chu đáo lo cả gạo, muối, chăn màn và mang theo cả vũ khí nhẹ. Nhờ hậu phương được sắp xếp gọn gàng, nhà vua và các tướng yên tâm lo việc đánh giặc."
    },
    {
      "title": "Thăng Long vắng lặng",
      "art": "tuong-nguyen-mong",
      "text": "Quân Mông Cổ kéo vào Thăng Long nhưng chỉ thấy một tòa thành vắng ngắt: vườn không, nhà trống, kho lẫm chẳng còn hạt thóc nào để cướp. Lục soát mãi, Ngột Lương Hợp Thai mới tìm thấy các đoàn sứ giả của mình bị trói trong ngục, một người đã chết. Hắn giận dữ, cho quân tỏa đi cướp phá khắp nơi để trút giận. Nhưng càng đi xa, giặc càng dễ bị dân binh các làng chặn đánh."
    },
    {
      "title": "Hai chữ “nhập Tống”",
      "art": "vua-tran",
      "text": "Trong khi đó, vua Trần Thái Tông ngày đêm tìm kế đánh đuổi quân giặc. Nhà vua ngồi thuyền nhỏ đến hỏi ý Thái úy Trần Nhật Hiệu, em ruột của vua. Trước thế giặc quá mạnh, Trần Nhật Hiệu sợ đến mức không nói thành lời. Ông run run chấm ngón tay xuống nước rồi viết lên mạn thuyền hai chữ “nhập Tống” – ý khuyên vua bỏ nước chạy sang đất Tống nương nhờ. Nhà vua buồn lòng trước sự nhút nhát ấy, liền chèo thuyền đi tìm Thái sư Trần Thủ Độ."
    },
    {
      "title": "“Đầu thần chưa rơi xuống đất”",
      "art": "tran-thu-do",
      "text": "Nghe vua hỏi kế, Thái sư Trần Thủ Độ khẳng khái tâu: “Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo”. Câu trả lời ấy làm vững lòng nhà vua và cả quân sĩ. Rồi vua tôi cùng nhau bàn kế đánh giặc: việc trước tiên là lo lương thực nuôi quân, việc thứ hai là lo vũ khí. Từ một đội quân vừa thua trận phải rút lui, cả triều đình lại cùng một ý chí: giữ lấy bờ cõi, quyết không đầu hàng."
    },
    {
      "title": "Cả nước góp sức",
      "art": "fleet",
      "text": "Lương thực có nhân dân khắp nơi đồng lòng góp gạo nuôi quân. Vũ khí thì bà Linh Từ kêu gọi dân chúng nhặt lại giáo mác, cung tên bị rơi vãi khi rút lui, gấp rút rèn thêm giáo, vót thêm tên; chính bà còn đi vận động các nhà giàu góp vũ khí. Ở sông Thiên Mạc, thuyền chiến được sửa sang, quân sĩ luyện tập không nghỉ. Chẳng bao lâu, nhờ quân dân chung tay góp sức, quân Đại Việt đã hồi lại sức mạnh, chỉ chờ lệnh phản công."
    },
    {
      "title": "Giặc đói giữa kinh thành",
      "art": "map-1",
      "text": "Trái hẳn với quân ta, quân Mông Cổ mỗi ngày một yếu đi. Để hành quân cho nhanh, chúng chỉ mang theo ít lương, định cướp lương thực ở nơi đánh tới. Nhưng gặp cảnh vườn không nhà trống, chúng chẳng cướp được bao nhiêu nên thường xuyên đói, chỉ lo đi kiếm cái ăn mà quên cả việc đuổi đánh quân ta. Tết Nguyên đán lại sắp tới, lính Mông Cổ nhớ nhà, tinh thần sa sút hơn bao giờ hết. Kế “vườn không nhà trống” đã biến kinh thành vừa chiếm được thành chốn giam chân quân giặc – thời cơ phản công đang tới gần."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Mông Cổ năm 1258.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'vuon-khong-nha-trong';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Quân giặc đói rét, nhớ nhà; còn quân ta đã hồi sức. Đêm nay đoàn lâu thuyền sẽ ngược sông về Thăng Long – nghe tớ kể trận phản công Đông Bộ Đầu và ngày vui chiến thắng nhé!",
  "pages": [
    {
      "title": "Thời cơ đã đến",
      "art": "map-1",
      "text": "Giữa kinh thành trống vắng, quân Mông Cổ thiếu lương, mỏi mệt và chủ quan: thấy quân Trần thua trận đầu, chúng tưởng lực lượng ta đã kiệt quệ. Trong khi đó ở sông Thiên Mạc, quân Đại Việt đã đủ lương, đủ vũ khí và đang nóng lòng đánh giặc. Thấy thời cơ đã chín, vua Trần Thái Tông quyết định tổng phản công. Đánh vào lúc giặc yếu nhất, chủ quan nhất – đó chính là cách lấy ít địch nhiều."
    },
    {
      "title": "Lâu thuyền ngược sông",
      "art": "fleet",
      "text": "Đêm 28 tháng 1 năm 1258, vua Trần Thái Tông cùng Thái tử Trần Hoảng (sau này là vua Trần Thánh Tông) ngự trên lâu thuyền, chỉ huy đoàn thủy quân từ Thiên Mạc ngược dòng sông Hồng tiến về Thăng Long. Đoàn thuyền lặng lẽ lướt trong đêm tối, mái chèo khua đều, cờ hiệu phấp phới. Đích đến là bến Đông Bộ Đầu ở phía đông kinh thành – nơi quân Mông Cổ đóng giữ."
    },
    {
      "title": "Trận Đông Bộ Đầu",
      "art": "river",
      "text": "Thủy quân Đại Việt bất ngờ đánh thẳng vào quân Mông Cổ ở Đông Bộ Đầu (khu vực dốc Hàng Than, gần cầu Long Biên ngày nay). Trận quyết chiến diễn ra rất nhanh. Quân ta khí thế đang lên, càng đánh càng hăng; quân giặc vừa đói vừa bị đánh úp lúc nửa đêm nên rối loạn, không chống đỡ nổi. Chẳng mấy chốc, chúng bỏ cả Thăng Long mà tháo chạy về phía bắc."
    },
    {
      "title": "Phục binh ở Quy Hóa",
      "art": "march",
      "text": "Quân Mông Cổ theo dọc sông Thao rút chạy về Vân Nam. Tới vùng Quy Hóa (miền Yên Bái – Lào Cai ngày nay), chủ trại Hà Bổng cùng dân binh mai phục sẵn, xông ra đánh vào sườn giặc, giành lại nhiều của cải chúng cướp được. Quân giặc đói khát, mất hết ý chí, đến nỗi dọc đường không còn sức cướp phá. Dân ta chế giễu gọi chúng là “giặc Phật”. Cuộc kháng chiến chống quân Mông Cổ lần thứ nhất toàn thắng."
    },
    {
      "title": "Ngày vui trở về Thăng Long",
      "art": "vua-tran",
      "text": "Quân Đại Việt trở về kinh thành trong niềm vui chiến thắng. Chiếc ấn nhà vua làm rơi dọc đường hôm xuất quân được một người dân nhặt được, giấu thật kỹ để giặc không cướp mất, nay đem dâng lại. Ấn báu giấu trên xà nóc điện Đại Minh cũng được tìm thấy nguyên vẹn. Ngày mồng một Tết năm Mậu Ngọ, vua cho tập hợp trăm quan định công ban thưởng: chủ trại Hà Bổng được phong tước hầu; tướng Lê Tần được vua đặt tên mới là Lê Phụ Trần – người họ Lê phò tá nhà Trần; ai có công đều được thưởng xứng đáng."
    },
    {
      "title": "Vì sao ta thắng?",
      "art": "tran-hung-dao",
      "text": "Ba việc nối tiếp nhau đã làm nên chiến thắng năm 1258: lui quân đúng lúc ở Bình Lệ Nguyên để giữ lực lượng; thực hiện “vườn không nhà trống” khiến giặc đói, mệt; rồi phản công bất ngờ ở Đông Bộ Đầu khi giặc chủ quan nhất. Sau chiến thắng, nhà Trần khéo léo giữ hòa hiếu: Lê Phụ Trần dẫn sứ đoàn sang Mông Cổ, hai bên định lệ ba năm Đại Việt sang cống một lần. Năm ấy, vua Thái Tông nhường ngôi cho Thái tử Hoảng, tức vua Trần Thánh Tông, rồi lên làm Thái thượng hoàng. Nhưng giặc phương bắc chưa từ bỏ ý đồ – những thử thách lớn hơn còn ở phía trước."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Mông Cổ năm 1258.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'dong-bo-dau';
