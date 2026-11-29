/**
 * Màn "Hồ sơ của em" theo bố cục và ngôn ngữ thẩm mỹ ấm áp của nhánh `fuctionlist` (nền giấy kem, thẻ đỏ son, thanh chỉ số gọn,
 * chuỗi 7 ngày hình tròn, tiến độ Cấp độ + bảng Cách kiếm, thang 5 bậc Khoa bảng, chọn Ảnh nhân vật / Danh hiệu / Cờ hiệu,
 * kèm bộ sưu tập Huy hiệu `/api/game/badges` và hộp Tài khoản & mật khẩu).
 * Toàn bộ dữ liệu và điều kiện đều tương thích 100% với Hành trình Đông A local (3 phần: 1258 · 1285 · 1287–1288).
 */
import React, { useCallback, useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import {
  Award, Check, ChevronLeft, Coins, Flame, KeyRound, Lock, LogOut, Store,
} from 'lucide-react-native';
import * as authApi from '@/api/authApi';
import * as game from '@/api/gameApi';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { ProfileSheet } from '@/components/profile';
import { iconOf, ruleText } from '@/components/portal/GameKit';
import { LoadState, num, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { AvatarPicker, EquippedGearRow, FlagMark, FramedAvatar, ProfileLook, TitleBadge } from '@/components/portal/SagaLook';
import { BADGE_ART, FRAME_ART } from '@/components/portal/StudentPackMedia';
import { Btn, Chip, Sheet, Spinner, Txt, useToast } from '@/components/ui';
import { RANKS, scholarRank } from '@/lib/scholar-rank';
import * as saga from '@/lib/saga-api';
import type { ProfileData, ProfilePatch } from '@/types/api';
import type { IconType } from '@/types/game';
import type { BadgeItem, StreakCalendar } from '@/types/gamification';
import type { SagaLook, Wardrobe } from '@/types/saga';

/** Bảng màu Thăng Long (giấy dó kem, đỏ son, vàng đồng) khớp bản mẫu Hồ sơ của em */
const T = {
  bg: '#F7EFE0',
  card: '#FFFBF2',
  card2: '#F1E8D6',
  line: '#E6D9C2',
  line2: '#D9C39B',
  ink: '#2A1D14',
  soft: '#4A3A2C',
  muted: '#6B5A4A',
  accent: '#A61E1E',
  onAccent: '#FFFFFF',
  hero: '#7E1616',
  onHero: '#FFF6E5',
  onHeroMuted: '#F3E3C8',
  gold: '#F2C66D',
  bronze: '#C9902A',
  goldInk: '#8A5A0B',
  goldSoft: '#FBF1DC',
  green: '#2E6B3A',
  greenSoft: '#E3EEDF',
} as const;

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const CAMPAIGN_NAMES: Record<number, string> = {
  1: 'Kháng chiến lần I (1258)',
  2: 'Kháng chiến lần II (1285)',
  3: 'Kháng chiến lần III (1287–1288)',
};
const EARN_ROWS: ReadonlyArray<{ text: string; xp: string; gold: string }> = [
  { text: 'Nhặt đủ thẻ Thám sử của chặng', xp: '+10', gold: '' },
  { text: 'Đạt Hội đồng quân sự (lần đầu)', xp: '+30', gold: '' },
  { text: 'Thắng trận Xuất trận (lần đầu)', xp: '+50', gold: '' },
  { text: 'Xong 1 chặng lần đầu', xp: '+100 trở lên', gold: '+30 trở lên' },
  { text: 'Mở hòm báu trên bản đồ', xp: '+15–60', gold: '+25–100' },
  { text: 'Nhiệm vụ hằng ngày & tuần', xp: 'theo nhiệm vụ', gold: '+5–50' },
];
const STREAK_MILESTONES: ReadonlyArray<{ days: number; label: string }> = [
  { days: 3, label: 'Khởi động đều tay' },
  { days: 7, label: 'Khung Lửa Đông A' },
  { days: 14, label: 'Bền bỉ hai tuần' },
  { days: 30, label: 'Cờ hiệu Ấn Đông A' },
];

type BadgeFilter = 'all' | 'earned' | 'locked';

const formatVnDate = (iso: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const dayWeekday = (day: string): string => WEEKDAY[new Date(`${day}T12:00:00Z`).getUTCDay()] ?? '';

const Eyebrow: React.FC<{ text: string; color?: string }> = ({ text, color = T.accent }) => (
  <Txt f="heavy" size={11} color={color} style={{ letterSpacing: 0.9 }}>{text.toUpperCase()}</Txt>
);

const Pill: React.FC<{ text: string; bg?: string; fg?: string; borderColor?: string; strong?: boolean; testID?: string }> = ({ text, bg = T.card2, fg = T.soft, borderColor, strong = false, testID }) => (
  <View testID={testID} style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, ...(borderColor ? { borderWidth: 1.5, borderColor } : {}) }}>
    <Txt f={strong ? 'heavy' : 'semibold'} size={12} color={fg}>{text}</Txt>
  </View>
);

const ThinBar: React.FC<{ value: number; color?: string; label: string }> = ({ value, color = T.bronze, label }) => {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={{ height: 8, borderRadius: 4, backgroundColor: T.line, overflow: 'hidden' }}>
      <View style={{ width: `${v * 100}%`, height: '100%', borderRadius: 4, backgroundColor: color }} />
    </View>
  );
};

const ProfileCard: React.FC<{ children: React.ReactNode; hero?: boolean; pad?: number; style?: StyleProp<ViewStyle>; testID?: string }> = ({ children, hero = false, pad = 14, style, testID }) => (
  <View
    testID={testID}
    style={[
      {
        borderRadius: 16,
        padding: pad,
        gap: 10,
        backgroundColor: hero ? T.hero : T.card,
        ...(hero ? { borderWidth: 1.5, borderColor: '#B83232' } : { borderWidth: 1.5, borderColor: T.line2 }),
        ...(Platform.OS === 'web'
          ? ({ boxShadow: hero ? '0 8px 22px rgba(72, 10, 10, 0.24)' : '0 4px 14px rgba(58, 34, 12, 0.11)' } as object)
          : {}),
      },
      style,
    ]}>
    {children}
  </View>
);

const StatTile: React.FC<{ value: string; label: string; color?: string }> = ({ value, label, color }) => (
  <View style={{ flex: 1, minWidth: 0, backgroundColor: T.card, borderWidth: 1, borderColor: T.line, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, minHeight: 50, gap: 1 }}>
    <Txt f="heavy" size={17} color={color ?? T.ink} numberOfLines={1}>{value}</Txt>
    <Txt size={11} color={T.muted} numberOfLines={1}>{label}</Txt>
  </View>
);

const ActionBtn: React.FC<{ title: string; icon: IconType; tone?: 'accent' | 'ghost' | 'muted'; onPress: () => void; testID?: string }> = ({ title, icon: Icon, tone = 'ghost', onPress, testID }) => {
  const look = tone === 'accent'
    ? { bg: T.accent, fg: T.onAccent, line: undefined }
    : tone === 'muted'
      ? { bg: T.card2, fg: T.muted, line: T.line }
      : { bg: 'transparent', fg: T.ink, line: T.line2 };
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 46, paddingHorizontal: 16, borderRadius: 14, backgroundColor: look.bg,
        borderWidth: look.line ? 1 : 0, borderColor: look.line,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        opacity: pressed ? 0.85 : 1, alignSelf: 'stretch',
      })}>
      <Icon size={18} color={look.fg} strokeWidth={2.2} />
      <Txt f="heavy" size={14} color={look.fg} numberOfLines={1}>{title}</Txt>
    </Pressable>
  );
};

const BadgeEmblem: React.FC<{ badge: BadgeItem; size?: number }> = ({ badge, size = 56 }) => {
  const art = BADGE_ART[badge.code];
  if (art) {
    return (
      <Image
        source={art}
        resizeMode="contain"
        style={{
          width: size,
          height: size,
          opacity: badge.earned ? 1 : 0.78,
          ...(Platform.OS === 'web' && !badge.earned ? ({ filter: 'grayscale(45%)' } as object) : {}),
        }}
      />
    );
  }
  const Icon = iconOf(badge.icon);
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: badge.earned ? badge.color : T.card2,
        borderWidth: 1.5, borderColor: badge.earned ? T.onHero : T.line2,
        alignItems: 'center', justifyContent: 'center',
      }}>
      <Icon size={Math.round(size * 0.5)} color={badge.earned ? '#ffffff' : T.muted} strokeWidth={2.2} />
    </View>
  );
};

export interface StudentProfileScreenProps {
  session: Session;
  nav: SagaNav;
  schoolName?: string | null;
  className?: string | null;
}

export const StudentProfileScreen: React.FC<StudentProfileScreenProps> = ({
  session, nav, schoolName, className,
}) => {
  const toast = useToast();
  const { width } = useWindowDimensions();
  const extraWide = width >= 1200;
  const wide = width >= 980;
  const phone = width < 900;

  const [busyLook, setBusyLook] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>('all');
  const [selectedBadge, setSelectedBadge] = useState<BadgeItem | null>(null);

  const lookSyncKey = `${nav.home?.look?.avatar ?? ''}|${nav.home?.look?.flag?.code ?? ''}|${nav.home?.look?.title?.code ?? ''}|${nav.home?.look?.frame?.code ?? ''}`;
  const wardrobe = useLoad<Wardrobe>(session, (t) => saga.wardrobe(t), [nav.home?.hud.xp, nav.home?.totals.done, lookSyncKey]);
  const profileData = useLoad<ProfileData>(
    session,
    (t) => authApi.getProfile(t),
    [session.user.avatar_url, session.user.full_name, session.user.profile_confirmed_at],
  );
  const badges = useLoad<BadgeItem[]>(session, (t) => game.gameBadges(t), [nav.home?.hud.xp, nav.home?.totals.done]);
  const streakCal = useLoad<StreakCalendar>(session, (t) => game.streakCalendar(t), [nav.home?.hud.xp]);

  const loadProfile = useCallback(() => authApi.getProfile(session.token), [session.token]);
  const saveProfile = useCallback((patch: ProfilePatch) => authApi.updateProfile(session.token, patch), [session.token]);
  const uploadAvatar = useCallback((img: { data: string }) => authApi.uploadAvatar(session.token, img), [session.token]);

  const home = nav.home;
  const w = wardrobe.data;
  const eq: SagaLook = w?.equipped ?? home?.look ?? { frame: null, title: null, avatar: null, flag: null };
  const rank = useMemo(() => scholarRank(home?.campaigns), [home]);
  const currentRank = RANKS[rank.level] ?? RANKS[0];

  const allBadges = useMemo(() => badges.data ?? [], [badges.data]);
  const earnedBadges = useMemo(() => allBadges.filter((b) => b.earned), [allBadges]);
  const shownBadges = useMemo(() => {
    const list = badgeFilter === 'earned' ? earnedBadges : badgeFilter === 'locked' ? allBadges.filter((b) => !b.earned) : allBadges;
    return [...list].sort((a, b) => Number(b.earned) - Number(a.earned));
  }, [allBadges, earnedBadges, badgeFilter]);

  const equipLook = (body: { frame?: string | null; avatar?: string | null; flag?: string | null; title?: string | null }, msg: string): void => {
    setBusyLook(true);
    saga.equipLook(session.token, body)
      .then((next) => { wardrobe.set(next); nav.refresh(); toast(msg); })
      .catch((e) => toast(errorMessage(e, 'Chưa đổi được trang bị.')))
      .finally(() => setBusyLook(false));
  };

  const head = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable
        testID="profile-back"
        accessibilityRole="button"
        accessibilityLabel="Quay lại"
        onPress={() => nav.back('bang-dieu-khien')}
        hitSlop={4}
        style={({ pressed }) => ({
          width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
          backgroundColor: T.card, borderWidth: 1, borderColor: T.line, opacity: pressed ? 0.8 : 1,
        })}>
        <ChevronLeft size={20} color={T.ink} strokeWidth={2.4} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Eyebrow text="Hồ sơ" />
        <Txt f="serifBold" size={19} color={T.ink} accessibilityRole="header" style={{ lineHeight: 24 }}>Hồ sơ của em</Txt>
      </View>
      {home ? (
        <View
          accessible
          accessibilityLabel={`Em có ${num(home.hud.gold)} vàng`}
          testID="gold-balance"
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 5,
            backgroundColor: T.goldSoft, borderWidth: 1, borderColor: T.line2,
            borderRadius: 999, paddingHorizontal: 10, minHeight: 34,
          }}>
          <Coins size={16} color={T.bronze} />
          <Txt f="heavy" size={14} color={T.goldInk}>{num(home.hud.gold)}</Txt>
        </View>
      ) : null}
    </View>
  );

  if (!home) {
    return (
      <View style={{ flex: 1, backgroundColor: 'transparent' }} testID="saga-profile">
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: phone ? 16 : 24, gap: 14, maxWidth: 1080, width: '100%', alignSelf: 'center' }}>
          {head}
          <LoadState loading error={null} onRetry={nav.refresh} />
        </ScrollView>
      </View>
    );
  }

  const lv = home.hud.level;
  const totalStars = home.campaigns.reduce((n, camp) => n + camp.stars, 0);
  const maxStars = home.campaigns.reduce((n, camp) => n + camp.max_stars, 0);
  const name = session.user.full_name;
  const streak = home.hud.streak;
  const last7 = (streakCal.data?.days ?? []).slice(-7);
  const longestStreak = Math.max(streak.longest, streak.current);
  const nextRank = RANKS[rank.level + 1] ?? null;
  const frames = w?.frames ?? [];
  const unlockedFrames = frames.filter((fr) => fr.unlocked);
  const flags = w?.flags ?? [];
  const unlockedFlags = flags.filter((fl) => fl.unlocked);
  const unlockedTitles = (w?.titles ?? []).filter((tl) => tl.unlocked);

  const hero = (
    <ProfileCard hero pad={18} testID="profile-hero">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <FramedAvatar
          name={name}
          uri={session.user.avatar_url}
          size={78}
          frame={eq.frame}
          preset={eq.avatar}
          flag={eq.flag}
          outfit={home.equipment?.outfit}
          testID="profile-avatar"
        />
        <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
          <Txt f="serifBold" size={22} color={T.onHero} style={{ lineHeight: 28 }}>{name}</Txt>
          <Txt f="semibold" size={13.5} color="#FFF4DC" numberOfLines={2}>
            {[className ?? home.learner.class_name, schoolName].filter(Boolean).join(' · ') || 'Học sinh Đông A'}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Pill text={`Khoa bảng: ${currentRank.name}`} bg="#FEF3C7" fg="#78290F" borderColor="#F59E0B" strong testID="profile-rank-pill" />
            {eq.title ? <TitleBadge title={eq.title} testID="profile-title" /> : null}
          </View>
        </View>
      </View>
      <EquippedGearRow equipment={home.equipment} onDark testID="profile-equipped-gear" />
    </ProfileCard>
  );

  const statRow = (
    <View style={{ flexDirection: 'row', gap: 8 }} testID="profile-stats">
      <StatTile value={`Cấp ${lv.level}`} label={lv.title || 'Cấp độ'} color={T.accent} />
      <StatTile value={num(home.hud.xp)} label="KN" />
      <StatTile value={num(home.hud.gold)} label="Vàng" color={T.goldInk} />
      <StatTile value={`${totalStars}/${maxStars}`} label="Sao" />
    </View>
  );

  const pData = profileData.data;
  const pUser = pData?.user ?? session.user;
  const infoCell = (label: string, value: string | null | undefined) => (
    <View key={label} style={{ gap: 2, flexGrow: 1, flexBasis: 145, minWidth: 0 }}>
      <Txt f="bold" size={12} color={T.muted}>{label}</Txt>
      <Txt size={14} color={T.ink} selectable>{value || 'Chưa có'}</Txt>
    </View>
  );
  const infoCard = (
    <ProfileCard testID="profile-info">
      <Eyebrow text="Thông tin cá nhân" />
      {profileData.loading && !pData ? <Spinner /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 10 }}>
          {infoCell('Tên đăng nhập', pUser.username)}
          {pUser.user_code ? infoCell('Mã người dùng', pUser.user_code) : null}
          {infoCell('Họ và tên', pUser.full_name)}
          {infoCell('Email', pUser.email)}
          {pData?.school ? infoCell('Trường', `${pData.school.name} (${pData.school.school_code})`) : schoolName ? infoCell('Trường', schoolName) : null}
          {pUser.grade ? infoCell('Khối', `Khối ${pUser.grade}`) : null}
          {pData?.classes.length ? infoCell('Lớp đã tham gia', pData.classes.map((k) => `${k.class_code} (${k.school_year})`).join(', ')) : (className ? infoCell('Lớp đã tham gia', className) : null)}
        </View>
      )}
    </ProfileCard>
  );

  const streakCard = (
    <ProfileCard testID="profile-streak">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Flame size={26} color={T.accent} fill={streak.current > 0 ? T.accent : 'transparent'} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt f="serifBold" size={20} color={T.ink} style={{ lineHeight: 25 }}>{streak.current} ngày liên tiếp</Txt>
          <Txt size={12.5} color={T.muted}>Kỷ lục {streak.longest} ngày · Lệnh bài giữ chuỗi {streak.freezes}/{streak.freeze_max}</Txt>
        </View>
      </View>
      {last7.length > 0 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 4 }} accessibilityLabel="Bảy ngày gần nhất" accessible>
          {last7.map((d) => {
            const on = d.reached;
            const today = d.today && !on;
            return (
              <View key={d.day} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
                <Txt f="heavy" size={11} color={d.today ? T.accent : T.muted}>{dayWeekday(d.day)}</Txt>
                <View
                  style={{
                    width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: on ? T.accent : 'transparent',
                    borderWidth: on ? 0 : 1.5,
                    borderColor: today ? T.accent : T.line2,
                    borderStyle: today ? 'dashed' : 'solid',
                  }}>
                  {on ? <Check size={16} color={T.onAccent} strokeWidth={3} /> : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : streakCal.loading ? <Spinner /> : null}
      <Txt size={12.5} color={T.soft} style={{ lineHeight: 18 }}>
        Mỗi ngày đạt {home.hud.daily.goal} KN để giữ chuỗi (xong một chặng mới +100 KN trở lên). Lỡ một ngày, Lệnh bài tự giữ chuỗi cho em.
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} testID="profile-milestones">
        {STREAK_MILESTONES.map((m) => {
          const reached = longestStreak >= m.days;
          return (
            <Pill
              key={m.days}
              text={`${reached ? '✓ ' : ''}${m.days} ngày · ${m.label}`}
              bg={reached ? T.greenSoft : T.card2}
              fg={reached ? T.green : T.muted}
              strong={reached}
            />
          );
        })}
      </View>
    </ProfileCard>
  );

  const levelCard = (
    <ProfileCard testID="profile-level">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <Txt f="heavy" size={15} color={T.ink}>Cấp {lv.level}{lv.title ? ` · ${lv.title}` : ''}</Txt>
        <Txt size={12.5} color={T.muted}>{lv.next_xp ? `${num(lv.xp)} / ${num(lv.next_xp)} KN` : 'Cấp cao nhất'}</Txt>
      </View>
      <ThinBar value={lv.progress / 100} color={T.accent} label={`Tiến độ lên cấp ${lv.level + 1}: ${lv.progress}%`} />
      {lv.next_xp ? (
        <Txt size={12.5} color={T.soft}>
          Còn {num(Math.max(0, lv.next_xp - lv.xp))} KN nữa lên cấp {lv.level + 1}{lv.next_title ? ` – ${lv.next_title}` : ''}.
        </Txt>
      ) : null}
      <Eyebrow text="Cách kiếm" color={T.muted} />
      <View style={{ borderRadius: 12, borderWidth: 1, borderColor: T.line, overflow: 'hidden' }} testID="profile-earn">
        <View style={{ flexDirection: 'row', backgroundColor: T.card2, paddingHorizontal: 10, paddingVertical: 7 }}>
          <Txt f="heavy" size={12} color={T.muted} style={{ flex: 1 }}>Việc làm</Txt>
          <Txt f="heavy" size={12} color={T.muted} style={{ width: 86, textAlign: 'right' }}>KN</Txt>
          <Txt f="heavy" size={12} color={T.muted} style={{ width: 78, textAlign: 'right' }}>Vàng</Txt>
        </View>
        {EARN_ROWS.map((r, i) => (
          <View key={r.text} style={{ flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: T.line, alignItems: 'center' }}>
            <Txt size={13} color={T.ink} style={{ flex: 1, paddingRight: 6 }}>{r.text}</Txt>
            <Txt f="heavy" size={12.5} color={T.accent} style={{ width: 86, textAlign: 'right' }}>{r.xp}</Txt>
            <Txt f="heavy" size={12.5} color={T.goldInk} style={{ width: 78, textAlign: 'right' }}>{r.gold || '–'}</Txt>
          </View>
        ))}
      </View>
      <Txt size={12} color={T.muted} style={{ lineHeight: 17 }}>
        KN chỉ để lên cấp. Vàng chỉ dùng ở Cửa hàng Đông A. Chơi lại một chặng không được thưởng lần hai.
      </Txt>
    </ProfileCard>
  );

  const badgesCard = (
    <ProfileCard testID="profile-badges">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Award size={16} color={T.accent} strokeWidth={2.4} />
          <Eyebrow text="Huy hiệu của em" />
        </View>
        {badges.data ? <Pill text={`${earnedBadges.length}/${allBadges.length} đã đạt`} bg={earnedBadges.length ? T.greenSoft : T.card2} fg={earnedBadges.length ? T.green : T.muted} strong={earnedBadges.length > 0} /> : null}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {([
          { k: 'all', label: `Tất cả (${allBadges.length})` },
          { k: 'earned', label: `Đã đạt (${earnedBadges.length})` },
          { k: 'locked', label: `Chưa mở (${Math.max(0, allBadges.length - earnedBadges.length)})` },
        ] as ReadonlyArray<{ k: BadgeFilter; label: string }>).map((tab) => {
          const on = badgeFilter === tab.k;
          return (
            <Pressable
              key={tab.k}
              onPress={() => setBadgeFilter(tab.k)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{
                minHeight: 32, paddingHorizontal: 10, borderRadius: 999, justifyContent: 'center',
                borderWidth: 1, borderColor: on ? T.accent : T.line, backgroundColor: on ? T.goldSoft : 'transparent',
              }}>
              <Txt f="heavy" size={12} color={on ? T.accent : T.muted}>{tab.label}</Txt>
            </Pressable>
          );
        })}
      </View>

      {!badges.data ? (
        <LoadState loading={badges.loading} error={badges.error} onRetry={badges.reload} />
      ) : shownBadges.length === 0 ? (
        <Txt size={12.5} color={T.muted} style={{ paddingVertical: 8 }}>
          {badgeFilter === 'earned' ? 'Em chưa mở huy hiệu nào. Hoàn thành chặng đầu tiên để nhận huy hiệu nhé!' : 'Không có huy hiệu nào trong mục này.'}
        </Txt>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {shownBadges.map((b) => (
            <Pressable
              key={b.id}
              testID={`badge-tile-${b.code}`}
              onPress={() => setSelectedBadge(b)}
              accessibilityRole="button"
              accessibilityLabel={`Huy hiệu ${b.name}, ${b.earned ? 'đã đạt' : 'chưa mở'}`}
              style={({ pressed }) => ({
                flexGrow: 1, flexBasis: extraWide ? 104 : 120, maxWidth: extraWide ? 150 : 180, minHeight: extraWide ? 106 : 112,
                padding: extraWide ? 8 : 10, borderRadius: 12, borderWidth: 1,
                borderColor: b.earned ? T.line2 : T.line,
                backgroundColor: b.earned ? '#ffffff' : T.card2,
                alignItems: 'center', justifyContent: 'space-between', gap: 5,
                opacity: pressed ? 0.85 : 1,
              })}>
              <View style={{ alignItems: 'center', justifyContent: 'center', minHeight: 58 }}>
                <BadgeEmblem badge={b} size={56} />
                {!b.earned ? (
                  <View style={{ position: 'absolute', right: -4, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: T.card, borderWidth: 1, borderColor: T.line2, alignItems: 'center', justifyContent: 'center' }}>
                    <Lock size={11} color={T.muted} />
                  </View>
                ) : null}
              </View>
              <Txt f="bold" size={12} center numberOfLines={2} color={b.earned ? T.ink : T.muted}>{b.name}</Txt>
              <Txt size={10.5} color={b.earned ? T.green : T.muted}>{b.earned ? 'Đã đạt' : b.scope === 'school' ? 'Trường trao' : 'Chưa mở'}</Txt>
            </Pressable>
          ))}
        </View>
      )}
    </ProfileCard>
  );

  const rankCard = (
    <ProfileCard testID="profile-khoa-bang">
      <Eyebrow text="Khoa bảng" />
      {RANKS.map((r, i) => {
        const got = i <= rank.level;
        const now = i === rank.level;
        return (
          <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} testID={`rank-${i}`}>
            <View
              style={{
                width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center',
                backgroundColor: now ? T.accent : got ? T.goldSoft : T.card2,
                borderWidth: got && !now ? 1 : 0, borderColor: T.line2,
              }}>
              {got && !now ? <Check size={15} color={T.goldInk} strokeWidth={3} /> : <Txt f="heavy" size={13} color={now ? T.onAccent : T.muted}>{i + 1}</Txt>}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt f="heavy" size={14} color={now ? T.accent : T.ink}>{r.name}</Txt>
              <Txt size={12} color={T.muted}>{r.need}</Txt>
            </View>
            {now ? <Pill text="Hiện tại" bg={T.goldSoft} fg={T.goldInk} strong /> : null}
          </View>
        );
      })}
      {rank.next && nextRank ? (
        <View style={{ gap: 5 }}>
          <ThinBar value={rank.next.total ? rank.next.done / rank.next.total : 0} label={`Tiến độ tới ${nextRank.name}`} />
          <Txt size={12.5} color={T.soft}>
            Còn {Math.max(0, rank.next.total - rank.next.done)} {rank.next.unit} nữa để đỗ {nextRank.name}.
          </Txt>
        </View>
      ) : (
        <Txt size={12.5} color={T.green} f="bold">Chúc mừng em đã đỗ Trạng nguyên cả ba phần!</Txt>
      )}
    </ProfileCard>
  );

  const lookCard = (
    <ProfileCard testID="profile-cosmetics">
      <Txt f="heavy" size={15} color={T.ink}>Ảnh nhân vật</Txt>
      {w ? (
        <AvatarPicker
          codes={w.avatars}
          value={w.equipped.avatar ?? null}
          name={name}
          uri={session.user.avatar_url}
          busy={busyLook}
          onPick={(avatar) => equipLook({ avatar }, 'Đã đổi ảnh đại diện')}
        />
      ) : wardrobe.error ? <Txt size={12} color={T.muted}>{wardrobe.error}</Txt> : <Spinner />}

      {w && frames.length > 0 ? (
        <View style={{ gap: 8, marginTop: 2 }}>
          <Txt f="heavy" size={15} color={T.ink}>Khung ảnh đại diện</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="profile-frames">
            <Pressable
              onPress={() => equipLook({ frame: null }, 'Đã bỏ khung ảnh')}
              disabled={busyLook || !w.equipped.frame}
              accessibilityRole="button"
              accessibilityState={{ selected: !w.equipped.frame }}
              testID="profile-frame-none"
              style={{
                minHeight: 38, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5,
                borderColor: !w.equipped.frame ? T.accent : T.line, justifyContent: 'center',
              }}>
              <Txt f="heavy" size={12.5} color={!w.equipped.frame ? T.accent : T.muted}>Không dùng</Txt>
            </Pressable>
            {frames.map((fr) => {
              const active = w.equipped.frame?.code === fr.code;
              const locked = !fr.unlocked;
              const fArt = FRAME_ART[fr.code];
              return (
                <Pressable
                  key={fr.code}
                  onPress={() => (locked ? nav.go('cua-hang') : equipLook({ frame: fr.code }, `Đã gắn ${fr.name}`))}
                  disabled={busyLook || active}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Khung ảnh ${fr.name}${locked ? ', chưa mở – bấm tới Cửa hàng' : ''}`}
                  testID={`profile-frame-${fr.code}`}
                  style={{
                    minHeight: 38, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5,
                    borderColor: active ? T.accent : T.line,
                    backgroundColor: active ? T.goldSoft : locked ? T.card2 : T.card,
                    opacity: locked ? 0.72 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                  }}>
                  {fArt ? <Image source={fArt} style={{ width: 22, height: 22 }} resizeMode="contain" /> : null}
                  <Txt f="heavy" size={12} color={active ? T.accent : locked ? T.muted : T.ink}>{fr.name}</Txt>
                  {locked ? <Lock size={11} color={T.muted} /> : null}
                </Pressable>
              );
            })}
          </View>
          <Txt size={12} color={T.muted}>
            Đã mở {unlockedFrames.length}/{frames.length} khung ảnh. Bấm khung đã mở để gắn ngay, hoặc bấm khung có khóa để đổi ở Cửa hàng.
          </Txt>
        </View>
      ) : null}

      {w ? (
        <View style={{ gap: 8, marginTop: 2 }}>
          <Txt f="heavy" size={15} color={T.ink}>Danh hiệu</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }} testID="profile-titles">
            <Pressable
              onPress={() => equipLook({ title: null }, 'Đã bỏ danh hiệu')}
              disabled={busyLook || !w.equipped.title}
              accessibilityRole="button"
              accessibilityState={{ selected: !w.equipped.title }}
              testID="profile-title-none"
              style={{
                minHeight: 36, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5,
                borderColor: !w.equipped.title ? T.accent : T.line, justifyContent: 'center',
              }}>
              <Txt f="heavy" size={12.5} color={!w.equipped.title ? T.accent : T.muted}>Không dùng</Txt>
            </Pressable>
            {w.titles.map((tl) => {
              const active = w.equipped.title?.code === tl.code;
              const locked = !tl.unlocked;
              return (
                <Pressable
                  key={tl.code}
                  onPress={() => (locked ? nav.go('cua-hang') : equipLook({ title: tl.code }, `Đã dùng danh hiệu ${tl.name}`))}
                  disabled={busyLook || active}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Danh hiệu ${tl.name}${locked ? ', chưa mở – bấm tới Cửa hàng' : ''}`}
                  testID={`profile-title-${tl.code}`}
                  style={{
                    minHeight: 36, paddingHorizontal: 6, borderRadius: 999, borderWidth: 1.5,
                    borderColor: active ? T.accent : locked ? T.line : 'transparent',
                    backgroundColor: locked ? T.card2 : 'transparent',
                    opacity: locked ? 0.72 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 4,
                  }}>
                  <TitleBadge title={tl} />
                  {locked ? <Lock size={11} color={T.muted} /> : null}
                </Pressable>
              );
            })}
          </View>
          <Txt size={12} color={T.muted}>
            Đã mở {unlockedTitles.length}/{w.titles.length} danh hiệu (gồm Người giữ làng, Đồng lòng giữ nước). Mở hòm báu hoặc đổi bằng vàng ở Cửa hàng.
          </Txt>
        </View>
      ) : null}

      {w && flags.length > 0 ? (
        <View style={{ gap: 8, marginTop: 2 }}>
          <Txt f="heavy" size={15} color={T.ink}>Cờ hiệu góc ảnh</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="profile-flags">
            <Pressable
              onPress={() => equipLook({ flag: null }, 'Đã bỏ cờ hiệu')}
              disabled={busyLook || !w.equipped.flag}
              accessibilityRole="button"
              accessibilityState={{ selected: !w.equipped.flag }}
              testID="profile-flag-none"
              style={{
                minHeight: 36, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5,
                borderColor: !w.equipped.flag ? T.accent : T.line, justifyContent: 'center',
              }}>
              <Txt f="heavy" size={12.5} color={!w.equipped.flag ? T.accent : T.muted}>Không dùng</Txt>
            </Pressable>
            {flags.map((fl) => {
              const active = w.equipped.flag?.code === fl.code;
              const locked = !fl.unlocked;
              return (
                <Pressable
                  key={fl.code}
                  onPress={() => (locked ? nav.go('cua-hang') : equipLook({ flag: fl.code }, `Đã gắn ${fl.name}`))}
                  disabled={busyLook || active}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Cờ hiệu ${fl.name}${locked ? ', chưa mở – bấm tới Cửa hàng' : ''}`}
                  testID={`profile-flag-${fl.code}`}
                  style={{
                    minHeight: 36, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5,
                    borderColor: active ? T.accent : T.line,
                    backgroundColor: active ? T.goldSoft : locked ? T.card2 : T.card,
                    opacity: locked ? 0.72 : 1,
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                  }}>
                  <FlagMark flag={fl} size={20} />
                  <Txt f="heavy" size={12} color={active ? T.accent : locked ? T.muted : T.ink}>{fl.name}</Txt>
                  {locked ? <Lock size={11} color={T.muted} /> : null}
                </Pressable>
              );
            })}
          </View>
          <Txt size={12} color={T.muted}>
            Đã mở {unlockedFlags.length}/{flags.length} cờ hiệu thành tích. Bấm cờ đã mở để gắn ngay, hoặc bấm cờ có khóa để đổi ở Cửa hàng.
          </Txt>
        </View>
      ) : null}
    </ProfileCard>
  );

  const actions = (
    <View style={{ gap: 8 }} testID="profile-actions">
      <ActionBtn title="Mở Cửa hàng & Kho đồ Đông A" icon={Store} tone="accent" onPress={() => nav.go('cua-hang')} testID="profile-shop" />
      <ActionBtn title="Tài khoản và mật khẩu" icon={KeyRound} tone="ghost" onPress={() => setAccountOpen(true)} testID="profile-account" />
      <ActionBtn title="Đăng xuất" icon={LogOut} tone="muted" onPress={() => session.logout()} testID="profile-logout" />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: 'transparent' }} testID="saga-profile">
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: phone ? 16 : 22,
          paddingBottom: 44,
          gap: 14,
          maxWidth: extraWide ? 1440 : 1080,
          width: '100%',
          alignSelf: 'center',
        }}>
        {head}
        {extraWide ? (
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
            <View style={{ flex: 1.25, gap: 14, minWidth: 0 }}>{hero}{statRow}{infoCard}{streakCard}{levelCard}</View>
            <View style={{ flex: 0.95, gap: 14, minWidth: 0 }}>{rankCard}{lookCard}{actions}</View>
            <View style={{ flex: 1, gap: 14, minWidth: 0 }}>{badgesCard}</View>
          </View>
        ) : wide ? (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', gap: 18, alignItems: 'flex-start' }}>
              <View style={{ flex: 1.35, gap: 14, minWidth: 0 }}>{hero}{statRow}{infoCard}{streakCard}{levelCard}</View>
              <View style={{ flex: 1, gap: 14, minWidth: 0 }}>{rankCard}{lookCard}{actions}</View>
            </View>
            {badgesCard}
          </View>
        ) : (
          <View style={{ gap: 14 }}>{hero}{statRow}{infoCard}{streakCard}{levelCard}{rankCard}{lookCard}{badgesCard}{actions}</View>
        )}
      </ScrollView>

      {accountOpen ? (
        <ProfileSheet
          onClose={() => setAccountOpen(false)}
          load={loadProfile}
          save={saveProfile}
          upload={uploadAvatar}
          onSaved={(u) => { session.updateUser(u); profileData.reload(); nav.refresh(); }}
          avatar={<FramedAvatar name={name} uri={session.user.avatar_url} size={56} frame={eq.frame} preset={eq.avatar} flag={eq.flag} outfit={home.equipment?.outfit} />}
          extra={<ProfileLook session={session} onChanged={() => { wardrobe.reload(); nav.refresh(); }} />}>
          <Btn title="Đổi mật khẩu" icon={KeyRound} tone="giay" onPress={() => { setAccountOpen(false); session.changePassword(); }} testID="account-password" />
          <Btn title="Đăng xuất" icon={LogOut} tone="giay" onPress={() => { setAccountOpen(false); session.logout(); }} testID="account-logout" />
        </ProfileSheet>
      ) : null}

      {selectedBadge ? (
        <Sheet
          open
          onClose={() => setSelectedBadge(null)}
          title={selectedBadge.name}
          subtitle={selectedBadge.earned ? `Đã đạt${selectedBadge.awarded_at ? ` ngày ${formatVnDate(selectedBadge.awarded_at)}` : ''}` : 'Huy hiệu chưa mở khóa'}
          footer={<Btn title="Đóng" tone="son" full onPress={() => setSelectedBadge(null)} testID="badge-detail-close" />}>
          <View style={{ alignItems: 'center', gap: 12 }} testID="badge-detail">
            <BadgeEmblem badge={selectedBadge} size={96} />
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Chip text={selectedBadge.earned ? 'Đã đạt' : 'Chưa mở'} bg={selectedBadge.earned ? T.greenSoft : T.card2} fg={selectedBadge.earned ? T.green : T.muted} />
              <Chip text={selectedBadge.scope === 'school' ? 'Huy hiệu nhà trường' : 'Huy hiệu hệ thống'} bg={T.goldSoft} fg={T.goldInk} />
            </View>
            {selectedBadge.description ? <Txt size={14} color={T.ink} center style={{ lineHeight: 21 }}>{selectedBadge.description}</Txt> : null}
            <View style={{ alignSelf: 'stretch', backgroundColor: T.bg, borderRadius: 12, borderWidth: 1, borderColor: T.line, padding: 12, gap: 4 }}>
              <Eyebrow text="Điều kiện đạt huy hiệu" color={T.muted} />
              <Txt f="semibold" size={14} color={T.ink}>{ruleText(selectedBadge.rule, CAMPAIGN_NAMES)}</Txt>
            </View>
          </View>
        </Sheet>
      ) : null}
    </View>
  );
};
