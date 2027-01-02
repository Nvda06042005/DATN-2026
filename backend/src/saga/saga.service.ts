/**
 * Hành trình Đông A – vòng chơi học lịch sử của trang học sinh (15/11/2026):
 *   chọn cuộc kháng chiến → chọn chặng trên bản đồ → nghe kể chuyện → học thẻ kiến thức → trả lời câu hỏi → vào trận đánh (nếu có) → xem kết quả, nhận thưởng, mở chặng sau.
 *   04/12/2026: gỡ phần khám phá 3D, Câu hỏi ôn tập và Tư liệu theo yêu cầu người dùng; thêm Thách đấu giữa các bạn cùng lớp.
 *   09/12/2026 (người dùng chọn): bước 1 có câu hỏi trong video / bài đọc và sao "đã xem xong"; bước 2 = học thẻ rồi làm quiz tổng 15 phút (dùng gợi ý câu cá);
 *   bước 3 = Xếp diễn biến (kéo sự kiện vào dòng thời gian), không còn phần trả lời câu hỏi 10 giây mỗi câu.
 *   12/12/2026 (người dùng gửi ảnh video tương tác và bài quiz của Moodle): chặng còn 4 bước – Xếp diễn biến vào cuối video của bước 1; câu hỏi trong video chọn sai
 *   thì nghe lại đoạn đó và chọn lại tới khi đúng; quiz tổng đi lại giữa các câu và nộp bài khi muốn; trang kết quả có cách tính điểm, mục tiêu đã nắm, phần cần ôn và lời nhận xét của AI.
 *
 * Nguyên tắc:
 *  - Máy chủ giữ trạng thái chuẩn của mọi phiên chơi; trình duyệt chỉ gửi lệnh và vẽ lại. Đáp án, điểm, sao, điểm thưởng và việc mở khóa đều do máy chủ tính.
 *  - Mỗi lệnh có mã riêng (`action_id`) và số thứ tự (`seq`): gửi lặp hoặc kết nối lại nhận đúng kết quả cũ; lệnh cũ hơn trạng thái hiện tại bị từ chối (409).
 *  - Phần thưởng đi qua sổ cái sẵn có của trò chơi hóa (GameService) với khóa duy nhất nên làm lại không được thưởng lần hai.
 *  - Mức hiểu kiến thức (phần trăm luyện tập, sao kiến thức) tách khỏi điểm trận đánh.
 *  - Học sinh chỉ đọc nội dung đã công bố và chỉ chạm được phiên, tiến độ của chính mình. Từ 16/11/2026 không còn trang chỉnh nội dung của quản trị tổng
 *    hay báo cáo của giáo viên (người dùng yêu cầu xóa): nội dung chỉ đổi qua migration số mới.
 */
import { createHash, randomInt } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { AiTutorService } from '../ai/ai-tutor.service';
import { notify } from '../classroom/notify';
import { DatabaseService, Q, UserRow } from '../database/database.service';
import { GameService } from '../game/game.service';
import { dayKey } from '../game/clock';
import { logEvent } from '../student/events';
import { applyBachDang, bachDangResult, BdScenario, BdState, createBachDang, publicBachDang } from './bachdang';
import { answerLine, CARD_KIND_LABEL, CardQuiz, cardQuizzes, checksView, councilStars, lessonView, StageContent, StoryCheck, storyView, TimelineEvent } from './content';
import { gradeItem, ItemKind, ItemRow, KIND_LABEL, LocateData, newSlot, publicItem, QuizData, readSeconds, SequenceData, SlotState, solutionOf, StudyCue, StudyReplay, StudySage, TacticData } from './practice';
import { seededShuffle } from '../content/questions';
import { applyTactics, createTactics, publicTactics, TacticsScenario, tacticsResult, TState } from './tactics';

export type SessionKind = 'practice' | 'battle' | 'duel' | 'timeline';
export type StageState = 'locked' | 'ready' | 'learning' | 'done';

interface StageBrief {
  id: number; code: string; campaign_no: number; position: number; title: string; place: string; date_label: string; kind: string; icon: string; summary: string;
  map_x: number; map_y: number; anchor_x: number | null; anchor_y: number | null; unlock_after: string | null; pass_percent: number; reward_xp: number; reward_gold: number;
  card_code: string | null; badge_code: string | null; version: number; status: string; review_note: string | null; has_battle: boolean; battle_mode: string | null;
  cards_total: number;
}
interface StageRow extends StageBrief { content: StageContent }
interface ProgressRow {
  user_id: number; stage_id: number; lesson_done_at: string | null; practice_best: number; practice_tries: number; practice_passed_at: string | null;
  battle_best: number; battle_stars: number; battle_tries: number; battle_won_at: string | null;
  /** Xếp diễn biến ở bước 3 (migration 107) */
  timeline_best: number; timeline_tries: number; timeline_passed_at: string | null;
  stars: number; completed_at: string | null;
}
interface SessionRow { id: number; user_id: number; stage_id: number | null; kind: SessionKind; status: 'active' | 'done' | 'abandoned'; seq: number; state: Record<string, any>; result: Record<string, any> | null; started_at: string }
/**
 * Một câu có giờ của Thách đấu: 10 giây do máy chủ giữ giờ, chạy từ lúc em đọc đề xong. `key`: i:<mã câu> hoặc g:<chặng>:<thẻ>.
 * (Bước 3 "Trả lời câu hỏi" kiểu này của chặng đã bỏ ngày 09/12/2026, thay bằng quiz tổng ở bước 2 và Xếp diễn biến ở bước 3.)
 */
type CouncilSlot = SlotState & { key: string; served_at: number | null; opened_at?: number | null; limit_s: number; gen?: CardQuiz | null; points?: number; timeout?: boolean };
/**
 * Quiz tổng của bước 2 (09/12/2026, người dùng: "khi xem video xong sẽ làm 1 bài quiz tổng ... thời hạn 15p ... dùng được quyền gợi ý khi câu cá"):
 * mọi câu của chặng (cả lật thẻ ghép cặp) xen với câu điền chỗ trống của từng thẻ kiến thức; một đồng hồ 15 phút cho cả bài do máy chủ giữ
 * (`started_at` + `limit_ms`, Đồng Hồ Cát cộng thêm 1 phút); mỗi câu trả lời một lần; đúng từ QUIZ_PASS câu là qua.
 */
type QuizSlot = SlotState & {
  key: string; gen?: CardQuiz | null; points?: number; timeout?: boolean;
  /** 12/12/2026 (bài làm kiểu Moodle): `blank` = nộp bài khi câu còn để trống, `detail` = kết quả chấm (em chọn gì, đáp án đúng) để xem lại sau khi nộp */
  blank?: boolean; detail?: Record<string, unknown>;
  /** 12/12/2026 lần 3 (mọi câu trên một trang như Moodle): câu trả lời em đang chọn, chưa chấm – đổi được tới khi nộp bài; nộp bài mới chấm */
  draft?: Record<string, unknown> | null;
};
interface QuizState { v: 3; slots: QuizSlot[]; started_at: number; limit_ms: number }
/**
 * Xếp diễn biến (bước 3, 09/12/2026): `order` = mã sự kiện theo đúng thứ tự (chỉ máy chủ biết), `deck` = thứ tự xáo gửi cho em,
 * `locked[i]` = sự kiện đã đặt đúng ở ô i; mỗi lần đặt sai một sự kiện là một lỗi.
 */
interface TimelineState { v: 1; order: string[]; deck: string[]; locked: Array<string | null>; mistakes: number; checks: number }
/**
 * Câu hỏi trong video / bài đọc của bước 1 đã trả lời (hk_players.appearance.saga_story): `a` = câu đã trả lời, `done` = lúc xem xong (có sao).
 * 12/12/2026 (người dùng: "chọn sai thì tua lại ... cho nghe lại và làm lại, ok rồi mới đánh sao"): trả lời sai thì nghe lại đoạn đó và chọn lại tới khi đúng –
 * `c` = lựa chọn gần nhất, `ok` = đã đúng, `f` = đúng ngay lần đầu (tính điểm ở màn kết quả), `x` = các lựa chọn sai đã thử. Dòng cũ chỉ có `c`, `ok` thì `f` = `ok`.
 */
interface StoryAnswer { c: string; ok: boolean; f: boolean; x: string[] }
/**
 * 12/12/2026 (người dùng: "Xếp diễn biến chỉ cho phép sai 3 lần thui. Sai đúng 3 lần thì học lại"; bài kiểm tra bước 2 "tối đa 3 lần làm lại"):
 * `relearn` = em phải học lại – xem lại câu chuyện và trả lời lại đúng mọi câu hỏi xen giữa (`r`: câu đã trả lời lại lần này) – trước khi xếp lại
 * diễn biến (`timeline`) hoặc có thêm 3 lượt làm bài kiểm tra (`quiz`). `qw` = lúc bắt đầu 3 lượt làm bài kiểm tra hiện tại (chưa có: từ đầu).
 */
interface StoryRelearn { timeline?: boolean; quiz?: boolean }
interface StoryRun { a: Record<string, StoryAnswer>; done?: string; mode?: 'video' | 'read'; relearn?: StoryRelearn; r?: Record<string, { ok: boolean; x: string[] }>; qw?: string }
/** Câu cá ở bước 1: lượt câu gần nhất của chặng (hk_players.appearance.saga_fish). Từ 01/01/2027 đồ câu được vào thẳng Kho đồ, không còn túi riêng của chặng */
interface FishRun { casts: FishCode[]; at: string }
/** Thách đấu: hai em làm cùng một bộ câu, mỗi em một phiên riêng */
type DuelSlot = CouncilSlot & { stage_id: number };
interface DuelState { v: 1; duel: number; slots: DuelSlot[] }
type DuelResult = 'playing' | 'invite' | 'waiting' | 'win' | 'lose' | 'draw';
interface DuelRow { id: number; user_id: number; opponent_id: number | null; user_points: number | null; opponent_points: number | null; questions: DuelSlot[] }
interface DuelMate { id: number; name: string; avatar_url: string | null; level: number; avatar: string | null; ready: boolean }
interface BattleSessionState { v: 1; mode: 'tactics' | 'bachdang'; engine: TState | BdState; knowledge: number }

const STAGE_COLS = `s.id, s.code, s.campaign_no, s.position, s.title, s.place, s.date_label, s.kind, s.icon, s.summary, s.map_x::float8 AS map_x, s.map_y::float8 AS map_y,
  s.anchor_x::float8 AS anchor_x, s.anchor_y::float8 AS anchor_y, s.unlock_after, s.pass_percent, s.reward_xp, s.reward_gold, s.card_code, s.badge_code, s.version, s.status, s.review_note,
  (jsonb_typeof(s.content->'battle') = 'object') AS has_battle, s.content->'battle'->>'mode' AS battle_mode,
  jsonb_array_length(s.content->'cards')::int AS cards_total`;
const SESSION_COLS = 'id::int AS id, user_id, stage_id, kind, status, seq, state, result, started_at';
const XP = { story: 5, lesson: 10, practice: 30, timeline: 20, battle: 50, duel: 5 };
/** Thách đấu: mỗi câu 10 giây */
const COUNCIL_LIMIT_S = 10;
/** Lượt trả lời chậm do mạng: vẫn chấm theo câu trả lời nếu tới máy chủ trong 1,5 giây sau khi hết giờ */
const COUNCIL_GRACE_MS = 1500;
/** Thời gian đọc tối đa khi trình duyệt không báo "đã đọc đề xong": quá mức này đồng hồ của câu vẫn tính */
const READ_MAX_MS = 90_000;
/** Quiz tổng: 15 phút cho cả bài, đúng từ 6 câu là qua, Đồng Hồ Cát +1 phút, câu tới trễ vì mạng vẫn chấm trong 3 giây */
const QUIZ_LIMIT_MS = 15 * 60_000;
const QUIZ_PASS = 6;
/** Bài kiểm tra bước 2 (12/12/2026, theo Moodle người dùng gửi): tối đa 3 lượt, lấy điểm cao nhất; dùng hết mà muốn làm thêm thì học lại bước 1 */
const QUIZ_ATTEMPTS = 3;
/** Xếp diễn biến: tới lỗi thứ 3 thì học lại (12/12/2026) */
const TIMELINE_MAX_MISTAKES = 3;
const QUIZ_ADD_MS = 60_000;
const QUIZ_GRACE_MS = 3000;
/** Thách đấu: số câu mỗi ván, số ván có thưởng mỗi ngày, vàng khi thắng bạn, số ngày một lời thách còn hiện */
const DUEL_SIZE = 5;
const DUEL_REWARDS = 3;
const DUEL_GOLD = 10;
const DUEL_DAYS = 7;
const DUEL_BOT = 'Rồng Con';
const DUEL_COLS = 'd.id, d.user_id, d.opponent_id, d.user_points, d.opponent_points';
const DUEL_OPEN = `d.created_at > now() - interval '${DUEL_DAYS} days'`;
const FISH_CASTS = 3;
/**
 * Đồ câu được ở bước 1. 01/01/2027 (người dùng: "Toàn bộ nào hỗ trợ quiz á thì cho rồng con câu cá với những đồ vật ngẫu nhiên" và "Khi rồng con
 * câu lên rồi thì những đồ dùng đó vẫn có trong kho đồ nha là số bao nhiêu"): mọi món trợ giúp dùng được trong quiz tổng đều câu được, ngẫu nhiên
 * theo độ hiếm (món càng đắt càng hiếm: trọng số = 900 / giá), ba lượt của một lần câu không trùng món; món câu được vào thẳng Kho đồ (Gợi ý 50/50
 * vào hk_inventory như khi mua, món khác vào appearance.saga_boosters.qty), dùng ở mọi chặng, lần sau vẫn còn. Túi riêng của chặng (trước 01/01/2027)
 * do migration 117 phần 8 chuyển vào Kho đồ. Khiên đã bỏ từ trước (119, nay là phần 3 của 117).
 */
export const FISH_POOL = ['goi-y-50-50', 'cuon-su-goi-mo', 'nghe-lai-rong-con', 'ngoc-boi-loai-tru', 'moc-neo-su-lieu', 'dong-bang-gio', 'nhan-doi-kn',
  'hoi-y-kien-quan-si', 'hoi-rong-con', 'hoi-nha-thong-thai'] as const;
export type FishCode = (typeof FISH_POOL)[number];
/** Gợi ý 50/50 là món của Cửa hàng (hk_shop_items, 30 vàng); các món khác lấy tên, công dụng, giá trong STUDY_BOOSTERS */
const FISH_5050 = { name: 'Gợi ý 50/50', badge: 'Chỉ còn 2 phương án', description: 'Gạch các phương án sai, chỉ để lại 2 phương án (1 đúng, 1 sai) ở câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm.', color: '#7c3aed', price: 30 };
const fishInfo = (code: FishCode): { code: FishCode; name: string; badge: string; description: string; color: string } => {
  if (code === 'goi-y-50-50') return { code, name: FISH_5050.name, badge: FISH_5050.badge, description: FISH_5050.description, color: FISH_5050.color };
  const def = STUDY_BOOSTERS.find((x) => x.code === code)!;
  return { code, name: def.name, badge: def.badge, description: def.description, color: def.color };
};
/** Trọng số khi câu: món càng đắt càng hiếm (Cuộn Sử 15 vàng hay gặp gấp 4 lần Cổ Vũ Hào Khí 60 vàng) */
const fishWeight = (code: FishCode): number => Math.round(900 / (code === 'goi-y-50-50' ? FISH_5050.price : STUDY_BOOSTERS.find((x) => x.code === code)!.price));
/** Hòm báu trên bản đồ (17/11/2026, migration 072): giữa hai chặng liền nhau (mở khi xong chặng trước) và cuối mỗi phần (mở khi xong cả phần) */
/**
 * Hòm báu bí ẩn (17/11/2026): mỗi hòm có độ hiếm chỉ lộ ra khi mở (Thường / Hiếm / Sử thi / Huyền thoại) và phần thưởng theo độ hiếm. Kết quả tung
 * ngẫu nhiên nhưng cố định theo (học sinh, mã hòm) bằng SHA-256 – mở lại hay gọi lại API không đổi được; tỉ lệ được công bố cho học sinh xem.
 * Không bán hòm, không dùng tiền thật: hòm chỉ nhận được bằng cách học xong chặng / phần. Sử thi trở lên có thêm Khiên giữ chuỗi (đã đủ khiên thì
 * đổi ra vàng); hòm cuối phần luôn từ Hiếm trở lên và có thêm điểm kinh nghiệm.
 */
export type ChestRarity = 'common' | 'rare' | 'epic' | 'legendary';
const CHEST_ODDS: Record<'stage' | 'part', Array<[ChestRarity, number]>> = {
  stage: [['common', 55], ['rare', 30], ['epic', 12], ['legendary', 3]],
  part: [['rare', 45], ['epic', 40], ['legendary', 15]],
};
const CHEST_LOOT: Record<ChestRarity, { gold: [number, number]; xp: number; freeze: number }> = {
  common: { gold: [10, 20], xp: 0, freeze: 0 },
  rare: { gold: [20, 35], xp: 10, freeze: 0 },
  epic: { gold: [35, 60], xp: 25, freeze: 1 },
  legendary: { gold: [60, 100], xp: 50, freeze: 1 },
};
const PART_BONUS_XP = 20;
const FREEZE_AS_GOLD = 15;
/** Kết quả của một hòm cho một học sinh (thuần, kiểm thử được) */
export function rollChest(userId: number, key: string, kind: 'stage' | 'part'): { rarity: ChestRarity; gold: number; xp: number; freeze: number } {
  const h = createHash('sha256').update(`donga-chest:v1:${userId}:${key}`).digest();
  const r1 = h.readUInt32BE(0) / 0x100000000, r2 = h.readUInt32BE(4) / 0x100000000;
  const odds = CHEST_ODDS[kind];
  const total = odds.reduce((n, [, w]) => n + w, 0);
  let rarity = odds[odds.length - 1][0];
  let acc = 0;
  for (const [r, w] of odds) { acc += w / total; if (r1 < acc) { rarity = r; break; } }
  const loot = CHEST_LOOT[rarity];
  return { rarity, gold: loot.gold[0] + Math.floor(r2 * (loot.gold[1] - loot.gold[0] + 1)), xp: loot.xp + (kind === 'part' ? PART_BONUS_XP : 0), freeze: loot.freeze };
}
const chestOdds = (kind: 'stage' | 'part') => {
  const total = CHEST_ODDS[kind].reduce((n, [, w]) => n + w, 0);
  return CHEST_ODDS[kind].map(([rarity, w]) => ({ rarity, percent: Math.round((w / total) * 100) }));
};
const chestMaxGold = (kind: 'stage' | 'part') => Math.max(...CHEST_ODDS[kind].map(([r]) => CHEST_LOOT[r].gold[1]));
/**
 * Khung ảnh đại diện và danh hiệu nhận từ hòm báu (17/11/2026, kiểu quà sự kiện của game): danh mục cố định trong mã, mở khóa theo các hòm đã mở
 * (sổ vàng lý do 'chest'), trang bị lưu ở hk_players.appearance (khóa saga_frame, saga_title) – không thêm bảng. Khung: hòm cuối mỗi phần;
 * danh hiệu: theo số hòm đã mở (13 hòm = mọi hòm). "Sát Thát" là chữ quân sĩ nhà Trần thích lên cánh tay năm 1285 (Đại Việt sử ký toàn thư).
 */
type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
type LookNeed =
  | { kind: 'free' }
  | { kind: 'shop' }
  | { kind: 'chest'; chest: string; text: string }
  | { kind: 'streak'; days: number }
  | { kind: 'rank'; level: number }
  | { kind: 'card'; card: string; text: string }
  | { kind: 'stars'; stage: string; stars: number; text: string }
  | { kind: 'stages'; count: number; topdown?: number; text: string }
  | { kind: 'topdown'; count: number; chest?: string; text: string }
  | { kind: 'level'; level: number; topdown?: number; text: string };
interface LookDef { code: string; name: string; rarity: Rarity; price: number; need: LookNeed }
/** 20 khung ảnh đại diện: toàn bộ đổi bằng vàng tại Cửa hàng (học sinh luôn có lựa chọn "Không dùng khung" miễn phí) */
const FRAMES: LookDef[] = [
  { code: 'go-moc', name: 'Khung Gỗ mộc', rarity: 'common', price: 50, need: { kind: 'shop' } },
  { code: 'truc-dong', name: 'Khung Trúc Đông', rarity: 'common', price: 70, need: { kind: 'shop' } },
  { code: 'dong-co', name: 'Khung Đồng cổ', rarity: 'common', price: 80, need: { kind: 'shop' } },
  { code: 'may-quy-hoa', name: 'Khung Mây Quy Hóa', rarity: 'common', price: 85, need: { kind: 'shop' } },
  { code: 'canh-hac-bach-hac', name: 'Khung Cánh hạc Bạch Hạc', rarity: 'rare', price: 110, need: { kind: 'shop' } },
  { code: 'dong-bo-dau', name: 'Khung Đông Bộ Đầu', rarity: 'rare', price: 120, need: { kind: 'shop' } },
  { code: 'ben-phu-lo', name: 'Khung Bến Phù Lỗ', rarity: 'rare', price: 125, need: { kind: 'shop' } },
  { code: 'lua-dong-a', name: 'Khung Lửa Đông A', rarity: 'rare', price: 140, need: { kind: 'shop' } },
  { code: 'da-nui-chi-lang', name: 'Khung Đá núi Chi Lăng', rarity: 'rare', price: 145, need: { kind: 'shop' } },
  { code: 'gam-thien-truong', name: 'Khung Gấm Thiên Trường', rarity: 'epic', price: 180, need: { kind: 'shop' } },
  { code: 'chuong-duong', name: 'Khung Chương Dương', rarity: 'epic', price: 200, need: { kind: 'shop' } },
  { code: 'song-nuoc-van-kiep', name: 'Khung Sóng nước Vạn Kiếp', rarity: 'epic', price: 210, need: { kind: 'shop' } },
  { code: 'ben-ngoc-van-don', name: 'Khung Bến ngọc Vân Đồn', rarity: 'epic', price: 230, need: { kind: 'shop' } },
  { code: 'trong-hoi-dien-hong', name: 'Khung Trống hội Diên Hồng', rarity: 'epic', price: 250, need: { kind: 'shop' } },
  { code: 'hoang-thanh-thang-long', name: 'Khung Hoàng thành Thăng Long', rarity: 'legendary', price: 310, need: { kind: 'shop' } },
  { code: 'bach-dang', name: 'Khung Bạch Đằng', rarity: 'legendary', price: 320, need: { kind: 'shop' } },
  { code: 'cua-luc-binh-minh', name: 'Khung Cửa Lục bình minh', rarity: 'legendary', price: 340, need: { kind: 'shop' } },
  { code: 'rong-thoi-tran', name: 'Khung Rồng thời Trần', rarity: 'legendary', price: 360, need: { kind: 'shop' } },
  { code: 'but-nghien-dai-viet', name: 'Khung Bút nghiên Đại Việt', rarity: 'legendary', price: 380, need: { kind: 'shop' } },
  { code: 'hoa-sen-vang', name: 'Khung Hoa sen vàng', rarity: 'legendary', price: 400, need: { kind: 'shop' } },
];
/** 20 logo cờ hiệu góc ảnh: toàn bộ đổi bằng vàng tại Cửa hàng */
const FLAGS: LookDef[] = [
  { code: 'sat-that', name: 'Cờ Sát Thát', rarity: 'common', price: 50, need: { kind: 'shop' } },
  { code: 'hac-trang-bach-hac', name: 'Hạc trắng Bạch Hạc', rarity: 'common', price: 65, need: { kind: 'shop' } },
  { code: 'cua-ai-chi-lang', name: 'Cửa ải Chi Lăng', rarity: 'common', price: 75, need: { kind: 'shop' } },
  { code: 'thuyen-chien', name: 'Cờ Thuyền chiến', rarity: 'rare', price: 90, need: { kind: 'shop' } },
  { code: 'cong-thanh-thang-long', name: 'Cổng thành Thăng Long', rarity: 'rare', price: 95, need: { kind: 'shop' } },
  { code: 'bo-lua-thien-truong', name: 'Bó lúa Thiên Trường', rarity: 'rare', price: 100, need: { kind: 'shop' } },
  { code: 'trong-dien-hong', name: 'Trống Diên Hồng', rarity: 'rare', price: 120, need: { kind: 'shop' } },
  { code: 'qua-cam-hoai-van', name: 'Quả cam Hoài Văn', rarity: 'rare', price: 130, need: { kind: 'shop' } },
  { code: 'binh-gom-van-don', name: 'Bình gốm Vân Đồn', rarity: 'epic', price: 150, need: { kind: 'shop' } },
  { code: 'pha-cuong-dich', name: 'Phá cường địch', rarity: 'epic', price: 160, need: { kind: 'shop' } },
  { code: 'nut-day-thuy-quan', name: 'Nút dây thủy quân', rarity: 'epic', price: 165, need: { kind: 'shop' } },
  { code: 'duoc-hieu', name: 'Đuốc hiệu', rarity: 'epic', price: 175, need: { kind: 'shop' } },
  { code: 'rong-cuon', name: 'Cờ Rồng cuộn', rarity: 'epic', price: 180, need: { kind: 'shop' } },
  { code: 'but-su-quan', name: 'Bút sử quan', rarity: 'epic', price: 190, need: { kind: 'shop' } },
  { code: 'mam-tre-dat-viet', name: 'Mầm tre đất Việt', rarity: 'epic', price: 200, need: { kind: 'shop' } },
  { code: 'mai-cheo-ham-tu', name: 'Mái chèo Hàm Tử', rarity: 'legendary', price: 230, need: { kind: 'shop' } },
  { code: 'vang-trang-cua-luc', name: 'Vầng trăng Cửa Lục', rarity: 'legendary', price: 250, need: { kind: 'shop' } },
  { code: 'coc-bach-dang', name: 'Cọc Bạch Đằng', rarity: 'legendary', price: 260, need: { kind: 'shop' } },
  { code: 'an-dong-a', name: 'Ấn Đông A', rarity: 'legendary', price: 280, need: { kind: 'shop' } },
  { code: 'sen-vang-dai-viet', name: 'Sen vàng Đại Việt', rarity: 'legendary', price: 300, need: { kind: 'shop' } },
];
/** 19 ảnh đại diện nhân vật: chỉ 1 Rồng Con đồng hành khởi đầu miễn phí, 18 nhân vật còn lại đổi bằng vàng tại Cửa hàng */
const AVATAR_DEFS: LookDef[] = [
  { code: 'rong-con-vui', name: 'Rồng Con vui vẻ', rarity: 'common', price: 0, need: { kind: 'free' } },
  { code: 'rong-con-ra-tran', name: 'Rồng Con ra trận', rarity: 'common', price: 60, need: { kind: 'shop' } },
  { code: 'rong-con-hoc-gia', name: 'Rồng Con học giả', rarity: 'common', price: 60, need: { kind: 'shop' } },
  { code: 'rong-con-non-la', name: 'Rồng Con đội nón lá', rarity: 'common', price: 60, need: { kind: 'shop' } },
  { code: 'rong-con-dang-yeu', name: 'Rồng Con đáng yêu', rarity: 'rare', price: 75, need: { kind: 'shop' } },
  { code: 'rong-con-vua', name: 'Rồng Con vương miện', rarity: 'epic', price: 110, need: { kind: 'shop' } },
  { code: 'dan-cong-tai-luong', name: 'Dân công tải lương', rarity: 'common', price: 80, need: { kind: 'shop' } },
  { code: 'nguoi-giu-trong', name: 'Người giữ trống', rarity: 'common', price: 80, need: { kind: 'shop' } },
  { code: 'nguoi-chep-su', name: 'Người chép sử', rarity: 'rare', price: 90, need: { kind: 'shop' } },
  { code: 'tho-thuyen-bach-dang', name: 'Thợ thuyền Bạch Đằng', rarity: 'rare', price: 100, need: { kind: 'shop' } },
  { code: 'hoa-tieu-van-don', name: 'Hoa tiêu Vân Đồn', rarity: 'rare', price: 110, need: { kind: 'shop' } },
  { code: 'bo-lao-dien-hong', name: 'Bô lão Diên Hồng', rarity: 'epic', price: 120, need: { kind: 'shop' } },
  { code: 'su-gia-thang-long', name: 'Sử gia Thăng Long', rarity: 'epic', price: 130, need: { kind: 'shop' } },
  { code: 'tran-thu-do', name: 'Trần Thủ Độ', rarity: 'epic', price: 150, need: { kind: 'shop' } },
  { code: 'tran-binh-trong', name: 'Trần Bình Trọng', rarity: 'epic', price: 160, need: { kind: 'shop' } },
  { code: 'tran-quoc-toan', name: 'Trần Quốc Toản', rarity: 'epic', price: 160, need: { kind: 'shop' } },
  { code: 'tran-khanh-du', name: 'Trần Khánh Dư', rarity: 'legendary', price: 180, need: { kind: 'shop' } },
  { code: 'tran-nhan-tong', name: 'Trần Nhân Tông', rarity: 'legendary', price: 200, need: { kind: 'shop' } },
  { code: 'tran-hung-dao', name: 'Trần Hưng Đạo', rarity: 'legendary', price: 220, need: { kind: 'shop' } },
];
const TITLES: Array<{ code: string; name: string; rarity: Rarity; min: number; price: number }> = [
  { code: 'tan-binh-sat-that', name: 'Tân binh Sát Thát', rarity: 'common', min: 1, price: 60 },
  { code: 'hieu-uy-dong-a', name: 'Hiệu úy Đông A', rarity: 'rare', min: 3, price: 110 },
  { code: 'tuong-quan-dong-a', name: 'Tướng quân Đông A', rarity: 'epic', min: 6, price: 180 },
  { code: 'hao-kiet-dong-a', name: 'Hào kiệt Đông A', rarity: 'epic', min: 10, price: 240 },
  { code: 'dai-tuong-hao-khi', name: 'Đại tướng Hào Khí Đông A', rarity: 'legendary', min: 13, price: 350 },
];
/** 20 dải danh hiệu đổi bằng vàng tại Cửa hàng (hai danh hiệu đầu trước 04/12/2026 nhận từ phần khám phá 3D; em đã có thì vẫn giữ, migration 101) */
const EXTRA_TITLES: LookDef[] = [
  { code: 'nguoi-giu-lang', name: 'Người giữ làng', rarity: 'rare', price: 120, need: { kind: 'shop' } },
  { code: 'dong-long-giu-nuoc', name: 'Đồng lòng giữ nước', rarity: 'epic', price: 160, need: { kind: 'shop' } },
  { code: 'hoc-tro-dong-a', name: 'Học trò Đông A', rarity: 'common', price: 60, need: { kind: 'shop' } },
  { code: 'nguoi-chep-su', name: 'Người chép sử', rarity: 'common', price: 65, need: { kind: 'shop' } },
  { code: 'ban-dong-hoc', name: 'Bạn đồng học', rarity: 'common', price: 70, need: { kind: 'shop' } },
  { code: 'nguoi-doc-ban-do', name: 'Người đọc bản đồ', rarity: 'common', price: 75, need: { kind: 'shop' } },
  { code: 'nguoi-xau-chuoi-su-kien', name: 'Người xâu chuỗi sự kiện', rarity: 'rare', price: 95, need: { kind: 'shop' } },
  { code: 'nguoi-ke-chuyen-su', name: 'Người kể chuyện sử', rarity: 'rare', price: 110, need: { kind: 'shop' } },
  { code: 'hoa-tieu-van-don', name: 'Hoa tiêu Vân Đồn', rarity: 'rare', price: 115, need: { kind: 'shop' } },
  { code: 'nguoi-giu-ben', name: 'Người giữ bến', rarity: 'rare', price: 120, need: { kind: 'shop' } },
  { code: 'su-gia-thang-long', name: 'Sử gia Thăng Long', rarity: 'rare', price: 125, need: { kind: 'shop' } },
  { code: 'nguoi-giu-lua', name: 'Người giữ lửa', rarity: 'rare', price: 130, need: { kind: 'shop' } },
  { code: 'tieng-trong-dien-hong', name: 'Tiếng trống Diên Hồng', rarity: 'epic', price: 170, need: { kind: 'shop' } },
  { code: 'canh-hac-bach-hac', name: 'Cánh hạc Bạch Hạc', rarity: 'epic', price: 180, need: { kind: 'shop' } },
  { code: 'nguoi-qua-ai-chi-lang', name: 'Người qua ải Chi Lăng', rarity: 'epic', price: 190, need: { kind: 'shop' } },
  { code: 'canh-buom-chuong-duong', name: 'Cánh buồm Chương Dương', rarity: 'epic', price: 200, need: { kind: 'shop' } },
  { code: 'nguoi-giu-thu-kho', name: 'Người giữ thư khố', rarity: 'epic', price: 210, need: { kind: 'shop' } },
  { code: 'nguoi-doc-con-nuoc', name: 'Người đọc con nước', rarity: 'legendary', price: 260, need: { kind: 'shop' } },
  { code: 'su-gia-dai-viet', name: 'Sử gia Đại Việt', rarity: 'legendary', price: 290, need: { kind: 'shop' } },
  { code: 'tinh-anh-dong-a', name: 'Tinh anh Đông A', rarity: 'legendary', price: 340, need: { kind: 'shop' } },
];
/**
 * Vật phẩm hỗ trợ học tập Đông A: lưu số lượng và thời hạn x2 KN trong hk_players.appearance.saga_boosters (không thêm bảng,
 * trừ vàng qua sổ cái hk_gold_ledger). Không bao giờ bán điểm số: chỉ hỗ trợ suy luận, quản lý thời gian và duy trì động lực học.
 *
 * 01/01/2027 (người dùng: "hỗ trợ học tập hiện tại đang có 4 cái thì ít, tham khảo nhiều nguồn để nâng cấp"): xếp thành thang trợ giúp từ nhẹ
 * tới mạnh (`tier` 1–4, giá tăng theo bậc) – học sinh tự nghĩ trước, cần thì dùng bậc nhẹ rồi mới tới bậc lộ nhiều hơn:
 *   bậc 1 gợi mở (Cuộn Sử) → bậc 2 xem lại nguồn (Nghe Lại Rồng Con) → bậc 3 loại trừ (Ngọc Bội, Gợi ý 50/50 của Cửa hàng) → bậc 4 đặt sẵn một phần (Mốc Neo).
 * Tham khảo: "thế lưỡng nan trợ giúp" và gợi ý theo bậc, gợi ý đáp án cuối cùng dễ bị lạm dụng (Koedinger & Aleven 2007; An và cộng sự, LAK 2026);
 * các vật phẩm hỗ trợ của nền tảng quiz (50-50, tẩy 1 đáp án sai, đóng băng giờ) và của ứng dụng học ngôn ngữ (tăng giờ, nhân đôi điểm);
 * gợi ý khi đang làm và lời giải sau khi làm (Khan Academy); hiệu ứng kiểm tra – tự nhớ lại hơn đọc lại (Roediger & Karpicke 2006),
 * nên đọc lại nguồn (Nghe Lại Rồng Con) chỉ mở đúng một đoạn, không mở cả bài. Tên ứng dụng khác không gửi cho học sinh.
 * Khiên Cơ Hội Thứ Hai đã bỏ (quiz tổng chấm khi nộp nên Khiên không dùng được): migration 119 hoàn lại 40 vàng cho mỗi Khiên còn trong Kho đồ.
 *
 * 01/01/2027 (người dùng: "Trang học sinh á thêm hỗ trợ để hỗ trợ cho quiz đi tham khảo nguồn ai là triệu phú, rồi tự tìm kiếm trên mạng đi"): ba quyền
 * "hỏi ý kiến" (`ask`) theo các quyền trợ giúp của chương trình truyền hình (CafeF: bốn quyền cũ 50:50, Gọi điện thoại cho người thân, Hỏi ý kiến khán
 * giả trong trường quay, Hỏi tổ tư vấn tại chỗ; từ 5/5/2020 hai quyền sau thay bằng Hỏi ý kiến người đồng hành và Nhà thông thái – hai chuyên gia ở
 * phòng riêng, 30 giây, không bảo đảm đúng):
 *   Hỏi ý kiến khán giả → Hỏi Ý Kiến Quân Sĩ (100 quân sĩ bình chọn), Nhà thông thái → Hỏi Nhà Thông Thái (Sử quan và Thầy đồ, mỗi người một ý kiến),
 *   Hỏi ý kiến người đồng hành → Hỏi Rồng Con Đồng Hành (nhắc một câu trong câu chuyện của chặng và nói phương án nghiêng về). 50:50 đã có (Gợi ý 50/50).
 * Như chương trình, ý kiến có thể sai: đúng hay sai theo tỉ lệ trả lời đúng thật của câu đó ở các bạn khác (từ 10 lượt, chưa đủ thì 60%), nên câu
 * càng khó ý kiến càng kém chắc; mức chắc chắn không lộ đúng sai. Không thêm "Đổi câu hỏi": mỗi chặng chỉ có vừa đủ câu cho bài quiz tổng.
 */
export type StudyBoosterCode = 'cuon-su-goi-mo' | 'nghe-lai-rong-con' | 'ngoc-boi-loai-tru' | 'moc-neo-su-lieu' | 'dong-bang-gio' | 'nhan-doi-kn'
  | 'hoi-y-kien-quan-si' | 'hoi-rong-con' | 'hoi-nha-thong-thai';
interface StudyBoosterDef {
  code: StudyBoosterCode;
  name: string;
  badge: string;
  description: string;
  where: string;
  price: number;
  max_qty: number;
  color: string;
  /** bậc trong thang trợ giúp (1 nhẹ nhất – 4 lộ nhiều nhất); null: giờ làm bài, động lực */
  tier: 1 | 2 | 3 | 4 | null;
  activatable?: boolean;
  /** quyền "hỏi ý kiến" (01/01/2027): quân sĩ, Nhà thông thái, Rồng Con – ý kiến có thể sai, em tự quyết */
  ask?: boolean;
}
export const STUDY_BOOSTERS: readonly StudyBoosterDef[] = [
  {
    code: 'cuon-su-goi-mo',
    name: 'Cuộn Sử Gợi Mở',
    badge: 'Gợi mở, không lộ đáp án',
    description: 'Mở mục tiêu bài học, nguồn sử liệu và đoạn bối cảnh từ thẻ kiến thức liên quan để em tự suy luận.',
    where: 'Quiz tổng, mọi loại câu',
    price: 15,
    max_qty: 8,
    color: '#15803d',
    tier: 1,
  },
  {
    code: 'nghe-lai-rong-con',
    name: 'Nghe Lại Rồng Con',
    badge: 'Nghe lại đoạn kể chuyện',
    description: 'Mở lại đúng đoạn câu chuyện có kiến thức của câu hỏi, kèm giọng Rồng Con, để em đọc lại rồi tự trả lời.',
    where: 'Quiz tổng, mọi loại câu',
    price: 20,
    max_qty: 8,
    color: '#b45309',
    tier: 2,
  },
  {
    code: 'ngoc-boi-loai-tru',
    name: 'Ngọc Bội Loại Trừ',
    badge: 'Gạch 1 phương án sai',
    description: 'Gạch 1 phương án sai để em cân nhắc các phương án còn lại. Câu chỉ còn 2 phương án thì không dùng được.',
    where: 'Quiz tổng: Trắc nghiệm, Chiến thuật, Chọn địa điểm',
    price: 25,
    max_qty: 8,
    color: '#0f766e',
    tier: 3,
  },
  {
    code: 'moc-neo-su-lieu',
    name: 'Mốc Neo Sử Liệu',
    badge: 'Đặt sẵn 1 mốc đúng',
    description: 'Câu Xếp trình tự: đặt sẵn đúng chỗ 1 sự kiện. Câu Ghép cặp: nối sẵn 1 cặp đúng. Phần còn lại em tự làm.',
    where: 'Quiz tổng: Xếp trình tự, Ghép cặp',
    price: 35,
    max_qty: 5,
    color: '#9f1239',
    tier: 4,
  },
  {
    code: 'hoi-y-kien-quan-si',
    name: 'Hỏi Ý Kiến Quân Sĩ',
    badge: 'Bình chọn của 100 quân sĩ',
    description: 'Một trăm quân sĩ bình chọn phương án họ cho là đúng, em xem tỉ lệ rồi tự quyết. Quân sĩ cũng có lúc chọn nhầm.',
    where: 'Quiz tổng: Trắc nghiệm, Chiến thuật, Chọn địa điểm',
    price: 30,
    max_qty: 5,
    color: '#b91c1c',
    tier: null,
    ask: true,
  },
  {
    code: 'hoi-rong-con',
    name: 'Hỏi Rồng Con Đồng Hành',
    badge: 'Rồng Con bàn cùng em',
    description: 'Rồng Con đứng cạnh em, nhắc lại một câu trong câu chuyện của chặng và nói phương án Rồng Con nghiêng về, kèm mức chắc chắn. Rồng Con cũng có thể nhầm, em tự quyết nhé.',
    where: 'Quiz tổng: Trắc nghiệm, Chiến thuật, Chọn địa điểm',
    price: 35,
    max_qty: 5,
    color: '#047857',
    tier: null,
    ask: true,
  },
  {
    code: 'hoi-nha-thong-thai',
    name: 'Hỏi Nhà Thông Thái',
    badge: 'Hai ý kiến của người giỏi sử',
    description: 'Hai nhà thông thái, một vị Sử quan và một Thầy đồ, mỗi người nói phương án mình chọn và mức chắc chắn. Hai người có thể không giống nhau, ý kiến không chắc luôn đúng.',
    where: 'Quiz tổng: Trắc nghiệm, Chiến thuật, Chọn địa điểm',
    price: 45,
    max_qty: 5,
    color: '#1d4ed8',
    tier: null,
    ask: true,
  },
  {
    code: 'dong-bang-gio',
    name: 'Đồng Hồ Cát Ngưng Đọng',
    badge: '+1 phút suy nghĩ',
    description: 'Cộng thêm 1 phút cho bài quiz tổng đang làm.',
    where: 'Quiz tổng',
    price: 35,
    max_qty: 5,
    color: '#0284c7',
    tier: null,
  },
  {
    code: 'nhan-doi-kn',
    name: 'Cổ Vũ Hào Khí (x2 KN)',
    badge: 'x2 KN · 15 phút',
    description: 'Nhân đôi điểm kinh nghiệm (x2 KN) trong 15 phút học tập trung khi làm quiz tổng và đánh trận.',
    where: 'Cửa hàng, Kho đồ, Quiz tổng',
    price: 60,
    max_qty: 3,
    color: '#d97706',
    tier: null,
    activatable: true,
  },
];
const XP_BOOST_MS = 15 * 60_000;
/** Kho đồ giữ tới 99 mỗi món (đồ câu được có thể vượt mức mua); Cửa hàng chỉ bán thêm khi em còn dưới `max_qty` */
const BOOSTER_HOLD_MAX = 99;
/** Quyền hỏi ý kiến: tỉ lệ đúng mặc định khi câu chưa có đủ lượt trả lời của các bạn khác */
const ASK_BASE_RATE = 0.6;
const ASK_MIN_ANSWERS = 10;
/** Lời nhận xét kết quả chặng đã viết (khóa: học sinh, chặng, băm số liệu): mở lại trang không gọi AI lần nữa */
const ANALYSIS_CACHE = new Map<string, { text: string; mode: 'llm' | 'rules'; followups: string[] }>();
const notFound = (what: string): NotFoundException => new NotFoundException(`Không tìm thấy ${what}`);
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Số trong kết quả phiên đã lưu (JSON): không phải số thì là 0 */
const num0 = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

const DRAFT_ID = /^[a-z0-9_]{1,12}$/;
/** Các phương án sai của câu Trắc nghiệm / Chiến thuật (chưa phải cách tốt nhất) / Chọn địa điểm – dùng cho Ngọc Bội Loại Trừ và Gợi ý 50/50 */
function wrongOptions(item: ItemRow): string[] {
  if (item.kind === 'quiz') { const d = item.data as QuizData; return d.options.filter((o) => o.id !== d.correct).map((o) => o.id); }
  if (item.kind === 'tactic') return (item.data as TacticData).options.filter((o) => o.score < 2).map((o) => o.id);
  if (item.kind === 'locate') { const d = item.data as LocateData; return d.spots.filter((x) => x.id !== d.correct).map((x) => x.id); }
  return [];
}

/** Mọi phương án của câu Trắc nghiệm / Chiến thuật / Chọn địa điểm (theo thứ tự trong kho, chưa xáo) */
function optionIds(item: ItemRow): string[] {
  if (item.kind === 'quiz') return (item.data as QuizData).options.map((o) => o.id);
  if (item.kind === 'tactic') return (item.data as TacticData).options.map((o) => o.id);
  if (item.kind === 'locate') return (item.data as LocateData).spots.map((x) => x.id);
  return [];
}
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
/** Số ngẫu nhiên lặp lại được theo hạt giống của câu: cùng câu cùng lượt thì ý kiến giống nhau */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Mức chắc chắn của một ý kiến (2 chắc chắn, 1 khá chắc, 0 chưa chắc): chọn đúng thường chắc hơn nhưng không luôn luôn, nên không đoán được đúng sai qua mức chắc */
function sureOf(ok: boolean, rnd: () => number): 0 | 1 | 2 {
  const x = rnd();
  return ok ? (x < 0.5 ? 2 : x < 0.85 ? 1 : 0) : (x < 0.15 ? 2 : x < 0.5 ? 1 : 0);
}
/** Một ý kiến: chọn phương án đúng với xác suất `p`, sai thì chọn ngẫu nhiên một phương án sai còn lại */
function askOpinion(opts: string[], wrong: Set<string>, p: number, rnd: () => number): { choice: string; sure: 0 | 1 | 2 } {
  const rights = opts.filter((o) => !wrong.has(o));
  const wrongs = opts.filter((o) => wrong.has(o));
  const ok = !wrongs.length || (rights.length > 0 && rnd() < p);
  const pool = ok ? rights : wrongs;
  return { choice: pool[Math.floor(rnd() * pool.length)], sure: sureOf(ok, rnd) };
}
/** Hỏi Ý Kiến Quân Sĩ: 100 phiếu – phương án đúng được khoảng tỉ lệ đúng thật của câu (±8, trong 20–90), phần còn lại chia ngẫu nhiên cho các phương án kia */
function askPoll(opts: string[], wrong: Set<string>, rate: number, seed: number): Record<string, number> {
  const rnd = seeded(seed);
  const right = opts.find((o) => !wrong.has(o)) ?? opts[0];
  const others = opts.filter((o) => o !== right);
  const rightVotes = others.length ? Math.round(clamp(rate + (rnd() - 0.5) * 0.16, 0.2, 0.9) * 100) : 100;
  const weights = others.map(() => 0.3 + rnd());
  const sum = weights.reduce((a, b) => a + b, 0);
  const rest = 100 - rightVotes;
  const votes = weights.map((w) => Math.floor((rest * w) / sum));
  for (let i = 0, left = rest - votes.reduce((a, b) => a + b, 0); left > 0; i = (i + 1) % votes.length, left -= 1) votes[i] += 1;
  const out: Record<string, number> = {};
  for (const o of opts) out[o] = o === right ? rightVotes : votes[others.indexOf(o)];
  return out;
}
/** Hỏi Nhà Thông Thái: Sử quan và Thầy đồ, mỗi người một ý kiến (có thể khác nhau) – giỏi hơn quân sĩ nhưng không luôn đúng */
function askSages(opts: string[], wrong: Set<string>, rate: number, seed: number): StudySage[] {
  const rnd = seeded(seed);
  const p = clamp(rate + 0.2, 0.55, 0.92);
  return (['Sử quan', 'Thầy đồ'] as const).map((who) => ({ who, ...askOpinion(opts, wrong, p, rnd) }));
}
/** Các từ (chữ thường, từ 2 ký tự) của một đoạn chữ */
const wordsOf = (t: string): string[] => t.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2);
/** Hỏi Rồng Con Đồng Hành: câu trong trang câu chuyện có nhiều từ trùng với đề và mọi phương án nhất (chọn theo câu hỏi, không theo đáp án) */
function clueOf(text: string, item: ItemRow): string {
  const d = item.data as Record<string, any>;
  const parts = [item.prompt, d?.situation, ...(Array.isArray(d?.options) ? d.options.map((o: { text?: string }) => o?.text) : []),
    ...(Array.isArray(d?.spots) ? d.spots.map((x: { label?: string }) => x?.label) : [])];
  const ask = new Set(wordsOf(parts.filter((x): x is string => typeof x === 'string').join(' ')));
  const sentences = text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+/).filter((x) => x.length > 0);
  let best = sentences[0] ?? text, bestScore = -1;
  for (const sen of sentences) {
    const score = wordsOf(sen).filter((w) => ask.has(w)).length;
    if (score > bestScore) { best = sen; bestScore = score; }
  }
  return best.length > 240 ? `${best.slice(0, 239)}…` : best;
}

/**
 * Câu trả lời nháp của một câu bài kiểm tra (12/12/2026 lần 3, mọi câu trên một trang): chỉ giữ đúng dạng của loại câu, dữ liệu lạ thì coi như chưa chọn.
 * Trắc nghiệm / chiến thuật / bản đồ: `choice`; xếp trình tự: `order`; ghép cặp: `map` (thẻ vế trái → thẻ vế phải, như câu ghép đôi bằng ô chọn của Moodle).
 */
function draftOf(slot: SlotState, answer: unknown): Record<string, unknown> | null {
  if (!isObj(answer)) return anchorDraft(slot, null);
  if (slot.kind === 'quiz' || slot.kind === 'tactic' || slot.kind === 'locate') return typeof answer.choice === 'string' && DRAFT_ID.test(answer.choice) ? { choice: answer.choice } : null;
  if (slot.kind === 'sequence') {
    const order = Array.isArray(answer.order) ? answer.order.filter((x: unknown): x is string => typeof x === 'string' && DRAFT_ID.test(x)).slice(0, 12) : [];
    return anchorDraft(slot, order.length && new Set(order).size === order.length ? { order } : null);
  }
  const tokens = slot.tokens ?? {};
  if (!isObj(answer.map)) return anchorDraft(slot, null);
  const map: Record<string, string> = {};
  for (const [l, r] of Object.entries(answer.map)) {
    if (/^l\d{1,2}$/.test(l) && typeof r === 'string' && /^r\d{1,2}$/.test(r) && tokens[l] && tokens[r] && !Object.values(map).includes(r)) map[l] = r;
  }
  return anchorDraft(slot, Object.keys(map).length ? { map } : null);
}

/**
 * Giữ Mốc Neo Sử Liệu trong câu trả lời nháp (01/01/2027): câu Xếp trình tự luôn có sự kiện được neo ở đúng vị trí đã mở, câu Ghép cặp luôn có
 * cặp được nối sẵn – trình duyệt gửi thứ tự / cặp khác thì máy chủ đặt lại mốc, nên mốc không bị kéo lệch dù gửi yêu cầu sửa tay.
 * `order` / `map` trống (em chưa chọn gì) mà câu đã có mốc thì nháp bắt đầu từ thứ tự / cặp có mốc đó.
 */
function anchorDraft(slot: SlotState, draft: Record<string, unknown> | null, base: string[] = []): Record<string, unknown> | null {
  const a = slot.anchor;
  if (!a) return draft;
  if (slot.kind === 'sequence' && 'id' in a) {
    const order = (Array.isArray(draft?.order) ? (draft!.order as string[]) : base).filter((x) => x !== a.id);
    if (!order.length && !base.length) return draft;
    order.splice(Math.min(a.pos, order.length), 0, a.id);
    return { order };
  }
  if (slot.kind === 'pairs' && 'left' in a) {
    const map: Record<string, string> = isObj(draft?.map) ? { ...(draft!.map as Record<string, string>) } : {};
    for (const k of Object.keys(map)) if (k === a.left || map[k] === a.right) delete map[k];
    map[a.left] = a.right;
    return { map };
  }
  return draft;
}

/** Chấm câu ghép cặp làm bằng ô chọn: đúng hết được trọn điểm, sai một cặp (từ 3 cặp trở lên) được nửa điểm */
function gradePairsMap(item: ItemRow, slot: SlotState, map: Record<string, string>): { done: true; correct: boolean; score: number; detail: Record<string, unknown> } {
  const tokens = slot.tokens ?? {};
  const pairs = Array.isArray(item.data?.pairs) ? item.data.pairs as Array<{ id: string; left: string; right: string }> : [];
  const lefts = Object.keys(tokens).filter((t) => t.startsWith('l'));
  const right = lefts.filter((l) => map[l] && tokens[map[l]] === tokens[l]);
  const n = lefts.length;
  const score = n && right.length === n ? 1 : n >= 3 && right.length === n - 1 ? 0.5 : 0;
  slot.done = true;
  slot.score = score;
  slot.matched = right.map((l) => tokens[l]);
  return { done: true, correct: score >= 1, score, detail: { map, right_count: right.length, pairs_total: n, pairs } };
}

@Injectable()
export class SagaService {
  constructor(private readonly db: DatabaseService, private readonly game: GameService, @Optional() private readonly tutor?: AiTutorService) {}

  private readonly read: Q = (sql, params) => this.db.query(sql, params);

  // ------------------------------------------------------------------ đọc nội dung và tiến độ
  private stages(q: Q, all = false): Promise<StageBrief[]> {
    return q<StageBrief>(`SELECT ${STAGE_COLS} FROM hk_saga_stages s ${all ? '' : "WHERE s.status = 'published'"} ORDER BY s.position`);
  }

  private async stage(q: Q, id: number, all = false): Promise<StageRow> {
    const row = (await q<StageRow>(`SELECT ${STAGE_COLS}, s.content FROM hk_saga_stages s WHERE s.id = $1${all ? '' : " AND s.status = 'published'"}`, [id]))[0];
    if (!row) throw notFound('chặng');
    return row;
  }

  private async progressMap(q: Q, userId: number): Promise<Map<number, ProgressRow>> {
    const rows = await q<ProgressRow>('SELECT * FROM hk_saga_progress WHERE user_id = $1', [userId]);
    return new Map(rows.map((r) => [r.stage_id, r]));
  }

  /** Lượt câu cá gần nhất ở từng chặng (hk_players.appearance.saga_fish) */
  private parseFish(raw: unknown): Record<string, FishRun> {
    const out: Record<string, FishRun> = {};
    if (!isObj(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
      if (!Number.isInteger(Number(k)) || !isObj(v)) continue;
      const casts = (Array.isArray(v.casts) ? v.casts : []).filter((c: unknown): c is FishCode => (FISH_POOL as readonly unknown[]).includes(c)).slice(0, FISH_CASTS);
      out[k] = { casts, at: typeof v.at === 'string' ? v.at : '' };
    }
    return out;
  }

  /**
   * 01/01/2027: đồ câu được vào thẳng Kho đồ, nên câu lại không giới hạn sẽ thành đồ miễn phí vô hạn – mỗi chặng câu một lượt (3 món) mỗi ngày (giờ Việt Nam).
   * true = lượt gần nhất đã đủ 3 món và không câu trong hôm nay (lượt cũ không ghi giờ cũng được câu).
   */
  private fishAgain(run: FishRun | undefined): boolean {
    if (!run || run.casts.length < FISH_CASTS) return false;
    const at = Date.parse(run.at);
    return !Number.isFinite(at) || dayKey(new Date(at)) !== dayKey(this.game.clock.now());
  }

  private async fishMap(q: Q, userId: number): Promise<Map<number, FishRun>> {
    const raw = ((await q<{ appearance: Record<string, any> }>('SELECT appearance FROM hk_players WHERE user_id = $1', [userId]))[0]?.appearance ?? {}).saga_fish;
    return new Map(Object.entries(this.parseFish(raw)).map(([k, v]) => [Number(k), v]));
  }

  /** Chặng bị khóa khi chặng điều kiện (đã công bố) chưa hoàn thành; điều kiện trỏ tới chặng chưa công bố thì không khóa để học sinh không bị kẹt */
  private lockOf(stage: StageBrief, all: StageBrief[], progress: Map<number, ProgressRow>): string | null {
    if (!stage.unlock_after) return null;
    const need = all.find((s) => s.code === stage.unlock_after);
    if (!need || progress.get(need.id)?.completed_at) return null;
    return `Hoàn thành chặng “${need.title}” để mở`;
  }

  private stateOf(p: ProgressRow | undefined, lock: string | null): StageState {
    if (p?.completed_at) return 'done';
    if (lock) return 'locked';
    return p && (p.lesson_done_at || p.practice_tries > 0 || p.timeline_tries > 0) ? 'learning' : 'ready';
  }

  /**
   * Vòng 4 bước của một chặng (12/12/2026, người dùng: "xếp diễn biến cho nó vô chung video luôn ... xóa mục số 3, giờ còn 1, 2, 3, 4"):
   * 1. Nghe kể chuyện (video / đọc, có câu hỏi, cuối video là Xếp diễn biến) rồi câu cá → 2. Học thẻ kiến thức (`lesson`) rồi làm quiz tổng (`practice`)
   * → 3. Vào trận đánh (nếu chặng có trận) → 4. Xem kết quả. Chặng đã hoàn thành coi như xong mọi bước. Em đã xong bước 1 trước ngày này mà chưa xếp diễn
   * biến thì không phải làm lại (`timeline` vẫn mở để làm khi xem lại video).
   */
  private steps(stage: StageBrief, p: ProgressRow | undefined, locked: boolean, fished = false) {
    const done = Boolean(p?.completed_at);
    // bước 1 = xem / đọc câu chuyện (trả lời các câu hỏi xen giữa, xếp diễn biến), nhận nhiệm vụ rồi câu đủ 3 gợi ý; xong mới học thẻ (chặng đã học trước đó coi như đã xong bước 1)
    const order = locked ? 'locked' : fished || p?.lesson_done_at || done ? 'done' : 'ready';
    const lesson = p?.lesson_done_at || done ? 'done' : locked || order !== 'done' ? 'locked' : 'ready';
    // 12/12/2026: bước 2 chỉ còn bài kiểm tra – mở ngay khi xong bước 1 (vào bài lần đầu là xong phần học thẻ)
    const practice = p?.practice_passed_at || done ? 'done' : lesson !== 'locked' ? 'ready' : 'locked';
    const timeline = p?.timeline_passed_at || done ? 'done' : locked ? 'locked' : 'ready';
    const battle = !stage.has_battle ? 'none' : p?.battle_won_at ? 'done' : practice === 'done' ? 'ready' : 'locked';
    // đủ điều kiện mà chưa ghi hoàn thành (em làm theo luật 5 bước cũ, còn thiếu Xếp diễn biến): mở trang kết quả là hoàn thành
    const summary = done ? 'done' : !locked && practice === 'done' && battle !== 'ready' && battle !== 'locked' ? 'ready' : 'locked';
    const next = locked ? null : order !== 'done' ? 'order' : lesson !== 'done' ? 'lesson' : practice !== 'done' ? 'practice' : battle === 'ready' ? 'battle' : 'summary';
    return { order, lesson, practice, timeline, battle, summary, next };
  }

  // `lore.have`: thẻ của bước 2 tính đủ khi bước 2 xong (vào quiz tổng lần đầu), trước đó là 0 – thẻ đã đóng ấn của trò cũ (saga_lore) xóa ở migration 111
  private brief(stage: StageBrief, all: StageBrief[], progress: Map<number, ProgressRow>, fish: Map<number, FishRun> = new Map()) {
    const p = progress.get(stage.id);
    const lock = this.lockOf(stage, all, progress);
    const inCampaign = all.filter((s) => s.campaign_no === stage.campaign_no);
    const have = p?.lesson_done_at ? stage.cards_total : 0;
    return {
      id: stage.id, code: stage.code, campaign_no: stage.campaign_no, position: stage.position, order: inCampaign.findIndex((s) => s.id === stage.id) + 1, title: stage.title, place: stage.place,
      date_label: stage.date_label, kind: stage.kind, icon: stage.icon, summary: stage.summary, map_x: stage.map_x, map_y: stage.map_y, anchor_x: stage.anchor_x, anchor_y: stage.anchor_y,
      has_battle: stage.has_battle, battle_mode: stage.battle_mode, state: this.stateOf(p, lock), lock_reason: p?.completed_at ? null : lock,
      stars: p?.stars ?? 0, knowledge_percent: p?.practice_best ?? 0, battle_stars: p?.battle_stars ?? 0,
      lore: { have, total: stage.cards_total }, steps: this.steps(stage, p, Boolean(lock) && !p?.completed_at, (fish.get(stage.id)?.casts.length ?? 0) >= FISH_CASTS),
    };
  }

  // ------------------------------------------------------------------ trang chủ và bản đồ
  /** Một giao dịch cho cả trang: các phần không phụ thuộc nhau được hỏi cùng lúc (03/12/2026, trước đó 60 câu nối đuôi, hơn 7 giây khi cơ sở dữ liệu ở xa) */
  async home(user: UserRow) {
    return this.db.tx((q) => this.homeIn(q, user));
  }

  private async homeIn(q: Q, user: UserRow) {
    const hud = await this.game.me(user);
    const [quests, all, progress, maps, fish, streakChest, wardrobe, [duels]] = await Promise.all([
      this.game.quests(user), this.stages(q), this.progressMap(q, user.id),
      q<Record<string, any>>('SELECT campaign_no, title, short_title, years, enemy, places, summary FROM hk_saga_maps ORDER BY campaign_no'),
      this.fishMap(q, user.id), this.streakChestState(q, user.id, hud.streak.current), this.wardrobe(q, user, true),
      q<{ n: number }>(`SELECT count(*)::int AS n FROM hk_duels WHERE opponent_id = $1 AND user_points IS NOT NULL AND opponent_points IS NULL AND created_at > now() - interval '${DUEL_DAYS} days'`, [user.id]),
    ]);
    const briefs = all.map((s) => this.brief(s, all, progress, fish));
    const campaigns = maps.map((m) => {
      const list = briefs.filter((b) => b.campaign_no === m.campaign_no);
      const done = list.filter((b) => b.state === 'done').length;
      const started = list.some((b) => b.state !== 'ready' && b.state !== 'locked');
      return { ...m, stages: list.length, done, stars: list.reduce((n, b) => n + b.stars, 0), max_stars: list.length * 3, percent: list.length ? Math.round((done / list.length) * 100) : 0,
        completed: list.length > 0 && done === list.length, is_new: list.length > 0 && !started, available: list.length > 0 };
    });
    const next = briefs.find((b) => b.state === 'learning') ?? briefs.find((b) => b.state === 'ready') ?? null;
    const daily = (quests.daily as Array<Record<string, any>>).find((d) => !d.completed_at) ?? (quests.daily as Array<Record<string, any>>)[0] ?? null;
    const dailyDone = (quests.daily as Array<Record<string, any>>).filter((d) => d.completed_at).length;
    return {
      learner: { name: user.nickname || user.full_name, full_name: user.full_name, avatar_url: user.avatar_url, class_name: user.class_name },
      hud: { level: hud.level, gold: hud.gold, xp: hud.xp, streak: hud.streak, study: hud.study, hearts: hud.hearts, daily: hud.daily, unseen_celebrations: hud.unseen_celebrations, checked_in: hud.checked_in },
      campaigns, next: next ? { stage_id: next.id, title: next.title, campaign_no: next.campaign_no, state: next.state } : null,
      daily: daily ? { title: daily.title, progress: daily.progress, target: daily.target, done: Boolean(daily.completed_at), reward_xp: daily.reward_xp, reward_gold: daily.reward_gold, done_count: dailyDone, total: (quests.daily as unknown[]).length } : null,
      duel_invites: duels.n, totals: { stages: briefs.length, done: briefs.filter((b) => b.state === 'done').length },
      look: wardrobe.equipped,
      equipment: hud.appearance,
      streak_chest: streakChest,
    };
  }

  async campaign(user: UserRow, campaignNo: number) {
    const q = this.read;
    const [maps, all, progress, fish, opened] = await Promise.all([
      q<Record<string, any>>('SELECT campaign_no, title, short_title, years, enemy, places, summary, image_key, image_url, image_w, image_h, credit, credit_url FROM hk_saga_maps WHERE campaign_no = $1', [campaignNo]),
      this.stages(q), this.progressMap(q, user.id), this.fishMap(q, user.id), this.openedChests(q, user.id),
    ]);
    const map = maps[0];
    if (!map) throw notFound('cuộc kháng chiến');
    const stages = all.filter((s) => s.campaign_no === campaignNo).map((s) => this.brief(s, all, progress, fish));
    const done = stages.filter((s) => s.state === 'done').length;
    return { map, stages, current_stage_id: (stages.find((s) => s.state === 'learning') ?? stages.find((s) => s.state === 'ready'))?.id ?? null,
      totals: { stages: stages.length, done, stars: stages.reduce((n, s) => n + s.stars, 0), max_stars: stages.length * 3 },
      chests: this.chestsOf(opened, campaignNo, stages) };
  }

  // ------------------------------------------------------------------ hòm báu trên bản đồ (17/11/2026)
  /** Các hòm của một phần: `s<id chặng>` sau mỗi chặng (trừ chặng cuối), `p<số phần>` ở cuối phần; trạng thái khóa / sẵn sàng / đã mở theo sổ cái */
  private async openedChests(q: Q, userId: number): Promise<Set<string>> {
    return new Set((await q<{ ref_key: string }>("SELECT ref_key FROM hk_gold_ledger WHERE user_id = $1 AND reason = 'chest'", [userId])).map((r) => r.ref_key));
  }

  private chestsOf(opened: Set<string>, campaignNo: number, stages: Array<{ id: number; order: number; state: string }>) {
    const isDone = (st: { state: string }) => st.state === 'done';
    const out: Array<{ key: string; kind: 'stage' | 'part'; after: number; ready: boolean }> =
      stages.slice(0, -1).map((st) => ({ key: `s${st.id}`, kind: 'stage', after: st.order, ready: isDone(st) }));
    if (stages.length) out.push({ key: `p${campaignNo}`, kind: 'part', after: stages.length, ready: stages.every(isDone) });
    return out.map(({ ready, ...c }) => ({ ...c, state: opened.has(`hq:chest:${c.key}`) ? 'opened' : ready ? 'ready' : 'locked', max_gold: chestMaxGold(c.kind), odds: chestOdds(c.kind) }));
  }

  /** Trạng thái Rương Năng Lượng Rồng Sử Nhi theo chuỗi 7 ngày liên tiếp (mỗi mốc 7, 14, 21… ngày tự mở một lần qua sổ cái vàng) */
  private async streakChestState(q: Q, userId: number, currentStreak: number) {
    const rows = await q<{ ref_key: string }>(
      "SELECT ref_key FROM hk_gold_ledger WHERE user_id = $1 AND reason = 'chest' AND ref_key LIKE 'hq:chest:streak%'",
      [userId],
    );
    const openedCycles = new Set<number>();
    for (const r of rows) {
      const m = /^hq:chest:streak(\d{1,4})$/.exec(r.ref_key);
      if (m) openedCycles.add(Number(m[1]));
    }
    const streak = Math.max(0, Math.floor(currentStreak || 0));
    const completedCycles = Math.floor(streak / 7);
    let pendingCycle: number | null = null;
    for (let c = 1; c <= completedCycles; c += 1) {
      if (!openedCycles.has(c)) {
        pendingCycle = c;
        break;
      }
    }
    if (pendingCycle !== null) {
      return {
        key: `streak${pendingCycle}`,
        cycle: pendingCycle,
        days: 7,
        target: 7 as const,
        percent: 100,
        ready: true,
        opened: false,
        total_opened: openedCycles.size,
        max_gold: chestMaxGold('part'),
        odds: chestOdds('part'),
      };
    }
    if (completedCycles > 0 && streak % 7 === 0) {
      return {
        key: `streak${completedCycles}`,
        cycle: completedCycles,
        days: 7,
        target: 7 as const,
        percent: 100,
        ready: false,
        opened: true,
        total_opened: openedCycles.size,
        max_gold: chestMaxGold('part'),
        odds: chestOdds('part'),
      };
    }
    const nextCycle = completedCycles + 1;
    const days = streak % 7;
    return {
      key: `streak${nextCycle}`,
      cycle: nextCycle,
      days,
      target: 7 as const,
      percent: Math.round((days / 7) * 100),
      ready: false,
      opened: false,
      total_opened: openedCycles.size,
      max_gold: chestMaxGold('part'),
      odds: chestOdds('part'),
    };
  }

  /** Mở hòm báu: máy chủ kiểm tra điều kiện (xong chặng trước / xong cả phần / đủ 7 ngày chuỗi Rồng Sử Nhi) rồi trao vàng, điểm qua sổ cái – mỗi hòm chỉ một lần */
  async openChest(user: UserRow, key: string) {
    const m = /^(s)(\d{1,9})$|^(p)([1-3])$|^(streak)(\d{1,4})$/.exec(key);
    if (!m) throw notFound('hòm báu');
    return this.db.tx(async (q) => {
      const all = await this.stages(q);
      const progress = await this.progressMap(q, user.id);
      const doneOf = (id: number) => Boolean(progress.get(id)?.completed_at);
      let kind: 'stage' | 'part' | 'streak';
      let rollKind: 'stage' | 'part';
      if (m[1]) {
        const id = Number(m[2]);
        const st = all.find((x) => x.id === id);
        const part = st ? all.filter((x) => x.campaign_no === st.campaign_no) : [];
        if (!st || part[part.length - 1]?.id === id) throw notFound('hòm báu');
        if (!doneOf(id)) throw new ConflictException(`Hoàn thành chặng “${st.title}” để mở hòm báu này`);
        kind = 'stage';
        rollKind = 'stage';
      } else if (m[3]) {
        const part = all.filter((x) => x.campaign_no === Number(m[4]));
        if (!part.length) throw notFound('hòm báu');
        if (!part.every((x) => doneOf(x.id))) throw new ConflictException('Hoàn thành mọi chặng của phần này để mở hòm báu cuối phần');
        kind = 'part';
        rollKind = 'part';
      } else {
        const cycle = Number(m[6]);
        if (cycle < 1) throw notFound('hòm báu');
        const player = await this.game.fresh(q, user);
        const needDays = cycle * 7;
        if ((player.streak_current ?? 0) < needDays) {
          throw new ConflictException(`Cần học liên tiếp đủ ${needDays} ngày để Rồng Sử Nhi nạp đầy năng lượng mở rương!`);
        }
        kind = 'streak';
        rollKind = 'part';
      }
      const roll = rollChest(user.id, key, rollKind);
      const ref = `hq:chest:${key}`;
      const before = await this.wardrobe(q, user);
      // Khiên giữ chuỗi: đã đủ số khiên tối đa thì đổi ra vàng
      const freezeMax = (await this.game.cfg()).streak.freeze_max;
      const freezesNow = Number((await q<{ freezes: number }>('SELECT freezes FROM hk_players WHERE user_id = $1', [user.id]))[0]?.freezes ?? 0);
      const freezeOk = roll.freeze > 0 && freezesNow < freezeMax;
      const goldTotal = roll.gold + (roll.freeze > 0 && !freezeOk ? FREEZE_AS_GOLD : 0);
      const first = await this.game.addGold(q, user, goldTotal, 'chest', ref);
      if (first && freezeOk) await q('UPDATE hk_players SET freezes = freezes + 1, updated_at = now() WHERE user_id = $1', [user.id]);
      let xp = 0;
      if (first && roll.xp && (await this.game.awardXp(q, user, roll.xp, 'chest', ref))) xp = roll.xp;
      if (first) await logEvent(null, user, 'chest_open', 'saga_chest', null, null, { key, kind, rarity: roll.rarity }, null, q);
      // khung / danh hiệu vừa mở khóa nhờ hòm này; ô nào đang trống thì trang bị luôn
      const after = await this.wardrobe(q, user);
      const fresh = (list: Array<{ code: string; unlocked: boolean }>, old: Array<{ code: string; unlocked: boolean }>) => list.filter((x) => x.unlocked && !old.find((o) => o.code === x.code)?.unlocked);
      const gained = [
        ...fresh(after.frames, before.frames).map((x) => ({ ...(x as (typeof after.frames)[number]), kind: 'frame' as const })),
        ...fresh(after.titles, before.titles).map((x) => ({ ...(x as (typeof after.titles)[number]), kind: 'title' as const })),
      ];
      const auto: Record<string, string> = {};
      const newFrame = gained.filter((x) => x.kind === 'frame').pop(), newTitle = gained.filter((x) => x.kind === 'title').pop();
      if (newFrame && !after.equipped.frame) auto.saga_frame = newFrame.code;
      if (newTitle && !after.equipped.title) auto.saga_title = newTitle.code;
      if (Object.keys(auto).length) await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify(auto)]);
      const unlocked = gained.map((x) => ({ kind: x.kind, code: x.code, name: x.name, rarity: x.rarity, equipped: auto[x.kind === 'frame' ? 'saga_frame' : 'saga_title'] === x.code }));
      // gợi ý món sắp mở khóa để học sinh muốn mở tiếp
      const nextTitle = TITLES.find((t) => after.opened < t.min) ?? null;
      return {
        key, kind, first, rarity: roll.rarity, gold: first ? goldTotal : 0, xp, freeze: first && freezeOk ? 1 : 0, freeze_as_gold: first && roll.freeze > 0 && !freezeOk ? FREEZE_AS_GOLD : 0,
        unlocked, opened: after.opened, total: after.total, odds: chestOdds(rollKind),
        next: nextTitle ? { name: nextTitle.name, rarity: nextTitle.rarity, left: nextTitle.min - after.opened } : null,
      };
    });
  }

  // ------------------------------------------------------------------ khung ảnh đại diện, cờ hiệu (logo), nhân vật và danh hiệu
  private needText(n: LookNeed): string {
    switch (n.kind) {
      case 'free': return 'Có sẵn';
      case 'shop': return 'Mua bằng vàng tại Cửa hàng';
      case 'streak': return `Chuỗi học ${n.days} ngày`;
      case 'rank': return 'Đủ sao cả ba phần';
      default: return n.text;
    }
  }

  /** Bậc của em 0..4 theo 3 cuộc kháng chiến 1258 / 1285 / 1287–1288 (khớp frontend/lib/scholar-rank.ts) */
  private rankLevelOf(all: StageBrief[], progress: Map<number, ProgressRow>): number {
    let level = 0;
    for (const no of [1, 2, 3]) {
      const list = all.filter((s) => s.campaign_no === no);
      if (list.length > 0 && list.every((s) => Boolean(progress.get(s.id)?.completed_at))) level += 1; else break;
    }
    const maxStars = all.length * 3;
    const stars = all.reduce((n, s) => n + (progress.get(s.id)?.stars ?? 0), 0);
    if (level === 3 && maxStars > 0 && stars >= maxStars) level = 4;
    return level;
  }

  /** Kho trang phục: khung ảnh đại diện, cờ hiệu (logo), ảnh đại diện nhân vật và danh hiệu */
  /** `view`: chỉ để xem, không khóa dòng người chơi */
  private async wardrobe(q: Q, user: UserRow, view = false) {
    const [player, chests, all, progress, owned] = await Promise.all([
      view ? this.game.peek(q, user) : this.game.fresh(q, user), this.openedChests(q, user.id), this.stages(q), this.progressMap(q, user.id),
      q<{ card_code: string }>('SELECT card_code FROM hk_saga_user_cards WHERE user_id = $1', [user.id]),
    ]);
    const opened = new Set([...chests].map((k) => k.replace(/^hq:chest:/, '')).filter((k) => !k.startsWith('streak')));
    const look = ((player.appearance ?? {}) as unknown) as Record<string, unknown>;
    const boughtSet = new Set(Array.isArray(look.saga_owned_cosmetics) ? look.saga_owned_cosmetics.filter((x): x is string => typeof x === 'string') : []);
    const topDown = this.normalizeTopDown(look.saga_topdown);
    const doneStages = [...progress.values()].filter((p) => Boolean(p.completed_at)).length;
    const cards = new Set(owned.map((r) => r.card_code));
    const rankLevel = this.rankLevelOf(all, progress);
    const streakBest = Math.max(player.streak_longest ?? 0, player.streak_current ?? 0);
    const met = (n: LookNeed): boolean => {
      switch (n.kind) {
        case 'free': return true;
        case 'shop': return false;
        case 'chest': return opened.has(n.chest);
        case 'streak': return streakBest >= n.days;
        case 'rank': return rankLevel >= n.level;
        case 'card': return cards.has(n.card);
        case 'stars': { const st = all.find((x) => x.code === n.stage); return Boolean(st && (progress.get(st.id)?.battle_stars ?? 0) >= n.stars); }
        case 'stages': return doneStages >= n.count || (n.topdown !== undefined && topDown.cleared.length >= n.topdown);
        case 'topdown': return topDown.cleared.length >= n.count || (n.chest !== undefined && opened.has(n.chest));
        case 'level': return player.level >= n.level || (n.topdown !== undefined && topDown.cleared.length >= n.topdown);
      }
    };
    const toSlot = (kind: 'frame' | 'flag' | 'title' | 'avatar', f: LookDef) => {
      const earned = met(f.need);
      const bought = boughtSet.has(`${kind}:${f.code}`);
      const unlocked = earned || bought;
      const source: 'free' | 'achievement' | 'shop' | null = f.need.kind === 'free' ? 'free' : earned ? 'achievement' : bought ? 'shop' : null;
      return { code: f.code, name: f.name, rarity: f.rarity, need: this.needText(f.need), price: f.price, unlocked, source };
    };
    const frames = FRAMES.map((f) => toSlot('frame', f));
    const flags = FLAGS.map((f) => toSlot('flag', f));
    const avatar_items = AVATAR_DEFS.map((a) => toSlot('avatar', a));
    const titles = [
      ...TITLES.map((t) => {
        const earned = opened.size >= t.min;
        const bought = boughtSet.has(`title:${t.code}`);
        const unlocked = earned || bought;
        return {
          code: t.code, name: t.name, rarity: t.rarity, need: `Mở ${t.min} hòm báu trên bản đồ`, price: t.price, unlocked,
          source: earned ? ('achievement' as const) : bought ? ('shop' as const) : null,
        };
      }),
      ...EXTRA_TITLES.map((t) => toSlot('title', t)),
    ];
    const pick = (list: Array<{ code: string; name: string; rarity: Rarity; unlocked: boolean }>, code: unknown) => {
      const x = list.find((i) => i.code === code && i.unlocked);
      return x ? { code: x.code, name: x.name, rarity: x.rarity } : null;
    };
    const unlockedAvatars = avatar_items.filter((a) => a.unlocked).map((a) => a.code);
    const avatar = typeof look.saga_avatar === 'string' && unlockedAvatars.includes(look.saga_avatar) ? look.saga_avatar : null;
    return {
      frames, flags, titles, avatars: unlockedAvatars, avatar_items, opened: opened.size, total: all.length, gold: player.gold,
      equipped: { frame: pick(frames, look.saga_frame), title: pick(titles, look.saga_title), avatar, flag: pick(flags, look.saga_flag) },
    };
  }

  async cosmetics(user: UserRow) {
    return this.db.tx((q) => this.wardrobe(q, user, true));
  }

  /** Đổi vàng lấy khung ảnh đại diện, cờ hiệu góc ảnh, danh hiệu hoặc ảnh đại diện nhân vật trong Cửa hàng, lưu vào Kho đồ và trang bị ngay */
  async buyCosmetic(user: UserRow, kind: 'frame' | 'flag' | 'title' | 'avatar', code: string) {
    return this.db.tx(async (q) => {
      const w = await this.wardrobe(q, user);
      const list = kind === 'frame' ? w.frames : kind === 'flag' ? w.flags : kind === 'title' ? w.titles : w.avatar_items;
      const slot = list.find((x) => x.code === code);
      if (!slot) throw notFound(kind === 'frame' ? 'khung ảnh' : kind === 'flag' ? 'cờ hiệu' : kind === 'title' ? 'danh hiệu' : 'ảnh đại diện');
      if (slot.unlocked) throw new ConflictException(`Em đã sở hữu “${slot.name}” trong Kho đồ rồi`);
      const price = Number(slot.price ?? 0);
      if (price <= 0) throw new ConflictException(`“${slot.name}” là vật phẩm miễn phí`);
      const row = (await q<{ gold: number; appearance: Record<string, unknown> }>('SELECT gold, appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
      const gold = Number(row?.gold ?? 0);
      if (gold < price) throw new ConflictException(`Chưa đủ vàng: cần ${price} vàng. Đang có ${gold} vàng`);
      await this.game.addGold(q, user, -price, 'shop', `cosmetic:${kind}:${code}`);
      const appearance = isObj(row?.appearance) ? row.appearance : {};
      const prevOwned = Array.isArray(appearance.saga_owned_cosmetics) ? appearance.saga_owned_cosmetics.filter((x): x is string => typeof x === 'string') : [];
      const nextOwned = [...new Set([...prevOwned, `${kind}:${code}`])];
      const equipKey = kind === 'frame' ? 'saga_frame' : kind === 'flag' ? 'saga_flag' : kind === 'title' ? 'saga_title' : 'saga_avatar';
      await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [
        user.id,
        JSON.stringify({ saga_owned_cosmetics: nextOwned, [equipKey]: code }),
      ]);
      const next = await this.wardrobe(q, user);
      return { item: slot.name, kind, code, gold: next.gold, wardrobe: next };
    });
  }

  /** Trang bị khung / danh hiệu / cờ hiệu / ảnh đại diện (null = bỏ; chỉ nhận món đã mở khóa hoặc đã mua bằng vàng) */
  async equip(user: UserRow, body: { frame?: string | null; title?: string | null; avatar?: string | null; flag?: string | null }) {
    return this.db.tx(async (q) => {
      const w = await this.wardrobe(q, user);
      const patch: Record<string, string | null> = {};
      const slots: Array<['frame' | 'title' | 'flag' | 'avatar', Array<{ code: string; name: string; unlocked: boolean }>, string, string]> = [
        ['frame', w.frames, 'saga_frame', 'khung'],
        ['title', w.titles, 'saga_title', 'danh hiệu'],
        ['flag', w.flags, 'saga_flag', 'cờ hiệu'],
        ['avatar', w.avatar_items, 'saga_avatar', 'ảnh đại diện'],
      ];
      for (const [field, list, key, label] of slots) {
        const code = body[field];
        if (code === undefined) continue;
        if (code !== null) {
          const item = list.find((x) => x.code === code);
          if (!item) throw notFound(label);
          if (!item.unlocked) throw new ConflictException(`Em chưa sở hữu “${item.name}” — hãy đổi bằng vàng tại Cửa hàng`);
        }
        patch[key] = code;
      }
      if (Object.keys(patch).length) await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify(patch)]);
      return this.wardrobe(q, user);
    });
  }

  // ------------------------------------------------------------------ Sách lược hỗ trợ học tập (Study Boosters)
  private normalizeBoosters(raw: unknown): { qty: Record<string, number>; xp_boost_until: string | null } {
    const obj = isObj(raw) ? raw : {};
    const qRaw = isObj(obj.qty) ? obj.qty : {};
    const qty: Record<string, number> = {};
    for (const def of STUDY_BOOSTERS) {
      const n = Math.trunc(Number(qRaw[def.code] ?? 0));
      qty[def.code] = Number.isFinite(n) && n > 0 ? Math.min(BOOSTER_HOLD_MAX, n) : 0;
    }
    const until = typeof obj.xp_boost_until === 'string' && !Number.isNaN(Date.parse(obj.xp_boost_until)) ? obj.xp_boost_until : null;
    return { qty, xp_boost_until: until };
  }

  private async xpMultiplier(q: Q, userId: number): Promise<number> {
    const row = (await q<{ appearance: Record<string, unknown> }>('SELECT appearance FROM hk_players WHERE user_id = $1', [userId]))[0];
    const b = this.normalizeBoosters(row?.appearance?.saga_boosters);
    if (!b.xp_boost_until) return 1;
    return Date.parse(b.xp_boost_until) > this.game.clock.now().getTime() ? 2 : 1;
  }

  private async boostersView(q: Q, user: UserRow, view = false) {
    const [p, [hintsRow]] = await Promise.all([
      view ? this.game.peek(q, user) : this.game.fresh(q, user),
      q<{ n: string }>("SELECT COALESCE(sum(i.qty), 0) AS n FROM hk_inventory i JOIN hk_shop_items s ON s.id = i.item_id WHERE i.user_id = $1 AND s.kind = 'hint'", [user.id]),
    ]);
    const b = this.normalizeBoosters((p.appearance as Record<string, unknown> | null)?.saga_boosters);
    const nowMs = this.game.clock.now().getTime();
    const leftMs = b.xp_boost_until ? Math.max(0, Date.parse(b.xp_boost_until) - nowMs) : 0;
    return {
      gold: p.gold,
      hints_50_50: Number(hintsRow?.n ?? 0),
      freezes: p.freezes,
      xp_boost_until: leftMs > 0 ? b.xp_boost_until : null,
      xp_boost_left_s: Math.ceil(leftMs / 1000),
      items: STUDY_BOOSTERS.map((def) => ({
        ...def,
        qty: b.qty[def.code] ?? 0,
      })),
    };
  }

  async boosters(user: UserRow) {
    return this.db.tx((q) => this.boostersView(q, user, true));
  }

  async buyBooster(user: UserRow, code: string) {
    const def = STUDY_BOOSTERS.find((x) => x.code === code);
    if (!def) throw notFound('vật phẩm hỗ trợ học tập');
    return this.db.tx(async (q) => {
      await this.game.fresh(q, user);
      const row = (await q<{ gold: number; appearance: Record<string, unknown> }>('SELECT gold, appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
      const gold = Number(row?.gold ?? 0);
      const b = this.normalizeBoosters(row?.appearance?.saga_boosters);
      if ((b.qty[def.code] ?? 0) >= def.max_qty) {
        throw new ConflictException(`Em đã có ${b.qty[def.code]} “${def.name}” trong Kho đồ. Cửa hàng chỉ bán thêm khi em còn dưới ${def.max_qty}.`);
      }
      if (gold < def.price) {
        throw new ConflictException(`Chưa đủ vàng: cần ${def.price} vàng. Đang có ${gold} vàng`);
      }
      const n = Number((await q<{ n: string }>("SELECT count(*) AS n FROM hk_gold_ledger WHERE user_id = $1 AND reason = 'shop'", [user.id]))[0].n) + 1;
      await this.game.addGold(q, user, -def.price, 'shop', `booster:${def.code}:${n}`);
      b.qty[def.code] = (b.qty[def.code] ?? 0) + 1;
      await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [
        user.id,
        JSON.stringify({ saga_boosters: b }),
      ]);
      const next = await this.boostersView(q, user);
      return { item: def.name, code: def.code, gold: next.gold, boosters: next };
    });
  }

  async activateBooster(user: UserRow, code: string) {
    if (code !== 'nhan-doi-kn') throw new BadRequestException('Vật phẩm này dùng ngay trong lúc trả lời câu hỏi');
    return this.db.tx(async (q) => {
      await this.game.fresh(q, user);
      const row = (await q<{ appearance: Record<string, unknown> }>('SELECT appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
      const b = this.normalizeBoosters(row?.appearance?.saga_boosters);
      if ((b.qty[code] ?? 0) <= 0) throw new ConflictException('Em chưa có Cổ Vũ Hào Khí (x2 KN) trong Kho đồ');
      b.qty[code] -= 1;
      const nowMs = this.game.clock.now().getTime();
      const baseMs = b.xp_boost_until && Date.parse(b.xp_boost_until) > nowMs ? Date.parse(b.xp_boost_until) : nowMs;
      b.xp_boost_until = new Date(baseMs + XP_BOOST_MS).toISOString();
      await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [
        user.id,
        JSON.stringify({ saga_boosters: b }),
      ]);
      return this.boostersView(q, user);
    });
  }

  private async consumeStudyBooster(q: Q, user: UserRow, code: StudyBoosterCode): Promise<number> {
    await this.game.fresh(q, user);
    const row = (await q<{ appearance: Record<string, unknown> }>('SELECT appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
    const b = this.normalizeBoosters(row?.appearance?.saga_boosters);
    const def = STUDY_BOOSTERS.find((x) => x.code === code)!;
    if ((b.qty[code] ?? 0) <= 0) throw new ConflictException(`Em đã hết “${def.name}”. Ghé Cửa hàng để đổi thêm nhé!`);
    b.qty[code] -= 1;
    await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [
      user.id,
      JSON.stringify({ saga_boosters: b }),
    ]);
    return b.qty[code];
  }

  private async consumeHint5050(q: Q, userId: number): Promise<number> {
    // 01/01/2027: chỉ khóa dòng Kho đồ (`FOR UPDATE OF i`). Khóa cả dòng vật phẩm chung của hệ thống (school_id NULL) thì quyền theo trường
    // (RLS, vai trò dong_a_workspace_scope) lọc mất dòng đó, nên Gợi ý 50/50 mua ở Cửa hàng luôn báo "đã hết" khi dùng trong bài.
    const inv = (await q<{ item_id: number; qty: number }>(
      "SELECT i.item_id, i.qty FROM hk_inventory i JOIN hk_shop_items s ON s.id = i.item_id WHERE i.user_id = $1 AND s.kind = 'hint' AND i.qty > 0 ORDER BY i.item_id LIMIT 1 FOR UPDATE OF i",
      [userId],
    ))[0];
    if (!inv) throw new ConflictException('Em đã hết Gợi ý 50/50. Ghé Cửa hàng để đổi thêm nhé!');
    await q('UPDATE hk_inventory SET qty = qty - 1 WHERE user_id = $1 AND item_id = $2', [userId, inv.item_id]);
    const total = (await q<{ n: string }>("SELECT COALESCE(sum(i.qty), 0) AS n FROM hk_inventory i JOIN hk_shop_items s ON s.id = i.item_id WHERE i.user_id = $1 AND s.kind = 'hint'", [userId]))[0];
    return Number(total?.n ?? 0);
  }

  /** Cất một món trợ giúp vào Kho đồ (đồ câu được ở bước 1): Gợi ý 50/50 vào hk_inventory như khi mua, món khác vào saga_boosters; trả số em đang có */
  private async grantAid(q: Q, user: UserRow, code: FishCode): Promise<number> {
    if (code === 'goi-y-50-50') {
      // chỉ đọc dòng vật phẩm chung (khóa dòng school_id NULL thì quyền theo trường lọc mất, xem consumeHint5050), cộng vào dòng Kho đồ của em
      const [hint] = await q<{ id: number }>("SELECT id FROM hk_shop_items WHERE code = 'goi-y-50-50' AND kind = 'hint' ORDER BY school_id NULLS FIRST, id LIMIT 1");
      if (!hint) throw new ConflictException('Cửa hàng chưa có Gợi ý 50/50');
      await q('INSERT INTO hk_inventory (user_id, item_id, qty) VALUES ($1, $2, 1) ON CONFLICT (user_id, item_id) DO UPDATE SET qty = LEAST(hk_inventory.qty + 1, $3)', [user.id, hint.id, BOOSTER_HOLD_MAX]);
      const [total] = await q<{ n: string }>("SELECT COALESCE(sum(i.qty), 0) AS n FROM hk_inventory i JOIN hk_shop_items s ON s.id = i.item_id WHERE i.user_id = $1 AND s.kind = 'hint'", [user.id]);
      return Number(total?.n ?? 0);
    }
    const row = (await q<{ appearance: Record<string, unknown> }>('SELECT appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
    const b = this.normalizeBoosters(row?.appearance?.saga_boosters);
    b.qty[code] = Math.min(BOOSTER_HOLD_MAX, (b.qty[code] ?? 0) + 1);
    await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_boosters: b })]);
    return b.qty[code];
  }

  /** Tỉ lệ trả lời đúng thật của câu ở các bạn khác (từ 10 lượt; chưa đủ hoặc câu điền chỗ trống sinh từ thẻ thì 60%) */
  private async itemRate(q: Q, item: ItemRow, userId: number): Promise<number> {
    if (item.id <= 0) return ASK_BASE_RATE;
    const [r] = await q<{ n: number; ok: number }>('SELECT count(*)::int AS n, (count(*) FILTER (WHERE correct))::int AS ok FROM hk_saga_answers WHERE item_id = $1 AND user_id <> $2', [item.id, userId]);
    return r && r.n >= ASK_MIN_ANSWERS ? r.ok / r.n : ASK_BASE_RATE;
  }

  private async buildStudyCue(q: Q, item: ItemRow & { stage_id: number }): Promise<StudyCue> {
    const row = (await q<{ title: string; content: StageContent }>('SELECT title, content FROM hk_saga_stages WHERE id = $1', [item.stage_id]))[0];
    const objText = row?.content?.objectives?.find((o) => o.id === item.objective)?.text ?? null;
    const srcTitle = row?.content?.sources?.find((s) => s.key === item.source)?.title ?? null;
    const card = row?.content?.cards?.find((c) => c.objective === item.objective) ?? row?.content?.cards?.[0] ?? null;
    const facts = (card?.facts ?? []).slice(0, 2).map((f) => `${f.label}: ${f.value}`).join(' · ');
    const hintText = card
      ? `${card.title}${facts ? ` (${facts})` : ''} — ${card.body.slice(0, 170)}${card.body.length > 170 ? '…' : ''}`
      : (objText ?? 'Hãy đối chiếu mốc thời gian, địa danh và nhân vật chính của chặng học này.');
    return { stage_title: row?.title ?? null, objective: objText, source_title: srcTitle, hint_text: hintText };
  }

  private async applySessionBooster(q: Q, user: UserRow, slot: QuizSlot, item: ItemRow & { stage_id: number }, booster: string, addTime: () => Record<string, unknown>): Promise<Record<string, unknown>> {
    if (slot.done) throw new ConflictException('Câu này đã hoàn thành rồi');
    // 01/01/2027: đồ câu được ở bước 1 đã nằm trong Kho đồ, nên món nào cũng trừ Kho đồ (`left`: số còn lại)
    const pay = async (code: 'goi-y-50-50' | StudyBoosterCode): Promise<{ left: number }> =>
      ({ left: code === 'goi-y-50-50' ? await this.consumeHint5050(q, user.id) : await this.consumeStudyBooster(q, user, code) });
    if (booster === 'goi-y-50-50' || booster === 'ngoc-boi-loai-tru') {
      // Ngọc Bội Loại Trừ gạch 1 phương án sai; Gợi ý 50/50 (01/01/2027) gạch cho tới khi chỉ còn 2 phương án: 1 đúng, 1 sai.
      // Câu còn đúng 2 phương án thì cả hai không dùng được (không bao giờ chỉ còn mỗi đáp án đúng). Phương án bị gạch chọn ngẫu nhiên theo câu, không theo thứ tự trong kho.
      const label = booster === 'goi-y-50-50' ? 'Gợi ý 50/50' : 'Ngọc Bội Loại Trừ';
      if (!['quiz', 'tactic', 'locate'].includes(item.kind)) throw new BadRequestException(`${label} dùng cho câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm`);
      const curElim = new Set(slot.eliminated ?? []);
      const wrongs = seededShuffle(wrongOptions(item).filter((id) => !curElim.has(id)), slot.seed + 97);
      if (wrongs.length < 2) throw new ConflictException('Câu này chỉ còn 2 phương án rồi, em tự chọn nhé');
      const paid = await pay(booster);
      const dropped = booster === 'goi-y-50-50' ? wrongs.slice(0, wrongs.length - 1) : wrongs.slice(0, 1);
      slot.eliminated = [...curElim, ...dropped];
      // phương án em đang chọn vừa bị gạch: bỏ chọn để em chọn lại trong các phương án còn lại
      if (slot.draft && typeof slot.draft.choice === 'string' && dropped.includes(slot.draft.choice)) slot.draft = null;
      return { booster, item_id: item.id, eliminated: slot.eliminated, ...paid };
    }
    if (booster === 'cuon-su-goi-mo') {
      if (slot.cue) throw new ConflictException('Em đã mở Cuộn Sử Gợi Mở cho câu này rồi');
      const paid = await pay('cuon-su-goi-mo');
      slot.cue = await this.buildStudyCue(q, item);
      return { booster, item_id: item.id, cue: slot.cue, ...paid };
    }
    if (booster === 'nghe-lai-rong-con') {
      if (slot.replay) throw new ConflictException('Em đã mở Nghe Lại Rồng Con cho câu này rồi');
      const replay = await this.buildStudyReplay(q, item);
      if (!replay) throw new ConflictException('Chặng này chưa có câu chuyện để nghe lại');
      const paid = await pay('nghe-lai-rong-con');
      slot.replay = replay;
      return { booster, item_id: item.id, replay, ...paid };
    }
    if (booster === 'moc-neo-su-lieu') {
      if (item.kind !== 'sequence' && item.kind !== 'pairs') throw new BadRequestException('Mốc Neo Sử Liệu dùng cho câu Xếp trình tự hoặc Ghép cặp');
      if (slot.anchor) throw new ConflictException('Câu này đã có Mốc Neo Sử Liệu rồi');
      const paid = await pay('moc-neo-su-lieu');
      if (item.kind === 'sequence') {
        // sự kiện được neo chọn theo câu (cố định trong lượt), không theo câu trả lời em đang xếp – không lộ em xếp đúng hay sai
        const order = (item.data as SequenceData).items.map((o) => o.id);
        const pos = slot.seed % order.length;
        slot.anchor = { id: order[pos], pos };
        const shown = (publicItem(item, slot).items as Array<{ id: string }>).map((o) => o.id);
        slot.draft = anchorDraft(slot, slot.draft ?? null, shown);
      } else {
        const tokens = slot.tokens ?? {};
        const lefts = Object.keys(tokens).filter((t) => t.startsWith('l')).sort();
        const left = lefts[slot.seed % lefts.length];
        const right = Object.keys(tokens).find((t) => t.startsWith('r') && tokens[t] === tokens[left])!;
        slot.anchor = { left, right };
        slot.draft = anchorDraft(slot, slot.draft ?? null);
      }
      return { booster, item_id: item.id, anchor: slot.anchor, draft: slot.draft ?? null, ...paid };
    }
    if (booster === 'hoi-y-kien-quan-si' || booster === 'hoi-rong-con' || booster === 'hoi-nha-thong-thai') {
      const def = STUDY_BOOSTERS.find((x) => x.code === booster)!;
      if (!['quiz', 'tactic', 'locate'].includes(item.kind)) throw new BadRequestException(`${def.name} dùng cho câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm`);
      if (booster === 'hoi-y-kien-quan-si' && slot.poll) throw new ConflictException('Em đã hỏi ý kiến quân sĩ cho câu này rồi');
      if (booster === 'hoi-nha-thong-thai' && slot.sages) throw new ConflictException('Em đã hỏi Nhà thông thái cho câu này rồi');
      if (booster === 'hoi-rong-con' && slot.buddy) throw new ConflictException('Em đã hỏi Rồng Con cho câu này rồi');
      // chỉ tính các phương án còn lại (đã gạch bằng 50/50 hay Ngọc Bội thì không ai chọn nữa)
      const elim = new Set(slot.eliminated ?? []);
      const opts = optionIds(item).filter((id) => !elim.has(id));
      const wrong = new Set(wrongOptions(item));
      const rate = await this.itemRate(q, item, user.id);
      const paid = await pay(booster);
      if (booster === 'hoi-y-kien-quan-si') {
        slot.poll = askPoll(opts, wrong, rate, slot.seed + 211);
        return { booster, item_id: item.id, poll: slot.poll, ...paid };
      }
      if (booster === 'hoi-nha-thong-thai') {
        slot.sages = askSages(opts, wrong, rate, slot.seed + 307);
        return { booster, item_id: item.id, sages: slot.sages, ...paid };
      }
      const replay = await this.buildStudyReplay(q, item);
      const clue = replay ? clueOf(replay.text, item) : (await this.buildStudyCue(q, item)).hint_text;
      slot.buddy = { ...askOpinion(opts, wrong, clamp(rate + 0.1, 0.5, 0.85), seeded(slot.seed + 401)), clue };
      return { booster, item_id: item.id, buddy: slot.buddy, ...paid };
    }
    if (booster === 'dong-bang-gio') {
      const paid = await pay('dong-bang-gio');
      return { booster, item_id: item.id, ...addTime(), ...paid };
    }
    throw new BadRequestException('Vật phẩm hỗ trợ không hợp lệ');
  }

  /**
   * Nghe Lại Rồng Con (01/01/2027): trang câu chuyện của chặng có nhiều từ trùng với đề và các phương án nhất (chọn trang, không chọn đáp án);
   * bằng điểm thì ưu tiên trang có câu hỏi trong video cùng mục tiêu bài học. Chặng chưa có câu chuyện: null.
   */
  private async buildStudyReplay(q: Q, item: ItemRow & { stage_id: number }): Promise<StudyReplay | null> {
    const row = (await q<{ content: StageContent }>('SELECT content FROM hk_saga_stages WHERE id = $1', [item.stage_id]))[0];
    const pages = (isObj(row?.content?.story) && Array.isArray(row!.content.story.pages) ? row!.content.story.pages : [])
      .filter((p: unknown): p is { title?: string; text: string } => isObj(p) && typeof p.text === 'string' && p.text.trim().length > 0);
    if (!pages.length) return null;
    const words = (s: string): string[] => s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2);
    const d = item.data as Record<string, any>;
    const parts = [item.prompt, d?.situation, ...(Array.isArray(d?.options) ? d.options.map((o: { text?: string }) => o?.text) : []),
      ...(Array.isArray(d?.items) ? d.items.map((o: { text?: string }) => o?.text) : []),
      ...(Array.isArray(d?.pairs) ? d.pairs.flatMap((p: { left?: string; right?: string }) => [p?.left, p?.right]) : []),
      ...(Array.isArray(d?.spots) ? d.spots.map((s: { label?: string }) => s?.label) : [])];
    const ask = new Set(words(parts.filter((x): x is string => typeof x === 'string').join(' ')));
    const checks = Array.isArray(row?.content?.checks) ? row!.content.checks as Array<{ page?: number; objective?: string }> : [];
    let best = 0, bestScore = -1;
    pages.forEach((p, i) => {
      const seen = new Set(words(`${p.title ?? ''} ${p.text}`));
      let score = 0;
      for (const w of ask) if (seen.has(w)) score += 1;
      if (checks.some((c) => c?.objective === item.objective && Number(c?.page) === i + 1)) score += 0.5;
      if (score > bestScore) { best = i; bestScore = score; }
    });
    const p = pages[best];
    return { page: best, title: String(p.title ?? `Trang ${best + 1}`).slice(0, 120), text: p.text.trim().slice(0, 1200) };
  }

  /** Chặng mà học sinh đang được phép học; ném 404 khi không có, 409 khi còn khóa (sửa request không mở được chặng khóa) */
  private async openStage(q: Q, user: UserRow, stageId: number): Promise<{ stage: StageRow; progress: ProgressRow | undefined; all: StageBrief[] }> {
    const [stage, all, map] = await Promise.all([this.stage(q, stageId), this.stages(q), this.progressMap(q, user.id)]);
    const p = map.get(stage.id);
    const lock = p?.completed_at ? null : this.lockOf(stage, all, map);
    if (lock) throw new ConflictException(lock);
    return { stage, progress: p, all };
  }

  async stageDetail(user: UserRow, stageId: number) {
    const q = this.read;
    const [stage, all, progress, [player], items, cards, attempts, [active]] = await Promise.all([
      this.stage(q, stageId), this.stages(q), this.progressMap(q, user.id), q<{ appearance: unknown }>('SELECT appearance FROM hk_players WHERE user_id = $1', [user.id]),
      q<{ kind: ItemKind; n: number }>("SELECT kind, count(*)::int AS n FROM hk_saga_items WHERE stage_id = $1 AND is_active AND usage IN ('practice', 'both') GROUP BY kind ORDER BY kind", [stageId]),
      q<Record<string, any>>(
        `SELECT c.code, c.name, c.title, c.rarity, c.portrait, (uc.user_id IS NOT NULL) AS owned FROM hk_saga_stages s JOIN hk_saga_cards c ON c.code = s.card_code OR c.bonus_stage = s.code
         LEFT JOIN hk_saga_user_cards uc ON uc.card_code = c.code AND uc.user_id = $2 WHERE s.id = $1 ORDER BY c.sort_order`, [stageId, user.id]),
      // các lượt quiz tổng đã nộp (kiểu 15 phút từ 09/12/2026) và lượt đang làm dở
      q<{ id: number; result: Record<string, any> | null; finished_at: string | null }>(
        "SELECT id::int AS id, result, finished_at FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'practice' AND status = 'done' AND state->>'v' = '3' ORDER BY id LIMIT 30", [user.id, stageId]),
      q<SessionRow>(`SELECT ${SESSION_COLS} FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'practice' AND status = 'active' LIMIT 1`, [user.id, stageId]),
    ]);
    const look = player?.appearance;
    const fish = new Map(Object.entries(this.parseFish(isObj(look) ? look.saga_fish : null)).map(([k, v]) => [Number(k), v]));
    const brief = this.brief(stage, all, progress, fish);
    const run = fish.get(stage.id);
    const p = progress.get(stage.id);
    const cardView = (x: Record<string, any> | undefined) => (x ? { code: x.code, name: x.name, title: x.title, rarity: x.rarity, portrait: x.portrait, hidden: !x.owned && !p?.completed_at } : null);
    const next = all.find((s) => s.unlock_after === stage.code) ?? null;
    const checks = this.checksOf(stage.content);
    const story = this.storyIn(look, stage.id);
    const asked = items.reduce((n, i) => n + i.n, 0);
    const quizTotal = asked + cardQuizzes(stage.content).length;
    return {
      ...brief, objectives: stage.content.objectives, cards_count: stage.content.cards.length, pass_percent: stage.pass_percent,
      // 12/12/2026 (người dùng: "ghi nằm trọng tâm sẽ học được gì"): các thẻ kiến thức của chặng theo loại – trọng tâm em sẽ nắm
      focus: stage.content.cards.map((c) => ({ id: c.id, kind: c.kind, kind_label: CARD_KIND_LABEL[c.kind], title: c.title, objective: c.objective })),
      practice: { items: asked, kinds: items.map((i) => ({ kind: i.kind, label: KIND_LABEL[i.kind], count: i.n })), best: p?.practice_best ?? 0, tries: p?.practice_tries ?? 0, passed: Boolean(p?.practice_passed_at) },
      // bước 2: quiz tổng 15 phút – câu của chặng + câu điền của từng thẻ; trang tổng quan kiểu Moodle: các lượt đã làm, lượt đang làm dở
      quiz: {
        total: quizTotal, pass: QUIZ_PASS, limit_s: QUIZ_LIMIT_MS / 1000,
        attempts: attempts.map((a, i) => ({
          no: i + 1, session_id: a.id, finished_at: a.finished_at, right: num0(a.result?.right), total: num0(a.result?.total) || quizTotal, percent: num0(a.result?.percent),
          points: a.result && typeof a.result.points === 'number' ? a.result.points : num0(a.result?.right) * 100, passed: a.result?.passed === true, timeout: a.result?.timeout === true,
          // lượt nằm trong 3 lượt hiện tại (sau lần học lại gần nhất)
          current: !story.qw || (a.finished_at !== null && new Date(a.finished_at).getTime() > new Date(story.qw).getTime()),
        })),
        // 12/12/2026 (Moodle): tối đa 3 lượt, lấy điểm cao nhất; hết lượt thì học lại bước 1 để có thêm 3 lượt
        allowed: QUIZ_ATTEMPTS, grading: 'highest',
        used: attempts.filter((a) => !story.qw || (a.finished_at !== null && new Date(a.finished_at).getTime() > new Date(story.qw).getTime())).length,
        active: active && (active.state as { v?: number }).v === 3 ? {
          session_id: active.id, answered: (active.state as QuizState).slots.filter((s) => s.done).length, total: (active.state as QuizState).slots.length,
          left_s: Math.floor(this.quizTimer(active.state as QuizState).left_ms / 1000),
        } : null,
      },
      timeline: { events: this.timelineOf(stage.content).length, best: p?.timeline_best ?? 0, tries: p?.timeline_tries ?? 0, passed: Boolean(p?.timeline_passed_at) },
      battle: stage.content.battle ? { title: stage.content.battle.title, mode: stage.content.battle.mode, best: p?.battle_best ?? 0, stars: p?.battle_stars ?? 0, tries: p?.battle_tries ?? 0, won: Boolean(p?.battle_won_at) } : null,
      rewards: {
        xp: stage.reward_xp, gold: stage.reward_gold, card: cardView(cards.find((x) => x.code === stage.card_code)), bonus_card: cardView(cards.find((x) => x.code !== stage.card_code)),
        has_badge: Boolean(stage.badge_code),
      },
      completed_at: p?.completed_at ?? null, unlocks_next: next ? { id: next.id, title: next.title } : null,
      // bước 1: câu chuyện nguồn gốc kèm câu hỏi xen giữa (không có đáp án) và sao "đã xem xong" + lượt câu cá
      quan_lenh: {
        story: storyView(stage.content, stage), casts: (run?.casts ?? []).map(fishInfo), total: FISH_CASTS, done: brief.steps.order === 'done' && (run?.casts.length ?? 0) >= FISH_CASTS, bag: {},
        checks: checksView({ ...stage.content, checks }), watch: this.watchView(checks, story),
        // lượt đã đủ 3 món và hôm nay còn câu lượt mới ở chặng này được (mỗi chặng một lượt mỗi ngày)
        again: this.fishAgain(run),
      },
    };
  }

  // ------------------------------------------------------------------ bước 1: câu hỏi trong video / bài đọc (09/12/2026)
  /** Câu hỏi trong video của chặng (nội dung do migration nạp; dữ liệu lạ thì bỏ qua để trang không hỏng) */
  private checksOf(c: StageContent): StoryCheck[] {
    return (Array.isArray(c.checks) ? c.checks : []).filter((x) => isObj(x) && typeof x.id === 'string' && Array.isArray(x.options) && x.options.some((o) => o?.id === x.correct));
  }

  private storyIn(look: unknown, stageId: number): StoryRun {
    const raw = isObj(look) && isObj(look.saga_story) ? look.saga_story[String(stageId)] : null;
    const a: StoryRun['a'] = {};
    if (isObj(raw) && isObj(raw.a)) {
      for (const [k, v] of Object.entries(raw.a)) {
        if (!isObj(v) || typeof v.c !== 'string') continue;
        const ok = v.ok === true;
        // dòng trước 12/12/2026 chỉ có c, ok: lần trả lời đó là lần đầu
        const x = Array.isArray(v.x) ? v.x.filter((y: unknown): y is string => typeof y === 'string') : ok ? [] : [v.c];
        a[k] = { c: v.c, ok, f: typeof v.f === 'boolean' ? v.f : ok, x };
      }
    }
    const out: StoryRun = { a, ...(isObj(raw) && typeof raw.done === 'string' ? { done: raw.done } : {}), ...(isObj(raw) && (raw.mode === 'video' || raw.mode === 'read') ? { mode: raw.mode } : {}) };
    if (isObj(raw) && isObj(raw.relearn) && (raw.relearn.timeline === true || raw.relearn.quiz === true)) {
      out.relearn = { ...(raw.relearn.timeline === true ? { timeline: true } : {}), ...(raw.relearn.quiz === true ? { quiz: true } : {}) };
      out.r = {};
      if (isObj(raw.r)) {
        for (const [k, v] of Object.entries(raw.r)) {
          if (isObj(v)) out.r[k] = { ok: v.ok === true, x: Array.isArray(v.x) ? v.x.filter((y: unknown): y is string => typeof y === 'string').slice(0, 8) : [] };
        }
      }
    }
    if (isObj(raw) && typeof raw.qw === 'string') out.qw = raw.qw;
    return out;
  }

  /** Còn bao nhiêu câu hỏi trong video em phải trả lời lại khi đang học lại */
  private relearnLeft(checks: StoryCheck[], run: StoryRun): number {
    return run.relearn ? checks.filter((c) => !run.r?.[c.id]?.ok).length : 0;
  }

  /**
   * Tiến độ xem của em: câu đã trả lời đúng (kèm đáp án, lời giải), câu đang chọn sai (chỉ các lựa chọn sai đã thử – chưa lộ đáp án vì em còn nghe lại và chọn lại),
   * số câu đúng ngay lần đầu, đã xem xong (sao) chưa. `answered` = số câu đã đúng (xong), `right` = số câu đúng ngay lần đầu.
   */
  private watchView(checks: StoryCheck[], run: StoryRun) {
    const answers = Object.fromEntries(checks.filter((c) => run.a[c.id]).map((c) => {
      const a = run.a[c.id];
      return [c.id, a.ok
        ? { chosen: a.c, ok: true, first: a.f, tries: a.x.length + 1, wrong: a.x, correct_id: c.correct, explain: c.explain }
        : { chosen: a.c, ok: false, first: false, tries: a.x.length, wrong: a.x }];
    }));
    const list = Object.values(answers);
    // học lại: các câu em đã trả lời lại trong lần xem này (câu đúng kèm lời giải) – tải lại trang vẫn giữ chỗ đang làm
    const replay = run.relearn ? Object.fromEntries(checks.filter((c) => run.r?.[c.id]).map((c) => {
      const r = run.r![c.id];
      return [c.id, r.ok ? { chosen: c.correct, ok: true, first: false, tries: r.x.length + 1, wrong: r.x, correct_id: c.correct, explain: c.explain } : { chosen: r.x[r.x.length - 1] ?? '', ok: false, first: false, tries: r.x.length, wrong: r.x }];
    })) : null;
    return {
      done: Boolean(run.done), mode: run.mode ?? null, total: checks.length, answered: list.filter((x) => x.ok).length, right: list.filter((x) => x.first).length,
      tries: list.reduce((n, x) => n + x.tries, 0), answers,
      relearn: run.relearn ? { timeline: Boolean(run.relearn.timeline), quiz: Boolean(run.relearn.quiz), left: this.relearnLeft(checks, run), replay } : null,
    };
  }

  /** Lưu tiến độ xem của một chặng vào hk_players.appearance.saga_story (không đổi cấu trúc bảng) */
  private async saveStory(q: Q, user: UserRow, look: Record<string, any>, stageId: number, run: StoryRun): Promise<void> {
    const all = isObj(look.saga_story) ? look.saga_story : {};
    await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_story: { ...all, [String(stageId)]: run } })]);
  }

  /**
   * Trả lời một câu hỏi trong video / bài đọc (kiểu video tương tác, 12/12/2026). Đúng: ghi lại, trả lời giải; trả lời lại câu đã đúng nhận đúng kết quả cũ
   * (bấm hai lần, tải lại trang). Sai: chưa lộ đáp án – trả về trang chứa câu trả lời (`page`) để video tua lại cho em nghe lại rồi chọn lại.
   * Điểm ở màn kết quả chỉ tính câu đúng ngay lần đầu. Không mất tim: đây là câu hỏi để em nhớ bài khi xem.
   */
  async storyCheck(user: UserRow, stageId: number, checkId: string, choice: string) {
    return this.db.tx(async (q) => {
      const { stage } = await this.openStage(q, user, stageId);
      const checks = this.checksOf(stage.content);
      const check = checks.find((c) => c.id === checkId);
      if (!check) throw notFound('câu hỏi trong video');
      const player = await this.game.fresh(q, user);
      const look: Record<string, any> = isObj(player.appearance) ? player.appearance : {};
      const run = this.storyIn(look, stage.id);
      const old = run.a[check.id];
      // câu em đã trả lời đúng ở lần xem trước: xem lại / học lại vẫn hỏi lại (12/12/2026, người dùng: "dù mới học hay học lại thì cũng có sự tương tác
      // trả lời quiz"). Máy chủ chấm lại nhưng không đổi kết quả lần đầu (điểm ở trang kết quả); đang học lại thì nhớ câu đã trả lời lại.
      if (old?.ok) {
        if (!check.options.some((o) => o.id === choice)) throw new BadRequestException('Lựa chọn không hợp lệ. Em tải lại trang rồi chọn lại nhé.');
        const ok = choice === check.correct;
        let relearnDone = false;
        if (run.relearn) {
          const prev = run.r?.[check.id];
          if (!prev?.ok) {
            run.r = { ...(run.r ?? {}), [check.id]: { ok, x: ok ? (prev?.x ?? []) : [...new Set([...(prev?.x ?? []), choice])].slice(0, 8) } };
            if (!this.relearnLeft(checks, run)) {
              // học lại xong: được xếp lại diễn biến, bài kiểm tra có thêm 3 lượt mới
              if (run.relearn.quiz) run.qw = this.game.clock.now().toISOString();
              delete run.relearn; delete run.r;
              relearnDone = true;
              await logEvent(null, user, 'story_relearn', 'saga_stage', stage.id, null, null, null, q);
            }
            await this.saveStory(q, user, look, stage.id, run);
          }
        }
        const r = run.r?.[check.id];
        const wrong = ok ? (r?.x ?? []) : r?.x ?? [choice];
        const view = this.watchView(checks, run);
        return {
          check: check.id, chosen: choice, correct: ok, first: false, first_try: false, tries: wrong.length + (ok ? 1 : 0), wrong, page: check.page, replay: true, relearn_done: relearnDone,
          ...(ok ? { correct_id: check.correct, explain: check.explain } : { line: answerLine(stage.content, check) }), right: view.right, answered: view.answered, total: view.total,
          relearn: view.relearn, ...(ok ? await this.heartBack(q, user) : {}),
        };
      }
      if (!old?.ok) {
        if (!check.options.some((o) => o.id === choice)) throw new BadRequestException('Lựa chọn không hợp lệ. Em tải lại trang rồi chọn lại nhé.');
        const ok = choice === check.correct;
        run.a[check.id] = old
          ? { c: choice, ok, f: false, x: ok ? old.x : [...new Set([...old.x, choice])] }
          : { c: choice, ok, f: ok, x: ok ? [] : [choice] };
        // đang học lại mà câu này chưa từng đúng (chặng học trước khi có câu hỏi): trả lời đúng cũng tính là đã trả lời lại
        if (run.relearn && ok) {
          run.r = { ...(run.r ?? {}), [check.id]: { ok: true, x: run.a[check.id].x } };
          if (!this.relearnLeft(checks, run)) { if (run.relearn.quiz) run.qw = this.game.clock.now().toISOString(); delete run.relearn; delete run.r; }
        }
        await this.saveStory(q, user, look, stage.id, run);
      }
      const a = run.a[check.id];
      const view = this.watchView(checks, run);
      return {
        check: check.id, chosen: a.c, correct: a.ok, first: !old, first_try: a.f, tries: a.x.length + (a.ok ? 1 : 0), wrong: a.x, page: check.page,
        // chưa đúng: câu của câu chuyện có đáp án (video tua về câu đó, bản đọc tô vàng) – không gửi đáp án
        ...(a.ok ? { correct_id: check.correct, explain: check.explain } : { line: answerLine(stage.content, check) }), right: view.right, answered: view.answered, total: view.total,
        relearn: view.relearn, ...(a.ok ? await this.heartBack(q, user) : {}),
      };
    });
  }

  /**
   * Xem (hoặc đọc) hết câu chuyện: mọi câu hỏi xen giữa đã trả lời đúng và (chặng có trò Xếp diễn biến) đã xếp xong diễn biến ở cuối video;
   * lần đầu được sao "đã xem xong" và 5 điểm kinh nghiệm. Em đã xem xong trước đó thì không xét lại.
   */
  async storyDone(user: UserRow, stageId: number, mode: 'video' | 'read') {
    return this.db.tx(async (q) => {
      const { stage, progress } = await this.openStage(q, user, stageId);
      const checks = this.checksOf(stage.content);
      const player = await this.game.fresh(q, user);
      const look: Record<string, any> = isObj(player.appearance) ? player.appearance : {};
      const run = this.storyIn(look, stage.id);
      const first = !run.done;
      if (first) {
        const left = checks.filter((c) => !run.a[c.id]?.ok).length;
        if (left) throw new ConflictException(`Em còn ${left} câu hỏi trong câu chuyện chưa trả lời đúng. Xem tiếp tới câu đó nhé.`);
        if (this.timelineOf(stage.content).length >= 3 && !progress?.timeline_passed_at && !progress?.completed_at) {
          throw new ConflictException('Em xếp xong diễn biến ở cuối video rồi bấm Kết thúc nhé.');
        }
      }
      if (first) {
        run.done = this.game.clock.now().toISOString();
        run.mode = mode;
        await this.saveStory(q, user, look, stage.id, run);
        await logEvent(null, user, 'story_done', 'saga_stage', stage.id, null, { mode, right: this.watchView(checks, run).right, total: checks.length }, null, q);
      }
      const xp = first && (await this.game.awardXp(q, user, XP.story, 'lesson', `hq:story:${stage.id}`)) ? XP.story : 0;
      return { ...this.watchView(checks, run), first, xp };
    });
  }

  // ------------------------------------------------------------------ Thẻ kiến thức (đọc lại ở trang kết quả)
  // 14/12/2026 (người dùng: "2 cái đó bỏ rồi thì bỏ luôn trên website"): trò "Khắc ấn Binh thư" và "Bắt lỗi Rồng Con" đã gỡ hẳn – không còn API đóng ấn
  // (POST …/lore/:card, …/lesson/complete), thẻ không gửi câu điền, không còn ấn vàng / ấn son. Dữ liệu cũ của trò (ấn saga_seals, thẻ đã đóng ấn saga_lore,
  // câu kể sai slip, cột hk_saga_progress.lore) đã xóa ở migration 111 theo yêu cầu người dùng.
  async lesson(user: UserRow, stageId: number) {
    const { stage, progress } = await this.openStage(this.read, user, stageId);
    await logEvent(this.db, user, 'view_lesson', 'saga_stage', stage.id);
    return {
      stage: { id: stage.id, title: stage.title, place: stage.place, date_label: stage.date_label, campaign_no: stage.campaign_no }, ...lessonView(stage.content), done: Boolean(progress?.lesson_done_at),
    };
  }

  /** Hoàn thành bước học thẻ: đánh dấu lesson_done_at và thưởng điểm kinh nghiệm một lần */
  private async finishLesson(q: Q, user: UserRow, stage: StageRow, p: ProgressRow): Promise<number> {
    if (p.lesson_done_at) return 0;
    await q('UPDATE hk_saga_progress SET lesson_done_at = now(), updated_at = now() WHERE user_id = $1 AND stage_id = $2', [user.id, stage.id]);
    await this.game.onLessonCompleted(q, user);
    await logEvent(null, user, 'lesson_complete', 'saga_stage', stage.id, null, null, null, q);
    return (await this.game.awardXp(q, user, XP.lesson, 'lesson', `hq:lesson:${stage.id}`)) ? XP.lesson : 0;
  }

  /** Bước 2 chỉ mở sau khi nghe kể chuyện và câu đủ 3 gợi ý (chặng đã học xong trước 30/11/2026 coi như đã xong bước 1) */
  private assertOrdered(stageId: number, p: ProgressRow, look: Record<string, any>): void {
    if (p.lesson_done_at || p.completed_at) return;
    if ((this.parseFish(look.saga_fish)[String(stageId)]?.casts.length ?? 0) < FISH_CASTS) throw new ConflictException('Em nghe kể chuyện và câu đủ 3 gợi ý ở bước 1 trước nhé.');
  }

  /**
   * Câu cá ở bước 1 (30/11/2026, người dùng: "câu 3 lần, lần nào cũng dính, 3 gợi ý khác nhau"): mỗi lần nhận lệnh được câu 3 lượt, lượt nào cũng
   * dính một món trợ giúp khác nhau. 01/01/2027: món ngẫu nhiên theo độ hiếm trong mọi món trợ giúp của quiz (FISH_POOL) và vào thẳng Kho đồ.
   * `fresh`: lần câu đầu của một lần nhận lệnh mới – lượt cũ đã câu đủ thì bắt đầu lượt mới; lượt đang dở thì câu tiếp.
   * Mỗi chặng câu một lượt (3 món) mỗi ngày: lượt cũ đủ 3 món câu trong hôm nay thì chưa được câu lượt mới (`again` báo còn câu được không).
   */
  async fish(user: UserRow, stageId: number, fresh: boolean) {
    return this.db.tx(async (q) => {
      const { stage, progress } = await this.openStage(q, user, stageId);
      const look: unknown = (await this.game.fresh(q, user)).appearance;
      const all = this.parseFish(isObj(look) ? look.saga_fish : null);
      const key = String(stage.id);
      let run = all[key];
      // 09/12/2026: xem (hoặc đọc) hết câu chuyện và trả lời các câu hỏi xen giữa rồi mới nhận nhiệm vụ, câu cá; em đã câu ở chặng này trước đó thì không bắt xem lại
      if (!run && !progress?.lesson_done_at && !progress?.completed_at && !this.storyIn(look, stage.id).done) {
        throw new ConflictException('Em xem hết video Rồng Con kể chuyện (hoặc đọc hết các trang) và trả lời các câu hỏi trước nhé.');
      }
      if (fresh && run && run.casts.length >= FISH_CASTS && !this.fishAgain(run)) {
        throw new ConflictException('Hôm nay em đã câu đủ 3 món ở chặng này rồi. Ngày mai em quay lại câu tiếp nhé!');
      }
      if (!run || (fresh && run.casts.length >= FISH_CASTS)) run = { casts: [], at: '' };
      if (run.casts.length >= FISH_CASTS) throw new ConflictException('Em đã câu đủ 3 lượt rồi. Sang bước Học thẻ kiến thức nhé!');
      // món ngẫu nhiên theo độ hiếm, không trùng món đã câu trong lần này
      const left = FISH_POOL.filter((c) => !run!.casts.includes(c));
      let roll = randomInt(left.reduce((n, c) => n + fishWeight(c), 0));
      const code = left.find((c) => (roll -= fishWeight(c)) < 0) ?? left[left.length - 1];
      run.casts.push(code);
      run.at = this.game.clock.now().toISOString();
      all[key] = run;
      await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_fish: all })]);
      // 01/01/2027: món câu được vào thẳng Kho đồ – dùng ở mọi chặng, lần sau vẫn còn (`qty`: số em đang có sau khi câu)
      const qty = await this.grantAid(q, user, code);
      const done = run.casts.length >= FISH_CASTS;
      if (done) await logEvent(null, user, 'saga_order', 'saga_stage', stage.id, null, { casts: run.casts }, null, q);
      return { cast: run.casts.length, total: FISH_CASTS, item: fishInfo(code), caught: run.casts.map(fishInfo), qty, bag: {}, done, again: this.fishAgain(run) };
    });
  }

  /** Dòng tiến độ của học sinh ở một chặng, đã khóa để các thao tác trong cùng giao dịch không giẫm lên nhau */
  private async lockProgress(q: Q, user: UserRow, stageId: number): Promise<ProgressRow> {
    const [, rows] = await Promise.all([
      q('INSERT INTO hk_saga_progress (user_id, stage_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [user.id, stageId]),
      q<ProgressRow>('SELECT * FROM hk_saga_progress WHERE user_id = $1 AND stage_id = $2 FOR UPDATE', [user.id, stageId]),
    ]);
    return rows[0];
  }

  // ------------------------------------------------------------------ phiên chơi
  private async items(q: Q, ids: number[]): Promise<Map<number, ItemRow & { stage_id: number }>> {
    const rows = await q<ItemRow & { stage_id: number }>('SELECT id, stage_id, kind, prompt, data, explanation, objective, source FROM hk_saga_items WHERE id = ANY($1)', [ids]);
    return new Map(rows.map((r) => [r.id, r]));
  }

  /**
   * Bắt đầu hoặc tiếp tục một phiên của chặng. Mỗi học sinh chỉ có một phiên đang mở cho mỗi chặng và mỗi loại: gọi lại (tải lại trang, thiết bị khác) nhận đúng phiên đó;
   * `restart` đóng phiên cũ (ghi là bỏ dở) rồi mở phiên mới.
   */
  async start(user: UserRow, stageId: number, kind: 'practice' | 'battle' | 'timeline', restart = false) {
    return this.db.tx(async (q) => {
      const { stage } = await this.openStage(q, user, stageId);
      const [p, [active]] = await Promise.all([
        this.lockProgress(q, user, stage.id),
        q<SessionRow>(`SELECT ${SESSION_COLS} FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = $3 AND status = 'active' FOR UPDATE`, [user.id, stage.id, kind]),
      ]);
      // phiên practice chỉ còn kiểu quiz tổng (v3): phiên Hội đồng quân sự kiểu cũ (v1, v2) đã xóa ở migration 112 theo yêu cầu người dùng
      if (active && !restart) return { ...(await this.view(q, user, active, stage)), resumed: true, events: [] };
      if (active) await q("UPDATE hk_saga_sessions SET status = 'abandoned', finished_at = now(), updated_at = now() WHERE id = $1", [active.id]);

      let state: Record<string, any>;
      let events: unknown[] = [];
      if (kind === 'practice') {
        const player = await this.game.fresh(q, user);
        const look: Record<string, any> = isObj(player.appearance) ? player.appearance : {};
        // 12/12/2026 (người dùng: bỏ 4 ô thẻ ở bước 2, thay bằng bài kiểm tra kiểu Moodle): bước 2 mở khi xong bước 1; vào bài kiểm tra lần đầu là xong phần học thẻ
        if (!p.lesson_done_at) {
          this.assertOrdered(stage.id, p, look);
          await this.finishLesson(q, user, stage, p);
          p.lesson_done_at = this.game.clock.now().toISOString();
        }
        const run = this.storyIn(look, stage.id);
        const used = await this.quizUsed(q, user.id, stage.id, run);
        if (used >= QUIZ_ATTEMPTS) {
          throw new ConflictException(p.practice_passed_at
            ? `Em đã làm đủ ${QUIZ_ATTEMPTS} lượt (lấy điểm cao nhất). Muốn làm thêm, em xem lại video ở Bước 1 và trả lời lại các câu hỏi nhé.`
            : `Em đã làm hết ${QUIZ_ATTEMPTS} lượt mà chưa qua bài. Em xem lại video ở Bước 1 và trả lời lại các câu hỏi để có thêm ${QUIZ_ATTEMPTS} lượt nhé.`);
        }
        await this.assertHearts(q, user);
        state = await this.newQuiz(q, stage) satisfies QuizState;
      } else if (kind === 'timeline') {
        // 12/12/2026: Xếp diễn biến nằm cuối video của bước 1, làm được ngay khi chặng mở; sai đủ 3 lần thì học lại rồi mới xếp lại
        const look: unknown = (await this.game.fresh(q, user)).appearance;
        if (this.storyIn(look, stage.id).relearn?.timeline) throw new ConflictException('Em sai 3 lần rồi. Xem lại câu chuyện và trả lời lại các câu hỏi rồi xếp lại nhé.');
        state = this.newTimeline(stage) satisfies TimelineState;
      } else {
        if (!stage.content.battle) throw new ConflictException('Chặng này không có trận đánh');
        // migration 118: trận chỉ có trên tranh (game 2D của bước 3) thì không có bản chơi theo lượt
        if (stage.content.battle.mode === 'topdown') throw new ConflictException('Trận của chặng này đánh trên tranh ở bước 3 · Vào trận đánh, không có bản chơi theo lượt.');
        if (!p.practice_passed_at) throw new ConflictException(`Em làm qua bài quiz tổng ở bước 2 (đúng từ ${QUIZ_PASS} câu) trước khi vào trận nhé.`);
        const made = stage.content.battle.mode === 'bachdang' ? createBachDang(stage.content.battle) : createTactics(stage.content.battle, p.practice_best);
        state = { v: 1, mode: stage.content.battle.mode, engine: made.state, knowledge: p.practice_best } satisfies BattleSessionState;
        events = made.events;
        await q('UPDATE hk_saga_progress SET battle_tries = battle_tries + 1, updated_at = now() WHERE user_id = $1 AND stage_id = $2', [user.id, stage.id]);
      }
      const row = (await q<SessionRow>(`INSERT INTO hk_saga_sessions (user_id, stage_id, kind, state) VALUES ($1, $2, $3, $4) RETURNING ${SESSION_COLS}`, [user.id, stage.id, kind, JSON.stringify(state)]))[0];
      return { ...(await this.view(q, user, row, stage)), resumed: false, events };
    });
  }

  /** Tim nối với vật phẩm "Hồi đầy tim" (07/12/2026): hết tim thì chưa mở được lượt quiz tổng mới; lượt đang làm dở vẫn làm tiếp được */
  private async assertHearts(q: Q, user: UserRow): Promise<void> {
    const h = await this.game.heartsInfo(q, user, await this.game.fresh(q, user));
    if (h.enabled && h.current <= 0) throw new ConflictException('Em hết tim rồi. Xem lại video ở Bước 1: mỗi câu hỏi trả lời đúng được 1 tim. Hoặc mua "Hồi đầy tim" ở Cửa hàng.');
  }

  /**
   * Trả lời đúng một câu hỏi trong video thì hồi tim. Từ 13/12/2026 đây là đường lấy lại tim miễn phí khi em hết tim ở quiz tổng (ô thẻ kiến thức của
   * bước 2 đã bỏ); tim không vượt tối đa nên trả lời lại khi còn đủ tim không được thêm. Ngày học vẫn tính khi em xem xong câu chuyện (`storyDone`),
   * không tính ở từng câu hỏi.
   */
  private async heartBack(q: Q, user: UserRow): Promise<{ hearts: Awaited<ReturnType<GameService['heartsInfo']>>; heart_gain: number }> {
    const gained = await this.game.gainHearts(q, user, (await this.game.cfg()).hearts.per_practice_correct);
    const hearts = await this.game.heartsInfo(q, user, await this.game.peek(q, user));
    return { hearts, heart_gain: hearts.enabled ? gained : 0 };
  }

  private async owned(q: Q, user: UserRow, sessionId: number, lock: boolean): Promise<SessionRow> {
    const row = (await q<SessionRow>(`SELECT ${SESSION_COLS} FROM hk_saga_sessions WHERE id = $1 AND user_id = $2${lock ? ' FOR UPDATE' : ''}`, [sessionId, user.id]))[0];
    // phiên của phần đã gỡ (khám phá 3D, ôn tập, trả lời câu hỏi 10 giây mỗi câu) không mở lại được
    if (!row || !['practice', 'battle', 'duel', 'timeline'].includes(row.kind) || (row.kind === 'practice' && (row.state as { v?: number }).v !== 3)) throw notFound('phiên chơi');
    return row;
  }

  async session(user: UserRow, sessionId: number) {
    const q = this.read;
    const row = await this.owned(q, user, sessionId, false);
    return this.view(q, user, row, row.stage_id ? await this.stage(q, row.stage_id) : null);
  }

  /** Trạng thái phiên gửi cho trình duyệt (không chứa đáp án) */
  private async view(q: Q, user: UserRow, row: SessionRow, stage: StageRow | null): Promise<Record<string, any>> {
    const head = { session_id: row.id, kind: row.kind, seq: row.seq, status: row.status, result: row.result, stage: stage ? { id: stage.id, title: stage.title, place: stage.place, date_label: stage.date_label, campaign_no: stage.campaign_no } : null };
    if (row.kind === 'practice') return this.quizView(q, user, row, stage!, head);
    if (row.kind === 'timeline') return this.timelineView(row, stage!, head);
    if (row.kind === 'duel') return this.duelView(q, user, row, head);
    const b = row.state as BattleSessionState;
    return { ...head, knowledge: b.knowledge, ...(b.mode === 'bachdang' ? publicBachDang(stage!.content.battle as BdScenario, b.engine as BdState) : publicTactics(stage!.content.battle as TacticsScenario, b.engine as TState)) };
  }

  /**
   * Một lệnh của người chơi trong phiên. Kiểm tra chủ sở hữu, mã lệnh (gửi lặp trả lại kết quả cũ), số thứ tự (lệnh lệch trạng thái bị từ chối),
   * rồi mới xử lý; trạng thái mới, nhật ký lệnh, tiến độ và phần thưởng được ghi trong cùng một giao dịch.
   */
  async act(user: UserRow, sessionId: number, body: { action_id: string; seq: number; action: Record<string, any> }) {
    if (!isObj(body.action) || typeof body.action.type !== 'string') throw new BadRequestException('Lệnh không hợp lệ');
    return this.db.tx(async (q) => {
      const row = await this.owned(q, user, sessionId, true);
      const [stage, [dup], p] = await Promise.all([
        row.stage_id ? this.stage(q, row.stage_id) : null,
        q<{ outcome: Record<string, any> }>('SELECT outcome FROM hk_saga_actions WHERE session_id = $1 AND action_id = $2', [row.id, body.action_id]),
        row.stage_id ? this.lockProgress(q, user, row.stage_id) : undefined,
      ]);
      // gửi lặp (bấm hai lần, mạng chập chờn, kết nối lại): trả kết quả đã lưu kèm trạng thái hiện tại, không xử lý và không thưởng lần hai
      if (dup) return { ...dup.outcome, view: await this.view(q, user, row, stage), replayed: true };
      if (row.status !== 'active') throw new ConflictException('Phiên chơi này đã kết thúc');
      if (body.seq !== row.seq) throw new ConflictException('Trạng thái phiên đã thay đổi (có thể em đang chơi ở một thẻ khác). Tải lại để tiếp tục.');

      let outcome: Record<string, any>;
      let finished: Record<string, any> | null = null;
      if (row.kind === 'practice') ({ outcome, finished } = await this.actQuiz(q, user, row, stage!, p!, body.action));
      else if (row.kind === 'timeline') ({ outcome, finished } = await this.actTimeline(q, user, row, stage!, p!, body.action));
      else if (row.kind === 'duel') ({ outcome, finished } = await this.actDuel(q, user, row, body.action));
      else ({ outcome, finished } = await this.actBattle(q, user, row, stage!, p!, body.action));

      row.seq += 1;
      if (finished) { row.status = 'done'; row.result = finished; }
      const save = () => q(`UPDATE hk_saga_sessions SET state = $2, seq = $3, status = $4, result = $5, updated_at = now(), finished_at = CASE WHEN $4 = 'done' THEN now() ELSE finished_at END WHERE id = $1`,
        [row.id, JSON.stringify(row.state), row.seq, row.status, row.result ? JSON.stringify(row.result) : null]);
      const ended = stage && finished ? stage : null;
      if (ended) await save(); // xét hoàn thành chặng sau khi phiên đã ghi là xong
      const saved = { seq: row.seq, outcome, finished, completion: ended ? await this.maybeComplete(q, user, ended) : null };
      const [, , view] = await Promise.all([
        ended ? null : save(),
        q('INSERT INTO hk_saga_actions (session_id, seq, user_id, action_id, action, outcome) VALUES ($1, $2, $3, $4, $5, $6)', [row.id, row.seq, user.id, body.action_id, JSON.stringify(body.action), JSON.stringify(saved)]),
        this.view(q, user, row, stage),
      ]);
      return { ...saved, view, replayed: false };
    });
  }

  // ------------------------------------------------------------------ trả lời câu hỏi
  private async recordAnswer(q: Q, user: UserRow, item: ItemRow & { stage_id: number }, sessionId: number, mode: 'practice' | 'duel', correct: boolean): Promise<void> {
    // câu tự sinh từ thẻ kiến thức (mã âm) không có dòng trong hk_saga_items nên không ghi bảng trả lời, chỉ tính nhiệm vụ câu đúng
    if (item.id > 0) await q('INSERT INTO hk_saga_answers (user_id, item_id, stage_id, session_id, mode, correct) VALUES ($1, $2, $3, $4, $5, $6)', [user.id, item.id, item.stage_id, sessionId, mode, correct]);
    await this.game.markStudy(q, user);
    if (correct) await this.game.onCorrectAnswer(q, user);
    else if (mode === 'practice') await this.game.loseHeart(q, user); // quiz tổng: sai một câu mất một tim; Thách đấu không mất tim
  }

  /** Giải thích và nguồn của một câu, chỉ gửi sau khi học sinh đã trả lời */
  private async explain(q: Q, item: ItemRow & { stage_id: number }): Promise<Record<string, unknown>> {
    const row = (await q<{ title: string; src: Record<string, any> | null; obj: Record<string, any> | null }>(
      `SELECT s.title, (SELECT x FROM jsonb_array_elements(s.content->'sources') x WHERE x->>'key' = $2 LIMIT 1) AS src,
              (SELECT x FROM jsonb_array_elements(s.content->'objectives') x WHERE x->>'id' = $3 LIMIT 1) AS obj
       FROM hk_saga_stages s WHERE s.id = $1`, [item.stage_id, item.source, item.objective]))[0];
    return { explanation: item.explanation, source: row?.src ?? null, objective_text: row?.obj?.text ?? null, stage_title: row?.title ?? null };
  }

  /** Câu hỏi của một ô: câu trong kho của chặng, hoặc câu điền chỗ trống của thẻ kiến thức (mã âm, không có dòng trong hk_saga_items) */
  private async slotItem(q: Q, stageId: number, slot: SlotState & { gen?: CardQuiz | null }): Promise<ItemRow & { stage_id: number }> {
    if (slot.gen) {
      const g = slot.gen;
      return { id: slot.item_id, stage_id: stageId, kind: 'quiz', prompt: g.prompt, data: { options: g.options, correct: g.correct }, explanation: g.explanation, objective: g.objective, source: g.source } as ItemRow & { stage_id: number };
    }
    const item = (await this.items(q, [slot.item_id])).get(slot.item_id);
    if (!item) throw notFound('câu hỏi');
    return item;
  }

  private councilTimer(slot: CouncilSlot | undefined): { limit_s: number; left_ms: number } | null {
    if (!slot || slot.served_at === null) return null;
    return { limit_s: slot.limit_s, left_ms: Math.max(0, slot.limit_s * 1000 - (this.game.clock.now().getTime() - slot.served_at)) };
  }

  /** Em đọc đề xong: đồng hồ 10 giây chạy từ đây (đọc đề và đọc lời giải thích câu trước không bị trừ giờ) */
  private serve(slot: CouncilSlot) {
    slot.served_at ??= this.game.clock.now().getTime();
    return { ready: true, item_id: slot.item_id, timer: this.councilTimer(slot) };
  }

  /** Câu gửi cho học sinh (không có đáp án), kèm số giây đọc đề */
  private timedView(item: ItemRow, slot: CouncilSlot): Record<string, unknown> {
    const view = publicItem(item, slot);
    return { ...view, read_s: readSeconds(view), limit_s: slot.limit_s, score: slot.done ? slot.score : null, points: slot.points ?? null, timeout: Boolean(slot.timeout), generated: Boolean(slot.gen) };
  }

  /** Chấm một câu có giờ: đúng được 100 điểm, thêm 10 điểm cho mỗi giây còn lại */
  private gradeTimed(item: ItemRow, slot: CouncilSlot, action: Record<string, any>) {
    const now = this.game.clock.now().getTime();
    const elapsed = now - (slot.served_at ?? slot.opened_at ?? now);
    // trình duyệt báo hết giờ (`timeout`) khi đồng hồ về 0: tính là hết giờ ngay, không chờ hết thời gian dự phòng mạng
    const late = action.timeout === true || elapsed > slot.limit_s * 1000 + COUNCIL_GRACE_MS + (slot.served_at === null ? READ_MAX_MS : 0);
    const graded = gradeItem(item, slot, late ? {} : action.answer);
    const left = Math.max(0, Math.floor((slot.limit_s * 1000 - elapsed) / 1000));
    return { graded, late, points: graded.score >= 1 ? 100 + 10 * Math.min(left, slot.limit_s) : 0 };
  }

  // ------------------------------------------------------------------ bước 2: quiz tổng 15 phút (09/12/2026)
  /** Bài quiz tổng: câu của chặng (theo thứ tự trong kho) xen với câu điền chỗ trống của từng thẻ kiến thức */
  private async newQuiz(q: Q, stage: StageRow): Promise<QuizState> {
    const rows = await q<ItemRow>("SELECT id, kind, prompt, data, explanation, objective, source FROM hk_saga_items WHERE stage_id = $1 AND is_active AND usage IN ('practice', 'both') ORDER BY position", [stage.id]);
    const own: QuizSlot[] = rows.map((r) => ({ ...newSlot(r, randomInt(2 ** 30)), key: `i:${r.id}` }));
    const fills: QuizSlot[] = cardQuizzes(stage.content).map((g, i) => ({ item_id: -(i + 1), kind: 'quiz' as const, seed: randomInt(2 ** 30), done: false, score: 0, key: `g:${g.key}`, gen: g }));
    const slots: QuizSlot[] = [];
    for (let i = 0; i < Math.max(own.length, fills.length); i += 1) { if (own[i]) slots.push(own[i]); if (fills[i]) slots.push(fills[i]); }
    if (!slots.length) throw new ConflictException('Chặng này chưa có câu hỏi');
    return { v: 3, slots, started_at: this.game.clock.now().getTime(), limit_ms: QUIZ_LIMIT_MS };
  }

  /** Số lượt bài kiểm tra em đã nộp trong 3 lượt hiện tại (từ lần học lại gần nhất, `qw`) */
  private async quizUsed(q: Q, userId: number, stageId: number, run: StoryRun): Promise<number> {
    const [row] = await q<{ n: number }>(
      `SELECT count(*)::int AS n FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'practice' AND status = 'done' AND state->>'v' = '3'
         AND ($3::timestamptz IS NULL OR finished_at > $3::timestamptz)`, [userId, stageId, run.qw ?? null]);
    return row?.n ?? 0;
  }

  private quizTimer(st: QuizState): { limit_s: number; left_ms: number } {
    return { limit_s: Math.round(st.limit_ms / 1000), left_ms: Math.max(0, st.started_at + st.limit_ms - this.game.clock.now().getTime()) };
  }

  private async quizView(q: Q, user: UserRow, row: SessionRow, stage: StageRow, head: Record<string, unknown>): Promise<Record<string, any>> {
    const st = row.state as QuizState;
    const index = st.slots.findIndex((s) => !s.done);
    const right = st.slots.filter((s) => s.done && s.score >= 1).length;
    const answered = st.slots.filter((s) => s.done).length;
    const [hearts, ...items] = await Promise.all([
      this.game.peek(q, user).then((p) => this.game.heartsInfo(q, user, p)),
      ...st.slots.map(async (slot) => {
        const item = await this.slotItem(q, stage.id, slot);
        // câu đã chấm: em chọn gì, đáp án đúng và lời giải (giống lúc em vừa trả lời) để xem lại trong bài làm và sau khi nộp
        // câu để trống (nộp bài khi chưa trả lời): vẫn ghi đáp án đúng, giống trang xem lại của Moodle
        const review = slot.done && !slot.blank ? { ...(slot.detail ?? {}), ...this.explainLocal(stage, item) } : slot.done ? { ...solutionOf(item), ...this.explainLocal(stage, item) } : null;
        return { ...publicItem(item, slot), score: slot.done ? slot.score : null, points: slot.points ?? null, timeout: Boolean(slot.timeout), blank: Boolean(slot.blank), generated: Boolean(slot.gen), read_s: 0, limit_s: 0, review,
          draft: slot.done ? null : slot.draft ?? null,
          // 13/12/2026 (trang "Xem lại" như Moodle): câu đã chấm gửi kèm câu trả lời em đã nộp (thứ tự em xếp, cặp em ghép) để so với đáp án
          ...(slot.done && !slot.blank && slot.draft != null ? { answer: slot.draft } : {}) };
      }),
    ]);
    return {
      ...head, mode: 'quiz', total: st.slots.length, pass: Math.min(QUIZ_PASS, st.slots.length), right, answered, wrong: answered - right, points: st.slots.reduce((n, s) => n + (s.points ?? 0), 0),
      index: index < 0 ? st.slots.length : index, items, timer: row.status === 'active' ? this.quizTimer(st) : null, bag: {}, hearts,
      started_at: Number.isFinite(st.started_at) ? new Date(st.started_at).toISOString() : row.started_at,
    };
  }

  /**
   * Một lệnh của bài quiz tổng: trả lời câu đang hiện (mỗi câu một lần; lật thẻ ghép cặp gửi từng cặp), dùng gợi ý, hoặc báo hết giờ.
   * Hết 15 phút (cộng thời gian Đồng Hồ Cát) thì máy chủ chấm các câu còn lại là chưa làm và kết thúc bài, kể cả khi trình duyệt không báo.
   */
  private async actQuiz(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>) {
    const st = row.state as QuizState;
    const now = this.game.clock.now().getTime();
    const over = now > st.started_at + st.limit_ms + QUIZ_GRACE_MS;
    if (action.type === 'timeout') {
      if (now < st.started_at + st.limit_ms - QUIZ_GRACE_MS) throw new ConflictException('Bài quiz vẫn còn thời gian, em làm tiếp nhé.');
      return { outcome: { timeout: true }, finished: await this.finishQuiz(q, user, row.id, stage, p, st, true) };
    }
    if (over) return { outcome: { timeout: true }, finished: await this.finishQuiz(q, user, row.id, stage, p, st, true) };
    // 12/12/2026 (bài làm kiểu Moodle): "Nộp bài và kết thúc" khi còn giờ – câu để trống tính là sai
    if (action.type === 'submit') return { outcome: { submitted: true }, finished: await this.finishQuiz(q, user, row.id, stage, p, st, false) };
    // 12/12/2026 lần 3 (mọi câu trên một trang): em chọn / đổi câu trả lời thì chỉ lưu nháp, chưa chấm, chưa mất tim – nộp bài mới chấm
    if (action.type === 'save') {
      const slot = st.slots.find((s) => !s.done && s.item_id === Number(action.item_id));
      if (!slot) throw new BadRequestException(st.slots.some((s) => s.item_id === Number(action.item_id)) ? 'Câu này đã chấm rồi' : 'Hãy trả lời một câu của bài');
      slot.draft = draftOf(slot, action.answer);
      return { outcome: { saved: true, item_id: slot.item_id, draft: slot.draft, answered: st.slots.filter((s) => s.done || s.draft).length }, finished: null };
    }
    // em đi lại giữa các câu bằng bảng số câu: trả lời câu nào chưa làm cũng được
    const slot = st.slots.find((s) => !s.done && s.item_id === Number(action.item_id));
    if (!slot) throw new BadRequestException(st.slots.some((s) => s.item_id === Number(action.item_id)) ? 'Câu này em đã trả lời rồi' : 'Hãy trả lời một câu của bài');
    const item = await this.slotItem(q, stage.id, slot);
    if (action.type === 'booster') {
      const outcome = await this.applySessionBooster(q, user, slot, item, String(action.booster ?? ''), () => {
        st.limit_ms += QUIZ_ADD_MS;
        return { added_s: QUIZ_ADD_MS / 1000, timer: this.quizTimer(st) };
      });
      return { outcome, finished: null };
    }
    if (action.type !== 'answer') throw new BadRequestException('Bước này chỉ nhận câu trả lời');
    const graded = gradeItem(item, slot, action.answer);
    // lật thẻ ghép cặp chưa xong: chỉ báo cặp vừa lật đúng hay sai
    if (!graded.done) return { outcome: { item_id: item.id, ...graded }, finished: null };
    const correct = graded.score >= 1;
    slot.points = correct ? 100 : graded.score > 0 ? 50 : 0;
    slot.detail = graded.detail;
    const [why] = await Promise.all([this.explain(q, item), this.recordAnswer(q, user, item, row.id, 'practice', correct)]);
    const right = st.slots.filter((s) => s.done && s.score >= 1).length;
    const outcome = { item_id: item.id, ...graded, correct, points: slot.points, right, total: st.slots.length, ...why };
    // 12/12/2026 (người dùng chọn "Tóm tắt rồi mới nộp", ảnh Summary of attempt của Moodle): trả lời hết câu thì bài chưa tự nộp –
    // em xem trang Tóm tắt bài làm rồi bấm "Nộp bài và kết thúc" (lệnh submit); hết giờ thì máy chủ vẫn tự nộp như trước
    return { outcome, finished: null };
  }

  /**
   * Chấm xong bài quiz tổng: câu em đã chọn (nháp, 12/12/2026 lần 3) được chấm lúc nộp; câu chưa chọn tính là sai; đúng từ QUIZ_PASS câu là qua;
   * nộp sớm được thưởng điểm theo thời gian còn lại. Dùng hết 3 lượt thì em học lại bước 1 để có thêm lượt.
   */
  private async finishQuiz(q: Q, user: UserRow, sessionId: number, stage: StageRow, p: ProgressRow, st: QuizState, timedOut: boolean) {
    const drafted = st.slots.filter((s) => !s.done && s.draft);
    if (drafted.length) {
      const bank = await this.items(q, drafted.filter((s) => !s.gen).map((s) => s.item_id));
      const graded: Array<{ item: ItemRow & { stage_id: number }; correct: boolean }> = [];
      for (const s of drafted) {
        const item = s.gen ? await this.slotItem(q, stage.id, s) : bank.get(s.item_id);
        if (!item) continue;
        const g = s.kind === 'pairs' && isObj(s.draft) && isObj(s.draft.map) ? gradePairsMap(item, s, s.draft.map as Record<string, string>) : gradeItem(item, s, s.draft);
        if (!g.done) continue;
        s.points = g.score >= 1 ? 100 : g.score > 0 ? 50 : 0;
        s.detail = g.detail;
        graded.push({ item, correct: g.score >= 1 });
      }
      for (const g of graded) await this.recordAnswer(q, user, g.item, sessionId, 'practice', g.correct);
    }
    const blank = st.slots.filter((s) => !s.done).length;
    for (const s of st.slots) if (!s.done) { s.done = true; s.score = 0; s.points = 0; s.blank = true; s.timeout = timedOut; }
    const total = st.slots.length;
    const right = st.slots.filter((s) => s.score >= 1).length;
    const pass = Math.min(QUIZ_PASS, total);
    const passed = right >= pass;
    const accuracy = Math.round((right / Math.max(1, total)) * 100);
    const leftS = Math.floor(this.quizTimer(st).left_ms / 1000);
    const bonus = passed && !timedOut ? Math.round(leftS / 3) : 0;
    const points = st.slots.reduce((n, s) => n + (s.points ?? 0), 0) + bonus;
    const firstPass = passed && !p.practice_passed_at;
    await q(`UPDATE hk_saga_progress SET practice_best = CASE WHEN $4 THEN GREATEST(practice_best, $3) ELSE practice_best END, practice_tries = practice_tries + 1,
               practice_passed_at = COALESCE(practice_passed_at, CASE WHEN $4 THEN now() END), updated_at = now() WHERE user_id = $1 AND stage_id = $2`, [user.id, stage.id, accuracy, passed]);
    let xp = 0;
    const mult = await this.xpMultiplier(q, user.id);
    if (firstPass && (await this.game.awardXp(q, user, XP.practice * mult, 'practice', `hq:practice:${stage.id}`))) xp = XP.practice * mult;
    if (passed && accuracy === 100) await this.game.bumpQuests(q, user, 'perfect_quizzes', 1);
    // túi gợi ý câu cá dùng cho một lượt: qua bài thì bỏ phần còn thừa (nghe kể chuyện lại để câu túi mới)
    // đây là lượt thứ mấy trong 3 lượt hiện tại (phiên này chưa ghi "xong" nên cộng 1); hết lượt thì phải học lại mới có thêm 3 lượt
    const player = await this.game.fresh(q, user);
    const look: Record<string, any> = isObj(player.appearance) ? player.appearance : {};
    const run = this.storyIn(look, stage.id);
    const used = (await this.quizUsed(q, user.id, stage.id, run)) + 1;
    if (used >= QUIZ_ATTEMPTS && this.checksOf(stage.content).length && !run.relearn?.quiz) {
      run.relearn = { ...(run.relearn ?? {}), quiz: true };
      run.r = run.r ?? {};
      await this.saveStory(q, user, look, stage.id, run);
    }
    await logEvent(null, user, 'attempt_finish', 'saga_stage', stage.id, null, { percent: accuracy, passed, right, total, points, timeout: timedOut, attempt: used }, null, q);
    return {
      mode: 'quiz', passed, right, answered: total - blank, blank, wrong: total - right, total, pass, percent: accuracy, accuracy, points, bonus, timeout: timedOut,
      stars: passed ? councilStars(accuracy) : 0, best: passed ? Math.max(p.practice_best, accuracy) : p.practice_best, first_pass: firstPass, xp, pass_percent: null,
      attempt: used, attempts_allowed: QUIZ_ATTEMPTS,
    };
  }

  // ------------------------------------------------------------------ bước 3: Xếp diễn biến (09/12/2026)
  private timelineOf(c: StageContent): TimelineEvent[] {
    return (Array.isArray(c.timeline) ? c.timeline : []).filter((e) => isObj(e) && typeof e.id === 'string' && typeof e.text === 'string');
  }

  private newTimeline(stage: StageRow): TimelineState {
    const events = this.timelineOf(stage.content);
    if (events.length < 3) throw new ConflictException('Chặng này chưa có trò Xếp diễn biến');
    const order = events.map((e) => e.id);
    let deck = [...order];
    // xáo cho tới khi không trùng thứ tự đúng ở quá nửa số ô
    for (let guard = 0; guard < 20; guard += 1) {
      for (let i = deck.length - 1; i > 0; i -= 1) { const j = randomInt(i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      if (deck.filter((id, i) => order[i] === id).length <= Math.floor(order.length / 3)) break;
    }
    if (deck.every((id, i) => order[i] === id)) deck = [...deck.slice(1), deck[0]];
    return { v: 1, order, deck, locked: order.map(() => null), mistakes: 0, checks: 0 };
  }

  private timelineView(row: SessionRow, stage: StageRow, head: Record<string, unknown>): Record<string, any> {
    const st = row.state as TimelineState;
    const events = new Map(this.timelineOf(stage.content).map((e) => [e.id, e]));
    return {
      ...head, mode: 'timeline', total: st.order.length, mistakes: st.mistakes, checks: st.checks,
      items: st.deck.map((id) => ({ id, text: events.get(id)?.text ?? '' })),
      // ô đã đặt đúng: kèm mốc thời gian; ô chưa đặt: null (không lộ thứ tự)
      locked: st.locked.map((id) => (id ? { id, when: events.get(id)?.when ?? null } : null)),
    };
  }

  /**
   * Em kéo các sự kiện vào các ô của dòng thời gian rồi bấm Kiểm tra (`placement[i]` = mã sự kiện ở ô i). Ô đặt đúng được khóa lại và hiện mốc thời gian;
   * mỗi sự kiện đặt sai là một lỗi và quay về khay. Đủ mọi ô thì xong: 3 sao khi không sai lần nào, 2 sao khi sai tối đa 2 lần.
   */
  private async actTimeline(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>) {
    const st = row.state as TimelineState;
    if (action.type !== 'check' || !Array.isArray(action.placement) || action.placement.length !== st.order.length) throw new BadRequestException('Em đặt các sự kiện vào dòng thời gian rồi bấm Kiểm tra nhé.');
    const placement: Array<string | null> = action.placement.map((x: unknown) => (typeof x === 'string' ? x : null));
    const open = st.locked.map((id, i) => (id ? -1 : i)).filter((i) => i >= 0);
    const used = open.map((i) => placement[i]);
    const free = new Set(st.order.filter((id) => !st.locked.includes(id)));
    if (used.some((id) => !id || !free.has(id)) || new Set(used).size !== used.length) throw new BadRequestException('Em đặt mỗi sự kiện vào một ô trống của dòng thời gian rồi bấm Kiểm tra nhé.');
    const right: number[] = [], wrong: number[] = [];
    for (const i of open) {
      if (placement[i] === st.order[i]) { st.locked[i] = st.order[i]; right.push(i); } else wrong.push(i);
    }
    st.mistakes += wrong.length;
    st.checks += 1;
    const events = new Map(this.timelineOf(stage.content).map((e) => [e.id, e]));
    const outcome = { right, wrong, mistakes: st.mistakes, max_mistakes: TIMELINE_MAX_MISTAKES, placed: right.map((i) => ({ slot: i, id: st.order[i], when: events.get(st.order[i])?.when ?? null })) };
    const n = st.order.length;
    // 12/12/2026 (người dùng: "chỉ cho phép sai 3 lần thui. Sai đúng 3 lần thì học lại"): tới lỗi thứ 3 thì lượt này dừng, không có điểm;
    // em xem lại câu chuyện và trả lời lại các câu hỏi xen giữa rồi mới được xếp lượt mới
    if (st.mistakes >= TIMELINE_MAX_MISTAKES) {
      const checks = this.checksOf(stage.content);
      if (checks.length) {
        const player = await this.game.fresh(q, user);
        const look: Record<string, any> = isObj(player.appearance) ? player.appearance : {};
        const run = this.storyIn(look, stage.id);
        run.relearn = { ...(run.relearn ?? {}), timeline: true };
        run.r = {};
        await this.saveStory(q, user, look, stage.id, run);
      }
      await q('UPDATE hk_saga_progress SET timeline_tries = timeline_tries + 1, updated_at = now() WHERE user_id = $1 AND stage_id = $2', [user.id, stage.id]);
      await logEvent(null, user, 'timeline_fail', 'saga_stage', stage.id, null, { mistakes: st.mistakes, checks: st.checks }, null, q);
      return { outcome, finished: { mode: 'timeline', failed: true, stars: 0, accuracy: 0, mistakes: st.mistakes, checks: st.checks, total: n, points: 0, first: false, xp: 0, best: p.timeline_best, max_mistakes: TIMELINE_MAX_MISTAKES } };
    }
    if (st.locked.some((id) => !id)) return { outcome, finished: null };
    const stars = st.mistakes === 0 ? 3 : 2;
    const accuracy = Math.round((n / (n + st.mistakes)) * 100);
    const points = Math.max(n * 20, n * 100 - st.mistakes * 20);
    const first = !p.timeline_passed_at;
    await q(`UPDATE hk_saga_progress SET timeline_best = GREATEST(timeline_best, $3), timeline_tries = timeline_tries + 1, timeline_passed_at = COALESCE(timeline_passed_at, now()), updated_at = now()
             WHERE user_id = $1 AND stage_id = $2`, [user.id, stage.id, accuracy]);
    await this.game.markStudy(q, user);
    const xp = first && (await this.game.awardXp(q, user, XP.timeline, 'practice', `hq:timeline:${stage.id}`)) ? XP.timeline : 0;
    await logEvent(null, user, 'timeline_finish', 'saga_stage', stage.id, null, { mistakes: st.mistakes, checks: st.checks, stars, accuracy }, null, q);
    return { outcome, finished: { mode: 'timeline', stars, accuracy, mistakes: st.mistakes, checks: st.checks, total: n, points, first, xp, best: Math.max(p.timeline_best, accuracy) } };
  }

  // ------------------------------------------------------------------ trận đánh
  private async actBattle(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>) {
    const b = row.state as BattleSessionState;
    const scn = stage.content.battle as TacticsScenario | BdScenario;
    const events = b.mode === 'bachdang' ? applyBachDang(scn as BdScenario, b.engine as BdState, action as any) : applyTactics(scn as TacticsScenario, b.engine as TState, action as any);
    if ((b.engine as { status: string }).status === 'active') return { outcome: { events }, finished: null };
    const r = b.mode === 'bachdang' ? bachDangResult(scn as BdScenario, b.engine as BdState) : tacticsResult(scn as TacticsScenario, b.engine as TState);
    const firstWin = r.won && !p.battle_won_at;
    if (r.won) {
      await q(`UPDATE hk_saga_progress SET battle_won_at = COALESCE(battle_won_at, now()), battle_best = GREATEST(battle_best, $3), battle_stars = GREATEST(battle_stars, $4), updated_at = now()
               WHERE user_id = $1 AND stage_id = $2`, [user.id, stage.id, r.score, r.stars]);
      await this.game.bumpQuests(q, user, 'battles_completed', 1);
    }
    let xp = 0;
    if (firstWin && (await this.game.awardXp(q, user, XP.battle, 'battle', `hq:battle:${stage.id}`))) xp = XP.battle;
    await logEvent(null, user, 'battle_finish', 'saga_stage', stage.id, null, { won: r.won, stars: r.stars, score: r.score }, null, q);
    return { outcome: { events }, finished: { ...r, first_win: firstWin, xp, best: Math.max(p.battle_best, r.won ? r.score : 0), text: r.won ? scn.win_text : scn.lose_text } };
  }

  // ------------------------------------------------------------------ hoàn thành chặng và phần thưởng
  /**
   * Chặng hoàn thành khi đã học đủ thẻ, qua bài quiz tổng và (nếu có) thắng trận. Xếp diễn biến (cuối video của bước 1 từ 12/12/2026) không còn là điều kiện riêng.
   * Phần thưởng chỉ trao ở lần hoàn thành đầu tiên; điểm và vàng còn được sổ cái chặn trùng theo khóa `hq:stage:<id>`.
   */
  private async maybeComplete(q: Q, user: UserRow, stage: StageRow): Promise<Record<string, any> | null> {
    const p = (await q<ProgressRow>('SELECT * FROM hk_saga_progress WHERE user_id = $1 AND stage_id = $2 FOR UPDATE', [user.id, stage.id]))[0];
    if (!p?.lesson_done_at || !p.practice_passed_at || (stage.content.battle && !p.battle_won_at)) return null;
    const stars = councilStars(p.practice_best);
    const first = !p.completed_at;
    await q('UPDATE hk_saga_progress SET completed_at = COALESCE(completed_at, now()), stars = GREATEST(stars, $3), updated_at = now() WHERE user_id = $1 AND stage_id = $2', [user.id, stage.id, stars]);
    const rewards: Record<string, any> = { xp: 0, gold: 0, card: null, bonus_card: null, badge: null };
    if (first) {
      if (await this.game.awardXp(q, user, stage.reward_xp, 'node', `hq:stage:${stage.id}`)) rewards.xp = stage.reward_xp;
      if (await this.game.addGold(q, user, stage.reward_gold, 'node', `hq:stage:${stage.id}`)) rewards.gold = stage.reward_gold;
      // thẻ chính của chặng và thẻ tặng thêm (Ngô Quyền ở chặng Bạch Đằng, migration 105)
      const got = await q<Record<string, any>>(
        `WITH got AS (INSERT INTO hk_saga_user_cards (user_id, card_code, stage_id) SELECT $1, c.code, $2 FROM hk_saga_cards c WHERE c.code = $3 OR c.bonus_stage = $4 ON CONFLICT DO NOTHING RETURNING card_code)
         SELECT c.code, c.name, c.title, c.rarity, c.portrait, c.role_text FROM hk_saga_cards c JOIN got ON got.card_code = c.code`, [user.id, stage.id, stage.card_code, stage.code]);
      rewards.card = got.find((c) => c.code === stage.card_code) ?? null;
      rewards.bonus_card = got.find((c) => c.code !== stage.card_code) ?? null;
      if (stage.badge_code) {
        const badge = (await q<{ id: number; name: string; icon: string; color: string }>("SELECT id, name, icon, color FROM hk_badges WHERE code = $1 AND is_active AND scope = 'system'", [stage.badge_code]))[0];
        if (badge && (await this.game.awardBadge(q, user, badge, null))) rewards.badge = { code: stage.badge_code, name: badge.name, icon: badge.icon, color: badge.color };
      }
      await this.game.bumpQuests(q, user, 'nodes_completed', 1);
      await logEvent(null, user, 'node_complete', 'saga_stage', stage.id, null, { stars }, null, q);
    }
    const all = await this.stages(q);
    const next = all.find((s) => s.unlock_after === stage.code) ?? null;
    const progress = await this.progressMap(q, user.id);
    const inCampaign = all.filter((s) => s.campaign_no === stage.campaign_no);
    return {
      first, stars: Math.max(stars, p.stars), knowledge_percent: p.practice_best, battle: stage.content.battle ? { stars: p.battle_stars, score: p.battle_best } : null, rewards,
      next: next && !progress.get(next.id)?.completed_at ? { id: next.id, title: next.title, campaign_no: next.campaign_no } : null,
      campaign_done: inCampaign.every((s) => progress.get(s.id)?.completed_at),
    };
  }

  /** Lời giải, nguồn và mục tiêu của một câu lấy từ nội dung chặng đã nạp (không hỏi lại cơ sở dữ liệu) */
  private explainLocal(stage: StageRow, item: ItemRow): Record<string, unknown> {
    const sources = Array.isArray(stage.content.sources) ? stage.content.sources : [];
    return {
      explanation: item.explanation, source: sources.find((x) => x.key === item.source) ?? null,
      objective_text: stage.content.objectives.find((o) => o.id === item.objective)?.text ?? null, stage_title: stage.title,
    };
  }

  /**
   * Kết quả của chặng (12/12/2026, người dùng: "quá sơ sài, chưa nêu rõ là học được gì yếu gì, tổng điểm tính sao, phần trăm tính sao ... có AI phân tích,
   * có biểu đồ, học được gì khi đã làm qua bước 1 đến 3"): điểm và cách tính từng phần (câu hỏi trong video, Xếp diễn biến, quiz tổng, trận đánh), mức nắm
   * từng mục tiêu bài học theo lượt quiz tổng tốt nhất, điểm mạnh / phần cần ôn / việc nên làm (luật cố định; lời nhận xét của AI ở `analysis`).
   * Em đủ điều kiện mà chưa ghi hoàn thành (làm theo luật 5 bước cũ, thiếu Xếp diễn biến) thì mở trang này là hoàn thành và nhận thưởng (`completion`).
   */
  async summary(user: UserRow, stageId: number) {
    const q = this.read;
    let completion: Record<string, any> | null = null;
    if (!(await this.progressMap(q, user.id)).get(stageId)?.completed_at) {
      completion = await this.db.tx(async (t) => this.maybeComplete(t, user, (await this.openStage(t, user, stageId)).stage));
      if (!completion) throw new ConflictException('Em chưa hoàn thành chặng này');
    }
    const [stage, all, progress, [player], [quizBest], [tlBest], [quizV3], bank] = await Promise.all([
      this.stage(q, stageId), this.stages(q), this.progressMap(q, user.id), q<{ appearance: unknown }>('SELECT appearance FROM hk_players WHERE user_id = $1', [user.id]),
      // lượt quiz tổng qua bài có phần trăm cao nhất (bằng nhau thì nhiều điểm hơn, rồi lượt mới hơn) và lượt Xếp diễn biến nhiều điểm nhất
      q<{ state: Record<string, any>; result: Record<string, any> }>(
        `SELECT state, result FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'practice' AND status = 'done' AND result->>'passed' = 'true'
         ORDER BY (result->>'percent')::numeric DESC NULLS LAST, (result->>'points')::numeric DESC NULLS LAST, id DESC LIMIT 1`, [user.id, stageId]),
      q<{ result: Record<string, any> }>(
        `SELECT result FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'timeline' AND status = 'done' AND coalesce(result->>'failed', 'false') <> 'true'
         ORDER BY (result->>'points')::numeric DESC NULLS LAST, id DESC LIMIT 1`, [user.id, stageId]),
      // lượt quiz tổng (từng câu có mục tiêu) có phần trăm cao nhất kể cả lượt chưa qua – dùng cho mức nắm từng mục tiêu khi em chưa có lượt qua bài
      // (em qua bước này bằng Hội đồng quân sự cũ: lượt cũ đã xóa ở migration 112, trang kết quả không còn phần quiz, sao và phần trăm giữ ở hk_saga_progress)
      q<{ state: Record<string, any> }>(
        `SELECT state FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'practice' AND status = 'done' AND state->>'v' = '3'
         ORDER BY (result->>'percent')::numeric DESC NULLS LAST, id DESC LIMIT 1`, [user.id, stageId]),
      q<{ id: number; kind: ItemKind; prompt: string; objective: string }>('SELECT id, kind, prompt, objective FROM hk_saga_items WHERE stage_id = $1', [stageId]),
    ]);
    const p = progress.get(stage.id)!;
    const next = all.find((s) => s.unlock_after === stage.code) ?? null;
    const short = (t: string, n = 110) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

    // bước 1: câu hỏi trong video / bài đọc – đúng ngay lần đầu 100 điểm, đúng sau khi nghe lại 50 điểm
    const checks = this.checksOf(stage.content);
    const run = this.storyIn(player?.appearance, stage.id);
    const videoItems = checks.map((c) => {
      const a = run.a[c.id];
      return { id: c.id, page: c.page, prompt: short(c.prompt), ok: Boolean(a?.ok), first: Boolean(a?.f), tries: a ? a.x.length + (a.ok ? 1 : 0) : 0 };
    });
    const video = checks.length ? {
      total: checks.length, first_right: videoItems.filter((i) => i.first).length, right: videoItems.filter((i) => i.ok).length, done: Boolean(run.done),
      points: videoItems.reduce((n, i) => n + (i.ok ? (i.first ? 100 : 50) : 0), 0), items: videoItems,
    } : null;

    // bước 1: Xếp diễn biến cuối video
    const tl = tlBest?.result ?? null;
    const events = this.timelineOf(stage.content).length;
    const timeline = tl ? {
      total: num0(tl.total) || events, mistakes: num0(tl.mistakes), stars: num0(tl.stars), accuracy: num0(tl.accuracy), points: num0(tl.points), best: p.timeline_best, tries: p.timeline_tries,
    } : null;

    // bước 2: lượt quiz tổng tốt nhất, từng câu (14/12/2026: thẻ kiến thức không còn ấn vàng / ấn son)
    const byId = new Map(bank.map((b) => [b.id, b]));
    const slots: QuizSlot[] = quizBest && (quizBest.state as { v?: number }).v === 3 ? (quizBest.state as QuizState).slots : quizV3 ? (quizV3.state as QuizState).slots ?? [] : [];
    const quizItems = slots.map((sl, i) => {
      const it = sl.gen ? { prompt: sl.gen.prompt, objective: sl.gen.objective, kind: 'quiz' as ItemKind } : byId.get(sl.item_id);
      return { no: i + 1, prompt: short(it?.prompt ?? ''), kind_label: KIND_LABEL[it?.kind ?? 'quiz'], objective: it?.objective ?? null, ok: sl.score >= 1, half: sl.score > 0 && sl.score < 1, blank: Boolean(sl.blank), points: sl.points ?? 0 };
    });
    const r = quizBest?.result ?? null;
    const quiz = r ? {
      // lượt làm trước 12/12/2026 không lưu điểm: tính lại 100 điểm mỗi câu đúng (trước đây trang kết quả ghi 0 điểm – người dùng: "tính có sự nhầm lẫn")
      percent: num0(r.percent), right: num0(r.right), total: num0(r.total), points: typeof r.points === 'number' ? r.points : num0(r.right) * 100 + num0(r.bonus), bonus: num0(r.bonus), tries: p.practice_tries, pass: num0(r.pass) || QUIZ_PASS,
      items: quizItems,
    } : null;
    const battle = stage.content.battle ? { title: stage.content.battle.title, stars: p.battle_stars, score: p.battle_best, tries: p.battle_tries } : null;

    // mục tiêu bài học (12/12/2026, người dùng: "Em học được gì quá lan man ... đưa ra bản đồ đánh giá"): mức nắm mỗi mục tiêu gộp mọi bằng chứng của nó –
    // câu hỏi trong video (đúng ngay 1, đúng sau khi nghe lại ½), Xếp diễn biến (mục tiêu về diễn biến, theo độ chính xác), câu bài kiểm tra (đúng 1, đúng một phần ½)
    const checkObj = new Map(checks.map((c) => [c.id, typeof (c as { objective?: unknown }).objective === 'string' ? String((c as { objective?: unknown }).objective) : null]));
    const tlObj = typeof stage.content.timeline_objective === 'string' ? stage.content.timeline_objective : stage.content.objectives[0]?.id ?? null;
    const objectives = stage.content.objectives.map((o) => {
      const mine = quizItems.filter((i) => i.objective === o.id);
      const right = mine.filter((i) => i.ok).length;
      const vids = videoItems.filter((i) => checkObj.get(i.id) === o.id);
      const vScore = vids.reduce((n, i) => n + (i.first ? 1 : i.ok ? 0.5 : 0), 0);
      const qScore = mine.reduce((n, i) => n + (i.ok ? 1 : i.half ? 0.5 : 0), 0);
      const tl = timeline && tlObj === o.id ? Math.max(0, timeline.total ? (timeline.total - timeline.mistakes * 0.5) / timeline.total : 0) : null;
      const count = vids.length + mine.length + (tl === null ? 0 : 1);
      const percent = count ? Math.round(((vScore + qScore + (tl ?? 0)) / count) * 100) : null;
      return {
        id: o.id, text: o.text, right, total: mine.length, percent,
        // thẻ kiến thức của mục tiêu (13/12/2026: em bấm tên thẻ ở mục "Em học được gì" của trang kết quả để đọc lại)
        cards: stage.content.cards.filter((x) => x.objective === o.id).map((x) => x.title),
        evidence: {
          video: vids.length ? { right: vids.filter((i) => i.first).length, later: vids.filter((i) => i.ok && !i.first).length, total: vids.length } : null,
          timeline: tl === null ? null : { percent: Math.round(tl * 100), mistakes: timeline!.mistakes, total: timeline!.total },
          quiz: mine.length ? { right, half: mine.filter((i) => i.half).length, total: mine.length } : null,
        },
      };
    });

    const score = {
      video: video?.points ?? 0, timeline: timeline?.points ?? 0, quiz: quiz?.points ?? 0, battle: battle?.score ?? 0,
      total: (video?.points ?? 0) + (timeline?.points ?? 0) + (quiz?.points ?? 0) + (battle?.score ?? 0),
    };
    const analysis = this.stageAdvice(stage, { video, timeline, quiz, battle, objectives, knowledge: p.practice_best });
    return {
      stage: { id: stage.id, title: stage.title, place: stage.place, date_label: stage.date_label, campaign_no: stage.campaign_no },
      result: {
        stars: p.stars, knowledge_percent: p.practice_best, practice_tries: p.practice_tries, battle: battle ? { stars: battle.stars, score: battle.score, tries: battle.tries, title: battle.title } : null,
        timeline: p.timeline_passed_at ? { best: p.timeline_best, tries: p.timeline_tries } : null, total_points: score.total,
      },
      parts: { video, timeline, quiz, battle }, score, objectives, analysis,
      rules: { quiz_pass: QUIZ_PASS, stars: [{ stars: 3, from: 95 }, { stars: 2, from: 75 }, { stars: 1, from: 0 }], events },
      rewards: { xp: stage.reward_xp, gold: stage.reward_gold },
      next: next ? { id: next.id, title: next.title, campaign_no: next.campaign_no } : null,
      completion,
    };
  }

  /** Điểm mạnh, phần cần ôn và việc nên làm sau một chặng – luật cố định, câu ngắn cho học sinh THCS */
  private stageAdvice(stage: StageRow, d: {
    video: { total: number; first_right: number; items: Array<{ page: number; prompt: string; first: boolean; ok: boolean }> } | null;
    timeline: { mistakes: number; total: number } | null; quiz: { percent: number; items: Array<{ blank: boolean }> } | null;
    battle: { title: string; stars: number } | null; objectives: Array<{ id: string; text: string; right: number; total: number; percent: number | null }>; knowledge: number;
  }) {
    const strengths: string[] = [];
    const weaknesses: string[] = [];
    const tips: Array<{ text: string; step: 'lenh' | 'hoc' | 'luyen' | 'tran' }> = [];
    for (const o of d.objectives) {
      if (o.percent === null) continue;
      if (o.percent >= 80) strengths.push(`Nắm chắc: ${o.text.replace(/[.。]\s*$/, '')} (${o.percent}%).`);
      else if (o.percent < 60) weaknesses.push(`Chưa chắc: ${o.text.replace(/[.。]\s*$/, '')} (${o.percent}%).`);
    }
    if (d.video) {
      if (d.video.first_right === d.video.total) strengths.push(`Nghe kể chuyện chăm chú, đúng cả ${d.video.total} câu hỏi ngay lần đầu.`);
      const missed = d.video.items.filter((i) => i.ok && !i.first);
      if (missed.length) {
        weaknesses.push(`${missed.length} câu hỏi trong video phải nghe lại mới đúng.`);
        tips.push({ text: `Xem lại đoạn ${missed.map((i) => i.page + 1).join(', ')} của video Rồng Con kể chuyện.`, step: 'lenh' });
      }
    }
    if (d.timeline) {
      if (d.timeline.mistakes === 0) strengths.push(`Nhớ đúng trình tự ${d.timeline.total} sự kiện, không đặt sai lần nào.`);
      // 13/12/2026: sai 3 lần là phải học lại nên lượt xếp xong có nhiều nhất 2 lần sai
      else if (d.timeline.mistakes >= 2) weaknesses.push(`Xếp diễn biến còn đặt nhầm ${d.timeline.mistakes} lần.`);
    }
    // 12/12/2026: bước 2 không còn trò đóng ấn thẻ – thẻ đọc lại ngay ở trang kết quả (mục "Em học được gì", bấm tên thẻ), rồi làm lại bài kiểm tra
    const weakCards = stage.content.cards.filter((c) => d.objectives.some((o) => o.id === c.objective && o.percent !== null && o.percent < 60));
    if (weakCards.length) tips.push({ text: `Đọc lại thẻ ${weakCards.slice(0, 3).map((c) => `“${c.title}”`).join(', ')} (bấm tên thẻ ở mục Em học được gì) rồi làm lại quiz tổng.`, step: 'luyen' });
    const blanks = d.quiz?.items.filter((i) => i.blank).length ?? 0;
    if (blanks) weaknesses.push(`Còn ${blanks} câu để trống khi nộp bài quiz tổng.`);
    if (d.knowledge < 95) {
      const goal = d.knowledge < 75 ? 75 : 95;
      tips.push({ text: `Làm lại quiz tổng để đạt từ ${goal}% (thêm 1 sao cho chặng).`, step: 'luyen' });
    } else strengths.push(`Quiz tổng đạt ${d.knowledge}%, chặng được 3 sao.`);
    if (d.battle) {
      if (d.battle.stars >= 3) strengths.push(`Chỉ huy trận “${d.battle.title}” đạt 3 sao.`);
      else tips.push({ text: `Đánh lại trận “${d.battle.title}” để lấy đủ 3 sao.`, step: 'tran' });
    }
    if (!weaknesses.length) weaknesses.push('Chưa thấy phần nào yếu ở chặng này. Em giữ phong độ nhé!');
    return { strengths: strengths.slice(0, 5), weaknesses: weaknesses.slice(0, 5), tips: tips.slice(0, 4) };
  }

  /**
   * Lời nhận xét của Tiểu Tướng về kết quả chặng (12/12/2026): mô hình AI viết từ đúng các số liệu của trang kết quả (đoạn [1]), không thêm dữ kiện;
   * chưa bật mô hình hoặc mô hình lỗi thì ghép từ điểm mạnh / phần cần ôn / việc nên làm. Giữ trong bộ nhớ theo (học sinh, chặng, số liệu) để mở lại không gọi AI lần nữa.
   */
  async analysis(user: UserRow, stageId: number) {
    const sum = await this.summary(user, stageId);
    const lines = [
      `Chặng: ${sum.stage.title} (${sum.stage.date_label}). Sao của chặng: ${sum.result.stars}/3. Tổng điểm: ${sum.score.total}.`,
      sum.parts.video ? `Câu hỏi trong video: đúng ngay lần đầu ${sum.parts.video.first_right}/${sum.parts.video.total} câu.` : '',
      sum.parts.timeline ? `Xếp diễn biến ${sum.parts.timeline.total} sự kiện: đặt sai ${sum.parts.timeline.mistakes} lần.` : '',
      sum.parts.quiz ? `Quiz tổng (lượt tốt nhất): đúng ${sum.parts.quiz.right}/${sum.parts.quiz.total} câu = ${sum.parts.quiz.percent}%, làm ${sum.parts.quiz.tries} lượt.` : '',
      sum.parts.battle ? `Trận “${sum.parts.battle.title}”: ${sum.parts.battle.stars} sao, ${sum.parts.battle.score} điểm.` : '',
      ...sum.objectives.filter((o) => o.percent !== null).map((o) => `Mục tiêu “${o.text}”: nắm ${o.percent}%.`),
      `Điểm mạnh: ${sum.analysis.strengths.join(' ')}`, `Cần ôn: ${sum.analysis.weaknesses.join(' ')}`, `Việc nên làm: ${sum.analysis.tips.map((t) => t.text).join(' ')}`,
    ].filter(Boolean);
    const facts = lines.join('\n');
    // chưa bật mô hình: vài câu ngắn tóm lại, không chép nguyên danh sách "Điểm mạnh và phần cần ôn" ở ngay trên
    const lower = (t: string): string => t.charAt(0).toLocaleLowerCase('vi') + t.slice(1);
    const noDot = (t: string): string => t.replace(/[.。]\s*$/, '');
    const graded = sum.objectives.filter((o) => o.percent !== null);
    const good = graded.filter((o) => (o.percent ?? 0) >= 80);
    const weakObj = graded.filter((o) => (o.percent ?? 0) < 60).sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0))[0];
    const otherGood = sum.analysis.strengths.find((x) => !x.startsWith('Nắm chắc:'));
    const otherWeak = sum.analysis.weaknesses.find((x) => !x.startsWith('Chưa chắc:') && !x.startsWith('Chưa thấy phần nào yếu'));
    const fallback = [
      `Em đã hoàn thành chặng ${sum.stage.title} với ${sum.result.stars} sao, ${String(sum.score.total).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} điểm.`,
      graded.length ? `Em nắm chắc ${good.length}/${graded.length} mục tiêu của chặng.` : '',
      otherGood ? `Điểm sáng: ${lower(otherGood)}` : '',
      weakObj ? `Phần cần ôn: mục tiêu “${noDot(weakObj.text)}” (nắm ${weakObj.percent}%).`
        : otherWeak ? `Phần cần ôn: ${lower(otherWeak)}` : 'Chưa thấy phần nào yếu ở chặng này, em giữ phong độ nhé!',
      sum.analysis.tips.length ? `Việc nên làm tiếp: ${lower(sum.analysis.tips[0].text)}` : '',
    ].filter(Boolean).join('\n');
    const weak = sum.objectives.filter((o) => o.percent !== null && o.percent < 80).map((o) => `Giải thích giúp em: ${o.text}`);
    const followups = [...weak, `Kể lại diễn biến chính của ${sum.stage.title}`, `Vì sao ${sum.stage.title} có ý nghĩa quan trọng?`].slice(0, 3);
    const key = `${user.id}:${stageId}:${createHash('sha256').update(facts).digest('hex').slice(0, 24)}`;
    const hit = ANALYSIS_CACHE.get(key);
    if (hit) return hit;
    let out: { text: string; mode: 'llm' | 'rules'; followups: string[] } = { text: fallback, mode: 'rules', followups };
    if (this.tutor) {
      try {
        const ans = await this.tutor.respond({
          question: `Nhận xét kết quả chặng ${sum.stage.title} của em: em đã học được gì, phần nào còn yếu, nên ôn gì tiếp theo.`,
          fixed: [{ id: 0, kind: 'quiz', sourceId: stageId, title: `Kết quả chặng ${sum.stage.title}`, content: facts, coverage: 1, cos: 0, score: 1 }], skipGate: true, maxTokens: 420,
          instruction: 'Đây là lời nhận xét kết quả học một chặng cho học sinh THCS: gọi người đọc là "em", giọng khích lệ; chỉ dùng số liệu trong đoạn [1], không thêm dữ kiện '
            + 'lịch sử hay con số khác; 4–6 câu ngắn: em học được gì, phần còn yếu, việc nên làm tiếp; không dùng tiêu đề, không ghi số đoạn [1].',
          extractFallback: () => ({ text: fallback, used: [] }),
        });
        if (!ans.refused && ans.mode === 'llm' && ans.text.trim()) out = { text: ans.text.replace(/\s*\[\d{1,2}\]/g, '').trim(), mode: 'llm', followups: ans.followups.length ? ans.followups.slice(0, 3) : followups };
      } catch { /* mô hình lỗi: dùng lời nhận xét ghép từ luật */ }
    }
    if (ANALYSIS_CACHE.size >= 500) ANALYSIS_CACHE.delete(ANALYSIS_CACHE.keys().next().value as string);
    ANALYSIS_CACHE.set(key, out);
    return out;
  }

  // ------------------------------------------------------------------ Thách đấu (04/12/2026, thay Câu hỏi ôn tập)
  /**
   * Hai bạn cùng lớp trả lời cùng một bộ câu, mỗi em làm lúc nào cũng được; ai nhiều điểm hơn thì thắng. Không có bạn nào rảnh thì đấu với Rồng Con
   * (điểm của Rồng Con tung sẵn lúc mở ván). Câu hỏi lấy từ các chặng cả hai em đã học xong thẻ, nên không ai bị hỏi phần chưa học.
   */
  private async duelSlots(q: Q, me: number, other: number | null): Promise<DuelSlot[]> {
    const stages = await q<{ id: number; content: StageContent; users: number[] }>(
      `SELECT s.id, s.content, array_agg(p.user_id) AS users FROM hk_saga_stages s JOIN hk_saga_progress p ON p.stage_id = s.id AND p.lesson_done_at IS NOT NULL AND p.user_id = ANY($1)
       WHERE s.status = 'published' GROUP BY s.id`, [other ? [me, other] : [me]]);
    const mine = stages.filter((s) => s.users.includes(me));
    if (!mine.length) throw new ConflictException('Em học xong thẻ của chặng đầu tiên rồi hãy thách đấu nhé.');
    const from = other ? mine.filter((s) => s.users.includes(other)) : mine;
    if (!from.length) throw new ConflictException('Hai bạn chưa học chung chặng nào nên chưa đấu được.');
    const mix = <T>(list: T[]): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const bank = await q<ItemRow & { stage_id: number }>("SELECT id, stage_id, kind, prompt, data, explanation, objective, source FROM hk_saga_items WHERE stage_id = ANY($1) AND is_active AND kind = 'quiz'", [from.map((s) => s.id)]);
    const fills = from.flatMap((s) => cardQuizzes(s.content).map((gen) => ({ stage_id: s.id, gen })));
    const base = { served_at: null, limit_s: COUNCIL_LIMIT_S };
    const slots: DuelSlot[] = [
      ...mix(bank).slice(0, DUEL_SIZE - 2).map((r) => ({ ...newSlot(r, randomInt(2 ** 30)), ...base, key: `i:${r.id}`, stage_id: r.stage_id })),
      ...mix(fills).map(({ stage_id, gen }, i) => ({ item_id: -(i + 1), kind: 'quiz' as const, seed: randomInt(2 ** 30), done: false, score: 0, ...base, key: `g:${stage_id}:${gen.key}`, gen, stage_id })),
    ];
    return mix(slots.slice(0, DUEL_SIZE));
  }

  /** Bạn cùng lớp của em (các lớp đang hoạt động); `ready` = hai em đã học chung ít nhất một chặng */
  private mates(q: Q, userId: number): Promise<DuelMate[]> {
    return q<DuelMate>(
      `SELECT u.id, COALESCE(NULLIF(u.nickname, ''), u.full_name) AS name, u.avatar_url, COALESCE(pl.level, 1) AS level, pl.appearance->>'saga_avatar' AS avatar,
              EXISTS (SELECT 1 FROM hk_saga_progress a JOIN hk_saga_progress b ON b.stage_id = a.stage_id AND b.user_id = u.id AND b.lesson_done_at IS NOT NULL WHERE a.user_id = $1 AND a.lesson_done_at IS NOT NULL) AS ready
       FROM app_users u LEFT JOIN hk_players pl ON pl.user_id = u.id
       WHERE u.id <> $1 AND u.role = 'student' AND u.is_active = 1 AND u.deleted_at IS NULL
         AND u.id IN (SELECT b.user_id FROM app_class_members a JOIN app_classes c ON c.id = a.class_id AND c.is_active JOIN app_class_members b ON b.class_id = a.class_id WHERE a.user_id = $1)
       ORDER BY name, u.id`, [userId]);
  }

  async duels(user: UserRow) {
    const q = this.read;
    const [mates, rows, [learned], [active], today] = await Promise.all([
      this.mates(q, user.id),
      // lời thách chỉ tới bạn khi người thách đã đấu xong phần mình
      q<DuelRow & { challenger: string; opponent: string | null }>(
        `SELECT ${DUEL_COLS}, COALESCE(NULLIF(a.nickname, ''), a.full_name) AS challenger, COALESCE(NULLIF(b.nickname, ''), b.full_name) AS opponent
         FROM hk_duels d JOIN app_users a ON a.id = d.user_id LEFT JOIN app_users b ON b.id = d.opponent_id
         WHERE (d.user_id = $1 OR (d.opponent_id = $1 AND d.user_points IS NOT NULL)) AND (d.finished_at IS NOT NULL OR ${DUEL_OPEN})
         ORDER BY d.id DESC LIMIT 40`, [user.id]),
      q<{ ok: boolean }>('SELECT EXISTS (SELECT 1 FROM hk_saga_progress WHERE user_id = $1 AND lesson_done_at IS NOT NULL) AS ok', [user.id]),
      q<{ duel: number }>("SELECT (state->>'duel')::int AS duel FROM hk_saga_sessions WHERE user_id = $1 AND kind = 'duel' AND status = 'active'", [user.id]),
      this.duelsRewarded(q, user.id),
    ]);
    const list = rows.map((d) => this.duelSide(d, user.id, d.user_id === user.id ? d.opponent ?? DUEL_BOT : d.challenger));
    const current = list.find((d) => d.id === active?.duel);
    return {
      learned: learned.ok, size: DUEL_SIZE, rewards_left: Math.max(0, DUEL_REWARDS - today), active: current ? { id: current.id, name: current.name } : null,
      invites: list.filter((d) => d.result === 'invite' && d !== current).map((d) => ({ id: d.id, name: d.name })),
      mates: mates.map((m) => ({ ...m, waiting: list.some((d) => d.result === 'waiting' && d.other_id === m.id) })),
      history: list.filter((d) => d.result !== 'invite' && d.result !== 'playing').slice(0, 8),
    };
  }

  /** Một ván nhìn từ phía em: `invite` = bạn đã đấu xong và đang chờ em; `waiting` = em đấu xong, chờ bạn */
  private duelSide(d: DuelRow, me: number, name: string) {
    const first = d.user_id === me;
    const [mine, theirs] = first ? [d.user_points, d.opponent_points] : [d.opponent_points, d.user_points];
    const result: DuelResult = mine === null ? (first ? 'playing' : 'invite') : theirs === null ? 'waiting' : mine > theirs ? 'win' : mine < theirs ? 'lose' : 'draw';
    return { id: d.id, name, other_id: first ? d.opponent_id : d.user_id, mine, theirs: mine === null ? null : theirs, result };
  }

  /** Số ván đã nhận thưởng hôm nay */
  private async duelsRewarded(q: Q, userId: number, kind: 'xp' | 'gold' = 'xp'): Promise<number> {
    return (await q<{ n: number }>(`SELECT count(*)::int AS n FROM ${kind === 'xp' ? 'hk_points' : 'hk_gold_ledger'} WHERE user_id = $1 AND reason = 'contest' AND ref_key LIKE $2`, [userId, `duel:${dayKey(this.game.clock.now())}:%`]))[0].n;
  }

  /** Thách đấu một bạn cùng lớp (`opponent` trống = Rồng Con) hoặc nhận lời thách (`duel`). Đang đấu dở thì trả lại đúng ván đó. */
  async startDuel(user: UserRow, body: { opponent?: number; duel?: number }) {
    return this.db.tx(async (q) => {
      const active = (await q<SessionRow & { open: boolean }>(
        `SELECT ${SESSION_COLS}, EXISTS (SELECT 1 FROM hk_duels d WHERE d.id = (state->>'duel')::int AND ${DUEL_OPEN}) AS open
         FROM hk_saga_sessions WHERE user_id = $1 AND kind = 'duel' AND status = 'active' FOR UPDATE`, [user.id]))[0];
      if (active?.open) return { ...(await this.view(q, user, active, null)), resumed: true };
      // ván quá hạn hoặc bạn không còn trong trường: bỏ phiên cũ
      if (active) await q("UPDATE hk_saga_sessions SET status = 'abandoned', finished_at = now(), updated_at = now() WHERE id = $1", [active.id]);
      const duel = body.duel ? await this.acceptDuel(q, user, body.duel) : await this.newDuel(q, user, body.opponent);
      const slots = duel.questions.map((s, i) => ({ ...s, opened_at: i === 0 ? this.game.clock.now().getTime() : null }));
      const row = (await q<SessionRow>(`INSERT INTO hk_saga_sessions (user_id, stage_id, kind, state) VALUES ($1, NULL, 'duel', $2) RETURNING ${SESSION_COLS}`,
        [user.id, JSON.stringify({ v: 1, duel: duel.id, slots } satisfies DuelState)]))[0];
      return { ...(await this.view(q, user, row, null)), resumed: false };
    });
  }

  private async newDuel(q: Q, user: UserRow, opponent?: number): Promise<DuelRow> {
    const mate = opponent ? (await this.mates(q, user.id)).find((m) => m.id === opponent) : null;
    if (mate === undefined) throw new BadRequestException('Em chỉ thách đấu được bạn cùng lớp');
    if (mate && (await q(`SELECT 1 FROM hk_duels d WHERE user_id = $1 AND opponent_id = $2 AND user_points IS NOT NULL AND finished_at IS NULL AND ${DUEL_OPEN}`, [user.id, mate.id])).length) {
      throw new ConflictException(`Em đã thách đấu ${mate.name} rồi, chờ bạn trả lời nhé.`);
    }
    const slots = await this.duelSlots(q, user.id, mate?.id ?? null);
    // Rồng Con đúng khoảng 3 trên 5 câu, trả lời khi còn 2 – 7 giây
    const bot = mate ? null : slots.reduce((n) => n + (randomInt(100) < 60 ? 100 + 10 * (2 + randomInt(6)) : 0), 0);
    return (await q<DuelRow>('INSERT INTO hk_duels (user_id, opponent_id, questions, opponent_points) VALUES ($1, $2, $3, $4) RETURNING *',
      [user.id, mate?.id ?? null, JSON.stringify(slots), bot]))[0];
  }

  private async acceptDuel(q: Q, user: UserRow, id: number): Promise<DuelRow> {
    const duel = (await q<DuelRow>('SELECT * FROM hk_duels WHERE id = $1 AND opponent_id = $2 AND user_points IS NOT NULL', [id, user.id]))[0];
    if (!duel) throw notFound('lời thách đấu');
    if (duel.opponent_points !== null) throw new ConflictException('Em đã đấu ván này rồi');
    return duel;
  }

  private async duelView(q: Q, user: UserRow, row: SessionRow, head: Record<string, unknown>): Promise<Record<string, any>> {
    const st = row.state as DuelState;
    const index = st.slots.findIndex((s) => !s.done);
    const [names, items] = await Promise.all([
      q<{ name: string | null }>("SELECT COALESCE(NULLIF(u.nickname, ''), u.full_name) AS name FROM hk_duels d LEFT JOIN app_users u ON u.id = CASE WHEN d.user_id = $2 THEN d.opponent_id ELSE d.user_id END WHERE d.id = $1", [st.duel, user.id]),
      Promise.all(st.slots.map(async (slot) => this.timedView(await this.slotItem(q, slot.stage_id, slot), slot))),
    ]);
    return {
      ...head, mode: 'duel', duel: { id: st.duel, name: names[0]?.name ?? DUEL_BOT }, right: st.slots.filter((s) => s.score >= 1).length, points: st.slots.reduce((n, s) => n + (s.points ?? 0), 0),
      index: index < 0 ? st.slots.length : index, total: st.slots.length, items, timer: this.councilTimer(st.slots[index]),
    };
  }

  private async actDuel(q: Q, user: UserRow, row: SessionRow, action: Record<string, any>) {
    const st = row.state as DuelState;
    const slot = st.slots.find((s) => !s.done);
    if (slot && action.type === 'ready') return { outcome: this.serve(slot), finished: null };
    if (!slot || action.type !== 'answer' || slot.item_id !== Number(action.item_id)) throw new BadRequestException('Hãy trả lời câu đang hiển thị');
    // câu cuối: khóa ván rồi khóa hai người chơi theo thứ tự mã, để hai em cùng nộp một lúc không khóa chéo nhau
    const duel = st.slots.filter((s) => !s.done).length === 1 ? await this.lockDuel(q, st.duel) : null;
    const item = await this.slotItem(q, slot.stage_id, slot);
    const { graded, late, points } = this.gradeTimed(item, slot, action);
    slot.timeout = late;
    slot.points = points;
    const next = st.slots.find((s) => !s.done);
    if (next) next.opened_at = this.game.clock.now().getTime();
    const [why] = await Promise.all([this.explain(q, item), this.recordAnswer(q, user, item, row.id, 'duel', graded.score >= 1)]);
    return { outcome: { item_id: item.id, ...graded, timeout: late, points, ...why }, finished: duel ? await this.endDuel(q, user, st, duel) : null };
  }

  private async lockDuel(q: Q, id: number): Promise<DuelRow> {
    const duel = (await q<DuelRow>(`SELECT ${DUEL_COLS} FROM hk_duels d WHERE id = $1 FOR UPDATE`, [id]))[0];
    if (!duel) throw notFound('ván đấu');
    await q('SELECT 1 FROM hk_players WHERE user_id = ANY($1) ORDER BY user_id FOR UPDATE', [[duel.user_id, duel.opponent_id].filter((x) => x !== null)]);
    return duel;
  }

  /** Em đấu xong: ghi điểm; bạn đã đấu thì phân thắng bại và thưởng cả hai, chưa thì báo cho bạn */
  private async endDuel(q: Q, user: UserRow, st: DuelState, before: DuelRow) {
    const points = st.slots.reduce((n, s) => n + (s.points ?? 0), 0);
    const first = before.user_id === user.id;
    const mine = first ? 'user_points' : 'opponent_points';
    const d: DuelRow = { ...before, [mine]: points };
    const over = d.user_points !== null && d.opponent_points !== null;
    const otherId = first ? d.opponent_id : d.user_id;
    const [, others] = await Promise.all([
      q(`UPDATE hk_duels SET ${mine} = $2, finished_at = CASE WHEN $3 THEN now() END WHERE id = $1`, [d.id, points, over]),
      otherId ? q<UserRow>('SELECT * FROM app_users WHERE id = $1', [otherId]) : [],
    ]);
    const other = others[0] ?? null;
    const nameOf = (u: UserRow): string => u.nickname || u.full_name;
    const name = other ? nameOf(other) : DUEL_BOT;
    const { result, theirs } = this.duelSide(d, user.id, name);
    const right = st.slots.filter((s) => s.score >= 1).length;
    const xp = await this.duelReward(q, user, d.id, 'xp');
    const gold = other && result === 'win' ? await this.duelReward(q, user, d.id, 'gold') : 0;
    await logEvent(null, user, 'attempt_finish', 'saga_duel', d.id, null, { points, right, result }, null, q);
    if (other) {
      const back = this.duelSide(d, other.id, nameOf(user));
      if (back.result === 'win') await this.duelReward(q, other, d.id, 'gold');
      const title = !over ? `${back.name} thách đấu em!` : back.result === 'win' ? `Em thắng ${back.name}!` : back.result === 'lose' ? `${back.name} thắng ván thách đấu` : `Em hòa với ${back.name}`;
      await notify(q, [other.id], { kind: 'duel', title, body: over ? `Em ${back.mine} điểm, bạn ${back.theirs} điểm.` : `Trả lời ${st.slots.length} câu để so điểm nhé.`, by: user.id, ref: { duel_id: d.id } });
    }
    return { right, total: st.slots.length, points, theirs, name, result, xp, gold };
  }

  /** Mỗi ngày ba ván có thưởng: đấu xong phần mình +5 điểm kinh nghiệm, thắng bạn +10 vàng */
  private async duelReward(q: Q, user: UserRow, duelId: number, kind: 'xp' | 'gold'): Promise<number> {
    const day = `duel:${dayKey(this.game.clock.now())}`;
    if ((await this.duelsRewarded(q, user.id, kind)) >= DUEL_REWARDS) return 0;
    if (kind === 'xp') return (await this.game.awardXp(q, user, XP.duel, 'contest', `${day}:${duelId}`)) ? XP.duel : 0;
    return (await this.game.addGold(q, user, DUEL_GOLD, 'contest', `${day}:${duelId}`)) ? DUEL_GOLD : 0;
  }

  // ------------------------------------------------------------------ bộ sưu tập
  /** 14 thẻ: mỗi chặng một thẻ, riêng chặng Bạch Đằng mở thêm thẻ Ngô Quyền (`bonus_stage`, migration 105) */
  async cards(user: UserRow) {
    const rows = await this.db.query<Record<string, any>>(
      `SELECT c.code, c.name, c.title, c.rarity, c.years, c.intro, c.role_text, c.quote, c.quote_source, c.source, c.source_url, c.portrait, uc.unlocked_at, (uc.user_id IS NOT NULL) AS owned,
              s.id AS stage_id, s.title AS stage_title, s.campaign_no
       FROM hk_saga_cards c LEFT JOIN hk_saga_user_cards uc ON uc.card_code = c.code AND uc.user_id = $1
       LEFT JOIN hk_saga_stages s ON s.status = 'published' AND CASE WHEN c.bonus_stage IS NULL THEN s.card_code = c.code ELSE s.code = c.bonus_stage END
       ORDER BY c.sort_order, c.code`, [user.id]);
    // thẻ chưa mở chỉ lộ tên, danh hiệu và điều kiện mở; phần giới thiệu mở cùng thẻ
    const cards = rows.map((r) => (r.owned ? r : { code: r.code, name: r.name, title: r.title, rarity: r.rarity, portrait: r.portrait, owned: false, stage_id: r.stage_id, stage_title: r.stage_title, campaign_no: r.campaign_no }));
    const latest = rows.filter((r) => r.owned).sort((a, b) => new Date(b.unlocked_at).getTime() - new Date(a.unlocked_at).getTime())[0] ?? null;
    return { total: cards.length, owned: rows.filter((r) => r.owned).length, cards, latest_code: latest?.code ?? null };
  }

  // ------------------------------------------------------------------ chiến dịch 2D Top-Down (12 chương & Sổ Tay Sử Việt)
  private static readonly TOPDOWN_RANKS: Array<{ level: number; min: number; name: string }> = [
    { level: 0, min: 0, name: 'Lính mới' },
    { level: 1, min: 1, name: 'Lính giỏi' },
    { level: 2, min: 3, name: 'Đội trưởng' },
    { level: 3, min: 5, name: 'Đội trưởng giỏi' },
    { level: 4, min: 7, name: 'Tướng trẻ' },
    { level: 5, min: 9, name: 'Tướng giỏi' },
    { level: 6, min: 11, name: 'Đại tướng' },
    { level: 7, min: 12, name: 'Đại tướng toàn thắng' },
  ];

  private normalizeTopDown(raw: unknown) {
    const obj = isObj(raw) ? raw : {};
    const clearedSet = new Set<number>();
    if (Array.isArray(obj.cleared)) {
      for (const n of obj.cleared) {
        const v = Number(n);
        if (Number.isInteger(v) && v >= 1 && v <= 12) clearedSet.add(v);
      }
    }
    const handbookSet = new Set<number>(clearedSet);
    if (Array.isArray(obj.handbook)) {
      for (const n of obj.handbook) {
        const v = Number(n);
        if (Number.isInteger(v) && v >= 1 && v <= 12) handbookSet.add(v);
      }
    }
    const stars: Record<string, number> = {};
    if (isObj(obj.stars)) {
      for (const [k, v] of Object.entries(obj.stars)) {
        const ch = Number(k);
        const sv = Number(v);
        if (Number.isInteger(ch) && ch >= 1 && ch <= 12 && Number.isFinite(sv)) stars[String(ch)] = Math.max(1, Math.min(3, Math.round(sv)));
      }
    }
    const scores: Record<string, number> = {};
    if (isObj(obj.scores)) {
      for (const [k, v] of Object.entries(obj.scores)) {
        const ch = Number(k);
        const sc = Number(v);
        if (Number.isInteger(ch) && ch >= 1 && ch <= 12 && Number.isFinite(sc)) scores[String(ch)] = Math.max(0, Math.min(100000, Math.round(sc)));
      }
    }
    const cleared = [...clearedSet].sort((a, b) => a - b);
    const handbook = [...handbookSet].sort((a, b) => a - b);
    let cur = SagaService.TOPDOWN_RANKS[0];
    for (const r of SagaService.TOPDOWN_RANKS) if (cleared.length >= r.min) cur = r;
    const next = SagaService.TOPDOWN_RANKS.find((r) => r.level === cur.level + 1) ?? null;
    return {
      cleared, stars, scores, handbook,
      rank: { level: cur.level, name: cur.name, next_name: next?.name ?? null, cleared: cleared.length, total: 12 },
    };
  }

  /** Đọc tiến trình 12 chương chiến dịch 2D Top-Down, Sổ Tay Sử Việt và quân hàm của học sinh */
  async topDownProgress(user: UserRow) {
    const row = (await this.read<{ appearance: Record<string, any> }>('SELECT appearance FROM hk_players WHERE user_id = $1', [user.id]))[0];
    return this.normalizeTopDown(row?.appearance?.saga_topdown);
  }

  /**
   * Ghi nhận chiến thắng một chương trong Game 2D Top-Down:
   *  - Lưu chương đã vượt qua, số sao, điểm cao, mở trang Sổ Tay Sử Việt tương ứng và cập nhật quân hàm trong hk_players.appearance.saga_topdown.
   *  - Thưởng +25 KN cho lần đầu hoàn thành mỗi chương (khóa chống trùng hq:topdown:c<chapter>).
   *  - Nếu gắn với `stage_id` của một chặng đang học đã qua bài quiz tổng (bước 2) và có trận đánh, tự đồng bộ thắng bước 3 (battle_won_at, +50 KN lần đầu) và hoàn thành chặng.
   */
  async completeTopDown(user: UserRow, body: { chapter: number; stars: number; score: number; tactic_ok?: boolean; stage_id?: number }) {
    const ch = Math.max(1, Math.min(12, Math.trunc(body.chapter)));
    const stars = Math.max(1, Math.min(3, Math.trunc(body.stars)));
    const score = Math.max(0, Math.min(100000, Math.trunc(body.score)));
    return this.db.tx(async (q) => {
      await this.game.fresh(q, user);
      await this.game.markStudy(q, user);
      const row = (await q<{ appearance: Record<string, any> }>('SELECT appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
      const appearance = isObj(row?.appearance) ? row.appearance : {};
      const prev = this.normalizeTopDown(appearance.saga_topdown);
      const firstChapter = !prev.cleared.includes(ch);
      const nextStored = {
        cleared: [...new Set([...prev.cleared, ch])].sort((a, b) => a - b),
        handbook: [...new Set([...prev.handbook, ch])].sort((a, b) => a - b),
        stars: { ...prev.stars, [String(ch)]: Math.max(prev.stars[String(ch)] ?? 0, stars) },
        scores: { ...prev.scores, [String(ch)]: Math.max(prev.scores[String(ch)] ?? 0, score) },
      };
      await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_topdown: nextStored })]);

      let chapterXp = 0;
      const mult = await this.xpMultiplier(q, user.id);
      if (firstChapter && (await this.game.awardXp(q, user, 25 * mult, 'battle', `hq:topdown:c${ch}`))) chapterXp = 25 * mult;

      let battleXp = 0;
      let stageSynced = false;
      let completion: Record<string, any> | null = null;
      if (body.stage_id) {
        const stRow = (await q<StageRow>(`SELECT ${STAGE_COLS}, s.content FROM hk_saga_stages s WHERE s.id = $1 AND s.status = 'published'`, [body.stage_id]))[0];
        const bt = stRow?.content.battle;
        // trận chỉ có trên tranh (migration 118) chỉ tính đúng các chương của chặng; 8 chặng có trận theo lượt kiểu cũ tính theo chương giao diện gửi
        if (stRow && bt && (bt.mode !== 'topdown' || bt.chapters.includes(ch))) {
          const all = await this.stages(q);
          const pMap = await this.progressMap(q, user.id);
          const lock = pMap.get(stRow.id)?.completed_at ? null : this.lockOf(stRow, all, pMap);
          if (!lock) {
            const p = await this.lockProgress(q, user, stRow.id);
            if (p.practice_passed_at) {
              const firstWin = !p.battle_won_at;
              await q(
                `UPDATE hk_saga_progress SET battle_won_at = COALESCE(battle_won_at, now()), battle_tries = battle_tries + 1,
                   battle_best = GREATEST(battle_best, $3), battle_stars = GREATEST(battle_stars, $4), updated_at = now()
                 WHERE user_id = $1 AND stage_id = $2`,
                [user.id, stRow.id, score, stars],
              );
              await this.game.bumpQuests(q, user, 'battles_completed', 1);
              if (firstWin && (await this.game.awardXp(q, user, XP.battle, 'battle', `hq:battle:${stRow.id}`))) battleXp = XP.battle;
              await logEvent(null, user, 'battle_finish', 'saga_stage', stRow.id, null, { won: true, stars, score, mode: 'topdown', chapter: ch }, null, q);
              completion = await this.maybeComplete(q, user, stRow);
              stageSynced = true;
            }
          }
        }
      }

      if (!stageSynced) {
        await logEvent(null, user, 'battle_finish', 'saga_topdown', ch, null, { won: true, stars, score }, null, q);
      }

      return {
        progress: this.normalizeTopDown(nextStored),
        first_chapter: firstChapter,
        chapter_xp: chapterXp,
        battle_xp: battleXp,
        stage_synced: stageSynced,
        completion,
      };
    });
  }
}
