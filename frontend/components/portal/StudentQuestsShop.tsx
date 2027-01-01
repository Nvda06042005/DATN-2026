/**
 * Hai màn hình của học sinh và Kho đồ:
 *  1. `QuestsScreen` ("Nhiệm vụ", xếp gọn lại ngày 04/12/2026): nhiệm vụ hôm nay / tuần này, bảng xếp hạng tuần của lớp (chuyển từ Bộ thẻ sang),
 *     hai chuỗi ngày (đăng nhập, học), quà mỗi ngày (/api/game/gift/claim) và mục tiêu điểm ngày (/api/game/goal).
 *  2. `ShopScreen` ("Cửa hàng" – Chợ phiên Thăng Long): mua trang phục, vũ khí, cờ hiệu, đóng băng và phục hồi chuỗi, hồi tim, gợi ý 50/50
 *     qua /api/game/shop & /api/game/shop/:id/buy, mặc / cất qua /api/game/appearance, xem trước nhân vật trực tiếp cùng
 *     khung ảnh đại diện – danh hiệu – nhân vật qua /api/saga/cosmetics.
 *  3. `InventoryPanel` ("Kho đồ của em"): từ 07/12/2026 nằm ở trang Hồ sơ theo yêu cầu người dùng, dùng chung thẻ với Cửa hàng.
 * Mọi điểm, vàng, vật phẩm và quyền mở khóa đều do máy chủ xác thực.
 * 06/12/2026 (người dùng: "cho nó ngang hàng nhau… toàn bộ trong cửa hàng"): ô vàng / cấp / đóng băng cùng chiều cao với nút Kho đồ; mọi lưới thẻ
 * chia cột đều theo bề ngang đo được (`EvenGrid`) nên hàng cuối không giãn rộng hơn hàng trên; đầu thẻ, nút Thử / Xem thử / Mặc định cùng cỡ với nút Mua.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import {
  Archive, Check, Coins, Gift, Heart, Lock, ShieldCheck, ShoppingBag, Snowflake, Sparkles, Star, Target, Trophy,
} from 'lucide-react-native';
import * as game from '@/api/gameApi';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { iconOf } from '@/components/portal/GameKit';
import { LoadState, Meter, SagaHeader, SagaPage, num, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { AvatarEquipmentStage, CharacterFigure, FlagMark, FramedAvatar, TitleBadge, wearIn } from '@/components/portal/SagaLook';
import { QuestRow, StreakPair, useQuests } from '@/components/portal/SagaRail';
import { BlockCard, GameButton, HEART, STUDENT as S } from '@/components/portal/StudentDesign';
import { HallTitle } from '@/components/portal/StudentHall';
import { FLAG_ART, FRAME_ART, SHOP_ITEM_ART, TITLE_ART } from '@/components/portal/StudentPackMedia';
import { Btn, Card, Chip, Segmented, Sheet, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { Board, GameQuest, GiftState, Shop, ShopItem, StreakCalendar } from '@/types/gamification';
import type { LookItem, LookSlot, StudyBoosterItem, StudyBoostersView, Wardrobe } from '@/types/saga';

/**
 * Mở thẳng một chỗ ở trang khác: mục Hỗ trợ của Cửa hàng (bấm tim trên thanh đầu, hết tim, Phục hồi chuỗi) và Kho đồ ở cuối trang Hồ sơ.
 * Mỗi lần chuyển mục là một màn mới nên lời nhắn để ở đây; Cửa hàng đang mở sẵn thì đổi mục ngay.
 */
const jump: { to: 'support' | 'bag' | null; show: (() => void) | null } = { to: null, show: null };
export const openSupport = (nav: { go: (tab: 'cua-hang') => void }): void => { if (jump.show) jump.show(); else { jump.to = 'support'; nav.go('cua-hang'); } };
const openBag = (nav: SagaNav): void => { jump.to = 'bag'; nav.go('ho-so'); };

/** Ô số liệu ở đầu trang (vàng, tim, cấp, đóng băng, x2 KN): cùng chiều cao 43 với nút khối cỡ nhỏ để cả hàng ngang bằng nhau */
const StatPill: React.FC<{ icon: typeof Coins; text: string; bg: string; edge: string; fg: string; label?: string; testID?: string }> = ({ icon: Icon, text, bg, edge, fg, label, testID }) => (
  <View
    testID={testID}
    accessible
    accessibilityLabel={label ?? text}
    style={{
      height: 43, flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: bg, borderWidth: 2, borderBottomWidth: 4, borderColor: edge,
      borderRadius: 999, paddingHorizontal: 14,
    }}>
    <Icon size={17} color={fg} strokeWidth={2.4} />
    <Txt f="heavy" size={14.5} color={fg} numberOfLines={1}>{text}</Txt>
  </View>
);

const GoldPill: React.FC<{ gold: number; testID?: string }> = ({ gold, testID }) => (
  <StatPill icon={Coins} text={`${num(gold)} vàng`} label={`Em đang có ${num(gold)} vàng`} bg="#fff4d3" edge="#c78d2c" fg="#6b4a07" testID={testID} />
);

/**
 * Lưới cột đều: đo bề ngang thật rồi chia số cột theo bề ngang nhỏ nhất của thẻ; mọi thẻ cùng bề ngang, thẻ cùng hàng cùng chiều cao
 * (hàng cuối không còn thẻ giãn rộng hơn hàng trên). Chưa đo xong thì thẻ tự giãn như cũ.
 */
const EvenGrid: React.FC<{ min: number; gap?: number; testID?: string; children: (width: number | undefined) => React.ReactNode }> = ({ min, gap = 12, testID, children }) => {
  const [w, setW] = useState(0);
  const cols = w > 0 ? Math.max(1, Math.floor((w + gap) / (min + gap))) : 0;
  const cell = cols ? Math.floor((w - gap * (cols - 1)) / cols) : undefined;
  return (
    <View testID={testID} onLayout={(e) => { const nw = Math.floor(e.nativeEvent.layout.width); setW((old) => (old === nw ? old : nw)); }}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {children(cell)}
    </View>
  );
};
/** Bề ngang nhỏ nhất của thẻ vật phẩm (đủ cho giá + nút Thử + nút Mua trên một hàng) và thẻ khung / cờ / danh hiệu / nhân vật */
const ITEM_MIN = 250;
const LOOK_MIN = 180;
/** Bề ngang một thẻ trong `EvenGrid` (chưa đo xong thì giãn theo bề ngang tối thiểu) */
const cellStyle = (cell: number | undefined, min: number) => (cell ? { width: cell } : { flexGrow: 1, flexBasis: min });

/** Nút nhỏ phụ (Thử, Xem thử, Mặc định, Đang gắn): cùng chiều cao mặt nút khối cỡ nhỏ (40 + 3 viền đáy) */
const SmallPill: React.FC<{ text: string; onPress?: () => void; active?: boolean; tone?: 'plain' | 'green'; icon?: typeof Check; label?: string; testID?: string }> = ({ text, onPress, active = false, tone = 'plain', icon: Icon, label, testID }) => {
  const fg = tone === 'green' ? '#1f4a26' : active ? '#6b4a07' : S.muted;
  const face = (
    <View style={{ minHeight: 40, paddingHorizontal: 11, borderRadius: 12, borderWidth: tone === 'green' ? 0 : 1.5, borderColor: active ? '#c78d2c' : S.line,
      backgroundColor: tone === 'green' ? '#e3f1e0' : active ? '#fff4d3' : S.paper2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      {Icon ? <Icon size={14} color={fg} strokeWidth={3} /> : null}
      <Txt f="heavy" size={12} color={fg} numberOfLines={1}>{text}</Txt>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label ?? text} testID={testID} style={({ pressed }) => ({ paddingBottom: 3, opacity: pressed ? 0.8 : 1 })}>{face}</Pressable>
  ) : <View style={{ paddingBottom: 3 }} testID={testID}>{face}</View>;
};

// ---------------------------------------------------------------------- 1. Màn hình NHIỆM VỤ
const MEDAL = ['#eab308', '#94a3b8', '#c2703d'];
/** Bảng xếp hạng tuần của lớp (chưa có lớp hoặc lớp không xem được thì lấy của trường): năm bạn dẫn đầu, hạng của em và số điểm còn thiếu để vượt bạn đứng trên */
const WeekBoard: React.FC<{ session: Session; nav: SagaNav }> = ({ session, nav }) => {
  const board = useLoad<Board>(session, async (t) => {
    try { return await game.leaderboard(t, { scope: 'class', period: 'week' }); } catch (e) {
      if ((e as { status?: number }).status === 401) throw e;
      return game.leaderboard(t, { scope: 'school', period: 'week' });
    }
  }, [nav.home?.hud.xp]);
  const b = board.data;
  const list = b?.entries ?? [];
  const mine = list.find((e) => e.me);
  const above = mine ? list.filter((e) => e.xp > mine.xp).pop() : undefined;
  const cheer = !b || b.disabled ? null
    : !mine || !mine.xp ? 'Làm một nhiệm vụ để có tên trên bảng nhé!'
    : above ? `Thêm ${num(above.xp - mine.xp + 1)} điểm là em vượt ${above.name}!` : 'Em đang dẫn đầu, giữ vững nhé!';
  return (
    <BlockCard pad={16} bg="#ffffff" color="#a9cfe0" style={{ gap: 10 }} testID="week-board">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Trophy size={22} color="#b45309" strokeWidth={2.4} />
        <Txt f="heavy" size={18} color={S.ink} style={{ flex: 1 }} accessibilityRole="header">Bảng xếp hạng tuần</Txt>
        {b ? <Txt f="bold" size={13} color={S.muted}>{b.label}</Txt> : null}
      </View>
      {!b ? <LoadState loading={board.loading} error={board.error} onRetry={board.reload} /> : b.disabled ? <Txt size={14} color={S.muted}>{b.message}</Txt> : (
        <View>
          {list.filter((e, i) => i < 5 || e.me).map((e) => (
            <View key={`${e.rank}-${e.name}`} accessible accessibilityLabel={`Hạng ${e.rank}: ${e.name}, ${num(e.xp)} điểm`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 8, borderRadius: 12, backgroundColor: e.me ? '#fff4d3' : 'transparent' }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: e.xp > 0 ? MEDAL[e.rank - 1] ?? 'transparent' : 'transparent' }}>
                <Txt f="heavy" size={14} color={e.rank <= 3 && e.xp > 0 ? '#ffffff' : S.muted}>{e.rank}</Txt>
              </View>
              <Txt f={e.me ? 'heavy' : 'bold'} size={15} color={e.me ? S.red : S.ink} numberOfLines={1} style={{ flex: 1 }}>{e.name}</Txt>
              <Txt f="heavy" size={14} color={S.ink}>{num(e.xp)}</Txt>
            </View>
          ))}
        </View>
      )}
      {cheer ? <View style={{ borderRadius: 12, backgroundColor: S.red, paddingHorizontal: 12, paddingVertical: 9 }}><Txt f="heavy" size={14} color="#ffffff" center testID="board-cheer">{cheer}</Txt></View> : null}
    </BlockCard>
  );
};

export const QuestsScreen: React.FC<{ session: Session; nav: SagaNav }> = ({ session, nav }) => {
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 1040;
  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily');
  const [busy, setBusy] = useState(false);
  const quests = useQuests(session, nav);
  const xp = nav.home?.hud.xp;
  const gift = useLoad<GiftState>(session, (t) => game.giftState(t), [xp]);
  const streak = useLoad<StreakCalendar>(session, (t) => game.streakCalendar(t), [xp]);
  const hud = nav.home?.hud;
  const g = gift.data;
  const today = g?.days.find((d) => d.day === g.today_day);
  const d = quests.data;
  const list = d?.[period] ?? [];
  const count = (qs: GameQuest[]): string => `${qs.filter((x) => x.completed_at).length}/${qs.length}`;
  const month = new Date(Date.now() + 7 * 3600_000).getUTCMonth() + 1;

  const run = async (work: () => Promise<string>): Promise<void> => {
    setBusy(true);
    try { toast(await work()); nav.refresh(); } catch (e) { toast(errorMessage(e)); } finally { setBusy(false); }
  };
  const claim = (): Promise<void> => run(async () => {
    const res = await game.claimGift(session.token);
    gift.set(res.state);
    return `Em nhận được ${res.gold} vàng${res.freeze ? ' và 1 Đóng băng chuỗi' : ''}!`;
  });
  const changeGoal = (goal: number): Promise<void> => run(async () => { await game.setDailyGoal(session.token, goal); return `Mục tiêu mỗi ngày: ${goal} điểm`; });

  return (
    <SagaPage testID="saga-quests" max={1180}>
      <SagaHeader title="Nhiệm vụ" actions={<GoldPill gold={hud?.gold ?? 0} testID="quests-gold-pill" />} />
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
        <BlockCard pad={18} style={{ flex: wide ? 1.35 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 8 }} testID="quests-list">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <Segmented<'daily' | 'weekly'> label="Nhiệm vụ hôm nay hoặc tuần này" value={period} onChange={setPeriod}
              options={[{ value: 'daily', label: `Hôm nay${d ? ` ${count(d.daily)}` : ''}` }, { value: 'weekly', label: `Tuần này${d ? ` ${count(d.weekly)}` : ''}` }]} />
            {d ? <Txt f="bold" size={13} color="#b45309">{quests.left[period]}</Txt> : null}
          </View>
          {!d ? <LoadState loading={quests.loading} error={quests.error} onRetry={quests.reload} />
            : list.map((x, i) => <QuestRow key={x.id} q={x} last={i === list.length - 1} onPress={() => nav.go(x.metric === 'correct_answers' ? 'thach-dau' : 'chien-dich')} />)}
          {d?.monthly ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 2, borderTopColor: S.line, paddingTop: 12 }} testID="quests-month">
              <Txt f="bold" size={13.5} color={S.muted}>Tháng {month}</Txt>
              <Meter value={d.monthly.completed / Math.max(1, d.monthly.target)} height={10} color={S.red} label={`Tháng này em xong ${d.monthly.completed} trên ${d.monthly.target} nhiệm vụ`} style={{ flex: 1 }} />
              <Txt f="heavy" size={13.5}>{Math.min(d.monthly.completed, d.monthly.target)}/{d.monthly.target}</Txt>
            </View>
          ) : null}
        </BlockCard>

        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 16 }}>
          <WeekBoard session={session} nav={nav} />
          <BlockCard pad={16} style={{ gap: 12 }} testID="quests-streak">
            {hud ? <StreakPair hud={hud} days={streak.data?.days} onRepair={() => openSupport(nav)} /> : null}
            {g && today ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: S.line, paddingTop: 12 }}>
                <Gift size={22} color="#b45309" strokeWidth={2.4} />
                <Txt f="bold" size={14.5} style={{ flex: 1 }}>Quà hôm nay: {today.gold} vàng{today.freeze ? ' và 1 Đóng băng chuỗi' : ''}</Txt>
                <GameButton title={g.claimed_today ? 'Đã nhận' : 'Nhận quà'} tone={g.claimed_today ? 'paper' : 'gold'} size="sm" disabled={g.claimed_today || busy} onPress={() => { void claim(); }} testID="gift-claim" />
              </View>
            ) : null}
          </BlockCard>
          {hud ? (
            <BlockCard pad={16} style={{ gap: 10 }} testID="quests-daily-goal">
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Txt f="heavy" size={16} color={S.ink}>Mục tiêu hôm nay</Txt>
                <Txt f="heavy" size={15} color={hud.daily.reached ? '#166534' : '#6b4a07'}>{hud.daily.xp}/{hud.daily.goal} điểm</Txt>
              </View>
              <Meter value={hud.daily.xp / Math.max(1, hud.daily.goal)} height={10} color={hud.daily.reached ? S.green : S.red} label={`Hôm nay em có ${hud.daily.xp} trên ${hud.daily.goal} điểm`} />
              <Segmented<number> label="Chọn mục tiêu mỗi ngày" value={hud.daily.selected} onChange={(v) => { if (!busy) void changeGoal(v); }} options={hud.daily.options.map((o) => ({ value: o, label: `${o}` }))} />
            </BlockCard>
          ) : null}
        </View>
      </View>
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- 2. CỬA HÀNG (Chợ phiên Thăng Long) và KHO ĐỒ ở Hồ sơ
type ShopTabKey = 'all' | 'outfit' | 'weapon' | 'banner' | 'support' | 'look';
type LookKind = 'avatar' | 'frame' | 'flag' | 'title';
type BagTabKey = 'gear' | LookKind | 'support';
const SHOP_KIND_LABEL: Record<ShopItem['kind'], string> = {
  outfit: 'Trang phục',
  weapon: 'Vũ khí',
  banner: 'Cờ hiệu & Bảo vật',
  streak_freeze: 'Đóng băng chuỗi',
  streak_repair: 'Phục hồi chuỗi',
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
];
const BAG_TABS: ReadonlyArray<readonly [BagTabKey, string]> = [['gear', 'Trang bị'], ['avatar', 'Nhân vật'], ['frame', 'Khung ảnh'], ['flag', 'Cờ góc ảnh'], ['title', 'Danh hiệu'], ['support', 'Hỗ trợ']];

const SOURCE_META: Record<'free' | 'achievement' | 'shop', { label: string; bg: string; fg: string }> = {
  free: { label: 'Có sẵn', bg: '#dceef5', fg: '#1c5d7a' },
  achievement: { label: 'Đạt khi chơi', bg: '#dcfce7', fg: '#166534' },
  shop: { label: 'Đã mua', bg: '#fff4d3', fg: '#6b4a07' },
};

/** Cửa hàng; `inventory` = chỉ khối "Kho đồ của em" đặt trong trang Hồ sơ (cùng dữ liệu, cùng thẻ, không có phần mua) */
const ShopCore: React.FC<{ session: Session; nav: SagaNav; inventory?: boolean }> = ({ session, nav, inventory = false }) => {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 1040;
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<ShopTabKey>(() => (jump.to === 'support' ? 'support' : 'all'));
  const [bag, setBag] = useState<BagTabKey>('gear');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<ShopItem | null>(null);
  const [confirmCosmetic, setConfirmCosmetic] = useState<{ kind: LookKind; slot: LookSlot } | null>(null);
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

  // Kho đồ nằm cùng trang với hộp "Đổi ảnh đại diện": đổi ở đâu thì danh sách ở đây cũng tải lại theo
  const worn = JSON.stringify([nav.home?.look, nav.home?.equipment]);
  const shop = useLoad<Shop>(session, (t) => game.gameShop(t), [tick, worn]);
  const wardrobe = useLoad<Wardrobe>(session, (t) => saga.wardrobe(t), [tick, worn]);
  const boosters = useLoad<StudyBoostersView>(session, (t) => saga.boosters(t), [tick]);

  const gold = shop.data?.gold ?? wardrobe.data?.gold ?? boosters.data?.gold ?? nav.home?.hud.gold ?? 0;
  const level = shop.data?.level ?? nav.home?.hud.level.level ?? 1;
  const freezes = shop.data?.freezes ?? nav.home?.hud.streak.freezes ?? 0;
  const freezeMax = nav.home?.hud.streak.freeze_max ?? 2;
  const hearts = shop.data?.hearts ?? nav.home?.hud.hearts;
  const repair = shop.data?.repair;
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
    () => allItems.filter((i) => i.kind === 'streak_freeze' || i.kind === 'streak_repair' || i.kind === 'heart' || i.kind === 'hint'),
    [allItems],
  );

  const filteredItems = useMemo(() => {
    if (tab === 'all') return allItems;
    if (tab === 'support') return supportItems;
    if (tab === 'look') return [];
    return allItems.filter((i) => i.kind === tab);
  }, [allItems, supportItems, tab]);

  // Cửa hàng: đang mở sẵn mà em bấm tim trên thanh đầu thì đổi sang mục Hỗ trợ
  useEffect(() => {
    if (inventory) return undefined;
    const show = (): void => setTab('support');
    if (jump.to === 'support') jump.to = null;
    jump.show = show;
    return () => { if (jump.show === show) jump.show = null; };
  }, [inventory]);
  // Kho đồ: mở từ nút "Xem Kho đồ" ở Cửa hàng thì cuộn tới đây
  const loaded = Boolean(wardrobe.data && shop.data);
  useEffect(() => {
    if (!inventory || !loaded || jump.to !== 'bag' || typeof document === 'undefined') return undefined;
    const t = setTimeout(() => { jump.to = null; document.querySelector('[data-testid="profile-inventory"]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 250);
    return () => clearTimeout(t);
  }, [inventory, loaded]);

  /** Món hỗ trợ: em đang có gì, và vì sao lúc này chưa cần mua (`stop` hiện trên nút; máy chủ vẫn kiểm tra lại khi mua) */
  const supportState = (it: ShopItem): { line: string; stop: string | null } | null => {
    if (it.kind === 'heart') return !hearts?.enabled ? { line: 'Lớp em không dùng tim.', stop: 'Đang tắt' } : { line: `Em đang có ${hearts.current}/${hearts.max} tim.`, stop: hearts.current >= hearts.max ? 'Tim đầy' : null };
    if (it.kind === 'streak_freeze') return { line: `Em đang có ${freezes}/${freezeMax} cái.`, stop: freezes >= freezeMax ? `Đã đủ ${freezeMax}` : null };
    if (it.kind === 'hint') return { line: `Em đang có ${it.qty ?? 0} cái.`, stop: null };
    if (it.kind !== 'streak_repair' || !repair) return null;
    const can = `Em quên ${repair.gap} ngày. Mua ${repair.gap} lần là nối lại chuỗi ${repair.lost} ngày`;
    return { line: `${repair.reason ?? can}. Tuần này còn ${repair.left}/${repair.max} lần.`, stop: !repair.reason ? null : repair.gap ? 'Chưa được' : 'Chưa cần' };
  };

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
        wearable ? `Đã mua và trang bị ${res.item}! Em xem lại trong Kho đồ ở Hồ sơ.`
          : bought.kind === 'heart' ? 'Tim của em đã đầy!'
          : res.note ?? `Đã mua ${res.item}! Còn lại ${num(res.gold)} vàng.`,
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
      toast(`Đã mua và dùng ${res.item}! Em xem lại trong Kho đồ ở Hồ sơ.`);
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
      toast(`Đã mua ${res.item}! Còn lại ${num(res.gold)} vàng.`);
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
    setBusy(true);
    try {
      await game.setAppearance(session.token, { [`${item.kind}_id`]: item.equipped ? null : item.id });
      if (shop.data) shop.set(wearIn(shop.data, item, !item.equipped));
      setPreviewLook((p) => ({ ...p, [item.kind]: undefined }));
      toast(item.equipped ? `Đã cất ${item.name}` : `Đã trang bị ${item.name}`);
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
  const px = inventory ? 'inv' : 'shop';

  const lookCard = (slot: LookSlot | null, kind: LookKind, cell?: number) => {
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
        ? `Đã dùng ${slot.name}`
        : kind === 'frame' ? 'Đã bỏ khung ảnh' : kind === 'flag' ? 'Đã bỏ cờ hiệu' : kind === 'title' ? 'Đã bỏ danh hiệu' : 'Đã đổi về ảnh của em';
      void doEquipLook(payload, msg);
    };

    return (
      <View
        key={`${kind}-${slot?.code ?? 'none'}`}
        testID={`${px}-look-${kind}-${slot?.code ?? 'none'}`}
        style={{
          ...cellStyle(cell, LOOK_MIN), minHeight: 190, borderRadius: 16,
          borderWidth: 2, borderBottomWidth: 4,
          borderColor: active ? S.green : previewing ? '#c78d2c' : S.line,
          backgroundColor: active ? '#f1f8ef' : previewing ? '#ffffff' : '#ffffff',
          padding: 12, gap: 8, alignItems: 'center', justifyContent: 'space-between',
        }}>
        <Pressable
          onPress={handleCardPress}
          disabled={busy || (!locked && active)}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          style={({ pressed }) => ({ alignItems: 'center', gap: 6, width: '100%', opacity: pressed ? 0.85 : 1 })}>
          <View style={{ minHeight: kind === 'avatar' ? 108 : 74, alignItems: 'center', justifyContent: 'center', opacity: locked && !canBuy ? 0.72 : 1 }}>
            {kind === 'frame' ? (
              <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} preset={shownAvatar} size={52} frame={slot} outfit={shownOutfit} />
            ) : kind === 'flag' ? (
              slot ? <FlagMark flag={slot} size={48} /> : <Txt size={13} color={S.muted}>(Không dùng)</Txt>
            ) : kind === 'avatar' ? (
              slot ? <CharacterFigure code={slot.code} height={108} /> : <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={72} />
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
          {srcMeta && !locked ? <Chip text={srcMeta.label} bg={srcMeta.bg} fg={srcMeta.fg} style={{ alignSelf: 'center' }} /> : null}
          {locked && slot && slot.need !== 'Mua bằng vàng tại Cửa hàng' ? <Txt size={11} color={S.muted} center numberOfLines={2}>{slot.need}</Txt> : null}
        </Pressable>

        <View style={{ minHeight: 43, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 6 }}>
        {active ? (
          <SmallPill text="Đang gắn" icon={Check} tone="green" />
        ) : !locked ? (
          <GameButton
            title={slot ? 'Trang bị ngay' : 'Bỏ dùng'}
            tone={slot ? 'green' : 'paper'}
            size="sm"
            disabled={busy}
            onPress={handleCardPress}
            testID={`${px}-equip-${kind}-${slot?.code ?? 'none'}`}
          />
        ) : canBuy && slot ? (
          <>
            <GameButton
              title={shortGold ? `Thiếu ${num((slot.price ?? 0) - gold)}` : `${num(slot.price ?? 0)} vàng`}
              icon={Coins}
              tone={shortGold ? 'paper' : 'gold'}
              size="sm"
              disabled={busy || shortGold}
              onPress={() => setConfirmCosmetic({ kind, slot })}
              testID={`shop-buy-${kind}-${slot.code}`}
            />
            <SmallPill text={previewing ? 'Đang xem' : 'Xem thử'} active={previewing} onPress={handleCardPress} label={`Xem thử ${slot.name}`} />
          </>
        ) : (
          <SmallPill text={previewing ? 'Đang xem thử' : 'Bấm xem thử'} active={previewing} onPress={handleCardPress} label={slot ? `Xem thử ${slot.name}` : undefined} />
        )}
        </View>
      </View>
    );
  };

  const renderShopItemCard = (item: ShopItem, cell?: number) => {
    const art = SHOP_ITEM_ART[item.code];
    const Icon = iconOf(item.icon);
    const wearable = item.kind === 'outfit' || item.kind === 'weapon' || item.kind === 'banner';
    const isStarter = item.price === 0 && item.min_level === 1;
    const short = !item.owned && item.price > gold;
    const aid = supportState(item);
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
        key={item.id}
        testID={`${px}-item-${item.code}`}
        style={{
          ...cellStyle(cell, ITEM_MIN),
          borderRadius: 18, borderWidth: 2, borderBottomWidth: 5,
          borderColor: item.equipped ? S.green : previewing ? '#c78d2c' : S.line,
          // món còn khóa: nền xám nhạt và ảnh mờ; không làm mờ cả thẻ vì sau thẻ là nền mây
          backgroundColor: item.equipped ? '#f1f8ef' : item.locked ? '#f1f5f7' : '#ffffff',
          padding: 14, gap: 10, justifyContent: 'space-between',
        }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, minHeight: 64 }}>
            <Pressable
              onPress={wearable && !item.owned ? previewWearable : undefined}
              disabled={!wearable || item.owned}
              style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: `${item.color}16`, borderWidth: 1.5, borderColor: `${item.color}44`, alignItems: 'center', justifyContent: 'center', padding: 3, opacity: item.locked ? 0.65 : 1 }}>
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
                {item.kind === 'hint' ? <Chip text="Bậc 3" bg="#fde7ea" fg="#9f1239" /> : null}
                {item.equipped ? <Chip text="Đang dùng" icon={Check} bg="#dcfce7" fg="#166534" /> : null}
                {inventory && sourceBadge && !isStarter ? <Chip text={sourceBadge.label} bg={sourceBadge.bg} fg={sourceBadge.fg} /> : null}
              </View>
            </View>
          </View>
          {item.description ? <Txt size={13} color={S.muted} style={{ lineHeight: 18 }}>{item.description}</Txt> : null}
          {aid ? <Txt f="bold" size={13} color={aid.stop ? S.muted : '#15803d'} style={{ lineHeight: 18 }} testID={`shop-state-${item.code}`}>{aid.line}</Txt> : null}
        </View>

        <View style={{ minHeight: 43, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, minHeight: 40, marginBottom: 3 }}>
            {item.locked ? (
              <>
                <Lock size={14} color={S.muted} />
                <Txt f="bold" size={12.5} color={S.muted}>Mở ở cấp {item.min_level}</Txt>
              </>
            ) : item.owned && wearable ? (
              <Txt f="bold" size={12.5} color="#15803d">{inventory ? '' : 'Em đã có'}</Txt>
            ) : item.free_unlock ? (
              <Txt f="bold" size={12.5} color="#0369a1">Tặng ở cấp {item.min_level}</Txt>
            ) : (
              <>
                <Coins size={15} color="#a86d12" />
                <Txt f="heavy" size={14} color="#6b4a07">{num(item.price)} vàng</Txt>
              </>
            )}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
            {wearable && !item.owned ? (
              <SmallPill text={previewing ? 'Đang thử' : 'Thử'} active={previewing} onPress={previewWearable} label={`Thử ${item.name}`} />
            ) : null}
            {wearable && item.owned ? (
              item.equipped && isStarter ? (
                <SmallPill text="Mặc định" icon={Check} tone="green" />
              ) : (
                <GameButton
                  title={item.equipped ? 'Cất' : 'Trang bị'}
                  tone={item.equipped ? 'paper' : 'green'}
                  size="sm"
                  disabled={busy}
                  onPress={() => void doEquipItem(item)}
                  testID={`${px}-equip-${item.code}`}
                />
              )
            ) : (
              <GameButton
                title={item.locked ? `Cấp ${item.min_level}` : aid?.stop ?? (short ? `Thiếu ${num(item.price - gold)}` : 'Mua')}
                icon={item.locked ? Lock : aid?.stop ? Check : Coins}
                tone={item.locked || short || aid?.stop ? 'paper' : 'gold'}
                size="sm"
                disabled={busy || item.locked || short || item.free_unlock || Boolean(aid?.stop)}
                onPress={() => setConfirm(item)}
                testID={`shop-buy-${item.code}`}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  // 01/01/2027: đồ Rồng Con câu được vào thẳng Kho đồ nên số em đang có có thể vượt mức Cửa hàng bán (`max_qty`) – chỉ hiện số đang có;
  // ba quyền hỏi ý kiến (ask) mang nhãn "Hỏi ý kiến" thay cho bậc của thang gợi ý
  const renderStudyBoosterCard = (b: StudyBoosterItem, cell?: number) => {
    const art = SHOP_ITEM_ART[b.code];
    const full = b.qty >= b.max_qty;
    const short = !full && b.price > gold;
    return (
      <View
        key={b.code}
        testID={`shop-booster-${b.code}`}
        style={{
          ...cellStyle(cell, ITEM_MIN),
          borderRadius: 18, borderWidth: 2, borderBottomWidth: 5,
          borderColor: b.qty > 0 ? '#9fd29a' : S.line,
          backgroundColor: b.qty > 0 ? '#f6fbf4' : '#ffffff',
          padding: 14, gap: 10, justifyContent: 'space-between',
        }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, minHeight: 64 }}>
            <View style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: `${b.color}16`, borderWidth: 1.5, borderColor: `${b.color}44`, alignItems: 'center', justifyContent: 'center', padding: 3 }}>
              {art ? <Image source={art} style={{ width: 54, height: 54 }} resizeMode="contain" /> : <Sparkles size={24} color={b.color} />}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Txt f="heavy" size={15} color={S.ink} numberOfLines={2}>{b.name}</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {b.tier ? <Chip text={`Bậc ${b.tier}`} bg="#fde7ea" fg="#9f1239" /> : b.ask ? <Chip text="Hỏi ý kiến" bg="#ede9fe" fg="#5b21b6" /> : null}
                <Chip text={b.badge} bg={`${b.color}1a`} fg={b.color} />
                {b.qty > 0 ? <Chip text={`Đang có ${b.qty}`} bg="#e0f2fe" fg="#075985" /> : null}
              </View>
            </View>
          </View>
          <Txt size={13} color={S.muted} style={{ lineHeight: 18 }}>{b.description}</Txt>
          <Txt size={11.5} color={S.muted}>Dùng tại: {b.where}</Txt>
          {full ? <Txt size={11.5} color={S.muted} testID={`shop-booster-full-${b.code}`}>Cửa hàng bán thêm khi em còn dưới {b.max_qty} món.</Txt> : null}
        </View>

        <View style={{ minHeight: 43, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, paddingTop: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, minHeight: 40, marginBottom: 3 }}>
            <Coins size={15} color="#a86d12" />
            <Txt f="heavy" size={14} color="#6b4a07">{num(b.price)} vàng</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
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
              title={full ? 'Đã đủ' : short ? `Thiếu ${num(b.price - gold)}` : 'Mua'}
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

  if (inventory) {
    const held = [...supportItems.filter((i) => i.kind === 'streak_freeze' || i.kind === 'hint'), ...studyBoosters].filter((x) => (x.qty ?? 0) > 0);
    const looks: Record<LookKind, LookSlot[]> = { avatar: unlockedAvatars, frame: unlockedFrames, flag: unlockedFlags, title: unlockedTitles };
    const count = (k: BagTabKey): number => (k === 'gear' ? ownedWearables.length : k === 'support' ? held.length : looks[k].length);
    const empty = <Txt f="semibold" size={14.5} color={S.muted}>Em chưa có món nào ở mục này. Mở hòm báu trên bản đồ hoặc mua ở Cửa hàng nhé.</Txt>;
    return (
      <BlockCard pad={18} style={{ gap: 14 }} testID="profile-inventory">
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <Archive size={22} color={S.red} strokeWidth={2.4} />
          <Txt f="heavy" size={18} color={S.ink} accessibilityRole="header">Kho đồ của em</Txt>
          {loaded ? <Chip text={`${BAG_TABS.reduce((n, [k]) => n + count(k), 0)} món`} bg="#dcfce7" fg="#166534" style={{ alignSelf: 'center' }} /> : null}
          <View style={{ flex: 1 }} />
          <GameButton title="Mua thêm" icon={ShoppingBag} tone="gold" size="sm" onPress={() => nav.go('cua-hang')} label="Mua thêm ở Cửa hàng" testID="inv-open-shop" />
        </View>
        {!loaded ? <LoadState loading={wardrobe.loading || shop.loading} error={wardrobe.error || shop.error} onRetry={() => { wardrobe.reload(); shop.reload(); }} /> : (
          <>
            <Segmented<BagTabKey> label="Loại đồ trong kho" value={bag} onChange={setBag} options={BAG_TABS.map(([value, label]) => ({ value, label: `${label} ${count(value)}` }))} />
            {bag === 'gear' ? <EvenGrid key="gear" min={ITEM_MIN} testID="inv-gear">{(cell) => ownedWearables.map((it) => renderShopItemCard(it, cell))}</EvenGrid>
              : bag !== 'support' ? (bag === 'avatar' || looks[bag].length ? <EvenGrid key={bag} min={LOOK_MIN} gap={10} testID={`inv-${bag}`}>{(cell) => [lookCard(null, bag, cell), ...looks[bag].map((x) => lookCard(x, bag, cell))]}</EvenGrid> : empty)
              : held.length ? (
                <EvenGrid key="support" min={ITEM_MIN} testID="inv-support">{(cell) => held.map((x) => (
                  <View key={x.code} style={{ ...cellStyle(cell, ITEM_MIN), minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 2, borderBottomWidth: 4, borderColor: S.line, backgroundColor: '#ffffff' }}>
                    {SHOP_ITEM_ART[x.code] ? <Image source={SHOP_ITEM_ART[x.code]} style={{ width: 46, height: 46 }} resizeMode="contain" /> : null}
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Txt f="heavy" size={14.5} color={S.ink} numberOfLines={2}>{x.name}</Txt>
                      <Txt f="bold" size={13} color="#15803d">Đang có {x.qty}</Txt>
                    </View>
                    {'activatable' in x && x.activatable ? <GameButton title={xpBoostMin > 0 ? `+15p (${xpBoostMin}p)` : 'Dùng'} icon={Sparkles} tone="green" size="sm" disabled={busy} onPress={() => void doActivateBooster(x)} label={`Dùng ${x.name}`} testID={`inv-activate-${x.code}`} /> : null}
                  </View>
                ))}</EvenGrid>
              ) : empty}
          </>
        )}
      </BlockCard>
    );
  }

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
        <HallTitle eyebrow="CHỢ PHIÊN THĂNG LONG" ink="Cửa hàng" red="Đông A" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', flexShrink: 1, maxWidth: '100%' }} testID="shop-header-stats">
          <GoldPill gold={gold} testID="shop-gold-balance" />
          {hearts?.enabled ? <StatPill icon={Heart} text={`Tim ${hearts.current}/${hearts.max}`} label={`Em đang có ${hearts.current} trên ${hearts.max} tim`} bg="#fde7ee" edge="#f0a9bf" fg={HEART} testID="shop-hearts" /> : null}
          <StatPill icon={Star} text={`Cấp ${level}`} bg="#fbe4df" edge="#e3a79e" fg="#8a1b12" />
          <StatPill icon={Snowflake} text={`Đóng băng: ${freezes}`} bg="#dceef5" edge="#9fc9dc" fg="#1c5d7a" />
          {xpBoostMin > 0 ? <StatPill icon={Sparkles} text={`x2 KN · ~${xpBoostMin}p`} bg="#fff4d3" edge="#c78d2c" fg="#6b4a07" /> : null}
        </View>
      </View>

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 22, alignItems: 'flex-start' }}>
        {/* Cột trái: Khung trưng bày nhân vật trực tiếp — hiển thị đầy đủ ảnh đại diện, khung, logo góc, danh hiệu + 3 trang bị xung quanh */}
        <View style={{ width: wide ? 320 : '100%', gap: 16 }}>
          <BlockCard pad={18} bg="#ffffff" color={hasPreview ? '#d97706' : '#a9cfe0'} style={{ alignItems: 'center', gap: 10 }} testID="shop-preview-card">
            {hasPreview ? (
              <Chip text="Đang xem thử (chưa lưu)" bg="#fff4d3" fg="#6b4a07" style={{ alignSelf: 'center' }} />
            ) : (
              <Chip text="Đang hiển thị trên hồ sơ" icon={Check} bg="#dcfce7" fg="#166534" style={{ alignSelf: 'center' }} />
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
              <Btn title="Bỏ xem thử" tone="ghost" size="sm" onPress={() => setPreviewLook({})} style={{ alignSelf: 'center' }} testID="shop-preview-reset" />
            ) : null}
            <View style={{ alignSelf: 'stretch', borderTopWidth: 1, borderTopColor: '#cfe5ef', paddingTop: 10, gap: 7 }} testID="shop-equipped-list">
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
            <Txt size={13.5} color={S.muted} style={{ lineHeight: 20 }}>
              Món em mua được cất trong <Txt f="bold" size={13.5} color="#166534">Kho đồ</Txt> ở trang Hồ sơ.
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <GameButton title="Làm nhiệm vụ kiếm vàng" icon={Target} tone="paper" size="sm" onPress={() => nav.go('nhiem-vu')} />
              <GameButton title="Xem Kho đồ" icon={Archive} tone="paper" size="sm" onPress={() => openBag(nav)} testID="shop-open-inventory" />
            </View>
          </BlockCard>
        </View>

        {/* Cột phải: Bộ lọc danh mục + Danh sách vật phẩm / Khung & Cờ */}
        <View style={{ flex: 1, width: wide ? undefined : '100%', minWidth: 0, gap: 16 }}>
          <Segmented<ShopTabKey> label="Danh mục cửa hàng" value={tab} onChange={setTab} options={[...SHOP_TABS]} />

          {tab === 'look' ? (
            !w ? <LoadState loading={wardrobe.loading} error={wardrobe.error} onRetry={wardrobe.reload} /> : (
              <View style={{ gap: 18 }} testID="shop-look-section">
                <BlockCard pad={16} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <Txt f="heavy" size={16} color={S.ink}>Ảnh đại diện nhân vật ({unlockedAvatars.length}/{avatarItems.length} đã sở hữu)</Txt>
                    <Txt size={12} color={S.muted}>Đổi bằng vàng để mở khóa thêm Rồng Con, nhân vật Đông A và danh tướng nhà Trần</Txt>
                  </View>
                  <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => [lookCard(null, 'avatar', cell), ...avatarItems.map((a) => lookCard(a, 'avatar', cell))]}</EvenGrid>
                </BlockCard>
                <BlockCard pad={16} style={{ gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <Txt f="heavy" size={16} color={S.ink}>Khung ảnh đại diện ({unlockedFrames.length}/{w.frames.length} đã sở hữu)</Txt>
                    <Txt size={12} color={S.muted}>Đổi bằng vàng để gắn trực tiếp quanh ảnh đại diện</Txt>
                  </View>
                  <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => [lookCard(null, 'frame', cell), ...w.frames.map((f) => lookCard(f, 'frame', cell))]}</EvenGrid>
                </BlockCard>
                {w.flags?.length ? (
                  <BlockCard pad={16} style={{ gap: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                      <Txt f="heavy" size={16} color={S.ink}>Logo cờ hiệu góc ảnh ({unlockedFlags.length}/{w.flags.length} đã sở hữu)</Txt>
                      <Txt size={12} color={S.muted}>Đổi bằng vàng để gắn nổi bật ở góc phải khung ảnh đại diện</Txt>
                    </View>
                    <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => [lookCard(null, 'flag', cell), ...(w.flags ?? []).map((fl) => lookCard(fl, 'flag', cell))]}</EvenGrid>
                  </BlockCard>
                ) : null}
                <BlockCard pad={16} style={{ gap: 10 }}>
                  <Txt f="heavy" size={16} color={S.ink}>Danh hiệu chiến công ({unlockedTitles.length}/{w.titles.length} đã sở hữu)</Txt>
                  <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => [lookCard(null, 'title', cell), ...[...w.titles]
                    .sort((a, b) => Number(Boolean(TITLE_ART[b.code])) - Number(Boolean(TITLE_ART[a.code])))
                    .map((t) => lookCard(t, 'title', cell))]}</EvenGrid>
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
              {tab === 'support' ? (
                <BlockCard pad={14} style={{ gap: 6 }} testID="shop-aid-ladder">
                  <Txt f="heavy" size={15.5} color={S.ink} accessibilityRole="header">Thang trợ giúp khi làm bài quiz tổng</Txt>
                  <Txt size={13.5} color={S.muted} style={{ lineHeight: 20 }}>
                    Bậc 1 Cuộn Sử Gợi Mở → Bậc 2 Nghe Lại Rồng Con → Bậc 3 Ngọc Bội Loại Trừ hoặc Gợi ý 50/50 → Bậc 4 Mốc Neo Sử Liệu. Bậc càng cao giúp càng nhiều nên giá càng cao. Em tự nghĩ trước, bí thì dùng bậc nhẹ trước. Trợ giúp không làm giảm điểm của câu.
                  </Txt>
                </BlockCard>
              ) : null}
              <EvenGrid min={ITEM_MIN} testID="shop-items-grid">{(cell) => [
                ...filteredItems.map((item) => renderShopItemCard(item, cell)),
                ...((tab === 'support' || tab === 'all') ? studyBoosters.map((b) => renderStudyBoosterCard(b, cell)) : []),
              ]}</EvenGrid>

              {/* Trên tab "Tất cả", trưng bày thêm Ảnh đại diện, Khung ảnh, Logo cờ hiệu và Danh hiệu đổi bằng vàng */}
              {tab === 'all' && w ? (
                <>
                  {avatarItems.length ? (
                    <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-avatars">
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <Txt f="heavy" size={16} color={S.ink}>Ảnh đại diện nhân vật</Txt>
                        <Txt size={12} color={S.muted}>Đổi bằng vàng để mở khóa thêm Rồng Con, nhân vật Đông A và danh tướng nhà Trần</Txt>
                      </View>
                      <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => avatarItems.map((a) => lookCard(a, 'avatar', cell))}</EvenGrid>
                    </BlockCard>
                  ) : null}

                  <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-frames">
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <Txt f="heavy" size={16} color={S.ink}>Khung ảnh đại diện</Txt>
                      <Txt size={12} color={S.muted}>Đổi bằng vàng để mở khóa và gắn lên khung ảnh đại diện</Txt>
                    </View>
                    <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => w.frames.map((f) => lookCard(f, 'frame', cell))}</EvenGrid>
                  </BlockCard>

                  {w.flags?.length ? (
                    <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-flags">
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <Txt f="heavy" size={16} color={S.ink}>Logo cờ hiệu góc ảnh</Txt>
                        <Txt size={12} color={S.muted}>Đổi bằng vàng để gắn nổi bật lên góc ảnh đại diện</Txt>
                      </View>
                      <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => (w.flags ?? []).map((fl) => lookCard(fl, 'flag', cell))}</EvenGrid>
                    </BlockCard>
                  ) : null}

                  {w.titles.length ? (
                    <BlockCard pad={16} style={{ gap: 10 }} testID="shop-all-titles">
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <Txt f="heavy" size={16} color={S.ink}>Danh hiệu chiến công</Txt>
                        <Txt size={12} color={S.muted}>Gồm 20 dải danh hiệu vẽ tay Hào Khí Đông A — đổi bằng vàng để trang bị ngay</Txt>
                      </View>
                      <EvenGrid min={LOOK_MIN} gap={10}>{(cell) => [...w.titles]
                        .sort((a, b) => Number(Boolean(TITLE_ART[b.code])) - Number(Boolean(TITLE_ART[a.code])))
                        .map((t) => lookCard(t, 'title', cell))}</EvenGrid>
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
              {confirm.kind === 'heart' || confirm.kind === 'streak_repair' ? `${supportState(confirm)?.line ?? ''} Món này dùng ngay khi mua.` : 'Món này được cất trong Kho đồ ở trang Hồ sơ.'} Mua xong em còn <Txt f="heavy" size={14} color="#6b4a07">{num(Math.max(0, gold - confirm.price))} vàng</Txt>.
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
              <CharacterFigure code={confirmCosmetic.slot.code} height={170} />
            ) : (
              <TitleBadge title={confirmCosmetic.slot} size="md" center />
            )}
            <Txt size={14} color={S.ink} center style={{ lineHeight: 21 }}>
              Em dùng được <Txt f="heavy" size={14} color={S.ink}>{confirmCosmetic.slot.name}</Txt> ngay. Món này được cất trong <Txt f="heavy" size={14} color="#166534">Kho đồ</Txt> ở trang Hồ sơ.
            </Txt>
            {confirmCosmetic.slot.need !== 'Mua bằng vàng tại Cửa hàng' ? (
              <Txt size={13} color={S.muted} center>
                Mẹo: Em cũng có thể nhận món này bằng cách: {confirmCosmetic.slot.need}.
              </Txt>
            ) : null}
            <Txt size={14} color={S.muted}>
              Còn lại sau khi đổi: <Txt f="heavy" size={14} color="#6b4a07">{num(Math.max(0, gold - (confirmCosmetic.slot.price ?? 0)))} vàng</Txt>.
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
              Dùng tại: {confirmBooster.where} · Đang có {confirmBooster.qty}
            </Txt>
            <Txt size={14} color={S.muted}>
              Sau khi mua còn lại: <Txt f="heavy" size={14} color="#6b4a07">{num(Math.max(0, gold - confirmBooster.price))} vàng</Txt>.
            </Txt>
          </View>
        </Sheet>
      ) : null}
    </SagaPage>
  );
};

export const ShopScreen: React.FC<{ session: Session; nav: SagaNav }> = (p) => <ShopCore {...p} />;
/** "Kho đồ của em" ở trang Hồ sơ: mọi món em đang có, bấm để dùng hoặc cất */
export const InventoryPanel: React.FC<{ session: Session; nav: SagaNav }> = (p) => <ShopCore {...p} inventory />;
