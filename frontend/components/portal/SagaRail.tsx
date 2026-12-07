/**
 * Cột bên phải của trang Chiến dịch (17/11/2026, bố cục theo kiểu Duolingo, giữ giao diện sáng của dự án):
 *  - dải chỉ số (chuỗi ngày, vàng, điểm kinh nghiệm, chặng), thẻ chiến binh (khung ảnh đại diện + danh hiệu từ hòm báu, Kho trang phục) và thẻ cấp độ;
 *  - thẻ "Giải đấu tuần" (Giải Đồng · Xem bảng) đã xóa ngày 06/12/2026 theo yêu cầu người dùng; bảng xếp hạng tuần của lớp vẫn ở trang Nhiệm vụ;
 *  - Nhiệm vụ hằng ngày: mỗi nhiệm vụ một thanh tiến độ "x / y" và phần thưởng; "Xem tất cả" mở trang Nhiệm vụ;
 *  - Thách đấu. Ở Bảng điều khiển (`lead`), cột này xếp quanh khối tiến độ để hai bên cao bằng nhau.
 * Số liệu lấy từ máy chủ (/api/saga/home, /api/game/quests); phần thưởng nhiệm vụ do máy chủ trao khi hoàn thành.
 * Không dùng hình ảnh / nhân vật của Duolingo: biểu tượng lucide, hòm báu và huy hiệu vẽ bằng SVG.
 */
import React from 'react';
import { Image, Platform, Pressable, View, type ImageSourcePropType } from 'react-native';
import { BookOpen, Check, Flame, Shirt, Snowflake, Swords, User } from 'lucide-react-native';
import * as game from '@/api/gameApi';
import type { Session } from '@/components/auth';
import { HALL_ART } from '@/components/portal/HallMedia';
import { Meter, PLATE, num, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { AVATAR_ART, PRIMARY_3D_ICON, QUEST_3D_ICON, SHOP_ITEM_ART, STAT_3D_ICON } from '@/components/portal/StudentPackMedia';
import { Btn, Card, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { GameQuest, GameQuests, StreakCalendar } from '@/types/gamification';
import type { SagaHome } from '@/types/saga';
import { FramedAvatar, TitleBadge, WardrobeSheet } from '@/components/portal/SagaLook';
import { GameButton, STUDENT as S } from '@/components/portal/StudentDesign';

// ---------------------------------------------------------------------- hình vẽ: hòm báu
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

// ---------------------------------------------------------------------- nhiệm vụ, chuỗi ngày học (dùng chung với trang Nhiệm vụ và Hồ sơ)
/** Thời gian còn lại, ngắn gọn: "còn 2 ngày", "còn 5 giờ", "còn 12 phút" */
const timeLeft = (ms: number): string => (ms >= 86400_000 ? `còn ${Math.floor(ms / 86400_000)} ngày` : ms >= 3600_000 ? `còn ${Math.floor(ms / 3600_000)} giờ` : `còn ${Math.max(1, Math.ceil(ms / 60_000))} phút`);

/** Nhiệm vụ ngày và tuần; tới giờ làm mới (0 giờ hằng ngày, 18 giờ Chủ nhật) thì tự tải danh sách mới */
export function useQuests(session: Session, nav: SagaNav) {
  const [tick, setTick] = React.useState(0);
  const [now, setNow] = React.useState(() => Date.now());
  const quests = useLoad<GameQuests>(session, (t) => game.gameQuests(t), [nav.home?.hud.xp, tick]);
  const r = quests.data?.resets;
  const daily = r ? Date.parse(r.daily_at ?? `${r.daily}T00:00:00+07:00`) : null;
  const weekly = r ? Date.parse(r.weekly_at ?? `${r.weekly}T18:00:00+07:00`) : null;
  React.useEffect(() => {
    if (!daily || !weekly) return undefined;
    const id = setInterval(() => { setNow(Date.now()); if (Date.now() >= Math.min(daily, weekly)) setTick((n) => n + 1); }, 30_000);
    return () => clearInterval(id);
  }, [daily, weekly]);
  return { ...quests, left: { daily: daily ? timeLeft(daily - now) : '', weekly: weekly ? timeLeft(weekly - now) : '' } };
}

/** Một nhiệm vụ trên một hàng: biểu tượng, tên, thanh tiến độ, phần thưởng; có `onPress` thì cả hàng bấm được để đi làm ngay */
export const QuestRow: React.FC<{ q: GameQuest; last?: boolean; onPress?: () => void }> = ({ q, last, onPress }) => {
  const { c } = useTheme();
  const done = Boolean(q.completed_at);
  const shown = Math.min(q.progress, q.target);
  return (
    <Pressable testID={`quest-row-${q.id}`} disabled={done || !onPress} onPress={onPress} accessible accessibilityRole={onPress && !done ? 'button' : undefined}
      accessibilityLabel={`${q.title}: ${shown} trên ${q.target}${done ? ', đã xong' : ''}. Thưởng ${[q.reward_xp && `${q.reward_xp} điểm`, q.reward_gold && `${q.reward_gold} vàng`].filter(Boolean).join(', ')}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 8, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.adminLine, opacity: pressed ? 0.7 : 1 })}>
      <Image source={QUEST_3D_ICON[q.metric] ?? QUEST_3D_ICON.default} style={{ width: 36, height: 36, flexShrink: 0 }} resizeMode="contain" />
      <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
        <Txt f="bold" size={14.5} color={done ? c.mocChu : c.muc} numberOfLines={2}>{q.title}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Meter value={q.target ? q.progress / q.target : 0} height={10} color={done ? S.teal : '#d09b28'} label={`${shown} trên ${q.target}`} style={{ flex: 1 }} />
          <Txt f="bold" size={12.5} color={c.muc2}>{shown}/{q.target}</Txt>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', minWidth: 62 }}>
        {done ? <ChestArt size={38} state="opened" /> : (
          <>
            {q.reward_xp ? <Txt f="bold" size={12.5} color="#6b4a07">+{q.reward_xp} điểm</Txt> : null}
            {q.reward_gold ? <Txt f="bold" size={12.5} color="#b45309">+{q.reward_gold} vàng</Txt> : null}
          </>
        )}
      </View>
    </Pressable>
  );
};

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
/**
 * Hai chuỗi ngày (07/12/2026, người dùng yêu cầu thêm chuỗi ngày học): đăng nhập = ngày nào em vào trang (để trang mở qua đêm cũng tính);
 * học = ngày nào em học thẻ, trả lời câu hỏi hoặc đánh trận. Hiện ở Nhiệm vụ, Bảng điều khiển và Hồ sơ.
 */
const STREAKS = {
  login: { title: 'Chuỗi đăng nhập', icon: Flame, color: '#ea580c', said: 'đăng nhập', on: (d: StreakCalendar['days'][number]) => Boolean(d.counted) },
  study: { title: 'Chuỗi ngày học', icon: BookOpen, color: S.greenDeep, said: 'có học', on: (d: StreakCalendar['days'][number]) => Boolean(d.studied) },
} as const;
/** Bảy ngày gần nhất: ngày nào được tính thì có dấu */
const StreakWeek: React.FC<{ days: StreakCalendar['days']; kind: keyof typeof STREAKS }> = ({ days, kind }) => {
  const { on, color, said } = STREAKS[kind];
  const week = days.slice(-7);
  return (
    <View style={{ flexDirection: 'row', gap: 4 }} accessible accessibilityLabel={`Bảy ngày gần nhất em ${said} ${week.filter(on).length} ngày`} testID={`streak-week-${kind}`}>
      {week.map((d) => (
        <View key={d.day} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <Txt f="heavy" size={12} color={d.today ? S.red : S.muted}>{WEEKDAY[new Date(`${d.day}T12:00:00Z`).getUTCDay()]}</Txt>
          <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on(d) ? color : 'transparent', borderWidth: on(d) ? 0 : 2, borderColor: d.today ? S.red : S.line }}>
            {on(d) ? <Check size={16} color="#ffffff" strokeWidth={3} /> : null}
          </View>
        </View>
      ))}
    </View>
  );
};
/** Hai chuỗi ngày kèm bảy ngày gần nhất; chuỗi đăng nhập vừa đứt mà còn nối được thì có nút Phục hồi */
export const StreakPair: React.FC<{ hud: SagaHome['hud']; days?: StreakCalendar['days']; onRepair: () => void }> = ({ hud, days, onRepair }) => (
  <View style={{ gap: 14 }}>
    {(['login', 'study'] as const).map((k) => {
      const { title, icon: Icon, color } = STREAKS[k];
      const run = k === 'login' ? hud.streak : hud.study;
      return (
        <View key={k} style={{ gap: 10, ...(k === 'study' ? { borderTopWidth: 1, borderTopColor: S.line, paddingTop: 14 } : {}) }} testID={`streak-${k}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon size={23} color={color} fill={k === 'login' && run.current ? color : 'transparent'} strokeWidth={2.3} />
            <Txt f="heavy" size={17} color={S.ink} style={{ flex: 1 }}>{title}: {run.current} ngày</Txt>
            {k === 'login' && hud.streak.freezes ? (
              <View accessible accessibilityLabel={`Em có ${hud.streak.freezes} Đóng băng chuỗi`} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Snowflake size={16} color="#0284c7" /><Txt f="heavy" size={14} color="#0c4a6e">{hud.streak.freezes}</Txt>
              </View>
            ) : null}
            <Txt f="bold" size={13} color={S.muted}>Kỷ lục {Math.max(run.longest, run.current)}</Txt>
          </View>
          {days ? <StreakWeek days={days} kind={k} /> : null}
          {k === 'login' && hud.streak.repair ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, backgroundColor: '#fff4d3', paddingLeft: 12, paddingRight: 8, paddingVertical: 8 }} testID="streak-repair">
              <Txt f="semibold" size={14} color={S.goldInk} style={{ flex: 1, lineHeight: 20 }}>Em quên {hud.streak.repair.gap} ngày nên đứt chuỗi {hud.streak.repair.lost} ngày.</Txt>
              <GameButton title="Phục hồi" tone="green" size="sm" onPress={onRepair} label="Phục hồi chuỗi ở Cửa hàng" testID="streak-repair-open" />
            </View>
          ) : null}
          {k === 'study' && !hud.study.today ? <Txt f="semibold" size={13.5} color={S.muted}>Hôm nay em chưa học. Học 1 thẻ hoặc trả lời 1 câu là được tính.</Txt> : null}
        </View>
      );
    })}
  </View>
);

// ---------------------------------------------------------------------- cột bên phải
export const SagaRail: React.FC<{ session: Session; nav: SagaNav; wide: boolean; lead?: React.ReactNode }> = ({ session, nav, wide, lead }) => {
  const { c } = useTheme();
  const quests = useQuests(session, nav);
  const [sheet, setSheet] = React.useState<'wardrobe' | null>(null);
  const home = nav.home;
  if (!home) return null;
  const { hud, duel_invites: invites } = home;
  const level = hud.level;
  const sc = home.streak_chest;
  const streakDays = sc ? sc.days : Math.min(7, hud.streak.current);
  const dragonArt = sc?.ready || sc?.opened ? AVATAR_ART['rong-con-vua'] : AVATAR_ART['rong-con-vui'];
  const stats: Array<{ icon3d: ImageSourcePropType; value: string; label: string; energy?: number }> = [
    { icon3d: dragonArt, value: num(hud.streak.current), label: `ngày đăng nhập (${streakDays}/7)`, energy: Math.round((streakDays / 7) * 100) },
    { icon3d: PRIMARY_3D_ICON['khoa-hoc'], value: num(hud.study.current), label: 'ngày học liên tiếp' },
    ...(hud.hearts.enabled ? [{ icon3d: SHOP_ITEM_ART['hoi-tim'], value: `${hud.hearts.current}/${hud.hearts.max}`, label: 'tim' }] : []),
    { icon3d: STAT_3D_ICON.gold, value: num(hud.gold), label: 'vàng' },
    { icon3d: STAT_3D_ICON.xp, value: num(hud.xp), label: 'điểm kinh nghiệm' },
    { icon3d: STAT_3D_ICON.flag, value: `${home.totals.done}/${home.totals.stages}`, label: 'chặng đã xong' },
  ];
  const card = { borderRadius: 20, borderWidth: 2, borderBottomWidth: 5 } as const;
  const metrics = (
    <>
      <View style={[PLATE, { alignSelf: 'flex-start' }]}><Txt f="heavy" size={22} accessibilityRole="header">Góc thành tích</Txt></View>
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
                <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: '#dceef5', overflow: 'hidden' }}>
                  <View style={{ width: `${s.energy}%`, height: '100%', borderRadius: 4, backgroundColor: sc?.opened ? '#16a34a' : '#f59e0b' }} />
                </View>
                <ChestArt size={20} state={sc?.ready ? 'ready' : sc?.opened ? 'opened' : 'locked'} />
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </>
  );
  const profile = (
    <Card flat pad={17} style={{ ...card, gap: 10, flexDirection: 'row', alignItems: 'center' }} testID="rail-profile">
      <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={52} frame={home.look?.frame} preset={home.look?.avatar} flag={home.look?.flag} outfit={home.equipment?.outfit} />
      <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
        <Txt f="bold" size={15} numberOfLines={1}>{home.learner.name}</Txt>
        {home.look?.title ? <TitleBadge title={home.look.title} /> : <Txt size={12} color={c.muc3}>Mở hòm báu để nhận khung và danh hiệu</Txt>}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Btn icon={User} label="Hồ sơ" tone="giay" size="sm" onPress={() => nav.go('ho-so', { c: null, s: null, v: null })} testID="open-profile" />
        <Btn icon={Shirt} label="Kho trang phục" tone="giay" size="sm" onPress={() => setSheet('wardrobe')} testID="open-wardrobe" />
      </View>
    </Card>
  );
  const levelCard = (
    <Card flat pad={17} style={{ ...card, gap: 10 }} testID="home-level">
      <Txt f="bold" size={15}>Cấp {level.level} · {level.title}</Txt>
      <Meter value={level.progress / 100} height={11} label={`Cấp ${level.level}, ${level.title}. ${num(hud.xp)} điểm kinh nghiệm`} />
      <Txt size={13} color={c.muc3}>{level.next_xp ? `${num(hud.xp)}/${num(level.next_xp)} kinh nghiệm` : 'Em đã đạt cấp cao nhất'}</Txt>
    </Card>
  );
  const questsCard = (
    <Card flat pad={17} style={{ ...card, gap: 5, backgroundColor: '#ffffff' }} testID="rail-quests">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Txt f="bold" size={16}>Nhiệm vụ hằng ngày</Txt>
        <Btn title="XEM TẤT CẢ" tone="ghost" size="sm" onPress={() => nav.go('nhiem-vu')} testID="rail-quests-open" />
      </View>
      {quests.data ? quests.data.daily.map((q, i) => <QuestRow key={q.id} q={q} last={i === quests.data!.daily.length - 1} />)
        : <Txt size={14} color={c.muc3}>{quests.error ? 'Chưa tải được nhiệm vụ.' : 'Đang tải nhiệm vụ…'}</Txt>}
    </Card>
  );
  const sheets = (
    <>
      {sheet === 'wardrobe' ? <WardrobeSheet session={session} name={session.user.full_name} uri={session.user.avatar_url} outfit={home.equipment?.outfit} onClose={() => setSheet(null)} onChanged={() => nav.refresh()} /> : null}
    </>
  );
  if (lead) {
    return (
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }} testID="saga-rail">
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 16 }}>
          {lead}
          {levelCard}
        </View>
        <View style={{ width: wide ? 400 : '100%' }}>{questsCard}</View>
        {sheets}
      </View>
    );
  }
  return (
    <View style={{ gap: 18, width: wide ? 340 : '100%' }} testID="saga-rail">
      {metrics}{profile}{levelCard}{questsCard}
      <Card flat pad={17} style={{ ...card, gap: 10 }} testID="rail-duel">
        <Txt f="bold" size={16}>{invites ? `${invites} bạn đang thách đấu em!` : 'Thách đấu bạn cùng lớp'}</Txt>
        <Btn title={invites ? 'Nhận lời' : 'Thách đấu'} icon={Swords} tone={invites ? 'son' : 'giay'} size="sm" onPress={() => nav.go('thach-dau')} testID="home-duel" style={{ alignSelf: 'flex-start' }} />
      </Card>
      {sheets}
    </View>
  );
};
