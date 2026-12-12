/** API Hành trình Đông A (/api/saga) của trang học sinh: bản đồ ba cuộc kháng chiến, bốn bước của chặng (12/12/2026), thách đấu và bộ sưu tập.
 * Tệp nằm ở lib/ chứ không ở api/: Vercel coi mỗi tệp trong frontend/api/ là một Serverless Function và gói Hobby chỉ cho 12 hàm mỗi lần triển khai;
 * thư mục đó đã đủ 12 tệp nên thêm tệp thứ 13 làm bước triển khai thất bại (16/11/2026) dù bản dựng vẫn xong. */
import { apiRequest } from '@/api/client';
import type {
  ActResult, BattleSession, BoosterBuyResult, CampaignView, CardAlbum, ChestOpen, CosmeticBuyResult, DuelSession, DuelsView, FishResult, LessonView, LoreCollect, QuizSession, SagaHome, StageAnalysis, StageDetail, StageSummary,
  StoryCheckResult, StoryDoneResult, StudyBoosterCode, StudyBoostersView, TimelineSession, TopDownCompleteResult, TopDownProgress, Wardrobe,
} from '@/types/saga';

// ---------------------------------------------------------------------- học sinh
export const home = (token: string) => apiRequest<SagaHome>('/api/saga/home', { token });
export const campaign = (token: string, no: number) => apiRequest<CampaignView>(`/api/saga/campaigns/${no}`, { token });
/** Mở hòm báu trên bản đồ; máy chủ kiểm tra điều kiện và chỉ thưởng một lần */
export const openChest = (token: string, key: string) => apiRequest<ChestOpen>(`/api/saga/chests/${encodeURIComponent(key)}/open`, { token, body: {} });
/** Kho khung ảnh đại diện / danh hiệu và trang bị (null = bỏ) */
export const wardrobe = (token: string) => apiRequest<Wardrobe>('/api/saga/cosmetics', { token });
export const equipLook = (token: string, body: { frame?: string | null; title?: string | null; avatar?: string | null; flag?: string | null }) => apiRequest<Wardrobe>('/api/saga/cosmetics/equip', { token, body });
export const buyCosmetic = (token: string, body: { kind: 'frame' | 'flag' | 'title' | 'avatar'; code: string }) => apiRequest<CosmeticBuyResult>('/api/saga/cosmetics/buy', { token, body });
/** Sách lược hỗ trợ học tập (Khiên cơ hội thứ hai, Đồng hồ cát +10 giây, x2 KN 15 phút, Cuộn sử gợi mở) */
export const boosters = (token: string) => apiRequest<StudyBoostersView>('/api/saga/boosters', { token });
export const buyBooster = (token: string, code: StudyBoosterCode) => apiRequest<BoosterBuyResult>('/api/saga/boosters/buy', { token, body: { code } });
export const activateBooster = (token: string, code: StudyBoosterCode) => apiRequest<StudyBoostersView>('/api/saga/boosters/activate', { token, body: { code } });
export const stage = (token: string, id: number) => apiRequest<StageDetail>(`/api/saga/stages/${id}`, { token });
export const lesson = (token: string, id: number) => apiRequest<LessonView>(`/api/saga/stages/${id}/lesson`, { token });
/** Học một thẻ kiến thức: máy chủ chấm chữ em điền; đủ thẻ của chặng thì mở bước trả lời câu hỏi */
export const collectLore = (token: string, id: number, card: string, pick: { answer?: string; line?: number } = {}) => apiRequest<LoreCollect>(`/api/saga/stages/${id}/lore/${encodeURIComponent(card)}`, { token, body: pick });
/** Bước 1: câu cá một lượt (máy chủ chọn gợi ý); `fresh` = lượt đầu của một lần nghe kể chuyện mới */
export const fish = (token: string, id: number, fresh = false) => apiRequest<FishResult>(`/api/saga/stages/${id}/fish`, { token, body: { fresh } });
/** Bước 1 (09/12/2026): trả lời một câu hỏi trong video / bài đọc; báo đã xem xong câu chuyện */
export const storyCheck = (token: string, id: number, check: string, choice: string) => apiRequest<StoryCheckResult>(`/api/saga/stages/${id}/story/check`, { token, body: { check, choice } });
export const storyDone = (token: string, id: number, mode: 'video' | 'read') => apiRequest<StoryDoneResult>(`/api/saga/stages/${id}/story/done`, { token, body: { mode } });
/** Bước 2: quiz tổng 15 phút; bước 3: Xếp diễn biến */
export const startPractice = (token: string, id: number, restart = false) => apiRequest<QuizSession>(`/api/saga/stages/${id}/practice`, { token, body: { restart } });
export const startTimeline = (token: string, id: number, restart = false) => apiRequest<TimelineSession>(`/api/saga/stages/${id}/timeline`, { token, body: { restart } });
export const startBattle = (token: string, id: number, restart = false) => apiRequest<BattleSession>(`/api/saga/stages/${id}/battle`, { token, body: { restart } });
export const summary = (token: string, id: number) => apiRequest<StageSummary>(`/api/saga/stages/${id}/summary`, { token });
/** Lời nhận xét của Tiểu Tướng về kết quả chặng (12/12/2026) */
export const analysis = (token: string, id: number) => apiRequest<StageAnalysis>(`/api/saga/stages/${id}/analysis`, { token, body: {} });
export const session = <V = QuizSession | TimelineSession | BattleSession>(token: string, id: number) => apiRequest<V>(`/api/saga/sessions/${id}`, { token });

/** Mã riêng của mỗi lệnh: gửi lặp (bấm hai lần, mạng chập chờn) thì máy chủ trả lại kết quả cũ, không xử lý lần hai */
export const newActionId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * Gửi một lệnh của phiên chơi. Khi mạng lỗi giữa chừng, gửi lại đúng mã lệnh cũ (tối đa 2 lần) để không bao giờ xử lý hai lần cùng một lệnh.
 * Lỗi do máy chủ từ chối (lệnh không hợp lệ, lệch thứ tự) được ném ra ngay cho màn chơi hiển thị.
 */
export async function act<V, O, F>(token: string, sessionId: number, seq: number, action: Record<string, unknown>): Promise<ActResult<V, O, F>> {
  const actionId = newActionId();
  let last: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await apiRequest<ActResult<V, O, F>>(`/api/saga/sessions/${sessionId}/actions`, { token, body: { action_id: actionId, seq, action }, timeoutMs: 30_000 });
    } catch (e) {
      last = e;
      if ((e as { status?: number }).status !== 0) throw e; // máy chủ đã trả lời: không thử lại
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw last;
}

/** Thách đấu: danh sách bạn cùng lớp và lời mời; `opponent` = thách một bạn (trống = Rồng Con), `duel` = nhận lời thách */
export const duels = (token: string) => apiRequest<DuelsView>('/api/saga/duels', { token });
export const startDuel = (token: string, body: { opponent?: number; duel?: number } = {}) => apiRequest<DuelSession>('/api/saga/duels', { token, body });
export const cards = (token: string) => apiRequest<CardAlbum>('/api/saga/cards', { token });
/** Tiến trình 12 chương chiến dịch 2D Top-Down, Sổ Tay Sử Việt và quân hàm (lưu máy chủ trong hk_players.appearance.saga_topdown) */
export const topDownProgress = (token: string) => apiRequest<TopDownProgress>('/api/saga/topdown', { token });
export const completeTopDown = (
  token: string,
  body: { chapter: number; stars: number; score: number; tactic_ok: boolean; stage_id?: number },
) => apiRequest<TopDownCompleteResult>('/api/saga/topdown/complete', { token, body });
