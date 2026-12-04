/** Kiểu dữ liệu của Hành trình Đông A (/api/saga): bản đồ, chặng, phiên chơi, ôn tập, bộ sưu tập và kho tư liệu. Đáp án không bao giờ nằm trong các kiểu gửi cho học sinh. */
import type { EquippedItem, Hud } from '@/types/gamification';
import type { PlacedBlock, TerrainInfo, WorldChangeInfo, WorldMapInfo } from '@/lib/world-map';

export type StageState = 'locked' | 'ready' | 'learning' | 'done' | 'review';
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
  hud: Pick<Hud, 'level' | 'gold' | 'xp' | 'streak' | 'daily' | 'unseen_celebrations'>;
  campaigns: SagaCampaign[];
  next: { stage_id: number; title: string; campaign_no: number; state: StageState } | null;
  daily: { title: string; progress: number; target: number; done: boolean; reward_xp: number; reward_gold: number; done_count: number; total: number } | null;
  review_due: number; totals: { stages: number; done: number };
  /** khung ảnh đại diện và danh hiệu đang trang bị */
  look?: SagaLook;
  /** trang phục, vũ khí và cờ hiệu chiến trận đang mặc (từ Cửa hàng / Kho đồ) */
  equipment?: { outfit: EquippedItem | null; weapon: EquippedItem | null; banner: EquippedItem | null };
  /** Rương năng lượng Rồng Sử Nhi theo chuỗi 7 ngày liên tiếp */
  streak_chest?: StreakChestInfo;
}

export interface StageBrief {
  id: number; code: string; campaign_no: number; position: number; order: number; title: string; place: string; date_label: string; kind: 'battle' | 'council' | 'strategy' | 'prepare'; icon: string; summary: string;
  map_x: number; map_y: number; anchor_x: number | null; anchor_y: number | null; has_battle: boolean; battle_mode: 'tactics' | 'bachdang' | null; has_world?: boolean;
  state: StageState; lock_reason: string | null; stars: number; knowledge_percent: number; battle_stars: number; review_due: number;
  lore?: { have: number; total: number };
  steps: { order?: StepState; lesson: StepState; practice: StepState; explore: StepState; world?: StepState; battle: StepState; summary?: StepState; next: 'order' | 'lesson' | 'practice' | 'explore' | 'battle' | 'summary' | 'replay' | null };
}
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
export type StudyBoosterCode = 'luot-thu-lai' | 'dong-bang-gio' | 'nhan-doi-kn' | 'cuon-su-goi-mo' | 'bao-ve-chuoi-cau';
export interface StudyBoosterItem {
  code: StudyBoosterCode;
  name: string;
  badge: string;
  description: string;
  where: string;
  inspired_by: string;
  price: number;
  max_qty: number;
  color: string;
  activatable?: boolean;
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
export interface ChestOpen {
  key: string; kind: 'stage' | 'part' | 'streak'; first: boolean; rarity?: ChestRarity; gold: number; xp: number; freeze?: number; freeze_as_gold?: number;
  unlocked?: Array<LookItem & { kind: 'frame' | 'title'; equipped: boolean }>; opened?: number; total?: number;
  odds?: Array<{ rarity: ChestRarity; percent: number }>; next?: { name: string; rarity: LookRarity; left: number } | null;
}
export interface CampaignView { map: SagaMapInfo; stages: StageBrief[]; current_stage_id: number | null; totals: { stages: number; done: number; stars: number; max_stars: number }; chests?: SagaChest[] }

export interface CardBrief { code: string; name: string; title: string; rarity: 'common' | 'rare' | 'epic' | 'legendary'; portrait: string; hidden?: boolean }
export interface StageDetail extends StageBrief {
  objectives: Array<{ id: string; text: string }>; cards_count: number; pass_percent: number;
  order_text?: { by: string; text: string } | null;
  practice: { items: number; kinds: Array<{ kind: ItemKind; label: string; count: number }>; best: number; tries: number; passed: boolean };
  explore: { title: string; done: boolean; hints: number; mistakes: number; world?: boolean };
  battle: { title: string; mode: 'tactics' | 'bachdang'; best: number; stars: number; tries: number; won: boolean } | null;
  rewards: { xp: number; gold: number; card: CardBrief | null; has_badge: boolean };
  completed_at: string | null; unlocks_next: { id: number; title: string } | null;
  /** Bước 1 · Quân lệnh (30/11/2026): câu chuyện nguồn gốc do Sửu Nhi kể và 3 lượt câu cá gợi ý cho Hội đồng quân sự */
  quan_lenh?: { story: StageStory; casts: FishItem[]; total: number; done: boolean; bag: Partial<Record<FishCode, number>> };
  /** Hội đồng quân sự kiểu mới: phải trả lời đúng `target` câu, mỗi câu `limit_s` giây */
  council?: { target: number; limit_s: number };
}
export interface StoryPage { title: string; text: string; art: string | null }
export interface StageStory { greeting: string; pages: StoryPage[]; source: string; fiction: string; fallback: boolean }
export type FishCode = 'goi-y-50-50' | 'luot-thu-lai' | 'cuon-su-goi-mo' | 'dong-bang-gio';
export interface FishItem { code: FishCode; name: string; badge: string; description: string; color: string }
export interface FishResult { cast: number; total: number; item: FishItem; caught: FishItem[]; bag: Partial<Record<FishCode, number>>; done: boolean }

export interface SourceRef { key: string; title: string; publisher: string; url: string | null; note: string | null }
export interface LessonCard { id: string; kind: 'who' | 'where' | 'when' | 'why' | 'how'; kind_label: string; tag?: string; title: string; body: string; facts: Array<{ label: string; value: string }>; objective: string; objective_text: string | null; source: SourceRef | null; art: string | null;
  /** Khắc ấn Binh thư (03/12/2026): mã tranh của thẻ và câu điền chỗ trống (không kèm đáp án) */
  pic?: string | null; seal?: { before: string; after: string; options: Choice[] } | null;
  /** Bắt lỗi Rồng Con (04/12/2026): ba câu Rồng Con kể lại thẻ, một câu kể sai (không kèm đáp án) */
  slip?: { lines: string[] } | null }
/** Ấn của thẻ: vàng = đúng ngay lần đầu, son = đúng sau khi đọc lại */
export type CardSealMark = 'vang' | 'son';
export interface LessonView { stage: StageRef; objectives: Array<{ id: string; text: string }>; cards: LessonCard[]; sources: SourceRef[]; lore?: string[]; world?: boolean; done: boolean; seals?: Record<string, CardSealMark | null>; reward_xp?: number }
export interface LoreCollect { card: string; correct: boolean; seal: CardSealMark | null; fresh: boolean; lore: string[]; total: number; done: boolean; first_done: boolean; xp: number;
  /** chỗ Rồng Con kể nhầm, gửi về khi em đã chỉ ra đúng câu sai */
  fix?: { said: string; right: string } }
export interface StageRef { id: number; title: string; place: string; date_label: string; campaign_no: number }

// ---------------------------------------------------------------------- luyện tập và ôn tập
export type ItemKind = 'quiz' | 'pairs' | 'sequence' | 'locate' | 'tactic';
interface ItemBase { id: number; kind: ItemKind; kind_label: string; prompt: string; objective: string; done: boolean; score: number | null; stage_title: string | null; eliminated?: string[]; second_chance?: boolean; cue?: StudyCue | null; points?: number | null; timeout?: boolean; generated?: boolean }
export interface Choice { id: string; text: string }
export type PracticeItem =
  | (ItemBase & { kind: 'quiz'; options: Choice[] })
  | (ItemBase & { kind: 'tactic'; situation: string; options: Choice[] })
  | (ItemBase & { kind: 'sequence'; items: Choice[] })
  | (ItemBase & { kind: 'pairs'; left_label: string; right_label: string; cards: Array<{ token: string; side: 'left' | 'right'; text: string; matched: boolean }>; pairs_total: number; misses: number })
  | (ItemBase & { kind: 'locate'; campaign_no: number; spots: Array<{ id: string; letter: string; x: number; y: number }> });
export interface AnswerOutcome {
  item_id: number; done: boolean; correct: boolean; score: number; detail: Record<string, any>;
  explanation?: string; source?: SourceRef | null; objective_text?: string | null; stage_title?: string | null; timeout?: boolean; streak?: number; streak_saved?: boolean; xp?: number; booster?: string;
  /** Hội đồng quân sự kiểu mới: điểm câu này, số câu đúng / cần, có bổ sung câu mới không */
  points?: number; right?: number; target?: number; added?: boolean;
}
export interface PracticeFinished {
  percent: number; passed: boolean; stars: number; right: number; total: number; pass_percent: number | null; best: number; first_pass: boolean; xp: number;
  mode?: 'council'; accuracy?: number; answered?: number; wrong?: number; points?: number; target?: number;
}
export interface ReviewFinished { right: number; total: number; percent: number; best_streak: number }

// ---------------------------------------------------------------------- nhập vai khám phá
export interface SceneNpc { id: string; name: string; role: string; sprite: string; at: XY; fictional: boolean }
export interface SceneItem { id: string; name: string; sprite: string; at: XY }
export interface SceneZone { id: string; name: string; rect: [number, number, number, number]; kind: 'enemy' | 'goal' | 'info' }
export interface ExploreEvent { t: 'say' | 'got' | 'gave' | 'ask' | 'right' | 'wrong' | 'step' | 'battle' | 'clue' | 'done'; who?: string; lines?: string[]; item?: string; prompt?: string; options?: Choice[]; text?: string }
export interface ExploreView {
  scene: 'village' | 'camp' | 'riverside' | 'palace' | 'shipyard'; title: string; intro: string; grid: string[]; spawn: XY; npcs: SceneNpc[]; items: SceneItem[]; zones: SceneZone[];
  progress: { step: number; total: number; done: boolean; hints: number; mistakes: number; inventory: Array<{ id: string; name: string }> };
  current: { id: string; type: string; goal: string; marker: string | null; has_clue: boolean; asking: { prompt: string; options: Choice[] } | null } | null;
  battle: { title: string; mode: 'tactics' | 'bachdang'; won: boolean } | null;
}
export interface ExploreFinished { hints: number; mistakes: number; first: boolean; xp: number; suggest_review: boolean }

// ---------------------------------------------------------------------- thế giới khối (bước Nhập vai của các chặng có nhiệm vụ khối, 21/11/2026)
export interface WorldLook { gender: 'nam' | 'nu'; robe: string; hat: string; skin: string }
export type WorldStepType = 'talk' | 'ask' | 'zone' | 'gather' | 'craft' | 'place' | 'battle' | 'give' | 'pick' | 'drill';
export interface WorldNeed { item?: string; zone?: string; count?: number; have?: number; own?: number; team?: number; total?: number; tide?: 'low' | 'high'; zones?: string[]; next?: string; command?: string; index?: number }
export interface WorldEvent { t: 'say' | 'got' | 'made' | 'placed' | 'gave' | 'ask' | 'right' | 'wrong' | 'step' | 'battle' | 'clue' | 'done' | 'wait' | 'award' | 'help'; who?: string; lines?: string[]; prompt?: string; options?: Choice[]; text?: string; item?: string; n?: number; code?: string }
/** Trang Sổ sử Đông A của một cuộc kháng chiến */
export interface WorldBookPage { campaign_no: number; years: string; title: string; unlocked: boolean; done: boolean; stages: { done: number; total: number }; events: Array<{ id: string; text: string }> }
export interface WorldSession {
  session_id: number; kind: 'explore'; seq: number; status: 'active' | 'done' | 'abandoned'; stage: StageRef | null; world: true;
  title: string; intro: string; map: WorldMapInfo; terrain: TerrainInfo; items: Record<string, string>;
  recipes: Record<string, { item: string; makes: number; needs: Record<string, number> }>; yield: Record<string, number>; regrow_ms: number;
  progress: { step: number; total: number; done: boolean; hints: number; mistakes: number; inventory: Record<string, number>; placed: Record<string, number> };
  current: { id: string; type: WorldStepType; goal: string; marker: string | null; has_clue: boolean; need: WorldNeed | null; asking: { prompt: string; options: Choice[] } | null } | null;
  room: { id: number; class_id: number | null; class_name: string | null; campaign_no: number; online: number };
  blocks: PlacedBlock[]; nodes: Array<{ x: number; z: number; until: number }>; tide: { state: 'low' | 'high'; until: number; period: number }; server_now: number;
  look: WorldLook & { chosen: boolean };
  battle: { title: string; mode: 'tactics' | 'bachdang'; won: boolean } | null;
  /** phần thưởng đã nhận (`title:…`, `route:…`), tuyến vận chuyển đã mở, dấu ấn của em trên bản đồ, dân làng góp sức (có danh hiệu Người giữ làng) */
  awards: string[]; routes_open: string[]; changes: WorldChangeInfo[]; village_help: boolean;
}
export const isWorldSession = (v: unknown): v is WorldSession => Boolean(v && typeof v === 'object' && (v as { world?: unknown }).world === true);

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
export type PracticeSession = SessionHead & {
  kind: 'practice' | 'review'; pass_percent: number | null; index: number; total: number; items: PracticeItem[]; timer?: { limit_s: number; left_ms: number } | null; streak?: number; streak_shield?: boolean;
  /** Hội đồng quân sự kiểu mới (30/11/2026) */
  mode?: 'council'; target?: number; right?: number; answered?: number; wrong?: number; points?: number; bag?: Partial<Record<FishCode, number>>;
};
export type ExploreSession = SessionHead & { kind: 'explore' } & ExploreView;
export type BattleSession = SessionHead & { kind: 'battle'; knowledge: number; events?: Array<TacticsEvent | BdEvent> } & (TacticsView | BdView);

export interface Completion {
  first: boolean; stars: number; knowledge_percent: number; battle: { stars: number; score: number } | null;
  rewards: { xp: number; gold: number; card: (CardBrief & { role_text?: string }) | null; badge: { code?: string; name: string; icon: string; color: string } | null; docs: Array<{ id: number; title: string; kind: string }> };
  next: { id: number; title: string; campaign_no: number } | null; campaign_done: boolean;
}
export interface ActResult<V, O, F> { seq: number; outcome: O; finished: F | null; completion: Completion | null; view: V; replayed: boolean }

export interface SummaryCompare { label: string; mine: string; history: string; ok: boolean }
export interface StageSummary {
  stage: StageRef;
  result: {
    stars: number; knowledge_percent: number; practice_tries: number; explore_hints: number; explore_mistakes: number; battle: { stars: number; score: number; tries: number; mode?: 'tactics' | 'bachdang'; title?: string } | null;
    council?: { points: number; right: number; answered: number; target: number } | null; total_points?: number;
  };
  compare?: SummaryCompare[]; comment?: string; comment_source?: string | null; battle_text?: string | null;
  rewards?: { xp: number; gold: number; card: CardBrief | null };
  debrief: { title: string; paragraphs: string[]; sources: SourceRef[]; fiction: string };
  weak_objectives: WeakObjective[]; next: { id: number; title: string; campaign_no: number } | null;
}

// ---------------------------------------------------------------------- ôn tập, bộ sưu tập, kho tư liệu
export interface WeakObjective { stage_id: number; stage_title: string; objective: string; text: string; answers: number; percent: number }
export interface ReviewInfo {
  due: Array<{ item_id: number; wrong_count: number; last_wrong_at: string; prompt: string; kind: ItemKind; kind_label: string; stage_id: number; stage_title: string }>;
  weak_objectives: WeakObjective[]; pool: number; can_start: boolean; active_session_id: number | null; size: number; stats: { answers: number; right: number; percent: number };
}
export interface SagaCard extends CardBrief {
  owned: boolean; years?: string | null; intro?: string; role_text?: string; quote?: string | null; quote_source?: string | null; source?: string; source_url?: string | null; unlocked_at?: string;
  stage_id: number | null; stage_title: string | null; campaign_no: number | null;
}
export interface CardAlbum { total: number; owned: number; cards: SagaCard[]; latest_code: string | null }
export interface ArchiveText {
  id: number; code: string; campaign_no: number | null; title: string; subtitle: string | null; locked: boolean; lock: { stage_id: number; stage_title: string; campaign_no: number } | null;
  body?: { lines: string[]; translation: string[] | null; translator: string | null; note: string | null }; source?: string; source_url?: string | null;
}
export interface TimelineMark { key: string; campaign_no: number | null; sort: number; date_label: string; title: string; text: string; stage_id: number | null; done: boolean; source: string | null; source_url: string | null }
export interface Archive { texts: ArchiveText[]; timeline: TimelineMark[]; maps: SagaMapInfo[]; figures: SagaCard[] }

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
