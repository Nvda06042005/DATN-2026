/**
 * Dữ liệu chuẩn 12 Chương Chiến Dịch 2D Top-Down, Cốt truyện Visual Novel, Lựa chọn Chiến thuật,
 * 12 trang Sổ Tay Sử Việt và Thang Quân Hàm lên Thượng Quốc Công.
 *
 * Nguồn lịch sử: "Lịch Sử Việt Nam Bằng Tranh — Bộ dày — Tập 5: Nhà Trần thắng giặc Nguyên Mông"
 * (Chủ biên: Trần Bạch Đằng; Biên soạn: Tôn Nữ Quỳnh Trân; Nhà xuất bản Trẻ, 2015).
 * Nhân vật người chơi "Minh Vũ" là tiểu tướng hư cấu dẫn dắt học sinh hòa mình vào các chiến dịch thật.
 */

export type DoctrineCode = 'nhu-che-cuong' | 'vuon-khong-nha-trong' | 'khoan-thu-suc-dan';

export type BattlefieldTheme =
  | 'binh-le-nguyen'
  | 'thang-long-phu-lo'
  | 'dong-bo-dau'
  | 'binh-than-dien-hong'
  | 'man-tro'
  | 'ham-tu'
  | 'chuong-duong'
  | 'van-kiep-tay-ket'
  | 'van-don'
  | 'luc-dau-dem'
  | 'noi-bang-chi-lang'
  | 'bach-dang';

export type MissionKind = 'defend-escort' | 'destroy-objectives' | 'defeat-boss' | 'hold-line' | 'sabotage-fleet' | 'tide-ambush';

/** 5 chế độ chơi 2D Top-Down riêng biệt giúp tránh lặp lại cảnh đánh nhau liên tục */
export type ChapterGameplayMode =
  | 'council-plan'      // Bàn kế sách & lên kế hoạch trực tiếp trên bản đồ 2D (Hội nghị Bình Than – Diên Hồng, Sa bàn Nội Bàng)
  | 'thanh-da'          // Thực thi kế Vườn không nhà trống (Thanh dã): sơ tán dân/kho lương & phá cầu cản địch
  | 'stealth-sabotage'  // Thủy đặc công lặn tàng hình tránh đèn tuần tra & đục đáy chiến thuyền đêm (Yết Kiêu)
  | 'bach-dang-master'  // Trận Bạch Đằng 4 giai đoạn: thủy triều rút -> cắm cọc -> triều lên nhử địch -> nước rút mắc bẫy & hỏa công (có hậu quả khi làm sai!)
  | 'combat-push';      // Chiến đấu / phục kích / hải chiến then chốt (Bình Lệ Nguyên, Đông Bộ Đầu, Hàm Tử, Chương Dương, Tây Kết, Vân Đồn)

export interface PlanTaskPoint {
  id: string;
  x: number;
  y: number;
  label: string;
  role: string;
  icon: 'scroll' | 'granary' | 'bridge' | 'banner' | 'trap' | 'king' | 'boat';
  actionText: string;
  doneText: string;
  portrait?: string;
}

export interface EpilogueDecision {
  title: string;
  context: string;
  prompt: string;
  options: [TacticalOption, TacticalOption, TacticalOption];
  historicalEnding: string;
}

export interface CampaignOverviewMeta {
  no: 1 | 2 | 3;
  title: string;
  years: string;
  tacticsSummary: string;
  keyBattlesSummary: string;
  color: string;
}

export const CAMPAIGN_OVERVIEWS: CampaignOverviewMeta[] = [
  {
    no: 1,
    title: 'Phần I · Kháng chiến lần thứ nhất (1258)',
    years: '1258',
    tacticsSummary: 'Quân Mông Cổ tiến vào Đại Việt; nhà Trần chủ động rời Thăng Long, phá cầu Phù Lỗ và thực hiện kế "vườn không nhà trống" (thanh dã) làm địch đói mệt suy yếu.',
    keyBattlesSummary: 'Phản công thắng lớn ở Đông Bộ Đầu (cuối tháng 1/1258), giải phóng Thăng Long, buộc quân Mông Cổ rút lui qua Quy Hóa ("giặc Phật").',
    color: '#166534',
  },
  {
    no: 2,
    title: 'Phần II · Kháng chiến lần thứ hai (1285)',
    years: '1285',
    tacticsSummary: 'Hội nghị Bình Than & Diên Hồng bàn kế quyết chiến; trước sức ép 50 vạn giặc, quân Trần tạm rút khỏi Thăng Long thực hiện kế "thanh dã", chấn chỉnh lực lượng rồi tổng phản công.',
    keyBattlesSummary: 'Thắng lớn tại Tây Kết, Hàm Tử, Chương Dương, Thăng Long và phục kích Vạn Kiếp; Toa Đô bị tiêu diệt, Thoát Hoan chui ống đồng tháo chạy về nước.',
    color: '#9a3412',
  },
  {
    no: 3,
    title: 'Phần III · Kháng chiến lần thứ ba (1287–1288)',
    years: '1287–1288',
    tacticsSummary: 'Chuẩn bị chu đáo, đánh vào hậu cần địch, kết hợp vườn không nhà trống, thủy đặc công quấy phá và chọn sông Bạch Đằng làm trận địa cọc ngầm quyết chiến theo con nước thủy triều.',
    keyBattlesSummary: 'Đánh tan 70 thuyền lương Trương Văn Hổ ở Vân Đồn (đầu 1288); Thoát Hoan rút chạy (3/1288); đại thắng sông Bạch Đằng (4/1288), bắt sống Ô Mã Nhi & Phàn Tiếp và xử lý khôn khéo hậu sự năm 1289.',
    color: '#8e1b1b',
  },
];

export const MODE_BADGE: Record<ChapterGameplayMode, { label: string; color: string; bg: string }> = {
  'council-plan': { label: 'Bàn kế sách & Lên kế hoạch', color: '#1d4ed8', bg: '#dbeafe' },
  'thanh-da': { label: 'Thanh dã · Vườn không nhà trống', color: '#9a3412', bg: '#ffedd5' },
  'stealth-sabotage': { label: 'Thủy đặc công lặn đục thuyền', color: '#0e7490', bg: '#cffafe' },
  'bach-dang-master': { label: 'Đại chiến Bạch Đằng · Thủy triều & Bãi cọc', color: '#991b1b', bg: '#fee2e2' },
  'combat-push': { label: 'Trận then chốt · Phản công', color: '#166534', bg: '#dcfce7' },
};

export interface DialogueLine {
  speaker: string;
  title: string;
  portrait: string;
  side: 'left' | 'right';
  text: string;
}

export interface TacticalOption {
  id: 'a' | 'b' | 'c';
  text: string;
  best: boolean;
  feedback: string;
  buffLabel?: string;
}

export interface TacticalDilemma {
  doctrine: DoctrineCode;
  doctrineName: string;
  situation: string;
  prompt: string;
  options: [TacticalOption, TacticalOption, TacticalOption];
  lesson: string;
}

export interface AllyGeneralSpec {
  id: string;
  name: string;
  title: string;
  portrait: string;
  robeColor: string;
  accentColor: string;
  hasSixWordBanner?: boolean;
  bannerText?: string;
  skillName: string;
  skillDesc: string;
  skillCooldown: number; // giây
  skillKind: 'shield-wave' | 'fire-barrage' | 'banner-charge' | 'morale-burst' | 'water-strike' | 'stake-trap';
}

export interface EnemyArchetype {
  name: string;
  kind: 'cavalry' | 'archer' | 'infantry' | 'ship' | 'supply-ship' | 'boss';
  hp: number;
  speed: number;
  damage: number;
  ranged?: boolean;
  color: string;
  accent: string;
  radius: number;
}

export interface HandbookPage {
  chapter: number;
  title: string;
  dateLabel: string;
  place: string;
  summary: string;
  keyFacts: string[];
  quote: string;
  quoteBy: string;
  pdfRef: string;
}

export interface TopDownChapter {
  id: number; // 1..12
  campaignNo: 1 | 2 | 3;
  campaignLabel: string;
  stageCodes: string[];
  title: string;
  shortTitle: string;
  dateLabel: string;
  place: string;
  theme: BattlefieldTheme;
  gameplayMode: ChapterGameplayMode;
  missionKind: MissionKind;
  objectiveLabel: string;
  objectiveTarget: number;
  timeLimitSec: number;
  /** Các điểm tương tác bàn kế sách / kho lương thanh dã / nhịp cầu / hầm chông (cho chế độ không chỉ đánh nhau) */
  planTasks?: PlanTaskPoint[];
  /** Tình huống hậu sự đặc biệt sau chiến thắng (dành cho việc bắt giam & xử lý Ô Mã Nhi năm 1289 ở Chương 12) */
  epilogueDecision?: EpilogueDecision;
  ally: AllyGeneralSpec;
  secondaryAlly?: { name: string; portrait: string; robeColor: string; accentColor: string };
  bossName: string;
  bossTitle: string;
  bossPortrait: string;
  enemyTypes: EnemyArchetype[];
  introDialogue: DialogueLine[];
  tactical: TacticalDilemma;
  outroDialogue: DialogueLine[];
  handbook: HandbookPage;
}

export interface MilitaryRank {
  level: number;
  minCleared: number;
  name: string;
  badgeText: string;
  desc: string;
  color: string;
}

export const DOCTRINE_META: Record<DoctrineCode, { name: string; color: string; bg: string; summary: string }> = {
  'nhu-che-cuong': {
    name: 'Lấy nhu chế cương',
    color: '#0f5e2c',
    bg: '#e5f5eb',
    summary: 'Tránh chỗ mạnh của giặc, bảo toàn chủ lực, đợi địch mệt mỏi sơ hở mới tung đòn quyết định.',
  },
  'vuon-khong-nha-trong': {
    name: 'Vườn không nhà trống',
    color: '#9a3412',
    bg: '#ffedd5',
    summary: 'Chủ động rời kinh thành, cất giấu lương thảo để cắt đứt nguồn tiếp tế tại chỗ của quân xâm lược.',
  },
  'khoan-thu-suc-dan': {
    name: 'Khoan thư sức dân',
    color: '#8e1b1b',
    bg: '#fee2e2',
    summary: 'Đoàn kết vua tôi, quân dân một lòng như cha với con — kế sâu rễ bền gốc giữ nước muôn đời.',
  },
};

export const MILITARY_RANKS: MilitaryRank[] = [
  { level: 0, minCleared: 0, name: 'Tiểu tốt Đông A', badgeText: 'Bậc 1/8', desc: 'Mới tòng quân cùng Minh Vũ bảo vệ biên cương.', color: '#6b5638' },
  { level: 1, minCleared: 1, name: 'Đội trưởng Thánh Dực', badgeText: 'Bậc 2/8', desc: 'Lập công trận đầu, giữ vững hàng ngũ quân Trần.', color: '#1f7a3e' },
  { level: 2, minCleared: 3, name: 'Hiệu úy Tiên phong', badgeText: 'Bậc 3/8', desc: 'Chinh phục kháng chiến lần thứ nhất (1258).', color: '#15803d' },
  { level: 3, minCleared: 5, name: 'Đô úy Thủy bộ', badgeText: 'Bậc 4/8', desc: 'Dũng cảm giữ chốt chiến lược trên sông Hồng.', color: '#0369a1' },
  { level: 4, minCleared: 7, name: 'Phó Đô tướng quân', badgeText: 'Bậc 5/8', desc: 'Phá vỡ phòng tuyến giặc ở Hàm Tử – Chương Dương.', color: '#b45309' },
  { level: 5, minCleared: 9, name: 'Thượng tướng Thái sư', badgeText: 'Bậc 6/8', desc: 'Cắt đứt huyết mạch lương thảo giặc ở Vân Đồn.', color: '#c2410c' },
  { level: 6, minCleared: 11, name: 'Quốc công Tiết chế', badgeText: 'Bậc 7/8', desc: 'Chỉ huy ba quân vào trận quyết chiến cuối cùng.', color: '#991b1b' },
  { level: 7, minCleared: 12, name: 'Đại vương Thượng Quốc Công', badgeText: 'Tối cao · 8/8', desc: 'Hoàn thành trọn vẹn 12 chương chiến dịch & 12 trang Sổ Tay Sử Việt!', color: '#b45309' },
];

export function rankForCleared(clearedCount: number): { current: MilitaryRank; next: MilitaryRank | null } {
  let current = MILITARY_RANKS[0];
  for (const r of MILITARY_RANKS) {
    if (clearedCount >= r.minCleared) current = r;
  }
  const idx = MILITARY_RANKS.findIndex((r) => r.level === current.level);
  return { current, next: MILITARY_RANKS[idx + 1] ?? null };
}

export const TOPDOWN_CHAPTERS: TopDownChapter[] = [
  // ========================================================================= CHƯƠNG 1
  {
    id: 1,
    campaignNo: 1,
    campaignLabel: 'Kháng chiến lần I (1258)',
    stageCodes: ['binh-le-nguyen'],
    title: 'Chương 1: Rạch Bình Lệ Nguyên',
    shortTitle: 'Bình Lệ Nguyên',
    dateLabel: '17/1/1258',
    place: 'Cánh đồng Bình Lệ Nguyên – Bến Lãnh Mỹ (Mê Linh, Vĩnh Phúc)',
    theme: 'binh-le-nguyen',
    gameplayMode: 'combat-push',
    missionKind: 'defend-escort',
    objectiveLabel: 'Đẩy lùi tiên phong Mông Cổ, hộ giá Vua Trần Thái Tông xuống bến thuyền Lãnh Mỹ',
    objectiveTarget: 10,
    timeLimitSec: 120,
    ally: {
      id: 'le-tan',
      name: 'Lê Tần (Lê Phụ Trần)',
      title: 'Dũng tướng hộ giá',
      portrait: 'le-phu-tran',
      robeColor: '#2d5784',
      accentColor: '#e2ecf7',
      skillName: 'Ván Thuyền Che Tên',
      skillDesc: 'Dựng khiên ván thuyền tạo lá chắn bất khả xâm phạm & hất văng kỵ binh xung quanh.',
      skillCooldown: 7,
      skillKind: 'shield-wave',
    },
    secondaryAlly: { name: 'Vua Trần Thái Tông', portrait: 'tran-thai-tong', robeColor: '#d99a06', accentColor: '#b3261e' },
    bossName: 'Trê Trếch Đu',
    bossTitle: 'Tướng tiên phong Mông Cổ',
    bossPortrait: 'ngot-luong-hop-thai',
    enemyTypes: [
      { name: 'Kỵ binh Mông Cổ', kind: 'cavalry', hp: 52, speed: 128, damage: 10, color: '#5c3d2e', accent: '#c9a227', radius: 17 },
      { name: 'Kỵ xạ A Châu', kind: 'archer', hp: 40, speed: 108, damage: 9, ranged: true, color: '#6b2f2f', accent: '#f0b849', radius: 15 },
    ],
    introDialogue: [
      {
        speaker: 'Vua Trần Thái Tông',
        title: 'Hoàng đế Đại Việt',
        portrait: 'tran-thai-tong',
        side: 'left',
        text: 'Ngột Lương Hợp Thai đã vượt biên giới tiến tới đồng Bình Lệ Nguyên. Nơi đây nhiều rạch cắt ngang như chiến hào thiên nhiên, thuyền chiến đã giấu sẵn ở bến Lãnh Mỹ.',
      },
      {
        speaker: 'Lê Tần',
        title: 'Dũng tướng hộ giá',
        portrait: 'le-phu-tran',
        side: 'left',
        text: 'Minh Vũ! Kỵ xạ của A Châu bắn tên vào mắt voi chiến làm đội hình rối loạn, còn tướng tiên phong Trê Trếch Đu đang vòng xuống bến sông hòng cướp thuyền!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Thần xin theo sát tướng quân Lê Tần! Nhưng thế giặc đang rất mạnh, ta nên dốc toàn quân đánh một trận sống mái hay bảo toàn lực lượng lui về bến thuyền?',
      },
    ],
    tactical: {
      doctrine: 'nhu-che-cuong',
      doctrineName: 'Lấy nhu chế cương',
      situation: 'Kỵ binh Mông Cổ thiện chiến ập tới trước mặt, voi chiến hoảng loạn trước mưa tên; trong khi thuyền chiến của quân Trần vẫn còn nguyên tại bến Lãnh Mỹ.',
      prompt: 'Là người tham mưu bên cạnh Vua Trần Thái Tông và Lê Tần, em chọn kế sách nào?',
      options: [
        {
          id: 'a',
          text: 'Điều hết quân từ Thăng Long lên đánh một trận sống mái quyết thắng ngay.',
          best: false,
          feedback: 'Lê Tần đã can ngăn: dốc toàn lực khi thế bất lợi chẳng khác nào "con bạc vét đồng tiền cuối cùng quăng vào chiếu bạc, tai họa cháy túi là tất nhiên"!',
        },
        {
          id: 'b',
          text: 'Chủ động chặn kỵ binh Trê Trếch Đu, lấy ván thuyền che tên hộ giá vua rút có trật tự về bến Lãnh Mỹ.',
          best: true,
          feedback: 'Chuẩn xác! Giữ được thuyền và chủ lực là nền tảng của nghệ thuật "Lấy nhu chế cương" — lùi một bước để chuẩn bị phản công.',
          buffLabel: '+25% Giáp hộ giá & Hồi nhanh Ván Thuyền Che Tên',
        },
        {
          id: 'c',
          text: 'Bỏ thuyền ở bến Lãnh Mỹ rồi tản quân chạy bộ về Thăng Long.',
          best: false,
          feedback: 'Trên đồng bằng bộ binh không chạy nhanh bằng kỵ binh Mông Cổ; ngược lại thủy quân là sở trường vượt trội giúp quân Trần thoát hiểm.',
        },
      ],
      lesson: 'Ngày 17/1/1258, nhờ địa hình nhiều rạch ở Bình Lệ Nguyên và sự điềm tĩnh của Lê Tần lấy ván thuyền che tên, vua Trần Thái Tông cùng chủ lực rút an toàn bằng đường thủy.',
    },
    outroDialogue: [
      {
        speaker: 'Lê Tần',
        title: 'Dũng tướng hộ giá',
        portrait: 'le-phu-tran',
        side: 'left',
        text: 'Tấm ván thuyền chi chít mũi tên như lông chim, nhưng thuyền rồng đã xuôi dòng an toàn! Trê Trếch Đu không cướp được thuyền, chủ lực của ta vẫn vẹn nguyên!',
      },
      {
        speaker: 'Vua Trần Thái Tông',
        title: 'Hoàng đế Đại Việt',
        portrait: 'tran-thai-tong',
        side: 'left',
        text: 'Minh Vũ và Lê Tần lập công đầu hộ giá! Còn thuyền, còn quân thì còn ngày quét sạch giặc Mông Cổ. Truyền lệnh rút về cầu Phù Lỗ chặn bước truy kích!',
      },
    ],
    handbook: {
      chapter: 1,
      title: 'Trận Bình Lệ Nguyên & Dũng tướng Lê Tần',
      dateLabel: '17/1/1258 (12 tháng Chạp năm Đinh Tỵ)',
      place: 'Bình Lệ Nguyên – Bến Lãnh Mỹ (Mê Linh, Hà Nội)',
      summary: 'Ngột Lương Hợp Thai chỉ huy quân Mông Cổ từ Đại Lý tiến xuống, chia cánh A Châu đánh tập hậu và Trê Trếch Đu cướp thuyền. Vua Trần Thái Tông thân chinh đón đánh giữa cánh đồng nhiều rạch. Khi voi ngựa hoảng loạn vì mưa tên, Lê Tần can vua đừng đánh ván dốc túi và vớ tấm ván thuyền che tên hộ giá xuôi dòng an toàn.',
      keyFacts: [
        'Bình Lệ Nguyên nằm giữa sông Thao và sông Cà Lồ, nhiều rạch cắt ngang tiện ẩn quân và rút lui.',
        'Thuyền quân Trần giấu tại bến Lãnh Mỹ giúp toàn bộ chủ lực thoát khỏi vòng vây kỵ binh.',
        'Sau chiến thắng, vua đổi tên Lê Tần thành Lê Phụ Trần (người họ Lê phò tá nhà Trần).',
      ],
      quote: 'Nếu bây giờ mà ta dốc hết lực lượng ra cố đánh thì chẳng khác nào một con bạc vét hết đồng tiền cuối cùng quăng vào chiếu bạc.',
      quoteBy: 'Lê Tần tâu Vua Trần Thái Tông',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 73–88 (sách tr. 71–86)',
    },
  },

  // ========================================================================= CHƯƠNG 2
  {
    id: 2,
    campaignNo: 1,
    campaignLabel: 'Kháng chiến lần I (1258)',
    stageCodes: ['vuon-khong-nha-trong'],
    title: 'Chương 2: Cầu Phù Lỗ & Vườn Không Nhà Trống',
    shortTitle: 'Phù Lỗ – Thăng Long',
    dateLabel: '18 – 27/1/1258',
    place: 'Cầu Phù Lỗ (sông Cà Lồ) & Kinh thành Thăng Long',
    theme: 'thang-long-phu-lo',
    gameplayMode: 'thanh-da',
    missionKind: 'destroy-objectives',
    objectiveLabel: 'Thực thi kế Thanh dã (Vườn không nhà trống): sơ tán 3 kho lương Thăng Long xuống thuyền, gặp Trần Thủ Độ bàn kế Thiên Mạc và phá 2 nhịp cầu Phù Lỗ!',
    objectiveTarget: 6,
    timeLimitSec: 160,
    planTasks: [
      { id: 'kho-1', x: 255, y: 245, label: 'Kho thóc Cửa Bắc Thăng Long', role: 'Kho lương triều đình', icon: 'granary', actionText: 'Chuyển hết thóc xuống thuyền xuôi Thiên Mạc', doneText: 'Đã dọn sạch Kho Cửa Bắc! Giặc tới sẽ chỉ thấy kho trống.' },
      { id: 'kho-2', x: 280, y: 455, label: 'Chợ phố & kho dân cư', role: 'Bà Linh Từ tổ chức sơ tán', icon: 'granary', actionText: 'Đưa dân lành & lương thực rời kinh thành', doneText: 'Dân chúng Thăng Long đã rút an toàn về vùng quê!' },
      { id: 'kho-3', x: 260, y: 655, label: 'Kho vũ khí & muối gạo', role: 'Hậu cần quân Trần', icon: 'boat', actionText: 'Chất khí giới nhẹ lên thuyền đưa về sông Thiên Mạc', doneText: 'Đã chuyển xong toàn bộ lương thảo, vũ khí về hậu phương!' },
      { id: 'thudo-plan', x: 485, y: 585, label: 'Bàn kế sách cùng Thái sư Trần Thủ Độ', role: 'Sông Thiên Mạc · Quyết tâm kháng chiến', icon: 'scroll', actionText: 'Khẳng định quyết tâm giữ nước, bác bỏ kế “nhập Tống”', doneText: 'Trần Thủ Độ tâu: “Đầu thần chưa rơi xuống đất, bệ hạ đừng lo!”' },
      { id: 'cau-1', x: 705, y: 405, label: 'Nhịp Tây Cầu Phù Lỗ', role: 'Chặn kỵ binh vượt sông Cà Lồ', icon: 'bridge', actionText: 'Chặt dây cột & đốt sập nhịp cầu phía Tây', doneText: 'Nhịp Tây Cầu Phù Lỗ đã sập xuống sông Cà Lồ!' },
      { id: 'cau-2', x: 785, y: 465, label: 'Nhịp Đông Cầu Phù Lỗ', role: 'Phòng tuyến Phú Lương hầu', icon: 'bridge', actionText: 'Phá nốt nhịp Đông & lập chướng ngại bờ nam', doneText: 'Cầu Phù Lỗ đã bị cắt đứt hoàn toàn — kế Thanh dã toàn thắng!' },
    ],
    ally: {
      id: 'tran-thu-do',
      name: 'Thái sư Trần Thủ Độ',
      title: 'Thái sư nhà Trần',
      portrait: 'tran-thu-do',
      robeColor: '#6b2f6b',
      accentColor: '#f6c445',
      skillName: 'Khí Phách Thái Sư',
      skillDesc: 'Hô vang khẩu lệnh "Đầu thần chưa rơi xuống đất!" làm khiếp vía quân địch, tăng mạnh sức công & tốc chạy.',
      skillCooldown: 8,
      skillKind: 'morale-burst',
    },
    bossName: 'Tướng Kỵ Binh Mông Cổ',
    bossTitle: 'Đội dò sông Cà Lồ',
    bossPortrait: 'ngot-luong-hop-thai',
    enemyTypes: [
      { name: 'Kỵ binh dò nước', kind: 'cavalry', hp: 56, speed: 126, damage: 11, color: '#5c3d2e', accent: '#d97706', radius: 17 },
      { name: 'Lính cướp lương', kind: 'infantry', hp: 48, speed: 102, damage: 10, color: '#6b3e26', accent: '#cbd5e1', radius: 16 },
    ],
    introDialogue: [
      {
        speaker: 'Thái sư Trần Thủ Độ',
        title: 'Thái sư Đại Việt',
        portrait: 'tran-thu-do',
        side: 'left',
        text: 'Kỵ binh Mông Cổ hành quân nhanh nhưng mang rất ít lương, chỉ trông vào cướp bóc! Bà Linh Từ đã thu xếp cho dân chúng và hoàng gia rút khỏi Thăng Long.',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Thưa Thái sư, kỵ binh giặc đang tiến tới cầu Phù Lỗ trên sông Cà Lồ! Lại nghe có kẻ trong triều hoảng sợ viết hai chữ "nhập Tống" khuyên chạy lánh!',
      },
      {
        speaker: 'Thái sư Trần Thủ Độ',
        title: 'Thái sư Đại Việt',
        portrait: 'tran-thu-do',
        side: 'left',
        text: '"Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo gì khác!" Minh Vũ, cùng ta giữ phòng tuyến bờ nam Phù Lỗ, dọn sạch kho lương để Thăng Long thành vườn không nhà trống!',
      },
    ],
    tactical: {
      doctrine: 'vuon-khong-nha-trong',
      doctrineName: 'Vườn không nhà trống',
      situation: 'Quân Mông Cổ sắp áp sát Thăng Long. Chúng vượt sông bằng cách bắn tên dò chỗ cạn nhưng hoàn toàn không mang theo đội dân phu chở lương thực.',
      prompt: 'Để bẻ gãy thế mạnh kỵ binh Mông Cổ khi chúng tiến vào kinh thành, kế sách thượng đẳng là gì?',
      options: [
        {
          id: 'a',
          text: 'Đóng chặt cửa thành Thăng Long cố thủ trong thành chờ giặc tự rút.',
          best: false,
          feedback: 'Cố thủ trong thành sẽ bị kỵ binh Mông Cổ vây kín và triệt đường lương thảo, mất hết quyền chủ động.',
        },
        {
          id: 'b',
          text: 'Phá cầu Phù Lỗ cản bước, chủ động rút khỏi Thăng Long và cất giấu sạch lương thảo ("Vườn không nhà trống").',
          best: true,
          feedback: 'Tuyệt vời! Khi giặc chiếm được tòa thành trống rỗng không cướp được hạt thóc nào, chúng sẽ đói mệt và tự suy sụp nhanh chóng.',
          buffLabel: '+25% Sát thương cản giặc & Tăng tốc chạy toàn đội',
        },
        {
          id: 'c',
          text: 'Sang đất Tống cầu viện và nhường lại Thăng Long.',
          best: false,
          feedback: 'Trần Nhật Hạo từng hoảng sợ viết hai chữ "nhập Tống", nhưng Thái sư Trần Thủ Độ đã kiên quyết bác bỏ để giữ vững độc lập dân tộc.',
        },
      ],
      lesson: 'Kế "Vườn không nhà trống" cùng khí phách kiên cường của Thái sư Trần Thủ Độ và công lao hậu cần của bà Linh Từ đã đẩy quân Mông Cổ vào cảnh khốn đốn vì thiếu lương.',
    },
    outroDialogue: [
      {
        speaker: 'Thái sư Trần Thủ Độ',
        title: 'Thái sư Đại Việt',
        portrait: 'tran-thu-do',
        side: 'left',
        text: 'Cầu Phù Lỗ đã phá, lương thảo Thăng Long đã chuyển hết về xuôi! Ngột Lương Hợp Thai vào kinh thành chỉ thấy nhà không vườn trống, chẳng mấy ngày nữa giặc sẽ đói lả!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Toàn dân đang góp gạo, bà Linh Từ cùng dân làng thu gom rèn thêm giáo mác ở sông Thiên Mạc. Thời cơ phản công sắp đến rồi!',
      },
    ],
    handbook: {
      chapter: 2,
      title: 'Cầu Phù Lỗ, Vườn Không Nhà Trống & Khí Phách Trần Thủ Độ',
      dateLabel: '18 – 27/1/1258',
      place: 'Cầu Phù Lỗ (sông Cà Lồ), Thăng Long & Sông Thiên Mạc (Hưng Yên)',
      summary: 'Quân Trần phá cầu Phù Lỗ lập phòng tuyến bờ nam; Phú Lương hầu hy sinh chặn địch giúp đại quân lui an toàn về Thiên Mạc. Bà Linh Từ tổ chức sơ tán hoàng gia, lo lương thảo binh khí. Thăng Long trở thành vườn không nhà trống khiến quân Mông Cổ cạn lương. Khi Trần Nhật Hạo viết "nhập Tống", Thái sư Trần Thủ Độ khẳng khái giữ vững ý chí kháng chiến.',
      keyFacts: [
        'Kỵ binh Mông Cổ bắn tên xuống sông Cà Lồ dò chỗ cạn để vượt sông sau khi cầu Phù Lỗ bị phá.',
        'Thực hiện triệt để "Vườn không nhà trống", giặc chiếm kinh thành nhưng kho tàng trống rỗng.',
        'Bà Linh Từ (vợ Trần Thủ Độ) vận động nhân dân góp gạo, gom vũ khí giúp quân Trần nhanh chóng hồi phục sức mạnh.',
      ],
      quote: 'Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo gì khác.',
      quoteBy: 'Thái sư Trần Thủ Độ tâu vua trên sông Thiên Mạc',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 89–98 (sách tr. 87–96)',
    },
  },

  // ========================================================================= CHƯƠNG 3
  {
    id: 3,
    campaignNo: 1,
    campaignLabel: 'Kháng chiến lần I (1258)',
    stageCodes: ['dong-bo-dau'],
    title: 'Chương 3: Đêm Phản Công Đông Bộ Đầu',
    shortTitle: 'Đông Bộ Đầu',
    dateLabel: '29/1/1258 (24 tháng Chạp)',
    place: 'Bến Đông Bộ Đầu bên sông Hồng (phía trên cầu Long Biên, Hà Nội)',
    theme: 'dong-bo-dau',
    gameplayMode: 'combat-push',
    missionKind: 'defeat-boss',
    objectiveLabel: 'Ngược dòng sông Hồng đánh úp bến Đông Bộ Đầu, đánh tan đại doanh Ngột Lương Hợp Thai',
    objectiveTarget: 12,
    timeLimitSec: 125,
    ally: {
      id: 'tran-thai-tong',
      name: 'Vua Trần Thái Tông',
      title: 'Đích thân ngự lâu thuyền tổng phản công',
      portrait: 'tran-thai-tong',
      robeColor: '#d99a06',
      accentColor: '#b3261e',
      skillName: 'Lâu Thuyền Đốc Chiến',
      skillDesc: 'Hồi trống lệnh lâu thuyền dội lửa tấn công diện rộng vào đội hình địch đang hoang mang.',
      skillCooldown: 7.5,
      skillKind: 'fire-barrage',
    },
    secondaryAlly: { name: 'Lê Tần', portrait: 'le-phu-tran', robeColor: '#2d5784', accentColor: '#e2ecf7' },
    bossName: 'Ngột Lương Hợp Thai',
    bossTitle: 'Chủ tướng Mông Cổ',
    bossPortrait: 'ngot-luong-hop-thai',
    enemyTypes: [
      { name: 'Kỵ binh đói lương', kind: 'cavalry', hp: 54, speed: 118, damage: 11, color: '#5c3d2e', accent: '#e5a93c', radius: 17 },
      { name: 'Vệ binh Mông Cổ', kind: 'infantry', hp: 60, speed: 98, damage: 12, color: '#4a2c2a', accent: '#f59e0b', radius: 16 },
    ],
    introDialogue: [
      {
        speaker: 'Vua Trần Thái Tông',
        title: 'Hoàng đế Đại Việt',
        portrait: 'tran-thai-tong',
        side: 'left',
        text: 'Tết Nguyên Đán cận kề, quân Mông Cổ ở Thăng Long đã cạn sạch lương ăn, sĩ khí rệu rã! Đêm nay ngày 24 tháng Chạp, trẫm cùng Thái tử Hoảng đích thân ngự lâu thuyền ngược sông Hồng phản công!',
      },
      {
        speaker: 'Lê Tần',
        title: 'Dũng tướng hộ giá',
        portrait: 'le-phu-tran',
        side: 'left',
        text: 'Bến Đông Bộ Đầu là nơi đại doanh giặc đóng sát mép sông! Đánh úp bất ngờ lúc trời tối sẽ khiến kỵ binh Mông Cổ không kịp trở tay!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Toàn quân đã lên chiến thuyền, giáo mác sáng rực ánh đuốc! Xin bệ hạ hạ lệnh tổng tấn công giải phóng Thăng Long!',
      },
    ],
    tactical: {
      doctrine: 'nhu-che-cuong',
      doctrineName: 'Lấy nhu chế cương',
      situation: 'Sau nhiều ngày gặp vườn không nhà trống, quân Mông Cổ ở Thăng Long đói mệt, chỉ mải đi kiếm lương, không đề phòng thủy quân Đại Việt phản công.',
      prompt: 'Thời điểm và cách đánh nào tối ưu nhất cho đòn quyết định tại Đông Bộ Đầu?',
      options: [
        {
          id: 'a',
          text: 'Dùng thủy quân từ Thiên Mạc bí mật ngược sông Hồng, đánh úp chớp nhoáng vào Đông Bộ Đầu lúc giặc đói mệt.',
          best: true,
          feedback: 'Hoàn hảo! Kết hợp yếu tố bất ngờ với lợi thế thủy quân đánh thẳng vào quân địch đang kiệt sức vì thiếu lương đã tạo nên đại thắng Đông Bộ Đầu.',
          buffLabel: '+30% Sát thương tập kích đêm & Hỏa lực lâu thuyền',
        },
        {
          id: 'b',
          text: 'Chờ qua Tết Nguyên Đán, đợi quân Mông Cổ cướp đủ lương hồi sức rồi mới thách đấu.',
          best: false,
          feedback: 'Bỏ lỡ thời cơ khi giặc đang yếu nhất sẽ giúp kỵ binh Mông Cổ củng cố lại đội ngũ.',
        },
        {
          id: 'c',
          text: 'Gửi chiến thư hẹn ngày giờ dàn trận trên đồng bằng rộng.',
          best: false,
          feedback: 'Dàn trận trên đồng bằng rộng đúng vào sở trường kỵ binh của giặc, trái với tư duy "Lấy nhu chế cương".',
        },
      ],
      lesson: 'Ngày 24 tháng Chạp (29/1/1258), trận phản công chớp nhoáng tại Đông Bộ Đầu đã đánh tan quân Mông Cổ, giải phóng Thăng Long và kết thúc thắng lợi cuộc kháng chiến lần thứ nhất.',
    },
    outroDialogue: [
      {
        speaker: 'Vua Trần Thái Tông',
        title: 'Hoàng đế Đại Việt',
        portrait: 'tran-thai-tong',
        side: 'left',
        text: 'Ngột Lương Hợp Thai đã bỏ trại tháo chạy về Vân Nam! Qua châu Quy Hóa còn bị chủ trại Hà Bổng phục kích đến mức không dám cướp bóc dọc đường, dân ta cười gọi là "giặc Phật"!',
      },
      {
        speaker: 'Lê Tần',
        title: 'Lê Phụ Trần',
        portrait: 'le-phu-tran',
        side: 'left',
        text: 'Mùng Một Tết Mậu Ngọ, Thăng Long ca khúc khải hoàn! Minh Vũ, cuộc kháng chiến lần thứ nhất toàn thắng rồi, nhưng đế quốc Nguyên Mông phương Bắc vẫn chưa từ bỏ dã tâm đâu!',
      },
    ],
    handbook: {
      chapter: 3,
      title: 'Đại Thắng Đông Bộ Đầu — Giải Phóng Thăng Long',
      dateLabel: '29/1/1258 (24 tháng Chạp năm Đinh Tỵ)',
      place: 'Bến Đông Bộ Đầu (nay thuộc dốc Hàng Than, phía trên cầu Long Biên, Hà Nội)',
      summary: 'Chớp thời cơ quân Mông Cổ đói mệt vì vườn không nhà trống, Vua Trần Thái Tông cùng Thái tử Hoảng ngự lâu thuyền ngược sông Hồng từ Thiên Mạc đánh úp Đông Bộ Đầu. Quân Mông Cổ đại bại tháo chạy, đến châu Quy Hóa lại bị chủ trại Hà Bổng phục kích tơi tả, chạy không dám cướp phá nên dân gian gọi mỉa là "giặc Phật".',
      keyFacts: [
        'Quân Đại Việt giải phóng hoàn toàn Thăng Long ngay trước thềm Tết Nguyên Đán Mậu Ngọ (1258).',
        'Ấn báu và ấn mật dụng đều được tìm lại nguyên vẹn; mùng 1 Tết nhà vua định công ban thưởng.',
        'Lê Tần được vua ban tên Lê Phụ Trần; sau đó đi sứ định lệ bang giao mềm dẻo giữ 27 năm hòa bình.',
      ],
      quote: 'Trận quyết chiến chỉ xảy ra trong chốc lát. Quân ta khí thế đang hăng, càng đánh càng dũng mãnh khiến quân Mông Cổ khiếp sợ mà tháo chạy.',
      quoteBy: 'Lịch Sử Việt Nam Bằng Tranh Tập 5',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 99–103 (sách tr. 97–101)',
    },
  },

  // ========================================================================= CHƯƠNG 4
  {
    id: 4,
    campaignNo: 2,
    campaignLabel: 'Kháng chiến lần II (1285)',
    stageCodes: ['binh-than', 'dien-hong'],
    title: 'Chương 4: Bình Than & Cờ Sáu Chữ Vàng',
    shortTitle: 'Bình Than – Diên Hồng',
    dateLabel: 'Cuối 1282 – Đầu 1285',
    place: 'Bến Bình Than (sông Lục Đầu) & Điện Diên Hồng',
    theme: 'binh-than-dien-hong',
    gameplayMode: 'council-plan',
    missionKind: 'destroy-objectives',
    objectiveLabel: 'Đi khắp Bến Bình Than & Điện Diên Hồng để bàn kế sách, hòa giải tướng lĩnh, trao ấn Vân Đồn, tiếp lửa Trần Quốc Toản và quyết nghị “Quyết chiến!”',
    objectiveTarget: 5,
    timeLimitSec: 180,
    planTasks: [
      { id: 'bt-king', x: 255, y: 215, label: 'Lầu thuyền Vua Trần Nhân Tông', role: 'Chủ trì Hội nghị Bình Than (1282)', icon: 'king', actionText: 'Bác bỏ mưu mượn đường của nhà Nguyên, nhận lệnh Quốc công Tiết chế', doneText: 'Vua Nhân Tông trao ấn Quốc công Tiết chế cho Trần Quốc Tuấn!' },
      { id: 'bt-bath', x: 560, y: 245, label: 'Thuyền hòa giải Quốc Tuấn – Quang Khải', role: 'Gạt hiềm khích gia tộc vì đại nghĩa', icon: 'scroll', actionText: 'Dự lễ tắm nước thơm gắn kết hai vị chủ tướng nhà Trần', doneText: 'Quốc Tuấn & Quang Khải đồng lòng: trên dưới một bụng!' },
      { id: 'bt-khanhdu', x: 930, y: 265, label: 'Bến thuyền Trần Khánh Dư', role: 'Phục chức Phó Đô tướng quân', icon: 'boat', actionText: 'Truyền chiếu tha tội và giao trọng trách giữ cửa biển Vân Đồn', doneText: 'Trần Khánh Dư lĩnh ấn trấn giữ vùng biển Vân Đồn!' },
      { id: 'bt-quoctoan', x: 520, y: 565, label: 'Đội nghĩa binh Trần Quốc Toản', role: 'Cờ 6 chữ vàng “Phá cường địch, báo hoàng ân”', icon: 'banner', actionText: 'Hội quân cùng Hoài Văn hầu 16 tuổi & thích chữ “Sát Thát”', doneText: 'Hơn ngàn nghĩa binh cờ 6 chữ vàng bừng bừng khí thế Sát Thát!' },
      { id: 'dh-hall', x: 1090, y: 535, label: 'Điện Diên Hồng — Hội nghị Bô lão', role: 'Ý chí toàn dân (Tháng 12/1284)', icon: 'king', actionText: 'Hỏi kế các bô lão cả nước: “Nên hòa hay nên chiến?”', doneText: 'Muôn bô lão đồng thanh vang dội: “QUYẾT CHIẾN! QUYẾT CHIẾN!”' },
    ],
    ally: {
      id: 'tran-quoc-toan',
      name: 'Trần Quốc Toản',
      title: 'Hoài Văn hầu (16 tuổi)',
      portrait: 'tran-quoc-toan',
      robeColor: '#c82323',
      accentColor: '#f6c445',
      hasSixWordBanner: true,
      bannerText: 'PHÁ CƯỜNG ĐỊCH · BÁO HOÀNG ÂN',
      skillName: 'Cờ Sáu Chữ Vàng',
      skillDesc: 'Phất cao lá cờ thêu 6 chữ vàng "Phá cường địch, báo hoàng ân", lao xung kích càn quét địch phía trước!',
      skillCooldown: 6.5,
      skillKind: 'banner-charge',
    },
    bossName: 'Sài Thung & Tiền Quân Nguyên',
    bossTitle: 'Tướng tiên phong nhà Nguyên',
    bossPortrait: 'thoat-hoan',
    enemyTypes: [
      { name: 'Thám mã nhà Nguyên', kind: 'cavalry', hp: 58, speed: 132, damage: 11, color: '#475569', accent: '#f59e0b', radius: 16 },
      { name: 'Cung thủ tiên phong', kind: 'archer', hp: 46, speed: 112, damage: 10, ranged: true, color: '#64748b', accent: '#ef4444', radius: 15 },
    ],
    introDialogue: [
      {
        speaker: 'Trần Quốc Toản',
        title: 'Hoài Văn hầu',
        portrait: 'tran-quoc-toan',
        side: 'left',
        text: 'Hốt Tất Liệt đòi mượn đường đánh Chiêm Thành hòng xâm lược Đại Việt! Ở bến Bình Than ta mới 16 tuổi không được dự họp, uất ức bóp nát quả cam vua ban lúc nào không hay!',
      },
      {
        speaker: 'Trần Quốc Toản',
        title: 'Hoài Văn hầu',
        portrait: 'tran-quoc-toan',
        side: 'left',
        text: 'Nay ta đã chiêu mộ hơn nghìn gia đinh, rèn khí giới, dựng lá cờ thêu sáu chữ vàng "Phá cường địch, báo hoàng ân"! Toàn dân điện Diên Hồng đã đồng thanh hô "Quyết chiến!"',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Quân sĩ trên tay ai nấy đều thích hai chữ "Sát Thát"! Hào khí ngút trời, thần xin sát cánh cùng Hoài Văn hầu đánh tan đội tiên phong của giặc!',
      },
    ],
    tactical: {
      doctrine: 'khoan-thu-suc-dan',
      doctrineName: 'Khoan thư sức dân',
      situation: '50 vạn quân Nguyên do Thoát Hoan chỉ huy sắp tràn xuống từ phương Bắc, Toa Đô áp sát phương Nam. Trong triều từng có ý kiến bàn hòa hoặc nhượng đất.',
      prompt: 'Trước thế giặc hai gọng kìm cực mạnh, việc làm quan trọng nhất của nhà Trần trước khi khai chiến là gì?',
      options: [
        {
          id: 'a',
          text: 'Triệu tập Hội nghị Bình Than, Hội nghị Diên Hồng hỏi ý bô lão cả nước, gạt bỏ hiềm khích nội bộ để toàn dân đồng lòng.',
          best: true,
          feedback: 'Chính xác! Quốc Tuấn tắm nước thơm hòa giải với Quang Khải, tha tội dùng lại Trần Khánh Dư, và bô lão Diên Hồng muôn người như một hô "Quyết chiến!" tạo nên sức mạnh vô địch.',
          buffLabel: '+30% Khí thế Sát Thát & Tăng tầm Cờ Sáu Chữ Vàng',
        },
        {
          id: 'b',
          text: 'Cho quân Nguyên mượn đường và cống nạp hậu hĩnh để xin hoãn binh.',
          best: false,
          feedback: 'Mượn đường chỉ là cái cớ để quân Nguyên đưa quân vào chiếm trọn Đại Việt; tại Bình Than, Trần Hưng Đạo đã kiên quyết bác bỏ kế cầu hòa.',
        },
        {
          id: 'c',
          text: 'Chỉ dựa vào cấm quân triều đình, không cần huy động dân chúng các lộ.',
          best: false,
          feedback: 'Sức mạnh lớn nhất của Đại Việt chính là chiến tranh nhân dân: nhà giàu góp lương, bình dân rèn vũ khí, lập dân binh khắp nơi.',
        },
      ],
      lesson: 'Đoàn kết từ vương hầu (Bình Than) đến toàn dân (Diên Hồng), cùng tinh thần "Hịch tướng sĩ" và lá cờ 6 chữ vàng của Trần Quốc Toản là cội nguồn của Hào Khí Đông A.',
    },
    outroDialogue: [
      {
        speaker: 'Trần Quốc Toản',
        title: 'Hoài Văn hầu',
        portrait: 'tran-quoc-toan',
        side: 'left',
        text: 'Hay lắm Minh Vũ! Tiền quân giặc đã bị đánh tan tác! Lá cờ sáu chữ vàng hôm nay nhuộm rực lửa quyết chiến của tuổi trẻ Đại Việt!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: '50 vạn đại quân Thoát Hoan đang tràn qua biên giới! Ta phải lập tức tiến về sông Hồng chi viện cho mặt trận phòng ngự!',
      },
    ],
    handbook: {
      chapter: 4,
      title: 'Hội Nghị Bình Than, Diên Hồng & Trần Quốc Toản',
      dateLabel: 'Cuối 1282 – Tháng 12/1284',
      place: 'Bến Bình Than (Chí Linh, Hải Dương) & Điện Diên Hồng (Thăng Long)',
      summary: 'Cuối 1282, vua Trần Nhân Tông họp vương hầu tại bến Bình Than bàn kế chống Nguyên; tha tội cho Trần Khánh Dư trấn giữ Vân Đồn. Hoài Văn hầu Trần Quốc Toản mới 16 tuổi không được dự họp đã bóp nát quả cam, về lập đội quân hơn ngàn người dưới cờ 6 chữ vàng "Phá cường địch, báo hoàng ân". Tháng 12/1284, Thượng hoàng mở Hội nghị Diên Hồng, muôn bô lão đồng thanh hô "Quyết chiến!".',
      keyFacts: [
        'Trần Hưng Đạo viết "Hịch tướng sĩ"; quân sĩ tự nguyện thích hai chữ "Sát Thát" (giết quân Nguyên) lên cánh tay.',
        'Trần Quốc Tuấn và Trần Quang Khải chủ động hòa giải (tắm nước thơm trên thuyền) để trên dưới đoàn kết một lòng.',
        'Vua xuống chiếu: giặc đến phải liều chết đánh, sức địch không nổi thì lánh vào rừng núi, quyết không đầu hàng.',
      ],
      quote: 'Phá cường địch, báo hoàng ân — Muôn tiếng bô lão điện Diên Hồng hòa làm một: Quyết chiến, quyết chiến!',
      quoteBy: 'Lá cờ Trần Quốc Toản & Hội nghị Diên Hồng',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 131–140, 285–288',
    },
  },

  // ========================================================================= CHƯƠNG 5
  {
    id: 5,
    campaignNo: 2,
    campaignLabel: 'Kháng chiến lần II (1285)',
    stageCodes: ['rut-lui-1285'],
    title: 'Chương 5: Bãi Nổi Mạn Trò',
    shortTitle: 'Bãi Nổi Mạn Trò',
    dateLabel: 'Tháng 2/1285',
    place: 'Bãi nổi Mạn Trò giữa sông Hồng (Hưng Yên)',
    theme: 'man-tro',
    gameplayMode: 'thanh-da',
    missionKind: 'hold-line',
    objectiveLabel: 'Thực hiện Thanh dã lần II: hộ tống thuyền ngự rút về Thiên Trường, cất giấu 2 kho lương và cùng Trần Bình Trọng giữ vững 3 chốt phòng tuyến Bãi nổi Mạn Trò!',
    objectiveTarget: 5,
    timeLimitSec: 155,
    planTasks: [
      { id: 'mt-evac1', x: 250, y: 420, label: 'Bến thuyền ngự Hai Vua', role: 'Sơ tán bí mật về Thiên Trường', icon: 'boat', actionText: 'Tiễn thuyền ngự hai vua rời Thăng Long xuôi sông Hồng an toàn', doneText: 'Thuyền ngự hai vua đã vượt khúc sông an toàn hướng về Thiên Trường!' },
      { id: 'mt-granary', x: 375, y: 560, label: 'Kho lương ven sông Hồng', role: 'Kế Thanh dã lần II', icon: 'granary', actionText: 'Sơ tán thóc gạo vào hầm kín — không để lại hạt nào cho Thoát Hoan', doneText: 'Thăng Long lại thành vườn không nhà trống khiến Thoát Hoan giận dữ!' },
      { id: 'mt-post1', x: 640, y: 345, label: 'Chốt Bắc Bãi nổi Mạn Trò', role: 'Cánh tả Bảo Nghĩa vương', icon: 'banner', actionText: 'Dựng cọc gỗ và cổ vũ quân sĩ chặn nhánh sông phía Bắc', doneText: 'Chốt Bắc Mạn Trò đã đứng vững trước làn sóng truy binh!' },
      { id: 'mt-post2', x: 740, y: 465, label: 'Trung tâm phòng tuyến Mạn Trò', role: 'Trần Bình Trọng chỉ huy', icon: 'banner', actionText: 'Siết chặt hàng ngũ, kìm chân đại quân giặc đủ 7 ngày đêm', doneText: 'Trần Bình Trọng hiên ngang giữ trận: “Thà làm quỷ nước Nam!”' },
      { id: 'mt-post3', x: 640, y: 585, label: 'Chốt Nam nhánh sông Hồng', role: 'Khóa đường thủy giặc Nguyên', icon: 'trap', actionText: 'Thả chướng ngại gỗ ngăn thuyền truy kích của Thoát Hoan', doneText: 'Đã ghìm chân giặc thành công — đại quân nhà Trần rút an toàn!' },
    ],
    ally: {
      id: 'tran-binh-trong',
      name: 'Trần Bình Trọng',
      title: 'Bảo Nghĩa vương',
      portrait: 'tran-binh-trong',
      robeColor: '#434d6e',
      accentColor: '#d8322f',
      skillName: 'Khí Phách Quỷ Nước Nam',
      skillDesc: 'Giương giáo bất khuất dựng vòng phòng tuyến kiên cố, hồi máu bản thân & làm choáng giặc tràn tới.',
      skillCooldown: 7.5,
      skillKind: 'shield-wave',
    },
    bossName: 'Tướng Truy Kích Thoát Hoan',
    bossTitle: 'Thủy bộ truy binh Nguyên',
    bossPortrait: 'thoat-hoan',
    enemyTypes: [
      { name: 'Kỵ binh truy kích', kind: 'cavalry', hp: 62, speed: 132, damage: 12, color: '#5c3d2e', accent: '#dc2626', radius: 17 },
      { name: 'Bộ binh giáp sắt', kind: 'infantry', hp: 72, speed: 100, damage: 13, color: '#3f3f46', accent: '#f59e0b', radius: 17 },
    ],
    introDialogue: [
      {
        speaker: 'Trần Bình Trọng',
        title: 'Bảo Nghĩa vương',
        portrait: 'tran-binh-trong',
        side: 'left',
        text: 'Thoát Hoan vào Thăng Long gặp vườn không nhà trống nên tức giận xua cả thủy bộ đuổi gấp theo hai vua về Thiên Trường! Bãi nổi Mạn Trò chia đôi dòng sông Hồng là điểm chặn tốt nhất!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Thưa Bảo Nghĩa vương, quân địch đông gấp nhiều lần, chúng tràn tới hết lớp này đến lớp khác!',
      },
      {
        speaker: 'Trần Bình Trọng',
        title: 'Bảo Nghĩa vương',
        portrait: 'tran-binh-trong',
        side: 'left',
        text: 'Dù có phải đổ máu cũng phải ghìm chân chúng tại đây đủ ngày để Thượng hoàng và nhà vua rút về Thiên Trường an toàn! Ta thà làm quỷ nước Nam còn hơn làm vương đất Bắc!',
      },
    ],
    tactical: {
      doctrine: 'nhu-che-cuong',
      doctrineName: 'Lấy nhu chế cương',
      situation: '50 vạn quân Nguyên đang sung sức truy đuổi gắt gao dọc sông Hồng. Hai vua và đại quân cần thời gian rút an toàn về căn cứ Thiên Trường.',
      prompt: 'Tận dụng địa thế bãi nổi Mạn Trò chia đôi dòng sông Hồng, ta nên tổ chức phòng ngự ra sao?',
      options: [
        {
          id: 'a',
          text: 'Dựa vào hai nhánh sông hiểm trở quanh bãi nổi để đánh chặn kìm chân, chia cắt đội hình truy kích cho đại quân rút lui.',
          best: true,
          feedback: 'Chính xác! Trần Bình Trọng đã tận dụng địa thế hiểm trở của bãi Mạn Trò ghìm chân giặc suốt 7 ngày đêm, bảo vệ an toàn cho triều đình về Thiên Trường.',
          buffLabel: '+30 Giáp phòng thủ bãi nổi & Tăng lực làm choáng',
        },
        {
          id: 'b',
          text: 'Bỏ bãi nổi, vượt sông sang đánh trực diện vào đại doanh Thoát Hoan.',
          best: false,
          feedback: 'Lực lượng chặn hậu ít hơn rất nhiều, rời bỏ địa hình hiểm yếu sẽ nhanh chóng bị bao vây tiêu diệt ngay lập tức.',
        },
        {
          id: 'c',
          text: 'Thương lượng đầu hàng để giữ tính mạng.',
          best: false,
          feedback: 'Trần Bình Trọng đã khẳng khái khước từ mọi dụ dỗ phong vương của Thoát Hoan, nêu gương trung liệt bất diệt.',
        },
      ],
      lesson: 'Trận chặn địch 7 ngày đêm tại bãi nổi Mạn Trò của Bảo Nghĩa vương Trần Bình Trọng đã đánh đổi bằng khí phách bất khuất để bảo toàn đại quân nhà Trần.',
    },
    outroDialogue: [
      {
        speaker: 'Trần Bình Trọng',
        title: 'Bảo Nghĩa vương',
        portrait: 'tran-binh-trong',
        side: 'left',
        text: 'Thuyền ngự của hai vua đã qua khúc sông an toàn về tới Thiên Trường rồi! Nhiệm vụ chặn giặc tại bãi Mạn Trò đã hoàn thành trọn vẹn!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Câu nói "Ta thà làm quỷ nước Nam còn hơn làm vương đất Bắc" của người sẽ mãi khắc sâu trong lòng quân sĩ Đại Việt! Quân ta sẽ trở lại tổng phản công!',
      },
    ],
    handbook: {
      chapter: 5,
      title: 'Bãi Nổi Mạn Trò & Khí Phách Trần Bình Trọng',
      dateLabel: 'Tháng 2/1285',
      place: 'Bãi nổi Mạn Trò trên sông Hồng (Hưng Yên)',
      summary: 'Khi Thoát Hoan chiếm Thăng Long trống rỗng và xua thủy bộ truy đuổi hai vua về Thiên Trường, Bảo Nghĩa vương Trần Bình Trọng đóng giữ bãi nổi Mạn Trò chia đôi dòng sông Hồng, kiên cường ghìm chân giặc suốt 7 ngày đêm. Không may sa vào tay giặc và bị dụ phong vương đất Bắc, ông khảng khái từ chối và anh dũng hy sinh.',
      keyFacts: [
        'Mạn Trò là bãi nổi lớn giữa sông Hồng chia dòng thành hai nhánh vô cùng hiểm trở.',
        'Nhờ 7 ngày ghìm chân giặc của Trần Bình Trọng, vua Trần và đại quân rút an toàn về phủ Thiên Trường.',
        'Cùng thời gian đó, Trần Hưng Đạo dùng kế nghi binh thuyền ngự lên Trà Cổ để đưa hai vua bí mật vào Thanh Hóa thoát hai gọng kìm.',
      ],
      quote: 'Ta thà làm quỷ nước Nam còn hơn làm vương đất Bắc. Nay đã bị bắt, chỉ có chết mà thôi, việc gì phải hỏi lôi thôi!',
      quoteBy: 'Bảo Nghĩa vương Trần Bình Trọng (1259 – 1285)',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 151–164 (sách tr. 149–162)',
    },
  },

  // ========================================================================= CHƯƠNG 6
  {
    id: 6,
    campaignNo: 2,
    campaignLabel: 'Kháng chiến lần II (1285)',
    stageCodes: ['ham-tu'],
    title: 'Chương 6: Cửa Hàm Tử Quan',
    shortTitle: 'Hàm Tử Quan',
    dateLabel: 'Tháng 5/1285',
    place: 'Cửa Hàm Tử (Khoái Châu, Hưng Yên)',
    theme: 'ham-tu',
    gameplayMode: 'combat-push',
    missionKind: 'defeat-boss',
    objectiveLabel: 'Cùng Chiêu Văn vương Trần Nhật Duật & cánh quân Triệu Trung đập tan căn cứ thủy bộ giặc tại Hàm Tử',
    objectiveTarget: 14,
    timeLimitSec: 125,
    ally: {
      id: 'tran-nhat-duat',
      name: 'Trần Nhật Duật',
      title: 'Chiêu Văn vương',
      portrait: 'tran-nhat-duat',
      robeColor: '#1f6f5b',
      accentColor: '#f6c445',
      skillName: 'Kỳ Binh Triệu Trung',
      skillDesc: 'Phát lệnh cánh quân mặc sắc phục Tống của Triệu Trung bắn mưa tên khiến quân Nguyên hoảng loạn giảm giáp!',
      skillCooldown: 7,
      skillKind: 'fire-barrage',
    },
    bossName: 'Tướng Thủy Bộ Nhà Nguyên',
    bossTitle: 'Đồn trưởng cửa Hàm Tử',
    bossPortrait: 'o-ma-nhi',
    enemyTypes: [
      { name: 'Thủy binh Nguyên', kind: 'infantry', hp: 64, speed: 108, damage: 12, color: '#334155', accent: '#38bdf8', radius: 16 },
      { name: 'Nỏ thủ cửa sông', kind: 'archer', hp: 50, speed: 102, damage: 11, ranged: true, color: '#475569', accent: '#f97316', radius: 15 },
      { name: 'Chiến thuyền tuần tiễu', kind: 'ship', hp: 88, speed: 84, damage: 14, ranged: true, color: '#6b3e26', accent: '#ef4444', radius: 22 },
    ],
    introDialogue: [
      {
        speaker: 'Trần Nhật Duật',
        title: 'Chiêu Văn vương',
        portrait: 'tran-nhat-duat',
        side: 'left',
        text: 'Đầu mùa hạ trời nóng oi bức, quân Nguyên cạn lương lại bị dân binh đánh lẻ ngày đêm nên đã kiệt sức! Sau chiến thắng A Lỗ và Tây Kết, hôm nay ta đánh thẳng vào cửa Hàm Tử!',
      },
      {
        speaker: 'Trần Nhật Duật',
        title: 'Chiêu Văn vương',
        portrait: 'tran-nhat-duat',
        side: 'left',
        text: 'Trong đạo quân của ta có tướng Triệu Trung và binh sĩ người Tống chạy nạn xin đầu quân. Hãy để họ mặc nguyên sắc phục Tống xung phong, quân Nguyên sẽ tưởng Đại Việt đã liên minh với nhà Tống mà khiếp đảm!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Diệu kế công tâm quá tài tình! Thần cùng phó tướng Trần Quốc Toản sẵn sàng đánh úp phá tan cửa Hàm Tử!',
      },
    ],
    tactical: {
      doctrine: 'nhu-che-cuong',
      doctrineName: 'Lấy nhu chế cương',
      situation: 'Cửa Hàm Tử là cứ điểm thủy bộ lớn của quân Nguyên trên sông Hồng, nhưng quân giặc đang nóng bức, thiếu lương và bất an trước các tin bại trận.',
      prompt: 'Chiêu Văn vương Trần Nhật Duật vận dụng đòn tâm lý nào làm quân Nguyên nhanh chóng tan vỡ?',
      options: [
        {
          id: 'a',
          text: 'Cho đội binh người Tống của Triệu Trung mặc nguyên sắc phục Tống tiến công, khiến giặc ngỡ liên quân Tống – Việt mà hoảng loạn.',
          best: true,
          feedback: 'Xuất sắc! Kế đánh vào tâm lý địch giúp quân Trần nhanh chóng làm rối loạn hàng ngũ thủy bộ nhà Nguyên tại cửa Hàm Tử.',
          buffLabel: '+25% Sát thương công tâm & Kẻ địch giảm tốc khi trúng kỹ năng',
        },
        {
          id: 'b',
          text: 'Giấu hết quân Tống ở hậu phương để tránh quân Nguyên nhìn thấy.',
          best: false,
          feedback: 'Làm vậy sẽ bỏ phí đòn nghi binh tâm lý sắc bén nhất mà lịch sử ghi nhận ở trận Hàm Tử!',
        },
        {
          id: 'c',
          text: 'Bắn pháo từ xa suốt nhiều ngày không cho bộ binh đổ bộ.',
          best: false,
          feedback: 'Kéo dài thời gian sẽ khiến cánh quân Thoát Hoan từ Thăng Long kịp kéo xuống tiếp viện cho Hàm Tử.',
        },
      ],
      lesson: 'Tháng 5/1285, tài ngoại giao, mưu lược và đòn đánh tâm lý bằng cánh quân Triệu Trung của Trần Nhật Duật đã làm nên đại thắng cửa Hàm Tử Quan.',
    },
    outroDialogue: [
      {
        speaker: 'Trần Nhật Duật',
        title: 'Chiêu Văn vương',
        portrait: 'tran-nhat-duat',
        side: 'left',
        text: 'Cửa Hàm Tử đã hoàn toàn vỡ trận! Quân Nguyên nhìn thấy sắc phục quân Tống hoảng hốt quăng giáo bỏ chạy tán loạn!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Tin báo tiệp đã bay về bản doanh Trần Hưng Đạo! Quân ta lập tức thừa thắng tiến công lên bến Chương Dương mở đường về Thăng Long!',
      },
    ],
    handbook: {
      chapter: 6,
      title: 'Chiến Thắng Hàm Tử Quan — Tài Mưu Lược Trần Nhật Duật',
      dateLabel: 'Tháng 5/1285',
      place: 'Cửa Hàm Tử (Khoái Châu, Hưng Yên)',
      summary: 'Khi mùa hạ nóng bức khiến quân Nguyên kiệt quệ vì thiếu lương và bệnh tật, quân Đại Việt mở cuộc tổng phản công. Sau khi phá đồn A Lỗ và thắng Tây Kết, Chiêu Văn vương Trần Nhật Duật cùng Phó tướng Trần Quốc Toản đánh thẳng vào cửa Hàm Tử. Ông khéo léo dùng đội quân người Tống của tướng Triệu Trung mặc nguyên sắc phục khiến giặc Nguyên tưởng liên quân Tống – Việt mà tan rã nhanh chóng.',
      keyFacts: [
        'Trần Nhật Duật thông thạo nhiều thứ tiếng (Trung Hoa, Mông Cổ, Chiêm Thành và các dân tộc thiểu số).',
        'Trước đó ở Thu Vật – Bạch Hạc, ông tinh ý nhận ra giặc đuổi cầm chừng nên tránh được ổ mai phục.',
        'Chiến thắng Hàm Tử mở toang phòng tuyến sông Hồng, tạo thế áp đảo cho trận Chương Dương tiếp theo.',
      ],
      quote: 'Đoạt sáo Chương Dương độ / Cầm Hồ Hàm Tử quan (Chương Dương cướp giáo giặc / Hàm Tử bắt quân thù).',
      quoteBy: 'Thượng tướng Thái sư Trần Quang Khải — Tụng giá hoàn kinh sư',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 158–159, 170–177 (sách tr. 156–175)',
    },
  },

  // ========================================================================= CHƯƠNG 7
  {
    id: 7,
    campaignNo: 2,
    campaignLabel: 'Kháng chiến lần II (1285)',
    stageCodes: ['chuong-duong'],
    title: 'Chương 7: Bến Chương Dương Độ',
    shortTitle: 'Chương Dương Độ',
    dateLabel: 'Tháng 6/1285',
    place: 'Bến Chương Dương (Thường Tín, Hà Nội) & Thành Thăng Long',
    theme: 'chuong-duong',
    gameplayMode: 'combat-push',
    missionKind: 'defeat-boss',
    objectiveLabel: 'Cùng Thượng tướng Trần Quang Khải & Trần Quốc Toản đánh úp bến Chương Dương, giải phóng Thăng Long',
    objectiveTarget: 15,
    timeLimitSec: 125,
    ally: {
      id: 'tran-quang-khai',
      name: 'Trần Quang Khải',
      title: 'Thượng tướng Thái sư',
      portrait: 'tran-quang-khai',
      robeColor: '#b3261e',
      accentColor: '#f6c445',
      skillName: 'Đoạt Sáo Chương Dương',
      skillDesc: 'Hào khí đại thắng vung trường kích quét tan đội thuyền giặc, cường hóa tốc đánh toàn quân!',
      skillCooldown: 7,
      skillKind: 'banner-charge',
    },
    secondaryAlly: { name: 'Trần Quốc Toản', portrait: 'tran-quoc-toan', robeColor: '#c82323', accentColor: '#f6c445' },
    bossName: 'Tướng Giữ Thành Thoát Hoan',
    bossTitle: 'Chủ soái quân Nguyên tại Thăng Long',
    bossPortrait: 'thoat-hoan',
    enemyTypes: [
      { name: 'Quân phòng tuyến Nguyên', kind: 'infantry', hp: 68, speed: 108, damage: 13, color: '#475569', accent: '#f59e0b', radius: 16 },
      { name: 'Kỵ binh hộ vệ', kind: 'cavalry', hp: 66, speed: 130, damage: 13, color: '#5c3d2e', accent: '#ef4444', radius: 17 },
      { name: 'Thuyền chiến Chương Dương', kind: 'ship', hp: 92, speed: 82, damage: 14, ranged: true, color: '#5b3a29', accent: '#fbbf24', radius: 22 },
    ],
    introDialogue: [
      {
        speaker: 'Trần Quang Khải',
        title: 'Thượng tướng Thái sư',
        portrait: 'tran-quang-khai',
        side: 'left',
        text: 'Tin thua trận ở Tây Kết và Hàm Tử đã làm giặc Nguyên ở bến Chương Dương hoang mang tột độ! Cận tướng Trần Quốc Toản cùng Minh Vũ hãy theo ta bất ngờ đánh úp ngay bây giờ!',
      },
      {
        speaker: 'Trần Quốc Toản',
        title: 'Cận tướng Hoài Văn hầu',
        portrait: 'tran-quoc-toan',
        side: 'left',
        text: 'Phá xong Chương Dương, ta thừa thắng áp sát vây thành Thăng Long! Dân binh quanh kinh thành đã sẵn sàng kéo tới tiếp ứng!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Khí thế ba quân như triều dâng! Xin theo lệnh Thượng tướng Thái sư, cướp giáo Chương Dương, thu hồi kinh đô!',
      },
    ],
    tactical: {
      doctrine: 'nhu-che-cuong',
      doctrineName: 'Lấy nhu chế cương',
      situation: 'Quân Nguyên giữ bến Chương Dương vừa nghe tin đại bại ở Hàm Tử, lương thực và khí giới trong thành Thăng Long đều cạn kiệt.',
      prompt: 'Làm thế nào để mở đường giải phóng kinh thành Thăng Long nhanh gọn nhất?',
      options: [
        {
          id: 'a',
          text: 'Tổ chức hai mũi Trần Quang Khải – Trần Quốc Toản đánh úp chớp nhoáng bến Chương Dương, thừa thắng vây ép Thăng Long cùng dân binh tiếp ứng.',
          best: true,
          feedback: 'Quá chuẩn xác! Đánh úp khi địch còn bàng hoàng khiến chúng bỏ thuyền tháo chạy vào Thăng Long rồi buộc Thoát Hoan phải bỏ thành chạy sang Gia Lâm.',
          buffLabel: '+30% Sát thương tổng công & Tốc độ áp sát',
        },
        {
          id: 'b',
          text: 'Dừng lại nghỉ ngơi ở Hàm Tử nửa tháng rồi mới tiến lên Chương Dương.',
          best: false,
          feedback: 'Dừng lại sẽ cho Thoát Hoan thời gian điều quân tiếp viện và củng cố lại phòng tuyến sông Hồng.',
        },
        {
          id: 'c',
          text: 'Bỏ qua Chương Dương, kéo quân vòng lên biên giới phía Bắc trước.',
          best: false,
          feedback: 'Chương Dương là chốt thủy bộ sát nách Thăng Long; hạ được Chương Dương mới chặt đứt cửa ngõ sông Hồng và giải phóng kinh thành.',
        },
      ],
      lesson: 'Trận Chương Dương của Trần Quang Khải và Trần Quốc Toản đã làm sụp đổ hoàn toàn phòng tuyến sông Hồng, buộc Thoát Hoan bỏ Thăng Long tháo chạy.',
    },
    outroDialogue: [
      {
        speaker: 'Trần Quang Khải',
        title: 'Thượng tướng Thái sư',
        portrait: 'tran-quang-khai',
        side: 'left',
        text: 'Thoát Hoan đã mở đường máu bỏ thành chạy sang Gia Lâm! Kinh thành Thăng Long sạch bóng quân thù! "Đoạt sáo Chương Dương độ, Cầm Hồ Hàm Tử quan — Thái bình tu trí lực, Vạn cổ thử giang san!"',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Kinh đô đã về tay Đại Việt! Nhưng giặc đang tháo chạy về Vạn Kiếp và đường biển — tướng quân Phạm Ngũ Lão đang phục sẵn ở rừng lau sậy chờ đón chúng!',
      },
    ],
    handbook: {
      chapter: 7,
      title: 'Chiến Thắng Chương Dương & Giải Phóng Thăng Long',
      dateLabel: 'Tháng 6/1285',
      place: 'Bến Chương Dương (Thường Tín, Hà Nội) & Kinh thành Thăng Long',
      summary: 'Đang lúc quân Nguyên hoang mang sau thất bại Tây Kết và Hàm Tử, hai cánh quân của Thượng tướng Thái sư Trần Quang Khải và cận tướng Trần Quốc Toản bất ngờ đánh úp bến Chương Dương. Quân Nguyên bỏ thuyền chạy thẳng vào Thăng Long. Thừa thắng, Trần Quang Khải vây thành với sự tiếp ứng mạnh mẽ của dân binh, buộc Thoát Hoan bỏ thành chạy sang Gia Lâm.',
      keyFacts: [
        'Trần Quang Khải là bậc văn võ toàn tài, trước chiến tranh đã cùng Trần Quốc Tuấn gạt bỏ hiềm khích gia tộc.',
        'Trong trận vây Thăng Long, quân Đại Việt có tổn hao nhưng lập tức được dân binh quanh vùng tiếp ứng.',
        'Thượng hoàng và vua Nhân Tông kéo quân từ Thanh Hóa ra dẹp tan đồn Trường Yên, quét sạch phòng tuyến sông Hồng.',
      ],
      quote: 'Thái bình tu trí lực / Vạn cổ thử giang san (Thái bình nên gắng sức / Non nước ấy ngàn thu).',
      quoteBy: 'Thượng tướng Thái sư Trần Quang Khải (1241 – 1294)',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 178–181, 298 (sách tr. 176–179)',
    },
  },

  // ========================================================================= CHƯƠNG 8
  {
    id: 8,
    campaignNo: 2,
    campaignLabel: 'Kháng chiến lần II (1285)',
    stageCodes: ['tay-ket'],
    title: 'Chương 8: Phục Kích Vạn Kiếp – Tây Kết',
    shortTitle: 'Vạn Kiếp – Tây Kết',
    dateLabel: 'Cuối tháng 6/1285',
    place: 'Rừng lau sậy sông Sách (Vạn Kiếp) & Bến Tây Kết',
    theme: 'van-kiep-tay-ket',
    gameplayMode: 'combat-push',
    missionKind: 'defeat-boss',
    objectiveLabel: 'Cùng Phạm Ngũ Lão tung ổ phục kích 3 vạn quân trong lau sậy, đánh tan cánh Thoát Hoan & Toa Đô',
    objectiveTarget: 15,
    timeLimitSec: 125,
    ally: {
      id: 'pham-ngu-lao',
      name: 'Phạm Ngũ Lão',
      title: 'Danh tướng xuất thân Phù Ủng',
      portrait: 'pham-ngu-lao',
      robeColor: '#7a4a22',
      accentColor: '#f6c445',
      skillName: 'Hoành Sóc Giang Sơn',
      skillDesc: 'Vung giáo "Ba quân khí mạnh nuốt sao Ngưu", tung đòn phục kích từ lau sậy diệt hàng loạt địch!',
      skillCooldown: 6.5,
      skillKind: 'banner-charge',
    },
    bossName: 'Lý Hằng & Tàn Quân Thoát Hoan',
    bossTitle: 'Phó tướng & Thái tử nhà Nguyên',
    bossPortrait: 'thoat-hoan',
    enemyTypes: [
      { name: 'Kỵ binh tháo chạy', kind: 'cavalry', hp: 66, speed: 136, damage: 12, color: '#5c3d2e', accent: '#f59e0b', radius: 17 },
      { name: 'Hộ vệ ống đồng', kind: 'infantry', hp: 74, speed: 108, damage: 13, color: '#374151', accent: '#eab308', radius: 17 },
      { name: 'Cung thủ chặn hậu', kind: 'archer', hp: 54, speed: 106, damage: 12, ranged: true, color: '#6b2f2f', accent: '#f97316', radius: 15 },
    ],
    introDialogue: [
      {
        speaker: 'Phạm Ngũ Lão',
        title: 'Chỉ huy Cấm quân',
        portrait: 'pham-ngu-lao',
        side: 'left',
        text: 'Quốc công Tiết chế đoán chắc Thoát Hoan thua trận tất chạy theo đường cũ về Vạn Kiếp! Ta đã đem 3 vạn quân phục sẵn trong đám lau sậy rậm rạp ven sông Sách này!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Thưa tướng quân, quân sĩ dưới trướng người yêu thương nhau như cha con một nhà, ai nấy đều nén thở đợi hiệu trống!',
      },
      {
        speaker: 'Phạm Ngũ Lão',
        title: 'Chỉ huy Cấm quân',
        portrait: 'pham-ngu-lao',
        side: 'left',
        text: 'Kia rồi! Thoát Hoan và phó tướng Lý Hằng đang chạy thục mạng tới! Minh Vũ, nổi trống phục kích, không cho chúng kịp hội quân!',
      },
    ],
    tactical: {
      doctrine: 'khoan-thu-suc-dan',
      doctrineName: 'Khoan thư sức dân',
      situation: 'Thoát Hoan đang tháo chạy về biên giới trong khi Toa Đô từ Thanh Hóa chưa hay tin bại trận vẫn kéo quân ra sông Hồng tìm hội binh.',
      prompt: 'Cách phối hợp nào giữa quân triều đình và dân binh khiến quân Nguyên đại bại hoàn toàn?',
      options: [
        {
          id: 'a',
          text: 'Phục kích bất ngờ dọc đường rút lui (Vạn Kiếp, Phù Ninh) kết hợp dân binh các lộ và chặn diệt Toa Đô tại Tây Kết.',
          best: true,
          feedback: 'Hoàn hảo! Phạm Ngũ Lão phục kích diệt Lý Hằng khiến Thoát Hoan phải chui ống đồng chạy về nước, dân binh Hà Đặc nghi binh ở Phù Ninh, còn Toa Đô bị chém tại Tây Kết!',
          buffLabel: '+30% Sát thương phục kích & +25 HP khí thế ba quân',
        },
        {
          id: 'b',
          text: 'Mở đường cho Thoát Hoan rút bình yên về Vạn Kiếp hội với lực lượng còn lại.',
          best: false,
          feedback: 'Để tàn quân hội tụ với đạo quân ở Vạn Kiếp sẽ tạo cơ hội cho giặc phản công trở lại.',
        },
        {
          id: 'c',
          text: 'Bỏ mặc Toa Đô ở phía Nam, dồn hết quân lên giữ biên giới Lạng Sơn.',
          best: false,
          feedback: 'Không chặn diệt Toa Đô ở Tây Kết sẽ để đạo quân 10 vạn phía Nam đánh vào sau lưng Đại Việt.',
        },
      ],
      lesson: 'Sự đồng cam cộng khổ của tướng sĩ như Phạm Ngũ Lão cùng sức mạnh toàn dân (như kế hình nhân tre của Hà Đặc) đã quét sạch 50 vạn quân Nguyên chỉ trong hai tháng phản công.',
    },
    outroDialogue: [
      {
        speaker: 'Phạm Ngũ Lão',
        title: 'Chỉ huy Cấm quân',
        portrait: 'pham-ngu-lao',
        side: 'left',
        text: 'Phó tướng Lý Hằng trúng tên độc tử trận, Thoát Hoan khiếp vía chui vào ống đồng cho lính khiêng chạy tháo thân! Ở Tây Kết, Toa Đô cũng đã bị chém tại chỗ!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Ngày 9/7/1285, hai vua khải hoàn về Thăng Long! Nhưng Hốt Tất Liệt uất hận chắc chắn sẽ không dừng lại — ta hãy chuẩn bị cho trận quyết chiến lần thứ ba!',
      },
    ],
    handbook: {
      chapter: 8,
      title: 'Phục Kích Vạn Kiếp, Tây Kết & Danh Tướng Phạm Ngũ Lão',
      dateLabel: 'Tháng 6 – 7/1285',
      place: 'Sông Sách (Vạn Kiếp), Bến Tây Kết & Phù Ninh (Phú Thọ)',
      summary: 'Đoán đúng đường rút của Thoát Hoan, Trần Hưng Đạo sai Phạm Ngũ Lão đem 3 vạn quân phục trong lau sậy ven sông gần Vạn Kiếp. Quân Nguyên lọt ổ phục kích chết đuối vô số, Lý Hằng trúng tên độc chết, Thoát Hoan phải chui vào ống đồng chạy về nước. Dân binh Hà Đặc ở Phù Ninh còn đan hình nhân tre khổng lồ nghi binh làm giặc kinh hồn. Ở Tây Kết – Hàm Tử, Toa Đô bị chém chết, kết thúc thắng lợi kháng chiến lần thứ hai.',
      keyFacts: [
        'Phạm Ngũ Lão xuất thân làng Phù Ủng (Hưng Yên), mải suy nghĩ binh thư khi đan sọt đến mức giáo đâm vào đùi không hay.',
        'Ông sống đồng cam cộng khổ với quân sĩ, chia đều thưởng phạt nên đội quân trên dưới như cha con, đánh đâu thắng đó.',
        'Cuộc kháng chiến lần hai kết thúc thắng lợi ngày mồng 6 tháng 6 năm Ất Dậu (9/7/1285).',
      ],
      quote: 'Múa giáo non sông trải mấy thu / Ba quân khí mạnh nuốt sao Ngưu.',
      quoteBy: 'Phạm Ngũ Lão (1255 – 1320) — Thuật hoài',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 182–191, 266–269, 299–300',
    },
  },

  // ========================================================================= CHƯƠNG 9
  {
    id: 9,
    campaignNo: 3,
    campaignLabel: 'Kháng chiến lần III (1287–1288)',
    stageCodes: ['chuan-bi-1287', 'van-don'],
    title: 'Chương 9: Hải Chiến Vân Đồn',
    shortTitle: 'Biển Đảo Vân Đồn',
    dateLabel: 'Cuối 12/1287 – Đầu 1/1288',
    place: 'Vùng biển đảo & thương cảng Vân Đồn (Quảng Ninh)',
    theme: 'van-don',
    gameplayMode: 'combat-push',
    missionKind: 'sabotage-fleet',
    objectiveLabel: 'Cùng Nhân Huệ vương Trần Khánh Dư phục kích, đánh chìm & thu giữ đoàn 70 thuyền lương Trương Văn Hổ',
    objectiveTarget: 10,
    timeLimitSec: 125,
    ally: {
      id: 'tran-khanh-du',
      name: 'Trần Khánh Dư',
      title: 'Phó Đô tướng quân — Nhân Huệ vương',
      portrait: 'tran-khanh-du',
      robeColor: '#255699',
      accentColor: '#dbeafe',
      skillName: 'Hải Chiến Cắt Lương',
      skillDesc: 'Phóng loạt hỏa tiễn thủy quân thiêu rụi thuyền vận tải nặng nề & tăng gấp đôi sát thương lên tàu lương!',
      skillCooldown: 7,
      skillKind: 'water-strike',
    },
    bossName: 'Trương Văn Hổ',
    bossTitle: 'Giao Chỉ hải thuyền vạn hộ',
    bossPortrait: 'truong-van-ho',
    enemyTypes: [
      { name: 'Thuyền lương Trương Văn Hổ', kind: 'supply-ship', hp: 80, speed: 68, damage: 8, color: '#854d0e', accent: '#fde047', radius: 24 },
      { name: 'Thuyền hộ tống Nguyên', kind: 'ship', hp: 78, speed: 94, damage: 13, ranged: true, color: '#334155', accent: '#ef4444', radius: 20 },
    ],
    introDialogue: [
      {
        speaker: 'Trần Khánh Dư',
        title: 'Phó Đô tướng quân',
        portrait: 'tran-khanh-du',
        side: 'left',
        text: 'Lần xâm lược thứ ba, Hốt Tất Liệt rút kinh nghiệm không bắt phu gánh lương mà chất hết lên 70 thuyền vận tải giao Trương Văn Hổ bám sau thủy quân Ô Mã Nhi!',
      },
      {
        speaker: 'Trần Khánh Dư',
        title: 'Phó Đô tướng quân',
        portrait: 'tran-khanh-du',
        side: 'left',
        text: 'Trận đầu ta không cản nổi 500 thuyền chiến Ô Mã Nhi, triều đình đã sai quan Trung sứ tới bắt ta trị tội! Ta đã xin hoãn vài ngày để lập công chuộc tội — đoàn thuyền lương chậm chạp nhất định sắp đi qua vùng biển Vân Đồn này!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Nhìn kìa tướng quân! Phía sau làn sương đảo đá vôi, 70 thuyền lương nặng nề của Trương Văn Hổ đã lọt vào tầm phục kích rồi!',
      },
    ],
    tactical: {
      doctrine: 'nhu-che-cuong',
      doctrineName: 'Lấy nhu chế cương',
      situation: '500 thuyền chiến tinh nhuệ của Ô Mã Nhi đã hối hả tiến vào Vạn Kiếp hội quân với Thoát Hoan, bỏ mặc 70 thuyền lương chở nặng của Trương Văn Hổ đi chậm phía sau không có quân hộ tống mạnh.',
      prompt: 'Tư duy chiến lược sắc bén nhất của Trần Khánh Dư tại biển đảo Vân Đồn là gì?',
      options: [
        {
          id: 'a',
          text: 'Dốc hết thuyền nhỏ đuổi theo đánh trực diện vào 500 chiến thuyền Ô Mã Nhi.',
          best: false,
          feedback: 'Đối đầu trực diện khi thủy quân ta ít hơn sẽ tiếp tục chịu tổn thất nặng mà không cắt được gốc rễ tiếp tế của giặc.',
        },
        {
          id: 'b',
          text: 'Bỏ qua đội chiến thuyền đi trước, chỉnh đốn phục binh đánh tan toàn bộ 70 thuyền lương của Trương Văn Hổ để bóp nghẹt hậu cần giặc.',
          best: true,
          feedback: 'Thiên tài quân sự! Đánh trúng tử huyệt lương thảo đã xoay chuyển hoàn toàn cục diện cuộc kháng chiến lần thứ ba, đẩy đại quân Thoát Hoan vào thế chết đói!',
          buffLabel: '+35% Sát thương thuyền lương & Thủy quân tăng tốc',
        },
        {
          id: 'c',
          text: 'Rút bỏ biển Vân Đồn lên bờ lập trại phòng thủ.',
          best: false,
          feedback: 'Để lọt 70 thuyền lương vào Vạn Kiếp sẽ giúp quân Nguyên có đủ lương ăn chiếm đóng lâu dài.',
        },
      ],
      lesson: 'Trận Vân Đồn là minh chứng kiệt xuất của nghệ thuật đánh vào điểm yếu chí mạng (hậu cần) để bẻ gãy toàn bộ cuộc xâm lược.',
    },
    outroDialogue: [
      {
        speaker: 'Trần Khánh Dư',
        title: 'Nhân Huệ vương',
        portrait: 'tran-khanh-du',
        side: 'left',
        text: '70 thuyền lương của giặc kẻ chìm người bị bắt, Trương Văn Hổ vứt gạo xuống biển trốn một mạch về Hải Nam! Ta đã lập công chuộc tội với triều đình rồi!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Thượng hoàng còn truyền thả vài tên tù binh về báo tin để đại quân Thoát Hoan ở Vạn Kiếp hoang mang mất hết nhuệ khí! Thế giặc năm nay quả đúng như lời Hưng Đạo Vương: "Phá được chúng là điều chắc chắn!"',
      },
    ],
    handbook: {
      chapter: 9,
      title: 'Chiến Thắng Vân Đồn — Đánh Tan 70 Thuyền Lương Giặc',
      dateLabel: 'Cuối 12/1287 – Đầu 1/1288',
      place: 'Vùng biển đảo & thương cảng Vân Đồn (Quảng Ninh)',
      summary: 'Đầu năm 1287, Hốt Tất Liệt sai Trương Văn Hổ áp tải 70 thuyền lương đi sau 500 chiến thuyền Ô Mã Nhi. Trận đầu Trần Khánh Dư không cản được Ô Mã Nhi, bị triều đình sai Trung sứ bắt về trị tội. Ông xin hoãn vài ngày để lập công chuộc tội, tổ chức phục kích đánh tan tác toàn bộ đoàn thuyền lương nặng nề của Trương Văn Hổ tại Vân Đồn, thu lương thực nhiều không kể xiết.',
      keyFacts: [
        'Trước đó ở Vân Đồn, Trần Khánh Dư cho dựng rào gỗ, quy định trang phục riêng cho dân để chống gián điệp.',
        'Trương Văn Hổ hoảng loạn vứt gạo xuống biển bỏ trốn về Hải Nam.',
        'Thượng hoàng nhận định "Quân Nguyên chỉ nhờ về lương cỏ, khí giới" và thả một số tù binh về làm hoang mang tinh thần giặc.',
      ],
      quote: 'Xin Trung sứ hoãn cho vài ba ngày để tôi lập công chuộc tội, sau đó sẽ chịu búa rìu cũng chưa muộn.',
      quoteBy: 'Phó Đô tướng quân Trần Khánh Dư',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 198–212, 304–305 (sách tr. 196–210)',
    },
  },

  // ========================================================================= CHƯƠNG 10
  {
    id: 10,
    campaignNo: 3,
    campaignLabel: 'Kháng chiến lần III (1287–1288)',
    stageCodes: ['van-kiep-1288'],
    title: 'Chương 10: Thủy Đặc Công Yết Kiêu',
    shortTitle: 'Yết Kiêu – Vạn Kiếp',
    dateLabel: 'Tháng 1 – 2/1288',
    place: 'Sông Lục Đầu – Căn cứ thủy quân Vạn Kiếp (Hải Dương)',
    theme: 'luc-dau-dem',
    gameplayMode: 'stealth-sabotage',
    missionKind: 'sabotage-fleet',
    objectiveLabel: 'Cùng Yết Kiêu lặn sâu tàng hình dưới mặt nước đêm [Space], tránh vòng đèn tuần tra và đục thủng đáy 5 chiến thuyền lớn của Ô Mã Nhi!',
    objectiveTarget: 5,
    timeLimitSec: 150,
    ally: {
      id: 'yet-kieu',
      name: 'Yết Kiêu',
      title: 'Danh tướng thủy đặc công trung nghĩa',
      portrait: 'yet-kieu',
      robeColor: '#0e7490',
      accentColor: '#99f6e4',
      skillName: 'Lặn Sâu Đục Thuyền',
      skillDesc: 'Lặn ẩn mình dưới làn nước đêm, đột ngột trồi lên đục thủng đáy chiến thuyền giặc gây sát thương chí mạng!',
      skillCooldown: 6.5,
      skillKind: 'water-strike',
    },
    bossName: 'Đô Thống Thủy Quân Ô Mã Nhi',
    bossTitle: 'Thủ lĩnh hạm đội tuần tiễu',
    bossPortrait: 'o-ma-nhi',
    enemyTypes: [
      { name: 'Thuyền tuần tra đêm', kind: 'ship', hp: 82, speed: 88, damage: 13, ranged: true, color: '#1e293b', accent: '#f97316', radius: 22 },
      { name: 'Lính gác rào gỗ', kind: 'archer', hp: 56, speed: 100, damage: 11, ranged: true, color: '#334155', accent: '#fbbf24', radius: 15 },
    ],
    introDialogue: [
      {
        speaker: 'Yết Kiêu',
        title: 'Gia tướng trung thành của Hưng Đạo Vương',
        portrait: 'yet-kieu',
        side: 'left',
        text: 'Ô Mã Nhi đi tìm Trương Văn Hổ không thấy, mới hay tin 70 thuyền lương đã tan tành! Nay đại quân giặc co cụm ở Vạn Kiếp vừa đói vừa lo sợ.',
      },
      {
        speaker: 'Yết Kiêu',
        title: 'Thủy đặc công Đông A',
        portrait: 'yet-kieu',
        side: 'left',
        text: 'Đêm nay sương dày trên sông Lục Đầu! Minh Vũ hãy yểm trợ trên mặt nước để ta lặn xuống đục thủng đáy chiến thuyền giặc, khiến chúng ăn không ngon, ngủ không yên!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Rõ thưa tướng quân Yết Kiêu! Chính người năm 1285 đã bất chấp hiểm nguy giữ thuyền chờ đưa Hưng Đạo Vương rút an toàn — nay ta lại sát cánh khiến giặc kinh hồn!',
      },
    ],
    tactical: {
      doctrine: 'nhu-che-cuong',
      doctrineName: 'Lấy nhu chế cương',
      situation: 'Quân Nguyên co cụm trong căn cứ Vạn Kiếp dựng rào gỗ phòng ngự chặt chẽ. Lương chúng đã sắp cạn, khí trời bắt đầu oi nóng.',
      prompt: 'Trước căn cứ phòng ngự dày đặc của quân Nguyên tại Vạn Kiếp, cách đánh nào làm giặc nhanh chóng suy sụp nhất?',
      options: [
        {
          id: 'a',
          text: 'Dùng các đội cảm tử và thủy đặc công (Yết Kiêu) tập kích liên tục cả ngày lẫn đêm, đục thuyền, tiêu hao khiến giặc mệt lả buộc phải rút lui.',
          best: true,
          feedback: 'Chính xác! Tập kích liên hoàn ngày đêm khiến tướng sĩ Nguyên ăn ngủ không yên, buộc Thoát Hoan phải thừa nhận "nóng nực ẩm thấp, lương hết, quân mệt" và hạ lệnh rút quân!',
          buffLabel: '+30% Sát thương đục thuyền & Giảm hồi chiêu Lặn Sâu',
        },
        {
          id: 'b',
          text: 'Xua toàn bộ đại quân đánh vỗ mặt vào hàng rào gỗ lúc ban ngày.',
          best: false,
          feedback: 'Đánh trực diện vào công sự vững chắc của giặc sẽ gây thương vong lớn không cần thiết.',
        },
        {
          id: 'c',
          text: 'Rút quân thật xa để quân Nguyên thoải mái nghỉ ngơi và đi cướp thóc quanh vùng.',
          best: false,
          feedback: 'Không quấy rối ép địch co cụm sẽ tạo cơ hội cho giặc tỏa đi cướp lương của nhân dân.',
        },
      ],
      lesson: 'Tài bơi lặn đục thuyền của Yết Kiêu và chiến thuật tập kích đêm liên hoàn tại Vạn Kiếp đã dồn quân Nguyên vào bước đường cùng phải rút quân về nước.',
    },
    outroDialogue: [
      {
        speaker: 'Yết Kiêu',
        title: 'Thủy đặc công Đông A',
        portrait: 'yet-kieu',
        side: 'left',
        text: 'Thêm hàng loạt thuyền tuần tiễu của Ô Mã Nhi đã bị đục thủng chìm nghỉm dưới sông Lục Đầu! Bọn tướng Nguyên đang nháo nhào khuyên Thoát Hoan rút toàn quân về nước!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Quân giặc đã cắn câu! Thoát Hoan chia hai đường thủy – bộ rút lui. Ta phải lập tức phối hợp cắt đứt đường bộ ở Nội Bàng để cô lập thủy quân Ô Mã Nhi!',
      },
    ],
    handbook: {
      chapter: 10,
      title: 'Thủy Đặc Công Yết Kiêu & Vây Hãm Vạn Kiếp',
      dateLabel: 'Tháng 1 – 3/1288',
      place: 'Sông Lục Đầu – Căn cứ Vạn Kiếp (Chí Linh, Hải Dương)',
      summary: 'Mất sạch thuyền lương ở Vân Đồn, Ô Mã Nhi quay về báo tin làm tinh thần quân Nguyên sa sút thảm hại. Các đội cảm tử Đại Việt và bậc thầy bơi lặn Yết Kiêu liên tục tập kích, đục đắm chiến thuyền cả ngày lẫn đêm. Bọn tướng Nguyên hoảng sợ khuyên Thoát Hoan rút lui vì "nóng nực ẩm thấp, lương hết, quân mệt".',
      keyFacts: [
        'Yết Kiêu và Dã Tượng là hai gia nô tâm phúc nổi tiếng trung nghĩa của Trần Hưng Đạo, từng thà làm gia nô suốt đời chứ không mang tiếng bất trung.',
        'Hưng Đạo Vương ví công lao tầng lớp bình dân như "sáu trụ xương cánh giúp chim hồng hộc bay cao".',
        'Sau chiến thắng 1288, cả Yết Kiêu và Dã Tượng đều được triều đình trọng thưởng và ghi danh trong Trung Hưng thực lục.',
      ],
      quote: 'Chim hồng hộc có thể bay cao được tất phải nhờ vào sáu trụ xương cánh.',
      quoteBy: 'Hưng Đạo Đại Vương Trần Quốc Tuấn ca ngợi tướng sĩ bình dân',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 219–225, 251, 272–276',
    },
  },

  // ========================================================================= CHƯƠNG 11
  {
    id: 11,
    campaignNo: 3,
    campaignLabel: 'Kháng chiến lần III (1287–1288)',
    stageCodes: ['van-kiep-1288'],
    title: 'Chương 11: Phá Cầu Xẻ Đường Nội Bàng',
    shortTitle: 'Nội Bàng – Chi Lăng',
    dateLabel: 'Tháng 3 – 4/1288',
    place: 'Ải Nội Bàng – Thích Trúc (Lạng Sơn) & Đường bộ Vạn Kiếp',
    theme: 'noi-bang-chi-lang',
    gameplayMode: 'council-plan',
    missionKind: 'destroy-objectives',
    objectiveLabel: 'Lên kế hoạch Sa bàn cô lập Ô Mã Nhi: họp với Hưng Đạo Vương, phá cầu đường bộ, đào 2 hầm bẫy ngựa và bố trí phục kích Nội Bàng cắt đứt Trình Bằng Phi – Thoát Hoan!',
    objectiveTarget: 5,
    timeLimitSec: 165,
    planTasks: [
      { id: 'nb-council', x: 230, y: 420, label: 'Sa bàn Hưng Đạo Đại Vương', role: 'Quyết sách chia cắt thủy – bộ giặc', icon: 'scroll', actionText: 'Xác định tuyến rút của Thoát Hoan & Trình Bằng Phi qua ải Nội Bàng', doneText: 'Hưng Đạo Vương hạ lệnh: “Cắt đứt kỵ bộ để Ô Mã Nhi đơn độc vào Bạch Đằng!”' },
      { id: 'nb-bridge', x: 545, y: 400, label: 'Cầu gỗ ven sông Vạn Kiếp', role: 'Đường kỵ binh Trình Bằng Phi hộ tống', icon: 'bridge', actionText: 'Phá cầu & xẻ đường khiến kỵ binh Trình Bằng Phi không thể hộ tống quân thủy', doneText: 'Trình Bằng Phi đành bỏ mặc Ô Mã Nhi quay lại Vạn Kiếp!' },
      { id: 'nb-trap1', x: 840, y: 375, label: 'Hầm chông bẫy ngựa Thích Trúc', role: 'Hẻm núi tre gai hiểm yếu', icon: 'trap', actionText: 'Ngụy trang hầm chông bẫy ngựa giữa hẻm núi tre gai', doneText: 'Hầm chông đã giăng kín — kỵ binh giặc sa hố tán loạn!' },
      { id: 'nb-ambush', x: 1060, y: 495, label: 'Ổ phục kích dân binh Nội Bàng', role: 'Phạm Ngũ Lão & dân binh các lộ', icon: 'banner', actionText: 'Bố trí cung nỏ tẩm độc đón đầu cánh quân A Bát Xích', doneText: 'A Bát Xích trúng 3 mũi tên độc! Thoát Hoan phải dùng khiên che kín người tháo chạy!' },
      { id: 'nb-signal', x: 1265, y: 415, label: 'Đài lửa báo hiệu Bạch Đằng', role: 'Phát lệnh khóa cửa sông Chanh', icon: 'scroll', actionText: 'Đốt hiệu lệnh báo tin đường bộ đã cắt đứt, chuẩn bị bãi cọc Bạch Đằng!', doneText: 'Ngọn lửa báo tin bùng sáng — trận quyết chiến sông Bạch Đằng sẵn sàng!' },
    ],
    ally: {
      id: 'tran-hung-dao-land',
      name: 'Hưng Đạo Đại Vương',
      title: 'Quốc công Tiết chế',
      portrait: 'tran-hung-dao',
      robeColor: '#a61c1c',
      accentColor: '#f6c445',
      skillName: 'Binh Thư Yếu Lược',
      skillDesc: 'Điều binh mai phục từ rừng tre gai bắn mưa tên & bẫy chông khóa chặt đường rút kỵ binh giặc!',
      skillCooldown: 7,
      skillKind: 'morale-burst',
    },
    secondaryAlly: { name: 'Phạm Ngũ Lão', portrait: 'pham-ngu-lao', robeColor: '#7a4a22', accentColor: '#f6c445' },
    bossName: 'Trình Bằng Phi & A Bát Xích',
    bossTitle: 'Tướng kỵ bộ hộ tống quân Nguyên',
    bossPortrait: 'thoat-hoan',
    enemyTypes: [
      { name: 'Kỵ binh hộ tống', kind: 'cavalry', hp: 72, speed: 134, damage: 13, color: '#5c3d2e', accent: '#f59e0b', radius: 17 },
      { name: 'Quân mở đường Nguyên', kind: 'infantry', hp: 78, speed: 106, damage: 14, color: '#3f3f46', accent: '#ef4444', radius: 17 },
      { name: 'Kỵ xạ đoạn hậu', kind: 'archer', hp: 58, speed: 116, damage: 12, ranged: true, color: '#6b2f2f', accent: '#fbbf24', radius: 15 },
    ],
    introDialogue: [
      {
        speaker: 'Hưng Đạo Đại Vương',
        title: 'Quốc công Tiết chế',
        portrait: 'tran-hung-dao',
        side: 'left',
        text: 'Thoát Hoan quyết định rút bằng cả đường thủy lẫn đường bộ: Ô Mã Nhi xuôi sông Bạch Đằng, còn Trình Bằng Phi dẫn kỵ bộ men bờ sông hộ tống!',
      },
      {
        speaker: 'Hưng Đạo Đại Vương',
        title: 'Quốc công Tiết chế',
        portrait: 'tran-hung-dao',
        side: 'left',
        text: 'Muốn tiêu diệt trọn hạm đội Ô Mã Nhi trên sông Bạch Đằng, trước hết phải cắt đứt hoàn toàn cánh kỵ bộ của Trình Bằng Phi và chặn đánh Thoát Hoan ở ải Nội Bàng!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Thưa Quốc công, dân binh các lộ đã cùng quân ta đào hầm bẫy ngựa, phá cầu, xẻ đường khắp rừng tre gai Thích Trúc – Nội Bàng rồi ạ!',
      },
    ],
    tactical: {
      doctrine: 'vuon-khong-nha-trong',
      doctrineName: 'Vườn không nhà trống',
      situation: 'Trình Bằng Phi dẫn kỵ binh men theo bờ sông hộ tống đoàn thuyền Ô Mã Nhi, còn đại quân bộ Thoát Hoan rút qua hẻm núi Nội Bàng – Chi Lăng.',
      prompt: 'Để vô hiệu hóa đạo kỵ binh hộ tống và dồn giặc vào thế bị cô lập hoàn toàn, ta nên áp dụng chiến thuật nào?',
      options: [
        {
          id: 'a',
          text: 'Phá cầu, xẻ đường, đào hố bẫy ngựa và đánh du kích bất ngờ khắp nơi để chia cắt kỵ bộ khỏi thủy quân.',
          best: true,
          feedback: 'Tuyệt đỉnh binh pháp! Trình Bằng Phi không tiến được đành quay về Vạn Kiếp bỏ mặc thủy quân Ô Mã Nhi đơn độc tiến thẳng vào bãi cọc Bạch Đằng!',
          buffLabel: '+30% Sát thương bẫy địa hình & Làm chậm kỵ binh giặc',
        },
        {
          id: 'b',
          text: 'Giữ nguyên cầu đường rồi dàn bộ binh quyết chiến trực diện với kỵ binh Trình Bằng Phi.',
          best: false,
          feedback: 'Giữ nguyên cầu đường sẽ tạo điều kiện cho kỵ binh giặc cơ động nhanh và yểm trợ hai bên bờ cho Ô Mã Nhi.',
        },
        {
          id: 'c',
          text: 'Chỉ chặn ở cửa biên giới, không đánh phá trên đường từ Vạn Kiếp ra sông.',
          best: false,
          feedback: 'Nếu Trình Bằng Phi áp sát được bờ sông Bạch Đằng, trận địa phục kích hai bên bờ của quân ta sẽ bị lộ và gặp nguy hiểm.',
        },
      ],
      lesson: 'Chiến thuật phá cầu xẻ đường, bẫy hầm chông và đánh du kích phối hợp dân binh đã chia cắt hoàn toàn thủy – bộ địch, mở màn cho trận quyết chiến Bạch Đằng.',
    },
    outroDialogue: [
      {
        speaker: 'Hưng Đạo Đại Vương',
        title: 'Quốc công Tiết chế',
        portrait: 'tran-hung-dao',
        side: 'left',
        text: 'Trình Bằng Phi buộc phải quay lại Vạn Kiếp bỏ mặc thủy quân! A Bát Xích trúng tên độc, còn Thoát Hoan phải cho lính lấy khiên che kín người tháo chạy tắt qua biên giới!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Ô Mã Nhi và Phàn Tiếp đã hoàn toàn bị cô lập trên sông Bạch Đằng! Con nước triều cường sáng mai sẽ quyết định vận mệnh non sông!',
      },
    ],
    handbook: {
      chapter: 11,
      title: 'Chia Cắt Đường Bộ — Phục Kích Nội Bàng – Chi Lăng',
      dateLabel: 'Tháng 3 – 4/1288',
      place: 'Đường bộ Vạn Kiếp – Ải Nội Bàng – Thích Trúc (Lạng Sơn)',
      summary: 'Khi Thoát Hoan rút quân hai đường thủy bộ, Trần Hưng Đạo cho quân dân phá cầu, xẻ đường, đào hố bẫy ngựa dọc bờ sông khiến Trình Bằng Phi phải bỏ mặc thủy quân quay lại Vạn Kiếp. Trên đường bộ qua Nội Bàng về biên giới, quân Trần và dân binh mai phục khắp nơi: A Bát Xích trúng ba mũi tên độc mà chết, Thoát Hoan phải bắt quân lấy khiên che kín người mở đường máu chạy về Tư Minh.',
      keyFacts: [
        'Chiến thuật du kích nhỏ lẻ nhưng liên tục (đào hầm, phá cầu, bắn tên độc rồi rút nhanh) làm tan rã đội quân bộ đông đảo.',
        'Trần Hưng Đạo bố trí chốt chặn ở mọi nhánh sông để ép Ô Mã Nhi đi đúng vào luồng lạch đã cắm cọc.',
        'Kẻ phản bội Trần Ích Tắc phải sống lưu vong nhục nhã nơi đất khách, mỗi lần sứ Đại Việt sang đều trốn tránh.',
      ],
      quote: 'Trận này không phá xong giặc Nguyên thì không về bến sông này nữa!',
      quoteBy: 'Lời thề sông Hóa của Hưng Đạo Đại Vương Trần Quốc Tuấn',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 226–227, 239–244, 306–311',
    },
  },

  // ========================================================================= CHƯƠNG 12
  {
    id: 12,
    campaignNo: 3,
    campaignLabel: 'Kháng chiến lần III (1287–1288)',
    stageCodes: ['bach-dang'],
    title: 'Chương 12: Đại Thắng Sông Bạch Đằng',
    shortTitle: 'Sông Bạch Đằng 1288',
    dateLabel: '9/4/1288 (8 tháng 3 âm lịch)',
    place: 'Sông Bạch Đằng – Ngã ba sông Chanh (Quảng Ninh – Hải Phòng)',
    theme: 'bach-dang',
    gameplayMode: 'bach-dang-master',
    missionKind: 'tide-ambush',
    objectiveLabel: '4 Giai đoạn Bạch Đằng: ① Triều rút cắm đủ 8 cọc gỗ lim vào bãi cạn chính → ② Triều cường dụ thuyền Ô Mã Nhi qua bãi cọc → ③ Nước rút cọc lộ, phóng bè hỏa công diệt hạm đội → ④ Bắt sống & xử lý Ô Mã Nhi!',
    objectiveTarget: 8,
    timeLimitSec: 210,
    epilogueDecision: {
      title: 'Hậu sự Bạch Đằng (1288–1289): Bắt giam & Xử lý Tướng giặc Ô Mã Nhi',
      context: 'Toàn bộ ~400 chiến thuyền Nguyên bị tiêu diệt. Ô Mã Nhi và Phàn Tiếp bị bắt sống tại trận, áp giải về Thăng Long giam giữ nghiêm ngặt trong ngục thất. Ít lâu sau Phàn Tiếp bị bệnh chết trong ngục. Đến năm 1289, Hốt Tất Liệt sai sứ đòi triều Trần trao trả Ô Mã Nhi. Ô Mã Nhi là viên tướng cực kỳ tàn ác, từng đốt phá làng mạc và hèn hạ quật phá Chiêu Lăng (lăng mộ vua Trần Thái Tông).',
      prompt: 'Nếu thả nguyên vẹn Ô Mã Nhi thì để lại mối họa lớn cho Đại Việt; còn công khai chém đầu thì Hốt Tất Liệt sẽ lấy cớ đánh lần thứ tư! Triều đình nhà Trần đã chọn kế sách vẹn cả đôi đường nào?',
      options: [
        {
          id: 'a',
          text: 'Công khai chém đầu Ô Mã Nhi trước mặt sứ thần nhà Nguyên để hả giận.',
          best: false,
          feedback: 'Nếu xử tử công khai, Hốt Tất Liệt sẽ lấy ngay cớ đó để phát động cuộc chiến tranh xâm lược lần thứ tư, nhân dân Đại Việt lại chịu cảnh binh đao.',
        },
        {
          id: 'b',
          text: 'Thả Ô Mã Nhi đi thuyền an toàn về Bắc Kinh để lấy lòng Hốt Tất Liệt.',
          best: false,
          feedback: 'Ô Mã Nhi là tướng thủy quân lão luyện, tàn bạo và thông thạo đường biển Đại Việt; thả hắn nguyên vẹn về sẽ để lại hậu họa cực lớn!',
        },
        {
          id: 'c',
          text: 'Giữ thể diện ngoại giao: cấp thuyền tiễn Ô Mã Nhi về nước (mùa xuân 1289), nhưng bí mật sai thợ lặn tài giỏi (thủy quân nhà Trần) lặn đục thủng đáy thuyền giữa biển khiến hắn chết chìm!',
          best: true,
          feedback: 'Tuyệt đỉnh mưu lược ngoại giao – quân sự của nhà Trần! Vừa trừ tuyệt hậu họa tên tướng tàn ác đã xâm phạm Chiêu Lăng, vừa khiến Hốt Tất Liệt không có cớ gây chiến tranh lần thứ tư!',
          buffLabel: 'Mở trọn vẹn Hồ sơ Hậu sự Ô Mã Nhi (1289) & Phong Đại vương Thượng Quốc Công!',
        },
      ],
      historicalEnding: 'Mùa xuân năm Kỷ Sửu (1289), vua Trần Nhân Tông cấp thuyền đưa Ô Mã Nhi về nước nhưng sai người lặn xuống đục thuyền giữa biển cho hắn chết chìm. Sau đó vua đốt hết các biểu hàng bị ép viết để yên lòng dân, biên soạn sách Trung Hưng thực lục và phong Trần Hưng Đạo làm Đại vương Thượng Quốc Công!',
    },
    ally: {
      id: 'tran-hung-dao',
      name: 'Hưng Đạo Đại Vương',
      title: 'Quốc công Tiết chế — Đại vương Thượng Quốc Công',
      portrait: 'tran-hung-dao',
      robeColor: '#991b1b',
      accentColor: '#f6c445',
      skillName: 'Cọc Lim Hỏa Công Bạch Đằng',
      skillDesc: 'Thúc thủy triều rút lộ bãi cọc gỗ lim bịt sắt & thả hàng loạt bè hỏa công thiêu rụi chiến thuyền Nguyên!',
      skillCooldown: 7.5,
      skillKind: 'stake-trap',
    },
    secondaryAlly: { name: 'Nguyễn Khoái', portrait: 'nguyen-khoai', robeColor: '#3f6b3a', accentColor: '#f6c445' },
    bossName: 'Ô Mã Nhi & Phàn Tiếp',
    bossTitle: 'Thống soái 400 chiến thuyền Nguyên',
    bossPortrait: 'o-ma-nhi',
    enemyTypes: [
      { name: 'Chiến thuyền lớn Nguyên', kind: 'ship', hp: 96, speed: 86, damage: 14, ranged: true, color: '#3b2416', accent: '#ef4444', radius: 24 },
      { name: 'Thuyền tiên phong Ô Mã Nhi', kind: 'ship', hp: 76, speed: 102, damage: 12, ranged: true, color: '#523421', accent: '#f59e0b', radius: 20 },
      { name: 'Lính thủy đổ bộ', kind: 'infantry', hp: 64, speed: 108, damage: 13, color: '#334155', accent: '#fbbf24', radius: 16 },
    ],
    introDialogue: [
      {
        speaker: 'Hưng Đạo Đại Vương',
        title: 'Quốc công Tiết chế',
        portrait: 'tran-hung-dao',
        side: 'left',
        text: 'Dân làng ven bến đò Rừng đã chỉ rõ từng giờ con nước triều cường lên xuống! Hôm nay mùng 8 tháng 3 âm lịch, bãi cọc gỗ lim – táu dài 3 thước đã đóng kín ngã ba sông Chanh!',
      },
      {
        speaker: 'Hưng Đạo Đại Vương',
        title: 'Quốc công Tiết chế',
        portrait: 'tran-hung-dao',
        side: 'left',
        text: 'Tướng Nguyễn Khoái đang đem thuyền nhẹ khiêu chiến nhử Ô Mã Nhi vào trận địa lúc nước còn cao! Minh Vũ, hãy cầm chân giặc đợi đến trưa khi thủy triều rút, bãi cọc gỗ lim sẽ nhô lên xé toạc thuyền địch!',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Tiểu tướng Đông A',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Bè hỏa công và phục binh hai bên bờ đều đã sẵn sàng! Toàn quân quyết một trận đại thắng Bạch Đằng vang dội ngàn năm!',
      },
    ],
    tactical: {
      doctrine: 'khoan-thu-suc-dan',
      doctrineName: 'Khoan thư sức dân',
      situation: '5 giờ sáng ngày 8/3 âm lịch, triều cường đang cao che khuất bãi cọc gỗ lim; hạm đội Ô Mã Nhi đang tiến vào. Nếu đánh tổng lực quá sớm, thuyền giặc sẽ vượt qua bãi cọc thoát ra biển.',
      prompt: 'Nhịp độ tác chiến quyết định chiến thắng lịch sử trên sông Bạch Đằng là gì?',
      options: [
        {
          id: 'a',
          text: 'Cho đội quân cảm tử Nguyễn Khoái nhử và kìm chân địch lúc triều cao; đợi đúng giữa trưa nước rút lộ bãi cọc gỗ lim mới nổi trống thả bè hỏa công và tổng công kích hai bờ!',
          best: true,
          feedback: 'Đại thắng lịch sử! Hơn 400 chiến thuyền giặc vướng cọc vỡ toác bốc cháy ngút trời, Ô Mã Nhi và Phàn Tiếp bị bắt sống tại trận!',
          buffLabel: '+35% Sát thương Bãi Cọc Gỗ Lim & Bè Hỏa Công',
        },
        {
          id: 'b',
          text: 'Thả toàn bộ bè hỏa công ngay khi nước triều còn cao nhất để dọa giặc quay đầu.',
          best: false,
          feedback: 'Khi nước còn cao, thuyền giặc dễ dàng cơ động né bè lửa và thoát qua bãi cọc an toàn.',
        },
        {
          id: 'c',
          text: 'Đóng cọc lộ hẳn trên mặt nước ngay từ sáng sớm để chặn không cho thuyền giặc đi vào.',
          best: false,
          feedback: 'Để lộ cọc sớm khiến Ô Mã Nhi phát hiện và tìm nhánh sông khác thoát ra biển thay vì sa vào bẫy.',
        },
      ],
      lesson: 'Chiến thắng Bạch Đằng 1288 kết tinh trí tuệ quân sự của Hưng Đạo Đại Vương và sức dân cả nước. Lời di huấn bất hủ của người năm 1300: "Khoan thư sức dân để làm kế sâu rễ bền gốc, ấy là thượng sách giữ nước vậy!"',
    },
    outroDialogue: [
      {
        speaker: 'Hưng Đạo Đại Vương',
        title: 'Đại vương Thượng Quốc Công',
        portrait: 'tran-hung-dao',
        side: 'left',
        text: '400 chiến thuyền giặc đã bị tiêu diệt! Ô Mã Nhi và Phàn Tiếp đã bị bắt sống! Ba lần kháng chiến chống quân Nguyên Mông hung hãn nhất thiên hạ đã toàn thắng vẻ vang!',
      },
      {
        speaker: 'Hưng Đạo Đại Vương',
        title: 'Đại vương Thượng Quốc Công',
        portrait: 'tran-hung-dao',
        side: 'left',
        text: 'Minh Vũ, con đã đi trọn 12 chiến dịch Đông A, xứng đáng được phong quân hàm cao nhất: Đại vương Thượng Quốc Công! Hãy luôn ghi nhớ thượng sách giữ nước muôn đời: "Quân tướng một lòng như cha với con, và khoan thư sức dân để làm kế sâu rễ bền gốc!"',
      },
      {
        speaker: 'Minh Vũ',
        title: 'Đại vương Thượng Quốc Công',
        portrait: 'minh-vu',
        side: 'right',
        text: 'Thần xin khắc cốt ghi tâm! "Xã tắc hai phen bon ngựa đá, Non sông ngàn thuở vững âu vàng!" Sổ Tay Sử Việt 12 trang đã trọn vẹn!',
      },
    ],
    handbook: {
      chapter: 12,
      title: 'Đại Thắng Bạch Đằng 1288 & Thượng Sách "Khoan Thư Sức Dân"',
      dateLabel: '9/4/1288 (8 tháng 3 âm lịch năm Mậu Tý)',
      place: 'Sông Bạch Đằng – Ngã ba sông Chanh (Quảng Ninh – Hải Phòng)',
      summary: 'Kế thừa bài học Ngô Quyền, Hưng Đạo Vương cùng nhân dân đẵn gỗ lim, táu chuốt cọc nhọn cao gần 3m đóng ngầm dưới ngã ba sông Chanh, hỏi kỹ bà hàng nước bến đò Rừng về con nước triều. Sáng 8/3 âm lịch (9/4/1288), Nguyễn Khoái nhử và kìm chân đoàn thuyền Ô Mã Nhi – Phàn Tiếp chờ đến trưa thủy triều rút. Cọc nhô lên đâm thủng thuyền giặc, bè hỏa công và phục binh hai bờ xông ra diệt 400 thuyền, bắt sống Ô Mã Nhi và Phàn Tiếp đưa về giam ở Thăng Long. Phàn Tiếp sau bị bệnh chết; mùa xuân năm 1289, vua Trần Nhân Tông cấp thuyền trả Ô Mã Nhi để giữ hòa khí nhưng bí mật sai thợ lặn đục đáy thuyền giữa biển trừ tuyệt hậu họa.',
      keyFacts: [
        'Bắt sống Ô Mã Nhi, Phàn Tiếp và thu khoảng 400 chiến thuyền, chấm dứt vĩnh viễn mộng xâm lược Đại Việt của đế quốc Nguyên Mông.',
        'Hậu sự Ô Mã Nhi (1289): giam nghiêm ngặt ở Thăng Long (Phàn Tiếp bệnh chết), rồi cấp thuyền tiễn về nước nhưng lặn đục thuyền giữa biển cho chết chìm để Hốt Tất Liệt không có cớ đánh lần 4.',
        'Vua Trần Nhân Tông đốt biểu hàng, phong Trần Hưng Đạo làm Đại vương Thượng Quốc Công; trước khi mất năm 1300 ông dặn thượng sách "Khoan thư sức dân để làm kế sâu rễ bền gốc".',
      ],
      quote: 'Sao cho quân tướng cùng chung một bụng như cha với con thì mới dùng được. Thêm nữa, phải khoan thư sức dân để làm cái kế sâu rễ bền gốc. Ấy là thượng sách của việc giữ nước vậy!',
      quoteBy: 'Lời di huấn năm 1300 của Đại vương Thượng Quốc Công Trần Hưng Đạo',
      pdfRef: 'Lịch Sử Việt Nam Bằng Tranh Tập 5, tr. 228–253, 308–316 (sách tr. 226–314)',
    },
  },
];

/** Ánh xạ mã chặng local (hk_saga_stages.code) sang số chương 2D Top-Down (1..12) */
const STAGE_TO_CHAPTER: Record<string, number> = {
  'binh-le-nguyen': 1,
  'vuon-khong-nha-trong': 2,
  'dong-bo-dau': 3,
  'binh-than': 4,
  'dien-hong': 4,
  'rut-lui-1285': 5,
  'ham-tu': 6,
  'chuong-duong': 7,
  'tay-ket': 8,
  'chuan-bi-1287': 9,
  'van-don': 9,
  'van-kiep-1288': 10,
  'bach-dang': 12,
};

export function chapterForStageCode(code?: string | null, campaignNo?: number): TopDownChapter {
  if (code && STAGE_TO_CHAPTER[code]) {
    return TOPDOWN_CHAPTERS[STAGE_TO_CHAPTER[code] - 1];
  }
  if (campaignNo === 2) return TOPDOWN_CHAPTERS[3];
  if (campaignNo === 3) return TOPDOWN_CHAPTERS[8];
  return TOPDOWN_CHAPTERS[0];
}

export function chapterById(id: number): TopDownChapter {
  return TOPDOWN_CHAPTERS.find((c) => c.id === id) ?? TOPDOWN_CHAPTERS[0];
}
