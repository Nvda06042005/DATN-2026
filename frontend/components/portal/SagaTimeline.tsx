/**
 * Bước 3/5 · Xếp diễn biến (09/12/2026, người dùng chọn: "bước 3 không còn trắc nghiệm: em kéo các sự kiện của chặng vào đúng thứ tự trên dòng thời gian").
 * Dòng thời gian có một ô cho mỗi sự kiện, ô 1 là sớm nhất. Em kéo thẻ sự kiện từ khay vào ô (hoặc bấm thẻ rồi bấm ô), đủ ô thì bấm Kiểm tra.
 * Máy chủ chấm: ô đúng được khóa lại, thắp lửa hiệu và hiện mốc thời gian; thẻ đặt sai rung lên rồi quay về khay, mỗi thẻ sai là một lỗi.
 * Thắp đủ lửa hiệu là xong bước: không sai lần nào 3 sao, sai tối đa 2 lần 2 sao. Thứ tự đúng chỉ máy chủ biết; mốc thời gian chỉ gửi khi em đã đặt đúng.
 * Bật giảm chuyển động: thẻ không rung, lửa không bập bùng.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, PanResponder, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { Check, Flame, GripVertical, RotateCcw, Sparkles, Swords, Trophy, Undo2 } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { Board, Flash, LoadState, PLATE, SagaHeader, SagaPage, StarRow, num, useFlash, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { StageSteps } from '@/components/portal/SagaSteps';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { Txt } from '@/components/ui';
import { useReduceMotion, useShake } from '@/hooks/use-motion';
import { play } from '@/lib/saga-sound';
import type { Choice, StageDetail, TimelineFinished, TimelineOutcome, TimelineSession } from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };
type Rect = { x: number; y: number; w: number; h: number };
/** Ô của dòng thời gian đo được vị trí trên màn hình (để biết thẻ kéo được thả vào ô nào) */
type Measurable = { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void };

const WEB = Platform.OS === 'web';
/** Màn cảm ứng (điện thoại, máy tính bảng): lời hướng dẫn nói "giữ thẻ rồi kéo" */
const TOUCH = WEB && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** Ngón tay giữ yên trên thẻ bao lâu (ms) thì kéo được thẻ; vuốt trước lúc đó là cuộn trang như thường (09/12/2026) */
const HOLD_MS = 220;
/** Kéo thẻ tới cách mép trên / dưới khung cuộn bao nhiêu px thì trang tự cuộn theo */
const EDGE = 76;

/** Khung cuộn gần nhất chứa thẻ (trang học sinh cuộn trong ScrollView; không có thì cuộn cả trang) */
const scrollerOf = (el: HTMLElement | null): HTMLElement | null => {
  for (let p = el?.parentElement ?? null; p; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 1) return p;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
};

/**
 * Thẻ sự kiện trong khay: kéo đi được, hoặc bấm để chọn rồi bấm vào ô.
 * Chuột kéo ngay. Ngón tay (09/12/2026, người dùng: "sửa này trên điện thoại"): vuốt là cuộn trang, giữ yên một chút thì thẻ nhấc lên
 * và đi theo ngón tay – trình duyệt không cuộn nữa; kéo gần mép màn hình thì trang tự cuộn để tới được ô đang khuất.
 */
const EventCard: React.FC<{ ev: Choice; selected: boolean; shake: string | null; disabled: boolean; onTap: () => void; onDrop: (x: number, y: number) => void; still: boolean }> = ({ ev, selected, shake, disabled, onTap, onDrop, still }) => {
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const [dragging, setDragging] = useState(false);
  const [held, setHeld] = useState(false);
  const wiggle = useShake(shake);
  const drop = useRef(onDrop);
  drop.current = onDrop;
  /** nút DOM của thẻ (web) để nghe sự kiện chạm */
  const node = useRef<HTMLElement | null>(null);
  const touch = useRef({ on: false, armed: false, timer: null as ReturnType<typeof setTimeout> | null, x: 0, y: 0 });
  const auto = useRef({ box: null as HTMLElement | null, start: 0, raf: 0, dx: 0, dy: 0, y: 0 });

  // ngón tay trên web: đợi giữ đủ lâu mới cho kéo, từ lúc đó chặn trình duyệt cuộn trang
  useEffect(() => {
    const el = node.current;
    if (!WEB || !el || disabled) return undefined;
    const t = touch.current;
    const clear = (): void => { if (t.timer) clearTimeout(t.timer); t.timer = null; };
    const onStart = (e: TouchEvent): void => {
      if (e.touches.length !== 1) { clear(); t.armed = false; return; }
      t.on = true; t.armed = false; t.x = e.touches[0].clientX; t.y = e.touches[0].clientY;
      clear();
      t.timer = setTimeout(() => {
        t.armed = true; setHeld(true);
        try { navigator.vibrate?.(12); } catch { /* máy không rung được */ }
      }, HOLD_MS);
    };
    const onMove = (e: TouchEvent): void => {
      if (t.armed) { if (e.cancelable) e.preventDefault(); return; }
      const p = e.touches[0];
      if (p && Math.abs(p.clientX - t.x) + Math.abs(p.clientY - t.y) > 8) clear(); // vuốt trước khi giữ đủ lâu: để trang cuộn
    };
    const onEnd = (): void => { clear(); t.on = false; t.armed = false; setHeld(false); };
    const noMenu = (e: Event): void => { if (t.on) e.preventDefault(); }; // giữ lâu không bật trình đơn chép chữ
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    el.addEventListener('contextmenu', noMenu);
    return () => {
      clear();
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
      el.removeEventListener('contextmenu', noMenu);
    };
  }, [disabled]);

  const stopAuto = (): void => { if (auto.current.raf) cancelAnimationFrame(auto.current.raf); auto.current.raf = 0; };
  // kéo gần mép trên / dưới của khung cuộn: trang tự cuộn, thẻ vẫn nằm dưới ngón tay
  const startAuto = (y: number): void => {
    if (!WEB || typeof requestAnimationFrame !== 'function') return;
    const a = auto.current;
    a.box = scrollerOf(node.current);
    a.start = a.box ? a.box.scrollTop : 0;
    a.dx = 0; a.dy = 0; a.y = y;
    const tick = (): void => {
      const box = a.box;
      if (box) {
        const r = box === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : box.getBoundingClientRect();
        const top = Math.max(0, r.top) + EDGE, bottom = Math.min(window.innerHeight, r.bottom) - EDGE;
        const v = a.y < top ? -Math.ceil((top - a.y) / 5) : a.y > bottom ? Math.ceil((a.y - bottom) / 5) : 0;
        if (v) {
          const before = box.scrollTop;
          box.scrollTop = before + v;
          if (box.scrollTop !== before) pan.setValue({ x: a.dx, y: a.dy + box.scrollTop - a.start });
        }
      }
      a.raf = requestAnimationFrame(tick);
    };
    a.raf = requestAnimationFrame(tick);
  };
  useEffect(() => stopAuto, []);

  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_e, g) => !disabled && (touch.current.on ? touch.current.armed : Math.abs(g.dx) + Math.abs(g.dy) > 6),
    onPanResponderGrant: (_e, g) => { setDragging(true); play('tap'); startAuto(g.moveY || g.y0); },
    onPanResponderMove: (_e, g) => {
      const a = auto.current;
      a.dx = g.dx; a.dy = g.dy; a.y = g.moveY;
      pan.setValue({ x: g.dx, y: g.dy + (a.box ? a.box.scrollTop - a.start : 0) });
    },
    // đang kéo thì khung cuộn không được giành lấy thao tác (trang tự cuộn khi kéo gần mép)
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (_e, g) => {
      stopAuto();
      setDragging(false); setHeld(false); touch.current.armed = false;
      drop.current(g.moveX, g.moveY);
      if (still) pan.setValue({ x: 0, y: 0 }); else Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 7, useNativeDriver: false }).start();
    },
    onPanResponderTerminate: () => { stopAuto(); setDragging(false); setHeld(false); pan.setValue({ x: 0, y: 0 }); },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [disabled, pan, still]);
  const lifted = dragging || held;
  return (
    <Animated.View style={[wiggle, { zIndex: lifted ? 50 : 1 }]}>
    <Animated.View style={{ transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale: lifted && !still ? 1.03 : 1 }] }} {...responder.panHandlers}>
      <View ref={(v) => { node.current = v as unknown as HTMLElement | null; }} collapsable={false}>
      <Pressable onPress={onTap} disabled={disabled} accessibilityRole="button" accessibilityState={{ selected, disabled }} testID={`tl-card-${ev.id}`}
        accessibilityLabel={`Sự kiện: ${ev.text}. ${selected ? 'Đang chọn – bấm vào một ô trống trên dòng thời gian để đặt' : TOUCH ? 'Bấm để chọn, hoặc giữ rồi kéo vào ô' : 'Bấm để chọn, hoặc kéo vào ô'}`}
        style={({ pressed }) => ({
          minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14,
          borderWidth: selected || lifted ? 3 : 2, borderBottomWidth: selected || pressed || lifted ? 3 : 5, borderColor: lifted ? S.goldDeep : selected ? S.red : S.line2,
          backgroundColor: lifted ? '#fff7e0' : selected ? S.mint : S.white,
          ...(WEB ? { cursor: disabled ? 'default' : 'grab', boxShadow: lifted ? '0 10px 24px rgba(24, 14, 6, 0.32)' : 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as object : {}),
        })}>
        <GripVertical size={18} color={lifted ? S.goldInk : S.muted} />
        <Txt f="bold" size={15} color={S.ink} style={{ flex: 1, lineHeight: 21 }}>{ev.text}</Txt>
      </Pressable>
      </View>
    </Animated.View>
    </Animated.View>
  );
};

/** Lửa hiệu của một ô: tắt (xám) hay đã thắp (vàng, bập bùng nhẹ) */
const Beacon: React.FC<{ lit: boolean; still: boolean }> = ({ lit, still }) => {
  const flick = useRef(new Animated.Value(lit ? 1 : 0)).current;
  useEffect(() => {
    if (!lit) { flick.setValue(0); return undefined; }
    if (still) { flick.setValue(1); return undefined; }
    flick.setValue(0);
    Animated.spring(flick, { toValue: 1, friction: 4, tension: 120, useNativeDriver: false }).start();
    return undefined;
  }, [lit, still, flick]);
  return (
    <Animated.View style={{ transform: [{ scale: lit ? flick.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) : 1 }] }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: lit ? '#fff1c2' : '#eef4f7', borderWidth: 2, borderColor: lit ? S.gold : '#c6d6de' }}>
        <Flame size={20} color={lit ? '#e8751a' : '#9fb3bf'} fill={lit ? S.gold : 'transparent'} strokeWidth={2.2} />
      </View>
    </Animated.View>
  );
};

export const TimelineScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const still = useReduceMotion();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const [round, setRound] = useState({ n: 0, restart: false });
  const [run, setRun] = useState<TimelineSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** ô → sự kiện em đang đặt (chưa kiểm tra); ô đã khóa lấy từ máy chủ */
  const [place, setPlace] = useState<Array<string | null>>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string[]>([]);
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [finished, setFinished] = useState<TimelineFinished | null>(null);
  const [completed, setCompleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [stepsTick, setStepsTick] = useState(0);
  const slots = useRef<Array<Measurable | null>>([]);
  const expired = useRef(session.expired);
  expired.current = session.expired;

  useEffect(() => {
    let live = true;
    setRun(null); setError(null); setFinished(null); setPicked(null); setWrong([]); setNote(null);
    saga.startTimeline(session.token, stageId, round.restart).then((v) => {
      if (!live) return;
      setRun(v);
      setPlace(v.locked.map((x) => x?.id ?? null));
    }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e));
    });
    return () => { live = false; };
  }, [session.token, stageId, round]);

  const n = run?.total ?? 0;
  const locked = run?.locked ?? [];
  const text = useMemo(() => new Map((run?.items ?? []).map((e) => [e.id, e.text])), [run?.items]);
  const tray = (run?.items ?? []).filter((e) => !place.includes(e.id));
  const full = n > 0 && place.every((id) => id);
  const lit = locked.filter(Boolean).length;

  const putAt = (slot: number, id: string): void => {
    if (locked[slot] || finished) return;
    setPlace((p) => {
      const next = p.map((x) => (x === id ? null : x)); // thẻ đang ở ô khác thì rời ô đó
      next[slot] = id;
      return next;
    });
    setPicked(null);
    setWrong((w) => w.filter((x) => x !== id));
    play('step');
  };
  const takeBack = (slot: number): void => {
    if (locked[slot] || !place[slot]) return;
    setPlace((p) => p.map((x, i) => (i === slot ? null : x)));
    play('tap');
  };
  /** thả thẻ đang kéo: tìm ô nằm dưới con trỏ / ngón tay */
  const dropAt = (id: string, x: number, y: number): void => {
    const sx = Platform.OS === 'web' && typeof window !== 'undefined' ? window.scrollX : 0;
    const sy = Platform.OS === 'web' && typeof window !== 'undefined' ? window.scrollY : 0;
    const cx = x - sx, cy = y - sy;
    void Promise.all(slots.current.slice(0, n).map((v) => new Promise<Rect | null>((ok) => {
      if (!v || typeof v.measureInWindow !== 'function') { ok(null); return; }
      v.measureInWindow((rx: number, ry: number, rw: number, rh: number) => ok({ x: rx, y: ry, w: rw, h: rh }));
    }))).then((rects) => {
      const i = rects.findIndex((r) => r && cx >= r.x && cx <= r.x + r.w && cy >= r.y - 6 && cy <= r.y + r.h + 6);
      if (i >= 0 && !locked[i]) putAt(i, id);
    });
  };
  const tapSlot = (slot: number): void => {
    if (locked[slot] || finished) return;
    if (picked) putAt(slot, picked);
    else if (place[slot]) takeBack(slot);
  };

  const check = async (): Promise<void> => {
    if (!run || !full || busy) return;
    setBusy(true);
    try {
      const res = await saga.act<TimelineSession, TimelineOutcome, TimelineFinished>(session.token, run.session_id, run.seq, { type: 'check', placement: place });
      setRun(res.view);
      const bad = res.outcome.wrong.map((i) => place[i]).filter((x): x is string => Boolean(x));
      setPlace(res.view.locked.map((x) => x?.id ?? null));
      setWrong(bad);
      setShakeKey(bad.length ? `${res.seq}` : null);
      setNote(res.outcome.wrong.length ? `Đúng ${res.outcome.right.length} ô, thắp thêm ${res.outcome.right.length} lửa hiệu! ${bad.length} sự kiện chưa đúng chỗ đã về khay, em xếp lại nhé.` : null);
      play(res.outcome.wrong.length ? 'wrong' : 'right');
      if (res.finished) {
        setFinished(res.finished);
        setStepsTick((k) => k + 1);
        detail.reload();
        if (res.finished.xp) nav.refresh();
        play('win');
      }
      if (res.completion) { setCompleted(true); if (res.completion.first) nav.setReward({ stageId, completion: res.completion }); }
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401) expired.current();
      else if (status === 409) setRound((r) => ({ n: r.n + 1, restart: false }));
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };

  const battle = detail.data?.battle ?? null;
  const timeline = (
    <View style={{ gap: 0, flex: wide ? 1.15 : undefined, alignSelf: wide ? undefined : 'stretch' }} testID="tl-line">
      {Array.from({ length: n }).map((_, i) => {
        const lock = locked[i];
        const id = lock?.id ?? place[i];
        const isWrong = Boolean(id && wrong.includes(id));
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'stretch', gap: 10 }}>
            <View style={{ width: 40, alignItems: 'center' }}>
              <View style={{ width: 4, flex: 1, backgroundColor: i === 0 ? 'transparent' : locked[i - 1] && lock ? S.gold : '#d6e4ea' }} />
              <Beacon lit={Boolean(lock)} still={still} />
              <View style={{ width: 4, flex: 1, backgroundColor: i === n - 1 ? 'transparent' : lock && locked[i + 1] ? S.gold : '#d6e4ea' }} />
            </View>
            <View ref={(v) => { slots.current[i] = v as unknown as Measurable | null; }} collapsable={false} style={{ flex: 1, paddingVertical: 5 }}>
              <Pressable onPress={() => tapSlot(i)} disabled={Boolean(lock) || Boolean(finished)} accessibilityRole="button" testID={`tl-slot-${i}`}
                accessibilityLabel={lock ? `Ô ${i + 1}: ${text.get(lock.id) ?? ''}${lock.when ? `, ${lock.when}` : ''} – đã đặt đúng` : id ? `Ô ${i + 1}: ${text.get(id) ?? ''}. Bấm để bỏ ra` : `Ô ${i + 1} trống${picked ? ': bấm để đặt sự kiện đang chọn' : ''}`}
                style={({ pressed }) => ({
                  minHeight: 58, borderRadius: 14, borderWidth: 2, borderStyle: id ? 'solid' : 'dashed', paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', gap: 4,
                  borderColor: lock ? S.greenDeep : isWrong ? S.red : id ? S.line2 : picked ? S.red : '#b8c9d2',
                  backgroundColor: lock ? S.greenSoft : pressed ? '#f4f8fa' : id ? S.white : picked ? '#fff5f3' : 'rgba(255,255,255,0.7)',
                })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ minWidth: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: lock ? S.greenDeep : '#dceef5' }}>
                    {lock ? <Check size={15} color="#ffffff" strokeWidth={3} /> : <Txt f="heavy" size={13} color={S.ink}>{i + 1}</Txt>}
                  </View>
                  <Txt f={id ? 'bold' : 'semibold'} size={15} color={id ? S.ink : S.muted} style={{ flex: 1, lineHeight: 21 }}>{id ? text.get(id) ?? '' : i === 0 ? 'Sự kiện sớm nhất' : i === n - 1 ? 'Sự kiện muộn nhất' : 'Kéo sự kiện vào đây'}</Txt>
                  {!lock && id ? <Undo2 size={16} color={S.muted} /> : null}
                </View>
                {lock?.when ? <View style={{ alignSelf: 'flex-start', marginLeft: 34, backgroundColor: '#ffffff', borderRadius: 99, borderWidth: 1.5, borderColor: S.greenDeep, paddingHorizontal: 8, paddingVertical: 1 }}><Txt f="heavy" size={12} color={S.greenInk}>{lock.when}</Txt></View> : null}
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );

  return (
    <SagaPage testID="saga-timeline" max={1080}>
      <SagaHeader title={detail.data ? detail.data.title : 'Xếp diễn biến'} subtitle={detail.data ? `Bước 3/5 · Xếp diễn biến · ${detail.data.date_label}` : 'Bước 3/5 · Xếp diễn biến'}
        back={{ label: 'Thông tin chặng', hint: 'Về bảng thông tin chặng', onPress: () => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null }) }} />
      <StageSteps session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={3} detail={detail.data} reload={stepsTick} />
      {!run ? (
        <View style={{ gap: 12 }}>
          <LoadState loading={!error} error={error} onRetry={() => setRound((r) => ({ n: r.n + 1, restart: false }))} />
          {error && detail.data && detail.data.steps.practice !== 'done' ? (
            <GameButton title="Về bài quiz tổng" icon={RotateCcw} onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'luyen' }, 'replace')} testID="tl-to-quiz" />
          ) : null}
        </View>
      ) : finished ? (
        <BlockCard pad={22} color={S.goldDeep} bg="#fffaf0" style={{ alignItems: 'center', gap: 12 }} testID="tl-result">
          <Image source={AVATAR_ART['rong-con-dang-yeu']} style={{ width: 120, height: 120 }} resizeMode="contain" accessibilityLabel="Rồng Con vui mừng" />
          <Txt f="displayHeavy" size={25} color={S.ink} center accessibilityRole="header">Em đã thắp sáng cả {finished.total} lửa hiệu!</Txt>
          <StarRow n={finished.stars} size={32} />
          <Txt f="bold" size={16} color={S.muted} center>{finished.mistakes ? `Sai ${finished.mistakes} lần · ${finished.checks} lần kiểm tra` : 'Không sai lần nào!'}</Txt>
          <Txt f="displayHeavy" size={30} color={S.ink}>{num(finished.points)} điểm</Txt>
          {finished.xp ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: S.goldSoft, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 }}><Sparkles size={16} color={S.goldInk} /><Txt f="heavy" size={14} color={S.goldInk}>+{finished.xp} kinh nghiệm</Txt></View> : null}
          {/* thứ tự đúng để em xem lại */}
          <View style={[PLATE, { alignSelf: 'stretch', gap: 6 }]} testID="tl-answer">
            {locked.map((x, i) => (x ? (
              <View key={x.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                <Txt f="heavy" size={14} color={S.greenInk} style={{ width: 22 }}>{i + 1}.</Txt>
                <Txt size={14.5} color={S.ink} style={{ flex: 1, lineHeight: 21 }}>{text.get(x.id)}{x.when ? <Txt f="bold" size={13.5} color={S.muted}>{` · ${x.when}`}</Txt> : null}</Txt>
              </View>
            ) : null))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', alignSelf: 'stretch' }}>
            {completed || !battle
              ? <GameButton title="Xem kết quả" icon={Trophy} size="lg" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tong-ket' }, 'replace')} testID="tl-to-summary" style={{ flexGrow: 1 }} />
              : <GameButton title="Sang bước 4: Vào trận đánh" icon={Swords} size="lg" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tran' }, 'replace')} testID="tl-to-battle" style={{ flexGrow: 1 }} />}
            <GameButton title="Xếp lại" icon={RotateCcw} tone="paper" size="lg" onPress={() => { setCompleted(false); setRound((r) => ({ n: r.n + 1, restart: true })); }} testID="tl-retry" />
          </View>
        </BlockCard>
      ) : (
        <Board>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Image source={AVATAR_ART['rong-con-hoc-gia']} style={{ width: 72, height: 72 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
            <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
              <Txt f="displayHeavy" size={20} color={S.ink} accessibilityRole="header">Thắp lửa hiệu theo dòng thời gian</Txt>
              <Txt size={14.5} color={S.muted} style={{ lineHeight: 21 }} testID="tl-howto">{TOUCH ? 'Giữ một thẻ rồi kéo vào ô' : 'Kéo từng sự kiện vào một ô'}, từ sớm nhất (ô 1) đến muộn nhất (ô {n}). Cũng có thể bấm thẻ rồi bấm ô. Đặt đủ thì bấm Kiểm tra.</Txt>
            </View>
            {/* điện thoại: hai số đếm nằm cùng một hàng dưới lời hướng dẫn, không lệch phải */}
            <View style={width < 600 ? { flexDirection: 'row', alignItems: 'center', gap: 16, width: '100%' } : { alignItems: 'flex-end', gap: 4 }}>
              <Txt f="heavy" size={14} color={S.ink} testID="tl-lit">Lửa hiệu: {lit}/{n}</Txt>
              <Txt f="bold" size={13} color={run.mistakes ? S.red : S.muted} testID="tl-mistakes">Sai: {run.mistakes} lần</Txt>
            </View>
          </View>
          {note ? <View style={{ borderRadius: 12, padding: 10, backgroundColor: S.goldSoft, borderWidth: 1.5, borderColor: S.goldDeep }} accessibilityLiveRegion="polite"><Txt f="semibold" size={14.5} color={S.goldInk}>{note}</Txt></View> : null}
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
            {timeline}
            <View style={{ gap: 10, flex: wide ? 1 : undefined, alignSelf: 'stretch' }} testID="tl-tray">
              <Txt f="heavy" size={14} color={S.ink}>{tray.length ? `Khay sự kiện (${tray.length})` : 'Đã đặt hết sự kiện'}</Txt>
              {tray.map((ev) => (
                <EventCard key={ev.id} ev={ev} selected={picked === ev.id} shake={wrong.includes(ev.id) ? shakeKey : null} disabled={busy} still={still}
                  onTap={() => { setPicked((p) => (p === ev.id ? null : ev.id)); play('tap'); }} onDrop={(x, y) => dropAt(ev.id, x, y)} />
              ))}
              {!tray.length ? <Txt size={13.5} color={S.muted}>Bấm vào một ô để bỏ thẻ ra nếu muốn đổi chỗ.</Txt> : null}
            </View>
          </View>
          <Flash text={flash} />
          <GameButton title={busy ? 'Đang kiểm tra…' : full ? 'Kiểm tra' : `Còn ${place.filter((x) => !x).length} ô trống`} icon={Check} size="lg" disabled={!full || busy} onPress={() => { void check(); }} testID="tl-check" style={{ alignSelf: 'stretch' }} />
        </Board>
      )}
    </SagaPage>
  );
};
