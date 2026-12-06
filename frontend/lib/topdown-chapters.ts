/**
 * Lời thoại, câu hỏi chọn kế, số liệu và trang sổ tay của 12 trận ở bước "Vào trận đánh". Cảnh trận ở battle-scenes.ts, luật chơi ở battle-engine.ts.
 * Viết cho học sinh THCS: câu ngắn, từ dễ hiểu.
 * Lời thoại (06/12/2026, người dùng: "phải thật chính xác, không phải thoại không"): mỗi câu là một dữ kiện của chính trận đó. Rồng Con kể bối cảnh
 * ("Sử chép…", "Tương truyền…" cho chuyện chỉ do người đời kể lại); nhân vật là người có mặt ở trận ấy, lời trong ngoặc kép là lời sử chép lại.
 * Nguồn: Đại Việt sử ký toàn thư (ai/data/dvsktt_tran_dynasty_corpus.json, như Tiểu Tướng), chỗ Toàn thư không chép thì theo Wikipedia tiếng Việt.
 */

/** Năm kiểu trận: đánh giặc, dọn kho – phá cầu, đi bàn kế, lặn đục thuyền, Bạch Đằng ba bước */
export type ChapterGameplayMode = 'combat-push' | 'thanh-da' | 'council-plan' | 'stealth-sabotage' | 'bach-dang-master';

/** Người nói chuyện: mã chân dung → tên */
export const SPEAKERS = {
  'rong-con': 'Rồng Con',
  'tran-thai-tong': 'Vua Trần Thái Tông',
  'tran-thanh-tong': 'Thượng hoàng Trần Thánh Tông',
  'tran-nhan-tong': 'Vua Trần Nhân Tông',
  'le-phu-tran': 'Lê Tần',
  'tran-thu-do': 'Trần Thủ Độ',
  'tran-quoc-toan': 'Trần Quốc Toản',
  'tran-binh-trong': 'Trần Bình Trọng',
  'tran-nhat-duat': 'Trần Nhật Duật',
  'tran-quang-khai': 'Trần Quang Khải',
  'pham-ngu-lao': 'Phạm Ngũ Lão',
  'tran-khanh-du': 'Trần Khánh Dư',
  'yet-kieu': 'Yết Kiêu',
  'tran-hung-dao': 'Trần Hưng Đạo',
} as const;

export interface DialogueLine { who: keyof typeof SPEAKERS; text: string }

export interface TacticalOption { id: 'a' | 'b' | 'c'; text: string; best: boolean; feedback: string }

export interface EnemyArchetype {
  kind: 'cavalry' | 'archer' | 'infantry' | 'ship' | 'supply-ship' | 'boss';
  hp: number; speed: number; damage: number; ranged?: boolean;
}

export interface TopDownChapter {
  id: number;
  campaignNo: 1 | 2 | 3;
  stageCodes: string[];
  shortTitle: string;
  gameplayMode: ChapterGameplayMode;
  /** Số quân địch phải đánh (trận đánh giặc) */
  objectiveTarget: number;
  /** Nút kỹ năng: tên, số giây hồi lại, kiểu tác dụng */
  skill: { name: string; cooldown: number; kind: 'shield-wave' | 'fire-barrage' | 'banner-charge' | 'morale-burst' | 'water-strike' };
  bossName: string;
  enemyTypes: EnemyArchetype[];
  /** Việc phải làm: mã chỗ trên tranh → câu hiện ra khi làm xong */
  tasks?: Record<string, string>;
  intro: DialogueLine[];
  tactic: { situation: string; options: TacticalOption[] };
  outro: DialogueLine[];
  /** Câu hỏi sau trận Bạch Đằng: xử lý tướng giặc bị bắt */
  epilogue?: { context: string; prompt: string; options: TacticalOption[] };
  handbook: { title: string; dateLabel: string; place: string; summary: string; keyFacts: string[]; quote: string; quoteBy: string };
}

export const TOPDOWN_CHAPTERS: TopDownChapter[] = [
  // ------------------------------------------------------------------ lần thứ nhất
  {
    id: 1,
    campaignNo: 1,
    stageCodes: ['binh-le-nguyen'],
    shortTitle: 'Bình Lệ Nguyên',
    gameplayMode: 'combat-push',
    objectiveTarget: 10,
    skill: { name: 'Ván che tên', cooldown: 7, kind: 'shield-wave' },
    bossName: 'Triệt Triệt Đô',
    enemyTypes: [
      { kind: 'cavalry', hp: 52, speed: 128, damage: 10 },
      { kind: 'archer', hp: 40, speed: 108, damage: 9, ranged: true },
    ],
    intro: [
      { who: 'rong-con', text: 'Ngày 12 tháng Chạp năm Đinh Tỵ (17/1/1258), tướng Mông Cổ Ngột Lương Hợp Thai kéo quân tới Bình Lệ Nguyên. Vua Trần Thái Tông thân hành đốc chiến, xông pha tên đạn.' },
      { who: 'le-phu-tran', text: 'Con của Ngột Lương Hợp Thai là A Truật sai kỵ binh bắn vào mắt voi. Voi đau, quay lại giẫm vào hàng quân ta!' },
      { who: 'le-phu-tran', text: '“Nay thì bệ hạ chỉ đánh một ván dốc túi thôi! Hãy nên tạm lánh chúng.”' },
      { who: 'tran-thai-tong', text: 'Nghe lời khanh. Lui quân xuống thuyền, giữ lấy lực lượng!' },
    ],
    tactic: {
      situation: 'Giặc rất mạnh, voi của ta đang hoảng. Thuyền vẫn còn nguyên ở bến.',
      options: [
        { id: 'a', text: 'Dồn hết quân ra đánh một trận thật lớn.', best: false, feedback: 'Thua trận này là mất hết. Lê Tần đã can vua đừng “đánh một ván dốc túi”.' },
        { id: 'b', text: 'Vừa chặn giặc, vừa đưa vua và quân xuống thuyền.', best: true, feedback: 'Giữ được quân thì hôm sau còn đánh tiếp.' },
        { id: 'c', text: 'Bỏ thuyền, chạy bộ về Thăng Long.', best: false, feedback: 'Người chạy bộ không thể nhanh bằng ngựa của giặc.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Sử chép: quân giặc bắn loạn xạ, Lê Tần lấy ván thuyền che cho vua khỏi trúng tên.' },
      { who: 'rong-con', text: 'Tướng giặc Triệt Triệt Đô được lệnh chặn đường lui nhưng không kịp. Vua Trần lui về giữ sông Lô, quân chủ lực vẫn còn.' },
    ],
    handbook: {
      title: 'Trận Bình Lệ Nguyên',
      dateLabel: '17/1/1258',
      place: 'Bình Lệ Nguyên',
      summary: 'Vua Trần Thái Tông đích thân cầm quân chặn giặc Mông Cổ. Giặc bắn vào mắt voi làm quân ta rối loạn. Lê Tần can vua tạm lui, rồi lấy ván thuyền che tên cho vua.',
      keyFacts: ['Quân Trần thua trận đầu nhưng giữ được thuyền và phần lớn quân.', 'Tướng giặc Triệt Triệt Đô định cướp thuyền và bắt vua nhưng không kịp.'],
      quote: 'Nay thì bệ hạ chỉ đánh một ván dốc túi thôi! Hãy nên tạm lánh chúng.',
      quoteBy: 'Lê Tần can vua',
    },
  },
  {
    id: 2,
    campaignNo: 1,
    stageCodes: ['vuon-khong-nha-trong'],
    shortTitle: 'Phù Lỗ – Thăng Long',
    gameplayMode: 'thanh-da',
    objectiveTarget: 6,
    skill: { name: 'Đẩy lùi giặc', cooldown: 8, kind: 'morale-burst' },
    bossName: 'Tướng kỵ binh Mông Cổ',
    enemyTypes: [
      { kind: 'cavalry', hp: 56, speed: 126, damage: 11 },
      { kind: 'infantry', hp: 48, speed: 102, damage: 10 },
    ],
    tasks: {
      'kho-1': 'Kho thóc đã trống!',
      'kho-2': 'Dân đã đi lánh an toàn!',
      'kho-3': 'Thóc và vũ khí đã lên thuyền!',
      'thudo-plan': 'Trần Thủ Độ: “Đầu thần chưa rơi xuống đất, bệ hạ đừng lo gì khác.”',
      'cau-1': 'Một nhịp cầu đã sập!',
      'cau-2': 'Một nhịp cầu đã sập!',
    },
    intro: [
      { who: 'rong-con', text: 'Ngày 18/1/1258, hai bên lại giáp trận ở Phù Lỗ. Vua Trần đã cho chặt cầu Phù Lỗ từ trước; giặc phải bắn tên xuống sông dò chỗ nước cạn mới lội qua được.' },
      { who: 'rong-con', text: 'Giặc Mông Cổ quen cướp lương của dân để nuôi quân, nên triều đình ra lệnh cho dân cất giấu hết lương thực.' },
      { who: 'tran-thai-tong', text: 'Ta hỏi Thái úy Trần Nhật Hiệu kế đánh giặc, ông chỉ chấm nước viết lên mạn thuyền hai chữ “nhập Tống”. Phải hỏi Thái sư Trần Thủ Độ!' },
    ],
    tactic: {
      situation: 'Giặc sắp tới Thăng Long và sắp hết lương thực.',
      options: [
        { id: 'a', text: 'Đóng cổng thành, ngồi trong chờ giặc.', best: false, feedback: 'Giặc vây kín thành thì ta hết đường ra.' },
        { id: 'b', text: 'Giấu hết thóc rồi rời Thăng Long, để lại thành trống.', best: true, feedback: 'Đó là kế “vườn không nhà trống”: giặc vào thành mà không có gì ăn.' },
        { id: 'c', text: 'Chạy sang nước Tống.', best: false, feedback: 'Trần Thủ Độ không chịu. Ông quyết ở lại đánh giặc.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Giặc chiếm kinh thành 9 ngày nhưng kho tàng trống rỗng. Đi cướp lương quanh vùng cũng không được bao nhiêu, quân Mông Cổ lâm vào cảnh thiếu ăn.' },
      { who: 'tran-thai-tong', text: 'Quân ta lui về giữ sông Thiên Mạc, chờ thời cơ đánh lại.' },
    ],
    handbook: {
      title: 'Vườn không nhà trống',
      dateLabel: '18 – 28/1/1258',
      place: 'Phù Lỗ, Thăng Long',
      summary: 'Quân Trần chặt cầu Phù Lỗ để cản giặc, rồi rời Thăng Long. Dân giấu hết thóc gạo. Giặc vào kinh thành nhưng không có gì ăn.',
      keyFacts: ['Quân Mông Cổ quen cướp lương thực của dân nơi chúng đi qua để nuôi quân.', 'Quân Trần lui về sông Thiên Mạc, giữ được thuyền chiến.'],
      quote: 'Đầu thần chưa rơi xuống đất, bệ hạ đừng lo gì khác.',
      quoteBy: 'Trần Thủ Độ',
    },
  },
  {
    id: 3,
    campaignNo: 1,
    stageCodes: ['dong-bo-dau'],
    shortTitle: 'Đông Bộ Đầu',
    gameplayMode: 'combat-push',
    objectiveTarget: 12,
    skill: { name: 'Bắn tên lửa', cooldown: 7.5, kind: 'fire-barrage' },
    bossName: 'Ngột Lương Hợp Thai',
    enemyTypes: [
      { kind: 'cavalry', hp: 54, speed: 118, damage: 11 },
      { kind: 'infantry', hp: 60, speed: 98, damage: 12 },
    ],
    intro: [
      { who: 'rong-con', text: 'Ở Thăng Long, giặc Mông Cổ thiếu lương, ra vùng quanh cướp bóc cũng chẳng được bao nhiêu.' },
      { who: 'tran-thai-tong', text: 'Ngày 24 tháng Chạp, ta cùng Thái tử ngự lâu thuyền từ sông Thiên Mạc ngược lên, đánh vào Đông Bộ Đầu!' },
      { who: 'le-phu-tran', text: 'Đánh lúc đêm tối, giặc không kịp trở tay.' },
    ],
    tactic: {
      situation: 'Giặc đang đói và không ngờ ta quay lại.',
      options: [
        { id: 'a', text: 'Đi thuyền ban đêm, bất ngờ đánh vào bến.', best: true, feedback: 'Giặc không kịp trở tay, mà quân ta lại giỏi đánh trên sông.' },
        { id: 'b', text: 'Chờ qua Tết rồi hãy đánh.', best: false, feedback: 'Chờ lâu thì giặc cướp được lương và khỏe lại.' },
        { id: 'c', text: 'Hẹn giặc ra cánh đồng rộng để đánh.', best: false, feedback: 'Trên đồng rộng, kỵ binh của giặc mạnh nhất.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Sử chép: quân ta “cả phá được quân giặc”. Giặc chạy về tới trại Quy Hóa thì bị chủ trại Hà Bổng chiêu tập người Man ra đánh, lại thua to.' },
      { who: 'rong-con', text: 'Người bấy giờ gọi đám giặc này là “giặc Phật”, vì chúng chỉ đến cướp phá rồi đi, không có ý chiếm giữ đất ta.' },
      { who: 'tran-thai-tong', text: 'Giặc đã rút. Ban cho Hà Bổng tước hầu!' },
    ],
    handbook: {
      title: 'Chiến thắng Đông Bộ Đầu',
      dateLabel: '29/1/1258 (24 tháng Chạp)',
      place: 'Đông Bộ Đầu',
      summary: 'Từ sông Thiên Mạc, vua Trần Thái Tông cùng Thái tử Trần Hoảng đi thuyền ngược sông, bất ngờ đánh vào Đông Bộ Đầu. Quân Mông Cổ thua to, bỏ Thăng Long chạy về Vân Nam.',
      keyFacts: ['Trên đường chạy, giặc bị chủ trại Hà Bổng đánh tiếp ở Quy Hóa.', 'Thăng Long sạch bóng giặc ngay trước Tết.'],
      quote: 'Vua và Thái tử ngự lâu thuyền, tiến quân đến Đông Bộ Đầu, đón đánh, cả phá được quân giặc.',
      quoteBy: 'Đại Việt sử ký toàn thư',
    },
  },

  // ------------------------------------------------------------------ lần thứ hai
  {
    id: 4,
    campaignNo: 2,
    stageCodes: ['binh-than', 'dien-hong'],
    shortTitle: 'Bình Than – Diên Hồng',
    gameplayMode: 'council-plan',
    objectiveTarget: 5,
    skill: { name: 'Xông lên', cooldown: 6.5, kind: 'banner-charge' },
    bossName: '',
    enemyTypes: [],
    tasks: {
      'bt-king': 'Vua Trần Nhân Tông họp vương hầu, trăm quan ở Bình Than, bàn kế đánh và giữ.',
      'bt-bath': 'Trần Quốc Tuấn tắm cho Trần Quang Khải bằng nước thơm. Hai người hết hiềm khích!',
      'bt-khanhdu': 'Vua nhận ra Trần Khánh Dư trên thuyền chở than, tha tội cho ông cùng bàn việc nước.',
      'bt-quoctoan': 'Hơn nghìn gia nô, thân thuộc theo lá cờ của Trần Quốc Toản!',
      'dh-hall': 'Các bô lão cùng hô: “Đánh!”',
    },
    intro: [
      { who: 'rong-con', text: 'Mùa đông tháng 10 năm 1282, vua Trần Nhân Tông ngự ra Bình Than, họp vương hầu và trăm quan, bàn kế đánh giặc và chia nhau giữ những nơi hiểm yếu.' },
      { who: 'tran-quoc-toan', text: 'Vua thấy ta còn trẻ nên không cho dự bàn. Ta hổ thẹn, tức giận, tay cầm quả cam bóp nát lúc nào không biết!' },
      { who: 'rong-con', text: 'Năm 1283, Hưng Đạo Vương Trần Quốc Tuấn được phong Quốc công Tiết chế, thống lĩnh quân đội cả nước.' },
    ],
    tactic: {
      situation: 'Giặc Nguyên rất mạnh và sắp tràn sang nước ta.',
      options: [
        { id: 'a', text: 'Họp các tướng, hỏi ý các bô lão để cả nước một lòng.', best: true, feedback: 'Cả nước một lòng là sức mạnh lớn nhất.' },
        { id: 'b', text: 'Cho giặc mượn đường đi qua nước ta.', best: false, feedback: 'Mượn đường chỉ là cái cớ để chiếm nước ta.' },
        { id: 'c', text: 'Chỉ cần quân của triều đình là đủ.', best: false, feedback: 'Giặc đông hơn nhiều. Phải có cả dân cùng đánh.' },
      ],
    },
    outro: [
      { who: 'tran-quoc-toan', text: 'Ta về chiêu tập hơn nghìn gia nô và thân thuộc, sắm vũ khí, đóng thuyền chiến, viết lên cờ sáu chữ: “Phá cường địch, báo hoàng ân”!' },
      { who: 'tran-thanh-tong', text: 'Tháng Chạp năm Giáp Thân, ta mời các bô lão về thềm điện Diên Hồng, ban yến và hỏi kế đánh giặc.' },
      { who: 'rong-con', text: 'Các bô lão đều nói “Đánh!”. Sử chép: “muôn người cùng hô một tiếng, như bật ra từ một cửa miệng”.' },
    ],
    handbook: {
      title: 'Bình Than và Diên Hồng',
      dateLabel: '1282 – 1285',
      place: 'Bình Than, Thăng Long',
      summary: 'Cuối năm 1282, vua Trần Nhân Tông họp các vương hầu ở Bình Than bàn kế đánh giặc. Đầu năm 1285, Thượng hoàng mời các bô lão về điện Diên Hồng, hỏi có nên đánh không. Tất cả cùng hô: “Đánh!”',
      keyFacts: ['Năm 1283, Trần Quốc Tuấn được giao chỉ huy toàn quân.', '“Phá cường địch, báo hoàng ân” nghĩa là phá giặc mạnh, đền ơn vua.', 'Quân sĩ thích lên tay hai chữ “Sát Thát” để tỏ lòng quyết đánh.'],
      quote: 'Muôn người cùng hô một tiếng, như bật ra từ một cửa miệng.',
      quoteBy: 'Đại Việt sử ký toàn thư',
    },
  },
  {
    id: 5,
    campaignNo: 2,
    stageCodes: ['rut-lui-1285'],
    shortTitle: 'Bãi Đà Mạc',
    gameplayMode: 'thanh-da',
    objectiveTarget: 5,
    skill: { name: 'Giơ khiên', cooldown: 7.5, kind: 'shield-wave' },
    bossName: 'Tướng giặc',
    enemyTypes: [
      { kind: 'cavalry', hp: 62, speed: 132, damage: 12 },
      { kind: 'infantry', hp: 72, speed: 100, damage: 13 },
    ],
    tasks: {
      'mt-evac1': 'Thuyền của hai vua đã đi xa!',
      'mt-granary': 'Thóc đã giấu hết!',
      'mt-post1': 'Hàng rào đã dựng xong!',
      'mt-post2': 'Cờ của ta vẫn đứng vững!',
      'mt-post3': 'Gỗ đã chặn đường sông!',
    },
    intro: [
      { who: 'rong-con', text: 'Đầu năm 1285, quân Nguyên chiếm Thăng Long rồi chia hai đường thủy, bộ đuổi theo hai vua dọc sông Hồng. Hai vua rút về phủ Thiên Trường.' },
      { who: 'tran-binh-trong', text: 'Quân Thánh Dực nghe lệnh! Giữ chặt bãi Đà Mạc cho hai vua kịp rút về Thiên Trường!' },
    ],
    tactic: {
      situation: 'Giặc đông và đuổi rất gấp. Quân ta trên bãi sông chỉ có ít người.',
      options: [
        { id: 'a', text: 'Dựa vào bãi sông, dựng rào chặn từng lối.', best: true, feedback: 'Ít quân vẫn cầm chân được giặc, đủ lâu cho hai vua đi xa.' },
        { id: 'b', text: 'Vượt sông, đánh thẳng vào trại lớn của giặc.', best: false, feedback: 'Quân ta quá ít, sang đó sẽ bị vây ngay.' },
        { id: 'c', text: 'Đầu hàng để được sống.', best: false, feedback: 'Trần Bình Trọng thà chết chứ không hàng giặc.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Khoảng 600 quân Thánh Dực cầm chân mấy nghìn quân giặc qua 6 đợt tấn công. Cuối cùng Trần Bình Trọng bị bắt.' },
      { who: 'rong-con', text: 'Giặc dọn cơm, ông không ăn; hỏi việc nước, ông không trả lời. Giặc hỏi: “Có muốn làm vương đất Bắc không?”' },
      { who: 'tran-binh-trong', text: '“Ta thà làm quỷ nước Nam chứ không thèm làm vương đất Bắc!”' },
    ],
    handbook: {
      title: 'Trần Bình Trọng giữ Đà Mạc',
      dateLabel: 'Tháng 2/1285',
      place: 'Bãi Đà Mạc',
      summary: 'Trần Bình Trọng cùng khoảng 600 quân chặn mấy nghìn giặc qua 6 đợt tấn công, để hai vua rút về Thiên Trường. Ông bị bắt, không chịu hàng và đã hy sinh.',
      keyFacts: ['Đà Mạc là một bãi trên sông Hồng.', 'Giặc vào Thăng Long lại chỉ thấy thành trống.'],
      quote: 'Ta thà làm quỷ nước Nam chứ không thèm làm vương đất Bắc.',
      quoteBy: 'Trần Bình Trọng',
    },
  },
  {
    id: 6,
    campaignNo: 2,
    stageCodes: ['ham-tu'],
    shortTitle: 'Hàm Tử',
    gameplayMode: 'combat-push',
    objectiveTarget: 13,
    skill: { name: 'Bắn tên lửa', cooldown: 7, kind: 'fire-barrage' },
    bossName: 'Tướng giặc giữ Hàm Tử',
    enemyTypes: [
      { kind: 'infantry', hp: 64, speed: 108, damage: 12 },
      { kind: 'archer', hp: 50, speed: 102, damage: 11, ranged: true },
      { kind: 'ship', hp: 88, speed: 84, damage: 14, ranged: true },
    ],
    intro: [
      { who: 'tran-nhan-tong', text: '“Giặc nhiều năm phải đi xa, lương thảo chuyên chở hàng vạn dặm, thế tất mỏi mệt. Lấy nhàn chống mệt… thì ắt là đánh bại được chúng.”' },
      { who: 'rong-con', text: 'Mùa hạ tháng 4 năm 1285, quân ta giao chiến với quân Nguyên ở cửa Hàm Tử.' },
      { who: 'tran-nhat-duat', text: 'Quân ta có người Tống theo về, gia tướng là Triệu Trung. Cho họ mặc áo Tống, cầm cung tên ra trận!' },
    ],
    tactic: {
      situation: 'Giặc ở Hàm Tử còn nhiều thuyền nhưng đang lo sợ.',
      options: [
        { id: 'a', text: 'Cho lính người Tống mặc áo nhà Tống ra trận.', best: true, feedback: 'Giặc tưởng nước Tống sang giúp Đại Việt nên hoảng sợ.' },
        { id: 'b', text: 'Giấu lính người Tống ở phía sau.', best: false, feedback: 'Thế thì bỏ phí một kế rất hay.' },
        { id: 'c', text: 'Đứng xa bắn tên nhiều ngày.', best: false, feedback: 'Kéo dài thì giặc ở Thăng Long kịp tới cứu.' },
      ],
    },
    outro: [
      { who: 'tran-thanh-tong', text: 'Quân mặc áo Tống kia là quân của Chiêu Văn, các quân phải nhận cho kỹ, đừng đánh nhầm!' },
      { who: 'rong-con', text: 'Người Tống và giặc nói năng, ăn mặc giống nhau. Quân Nguyên trông thấy thì rất kinh hãi, bảo nhau là người Tống sang giúp, vì thế thua chạy.' },
      { who: 'rong-con', text: 'Sử chép: trong các trận đánh bại giặc Nguyên, Chiêu Văn Vương Trần Nhật Duật lập công nhiều hơn cả.' },
    ],
    handbook: {
      title: 'Chiến thắng Hàm Tử',
      dateLabel: 'Tháng 5/1285',
      place: 'Cửa Hàm Tử',
      summary: 'Trần Nhật Duật đánh quân Nguyên ở Hàm Tử, trên sông Hồng. Trong quân ông có tướng Triệu Trung và lính người Tống mặc áo nhà Tống. Giặc tưởng nước Tống sang giúp Đại Việt nên hoảng sợ.',
      keyFacts: ['Lúc này quân Nguyên mỏi mệt vì phải chở lương từ rất xa.', 'Thắng ở đây, quân ta có đường tiến về Thăng Long.'],
      quote: 'Chương Dương cướp giáo giặc, Hàm Tử bắt quân thù.',
      quoteBy: 'Thơ Trần Quang Khải',
    },
  },
  {
    id: 7,
    campaignNo: 2,
    stageCodes: ['chuong-duong'],
    shortTitle: 'Chương Dương',
    gameplayMode: 'combat-push',
    objectiveTarget: 13,
    skill: { name: 'Xông lên', cooldown: 7, kind: 'banner-charge' },
    bossName: 'Tướng giặc giữ Chương Dương',
    enemyTypes: [
      { kind: 'infantry', hp: 68, speed: 108, damage: 13 },
      { kind: 'cavalry', hp: 66, speed: 130, damage: 13 },
      { kind: 'ship', hp: 92, speed: 82, damage: 14, ranged: true },
    ],
    intro: [
      { who: 'rong-con', text: 'Thắng ở Hàm Tử, quân ta tiến ra Bắc lấy lại Thăng Long. Thượng tướng Trần Quang Khải làm chánh tướng, Phạm Ngũ Lão và Trần Quốc Toản làm phó tướng.' },
      { who: 'tran-quang-khai', text: 'Thuyền chiến của giặc đóng đầy bến Chương Dương, quân giặc ở Thăng Long thì sắp cạn lương. Đánh vào bến Chương Dương!' },
      { who: 'tran-quoc-toan', text: 'Dân binh các lộ cũng theo ta ra trận!' },
    ],
    tactic: {
      situation: 'Thuyền của giặc đậu đầy bến Chương Dương. Giặc sắp hết lương.',
      options: [
        { id: 'a', text: 'Đánh thật nhanh vào bến thuyền, rồi vây Thăng Long.', best: true, feedback: 'Giặc bị bất ngờ, bỏ thuyền chạy.' },
        { id: 'b', text: 'Nghỉ nửa tháng rồi mới đánh.', best: false, feedback: 'Nghỉ lâu thì giặc kịp chuẩn bị lại.' },
        { id: 'c', text: 'Bỏ qua bến này, đi thẳng lên biên giới.', best: false, feedback: 'Chưa giành được bến thì chưa lấy lại được Thăng Long.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Quân ta đánh bại giặc ở Chương Dương và kinh thành Thăng Long. Quân giặc tan vỡ lớn; Thoát Hoan và A Lạt rút chạy qua sông Lô.' },
      { who: 'tran-quang-khai', text: 'Ngày hai vua về kinh, ta làm thơ: “Chương Dương cướp giáo giặc, Hàm Tử bắt quân thù. Thái bình nên gắng sức, Non nước ấy ngàn thu.”' },
    ],
    handbook: {
      title: 'Chiến thắng Chương Dương',
      dateLabel: 'Tháng 6/1285',
      place: 'Chương Dương, Thăng Long',
      summary: 'Trần Quang Khải, Phạm Ngũ Lão và Trần Quốc Toản cùng dân binh các lộ đánh vào bến thuyền của giặc ở Chương Dương rồi tiến vào Thăng Long. Quân giặc tan vỡ lớn, Thoát Hoan rút chạy qua sông Lô.',
      keyFacts: ['Dân binh các vùng lân cận cùng ra đánh giặc.'],
      quote: 'Thái bình nên gắng sức, Non nước ấy ngàn thu.',
      quoteBy: 'Thơ Trần Quang Khải',
    },
  },
  {
    id: 8,
    campaignNo: 2,
    stageCodes: ['tay-ket'],
    shortTitle: 'Vạn Kiếp – Tây Kết',
    gameplayMode: 'combat-push',
    objectiveTarget: 15,
    skill: { name: 'Xông lên', cooldown: 6.5, kind: 'banner-charge' },
    bossName: 'Lý Hằng',
    enemyTypes: [
      { kind: 'cavalry', hp: 66, speed: 136, damage: 12 },
      { kind: 'infantry', hp: 74, speed: 108, damage: 13 },
      { kind: 'archer', hp: 54, speed: 106, damage: 12, ranged: true },
    ],
    intro: [
      { who: 'rong-con', text: 'Tháng 6/1285, Thoát Hoan bỏ Thăng Long chạy về phía bắc. Hưng Đạo Vương Trần Quốc Tuấn đem quân đón đánh ở Vạn Kiếp.' },
      { who: 'tran-hung-dao', text: 'Thoát Hoan và tướng Lý Hằng sắp chạy qua Vạn Kiếp. Đánh cho chúng không kịp trở tay!' },
    ],
    tactic: {
      situation: 'Thoát Hoan đang chạy về nước. Tướng giặc Toa Đô ở phía nam vẫn chưa biết tin thua trận.',
      options: [
        { id: 'a', text: 'Nấp ven đường đánh Thoát Hoan, rồi đánh luôn Toa Đô.', best: true, feedback: 'Thoát Hoan rơi vào bẫy, còn Toa Đô thua ở Tây Kết.' },
        { id: 'b', text: 'Mở đường cho Thoát Hoan về Vạn Kiếp.', best: false, feedback: 'Giặc gom quân lại sẽ quay sang đánh tiếp.' },
        { id: 'c', text: 'Mặc kệ Toa Đô, kéo hết quân lên biên giới.', best: false, feedback: 'Toa Đô sẽ đánh vào sau lưng ta.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Quân ta đánh bại giặc ở Vạn Kiếp, giặc chết đuối rất nhiều. Lý Hằng hộ vệ Thoát Hoan chạy về Tư Minh, bị trúng tên tẩm thuốc độc vào đầu gối trái rồi chết.' },
      { who: 'rong-con', text: 'Sử chép: tướng Lý Quán giấu Thoát Hoan vào một đồ đồng để chạy về nước.' },
      { who: 'tran-hung-dao', text: 'Ở Tây Kết, quân ta đã chém đầu Nguyên soái Toa Đô. Giặc Nguyên thua chạy về nước lần thứ hai!' },
    ],
    handbook: {
      title: 'Vạn Kiếp và Tây Kết',
      dateLabel: 'Tháng 6/1285',
      place: 'Vạn Kiếp, Tây Kết',
      summary: 'Trên đường chạy về nước, quân Thoát Hoan bị Trần Quốc Tuấn đánh bại ở Vạn Kiếp. Tướng Lý Hằng trúng tên độc. Sử chép tướng Lý Quán giấu Thoát Hoan vào một đồ đồng để chạy trốn. Ở Tây Kết, Toa Đô tử trận.',
      keyFacts: ['Trận Tây Kết diễn ra ngày 24/6/1285.', 'Tương truyền Phạm Ngũ Lão mải nghĩ việc nước, bị giáo đâm vào đùi mà không hay.'],
      quote: 'Múa giáo non sông trải mấy thu, Ba quân khí mạnh nuốt trôi trâu.',
      quoteBy: 'Thơ Phạm Ngũ Lão',
    },
  },

  // ------------------------------------------------------------------ lần thứ ba
  {
    id: 9,
    campaignNo: 3,
    stageCodes: ['chuan-bi-1287', 'van-don'],
    shortTitle: 'Vân Đồn',
    gameplayMode: 'combat-push',
    objectiveTarget: 10,
    skill: { name: 'Đốt thuyền', cooldown: 7, kind: 'water-strike' },
    bossName: 'Trương Văn Hổ',
    enemyTypes: [
      { kind: 'supply-ship', hp: 80, speed: 68, damage: 8 },
      { kind: 'ship', hp: 78, speed: 94, damage: 13, ranged: true },
    ],
    intro: [
      { who: 'rong-con', text: 'Cuối năm 1287, thủy quân Nguyên của Ô Mã Nhi đánh vào Vân Đồn. Phó tướng giữ Vân Đồn là Nhân Huệ Vương Trần Khánh Dư đánh không lợi, bị Thượng hoàng sai người xiềng giải về kinh.' },
      { who: 'tran-khanh-du', text: '“Lấy quân pháp mà xử, tôi cam chịu tội, nhưng xin khất hai, ba ngày, để mưu lập công rồi về chịu tội búa rìu cũng chưa muộn.”' },
      { who: 'tran-khanh-du', text: 'Thuyền chiến của giặc đã qua, thuyền chở lương của Trương Văn Hổ ắt theo sau. Thu quân lại, chờ đánh thuyền lương!' },
    ],
    tactic: {
      situation: 'Thuyền chiến của giặc đã đi xa. Đoàn thuyền lương vừa nặng vừa chậm.',
      options: [
        { id: 'a', text: 'Đuổi theo đánh thuyền chiến.', best: false, feedback: 'Thuyền chiến của giặc rất mạnh, đuổi theo dễ thua.' },
        { id: 'b', text: 'Chờ đánh đoàn thuyền lương.', best: true, feedback: 'Mất lương thì cả đội quân giặc phải đói.' },
        { id: 'c', text: 'Bỏ biển, lên bờ giữ trại.', best: false, feedback: 'Thuyền lương đi lọt thì giặc đủ ăn để ở lại lâu.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Quả nhiên thuyền lương kéo tới. Trần Khánh Dư đánh bại chúng, bắt được quân lương, khí giới của giặc nhiều không kể xiết.' },
      { who: 'tran-thanh-tong', text: '“Chỗ trông cậy của quân Nguyên là lương thảo khí giới, nay đã bị ta bắt được.” Tha tội cho Khánh Dư, thả tù binh về báo tin cho giặc!' },
    ],
    handbook: {
      title: 'Chiến thắng Vân Đồn',
      dateLabel: 'Cuối 12/1287 – đầu 1/1288',
      place: 'Vùng biển Vân Đồn',
      summary: 'Lần này giặc chở lương bằng đường biển. Thuyền chiến của Ô Mã Nhi đi trước, bỏ thuyền lương của Trương Văn Hổ lại phía sau. Trần Khánh Dư đánh tan đoàn thuyền lương ở Vân Đồn.',
      keyFacts: ['Trước đó ông để thuyền chiến giặc đi qua nên bị hỏi tội.', 'Mất lương, quân Nguyên ngày càng đói và chỉ muốn về nước.'],
      quote: 'Xin khất hai, ba ngày, để mưu lập công rồi về chịu tội búa rìu cũng chưa muộn.',
      quoteBy: 'Trần Khánh Dư',
    },
  },
  {
    id: 10,
    campaignNo: 3,
    stageCodes: ['van-kiep-1288'],
    shortTitle: 'Vạn Kiếp ban đêm',
    gameplayMode: 'stealth-sabotage',
    objectiveTarget: 4,
    skill: { name: 'Lặn xuống', cooldown: 6.5, kind: 'water-strike' },
    bossName: '',
    enemyTypes: [{ kind: 'ship', hp: 82, speed: 88, damage: 13, ranged: true }],
    intro: [
      { who: 'rong-con', text: 'Đầu năm 1288, mất thuyền lương, quân Nguyên kéo về co cụm ở Vạn Kiếp, đóng trong các trại gỗ. Đêm đêm quân ta đánh úp vào trại giặc.' },
      { who: 'rong-con', text: 'Tương truyền Yết Kiêu, gia thần của Trần Hưng Đạo, bơi lặn rất giỏi, từng lặn xuống đục thủng thuyền giặc.' },
      { who: 'yet-kieu', text: 'Đêm nay ta lặn tới bến thuyền giặc. Đèn thuyền tuần chiếu tới thì lặn sâu xuống!' },
    ],
    tactic: {
      situation: 'Giặc dựng rào gỗ quanh trại. Lương sắp hết, trời lại nóng.',
      options: [
        { id: 'a', text: 'Đêm nào cũng đánh lén, đục thuyền.', best: true, feedback: 'Giặc mất ngủ, mệt mỏi, phải tính chuyện rút về.' },
        { id: 'b', text: 'Ban ngày đánh thẳng vào hàng rào.', best: false, feedback: 'Hàng rào rất chắc, quân ta sẽ mất nhiều người.' },
        { id: 'c', text: 'Rút thật xa cho giặc nghỉ.', best: false, feedback: 'Giặc sẽ đi cướp thóc của dân quanh vùng.' },
      ],
    },
    outro: [
      { who: 'yet-kieu', text: 'Bốn thuyền giặc đã chìm!' },
      { who: 'rong-con', text: 'Bị đánh úp liên tục, lương sắp hết, trời lại nóng, các tướng Nguyên bàn nhau: “Quân có thể về, không thể giữ.” Thoát Hoan quyết định rút quân.' },
    ],
    handbook: {
      title: 'Yết Kiêu đục thuyền giặc',
      dateLabel: 'Tháng 2 – 3/1288',
      place: 'Vạn Kiếp',
      summary: 'Hết lương, giặc rút từ Thăng Long về Vạn Kiếp. Đêm nào quân ta cũng đánh lén vào trại. Dân gian kể Yết Kiêu bơi lặn rất giỏi, thường lặn xuống đục thủng thuyền giặc.',
      keyFacts: ['Yết Kiêu và Dã Tượng là hai người thân tín của Trần Hưng Đạo.', 'Giặc phải tính chuyện rút về nước theo hai đường thủy và bộ.'],
      quote: 'Chim hồng hộc muốn bay cao phải nhờ ở sáu trụ cánh.',
      quoteBy: 'Trần Hưng Đạo khen Yết Kiêu và Dã Tượng',
    },
  },
  {
    id: 11,
    campaignNo: 3,
    stageCodes: ['van-kiep-1288'],
    shortTitle: 'Nội Bàng',
    gameplayMode: 'council-plan',
    objectiveTarget: 5,
    skill: { name: 'Đẩy lùi giặc', cooldown: 7, kind: 'morale-burst' },
    bossName: '',
    enemyTypes: [{ kind: 'cavalry', hp: 72, speed: 134, damage: 13 }],
    tasks: {
      'nb-council': 'Lệnh của Trần Hưng Đạo: tách kỵ binh khỏi đoàn thuyền của giặc!',
      'nb-bridge': 'Cầu cống trên đường kỵ binh giặc đi đã bị phá!',
      'nb-trap1': 'Đường đi của kỵ binh giặc đã bị chặn!',
      'nb-ambush': 'Phục binh đã nấp sẵn ở cửa Nội Bàng!',
      'nb-signal': 'Tin đã báo cho các cánh quân!',
    },
    intro: [
      { who: 'rong-con', text: 'Cuối tháng 3/1288, Thoát Hoan quyết định rút quân theo hai ngả: thủy quân của Ô Mã Nhi, Phàn Tiếp theo đường sông ra biển; quân bộ do Thoát Hoan dẫn đi đường bộ về phía Lạng Sơn.' },
      { who: 'tran-hung-dao', text: 'Thoát Hoan sai Trình Bằng Phi đem kỵ binh đi trên bờ đón hộ tống thủy quân. Phá cầu, chặn đường, tách kỵ binh khỏi đoàn thuyền!' },
      { who: 'tran-hung-dao', text: 'Trên đường bộ, đặt phục binh ở cửa Nội Bàng chờ quân Thoát Hoan.' },
    ],
    tactic: {
      situation: 'Kỵ binh giặc đi dọc bờ sông để bảo vệ đoàn thuyền.',
      options: [
        { id: 'a', text: 'Phá cầu, đặt bẫy, đánh bất ngờ dọc đường.', best: true, feedback: 'Kỵ binh phải quay lại, đoàn thuyền không còn ai bảo vệ.' },
        { id: 'b', text: 'Để nguyên cầu, ra đánh thẳng với kỵ binh.', best: false, feedback: 'Có cầu, có đường tốt thì kỵ binh chạy rất nhanh.' },
        { id: 'c', text: 'Chỉ đứng chờ ở biên giới.', best: false, feedback: 'Kỵ binh sẽ theo thuyền tới tận Bạch Đằng và thấy bãi cọc của ta.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Bị sông chắn ngang, cầu cống bị phá, lại bị chặn đánh liên tục, kỵ binh của Trình Bằng Phi phải quay về. Đoàn thuyền Ô Mã Nhi đành đi một mình về phía sông Bạch Đằng.' },
      { who: 'rong-con', text: 'Còn quân bộ của Thoát Hoan, ngày 11/4/1288 lọt vào trận địa phục kích ở cửa Nội Bàng.' },
    ],
    handbook: {
      title: 'Chặn đường rút của giặc',
      dateLabel: 'Tháng 3 – 4/1288',
      place: 'Vạn Kiếp, Nội Bàng',
      summary: 'Quân ta phá cầu cống, chặn đường. Kỵ binh của Trình Bằng Phi đi đón hộ tống thủy quân bị chặn đánh liên tục, phải quay về. Quân bộ của Thoát Hoan lọt vào trận phục kích ở cửa Nội Bàng ngày 11/4/1288.',
      keyFacts: ['Vì thế đoàn thuyền Ô Mã Nhi phải đi một mình ra sông Bạch Đằng.'],
      quote: 'Quân có thể về, không thể giữ.',
      quoteBy: 'Tướng Nguyên Giả Nhược Ngu bàn',
    },
  },
  {
    id: 12,
    campaignNo: 3,
    stageCodes: ['bach-dang'],
    shortTitle: 'Bạch Đằng',
    gameplayMode: 'bach-dang-master',
    objectiveTarget: 8,
    skill: { name: 'Thả bè lửa', cooldown: 7.5, kind: 'fire-barrage' },
    bossName: 'Ô Mã Nhi',
    enemyTypes: [{ kind: 'ship', hp: 96, speed: 86, damage: 14, ranged: true }],
    intro: [
      { who: 'rong-con', text: 'Ngày 8 tháng 3 năm Mậu Tý (9/4/1288), đoàn thuyền Ô Mã Nhi tiến vào sông Bạch Đằng, vẫn mong đón được thuyền lương của Trương Văn Hổ.' },
      { who: 'tran-hung-dao', text: 'Ta đã cho đóng cọc gỗ dưới lòng sông Bạch Đằng, phủ cỏ lên trên. Nhân lúc nước triều lên, ra khiêu chiến rồi giả thua chạy, nhử giặc đuổi theo!' },
    ],
    tactic: {
      situation: 'Bãi cọc đã chìm dưới nước. Thuyền giặc đang tới.',
      options: [
        { id: 'a', text: 'Nhử giặc vào bãi cọc, chờ nước xuống rồi thả bè lửa.', best: true, feedback: 'Thuyền giặc mắc cọc, không chạy được nữa.' },
        { id: 'b', text: 'Thả bè lửa ngay khi nước còn cao.', best: false, feedback: 'Nước cao thì thuyền giặc đi qua cọc dễ dàng.' },
        { id: 'c', text: 'Để cọc cao hẳn lên mặt nước.', best: false, feedback: 'Giặc thấy cọc sẽ đi đường khác.' },
      ],
    },
    outro: [
      { who: 'rong-con', text: 'Nước triều xuống, thuyền giặc vướng cọc hết. Nguyễn Khoái chỉ huy quân Thánh dực dũng nghĩa bắt sống Bình chương Áo Lỗ Xích.' },
      { who: 'rong-con', text: 'Hai vua đem quân tiếp đến, quân Nguyên chết đuối nhiều không kể xiết, nước sông đỏ ngầu. Quân ta bắt được 400 chiếc thuyền; Đỗ Hành bắt được Ô Mã Nhi.' },
      { who: 'tran-nhan-tong', text: 'Dâng thắng trận ở Chiêu Lăng, ta làm thơ: “Xã tắc hai phen bon ngựa đá, Non sông ngàn thuở vững âu vàng.”' },
    ],
    epilogue: {
      context: 'Để giữ hòa, nhà Trần trả các tướng giặc bị bắt về nước. Trong đó có Ô Mã Nhi: quân của hắn từng đốt phá làng xóm và đào Chiêu Lăng, lăng mộ vua Trần Thái Tông.',
      prompt: 'Với Ô Mã Nhi, triều đình nhà Trần đã làm thế nào?',
      options: [
        { id: 'a', text: 'Chém hắn trước mặt sứ giả nhà Nguyên.', best: false, feedback: 'Nhà Nguyên sẽ lấy cớ đó để đánh tiếp.' },
        { id: 'b', text: 'Thả hắn về bình an.', best: false, feedback: 'Hắn quen đường biển nước ta, có thể quay lại đánh.' },
        { id: 'c', text: 'Cho thuyền đưa hắn về, rồi đục thuyền giữa đường.', best: true, feedback: 'Năm 1289, thuyền đắm và Ô Mã Nhi chết đuối. Về sau có người chê cách này là không giữ lời hứa.' },
      ],
    },
    handbook: {
      title: 'Chiến thắng Bạch Đằng',
      dateLabel: '9/4/1288',
      place: 'Sông Bạch Đằng',
      summary: 'Trần Hưng Đạo cho cắm cọc gỗ nhọn dưới lòng sông. Nước lên, quân ta ra đánh rồi giả thua để nhử giặc vào bãi cọc. Nước xuống, thuyền giặc mắc cọc, quân ta đánh tan cả đoàn thuyền.',
      keyFacts: ['Quân ta bắt được 400 chiếc thuyền; Ô Mã Nhi, Phàn Tiếp cùng nhiều tướng giặc bị bắt.', 'Nguyễn Khoái là một trong các tướng đánh trận này.'],
      quote: 'Khoan thư sức dân để làm kế sâu rễ bền gốc, đó là thượng sách giữ nước.',
      quoteBy: 'Trần Hưng Đạo',
    },
  },
];

/** Trận của một chặng; chặng chưa có trận riêng thì lấy trận đầu của lần kháng chiến đó */
export function chapterForStageCode(code?: string | null, campaignNo?: number): TopDownChapter {
  return TOPDOWN_CHAPTERS.find((c) => code && c.stageCodes.includes(code)) ?? TOPDOWN_CHAPTERS.find((c) => c.campaignNo === campaignNo) ?? TOPDOWN_CHAPTERS[0];
}

export function chapterById(id: number): TopDownChapter {
  return TOPDOWN_CHAPTERS.find((c) => c.id === id) ?? TOPDOWN_CHAPTERS[0];
}
