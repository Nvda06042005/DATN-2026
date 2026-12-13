/**
 * Nền "tầng mây" đứng yên sau mọi trang học sinh (07/12/2026, thay tranh sân đình): bầu trời, năm tầng mây, Hoàng thành Thăng Long trên mây bên phải, thuyền rồng bên trái.
 *  - Năm tầng mây = năm bậc danh hiệu: thuyền rồng đậu ở tầng của em, bầu trời đổi màu theo bậc (`SKIES`).
 *  - Cảnh thời Trần (08/12/2026, người dùng: "thêm chi tiết thời nhà Trần và một xíu cho game"). Lề trái là đường huy chương như bản đồ màn chơi (`Step`): xong phần nào thì tầng vừa rời có huy
 *    chương băng đỏ 1258, 1285, 1288; chưa tới thì băng trắng và ổ khóa (trước là cờ nét đứt, người dùng chê xấu). Lề phải, dưới Hoàng thành: voi chiến và thuyền giặc mắc cọc Bạch Đằng.
 *    Trên cao: tháp Phổ Minh. Chân trang: thuyền chèo mang cờ sáu chữ của Trần Quốc Toản.
 *    Chỉ thuyền chèo chuyển động, các cảnh còn lại đứng yên cho nhẹ; màn hẹp và điện thoại không có lề nên chỉ có tháp và thuyền chèo.
 *  - Ba mức chuyển động, tự chọn theo sức máy (`Gear`, `useGear`; người dùng: "dùng cho máy yếu, không có card đồ họa và điện thoại luôn, tránh giật lag"):
 *      2 – cả năm tầng mây trôi. Máy tính có card đồ họa đủ khỏe: 20 nhịp mỗi giây, cuộn trang thì các tầng nâng lên khác nhau. Điện thoại, máy tính bảng: 10 nhịp, hình bớt nét để nhẹ.
 *      1 – máy tính không có card hoặc card quá yếu: năm tầng mây là một ảnh đứng yên, vài đám mây nhỏ trôi bên trên nên mỗi nhịp chỉ phải vẽ lại một vùng nhỏ.
 *      0 – em bật "Giảm chuyển động", hoặc mức 1 mà trang vẫn chậm: đứng yên.
 *    Trang tự đo số khung hình lúc yên và lúc cuộn; thấy chậm thì hạ một mức, nhớ tới hết hôm đó.
 *  - Trang chủ, Điều khoản, Câu hỏi thường gặp, Thông tin hình ảnh dùng chung nền này (`home`): trời trong xanh, khách chưa có tiến độ nên thuyền rồng ở tầng dưới cùng và ba huy chương 1258, 1285, 1288 phía trên.
 *    Riêng trang chủ (`hero`), cảnh hai bên hiện dần khi cuộn qua khung đầu trang.
 *  - `Picture`: hình mây vẽ một lần thành canvas rồi dùng lại, chuyển mục không phải vẽ lại (máy không có card từng mất khoảng 0,4 giây mỗi lần chuyển).
 *  - `CloudGate`: mây che kín rồi mở sang hai bên khi em vào trang; em vừa lên bậc thì mây khép lại, mở ra bầu trời mới. `CloudEdge`: viền mây trên chân trang.
 * Tất cả chỉ để trang trí: không nhận bấm, trình đọc màn hình bỏ qua. Nét mây ở lib/cloud-sky.ts.
 */
import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Image, Platform, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type NativeScrollEvent, type NativeSyntheticEvent, type ViewInstance, type ViewStyle } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import { HALL_ART } from '@/components/portal/HallMedia';
import { WORKSPACE_BG } from '@/components/portal/StudentPackMedia';
import { useReduceMotion } from '@/hooks/use-motion';
import { DAY_LIGHT, MARKS, SKIES, TIERS, TIER_SPEED, TIER_TOP, inkOf, isSlow, skyClock, islandPaths, liftAt, paintIsland, paintLock, paintPearls, paintRibbon, paintStrip, paintTiers, saveCap, saveGpu, saveSky, savedCap, savedGpu, savedSky, tierRise, tierStart, weakGpu, type CloudInk, type Gear, type Pen, type Place, type StepState } from '@/lib/cloud-sky';
import { RANKS } from '@/lib/scholar-rank';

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
/** `gpu`: máy tính có card đồ họa đủ khỏe cho mức 2 (null là chưa dò bao giờ; mỗi lần tải trang dò lại một lần). `cap`: mức cao nhất của máy này hôm nay. `now`: nền đang hiện ở đâu, mức mấy */
let gpu = savedGpu(), probed = false, now: { at: Place; gear: Gear } = { at: 'student', gear: 0 };
const cap: Record<Place, Gear> = { student: savedCap('student'), home: savedCap('home') };
const ears = new Set<() => void>();
const hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
function slowDown(at: Place, from: Gear): void {
  if (!from || cap[at] < from) return;
  cap[at] = (from - 1) as Gear;
  saveCap(at, cap[at]);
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
function useGear(at: Place): Gear {
  const { width } = useWindowDimensions(), calm = useReduceMotion();
  const top = useSyncExternalStore(hear, () => cap[at], () => cap[at]);
  const strong = useRef(gpu === true).current; // card vừa dò xong thì tới màn sau mới dùng, để mây em đang nhìn không nhảy chỗ
  return calm ? 0 : (Math.min(top, TOUCH || (strong && width >= 760) ? 2 : 1) as Gear);
}
/**
 * Mức chuyển động cho trang trí khác trên nền mây (sân khấu vinh danh của trang chủ, 10/12/2026): cùng luật với mây, nhưng nhận kết quả dò card
 * ngay khi dò xong (trang trí chỉ bắt đầu hoặc thôi chuyển động, không có gì nhảy chỗ như mây). Máy không có card (mức 1) thì trang trí lớn nên đứng yên:
 * trên máy vẽ bằng CPU, mỗi khung hình phải vẽ lại cả vùng lớn, chỉ vài đốm sao lóe cũng làm CPU tăng thấy rõ.
 */
export function useDecorGear(at: Place): Gear {
  const { width } = useWindowDimensions(), calm = useReduceMotion();
  const top = useSyncExternalStore(hear, () => cap[at], () => cap[at]);
  const strong = useSyncExternalStore(hear, () => gpu === true, () => false);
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
/** Đo lúc trang đã yên: chậm hai lần liền thì hạ một mức. Người xem đã sang trang khác thì bỏ lần đo */
async function watchRest(at: Place, gear: Gear): Promise<void> {
  await wait(4000);
  const slow = async (): Promise<boolean> => isSlow(await frames(1500)) && now.at === at && now.gear === gear;
  if ((await slow()) && (await slow())) slowDown(at, gear);
}
const watched = new Set<string>();
/** Đo lúc em cuộn trang (chỉ mức 2, vì mức 1 cuộn cũng nhẹ như nền đứng yên): từng đợt 60 khung hình; một đợt mượt là thôi đo, hai đợt chậm liền thì hạ mức */
const ride = { gaps: [] as number[], at: 0, on: false, bad: 0, done: false };
function watchScroll(): void {
  ride.at = performance.now();
  if (ride.on || ride.done || now.gear !== 2) return;
  ride.on = true;
  let last = 0;
  const f = (t: number): void => {
    if (last) ride.gaps.push(t - last);
    last = t;
    if (ride.gaps.length >= 60) {
      ride.bad = isSlow(ride.gaps) ? ride.bad + 1 : 0;
      ride.gaps = [];
      ride.done = ride.bad !== 1;
      if (ride.bad > 1) slowDown(now.at, 2);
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

const slide = (bus: SkyBus, y: number): void => { bus.y = y; bus.on?.move(y); watchScroll(); };
/** Trang chủ và các trang công khai: bảng nội dung rộng tối đa `max`; gọi `slide(y)` mỗi lần trang cuộn */
export function useHomeSky(max: number) {
  const bus = useRef<SkyBus>({ max: max + 2 * PAGE_PAD, y: 0, on: null }).current;
  return { bus, slide: useCallback((y: number) => slide(bus, y), [bus]) };
}
/** Trang cuộn gọi hook này: báo bề rộng nội dung cho nền mây và nhận thuộc tính cuộn (nền tự dời tầng mây, trang không vẽ lại) */
export function useSkyPage(max: number) {
  const bus = useContext(SkyContext)?.bus;
  // trước khi trình duyệt vẽ: huy chương, thuyền và voi ở hai lề đứng đúng chỗ ngay, không nhích khi chuyển mục
  useLayoutEffect(() => { if (bus) { bus.max = max; bus.y = 0; bus.on?.room(max); bus.on?.move(0); } }, [bus, max]);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => { if (bus) slide(bus, e.nativeEvent.contentOffset.y); }, [bus]);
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
/** Hình vẽ sẵn: mỗi khóa vẽ một lần, màn sau gắn lại đúng tấm đó. `id` phải nói hết những gì `paint` dùng, trừ cỡ hình và độ nét; hai hình cùng hiện không được trùng `id`, vì chỉ có một tấm */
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
const ISLES = { puff: [[20, 32, 46, 34, 22], 2.4, 2], wisp: [[16, 26, 40, 30, 46, 28, 18], 2.6, 2.4], town: [[34, 50, 70, 58, 82, 64, 88, 62, 72, 48, 32], 3, 3.2], boat: [[28, 44, 62, 50, 74, 56, 66, 42, 28], 3.4, 3.6], foot: [[18, 30, 22], 5, 5], step: [[26, 40, 34, 56, 38, 44, 24], 3.6, 3.6] } as const;
type IsleName = keyof typeof ISLES;
/** `tier`: đám mây thuộc tầng nào thì lấy màu tầng ấy; không ghi thì theo loại mây */
const isleInk = (name: IsleName, level: number, tier?: number): CloudInk => {
  const t = SKIES[level], white = t.stars ? '#c9d8f2' : '#ffffff';
  if (tier !== undefined) return inkOf(t, Math.min(4, tier));
  if (name === 'puff') return { fill: white, low: t.tiers[1], line: t.line[0], edge: white };
  if (name === 'wisp') return { fill: t.tiers[4], low: t.tiers[3], line: t.line[2], edge: t.edge[2] };
  return { ...inkOf(t, 2), fill: t.tiers[3], low: t.tiers[2] };
};
const isleArt = (name: IsleName) => islandPaths(ISLES[name][0], ISLES[name][2]);
/** Đám mây rời theo bề ngang cho trước; `at` là tên chỗ đặt, khi có nhiều đám cùng loại */
const Isle = ({ name, at = '', level, tier, width, style }: { name: IsleName; at?: string; level: number; tier?: number; width: number; style?: ViewStyle }) => {
  const art = useMemo(() => isleArt(name), [name]), w = Math.round(width), z = w / art.W;
  return <Picture id={`${name}${at}${level}.${tier}`} w={w} h={Math.ceil(art.H * z)} style={style} paint={(c) => { c.scale(z, z); paintIsland(c, art, isleInk(name, level, tier), ISLES[name][1], ISLES[name][2]); }} />;
};
/** Cảnh nhỏ (thuyền rồng, voi chiến, thuyền giặc) đứng trên đám mây của tầng `tier`, chân hình chìm trong mây; `tall` là chiều cao, `base` là bề ngang đám mây, so với bề ngang hình */
const Scene = ({ at, art, tall, base = 1.1, width, level, tier }: { at: string; art: ImageSourcePropType; tall: number; base?: number; width: number; level: number; tier: number }) => (
  <>
    <Image source={art} style={{ position: 'absolute', left: 0, bottom: 0, width, height: width * tall }} resizeMode="contain" accessibilityIgnoresInvertColors />
    <Isle name="boat" at={at} level={level} tier={tier + 1} width={width * base} style={{ left: (width * (1 - base)) / 2, top: -width * base * 0.1 }} />
  </>
);

// ---------------------------------------------------------------------- chuyển động
/** Một nhịp (ms) của năm tầng mây; mây nhỏ đi nhịp 100, thuyền nhịp 200. Mây trôi chậm nên mắt vẫn thấy liền, mà màn hình không phải vẽ lại 60 – 144 lần mỗi giây */
const TICK = TOUCH ? 100 : 50;
/** Mốc bắt đầu chung: mỗi lần chuyển mục là một màn mới, mây vẫn trôi tiếp từ chỗ cũ chứ không giật về đầu */
let epoch = 0;
/**
 * Chuyển động lặp, mỗi `tick` ms đổi chỗ một lần. `done`: phần đường đã đi lúc bắt đầu; `late`: trễ bao nhiêu ms.
 * Mức 2 do bộ phối ảnh của trình duyệt chạy. Mức 1 (`beat`) do đồng hồ của trang đặt chỗ: máy vẽ bằng CPU mà để trình duyệt chạy thì hễ trên trang có thứ khác chuyển động
 * (vòng thẻ 3D của trang chủ), mọi đám mây bị vẽ lại 60 lần mỗi giây dù chưa tới nhịp.
 */
function useLoop(list: Keyframe[] | null, ms: number, { tick = TICK, done = 0, late = 0, beat = false } = {}) {
  const ref = useRef<ViewInstance | null>(null), key = list ? JSON.stringify(list) : '';
  // trước khi trình duyệt vẽ, để màn mới không nháy một khung hình ở vị trí đầu
  useLayoutEffect(() => {
    const el = dom(ref.current);
    if (!key || !el?.animate) return undefined;
    const ticks = Math.round(ms / tick), run = el.animate(JSON.parse(key) as Keyframe[], { duration: ticks * tick, iterations: Infinity, easing: beat ? 'linear' : `steps(${ticks}, end)` });
    // mốc rơi đúng lưới 200 ms của trang (10/12/2026): mọi nhịp mây (50, 100, 200 ms) trùng nhịp các hình trang trí chạy `sync` (Loop), trình duyệt ghép ít khung hơn
    epoch ||= Math.floor(performance.now() / 200) * 200;
    const start = epoch - Math.round(done * ticks) * tick;
    if (beat) {
      const go = (): void => { run.currentTime = performance.now() - start; };
      run.pause();
      go();
      let t = setTimeout(() => { t = setInterval(go, tick); }, late);
      return () => { clearInterval(t); run.cancel(); };
    }
    if (document.timeline) run.startTime = start + late; // Chrome trước bản 84 chưa có document.timeline: mây vẫn trôi, chỉ không nối tiếp khi chuyển mục
    return () => run.cancel();
  }, [key, ms, tick, done, late, beat]);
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
  const ref = useLoop(gear ? glide(from, from - far) : null, (far / v) * 1000, { tick: 100, done: (from - x * width) / far, late: y ? LATE : 0, beat: gear === 1 });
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

// ---------------------------------------------------------------------- đường huy chương ở lề trái
/** Hình của bốn mốc, cùng thứ tự với `MARKS`, và cỡ huy chương ở tỉ lệ 1 */
const MEDALS = [WORKSPACE_BG.huyChuong1258, WORKSPACE_BG.huyChuong1285, WORKSPACE_BG.huyChuong1288, WORKSPACE_BG.saoVang] as const, MEDAL = 84;
/** Dải băng có chữ, chính giữa ở (x, y) */
const Ribbon = ({ text, state, level, k, x = 0, y }: { text: string; state: StepState; level: number; k: number; x?: number; y: number }) => {
  const w = Math.ceil(150 * k), h = Math.ceil(32 * k);
  return <Picture id={`bang${level}${state}${text}`} w={w} h={h} style={{ left: x - w / 2, top: y - h / 2 }} paint={(c) => { c.translate(w / 2, h / 2); c.scale(k, k); paintRibbon(c, text, state); }} />;
};
/** Một mốc như trên bản đồ màn chơi, đứng trước đám mây của tầng `i`: đã xong thì băng đỏ và hào quang, chưa tới thì băng trắng và ổ khóa. `drop`: huy chương em vừa được, rơi xuống khi mây mở ra */
const Step = ({ i, mark, won, level, k, band, drop }: { i: number; mark: number; won: boolean; level: number; k: number; band: number; drop: boolean }) => {
  const box = useRef<ViewInstance | null>(null), d = MEDAL * k * (mark === 3 ? 0.9 : 1), lock = Math.ceil(26 * k);
  useLayoutEffect(() => {
    if (drop) dom(box.current)?.animate?.([{ opacity: 0, transform: 'translate3d(0, -70px, 0)' }, { opacity: 1, transform: 'translate3d(0, 6px, 0)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 560, delay: PASS_MS * 0.8, easing: 'ease-in', fill: 'backwards' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View ref={box} testID={`sky-medal-${mark}`}>
      {won ? <View style={[{ position: 'absolute', left: -67 * k, top: -104 * k, width: 134 * k, height: 134 * k }, css({ backgroundImage: `radial-gradient(closest-side, rgba(255, 240, 170, ${SKIES[level].stars ? 0.6 : 0.95}) 45%, rgba(255, 240, 170, 0))` })]} /> : null}
      <Isle name="step" level={level} tier={i + 1} width={148 * k} style={{ left: -74 * k, top: -24 * k }} />
      <Image source={MEDALS[mark]} style={{ position: 'absolute', left: -d / 2, top: -0.95 * d, width: d, height: d }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <Ribbon text={MARKS[mark]} state={won ? 'won' : 'next'} level={level} k={band} y={9 * k} />
      {won ? null : <Picture id={`khoa${level}.${mark}`} w={lock} h={lock} style={{ left: 33 * k - lock / 2, top: -18 * k - lock / 2 }} paint={(c) => { c.translate(lock / 2, lock / 2); c.scale(0.85 * k, 0.85 * k); paintLock(c); }} />}
    </View>
  );
};
/** Chuỗi ngọc từ mốc này lên mốc trên: lệch ngang `dx`, từ độ cao `from` tới `to` */
const Pearls = ({ at, dx, from, to, walked, k }: { at: string; dx: number; from: number; to: number; walked: boolean; k: number }) => {
  const r = 6 * k, left = Math.min(0, dx) - r;
  if (to - from < 4 * k) return null;
  return <Picture id={`ngoc${at}.${walked}.${dx.toFixed(1)}.${from.toFixed(1)}`} w={Math.ceil(Math.abs(dx) + 2 * r)} h={Math.ceil(to - from + 2 * r)} style={{ left, top: -to - r }} paint={(c) => { c.translate(-left, to + r); c.scale(k, k); paintPearls(c, dx / k, from / k, to / k, walked); }} />;
};

// ---------------------------------------------------------------------- bầu trời
/** Giờ của máy cho mặt trời / mặt trăng: một đồng hồ chung cho cả trang, đổi mỗi phút (không chạy hoạt ảnh nên máy yếu, điện thoại đều nhẹ) */
const dayClock = (() => {
  let now = skyClock(new Date());
  const subs = new Set<() => void>();
  let timer: ReturnType<typeof setInterval> | null = null;
  const tick = (): void => {
    const next = skyClock(new Date());
    if (next.part !== now.part || next.side !== now.side || Math.abs(next.rise - now.rise) >= 0.01) { now = next; subs.forEach((f) => f()); }
  };
  return {
    get: () => now,
    on: (f: () => void) => {
      subs.add(f);
      if (!timer) { tick(); timer = setInterval(tick, 60_000); }
      return () => { subs.delete(f); if (!subs.size && timer) { clearInterval(timer); timer = null; } };
    },
  };
})();
const useDayClock = () => useSyncExternalStore(dayClock.on, dayClock.get, dayClock.get);

const SIDE_STARS = [[0.12, 0.16, 1.6], [0.3, 0.06, 1.2], [0.52, 0.2, 1.4], [0.7, 0.08, 1.8], [0.88, 0.22, 1.2], [0.2, 0.42, 1.1], [0.62, 0.4, 1.3], [0.92, 0.5, 1.5]] as const;
const CRATERS = [[-0.32, -0.18, 0.2], [0.26, 0.12, 0.15], [-0.05, 0.36, 0.11], [0.34, -0.3, 0.08]] as const;
/** cụm mây của khoảng trời trong cột: tâm (phần bề ngang, phần chiều cao dải mây) và bán kính (phần bề ngang) */
const SIDE_CLOUDS = [[0.06, 0.95, 0.16], [0.24, 0.78, 0.17], [0.46, 0.9, 0.2], [0.68, 0.74, 0.15], [0.88, 0.92, 0.19]] as const;
const SIDE_CLOUD_FADE = 'linear-gradient(180deg, #000 0%, #000 52%, rgba(0, 0, 0, 0) 100%)';
/** lề trong của cột Mục học tập: mây chạm sát hai mép cột (không đè viền đỏ bên phải) */
const SIDE_PAD = 11;
/**
 * Mặt trời / trăng trong cột Mục học tập (13/12/2026): trang có cột thì nội dung rộng che gần hết bầu trời phía sau (trang bản đồ), nên mặt trời theo giờ
 * nằm ở khoảng trời trống dưới các mục của cột – luôn nhìn thấy. Buổi sáng ở bên trái (đông) lên dần, chiều ở bên phải (tây) hạ dần, đêm là trăng tròn có
 * sao. Chỉ là các ô tròn đứng yên (không hoạt ảnh, không SVG) nên máy yếu và điện thoại đều nhẹ.
 */
export function SideSky({ width, height }: { width: number; height: number }) {
  const clock = useDayClock(), light = DAY_LIGHT[clock.part], night = clock.body === 'moon';
  const r = Math.min(34, height * 0.2), cx = width * (clock.side === 'left' ? 0.3 : 0.7), cy = height * (0.7 - 0.42 * clock.rise);
  const halo = r * light.halo, topFade = `linear-gradient(180deg, rgba(0, 0, 0, 0) ${Math.round(halo - cy)}px, #000 ${Math.round(halo - cy + 28)}px)`;
  const say = night ? 'Đêm trăng tròn' : clock.part === 'sang' ? 'Buổi sáng: mặt trời mọc ở phía đông' : clock.part === 'trua' ? 'Buổi trưa: mặt trời lên cao' : 'Buổi chiều: mặt trời ngả về phía tây';
  const dot = (x: number, y: number, rr: number, style: ViewStyle = {}): ViewStyle => ({ position: 'absolute', left: x - rr, top: y - rr, width: rr * 2, height: rr * 2, borderRadius: rr, ...style });
  return (
    <View pointerEvents="none" testID="side-sky" accessible accessibilityRole="image" accessibilityLabel={say} style={{ width, height, flexShrink: 0 }}>
      {/* quầng sáng không phủ lên mục cuối của cột: mờ dần ở mép trên khoảng trời */}
      <View style={[dot(cx, cy, halo), css({ backgroundImage: `radial-gradient(closest-side, ${light.glow} 0%, ${light.glow}${night ? 'aa' : '88'} 36%, ${light.glow}00 100%)`,
        ...(halo > cy ? { WebkitMaskImage: topFade, maskImage: topFade } : {}) })]} />
      {night ? SIDE_STARS.map(([x, y, rr], i) => <View key={i} style={dot(x * width, y * height, rr + 0.6, { backgroundColor: '#ffd75e', opacity: 0.95 })} />) : null}
      {night ? (
        <View testID="side-moon">
          <View style={dot(cx, cy, r * 1.12, { backgroundColor: '#fffaf0', opacity: 0.5 })} />
          <View style={dot(cx, cy, r, { backgroundColor: light.disc })} />
          {CRATERS.map(([dx, dy, rr], i) => <View key={i} style={dot(cx + dx * r, cy + dy * r, rr * r, { backgroundColor: '#efe6cc', opacity: 0.6 })} />)}
        </View>
      ) : (
        <View testID="side-sun">
          {[[1.57, 0.26], [1.22, 0.45], [1, 1]].map(([z, o]) => <View key={z} style={dot(cx, cy, r * z, { backgroundColor: light.disc, opacity: o })} />)}
        </View>
      )}
      {/* cụm mây trắng ở dưới, mờ dần xuống chân: mặt trời buổi sớm / buổi tối mọc lên từ sau mây */}
      <View style={[{ position: 'absolute', left: -SIDE_PAD, right: -SIDE_PAD, bottom: 0, height: height * 0.42, overflow: 'hidden' }, css({ WebkitMaskImage: SIDE_CLOUD_FADE, maskImage: SIDE_CLOUD_FADE })]}>
        {SIDE_CLOUDS.map(([x, y, rr], i) => <View key={i} style={dot(x * (width + 2 * SIDE_PAD), y * height * 0.42, rr * width, { backgroundColor: '#ffffff', opacity: 0.94 })} />)}
      </View>
    </View>
  );
}

interface SkyProps { level: number; inset: number; bus: SkyBus; home?: boolean; hero?: boolean }
/** Chiều cao cảnh ở màn trước: màn mới dựng đúng ngay, không phải dựng hai lần */
let lastTall = 0;
/** Bầu trời của một bậc; `inset` là bề ngang cột mục học tập bên trái (nếu có); `home` là trang công khai, `hero` là trang có khung đầu trang (trang chủ) */
const CloudSky = memo(function CloudSky({ level, inset, bus, home = false, hero = false, gear }: SkyProps & { gear: Gear }) {
  const { width, height } = useWindowDimensions(), rise = useContext(SkyContext)?.rise;
  const phone = width < 760, k = scaleOf(width), tone = SKIES[level];
  const [max, setMax] = useState(bus.max);
  // chiều cao cảnh: đo ngay lần đầu; về sau chờ 0,25 giây cho yên, và chỉ vẽ lại khi cao hơn hoặc thấp hơn hẳn (thanh địa chỉ trên điện thoại ẩn hiện liên tục)
  const [h, setH] = useState(lastTall);
  useEffect(() => { lastTall = h; }, [h]);
  const box = useRef<ViewInstance | null>(null), settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fit = (tall: number): void => setH((old) => (tall > old || tall < old - 130 ? Math.round(tall) : old));
  useLayoutEffect(() => { fit(dom(box.current)?.clientHeight ?? 0); return () => { if (settle.current) clearTimeout(settle.current); }; }, []);

  // thuyền và Hoàng thành nằm giữa lề trống hai bên nội dung để không bị thẻ che; lề quá hẹp thì Hoàng thành lên tầng mây xa, cạnh tiêu đề trang, không có thuyền
  const avail = width - inset - BAR, room = (avail - Math.min(max, avail)) / 2 + PAGE_PAD, roomy = room >= 92;
  const seat = home ? 4 : SKIES.length - 1 - level; // tầng mây có thuyền rồng
  const boatW = Math.max(62, Math.min(300 * k, room - 16) * (0.68 + seat * 0.08));
  // lề đủ rộng và cửa sổ không quá thấp: bên trái là đường huy chương, bên phải là voi chiến (1258) và thuyền giặc mắc cọc Bạch Đằng (1288) dưới chân Hoàng thành
  const rich = roomy && h >= 470, voiW = Math.min(200 * k, room - 12), cocW = Math.min(215 * k, room - 12);
  // `m`: cỡ huy chương; `band`: cỡ dải băng, chữ không nhỏ hơn 12 px. Các mốc lệch trái, lệch phải xen kẽ quanh thuyền; cửa sổ thấp thì bớt lệch để chuỗi ngọc không nằm ngang
  const m = Math.min(1.15 * k, room / 130, h / 790), band = Math.max(0.8, m), sway = Math.min(room * 0.15, room / 2 - 48 * band, 46 * m, (h * 0.18 - 118 * m) * 1.1);
  const node = (i: number): number => inset + room / 2 + (i === seat ? 0 : i % 2 ? sway : -sway);
  const over = (i: number): number => (i === seat ? boatW * 0.57 : MEDAL * 0.96 * m) + 8 * m, under = (i: number): number => (i === seat ? boatW * 0.06 : 0) + 17 * m + 13 * band;
  const spire = phone ? 80 : 112;
  const townW = roomy ? 430 * k : 250, townAt = roomy ? 1 : 0, townX = roomy ? room / 2 : 60 + townW / 2;
  // mặt trời / mặt trăng theo giờ: buổi sáng và đầu đêm ở lề trái (hướng đông), chiều và sau nửa đêm ở lề phải (hướng tây); lên cao nhất lúc trưa / nửa đêm
  const clock = useDayClock(), light = DAY_LIGHT[clock.part], night = clock.body === 'moon';
  // 13/12/2026: nằm cao, trên tầng mây xa (trước đây thấp quá, mây và huy chương che gần hết); trang có cột Mục học tập thì mặt trời / trăng ở trong cột (SideSky).
  // Trang công khai (trang chủ, Điều khoản, Câu hỏi thường gặp – người dùng: "áp dụng cho toàn bộ"): thanh đầu nằm thẳng trên trời, logo bên trái, nút bên phải
  // che mất góc trời, nên mặt trời / trăng ở khoảng trời trống của hàng thanh đầu: sáng ở một phần tư bên trái, chiều và tối ở một phần tư bên phải
  // (điện thoại: hàng thanh đầu chỉ còn trống giữa logo và lá cờ – mặt trời / trăng nhỏ hơn, sáng lệch trái, chiều tối lệch phải trong khoảng đó)
  const pub = home;
  const sunX = pub ? width * (phone ? (clock.side === 'left' ? 0.25 : 0.36) : clock.side === 'left' ? 0.25 : 0.75)
    : clock.side === 'left' ? (phone ? width * 0.13 : inset + (roomy ? room / 2 : 60)) : (phone ? width * 0.87 : width - BAR - townX);
  const sun = pub ? { cx: sunX, cy: (phone ? 40 : 50) - (phone ? 6 : 10) * clock.rise, r: (phone ? 20 : 30) * (night ? 0.92 : 1) }
    : { cx: sunX, cy: h * (0.115 - 0.055 * clock.rise), r: (roomy || phone ? 64 : 52) * k * (night ? 0.9 : 1) };
  const disc = inset === 0;

  // năm tầng mây, rồi những thứ đi cùng tầng của mình: Hoàng thành, thuyền, voi, thuyền giặc, tháp, bốn mốc huy chương (9 + i)
  const layers = useRef<Array<ViewInstance | null>>([]);
  /** Khung đầu trang có cảnh riêng, cuộn qua rồi mới hiện cảnh hai bên */
  const [shown, setShown] = useState(!hero);
  useLayoutEffect(() => {
    const move = (y: number): void => {
      if (hero) setShown(y > height * 0.8);
      layers.current.forEach((v, i) => { const el = dom(v); if (el) el.style.transform = gear === 2 && !TOUCH ? `translate3d(0, ${-liftAt([0, 1, 2, 3, 4, townAt, seat, 3, 4, 0, 1, 2, 3, 4][i], y) * k}px, 0)` : ''; });
    };
    const on = { move, room: setMax };
    bus.on = on;
    setMax(bus.max);
    move(bus.y);
    return () => { if (bus.on === on) bus.on = null; };
  }, [bus, gear, k, townAt, seat, hero, height]);
  const hold = (i: number) => (el: ViewInstance | null): void => { layers.current[i] = el; };
  const follow = gear === 2 ? LIFT : null;
  const bob = useLoop(gear ? BOB : null, 7200, { tick: 200, late: LATE, beat: gear === 1 });
  return (
    <View ref={box} pointerEvents="none" {...HIDDEN} testID={home ? 'home-sky' : 'student-page-bg'} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: tone.tiers[4] }]}
      onLayout={(e) => { const tall = e.nativeEvent.layout.height; if (settle.current) clearTimeout(settle.current); if (h) settle.current = setTimeout(() => fit(tall), 250); else fit(tall); }}>
      {h ? (
        <View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: h }, css({ backgroundImage: `linear-gradient(180deg, ${tone.sky[0]} 0%, ${tone.sky[1]} 26%, ${tone.sky[2]} 60%)` })]}>
          {/* đêm: trời phía trên ngả xanh đêm nhẹ, tầng mây vẫn sáng – trang không tối đi */}
          {night && !tone.stars ? <View testID="sky-night" style={[StyleSheet.absoluteFill, css({ backgroundImage: 'linear-gradient(180deg, rgba(29, 50, 119, 0.4) 0%, rgba(29, 50, 119, 0) 62%)' })]} /> : null}
          {/* quầng sáng lớn quanh mặt trời / trăng: trăng đêm rọi sáng cả góc trời */}
          {disc ? <View style={[{ position: 'absolute', left: sun.cx - sun.r * light.halo, top: sun.cy - sun.r * light.halo, width: sun.r * light.halo * 2, height: sun.r * light.halo * 2, borderRadius: sun.r * light.halo },
            css({ backgroundImage: `radial-gradient(closest-side, ${light.glow} 0%, ${light.glow}${night ? 'aa' : '88'} 34%, ${light.glow}00 100%)` })]} /> : null}
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} testID="sky-sun" accessibilityLabel={night ? 'Trăng tròn' : 'Mặt trời'}>
            {tone.stars || night ? Array.from({ length: tone.stars ? 70 : 46 }, (_, i) => <Circle key={i} cx={`${(i * 137.5) % 100}%`} cy={`${(i * 53.7) % (tone.stars ? 40 : 30)}%`} r={1 + (i % 3) * 0.8} fill="#fff6d8" opacity={0.5 + (i % 5) * 0.1} />) : null}
            {!disc ? null : night ? (
              <G testID="sky-moon">
                <Circle cx={sun.cx} cy={sun.cy} r={sun.r * 1.12} fill="#fffaf0" opacity={0.5} />
                <Circle cx={sun.cx} cy={sun.cy} r={sun.r} fill={light.disc} />
                {/* vết trên mặt trăng (nhạt), trăng luôn tròn */}
                {[[-0.32, -0.18, 0.2], [0.26, 0.12, 0.15], [-0.05, 0.36, 0.11], [0.34, -0.3, 0.08]].map(([dx, dy, rr], i) => (
                  <Circle key={i} cx={sun.cx + dx * sun.r} cy={sun.cy + dy * sun.r} r={rr * sun.r} fill="#efe6cc" opacity={0.55} />
                ))}
              </G>
            ) : (
              <G fill={light.disc}>{[[1.57, 0.26], [1.22, 0.45], [1, 1]].map(([z, o]) => <Circle key={z} cx={sun.cx} cy={sun.cy} r={sun.r * z} opacity={o} />)}</G>
            )}
          </Svg>
          {gear === 2 ? TIERS.map((_, i) => <Tier key={i} i={i} level={level} k={k} hold={hold(i)} />) : <Picture id={`tang${level}`} w={span(width)} h={h} most={1.5} paint={(c, s) => paintTiers(c, tone, span(width), h, k, s)} />}
          {/* hai đám thấp chỉ dành cho mức 1, khi các tầng mây đứng yên; màn hẹp thì thẻ nội dung che gần hết nên bỏ */}
          {DRIFT.map((d, i) => (d[0] === 'wisp' && (gear !== 1 || phone) ? null : <Drifter key={i} i={i} level={level} h={h} k={k} gear={gear} />))}
          <View style={[StyleSheet.absoluteFill, hero ? css({ opacity: shown ? 1 : 0, transition: 'opacity 0.45s ease-out' }) : null]}>
            {home ? null : (
              <View ref={hold(9)} testID="sky-tower" style={[{ position: 'absolute', left: phone ? width - 34 : inset + (width - inset) * 0.54, top: spire + 8, width: spire * 0.29, height: 0 }, follow]}>
                <Image source={WORKSPACE_BG.thapPhoMinh} style={{ position: 'absolute', left: 0, bottom: 0, width: spire * 0.29, height: spire }} resizeMode="contain" accessibilityIgnoresInvertColors />
                <Isle name="foot" level={level} tier={1} width={spire * 0.8} style={{ left: -spire * 0.25, top: -spire * 0.1 }} />
              </View>
            )}
            {/* từ dưới lên: mốc trên che đầu chuỗi ngọc của mốc dưới khi các tầng mây nâng lên khác nhau */}
            {rich ? [4, 3, 2, 1].map((i) => (
              <View key={i} ref={hold(9 + i)} style={[{ position: 'absolute', left: node(i), top: TIER_TOP[i] * h, width: 0, height: 0 }, follow]}>
                {i > 1 || seat === 0 ? <Pearls at={`${level}.${i}`} dx={node(i - 1) - node(i)} from={over(i)} to={(TIER_TOP[i] - TIER_TOP[i - 1]) * h - under(i - 1)} walked={home || i > seat} k={m} /> : null}
                {i === seat ? null : <Step i={i} mark={(home ? 3 : 4) - i} won={home || i > seat} level={level} k={m} band={band} drop={!!rise && gear > 0 && i === seat + 1} />}
              </View>
            )) : null}
            {rich ? (
              <>
                <View ref={hold(7)} testID="sky-elephants" style={[{ position: 'absolute', right: BAR + (room - voiW) / 2, top: TIER_TOP[3] * h - 14 * k, width: voiW, height: 0 }, follow]}><Scene at="voi" art={WORKSPACE_BG.voiChien} tall={257 / 346} base={1.36} width={voiW} level={level} tier={3} /></View>
                <View ref={hold(8)} testID="sky-stakes" style={[{ position: 'absolute', right: BAR + (room - cocW) / 2, top: TIER_TOP[4] * h + 30 * k, width: cocW, height: 0 }, follow]}><Scene at="coc" art={WORKSPACE_BG.thuyenMacCoc} tall={334 / 420} base={1.36} width={cocW} level={level} tier={4} /></View>
              </>
            ) : null}
            {width >= 1000 && (roomy || !home) ? (
              <View ref={hold(5)} testID="sky-citadel" style={[{ position: 'absolute', right: townX - townW / 2, top: TIER_TOP[townAt] * h, width: townW, height: 0 }, follow]}>
                <Image source={HALL_ART.citadel} style={{ position: 'absolute', left: 0, bottom: 2, width: townW, height: (townW * 341) / 1024 }} resizeMode="contain" accessibilityIgnoresInvertColors />
                <Isle name="town" level={level} width={townW * 1.22} style={{ left: -townW * 0.11, top: -townW * 0.1 }} />
              </View>
            ) : null}
            {roomy ? (
              <View ref={hold(6)} testID="sky-boat" style={[{ position: 'absolute', left: inset + (room - boatW) / 2, top: TIER_TOP[seat] * h, width: boatW, height: 0 }, follow]}>
                <View ref={bob} style={[{ width: boatW, height: 0 }, gear ? MOVING : null]}>
                  <Scene at="rong" art={WORKSPACE_BG.thuyenRong} tall={216 / 384} width={boatW} level={level} tier={seat} />
                  {/* mốc em đang học */}
                  {rich && !home ? <Ribbon text={MARKS[level] ?? RANKS[level].name} state="here" level={level} k={seat ? band : Math.min(0.9 * band, (room - 4) / 146)} x={boatW / 2} y={boatW * 0.06 + 8 * m} /> : null}
                </View>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
});

/** Nền mây của trang; đổi bầu trời (lên bậc, xem trước ở Hồ sơ) thì trời mới hiện dần trên trời cũ. Ứng dụng cài trên máy chỉ có màu trời */
export const SkyStage = ({ level, inset, bus, home = false, hero = false }: SkyProps) => {
  const at: Place = home ? 'home' : 'student', { width } = useWindowDimensions(), calm = useReduceMotion(), gear = useGear(at);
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
    const t = setTimeout(() => { probed = true; gpu = probeGpu(); saveGpu(gpu); ears.forEach((f) => f()); }, 2500);
    return () => clearTimeout(t);
  }, [width]);
  useEffect(() => {
    if (now.at !== at) Object.assign(ride, { gaps: [], bad: 0, done: false });
    now = { at, gear };
    if (!WEB || !gear || watched.has(at + gear)) return;
    watched.add(at + gear);
    void watchRest(at, gear);
  }, [at, gear]);
  if (!WEB) return <View pointerEvents="none" {...HIDDEN} style={[StyleSheet.absoluteFill, { backgroundColor: SKIES[level].tiers[1] }]} />;
  return (
    <>
      {shown === level ? null : <CloudSky key={`cu${shown}`} level={shown} inset={inset} bus={bus} home={home} hero={hero} gear={gear} />}
      <View key={level} ref={top} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: shown === level ? 1 : 0 }]}><CloudSky level={level} inset={inset} bus={bus} home={home} hero={hero} gear={gear} /></View>
    </>
  );
};

// ---------------------------------------------------------------------- viền mây của chân trang
const edgeOf = (width: number, tall: number): number => Math.round(tall * Math.min(1, scaleOf(width) + 0.1));
/** Phần viền mây và thuyền chèo nằm chờm lên cuối trang; trang cuộn chừa thêm chừng này ở đáy để không che nội dung */
export const cloudEdgeHeight = (width: number): number => (WEB ? edgeOf(width, 96) : 0);
/**
 * Viền mây trên chân trang. `home`: tên chỗ đặt ở trang công khai (hai chỗ cùng hiện cần hai tên); `boat` = false thì không có thuyền chèo.
 * Chỉ vẽ ở màn đang xem: các màn đã qua vẫn nằm bên dưới, mà hình mây chỉ có một tấm, màn trước giữ tấm đó thì màn sau không có.
 */
export const CloudEdge = ({ home = '', boat: rowing = true }: { home?: string; boat?: boolean }) => {
  const { width } = useWindowDimensions(), here = useIsFocused();
  const level = useContext(SkyContext)?.level ?? 0, tall = cloudEdgeHeight(width), h = edgeOf(width, 74), z = (0.36 * h) / 74, w = span(width);
  // thuyền chèo mang cờ sáu chữ của Trần Quốc Toản lướt trên viền mây, từ trái sang phải
  const gear = useGear(home ? 'home' : 'student'), boat = h * 2, far = width + boat * 1.2, x = width * 0.3;
  const row = useLoop(gear && rowing && here ? glide(-boat * 1.1, width + boat * 0.1) : null, (far / 14) * 1000, { tick: 100, done: (x + boat * 1.1) / far, late: LATE / 2, beat: gear === 1 });
  if (!WEB || !here) return null;
  return (
    <View pointerEvents="none" {...HIDDEN} testID={home ? `home-clouds-${home}` : 'student-footer-clouds'} style={{ height: tall, marginTop: -tall }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: -48, bottom: 0, overflow: 'hidden' }}>
        <Picture id={`vien${home}${level}`} w={w} h={h} style={{ left: 0, bottom: 0 }} paint={(c, s) => paintStrip(c, TIERS[3], inkOf(SKIES[level], 4), z, s, -300 * z, -12 * z, w)} />
        {rowing ? (
          <View ref={row} testID="sky-rowers" style={[{ position: 'absolute', left: 0, bottom: h * 0.44, width: boat, height: 0, transform: [{ translateX: x }] }, gear ? MOVING : null]}>
            <Scene at={`cheo${home}`} art={WORKSPACE_BG.thuyenQuocToan} tall={310 / 440} base={1.2} width={boat} level={level} tier={4} />
          </View>
        ) : null}
      </View>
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
  const gear = useGear('student'), quick = gear < 2 || TOUCH, openMs = quick ? 800 : 1150, k = width < 760 ? 0.5 : 0.9;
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
