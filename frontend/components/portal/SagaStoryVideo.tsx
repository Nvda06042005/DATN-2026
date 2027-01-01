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
 *
 * 12/12/2026 (người dùng gửi ảnh video tương tác H5P của trường: "video chạy tương tác trong video luôn, đọc trang cũng vậy. Chọn sai thì tua lại câu nào
 * sai cho người dùng nghe lại và làm lại, ok rồi mới đánh sao, xong 3-5 câu thì hiện bảng tổng kết"; "xếp diễn biến cho vô chung video"):
 *   – câu hỏi hiện ngay trong khung video (`QuestionCard`: chọn một phương án rồi bấm Kiểm tra), khung tự cao thêm khi câu hỏi dài (điện thoại);
 *   – chọn sai: chưa lộ đáp án, máy chủ chỉ ra câu của câu chuyện có đáp án (`line`) – bấm "Nghe lại câu này" thì video tua về đúng câu đó, phụ đề
 *     câu đó viền vàng, nghe xong video dừng và hỏi lại (phương án đã chọn sai bị gạch); không tìm được câu thì phát lại cả trang;
 *   – chọn đúng: hiện lời giải và sao "n/N" rồi bấm Tiếp tục;
 *   – hết video: phần cuối trong khung (`finale`, màn cha dựng bằng `StoryFinale`): Xếp diễn biến → bảng tổng kết điểm → hộp "Kết thúc?" → nhận sao.
 *
 * 01/01/2027 (người dùng: "video nghe kể chuyện á có thể bật full screen á hiện tại là chưa có"): nút Toàn màn hình ở thanh điều khiển (phím F).
 * Khung video cùng thanh điều khiển vào toàn màn hình của trình duyệt, khung tự lớn vừa màn hình (16:9, thanh điều khiển ở dưới); trình duyệt không cho
 * một phần tử vào toàn màn hình (Safari trên iPhone chỉ cho thẻ video) thì khung phủ kín màn hình của trang. Đang trả lời câu hỏi / làm phần cuối vẫn có
 * nút thoát; bấm "Đọc từng trang", xem xong (có sao) hay rời trang thì tự thoát.
 *
 * 01/01/2027 (người dùng: "Video kể chuyện nhiều chỗ nó giống slide pptx trình chiếu quá giờ tôi muốn nó thật hơn đi và có thể chuyển động luôn cho
 * nó thật"): trên web, cảnh mở đầu, tranh cảnh, nền sau nhân vật đứng và cảnh kết dùng chính bức tranh trận của chặng như một thước phim
 * (SagaStoryScene.web.tsx, lib/story-scene.ts): máy quay đổi góc theo từng câu phụ đề và lướt êm, người / ngựa / voi / thuyền trong tranh cử động,
 * nước lấp lánh, sương, chim bay, khói ở trang nói về trận, sang trang thì cảnh hòa tan. Bỏ thẻ tiêu đề "TRANG n/N" phủ kín khung giữa các trang
 * (giống trang chiếu) và nhãn số trang ở góc: tên trang hiện thành dòng chữ nhỏ ở góc trên, trượt vào rồi mờ đi như tên cảnh trong phim tài liệu.
 * Nhân vật đứng ở trang chân dung thở nhẹ. Trên ứng dụng điện thoại giữ cách vẽ cũ (tranh lia chậm trên nền trời mây).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Image, Platform, Pressable, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BookOpen, Captions, CaptionsOff, Check, CircleHelp, Flag, Headphones, ListChecks, Maximize2, Minimize2, Pause, Play, RotateCcw, SkipBack, SkipForward, Star, Volume2, VolumeX, X } from 'lucide-react-native';
import type { Session } from '@/components/auth';
import { num, reveal, useKeys } from '@/components/portal/SagaKit';
import { CastCameos, CastFigure, CastMap, NameTag, castArt, containBox, useCastLead } from '@/components/portal/SagaCast';
import { useDecorGear } from '@/components/portal/CloudSky';
import { SagaStoryScene } from '@/components/portal/SagaStoryScene';
import { TimelineBoard, type TimelineLine } from '@/components/portal/SagaTimeline';
import { GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { Txt } from '@/components/ui';
import { useReduceMotion } from '@/hooks/use-motion';
import { buildChapters, clipUri, clock, cueAt, type Chapter } from '@/lib/story-voice';
import { focusOf, storySceneId, type SceneFocus, type SceneMode } from '@/lib/story-scene';
import type { IconType } from '@/types/game';
import type { Completion, StageStory, StoryAnswer, StoryCheck, StoryPage, TimelineFinished } from '@/types/saga';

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
  /** mã học sinh: chương xa nhất đã xem nhớ riêng từng em (máy dùng chung ở phòng tin học) */
  who: number;
  /** đang học lại (sai 3 lần ở Xếp diễn biến / hết lượt quiz tổng): phải xem lại từ đầu, không tua vượt lên trước dù đã có sao */
  relearn?: boolean;
  /** video bắt đầu lại từ đầu (bấm phát ở màn đầu / sau khi hết): màn cha hỏi lại các câu hỏi từ đầu */
  onRestart?: () => void;
  /** phần cuối hiện trong khung khi hết video (xếp diễn biến, tổng kết, Kết thúc); `replay` = xem lại từ đầu. Không có thì hiện nút Xem lại */
  finale?: (replay: () => void) => React.ReactNode;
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
/**
 * Chương xa nhất em đã xem tới của một chặng (giữ trên máy, để tải lại trang vẫn quay lại được những đoạn đã xem). 12/12/2026: nhớ riêng từng học sinh
 * (máy dùng chung không cho em sau tua vượt), lúc học lại dùng khóa riêng bắt đầu từ chương đầu.
 */
// ---------------------------------------------------------------------- toàn màn hình (web)
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void; webkitFullscreenEnabled?: boolean };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };
type ScreenLock = { orientation?: { lock?: (o: string) => Promise<void>; unlock?: () => void } };
const fsNow = (): Element | null => (typeof document === 'undefined' ? null : (document as FsDoc).fullscreenElement ?? (document as FsDoc).webkitFullscreenElement ?? null);
/** trình duyệt cho một phần tử bất kỳ vào toàn màn hình (Safari trên iPhone chỉ cho thẻ video nên không có) */
const fsNative = (el: FsEl | null): boolean => {
  if (!el || typeof document === 'undefined') return false;
  const d = document as FsDoc;
  return Boolean((d.fullscreenEnabled || d.webkitFullscreenEnabled) && (typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function'));
};
const fsExit = (): void => {
  if (!fsNow()) return;
  const d = document as FsDoc;
  if (typeof d.exitFullscreen === 'function') void d.exitFullscreen().catch(() => undefined);
  else d.webkitExitFullscreen?.();
};
const unlockTurn = (): void => { try { (screen as unknown as ScreenLock).orientation?.unlock?.(); } catch { /* chưa khóa hướng màn hình */ } };
/** khung phủ dùng position: fixed; lớp bao ngoài có transform / filter (hiệu ứng hiện dần của thẻ) sẽ giữ khung lại trong nó, và mỗi View
 *  của react-native-web có z-index 0 (một tầng riêng) nên chân trang vẫn đè lên; tạm bỏ các thuộc tính đó ở lớp bao ngoài, thoát khung phủ thì trả lại */
type Lifted = { el: HTMLElement; transform: string; filter: string; perspective: string; willChange: string; contain: string; zIndex: string };
const liftAncestors = (from: HTMLElement | null): Lifted[] => {
  const out: Lifted[] = [];
  for (let e = from?.parentElement ?? null; e && e !== document.body; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.zIndex === 'auto' && s.transform === 'none' && s.filter === 'none' && s.perspective === 'none' && (!s.willChange || s.willChange === 'auto') && !/paint|layout|strict|content/.test(s.contain || '')) continue;
    const st = e.style;
    out.push({ el: e, transform: st.transform, filter: st.filter, perspective: st.perspective, willChange: st.willChange, contain: st.contain, zIndex: st.zIndex });
    st.transform = 'none'; st.filter = 'none'; st.perspective = 'none'; st.willChange = 'auto'; st.contain = 'none'; st.zIndex = 'auto';
  }
  return out;
};
const dropLift = (list: Lifted[]): void => {
  for (const x of list) Object.assign(x.el.style, { transform: x.transform, filter: x.filter, perspective: x.perspective, willChange: x.willChange, contain: x.contain, zIndex: x.zIndex });
};
/** `native`: toàn màn hình của trình duyệt; `fake`: khung phủ kín màn hình của trang (trình duyệt không cho) */
type Full = 'off' | 'native' | 'fake';
const FULL_STYLE = {
  native: { width: '100%', height: '100%', backgroundColor: '#0f1d26', overflowY: 'auto' },
  fake: { position: 'fixed', left: 0, top: 0, right: 0, bottom: 0, zIndex: 3000, backgroundColor: '#0f1d26', overflowY: 'auto', overscrollBehavior: 'contain' },
} as unknown as Record<'native' | 'fake', ViewStyle>;

const reachKey = (who: number, code: string, relearn: boolean): string => `donga_story_reach_${who}_${code}${relearn ? '_hl' : ''}`;
function readReach(key: string): number {
  try { return Math.max(0, Number(typeof window !== 'undefined' ? window.localStorage.getItem(key) ?? 0 : 0) || 0); } catch { return 0; }
}
function writeReach(key: string, n: number | null): void {
  try { if (typeof window !== 'undefined') { if (n === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, String(n)); } } catch { /* chế độ riêng tư */ }
}

/** Bỏ dấu câu, gộp khoảng trắng, chữ thường – để so câu phụ đề với câu có đáp án */
const plain = (t: string): string => t.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * Các câu phụ đề của chương ứng với câu có đáp án (`line` máy chủ gửi khi em chọn sai): câu dài có thể bị chia đôi ở dấu phẩy nên trả về đoạn [đầu, cuối].
 * Không tìm thấy thì null (phát lại cả trang).
 */
export function lineCues(ch: Chapter, line: string | null | undefined): [number, number] | null {
  if (!line) return null;
  const want = plain(line);
  if (!want) return null;
  const hit = ch.cues.map((c) => { const t = plain(c.text); return Boolean(t) && (want.includes(t) || t.includes(want)); });
  const first = hit.indexOf(true);
  if (first < 0) return null;
  let last = first;
  while (last + 1 < hit.length && hit[last + 1]) last += 1;
  return [first, last];
}

/** Câu có đáp án nằm ở đâu trong chữ của trang (bản đọc tô vàng câu này) */
export function lineSpan(text: string, line: string | null | undefined): [number, number] | null {
  if (!line) return null;
  const at = text.indexOf(line.trim());
  return at < 0 ? null : [at, at + line.trim().length];
}

export type CardMode = 'ask' | 'wrong' | 'right';

/**
 * Câu hỏi hiện ngay trong khung video / tranh của bản đọc (12/12/2026, theo mẫu video tương tác H5P người dùng gửi): chọn một phương án rồi bấm Kiểm tra.
 * `ask` = đang chọn (phương án đã chọn sai trước đó bị gạch); `wrong` = vừa chọn sai, chờ em nghe / đọc lại câu có đáp án; `right` = đã đúng: lời giải,
 * sao "n/N" và nút Tiếp tục. Phím: 1 – 4 chọn, Enter kiểm tra / tiếp tục.
 */
export const QuestionCard: React.FC<{
  check: StoryCheck; no: number; total: number; answer: StoryAnswer | null; mode: CardMode; busy: boolean;
  /** số câu đã đúng (kể cả câu này) */
  stars: number;
  onCheck: (choice: string) => void;
  onAgain: () => void; againLabel: string; againNote: string;
  /** biểu tượng của nút nghe / đọc lại (video: tai nghe, bản đọc: sách) */
  againIcon?: IconType;
  onContinue: () => void; continueLabel: string;
}> = ({ check, no, total, answer, mode, busy, stars, onCheck, onAgain, againLabel, againNote, againIcon = Headphones, onContinue, continueLabel }) => {
  const still = useReduceMotion();
  const [sel, setSel] = useState<string | null>(null);
  const tried = answer?.wrong ?? [];
  useEffect(() => { if (mode === 'ask') setSel(null); }, [mode, check.id]);
  // câu hỏi / lời giải vừa hiện: điện thoại màn thấp thì cuộn vừa đủ để thấy trọn (màn đủ cao thì đứng yên)
  useEffect(() => {
    const t = setTimeout(() => reveal(`story-check-${check.id}`, 'near', still), 80);
    return () => clearTimeout(t);
  }, [check.id, mode, still]);
  const submit = (): void => { if (mode === 'ask' && sel && !busy) onCheck(sel); };
  useKeys((k) => {
    if (k === 'Enter') { if (mode === 'ask') submit(); else if (mode === 'wrong') onAgain(); else onContinue(); return; }
    if (mode !== 'ask') return;
    const o = check.options[Number(k) - 1];
    if (o && !tried.includes(o.id)) setSel(o.id);
  });
  const edge = mode === 'right' ? S.greenDeep : mode === 'wrong' ? S.red : S.line2;
  return (
    <View style={{ width: '100%', maxWidth: 620, backgroundColor: S.white, borderRadius: 16, borderWidth: 3, borderColor: edge, padding: 14, gap: 10 }}
      testID={`story-check-${check.id}`} accessibilityLiveRegion="polite">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <View style={{ backgroundColor: S.red, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <CircleHelp size={14} color="#ffffff" />
          <Txt f="heavy" size={12} color="#ffffff" style={{ letterSpacing: 0.6 }}>CÂU HỎI {no}/{total}</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityLabel={`Đã có ${stars} trên ${total} sao`} testID="story-check-stars">
          <Star size={15} color={S.goldDeep} fill={stars ? S.gold : 'transparent'} />
          <Txt f="heavy" size={13} color={S.ink} style={{ fontVariant: ['tabular-nums'] }}>{stars}/{total}</Txt>
        </View>
      </View>
      <Txt f="displayHeavy" size={18} color={S.ink} accessibilityRole="header" style={{ lineHeight: 25 }}>{check.prompt}</Txt>
      {mode === 'ask' && tried.length ? <Txt f="semibold" size={13} color={S.goldInk} testID="story-check-retry">Em đã nghe lại rồi. Chọn lại nhé!</Txt> : null}
      <View style={{ gap: 8 }} accessibilityRole="radiogroup">
        {check.options.map((o, i) => {
          const out = tried.includes(o.id) && !(mode === 'wrong' && answer?.chosen === o.id);
          const isRight = mode === 'right' && answer?.correct_id === o.id;
          const isWrongNow = mode === 'wrong' && answer?.chosen === o.id;
          const picked = mode === 'ask' && sel === o.id;
          const disabled = mode !== 'ask' || out || busy;
          const tone = isRight ? { line: S.greenDeep, bg: S.greenSoft } : isWrongNow ? { line: S.red, bg: S.mint } : picked ? { line: S.red, bg: '#fff5f3' } : out ? { line: S.line, bg: '#f2f5f7' } : { line: S.line2, bg: S.white };
          return (
            <Pressable key={o.id} onPress={() => setSel(o.id)} disabled={disabled} accessibilityRole="radio" accessibilityState={{ checked: picked || isRight || isWrongNow, disabled }}
              accessibilityLabel={`${i + 1}. ${o.text}${out ? ', đã chọn sai' : isRight ? ', đáp án đúng' : isWrongNow ? ', em vừa chọn, chưa đúng' : ''}`} testID={`story-option-${o.id}`}
              style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 2,
                borderColor: tone.line, backgroundColor: pressed && !disabled ? '#f4f8fa' : tone.bg, opacity: out ? 0.75 : 1 })}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: isRight ? S.greenDeep : isWrongNow || picked ? S.red : out ? '#b8c9d2' : S.line2, alignItems: 'center', justifyContent: 'center', backgroundColor: S.white }}>
                {isRight ? <Check size={14} color={S.greenDeep} strokeWidth={3.4} /> : isWrongNow || out ? <X size={13} color={out ? '#8fa3ad' : S.red} strokeWidth={3.4} /> : picked ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: S.red }} /> : null}
              </View>
              <Txt f="bold" size={15.5} color={out ? S.muted : S.ink} style={{ flex: 1, textDecorationLine: out ? 'line-through' : 'none' }}>{o.text}</Txt>
            </Pressable>
          );
        })}
      </View>
      {mode === 'ask' ? (
        <GameButton title={busy ? 'Đang chấm…' : 'Kiểm tra'} icon={Check} size="md" disabled={!sel || busy} onPress={submit} testID="story-check-submit" style={{ alignSelf: 'flex-start' }} />
      ) : mode === 'wrong' ? (
        <View style={{ gap: 10, borderRadius: 12, padding: 12, backgroundColor: S.goldSoft, borderWidth: 2, borderColor: S.goldDeep }} testID="story-check-feedback">
          <Txt f="heavy" size={15.5} color={S.goldInk}>Chưa đúng rồi.</Txt>
          <Txt size={14.5} color={S.ink} style={{ lineHeight: 21 }}>{againNote}</Txt>
          <GameButton title={againLabel} icon={againIcon} size="md" onPress={onAgain} testID="story-check-again" style={{ alignSelf: 'flex-start' }} />
        </View>
      ) : (
        <View style={{ gap: 10, borderRadius: 12, padding: 12, backgroundColor: S.greenSoft, borderWidth: 2, borderColor: S.greenDeep }} testID="story-check-feedback">
          <Txt f="heavy" size={15.5} color={S.greenInk}>{answer?.first ? 'Chính xác ngay lần đầu!' : 'Chính xác!'}</Txt>
          {answer?.explain ? <Txt size={14.5} color={S.ink} style={{ lineHeight: 21 }}>{answer.explain}</Txt> : null}
          {/* sao của các câu đã đúng, như thanh điểm của câu hỏi H5P */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 150, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Star size={20} color={S.goldDeep} fill={S.gold} />
              <View style={{ flex: 1, height: 10, borderRadius: 99, backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: S.goldDeep, overflow: 'hidden' }}>
                <View style={{ width: `${Math.round((stars / Math.max(1, total)) * 100)}%`, height: '100%', backgroundColor: S.gold }} />
              </View>
              <Txt f="heavy" size={14} color={S.ink} style={{ fontVariant: ['tabular-nums'] }}>{stars}/{total}</Txt>
            </View>
            <GameButton title={continueLabel} icon={Play} size="md" onPress={onContinue} testID="story-check-next" />
          </View>
        </View>
      )}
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

// ---------------------------------------------------------------- chữ trên tranh sống (web)
/** chữ sáng trên tranh: màu giấy, bóng tối mềm để đọc rõ trên mọi chỗ của tranh */
const ON_ART = '#fff8ec';
const ON_ART_SOFT = '#f3e2c0';
const ART_SHADOW = { textShadowColor: 'rgba(0,0,0,0.65)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } };
/** phủ tối dần từ mép trái: tên chặng / lời kết nằm bên trái đọc rõ, tranh bên phải vẫn sáng */
const Shade: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
    <Defs>
      <LinearGradient id="storyShade" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor="#140c05" stopOpacity={0.8} />
        <Stop offset="0.45" stopColor="#140c05" stopOpacity={0.5} />
        <Stop offset="0.78" stopColor="#140c05" stopOpacity={0} />
      </LinearGradient>
    </Defs>
    <Rect x={0} y={0} width={w} height={h} fill="url(#storyShade)" />
  </Svg>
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

/** Phụ đề: `focus` = câu có đáp án em đang nghe lại – nền vàng, chữ đậm, để em biết nghe kỹ câu nào */
const Subtitle: React.FC<{ text: string; w: number; left: number; right: number; focus?: boolean }> = ({ text, w, left, right, focus = false }) => {
  const size = clamp(Math.round(w * 0.027), 13, 19);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, right, bottom: Math.round(w * 0.016) + 4, alignItems: 'center' }}>
      <View style={{ backgroundColor: focus ? '#fff1c2' : 'rgba(28,16,8,0.76)', borderRadius: 12, borderWidth: focus ? 3 : 0, borderColor: S.goldDeep, paddingHorizontal: 12, paddingVertical: 6, maxWidth: '100%' }}>
        <Txt f={focus ? 'heavy' : undefined} size={size} color={focus ? S.ink : '#ffffff'} center numberOfLines={3} style={{ lineHeight: Math.round(size * 1.38) }} testID={focus ? 'video-subtitle-focus' : 'video-subtitle'}>{text}</Txt>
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
export const StoryVideo: React.FC<Props> = ({ code, story, stageTitle, place, dateLabel, order, campaignNo, artOf, checks, answers, onAnswer, watched, who, relearn = false, onRestart, finale, onRead }) => {
  const still = useReduceMotion();
  const chapters = useMemo(() => buildChapters(code, story), [code, story]);
  const starts = useMemo(() => { let s = 0; return chapters.map((c) => { const at = s; s += c.ms; return at; }); }, [chapters]);
  const total = useMemo(() => chapters.reduce((a, c) => a + c.ms, 0), [chapters]);
  const pages = story.pages.length;
  /** tranh sống (web): bức tranh trận của chặng, mốc các câu phụ đề của từng chương; máy yếu thì vẽ nhẹ hơn */
  const sceneId = useMemo(() => storySceneId(code, campaignNo), [code, campaignNo]);
  const cueAts = useMemo(() => chapters.map((c) => c.cues.map((q) => q.at)), [chapters]);
  // chữ của từng câu phụ đề: người, thuyền trong tranh diễn đúng điều câu đang kể (lib/story-scene.ts planActs)
  const cueLines = useMemo(() => chapters.map((c) => c.cues.map((q) => q.text)), [chapters]);
  const lite = useDecorGear('student') < 2;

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
  /** chương xa nhất đã xem: chưa có sao (hoặc đang học lại) thì không nhảy vượt qua chương này */
  const rKey = reachKey(who, code, relearn);
  const [reach, setReach] = useState(() => Math.min(readReach(rKey), Math.max(0, chapters.length - 1)));
  useEffect(() => { setReach(Math.min(readReach(rKey), Math.max(0, chapters.length - 1))); }, [rKey, chapters.length]);
  // học lại xong thì bỏ chương đã xem của lần học lại (lần học lại sau bắt đầu lại từ đầu)
  useEffect(() => { if (!relearn) writeReach(reachKey(who, code, true), null); }, [relearn, who, code]);
  /** câu hỏi đang hiện trong khung (video dừng ở cuối trang có câu hỏi, hoặc sau khi nghe lại câu có đáp án) */
  const [quiz, setQuiz] = useState<StoryCheck | null>(null);
  /** câu hỏi đang hiện vừa được chọn sai: chờ em bấm "Nghe lại câu này" */
  const [wrongNow, setWrongNow] = useState(false);
  const [asking, setAsking] = useState(false);
  /** đang nghe lại câu có đáp án: chương, các câu phụ đề của câu đó; nghe hết (`to`) thì dừng và hỏi lại */
  const [focus, setFocus] = useState<{ chap: number; from: number; last: number } | null>(null);
  const replayRef = useRef<{ check: StoryCheck; chap: number; to: number } | null>(null);

  const t = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const pos = useRef(0);
  /** đồng hồ của tranh sống: ms tính từ đầu video (đầu chương + ms trong chương), ghi cùng lúc với `pos` */
  const sceneClock = useRef(0);
  const cueRef = useRef(0);
  const mutedRef = useRef(muted);
  const rateRef = useRef<Rate>(rate);
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const audio = useRef<HTMLAudioElement | null>(null);
  const preload = useRef<HTMLAudioElement | null>(null);
  // 12/12/2026 (người dùng: "khi video mới thì không được chọn từng khúc nhanh … xong rồi thì cho phép chọn khúc nhanh"): đã có sao thì tua tự do,
  // chưa xem xong hoặc đang học lại thì chỉ quay lại đoạn đã xem
  const free = watched && !relearn;
  const canGo = (n: number): boolean => free || n <= reach;
  const reached = useCallback((n: number): void => {
    setReach((r) => { if (n <= r) return r; writeReach(rKey, n); return n; });
  }, [rKey]);
  /** câu hỏi chưa trả lời đúng ngay sau chương trang `n` */
  const gateAfter = useCallback((n: number): StoryCheck | null => {
    const c = chapters[n];
    return c && c.kind === 'page' ? checks.find((x) => x.page === c.page + 1 && !answersRef.current[x.id]?.ok) ?? null : null;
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
    sceneClock.current = starts[k] + ms;
    cueRef.current = cueAt(chapters[k], ms); setCue(cueRef.current);
    setChap(k); setNonce((x) => x + 1);
  }, [chapters, starts, t]);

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
      // sang chương sau thì tranh sống vẫn thấy đồng hồ ở cuối chương cũ tới khi khung video đổi chương (không giật về đầu chương cũ)
      sceneClock.current = starts[chap] + ms;
      t.setValue(ms);
      const ci = cueAt(ch, ms);
      if (ci !== cueRef.current) { cueRef.current = ci; setCue(ci); }
      if (now - lastUi > 200) { lastUi = now; setTick(ms); }
      // nghe lại xong câu có đáp án: dừng, hỏi lại câu vừa chọn sai
      const rp = replayRef.current;
      if (rp && rp.chap === chap && ms >= rp.to) {
        replayRef.current = null;
        setTick(ms); setFocus(null); setWrongNow(false); setQuiz(rp.check); setStatus('quiz');
        return;
      }
      if (ms >= ch.ms) {
        // hết một trang có câu hỏi chưa trả lời đúng: dừng video, hiện câu hỏi
        const gate = gateAfter(chap);
        if (gate) { pos.current = ch.ms; setTick(ch.ms); replayRef.current = null; setFocus(null); setWrongNow(false); setQuiz(gate); setStatus('quiz'); return; }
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
  }, [status, chap, nonce, chapters, starts, ensureAudio, t, rate, gateAfter, reached]);

  useEffect(() => {
    mutedRef.current = muted;
    rateRef.current = rate;
    if (audio.current) { audio.current.muted = muted; audio.current.defaultPlaybackRate = rate; audio.current.playbackRate = rate; }
    writePref({ muted, cc, rate });
  }, [muted, cc, rate]);
  useEffect(() => () => {
    if (audio.current) { audio.current.pause(); audio.current.removeAttribute('src'); audio.current.load(); }
    preload.current = null;
  }, []);

  // toàn màn hình: cả khung video và thanh điều khiển (phần tử gốc `story-video`)
  const rootRef = useRef<ComponentRef<typeof View> | null>(null);
  const [full, setFull] = useState<Full>('off');
  const fullRef = useRef<Full>('off');
  fullRef.current = full;
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const [ctrlH, setCtrlH] = useState(170);
  const exitFull = useCallback((): void => {
    if (fullRef.current === 'native') fsExit();
    setFull('off');
  }, []);
  const toggleFull = (): void => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (fullRef.current !== 'off') { exitFull(); return; }
    const el = rootRef.current as unknown as FsEl | null;
    if (!el || !fsNative(el)) { setFull('fake'); return; }
    try {
      const go = typeof el.requestFullscreen === 'function' ? el.requestFullscreen() : el.webkitRequestFullscreen?.();
      void Promise.resolve(go).then(() => {
        // điện thoại: xoay ngang cho khung lớn (Chrome trên Android cho khóa hướng khi đang toàn màn hình)
        if (window.matchMedia?.('(pointer: coarse)').matches) void (screen as unknown as ScreenLock).orientation?.lock?.('landscape')?.catch(() => undefined);
      }).catch(() => setFull('fake'));
    } catch { setFull('fake'); }
  };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const onChange = (): void => {
      const on = Boolean(rootRef.current) && fsNow() === (rootRef.current as unknown as Element);
      setFull((f) => (on ? 'native' : f === 'native' ? 'off' : f));
      if (!on) unlockTurn();
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => { document.removeEventListener('fullscreenchange', onChange); document.removeEventListener('webkitfullscreenchange', onChange); };
  }, []);
  // kích thước màn hình khi toàn màn hình; khung phủ kín trang thì trang phía sau không cuộn theo
  useEffect(() => {
    if (full === 'off' || typeof window === 'undefined') return undefined;
    const measure = (): void => {
      const vv = full === 'fake' ? window.visualViewport : null;
      const w = Math.round(vv ? vv.width : window.innerWidth), h = Math.round(vv ? vv.height : window.innerHeight);
      setVp((v) => (v.w === w && v.h === h ? v : { w, h }));
    };
    measure();
    const raf = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    const body = document.body;
    const before = body.style.overflow;
    const lifted = full === 'fake' ? liftAncestors(rootRef.current as unknown as HTMLElement | null) : [];
    if (full === 'fake') body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      if (full === 'fake') { body.style.overflow = before; dropLift(lifted); }
    };
  }, [full]);
  // rời trang (đổi bước) thì thoát toàn màn hình; xem xong (vừa có sao) thì thoát để em thấy bước tiếp theo
  useEffect(() => () => { if (fullRef.current === 'native') { fsExit(); unlockTurn(); } }, []);
  const wasWatched = useRef(watched);
  useEffect(() => { if (watched && !wasWatched.current && fullRef.current !== 'off') exitFull(); wasWatched.current = watched; }, [watched, exitFull]);
  const read = (): void => { exitFull(); onRead(); };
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
  // câu hỏi vừa hiện trong khung / phần cuối vừa mở: điện thoại màn thấp thì cuộn cho thấy đầu khung
  useEffect(() => {
    if (status !== 'quiz' && status !== 'ended') return undefined;
    const tm = setTimeout(() => reveal('story-video', 'top', still), 60);
    return () => clearTimeout(tm);
  }, [status, still]);

  /** bỏ phần nghe lại đang dở (em tự tua đi chỗ khác): tới cuối trang video vẫn hỏi lại câu chưa đúng */
  const dropReplay = (): void => { replayRef.current = null; setFocus(null); };
  const play = (): void => {
    if (status === 'quiz') return;
    if (status === 'playing') { setStatus('paused'); return; }
    if (status === 'ended' || status === 'poster') { dropReplay(); setQuiz(null); setWrongNow(false); onRestart?.(); seek(0); prime(0, 0); setStatus('playing'); return; }
    prime(chap, pos.current); setStatus('playing');
  };
  const jump = (n: number): void => {
    const k = clamp(n, 0, chapters.length - 1);
    if (!canGo(k) || status === 'quiz') return; // chưa xem xong thì không vượt lên đoạn chưa xem
    dropReplay();
    if (status === 'playing') prime(k, 0);
    seek(k);
    if (status === 'ended' || status === 'poster') { prime(k, 0); setStatus('playing'); }
  };
  const prev = (): void => jump(pos.current > 3000 ? chap : chap - 1);
  const next = (): void => { if (chap + 1 < chapters.length) jump(chap + 1); };
  const speed = (): void => setRate((r) => RATES[(RATES.indexOf(r) + 1) % RATES.length]);
  /** trả lời câu hỏi đang hiện: máy chủ chấm; sai thì chờ em bấm nghe lại */
  const pick = async (choice: string): Promise<void> => {
    if (!quiz || asking || answers[quiz.id]?.ok) return;
    setAsking(true);
    try {
      const got = await onAnswer(quiz, choice);
      if (got && !got.ok) setWrongNow(true);
    } finally { setAsking(false); }
  };
  /** chọn sai: tua về câu có đáp án (phụ đề viền vàng), nghe xong thì hỏi lại; không tìm được câu thì phát lại cả trang */
  const relisten = (): void => {
    if (!quiz) return;
    const k = chapters.findIndex((c) => c.kind === 'page' && c.page === quiz.page - 1);
    if (k < 0) { setWrongNow(false); return; }
    const ch = chapters[k];
    const span = lineCues(ch, answersRef.current[quiz.id]?.line);
    const from = span ? Math.max(0, ch.cues[span[0]].at - 250) : Math.max(0, ch.bodyAt - 200);
    replayRef.current = span ? { check: quiz, chap: k, to: (ch.cues[span[1] + 1]?.at ?? ch.ms - 400) + 150 } : null;
    setFocus(span ? { chap: k, from: span[0], last: span[1] } : null);
    setQuiz(null); setWrongNow(false);
    prime(k, from); seek(k, from); setStatus('playing');
  };
  /** đã đúng: xem tiếp sang chương sau (hoặc hết video) */
  const resume = (): void => {
    if (!quiz || !answersRef.current[quiz.id]?.ok) return;
    setQuiz(null);
    const more = gateAfter(chap);
    if (more) { setQuiz(more); return; } // trang có hai câu hỏi (phòng xa)
    if (chap + 1 < chapters.length) { reached(chap + 1); prime(chap + 1, 0); seek(chap + 1); setStatus('playing'); } else setStatus('ended');
  };
  const atFinale = status === 'ended' && Boolean(finale);
  useKeys((k) => {
    if ((k === 'f' || k === 'F') && status !== 'poster') { toggleFull(); return; }
    if (k === 'Escape' && fullRef.current === 'fake') { exitFull(); return; }
    if (status === 'quiz' || atFinale) return; // câu hỏi và phần cuối tự nhận phím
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
  const okCount = checks.filter((x) => answers[x.id]?.ok).length;
  // 12/12/2026 (người dùng: "cho nhân vật đi theo caption đi cho nó hay nha áp dụng cho video luôn"): câu phụ đề đang đọc nhắc ai thì người đó hiện ra –
  // trang chân dung đổi nhân vật đứng toàn thân, tranh cảnh có chân dung tròn ở góc, bản đồ có nhân vật đi tới địa danh câu đó nhắc (SagaCast.tsx)
  const cueNow = ch.cues[cue]?.text ?? '';
  const pageNow = ch.kind === 'page' ? story.pages[ch.page] : null;
  const lead = useCastLead(`${code}-${ch.kind}-${ch.page}`, pageNow?.art ?? null, campaignNo, pageNow ? cueNow : '');
  const castOn = ch.kind === 'page' && status !== 'poster' && tick >= ch.bodyAt - 300;

  // ---------------------------------------------------------------- cảnh của chương đang chạy
  /** web: tranh sống của chặng thay cho tranh đứng yên và nền trời mây; ứng dụng điện thoại giữ cách vẽ cũ */
  const liveOn = Platform.OS === 'web';
  const scene = (): React.ReactNode => {
    if (!W) return null;
    const frozen = status === 'poster';
    const len = ch.ms;
    /** bức tranh trận của chặng như thước phim: cảnh mở đầu / kết, tranh cảnh, nền mờ sau nhân vật đứng */
    const living = (mode: SceneMode, focusOn: SceneFocus, battle: boolean, label: string): React.ReactNode => (
      <SagaStoryScene sceneId={sceneId} shotKey={frozen ? `${code}-poster` : `${code}-${chap}`} mode={mode} focus={focusOn} cues={cueAts[chap]} lines={cueLines[chap]} body={ch.bodyAt} len={len}
        clock={sceneClock} base={starts[chap]} playing={status === 'playing'} w={W} h={H} still={still || frozen} lite={lite} battle={battle} label={label} />
    );
    if (ch.kind === 'intro' || frozen) {
      const d = Math.round(H * 0.56);
      const titleSize = clamp(Math.round(W * 0.062), 22, 52);
      const show = frozen ? 1 : between(t, 250, 800, 0, 1);
      return (
        <>
          {liveOn ? <>{living('title', null, false, `Tranh trận của chặng ${stageTitle}`)}<Shade w={W} h={H} /></> : <Sky w={W} h={H} t={t} len={len} still={still || frozen} />}
          <Animated.View style={{ position: 'absolute', left: W * 0.06, top: H * 0.16, width: W * 0.58, gap: Math.round(H * 0.025), opacity: show,
            transform: frozen || still ? [] : [{ translateY: between(t, 250, 800, 14, 0) }] }}>
            <View style={{ alignSelf: 'flex-start', backgroundColor: S.red, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 }}>
              <Txt f="heavy" size={clamp(Math.round(W * 0.02), 10, 15)} color="#ffffff" style={{ letterSpacing: 1.2 }}>PHẦN {campaignNo} · CHẶNG {order}</Txt>
            </View>
            <Txt f="displayHeavy" size={titleSize} color={liveOn ? ON_ART : S.deep} numberOfLines={3} style={liveOn ? ART_SHADOW : { textShadowColor: '#ffffff', textShadowRadius: 6, textShadowOffset: { width: 0, height: 2 } }} accessibilityRole="header">{stageTitle.toUpperCase()}</Txt>
            <Txt f="bold" size={clamp(Math.round(W * 0.025), 12, 19)} color={liveOn ? ON_ART_SOFT : S.ink} style={liveOn ? ART_SHADOW : undefined}>{place.trim() === stageTitle.trim() ? dateLabel : `${place} · ${dateLabel}`}</Txt>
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
          {liveOn ? <>{living('outro', null, false, `Tranh trận của chặng ${stageTitle}`)}<Shade w={W} h={H} /></> : <Sky w={W} h={H} t={t} len={len} still={still} />}
          <Animated.View style={{ position: 'absolute', left: W * 0.07, top: H * 0.22, width: W * 0.56, gap: Math.round(H * 0.03), opacity: between(t, 150, 650, 0, 1) }}>
            <View style={{ alignSelf: 'flex-start', backgroundColor: S.red, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 6 }}>
              <Txt f="heavy" size={clamp(Math.round(W * 0.045), 18, 36)} color="#ffffff" style={{ letterSpacing: 2 }}>HẾT CHUYỆN</Txt>
            </View>
            <Txt f="displayHeavy" size={clamp(Math.round(W * 0.036), 16, 30)} color={liveOn ? ON_ART : S.deep} style={liveOn ? ART_SHADOW : undefined}>Giờ mình cùng nhận nhiệm vụ nhé!</Txt>
          </Animated.View>
          <Animated.View style={{ position: 'absolute', left: W * 0.62, top: H * 0.14, transform: flyIn(t, 1000, W * 0.4, H, still) as never }}>
            <Dragon art={DRAGON.dangYeu} size={d} bob={bob} still={still} label="Rồng Con chào tạm biệt" />
          </Animated.View>
        </>
      );
    }
    // chương trang: tranh của trang, tên trang ở góc trên lúc đầu chương
    const p = story.pages[ch.page];
    const art = artOf(p);
    const even = ch.page % 2 === 0;
    const body = ch.bodyAt;
    const dragonArt = art.fit === 'map' ? DRAGON.hocGia : BATTLE_TITLE.test(p.title) ? DRAGON.raTran : DRAGON.vui;
    let pic: React.ReactNode;
    let dragonBox: { left: number; top: number; size: number };
    /** chỗ của tên trang: góc trên trái; trang chân dung thì ở bên phải nhân vật (không che đầu nhân vật) */
    let titleLeft = 12, titleMax = Math.max(180, Math.min(W * 0.6, 460));
    if (art.fit === 'scene') {
      if (liveOn) pic = living('scene', focusOf(p.art), BATTLE_TITLE.test(p.title), `Tranh minh họa: ${p.title}`);
      else {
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
      }
      const size = Math.round(H * 0.36);
      dragonBox = { left: Math.round(W * 0.015), top: H - size - Math.round(H * 0.02), size };
    } else if (art.fit === 'portrait') {
      const ch2 = Math.round(H * 0.9), cw = Math.round(ch2 * art.aspect);
      const figLeft = Math.round(W * 0.12), figTop = H - ch2 - Math.round(H * 0.03);
      // 13/12/2026 (người dùng gửi ảnh chân dung tròn thứ hai bị Rồng Con che): Rồng Con sát mép phải, chân dung tròn xếp thành cột ở khoảng trống
      // giữa nhân vật đứng và Rồng Con, cỡ theo khoảng trống đó; nhân vật đứng có nhãn tên (màn rộng) để biết đang là ai
      const size = Math.round(H * 0.42);
      dragonBox = { left: W - size - Math.round(W * 0.015), top: Math.max(Math.round(H * 0.16), 54), size };
      const bandL = figLeft + cw + 8, bandW = Math.max(0, dragonBox.left - 8 - bandL);
      const badge = Math.round(Math.min(H * 0.17, bandW * 0.62));
      titleLeft = bandL; titleMax = Math.max(140, W - bandL - 12);
      // web: nhân vật thở nhẹ (phình ra từ chân, nhịp 4,2 giây theo đồng hồ của video – tạm dừng thì đứng yên)
      const breath = liveOn && !still ? Animated.modulo(t, 4200).interpolate({ inputRange: [0, 2100, 4200], outputRange: [1, 1.014, 1] }) : null;
      pic = (
        <>
          {liveOn ? (
            <>
              {living('portrait', null, false, `Cảnh nền: ${p.title}`)}
              {/* quầng sáng sau người như đèn chiếu, bóng dưới chân */}
              <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
                <Defs>
                  <RadialGradient id="storyHalo" cx="50%" cy="50%" rx="50%" ry="50%">
                    <Stop offset="0" stopColor="#fff1cf" stopOpacity={0.5} />
                    <Stop offset="0.6" stopColor="#ffd9a0" stopOpacity={0.16} />
                    <Stop offset="1" stopColor="#ffd9a0" stopOpacity={0} />
                  </RadialGradient>
                </Defs>
                <Ellipse cx={figLeft + cw / 2} cy={figTop + ch2 * 0.45} rx={cw * 0.95} ry={ch2 * 0.56} fill="url(#storyHalo)" />
                <Ellipse cx={figLeft + cw / 2} cy={H * 0.95} rx={cw * 0.42} ry={H * 0.035} fill="rgba(10,6,2,0.42)" />
              </Svg>
            </>
          ) : (
            <>
              <Sky w={W} h={H} t={t} len={len} ground still={still} />
              <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
                <Ellipse cx={figLeft + cw / 2} cy={H * 0.95} rx={cw * 0.42} ry={H * 0.035} fill="rgba(40,60,20,0.25)" />
              </Svg>
            </>
          )}
          <Animated.View style={{ position: 'absolute', left: figLeft, top: figTop, width: cw, height: ch2, transform: breath ? [{ translateY: ch2 / 2 }, { scaleY: breath }, { translateY: -ch2 / 2 }] : [] }}>
            <CastFigure person={lead} fallback={art.src} w={cw} h={ch2} still={still} label={`Nhân vật: ${p.title}`} />
          </Animated.View>
          {castOn && lead && castArt(lead) && W >= 560 ? (
            <View pointerEvents="none" style={{ position: 'absolute', left: figLeft, top: Math.max(6, figTop - 26), width: cw, alignItems: 'center' }}>
              <NameTag name={lead.name} side={lead.side} size={Math.round(H * 0.17)} maxW={cw} testID="cast-lead-name" />
            </View>
          ) : null}
          {castOn && badge >= 30 ? <CastCameos text={cueNow} size={badge} still={still} skip={lead?.code} stack width={bandW} at={{ left: bandL, top: Math.round(H * 0.07) }} campaignNo={campaignNo} /> : null}
        </>
      );
    } else {
      pic = (
        <>
          <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, backgroundColor: '#efe2c8' }} />
          {/* bản đồ và nhân vật trên bản đồ phóng cùng nhau */}
          <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transform: still ? [] : [{ scale: between(t, body - 400, len, 1, 1.08) }] }}>
            <Image source={art.src} resizeMode="contain" accessibilityLabel={`Bản đồ: ${p.title}`} style={{ width: W, height: H }} />
            {castOn ? <CastMap text={cueNow} campaignNo={campaignNo} pageKey={`${code}-${ch.page}`} box={containBox(W, H, art.aspect)} still={still} /> : null}
          </Animated.View>
          {/* web: mép giấy tối dần như tấm bản đồ cũ trải trên bàn */}
          {liveOn ? (
            <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
              <Defs>
                <RadialGradient id="storyPaper" cx="50%" cy="50%" rx="62%" ry="62%">
                  <Stop offset="0.62" stopColor="#4a2e12" stopOpacity={0} />
                  <Stop offset="1" stopColor="#4a2e12" stopOpacity={0.42} />
                </RadialGradient>
              </Defs>
              <Rect x={0} y={0} width={W} height={H} fill="url(#storyPaper)" />
            </Svg>
          ) : null}
        </>
      );
      const size = Math.round(H * 0.32);
      dragonBox = { left: W - size - Math.round(W * 0.012), top: H - size - Math.round(H * 0.02), size };
    }
    // tên trang: hiện từ đầu chương (lúc Rồng Con đọc tên trang), mờ đi khoảng một giây sau khi bắt đầu kể (trang chân dung: mờ đi ngay lúc bắt đầu kể,
    // chỗ đó dành cho chân dung tròn của người được nhắc tới); đang nghe lại câu có đáp án thì ẩn
    const titleGone = Math.max(451, art.fit === 'portrait' ? body : body + 700);
    // đã xem xong: nhãn "Đã xem xong" ở góc trên phải (rộng khoảng 120 px) – tên trang thu hẹp cho khỏi chạm nhãn, không đủ chỗ thì xuống dưới nhãn
    const roomBeside = W - 128 - titleLeft;
    const titleTop = watched && roomBeside < 150 ? 44 : 12;
    if (watched && roomBeside >= 150) titleMax = Math.min(titleMax, roomBeside);
    // khung nhỏ (điện thoại): tên trang một dòng, chữ nhỏ hơn – tên đầy đủ có ở dưới khung video
    const titleSize = W < 480 ? 14 : clamp(Math.round(W * 0.03), 15, 24);
    return (
      <>
        {pic}
        {castOn && art.fit === 'scene' ? <CastCameos text={cueNow} size={Math.round(H * 0.2)} still={still} at={{ right: 10, top: watched ? 44 : 10 }} campaignNo={campaignNo} /> : null}
        <Animated.View pointerEvents="none" testID="story-dragon" style={{ position: 'absolute', left: dragonBox.left, top: dragonBox.top, opacity: still ? 1 : between(t, body - 200, body + 300, 0, 1) }}>
          <Dragon art={dragonArt} size={dragonBox.size} bob={bob} still={still} label="Rồng Con đang kể" />
        </Animated.View>
        {/* tên trang như tên cảnh trong phim tài liệu (thay thẻ "TRANG n/N" phủ kín khung như trang chiếu) */}
        {focus && focus.chap === chap ? null : (
          <Animated.View pointerEvents="none" testID="story-lower-third" accessibilityLabel={`Trang ${ch.page + 1} trên ${pages}: ${p.title}`}
            style={{ position: 'absolute', left: titleLeft, top: titleTop, maxWidth: titleMax, flexDirection: 'row', gap: 10, borderRadius: 12, paddingVertical: 8, paddingLeft: 10, paddingRight: 14,
              backgroundColor: 'rgba(22,13,6,0.62)',
              opacity: still ? between(t, titleGone, titleGone + 450, 1, 0) : t.interpolate({ inputRange: [0, 450, titleGone, titleGone + 450], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
              transform: still ? [] : [{ translateX: between(t, 0, 450, -18, 0) }] }}>
            <View style={{ width: 4, borderRadius: 2, backgroundColor: S.gold }} />
            <View style={{ flexShrink: 1, gap: 2 }}>
              <Txt f="heavy" size={clamp(Math.round(W * 0.017), 11, 13)} color="#ffd98a" style={{ letterSpacing: 1.5 }}>TRANG {ch.page + 1}/{pages}</Txt>
              <Txt f="displayHeavy" size={titleSize} color="#ffffff" numberOfLines={W < 480 ? 1 : 2} style={{ lineHeight: Math.round(titleSize * 1.25) }}>{p.title}</Txt>
            </View>
          </Animated.View>
        )}
      </>
    );
  };

  const cueText = ch.cues[cue]?.text ?? '';
  /** câu phụ đề đang đọc là câu có đáp án em đang nghe lại */
  const focused = Boolean(focus && focus.chap === chap && cue >= focus.from && cue <= focus.last);
  const showSub = (cc || focused) && status !== 'poster' && status !== 'ended' && status !== 'quiz' && W > 0 && cueText && !(ch.kind === 'page' && tick < ch.bodyAt - 150);
  const quizNo = quiz ? checks.findIndex((x) => x.id === quiz.id) + 1 : 0;
  const subInset = ch.kind === 'page' ? (() => {
    const fit = artOf(story.pages[ch.page]).fit;
    const d = fit === 'scene' ? Math.round(H * 0.36) : fit === 'map' ? Math.round(H * 0.32) : 0;
    return fit === 'scene' ? { left: Math.round(W * 0.015) + d, right: 10 } : fit === 'map' ? { left: 10, right: Math.round(W * 0.012) + d } : { left: 10, right: 10 };
  })() : { left: 10, right: Math.round(W * 0.3) };
  const inFrame = status === 'quiz' || atFinale; // câu hỏi / phần cuối nằm trong khung: khung cao thêm khi cần
  const cover = { position: 'absolute' as const, left: 0, top: 0, width: '100%' as const, height: H || '100%' as const };

  const fs = full !== 'off';
  // toàn màn hình: khung 16:9 lớn nhất vừa màn hình, chừa chỗ cho thanh điều khiển ở dưới (đo lúc đang phát; câu hỏi hiện thì khung giữ nguyên cỡ)
  const frameW = fs && vp.w ? Math.floor(Math.min(vp.w, Math.max(280, ((vp.h - ctrlH) * 16) / 9))) : 0;
  // điện thoại xoay ngang: màn thấp nên tranh hẹp; thanh điều khiển vẫn rộng tới 640px để nằm một hàng (tranh ở giữa, hai bên viền tối)
  const boxW = frameW ? Math.min(vp.w, Math.max(frameW, 640)) : 0;

  return (
    <View testID="story-video" ref={rootRef} style={fs ? FULL_STYLE[full] : undefined}>
      <View style={boxW ? { width: boxW, alignSelf: 'center', marginVertical: 'auto' } : undefined} testID={fs ? 'video-fullscreen-box' : undefined}>
      <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w !== size.w) setSize({ w, h: Math.round(w * 9 / 16) }); }}
        style={{ width: frameW || '100%', ...(frameW ? { alignSelf: 'center' as const } : null), ...(H ? { minHeight: H } : { aspectRatio: 16 / 9 }), overflow: 'hidden', backgroundColor: inFrame ? '#22394a' : '#cde9f5' }}>
        <Pressable onPress={status === 'poster' ? play : inFrame || status === 'ended' ? undefined : play} accessibilityRole="button" testID="video-frame"
          accessibilityLabel={status === 'playing' ? 'Tạm dừng video' : status === 'ended' ? 'Video đã hết' : status === 'quiz' ? 'Video dừng: trả lời câu hỏi' : 'Phát video Rồng Con kể chuyện'}
          style={cover}>
          {scene()}
          {showSub ? <Subtitle text={cueText} w={W} left={subInset.left} right={subInset.right} focus={focused} /> : null}
        </Pressable>
        {(status === 'poster' && W >= 560) || status === 'paused' ? (
          <View pointerEvents="box-none" style={[cover, { alignItems: 'center', justifyContent: 'center' }]}>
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
            style={{ position: 'absolute', right: 12, top: Math.max(0, H - 66), width: 54, height: 54, borderRadius: 99, backgroundColor: S.red, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#ffffff' }}>
            <Play size={24} color="#ffffff" fill="#ffffff" />
          </Pressable>
        ) : null}
        {/* câu hỏi ngay trong khung video: tranh mờ phía sau, khung cao thêm nếu câu hỏi dài */}
        {status === 'quiz' && quiz ? (
          <View style={{ minHeight: H, backgroundColor: 'rgba(20, 34, 44, 0.62)', alignItems: 'center', justifyContent: 'center', padding: W < 480 ? 8 : 16 }} testID="video-quiz">
            <QuestionCard key={`${quiz.id}${answers[quiz.id]?.tries ?? 0}`} check={quiz} no={quizNo} total={checks.length} answer={answers[quiz.id] ?? null}
              mode={answers[quiz.id]?.ok ? 'right' : wrongNow ? 'wrong' : 'ask'} busy={asking} stars={okCount}
              onCheck={(c) => { void pick(c); }} onAgain={relisten} againLabel="Nghe lại câu này"
              againNote={answers[quiz.id]?.line ? 'Rồng Con tua lại đúng câu có đáp án. Em nghe kỹ rồi chọn lại nhé.' : 'Rồng Con kể lại trang này. Em nghe kỹ rồi chọn lại nhé.'}
              onContinue={resume} continueLabel={chap + 1 < chapters.length ? 'Tiếp tục' : 'Xem phần kết'} />
          </View>
        ) : null}
        {/* hết video: phần cuối ngay trong khung (xếp diễn biến, tổng kết, Kết thúc) */}
        {atFinale && finale ? (
          <View style={{ minHeight: H, backgroundColor: 'rgba(20, 34, 44, 0.62)', alignItems: 'center', justifyContent: 'center', padding: W < 480 ? 8 : 16 }} testID="video-finale">
            {finale(play)}
          </View>
        ) : null}
        {status === 'ended' && !finale ? (
          <View style={{ position: 'absolute', left: 0, right: 0, top: Math.max(0, H - 58), flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap', paddingHorizontal: 10 }}>
            <GameButton title="Xem lại" icon={RotateCcw} tone="paper" size="sm" onPress={play} testID="video-replay" />
          </View>
        ) : null}
        {watched && !inFrame ? (
          <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 8, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(43,29,18,0.78)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }} testID="video-star">
            <Star size={15} color={S.gold} fill={S.gold} />
            <Txt f="heavy" size={12.5} color="#ffffff">Đã xem xong</Txt>
          </View>
        ) : null}
        {focus && status === 'playing' ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 10, top: 40, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: S.gold, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 }} testID="video-relisten">
            <Headphones size={14} color={S.goldInk} />
            <Txt f="heavy" size={12.5} color={S.goldInk}>Nghe lại câu có đáp án</Txt>
          </View>
        ) : null}
      </View>

      <View style={[{ padding: 14, gap: 10 }, fs ? { backgroundColor: S.white } : null]}
        onLayout={fs && !inFrame ? (e) => { const h = Math.round(e.nativeEvent.layout.height); setCtrlH((v) => (Math.abs(v - h) > 3 ? h : v)); } : undefined}>
        {status === 'poster' ? (
          <>
            <Txt f="displayHeavy" size={20} color={S.ink} accessibilityRole="header">Rồng Con kể chuyện</Txt>
            <Txt size={14.5} color={S.muted} style={{ lineHeight: 21 }}>
              Rồng Con đọc đủ {pages} trang câu chuyện, có tranh và phụ đề.{checks.length ? ` Video dừng ở ${checks.length} câu hỏi: chọn sai thì nghe lại câu có đáp án rồi chọn lại.` : ''} Cuối video em xếp lại diễn biến. Xong hết thì được một ngôi sao.
            </Txt>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <GameButton title="Xem Rồng Con kể chuyện" icon={Play} size="lg" onPress={play} testID="video-play" style={{ flexGrow: 1 }} />
              <GameButton title="Đọc từng trang" icon={BookOpen} tone="paper" size="lg" onPress={onRead} testID="video-read" />
            </View>
          </>
        ) : inFrame ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Txt size={13} color={S.muted} style={{ flex: 1 }}>{status === 'quiz' ? 'Video đang dừng ở câu hỏi. Trả lời xong thì xem tiếp.' : 'Đã hết video. Làm nốt phần cuối ở trên nhé.'}</Txt>
            {fs ? <IconBtn icon={Minimize2} label="Thoát toàn màn hình" onPress={exitFull} testID="video-fullscreen" active /> : null}
          </View>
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
                    {mark ? <View pointerEvents="none" style={{ position: 'absolute', right: -3, top: 16, width: 12, height: 12, borderRadius: 6, backgroundColor: checks.some((x) => x.page === c.page + 1 && answers[x.id]?.ok) ? S.green : S.gold, borderWidth: 2, borderColor: '#ffffff' }} /> : null}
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
                <IconBtn icon={BookOpen} label="Đọc từng trang" onPress={read} testID="video-read" />
                {Platform.OS === 'web' ? <IconBtn icon={fs ? Minimize2 : Maximize2} label={fs ? 'Thoát toàn màn hình' : 'Toàn màn hình'} onPress={toggleFull} testID="video-fullscreen" active={fs} /> : null}
              </View>
            </View>
            {checks.length && !fs ? (
              <Txt size={12.5} color={S.muted} testID="video-dots-note">
                Chấm trên thanh là chỗ có câu hỏi (vàng: chưa trả lời, xanh: đã đúng – {okCount}/{checks.length} câu).{free ? ' Em đã xem xong nên bấm thanh để tua tới đoạn bất kỳ.' : relearn ? ' Em đang học lại: xem lại từ đầu, chưa tua vượt lên trước được.' : ' Lần đầu xem chưa tua vượt lên trước được, chỉ xem lại đoạn đã xem.'}
              </Txt>
            ) : null}
          </>
        )}
      </View>
      </View>
    </View>
  );
};

// ---------------------------------------------------------------------- phần cuối: xếp diễn biến → tổng kết → Kết thúc?
/** Điểm một câu hỏi trong video: đúng ngay lần đầu 100, đúng sau khi nghe lại 50 (giống trang kết quả của chặng) */
export const checkPoints = (a: StoryAnswer | undefined): number => (a?.ok ? (a.first ? 100 : 50) : 0);
/** Điểm xếp diễn biến từ độ chính xác tốt nhất (n / (n + lỗi)): 100 mỗi sự kiện, mỗi lỗi trừ 20, ít nhất 20 mỗi sự kiện – như máy chủ chấm */
export function timelinePointsFrom(events: number, accuracy: number): { points: number; mistakes: number } {
  const mistakes = accuracy > 0 ? Math.max(0, Math.round((events * 100) / accuracy - events)) : 0;
  return { points: Math.max(events * 20, events * 100 - mistakes * 20), mistakes };
}

/**
 * Phần cuối của video / bản đọc (12/12/2026, theo mẫu H5P người dùng gửi): Xếp diễn biến (chặng có từ 3 sự kiện, chưa xếp xong) → bảng tổng kết
 * "câu hỏi – kết quả – điểm" kèm tổng điểm → bấm Kết thúc thì hỏi lại "Kết thúc?" (Hủy / Kết thúc) → màn cha báo máy chủ đã xem xong và trao sao.
 */
export const StoryFinale: React.FC<{
  session: Session; stageId: number; narrow: boolean; mode: 'video' | 'read';
  checks: StoryCheck[]; answers: Record<string, StoryAnswer>;
  /** số sự kiện của trò Xếp diễn biến (dưới 3: chặng không có trò này) và độ chính xác tốt nhất nếu em đã xếp xong trước đó */
  events: number; passedBest: number | null;
  busy: boolean; onFinish: () => void; onReplay: () => void; replayLabel: string;
  /** em vừa xếp xong diễn biến (màn cha tải lại chặng) */
  onTimeline?: (f: TimelineFinished) => void;
  onCompleted?: (c: Completion) => void;
  /** lỗi khi báo máy chủ đã xem xong (hiện ngay trong hộp "Kết thúc?") */
  error?: string | null;
  /** em đang phải học lại vì sai 3 lần ở Xếp diễn biến (chưa trả lời lại đủ câu hỏi) */
  relearn?: boolean;
  /** vừa sai đủ 3 lần: màn cha tải lại chặng (máy chủ đã ghi phải học lại) */
  onFailed?: () => void;
  /** mở thẳng trò Xếp diễn biến (bấm "Xếp diễn biến" ở hàng phần nhỏ của bước 1), kể cả khi đã xếp xong trước đó */
  startAt?: 'timeline';
}> = ({ session, stageId, narrow, mode, checks, answers, events, passedBest, busy, onFinish, onReplay, replayLabel, onTimeline, onCompleted, error = null, relearn = false, onFailed, startAt }) => {
  const hasTimeline = events >= 3;
  const [tl, setTl] = useState<{ finished: TimelineFinished; order: TimelineLine[] } | null>(null);
  const [phase, setPhase] = useState<'timeline' | 'summary' | 'confirm' | 'relearn'>(hasTimeline && relearn ? 'relearn' : hasTimeline && (passedBest === null || startAt === 'timeline') ? 'timeline' : 'summary');
  const still = useReduceMotion();
  useEffect(() => {
    // hộp "Kết thúc?": chỉ cuộn vừa đủ thấy cả hộp (hộp nằm ngay trên nút Kết thúc em vừa bấm), không kéo về đầu bảng tổng kết
    const tm = setTimeout(() => (phase === 'confirm' ? reveal('story-confirm-box', 'near', still) : reveal(phase === 'timeline' ? 'tl-board' : phase === 'relearn' ? 'story-relearn' : 'story-summary', 'top', still)), 80);
    return () => clearTimeout(tm);
  }, [phase, still]);
  useKeys((k) => {
    if (phase === 'confirm') { if (k === 'Escape') setPhase('summary'); else if (k === 'Enter' && !busy) onFinish(); }
  }, phase === 'confirm');

  const card = { width: '100%' as const, maxWidth: phase === 'timeline' ? 980 : 660, backgroundColor: S.white, borderRadius: 16, padding: narrow ? 12 : 18, gap: 12 };
  if (phase === 'timeline') {
    return (
      <View style={card}>
        <TimelineBoard session={session} stageId={stageId} narrow={narrow} onCompleted={onCompleted}
          onFinished={(finished, order) => { setTl({ finished, order }); setPhase('summary'); onTimeline?.(finished); }}
          onFailed={() => { setPhase('relearn'); onFailed?.(); }} />
      </View>
    );
  }
  if (phase === 'relearn') {
    // 12/12/2026 (người dùng: "Sai đúng 3 lần thì học lại"): xem lại câu chuyện từ đầu, trả lời lại các câu hỏi rồi mới xếp lại
    return (
      <View style={[card, { maxWidth: 620, alignItems: 'center' }]} testID="story-relearn" accessibilityRole="alert">
        <Image source={AVATAR_ART['rong-con-hoc-gia']} style={{ width: 84, height: 84 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
        <Txt f="heavy" size={12} color={S.red} style={{ letterSpacing: 1.2 }}>HỌC LẠI</Txt>
        <Txt f="displayHeavy" size={21} color={S.ink} center accessibilityRole="header">Sai 3 lần rồi, mình học lại nhé!</Txt>
        <Txt size={15} color={S.ink} center style={{ lineHeight: 22 }}>
          Em xem lại câu chuyện từ đầu và trả lời lại {checks.length} câu hỏi. Nhớ để ý các mốc thời gian nhé. Xong thì Rồng Con cho em xếp lại diễn biến.
        </Txt>
        <GameButton title={replayLabel === 'Đọc lại từ đầu' ? 'Đọc lại từ đầu' : 'Xem lại từ đầu'} icon={RotateCcw} size="lg" onPress={onReplay} testID="story-relearn-go" style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const vPoints = checks.reduce((a, c) => a + checkPoints(answers[c.id]), 0);
  const tlRow = !hasTimeline ? null : tl ? { points: tl.finished.points, mistakes: tl.finished.mistakes } : passedBest !== null ? timelinePointsFrom(events, passedBest) : null;
  const total = vPoints + (tlRow?.points ?? 0);
  const max = checks.length * 100 + (hasTimeline ? events * 100 : 0);
  const pct = max ? Math.round((total / max) * 100) : 100;
  const cell = { paddingVertical: 8, paddingHorizontal: 8 };
  return (
    <View style={card} testID="story-summary">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: S.goldSoft, borderWidth: 2, borderColor: S.goldDeep, alignItems: 'center', justifyContent: 'center' }}>
          <ListChecks size={22} color={S.goldInk} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt f="heavy" size={12} color={S.red} style={{ letterSpacing: 1.2 }}>TỔNG KẾT</Txt>
          <Txt f="displayHeavy" size={20} color={S.ink} accessibilityRole="header">{mode === 'read' ? 'Em đã đọc hết câu chuyện!' : 'Em đã xem hết câu chuyện!'}</Txt>
        </View>
      </View>

      {/* bảng câu hỏi – kết quả – điểm, như bảng nộp bài của video tương tác */}
      <View style={{ borderWidth: 1.5, borderColor: S.line2, borderRadius: 12, overflow: 'hidden' }} testID="story-summary-table" accessibilityRole="summary">
        <View style={{ flexDirection: 'row', backgroundColor: '#eef6fa' }}>
          <Txt f="heavy" size={13} color={S.ink} style={[cell, { flex: 1 }]}>Câu hỏi</Txt>
          <Txt f="heavy" size={13} color={S.ink} style={[cell, { width: narrow ? 92 : 130 }]}>Kết quả</Txt>
          <Txt f="heavy" size={13} color={S.ink} style={[cell, { width: 58, textAlign: 'right' }]}>Điểm</Txt>
        </View>
        {checks.map((c, i) => {
          const a = answers[c.id];
          return (
            <View key={c.id} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: S.line, alignItems: 'center' }} testID={`story-summary-row-${c.id}`}>
              <Txt size={13.5} color={S.ink} numberOfLines={2} style={[cell, { flex: 1 }]}>{i + 1}. {c.prompt}</Txt>
              <Txt f="bold" size={12.5} color={a?.ok ? (a.first ? S.greenInk : S.goldInk) : S.red} style={[cell, { width: narrow ? 92 : 130 }]}>
                {a?.ok ? (a.first ? 'Đúng ngay' : `Đúng ở lần ${a.tries ?? 2}`) : 'Chưa đúng'}
              </Txt>
              <Txt f="heavy" size={13.5} color={S.ink} style={[cell, { width: 58, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>{checkPoints(a)}</Txt>
            </View>
          );
        })}
        {hasTimeline ? (
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: S.line, alignItems: 'center' }} testID="story-summary-row-timeline">
            <Txt size={13.5} color={S.ink} style={[cell, { flex: 1 }]}>Xếp diễn biến ({events} sự kiện)</Txt>
            <Txt f="bold" size={12.5} color={tlRow ? (tlRow.mistakes ? S.goldInk : S.greenInk) : S.red} style={[cell, { width: narrow ? 92 : 130 }]}>
              {tlRow ? (tlRow.mistakes ? `Sai ${tlRow.mistakes} lần` : 'Không sai') : 'Chưa xếp'}
            </Txt>
            <Txt f="heavy" size={13.5} color={S.ink} style={[cell, { width: 58, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>{tlRow?.points ?? 0}</Txt>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', borderTopWidth: 2, borderTopColor: S.line2, backgroundColor: '#fffaf0', alignItems: 'center' }}>
          <Txt f="heavy" size={14} color={S.ink} style={[cell, { flex: 1 }]}>Tổng điểm</Txt>
          <Txt f="heavy" size={14} color={S.ink} style={[cell, { textAlign: 'right', fontVariant: ['tabular-nums'] }]} testID="story-summary-total">{num(total)}/{num(max)}</Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel={`Đạt ${pct} phần trăm số điểm`}>
        <Star size={20} color={S.goldDeep} fill={S.gold} />
        <View style={{ flex: 1, height: 12, borderRadius: 99, backgroundColor: '#eef4f7', borderWidth: 1.5, borderColor: S.line2, overflow: 'hidden' }}>
          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: S.gold }} />
        </View>
        <Txt f="heavy" size={14} color={S.ink}>{pct}%</Txt>
      </View>
      <Txt size={12.5} color={S.muted} style={{ lineHeight: 18 }}>
        Mỗi câu hỏi: đúng ngay 100 điểm, đúng sau khi nghe lại 50 điểm.{hasTimeline ? ' Xếp diễn biến: 100 điểm mỗi sự kiện, mỗi lần sai trừ 20.' : ''}
      </Txt>
      {tl?.order.length ? (
        <View style={{ gap: 4, borderRadius: 12, padding: 10, backgroundColor: S.greenSoft }} testID="tl-answer">
          <Txt f="heavy" size={13} color={S.greenInk}>Thứ tự đúng của diễn biến</Txt>
          {tl.order.map((x, i) => <Txt key={x.id} size={13} color={S.ink}>{i + 1}. {x.text}{x.when ? ` · ${x.when}` : ''}</Txt>)}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <GameButton title="Kết thúc" icon={Flag} size="lg" onPress={() => setPhase('confirm')} testID="story-finish" style={{ flexGrow: 1 }} />
        <GameButton title={replayLabel} icon={RotateCcw} tone="paper" size="lg" onPress={onReplay} testID="story-replay" />
      </View>
      {phase === 'confirm' ? (
        // hộp "Kết thúc?" phủ lên bảng tổng kết (như hộp xác nhận nộp bài của video tương tác)
        <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 16, backgroundColor: 'rgba(20, 34, 44, 0.55)', alignItems: 'center', justifyContent: 'flex-end', padding: 12 }} testID="story-confirm">
          {/* lớp bọc có đệm dưới 12 px: cuộn tới hộp thì hộp cách mép dưới màn hình một chút, không dính sát */}
          <View style={{ width: '100%', maxWidth: 380, paddingBottom: 12 }} testID="story-confirm-box">
            <View style={{ backgroundColor: S.white, borderRadius: 16, borderWidth: 3, borderColor: S.red, padding: 16, gap: 10 }} accessibilityRole="alert">
              <Txt f="displayHeavy" size={20} color={S.ink} accessibilityRole="header">Kết thúc?</Txt>
              <Txt size={14.5} color={S.ink} style={{ lineHeight: 21 }}>Em được {num(total)}/{num(max)} điểm. Bấm Kết thúc để nhận ngôi sao rồi sang nhận nhiệm vụ.</Txt>
              {error ? <Txt f="semibold" size={13.5} color={S.red} accessibilityRole="alert" testID="story-confirm-error" style={{ lineHeight: 19 }}>{error}</Txt> : null}
              <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <GameButton title="Hủy" tone="paper" size="md" onPress={() => setPhase('summary')} testID="story-confirm-cancel" />
                <GameButton title={busy ? 'Đang lưu…' : 'Kết thúc'} icon={Check} size="md" disabled={busy} onPress={onFinish} testID="story-confirm-ok" />
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
};
