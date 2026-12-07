/**
 * Nền "tầng mây" đứng yên sau mọi trang học sinh (07/12/2026, thay tranh sân đình): bầu trời, năm tầng mây, Hoàng thành Thăng Long trên mây bên phải, thuyền rồng bên trái.
 *  - Năm tầng mây = năm bậc danh hiệu: thuyền rồng đậu ở tầng của em, bầu trời đổi màu theo bậc (`SKIES`).
 *  - Ba mức chuyển động, tự chọn theo sức máy (`Gear`, `useGear`; người dùng: "dùng cho máy yếu, không có card đồ họa và điện thoại luôn, tránh giật lag"):
 *      2 – cả năm tầng mây trôi. Máy tính có card đồ họa đủ khỏe: 20 nhịp mỗi giây, cuộn trang thì các tầng nâng lên khác nhau. Điện thoại, máy tính bảng: 10 nhịp, hình bớt nét để nhẹ.
 *      1 – máy tính không có card hoặc card quá yếu: năm tầng mây là một ảnh đứng yên, vài đám mây nhỏ trôi bên trên nên mỗi nhịp chỉ phải vẽ lại một vùng nhỏ.
 *      0 – em bật "Giảm chuyển động", hoặc mức 1 mà trang vẫn chậm: đứng yên.
 *    Trang tự đo số khung hình lúc yên và lúc cuộn; thấy chậm thì hạ một mức, nhớ tới hết hôm đó.
 *  - `Picture`: hình mây vẽ một lần thành canvas rồi dùng lại, chuyển mục không phải vẽ lại (máy không có card từng mất khoảng 0,4 giây mỗi lần chuyển).
 *  - `CloudGate`: mây che kín rồi mở sang hai bên khi em vào trang; em vừa lên bậc thì mây khép lại, mở ra bầu trời mới. `CloudEdge`: viền mây trên chân trang.
 * Tất cả chỉ để trang trí: không nhận bấm, trình đọc màn hình bỏ qua. Nét mây ở lib/cloud-sky.ts.
 */
import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Image, Platform, StyleSheet, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ViewInstance, type ViewStyle } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { HALL_ART } from '@/components/portal/HallMedia';
import { WORKSPACE_BG } from '@/components/portal/StudentPackMedia';
import { useReduceMotion } from '@/hooks/use-motion';
import { SKIES, TIERS, TIER_SPEED, TIER_TOP, inkOf, isSlow, islandPaths, liftAt, paintIsland, paintStrip, paintTiers, saveCap, saveGpu, saveSky, savedCap, savedGpu, savedSky, tierRise, tierStart, weakGpu, type CloudInk, type Gear, type Pen } from '@/lib/cloud-sky';

const WEB = Platform.OS === 'web';
/** Trang trí: trình đọc màn hình bỏ qua */
const HIDDEN = WEB ? ({ 'aria-hidden': true } as object) : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };
const css = (style: object): ViewStyle => style as ViewStyle;
const dom = (el: ViewInstance | null | undefined): HTMLElement | null => (WEB && el ? (el as unknown as HTMLElement) : null);
/** Cỡ mây theo bề ngang màn hình */
const scaleOf = (width: number): number => (width < 760 ? 0.5 : width < 1240 ? 0.66 : width < 1700 ? 0.8 : width < 2300 ? 1 : 1.2);
/** Thanh cuộn của trình duyệt và lề trong của `SagaPage`: để biết chỗ trống thật ở hai bên nội dung */
const BAR = 15, PAGE_PAD = 26;
/** Điện thoại, máy tính bảng: luôn có chip đồ họa để dời các lớp mây, nhưng màn hình rất nét và chạy pin */
const TOUCH = WEB && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

// ---------------------------------------------------------------------- mức chuyển động
/** `gpu`: máy tính có card đồ họa đủ khỏe cho mức 2 (null là chưa dò bao giờ; mỗi lần tải trang dò lại một lần). `cap`: mức cao nhất của máy này hôm nay. `now`: mức đang chạy */
let gpu = savedGpu(), probed = false, cap = savedCap(), now: Gear = 0;
const ears = new Set<() => void>();
const hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
function slowDown(from: Gear): void {
  if (!from || cap < from) return;
  cap = (from - 1) as Gear;
  saveCap(cap);
  ears.forEach((f) => f());
}
function probeGpu(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !weakGpu(name);
  } catch { return false; }
}
function useGear(): Gear {
  const { width } = useWindowDimensions(), calm = useReduceMotion();
  const top = useSyncExternalStore(hear, () => cap, () => cap);
  const strong = useRef(gpu === true).current; // card vừa dò xong thì tới màn sau mới dùng, để mây em đang nhìn không nhảy chỗ
  return calm ? 0 : (Math.min(top, TOUCH || (strong && width >= 760) ? 2 : 1) as Gear);
}

const wait = (ms: number) => new Promise<void>((ok) => { setTimeout(ok, ms); });
/** Khoảng cách giữa các khung hình trong `ms` */
const frames = (ms: number) => new Promise<number[]>((ok) => {
  const gaps: number[] = [], t0 = performance.now();
  let last = 0;
  const f = (t: number): void => { if (last) gaps.push(t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else ok(gaps); };
  requestAnimationFrame(f);
});
/** Đo lúc trang đã yên: chậm hai lần liền thì hạ một mức */
async function watchRest(gear: Gear): Promise<void> {
  await wait(4000);
  if (isSlow(await frames(1500)) && isSlow(await frames(1500))) slowDown(gear);
}
const watched = new Set<Gear>();
/** Đo lúc em cuộn trang (chỉ mức 2, vì mức 1 cuộn cũng nhẹ như nền đứng yên): từng đợt 60 khung hình; một đợt mượt là thôi đo, hai đợt chậm liền thì hạ mức */
const ride = { gaps: [] as number[], at: 0, on: false, bad: 0, done: false };
function watchScroll(): void {
  ride.at = performance.now();
  if (ride.on || ride.done || now !== 2) return;
  ride.on = true;
  let last = 0;
  const f = (t: number): void => {
    if (last) ride.gaps.push(t - last);
    last = t;
    if (ride.gaps.length >= 60) {
      ride.bad = isSlow(ride.gaps) ? ride.bad + 1 : 0;
      ride.gaps = [];
      ride.done = ride.bad !== 1;
      if (ride.bad > 1) slowDown(2);
    }
    if (!ride.done && performance.now() - ride.at < 150) requestAnimationFrame(f); else ride.on = false;
  };
  requestAnimationFrame(f);
}

// ---------------------------------------------------------------------- trang cuộn ↔ nền mây
interface SkyBus { max: number; y: number; on: { move: (y: number) => void; room: (max: number) => void } | null }
/** `level`: bầu trời đang hiện; `peek`: xem trước bầu trời của một bậc (Hồ sơ), vài giây sau tự về bầu trời của em; `rise` tăng khi em vừa lên bậc */
export interface SkyLink { level: number; peek: (level: number) => void; rise: number; bus: SkyBus }
export const SkyContext = createContext<SkyLink | null>(null);

/** Trang cuộn gọi hook này: báo bề rộng nội dung cho nền mây và nhận thuộc tính cuộn (nền tự dời tầng mây, trang không vẽ lại) */
export function useSkyPage(max: number) {
  const bus = useContext(SkyContext)?.bus;
  useEffect(() => { if (bus) { bus.max = max; bus.y = 0; bus.on?.room(max); bus.on?.move(0); } }, [bus, max]);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => { if (bus) { bus.y = e.nativeEvent.contentOffset.y; bus.on?.move(bus.y); watchScroll(); } }, [bus]);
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

// ---------------------------------------------------------------------- hình vẽ sẵn
/** Số điểm ảnh mỗi px của hình w × h: theo độ nét màn hình nhưng không quá `most`, và cả hình không quá 4 triệu điểm */
const sharp = (w: number, h: number, most: number): number => Math.min(most, globalThis.devicePixelRatio || 1, Math.sqrt(4e6 / (w * h)));
/** Bề ngang làm tròn lên, để kéo cửa sổ rộng hẹp không phải vẽ lại liên tục */
const span = (w: number): number => Math.ceil(w / 128) * 128;
function bake(w: number, h: number, s: number, paint: (c: Pen, s: number) => void): HTMLCanvasElement {
  const el = document.createElement('canvas'), c = el.getContext('2d');
  const draw = (): void => { el.width = Math.max(1, Math.round(w * s)); el.height = Math.max(1, Math.round(h * s)); if (c) { c.scale(s, s); paint(c, s); } };
  draw();
  el.addEventListener('contextrestored', draw); // điện thoại thiếu bộ nhớ có thể bỏ hình khi em chuyển sang ứng dụng khác
  return el;
}
const kept = new Map<string, HTMLCanvasElement>();
/** Tổng điểm ảnh giữ lại (4 byte mỗi điểm): điện thoại khoảng 36 MB, máy tính 80 MB */
const KEEP = TOUCH ? 9e6 : 2e7;
/** Hình vẽ sẵn: mỗi khóa vẽ một lần, màn sau gắn lại đúng tấm đó. `id` phải nói hết những gì `paint` dùng, trừ cỡ hình và độ nét */
const Picture = ({ id, w, h, most = TOUCH ? 1.5 : 2, paint, style }: { id: string; w: number; h: number; most?: number; paint: (c: Pen, s: number) => void; style?: ViewStyle }) => {
  const box = useRef<ViewInstance | null>(null), s = sharp(w, h, most), key = `${id}|${w}|${h}|${s}`;
  useLayoutEffect(() => {
    const host = dom(box.current);
    if (!host) return;
    const el = kept.get(key) ?? bake(w, h, s, paint);
    kept.delete(key);
    kept.set(key, el); // tấm vừa dùng xếp cuối; đầy thì bỏ tấm lâu không dùng
    let sum = 0;
    kept.forEach((c) => { sum += c.width * c.height; });
    for (const [old, c] of [...kept]) { if (sum <= KEEP || c === el) break; kept.delete(old); sum -= c.width * c.height; }
    el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%';
    host.textContent = '';
    host.appendChild(el);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <View ref={box} style={[{ position: 'absolute', width: w, height: h }, style]} />;
};

/** Đám mây rời: cỡ các vòm, nét vân, nét viền */
const ISLES = { puff: [[20, 32, 46, 34, 22], 2.4, 2], wisp: [[16, 26, 40, 30, 46, 28, 18], 2.6, 2.4], town: [[34, 50, 70, 58, 82, 64, 88, 62, 72, 48, 32], 3, 3.2], boat: [[28, 44, 62, 50, 74, 56, 66, 42, 28], 3.4, 3.6] } as const;
type IsleName = keyof typeof ISLES;
const isleInk = (name: IsleName, level: number): CloudInk => {
  const t = SKIES[level], white = t.stars ? '#c9d8f2' : '#ffffff';
  if (name === 'puff') return { fill: white, low: t.tiers[1], line: t.line[0], edge: white };
  if (name === 'wisp') return { fill: t.tiers[4], low: t.tiers[3], line: t.line[2], edge: t.edge[2] };
  return name === 'town' ? { ...inkOf(t, 2), fill: t.tiers[3], low: t.tiers[2] } : inkOf(t, Math.min(4, 5 - level));
};
const isleArt = (name: IsleName) => islandPaths(ISLES[name][0], ISLES[name][2]);
/** Đám mây rời theo bề ngang cho trước */
const Isle = ({ name, level, width, style }: { name: IsleName; level: number; width: number; style?: ViewStyle }) => {
  const art = useMemo(() => isleArt(name), [name]), w = Math.round(width), z = w / art.W;
  return <Picture id={`${name}${level}`} w={w} h={Math.ceil(art.H * z)} style={style} paint={(c) => { c.scale(z, z); paintIsland(c, art, isleInk(name, level), ISLES[name][1], ISLES[name][2]); }} />;
};

// ---------------------------------------------------------------------- chuyển động
/** Một nhịp (ms) của năm tầng mây; mây nhỏ đi nhịp 100, thuyền nhịp 200. Mây trôi chậm nên mắt vẫn thấy liền, mà màn hình không phải vẽ lại 60 – 144 lần mỗi giây */
const TICK = TOUCH ? 100 : 50;
/** Mốc bắt đầu chung: mỗi lần chuyển mục là một màn mới, mây vẫn trôi tiếp từ chỗ cũ chứ không giật về đầu */
let epoch: CSSNumberish | null = null;
/** Chuyển động lặp chạy trên bộ phối ảnh của trình duyệt, mỗi `tick` ms đổi chỗ một lần. `done`: phần đường đã đi lúc bắt đầu; `late`: trễ bao nhiêu ms */
function useLoop(list: Keyframe[] | null, ms: number, { tick = TICK, done = 0, late = 0 } = {}) {
  const ref = useRef<ViewInstance | null>(null), key = list ? JSON.stringify(list) : '';
  // trước khi trình duyệt vẽ, để màn mới không nháy một khung hình ở vị trí đầu
  useLayoutEffect(() => {
    const el = dom(ref.current);
    if (!key || !el?.animate) return undefined;
    const ticks = Math.round(ms / tick), run = el.animate(JSON.parse(key) as Keyframe[], { duration: ticks * tick, iterations: Infinity, easing: `steps(${ticks}, end)` });
    epoch ??= document.timeline?.currentTime ?? null; // Chrome trước bản 84 chưa có document.timeline: mây vẫn trôi, chỉ không nối tiếp khi chuyển mục
    if (epoch !== null) run.startTime = Number(epoch) - Math.round(done * ticks) * tick + late;
    return () => run.cancel();
  }, [key, ms, tick, done, late]);
  return ref;
}
const glide = (a: number, b: number): Keyframe[] => [a, b].map((x) => ({ transform: `translate3d(${x}px, 0, 0)` }));
/** Thuyền nhấp nhô và hơi nghiêng: đi gần như hình sin */
const BOB: Keyframe[] = [0, 1, 0, -1, 0].map((t, i) => ({ transform: `translate3d(0, ${-2.5 * t}px, 0) rotate(${0.7 * t}deg)`, easing: i % 2 ? 'cubic-bezier(0.47, 0, 0.745, 0.715)' : 'cubic-bezier(0.39, 0.575, 0.565, 1)' }));
const MOVING = css({ willChange: 'transform' });
/** Cuộn trang thì tầng mây nâng lên êm (chỉ máy tính) */
const LIFT = TOUCH ? null : css({ transition: 'transform 0.3s ease-out' });
/** Hai đám mây thấp và thuyền đi lệch nửa nhịp so với ba đám trên trời: máy vẽ bằng CPU mà cùng nhịp thì vùng phải vẽ lại gộp thành gần cả màn hình */
const LATE = 50;

/** Mây nhỏ trôi trên nền: hình, chỗ đứng lúc đầu (phần bề ngang, phần chiều cao cộng px), cỡ, px mỗi giây */
const DRIFT: ReadonlyArray<readonly [IsleName, number, number, number, number, number]> = [['puff', 0.44, 0, -8, 0.95, 7], ['puff', 0.66, 0, 14, 0.66, 5], ['puff', 0.09, 0, 4, 0.8, 6], ['wisp', 0.83, 0.4, 0, 0.8, 8], ['wisp', 0.02, 0.6, 0, 0.95, 9]];
/** Trôi sang trái hết màn hình rồi vòng lại từ mép phải */
const Drifter = ({ i, level, h, k, gear }: { i: number; level: number; h: number; k: number; gear: Gear }) => {
  const { width } = useWindowDimensions(), [name, x, y, dy, z, v] = DRIFT[i];
  const w = useMemo(() => Math.round(isleArt(name).W * z * k), [name, z, k]), from = width + 10, far = from + w + 10;
  const ref = useLoop(gear ? glide(from, from - far) : null, (far / v) * 1000, { tick: 100, done: (from - x * width) / far, late: y ? LATE : 0 });
  return <View ref={ref} style={[{ position: 'absolute', left: 0, top: y * h + dy * k, width: w, height: w * 0.3, transform: [{ translateX: x * width }] }, gear ? MOVING : null]}><Isle name={name} level={level} width={w} /></View>;
};

/** Một tầng mây trôi ngang (mức 2): dải vòm mây dài hơn màn hình một ô, và phần thân mây phía dưới */
const Tier = ({ i, level, k, hold }: { i: number; level: number; k: number; hold: (el: ViewInstance | null) => void }) => {
  const { width } = useWindowDimensions(), w = TIERS[i].W * k, h = TIERS[i].H * k, long = span(width + w);
  const ref = useLoop(glide(0, -w), (TIERS[i].W / TIER_SPEED[i]) * 1000);
  return (
    <View ref={hold} style={[{ position: 'absolute', left: 0, right: 0, bottom: -160, top: `${TIER_TOP[i] * 100}%`, marginTop: -tierRise(i, k) }, LIFT]}>
      <View ref={ref} style={[{ position: 'absolute', left: 0, top: 0, width: long, height: h }, MOVING]}>
        <Picture id={`tang${level}.${i}`} w={long} h={Math.ceil(h)} paint={(c, s) => paintStrip(c, TIERS[i], inkOf(SKIES[level], i), k, s, tierStart(i, k), 0, long)} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: h - 1, bottom: 0, backgroundColor: SKIES[level].tiers[i] }} />
    </View>
  );
};

// ---------------------------------------------------------------------- bầu trời
interface SkyProps { level: number; inset: number; bus: SkyBus }
/** Chiều cao cảnh ở màn trước: màn mới dựng đúng ngay, không phải dựng hai lần */
let lastTall = 0;
/** Bầu trời của một bậc; `inset` là bề ngang cột mục học tập bên trái (nếu có) */
const CloudSky = memo(function CloudSky({ level, inset, bus, gear }: SkyProps & { gear: Gear }) {
  const { width } = useWindowDimensions();
  const phone = width < 760, k = scaleOf(width), tone = SKIES[level];
  const [max, setMax] = useState(bus.max);
  // chiều cao cảnh: đo ngay lần đầu; về sau chờ 0,25 giây cho yên, và chỉ vẽ lại khi cao hơn hoặc thấp hơn hẳn (thanh địa chỉ trên điện thoại ẩn hiện liên tục)
  const [h, setH] = useState(lastTall);
  useEffect(() => { lastTall = h; }, [h]);
  const box = useRef<ViewInstance | null>(null), settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fit = (tall: number): void => setH((old) => (tall > old || tall < old - 130 ? Math.round(tall) : old));
  useLayoutEffect(() => { fit(dom(box.current)?.clientHeight ?? 0); return () => { if (settle.current) clearTimeout(settle.current); }; }, []);

  // thuyền và Hoàng thành nằm giữa lề trống hai bên nội dung để không bị thẻ che; lề quá hẹp thì Hoàng thành lên tầng mây xa, cạnh tiêu đề trang, không có thuyền
  const avail = width - inset - BAR, room = (avail - Math.min(max, avail)) / 2 + PAGE_PAD, roomy = room >= 120;
  const seat = SKIES.length - 1 - level;
  const boatW = Math.min(300 * k, room - 16) * (0.68 + seat * 0.08);
  const townW = roomy ? 430 * k : 250, townAt = roomy ? 1 : 0, townX = roomy ? room / 2 : 60 + townW / 2;
  const sun = { cx: phone ? width * 0.88 : width - BAR - townX, cy: h * (roomy ? 0.13 : 0.08), r: (roomy || phone ? 88 : 66) * k };

  // năm tầng mây, rồi Hoàng thành và thuyền đi cùng tầng của mình
  const layers = useRef<Array<ViewInstance | null>>([]);
  useEffect(() => {
    const move = (y: number): void => layers.current.forEach((v, i) => { const el = dom(v); if (el) el.style.transform = gear === 2 && !TOUCH ? `translate3d(0, ${-liftAt(i === 5 ? townAt : i === 6 ? seat : i, y) * k}px, 0)` : ''; });
    const on = { move, room: setMax };
    bus.on = on;
    setMax(bus.max);
    move(bus.y);
    return () => { if (bus.on === on) bus.on = null; };
  }, [bus, gear, k, townAt, seat]);
  const hold = (i: number) => (el: ViewInstance | null): void => { layers.current[i] = el; };
  const follow = gear === 2 ? LIFT : null;
  const bob = useLoop(gear ? BOB : null, 7200, { tick: 200, late: LATE });
  return (
    <View ref={box} pointerEvents="none" {...HIDDEN} testID="student-page-bg" style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: tone.tiers[4] }]}
      onLayout={(e) => { const tall = e.nativeEvent.layout.height; if (settle.current) clearTimeout(settle.current); if (h) settle.current = setTimeout(() => fit(tall), 250); else fit(tall); }}>
      {h ? (
        <View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h }, css({ backgroundImage: `linear-gradient(180deg, ${tone.sky[0]} 0%, ${tone.sky[1]} 26%, ${tone.sky[2]} 60%)` })]}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            {tone.stars ? Array.from({ length: 70 }, (_, i) => <Circle key={i} cx={`${(i * 137.5) % 100}%`} cy={`${(i * 53.7) % 40}%`} r={1 + (i % 3) * 0.8} fill="#fff6d8" opacity={0.5 + (i % 5) * 0.1} />) : null}
            <G fill={tone.sun}>{[[2.16, 0.14], [1.57, 0.24], [1, 1]].map(([z, o]) => <Circle key={z} cx={sun.cx} cy={sun.cy} r={sun.r * z} opacity={o} />)}</G>
          </Svg>
          {gear === 2 ? TIERS.map((_, i) => <Tier key={i} i={i} level={level} k={k} hold={hold(i)} />) : <Picture id={`tang${level}`} w={span(width)} h={h} most={1.5} paint={(c, s) => paintTiers(c, tone, span(width), h, k, s)} />}
          {/* hai đám thấp chỉ dành cho mức 1, khi các tầng mây đứng yên; màn hẹp thì thẻ nội dung che gần hết nên bỏ */}
          {DRIFT.map((d, i) => (d[0] === 'wisp' && (gear !== 1 || phone) ? null : <Drifter key={i} i={i} level={level} h={h} k={k} gear={gear} />))}
          {width >= 1000 ? (
            <View ref={hold(5)} testID="sky-citadel" style={[{ position: 'absolute', right: townX - townW / 2, top: TIER_TOP[townAt] * h, width: townW, height: 0 }, follow]}>
              <Image source={HALL_ART.citadel} style={{ position: 'absolute', left: 0, bottom: 2, width: townW, height: (townW * 341) / 1024 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Isle name="town" level={level} width={townW * 1.22} style={{ left: -townW * 0.11, top: -townW * 0.1 }} />
            </View>
          ) : null}
          {boatW >= 100 ? (
            <View ref={hold(6)} testID="sky-boat" style={[{ position: 'absolute', left: inset + (room - boatW) / 2, top: TIER_TOP[seat] * h, width: boatW, height: 0 }, follow]}>
              <View ref={bob} style={[{ width: boatW, height: 0 }, gear ? MOVING : null]}>
                <Image source={WORKSPACE_BG.thuyenRong} style={{ position: 'absolute', left: 0, bottom: 0, width: boatW, height: (boatW * 216) / 384 }} resizeMode="contain" accessibilityIgnoresInvertColors />
                <Isle name="boat" level={level} width={boatW * 1.1} style={{ left: -boatW * 0.05, top: -boatW * 0.11 }} />
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

/** Nền mây của trang; đổi bầu trời (lên bậc, xem trước ở Hồ sơ) thì trời mới hiện dần trên trời cũ. Ứng dụng cài trên máy chỉ có màu trời */
export const SkyStage = ({ level, inset, bus }: SkyProps) => {
  const { width } = useWindowDimensions(), calm = useReduceMotion(), gear = useGear();
  const [shown, setShown] = useState(level);
  const top = useRef<ViewInstance | null>(null);
  useEffect(() => {
    if (shown === level) return undefined;
    dom(top.current)?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 1 : 700, easing: 'ease-out', fill: 'forwards' });
    const t = setTimeout(() => setShown(level), calm ? 1 : 720);
    return () => clearTimeout(t);
  }, [level, shown, calm]);
  // dò card đồ họa một lần mỗi lần tải trang, khi trang đã hiện xong
  useEffect(() => {
    if (!WEB || TOUCH || probed || width < 760) return undefined;
    const t = setTimeout(() => { probed = true; gpu = probeGpu(); saveGpu(gpu); }, 2500);
    return () => clearTimeout(t);
  }, [width]);
  useEffect(() => {
    now = gear;
    if (!WEB || !gear || watched.has(gear)) return;
    watched.add(gear);
    void watchRest(gear);
  }, [gear]);
  if (!WEB) return <View pointerEvents="none" {...HIDDEN} style={[StyleSheet.absoluteFill, { backgroundColor: SKIES[level].tiers[1] }]} />;
  return (
    <>
      {shown === level ? null : <CloudSky key={`cu${shown}`} level={shown} inset={inset} bus={bus} gear={gear} />}
      <View key={level} ref={top} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: shown === level ? 1 : 0 }]}><CloudSky level={level} inset={inset} bus={bus} gear={gear} /></View>
    </>
  );
};

// ---------------------------------------------------------------------- viền mây của chân trang
/** Phần viền mây nằm chờm lên cuối trang; trang cuộn chừa thêm chừng này ở đáy để mây không che nội dung */
export const cloudEdgeHeight = (width: number): number => (WEB ? Math.round(74 * Math.min(1, scaleOf(width) + 0.1)) : 0);
export const CloudEdge = () => {
  const { width } = useWindowDimensions();
  const level = useContext(SkyContext)?.level ?? 0, h = cloudEdgeHeight(width), z = (0.36 * h) / 74, w = span(width);
  if (!WEB) return null;
  return (
    <View pointerEvents="none" {...HIDDEN} testID="student-footer-clouds" style={{ height: h, marginTop: -h, overflow: 'hidden' }}>
      <Picture id={`vien${level}`} w={w} h={h} paint={(c, s) => paintStrip(c, TIERS[3], inkOf(SKIES[level], 4), z, s, -300 * z, -12 * z, w)} />
    </View>
  );
};

// ---------------------------------------------------------------------- cổng mây
/** Lần mở cổng kể từ lúc tải trang: của học sinh nào, lúc nào. Nhớ ngoài thành phần vì chuyển mục (và cả lúc vừa vào trang) là một màn mới: màn mới mở tiếp đoạn còn dở, không mở lại */
let opened = { user: 0, at: 0 };
const PASS_MS = 1900;
/**
 * Vào trang: mây che kín, có dữ liệu (chờ tối đa 0,9 giây) thì mở sang hai bên. `rise` tăng (em vừa lên bậc): mây khép lại rồi mở ra bầu trời mới.
 * Không chặn bấm; xong thì tự gỡ. Điện thoại và máy yếu mở nhanh hơn để em không phải chờ.
 */
export const CloudGate = ({ user, level, rise, ready }: { user: number; level: number; rise: number; ready: boolean }) => {
  const { width, height } = useWindowDimensions();
  const gear = useGear(), quick = gear < 2 || TOUCH, openMs = quick ? 800 : 1150, k = width < 760 ? 0.5 : 0.9;
  // hai lớp sau (0, 1) gặp nhau ở giữa, gối lên nhau 400 đơn vị (sâu hơn khe giữa hai vòm mây) nên màn hình nào cũng kín; hai lớp trước che hai bên
  const doorW = (i: number): number => (i < 2 ? width / 2 + 200 * k : width * 0.26 + 130 * k);
  const [step, setStep] = useState<'shut' | 'open' | 'pass' | 'gone'>(() => (opened.user !== user ? 'shut' : performance.now() - opened.at < openMs ? 'open' : 'gone'));
  const doors = useRef<Array<ViewInstance | null>>([]);
  useEffect(() => { if (rise) setStep((x) => (x === 'gone' ? 'pass' : x)); }, [rise]);
  // chạy trước khi trình duyệt vẽ, để màn mới dựng giữa lúc cổng đang mở không nháy một khung hình kín mây
  useLayoutEffect(() => {
    if (!WEB || step === 'gone') return undefined;
    if (step === 'shut') {
      const go = (): void => setStep('open');
      if (ready && quick) { go(); return undefined; }
      if (ready) { const id = requestIdleCallback(go, { timeout: 900 }); return () => cancelIdleCallback(id); }
      const t = setTimeout(go, 900);
      return () => clearTimeout(t);
    }
    const pass = step === 'pass', t0 = performance.now();
    if (!pass && opened.user !== user) opened = { user, at: t0 };
    const past = pass ? 0 : t0 - opened.at, last = pass ? PASS_MS : openMs;
    const runs = doors.current.map((v, i) => {
      const shut = { transform: 'translate3d(0, 0, 0)', opacity: 1 }, away = { transform: `translate3d(${(i % 2 ? 1.06 : -1.06) * doorW(i)}px, 0, 0)`, opacity: 1 }, easing = 'cubic-bezier(0.65, 0, 0.3, 1)';
      const run = dom(v)?.animate?.(pass ? [{ ...away, easing }, { ...shut, offset: 0.4 }, { ...shut, offset: 0.48, easing }, away] : [{ ...shut, easing }, away], { duration: last - (i < 2 ? 0 : 250), fill: 'forwards' });
      if (run && past) run.currentTime = past;
      return run;
    });
    // gỡ khi lớp mây sau mở xong; máy đang bận thì chuyển động bắt đầu trễ nên không tính theo đồng hồ, đồng hồ chỉ để phòng hờ
    const end = (): void => setStep('gone');
    if (runs[0]) runs[0].onfinish = end;
    const t = setTimeout(end, last - past + (runs[0] ? 1500 : 10));
    return () => clearTimeout(t);
  }, [step, ready, user]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!WEB || !gear || step === 'gone') return null;
  const w = Math.round(TIERS[3].H * k);
  return (
    <View pointerEvents="none" {...HIDDEN} testID="cloud-gate" style={[StyleSheet.absoluteFill, { overflow: 'hidden', zIndex: 5 }]}>
      {[0, 1, 2, 3].map((i) => {
        const back = i < 2, right = i % 2 === 1;
        return (
          <View key={i} ref={(el) => { doors.current[i] = el; }} style={[{ position: 'absolute', top: 0, bottom: 0, width: doorW(i), opacity: step === 'pass' ? 0 : 1 }, right ? { right: 0 } : { left: 0 }]}>
            <View style={[StyleSheet.absoluteFill, right ? { transform: [{ scaleX: -1 }] } : null]}>
              <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: w - 1, backgroundColor: SKIES[level].tiers[back ? 3 : 4] }} />
              {/* dải mây quay một phần tư vòng: vòm mây hướng ra giữa màn hình */}
              <Picture id={`cong${level}.${i}`} w={w} h={height} most={1.5} style={{ top: 0, right: 0 }} paint={(c, s) => { c.transform(0, 1, -1, 0, w, 0); paintStrip(c, TIERS[3], inkOf(SKIES[level], back ? 3 : 4), k, s, -(i * 310 + 120) * k, 0, height); }} />
            </View>
          </View>
        );
      })}
    </View>
  );
};
