/**
 * Động cơ Đánh giá Năng lực (Pre-test / Post-test) & Lộ trình Bứt phá theo thứ tự Yếu → Mạnh.
 *
 * Vòng khép kín 4 bước:
 *   1. Chọn mục tiêu điểm số (7+ / 8+ / 9+)
 *   2. Làm bài đánh giá đầu vào nhanh (9 câu = 3 câu × 3 cuộc kháng chiến) → vẽ Spider Chart lớp 1
 *   3. AI tự sắp thứ tự ưu tiên Yếu → Mạnh (vd: Phần 3 → Phần 1 → Phần 2), nối thẳng sang bản đồ Chiến dịch
 *   4. Làm bài đánh giá đầu ra (9 câu bộ đề khác) → chồng lớp 2 lên Spider Chart để so sánh Trước – Sau
 *
 * Toàn bộ dữ kiện lịch sử đối chiếu theo SGK Lịch sử 7 (KNTT Bài 14) và bộ kiểm thử chuẩn trên nhánh main.
 */
import type { BktPillarItem, BktRecommendationsResponse } from '@/types/ai';
import type { SagaCampaign } from '@/types/saga';

export type GoalScore = 7 | 8 | 9;
export type CampaignNo = 1 | 2 | 3;
export type SkillAxis = 'nhan_vat_ke_sach' | 'moc_van_dung';
export type AssessmentPhase = 'pre' | 'post';

export interface GoalOption {
  score: GoalScore;
  badge: string;
  label: string;
  targetPct: number;
  summary: string;
}

export const GOAL_OPTIONS: readonly GoalOption[] = [
  {
    score: 7,
    badge: '7+',
    label: 'Nắm chắc cơ bản',
    targetPct: 70,
    summary: 'Nhớ vững mốc chính, nhân vật tiêu biểu và diễn biến 3 cuộc kháng chiến.',
  },
  {
    score: 8,
    badge: '8+',
    label: 'Khá giỏi ổn định',
    targetPct: 80,
    summary: 'Hiểu rõ nghệ thuật quân sự, biết so sánh kế sách giữa 3 lần kháng chiến.',
  },
  {
    score: 9,
    badge: '9+',
    label: 'Bứt phá xuất sắc',
    targetPct: 90,
    summary: 'Làm chủ toàn diện cả sự kiện, câu nói lịch sử và nguyên nhân thắng lợi.',
  },
];

export interface CampaignMeta {
  campaignNo: CampaignNo;
  pillarId: 'KHANG_CHIEN_1' | 'KHANG_CHIEN_2' | 'KHANG_CHIEN_3';
  shortLabel: string;
  axisLabel: string;
  title: string;
  years: string;
  sgkRef: string;
  tutorPrompt: string;
}

export const CAMPAIGN_META: Record<CampaignNo, CampaignMeta> = {
  1: {
    campaignNo: 1,
    pillarId: 'KHANG_CHIEN_1',
    shortLabel: 'Phần 1 (1258)',
    axisLabel: 'Phần 1\n(1258)',
    title: 'Kháng chiến chống Mông Cổ lần 1 (1258)',
    years: '1258',
    sgkRef: 'SGK Lịch sử 7 · Bài 14, Mục 1',
    tutorPrompt: 'Tóm tắt ngắn gọn 3 ý dễ nhớ nhất về cuộc kháng chiến chống Mông Cổ lần thứ nhất (1258): Bình Lệ Nguyên, Vườn không nhà trống và Đông Bộ Đầu.',
  },
  2: {
    campaignNo: 2,
    pillarId: 'KHANG_CHIEN_2',
    shortLabel: 'Phần 2 (1285)',
    axisLabel: 'Phần 2\n(1285)',
    title: 'Kháng chiến chống quân Nguyên lần 2 (1285)',
    years: '1285',
    sgkRef: 'SGK Lịch sử 7 · Bài 14, Mục 2',
    tutorPrompt: 'Tóm tắt ngắn gọn những điểm quan trọng nhất của cuộc kháng chiến chống quân Nguyên lần thứ hai (1285): Bình Than, Diên Hồng, Trần Bình Trọng và Hàm Tử – Chương Dương – Tây Kết.',
  },
  3: {
    campaignNo: 3,
    pillarId: 'KHANG_CHIEN_3',
    shortLabel: 'Phần 3 (1287–1288)',
    axisLabel: 'Phần 3\n(1287–88)',
    title: 'Kháng chiến chống quân Nguyên lần 3 (1287–1288)',
    years: '1287–1288',
    sgkRef: 'SGK Lịch sử 7 · Bài 14, Mục 3',
    tutorPrompt: 'Tóm tắt ngắn gọn những điểm trọng tâm của cuộc kháng chiến lần thứ ba (1287–1288): trận Vân Đồn đánh đoàn thuyền lương và chiến thắng Bạch Đằng (9/4/1288).',
  },
};

export interface DiagnosticQuestion {
  id: string;
  phase: AssessmentPhase;
  campaignNo: CampaignNo;
  skillAxis: SkillAxis;
  prompt: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

/**
 * Bộ đề Đánh giá ĐẦU VÀO (Pre-test): 9 câu (3 câu / cuộc kháng chiến),
 * phủ cân đối giữa "Nhân vật & Kế sách" (5 câu) và "Mốc sự kiện & Vận dụng" (4 câu).
 */
export const PRE_TEST_QUESTIONS: readonly DiagnosticQuestion[] = [
  // Phần 1 (1258)
  {
    id: 'pre-kc1-1',
    phase: 'pre',
    campaignNo: 1,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Trong cuộc kháng chiến lần thứ nhất (1258), triều đình nhà Trần đã dùng kế sách nào khiến quân Mông Cổ vào Thăng Long nhưng rơi vào cảnh thiếu lương thực trầm trọng?',
    options: [
      'Vườn không nhà trống (thanh dã)',
      'Đóng cọc gỗ trên sông Bạch Đằng',
      'Chia quân đánh úp thành Đại La',
      'Xây lũy đá dọc biên giới phía Bắc',
    ],
    answerIndex: 0,
    explanation: 'Quân dân nhà Trần chủ động sơ tán người và lương thực khỏi Thăng Long (vườn không nhà trống), làm giặc không cướp được lương và nhanh chóng kiệt sức.',
  },
  {
    id: 'pre-kc1-2',
    phase: 'pre',
    campaignNo: 1,
    skillAxis: 'moc_van_dung',
    prompt: 'Ngày 29/1/1258, quân Trần mở cuộc phản công lớn đánh tan quân Mông Cổ, buộc chúng phải tháo chạy khỏi Thăng Long tại địa danh nào?',
    options: [
      'Bến Chương Dương',
      'Đông Bộ Đầu',
      'Cửa Hàm Tử',
      'Bến Vân Đồn',
    ],
    answerIndex: 1,
    explanation: 'Ngày 29/1/1258, quân Trần tổng phản công đánh tan giặc tại Đông Bộ Đầu, kết thúc thắng lợi cuộc kháng chiến lần thứ nhất.',
  },
  {
    id: 'pre-kc1-3',
    phase: 'pre',
    campaignNo: 1,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Trước thế giặc Mông Cổ rất mạnh năm 1258, ai đã khẳng khái tâu với vua Trần Thái Tông: “Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo”?',
    options: [
      'Thái sư Trần Thủ Độ',
      'Hưng Đạo vương Trần Quốc Tuấn',
      'Chiêu Minh vương Trần Quang Khải',
      'Nhân Huệ vương Trần Khánh Dư',
    ],
    answerIndex: 0,
    explanation: 'Câu nói bất hủ của Thái sư Trần Thủ Độ thể hiện ý chí quyết tâm kháng chiến đến cùng của triều đình nhà Trần.',
  },

  // Phần 2 (1285)
  {
    id: 'pre-kc2-1',
    phase: 'pre',
    campaignNo: 2,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Đầu năm 1285, Thượng hoàng Trần Thánh Tông triệu tập Hội nghị Diên Hồng nhằm mục đích chính nào?',
    options: [
      'Phong thưởng các tướng sĩ sau chiến thắng',
      'Hỏi ý kiến các phụ lão cả nước nên hòa hay nên đánh',
      'Ký kết hòa ước tạm thời với nhà Nguyên',
      'Bàn kế đóng thuyền chiến ở vùng duyên hải',
    ],
    answerIndex: 1,
    explanation: 'Hội nghị Diên Hồng (đầu năm 1285) hỏi ý các bô lão cả nước nên đánh hay hòa; các phụ lão đồng thanh hô vang “Đánh!”, biểu thị khối đại đoàn kết toàn dân.',
  },
  {
    id: 'pre-kc2-2',
    phase: 'pre',
    campaignNo: 2,
    skillAxis: 'moc_van_dung',
    prompt: 'Trong cuộc tổng phản công tháng 5–6/1285, cặp chiến thắng vang dội nào đã mở đường cho quân Trần tiến vào giải phóng kinh thành Thăng Long?',
    options: [
      'Bình Lệ Nguyên và Quy Hóa',
      'Vân Đồn và Bạch Đằng',
      'Hàm Tử và Chương Dương',
      'Bình Than và Vạn Kiếp',
    ],
    answerIndex: 2,
    explanation: 'Tháng 5–6/1285, quân Trần thắng lớn ở Hàm Tử (Trần Nhật Duật) và Chương Dương (Trần Quang Khải), thừa thắng giải phóng Thăng Long.',
  },
  {
    id: 'pre-kc2-3',
    phase: 'pre',
    campaignNo: 2,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Khi bị quân Nguyên bắt và dụ hàng năm 1285, danh tướng Trần Bình Trọng đã hiên ngang đáp lại câu nói nào?',
    options: [
      'Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo',
      'Phá cường địch, báo hoàng ân',
      'Ta thà làm ma nước Nam, chứ không thèm làm vương đất Bắc',
      'Năm nay đánh giặc nhàn',
    ],
    answerIndex: 2,
    explanation: 'Theo Đại Việt sử ký toàn thư, Trần Bình Trọng khẳng khái đáp: “Ta thà làm ma nước Nam, chứ không thèm làm vương đất Bắc”.',
  },

  // Phần 3 (1287–1288)
  {
    id: 'pre-kc3-1',
    phase: 'pre',
    campaignNo: 3,
    skillAxis: 'moc_van_dung',
    prompt: 'Cuối tháng 12/1287 – đầu tháng 1/1288, Nhân Huệ vương Trần Khánh Dư đã lập chiến công quyết định nào làm quân Nguyên rơi vào thế khốn đốn?',
    options: [
      'Phục kích tiêu diệt đoàn thuyền lương của Trương Văn Hổ tại Vân Đồn',
      'Chặn đánh kỵ binh giặc ở Bình Lệ Nguyên',
      'Đánh chiếm bến Chương Dương giải phóng Thăng Long',
      'Tập kích doanh trại Toa Đô ở Tây Kết',
    ],
    answerIndex: 0,
    explanation: 'Trận Vân Đồn của Trần Khánh Dư phá hủy đoàn thuyền lương Trương Văn Hổ, chặt đứt nguồn tiếp tế khiến quân Nguyên mất sức chiến đấu.',
  },
  {
    id: 'pre-kc3-2',
    phase: 'pre',
    campaignNo: 3,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Trong trận quyết chiến trên sông Bạch Đằng (9/4/1288), Trần Quốc Tuấn đã kết hợp kế sách cắm cọc gỗ bịt sắt với yếu tố tự nhiên nào?',
    options: [
      'Sương mù dày đặc lúc rạng sáng',
      'Quy luật thủy triều lên – xuống của dòng sông',
      'Gió mùa đông bắc thổi ngược dòng',
      'Mưa lũ lớn từ thượng nguồn đổ về',
    ],
    answerIndex: 1,
    explanation: 'Quân Trần nhử chiến thuyền giặc vào bãi cọc khi nước triều lên, rồi phản công dồn địch vào bãi cọc nhọn khi nước triều rút xuống.',
  },
  {
    id: 'pre-kc3-3',
    phase: 'pre',
    campaignNo: 3,
    skillAxis: 'moc_van_dung',
    prompt: 'Kết quả lớn nhất của chiến thắng Bạch Đằng ngày 9/4/1288 là gì?',
    options: [
      'Mở đầu cho cuộc kháng chiến chống Mông Cổ lần thứ nhất',
      'Đánh tan đạo thủy quân Ô Mã Nhi, đập tan hoàn toàn mộng xâm lược của nhà Nguyên',
      'Giúp nhà Trần chiếm thêm nhiều vùng đất phía Nam',
      'Buộc quân Nguyên phải rút về đóng đồn tại Vạn Kiếp chờ viện binh',
    ],
    answerIndex: 1,
    explanation: 'Chiến thắng Bạch Đằng (9/4/1288) tiêu diệt đoàn thủy quân Ô Mã Nhi, kết thúc oanh liệt cả 3 lần kháng chiến chống quân Mông – Nguyên.',
  },
];

/**
 * Bộ đề Đánh giá ĐẦU RA (Post-test): 9 câu KHÁC HOÀN TOÀN bộ Pre-test
 * (vẫn 3 câu / cuộc kháng chiến, cân đối 5 câu Nhân vật & Kế sách + 4 câu Mốc & Vận dụng).
 */
export const POST_TEST_QUESTIONS: readonly DiagnosticQuestion[] = [
  // Phần 1 (1258)
  {
    id: 'post-kc1-1',
    phase: 'post',
    campaignNo: 1,
    skillAxis: 'moc_van_dung',
    prompt: 'Ai là tướng chỉ huy 3 vạn quân Mông Cổ tiến vào xâm lược Đại Việt trong cuộc kháng chiến lần thứ nhất (tháng 1/1258)?',
    options: [
      'Thoát Hoan',
      'Ngột Lương Hợp Thai',
      'Ô Mã Nhi',
      'Toa Đô',
    ],
    answerIndex: 1,
    explanation: 'Tháng 1/1258, tướng Mông Cổ Ngột Lương Hợp Thai chỉ huy 3 vạn quân theo đường sông Thao tiến vào xâm lược nước ta.',
  },
  {
    id: 'post-kc1-2',
    phase: 'post',
    campaignNo: 1,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Tại trận Bình Lệ Nguyên (17/1/1258), tướng nào đã dũng cảm lấy ván thuyền che tên cho vua Trần Thái Tông và khuyên vua rút lui bảo toàn lực lượng?',
    options: [
      'Lê Phụ Trần',
      'Trần Nhật Duật',
      'Phạm Ngũ Lão',
      'Yết Kiêu',
    ],
    answerIndex: 0,
    explanation: 'Tướng Lê Phụ Trần (Lê Tần) đã che tên hộ giá vua Trần Thái Tông và góp phần quan trọng giúp triều đình rút lui an toàn để tổ chức phản công.',
  },
  {
    id: 'post-kc1-3',
    phase: 'post',
    campaignNo: 1,
    skillAxis: 'moc_van_dung',
    prompt: 'Vì sao năm 1258 nhà Trần không cố thủ Thăng Long mà chủ động rút quân về vùng sông Thiên Mạc?',
    options: [
      'Vì Thăng Long không có thành lũy bảo vệ',
      'Để tránh thế giặc lúc mới sang đang mạnh, bảo toàn lực lượng và chờ thời cơ phản công',
      'Vì quân nhà Trần chưa nhận được viện binh từ phía Nam',
      'Để nhường kinh thành đổi lấy hòa bình tạm thời',
    ],
    answerIndex: 1,
    explanation: 'Chủ trương “lấy đoản binh thắng trường trận” — tránh đụng độ trực diện khi địch đang sung sức, bảo toàn lực lượng rồi phản công khi địch kiệt quệ.',
  },

  // Phần 2 (1285)
  {
    id: 'post-kc2-1',
    phase: 'post',
    campaignNo: 2,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Để khích lệ tinh thần chiến đấu của quân sĩ trước cuộc kháng chiến lần thứ hai (1285), Trần Quốc Tuấn đã soạn tác phẩm nổi tiếng nào?',
    options: [
      'Nam quốc sơn hà',
      'Hịch tướng sĩ',
      'Bình Ngô đại cáo',
      'Tụng giá hoàn kinh sư',
    ],
    answerIndex: 1,
    explanation: 'Hưng Đạo vương Trần Quốc Tuấn viết “Hịch tướng sĩ” nhằm khơi dậy lòng yêu nước, ý chí quyết chiến và rèn luyện kỷ luật quân đội.',
  },
  {
    id: 'post-kc2-2',
    phase: 'post',
    campaignNo: 2,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Thiếu niên anh hùng nào vì tuổi nhỏ không được dự Hội nghị Bình Than đã bóp nát quả cam, rồi tự lập đội quân giương cờ thêu 6 chữ vàng “Phá cường địch, báo hoàng ân”?',
    options: [
      'Hoài Văn hầu Trần Quốc Toản',
      'Chiêu Văn vương Trần Nhật Duật',
      'Bảo Nghĩa vương Trần Bình Trọng',
      'Tướng quân Nguyễn Khoái',
    ],
    answerIndex: 0,
    explanation: 'Hoài Văn hầu Trần Quốc Toản đã chiêu mộ hơn nghìn gia nô và thân thuộc, lập nhiều chiến công trong cuộc kháng chiến chống Nguyên lần thứ hai.',
  },
  {
    id: 'post-kc2-3',
    phase: 'post',
    campaignNo: 2,
    skillAxis: 'moc_van_dung',
    prompt: 'Sau thất bại ở Hàm Tử, Chương Dương và Tây Kết (tháng 6/1285), chủ tướng quân Nguyên là Thoát Hoan phải tháo chạy về nước trong tình cảnh nào?',
    options: [
      'Bị bắt sống ngay trên sông Bạch Đằng',
      'Chui vào ống đồng cho quân lính kéo chạy về nước',
      'Rút theo đường biển về Chiêm Thành',
      'Xin đầu hàng triều đình nhà Trần tại Thăng Long',
    ],
    answerIndex: 1,
    explanation: 'Khi quân Nguyên tan rã, Toa Đô bị tiêu diệt ở Tây Kết, còn Thoát Hoan phải chui vào ống đồng cho quân kéo chạy thoát thân qua Vạn Kiếp về nước.',
  },

  // Phần 3 (1287–1288)
  {
    id: 'post-kc3-1',
    phase: 'post',
    campaignNo: 3,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Khi vua Trần Nhân Tông hỏi tình hình giặc trước cuộc kháng chiến lần thứ ba (1287), Trần Quốc Tuấn đã nhận định tự tin như thế nào?',
    options: [
      'Giặc lần này đông hơn nên cần cầu hòa',
      'Thế giặc năm nay dễ phá (“Năm nay đánh giặc nhàn”)',
      'Chỉ nên giữ vững kinh thành Thăng Long',
      'Cần rút toàn bộ thủy quân ra biển Đông',
    ],
    answerIndex: 1,
    explanation: 'Trần Quốc Tuấn nắm rõ nhược điểm của giặc và sự trưởng thành của quân dân Đại Việt nên khẳng định “Năm nay đánh giặc nhàn”.',
  },
  {
    id: 'post-kc3-2',
    phase: 'post',
    campaignNo: 3,
    skillAxis: 'moc_van_dung',
    prompt: 'Điểm giống nhau nổi bật về chiến lược đánh địch giữa cuộc kháng chiến lần thứ ba (1287–1288) với hai lần trước là gì?',
    options: [
      'Đều đánh thắng ngay từ trận đầu ở biên giới',
      'Đều chủ động rút lui bảo toàn lực lượng, triệt nguồn lương địch rồi chọn thời cơ phản công quyết định',
      'Đều chỉ sử dụng thủy quân trên các cửa sông lớn',
      'Đều nhận viện trợ lương thực từ các nước láng giềng',
    ],
    answerIndex: 1,
    explanation: 'Cả 3 lần kháng chiến, nhà Trần đều vận dụng linh hoạt kế sách tránh thế mạnh ban đầu, đánh vào điểm yếu lương thực của giặc và tổ chức tổng phản công đúng thời cơ.',
  },
  {
    id: 'post-kc3-3',
    phase: 'post',
    campaignNo: 3,
    skillAxis: 'nhan_vat_ke_sach',
    prompt: 'Trong trận Bạch Đằng năm 1288, tướng nào đã chỉ huy đội quân Thánh Dực anh dũng chặn đánh, góp phần quyết định tiêu diệt đoàn thủy quân Ô Mã Nhi?',
    options: [
      'Nguyễn Khoái',
      'Lê Phụ Trần',
      'Trần Thủ Độ',
      'Trần Bình Trọng',
    ],
    answerIndex: 0,
    explanation: 'Tướng Nguyễn Khoái chỉ huy quân Thánh Dực phối hợp cùng các cánh quân nhà Trần đón đánh, góp công lớn làm nên đại thắng Bạch Đằng (9/4/1288).',
  },
];

export interface RadarPoint {
  key: string;
  label: string;
  value: number; // 0..100
}

export interface CampaignDiagnosticStat {
  campaignNo: CampaignNo;
  correct: number;
  total: number;
  percent: number; // 0..100
}

export interface DiagnosticAttempt {
  phase: AssessmentPhase;
  completedAt: string;
  answers: Record<string, number>; // questionId -> chosen option index
  correctCount: number;
  totalCount: number;
  score10: number; // 0..10, rounded to 1 decimal
  overallPct: number; // 0..100
  byCampaign: Record<CampaignNo, CampaignDiagnosticStat>;
  bySkill: Record<SkillAxis, { correct: number; total: number; percent: number }>;
  radarValues: [number, number, number, number, number]; // [KC1, KC2, KC3, NV&KS, Mốc&VD]
}

export interface AdaptivePriorityStep {
  rank: 1 | 2 | 3;
  campaignNo: CampaignNo;
  meta: CampaignMeta;
  diagnosticPct: number;
  diagnosticCorrect: number;
  diagnosticTotal: number;
  postPct: number | null;
  bktPct: number | null;
  sagaDone: number;
  sagaTotal: number;
  sagaPct: number;
  statusTag: 'urgent' | 'strengthen' | 'maintain';
  statusLabel: string;
  reason: string;
}

export interface AdaptivePathState {
  version: number;
  goalScore: GoalScore;
  preTest: DiagnosticAttempt | null;
  postTest: DiagnosticAttempt | null;
  updatedAt: string;
}

export interface PrePostComparison {
  preScore10: number;
  postScore10: number;
  deltaScore10: number;
  prePct: number;
  postPct: number;
  deltaPct: number;
  goalScore: GoalScore;
  reachedGoal: boolean;
  headline: string;
  detail: string;
  perCampaign: Array<{
    campaignNo: CampaignNo;
    shortLabel: string;
    prePct: number;
    postPct: number;
    deltaPct: number;
  }>;
}

export const RADAR_AXES: readonly { key: string; label: string }[] = [
  { key: 'kc1', label: 'Phần 1 (1258)' },
  { key: 'kc2', label: 'Phần 2 (1285)' },
  { key: 'kc3', label: 'Phần 3 (1287–88)' },
  { key: 'nv_ks', label: 'Nhân vật & Kế sách' },
  { key: 'moc_vd', label: 'Mốc sử & Ý nghĩa' },
];

export function adaptivePathStorageKey(userId: number): string {
  return `dong_a_adaptive_path_v1_${userId || 1}`;
}

export function createInitialAdaptiveState(goalScore: GoalScore = 7): AdaptivePathState {
  return {
    version: 1,
    goalScore,
    preTest: null,
    postTest: null,
    updatedAt: new Date().toISOString(),
  };
}

export function loadAdaptiveState(userId: number): AdaptivePathState {
  try {
    if (typeof localStorage === 'undefined') return createInitialAdaptiveState();
    const raw = localStorage.getItem(adaptivePathStorageKey(userId));
    if (!raw) return createInitialAdaptiveState();
    const parsed = JSON.parse(raw) as Partial<AdaptivePathState>;
    const goalScore: GoalScore = parsed.goalScore === 8 || parsed.goalScore === 9 ? parsed.goalScore : 7;
    return {
      version: 1,
      goalScore,
      preTest: parsed.preTest ?? null,
      postTest: parsed.postTest ?? null,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return createInitialAdaptiveState();
  }
}

export function saveAdaptiveState(userId: number, state: AdaptivePathState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(adaptivePathStorageKey(userId), JSON.stringify(state));
  } catch {
    // Bỏ qua nếu trình duyệt chặn lưu trữ cục bộ
  }
}

export function resetAdaptiveState(userId: number, goalScore: GoalScore = 7): AdaptivePathState {
  const fresh = createInitialAdaptiveState(goalScore);
  saveAdaptiveState(userId, fresh);
  return fresh;
}

export function getQuestionsForPhase(phase: AssessmentPhase): readonly DiagnosticQuestion[] {
  return phase === 'pre' ? PRE_TEST_QUESTIONS : POST_TEST_QUESTIONS;
}

/**
 * Chấm điểm bài kiểm tra 9 câu (Pre-test hoặc Post-test) thành kết quả theo Phần + 5 trục Spider Chart.
 */
export function evaluateDiagnostic(
  phase: AssessmentPhase,
  answers: Record<string, number>,
  now: Date = new Date(),
): DiagnosticAttempt {
  const questions = getQuestionsForPhase(phase);
  const byCampaign: Record<CampaignNo, CampaignDiagnosticStat> = {
    1: { campaignNo: 1, correct: 0, total: 0, percent: 0 },
    2: { campaignNo: 2, correct: 0, total: 0, percent: 0 },
    3: { campaignNo: 3, correct: 0, total: 0, percent: 0 },
  };
  const bySkill: Record<SkillAxis, { correct: number; total: number; percent: number }> = {
    nhan_vat_ke_sach: { correct: 0, total: 0, percent: 0 },
    moc_van_dung: { correct: 0, total: 0, percent: 0 },
  };

  let correctCount = 0;
  for (const q of questions) {
    const isRight = answers[q.id] === q.answerIndex;
    byCampaign[q.campaignNo].total += 1;
    bySkill[q.skillAxis].total += 1;
    if (isRight) {
      correctCount += 1;
      byCampaign[q.campaignNo].correct += 1;
      bySkill[q.skillAxis].correct += 1;
    }
  }

  for (const no of [1, 2, 3] as const) {
    const s = byCampaign[no];
    s.percent = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
  }
  for (const sk of ['nhan_vat_ke_sach', 'moc_van_dung'] as const) {
    const s = bySkill[sk];
    s.percent = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
  }

  const totalCount = questions.length;
  const overallPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const score10 = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) / 10 : 0;

  return {
    phase,
    completedAt: now.toISOString(),
    answers: { ...answers },
    correctCount,
    totalCount,
    score10,
    overallPct,
    byCampaign,
    bySkill,
    radarValues: [
      byCampaign[1].percent,
      byCampaign[2].percent,
      byCampaign[3].percent,
      bySkill.nhan_vat_ke_sach.percent,
      bySkill.moc_van_dung.percent,
    ],
  };
}

/**
 * Chuyển dữ liệu BKT hiện có (khi học sinh chưa làm Pre-test) sang 5 trục Spider Chart.
 */
export function bktToRadarValues(bktData: BktRecommendationsResponse | null): [number, number, number, number, number] | null {
  const breakdown = bktData?.profile?.campaign_breakdown;
  if (!breakdown || breakdown.length === 0) return null;
  const hasAny = breakdown.some((p) => p.has_data);
  if (!hasAny) return null;

  const pctOf = (pillarId: string): number => {
    const item = breakdown.find((p) => p.pillar_id === pillarId);
    if (!item || !item.has_data) return 0;
    return item.accuracy_pct ?? Math.round((item.avg_mastery ?? 0) * 100);
  };

  const kc1 = pctOf('KHANG_CHIEN_1');
  const kc2 = pctOf('KHANG_CHIEN_2');
  const kc3 = pctOf('KHANG_CHIEN_3');
  const nv = pctOf('NHAN_VAT_HOI_NGHI');
  const activeVals = [kc1, kc2, kc3].filter((v) => v > 0);
  const avgHistory = activeVals.length > 0 ? Math.round(activeVals.reduce((a, b) => a + b, 0) / activeVals.length) : (bktData?.profile_summary?.accuracy ?? 0);

  return [kc1, kc2, kc3, nv, avgHistory];
}

function findBktPillar(bktData: BktRecommendationsResponse | null, campaignNo: CampaignNo): BktPillarItem | undefined {
  const pillarId = CAMPAIGN_META[campaignNo].pillarId;
  return bktData?.profile?.campaign_breakdown?.find((p) => p.pillar_id === pillarId);
}

/**
 * Sắp xếp thứ tự 3 cuộc kháng chiến theo nguyên tắc YẾU NHẤT → MẠNH NHẤT (vd: Phần 3 → Phần 1 → Phần 2).
 * Không đi tuần tự cứng 1 → 2 → 3; đồng bộ tiến độ thực tế từ API Chiến dịch và BKT.
 */
export function buildAdaptiveOrder(
  preTest: DiagnosticAttempt,
  goalScore: GoalScore,
  bktData: BktRecommendationsResponse | null,
  campaigns: readonly SagaCampaign[] = [],
  postTest: DiagnosticAttempt | null = null,
): AdaptivePriorityStep[] {
  const targetPct = goalScore * 10;
  const activeAttempt = postTest ?? preTest;

  const rawItems = ([1, 2, 3] as const).map((no) => {
    const preStat = preTest.byCampaign[no];
    const activeStat = activeAttempt.byCampaign[no];
    const postStat = postTest?.byCampaign[no] ?? null;
    const bktPillar = findBktPillar(bktData, no);
    const bktPct = bktPillar?.has_data
      ? (bktPillar.accuracy_pct ?? Math.round((bktPillar.avg_mastery ?? 0) * 100))
      : null;
    const sagaCamp = campaigns.find((c) => c.campaign_no === no);
    const sagaDone = sagaCamp?.done ?? 0;
    const sagaTotal = sagaCamp?.stages ?? (no === 1 ? 3 : no === 2 ? 6 : 4);
    const sagaPct = sagaCamp?.percent ?? (sagaTotal > 0 ? Math.round((sagaDone / sagaTotal) * 100) : 0);

    // Điểm tổng hợp để xếp ưu tiên: lấy điểm bài test làm chính, dùng BKT & tiến độ Chiến dịch để phá hòa
    const sortScore = activeStat.percent;
    const tieBkt = bktPct ?? 50;
    const tieSaga = sagaPct;

    return {
      campaignNo: no,
      preStat,
      activeStat,
      postStat,
      bktPct,
      sagaDone,
      sagaTotal,
      sagaPct,
      sortScore,
      tieBkt,
      tieSaga,
    };
  });

  // Sắp xếp tăng dần theo điểm bài test (yếu nhất lên đầu), hòa thì ưu tiên phần có BKT thấp hơn / học ít chặng hơn
  rawItems.sort((a, b) => {
    if (a.sortScore !== b.sortScore) return a.sortScore - b.sortScore;
    if (a.tieBkt !== b.tieBkt) return a.tieBkt - b.tieBkt;
    if (a.tieSaga !== b.tieSaga) return a.tieSaga - b.tieSaga;
    return a.campaignNo - b.campaignNo;
  });

  return rawItems.map((item, idx) => {
    const rank = (idx + 1) as 1 | 2 | 3;
    const meta = CAMPAIGN_META[item.campaignNo];
    const scorePct = item.activeStat.percent;
    const gap = targetPct - scorePct;

    let statusTag: AdaptivePriorityStep['statusTag'];
    let statusLabel: string;
    let reason: string;

    if (scorePct < targetPct && (rank === 1 || scorePct <= 40)) {
      statusTag = 'urgent';
      statusLabel = `Ưu tiên #${rank} · Cần gỡ trước`;
      reason = `Đang đạt ${item.activeStat.correct}/${item.activeStat.total} câu (${scorePct}%), còn thiếu ${gap}% so với mục tiêu ${goalScore}+. Nên vào học phần này trước tiên.`;
    } else if (scorePct < targetPct) {
      statusTag = 'strengthen';
      statusLabel = `Ưu tiên #${rank} · Củng cố`;
      reason = `Đạt ${item.activeStat.correct}/${item.activeStat.total} câu (${scorePct}%). Ôn thêm để vượt mốc ${targetPct}% của mục tiêu ${goalScore}+.`;
    } else {
      statusTag = 'maintain';
      statusLabel = `Ưu tiên #${rank} · Đã chắc`;
      reason = `Em đã đạt ${item.activeStat.correct}/${item.activeStat.total} câu (${scorePct}%), vượt mục tiêu ${goalScore}+. Chỉ cần lướt lại sau khi gỡ xong phần yếu.`;
    }

    return {
      rank,
      campaignNo: item.campaignNo,
      meta,
      diagnosticPct: item.preStat.percent,
      diagnosticCorrect: item.preStat.correct,
      diagnosticTotal: item.preStat.total,
      postPct: item.postStat ? item.postStat.percent : null,
      bktPct: item.bktPct,
      sagaDone: item.sagaDone,
      sagaTotal: item.sagaTotal,
      sagaPct: item.sagaPct,
      statusTag,
      statusLabel,
      reason,
    };
  });
}

/**
 * Tạo câu nhận xét ngắn gọn, dễ hiểu của Tiểu Tướng dựa trên thứ tự lộ trình vừa xếp.
 */
export function buildAdaptiveSummaryMessage(
  goalScore: GoalScore,
  preTest: DiagnosticAttempt,
  steps: readonly AdaptivePriorityStep[],
): string {
  const orderText = steps.map((s) => `Phần ${s.campaignNo}`).join(' → ');
  const weakest = steps[0];
  const strongest = steps[steps.length - 1];

  if (preTest.score10 >= goalScore) {
    return `Lúc đầu em được ${preTest.score10}/10 — đã chạm mục tiêu ${goalScore}+ rồi! Tiểu Tướng xếp thứ tự ${orderText} để em lướt lại chỗ còn sót trước khi kiểm tra lại nhé.`;
  }
  if (weakest && strongest && weakest.diagnosticPct < strongest.diagnosticPct) {
    return `Lúc đầu em được ${preTest.score10}/10 (mục tiêu ${goalScore}+). Em đang chắc Phần ${strongest.campaignNo} (${strongest.diagnosticPct}%) nhưng còn yếu Phần ${weakest.campaignNo} (${weakest.diagnosticPct}%). Không cần học cứng từ đầu — hãy học theo thứ tự: ${orderText}.`;
  }
  return `Lúc đầu em được ${preTest.score10}/10 (mục tiêu ${goalScore}+). Các phần đang khá đều nhau, Tiểu Tướng xếp thứ tự ${orderText} để em ôn gọn nhất.`;
}

/**
 * So sánh kết quả Trước (Pre-test) và Sau (Post-test) để chứng minh tiến bộ thực tế.
 */
export function comparePrePost(
  preTest: DiagnosticAttempt,
  postTest: DiagnosticAttempt,
  goalScore: GoalScore,
): PrePostComparison {
  const deltaScore10 = Math.round((postTest.score10 - preTest.score10) * 10) / 10;
  const deltaPct = postTest.overallPct - preTest.overallPct;
  const reachedGoal = postTest.score10 >= goalScore;

  const perCampaign = ([1, 2, 3] as const).map((no) => ({
    campaignNo: no,
    shortLabel: CAMPAIGN_META[no].shortLabel,
    prePct: preTest.byCampaign[no].percent,
    postPct: postTest.byCampaign[no].percent,
    deltaPct: postTest.byCampaign[no].percent - preTest.byCampaign[no].percent,
  }));

  const bestGain = [...perCampaign].sort((a, b) => b.deltaPct - a.deltaPct)[0];
  const sign = deltaScore10 >= 0 ? '+' : '';

  let headline: string;
  let detail: string;
  if (reachedGoal && deltaScore10 > 0) {
    headline = `Chúc mừng! Em tăng ${sign}${deltaScore10} điểm và đạt mục tiêu ${goalScore}+`;
    detail = bestGain && bestGain.deltaPct > 0
      ? `Điểm tổng nhảy từ ${preTest.score10}/10 lên ${postTest.score10}/10, tiến bộ mạnh nhất ở ${bestGain.shortLabel} (+${bestGain.deltaPct}%).`
      : `Điểm tổng tăng từ ${preTest.score10}/10 lên ${postTest.score10}/10, đã đạt vững mục tiêu ${goalScore}+.`;
  } else if (reachedGoal) {
    headline = `Phong độ ổn định — Em đạt ${postTest.score10}/10 (vượt mục tiêu ${goalScore}+)`;
    detail = `Em có thể thử nâng mục tiêu lên ${goalScore < 9 ? `${goalScore + 1}+` : 'giữ vững 9+'} để thách thức sâu hơn.`;
  } else if (deltaScore10 > 0) {
    headline = `Có tiến bộ rõ rệt (${sign}${deltaScore10} điểm), chỉ còn chút nữa là chạm ${goalScore}+`;
    detail = `Điểm tăng từ ${preTest.score10}/10 lên ${postTest.score10}/10. Hãy xem phần đứng đầu bên cạnh để gỡ nốt lỗ hổng cuối.`;
  } else {
    headline = `Điểm sau khi học là ${postTest.score10}/10 — Mình ôn kỹ thêm chút nữa nhé!`;
    detail = 'Đừng lo! Em bấm vào phần đứng đầu bên cạnh để học lại trên Chiến dịch, rồi kiểm tra lại 9 câu sẽ thấy điểm tăng rõ rệt.';
  }

  return {
    preScore10: preTest.score10,
    postScore10: postTest.score10,
    deltaScore10,
    prePct: preTest.overallPct,
    postPct: postTest.overallPct,
    deltaPct,
    goalScore,
    reachedGoal,
    headline,
    detail,
    perCampaign,
  };
}
