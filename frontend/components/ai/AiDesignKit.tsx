/**
 * Bộ thành phần giao diện dành riêng cho khu vực Trợ lý AI & Lộ trình cá nhân hóa trên nhánh main,
 * đồng bộ 100% gam màu cảnh Hoàng thành (SKY_COURT / STUDENT) và cảm giác thẻ khối của StudentDesign.
 */
import React from 'react';
import { ActivityIndicator, Pressable, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { STUDENT } from '@/components/portal/StudentDesign';
import { Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { IconType } from '@/types/game';

export interface AiBtTheme {
  bg: string;
  card: string;
  card2: string;
  seg: string;
  line: string;
  line2: string;
  ink: string;
  soft: string;
  muted: string;
  accent: string;
  teal: string;
  tealSoft: string;
  green: string;
  greenSoft: string;
  gold: string;
  goldInk: string;
  goldSoft: string;
  bronze: string;
  danger: string;
  dangerSoft: string;
  onHero: string;
  onHeroMuted: string;
}

export const useBT = (): AiBtTheme => {
  const { c } = useTheme();
  return {
    bg: STUDENT.canvas,
    card: STUDENT.white,
    card2: STUDENT.paper2,
    seg: '#e3f1f8',
    line: STUDENT.line,
    line2: STUDENT.line2,
    ink: STUDENT.ink,
    soft: STUDENT.muted,
    muted: c.muc3,
    accent: STUDENT.red,
    teal: STUDENT.blue,
    tealSoft: STUDENT.jadeSoft,
    green: STUDENT.greenInk,
    greenSoft: STUDENT.greenSoft,
    gold: STUDENT.gold,
    goldInk: STUDENT.goldInk,
    goldSoft: STUDENT.goldSoft,
    bronze: STUDENT.goldDeep,
    danger: STUDENT.red,
    dangerSoft: STUDENT.mint,
    onHero: '#ffffff',
    onHeroMuted: 'rgba(255,255,255,0.88)',
  };
};

export const Columns: React.FC<{ left: React.ReactNode; right: React.ReactNode; split?: number }> = ({
  left,
  right,
  split = 1.35,
}) => {
  const { width } = useWindowDimensions();
  if (width < 960) return <View style={{ gap: 14 }}>{left}{right}</View>;
  return (
    <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
      <View style={{ flex: split, minWidth: 0, gap: 14 }}>{left}</View>
      <View style={{ flex: 1, minWidth: 0, gap: 14 }}>{right}</View>
    </View>
  );
};

export const Eyebrow: React.FC<{ text: string; color?: string; size?: number }> = ({ text, color, size = 11 }) => {
  const t = useBT();
  return (
    <Txt f="heavy" size={size} color={color ?? t.accent} style={{ letterSpacing: 0.9 }}>
      {text.toUpperCase()}
    </Txt>
  );
};

export const SerifTitle: React.FC<{ children: React.ReactNode; size?: number; color?: string; center?: boolean }> = ({
  children,
  size = 24,
  color,
  center,
}) => {
  const t = useBT();
  return (
    <Txt
      f="heavy"
      size={size}
      color={color ?? t.ink}
      center={center}
      accessibilityRole="header"
      style={{ lineHeight: Math.round(size * 1.25) }}
    >
      {children}
    </Txt>
  );
};

export type CardTone = 'card' | 'soft' | 'sunk' | 'hero' | 'gold' | 'teal';

export const BtCard: React.FC<{
  children: React.ReactNode;
  tone?: CardTone;
  pad?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  radius?: number;
}> = ({ children, tone = 'card', pad = 16, style, testID, radius = 18 }) => {
  const t = useBT();
  const look: Record<CardTone, ViewStyle> = {
    card: { backgroundColor: t.card, borderWidth: 2, borderBottomWidth: 4, borderColor: t.line, borderBottomColor: t.line2 },
    soft: { backgroundColor: t.card2, borderWidth: 1.5, borderColor: t.line },
    sunk: { backgroundColor: t.card2, borderWidth: 1.5, borderColor: t.line },
    hero: { backgroundColor: STUDENT.indigo, borderWidth: 2, borderBottomWidth: 5, borderColor: STUDENT.ink, borderBottomColor: '#0c1f30' },
    gold: { backgroundColor: t.goldSoft, borderWidth: 1.5, borderBottomWidth: 3, borderColor: t.gold, borderBottomColor: t.bronze },
    teal: { backgroundColor: t.tealSoft, borderWidth: 1.5, borderBottomWidth: 3, borderColor: t.teal, borderBottomColor: STUDENT.indigo },
  };
  return (
    <View testID={testID} style={[{ borderRadius: radius, padding: pad }, look[tone], style]}>
      {children}
    </View>
  );
};

export type BtnTone = 'accent' | 'green' | 'gold' | 'ghost' | 'teal';

export const BtButton: React.FC<{
  title?: string;
  onPress: () => void;
  tone?: BtnTone;
  icon?: IconType;
  iconRight?: IconType;
  disabled?: boolean;
  loading?: boolean;
  full?: boolean;
  testID?: string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
}> = ({
  title,
  onPress,
  tone = 'accent',
  icon: Icon,
  iconRight: IconR,
  disabled,
  loading,
  full,
  testID,
  label,
  size = 'md',
  style,
}) => {
  const t = useBT();
  const palette: Record<BtnTone, { bg: string; edge: string; fg: string; border?: string }> = {
    accent: { bg: STUDENT.red, edge: STUDENT.redDeep, fg: '#ffffff' },
    green: { bg: STUDENT.green, edge: STUDENT.greenDeep, fg: '#0f2b0a' },
    gold: { bg: STUDENT.gold, edge: STUDENT.goldDeep, fg: '#3d2600' },
    teal: { bg: STUDENT.blue, edge: STUDENT.indigo, fg: '#ffffff' },
    ghost: { bg: STUDENT.white, edge: STUDENT.line2, fg: t.ink, border: STUDENT.line },
  };
  const p = palette[tone];
  const depth = size === 'lg' ? 4 : size === 'sm' ? 2 : 3;
  const off = Boolean(disabled || loading);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      testID={testID}
      style={[{ alignSelf: full ? 'stretch' : 'flex-start', maxWidth: '100%', opacity: off ? 0.55 : 1 }, style]}
    >
      {({ pressed }) => (
        <View
          style={{
            minHeight: size === 'lg' ? 48 : size === 'sm' ? 36 : 42,
            paddingHorizontal: size === 'lg' ? 20 : size === 'sm' ? 12 : 16,
            borderRadius: size === 'sm' ? 12 : 14,
            backgroundColor: p.bg,
            borderWidth: p.border ? 1.5 : 1,
            borderColor: p.border ?? p.edge,
            borderBottomWidth: depth + 1,
            borderBottomColor: p.edge,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: size === 'sm' ? 6 : 8,
            transform: [{ translateY: pressed && !off ? 1 : 0 }],
          }}
        >
          {loading ? (
            <ActivityIndicator size="small" color={p.fg} />
          ) : (
            <>
              {Icon ? <Icon size={size === 'sm' ? 15 : 17} color={p.fg} strokeWidth={2.4} /> : null}
              {title ? (
                <Txt f="heavy" size={size === 'lg' ? 15.5 : size === 'sm' ? 13 : 14} color={p.fg} style={{ flexShrink: 1 }}>
                  {title}
                </Txt>
              ) : null}
              {IconR ? <IconR size={size === 'sm' ? 15 : 17} color={p.fg} strokeWidth={2.4} /> : null}
            </>
          )}
        </View>
      )}
    </Pressable>
  );
};

export const Pill: React.FC<{ text: string; bg?: string; fg?: string; strong?: boolean; testID?: string }> = ({
  text,
  bg,
  fg,
  strong = false,
  testID,
}) => {
  const t = useBT();
  return (
    <View
      testID={testID}
      style={{
        backgroundColor: bg ?? t.card2,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
        maxWidth: '100%',
      }}
    >
      <Txt f={strong ? 'heavy' : 'semibold'} size={11.5} color={fg ?? t.ink}>
        {text}
      </Txt>
    </View>
  );
};

export const BtBar: React.FC<{
  value: number;
  color?: string;
  track?: string;
  height?: number;
  label: string;
  style?: StyleProp<ViewStyle>;
}> = ({ value, color, track, height = 8, label, style }) => {
  const t = useBT();
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
      style={[
        {
          height,
          borderRadius: height,
          backgroundColor: track ?? t.seg,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <View
        style={{
          width: `${Math.round(v * 100)}%`,
          height: '100%',
          borderRadius: height,
          backgroundColor: color ?? t.teal,
        }}
      />
    </View>
  );
};

export function SegTabs<T extends string | number>({
  options,
  value,
  onChange,
  label,
  testID,
}: {
  options: Array<{ value: T; label: string; sub?: string }>;
  value: T;
  onChange: (v: T) => void;
  label: string;
  testID?: string;
}) {
  const t = useBT();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      testID={testID}
      style={{
        flexDirection: 'row',
        gap: 4,
        backgroundColor: t.seg,
        padding: 4,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: t.line,
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.value)}
            style={{
              flex: 1,
              minHeight: 38,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 10,
              backgroundColor: active ? t.card : 'transparent',
              borderWidth: active ? 1 : 0,
              borderColor: active ? t.line2 : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt f={active ? 'heavy' : 'semibold'} size={13} color={active ? t.ink : t.soft} center>
              {opt.label}
            </Txt>
            {opt.sub ? (
              <Txt size={11} color={t.muted} center>
                {opt.sub}
              </Txt>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export const TtSays: React.FC<{ children: React.ReactNode; tone?: 'card' | 'warn' | 'light'; testID?: string }> = ({
  children,
  tone = 'card',
  testID,
}) => {
  const t = useBT();
  const bg = tone === 'warn' ? t.dangerSoft : tone === 'light' ? t.card2 : t.card;
  const borderColor = tone === 'warn' ? t.danger : t.line;
  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 14,
        borderRadius: 16,
        backgroundColor: bg,
        borderWidth: 1.5,
        borderColor,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          backgroundColor: tone === 'warn' ? t.danger : t.teal,
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Sparkles size={17} color="#ffffff" />
      </View>
      <View style={{ flex: 1, gap: 4 }}>{children}</View>
    </View>
  );
};

export const StatTile: React.FC<{
  value: string;
  label: string;
  color?: string;
  onPress?: () => void;
  testID?: string;
}> = ({ value, label, color, onPress, testID }) => {
  const t = useBT();
  const content = (
    <View
      style={{
        flex: 1,
        minWidth: 120,
        paddingVertical: 10,
        paddingHorizontal: 14,
        borderRadius: 14,
        backgroundColor: t.card,
        borderWidth: 1.5,
        borderBottomWidth: 3,
        borderColor: t.line,
        borderBottomColor: t.line2,
        gap: 2,
      }}
    >
      <Txt f="heavy" size={20} color={color ?? t.ink}>
        {value}
      </Txt>
      <Txt f="semibold" size={12} color={t.muted}>
        {label}
      </Txt>
    </View>
  );
  if (!onPress) return <View testID={testID} style={{ flex: 1, minWidth: 120 }}>{content}</View>;
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={{ flex: 1, minWidth: 120 }}>
      {content}
    </Pressable>
  );
};
