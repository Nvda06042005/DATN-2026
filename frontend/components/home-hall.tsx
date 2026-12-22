/**
 * Các khối trang chủ lấy từ sảnh của nhánh feat/giao_dien_hs_than_thien (27/11/2026, người dùng gửi ảnh từng khối và chỗ đặt):
 *  - TrangNguyenSection: "Muốn làm Trạng nguyên?" – ba cách học (ảnh feature-*.png), đặt dưới "Mười ba chặng hành trình".
 *  - TranShowcase: hai thẻ "Bậc danh hiệu (5)" / "Nhân vật thời Trần (9)" ngay sau "Muốn làm Trạng nguyên?" (khung video giới thiệu ở giữa đã xóa 22/12/2026; khu "Nơi học sinh khám phá lịch sử" đã xóa 06/12/2026; mục "Danh tướng" của thanh điều hướng
 *    cuộn tới đây và mở thẻ Nhân vật – openShowcaseTab). Khối "Các vị vua thời Trần" cũ đã xóa theo yêu cầu.
 *  - Sân khấu Bảng vàng (BoardStage) đã xóa ngày 06/12/2026 theo yêu cầu người dùng ("xóa Bảng vàng").
 *  - GallerySection: "THƯ VIỆN – Sống động & sáng tạo", 10 tranh tự đổi chỗ, đặt sau "Lời ông cha còn vang mãi".
 * Màu (06/12/2026, người dùng: "những gam màu này chỉnh lại cho hết toàn bộ trang chủ"): gam cảnh Hoàng thành SKY_COURT trong constants/theme.ts –
 * trời xanh, mây trắng, xanh lá cây, vàng gạch, đỏ thảm, xanh sông (LOGO dưới đây lấy từ SKY_COURT). Riêng khu trưng bày từ 10/12/2026 là sân khấu vinh danh
 * sáng một gam xanh trời (`STAGE`; bản xanh đêm đầu tiên bị chê "vẫn còn tối quá" cùng ngày), không còn xanh lá. Chữ: điều kiện danh hiệu theo luật hiện tại (năm danh hiệu của học sinh, RANKS trong
 * lib/scholar-rank.ts); tiểu sử nhân vật lấy HERO_PROFILE (đã đối chiếu Wikipedia tiếng Việt), không dùng lời giới thiệu cũ của nhánh
 * (Hội nghị Diên Hồng do Thượng hoàng Thánh Tông triệu tập đầu năm 1285, không phải Trần Nhân Tông năm 1284; vài câu trích chưa tìm được nguồn).
 * Hiệu ứng: nhân vật / bậc vừa chọn hiện ra (mờ → rõ, nổi lên), đèn rọi quét chậm, đèn chiếu xuống người được vinh danh, hào quang tỏa tia xoay chậm sau thẻ,
 * vầng sáng, đốm sao lấp lánh, kim tuyến vàng và đỏ rơi, vệt sáng lướt qua ruy-băng tên, hoa văn trống đồng xoay chậm.
 * Tất cả đứng yên khi bật giảm chuyển động (kim tuyến thì ẩn), vòng lặp dừng khi khối ra khỏi màn hình. Ảnh nặng (chibi, tranh danh hiệu) chỉ nạp khi khối sắp vào màn hình.
 * Máy tính không có card đồ họa (mức chuyển động của nền mây dưới 2, `useDecorGear`) cũng thấy sân khấu đứng yên; máy khác chạy mọi hiệu ứng cùng nhịp 50 ms (`StageLoop`).
 */
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type ViewInstance, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { Bob, Loop, useOnScreen } from '@/components/motion';
import { useDecorGear } from '@/components/portal/CloudSky';
import { HALL_ART, HALL_RANK_ART } from '@/components/portal/HallMedia';
import { DrumSun } from '@/components/portal/StudentArt';
import { SkyFrame, SkyPlate } from '@/components/section-heading';
import { Txt } from '@/components/ui';
import { HERO_PROFILE } from '@/constants/heroes';
import { RANKS } from '@/lib/scholar-rank';
import { useReduceMotion } from '@/hooks/use-motion';
import { SKY_COURT as K } from '@/constants/theme';

const WEB = Platform.OS === 'web';
const NATIVE = !WEB;

/**
 * Sân khấu vinh danh của khu trưng bày (10/12/2026, người dùng: "Đổi background này đi, tôi muốn nó đồng nhất và có hiệu ứng giống kiểu hoa hậu á, tôn vinh,
 * bỏ màu xanh lá cây"): một gam màu cho cả khung, thẻ tranh, sân khấu nhân vật và khay chọn – không còn nền tán cây xanh lá hay nền riêng từng nhân vật.
 * Bản xanh đêm đầu tiên bị chê "nhìn này vẫn còn tối quá" (cùng ngày) nên sân khấu sáng lên: xanh lam ở giàn đèn phía trên, xanh trời ở giữa, sàn sáng
 * (cùng họ màu trời của trang chủ), ánh đèn trắng – không phủ vàng trong suốt lên nền xanh vì hai màu pha ra màu rêu. Chữ nằm trên tấm trắng `plate`
 * (chữ `ink` ≈ 12 : 1, nhãn đỏ ≈ 6 : 1) hoặc ruy-băng vàng, không đặt chữ thẳng lên nền xanh. Không đưa lại nền tối.
 */
const STAGE = {
  top: '#2f7fc4', mid: '#5aa8de', floor: '#aedcf4', bg: '#5aa8de',
  cardTop: '#2a73b8', card: '#4a98d6', cardFloor: '#a3d6f2',
  plate: 'rgba(255,255,255,0.95)', tray: 'rgba(255,255,255,0.3)', line: 'rgba(255,255,255,0.8)', light: '#ffffff',
} as const;
/** Nền của khung: chuyển từ giàn đèn xuống sàn sáng, thêm vầng sáng trắng ở mép trên (ứng dụng cài trên máy: một màu `bg`) */
const STAGE_BG = (WEB
  ? { backgroundColor: STAGE.bg, backgroundImage: `radial-gradient(ellipse 70% 40% at 50% 0%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 72%), linear-gradient(180deg, ${STAGE.top} 0%, ${STAGE.mid} 46%, ${STAGE.floor} 100%)` }
  : { backgroundColor: STAGE.bg }) as ViewStyle;
/** Nền thẻ tranh, sân khấu nhân vật, ô ảnh của khay: cùng họ màu, đậm hơn khung một chút để đèn rọi nổi lên */
const CARD_BG = (WEB
  ? { backgroundColor: STAGE.card, backgroundImage: `linear-gradient(180deg, ${STAGE.cardTop} 0%, ${STAGE.card} 58%, ${STAGE.cardFloor} 100%)` }
  : { backgroundColor: STAGE.card }) as ViewStyle;

/** Màu chữ và ruy-băng: ruy-băng vàng viền thảm đỏ, chữ xanh mực trên tấm trắng / ruy-băng vàng (chữ `ink` trên `gold` ≥ 6 : 1) */
const LOGO = {
  ink: K.ink,
  red: K.red,
  gold: K.gold, goldLight: K.goldSoft,
  paper: K.creamSoft,
};

/** Chỉ nạp ảnh khi khối sắp vào màn hình (web, sớm 600 px); ứng dụng gốc hoặc trình duyệt thiếu IntersectionObserver thì nạp ngay */
function useSeen(): [React.RefObject<ViewInstance | null>, boolean] {
  const ref = useRef<ViewInstance>(null);
  const [seen, setSeen] = useState(!WEB);
  useEffect(() => {
    if (seen) return undefined;
    const el = ref.current as unknown as Element | null;
    if (!el || typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined; }
    const io = new IntersectionObserver((list) => { if (list.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return [ref, seen];
}

/** Giá trị 0 → 1 mỗi lần `key` đổi (nhân vật / bậc vừa chọn hiện ra); lần hiển thị đầu và khi bật giảm chuyển động thì hiện ngay */
function useEnter(key: string): Animated.Value {
  const reduce = useReduceMotion();
  const v = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return undefined; }
    if (reduce) { v.setValue(1); return undefined; }
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 560, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE });
    a.start();
    return () => a.stop();
  }, [key, reduce, v]);
  return v;
}

// ---------------------------------------------------------------------- 1. Muốn làm Trạng nguyên?
const FEATURES: ReadonlyArray<{ image: ImageSourcePropType; title: string; text: string }> = [
  { image: HALL_ART.featureGame, title: 'HỌC QUA TRÒ CHƠI', text: 'Vượt các chặng của ba cuộc kháng chiến 1258 · 1285 · 1287–1288, mở hòm báu, tích sao để đi từ Học trò tới Trạng nguyên.' },
  { image: HALL_ART.featureMap, title: 'NHẬP VAI & BẢN ĐỒ', text: 'Nghe Rồng Con kể chuyện, vào trận đánh, cắm cọc ở Bạch Đằng và theo dõi trên bản đồ lịch sử.' },
  { image: HALL_ART.featureAi, title: 'ÔN TẬP & TRỢ LÝ AI', text: 'Chấm điểm tức thì, luyện lại câu hay sai, thi đấu cùng lớp và hỏi đáp sử liệu cùng Trợ lý học tập mọi lúc.' },
];

/** Trên nền mây (08/12/2026): cả khối nằm trên một bảng trắng */
export const TrangNguyenSection: React.FC<{ wide: boolean }> = ({ wide }) => {
  const { width } = useWindowDimensions();
  const compact = width < 640;
  const [ref, seen] = useSeen();
  const big = compact ? 25 : 35;
  return (
    <View ref={ref} testID="home-trang-nguyen" style={{ width: '100%', paddingTop: wide ? 40 : 24, paddingBottom: 24, paddingHorizontal: 16 }}>
      <SkyPlate wide={wide} max={1080} style={{ alignItems: 'center', gap: 18, paddingVertical: wide ? 48 : 28 }}>
        <View style={{ alignItems: 'center', gap: 8 }}>
          <Txt f="heavy" size={big} color={K.ink} center accessibilityRole="header" style={{ letterSpacing: 0.8, lineHeight: compact ? 34 : 44 }}>
            MUỐN LÀM <Txt f="heavy" size={big} color={K.red}>{'“ TRẠNG NGUYÊN ”'}</Txt>{' ?'}
          </Txt>
          <Txt f="serifItalic" size={17} color={K.inkSoft} center>“ Học hết mình, chinh phục sử Trần ”</Txt>
          <View style={{ width: 48, height: 3.5, borderRadius: 2, backgroundColor: K.river, marginTop: 4 }} />
        </View>
        <Txt size={compact ? 16 : 19} color={K.ink} center style={{ maxWidth: 820, lineHeight: compact ? 25 : 30 }}>
          <Txt f="heavy" size={compact ? 16 : 19} color={K.red}>HÀO KHÍ ĐÔNG A</Txt> giúp mỗi giờ học Lịch sử trở nên sống động và đáng nhớ thông qua hành trình ba lần kháng chiến chống quân Mông – Nguyên thời Trần.
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: compact ? 20 : 32, marginTop: 18, width: '100%' }}>
          {FEATURES.map(({ image, title, text }) => (
            <View key={title} style={{ flexGrow: 1, flexBasis: 260, maxWidth: 340, alignItems: 'center', gap: 12, paddingHorizontal: 10 }}>
              <View style={{ width: 148, height: 118 }}>
                {seen ? <Image source={image} style={{ width: 148, height: 118 }} resizeMode="contain" accessibilityLabel={`Minh họa ${title.toLowerCase()}`} /> : null}
              </View>
              <Txt f="heavy" size={18} color={K.forest} center style={{ letterSpacing: 0.6 }}>{title}</Txt>
              <Txt size={14} color={K.inkSoft} center style={{ lineHeight: 22 }}>{text}</Txt>
            </View>
          ))}
        </View>
      </SkyPlate>
    </View>
  );
};

// ---------------------------------------------------------------------- 2. Bậc danh hiệu (5) & Nhân vật thời Trần (9)
/** Năm danh hiệu: dùng chung thang danh hiệu của trò chơi (lib/scholar-rank.ts – Phần 1 · 1258, Phần 2 · 1285, Phần 3 · 1287–1288; 30/11/2026 bỏ bản sao cũ ghi điều kiện theo khối lớp của trang học sinh trước) */

interface CastMember { key: string; name: string; short: string; title: string; era: string; image: ImageSourcePropType; bio: string; deed: string; quote?: string }
const P = HERO_PROFILE;
/** Chín nhân vật như ảnh chibi của nhánh; chữ lấy từ HERO_PROFILE (Wikipedia tiếng Việt), chỉ giữ câu trích đã có nguồn trong dữ liệu trang chủ; mọi nhân vật cùng một nền sân khấu (10/12/2026) */
const CAST: ReadonlyArray<CastMember> = [
  { key: 'tran-hung-dao', name: 'Trần Hưng Đạo', short: 'Trần Hưng Đạo', title: P.tran_hung_dao.rank, era: '? – 1300', image: HALL_ART.tranHungDao, bio: P.tran_hung_dao.summary, deed: P.tran_hung_dao.deeds[1] },
  { key: 'tran-thai-tong', name: 'Vua Trần Thái Tông', short: 'Vua Trần', title: P.tran_thai_tong.rank, era: P.tran_thai_tong.years, image: HALL_ART.vuaTran, bio: P.tran_thai_tong.summary, deed: P.tran_thai_tong.deeds[1] },
  { key: 'tran-nhan-tong', name: 'Vua Trần Nhân Tông', short: 'Trần Nhân Tông', title: P.tran_nhan_tong.rank, era: P.tran_nhan_tong.years, image: HALL_ART.tranNhanTong, bio: P.tran_nhan_tong.summary, deed: P.tran_nhan_tong.deeds[1] },
  { key: 'tran-thu-do', name: 'Trần Thủ Độ', short: 'Trần Thủ Độ', title: P.tran_thu_do.rank, era: P.tran_thu_do.years, image: HALL_ART.tranThuDo, bio: P.tran_thu_do.summary, deed: P.tran_thu_do.deeds[1], quote: '“Đầu thần chưa rơi xuống đất, bệ hạ đừng lo gì khác.” (1258)' },
  { key: 'tran-quang-khai', name: 'Trần Quang Khải', short: 'Trần Quang Khải', title: P.tran_quang_khai.rank, era: P.tran_quang_khai.years, image: HALL_ART.tranQuangKhai, bio: P.tran_quang_khai.summary, deed: P.tran_quang_khai.deeds[0], quote: '“Đoạt sáo Chương Dương độ, Cầm hồ Hàm Tử quan.” (Tụng giá hoàn kinh sư)' },
  { key: 'tran-khanh-du', name: 'Trần Khánh Dư', short: 'Trần Khánh Dư', title: P.tran_khanh_du.rank, era: '1240? – 1339', image: HALL_ART.tranKhanhDu, bio: P.tran_khanh_du.summary, deed: P.tran_khanh_du.deeds[1] },
  { key: 'tran-nhat-duat', name: 'Trần Nhật Duật', short: 'Trần Nhật Duật', title: P.tran_nhat_duat.rank, era: P.tran_nhat_duat.years, image: HALL_ART.tranNhatDuat, bio: P.tran_nhat_duat.summary, deed: P.tran_nhat_duat.deeds[1] },
  { key: 'yet-kieu', name: 'Yết Kiêu', short: 'Yết Kiêu', title: P.yet_kieu.rank, era: P.yet_kieu.years, image: HALL_ART.yetKieu, bio: P.yet_kieu.summary, deed: P.yet_kieu.deeds[0] },
  {
    key: 'quan-nguyen', name: 'Quân Mông Cổ – Nguyên', short: 'Quân Nguyên', title: 'Các đạo quân xâm lược phương Bắc', era: '1258 · 1285 · 1287 – 1288', image: HALL_ART.tuongNguyenMong,
    bio: 'Năm 1258 là quân Mông Cổ do Ngột Lương Hợp Thai chỉ huy; năm 1285 và 1287 – 1288 là quân Nguyên với các tướng Thoát Hoan, Toa Đô, Ô Mã Nhi. Cả ba lần tiến đánh Đại Việt đều phải rút về nước.',
    deed: 'Thua ở Đông Bộ Đầu (1258); Hàm Tử, Chương Dương, Tây Kết (1285); Vân Đồn và Bạch Đằng (1287 – 1288).',
  },
];

type ShowcaseMode = 'ranks' | 'heroes';
const tabListeners = new Set<(mode: ShowcaseMode) => void>();
/** Thanh điều hướng / chân trang gọi trước khi cuộn tới "danh-tuong": mở sẵn thẻ cần xem (Danh tướng → Nhân vật thời Trần) */
export function openShowcaseTab(mode: ShowcaseMode): void {
  tabListeners.forEach((fn) => fn(mode));
}

/** Hình thoi nhỏ đầu ruy-băng tên */
const Diamond: React.FC = () => (
  <View style={{ width: 22, height: 22, borderWidth: 2.5, borderColor: LOGO.ink, transform: [{ rotate: '45deg' }], alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: 8, height: 8, backgroundColor: LOGO.ink }} />
  </View>
);

/**
 * Sân khấu đứng yên: bật giảm chuyển động, hoặc máy tính không có card đồ họa (mức chuyển động của nền mây dưới 2). Trên máy vẽ bằng CPU, đèn quét,
 * kim tuyến, đốm sao làm trình duyệt vẽ lại gần 60 khung hình mỗi giây, CPU tăng gấp đôi rưỡi (đo ngày 10/12/2026).
 */
const StillStage = createContext(false);
/** Hiệu ứng lặp của sân khấu: mọi hình đổi cùng nhịp 50 ms (`sync`) nên trình duyệt chỉ ghép khoảng 20 khung hình mỗi giây; sân khấu đứng yên thì đứng yên */
const StageLoop: React.FC<React.ComponentProps<typeof Loop>> = (props) => {
  const still = useContext(StillStage);
  return <Loop {...props} off={still} sync />;
};

/** Vệt sáng lướt qua ruy-băng như dải băng của người đăng quang: lướt trong 1,7 giây rồi nghỉ; giảm chuyển động thì nằm ngoài ruy-băng (không thấy) */
const SHINE: Keyframe[] = [{ transform: 'translateX(0%)' }, { transform: 'translateX(350%)', offset: 0.32 }, { transform: 'translateX(350%)' }];

/** Ruy-băng vàng mặt trời mang tên bậc / nhân vật */
const Ribbon: React.FC<{ title: string; sub?: string; wide: boolean; minWidth: number }> = ({ title, sub, wide, minWidth }) => (
  <View style={{
    alignSelf: 'flex-start', minWidth: wide ? minWidth : '100%', maxWidth: '100%', backgroundColor: LOGO.gold, borderRadius: 4, paddingVertical: 12, paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', gap: 14, borderLeftWidth: 6, borderLeftColor: LOGO.red, overflow: 'hidden', ...(WEB ? { boxShadow: '3px 4px 12px rgba(18,70,120,0.3), 0 0 24px rgba(255,255,255,0.6)' } : null),
  } as ViewStyle}>
    {/* vẽ trước chữ nên nằm dưới chữ */}
    {WEB ? (
      <StageLoop frames={SHINE} ms={5200} pointerEvents="none" testID="home-ribbon-shine"
        style={{ position: 'absolute', top: 0, bottom: 0, left: '-40%', width: '40%', backgroundImage: 'linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.62) 50%, rgba(255,255,255,0) 100%)' } as ViewStyle} />
    ) : null}
    <Diamond />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Txt f="heavy" size={wide ? 25 : 21} color={LOGO.ink} accessibilityRole="header">{title}</Txt>
      {sub ? <Txt f="semibold" size={13} color={K.wood} style={{ lineHeight: 18 }}>{sub}</Txt> : null}
    </View>
  </View>
);

/**
 * Thẻ nhỏ trong khay chọn: ảnh mờ bớt khi chưa chọn (chữ giữ nguyên độ đậm để dễ đọc). 10/12/2026: ô đang chọn chỉ phóng to khung ảnh (trước phóng cả ô nên tên và chấm thấp hơn ô bên cạnh 2–3 px);
 * nhãn tên giãn bằng nhãn cao nhất trong hàng (hàng đặt `alignItems: 'stretch'`) để tên một dòng và hai dòng có chấm thẳng hàng.
 */
const Thumb: React.FC<{ label: string; selected: boolean; onPress: () => void; testID: string; a11y: string; children: React.ReactNode; boxStyle: ViewStyle; small: boolean }> = ({ label, selected, onPress, testID, a11y, children, boxStyle, small }) => (
  <Pressable testID={testID} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={a11y}
    style={({ pressed }) => ({ flex: 1, minWidth: 0, alignItems: 'center', gap: 7, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <View style={[{ width: '100%', borderRadius: 12, overflow: 'hidden', borderWidth: selected ? 2.5 : 1, borderColor: selected ? LOGO.gold : 'rgba(255,255,255,0.85)', opacity: selected ? 1 : 0.66, transform: [{ scale: selected ? 1.04 : 1 }] }, boxStyle]}>
      {children}
    </View>
    <View style={{ width: '100%', flexGrow: 1, minHeight: 26, paddingHorizontal: 4, paddingVertical: 5, borderRadius: 12, backgroundColor: selected ? LOGO.gold : 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' }}>
      <Txt f={selected ? 'heavy' : 'bold'} size={small ? 10.5 : 11.5} color={LOGO.ink} numberOfLines={3} center style={{ lineHeight: small ? 13 : 15 }}>{label}</Txt>
    </View>
    <View style={{ width: 7, height: 7, borderRadius: 4, borderWidth: 1.5, borderColor: selected ? LOGO.gold : 'rgba(255,255,255,0.95)', backgroundColor: selected ? LOGO.gold : 'transparent' }} />
  </Pressable>
);

/** Nhân vật đứng trong thẻ lớn, nhún nhẹ (đứng yên khi bật giảm chuyển động) */
const CastFigure: React.FC<{ source: ImageSourcePropType; label: string; w: number; h: number }> = ({ source, label, w, h }) => {
  const still = useContext(StillStage);
  return (
    <Bob px={5} off={still} sync>
      <Image source={source} style={{ width: w, height: h, marginBottom: 8 }} resizeMode="contain" accessibilityLabel={`${label} (tranh minh họa)`} />
    </Bob>
  );
};

const TURN: Keyframe[] = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }];
const fades = (...o: number[]): Keyframe[] => o.map((opacity) => ({ opacity }));
/** Đốm sao bốn cánh lấp lánh quanh nhân vật */
const Sparkle: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 18 18">
    <Path d="M9 0 L10.8 7.2 L18 9 L10.8 10.8 L9 18 L7.2 10.8 L0 9 L7.2 7.2 Z" fill={color} />
  </Svg>
);

// ---------------------------------------------------------------------- ánh sáng sân khấu vinh danh (10/12/2026)
/** Đốm sao lóe lên rồi tắt dần; mốc đầu giống `style` của đốm (giảm chuyển động thì đứng yên mờ) */
const TWINKLE: Keyframe[] = [{ opacity: 0.3, transform: 'scale(0.55)' }, { opacity: 1, transform: 'scale(1.05)', offset: 0.45 }, { opacity: 0.3, transform: 'scale(0.55)' }];
const TWINKLE_STILL = { opacity: 0.3, transform: [{ scale: 0.55 }] };

/** Luồng đèn rọi hình nón: sáng ở chỗ đèn, nhạt dần xuống dưới (SVG nên chạy cả web lẫn ứng dụng) */
const Beam: React.FC<{ id: string; top: number; w?: number | string; h?: number | string }> = ({ id, top, w = '100%', h = '100%' }) => (
  <Svg width={w} height={h} viewBox="0 0 100 100" preserveAspectRatio="none">
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={STAGE.light} stopOpacity={top} />
        <Stop offset="0.6" stopColor={STAGE.light} stopOpacity={top * 0.3} />
        <Stop offset="1" stopColor={STAGE.light} stopOpacity={0} />
      </LinearGradient>
    </Defs>
    <Polygon points="43,0 57,0 100,100 0,100" fill={`url(#${id})`} />
  </Svg>
);

/** Đốm sao rải khắp khung (tỉ lệ theo khung), mỗi đốm một nhịp để không lóe cùng lúc */
const TWINKLES: ReadonlyArray<{ x: number; y: number; s: number; ms: number }> = [
  { x: 0.035, y: 0.16, s: 13, ms: 2600 }, { x: 0.965, y: 0.22, s: 15, ms: 3100 }, { x: 0.3, y: 0.035, s: 10, ms: 2300 }, { x: 0.71, y: 0.04, s: 11, ms: 3500 },
  { x: 0.025, y: 0.6, s: 10, ms: 3400 }, { x: 0.975, y: 0.68, s: 12, ms: 2800 }, { x: 0.32, y: 0.975, s: 9, ms: 3700 }, { x: 0.74, y: 0.97, s: 11, ms: 2500 },
];
/** Kim tuyến vàng rơi chậm: vị trí ngang, pha bắt đầu (để không rơi cùng lúc), thời gian một lượt, độ trôi ngang, số vòng xoay, cỡ, màu */
const GLITTER: ReadonlyArray<{ x: number; phase: number; ms: number; drift: number; turns: number; size: number; tone: string }> = [
  { x: 0.05, phase: 0.12, ms: 11800, drift: 22, turns: 2, size: 6, tone: '#f3c552' },
  { x: 0.15, phase: 0.58, ms: 13600, drift: -14, turns: 3, size: 5, tone: '#ffffff' },
  { x: 0.26, phase: 0.31, ms: 10400, drift: 18, turns: 2, size: 7, tone: '#ffcf3d' },
  { x: 0.38, phase: 0.83, ms: 12900, drift: -20, turns: 3, size: 5, tone: '#e0483a' },
  { x: 0.49, phase: 0.45, ms: 14200, drift: 12, turns: 2, size: 6, tone: '#ffffff' },
  { x: 0.6, phase: 0.07, ms: 11200, drift: -16, turns: 3, size: 7, tone: '#f3c552' },
  { x: 0.71, phase: 0.67, ms: 13100, drift: 20, turns: 2, size: 5, tone: '#ffffff' },
  { x: 0.82, phase: 0.24, ms: 10900, drift: -22, turns: 3, size: 6, tone: '#ffcf3d' },
  { x: 0.93, phase: 0.9, ms: 12400, drift: 14, turns: 2, size: 7, tone: '#e0483a' },
  { x: 0.55, phase: 0.74, ms: 15000, drift: -10, turns: 2, size: 5, tone: '#f3c552' },
];
/** Một lượt rơi từ trên mép khung xuống quá đáy khung; bắt đầu giữa chừng ở `phase`, nhảy về đầu khi ra khỏi khung (lúc khuất, không thấy) */
const fall = (h: number, phase: number, drift: number, turns: number): { frames: Keyframe[]; still: ViewStyle } => {
  const at = (t: number): { x: number; y: number; r: number } => ({ x: Math.round(drift * t), y: Math.round(-16 + t * (h + 32)), r: Math.round(t * turns * 360) });
  const css = (t: number): string => { const p = at(t); return `translate(${p.x}px, ${p.y}px) rotate(${p.r}deg)`; };
  const p0 = at(phase);
  return {
    frames: [{ offset: 0, transform: css(phase) }, { offset: 1 - phase, transform: css(1) }, { offset: 1 - phase, transform: css(0) }, { offset: 1, transform: css(phase) }],
    still: { transform: [{ translateX: p0.x }, { translateY: p0.y }, { rotate: `${p0.r}deg` }] },
  };
};

/**
 * Ánh sáng phủ cả khung, nằm sau mọi nội dung và không nhận chạm: hai đèn ở hai góc trên rọi chéo xuống, quét chậm qua lại; vũng sáng dưới sàn;
 * đốm sao lấp lánh quanh mép khung; kim tuyến vàng rơi chậm. Sân khấu đứng yên (`StillStage`): đèn đứng yên chéo vào giữa, đốm sao đứng yên, không có kim tuyến.
 */
const StageLights: React.FC = () => {
  const still = useContext(StillStage);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { w, h } = size;
  const beamW = Math.round(w * 0.46), beamH = Math.round(Math.min(h * 1.05, 980));
  return (
    <View pointerEvents="none" testID="home-stage-lights" style={StyleSheet.absoluteFill}
      onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (Math.abs(width - w) > 2 || Math.abs(height - h) > 2) setSize({ w: width, h: height }); }}>
      {w > 0 ? (
        <>
          <View style={[{ position: 'absolute', left: '6%', right: '6%', bottom: -60, height: 160, borderRadius: 999 }, (WEB
            ? { backgroundImage: 'radial-gradient(ellipse at center, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0) 70%)' }
            : { backgroundColor: 'rgba(255,255,255,0.18)' }) as ViewStyle]} />
          {([['l', 0.07, -26, -7, 9600], ['r', 0.93, 26, 7, 11200]] as const).map(([k, x, a, b, ms]) => (
            <React.Fragment key={k}>
              <StageLoop frames={[a, b, a].map((d) => ({ transform: `rotate(${d}deg)`, easing: 'ease-in-out' }))} ms={ms}
                style={{ position: 'absolute', top: -4, left: Math.round(w * x - beamW / 2), width: beamW, height: beamH, transformOrigin: '50% 0%', transform: [{ rotate: `${a}deg` }] } as ViewStyle}>
                <Beam id={`home-stage-beam-${k}`} top={0.3} w={beamW} h={beamH} />
              </StageLoop>
              {/* chụp đèn ở mép trên */}
              <View style={{ position: 'absolute', top: -8, left: Math.round(w * x - 13), width: 26, height: 18, borderBottomLeftRadius: 13, borderBottomRightRadius: 13, backgroundColor: '#1d4f86', borderWidth: 1.5, borderColor: K.gold, ...(WEB ? { boxShadow: '0 5px 18px 5px rgba(255,255,255,0.6)' } : null) } as ViewStyle} />
            </React.Fragment>
          ))}
          {TWINKLES.map((t, k) => (
            <StageLoop key={k} frames={TWINKLE} ms={t.ms} style={[{ position: 'absolute', left: Math.round(t.x * w - t.s / 2), top: Math.round(t.y * h - t.s / 2) }, TWINKLE_STILL]}>
              <Sparkle size={t.s} color="#ffffff" />
            </StageLoop>
          ))}
          {still ? null : GLITTER.map((g, k) => {
            const f = fall(h, g.phase, g.drift, g.turns);
            return (
              <StageLoop key={k} frames={f.frames} ms={g.ms} style={[{ position: 'absolute', top: 0, left: Math.round(g.x * w), width: g.size, height: Math.round(g.size * 1.7), borderRadius: 1.5, backgroundColor: g.tone, opacity: 0.95 }, f.still]} />
            );
          })}
        </>
      ) : null}
    </View>
  );
};

/** Vầng sáng trắng tỏa ra quanh mép thẻ người được vinh danh (ứng dụng cài trên máy: không có) */
const HALO = (WEB ? { boxShadow: '0 0 26px 8px rgba(255,255,255,0.9), 0 0 84px 26px rgba(255,255,255,0.42)' } : null) as ViewStyle | null;
const RAY_COUNT = 16;
/** Hào quang tỏa tia như lúc đăng quang: 16 tia trắng nhạt dần ra ngoài, nằm sau thẻ người / bậc được vinh danh */
const Rays: React.FC<{ id: string }> = ({ id }) => {
  const at = (a: number): string => `${(Math.cos(a) * 50).toFixed(2)},${(Math.sin(a) * 50).toFixed(2)}`;
  const half = Math.PI / (RAY_COUNT * 2);
  return (
    <Svg width="100%" height="100%" viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid meet">
      <Defs>
        <RadialGradient id={id} cx="0" cy="0" r="50" fx="0" fy="0" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.62} />
          <Stop offset="0.55" stopColor="#ffffff" stopOpacity={0.2} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {Array.from({ length: RAY_COUNT }, (_, i) => {
        const a = (i / RAY_COUNT) * Math.PI * 2;
        return <Polygon key={i} points={`0,0 ${at(a - half)} ${at(a + half)}`} fill={`url(#${id})`} />;
      })}
    </Svg>
  );
};
/** Đốm sao lóe ở mép thẻ người được vinh danh (vẽ trên thẻ) */
const HONOR_SPARKS: ReadonlyArray<{ at: ViewStyle; s: number; ms: number }> = [
  { at: { left: -12, top: '9%' }, s: 20, ms: 2700 }, { at: { right: -10, top: -10 }, s: 16, ms: 3300 },
  { at: { right: -14, top: '56%' }, s: 13, ms: 2400 }, { at: { left: '14%', bottom: -12 }, s: 17, ms: 3600 },
];

/**
 * Người / bậc được vinh danh như lúc đăng quang: hào quang tỏa tia xoay rất chậm sau thẻ, đèn chiếu từ trên xuống (lộ ra hai bên và phía trên thẻ),
 * vầng sáng trắng thở nhẹ quanh thẻ, đốm sao lóe ở mép thẻ. `style` là cỡ của thẻ.
 */
const Honor: React.FC<{ style: ViewStyle; beamId: string; children: React.ReactNode }> = ({ style, beamId, children }) => (
  <View style={[{ alignSelf: 'center' }, style]}>
    <StageLoop frames={TURN} ms={48000} pointerEvents="none" testID={`${beamId}-rays`} style={{ position: 'absolute', top: '-42%', bottom: '-42%', left: '-62%', right: '-62%' }}>
      <Rays id={`${beamId}-rays`} />
    </StageLoop>
    {WEB ? (
      <StageLoop frames={fades(0.7, 1, 0.7)} ms={3600} pointerEvents="none" style={{ position: 'absolute', top: -118, bottom: '32%', left: '-40%', right: '-40%', opacity: 0.7 }}>
        <Beam id={beamId} top={0.34} />
      </StageLoop>
    ) : null}
    <StageLoop frames={fades(0.5, 1, 0.5)} ms={3000} pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, borderRadius: 22, opacity: 0.5 }, HALO]} />
    {children}
    {HONOR_SPARKS.map((sp, k) => (
      <StageLoop key={k} frames={TWINKLE} ms={sp.ms} pointerEvents="none" style={[{ position: 'absolute' }, sp.at, TWINKLE_STILL]}>
        <Sparkle size={sp.s} color="#ffffff" />
      </StageLoop>
    ))}
  </View>
);

/**
 * Khu trưng bày "Bậc danh hiệu (5)" / "Nhân vật thời Trần (9)" như sảnh của nhánh: khung viền vàng nổi trên nền mây (08/12/2026, trước là dải xanh tràn ngang).
 * Từ 10/12/2026 là sân khấu vinh danh sáng một gam xanh trời (`STAGE`, không còn xanh lá; bản xanh đêm đầu tiên bị chê tối): đèn rọi, hào quang tỏa tia,
 * vầng sáng, đốm sao, kim tuyến (`StageLights`, `Honor`),
 * ruy-băng vàng viền đỏ có vệt sáng lướt, khay chọn cùng nền; máy tính không có card đồ họa thì sân khấu đứng yên (`still`). Tự chuyển sau mỗi 6 giây khi đang trong
 * màn hình; dừng khi người xem bấm chọn hoặc bật giảm chuyển động.
 */
export const TranShowcase: React.FC<{ initial: ShowcaseMode }> = ({ initial }) => {
  const { width } = useWindowDimensions();
  const reduce = useReduceMotion();
  const gear = useDecorGear('home');
  const still = reduce || gear < 2;
  const [ref, seen] = useSeen();
  const [screenRef, onScreen] = useOnScreen();
  const wide = width >= 940;
  const oneRow = width >= 1000;
  /** Màn hẹp: tên thẻ rút gọn để hai thẻ vừa một hàng */
  const tight = width < 480;
  const [mode, setMode] = useState<ShowcaseMode>(initial);
  const [rankIdx, setRankIdx] = useState(RANKS.length - 1);
  const [heroIdx, setHeroIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const fn = (m: ShowcaseMode): void => { setMode(m); setPaused(false); };
    tabListeners.add(fn);
    return () => { tabListeners.delete(fn); };
  }, []);
  const live = seen && onScreen && !reduce;
  useEffect(() => {
    if (!live || paused) return undefined;
    const t = setInterval(() => {
      if (mode === 'ranks') setRankIdx((i) => (i + 1) % RANKS.length);
      else setHeroIdx((i) => (i + 1) % CAST.length);
    }, 6000);
    return () => clearInterval(t);
  }, [live, paused, mode]);
  const enterHero = useEnter(`${mode}-${heroIdx}`);
  const enterRank = useEnter(`${mode}-${rankIdx}`);

  const rank = RANKS[rankIdx] ?? RANKS[0];
  const hero = CAST[heroIdx] ?? CAST[0];
  // Nền sân khấu một gam (ánh sáng do StageLights vẽ thêm)
  const bg: ViewStyle = STAGE_BG;
  const shadow = (WEB ? { boxShadow: '0 18px 40px rgba(14,58,104,0.4)' } : null) as ViewStyle | null;
  const panel = { backgroundColor: STAGE.plate, borderRadius: 20, padding: wide ? 22 : 16, gap: 10, borderWidth: 1.5, borderColor: 'rgba(243,197,82,0.75)', ...(WEB ? { boxShadow: '0 10px 26px rgba(18,70,120,0.22)' } : null) } as ViewStyle;
  const pickMode = (m: ShowcaseMode): void => { setMode(m); setPaused(false); };
  /** Phần hiện ra khi đổi: mờ → rõ và trượt nhẹ */
  const rise = (v: Animated.Value, dy: number, from = 0.25) => ({ opacity: v.interpolate({ inputRange: [0, 1], outputRange: [from, 1] }), transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dy, 0] }) }] });
  const glow = (WEB
    ? { backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0.22) 42%, rgba(255,255,255,0) 68%)' }
    : { backgroundColor: 'rgba(255,255,255,0.2)' }) as ViewStyle;

  const tabs = (
    <View accessibilityRole="tablist" style={{ alignSelf: 'center', zIndex: 2, flexDirection: 'row', backgroundColor: STAGE.plate, borderRadius: 999, padding: 5, gap: 6, borderWidth: 1.5, borderColor: LOGO.gold, ...(WEB ? { boxShadow: '0 6px 18px rgba(18,70,120,0.22)' } : null) } as ViewStyle}>
      {([
        { id: 'ranks' as const, label: `${tight ? 'DANH HIỆU' : 'BẬC DANH HIỆU'} (${RANKS.length})`, full: `Bậc danh hiệu, ${RANKS.length} bậc` },
        { id: 'heroes' as const, label: `${tight ? 'NHÂN VẬT' : 'NHÂN VẬT THỜI TRẦN'} (${CAST.length})`, full: `Nhân vật thời Trần, ${CAST.length} nhân vật` },
      ]).map((tab) => {
        const on = mode === tab.id;
        return (
          <Pressable key={tab.id} testID={`home-showcase-tab-${tab.id}`} accessibilityRole="tab" accessibilityLabel={tab.full} accessibilityState={{ selected: on }} onPress={() => pickMode(tab.id)}
            style={({ pressed }) => ({ paddingHorizontal: wide ? 22 : 14, minHeight: 44, borderRadius: 999, justifyContent: 'center', alignItems: 'center', backgroundColor: on ? LOGO.gold : pressed ? K.skySoft : 'transparent' })}>
            <Txt f="heavy" size={wide ? 13 : 11.5} color={LOGO.ink} style={{ letterSpacing: 0.8 }}>{tab.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );

  const ranksView = (
    <View testID="home-showcase-ranks-view" style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 40 : 22, alignItems: wide ? 'center' : 'stretch' }}>
      <Honor beamId="home-honor-beam-rank" style={{ width: wide ? 360 : '100%', maxWidth: wide ? 380 : 300 }}>
        <View testID="home-rank-card" style={[{ width: '100%', aspectRatio: 682 / 1024, borderRadius: 22, overflow: 'hidden', borderWidth: 3, borderColor: LOGO.gold }, CARD_BG, shadow]}>
          {seen ? (
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: enterRank.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }), transform: [{ scale: enterRank.interpolate({ inputRange: [0, 1], outputRange: [1.05, 1] }) }] }]}>
              <Image source={HALL_RANK_ART[rankIdx] ?? HALL_ART.rankHocTro} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={`Tranh minh họa bậc ${rank.name}`} />
            </Animated.View>
          ) : null}
        </View>
      </Honor>
      <Animated.View style={[{ flex: wide ? 1 : undefined, gap: 18, minWidth: 0 }, rise(enterRank, 10, 0.4)]}>
        <Ribbon title={rank.name} wide={wide} minWidth={290} />
        <View style={panel}>
          <Txt size={15.5} color={LOGO.ink} style={{ lineHeight: 26 }}>{rank.note}</Txt>
          <Txt size={14.5} color={LOGO.ink} style={{ lineHeight: 22 }}>
            <Txt f="heavy" size={14.5} color={LOGO.red}>Điều kiện trong trò chơi: </Txt>{rank.need}
          </Txt>
        </View>
        <View style={{ backgroundColor: STAGE.tray, borderRadius: 20, padding: wide ? 16 : 7, borderWidth: 1.5, borderColor: STAGE.line, flexDirection: 'row', gap: wide ? 12 : 5, alignItems: 'stretch' }}>
          {RANKS.map((rk, i) => (
            <Thumb key={rk.key} testID={`home-rank-${rk.key}`} label={rk.name} selected={i === rankIdx} small={!wide} a11y={`Xem bậc ${rk.name}`}
              onPress={() => { setRankIdx(i); setPaused(true); }} boxStyle={{ aspectRatio: 1, ...CARD_BG }}>
              {seen ? <Image source={HALL_RANK_ART[i] ?? HALL_ART.rankHocTro} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
            </Thumb>
          ))}
        </View>
      </Animated.View>
    </View>
  );

  const heroCard = (ch: CastMember, i: number) => (
    <Thumb key={ch.key} testID={`home-cast-${ch.key}`} label={ch.short} selected={i === heroIdx} small={!oneRow} a11y={`Xem nhân vật ${ch.name}`}
      onPress={() => { setHeroIdx(i); setPaused(true); }} boxStyle={{ height: oneRow ? 86 : 82, ...CARD_BG, alignItems: 'center', justifyContent: 'flex-end' }}>
      {seen ? <Image source={ch.image} style={{ width: 66, height: 80 }} resizeMode="contain" /> : null}
    </Thumb>
  );

  const cardH = wide ? 370 : 320;
  const heroesView = (
    <View testID="home-showcase-heroes-view" style={{ gap: 24 }}>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 34 : 20, alignItems: wide ? 'center' : 'stretch' }}>
        <Honor beamId="home-honor-beam-cast" style={{ width: wide ? 340 : '100%', maxWidth: 400 }}>
          <View testID="home-cast-stage" style={[{ width: '100%', height: cardH, borderRadius: 20, overflow: 'hidden', borderWidth: 3, borderColor: LOGO.gold, alignItems: 'center', justifyContent: 'flex-end' }, CARD_BG, shadow]}>
            {/* hoa văn trống đồng xoay chậm; đèn chiếu thẳng xuống nhân vật, quầng sáng thở nhẹ sau lưng, vũng sáng dưới chân như sân khấu đăng quang */}
            <StageLoop frames={TURN} ms={60000} pointerEvents="none" style={{ position: 'absolute', top: -60, right: -60 }}>
              <DrumSun size={280} color="#ffffff" opacity={0.16} />
            </StageLoop>
            <StageLoop frames={fades(0.75, 1, 0.75)} ms={4200} pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: '4%', right: '4%', opacity: 0.75 }}>
              <Beam id="home-cast-beam" top={0.42} />
            </StageLoop>
            <StageLoop frames={fades(0.5, 1, 0.5)} ms={2800} pointerEvents="none" style={[{ position: 'absolute', alignSelf: 'center', bottom: 24, width: 290, height: 290, borderRadius: 145, opacity: 0.5 }, glow]} />
            <View pointerEvents="none" style={[{ position: 'absolute', alignSelf: 'center', bottom: -14, width: '92%', height: 64, borderRadius: 999 }, (WEB
              ? { backgroundImage: 'radial-gradient(ellipse at center, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.24) 45%, rgba(255,255,255,0) 72%)' }
              : { backgroundColor: 'rgba(255,255,255,0.2)' }) as ViewStyle]} />
            <View style={{ position: 'absolute', top: 14, left: 14, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: LOGO.red, borderWidth: 1.5, borderColor: LOGO.gold }}>
              <Txt f="bold" size={12} color="#ffffff">{hero.era}</Txt>
            </View>
            {[
              { style: { left: '14%', top: '28%' }, size: 16, ms: 2800 },
              { style: { right: '13%', top: '40%' }, size: 12, ms: 2300 },
              { style: { left: '22%', bottom: '24%' }, size: 10, ms: 3300 },
              { style: { right: '20%', top: '16%' }, size: 9, ms: 3900 },
              { style: { right: '9%', bottom: '18%' }, size: 13, ms: 2600 },
            ].map((s, k) => (
              <StageLoop key={k} frames={TWINKLE} ms={s.ms} pointerEvents="none" style={[{ position: 'absolute' }, s.style as ViewStyle, TWINKLE_STILL]}>
                <Sparkle size={s.size} color="#ffffff" />
              </StageLoop>
            ))}
            {seen ? (
              <Animated.View style={{ opacity: enterHero, transform: [{ translateY: enterHero.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }, { scale: enterHero.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }] }}>
                <CastFigure source={hero.image} label={hero.name} w={wide ? 250 : 205} h={wide ? 330 : 280} />
              </Animated.View>
            ) : null}
          </View>
        </Honor>
        <Animated.View style={[{ flex: wide ? 1 : undefined, gap: 16, minWidth: 0 }, rise(enterHero, 12, 0.35)]}>
          <Ribbon title={hero.name} sub={hero.title} wide={wide} minWidth={340} />
          <View style={[panel, { gap: 12 }]}>
            <Txt size={15.5} color={LOGO.ink} style={{ lineHeight: 26 }}>{hero.bio}</Txt>
            <View style={{ height: 1, backgroundColor: K.line2 }} />
            <Txt size={14.5} color={LOGO.ink} style={{ lineHeight: 23 }}>
              <Txt f="heavy" size={14.5} color={LOGO.red}>Chiến công nổi bật: </Txt>{hero.deed}
            </Txt>
            {hero.quote ? <Txt f="serifItalic" size={15.5} color={K.riverDeep} style={{ lineHeight: 24 }}>{hero.quote}</Txt> : null}
          </View>
        </Animated.View>
      </View>
      <View style={{ backgroundColor: STAGE.tray, borderRadius: 18, padding: oneRow ? 14 : 12, gap: 12, borderWidth: 1.5, borderColor: STAGE.line }}>
        {oneRow ? (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'stretch' }}>{CAST.map(heroCard)}</View>
        ) : (
          <View style={{ gap: 12, maxWidth: 460, width: '100%', alignSelf: 'center' }}>
            {[0, 3, 6].map((start) => (
              <View key={start} style={{ flexDirection: 'row', gap: 10, alignItems: 'stretch' }}>
                {CAST.slice(start, start + 3).map((ch, k) => heroCard(ch, start + k))}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );

  return (
    <StillStage.Provider value={still}>
      <View ref={ref} testID="home-showcase" style={{ width: '100%', paddingHorizontal: tight ? 8 : 16, paddingTop: wide ? 72 : 40, paddingBottom: wide ? 64 : 40 }}>
        <SkyFrame wide={wide} style={{ ...bg, paddingHorizontal: wide ? 32 : tight ? 10 : 18, paddingTop: wide ? 34 : 22, paddingBottom: wide ? 40 : 24 }}>
          <StageLights />
          <View ref={screenRef} style={{ gap: 26 }}>
            {tabs}
            {mode === 'ranks' ? ranksView : heroesView}
          </View>
        </SkyFrame>
      </View>
    </StillStage.Provider>
  );
};

// ---------------------------------------------------------------------- 3. Thư viện tranh (ảnh 15 người dùng gửi lại: đặt sau "Lời ông cha còn vang mãi")
/** Mười tranh của bộ minh họa (bản đồ là tranh vẽ lại, không theo tỉ lệ); tranh nền trong suốt đặt trên nền màu riêng */
const PICTURES: ReadonlyArray<{ key: string; title: string; src: ImageSourcePropType; bg?: string }> = [
  { key: 'bach-dang-plan', title: 'Các tướng nhà Trần bàn kế trận Bạch Đằng (tranh minh họa)', src: HALL_ART.bachDangPlan },
  { key: 'citadel', title: 'Hoàng thành Thăng Long (tranh minh họa)', src: HALL_ART.citadel, bg: '#bfe8f7' },
  { key: 'board-frame', title: 'Khung Bảng vàng có Vua Trần và Trần Hưng Đạo', src: HALL_ART.boardFrame, bg: '#fbe7c6' },
  { key: 'scene-river', title: 'Quân nhà Trần ra quân giữ sông nước (tranh minh họa)', src: HALL_ART.sceneRiver },
  { key: 'scene-march', title: 'Quân nhà Trần hành quân qua núi non (tranh minh họa)', src: HALL_ART.sceneMarch },
  { key: 'map-1', title: 'Tranh bản đồ kháng chiến lần thứ nhất, 1258', src: HALL_ART.map1 },
  { key: 'map-2', title: 'Tranh bản đồ kháng chiến lần thứ hai, 1285', src: HALL_ART.map2 },
  { key: 'map-3', title: 'Tranh bản đồ kháng chiến lần thứ ba, 1287 – 1288', src: HALL_ART.map3 },
  { key: 'scene-fleet', title: 'Thủy quân nhà Trần (tranh minh họa)', src: HALL_ART.sceneFleet },
  { key: 'scene-bach-dang', title: 'Trận Bạch Đằng năm 1288 (tranh minh họa)', src: HALL_ART.sceneBachDang },
];

/** Xáo vị trí các tranh, bảo đảm mỗi lượt đều có tranh đổi chỗ */
const shuffleSlots = (prev: number[]): number[] => {
  const next = [...prev];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  if (next.every((v, k) => v === prev[k]) && next.length > 1) next.push(next.shift()!);
  return next;
};

/**
 * "THƯ VIỆN – Sống động & sáng tạo" như sảnh của nhánh: tiêu đề bên trái, lưới 10 tranh 5 × 2 bên phải (điện thoại: tiêu đề trên, lưới 2 cột).
 * Tranh tự trượt đổi chỗ mỗi 3,2 giây; dừng khi rê chuột lên lưới, khi khối ra khỏi màn hình hoặc bật giảm chuyển động. Chỉ để xem, không mở chi tiết.
 */
export const GallerySection: React.FC<{ wide: boolean }> = ({ wide }) => {
  const { width } = useWindowDimensions();
  const reduce = useReduceMotion();
  const [ref, seen] = useSeen();
  const [screenRef, onScreen] = useOnScreen();
  const gridRef = useRef<ViewInstance>(null);
  const [hover, setHover] = useState(false);
  const [gridW, setGridW] = useState(0);
  const [slots, setSlots] = useState<number[]>(() => PICTURES.map((_, i) => i));
  const row = width >= 960;
  const cols = row ? 5 : 2;
  const live = seen && onScreen && !reduce && !hover;
  useEffect(() => {
    if (!live) return undefined;
    const t = setInterval(() => setSlots(shuffleSlots), 3200);
    return () => clearInterval(t);
  }, [live]);
  // rê chuột lên lưới thì dừng xáo để xem kỹ một tranh (web)
  useEffect(() => {
    const el = gridRef.current as unknown as HTMLElement | null;
    if (!WEB || !el?.addEventListener) return undefined;
    const enter = (): void => setHover(true);
    const leave = (): void => setHover(false);
    el.addEventListener('mouseenter', enter);
    el.addEventListener('mouseleave', leave);
    return () => { el.removeEventListener('mouseenter', enter); el.removeEventListener('mouseleave', leave); };
  }, []);

  const gap = row ? 14 : 10;
  const usableW = gridW > 0 ? gridW : Math.max(260, Math.min(width - (row ? 248 : 32), 872));
  const cardW = (usableW - gap * (cols - 1)) / cols;
  const cardH = Math.round(cardW / 1.62);
  const rows = Math.ceil(PICTURES.length / cols);
  const totalH = rows * cardH + Math.max(0, rows - 1) * gap;

  return (
    <View ref={ref} testID="home-gallery" style={{ width: '100%', paddingVertical: row ? 64 : 40, paddingHorizontal: 16 }}>
      <View ref={screenRef} style={{ maxWidth: 1080, width: '100%', alignSelf: 'center', flexDirection: row ? 'row' : 'column', gap: row ? 24 : 18, alignItems: 'stretch' }}>
        <SkyPlate wide={wide} max={row ? 184 : 1080} style={{ alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8 }}>
          <Txt f="heavy" size={wide ? 30 : 25} color={K.ink} center accessibilityRole="header" style={{ letterSpacing: 1 }}>THƯ VIỆN</Txt>
          <Txt size={14} color={K.inkSoft} center>Sống động & sáng tạo</Txt>
          <View style={{ width: 42, height: 3, borderRadius: 2, backgroundColor: K.river, marginVertical: 2 }} />
        </SkyPlate>
        <View ref={gridRef} testID="home-gallery-grid"
          onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w > 0 && Math.abs(w - gridW) > 1) setGridW(w); }}
          style={{ flex: row ? 1 : undefined, width: row ? undefined : '100%', height: totalH }}>
          {PICTURES.map((p, i) => {
            const slot = slots[i] ?? i;
            const x = (slot % cols) * (cardW + gap);
            const y = Math.floor(slot / cols) * (cardH + gap);
            const pos = (WEB
              ? { position: 'absolute', left: 0, top: 0, width: cardW, height: cardH, transform: [{ translateX: x }, { translateY: y }],
                transitionProperty: 'transform', transitionDuration: reduce || gridW === 0 ? '0ms' : '950ms', transitionTimingFunction: 'cubic-bezier(0.4, 0, 0.2, 1)' }
              : { position: 'absolute', left: x, top: y, width: cardW, height: cardH }) as ViewStyle;
            return (
              <View key={p.key} style={pos}>
                <View testID={`home-gallery-${p.key}`} accessible accessibilityRole="image" accessibilityLabel={p.title}
                  style={{ width: '100%', height: '100%', borderRadius: 12, overflow: 'hidden', backgroundColor: p.bg ?? '#1c1815', borderWidth: 3, borderColor: K.cloud, alignItems: 'center', justifyContent: 'center', padding: p.bg ? 6 : 0, ...(WEB ? { boxShadow: '0 6px 16px rgba(28, 93, 122, 0.22)' } : null) } as ViewStyle}>
                  {seen ? <Image source={p.src} style={{ width: '100%', height: '100%' }} resizeMode={p.bg ? 'contain' : 'cover'} /> : null}
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};
