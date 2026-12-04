/**
 * Khung trang học sinh, độc lập với khung quản trị; mọi thao tác tài khoản dùng lại API sẵn có.
 *  - Thanh đầu trang: logo, các mục chính (từ 04/12/2026 có thêm Thách đấu và Cửa hàng), cài đặt, thông báo, hồ sơ, đăng xuất và chỉ số của em.
 *    Điện thoại: các mục chính nằm ở hàng thứ hai, vuốt ngang.
 *  - Trong Khóa học của tôi: cột mục học tập bên trái (Học, Nhiệm vụ, Bộ thẻ, Tin nhắn); điện thoại dùng thanh mục dưới đáy.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, ImageBackground, Platform, Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { BookOpen, Home, KeyRound, LayoutDashboard, LifeBuoy, LogOut, Sparkles, Store, Swords, User } from 'lucide-react-native';
import * as authApi from '@/api/authApi';
import { BrandLogo } from '@/components/art';
import type { Session } from '@/components/auth';
import type { NavLeaf } from '@/components/admin/AdminWorkspace';
import { ProfileSheet } from '@/components/profile';
import { Avatar, Btn, Txt } from '@/components/ui';
import { useSystemBrand } from '@/hooks/use-system-brand';
import { LearnerStats, STUDENT as S } from '@/components/portal/StudentDesign';
import { NAV_3D_ICON, PRIMARY_3D_ICON, WORKSPACE_BG } from '@/components/portal/StudentPackMedia';
import type { ProfilePatch } from '@/types/api';
import type { SagaHome } from '@/types/saga';

/** Màu huy hiệu của từng mục (mục lạ dùng đỏ son) */
const TAB_COLOR: Record<string, string> = { 'chien-dich': S.red, 'nhiem-vu': '#0891b2', 'bo-the': S.goldDeep, 'tin-nhan': S.blue };
const colorOf = (id: string): string => TAB_COLOR[id] ?? S.red;

export type PrimarySection = 'trang-chu' | 'bang-dieu-khien' | 'khoa-hoc' | 'thach-dau' | 'cua-hang' | 'hoi' | 'ho-so' | 'tro-giup';
/** Các mục trên thanh đầu trang; `short` dùng khi màn hình hẹp */
const PRIMARY: ReadonlyArray<{ id: PrimarySection; label: string; short?: string; icon: typeof Home; color: string }> = [
  { id: 'trang-chu', label: 'Trang chủ', icon: Home, color: S.red },
  { id: 'bang-dieu-khien', label: 'Bảng điều khiển', icon: LayoutDashboard, color: S.indigo },
  { id: 'khoa-hoc', label: 'Khóa học của tôi', short: 'Khóa học', icon: BookOpen, color: S.jade },
  { id: 'thach-dau', label: 'Thách đấu', icon: Swords, color: S.orange },
  { id: 'cua-hang', label: 'Cửa hàng', icon: Store, color: '#d97706' },
  { id: 'hoi', label: 'Hỏi Tiểu Tướng', short: 'Tiểu Tướng', icon: Sparkles, color: '#8a3fb5' },
  { id: 'ho-so', label: 'Hồ sơ của em', short: 'Hồ sơ', icon: User, color: '#0f766e' },
  { id: 'tro-giup', label: 'Trợ giúp', icon: LifeBuoy, color: '#8a6a4a' },
];

export function StudentWorkspace<T extends string>({
  session, nav, active, onSelect, onPrimary, primaryActive, primaryCounts = {}, showSubNav = true, extra, schoolName, children, home, avatar, roleLine, profileAvatar, profileExtra,
}: {
  session: Session; nav: ReadonlyArray<NavLeaf<T>>; active: T; onSelect: (tab: T) => void;
  onPrimary: (id: PrimarySection) => void; primaryActive: PrimarySection; primaryCounts?: Partial<Record<PrimarySection, number>>; showSubNav?: boolean;
  extra?: ReactNode; schoolName?: string; children: ReactNode; home: SagaHome | null;
  avatar?: ReactNode; roleLine?: ReactNode; profileAvatar?: ReactNode; profileExtra?: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= 1080;
  const phone = width < 760;
  const brand = useSystemBrand(session.token);
  const [profile, setProfile] = useState(false);
  const loadProfile = useCallback(() => authApi.getProfile(session.token), [session.token]);
  const saveProfile = useCallback((patch: ProfilePatch) => authApi.updateProfile(session.token, patch), [session.token]);
  const uploadAvatar = useCallback((img: { data: string }) => authApi.uploadAvatar(session.token, img), [session.token]);
  // thanh mục học tập dọc bên trái trong lớp học: cuộn tới mục đang mở
  const strip = useRef<ScrollViewInstance | null>(null);
  const spots = useRef<Partial<Record<string, number>>>({});
  useEffect(() => {
    const y = spots.current[active];
    if (y !== undefined) strip.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
  }, [active]);
  // điện thoại: thanh mục đầu trang dài hơn màn hình nên cuộn tới mục đang mở
  const bar = useRef<ScrollViewInstance | null>(null);
  const tabs = useRef<Partial<Record<string, number>>>({});
  const reveal = useCallback((x: number | undefined): void => { if (x !== undefined) bar.current?.scrollTo({ x: Math.max(0, x - 72), animated: false }); }, []);
  useEffect(() => { reveal(tabs.current[primaryActive]); }, [primaryActive, reveal]);
  const badge = (count: number | undefined, color: string, float = phone): ReactNode => (count !== undefined && count > 0 ? (
    <View style={{ position: float ? 'absolute' : 'relative', top: float ? -4 : undefined, right: float ? -10 : undefined, borderRadius: 12, minWidth: 24, minHeight: 24, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: color, borderWidth: 2, borderColor: S.white }}>
      <Txt f="heavy" size={11.5} color="#ffffff">{count > 99 ? '99+' : count}</Txt>
    </View>
  ) : null);

  // nền hoa văn Đông A + vách gỗ cho mọi mục; "Trang chủ" là liên kết sang trang chủ chung của website nên không bao giờ là mục đang mở
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = '#DFC7A4';
    document.body.style.backgroundColor = '#DFC7A4';
    document.body.style.margin = '0';
  }, []);

  const full = width >= 1640;
  const primaryNav = (
    <ScrollView ref={bar} horizontal showsHorizontalScrollIndicator={false} testID="student-primary-nav" accessibilityRole="tablist" accessibilityLabel="Điều hướng chính"
      style={phone ? { flexGrow: 0 } : { flex: 1, minWidth: 0 }}
      contentContainerStyle={{ paddingVertical: 4, paddingHorizontal: phone ? 10 : 0, gap: full ? 8 : 4, flexGrow: 1, alignItems: 'center', justifyContent: phone ? 'flex-start' : 'center' }}>
      {PRIMARY.map(({ id, label, short, icon: Icon, color }) => {
        const selected = id === primaryActive;
        const icon3d = PRIMARY_3D_ICON[id];
        const count = primaryCounts[id];
        return (
          <Pressable key={id} testID={`student-primary-${id}`} accessibilityRole="tab" accessibilityLabel={count ? `${label}, ${count} lời mời mới` : label} accessibilityState={{ selected }}
            onPress={() => onPrimary(id)} onLayout={(e) => { const { x } = e.nativeEvent.layout; tabs.current[id] = x; if (selected) reveal(x); }}
            style={({ pressed }) => ({
              minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: full ? 8 : 5,
              paddingLeft: full ? 8 : 5, paddingRight: full ? 14 : 8, borderRadius: 16,
              borderWidth: 2, borderBottomWidth: selected ? 4 : 2,
              borderColor: selected ? color : 'transparent',
              backgroundColor: selected ? `${color}17` : pressed ? S.paper2 : 'transparent',
            })}>
            {icon3d ? (
              <Image
                source={icon3d}
                style={[
                  { width: full ? 32 : 27, height: full ? 32 : 27, transform: [{ scale: selected ? 1.08 : 1 }] },
                  Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 2px 4px rgba(45, 22, 5, 0.25))' } as object) : null,
                ]}
                resizeMode="contain"
              />
            ) : <Icon size={20} strokeWidth={2.5} color={color} />}
            <Txt f="heavy" size={full ? 14 : 13.5} color={selected ? S.ink : '#4A3628'} numberOfLines={1}>{full ? label : short ?? label}</Txt>
            {badge(count, S.red, false)}
          </Pressable>
        );
      })}
    </ScrollView>
  );

  return (
    <View testID="student-workspace" style={{ flex: 1, backgroundColor: S.canvas }}>
      <View testID="student-topbar" accessibilityLabel={schoolName ?? 'Không gian học sinh Đông A'} style={{ backgroundColor: S.white }}>
        <View style={{ minHeight: phone ? 62 : 68, paddingVertical: 6, paddingHorizontal: wide ? 18 : 10, flexDirection: 'row', alignItems: 'center', gap: wide ? 10 : 6 }}>
          <Pressable accessibilityRole="link" accessibilityLabel="Về trang chủ Đông A" onPress={() => onPrimary('trang-chu')} testID="student-go-home" style={{ flexShrink: 0 }}>
            <BrandLogo compact={width < 1240} brand={brand} />
          </Pressable>
          {phone ? <View style={{ flex: 1 }} /> : primaryNav}
          <View style={{ flexShrink: 0, alignItems: 'flex-end', gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{extra}</View>
              <Pressable testID="student-profile-open" accessibilityRole="button" accessibilityLabel="Hồ sơ cá nhân (đổi mật khẩu trong hồ sơ)" onPress={() => setProfile(true)} style={{ minHeight: 38, minWidth: 36, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {avatar ?? <Avatar name={session.user.full_name} uri={session.user.avatar_url} size={34} />}
                {width >= 1500 ? <View style={{ maxWidth: 150 }}><Txt f="bold" size={13} numberOfLines={1}>{session.user.full_name}</Txt>{roleLine ?? <Txt size={11} color={S.muted}>Nhà khám phá</Txt>}</View> : null}
              </Pressable>
              {phone ? null : <Pressable testID="student-logout" accessibilityRole="button" accessibilityLabel="Đăng xuất" onPress={() => session.logout()} style={({ pressed }) => ({ minWidth: 38, minHeight: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? S.line : S.canvas, borderWidth: 2, borderColor: S.line })}><LogOut size={17} color={S.muted} /></Pressable>}
            </View>
            {home ? <View style={{ paddingRight: phone ? 0 : 10 }}><LearnerStats home={home} bare compact /></View> : null}
          </View>
        </View>
        {phone ? primaryNav : null}
      </View>
      <View pointerEvents="none" style={{ height: 6, backgroundColor: '#7A4E28', borderTopWidth: 1, borderTopColor: '#A97744', borderBottomWidth: 1.5, borderBottomColor: '#4E2E14' }} />
      {/* Nội dung chính: khi đã vào lớp (màn máy tính) hiển thị cột Mục học tập vách gỗ với biểu tượng 3D nổi khối và chữ lớn rõ nét */}
      <View style={{ flex: 1, minHeight: 0, flexDirection: showSubNav && !phone ? 'row' : 'column' }}>
        {showSubNav && !phone ? (
          <ImageBackground
            testID="student-class-subnav"
            source={WORKSPACE_BG.dongaWoodRich}
            resizeMode="repeat"
            style={{
              width: wide ? 264 : 232, flexShrink: 0, backgroundColor: '#b38f68',
              borderRightWidth: 3, borderRightColor: '#6E4826',
              paddingTop: 14, paddingBottom: 14, paddingHorizontal: 11, gap: 11,
            }}
            imageStyle={{ width: '100%', height: '100%', resizeMode: 'repeat' }}>
            <View
              style={{
                backgroundColor: 'rgba(54, 28, 10, 0.8)',
                borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(245, 208, 123, 0.58)',
                paddingHorizontal: 12, paddingVertical: 7,
              }}>
              <Txt f="heavy" size={13} color="#FFE8B3" style={{ letterSpacing: 1.3 }}>MỤC HỌC TẬP</Txt>
            </View>
            <ScrollView ref={strip} showsVerticalScrollIndicator={false} testID="student-tabs" accessibilityRole="tablist" accessibilityLabel="Các mục học tập trong lớp"
              style={{ flex: 1 }} contentContainerStyle={{ gap: 7, paddingBottom: 14 }}>
              {nav.map(({ id, label, icon: Icon, count }) => {
                const selected = id === active;
                const color = colorOf(id);
                const icon3d = NAV_3D_ICON[id];
                return (
                  <Pressable key={id} testID={`student-nav-${id}`} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }}
                    onLayout={(e) => { spots.current[id] = e.nativeEvent.layout.y; }} onPress={() => onSelect(id)}
                    style={({ pressed }) => ({
                      minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 11,
                      paddingLeft: 9, paddingRight: 11, paddingVertical: 6, borderRadius: 16,
                      borderWidth: selected ? 2 : 1.5,
                      borderBottomWidth: selected ? 4 : 3,
                      borderLeftWidth: selected ? 5 : 1.5,
                      borderColor: selected ? color : 'rgba(122, 78, 38, 0.48)',
                      borderLeftColor: selected ? color : 'rgba(122, 78, 38, 0.48)',
                      backgroundColor: selected ? '#FFFDF6' : pressed ? '#F6E7CA' : 'rgba(255, 250, 240, 0.94)',
                      transform: [{ translateY: pressed ? 1 : 0 }],
                      ...(Platform.OS === 'web'
                        ? ({ boxShadow: selected ? '0 5px 14px rgba(42, 20, 4, 0.28)' : '0 2px 6px rgba(42, 20, 4, 0.16)' } as object)
                        : {}),
                    })}>
                    {icon3d ? (
                      <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Image
                          source={icon3d}
                          style={[
                            { width: 40, height: 40, transform: [{ scale: selected ? 1.07 : 1 }] },
                            Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 3px 4px rgba(45, 22, 5, 0.28))' } as object) : null,
                          ]}
                          resizeMode="contain"
                        />
                      </View>
                    ) : (
                      <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,0.24)', flexShrink: 0 }}>
                        <Icon size={19} strokeWidth={2.5} color="#ffffff" />
                      </View>
                    )}
                    <Txt f={selected ? 'heavy' : 'bold'} size={16} color={selected ? '#2A1208' : '#3E2514'} numberOfLines={1} style={{ flex: 1 }}>
                      {label}
                    </Txt>
                    {badge(count, color)}
                  </Pressable>
                );
              })}
            </ScrollView>
          </ImageBackground>
        ) : null}
        <ImageBackground
          testID="student-donga-wood-bg"
          source={WORKSPACE_BG.dongaWood}
          resizeMode="repeat"
          style={{ flex: 1, minHeight: 0, minWidth: 0, backgroundColor: '#DFC7A4' }}
          imageStyle={{ width: '100%', height: '100%', resizeMode: 'repeat' }}>
          {children}
        </ImageBackground>
      </View>
      {phone && showSubNav ? (
        <View testID="student-bottom-tabs" accessibilityLabel="Các mục học tập" style={{ flexDirection: 'row', backgroundColor: S.white, borderTopWidth: 2, borderTopColor: S.line, paddingHorizontal: 4, paddingTop: 6, paddingBottom: 8 }}>
          {nav.map(({ id, label, icon: Icon, count }) => {
            const selected = id === active;
            const color = colorOf(id);
            const icon3d = NAV_3D_ICON[id];
            return (
              <Pressable key={id} testID={`student-nav-${id}`} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} onPress={() => onSelect(id)}
                style={{ flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                <View style={{ width: 42, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? `${color}22` : 'transparent', borderWidth: selected ? 2 : 0, borderColor: color }}>
                  {icon3d ? <Image source={icon3d} style={{ width: 28, height: 28 }} resizeMode="contain" /> : <Icon size={20} strokeWidth={selected ? 2.7 : 2.2} color={selected ? color : S.muted} />}
                  {badge(count, color)}
                </View>
                <Txt f={selected ? 'heavy' : 'bold'} size={12} color={selected ? S.ink : S.muted} numberOfLines={1}>{label}</Txt>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {profile ? <ProfileSheet onClose={() => setProfile(false)} load={loadProfile} save={saveProfile} upload={uploadAvatar} onSaved={session.updateUser} avatar={profileAvatar} extra={profileExtra}>
        <Btn title="Đổi mật khẩu" icon={KeyRound} tone="giay" onPress={() => { setProfile(false); session.changePassword(); }} />
        {phone ? <Btn title="Đăng xuất" icon={LogOut} tone="giay" onPress={() => { setProfile(false); session.logout(); }} /> : null}
      </ProfileSheet> : null}
    </View>
  );
}
