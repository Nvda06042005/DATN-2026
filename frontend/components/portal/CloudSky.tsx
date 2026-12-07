/**
 * Nền "tầng mây" đứng yên sau mọi trang học sinh (07/12/2026, thay tranh sân đình): bầu trời, năm tầng mây, Hoàng thành Thăng Long trên mây bên phải, thuyền rồng bên trái.
 *  - Năm tầng mây = năm bậc danh hiệu: thuyền rồng đậu ở tầng của em, bầu trời đổi màu theo bậc (`SKIES`).
 *  - Mây trôi chậm, tầng gần trôi nhanh hơn; cuộn trang thì các tầng nâng lên khác nhau. Chỉ máy tính có card đồ họa mới có chuyển động (`useAlive`);
 *    điện thoại, máy phải vẽ bằng CPU và em nào bật "Giảm chuyển động" thì nền đứng yên, gộp thành một lớp ảnh nên không làm chậm trang.
 *  - `CloudGate`: mây che kín rồi mở sang hai bên khi em vào trang; em vừa lên bậc thì mây khép lại, mở ra bầu trời mới. `CloudEdge`: viền mây trên chân trang.
 * Tất cả chỉ để trang trí: không nhận bấm, trình đọc màn hình bỏ qua. Hình mây sinh ở lib/cloud-sky.ts.
 */
import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, Platform, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ViewInstance, type ViewStyle } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { HALL_ART } from '@/components/portal/HallMedia';
import { WORKSPACE_BG } from '@/components/portal/StudentPackMedia';
import { useReduceMotion } from '@/hooks/use-motion';
import { SKIES, TIERS, TIER_SPEED, TIER_TOP, cssUrl, inkOf, islandSvg, liftAt, saveGpu, saveSky, savedGpu, savedSky, tierSvg, type CloudInk } from '@/lib/cloud-sky';

const WEB = Platform.OS === 'web';
/** Trang trí: trình đọc màn hình bỏ qua */
const HIDDEN = WEB ? ({ 'aria-hidden': true } as object) : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
const css = (style: object): ViewStyle => style as ViewStyle;
const dom = (el: ViewInstance | null | undefined): HTMLElement | null => (WEB && el ? (el as unknown as HTMLElement) : null);
/** Cỡ mây theo bề ngang màn hình */
const scaleOf = (width: number): number => (width < 760 ? 0.5 : width < 1240 ? 0.66 : width < 1700 ? 0.8 : width < 2300 ? 1 : 1.2);
/** Thanh cuộn của trình duyệt và lề trong của `SagaPage`: để biết chỗ trống thật ở hai bên nội dung */
const BAR = 15, PAGE_PAD = 26;

// ---------------------------------------------------------------------- trang cuộn ↔ nền mây
interface SkyBus { max: number; y: number; on: { move: (y: number) => void; room: (max: number) => void } | null }
/** `level`: bầu trời đang hiện; `peek`: xem trước bầu trời của một bậc (Hồ sơ), vài giây sau tự về bầu trời của em; `rise` tăng khi em vừa lên bậc */
export interface SkyLink { level: number; peek: (level: number) => void; rise: number; bus: SkyBus }
export const SkyContext = createContext<SkyLink | null>(null);

/** Trang cuộn gọi hook này: báo bề rộng nội dung cho nền mây và nhận thuộc tính cuộn (nền tự dời tầng mây, trang không vẽ lại) */
export function useSkyPage(max: number) {
  const bus = useContext(SkyContext)?.bus;
  useEffect(() => { if (bus) { bus.max = max; bus.y = 0; bus.on?.room(max); bus.on?.move(0); } }, [bus, max]);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => { if (bus) { bus.y = e.nativeEvent.contentOffset.y; bus.on?.move(bus.y); } }, [bus]);
  return WEB && bus ? { onScroll, scrollEventThrottle: 16 } : null;
}

/** Bầu trời của em theo bậc danh hiệu (`rank` = null khi chưa có tiến độ từ máy chủ: dùng bậc đã nhớ trên máy) */
export function useSkyLink(user: number, rank: number | null): SkyLink {
  const [mine, setMine] = useState(() => rank ?? savedSky(user) ?? 0);
  const [look, setLook] = useState<number | null>(null);
  const [rise, setRise] = useState(0);
  const bus = useRef<SkyBus>({ max: 1120, y: 0, on: null }).current;
  useEffect(() => {
    if (rank === null) return;
    const before = savedSky(user);
    if (before !== rank) saveSky(user, rank);
    if (before !== null && rank > before) setRise((n) => n + 1); // lần đầu dùng máy này thì chưa có gì để so
    setMine(rank);
  }, [rank, user]);
  useEffect(() => {
    if (look === null) return undefined;
    const t = setTimeout(() => setLook(null), 6000);
    return () => clearTimeout(t);
  }, [look]);
  const level = Math.max(0, Math.min(SKIES.length - 1, look ?? mine));
  return useMemo(() => ({ level, peek: setLook, rise, bus }), [level, rise, bus]);
}

// ---------------------------------------------------------------------- bầu trời
/** Máy có card đồ họa không; null là chưa dò bao giờ. Mỗi lần tải trang dò lại một lần, khi trang đã hiện xong */
let gpu = savedGpu();
let probed = false;
/** Máy phải vẽ bằng CPU (máy trường cũ, điều khiển từ xa) mà cho mây trôi thì cả trang giật: đo được 24 khung hình mỗi giây thay vì 144 */
function probeGpu(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|software|basic render|warp/i.test(name);
  } catch { return false; }
}
/** Nền có được chuyển động không */
function useAlive(): boolean {
  const { width } = useWindowDimensions();
  const want = !useReduceMotion() && width >= 760;
  const [ok, setOk] = useState(gpu === true);
  useEffect(() => {
    if (!want || probed) return undefined;
    const t = setTimeout(() => { probed = true; gpu = probeGpu(); saveGpu(gpu); setOk(gpu); }, 2500);
    return () => clearTimeout(t);
  }, [want]);
  return want && ok;
}

/** Một nhịp chuyển động (ms). Mọi thứ đổi vị trí cùng nhịp, 20 lần mỗi giây: mây trôi chậm nên mắt vẫn thấy liền, mà màn hình không phải vẽ lại 60 – 144 lần mỗi giây */
const TICK = 50;
/** Mốc bắt đầu chung: mỗi lần chuyển mục là một màn mới, mây vẫn trôi tiếp từ chỗ cũ chứ không giật về đầu */
let epoch: CSSNumberish | null = null;
/** Chuyển động lặp chạy trên bộ phối ảnh của trình duyệt; hai mốc thì đi đều, nhiều mốc thì lần lượt từng mốc */
function useLoop(frames: Keyframe[] | null, ms: number, swing = false) {
  const ref = useRef<ViewInstance | null>(null);
  const key = frames ? JSON.stringify(frames) : '';
  useEffect(() => {
    const el = dom(ref.current);
    if (!key || !el?.animate) return undefined;
    const list = JSON.parse(key) as Keyframe[], ticks = Math.round(ms / TICK);
    const run = el.animate(list, { duration: ticks * TICK, iterations: Infinity, direction: swing ? 'alternate' : 'normal', easing: list.length > 2 ? 'linear' : `steps(${ticks}, end)` });
    epoch ??= document.timeline?.currentTime ?? null; // Chrome trước bản 84 chưa có document.timeline: mây vẫn trôi, chỉ không nối tiếp khi chuyển mục
    if (epoch !== null) run.startTime = epoch;
    return () => run.cancel();
  }, [key, ms, swing]);
  return ref;
}
/** Thuyền nhấp nhô: 48 mốc theo hình sin, mỗi mốc giữ 3 nhịp */
const BOB: Keyframe[] = Array.from({ length: 49 }, (_, i) => { const t = Math.sin((i / 24) * Math.PI); return { transform: `translate3d(0, ${(-2.5 * t).toFixed(2)}px, 0) rotate(${(0.7 * t).toFixed(3)}deg)`, easing: 'steps(1, end)' }; });
const BOB_MS = 48 * 3 * TICK;
/** Trôi ngang `x` px, bắt đầu từ đúng chỗ đang đứng */
const glide = (x: number): Keyframe[] => [0, x].map((to) => ({ transform: `translate3d(${to}px, 0, 0)` }));

interface Art { W: number; H: number; url: string }
const isle = (radii: readonly number[], ink: CloudInk, lineW: number, edgeW: number): Art => { const { W, H, svg } = islandSvg(radii, ink, lineW, edgeW); return { W, H, url: cssUrl(svg) }; };
/** Đám mây rời theo bề ngang cho trước */
const Island = ({ art, width, style }: { art: Art; width: number; style?: ViewStyle }) => (
  <View style={[{ position: 'absolute', width, height: (width * art.H) / art.W }, css({ backgroundImage: art.url, backgroundSize: '100% 100%' }), style]} />
);
/** Một tầng mây: dải vòm mây trôi ngang và phần thân mây phía dưới; `children` nổi trên tầng này, sau tầng kế tiếp */
const Tier = ({ i, url, color, k, alive, hold, children }: { i: number; url: string; color: string; k: number; alive: boolean; hold: (el: ViewInstance | null) => void; children?: ReactNode }) => {
  const { W, H, base } = TIERS[i], w = W * k, h = H * k;
  const strip = useLoop(alive ? glide(-w) : null, (W / TIER_SPEED[i]) * 1000);
  return (
    <View ref={hold} style={[{ position: 'absolute', left: 0, right: 0, bottom: -160, top: `${TIER_TOP[i] * 100}%`, marginTop: -base * 0.72 * k }, alive ? css({ transition: 'transform 0.3s ease-out' }) : null]}>
      <View ref={strip} style={[{ position: 'absolute', left: 0, top: 0, height: h }, css({ width: alive ? `calc(100% + ${w}px)` : '100%', backgroundImage: url, backgroundSize: `${w}px ${h}px`, backgroundRepeat: 'repeat-x', backgroundPosition: `${-(i * 190 + 60) * k}px 0` })]} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: h - 1, bottom: 0, backgroundColor: color }} />
      {/* mốc 0 của phần nổi trên tầng mây là đường gốc của vòm mây */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: base * 0.72 * k, height: 0 }}>{children}</View>
    </View>
  );
};

interface SkyProps { level: number; inset: number; bus: SkyBus }
/** Bầu trời của một bậc; `inset` là bề ngang cột mục học tập bên trái (nếu có) */
const CloudSky = memo(function CloudSky({ level, inset, bus }: SkyProps) {
  const { width } = useWindowDimensions();
  const alive = useAlive(), phone = width < 760, k = scaleOf(width), tone = SKIES[level];
  const [max, setMax] = useState(bus.max);
  const layers = useRef<Array<ViewInstance | null>>([]);
  useEffect(() => {
    const move = (y: number): void => layers.current.forEach((v, i) => { const el = dom(v); if (el) el.style.transform = alive ? `translate3d(0, ${-liftAt(i, y) * k}px, 0)` : ''; });
    const on = { move, room: setMax };
    bus.on = on;
    setMax(bus.max);
    move(bus.y);
    return () => { if (bus.on === on) bus.on = null; };
  }, [bus, alive, k]);
  const art = useMemo(() => ({
    tiers: TIERS.map((s, i) => cssUrl(tierSvg(s, inkOf(tone, i)))),
    town: isle([34, 50, 70, 58, 82, 64, 88, 62, 72, 48, 32], { ...inkOf(tone, 2), fill: tone.tiers[3], low: tone.tiers[2] }, 3, 3.2),
    boat: isle([28, 44, 62, 50, 74, 56, 66, 42, 28], inkOf(tone, Math.min(4, 5 - level)), 3.4, 3.6),
    puff: isle([20, 32, 46, 34, 22], { fill: tone.stars ? '#c9d8f2' : '#ffffff', low: tone.tiers[1], line: tone.line[0], edge: tone.stars ? '#c9d8f2' : '#ffffff' }, 2.4, 2),
  }), [tone, level]);
  const bob = useLoop(alive ? BOB : null, BOB_MS);
  const sway = [useLoop(alive ? glide(64) : null, 27000, true), useLoop(alive ? glide(-56) : null, 33000, true), useLoop(alive ? glide(48) : null, 21000, true)];

  // thuyền và Hoàng thành nằm giữa lề trống hai bên nội dung để không bị thẻ che; lề quá hẹp thì Hoàng thành lên tầng mây xa, cạnh tiêu đề trang, không có thuyền
  const avail = width - inset - BAR, room = (avail - Math.min(max, avail)) / 2 + PAGE_PAD, roomy = room >= 120;
  const seat = SKIES.length - 1 - level;
  const boatW = Math.min(300 * k, room - 16) * (0.68 + seat * 0.08);
  const townW = roomy ? 430 * k : 250, townAt = roomy ? 1 : 0, townX = roomy ? room / 2 : 60 + townW / 2;
  const sun = { cx: phone ? width * 0.88 : width - BAR - townX, cy: `${roomy ? 13 : 8}%`, r: (roomy || phone ? 88 : 66) * k };
  return (
    <View pointerEvents="none" testID="student-page-bg" {...HIDDEN} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: tone.tiers[1] }, css({ backgroundImage: `linear-gradient(180deg, ${tone.sky[0]} 0%, ${tone.sky[1]} 26%, ${tone.sky[2]} 60%)` })]}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        {tone.stars ? Array.from({ length: 70 }, (_, i) => <Circle key={i} cx={`${(i * 137.5) % 100}%`} cy={`${(i * 53.7) % 40}%`} r={1 + (i % 3) * 0.8} fill="#fff6d8" opacity={0.5 + (i % 5) * 0.1} />) : null}
        <G fill={tone.sun}>{[[2.16, 0.14], [1.57, 0.24], [1, 1]].map(([z, o]) => <Circle key={z} cx={sun.cx} cy={sun.cy} r={sun.r * z} opacity={o} />)}</G>
      </Svg>
      {([['44%', -8, 0.95], ['66%', 14, 0.66], ['9%', 4, 0.8]] as const).map(([left, top, z], i) => (
        <View key={left} ref={sway[i]} style={{ position: 'absolute', left, top: top * k }}><Island art={art.puff} width={art.puff.W * z * k} /></View>
      ))}
      {TIERS.map((_, i) => (
        <Tier key={i} i={i} url={art.tiers[i]} color={tone.tiers[i]} k={k} alive={alive} hold={(el) => { layers.current[i] = el; }}>
          {i === townAt && width >= 1000 ? (
            <View testID="sky-citadel" style={{ position: 'absolute', right: townX - townW / 2, top: 0, width: townW, height: 0 }}>
              <Image source={HALL_ART.citadel} style={{ position: 'absolute', left: 0, bottom: 2, width: townW, height: (townW * 341) / 1024 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Island art={art.town} width={townW * 1.22} style={{ left: -townW * 0.11, top: -townW * 0.1 }} />
            </View>
          ) : null}
          {i === seat && boatW >= 100 ? (
            <View ref={bob} testID="sky-boat" style={{ position: 'absolute', left: inset + (room - boatW) / 2, top: 0, width: boatW, height: 0 }}>
              <Image source={WORKSPACE_BG.thuyenRong} style={{ position: 'absolute', left: 0, bottom: 0, width: boatW, height: (boatW * 216) / 384 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Island art={art.boat} width={boatW * 1.1} style={{ left: -boatW * 0.05, top: -boatW * 0.11 }} />
            </View>
          ) : null}
        </Tier>
      ))}
    </View>
  );
});

/** Nền mây của trang; đổi bầu trời (lên bậc, xem trước ở Hồ sơ) thì trời mới hiện dần trên trời cũ. Ứng dụng cài trên máy chỉ có màu trời */
export const SkyStage = ({ level, inset, bus }: SkyProps) => {
  const calm = useReduceMotion();
  const [shown, setShown] = useState(level);
  const top = useRef<ViewInstance | null>(null);
  useEffect(() => {
    if (shown === level) return undefined;
    dom(top.current)?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 1 : 700, easing: 'ease-out', fill: 'forwards' });
    const t = setTimeout(() => setShown(level), calm ? 1 : 720);
    return () => clearTimeout(t);
  }, [level, shown, calm]);
  if (!WEB) return <View pointerEvents="none" {...HIDDEN} style={[StyleSheet.absoluteFill, { backgroundColor: SKIES[level].tiers[1] }]} />;
  return (
    <>
      {shown === level ? null : <CloudSky key={`cu${shown}`} level={shown} inset={inset} bus={bus} />}
      <View key={level} ref={top} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: shown === level ? 1 : 0 }]}><CloudSky level={level} inset={inset} bus={bus} /></View>
    </>
  );
};

// ---------------------------------------------------------------------- viền mây của chân trang
/** Phần viền mây nằm chờm lên cuối trang; trang cuộn chừa thêm chừng này ở đáy để mây không che nội dung */
export const cloudEdgeHeight = (width: number): number => (WEB ? Math.round(74 * Math.min(1, scaleOf(width) + 0.1)) : 0);
export const CloudEdge = () => {
  const { width } = useWindowDimensions();
  const level = useContext(SkyContext)?.level ?? 0, h = cloudEdgeHeight(width), z = (0.36 * h) / 74;
  const { W, H } = TIERS[3], url = useMemo(() => (WEB ? cssUrl(tierSvg(TIERS[3], inkOf(SKIES[level], 4))) : ''), [level]);
  if (!WEB) return null;
  return <View pointerEvents="none" {...HIDDEN} testID="student-footer-clouds" style={[{ height: h, marginTop: -h }, css({ backgroundImage: url, backgroundSize: `${W * z}px ${H * z}px`, backgroundPosition: `${-300 * z}px ${-12 * z}px`, backgroundRepeat: 'repeat-x' })]} />;
};

// ---------------------------------------------------------------------- cổng mây
/** Lần mở cổng kể từ lúc tải trang: của học sinh nào, lúc nào. Nhớ ngoài thành phần vì chuyển mục (và cả lúc vừa vào trang) là một màn mới: màn mới mở tiếp đoạn còn dở, không mở lại */
let opened = { user: 0, at: 0 };
const OPEN_MS = 1150, PASS_MS = 1900;
/**
 * Vào trang: mây che kín, có dữ liệu và trang đã dựng xong (chờ tối đa 0,9 giây) thì mở sang hai bên. `rise` tăng (em vừa lên bậc): mây khép lại rồi mở ra bầu trời mới.
 * Không chặn bấm; xong thì tự gỡ. Máy không có card đồ họa thì bỏ qua, vì lúc đó trang còn đang tải.
 */
export const CloudGate = ({ user, level, rise, ready }: { user: number; level: number; rise: number; ready: boolean }) => {
  const { width } = useWindowDimensions();
  const calm = useReduceMotion(), k = width < 760 ? 0.5 : 0.9;
  const [step, setStep] = useState<'shut' | 'open' | 'pass' | 'gone'>(() => (opened.user !== user ? 'shut' : performance.now() - opened.at < OPEN_MS ? 'open' : 'gone'));
  const doors = useRef<Array<ViewInstance | null>>([]);
  useEffect(() => { if (rise) setStep((x) => (x === 'gone' ? 'pass' : x)); }, [rise]);
  // chạy trước khi trình duyệt vẽ, để màn mới dựng giữa lúc cổng đang mở không nháy một khung hình kín mây
  useLayoutEffect(() => {
    if (!WEB || step === 'gone') return undefined;
    if (step === 'shut') {
      const go = (): void => setStep('open');
      if (ready) { const id = requestIdleCallback(go, { timeout: 900 }); return () => cancelIdleCallback(id); }
      const t = setTimeout(go, 900);
      return () => clearTimeout(t);
    }
    const pass = step === 'pass', now = performance.now();
    if (!pass && opened.user !== user) opened = { user, at: now };
    const past = pass ? 0 : now - opened.at, last = pass ? PASS_MS : OPEN_MS;
    const runs = doors.current.map((v, i) => {
      const shut = { transform: 'translate3d(0, 0, 0)', opacity: 1 }, away = { transform: `translate3d(${i % 2 ? 106 : -106}%, 0, 0)`, opacity: 1 }, easing = 'cubic-bezier(0.65, 0, 0.3, 1)';
      const run = dom(v)?.animate?.(pass ? [{ ...away, easing }, { ...shut, offset: 0.4 }, { ...shut, offset: 0.48, easing }, away] : [{ ...shut, easing }, away], { duration: last - (i < 2 ? 0 : 250), fill: 'forwards' });
      if (run && past) run.currentTime = past;
      return run;
    });
    // gỡ khi lớp mây sau mở xong; máy đang bận thì chuyển động bắt đầu trễ nên không tính theo đồng hồ, đồng hồ chỉ để phòng hờ
    const end = (): void => setStep('gone');
    if (runs[0]) runs[0].onfinish = end;
    const t = setTimeout(end, last - past + (runs[0] ? 1500 : 10));
    return () => clearTimeout(t);
  }, [step, ready, user]);
  const urls = useMemo(() => (WEB && step !== 'gone' ? [3, 4].map((i) => cssUrl(tierSvg(TIERS[3], inkOf(SKIES[level], i), true))) : []), [level, step]);
  if (!WEB || calm || gpu === false || step === 'gone') return null;
  const { W, H } = TIERS[3];
  return (
    <View pointerEvents="none" {...HIDDEN} testID="cloud-gate" style={[StyleSheet.absoluteFill, { overflow: 'hidden', zIndex: 5 }]}>
      {/* hai lớp sau gặp nhau ở giữa, gối lên nhau 400 đơn vị (sâu hơn khe giữa hai vòm mây) nên màn hình nào cũng kín; hai lớp trước che hai bên */}
      {[0, 1, 2, 3].map((i) => {
        const back = i < 2, right = i % 2 === 1;
        return (
          <View key={i} ref={(el) => { doors.current[i] = el; }} style={[{ position: 'absolute', top: 0, bottom: 0, opacity: step === 'pass' ? 0 : 1 }, css({ width: back ? `calc(50% + ${200 * k}px)` : `calc(26% + ${130 * k}px)` }), right ? { right: 0 } : { left: 0 }]}>
            <View style={[StyleSheet.absoluteFill, right ? { transform: [{ scaleX: -1 }] } : null]}>
              <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: H * k - 1, backgroundColor: SKIES[level].tiers[back ? 3 : 4] }} />
              <View style={[{ position: 'absolute', top: 0, bottom: 0, right: 0, width: H * k }, css({ backgroundImage: urls[back ? 0 : 1], backgroundSize: `${H * k}px ${W * k}px`, backgroundPosition: `0 ${-(i * 310 + 120) * k}px`, backgroundRepeat: 'repeat-y' })]} />
            </View>
          </View>
        );
      })}
    </View>
  );
};
