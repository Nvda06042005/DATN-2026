/**
 * Khung trang học sinh, độc lập với khung quản trị; mọi thao tác tài khoản dùng lại API sẵn có.
 * 20/11/2026 (người dùng chọn "Bỏ menu trái, trang cuộn dọc"): không còn menu bên trái / ngăn kéo menu. Thanh trên cùng có logo, trường,
 * chỉ số, cài đặt, thông báo, hồ sơ (đổi mật khẩu trong hồ sơ), đăng xuất; ngay dưới là dải nút các mục (Chiến dịch, Nhập vai, Câu hỏi ôn tập, ...).
 * 23/11/2026 ("Sắc Việt", người dùng chọn "Giữ dải nút trên cùng"): dải nút kiểu trò chơi học tập – mỗi mục một huy hiệu tròn màu, chữ đậm, mục đang mở
 * có viền khối; dải hoa văn đỏ son trên cùng. Điện thoại (bề ngang dưới 760) dùng **thanh mục dưới đáy** (4 mục đầu + "Thêm" mở bảng các mục còn lại,
 * ngay trong trang, không phải menu trái hay hộp thoại).
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, ImageBackground, Platform, Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { BookOpen, Grid2x2, Home, KeyRound, LayoutDashboard, LifeBuoy, LogOut, Sparkles, User, X } from 'lucide-react-native';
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
const TAB_COLOR: Record<string, string> = {
  'chien-dich': S.red, 'nhiem-vu': '#0891b2', 'cua-hang': '#d97706', 'cau-hoi': S.orange, 'ky-thi': S.indigo, 'tu-lieu': S.jade,
  'bo-the': S.goldDeep, 'ho-so': '#0f766e', hoi: '#8a3fb5', 'tin-nhan': S.blue, 'tro-giup': '#8a6a4a',
};
/** Tên ngắn trên thanh mục dưới đáy của điện thoại */
const SHORT: Record<string, string> = { 'cau-hoi': 'Ôn tập', 'ho-so': 'Hồ sơ', hoi: 'Tiểu Tướng', 'tro-giup': 'Trợ giúp' };
const colorOf = (id: string): string => TAB_COLOR[id] ?? S.red;

export type PrimarySection = 'trang-chu' | 'bang-dieu-khien' | 'khoa-hoc' | 'hoi' | 'ho-so' | 'tro-giup';

export function StudentWorkspace<T extends string>({
  session, nav, active, onSelect, onHome, onDashboard, onCourses, onAsk, onProfilePage, onHelp, primaryActive = 'khoa-hoc', showSubNav = true, extra, schoolName, children, home, avatar, roleLine, profileAvatar, profileExtra,
}: {
  session: Session; nav: ReadonlyArray<NavLeaf<T>>; active: T; onSelect: (tab: T) => void;
  onHome?: () => void; onDashboard?: () => void; onCourses?: () => void;
  onAsk?: () => void; onProfilePage?: () => void; onHelp?: () => void;
  primaryActive?: PrimarySection; showSubNav?: boolean;
  extra?: ReactNode; schoolName?: string; children: ReactNode; home: SagaHome | null;
  avatar?: ReactNode; roleLine?: ReactNode; profileAvatar?: ReactNode; profileExtra?: ReactNode;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= 1080;
  const phone = width < 760;
  const brand = useSystemBrand(session.token);
  const [profile, setProfile] = useState(false);
  const [more, setMore] = useState(false);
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
  useEffect(() => { setMore(false); }, [active]);
  // điện thoại: tối đa 5 ô dưới đáy – nhiều mục hơn thì 4 mục đầu + "Thêm"
  const bottom = nav.length <= 5 ? nav : nav.slice(0, 4);
  const rest = nav.length <= 5 ? [] : nav.slice(4);
  const restActive = rest.some((it) => it.id === active);
  const pickTab = (id: T): void => { setMore(false); onSelect(id); };

  const primaryItems: ReadonlyArray<{ id: PrimarySection; label: string; icon: typeof Home; color: string; onPress?: () => void }> = [
    { id: 'trang-chu', label: 'Trang chủ', icon: Home, color: S.red, onPress: onHome },
    { id: 'bang-dieu-khien', label: 'Bảng điều khiển', icon: LayoutDashboard, color: S.indigo, onPress: onDashboard },
    { id: 'khoa-hoc', label: 'Khóa học của tôi', icon: BookOpen, color: S.jade, onPress: onCourses },
    { id: 'hoi', label: 'Hỏi Tiểu Tướng', icon: Sparkles, color: '#8a3fb5', onPress: onAsk },
    { id: 'ho-so', label: 'Hồ sơ của em', icon: User, color: '#0f766e', onPress: onProfilePage },
    { id: 'tro-giup', label: 'Trợ giúp', icon: LifeBuoy, color: '#8a6a4a', onPress: onHelp },
  ];

  const badge = (count: number | undefined, color: string): ReactNode => (count !== undefined && count > 0 ? (
    <View style={{ position: phone ? 'absolute' : 'relative', top: phone ? -4 : undefined, right: phone ? -10 : undefined, borderRadius: 12, minWidth: 24, minHeight: 24, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: color, borderWidth: 2, borderColor: S.white }}>
      <Txt f="heavy" size={11.5} color="#ffffff">{count > 99 ? '99+' : count}</Txt>
    </View>
  ) : null);

  // Áp dụng nền kết hợp hoa văn Đông A (ảnh 1) + vách gỗ dọc (ảnh 3) cho toàn bộ không gian học tập (Bảng điều khiển, Khóa học của tôi, Hỏi Tiểu Tướng, Hồ sơ của em, Trợ giúp).
  // "Trang chủ" (30/11/2026) là liên kết sang trang chủ chung của website, không phải một mục của trang học sinh nên không bao giờ là mục đang mở.
  const useDongAWoodBg = primaryActive !== 'trang-chu';

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const bg = useDongAWoodBg ? '#DFC7A4' : S.canvas;
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
    document.body.style.margin = '0';
  }, [useDongAWoodBg]);

  const mainContent = (
    <>
      {children}
      {phone && more ? (
        <View testID="student-more" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: S.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 2, borderColor: S.line, padding: 16, gap: 12, boxShadow: '0 -6px 24px rgba(43,29,18,0.18)' } as object}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt f="heavy" size={16} color={S.ink}>Các mục khác</Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng các mục khác" onPress={() => setMore(false)} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><X size={20} color={S.muted} /></Pressable>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {rest.map(({ id, label, icon: Icon, count }) => {
              const color = colorOf(id);
              const selected = id === active;
              const icon3d = NAV_3D_ICON[id];
              return (
                <Pressable key={id} testID={`student-nav-${id}`} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} onPress={() => pickTab(id)}
                  style={({ pressed }) => ({ flexBasis: '47%', flexGrow: 1, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 16, borderWidth: 2, borderBottomWidth: 4,
                    borderColor: selected ? color : S.line, backgroundColor: selected ? `${color}17` : pressed ? S.paper2 : S.white })}>
                  {icon3d ? (
                    <Image source={icon3d} style={{ width: 38, height: 38 }} resizeMode="contain" />
                  ) : (
                    <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Icon size={17} strokeWidth={2.6} color="#ffffff" /></View>
                  )}
                  <Txt f="heavy" size={15} color={S.ink} style={{ flex: 1 }} numberOfLines={1}>{label}</Txt>
                  {badge(count, color)}
                </Pressable>
              );
            })}
          </View>
          <Pressable testID="student-logout" accessibilityRole="button" accessibilityLabel="Đăng xuất" onPress={() => session.logout()}
            style={({ pressed }) => ({ minHeight: 48, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 2, borderBottomWidth: 4, borderColor: S.line, backgroundColor: pressed ? S.paper2 : S.white })}>
            <LogOut size={18} color={S.muted} /><Txt f="heavy" size={14} color={S.muted}>Đăng xuất</Txt>
          </Pressable>
        </View>
      ) : null}
    </>
  );

  return (
    <View testID="student-workspace" style={{ flex: 1, backgroundColor: S.canvas }}>
      {/* Thanh đầu trang cố định: Logo + 6 mục chính (Trang chủ · Bảng điều khiển · Khóa học của tôi · Hỏi Tiểu Tướng · Hồ sơ của em · Trợ giúp) + Hồ sơ & chỉ số */}
      <View testID="student-topbar" accessibilityLabel={schoolName ?? 'Không gian học sinh Đông A'} style={{ backgroundColor: S.white, borderBottomWidth: useDongAWoodBg ? 0 : 2, borderBottomColor: S.line }}>
        <View style={{ minHeight: phone ? 62 : 68, paddingVertical: 6, paddingHorizontal: wide ? 18 : 10, flexDirection: 'row', alignItems: 'center', gap: wide ? 10 : 6 }}>
          {onHome ? (
            <Pressable accessibilityRole="link" accessibilityLabel="Về trang chủ Đông A" onPress={onHome} testID="student-go-home" style={{ flexShrink: 0 }}>
              <BrandLogo compact={width < 1240} brand={brand} />
            </Pressable>
          ) : (
            <View style={{ flexShrink: 0 }}><BrandLogo compact={width < 1240} brand={brand} /></View>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} testID="student-primary-nav" accessibilityRole="tablist" accessibilityLabel="Điều hướng chính"
            style={{ flex: 1, minWidth: 0 }}
            contentContainerStyle={{ paddingVertical: 4, gap: width >= 1360 ? 8 : 5, flexGrow: 1, alignItems: 'center', justifyContent: phone ? 'flex-start' : 'center' }}>
            {primaryItems.map(({ id, label, icon: Icon, color, onPress }) => {
              const selected = id === primaryActive;
              const icon3d = PRIMARY_3D_ICON[id];
              return (
                <Pressable key={id} testID={`student-primary-${id}`} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }}
                  onPress={onPress}
                  style={({ pressed }) => ({
                    minHeight: phone ? 42 : 46, flexDirection: 'row', alignItems: 'center', gap: phone ? 6 : 8,
                    paddingLeft: phone ? 6 : 8, paddingRight: phone ? 10 : width >= 1360 ? 14 : 11, borderRadius: 16,
                    borderWidth: 2, borderBottomWidth: selected ? 4 : 2,
                    borderColor: selected ? color : 'transparent',
                    backgroundColor: selected ? `${color}17` : pressed ? S.paper2 : 'transparent',
                  })}>
                  {icon3d ? (
                    <Image
                      source={icon3d}
                      style={[
                        { width: phone ? 28 : 32, height: phone ? 28 : 32, transform: [{ scale: selected ? 1.08 : 1 }] },
                        Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 2px 4px rgba(45, 22, 5, 0.25))' } as object) : null,
                      ]}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={{ width: phone ? 23 : 26, height: phone ? 23 : 26, borderRadius: phone ? 12 : 13, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'rgba(0,0,0,0.2)' }}>
                      <Icon size={phone ? 12 : 14} strokeWidth={2.5} color="#ffffff" />
                    </View>
                  )}
                  <Txt f="heavy" size={phone ? 12.5 : 14} color={selected ? S.ink : '#4A3628'} numberOfLines={1}>{label}</Txt>
                </Pressable>
              );
            })}
          </ScrollView>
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
      </View>
      {useDongAWoodBg ? (
        <View pointerEvents="none" style={{ height: 6, backgroundColor: '#7A4E28', borderTopWidth: 1, borderTopColor: '#A97744', borderBottomWidth: 1.5, borderBottomColor: '#4E2E14' }} />
      ) : null}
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
        {useDongAWoodBg ? (
          <ImageBackground
            testID="student-donga-wood-bg"
            source={WORKSPACE_BG.dongaWood}
            resizeMode="repeat"
            style={{ flex: 1, minHeight: 0, minWidth: 0, backgroundColor: '#DFC7A4' }}
            imageStyle={{ width: '100%', height: '100%', resizeMode: 'repeat' }}>
            {mainContent}
          </ImageBackground>
        ) : (
          <View style={{ flex: 1, minHeight: 0, minWidth: 0 }}>
            {mainContent}
          </View>
        )}
      </View>
      {phone && showSubNav ? (
        <View testID="student-bottom-tabs" accessibilityLabel="Các mục học tập" style={{ flexDirection: 'row', backgroundColor: S.white, borderTopWidth: 2, borderTopColor: S.line, paddingHorizontal: 4, paddingTop: 6, paddingBottom: 8 }}>
          {bottom.map(({ id, label, icon: Icon, count }) => {
            const selected = id === active && !more;
            const color = colorOf(id);
            const icon3d = NAV_3D_ICON[id];
            return (
              <Pressable key={id} testID={`student-nav-${id}`} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} onPress={() => pickTab(id)}
                style={{ flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                <View style={{ width: 42, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? `${color}22` : 'transparent', borderWidth: selected ? 2 : 0, borderColor: color }}>
                  {icon3d ? <Image source={icon3d} style={{ width: 28, height: 28 }} resizeMode="contain" /> : <Icon size={20} strokeWidth={selected ? 2.7 : 2.2} color={selected ? color : S.muted} />}
                  {badge(count, color)}
                </View>
                <Txt f={selected ? 'heavy' : 'bold'} size={12} color={selected ? S.ink : S.muted} numberOfLines={1}>{SHORT[id] ?? label}</Txt>
              </Pressable>
            );
          })}
          {rest.length ? (
            <Pressable testID="student-nav-more" accessibilityRole="button" accessibilityLabel={more ? 'Đóng các mục khác' : 'Các mục khác'} accessibilityState={{ expanded: more }} onPress={() => setMore((m) => !m)}
              style={{ flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
              <View style={{ width: 40, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: more || restActive ? `${S.red}1f` : 'transparent', borderWidth: more || restActive ? 2 : 0, borderColor: S.red }}>
                <Grid2x2 size={20} strokeWidth={2.4} color={more || restActive ? S.red : S.muted} />
              </View>
              <Txt f={more || restActive ? 'heavy' : 'semibold'} size={11} color={more || restActive ? S.ink : S.muted}>Thêm</Txt>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {profile ? <ProfileSheet onClose={() => setProfile(false)} load={loadProfile} save={saveProfile} upload={uploadAvatar} onSaved={session.updateUser} avatar={profileAvatar} extra={profileExtra}>
        <Btn title="Đổi mật khẩu" icon={KeyRound} tone="giay" onPress={() => { setProfile(false); session.changePassword(); }} />
        {phone ? <Btn title="Đăng xuất" icon={LogOut} tone="giay" onPress={() => { setProfile(false); session.logout(); }} /> : null}
      </ProfileSheet> : null}
    </View>
  );
}
