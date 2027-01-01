/**
 * Bước 3/4 · Vào trận đánh (toàn màn hình): nghe tướng sĩ nói → chuẩn bị (chọn vũ khí, trang phục thời Trần) → đánh trận trên tranh → xem điểm.
 * 14/12/2026 (người dùng: "chỗ vào trận cho tôi chỗ chọn vũ khí … vũ khí chỉ chọn thôi, không cần trả lời câu hỏi rồi mới cho chạy"):
 * bảng chuẩn bị luôn có đủ vũ khí và trang phục. 01/01/2027 ("bỏ câu hỏi trắc nghiệm đi, chỉ để chọn vũ khí … có thể mua ở đây luôn và hiện vàng"):
 * không còn câu chọn kế; bảng hiện số vàng, món chưa có bấm vào là hỏi mua ngay tại bảng (Cửa hàng vẫn bán như cũ).
 * Có thêm: chọn trận khác trong 12 trận, sổ tay lịch sử. Điểm, sao, phần thưởng do máy chủ lưu.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, type ImageSourcePropType, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { BookOpen, Check, ChevronLeft, ChevronRight, Coins, Heart, Hourglass, Lock, Map as MapIcon, Maximize2, Minimize2, RotateCcw, Shirt, Star, Swords, X } from 'lucide-react-native';
import * as game from '@/api/gameApi';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { BATTLE_THUMBS } from '@/components/portal/BattleMedia';
import { CastChips } from '@/components/portal/SagaCast';
import { Portrait, StarRow, type SagaNav } from '@/components/portal/SagaKit';
import { AVATAR_ART, SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { TopDownCanvas } from '@/components/portal/TopDownCanvas';
import { Btn, Txt, useToast } from '@/components/ui';
import type { BattleOutcome } from '@/lib/battle-engine';
import { BATTLE_SCENES } from '@/lib/battle-scenes';
import { fmt } from '@/lib/format';
import { SPEAKERS, TOPDOWN_CHAPTERS, chapterById, type TacticalOption, type TopDownChapter } from '@/lib/topdown-chapters';
import { tranCostume } from '@/lib/tran-costumes';
import type { ShopItem } from '@/types/gamification';
import type { IconType } from '@/types/game';
import type { TopDownCompleteResult, TopDownProgress } from '@/types/saga';

const PAPER = '#fbf5e8';
const LINE = '#b48a3e';
const INK = '#231c15';
const SOFT = '#6b5638';
const RED = '#8e1b1b';
const GREEN = '#166534';

const WEAPON_TRAIT: Record<string, string> = {
  'gay-tre': 'Cân bằng', 'kiem-sat': 'Chém nhanh', 'truong-thuong': 'Đâm xa', 'dai-dao': 'Quét rộng',
  'song-chuy': 'Làm choáng', 'cung-no': 'Bắn xa', 'hoa-tien': 'Bắn ba mũi lửa', 'long-tuyen-kiem': 'Rất nhanh',
};
const PARTS: [1 | 2 | 3, string][] = [[1, 'Lần 1 · 1258'], [2, 'Lần 2 · 1285'], [3, 'Lần 3 · 1287–1288']];

type Phase = 'intro' | 'tactic' | 'battle' | 'outro' | 'epilogue' | 'victory' | 'defeat';

export interface TopDownGameScreenProps {
  session: Session;
  nav: SagaNav;
  stageId: number;
  campaignNo: number;
  initialChapterId: number;
  stageCode?: string | null;
  onExit: () => void;
  onStageSummary: () => void;
}

const EMPTY_PROGRESS: TopDownProgress = { cleared: [], stars: {}, scores: {}, handbook: [], rank: { level: 0, name: '', next_name: null, cleared: 0, total: 12 } };

const WEB = Platform.OS === 'web';
/** Bóng đổ của các bảng trên tranh (chỉ bản web có boxShadow) */
const LIFT = WEB ? ({ boxShadow: '0 0 0 3px rgba(43, 26, 12, 0.55), 0 16px 40px rgba(0, 0, 0, 0.45)' } as object) : {};

/** Hộp giữa màn hình; có onClose thì có nút đóng; ribbon: tiêu đề là băng son vắt qua mép trên */
const Panel: React.FC<{ id: string; title: string; max?: number; onClose?: () => void; ribbon?: boolean; children: React.ReactNode }> = ({ id, title, max = 640, onClose, ribbon, children }) => (
  <View testID={id} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20, 12, 6, 0.55)', zIndex: 20 }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 14, paddingTop: ribbon ? 40 : 14 }}>
      <View style={{ width: '100%', maxWidth: max, backgroundColor: PAPER, borderRadius: 20, borderWidth: 3, borderColor: LINE, padding: 18, gap: 14, ...LIFT }}>
        {ribbon ? (
          <View style={{ alignItems: 'center', marginTop: -42 }}>
            <View style={{ backgroundColor: RED, borderRadius: 12, borderWidth: 3, borderColor: '#e0b860', paddingHorizontal: 22, paddingVertical: 7, ...LIFT }}>
              <Txt f="heavy" size={19} color="#fff6df" center>{title}</Txt>
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Txt f="heavy" size={21} color={RED} style={{ flex: 1 }}>{title}</Txt>
            {onClose ? (
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Đóng" testID={`${id}-close`}
                style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#efe2c6' }}>
                <X size={20} color={INK} />
              </Pressable>
            ) : null}
          </View>
        )}
        {children}
      </View>
    </ScrollView>
  </View>
);

/**
 * Nút tròn trên thanh trận; có `text` thì thành nút dài có chữ cạnh biểu tượng (nút Bản đồ trên màn rộng).
 * `memo` (14/12/2026): máu, số giặc đổi thì thanh trận vẽ lại phần máu, không vẽ lại các nút (biểu tượng là hình SVG, vẽ lại tốn).
 */
const BarBtn = React.memo(({ icon: Icon, label, text, onPress, testID }: { icon: IconType; label: string; text?: string; onPress: () => void; testID: string }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}
    style={({ pressed }) => ({ minWidth: 44, height: 44, borderRadius: 22, flexDirection: 'row', gap: 4, paddingLeft: text ? 10 : 0, paddingRight: text ? 14 : 0, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#5a3518' : 'rgba(36, 22, 10, 0.86)', borderWidth: 2, borderColor: '#e0b860' })}>
    <Icon size={20} color="#ffe9b0" />
    {text ? <Txt f="heavy" size={13.5} color="#ffe9b0">{text}</Txt> : null}
  </Pressable>
));

/**
 * Lời thoại hiện dần từng chữ (14/12/2026, người dùng: "nhân vật đọc trò chuyện … nó cứ lag"): chữ chạy nằm trong thành phần riêng, mỗi nhịp 30 ms
 * chỉ vẽ lại đúng dòng chữ này. Trước đây cả màn trận đánh (thanh trên, chân dung, ảnh người được nhắc, khung vẽ trận) vẽ lại theo từng nhịp.
 * `full`: hiện hết ngay (em bấm Tiếp khi chữ còn chạy, hoặc máy bật giảm chuyển động); chạy hết chữ thì gọi `onDone` một lần.
 * Phần chưa hiện vẫn nằm đó (trong suốt) để khung lời thoại không đổi cỡ khi chữ chạy.
 */
const TypeLine = React.memo(({ text, full, size, lineHeight, onDone }: { text: string; full: boolean; size: number; lineHeight: number; onDone: () => void }) => {
  const [shown, setShown] = useState(full ? text.length : 0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const len = text.length;
    if (full) { setShown(len); return undefined; }
    let n = 0;
    const id = setInterval(() => { n = Math.min(len, n + 2); setShown(n); if (n >= len) { clearInterval(id); done.current(); } }, 30);
    return () => clearInterval(id);
  }, [text, full]);
  return (
    <Txt size={size} color={INK} style={{ lineHeight }}>
      {text.slice(0, shown)}
      <Txt size={size} color="transparent">{text.slice(shown)}</Txt>
    </Txt>
  );
});

/** Ba cách làm để chọn: chọn xong hiện đúng / sai và lời giải thích */
const Choices: React.FC<{ options: readonly TacticalOption[]; picked: TacticalOption | null; onPick: (o: TacticalOption) => void; testID: string }> = ({ options, picked, onPick, testID }) => (
  <View style={{ gap: 9 }}>
    {options.map((o) => {
      const on = picked?.id === o.id; const tone = o.best ? GREEN : '#b91c1c';
      return (
        <Pressable key={o.id} testID={`${testID}-${o.id}`} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onPick(o)}
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, minHeight: 52, borderRadius: 14,
            borderWidth: 2, borderColor: on ? tone : '#d8c5a0', backgroundColor: pressed ? '#f5ebd6' : on ? (o.best ? '#e6f6ec' : '#fdecec') : '#fffdf8',
          })}>
          {/* chữ A / B / C trên ô vuông màu đồng như con dấu */}
          <View style={{ width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tone : LINE, borderWidth: 1.5, borderColor: on ? tone : '#8a6a2e' }}>
            {on ? (o.best ? <Check size={16} color="#ffffff" strokeWidth={3} /> : <X size={16} color="#ffffff" strokeWidth={3} />) : <Txt f="heavy" size={14} color="#fffaf0">{o.id.toUpperCase()}</Txt>}
          </View>
          <Txt f="semibold" size={15} color={INK} style={{ flex: 1, lineHeight: 22 }}>{o.text}</Txt>
        </Pressable>
      );
    })}
    {picked ? (
      <View style={{ borderRadius: 12, padding: 12, backgroundColor: picked.best ? '#e5f5eb' : '#fff3e0' }}>
        <Txt size={14.5} color={INK} style={{ lineHeight: 21 }}><Txt f="heavy" size={14.5} color={picked.best ? GREEN : '#9a3412'}>{picked.best ? 'Đúng rồi! ' : 'Chưa đúng, em chọn lại nhé. '}</Txt>{picked.feedback}</Txt>
      </View>
    ) : null}
  </View>
);

/** Ảnh nhỏ của một trận (cắt từ tấm 4 × 3) */
const Thumb: React.FC<{ id: number; w: number }> = ({ id, w }) => {
  const h = Math.round((w * 9) / 16); const i = id - 1;
  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }}>
      <Image source={BATTLE_THUMBS} resizeMode="stretch" style={{ position: 'absolute', width: w * 4, height: h * 3, left: -(i % 4) * w, top: -Math.floor(i / 4) * h }} />
    </View>
  );
};

/** Bảng chuẩn bị vào trận: phần chọn cuộn được, nút Vào trận luôn nằm ở đáy bảng (không phải cuộn mới thấy) */
const ReadySheet: React.FC<{ id: string; title: string; max: number; aside?: React.ReactNode; footer: React.ReactNode; children: React.ReactNode }> = ({ id, title, max, aside, footer, children }) => (
  <View testID={id} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20, 12, 6, 0.55)', zIndex: 20, alignItems: 'center', justifyContent: 'center', padding: 12 }}>
    <View style={{ width: '100%', maxWidth: max, maxHeight: '100%', backgroundColor: PAPER, borderRadius: 20, borderWidth: 3, borderColor: LINE, overflow: 'hidden', ...LIFT }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 6 }}>
        <Txt f="heavy" size={21} color={RED}>{title}</Txt>
        {aside}
      </View>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 16, gap: 16 }}>{children}</ScrollView>
      <View style={{ paddingHorizontal: 18, paddingVertical: 12, borderTopWidth: 1, borderColor: '#e3d2ae', backgroundColor: '#f6edd8' }}>{footer}</View>
    </View>
  </View>
);

/** Một mục trong bảng chuẩn bị: tên mục, lời nhắn ngắn bên cạnh, nút phụ bên phải */
const Section: React.FC<{ title: string; note?: string; right?: React.ReactNode; testID?: string; children: React.ReactNode }> = ({ title, note, right, testID, children }) => (
  <View testID={testID} style={{ gap: 9 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 }}>
      <Txt f="heavy" size={16} color={INK}>{title}</Txt>
      <Txt size={13} color={SOFT} numberOfLines={1} style={{ flex: 1 }}>{note ?? ''}</Txt>
      {right}
    </View>
    {children}
  </View>
);

/** Ô chọn vũ khí / trang phục: ảnh, tên, dòng phụ; đang chọn có dấu tích xanh, chưa có thì khóa kèm giá (bấm vào là hỏi mua ngay, 01/01/2027) */
const GearCard: React.FC<{ item: ShopItem; on: boolean; w: number; art?: ImageSourcePropType; sub: string; onPress: () => void; testID: string }> = ({ item, on, w, art, sub, onPress, testID }) => {
  const big = item.kind === 'outfit';
  return (
    <Pressable onPress={onPress} testID={testID} accessibilityRole="button" accessibilityState={{ selected: on }}
      accessibilityLabel={`${item.name}${item.owned ? '' : item.locked ? `, chưa có, đạt cấp ${item.min_level} thì mua được, ${item.price} vàng` : `, chưa có, ${item.price} vàng, bấm để mua`}${on ? ', đang chọn' : ''}`}
      style={({ pressed }) => ({
        width: w, minHeight: big ? 122 : 100, borderRadius: 14, borderWidth: 2, padding: 6, gap: 2, alignItems: 'center',
        borderColor: on ? GREEN : '#d8c5a0', backgroundColor: on ? '#e6f7ec' : pressed ? '#f5ebd6' : '#fffdf8',
      })}>
      <View style={{ width: big ? 62 : 44, height: big ? 62 : 44, alignItems: 'center', justifyContent: 'center', opacity: item.owned ? 1 : 0.45 }}>
        {art ? <Image source={art} style={{ width: big ? 62 : 44, height: big ? 62 : 44 }} resizeMode="contain" /> : big ? <Shirt size={28} color={RED} /> : <Swords size={26} color={RED} />}
      </View>
      <Txt f="bold" size={12.5} color={INK} center numberOfLines={2} style={{ lineHeight: 16 }}>{item.name}</Txt>
      <Txt f={item.owned ? 'body' : 'bold'} size={11.5} color={item.owned ? SOFT : '#9a3412'} center numberOfLines={2} style={{ lineHeight: 15 }}>{sub}</Txt>
      {on || !item.owned ? (
        <View style={{ position: 'absolute', top: 5, right: 5, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? GREEN : '#efe2c6' }}>
          {on ? <Check size={12} color="#ffffff" strokeWidth={3} /> : <Lock size={11} color={SOFT} />}
        </View>
      ) : null}
    </Pressable>
  );
};

/** Hàng ô chọn: điện thoại vuốt ngang (bảng không dài quá), màn rộng xếp lưới */
const GearRow: React.FC<{ swipe: boolean; testID: string; children: React.ReactNode }> = ({ swipe, testID, children }) => (
  swipe ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} testID={testID} contentContainerStyle={{ gap: 8, paddingRight: 4 }} style={{ marginHorizontal: -2 }}>{children}</ScrollView>
  ) : <View testID={testID} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
);

/** Băng son mở màn: tên trận và ngày, hiện khoảng 2 giây rồi tan; không chặn bấm nên trận vẫn chơi được */
const BattleBanner: React.FC<{ title: string; sub: string; calm: boolean; compact: boolean; onDone: () => void }> = ({ title, sub, calm, compact, onDone }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: calm ? 1 : 340, easing: Easing.out(Easing.back(1.5)), useNativeDriver: false }),
      Animated.delay(1700),
      Animated.timing(v, { toValue: 2, duration: calm ? 1 : 420, easing: Easing.in(Easing.quad), useNativeDriver: false }),
    ]);
    anim.start(({ finished }) => { if (finished) onDone(); });
    return () => anim.stop();
  }, [v, calm, onDone]);
  const opacity = v.interpolate({ inputRange: [0, 1, 2], outputRange: [0, 1, 0] });
  const scale = v.interpolate({ inputRange: [0, 1, 2], outputRange: calm ? [1, 1, 1] : [0.86, 1, 1.04] });
  return (
    <View pointerEvents="none" testID="topdown-battle-banner" style={{ position: 'absolute', left: 12, right: 12, top: compact ? '26%' : '20%', alignItems: 'center', zIndex: 12 }}>
      <Animated.View style={{ opacity, transform: [{ scale }] }}>
        <View style={{ backgroundColor: RED, borderRadius: 18, borderWidth: 3, borderColor: '#e0b860', paddingHorizontal: compact ? 22 : 36, paddingVertical: compact ? 10 : 14, alignItems: 'center', gap: 2, ...LIFT }}>
          <Txt f="heavy" size={12} color="#ffe9b0" style={{ letterSpacing: 3 }}>VÀO TRẬN</Txt>
          <Txt f="serifBold" size={compact ? 28 : 36} color="#fff8ea" center>{title}</Txt>
          <Txt f="semibold" size={compact ? 13 : 14.5} color="#ffe9b0" center>{sub}</Txt>
        </View>
      </Animated.View>
    </View>
  );
};

/** Sao thắng trận bật lên lần lượt (sao giữa to hơn); máy bật giảm chuyển động thì hiện ngay */
const PopStars: React.FC<{ n: number; size: number; calm: boolean }> = ({ n, size, calm }) => {
  const vals = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (calm) { vals.forEach((v) => v.setValue(1)); return undefined; }
    const anim = Animated.stagger(180, vals.map((v) => Animated.spring(v, { toValue: 1, friction: 5, tension: 140, useNativeDriver: false })));
    anim.start();
    return () => anim.stop();
  }, [vals, calm]);
  return (
    <View accessible accessibilityLabel={`${n} trên 3 sao`} style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-end' }}>
      {vals.map((v, i) => (
        <Animated.View key={i} style={{ opacity: v.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }), transform: [{ translateY: i === 1 ? -8 : 0 }, { scale: v }] }}>
          <Star size={i === 1 ? Math.round(size * 1.22) : size} color={i < n ? '#9a6a00' : '#bfae8e'} fill={i < n ? '#ffcc33' : '#efe3c8'} strokeWidth={1.6} />
        </Animated.View>
      ))}
    </View>
  );
};

/** Điểm đếm lên trong chưa tới 1 giây */
const CountUp: React.FC<{ to: number; calm: boolean }> = ({ to, calm }) => {
  const [v, setV] = useState(calm ? to : 0);
  useEffect(() => {
    if (calm) { setV(to); return undefined; }
    let raf = 0; const t0 = Date.now();
    const tick = () => { const p = Math.min(1, (Date.now() - t0) / 900); setV(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, calm]);
  return <Txt f="heavy" size={26} color={INK}>{v.toLocaleString('vi-VN')} điểm</Txt>;
};

export const TopDownGameScreen: React.FC<TopDownGameScreenProps> = ({ session, nav, stageId, initialChapterId, stageCode, onExit, onStageSummary }) => {
  const toast = useToast();
  const { width } = useWindowDimensions();
  const compact = width < 780;

  const [chapterId, setChapterId] = useState(initialChapterId);
  const [runKey, setRunKey] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [line, setLine] = useState(0);
  const [pickedEnd, setPickedEnd] = useState<TacticalOption | null>(null);
  const [progress, setProgress] = useState<TopDownProgress>(EMPTY_PROGRESS);
  const [outcome, setOutcome] = useState<BattleOutcome | null>(null);
  const [saved, setSaved] = useState<TopDownCompleteResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState<'map' | 'book' | 'weapon' | null>(null);
  const [page, setPage] = useState(initialChapterId);
  const [full, setFull] = useState(false);
  const [weapons, setWeapons] = useState<ShopItem[]>([]);
  const [weaponCode, setWeaponCode] = useState<string>(nav.home?.equipment?.weapon?.code ?? 'gay-tre');
  // trang phục thời Trần (14/12/2026): chọn ngay ở bảng chuẩn bị, vị tướng trong trận mặc đúng bộ đó
  const [outfits, setOutfits] = useState<ShopItem[]>([]);
  const [outfitCode, setOutfitCode] = useState<string>(nav.home?.equipment?.outfit?.code ?? 'ao-dan-binh');
  // bộ đang xem chi tiết (bấm cả bộ chưa có cũng xem được ba chi tiết để học)
  const [lookCode, setLookCode] = useState<string | null>(null);
  const [gearLoad, setGearLoad] = useState<'loading' | 'ready' | 'error'>('loading');
  // vàng của em và món đang hỏi mua ngay ở bảng chuẩn bị (01/01/2027: không phải sang Cửa hàng)
  const [gold, setGold] = useState<number | null>(null);
  const [buy, setBuy] = useState<ShopItem | null>(null);
  const [buying, setBuying] = useState(false);
  const [hud, setHud] = useState<{ hp: number; maxHp: number; count: number; target: number; task?: string }>({ hp: 120, maxHp: 120, count: 0, target: 1 });
  const [calm, setCalm] = useState(false);
  const [banner, setBanner] = useState(false);
  // câu thoại đã hiện hết chữ (khóa của câu đó; chữ chạy nằm trong TypeLine)
  const [typedKey, setTypedKey] = useState('');
  // người, voi, thuyền trong tranh còn đang diễn câu thoại này: phải xong mới sang câu sau (bấm Tiếp lúc đó thì tự sang khi xong)
  const [castBusy, setCastBusy] = useState(false);
  const pendingNext = useRef(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setCalm).catch(() => undefined); }, []);
  const hideBanner = useCallback(() => setBanner(false), []);
  // khung tranh báo máu / số việc mỗi khi thanh nút của nó đổi (cả lúc vòng hồi chiêu chạy, 4 lần mỗi giây):
  // chỉ dựng lại màn khi máu hay số việc đổi thật (14/12/2026)
  const onHudTick = useCallback((h: { hp: number; maxHp: number; count: number; target: number; task?: string }) => {
    setHud((p) => (p.hp === h.hp && p.maxHp === h.maxHp && p.count === h.count && p.target === h.target && p.task === h.task ? p : h));
  }, []);

  const chapter: TopDownChapter = useMemo(() => chapterById(chapterId), [chapterId]);
  const scene = BATTLE_SCENES[chapter.id];

  useEffect(() => {
    let live = true;
    saga.topDownProgress(session.token).then((p) => { if (live) setProgress(p); }).catch(() => undefined);
    game.gameShop(session.token).then((sh) => {
      if (!live) return;
      setGold(sh.gold);
      const list = sh.items.filter((it) => it.kind === 'weapon');
      setWeapons(list);
      const now = list.find((it) => it.equipped) ?? list.find((it) => it.owned);
      if (now) setWeaponCode(now.code);
      const wear = sh.items.filter((it) => it.kind === 'outfit');
      setOutfits(wear);
      const worn = wear.find((it) => it.equipped) ?? wear.find((it) => it.owned);
      if (worn) setOutfitCode(worn.code);
      setGearLoad('ready');
    }).catch(() => { if (live) setGearLoad('error'); });
    return () => { live = false; };
  }, [session.token]);

  const pickWeapon = useCallback((w: ShopItem) => {
    if (!w.owned) { if (w.locked) toast(`${w.name}: em đạt cấp ${w.min_level} thì mua được (${w.price} vàng)`); else setBuy(w); return; }
    setWeaponCode(w.code);
    setWeapons((list) => list.map((it) => ({ ...it, equipped: it.id === w.id })));
    game.setAppearance(session.token, { weapon_id: w.id }).then(() => nav.refresh()).catch(() => undefined);
  }, [nav, session.token, toast]);

  const pickOutfit = useCallback((o: ShopItem) => {
    setLookCode(o.code);
    if (!o.owned) { if (o.locked) toast(`${o.name}: em đạt cấp ${o.min_level} thì mua được (${o.price} vàng)`); else setBuy(o); return; }
    setOutfitCode(o.code);
    setOutfits((list) => list.map((it) => ({ ...it, equipped: it.id === o.id })));
    game.setAppearance(session.token, { outfit_id: o.id }).then(() => nav.refresh()).catch(() => undefined);
  }, [nav, session.token, toast]);

  /** Mua ngay món đang hỏi rồi cầm / mặc luôn; máy chủ kiểm tra lại giá, cấp và số vàng */
  const doBuy = useCallback(async () => {
    if (!buy || buying) return;
    const it = buy;
    setBuying(true);
    try {
      const res = await game.buyItem(session.token, it.id);
      setGold(res.gold);
      const mark = (list: ShopItem[]) => list.map((x) => (x.id === it.id ? { ...x, owned: true } : x));
      if (it.kind === 'weapon') setWeapons(mark); else setOutfits(mark);
      setBuy(null);
      if (it.kind === 'weapon') pickWeapon({ ...it, owned: true }); else pickOutfit({ ...it, owned: true });
      toast(`Đã mua ${res.item}! Em còn ${fmt(res.gold)} vàng.`);
      nav.refresh();
    } catch (e) {
      toast(errorMessage(e, 'Chưa mua được món này.'));
    } finally {
      setBuying(false);
    }
  }, [buy, buying, nav, pickOutfit, pickWeapon, session.token, toast]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFull);
    return () => document.removeEventListener('fullscreenchange', onFull);
  }, []);
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) { void document.exitFullscreen().catch(() => undefined); return; }
    const el = document.querySelector('[data-testid="topdown-game-screen"]') ?? document.documentElement;
    void el.requestFullscreen?.().catch(() => undefined);
  }, []);
  // nút trên thanh trận giữ cùng một hàm qua các lần dựng lại (BarBtn đã ghi nhớ)
  const openWeapon = useCallback(() => setOpen('weapon'), []);
  const openMap = useCallback(() => setOpen('map'), []);
  const openBook = useCallback(() => { setPage(chapter.id); setOpen('book'); }, [chapter.id]);

  const startChapter = useCallback((id: number) => {
    setChapterId(id); setPage(id); setRunKey((k) => k + 1);
    setPhase('intro'); setLine(0); setPickedEnd(null); setBuy(null);
    setOutcome(null); setSaved(null); setOpen(null); setBanner(false); setCastBusy(false); pendingNext.current = false;
  }, []);

  const onFinish = useCallback((res: BattleOutcome) => {
    setOutcome(res);
    if (!res.won) { setPhase('defeat'); return; }
    setLine(0); setPhase('outro'); setSaving(true);
    // đúng trận của chặng đang học thì tính luôn là xong bước 3 (Vào trận đánh)
    const ofStage = Boolean(stageCode && chapter.stageCodes.includes(stageCode)) || chapter.id === initialChapterId;
    saga.completeTopDown(session.token, {
      chapter: chapter.id, stars: Math.max(1, Math.min(3, res.stars)), score: res.score,
      ...(ofStage && stageId > 0 ? { stage_id: stageId } : {}),
    }).then((r) => {
      setSaved(r); setProgress(r.progress);
      if (r.completion?.first) nav.setReward({ stageId, completion: r.completion });
      if (r.chapter_xp > 0 || r.battle_xp > 0 || r.stage_synced) nav.refresh();
    }).catch((e) => toast(errorMessage(e, 'Chưa lưu được kết quả lên máy chủ.'))).finally(() => setSaving(false));
  }, [chapter, initialChapterId, nav, session.token, stageCode, stageId, toast]);

  const talk = phase === 'intro' ? chapter.intro : phase === 'outro' ? chapter.outro : [];
  const say = talk[line] ?? null;
  const narrator = say?.who === 'rong-con';
  const afterTalk: Phase = phase === 'intro' ? 'tactic' : chapter.epilogue ? 'epilogue' : 'victory';
  // lời thoại hiện dần từng chữ (TypeLine); bấm Tiếp khi chưa hiện hết thì hiện hết ngay
  const sayKey = say ? `${runKey}-${phase}-${line}` : '';
  const typed = Boolean(say) && (calm || typedKey === sayKey);
  const onTyped = useCallback(() => setTypedKey(sayKey), [sayKey]);
  const next = useCallback(() => {
    if (say && !typed) { setTypedKey(sayKey); return; }
    if (castBusy) { pendingNext.current = true; return; }
    pendingNext.current = false;
    if (line + 1 < talk.length) setLine(line + 1); else setPhase(afterTalk);
  }, [afterTalk, castBusy, line, talk.length, say, typed, sayKey]);
  const nextRef = useRef(next);
  nextRef.current = next;
  // diễn xong rồi mà em đã bấm Tiếp: sang câu sau luôn
  useEffect(() => { if (!castBusy && pendingNext.current) { pendingNext.current = false; nextRef.current(); } }, [castBusy]);
  const waiting = Boolean(say && castBusy && typed);

  // Space / Enter để xem câu tiếp theo
  useEffect(() => {
    if (Platform.OS !== 'web' || !say || open) return undefined;
    const onKey = (ev: KeyboardEvent) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); nextRef.current(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, say]);

  const weaponList = (list: ShopItem[], id: string) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {list.map((w) => {
        const on = weaponCode === w.code; const art = SHOP_ITEM_ART[w.code];
        return (
          <Pressable key={w.id} onPress={() => pickWeapon(w)} accessibilityRole="button" accessibilityState={{ selected: on }} testID={`${id}-${w.code}`}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12,
              borderWidth: 2, borderColor: on ? GREEN : '#d8c5a0', backgroundColor: on ? '#e6f7ec' : '#fffdf8', opacity: w.owned ? (pressed ? 0.85 : 1) : 0.55,
            })}>
            {art ? <Image source={art} style={{ width: 30, height: 30 }} resizeMode="contain" /> : <Swords size={20} color={RED} />}
            <View>
              <Txt f="bold" size={13.5} color={INK}>{w.name}</Txt>
              <Txt size={12} color={w.owned ? SOFT : '#9a3412'}>{w.owned ? WEAPON_TRAIT[w.code] ?? '' : `${w.price} vàng · bấm để mua`}</Txt>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  const note = chapterById(page).handbook;
  const xp = (saved?.chapter_xp ?? 0) + (saved?.battle_xp ?? 0);
  const cardW = compact ? Math.floor((Math.min(width, 900) - 100) / 2) : 163;
  // bảng chuẩn bị vào trận: tranh trận trải ngang đầu bảng; màn rộng hai cột (vũ khí | trang phục), hẹp một cột; điện thoại vuốt ngang các ô
  const wide = width >= 900;
  const swipe = width < 600;
  const readyMax = wide ? 1060 : 640;
  const readyInner = Math.min(width - 24, readyMax) - 6 - 36; // trừ viền 3 + 3 và đệm 18 + 18
  const gearW = wide ? Math.floor((readyInner - 20) / 2) : readyInner;
  const weaponW = swipe ? 104 : Math.floor((gearW - 8 * 3) / 4);
  const outfitW = swipe ? 100 : Math.floor((gearW - 8 * (wide ? 3 : 4)) / (wide ? 4 : 5));
  // dải tranh ở đầu bảng: rộng hết bảng
  const thumbW = Math.max(200, readyInner);
  const headH = wide ? 112 : compact ? 96 : 120;
  const weaponNow = weapons.find((w) => w.code === weaponCode);
  const outfitNow = outfits.find((o) => o.code === outfitCode);
  const look = outfits.find((o) => o.code === (lookCode ?? outfitCode));
  const lookInfo = tranCostume(look?.code);
  // số vàng của em ở đầu bảng chuẩn bị (01/01/2027, người dùng: "có thể mua ở đây luôn và hiện vàng cho người dùng biết luôn")
  const goldPill = (
    <View testID="ready-gold" accessible accessibilityLabel={gold === null ? 'Đang tải số vàng' : `Em đang có ${fmt(gold)} vàng`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 34, borderRadius: 999, backgroundColor: '#fff3cf', borderWidth: 1, borderColor: '#e6c677' }}>
      <Coins size={17} color="#9a6a05" />
      <Txt f="heavy" size={14.5} color="#7a4d00">{gold === null ? '…' : `${fmt(gold)} vàng`}</Txt>
    </View>
  );
  const short = buy && gold !== null ? Math.max(0, buy.price - gold) : 0;
  const buyNote = buy ? (buy.kind === 'weapon' ? WEAPON_TRAIT[buy.code] : tranCostume(buy.code)?.who) : null;
  const launch = () => { setPhase('battle'); setBanner(true); };
  // ngày trận, thêm địa danh khi khác tên trận (tránh "Bình Lệ Nguyên · … · Bình Lệ Nguyên")
  const when = chapter.handbook.place && chapter.handbook.place !== chapter.shortTitle ? `${chapter.handbook.dateLabel} · ${chapter.handbook.place}` : chapter.handbook.dateLabel;
  // dải tranh của trận, tên trận và ngày trên nền tối dần, ở đầu bảng chuẩn bị
  const tacticBanner = (
    <View testID="tactic-banner" style={{ height: headH, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: LINE, backgroundColor: '#2a1c10' }}>
      <View style={{ position: 'absolute', left: 0, top: -Math.max(0, Math.round((thumbW * 9) / 16 - headH) / 2) }}><Thumb id={chapter.id} w={thumbW} /></View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 12, paddingTop: 18, paddingBottom: 8, ...(WEB ? { backgroundImage: 'linear-gradient(180deg, rgba(20, 10, 4, 0) 0%, rgba(20, 10, 4, 0.82) 100%)' } as object : { backgroundColor: 'rgba(20, 10, 4, 0.6)' }) }}>
        <Txt f="serifBold" size={compact ? 20 : 23} color="#fff8ea">{chapter.shortTitle}</Txt>
        <Txt f="semibold" size={12.5} color="#ffe9b0">{when}</Txt>
      </View>
    </View>
  );
  const gearNote = gearLoad === 'loading' ? 'Đang tải…' : gearLoad === 'error' ? 'Chưa tải được, em vẫn vào trận được' : undefined;

  return (
    <View testID="topdown-game-screen"
      style={Platform.OS === 'web' ? ({ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 90, backgroundColor: '#1d2a1c' } as object) : { flex: 1, backgroundColor: '#1d2a1c' }}>
      <TopDownCanvas key={`${chapter.id}-${runKey}`} chapter={chapter} paused={phase !== 'battle' || open !== null} weaponCode={weaponCode} outfitCode={outfitCode}
        cue={phase === 'intro' || phase === 'outro' ? `${phase}-${line}` : phase === 'tactic' || phase === 'battle' ? phase : null} onCastBusy={setCastBusy} onFinish={onFinish} onHudTick={onHudTick} />

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 10, right: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {/* 12/12/2026 (người dùng: "trong trận đánh quá trời chỗ quay lại"): một nút quay lại duy nhất – về bản đồ Hành trình; "Bước 3/4" chỉ là chữ trong ô tên trận */}
        <BarBtn icon={ChevronLeft} label="Về bản đồ Hành trình" text={compact ? undefined : 'Bản đồ'} onPress={onExit} testID="topdown-exit" />
        <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', gap: 9, height: 44, paddingLeft: phase === 'battle' ? 8 : 14, paddingRight: 14, borderRadius: 22, backgroundColor: 'rgba(36, 22, 10, 0.88)', borderWidth: 2, borderColor: '#e0b860', flexShrink: 1, ...(WEB ? { boxShadow: '0 4px 12px rgba(0, 0, 0, 0.35)' } as object : {}) }}>
          {phase === 'battle' ? (
            <>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#b3261e', borderWidth: 1.5, borderColor: '#ffd3c9' }}>
                <Heart size={13} color="#ffffff" fill="#ffffff" />
              </View>
              <View accessibilityLabel={`Máu ${hud.hp} trên ${hud.maxHp}`} style={{ width: compact ? 60 : 108, height: 12, borderRadius: 6, backgroundColor: '#3a2418', borderWidth: 1, borderColor: 'rgba(255, 233, 176, 0.35)', overflow: 'hidden' }}>
                <View style={{
                  width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%`, height: '100%', borderRadius: 6,
                  backgroundColor: hud.hp / Math.max(1, hud.maxHp) > 0.35 ? '#4fc16b' : '#ff6b5e',
                  ...(WEB ? { backgroundImage: hud.hp / Math.max(1, hud.maxHp) > 0.35 ? 'linear-gradient(180deg, #9ae8a4 0%, #3fae5a 55%, #23803c 100%)' : 'linear-gradient(180deg, #ffa293 0%, #e2483a 60%, #b3261e 100%)' } as object : {}),
                }} />
              </View>
              <View style={{ backgroundColor: '#ffe9b0', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1 }}>
                <Txt f="heavy" size={14} color="#3b2410">{hud.count}/{hud.target}</Txt>
              </View>
              {/* việc làm lần lượt theo lịch sử: thanh trên ghi việc đang mở thay cho mục tiêu chung của trận */}
              {!compact ? <Txt f="semibold" size={14} color="#fff6df" numberOfLines={1} style={{ flexShrink: 1 }} testID="topdown-goal">{hud.task ? `Việc tiếp theo: ${hud.task}` : scene.goal}</Txt> : null}
            </>
          ) : compact ? (
            // màn hẹp: hai dòng để tên trận không bị cắt ("Bước 3/4 · Bình Lệ Nguy…" trên điện thoại 390 px)
            <View style={{ flexShrink: 1 }} accessible accessibilityLabel={`Bước 3 trên 4, Vào trận đánh: ${chapter.shortTitle}`} testID="topdown-step">
              <Txt f="semibold" size={12} color="#ffe9b0" numberOfLines={1}>Bước 3/4</Txt>
              <Txt f="bold" size={13.5} color="#fff6df" numberOfLines={1}>{chapter.shortTitle}</Txt>
            </View>
          ) : <Txt f="bold" size={14.5} color="#fff6df" numberOfLines={1} accessibilityLabel={`Bước 3 trên 4, Vào trận đánh: ${chapter.shortTitle}`} testID="topdown-step">Bước 3/4 · {chapter.shortTitle}</Txt>}
        </View>
        <View pointerEvents="none" style={{ flex: 1 }} />
        <BarBtn icon={Swords} label="Chọn vũ khí" onPress={openWeapon} testID="topdown-weapon-btn" />
        <BarBtn icon={MapIcon} label="Chọn trận khác" onPress={openMap} testID="topdown-open-map" />
        {!compact ? <BarBtn icon={BookOpen} label="Sổ tay lịch sử" onPress={openBook} testID="topdown-open-book" /> : null}
        {!compact && Platform.OS === 'web' ? <BarBtn icon={full ? Minimize2 : Maximize2} label={full ? 'Thu nhỏ' : 'Toàn màn hình'} onPress={toggleFull} testID="topdown-fullscreen-btn" /> : null}
      </View>

      {phase === 'battle' && banner ? (
        <BattleBanner key={runKey} title={chapter.shortTitle} sub={when} calm={calm} compact={compact} onDone={hideBanner} />
      ) : null}

      {say ? (
        <View testID={`vn-${phase}`} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: compact ? 10 : 22, zIndex: 10 }}>
          {/* giấy viền đôi: viền vàng đậm ngoài, chỉ mảnh trong; chân dung trong khung tròn, tên người nói trên nhãn son */}
          <View style={{ width: '100%', maxWidth: 820, alignSelf: 'center', backgroundColor: PAPER, borderRadius: 20, borderWidth: 3, borderColor: LINE, padding: 4, ...LIFT }}>
            <View style={{ borderRadius: 15, borderWidth: 1, borderColor: '#dcc48f', padding: compact ? 11 : 15, gap: 10 }}>
              {/* Rồng Con là người kể (bên phải, nhãn xanh), nhân vật lịch sử nói bên trái (nhãn son) */}
              <View style={{ flexDirection: narrator ? 'row-reverse' : 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ borderRadius: 999, borderWidth: 3, borderColor: narrator ? '#4f8a5b' : LINE, padding: 2, backgroundColor: narrator ? '#e7f3e2' : '#f3e6c8' }}>
                  <View style={{ width: compact ? 60 : 84, height: compact ? 60 : 84, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                    {narrator
                      ? <Image source={AVATAR_ART['rong-con-vui']} style={{ width: compact ? 56 : 78, height: compact ? 56 : 78 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
                      : <Portrait code={say.who} size={compact ? 60 : 84} round />}
                  </View>
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  {/* người nói + ảnh chibi của người được nhắc trong câu (13/12/2026) */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                    <View style={{ alignSelf: 'flex-start', backgroundColor: narrator ? '#2f6b45' : RED, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3 }}>
                      <Txt f="heavy" size={14.5} color="#fff6df">{SPEAKERS[say.who]}</Txt>
                    </View>
                    <CastChips text={say.text} skip={say.who} size={compact ? 26 : 30} max={compact ? 2 : 3} campaignNo={chapter.campaignNo} testID="vn-cast" />
                  </View>
                  <TypeLine key={sayKey} text={say.text} full={typed} size={compact ? 15 : 16} lineHeight={compact ? 23 : 25} onDone={onTyped} />
                </View>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
                <Btn title="Bỏ qua" tone="ghost" onPress={() => setPhase(afterTalk)} testID="vn-skip-btn" />
                <Btn title={waiting ? 'Đang diễn…' : 'Tiếp'} iconRight={waiting ? Hourglass : ChevronRight} onPress={next} tone={waiting ? 'giay' : 'son'} hint={waiting ? 'Chờ nhân vật diễn xong rồi sang câu sau' : undefined} testID="vn-next-btn" />
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {phase === 'tactic' ? (
        // 14/12/2026 (người dùng: "chỗ vào trận cho tôi chỗ nào chọn vũ khí … vũ khí chỉ chọn thôi, không cần trả lời câu hỏi rồi mới cho chạy"):
        // luôn có đủ vũ khí và trang phục thời Trần, nút Vào trận luôn bấm được.
        // 01/01/2027 ("bỏ câu hỏi trắc nghiệm đi, chỉ để chọn vũ khí để bắt đầu vào trận thui và có thể mua ở đây luôn và hiện vàng cho người dùng biết"):
        // bỏ phần chọn kế; số vàng ở đầu bảng; món chưa có bấm vào là mua ngay tại đây (không còn nút hay lời nhắc sang trang Cửa hàng)
        <ReadySheet id="topdown-tactic-modal" title="Chuẩn bị vào trận" max={readyMax} aside={goldPill}
          footer={(
            <View style={{ flexDirection: swipe ? 'column' : 'row', alignItems: swipe ? 'stretch' : 'center', gap: 10 }}>
              <View testID="battle-loadout" style={{ flex: swipe ? undefined : 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4 }}>
                {[weaponNow, outfitNow].map((it) => (it ? (
                  <View key={it.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {SHOP_ITEM_ART[it.code] ? <Image source={SHOP_ITEM_ART[it.code]} style={{ width: 28, height: 28 }} resizeMode="contain" /> : null}
                    <Txt f="bold" size={13.5} color={INK}>{it.name}</Txt>
                  </View>
                ) : null))}
              </View>
              <Btn title="Vào trận" icon={Swords} size="lg" full={swipe} onPress={launch} testID="tactic-launch-battle" />
            </View>
          )}>
          {tacticBanner}
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 20 : 16, alignItems: 'flex-start' }}>
            <View style={{ width: gearW }}>
              <Section title="Vũ khí" note={gearNote ?? (weaponNow ? `Đang cầm: ${weaponNow.name}${WEAPON_TRAIT[weaponNow.code] ? ` · ${WEAPON_TRAIT[weaponNow.code]}` : ''}` : undefined)} testID="battle-weapon-picker">
                <GearRow swipe={swipe} testID="battle-weapon-list">
                  {weapons.map((w) => (
                    <GearCard key={w.id} item={w} on={weaponCode === w.code} w={weaponW} art={SHOP_ITEM_ART[w.code]}
                      sub={w.owned ? WEAPON_TRAIT[w.code] ?? 'Đã có' : w.locked ? `Cấp ${w.min_level} · ${w.price} vàng` : `${w.price} vàng`} onPress={() => pickWeapon(w)} testID={`battle-weapon-${w.code}`} />
                  ))}
                </GearRow>
              </Section>
            </View>
            <View style={{ width: gearW }}>
              <Section title="Trang phục thời Trần" note={gearNote ?? (outfitNow ? `Đang mặc: ${outfitNow.name}` : undefined)} testID="battle-outfit-picker">
                <GearRow swipe={swipe} testID="battle-outfit-list">
                  {outfits.map((o) => (
                    <GearCard key={o.id} item={o} on={outfitCode === o.code} w={outfitW} art={SHOP_ITEM_ART[o.code]}
                      sub={o.owned ? tranCostume(o.code)?.who ?? 'Đã có' : o.locked ? `Cấp ${o.min_level} · ${o.price} vàng` : `${o.price} vàng`} onPress={() => pickOutfit(o)} testID={`battle-outfit-${o.code}`} />
                  ))}
                </GearRow>
                {look && lookInfo ? (
                  // ba chi tiết đánh số để nhận ra bộ trang phục, như cách trưng bày trang phục thời Trần mà em đang học theo
                  <View testID="battle-outfit-info" style={{ borderRadius: 14, borderWidth: 1, borderColor: '#dcc48f', backgroundColor: '#fbf3df', padding: 10, gap: 8 }}>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 }}>
                      <Txt f="heavy" size={14.5} color={INK}>{look.name}</Txt>
                      <Txt size={12.5} color={SOFT}>{lookInfo.basis}</Txt>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {lookInfo.details.map((d, i) => (
                        <View key={d} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 4, paddingRight: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: '#fffdf8', borderWidth: 1, borderColor: '#e3cf9f' }}>
                          <View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: RED }}>
                            <Txt f="heavy" size={11} color="#fff6df">{i + 1}</Txt>
                          </View>
                          <Txt f="semibold" size={12.5} color={INK}>{d}</Txt>
                        </View>
                      ))}
                    </View>
                    {look.description ? <Txt size={13} color={SOFT} style={{ lineHeight: 19 }}>{look.description}</Txt> : null}
                  </View>
                ) : null}
              </Section>
            </View>
          </View>
        </ReadySheet>
      ) : null}

      {phase === 'epilogue' && chapter.epilogue ? (
        <Panel id="topdown-epilogue-modal" title="Sau trận đánh">
          <Txt size={15} color={INK} style={{ lineHeight: 22 }}>{chapter.epilogue.context}</Txt>
          <Txt f="bold" size={15.5} color={INK} style={{ lineHeight: 23 }}>{chapter.epilogue.prompt}</Txt>
          <Choices options={chapter.epilogue.options} picked={pickedEnd} onPick={setPickedEnd} testID="epilogue-opt" />
          <Btn title="Tiếp" iconRight={ChevronRight} full disabled={!pickedEnd} onPress={() => setPhase('victory')} testID="epilogue-finish-btn" />
        </Panel>
      ) : null}

      {phase === 'victory' && outcome ? (
        <Panel id="topdown-victory-modal" title={`Thắng trận ${chapter.shortTitle}!`} max={480} ribbon>
          <View style={{ alignItems: 'center', gap: 8 }}>
            {/* tia sáng vàng sau ba ngôi sao (bản web) */}
            <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 8 }}>
              {WEB ? (
                <View pointerEvents="none" style={{
                  position: 'absolute', width: 230, height: 230, borderRadius: 115,
                  ...({ backgroundImage: 'repeating-conic-gradient(rgba(224, 176, 80, 0.34) 0deg 9deg, rgba(224, 176, 80, 0) 9deg 22deg)', WebkitMaskImage: 'radial-gradient(circle, #000 28%, transparent 68%)', maskImage: 'radial-gradient(circle, #000 28%, transparent 68%)' } as object),
                }} />
              ) : null}
              <PopStars n={outcome.stars} size={42} calm={calm} />
            </View>
            <CountUp to={outcome.score} calm={calm} />
            {xp > 0 ? <Txt f="bold" size={16} color={GREEN}>+{xp} kinh nghiệm</Txt> : null}
          </View>
          {saving || saved?.stage_synced ? (
            <Btn title="Xem kết quả" iconRight={ChevronRight} full loading={saving} onPress={onStageSummary} testID="topdown-to-summary" />
          ) : (
            <Btn title={chapter.id < 12 ? 'Trận tiếp theo' : 'Về bản đồ'} iconRight={ChevronRight} full onPress={() => (chapter.id < 12 ? startChapter(chapter.id + 1) : onExit())} testID="topdown-next-chapter" />
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            <Btn title="Đánh lại" icon={RotateCcw} tone="giay" onPress={() => startChapter(chapter.id)} />
            <Btn title="Sổ tay" icon={BookOpen} tone="giay" onPress={() => { setPage(chapter.id); setOpen('book'); }} />
          </View>
        </Panel>
      ) : null}

      {phase === 'defeat' ? (
        <Panel id="topdown-defeat-modal" title="Chưa thắng rồi!" max={480}>
          <Txt size={15.5} color={INK} style={{ lineHeight: 23 }}>{outcome?.failReason ?? 'Em thử lại nhé!'}</Txt>
          {outcome?.mistakes?.map((m) => <Txt key={m} size={14.5} color="#7f1d1d">• {m}</Txt>)}
          <Btn title="Đánh lại" icon={RotateCcw} full onPress={() => startChapter(chapter.id)} testID="topdown-retry-btn" />
          <Btn title="Về bản đồ" tone="giay" full onPress={onExit} />
        </Panel>
      ) : null}

      {open === 'weapon' ? (
        <Panel id="topdown-weapon-modal" title="Chọn vũ khí" onClose={() => setOpen(null)}>
          <View style={{ alignSelf: 'flex-start' }}>{goldPill}</View>
          {weaponList(weapons, 'hud-weapon')}
        </Panel>
      ) : null}

      {buy ? (
        // hỏi mua ngay tại bảng chuẩn bị / bảng chọn vũ khí (01/01/2027): giá, số vàng em có, thiếu bao nhiêu
        <View testID="ready-buy" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20, 12, 6, 0.55)', zIndex: 40, alignItems: 'center', justifyContent: 'center', padding: 14 }}>
          <View accessibilityRole="alert" style={{ width: '100%', maxWidth: 400, backgroundColor: PAPER, borderRadius: 20, borderWidth: 3, borderColor: LINE, padding: 18, gap: 10, alignItems: 'center', ...LIFT }}>
            {SHOP_ITEM_ART[buy.code] ? <Image source={SHOP_ITEM_ART[buy.code]} style={{ width: 84, height: 84 }} resizeMode="contain" /> : buy.kind === 'outfit' ? <Shirt size={40} color={RED} /> : <Swords size={40} color={RED} />}
            <Txt f="heavy" size={19} color={INK} center>Mua {buy.name}?</Txt>
            {buyNote ? <Txt size={14} color={SOFT} center>{buyNote}</Txt> : null}
            <View testID="ready-buy-price" style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
              <Coins size={16} color="#9a6a05" />
              <Txt f="bold" size={15} color={INK}>{fmt(buy.price)} vàng</Txt>
              <Txt size={14} color={SOFT}>· em đang có {gold === null ? '…' : fmt(gold)} vàng</Txt>
            </View>
            {short > 0 ? (
              <Txt testID="ready-buy-short" size={14} color="#9a3412" center style={{ lineHeight: 20 }}>Em còn thiếu {fmt(short)} vàng. Học xong chặng mới, làm nhiệm vụ, mở hòm báu hay thắng Thách đấu để có thêm vàng.</Txt>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 4 }}>
              <View style={{ flex: 1 }}><Btn title="Để sau" tone="giay" full onPress={() => setBuy(null)} disabled={buying} testID="ready-buy-cancel" /></View>
              <View style={{ flex: 1 }}><Btn title={buy.kind === 'weapon' ? 'Mua và cầm' : 'Mua và mặc'} icon={Coins} full onPress={() => { void doBuy(); }} loading={buying} disabled={short > 0 || gold === null} testID="ready-buy-confirm" /></View>
            </View>
          </View>
        </View>
      ) : null}

      {open === 'map' ? (
        <Panel id="topdown-campaign-map" title="Chọn trận" max={920} onClose={() => setOpen(null)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <Txt f="bold" size={15} color={SOFT} testID="topdown-rank-pill">Đã thắng {progress.cleared.length}/12 trận{progress.rank.name ? ` · ${progress.rank.name}` : ''}</Txt>
            <Btn title="Sổ tay" icon={BookOpen} tone="giay" size="sm" onPress={() => { setPage(chapter.id); setOpen('book'); }} />
          </View>
          {PARTS.map(([no, name]) => (
            <View key={no} style={{ gap: 8 }}>
              <Txt f="heavy" size={16} color={RED}>{name}</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {TOPDOWN_CHAPTERS.filter((k) => k.campaignNo === no).map((k) => (
                  <Pressable key={k.id} testID={`map-chapter-${k.id}`} accessibilityRole="button" accessibilityLabel={`Trận ${k.shortTitle}`} onPress={() => startChapter(k.id)}
                    style={({ pressed }) => ({ width: cardW + 4, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: k.id === chapter.id ? RED : '#d8c5a0', backgroundColor: '#fffdf8', opacity: pressed ? 0.85 : 1 })}>
                    <Thumb id={k.id} w={cardW} />
                    <View style={{ padding: 8, gap: 3 }}>
                      <Txt f="bold" size={13.5} color={INK} numberOfLines={2}>{k.shortTitle}</Txt>
                      <StarRow n={progress.stars[String(k.id)] ?? 0} size={14} />
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </Panel>
      ) : null}

      {open === 'book' ? (
        <Panel id="topdown-handbook-modal" title="Sổ tay lịch sử" max={760} onClose={() => setOpen(null)}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {TOPDOWN_CHAPTERS.map((k) => {
              const got = progress.handbook.includes(k.id); const on = page === k.id;
              return (
                <Pressable key={k.id} testID={`handbook-tab-${k.id}`} accessibilityRole="button" accessibilityLabel={`Trang ${k.id}${got ? '' : ', chưa mở'}`} accessibilityState={{ selected: on }} onPress={() => setPage(k.id)}
                  style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? RED : '#d8c5a0', backgroundColor: on ? RED : got ? '#e6f6ec' : '#efe6d4' }}>
                  {got ? <Txt f="heavy" size={15} color={on ? '#ffffff' : GREEN}>{k.id}</Txt> : <Lock size={15} color={on ? '#ffffff' : SOFT} />}
                </Pressable>
              );
            })}
          </View>
          {progress.handbook.includes(page) ? (
            <View style={{ gap: 10 }}>
              <View>
                <Txt f="heavy" size={18} color={INK}>{note.title}</Txt>
                <Txt size={14} color={SOFT}>{note.dateLabel} · {note.place}</Txt>
              </View>
              <Txt size={15.5} color={INK} style={{ lineHeight: 24 }}>{note.summary}</Txt>
              {note.keyFacts.map((fact) => <Txt key={fact} size={15} color={INK} style={{ lineHeight: 22 }}>• {fact}</Txt>)}
              <Txt f="semibold" size={15} color="#5c3317" style={{ lineHeight: 22 }}>“{note.quote}” – {note.quoteBy}</Txt>
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 14 }}>
              <Lock size={30} color={SOFT} />
              <Txt f="bold" size={15.5} color={INK} center>Thắng trận {chapterById(page).shortTitle} để mở trang này</Txt>
              <Btn title="Vào trận" icon={Swords} onPress={() => startChapter(page)} />
            </View>
          )}
        </Panel>
      ) : null}
    </View>
  );
};
