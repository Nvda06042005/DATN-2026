/**
 * Giọng đọc và phụ đề của video "Rồng Con kể chuyện" (bước 1 · Nghe kể chuyện, 01/12/2026).
 *
 * Video được dựng ngay trên trang từ câu chuyện của chặng (máy chủ gửi `quan_lenh.story`): mở đầu (lời chào) → mỗi trang một chương
 * (tiêu đề rồi nội dung, đọc đủ nguyên văn) → lời kết. Giọng là tệp MP3 tạo sẵn bằng `scripts/build-story-voice.py` (bảng tra
 * `lib/story-voice-data.ts`). Mỗi đoạn có khóa chữ (`key`): chữ của chặng đã đổi (migration mới) mà chưa đọc lại thì khóa không khớp, đoạn đó
 * không phát giọng cũ – phụ đề vẫn chạy theo thời gian ước tính. Ứng dụng gốc (không có thẻ audio của trình duyệt) cũng chỉ chạy phụ đề.
 */
import { Platform } from 'react-native';
import * as ReactNative from 'react-native';
import type { StageStory } from '@/types/saga';
import { OUTRO_TEXT, OUTRO_VOICE, STORY_VOICE } from '@/lib/story-voice-data';

/** Nguồn tệp âm thanh: bản web xuất ra là chuỗi đường dẫn, máy chủ phát triển của Metro là số trong bảng tài sản */
export type VoiceSource = number | string | { uri?: string };
export type VoiceClip = { src: VoiceSource; key: string; ms: number; at: number[]; end: number[] };

/** FNV-1a 32 bit trên mã từng ký tự – giống `text_key` trong scripts/build-story-voice.py */
export function textKey(s: string): string {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Chữ của một trang khi đọc: tiêu đề rồi nội dung – giống `page_display` trong scripts/build-story-voice.py */
export function pageDisplay(title: string, text: string): string {
  const t = title.trim();
  return `${t}${/[.!?…]$/.test(t) ? ' ' : '. '}${text.trim()}`;
}

export type Cue = { at: number; text: string };
export type ChapterKind = 'intro' | 'page' | 'outro';
export type Chapter = {
  kind: ChapterKind;
  /** chỉ số trang của câu chuyện (chương mở đầu / kết: -1) */
  page: number;
  title: string;
  cues: Cue[];
  /** độ dài chương (ms) */
  ms: number;
  /** chương trang: lúc bắt đầu nội dung (thẻ tiêu đề → tranh) */
  bodyAt: number;
  clip: VoiceClip | null;
};

const MS_PER_CHAR = 62; // ước tính khi không có giọng: gần bằng tốc độ đọc của giọng Rồng Con
const SENTENCE_GAP = 320;
const TAIL = 500; // nghỉ một chút sau mỗi chương
const LONG_CUE = 130; // câu dài hơn thì chia đôi ở dấu phẩy để phụ đề không quá 3 dòng trên điện thoại

/** Tách câu theo dấu kết câu (giữ dấu ngoặc / nháy đóng đi liền) */
function splitSentences(s: string): string[] {
  const out = s.match(/[^.!?…]+(?:[.!?…]+["”’)\]]*|$)\s*/g) ?? [s];
  return out.map((x) => x.trim()).filter(Boolean);
}

/** Câu quá dài: chia ở dấu phẩy / chấm phẩy gần giữa nhất, thời gian chia theo số chữ */
function splitLong(cue: Cue, next: number): Cue[] {
  const t = cue.text;
  if (t.length <= LONG_CUE) return [cue];
  const mid = t.length / 2;
  let best = -1;
  for (let i = 0; i < t.length; i += 1) {
    if ((t[i] === ',' || t[i] === ';' || t[i] === ':') && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  }
  if (best < 20 || best > t.length - 20) return [cue];
  const a = t.slice(0, best + 1).trim(), b = t.slice(best + 1).trim();
  const at2 = cue.at + Math.round((next - cue.at) * (a.length / t.length));
  return [...splitLong({ at: cue.at, text: a }, at2), ...splitLong({ at: at2, text: b }, next)];
}

function estimateCues(display: string): { cues: Cue[]; ms: number } {
  let at = 0;
  const cues = splitSentences(display).map((text) => {
    const c = { at, text };
    at += text.length * MS_PER_CHAR + SENTENCE_GAP;
    return c;
  });
  return { cues, ms: at };
}

/** Phụ đề từ mốc câu của đoạn giọng: cắt đúng chữ gốc theo vị trí cuối từng câu */
function clipCues(display: string, clip: VoiceClip): Cue[] {
  const cues: Cue[] = [];
  let from = 0;
  clip.end.forEach((end, i) => {
    const text = display.slice(from, Math.min(end, display.length)).trim();
    from = end;
    if (text) cues.push({ at: clip.at[i] ?? 0, text });
  });
  return cues.length ? cues : [{ at: 0, text: display }];
}

function chapterOf(kind: ChapterKind, page: number, title: string, display: string, clip: VoiceClip | undefined): Chapter {
  const ok = clip && clip.key === textKey(display) ? clip : null;
  const base = ok ? { cues: clipCues(display, ok), ms: ok.ms } : estimateCues(display);
  const cues = base.cues.flatMap((c, i) => splitLong(c, base.cues[i + 1]?.at ?? base.ms));
  // chương trang: câu đầu là tiêu đề (thẻ tiêu đề), nội dung bắt đầu từ câu thứ hai
  const bodyAt = kind === 'page' ? (base.cues[1]?.at ?? Math.min(2600, base.ms)) : 0;
  return { kind, page, title, cues, ms: base.ms + TAIL, bodyAt, clip: ok };
}

/** Các chương của video cho một chặng: mở đầu, từng trang, kết */
export function buildChapters(code: string, story: StageStory): Chapter[] {
  const voice = STORY_VOICE[code];
  const list: Chapter[] = [chapterOf('intro', -1, 'Mở đầu', story.greeting.trim(), voice?.greeting)];
  story.pages.forEach((p, i) => list.push(chapterOf('page', i, p.title, pageDisplay(p.title, p.text), voice?.pages[i])));
  list.push(chapterOf('outro', -1, 'Kết thúc', OUTRO_TEXT, OUTRO_VOICE));
  return list;
}

/** Câu phụ đề đang đọc ở mốc `ms` của chương */
export function cueAt(ch: Chapter, ms: number): number {
  let i = 0;
  while (i + 1 < ch.cues.length && ch.cues[i + 1].at <= ms) i += 1;
  return i;
}

type RegisteredAsset = { httpServerLocation: string; name: string; type?: string };

/** Đường dẫn tệp âm thanh trên web (giống cách expo-video đọc tài sản trên web); ứng dụng gốc: không có */
export function clipUri(src: VoiceSource): string | null {
  if (Platform.OS !== 'web') return null;
  if (typeof src === 'string') return src;
  if (typeof src === 'object' && src && typeof src.uri === 'string') return src.uri;
  if (typeof src !== 'number') return null;
  const registry = (ReactNative as unknown as { AssetRegistry?: { getAssetByID: (id: number) => RegisteredAsset | undefined } }).AssetRegistry;
  const asset = registry?.getAssetByID(src);
  if (!asset) return null;
  const type = asset.type ? `.${asset.type}` : '';
  const path = `${__DEV__ ? asset.httpServerLocation : asset.httpServerLocation.replace(/\.\.\//g, '_')}/${asset.name}${type}`;
  const url = new URL(path, 'https://expo.dev');
  return url.toString().replace(url.origin, '');
}

/** mm:ss */
export function clock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
