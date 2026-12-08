/**
 * Mép mây của các khối nền tối ở trang chủ: ba dáng lượn, hai hướng, các múi đổi dáng nhẹ (morph SVG theo bộ xuất Shape Magic của React Bits) và trôi qua lại khi nằm trong màn hình;
 * không phát âm thanh. Máy đã biết là yếu thì đứng yên (`weakHome`): đổi dáng là phải tô lại cả dải ở mỗi khung hình, máy không có card đồ họa mất gần hết CPU ngay lúc xem phim.
 * 08/12/2026: nền trang là bầu trời liền một mảnh nên bỏ các dải mây hai lớp từng ngăn giữa hai khối sáng; thêm `SkyMist`, sương mây dưới khối đục.
 */
import { useId, type PropsWithChildren } from 'react';
import { Animated, Platform, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import { useLoop, useOnScreen } from '@/components/motion';
import { weakHome } from '@/components/portal/CloudSky';
import { useReduceMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { cloudMorphTiming } from '@/lib/cloud-morph';

const CRESTS = [
  'M0 80 C0 20 42 18 52 65 C54 -15 102 -15 112 64 C124 9 174 12 180 67 C190 32 220 30 220 80',
  'M0 82 C0 40 25 27 38 66 C32 -12 83 -18 98 62 C110 7 150 10 154 70 C170 15 214 12 220 82',
  'M0 84 C0 3 51 -4 62 65 C75 35 97 33 108 66 C114 -15 165 -15 179 64 C194 29 220 30 220 84',
] as const;

/** Cùng số điểm/đoạn với CRESTS, giữ hai đầu khớp nhau khi các ô mây đổi dáng. */
const MORPH_TARGETS = [
  'M0 80 C0 32 39 27 52 68 C58 -4 104 -6 112 58 C124 20 173 19 180 70 C188 23 220 26 220 80',
  'M0 82 C0 28 26 20 38 70 C35 -3 86 -7 98 58 C112 18 151 23 154 65 C170 4 214 6 220 82',
  'M0 84 C0 13 49 8 62 62 C75 23 99 26 108 69 C118 -3 165 -6 179 60 C194 41 220 36 220 84',
] as const;

/** DOM paths host SVG animation on web; the native path remains a static fallback. */
function MaterialPath({ children, ...props }: PropsWithChildren<{
  d: string;
  transform?: string;
  fill?: string;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
  vectorEffect?: 'non-scaling-stroke';
}>) {
  return Platform.OS === 'web' ? <path {...props}>{children}</path> : <Path {...props} />;
}

export function SectionCloud({ color, rim = false, wide, variant = 0, direction = 'down' }: {
  /** Màu tô của dải mây, trùng màu phần mây liền kề */
  color: string;
  /** Viền dày dưới mép mây, dùng khi mây treo lên tranh hoặc phim không có màu phẳng */
  rim?: boolean;
  wide: boolean;
  variant?: 0 | 1 | 2;
  direction?: 'up' | 'down';
}) {
  const { c } = useTheme();
  const reduce = useReduceMotion();
  const id = `section-cloud-${useId().replace(/:/g, '')}`;
  const [ref, visible] = useOnScreen();
  const moving = Platform.OS === 'web' && wide && visible && !weakHome();
  const motion = useLoop(moving, rim ? 20000 : 12000 + variant * 4000);
  const rimPad = rim ? 8 : 0; // chừa chỗ ở chân mây để viền không bị cắt
  const height = (wide ? [72, 80, 64] : [52, 58, 48])[variant] + rimPad;
  const tileWidth = [220, 260, 190][variant];
  const solid = `translate(0 ${rimPad}) scale(${tileWidth / 220} ${height / 96})`;
  const crest = CRESTS[variant];
  const live = rim && moving && !reduce;
  const morphTiming = cloudMorphTiming(1.2, 3.2 + variant * 0.3);
  const morph = (tail = '') => {
    if (!live) return null;
    const from = crest + tail, to = MORPH_TARGETS[variant] + tail;
    return <animate attributeName="d" repeatCount="indefinite" calcMode="spline" {...morphTiming} values={[from, from, to, to, from].join(';')} />;
  };
  return (
    <View
      ref={ref}
      pointerEvents="none"
      accessible={false}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      id={`cloud-solid-${direction}-${variant}`}
      testID={`section-cloud-${direction}-${variant}`}
      style={{ width: '100%', height, zIndex: 3, overflow: 'hidden', ...(direction === 'down' ? { marginBottom: -height } : { marginTop: -height }) }}
    >
      <Animated.View testID="section-cloud-motion" style={{ position: 'absolute', top: 0, left: -40, right: -40, height, transform: [{ translateX: motion.interpolate({ inputRange: [0, 1], outputRange: [-14 - variant * 3, 14 + variant * 3] }) }, { scaleY: direction === 'down' ? -1 : 1 }] }}>
        <Svg width="100%" height={height}>
          <Defs>
            <Pattern id={id} width={tileWidth} height={height} patternUnits="userSpaceOnUse">
              {rim ? (
                <>
                  <MaterialPath d={crest} transform={solid} fill="none" stroke={c.cloudGoldShadow} strokeOpacity={0.16} strokeWidth={15} vectorEffect="non-scaling-stroke">{morph()}</MaterialPath>
                  <MaterialPath d={crest} transform={solid} fill="none" stroke={c.cloudGoldTip} strokeWidth={10} vectorEffect="non-scaling-stroke">{morph()}</MaterialPath>
                </>
              ) : null}
              <MaterialPath d={`${crest} V100 H0 Z`} transform={solid} fill={color}>{morph(' V100 H0 Z')}</MaterialPath>
              <MaterialPath d={crest} transform={solid} fill="none" stroke={rim ? c.cloudGoldEdge : c.logoGold} strokeOpacity={rim ? 1 : 0.45} strokeWidth={rim ? 1.8 : 1} vectorEffect={rim ? 'non-scaling-stroke' : undefined}>{morph()}</MaterialPath>
            </Pattern>
          </Defs>
          <Rect width="100%" height={height} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Sương mây dưới một khối đục (sân thành đầu trang, khu trưng bày): trắng ở mép trên rồi tan vào nền mây; nằm sau nội dung của khối kế tiếp */
export function SkyMist({ wide, color }: { wide: boolean; color: string }) {
  const height = wide ? 190 : 120;
  return <View pointerEvents="none" aria-hidden style={[{ width: '100%', height, marginBottom: -height }, Platform.OS === 'web' ? ({ backgroundImage: `linear-gradient(180deg, ${color} 0%, ${color}00 100%)` } as object) : { backgroundColor: color }]} />;
}
