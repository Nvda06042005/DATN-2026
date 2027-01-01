/**
 * Nội dung trang "Điều khoản sử dụng" (/dieu-khoan-su-dung): điều khoản và chính sách quyền riêng tư của Đông A, cùng dạng dữ liệu với constants/faq.ts
 * (nhóm → mục → các câu; chuỗi là một đoạn văn, mảng chuỗi là danh sách gạch đầu dòng).
 * Chỉ ghi điều có thật trong ứng dụng (xem README.md, AGENTS.md và mã backend); khi thay đổi cách thu thập hay xử lý dữ liệu thì sửa lại đây
 * và cập nhật TERMS_UPDATED. Đây là văn bản mô tả của đề tài, không phải tư vấn pháp lý.
 */
import type { FaqGroup } from '@/constants/faq';

export const TERMS_UPDATED = '08/12/2026';

export const TERMS_GROUPS: FaqGroup[] = [
  {
    id: 'dieu-khoan',
    title: 'Điều khoản sử dụng',
    categories: [
      {
        id: 'dk-gioi-thieu',
        label: 'Giới thiệu chung',
        items: [
          {
            id: 'ap-dung',
            q: 'Điều khoản này áp dụng cho ai?',
            a: [
              'Điều khoản áp dụng cho học sinh, giáo viên và quản trị viên nhà trường sử dụng Đông A: trang web học Lịch sử theo kiểu trò chơi về ba lần kháng chiến chống Nguyên – Mông thời Trần, thuộc đề tài khóa luận tốt nghiệp và dùng cho mục đích học tập, nghiên cứu.',
              'Khi đăng nhập và sử dụng Đông A, người dùng đồng ý với các điều khoản dưới đây.',
            ],
          },
          {
            id: 'thay-doi',
            q: 'Điều khoản có thay đổi không?',
            a: ['Điều khoản có thể thay đổi khi ứng dụng được cập nhật. Phiên bản mới nhất luôn được đăng tại trang này, kèm ngày cập nhật lần cuối.'],
          },
        ],
      },
      {
        id: 'dk-tai-khoan',
        label: 'Tài khoản và mật khẩu',
        items: [
          {
            id: 'ai-duoc-cap',
            q: 'Ai được cấp tài khoản?',
            a: ['Tài khoản do nhà trường cấp cho giáo viên và học sinh (khối 6 – 9); người dùng không tự đăng ký. Mỗi tài khoản gắn với một trường và một vai trò: học sinh, giáo viên hoặc quản trị viên.'],
          },
          {
            id: 'giu-mat-khau',
            q: 'Người dùng cần giữ mật khẩu như thế nào?',
            a: [
              'Mật khẩu ban đầu được gửi qua email. Nên đặt mật khẩu riêng ngay ở lần đăng nhập đầu tiên; nếu bấm "Hủy" để bỏ qua thì đổi sau ở mục "Đổi mật khẩu". Người dùng cần:',
              [
                'giữ bí mật mật khẩu, không chia sẻ cho người khác;',
                'không dùng tài khoản của người khác;',
                'không dùng lại mật khẩu của email, mạng xã hội hay tài khoản khác;',
                'đổi mật khẩu ngay, hoặc báo quản trị viên của trường, nếu nghi ngờ mật khẩu bị lộ.',
              ],
            ],
          },
          {
            id: 'khoa-xoa',
            q: 'Khi nào tài khoản bị khóa hoặc xóa?',
            a: [
              'Nhập sai mật khẩu 5 lần liên tiếp thì tài khoản bị khóa tạm 15 phút. Quản trị viên của trường có thể khóa tài khoản khi cần, và xóa tài khoản chưa có dữ liệu học; quản trị tổng xóa được mọi tài khoản.',
              'Trên trang web chưa có chức năng khôi phục tài khoản đã xóa.',
            ],
          },
        ],
      },
      {
        id: 'dk-quy-tac',
        label: 'Quy tắc sử dụng',
        items: [
          {
            id: 'su-dung-dung',
            q: 'Người dùng nên sử dụng Đông A như thế nào?',
            a: [
              'Đông A dành cho việc học và dạy Lịch sử. Người dùng không được:',
              [
                'cố tình truy cập trái phép, thăm dò lỗ hổng hoặc làm quá tải hệ thống;',
                'dùng công cụ tự động hoặc khai thác lỗi để tăng điểm, vàng hay thứ hạng;',
                'nhập nội dung xúc phạm hoặc thông tin cá nhân của người khác vào ô hỏi và các ô nhập khác.',
              ],
            ],
          },
          {
            id: 'vi-pham',
            q: 'Điều gì xảy ra nếu vi phạm?',
            a: ['Quản trị viên của trường có thể khóa tài khoản vi phạm.'],
          },
        ],
      },
      {
        id: 'dk-noi-dung',
        label: 'Nội dung và Trợ lý học tập',
        items: [
          {
            id: 'noi-dung-lich-su',
            q: 'Nội dung lịch sử có hoàn toàn chính xác không?',
            a: [
              'Nội dung viết theo Đại Việt sử ký toàn thư và Wikipedia tiếng Việt (bài “Chiến tranh Nguyên Mông – Đại Việt” và ba bài chi tiết lần 1, 2, 3); số quân là ước tính, các nguồn chép khác nhau. Trận đánh trong trò chơi được đơn giản hóa để dễ chơi.',
              'Nội dung có thể còn sai sót. Khi cần chắc chắn, hãy đối chiếu với sách giáo khoa và lời giảng của thầy cô.',
            ],
          },
          {
            id: 'tin-cay-ai',
            q: 'Câu trả lời của Trợ lý học tập có đáng tin không?',
            a: ['Trợ lý học tập trả lời dựa trên kho kiến thức của đề tài nhưng vẫn có thể thiếu hoặc sai. Câu trả lời chỉ để tham khảo, không thay thế sách giáo khoa và lời giảng của thầy cô; giáo viên nên đọc lại câu hỏi do AI soạn trước khi dùng trong lớp.'],
          },
          {
            id: 'hinh-anh',
            q: 'Hình ảnh và bản đồ lấy từ đâu?',
            a: ['Hình nhân vật và tranh trận đánh là tranh minh họa, không phải chân dung hay hình ảnh thật thời Trần. Bản đồ gốc ba cuộc kháng chiến của tác giả Lưu Ly thuộc phạm vi công cộng. Tác giả, nguồn và giấy phép ghi ở trang “Thông tin hình ảnh”, mở từ cuối trang.'],
          },
          {
            id: 'gian-doan',
            q: 'Dịch vụ có thể bị gián đoạn không?',
            a: ['Có. Dịch vụ có thể chậm hoặc tạm ngừng khi bảo trì, cập nhật hoặc quá tải. Tiến độ đã lưu trên máy chủ không bị mất khi em đăng nhập lại.'],
          },
        ],
      },
    ],
  },
  {
    id: 'bao-mat',
    title: 'Quyền riêng tư và bảo mật',
    categories: [
      {
        id: 'bm-thu-thap',
        label: 'Thông tin được thu thập',
        items: [
          {
            id: 'thu-thap',
            q: 'Đông A thu thập những thông tin nào?',
            a: [
              'Đông A lưu những thông tin sau để phục vụ việc học và quản lý lớp:',
              [
                'Thông tin tài khoản do nhà trường cung cấp: họ tên, ngày sinh, giới tính, số điện thoại, email, mã học sinh hoặc giáo viên, trường, lớp, năm học và vai trò; thêm ảnh đại diện nếu người dùng tải lên.',
                'Dữ liệu học tập: tiến độ các chặng, câu trả lời, điểm, vàng, vật phẩm và mức nắm vững từng phần kiến thức.',
                'Dữ liệu lớp học: lớp tham gia, tin nhắn, bài thi và kết quả thi đấu.',
                'Nội dung trò chuyện với Trợ lý học tập.',
                'Nhật ký đăng nhập (thời gian, địa chỉ IP, loại thiết bị) và nhật ký thao tác, để bảo vệ tài khoản.',
              ],
            ],
          },
        ],
      },
      {
        id: 'bm-muc-dich',
        label: 'Mục đích sử dụng',
        items: [
          {
            id: 'muc-dich',
            q: 'Thông tin được dùng để làm gì?',
            a: [
              [
                'Tạo và quản lý tài khoản, gửi thông tin đăng nhập và mã xác thực qua email.',
                'Lưu tiến độ, chấm điểm, gợi ý ôn lại phần còn yếu.',
                'Giúp giáo viên theo dõi tiến độ và mức nắm vững của lớp mình.',
              ],
            ],
          },
          {
            id: 'ai-xem',
            q: 'Ai xem được dữ liệu của em?',
            a: [
              [
                'Chính em: thấy dữ liệu học tập của mình.',
                'Giáo viên: thấy tiến độ và mức nắm vững của học sinh trong lớp mình.',
                'Quản trị viên trường: thấy dữ liệu của trường mình.',
                'Quản trị tổng: thấy dữ liệu toàn hệ thống để vận hành, trừ mật khẩu.',
              ],
              'Người dùng của một trường không thấy dữ liệu của trường khác.',
            ],
          },
        ],
      },
      {
        id: 'bm-bao-ve',
        label: 'Bảo vệ dữ liệu',
        items: [
          {
            id: 'bao-ve',
            q: 'Dữ liệu được bảo vệ như thế nào?',
            a: [
              [
                'Mật khẩu chỉ lưu dạng băm một chiều (bcrypt), không ai xem được, kể cả quản trị. Riêng mật khẩu tạm nhà trường cấp được lưu mã hóa (AES-256-GCM) để quản trị trường đưa cho người dùng, và tự xóa khi người dùng đặt mật khẩu mới ở lần đăng nhập đầu.',
                'Dữ liệu được tách theo trường bằng phân quyền ngay ở tầng cơ sở dữ liệu (Row-Level Security).',
                'Nội dung thư thông tin đăng nhập được mã hóa khi chờ gửi và xóa sau khi gửi.',
                'Phiên đăng nhập kéo dài 30 ngày, và mất hiệu lực ngay khi đăng xuất, đổi mật khẩu hoặc tài khoản bị khóa, bị xóa.',
              ],
            ],
          },
        ],
      },
      {
        id: 'bm-ben-thu-ba',
        label: 'Dịch vụ bên thứ ba',
        items: [
          {
            id: 'ai-ben-ngoai',
            q: 'Trợ lý học tập có gửi dữ liệu ra ngoài không?',
            a: [
              'Câu trả lời thường được viết ngay trên máy chủ của Đông A. Khi quản trị tổng kết nối thêm một dịch vụ mô hình ngôn ngữ bên ngoài, nội dung trò chuyện và phần sử liệu liên quan được gửi tới dịch vụ đó để viết câu trả lời.',
              'Vì vậy em không nên nhập họ tên, số điện thoại, địa chỉ hay thông tin cá nhân khác vào ô hỏi.',
            ],
          },
          {
            id: 'ha-tang',
            q: 'Đông A chạy trên những dịch vụ nào?',
            a: ['Giao diện web chạy trên Vercel, máy chủ trên Render và cơ sở dữ liệu PostgreSQL trên Supabase. Thông tin đăng nhập và mã xác thực được gửi qua dịch vụ email của Google. Nút “Đăng nhập bằng Google” do Google cung cấp.'],
          },
        ],
      },
      {
        id: 'bm-quyen',
        label: 'Quyền của người dùng',
        items: [
          {
            id: 'sua-xoa',
            q: 'Em muốn sửa hoặc xóa thông tin thì làm sao?',
            a: ['Hãy nhờ quản trị viên của trường: họ sửa được thông tin, đặt lại mật khẩu, khóa tài khoản và chuyển yêu cầu xóa tới quản trị tổng. Khi tài khoản bị xóa, tiến độ học và kết quả thi đấu của tài khoản đó cũng bị xóa.'],
          },
          {
            id: 'luu-tru',
            q: 'Dữ liệu được giữ bao lâu?',
            a: ['Dữ liệu được giữ khi tài khoản còn trên hệ thống. Dữ liệu đã xóa được giữ riêng một năm để kiểm tra (không gồm mật khẩu), chỉ chủ dự án xem được, rồi tự xóa.'],
          },
        ],
      },
    ],
  },
];

/** Mọi danh mục theo thứ tự trên trang, kèm nhóm của nó */
export const TERMS_CATEGORIES = TERMS_GROUPS.flatMap((g) => g.categories.map((c) => ({ ...c, groupId: g.id, groupTitle: g.title })));
