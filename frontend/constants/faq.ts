/**
 * Câu hỏi thường gặp của Đông A: nguồn dữ liệu chung cho khối "Câu hỏi thường gặp" ở trang chủ (các mục có `home`) và trang đầy đủ /cau-hoi-thuong-gap.
 * Chỉ ghi điều có thật trong ứng dụng (xem README.md, AGENTS.md); phần lịch sử viết theo Wikipedia tiếng Việt.
 * Đoạn trả lời: chuỗi là một đoạn văn, mảng chuỗi là danh sách gạch đầu dòng.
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
            a: ['Đông A là trang web học Lịch sử theo kiểu trò chơi, kể về ba lần kháng chiến chống quân Nguyên – Mông thời Trần (1258, 1285 và 1287 – 1288). Học sinh đi qua 13 chặng trên bản đồ: nghe kể chuyện, học thẻ kiến thức, trả lời câu hỏi rồi vào trận đánh. Đây là đề tài khóa luận tốt nghiệp.'],
          },
          {
            id: 'danh-cho-ai',
            q: 'Đông A dành cho ai?',
            a: [
              'Đông A có ba nhóm người dùng:',
              [
                'Học sinh: học theo từng chặng, hỏi Trợ lý học tập và thách đấu với bạn cùng lớp.',
                'Giáo viên: xem tiến độ các lớp phụ trách, soạn câu hỏi, đề thi và mở phòng thi đấu bằng mã PIN.',
                'Nhà trường: cấp tài khoản bằng file Excel mẫu, tạo lớp, phân công giáo viên và xem thống kê.',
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
            a: ['Nội dung viết theo Đại Việt sử ký toàn thư và Wikipedia tiếng Việt (bài “Chiến tranh Nguyên Mông – Đại Việt” và ba bài chi tiết lần 1, 2, 3). Câu chuyện, thẻ kiến thức và thẻ nhân vật đều ghi nguồn ở cuối.'],
          },
          {
            id: 'chuyen-truyen-mieng',
            q: 'Làm sao biết đâu là chính sử, đâu là chuyện truyền miệng?',
            a: ['Chuyện dân gian truyền miệng được kể bằng chữ “tương truyền” hoặc ghi là giai thoại, ví dụ chuyện chàng trai đan sọt Phạm Ngũ Lão. Phần còn lại theo sử sách, có nguồn để em mở ra đọc thêm.'],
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
            a: ['Tài khoản do nhà trường cấp, không tự đăng ký. Tên đăng nhập và mật khẩu ban đầu được gửi qua email; lần đăng nhập đầu tiên, hệ thống mời em đặt mật khẩu riêng (bấm "Hủy" thì em đổi sau ở mục "Đổi mật khẩu").'],
          },
          {
            id: 'dang-nhap-o-dau',
            q: 'Đăng nhập ở đâu?',
            a: ['Bấm “Vào học” ở trang chủ, chọn vai trò Học sinh, Giáo viên hoặc Quản trị trường rồi nhập tài khoản được cấp. Trường có đường dẫn riêng thì em đăng nhập ngay ở đường dẫn đó.'],
          },
          {
            id: 'quen-mat-khau',
            q: 'Quên mật khẩu thì làm thế nào?',
            a: ['Bấm “Quên mật khẩu?” ở trang đăng nhập, nhập tên đăng nhập hoặc email. Em nhận mã 6 chữ số qua email (dùng trong 5 phút), nhập mã rồi đặt mật khẩu mới. Không mở được email thì nhờ quản trị viên của trường cấp mật khẩu tạm mới. Không ai xem lại được mật khẩu cũ của em, kể cả nhà trường.'],
          },
          {
            id: 'khoa-dang-nhap',
            q: 'Vì sao đăng nhập bị khóa một lúc?',
            a: ['Nhập sai mật khẩu 5 lần liên tiếp thì tài khoản bị khóa tạm 15 phút để chống dò mật khẩu. Em chờ hết thời gian rồi thử lại, hoặc dùng “Quên mật khẩu?”.'],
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
                'Khóa học: 13 chặng trên bản đồ, nhiệm vụ, bộ thẻ nhân vật và tin nhắn của thầy cô.',
                'Thách đấu: thi trả lời câu hỏi với bạn cùng lớp, hoặc nhập mã PIN để thi cùng cả lớp.',
                'Cửa hàng: dùng vàng kiếm được khi học để đổi trang phục, vũ khí, khung ảnh và vật phẩm hỗ trợ.',
                'Trợ lý học tập: hỏi đáp Lịch sử, lộ trình ôn tập và trò chuyện với danh tướng.',
                'Hồ sơ: chuỗi ngày học, danh hiệu, huy hiệu và kho đồ của em.',
              ],
            ],
          },
          {
            id: 'hanh-trinh',
            q: 'Một chặng học gồm những bước nào?',
            a: [
              'Mỗi chặng có bốn bước:',
              [
                'Nghe kể chuyện: Rồng Con kể lại trận đánh bằng tranh, có giọng đọc. Câu hỏi hiện ngay trong video; chọn sai thì video tua lại đoạn có đáp án để em nghe lại rồi chọn lại. Cuối video em xếp các sự kiện theo đúng thứ tự.',
                'Học thẻ kiến thức: đọc thẻ rồi điền chỗ trống, sau đó làm bài quiz tổng 15 phút (trả lời sai thì mất tim).',
                'Vào trận đánh: đánh trận ngay trên tranh của trận đó.',
                'Xem kết quả: điểm từng phần và cách tính, biểu đồ, điều em đã nắm, điều cần ôn và nhận xét của trợ lý.',
              ],
              'Xong chặng này thì mở chặng tiếp theo.',
            ],
          },
          {
            id: 'diem-thuong',
            q: 'Điểm và vàng được tính thế nào?',
            a: ['Máy chủ chọn câu hỏi, chấm bài và cộng điểm, vàng. Em được cộng khi học xong các bước của chặng, làm xong nhiệm vụ, mở hòm báu và thi Thách đấu.'],
          },
          {
            id: 'luu-tien-do',
            q: 'Tiến độ học có được lưu lại không?',
            a: ['Có. Tiến độ lưu trên máy chủ theo tài khoản, nên em đăng nhập ở máy khác vẫn học tiếp được.'],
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
            a: ['Em hỏi về ba lần kháng chiến chống Nguyên – Mông, các danh tướng, trận đánh và sự kiện; câu trả lời có trích nguồn từ kho tri thức của đề tài. Trợ lý học tập không thay thế sách giáo khoa và lời giảng của thầy cô.'],
          },
          {
            id: 'on-diem-yeu',
            q: 'Hệ thống biết em còn yếu ở đâu bằng cách nào?',
            a: ['Mỗi lần em trả lời, máy chủ ghi lại câu đúng, câu sai và ước tính mức nắm vững từng phần (mô hình Bayesian Knowledge Tracing, viết tắt là BKT). Mục Trợ lý học tập dựa vào đó để gợi ý phần nên ôn.'],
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
            a: ['Quản trị viên của trường tạo lớp, phân công giáo viên theo từng học kỳ và xếp học sinh vào lớp. Giáo viên đăng nhập là thấy các lớp mình phụ trách.'],
          },
          {
            id: 'hs-vao-lop',
            q: 'Học sinh vào lớp bằng cách nào?',
            a: ['Thầy cô gửi mã tham gia lớp (bắt đầu bằng DongA) trong mục Tin nhắn hoặc đọc trên lớp. Học sinh mở mục Khóa học, chọn lớp và nhập mã. Học sinh đã được nhà trường xếp lớp thì vào học ngay.'],
          },
        ],
      },
      {
        id: 'gv-thi-dau',
        label: 'Theo dõi và thi đấu',
        items: [
          {
            id: 'theo-doi',
            q: 'Giáo viên theo dõi được những gì?',
            a: ['Tiến độ qua các chặng của từng lớp và từng em, câu hỏi nhiều em trả lời sai, kết quả các trận thi đấu và bài thi.'],
          },
          {
            id: 'thi-dau',
            q: 'Thi đấu cả lớp diễn ra thế nào?',
            a: [
              'Giáo viên tạo phòng, chọn lớp và câu hỏi; hệ thống sinh mã PIN 6 số để chiếu lên lớp. Học sinh của lớp mở mục Thách đấu, nhập mã PIN để vào phòng.',
              'Trả lời đúng và nhanh thì được nhiều điểm. Mất mạng giữa trận, em vào lại đúng phòng. Kết quả được lưu để cả lớp xem lại.',
            ],
          },
          {
            id: 'soan-de',
            q: 'Có thể nhờ AI soạn đề không?',
            a: ['Có. Giáo viên có thể nhờ AI soạn câu hỏi từ kho kiến thức của đề tài, rồi đọc lại và sửa trước khi dùng.'],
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
              'Quản trị trường vào mục Giáo viên hoặc Học sinh, tải file Excel mẫu, điền danh sách rồi nhập lại. Hệ thống tạo tài khoản và gửi thông tin đăng nhập qua email.',
              'Mẫu có bảy cột: số thứ tự, mã, họ và tên, giới tính, số điện thoại, email và ngày sinh. Họ tên, số điện thoại, email và ngày sinh là bắt buộc.',
            ],
          },
          {
            id: 'gioi-han-file',
            q: 'File nhập cần đáp ứng điều kiện nào?',
            a: [
              'Chỉ nhận file .xlsx tải từ đúng trang của trường, giữ nguyên tên file, tối đa 2 MB và 1.000 dòng, không có macro.',
              'File tự tạo, file của trường khác hoặc file bị đổi cột sẽ bị từ chối.',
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
            a: ['Trên trang web chưa có nút khôi phục, nên hãy khóa tài khoản thay vì xóa. Quản trị trường chỉ xóa được tài khoản chưa có dữ liệu học. Bản dữ liệu đã xóa được giữ riêng một năm để kiểm tra rồi tự xóa.'],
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
              'Mật khẩu tạm nhà trường cấp thì quản trị trường xem được để đưa em, cho tới khi em đặt mật khẩu mới.',
            ],
          },
          {
            id: 'phien-dang-nhap',
            q: 'Phiên đăng nhập kéo dài bao lâu?',
            a: ['Em được giữ đăng nhập 30 ngày trên máy đang dùng. Đăng xuất, đổi mật khẩu hoặc tài khoản bị khóa thì phiên hết hiệu lực ngay. Dùng máy chung thì nhớ đăng xuất.'],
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
