import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions, type ImageStyle, type TextInputInstance, type TextInputProps } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Polygon } from 'react-native-svg';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react-native';
import { BrandLogo } from '@/components/art';
import { MusicButton, useSiteMusic } from '@/components/site-music';
import { SkyStage, useHomeSky } from '@/components/portal/CloudSky';
import { Txt } from '@/components/ui';
import { FONT, HOME_PALETTE, SKY_COURT } from '@/constants/theme';
import { ThemeContext, useTheme } from '@/hooks/use-theme';

/** Ảnh 3D của trang đăng nhập (08/12/2026): bản dọc 1000 × 1360 cho máy tính, bản ngang 1728 × 480 cho màn hẹp. SKY là màu mép trên của bản dọc */
const TALL = require('../assets/dang-nhap-3d-doc.webp'), STRIP = require('../assets/dang-nhap-3d-ngang.webp');
const SKY = '#75c4ee';
const ART_LABEL = 'Rồng Con, hai bạn học sinh và Trần Hưng Đạo trên thuyền rồng, phía xa là kinh thành Thăng Long';
const CARD = 1000;
const PLATE = { backgroundColor: 'rgba(255, 255, 255, 0.95)', boxShadow: '0 6px 18px rgba(28, 93, 122, 0.22)' } as const;
export const useLoginDensity = () => useWindowDimensions().height < 700;
/** Khung chia đôi (ảnh bên trái, form bên phải) ở máy tính và điện thoại xoay ngang; còn lại xếp dọc (dải ảnh ở trên) */
export const useLoginWide = () => { const { width, height } = useWindowDimensions(); return width >= 860 || (width >= 560 && height < 500); };

const LOGIN_THEME = { c: HOME_PALETTE, dark: false };
/** Gam trời xanh của trang chủ cho trang đăng nhập và các màn ngay trước khi vào tài khoản, mọi vai trò; `on` = false thì giữ bảng màu đang dùng */
export function LoginTone({ on = true, children }: { on?: boolean; children: React.ReactNode }) {
  return on ? <ThemeContext.Provider value={LOGIN_THEME}>{children}</ThemeContext.Provider> : <>{children}</>;
}

/** Bầu trời tầng mây của trang chủ, nằm sau nội dung; màn đã rời đi thì gỡ cho nhẹ máy */
export function LoginSky() {
  const { bus } = useHomeSky(CARD);
  return useIsFocused() ? <SkyStage home level={0} inset={0} bus={bus} /> : null;
}

/** Màn chờ giữa bầu trời: nội dung nằm trên tấm trắng để dễ đọc. `late`: lần chờ thường rất ngắn, quá 0,6 giây mới vẽ mây để máy yếu vào trang nhanh hơn */
export function LoginWait({ late = false, children }: { late?: boolean; children: React.ReactNode }) {
  const [sky, setSky] = useState(!late);
  useEffect(() => { const timer = setTimeout(() => setSky(true), 600); return () => clearTimeout(timer); }, []);
  return <LoginTone>
    <View testID="login-wait" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: HOME_PALETTE.giay2 }}>
      {sky && <LoginSky />}
      <View style={[PLATE, { maxWidth: '100%', alignItems: 'center', gap: 12, borderRadius: 28, paddingHorizontal: 28, paddingVertical: 22 }]}>{children}</View>
    </View>
  </LoginTone>;
}

/**
 * Bản dọc trong thẻ w × h: lá cờ (bắt đầu ở 4,5 % bề ngang ảnh) tới mõm rồng (88,3 %) luôn nằm trọn bên trái đường chéo.
 * Ảnh thấp hơn thẻ thì phần trên là màu trời SKY, cao hơn thì cắt bớt hai đầu.
 */
const tallArt = (w: number, h: number): ImageStyle => {
  const width = Math.ceil(Math.max((w * 0.465 - 6) / 0.955, Math.min(h / 1.36, (w * 0.433 - 6) / 0.838)));
  const height = Math.ceil(width * 1.36);
  return { position: 'absolute', width, height, left: 6 - width * 0.045, top: (h - height) * (height < h ? 1 : 0.4) };
};
/** Bản ngang phủ kín dải w × h, giữ mép phải (thuyền rồng) */
const stripArt = (w: number, h: number): ImageStyle => {
  const width = Math.ceil(Math.max(w, h * 3.6)), height = Math.ceil(width / 3.6);
  return { position: 'absolute', width, height, left: w - width, top: (h - height) * 0.4 };
};

/**
 * Khung chung của mọi trang đăng nhập: nền mây, thẻ trắng viền vàng, ảnh 3D một bên và form một bên. Trang đăng nhập là trang công khai nên có nhạc nền chạy
 * tiếp từ trang chủ (23/12/2026, components/site-music.tsx); nút nhạc: máy tính / điện thoại xoay ngang cạnh nút "Về trang chủ" ở góc dưới ảnh, dải ảnh đủ rộng ở góc trên bên phải dải, điện thoại dọc ở cuối hàng logo (dải ảnh hẹp, nút sẽ che thuyền rồng).
 */
export function LoginLayout({ kind, subtitle, children, onHome, brand }: { kind: 'admin' | 'school'; subtitle: string; children: React.ReactNode; onHome?: () => void; /** Thay logo hệ thống, ví dụ nhận diện của một trường ở đường dẫn riêng của trường */ brand?: React.ReactNode }) {
  const { c } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = useLoginWide();
  const dense = useLoginDensity();
  const edge = height < 650 ? 12 : wide ? 24 : 16;
  const rim = wide ? 4 : 3;
  const w = Math.min(CARD, width - edge * 2) - rim * 2;
  const tall = Math.min(wide ? 680 : 800, Math.max(200, height - insets.top - insets.bottom - edge * 2));
  const h = tall - rim * 2;
  const prefix = `${kind}-login`;
  // màn hẹp: dải ảnh đủ rộng thì tấm tên nằm trên phần trời bên trái thuyền (tên dài thì dải cao thêm); điện thoại dọc thì tên nằm ngay dưới ảnh
  const over = w >= 520;
  const [stripH, setStripH] = useState(0);
  const low = dense ? Math.max(64, Math.round(w * 0.21)) : Math.min(215, Math.round(w / 3.6));
  const logo = brand ?? <BrandLogo subtitle={subtitle} />;
  const home = onHome ? { onPress: onHome, accessibilityRole: 'link', accessibilityLabel: 'Về trang chủ' } as const : null;
  useSiteMusic();
  return <KeyboardAvoidingView testID={`${prefix}-shell`} style={{ flex: 1, minHeight: 0, overflow: 'hidden', backgroundColor: c.giay2 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <LoginSky />
    <View style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: edge, paddingTop: insets.top + edge, paddingBottom: insets.bottom + edge }}>
      <View testID={`${prefix}-card`} style={{ width: '100%', maxWidth: CARD, height: tall, maxHeight: '100%', backgroundColor: c.the, borderRadius: wide ? 30 : 24, borderWidth: rim, borderColor: SKY_COURT.gold, boxShadow: '0 24px 60px rgba(28, 93, 122, 0.34)', overflow: 'hidden' }}>
        {wide ? <>
          <View testID={`${prefix}-art`} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: w * 0.47, overflow: 'hidden', backgroundColor: SKY }}>
            <Image source={TALL} accessibilityLabel={ART_LABEL} accessibilityIgnoresInvertColors style={tallArt(w, h)} />
          </View>
          <Svg testID={`${prefix}-paper`} pointerEvents="none" width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
            <Polygon testID={`${prefix}-diagonal`} points={`${w * 0.46},0 ${w},0 ${w},${h} ${w * 0.41},${h}`} fill={c.the} />
            <Line x1={w * 0.46} y1={-4} x2={w * 0.41} y2={h + 4} stroke={SKY_COURT.gold} strokeWidth={4} />
          </Svg>
          <View testID={`${prefix}-brand`} style={[PLATE, { position: 'absolute', left: 18, top: 18, maxWidth: Math.min(300, w * 0.46 - 44), borderRadius: 20, paddingVertical: 9, paddingLeft: 10, paddingRight: 16 }]}>{logo}</View>
          {/* góc dưới của ảnh: nút về trang chủ và nút nhạc nền; hàng cao sẵn 56 px để nút về trang chủ không xê dịch khi nút nhạc hiện ra */}
          <View testID={`${prefix}-corner`} pointerEvents="box-none" style={{ position: 'absolute', left: 18, bottom: 12, height: 56, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {home && <Pressable {...home} style={({ pressed }) => [PLATE, { minHeight: 44, borderRadius: 22, paddingLeft: 14, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.8 : 1 }]}>
              <ArrowLeft size={18} color={c.logoInk} /><Txt f="bold" size={13} color={c.logoInk}>Về trang chủ</Txt>
            </Pressable>}
            <MusicButton place="card" size={56} />
          </View>
        </> : <View testID={`${prefix}-art`} onLayout={(e) => setStripH(Math.round(e.nativeEvent.layout.height))} style={{ minHeight: low, justifyContent: dense || !over ? 'center' : 'flex-end', alignItems: 'flex-start', padding: dense ? 8 : 12, overflow: 'hidden', backgroundColor: SKY, borderBottomWidth: 3, borderBottomColor: SKY_COURT.gold }}>
          <Image source={STRIP} accessibilityLabel={ART_LABEL} accessibilityIgnoresInvertColors style={stripArt(w, Math.max(low, stripH))} />
          {over && <View pointerEvents="box-none" style={{ position: 'absolute', right: dense ? 6 : 10, top: dense ? 6 : 10 }}><MusicButton place="card" size={48} /></View>}
          {home && <Pressable {...home} style={({ pressed }) => [PLATE, { maxWidth: '50%', minWidth: 44, minHeight: 44, borderRadius: over ? 16 : 22, paddingVertical: over ? 5 : 0, paddingHorizontal: over ? 10 : 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.8 : 1 }]}>
            <View><ArrowLeft size={18} color={c.logoInk} /></View>{over && <View testID={`${prefix}-brand`} style={{ flexShrink: 1 }}>{logo}</View>}
          </Pressable>}
          {over && !home && <View testID={`${prefix}-brand`} style={[PLATE, { maxWidth: '50%', borderRadius: 16, paddingVertical: 5, paddingHorizontal: 10 }]}>{logo}</View>}
        </View>}
        <View testID={`${prefix}-panel`} style={wide ? { position: 'absolute', left: '44%', right: 0, top: 0, bottom: 0 } : { flex: 1, minHeight: 0 }}>
          <ScrollView testID={`${prefix}-form`} keyboardShouldPersistTaps="handled" style={{ flex: 1, minHeight: 0 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: wide && w > 780 ? 32 : 20, paddingVertical: dense ? 10 : 16 }}>
            <View testID={`${prefix}-content`} style={{ width: '100%', maxWidth: 460, alignSelf: 'center', gap: dense ? 10 : 14 }}>
              {/* điện thoại dọc: nút nhạc nằm cuối hàng logo, không che thuyền rồng trên dải ảnh hẹp; hàng cao sẵn 48 px để nút hiện ra không đẩy form xuống */}
              {!wide && !over && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
                <View testID={`${prefix}-brand`} style={{ flex: 1, minWidth: 0 }}>{logo}</View>
                <MusicButton place="card" size={48} />
              </View>}
              {children}
              <Txt f="body" size={dense ? 10 : 11} color={c.muc3} center>© 2026 · Bản quyền thuộc quản lý Đông A</Txt>
            </View>
          </ScrollView>
        </View>
      </View>
    </View>
  </KeyboardAvoidingView>;
}

export function LoginHeading({ title, text, testIDPrefix = 'admin-auth' }: { title: string; text?: string; testIDPrefix?: string }) {
  const { c } = useTheme();
  const dense = useLoginDensity();
  const parts: Record<string, [string, string]> = { 'Đăng nhập': ['Đăng', 'nhập'], 'Quên mật khẩu': ['Quên', 'mật khẩu'], 'Đặt mật khẩu mới': ['Đặt', 'mật khẩu mới'], 'Nhập mã xác thực': ['Nhập mã', 'xác thực'], 'Kiểm tra hộp thư': ['Kiểm tra', 'hộp thư'] };
  const [main, accent] = parts[title] ?? [title, ''];
  const size = dense ? 28 : 32;
  return <View testID={`${testIDPrefix}-heading`} style={{ gap: dense ? 6 : 8 }}>
    <Txt testID={`${testIDPrefix}-title`} f="heavy" size={size} color={c.logoInk} accessibilityRole="header" style={{ lineHeight: dense ? 36 : 42 }}>{main}{accent ? ' ' : ''}{accent && <Txt testID={`${testIDPrefix}-title-accent`} f="serifItalic" size={size} color={c.logoRed} style={{ lineHeight: dense ? 36 : 42 }}>{accent}</Txt>}</Txt>
    {text && <Txt testID={`${testIDPrefix}-description`} f="body" size={dense ? 12 : 13} color={c.muc2} style={{ lineHeight: dense ? 18 : 20 }}>{text}</Txt>}
  </View>;
}

type LoginInputProps = Omit<TextInputProps, 'style' | 'placeholder'> & { label: string; nativeID: string; placeholder?: string; invalid?: boolean; hint?: string; inputRef?: React.Ref<TextInputInstance>; right?: React.ReactNode; showLabel?: boolean };

export function LoginInput({ label, nativeID, placeholder, invalid, hint, inputRef, right, showLabel = true, ...rest }: LoginInputProps) {
  const { c } = useTheme();
  const dense = useLoginDensity();
  const [focus, setFocus] = useState(false);
  return <View style={{ gap: 4 }}>
    {showLabel && <Txt f="semibold" size={dense ? 12 : 13} color={c.muc2}>{label}</Txt>}
    <View>
      <TextInput ref={inputRef} nativeID={nativeID} accessibilityLabel={label} placeholder={placeholder ?? label} placeholderTextColor={c.muc3} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} style={[{ minHeight: dense ? 44 : 48, borderRadius: 12, borderWidth: 1, borderColor: invalid ? c.son : focus ? c.logoRed : c.vien2, backgroundColor: c.the, paddingHorizontal: 14, paddingRight: right ? 54 : 14, fontFamily: FONT.medium, fontSize: dense ? 13 : 14, color: c.logoInk }, focus && { boxShadow: `0 0 0 3px ${c.logoRed}1f` }, Platform.OS === 'web' && { outlineStyle: 'solid', outlineWidth: 0 }]} {...rest} />
      {right && <View style={{ position: 'absolute', right: 2, top: 0, bottom: 0, justifyContent: 'center' }}>{right}</View>}
    </View>
    {hint && <Txt f="body" size={12} color={c.muc2}>{hint}</Txt>}
  </View>;
}

export function LoginPasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  const Icon = shown ? EyeOff : Eye;
  return <Pressable onPress={onToggle} accessibilityRole="button" accessibilityLabel={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} accessibilityState={{ selected: shown }} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon size={20} color={c.muc2} /></Pressable>;
}

export function LoginActions({ title = 'Đăng nhập', loading, onPress, onForgot, testID = 'login-submit', actionsTestID }: { title?: string; loading: boolean; onPress: () => void; onForgot?: () => void; testID?: string; actionsTestID?: string }) {
  const { c } = useTheme();
  const dense = useLoginDensity();
  return <View testID={actionsTestID} style={{ flexDirection: dense ? 'row' : 'column', alignItems: dense ? 'center' : 'stretch', gap: dense ? 12 : 4 }}>
    {onForgot && <Pressable testID="forgot-open" accessibilityRole="link" accessibilityLabel="Quên mật khẩu" disabled={loading} onPress={onForgot} style={{ minHeight: 44, alignSelf: dense ? 'center' : 'flex-end', justifyContent: 'center' }}><Txt f="semibold" size={12} color={c.logoRed}>Quên mật khẩu?</Txt></Pressable>}
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: loading, busy: loading }} disabled={loading} onPress={onPress} style={({ pressed }) => ({ flex: dense ? 1 : undefined, minHeight: dense ? 44 : 48, minWidth: 0, paddingHorizontal: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: pressed ? c.sonDam : c.logoRed, opacity: loading ? 0.7 : 1 })}>
      {loading && <ActivityIndicator size="small" color={c.trang} />}<Txt f="bold" size={14} color={c.trang} numberOfLines={1} style={{ flexShrink: 1 }}>{loading ? 'Đang xử lý…' : title}</Txt>{!loading && <ArrowRight size={18} color={c.trang} />}
    </Pressable>
  </View>;
}
