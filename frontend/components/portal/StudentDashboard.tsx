/**
 * Màn "Bảng điều khiển" của học sinh: tổng quan thành tích (chuỗi ngày, vàng, điểm kinh nghiệm, tiến độ 3 chiến dịch),
 * lối tắt nhanh vào Khóa học của tôi / Ôn tập / Kỳ thi / Nhập vai / Hỏi Tiểu Tướng / Tin nhắn / Trợ giúp,
 * cột nhiệm vụ & giải đấu tuần (SagaRail) và thang 5 bậc danh hiệu Khoa bảng (RankLadder).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import {
  BookOpen, CircleQuestionMark, ClipboardCheck, LifeBuoy, Mail, Sparkles, Store, Target, Trophy, User,
} from 'lucide-react-native';
import type { Session } from '@/components/auth';
import { ChestOpening } from '@/components/portal/SagaChest';
import { LoadState, Meter, SagaPage, TONE, num, type SagaNav, type SagaTab } from '@/components/portal/SagaKit';
import { EquippedGearRow, FramedAvatar, TitleBadge } from '@/components/portal/SagaLook';
import { ChestArt, SagaRail } from '@/components/portal/SagaRail';
import { BlockCard, GameButton, IconBadge, STUDENT as S } from '@/components/portal/StudentDesign';
import { RANKS, scholarRank } from '@/components/portal/StudentHall';
import { AVATAR_ART, NAV_3D_ICON, PRIMARY_3D_ICON, STAT_3D_ICON } from '@/components/portal/StudentPackMedia';
import { Txt, useToast } from '@/components/ui';
import * as saga from '@/lib/saga-api';
import type { IconType } from '@/types/game';
import type { StreakChestInfo } from '@/types/saga';

export interface DashboardClass {
  id: number;
  name: string;
  is_active: boolean;
}

export interface StudentDashboardProps {
  session: Session;
  nav: SagaNav;
  loading: boolean;
  error: string | null;
  classes: ReadonlyArray<DashboardClass>;
  unreadInbox: number;
  gated: boolean;
  onOpenCourses: () => void;
  onJumpTab: (tab: SagaTab) => void;
}

/** Thẻ Chuỗi ngày học có Rồng Sử Nhi chạy thanh năng lượng 0/7 → 7/7 ngày và tự động mở rương báu khi đủ 7 ngày */
const DragonStreakCard: React.FC<{
  current: number;
  longest: number;
  chest: StreakChestInfo;
  compact: boolean;
  onOpenChest: () => void;
}> = ({ current, longest, chest, compact, onOpenChest }) => {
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
      toast(`Em đã mở Rương Rồng Sử Nhi chu kỳ ${chest.cycle} rồi! Học tiếp ngày mai để nạp chu kỳ mới nhé.`);
      return;
    }
    toast(`Rồng Sử Nhi đã nạp ${chest.days}/7 năng lượng. Còn ${leftDays} ngày học liên tiếp nữa rương sẽ tự động mở!`);
  };

  return (
    <BlockCard
      testID="dashboard-dragon-streak"
      pad={14}
      bg="#fffdf6"
      color={chest.ready ? '#e6a825' : '#ebd4aa'}
      style={{ flexGrow: 1.25, flexShrink: 1, flexBasis: compact ? 220 : 275, gap: 9, justifyContent: 'space-between' }}>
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
            <Txt f="bold" size={13.5} color="#4A3525" numberOfLines={1}>Chuỗi ngày học</Txt>
            <View style={{ backgroundColor: '#fef3c7', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 1.5, borderWidth: 1, borderColor: '#f5c26b' }}>
              <Txt f="heavy" size={10.5} color="#92400e">Kỷ lục {longest}</Txt>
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
              backgroundColor: '#f3e3c8',
              borderWidth: 1.5, borderColor: chest.ready ? '#d97706' : '#e2c28d',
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
                  backgroundColor: 'rgba(122, 74, 24, 0.24)',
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
    </BlockCard>
  );
};

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  session, nav, loading, error, classes, unreadInbox, gated, onOpenCourses, onJumpTab,
}) => {
  const { width } = useWindowDimensions();
  const wide = width >= 980;
  const compact = width < 640;
  const home = nav.home;
  const activeClasses = useMemo(() => classes.filter((k) => k.is_active), [classes]);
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

  const metrics: ReadonlyArray<{ label: string; value: string; sub: string; icon3d: ImageSourcePropType; bg: string }> = [
    { label: 'Vàng tích lũy', value: num(home.hud.gold), sub: 'Nhận khi hoàn thành chặng', icon3d: STAT_3D_ICON.gold, bg: S.goldSoft },
    { label: 'Điểm kinh nghiệm', value: `${num(home.hud.xp)} XP`, sub: `Cấp ${home.hud.level.level} · ${home.hud.level.title}`, icon3d: STAT_3D_ICON.xp, bg: S.mint },
    { label: 'Tiến độ hành trình', value: `${home.totals.done}/${home.totals.stages} chặng`, sub: `${totalStars}/${maxStars} sao đạt được`, icon3d: STAT_3D_ICON.flag, bg: S.greenSoft },
  ];

  const shortcuts: ReadonlyArray<{
    id: string;
    title: string;
    sub: string;
    icon: IconType;
    icon3d?: ImageSourcePropType;
    color: string;
    badge?: number;
    disabled?: boolean;
    onPress: () => void;
  }> = [
    {
      id: 'courses',
      title: 'Khóa học của tôi',
      sub: activeClasses.length ? `${activeClasses.length} lớp đang tham gia` : 'Chọn lớp & nhập mã tham gia',
      icon: BookOpen,
      icon3d: PRIMARY_3D_ICON['khoa-hoc'],
      color: S.jade,
      onPress: onOpenCourses,
    },
    {
      id: 'quests',
      title: 'Nhiệm vụ',
      sub: home.daily ? `${home.daily.done_count}/${home.daily.total} nhiệm vụ hôm nay · quà điểm danh` : 'Nhiệm vụ ngày, tuần & quà điểm danh',
      icon: Target,
      icon3d: NAV_3D_ICON['nhiem-vu'],
      color: '#0891b2',
      badge: home.daily && home.daily.total > home.daily.done_count ? home.daily.total - home.daily.done_count : undefined,
      disabled: gated,
      onPress: () => onJumpTab('nhiem-vu'),
    },
    {
      id: 'shop',
      title: 'Cửa hàng',
      sub: `Đổi ${num(home.hud.gold)} vàng lấy trang bị & vật phẩm`,
      icon: Store,
      icon3d: NAV_3D_ICON['cua-hang'],
      color: '#d97706',
      disabled: gated,
      onPress: () => onJumpTab('cua-hang'),
    },
    {
      id: 'profile',
      title: 'Hồ sơ của em',
      sub: `Khoa bảng ${currentRank.name} · huy hiệu, logo & danh hiệu`,
      icon: User,
      icon3d: PRIMARY_3D_ICON['ho-so'],
      color: '#0f766e',
      onPress: () => onJumpTab('ho-so'),
    },
    {
      id: 'review',
      title: 'Câu hỏi ôn tập',
      sub: home.review_due ? `${home.review_due} câu đến hạn ôn` : 'Luyện lại các câu hay sai',
      icon: CircleQuestionMark,
      icon3d: NAV_3D_ICON['cau-hoi'],
      color: S.orange,
      badge: home.review_due || undefined,
      disabled: gated,
      onPress: () => onJumpTab('cau-hoi'),
    },
    {
      id: 'exams',
      title: 'Kỳ thi',
      sub: 'Làm đề kiểm tra giữa kỳ / cuối kỳ',
      icon: ClipboardCheck,
      icon3d: NAV_3D_ICON['ky-thi'],
      color: S.indigo,
      disabled: gated,
      onPress: () => onJumpTab('ky-thi'),
    },
    {
      id: 'ai',
      title: 'Hỏi Tiểu Tướng',
      sub: 'Trợ lý AI giải đáp sử liệu Trần',
      icon: Sparkles,
      icon3d: PRIMARY_3D_ICON.hoi,
      color: '#8a3fb5',
      onPress: () => onJumpTab('hoi'),
    },
    {
      id: 'inbox',
      title: 'Tin nhắn',
      sub: unreadInbox ? `${unreadInbox} tin nhắn chưa đọc` : 'Thư & mã tham gia từ thầy cô',
      icon: Mail,
      icon3d: NAV_3D_ICON['tin-nhan'],
      color: S.blue,
      badge: unreadInbox || undefined,
      onPress: () => onJumpTab('tin-nhan'),
    },
    {
      id: 'help',
      title: 'Trợ giúp',
      sub: 'Hướng dẫn sử dụng & câu hỏi thường gặp',
      icon: LifeBuoy,
      icon3d: PRIMARY_3D_ICON['tro-giup'],
      color: '#8a6a4a',
      onPress: () => onJumpTab('tro-giup'),
    },
  ];

  return (
    <SagaPage testID="student-dashboard" max={1420}>
      {/* Khối chào mừng & nút vào học nhanh */}
      <BlockCard pad={compact ? 18 : 24} bg="#fffbf2" color="#d8b67c" style={{ gap: 16 }}>
        <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, minWidth: 0 }}>
            <FramedAvatar name={session.user.full_name} uri={session.user.avatar_url} size={compact ? 54 : 66} frame={home.look?.frame} preset={home.look?.avatar} flag={home.look?.flag} outfit={home.equipment?.outfit} />
            <View style={{ flex: 1, gap: 7, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: S.red, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 4 }}>
                  <Trophy size={13} color="#fff3cf" />
                  <Txt f="heavy" size={11} color="#fff3cf" style={{ letterSpacing: 0.8 }}>BẢNG ĐIỀU KHIỂN</Txt>
                </View>
                <View style={{ backgroundColor: '#FDE68A', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1.5, borderColor: '#B45309' }}>
                  <Txt f="heavy" size={12} color="#5C2406">Danh hiệu: {currentRank.name}</Txt>
                </View>
                {home.look?.title ? <TitleBadge title={home.look.title} /> : null}
              </View>
              <Txt f="heavy" size={compact ? 22 : 28} color={S.ink} accessibilityRole="header">
                Xin chào, {home.learner.name}!
              </Txt>
              <Txt size={15} color="#4A3525" style={{ lineHeight: 22 }}>
                Theo dõi thành tích, nhiệm vụ hằng ngày, tiến độ ba cuộc kháng chiến và mở nhanh các công cụ học tập của em.
              </Txt>
              <EquippedGearRow equipment={home.equipment} testID="dashboard-equipped-gear" />
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <GameButton title="Hồ sơ của em" icon={User} tone="paper" onPress={() => onJumpTab('ho-so')} testID="dashboard-open-profile" />
            <GameButton title="Khóa học của tôi" icon={BookOpen} tone="red" onPress={onOpenCourses} testID="dashboard-open-courses" />
          </View>
        </View>
      </BlockCard>

      {/* 4 thẻ chỉ số nổi bật: Thẻ 1 là Rồng Sử Nhi nạp năng lượng 7 ngày tự mở rương */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }} testID="dashboard-metrics">
        <DragonStreakCard
          current={home.hud.streak.current}
          longest={home.hud.streak.longest}
          chest={streakChest}
          compact={compact}
          onOpenChest={() => setStreakChestModal(streakChest)}
        />
        {metrics.map(({ label, value, sub, icon3d, bg }) => (
          <BlockCard key={label} pad={16} bg="#ffffff" style={{ flexGrow: 1, flexShrink: 1, flexBasis: compact ? 150 : 210, gap: 8, justifyContent: 'center' }}>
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
              <Txt f="bold" size={14} color="#4A3525" style={{ flex: 1 }}>{label}</Txt>
            </View>
            <Txt f="heavy" size={22} color={S.ink}>{value}</Txt>
            <Txt size={12.5} color={S.muted} numberOfLines={1}>{sub}</Txt>
          </BlockCard>
        ))}
      </View>

      {/* Bố cục 2 cột cân bằng chiều cao: Tiến độ 3 chiến dịch + Lối tắt nhanh | Thẻ học viên, Cấp độ, Nhiệm vụ & Giải đấu */}
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: wide ? 'stretch' : 'flex-start' }}>
        <View style={{ flex: wide ? 1.45 : undefined, width: wide ? undefined : '100%', minWidth: 0, gap: 16 }}>
          {/* Tiến độ 3 chiến dịch */}
          <BlockCard pad={compact ? 16 : 20} style={{ gap: 14 }} testID="dashboard-campaigns">
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <View style={{ gap: 2 }}>
                <Txt f="heavy" size={18} color={S.ink}>Tiến độ ba cuộc kháng chiến</Txt>
                <Txt size={13} color={S.muted}>Hoàn thành từng phần để thăng bậc Khoa bảng</Txt>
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
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Txt f="heavy" size={11.5} color={tone.text} style={{ letterSpacing: 0.8 }}>PHẦN {camp.campaign_no} · {tone.years}</Txt>
                        <Txt f="heavy" size={15} color={S.ink} numberOfLines={1}>{camp.title}</Txt>
                      </View>
                      <Txt f="heavy" size={13} color={tone.text}>{camp.done}/{camp.stages} chặng · {camp.stars}/{camp.max_stars} ★</Txt>
                    </View>
                    <Meter value={camp.stages > 0 ? camp.done / camp.stages : 0} color={tone.main} label={`Tiến độ ${camp.title}`} />
                  </View>
                );
              })}
            </View>
          </BlockCard>

          {/* Lối tắt nhanh */}
          <BlockCard pad={compact ? 16 : 20} style={{ gap: 14, ...(wide ? { flex: 1 } : {}) }} testID="dashboard-shortcuts">
            <View style={{ gap: 2 }}>
              <Txt f="heavy" size={18} color={S.ink}>Lối tắt học tập nhanh</Txt>
              <Txt size={13} color={S.muted}>
                {gated ? 'Tham gia một lớp học để mở khóa đầy đủ các mục luyện tập, kỳ thi và trợ lý AI.' : 'Chuyển nhanh tới các mục ôn luyện, kỳ thi, nhiệm vụ và hộp thư.'}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {shortcuts.map((it) => (
                <Pressable key={it.id} testID={`dashboard-go-${it.id}`} disabled={it.disabled} onPress={it.onPress}
                  accessibilityRole="button" accessibilityLabel={it.title} accessibilityState={{ disabled: Boolean(it.disabled) }}
                  style={({ pressed }) => ({
                    flexGrow: 1, flexShrink: 1, flexBasis: compact ? 140 : 210, minHeight: 78,
                    padding: 13, borderRadius: 16, backgroundColor: pressed ? S.paper2 : S.canvas,
                    borderWidth: 2, borderBottomWidth: 4, borderColor: S.line,
                    flexDirection: 'row', alignItems: 'center', gap: 11,
                    opacity: it.disabled ? 0.5 : 1,
                    transform: [{ translateY: pressed ? 1 : 0 }],
                  })}>
                  {it.icon3d ? (
                    <Image
                      source={it.icon3d}
                      style={[
                        { width: 42, height: 42, flexShrink: 0 },
                        Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 3px 4px rgba(45, 22, 5, 0.25))' } as object) : null,
                      ]}
                      resizeMode="contain"
                    />
                  ) : (
                    <IconBadge icon={it.icon} color={it.color} size={38} />
                  )}
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Txt f="heavy" size={14} color={S.ink} numberOfLines={1} style={{ flexShrink: 1 }}>{it.title}</Txt>
                      {it.badge ? (
                        <View style={{ backgroundColor: it.color, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1 }}>
                          <Txt f="heavy" size={10.5} color="#ffffff">{it.badge > 99 ? '99+' : it.badge}</Txt>
                        </View>
                      ) : null}
                    </View>
                    <Txt size={12} color={S.muted} numberOfLines={2}>{it.sub}</Txt>
                  </View>
                </Pressable>
              ))}
            </View>
          </BlockCard>
        </View>

        {/* Cột phải (chế độ dashboard gọn, bỏ lặp 4 chỉ số & Ôn tập/Kỳ thi để cao bằng cột trái) */}
        <SagaRail session={session} nav={nav} wide={wide} dashboard />
      </View>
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
