import React from 'react';
import { Pressable, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { ON_BRIGHT } from '../../constants/theme';
import type { Palette } from '../../constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Txt } from '../ui';

export type CmdTone = 'attack' | 'defend' | 'cover' | 'rally' | 'strike' | 'volley' | 'panic' | 'stratagem';

export interface CmdBadge {
  text: string;
  tone?: 'good' | 'warn' | 'muted' | 'gold' | 'accent';
}

export interface TacticsCmdCardProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  tone: CmdTone;
  hotkey?: string;
  badges?: CmdBadge[];
  disabled?: boolean;
  wide?: boolean;
  onPress: () => void;
  testID?: string;
  label?: string;
}

interface CardStyle {
  bg: string;
  border: string;
  bottom: string;
  iconBg: string;
  iconFg: string;
  titleFg: string;
  subFg: string;
  keyBg: string;
  keyFg: string;
  keyBorder: string;
}

const cardStyle = (c: Palette, tone: CmdTone, disabled: boolean): CardStyle => {
  if (disabled) {
    return {
      bg: c.giay2,
      border: c.vien,
      bottom: c.vien2,
      iconBg: c.vien,
      iconFg: c.muc2,
      titleFg: c.muc2,
      subFg: c.muc2,
      keyBg: c.the,
      keyFg: c.muc2,
      keyBorder: c.vien2,
    };
  }
  switch (tone) {
    case 'attack':
      return {
        bg: c.son,
        border: c.sonDam,
        bottom: c.sonDam,
        iconBg: 'rgba(255,255,255,0.20)',
        iconFg: '#ffffff',
        titleFg: '#ffffff',
        subFg: 'rgba(255,255,255,0.92)',
        keyBg: 'rgba(255,255,255,0.22)',
        keyFg: '#ffffff',
        keyBorder: 'rgba(255,255,255,0.40)',
      };
    case 'defend':
      return {
        bg: c.thuyNhat,
        border: c.thuy,
        bottom: c.bau,
        iconBg: c.thuy,
        iconFg: '#ffffff',
        titleFg: c.muc,
        subFg: c.thuyChu,
        keyBg: c.the,
        keyFg: c.thuyChu,
        keyBorder: c.thuy,
      };
    case 'cover':
      return {
        bg: c.mocNhat,
        border: c.moc,
        bottom: c.ngocDam,
        iconBg: c.moc,
        iconFg: '#ffffff',
        titleFg: c.muc,
        subFg: c.mocChu,
        keyBg: c.the,
        keyFg: c.mocChu,
        keyBorder: c.moc,
      };
    case 'rally':
      return {
        bg: c.dongNhat,
        border: c.dong,
        bottom: c.dongDam,
        iconBg: c.vang,
        iconFg: ON_BRIGHT,
        titleFg: c.muc,
        subFg: c.dongChu,
        keyBg: c.the,
        keyFg: c.dongChu,
        keyBorder: c.dong,
      };
    case 'strike':
      return {
        bg: c.hoaNhat,
        border: c.hoa,
        bottom: c.sonDam,
        iconBg: c.hoa,
        iconFg: '#ffffff',
        titleFg: c.muc,
        subFg: c.hoaChu,
        keyBg: c.the,
        keyFg: c.hoaChu,
        keyBorder: c.hoa,
      };
    case 'volley':
      return {
        bg: c.thongNhat,
        border: c.thong,
        bottom: c.thong,
        iconBg: c.thong,
        iconFg: '#ffffff',
        titleFg: c.muc,
        subFg: c.thongChu,
        keyBg: c.the,
        keyFg: c.thongChu,
        keyBorder: c.thong,
      };
    case 'panic':
      return {
        bg: c.thoNhat,
        border: c.tho,
        bottom: c.dongDam,
        iconBg: c.tho,
        iconFg: '#ffffff',
        titleFg: c.muc,
        subFg: c.thoChu,
        keyBg: c.the,
        keyFg: c.thoChu,
        keyBorder: c.tho,
      };
    case 'stratagem':
      return {
        bg: c.vangNhat,
        border: c.vang,
        bottom: c.vangDam,
        iconBg: c.vang,
        iconFg: ON_BRIGHT,
        titleFg: c.muc,
        subFg: c.vangChu,
        keyBg: c.the,
        keyFg: c.vangChu,
        keyBorder: c.vangDam,
      };
  }
};

const badgeColors = (c: Palette, kind: CmdBadge['tone'], onSolidAttack: boolean) => {
  if (onSolidAttack) {
    return { bg: 'rgba(255,255,255,0.22)', border: 'rgba(255,255,255,0.38)', fg: '#ffffff' };
  }
  switch (kind) {
    case 'good':
      return { bg: c.mocNhat, border: c.moc, fg: c.mocChu };
    case 'warn':
      return { bg: c.sonNhat, border: c.son, fg: c.sonChu };
    case 'gold':
      return { bg: c.vangNhat, border: c.vangDam, fg: c.vangChu };
    case 'accent':
      return { bg: c.dongNhat, border: c.dong, fg: c.dongChu };
    default:
      return { bg: c.the, border: c.vien2, fg: c.muc2 };
  }
};

/** Thẻ lệnh / kỹ năng chiến thuật dạng RPG: phân biệt bằng màu sắc, biểu tượng nổi, chi phí lương và phím tắt. */
export const TacticsCmdCard: React.FC<TacticsCmdCardProps> = ({
  title,
  subtitle,
  icon: Icon,
  tone,
  hotkey,
  badges = [],
  disabled = false,
  wide = true,
  onPress,
  testID,
  label,
}) => {
  const { c } = useTheme();
  const st = cardStyle(c, tone, disabled);
  const onSolidAttack = !disabled && tone === 'attack';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label ?? `${title}. ${subtitle}`}
      accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 11,
        paddingVertical: 10,
        borderRadius: 16,
        borderWidth: 2,
        borderBottomWidth: 5,
        borderColor: st.border,
        borderBottomColor: st.bottom,
        backgroundColor: st.bg,
        opacity: disabled ? 0.78 : pressed ? 0.92 : 1,
        transform: pressed && !disabled ? [{ translateY: 2 }] : [],
        minWidth: wide ? undefined : 220,
        flexGrow: wide ? undefined : 1,
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: st.iconBg,
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={20} color={st.iconFg} />
      </View>

      <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
          <Txt f="heavy" size={14.5} color={st.titleFg} style={{ flexShrink: 1, lineHeight: 19 }}>
            {title}
          </Txt>
          {hotkey ? (
            <View
              style={{
                minWidth: 22,
                height: 20,
                paddingHorizontal: 5,
                borderRadius: 6,
                backgroundColor: st.keyBg,
                borderWidth: 1,
                borderColor: st.keyBorder,
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Txt f="heavy" size={11} color={st.keyFg}>
                {hotkey}
              </Txt>
            </View>
          ) : null}
        </View>

        <Txt f="medium" size={12} color={st.subFg} style={{ lineHeight: 16 }} numberOfLines={2}>
          {subtitle}
        </Txt>

        {badges.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 1 }}>
            {badges.map((b, i) => {
              const bc = badgeColors(c, b.tone, onSolidAttack);
              return (
                <View
                  key={`${b.text}-${i}`}
                  style={{
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 999,
                    backgroundColor: bc.bg,
                    borderWidth: 1,
                    borderColor: bc.border,
                  }}
                >
                  <Txt f="bold" size={11} color={bc.fg}>
                    {b.text}
                  </Txt>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};
