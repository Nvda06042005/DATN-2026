/**
 * Nhạc nền "Hào khí Đông A" của các trang công khai: một thẻ Audio chung cho cả website (`SiteMusic` bọc ngoài các màn ở app/_layout.tsx).
 *
 * 09/12/2026 (người dùng gửi ảnh nút nốt nhạc đỏ: "tạo cho tôi nút button nhạc ... nhạc nào hào hùng với lịch sử thời Trần ... phù hợp với gamification"):
 * nút nhạc ở trang chủ. Bản "Hào khí Đông A" do Đông A tự soạn và tự tổng hợp (trống trận, chiêng, sáo trúc, đàn tranh, kèn; điệu ngũ cung Rê, 104 nhịp / phút,
 * 74 giây lặp liền mạch) – các bài hát nổi tiếng về thời Trần còn trong thời hạn bản quyền nên không dùng.
 * 22/12/2026 (người dùng: "cho nó vô trang là nhạc luôn tự bật đi"): vào trang là nhạc tự bật. Chrome, Safari, Firefox chặn tiếng khi người xem chưa thao tác
 * gì trên trang, lúc đó nhạc phát ở lần chạm / bấm chuột / bấm phím đầu tiên ở bất cứ chỗ nào. Bấm nút là tắt trong lần xem này; tải lại trang thì nhạc lại tự
 * bật (không nhớ lựa chọn tắt).
 * 23/12/2026 (người dùng: "vô toàn bộ này là nổi nhạc lên nè", chọn "Các trang công khai"): nhạc phát ở mọi trang công khai – trang chủ, trang đăng nhập
 * (cổng học tập, trang riêng của trường, quản lý tổng, chọn tài khoản đã lưu, quên mật khẩu), Điều khoản sử dụng, Câu hỏi thường gặp, Thông tin hình ảnh – và
 * chạy liền khi chuyển giữa các trang đó. Vào trang học sinh / giáo viên / quản trị (kể cả các màn chờ ngay trước khi vào tài khoản) thì nhạc nhỏ dần rồi dừng;
 * quay lại trang công khai thì phát tiếp. Trang công khai gọi `useSiteMusic()` (chỉ tính khi trang đang hiện: expo-router giữ các trang đã qua ở dưới) và đặt
 * `MusicButton` – trang nào đang phát nhạc cũng phải có nút tắt. Rời tab thì tạm dừng, quay lại thì phát tiếp. Bật giảm chuyển động: nút đứng yên.
 * 23/12/2026 lần 2 (người dùng: "khi vô trang là nhạc tự nó mở luôn mà nó chưa có được mở kìa", chọn "Màn chào Bấm để vào"): trình duyệt chặn tiếng thì
 * trang chủ hiện màn chào `MusicGate` – bấm "Vào trang" là nhạc phát ngay. Lúc vào trang, `SiteMusic` phát thử một đoạn im lặng (không tải gì qua mạng) để biết
 * trình duyệt có chặn không; trình duyệt cho phát tiếng thì nhạc tự phát như cũ, không hiện màn chào.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Music, X } from 'lucide-react-native';
import { BrandWordmark } from '@/components/brand-wordmark';
import { Loop } from '@/components/motion';
import { Txt } from '@/components/ui';
import { SKY_COURT as K } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-motion';
import { clipUri } from '@/lib/story-voice';

const WEB = Platform.OS === 'web';
const MUSIC = require('../assets/nhac/hao-khi-dong-a.m4a');
/** Tệp nhạc đã nén sẵn ở mức nhỏ (0,32 bản gốc, 09/12/2026) nên phát ở âm lượng đầy: iPhone không cho trang chỉnh `volume`, nhờ vậy vẫn nghe nhỏ như máy khác */
const MUSIC_VOLUME = 1;
/** Không còn trang công khai nào đang hiện thì chờ chừng này mới dừng nhạc: chuyển giữa hai trang công khai không làm nhạc ngắt quãng */
const LEAVE_MS = 700;
/** Nút nhạc (mọi kiểu đặt): bấm vào nút không tính là "thao tác đầu tiên", để nút tự xử lý */
const BUTTON = 'site-music';
/** Màn chào: nút "Vào trang không bật nhạc" – bấm vào cũng không tính là "thao tác đầu tiên" */
const QUIET = 'site-music-gate-quiet';
/** 0,05 giây im lặng (WAV 8 bit, 8 kHz, một kênh) để hỏi trình duyệt có cho trang phát tiếng khi người xem chưa thao tác không; không tải gì qua mạng */
const SILENT = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
/** Phát thử quá chừng này mà trình duyệt chưa trả lời thì coi như không biết: không hiện màn chào */
const PROBE_MS = 1500;
/** Màu chữ "Hào Khí" của tiêu đề trang chủ (HERO_INK của hero-title; không nhập tệp đó để trang đăng nhập không phải tải phần ánh kim) */
const GATE_INK = '#3a1a08';
const SPIN: Keyframe[] = [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }];
const BARS: Keyframe[][] = [0.35, 0.9, 0.55].map((lo, i) => [{ transform: `scaleY(${lo})` }, { transform: `scaleY(${i === 1 ? 0.3 : 1})` }, { transform: `scaleY(${lo})` }]);

type Zones = { enter: (key: symbol) => void; leave: (key: symbol) => void };
type MusicState = {
  on: boolean; hint: boolean; active: boolean; toggle: () => void;
  /** trình duyệt chặn tiếng lúc vào trang (phát thử đoạn im lặng bị từ chối) */
  blocked: boolean;
  /** màn chào: "Vào trang" (bật nhạc) / "Vào trang không bật nhạc" */
  enter: () => void; quiet: () => void;
  /** màn chào báo đang hiện / đã đóng */
  gateShown: (open: boolean) => void;
  /** người xem đã chạm / bấm chuột / bấm phím trên trang */
  interacted: () => boolean;
};
/** Hai lớp riêng: trang công khai chỉ đọc `Zones` (không đổi) nên không dựng lại mỗi khi nhạc bật / tắt; chỉ nút nhạc đọc trạng thái */
const ZoneContext = createContext<Zones | null>(null);
const StateContext = createContext<MusicState | null>(null);

export function SiteMusic({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const [hint, setHint] = useState(true);
  /** đang có trang công khai hiện ra (trang chủ, đăng nhập, thông tin) */
  const [active, setActive] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fade = useRef<ReturnType<typeof setInterval> | null>(null);
  /** âm lượng đang tiến tới (0 = đang nhỏ dần để dừng) */
  const fadingTo = useRef<number | null>(null);
  /** em muốn nghe nhạc: vào trang là bật (22/12/2026), bấm nút thì tắt trong lần xem này */
  const want = useRef(true);
  /** không có trang công khai nào đang hiện: nhạc nhường (đọc trong các hàm lắng nghe, không cần dựng lại) */
  const held = useRef(true);
  held.current = !active;
  const zones = useRef(new Set<symbol>());
  const leaving = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tried = useRef(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** trình duyệt chặn tiếng khi người xem chưa thao tác (biết nhờ phát thử đoạn im lặng lúc vào trang) */
  const [blocked, setBlocked] = useState(false);
  const probed = useRef(false);
  /** người xem đã chạm / bấm chuột / bấm phím (trình duyệt cũ không có `navigator.userActivation`) */
  const touched = useRef(false);
  /** màn chào đang hiện: lúc đó chỉ Enter / Space mới tính là thao tác (Tab để chuyển nút, Esc để đóng) */
  const gateOpen = useRef(false);

  const ensure = useCallback((): HTMLAudioElement | null => {
    if (!WEB || typeof window === 'undefined' || typeof window.Audio !== 'function') return null;
    if (!audio.current) {
      const uri = clipUri(MUSIC);
      if (!uri) return null;
      const a = new window.Audio(uri);
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      audio.current = a;
    }
    return audio.current;
  }, []);
  /**
   * Tăng / giảm âm lượng dần trong ~0,6 giây cho êm tai; giảm về 0 thì tạm dừng. Đếm đúng 20 nhịp rồi dừng hẳn: Safari trên iPhone / iPad
   * không cho trang đổi `volume` (luôn đọc ra 1), nếu chờ âm lượng về 0 thì không bao giờ tới và nhạc không tắt được (09/12/2026, sửa trên điện thoại).
   */
  const ramp = useCallback((to: number): void => {
    const a = audio.current;
    if (!a) return;
    if (fade.current) clearInterval(fade.current);
    fadingTo.current = to;
    const from = a.volume;
    let k = 0;
    fade.current = setInterval(() => {
      k += 1;
      try { a.volume = Math.min(1, Math.max(0, from + ((to - from) * k) / 20)); } catch { /* iPhone: âm lượng chỉ đọc */ }
      if (k < 20) return;
      if (fade.current) clearInterval(fade.current);
      fade.current = null;
      fadingTo.current = null;
      if (to === 0) a.pause();
    }, 30);
  }, []);
  /** phát nhạc; trả về false khi trình duyệt chặn (chưa có thao tác thật của người dùng) */
  const start = useCallback((): Promise<boolean> => {
    const a = ensure();
    if (!a) return Promise.resolve(false);
    // Âm lượng 0 lúc gọi play(): Firefox coi là "không có tiếng" nên cho phát khi người xem chưa thao tác, rồi tự dừng khi tiếng to dần lên – nút vẫn báo
    // "Đang phát" mà không có tiếng. Bắt đầu từ 0,01 để trình duyệt chặn tiếng nào cũng trả lời ngay là chặn (23/12/2026)
    if (a.volume === 0) { try { a.volume = 0.01; } catch { /* iPhone: âm lượng chỉ đọc */ } }
    return a.play().then(() => { setOn(true); ramp(MUSIC_VOLUME); return true; }).catch(() => { setOn(false); return false; });
  }, [ensure, ramp]);
  const stop = useCallback((): void => { setOn(false); ramp(0); }, [ramp]);
  /** phát nếu em muốn nghe, tab đang mở và đang ở trang công khai; nhạc đang phát (không phải đang nhỏ dần để dừng) thì thôi. Trả về false khi chưa phát */
  const resume = useCallback((): Promise<boolean> => {
    if (!want.current || held.current || (typeof document !== 'undefined' && document.hidden)) return Promise.resolve(false);
    if (audio.current && !audio.current.paused && fadingTo.current !== 0) return Promise.resolve(true);
    return start();
  }, [start]);
  const toggle = useCallback((): void => {
    setHint(false);
    want.current = !on;
    if (on) stop(); else void start();
  }, [on, start, stop]);
  const interacted = useCallback((): boolean => touched.current || (typeof navigator !== 'undefined' && navigator.userActivation?.hasBeenActive === true), []);
  /**
   * Hỏi trình duyệt có cho phát tiếng khi người xem chưa thao tác không: phát thử đoạn im lặng. Bị từ chối vì chính sách tự phát (NotAllowedError) thì trang chủ
   * hiện màn chào; phát được, lỗi khác hoặc quá PROBE_MS chưa trả lời thì không. Tab đang chạy nền thì chờ tới lúc tab hiện ra (trình duyệt hoãn phát ở tab nền).
   */
  const probe = useCallback((): void => {
    if (probed.current || typeof window === 'undefined' || typeof window.Audio !== 'function' || document.hidden) return;
    probed.current = true;
    if (interacted()) return;
    const p = new window.Audio(SILENT);
    let done = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const end = (no: boolean): void => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      try { p.pause(); p.removeAttribute('src'); p.load(); } catch { /* đã xong */ }
      if (no && !interacted()) setBlocked(true);
    };
    timer = setTimeout(() => end(false), PROBE_MS);
    try {
      const r = p.play() as Promise<void> | undefined;
      if (r && typeof r.then === 'function') r.then(() => end(false), (err: unknown) => end((err as { name?: string } | null)?.name === 'NotAllowedError'));
      else end(false);
    } catch { end(false); }
  }, [interacted]);
  /** màn chào "Vào trang": bấm là thao tác thật nên trình duyệt cho phát */
  const enter = useCallback((): void => { want.current = true; setHint(false); void start(); }, [start]);
  /** màn chào "Vào trang không bật nhạc": tắt trong lần xem này, nút nhạc vẫn bật lại được */
  const quiet = useCallback((): void => { want.current = false; setHint(false); if (on) stop(); }, [on, stop]);
  const gateShown = useCallback((open: boolean): void => { gateOpen.current = open; }, []);

  const zoneApi = useMemo<Zones>(() => ({
    enter(key) {
      zones.current.add(key);
      if (leaving.current) { clearTimeout(leaving.current); leaving.current = null; }
      setActive(true);
    },
    leave(key) {
      zones.current.delete(key);
      if (zones.current.size || leaving.current) return;
      leaving.current = setTimeout(() => { leaving.current = null; if (!zones.current.size) setActive(false); }, LEAVE_MS);
    },
  }), []);

  // Nhạc chờ thao tác đầu tiên: trình duyệt chặn tiếng khi người xem chưa thao tác gì thì phát ở lần chạm / bấm chuột / bấm phím đầu tiên ở bất cứ đâu.
  // Chuột được tính lúc nhấn xuống, còn ngón tay chỉ được tính lúc nhấc lên (pointerup / touchend) – lần thử lúc ngón tay vừa chạm bị chặn, nên giữ lắng
  // nghe tới khi nhạc phát được thật (09/12/2026). Không ở trang công khai thì không phát: chờ trang công khai hiện ra (effect `active` bên dưới phát tiếp).
  // Esc và phím Shift / Ctrl / Alt / Win không phải thao tác thật (trình duyệt không cho phát); màn chào đang hiện thì chỉ Enter / Space mới tính (23/12/2026).
  useEffect(() => {
    if (!WEB || typeof window === 'undefined') return undefined;
    const KINDS = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;
    const off = (): void => { for (const k of KINDS) window.removeEventListener(k, first, true); };
    function first(e: Event): void {
      const key = e.type === 'keydown' ? (e as KeyboardEvent).key : '';
      if (key === 'Escape' || key === 'Shift' || key === 'Control' || key === 'Alt' || key === 'Meta') return;
      if (e.type === 'pointerdown' && (e as PointerEvent).pointerType !== 'mouse') return; // ngón tay: chờ lúc nhấc lên
      if (gateOpen.current && key && key !== 'Enter' && key !== ' ') return; // màn chào: Tab / phím mũi tên chỉ để chuyển nút
      touched.current = true;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.(`[data-testid="${BUTTON}"], [data-testid="${QUIET}"]`)) return; // bấm thẳng vào nút nhạc / "Vào trang không bật nhạc" thì để nút xử lý
      if (!want.current || (audio.current && !audio.current.paused)) { off(); return; } // em đã tắt, hoặc nhạc đang phát
      if (held.current) return; // không ở trang công khai: chờ
      void start().then((ok) => { if (ok) off(); });
    }
    for (const k of KINDS) window.addEventListener(k, first, true);
    return off;
  }, [start]);
  // Trang công khai hiện ra: phát (lần đầu thử khi trang rảnh, để tệp nhạc không tranh đường tải với ảnh đầu trang); không còn trang công khai: nhỏ dần rồi dừng
  // (giữ `on` để biết phát tiếp). Trang học sinh / giáo viên / quản trị không bao giờ tạo thẻ Audio, không tải tệp nhạc.
  useEffect(() => {
    if (!WEB || typeof window === 'undefined') return undefined;
    if (!active) {
      const a = audio.current;
      if (a && !a.paused && fadingTo.current !== 0) ramp(0);
      return undefined;
    }
    if (!hintTimer.current) hintTimer.current = setTimeout(() => setHint(false), 9000);
    if (tried.current) { void resume(); return undefined; }
    tried.current = true;
    probe(); // hỏi ngay (không qua mạng) để màn chào kịp hiện cùng trang
    const idle = window.requestIdleCallback(() => { void resume(); }, { timeout: 1500 });
    return () => window.cancelIdleCallback(idle);
  }, [active, probe, ramp, resume]);
  // rời tab: tạm dừng; quay lại: phát tiếp nếu em muốn nghe (vào trang lúc tab chạy nền thì giờ mới hỏi trình duyệt có chặn tiếng không)
  useEffect(() => {
    if (!WEB || typeof document === 'undefined') return undefined;
    const vis = (): void => {
      const a = audio.current;
      if (document.hidden) { if (a && !a.paused) a.pause(); return; }
      if (!held.current) probe();
      void resume();
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [probe, resume]);
  // đóng cả ứng dụng: dừng hẳn và trả tài nguyên
  useEffect(() => () => {
    if (fade.current) clearInterval(fade.current);
    if (leaving.current) clearTimeout(leaving.current);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    const a = audio.current;
    if (a) { a.pause(); a.removeAttribute('src'); a.load(); }
    audio.current = null;
  }, []);

  const state = useMemo<MusicState>(() => ({ on, hint, active, toggle, blocked, enter, quiet, gateShown, interacted }),
    [on, hint, active, toggle, blocked, enter, quiet, gateShown, interacted]);
  return (
    <ZoneContext.Provider value={zoneApi}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </ZoneContext.Provider>
  );
}

/** Trang công khai có nhạc nền (trang chủ, trang đăng nhập, trang thông tin). Chỉ tính khi trang đang hiện; `on` = false thì trang này không cần nhạc */
export function useSiteMusic(on = true): void {
  const zones = useContext(ZoneContext);
  const focused = useIsFocused();
  useEffect(() => {
    if (!WEB || !zones || !on || !focused) return undefined;
    const key = Symbol('nhac-nen');
    zones.enter(key);
    return () => zones.leave(key);
  }, [zones, on, focused]);
}

/**
 * Nút bật / tắt nhạc nền (nút tròn đỏ, vòng vàng nét đứt quay chậm và cột sóng nhạc khi đang phát).
 * `corner`: góc dưới bên trái của trang kèm nhãn "Đang phát / Bật nhạc" (trang chủ, trang thông tin); `card`: chỉ nút tròn, chỗ đặt do khung bên ngoài quyết
 * định (khung đăng nhập). `size` ≥ 44 để đủ vùng chạm.
 */
export const MusicButton: React.FC<{ place?: 'corner' | 'card'; size?: number }> = ({ place = 'corner', size = 60 }) => {
  const music = useContext(StateContext);
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  if (!WEB || !music || !music.active || !focused) return null;
  const { on, hint, toggle } = music;
  const k = size / 60;
  const core = Math.round(50 * k);
  const button = (
    <Pressable onPress={toggle} accessibilityRole="switch" accessibilityState={{ checked: on }} aria-checked={on} testID={BUTTON}
      accessibilityLabel={on ? 'Tắt nhạc nền Hào khí Đông A' : 'Bật nhạc nền Hào khí Đông A'}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : hovered ? 1.06 : 1 }] })}>
      {/* vòng viền vàng nét đứt quay chậm khi đang phát */}
      {on ? (
        <Loop frames={SPIN} ms={9000} tick={60} pointerEvents="none" style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderStyle: 'dashed', borderColor: K.gold }} />
      ) : <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: 'rgba(255,255,255,0.85)' }} />}
      <View style={{ width: core, height: core, borderRadius: core / 2, backgroundColor: K.red, borderWidth: 2, borderColor: K.redDeep, alignItems: 'center', justifyContent: 'center',
        ...(WEB ? { boxShadow: on ? '0 0 0 4px rgba(255, 205, 80, 0.35), 0 8px 18px rgba(80, 20, 10, 0.35)' : '0 6px 14px rgba(40, 20, 10, 0.3)' } as object : {}) }}>
        {on ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: Math.max(2, Math.round(3 * k)), height: Math.round(22 * k) }} accessible={false}>
            {BARS.map((f, i) => <Loop key={i} frames={f} ms={620 + i * 140} tick={40} style={{ width: Math.max(3, Math.round(5 * k)), height: Math.round(22 * k), borderRadius: 3, backgroundColor: '#ffffff', transform: [{ scaleY: [0.35, 0.9, 0.55][i] }] }} />)}
          </View>
        ) : <Music size={Math.round(24 * k)} color="#ffffff" strokeWidth={2.6} />}
      </View>
      {!on ? (
        <View pointerEvents="none" style={{ position: 'absolute', right: 2 * k, top: 2 * k, width: 18, height: 18, borderRadius: 9, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: K.redDeep }}>
          <X size={10} color={K.redDeep} strokeWidth={3.4} />
        </View>
      ) : null}
    </Pressable>
  );
  if (place === 'card') return button;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 18, bottom: 20 + insets.bottom, zIndex: 41, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {button}
      {hint || on ? (
        <View pointerEvents="none" style={{ backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 14, borderWidth: 2, borderColor: K.gold, paddingHorizontal: 10, paddingVertical: 4 }} testID={`${BUTTON}-label`}>
          <Txt f="heavy" size={12.5} color={K.redDeep}>{on ? 'Đang phát: Hào khí Đông A' : 'Bật nhạc Hào khí Đông A'}</Txt>
        </View>
      ) : null}
    </View>
  );
};

/**
 * Màn chào "Bấm để vào" của trang chủ (23/12/2026, người dùng chọn "Màn chào Bấm để vào"): trình duyệt chặn tiếng khi người xem chưa thao tác gì nên nhạc
 * không tự phát được; lúc đó trang chủ hiện tấm chào trên nền trang mờ. Bấm "Vào trang" – hay bấm bất cứ chỗ nào khác của màn chào – là nhạc phát ngay và
 * tấm chào mờ đi; "Vào trang không bật nhạc" thì vào trang yên lặng (nút nhạc vẫn bật lại được); Esc đóng tấm chào, nhạc phát ở lần bấm sau. Trình duyệt cho
 * phát tiếng, hoặc người xem đã thao tác trước khi trình duyệt trả lời, thì không hiện. Chỉ đặt ở trang chủ; mỗi lần mở / tải lại trang chủ mà trình duyệt còn
 * chặn thì hiện lại. Tấm chào nằm trên mọi thứ (Modal) và không đẩy bố cục trang.
 */
export const MusicGate: React.FC = () => {
  const music = useContext(StateContext);
  const focused = useIsFocused();
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const decided = useRef(false);
  const blocked = music?.blocked === true;
  useEffect(() => {
    if (!music || !blocked || decided.current) return;
    decided.current = true;
    if (!music.interacted() && !music.on) setOpen(true);
  }, [music, blocked]);
  const visible = WEB && !!music && open && focused && music.active;
  const gateShown = music?.gateShown;
  useEffect(() => {
    gateShown?.(visible);
    return () => gateShown?.(false);
  }, [gateShown, visible]);
  // Esc đóng tấm chào cả lúc tấm chào còn đang hiện dần: Modal của react-native-web chỉ nghe Esc sau khi hiện xong (máy bận thì lâu hơn 0,25 giây)
  useEffect(() => {
    if (!WEB || !visible) return undefined;
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); } };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, [visible]);
  /** đưa con trỏ bàn phím vào nút "Vào trang" ngay khi tấm chào hiện (Enter là vào) */
  const focusGo = useCallback((el: unknown): void => {
    if (el) requestAnimationFrame(() => (el as HTMLElement).focus?.());
  }, []);
  if (!WEB || !music || !blocked) return null;
  const wide = width >= 640;
  /** màn thấp (điện thoại xoay ngang): bỏ đĩa nhạc, thu khoảng cách để tấm chào nằm gọn trong màn */
  const short = height < 520;
  const enter = (): void => { setOpen(false); music.enter(); };
  const quiet = (): void => { setOpen(false); music.quiet(); };
  return (
    <Modal visible={visible} transparent animationType={reduce ? 'none' : 'fade'} onRequestClose={() => setOpen(false)} testID="site-music-gate" aria-label="Chào mừng đến Hào Khí Đông A">
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: wide && !short ? 32 : 16 }}>
        {/* tấm chào: chỉ hai nút nhận bấm, chỗ còn lại để lọt xuống nền (bấm nền cũng là vào trang); nền đứng sau tấm chào trong DOM để bàn phím vào nút trước */}
        <View pointerEvents="box-none" testID="site-music-gate-card" style={{ zIndex: 2, width: '100%', maxWidth: 440, alignItems: 'center', gap: short ? 10 : wide ? 20 : 16,
          paddingHorizontal: wide ? 36 : 22, paddingTop: short ? 18 : wide ? 34 : 26, paddingBottom: short ? 8 : wide ? 20 : 14, borderRadius: 28, backgroundColor: '#fffdf6', borderWidth: 2,
          borderColor: K.gold, boxShadow: '0 24px 60px rgba(31, 51, 40, 0.28)' }}>
          <View pointerEvents="none" style={{ alignItems: 'center', gap: short ? 6 : 10 }}>
            {short ? null : (
              <View style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderStyle: 'dashed', borderColor: K.gold, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: K.red, borderWidth: 2, borderColor: K.redDeep, alignItems: 'center', justifyContent: 'center' }}>
                  <Music size={30} color="#ffffff" strokeWidth={2.6} />
                </View>
              </View>
            )}
            <View accessibilityRole="header" accessibilityLabel="Hào Khí Đông A" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 10 }}>
              <Txt f="heavy" size={wide ? 40 : 33} color={GATE_INK} style={{ letterSpacing: wide ? -1.2 : -0.8, lineHeight: wide ? 48 : 40 }}>Hào Khí</Txt>
              <BrandWordmark height={wide ? 46 : 38} color={K.red} edu={false} testID="site-music-gate-brand" />
            </View>
            <Txt f="bold" size={wide ? 17 : 15.5} color={K.inkSoft} center>Hành trình lịch sử thời Trần</Txt>
          </View>
          <Pressable ref={focusGo} testID="site-music-gate-enter" onPress={enter} accessibilityRole="button" accessibilityLabel="Vào trang và bật nhạc nền Hào khí Đông A"
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({ minHeight: 56, minWidth: 220, paddingHorizontal: 30, borderRadius: 999, flexDirection: 'row',
              alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: K.red, borderWidth: 2, borderColor: K.redDeep, transform: [{ translateY: pressed ? 1 : hovered ? -2 : 0 }],
              boxShadow: hovered ? '0 0 0 4px rgba(243, 197, 82, 0.5), 0 12px 24px rgba(138, 27, 18, 0.35)' : '0 0 0 3px rgba(243, 197, 82, 0.4), 0 8px 18px rgba(138, 27, 18, 0.3)' })}>
            <Music size={22} color="#ffffff" strokeWidth={2.6} />
            <Txt f="heavy" size={18} color="#ffffff">Vào trang</Txt>
          </Pressable>
          <Pressable testID={QUIET} onPress={quiet} accessibilityRole="button" accessibilityLabel="Vào trang không bật nhạc"
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 12, justifyContent: 'center', backgroundColor: hovered ? K.skyMist : 'transparent' })}>
            <Txt f="bold" size={14} color={K.inkSoft} style={{ textDecorationLine: 'underline' }}>Vào trang không bật nhạc</Txt>
          </Pressable>
        </View>
        {/* nền: thẻ div thường (không phải nút) để Tab / Shift+Tab không bao giờ dừng ở đây – Pressable của react-native-web luôn nhận con trỏ bàn phím */}
        <View testID="site-music-gate-backdrop" aria-hidden {...({ onClick: enter } as object)} style={[StyleSheet.absoluteFill, { zIndex: 1, cursor: 'pointer', backgroundColor: 'rgba(217, 240, 250, 0.82)' }]} />
      </View>
    </Modal>
  );
};
