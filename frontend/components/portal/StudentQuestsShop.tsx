/**
 * Hai màn hình mới trong mục học tập của học sinh:
 *  1. `QuestsScreen` ("Nhiệm vụ"): kết hợp giao diện Sắc Việt với mô hình nhiệm vụ của `fuctionlist` và `main` –
 *     nhiệm vụ tháng, nhiệm vụ hằng ngày / hằng tuần có thanh tiến độ & hòm báu, quà đăng nhập 7 ngày (nhận thật qua /api/game/gift/claim),
 *     lịch chuỗi ngày học (/api/game/streak), chọn mục tiêu điểm ngày (/api/game/goal) và bảng "Cách kiếm KN & Vàng".
 *  2. `ShopScreen` ("Cửa hàng" – Chợ phiên Thăng Long): mua trang phục, vũ khí, cờ hiệu, đóng băng chuỗi ngày, hồi tim, gợi ý 50/50
 *     qua /api/game/shop & /api/game/shop/:id/buy, mặc / cất qua /api/game/appearance, xem trước nhân vật trực tiếp cùng
 *     kho khung ảnh đại diện – danh hiệu – nhân vật qua /api/saga/cosmetics.
 * Mọi điểm, vàng, vật phẩm và quyền mở khóa đều do máy chủ xác thực.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import {
  Archive, ArrowRight, Award, BookOpen, Check, Clock, Coins, Flame, Gift, Lock, RotateCcw, ShieldCheck, ShoppingBag, Snowflake, Sparkles, Star, Store, Swords, Target, User, Zap,
} from 'lucide-react-native';
import * as game from '@/api/gameApi';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import { Mascot } from '@/components/art';
import type { Session } from '@/components/auth';
import { iconOf } from '@/components/portal/GameKit';
import { LoadState, Meter, SagaPage, num, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { AvatarEquipmentStage, AvatarPicker, CharacterAvatar, FlagMark, FramedAvatar, TitleBadge } from '@/components/portal/SagaLook';
import { ChestArt } from '@/components/portal/SagaRail';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { HallTitle } from '@/components/portal/StudentHall';
import { BADGE_ART, FLAG_ART, FRAME_ART, QUEST_3D_ICON, SHOP_ITEM_ART, TITLE_ART } from '@/components/portal/StudentPackMedia';
import { Btn, Card, Chip, Segmented, Sheet, Spinner, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { IconType } from '@/types/game';
import type { BadgeItem, GameQuest, GameQuests, GiftState, Hud, Shop, ShopItem, StreakCalendar } from '@/types/gamification';
import type { LookItem, LookSlot, StudyBoosterItem, StudyBoostersView, Wardrobe } from '@/types/saga';

// ---------------------------------------------------------------------- tiện ích thời gian (giờ Việt Nam UTC+7)
const VN = 7 * 3600_000;
const parseResetMs = (iso?: string, fallbackDay?: string, fallbackTime = '00:00:00'): number => {
  if (iso) {
    const parsed = Date.parse(iso);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallbackDay ? Date.parse(`${fallbackDay}T${fallbackTime}+07:00`) : Date.now() + 3600_000;
};
const formatCountdown = (targetMs: number, nowMs: number): string => {
  const diffMin = Math.max(1, Math.ceil((targetMs - nowMs) / 60_000));
  const days = Math.floor(diffMin / (24 * 60));
  const hours = Math.floor((diffMin % (24 * 60)) / 60);
  const mins = diffMin % 60;
  if (days > 0) return hours > 0 ? `${days} NGÀY ${hours} GIỜ` : `${days} NGÀY`;
  if (hours > 0) return mins > 0 ? `${hours} GIỜ ${mins} PHÚT` : `${hours} GIỜ`;
  return `${mins} PHÚT`;
};
const vnNow = (): Date => new Date(Date.now() + VN);

const QUEST_ICON: Record<string, { icon: IconType; color: string; bg: string }> = {
  xp_earned: { icon: Zap, color: '#b45309', bg: '#fef3c7' },
  correct_answers: { icon: Target, color: '#15803d', bg: '#dcfce7' },
  nodes_completed: { icon: BookOpen, color: '#0369a1', bg: '#e0f2fe' },
  lessons_completed: { icon: BookOpen, color: '#0369a1', bg: '#e0f2fe' },
  perfect_quizzes: { icon: Sparkles, color: '#7e22ce', bg: '#f3e8ff' },
  battles_completed: { icon: Swords, color: '#b91c1c', bg: '#fee2e2' },
  study_minutes: { icon: Clock, color: '#0369a1', bg: '#e0f2fe' },
};

const EARN_RULES: ReadonlyArray<{ text: string; xp: string; gold: string }> = [
  { text: 'Hoàn thành 1 chặng học lần đầu', xp: '+100–200', gold: '+30–80' },
  { text: 'Mở hòm báu trên bản đồ chiến dịch', xp: '+15–60', gold: '+25–100' },
  { text: 'Hoàn thành nhiệm vụ hằng ngày', xp: '+15–45', gold: '+5–25' },
  { text: 'Hoàn thành nhiệm vụ tuần', xp: '+60–150', gold: '+25–75' },
  { text: 'Điểm danh quà hằng ngày (7 ngày)', xp: '–', gold: '+10–50 + Đóng băng' },
];

const DAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const GoldPill: React.FC<{ gold: number; testID?: string }> = ({ gold, testID }) => (
  <View
    testID={testID}
    accessible
    accessibilityLabel={`Em đang có ${num(gold)} vàng`}
    style={{
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: '#fef3c7', borderWidth: 2, borderBottomWidth: 4, borderColor: '#d99a06',
      borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6,
    }}>
    <Coins size={18} color="#b45309" strokeWidth={2.4} />
    <Txt f="heavy" size={15} color="#78350f">{num(gold)} vàng</Txt>
  </View>
);

// ---------------------------------------------------------------------- 1. Màn hình NHIỆM VỤ
const QuestItemCard: React.FC<{ q: GameQuest; onGo?: () => void }> = ({ q, onGo }) => {
  const { c } = useTheme();
  const meta = QUEST_ICON[q.metric] ?? { icon: Star, color: '#b45309', bg: '#fef3c7' };
  const questArt = QUEST_3D_ICON[q.metric] ?? QUEST_3D_ICON.default;
  const done = Boolean(q.completed_at);
  const ratio = q.target > 0 ? Math.min(1, q.progress / q.target) : 0;
  const shown = Math.min(q.progress, q.target);
  return (
    <View
      testID={`quest-row-${q.id}`}
      accessible
      accessibilityLabel={`${q.title}: ${shown} trên ${q.target}${done ? ', đã hoàn thành' : ''}. Thưởng ${q.reward_xp} kinh nghiệm${q.reward_gold ? `, ${q.reward_gold} vàng` : ''}`}
      style={{
        borderRadius: 18, borderWidth: 2, borderBottomWidth: 4,
        borderColor: done ? '#86efac' : S.line,
        backgroundColor: done ? '#f0fdf4' : '#ffffff',
        padding: 14, gap: 10,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: done ? '#dcfce7' : meta.bg, alignItems: 'center', justifyContent: 'center' }}>
          {done ? <Check size={22} color="#15803d" strokeWidth={3} /> : <Image source={questArt} style={{ width: 36, height: 36 }} resizeMode="contain" />}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Txt f="heavy" size={15} color={done ? '#166534' : S.ink} style={{ flexShrink: 1 }}>{q.title}</Txt>
            {done ? <Chip text="Đã xong" icon={Check} bg="#dcfce7" fg="#166534" /> : null}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {q.reward_xp > 0 ? <Chip text={`+${q.reward_xp} KN`} icon={Zap} bg="#fef3c7" fg="#92400e" /> : null}
            {q.reward_gold > 0 ? <Chip text={`+${q.reward_gold} vàng`} icon={Coins} bg="#fff7ed" fg="#9a3412" /> : null}
          </View>
        </View>
        <ChestArt size={42} state={done ? 'opened' : 'locked'} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1, height: 12, borderRadius: 6, backgroundColor: '#efe6d5', overflow: 'hidden' }}>
          <View style={{ height: '100%', width: `${Math.round(ratio * 100)}%`, borderRadius: 6, backgroundColor: done ? S.green : '#e09a1a' }} />
        </View>
        <Txt f="heavy" size={13} color={done ? '#166534' : c.muc2}>{shown}/{q.target}</Txt>
        {!done && onGo ? (
          <Btn title="Làm ngay" icon={ArrowRight} tone="giay" size="sm" onPress={onGo} label={`Thực hiện nhiệm vụ ${q.title}`} />
        ) : null}
      </View>
    </View>
  );
};

export const QuestsScreen: React.FC<{ session: Session; nav: SagaNav }> = ({ session, nav }) => {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 1040;
  const [tick, setTick] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [busyGift, setBusyGift] = useState(false);
  const [busyGoal, setBusyGoal] = useState(false);

  const quests = useLoad<GameQuests>(session, (t) => game.gameQuests(t), [tick, nav.home?.hud.xp]);
  const gift = useLoad<GiftState>(session, (t) => game.giftState(t), [tick]);
  const streak = useLoad<StreakCalendar>(session, (t) => game.streakCalendar(t), [tick, nav.home?.hud.xp]);
  const hudLoad = useLoad<Hud>(session, (t) => game.gameMe(t), [tick, nav.home?.hud.xp]);

  const dailyResetMs = quests.data ? parseResetMs(quests.data.resets.daily_at, quests.data.resets.daily, '00:00:00') : null;
  const weeklyResetMs = quests.data ? parseResetMs(quests.data.resets.weekly_at, quests.data.resets.weekly, '18:00:00') : null;
  const nearestResetMs = dailyResetMs && weeklyResetMs ? Math.min(dailyResetMs, weeklyResetMs) : (dailyResetMs ?? weeklyResetMs);

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (nearestResetMs && t >= nearestResetMs) setTick((n) => n + 1);
    }, 30_000);
    let exact: ReturnType<typeof setTimeout> | null = null;
    if (nearestResetMs) {
      const wait = nearestResetMs - Date.now() + 1000;
      if (wait > 0 && wait <= 6 * 3600_000) {
        exact = setTimeout(() => { setNowMs(Date.now()); setTick((n) => n + 1); }, wait);
      }
    }
    return () => {
      clearInterval(id);
      if (exact) clearTimeout(exact);
    };
  }, [nearestResetMs]);

  const home = nav.home;
  const hud = hudLoad.data;
  const g = gift.data;
  const calDays = streak.data?.days ?? [];
  const firstOffset = calDays[0] ? (new Date(`${calDays[0].day}T12:00:00Z`).getUTCDay() + 6) % 7 : 0;
  const calCells = useMemo(() => [...Array.from({ length: firstOffset }, () => null), ...calDays], [firstOffset, calDays]);

  const now = vnNow();
  const month = now.getUTCMonth() + 1;
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), month, 0)).getUTCDate();
  const monthLeft = daysInMonth - now.getUTCDate() + 1;
  const monthly = quests.data?.monthly ?? { completed: 0, target: 20 };

  const claimDailyGift = async (): Promise<void> => {
    setBusyGift(true);
    try {
      const res = await game.claimGift(session.token);
      gift.set(res.state);
      toast(`Đã nhận quà ngày ${res.day}: +${res.gold} vàng${res.freeze ? ' và 1 Đóng băng chuỗi' : ''}!`);
      nav.refresh();
      setTick((n) => n + 1);
    } catch (e) {
      toast(errorMessage(e, 'Chưa thể nhận quà lúc này.'));
    } finally {
      setBusyGift(false);
    }
  };

  const changeGoal = async (goal: number): Promise<void> => {
    setBusyGoal(true);
    try {
      const nextHud = await game.setDailyGoal(session.token, goal);
      hudLoad.set(nextHud);
      toast(`Đã đặt mục tiêu mỗi ngày: ${goal} điểm KN`);
      nav.refresh();
    } catch (e) {
      toast(errorMessage(e, 'Chưa đổi được mục tiêu.'));
    } finally {
      setBusyGoal(false);
    }
  };

  const goActionFor = (q: GameQuest): void => {
    if (q.metric === 'correct_answers' || q.metric === 'perfect_quizzes') {
      nav.go('cau-hoi');
    } else {
      nav.go('chien-dich');
    }
  };


  const dailyDone = (quests.data?.daily ?? []).filter((x) => Boolean(x.completed_at)).length;
  const dailyTotal = quests.data?.daily.length ?? 0;

  return (
    <SagaPage testID="saga-quests" max={1260}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <HallTitle eyebrow="NHIỆM VỤ ĐÔNG A" ink="Hoàn thành nhiệm vụ," red="nhận vàng & kinh nghiệm" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <GoldPill gold={hud?.gold ?? home?.hud.gold ?? 0} testID="quests-gold-pill" />
          <GameButton title="Mở Cửa hàng" icon={Store} tone="paper" size="sm" onPress={() => nav.go('cua-hang')} testID="quests-open-shop" />
        </View>
      </View>

      {/* Banner nhiệm vụ tháng */}
      <View
        testID="quests-monthly-banner"
        style={{
          borderRadius: 22, backgroundColor: S.red, borderBottomWidth: 6, borderBottomColor: S.redDeep,
          padding: 20, gap: 12,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <View style={{ backgroundColor: '#ffffff', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
              <Txt f="heavy" size={11} color={S.red} style={{ letterSpacing: 0.8 }}>THỬ THÁCH THÁNG {month}</Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Clock size={14} color="#ffe9c2" />
            <Txt f="heavy" size={12} color="#ffe9c2">CÒN {monthLeft} NGÀY</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 220, gap: 8 }}>
            <Txt f="heavy" size={22} color="#ffffff">Hoàn thành {monthly.target} nhiệm vụ trong tháng {month}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, height: 18, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.28)', overflow: 'hidden', justifyContent: 'center' }}>
                <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.round(Math.min(1, monthly.completed / Math.max(1, monthly.target)) * 100)}%`, backgroundColor: S.gold, borderRadius: 9 }} />
                <Txt f="heavy" size={11} center color="#4a2600">{Math.min(monthly.completed, monthly.target)} / {monthly.target}</Txt>
              </View>
            </View>
          </View>
          <Mascot size={56} mood="happy" />
        </View>
      </View>

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 22, alignItems: 'flex-start' }}>
        {/* Cột chính: Nhiệm vụ ngày, Nhiệm vụ tuần, Quà điểm danh 7 ngày */}
        <View style={{ flex: wide ? 1.4 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 20 }}>
          {/* Nhiệm vụ hằng ngày */}
          <BlockCard pad={18} style={{ gap: 12 }} testID="quests-daily-section">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Target size={20} color={S.red} strokeWidth={2.5} />
                <Txt f="heavy" size={18} color={S.ink}>Nhiệm vụ hằng ngày</Txt>
                {dailyTotal > 0 ? <Chip text={`${dailyDone}/${dailyTotal} xong`} bg={dailyDone === dailyTotal ? '#dcfce7' : '#fef3c7'} fg={dailyDone === dailyTotal ? '#166534' : '#92400e'} /> : null}
              </View>
              {quests.data && dailyResetMs ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Clock size={14} color="#b45309" />
                  <Txt f="heavy" size={12} color="#b45309">LÀM MỚI SAU {formatCountdown(dailyResetMs, nowMs)} (24H · 00:00)</Txt>
                </View>
              ) : null}
            </View>
            {!quests.data ? <LoadState loading={quests.loading} error={quests.error} onRetry={quests.reload} /> : (
              <View style={{ gap: 10 }}>
                {quests.data.daily.map((q) => <QuestItemCard key={q.id} q={q} onGo={() => goActionFor(q)} />)}
              </View>
            )}
          </BlockCard>

          {/* Nhiệm vụ tuần này */}
          <BlockCard pad={18} style={{ gap: 12 }} testID="quests-weekly-section">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Swords size={20} color="#0369a1" strokeWidth={2.5} />
                <Txt f="heavy" size={18} color={S.ink}>Nhiệm vụ tuần này</Txt>
              </View>
              {quests.data && weeklyResetMs ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Clock size={14} color="#0369a1" />
                  <Txt f="heavy" size={12} color="#0369a1">LÀM MỚI CN 18:00 · CÒN {formatCountdown(weeklyResetMs, nowMs)}</Txt>
                </View>
              ) : null}
            </View>
            {!quests.data ? <LoadState loading={quests.loading} error={quests.error} onRetry={quests.reload} /> : (
              quests.data.weekly.length ? (
                <View style={{ gap: 10 }}>
                  {quests.data.weekly.map((q) => <QuestItemCard key={q.id} q={q} onGo={() => goActionFor(q)} />)}
                </View>
              ) : <Txt size={14} color={S.muted}>Tuần này chưa có nhiệm vụ nào.</Txt>
            )}
          </BlockCard>

          {/* Quà đăng nhập hằng ngày 7 ngày */}
          <BlockCard pad={18} bg="#fffdf5" color="#e6c88a" style={{ gap: 12 }} testID="quests-gift-section">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Gift size={22} color="#b45309" strokeWidth={2.4} />
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <Txt f="heavy" size={18} color={S.ink}>Quà điểm danh hằng ngày</Txt>
                  </View>
                  <Txt size={12.5} color={S.muted}>Điểm danh đủ 7 ngày liên tiếp để nhận thêm Đóng băng chuỗi ngày.</Txt>
                </View>
              </View>
              <GameButton
                title={g?.claimed_today ? 'Đã nhận hôm nay' : 'Nhận quà ngay'}
                icon={g?.claimed_today ? Check : Gift}
                tone={g?.claimed_today ? 'paper' : 'gold'}
                size="sm"
                disabled={!g || g.claimed_today || busyGift}
                onPress={claimDailyGift}
                testID="gift-claim"
              />
            </View>
            {!g ? <LoadState loading={gift.loading} error={gift.error} onRetry={gift.reload} /> : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {g.days.map((d) => {
                  const got = d.day < g.today_day || (d.day === g.today_day && g.claimed_today);
                  const nowDay = d.day === g.today_day && !g.claimed_today;
                  return (
                    <View
                      key={d.day}
                      accessible
                      accessibilityLabel={`Ngày ${d.day}: ${d.gold} vàng${d.freeze ? ' và 1 Đóng băng chuỗi' : ''}${got ? ', đã nhận' : ''}`}
                      style={{
                        flexGrow: 1, flexBasis: 74, minHeight: 74, borderRadius: 14,
                        borderWidth: nowDay ? 3 : 2,
                        borderColor: nowDay ? S.red : got ? '#86efac' : S.line,
                        backgroundColor: got ? '#dcfce7' : nowDay ? '#fff7ed' : '#ffffff',
                        alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 6,
                      }}>
                      <Txt f="bold" size={11} color={nowDay ? S.red : S.muted}>Ngày {d.day}</Txt>
                      {got ? <Check size={18} color="#15803d" strokeWidth={3} />
                        : d.freeze ? <Snowflake size={18} color="#0284c7" />
                        : <Coins size={18} color="#d97706" />}
                      <Txt f="heavy" size={13} color={S.ink}>+{d.gold}</Txt>
                    </View>
                  );
                })}
              </View>
            )}
          </BlockCard>
        </View>

        {/* Cột phụ: Mục tiêu mỗi ngày, Chuỗi ngày học, Cách kiếm KN & Vàng */}
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 18 }}>
          {/* Mục tiêu mỗi ngày */}
          {hud ? (
            <BlockCard pad={16} style={{ gap: 10 }} testID="quests-daily-goal">
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Txt f="heavy" size={16} color={S.ink}>Mục tiêu mỗi ngày</Txt>
                <Chip text={`${hud.daily.xp}/${hud.daily.goal} KN`} bg={hud.daily.reached ? '#dcfce7' : '#fef3c7'} fg={hud.daily.reached ? '#166534' : '#92400e'} />
              </View>
              <Meter value={hud.daily.goal > 0 ? Math.min(1, hud.daily.xp / hud.daily.goal) : 0} height={11} color={hud.daily.reached ? S.green : S.red} label={`Mục tiêu hôm nay: ${hud.daily.xp} trên ${hud.daily.goal} KN`} />
              <Txt size={13} color={S.muted}>
                {hud.daily.reached ? 'Hôm nay em đã đạt mục tiêu, chuỗi ngày học đã được giữ vững!' : `Còn ${Math.max(0, hud.daily.goal - hud.daily.xp)} điểm KN nữa để hoàn thành mục tiêu hôm nay.`}
              </Txt>
              <View style={{ opacity: busyGoal ? 0.6 : 1 }}>
                <Segmented<number>
                  label="Chọn mức mục tiêu mỗi ngày"
                  value={hud.daily.selected}
                  onChange={(v) => { if (!busyGoal) void changeGoal(v); }}
                  options={hud.daily.options.map((o) => ({ value: o, label: `${o} KN` }))}
                />
              </View>
            </BlockCard>
          ) : null}

          {/* Chuỗi ngày học & Lịch */}
          <BlockCard pad={16} style={{ gap: 10 }} testID="quests-streak-card">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#ffedd5', alignItems: 'center', justifyContent: 'center' }}>
                <Flame size={24} color="#ea580c" fill={(hud?.streak.current ?? home?.hud.streak.current ?? 0) > 0 ? '#ea580c' : 'transparent'} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt f="heavy" size={18} color={S.ink}>Chuỗi {hud?.streak.current ?? home?.hud.streak.current ?? 0} ngày</Txt>
                <Txt size={12.5} color={S.muted}>
                  Kỷ lục: {hud?.streak.longest ?? home?.hud.streak.longest ?? 0} ngày · Đóng băng: {hud?.streak.freezes ?? home?.hud.streak.freezes ?? 0}/{hud?.streak.freeze_max ?? home?.hud.streak.freeze_max ?? 2}
                </Txt>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#eff6ff', borderRadius: 12, padding: 10 }}>
              <Snowflake size={16} color="#0284c7" />
              <Txt size={12.5} color="#0c4a6e" style={{ flex: 1 }}>Nếu lỡ nghỉ một ngày, Đóng băng chuỗi sẽ tự giữ chuỗi giúp em (có thể mua thêm ở Cửa hàng).</Txt>
            </View>
            {streak.loading && !streak.data ? <Spinner /> : calDays.length > 0 ? (
              <View style={{ gap: 4 }} accessibilityLabel={`Lịch ${calDays.length} ngày gần nhất`}>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {DAY_NAMES.map((d) => <View key={d} style={{ flex: 1, alignItems: 'center' }}><Txt f="bold" size={11} color={c.muc3}>{d}</Txt></View>)}
                </View>
                {Array.from({ length: Math.ceil(calCells.length / 7) }, (_, row) => (
                  <View key={row} style={{ flexDirection: 'row', gap: 4 }}>
                    {Array.from({ length: 7 }, (_, col) => {
                      const d = calCells[row * 7 + col];
                      if (!d) return <View key={col} style={{ flex: 1, height: 32 }} />;
                      return (
                        <View
                          key={col}
                          accessible
                          accessibilityLabel={`${d.day}: ${d.reached ? 'đạt mục tiêu' : `${d.xp} KN`}`}
                          style={{
                            flex: 1, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
                            borderWidth: d.today ? 2 : 1, borderColor: d.today ? S.red : d.reached ? '#86efac' : S.line,
                            backgroundColor: d.reached ? '#dcfce7' : '#ffffff',
                          }}>
                          {d.reached ? <Check size={15} color="#15803d" strokeWidth={3} /> : <Txt size={11} color={d.today ? S.red : c.muc3}>{d.day.slice(8)}</Txt>}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </View>
            ) : null}
          </BlockCard>

          {/* Cách kiếm KN & Vàng (từ nhánh fuctionlist) */}
          <BlockCard pad={16} style={{ gap: 10 }} testID="quests-earn-rules">
            <Txt f="heavy" size={16} color={S.ink}>Cách kiếm KN & Vàng</Txt>
            <View style={{ borderRadius: 12, borderWidth: 1, borderColor: S.line, overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', backgroundColor: S.paper2, paddingHorizontal: 10, paddingVertical: 7 }}>
                <Txt f="heavy" size={12} color={S.muted} style={{ flex: 1 }}>Hoạt động</Txt>
                <Txt f="heavy" size={12} color={S.muted} style={{ width: 72, textAlign: 'right' }}>KN</Txt>
                <Txt f="heavy" size={12} color={S.muted} style={{ width: 92, textAlign: 'right' }}>Vàng</Txt>
              </View>
              {EARN_RULES.map((r, i) => (
                <View key={r.text} style={{ flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: S.line, alignItems: 'center' }}>
                  <Txt size={12.5} color={S.ink} style={{ flex: 1, paddingRight: 6 }}>{r.text}</Txt>
                  <Txt f="heavy" size={12} color={S.red} style={{ width: 72, textAlign: 'right' }}>{r.xp}</Txt>
                  <Txt f="heavy" size={12} color="#b45309" style={{ width: 92, textAlign: 'right' }}>{r.gold}</Txt>
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <GameButton title="Vào học ngay" icon={BookOpen} tone="red" size="sm" onPress={() => nav.go('chien-dich')} />
              <GameButton title="Ôn tập câu hỏi" icon={RotateCcw} tone="paper" size="sm" onPress={() => nav.go('cau-hoi')} />
            </View>
          </BlockCard>
        </View>
      </View>
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- 2. Màn hình CỬA HÀNG & KHO ĐỒ (Chợ phiên Thăng Long)
type ShopTabKey = 'all' | 'outfit' | 'weapon' | 'banner' | 'support' | 'look' | 'inventory';
const SHOP_KIND_LABEL: Record<ShopItem['kind'], string> = {
  outfit: 'Trang phục',
  weapon: 'Vũ khí',
  banner: 'Cờ hiệu & Bảo vật',
  streak_freeze: 'Đóng băng chuỗi',
  heart: 'Hồi tim',
  hint: 'Gợi ý 50/50',
};
const SHOP_TABS: ReadonlyArray<{ value: ShopTabKey; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'outfit', label: 'Trang phục' },
  { value: 'weapon', label: 'Vũ khí' },
  { value: 'banner', label: 'Cờ hiệu & Bảo vật' },
  { value: 'support', label: 'Hỗ trợ' },
  { value: 'look', label: 'Khung, Cờ & Danh hiệu' },
  { value: 'inventory', label: 'Kho đồ của em' },
];

const SOURCE_META: Record<'free' | 'achievement' | 'shop', { label: string; bg: string; fg: string }> = {
  free: { label: 'Có sẵn', bg: '#f1e8d6', fg: '#5c4632' },
  achievement: { label: 'Đạt khi chơi', bg: '#dcfce7', fg: '#166534' },
  shop: { label: 'Đã mua', bg: '#fef3c7', fg: '#92400e' },
};

export const ShopScreen: React.FC<{ session: Session; nav: SagaNav }> = ({ session, nav }) => {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 1040;
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<ShopTabKey>('all');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<ShopItem | null>(null);
  const [confirmCosmetic, setConfirmCosmetic] = useState<{ kind: 'frame' | 'flag' | 'title' | 'avatar'; slot: LookSlot } | null>(null);
  const [confirmBooster, setConfirmBooster] = useState<StudyBoosterItem | null>(null);
  const [previewLook, setPreviewLook] = useState<{
    frame?: LookItem | null;
    flag?: LookItem | null;
    title?: LookItem | null;
    avatar?: string | null;
    outfit?: ShopItem | null;
    weapon?: ShopItem | null;
    banner?: ShopItem | null;
  }>({});

  const shop = useLoad<Shop>(session, (t) => game.gameShop(t), [tick]);
  const wardrobe = useLoad<Wardrobe>(session, (t) => saga.wardrobe(t), [tick]);
  const badges = useLoad<BadgeItem[]>(session, (t) => game.gameBadges(t), [tick]);
  const boosters = useLoad<StudyBoostersView>(session, (t) => saga.boosters(t), [tick]);

  const gold = shop.data?.gold ?? wardrobe.data?.gold ?? boosters.data?.gold ?? nav.home?.hud.gold ?? 0;
  const level = shop.data?.level ?? nav.home?.hud.level.level ?? 1;
  const freezes = shop.data?.freezes ?? nav.home?.hud.streak.freezes ?? 0;
  const allItems = shop.data?.items ?? [];
  const studyBoosters = boosters.data?.items ?? [];
  const xpBoostMin = Math.ceil((boosters.data?.xp_boost_left_s ?? 0) / 60);

  const equippedOutfit = allItems.find((i) => i.kind === 'outfit' && i.equipped) ?? null;
  const equippedWeapon = allItems.find((i) => i.kind === 'weapon' && i.equipped) ?? null;
  const equippedBanner = allItems.find((i) => i.kind === 'banner' && i.equipped) ?? null;

  const ownedWearables = useMemo(
    () => allItems.filter((i) => (i.kind === 'outfit' || i.kind === 'weapon' || i.kind === 'banner') && i.owned),
    [allItems],
  );
  const supportItems = useMemo(
    () => allItems.filter((i) => i.kind === 'streak_freeze' || i.kind === 'heart' || i.kind === 'hint'),
    [allItems],
  );
  const earnedBadges = useMemo(() => (badges.data ?? []).filter((b) => b.earned), [badges.data]);

  const filteredItems = useMemo(() => {
    if (tab === 'all') return allItems;
    if (tab === 'support') return supportItems;
    if (tab === 'look' || tab === 'inventory') return [];
    return allItems.filter((i) => i.kind === tab);
  }, [allItems, supportItems, tab]);

  const doBuy = async (): Promise<void> => {
    if (!confirm) return;
    const bought = confirm;
    const wearable = bought.kind === 'outfit' || bought.kind === 'weapon' || bought.kind === 'banner';
    setBusy(true);
    try {
      const res = await game.buyItem(session.token, bought.id);
      if (wearable) {
        const field = bought.kind === 'outfit' ? 'outfit_id' : bought.kind === 'weapon' ? 'weapon_id' : 'banner_id';
        await game.setAppearance(session.token, { [field]: bought.id }).catch(() => undefined);
      }
      toast(
        wearable
          ? `Đã mua & trang bị ${res.item}! Đã lưu vào Kho đồ của em.`
          : `Đã mua ${res.item}! Còn lại ${num(res.gold)} vàng.`,
      );
      setConfirm(null);
      setPreviewLook({});
      setTick((n) => n + 1);
      nav.refresh();
    } catch (e) {
      toast(errorMessage(e, 'Chưa thể mua vật phẩm này.'));
    } finally {
      setBusy(false);
    }
  };

  const doBuyCosmetic = async (): Promise<void> => {
    if (!confirmCosmetic) return;
    setBusy(true);
    try {
      const res = await saga.buyCosmetic(session.token, { kind: confirmCosmetic.kind, code: confirmCosmetic.slot.code });
      wardrobe.set(res.wardrobe);
      setConfirmCosmetic(null);
      setPreviewLook({});
      setTick((n) => n + 1);
      nav.refresh();
      toast(`Đã mua & gắn ${res.item} lên khung đại diện! Đã lưu vào Kho đồ.`);
    } catch (e) {
      toast(errorMessage(e, 'Chưa thể đổi vật phẩm này.'));
    } finally {
      setBusy(false);
    }
  };

  const doBuyBooster = async (): Promise<void> => {
    if (!confirmBooster) return;
    setBusy(true);
    try {
      const res = await saga.buyBooster(session.token, confirmBooster.code);
      boosters.set(res.boosters);
      setConfirmBooster(null);
      setTick((n) => n + 1);
      nav.refresh();
      toast(`Đã mua ${res.item} vào Kho đồ! Còn lại ${num(res.gold)} vàng.`);
    } catch (e) {
      toast(errorMessage(e, 'Chưa thể mua vật phẩm hỗ trợ này.'));
    } finally {
      setBusy(false);
    }
  };

  const doActivateBooster = async (b: StudyBoosterItem): Promise<void> => {
    setBusy(true);
    try {
      const next = await saga.activateBooster(session.token, b.code);
      boosters.set(next);
      toast(`Đã kích hoạt ${b.name}! Em được x2 KN trong 15 phút học tập.`);
    } catch (e) {
      toast(errorMessage(e, 'Chưa thể kích hoạt vật phẩm này.'));
    } finally {
      setBusy(false);
    }
  };

  const doEquipItem = async (item: ShopItem): Promise<void> => {
    const isStarter = item.price === 0 && item.min_level === 1;
    if (item.equipped && isStarter) return;
    const field = item.kind === 'outfit' ? 'outfit_id' : item.kind === 'weapon' ? 'weapon_id' : 'banner_id';
    setBusy(true);
    try {
      await game.setAppearance(session.token, { [field]: item.equipped ? null : item.id });
      setPreviewLook((p) => ({
        ...p,
        ...(item.kind === 'outfit' ? { outfit: undefined } : item.kind === 'weapon' ? { weapon: undefined } : { banner: undefined }),
      }));
      toast(item.equipped ? `Đã cất ${item.name}` : `Đã trang bị ${item.name} lên nhân vật!`);
      setTick((n) => n + 1);
      nav.refresh();
    } catch (e) {
      toast(errorMessage(e, 'Chưa đổi được trang bị.'));
    } finally {
      setBusy(false);
    }
  };

  const doEquipLook = async (body: { frame?: string | null; flag?: string | null; title?: string | null; avatar?: string | null }, msg: string): Promise<void> => {
    setBusy(true);
    try {
      const next = await saga.equipLook(session.token, body);
      wardrobe.set(next);
      setPreviewLook((p) => ({
        ...p,
        ...(body.frame !== undefined ? { frame: undefined } : {}),
        ...(body.flag !== undefined ? { flag: undefined } : {}),
        ...(body.title !== undefined ? { title: undefined } : {}),
        ...(body.avatar !== undefined ? { avatar: undefined } : {}),
      }));
      nav.refresh();
      toast(msg);
    } catch (e) {
      toast(errorMessage(e, 'Chưa đổi được trang trí.'));
    } finally {
      setBusy(false);
    }
  };

  const w = wardrobe.data;
  const shownFrame = previewLook.frame !== undefined ? previewLook.frame : (w?.equipped.frame ?? nav.home?.look?.frame ?? null);
  const shownFlag = previewLook.flag !== undefined ? previewLook.flag : (w?.equipped.flag ?? nav.home?.look?.flag ?? null);
  const shownTitle = previewLook.title !== undefined ? previewLook.title : (w?.equipped.title ?? nav.home?.look?.title ?? null);
  const shownAvatar = previewLook.avatar !== undefined ? previewLook.avatar : (w?.equipped.avatar ?? nav.home?.look?.avatar ?? null);
  const shownOutfit = previewLook.outfit !== undefined ? previewLook.outfit : (equippedOutfit ?? nav.home?.equipment?.outfit ?? null);
  const shownWeapon = previewLook.weapon !== undefined ? previewLook.weapon : (equippedWeapon ?? nav.home?.equipment?.weapon ?? null);
  const shownBanner = previewLook.banner !== undefined ? previewLook.banner : (equippedBanner ?? nav.home?.equipment?.banner ?? null);
  const hasPreview = previewLook.frame !== undefined
    || previewLook.flag !== undefined
    || previewLook.title !== undefined
    || previewLook.avatar !== undefined
    || previewLook.outfit !== undefined
    || previewLook.weapon !== undefined
    || previewLook.banner !== undefined;

  const unlockedFrames = (w?.frames ?? []).filter((f) => f.unlocked);
  const unlockedFlags = (w?.flags ?? []).filter((fl) => fl.unlocked);
  const unlockedTitles = (w?.titles ?? []).filter((t) => t.unlocked);
  const avatarItems = w?.avatar_items ?? [];
  const unlockedAvatars = avatarItems.filter((a) => a.unlocked);
  const totalOwnedCount = ownedWearables.length + unlockedFrames.length + unlockedFlags.length + unlockedTitles.length + unlockedAvatars.length;

  const lookCard = (slot: LookSlot | null, kind: 'frame' | 'flag' | 'title' | 'avatar', options?: { inventoryMode?: boolean }) => {
    const locked = slot ? !slot.unlocked : false;
    const active = kind === 'frame'
      ? (w?.equipped.frame?.code ?? null) === (slot?.code ?? null)
      : kind === 'flag'
        ? (w?.equipped.flag?.code ?? null) === (slot?.code ?? null)
        : kind === 'title'
          ? (w?.equipped.title?.code ?? null) === (slot?.code ?? null)
          : (w?.equipped.avatar ?? null) === (slot?.code ?? null);
    const previewing = Boolean(slot && (
      (kind === 'frame' && previewLook.frame?.code === slot.code)
      || (kind === 'flag' && previewLook.flag?.code === slot.code)
      || (kind === 'title' && previewLook.title?.code === slot.code)
      || (kind === 'avatar' && previewLook.avatar === slot.code)
    ));
    const canBuy = Boolean(locked && slot && (slot.price ?? 0) > 0);
    const shortGold = Boolean(canBuy && slot && (slot.price ?? 0) > gold);
    const noneLabel = kind === 'frame' ? 'Không dùng khung' : kind === 'flag' ? 'Không dùng cờ hiệu' : kind === 'title' ? 'Không dùng danh hiệu' : 'Ảnh của em';
    const srcMeta = slot?.source ? SOURCE_META[slot.source] : null;

    const handleCardPress = () => {
      if (locked) {
        if (slot) {
          setPreviewLook((p) => (
            kind === 'frame'
              ? { ...p, frame: slot }
              : kind === 'flag'
                ? { ...p, flag: slot }
                : kind === 'title'
                  ? { ...p, title: slot }
                  : { ...p, avatar: slot.code }
          ));
        }
        return;
      }
      const payload = kind === 'frame'
        ? { frame: slot?.code ?? null }
        : kind === 'flag'
          ? { flag: slot?.code ?? null }
          : kind === 'title'
            ? { title: slot?.code ?? null }
            : { avatar: slot?.code ?? null };
      const msg = slot
        ? `Đã gắn ${slot.name} lên khung đại diện!`
        : kind === 'frame' ? 'Đã bỏ khung ảnh' : kind === 'flag' ? 'Đã bỏ cờ hiệu' : kind === 'title' ? 'Đã bỏ danh hiệu' : 'Đã đổi về ảnh của em';
      void doEquipLook(payload, msg);
    };

    return (
      <View
        key={`${options?.inventoryMode ? 'inv-' : ''}${kind}-${slot?.code ?? 'none'}`}
        testID={`${options?.inventoryMode ? 'inv' : 'shop'}-look-${kind}-${slot?.code ?? 'none'}`}
        style={{
          flexGrow: 1, flexBasis: 175, maxWidth: 240, minHeight: 182, borderRadius: 16,
          borderWidth: 2, borderBottomWidth: 4,
          borderColor: active ? S.green : previewing ? '#d97706' : S.line,
          backgroundColor: active ? '#f0fdf4' : previewing ? '#fffbeb' : '#ffffff',
          padding: 12, gap: 8, alignItems: 'center', justifyContent: 'space-between',
        }}>
        <Pressable
          onPress={handleCardPress}
          disabled={busy || (!locked && active)}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          style={({ pressed }) => ({ alignItems: 'center', gap: 6, width: '100%', opacity: pressed ? 0.85 : 1 })}>
          <View style={{ minHeight: 74, alignItems: 'center', justifyContent: 'center', opacity: locked ? 0.72 : 1 }}>
            {kind === 'frame' ? (
              <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} preset={shownAvatar} size={52} frame={slot} outfit={shownOutfit} />
            ) : kind === 'flag' ? (
              slot ? <FlagMark flag={slot} size={48} /> : <Txt size={13} color={S.muted}>(Không dùng)</Txt>
            ) : kind === 'avatar' ? (
              slot ? <CharacterAvatar code={slot.code} size={58} outfitCode={shownOutfit?.code} /> : <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={54} />
            ) : slot ? (
              <TitleBadge title={slot} size="md" center />
            ) : (
              <Txt size={13} color={S.muted}>(Không dùng)</Txt>
            )}
            {locked ? (
              <View style={{ position: 'absolute', right: -6, bottom: -2, width: 24, height: 24, borderRadius: 12, backgroundColor: '#ffffff', borderWidth: 1, borderColor: S.line, alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={13} color={S.muted} />
              </View>
            ) : null}
          </View>
          <Txt f="heavy" size={13.5} center numberOfLines={2} color={S.ink}>
            {slot ? slot.name : noneLabel}
          </Txt>
          {srcMeta && !locked ? <Chip text={srcMeta.label} bg={srcMeta.bg} fg={srcMeta.fg} /> : null}
          {locked && slot && slot.need !== 'Mua bằng vàng tại Cửa hàng' ? <Txt size={11} color={S.muted} center numberOfLines={2}>{slot.need}</Txt> : null}
        </Pressable>

        {active ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}>
            <Check size={14} color="#15803d" strokeWidth={3} />
            <Txt f="heavy" size={12.5} color="#15803d">Đang gắn</Txt>
          </View>
        ) : !locked ? (
          <GameButton
            title={slot ? 'Trang bị ngay' : 'Bỏ dùng'}
            tone={slot ? 'green' : 'paper'}
            size="sm"
            disabled={busy}
            onPress={handleCardPress}
            testID={`${options?.inventoryMode ? 'inv' : 'shop'}-equip-${kind}-${slot?.code ?? 'none'}`}
          />
        ) : canBuy && slot ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <GameButton
              title={shortGold ? `Thiếu ${num((slot.price ?? 0) - gold)}` : `${num(slot.price ?? 0)} vàng`}
              icon={Coins}
              tone={shortGold ? 'paper' : 'gold'}
              size="sm"
              disabled={busy || shortGold}
              onPress={() => setConfirmCosmetic({ kind, slot })}
              testID={`shop-buy-${kind}-${slot.code}`}
            />
            <Pressable
              onPress={handleCardPress}
              accessibilityRole="button"
              style={{ paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10, borderWidth: 1, borderColor: previewing ? '#d97706' : S.line, backgroundColor: previewing ? '#fef3c7' : S.paper2 }}>
              <Txt f="bold" size={11} color={previewing ? '#92400e' : S.muted}>{previewing ? 'Đang xem' : 'Xem thử'}</Txt>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={handleCardPress}
            accessibilityRole="button"
            style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1, borderColor: previewing ? '#d97706' : S.line, backgroundColor: previewing ? '#fef3c7' : S.paper2 }}>
            <Txt f="bold" size={11.5} color={previewing ? '#92400e' : S.muted}>{previewing ? 'Đang xem thử' : 'Bấm xem thử'}</Txt>
          </Pressable>
        )}
      </View>
    );
  };

  const renderShopItemCard = (item: ShopItem, inventoryMode = false) => {
    const art = SHOP_ITEM_ART[item.code];
    const Icon = iconOf(item.icon);
    const wearable = item.kind === 'outfit' || item.kind === 'weapon' || item.kind === 'banner';
    const isStarter = item.price === 0 && item.min_level === 1;
    const short = !item.owned && item.price > gold;
    const previewing = wearable && (
      (item.kind === 'outfit' && previewLook.outfit?.code === item.code)
      || (item.kind === 'weapon' && previewLook.weapon?.code === item.code)
      || (item.kind === 'banner' && previewLook.banner?.code === item.code)
    );
    const sourceBadge = item.owned
      ? (isStarter ? SOURCE_META.free : item.free_unlock ? SOURCE_META.achievement : SOURCE_META.shop)
      : null;

    const previewWearable = () => {
      if (!wearable) return;
      setPreviewLook((p) => (
        item.kind === 'outfit' ? { ...p, outfit: item } : item.kind === 'weapon' ? { ...p, weapon: item } : { ...p, banner: item }
      ));
    };

    return (
      <View
        key={`${inventoryMode ? 'inv-' : ''}${item.id}`}
        testID={`${inventoryMode ? 'inv' : 'shop'}-item-${item.code}`}
        style={{
          flexGrow: 1, flexBasis: wide ? 240 : 210, maxWidth: wide ? 360 : '100%',
          borderRadius: 18, borderWidth: 2, borderBottomWidth: 5,
          borderColor: item.equipped ? S.green : previewing ? '#d97706' : item.locked ? '#e5dccb' : S.line,
          backgroundColor: item.equipped ? '#f0fdf4' : previewing ? '#fffbeb' : '#ffffff',
          padding: 14, gap: 10, justifyContent: 'space-between', opacity: item.locked ? 0.82 : 1,
        }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              onPress={wearable && !item.owned ? previewWearable : undefined}
              disabled={!wearable || item.owned}
              style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: `${item.color}16`, borderWidth: 1.5, borderColor: `${item.color}44`, alignItems: 'center', justifyContent: 'center', padding: 3 }}>
              {art ? (
                <Image source={art} style={{ width: 54, height: 54 }} resizeMode="contain" />
              ) : (
                <Icon size={24} color={item.color} strokeWidth={2.3} />
              )}
            </Pressable>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Txt f="heavy" size={15} color={S.ink} numberOfLines={2}>{item.name}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Chip text={SHOP_KIND_LABEL[item.kind]} bg={S.paper2} fg={S.muted} />
                {item.equipped ? <Chip text="Đang dùng" icon={Check} bg="#dcfce7" fg="#166534" /> : null}
                {inventoryMode && sourceBadge ? <Chip text={sourceBadge.label} bg={sourceBadge.bg} fg={sourceBadge.fg} /> : null}
                {!wearable && item.qty !== undefined && item.qty > 0 ? <Chip text={`Đang có ${item.qty}`} bg="#e0f2fe" fg="#075985" /> : null}
              </View>
            </View>
          </View>
          {item.description ? <Txt size={13} color={S.muted} style={{ lineHeight: 18 }}>{item.description}</Txt> : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 4, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {item.locked ? (
              <>
                <Lock size={14} color={S.muted} />
                <Txt f="bold" size={12.5} color={S.muted}>Mở ở cấp {item.min_level}</Txt>
              </>
            ) : item.owned && wearable ? (
              <Txt f="bold" size={12.5} color="#15803d">Đã có trong Kho đồ</Txt>
            ) : item.free_unlock ? (
              <Txt f="bold" size={12.5} color="#0369a1">Tặng ở cấp {item.min_level}</Txt>
            ) : (
              <>
                <Coins size={15} color="#b45309" />
                <Txt f="heavy" size={14} color="#92400e">{num(item.price)} vàng</Txt>
              </>
            )}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {wearable && !item.owned ? (
              <Pressable
                onPress={previewWearable}
                accessibilityRole="button"
                style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: previewing ? '#d97706' : S.line, backgroundColor: previewing ? '#fef3c7' : S.paper2 }}>
                <Txt f="bold" size={11.5} color={previewing ? '#92400e' : S.muted}>{previewing ? 'Đang thử' : 'Thử'}</Txt>
              </Pressable>
            ) : null}
            {wearable && item.owned ? (
              item.equipped && isStarter ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#dcfce7' }}>
                  <Check size={14} color="#15803d" strokeWidth={3} />
                  <Txt f="heavy" size={12} color="#15803d">Mặc định</Txt>
                </View>
              ) : (
                <GameButton
                  title={item.equipped ? 'Cất' : 'Trang bị'}
                  tone={item.equipped ? 'paper' : 'green'}
                  size="sm"
                  disabled={busy}
                  onPress={() => void doEquipItem(item)}
                  testID={`${inventoryMode ? 'inv' : 'shop'}-equip-${item.code}`}
                />
              )
            ) : (
              <GameButton
                title={item.locked ? `Cấp ${item.min_level}` : short ? `Thiếu ${num(item.price - gold)}` : 'Mua'}
                icon={item.locked ? Lock : Coins}
                tone={item.locked || short ? 'paper' : 'gold'}
                size="sm"
                disabled={busy || item.locked || short || item.free_unlock}
                onPress={() => setConfirm(item)}
                testID={`shop-buy-${item.code}`}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderStudyBoosterCard = (b: StudyBoosterItem) => {
    const art = SHOP_ITEM_ART[b.code];
    const full = b.qty >= b.max_qty;
    const short = !full && b.price > gold;
    return (
      <View
        key={b.code}
        testID={`shop-booster-${b.code}`}
        style={{
          flexGrow: 1, flexBasis: wide ? 240 : 210, maxWidth: wide ? 360 : '100%',
          borderRadius: 18, borderWidth: 2, borderBottomWidth: 5,
          borderColor: b.qty > 0 ? '#86efac' : S.line,
          backgroundColor: b.qty > 0 ? '#f8fff9' : '#ffffff',
          padding: 14, gap: 10, justifyContent: 'space-between',
        }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: `${b.color}16`, borderWidth: 1.5, borderColor: `${b.color}44`, alignItems: 'center', justifyContent: 'center', padding: 3 }}>
              {art ? <Image source={art} style={{ width: 54, height: 54 }} resizeMode="contain" /> : <Sparkles size={24} color={b.color} />}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Txt f="heavy" size={15} color={S.ink} numberOfLines={2}>{b.name}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Chip text={b.badge} bg={`${b.color}1a`} fg={b.color} />
                {b.qty > 0 ? <Chip text={`Đang có ${b.qty}/${b.max_qty}`} bg="#e0f2fe" fg="#075985" /> : null}
              </View>
            </View>
          </View>
          <Txt size={13} color={S.muted} style={{ lineHeight: 18 }}>{b.description}</Txt>
          <Txt size={11.5} color="#7a6855">Dùng tại: {b.where} · {b.inspired_by}</Txt>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 4, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Coins size={15} color="#b45309" />
            <Txt f="heavy" size={14} color="#92400e">{num(b.price)} vàng</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {b.activatable && b.qty > 0 ? (
              <GameButton
                title={xpBoostMin > 0 ? `+15p (${xpBoostMin}p)` : 'Kích hoạt'}
                icon={Sparkles}
                tone="green"
                size="sm"
                disabled={busy}
                onPress={() => void doActivateBooster(b)}
                testID={`shop-activate-${b.code}`}
              />
            ) : null}
            <GameButton
              title={full ? `Đã đủ ${b.max_qty}` : short ? `Thiếu ${num(b.price - gold)}` : 'Mua'}
              icon={full ? Check : Coins}
              tone={full || short ? 'paper' : 'gold'}
              size="sm"
              disabled={busy || full || short}
              onPress={() => setConfirmBooster(b)}
              testID={`shop-buy-booster-${b.code}`}
            />
          </View>
        </View>
      </View>
    );
  };

  const equippedSummaryRows: Array<{ label: string; name: string; art?: ImageSourcePropType }> = [
    { label: 'Khung ảnh', name: shownFrame?.name ?? 'Chưa gắn', art: shownFrame ? FRAME_ART[shownFrame.code] : undefined },
    { label: 'Logo góc ảnh', name: shownFlag?.name ?? 'Chưa gắn', art: shownFlag ? FLAG_ART[shownFlag.code] : undefined },
    { label: 'Trang phục', name: shownOutfit?.name ?? 'Mặc định', art: shownOutfit?.code ? SHOP_ITEM_ART[shownOutfit.code] : undefined },
    { label: 'Vũ khí', name: shownWeapon?.name ?? 'Mặc định', art: shownWeapon?.code ? SHOP_ITEM_ART[shownWeapon.code] : undefined },
    { label: 'Cờ hiệu', name: shownBanner?.name ?? 'Mặc định', art: shownBanner?.code ? SHOP_ITEM_ART[shownBanner.code] : undefined },
  ];

  return (
    <SagaPage testID="saga-shop" max={1280}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <HallTitle eyebrow="CHỢ PHIÊN THĂNG LONG" ink="Cửa hàng &" red="Kho đồ Đông A" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <GoldPill gold={gold} testID="shop-gold-balance" />
          <Chip text={`Cấp ${level}`} icon={Star} bg="#fee2e2" fg="#991b1b" />
          <Chip text={`Đóng băng: ${freezes}`} icon={Snowflake} bg="#e0f2fe" fg="#075985" />
          {xpBoostMin > 0 ? <Chip text={`x2 KN · ~${xpBoostMin}p`} icon={Sparkles} bg="#fef3c7" fg="#92400e" /> : null}
          <GameButton
            title={`Kho đồ (${totalOwnedCount})`}
            icon={Archive}
            tone={tab === 'inventory' ? 'green' : 'paper'}
            size="sm"
            onPress={() => setTab('inventory')}
            testID="shop-open-inventory"
          />
        </View>
      </View>

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 22, alignItems: 'flex-start' }}>
        {/* Cột trái: Khung trưng bày nhân vật trực tiếp — hiển thị đầy đủ ảnh đại diện, khung, logo góc, danh hiệu + 3 trang bị xung quanh */}
        <View style={{ width: wide ? 320 : '100%', gap: 16 }}>
          <BlockCard pad={18} bg="#fffdf5" color={hasPreview ? '#d97706' : '#e6c88a'} style={{ alignItems: 'center', gap: 10 }} testID="shop-preview-card">
            {hasPreview ? (
              <Chip text="Đang xem thử (chưa lưu)" bg="#fef3c7" fg="#92400e" />
            ) : (
              <Chip text="Đang hiển thị trên hồ sơ" icon={Check} bg="#dcfce7" fg="#166534" />
            )}
            <AvatarEquipmentStage
              name={session.user.full_name}
              uri={session.user.avatar_url}
              preset={shownAvatar}
              size={92}
              frame={shownFrame}
              flag={shownFlag}
              equipment={{ outfit: shownOutfit, weapon: shownWeapon, banner: shownBanner }}
              testID="shop-preview-avatar"
            />
            <Txt f="heavy" size={18} color={S.ink} center>{session.user.full_name}</Txt>
            {shownTitle ? <TitleBadge title={shownTitle} size="md" center /> : <Txt size={12.5} color={S.muted}>Chưa trang bị danh hiệu</Txt>}
            {hasPreview ? (
              <Btn title="Bỏ xem thử" tone="ghost" size="sm" onPress={() => setPreviewLook({})} testID="shop-preview-reset" />
            ) : null}
            <View style={{ alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: '#eddcb9', paddingTop: 10, gap: 7 }} testID="shop-equipped-list">
              <Txt f="bold" size={11.5} color={S.muted} style={{ letterSpacing: 0.5 }}>TRANG BỊ TRÊN KHUNG ĐẠI DIỆN</Txt>
              {equippedSummaryRows.map((row) => (
                <View key={row.label} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Txt size={12.5} color={S.muted}>{row.label}:</Txt>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
                    {row.art ? <Image source={row.art} style={{ width: 22, height: 22 }} resizeMode="contain" /> : null}
                    <Txt f="bold" size={12.5} color={S.ink} numberOfLines={1}>{row.name}</Txt>
                  </View>
                </View>
              ))}
            </View>
          </BlockCard>

          <BlockCard pad={16} bg={S.greenSoft} color="#cfe6c4" style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="#166534" />
              <Txt f="heavy" size={14} color="#166534">Học sử kiếm vàng · Đổi trang bị đẹp</Txt>
            </View>
            <Txt size={13} color={S.muted} style={{ lineHeight: 19 }}>
              Mọi trang phục, vũ khí, nhân vật, khung ảnh, cờ hiệu và danh hiệu mua tại Chợ phiên đều được lưu vĩnh viễn trong <Txt f="bold" size={13} color="#166534">Kho đồ của em</Txt>. Bấm Trang bị để đổi ngay lên khung đại diện!
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <GameButton title="Làm nhiệm vụ kiếm vàng" icon={Target} tone="paper" size="sm" onPress={() => nav.go('nhiem-vu')} />
              <GameButton title="Hồ sơ của em" icon={User} tone="paper" size="sm" onPress={() => nav.go('ho-so')} />
            </View>
          </BlockCard>
        </View>

        {/* Cột phải: Bộ lọc danh mục + Danh sách vật phẩm / Khung & Cờ / Kho đồ của em */}
        <View style={{ flex: 1, width: wide ? undefined : '100%', minWidth: 0, gap: 16 }}>
          <Segmented<ShopTabKey> label="Danh mục cửa hàng" value={tab} onChange={setTab} options={[...SHOP_TABS]} />

          {tab === 'inventory' ? (
            !w || !shop.data ? (
              <LoadState loading={wardrobe.loading || shop.loading} error={wardrobe.error || shop.error} onRetry={() => { wardrobe.reload(); shop.reload(); }} />
            ) : (
              <View style={{ gap: 18 }} testID="shop-inventory-section">
                {/* Thanh tóm tắt tổng số vật phẩm trong Kho đồ */}
                <BlockCard pad={16} bg="#fffdf5" color="#e6c88a" style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Archive size={20} color={S.red} strokeWidth={2.4} />
                      <Txt f="heavy" size={17} color={S.ink}>Kho đồ của em</Txt>
                    </View>
                    <Chip text={`${totalOwnedCount} món đang sở hữu`} icon={Check} bg="#dcfce7" fg="#166534" />
                  </View>
                  <Txt size={13} color={S.muted}>
                    Tất cả vật phẩm em đạt được khi hoàn thành chặng, mở hòm báu, lên cấp hoặc đổi bằng vàng đều lưu tại đây. Chọn bất kỳ món nào để gắn ngay lên khung đại diện!
                  </Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <Chip text={`Trang bị: ${ownedWearables.length}/${allItems.filter((i) => i.kind === 'outfit' || i.kind === 'weapon' || i.kind === 'banner').length}`} bg="#f1e8d6" fg={S.ink} />
                    <Chip text={`Nhân vật: ${unlockedAvatars.length}/${avatarItems.length}`} bg="#ede9fe" fg="#5b21b6" />
                    <Chip text={`Khung ảnh: ${unlockedFrames.length}/${w.frames.length}`} bg="#fef3c7" fg="#92400e" />
                    <Chip text={`Logo góc ảnh: ${unlockedFlags.length}/${(w.flags ?? []).length}`} bg="#fee2e2" fg="#991b1b" />
                    <Chip text={`Danh hiệu: ${unlockedTitles.length}/${w.titles.length}`} bg="#e0f2fe" fg="#075985" />
                    <Chip text={`Huy hiệu: ${earnedBadges.length}/${(badges.data ?? []).length}`} bg="#dcfce7" fg="#166534" />
                  </View>
                </BlockCard>

                {/* 1. Trang phục, Vũ khí & Cờ hiệu đã sở hữu */}
                <BlockCard pad={16} style={{ gap: 12 }} testID="inv-wearables">
                  <Txt f="heavy" size={16} color={S.ink}>Trang phục, Vũ khí & Cờ hiệu đang có ({ownedWearables.length})</Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                    {ownedWearables.map((item) => renderShopItemCard(item, true))}
                  </View>
                </BlockCard>

                {/* 2. Khung ảnh đại diện đã mở */}
                <BlockCard pad={16} style={{ gap: 12 }} testID="inv-frames">
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <Txt f="heavy" size={16} color={S.ink}>Khung ảnh đại diện đã mở ({unlockedFrames.length}/{w.frames.length})</Txt>
                    <Btn title="Xem thêm ở Cửa hàng" tone="ghost" size="sm" onPress={() => setTab('look')} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {lookCard(null, 'frame', { inventoryMode: true })}
                    {unlockedFrames.map((f) => lookCard(f, 'frame', { inventoryMode: true }))}
                  </View>
                </BlockCard>

                {/* 3. Logo cờ hiệu góc ảnh đã mở */}
                <BlockCard pad={16} style={{ gap: 12 }} testID="inv-flags">
                  <Txt f="heavy" size={16} color={S.ink}>Logo cờ hiệu góc ảnh đã mở ({unlockedFlags.length}/{(w.flags ?? []).length})</Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {lookCard(null, 'flag', { inventoryMode: true })}
                    {unlockedFlags.map((fl) => lookCard(fl, 'flag', { inventoryMode: true }))}
                  </View>
                </BlockCard>

                {/* 4. Danh hiệu đã đạt */}
                <BlockCard pad={16} style={{ gap: 12 }} testID="inv-titles">
                  <Txt f="heavy" size={16} color={S.ink}>Danh hiệu đã đạt ({unlockedTitles.length}/{w.titles.length})</Txt>
                  {unlockedTitles.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                      {lookCard(null, 'title', { inventoryMode: true })}
                      {unlockedTitles.map((t) => lookCard(t, 'title', { inventoryMode: true }))}
                    </View>
                  ) : (
                    <Txt size={13} color={S.muted}>Chưa có danh hiệu nào. Mở hòm báu trên bản đồ chiến dịch hoặc hoàn thành nhiệm vụ thế giới khối để nhận danh hiệu nhé!</Txt>
                  )}
                </BlockCard>

                {/* 5. Ảnh đại diện nhân vật */}
                <BlockCard pad={16} style={{ gap: 10 }} testID="inv-avatars">
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <Txt f="heavy" size={16} color={S.ink}>Ảnh đại diện nhân vật đã sở hữu ({unlockedAvatars.length}/{avatarItems.length})</Txt>
                    <Btn title="Mua thêm ở Cửa hàng" tone="ghost" size="sm" onPress={() => setTab('look')} />
                  </View>
                  <AvatarPicker codes={w.avatars} value={w.equipped.avatar ?? null} name={session.user.full_name} uri={session.user.avatar_url} busy={busy} onPick={(avatar) => void doEquipLook({ avatar }, 'Đã đổi ảnh đại diện!')} />
                </BlockCard>

                {/* 6. Vật phẩm & Sách lược hỗ trợ học tập đang giữ */}
                <BlockCard pad={16} style={{ gap: 10 }} testID="inv-support">
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <Txt f="heavy" size={16} color={S.ink}>Vật phẩm & Sách lược hỗ trợ học tập đang giữ</Txt>
                    {xpBoostMin > 0 ? <Chip text={`x2 KN đang bật · còn ~${xpBoostMin} phút`} icon={Sparkles} bg="#fef3c7" fg="#92400e" /> : null}
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {supportItems.map((it) => {
                      const art = SHOP_ITEM_ART[it.code];
                      const qty = it.qty ?? 0;
                      return (
                        <View key={it.id} style={{ flexGrow: 1, flexBasis: 205, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: qty > 0 ? '#86efac' : S.line, backgroundColor: '#ffffff' }}>
                          {art ? <Image source={art} style={{ width: 42, height: 42 }} resizeMode="contain" /> : null}
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Txt f="heavy" size={13.5} color={S.ink} numberOfLines={1}>{it.name}</Txt>
                            <Txt size={12} color={qty > 0 ? '#15803d' : S.muted}>
                              {it.kind === 'heart' ? 'Dùng ngay khi mua' : `Đang giữ: ${qty}`}
                            </Txt>
                          </View>
                        </View>
                      );
                    })}
                    {studyBoosters.map((b) => {
                      const art = SHOP_ITEM_ART[b.code];
                      return (
                        <View key={b.code} style={{ flexGrow: 1, flexBasis: 205, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1.5, borderColor: b.qty > 0 ? '#86efac' : S.line, backgroundColor: '#ffffff' }}>
                          {art ? <Image source={art} style={{ width: 42, height: 42 }} resizeMode="contain" /> : null}
                          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                            <Txt f="heavy" size={13.5} color={S.ink} numberOfLines={1}>{b.name}</Txt>
                            <Txt size={12} color={b.qty > 0 ? '#15803d' : S.muted}>Đang giữ: {b.qty}/{b.max_qty}</Txt>
                            {b.activatable && b.qty > 0 ? (
                              <Pressable onPress={() => void doActivateBooster(b)} disabled={busy} accessibilityRole="button" style={{ alignSelf: 'flex-start', marginTop: 2, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: '#dcfce7' }}>
                                <Txt f="heavy" size={11} color="#166534">Kích hoạt x2 KN</Txt>
                              </Pressable>
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </BlockCard>

                {/* 7. Huy hiệu đã đạt */}
                <BlockCard pad={16} style={{ gap: 10 }} testID="inv-badges">
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Award size={18} color={S.red} strokeWidth={2.4} />
                      <Txt f="heavy" size={16} color={S.ink}>Huy hiệu thành tích đã đạt ({earnedBadges.length}/{(badges.data ?? []).length})</Txt>
                    </View>
                    <Btn title="Xem tất cả ở Hồ sơ" tone="ghost" size="sm" onPress={() => nav.go('ho-so')} />
                  </View>
                  {earnedBadges.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                      {earnedBadges.map((b) => (
                        <View key={b.id} style={{ width: 112, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: '#e6c88a', backgroundColor: '#fffdf5', alignItems: 'center', gap: 6 }}>
                          {BADGE_ART[b.code] ? <Image source={BADGE_ART[b.code]} style={{ width: 52, height: 52 }} resizeMode="contain" /> : null}
                          <Txt f="bold" size={12} center numberOfLines={2} color={S.ink}>{b.name}</Txt>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Txt size={13} color={S.muted}>Chưa mở huy hiệu nào. Hoàn thành chặng đầu tiên hoặc giữ chuỗi học để nhận huy hiệu nhé!</Txt>
                  )}
                </BlockCard>
              </View>
            )
          ) : tab === 'look' ? (
            !w ? <LoadState loading={wardrobe.loading} error={wardrobe.error} onRetry={wardrobe.reload} /> : (
              <View style={{ gap: 18 }} testID="shop-look-section">
                <BlockCard pad={16} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <Txt f="heavy" size={16} color={S.ink}>Ảnh đại diện nhân vật ({unlockedAvatars.length}/{avatarItems.length} đã sở hữu)</Txt>
                    <Txt size={12} color={S.muted}>Đổi bằng vàng để mở khóa thêm Rồng Con, nhân vật Đông A và danh tướng nhà Trần</Txt>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {lookCard(null, 'avatar')}
                    {avatarItems.map((a) => lookCard(a, 'avatar'))}
                  </View>
                </BlockCard>
                <BlockCard pad={16} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <Txt f="heavy" size={16} color={S.ink}>Khung ảnh đại diện ({unlockedFrames.length}/{w.frames.length} đã sở hữu)</Txt>
                    <Txt size={12} color={S.muted}>Đổi bằng vàng để gắn trực tiếp quanh ảnh đại diện</Txt>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {lookCard(null, 'frame')}
                    {w.frames.map((f) => lookCard(f, 'frame'))}
                  </View>
                </BlockCard>
                {w.flags?.length ? (
                  <BlockCard pad={16} style={{ gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                      <Txt f="heavy" size={16} color={S.ink}>Logo cờ hiệu góc ảnh ({unlockedFlags.length}/{w.flags.length} đã sở hữu)</Txt>
                      <Txt size={12} color={S.muted}>Đổi bằng vàng để gắn nổi bật ở góc phải khung ảnh đại diện</Txt>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                      {lookCard(null, 'flag')}
                      {w.flags.map((fl) => lookCard(fl, 'flag'))}
                    </View>
                  </BlockCard>
                ) : null}
                <BlockCard pad={16} style={{ gap: 10 }}>
                  <Txt f="heavy" size={16} color={S.ink}>Danh hiệu chiến công ({unlockedTitles.length}/{w.titles.length} đã sở hữu)</Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {lookCard(null, 'title')}
                    {[...w.titles]
                      .sort((a, b) => Number(Boolean(TITLE_ART[b.code])) - Number(Boolean(TITLE_ART[a.code])))
                      .map((t) => lookCard(t, 'title'))}
                  </View>
                </BlockCard>
              </View>
            )
          ) : !shop.data ? (
            <LoadState loading={shop.loading} error={shop.error} onRetry={shop.reload} />
          ) : filteredItems.length === 0 ? (
            <Card flat pad={24} style={{ alignItems: 'center', gap: 8 }}>
              <ShoppingBag size={28} color={c.muc3} />
              <Txt f="bold" size={15}>Chưa có vật phẩm trong mục này</Txt>
            </Card>
          ) : (
            <View style={{ gap: 18 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }} testID="shop-items-grid">
                {filteredItems.map((item) => renderShopItemCard(item, false))}
                {(tab === 'support' || tab === 'all') ? studyBoosters.map((b) => renderStudyBoosterCard(b)) : null}
              </View>

              {/* Trên tab "Tất cả", trưng bày thêm Ảnh đại diện, Khung ảnh, Logo cờ hiệu và Danh hiệu đổi bằng vàng */}
              {tab === 'all' && w ? (
                <>
                  {avatarItems.length ? (
                    <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-avatars">
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <Txt f="heavy" size={16} color={S.ink}>Ảnh đại diện nhân vật</Txt>
                        <Txt size={12} color={S.muted}>Đổi bằng vàng để mở khóa thêm Rồng Con, nhân vật Đông A và danh tướng nhà Trần</Txt>
                      </View>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                        {avatarItems.map((a) => lookCard(a, 'avatar'))}
                      </View>
                    </BlockCard>
                  ) : null}

                  <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-frames">
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <Txt f="heavy" size={16} color={S.ink}>Khung ảnh đại diện</Txt>
                      <Txt size={12} color={S.muted}>Đổi bằng vàng để mở khóa và gắn lên khung ảnh đại diện</Txt>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                      {w.frames.map((f) => lookCard(f, 'frame'))}
                    </View>
                  </BlockCard>

                  {w.flags?.length ? (
                    <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-flags">
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <Txt f="heavy" size={16} color={S.ink}>Logo cờ hiệu góc ảnh</Txt>
                        <Txt size={12} color={S.muted}>Đổi bằng vàng để gắn nổi bật lên góc ảnh đại diện</Txt>
                      </View>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                        {w.flags.map((fl) => lookCard(fl, 'flag'))}
                      </View>
                    </BlockCard>
                  ) : null}

                  {w.titles.length ? (
                    <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-titles">
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <Txt f="heavy" size={16} color={S.ink}>Danh hiệu chiến công</Txt>
                        <Txt size={12} color={S.muted}>Gồm 20 dải danh hiệu vẽ tay Hào Khí Đông A — đổi bằng vàng để trang bị ngay</Txt>
                      </View>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                        {[...w.titles]
                          .sort((a, b) => Number(Boolean(TITLE_ART[b.code])) - Number(Boolean(TITLE_ART[a.code])))
                          .map((t) => lookCard(t, 'title'))}
                      </View>
                    </BlockCard>
                  ) : null}
                </>
              ) : null}
            </View>
          )}
        </View>
      </View>

      {/* Hộp xác nhận mua vật phẩm Cửa hàng */}
      {confirm ? (
        <Sheet
          open
          onClose={() => (busy ? undefined : setConfirm(null))}
          title={`Mua ${confirm.name}?`}
          subtitle={`Giá ${num(confirm.price)} vàng · Em đang có ${num(gold)} vàng`}
          footer={(
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn title="Để sau" tone="giay" onPress={() => setConfirm(null)} disabled={busy} style={{ flex: 1 }} testID="shop-cancel" />
              <Btn title={`Mua · ${num(confirm.price)} vàng`} icon={Coins} tone="son" onPress={() => void doBuy()} loading={busy} style={{ flex: 1 }} testID="shop-confirm" />
            </View>
          )}>
          <View style={{ gap: 10 }} testID="shop-confirm-body">
            {SHOP_ITEM_ART[confirm.code] ? (
              <View style={{ alignSelf: 'center', width: 88, height: 88, borderRadius: 20, backgroundColor: `${confirm.color}16`, borderWidth: 1.5, borderColor: `${confirm.color}44`, alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                <Image source={SHOP_ITEM_ART[confirm.code]} style={{ width: 76, height: 76 }} resizeMode="contain" />
              </View>
            ) : null}
            {confirm.description ? <Txt size={14} color={S.ink}>{confirm.description}</Txt> : null}
            <Txt size={14} color={S.muted} style={{ lineHeight: 21 }}>
              Sau khi mua, vật phẩm được cất vào <Txt f="heavy" size={14} color={S.ink}>Kho đồ của em</Txt> và còn lại <Txt f="heavy" size={14} color="#92400e">{num(Math.max(0, gold - confirm.price))} vàng</Txt>.
            </Txt>
          </View>
        </Sheet>
      ) : null}

      {/* Hộp xác nhận đổi vàng lấy Khung ảnh / Logo cờ hiệu */}
      {confirmCosmetic ? (
        <Sheet
          open
          onClose={() => (busy ? undefined : setConfirmCosmetic(null))}
          title={`Đổi ${confirmCosmetic.slot.name}?`}
          subtitle={`Giá ${num(confirmCosmetic.slot.price ?? 0)} vàng · Em đang có ${num(gold)} vàng`}
          footer={(
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn title="Để sau" tone="giay" onPress={() => setConfirmCosmetic(null)} disabled={busy} style={{ flex: 1 }} testID="cosmetic-cancel" />
              <Btn title={`Đổi & Gắn ngay · ${num(confirmCosmetic.slot.price ?? 0)} vàng`} icon={Coins} tone="son" onPress={() => void doBuyCosmetic()} loading={busy} style={{ flex: 1 }} testID="cosmetic-confirm" />
            </View>
          )}>
          <View style={{ alignItems: 'center', gap: 12 }} testID="cosmetic-confirm-body">
            {confirmCosmetic.kind === 'frame' ? (
              <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} preset={shownAvatar} size={76} frame={confirmCosmetic.slot} outfit={shownOutfit} />
            ) : confirmCosmetic.kind === 'flag' ? (
              <FlagMark flag={confirmCosmetic.slot} size={72} />
            ) : confirmCosmetic.kind === 'avatar' ? (
              <CharacterAvatar code={confirmCosmetic.slot.code} size={76} outfitCode={shownOutfit?.code} />
            ) : (
              <TitleBadge title={confirmCosmetic.slot} size="md" center />
            )}
            <Txt size={14} color={S.ink} center style={{ lineHeight: 21 }}>
              Sau khi đổi, <Txt f="heavy" size={14} color={S.ink}>{confirmCosmetic.slot.name}</Txt> sẽ được lưu vĩnh viễn trong <Txt f="heavy" size={14} color="#166534">Kho đồ của em</Txt> và gắn trực tiếp lên khung ảnh đại diện!
            </Txt>
            {confirmCosmetic.slot.need !== 'Mua bằng vàng tại Cửa hàng' ? (
              <Txt size={13} color={S.muted} center>
                Mẹo: Em cũng có thể nhận món này bằng cách: {confirmCosmetic.slot.need}.
              </Txt>
            ) : null}
            <Txt size={14} color={S.muted}>
              Còn lại sau khi đổi: <Txt f="heavy" size={14} color="#92400e">{num(Math.max(0, gold - (confirmCosmetic.slot.price ?? 0)))} vàng</Txt>.
            </Txt>
          </View>
        </Sheet>
      ) : null}
      {/* Hộp xác nhận mua Sách lược hỗ trợ học tập */}
      {confirmBooster ? (
        <Sheet
          open
          onClose={() => (busy ? undefined : setConfirmBooster(null))}
          title={`Mua ${confirmBooster.name}?`}
          subtitle={`Giá ${num(confirmBooster.price)} vàng · Em đang có ${num(gold)} vàng`}
          footer={(
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Btn title="Để sau" tone="giay" onPress={() => setConfirmBooster(null)} disabled={busy} style={{ flex: 1 }} testID="booster-cancel" />
              <Btn title={`Mua · ${num(confirmBooster.price)} vàng`} icon={Coins} tone="son" onPress={() => void doBuyBooster()} loading={busy} style={{ flex: 1 }} testID="booster-confirm" />
            </View>
          )}>
          <View style={{ alignItems: 'center', gap: 12 }} testID="booster-confirm-body">
            {SHOP_ITEM_ART[confirmBooster.code] ? (
              <View style={{ width: 88, height: 88, borderRadius: 20, backgroundColor: `${confirmBooster.color}16`, borderWidth: 1.5, borderColor: `${confirmBooster.color}44`, alignItems: 'center', justifyContent: 'center', padding: 6 }}>
                <Image source={SHOP_ITEM_ART[confirmBooster.code]} style={{ width: 76, height: 76 }} resizeMode="contain" />
              </View>
            ) : null}
            <Chip text={confirmBooster.badge} bg={`${confirmBooster.color}1a`} fg={confirmBooster.color} />
            <Txt size={14} color={S.ink} center style={{ lineHeight: 21 }}>{confirmBooster.description}</Txt>
            <Txt size={12.5} color={S.muted} center>
              Dùng tại: {confirmBooster.where} · Đang giữ {confirmBooster.qty}/{confirmBooster.max_qty}
            </Txt>
            <Txt size={14} color={S.muted}>
              Sau khi mua còn lại: <Txt f="heavy" size={14} color="#92400e">{num(Math.max(0, gold - confirmBooster.price))} vàng</Txt>.
            </Txt>
          </View>
        </Sheet>
      ) : null}
    </SagaPage>
  );
};
