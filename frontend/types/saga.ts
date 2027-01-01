/** Kiểu dữ liệu của Hành trình Đông A (/api/saga): bản đồ, chặng, phiên chơi, thách đấu và bộ sưu tập. Đáp án không bao giờ nằm trong các kiểu gửi cho học sinh. */
import type { EquippedItem, Hud } from '@/types/gamification';

export type StageState = 'locked' | 'ready' | 'learning' | 'done';
export type StepState = 'locked' | 'ready' | 'done' | 'none';
export type XY = [number, number];

export interface SagaCampaign {
  campaign_no: number; title: string; short_title: string; years: string; enemy: string; places: string; summary: string;
  stages: number; done: number; stars: number; max_stars: number; percent: number; completed: boolean; is_new: boolean; available: boolean;
}
export interface StreakChestInfo {
  key: string;
  cycle: number;
  days: number;
  target: 7;
  percent: number;
  ready: boolean;
  opened: boolean;
  total_opened: number;
  max_gold: number;
  odds: Array<{ rarity: ChestRarity; percent: number }>;
}
export interface SagaHome {
  learner: { name: string; full_name: string; avatar_url: string | null; class_name: string | null };
  hud: Pick<Hud, 'level' | 'gold' | 'xp' | 'streak' | 'study' | 'hearts' | 'daily' | 'unseen_celebrations' | 'checked_in'>;
  campaigns: SagaCampaign[];
  next: { stage_id: number; title: string; campaign_no: number; state: StageState } | null;
  daily: { title: string; progress: number; target: number; done: boolean; reward_xp: number; reward_gold: number; done_count: number; total: number } | null;
  /** số lời thách đấu đang chờ em trả lời */
  duel_invites: number; totals: { stages: number; done: number };
  /** khung ảnh đại diện và danh hiệu đang trang bị */
  look?: SagaLook;
  /** trang phục, vũ khí và cờ hiệu chiến trận đang mặc (từ Cửa hàng / Kho đồ) */
  equipment?: { outfit: EquippedItem | null; weapon: EquippedItem | null; banner: EquippedItem | null };
  /** Rương năng lượng Rồng Sử Nhi theo chuỗi 7 ngày liên tiếp */
  streak_chest?: StreakChestInfo;
}

/** Kiểu trận của bước 3: `tactics` / `bachdang` = trận theo lượt kiểu cũ (máy chủ còn giữ), `topdown` = chỉ có trận trên tranh (migration 118, 01/01/2027: chặng nào cũng có bước 3) */
export type BattleMode = 'tactics' | 'bachdang' | 'topdown';
export interface StageBrief {
  id: number; code: string; campaign_no: number; position: number; order: number; title: string; place: string; date_label: string; kind: 'battle' | 'council' | 'strategy' | 'prepare'; icon: string; summary: string;
  map_x: number; map_y: number; anchor_x: number | null; anchor_y: number | null; has_battle: boolean; battle_mode: BattleMode | null;
  state: StageState; lock_reason: string | null; stars: number; knowledge_percent: number; battle_stars: number;
  lore?: { have: number; total: number };
  /** 12/12/2026 – 4 bước: `order` = nghe kể chuyện (cuối video có Xếp diễn biến – `timeline`, không còn là bước riêng), `lesson` = học thẻ, `practice` = quiz tổng (cùng bước 2), `battle` = bước 3, `summary` = bước 4 (`ready`: đủ điều kiện, mở trang là hoàn thành) */
  steps: { order: StepState; lesson: StepState; practice: StepState; timeline: StepState; battle: StepState; summary: StepState; next: StepKey | 'replay' | null };
}
export type StepKey = 'order' | 'lesson' | 'practice' | 'timeline' | 'battle' | 'summary';
export interface SagaMapInfo {
  campaign_no: number; title: string; short_title: string; years: string; enemy?: string; places?: string; summary?: string;
  image_key: string; image_url: string | null; image_w: number; image_h: number; credit: string; credit_url: string | null;
}
/** Hòm báu trên bản đồ (17/11/2026): `after` = số thứ tự chặng đứng trước hòm; hòm cuối phần có `after` bằng số chặng của phần */
/** Hòm báu bí ẩn: độ hiếm chỉ lộ ra khi mở; `odds` là tỉ lệ công bố, `max_gold` là mức vàng cao nhất */
export type ChestRarity = 'common' | 'rare' | 'epic' | 'legendary';
export interface SagaChest { key: string; kind: 'stage' | 'part' | 'streak'; after: number; state: 'locked' | 'ready' | 'opened'; max_gold?: number; odds?: Array<{ rarity: ChestRarity; percent: number }> }
/** Khung ảnh đại diện / cờ hiệu (logo) / danh hiệu nhận từ hòm báu và thành tích */
export type LookRarity = 'common' | 'rare' | 'epic' | 'legendary';
export interface LookItem { code: string; name: string; rarity: LookRarity }
export interface LookSlot extends LookItem { need: string; unlocked: boolean; price?: number; source?: 'free' | 'achievement' | 'shop' | null }
export interface SagaLook { frame: LookItem | null; title: LookItem | null; /** ảnh đại diện có sẵn (Rồng Con, danh tướng); null = ảnh / chữ cái của em */ avatar?: string | null; /** cờ hiệu / logo nhỏ gắn góc ảnh đại diện */ flag?: LookItem | null }
export interface Wardrobe { frames: LookSlot[]; flags?: LookSlot[]; titles: LookSlot[]; avatars: string[]; avatar_items?: LookSlot[]; opened: number; total: number; gold?: number; equipped: SagaLook }
export interface CosmeticBuyResult { item: string; kind: 'frame' | 'flag' | 'title' | 'avatar'; code: string; gold: number; wardrobe: Wardrobe }
/** 01/01/2027: bỏ Khiên Cơ Hội Thứ Hai; thêm Nghe Lại Rồng Con, Ngọc Bội Loại Trừ, Mốc Neo Sử Liệu (thang trợ giúp 4 bậc) và ba quyền hỏi ý kiến */
export type StudyBoosterCode = 'cuon-su-goi-mo' | 'nghe-lai-rong-con' | 'ngoc-boi-loai-tru' | 'moc-neo-su-lieu' | 'dong-bang-gio' | 'nhan-doi-kn'
  | 'hoi-y-kien-quan-si' | 'hoi-rong-con' | 'hoi-nha-thong-thai';
export interface StudyBoosterItem {
  code: StudyBoosterCode;
  name: string;
  badge: string;
  description: string;
  where: string;
  price: number;
  max_qty: number;
  color: string;
  /** bậc trong thang trợ giúp: 1 gợi mở, 2 xem lại nguồn, 3 loại trừ, 4 đặt sẵn một phần; null = giờ làm bài, động lực */
  tier: 1 | 2 | 3 | 4 | null;
  activatable?: boolean;
  /** quyền hỏi ý kiến (quân sĩ, Nhà thông thái, Rồng Con): ý kiến có thể sai, em tự quyết */
  ask?: boolean;
  /** số em đang có trong Kho đồ (đồ câu được có thể nhiều hơn `max_qty`; Cửa hàng chỉ bán thêm khi còn dưới `max_qty`) */
  qty: number;
}
export interface StudyBoostersView {
  gold: number;
  hints_50_50: number;
  freezes: number;
  xp_boost_until: string | null;
  xp_boost_left_s: number;
  items: StudyBoosterItem[];
}
export interface BoosterBuyResult { item: string; code: StudyBoosterCode; gold: number; boosters: StudyBoostersView }
export interface StudyCue { stage_title: string | null; objective: string | null; source_title: string | null; hint_text: string }
/** Nghe Lại Rồng Con: đoạn câu chuyện của chặng gần câu hỏi nhất (`page` tính từ 0) */
export interface StudyReplay { page: number; title: string; text: string }
/** Mốc Neo Sử Liệu: Xếp trình tự – sự kiện `id` ở đúng vị trí `pos` (từ 0); Ghép cặp – thẻ vế trái `left` nối sẵn với thẻ vế phải `right` */
export type StudyAnchor = { id: string; pos: number } | { left: string; right: string };
/** Hỏi Ý Kiến Quân Sĩ: số phiếu (tổng 100) của mỗi phương án còn lại, theo mã phương án */
export type StudyPoll = Record<string, number>;
/** mức chắc chắn của một ý kiến: 2 chắc chắn, 1 khá chắc, 0 chưa chắc */
export type StudySure = 0 | 1 | 2;
/** Hỏi Nhà Thông Thái: ý kiến của Sử quan và Thầy đồ */
export interface StudySage { who: string; choice: string; sure: StudySure }
/** Hỏi Rồng Con Đồng Hành: phương án Rồng Con nghiêng về và một câu trong câu chuyện của chặng */
export interface StudyBuddy { choice: string; sure: StudySure; clue: string | null }
export interface ChestOpen {
  key: string; kind: 'stage' | 'part' | 'streak'; first: boolean; rarity?: ChestRarity; gold: number; xp: number; freeze?: number; freeze_as_gold?: number;
  unlocked?: Array<LookItem & { kind: 'frame' | 'title'; equipped: boolean }>; opened?: number; total?: number;
  odds?: Array<{ rarity: ChestRarity; percent: number }>; next?: { name: string; rarity: LookRarity; left: number } | null;
}
export interface CampaignView { map: SagaMapInfo; stages: StageBrief[]; current_stage_id: number | null; totals: { stages: number; done: number; stars: number; max_stars: number }; chests?: SagaChest[] }

export interface CardBrief { code: string; name: string; title: string; rarity: 'common' | 'rare' | 'epic' | 'legendary'; portrait: string; hidden?: boolean }
export interface StageDetail extends StageBrief {
  objectives: Array<{ id: string; text: string }>; cards_count: number; pass_percent: number;
  practice: { items: number; kinds: Array<{ kind: ItemKind; label: string; count: number }>; best: number; tries: number; passed: boolean };
  battle: { title: string; mode: BattleMode; best: number; stars: number; tries: number; won: boolean } | null;
  /** `bonus_card`: thẻ tặng thêm ngoài thẻ chính (Ngô Quyền ở chặng Bạch Đằng) */
  rewards: { xp: number; gold: number; card: CardBrief | null; bonus_card?: CardBrief | null; has_badge: boolean };
  completed_at: string | null; unlocks_next: { id: number; title: string } | null;
  /** Bước 1 · Nghe kể chuyện: câu chuyện Rồng Con kể (kèm 3 – 5 câu hỏi xen giữa, không có đáp án), tiến độ xem và 3 lượt câu cá lấy gợi ý */
  quan_lenh?: { story: StageStory; casts: FishItem[]; total: number; done: boolean; bag: Partial<Record<FishCode, number>>; checks?: StoryCheck[]; watch?: StoryWatch;
    /** lượt đã đủ 3 món và hôm nay còn câu lượt mới ở chặng này được (01/01/2027: mỗi chặng một lượt mỗi ngày) */
    again?: boolean };
  /** Bước 2 · quiz tổng: `total` câu, đúng từ `pass` câu là qua, `limit_s` giây cho cả bài (09/12/2026); trang tổng quan kiểu Moodle: các lượt đã nộp, lượt đang làm dở (12/12/2026) */
  quiz?: { total: number; pass: number; limit_s: number; attempts?: QuizAttempt[]; active?: { session_id: number; answered: number; total: number; left_s: number } | null;
    /** 12/12/2026 (Moodle): số lượt được làm (3), cách tính điểm (lấy cao nhất), số lượt đã dùng trong 3 lượt hiện tại */
    allowed?: number; grading?: 'highest'; used?: number };
  /** Xếp diễn biến ở cuối video của bước 1 (12/12/2026; trước đó là bước 3) */
  timeline?: { events: number; best: number; tries: number; passed: boolean };
  /** Trọng tâm của chặng: các thẻ kiến thức theo loại (12/12/2026) */
  focus?: Array<{ id: string; kind: 'who' | 'where' | 'when' | 'why' | 'how'; kind_label: string; title: string; objective: string }>;
}
/** Một câu hỏi trong video / bài đọc: hiện ngay sau trang `page` (đếm từ 1) */
export interface StoryCheck { id: string; page: number; prompt: string; options: Choice[] }
/** `current`: lượt nằm trong 3 lượt hiện tại (sau lần học lại gần nhất); `session_id` để mở trang xem lại của lượt đó */
export interface QuizAttempt { no: number; session_id?: number; finished_at: string | null; right: number; total: number; percent: number; points: number; passed: boolean; timeout: boolean; current?: boolean }
/**
 * Câu đã trả lời. 12/12/2026: chọn sai thì nghe lại rồi chọn lại tới khi đúng – `ok` = đã đúng (kèm đáp án, lời giải), chưa đúng thì chỉ có các lựa chọn sai đã thử (`wrong`);
 * `first` = đúng ngay lần đầu, `tries` = số lần chọn.
 */
export interface StoryAnswer { chosen: string; ok: boolean; first?: boolean; tries?: number; wrong?: string[]; correct_id?: string; explain?: string;
  /** chọn sai: câu của câu chuyện có đáp án (video tua về câu này, bản đọc tô vàng) */
  line?: string | null }
/** Tiến độ xem câu chuyện: `done` = đã xem / đọc xong (có sao); `answered` = số câu đã đúng, `right` = số câu đúng ngay lần đầu */
export interface StoryWatch { done: boolean; mode: 'video' | 'read' | null; total: number; answered: number; right: number; tries?: number; answers: Record<string, StoryAnswer>;
  /** 12/12/2026: em phải học lại (sai 3 lần ở Xếp diễn biến / dùng hết 3 lượt quiz tổng) – xem lại và trả lời lại đúng `left` câu hỏi; `replay` = câu đã trả lời lại */
  relearn?: StoryRelearn | null }
export interface StoryRelearn { timeline: boolean; quiz: boolean; left: number; replay: Record<string, StoryAnswer> | null }
/** Kết quả một lần chọn: sai thì chưa có đáp án – `page` = trang chứa câu trả lời để tua lại nghe */
export interface StoryCheckResult {
  check: string; chosen: string; correct: boolean; correct_id?: string; explain?: string; first: boolean; first_try?: boolean; tries?: number; wrong?: string[]; page?: number;
  /** chọn sai: câu của trang có đáp án để tua lại nghe (không phải đáp án) */
  line?: string | null;
  right: number; answered: number; total: number;
  /** câu đã đúng ở lần xem trước được hỏi lại (xem lại / học lại): không đổi kết quả lần đầu */
  replay?: boolean; relearn_done?: boolean; relearn?: StoryRelearn | null;
  /** trả lời đúng: tim sau khi hồi (13/12/2026); `heart_gain` = số tim vừa được thêm (0 khi tim đã đầy hoặc lớp tắt tim) */
  hearts?: Hud['hearts']; heart_gain?: number;
}
export type StoryDoneResult = StoryWatch & { first: boolean; xp: number };
export interface StoryPage { title: string; text: string; art: string | null }
export interface StageStory { greeting: string; pages: StoryPage[]; source: string; fiction: string; fallback: boolean }
/** 01/01/2027: câu được mọi món trợ giúp của quiz tổng (cả Gợi ý 50/50 của Cửa hàng và ba quyền hỏi ý kiến), món vào thẳng Kho đồ */
export type FishCode = 'goi-y-50-50' | StudyBoosterCode;
export interface FishItem { code: FishCode; name: string; badge: string; description: string; color: string }
/** `qty`: số em đang có trong Kho đồ sau khi câu; `bag` luôn rỗng (túi riêng của chặng đã bỏ, giữ khóa cho trang cũ còn mở); `again`: hôm nay còn câu lượt mới ở chặng này được không */
export interface FishResult { cast: number; total: number; item: FishItem; caught: FishItem[]; qty: number; bag: Partial<Record<FishCode, number>>; done: boolean; again?: boolean }

export interface SourceRef { key: string; title: string; publisher: string; url: string | null; note: string | null }
export interface LessonCard { id: string; kind: 'who' | 'where' | 'when' | 'why' | 'how'; kind_label: string; tag?: string; title: string; body: string; facts: Array<{ label: string; value: string }>; objective: string; objective_text: string | null; source: SourceRef | null; art: string | null;
  /** Mã tranh của thẻ (14/12/2026: thẻ không còn kèm câu điền / câu Rồng Con kể lại – trò Khắc ấn, Bắt lỗi Rồng Con đã gỡ) */
  pic?: string | null }
export interface LessonView { stage: StageRef; objectives: Array<{ id: string; text: string }>; cards: LessonCard[]; sources: SourceRef[]; done: boolean }
export interface StageRef { id: number; title: string; place: string; date_label: string; campaign_no: number }

// ---------------------------------------------------------------------- câu hỏi có giờ: bước 3 của chặng và Thách đấu
export type ItemKind = 'quiz' | 'pairs' | 'sequence' | 'locate' | 'tactic';
interface ItemBase {
  id: number; kind: ItemKind; kind_label: string; prompt: string; objective: string; done: boolean; score: number | null; eliminated?: string[]; cue?: StudyCue | null; replay?: StudyReplay | null; anchor?: StudyAnchor | null;
  poll?: StudyPoll | null; sages?: StudySage[] | null; buddy?: StudyBuddy | null; points: number | null; timeout: boolean; generated: boolean;
  /** thời gian đọc đề (chưa tính giờ) và thời gian trả lời, tính bằng giây */
  read_s: number; limit_s: number;
  /** 12/12/2026 (bài làm kiểu Moodle): `blank` = nộp bài khi câu còn để trống; `review` = em chọn gì, đáp án đúng, lời giải (câu đã chấm) */
  blank?: boolean; review?: ItemReview | null;
  /** câu trả lời em đang chọn, chưa chấm (mọi câu trên một trang, nộp bài mới chấm) */
  draft?: Record<string, unknown> | null;
  /** câu đã chấm: câu trả lời em đã nộp (thứ tự em xếp, cặp em ghép, phương án em chọn) – trang Xem lại so với đáp án (13/12/2026) */
  answer?: Record<string, unknown> | null;
}
export interface ItemReview { chosen?: string | null; correct_id?: string; explanation?: string; objective_text?: string | null; source?: SourceRef | null; feedback?: string | null; best_feedback?: string | null; right?: boolean[]; order?: Array<{ id: string; text: string; when: string | null }>; labels?: Array<{ id: string; label: string }>; pairs?: Array<{ id: string; left: string; right: string }>; [k: string]: unknown }
export interface Choice { id: string; text: string }
export type PracticeItem =
  | (ItemBase & { kind: 'quiz'; options: Choice[] })
  | (ItemBase & { kind: 'tactic'; situation: string; options: Choice[] })
  | (ItemBase & { kind: 'sequence'; items: Choice[] })
  | (ItemBase & { kind: 'pairs'; left_label: string; right_label: string; cards: Array<{ token: string; side: 'left' | 'right'; text: string; matched: boolean }>; pairs_total: number; misses: number })
  | (ItemBase & { kind: 'locate'; campaign_no: number; spots: Array<{ id: string; letter: string; x: number; y: number }> });
export interface AnswerOutcome {
  item_id: number; done: boolean; correct: boolean; score: number; detail: Record<string, any>;
  explanation?: string; source?: SourceRef | null; objective_text?: string | null; stage_title?: string | null; timeout?: boolean;
  /** điểm câu này; ở bước 3 còn có số câu đúng / cần và có bổ sung câu mới không */
  points?: number; right?: number; target?: number; added?: boolean;
}
export interface PracticeFinished {
  percent: number; passed: boolean; stars: number; right: number; total: number; pass_percent: number | null; best: number; first_pass: boolean; xp: number;
  accuracy?: number; answered?: number; wrong?: number; points?: number; target?: number;
}

// ---------------------------------------------------------------------- trận đánh theo lượt
export type Side = 'ally' | 'enemy';
export interface TacticsUnit {
  id: string; side: Side; name: string; cls: string; cls_label: string; row: 'front' | 'back'; hp: number; max_hp: number; atk: number; def: number; spd: number; ranged: boolean; sprite: string;
  alive: boolean; guard: boolean; cd: number; burn: number; fx: string[]; tags: string[]; skill: { name: string; text: string; cost: number; cooldown: number; kind: string } | null;
}
export interface TacticsEvent {
  t: 'round' | 'turn' | 'attack' | 'skill' | 'defend' | 'fx' | 'down' | 'supply' | 'stratagem' | 'skip' | 'end';
  unit?: string; target?: string; dmg?: number; hp?: number; adv?: boolean; guarded?: boolean; name?: string; text?: string; n?: number; side?: Side; value?: number; ok?: boolean; status?: string; reason?: string | null;
  hits?: Array<{ id: string; dmg: number; hp: number; status?: string; heal?: number }>;
}
export interface TacticsView {
  mode: 'tactics'; title: string; intro: string; objective_text: string; tips: string[]; round: number; max_rounds: number; status: 'active' | 'won' | 'lost'; reason: string | null;
  supply: Record<Side, number>; objective: { type: string; rounds?: number; need?: number; tag?: string; unit?: string }; protect: string | null; queue: string[]; units: TacticsUnit[];
  actor: { id: string; attack_targets: string[]; skill: { usable: boolean; why: string | null; targets: string[] } | null } | null;
  stratagem: { state: 'none' | 'ready' | 'used'; name: string; text: string; prompt: string; options: Choice[] } | null;
  result: { won: boolean; stars: number; score: number; rounds: number; lost: number; text: string } | null;
}

// ---------------------------------------------------------------------- màn Bạch Đằng
export type BdPhase = 'prepare' | 'lure' | 'counter' | 'done';
export interface BdUnit {
  id: string; side: Side; role: 'bait' | 'fleet' | 'ship'; name: string; x: number; y: number; hp: number; max_hp: number; atk: number; speed: number;
  state: 'wait' | 'free' | 'slow' | 'stuck' | 'sunk' | 'escaped' | 'blocked'; chasing: boolean; flagship: boolean; key: boolean; fire: number; burn: number; acted: boolean; sprite: string;
}
export interface BdEvent {
  t: 'tide' | 'reveal' | 'stake' | 'unstake' | 'phase' | 'spawn' | 'blocked' | 'provoke' | 'move' | 'attack' | 'stuck' | 'slow' | 'refloat' | 'fire' | 'burn' | 'arrows' | 'sunk' | 'escape' | 'warn' | 'end';
  unit?: string; target?: string; at?: XY; path?: XY[]; units?: string[]; dmg?: number; hp?: number; ok?: boolean; level?: number; label?: string; phase?: BdPhase; text?: string; status?: string; reason?: string | null;
}
export interface BdPreview { enemies: Array<{ id: string; x: number; y: number; state: string }>; hit: boolean }
export interface BdView {
  mode: 'bachdang'; title: string; intro: string; phase: BdPhase; turn: number; status: 'active' | 'won' | 'lost'; reason: string | null; rules: string[]; trail: XY[]; briefing: string | null;
  tide: { level: number; label: string; forecast: Array<{ level: number; label: string; phase: string }> };
  grid: { w: number; h: number; cells: string[]; revealed: boolean }; zone: [number, number]; stakes: XY[]; stakes_left: number; stakes_turn_left: number; units: BdUnit[];
  options:
    | { can_stake: boolean; stakeable: XY[]; removable: XY[]; turns_left: number }
    | { moves: Array<{ to: XY } & BdPreview>; wait: BdPreview; provoke: ({ units: string[] } & BdPreview) | null; turns_left: number }
    | { allies: Array<{ unit: string; moves: Array<{ to: XY; attack: string[]; fire: string[] }> }>; turns_left: number }
    | null;
  result: { won: boolean; stars: number; score: number; stranded: number; escaped: number; mistakes: Array<{ code: string; text: string }>; good: string[]; text: string } | null;
}
export interface BattleFinished { won: boolean; stars: number; score: number; first_win: boolean; xp: number; best: number; text: string; mistakes?: Array<{ code: string; text: string }>; good?: string[]; stranded?: number; escaped?: number; rounds?: number; lost?: number }

// ---------------------------------------------------------------------- phiên chơi
interface SessionHead { session_id: number; seq: number; status: 'active' | 'done' | 'abandoned'; result: Record<string, any> | null; stage: StageRef | null; resumed?: boolean }
/** Phần chung của mọi lượt câu hỏi có giờ (Thách đấu) */
export interface TimedSession { session_id: number; seq: number; index: number; items: PracticeItem[]; timer: { limit_s: number; left_ms: number } | null; right: number; points: number }
/** Bài quiz tổng của bước 2 (09/12/2026): một đồng hồ cho cả bài (`timer`), mỗi câu trả lời một lần */
export type QuizSession = SessionHead & {
  kind: 'practice'; mode: 'quiz'; session_id: number; seq: number; index: number; items: PracticeItem[]; total: number; pass: number; right: number; answered: number; wrong: number; points: number;
  timer: { limit_s: number; left_ms: number } | null; bag: Partial<Record<FishCode, number>>; hearts: Hud['hearts'];
  /** lúc em bấm Bắt đầu (trang Xem lại ghi "Bắt đầu lúc", "Thời gian làm bài") */
  started_at?: string;
};
export interface QuizFinished {
  mode: 'quiz'; passed: boolean; right: number; answered: number; wrong: number; total: number; pass: number; percent: number; accuracy: number; points: number; bonus: number; timeout: boolean; blank?: number;
  stars: number; best: number; first_pass: boolean; xp: number;
  /** lượt thứ mấy trong số lượt được làm */
  attempt?: number; attempts_allowed?: number;
}
/** Xếp diễn biến (bước 3): `items` đã xáo; `locked[i]` = sự kiện đã đặt đúng ở ô i (kèm mốc thời gian) */
export type TimelineSession = SessionHead & {
  kind: 'timeline'; mode: 'timeline'; total: number; mistakes: number; checks: number; items: Choice[]; locked: Array<{ id: string; when: string | null } | null>;
};
export interface TimelineOutcome { right: number[]; wrong: number[]; mistakes: number; max_mistakes?: number; placed: Array<{ slot: number; id: string; when: string | null }> }
/** `failed`: sai đủ 3 lần – lượt dừng, em học lại (12/12/2026) */
export interface TimelineFinished { mode: 'timeline'; stars: number; accuracy: number; mistakes: number; checks: number; total: number; points: number; first: boolean; xp: number; best: number; failed?: boolean; max_mistakes?: number }
export type BattleSession = SessionHead & { kind: 'battle'; knowledge: number; events?: Array<TacticsEvent | BdEvent> } & (TacticsView | BdView);

export interface Completion {
  first: boolean; stars: number; knowledge_percent: number; battle: { stars: number; score: number } | null;
  rewards: { xp: number; gold: number; card: (CardBrief & { role_text?: string }) | null; bonus_card?: CardBrief | null; badge: { code?: string; name: string; icon: string; color: string } | null };
  next: { id: number; title: string; campaign_no: number } | null; campaign_done: boolean;
}
export interface ActResult<V, O, F> { seq: number; outcome: O; finished: F | null; completion: Completion | null; view: V; replayed: boolean }

/**
 * Kết quả của chặng (12/12/2026): sao, điểm và cách tính từng phần, mục tiêu đã nắm, điểm mạnh / phần cần ôn / việc nên làm, phần thưởng.
 * `completion` có khi em đủ điều kiện mà chưa ghi hoàn thành (luật 5 bước cũ): mở trang kết quả là hoàn thành.
 */
export interface StageSummary {
  stage: StageRef;
  result: { stars: number; knowledge_percent: number; practice_tries: number; battle: { stars: number; score: number; tries: number; title: string } | null; timeline?: { best: number; tries: number } | null; total_points: number };
  rewards: { xp: number; gold: number };
  next: { id: number; title: string; campaign_no: number } | null;
  parts?: {
    video: { total: number; first_right: number; right: number; done: boolean; points: number; items: Array<{ id: string; page: number; prompt: string; ok: boolean; first: boolean; tries: number }> } | null;
    timeline: { total: number; mistakes: number; stars: number; accuracy: number; points: number; best: number; tries: number } | null;
    quiz: { percent: number; right: number; total: number; points: number; bonus: number; tries: number; pass: number; items: Array<{ no: number; prompt: string; kind_label: string; objective: string | null; ok: boolean; half: boolean; blank: boolean; points: number }> } | null;
    battle: { title: string; stars: number; score: number; tries: number } | null;
  };
  score?: { video: number; timeline: number; quiz: number; battle: number; total: number };
  objectives?: Array<{ id: string; text: string; right: number; total: number; percent: number | null; evidence?: ObjectiveEvidence; cards?: string[] }>;
  analysis?: { strengths: string[]; weaknesses: string[]; tips: Array<{ text: string; step: 'lenh' | 'hoc' | 'luyen' | 'tran' }> };
  rules?: { quiz_pass: number; stars: Array<{ stars: number; from: number }>; events: number };
  completion?: Completion | null;
}
/** Bằng chứng của một mục tiêu (bản đồ đánh giá, 12/12/2026): câu hỏi trong video, Xếp diễn biến, câu quiz tổng */
export interface ObjectiveEvidence {
  video: { right: number; later: number; total: number } | null;
  timeline: { percent: number; mistakes: number; total: number } | null;
  quiz: { right: number; half: number; total: number } | null;
}
/** Lời nhận xét của Tiểu Tướng về kết quả chặng: `llm` = mô hình AI viết, `rules` = ghép theo luật (chưa bật mô hình) */
export interface StageAnalysis { text: string; mode: 'llm' | 'rules'; followups: string[] }

// ---------------------------------------------------------------------- thách đấu (04/12/2026)
/** Bạn cùng lớp: `ready` = hai em đã học chung ít nhất một chặng; `waiting` = em đã thách, đang chờ bạn trả lời */
export interface DuelMate { id: number; name: string; avatar_url: string | null; level: number; avatar: string | null; ready: boolean; waiting: boolean }
export type DuelResult = 'win' | 'lose' | 'draw' | 'waiting';
export interface DuelsView {
  learned: boolean; size: number; rewards_left: number; active: { id: number; name: string } | null; invites: Array<{ id: number; name: string }>; mates: DuelMate[];
  history: Array<{ id: number; name: string; other_id: number | null; mine: number; theirs: number | null; result: DuelResult }>;
}
export type DuelSession = SessionHead & TimedSession & { kind: 'duel'; mode: 'duel'; total: number; duel: { id: number; name: string } };
export interface DuelFinished { right: number; total: number; points: number; theirs: number | null; name: string; result: DuelResult; xp: number; gold: number }

// ---------------------------------------------------------------------- bộ sưu tập
export interface SagaCard extends CardBrief {
  owned: boolean; years?: string | null; intro?: string; role_text?: string; quote?: string | null; quote_source?: string | null; source?: string; source_url?: string | null; unlocked_at?: string;
  stage_id: number | null; stage_title: string | null; campaign_no: number | null;
}
export interface CardAlbum { total: number; owned: number; cards: SagaCard[]; latest_code: string | null }
// ---------------------------------------------------------------------- chiến dịch 2D Top-Down (12 chương & Sổ Tay Sử Việt)
export interface TopDownProgress {
  cleared: number[];
  stars: Record<string, number>;
  scores: Record<string, number>;
  handbook: number[];
  rank: { level: number; name: string; next_name: string | null; cleared: number; total: number };
}
export interface TopDownCompleteResult {
  progress: TopDownProgress;
  first_chapter: boolean;
  chapter_xp: number;
  battle_xp: number;
  stage_synced: boolean;
  completion: Completion | null;
}
