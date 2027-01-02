/**
 * Câu hỏi thường gặp của Đông A: nguồn dữ liệu chung cho khối "Câu hỏi thường gặp" ở trang chủ (các mục có `home`) và trang đầy đủ /cau-hoi-thuong-gap.
 * Chỉ ghi điều có thật trong ứng dụng (xem README.md, AGENTS.md); phần lịch sử viết theo Wikipedia tiếng Việt.
 * Đoạn trả lời: chuỗi là một đoạn văn, mảng chuỗi là danh sách gạch đầu dòng.
 * 02/01/2027: rà lại theo trang học sinh, giáo viên và quản trị trường hiện nay (bốn bước của chặng, vật phẩm hỗ trợ quiz tổng, nhắc học,
 * xác thực hai lớp, Tin nhắn, Thư viện học liệu, thông báo hẹn giờ, phiên đăng nhập theo từng tab).
 * 03/01/2027: so từng câu với mã. Nguồn chỉ hiện ở thẻ nhân vật (nút “Mở nguồn”), phần giải thích sau câu Thách đấu và câu trả lời của
 * Trợ lý học tập – video kể chuyện và thẻ kiến thức không ghi nguồn; quản trị trường chỉ xóa được tài khoản chưa phát sinh dữ liệu
 * (DatabaseService.accountHasData chặn cả tài khoản đã từng đăng nhập hoặc đang phụ trách lớp).
 */
export type FaqParagraph = string | string[];

export interface FaqItem {
  id: string;
  q: string;
  a: FaqParagraph[];
  /** Có mặt trong khối rút gọn ở trang chủ (chỉ dùng đoạn văn, bỏ danh sách) */
  home?: boolean;
}

export interface FaqCategory {
  id: string;
  label: string;
  items: FaqItem[];
}

export interface FaqGroup {
  id: string;
  title: string;
  categories: FaqCategory[];
}

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 've-dong-a',
    title: 'Về Đông A',
    categories: [
      {
        id: 'gioi-thieu-chung',
        label: 'Giới thiệu chung',
        items: [
          {
            id: 'dong-a-la-gi',
            q: 'Đông A là gì?',
            home: true,
            a: ['Đông A là trang web học Lịch sử theo kiểu trò chơi, kể về ba lần kháng chiến chống quân Nguyên – Mông thời Trần (1258, 1285 và 1287 – 1288). Học sinh đi qua 13 chặng trên bản đồ; mỗi chặng có bốn bước: nghe kể chuyện, học thẻ kiến thức qua bài quiz tổng, vào trận đánh và xem kết quả. Đây là đề tài khóa luận tốt nghiệp.'],
          },
          {
            id: 'danh-cho-ai',
            q: 'Đông A dành cho ai?',
            a: [
              'Đông A có ba nhóm người dùng:',
              [
                'Học sinh: học 13 chặng trên bản đồ, thi Thách đấu với bạn cùng lớp, vào phòng thi của thầy cô bằng mã PIN và hỏi Trợ lý học tập.',
                'Giáo viên: xem thống kê các lớp phụ trách, soạn bộ đề trong Thư viện học liệu, mở phòng thi đấu trực tiếp có mã PIN và nhắn tin cho học sinh.',
                'Nhà trường: cấp tài khoản bằng file Excel mẫu, tạo lớp, phân công giáo viên, gửi thông báo và xem thống kê của trường.',
              ],
              'Nội dung xoay quanh bài học Lịch sử 7 về ba lần kháng chiến chống Nguyên – Mông; tài khoản học sinh được cấp cho khối 6 – 9.',
            ],
          },
          {
            id: 'thiet-bi',
            q: 'Học được trên thiết bị nào?',
            home: true,
            a: ['Đông A chạy trên trình duyệt của máy tính, máy tính bảng và điện thoại (Android, iPhone), không cần cài đặt.'],
          },
        ],
      },
      {
        id: 'nguon-noi-dung',
        label: 'Nguồn nội dung lịch sử',
        items: [
          {
            id: 'nguon-lich-su',
            q: 'Nội dung lịch sử lấy từ đâu?',
            home: true,
            a: ['Nội dung viết theo Đại Việt sử ký toàn thư và Wikipedia tiếng Việt (bài “Chiến tranh Nguyên Mông – Đại Việt” và ba bài chi tiết lần 1, 2, 3). Thẻ nhân vật ghi nguồn ở cuối thẻ; phần giải thích sau mỗi câu Thách đấu và câu trả lời của Trợ lý học tập cũng ghi nguồn.'],
          },
          {
            id: 'chuyen-truyen-mieng',
            q: 'Làm sao biết đâu là chính sử, đâu là chuyện truyền miệng?',
            a: ['Chuyện dân gian truyền miệng được kể bằng chữ “tương truyền” hoặc ghi là giai thoại, ví dụ chuyện chàng trai đan sọt Phạm Ngũ Lão. Phần còn lại theo sử sách; ở thẻ nhân vật, em bấm “Mở nguồn” để đọc thêm.'],
          },
          {
            id: 'so-quan',
            q: 'Vì sao số quân hai bên chỉ ghi “khoảng”?',
            a: ['Các nguồn sử chép số quân khác nhau, có nguồn tính cả dân phu. Vì vậy phần giới thiệu chỉ ghi số ước tính theo hộp thông tin của Wikipedia, kèm chữ “khoảng”.'],
          },
        ],
      },
    ],
  },
  {
    id: 'hoc-sinh',
    title: 'Dành cho học sinh',
    categories: [
      {
        id: 'hs-tai-khoan',
        label: 'Tài khoản và đăng nhập',
        items: [
          {
            id: 'lam-sao-co-tai-khoan',
            q: 'Làm sao để có tài khoản?',
            home: true,
            a: ['Tài khoản do nhà trường cấp, không tự đăng ký. Tên đăng nhập và mật khẩu ban đầu được gửi qua email. Lần đăng nhập đầu, hệ thống mời em đặt mật khẩu riêng; bấm “Hủy” thì bỏ qua, lần sau không hỏi lại, và em vẫn đổi được bất cứ lúc nào ở mục “Đổi mật khẩu”.'],
          },
          {
            id: 'dang-nhap-o-dau',
            q: 'Đăng nhập ở đâu?',
            a: ['Bấm “Vào học ngay” ở trang chủ, chọn Học sinh, Giáo viên hoặc Quản trị trường rồi nhập tài khoản được cấp; học sinh nhập tên đăng nhập, email hoặc mã học sinh. Email của tài khoản là tài khoản Google thì em bấm được “Đăng nhập bằng Google”. Máy còn giữ phiên đăng nhập thì em vào thẳng tài khoản. Trường có đường dẫn riêng thì em đăng nhập ngay ở đường dẫn đó.'],
          },
          {
            id: 'quen-mat-khau',
            q: 'Quên mật khẩu thì làm thế nào?',
            a: ['Bấm “Quên mật khẩu?” ở trang đăng nhập, nhập tên đăng nhập, email hoặc mã học sinh. Em nhận mã 6 chữ số qua email (dùng trong 5 phút), nhập mã rồi đặt mật khẩu mới. Không mở được email thì nhờ quản trị viên của trường cấp lại mật khẩu tạm. Không ai xem lại được mật khẩu em tự đặt, kể cả nhà trường.'],
          },
          {
            id: 'khoa-dang-nhap',
            q: 'Vì sao đăng nhập bị khóa một lúc?',
            a: ['Nhập sai mật khẩu 5 lần liên tiếp thì tài khoản bị khóa tạm 15 phút để chống dò mật khẩu. Em chờ hết thời gian rồi thử lại, hoặc dùng “Quên mật khẩu?”.'],
          },
          {
            id: 'xac-thuc-hai-lop',
            q: 'Có bật được xác thực hai lớp không?',
            a: [
              'Có, cho mọi tài khoản. Học sinh vào Hồ sơ → Tài khoản → “Đăng nhập và bảo mật”; giáo viên và quản trị trường mở hồ sơ cá nhân → “Đăng nhập và bảo mật”. Em chọn nhận mã 6 chữ số qua email hoặc dùng ứng dụng xác thực trên điện thoại, rồi cất kỹ 8 mã dự phòng.',
              'Đã bật thì mỗi lần đăng nhập em nhập thêm một mã sau mật khẩu. Mất cả điện thoại lẫn mã dự phòng thì nhờ quản trị viên của trường tắt giúp.',
            ],
          },
        ],
      },
      {
        id: 'hs-choi-hoc',
        label: 'Học và chơi',
        items: [
          {
            id: 'trong-game-co-gi',
            q: 'Trang học sinh có những gì?',
            a: [
              'Các mục chính trên trang học sinh:',
              [
                'Bảng điều khiển: chuỗi ngày đăng nhập, chuỗi ngày học, vàng, điểm, tiến độ ba cuộc kháng chiến, cấp độ và nhiệm vụ hôm nay.',
                'Khóa học: chọn lớp của em (hoặc vào lớp bằng mã tham gia), rồi học 13 chặng trên bản đồ, làm nhiệm vụ và xem bộ thẻ nhân vật.',
                'Thách đấu: thi trả lời câu hỏi với bạn cùng lớp hoặc với Rồng Con, nhập mã PIN để thi cùng cả lớp và xem lại các trận đã thi.',
                'Cửa hàng: dùng vàng mua trang phục, vũ khí, cờ hiệu, bảo vật, khung, danh hiệu và vật phẩm hỗ trợ.',
                'Trợ lý học tập: kiểm tra năng lực, lộ trình ôn tập và hỏi đáp Lịch sử.',
                'Tin nhắn: đọc, trả lời thư của thầy cô và gửi thư cho thầy cô cùng trường.',
                'Hồ sơ: thông tin tài khoản, chuỗi ngày học, danh hiệu, huy hiệu và kho đồ của em.',
                'Trợ giúp: hướng dẫn, câu hỏi thường gặp và gửi yêu cầu hỗ trợ kèm ảnh chụp màn hình.',
              ],
              'Chuông ở đầu trang báo thông báo của nhà trường, tin nhắn mới, lời mời thách đấu, thành tích mới và trả lời yêu cầu hỗ trợ.',
            ],
          },
          {
            id: 'hanh-trinh',
            q: 'Một chặng học gồm những bước nào?',
            a: [
              'Mỗi chặng có bốn bước:',
              [
                'Nghe kể chuyện: Rồng Con kể câu chuyện của chặng bằng tranh, có giọng đọc, bật được toàn màn hình. Câu hỏi hiện ngay trong video; chọn sai thì video tua lại đoạn có đáp án để em nghe lại rồi chọn lại. Cuối video em xếp các sự kiện theo đúng thứ tự, rồi cùng Rồng Con câu cá 3 lượt để được 3 vật phẩm hỗ trợ, cất vào Kho đồ.',
                'Học thẻ kiến thức: làm bài quiz tổng 15 phút gồm câu điền của các thẻ kiến thức và câu hỏi của chặng; đúng từ 6 câu là qua. Em làm tối đa 3 lượt, lấy điểm cao nhất; trả lời sai thì mất tim.',
                'Vào trận đánh: chọn vũ khí và trang phục (chưa có thì mua ngay tại chỗ bằng vàng) rồi đánh trận trên tranh của trận đó.',
                'Xem kết quả: điểm từng phần và cách tính, biểu đồ, điều em đã nắm (bấm thẻ kiến thức để đọc lại), điểm mạnh, điều cần ôn, nhận xét của trợ lý và so sánh với bài kiểm tra đầu vào ở Trợ lý học tập.',
              ],
              'Xong chặng này thì mở chặng tiếp theo. Dùng hết 3 lượt quiz thì em học lại bước 1 để có thêm 3 lượt. Hết tim thì em vẫn làm nốt bài đang làm; muốn làm bài mới, em xem lại video (mỗi câu trả lời đúng được 1 tim) hoặc mua “Hồi đầy tim” ở Cửa hàng.',
            ],
          },
          {
            id: 'vat-pham-ho-tro',
            q: 'Vật phẩm hỗ trợ trong bài quiz tổng dùng thế nào?',
            a: [
              'Khi làm bài quiz tổng, em dùng vật phẩm có trong Kho đồ cho câu đang làm:',
              [
                'Cuộn Sử Gợi Mở: mở mục tiêu bài học, nguồn sử liệu và đoạn bối cảnh của thẻ kiến thức liên quan.',
                'Nghe Lại Rồng Con: mở lại đoạn câu chuyện có kiến thức của câu hỏi, kèm giọng Rồng Con.',
                'Ngọc Bội Loại Trừ: gạch 1 phương án sai. Gợi ý 50/50: chỉ để lại 2 phương án, 1 đúng và 1 sai.',
                'Mốc Neo Sử Liệu: đặt sẵn đúng chỗ 1 sự kiện ở câu Xếp trình tự, hoặc nối sẵn 1 cặp đúng ở câu Ghép cặp.',
                'Hỏi Ý Kiến Quân Sĩ, Hỏi Rồng Con Đồng Hành, Hỏi Nhà Thông Thái: xem ý kiến tham khảo rồi em tự quyết; các ý kiến này có thể sai.',
                'Đồng Hồ Cát Ngưng Đọng: cộng thêm 1 phút cho bài. Cổ Vũ Hào Khí: nhân đôi điểm kinh nghiệm trong 15 phút khi làm quiz tổng và đánh trận.',
              ],
              'Vật phẩm mua bằng vàng ở mục Hỗ trợ của Cửa hàng, hoặc câu được ở bước 1, rồi nằm trong Kho đồ (ở Hồ sơ) cho lần sau.',
            ],
          },
          {
            id: 'diem-thuong',
            q: 'Điểm và vàng được tính thế nào?',
            a: ['Máy chủ chọn câu hỏi, chấm bài và cộng điểm, vàng. Em được cộng khi xong các bước của chặng, làm xong nhiệm vụ, mở hòm báu, lên cấp và thắng Thách đấu. Vàng dùng để mua đồ ở Cửa hàng hoặc ngay ở bảng chuẩn bị vào trận.'],
          },
          {
            id: 'nhac-hoc',
            q: 'Có nhắc em học mỗi ngày không?',
            a: ['Có. Em bấm nút Cài đặt cạnh chuông ở đầu trang, bật “Nhắc em học mỗi ngày”, chọn giờ nhắc và cách nhận (thông báo trên trang, email hoặc cả hai). Hệ thống chỉ nhắc khi hôm nay em chưa học bài nào. Em chưa bật mà đang có chuỗi từ 2 ngày học liên tiếp thì lúc 19 giờ hệ thống cũng nhắc để em giữ chuỗi.'],
          },
          {
            id: 'luu-tien-do',
            q: 'Tiến độ học có được lưu lại không?',
            a: ['Có. Tiến độ các chặng, điểm, vàng và vật phẩm lưu trên máy chủ theo tài khoản, nên em đăng nhập ở máy khác vẫn học tiếp được. Riêng mục tiêu và kết quả bài kiểm tra đầu vào, kiểm tra lại ở phần “Năng lực & Lộ trình ôn tập” của Trợ lý học tập chỉ lưu trên trình duyệt của máy em đang dùng.'],
          },
        ],
      },
      {
        id: 'hs-ai',
        label: 'Trợ lý học tập và ôn tập',
        items: [
          {
            id: 'quan-su-ai',
            q: 'Trợ lý học tập trả lời dựa trên gì?',
            home: true,
            a: ['Trợ lý học tập tìm trong kho sử liệu của đề tài trước, rồi mới viết câu trả lời. Trợ lý vẫn có thể sai, nên em hãy đối chiếu với sách giáo khoa.'],
          },
          {
            id: 'hoi-ai-gi',
            q: 'Em có thể hỏi Trợ lý học tập những gì?',
            a: ['Ở phần “Hỏi đáp & Lịch sử chat”, em hỏi về ba lần kháng chiến chống Nguyên – Mông, các danh tướng, trận đánh và sự kiện. Câu trả lời có trích nguồn từ kho tri thức của đề tài, và cuộc trò chuyện được lưu để em xem lại. Câu hỏi ngoài bài học thì trợ lý báo “Ngoài phạm vi”. Thấy câu trả lời chưa đúng, em bấm “Câu trả lời chưa chính xác?” để báo. Trợ lý học tập không thay thế sách giáo khoa và lời giảng của thầy cô.'],
          },
          {
            id: 'on-diem-yeu',
            q: 'Hệ thống biết em còn yếu ở đâu bằng cách nào?',
            a: [
              'Mỗi lần em trả lời, máy chủ ghi lại câu đúng, câu sai và ước tính mức nắm vững từng phần (mô hình Bayesian Knowledge Tracing, viết tắt là BKT).',
              'Ở phần “Năng lực & Lộ trình ôn tập” của Trợ lý học tập, em chọn mục tiêu rồi làm bài kiểm tra đầu vào 9 câu. Trợ lý xếp phần em còn yếu lên học trước; học xong, em làm bài kiểm tra lại (9 câu mới) để so trước – sau trên biểu đồ.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'giao-vien',
    title: 'Dành cho giáo viên',
    categories: [
      {
        id: 'gv-lop',
        label: 'Lớp học',
        items: [
          {
            id: 'mo-lop',
            q: 'Ai tạo lớp và phân công giáo viên?',
            a: ['Quản trị viên của trường tạo lớp, phân công giáo viên theo từng học kỳ và xếp học sinh vào lớp. Giáo viên đăng nhập là thấy các lớp mình phụ trách ở mục Lớp học.'],
          },
          {
            id: 'hs-vao-lop',
            q: 'Học sinh vào lớp bằng cách nào?',
            a: ['Mỗi lớp có mã tham gia bắt đầu bằng DongA, hiện khi thầy cô bấm “Xem lớp” (có nút Sao chép mã và Cập nhật mã). Thầy cô gửi mã cho học sinh trong mục Tin nhắn hoặc đọc trên lớp. Học sinh mở mục Khóa học, chọn lớp và nhập mã, hoặc bấm nút vào lớp ngay trong tin nhắn. Học sinh đã được nhà trường xếp lớp thì vào học ngay.'],
          },
        ],
      },
      {
        id: 'gv-thi-dau',
        label: 'Theo dõi, thi đấu và soạn đề',
        items: [
          {
            id: 'theo-doi',
            q: 'Giáo viên theo dõi được những gì?',
            a: [
              'Mục Thống kê lớp cho xem mọi lớp đang phụ trách hoặc từng lớp, theo khoảng ngày chọn trên lịch:',
              [
                'sĩ số, số em học hôm nay và trong 7 ngày qua (bấm để xem tên);',
                'biểu đồ học sinh vào học, nhịp học tập và số câu hỏi gửi Trợ lý học tập;',
                'tiến độ Hành trình, điểm quiz tổng và các em cần chú ý;',
                'danh sách học sinh: bấm tên để xem hồ sơ học tập và gửi thư nhận xét qua email.',
              ],
              'Báo cáo của lớp tải về dạng PDF. Mỗi phòng thi đấu trực tiếp có báo cáo riêng.',
            ],
          },
          {
            id: 'thi-dau',
            q: 'Thi đấu cả lớp diễn ra thế nào?',
            a: [
              'Giáo viên bấm “Tổ chức thi” ở một bộ đề trong Thư viện học liệu, hoặc vào mục Thi đấu trực tiếp, chọn lớp và bộ đề rồi tạo phòng; hệ thống sinh mã PIN 6 số để chiếu lên lớp. Học sinh của lớp mở mục Thách đấu, nhập mã PIN để vào phòng.',
              'Trả lời đúng và nhanh thì được nhiều điểm. Học sinh mất mạng giữa trận thì nhập lại mã PIN để vào lại đúng phòng. Sau trận, học sinh xem lại từng câu ở mục Thách đấu; giáo viên xem báo cáo của phòng và tải về file Excel hoặc PDF.',
            ],
          },
          {
            id: 'soan-de',
            q: 'Giáo viên soạn bộ đề như thế nào?',
            a: ['Trong Thư viện học liệu, giáo viên bấm “Tạo đề” để tự soạn từng câu, hoặc “Tải lên” file Word, PDF, Excel để hệ thống tự đọc câu hỏi và đáp án rồi sửa lại. Bộ đề xếp được vào thư mục, nhân bản, trộn thành các mã đề 101 – 104 và xuất file Word để in.'],
          },
          {
            id: 'tin-nhan-gv',
            q: 'Mục Tin nhắn dùng để làm gì?',
            a: ['Giáo viên gửi thư cho quản trị viên, giáo viên và học sinh cùng trường, có thể kèm mã tham gia lớp, xem ai đã đọc và trả lời thư. Học sinh cũng gửi được thư cho thầy cô cùng trường.'],
          },
        ],
      },
    ],
  },
  {
    id: 'nha-truong',
    title: 'Dành cho nhà trường',
    categories: [
      {
        id: 'nt-tai-khoan',
        label: 'Cấp tài khoản',
        items: [
          {
            id: 'cap-hang-loat',
            q: 'Cấp tài khoản hàng loạt như thế nào?',
            a: [
              'Quản trị trường vào mục Quản lý → Giáo viên hoặc Học sinh, chọn năm học và học kỳ, tải file Excel mẫu, điền danh sách rồi nhập lại. Hệ thống tạo tài khoản theo quy ước và gửi thông tin đăng nhập qua email.',
              'Mẫu có bảy cột: số thứ tự, mã, họ và tên, giới tính, số điện thoại, email và ngày sinh. Họ tên, số điện thoại, email và ngày sinh là bắt buộc.',
            ],
          },
          {
            id: 'gioi-han-file',
            q: 'File nhập cần đáp ứng điều kiện nào?',
            a: [
              'Chỉ nhận file mẫu tải từ đúng trang của trường, giữ nguyên tên file, tối đa 2 MB và 1.000 dòng.',
              'File khác tên file mẫu, file của trường khác, file ghi năm học hoặc học kỳ khác với lựa chọn trên trang, hoặc file thiếu cột bắt buộc sẽ bị từ chối.',
            ],
          },
          {
            id: 'dong-thieu',
            q: 'Dòng thiếu thông tin thì xử lý ra sao?',
            a: ['Trước khi lưu, hệ thống kiểm tra từng dòng và ghi rõ lỗi. Dòng thiếu hoặc sai thông tin không được tạo tài khoản; sửa lại trong file rồi nhập lại.'],
          },
          {
            id: 'xoa-nham',
            q: 'Xóa nhầm tài khoản có khôi phục được không?',
            a: ['Trên trang web chưa có nút khôi phục, nên hãy khóa tài khoản (gạt nút ở cột Trạng thái) thay vì xóa. Quản trị trường chỉ xóa được tài khoản chưa phát sinh dữ liệu: chưa từng đăng nhập, chưa có dữ liệu học và, với giáo viên, chưa được phân công lớp; tài khoản khác thì trang ghi rõ lý do không xóa được. Bản dữ liệu đã xóa được giữ riêng một năm để kiểm tra rồi tự xóa.'],
          },
          {
            id: 'cap-lai-mat-khau',
            q: 'Giáo viên, học sinh quên mật khẩu thì nhà trường giúp thế nào?',
            a: ['Ở mục Quản lý → Mật khẩu tài khoản, quản trị trường xem được mật khẩu tạm khi người dùng chưa đổi, hoặc bấm “Cấp lại” để đặt lại mật khẩu theo quy ước và gửi qua email. Mật khẩu người dùng tự đặt thì không ai xem được. Người đã bật xác thực hai lớp mà mất cả điện thoại lẫn mã dự phòng thì quản trị trường mở tài khoản đó ở mục Giáo viên hoặc Học sinh và bấm “Tắt xác thực hai lớp”.'],
          },
        ],
      },
      {
        id: 'nt-thong-bao',
        label: 'Thông báo và thống kê',
        items: [
          {
            id: 'gui-thong-bao',
            q: 'Nhà trường gửi thông báo thế nào?',
            a: ['Mục Thông báo giống một hộp thư: chọn người nhận (cả trường, theo khối hoặc theo lớp và vai trò), viết tiêu đề, nội dung rồi bấm “Gửi”, hoặc “Hẹn giờ gửi” theo giờ Việt Nam. Thông báo đã hẹn giờ có thể gửi ngay, đổi giờ, sửa hoặc hủy; thông báo đã gửi có thể sửa hoặc thu hồi. Người nhận thấy thông báo ở chuông trên đầu trang.'],
          },
          {
            id: 'thong-ke-truong',
            q: 'Nhà trường xem được những thống kê nào?',
            a: ['Mục Thống kê trường có bốn phần: Tổng quan, Lớp và học sinh, Kết quả, Sử dụng và Trợ lý học tập, tính theo khoảng ngày chọn trên lịch; báo cáo tải về dạng PDF. Mục Nhật ký ghi lại các thao tác và lần đăng nhập của người dùng trong trường.'],
          },
        ],
      },
      {
        id: 'nt-bao-mat',
        label: 'Dữ liệu và bảo mật',
        items: [
          {
            id: 'tach-du-lieu',
            q: 'Dữ liệu của trường có được tách riêng không?',
            home: true,
            a: ['Có. Mỗi trường chỉ thấy dữ liệu của mình, được phân quyền ngay ở tầng cơ sở dữ liệu.'],
          },
          {
            id: 'bao-ve-mat-khau',
            q: 'Mật khẩu được bảo vệ ra sao?',
            a: [
              'Giống Facebook, Đông A chỉ lưu mật khẩu dưới dạng băm một chiều (bcrypt): không ai xem được mật khẩu em tự đặt, kể cả thầy cô và quản trị.',
              'Mật khẩu tạm nhà trường cấp thì quản trị trường và quản trị tổng xem được để đưa em, cho tới khi em đặt mật khẩu mới.',
            ],
          },
          {
            id: 'phien-dang-nhap',
            q: 'Phiên đăng nhập kéo dài bao lâu?',
            a: ['Em được giữ đăng nhập 30 ngày trên máy đang dùng, mỗi tab giữ phiên riêng. Đăng xuất ở một tab thì các tab khác đang mở vẫn giữ đăng nhập; đăng xuất ở tab cuối cùng thì phiên hết hiệu lực. Đổi mật khẩu hoặc tài khoản bị khóa thì mọi phiên hết hiệu lực ngay. Dùng máy chung thì nhớ đăng xuất ở mọi tab.'],
          },
        ],
      },
    ],
  },
];

/** Thứ tự các câu hiện ở khối rút gọn ở trang chủ; câu trả lời lấy đoạn văn của mục tương ứng */
const HOME_ORDER = ['dong-a-la-gi', 'lam-sao-co-tai-khoan', 'nguon-lich-su', 'quan-su-ai', 'thiet-bi', 'tach-du-lieu'];

const ALL_ITEMS = FAQ_GROUPS.flatMap((g) => g.categories.flatMap((c) => c.items));

export const FAQ_HOME: Array<{ q: string; a: string }> = HOME_ORDER.map((id) => {
  const item = ALL_ITEMS.find((i) => i.id === id && i.home);
  if (!item) throw new Error(`FAQ trang chủ thiếu mục ${id}`);
  return { q: item.q, a: item.a.filter((p): p is string => typeof p === 'string').join(' ') };
});

/** Mọi danh mục theo thứ tự trên trang, kèm nhóm của nó */
export const FAQ_CATEGORIES = FAQ_GROUPS.flatMap((g) => g.categories.map((c) => ({ ...c, groupId: g.id, groupTitle: g.title })));
