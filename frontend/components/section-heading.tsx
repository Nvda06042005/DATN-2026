import { useState } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import { Txt } from '@/components/ui';
import { SKY_COURT } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Tấm trắng đỡ chữ rời trên nền mây của trang chủ và các trang công khai (08/12/2026), cùng kiểu `PLATE` của trang học sinh; `max`: bề ngang tối đa */
export function SkyPlate({ wide, max = 760, style, testID, children }: { wide: boolean; max?: number; style?: ViewStyle; testID?: string; children: React.ReactNode }) {
  return (
    <View testID={testID} style={[{ width: '100%', maxWidth: max, alignSelf: 'center', borderRadius: wide ? 32 : 24, paddingVertical: wide ? 30 : 22, paddingHorizontal: wide ? 44 : 16, backgroundColor: 'rgba(255, 255, 255, 0.94)', boxShadow: '0 16px 40px rgba(28, 93, 122, 0.18)' } as ViewStyle, style]}>
      {children}
    </View>
  );
}

/** Khung viền vàng nổi trên nền mây, cho hai khối màu đậm của trang chủ (khu trưng bày, lời mời cuối trang); nền truyền qua `style` */
export function SkyFrame({ wide, style, children }: { wide: boolean; style?: ViewStyle; children: React.ReactNode }) {
  return (
    <View style={[{ width: '100%', maxWidth: 1080, alignSelf: 'center', borderRadius: wide ? 32 : 24, borderWidth: wide ? 4 : 3, borderColor: SKY_COURT.gold, overflow: 'hidden', boxShadow: '0 18px 44px rgba(28, 93, 122, 0.3)' } as ViewStyle, style]}>
      {children}
    </View>
  );
}

/** Sương mây dưới một khối đục (sân thành đầu trang, hết đoạn phim): trắng rồi tan vào nền mây, nằm sau nội dung của khối kế tiếp. `over`: phần chờm lên khối phía trên, hiện dần từ trong suốt */
export function SkyMist({ wide, color, over = 0 }: { wide: boolean; color: string; over?: number }) {
  const height = (wide ? 190 : 120) + over;
  return <View pointerEvents="none" aria-hidden style={[{ width: '100%', height, marginTop: -over, marginBottom: over - height }, Platform.OS === 'web' ? ({ backgroundImage: `linear-gradient(180deg, ${color}${over ? '00' : ''} 0%, ${color} ${over}px, ${color}00 100%)` } as object) : { backgroundColor: color }]} />;
}

/** Six centered homepage headings: Manrope ink headline and a red Newsreader italic line. */
export function SectionHeading({ eyebrow, title, accent, description, wide, compact = false, singleLine = false, testID }: {
  eyebrow: string;
  title: string;
  accent: string;
  description?: string;
  wide: boolean;
  compact?: boolean;
  singleLine?: boolean;
  testID?: string;
}) {
  const { c } = useTheme();
  const [available, setAvailable] = useState(860);
  const base = wide && !compact ? 42 : 32;
  const size = singleLine ? Math.min(base, Math.max(14, Math.floor((available - 12) / ((title.length + accent.length + 1) * 0.62)))) : base;
  return (
    <View testID={testID} onLayout={e => setAvailable(e.nativeEvent.layout.width)} style={{ width: '100%', maxWidth: 860, alignSelf: 'center', alignItems: 'center', gap: 16 }}>
      <Txt f="bold" size={12.5} color={c.logoRed} upper center style={{ letterSpacing: 1.6, lineHeight: 18 }}>
        {eyebrow}
      </Txt>
      <Txt testID={testID ? `${testID}-text` : undefined} f="heavy" size={size} color={c.logoInk} center accessibilityRole="header" numberOfLines={singleLine ? 1 : undefined} adjustsFontSizeToFit={singleLine} style={{ width: '100%', lineHeight: size + 9, letterSpacing: -1 }}>
        {title}{singleLine ? ' ' : '\n'}
        <Txt f="serifItalic" size={size} color={c.logoRed} style={{ lineHeight: size + 9, letterSpacing: -0.5 }}>
          {accent}
        </Txt>
      </Txt>
      {description && (
        <Txt f="medium" size={16} color={c.logoInk} center style={{ width: '100%', lineHeight: 24, opacity: 0.78, maxWidth: 720 }}>
          {description}
        </Txt>
      )}
    </View>
  );
}
