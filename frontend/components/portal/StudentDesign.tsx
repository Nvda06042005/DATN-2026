/**
 * Ngôn ngữ hình ảnh của trang học sinh. Minh họa là tranh trang trí tự vẽ, không phải bản đồ địa lý.
 * 23/11/2026 – "Sắc Việt" (người dùng: "na ná Duolingo, mang đậm tính tự tôn dân tộc, bản sắc Việt Nam", gửi ảnh mẫu nhân vật chibi áo nâu, áo tứ thân,
 * quan phục, sân khấu bảng xếp hạng; chọn "chỉ tham khảo – tự vẽ mới"): nền giấy dó ấm, đỏ son làm màu chính, vàng cho phần thưởng, xanh tre cho tiến độ;
 * nút / thẻ khối dày có viền đáy như trò chơi học tập; nhân vật và cảnh nền vẽ bằng SVG ở `StudentArt.tsx`. Chỉ lấy thể loại, không dùng hình, tên hay nhân vật
 * của sản phẩm khác. Tên khóa cũ của `STUDENT` (teal, mint, deep…) giữ lại để các màn khác không phải đổi, nhưng nay mang màu son.
 */
import React from 'react';
import { Pressable, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { BookOpen, Coins, Flag, Flame, Heart, Star } from 'lucide-react-native';
import { Txt } from '@/components/ui';
import { Chibi, DrumSun, VnScene, type ChibiKind, type VnSceneKind } from '@/components/portal/StudentArt';
import { PALETTES, SKY_COURT as K, type Palette } from '@/constants/theme';
import type { IconType } from '@/types/game';
import type { SagaHome } from '@/types/saga';

/**
 * 06/12/2026 (người dùng gửi ảnh góc phải khung đầu trang chủ: "những gam màu này chỉnh lại cho hết toàn bộ trang chủ và trang học sinh"): bỏ nền giấy dó /
 * chữ nâu, dùng gam cảnh Hoàng thành (`SKY_COURT`): nền sương trời, mây trắng, chữ xanh mực, đỏ thảm làm màu chính, vàng gạch cho phần thưởng,
 * xanh lá tươi cho tiến độ (giữ #46a840 vì chữ tối đặt trên nền này cần đủ tương phản), xanh sông cho thông tin.
 */
export const STUDENT = {
  ink: K.ink, muted: K.inkSoft, canvas: K.skyMist, paper2: K.skySoft, white: '#ffffff', line: K.line, line2: K.line2,
  /** đỏ thảm – màu chính (giữ tên khóa cũ `teal` / `deep` / `mint`) */
  teal: K.red, deep: K.redDeep, mint: K.redSoft, red: K.red, redDeep: K.redDeep,
  gold: K.gold, goldDeep: K.mortar, goldSoft: K.goldSoft, goldInk: K.goldInk,
  green: '#46a840', greenDeep: K.forest, greenSoft: K.forestSoft, greenInk: K.forestDeep,
  jade: K.river, jadeSoft: K.riverSoft, indigo: K.riverDeep, indigoSoft: K.riverSoft, orange: '#e8751a', orangeSoft: '#ffeedd',
  blue: K.river,
};

/** Chỉ áp dụng trong StudentApp: bảng màu của giáo viên và quản trị giữ nguyên. */
export const STUDENT_PALETTE: Palette = {
  ...PALETTES.light,
  giay: STUDENT.canvas, giay2: STUDENT.paper2, the: STUDENT.white, the2: '#f4fafd',
  muc: STUDENT.ink, muc2: STUDENT.muted, muc3: '#5c7064',
  vien: STUDENT.line, vien2: STUDENT.line2,
  // đỏ son vẫn là màu báo sai / lỗi (đáp án sai, lỗi nhập, lỗi máy chủ) như trước, chỉ tươi hơn
  son: STUDENT.red, sonDam: STUDENT.redDeep, sonNhat: K.redSoft, sonChu: K.red,
  ngoc: STUDENT.green, ngocDam: STUDENT.greenDeep, ngocNhat: STUDENT.greenSoft, ngocChu: STUDENT.greenInk,
  vang: STUDENT.gold, vangDam: STUDENT.goldDeep, vangNhat: STUDENT.goldSoft, vangChu: STUDENT.goldInk,
  logoInk: STUDENT.ink, logoPaper: STUDENT.canvas, logoRed: STUDENT.red, logoGold: K.brick,
  adminLine: STUDENT.line, adminCanvas: '#f2f9fc', adminTint: STUDENT.mint,
  xanhMuc: K.ink, xanhMuc2: K.inkSoft, bienXanh: K.line, nhan: K.river, troi5: K.skySoft, bong: 'rgba(28, 93, 122, 0.12)',
  hoaTiet: K.river,
};

type GameTone = 'red' | 'gold' | 'green' | 'paper';
const GAME_TONE: Record<GameTone, { bg: string; edge: string; fg: string; border?: string }> = {
  red: { bg: STUDENT.red, edge: STUDENT.redDeep, fg: '#ffffff' },
  gold: { bg: STUDENT.gold, edge: STUDENT.goldDeep, fg: '#3d2600' },
  green: { bg: STUDENT.green, edge: STUDENT.greenDeep, fg: '#0f2b0a' },
  paper: { bg: STUDENT.white, edge: STUDENT.line2, fg: STUDENT.ink, border: STUDENT.line },
};

/** Nút khối dày (viền đáy, nhấn thì lún xuống) của trang học sinh */
export function GameButton({ title, onPress, icon: Icon, light = false, tone, testID, style, label, size = 'md', disabled = false }: {
  title: string; onPress: () => void; icon?: IconType; light?: boolean; tone?: GameTone; testID?: string; style?: StyleProp<ViewStyle>; label?: string; size?: 'sm' | 'md' | 'lg'; disabled?: boolean;
}) {
  const t = GAME_TONE[tone ?? (light ? 'gold' : 'red')];
  const depth = size === 'lg' ? 5 : size === 'sm' ? 3 : 4;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} testID={testID} style={[{ alignSelf: 'flex-start', maxWidth: '100%', opacity: disabled ? 0.55 : 1 }, style]}>
      {({ pressed }) => (
        <View style={{ paddingBottom: depth }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: depth, borderRadius: size === 'sm' ? 13 : 16, backgroundColor: t.edge }} />
          <View style={{ minHeight: size === 'lg' ? 54 : size === 'sm' ? 40 : 48, paddingHorizontal: size === 'lg' ? 24 : size === 'sm' ? 14 : 20, borderRadius: size === 'sm' ? 13 : 16, backgroundColor: t.bg, borderWidth: t.border ? 2 : 0, borderColor: t.border,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: size === 'sm' ? 6 : 9, transform: [{ translateY: pressed && !disabled ? depth - 1 : 0 }] }}>
            {Icon ? <Icon size={size === 'lg' ? 21 : size === 'sm' ? 16 : 19} color={t.fg} strokeWidth={2.6} /> : null}
            <Txt f="heavy" size={size === 'lg' ? 17 : size === 'sm' ? 13.5 : 15} color={t.fg} style={{ flexShrink: 1, letterSpacing: 0.3 }}>{title}</Txt>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** Thẻ khối: nền trắng, viền 2, viền đáy dày (kiểu thẻ của trò chơi học tập) */
export const BlockCard: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle>; testID?: string; color?: string; bg?: string; pad?: number }> = ({ children, style, testID, color = STUDENT.line, bg = STUDENT.white, pad = 18 }) => (
  <View testID={testID} style={[{ backgroundColor: bg, borderRadius: 20, borderWidth: 2, borderBottomWidth: 5, borderColor: color, padding: pad }, style]}>{children}</View>
);

/** Huy hiệu tròn có biểu tượng (nút mục, bước, chỉ số) */
export const IconBadge: React.FC<{ icon: IconType; color: string; size?: number; soft?: boolean }> = ({ icon: Icon, color, size = 36, soft = false }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: soft ? `${color}22` : color, alignItems: 'center', justifyContent: 'center', borderBottomWidth: soft ? 0 : 3, borderBottomColor: 'rgba(0,0,0,0.18)' }}>
    <Icon size={Math.round(size * 0.5)} color={soft ? color : '#ffffff'} strokeWidth={2.5} />
  </View>
);

/** Cảnh nền trang trí theo phần: 1 làng tre (1258), 2 đình làng (1285), 3 sông núi Bạch Đằng (1287–1288) */
export const sceneOf = (variant: number): VnSceneKind => (variant === 3 ? 'song' : variant === 2 ? 'dinh' : 'lang');

/** Giữ tên cũ: tranh cảnh trang trí (nay là cảnh làng quê Việt tự vẽ), không phải bản đồ lịch sử */
export function AdventureScene({ variant = 1, style }: { variant?: number; style?: StyleProp<ViewStyle> }) {
  return <VnScene kind={sceneOf(variant)} style={style} />;
}

/** Ô chào lớn đầu trang: cảnh làng quê Việt, đôi bạn chibi áo ngũ thân, tiêu đề và nút hành động */
export function AdventureHero({ eyebrow = 'HÀO KHÍ ĐÔNG A', title, subtitle, action, footnote, variant = 1, pair = ['thu-sinh', 'thieu-nu'] }: {
  eyebrow?: string; title: string; subtitle: string; action?: React.ReactNode; footnote?: string; variant?: number; pair?: [ChibiKind, ChibiKind];
}) {
  const { width } = useWindowDimensions();
  const compact = width < 760;
  return (
    <View testID="student-adventure-hero" style={{ borderRadius: 26, overflow: 'hidden', borderWidth: 2, borderBottomWidth: 6, borderColor: '#a9cfe0', backgroundColor: STUDENT.canvas }}>
      {compact ? (
        <View style={{ height: 176 }}>
          <AdventureScene variant={variant} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View pointerEvents="none" style={{ position: 'absolute', bottom: -4, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            <Chibi kind={pair[0]} size={92} /><Chibi kind={pair[1]} size={92} flip />
          </View>
        </View>
      ) : (
        <>
          <AdventureScene variant={variant} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <View pointerEvents="none" style={{ position: 'absolute', right: 34, bottom: -6, flexDirection: 'row', gap: 4 }}>
            <Chibi kind={pair[0]} size={128} /><Chibi kind={pair[1]} size={128} flip />
          </View>
        </>
      )}
      <View style={{ padding: compact ? 20 : 28, paddingRight: compact ? 20 : 300, minHeight: compact ? undefined : 290, justifyContent: 'center' }}>
        <View style={{ gap: 12, backgroundColor: compact ? 'transparent' : 'rgba(255,255,255,0.93)', borderRadius: 22, padding: compact ? 0 : 22, maxWidth: 560, borderWidth: compact ? 0 : 2, borderColor: '#cfe5ef' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: STUDENT.red, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 3 }}><Txt f="heavy" size={11} color="#ffffff" style={{ letterSpacing: 1.6 }}>{eyebrow}</Txt></View>
          </View>
          <Txt f="heavy" size={compact ? 27 : 32} color={STUDENT.ink} accessibilityRole="header" style={{ lineHeight: compact ? 34 : 40 }}>{title}</Txt>
          <Txt size={16} color={STUDENT.muted} style={{ lineHeight: 25, maxWidth: 480 }}>{subtitle}</Txt>
          {action}
          {footnote ? <Txt size={13} color={STUDENT.muted}>{footnote}</Txt> : null}
        </View>
      </View>
    </View>
  );
}

/** Màu tim (chữ số trên nền trắng vẫn đủ tương phản) */
export const HEART = '#c81e4f';

/**
 * Chỉ số của em (tim, chuỗi ngày đăng nhập, vàng, điểm kinh nghiệm); `bare` là kiểu gọn trên thanh đầu (biểu tượng + số).
 * Tim (07/12/2026) là cùng số tim mà "Hồi đầy tim" ở Cửa hàng hồi lại; bấm vào tim để mở Cửa hàng. Lớp tắt tim thì không hiện.
 */
export function LearnerStats({ home, compact = false, bare = false, onHearts }: { home: SagaHome; compact?: boolean; bare?: boolean; onHearts?: () => void }) {
  const h = home.hud.hearts;
  const stats: Array<{ icon: typeof Star; value: string | number; label: string; short: string; color: string; ink: string; bg: string; fill: boolean; onPress?: () => void }> = [
    ...(h?.enabled ? [{ icon: Heart, value: `${h.current}/${h.max}`, label: 'tim', short: 'tim', color: HEART, ink: HEART, bg: '#fde7ee', fill: true, onPress: onHearts }] : []),
    { icon: Flame, value: home.hud.streak.current, label: 'ngày đăng nhập liên tiếp', short: 'ngày', color: STUDENT.orange, ink: '#9a4300', bg: STUDENT.orangeSoft, fill: true },
    { icon: Coins, value: home.hud.gold.toLocaleString('vi-VN'), label: 'vàng', short: 'vàng', color: STUDENT.goldDeep, ink: STUDENT.goldInk, bg: STUDENT.goldSoft, fill: true },
    { icon: Star, value: home.hud.xp.toLocaleString('vi-VN'), label: 'kinh nghiệm', short: 'XP', color: STUDENT.red, ink: STUDENT.deep, bg: STUDENT.mint, fill: true },
  ];
  const tight = bare && compact;
  return (
    <View testID="student-live-stats" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: tight ? 8 : bare ? 4 : compact ? 8 : 12 }}>
      {stats.map(({ icon: Icon, value, label, short, color, ink, bg, fill, onPress }) => (
        <Pressable key={label} disabled={!onPress} onPress={onPress} hitSlop={onPress ? 8 : 0} accessible accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? `${value} ${label}, mở Cửa hàng` : `${value} ${label}`} testID={`stat-${label === 'tim' ? 'hearts' : short}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: tight ? 3 : 6, borderRadius: 14, minHeight: tight ? 22 : bare ? 40 : 44, paddingHorizontal: tight ? 2 : bare ? 8 : compact ? 11 : 14,
            // tim trên thanh đầu điện thoại cao 22 px: vùng chạm 44 px nhờ đệm 11 px trên dưới và lề âm (react-native-web bỏ qua hitSlop), thanh không cao thêm
            ...(tight && onPress ? { paddingVertical: 11, marginVertical: -11 } : null),
            backgroundColor: bare ? 'transparent' : bg, borderWidth: bare ? 0 : 2, borderBottomWidth: bare ? 0 : 4, borderColor: bare ? 'transparent' : `${color}55` }}>
          <Icon size={tight ? 14 : bare ? 22 : compact ? 18 : 21} color={color} fill={fill ? color : 'transparent'} strokeWidth={2.2} />
          <Txt f="heavy" size={tight ? 12 : bare ? 16 : compact ? 14 : 16} color={bare ? color : ink}>{value}</Txt>
          {bare ? null : <Txt f="semibold" size={compact ? 12 : 13} color={ink}>{compact ? short : label}</Txt>}
        </Pressable>
      ))}
    </View>
  );
}

/** Hướng dẫn tân binh (chưa vào lớp nào): nhân vật chào, ba bước, nút xem mã lớp */
export function RookieGuide({ onInbox }: { onInbox?: () => void }) {
  return (
    <BlockCard testID="student-rookie-guide" style={{ gap: 16, overflow: 'hidden' }} pad={20}>
      <DrumSun size={210} style={{ position: 'absolute', right: -70, top: -70 }} opacity={0.12} />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Chibi kind="thu-sinh" size={74} />
        <View style={{ flex: 1, gap: 3, paddingBottom: 8 }}><Txt f="heavy" size={18} color={STUDENT.ink}>Chào em, tân binh!</Txt><Txt size={15} color={STUDENT.muted}>Rồng Con và các bạn đồng hành cùng em.</Txt></View>
      </View>
      <Txt f="heavy" size={16} color={STUDENT.ink}>Cuộc phiêu lưu bắt đầu từ đây</Txt>
      {[
        { icon: Flag, color: STUDENT.red, title: 'Vào lớp của em', text: 'Chọn lớp. Nếu chưa tham gia, nhập mã thầy cô đã gửi.' },
        { icon: BookOpen, color: STUDENT.green, title: 'Khám phá từng chặng', text: 'Học kiến thức, luyện tập rồi thử sức nhập vai.' },
        { icon: Star, color: STUDENT.goldDeep, title: 'Ghi dấu thành tích', text: 'Hoàn thành chặng để tích lũy sao và mở phần thưởng.' },
      ].map(({ icon, color, title, text }) => (
        <View key={title} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <IconBadge icon={icon} color={color} size={38} />
          <View style={{ flex: 1, gap: 2 }}><Txt f="bold" size={15} color={STUDENT.ink}>{title}</Txt><Txt size={15} color={STUDENT.muted} style={{ lineHeight: 23 }}>{text}</Txt></View>
        </View>
      ))}
      {onInbox ? <GameButton title="Xem mã lớp trong Tin nhắn" onPress={onInbox} style={{ alignSelf: 'stretch' }} /> : null}
    </BlockCard>
  );
}
