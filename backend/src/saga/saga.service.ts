/**
 * Hành trình Đông A – vòng chơi học lịch sử của trang học sinh (15/11/2026):
 *   chọn cuộc kháng chiến → chọn chặng trên bản đồ → học ngắn → minigame luyện tập → nhập vai khám phá → trận đánh (nếu có) → tổng kết, thưởng, mở chặng sau.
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
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService, Q, UserRow } from '../database/database.service';
import { GameService } from '../game/game.service';
import { dayKey } from '../game/clock';
import { logEvent } from '../student/events';
import { applyBachDang, bachDangResult, BdScenario, BdState, createBachDang, publicBachDang } from './bachdang';
import { CardQuiz, cardQuizzes, councilStars, debriefView, lessonView, StageContent, storyView } from './content';
import { applyExplore, ExploreState, newExplore, publicExplore } from './explore';
import { gradeItem, ItemKind, ItemRow, KIND_LABEL, LocateData, newSlot, publicItem, QuizData, SlotState, StudyCue, TacticData, tally } from './practice';
import { applyTactics, createTactics, publicTactics, TacticsScenario, tacticsResult, TState } from './tactics';
import { applyWorld, isWorldState, ITEM_NAME, newWorld, normalizeWorldMap, normalizeWorldQuest, publicWorld, settleWorld, tideAt, VILLAGE_BONUS, WORLD_TITLES, WorldAction, WorldCtx, WorldEffect, WorldEvent, WorldMap, WorldQuest, WorldState } from './world';
import { WorldHub } from './world.hub';

export type SessionKind = 'practice' | 'explore' | 'battle' | 'review';
export type StageState = 'locked' | 'ready' | 'learning' | 'done' | 'review';

interface StageBrief {
  id: number; code: string; campaign_no: number; position: number; title: string; place: string; date_label: string; kind: string; icon: string; summary: string;
  map_x: number; map_y: number; anchor_x: number | null; anchor_y: number | null; unlock_after: string | null; pass_percent: number; reward_xp: number; reward_gold: number;
  card_code: string | null; badge_code: string | null; version: number; status: string; review_note: string | null; has_battle: boolean; battle_mode: string | null;
  has_world: boolean; cards_total: number;
}
interface StageRow extends StageBrief { content: StageContent }
interface ProgressRow {
  user_id: number; stage_id: number; lesson_done_at: string | null; practice_best: number; practice_tries: number; practice_passed_at: string | null;
  explore_done_at: string | null; explore_hints: number; explore_mistakes: number; battle_best: number; battle_stars: number; battle_tries: number; battle_won_at: string | null;
  stars: number; completed_at: string | null;
}
interface SessionRow { id: number; user_id: number; stage_id: number | null; kind: SessionKind; status: 'active' | 'done' | 'abandoned'; seq: number; state: Record<string, any>; result: Record<string, any> | null; started_at: string }
interface PracticeState { v: 1; slots: SlotState[] }
/**
 * Hội đồng quân sự từ 30/11/2026 (người dùng: "có 6 câu, trả lời sai thì tự bổ sung câu mới, khi nào trả lời đúng đủ 6 câu thì mới ok", "mỗi câu đếm ngược 10 giây"):
 * mỗi câu 10 giây do máy chủ giữ giờ; sai hoặc hết giờ thì thêm một câu mới (câu chưa hỏi của chặng → câu tự sinh từ thẻ Binh thư → hỏi lại câu đã sai,
 * đổi thứ tự phương án); đúng đủ `target` câu là xong bước, không còn ngưỡng 70%. `key`: i:<mã câu> hoặc g:<thẻ>:<dữ kiện>.
 */
type CouncilSlot = SlotState & { key: string; served_at: number | null; opened_at?: number | null; limit_s: number; gen?: CardQuiz | null; points?: number; timeout?: boolean };
interface CouncilState { v: 2; target: number; slots: CouncilSlot[]; used: string[] }
/** Câu cá ở bước Quân lệnh: lượt câu của lần nhận lệnh gần nhất và túi gợi ý dùng trong Hội đồng quân sự của chặng (hk_players.appearance.saga_fish) */
interface FishRun { casts: FishCode[]; bag: Partial<Record<FishCode, number>>; at: string }
/** `served_at`: lúc câu được mở cho học sinh (đồng hồ chạy từ đây); `opened_at`: lúc trả lời xong câu trước, dùng khi trình duyệt không báo đã mở câu */
interface ReviewState { v: 1; slots: Array<SlotState & { served_at: number | null; opened_at?: number | null; limit_s: number }>; streak: number; best_streak: number; streak_shield?: boolean }
interface BattleSessionState { v: 1; mode: 'tactics' | 'bachdang'; engine: TState | BdState; knowledge: number }

const STAGE_COLS = `s.id, s.code, s.campaign_no, s.position, s.title, s.place, s.date_label, s.kind, s.icon, s.summary, s.map_x::float8 AS map_x, s.map_y::float8 AS map_y,
  s.anchor_x::float8 AS anchor_x, s.anchor_y::float8 AS anchor_y, s.unlock_after, s.pass_percent, s.reward_xp, s.reward_gold, s.card_code, s.badge_code, s.version, s.status, s.review_note,
  (jsonb_typeof(s.content->'battle') = 'object') AS has_battle, s.content->'battle'->>'mode' AS battle_mode,
  (s.content ? 'world' AND jsonb_typeof(s.content->'world') = 'object') AS has_world, jsonb_array_length(s.content->'cards')::int AS cards_total`;
const SESSION_COLS = 'id::int AS id, user_id, stage_id, kind, status, seq, state, result, started_at';
/** Ấn của một thẻ Binh thư đang lưu cho học sinh */
interface SealMark { s?: 'vang' | 'son'; m?: 1 }
const XP = { lesson: 10, practice: 30, explore: 20, battle: 50, review: 5 };
const COUNCIL_TARGET = 6;
const COUNCIL_LIMIT_S = 10;
/** Đồng Hồ Cát Ngưng Đọng ở Hội đồng quân sự: thêm 10 giây cho câu đang làm */
const COUNCIL_ADD_S = 10;
/** Lượt trả lời chậm do mạng: vẫn chấm theo câu trả lời nếu tới máy chủ trong 1,5 giây sau khi hết giờ */
const COUNCIL_GRACE_MS = 1500;
/** Giới hạn số câu của một lượt Hội đồng (phòng vòng lặp vô tận khi em cứ để hết giờ) */
const COUNCIL_MAX_SLOTS = 60;
const FISH_CASTS = 3;
/** Gợi ý câu được ở bước Quân lệnh: các vật phẩm hỗ trợ học tập của Cửa hàng dùng được trong Hội đồng quân sự */
export const FISH_POOL = ['goi-y-50-50', 'luot-thu-lai', 'cuon-su-goi-mo', 'dong-bang-gio'] as const;
export type FishCode = (typeof FISH_POOL)[number];
const FISH_INFO: Record<FishCode, { name: string; badge: string; description: string; color: string }> = {
  'goi-y-50-50': { name: 'Gợi ý 50/50', badge: 'Loại bớt phương án sai', description: 'Gạch bỏ một nửa số phương án sai của câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm.', color: '#7c3aed' },
  'luot-thu-lai': { name: 'Khiên Cơ Hội Thứ Hai', badge: 'Chọn lại khi nhầm', description: 'Đỡ 1 lần chọn nhầm: phương án sai vừa chọn bị gạch, em được chọn lại và đồng hồ đếm lại từ đầu.', color: '#b91c1c' },
  'cuon-su-goi-mo': { name: 'Cuộn Sử Gợi Mở', badge: 'Gợi ý sử liệu', description: 'Mở mục tiêu bài học và đoạn bối cảnh từ thẻ Binh thư liên quan (không lộ đáp án).', color: '#15803d' },
  'dong-bang-gio': { name: 'Đồng Hồ Cát Ngưng Đọng', badge: '+10 giây', description: 'Cộng thêm 10 giây vào đồng hồ của câu đang làm ở Hội đồng quân sự.', color: '#0284c7' },
};
const fishInfo = (code: FishCode) => ({ code, ...FISH_INFO[code] });
/** Thay đổi của thế giới khối chung: chỉ phát cho cả phòng sau khi giao dịch đã ghi xong */
type WorldPending = { room: number; kind: 'take'; x: number; z: number } | { room: number; kind: 'block'; placed: { x: number; z: number; block: string; zone: string; by: number }; removed: { x: number; z: number } | null };
/** Lựa chọn khi tự tạo nhân vật trong thế giới khối (lưu hk_players.appearance.saga_world_look) */
export const WORLD_LOOK = {
  gender: ['nam', 'nu'], robe: ['#8b6b4c', '#2f5f8f', '#1d7a68', '#6a4c9c', '#b8261b', '#3f4a5a'], hat: ['none', 'non', 'khan', 'helmet'], skin: ['#f9d8bb', '#eec39a', '#d9a676', '#b98258'],
} as const;
export type WorldLook = { gender: 'nam' | 'nu'; robe: string; hat: string; skin: string };
const DEFAULT_LOOK: WorldLook = { gender: 'nam', robe: '#2f5f8f', hat: 'non', skin: '#f9d8bb' };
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
const WORLD_TITLE_PRICE: Record<string, number> = {
  'nguoi-giu-lang': 120,
  'dong-long-giu-nuoc': 160,
};
/** 18 dải danh hiệu vẽ tay: toàn bộ đổi bằng vàng tại Cửa hàng */
const EXTRA_TITLES: LookDef[] = [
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
 * 5 Sách lược hỗ trợ học tập Đông A (tham khảo cơ chế học tập công bằng từ Quizizz, Duolingo, Gimkit & Classcraft):
 * lưu số lượng và thời hạn x2 KN trong hk_players.appearance.saga_boosters (không thêm bảng, trừ vàng qua sổ cái hk_gold_ledger).
 * Không bao giờ bán đáp án hay điểm số — chỉ hỗ trợ suy luận, quản lý thời gian, sửa sai an toàn và duy trì động lực học.
 */
export type StudyBoosterCode = 'luot-thu-lai' | 'dong-bang-gio' | 'nhan-doi-kn' | 'cuon-su-goi-mo' | 'bao-ve-chuoi-cau';
interface StudyBoosterDef {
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
}
export const STUDY_BOOSTERS: readonly StudyBoosterDef[] = [
  {
    code: 'luot-thu-lai',
    name: 'Khiên Cơ Hội Thứ Hai',
    badge: 'Chọn lại khi nhầm',
    description: 'Đỡ 1 lần chọn nhầm ở câu Trắc nghiệm, Chiến thuật hoặc Bản đồ: gạch bỏ phương án sai vừa chọn để em suy nghĩ chọn lại thêm 1 lần.',
    where: 'Hội đồng quân sự & Câu hỏi ôn tập',
    inspired_by: 'Immunity · Quizizz',
    price: 40,
    max_qty: 5,
    color: '#b91c1c',
  },
  {
    code: 'dong-bang-gio',
    name: 'Đồng Hồ Cát Ngưng Đọng',
    badge: '+30 giây suy nghĩ',
    description: 'Cộng thêm +30 giây vào đồng hồ cho câu đang làm trong lượt Câu hỏi ôn tập tính giờ, giúp em bình tĩnh đọc kỹ dữ kiện lịch sử.',
    where: 'Câu hỏi ôn tập tính giờ',
    inspired_by: 'Time Freeze · Quizizz & Classcraft',
    price: 35,
    max_qty: 5,
    color: '#0284c7',
  },
  {
    code: 'nhan-doi-kn',
    name: 'Cổ Vũ Hào Khí (x2 KN)',
    badge: 'x2 KN · 15 phút',
    description: 'Nhân đôi điểm kinh nghiệm (x2 KN) trong 15 phút học tập trung — áp dụng cho Hội đồng quân sự, Câu hỏi ôn tập và Xuất trận.',
    where: 'Kích hoạt ở Cửa hàng / Kho đồ / khi học',
    inspired_by: 'XP Boost · Duolingo & 2X · Quizizz',
    price: 60,
    max_qty: 3,
    color: '#d97706',
    activatable: true,
  },
  {
    code: 'cuon-su-goi-mo',
    name: 'Cuộn Sử Gợi Mở',
    badge: 'Gợi ý sử liệu',
    description: 'Mở mục tiêu bài học, nguồn sử liệu và đoạn bối cảnh từ thẻ Binh thư liên quan (tuyệt đối không lộ đáp án) để em tự suy luận.',
    where: 'Hội đồng quân sự & Câu hỏi ôn tập',
    inspired_by: 'Study Cue · Classcraft',
    price: 30,
    max_qty: 8,
    color: '#15803d',
  },
  {
    code: 'bao-ve-chuoi-cau',
    name: 'Bùa Giữ Chuỗi Đúng',
    badge: 'Giữ chuỗi câu đúng',
    description: 'Bảo vệ chuỗi câu trả lời đúng liên tiếp trong lượt Câu hỏi ôn tập — nếu lỡ sai 1 câu, chuỗi đúng không bị đặt lại về 0.',
    where: 'Câu hỏi ôn tập',
    inspired_by: 'Streak Saver · Quizizz & Insurance · Gimkit',
    price: 45,
    max_qty: 5,
    color: '#0f766e',
  },
];
const XP_BOOST_MS = 15 * 60_000;
const REVIEW_SIZE = 10;
const REVIEW_GRACE_MS = 3000;
/** Thời gian tối đa đọc lời giải thích của câu trước khi trình duyệt không báo "đã mở câu": quá mức này đồng hồ của câu vẫn tính */
const REVIEW_READ_MS = 90_000;
const REVIEW_KINDS: ItemKind[] = ['quiz', 'tactic', 'sequence', 'locate'];
const notFound = (what: string): NotFoundException => new NotFoundException(`Không tìm thấy ${what}`);
const isObj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);

@Injectable()
export class SagaService {
  constructor(private readonly db: DatabaseService, private readonly game: GameService, private readonly hub: WorldHub) {}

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

  /** Thẻ Binh thư em đã nhặt ở từng chặng (lưu trong hk_players.appearance.saga_lore để không đổi cấu trúc bảng) */
  private async loreMap(q: Q, userId: number): Promise<Map<number, string[]>> {
    return this.loreIn((await q<{ appearance: unknown }>('SELECT appearance FROM hk_players WHERE user_id = $1', [userId]))[0]?.appearance);
  }

  private loreIn(look: unknown): Map<number, string[]> {
    const raw = isObj(look) ? look.saga_lore : null;
    const out = new Map<number, string[]>();
    if (isObj(raw)) {
      for (const [k, v] of Object.entries(raw)) {
        const id = Number(k);
        if (Number.isInteger(id) && Array.isArray(v)) out.set(id, v.filter((x): x is string => typeof x === 'string'));
      }
    }
    return out;
  }

  /**
   * Ấn của từng thẻ ở một chặng (hk_players.appearance.saga_seals): `s` = ấn đã đóng (vàng: đúng ngay lần đầu; son: đúng sau khi đọc lại),
   * `m` = lần này đã chọn sai, nên chọn đúng tiếp theo chỉ được ấn son
   */
  private async sealMarks(q: Q, userId: number, stageId: number): Promise<Record<string, SealMark>> {
    return this.sealsIn((await q<{ appearance: unknown }>('SELECT appearance FROM hk_players WHERE user_id = $1', [userId]))[0]?.appearance, stageId);
  }

  private sealsIn(look: unknown, stageId: number): Record<string, SealMark> {
    const raw = isObj(look) && isObj(look.saga_seals) ? look.saga_seals[String(stageId)] : null;
    const out: Record<string, SealMark> = {};
    if (isObj(raw)) for (const [card, v] of Object.entries(raw)) if (isObj(v)) out[card] = { ...(v.s === 'vang' || v.s === 'son' ? { s: v.s } : {}), ...(v.m ? { m: 1 } : {}) };
    return out;
  }

  /** Lượt câu cá của lần nhận Quân lệnh gần nhất ở từng chặng (hk_players.appearance.saga_fish) */
  private parseFish(raw: unknown): Record<string, FishRun> {
    const out: Record<string, FishRun> = {};
    if (!isObj(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
      if (!Number.isInteger(Number(k)) || !isObj(v)) continue;
      const casts = (Array.isArray(v.casts) ? v.casts : []).filter((c: unknown): c is FishCode => (FISH_POOL as readonly unknown[]).includes(c)).slice(0, FISH_CASTS);
      const bag: Partial<Record<FishCode, number>> = {};
      if (isObj(v.bag)) for (const code of FISH_POOL) { const n = Number(v.bag[code]); if (Number.isInteger(n) && n > 0) bag[code] = Math.min(n, FISH_CASTS); }
      out[k] = { casts, bag, at: typeof v.at === 'string' ? v.at : '' };
    }
    return out;
  }

  private async fishMap(q: Q, userId: number): Promise<Map<number, FishRun>> {
    const raw = ((await q<{ appearance: Record<string, any> }>('SELECT appearance FROM hk_players WHERE user_id = $1', [userId]))[0]?.appearance ?? {}).saga_fish;
    return new Map(Object.entries(this.parseFish(raw)).map(([k, v]) => [Number(k), v]));
  }

  /** Số câu đã sai còn chờ ôn của từng chặng */
  private async dueByStage(q: Q, userId: number): Promise<Map<number, number>> {
    const rows = await q<{ stage_id: number; n: number }>(
      'SELECT i.stage_id, count(*)::int AS n FROM hk_saga_review r JOIN hk_saga_items i ON i.id = r.item_id WHERE r.user_id = $1 AND r.cleared_at IS NULL AND i.is_active GROUP BY i.stage_id', [userId]);
    return new Map(rows.map((r) => [r.stage_id, r.n]));
  }

  /** Chặng bị khóa khi chặng điều kiện (đã công bố) chưa hoàn thành; điều kiện trỏ tới chặng chưa công bố thì không khóa để học sinh không bị kẹt */
  private lockOf(stage: StageBrief, all: StageBrief[], progress: Map<number, ProgressRow>): string | null {
    if (!stage.unlock_after) return null;
    const need = all.find((s) => s.code === stage.unlock_after);
    if (!need || progress.get(need.id)?.completed_at) return null;
    return `Hoàn thành chặng “${need.title}” để mở`;
  }

  private stateOf(_stage: StageBrief, p: ProgressRow | undefined, lock: string | null, due: number, loreCount = 0): StageState {
    // "cần ôn": còn câu đã sai chưa ôn lại, hoặc phần nhập vai phải xem gợi ý / làm sai từ ba lần trở lên
    if (p?.completed_at) return due > 0 || p.explore_hints + p.explore_mistakes >= 3 ? 'review' : 'done';
    if (lock) return 'locked';
    return loreCount > 0 || (p && (p.lesson_done_at || p.practice_tries > 0)) ? 'learning' : 'ready';
  }

  /**
   * Vòng 5 bước của một chặng: 1. Quân lệnh → 2. Học thẻ Binh thư (khắc ấn) → 3. Hội đồng quân sự (đúng đủ số câu)
   * → 4. Xuất trận (nếu chặng có trận) → 5. Sử quan tổng kết. Thế giới khối 3D là phần khám phá thêm, không bắt buộc.
   */
  private steps(stage: StageBrief, p: ProgressRow | undefined, locked: boolean, fished = false) {
    // 30/11/2026: bước 1 Quân lệnh = nghe Rồng Con (trước là Sửu Nhi) kể nguồn gốc, nhận lệnh rồi câu đủ 3 gợi ý; xong mới học thẻ (chặng đã học trước đó coi như đã nhận lệnh)
    const order = locked ? 'locked' : fished || p?.lesson_done_at || p?.completed_at ? 'done' : 'ready';
    const lesson = p?.lesson_done_at ? 'done' : locked || order !== 'done' ? 'locked' : 'ready';
    const practice = p?.practice_passed_at ? 'done' : lesson === 'done' ? 'ready' : 'locked';
    const battle = !stage.has_battle ? 'none' : p?.battle_won_at ? 'done' : practice === 'done' ? 'ready' : 'locked';
    const summary = p?.completed_at ? 'done' : 'locked';
    const world = !stage.has_world ? 'none' : p?.explore_done_at ? 'done' : practice === 'done' ? 'ready' : 'locked';
    const next = locked ? null : order !== 'done' ? 'order' : lesson !== 'done' ? 'lesson' : practice !== 'done' ? 'practice' : battle === 'ready' ? 'battle' : p?.completed_at ? 'summary' : 'battle';
    return { order, lesson, practice, battle, summary, world, explore: world, next };
  }

  private brief(stage: StageBrief, all: StageBrief[], progress: Map<number, ProgressRow>, due: Map<number, number>, lore: Map<number, string[]> = new Map(), fish: Map<number, FishRun> = new Map()) {
    const p = progress.get(stage.id);
    const lock = this.lockOf(stage, all, progress);
    const inCampaign = all.filter((s) => s.campaign_no === stage.campaign_no);
    const have = p?.lesson_done_at ? stage.cards_total : Math.min(stage.cards_total, (lore.get(stage.id) ?? []).length);
    return {
      id: stage.id, code: stage.code, campaign_no: stage.campaign_no, position: stage.position, order: inCampaign.findIndex((s) => s.id === stage.id) + 1, title: stage.title, place: stage.place,
      date_label: stage.date_label, kind: stage.kind, icon: stage.icon, summary: stage.summary, map_x: stage.map_x, map_y: stage.map_y, anchor_x: stage.anchor_x, anchor_y: stage.anchor_y,
      has_battle: stage.has_battle, battle_mode: stage.battle_mode, has_world: stage.has_world, state: this.stateOf(stage, p, lock, due.get(stage.id) ?? 0, have), lock_reason: p?.completed_at ? null : lock,
      stars: p?.stars ?? 0, knowledge_percent: p?.practice_best ?? 0, battle_stars: p?.battle_stars ?? 0, review_due: due.get(stage.id) ?? 0,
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
    const [quests, all, progress, due, lore, maps, fish, streakChest, wardrobe] = await Promise.all([
      this.game.quests(user), this.stages(q), this.progressMap(q, user.id), this.dueByStage(q, user.id), this.loreMap(q, user.id),
      q<Record<string, any>>('SELECT campaign_no, title, short_title, years, enemy, places, summary FROM hk_saga_maps ORDER BY campaign_no'),
      this.fishMap(q, user.id), this.streakChestState(q, user.id, hud.streak.current), this.wardrobe(q, user, true),
    ]);
    const briefs = all.map((s) => this.brief(s, all, progress, due, lore, fish));
    const campaigns = maps.map((m) => {
      const list = briefs.filter((b) => b.campaign_no === m.campaign_no);
      const done = list.filter((b) => b.state === 'done' || b.state === 'review').length;
      const started = list.some((b) => b.state !== 'ready' && b.state !== 'locked');
      return { ...m, stages: list.length, done, stars: list.reduce((n, b) => n + b.stars, 0), max_stars: list.length * 3, percent: list.length ? Math.round((done / list.length) * 100) : 0,
        completed: list.length > 0 && done === list.length, is_new: list.length > 0 && !started, available: list.length > 0 };
    });
    const next = briefs.find((b) => b.state === 'learning') ?? briefs.find((b) => b.state === 'ready') ?? null;
    const daily = (quests.daily as Array<Record<string, any>>).find((d) => !d.completed_at) ?? (quests.daily as Array<Record<string, any>>)[0] ?? null;
    const dailyDone = (quests.daily as Array<Record<string, any>>).filter((d) => d.completed_at).length;
    return {
      learner: { name: user.nickname || user.full_name, full_name: user.full_name, avatar_url: user.avatar_url, class_name: user.class_name },
      hud: { level: hud.level, gold: hud.gold, xp: hud.xp, streak: hud.streak, daily: hud.daily, unseen_celebrations: hud.unseen_celebrations },
      campaigns, next: next ? { stage_id: next.id, title: next.title, campaign_no: next.campaign_no, state: next.state } : null,
      daily: daily ? { title: daily.title, progress: daily.progress, target: daily.target, done: Boolean(daily.completed_at), reward_xp: daily.reward_xp, reward_gold: daily.reward_gold, done_count: dailyDone, total: (quests.daily as unknown[]).length } : null,
      review_due: [...due.values()].reduce((n, x) => n + x, 0), totals: { stages: briefs.length, done: briefs.filter((b) => b.state === 'done' || b.state === 'review').length },
      look: wardrobe.equipped,
      equipment: hud.appearance,
      streak_chest: streakChest,
    };
  }

  async campaign(user: UserRow, campaignNo: number) {
    const q = this.read;
    const [maps, all, progress, due, lore, fish, opened] = await Promise.all([
      q<Record<string, any>>('SELECT campaign_no, title, short_title, years, enemy, places, summary, image_key, image_url, image_w, image_h, credit, credit_url FROM hk_saga_maps WHERE campaign_no = $1', [campaignNo]),
      this.stages(q), this.progressMap(q, user.id), this.dueByStage(q, user.id), this.loreMap(q, user.id), this.fishMap(q, user.id), this.openedChests(q, user.id),
    ]);
    const map = maps[0];
    if (!map) throw notFound('cuộc kháng chiến');
    const stages = all.filter((s) => s.campaign_no === campaignNo).map((s) => this.brief(s, all, progress, due, lore, fish));
    const done = stages.filter((s) => s.state === 'done' || s.state === 'review').length;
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
    const isDone = (st: { state: string }) => st.state === 'done' || st.state === 'review';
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
      case 'rank': return 'Đỗ Trạng nguyên (đủ sao cả ba phần)';
      default: return n.text;
    }
  }

  /** Bậc Khoa bảng 0..4 theo 3 cuộc kháng chiến 1258 / 1285 / 1287–1288 (khớp frontend/lib/scholar-rank.ts) */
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
    const [player, chests, all, progress, owned, awards] = await Promise.all([
      view ? this.game.peek(q, user) : this.game.fresh(q, user), this.openedChests(q, user.id), this.stages(q), this.progressMap(q, user.id),
      q<{ card_code: string }>('SELECT card_code FROM hk_saga_user_cards WHERE user_id = $1', [user.id]), this.awardsOf(q, user),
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
      ...WORLD_TITLES.map((t) => {
        const earned = awards.has(`title:${t.code}`);
        const bought = boughtSet.has(`title:${t.code}`);
        const unlocked = earned || bought;
        return {
          code: t.code, name: t.name, rarity: t.rarity as Rarity, need: t.need, price: WORLD_TITLE_PRICE[t.code] ?? 140, unlocked,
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
      if (gold < price) throw new ConflictException(`Chưa đủ vàng: cần ${price}, em đang có ${gold}`);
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
      qty[def.code] = Number.isFinite(n) && n > 0 ? Math.min(def.max_qty, n) : 0;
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
        throw new ConflictException(`Em chỉ giữ tối đa ${def.max_qty} “${def.name}” trong Kho đồ`);
      }
      if (gold < def.price) {
        throw new ConflictException(`Chưa đủ vàng: cần ${def.price}, em đang có ${gold}`);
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
    if (code !== 'nhan-doi-kn') throw new BadRequestException('Vật phẩm này được dùng trực tiếp trong Hội đồng quân sự hoặc Câu hỏi ôn tập');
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
    const inv = (await q<{ item_id: number; qty: number }>(
      "SELECT i.item_id, i.qty FROM hk_inventory i JOIN hk_shop_items s ON s.id = i.item_id WHERE i.user_id = $1 AND s.kind = 'hint' AND i.qty > 0 ORDER BY i.item_id LIMIT 1 FOR UPDATE",
      [userId],
    ))[0];
    if (!inv) throw new ConflictException('Em đã hết Gợi ý 50/50. Ghé Cửa hàng để đổi thêm nhé!');
    await q('UPDATE hk_inventory SET qty = qty - 1 WHERE user_id = $1 AND item_id = $2', [userId, inv.item_id]);
    const total = (await q<{ n: string }>("SELECT COALESCE(sum(i.qty), 0) AS n FROM hk_inventory i JOIN hk_shop_items s ON s.id = i.item_id WHERE i.user_id = $1 AND s.kind = 'hint'", [userId]))[0];
    return Number(total?.n ?? 0);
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

  private async applySessionBooster(
    q: Q,
    user: UserRow,
    mode: 'practice' | 'review' | 'council',
    st: PracticeState | ReviewState | CouncilState,
    slot: SlotState & { served_at?: number | null; limit_s?: number },
    item: ItemRow & { stage_id: number },
    booster: string,
    stageId?: number,
  ): Promise<Record<string, unknown>> {
    if (slot.done) throw new ConflictException('Câu này đã hoàn thành rồi');
    // Hội đồng quân sự: dùng gợi ý trong túi câu cá của chặng trước (miễn phí), hết túi mới trừ vật phẩm trong kho
    const pay = async (code: 'goi-y-50-50' | StudyBoosterCode): Promise<{ left: number | null; from_bag: boolean; bag_left?: number }> => {
      if (mode === 'council' && stageId) {
        const bagLeft = await this.takeFromBag(q, user, stageId, code);
        if (bagLeft !== null) return { left: null, from_bag: true, bag_left: bagLeft };
      }
      return { left: code === 'goi-y-50-50' ? await this.consumeHint5050(q, user.id) : await this.consumeStudyBooster(q, user, code), from_bag: false };
    };
    if (booster === 'goi-y-50-50') {
      if (!['quiz', 'tactic', 'locate'].includes(item.kind)) throw new BadRequestException('Gợi ý 50/50 dùng cho câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm');
      const curElim = new Set(slot.eliminated ?? []);
      let wrongs: string[] = [];
      if (item.kind === 'quiz') {
        const d = item.data as QuizData;
        wrongs = d.options.filter((o) => o.id !== d.correct && !curElim.has(o.id)).map((o) => o.id);
      } else if (item.kind === 'tactic') {
        const d = item.data as TacticData;
        wrongs = d.options.filter((o) => o.score < 2 && !curElim.has(o.id)).map((o) => o.id);
      } else {
        const d = item.data as LocateData;
        wrongs = d.spots.filter((s) => s.id !== d.correct && !curElim.has(s.id)).map((s) => s.id);
      }
      if (wrongs.length < 2) throw new ConflictException('Câu này đã rút gọn tối đa phương án rồi');
      const paid = await pay('goi-y-50-50');
      const dropCount = Math.max(1, Math.floor(wrongs.length / 2));
      const dropped = wrongs.slice(0, dropCount);
      slot.eliminated = [...curElim, ...dropped];
      return { booster, item_id: item.id, eliminated: slot.eliminated, ...paid };
    }
    if (booster === 'luot-thu-lai') {
      if (!['quiz', 'tactic', 'locate'].includes(item.kind)) throw new BadRequestException('Khiên Cơ Hội Thứ Hai dùng cho câu Trắc nghiệm, Chiến thuật hoặc Chọn địa điểm');
      if (slot.second_chance) throw new ConflictException('Khiên Cơ Hội Thứ Hai đã bật cho câu này rồi');
      const paid = await pay('luot-thu-lai');
      slot.second_chance = true;
      return { booster, item_id: item.id, second_chance: true, ...paid };
    }
    if (booster === 'cuon-su-goi-mo') {
      if (slot.cue) throw new ConflictException('Em đã mở Cuộn Sử Gợi Mở cho câu này rồi');
      const paid = await pay('cuon-su-goi-mo');
      slot.cue = await this.buildStudyCue(q, item);
      return { booster, item_id: item.id, cue: slot.cue, ...paid };
    }
    if (booster === 'dong-bang-gio') {
      if (mode === 'practice') throw new BadRequestException('Đồng Hồ Cát Ngưng Đọng dùng trong lượt Câu hỏi ôn tập hoặc Hội đồng quân sự tính giờ');
      if (mode === 'council' && slot.served_at === null) throw new ConflictException('Câu này chưa bắt đầu tính giờ');
      const paid = await pay('dong-bang-gio');
      const add = mode === 'council' ? COUNCIL_ADD_S : 30;
      slot.limit_s = (slot.limit_s ?? (mode === 'council' ? COUNCIL_LIMIT_S : 20)) + add;
      return { booster, item_id: item.id, added_s: add, limit_s: slot.limit_s, ...paid };
    }
    if (booster === 'bao-ve-chuoi-cau') {
      if (mode !== 'review') throw new BadRequestException('Bùa Giữ Chuỗi Đúng dùng trong lượt Câu hỏi ôn tập');
      const rv = st as ReviewState;
      if (rv.streak_shield) throw new ConflictException('Bùa Giữ Chuỗi Đúng đang bảo vệ lượt ôn này rồi');
      const paid = await pay('bao-ve-chuoi-cau');
      rv.streak_shield = true;
      return { booster, item_id: item.id, streak_shield: true, ...paid };
    }
    throw new BadRequestException('Vật phẩm hỗ trợ không hợp lệ');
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
    const [stage, all, progress, due, lore, fish, items, cards] = await Promise.all([
      this.stage(q, stageId), this.stages(q), this.progressMap(q, user.id), this.dueByStage(q, user.id), this.loreMap(q, user.id), this.fishMap(q, user.id),
      q<{ kind: ItemKind; n: number }>("SELECT kind, count(*)::int AS n FROM hk_saga_items WHERE stage_id = $1 AND is_active AND usage IN ('practice', 'both') GROUP BY kind ORDER BY kind", [stageId]),
      q<Record<string, any>>('SELECT code, name, title, rarity, portrait FROM hk_saga_cards WHERE code = (SELECT card_code FROM hk_saga_stages WHERE id = $1)', [stageId]),
    ]);
    const brief = this.brief(stage, all, progress, due, lore, fish);
    const run = fish.get(stage.id);
    const p = progress.get(stage.id);
    const card = cards[0] ?? null;
    const next = all.find((s) => s.unlock_after === stage.code) ?? null;
    const orderText = stage.content.explore?.intro ? { by: 'Lời dẫn', text: stage.content.explore.intro } : null;
    return {
      ...brief, objectives: stage.content.objectives, cards_count: stage.content.cards.length, pass_percent: stage.pass_percent, order_text: orderText,
      practice: { items: items.reduce((n, i) => n + i.n, 0), kinds: items.map((i) => ({ kind: i.kind, label: KIND_LABEL[i.kind], count: i.n })), best: p?.practice_best ?? 0, tries: p?.practice_tries ?? 0, passed: Boolean(p?.practice_passed_at) },
      explore: { title: stage.content.explore.title, done: Boolean(p?.explore_done_at), hints: p?.explore_hints ?? 0, mistakes: p?.explore_mistakes ?? 0, world: stage.has_world },
      battle: stage.content.battle ? { title: stage.content.battle.title, mode: stage.content.battle.mode, best: p?.battle_best ?? 0, stars: p?.battle_stars ?? 0, tries: p?.battle_tries ?? 0, won: Boolean(p?.battle_won_at) } : null,
      rewards: { xp: stage.reward_xp, gold: stage.reward_gold, card: card ? { ...card, hidden: !p?.completed_at } : null, has_badge: Boolean(stage.badge_code) },
      completed_at: p?.completed_at ?? null, unlocks_next: next ? { id: next.id, title: next.title } : null,
      // bước 1 Quân lệnh: câu chuyện nguồn gốc + lượt câu cá; bước 3: luật Hội đồng mới (đúng đủ 6 câu, mỗi câu 10 giây)
      quan_lenh: { story: storyView(stage.content, stage), casts: (run?.casts ?? []).map(fishInfo), total: FISH_CASTS, done: brief.steps.order === 'done' && (run?.casts.length ?? 0) >= FISH_CASTS, bag: run?.bag ?? {} },
      council: { target: COUNCIL_TARGET, limit_s: COUNCIL_LIMIT_S },
    };
  }

  // ------------------------------------------------------------------ Học thẻ Binh thư (khắc ấn)
  async lesson(user: UserRow, stageId: number) {
    const [{ stage, progress }, map, marks] = await Promise.all([this.openStage(this.read, user, stageId), this.loreMap(this.read, user.id), this.sealMarks(this.read, user.id, stageId)]);
    const validIds = stage.content.cards.map((c) => c.id);
    const lore = progress?.lesson_done_at ? validIds : (map.get(stage.id) ?? []).filter((id) => validIds.includes(id));
    await logEvent(this.db, user, 'view_lesson', 'saga_stage', stage.id);
    return {
      stage: { id: stage.id, title: stage.title, place: stage.place, date_label: stage.date_label, campaign_no: stage.campaign_no }, ...lessonView(stage.content), lore, world: stage.has_world, done: Boolean(progress?.lesson_done_at),
      seals: Object.fromEntries(validIds.map((id) => [id, marks[id]?.s ?? null])), reward_xp: XP.lesson,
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

  /** Khóa dòng tiến độ và dòng người chơi trong một lượt; dòng người chơi chứa sẵn thẻ đã xong, ấn và túi câu cá (hk_players.appearance) */
  private async learning(q: Q, user: UserRow, stageId: number): Promise<{ p: ProgressRow; look: Record<string, any> }> {
    const [p, player] = await Promise.all([this.lockProgress(q, user, stageId), this.game.fresh(q, user)]);
    const look: unknown = player.appearance;
    return { p, look: isObj(look) ? look : {} };
  }

  /**
   * Khắc ấn một thẻ Binh thư (bước 2, 03/12/2026): chọn đúng chữ còn thiếu thì thẻ được đóng ấn – đúng ngay lần đầu là ấn vàng, sai rồi mới đúng là ấn son
   * (khắc lại sau đó vẫn lấy được ấn vàng). Chọn sai chỉ ghi nhận, em đọc lại thẻ rồi chọn tiếp. Đủ thẻ thì xong bước và mở Hội đồng quân sự.
   * Khắc lại thẻ đã có ấn là trò "Bắt lỗi Rồng Con" (04/12/2026): `line` = câu em cho là Rồng Con kể sai, để không lặp câu điền cũ; luật ấn vàng / son giữ nguyên.
   */
  async collectLore(user: UserRow, stageId: number, cardId: string, answer?: string, line?: number) {
    return this.db.tx(async (q) => {
      const { stage } = await this.openStage(q, user, stageId);
      const validIds = stage.content.cards.map((c) => c.id);
      const card = stage.content.cards.find((c) => c.id === cardId);
      if (!card) throw notFound('thẻ Binh thư');
      const { p, look } = await this.learning(q, user, stage.id);
      this.assertOrdered(stage.id, p, look);
      const existing = p.lesson_done_at ? validIds : (this.loreIn(look).get(stage.id) ?? []).filter((id) => validIds.includes(id));
      const marks = this.sealsIn(look, stage.id);
      const old = marks[cardId] ?? {};
      const put = (key: 'saga_lore' | 'saga_seals', value: unknown) => ({ [key]: { ...(isObj(look[key]) ? look[key] : {}), [String(stage.id)]: value } });
      const save = async (patch: Record<string, unknown>): Promise<void> => {
        if (Object.keys(patch).length) await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify(patch)]);
      };
      const slip = line === undefined ? null : card.slip;
      if (line !== undefined && !(slip && old.s)) throw new ConflictException('Em khắc ấn thẻ này trước rồi mới bắt lỗi Rồng Con nhé.');
      if (!slip && card.seal && !card.seal.options.some((o) => o.id === answer)) throw new BadRequestException('Bước học thẻ đã có cách chơi mới. Em tải lại trang rồi chọn một đáp án nhé.');
      if (slip ? line !== slip.wrong : card.seal && answer !== card.seal.correct) {
        if (!old.m) await save(put('saga_seals', { ...marks, [cardId]: { ...old, m: 1 } }));
        return { card: cardId, correct: false, seal: old.s ?? null, fresh: false, lore: existing, total: validIds.length, done: Boolean(p.lesson_done_at), first_done: false, xp: 0 };
      }
      const seal = old.s === 'vang' || !old.m ? 'vang' : 'son';
      const fresh = !existing.includes(cardId);
      const lore = fresh ? [...existing, cardId] : existing;
      await save({ ...(old.s !== seal || old.m ? put('saga_seals', { ...marks, [cardId]: { s: seal } }) : {}), ...(fresh ? put('saga_lore', lore) : {}) });
      const complete = validIds.every((id) => lore.includes(id));
      const xp = complete ? await this.finishLesson(q, user, stage, p) : 0;
      return { card: cardId, correct: true, seal, fresh, lore, total: validIds.length, done: complete, first_done: xp > 0, xp, ...(slip ? { fix: { said: slip.said, right: slip.right } } : {}) };
    });
  }

  async completeLesson(user: UserRow, stageId: number) {
    return this.db.tx(async (q) => {
      const { stage } = await this.openStage(q, user, stageId);
      const { p, look } = await this.learning(q, user, stage.id);
      this.assertOrdered(stage.id, p, look);
      // bước học thẻ chỉ xong khi mọi thẻ đã đóng ấn (collectLore); không có đường tắt bỏ qua câu hỏi
      const have = this.loreIn(look).get(stage.id) ?? [];
      if (!p.lesson_done_at && !stage.content.cards.every((c) => have.includes(c.id))) throw new ConflictException('Còn thẻ Binh thư chưa đóng ấn');
      const xp = await this.finishLesson(q, user, stage, p);
      return { done: true, first: !p.lesson_done_at, xp };
    });
  }

  /** Bước 2 chỉ mở sau khi nhận Quân lệnh và câu đủ 3 gợi ý (chặng đã học xong trước 30/11/2026 coi như đã nhận lệnh) */
  private assertOrdered(stageId: number, p: ProgressRow, look: Record<string, any>): void {
    if (p.lesson_done_at || p.completed_at) return;
    if ((this.parseFish(look.saga_fish)[String(stageId)]?.casts.length ?? 0) < FISH_CASTS) throw new ConflictException('Hãy nhận Quân lệnh và câu đủ 3 gợi ý ở bước 1 trước khi học thẻ');
  }

  /**
   * Câu cá ở bước Quân lệnh (30/11/2026, người dùng: "câu 3 lần, lần nào cũng dính, 3 gợi ý khác nhau để giúp Hội đồng quân sự"):
   * mỗi lần nhận lệnh được câu 3 lượt; máy chủ chọn ngẫu nhiên một gợi ý chưa có trong 4 vật phẩm hỗ trợ học tập của Cửa hàng.
   * Gợi ý vào túi riêng của chặng, chỉ dùng trong Hội đồng quân sự của chặng đó (không vào kho, không bán). `fresh`: lần câu đầu của một lần
   * nhận lệnh mới – lượt cũ đã câu đủ thì bắt đầu lượt mới (túi cũ được thay); lượt đang dở thì câu tiếp.
   */
  async fish(user: UserRow, stageId: number, fresh: boolean) {
    return this.db.tx(async (q) => {
      const { stage } = await this.openStage(q, user, stageId);
      const look: unknown = (await this.game.fresh(q, user)).appearance;
      const all = this.parseFish(isObj(look) ? look.saga_fish : null);
      const key = String(stage.id);
      let run = all[key];
      if (!run || (fresh && run.casts.length >= FISH_CASTS)) run = { casts: [], bag: {}, at: '' };
      if (run.casts.length >= FISH_CASTS) throw new ConflictException('Em đã câu đủ 3 lượt cho lần nhận lệnh này. Sang bước Học thẻ nhé!');
      const left = FISH_POOL.filter((c) => !run!.casts.includes(c));
      const code = left[randomInt(left.length)];
      run.casts.push(code);
      run.bag[code] = (run.bag[code] ?? 0) + 1;
      run.at = this.game.clock.now().toISOString();
      all[key] = run;
      await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_fish: all })]);
      const done = run.casts.length >= FISH_CASTS;
      if (done) await logEvent(null, user, 'saga_order', 'saga_stage', stage.id, null, { casts: run.casts }, null, q);
      return { cast: run.casts.length, total: FISH_CASTS, item: fishInfo(code), caught: run.casts.map(fishInfo), bag: run.bag, done };
    });
  }

  /** Lấy một gợi ý trong túi câu cá của chặng (miễn phí); trả số còn lại, null nếu túi không có gợi ý này */
  private async takeFromBag(q: Q, user: UserRow, stageId: number, code: string): Promise<number | null> {
    if (!(FISH_POOL as readonly string[]).includes(code)) return null;
    const row = (await q<{ appearance: Record<string, any> }>('SELECT appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
    const all = this.parseFish(row?.appearance?.saga_fish);
    const run = all[String(stageId)];
    const have = run?.bag[code as FishCode] ?? 0;
    if (!run || have <= 0) return null;
    run.bag[code as FishCode] = have - 1;
    await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_fish: all })]);
    return have - 1;
  }

  private async bagOf(q: Q, userId: number, stageId: number): Promise<Partial<Record<FishCode, number>>> {
    return (await this.fishMap(q, userId)).get(stageId)?.bag ?? {};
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
  async start(user: UserRow, stageId: number, kind: Exclude<SessionKind, 'review'>, restart = false, opts: { classId?: number } = {}) {
    return this.db.tx(async (q) => {
      const { stage } = await this.openStage(q, user, stageId);
      const [p, [active]] = await Promise.all([
        this.lockProgress(q, user, stage.id),
        q<SessionRow>(`SELECT ${SESSION_COLS} FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = $3 AND status = 'active' FOR UPDATE`, [user.id, stage.id, kind]),
      ]);
      // chặng đã chuyển sang thế giới khối (21/11/2026) mà phiên đang mở là cảnh 2D cũ: mở phiên mới thay vì tiếp tục cảnh cũ
      const legacy = (kind === 'explore' && Boolean(active) && Boolean(stage.content.world) && !isWorldState(active!.state))
        // Hội đồng quân sự đổi luật ngày 30/11/2026: phiên kiểu cũ đang mở thì mở phiên mới theo luật mới
        || (kind === 'practice' && Boolean(active) && (active!.state as { v?: number }).v !== 2);
      if (active && !restart && !legacy) return { ...(await this.view(q, user, active, stage)), resumed: true, events: [] };
      if (active) await q("UPDATE hk_saga_sessions SET status = 'abandoned', finished_at = now(), updated_at = now() WHERE id = $1", [active.id]);

      let state: Record<string, any>;
      let events: unknown[] = [];
      if (kind === 'practice') {
        if (!p.lesson_done_at) throw new ConflictException('Hãy học hết thẻ Binh thư ở bước 2 trước khi vào Hội đồng quân sự');
        state = await this.newCouncil(q, stage) satisfies CouncilState;
      } else if (kind === 'explore') {
        if (!p.practice_passed_at) throw new ConflictException(`Hãy trả lời đúng đủ ${COUNCIL_TARGET} câu ở Hội đồng quân sự trước khi khám phá thêm`);
        // chặng có nhiệm vụ thế giới khối: vào phòng chung của lớp em (mỗi lớp một phòng cho mỗi cuộc kháng chiến)
        const world = await this.worldOf(q, stage);
        state = world ? newWorld(await this.worldRoom(q, (await this.worldClass(q, user, opts.classId)).id, stage.campaign_no)) : newExplore();
      } else {
        if (!stage.content.battle) throw new ConflictException('Chặng này không có trận đánh');
        if (!p.practice_passed_at) throw new ConflictException(`Hãy trả lời đúng đủ ${COUNCIL_TARGET} câu ở Hội đồng quân sự trước khi xuất trận`);
        const made = stage.content.battle.mode === 'bachdang' ? createBachDang(stage.content.battle) : createTactics(stage.content.battle, p.practice_best);
        state = { v: 1, mode: stage.content.battle.mode, engine: made.state, knowledge: p.practice_best } satisfies BattleSessionState;
        events = made.events;
        await q('UPDATE hk_saga_progress SET battle_tries = battle_tries + 1, updated_at = now() WHERE user_id = $1 AND stage_id = $2', [user.id, stage.id]);
      }
      const row = (await q<SessionRow>(`INSERT INTO hk_saga_sessions (user_id, stage_id, kind, state) VALUES ($1, $2, $3, $4) RETURNING ${SESSION_COLS}`, [user.id, stage.id, kind, JSON.stringify(state)]))[0];
      return { ...(await this.view(q, user, row, stage)), resumed: false, events };
    });
  }

  private async owned(q: Q, user: UserRow, sessionId: number, lock: boolean): Promise<SessionRow> {
    const row = (await q<SessionRow>(`SELECT ${SESSION_COLS} FROM hk_saga_sessions WHERE id = $1 AND user_id = $2${lock ? ' FOR UPDATE' : ''}`, [sessionId, user.id]))[0];
    if (!row) throw notFound('phiên chơi');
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
    if (row.kind === 'practice' && (row.state as { v?: number }).v === 2 && stage) return this.councilView(q, user, row, stage, head);
    if (row.kind === 'practice' || row.kind === 'review') {
      const st = row.state as PracticeState | ReviewState;
      const items = await this.items(q, st.slots.map((s) => s.item_id));
      const index = st.slots.findIndex((s) => !s.done);
      const stageTitles = row.kind === 'review' ? new Map((await this.stages(q)).map((s) => [s.id, s.title])) : null;
      return {
        ...head, pass_percent: stage?.pass_percent ?? null, index: index < 0 ? st.slots.length : index, total: st.slots.length,
        items: st.slots.map((slot) => {
          const item = items.get(slot.item_id)!;
          return { ...publicItem(item, slot), score: slot.done ? slot.score : null, stage_title: stageTitles?.get(item.stage_id) ?? null };
        }),
        ...(row.kind === 'review' ? { timer: this.reviewTimer(st as ReviewState), streak: (st as ReviewState).streak, streak_shield: Boolean((st as ReviewState).streak_shield) } : {}),
      };
    }
    if (row.kind === 'explore') {
      const p = (await q<ProgressRow>('SELECT * FROM hk_saga_progress WHERE user_id = $1 AND stage_id = $2', [user.id, stage!.id]))[0];
      const battle = stage!.content.battle ? { title: stage!.content.battle.title, mode: stage!.content.battle.mode, won: this.battleWon(p, row) } : null;
      if (isWorldState(row.state)) return { ...head, ...(await this.worldView(q, user, stage!, row.state)), battle };
      return { ...head, ...publicExplore(stage!.content.explore, row.state as ExploreState), battle };
    }
    const b = row.state as BattleSessionState;
    return { ...head, knowledge: b.knowledge, ...(b.mode === 'bachdang' ? publicBachDang(stage!.content.battle as BdScenario, b.engine as BdState) : publicTactics(stage!.content.battle as TacticsScenario, b.engine as TState)) };
  }

  /** Trận của chặng đã thắng kể từ khi mở cảnh khám phá này (hoặc chặng đã hoàn thành từ trước và đang chơi lại) */
  private battleWon(p: ProgressRow | undefined, explore: SessionRow): boolean {
    if (!p?.battle_won_at) return false;
    return Boolean(p.completed_at) || new Date(p.battle_won_at).getTime() >= new Date(explore.started_at).getTime();
  }

  private reviewTimer(st: ReviewState): { limit_s: number; left_ms: number } | null {
    const slot = st.slots.find((s) => !s.done);
    if (!slot || !slot.served_at) return null;
    return { limit_s: slot.limit_s, left_ms: Math.max(0, slot.limit_s * 1000 - (this.game.clock.now().getTime() - slot.served_at)) };
  }

  /**
   * Một lệnh của người chơi trong phiên. Kiểm tra chủ sở hữu, mã lệnh (gửi lặp trả lại kết quả cũ), số thứ tự (lệnh lệch trạng thái bị từ chối),
   * rồi mới xử lý; trạng thái mới, nhật ký lệnh, tiến độ và phần thưởng được ghi trong cùng một giao dịch.
   */
  async act(user: UserRow, sessionId: number, body: { action_id: string; seq: number; action: Record<string, any> }) {
    if (!isObj(body.action) || typeof body.action.type !== 'string') throw new BadRequestException('Lệnh không hợp lệ');
    const pending: WorldPending[] = [];
    const res = await this.db.tx(async (q) => {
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
      if (row.kind === 'practice' && (row.state as { v?: number }).v === 2) ({ outcome, finished } = await this.actCouncil(q, user, row, stage!, p!, body.action));
      else if (row.kind === 'practice') ({ outcome, finished } = await this.actPractice(q, user, row, stage!, p!, body.action));
      else if (row.kind === 'review') ({ outcome, finished } = await this.actReview(q, user, row, body.action));
      else if (row.kind === 'explore') ({ outcome, finished } = await this.actExplore(q, user, row, stage!, p!, body.action, pending));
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
    // thế giới chung: ô vừa thu hoạch chờ mọc lại, khối vừa đặt – phát cho cả phòng sau khi đã ghi xong
    for (const c of pending) {
      if (c.kind === 'take') this.hub.publish(c.room, 'world:node', { x: c.x, z: c.z, until: this.hub.take(c.room, c.x, c.z, this.worldNow()) });
      else this.hub.publish(c.room, 'world:block', { placed: c.placed, removed: c.removed });
    }
    return res;
  }

  // ------------------------------------------------------------------ luyện tập
  private async recordAnswer(q: Q, user: UserRow, item: ItemRow & { stage_id: number }, sessionId: number, mode: 'practice' | 'review', correct: boolean): Promise<void> {
    // câu tự sinh từ thẻ Binh thư (mã âm) không có dòng trong hk_saga_items: chỉ tính nhiệm vụ câu đúng, không ghi bảng trả lời / danh sách ôn
    if (item.id < 0) { if (correct) await this.game.onCorrectAnswer(q, user); return; }
    await q('INSERT INTO hk_saga_answers (user_id, item_id, stage_id, session_id, mode, correct) VALUES ($1, $2, $3, $4, $5, $6)', [user.id, item.id, item.stage_id, sessionId, mode, correct]);
    if (correct) {
      await this.game.onCorrectAnswer(q, user);
      if (mode === 'review') await q('UPDATE hk_saga_review SET cleared_at = now() WHERE user_id = $1 AND item_id = $2 AND cleared_at IS NULL', [user.id, item.id]);
    } else {
      await q(`INSERT INTO hk_saga_review (user_id, item_id) VALUES ($1, $2)
               ON CONFLICT (user_id, item_id) DO UPDATE SET wrong_count = hk_saga_review.wrong_count + 1, last_wrong_at = now(), cleared_at = NULL`, [user.id, item.id]);
    }
  }

  /** Giải thích và nguồn của một câu, chỉ gửi sau khi học sinh đã trả lời */
  private async explain(q: Q, item: ItemRow & { stage_id: number }): Promise<Record<string, unknown>> {
    const row = (await q<{ title: string; src: Record<string, any> | null; obj: Record<string, any> | null }>(
      `SELECT s.title, (SELECT x FROM jsonb_array_elements(s.content->'sources') x WHERE x->>'key' = $2 LIMIT 1) AS src,
              (SELECT x FROM jsonb_array_elements(s.content->'objectives') x WHERE x->>'id' = $3 LIMIT 1) AS obj
       FROM hk_saga_stages s WHERE s.id = $1`, [item.stage_id, item.source, item.objective]))[0];
    return { explanation: item.explanation, source: row?.src ?? null, objective_text: row?.obj?.text ?? null, stage_title: row?.title ?? null };
  }

  private async actPractice(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>) {
    const st = row.state as PracticeState;
    if (action.type === 'booster') {
      const slot = st.slots.find((s) => s.item_id === Number(action.item_id)) ?? (() => { throw new BadRequestException('Câu này không thuộc lượt luyện tập'); })();
      const item = (await this.items(q, [slot.item_id])).get(slot.item_id)!;
      const outcome = await this.applySessionBooster(q, user, 'practice', st, slot, item, String(action.booster ?? ''));
      return { outcome, finished: null };
    }
    if (action.type !== 'answer') throw new BadRequestException('Phần luyện tập chỉ nhận câu trả lời');
    const slot = st.slots.find((s) => s.item_id === Number(action.item_id)) ?? (() => { throw new BadRequestException('Câu này không thuộc lượt luyện tập'); })();
    const item = (await this.items(q, [slot.item_id])).get(slot.item_id)!;
    const graded = gradeItem(item, slot, action.answer);
    // Khiên Cơ Hội Thứ Hai: đỡ 1 lần chọn nhầm và gạch bỏ phương án sai vừa chọn để suy nghĩ lại
    if (graded.done && graded.score < 1 && slot.second_chance) {
      slot.done = false;
      slot.score = 0;
      slot.second_chance = false;
      const chosen = typeof graded.detail.chosen === 'string' ? graded.detail.chosen : null;
      if (chosen) slot.eliminated = [...new Set([...(slot.eliminated ?? []), chosen])];
      return {
        outcome: { item_id: item.id, done: false, correct: false, score: 0, detail: { shield_saved: true, chosen, eliminated: slot.eliminated ?? [] } },
        finished: null,
      };
    }
    let outcome: Record<string, any> = { item_id: item.id, ...graded };
    if (graded.done) {
      await this.recordAnswer(q, user, item, row.id, 'practice', graded.score >= 1);
      outcome = { ...outcome, ...(await this.explain(q, item)) };
    }
    if (!st.slots.every((s) => s.done)) return { outcome, finished: null };
    const t = tally(st.slots, stage.pass_percent);
    const firstPass = t.passed && !p.practice_passed_at;
    await q(`UPDATE hk_saga_progress SET practice_best = GREATEST(practice_best, $3), practice_tries = practice_tries + 1,
               practice_passed_at = COALESCE(practice_passed_at, CASE WHEN $4 THEN now() END), updated_at = now() WHERE user_id = $1 AND stage_id = $2`, [user.id, stage.id, t.percent, t.passed]);
    let xp = 0;
    const mult = await this.xpMultiplier(q, user.id);
    if (firstPass && (await this.game.awardXp(q, user, XP.practice * mult, 'practice', `hq:practice:${stage.id}`))) xp = XP.practice * mult;
    if (t.percent === 100) await this.game.bumpQuests(q, user, 'perfect_quizzes', 1);
    await logEvent(null, user, 'attempt_finish', 'saga_stage', stage.id, null, { percent: t.percent, passed: t.passed }, null, q);
    return { outcome, finished: { ...t, pass_percent: stage.pass_percent, best: Math.max(p.practice_best, t.percent), first_pass: firstPass, xp } };
  }

  // ------------------------------------------------------------------ Hội đồng quân sự (đúng đủ 6 câu, mỗi câu 10 giây)
  /** Câu hỏi của một ô: câu trong kho của chặng, hoặc câu điền chỗ trống của thẻ Binh thư (mã âm, không có dòng trong hk_saga_items) */
  private async councilItem(q: Q, stage: StageRow, slot: CouncilSlot): Promise<ItemRow & { stage_id: number }> {
    if (slot.gen) {
      const g = slot.gen;
      return { id: slot.item_id, stage_id: stage.id, kind: 'quiz', prompt: g.prompt, data: { options: g.options, correct: g.correct }, explanation: g.explanation, objective: g.objective, source: g.source } as ItemRow & { stage_id: number };
    }
    const item = (await this.items(q, [slot.item_id])).get(slot.item_id);
    if (!item) throw notFound('câu hỏi');
    return item;
  }

  /** Câu mới của Hội đồng: câu chưa hỏi của chặng → câu điền của một thẻ Binh thư chưa hỏi (chọn ngẫu nhiên) → hỏi lại câu đã sai lâu nhất (đổi thứ tự phương án) */
  private nextCouncilSlot(st: CouncilState, rows: ItemRow[], gens: CardQuiz[]): CouncilSlot | null {
    const seed = randomInt(2 ** 30);
    const base = { served_at: null, limit_s: COUNCIL_LIMIT_S };
    const fresh = rows.find((r) => !st.used.includes(`i:${r.id}`));
    if (fresh) { st.used.push(`i:${fresh.id}`); return { ...newSlot(fresh, seed), ...base, key: `i:${fresh.id}` }; }
    const left = gens.filter((g) => !st.used.includes(`g:${g.key}`));
    const gen = left.length ? left[seed % left.length] : null;
    const genId = -(st.slots.length + 1);
    if (gen) {
      st.used.push(`g:${gen.key}`);
      return { item_id: genId, kind: 'quiz', seed, done: false, score: 0, ...base, key: `g:${gen.key}`, gen };
    }
    const pending = new Set(st.slots.filter((y) => !y.done).map((y) => y.key));
    const solved = new Set(st.slots.filter((y) => y.done && y.score >= 1).map((y) => y.key));
    const asked = (k: string): number => st.slots.filter((y) => y.key === k).length;
    // câu sai chưa từng trả lời đúng; nếu câu sai nào cũng đã sửa được thì hỏi lại câu ít được hỏi nhất
    const again = st.slots.find((x) => x.done && x.score < 1 && !solved.has(x.key) && !pending.has(x.key))
      ?? [...st.slots].filter((x) => x.done && !pending.has(x.key)).sort((a, b) => asked(a.key) - asked(b.key))[0] ?? null;
    if (!again) return null;
    if (again.gen) return { item_id: genId, kind: 'quiz', seed, done: false, score: 0, ...base, key: again.key, gen: again.gen };
    const row = rows.find((r) => r.id === again.item_id);
    return row ? { ...newSlot(row, seed), ...base, key: again.key } : null;
  }

  private async councilPool(q: Q, stage: StageRow): Promise<{ rows: ItemRow[]; gens: CardQuiz[] }> {
    // lật thẻ ghép cặp cần nhiều lượt nên không hợp với đồng hồ 10 giây: chỉ dùng ở phần ôn tập
    const rows = await q<ItemRow>("SELECT id, kind, prompt, data, explanation, objective, source FROM hk_saga_items WHERE stage_id = $1 AND is_active AND usage IN ('practice', 'both') AND kind <> 'pairs' ORDER BY position", [stage.id]);
    return { rows, gens: cardQuizzes(stage.content) };
  }

  private async newCouncil(q: Q, stage: StageRow): Promise<CouncilState> {
    const { rows, gens } = await this.councilPool(q, stage);
    const st: CouncilState = { v: 2, target: COUNCIL_TARGET, slots: [], used: [] };
    while (st.slots.length < COUNCIL_TARGET) {
      const slot = this.nextCouncilSlot(st, rows, gens);
      if (!slot) break;
      st.slots.push(slot);
    }
    if (!st.slots.length) throw new ConflictException('Chặng này chưa có câu luyện tập');
    // trình duyệt không báo "đã mở câu" thì đồng hồ câu đầu vẫn tính từ lúc mở lượt (cộng thời gian đọc tối đa)
    st.slots[0].opened_at = this.game.clock.now().getTime();
    return st;
  }

  private councilTimer(slot: CouncilSlot | undefined): { limit_s: number; left_ms: number } | null {
    if (!slot || slot.served_at === null) return null;
    return { limit_s: slot.limit_s, left_ms: Math.max(0, slot.limit_s * 1000 - (this.game.clock.now().getTime() - slot.served_at)) };
  }

  private async councilView(q: Q, user: UserRow, row: SessionRow, stage: StageRow, head: Record<string, unknown>): Promise<Record<string, any>> {
    const st = row.state as CouncilState;
    const index = st.slots.findIndex((s) => !s.done);
    const right = st.slots.filter((s) => s.done && s.score >= 1).length;
    const answered = st.slots.filter((s) => s.done).length;
    const [bag, ...items] = await Promise.all([this.bagOf(q, user.id, stage.id), ...st.slots.map(async (slot) => ({
      ...publicItem(await this.councilItem(q, stage, slot), slot), score: slot.done ? slot.score : null, stage_title: null, points: slot.points ?? null, timeout: Boolean(slot.timeout), generated: Boolean(slot.gen),
    }))]);
    return {
      ...head, mode: 'council', pass_percent: null, target: st.target, right, answered, wrong: answered - right, points: st.slots.reduce((n, s) => n + (s.points ?? 0), 0),
      index: index < 0 ? st.slots.length : index, total: st.slots.length, items, timer: this.councilTimer(st.slots[index]), bag,
    };
  }

  private async actCouncil(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>) {
    const st = row.state as CouncilState;
    const index = st.slots.findIndex((s) => !s.done);
    const slot = st.slots[index];
    const now = this.game.clock.now().getTime();
    // "ready": câu đã hiện trên màn hình, đồng hồ 10 giây chạy từ đây (đọc lời giải thích câu trước không bị trừ giờ)
    if (action.type === 'ready') {
      if (!slot) throw new BadRequestException('Hội đồng đã hết câu');
      if (slot.served_at === null) slot.served_at = now;
      return { outcome: { ready: true, item_id: slot.item_id, timer: this.councilTimer(slot) }, finished: null };
    }
    if (!slot || slot.item_id !== Number(action.item_id)) throw new BadRequestException('Hãy trả lời câu đang hiển thị');
    const item = await this.councilItem(q, stage, slot);
    if (action.type === 'booster') {
      const outcome = await this.applySessionBooster(q, user, 'council', st, slot, item, String(action.booster ?? ''), stage.id);
      return { outcome, finished: null };
    }
    if (action.type !== 'answer') throw new BadRequestException('Hội đồng quân sự chỉ nhận câu trả lời');
    const servedAt = slot.served_at ?? slot.opened_at ?? now;
    const elapsed = now - servedAt;
    // trình duyệt báo hết giờ (`timeout`) khi đồng hồ về 0: tính là hết giờ ngay, không chờ hết thời gian dự phòng mạng
    const late = action.timeout === true || elapsed > slot.limit_s * 1000 + COUNCIL_GRACE_MS + (slot.served_at === null ? REVIEW_READ_MS : 0);
    const graded = gradeItem(item, slot, late ? {} : action.answer);
    // Khiên Cơ Hội Thứ Hai: đỡ 1 lần chọn nhầm, gạch phương án sai vừa chọn, đồng hồ đếm lại từ đầu
    if (!late && graded.done && graded.score < 1 && slot.second_chance) {
      slot.done = false;
      slot.score = 0;
      slot.second_chance = false;
      slot.served_at = now;
      const chosen = typeof graded.detail.chosen === 'string' ? graded.detail.chosen : null;
      if (chosen) slot.eliminated = [...new Set([...(slot.eliminated ?? []), chosen])];
      return { outcome: { item_id: item.id, done: false, correct: false, score: 0, detail: { shield_saved: true, chosen, eliminated: slot.eliminated ?? [] }, timer: this.councilTimer(slot) }, finished: null };
    }
    const correct = graded.score >= 1;
    slot.timeout = late;
    const leftS = Math.max(0, Math.floor((slot.limit_s * 1000 - elapsed) / 1000));
    slot.points = correct ? 100 + 10 * Math.min(leftS, slot.limit_s) : 0;
    const [why, pool] = await Promise.all([
      this.explain(q, item), !correct && st.slots.length < COUNCIL_MAX_SLOTS ? this.councilPool(q, stage) : null, this.recordAnswer(q, user, item, row.id, 'practice', correct),
    ]);
    // sai hoặc hết giờ: bổ sung một câu mới để em vẫn phải trả lời đúng đủ số câu
    let added = false;
    if (pool) {
      const extra = this.nextCouncilSlot(st, pool.rows, pool.gens);
      if (extra) { st.slots.push(extra); added = true; }
    }
    const right = st.slots.filter((s) => s.done && s.score >= 1).length;
    const nextSlot = st.slots.find((s) => !s.done);
    if (nextSlot) { nextSlot.served_at = null; nextSlot.opened_at = now; }
    const outcome = { item_id: item.id, ...graded, correct, timeout: late, points: slot.points, right, target: st.target, added, ...why };
    if (right < st.target && nextSlot) return { outcome, finished: null };
    const answered = st.slots.filter((s) => s.done).length;
    const accuracy = Math.round((right / Math.max(1, answered)) * 100);
    const points = st.slots.reduce((n, s) => n + (s.points ?? 0), 0);
    const passed = right >= st.target;
    const firstPass = passed && !p.practice_passed_at;
    await q(`UPDATE hk_saga_progress SET practice_best = CASE WHEN $4 THEN GREATEST(practice_best, $3) ELSE practice_best END, practice_tries = practice_tries + 1,
               practice_passed_at = COALESCE(practice_passed_at, CASE WHEN $4 THEN now() END), updated_at = now() WHERE user_id = $1 AND stage_id = $2`, [user.id, stage.id, accuracy, passed]);
    let xp = 0;
    const mult = await this.xpMultiplier(q, user.id);
    if (firstPass && (await this.game.awardXp(q, user, XP.practice * mult, 'practice', `hq:practice:${stage.id}`))) xp = XP.practice * mult;
    if (passed && accuracy === 100) await this.game.bumpQuests(q, user, 'perfect_quizzes', 1);
    // túi gợi ý câu cá dùng cho một lượt Hội đồng: xong lượt thì bỏ phần còn thừa (nhận lệnh lại để câu túi mới)
    if (passed) await this.clearBag(q, user, stage.id);
    await logEvent(null, user, 'attempt_finish', 'saga_stage', stage.id, null, { percent: accuracy, passed, right, answered, points }, null, q);
    return {
      outcome,
      finished: { mode: 'council', passed, right, answered, wrong: answered - right, total: answered, target: st.target, percent: accuracy, accuracy, points, stars: passed ? councilStars(accuracy) : 0,
        best: passed ? Math.max(p.practice_best, accuracy) : p.practice_best, first_pass: firstPass, xp, pass_percent: null },
    };
  }

  private async clearBag(q: Q, user: UserRow, stageId: number): Promise<void> {
    const row = (await q<{ appearance: Record<string, any> }>('SELECT appearance FROM hk_players WHERE user_id = $1 FOR UPDATE', [user.id]))[0];
    const all = this.parseFish(row?.appearance?.saga_fish);
    const run = all[String(stageId)];
    if (!run) return;
    run.bag = {};
    await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_fish: all })]);
  }

  // ------------------------------------------------------------------ nhập vai khám phá
  private async actExplore(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>, pending: WorldPending[]) {
    if (isWorldState(row.state)) {
      const events = await this.actWorld(q, user, row, stage, p, action, pending);
      const ws = row.state as WorldState;
      return { outcome: { events }, finished: ws.done ? await this.exploreDone(q, user, stage, p, ws.hints, ws.mistakes) : null };
    }
    const st = row.state as ExploreState;
    if (!['interact', 'answer', 'hint'].includes(action.type)) throw new BadRequestException('Lệnh không hợp lệ trong cảnh khám phá');
    const events = applyExplore(stage.content.explore, st, action as any, this.battleWon(p, row));
    if (!st.done) return { outcome: { events }, finished: null };
    return { outcome: { events }, finished: await this.exploreDone(q, user, stage, p, st.hints, st.mistakes) };
  }

  /** Xong bước nhập vai (cảnh 2D hoặc thế giới khối): ghi tiến độ, thưởng điểm lần đầu */
  private async exploreDone(q: Q, user: UserRow, stage: StageRow, p: ProgressRow, hints: number, mistakes: number) {
    const first = !p.explore_done_at;
    await q(`UPDATE hk_saga_progress SET explore_done_at = COALESCE(explore_done_at, now()), explore_hints = CASE WHEN explore_done_at IS NULL THEN $3 ELSE LEAST(explore_hints, $3) END,
               explore_mistakes = CASE WHEN explore_done_at IS NULL THEN $4 ELSE LEAST(explore_mistakes, $4) END, updated_at = now() WHERE user_id = $1 AND stage_id = $2`, [user.id, stage.id, hints, mistakes]);
    let xp = 0;
    if (first && (await this.game.awardXp(q, user, XP.explore, 'node', `hq:explore:${stage.id}`))) xp = XP.explore;
    return { hints, mistakes, first, xp, suggest_review: hints + mistakes >= 3 };
  }

  // ------------------------------------------------------------------ thế giới khối (21/11/2026)
  /** Bản đồ khối của cuộc kháng chiến và nhiệm vụ của chặng; null khi chặng vẫn dùng cảnh nhập vai 2D */
  private async worldOf(q: Q, stage: StageRow): Promise<{ map: WorldMap; quest: WorldQuest } | null> {
    if (!stage.content.world) return null;
    const map = await this.worldMapOf(q, stage.campaign_no);
    return map ? { map, quest: normalizeWorldQuest(stage.content.world, map) } : null;
  }

  private async worldMapOf(q: Q, campaignNo: number): Promise<WorldMap | null> {
    const raw = (await q<{ world: unknown }>('SELECT world FROM hk_saga_maps WHERE campaign_no = $1', [campaignNo]))[0]?.world;
    return raw ? normalizeWorldMap(raw) : null;
  }

  /** Lớp em đang học để vào phòng chung: lớp được chọn (phải là lớp của em, đang hoạt động) hoặc lớp gần nhất */
  private async worldClass(q: Q, user: UserRow, classId?: number | null): Promise<{ id: number; name: string }> {
    const rows = await q<{ id: number; name: string }>(
      `SELECT c.id, c.name FROM app_class_members m JOIN app_classes c ON c.id = m.class_id
       WHERE m.user_id = $1 AND c.is_active AND ($2::int IS NULL OR c.id = $2) ORDER BY c.school_year DESC, c.id DESC LIMIT 1`, [user.id, classId ?? null]);
    if (rows[0]) return rows[0];
    throw classId ? new ForbiddenException('Em không thuộc lớp này hoặc lớp đã lưu trữ') : new ConflictException('Em cần vào một lớp để cùng các bạn khám phá thế giới khối');
  }

  private async worldRoom(q: Q, classId: number, campaignNo: number): Promise<number> {
    await q('INSERT INTO hk_world_rooms (class_id, campaign_no) VALUES ($1, $2) ON CONFLICT (class_id, campaign_no) DO NOTHING', [classId, campaignNo]);
    return (await q<{ id: number }>('SELECT id FROM hk_world_rooms WHERE class_id = $1 AND campaign_no = $2', [classId, campaignNo]))[0].id;
  }

  private async roomBlocks(q: Q, room: number): Promise<Array<{ x: number; z: number; block: string; zone: string; user_id: number | null }>> {
    return q('SELECT x, z, block, zone, user_id FROM hk_world_blocks WHERE room_id = $1 ORDER BY placed_at, x, z', [room]);
  }

  /** Phần thưởng đã nhận trong thế giới khối: `title:…`, `route:…`, `book:…` (bảng hk_world_awards, migration 081) */
  private async awardsOf(q: Q, user: UserRow): Promise<Set<string>> {
    return new Set((await q<{ code: string }>('SELECT code FROM hk_world_awards WHERE user_id = $1', [user.id])).map((r) => r.code));
  }

  /** Mã các chặng em đã xong bước nhập vai (để hiện dấu ấn của em trên bản đồ) */
  private async exploredCodes(q: Q, user: UserRow): Promise<Set<string>> {
    return new Set((await q<{ code: string }>('SELECT s.code FROM hk_saga_progress p JOIN hk_saga_stages s ON s.id = p.stage_id WHERE p.user_id = $1 AND p.explore_done_at IS NOT NULL', [user.id])).map((r) => r.code));
  }

  /** Giờ máy chủ (đồng hồ của trò chơi) dùng cho thủy triều và ô tài nguyên mọc lại */
  worldNow(): number { return this.game.clock.now().getTime(); }

  private async worldLookOf(q: Q, user: UserRow): Promise<WorldLook & { chosen: boolean }> {
    const raw = ((await q<{ appearance: Record<string, any> }>('SELECT appearance FROM hk_players WHERE user_id = $1', [user.id]))[0]?.appearance ?? {}).saga_world_look;
    const ok = isObj(raw) && (WORLD_LOOK.gender as readonly string[]).includes(raw.gender) && (WORLD_LOOK.robe as readonly string[]).includes(raw.robe)
      && (WORLD_LOOK.hat as readonly string[]).includes(raw.hat) && (WORLD_LOOK.skin as readonly string[]).includes(raw.skin);
    return ok ? { gender: raw.gender, robe: raw.robe, hat: raw.hat, skin: raw.skin, chosen: true } : { ...DEFAULT_LOOK, chosen: false };
  }

  async worldLook(user: UserRow) {
    return { look: await this.worldLookOf(this.read, user), options: WORLD_LOOK };
  }

  async setWorldLook(user: UserRow, body: WorldLook) {
    return this.db.tx(async (q) => {
      await this.game.fresh(q, user);
      const look: WorldLook = { gender: body.gender, robe: body.robe, hat: body.hat, skin: body.skin };
      await q('UPDATE hk_players SET appearance = appearance || $2::jsonb, updated_at = now() WHERE user_id = $1', [user.id, JSON.stringify({ saga_world_look: look })]);
      return { look: { ...look, chosen: true }, options: WORLD_LOOK };
    });
  }

  /** Vào phòng chung qua kênh thời gian thực: kiểm tra em thuộc lớp (đang hoạt động) và phần có bản đồ khối */
  async worldPresence(user: UserRow, classId: number, campaignNo: number): Promise<{ room: number; name: string; look: Record<string, unknown>; spawn: [number, number] }> {
    return this.db.tx(async (q) => {
      const cls = await this.worldClass(q, user, classId);
      const map = await this.worldMapOf(q, campaignNo);
      if (!map) throw new NotFoundException('Phần này chưa có thế giới khối');
      const { chosen: _chosen, ...look } = await this.worldLookOf(q, user);
      return { room: await this.worldRoom(q, cls.id, campaignNo), name: user.full_name, look, spawn: map.spawn };
    });
  }

  private async worldView(q: Q, user: UserRow, stage: StageRow, st: WorldState): Promise<Record<string, unknown>> {
    const world = await this.worldOf(q, stage);
    if (!world) throw new ConflictException('Bản đồ khối của chặng chưa sẵn sàng');
    const blocks = await this.roomBlocks(q, st.room);
    const totals = new Map<string, number>();
    for (const b of blocks) totals.set(b.zone, (totals.get(b.zone) ?? 0) + 1);
    const cls = (await q<{ id: number; name: string }>('SELECT c.id, c.name FROM hk_world_rooms r JOIN app_classes c ON c.id = r.class_id WHERE r.id = $1', [st.room]))[0];
    const now = this.worldNow();
    const awards = await this.awardsOf(q, user);
    const explored = await this.exploredCodes(q, user);
    return {
      ...publicWorld(world.quest, world.map, st, { zoneTotal: (z) => totals.get(z) ?? 0 }),
      awards: [...awards].filter((a) => !a.startsWith('book:')),
      routes_open: world.map.routes.filter((r) => awards.has(`route:${r.id}`)).map((r) => r.id),
      changes: world.map.changes.filter((c) => explored.has(c.stage)),
      village_help: awards.has('title:nguoi-giu-lang'),
      room: { id: st.room, class_id: cls?.id ?? null, class_name: cls?.name ?? null, campaign_no: stage.campaign_no, online: this.hub.online(st.room) },
      blocks: blocks.map((b) => ({ x: b.x, z: b.z, block: b.block, zone: b.zone, mine: b.user_id === user.id })),
      nodes: this.hub.nodes(st.room, now), tide: tideAt(now), server_now: now,
      look: await this.worldLookOf(q, user),
    };
  }

  /** Một lệnh trong thế giới khối: luật ở world.ts; dịch vụ cung cấp khối của phòng, thủy triều, ô đang mọc lại và ghi khối đặt vào phòng */
  private async actWorld(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>, pending: WorldPending[]): Promise<WorldEvent[]> {
    const st = row.state as WorldState;
    const world = await this.worldOf(q, stage);
    if (!world) throw new ConflictException('Bản đồ khối của chặng chưa sẵn sàng');
    if (!['interact', 'answer', 'hint', 'zone', 'gather', 'craft', 'place'].includes(action.type)) throw new BadRequestException('Lệnh không hợp lệ trong thế giới khối');
    // đặt vật: khóa phòng để hai bạn không đặt trùng ô hay vượt sức chứa của vùng cùng một lúc
    if (action.type === 'place') await q('SELECT pg_advisory_xact_lock(80080, $1)', [st.room]);
    const blocks = await this.roomBlocks(q, st.room);
    const occupied = new Set(blocks.map((b) => `${b.x},${b.z}`));
    const totals = new Map<string, number>();
    for (const b of blocks) totals.set(b.zone, (totals.get(b.zone) ?? 0) + 1);
    const now = this.worldNow();
    const awards = await this.awardsOf(q, user);
    const ctx: WorldCtx = {
      battleWon: this.battleWon(p, row), tide: tideAt(now).state, nodeReady: (x, z) => this.hub.nodeReady(st.room, x, z, now),
      occupied: (x, z) => occupied.has(`${x},${z}`), zoneTotal: (z) => totals.get(z) ?? 0,
      standing: (x, z) => this.hub.players(st.room).some((pl) => pl.id !== user.id && Math.floor(pl.x) === x && Math.floor(pl.z) === z),
      // danh hiệu "Người giữ làng": dân làng em từng giúp góp sức ở các nhiệm vụ sau
      bonusYield: awards.has('title:nguoi-giu-lang') ? VILLAGE_BONUS : 0,
    };
    const { events, effects } = applyWorld(world.quest, world.map, st, action as WorldAction, ctx);
    await this.worldHelpers(q, user, st, world, occupied, totals, now, awards.has('title:nguoi-giu-lang'), ctx, events, effects, pending, action);
    for (const e of effects) {
      if (e.kind === 'take') { pending.push({ room: st.room, kind: 'take', x: e.x, z: e.z }); continue; }
      if (e.kind === 'award') {
        const fresh = (await q<{ code: string }>('INSERT INTO hk_world_awards (user_id, code) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING code', [user.id, e.code])).length > 0;
        const ev = events.find((x) => x.t === 'award' && x.code === e.code);
        if (ev) ev.text = this.awardText(world.map, e.code, fresh);
        continue;
      }
      const zone = world.map.zones.find((z) => z.id === e.zone)!;
      let removed: { x: number; z: number } | null = null;
      if ((totals.get(e.zone) ?? 0) >= zone.cap) {
        // vùng đã đầy (cả lớp đặt rất nhiều): khối cũ nhất của vùng chuyển sang ô mới – cập nhật, không xóa dữ liệu
        removed = (await q<{ x: number; z: number }>(`UPDATE hk_world_blocks b SET x = $3, z = $4, block = $5, user_id = $6, placed_at = now()
          FROM (SELECT x, z FROM hk_world_blocks WHERE room_id = $1 AND zone = $2 ORDER BY placed_at, x, z LIMIT 1) old
          WHERE b.room_id = $1 AND b.x = old.x AND b.z = old.z RETURNING old.x, old.z`, [st.room, e.zone, e.x, e.z, e.block, user.id]))[0] ?? null;
      } else {
        await q('INSERT INTO hk_world_blocks (room_id, x, z, block, zone, user_id) VALUES ($1, $2, $3, $4, $5, $6)', [st.room, e.x, e.z, e.block, e.zone, user.id]);
      }
      pending.push({ room: st.room, kind: 'block', placed: { x: e.x, z: e.z, block: e.block, zone: e.zone, by: user.id }, removed });
    }
    return events;
  }

  private awardText(map: WorldMap, code: string, fresh: boolean): string {
    const [kind, id] = code.split(':');
    const name = kind === 'title' ? `danh hiệu “${WORLD_TITLES.find((t) => t.code === id)?.name ?? id}”` : `tuyến vận chuyển “${map.routes.find((r) => r.id === id)?.name ?? id}” – đứng ở bến để đi thuyền`;
    return fresh ? `Em nhận được ${name}!` : `Em đã có ${name}.`;
  }

  /**
   * Bước đặt vật mà cả lớp chưa đủ: em đã đặt đủ phần mình thì dân binh (hoặc dân làng, nếu em có danh hiệu "Người giữ làng") tới đặt nốt phần còn thiếu khi
   * trong phòng không có bạn nào khác, hoặc khi đã chờ các bạn 60 giây. Khối của họ ghi vào phòng như khối của cả lớp (không gắn với tài khoản nào).
   */
  private async worldHelpers(q: Q, user: UserRow, st: WorldState, world: { map: WorldMap; quest: WorldQuest }, occupied: Set<string>, totals: Map<string, number>, now: number,
    villagers: boolean, ctx: WorldCtx, events: WorldEvent[], effects: WorldEffect[], pending: WorldPending[], action: Record<string, unknown>): Promise<void> {
    const step = st.done ? undefined : world.quest.steps[st.step];
    if (!step || step.type !== 'place') return;
    const placedNow = effects.filter((e) => e.kind === 'place' && e.zone === step.zone).length;
    const total = (totals.get(step.zone) ?? 0) + placedNow;
    if ((st.placed[step.zone] ?? 0) < step.count || total >= step.team) return;
    if (!st.own_done_at) st.own_done_at = now;
    const mates = this.hub.players(st.room).filter((x) => x.id !== user.id).length;
    if (mates > 0 && now - st.own_done_at < 60_000) return;
    const zone = world.map.zones.find((z) => z.id === step.zone)!;
    // dân binh không đặt lên ô đã có vật, ô vừa đặt, chỗ các bạn đang đứng và chỗ em đang đứng (kể cả khi em mất kết nối chung)
    // và không đặt sát người (ô kề 8 hướng) – không thì có thể vây kín một bạn đang đứng trong góc vùng
    const me: Array<[number, number]> = Array.isArray(action.from) ? [[Math.floor(Number(action.from[0])), Math.floor(Number(action.from[1]))]] : [];
    const people: Array<[number, number]> = [...this.hub.players(st.room).map((pl): [number, number] => [Math.floor(pl.x), Math.floor(pl.z)]), ...me];
    const taken = new Set([...occupied, ...effects.filter((e): e is Extract<WorldEffect, { kind: 'place' }> => e.kind === 'place').map((e) => `${e.x},${e.z}`)]);
    for (const [px, pz] of people) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) taken.add(`${px + dx},${pz + dz}`);
    const free: Array<[number, number]> = [];
    for (let z = zone.rect[1]; z < zone.rect[1] + zone.rect[3]; z++) for (let x = zone.rect[0]; x < zone.rect[0] + zone.rect[2]; x++) {
      if (zone.on.includes(world.map.rows[z][x]) && !taken.has(`${x},${z}`)) free.push([x, z]);
    }
    const need = Math.min(step.team - total, free.length);
    if (need <= 0) return;
    for (const [x, z] of free.slice(0, need)) {
      await q('INSERT INTO hk_world_blocks (room_id, x, z, block, zone, user_id) VALUES ($1, $2, $3, $4, $5, NULL)', [st.room, x, z, step.item, step.zone]);
      pending.push({ room: st.room, kind: 'block', placed: { x, z, block: step.item, zone: step.zone, by: 0 }, removed: null });
    }
    totals.set(step.zone, (totals.get(step.zone) ?? 0) + need);
    events.push({ t: 'help', n: need, text: `${villagers ? 'Dân làng em từng giúp sơ tán' : 'Dân binh'} tới góp sức: thêm ${need} ${ITEM_NAME[step.item].toLowerCase()} ở ${zone.name}.` });
    settleWorld(world.quest, st, { ...ctx, zoneTotal: (zz) => (totals.get(zz) ?? 0) + effects.filter((e) => e.kind === 'place' && e.zone === zz).length }, events, effects);
  }

  // ------------------------------------------------------------------ Sổ sử Đông A (21/11/2026)
  /** Thứ tự xáo cố định theo học sinh và cuộc kháng chiến (tải lại không đổi, không lộ thứ tự đúng) */
  private shuffled<T extends { id: string }>(user: UserRow, no: number, list: T[]): T[] {
    const h = (id: string) => createHash('sha256').update(`book|${user.id}|${no}|${id}`).digest('hex');
    const out = [...list].sort((a, b) => (h(a.id) < h(b.id) ? -1 : 1));
    return out.every((e, i) => e.id === list[i].id) ? [...out.slice(1), out[0]] : out;
  }

  private async bookOf(q: Q, user: UserRow) {
    const awards = await this.awardsOf(q, user);
    const maps = await q<{ campaign_no: number; years: string; world: unknown }>('SELECT campaign_no, years, world FROM hk_saga_maps WHERE world IS NOT NULL ORDER BY campaign_no');
    const progress = await q<{ campaign_no: number; total: number; done: number }>(
      `SELECT s.campaign_no, count(*)::int AS total, count(p.completed_at)::int AS done FROM hk_saga_stages s
       LEFT JOIN hk_saga_progress p ON p.stage_id = s.id AND p.user_id = $1 WHERE s.status = 'published' GROUP BY s.campaign_no`, [user.id]);
    return maps.flatMap((m) => {
      const map = normalizeWorldMap(m.world);
      if (!map.book) return [];
      const pr = progress.find((x) => x.campaign_no === m.campaign_no);
      const unlocked = Boolean(pr && pr.total > 0 && pr.done >= pr.total);
      const done = awards.has(`book:${m.campaign_no}`);
      return [{ campaign_no: m.campaign_no, years: m.years, title: map.book.title, unlocked, done, stages: pr ? { done: pr.done, total: pr.total } : { done: 0, total: 0 },
        events: done ? map.book.events : unlocked ? this.shuffled(user, m.campaign_no, map.book.events) : [] }];
    });
  }

  async worldBook(user: UserRow) { return { pages: await this.bookOf(this.read, user) }; }

  /** Sắp xếp các sự kiện của một cuộc kháng chiến; đúng hết thì hoàn thiện trang Sổ sử (thưởng điểm một lần) */
  async submitBook(user: UserRow, no: number, order: string[]) {
    return this.db.tx(async (q) => {
      const page = (await this.bookOf(q, user)).find((x) => x.campaign_no === no);
      if (!page) throw notFound('trang Sổ sử');
      if (!page.unlocked) throw new ConflictException('Hoàn thành mọi chặng của phần này để mở trang Sổ sử');
      const raw = (await q<{ world: unknown }>('SELECT world FROM hk_saga_maps WHERE campaign_no = $1', [no]))[0].world;
      const right = normalizeWorldMap(raw).book!.events.map((e) => e.id);
      if (!Array.isArray(order) || order.length !== right.length || new Set(order).size !== right.length || order.some((id) => !right.includes(id))) throw new BadRequestException('Hãy xếp đủ tất cả sự kiện, mỗi sự kiện một lần');
      const positions = order.filter((id, i) => right[i] === id).length;
      const correct = positions === right.length;
      let first = false, xp = 0;
      if (correct) {
        first = (await q('INSERT INTO hk_world_awards (user_id, code) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING code', [user.id, `book:${no}`])).length > 0;
        if (first && (await this.game.awardXp(q, user, 30, 'node', `hq:book:${no}`))) xp = 30;
      }
      return { correct, positions, total: right.length, first, xp, pages: await this.bookOf(q, user) };
    });
  }



  // ------------------------------------------------------------------ trận đánh
  private async actBattle(q: Q, user: UserRow, row: SessionRow, stage: StageRow, p: ProgressRow, action: Record<string, any>) {
    const b = row.state as BattleSessionState;
    const scn = stage.content.battle!;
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
   * Chặng hoàn thành khi đã nhặt đủ thẻ Thám sử, đạt ngưỡng Hội đồng quân sự và (nếu có) thắng trận; khám phá thêm 3D không bắt buộc.
   * Phần thưởng chỉ trao ở lần hoàn thành đầu tiên; điểm và vàng còn được sổ cái chặn trùng theo khóa `hq:stage:<id>`.
   */
  private async maybeComplete(q: Q, user: UserRow, stage: StageRow): Promise<Record<string, any> | null> {
    const p = (await q<ProgressRow>('SELECT * FROM hk_saga_progress WHERE user_id = $1 AND stage_id = $2 FOR UPDATE', [user.id, stage.id]))[0];
    if (!p?.lesson_done_at || !p.practice_passed_at || (stage.content.battle && !p.battle_won_at)) return null;
    const stars = councilStars(p.practice_best);
    const first = !p.completed_at;
    await q('UPDATE hk_saga_progress SET completed_at = COALESCE(completed_at, now()), stars = GREATEST(stars, $3), updated_at = now() WHERE user_id = $1 AND stage_id = $2', [user.id, stage.id, stars]);
    const rewards: Record<string, any> = { xp: 0, gold: 0, card: null, badge: null, docs: [] };
    if (first) {
      if (await this.game.awardXp(q, user, stage.reward_xp, 'node', `hq:stage:${stage.id}`)) rewards.xp = stage.reward_xp;
      if (await this.game.addGold(q, user, stage.reward_gold, 'node', `hq:stage:${stage.id}`)) rewards.gold = stage.reward_gold;
      if (stage.card_code) {
        const got = await q('INSERT INTO hk_saga_user_cards (user_id, card_code, stage_id) SELECT $1, c.code, $3 FROM hk_saga_cards c WHERE c.code = $2 ON CONFLICT DO NOTHING RETURNING card_code', [user.id, stage.card_code, stage.id]);
        if (got.length) rewards.card = (await q('SELECT code, name, title, rarity, portrait, role_text FROM hk_saga_cards WHERE code = $1', [stage.card_code]))[0] ?? null;
      }
      if (stage.badge_code) {
        const badge = (await q<{ id: number; name: string; icon: string; color: string }>("SELECT id, name, icon, color FROM hk_badges WHERE code = $1 AND is_active AND scope = 'system'", [stage.badge_code]))[0];
        if (badge && (await this.game.awardBadge(q, user, badge, null))) rewards.badge = { code: stage.badge_code, name: badge.name, icon: badge.icon, color: badge.color };
      }
      rewards.docs = await q("SELECT id, title, kind FROM hk_saga_docs WHERE unlock_stage = $1 AND status = 'published' ORDER BY sort_order, id", [stage.code]);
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

  /** Sử quan tổng kết của chặng đã hoàn thành: sao, bảng "Em và lịch sử", nhận xét của Tiểu Tướng, diễn biến lịch sử đã kiểm chứng kèm nguồn và phần thưởng */
  async summary(user: UserRow, stageId: number) {
    const q = this.read;
    const stage = await this.stage(q, stageId);
    const p = (await this.progressMap(q, user.id)).get(stage.id);
    if (!p?.completed_at) throw new ConflictException('Em chưa hoàn thành chặng này');
    const all = await this.stages(q);
    const next = all.find((s) => s.unlock_after === stage.code) ?? null;
    const weak = await this.weakObjectives(q, user.id, stage.id);
    const lastBattle = stage.content.battle ? (await q<{ result: Record<string, any> | null }>(
      "SELECT result FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'battle' AND status = 'done' AND result IS NOT NULL ORDER BY (result->>'won')::boolean DESC NULLS LAST, finished_at DESC LIMIT 1",
      [user.id, stage.id],
    ))[0]?.result ?? null : null;
    let compare: Array<{ label: string; mine: string; history: string; ok: boolean }> = Array.isArray(lastBattle?.compare) ? lastBattle!.compare : [];
    // Chặng không có trận đánh (hoặc chưa có bảng so sánh trận): so sánh quyết định chiến thuật của em ở Hội đồng quân sự với lựa chọn lịch sử
    if (!compare.length) {
      const lastPractice = (await q<{ state: PracticeState }>(
        "SELECT state FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'practice' AND status = 'done' ORDER BY finished_at DESC LIMIT 1",
        [user.id, stage.id],
      ))[0]?.state;
      const tacticSlots = (lastPractice?.slots ?? []).filter((s) => s.kind === 'tactic' && s.done);
      if (tacticSlots.length) {
        const items = await this.items(q, tacticSlots.map((s) => s.item_id));
        compare = tacticSlots.flatMap((slot) => {
          const item = items.get(slot.item_id);
          const opts = Array.isArray(item?.data?.options) ? (item!.data.options as Array<{ id: string; text: string; score: number }>) : [];
          const best = opts.find((o) => o.score === 2);
          const chosen = opts.find((o) => o.id === slot.chosen);
          if (!item || !best) return [];
          return [{
            label: item.prompt.length > 56 ? `${item.prompt.slice(0, 55)}…` : item.prompt,
            mine: chosen ? chosen.text : (slot.score >= 1 ? best.text : 'Chọn phương án khác'),
            history: best.text,
            ok: slot.score >= 1,
          }];
        });
      }
    }
    // điểm Hội đồng quân sự (30/11/2026): mỗi câu đúng 100 + 10 × số giây còn lại; lấy lượt đạt cao nhất
    const council = (await q<{ points: number | null; right: number | null; answered: number | null }>(
      "SELECT (result->>'points')::int AS points, (result->>'right')::int AS right, (result->>'answered')::int AS answered FROM hk_saga_sessions WHERE user_id = $1 AND stage_id = $2 AND kind = 'practice' AND status = 'done' AND result->>'mode' = 'council' AND (result->>'passed')::boolean ORDER BY (result->>'points')::int DESC NULLS LAST, finished_at DESC LIMIT 1",
      [user.id, stage.id],
    ))[0] ?? null;
    const mistakes: Array<{ text: string }> = Array.isArray(lastBattle?.mistakes) ? lastBattle!.mistakes : [];
    const good: string[] = Array.isArray(lastBattle?.good) ? lastBattle!.good : [];
    const debrief = debriefView(stage.content);
    const sources = (debrief.sources as Array<{ title: string; publisher: string }>) ?? [];
    const weakOne = weak.filter((w) => w.percent < 80).sort((a, b) => a.percent - b.percent)[0];
    const comment = mistakes[0]?.text
      ? `${mistakes[0].text}${good[0] ? ` Em đã làm tốt: ${good[0].charAt(0).toLowerCase()}${good[0].slice(1)}` : ''}`
      : weakOne ? `Em đã hoàn thành chặng, nhưng mục tiêu “${weakOne.text}” mới đúng ${weakOne.percent}%. Hãy ôn thêm ở Câu hỏi ôn tập nhé.`
        : good[0] ?? 'Em đã hoàn thành chặng này rất tốt! Hãy đọc lại diễn biến sử quan chép bên dưới để nhớ lâu hơn.';
    const card = stage.card_code ? (await q<Record<string, any>>('SELECT code, name, title, rarity, portrait FROM hk_saga_cards WHERE code = $1', [stage.card_code]))[0] ?? null : null;
    return {
      stage: { id: stage.id, title: stage.title, place: stage.place, date_label: stage.date_label, campaign_no: stage.campaign_no },
      result: { stars: p.stars, knowledge_percent: p.practice_best, practice_tries: p.practice_tries, explore_hints: p.explore_hints, explore_mistakes: p.explore_mistakes,
        battle: stage.content.battle ? { stars: p.battle_stars, score: p.battle_best, tries: p.battle_tries, mode: stage.content.battle.mode, title: stage.content.battle.title } : null,
        council: council ? { points: council.points ?? 0, right: council.right ?? 0, answered: council.answered ?? 0, target: COUNCIL_TARGET } : null,
        total_points: (council?.points ?? 0) + (stage.content.battle ? p.battle_best : 0) },
      compare, comment, comment_source: sources[0] ? `${sources[0].title} (${sources[0].publisher})` : null,
      battle_text: typeof lastBattle?.text === 'string' ? lastBattle.text : null,
      rewards: { xp: stage.reward_xp, gold: stage.reward_gold, card },
      debrief, weak_objectives: weak.filter((w) => w.percent < 80),
      next: next ? { id: next.id, title: next.title, campaign_no: next.campaign_no } : null,
    };
  }

  // ------------------------------------------------------------------ ôn tập
  /** Tỉ lệ đúng theo từng mục tiêu kiến thức (mọi câu trả lời đã chấm của học sinh) */
  private async weakObjectives(q: Q, userId: number, stageId?: number): Promise<Array<{ stage_id: number; stage_title: string; objective: string; text: string; answers: number; percent: number }>> {
    const rows = await q<{ stage_id: number; stage_title: string; objective: string; text: string | null; answers: number; right: number }>(
      `SELECT s.id AS stage_id, s.title AS stage_title, i.objective, (SELECT x->>'text' FROM jsonb_array_elements(s.content->'objectives') x WHERE x->>'id' = i.objective LIMIT 1) AS text,
              count(*)::int AS answers, count(*) FILTER (WHERE a.correct)::int AS right
       FROM hk_saga_answers a JOIN hk_saga_items i ON i.id = a.item_id JOIN hk_saga_stages s ON s.id = i.stage_id
       WHERE a.user_id = $1 AND ($2::int IS NULL OR s.id = $2) GROUP BY s.id, s.title, s.position, i.objective ORDER BY s.position, i.objective`, [userId, stageId ?? null]);
    return rows.map((r) => ({ stage_id: r.stage_id, stage_title: r.stage_title, objective: r.objective, text: r.text ?? r.objective, answers: r.answers, percent: Math.round((r.right / Math.max(1, r.answers)) * 100) }));
  }

  async review(user: UserRow) {
    const q = this.read;
    const [due, objectives, [ready], [active], [stats]] = await Promise.all([
      q<Record<string, any>>(
        `SELECT r.item_id, r.wrong_count, r.last_wrong_at, i.prompt, i.kind, s.id AS stage_id, s.title AS stage_title
         FROM hk_saga_review r JOIN hk_saga_items i ON i.id = r.item_id AND i.is_active JOIN hk_saga_stages s ON s.id = i.stage_id AND s.status = 'published'
         WHERE r.user_id = $1 AND r.cleared_at IS NULL ORDER BY r.last_wrong_at DESC LIMIT 30`, [user.id]),
      this.weakObjectives(q, user.id),
      q<{ n: string }>(
        `SELECT count(*) AS n FROM hk_saga_items i JOIN hk_saga_stages s ON s.id = i.stage_id AND s.status = 'published' JOIN hk_saga_progress p ON p.stage_id = s.id AND p.user_id = $1 AND p.practice_tries > 0
         WHERE i.is_active AND i.usage IN ('review', 'both') AND i.kind = ANY($2)`, [user.id, REVIEW_KINDS]),
      q<{ id: number }>("SELECT id::int AS id FROM hk_saga_sessions WHERE user_id = $1 AND kind = 'review' AND status = 'active'", [user.id]),
      q<{ answers: number; right: number }>('SELECT count(*)::int AS answers, count(*) FILTER (WHERE correct)::int AS right FROM hk_saga_answers WHERE user_id = $1', [user.id]),
    ]);
    const weak = objectives.filter((w) => w.percent < 80).sort((a, b) => a.percent - b.percent).slice(0, 8), pool = Number(ready.n);
    return { due: due.map((d) => ({ ...d, kind_label: KIND_LABEL[d.kind as ItemKind] })), weak_objectives: weak, pool, can_start: pool > 0, active_session_id: active?.id ?? null,
      size: Math.min(REVIEW_SIZE, pool), stats: { answers: stats.answers, right: stats.right, percent: stats.answers ? Math.round((stats.right / stats.answers) * 100) : 0 } };
  }

  /** Lượt ôn: ưu tiên câu đã sai, rồi câu thuộc mục tiêu còn yếu, sau đó câu bất kỳ của các chặng đã luyện; mỗi câu có đồng hồ do máy chủ giữ */
  async startReview(user: UserRow, restart = false) {
    return this.db.tx(async (q) => {
      const active = (await q<SessionRow>(`SELECT ${SESSION_COLS} FROM hk_saga_sessions WHERE user_id = $1 AND kind = 'review' AND status = 'active' FOR UPDATE`, [user.id]))[0];
      if (active && !restart) return { ...(await this.view(q, user, active, null)), resumed: true, events: [] };
      if (active) await q("UPDATE hk_saga_sessions SET status = 'abandoned', finished_at = now(), updated_at = now() WHERE id = $1", [active.id]);
      const rows = await q<ItemRow & { stage_id: number; due: boolean }>(
        `SELECT i.id, i.stage_id, i.kind, i.prompt, i.data, i.explanation, i.objective, i.source, (r.item_id IS NOT NULL) AS due
         FROM hk_saga_items i JOIN hk_saga_stages s ON s.id = i.stage_id AND s.status = 'published'
         JOIN hk_saga_progress p ON p.stage_id = s.id AND p.user_id = $1 AND p.practice_tries > 0
         LEFT JOIN hk_saga_review r ON r.item_id = i.id AND r.user_id = $1 AND r.cleared_at IS NULL
         WHERE i.is_active AND i.usage IN ('review', 'both') AND i.kind = ANY($2) ORDER BY (r.item_id IS NOT NULL) DESC, r.last_wrong_at DESC NULLS LAST, random() LIMIT $3`, [user.id, REVIEW_KINDS, REVIEW_SIZE]);
      if (!rows.length) throw new ConflictException('Hãy luyện tập ít nhất một chặng trước khi ôn');
      const seed = Math.floor(Math.random() * 2 ** 30);
      const now = this.game.clock.now().getTime();
      const state: ReviewState = { v: 1, streak: 0, best_streak: 0, slots: rows.map((r, i) => ({ ...newSlot(r, seed + i * 977), served_at: i === 0 ? now : null, limit_s: r.kind === 'sequence' ? 45 : r.kind === 'tactic' ? 30 : 20 })) };
      const row = (await q<SessionRow>(`INSERT INTO hk_saga_sessions (user_id, stage_id, kind, state) VALUES ($1, NULL, 'review', $2) RETURNING ${SESSION_COLS}`, [user.id, JSON.stringify(state)]))[0];
      return { ...(await this.view(q, user, row, null)), resumed: false, events: [] };
    });
  }

  private async actReview(q: Q, user: UserRow, row: SessionRow, action: Record<string, any>) {
    const st = row.state as ReviewState;
    const index = st.slots.findIndex((s) => !s.done);
    const slot = st.slots[index];
    const now = this.game.clock.now().getTime();
    // "ready": học sinh đã đọc xong lời giải thích của câu trước và mở câu này, đồng hồ của câu bắt đầu chạy từ đây (đọc giải thích không bị trừ giờ)
    if (action.type === 'ready') {
      if (!slot) throw new BadRequestException('Lượt ôn đã hết câu');
      if (slot.served_at === null) slot.served_at = now;
      return { outcome: { ready: true, item_id: slot.item_id }, finished: null };
    }
    if (action.type === 'booster') {
      if (!slot || slot.item_id !== Number(action.item_id)) throw new BadRequestException('Hãy dùng trợ giúp ở câu đang hiển thị');
      const item = (await this.items(q, [slot.item_id])).get(slot.item_id)!;
      const outcome = await this.applySessionBooster(q, user, 'review', st, slot, item, String(action.booster ?? ''));
      return { outcome, finished: null };
    }
    if (action.type !== 'answer') throw new BadRequestException('Lượt ôn chỉ nhận câu trả lời');
    if (!slot || slot.item_id !== Number(action.item_id)) throw new BadRequestException('Hãy trả lời câu đang hiển thị');
    const item = (await this.items(q, [slot.item_id])).get(slot.item_id)!;
    // trả lời mà chưa báo đã mở câu: tính giờ từ lúc trả lời xong câu trước, cộng tối đa 90 giây đọc giải thích (bỏ bước báo mở câu không né được đồng hồ)
    const servedAt = slot.served_at ?? slot.opened_at ?? now;
    const late = now - servedAt > slot.limit_s * 1000 + REVIEW_GRACE_MS + (slot.served_at === null ? REVIEW_READ_MS : 0);
    // hết giờ: tính là sai nhưng vẫn cho xem đáp án và giải thích
    const graded = gradeItem(item, slot, late ? {} : action.answer);
    if (!late && graded.done && graded.score < 1 && slot.second_chance) {
      slot.done = false;
      slot.score = 0;
      slot.second_chance = false;
      const chosen = typeof graded.detail.chosen === 'string' ? graded.detail.chosen : null;
      if (chosen) slot.eliminated = [...new Set([...(slot.eliminated ?? []), chosen])];
      return {
        outcome: { item_id: item.id, done: false, correct: false, score: 0, detail: { shield_saved: true, chosen, eliminated: slot.eliminated ?? [] } },
        finished: null,
      };
    }
    const correct = graded.score >= 1;
    await this.recordAnswer(q, user, item, row.id, 'review', correct);
    let streakSaved = false;
    if (correct) {
      st.streak += 1;
    } else if (st.streak_shield && st.streak > 0) {
      st.streak_shield = false;
      streakSaved = true;
    } else {
      st.streak = 0;
    }
    st.best_streak = Math.max(st.best_streak, st.streak);
    let xp = 0;
    const mult = await this.xpMultiplier(q, user.id);
    if (correct && (await this.game.awardXp(q, user, XP.review * mult, 'practice', `hq:rv:${item.id}:${dayKey(this.game.clock.now())}`))) xp = XP.review * mult;
    const nextSlot = st.slots[index + 1];
    if (nextSlot) { nextSlot.served_at = null; nextSlot.opened_at = now; }
    const outcome = { item_id: item.id, ...graded, timeout: late, streak: st.streak, ...(streakSaved ? { streak_saved: true } : {}), xp, ...(await this.explain(q, item)) };
    if (nextSlot) return { outcome, finished: null };
    const right = st.slots.filter((s) => s.score >= 1).length;
    await logEvent(null, user, 'attempt_finish', 'saga_review', null, null, { right, total: st.slots.length }, null, q);
    return { outcome, finished: { right, total: st.slots.length, percent: Math.round((right / st.slots.length) * 100), best_streak: st.best_streak } };
  }

  // ------------------------------------------------------------------ bộ sưu tập và kho tư liệu
  async cards(user: UserRow) {
    const rows = await this.db.query<Record<string, any>>(
      `SELECT c.code, c.name, c.title, c.rarity, c.years, c.intro, c.role_text, c.quote, c.quote_source, c.source, c.source_url, c.portrait, uc.unlocked_at, (uc.user_id IS NOT NULL) AS owned,
              s.id AS stage_id, s.title AS stage_title, s.campaign_no
       FROM hk_saga_cards c LEFT JOIN hk_saga_user_cards uc ON uc.card_code = c.code AND uc.user_id = $1
       LEFT JOIN hk_saga_stages s ON s.card_code = c.code AND s.status = 'published' ORDER BY c.sort_order, c.code`, [user.id]);
    // thẻ chưa mở chỉ lộ tên, danh hiệu và điều kiện mở; phần giới thiệu mở cùng thẻ
    const cards = rows.map((r) => (r.owned ? r : { code: r.code, name: r.name, title: r.title, rarity: r.rarity, portrait: r.portrait, owned: false, stage_id: r.stage_id, stage_title: r.stage_title, campaign_no: r.campaign_no }));
    const latest = rows.filter((r) => r.owned).sort((a, b) => new Date(b.unlocked_at).getTime() - new Date(a.unlocked_at).getTime())[0] ?? null;
    return { total: cards.length, owned: rows.filter((r) => r.owned).length, cards, latest_code: latest?.code ?? null };
  }

  async archive(user: UserRow) {
    const q = this.read;
    const [all, progress, docs, maps, { cards: figures }] = await Promise.all([
      this.stages(q), this.progressMap(q, user.id),
      q<Record<string, any>>("SELECT id, code, kind, campaign_no, title, subtitle, body, source, source_url, unlock_stage, sort_order FROM hk_saga_docs WHERE status = 'published' ORDER BY sort_order, id"),
      q('SELECT campaign_no, title, short_title, years, image_key, image_url, image_w, image_h, credit, credit_url FROM hk_saga_maps ORDER BY campaign_no'), this.cards(user),
    ]);
    const doneCodes = new Set(all.filter((s) => progress.get(s.id)?.completed_at).map((s) => s.code));
    const lockInfo = (code: string | null) => {
      if (!code || doneCodes.has(code)) return null;
      const need = all.find((s) => s.code === code);
      return need ? { stage_id: need.id, stage_title: need.title, campaign_no: need.campaign_no } : null;
    };
    const texts = docs.filter((d) => d.kind === 'text').map((d) => {
      const lock = lockInfo(d.unlock_stage);
      return lock ? { id: d.id, code: d.code, campaign_no: d.campaign_no, title: d.title, subtitle: d.subtitle, locked: true, lock } : { id: d.id, code: d.code, campaign_no: d.campaign_no, title: d.title, subtitle: d.subtitle, body: d.body, source: d.source, source_url: d.source_url, locked: false, lock: null };
    });
    const timeline = [
      ...all.map((s) => ({ key: `stage:${s.id}`, campaign_no: s.campaign_no, sort: s.position * 10, date_label: s.date_label, title: s.title, text: s.summary, stage_id: s.id, done: doneCodes.has(s.code), source: null as string | null, source_url: null as string | null })),
      ...docs.filter((d) => d.kind === 'timeline').map((d) => ({ key: `doc:${d.id}`, campaign_no: d.campaign_no, sort: d.sort_order, date_label: String(d.body?.date_label ?? ''), title: d.title, text: String(d.body?.text ?? ''), stage_id: null, done: true, source: d.source, source_url: d.source_url })),
    ].sort((a, b) => a.sort - b.sort);
    return { texts, timeline, maps, figures };
  }

  // ------------------------------------------------------------------ chiến dịch 2D Top-Down (12 chương & Sổ Tay Sử Việt)
  private static readonly TOPDOWN_RANKS: Array<{ level: number; min: number; name: string }> = [
    { level: 0, min: 0, name: 'Tiểu tốt Đông A' },
    { level: 1, min: 1, name: 'Đội trưởng Thánh Dực' },
    { level: 2, min: 3, name: 'Hiệu úy Tiên phong' },
    { level: 3, min: 5, name: 'Đô úy Thủy bộ' },
    { level: 4, min: 7, name: 'Phó Đô tướng quân' },
    { level: 5, min: 9, name: 'Thượng tướng Thái sư' },
    { level: 6, min: 11, name: 'Quốc công Tiết chế' },
    { level: 7, min: 12, name: 'Đại vương Thượng Quốc Công' },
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
   *  - Nếu gắn với `stage_id` của một chặng đang học đã đạt Hội đồng quân sự và có trận đánh, tự đồng bộ thắng Bước 4 (battle_won_at, +50 KN lần đầu) và hoàn thành chặng.
   */
  async completeTopDown(user: UserRow, body: { chapter: number; stars: number; score: number; tactic_ok: boolean; stage_id?: number }) {
    const ch = Math.max(1, Math.min(12, Math.trunc(body.chapter)));
    const stars = Math.max(1, Math.min(3, Math.trunc(body.stars)));
    const score = Math.max(0, Math.min(100000, Math.trunc(body.score)));
    return this.db.tx(async (q) => {
      await this.game.fresh(q, user);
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
        if (stRow && stRow.content.battle) {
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
              await logEvent(null, user, 'battle_finish', 'saga_stage', stRow.id, null, { won: true, stars, score, mode: 'topdown', chapter: ch, tactic_ok: body.tactic_ok }, null, q);
              completion = await this.maybeComplete(q, user, stRow);
              stageSynced = true;
            }
          }
        }
      }

      if (!stageSynced) {
        await logEvent(null, user, 'battle_finish', 'saga_topdown', ch, null, { won: true, stars, score, tactic_ok: body.tactic_ok }, null, q);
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
