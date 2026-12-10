/** Static native title; the web variant adds the Metallic Paint canvas. */
import { Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { View } from 'react-native';
import { SKY_COURT } from '@/constants/theme';
import { BrandWordmark } from '@/components/brand-wordmark';

/** Màu chữ tiêu đề trên nền trời sáng của cảnh Hoàng thành (`ink`) */
export const HERO_INK = '#3a1a08';

export function HeroTitle({ wide, ink = false }: { wide: boolean; ink?: boolean }) {
  const { c } = useTheme();
  const size = wide ? 96 : 50;
  return (
    <View testID="hero-title" accessible accessibilityRole="header" accessibilityLabel="Hào Khí Đông A" style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
      <Txt f="heavy" size={size} color={ink ? HERO_INK : c.trang} style={{ lineHeight: wide ? 108 : 58, letterSpacing: wide ? -3.6 : -1.8, ...(ink ? { textShadowColor: 'rgba(255, 250, 235, 0.95)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 } : null) }}>Hào Khí</Txt>
      <BrandWordmark height={wide ? 106 : 58} color={ink ? c.logoRed : c.sonSang} edu={false} testID="hero-title-brand" />
    </View>
  );
}

/** Lời chào trên tranh lớp học của trang Khóa học: chữ tĩnh, cùng màu và phông với bản web (bản web có ánh kim) */
export function ClassWelcomeTitle({ size }: { size: number; shine: boolean }) {
  return (
    <Txt testID="class-welcome-title" f="heavy" size={size} color={HERO_INK} center accessibilityRole="header" style={{ lineHeight: Math.round(size * 1.18), letterSpacing: -Math.round(size * 0.02 * 10) / 10, textShadowColor: 'rgba(255, 250, 235, 0.95)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 }}>
      Chào mừng em đến với <Txt f="heavy" size={size} color={SKY_COURT.red}>lớp học!</Txt>
    </Txt>
  );
}

/** Dòng nhắc dưới lời chào (native: một lớp bóng kem; web có viền kem nhiều lớp) */
export function ClassWelcomeSub({ size, children }: { size: number; children: string }) {
  return (
    <Txt testID="class-welcome-sub" f="bold" size={size} color={HERO_INK} center style={{ lineHeight: Math.round(size * 1.35), maxWidth: 760, textShadowColor: 'rgba(255, 250, 235, 0.95)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 6 }}>
      {children}
    </Txt>
  );
}

/** Native giữ chữ tĩnh; màu và phông trùng với lời mời có ánh kim trên web. */
export function ClosingTitle({ wide }: { wide: boolean }) {
  const { c } = useTheme();
  const size = wide ? 64 : 36;
  return (
    <View testID="closing-title" accessible accessibilityRole="header" accessibilityLabel="Cùng cả lớp ra trận với Đông A!" style={{ alignItems: 'center' }}>
      <Txt f="heavy" size={size} color={c.trang} center>Cùng cả lớp ra trận</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Txt f="heavy" size={size} color={c.trang}>với</Txt><BrandWordmark height={wide ? 70 : 42} color={c.sonSang} edu={false} testID="closing-title-accent" /><Txt f="heavy" size={size} color={c.trang}>!</Txt></View>
    </View>
  );
}
