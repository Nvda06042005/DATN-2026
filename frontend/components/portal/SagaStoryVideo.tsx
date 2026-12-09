/**
 * Video "Rồng Con kể chuyện" – bước 1 · Nghe kể chuyện (01/12/2026). Người dùng gửi video mẫu (nhân vật robot bay vào giới thiệu, thẻ tiêu đề từng
 * phần trên nền trời mây, robot trò chuyện cạnh nhân vật, lời thuyết minh) cùng 8 tranh câu chuyện chặng Bình Lệ Nguyên: "làm thành video tương tự
 * nhưng là con rồng, video chi tiết, có thể skip".
 *
 * Video dựng ngay trên trang, không có tệp video: lấy câu chuyện của chặng (máy chủ gửi) và tranh của website.
 *   Mở đầu: trời mây, Rồng Con bay vào, tên chặng – Rồng Con đọc lời chào.
 *   Mỗi trang một chương: thẻ tiêu đề "Trang n/N" (Rồng Con bay ngang) → tranh của trang chuyển động chậm (tranh cảnh lia dọc / ngang, chân dung
 *   đứng cạnh Rồng Con như cảnh trò chuyện, bản đồ phóng chậm) – Rồng Con đọc đủ nguyên văn trang đó, phụ đề chạy theo từng câu.
 *   Kết: Rồng Con chào, nút Nhận nhiệm vụ / Xem lại.
 * Giọng Rồng Con: tệp MP3 tạo sẵn (`lib/story-voice.ts`). Có tạm dừng, chương trước / sau, bấm thanh tiến độ để nhảy chương, tắt tiếng, tắt phụ đề,
 * đọc từng trang. Phím: Space / K tạm dừng – phát, ← → chương trước / sau, M tắt tiếng, C phụ đề, S đổi tốc độ.
 * Bật giảm chuyển động: tranh đứng yên, Rồng Con không bay, vẫn có giọng và phụ đề.
 *
 * 09/12/2026 (người dùng: "cho 3-5 câu hỏi để tương tác ... đến cuối video thì có ngôi sao là biết đã xem xong. Video đó có thể tua x1, x2, và giờ video
 * đó không thể bỏ qua được như hồi trước"): bỏ nút Bỏ qua; chưa xem xong thì chỉ quay lại hoặc nhảy tới chương đã xem, không vượt lên trước; hết trang có
 * câu hỏi thì video dừng, em trả lời (máy chủ chấm, giải thích ngay) rồi mới xem tiếp; nút tốc độ x1 – x1,5 – x2 (giọng vẫn giữ cao độ).
 * Hết video thì màn cha báo máy chủ đã xem xong và hiện ngôi sao; đã có sao thì tua tự do.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, View, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BookOpen, Captions, CaptionsOff, Check, CircleHelp, Pause, Play, RotateCcw, SkipBack, SkipForward, Star, Volume2, VolumeX, X } from 'lucide-react-native';
import { reveal, useKeys } from '@/components/portal/SagaKit';
import { GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { Txt } from '@/components/ui';
import { useReduceMotion } from '@/hooks/use-motion';
import { buildChapters, clipUri, clock, cueAt, type Chapter } from '@/lib/story-voice';
import type { IconType } from '@/types/game';
import type { StageStory, StoryAnswer, StoryCheck, StoryPage } from '@/types/saga';

/** Tranh của một trang: `scene` tranh cảnh (lấp khung, lia chậm), `portrait` chân dung nền trong suốt, `map` bản đồ (hiện trọn) */
export type StoryArt = { src: ImageSourcePropType; fit: 'scene' | 'portrait' | 'map'; aspect: number };
type Props = {
  code: string; story: StageStory; stageTitle: string; place: string; dateLabel: string; order: number; campaignNo: number;
  artOf: (page: StoryPage) => StoryArt;
  /** câu hỏi xen giữa (không có đáp án) và câu em đã trả lời */
  checks: StoryCheck[]; answers: Record<string, StoryAnswer>;
  /** gửi câu trả lời cho máy chủ chấm; null khi lỗi mạng (đã báo lỗi ở màn cha) */
  onAnswer: (check: StoryCheck, choice: string) => Promise<StoryAnswer | null>;
  /** em đã xem / đọc xong câu chuyện này (có sao): tua tự do */
  watched: boolean;
  /** hết video (mọi câu hỏi đã trả lời) */
  onEnded: () => void;
  /** chuyển sang đọc từng trang */
  onRead: () => void;
};
type Status = 'poster' | 'playing' | 'paused' | 'quiz' | 'ended';
type AV = Animated.Value;
/** Tốc độ phát: x1, x1,5, x2 */
export const RATES = [1, 1.5, 2] as const;
export type Rate = (typeof RATES)[number];
export const rateText = (r: number): string => `x${String(r).replace('.', ',')}`;

const PREF_KEY = 'donga_story_video';
function readPref(): { muted: boolean; cc: boolean; rate: Rate } {
  try {
    const v = typeof window !== 'undefined' ? JSON.parse(window.localStorage.getItem(PREF_KEY) ?? '{}') as { muted?: boolean; cc?: boolean; rate?: number } : {};
    const r = Number(v.rate ?? 1);
    return { muted: v.muted === true, cc: v.cc !== false, rate: (RATES as readonly number[]).includes(r) ? (r as Rate) : 1 };
  } catch { return { muted: false, cc: true, rate: 1 }; }
}
function writePref(p: { muted: boolean; cc: boolean; rate: Rate }): void {
  try { if (typeof window !== 'undefined') window.localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch { /* chế độ riêng tư: bỏ qua việc ghi nhớ */ }
}
/** Chương xa nhất em đã xem tới của một chặng (giữ trên máy, để tải lại trang vẫn quay lại được những đoạn đã xem) */
const reachKey = (code: string): string => `donga_story_reach_${code}`;
function readReach(code: string): number {
  try { return Math.max(0, Number(typeof window !== 'undefined' ? window.localStorage.getItem(reachKey(code)) ?? 0 : 0) || 0); } catch { return 0; }
}
function writeReach(code: string, n: number): void {
  try { if (typeof window !== 'undefined') window.localStorage.setItem(reachKey(code), String(n)); } catch { /* chế độ riêng tư */ }
}

/** Ô câu hỏi xen giữa video / bài đọc: chọn một phương án, máy chủ chấm, hiện đúng / sai và lời giải thích rồi em bấm Xem tiếp */
export const StoryQuestion: React.FC<{ check: StoryCheck; no: number; total: number; answer: StoryAnswer | null; busy: boolean; onPick: (choice: string) => void; onNext: () => void; nextLabel: string }> = ({ check, no, total, answer, busy, onPick, onNext, nextLabel }) => {
  const still = useReduceMotion();
  // câu hỏi vừa hiện, rồi lời giải vừa hiện: điện thoại màn thấp thì cuộn ít nhất để thấy trọn, em không phải tự kéo xuống tìm (màn đủ cao thì đứng yên)
  useEffect(() => {
    const t = setTimeout(() => reveal(`story-check-${check.id}`, 'near', still), 80);
    return () => clearTimeout(t);
  }, [check.id, still]);
  const answered = Boolean(answer);
  useEffect(() => {
    if (!answered) return undefined;
    const t = setTimeout(() => reveal('story-check-feedback', 'near', still), 80);
    return () => clearTimeout(t);
  }, [answered, still]);
  useKeys((k) => {
    if (answer) { if (k === 'Enter') onNext(); return; }
    const o = check.options[Number(k) - 1];
    if (o && !busy) onPick(o.id);
  });
  return (
    <View style={{ gap: 10 }} testID={`story-check-${check.id}`} accessibilityLiveRegion="polite">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ backgroundColor: S.red, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <CircleHelp size={14} color="#ffffff" />
          <Txt f="heavy" size={12} color="#ffffff" style={{ letterSpacing: 0.6 }}>CÂU HỎI {no}/{total}</Txt>
        </View>
        <Txt size={12.5} color={S.muted}>Trả lời rồi xem tiếp nhé</Txt>
      </View>
      <Txt f="displayHeavy" size={18.5} color={S.ink} accessibilityRole="header" style={{ lineHeight: 26 }}>{check.prompt}</Txt>
      {check.options.map((o, i) => {
        const chosen = answer?.chosen === o.id, right = answer?.correct_id === o.id;
        const tone = !answer ? { line: S.line2, bg: S.white } : right ? { line: S.greenDeep, bg: S.greenSoft } : chosen ? { line: S.red, bg: S.mint } : { line: S.line, bg: '#f4f8fa' };
        return (
          <Pressable key={o.id} onPress={() => onPick(o.id)} disabled={Boolean(answer) || busy} accessibilityRole="button" testID={`story-option-${o.id}`}
            accessibilityLabel={`${i + 1}. ${o.text}${answer ? (right ? ', đáp án đúng' : chosen ? ', em đã chọn, chưa đúng' : '') : ''}`}
            style={({ pressed }) => ({ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 2,
              borderBottomWidth: answer || pressed ? 2 : 4, borderColor: tone.line, backgroundColor: tone.bg, opacity: busy && !answer ? 0.7 : 1 })}>
            <Txt f="heavy" size={15} color={S.muted} style={{ width: 12 }}>{i + 1}</Txt>
            <Txt f="bold" size={16} color={S.ink} style={{ flex: 1 }}>{o.text}</Txt>
            {answer && right ? <Check size={20} color={S.greenDeep} strokeWidth={3} /> : answer && chosen ? <X size={20} color={S.red} strokeWidth={3} /> : null}
          </Pressable>
        );
      })}
      {answer ? (
        <View style={{ gap: 10, borderRadius: 14, padding: 12, backgroundColor: answer.ok ? S.greenSoft : S.goldSoft, borderWidth: 2, borderColor: answer.ok ? S.greenDeep : S.goldDeep }} testID="story-check-feedback">
          <Txt f="heavy" size={16} color={answer.ok ? S.greenInk : S.goldInk}>{answer.ok ? 'Chính xác!' : 'Chưa đúng rồi.'}</Txt>
          <Txt size={15} color={S.ink} style={{ lineHeight: 22 }}>{answer.explain}</Txt>
          <GameButton title={nextLabel} icon={Play} size="md" onPress={onNext} testID="story-check-next" style={{ alignSelf: 'flex-start' }} />
        </View>
      ) : null}
    </View>
  );
};

/** Nút tốc độ phát: x1 → x1,5 → x2 */
const SpeedBtn: React.FC<{ rate: Rate; onPress: () => void }> = ({ rate, onPress }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Tốc độ ${rateText(rate)}, bấm để đổi`} testID="video-speed" hitSlop={4}
    style={({ pressed }) => ({ minWidth: 56, height: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10,
      backgroundColor: rate === 1 ? S.white : S.goldSoft, borderWidth: 2, borderColor: rate === 1 ? S.line2 : S.goldDeep, opacity: pressed ? 0.75 : 1 })}>
    <Txt f="heavy" size={15} color={S.ink} style={{ fontVariant: ['tabular-nums'] }}>{rateText(rate)}</Txt>
  </Pressable>
);

const DRAGON = {
  vui: AVATAR_ART['rong-con-vui'], raTran: AVATAR_ART['rong-con-ra-tran'], hocGia: AVATAR_ART['rong-con-hoc-gia'], dangYeu: AVATAR_ART['rong-con-dang-yeu'],
};
/** tranh trận mạc: Rồng Con đội mũ trụ */
const BATTLE_TITLE = /trận|đánh|giặc|lui quân|quân lệnh|phản công|chiến/i;

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
function between<T extends number | string>(t: AV, a: number, b: number, from: T, to: T): Animated.AnimatedInterpolation<T> {
  return t.interpolate<T>({ inputRange: [a, Math.max(a + 1, b)], outputRange: [from, to], extrapolate: 'clamp' });
}

// ---------------------------------------------------------------------- nền trời mây (cảnh mở đầu, thẻ tiêu đề, cảnh chân dung, kết)
const CLOUDS: Array<[number, number, number, number]> = [[0.04, 0.07, 0.2, 1], [0.34, 0.02, 0.15, 0.6], [0.66, 0.09, 0.19, 0.85], [0.86, 0.3, 0.13, 0.5], [0.16, 0.36, 0.11, 0.7]];
const Cloud: React.FC<{ w: number }> = ({ w }) => {
  const h = Math.round(w * 0.52);
  return (
    <Svg width={w} height={h}>
      <Ellipse cx={w * 0.5} cy={h * 0.78} rx={w * 0.48} ry={h * 0.2} fill="#d9eef8" />
      <Ellipse cx={w * 0.3} cy={h * 0.58} rx={w * 0.22} ry={h * 0.3} fill="#ffffff" />
      <Ellipse cx={w * 0.55} cy={h * 0.42} rx={w * 0.26} ry={h * 0.4} fill="#ffffff" />
      <Ellipse cx={w * 0.76} cy={h * 0.6} rx={w * 0.2} ry={h * 0.26} fill="#ffffff" />
      <Rect x={w * 0.1} y={h * 0.6} width={w * 0.8} height={h * 0.2} rx={h * 0.1} fill="#ffffff" />
    </Svg>
  );
};
const Sky: React.FC<{ w: number; h: number; t: AV; len: number; ground?: boolean; still: boolean }> = ({ w, h, t, len, ground = false, still }) => (
  <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8ccfee" />
          <Stop offset="0.62" stopColor="#d4edf7" />
          <Stop offset="1" stopColor="#fff2d8" />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={h} fill="url(#sky)" />
      {ground ? (
        <>
          <Path d={`M0 ${h * 0.8} Q ${w * 0.3} ${h * 0.72} ${w * 0.6} ${h * 0.78} T ${w} ${h * 0.76} L ${w} ${h} L 0 ${h} Z`} fill="#9fcb83" />
          <Path d={`M0 ${h * 0.86} Q ${w * 0.35} ${h * 0.8} ${w * 0.7} ${h * 0.86} T ${w} ${h * 0.84} L ${w} ${h} L 0 ${h} Z`} fill="#86b86c" />
        </>
      ) : null}
    </Svg>
    {CLOUDS.map(([x, y, s, speed], i) => (
      <Animated.View key={i} style={{ position: 'absolute', left: w * x, top: h * y, transform: [{ translateX: still ? 0 : between(t, 0, len, 0, -w * 0.09 * speed) }] }}>
        <Cloud w={Math.round(w * s)} />
      </Animated.View>
    ))}
  </View>
);

/** Rồng Con: nhún nhẹ khi đang kể (`bob` chạy vòng khi video phát) */
const Dragon: React.FC<{ art: ImageSourcePropType; size: number; bob: AV; still: boolean; label: string }> = ({ art, size, bob, still, label }) => (
  <Animated.Image source={art} accessibilityLabel={label} resizeMode="contain"
    style={{ width: size, height: size, transform: still ? [] : [
      { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.045] }) },
      { rotate: bob.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) },
    ] }} />
);

/** đường bay vào: lượn sóng rồi đứng lại ở vị trí cuối */
function flyIn(t: AV, dur: number, fromX: number, h: number, still: boolean) {
  if (still) return [] as Array<Record<string, unknown>>;
  return [
    { translateX: between(t, 0, dur, fromX, 0) },
    { translateY: t.interpolate({ inputRange: [0, dur * 0.25, dur * 0.5, dur * 0.75, dur], outputRange: [-h * 0.12, -h * 0.03, -h * 0.1, -h * 0.02, 0], extrapolate: 'clamp' }) },
    { rotate: between(t, 0, dur, fromX > 0 ? '-10deg' : '10deg', '0deg') },
  ];
}

const Subtitle: React.FC<{ text: string; w: number; left: number; right: number }> = ({ text, w, left, right }) => {
  const size = clamp(Math.round(w * 0.027), 13, 19);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, right, bottom: Math.round(w * 0.016) + 4, alignItems: 'center' }}>
      <View style={{ backgroundColor: 'rgba(28,16,8,0.76)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' }}>
        <Txt size={size} color="#ffffff" center numberOfLines={3} style={{ lineHeight: Math.round(size * 1.38) }} testID="video-subtitle">{text}</Txt>
      </View>
    </View>
  );
};

const IconBtn: React.FC<{ icon: IconType; label: string; onPress: () => void; testID: string; primary?: boolean; active?: boolean; disabled?: boolean }> = ({ icon: Icon, label, onPress, testID, primary = false, active = false, disabled = false }) => (
  <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} testID={testID} hitSlop={4}
    style={({ pressed }) => ({ width: primary ? 52 : 44, height: primary ? 52 : 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center',
      backgroundColor: primary ? S.red : active ? S.goldSoft : S.white, borderWidth: primary ? 0 : 2, borderColor: active ? S.goldDeep : S.line2, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 })}>
    <Icon size={primary ? 24 : 20} color={primary ? '#ffffff' : S.ink} strokeWidth={2.4} />
  </Pressable>
);

// ---------------------------------------------------------------------- khung video
export const StoryVideo: React.FC<Props> = ({ code, story, stageTitle, place, dateLabel, order, campaignNo, artOf, checks, answers, onAnswer, watched, onEnded, onRead }) => {
  const still = useReduceMotion();
  const chapters = useMemo(() => buildChapters(code, story), [code, story]);
  const starts = useMemo(() => { let s = 0; return chapters.map((c) => { const at = s; s += c.ms; return at; }); }, [chapters]);
  const total = useMemo(() => chapters.reduce((a, c) => a + c.ms, 0), [chapters]);
  const pages = story.pages.length;

  const [status, setStatus] = useState<Status>('poster');
  const [chap, setChap] = useState(0);
  const [cue, setCue] = useState(0);
  const [tick, setTick] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const pref = useMemo(readPref, []);
  const [muted, setMuted] = useState(pref.muted);
  const [cc, setCc] = useState(pref.cc);
  const [rate, setRate] = useState<Rate>(pref.rate);
  /** chương xa nhất đã xem: chưa có sao thì không nhảy vượt qua chương này */
  const [reach, setReach] = useState(() => Math.min(readReach(code), Math.max(0, chapters.length - 1)));
  /** câu hỏi đang hiện (video dừng ở cuối trang có câu hỏi) */
  const [quiz, setQuiz] = useState<StoryCheck | null>(null);
  const [asking, setAsking] = useState(false);

  const t = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const pos = useRef(0);
  const cueRef = useRef(0);
  const mutedRef = useRef(muted);
  const rateRef = useRef<Rate>(rate);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const audio = useRef<HTMLAudioElement | null>(null);
  const preload = useRef<HTMLAudioElement | null>(null);
  const free = watched; // đã có sao: tua tự do
  const canGo = (n: number): boolean => free || n <= reach;
  const reached = useCallback((n: number): void => {
    setReach((r) => { if (n <= r) return r; writeReach(code, n); return n; });
  }, [code]);
  /** câu hỏi chưa trả lời ngay sau chương trang `n` */
  const gateAfter = useCallback((n: number): StoryCheck | null => {
    const c = chapters[n];
    return c && c.kind === 'page' ? checks.find((x) => x.page === c.page + 1 && !answersRef.current[x.id]) ?? null : null;
  }, [chapters, checks]);

  const ensureAudio = useCallback((): HTMLAudioElement | null => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof window.Audio !== 'function') return null;
    if (!audio.current) { audio.current = new window.Audio(); audio.current.preload = 'auto'; }
    return audio.current;
  }, []);
  /** gọi trong thao tác bấm: trình duyệt (nhất là Safari) chỉ cho phát âm thanh bắt đầu từ một cử chỉ của người dùng */
  const prime = useCallback((n: number, ms: number): void => {
    const el = ensureAudio();
    const clip = chapters[n]?.clip;
    const uri = clip ? clipUri(clip.src) : null;
    if (!el || !uri || !clip || ms >= clip.ms) return;
    if (el.getAttribute('data-src') !== uri) { el.src = uri; el.setAttribute('data-src', uri); }
    el.muted = mutedRef.current;
    el.defaultPlaybackRate = rateRef.current; el.playbackRate = rateRef.current;
    try { el.currentTime = ms / 1000; } catch { /* chưa nạp xong: chương chạy sẽ đặt lại */ }
    el.play().catch(() => undefined);
  }, [chapters, ensureAudio]);

  const seek = useCallback((n: number, ms = 0): void => {
    const k = clamp(n, 0, chapters.length - 1);
    pos.current = ms; t.setValue(ms); setTick(ms);
    cueRef.current = cueAt(chapters[k], ms); setCue(cueRef.current);
    setChap(k); setNonce((x) => x + 1);
  }, [chapters, t]);

  // máy chạy của video: lấy thời gian từ thẻ audio (khi có giọng) hoặc đồng hồ (không có giọng / ứng dụng gốc)
  useEffect(() => {
    if (status !== 'playing') return undefined;
    const ch = chapters[chap];
    const el = ensureAudio();
    const uri = ch.clip && el ? clipUri(ch.clip.src) : null;
    let mode: 'audio' | 'clock' = el && uri && ch.clip && pos.current < ch.clip.ms ? 'audio' : 'clock';
    let alive = true, raf = 0, lastUi = 0, endedAt = 0;
    let waitingSince = Date.now();
    let base = { at: Date.now(), ms: pos.current };
    const toClock = (): void => { mode = 'clock'; base = { at: Date.now(), ms: pos.current }; el?.pause(); };
    if (mode === 'audio' && el && uri) {
      if (el.getAttribute('data-src') !== uri) { el.src = uri; el.setAttribute('data-src', uri); }
      el.muted = mutedRef.current;
      // đặt tốc độ sau khi đổi nguồn: nạp tệp mới thì trình duyệt trả tốc độ về defaultPlaybackRate
      el.defaultPlaybackRate = rate; el.playbackRate = rate;
      try { if (Math.abs(el.currentTime * 1000 - pos.current) > 250) el.currentTime = pos.current / 1000; } catch { /* đặt lại khi nạp xong */ }
      el.onended = () => { endedAt = Date.now(); };
      el.onerror = () => { if (alive) toClock(); };
      el.play().catch(() => { if (alive) toClock(); });
    } else if (el) el.pause();
    // nạp sẵn giọng của chương sau cho liền mạch
    const nextClip = chapters[chap + 1]?.clip;
    const nextUri = nextClip ? clipUri(nextClip.src) : null;
    if (nextUri && typeof window !== 'undefined' && typeof window.Audio === 'function') {
      const p = new window.Audio(); p.preload = 'auto'; p.src = nextUri; preload.current = p;
    }
    const frame = (): void => {
      if (!alive) return;
      const now = Date.now();
      let ms: number;
      if (mode === 'audio' && el) {
        if (endedAt) ms = (ch.clip?.ms ?? 0) + (now - endedAt) * rate;
        else if (!el.paused && el.readyState >= 2) { ms = el.currentTime * 1000; waitingSince = now; }
        else { ms = pos.current; if (now - waitingSince > 8000) toClock(); } // mạng chậm quá lâu: chạy tiếp bằng đồng hồ
      } else ms = base.ms + (now - base.at) * rate;
      pos.current = ms;
      t.setValue(ms);
      const ci = cueAt(ch, ms);
      if (ci !== cueRef.current) { cueRef.current = ci; setCue(ci); }
      if (now - lastUi > 200) { lastUi = now; setTick(ms); }
      if (ms >= ch.ms) {
        // hết một trang có câu hỏi chưa trả lời: dừng video, hiện câu hỏi
        const gate = gateAfter(chap);
        if (gate) { pos.current = ch.ms; setTick(ch.ms); setQuiz(gate); setStatus('quiz'); return; }
        if (chap + 1 < chapters.length) {
          reached(chap + 1);
          pos.current = 0; t.setValue(0); cueRef.current = 0; setCue(0); setTick(0); setChap(chap + 1);
        } else { setTick(ch.ms); setStatus('ended'); }
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); if (el) { el.onended = null; el.onerror = null; el.pause(); } };
  }, [status, chap, nonce, chapters, ensureAudio, t, rate, gateAfter, reached]);

  useEffect(() => {
    mutedRef.current = muted;
    rateRef.current = rate;
    if (audio.current) { audio.current.muted = muted; audio.current.defaultPlaybackRate = rate; audio.current.playbackRate = rate; }
    writePref({ muted, cc, rate });
  }, [muted, cc, rate]);
  // hết video: màn cha báo máy chủ đã xem xong và trao sao
  const endedRef = useRef(onEnded);
  endedRef.current = onEnded;
  useEffect(() => { if (status === 'ended') endedRef.current(); }, [status]);
  useEffect(() => () => {
    if (audio.current) { audio.current.pause(); audio.current.removeAttribute('src'); audio.current.load(); }
    preload.current = null;
  }, []);
  // Rồng Con nhún nhẹ khi đang kể
  useEffect(() => {
    if (still || status !== 'playing') { bob.stopAnimation(); bob.setValue(0); return undefined; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(bob, { toValue: 0, duration: 420, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [bob, still, status]);

  const play = (): void => {
    if (status === 'quiz') return;
    if (status === 'playing') { setStatus('paused'); return; }
    if (status === 'ended' || status === 'poster') { seek(0); prime(0, 0); setStatus('playing'); return; }
    prime(chap, pos.current); setStatus('playing');
  };
  const jump = (n: number): void => {
    const k = clamp(n, 0, chapters.length - 1);
    if (!canGo(k) || status === 'quiz') return; // chưa xem xong thì không vượt lên đoạn chưa xem
    if (status === 'playing') prime(k, 0);
    seek(k);
    if (status === 'ended' || status === 'poster') { prime(k, 0); setStatus('playing'); }
  };
  const prev = (): void => jump(pos.current > 3000 ? chap : chap - 1);
  const next = (): void => { if (chap + 1 < chapters.length) jump(chap + 1); };
  const speed = (): void => setRate((r) => RATES[(RATES.indexOf(r) + 1) % RATES.length]);
  /** trả lời câu hỏi đang hiện */
  const pick = async (choice: string): Promise<void> => {
    if (!quiz || asking || answers[quiz.id]) return;
    setAsking(true);
    try { await onAnswer(quiz, choice); } finally { setAsking(false); }
  };
  /** xem tiếp sau câu hỏi: sang chương sau (hoặc hết video) */
  const resume = (): void => {
    if (!quiz || !answersRef.current[quiz.id]) return;
    setQuiz(null);
    const more = gateAfter(chap);
    if (more) { setQuiz(more); return; } // trang có hai câu hỏi (phòng xa)
    if (chap + 1 < chapters.length) { reached(chap + 1); prime(chap + 1, 0); seek(chap + 1); setStatus('playing'); } else setStatus('ended');
  };
  useKeys((k) => {
    if (status === 'quiz') return; // câu hỏi tự nhận phím 1 – 3 và Enter
    if (k === ' ' || k === 'k' || k === 'K') play();
    else if (status === 'poster') return;
    else if (k === 'ArrowRight') next();
    else if (k === 'ArrowLeft') prev();
    else if (k === 'm' || k === 'M') setMuted((v) => !v);
    else if (k === 'c' || k === 'C') setCc((v) => !v);
    else if (k === 's' || k === 'S') speed();
  });

  const ch: Chapter = chapters[chap];
  const { w: W, h: H } = size;
  const elapsed = starts[chap] + Math.min(tick, ch.ms);
  const minutes = Math.max(1, Math.round(total / 60000));
  const chapterName = (c: Chapter): string => c.kind === 'intro' ? 'Mở đầu' : c.kind === 'outro' ? 'Kết thúc' : `Trang ${c.page + 1}/${pages}: ${c.title}`;

  // ---------------------------------------------------------------- cảnh của chương đang chạy
  const scene = (): React.ReactNode => {
    if (!W) return null;
    const frozen = status === 'poster';
    const len = ch.ms;
    if (ch.kind === 'intro' || frozen) {
      const d = Math.round(H * 0.56);
      const titleSize = clamp(Math.round(W * 0.062), 22, 52);
      const show = frozen ? 1 : between(t, 250, 800, 0, 1);
      return (
        <>
          <Sky w={W} h={H} t={t} len={len} still={still || frozen} />
          <Animated.View style={{ position: 'absolute', left: W * 0.06, top: H * 0.16, width: W * 0.58, gap: Math.round(H * 0.025), opacity: show,
            transform: frozen || still ? [] : [{ translateY: between(t, 250, 800, 14, 0) }] }}>
            <View style={{ alignSelf: 'flex-start', backgroundColor: S.red, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 }}>
              <Txt f="heavy" size={clamp(Math.round(W * 0.02), 10, 15)} color="#ffffff" style={{ letterSpacing: 1.2 }}>PHẦN {campaignNo} · CHẶNG {order}</Txt>
            </View>
            <Txt f="displayHeavy" size={titleSize} color={S.deep} numberOfLines={3} style={{ textShadowColor: '#ffffff', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } }} accessibilityRole="header">{stageTitle.toUpperCase()}</Txt>
            <Txt f="bold" size={clamp(Math.round(W * 0.025), 12, 19)} color={S.ink}>{place.trim() === stageTitle.trim() ? dateLabel : `${place} · ${dateLabel}`}</Txt>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: W * 0.63, top: H * 0.13, transform: frozen ? [] : flyIn(t, 1300, W * 0.5, H, still) as never }}>
            <Dragon art={DRAGON.vui} size={d} bob={bob} still={still || frozen} label="Rồng Con bay vào chào em" />
          </Animated.View>
        </>
      );
    }
    if (ch.kind === 'outro') {
      const d = Math.round(H * 0.56);
      return (
        <>
          <Sky w={W} h={H} t={t} len={len} still={still} />
          <Animated.View style={{ position: 'absolute', left: W * 0.07, top: H * 0.22, width: W * 0.56, gap: Math.round(H * 0.03), opacity: between(t, 150, 650, 0, 1) }}>
            <View style={{ alignSelf: 'flex-start', backgroundColor: S.red, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 6 }}>
              <Txt f="heavy" size={clamp(Math.round(W * 0.045), 18, 36)} color="#ffffff" style={{ letterSpacing: 2 }}>HẾT CHUYỆN</Txt>
            </View>
            <Txt f="displayHeavy" size={clamp(Math.round(W * 0.036), 16, 30)} color={S.deep}>Giờ mình cùng nhận nhiệm vụ nhé!</Txt>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: W * 0.62, top: H * 0.14, transform: flyIn(t, 1000, W * 0.4, H, still) as never }}>
            <Dragon art={DRAGON.dangYeu} size={d} bob={bob} still={still} label="Rồng Con chào tạm biệt" />
          </Animated.View>
        </>
      );
    }
    // chương trang: tranh của trang + thẻ tiêu đề phủ lên đầu chương
    const p = story.pages[ch.page];
    const art = artOf(p);
    const even = ch.page % 2 === 0;
    const body = ch.bodyAt;
    const dragonArt = art.fit === 'map' ? DRAGON.hocGia : BATTLE_TITLE.test(p.title) ? DRAGON.raTran : DRAGON.vui;
    let pic: React.ReactNode;
    let dragonBox: { left: number; top: number; size: number };
    if (art.fit === 'scene') {
      const zoom = 1.08;
      let iw = W * zoom, ih = iw / art.aspect;
      if (ih < H * zoom) { ih = H * zoom; iw = ih * art.aspect; }
      const tall = ih > H * 1.3;
      const x0 = tall ? -(iw - W) / 2 : -(iw - W) * (even ? 0.12 : 0.88), x1 = tall ? x0 : -(iw - W) * (even ? 0.88 : 0.12);
      const y0 = tall ? -(ih - H) * (even ? 0.18 : 0.78) : -(ih - H) / 2, y1 = tall ? -(ih - H) * (even ? 0.78 : 0.18) : y0;
      const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
      pic = (
        <>
          <Sky w={W} h={H} t={t} len={len} still />
          <Animated.Image source={art.src} resizeMode="cover" accessibilityLabel={`Tranh minh họa: ${p.title}`}
            style={{ position: 'absolute', left: 0, top: 0, width: iw, height: ih, transform: still ? [{ translateX: mid.x }, { translateY: mid.y }] : [
              { translateX: between(t, body - 400, len, x0, x1) },
              { translateY: between(t, body - 400, len, y0, y1) },
              { scale: between(t, body - 400, len, 1, 1.05) },
            ] }} />
        </>
      );
      const size = Math.round(H * 0.36);
      dragonBox = { left: Math.round(W * 0.015), top: H - size - Math.round(H * 0.02), size };
    } else if (art.fit === 'portrait') {
      const ch2 = Math.round(H * 0.9), cw = Math.round(ch2 * art.aspect);
      pic = (
        <>
          <Sky w={W} h={H} t={t} len={len} ground still={still} />
          <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
            <Ellipse cx={W * 0.12 + cw / 2} cy={H * 0.95} rx={cw * 0.42} ry={H * 0.035} fill="rgba(40,60,20,0.25)" />
          </Svg>
          <Animated.Image source={art.src} resizeMode="contain" accessibilityLabel={`Nhân vật: ${p.title}`}
            style={{ position: 'absolute', left: W * 0.12, top: H - ch2 - Math.round(H * 0.03), width: cw, height: ch2,
              opacity: still ? 1 : between(t, body - 450, body + 250, 0, 1),
              transform: still ? [] : [
                { translateX: between(t, body - 450, body + 350, -W * 0.18, 0) },
                { scale: bob.interpolate({ inputRange: [0, 1], outputRange: [1, 1.012] }) },
              ] }} />
        </>
      );
      const size = Math.round(H * 0.42);
      dragonBox = { left: Math.round(W * 0.63), top: Math.max(Math.round(H * 0.16), 54), size };
    } else {
      pic = (
        <>
          <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundColor: '#efe2c8' }} />
          <Animated.Image source={art.src} resizeMode="contain" accessibilityLabel={`Bản đồ: ${p.title}`}
            style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: still ? [] : [{ scale: between(t, body - 400, len, 1, 1.08) }] }} />
        </>
      );
      const size = Math.round(H * 0.32);
      dragonBox = { left: W - size - Math.round(W * 0.012), top: H - size - Math.round(H * 0.02), size };
    }
    const cardD = Math.round(H * 0.4);
    const cardLeft = even ? W * 0.03 : W * 0.97 - cardD;
    return (
      <>
        {pic}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: dragonBox.left, top: dragonBox.top, opacity: still ? 1 : between(t, body - 200, body + 300, 0, 1) }}>
          <Dragon art={dragonArt} size={dragonBox.size} bob={bob} still={still} label="Rồng Con đang kể" />
        </Animated.View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 10, top: 10, backgroundColor: 'rgba(43,29,18,0.78)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}>
          <Txt f="heavy" size={12} color="#ffe9c2">Trang {ch.page + 1}/{pages}</Txt>
        </View>
        {/* thẻ tiêu đề đầu chương: trời mây, khung giấy "Trang n/N" + tên trang, Rồng Con bay ngang rồi mờ dần vào tranh */}
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: between(t, body - 260, body + 160, 1, 0) }}>
          <Sky w={W} h={H} t={t} len={len} still={still} />
          <Animated.View style={{ position: 'absolute', left: W * 0.2, top: H * 0.24, width: W * 0.6, alignItems: 'center', gap: Math.round(H * 0.025),
            backgroundColor: '#fff8ec', borderRadius: 18, borderWidth: 3, borderColor: S.red, paddingVertical: Math.round(H * 0.06), paddingHorizontal: 16,
            transform: still ? [] : [{ scale: between(t, 0, 320, 0.72, 1) }], opacity: still ? 1 : between(t, 0, 240, 0, 1) }}>
            <Txt f="heavy" size={clamp(Math.round(W * 0.022), 11, 16)} color={S.red} style={{ letterSpacing: 2 }}>TRANG {ch.page + 1}/{pages}</Txt>
            <Txt f="displayHeavy" size={clamp(Math.round(W * 0.042), 17, 36)} color={S.ink} center>{p.title}</Txt>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: cardLeft, top: H * 0.5, transform: flyIn(t, 1000, even ? -W * 0.4 : W * 0.4, H, still) as never }}>
            <Dragon art={DRAGON.vui} size={cardD} bob={bob} still={still} label="Rồng Con bay qua" />
          </Animated.View>
        </Animated.View>
      </>
    );
  };

  const cueText = ch.cues[cue]?.text ?? '';
  const showSub = cc && status !== 'poster' && status !== 'ended' && status !== 'quiz' && W > 0 && cueText && !(ch.kind === 'page' && tick < ch.bodyAt - 150);
  const quizNo = quiz ? checks.findIndex((x) => x.id === quiz.id) + 1 : 0;
  const subInset = ch.kind === 'page' ? (() => {
    const fit = artOf(story.pages[ch.page]).fit;
    const d = fit === 'scene' ? Math.round(H * 0.36) : fit === 'map' ? Math.round(H * 0.32) : 0;
    return fit === 'scene' ? { left: Math.round(W * 0.015) + d, right: 10 } : fit === 'map' ? { left: 10, right: Math.round(W * 0.012) + d } : { left: 10, right: 10 };
  })() : { left: 10, right: Math.round(W * 0.3) };

  return (
    <View testID="story-video">
      <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); setSize({ w, h: Math.round(w * 9 / 16) }); }}
        style={{ width: '100%', aspectRatio: 16 / 9, overflow: 'hidden', backgroundColor: '#cde9f5' }}>
        <Pressable onPress={status === 'poster' ? play : status === 'ended' || status === 'quiz' ? undefined : play} accessibilityRole="button" testID="video-frame"
          accessibilityLabel={status === 'playing' ? 'Tạm dừng video' : status === 'ended' ? 'Video đã hết' : 'Phát video Rồng Con kể chuyện'}
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
          {scene()}
          {showSub ? <Subtitle text={cueText} w={W} left={subInset.left} right={subInset.right} /> : null}
        </Pressable>
        {(status === 'poster' && W >= 560) || status === 'paused' ? (
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <Pressable onPress={play} accessibilityRole="button" accessibilityLabel={status === 'poster' ? 'Xem Rồng Con kể chuyện' : 'Phát tiếp'} testID="video-big-play"
              style={{ alignItems: 'center', gap: 8 }}>
              <View style={{ width: 74, height: 74, borderRadius: 99, backgroundColor: S.red, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: '#ffffff' }}>
                <Play size={34} color="#ffffff" fill="#ffffff" />
              </View>
              {status === 'poster' ? (
                <View style={{ backgroundColor: 'rgba(43,29,18,0.82)', borderRadius: 99, paddingHorizontal: 14, paddingVertical: 5 }}>
                  <Txt f="heavy" size={13.5} color="#ffffff">Xem Rồng Con kể chuyện · khoảng {minutes} phút</Txt>
                </View>
              ) : null}
            </Pressable>
          </View>
        ) : null}
        {status === 'poster' && W > 0 && W < 560 ? (
          <Pressable onPress={play} accessibilityRole="button" accessibilityLabel="Xem Rồng Con kể chuyện" testID="video-big-play"
            style={{ position: 'absolute', right: 12, bottom: 12, width: 54, height: 54, borderRadius: 99, backgroundColor: S.red, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#ffffff' }}>
            <Play size={24} color="#ffffff" fill="#ffffff" />
          </Pressable>
        ) : null}
        {status === 'quiz' ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20, 34, 44, 0.55)', alignItems: 'center', justifyContent: 'center', padding: 12 }} testID="video-quiz-dim">
            <View style={{ backgroundColor: S.white, borderRadius: 16, borderWidth: 3, borderColor: S.red, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', gap: 2 }}>
              <Txt f="heavy" size={clamp(Math.round(W * 0.03), 14, 20)} color={S.red}>CÂU HỎI {quizNo}/{checks.length}</Txt>
              <Txt f="bold" size={13} color={S.ink} center>Trả lời ở bên dưới để xem tiếp</Txt>
            </View>
          </View>
        ) : null}
        {status === 'ended' ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 14, flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap', paddingHorizontal: 10 }}>
            <GameButton title="Xem lại" icon={RotateCcw} tone="paper" size="sm" onPress={play} testID="video-replay" />
          </View>
        ) : null}
        {watched ? (
          <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 8, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(43,29,18,0.78)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }} testID="video-star">
            <Star size={15} color={S.gold} fill={S.gold} />
            <Txt f="heavy" size={12.5} color="#ffffff">Đã xem xong</Txt>
          </View>
        ) : null}
      </View>

      <View style={{ padding: 14, gap: 10 }}>
        {status === 'poster' ? (
          <>
            <Txt f="displayHeavy" size={20} color={S.ink} accessibilityRole="header">Rồng Con kể chuyện</Txt>
            <Txt size={14.5} color={S.muted} style={{ lineHeight: 21 }}>
              Rồng Con đọc đủ {pages} trang câu chuyện của chặng, có tranh và phụ đề.{checks.length ? ` Xen giữa có ${checks.length} câu hỏi nhỏ.` : ''} Xem hết video, em được một ngôi sao. Em chỉnh được tốc độ x1 – x2.
            </Txt>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <GameButton title="Xem Rồng Con kể chuyện" icon={Play} size="lg" onPress={play} testID="video-play" style={{ flexGrow: 1 }} />
              <GameButton title="Đọc từng trang" icon={BookOpen} tone="paper" size="lg" onPress={onRead} testID="video-read" />
            </View>
          </>
        ) : status === 'quiz' && quiz ? (
          <StoryQuestion check={quiz} no={quizNo} total={checks.length} answer={answers[quiz.id] ?? null} busy={asking} onPick={(c) => { void pick(c); }} onNext={resume}
            nextLabel={chap + 1 < chapters.length ? 'Xem tiếp' : 'Xem phần kết'} />
        ) : (
          <>
            {/* mỗi đoạn chạm được cao 44 px; lề âm giữ khung không cao thêm */}
            <View style={{ flexDirection: 'row', gap: 3, alignItems: 'center', marginVertical: -9 }} testID="video-progress" accessibilityLabel={`Đã xem ${clock(elapsed)} trên ${clock(total)}`}>
              {chapters.map((c, i) => {
                const fill = i < chap ? 1 : i === chap ? clamp(tick / c.ms, 0, 1) : 0;
                const ok = canGo(i);
                const mark = c.kind === 'page' && checks.some((x) => x.page === c.page + 1);
                return (
                  <Pressable key={i} onPress={() => jump(i)} disabled={!ok} accessibilityRole="button" accessibilityState={{ disabled: !ok }}
                    accessibilityLabel={ok ? `Chuyển tới ${chapterName(c)}` : `${chapterName(c)} (chưa xem tới)`} testID={`video-seg-${i}`}
                    style={{ flex: c.ms, height: 44, justifyContent: 'center' }}>
                    <View style={{ height: i === chap ? 10 : 7, borderRadius: 99, backgroundColor: ok ? S.line : '#e6eef2', overflow: 'hidden' }}>
                      <View style={{ width: `${Math.round(fill * 1000) / 10}%`, height: '100%', backgroundColor: S.red }} />
                    </View>
                    {mark ? <View pointerEvents="none" style={{ position: 'absolute', right: -3, top: 16, width: 12, height: 12, borderRadius: 6, backgroundColor: checks.some((x) => x.page === c.page + 1 && answers[x.id]) ? S.green : S.gold, borderWidth: 2, borderColor: '#ffffff' }} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <Txt f="bold" size={13.5} color={S.deep} numberOfLines={1}>{chapterName(ch)}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <IconBtn icon={SkipBack} label="Chương trước" onPress={prev} testID="video-prev" />
                <IconBtn icon={status === 'playing' ? Pause : Play} label={status === 'playing' ? 'Tạm dừng' : status === 'ended' ? 'Xem lại' : 'Phát tiếp'} onPress={play} testID="video-toggle" primary />
                <IconBtn icon={SkipForward} label={canGo(chap + 1) ? 'Chương sau' : 'Chương sau (xem hết chương này trước)'} onPress={next} testID="video-next" disabled={!canGo(chap + 1) || chap + 1 >= chapters.length} />
                <Txt f="bold" size={13} color={S.muted} style={{ fontVariant: ['tabular-nums'] }}>{clock(elapsed)} / {clock(total)}</Txt>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <SpeedBtn rate={rate} onPress={speed} />
                <IconBtn icon={muted ? VolumeX : Volume2} label={muted ? 'Bật tiếng Rồng Con' : 'Tắt tiếng'} onPress={() => setMuted((v) => !v)} testID="video-mute" active={muted} />
                <IconBtn icon={cc ? Captions : CaptionsOff} label={cc ? 'Ẩn phụ đề' : 'Hiện phụ đề'} onPress={() => setCc((v) => !v)} testID="video-cc" active={!cc} />
                <IconBtn icon={BookOpen} label="Đọc từng trang" onPress={onRead} testID="video-read" />
              </View>
            </View>
            {!free && checks.length ? (
              <Txt size={12.5} color={S.muted}>Chấm vàng trên thanh là chỗ có câu hỏi. Em xem lại được đoạn đã xem, chưa tua vượt lên trước được.</Txt>
            ) : null}
          </>
        )}
        <Txt size={12} color={S.muted}>Nguồn: {story.source}</Txt>
      </View>
    </View>
  );
};
