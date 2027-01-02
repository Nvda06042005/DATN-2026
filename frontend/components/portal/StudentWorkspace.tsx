/**
 * Khung trang học sinh, độc lập với khung quản trị; mọi thao tác tài khoản dùng lại API sẵn có.
 *  - Thanh đầu trang: logo (mở trang chủ chung của website), các mục chính, cài đặt, thông báo, hồ sơ, đăng xuất và chỉ số của em.
 *    06/12/2026 (người dùng gửi ảnh thanh đầu bị cắt hai đầu ở màn rộng): bỏ chữ "Trang chủ" (logo vẫn mở trang chủ website), tên mục ngắn
 *    "Khóa học", "Trợ lý học tập", "Hồ sơ"; các mục dàn đều. Bề ngang các mục được đo thật: đủ chỗ thì nằm giữa logo và cụm tài khoản,
 *    không đủ thì xuống hàng thứ hai dàn đều cả bề ngang – không còn dải cuộn ngang bị che hai đầu. Điện thoại: hàng thứ hai, vuốt ngang.
 *  - Trong Khóa học: cột mục học tập bên trái (Học, Nhiệm vụ, Bộ thẻ, Tin nhắn); điện thoại dùng thanh mục dưới đáy.
 *  - Gam màu cảnh Hoàng thành (`SKY_COURT`, 06/12/2026): dải thảm đỏ viền vàng dưới thanh đầu, cột mục học tập màu tán cây (không còn vách gỗ).
 *  - 07/12/2026 (người dùng yêu cầu "toàn bộ trang học sinh phải có footer", rồi "footer cho nó tràn luôn" và "các tầng mây"): chân trang `StudentFooter`
 *    nằm cuối mọi trang cuộn, tràn hết bề ngang kể cả dưới cột mục học tập, trên có viền mây; nền của mọi mục là các tầng mây (CloudSky.tsx).
 */
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Image, Platform, Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance, type ViewStyle } from 'react-native';
import { ArrowUp, BookOpen, KeyRound, LayoutDashboard, LifeBuoy, LogOut, Mail, Sparkles, Store, Swords, User } from 'lucide-react-native';
import * as authApi from '@/api/authApi';
import { BrandLogo } from '@/components/art';
import type { Session } from '@/components/auth';
import type { NavLeaf } from '@/components/admin/AdminWorkspace';
import { AccountSecurity, ProfileSheet } from '@/components/profile';
import { Avatar, Btn, Txt } from '@/components/ui';
import { SKY_COURT as K } from '@/constants/theme';
import { useSystemBrand } from '@/hooks/use-system-brand';
import { CloudEdge, cloudEdgeHeight, CloudGate, SideSky, SkyContext, SkyStage, useDecorGear } from '@/components/portal/CloudSky';
import { SKIES } from '@/lib/cloud-sky';
import { Loop } from '@/components/motion';
import { PageSideContext } from '@/components/portal/SagaKit';
import { LearnerStats, STUDENT as S } from '@/components/portal/StudentDesign';
import { NAV_3D_ICON, PRIMARY_3D_ICON } from '@/components/portal/StudentPackMedia';
import { openSupport } from '@/components/portal/StudentQuestsShop';
import type { ProfilePatch } from '@/types/api';
import type { SagaHome } from '@/types/saga';

const WEB = Platform.OS === 'web';
/** Màu viền của từng mục học tập trong lớp (mục lạ dùng đỏ thảm) */
const TAB_COLOR: Record<string, string> = { 'chien-dich': K.red, 'nhiem-vu': K.river, 'bo-the': K.mortar };
const colorOf = (id: string): string => TAB_COLOR[id] ?? K.red;

/** `trang-chu` không còn là mục trên thanh: chỉ logo dùng để mở trang chủ chung của website */
export type PrimarySection = 'trang-chu' | 'bang-dieu-khien' | 'khoa-hoc' | 'thach-dau' | 'cua-hang' | 'hoi' | 'tin-nhan' | 'ho-so' | 'tro-giup';
/** Các mục trên thanh đầu trang, tên ngắn (06/12/2026). 13/12/2026: Tin nhắn chuyển từ cột mục học tập trong Khóa học lên đây */
const PRIMARY: ReadonlyArray<{ id: Exclude<PrimarySection, 'trang-chu'>; label: string; icon: typeof BookOpen; color: string }> = [
  { id: 'bang-dieu-khien', label: 'Bảng điều khiển', icon: LayoutDashboard, color: K.riverDeep },
  { id: 'khoa-hoc', label: 'Khóa học', icon: BookOpen, color: K.forest },
  { id: 'thach-dau', label: 'Thách đấu', icon: Swords, color: K.red },
  { id: 'cua-hang', label: 'Cửa hàng', icon: Store, color: K.mortar },
  { id: 'hoi', label: 'Trợ lý học tập', icon: Sparkles, color: K.river },
  { id: 'tin-nhan', label: 'Tin nhắn', icon: Mail, color: K.skyDeep },
  { id: 'ho-so', label: 'Hồ sơ', icon: User, color: K.forestLight },
  { id: 'tro-giup', label: 'Trợ giúp', icon: LifeBuoy, color: K.wood },
];
/** Ba trang thông tin công khai, cùng tên và đường dẫn với chân trang của trang chủ */
const INFO = [['Điều khoản sử dụng', '/dieu-khoan-su-dung'], ['Câu hỏi thường gặp', '/cau-hoi-thuong-gap'], ['Thông tin hình ảnh', '/thong-tin-hinh-anh']] as const;
const FOOT_TEXT = 'rgba(255, 255, 255, 0.88)', FOOT_GOLD = '#f7d36b';

/** Chân trang của mọi trang học sinh: nền xanh sông như chân trang của trang chủ, có lối tới các mục của em và ba trang thông tin */
export function StudentFooter({ onPrimary, onInfo, onTop }: { onPrimary: (id: PrimarySection) => void; onInfo: (path: (typeof INFO)[number][1]) => void; onTop: () => void }) {
  const { width } = useWindowDimensions();
  const phone = width < 760;
  const link = (label: string, onPress: () => void, w: '50%' | '100%'): ReactNode => (
    <Pressable key={label} accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: w, minHeight: phone ? 44 : 34, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => <Txt f="semibold" size={14.5} color={hovered ? FOOT_GOLD : '#ffffff'} numberOfLines={1} style={{ textDecorationLine: hovered ? 'underline' : 'none' }}>{label}</Txt>}
    </Pressable>
  );
  const group = (title: string, testID: string, w: number, children: ReactNode): ReactNode => (
    <View testID={testID} style={{ width: phone ? '100%' : w, gap: 4 }}>
      <Txt f="heavy" size={15} color={FOOT_GOLD}>{title}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{children}</View>
    </View>
  );
  return (
    <>
    <CloudEdge />
    <View testID="student-footer" role="contentinfo" style={{ width: '100%', backgroundColor: K.riverDeep }}>
      <View style={{ height: 9, backgroundColor: K.red, borderTopWidth: 3, borderTopColor: K.gold, borderBottomWidth: 1.5, borderBottomColor: K.redDeep }} />
      <View style={{ width: '100%', maxWidth: 1240, alignSelf: 'center', paddingHorizontal: phone ? 18 : 26, paddingTop: 22, paddingBottom: 14, gap: 16 }}>
        <View style={{ flexDirection: phone ? 'column' : 'row', justifyContent: 'space-between', gap: phone ? 18 : 24 }}>
          <View style={{ flexShrink: 1, maxWidth: 300, gap: 8 }}>
            <BrandLogo light />
            <Txt size={14} color={FOOT_TEXT} style={{ lineHeight: 21 }}>Học Sử vui như chơi game.</Txt>
          </View>
          {group('Mục của em', 'student-footer-sections', width < 860 ? 280 : 320, PRIMARY.map((p) => link(p.label, () => onPrimary(p.id), '50%')))}
          {group('Thông tin', 'student-footer-info', 180, INFO.map(([label, path]) => link(label, () => onInfo(path), phone ? '50%' : '100%')))}
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.22)', paddingTop: 8, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16 }}>
          <Txt size={13} color={FOOT_TEXT}>© 2026 · Bản quyền thuộc quản lý Đông A</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Về đầu trang" onPress={onTop} testID="student-footer-top" style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.7 : 1 })}>
            <Txt f="semibold" size={13} color={FOOT_TEXT}>Về đầu trang</Txt>
            <ArrowUp size={16} color={FOOT_GOLD} strokeWidth={2.4} />
          </Pressable>
        </View>
      </View>
    </View>
    </>
  );
}

/** Khoảng trống nhỏ nhất giữa hai mục (và ở hai đầu) khi dàn đều */
const NAV_GAP = 10;

/**
 * Cột Mục học tập (13/12/2026, người dùng: "đổi lại này đi quá nhạt chưa phù hợp với background tổng"; 12/12 là nền bình minh nhạt, trước đó màu tán cây):
 * nền là chính bầu trời của nền mây phía sau (đổi theo bậc danh hiệu như nền – trời xanh đậm ở trên, nhạt dần xuống, chân cột có mây trắng), viền phải đỏ son
 * chỉ vàng, tên cột là băng đỏ chữ vàng như thanh đầu, các mục là thẻ trắng đậm viền trên nền trời. Quanh các mục có vầng nắng trắng / vàng trôi rất chậm và
 * thỉnh thoảng một vệt nắng lướt từ trên xuống. Chỉ đổi transform / opacity, cùng nhịp 100 ms với mây (`sync`). Máy không có card đồ họa (mức chuyển động dưới 2)
 * hoặc bật giảm chuyển động thì các vầng sáng đứng yên, không có vệt nắng.
 */
const sideBg = (level: number): string => {
  const t = SKIES[Math.max(0, Math.min(SKIES.length - 1, level))];
  return [
    // mây trắng ở chân cột, như các tầng mây của nền
    'radial-gradient(62% 9% at 18% 100%, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.96) 62%, rgba(255, 255, 255, 0) 64%)',
    'radial-gradient(70% 12% at 86% 100%, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.9) 62%, rgba(255, 255, 255, 0) 64%)',
    'radial-gradient(120% 30% at 100% 0%, rgba(255, 236, 170, 0.55) 0%, rgba(255, 236, 170, 0) 70%)',
    `linear-gradient(180deg, ${t.sky[0]} 0%, ${t.sky[1]} 30%, ${t.tiers[1]} 66%, ${t.tiers[3]} 100%)`,
  ].join(', ');
};
const GLOWS = [
  { color: 'rgba(255, 255, 255, 0.72)', top: '-18%', left: -90, ms: 11000, dx: 48, dy: 40 },
  { color: 'rgba(255, 214, 120, 0.6)', top: '20%', left: 96, ms: 13000, dx: -50, dy: 36 },
  { color: 'rgba(255, 255, 255, 0.6)', top: '46%', left: -76, ms: 12000, dx: 44, dy: -40 },
] as const;
const SUN_SWEEP: Keyframe[] = [{ transform: 'translateY(0%)' }, { transform: 'translateY(480%)', offset: 0.3 }, { transform: 'translateY(480%)' }];
/** vùng vầng sáng mờ dần ở mép dưới: vầng sáng không bị cắt thành một đường ngang dưới mục cuối */
const GLOW_FADE = 'linear-gradient(180deg, #000 0%, #000 58%, rgba(0, 0, 0, 0) 100%)';
const DawnGlow: React.FC<{ still: boolean }> = ({ still }) => (
  <View pointerEvents="none" testID="student-subnav-glow"
    style={{ position: 'absolute', left: -11, right: -11, top: -14, bottom: -120, overflow: 'hidden', WebkitMaskImage: GLOW_FADE, maskImage: GLOW_FADE } as ViewStyle}>
    {GLOWS.map((g, i) => (
      <Loop key={i} off={still} sync tick={100} ms={g.ms}
        frames={[
          { transform: 'translate(0px, 0px) scale(1)', opacity: 1, easing: 'ease-in-out' },
          { transform: `translate(${g.dx}px, ${g.dy}px) scale(1.22)`, opacity: 0.6, offset: 0.5, easing: 'ease-in-out' },
          { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
        ]}
        style={{ position: 'absolute', top: g.top, left: g.left, width: 250, height: 250, borderRadius: 125, opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }],
          backgroundImage: `radial-gradient(circle, ${g.color} 0%, rgba(255, 255, 255, 0) 70%)` } as ViewStyle} />
    ))}
    {still ? null : (
      <Loop sync tick={100} ms={9000} frames={SUN_SWEEP}
        style={{ position: 'absolute', left: 0, right: 0, top: '-26%', height: '26%',
          backgroundImage: 'linear-gradient(180deg, rgba(255, 238, 180, 0) 0%, rgba(255, 238, 180, 0.9) 50%, rgba(255, 238, 180, 0) 100%)' } as ViewStyle} />
    )}
  </View>
);
/** Chiều cao khoảng trời có mặt trời / trăng ở cột Mục học tập */
const SIDE_SKY_H = 150;
/** Vệt sáng lướt qua mục đang chọn như ruy-băng của sân khấu vinh danh ở trang chủ: lướt 1,6 giây rồi nghỉ */
const ITEM_SHINE: Keyframe[] = [{ transform: 'translateX(0%)' }, { transform: 'translateX(360%)', offset: 0.27 }, { transform: 'translateX(360%)' }];

/** Số đo thanh đầu ở màn trước. Mỗi lần chuyển mục là một màn mới: có sẵn số đo thì không xếp tạm hai hàng rồi mới về một hàng (máy yếu thấy cả trang giật lên xuống) */
let lastFit = { row: 0, logo: 0, right: 0, need: 0 };
/** Chỗ của từng mục trên dải đầu trang (điện thoại vuốt ngang): màn mới cuộn sẵn tới mục đang mở, dải không nhảy về đầu */
const tabX: Partial<Record<string, number>> = {};

export function StudentWorkspace<T extends string>({
  session, nav, active, onSelect, onPrimary, primaryActive, primaryCounts = {}, showSubNav = true, extra, schoolName, children, home, avatar, roleLine, profileAvatar, profileExtra,
}: {
  session: Session; nav: ReadonlyArray<NavLeaf<T>>; active: T; onSelect: (tab: T) => void;
  onPrimary: (id: PrimarySection) => void; primaryActive: PrimarySection; primaryCounts?: Partial<Record<PrimarySection, number>>; showSubNav?: boolean;
  extra?: ReactNode; schoolName?: string; children: ReactNode; home: SagaHome | null;
  avatar?: ReactNode; roleLine?: ReactNode; profileAvatar?: ReactNode; profileExtra?: ReactNode;
}) {
  const { width, height } = useWindowDimensions();
  const wide = width >= 1080;
  const phone = width < 760;
  const sideW = wide ? 264 : 232;
  // hiệu ứng của cột Mục học tập theo mức chuyển động của trang trí trên nền mây: dưới mức 2 (máy không có card đồ họa, giảm chuyển động) thì đứng yên
  const sideStill = useDecorGear('student') < 2;
  const sky = useContext(SkyContext);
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
  // điện thoại (hoặc máy tính bảng hẹp): thanh mục dài hơn màn hình nên cuộn tới mục đang mở
  const bar = useRef<ScrollViewInstance | null>(null);
  const reveal = useCallback((x: number | undefined): void => { if (x !== undefined) bar.current?.scrollTo({ x: Math.max(0, x - 72), animated: false }); }, []);
  useLayoutEffect(() => { reveal(tabX[primaryActive]); }, [primaryActive, reveal]);
  // đo bề ngang thật: hàng đầu, logo, cụm tài khoản và từng mục (mục không co lại nên bề ngang không phụ thuộc chỗ đặt)
  const [fit, setFit] = useState(lastFit);
  useEffect(() => { lastFit = fit; }, [fit]);
  const put = (key: keyof typeof lastFit, w: number): void => setFit((f) => (f[key] === w ? f : { ...f, [key]: w }));
  /**
   * mục gọn hơn để vẫn đủ một hàng với logo. 13/12/2026: thanh có 8 mục (thêm Tin nhắn) – mục gọn ở mọi màn máy tính dưới 1680 px (đo: 8 mục cỡ thường cần 1132 px,
   * màn 1600 px chỉ còn 1111 px), khoảng cách giữa các mục và lề trong nhỏ lại, chữ và biểu tượng giữ cỡ; laptop 1366 px cần 931 / 953 px
   */
  const tight = !phone && width < 1680;
  const navGap = tight ? 4 : NAV_GAP;
  const sizes = useRef<Partial<Record<string, number>>>({});
  const measure = (id: string, w: number): void => {
    sizes.current[id] = w;
    const all = PRIMARY.map((p) => sizes.current[p.id]);
    if (all.every((x) => x !== undefined)) put('need', all.reduce<number>((a, b) => a + (b ?? 0), 0) + navGap * (PRIMARY.length + 1));
  };
  const padH = wide ? 18 : 10;
  const rowGap = wide ? 12 : 6;
  const room = fit.row - padH * 2 - fit.logo - fit.right - rowGap * 2;
  /** các mục nằm cùng hàng với logo khi đủ chỗ (lần đầu chưa đo xong thì đoán theo bề ngang màn hình) */
  const inline = !phone && (fit.need > 0 && fit.row > 0 ? fit.need <= room : width >= 1340);
  const badge = (count: number | undefined, color: string, float = phone): ReactNode => (count !== undefined && count > 0 ? (
    <View style={{ position: float ? 'absolute' : 'relative', top: float ? -4 : undefined, right: float ? -10 : undefined, borderRadius: 12, minWidth: 24, minHeight: 24, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: color, borderWidth: 2, borderColor: S.white }}>
      <Txt f="heavy" size={11.5} color="#ffffff">{count > 99 ? '99+' : count}</Txt>
    </View>
  ) : null);

  // nền trời nhạt cho mọi mục (kể cả phần trang kéo quá đà trên trình duyệt)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.style.backgroundColor = K.skyMist;
    document.body.style.backgroundColor = K.skyMist;
    document.body.style.margin = '0';
  }, []);

  const primaryNav = (
    <ScrollView ref={bar} horizontal showsHorizontalScrollIndicator={false} testID="student-primary-nav" accessibilityRole="tablist" accessibilityLabel="Điều hướng chính"
      style={inline ? { flex: 1, minWidth: 0 } : { flexGrow: 0 }}
      contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: phone ? 'flex-start' : 'space-evenly', gap: phone ? 4 : navGap, paddingVertical: 4, paddingHorizontal: phone ? 10 : inline ? 0 : padH }}>
      {PRIMARY.map(({ id, label, icon: Icon, color }) => {
        const selected = id === primaryActive;
        const icon3d = PRIMARY_3D_ICON[id];
        const count = primaryCounts[id];
        return (
          <Pressable key={id} testID={`student-primary-${id}`} accessibilityRole="tab" accessibilityLabel={count ? `${label}, ${count} ${id === 'tin-nhan' ? 'tin chưa đọc' : 'lời mời mới'}` : label} accessibilityState={{ selected }}
            onPress={() => onPrimary(id)} onLayout={(e) => { const { x, width: w } = e.nativeEvent.layout; tabX[id] = x; measure(id, w); if (selected) reveal(x); }}
            style={({ pressed }) => ({
              flexShrink: 0, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: phone ? 5 : tight ? 4 : 7,
              paddingLeft: phone ? 5 : tight ? 4 : 7, paddingRight: phone ? 9 : tight ? 7 : 13, borderRadius: 16,
              borderWidth: 2, borderBottomWidth: selected ? 4 : 2,
              borderColor: selected ? color : 'transparent',
              backgroundColor: selected ? `${color}1a` : pressed ? K.skySoft : 'transparent',
            })}>
            {icon3d ? (
              <Image
                source={icon3d}
                style={[
                  { width: phone ? 27 : tight ? 26 : 30, height: phone ? 27 : tight ? 26 : 30, transform: [{ scale: selected ? 1.08 : 1 }] },
                  Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 2px 4px rgba(20, 50, 70, 0.22))' } as object) : null,
                ]}
                resizeMode="contain"
              />
            ) : <Icon size={20} strokeWidth={2.5} color={color} />}
            <Txt f="heavy" size={phone || tight ? 13.5 : 14} color={selected ? K.ink : K.inkSoft} numberOfLines={1}>{label}</Txt>
            {badge(count, K.red, false)}
          </Pressable>
        );
      })}
    </ScrollView>
  );

  // cột Mục học tập kiểu bình minh khi đã vào lớp (màn máy tính; 12/12/2026 thay màu tán cây). Trên web cột nằm trong phần cuộn của trang (PageSideContext)
  // để chân trang tràn hết bề ngang; khung kéo dài hết nội dung, tên mục dính ở đầu màn hình khi cuộn
  const column = showSubNav && !phone ? (
    <View
      testID="student-class-subnav"
      style={[{
        width: sideW, flexShrink: 0, backgroundColor: SKIES[sky?.level ?? 0].sky[1],
        borderRightWidth: 4, borderRightColor: K.red,
        paddingTop: 14, paddingBottom: WEB ? 28 + cloudEdgeHeight(width) : 14, paddingHorizontal: 11, // chừa chỗ cho viền mây và thuyền chèo của chân trang để không che nút cuối
      }, WEB ? ({ backgroundImage: sideBg(sky?.level ?? 0), boxShadow: `inset -3px 0 0 ${K.gold}` } as object) : null]}>
      <View style={[{ gap: 11 }, WEB ? ({ position: 'sticky', top: 14, maxHeight: Math.max(220, height - 170) } as object) : { flex: 1 }]}>
        {WEB ? <DawnGlow still={sideStill} /> : null}
        <View
          style={{
            backgroundColor: K.red,
            borderRadius: 11, borderWidth: 2, borderColor: K.gold, borderBottomWidth: 4, borderBottomColor: K.redDeep,
            paddingHorizontal: 12, paddingVertical: 7,
            ...(WEB ? ({ boxShadow: '0 3px 10px rgba(110, 20, 10, 0.28)' } as object) : {}),
          }}>
          <Txt f="heavy" size={13} color="#ffe39a" style={{ letterSpacing: 1.3 }}>MỤC HỌC TẬP</Txt>
        </View>
        <ScrollView ref={strip} showsVerticalScrollIndicator={false} testID="student-tabs" accessibilityRole="tablist" accessibilityLabel="Các mục học tập trong lớp"
          style={WEB ? { flexGrow: 0, flexShrink: 1 } : { flex: 1 }} contentContainerStyle={{ gap: 7, paddingBottom: 14 }}>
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
                  borderColor: selected ? color : '#ffffff',
                  borderBottomColor: selected ? color : K.skyDeep,
                  borderLeftColor: selected ? color : '#ffffff',
                  backgroundColor: selected ? '#fffaf0' : pressed ? K.skySoft : '#ffffff',
                  transform: [{ translateY: pressed ? 1 : 0 }],
                  overflow: 'hidden',
                  ...(Platform.OS === 'web'
                    ? ({ boxShadow: selected ? '0 6px 16px rgba(20, 70, 100, 0.34)' : '0 3px 8px rgba(20, 70, 100, 0.22)' } as object)
                    : {}),
                })}>
                {/* vẽ trước biểu tượng và chữ nên nằm dưới */}
                {WEB && selected && !sideStill ? (
                  <Loop sync tick={100} ms={6000} frames={ITEM_SHINE} pointerEvents="none" testID="student-nav-shine"
                    style={{ position: 'absolute', top: 0, bottom: 0, left: '-40%', width: '40%', backgroundImage: 'linear-gradient(100deg, rgba(255, 236, 170, 0) 0%, rgba(255, 236, 170, 0.6) 50%, rgba(255, 236, 170, 0) 100%)' } as ViewStyle} />
                ) : null}
                {icon3d ? (
                  <View style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Image
                      source={icon3d}
                      style={[
                        { width: 40, height: 40, transform: [{ scale: selected ? 1.07 : 1 }] },
                        Platform.OS === 'web' ? ({ filter: 'drop-shadow(0 3px 4px rgba(20, 50, 70, 0.26))' } as object) : null,
                      ]}
                      resizeMode="contain"
                    />
                  </View>
                ) : (
                  <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'rgba(0,0,0,0.24)', flexShrink: 0 }}>
                    <Icon size={19} strokeWidth={2.5} color="#ffffff" />
                  </View>
                )}
                <Txt f={selected ? 'heavy' : 'bold'} size={16} color={selected ? K.ink : K.inkSoft} numberOfLines={1} style={{ flex: 1 }}>
                  {label}
                </Txt>
                {badge(count, color)}
              </Pressable>
            );
          })}
        </ScrollView>
        {/* mặt trời / trăng theo giờ (13/12/2026): chỉ khi còn đủ chỗ dưới các mục, không bao giờ làm các mục phải cuộn */}
        {WEB && Math.max(220, height - 170) >= 50 + nav.length * 63 + 25 + SIDE_SKY_H ? <SideSky width={sideW - 22} height={SIDE_SKY_H} /> : null}
      </View>
    </View>
  ) : null;

  return (
    <View testID="student-workspace" style={{ flex: 1, backgroundColor: S.canvas }}>
      <View testID="student-topbar" accessibilityLabel={schoolName ?? 'Không gian học sinh Đông A'} style={{ backgroundColor: S.white }}>
        <View onLayout={(e) => put('row', e.nativeEvent.layout.width)}
          style={{ minHeight: phone ? 62 : 68, paddingVertical: 6, paddingHorizontal: padH, flexDirection: 'row', alignItems: 'center', gap: rowGap }}>
          <Pressable accessibilityRole="link" accessibilityLabel="Về trang chủ Đông A" onPress={() => onPrimary('trang-chu')} testID="student-go-home" style={{ flexShrink: 0 }}
            onLayout={(e) => put('logo', e.nativeEvent.layout.width)}>
            <BrandLogo compact={width < 1240} brand={brand} />
          </Pressable>
          {inline ? primaryNav : <View style={{ flex: 1 }} />}
          <View testID="student-account-cluster" onLayout={(e) => put('right', e.nativeEvent.layout.width)}
            style={{ flexShrink: 0, alignItems: 'flex-end', gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{extra}</View>
              <Pressable testID="student-profile-open" accessibilityRole="button" accessibilityLabel="Hồ sơ cá nhân (đổi mật khẩu trong hồ sơ)" onPress={() => setProfile(true)} style={{ minHeight: 44, minWidth: 44, marginVertical: -3, marginHorizontal: -4, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {avatar ?? <Avatar name={session.user.full_name} uri={session.user.avatar_url} size={34} />}
                {width >= 1500 ? <View style={{ maxWidth: 184 }}><Txt f="bold" size={13} numberOfLines={1}>{session.user.full_name}</Txt>{roleLine ?? <Txt size={11} color={S.muted}>Nhà khám phá</Txt>}</View> : null}
              </Pressable>
              {phone ? null : <Pressable testID="student-logout" accessibilityRole="button" accessibilityLabel="Đăng xuất" onPress={() => session.logout()} style={({ pressed }) => ({ minWidth: 40, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? S.line : S.canvas, borderWidth: 2, borderColor: S.line })}><LogOut size={17} color={S.muted} /></Pressable>}
            </View>
            {/* giữ sẵn chỗ khi đang tải để thanh đầu không nhảy */}
            <View style={{ minHeight: 22, paddingRight: phone ? 0 : 10 }}>{home ? <LearnerStats home={home} bare compact onHearts={() => openSupport({ go: onPrimary })} /> : null}</View>
          </View>
        </View>
        {inline ? null : <View testID="student-primary-row" style={{ borderTopWidth: phone ? 0 : 1, borderTopColor: S.line }}>{primaryNav}</View>}
      </View>
      {/* dải thảm đỏ viền vàng như sân Hoàng thành ở trang chủ */}
      <View pointerEvents="none" testID="student-carpet-strip" style={{ height: 9, backgroundColor: K.red, borderTopWidth: 3, borderTopColor: K.gold, borderBottomWidth: 1.5, borderBottomColor: K.redDeep }} />
      <View style={{ flex: 1, minHeight: 0, flexDirection: 'row' }}>
        {WEB ? null : column}
        <View
          testID="student-sky-bg"
          style={{ flex: 1, minHeight: 0, minWidth: 0, backgroundColor: K.skyMist }}>
          {sky ? <SkyStage level={sky.level} inset={WEB && column ? sideW : 0} bus={sky.bus} /> : null}
          <PageSideContext.Provider value={WEB ? column : null}>{children}</PageSideContext.Provider>
        </View>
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
      {sky ? <CloudGate user={session.user.id} level={sky.level} rise={sky.rise} ready={home !== null} /> : null}
      {profile ? <ProfileSheet onClose={() => setProfile(false)} load={loadProfile} save={saveProfile} upload={uploadAvatar} onSaved={session.updateUser} avatar={profileAvatar} extra={profileExtra}>
        {/* tab Đăng nhập và bảo mật như của quản trị (02/01/2027): xác thực hai lớp, rồi đổi mật khẩu */}
        <View style={{ gap: 12 }}>
          <AccountSecurity session={session} />
          <Btn title="Đổi mật khẩu" icon={KeyRound} tone="giay" onPress={() => { setProfile(false); session.changePassword(); }} />
          {phone ? <Btn title="Đăng xuất" icon={LogOut} tone="giay" onPress={() => { setProfile(false); session.logout(); }} /> : null}
        </View>
      </ProfileSheet> : null}
    </View>
  );
}
