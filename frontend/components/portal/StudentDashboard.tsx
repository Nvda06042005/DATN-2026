/**
 * Màn "Bảng điều khiển" của học sinh: lời chào, hai chuỗi ngày (đăng nhập, học – 07/12/2026), vàng – điểm – số chặng, tiến độ ba cuộc kháng chiến, cấp độ, giải đấu tuần và nhiệm vụ hằng ngày (SagaRail).
 * 04/12/2026: bỏ khối "Lối tắt học tập nhanh" theo yêu cầu người dùng (các mục đã có ở thanh đầu trang và menu trái).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import { BookOpen, User } from 'lucide-react-native';
import type { Session } from '@/components/auth';
import { ChestOpening } from '@/components/portal/SagaChest';
import { LoadState, Meter, SagaPage, TONE, num, type SagaNav } from '@/components/portal/SagaKit';
import { EquippedGearRow, FramedAvatar, TitleBadge } from '@/components/portal/SagaLook';
import { ChestArt, SagaRail } from '@/components/portal/SagaRail';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { RANKS, scholarRank } from '@/components/portal/StudentHall';
import { AVATAR_ART, PRIMARY_3D_ICON, STAT_3D_ICON } from '@/components/portal/StudentPackMedia';
import { openSupport } from '@/components/portal/StudentQuestsShop';
import { Txt, useToast } from '@/components/ui';
import * as saga from '@/lib/saga-api';
import type { SagaHome, StreakChestInfo } from '@/types/saga';

export interface StudentDashboardProps {
  session: Session;
  nav: SagaNav;
  loading: boolean;
  error: string | null;
  onOpenCourses: () => void;
}

/** Thẻ Chuỗi đăng nhập có Rồng Sử Nhi chạy thanh năng lượng 0/7 → 7/7 ngày và tự động mở rương báu khi đủ 7 ngày; chuỗi vừa đứt mà còn nối được thì có lối Phục hồi */
const DragonStreakCard: React.FC<{
  current: number;
  longest: number;
  chest: StreakChestInfo;
  oneRow: boolean;
  repair: SagaHome['hud']['streak']['repair'];
  onRepair: () => void;
  onOpenChest: () => void;
}> = ({ current, longest, chest, oneRow, repair, onRepair, onOpenChest }) => {
  const toast = useToast();
  const [motion, setMotion] = useState(true);
  const charge = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((r) => setMotion(!r)).catch(() => undefined);
  }, []);

  const targetPct = Math.max(0, Math.min(100, (chest.days / 7) * 100));

  // Thanh năng lượng nạp từ từ lên mức ngày hiện tại (0/7 → 7/7)
  useEffect(() => {
    if (!motion) {
      charge.setValue(targetPct);
      return undefined;
    }
    charge.setValue(0);
    const anim = Animated.timing(charge, {
      toValue: targetPct,
      duration: 1050,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => anim.stop();
  }, [charge, motion, targetPct]);

  // Luồng sáng năng lượng lướt nhẹ + Rồng Sử Nhi nhún nhịp sống động
  useEffect(() => {
    if (!motion) return undefined;
    const flow = Animated.loop(
      Animated.timing(shimmer, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: false }),
    );
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
        Animated.timing(bob, { toValue: 0, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      ]),
    );
    flow.start();
    float.start();
    return () => { flow.stop(); float.stop(); };
  }, [bob, motion, shimmer]);

  const chestState: 'locked' | 'ready' | 'opened' = chest.ready ? 'ready' : chest.opened ? 'opened' : 'locked';
  const dragonArt = chest.ready || chest.opened ? AVATAR_ART['rong-con-vua'] : AVATAR_ART['rong-con-vui'];
  const leftDays = Math.max(0, 7 - chest.days);

  const handleChestPress = (): void => {
    if (chest.ready) {
      onOpenChest();
      return;
    }
    if (chest.opened) {
      toast('Em đã mở rương này rồi. Ngày mai em vào tiếp để nạp lượt mới nhé.');
      return;
    }
    toast(`Rồng Con đã nạp ${chest.days}/7. Em đăng nhập ${leftDays} ngày liên tiếp nữa là rương tự mở!`);
  };

  return (
    <BlockCard
      testID="dashboard-dragon-streak"
      pad={14}
      bg="#ffffff"
      color={chest.ready ? '#e6a825' : '#cfe5ef'}
      style={{ flexGrow: 1.25, flexShrink: 1, flexBasis: oneRow ? 275 : '100%', gap: 9, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Animated.View
          style={{
            width: 50, height: 50, borderRadius: 25,
            backgroundColor: chest.ready ? '#fef08a' : '#ffedd5',
            borderWidth: 2, borderColor: chest.ready ? '#d97706' : '#fb923c',
            alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [1.5, -2.5] }) }],
            ...(Platform.OS === 'web'
              ? ({ boxShadow: chest.ready ? '0 0 14px rgba(245, 158, 11, 0.55)' : '0 2px 8px rgba(234, 88, 12, 0.22)' } as object)
              : {}),
          }}>
          <Image source={dragonArt} style={{ width: 42, height: 42 }} resizeMode="contain" />
        </Animated.View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <Txt f="bold" size={13.5} color="#1f3328" numberOfLines={1}>Chuỗi đăng nhập</Txt>
            <View style={{ backgroundColor: '#fff4d3', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1.5, borderWidth: 1, borderColor: '#f5c26b' }}>
              <Txt f="heavy" size={10.5} color="#6b4a07">Kỷ lục {longest}</Txt>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Txt f="heavy" size={21} color={S.ink}>{current} ngày</Txt>
            <Txt f="bold" size={11.5} color={chest.ready ? '#b45309' : chest.opened ? '#15803d' : '#c2410c'}>
              · Năng lượng {chest.days}/7
            </Txt>
          </View>
        </View>
      </View>

      {/* Thanh năng lượng Rồng Sử Nhi chạy từ từ (7 vạch ngày) + Rương tự mở ở cuối thanh */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Năng lượng Rồng Sử Nhi: ${chest.days} trên 7 ngày`}
            accessibilityValue={{ min: 0, max: 7, now: chest.days }}
            testID="dragon-energy-bar"
            style={{
              height: 13, borderRadius: 999,
              backgroundColor: '#dceef5',
              borderWidth: 1.5, borderColor: chest.ready ? '#d97706' : '#a9cfe0',
              overflow: 'hidden', position: 'relative', justifyContent: 'center',
            }}>
            <Animated.View
              style={{
                height: '100%',
                borderRadius: 999,
                overflow: 'hidden',
                width: charge.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
                ...(Platform.OS === 'web'
                  ? ({ backgroundImage: chest.opened ? 'linear-gradient(90deg, #16a34a, #4ade80)' : 'linear-gradient(90deg, #ea580c, #f59e0b, #fde047)' } as object)
                  : { backgroundColor: chest.opened ? '#16a34a' : '#f59e0b' }),
              }}>
              {chest.days > 0 && motion ? (
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: 'absolute', top: 0, bottom: 0, width: 32,
                    backgroundColor: 'rgba(255,255,255,0.48)',
                    transform: [{ skewX: '-22deg' }],
                    left: shimmer.interpolate({ inputRange: [0, 1], outputRange: ['-35%', '125%'] }),
                  }}
                />
              ) : null}
            </Animated.View>
            {/* 6 vạch chia đều 7 ngày nạp năng lượng */}
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <View
                key={slot}
                pointerEvents="none"
                style={{
                  position: 'absolute', top: 0, bottom: 0,
                  left: `${(slot / 7) * 100}%`, width: 1.5,
                  backgroundColor: 'rgba(28, 93, 122, 0.24)',
                }}
              />
            ))}
          </View>
          <Txt f={chest.ready || chest.opened ? 'bold' : 'semibold'} size={11} color={chest.ready ? '#b45309' : chest.opened ? '#15803d' : S.muted} numberOfLines={1}>
            {chest.ready
              ? 'Đủ 7/7 ngày — Rương đang tự động mở!'
              : chest.opened
                ? `Đã mở rương chu kỳ ${chest.cycle} ✓`
                : `Còn ${leftDays} ngày tự động mở rương`}
          </Txt>
        </View>
        <Pressable
          testID="streak-chest-trigger"
          accessibilityRole="button"
          accessibilityLabel={chest.ready ? 'Mở rương Rồng Sử Nhi 7 ngày' : `Rương chuỗi 7 ngày (${chest.days}/7)`}
          onPress={handleChestPress}
          style={({ pressed }) => ({
            padding: 2,
            transform: [{ scale: pressed ? 0.92 : chest.ready ? 1.08 : 1 }],
          })}>
          <ChestArt size={38} state={chestState} />
        </Pressable>
      </View>
      {repair ? (
        <Pressable onPress={onRepair} accessibilityRole="button" accessibilityLabel={`Em quên ${repair.gap} ngày, mở Cửa hàng để phục hồi chuỗi ${repair.lost} ngày`} testID="dashboard-streak-repair"
          style={({ pressed }) => ({ minHeight: 44, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: '#fff4d3', opacity: pressed ? 0.8 : 1 })}>
          <Txt f="bold" size={13} color={S.goldInk} center>Em quên {repair.gap} ngày · Phục hồi chuỗi {repair.lost} ngày</Txt>
        </Pressable>
      ) : null}
    </BlockCard>
  );
};

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  session, nav, loading, error, onOpenCourses,
}) => {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const compact = width < 640;
  const oneRow = width >= 1200; // đủ chỗ cho cả 5 thẻ chỉ số trên một hàng
  const home = nav.home;
  const rank = useMemo(() => scholarRank(home?.campaigns), [home]);
  const currentRank = RANKS[rank.level] ?? RANKS[0];
  const [streakChestModal, setStreakChestModal] = useState<StreakChestInfo | null>(null);
  const autoOpenedKey = useRef<string | null>(null);

  const streakChest: StreakChestInfo = useMemo(() => {
    if (home?.streak_chest) return home.streak_chest;
    const cur = Math.max(0, home?.hud.streak.current ?? 0);
    const days = cur >= 7 ? 7 : cur;
    return {
      key: 'streak1',
      cycle: 1,
      days,
      target: 7,
      percent: Math.round((days / 7) * 100),
      ready: false,
      opened: false,
      total_opened: 0,
      max_gold: 100,
      odds: [],
    };
  }, [home]);

  // Đủ 7 ngày năng lượng: chờ thanh nạp chạy đầy 7/7 rồi tự động bật màn mở rương
  useEffect(() => {
    if (!streakChest.ready || autoOpenedKey.current === streakChest.key) return undefined;
    autoOpenedKey.current = streakChest.key;
    const timer = setTimeout(() => { setStreakChestModal(streakChest); }, 1150);
    return () => clearTimeout(timer);
  }, [streakChest]);

  if (!home) {
    return (
      <SagaPage testID="student-dashboard" max={1420}>
        <LoadState loading={loading} error={error} onRetry={nav.refresh} />
      </SagaPage>
    );
  }

  const totalStars = home.campaigns.reduce((n, c) => n + c.stars, 0);
  const maxStars = home.campaigns.reduce((n, c) => n + c.max_stars, 0);

  const { study } = home.hud;
  const metrics: ReadonlyArray<{ label: string; value: string; sub: string; icon3d: ImageSourcePropType; bg: string }> = [
    { label: 'Chuỗi ngày học', value: `${study.current} ngày`, sub: study.today ? 'Hôm nay em đã học' : 'Hôm nay em chưa học', icon3d: PRIMARY_3D_ICON['khoa-hoc'], bg: S.greenSoft },
    { label: 'Vàng tích lũy', value: num(home.hud.gold), sub: 'Nhận khi xong chặng', icon3d: STAT_3D_ICON.gold, bg: S.goldSoft },
    { label: 'Điểm kinh nghiệm', value: `${num(home.hud.xp)} XP`, sub: `Cấp ${home.hud.level.level} · ${home.hud.level.title}`, icon3d: STAT_3D_ICON.xp, bg: S.mint },
    { label: 'Tiến độ hành trình', value: `${home.totals.done}/${home.totals.stages} chặng`, sub: `${totalStars}/${maxStars} sao đạt được`, icon3d: STAT_3D_ICON.flag, bg: S.greenSoft },
  ];

  return (
    <SagaPage testID="student-dashboard" max={1420}>
      {/* Khối chào mừng & nút vào học nhanh */}
      <BlockCard pad={compact ? 18 : 24} bg="#ffffff" color="#f3c552" style={{ gap: 16 }}>
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, minWidth: 0 }}>
            <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={compact ? 54 : 66} frame={home.look?.frame} preset={home.look?.avatar} flag={home.look?.flag} outfit={home.equipment?.outfit} />
            <View style={{ flex: 1, gap: 7, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <View style={{ backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1.5, borderColor: '#B45309' }}>
                  <Txt f="heavy" size={12} color="#6b4a07">Danh hiệu: {currentRank.name}</Txt>
                </View>
                {home.look?.title ? <TitleBadge title={home.look.title} /> : null}
              </View>
              <Txt f="heavy" size={compact ? 22 : 28} color={S.ink} accessibilityRole="header">
                Xin chào, {home.learner.name}!
              </Txt>
              <EquippedGearRow equipment={home.equipment} testID="dashboard-equipped-gear" />
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <GameButton title="Hồ sơ" icon={User} tone="paper" onPress={() => nav.go('ho-so')} testID="dashboard-open-profile" />
            <GameButton title="Khóa học" icon={BookOpen} tone="red" onPress={onOpenCourses} testID="dashboard-open-courses" />
          </View>
        </View>
      </BlockCard>

      {/* 5 thẻ chỉ số: thẻ 1 là chuỗi đăng nhập (Rồng Sử Nhi nạp năng lượng 7 ngày tự mở rương), thẻ 2 là chuỗi ngày học */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }} testID="dashboard-metrics">
        <DragonStreakCard
          current={home.hud.streak.current}
          longest={home.hud.streak.longest}
          chest={streakChest}
          oneRow={oneRow}
          repair={home.hud.streak.repair}
          onRepair={() => openSupport(nav)}
          onOpenChest={() => setStreakChestModal(streakChest)}
        />
        {metrics.map(({ label, value, sub, icon3d, bg }) => (
          <BlockCard key={label} pad={16} bg="#ffffff" style={{ flexGrow: 1, flexShrink: 1, flexBasis: width >= 920 ? 200 : '44%', gap: 8, justifyContent: 'center' }} testID={label === 'Chuỗi ngày học' ? 'dashboard-study-streak' : undefined}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
                <Image
                  source={icon3d}
                  style={[
                    { width: 36, height: 36 },
                    Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 2px 4px rgba(45, 22, 5, 0.25))' } as object) : null,
                  ]}
                  resizeMode="contain"
                />
              </View>
              <Txt f="bold" size={14} color="#1f3328" style={{ flex: 1 }}>{label}</Txt>
            </View>
            <Txt f="heavy" size={22} color={S.ink}>{value}</Txt>
            <Txt size={12.5} color={S.muted} numberOfLines={1}>{sub}</Txt>
          </BlockCard>
        ))}
      </View>

      <SagaRail session={session} nav={nav} wide={wide} lead={
          <BlockCard pad={compact ? 16 : 20} style={{ gap: 14 }} testID="dashboard-campaigns">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <View style={{ gap: 2 }}>
                <Txt f="heavy" size={18} color={S.ink}>Tiến độ ba cuộc kháng chiến</Txt>
              </View>
              <Pressable accessibilityRole="button" onPress={onOpenCourses} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: S.mint }}>
                <Txt f="heavy" size={12.5} color={S.deep}>Xem lớp học →</Txt>
              </Pressable>
            </View>
            <View style={{ gap: 12 }}>
              {home.campaigns.map((camp) => {
                const tone = TONE[camp.campaign_no] ?? TONE[1];
                return (
                  <View key={camp.campaign_no} style={{ padding: 14, borderRadius: 16, backgroundColor: S.canvas, borderWidth: 1.5, borderColor: S.line, gap: 8 }}>
                    {/* điện thoại: số chặng xuống dòng riêng để tên cuộc kháng chiến hiện đủ */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 4 }}>
                      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 230, gap: 2 }}>
                        <Txt f="heavy" size={11.5} color={tone.text} style={{ letterSpacing: 0.8 }}>PHẦN {camp.campaign_no} · {tone.years}</Txt>
                        <Txt f="heavy" size={15} color={S.ink}>{camp.title}</Txt>
                      </View>
                      <Txt f="heavy" size={13} color={tone.text}>{camp.done}/{camp.stages} chặng · {camp.stars}/{camp.max_stars} ★</Txt>
                    </View>
                    <Meter value={camp.stages > 0 ? camp.done / camp.stages : 0} color={tone.main} label={`Tiến độ ${camp.title}`} />
                  </View>
                );
              })}
            </View>
          </BlockCard>

      } />
      {streakChestModal ? (
        <ChestOpening
          session={session}
          chest={{
            key: streakChestModal.key,
            kind: 'streak',
            after: 7,
            state: 'ready',
            max_gold: streakChestModal.max_gold,
            odds: streakChestModal.odds,
          }}
          look={home.look}
          autoStart
          open={() => saga.openChest(session.token, streakChestModal.key)}
          onClose={(opened) => { setStreakChestModal(null); if (opened) nav.refresh(); }}
        />
      ) : null}
    </SagaPage>
  );
};
