/**
 * Màn "Hồ sơ" (trước 06/12/2026 tên "Hồ sơ của em"), xếp gọn lại ngày 04/12/2026 theo yêu cầu người dùng: thẻ của em và chỉ số, chuỗi ngày học, đường tới Trạng nguyên, huy hiệu.
 * Đổi ảnh nhân vật, khung, cờ hiệu, danh hiệu nằm trong hộp "Đổi ảnh đại diện" (chỉ hiện món em đã mở, món còn khóa xem ở Cửa hàng);
 * tên đăng nhập, mã, email, lớp, mật khẩu nằm trong hộp "Tài khoản".
 */
import React, { useCallback, useState } from 'react';
import { Image, Platform, Pressable, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { Flame, KeyRound, LogOut, Shirt, User } from 'lucide-react-native';
import * as authApi from '@/api/authApi';
import * as game from '@/api/gameApi';
import type { Session } from '@/components/auth';
import { ProfileSheet } from '@/components/profile';
import { iconOf, ruleText } from '@/components/portal/GameKit';
import { HALL_ART } from '@/components/portal/HallMedia';
import { LoadState, Meter, SagaPage, num, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { FramedAvatar, ProfileLook, TitleBadge } from '@/components/portal/SagaLook';
import { StreakWeek } from '@/components/portal/SagaRail';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { BADGE_ART, STAT_3D_ICON } from '@/components/portal/StudentPackMedia';
import { Btn, Sheet, Txt } from '@/components/ui';
import { RANKS, scholarRank } from '@/lib/scholar-rank';
import type { ProfilePatch } from '@/types/api';
import type { BadgeItem, StreakCalendar } from '@/types/gamification';

const CAMPAIGN_NAMES: Record<number, string> = { 1: 'Kháng chiến lần I (1258)', 2: 'Kháng chiến lần II (1285)', 3: 'Kháng chiến lần III (1287–1288)' };
/** Năm nhân vật ứng với năm bậc trong RANKS (cùng hình với bản đồ chiến dịch) */
const RANK_ART: readonly ImageSourcePropType[] = [HALL_ART.chibiHocTroNam, HALL_ART.chibiThaiHocNu, HALL_ART.chibiThamHoaNu, HALL_ART.chibiBangNhanNam, HALL_ART.chibiTrangNguyenNu];
const BADGES_SHOWN = 8;
const gray = (on: boolean): object => (Platform.OS === 'web' && on ? { filter: 'grayscale(1)' } : {});

const BadgeEmblem: React.FC<{ badge: BadgeItem; size: number }> = ({ badge, size }) => {
  const art = BADGE_ART[badge.code];
  if (art) return <Image source={art} resizeMode="contain" style={[{ width: size, height: size, opacity: badge.earned ? 1 : 0.5 }, gray(!badge.earned)]} />;
  const Icon = iconOf(badge.icon);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: badge.earned ? badge.color : S.paper2, alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={Math.round(size * 0.5)} color={badge.earned ? '#ffffff' : S.muted} strokeWidth={2.2} />
    </View>
  );
};

export const StudentProfileScreen: React.FC<{ session: Session; nav: SagaNav; schoolName?: string | null; className?: string | null }> = ({ session, nav, schoolName, className }) => {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const [open, setOpen] = useState<'account' | 'look' | null>(null);
  const [allBadges, setAllBadges] = useState(false);
  const [badge, setBadge] = useState<BadgeItem | null>(null);
  const home = nav.home;
  const badges = useLoad<BadgeItem[]>(session, (t) => game.gameBadges(t), [home?.hud.xp, home?.totals.done]);
  const streakCal = useLoad<StreakCalendar>(session, (t) => game.streakCalendar(t), [home?.hud.xp]);
  const loadProfile = useCallback(() => authApi.getProfile(session.token), [session.token]);
  const saveProfile = useCallback((patch: ProfilePatch) => authApi.updateProfile(session.token, patch), [session.token]);
  const uploadAvatar = useCallback((img: { data: string }) => authApi.uploadAvatar(session.token, img), [session.token]);
  if (!home) return <SagaPage testID="saga-profile"><LoadState loading error={null} onRetry={nav.refresh} /></SagaPage>;

  const name = session.user.full_name;
  const { level: lv, streak } = home.hud;
  const rank = scholarRank(home.campaigns);
  const chest = home.streak_chest;
  const sorted = [...(badges.data ?? [])].sort((a, b) => Number(b.earned) - Number(a.earned));
  const face = (size: number): React.ReactElement => (
    <FramedAvatar name={name} uri={session.user.avatar_url} size={size} frame={home.look?.frame} preset={home.look?.avatar} flag={home.look?.flag} outfit={home.equipment?.outfit} testID="profile-avatar" />
  );
  const stats: ReadonlyArray<[ImageSourcePropType, string, string]> = [
    [STAT_3D_ICON.xp, num(home.hud.xp), 'điểm'],
    [STAT_3D_ICON.gold, num(home.hud.gold), 'vàng'],
    [STAT_3D_ICON.star, `${home.campaigns.reduce((n, x) => n + x.stars, 0)}/${home.campaigns.reduce((n, x) => n + x.max_stars, 0)}`, 'sao'],
    [STAT_3D_ICON.flag, `${home.totals.done}/${home.totals.stages}`, 'chặng'],
  ];

  return (
    <SagaPage testID="saga-profile" max={1180}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <Txt f="heavy" size={26} color="#1f3328" accessibilityRole="header">Hồ sơ</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }} testID="profile-actions">
          <Btn title="Tài khoản" icon={User} tone="giay" onPress={() => setOpen('account')} testID="profile-account" />
          <Btn title="Đăng xuất" icon={LogOut} tone="giay" onPress={() => session.logout()} testID="profile-logout" />
        </View>
      </View>

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 16 }}>
          <BlockCard pad={20} bg="#b8261b" color="#8a1b12" style={{ gap: 16 }} testID="profile-hero">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              {face(84)}
              <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                <Txt f="heavy" size={22} color="#ffffff" numberOfLines={2}>{name}</Txt>
                <Txt f="semibold" size={14} color="#fff4d3" numberOfLines={2}>{[className ?? home.learner.class_name, schoolName].filter(Boolean).join(' · ')}</Txt>
                {home.look?.title ? <TitleBadge title={home.look.title} testID="profile-title" /> : null}
              </View>
            </View>
            <View style={{ gap: 7 }} testID="profile-level">
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <Txt f="heavy" size={15} color="#ffffff">Cấp {lv.level} · {lv.title}</Txt>
                {lv.next_xp ? <Txt f="semibold" size={13.5} color="#fff4d3">Còn {num(lv.next_xp - lv.xp)} điểm lên cấp {lv.level + 1}</Txt> : null}
              </View>
              <Meter value={lv.progress / 100} height={11} color={S.gold} label={`Tiến độ lên cấp tiếp theo: ${lv.progress}%`} />
            </View>
            <GameButton title="Đổi ảnh đại diện" icon={Shirt} tone="gold" size="sm" onPress={() => setOpen('look')} testID="profile-look-open" />
          </BlockCard>

          <View style={{ flexDirection: 'row', gap: 8 }} testID="profile-stats">
            {stats.map(([icon, value, label]) => (
              <BlockCard key={label} pad={8} style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
                <Image source={icon} style={{ width: 28, height: 28 }} resizeMode="contain" />
                <Txt f="heavy" size={17} numberOfLines={1}>{value}</Txt>
                <Txt size={12.5} color={S.muted}>{label}</Txt>
              </BlockCard>
            ))}
          </View>

          <BlockCard pad={16} style={{ gap: 12 }} testID="profile-streak">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Flame size={26} color="#ea580c" fill={streak.current ? '#ea580c' : 'transparent'} />
              <Txt f="heavy" size={19} style={{ flex: 1 }}>{streak.current} ngày liên tiếp</Txt>
              <Txt f="bold" size={13.5} color={S.muted}>Kỷ lục {Math.max(streak.longest, streak.current)}</Txt>
            </View>
            {streakCal.data ? <StreakWeek days={streakCal.data.days} /> : null}
            {chest?.ready ? <GameButton title="Mở hòm báu 7 ngày" tone="gold" size="sm" onPress={() => nav.go('bang-dieu-khien')} testID="profile-chest" />
              : chest ? <Txt f="semibold" size={14} color={S.muted}>Còn {7 - (chest.days % 7)} ngày nữa là có hòm báu.</Txt> : null}
          </BlockCard>
        </View>

        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 16 }}>
          <BlockCard pad={16} style={{ gap: 12 }} testID="profile-ranks">
            <Txt f="heavy" size={18} accessibilityRole="header">Đường tới Trạng nguyên</Txt>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {RANKS.map((r, i) => {
                const now = i === rank.level;
                return (
                  <View key={r.key} accessible accessibilityLabel={`${r.name}: ${now ? 'em đang ở đây' : i < rank.level ? 'đã đạt' : `chưa đạt, ${r.need}`}`} testID={`rank-${i}`}
                    style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 14, borderWidth: 2, borderColor: now ? S.red : 'transparent', backgroundColor: now ? '#fff4d3' : 'transparent' }}>
                    <Image source={RANK_ART[i]} resizeMode="contain" style={[{ width: '86%', height: 76, opacity: i > rank.level ? 0.42 : 1 }, gray(i > rank.level)]} />
                    <Txt f={now ? 'heavy' : 'bold'} size={12} color={now ? S.red : S.ink} center>{r.name}</Txt>
                  </View>
                );
              })}
            </View>
            {rank.next ? (
              <View style={{ gap: 6 }}>
                <Meter value={rank.next.total ? rank.next.done / rank.next.total : 0} height={10} color={S.red} label={`Tiến độ tới bậc ${RANKS[rank.level + 1].name}`} />
                <Txt f="semibold" size={14} color={S.muted}>Còn {rank.next.total - rank.next.done} {rank.next.unit} nữa là em lên {RANKS[rank.level + 1].name}.</Txt>
              </View>
            ) : null}
          </BlockCard>

          <BlockCard pad={16} style={{ gap: 12 }} testID="profile-badges">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Txt f="heavy" size={18} accessibilityRole="header">Huy hiệu</Txt>
              {badges.data ? <Txt f="heavy" size={14} color={S.muted}>{sorted.filter((b) => b.earned).length}/{sorted.length}</Txt> : null}
            </View>
            {!badges.data ? <LoadState loading={badges.loading} error={badges.error} onRetry={badges.reload} /> : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
                {(allBadges ? sorted : sorted.slice(0, BADGES_SHOWN)).map((b) => (
                  <Pressable key={b.id} testID={`badge-tile-${b.code}`} onPress={() => setBadge(b)} accessibilityRole="button" accessibilityLabel={`Huy hiệu ${b.name}, ${b.earned ? 'đã đạt' : 'chưa đạt'}`}
                    style={({ pressed }) => ({ width: '25%', paddingHorizontal: 3, alignItems: 'center', gap: 4, opacity: pressed ? 0.7 : 1 })}>
                    <BadgeEmblem badge={b} size={54} />
                    <Txt f="bold" size={12} center numberOfLines={2} color={b.earned ? S.ink : S.muted}>{b.name}</Txt>
                  </Pressable>
                ))}
              </View>
            )}
            {sorted.length > BADGES_SHOWN ? <Btn title={allBadges ? 'Thu gọn' : 'Xem tất cả'} tone="giay" size="sm" onPress={() => setAllBadges((v) => !v)} style={{ alignSelf: 'center' }} testID="profile-badges-all" /> : null}
          </BlockCard>
        </View>
      </View>

      {open === 'look' ? (
        <Sheet open onClose={() => setOpen(null)} title="Đổi ảnh đại diện" footer={<Btn title="Xong" tone="son" full onPress={() => setOpen(null)} testID="profile-look-close" />}>
          <ProfileLook session={session} onChanged={nav.refresh} />
        </Sheet>
      ) : null}
      {open === 'account' ? (
        <ProfileSheet onClose={() => setOpen(null)} load={loadProfile} save={saveProfile} upload={uploadAvatar} onSaved={(u) => { session.updateUser(u); nav.refresh(); }} avatar={face(56)}>
          <Btn title="Đổi mật khẩu" icon={KeyRound} tone="giay" onPress={() => { setOpen(null); session.changePassword(); }} testID="account-password" />
        </ProfileSheet>
      ) : null}
      {badge ? (
        <Sheet open onClose={() => setBadge(null)} title={badge.name} subtitle={badge.earned ? 'Em đã đạt huy hiệu này' : 'Em chưa đạt huy hiệu này'} footer={<Btn title="Đóng" tone="son" full onPress={() => setBadge(null)} testID="badge-detail-close" />}>
          <View style={{ alignItems: 'center', gap: 12 }} testID="badge-detail">
            <BadgeEmblem badge={badge} size={96} />
            <Txt f="bold" size={15} center>{ruleText(badge.rule, CAMPAIGN_NAMES)}</Txt>
          </View>
        </Sheet>
      ) : null}
    </SagaPage>
  );
};
