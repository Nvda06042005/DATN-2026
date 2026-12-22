/**
 * Các khối của trang chủ công khai: bố cục kiểu Papumba (chữ trắng khổng lồ ở giữa, nav viên thuốc trắng, khối màu bão hòa xen kẽ, khung máy tính bảng,
 * gallery chiến dịch xoay dạng barrel, thẻ lời ông cha nhiều màu) nhưng hình ảnh và màu sắc lấy từ cuộc kháng chiến chống quân Nguyên – Mông thời Trần:
 * cảnh thành Thăng Long – thuyền chiến – bãi cọc Bạch Đằng, đỏ son, vàng, lam sông, giấy dó, họa tiết sóng nước và ấn đỏ.
 * Nội dung lịch sử đối chiếu Wikipedia tiếng Việt "Chiến tranh Nguyên Mông – Đại Việt" và ba bài chi tiết từng lần; số liệu lấy thẳng từ dữ liệu game.
 * Khối luôn tối/sáng cố định dùng màu `trang`/`dem`; toàn bộ trang dùng bảng màu sáng.
 * 06/12/2026 (người dùng gửi ảnh góc phải khung đầu): cả trang theo gam cảnh Hoàng thành – trời xanh, mây trắng, tán cây xanh rừng, gạch vàng,
 * thảm đỏ, mây xoáy xanh sông (`SKY_COURT`, `HOME_PALETTE` ở constants/theme.ts); đã xóa khối "Khám phá Đông A – Nơi học sinh khám phá lịch sử"
 * (mục Tính năng) và sân khấu Bảng vàng; "Chín màn chiến dịch" và "Ba lần kháng chiến" theo 13 chặng và bản đồ của trang học sinh.
 * 08/12/2026 (người dùng: "áp dụng bên trang chủ luôn", rồi "áp dụng toàn bộ trang chủ, điều khoản, câu hỏi thường gặp"): nền là bầu trời tầng mây của trang học sinh, đứng yên sau trang cuộn
 * (`SkyStage home` ở app/index.tsx và components/info-page.tsx). Mọi khối trong suốt (`SkyBand`): thẻ nằm thẳng trên mây, chữ rời nằm trên tấm trắng `SkyPlate`, khu trưng bày và lời mời cuối trang
 * là khung viền vàng `SkyFrame`. Không còn dải ngăn giữa các khối vì nền liền một mảnh.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path as SvgPath } from 'react-native-svg';
import {
  ArrowDown, ArrowRight, CalendarDays, Joystick, Landmark, MapPin, Milestone, Music, Quote, Sword,
  Trophy, Users, X, ZoomIn, ArrowUp, ArrowUpRight, FileSpreadsheet, Plus, Menu,
} from 'lucide-react-native';
import { BrandLogo, CornerSwirls, CourtBackdrop, PatternOverlay, VietnamFlag } from '@/components/art';
import { Txt } from '@/components/ui';
import { HomeVideo } from '@/components/home-video';
import { GallerySection, TranShowcase, TrangNguyenSection } from '@/components/home-hall';
import { ClosingTitle, HERO_INK, HeroTitle } from '@/components/hero-title';
import { HALL_ART } from '@/components/portal/HallMedia';
import { CloudEdge, cloudEdgeHeight } from '@/components/portal/CloudSky';
import { SectionHeading, SkyFrame, SkyMist, SkyPlate } from '@/components/section-heading';
import { PhaseGallery } from '@/components/phase-gallery';
import { CAMPAIGNS, SAGA_STAGES, STAGE_KIND_LABEL, STAGE_SPOT } from '@/constants/campaigns';
import { FAQ_HOME } from '@/constants/faq';
import { SKY_COURT as K, type Palette } from '@/constants/theme';
import { Bob, Lift, Loop, Reveal, useScrollY } from '@/components/motion';
import { clipUri } from '@/lib/story-voice';
import { useReduceMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import type { IconType } from '@/types/game';

export const MAX_W = 1120;
/** Bề ngang tối đa của nội dung trên nền mây; hai lề còn lại là cảnh thời Trần */
export const SKY_W = 1080;
const WEB = Platform.OS === 'web';
/** Chiều cao thanh điều hướng nổi (64) cộng khoảng cách trên (16); khối đầu trang chừa chỗ này */
export const HEADER_SPACE = 80;

/** Đích cuộn của liên kết neo chừa chỗ cho thanh điều hướng cố định */
const ANCHOR = (WEB ? { scrollMarginTop: 88 } : null) as unknown as ViewStyle;

/**
 * Các phần có neo: label dùng ở chân trang, short là nhãn ngắn trên thanh điều hướng (thứ tự phải trùng thứ tự trên trang để mục đang xem đúng).
 * 27/11/2026: "Danh tướng" là khu Bậc danh hiệu / Nhân vật thời Trần (khối "Các vị vua thời Trần" cũ đã xóa) – bấm thì mở thẻ Nhân vật.
 * 06/12/2026: bỏ mục "Tính năng" cùng khối "Nơi học sinh khám phá lịch sử".
 */
export const NAV = [
  { id: 'danh-tuong', label: 'Danh tướng', short: 'Danh tướng' },
  { id: 'khang-chien', label: 'Ba lần kháng chiến', short: 'Kháng chiến' },
  { id: 'cach-hoat-dong', label: 'Cách hoạt động', short: 'Cách hoạt động' },
  { id: 'cau-hoi', label: 'Câu hỏi thường gặp', short: 'Câu hỏi thường gặp' },
] as const;

// ---------------------------------------------------------------------- dữ liệu nội dung
/**
 * Thông tin tóm tắt mỗi cuộc kháng chiến, viết theo Wikipedia tiếng Việt: hộp thông tin và nội dung của ba bài "Chiến tranh Nguyên Mông – Đại Việt lần 1/2/3".
 * Lần 1 là quân Mông Cổ (nhà Nguyên lập sau, năm 1271); hai lần sau là quân Nguyên. Số quân là ước tính trong hộp thông tin, các bài và sách sử chép khác nhau.
 */
const CAMPAIGN_FACTS: Record<1 | 2 | 3, { time: string; enemy: string; lead: string; force: string; key: string; result: string }> = {
  1: {
    time: 'Từ tháng 12/1257 đến tháng 1/1258',
    enemy: 'Quân Mông Cổ do Ngột Lương Hợp Thai chỉ huy cùng con trai là A Truật và tướng Triệt Triệt Đô, có hàng binh Đại Lý đi trước',
    lead: 'Vua Trần Thái Tông cùng Thái tử Trần Hoảng (sau là vua Trần Thánh Tông), Thái sư Trần Thủ Độ; các tướng Lê Phụ Trần, Hà Bổng',
    force: 'Đại Việt khoảng 60.000 quân; Mông Cổ khoảng 30.000 quân (khoảng 10.000 kỵ binh Mông Cổ và 20.000 quân Đại Lý)',
    key: 'Quân Trần thất lợi ở Bình Lệ Nguyên (17/1/1258) và Phù Lỗ (18/1), chủ động rút khỏi Thăng Long theo kế vườn không nhà trống; ngày 24 tháng Chạp (29/1/1258) phản công, đánh bại quân Mông Cổ ở Đông Bộ Đầu; quân Mông Cổ tháo chạy về Vân Nam và bị Hà Bổng tập kích ở Quy Hóa',
    result: 'Đại Việt chiến thắng; quân Mông Cổ rút về Vân Nam',
  },
  2: {
    time: 'Từ tháng 1 đến tháng 6/1285',
    enemy: 'Quân Nguyên chia ba đạo: đạo chủ lực do Thoát Hoan (Trấn Nam vương) và A Lý Hải Nha chỉ huy, vào qua Lạng Sơn; đạo của Nasirud Din từ Vân Nam; đạo của Toa Đô từ Chiêm Thành đánh lên từ phía nam; các tướng khác có Ô Mã Nhi, Lý Hằng',
    lead: 'Thượng hoàng Trần Thánh Tông, vua Trần Nhân Tông, Quốc công Tiết chế Trần Quốc Tuấn; các tướng Trần Quang Khải, Trần Nhật Duật, Trần Bình Trọng, Phạm Ngũ Lão',
    force: 'Đại Việt khoảng 200.000 – 300.000 quân và dân phu; quân Nguyên khoảng 500.000 quân và dân phu',
    key: 'Sau Hội nghị Bình Than và Hội nghị Diên Hồng, quân Nguyên vượt biên giới (27/1/1285) và chiếm Thăng Long sau trận 17 – 18/2; Trần Bình Trọng chặn giặc ở Đà Mạc; vua Trần rút vào Thanh Hóa rồi phản công: thắng ở Hàm Tử, Chương Dương, giải phóng Thăng Long, diệt quân Toa Đô ở Tây Kết (24/6/1285)',
    result: 'Quân Đại Việt chiến thắng, quân Nguyên phải rút lui',
  },
  3: {
    time: 'Từ tháng 12/1287 đến tháng 4/1288',
    enemy: 'Quân Nguyên do Thoát Hoan làm tổng tư lệnh, chia ba cánh: cánh của Ái Lỗ từ Vân Nam, cánh chủ lực của Thoát Hoan từ phía đông bắc, thủy quân của Ô Mã Nhi và Phàn Tiếp cùng đoàn thuyền lương của Trương Văn Hổ',
    lead: 'Thượng hoàng Trần Thánh Tông, vua Trần Nhân Tông, Quốc công Tiết chế Trần Quốc Tuấn; các tướng Trần Khánh Dư, Trần Nhật Duật, Phạm Ngũ Lão, Nguyễn Khoái, Đỗ Hành',
    force: 'Đại Việt khoảng 200.000 – 300.000 quân chính quy và dân binh; quân Nguyên khoảng 300.000 – 500.000 (James A. Anderson ước tính 170.000 quân chính quy)',
    key: 'Đoàn thuyền lương của Trương Văn Hổ bị tiêu diệt ở Vân Đồn (cuối 12/1287 – đầu 1/1288), quân Nguyên thiếu lương nên Thoát Hoan rút khỏi Thăng Long rồi quyết định rút quân; sáng 9/4/1288 thủy quân Ô Mã Nhi vào sông Bạch Đằng, vấp cọc ngầm và bị tiêu diệt',
    result: 'Quân Đại Việt toàn thắng, quân Mông Nguyên phải rút lui; đến 19/4/1288 bộ binh Thoát Hoan mới thoát khỏi biên giới về Tư Minh',
  },
};

/** Chữ phụ và đường kẻ của các khối nền sáng: xanh mực của gam cảnh Hoàng thành (06/12/2026) */
export const INK_SOFT = 'rgba(31, 51, 40, 0.8)';
export const INK_LINE = 'rgba(31, 51, 40, 0.14)';

/** Thẻ trắng trên nền mây: gần như đục để vân mây không lẫn vào chữ */
export const SKY_CARD = { backgroundColor: 'rgba(255, 255, 255, 0.96)', borderColor: K.line, boxShadow: '0 12px 30px rgba(28, 93, 122, 0.16)' } as unknown as ViewStyle;

/** Mô tả ngắn trên thẻ chọn: không ghi số quân Nguyên lần 2 vì sử liệu chép khác nhau (Toàn thư 50 vạn, Nguyên sử 30 vạn kể cả dân phu) */
const CAMPAIGN_BLURB: Record<1 | 2 | 3, string> = {
  1: 'Từ Bình Lệ Nguyên đến Đông Bộ Đầu',
  2: 'Phá gọng kìm Bắc – Nam, giải phóng Thăng Long',
  3: 'Từ Vân Đồn đến Bạch Đằng',
};

/** Ba trận đại thắng của nhà Trần */
const VICTORIES = [
  { war: 'Lần 1 · quân Mông Cổ', year: '1258', place: 'Đông Bộ Đầu', result: 'Quân Mông Cổ bỏ Thăng Long, rút về nước' },
  { war: 'Lần 2 · quân Nguyên', year: '1285', place: 'Hàm Tử – Chương Dương', result: 'Giải phóng Thăng Long, diệt quân Toa Đô ở Tây Kết' },
  { war: 'Lần 3 · quân Nguyên', year: '1288', place: 'Bạch Đằng', result: 'Thủy quân Nguyên bị tiêu diệt, sáng 9/4/1288' },
] as const;

/** Lời ông cha, như trong dữ liệu game; riêng câu của Trần Thủ Độ (lần 1) và "Đánh!" (lần 2) viết theo Wikipedia, dẫn từ Đại Việt sử ký toàn thư */
const QUOTES = [
  { text: 'Ta thà làm ma nước Nam, chứ không thèm làm vương đất Bắc!', who: 'Trần Bình Trọng', note: 'khi bị giặc bắt và dụ hàng, 1285' },
  { text: 'Đầu thần chưa rơi xuống đất, bệ hạ đừng lo gì khác.', who: 'Trần Thủ Độ', note: 'khi vua hỏi kế sau trận Bình Lệ Nguyên, 1258' },
  { text: 'Phá cường địch, báo hoàng ân', who: 'Trần Quốc Toản', note: 'sáu chữ vàng thêu trên lá cờ của ông, 1285' },
  { text: 'Đánh!', who: 'Các phụ lão', note: 'cùng đáp “như từ một miệng” ở Hội nghị Diên Hồng' },
] as const;

// ---------------------------------------------------------------------- nền tảng giao diện
/** Cỡ biểu tượng theo cỡ chữ đi kèm (1,25 lần) để biểu tượng và chữ luôn đồng bộ */
const iconPx = (text: number) => Math.round(text * 1.25);
/** Chiều cao một dòng chữ của Txt thường */
const lineH = (text: number) => Math.round(text * 1.45);

const shadow = (c: Palette, level: 'sm' | 'lg') =>
  ({ boxShadow: level === 'sm' ? `0 1px 2px ${c.bong}, 0 8px 24px ${c.bong}` : `0 28px 64px ${c.bong}, 0 8px 24px ${c.bong}` }) as unknown as ViewStyle;

/** Biểu tượng nét mảnh 1,75 nằm trong ô cao bằng một dòng chữ nên luôn thẳng hàng với dòng đầu */
const Ico: React.FC<{ icon: IconType; text: number; color: string }> = ({ icon: Icon, text, color }) => (
  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: lineH(text), justifyContent: 'center' }}>
    <Icon size={iconPx(text)} color={color} strokeWidth={1.75} />
  </View>
);

/** Thẻ bo tròn lớn, viền mảnh, bóng nhẹ */
const Panel: React.FC<{ children: React.ReactNode; pad?: number; style?: StyleProp<ViewStyle> }> = ({ children, pad = 24, style }) => {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.the, borderRadius: 28, borderWidth: 1, borderColor: c.bienXanh, padding: pad }, shadow(c, 'sm'), style]}>{children}</View>;
};

/** den/trang dùng trên nền màu (nút đen, nút trắng như huy hiệu cửa hàng); son/xanh dùng trên thẻ */
type CtaTone = 'den' | 'trang' | 'son' | 'xanh' | 'muc' | 'logo';

/** Nút viên thuốc bo tròn, cao tối thiểu 44 */
export const Cta: React.FC<{ title: string; onPress: () => void; tone?: CtaTone; icon?: IconType; arrow?: boolean; lg?: boolean; label?: string; testID?: string }> = ({
  title, onPress, tone = 'den', icon, arrow = false, lg = false, label, testID,
}) => {
  const { c } = useTheme();
  const t = {
    den: { bg: c.den, fg: c.trang, bd: c.kinhVien },
    trang: { bg: c.trang, fg: c.dem, bd: c.trang },
    son: { bg: c.son, fg: c.trang, bd: c.son },
    xanh: { bg: c.xanhMuc, fg: c.the, bd: c.xanhMuc },
    muc: { bg: c.logoInk, fg: c.logoPaper, bd: c.logoInk },
    logo: { bg: c.logoRed, fg: c.logoPaper, bd: c.logoRed },
  }[tone];
  const text = lg ? 18 : 15;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      testID={testID}
      style={(s) => {
        const { pressed, hovered } = s as typeof s & { hovered?: boolean };
        return [
          {
            alignSelf: 'flex-start', minHeight: lg ? 60 : 44, paddingHorizontal: lg ? 30 : 20, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
            backgroundColor: t.bg, borderWidth: 1.5, borderColor: t.bd, opacity: pressed ? 0.9 : 1, transform: [{ translateY: pressed ? 1 : hovered ? -2 : 0 }],
          },
          shadow(c, 'sm'),
        ];
      }}
    >
      {icon && <Ico icon={icon} text={text} color={t.fg} />}
      <Txt f="heavy" size={text} color={t.fg}>
        {title}
      </Txt>
      {arrow && <Ico icon={ArrowRight} text={text} color={t.fg} />}
    </Pressable>
  );
};

/** Khối trong suốt trên nền mây. `top` thay khoảng đệm phía trên (trang thông tin chừa chỗ cho thanh điều hướng nổi), `foot` chừa thêm ở đáy cho viền mây của chân trang */
export const SkyBand: React.FC<{ id?: string; wide: boolean; top?: number; foot?: number; onSection?: (id: string, y: number) => void; children: React.ReactNode }> = ({ id, wide, top = wide ? 64 : 40, foot = 0, onSection, children }) => (
  <View id={id} onLayout={id && onSection ? (e) => onSection(id, e.nativeEvent.layout.y) : undefined} style={[{ width: '100%' }, id ? ANCHOR : null]}>
    <View style={{ width: '100%', maxWidth: SKY_W + 32, alignSelf: 'center', paddingHorizontal: 16, gap: wide ? 30 : 22, paddingTop: top, paddingBottom: (wide ? 64 : 40) + foot }}>{children}</View>
  </View>
);

// ---------------------------------------------------------------------- thanh điều hướng
/** Các mục trên thanh điều hướng: "Trang chủ" cuộn về đầu trang, còn lại cuộn tới phần có id tương ứng */
const NAV_ITEMS = [{ id: 'home', short: 'Trang chủ' }, ...NAV.map((n) => ({ id: n.id, short: n.short }))];

/**
 * Thanh điều hướng cố định: logo bên trái, cờ bên phải; co thành viên thuốc kính khi cuộn.
 * Trang chủ chỉ hiện menu sau khi cuộn. Màn hẹp dùng nút mở menu với đầy đủ liên kết.
 */
export const Header: React.FC<{
  width: number; scrollY: Animated.Value; stuck: boolean; active: string; go: (id: string) => void;
  /** Các mục menu; trang chủ dùng mặc định (sáu phần của trang), trang điều khoản và câu hỏi thường gặp truyền mục riêng */
  items?: ReadonlyArray<{ id: string; short: string }>;
  /** Nền phía sau thanh ở đầu trang là giấy kem (không phải ảnh tối): logo dùng chữ tối thay vì chữ trắng */
  paper?: boolean;
  /** Trang chủ giữ phần đầu thoáng: chỉ hiện điều hướng khi thanh đã co lại sau khi cuộn */
  revealOnScroll?: boolean;
}> = ({
  width, scrollY, stuck, active, go, items = NAV_ITEMS, paper = false, revealOnScroll = false,
}) => {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { height: windowHeight } = useWindowDimensions();
  const wide = WEB && width >= (items.length > 4 ? 1280 : 1100);
  const showNavigation = !revealOnScroll || stuck;
  const compactNav = width < 1440;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuVisible = menuOpen && showNavigation && !wide;
  const menuButton = useRef<ComponentRef<typeof Pressable>>(null);
  useEffect(() => { if (wide || !showNavigation) setMenuOpen(false); }, [wide, showNavigation]);
  useEffect(() => {
    if (!WEB || !menuOpen) return undefined;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [menuOpen]);
  const closeMenu = () => {
    setMenuOpen(false);
    menuButton.current?.focus();
  };
  const navigate = (id: string) => {
    closeMenu();
    go(id);
  };
  /** Thu gọn khoảng cách giữa các nút khi màn hình hẹp. */
  const small = width < 430;
  const clamp = { extrapolate: 'clamp' } as const;
  const maxWidth = scrollY.interpolate({ inputRange: [0, 120], outputRange: [1400, 1320], ...clamp });
  const height = scrollY.interpolate({ inputRange: [0, 80], outputRange: [64, 56], ...clamp });
  const marginTop = scrollY.interpolate({ inputRange: [0, 80], outputRange: [16, 8], ...clamp });
  // gần như đục, không dùng kính mờ (backdrop-filter): nền mây trôi phía sau, máy không có card đồ họa phải làm mờ lại ở mỗi nhịp
  const bg = scrollY.interpolate({ inputRange: [0, 60], outputRange: ['rgba(255,255,255,0)', 'rgba(255, 255, 255, 0.97)'], ...clamp });
  const border = scrollY.interpolate({ inputRange: [0, 60], outputRange: ['rgba(255,255,255,0)', c.bienXanh], ...clamp });
  const navBg = scrollY.interpolate({ inputRange: [0, 60], outputRange: [c.the, c.kinhDac], ...clamp });
  const roundBg = stuck ? 'rgba(255,255,255,0)' : c.the;
  const ring = stuck ? c.bienXanh : c.the;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, bottom: menuVisible ? 0 : undefined, left: 0, right: 0, zIndex: 40, alignItems: 'center', paddingHorizontal: 12, paddingTop: insets.top }}>
      {menuVisible && <Pressable accessibilityRole="button" accessibilityLabel="Đóng menu điều hướng" onPress={closeMenu} style={StyleSheet.absoluteFill} />}
      <Animated.View
        testID="home-header"
        style={{ width: '100%', maxWidth, height, marginTop, borderRadius: 999, borderWidth: 1, borderColor: border, backgroundColor: bg, paddingLeft: 10, paddingRight: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
      >
        <Pressable onPress={() => navigate('home')} accessibilityRole="link" accessibilityLabel="Về đầu trang" hitSlop={4} style={{ minHeight: 44, justifyContent: 'center' }}>
          <BrandLogo compact={width < 430} light={!stuck && !paper} paper={!stuck && paper} />
        </Pressable>
        {showNavigation && wide && (
          <Animated.View testID="home-nav-desktop" role="navigation" accessibilityLabel="Điều hướng chính" style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 999, backgroundColor: navBg, paddingHorizontal: 8, height: 50 }}>
            {items.map((n) => {
              const on = n.id === active;
              return (
                <Pressable
                  key={n.id}
                  accessibilityRole="link"
                  accessibilityLabel={n.short}
                  accessibilityState={{ selected: on }}
                  aria-current={on ? 'location' : undefined}
                  onPress={() => go(n.id)}
                  style={{ minHeight: 44, paddingHorizontal: compactNav ? 8 : 12, justifyContent: 'center' }}
                >
                  <Txt f="bold" size={compactNav ? 13.5 : 14.5} color={on ? c.sonChu : c.xanhMuc}>
                    {n.short}
                  </Txt>
                </Pressable>
              );
            })}
          </Animated.View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: small ? 6 : 8 }}>
          {width >= 340 && (
            <View style={{ borderRadius: 6, borderWidth: 1, borderColor: ring, padding: 1, backgroundColor: roundBg }}>
              <VietnamFlag width={small ? 30 : 34} />
            </View>
          )}
          <Pressable testID="home-login" accessibilityRole="link" accessibilityLabel="Vào học ngay" onPress={() => { setMenuOpen(false); router.push('/portal'); }} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: small ? 12 : 18, borderRadius: 999, backgroundColor: pressed ? K.redDeep : K.red, borderWidth: 2, borderColor: K.gold, justifyContent: 'center' })}>
            <Txt f="bold" size={small ? 12 : 14} color={c.trang} numberOfLines={1}>Vào học ngay</Txt>
          </Pressable>
          {showNavigation && !wide && (
            <Pressable ref={menuButton} testID="home-menu-toggle" accessibilityRole="button" accessibilityLabel={menuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'} accessibilityState={{ expanded: menuOpen }} aria-expanded={menuOpen} aria-controls="home-nav-panel" onPress={() => setMenuOpen((open) => !open)} style={{ width: 44, height: 44, borderRadius: 999, backgroundColor: c.the, alignItems: 'center', justifyContent: 'center' }}>
              {menuOpen ? <X size={22} color={c.logoInk} /> : <Menu size={22} color={c.logoInk} />}
            </Pressable>
          )}
        </View>
      </Animated.View>
      {menuVisible && (
        <View id="home-nav-panel" testID="home-nav-panel" role="navigation" accessibilityLabel="Điều hướng chính" style={[{ width: '100%', maxWidth: 520, alignSelf: 'flex-end', marginTop: 8, padding: 8, borderRadius: 20, borderWidth: 1, borderColor: c.bienXanh, backgroundColor: c.the }, shadow(c, 'sm')]}>
          <ScrollView style={{ maxHeight: Math.max(44, windowHeight - insets.top - insets.bottom - 120) }}>
            {items.map((n) => (
              <Pressable key={n.id} accessibilityRole="link" accessibilityLabel={n.short} accessibilityState={{ selected: n.id === active }} aria-current={n.id === active ? 'location' : undefined} onPress={() => navigate(n.id)} style={{ minHeight: 44, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center', borderRadius: 12, backgroundColor: n.id === active ? c.logoPaper : 'transparent' }}>
                <Txt f="bold" size={15} color={n.id === active ? c.sonChu : c.xanhMuc}>{n.short}</Txt>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

/** Nút lên đầu trang ở góc phải dưới, hiện dần khi đã cuộn xuống */
export const BackToTop: React.FC<{ scrollY: Animated.Value; visible: boolean; onPress: () => void }> = ({ scrollY, visible, onPress }) => {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const opacity = scrollY.interpolate({ inputRange: [420, 620], outputRange: [0, 1], extrapolate: 'clamp' });
  return (
    <Animated.View pointerEvents={visible ? 'box-none' : 'none'} style={{ position: 'absolute', right: 20, bottom: 20 + insets.bottom, opacity, zIndex: 40 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="Lên đầu trang"
        testID="home-top"
        style={({ pressed }) => [
          { width: 52, height: 52, borderRadius: 26, backgroundColor: K.river, borderWidth: 2, borderColor: K.cloud, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 },
          shadow(c, 'sm'),
        ]}
      >
        <ArrowDown size={iconPx(15)} color={c.trang} strokeWidth={2} style={{ transform: [{ rotate: '180deg' }] }} />
      </Pressable>
    </Animated.View>
  );
};

// ---------------------------------------------------------------------- nhạc nền
/**
 * Nút nhạc nền trang chủ (09/12/2026, người dùng gửi ảnh nút nốt nhạc đỏ: "tạo cho tôi nút button nhạc ... nhạc nào hào hùng với lịch sử thời Trần ... phù hợp với
 * gamification"). Bản "Hào khí Đông A" do Đông A tự soạn và tự tổng hợp (trống trận, chiêng, sáo trúc, đàn tranh, kèn; điệu ngũ cung Rê, 104 nhịp / phút, 74 giây
 * lặp liền mạch) – các bài hát nổi tiếng về thời Trần còn trong thời hạn bản quyền nên không dùng.
 * 22/12/2026 (người dùng: "cho nó vô trang là nhạc luôn tự bật đi"): vào trang là nhạc tự bật (trước đây mặc định tắt). Trang thử phát ngay khi rảnh; Chrome,
 * Safari, Firefox chặn tiếng khi người xem chưa thao tác gì trên trang, lúc đó nhạc phát ở lần chạm / bấm chuột / bấm phím đầu tiên ở bất cứ chỗ nào. Bấm nút
 * là tắt trong lần xem này; tải lại trang hay mở trang chủ lần sau thì nhạc lại tự bật (không nhớ lựa chọn tắt). `hold` – video giới thiệu đang có tiếng
 * (khung xem trước đang hiện mà chưa tắt tiếng, bảng phát video, phóng toàn màn hình) hoặc đã sang trang khác – thì nhạc tạm dừng và nút ẩn, hết `hold` thì
 * nhạc phát tiếp. Rời tab thì tạm dừng, quay lại thì phát tiếp. Bật giảm chuyển động: nút đứng yên.
 */
const MUSIC = require('../assets/nhac/hao-khi-dong-a.m4a');
/** Tệp nhạc đã nén sẵn ở mức nhỏ (0,32 bản gốc, 09/12/2026) nên phát ở âm lượng đầy: iPhone không cho trang chỉnh `volume`, nhờ vậy vẫn nghe nhỏ như máy khác */
const MUSIC_VOLUME = 1;
const SPIN: Keyframe[] = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }];
const BARS: Keyframe[][] = [0.35, 0.9, 0.55].map((lo, i) => [{ transform: `scaleY(${lo})` }, { transform: `scaleY(${i === 1 ? 0.3 : 1})` }, { transform: `scaleY(${lo})` }]);

export const MusicButton: React.FC<{ hold?: boolean }> = ({ hold = false }) => {
  const insets = useSafeAreaInsets();
  const [on, setOn] = useState(false);
  const [hint, setHint] = useState(true);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fade = useRef<ReturnType<typeof setInterval> | null>(null);
  /** em muốn nghe nhạc: vào trang là bật (22/12/2026), bấm nút thì tắt trong lần xem này */
  const want = useRef(true);
  /** video của trang đang có tiếng / đã sang trang khác: nhạc nhường (đọc trong các hàm lắng nghe, không cần dựng lại) */
  const held = useRef(hold);
  held.current = hold;
  const ensure = useCallback((): HTMLAudioElement | null => {
    if (!WEB || typeof window === 'undefined' || typeof window.Audio !== 'function') return null;
    if (!audio.current) {
      const uri = clipUri(MUSIC);
      if (!uri) return null;
      const a = new window.Audio(uri);
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      audio.current = a;
    }
    return audio.current;
  }, []);
  /**
   * Tăng / giảm âm lượng dần trong ~0,6 giây cho êm tai; giảm về 0 thì tạm dừng. Đếm đúng 20 nhịp rồi dừng hẳn: Safari trên iPhone / iPad
   * không cho trang đổi `volume` (luôn đọc ra 1), nếu chờ âm lượng về 0 thì không bao giờ tới và nhạc không tắt được (09/12/2026, sửa trên điện thoại).
   */
  const ramp = useCallback((to: number): void => {
    const a = audio.current;
    if (!a) return;
    if (fade.current) clearInterval(fade.current);
    const from = a.volume;
    let k = 0;
    fade.current = setInterval(() => {
      k += 1;
      try { a.volume = Math.min(1, Math.max(0, from + ((to - from) * k) / 20)); } catch { /* iPhone: âm lượng chỉ đọc */ }
      if (k < 20) return;
      if (fade.current) clearInterval(fade.current);
      fade.current = null;
      if (to === 0) a.pause();
    }, 30);
  }, []);
  /** phát nhạc; trả về false khi trình duyệt chặn (chưa có thao tác thật của người dùng) */
  const start = useCallback((): Promise<boolean> => {
    const a = ensure();
    if (!a) return Promise.resolve(false);
    return a.play().then(() => { setOn(true); ramp(MUSIC_VOLUME); return true; }).catch(() => { setOn(false); return false; });
  }, [ensure, ramp]);
  const stop = useCallback((): void => { setOn(false); ramp(0); }, [ramp]);
  /** phát nếu em muốn nghe, tab đang mở và video không có tiếng; nhạc đang phát thì thôi. Trả về false khi chưa phát (chờ, hoặc trình duyệt chặn) */
  const resume = useCallback((): Promise<boolean> => {
    if (!want.current || held.current || (typeof document !== 'undefined' && document.hidden)) return Promise.resolve(false);
    if (audio.current && !audio.current.paused) return Promise.resolve(true);
    return start();
  }, [start]);
  const toggle = (): void => {
    setHint(false);
    want.current = !on;
    if (on) stop(); else void start();
  };
  // vào trang là nhạc tự bật (22/12/2026): thử phát khi trang rảnh (tệp nhạc không tranh đường tải với ảnh đầu trang); trình duyệt chặn vì người xem chưa
  // thao tác gì thì phát ở lần chạm / bấm chuột / bấm phím đầu tiên ở bất cứ đâu. Chuột được tính lúc nhấn xuống, còn ngón tay chỉ được tính lúc nhấc lên
  // (pointerup / touchend) – lần thử lúc ngón tay vừa chạm bị chặn, nên giữ lắng nghe tới khi nhạc phát được thật (09/12/2026). Video đang có tiếng thì không
  // phát chen vào: chờ video xong (effect `hold` bên dưới phát tiếp).
  useEffect(() => {
    if (!WEB || typeof window === 'undefined') return undefined;
    const KINDS = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;
    const off = (): void => { for (const k of KINDS) window.removeEventListener(k, first, true); };
    function first(e: Event): void {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('[data-testid="home-music"]')) return; // bấm thẳng vào nút nhạc thì để nút xử lý
      if (!want.current || (audio.current && !audio.current.paused)) { off(); return; } // em đã tắt, hoặc nhạc đang phát
      if (held.current) return; // video đang có tiếng: chờ video xong
      if (e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return; // ngón tay: chờ lúc nhấc lên
      void start().then((ok) => { if (ok) off(); });
    }
    for (const k of KINDS) window.addEventListener(k, first, true);
    const idle = window.requestIdleCallback(() => { void resume().then((ok) => { if (ok) off(); }); }, { timeout: 1500 });
    return () => { off(); window.cancelIdleCallback(idle); };
  }, [start, resume]);
  // rời tab: tạm dừng; quay lại: phát tiếp nếu em muốn nghe (cả khi trang mở ở tab nền, nhạc chưa phát lần nào)
  useEffect(() => {
    if (!WEB || typeof document === 'undefined') return undefined;
    const vis = (): void => {
      const a = audio.current;
      if (document.hidden) { if (a && !a.paused) a.pause(); return; }
      void resume();
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [resume]);
  // video của trang có tiếng: nhạc tạm dừng (giữ `on` để biết phát tiếp); video xong thì phát tiếp, kể cả khi nhạc chưa phát được lần nào.
  // Lần chạy đầu (lúc vào trang) bỏ qua: việc thử phát đầu tiên chờ trang rảnh ở effect trên.
  const lastHold = useRef(hold);
  useEffect(() => {
    if (lastHold.current === hold) return;
    lastHold.current = hold;
    const a = audio.current;
    if (hold) { if (a && !a.paused) a.pause(); return; }
    void resume();
  }, [hold, resume]);
  // rời trang chủ: dừng hẳn và trả tài nguyên
  useEffect(() => () => {
    if (fade.current) clearInterval(fade.current);
    const a = audio.current;
    if (a) { a.pause(); a.removeAttribute('src'); a.load(); }
    audio.current = null;
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setHint(false), 9000);
    return () => clearTimeout(t);
  }, []);
  if (!WEB || hold) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 18, bottom: 20 + insets.bottom, zIndex: 41, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={toggle} accessibilityRole="switch" accessibilityState={{ checked: on }} aria-checked={on} testID="home-music"
        accessibilityLabel={on ? 'Tắt nhạc nền Hào khí Đông A' : 'Bật nhạc nền Hào khí Đông A'}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ width: 60, height: 60, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : hovered ? 1.06 : 1 }] })}>
        {/* vòng viền vàng nét đứt quay chậm khi đang phát */}
        {on ? (
          <Loop frames={SPIN} ms={9000} tick={60} pointerEvents="none" style={{ position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderStyle: 'dashed', borderColor: K.gold }} />
        ) : <View pointerEvents="none" style={{ position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 3, borderColor: 'rgba(255,255,255,0.85)' }} />}
        <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: K.red, borderWidth: 2, borderColor: K.redDeep, alignItems: 'center', justifyContent: 'center',
          ...(WEB ? { boxShadow: on ? '0 0 0 4px rgba(255, 205, 80, 0.35), 0 8px 18px rgba(80, 20, 10, 0.35)' : '0 6px 14px rgba(40, 20, 10, 0.3)' } as object : {}) }}>
          {on ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 22 }} accessible={false}>
              {BARS.map((f, i) => <Loop key={i} frames={f} ms={620 + i * 140} tick={40} style={{ width: 5, height: 22, borderRadius: 3, backgroundColor: '#ffffff', transform: [{ scaleY: [0.35, 0.9, 0.55][i] }] }} />)}
            </View>
          ) : <Music size={24} color="#ffffff" strokeWidth={2.6} />}
        </View>
        {!on ? (
          <View pointerEvents="none" style={{ position: 'absolute', right: 2, top: 2, width: 18, height: 18, borderRadius: 9, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: K.redDeep }}>
            <X size={10} color={K.redDeep} strokeWidth={3.4} />
          </View>
        ) : null}
      </Pressable>
      {hint || on ? (
        <View pointerEvents="none" style={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 14, borderWidth: 2, borderColor: K.gold, paddingHorizontal: 10, paddingVertical: 4 }} testID="home-music-label">
          <Txt f="heavy" size={12.5} color={K.redDeep}>{on ? 'Đang phát: Hào khí Đông A' : 'Bật nhạc Hào khí Đông A'}</Txt>
        </View>
      ) : null}
    </View>
  );
};

// ---------------------------------------------------------------------- hero
/** Màu cảnh Hoàng thành ở khung đầu trang (như sảnh mở đầu của nhánh feat/giao_dien_hs_than_thien): biển gỗ, viền vàng, chữ vàng kim, kem */
const COURT = {
  sky: '#8fd3ec', wood: '#58240c', woodHover: '#6b2f10', rim: '#f59e0b', rimHover: '#facc15', gold: '#ffc75f', goldHover: '#f9f871', cream: '#fff3cf',
  rod: '#a32a18', rodCap: '#f5b938', rodEdge: '#7a3f07',
} as const;

/** Biển gỗ VÀO HỌC có trục cuộn hai bên (mở trang đăng nhập như nút Vào học ngay; 07/12/2026 đổi chữ VÀO CHƠI thành VÀO HỌC theo yêu cầu người dùng); rê chuột thì nổi lên, bấm thì lún xuống */
const PlaySign: React.FC<{ large: boolean; onPress: () => void }> = ({ large, onPress }) => {
  const [hovered, setHovered] = useState(false);
  const cap = { width: large ? 20 : 15, height: 10, borderRadius: 5, backgroundColor: COURT.rodCap, borderWidth: 2, borderColor: COURT.rodEdge };
  const rod = (
    <View style={{ width: large ? 22 : 16, height: large ? 104 : 84, alignItems: 'center', justifyContent: 'space-between', zIndex: 2 }}>
      <View style={cap} />
      <View style={{ width: large ? 18 : 14, flex: 1, marginVertical: -2, borderRadius: 4, backgroundColor: COURT.rod, borderWidth: 2.5, borderColor: COURT.rodCap }} />
      <View style={cap} />
    </View>
  );
  return (
    <Pressable
      testID="home-play"
      accessibilityRole="link"
      accessibilityLabel="Vào học: mở trang đăng nhập"
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', alignSelf: 'center', transform: [{ translateY: pressed ? 3 : hovered ? -2 : 0 }, { scale: pressed ? 0.98 : 1 }], ...(WEB ? { cursor: 'pointer' } : null) }) as ViewStyle}
    >
      {rod}
      <View
        style={{
          minHeight: large ? 86 : 68, minWidth: large ? 248 : 200, paddingHorizontal: large ? 34 : 26, paddingVertical: 10, marginHorizontal: -6,
          backgroundColor: hovered ? COURT.woodHover : COURT.wood, borderWidth: 4, borderColor: hovered ? COURT.rimHover : COURT.rim, alignItems: 'center', justifyContent: 'center',
          ...(WEB ? { boxShadow: hovered ? '4px 4px 0 #f59e0b, 0 12px 24px rgba(0,0,0,0.35)' : '4px 4px 0 #5c2308, 0 10px 20px rgba(0,0,0,0.3)' } : null),
        } as ViewStyle}
      >
        <View pointerEvents="none" style={{ position: 'absolute', left: 4, right: 4, top: 4, bottom: 4, borderWidth: 1.5, borderColor: 'rgba(255,214,102,0.55)' }} />
        <Txt f="heavy" size={large ? 32 : 24} color={hovered ? COURT.goldHover : COURT.gold} style={{ letterSpacing: 3, textShadowColor: 'rgba(0,0,0,0.65)', textShadowOffset: { width: 1, height: 2 }, textShadowRadius: 2 }}>
          VÀO HỌC
        </Txt>
      </View>
      {rod}
    </Pressable>
  );
};

/** Nhân vật đứng nhún nhẹ (đứng yên khi bật giảm chuyển động); `ms` khác nhau để hai người lệch nhịp */
const BobbingFigure: React.FC<{ source: ImageSourcePropType; label: string; w: number; h: number; ms?: number; style?: StyleProp<ViewStyle> }> = ({ source, label, w, h, ms, style }) => (
  <Bob ms={ms} style={style}>
    <Image source={source} style={{ width: w, height: h }} resizeMode="contain" accessibilityLabel={label} />
  </Bob>
);

/**
 * Hero (26/11/2026, theo yêu cầu "vô nhánh feat/giao_dien_hs_than_thien, chỉ lấy ảnh 2, nội dung caption để lại"): cảnh mở đầu của nhánh đó –
 * trời xanh, Hoàng thành Thăng Long trên sân gạch vàng, Vua Trần và Trần Hưng Đạo bên trái, biển gỗ VÀO HỌC bên phải, mây xoáy hai góc –
 * thay ảnh bìa điện ảnh; chữ giữ nguyên: tiêu đề Hào Khí Đông A, lời giới thiệu và ba mốc năm bấm được (chữ màu mực vì nền trời sáng).
 * 08/12/2026: phần trời trong suốt, thấy bầu trời tầng mây của trang phía sau.
 * Màn hẹp: hai nhân vật ở giữa, biển VÀO HỌC bên dưới. Khung cao thêm khi không đủ chỗ, chữ không bao giờ đè lên nhân vật.
 */
const HeroSection: React.FC<{ wide: boolean; go: (id: string) => void }> = ({ wide, go }) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Khung vừa một màn hình: phần chữ cao khoảng 300, nhân vật co theo chiều cao còn lại để ba mốc năm luôn thấy được (màn thấp hơn mức tối thiểu thì khung cao thêm)
  const minH = Math.min(Math.max(wide ? 640 : 600, height), wide ? 1000 : 900);
  const [box, setBox] = useState({ h: minH, text: 0 });
  const heroRef = useRef<ComponentRef<typeof View>>(null);
  const captionRef = useRef<ComponentRef<typeof View>>(null);
  // Web: đo khung và đáy phần chữ ngay trước lần vẽ đầu. onLayout của react-native-web chỉ báo sau khi trang đã vẽ (máy chậm trễ cả giây),
  // nên trước đây Hoàng thành hiện to đè lên tiêu đề rồi mới co lại và tụt xuống (11/12/2026, đo được chỉ số xê dịch bố cục 0,10). onLayout vẫn giữ để theo kịp khi đổi cỡ.
  useLayoutEffect(() => {
    if (!WEB) return;
    const hero = heroRef.current as unknown as HTMLElement | null;
    const cap = captionRef.current as unknown as HTMLElement | null;
    if (!hero || !cap || typeof cap.offsetTop !== 'number') return;
    const h = hero.offsetHeight;
    const text = Math.round(cap.offsetTop + cap.offsetHeight);
    if (h > 0 && text > 0) setBox((b) => (b.h === h && b.text === text ? b : { h, text }));
  }, [width, height, wide, insets.top]);
  /** Đủ rộng để hai nhân vật và biển lớn đứng cùng hàng */
  const roomy = width >= 1100;
  const floor = wide ? 148 : 188;
  const fit = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const charH = roomy ? fit(Math.min(height * 0.4, height - 420), 220, 340) : wide ? fit(Math.min(height * 0.32, height - 420), 190, 250) : fit(Math.min(width * 0.52, height - 490), 140, 210);
  const charW = charH * (682 / 1024);
  // Hoàng thành đứng trên mép sân; thu nhỏ khi nóc lầu sắp chạm phần chữ. Màn hẹp phóng to hơn bề ngang (hai cánh thành khuất mép) để lầu giữa lộ ra giữa hai nhân vật
  const room = box.text ? box.h - (floor - 8) - box.text - 12 : Number.POSITIVE_INFINITY;
  const citadelW = Math.max(wide ? 520 : 300, Math.min(width * (wide ? 0.86 : 1.1), 1120, room * (1024 / 341)));
  const play = () => router.push('/portal');
  const reduce = useReduceMotion();
  const scrollY = useScrollY();
  const on = !!scrollY && !reduce;
  const clampOpt = { extrapolate: 'clamp' } as const;
  /** Cảnh phóng nhẹ khi cuộn (luôn phủ kín 100% khung, không bị hụt mép); chữ mờ dần, bay lên và thu nhỏ khi lướt qua */
  const sceneFx = on ? { transform: [{ scale: scrollY.interpolate({ inputRange: [0, 800], outputRange: [1, 1.06], ...clampOpt }) }] } : null;
  const textFx = on
    ? {
        opacity: scrollY.interpolate({ inputRange: [0, 120, 440], outputRange: [1, 1, 0], ...clampOpt }),
        transform: [
          { translateY: scrollY.interpolate({ inputRange: [0, 440], outputRange: [0, -84], ...clampOpt }) },
          { scale: scrollY.interpolate({ inputRange: [0, 440], outputRange: [1, 0.95], ...clampOpt }) },
        ],
      }
    : null;
  const glow = { textShadowColor: 'rgba(255, 255, 255, 0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 14 } as const;
  // Máy tính: hai nhân vật đứng sát nhau bên trái; màn hẹp: đứng hai bên lầu giữa của Hoàng thành
  const duo = (
    <View style={wide ? { flexDirection: 'row', alignItems: 'flex-end' } : { width: '100%', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 4 }}>
      <BobbingFigure source={HALL_ART.vuaTran} label="Vua Trần (tranh minh họa)" w={charW} h={charH} style={wide ? { marginRight: -charW * 0.12 } : undefined} />
      <BobbingFigure source={HALL_ART.tranHungDao} label="Trần Hưng Đạo (tranh minh họa)" w={charW * 1.03} h={charH * 1.03} ms={2900} />
    </View>
  );
  return (
    <View
      ref={heroRef}
      testID="home-hero-section"
      onLayout={(e) => { const h = e.nativeEvent.layout.height; setBox((b) => (b.h === h ? b : { ...b, h })); }}
      style={{ width: '100%', minHeight: minH, backgroundColor: WEB ? undefined : COURT.sky, overflow: 'hidden' }}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 0 }, sceneFx]}>
        <CourtBackdrop width={width} floor={floor} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: floor - 8, alignItems: 'center' }}>
          <Image source={HALL_ART.citadel} style={{ width: citadelW, height: citadelW * (341 / 1024) }} resizeMode="contain" accessibilityLabel="Hoàng thành Thăng Long (tranh minh họa)" />
        </View>
      </Animated.View>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 1 }]}>
        <CornerSwirls width={wide ? fit(width * 0.2, 150, 320) : 120} />
      </View>
      <Animated.View
        ref={captionRef}
        testID="home-hero-caption"
        onLayout={(e) => { const t = Math.round(e.nativeEvent.layout.y + e.nativeEvent.layout.height); setBox((b) => (b.text === t ? b : { ...b, text: t })); }}
        style={[{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 16, paddingTop: insets.top + HEADER_SPACE + (wide ? 28 : 12), alignItems: 'center', gap: wide ? 16 : 12, zIndex: 2 }, textFx]}
      >
        <HeroTitle wide={wide} ink />
        <Txt f="bold" size={wide ? 24 : 18} color={HERO_INK} center style={[{ lineHeight: wide ? 32 : 25, maxWidth: 780 }, glow]}>
          Nền tảng học tập game hóa về ba lần kháng chiến chống quân Nguyên – Mông thời Trần
        </Txt>
      </Animated.View>
      <View style={{ flexGrow: 1, minHeight: 16 }} />
      {wide ? (
        <View testID="home-hero-stage" style={{ width: '100%', maxWidth: 1260, alignSelf: 'center', paddingHorizontal: roomy ? 56 : 24, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', zIndex: 2 }}>
          {duo}
          <View style={{ marginBottom: charH * 0.28 }}><PlaySign large={roomy} onPress={play} /></View>
        </View>
      ) : (
        <View testID="home-hero-stage" style={{ alignItems: 'center', gap: 8, zIndex: 2 }}>
          {duo}
          <PlaySign large={false} onPress={play} />
        </View>
      )}
      {/* Ba mốc năm nằm trên sân: không bay lên theo chữ khi cuộn để khỏi đè chân nhân vật */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: wide ? 16 : 8, paddingHorizontal: 12, marginTop: 10, marginBottom: wide ? 26 : 14, zIndex: 3 }}>
        {VICTORIES.map((v) => (
          <Pressable
            key={v.year}
            onPress={() => go('khang-chien')}
            accessibilityRole="button"
            accessibilityLabel={`${v.war}, năm ${v.year}: ${v.place}`}
            style={({ pressed }) => ({ minHeight: 48, paddingHorizontal: wide ? 20 : 14, paddingVertical: 6, borderRadius: 999, backgroundColor: pressed ? COURT.woodHover : COURT.wood, borderWidth: 2, borderColor: COURT.rim, flexDirection: 'row', alignItems: 'center', gap: wide ? 12 : 6 })}
          >
            <Txt f="heavy" size={wide ? 22 : 17} color={COURT.gold}>
              {v.year}
            </Txt>
            {wide && (
              <Txt f="semibold" size={14} color={COURT.cream}>
                {v.place}
              </Txt>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------- 13 chặng của hành trình (như trang học sinh)
/** Màu ba phần như lộ trình của học sinh: Phần 1 xanh tán cây, Phần 2 xanh sông, Phần 3 đỏ thảm (chữ trắng trên `main`, chữ `deep` trên nền sáng) */
const PART_LOOK: Record<1 | 2 | 3, { main: string; deep: string; soft: string; enemy: string }> = {
  1: { main: K.forest, deep: K.forestDeep, soft: K.forestSoft, enemy: 'Mông Cổ' },
  2: { main: K.river, deep: K.riverDeep, soft: K.riverSoft, enemy: 'Nguyên' },
  3: { main: K.red, deep: K.redDeep, soft: K.redSoft, enemy: 'Nguyên' },
};
type SagaStage = (typeof SAGA_STAGES)[number];
const stageName = (s: SagaStage) => `Phần ${s.part} · Chặng ${s.no}`;

/**
 * 13 chặng của Hành trình Đông A (06/12/2026, người dùng: "Chín màn chiến dịch" cập nhật theo trang học sinh): gallery 3D lấy cảm hứng từ Barrel của Motion,
 * mỗi thẻ là một chặng với tên, ngày, loại chặng và tóm tắt như trên trang học sinh; bấm mở cửa sổ đọc riêng. Giữ neo `chin-man` cho liên kết cũ.
 */
const PhaseCampaignGallery: React.FC<{ wide: boolean; onSection: (id: string, y: number) => void }> = ({ wide, onSection }) => {
  const { c } = useTheme();
  const { height } = useWindowDimensions();
  const [selected, setSelected] = useState<string | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const closeButton = useRef<ComponentRef<typeof View>>(null);
  const reduce = useReduceMotion();
  const chosen = SAGA_STAGES.find((s) => s.code === selected) ?? null;
  const look = PART_LOOK[chosen?.part ?? 1];
  const close = useCallback(() => setSelected(null), []);
  useEffect(() => {
    if (!WEB || !selected) return undefined;
    // Also accept Escape while the fade-in is still running, before the native modal activates.
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); close(); } };
    document.addEventListener('keydown', escape, true);
    return () => document.removeEventListener('keydown', escape, true);
  }, [selected, close]);
  const items = SAGA_STAGES.map((s) => {
    const part = PART_LOOK[s.part];
    return { id: s.code, title: `${stageName(s)}: ${s.title}`, content: (
      <View style={[{ width: '100%', height: '100%', borderRadius: 28, overflow: 'hidden', backgroundColor: c.the, borderWidth: 1, borderColor: K.line }, shadow(c, 'sm')]}>
        <View style={{ backgroundColor: part.main, padding: 18, gap: 5, minHeight: wide ? 170 : 148, borderBottomWidth: 5, borderBottomColor: K.gold }}>
          <Txt f="bold" size={12} color={K.cloud} upper>{`${stageName(s)} · ${STAGE_KIND_LABEL[s.kind]}`}</Txt>
          <Txt f="heavy" size={14} color={K.cloud}>{s.date}</Txt>
          <Txt f="heavy" size={wide ? 23 : 20} numberOfLines={3} color={K.cloud} style={{ lineHeight: wide ? 29 : 25 }}>{s.title}</Txt>
        </View>
        <View style={{ padding: 18, flex: 1, justifyContent: 'space-between', gap: 12 }}>
          <Txt size={14} numberOfLines={5} color={K.ink} style={{ lineHeight: 22 }}>{s.summary}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Txt f="bold" size={14} color={K.red}>Đọc chi tiết</Txt><ArrowUpRight size={17} color={K.red} /></View>
        </View>
      </View>
    ) };
  });
  return (
    <View id="chin-man" onLayout={e => onSection('chin-man', e.nativeEvent.layout.y)} style={{ width: '100%', paddingTop: wide ? 84 : 52, paddingBottom: wide ? 40 : 24, gap: 20, overflow: 'hidden' }}>
      <View style={{ paddingHorizontal: 16 }}>
        <SkyPlate wide={wide}><SectionHeading eyebrow="Theo dấu hành trình" title="Mười ba chặng" accent="hành trình" description="Ba phần, mỗi chặng là một trận đánh, kế sách hay hội nghị có thật, từ Bình Lệ Nguyên đến Bạch Đằng." wide={wide} singleLine testID="phases-heading" /></SkyPlate>
      </View>
      <PhaseGallery items={items} wide={wide} paused={!!selected} onSelect={id => { if (WEB) lastFocus.current = document.activeElement as HTMLElement; setSelected(id); }} />
      <Modal visible={!!selected} transparent animationType={reduce ? 'none' : 'fade'} onRequestClose={close} onShow={() => { if (WEB) closeButton.current?.focus(); }} onDismiss={() => { if (WEB) lastFocus.current?.focus({ preventScroll: true }); }}>
        <View role="dialog" aria-modal accessibilityViewIsModal aria-label={chosen ? `Chi tiết chặng ${chosen.title}` : 'Chi tiết chặng'} style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: wide ? 32 : 14 }}>
          <Pressable testID="phase-detail-backdrop" onPress={close} accessibilityRole="button" accessibilityLabel="Đóng chi tiết chặng" style={[StyleSheet.absoluteFill, { backgroundColor: K.ink, opacity: 0.75 }]} />
          <View testID="phase-detail" style={{ width: '100%', maxWidth: 640, maxHeight: height - 70, backgroundColor: c.the, borderRadius: 28, overflow: 'hidden', borderWidth: 2, borderColor: K.gold }}>
            <View style={{ padding: 24, paddingRight: 74, gap: 6, backgroundColor: look.main }}>
              <Txt f="bold" size={13} color={K.cloud}>{chosen ? `${stageName(chosen)} · ${STAGE_KIND_LABEL[chosen.kind]} · ${chosen.date}` : ''}</Txt>
              <Txt f="heavy" size={wide ? 28 : 23} color={K.cloud} accessibilityRole="header">{chosen?.title}</Txt>
            </View>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: 24, gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} color={look.deep} strokeWidth={2} />
                <Txt f="bold" size={15} color={look.deep} style={{ flex: 1 }}>{chosen?.place}</Txt>
              </View>
              <Txt size={wide ? 17 : 16} color={K.ink} style={{ lineHeight: 28 }}>{chosen?.summary}</Txt>
            </ScrollView>
            <Pressable ref={closeButton} testID="phase-detail-close" onPress={close} accessibilityRole="button" accessibilityLabel="Đóng cửa sổ chi tiết" style={{ position: 'absolute', top: 12, right: 12, height: 44, width: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: K.cloud }}><X size={23} color={K.ink} /></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ---------------------------------------------------------------------- ba lần kháng chiến (đối chiếu Wikipedia)
const FactRow: React.FC<{ icon: IconType; label: string; text: string; color: string }> = ({ icon, label, text, color }) => {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <Ico icon={icon} text={15} color={color} />
      <Txt size={15} color={INK_SOFT} style={{ flex: 1 }}>
        <Txt f="bold" size={15} color={c.logoInk}>
          {label}:{' '}
        </Txt>
        {text}
      </Txt>
    </View>
  );
};

/**
 * Bản đồ của phần đang chọn (06/12/2026, theo trang học sinh): ba tranh bản đồ minh họa của lộ trình học sinh (HALL_ART.map1..3, mũi tên đỏ là quân
 * Đại Việt, mũi tên đen là quân giặc) với ghim số chặng ở đúng vị trí trên bản đồ của học sinh (`STAGE_SPOT`), vạch chấm nối các chặng và nhãn tên + ngày.
 * Ba tranh bản đồ cũ của trang chủ (`ban-do-minh-hoa-*.jpg`) không còn dùng. w × h = kích thước chuẩn mà `STAGE_SPOT` tính theo.
 */
const CAMPAIGN_MAP: Record<1 | 2 | 3, { src: ImageSourcePropType; w: number; h: number }> = {
  1: { src: HALL_ART.map1, w: 1024, h: 717 },
  2: { src: HALL_ART.map2, w: 691, h: 1024 },
  3: { src: HALL_ART.map3, w: 1024, h: 766 },
};

/** Tranh bản đồ rộng `w` có ghim chặng như lộ trình học sinh: vạch chấm trắng nối các chặng, nút tròn màu phần ghi số chặng, nhãn tên + ngày bên dưới */
const PinnedMap: React.FC<{ id: 1 | 2 | 3; w: number; radius?: number; alt?: string }> = ({ id, w, radius = 0, alt = '' }) => {
  const m = CAMPAIGN_MAP[id];
  const h = Math.round(w * (m.h / m.w));
  const part = PART_LOOK[id];
  const big = w >= 640;
  const pin = big ? 40 : 30;
  const labelW = big ? 156 : 116;
  const font = big ? 13 : 11.5;
  const pts = SAGA_STAGES.filter((s) => s.part === id).map((s) => ({ s, x: (STAGE_SPOT[s.code]?.x ?? 0.5) * w, y: (STAGE_SPOT[s.code]?.y ?? 0.5) * h }));
  const trail = pts.map((q, i) => `${i ? 'L' : 'M'} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' ');
  const dash = big ? '1 14' : '1 10';
  return (
    <View testID={`home-map-${id}`} style={{ width: w, height: h, borderRadius: radius, overflow: 'hidden', backgroundColor: K.skySoft }}>
      <Image source={m.src} resizeMode="cover" alt={alt} style={{ position: 'absolute', top: 0, left: 0, width: w, height: h }} />
      <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
        <SvgPath d={trail} fill="none" stroke="rgba(44,24,8,0.48)" strokeWidth={big ? 8 : 6} strokeDasharray={dash} strokeLinecap="round" />
        <SvgPath d={trail} fill="none" stroke="#fff6d6" strokeWidth={big ? 4 : 3} strokeDasharray={dash} strokeLinecap="round" />
      </Svg>
      {pts.map(({ s, x, y }) => (
        <View key={s.code} testID={`home-map-pin-${s.code}`} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          <View style={{ position: 'absolute', left: x - pin / 2, top: y - pin / 2, width: pin, height: pin, borderRadius: pin / 2, backgroundColor: part.main, borderWidth: 3, borderColor: K.cloud, alignItems: 'center', justifyContent: 'center', ...(WEB ? { boxShadow: `0 3px 0 ${part.deep}, 0 6px 12px rgba(28,16,6,0.35)` } : null) } as ViewStyle}>
            <Txt f="heavy" size={big ? 17 : 13} color={K.cloud}>{s.no}</Txt>
          </View>
          <View style={{ position: 'absolute', left: Math.max(4, Math.min(w - labelW - 4, x - labelW / 2)), top: y + pin / 2 + 6, width: labelW, backgroundColor: 'rgba(255,252,244,0.96)', borderRadius: 10, borderWidth: 2, borderColor: part.main, paddingHorizontal: 6, paddingVertical: 2, alignItems: 'center', ...(WEB ? { boxShadow: '0 3px 10px rgba(28,16,6,0.3)' } : null) } as ViewStyle}>
            <Txt f="heavy" size={font} color={K.ink} numberOfLines={2} center style={{ lineHeight: Math.round(font * 1.25) }}>{s.no}. {s.title}</Txt>
            <Txt f="semibold" size={font - 1.5} color={part.deep} numberOfLines={1} center>{s.date}</Txt>
          </View>
        </View>
      ))}
    </View>
  );
};

/** Bản đồ của phần đang chọn, trong cột rộng `col` px (0: rộng bằng màn hình điện thoại); bấm để mở khung phóng to (điện thoại kéo ngang để xem hết) */
const CampaignMap: React.FC<{ id: 1 | 2 | 3; name: string; wide: boolean; col: number }> = ({ id, name, wide, col }) => {
  const { c } = useTheme();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const m = CAMPAIGN_MAP[id];
  const ratio = m.w / m.h;
  const label = `Bản đồ ${name.toLowerCase()}`;
  const fit = Math.min(width - 32, 1280, (height - 150) * ratio);
  const bigW = Math.round(wide ? fit : Math.max(fit, 760));
  return (
    <Panel pad={0} style={[{ width: col || '100%', overflow: 'hidden' }, SKY_CARD]}>
      <Pressable testID="home-map-open" onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}, bấm để phóng to`} style={({ pressed }) => ({ opacity: pressed ? 0.92 : 1 })}>
        <PinnedMap id={id} w={(col || width - 32) - 2} />
      </Pressable>
      {/* Nút Phóng to nằm dưới tranh để không che nhãn chặng hay chú giải mũi tên của bản đồ */}
      <View style={{ padding: 14, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Txt f="bold" size={14} color={c.logoInk} style={{ flexShrink: 1 }}>
            {label}
          </Txt>
          <Pressable testID="home-map-zoom" onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Phóng to ${label.toLowerCase()}`} hitSlop={6}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 44, borderRadius: 22, backgroundColor: pressed ? K.riverDeep : K.river })}>
            <ZoomIn size={15} color={K.cloud} strokeWidth={2} />
            <Txt f="bold" size={12.5} color={K.cloud}>
              Phóng to
            </Txt>
          </Pressable>
        </View>
        <Txt size={12.5} color={INK_SOFT} style={{ lineHeight: 18 }}>
          Mũi tên đỏ là quân Đại Việt, mũi tên đen là quân {PART_LOOK[id].enemy}. Số trên bản đồ là thứ tự chặng, như trên trang học sinh. Tranh minh họa, không theo tỉ lệ.
        </Txt>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(8,14,12,0.92)' }}>
          <Pressable onPress={() => setOpen(false)} accessibilityLabel="Đóng bản đồ" style={StyleSheet.absoluteFill} />
          <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 16, paddingTop: 64, gap: 12 }} pointerEvents="box-none">
            {wide ? <PinnedMap id={id} w={bigW} radius={12} alt={label} /> : (
              <ScrollView horizontal showsHorizontalScrollIndicator style={{ width: '100%', flexGrow: 0 }} contentContainerStyle={{ paddingBottom: 8 }}>
                <PinnedMap id={id} w={bigW} radius={12} alt={label} />
              </ScrollView>
            )}
            <Txt size={13} color="rgba(255,255,255,0.8)" center>
              {label}. {wide ? 'Bấm ra ngoài hoặc nhấn Esc để đóng.' : 'Kéo ngang để xem hết, bấm ra ngoài để đóng.'}
            </Txt>
          </ScrollView>
          <Pressable
            onPress={() => setOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Đóng bản đồ"
            style={{ position: 'absolute', top: 16, right: 16, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' }}
          >
            <X size={22} color={c.trang} strokeWidth={2.2} />
          </Pressable>
        </View>
      </Modal>
    </Panel>
  );
};

/** Từ 1000 px: nút chọn và chi tiết bên trái, bản đồ bên phải. Máy tính bảng dọc: ba nút ngang hàng, dưới là chi tiết và bản đồ. Điện thoại: xếp dọc */
const CampaignExplorer: React.FC<{ wide: boolean }> = ({ wide }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const two = width >= 1000, tablet = wide && !two;
  const [sel, setSel] = useState<1 | 2 | 3>(1);
  const camp = CAMPAIGNS[sel - 1];
  const facts = CAMPAIGN_FACTS[sel];
  const part = PART_LOOK[sel];
  const stages = SAGA_STAGES.filter((s) => s.part === sel);
  const picks = (
    <View testID="home-campaign-picks" style={{ gap: 10, flexDirection: tablet ? 'row' : 'column' }}>
      {CAMPAIGNS.map((k) => {
        const on = k.id === sel;
        const look = PART_LOOK[k.id];
        return (
          <Pressable
            key={k.id}
            onPress={() => setSel(k.id)}
            accessibilityRole="button"
            accessibilityLabel={`${k.name}, ${k.years}. ${CAMPAIGN_BLURB[k.id]}`}
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              flex: tablet ? 1 : undefined, minHeight: 72, padding: tablet ? 14 : 16, borderRadius: 22, borderWidth: 2, flexDirection: 'row', alignItems: 'center', gap: 16,
              borderColor: on ? look.main : K.line, backgroundColor: on ? look.soft : 'rgba(255, 255, 255, 0.96)', opacity: pressed ? 0.9 : 1,
            })}
          >
            {two && (
              <Txt f="heavy" size={22} color={on ? look.deep : c.logoInk} style={{ minWidth: 104, letterSpacing: -0.4 }}>
                {k.years.replace(' – ', '–')}
              </Txt>
            )}
            <View style={{ flex: 1 }}>
              {!two && (
                <Txt f="heavy" size={18} color={on ? look.deep : c.logoInk} style={{ letterSpacing: -0.3 }}>
                  {k.years.replace(' – ', '–')}
                </Txt>
              )}
              <Txt f="bold" size={tablet ? 15 : 16} color={c.logoInk}>
                {k.name}
              </Txt>
              <Txt size={14} color={INK_SOFT}>
                {CAMPAIGN_BLURB[k.id]}
              </Txt>
            </View>
            {tablet ? null : <Ico icon={ArrowRight} text={15} color={on ? look.deep : INK_SOFT} />}
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <View style={{ gap: 16 }}>
      {two ? null : picks}
      <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'flex-start', gap: tablet ? 16 : 24 }}>
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', gap: 16 }}>
          {two ? picks : null}
          <Panel pad={24} style={[{ gap: 14 }, SKY_CARD]}>
            <Txt f="heavy" size={22} color={c.logoInk} accessibilityRole="header" style={{ lineHeight: 28, letterSpacing: -0.3 }}>
              {camp.name} · {camp.years}
            </Txt>
            <FactRow icon={CalendarDays} label="Thời gian" text={facts.time} color={part.deep} />
            <FactRow icon={Sword} label="Đối phương" text={facts.enemy} color={part.deep} />
            <FactRow icon={Landmark} label="Lãnh đạo" text={facts.lead} color={part.deep} />
            <FactRow icon={Users} label="Lực lượng" text={facts.force} color={part.deep} />
            <FactRow icon={Milestone} label="Diễn biến chính" text={facts.key} color={part.deep} />
            <FactRow icon={Trophy} label="Kết quả" text={facts.result} color={part.deep} />
            <View style={{ gap: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: INK_LINE }}>
              <Txt f="bold" size={13} color={INK_SOFT} upper>
                {`${stages.length} chặng của Phần ${sel}`}
              </Txt>
              {stages.map((s) => (
                <View key={s.code} testID={`home-stage-${s.code}`} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                  <View style={{ height: lineH(15), justifyContent: 'center' }}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: part.main, alignItems: 'center', justifyContent: 'center' }}>
                      <Txt f="heavy" size={12} color={K.cloud}>{s.no}</Txt>
                    </View>
                  </View>
                  <Txt size={15} color={c.logoInk} style={{ flex: 1 }}>
                    <Txt f="bold" size={15} color={part.deep}>
                      {s.date}
                    </Txt>
                    {'  '}
                    {s.title}
                  </Txt>
                </View>
              ))}
            </View>
          </Panel>
        </View>
        <CampaignMap id={sel} name={camp.name} wide={wide} col={two ? 440 : tablet ? 340 : 0} />
      </View>
    </View>
  );
};

const ExplorerSection: React.FC<{ wide: boolean; onSection: (id: string, y: number) => void }> = ({ wide, onSection }) => {
  return (
    <SkyBand id="khang-chien" wide={wide} onSection={onSection}>
      <SkyPlate wide={wide}><SectionHeading eyebrow="Dấu ấn lịch sử" title="Ba lần kháng chiến" accent={`chống Nguyên\u00A0–\u2060\u00A0Mông`} description="Chọn một cuộc kháng chiến để xem bản đồ, diễn biến chính và các chặng." wide={wide} testID="campaigns-heading" /></SkyPlate>
      <Reveal>
        <CampaignExplorer wide={wide} />
      </Reveal>
    </SkyBand>
  );
};

// ---------------------------------------------------------------------- lời ông cha
/** Bốn thẻ lời ông cha theo bảng màu logo như khối "Nơi học sinh khám phá lịch sử" (đỏ cờ, vàng cổ, mực xanh, giấy kem); chỉ dùng lời có trong dữ liệu game và sử liệu */
const QuotesSection: React.FC<{ wide: boolean; onSection: (id: string, y: number) => void }> = ({ wide, onSection }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const cardW = width >= 1000 ? Math.min(256, Math.floor((width - 102) / 4)) : 256; // từ 1000 px: đủ bốn thẻ một hàng
  const tones = [
    { bg: c.logoRed, fg: c.logoPaper },
    { bg: c.logoGold, fg: c.logoInk },
    { bg: K.forest, fg: K.cloud },
    { bg: K.cloud, fg: c.logoInk },
  ];
  return (
    <SkyBand id="loi-ong-cha" wide={wide} onSection={onSection}>
      <SkyPlate wide={wide}><SectionHeading eyebrow="Hào khí Đông A" title="Lời ông cha" accent="còn vang mãi" description="Những câu nói làm nên hào khí Đông A, có trong các chặng của trò chơi." wide={wide} singleLine testID="quotes-heading" /></SkyPlate>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, justifyContent: 'center' }}>
        {QUOTES.map((q, i) => (
          <Reveal key={q.who} delay={i * 80} style={{ width: wide ? cardW : '100%' }}>
          <Lift tilt={wide ? (i % 2 ? 1.5 : -1.5) : 0} style={{ width: '100%' }}>
          <View
            accessible
            accessibilityLabel={`${q.text} – ${q.who}, ${q.note}`}
            style={[{ width: '100%', minHeight: wide ? 270 : undefined, borderRadius: 28, backgroundColor: tones[i].bg, padding: 22, gap: 12 }, i === 3 ? { borderWidth: 1, borderColor: INK_LINE } : null, shadow(c, 'sm')]}
          >
            <Quote size={34} color={i === 3 ? c.logoRed : tones[i].fg} strokeWidth={2.2} />
            <Txt f="heavy" size={q.text.length < 12 ? 44 : 21} color={tones[i].fg} style={{ lineHeight: q.text.length < 12 ? 50 : 28, flex: 1 }}>
              {q.text}
            </Txt>
            <View>
              <Txt f="heavy" size={16} color={tones[i].fg}>
                {q.who}
              </Txt>
              <Txt size={13} color={tones[i].fg} style={{ lineHeight: 18 }}>
                {q.note}
              </Txt>
            </View>
          </View>
          </Lift>
          </Reveal>
        ))}
      </View>
    </SkyBand>
  );
};

// ---------------------------------------------------------------------- cách hoạt động và câu hỏi thường gặp
const STEPS: Array<{ icon: IconType; title: string; text: string }> = [
  { icon: FileSpreadsheet, title: 'Nhà trường cấp tài khoản', text: 'Quản trị trường nhập file Excel mẫu một lần là có tài khoản cho giáo viên và học sinh; mật khẩu ban đầu được gửi qua thư điện tử.' },
  { icon: Users, title: 'Giáo viên lập lớp', text: 'Giáo viên xin mở lớp, được nhà trường duyệt rồi mời học sinh vào bằng mã lớp.' },
  { icon: Joystick, title: 'Học sinh vào trận', text: 'Đi lần lượt 13 chặng: nghe kể chuyện, học thẻ kiến thức, trả lời câu hỏi rồi vào trận đánh. Cần gợi ý thì hỏi Trợ lý học tập.' },
  { icon: Trophy, title: 'Cả lớp cùng tiến bộ', text: 'Giáo viên theo dõi tiến độ và mức nắm vững của từng em, rồi mở phòng thi đấu bằng mã PIN để cả lớp thi trên điện thoại.' },
];

/** Bốn bước từ lúc nhà trường cấp tài khoản đến khi cả lớp ra trận */
const HowSection: React.FC<{ wide: boolean; onSection: (id: string, y: number) => void }> = ({ wide, onSection }) => {
  const { c } = useTheme();
  return (
    <SkyBand id="cach-hoat-dong" wide={wide} onSection={onSection}>
      <SkyPlate wide={wide}><SectionHeading eyebrow="Hướng dẫn tham gia" title="Cách" accent="hoạt động" description="Từ lúc nhà trường cấp tài khoản đến khi cả lớp cùng ra trận, chỉ bốn bước." wide={wide} singleLine testID="how-heading" /></SkyPlate>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'stretch' }}>
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * 90} style={{ flex: wide ? 1 : undefined }}>
            <Lift fill={wide} style={{ flex: wide ? 1 : undefined }}>
              <View style={[{ flex: wide ? 1 : undefined, borderRadius: 28, borderWidth: 1, padding: 22, gap: 12 }, SKY_CARD]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.logoRed, alignItems: 'center', justifyContent: 'center' }}>
                    <s.icon size={iconPx(18)} color={c.logoPaper} strokeWidth={1.8} />
                  </View>
                  <Txt f="heavy" size={40} color={c.logoGold} style={{ lineHeight: 44 }}>
                    {String(i + 1).padStart(2, '0')}
                  </Txt>
                </View>
                <Txt f="heavy" size={19} color={c.logoInk} style={{ lineHeight: 25 }}>
                  {s.title}
                </Txt>
                <Txt size={14.5} color={INK_SOFT} style={{ lineHeight: 22 }}>
                  {s.text}
                </Txt>
              </View>
            </Lift>
          </Reveal>
        ))}
      </View>
    </SkyBand>
  );
};

/**
 * Câu hỏi thường gặp, bố cục hai cột: bên trái là nhãn nhỏ, tiêu đề, một dòng giới thiệu và nút mở/thu gọn tất cả; bên phải là danh sách các câu
 * ngăn bằng đường kẻ mảnh, bấm để mở/đóng từng câu (có thể mở nhiều câu cùng lúc, mở sẵn câu đầu). Không có hiệu ứng trượt hay hiện dần.
 * Nút "Xem tất cả câu hỏi" mở trang đầy đủ /cau-hoi-thuong-gap (components/faq-page.tsx); sáu câu ở đây lấy từ constants/faq.ts.
 */
const FaqSection: React.FC<{ wide: boolean; onSection: (id: string, y: number) => void }> = ({ wide, onSection }) => {
  const { c } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const two = width >= 1000; // hai cột cần đủ chỗ: hẹp hơn thì xếp dọc
  const [open, setOpen] = useState<number[]>([0]);
  const toggle = (i: number) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));
  const h = wide ? 42 : 32;
  return (
    <SkyBand id="cau-hoi" wide={wide} onSection={onSection}>
      <SkyPlate wide={wide} max={SKY_W} style={{ flexDirection: two ? 'row' : 'column', alignItems: 'flex-start', gap: two ? 48 : 28, paddingVertical: wide ? 44 : 26 }}>
        <View style={{ width: two ? 380 : '100%', gap: 16 }}>
          <Txt f="bold" size={12.5} color={c.logoRed} upper style={{ letterSpacing: 1.6 }}>
            Có thể bạn đang tò mò
          </Txt>
          <Txt f="heavy" size={h} color={c.logoInk} accessibilityRole="header" style={{ lineHeight: h + 7, letterSpacing: -1 }}>
            Một vài điều{'\n'}
            <Txt f="serifItalic" size={h} color={c.logoRed} style={{ lineHeight: h + 9, letterSpacing: -0.5 }}>
              trước khi bắt đầu.
            </Txt>
          </Txt>
          <Txt f="medium" size={16} color={INK_SOFT} style={{ lineHeight: 24 }}>
            Hiểu thêm về Đông A và cách tham gia.
          </Txt>
          <Cta title="Xem tất cả câu hỏi" tone="logo" arrow onPress={() => router.push('/cau-hoi-thuong-gap')} testID="faq-all" />
        </View>
        <View style={{ flex: two ? 1 : undefined, width: two ? undefined : '100%', borderTopWidth: 1, borderTopColor: INK_LINE }}>
          {FAQ_HOME.map((f, i) => {
            const on = open.includes(i);
            return (
              <View key={f.q} style={{ borderBottomWidth: 1, borderBottomColor: INK_LINE }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: on }}
                  aria-expanded={on}
                  onPress={() => toggle(i)}
                  style={({ pressed }) => ({ minHeight: 64, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 16, opacity: pressed ? 0.8 : 1 })}
                >
                  <Txt f="heavy" size={wide ? 18 : 16.5} color={on ? c.logoRed : c.logoInk} style={{ flex: 1, lineHeight: 25 }}>
                    {f.q}
                  </Txt>
                  {on ? <X size={20} color={c.logoRed} strokeWidth={2.2} /> : <Plus size={20} color={INK_SOFT} strokeWidth={2.2} />}
                </Pressable>
                {on ? (
                  <View style={{ paddingBottom: 22, paddingRight: 36 }}>
                    <Txt size={15.5} color={INK_SOFT} style={{ lineHeight: 25 }}>
                      {f.a}
                    </Txt>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </SkyPlate>
    </SkyBand>
  );
};

// ---------------------------------------------------------------------- kêu gọi cuối trang và chân trang
/** 27/11/2026: tranh pixel quân dân nhà Trần mừng thắng trên sông Bạch Đằng (người dùng gửi) */
const CLOSING_ART = require('../assets/loi-moi-bach-dang.jpg') as ImageSourcePropType;
/** Lớp tối phủ tranh (đậm hơn ở giữa, nơi có tiêu đề và nút) */
const CLOSING_SCRIM = (WEB
  ? { backgroundImage: 'radial-gradient(ellipse 70% 62% at 50% 52%, rgba(8, 12, 20, 0.8) 0%, rgba(8, 12, 20, 0.52) 62%, rgba(8, 12, 20, 0.28) 100%)' }
  : { backgroundColor: 'rgba(8, 12, 20, 0.45)' }) as unknown as ViewStyle;

/** Lời mời cuối trang: tranh trong khung viền vàng nổi trên mây; đáy chừa chỗ cho viền mây và thuyền chèo của chân trang */
const ClosingSection: React.FC<{ wide: boolean }> = ({ wide }) => {
  const { c } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  return (
    <View testID="home-closing-section" style={{ width: '100%', paddingHorizontal: 16, paddingTop: wide ? 24 : 8, paddingBottom: (wide ? 56 : 36) + cloudEdgeHeight(width) }}>
      <SkyFrame wide={wide} style={{ minHeight: wide ? 480 : 340, justifyContent: 'center', backgroundColor: c.dem }}>
        <Image source={CLOSING_ART} resizeMode="cover" accessibilityLabel="Tranh minh họa quân dân nhà Trần mừng chiến thắng trên sông Bạch Đằng" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, CLOSING_SCRIM]} />
        <Reveal from="scale">
          <View style={{ alignItems: 'center', gap: 22, paddingHorizontal: 12, paddingVertical: 32 }}>
            <ClosingTitle wide={wide} />
            <View style={{ alignSelf: 'center' }}>
              <Cta title="Vào học ngay" tone="trang" arrow lg onPress={() => router.push('/portal')} testID="home-login-bottom" />
            </View>
          </View>
        </Reveal>
      </SkyFrame>
    </View>
  );
};

/** Liên kết cột "Khám phá" ở chân trang, theo thứ tự trên trang */
const FOOT_LINKS: Array<{ id: string; label: string }> = [
  { id: 'home', label: 'Về Đông A' },
  { id: 'danh-tuong', label: 'Danh tướng' },
  { id: 'khang-chien', label: 'Ba lần kháng chiến' },
  { id: 'cach-hoat-dong', label: 'Cách hoạt động' },
  { id: 'cau-hoi', label: 'Câu hỏi thường gặp' },
];

/** Chân trang nền xanh sông đậm (06/12/2026): chữ trắng trong ≥ 6:1, vàng sáng ≥ 5:1 */
const FOOT_BG = K.riverDeep;
const FOOT_TEXT = 'rgba(255, 255, 255, 0.86)';
const FOOT_GOLD = '#f7d36b';

const FootLink: React.FC<{ label: string; onPress: () => void; arrow?: boolean }> = ({ label, onPress, arrow = false }) => {
  const [hover, setHover] = useState(false), [focus, setFocus] = useState(false);
  const active = hover || focus;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.7 : 1 })}>
      <Txt f="medium" size={15} color={active ? FOOT_GOLD : K.cloud} style={{ textDecorationLine: active ? 'underline' : 'none' }}>
        {label}
      </Txt>
      {arrow ? <ArrowUpRight size={16} color={FOOT_GOLD} strokeWidth={2.2} /> : null}
    </Pressable>
  );
};

/** Chân trang dùng chung cho trang chủ và các trang thông tin, trên có viền mây, thuyền chèo và dải đỏ viền vàng như chân trang học sinh. Dưới 1000 px, phần giới thiệu nằm trên hai cột liên kết */
export const FooterSection: React.FC<{ wide: boolean; go: (id: string) => void; onTop?: () => void }> = ({ wide, go, onTop = () => go('home') }) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const three = width >= 1000;
  const head = (text: string) => (
    <Txt f="heavy" size={16} color={FOOT_GOLD} accessibilityRole="header" style={{ marginBottom: 6 }}>
      {text}
    </Txt>
  );
  return (
    <>
      <CloudEdge home="chan-trang" />
      <View testID="home-footer" style={{ width: '100%', backgroundColor: FOOT_BG, overflow: 'hidden' }}>
        <PatternOverlay opacity={0.05} />
        <View style={{ height: 9, backgroundColor: K.red, borderTopWidth: 3, borderTopColor: K.gold, borderBottomWidth: 1.5, borderBottomColor: K.redDeep }} />
        <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: 16, paddingTop: wide ? 56 : 40, paddingBottom: insets.bottom + 20, gap: 30 }}>
          <View style={{ flexDirection: wide ? 'row' : 'column', flexWrap: wide && !three ? 'wrap' : 'nowrap', justifyContent: 'space-between', gap: wide ? 40 : 32 }}>
            <View style={{ width: three ? 340 : '100%', gap: 16 }}>
              <BrandLogo light />
              <Txt size={14.5} color={FOOT_TEXT} style={{ lineHeight: 23 }}>
                Nền tảng học tập game hóa hỗ trợ khám phá lịch sử ba lần kháng chiến chống Nguyên – Mông thời Trần.
              </Txt>
            </View>
            {WEB && (
              <View testID="footer-explore-column" style={{ minWidth: wide ? 220 : undefined }}>
                {head('Khám phá')}
                {FOOT_LINKS.map((l) => (
                  <FootLink key={l.id} label={l.label} onPress={() => go(l.id)} />
                ))}
              </View>
            )}
            <View testID="footer-history-column" style={{ width: wide ? 300 : '100%' }}>
              {head('Khám phá lịch sử thời Trần')}
              <FootLink label="Điều khoản sử dụng" arrow onPress={() => router.push('/dieu-khoan-su-dung')} />
              <FootLink label="Câu hỏi thường gặp" arrow onPress={() => router.push('/cau-hoi-thuong-gap')} />
              <FootLink label="Thông tin hình ảnh" arrow onPress={() => router.push('/thong-tin-hinh-anh')} />
            </View>
          </View>
          <View style={{ borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.2)', paddingTop: 18, paddingRight: wide && width < 1260 ? 64 : 0, flexDirection: wide ? 'row' : 'column', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <Txt size={13} color={FOOT_TEXT} center={!wide}>
              © 2026 · Bản quyền thuộc quản lý Đông A
            </Txt>
            <Txt size={13} color={FOOT_TEXT} center>
              Học Sử vui như chơi game
            </Txt>
            <Pressable accessibilityRole="link" accessibilityLabel="Về đầu trang" onPress={onTop} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.7 : 1 })}>
              <Txt size={13} color={FOOT_TEXT}>
                Về đầu trang
              </Txt>
              <ArrowUp size={18} color={FOOT_GOLD} strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>
      </View>
    </>
  );
};

/** Toàn bộ nội dung trang chủ, theo thứ tự từ trên xuống (onSection báo vị trí các phần có neo cho thanh điều hướng) */
export const HomeSections: React.FC<{ wide: boolean; go: (id: string) => void; onSection: (id: string, y: number) => void; onVideoImmersiveChange: (on: boolean) => void; onVideoSoundChange?: (on: boolean) => void }> = ({ wide, go, onSection, onVideoImmersiveChange, onVideoSoundChange }) => {
  const { c } = useTheme();
  return (
  <>
    <HeroSection wide={wide} go={go} />
    <SkyMist wide={wide} color={c.logoPaper} />
    <PhaseCampaignGallery wide={wide} onSection={onSection} />
    {/* 27/11/2026: "Muốn làm Trạng nguyên?", Bậc danh hiệu và Bảng vàng lấy từ sảnh của nhánh feat/giao_dien_hs_than_thien (components/home-hall.tsx) */}
    <TrangNguyenSection wide={wide} />
    <HomeVideo wide={wide} onImmersiveChange={onVideoImmersiveChange} onSoundChange={onVideoSoundChange} />
    {/* 06/12/2026: đã xóa khối "Nơi học sinh khám phá lịch sử" (Tính năng) và sân khấu Bảng vàng */}
    {/* Mục "Danh tướng" của thanh điều hướng: khu Bậc danh hiệu / Nhân vật thời Trần (thay khối "Các vị vua thời Trần" đã xóa ngày 27/11/2026) */}
    <View id="danh-tuong" onLayout={(e) => onSection('danh-tuong', e.nativeEvent.layout.y)} style={ANCHOR}>
      <TranShowcase initial="ranks" />
    </View>
    <ExplorerSection wide={wide} onSection={onSection} />
    <QuotesSection wide={wide} onSection={onSection} />
    {/* 27/11/2026 (ảnh 15 người dùng gửi lại): thư viện tranh của sảnh nhánh feat/giao_dien_hs_than_thien, ngay sau "Lời ông cha còn vang mãi" */}
    <GallerySection wide={wide} />
    <HowSection wide={wide} onSection={onSection} />
    <FaqSection wide={wide} onSection={onSection} />
    <ClosingSection wide={wide} />
    <FooterSection wide={wide} go={go} />
  </>
  );
};
