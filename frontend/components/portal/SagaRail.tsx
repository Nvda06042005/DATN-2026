/**
 * Cột bên phải của trang Chiến dịch (17/11/2026, bố cục theo kiểu Duolingo, giữ giao diện sáng của dự án):
 *  - dải chỉ số (chuỗi ngày, vàng, điểm kinh nghiệm, chặng), thẻ chiến binh (khung ảnh đại diện + danh hiệu từ hòm báu, Kho trang phục) và thẻ cấp độ;
 *  - Giải đấu tuần: hạng của em, khoảng cách tới vùng lên hạng / xuống hạng; "Xem bảng" mở bảng xếp hạng nhóm (huy hiệu các hạng, vùng lên / xuống hạng);
 *  - Nhiệm vụ hằng ngày: mỗi nhiệm vụ một thanh tiến độ "x / y" và hòm báu (mở khi xong); "Xem tất cả" mở nhiệm vụ tháng, ngày, tuần;
 *  - Ôn tập nhanh và Kỳ thi.
 * Số liệu lấy từ máy chủ (/api/saga/home, /api/game/league, /api/game/quests); phần thưởng nhiệm vụ do máy chủ trao khi hoàn thành.
 * Không dùng hình ảnh / nhân vật của Duolingo: biểu tượng lucide, hòm báu và huy hiệu vẽ bằng SVG.
 */
import React from 'react';
import { Image, Platform, View, type ImageSourcePropType } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Check, ChevronDown, ChevronUp, ClipboardCheck, Clock, Lock, RotateCcw, Shirt, User } from 'lucide-react-native';
import * as game from '@/api/gameApi';
import { Mascot } from '@/components/art';
import type { Session } from '@/components/auth';
import { HALL_ART } from '@/components/portal/HallMedia';
import { BlockTitle, Meter, num, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { AVATAR_ART, QUEST_3D_ICON, STAT_3D_ICON } from '@/components/portal/StudentPackMedia';
import { Avatar, Btn, Card, Sheet, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { GameQuest, GameQuests, LeagueView } from '@/types/gamification';
import type { SagaLook } from '@/types/saga';
import { FramedAvatar, TitleBadge, WardrobeSheet } from '@/components/portal/SagaLook';
import { STUDENT as S } from '@/components/portal/StudentDesign';

// ---------------------------------------------------------------------- hình vẽ: hòm báu, huy hiệu giải đấu
/** Hòm báu gỗ chạm mây thời Trần (tách nền trong suốt): khóa (dịu nhẹ), sẵn sàng (sáng rực), đã mở (kèm dấu hoàn thành) */
export const ChestArt: React.FC<{ size?: number; state: 'locked' | 'ready' | 'opened' }> = ({ size = 34, state }) => {
  const h = Math.round(size * 0.78);
  const badge = Math.max(14, Math.round(size * 0.34));
  const webFilter = Platform.OS === 'web'
    ? (state === 'ready'
      ? { filter: 'brightness(1.12) saturate(1.15) drop-shadow(0 3px 6px rgba(245,158,11,0.55))' }
      : state === 'locked'
        ? { filter: 'saturate(0.84) brightness(0.96) drop-shadow(0 2px 4px rgba(28,16,6,0.35))' }
        : { filter: 'brightness(0.98) drop-shadow(0 2px 4px rgba(28,16,6,0.28))' })
    : {};
  const hiddenProps = Platform.OS === 'web'
    ? ({ 'aria-hidden': true } as object)
    : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
  return (
    <View
      {...hiddenProps}
      style={{ width: size, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <Image
        source={HALL_ART.treasureChest}
        resizeMode="contain"
        style={[{ width: size, height: h, opacity: state === 'locked' ? 0.92 : 1 }, webFilter as object]}
      />
      {state === 'opened' ? (
        <View
          style={{
            position: 'absolute', right: -3, top: -3, width: badge, height: badge, borderRadius: badge / 2,
            backgroundColor: '#16a34a', borderWidth: 1.5, borderColor: '#ffffff',
            alignItems: 'center', justifyContent: 'center',
          }}>
          <Check size={Math.round(badge * 0.62)} color="#ffffff" strokeWidth={3} />
        </View>
      ) : null}
    </View>
  );
};

const TIER_COLORS = ['#b45309', '#94a3b8', '#eab308', '#22c55e', '#0ea5e9', '#a855f7', '#ec4899', '#475569'];
/** Huy hiệu một hạng giải đấu: hình lục giác màu theo hạng; hạng chưa tới thì xám có ổ khóa */
const TierBadge: React.FC<{ index: number; size?: number; locked?: boolean; current?: boolean }> = ({ index, size = 40, locked = false, current = false }) => {
  const color = locked ? '#cbd5e1' : TIER_COLORS[index % TIER_COLORS.length];
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: locked ? 0.8 : 1 }}>
      <Svg width={size} height={size} viewBox="0 0 40 40" {...(Platform.OS === 'web' ? ({ 'aria-hidden': true } as object) : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const })}>
        <Path d="M20 2 L36 11 L36 29 L20 38 L4 29 L4 11 Z" fill={color} stroke={current ? '#1f2937' : 'rgba(0,0,0,0.15)'} strokeWidth={current ? 2.5 : 1.5} />
        <Path d="M20 7 L31 13.5 L31 26.5 L20 33 L9 26.5 L9 13.5 Z" fill="rgba(255,255,255,0.25)" />
      </Svg>
      {locked ? <View style={{ position: 'absolute' }}><Lock size={size * 0.38} color="#64748b" /></View> : null}
    </View>
  );
};

// ---------------------------------------------------------------------- tiện ích thời gian (giờ Việt Nam)
const VN = 7 * 3600_000;
const daysUntil = (iso: string): number => Math.max(1, Math.ceil((Date.parse(iso) - Date.now()) / 86400_000));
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

// ---------------------------------------------------------------------- nhiệm vụ
/** Một nhiệm vụ: biểu tượng 3D, tên, thanh tiến độ có chữ "x / y" và hòm báu ở cuối (mở khi xong) */
const QuestRow: React.FC<{ q: GameQuest; last?: boolean }> = ({ q, last }) => {
  const { c } = useTheme();
  const icon3d = QUEST_3D_ICON[q.metric] ?? QUEST_3D_ICON.default;
  const done = Boolean(q.completed_at);
  const value = q.target ? Math.min(1, q.progress / q.target) : 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.adminLine }}
      accessible accessibilityLabel={`${q.title}: ${Math.min(q.progress, q.target)} trên ${q.target}${done ? ', đã xong' : ''}. Thưởng ${q.reward_xp} điểm${q.reward_gold ? `, ${q.reward_gold} vàng` : ''}`}>
      <Image
        source={icon3d}
        style={[
          { width: 34, height: 34, flexShrink: 0 },
          Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 2px 3px rgba(45, 22, 5, 0.25))' } as object) : null,
        ]}
        resizeMode="contain"
      />
      <View style={{ flex: 1, gap: 6 }}>
        <Txt f="bold" size={14} numberOfLines={2}>{q.title}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: c.adminLine, overflow: 'hidden' }}>
            <View style={{ height: '100%', width: `${Math.round(value * 100)}%`, backgroundColor: done ? S.teal : '#d09b28', borderRadius: 5 }} />
          </View>
          <Txt f="bold" size={12} color={c.muc2}>{Math.min(q.progress, q.target)}/{q.target}</Txt>
          <ChestArt size={36} state={done ? 'opened' : 'locked'} />
        </View>
      </View>
    </View>
  );
};

/** Bảng nhiệm vụ đầy đủ: nhiệm vụ tháng, nhiệm vụ hằng ngày (làm mới 24h lúc 00:00), nhiệm vụ tuần (làm mới Chủ nhật 18:00) */
const QuestsSheet: React.FC<{ data: GameQuests; onClose: () => void }> = ({ data, onClose }) => {
  const { c } = useTheme();
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const now = vnNow();
  const month = now.getUTCMonth() + 1;
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), month, 0)).getUTCDate();
  const monthLeft = daysInMonth - now.getUTCDate() + 1;
  const monthly = data.monthly ?? { completed: 0, target: 20 };
  const dailyResetMs = parseResetMs(data.resets.daily_at, data.resets.daily, '00:00:00');
  const weeklyResetMs = parseResetMs(data.resets.weekly_at, data.resets.weekly, '18:00:00');
  return (
    <Sheet open onClose={onClose} title="Nhiệm vụ" subtitle="Hoàn thành nhiệm vụ để nhận điểm kinh nghiệm và vàng" wide>
      <View style={{ gap: 18 }} testID="quests-sheet">
        <View style={{ borderRadius: 14, backgroundColor: c.son, padding: 16, gap: 10 }}>
          <View style={{ alignSelf: 'flex-start', backgroundColor: '#ffffff', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}><Txt f="heavy" size={11} color={c.son}>THÁNG {month}</Txt></View>
          <Txt f="bold" size={20} color="#ffffff">Nhiệm vụ tháng {month}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Clock size={14} color="#ffffff" /><Txt f="bold" size={12} color="#ffffff">CÒN {monthLeft} NGÀY</Txt></View>
          <View style={{ borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.28)', padding: 12, gap: 8 }}>
            <Txt f="bold" size={14} color="#ffffff">Hoàn thành {monthly.target} nhiệm vụ</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, height: 16, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden', justifyContent: 'center' }}>
                <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.round(Math.min(1, monthly.completed / Math.max(1, monthly.target)) * 100)}%`, backgroundColor: '#ffffff', borderRadius: 8 }} />
                <Txt f="bold" size={10} center color={c.son}>{Math.min(monthly.completed, monthly.target)} / {monthly.target}</Txt>
              </View>
              <Mascot size={36} mood="happy" />
            </View>
          </View>
        </View>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <Txt f="bold" size={17}>Nhiệm vụ hằng ngày</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Clock size={14} color={c.vangChu} /><Txt f="bold" size={12} color={c.vangChu}>LÀM MỚI SAU {formatCountdown(dailyResetMs, nowMs)} (24H · 00:00)</Txt></View>
          </View>
          <Card flat pad={12} style={{ borderRadius: 12 }}>{data.daily.map((q, i) => <QuestRow key={q.id} q={q} last={i === data.daily.length - 1} />)}</Card>
        </View>
        {data.weekly.length ? (
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <Txt f="bold" size={17}>Nhiệm vụ tuần</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Clock size={14} color={c.vangChu} /><Txt f="bold" size={12} color={c.vangChu}>LÀM MỚI CN 18:00 · CÒN {formatCountdown(weeklyResetMs, nowMs)}</Txt></View>
            </View>
            <Card flat pad={12} style={{ borderRadius: 12 }}>{data.weekly.map((q, i) => <QuestRow key={q.id} q={q} last={i === data.weekly.length - 1} />)}</Card>
          </View>
        ) : null}
      </View>
    </Sheet>
  );
};

// ---------------------------------------------------------------------- giải đấu
const me = (l: LeagueView) => l.entries.find((e) => e.me) ?? null;

/** Bảng xếp hạng nhóm trong giải tuần: huy hiệu các hạng, số người lên hạng, ngày còn lại, vùng lên / xuống hạng */
const LeagueSheet: React.FC<{ data: LeagueView; look: SagaLook | null; outfit?: Pick<import('@/types/gamification').EquippedItem, 'code' | 'name' | 'color'> | null; name: string; uri: string | null; onClose: () => void }> = ({ data, look, outfit, name, uri, onClose }) => {
  const { c } = useTheme();
  const size = data.entries.length;
  return (
    <Sheet open onClose={onClose} title={`Giải ${data.tier_name}`} subtitle={`Nhóm ${size} bạn cùng hạng trong tuần`} wide>
      <View style={{ gap: 14 }} testID="league-sheet">
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {data.tiers.map((t, i) => <TierBadge key={t} index={i} size={i === data.tier ? 58 : 40} current={i === data.tier} locked={i > data.tier} />)}
        </View>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Txt f="bold" size={20}>Giải {data.tier_name}</Txt>
          {data.promote ? <Txt size={14} color={c.muc2}>Top {data.promote} lên giải tiếp theo</Txt> : null}
          <Txt f="bold" size={14} color={c.vangChu}>Còn {daysUntil(data.ends_at)} ngày</Txt>
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: c.adminLine }}>
          {data.entries.map((e, i) => (
            <React.Fragment key={`${e.rank}-${e.name}`}>
              {data.demote && i === size - data.demote && size > data.demote ? (
                <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 10 }}>
                  <ChevronDown size={18} color={c.sonChu} /><Txt f="heavy" size={12} color={c.sonChu} style={{ letterSpacing: 0.8 }}>VÙNG XUỐNG HẠNG</Txt><ChevronDown size={18} color={c.sonChu} />
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: e.me ? c.adminTint : 'transparent' }}
                accessible accessibilityLabel={`Hạng ${e.rank}: ${e.name}, ${e.xp} điểm${e.zone === 'promote' ? ', vùng lên hạng' : e.zone === 'demote' ? ', vùng xuống hạng' : ''}`}>
                <Txt f="bold" size={14} color={e.zone === 'promote' ? c.mocChu : e.zone === 'demote' ? c.sonChu : c.muc2} style={{ width: 24, textAlign: 'center' }}>{e.rank}</Txt>
                {e.me ? <FramedAvatar name={name} uri={uri} size={34} frame={look?.frame} preset={look?.avatar} flag={look?.flag} outfit={outfit} /> : <Avatar name={e.name} size={34} />}
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt f={e.me ? 'heavy' : 'bold'} size={14} color={e.me ? c.mocChu : c.muc} numberOfLines={1}>{e.name}</Txt>
                  {e.me && look?.title ? <TitleBadge title={look.title} /> : null}
                </View>
                <Txt f="semibold" size={13} color={c.muc2}>{num(e.xp)} điểm</Txt>
              </View>
              {data.promote && i === data.promote - 1 && size > data.promote ? (
                <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingVertical: 10 }}>
                  <ChevronUp size={18} color={c.mocChu} /><Txt f="heavy" size={12} color={c.mocChu} style={{ letterSpacing: 0.8 }}>VÙNG LÊN HẠNG</Txt><ChevronUp size={18} color={c.mocChu} />
                </View>
              ) : null}
            </React.Fragment>
          ))}
        </View>
      </View>
    </Sheet>
  );
};

// ---------------------------------------------------------------------- cột bên phải
export const SagaRail: React.FC<{ session: Session; nav: SagaNav; wide: boolean; dashboard?: boolean }> = ({ session, nav, wide, dashboard = false }) => {
  const { c } = useTheme();
  const [questTick, setQuestTick] = React.useState(0);
  const quests = useLoad<GameQuests>(session, (t) => game.gameQuests(t), [nav.home?.hud.xp, questTick]);
  const league = useLoad<LeagueView>(session, (t) => game.leagueView(t), [nav.home?.hud.xp]);
  const [sheet, setSheet] = React.useState<'league' | 'quests' | 'wardrobe' | null>(null);
  const nearestQuestReset = quests.data
    ? Math.min(
      parseResetMs(quests.data.resets.daily_at, quests.data.resets.daily, '00:00:00'),
      parseResetMs(quests.data.resets.weekly_at, quests.data.resets.weekly, '18:00:00'),
    )
    : null;
  React.useEffect(() => {
    if (!nearestQuestReset) return;
    const id = setInterval(() => {
      if (Date.now() >= nearestQuestReset) setQuestTick((n) => n + 1);
    }, 30_000);
    const wait = nearestQuestReset - Date.now() + 1000;
    const exact = wait > 0 && wait <= 6 * 3600_000 ? setTimeout(() => setQuestTick((n) => n + 1), wait) : null;
    return () => {
      clearInterval(id);
      if (exact) clearTimeout(exact);
    };
  }, [nearestQuestReset]);
  const home = nav.home;
  const hud = home?.hud;
  if (!home || !hud) return null;
  const level = hud.level;
  const mine = league.data ? me(league.data) : null;
  const sc = home.streak_chest;
  const streakDays = sc ? sc.days : Math.min(7, hud.streak.current);
  const dragonArt = sc?.ready || sc?.opened ? AVATAR_ART['rong-con-vua'] : AVATAR_ART['rong-con-vui'];
  const stats: Array<{ icon3d: ImageSourcePropType; value: string; label: string; energy?: number }> = [
    { icon3d: dragonArt, value: num(hud.streak.current), label: `ngày liên tiếp (${streakDays}/7)`, energy: Math.round((streakDays / 7) * 100) },
    { icon3d: STAT_3D_ICON.gold, value: num(hud.gold), label: 'vàng' },
    { icon3d: STAT_3D_ICON.xp, value: num(hud.xp), label: 'điểm kinh nghiệm' },
    { icon3d: STAT_3D_ICON.flag, value: `${home.totals.done}/${home.totals.stages}`, label: 'chặng đã xong' },
  ];
  const leagueLine = !league.data || !mine ? 'Học để có điểm kinh nghiệm và vào bảng xếp hạng tuần này.'
    : mine.zone === 'promote' ? 'Em đang ở vùng lên hạng, giữ vững nhé!'
    : mine.zone === 'demote' ? 'Mỗi lượt học đều giúp em tiến bộ và tích lũy thêm điểm.'
    : league.data.promote ? `Còn ${mine.rank - league.data.promote} hạng nữa là vào vùng lên hạng.` : 'Học thêm để tăng hạng trong tuần.';
  return (
    <View style={{ gap: dashboard ? 16 : 18, width: wide ? 340 : '100%' }} testID="saga-rail">
      {dashboard ? null : (
        <>
          <Txt f="heavy" size={22} accessibilityRole="header">Góc thành tích</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} testID="home-metrics">
            {stats.map((s) => (
              <View key={s.label} style={{ flexGrow: 1, flexBasis: '45%', borderRadius: 16, borderWidth: 2, borderBottomWidth: 4, borderColor: S.line, backgroundColor: '#ffffff', padding: 12, gap: 6 }} accessible accessibilityLabel={`${s.value} ${s.label}`}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Image
                    source={s.icon3d}
                    style={[
                      { width: 30, height: 30 },
                      Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 2px 3px rgba(45, 22, 5, 0.24))' } as object) : null,
                    ]}
                    resizeMode="contain"
                  />
                  <Txt f="heavy" size={19} color={S.ink}>{s.value}</Txt>
                </View>
                <Txt size={12} color={S.muted} numberOfLines={1}>{s.label}</Txt>
                {s.energy !== undefined ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: '#f3e3c8', overflow: 'hidden' }}>
                      <View style={{ width: `${s.energy}%`, height: '100%', borderRadius: 4, backgroundColor: sc?.opened ? '#16a34a' : '#f59e0b' }} />
                    </View>
                    <ChestArt size={20} state={sc?.ready ? 'ready' : sc?.opened ? 'opened' : 'locked'} />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        </>
      )}
      <Card flat pad={17} style={{ borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, gap: 10, flexDirection: 'row', alignItems: 'center' }} testID="rail-profile">
        <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={52} frame={home.look?.frame} preset={home.look?.avatar} flag={home.look?.flag} outfit={home.equipment?.outfit} />
        <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
          <Txt f="bold" size={15} numberOfLines={1}>{home.learner.name}</Txt>
          {home.look?.title ? <TitleBadge title={home.look.title} /> : <Txt size={12} color={c.muc3}>Mở hòm báu để nhận khung và danh hiệu</Txt>}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Btn icon={User} label="Hồ sơ của em" tone="giay" size="sm" onPress={() => nav.go('ho-so', { c: null, s: null, v: null })} testID="open-profile" />
          <Btn icon={Shirt} label="Kho trang phục" tone="giay" size="sm" onPress={() => setSheet('wardrobe')} testID="open-wardrobe" />
        </View>
      </Card>
      <Card flat pad={17} style={{ borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, gap: 10 }} testID="home-level">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt f="bold" size={15} style={{ flex: 1 }}>Cấp {level.level} · {level.title}</Txt>
        </View>
        <Meter value={level.progress / 100} height={11} label={`Cấp ${level.level}, ${level.title}. ${num(hud.xp)} điểm kinh nghiệm`} />
        <Txt size={13} color={c.muc3}>{level.next_xp ? `${num(hud.xp)}/${num(level.next_xp)} kinh nghiệm · Từng bước tiến lên` : 'Em đã đạt cấp cao nhất'}</Txt>
      </Card>
      <Card flat pad={17} style={{ borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, gap: 5, backgroundColor: '#fffdf4' }} testID="rail-quests">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Txt f="bold" size={16}>Nhiệm vụ hằng ngày</Txt>
          <Btn title="XEM TẤT CẢ" tone="ghost" size="sm" disabled={!quests.data} onPress={() => setSheet('quests')} testID="rail-quests-open" />
        </View>
        {quests.data ? quests.data.daily.map((q, i) => <QuestRow key={q.id} q={q} last={i === quests.data!.daily.length - 1} />)
          : <Txt size={14} color={c.muc3}>{quests.error ? 'Chưa tải được nhiệm vụ.' : 'Đang tải nhiệm vụ…'}</Txt>}
      </Card>
      <Card flat pad={17} style={{ borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, gap: 10, ...(dashboard && wide ? { flex: 1, justifyContent: 'center' } : {}) }} testID="rail-league">
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt f="bold" size={16}>{league.data ? `Giải ${league.data.tier_name}` : 'Giải đấu tuần'}</Txt>
          <Btn title="XEM BẢNG" tone="ghost" size="sm" disabled={!league.data} onPress={() => setSheet('league')} testID="rail-league-open" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TierBadge index={league.data?.tier ?? 0} size={46} />
          <View style={{ flex: 1, gap: 2 }}>
            {mine ? <Txt f="bold" size={15}>Em đang xếp hạng <Txt f="heavy" size={15} color={c.mocChu}>#{mine.rank}</Txt></Txt> : null}
            <Txt size={13} color={c.muc2}>{league.error ? 'Chưa tải được bảng xếp hạng.' : leagueLine}</Txt>
          </View>
        </View>
      </Card>
      {dashboard ? null : (
        <>
          <Card flat pad={16} style={{ borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, gap: 8 }}>
            <BlockTitle title={home.review_due ? `${home.review_due} câu cần ôn lại` : 'Ôn tập nhanh'} icon={RotateCcw} />
            <Txt size={13} color={c.muc2}>{home.review_due ? 'Những câu em từng trả lời sai đang chờ.' : 'Trả lời câu hỏi tính giờ để giữ chuỗi đúng.'}</Txt>
            <Btn title="Ôn tập" icon={RotateCcw} tone="giay" size="sm" onPress={() => nav.go('cau-hoi', { c: null, s: null, v: null })} testID="home-review" />
          </Card>
          <Card flat pad={16} style={{ borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, gap: 8 }}>
            <BlockTitle title="Kỳ thi" icon={ClipboardCheck} />
            <Txt size={13} color={c.muc2}>Bài kiểm tra giữa kỳ, cuối kỳ thầy cô tổ chức; vào giờ thi nhập mật khẩu để làm.</Txt>
            <Btn title="Mở Kỳ thi" icon={ClipboardCheck} tone="giay" size="sm" onPress={() => nav.go('ky-thi', { c: null, s: null, v: null })} testID="home-exams" />
          </Card>
        </>
      )}
      {sheet === 'league' && league.data ? <LeagueSheet data={league.data} look={home.look ?? null} outfit={home.equipment?.outfit} name={session.user.full_name} uri={session.user.avatar_url} onClose={() => setSheet(null)} /> : null}
      {sheet === 'wardrobe' ? <WardrobeSheet session={session} name={session.user.full_name} uri={session.user.avatar_url} outfit={home.equipment?.outfit} onClose={() => setSheet(null)} onChanged={() => nav.refresh()} /> : null}
      {sheet === 'quests' && quests.data ? <QuestsSheet data={quests.data} onClose={() => setSheet(null)} /> : null}
    </View>
  );
};
