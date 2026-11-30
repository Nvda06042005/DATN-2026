-- 30/11/2026 (người dùng: "làm tiếp phần 2 và phần 3 theo sách pdf luôn mà theo đầy đủ không phải tóm tắt"): câu chuyện của bước 1 · Quân lệnh
-- cho mười chặng còn lại – Phần 2 (kháng chiến chống quân Nguyên 1285): Bình Than (8 trang), Diên Hồng (7), Rút lui chiến lược (8), Hàm Tử (7),
-- Chương Dương (7), Tây Kết (7); Phần 3 (1287 – 1288): Thế giặc năm nay dễ phá (7), Vân Đồn (7), Giặc cạn lương ở Vạn Kiếp (8), Bạch Đằng (8).
-- Lời kể viết lại cho học sinh THCS dựa theo sách tranh lịch sử về nhà Trần người dùng gửi, đối chiếu thẻ Binh thư của chặng và Wikipedia tiếng Việt.
-- Chỗ sách khác sử liệu thì theo thẻ / Wikipedia: Trần Bình Trọng ở bãi Đà Mạc (sách: Mạn Trò, ghi chú "có sách chép"), câu "thà làm ma nước Nam";
-- công chúa An Tư là em út của Thượng hoàng Thánh Tông, đưa sang trại giặc khi vua ở Thiên Trường (sách: Thượng hoàng Thái Tông, trước khi bỏ Thăng Long);
-- Hội nghị Bình Than tháng 10/1282, Quốc Toản khoảng 15 – 16 tuổi, cái chết của Quốc Toản chỉ kể "nhiều sách kể"; Toa Đô tử trận ở Tây Kết 24/6/1285
-- (sách có chỗ ghi Hàm Tử); số quân Nguyên lần 2 không ghi "50 vạn" mà ghi "hàng chục vạn, các sách chép khác nhau"; chuyện ống đồng, bến đò Rừng,
-- voi sa lầy ở sông Hóa giữ chữ "tương truyền"; Vân Đồn không ghi "thu được lương" (Trương Văn Hổ đổ thóc xuống biển); Bạch Đằng 9/4/1288 (8/3 âm lịch).
-- Chỉ đổi khóa `story` trong content, không đổi phần còn lại, không đổi dữ liệu học sinh.

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Hơn hai mươi năm sau trận Đông Bộ Đầu, giặc phương Bắc đã lập nên nhà Nguyên và lại nhòm ngó bờ cõi ta. Nghe tớ kể vua tôi nhà Trần đối đáp với sứ giặc ra sao và bàn kế giữ nước ở bến Bình Than thế nào nhé!",
  "pages": [
    {
      "title": "Giặc phương Bắc đổi tên",
      "art": "tuong-nguyen-mong",
      "text": "Sau thất bại năm 1258, quân Mông Cổ rút về nhưng chưa từ bỏ ý đồ. Hốt Tất Liệt lên làm hoàng đế Mông Cổ, năm 1267 đòi vua Trần Thánh Tông phải làm sáu việc: vua phải sang chầu, gửi con em sang làm con tin, nộp sổ dân, chịu quân dịch, nộp thuế và để viên quan cai trị của Mông Cổ (gọi là Đạt Lỗ Hoa Xích) ở lại Đại Việt. Đó là những đòi hỏi biến nước ta thành đất lệ thuộc. Vua Thánh Tông lần lữa suốt nhiều năm, không làm theo. Năm 1271, Hốt Tất Liệt đặt quốc hiệu là Đại Nguyên; từ đây sử sách gọi đội quân phương Bắc là quân Nguyên."
    },
    {
      "title": "Mềm mỏng mà không khuất phục",
      "art": "vua-tran",
      "text": "Bề ngoài, vua Trần vẫn giữ lễ với nhà Nguyên, nhưng gặp đòi hỏi quá đáng thì khéo léo từ chối. Nhà Nguyên đòi cống voi, vua lấy cớ voi to xác, đi chậm, xin hẹn năm sau. Sứ Nguyên đòi tìm cột đồng Mã Viện – thứ chúng muốn dùng để làm nhục nước ta – triều đình trả lời rằng cột ấy lâu ngày đã mất, tìm không thấy. Trong khi đó, nhà Trần lặng lẽ tuyển thêm quân, tổ chức quân đội thành từng quân, mỗi quân 30 đô, mỗi đô 80 người, cho tập trận thường xuyên và sai các tướng giỏi đi tuần phòng biên giới. Giữ hòa hiếu mà không lơi việc phòng bị – đó là cách nhà Trần đối phó với kẻ mạnh."
    },
    {
      "title": "Vua mới và sứ giả hống hách",
      "art": "tran-nhan-tong",
      "text": "Năm 1278, vua Thánh Tông nhường ngôi cho Thái tử Trần Khâm, tức vua Trần Nhân Tông, rồi lên làm Thượng hoàng. Đến năm 1279, nhà Nguyên diệt xong nhà Tống, rảnh tay nhìn xuống phương nam. Sứ Nguyên là Sài Thung kéo đến Thăng Long, nghênh ngang trách vua mới dám lên ngôi mà không xin phép, ép vua phải sang chầu. Vua Nhân Tông ôn tồn đáp rằng mình sinh trưởng trong cung, không quen phong thổ, không thể đi xa. Sài Thung bắt bẻ, đòi phải có người thân của vua sang làm con tin; vua vẫn một mực từ chối. Biết không ép được, Sài Thung bỏ về. Vua sai sứ theo dâng lễ vật để giữ hòa khí, nhưng việc phòng bị vẫn không hề lơi."
    },
    {
      "title": "Ông vua bù nhìn Trần Di Ái",
      "art": "march",
      "text": "Không ép được vua Trần sang chầu, nhà Nguyên tính kế khác. Năm 1281, vua Nhân Tông cử chú họ là Trần Di Ái đi sứ thay mình. Hốt Tất Liệt liền phong Di Ái làm “An Nam quốc vương”, ban quan tước cho cả đoàn tùy tùng, rồi sai Sài Thung đem một nghìn quân hộ tống về nước để “lên ngôi” – tức là dựng lên một triều đình tay sai. Nhưng triều Trần đã biết trước. Đoàn người vừa tới biên giới thì bị quân Trần đón đánh: Di Ái bị bắt, bị tước hết chức tước và phạt làm lính; Sài Thung trúng tên mù một mắt, phải tháo chạy về. Mưu kế dựng vua bù nhìn của nhà Nguyên tan thành mây khói."
    },
    {
      "title": "Giặc đòi mượn đường",
      "art": "map-2",
      "text": "Cuối năm 1282, nhà Nguyên chuẩn bị cho Toa Đô đem thủy quân vượt biển đánh Chiêm Thành, láng giềng phía nam của Đại Việt, đồng thời sai người sang đòi nước ta cho mượn đường và giúp lương. Vua tôi nhà Trần hiểu rõ: mượn đường đánh Chiêm Thành chỉ là cái cớ. Giặc muốn tạo hai gọng kìm – một từ phương bắc tràn xuống, một từ phía nam đánh lên – để kẹp Đại Việt vào giữa. Về sau, Chiêm Thành chống cự kiên cường nên Toa Đô sa lầy ở đó, nhưng đạo quân này vẫn được lệnh đóng lại chờ thời. Một cuộc chiến lớn đang đến gần."
    },
    {
      "title": "Hội nghị bên bến Bình Than",
      "art": "fleet",
      "text": "Tháng 10 năm 1282, vua Trần Nhân Tông ngự thuyền ra bến Bình Than – đoạn sông Lục Đầu thuộc vùng Chí Linh (Hải Dương), gần thái ấp Vạn Kiếp của Hưng Đạo vương – họp các vương hầu và trăm quan. Thuyền chiến đậu san sát, cờ xí rợp bến. Có người bàn nên cho giặc mượn đường, có người bàn nên cống nạp thật hậu để xin hoãn binh. Nhưng Hưng Đạo vương Trần Quốc Tuấn cùng nhiều tướng lĩnh kiên quyết xin chia quân giữ những nơi hiểm yếu, sẵn sàng đánh giặc. Hội nghị thống nhất bàn kế đánh, kế phòng và chia quân giữ nơi hiểm yếu; các vương hầu ra về tuyển quân, đóng thuyền, sắm vũ khí. Khi ấy còn hơn hai năm nữa giặc mới tràn sang."
    },
    {
      "title": "Người lái thuyền than",
      "art": "tran-khanh-du",
      "text": "Đang lúc thuyền vua đỗ ở bến, có một chiếc thuyền lớn chở than củi đi qua; người lái thuyền đội nón lá, mặc áo ngắn. Nhìn kỹ, vua nhận ra đó là Nhân Huệ vương Trần Khánh Dư – một tướng giỏi từng lập công, nhưng vì phạm lỗi nên bị cách hết chức tước, về Chí Linh sống bằng nghề bán than. Vua cho gọi lên thuyền, cảm khái nói rằng bậc nam nhi mà đến nỗi này thật là cùng cực, rồi xuống chiếu tha tội, ban áo ngự, cho cùng bàn việc nước. Trần Khánh Dư tán thành kế đánh giặc và được phục chức. Về sau, chính ông được giao giữ vùng biển Vân Đồn và lập công lớn trong cuộc kháng chiến lần thứ ba. Lúc nước nhà nguy nan, nhà Trần biết dùng người tài, kể cả người từng có lỗi."
    },
    {
      "title": "Quả cam và lá cờ sáu chữ",
      "art": "march",
      "text": "Ở bến Bình Than còn có Hoài Văn hầu Trần Quốc Toản, khi ấy mới khoảng mười lăm, mười sáu tuổi. Vì còn nhỏ, chàng không được dự bàn, phải đứng ngoài. Nghe các vương hầu bàn chuyện đánh giặc mà mình chẳng được góp lời, Quốc Toản vừa thẹn vừa giận, tay bóp nát quả cam đang cầm lúc nào không hay. Tan hội, chàng về quê tập hợp hơn nghìn gia nô và người thân, sắm vũ khí, đóng chiến thuyền, dựng lá cờ thêu sáu chữ “Phá cường địch, báo hoàng ân” – nghĩa là phá giặc mạnh, báo ơn vua. Từ bến Bình Than, cả nước bước vào những ngày chuẩn bị kháng chiến."
    }
  ],
  "source": "Kể theo sử sách về những năm chuẩn bị trước cuộc kháng chiến chống quân Nguyên lần thứ hai.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'binh-than';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Giặc Nguyên đã kéo quân áp sát biên giới. Hôm nay tớ kể em nghe chuyện hai vị tướng gác bỏ hiềm khích riêng, bài Hịch tướng sĩ, và tiếng hô “Đánh!” vang lên ở điện Diên Hồng nhé!",
  "pages": [
    {
      "title": "Người cầm quân",
      "art": "tran-hung-dao",
      "text": "Sau hội nghị Bình Than, vua Trần Nhân Tông trao cho Hưng Đạo vương Trần Quốc Tuấn chức Quốc công Tiết chế, thống lĩnh mọi lực lượng của Đại Việt. Chiêu Minh vương Trần Quang Khải được phong Thượng tướng Thái sư, cùng gánh vác việc chỉ huy ba quân. Trần Quang Khải là con thứ ba của vua Trần Thái Tông, em cùng mẹ với Thượng hoàng Thánh Tông, chú ruột của vua Nhân Tông. Ông thông minh, học rộng, giỏi cả văn lẫn võ, lại nổi tiếng thanh liêm nên được triều đình kính trọng. Một vị thống lĩnh toàn quân, một vị đứng đầu triều chính – hai ông trở thành chỗ dựa vững chắc của cả nước."
    },
    {
      "title": "Nồi nước thơm trên thuyền",
      "art": "tran-quang-khai",
      "text": "Trước kia, giữa hai chi họ của Trần Quốc Tuấn và Trần Quang Khải từng có hiềm khích, nên hai ông vốn không thân nhau. Nhưng khi giặc sắp kéo đến, cả hai đều đặt việc nước lên trên. Một lần Quốc Tuấn về kinh, Quang Khải xuống thuyền thăm, hai người đánh cờ, trò chuyện suốt cả ngày. Biết Quang Khải ngại tắm lúc trời lạnh, Quốc Tuấn sai nấu nước thơm rồi tự tay dội cho, đùa rằng: “Hôm nay được tắm cho Thượng tướng.” Quang Khải cười đáp: “Hôm nay được Quốc công tắm cho.” Chuyện nhỏ ấy lan khắp quân doanh: khi những người đứng đầu đã đồng lòng, tướng sĩ bên dưới càng thêm đoàn kết."
    },
    {
      "title": "Hịch tướng sĩ",
      "art": "tran-hung-dao",
      "text": "Để khích lệ ba quân, Hưng Đạo vương viết bài Hịch tướng sĩ. Lời hịch kể lại những tấm gương trung nghĩa xưa, chỉ ra cảnh sứ giặc nghênh ngang ngoài đường, đòi ngọc lụa, vét vàng bạc, và trách những ai chỉ lo chọi gà, đánh bạc mà quên nỗi nhục nước. Có đoạn ông viết: “Ta thường tới bữa quên ăn, nửa đêm vỗ gối, ruột đau như cắt, nước mắt đầm đìa…”, rồi nguyện dẫu trăm thân phơi ngoài nội cỏ, nghìn xác gói trong da ngựa cũng cam lòng. Lời hịch truyền đi, tướng sĩ ai nấy sục sôi. Nhiều người thích lên cánh tay hai chữ “Sát Thát” – giết giặc Thát, tức quân Mông – Nguyên – để tỏ quyết tâm."
    },
    {
      "title": "Giặc kéo tới biên giới",
      "art": "tuong-nguyen-mong",
      "text": "Năm 1284, Hốt Tất Liệt phong con trai là Thoát Hoan làm Trấn Nam vương, cho các tướng dày dạn trận mạc như A Lý Hải Nha, Lý Hằng đi theo, gom lương thảo rất lớn và bắt dân phu chuyên chở. Đạo quân ấy đông tới hàng chục vạn người (các sách chép số quân khác nhau), chia làm nhiều cánh áp sát biên giới. Ở phía nam, Toa Đô từ Chiêm Thành chờ dịp đánh lên. Thoát Hoan lại giở trò cũ, đưa thư nói chỉ mượn đường đánh Chiêm Thành; vua Nhân Tông khước từ. Thám mã ngày đêm báo tin về triều. Hưng Đạo vương đem đại quân lên giữ ải Nội Bàng, chủ động chờ giặc."
    },
    {
      "title": "Bô lão về điện Diên Hồng",
      "art": "vua-tran",
      "text": "Giặc sắp tràn sang, triều đình muốn biết lòng dân cả nước. Tháng Chạp năm Giáp Thân (khoảng tháng 1 – đầu tháng 2 năm 1285), Thái thượng hoàng Trần Thánh Tông mời các bậc phụ lão có uy tín khắp nơi về điện Diên Hồng ở kinh thành Thăng Long. Những cụ già quanh năm tay bùn chân lấm, nay được mời vào tận cung điện, được Thượng hoàng ban yến và hỏi ý về việc lớn của quốc gia. Thượng hoàng kể rõ thế giặc mạnh, rồi hỏi các cụ: nên hòa hay nên đánh?"
    },
    {
      "title": "Muôn người một tiếng: Đánh!",
      "art": "march",
      "text": "Các bô lão đồng thanh hô: “Đánh!” Tiếng hô vang khắp thềm điện. Đại Việt sử ký toàn thư chép rằng muôn người cùng nói như bật ra từ một miệng. Không ai bảo ai, những người đại diện cho làng xóm khắp nước đều chọn đứng lên giữ nước chứ không chịu cúi đầu. Khí thế ấy làm nức lòng triều đình và tướng sĩ. Trở về quê, chính các bô lão lại truyền ý chí của triều đình tới con cháu, xóm làng. Hội nghị Diên Hồng được người đời sau nhắc mãi như tấm gương sáng về tinh thần đoàn kết của cả dân tộc."
    },
    {
      "title": "Lệnh truyền khắp nước",
      "art": "map-2",
      "text": "Sau đó, triều đình ra lệnh cho các quận huyện trong cả nước: hễ giặc đến thì phải liều chết mà đánh; nếu sức không địch nổi thì cho lánh vào rừng núi, tuyệt đối không được đầu hàng. Cả nước bừng bừng chuẩn bị. Nhà giàu góp tiền bạc, thóc gạo nuôi quân; người nghèo góp công xay lúa, giã gạo, rèn giáo mác. Trên cánh tay nhiều người lính đã có hai chữ “Sát Thát”. Mỗi làng xóm trở thành một hậu phương của cuộc kháng chiến. Cuối tháng 1 năm 1285, đại quân Thoát Hoan bắt đầu tràn qua biên giới."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1285.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'dien-hong';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, lại là Sửu Nhi đây! Giặc tràn qua biên giới đông như kiến. Vì sao quân ta lại rời bỏ kinh thành? Nghe tớ kể chuyện “vườn không nhà trống”, sứ giả Đỗ Khắc Chung và người anh hùng Trần Bình Trọng nhé!",
  "pages": [
    {
      "title": "Giặc tràn qua biên giới",
      "art": "march",
      "text": "Cuối tháng 1 năm 1285 (tháng Chạp năm Giáp Thân), đại quân Thoát Hoan chia nhiều mũi đánh vào các ải biên giới Lạng Sơn. Ngày 2 tháng 2, giặc chia sáu mũi tấn công ải Nội Bàng, nơi đặt đại bản doanh của Hưng Đạo vương; một cánh khác vượt qua ải Chi Lăng. Quân Trần chiến đấu quyết liệt, nhưng giặc mới sang đang hăng, quân đông thế mạnh. Hưng Đạo vương cho lui quân về Vạn Kiếp. Trong lúc quân ta rút, người gia nô Yết Kiêu vẫn kiên nhẫn giữ thuyền chờ chủ tướng – không thấy Hưng Đạo vương thì nhất định không rời bến – nhờ vậy kịp đưa ông đi trước khi giặc ập tới."
    },
    {
      "title": "Xin chém đầu thần trước",
      "art": "tran-hung-dao",
      "text": "Nghe tin quân ta lui, vua Nhân Tông ngồi thuyền nhẹ ra vùng Hải Đông, cho mời Hưng Đạo vương đến. Thấy thế giặc quá lớn, thương dân phải chịu cảnh binh đao, vua hỏi: hay là trẫm chịu hàng để cứu muôn dân? Hưng Đạo vương khẳng khái tâu: bệ hạ nói vậy thật là lời nhân đức, nhưng còn tông miếu, xã tắc thì sao? Nếu bệ hạ muốn hàng, xin hãy chém đầu thần trước rồi hãy hàng. Nghe lời ấy, vua yên lòng, vua tôi cùng bàn thế trận. Thấy bề tôi lo lắng, vua cho khắc lên thuyền ngự hai câu thơ: “Cối Kê việc cũ khanh nên nhớ, Hoan Diễn vẫn còn mười vạn quân” – nhắc tích Câu Tiễn xưa từ thế yếu mà thắng, và vùng Hoan Diễn (Nghệ An, Hà Tĩnh) vẫn còn đông quân."
    },
    {
      "title": "Vì sao phải lui binh?",
      "art": "map-2",
      "text": "Ngày 11 và 14 tháng 2, thủy quân Ô Mã Nhi đánh vào Vạn Kiếp. Quân Trần chặn đánh quyết liệt, diệt một tướng vạn hộ của giặc, rồi lui về giữ bờ sông Hồng gần Thăng Long. Hưng Đạo vương hiểu rằng giặc muốn đánh nhanh thắng nhanh; liều đối đầu trực diện lúc này là trúng ý giặc. Nhưng đội quân đông như thế có một điểm yếu chí tử: lương thảo không thể chở mãi từ xa. Vì vậy ông chọn lui binh để giữ gìn lực lượng, đồng thời làm “vườn không nhà trống” – dời dân, cất giấu lương thực – để giặc vào đến đâu cũng không có gì mà ăn. Trên đường tiến, quân Nguyên đốt phá làng mạc, gặp ai có chữ “Sát Thát” trên tay đều giết, nhưng không lay được ý chí của người Đại Việt."
    },
    {
      "title": "Sứ giả không cúi đầu",
      "art": "tuong-nguyen-mong",
      "text": "Chiều ngày 17 tháng 2, khi hai bên dàn quân bên sông Hồng, vua Trần sai Đỗ Khắc Chung mang thư giả cầu hòa sang doanh trại giặc, cũng là để dò xét quân tình. Tướng giặc Ô Mã Nhi gằn giọng: vua nước ngươi vô lễ, để quân lính thích chữ “Sát Thát”, coi khinh quân thiên triều, thì còn hòa cái gì? Khắc Chung bình thản đáp: đó là lòng căm giận của quân lính tự thích lên tay, nhà vua không hề biết; nếu là lệnh trên, kẻ hầu cận như tôi sao lại không có? Câu nào ông cũng đối đáp đâu ra đấy. Khi ông về rồi, Ô Mã Nhi phải nói với thuộc hạ: người ấy bị uy hiếp mà lời lẽ vẫn tự nhiên, không hạ thấp chủ mình, cũng không nịnh ta; nước có người như thế, chưa dễ đã chiếm được."
    },
    {
      "title": "Rời bỏ kinh thành",
      "art": "river",
      "text": "Ngày 17 – 18 tháng 2 năm 1285, quân Trần dàn trận bên sông Hồng cản bước giặc, để kịp đưa hoàng gia và dân chúng ra khỏi kinh thành. Phu nhân của Hưng Đạo vương là công chúa Thiên Thành cũng góp nhiều công sức trong việc di tản. Rồi đoàn thuyền của vua quan nhà Trần xuôi sông Hồng về phía phủ Thiên Trường (Nam Định); khi rút đi, quân ta hãy còn rất đông. Quân Nguyên vào Thăng Long chỉ thấy “cung thất nhẵn không”: không lương thực, không của cải, không một bóng người để sai khiến. Thoát Hoan tức giận, sai cả quân thủy lẫn quân bộ gấp rút đuổi theo vua Trần."
    },
    {
      "title": "Trần Bình Trọng ở bãi Đà Mạc",
      "art": "march",
      "text": "Để cản giặc đuổi theo trên sông, Bảo Nghĩa vương Trần Bình Trọng được giao chặn đánh ở bãi Đà Mạc – một bãi bồi trên sông Hồng (có sách chép là bãi Mạn Trò). Chỉ với khoảng 600 quân Thánh Dực, ông cầm chân mấy nghìn quân giặc đang hăng máu. Giặc xông lên sáu đợt, lớp này ngã xuống lớp khác lại tràn lên, nhưng quân ta vẫn không lùi bước. Mãi đến khi lực lượng chênh lệch quá lớn, đội hình của quân Trần mới bị phá vỡ, Trần Bình Trọng sa vào tay giặc. Những ngày cầm chân ấy đã giúp vua quan và đại quân rút về Thiên Trường an toàn."
    },
    {
      "title": "Thà làm ma nước Nam",
      "art": "river",
      "text": "Biết Trần Bình Trọng là tướng giỏi, quân Nguyên tìm mọi cách dụ dỗ. Chúng bày tiệc thết đãi, ông không ăn. Chúng hỏi việc quân, việc nước, ông không đáp. Chúng hứa sẽ phong ông làm vương ở đất Bắc nếu chịu đầu hàng. Trần Bình Trọng hiên ngang trả lời: “Ta thà làm ma nước Nam, chứ không thèm làm vương đất Bắc. Ta đã bị bắt thì chỉ có chết mà thôi, can gì phải hỏi lôi thôi!” Ngày 26 tháng 2 năm 1285, ông bị giặc giết hại. Nghe tin, vua Trần Nhân Tông và triều đình vô cùng thương tiếc. Câu nói của ông còn vang mãi đến hôm nay như lời thề của người Đại Việt trước kẻ thù."
    },
    {
      "title": "Gọng kìm và đường biển",
      "art": "fleet",
      "text": "Lúc này, đạo quân Toa Đô từ Chiêm Thành đánh ra Nghệ An, Thanh Hóa; tướng giữ Thanh Hóa là Trần Kiện lại đem quân ra hàng giặc, khiến Trần Quang Khải không giữ nổi phòng tuyến phía nam. Phía bắc Thoát Hoan đuổi xuống, phía nam Toa Đô đánh lên – hai gọng kìm định kẹp chặt vua quan nhà Trần ở Thiên Trường. Để hoãn binh, triều đình phải đưa cả công chúa An Tư, em gái út của Thượng hoàng, sang trại giặc. Theo kế của Hưng Đạo vương, một cánh nghi binh đưa thuyền ngự cắm đủ cờ xí đi về phía bắc để đánh lạc hướng, còn hai vua đổi thuyền nhỏ, có lúc lên bộ, vòng vào Thanh Hóa. Giặc lùng sục trên biển mấy ngày đêm mà không tìm thấy."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1285.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'rut-lui-1285';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Giặc chiếm được kinh thành mà vẫn đói, vẫn mệt. Mùa hè năm 1285, quân ta bắt đầu phản công! Nghe tớ kể về Chiêu Văn vương Trần Nhật Duật và lá cờ nhà Tống ở cửa Hàm Tử nhé!",
  "pages": [
    {
      "title": "Kẻ phản bội và người giữ nước",
      "art": "march",
      "text": "Giữa lúc cả nước một lòng đánh giặc, vẫn có kẻ phản bội. Ngày 15 tháng 3 năm 1285, hoàng tử Trần Ích Tắc – em của Thượng hoàng Thánh Tông – đem cả nhà ra hàng giặc, mong được nhà Nguyên dựng làm vua. Trần Kiện cùng thuộc tướng Lê Tắc cũng hàng Toa Đô. Toa Đô sai đưa Trần Kiện về phương Bắc, nhưng tới châu Ma Lục (Lạng Sơn), đoàn người bị thổ hào người Tày Nguyễn Thế Lộc, Nguyễn Lĩnh chặn đánh; gia nô của Hưng Đạo vương là Nguyễn Địa Lô bắn chết Trần Kiện. Khắp nơi, dân chúng tự lập đội dân binh: giặc trên bờ thì bị tên nỏ bắn lén, giặc dưới sông thì bị đục thuyền. Đi đâu quân Nguyên cũng nơm nớp lo sợ."
    },
    {
      "title": "Mùa hè của quân Nguyên",
      "art": "tuong-nguyen-mong",
      "text": "Quân Nguyên chiếm được Thăng Long và nhiều vùng đồng bằng, nhưng chiếm đất mà không thắng. Chúng lập một phòng tuyến dài dọc sông Hồng, cứ một quãng lại đặt trạm quân, trạm ngựa, cố giữ những nơi đã chiếm. Lương thảo chở từ phương Bắc sang đã cạn, đi cướp thì chẳng được bao nhiêu vì dân đã cất giấu. Sang đầu mùa hạ, những người lính quen xứ lạnh gặp nắng nóng oi bức, mưa rào nhiệt đới, bệnh tật lan khắp các doanh trại. Quân Toa Đô truy lùng vua Trần trên biển mãi không thấy, cũng đã rã rời. Giặc vừa đói, vừa mệt, vừa nhớ nhà."
    },
    {
      "title": "Thời cơ phản công",
      "art": "tran-nhan-tong",
      "text": "Ở Thanh Hóa, quân Đại Việt được nghỉ ngơi, được dân tiếp sức nên mỗi ngày một mạnh. Vua Trần Nhân Tông nhận định: giặc đi xa, không hợp thủy thổ, lại thiếu lương nên vừa đói vừa mệt, mất hết nhuệ khí – đây chính là thời cơ phản công. Từ Thanh Hóa, vua đưa quân trở ra bắc, đánh vào các vị trí của giặc dọc sông Hồng. Hưng Đạo vương và Trần Quang Khải dẫn một đoàn chiến thuyền theo đường biển, vòng qua tầm kiểm soát của Toa Đô, tiến vào sông Hồng, đánh đồn A Lỗ, chặt đứt phòng tuyến của giặc. Nhiều đồn trại quân Nguyên lần lượt bị hạ."
    },
    {
      "title": "Chiêu Văn vương Trần Nhật Duật",
      "art": "tran-nhat-duat",
      "text": "Chiêu Văn vương Trần Nhật Duật là con trai thứ sáu của vua Trần Thái Tông, em của Thượng hoàng Thánh Tông. Từ nhỏ ông ham hiểu biết về tiếng nói và phong tục các nước, thông thạo tiếng Tống, tiếng Chiêm Thành, lại giỏi âm nhạc. Đầu cuộc kháng chiến, ông giữ hướng tây bắc, chặn cánh quân Nguyên từ Vân Nam xuống ở Thu Vật (Yên Bái). Khi rút quân theo dòng sông, thấy giặc đuổi theo một cách cầm chừng, ông đoán: đuổi thật thì phải đuổi gấp, đuổi chậm ắt có quân chặn phía trước. Cho người dò xét, quả có phục binh, ông liền bỏ thuyền lên bộ, đưa quân về an toàn. Nay ông được cử làm chánh tướng, đánh vào cửa Hàm Tử."
    },
    {
      "title": "Những người Tống trong quân ta",
      "art": "march",
      "text": "Sau khi nhà Tống bị nhà Nguyên tiêu diệt, nhiều người Tống không chịu khuất phục đã chạy sang Đại Việt nương náu. Trần Nhật Duật thạo tiếng nói của họ, lại nhã nhặn, ôn hòa, nên họ tin cậy và xin theo ông đánh kẻ thù chung. Trong số ấy có Triệu Trung, một người giỏi bắn cung, được giao chỉ huy một cánh quân. Đạo quân của Trần Nhật Duật vì thế có cả những người lính mặc áo quân Tống, mang cờ hiệu nhà Tống – một điều mà quân Nguyên không thể ngờ tới."
    },
    {
      "title": "Trận Hàm Tử",
      "art": "river",
      "text": "Hàm Tử là cửa ải trên khúc sông Hồng chảy qua vùng Khoái Châu (Hưng Yên), nơi quân Nguyên tập trung nhiều thuyền và quân. Tháng 4 năm Ất Dậu (khoảng tháng 5 năm 1285), quân Trần Nhật Duật đánh vào Hàm Tử. Thấy cờ hiệu và áo quân Tống trong hàng ngũ đối phương, quân Nguyên hoảng hốt tưởng nhà Tống đã khôi phục, sang giúp Đại Việt. Quân Trần còn bắn tên gắn giấy sang trận giặc, nói rằng chỉ đánh người Thát chứ không đánh người Hoa; nhiều lính người Hoa trong quân Nguyên không còn lòng chiến đấu. Quân giặc tan vỡ nhanh chóng. Sử sách chép khác nhau về các tướng cùng dự trận, nhưng đều ghi công Trần Nhật Duật và Triệu Trung."
    },
    {
      "title": "Bàn đạp tiến về Thăng Long",
      "art": "map-2",
      "text": "Thắng trận Hàm Tử, quân Trần làm chủ một khúc sông Hồng quan trọng, có bàn đạp tiến đánh Thăng Long. Đây là chiến thắng lớn mở đầu cuộc tổng phản công năm 1285. Tin thắng trận bay về, tướng sĩ càng thêm phấn chấn; còn quân giặc ở các đồn ven sông thì hoang mang, lo sợ. Vì sao quân ta chọn mùa hè để phản công? Vì đó là lúc giặc yếu nhất: thiếu lương, ốm đau, mỏi mệt – còn ta đã giữ được lực lượng, lại được cả nước tiếp sức. Ngay sau đó, Hưng Đạo vương bàn với vua đem toàn quân ra bắc, nhắm thẳng tới bến Chương Dương."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1285.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'ham-tu';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Sau Hàm Tử, quân ta tiến về kinh thành. Hôm nay tớ kể về Thượng tướng Trần Quang Khải, chàng trai đan sọt Phạm Ngũ Lão và trận đánh vào bến thuyền Chương Dương nhé!",
  "pages": [
    {
      "title": "Toàn quân ra bắc",
      "art": "tran-hung-dao",
      "text": "Sau thắng lợi ở Hàm Tử, Hưng Đạo vương bàn với vua đem toàn quân ra bắc lấy lại Thăng Long. Thượng tướng Thái sư Trần Quang Khải được cử làm chánh tướng; Phạm Ngũ Lão và Hoài Văn hầu Trần Quốc Toản làm phó tướng. Lúc này đại quân Thoát Hoan đóng ở Thăng Long cũng sắp cạn lương, chiến thuyền của chúng tập trung ở bến Chương Dương, phía nam kinh thành. Đánh vào bến thuyền ấy là chặt đứt chỗ dựa của giặc trên sông, mở đường cho quân ta vào kinh thành."
    },
    {
      "title": "Chàng trai đan sọt",
      "art": "march",
      "text": "Phạm Ngũ Lão quê làng Phù Ủng (Hưng Yên), nhà nghèo, sống bằng nghề đan sọt. Tương truyền một hôm Hưng Đạo vương đi qua, thấy một chàng trai ngồi đan sọt bên đường, mải nghĩ đến nỗi lính dẹp đường quát tránh cũng không nghe. Lính lấy giáo đâm vào đùi, chàng vẫn ngồi yên. Hỏi ra, chàng đáp đang mải nghĩ mấy câu trong binh thư nên không biết gì. Thử hỏi về phép dùng binh, chàng đối đáp trôi chảy. Hưng Đạo vương mời chàng về, về sau gả con gái nuôi và tiến cử lên vua. Phạm Ngũ Lão chỉ huy cấm quân nghiêm minh, coi binh lính như người nhà, được thưởng gì cũng chia đều, nên quân của ông đánh đâu thắng đó. Ông còn là nhà thơ, tác giả bài “Thuật hoài”."
    },
    {
      "title": "Đánh vào bến Chương Dương",
      "art": "fleet",
      "text": "Tin quân Nguyên thua ở Hàm Tử khiến giặc ở Chương Dương hoang mang. Đã quen thấy quân Trần rút lui suốt mấy tháng, chúng không ngờ quân ta lại đánh mạnh đến thế. Trần Quang Khải cùng các phó tướng chia quân đánh úp bến thuyền Chương Dương (nay thuộc Thường Tín, Hà Nội). Quân Nguyên bị bất ngờ, tan tác bỏ chạy; phần lớn chiến thuyền của chúng bị quân Trần đốt cháy hoặc chiếm được. Số sống sót bỏ cả thuyền, chạy thẳng về Thăng Long."
    },
    {
      "title": "Vây đánh kinh thành",
      "art": "river",
      "text": "Thừa thắng, Trần Quang Khải đưa quân tới chân thành Thăng Long hạ trại, vây đánh. Thoát Hoan đích thân đốc quân chống cự. Quân Trần có tổn thất, nhưng dân binh các vùng lân cận liền kéo tới tiếp sức; sử cũ còn ghi tên những người như Trần Thông, Nguyễn Khả Lạp cùng em là Nguyễn Truyền đem dân binh các lộ cùng đánh. Còn quân Nguyên thì lương cạn, khí giới hao hụt mà không biết lấy đâu bù vào. Ngày 10 tháng 6 năm 1285, Hưng Đạo vương cùng Hưng Ninh vương Trần Tung đem hơn hai vạn quân đánh vào quân Nguyên ở bờ bắc sông Hồng. Không giữ nổi nữa, Thoát Hoan phải bỏ chạy về phía bắc."
    },
    {
      "title": "Kinh thành được giải phóng",
      "art": "vua-tran",
      "text": "Quân Đại Việt tiến vào kinh thành. Các đồn lũy giặc dựng dọc sông Hồng lần lượt bị đánh hạ. Quân Nguyên kẻ chết, kẻ tìm đường chạy trốn, chẳng còn lòng dạ nào chiến đấu. Sau mấy tháng bị giặc chiếm đóng, Thăng Long lại về tay người Đại Việt. Ở Thanh Hóa, Thượng hoàng và vua Nhân Tông nhận tin thắng trận trong niềm vui khôn xiết. Người dân trở về phố phường, làng xóm, bắt tay dựng lại nhà cửa bị giặc đốt phá."
    },
    {
      "title": "Phò giá về kinh",
      "art": "tran-quang-khai",
      "text": "Mừng chiến thắng, Trần Quang Khải viết bài thơ “Tụng giá hoàn kinh sư” (Phò giá về kinh): “Đoạt sáo Chương Dương độ, / Cầm Hồ Hàm Tử quan. / Thái bình tu trí lực, / Vạn cổ thử giang san.” Ý thơ: ở bến Chương Dương ta cướp giáo giặc, ở cửa Hàm Tử ta bắt quân thù; thái bình rồi càng phải gắng sức, để non sông này còn mãi muôn đời. Bốn câu thơ ngắn nhắc lại hai chiến công lớn, đồng thời dặn người đời sau: giữ nước không chỉ trong lúc chiến tranh mà cả khi đất nước đã yên bình."
    },
    {
      "title": "Người thiếu niên dưới cờ sáu chữ",
      "art": "march",
      "text": "Trong những trận phản công năm ấy, đạo quân dưới lá cờ “Phá cường địch, báo hoàng ân” của Hoài Văn hầu Trần Quốc Toản luôn xông lên trước, giặc trông thấy phải lui tránh. Khi Thoát Hoan tháo chạy, quân Quốc Toản còn chặn đánh giặc ở sông Như Nguyệt (sông Cầu). Sử cũ chép rất ít về cuộc đời ông, chỉ ghi rằng khi ông mất, vua vô cùng thương tiếc, tự làm văn tế và truy phong tước vương; nhiều sách kể ông hy sinh khi còn rất trẻ, trong lúc đuổi đánh quân thù. Hình ảnh người thiếu niên bóp nát quả cam ở Bình Than đã trở thành tấm gương yêu nước của bao thế hệ học trò."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1285.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'chuong-duong';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Thoát Hoan đã bỏ Thăng Long mà chạy, nhưng ở phía nam vẫn còn đạo quân Toa Đô chưa hay biết gì. Nghe tớ kể trận Tây Kết, con đường tháo chạy của giặc và ngày vua về kinh nhé!",
  "pages": [
    {
      "title": "Đạo quân phía nam",
      "art": "tuong-nguyen-mong",
      "text": "Toa Đô là tướng Nguyên đã đem thủy quân vượt biển đánh Chiêm Thành từ năm 1283. Bị người Chiêm chống trả kiên cường, đạo quân ấy được lệnh đánh ra bắc, làm gọng kìm phía nam phối hợp với Thoát Hoan. Đầu năm 1285, Toa Đô đánh ra Nghệ An, Thanh Hóa; Thoát Hoan còn sai Ô Mã Nhi đem chiến thuyền vào hỗ trợ, ráo riết lùng bắt vua Trần. Nhưng đuổi mãi không được, quân lính mệt mỏi, thiếu lương. Đến khi quân Trần phản công, Toa Đô đem quân theo đường sông tiến ra bắc, mong hợp sức với đại quân Thoát Hoan."
    },
    {
      "title": "Không hay biết gì",
      "art": "map-2",
      "text": "Toa Đô đâu biết rằng Thoát Hoan đã thua to và bỏ chạy về phía bắc. Hắn vẫn đóng quân trên sông Thiên Mạc – đoạn sông Hồng chảy qua vùng Hưng Yên – tìm cách liên lạc với đại quân. Được ít ngày mới nghe tin dữ, Toa Đô vội lui quân về Tây Kết, cũng thuộc vùng Khoái Châu. Giờ đây đạo quân ấy bị cô lập giữa vòng vây của quân dân Đại Việt: phía trước không có quân tiếp ứng, phía sau không còn đường lui."
    },
    {
      "title": "Trận Tây Kết",
      "art": "river",
      "text": "Ngày 24 tháng 6 năm 1285, quân Trần tấn công đạo quân Toa Đô ở Tây Kết. Trận đánh diễn ra quyết liệt. Viên tổng quản quân Nguyên là Trương Hiển ra hàng và dẫn đường cho quân Trần đánh vào doanh trại giặc. Quân Nguyên bị giết rất nhiều; Toa Đô tử trận. Ô Mã Nhi cùng tướng Lưu Khuê nấp trên một chiếc thuyền nhẹ, nhân đêm tối lẩn ra một nhánh sông nhỏ rồi vượt biển trốn về nước. Đạo quân lớn cuối cùng của giặc trên đất Đại Việt bị đánh tan. Sử sách chép khác nhau về người trực tiếp chỉ huy trận này, nhưng đều thống nhất về kết cục của Toa Đô."
    },
    {
      "title": "Đường tháo chạy của Thoát Hoan",
      "art": "tuong-nguyen-mong",
      "text": "Biết giặc thua tất phải theo đường cũ chạy về nước, Hưng Đạo vương đã cho quân phục sẵn dọc đường. Đến sông Như Nguyệt (sông Cầu), quân Nguyên bị chặn đánh, không sang sông được. Chạy tới sông Sách gần Vạn Kiếp, chúng bắc cầu phao định vượt qua thì bị quân Trần ập vào; quân giặc xô nhau chạy, cầu phao đứt, rất nhiều lính chết đuối. Đến Vĩnh Bình, chúng lại bị chặn đánh; tướng Lý Hằng trúng tên độc, về tới Tư Minh thì chết. Tương truyền Thoát Hoan hoảng sợ đến mức phải chui vào ống đồng cho quân lính khiêng chạy – câu chuyện được lưu truyền nhiều đời để chế giễu kẻ xâm lược."
    },
    {
      "title": "Người khổng lồ bằng tre",
      "art": "march",
      "text": "Khắp các nẻo đường, dân binh cũng đổ ra đánh giặc. Cánh quân Nguyên từ Vân Nam tháo chạy ngược sông Thao, tới vùng Phù Ninh (Phú Thọ) thì bị lực lượng của tù trưởng Hà Đặc và Hà Chương chặn lại. Hà Đặc nghĩ ra mưu lạ: lấy tre đan thành những hình người to lớn, mặc quần áo, ban đêm cho quân khiêng đi lại như đang tập trận; lại khoét thủng thân cây rồi cắm những mũi tên lớn vào, để giặc tưởng quân ta có sức bắn xuyên cả gỗ. Quân Nguyên khiếp sợ, phải tìm đường khác mà chạy. Hà Đặc anh dũng hy sinh trong những trận đánh ấy. Còn kẻ phản bội Trần Ích Tắc đành lếch thếch theo tàn quân giặc sang phương Bắc."
    },
    {
      "title": "Ngày trở về kinh thành",
      "art": "vua-tran",
      "text": "Ngày mồng 6 tháng 6 năm Ất Dậu (tức ngày 9 tháng 7 năm 1285), Thượng hoàng Trần Thánh Tông và vua Trần Nhân Tông trở về Thăng Long trong niềm vui chiến thắng. Nhà vua mở tiệc khao quân. Sau gần sáu tháng chiến đấu gian khổ, nước Đại Việt lại sạch bóng quân xâm lược. Triều đình phong thưởng những người có công như Hưng Đạo vương, Trần Quang Khải, Trần Nhật Duật, Trần Khánh Dư… và ghi nhớ những người đã hy sinh. Kẻ hàng giặc thì bị trị tội; Trần Ích Tắc trốn sang Nguyên bị người đời gọi giễu là “Ả Trần”."
    },
    {
      "title": "Vì sao ta thắng lần thứ hai?",
      "art": "tran-hung-dao",
      "text": "Trước một đội quân đông và mạnh hơn nhiều, nhà Trần đã thắng nhờ bốn điều nối tiếp nhau. Một là chuẩn bị từ sớm, từ hội nghị Bình Than năm 1282. Hai là cả nước đồng lòng, từ điện Diên Hồng tới từng xóm làng. Ba là biết lui quân để giữ sức, làm “vườn không nhà trống” cho giặc đói. Bốn là chớp đúng thời cơ phản công khi giặc yếu nhất. Hưng Đạo vương chỉ huy khi công khi thủ nhịp nhàng, lấy sở trường của ta đánh vào sở đoản của giặc. Nhưng Hốt Tất Liệt chưa chịu từ bỏ – hắn đang ráo riết chuẩn bị cuộc xâm lược lần thứ ba."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1285.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'tay-ket';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Thua hai lần, vua Nguyên tức giận lắm, quyết sang phục thù. Lần này giặc mang theo cả một hạm đội và đoàn thuyền lương. Nghe tớ kể vì sao Hưng Đạo vương vẫn tin chắc: “Thế giặc năm nay dễ phá” nhé!",
  "pages": [
    {
      "title": "Sau ngày chiến thắng",
      "art": "vua-tran",
      "text": "Sau chiến thắng năm 1285, nhà Trần lo củng cố đất nước: kiểm tra lại hộ khẩu để biết số trai tráng có thể gọi đi lính khi cần, tiếp tục rèn quân, sắm khí giới. Bên kia biên giới, Hốt Tất Liệt thấy con trai cùng tàn quân lếch thếch kéo về thì vô cùng tức tối. Hắn đình lại kế hoạch đánh Nhật Bản để dồn sức đánh Đại Việt lần thứ ba, đồng thời sai sứ sang dò xét tình hình. Triều Trần không muốn căng thẳng, vẫn tiếp sứ đúng lễ, nhưng ai cũng hiểu giặc sẽ quay lại."
    },
    {
      "title": "Ông vua bù nhìn lần nữa",
      "art": "tuong-nguyen-mong",
      "text": "Năm 1286, Hốt Tất Liệt định kế hoạch xâm lược mới: Thoát Hoan vẫn làm tổng chỉ huy, dưới quyền có A Lý Hải Nha, Áo Lỗ Xích, Ô Mã Nhi, Phàn Tiếp, sau thêm A Bát Xích, Trình Bằng Phi, Ái Lỗ… Hắn ra lệnh đóng thêm hàng trăm chiến thuyền, tuyển cả những tay thủy thủ thiện chiến. Để có cớ gây chiến, hắn phong kẻ phản bội Trần Ích Tắc làm “An Nam quốc vương”, rồi gửi thư sang trách tội vua Trần. Quân Nguyên mượn tiếng “đưa vua An Nam về nước” – thực chất là muốn biến Đại Việt thành đất lệ thuộc."
    },
    {
      "title": "Nỗi khổ bên kia biên giới",
      "art": "march",
      "text": "Năm 1287, nhà Nguyên bắt các vùng gần biên giới như Giang Tây, Hồ Quảng, Hải Nam phải mộ thêm quân, sắm lương thực, khí giới. Dân những nơi ấy đã kiệt quệ sau nhiều năm phục dịch chiến tranh; chính quan lại nhà Nguyên cũng phải tâu rằng người nghèo phải bỏ con để mong sống, kẻ giàu phải bán cả sản nghiệp để nộp phu dịch. Rút kinh nghiệm hai lần trước bị đói vì “vườn không nhà trống”, lần này Hốt Tất Liệt cho chở phần lớn lương thực bằng đường biển. Tướng Trương Văn Hổ được giao áp tải một đoàn thuyền lương lớn, đi theo sau hạm đội chiến thuyền."
    },
    {
      "title": "Ba đường tiến quân",
      "art": "map-3",
      "text": "Cuối năm 1287, quân Nguyên chia ba cánh tiến vào Đại Việt. Một cánh do Ái Lỗ chỉ huy từ Vân Nam xuống theo ngả sông Thao. Đại quân do Thoát Hoan cầm đầu, cùng Trình Bằng Phi, Áo Lỗ Xích, tiến vào biên giới đông bắc; theo sau là đám triều đình bù nhìn của Trần Ích Tắc. Cánh thứ ba là thủy quân do Ô Mã Nhi và Phàn Tiếp chỉ huy, khoảng 500 chiến thuyền, xuất phát sớm hơn quân bộ để theo đường biển vào cửa sông Bạch Đằng; đoàn thuyền lương của Trương Văn Hổ lẽo đẽo phía sau. So với hai lần trước, thủy quân lần này đông và được tuyển chọn kỹ hơn hẳn."
    },
    {
      "title": "Thế giặc năm nay dễ phá",
      "art": "tran-hung-dao",
      "text": "Mọi động tĩnh của giặc đều được thám mã báo về. Trước tin hai đạo quân thủy bộ rầm rộ kéo sang, vua Trần Nhân Tông hỏi Hưng Đạo vương thế giặc năm nay thế nào. Với kinh nghiệm hai lần đánh thắng, sau khi cân nhắc kỹ, Hưng Đạo vương bình tĩnh tâu: “Thế giặc năm nay dễ phá.” Lời ấy làm yên lòng vua và cả triều đình. Vua Nhân Tông ra lệnh đại xá thiên hạ – trừ những kẻ từng hàng giặc; nhiều tù nhân được tha đã tình nguyện ra trận để báo ơn. Lòng quân, lòng dân lại một lần nữa hướng về một mối."
    },
    {
      "title": "Đánh trên bộ, đánh dưới biển",
      "art": "map-3",
      "text": "Tháng 10 năm Đinh Hợi (1287), Hưng Đạo vương cho các tướng dẫn quân đi giữ những nơi hiểm yếu: Trần Nhật Duật chặn hướng sông Thao, Bạch Hạc; Hưng Đạo vương cùng các con giữ mặt Bắc Giang, Lạng Sơn; Trần Quang Khải lo phía nam và bảo vệ hai vua. Kế sách lần này rất rõ: trên bộ, quân ta đánh cầm chân rồi rút, giữ gìn lực lượng, không liều đối đầu với kỵ binh giặc; còn trên biển, phải đánh mạnh ngay từ khi giặc mới tới, vì thủy chiến là sở trường của quân ta, và vì đường biển chính là con đường chở lương của giặc."
    },
    {
      "title": "Người giữ cửa biển Vân Đồn",
      "art": "tran-khanh-du",
      "text": "Việc giữ mặt biển được giao cho Nhân Huệ vương Trần Khánh Dư, người từng được tha tội ở bến Bình Than. Ông trấn giữ Vân Đồn – thương cảng sầm uất nơi địa đầu đông bắc, cũng là cửa ngõ mà thuyền chiến và thuyền lương của giặc buộc phải đi qua. Vân Đồn có nhiều khách buôn phương Bắc qua lại, dân ở đây quen ăn mặc theo lối người Bắc. Sử cũ kể Trần Khánh Dư ra lệnh cho quân trấn giữ phải đội nón Ma Lôi của người Việt, để lúc gấp gáp còn phân biệt được người mình với kẻ lạ. Cả nước đã sẵn sàng; giờ chỉ còn chờ giặc tới."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1287 – 1288.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'chuan-bi-1287';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Hạm đội Ô Mã Nhi đã vượt qua cửa biển, còn Trần Khánh Dư sắp bị bắt tội. Ông chỉ xin vài ngày để lập công. Nghe tớ kể trận đánh đoàn thuyền lương ở Vân Đồn – trận làm xoay chuyển cả cuộc chiến nhé!",
  "pages": [
    {
      "title": "Hạm đội vào cửa biển",
      "art": "fleet",
      "text": "Tháng 12 năm 1287, thủy quân Ô Mã Nhi và Phàn Tiếp tiến vào vùng biển đông bắc, qua cửa Vạn Ninh (Móng Cái). Tướng Trần Gia đem quân chặn đánh ở mũi Ngọc, chiếm được một số thuyền giặc, nhưng không cản nổi cả hạm đội. Vào vùng biển Vân Đồn, Trần Khánh Dư chỉ huy thủy quân Đại Việt đánh chặn nhiều nơi, song giặc quá đông, quân ta bị tổn thất, phải lui. Ô Mã Nhi đắc thắng vượt cửa An Bang, ngược sông Bạch Đằng tiến về Vạn Kiếp hợp với Thoát Hoan, bỏ mặc đoàn thuyền lương chở nặng đang chậm chạp phía sau."
    },
    {
      "title": "Xin khất vài ngày",
      "art": "tran-khanh-du",
      "text": "Được giao giữ đường biển mà để giặc đi qua, Trần Khánh Dư bị Thượng hoàng Thánh Tông nổi giận, sai quan Trung sứ đến bắt về kinh hỏi tội. Nhưng ông đã nhìn ra một điều: thuyền chiến của giặc đi trước thì thuyền lương ắt phải theo sau. Ông nói với sứ giả: theo quân luật thì tôi xin chịu tội, nhưng xin hoãn cho vài ba ngày để lập công chuộc tội, rồi chịu búa rìu cũng chưa muộn. Trung sứ bằng lòng. Trần Khánh Dư liền chỉnh đốn quân ngũ, cho thuyền mai phục ở những nơi hiểm yếu, chờ đợi."
    },
    {
      "title": "Đoàn thuyền lương nặng nề",
      "art": "map-3",
      "text": "Đoàn thuyền lương của Trương Văn Hổ chở đầy thóc gạo, nặng nề, đi chậm. Hạm đội chiến thuyền của Ô Mã Nhi đã bỏ đi trước, nên đoàn thuyền lương gần như không có quân bảo vệ. Đó chính là điểm yếu mà Trần Khánh Dư chờ đợi. Quân sĩ của ông ai cũng hiểu: chỉ có một trận thắng thật lớn mới cứu được chủ tướng khỏi tội với triều đình. Cả đội thuyền nín thở nấp trong các luồng lạch giữa những hòn đảo quanh Vân Đồn."
    },
    {
      "title": "Trận Vân Đồn",
      "art": "river",
      "text": "Khoảng cuối tháng 12 năm 1287 – đầu tháng 1 năm 1288, đoàn thuyền lương ì ạch tiến vào vùng biển Vân Đồn. Trần Khánh Dư ra lệnh tập kích. Những chiếc thuyền nặng trĩu không chống đỡ nổi, đội hình rối loạn. Trương Văn Hổ cố chạy vào phía đất liền, nhưng tới Lục Thủy thì thuyền quân Trần đổ ra đánh càng đông. Thuyền giặc chiếc bị đánh chìm, chiếc bị bắt; Trương Văn Hổ thua to, sai đổ cả thóc xuống biển để khỏi lọt vào tay quân Trần, rồi bỏ chạy về đảo Hải Nam. Các đoàn thuyền lương khác của giặc cũng gặp bão hoặc đi lạc. Lương thảo của đạo quân xâm lược coi như mất sạch."
    },
    {
      "title": "Thả tù binh về báo tin",
      "art": "vua-tran",
      "text": "Tin thắng trận bay về triều. Thượng hoàng và vua Nhân Tông tha tội cho Trần Khánh Dư. Thượng hoàng nói rằng quân Nguyên chỉ trông cậy vào lương thảo, khí giới; nay ta đã phá được, e rằng chúng chưa biết nên còn hung hăng. Vì thế, triều đình cho thả một số tù binh về trại giặc để báo tin. Tin đoàn thuyền lương mất sạch như một đòn đánh thẳng vào tinh thần quân xâm lược – một mưu kế không tốn mũi tên nào."
    },
    {
      "title": "Bước ngoặt của cuộc chiến",
      "art": "tuong-nguyen-mong",
      "text": "Trận Vân Đồn làm đảo lộn mọi toan tính của quân Nguyên. Đại quân đông đảo trông cả vào thuyền lương, nay lương mất, chúng chỉ còn cách đi cướp bóc, trong khi dân ta đã cất giấu thóc gạo và lánh đi. Sách Cương mục chép: “Quân Nguyên từ đấy thiếu lương ăn, mỗi ngày một quẫn bách thêm. Quân sĩ ai cũng muốn về, không ai có lòng chiến đấu.” Từ thế chủ động, giặc rơi vào thế bị động, phải tính tới đường rút. Còn Trần Khánh Dư, người từng suýt bị trị tội, đã lập nên một trong những chiến công lớn nhất của cuộc kháng chiến."
    },
    {
      "title": "Bài học từ Vân Đồn",
      "art": "map-3",
      "text": "Vì sao một đội thủy quân vừa bị đánh lui vẫn làm nên chiến thắng lớn? Vì Trần Khánh Dư đoán đúng điểm yếu của giặc: đoàn thuyền lương đi sau, chở nặng, không có quân hộ tống. Vì ông thuộc lòng vùng biển với những hòn đảo, luồng lạch kín đáo để mai phục. Và vì quân sĩ đồng lòng với chủ tướng. Đánh vào chỗ yếu nhất của giặc – nguồn lương – là cách lấy ít địch nhiều, đúng như kế sách Hưng Đạo vương đã đặt ra: trên biển phải đánh mạnh ngay từ đầu."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1287 – 1288.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'van-don';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Giặc lại vào được Thăng Long, nhưng kinh thành vắng tanh và thuyền lương thì mãi không tới. Nghe tớ kể giặc khốn đốn thế nào ở Vạn Kiếp và vì sao Thoát Hoan phải tính đường về nước nhé!",
  "pages": [
    {
      "title": "Căn cứ Vạn Kiếp",
      "art": "map-3",
      "text": "Lần này, trên bộ, Hưng Đạo vương chỉ cho quân đánh cầm chân rồi rút. Cánh quân Trình Bằng Phi phải đánh tới mười bảy trận mới qua được vùng ải Chi Lăng; còn cánh Thoát Hoan chỉ gặp chống cự nhỏ nên tiến rất nhanh. Đầu tháng 1 năm 1288, hai cánh hợp lại ở Vạn Kiếp, Ô Mã Nhi cũng đưa thủy quân tới. Thoát Hoan tưởng phen này rửa được nỗi nhục cũ. Hắn biến Vạn Kiếp thành căn cứ đầu não, để lại hai vạn quân, dựng thành gỗ trên núi Phả Lại và Chí Linh để chờ chứa lương. Trong lúc chờ, hắn sai quân đi cướp thóc gạo của dân."
    },
    {
      "title": "Kinh thành lại vắng tanh",
      "art": "river",
      "text": "Từ Vạn Kiếp, quân Nguyên chia đường tiến về Thăng Long. Quân Trần chặn đánh ở nhiều nơi rồi lui; cánh quân Ái Lỗ từ Vân Nam xuống cũng phải đánh gần hai mươi trận mới tới được sông Hồng. Đầu tháng 2 năm 1288, giặc đánh tới Thăng Long. Chúng lại vào được kinh thành, nhưng đó vẫn chỉ là một tòa thành trống: hai vua đã xuống thuyền ra biển, triều đình và chủ lực quân Đại Việt vẫn còn nguyên. Chiếm được thành mà không bắt được vua, không phá được quân, lại không có lương – Thoát Hoan bắt đầu lo lắng."
    },
    {
      "title": "Lời đe dọa của Ô Mã Nhi",
      "art": "tuong-nguyen-mong",
      "text": "Thoát Hoan sai Ô Mã Nhi đem chiến thuyền đuổi theo hai vua. Nhớ nỗi nhục bại trận năm trước, Ô Mã Nhi cho bắn tin đe dọa: ngươi chạy lên trời ta theo lên trời, ngươi chạy xuống đất ta theo xuống đất, ngươi trốn lên núi ta theo lên núi, ngươi lặn xuống nước ta theo xuống nước! Nhưng lùng sục khắp nơi, hắn vẫn không tìm được nơi ở của các vua Trần. Tức tối, hắn cho quân đốt phá làng mạc, giết hại dân lành, rồi kéo tới phủ Long Hưng (Thái Bình) đào phá Chiêu lăng – lăng mộ vua Trần Thái Tông. Tội ác ấy khiến quân dân Đại Việt càng thêm căm giận."
    },
    {
      "title": "Đói giữa kinh thành",
      "art": "march",
      "text": "Thoát Hoan đóng ở Thăng Long, ngày ngày ngóng đoàn thuyền lương của Trương Văn Hổ mà không biết nó đã bị đánh tan ở Vân Đồn. Hắn cho quân đi lùng sục khắp vùng, nhưng dân quanh kinh thành đều đã cất giấu lúa gạo và lánh đi. Quân Nguyên lâm vào cảnh đói. Đêm nào quân Đại Việt và dân binh cũng kéo từng toán nhỏ đến đánh lén, đốt phá kho lương rồi rút đi; giặc đuổi theo thì chẳng thấy bóng người. Chúng vừa đói vì thiếu ăn, vừa mệt vì đêm nào cũng mất ngủ."
    },
    {
      "title": "Kế trá hàng",
      "art": "vua-tran",
      "text": "Để giặc thêm xuống sức, vua Trần dùng kế trá hàng. Hưng Ninh vương Trần Tung được cử sang trại Thoát Hoan, hẹn ngày nhà vua sẽ đến “xin hàng”, rồi cứ lần lữa hết lần này tới lần khác. Thoát Hoan tưởng thật, án binh chờ đợi, sửa sang thành lũy để đón vua Trần. Đúng lúc giặc mất cảnh giác, quân Đại Việt bất ngờ tập kích ban đêm, hạ liền mấy trại. Thoát Hoan biết mình mắc mưu thì đã muộn. Ở lại Thăng Long chẳng được lợi gì, lại sợ bị cắt đường về, hắn quyết định rút quân về Vạn Kiếp; dọc đường, quân Nguyên bị đón đánh khắp nơi."
    },
    {
      "title": "Ô Mã Nhi đi tìm thuyền lương",
      "art": "fleet",
      "text": "Trong khi đó, Ô Mã Nhi được lệnh đem thủy quân ra biển đón thuyền lương. Ngày 10 tháng 2 năm 1288, đoàn thuyền của hắn bị quân Trần chặn đánh ở cửa Văn Úc; ra tới vùng biển Đồ Sơn lại bị tập kích lần nữa, tổn thất nặng nề. Lùng sục mãi ngoài cửa biển, hắn chẳng thấy bóng một chiếc thuyền lương nào. Đến khi gặp đám tù binh được thả về, hắn mới biết đoàn thuyền của Trương Văn Hổ đã tan tác từ lâu. Hoảng hốt, Ô Mã Nhi vội quay về, dọc đường cướp bóc bất cứ thứ gì ăn được để mong bớt tội với Thoát Hoan."
    },
    {
      "title": "Quân có thể về, không thể giữ",
      "art": "tuong-nguyen-mong",
      "text": "Tin thuyền lương mất sạch khiến tinh thần quân Nguyên sa sút thảm hại. Ở Vạn Kiếp, chúng co cụm trong các thành gỗ, dựng thêm rào, tăng thêm lính tuần, nhưng ngày đêm vẫn bị những đội quân cảm tử của Đại Việt tập kích. Lương ít, bệnh tật lan rộng, trời mỗi ngày một nóng. Các tướng Nguyên bàn nhau: “Quân có thể về, không thể giữ.” Họ khuyên Thoát Hoan: ở Giao Chỉ không có thành trì để giữ, không có lương để ăn, thuyền lương lại không tới, trời nóng, quân mệt, chẳng lấy gì mà giữ lâu được, chi bằng rút quân về. Thoát Hoan buồn bã, đành nghe theo."
    },
    {
      "title": "Hai đường rút quân",
      "art": "map-3",
      "text": "Cuối tháng 3 năm 1288, Thoát Hoan quyết định rút quân theo hai đường. Thủy quân do Ô Mã Nhi và Phàn Tiếp chỉ huy theo đường sông ra biển, có cánh kỵ binh của Trình Bằng Phi đi men bờ hộ tống. Đại quân bộ do Thoát Hoan dẫn theo đường bộ về Lạng Sơn. Đoán trước được điều đó, Hưng Đạo vương cho đón đánh trên cả hai đường: quân ta phục sẵn, phá cầu, xẻ đường, khiến kỵ binh Trình Bằng Phi không tiến nổi, đành bỏ mặc thủy quân mà quay về Vạn Kiếp. Đoàn chiến thuyền của Ô Mã Nhi, không còn ai che chở, đang xuôi dần về phía cửa sông Bạch Đằng…"
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1287 – 1288.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'van-kiep-1288';

UPDATE public.hk_saga_stages
SET content = jsonb_set(content, '{story}', $hq${
  "greeting": "Chào em, Sửu Nhi đây! Đây là trận quyết chiến của cả cuộc kháng chiến. Dòng sông Bạch Đằng, con nước lên xuống và những hàng cọc nhọn đang chờ hạm đội giặc. Nghe tớ kể trọn trận Bạch Đằng năm 1288 nhé!",
  "pages": [
    {
      "title": "Dòng sông của Ngô Quyền",
      "art": "tran-hung-dao",
      "text": "Từ lâu, khi nghiền ngẫm cách đánh giặc của người xưa, Hưng Đạo vương rất tâm đắc với trận Bạch Đằng năm 938, khi Ngô Quyền dùng cọc nhọn và thủy triều đánh tan quân Nam Hán. Lần này, ông mượn cách đánh của tiền nhân. Nhưng có một điều khác: năm 938 giặc từ biển kéo vào, còn lần này giặc từ trong sông đi ra. Đoạn sông từ Lục Đầu ra cửa biển lại có nhiều nhánh, nhánh nào cũng ra được biển. Vì thế, ở những nhánh giặc có thể đi qua, ông đều cho quân chốt giữ và nghi binh, buộc hạm đội giặc phải đi đúng con đường ông đã chọn."
    },
    {
      "title": "Hỏi chuyện con nước",
      "art": "river",
      "text": "Hưng Đạo vương đi xem xét từng luồng lạch, gặp người dân ven sông để hỏi giờ nước lên, nước xuống. Tương truyền ông dừng chân ở một quán nước bên bến đò Rừng và được bà hàng chỉ dẫn cặn kẽ con nước từng giờ. Cũng tương truyền rằng khi qua sông Hóa, con voi chiến của ông sa lầy, không sao kéo lên được; ông đành bỏ voi lại, rồi chỉ xuống dòng sông mà thề: trận này không phá xong giặc Nguyên thì không trở về bến sông này nữa. Nhờ hiểu tường tận con nước, ông tính được chính xác lúc nào nên nhử giặc vào, lúc nào nên đánh."
    },
    {
      "title": "Bãi cọc ngầm",
      "art": "bach-dang",
      "text": "Quân lính vào rừng đẵn gỗ; dân chúng cũng góp sức chọn những cây lim, cây táu chắc và cứng, đẽo thành cọc nhọn. Cọc được đóng xuống lòng sông khi nước triều rút, cách nhau khoảng 0,9 – 1,2 m, ở khúc sông gần ngã ba sông Chanh. Nước lên thì cọc chìm khuất, nước rút thì cọc nhô lên. Khảo cổ học ngày nay đã tìm thấy các bãi cọc Yên Giang, Đồng Vạn Muối, Đồng Má Ngựa; cọc không chặn ngang lạch sâu mà làm hẹp các dòng chảy, phối hợp với ghềnh đá để cản thuyền lớn và ngăn giặc đổ bộ. Hai bên bờ, quân mai phục ẩn kín; trong các lạch nhỏ, những chiếc bè nhẹ chất đầy chất đốt chờ lệnh hỏa công."
    },
    {
      "title": "Con nước buổi sớm",
      "art": "fleet",
      "text": "Trong khi Hưng Đạo vương bày trận, quân của vua Trần chặn đánh ở nhiều nhánh sông, dồn hạm đội Ô Mã Nhi vào đúng đường đã định. Sáng sớm ngày 9 tháng 4 năm 1288 (ngày 8 tháng 3 âm lịch), đoàn thuyền giặc tới gần cửa sông Bạch Đằng. Hôm ấy là kỳ nước cường: thủy triều lên cao từ nửa đêm tới sáng và xuống thấp nhất vào giữa trưa. Nước lên che kín bãi cọc, hai bên bờ im ắng. Bất ngờ, tướng Nguyễn Khoái dẫn quân Thánh Dực chèo thuyền ra khiêu chiến rồi giả thua chạy. Ô Mã Nhi hí hửng thúc thuyền đuổi theo, từng bước lọt vào trận địa."
    },
    {
      "title": "Nước rút, cọc nhô",
      "art": "bach-dang",
      "text": "Thấy nước còn cao, quân Thánh Dực quay lại liều chết đánh, giữ chân giặc trên khúc sông đã cắm cọc. Đại Việt sử ký toàn thư chép: nhân lúc nước triều lên, quân ta khiêu chiến rồi giả thua chạy, giặc đuổi theo, quân ta cố sức đánh lại; nước triều xuống, thuyền giặc vướng cọc hết. Gần trưa, nước rút nhanh. Những hàng cọc nhọn đồng loạt nhô lên. Thuyền giặc mắc cọc dồn cục lại, chiếc va vào chiếc vỡ toác, nhiều chiếc bị cọc đâm thủng, từ từ chìm xuống. Đội thuyền đang giả thua của ta quay đầu chắn ngang đường ra biển."
    },
    {
      "title": "Bè lửa và trống trận",
      "art": "river",
      "text": "Trống lệnh nổi lên. Từ các nhánh sông Chanh, sông Kênh, sông Giá…, thủy quân Đại Việt mai phục sẵn đồng loạt đổ ra; những bè lửa được thả trôi vào giữa đám thuyền giặc đang mắc kẹt, lửa bén vào thuyền cháy dữ dội. Một bên lửa cháy, một bên quân ta đánh thốc tới, lính Nguyên kinh hồn, đạp lên nhau nhảy xuống sông. Trên bờ, phục binh hai phía ào ra; kẻ nào thoát được lên bờ cũng bị đuổi đánh. Hai vua Trần và Hưng Đạo vương đem đại quân tới tiếp chiến, tên bắn như mưa. Hạm đội từng ngạo nghễ trên biển bị dồn vào thế tiến không được, lui cũng không xong."
    },
    {
      "title": "Chiến thắng Bạch Đằng",
      "art": "fleet",
      "text": "Đến chiều, toàn bộ cánh thủy quân Nguyên bị tiêu diệt. Tướng Đỗ Hành bắt sống Ô Mã Nhi; Phàn Tiếp bị thương, nhảy xuống nước, bị quân ta dùng câu liêm móc lên bắt sống. Hơn 400 chiến thuyền giặc rơi vào tay quân Trần, cùng bao của cải chúng cướp bóc định mang về nước. Trên bộ, Thoát Hoan cũng không thoát nạn: tới ải Nội Bàng bị phục binh đổ ra đánh, tướng A Bát Xích trúng tên độc chết trên đường; quân giặc phải giương khiên che kín quanh Thoát Hoan mà chạy. Ngày 19 tháng 4 năm 1288, tàn quân mới về tới Tư Minh. Kẻ phản bội Trần Ích Tắc đành sống lưu vong nơi đất khách."
    },
    {
      "title": "Non sông nghìn thuở vững âu vàng",
      "art": "tran-nhan-tong",
      "text": "Sau đại thắng, hai vua về phủ Long Hưng sửa sang lăng vua Trần Thái Tông bị giặc đào phá. Thấy đôi ngựa đá trước lăng lấm bùn như vừa xông pha trận mạc trở về, vua Nhân Tông cảm khái viết: “Xã tắc lưỡng hồi lao thạch mã, / Sơn hà thiên cổ điện kim âu” – xã tắc hai phen ngựa đá cũng nhọc nhằn, non sông nghìn thuở vững như âu vàng. Vua cho đốt hết những tờ biểu xin hàng mà kẻ yếu bóng vía từng viết trong lúc nguy nan, để mọi người yên lòng. Năm 1289, triều đình xét công: Hưng Đạo vương được phong Đại vương, Đỗ Khắc Chung được ban họ vua, người có công đều được thưởng. Ba lần kháng chiến, ba lần thắng lợi – trang sử vàng của Hào khí Đông A."
    }
  ],
  "source": "Kể theo sử sách về cuộc kháng chiến chống quân Nguyên năm 1287 – 1288.",
  "fiction": "Sửu Nhi và lời kể là phần sáng tạo của trò chơi; tranh minh họa là tranh vẽ của website."
}$hq$::jsonb)
WHERE code = 'bach-dang';
