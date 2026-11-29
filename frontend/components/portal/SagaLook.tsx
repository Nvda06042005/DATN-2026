/**
 * Khung ảnh đại diện và danh hiệu nhận từ hòm báu (17/11/2026, kiểu quà sự kiện của Liên Quân / PUBG): khung là vòng màu xoay quanh ảnh đại diện,
 * phát sáng nhịp nhàng (khung huyền thoại có thêm tia lấp lánh); danh hiệu là nhãn có viền sáng nhấp nháy. Danh mục, việc mở khóa và trang bị do máy chủ
 * quyết định (/api/saga/cosmetics); ở đây chỉ vẽ. Học sinh còn chọn được ảnh đại diện có sẵn theo nhân vật của dự án (Rồng Con, danh tướng) ở Hồ sơ cá nhân và Kho trang phục. Máy bật "giảm chuyển động" thì đứng yên. Không dùng hình ảnh của các trò chơi kể trên.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check, Fence, Flag, Lock, Sparkles, Stamp, Swords } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { initialsOf } from '@/lib/format';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { Mascot, type MascotAccessory, type MascotMood } from '@/components/art';
import { Portrait, useLoad } from '@/components/portal/SagaKit';
import { AVATAR_ART, FLAG_ART, FRAME_ART, INITIALS_VD_ART, SHOP_ITEM_ART, TITLE_ART } from '@/components/portal/StudentPackMedia';
import { Avatar, Chip, Sheet, Spinner, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { IconType } from '@/types/game';
import type { EquippedItem } from '@/types/gamification';
import type { LookItem, LookRarity, LookSlot, SagaLook, Wardrobe } from '@/types/saga';

/** Màu và hiệu ứng của từng khung (mã do máy chủ cấp); món lạ dùng màu theo độ hiếm */
const FRAME_STYLE: Record<string, { colors: string[]; glow: string; speed: number; sparkle: boolean }> = {
  'go-moc': { colors: ['#6b4423', '#b98552', '#6b4423'], glow: '#a8703a', speed: 9000, sparkle: false },
  'dong-co': { colors: ['#92400e', '#d97706', '#f59e0b', '#92400e'], glow: '#d97706', speed: 7500, sparkle: false },
  'dong-bo-dau': { colors: ['#15803d', '#86efac', '#facc15', '#15803d'], glow: '#22c55e', speed: 6000, sparkle: false },
  'lua-dong-a': { colors: ['#b91c1c', '#f97316', '#fde047', '#f97316', '#b91c1c'], glow: '#f97316', speed: 2600, sparkle: false },
  'chuong-duong': { colors: ['#c2410c', '#fde047', '#f97316', '#fde047', '#c2410c'], glow: '#f97316', speed: 3600, sparkle: false },
  'bach-dang': { colors: ['#b91c1c', '#facc15', '#0ea5e9', '#facc15', '#b91c1c'], glow: '#facc15', speed: 2400, sparkle: true },
  'rong-thoi-tran': { colors: ['#991b1b', '#facc15', '#dc2626', '#fde047', '#991b1b'], glow: '#facc15', speed: 2200, sparkle: true },
  'hoa-sen-vang': { colors: ['#f2c66d', '#fff3c9', '#e8a1a1', '#f2c66d'], glow: '#fde68a', speed: 3000, sparkle: true },
  'truc-dong': { colors: ['#166534', '#86efac', '#166534'], glow: '#4ade80', speed: 7500, sparkle: false },
  'may-quy-hoa': { colors: ['#0369a1', '#bae6fd', '#0369a1'], glow: '#7dd3fc', speed: 7000, sparkle: false },
  'canh-hac-bach-hac': { colors: ['#0e7490', '#e0f2fe', '#f59e0b', '#0e7490'], glow: '#67e8f9', speed: 5200, sparkle: false },
  'ben-phu-lo': { colors: ['#1e3a8a', '#93c5fd', '#eab308', '#1e3a8a'], glow: '#60a5fa', speed: 5000, sparkle: false },
  'da-nui-chi-lang': { colors: ['#44403c', '#d6d3d1', '#b45309', '#44403c'], glow: '#d6a15c', speed: 5600, sparkle: false },
  'gam-thien-truong': { colors: ['#991b1b', '#f59e0b', '#fde68a', '#991b1b'], glow: '#f59e0b', speed: 3400, sparkle: false },
  'song-nuoc-van-kiep': { colors: ['#0f766e', '#5eead4', '#facc15', '#0f766e'], glow: '#2dd4bf', speed: 3200, sparkle: false },
  'ben-ngoc-van-don': { colors: ['#0369a1', '#38bdf8', '#fde047', '#0369a1'], glow: '#38bdf8', speed: 3000, sparkle: false },
  'trong-hoi-dien-hong': { colors: ['#b91c1c', '#facc15', '#ea580c', '#b91c1c'], glow: '#fbbf24', speed: 2800, sparkle: true },
  'hoang-thanh-thang-long': { colors: ['#92400e', '#fde047', '#b91c1c', '#92400e'], glow: '#facc15', speed: 2400, sparkle: true },
  'cua-luc-binh-minh': { colors: ['#b45309', '#fb923c', '#fde047', '#0284c7', '#b45309'], glow: '#fb923c', speed: 2500, sparkle: true },
  'but-nghien-dai-viet': { colors: ['#14532d', '#facc15', '#0f766e', '#fde047', '#14532d'], glow: '#fde047', speed: 2400, sparkle: true },
};
/** Cờ hiệu (logo huy hiệu nhỏ gắn góc ảnh đại diện): màu và biểu tượng tương thích với thành tích Hành trình Đông A */
const FLAG_STYLE: Record<string, { bg: string; fg: string; icon: IconType }> = {
  'sat-that': { bg: '#A61E1E', fg: '#F2C66D', icon: Flag },
  'thuyen-chien': { bg: '#0c4a6e', fg: '#F2C66D', icon: Flag },
  'pha-cuong-dich': { bg: '#7E1616', fg: '#FFF6E5', icon: Swords },
  'rong-cuon': { bg: '#78350f', fg: '#fde047', icon: Sparkles },
  'coc-bach-dang': { bg: '#14252B', fg: '#F2C66D', icon: Fence },
  'an-dong-a': { bg: '#5C3A06', fg: '#F2C66D', icon: Stamp },
};
const RARITY_LOOK: Record<LookRarity, { label: string; colors: string[]; glow: string; border: string; text: string }> = {
  common: { label: 'Thường', colors: ['#1E3A5F', '#2E5B88', '#1A3252'], glow: '#F2C66D', border: '#E8C574', text: '#FFFDF5' },
  rare: { label: 'Hiếm', colors: ['#075985', '#0284C7', '#064E74'], glow: '#7DD3FC', border: '#BAE6FD', text: '#FFFFFF' },
  epic: { label: 'Sử thi', colors: ['#581C87', '#9333EA', '#4C1D95'], glow: '#E879F9', border: '#F5D0FE', text: '#FFFFFF' },
  legendary: { label: 'Huyền thoại', colors: ['#B45309', '#FACC15', '#B45309'], glow: '#FDE047', border: '#FEF08A', text: '#2C1600' },
};
const web = Platform.OS === 'web';
const HIDDEN_A11Y = web
  ? ({ 'aria-hidden': true } as object)
  : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
const gradient = (kind: 'conic' | 'linear', colors: string[]) => (kind === 'conic' ? `conic-gradient(${colors.join(', ')})` : `linear-gradient(110deg, ${colors.join(', ')})`);

/** Huy hiệu cờ hiệu / logo tròn (đứng riêng hoặc gắn góc dưới phải ảnh đại diện) */
export const FlagMark: React.FC<{ flag: LookItem; size?: number }> = ({ flag, size = 22 }) => {
  const art = FLAG_ART[flag.code];
  if (art) {
    return (
      <View
        {...HIDDEN_A11Y}
        style={{
          width: size, height: size, borderRadius: size / 2, overflow: 'hidden',
          alignItems: 'center', justifyContent: 'center',
        }}>
        <Image source={art} style={{ width: size, height: size }} resizeMode="contain" />
      </View>
    );
  }
  const f = FLAG_STYLE[flag.code] ?? { bg: RARITY_LOOK[flag.rarity].colors[0], fg: '#FFFFFF', icon: Flag };
  const Icon = f.icon;
  return (
    <View
      {...HIDDEN_A11Y}
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: f.bg,
        borderWidth: Math.max(1.5, size * 0.08), borderColor: '#FFF6E5',
        alignItems: 'center', justifyContent: 'center',
      }}>
      <Icon size={Math.round(size * 0.52)} color={f.fg} strokeWidth={2.4} />
    </View>
  );
};

/** Vòng lặp hoạt ảnh 0 → 1; đứng yên ở `still` khi máy bật giảm chuyển động */
function useLoop(duration: number, on: boolean, still = 0.5): Animated.Value {
  const v = useRef(new Animated.Value(still)).current;
  useEffect(() => {
    if (!on) return undefined;
    let live = true;
    let anim: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live || reduce) return;
      v.setValue(0);
      anim = Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: false }));
      anim.start();
    }).catch(() => undefined);
    return () => { live = false; anim?.stop(); };
  }, [duration, on, v]);
  return v;
}

/** Ảnh đại diện có sẵn theo nhân vật của dự án: Rồng Con (vẻ mặt, mũ) và chân dung danh tướng (hình vẽ cách điệu, không phải chân dung thật) */
const AVATAR_PRESETS: Record<string, { name: string; bg: string; mascot?: { mood: MascotMood; accessory: MascotAccessory }; portrait?: string }> = {
  'rong-con-vui': { name: 'Rồng Con vui vẻ', bg: '#dcfce7', mascot: { mood: 'happy', accessory: 'none' } },
  'rong-con-ra-tran': { name: 'Rồng Con ra trận', bg: '#fee2e2', mascot: { mood: 'excited', accessory: 'helmet' } },
  'rong-con-hoc-gia': { name: 'Rồng Con học giả', bg: '#e0e7ff', mascot: { mood: 'thinking', accessory: 'scholar' } },
  'rong-con-non-la': { name: 'Rồng Con đội nón lá', bg: '#fef3c7', mascot: { mood: 'happy', accessory: 'conical' } },
  'rong-con-vua': { name: 'Rồng Con vương miện', bg: '#fde68a', mascot: { mood: 'excited', accessory: 'crown' } },
  'rong-con-dang-yeu': { name: 'Rồng Con đáng yêu', bg: '#fce7f3', mascot: { mood: 'love', accessory: 'none' } },
  'tran-hung-dao': { name: 'Trần Hưng Đạo', bg: '#ffe08a', portrait: 'tran-hung-dao' },
  'tran-quoc-toan': { name: 'Trần Quốc Toản', bg: '#cfe4ff', portrait: 'tran-quoc-toan' },
  'tran-thu-do': { name: 'Trần Thủ Độ', bg: '#ead9ff', portrait: 'tran-thu-do' },
  'tran-binh-trong': { name: 'Trần Bình Trọng', bg: '#e3d6ff', portrait: 'tran-binh-trong' },
  'tran-nhan-tong': { name: 'Trần Nhân Tông', bg: '#fff3c9', portrait: 'tran-nhan-tong' },
  'tran-khanh-du': { name: 'Trần Khánh Dư', bg: '#cfeaff', portrait: 'tran-khanh-du' },
  'su-gia-thang-long': { name: 'Sử gia Thăng Long', bg: '#fef3c7' },
  'bo-lao-dien-hong': { name: 'Bô lão Diên Hồng', bg: '#fde68a' },
  'hoa-tieu-van-don': { name: 'Hoa tiêu Vân Đồn', bg: '#e0f2fe' },
  'tho-thuyen-bach-dang': { name: 'Thợ thuyền Bạch Đằng', bg: '#ffedd5' },
  'nguoi-chep-su': { name: 'Người chép sử', bg: '#ede9fe' },
  'dan-cong-tai-luong': { name: 'Dân công tải lương', bg: '#dcfce7' },
  'nguoi-giu-trong': { name: 'Người giữ trống', bg: '#fee2e2' },
};
export const avatarName = (code?: string | null): string | null => (code && AVATAR_PRESETS[code] ? AVATAR_PRESETS[code].name : null);

/** Ảnh đại diện mặc định của học sinh: nếu chưa tải ảnh và chữ cái đầu là VĐ thì dùng huy chương VĐ vẽ tay */
const DefaultStudentAvatar: React.FC<{ name: string; uri?: string | null; size: number }> = ({ name, uri, size }) => {
  if (!uri && initialsOf(name) === 'VĐ') {
    return (
      <View {...HIDDEN_A11Y} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Image source={INITIALS_VD_ART} style={{ width: size, height: size }} resizeMode="contain" />
      </View>
    );
  }
  return <Avatar name={name} uri={uri} size={size} />;
};

/** Chỉ các mã Trang phục (outfit) mới được khoác trực tiếp lên nhân vật — tuyệt đối không gắn kỹ năng/vật phẩm hỗ trợ lên thân nhân vật */
export const WEARABLE_OUTFIT_CODES: ReadonlySet<string> = new Set([
  'ao-dan-binh',
  'giap-da',
  'giap-sat',
  'chien-bao-do',
  'chien-bao-vang',
]);

/** Ảnh tròn của một nhân vật có sẵn (hỗ trợ khoác trực tiếp Trang phục đang mặc lên thân nhân vật) */
export const CharacterAvatar: React.FC<{ code: string; size?: number; outfitCode?: string | null }> = ({ code, size = 40, outfitCode }) => {
  const p = AVATAR_PRESETS[code];
  if (!p) return null;
  const art = AVATAR_ART[code];
  const validOutfit = outfitCode && WEARABLE_OUTFIT_CODES.has(outfitCode) ? SHOP_ITEM_ART[outfitCode] : undefined;
  const isDragon = code.startsWith('rong-');
  const isNarrowRobe = outfitCode === 'chien-bao-do';
  const overlayBox = validOutfit
    ? isDragon
      ? {
          width: Math.round(size * (isNarrowRobe ? 0.54 : 0.48)),
          height: Math.round(size * 0.45),
          left: Math.round(size * (isNarrowRobe ? 0.19 : 0.22)),
          top: Math.round(size * 0.56),
        }
      : {
          width: Math.round(size * (isNarrowRobe ? 0.88 : 0.78)),
          height: Math.round(size * 0.58),
          left: Math.round((size - size * (isNarrowRobe ? 0.88 : 0.78)) / 2),
          top: Math.round(size * 0.65),
        }
    : null;
  const outfitOverlay = validOutfit && overlayBox ? (
    <Image
      pointerEvents="none"
      source={validOutfit}
      testID={`avatar-worn-outfit-${outfitCode}`}
      style={{
        position: 'absolute',
        left: overlayBox.left,
        top: overlayBox.top,
        width: overlayBox.width,
        height: overlayBox.height,
        ...(web ? ({ filter: 'drop-shadow(0 1px 2px rgba(28, 16, 8, 0.34))' } as object) : {}),
      }}
      resizeMode="contain"
    />
  ) : null;
  if (art) {
    return (
      <View {...HIDDEN_A11Y} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: p.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={art} style={{ width: Math.round(size * 0.96), height: Math.round(size * 0.96) }} resizeMode="contain" />
        {outfitOverlay}
      </View>
    );
  }
  return (
    <View {...HIDDEN_A11Y} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: p.bg, alignItems: 'center', justifyContent: 'center' }}>
      {p.mascot ? <View style={{ marginTop: size * 0.12 }}><Mascot size={size * 0.92} mood={p.mascot.mood} accessory={p.mascot.accessory} title={p.name} /></View>
        : <Portrait code={p.portrait!} size={size} round />}
      {outfitOverlay}
    </View>
  );
};

/** Lưới chọn ảnh đại diện có sẵn (kiểu ô "Set your status"): ô đầu là ảnh / chữ cái của em, sau đó Rồng Con và các danh tướng */
export const AvatarPicker: React.FC<{ codes: string[]; value: string | null; name: string; uri?: string | null; busy?: boolean; onPick: (code: string | null) => void }> = ({ codes, value, name, uri, busy, onPick }) => {
  const { c } = useTheme();
  const cell = (code: string | null) => {
    const active = value === code;
    const label = code ? AVATAR_PRESETS[code]?.name ?? code : 'Ảnh của em';
    return (
      <Pressable key={code ?? 'mine'} onPress={() => onPick(code)} disabled={busy || active} accessibilityRole="button" accessibilityState={{ selected: active }}
        accessibilityLabel={`Ảnh đại diện: ${label}${active ? ', đang dùng' : ''}`} testID={`avatar-preset-${code ?? 'mine'}`}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ width: 64, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
          borderWidth: 2, borderColor: active ? c.mocChu : hovered ? c.vien : c.adminLine, backgroundColor: active ? c.mocNhat : c.the, opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
        {code ? <CharacterAvatar code={code} size={52} /> : <DefaultStudentAvatar name={name} uri={uri} size={52} />}
        {active ? <View style={{ position: 'absolute', right: -6, top: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: c.mocChu, alignItems: 'center', justifyContent: 'center' }}><Check size={12} color="#ffffff" /></View> : null}
      </Pressable>
    );
  };
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} testID="avatar-picker">
      {cell(null)}
      {codes.filter((x) => AVATAR_PRESETS[x]).map(cell)}
    </View>
  );
};

/**
 * Phần riêng của học sinh trong Hồ sơ cá nhân (17/11/2026): ảnh có khung và danh hiệu nhận từ hòm báu, lưới chọn ảnh đại diện có sẵn theo nhân vật.
 * Đổi ảnh xong gọi `onChanged` để thanh đầu, cột phải cập nhật.
 */
export const ProfileLook: React.FC<{ session: Session; onChanged: () => void }> = ({ session, onChanged }) => {
  const { c } = useTheme();
  const toast = useToast();
  const data = useLoad<Wardrobe>(session, (t) => saga.wardrobe(t), []);
  const [busy, setBusy] = useState(false);
  const w = data.data;
  if (!w) return data.error ? <Txt size={12} color={c.muc3}>{data.error}</Txt> : <Spinner />;
  const pick = (avatar: string | null): void => {
    setBusy(true);
    saga.equipLook(session.token, { avatar }).then((next) => { data.set(next); onChanged(); toast('Đã đổi ảnh đại diện'); }).catch((e) => toast(errorMessage(e))).finally(() => setBusy(false));
  };
  const equipExtra = (body: { frame?: string | null; flag?: string | null; title?: string | null }, msg: string): void => {
    setBusy(true);
    saga.equipLook(session.token, body).then((next) => { data.set(next); onChanged(); toast(msg); }).catch((e) => toast(errorMessage(e))).finally(() => setBusy(false));
  };
  const unlockedFrames = w.frames.filter((f) => f.unlocked);
  const unlockedFlags = (w.flags ?? []).filter((f) => f.unlocked);
  const unlockedTitles = w.titles.filter((t) => t.unlocked);
  return (
    <View style={{ gap: 12, borderRadius: 14, borderWidth: 1, borderColor: c.adminLine, backgroundColor: c.the, padding: 12 }} testID="profile-look">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <Txt f="bold" size={14} style={{ flex: 1 }}>Chọn ảnh đại diện nhân vật</Txt>
        {w.equipped.title ? <TitleBadge title={w.equipped.title} /> : null}
      </View>
      <AvatarPicker codes={w.avatars} value={w.equipped.avatar ?? null} name={session.user.full_name} uri={session.user.avatar_url} busy={busy} onPick={pick} />
      {unlockedFrames.length ? (
        <View style={{ gap: 6 }}>
          <Txt f="bold" size={13}>Khung ảnh đại diện</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pressable
              onPress={() => equipExtra({ frame: null }, 'Đã bỏ khung ảnh')}
              disabled={busy || !w.equipped.frame}
              accessibilityRole="button"
              accessibilityState={{ selected: !w.equipped.frame }}
              style={{ minHeight: 34, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5, borderColor: !w.equipped.frame ? c.mocChu : c.adminLine, backgroundColor: !w.equipped.frame ? c.mocNhat : c.the, justifyContent: 'center' }}>
              <Txt f="bold" size={12} color={!w.equipped.frame ? c.mocChu : c.muc3}>Không dùng</Txt>
            </Pressable>
            {unlockedFrames.map((fr) => {
              const active = w.equipped.frame?.code === fr.code;
              const fArt = FRAME_ART[fr.code];
              return (
                <Pressable
                  key={fr.code}
                  onPress={() => equipExtra({ frame: fr.code }, `Đã gắn ${fr.name}`)}
                  disabled={busy || active}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={{ minHeight: 34, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5, borderColor: active ? c.mocChu : c.adminLine, backgroundColor: active ? c.mocNhat : c.the, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {fArt ? <Image source={fArt} style={{ width: 20, height: 20 }} resizeMode="contain" /> : null}
                  <Txt f="bold" size={12} color={active ? c.mocChu : c.muc}>{fr.name}</Txt>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {unlockedFlags.length ? (
        <View style={{ gap: 6 }}>
          <Txt f="bold" size={13}>Logo cờ hiệu góc ảnh</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pressable
              onPress={() => equipExtra({ flag: null }, 'Đã bỏ cờ hiệu')}
              disabled={busy || !w.equipped.flag}
              accessibilityRole="button"
              accessibilityState={{ selected: !w.equipped.flag }}
              style={{ minHeight: 34, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5, borderColor: !w.equipped.flag ? c.mocChu : c.adminLine, backgroundColor: !w.equipped.flag ? c.mocNhat : c.the, justifyContent: 'center' }}>
              <Txt f="bold" size={12} color={!w.equipped.flag ? c.mocChu : c.muc3}>Không dùng</Txt>
            </Pressable>
            {unlockedFlags.map((fl) => {
              const active = w.equipped.flag?.code === fl.code;
              return (
                <Pressable
                  key={fl.code}
                  onPress={() => equipExtra({ flag: fl.code }, `Đã gắn ${fl.name}`)}
                  disabled={busy || active}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={{ minHeight: 34, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5, borderColor: active ? c.mocChu : c.adminLine, backgroundColor: active ? c.mocNhat : c.the, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <FlagMark flag={fl} size={18} />
                  <Txt f="bold" size={12} color={active ? c.mocChu : c.muc}>{fl.name}</Txt>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {unlockedTitles.length ? (
        <View style={{ gap: 6 }}>
          <Txt f="bold" size={13}>Danh hiệu đã mở</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pressable
              onPress={() => equipExtra({ title: null }, 'Đã bỏ danh hiệu')}
              disabled={busy || !w.equipped.title}
              accessibilityRole="button"
              accessibilityState={{ selected: !w.equipped.title }}
              style={{ minHeight: 34, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5, borderColor: !w.equipped.title ? c.mocChu : c.adminLine, backgroundColor: !w.equipped.title ? c.mocNhat : c.the, justifyContent: 'center' }}>
              <Txt f="bold" size={12} color={!w.equipped.title ? c.mocChu : c.muc3}>Không dùng</Txt>
            </Pressable>
            {unlockedTitles.map((t) => {
              const active = w.equipped.title?.code === t.code;
              return (
                <Pressable
                  key={t.code}
                  onPress={() => equipExtra({ title: t.code }, `Đã dùng danh hiệu ${t.name}`)}
                  disabled={busy || active}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={{ minHeight: 34, paddingHorizontal: 4, borderRadius: 999, borderWidth: 1.5, borderColor: active ? c.mocChu : 'transparent', justifyContent: 'center' }}>
                  <TitleBadge title={t} />
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      <Txt size={11} color={c.muc3}>{w.equipped.frame ? `Đang dùng ${w.equipped.frame.name}. ` : 'Mở hòm báu trên bản đồ để nhận khung ảnh và danh hiệu. '}Xem đầy đủ huy hiệu, khung ảnh, logo và khoa bảng tại mục Hồ sơ của em.</Txt>
    </View>
  );
};

/** Ảnh đại diện có khung: ảnh khung vẽ tay hoặc vòng màu xoay, quầng sáng nhịp thở, tia lấp lánh (khung huyền thoại); `preset` = ảnh nhân vật có sẵn; `flag` = logo cờ hiệu nhỏ ở góc; `outfit` = Trang phục khoác trực tiếp lên nhân vật (chỉ Trang phục, không gắn kỹ năng) */
export const FramedAvatar: React.FC<{ name: string; uri?: string | null; size?: number; frame?: LookItem | null; preset?: string | null; flag?: LookItem | null; outfit?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null; style?: StyleProp<ViewStyle>; testID?: string }> = ({ name, uri, size = 40, frame, preset, flag, outfit, style, testID }) => {
  const look = frame ? FRAME_STYLE[frame.code] ?? { colors: RARITY_LOOK[frame.rarity].colors, glow: RARITY_LOOK[frame.rarity].glow, speed: 5000, sparkle: frame.rarity === 'legendary' } : null;
  const frameArt = frame ? FRAME_ART[frame.code] : undefined;
  const spin = useLoop(look?.speed ?? 4000, Boolean(look && !frameArt));
  const pulse = useLoop(1600, Boolean(look));
  const wornOutfit = outfit?.code && WEARABLE_OUTFIT_CODES.has(outfit.code) ? outfit : null;
  const face = preset && AVATAR_PRESETS[preset] ? <CharacterAvatar code={preset} size={size} outfitCode={wornOutfit?.code} /> : <DefaultStudentAvatar name={name} uri={uri} size={size} />;
  const flagSize = Math.max(16, Math.round(size * 0.38));
  const flagMark = flag && size >= 30 ? (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute', right: -3, bottom: -3,
        borderRadius: (flagSize + 4) / 2, padding: 1.5, backgroundColor: '#FFF6E5',
      }}>
      <FlagMark flag={flag} size={flagSize} />
    </View>
  ) : null;
  const outfitLabel = wornOutfit && preset ? `, trang phục ${wornOutfit.name}` : '';
  if (!look) {
    return (
      <View style={style} testID={testID} accessible={Boolean(preset || flag || wornOutfit)} accessibilityLabel={preset || flag || wornOutfit ? `Ảnh đại diện của ${name}${preset ? `: ${avatarName(preset)}` : ''}${outfitLabel}${flag ? `, cờ hiệu ${flag.name}` : ''}` : undefined}>
        {face}{flagMark}
      </View>
    );
  }
  const ring = Math.max(3, Math.round(size * 0.09));
  const outer = frameArt ? Math.round(size * 1.38) : size + ring * 2;
  const frameImg = Math.round(size * 1.44);
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const glow = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 0.95, 0.35] });
  return (
    <View style={[{ width: outer, height: outer, alignItems: 'center', justifyContent: 'center' }, style]} testID={testID}
      accessible accessibilityLabel={`Ảnh đại diện của ${name}${preset && avatarName(preset) ? ` (${avatarName(preset)})` : ''}${outfitLabel}, ${frame!.name}${flag ? `, cờ hiệu ${flag.name}` : ''}`}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: frameArt ? Math.round(size * 1.24) : outer, height: frameArt ? Math.round(size * 1.24) : outer, borderRadius: outer / 2, opacity: glow,
        ...(web ? { boxShadow: `0 0 ${Math.round(size * 0.32)}px ${Math.round(size * 0.06)}px ${look.glow}` } as object : { backgroundColor: look.glow }) }} />
      {frameArt ? (
        <>
          <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {face}
          </View>
          <Image pointerEvents="none" source={frameArt} style={{ position: 'absolute', width: frameImg, height: frameImg }} resizeMode="contain" />
        </>
      ) : (
        <>
          <Animated.View pointerEvents="none" style={{ position: 'absolute', width: outer, height: outer, borderRadius: outer / 2, transform: [{ rotate }],
            ...(web ? { backgroundImage: gradient('conic', look.colors) } as object : { borderWidth: ring, borderColor: look.colors[0] }) }} />
          <View style={{ width: size + 2, height: size + 2, borderRadius: (size + 2) / 2, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
            {face}
          </View>
        </>
      )}
      {look.sparkle ? [0, 1, 2].map((i) => (
        <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: [-2, outer - 10, outer * 0.62][i], top: [outer * 0.18, outer * 0.08, outer - 10][i],
          opacity: pulse.interpolate({ inputRange: [0, (i + 1) / 4, 1], outputRange: [0, 1, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 1.2, 0.6] }) }] }}>
          <Sparkles size={Math.max(10, Math.round(size * 0.28))} color="#fde047" fill="#fef9c3" />
        </Animated.View>
      )) : null}
      {flagMark}
    </View>
  );
};

/** Khung trưng bày nhân vật sống động: ảnh đại diện có khung & cờ góc ảnh, đi kèm 3 huy hiệu trang bị (Cờ hiệu, Trang phục, Vũ khí) bám trực tiếp quanh khung */
export interface CharacterEquipment {
  outfit?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null;
  weapon?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null;
  banner?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null;
}

const GearOrbitBadge: React.FC<{ item?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null; label: string; size?: number; testID?: string }> = ({ item, label, size = 40, testID }) => {
  const art = item?.code ? SHOP_ITEM_ART[item.code] : undefined;
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={`${label}: ${item?.name ?? 'Chưa trang bị'}`}
      style={{
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: '#FFFBF2',
        borderWidth: 2, borderColor: item?.color ? `${item.color}cc` : '#D9C39B',
        alignItems: 'center', justifyContent: 'center', padding: 3,
        ...(web ? { boxShadow: '0 3px 8px rgba(42, 29, 20, 0.16)' } as object : {}),
      }}>
      {art ? (
        <Image source={art} style={{ width: size - 8, height: size - 8 }} resizeMode="contain" />
      ) : (
        <Txt f="heavy" size={10} color="#8a7a68">–</Txt>
      )}
    </View>
  );
};

export const AvatarEquipmentStage: React.FC<{
  name: string;
  uri?: string | null;
  size?: number;
  frame?: LookItem | null;
  preset?: string | null;
  flag?: LookItem | null;
  equipment?: CharacterEquipment | null;
  testID?: string;
}> = ({ name, uri, size = 92, frame, preset, flag, equipment, testID }) => {
  const hasGear = Boolean(equipment?.outfit || equipment?.weapon || equipment?.banner);
  const stageW = hasGear ? size + 96 : size + 40;
  const stageH = Math.round(size * 1.42);
  return (
    <View style={{ width: stageW, minHeight: stageH, alignItems: 'center', justifyContent: 'center' }} testID={testID ? `${testID}-stage` : undefined}>
      {hasGear ? (
        <>
          <View style={{ position: 'absolute', left: 2, top: 6 }}>
            <GearOrbitBadge item={equipment?.banner} label="Cờ hiệu chiến trận" size={42} testID="avatar-gear-banner" />
          </View>
          <View style={{ position: 'absolute', left: 2, bottom: 6 }}>
            <GearOrbitBadge item={equipment?.outfit} label="Trang phục" size={42} testID="avatar-gear-outfit" />
          </View>
          <View style={{ position: 'absolute', right: 2, top: 6 }}>
            <GearOrbitBadge item={equipment?.weapon} label="Vũ khí" size={42} testID="avatar-gear-weapon" />
          </View>
        </>
      ) : null}
      <FramedAvatar name={name} uri={uri} preset={preset} size={size} frame={frame} flag={flag} outfit={equipment?.outfit} testID={testID} />
    </View>
  );
};

/** Dải hiển thị nhanh 3 món trang bị (Trang phục, Vũ khí, Cờ hiệu) kèm ảnh PNG thật — tương phản cao trên cả thẻ tối (Hồ sơ) lẫn thẻ sáng (Bảng điều khiển) */
export const EquippedGearRow: React.FC<{ equipment?: CharacterEquipment | null; onDark?: boolean; testID?: string }> = ({ equipment, onDark = false, testID }) => {
  const slots: Array<{ key: string; label: string; item?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null }> = [
    { key: 'outfit', label: 'Trang phục', item: equipment?.outfit },
    { key: 'weapon', label: 'Vũ khí', item: equipment?.weapon },
    { key: 'banner', label: 'Cờ hiệu', item: equipment?.banner },
  ];
  if (!slots.some((s) => s.item)) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }} testID={testID}>
      {slots.map(({ key, label, item }) => {
        if (!item) return null;
        const art = item.code ? SHOP_ITEM_ART[item.code] : undefined;
        return (
          <View
            key={key}
            testID={`equipped-pill-${key}`}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 7,
              paddingLeft: 5, paddingRight: 11, paddingVertical: 4, borderRadius: 999,
              backgroundColor: onDark ? '#FFF8EB' : '#FFFFFF',
              borderWidth: 1.5,
              borderBottomWidth: onDark ? 2.5 : 3,
              borderColor: onDark ? '#E5B24C' : '#C98A2E',
              ...(web
                ? ({ boxShadow: onDark ? '0 3px 8px rgba(34, 6, 6, 0.34)' : '0 2px 7px rgba(92, 50, 14, 0.14)' } as object)
                : {}),
            }}>
            {art ? (
              <View
                style={{
                  width: 28, height: 28, borderRadius: 14,
                  backgroundColor: '#FEF0C7',
                  borderWidth: 1.5, borderColor: '#D99B26',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                <Image source={art} style={{ width: 22, height: 22 }} resizeMode="contain" />
              </View>
            ) : null}
            <Txt f="heavy" size={12.5} color="#24130B" numberOfLines={1}>
              {item.name}
            </Txt>
            <Txt f="bold" size={11} color="#8C3B0C">· {label}</Txt>
          </View>
        );
      })}
    </View>
  );
};

/** Nhãn danh hiệu: dùng dải danh hiệu vẽ tay nếu có, hoặc nền chuyển màu tương phản cao theo độ hiếm có viền sáng nhấp nháy */
export const TitleBadge: React.FC<{ title: LookItem; size?: 'sm' | 'md'; center?: boolean; testID?: string }> = ({ title, size = 'sm', center = false, testID }) => {
  const r = RARITY_LOOK[title.rarity] ?? RARITY_LOOK.common;
  const art = TITLE_ART[title.code];
  const blink = useLoop(1400, true);
  const shine = useLoop(2600, !art && (title.rarity === 'legendary' || title.rarity === 'epic'), 1);
  const small = size === 'sm';
  const glow = blink.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.3, 0.95, 0.3] });
  if (art) {
    return (
      <View style={{ alignSelf: center ? 'center' : 'flex-start', maxWidth: '100%' }} testID={testID} accessible accessibilityLabel={`Danh hiệu ${title.name} (${r.label})`}>
        <Image source={art} style={{ width: small ? 136 : 180, maxWidth: '100%', height: small ? 29 : 38 }} resizeMode="contain" />
      </View>
    );
  }
  return (
    <View style={{ alignSelf: center ? 'center' : 'flex-start' }} testID={testID} accessible accessibilityLabel={`Danh hiệu ${title.name} (${r.label})`}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: -2, right: -2, top: -2, bottom: -2, borderRadius: 999, borderWidth: 2, borderColor: r.glow, opacity: glow,
        ...(web ? { boxShadow: `0 0 10px 1px ${r.glow}` } as object : {}) }} />
      <View style={{ borderRadius: 999, overflow: 'hidden', paddingHorizontal: small ? 11 : 14, paddingVertical: small ? 3.5 : 5, flexDirection: 'row', alignItems: 'center', gap: 4,
        borderWidth: 1.5, borderColor: r.border,
        ...(web ? { backgroundImage: gradient('linear', r.colors), boxShadow: '0 2px 6px rgba(18, 22, 34, 0.25)' } as object : { backgroundColor: r.colors[0] }) }}>
        {title.rarity === 'legendary' || title.rarity === 'epic' ? (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, width: 18, backgroundColor: 'rgba(255,255,255,0.55)', transform: [{ skewX: '-20deg' }],
            left: shine.interpolate({ inputRange: [0, 1], outputRange: ['-20%', '120%'] }) }} />
        ) : null}
        <Txt f="heavy" size={small ? 11.5 : 13.5} color={r.text} numberOfLines={1} style={{ letterSpacing: 0.35 }}>{title.name}</Txt>
      </View>
    </View>
  );
};

/** Ô chọn một khung / cờ hiệu (logo) / danh hiệu trong kho */
const SlotCard: React.FC<{ slot: LookSlot | null; kind: 'frame' | 'flag' | 'title'; name: string; uri?: string | null; preset?: string | null; outfit?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null; active: boolean; busy: boolean; onPick: () => void }> = ({ slot, kind, name, uri, preset, outfit, active, busy, onPick }) => {
  const { c } = useTheme();
  const locked = slot ? !slot.unlocked : false;
  const r = slot ? RARITY_LOOK[slot.rarity] : null;
  const noneLabel = kind === 'frame' ? 'Không dùng khung' : kind === 'flag' ? 'Không dùng cờ hiệu' : 'Không dùng danh hiệu';
  return (
    <Pressable onPress={onPick} disabled={locked || active || busy} accessibilityRole="button" accessibilityState={{ selected: active, disabled: locked }}
      accessibilityLabel={`${slot ? slot.name : noneLabel}${active ? ', đang dùng' : locked ? `, còn khóa: ${slot!.need}` : ', bấm để trang bị'}`}
      testID={`look-${kind}-${slot?.code ?? 'none'}`}
      style={({ pressed }) => ({ flexGrow: 1, flexBasis: 150, maxWidth: 220, minHeight: 150, borderRadius: 14, borderWidth: 2, borderColor: active ? c.mocChu : c.adminLine, backgroundColor: active ? c.mocNhat : c.the,
        padding: 10, gap: 6, alignItems: 'center', opacity: pressed ? 0.85 : 1 })}>
      <View style={{ minHeight: 72, alignItems: 'center', justifyContent: 'center', opacity: locked ? 0.52 : 1 }}>
        {kind === 'frame' ? <FramedAvatar name={name} uri={uri} preset={preset} size={52} frame={slot} outfit={outfit} />
          : kind === 'flag' ? (slot ? <FlagMark flag={slot} size={48} /> : <Txt size={13} color={c.muc3}>(không có)</Txt>)
          : slot ? <TitleBadge title={slot} size="md" center /> : <Txt size={13} color={c.muc3}>(không có)</Txt>}
        {locked ? <View style={{ position: 'absolute', width: 30, height: 30, borderRadius: 15, backgroundColor: c.the, alignItems: 'center', justifyContent: 'center' }}><Lock size={16} color={c.muc3} /></View> : null}
      </View>
      <Txt f="bold" size={13} center numberOfLines={2}>{slot ? slot.name : noneLabel}</Txt>
      {r ? <Chip text={r.label} bg={c.adminTint} fg={c.muc2} /> : null}
      {active ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Check size={14} color={c.mocChu} /><Txt f="bold" size={12} color={c.mocChu}>Đang dùng</Txt></View>
        : locked ? <Txt size={11} color={c.muc3} center>{slot!.need}</Txt> : <Txt f="bold" size={12} color={c.logoRed}>Trang bị</Txt>}
    </Pressable>
  );
};

/** Kho trang phục: chọn ảnh nhân vật, khung ảnh đại diện, cờ hiệu (logo) và danh hiệu đã mở khóa */
export const WardrobeSheet: React.FC<{ session: Session; name: string; uri?: string | null; outfit?: Pick<EquippedItem, 'code' | 'name' | 'color'> | null; onClose: () => void; onChanged: (look: SagaLook) => void }> = ({ session, name, uri, outfit, onClose, onChanged }) => {
  const { c } = useTheme();
  const toast = useToast();
  const data = useLoad<Wardrobe>(session, (t) => saga.wardrobe(t), []);
  const [busy, setBusy] = useState(false);
  const w = data.data;
  const equip = (body: { frame?: string | null; flag?: string | null; title?: string | null; avatar?: string | null }): void => {
    setBusy(true);
    saga.equipLook(session.token, body).then((next) => { data.set(next); onChanged(next.equipped); toast('Đã trang bị'); }).catch((e) => toast(errorMessage(e))).finally(() => setBusy(false));
  };
  return (
    <Sheet open onClose={onClose} title="Kho trang phục" subtitle={w ? (w.opened >= w.total ? `Em đã mở hết ${w.total} hòm báu trên bản đồ` : `Đã mở ${w.opened}/${w.total} hòm báu trên bản đồ – mở thêm hòm để nhận khung, cờ hiệu và danh hiệu mới`) : 'Khung ảnh đại diện, cờ hiệu và danh hiệu nhận từ hòm báu và thành tích'} wide>
      {!w ? <Spinner /> : (
        <View style={{ gap: 18 }} testID="wardrobe">
          <View style={{ alignItems: 'center', gap: 8, paddingVertical: 6 }}>
            <FramedAvatar name={name} uri={uri} preset={w.equipped.avatar} size={84} frame={w.equipped.frame} flag={w.equipped.flag} outfit={outfit} />
            <Txt f="bold" size={17}>{name}</Txt>
            {w.equipped.title ? <TitleBadge title={w.equipped.title} size="md" center /> : <Txt size={13} color={c.muc3}>Chưa dùng danh hiệu</Txt>}
          </View>
          <View style={{ gap: 8 }}>
            <Txt f="bold" size={16}>Ảnh đại diện nhân vật</Txt>
            <AvatarPicker codes={w.avatars} value={w.equipped.avatar ?? null} name={name} uri={uri} busy={busy} onPick={(avatar) => equip({ avatar })} />
          </View>
          {w.flags?.length ? (
            <View style={{ gap: 8 }}>
              <Txt f="bold" size={16}>Logo cờ hiệu góc ảnh</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <SlotCard slot={null} kind="flag" name={name} active={!w.equipped.flag} busy={busy} onPick={() => equip({ flag: null })} />
                {w.flags.map((fl) => <SlotCard key={fl.code} slot={fl} kind="flag" name={name} active={w.equipped.flag?.code === fl.code} busy={busy} onPick={() => equip({ flag: fl.code })} />)}
              </View>
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            <Txt f="bold" size={16}>Khung ảnh đại diện</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <SlotCard slot={null} kind="frame" name={name} uri={uri} preset={w.equipped.avatar} active={!w.equipped.frame} busy={busy} onPick={() => equip({ frame: null })} />
              {w.frames.map((f) => <SlotCard key={f.code} slot={f} kind="frame" name={name} uri={uri} preset={w.equipped.avatar} active={w.equipped.frame?.code === f.code} busy={busy} onPick={() => equip({ frame: f.code })} />)}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Txt f="bold" size={16}>Danh hiệu</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <SlotCard slot={null} kind="title" name={name} active={!w.equipped.title} busy={busy} onPick={() => equip({ title: null })} />
              {w.titles.map((t) => <SlotCard key={t.code} slot={t} kind="title" name={name} active={w.equipped.title?.code === t.code} busy={busy} onPick={() => equip({ title: t.code })} />)}
            </View>
          </View>
          <Txt size={12} color={c.muc3}>“Sát Thát” (giết giặc Thát) là hai chữ quân sĩ nhà Trần thích lên cánh tay năm 1285 để tỏ quyết tâm đánh giặc. Tên khung lấy theo các trận Đông Bộ Đầu (1258), Chương Dương (1285), Bạch Đằng (1288).</Txt>
        </View>
      )}
    </Sheet>
  );
};

