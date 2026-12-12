/**
 * Hành trình Đông A – các bước học chính trong mỗi chặng (tên bước đổi ngày 04/12/2026 cho học sinh THCS dễ hiểu):
 *   - Bước 2/4 · Học thẻ kiến thức: SagaSeal.tsx, rồi bài quiz tổng (QuizScreen, 09/12/2026, người dùng: "khi xem video xong sẽ làm 1 bài quiz tổng ... thời hạn 15p
 *     ... dùng được quyền gợi ý khi câu cá"): mọi câu của chặng (trắc nghiệm, ghép cặp, xếp thứ tự, chọn trên bản đồ, chiến thuật) xen câu điền của thẻ, một đồng hồ
 *     15 phút cho cả bài (máy chủ giữ giờ), mỗi câu trả lời một lần, đúng từ 6 câu là qua; dùng túi gợi ý câu được ở bước 1 trước, rồi tới vật phẩm trong kho
 *     (Đồng Hồ Cát +1 phút). Tim (07/12/2026): sai một câu mất một tim; hết tim vẫn làm xong bài đang làm, muốn làm bài mới thì học lại thẻ hoặc mua "Hồi đầy tim".
 *     12/12/2026: bài quiz làm theo bài kiểm tra Moodle (tổng quan – làm bài có bảng số câu – tóm tắt – nộp – xem lại).
 *   - Xếp diễn biến (SagaTimeline.tsx) từ 12/12/2026 nằm cuối video của bước 1. (Phần "Trả lời câu hỏi" 10 giây mỗi câu đã bỏ; Thách đấu – SagaExtras.tsx – vẫn dùng useTimedRun và TimedQuestion.)
 *   - Bước 4/4 · Xem kết quả (SummaryScreen): 12/12/2026 thêm cách tính điểm, biểu đồ, học được gì, điểm mạnh / cần ôn, nhận xét của Tiểu Tướng và so với bài kiểm tra đầu vào.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Pressable, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import {
  ArrowDown, ArrowUp, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Coins, Heart, Lightbulb, ListOrdered, Map as MapIcon, Play, RotateCcw, Sparkles, Swords, Target, Timer, Trophy, X,
} from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import {
  Board, Flash, LoadState, Medal, OptionButton, PLATE, Portrait, RARITY, SagaPage, SourceLine, StarRow, mapSize, mapSource, mapSpotPos, num, reveal, useFlash, useKeys, useLoad, type OptionMark, type SagaNav,
} from '@/components/portal/SagaKit';
import { HEART } from '@/components/portal/StudentDesign';
import { SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { openSupport } from '@/components/portal/StudentQuestsShop';
import { StageBar, StepNav } from '@/components/portal/SagaSteps';
import { queueTutorQuestion } from '@/components/ai/StudentAiHub';
import { loadAdaptiveState } from '@/lib/adaptive-path';
import { fmtClock, formatDateTime } from '@/lib/format';
import type { IconType } from '@/types/game';
import { Btn, Card, Chip, InfoNote, Inset, Sheet, Txt } from '@/components/ui';
import { useReduceMotion, useShake } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { play } from '@/lib/saga-sound';
import type {
  ActResult, AnswerOutcome, Choice, Completion, FishCode, PracticeItem, QuizFinished, QuizSession, SagaHome, SagaMapInfo, StageAnalysis, StageDetail, StageSummary, StudyBoosterCode, StudyBoostersView, TimedSession,
} from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };

// ---------------------------------------------------------------------- các mẫu minigame
interface BodyProps { session: Session; item: PracticeItem; outcome: AnswerOutcome | null; step: AnswerOutcome | null; busy: boolean; onAnswer: (answer: Record<string, unknown>) => void }

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

const ChoiceBody: React.FC<BodyProps> = ({ item, outcome, busy, onAnswer }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const options = item.kind === 'quiz' || item.kind === 'tactic' ? item.options : [];
  const eliminated = useMemo(() => new Set(item.eliminated ?? []), [item.eliminated]);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [item.id, item.eliminated?.length]);
  const pick = (id: string): void => { if (outcome || busy || eliminated.has(id)) return; setPicked(id); onAnswer({ choice: id }); };
  useKeys((k) => {
    const i = /^[1-4]$/.test(k) ? Number(k) - 1 : 'abcd'.indexOf(k.toLowerCase());
    if (i >= 0 && options[i] && !eliminated.has(options[i].id)) pick(options[i].id);
  }, !outcome && !busy);
  const correctId = (outcome?.detail.correct_id as string | undefined) ?? null;
  const chosenId = (outcome?.detail.chosen as string | undefined) ?? picked;
  const grid = item.kind === 'quiz' && width >= 700;
  return (
    <View style={{ gap: 12 }}>
      {item.kind === 'tactic' ? (
        <Inset style={{ flexDirection: 'row', gap: 8 }}>
          <Swords size={17} color={c.son} style={{ marginTop: 2 }} />
          <Txt size={15} style={{ flex: 1 }}>{item.situation}</Txt>
        </Inset>
      ) : null}
      <View style={{ flexDirection: grid ? 'row' : 'column', flexWrap: grid ? 'wrap' : 'nowrap', gap: 8 }}>
        {options.map((o, i) => {
          const crossed = !outcome && eliminated.has(o.id);
          const mark: OptionMark = outcome ? (o.id === correctId ? 'right' : o.id === chosenId ? 'wrong' : 'dim') : crossed ? 'dim' : o.id === chosenId ? 'picked' : 'idle';
          return (
            <OptionButton key={o.id} badge={LETTERS[i]} text={crossed ? `${o.text} (đã loại)` : o.text} mark={mark} disabled={Boolean(outcome) || busy || crossed} onPress={() => pick(o.id)} testID={`option-${LETTERS[i]}`}
              label={`Phương án ${LETTERS[i]}: ${o.text}${crossed ? ' (đã loại bỏ)' : mark === 'right' ? ' (đáp án đúng)' : mark === 'wrong' ? ' (em đã chọn, chưa đúng)' : ''}`} style={grid ? { flexBasis: '48%', flexGrow: 1 } : undefined} />
          );
        })}
      </View>
    </View>
  );
};

const SequenceBody: React.FC<BodyProps> = ({ item, outcome, busy, onAnswer }) => {
  const { c } = useTheme();
  const source = item.kind === 'sequence' ? item.items : [];
  const [order, setOrder] = useState<Choice[]>(source);
  useEffect(() => setOrder(source), [item.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const swap = (i: number, d: number): void => setOrder((list) => { const j = i + d; if (j < 0 || j >= list.length) return list; const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; play('step'); return next; });
  const right = (outcome?.detail.right as boolean[] | undefined) ?? null;
  const truth = (outcome?.detail.order as Array<{ id: string; text: string; when: string | null }> | undefined) ?? null;
  return (
    <View style={{ gap: 8 }}>
      <Txt size={14} color={c.muc2}>Xếp từ sớm nhất (trên) tới muộn nhất (dưới) bằng nút mũi tên, rồi bấm Kiểm tra.</Txt>
      {order.map((o, i) => {
        const ok = right ? right[i] : null;
        return (
          <View key={o.id} testID={`seq-row-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 8, borderWidth: 1, borderColor: ok === null ? c.adminLine : ok ? c.moc : c.son, backgroundColor: ok === null ? c.the : ok ? c.mocNhat : c.sonNhat }}>
            <View style={{ width: 30, height: 30, borderRadius: 6, backgroundColor: c.adminCanvas, alignItems: 'center', justifyContent: 'center' }}><Txt f="bold" size={14} color={c.muc2}>{i + 1}</Txt></View>
            <Txt f="semibold" size={15} style={{ flex: 1 }}>{o.text}</Txt>
            {ok !== null ? (ok ? <Check size={20} color={c.moc} strokeWidth={2.6} /> : <X size={20} color={c.son} strokeWidth={2.6} />) : (
              <>
                <Btn icon={ArrowUp} tone="giay" size="sm" label={`Đưa “${o.text}” lên trên`} disabled={i === 0 || busy} onPress={() => swap(i, -1)} testID={`seq-up-${i}`} />
                <Btn icon={ArrowDown} tone="giay" size="sm" label={`Đưa “${o.text}” xuống dưới`} disabled={i === order.length - 1 || busy} onPress={() => swap(i, 1)} testID={`seq-down-${i}`} />
              </>
            )}
          </View>
        );
      })}
      {!outcome ? <Btn title="Kiểm tra thứ tự" icon={Check} tone="son" loading={busy} onPress={() => onAnswer({ order: order.map((o) => o.id) })} testID="seq-submit" /> : null}
      {truth ? (
        <Inset style={{ gap: 4 }}>
          <Txt f="bold" size={14}>Thứ tự đúng</Txt>
          {truth.map((t, i) => <Txt key={t.id} size={14}>{i + 1}. {t.text}{t.when ? ` (${t.when})` : ''}</Txt>)}
        </Inset>
      ) : null}
    </View>
  );
};

/** Một thẻ của trò lật thẻ ghép cặp: lúc đầu úp, tự lật ngửa lần lượt (bỏ hoạt ảnh khi người dùng chọn giảm chuyển động) rồi mới chọn được */
const PairCard: React.FC<{ text: string; state: 'idle' | 'picked' | 'matched' | 'wrong'; onPress: () => void; disabled: boolean; testID: string; delay: number }> = ({ text, state, onPress, disabled, testID, delay }) => {
  const { c } = useTheme();
  const shake = useShake(state === 'wrong' ? text : null);
  const reduce = useReduceMotion();
  const [up, setUp] = useState(reduce);
  const turn = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduce) { setUp(true); return undefined; }
    let live = true;
    const t = setTimeout(() => {
      Animated.timing(turn, { toValue: 0.04, duration: 120, useNativeDriver: false }).start(() => {
        if (!live) return;
        setUp(true);
        Animated.timing(turn, { toValue: 1, duration: 140, useNativeDriver: false }).start();
      });
    }, delay);
    return () => { live = false; clearTimeout(t); };
  }, [delay, reduce, turn]);
  if (!up) {
    return (
      <Animated.View style={{ transform: [{ scaleX: turn }] }} accessible accessibilityLabel="Thẻ đang úp, sắp lật" testID={`${testID}-back`}>
        <View style={{ minHeight: 54, borderRadius: 8, backgroundColor: c.logoInk, alignItems: 'center', justifyContent: 'center' }}><Txt f="bold" size={20} color={c.logoGold}>?</Txt></View>
      </Animated.View>
    );
  }
  const t = state === 'matched' ? { line: c.moc, bg: c.mocNhat } : state === 'wrong' ? { line: c.son, bg: c.sonNhat } : state === 'picked' ? { line: c.son, bg: c.adminTint } : { line: c.adminLine, bg: c.the };
  return (
    <Animated.View style={shake}>
      <Animated.View style={{ transform: [{ scaleX: turn }] }}>
        <Pressable onPress={() => { play('tap'); onPress(); }} disabled={disabled || state === 'matched'} testID={testID} accessibilityRole="button" accessibilityState={{ disabled: disabled || state === 'matched', selected: state === 'picked' }}
          accessibilityLabel={`${text}${state === 'matched' ? ' (đã ghép đúng)' : state === 'picked' ? ' (đang chọn)' : ''}`}
          style={({ pressed }) => ({ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: state === 'idle' ? 1 : 2, borderColor: t.line, backgroundColor: pressed && state === 'idle' ? c.adminCanvas : t.bg })}>
          <Txt f="semibold" size={14} style={{ flex: 1 }}>{text}</Txt>
          {state === 'matched' ? <Check size={18} color={c.moc} strokeWidth={2.6} /> : null}
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
};

const PairsBody: React.FC<BodyProps> = ({ item, outcome, step, busy, onAnswer }) => {
  const { c } = useTheme();
  const cards = item.kind === 'pairs' ? item.cards : [];
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [wrong, setWrong] = useState<[string, string] | null>(null);
  const sent = useRef<string | null>(null);
  useEffect(() => { setLeft(null); setRight(null); setWrong(null); sent.current = null; }, [item.id]);
  // đủ một thẻ mỗi vế thì gửi cặp cho máy chủ kiểm tra
  useEffect(() => {
    if (!left || !right || busy || sent.current === `${left}|${right}`) return;
    sent.current = `${left}|${right}`;
    onAnswer({ left, right });
  }, [left, right, busy, onAnswer]);
  // kết quả của cặp vừa lật: sai thì rung đỏ rồi bỏ chọn, đúng thì giữ màu xanh
  useEffect(() => {
    const last = outcome ?? step;
    if (!last || !last.detail.left) return undefined;
    const pair: [string, string] = [String(last.detail.left), String(last.detail.right)];
    play(last.detail.match ? 'right' : 'wrong');
    if (last.detail.match) { setLeft(null); setRight(null); sent.current = null; return undefined; }
    setWrong(pair);
    const t = setTimeout(() => { setWrong(null); setLeft(null); setRight(null); sent.current = null; }, 750);
    return () => clearTimeout(t);
  }, [step, outcome]);
  const stateOf = (token: string, matched: boolean): 'idle' | 'picked' | 'matched' | 'wrong' => (matched ? 'matched' : wrong?.includes(token) ? 'wrong' : token === left || token === right ? 'picked' : 'idle');
  const column = (side: 'left' | 'right', label: string): React.ReactElement => (
    <View style={{ flex: 1, gap: 8 }}>
      <Txt f="bold" size={12} color={c.muc3} center upper>{label}</Txt>
      {cards.filter((x) => x.side === side).map((x, i) => (
        <PairCard key={x.token} text={x.text} state={stateOf(x.token, x.matched)} disabled={busy || Boolean(wrong) || Boolean(outcome)} testID={`pair-${x.token}`} delay={250 + (i * 2 + (side === 'left' ? 0 : 1)) * 110}
          onPress={() => { if (side === 'left') setLeft((v) => (v === x.token ? null : x.token)); else setRight((v) => (v === x.token ? null : x.token)); }} />
      ))}
    </View>
  );
  const misses = item.kind === 'pairs' ? item.misses : 0;
  return (
    <View style={{ gap: 10 }}>
      <Txt size={14} color={c.muc2}>Các thẻ lật ngửa lần lượt. Chọn một thẻ ở mỗi cột để ghép thành cặp đúng; ghép sai quá 2 lần sẽ bị trừ điểm.</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {column('left', item.kind === 'pairs' ? item.left_label : '')}
        {column('right', item.kind === 'pairs' ? item.right_label : '')}
      </View>
      <Txt f="semibold" size={13} color={c.muc2}>Đã ghép {cards.filter((x) => x.matched).length / 2}/{item.kind === 'pairs' ? item.pairs_total : 0} cặp · ghép sai {misses} lần</Txt>
    </View>
  );
};

const MAP_RATIO: Record<number, [number, number]> = { 1: [1024, 717], 2: [691, 1024], 3: [1024, 766] };
const MAP_CACHE = new Map<number, SagaMapInfo>();
/** Ảnh và kích thước bản đồ của một cuộc kháng chiến (đồng bộ với bản đồ chiến dịch ở menu Học) */
function useMapInfo(session: Session, no: number): Pick<SagaMapInfo, 'image_key' | 'image_url' | 'image_w' | 'image_h'> {
  const [info, setInfo] = useState<SagaMapInfo | null>(MAP_CACHE.get(no) ?? null);
  useEffect(() => {
    const hit = MAP_CACHE.get(no);
    if (hit) { setInfo(hit); return undefined; }
    let live = true;
    saga.campaign(session.token, no).then((m) => { MAP_CACHE.set(no, m.map); if (live) setInfo(m.map); }).catch(() => undefined);
    return () => { live = false; };
  }, [no, session.token]);
  const [w, h] = MAP_RATIO[no] ?? MAP_RATIO[1];
  return info ?? { image_key: `ban-do-khang-chien-${no}`, image_url: null, image_w: w, image_h: h };
}

const LocateBody: React.FC<BodyProps> = ({ session, item, outcome, busy, onAnswer }) => {
  const { c } = useTheme();
  const no = item.kind === 'locate' ? item.campaign_no : 1;
  const spots = item.kind === 'locate' ? item.spots : [];
  const eliminated = useMemo(() => new Set(item.eliminated ?? []), [item.eliminated]);
  const map = useMapInfo(session, no);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [item.id, item.eliminated?.length]);
  const { w: imgW, h: imgH } = mapSize(map);
  const ratio = imgW / Math.max(1, imgH);
  const maxW = Math.round(520 * ratio);
  const correct = (outcome?.detail.correct_id as string | undefined) ?? null;
  const chosen = (outcome?.detail.chosen as string | undefined) ?? picked;
  const labels = new Map(((outcome?.detail.labels as Array<{ id: string; label: string }> | undefined) ?? []).map((l) => [l.id, l.label]));
  const pick = (id: string): void => { if (outcome || busy || eliminated.has(id)) return; setPicked(id); onAnswer({ choice: id }); };
  const markOf = (id: string): OptionMark => (outcome ? (id === correct ? 'right' : id === chosen ? 'wrong' : 'dim') : eliminated.has(id) ? 'dim' : id === picked ? 'picked' : 'idle');
  const fill = (m: OptionMark): string => (m === 'right' ? c.moc : m === 'wrong' || m === 'picked' ? c.son : m === 'dim' ? c.muc3 : c.logoInk);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ alignItems: 'center', width: '100%' }}>
        <View style={{ width: '100%', maxWidth: maxW, aspectRatio: ratio, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: '#a9cfe0', backgroundColor: '#eef8fc' }}>
          <Image source={mapSource(map)} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel="Bản đồ của cuộc kháng chiến, có các điểm đánh chữ để chọn" />
          {spots.map((p) => {
            const m = markOf(p.id);
            const crossed = !outcome && eliminated.has(p.id);
            const pos = mapSpotPos(no, p.x, p.y, Boolean(map.image_url));
            const placeName = labels.get(p.id);
            const showCallout = Boolean(outcome && placeName && (m === 'right' || m === 'wrong'));
            const placeBelow = pos.y < 0.16;
            const alignRight = pos.x > 0.78;
            const alignLeft = pos.x < 0.22;
            return (
              <React.Fragment key={p.id}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Điểm ${p.letter}${placeName ? `: ${placeName}` : ''}${crossed ? ' (đã loại)' : ''}`} disabled={Boolean(outcome) || busy || crossed} onPress={() => pick(p.id)} testID={`spot-${p.letter}`}
                  style={{ position: 'absolute', left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, marginLeft: -22, marginTop: -22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  {/* vùng chạm 44 px (react-native-web bỏ qua hitSlop), điểm nhìn thấy vẫn 40 px */}
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: fill(m), opacity: crossed ? 0.35 : 1, borderWidth: 2.5, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
                    <Txt f="bold" size={16} color="#ffffff">{p.letter}</Txt>
                  </View>
                </Pressable>
                {showCallout ? (
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      left: `${pos.x * 100}%`,
                      top: `${pos.y * 100}%`,
                      marginLeft: alignRight ? -120 : alignLeft ? -20 : -70,
                      marginTop: placeBelow ? 24 : -48,
                      width: 140,
                      alignItems: alignRight ? 'flex-end' : alignLeft ? 'flex-start' : 'center',
                    }}>
                    <View style={{
                      paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
                      backgroundColor: m === 'right' ? '#dcfce7' : '#fee2e2',
                      borderWidth: 1.5, borderColor: m === 'right' ? '#15803d' : '#b91c1c',
                    }}>
                      <Txt f="heavy" size={11.5} color={m === 'right' ? '#166534' : '#991b1b'} numberOfLines={1}>
                        {m === 'right' ? '✓ ' : '✗ '}{placeName}
                      </Txt>
                    </View>
                  </View>
                ) : null}
              </React.Fragment>
            );
          })}
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {spots.map((p) => {
          const crossed = !outcome && eliminated.has(p.id);
          return (
            <OptionButton key={p.id} badge={p.letter} text={`${labels.get(p.id) ?? `Điểm ${p.letter}`}${crossed ? ' (đã loại)' : ''}`} mark={markOf(p.id)} disabled={Boolean(outcome) || busy || crossed} onPress={() => pick(p.id)} testID={`spot-btn-${p.letter}`}
              label={`Chọn điểm ${p.letter}${labels.get(p.id) ? `: ${labels.get(p.id)}` : ''}`} style={{ flexGrow: 1, flexBasis: 150 }} />
          );
        })}
      </View>
      <Txt size={12} color={c.muc3} center>Bấm vào điểm trên bản đồ hoặc vào ô chữ bên dưới.</Txt>
    </View>
  );
};

/** Thân của một câu theo đúng mẫu của nó */
const ItemBody: React.FC<BodyProps> = (p) =>
  p.item.kind === 'sequence' ? <SequenceBody {...p} /> : p.item.kind === 'pairs' ? <PairsBody {...p} /> : p.item.kind === 'locate' ? <LocateBody {...p} /> : <ChoiceBody {...p} />;

/** Thanh trợ giúp dùng ngay trong lúc làm bài quiz tổng của chặng */
const StudyAidBar: React.FC<{
  item: PracticeItem;
  boosters: StudyBoostersView | null;
  disabled: boolean;
  onUse: (code: 'goi-y-50-50' | StudyBoosterCode) => void;
  onActivateXp: () => void;
  /** Túi gợi ý câu được ở bước 1: dùng trước, không trừ kho */
  bag: Partial<Record<FishCode, number>>;
}> = ({ item, boosters, disabled, onUse, onActivateXp, bag }) => {
  const { c } = useTheme();
  if (!boosters) return null;
  const fromBag = (code: string): number => (bag as Record<string, number | undefined>)[code] ?? 0;
  const qtyOf = (code: StudyBoosterCode): number => (boosters.items.find((x) => x.code === code)?.qty ?? 0) + fromBag(code);
  const choiceLike = item.kind === 'quiz' || item.kind === 'tactic' || item.kind === 'locate';
  const xpLeftMin = Math.ceil((boosters.xp_boost_left_s ?? 0) / 60);
  const xpQty = qtyOf('nhan-doi-kn');

  const aids: Array<{ code: 'goi-y-50-50' | StudyBoosterCode; label: string; qty: number; active?: boolean; done?: boolean }> = [
    ...(choiceLike ? [
      { code: 'goi-y-50-50' as const, label: 'Gợi ý 50/50', qty: boosters.hints_50_50 + fromBag('goi-y-50-50'), done: (item.eliminated?.length ?? 0) >= 2 },
      { code: 'luot-thu-lai' as const, label: item.second_chance ? 'Khiên đang bật' : 'Cơ hội thứ 2', qty: qtyOf('luot-thu-lai'), active: Boolean(item.second_chance) },
    ] : []),
    { code: 'cuon-su-goi-mo', label: item.cue ? 'Đã mở gợi ý' : 'Gợi ý đọc lại', qty: qtyOf('cuon-su-goi-mo'), done: Boolean(item.cue) },
    { code: 'dong-bang-gio', label: '+1 phút', qty: qtyOf('dong-bang-gio') },
  ];

  return (
    <View style={{ gap: 8 }} testID="study-aid-bar">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Txt f="bold" size={13} color={c.muc2}>Trợ giúp:</Txt>
        {xpLeftMin > 0 ? (
          <Chip text={`x2 KN đang bật · còn ~${xpLeftMin}p`} icon={Sparkles} bg="#fff4d3" fg="#6b4a07" />
        ) : xpQty > 0 ? (
          <Pressable
            onPress={onActivateXp}
            disabled={disabled}
            accessibilityRole="button"
            testID="aid-activate-xp"
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44,
              paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
              borderWidth: 1.5, borderColor: '#d97706', backgroundColor: '#fffbeb',
              opacity: pressed ? 0.82 : 1,
            })}>
            {SHOP_ITEM_ART['nhan-doi-kn'] ? <Image source={SHOP_ITEM_ART['nhan-doi-kn']} style={{ width: 20, height: 20 }} resizeMode="contain" /> : null}
            <Txt f="heavy" size={12} color="#6b4a07">Bật x2 KN ({xpQty})</Txt>
          </Pressable>
        ) : null}
        {aids.map((a) => {
          const art = SHOP_ITEM_ART[a.code];
          const off = disabled || Boolean(a.active) || Boolean(a.done);
          return (
            <Pressable
              key={a.code}
              onPress={() => onUse(a.code)}
              disabled={off}
              accessibilityRole="button"
              accessibilityLabel={`${a.label}, còn ${a.qty}`}
              testID={`aid-${a.code}`}
              style={({ pressed }) => ({
                flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44,
                paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
                borderWidth: 1.5,
                borderColor: a.active ? '#15803d' : a.qty > 0 ? c.dong : c.adminLine,
                backgroundColor: a.active ? '#dcfce7' : a.done ? c.adminCanvas : a.qty > 0 ? '#ffffff' : c.the,
                opacity: pressed ? 0.8 : a.done ? 0.65 : a.qty === 0 && !a.active ? 0.72 : 1,
              })}>
              {art ? <Image source={art} style={{ width: 20, height: 20 }} resizeMode="contain" /> : null}
              <Txt f="bold" size={12} color={a.active ? '#166534' : a.qty > 0 ? c.muc : c.muc3}>
                {a.label}{a.active || a.done ? '' : ` (${a.qty})`}
              </Txt>
              {fromBag(a.code) > 0 && !a.active && !a.done ? <View style={{ backgroundColor: '#1f8a4c', borderRadius: 99, paddingHorizontal: 6 }}><Txt f="heavy" size={10} color="#ffffff">TÚI</Txt></View> : null}
            </Pressable>
          );
        })}
      </View>
      {item.cue ? (
        <Card flat pad={12} style={{ borderRadius: 12, backgroundColor: '#fffbeb', borderColor: '#a9cfe0', gap: 4 }} testID="study-cue-box">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {SHOP_ITEM_ART['cuon-su-goi-mo'] ? <Image source={SHOP_ITEM_ART['cuon-su-goi-mo']} style={{ width: 22, height: 22 }} resizeMode="contain" /> : null}
            <Txt f="bold" size={13} color="#6b4a07">Cuộn Sử Gợi Mở (không lộ đáp án)</Txt>
          </View>
          {item.cue.objective ? <Txt f="semibold" size={13} color={c.muc}>Mục tiêu: {item.cue.objective}</Txt> : null}
          <Txt size={13} color={c.muc2} style={{ lineHeight: 19 }}>{item.cue.hint_text}</Txt>
          {item.cue.source_title ? <Txt size={11.5} color={c.muc3}>Nguồn tham khảo: {item.cue.source_title}{item.cue.stage_title ? ` · chặng ${item.cue.stage_title}` : ''}</Txt> : null}
        </Card>
      ) : null}
    </View>
  );
};

/** Phản hồi sau khi trả lời: đúng / sai, giải thích, mục tiêu kiến thức và nguồn (máy chủ chỉ gửi sau khi đã chấm) */
const Feedback: React.FC<{ outcome: AnswerOutcome; kind: PracticeItem['kind']; onNext: () => void; nextLabel: string }> = ({ outcome, kind, onNext, nextLabel }) => {
  const { c } = useTheme();
  const half = outcome.score > 0 && outcome.score < 1;
  const [line, ink, title] = outcome.timeout ? [c.son, c.sonChu, 'Hết giờ!'] : outcome.score >= 1 ? [c.moc, c.mocChu, kind === 'tactic' ? 'Quyết định tốt nhất!' : 'Chính xác!']
    : half ? [c.tho, c.vangChu, kind === 'pairs' ? 'Ghép xong, nhưng sai hơi nhiều' : 'Tạm được, còn cách tốt hơn'] : [c.son, c.sonChu, kind === 'pairs' ? 'Ghép xong, nhưng sai quá nhiều lần' : 'Chưa đúng'];
  const feedback = outcome.detail.feedback as string | null | undefined, best = outcome.detail.best_feedback as string | undefined;
  const pairs = outcome.detail.pairs as Array<{ id: string; left: string; right: string }> | undefined;
  useKeys((k) => { if (k === 'Enter') onNext(); });
  return (
    <View accessibilityLiveRegion="polite" testID="item-feedback">
      <Card flat pad={14} style={{ borderRadius: 12, gap: 8, borderLeftWidth: 4, borderLeftColor: line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {outcome.score >= 1 ? <Check size={20} color={line} strokeWidth={2.6} /> : <Lightbulb size={20} color={line} />}
          <Txt f="bold" size={17} color={ink} style={{ flex: 1 }}>{title}</Txt>
          {outcome.points ? <Chip text={`+${outcome.points} điểm`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} /> : null}
        </View>
        {feedback ? <Txt size={15}>{feedback}</Txt> : null}
        {best && outcome.score < 1 ? <Txt size={15}>Phương án tốt nhất: {best}</Txt> : null}
        {pairs && outcome.score < 1 ? <Txt size={14}>Các cặp đúng: {pairs.map((p) => `${p.left} – ${p.right}`).join('; ')}.</Txt> : null}
        {outcome.explanation ? <Txt size={15}>{outcome.explanation}</Txt> : null}
        {outcome.objective_text ? <Txt size={13} color={c.muc2}>Mục tiêu: {outcome.objective_text}{outcome.stage_title ? ` (chặng ${outcome.stage_title})` : ''}</Txt> : null}
        {outcome.source ? <SourceLine source={outcome.source} /> : null}
        <Btn title={nextLabel} iconRight={ChevronRight} tone="son" onPress={onNext} testID="item-next" style={{ alignSelf: 'flex-end' }} />
      </Card>
    </View>
  );
};

// ---------------------------------------------------------------------- Bước 3/5 · Trả lời câu hỏi
/** Đồng hồ đếm ngược của câu đang làm (máy chủ giữ giờ chuẩn; trình duyệt chỉ hiển thị và báo hết giờ) */
const Countdown: React.FC<{ leftMs: number; limitS: number }> = ({ leftMs, limitS }) => {
  const { c } = useTheme();
  const sec = Math.max(0, Math.ceil(leftMs / 1000));
  const low = sec <= 3;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel={`Còn ${sec} giây`} testID="council-timer">
      <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: low ? c.son : '#1f3328', borderWidth: 3, borderColor: low ? '#ffd2c8' : '#f2c66d' }}>
        <Txt f="heavy" size={21} color="#ffffff">{sec}</Txt>
      </View>
      <View style={{ flex: 1, height: 10, borderRadius: 99, backgroundColor: '#dceef5', overflow: 'hidden' }}>
        <View style={{ width: `${Math.max(0, Math.min(100, (leftMs / (limitS * 1000)) * 100))}%`, height: '100%', backgroundColor: low ? c.son : '#1f8a4c' }} />
      </View>
    </View>
  );
};

/** Đọc đề trước, chưa tính giờ: bấm "Bắt đầu" (hoặc hết thời gian đọc) thì máy chủ mới tính giây */
const ReadingBar: React.FC<{ leftMs: number; totalMs: number; seconds: number; busy: boolean; onStart: () => void }> = ({ leftMs, totalMs, seconds, busy, onStart }) => {
  useKeys((k) => { if (k === 'Enter' && !busy) onStart(); });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }} testID="council-reading">
      <View style={{ flex: 1, gap: 6 }}>
        <Txt f="bold" size={14.5} color="#6b4a07">Đọc câu hỏi trước nhé, bấm Bắt đầu mới tính {seconds} giây.</Txt>
        <View style={{ height: 6, borderRadius: 99, backgroundColor: '#dceef5', overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(0, Math.min(100, (leftMs / totalMs) * 100))}%`, height: '100%', backgroundColor: '#e7b64c' }} />
        </View>
      </View>
      <Btn title="Bắt đầu" icon={Play} tone="son" loading={busy} onPress={onStart} testID="council-start" />
    </View>
  );
};

type TimedOutcome = AnswerOutcome & { timer?: { limit_s: number; left_ms: number } | null };
/**
 * Một lượt câu hỏi có giờ (bước 3 của chặng và Thách đấu): câu mới hiện lên thì em đọc đề trước, đọc xong (hoặc hết thời gian đọc) máy chủ mới bắt đầu tính giây;
 * hết giờ thì nộp câu trả lời trống. Máy chủ giữ giờ và chấm điểm, ở đây chỉ hiển thị và gửi lệnh.
 */
export function useTimedRun<V extends TimedSession, F>(session: Session, start: (restart: boolean) => Promise<V>, key: string | number, onDone: (res: ActResult<V, TimedOutcome, F>) => void) {
  const [run, setRun] = useState<V | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AnswerOutcome | null>(null);
  const [answered, setAnswered] = useState<PracticeItem | null>(null);
  const [finished, setFinished] = useState<F | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [clock, setClock] = useState<{ reading: boolean; until: number; total: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [round, setRound] = useState({ n: 0, restart: false });
  const lock = useRef(false);
  const latest = useRef({ start, onDone, expired: session.expired });
  latest.current = { start, onDone, expired: session.expired };

  useEffect(() => {
    let live = true;
    setRun(null); setError(null); setOutcome(null); setFinished(null); setOver(false); setClock(null);
    latest.current.start(round.restart).then((v) => { if (live) setRun(v); }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) latest.current.expired();
      setError(errorMessage(e));
    });
    return () => { live = false; };
  }, [session.token, key, round]);

  const item = run && run.index < run.items.length ? run.items[run.index] : null;
  const tick = (reading: boolean, left: number, total: number): void => { const at = Date.now(); setNow(at); setClock({ reading, until: at + left, total }); };
  useEffect(() => {
    if (!run || !item || outcome || over) return;
    if (run.timer) tick(false, run.timer.left_ms, run.timer.limit_s * 1000); // câu đang tính giờ dở (tải lại trang)
    else tick(true, item.read_s * 1000, item.read_s * 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.session_id, item?.id, outcome, over]);

  const send = async (action: Record<string, unknown>): Promise<ActResult<V, TimedOutcome, F> | null> => {
    if (!run || lock.current) return null;
    lock.current = true;
    setBusy(true);
    try {
      const res = await saga.act<V, TimedOutcome, F>(session.token, run.session_id, run.seq, action);
      setRun(res.view);
      return res;
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401) latest.current.expired();
      else if (status === 409) setRound((r) => ({ n: r.n + 1, restart: false })); // lượt đã đổi ở thẻ khác: tải lại trạng thái chuẩn
      setFlash(errorMessage(e));
      return null;
    } finally { lock.current = false; setBusy(false); }
  };
  const begin = async (): Promise<void> => {
    if (!item || outcome || !clock?.reading) return;
    const res = await send({ type: 'ready', item_id: item.id });
    const t = res ? res.outcome.timer ?? res.view.timer : null;
    if (t) tick(false, t.left_ms, t.limit_s * 1000);
    else tick(true, 4000, item.read_s * 1000); // mạng lỗi: tự thử lại sau ít giây
  };
  const answer = async (a: Record<string, unknown>, timeout = false): Promise<void> => {
    if (!item || outcome || !clock || clock.reading) return;
    const res = await send({ type: 'answer', item_id: item.id, answer: a, ...(timeout ? { timeout: true } : {}) });
    if (!res) { if (timeout) tick(false, 3000, clock.total); return; }
    if (res.outcome.detail?.shield_saved) {
      play('step');
      setFlash('Khiên đã đỡ giúp em một lần sai, em chọn lại nhé!');
      if (res.outcome.timer) tick(false, res.outcome.timer.left_ms, res.outcome.timer.limit_s * 1000);
      return;
    }
    setAnswered(item);
    setOutcome(res.outcome);
    setClock(null);
    play(res.outcome.correct ? 'right' : 'wrong');
    if (res.finished) setFinished(res.finished);
    latest.current.onDone(res);
  };

  useEffect(() => {
    if (!clock) return undefined;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [clock]);
  const leftMs = clock ? Math.max(0, clock.until - now) : null;
  useEffect(() => {
    if (leftMs !== 0 || busy || !clock) return;
    if (clock.reading) void begin(); else void answer({}, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftMs === 0, busy, clock]);

  return {
    run, error, item, outcome, finished, over, busy, flash, setFlash, send, begin, answer,
    /** câu đang hiện trên màn hình: câu vừa trả lời (kèm lời giải) hoặc câu đang làm */
    shown: outcome ? answered : item,
    clock: clock && leftMs !== null ? { reading: clock.reading, leftMs, total: clock.total } : null,
    addSeconds: (s: number): void => setClock((k) => (k && !k.reading ? { ...k, until: k.until + s * 1000, total: k.total + s * 1000 } : k)),
    next: (): void => { setOutcome(null); if (finished) setOver(true); },
    reload: (restart = false): void => setRound((r) => ({ n: r.n + 1, restart })),
  };
}
export type TimedRun = Pick<ReturnType<typeof useTimedRun<TimedSession, unknown>>, 'shown' | 'item' | 'outcome' | 'finished' | 'busy' | 'flash' | 'clock' | 'begin' | 'answer' | 'next'>;

/** Câu hỏi đang làm: đề bài, thời gian đọc hoặc đồng hồ, các phương án và lời giải sau khi trả lời; `note` là dòng báo thêm trên lời giải (mất tim) */
export const TimedQuestion: React.FC<{ session: Session; q: TimedRun; aid?: React.ReactNode; note?: React.ReactNode }> = ({ session, q, aid, note }) => {
  const { c } = useTheme();
  const { shown, item, outcome, clock, busy } = q;
  const still = useReduceMotion();
  // Thách đấu trên điện thoại (09/12/2026 tối): bấm "Câu tiếp" ở lời giải cuối trang thì câu mới nằm khuất dưới thanh đầu – cuộn lên cho thấy "Câu n/5", câu hỏi và vạch "Đọc câu hỏi trước"
  const shownKey = shown && !outcome ? `${shown.id}:${shown.kind}` : null;
  useEffect(() => {
    if (!shownKey) return undefined;
    const t = setTimeout(() => { if (!reveal('duel-progress', 'top', still)) reveal(`practice-item-${shownKey.split(':')[1]}`, 'top', still); }, 60);
    return () => clearTimeout(t);
  }, [shownKey, still]);
  if (!shown) return <LoadState loading error={null} onRetry={() => undefined} />;
  return (
    <>
      <Card flat pad={16} style={{ borderRadius: 14, backgroundColor: '#1f3328', borderColor: '#1f4a26', gap: 4 }} testID={`practice-item-${shown.kind}`}>
        <Txt f="bold" size={11.5} color="#f2c66d" upper>{shown.generated ? 'Điền từ còn thiếu' : shown.kind_label}</Txt>
        <Txt f="bold" size={18} color="#ffffff" accessibilityRole="header" style={{ lineHeight: 26 }}>{shown.prompt}</Txt>
      </Card>
      {!clock || outcome ? null : clock.reading && item ? <ReadingBar leftMs={clock.leftMs} totalMs={clock.total} seconds={item.limit_s} busy={busy} onStart={() => { void q.begin(); }} /> : <Countdown leftMs={clock.leftMs} limitS={clock.total / 1000} />}
      {outcome ? null : aid}
      <ItemBody session={session} item={shown} outcome={outcome} step={null} busy={busy || !clock || clock.reading} onAnswer={(a) => { void q.answer(a); }} />
      <Flash text={q.flash} />
      {outcome ? (
        <>
          {outcome.added || note ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {note}
              {outcome.added ? <Chip text="Có thêm một câu mới để em thử lại" bg={c.sonNhat} fg={c.sonChu} /> : null}
            </View>
          ) : null}
          <Feedback outcome={outcome} kind={shown.kind} onNext={q.next} nextLabel={q.finished ? 'Xem kết quả' : 'Câu tiếp'} />
        </>
      ) : null}
    </>
  );
};

/** Cuộn tới lời giải ngay khi em trả lời xong (cuối trang nay là chân trang nên trên web cuộn đúng tới ô lời giải) */
export function useShowFeedback(outcome: AnswerOutcome | null): React.RefObject<ScrollViewInstance | null> {
  const scroller = useRef<ScrollViewInstance | null>(null);
  useEffect(() => {
    if (!outcome) return undefined;
    const t = setTimeout(() => {
      const box = typeof document === 'undefined' ? null : document.querySelector('[data-testid="item-feedback"]');
      if (box) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      else scroller.current?.scrollToEnd({ animated: true });
    }, 120);
    return () => clearTimeout(t);
  }, [outcome]);
  return scroller;
}

/** Hết tim ở bước 3: nói rõ hai cách lấy lại tim, có nút đi ngay */
const NoHearts: React.FC<{ hearts: SagaHome['hud']['hearts']; onLearn: () => void; onShop: () => void }> = ({ hearts, onLearn, onShop }) => {
  const { c } = useTheme();
  const mins = hearts.next_in_ms ? Math.max(1, Math.ceil(hearts.next_in_ms / 60_000)) : 0;
  return (
    <Card flat pad={22} style={{ borderRadius: 16, alignItems: 'center', gap: 10 }} testID="practice-no-hearts">
      <View style={{ flexDirection: 'row', gap: 6 }}>{Array.from({ length: hearts.max }).map((_, i) => <Heart key={i} size={26} color={HEART} strokeWidth={2.2} />)}</View>
      <Txt f="displayHeavy" size={24} color={c.logoInk} center accessibilityRole="header">Em hết tim rồi</Txt>
      <Txt size={15.5} color={c.muc2} center style={{ lineHeight: 24, maxWidth: 460 }}>
        Học lại thẻ kiến thức, mỗi thẻ đúng em được 1 tim. {mins ? `Hoặc chờ ${mins >= 60 ? `khoảng ${Math.round(mins / 60)} giờ` : `${mins} phút`} để có thêm 1 tim.` : ''}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 4 }}>
        <Btn title="Học lại thẻ" icon={BookOpen} tone="son" onPress={onLearn} testID="no-hearts-lesson" />
        <Btn title="Mua Hồi đầy tim" icon={Heart} tone="giay" onPress={onShop} testID="no-hearts-shop" />
      </View>
    </Card>
  );
};

const AID_DONE: Record<'goi-y-50-50' | StudyBoosterCode, string> = {
  'goi-y-50-50': 'Đã gạch bớt phương án sai!', 'luot-thu-lai': 'Đã bật khiên: em được sai một lần ở câu này.', 'dong-bang-gio': 'Thêm 1 phút cho bài!', 'cuon-su-goi-mo': 'Đã mở gợi ý.', 'nhan-doi-kn': 'Nhân đôi điểm kinh nghiệm trong 15 phút!',
};

/** Đồng hồ của cả bài quiz (máy chủ giữ giờ; trình duyệt chỉ đếm lùi và báo khi hết giờ) */
const QuizClock: React.FC<{ leftMs: number; limitS: number }> = ({ leftMs, limitS }) => {
  const { c } = useTheme();
  const sec = Math.max(0, Math.ceil(leftMs / 1000));
  const low = sec <= 60;
  const mm = Math.floor(sec / 60), ss = sec % 60;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel={`Còn ${mm} phút ${ss} giây`} testID="quiz-clock">
      <View style={{ minWidth: 82, height: 44, borderRadius: 22, paddingHorizontal: 10, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: low ? c.son : '#1f3328', borderWidth: 3, borderColor: low ? '#ffd2c8' : '#f2c66d' }}>
        <Timer size={16} color="#ffffff" />
        <Txt f="heavy" size={17} color="#ffffff" style={{ fontVariant: ['tabular-nums'] }}>{mm}:{String(ss).padStart(2, '0')}</Txt>
      </View>
      <View style={{ flex: 1, height: 10, borderRadius: 99, backgroundColor: '#dceef5', overflow: 'hidden' }}>
        <View style={{ width: `${Math.max(0, Math.min(100, (leftMs / (limitS * 1000)) * 100))}%`, height: '100%', backgroundColor: low ? c.son : '#1f8a4c' }} />
      </View>
    </View>
  );
};

type QuizOutcome = AnswerOutcome & { timer?: { limit_s: number; left_ms: number } | null; added_s?: number };
/** Bốn trang của bài quiz tổng như bài kiểm tra Moodle: tổng quan (các lượt đã làm) → làm bài (bảng số câu) → tóm tắt bài làm → xem lại sau khi nộp */
type QuizPage = 'overview' | 'attempt' | 'summary' | 'review';
type ItemLook = 'todo' | 'right' | 'half' | 'wrong' | 'blank';
const itemLook = (x: PracticeItem): ItemLook => (!x.done ? 'todo' : x.blank ? 'blank' : (x.score ?? 0) >= 1 ? 'right' : (x.score ?? 0) > 0 ? 'half' : 'wrong');
const LOOK_TEXT: Record<ItemLook, string> = { todo: 'Chưa trả lời', right: 'Đúng', half: 'Đúng một phần', wrong: 'Sai', blank: 'Để trống' };
/** Điểm một câu trên thang 1 ở bảng xem lại (đúng: "1", đúng một phần: "0,5", sai / để trống: "0") */
const markOf = (x: PracticeItem): string => String(Math.round(Math.max(0, Math.min(1, x.done && !x.blank ? x.score ?? 0 : 0)) * 100) / 100).replace('.', ',');
/** Điểm thang 10 từ phần trăm câu đúng (70% → "7,0") */
const grade10 = (percent: number): string => (Math.round(percent) / 10).toFixed(1).replace('.', ',');
/** Câu chưa làm kế tiếp sau câu `from` (quay vòng); -1 khi đã làm hết */
function nextTodo(items: PracticeItem[], from: number): number {
  for (let k = 1; k <= items.length; k++) { const i = (from + k) % items.length; if (!items[i].done) return i; }
  return -1;
}
/** Câu đã chấm: dựng lại kết quả từ `review` máy chủ gửi kèm (em chọn gì, đáp án đúng, lời giải) để xem lại trong bài làm và sau khi nộp */
function reviewOutcome(x: PracticeItem): AnswerOutcome | null {
  if (!x.done) return null;
  const r = x.review ?? {};
  return {
    item_id: x.id, done: true, correct: (x.score ?? 0) >= 1, score: x.score ?? 0, detail: r as Record<string, any>, timeout: x.timeout, points: x.points ?? 0,
    explanation: typeof r.explanation === 'string' ? r.explanation : undefined, source: r.source ?? null, objective_text: r.objective_text ?? null,
  };
}

/** Bảng "Điều hướng bài làm": đồng hồ, ô số từng câu (màu theo kết quả, ô đang xem viền đậm), nút Kết thúc bài làm */
const QuizNav: React.FC<{ items: PracticeItem[]; at: number; leftMs: number | null; limitS: number | null; disabled: boolean; side: boolean; onGo: (i: number) => void; onFinish: () => void }> = ({ items, at, leftMs, limitS, disabled, side, onGo, onFinish }) => {
  const { c } = useTheme();
  const tone: Record<ItemLook, { bg: string; fg: string; line: string }> = {
    todo: { bg: '#ffffff', fg: c.muc, line: '#b8c9d2' }, right: { bg: '#e3f5e9', fg: '#17683a', line: '#1f8a4c' }, half: { bg: c.vangNhat, fg: c.vangChu, line: '#c9971c' },
    wrong: { bg: '#fdeae7', fg: c.sonChu, line: c.son }, blank: { bg: '#f2f5f7', fg: c.muc2, line: '#b8c9d2' },
  };
  return (
    <View style={{ gap: 12, width: side ? 264 : '100%' }} testID="quiz-nav">
      <Txt f="bold" size={15} color={c.logoInk} accessibilityRole="header">Điều hướng bài làm</Txt>
      {leftMs !== null && limitS ? <QuizClock leftMs={leftMs} limitS={limitS} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityRole="tablist">
        {items.map((x, i) => {
          const look = itemLook(x), t = tone[look], now = i === at;
          return (
            <Pressable key={x.id} onPress={() => onGo(i)} disabled={disabled} accessibilityRole="tab" accessibilityState={{ selected: now, disabled }}
              accessibilityLabel={`Câu ${i + 1}: ${LOOK_TEXT[look]}${now ? ', đang xem' : ''}`} testID={`quiz-nav-${i + 1}`}
              style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 10, borderWidth: now ? 3 : 1.5, borderColor: now ? c.logoInk : t.line, backgroundColor: t.bg,
                alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
              <Txt f="heavy" size={15} color={t.fg} style={{ fontVariant: ['tabular-nums'] }}>{i + 1}</Txt>
              {look === 'right' ? <View style={{ position: 'absolute', right: 3, top: 3 }}><Check size={10} color="#1f8a4c" strokeWidth={3.4} /></View>
                : look === 'wrong' ? <View style={{ position: 'absolute', right: 3, top: 3 }}><X size={10} color={c.son} strokeWidth={3.4} /></View> : null}
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={onFinish} disabled={disabled} accessibilityRole="button" accessibilityLabel="Kết thúc bài làm: xem tóm tắt rồi nộp bài" testID="quiz-finish-attempt"
        style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}>
        <Txt f="bold" size={14.5} color={c.sonChu} style={{ textDecorationLine: 'underline' }}>Kết thúc bài làm…</Txt>
      </Pressable>
    </View>
  );
};

/** Một hàng của bảng hai cột (như bảng thông tin của Moodle) */
const InfoRow: React.FC<{ label: string; children: React.ReactNode; first?: boolean; testID?: string }> = ({ label, children, first = false, testID }) => {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 9, borderTopWidth: first ? 0 : 1, borderTopColor: '#dde9ef', alignItems: 'center' }} testID={testID}>
      <Txt f="bold" size={14} color={c.muc2} style={{ width: 128 }}>{label}</Txt>
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <Txt size={14.5}>{children}</Txt> : children}</View>
    </View>
  );
};

/**
 * Bước 2/4 · bài quiz tổng (09/12/2026; 12/12/2026 làm lại theo bài kiểm tra Moodle người dùng gửi: "quá dài dòng … sửa lại giống ảnh 10, 11, 12").
 *   Tổng quan: luật bài, bảng các lượt đã làm, điểm cao nhất, nút Bắt đầu / Làm tiếp / Làm lại – đồng hồ chỉ chạy khi em bấm.
 *   Làm bài: một câu mỗi trang, bảng "Điều hướng bài làm" (ô số từng câu, đồng hồ) để đi tới câu bất kỳ; mỗi câu trả lời một lần, chấm ngay, có lời giải.
 *   Tóm tắt bài làm: câu nào đã / chưa trả lời → "Nộp bài và kết thúc" → hỏi lại → máy chủ chấm câu để trống là sai.
 *   Xem lại: đúng bao nhiêu câu, điểm thang 10, điểm trò chơi, qua hay chưa, lời giải từng câu.
 * Máy chủ giữ đồng hồ 15 phút và chấm từng câu; hết giờ thì máy chủ tự nộp bài, kể cả khi trang đã đóng.
 */
export const QuizScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const side = width >= 1000;
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const boosters = useLoad<StudyBoostersView>(session, (t) => saga.boosters(t), [stageId]);
  const [page, setPage] = useState<QuizPage>('overview');
  const [round, setRound] = useState<{ n: number; restart: boolean } | null>(null);
  const [run, setRun] = useState<QuizSession | null>(null);
  const [at, setAt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AnswerOutcome | null>(null);
  const [step, setStep] = useState<AnswerOutcome | null>(null);
  const [finished, setFinished] = useState<QuizFinished | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  /** dòng đang mở ở bảng xem lại sau khi nộp (bấm một câu mới hiện em chọn gì, đáp án đúng, lời giải) */
  const [openRow, setOpenRow] = useState<number | null>(null);
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [completed, setCompleted] = useState(false);
  const lock = useRef(false);
  const expired = useRef(session.expired);
  expired.current = session.expired;
  const { patchHud } = nav;
  const still = useReduceMotion();

  // bấm Bắt đầu / Làm tiếp: máy chủ mở lượt mới (hoặc trả lượt đang dở) – đồng hồ bắt đầu từ lúc này
  useEffect(() => {
    if (!round) return undefined;
    let live = true;
    setError(null); setOutcome(null); setStep(null); setFinished(null); setUntil(null); setBusy(true);
    saga.startPractice(session.token, stageId, round.restart).then((v) => {
      if (!live) return;
      setRun(v);
      setOpenRow(null);
      // 12/12/2026: trả lời hết câu thì bài chưa tự nộp – vào lại lượt đã làm hết câu thì mở thẳng trang Tóm tắt bài làm để em nộp
      const all = v.items.length > 0 && v.items.every((x) => x.done);
      setAt(all ? 0 : Math.max(0, Math.min(v.index, v.items.length - 1)));
      if (v.timer) setUntil(Date.now() + v.timer.left_ms);
      setPage(all ? 'summary' : 'attempt');
    }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e));
      setPage('overview');
    }).finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [session.token, stageId, round]);
  useEffect(() => { if (run?.hearts) patchHud({ hearts: run.hearts }); }, [run?.hearts, patchHud]); // tim trên thanh đầu đổi theo ngay
  useEffect(() => {
    if (!until || finished) return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [until, finished]);
  const leftMs = until && !finished ? Math.max(0, until - now) : null;
  const scroller = useShowFeedback(outcome);

  const send = async (action: Record<string, unknown>): Promise<ActResult<QuizSession, QuizOutcome, QuizFinished> | null> => {
    if (!run || lock.current) return null;
    lock.current = true;
    setBusy(true);
    try {
      const res = await saga.act<QuizSession, QuizOutcome, QuizFinished>(session.token, run.session_id, run.seq, action);
      setRun(res.view);
      if (res.view.timer) setUntil(Date.now() + res.view.timer.left_ms);
      if (res.finished) {
        setFinished(res.finished);
        if (res.finished.xp) nav.refresh();
        detail.reload();
      }
      if (res.completion) { setCompleted(true); if (res.completion.first) nav.setReward({ stageId, completion: res.completion }); }
      return res;
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401) expired.current();
      else if (status === 409) setRound((r) => ({ n: (r?.n ?? 0) + 1, restart: false })); // bài đã đổi ở thẻ khác: tải lại trạng thái chuẩn
      setFlash(errorMessage(e));
      return null;
    } finally { lock.current = false; setBusy(false); }
  };

  const items = run?.items ?? [];
  const cur = items[at] ?? null;
  const open = cur && !cur.done ? cur : null;
  const answer = async (a: Record<string, unknown>): Promise<void> => {
    if (!open || outcome) return;
    const res = await send({ type: 'answer', item_id: open.id, answer: a });
    if (!res) return;
    const o = res.outcome;
    if (o.detail?.shield_saved) { play('step'); setFlash('Khiên đã đỡ giúp em một lần sai, em chọn lại nhé!'); return; }
    if (!o.done && o.detail?.left) { setStep(o); return; } // ghép cặp: mới lật xong một cặp
    if (!o.item_id) { setPage('review'); play('lose'); return; } // hết giờ ngay lúc gửi: máy chủ đã nộp bài
    setOutcome(o); setStep(null);
    if (open.kind !== 'pairs') play(o.correct ? 'right' : 'wrong');
  };
  const go = (i: number): void => { if (i < 0 || i >= items.length || busy) return; setOutcome(null); setStep(null); setAt(i); };
  /** sau lời giải: sang câu chưa làm kế tiếp; làm hết thì sang trang Tóm tắt bài làm – em bấm "Nộp bài và kết thúc" mới có kết quả (12/12/2026) */
  const afterFeedback = (): void => {
    setOutcome(null); setStep(null);
    if (finished) { setPage('review'); play(finished.passed ? 'win' : 'lose'); return; }
    const n = nextTodo(items, at);
    if (n >= 0) setAt(n); else setPage('summary');
  };
  const submit = async (): Promise<void> => {
    const res = await send({ type: 'submit' });
    setConfirm(false);
    if (res?.finished) { setPage('review'); play(res.finished.passed ? 'win' : 'lose'); }
  };
  // hết giờ: báo máy chủ; máy chủ chấm phần còn lại là chưa làm
  useEffect(() => {
    if (leftMs !== 0 || !run || finished || busy || outcome) return;
    void send({ type: 'timeout' }).then((res) => { if (res?.finished) { setConfirm(false); setPage('review'); play('lose'); } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftMs === 0, run?.session_id, finished, busy, outcome]);

  const useAid = async (code: 'goi-y-50-50' | StudyBoosterCode): Promise<void> => {
    if (!run || !open || outcome) return;
    const have = ((run.bag as Record<string, number | undefined>)[code] ?? 0) + (code === 'goi-y-50-50' ? (boosters.data?.hints_50_50 ?? 0) : (boosters.data?.items.find((x) => x.code === code)?.qty ?? 0));
    if (have <= 0) { setFlash('Em chưa có món này. Câu thêm ở bước 1 hoặc mua ở Cửa hàng nhé!'); return; }
    const res = await send({ type: 'booster', item_id: open.id, booster: code });
    if (!res) return;
    boosters.reload();
    play('step');
    setFlash(AID_DONE[code]);
  };
  const activateXp = async (): Promise<void> => {
    try { boosters.set(await saga.activateBooster(session.token, 'nhan-doi-kn')); play('reward'); setFlash(AID_DONE['nhan-doi-kn']); } catch (e) { setFlash(errorMessage(e)); }
  };
  const hearts = run?.hearts ?? nav.home?.hud.hearts;
  const toLesson = (): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'hoc' }, 'replace');
  const noBattle = detail.data?.steps.battle === 'none';
  const toNext = (): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: completed || noBattle ? 'tong-ket' : 'tran' }, 'replace');
  const quiz = detail.data?.quiz;
  const total = run?.total ?? quiz?.total ?? 10;
  const pass = run?.pass ?? quiz?.pass ?? 6;
  const mins = Math.round((quiz?.limit_s ?? 900) / 60);
  const passed = detail.data?.steps.practice === 'done';
  // câu mới hiện (đi tới bằng bảng số câu, hoặc Câu tiếp ở lời giải cuối trang): cuộn lên đầu câu
  const shownKey = page === 'attempt' && cur && !outcome ? `${cur.id}` : null;
  useEffect(() => {
    if (!shownKey) return undefined;
    const t = setTimeout(() => reveal('quiz-question', 'top', still), 60);
    return () => clearTimeout(t);
  }, [shownKey, still]);
  useEffect(() => {
    if (page === 'attempt') return undefined;
    const t = setTimeout(() => reveal(`quiz-${page}`, 'top', still), 60);
    return () => clearTimeout(t);
  }, [page, still]);

  const attempts = quiz?.attempts ?? [];
  const best = attempts.length ? Math.max(...attempts.map((a) => a.percent)) : null;
  const active = quiz?.active ?? null;
  const hints = Object.values(detail.data?.quan_lenh?.bag ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  const outOfHearts = Boolean(hearts?.enabled && hearts.current <= 0 && !active);
  const answered = items.filter((x) => x.done).length;
  const cell = { paddingVertical: 8, paddingHorizontal: 8 };

  const overview = (
    <Board testID="quiz-overview">
      <View style={{ gap: 4 }}>
        <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header">Bài quiz tổng</Txt>
        <Txt size={14.5} color={c.muc2} style={{ lineHeight: 21 }}>Câu hỏi của cả chặng và câu điền của từng thẻ kiến thức.</Txt>
      </View>
      <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, paddingHorizontal: 12 }} testID="quiz-rules">
        <InfoRow first label="Số câu">{`${total} câu, mỗi câu trả lời một lần`}</InfoRow>
        <InfoRow label="Thời gian">{`${mins} phút cho cả bài (đồng hồ chạy khi em bấm Bắt đầu)`}</InfoRow>
        <InfoRow label="Qua bài">{`Đúng từ ${pass}/${total} câu`}</InfoRow>
        <InfoRow label="Cách tính điểm">{'Đúng một câu được 1 điểm, đổi ra thang 10. Lấy lượt cao nhất.'}</InfoRow>
        {hints ? <InfoRow label="Túi gợi ý">{`${hints} gợi ý câu được ở bước 1`}</InfoRow> : null}
      </View>
      {attempts.length ? (
        <View style={{ gap: 8 }}>
          <Txt f="bold" size={15} color={c.logoInk}>Các lượt em đã làm</Txt>
          <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, overflow: 'hidden' }} testID="quiz-attempts">
            <View style={{ flexDirection: 'row', backgroundColor: '#eef6fa' }}>
              <Txt f="bold" size={13} style={[cell, { width: 48 }]}>Lượt</Txt>
              <Txt f="bold" size={13} style={[cell, { flex: 1 }]}>Trạng thái</Txt>
              <Txt f="bold" size={13} style={[cell, { width: 62, textAlign: 'right' }]}>Đúng</Txt>
              <Txt f="bold" size={13} style={[cell, { width: 66, textAlign: 'right' }]}>Điểm /10</Txt>
            </View>
            {attempts.map((a) => (
              <View key={a.no} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#dde9ef', alignItems: 'center' }} testID={`quiz-attempt-${a.no}`}>
                <Txt f="bold" size={14} style={[cell, { width: 48 }]}>{a.no}</Txt>
                <View style={[cell, { flex: 1 }]}>
                  <Txt size={13.5}>{a.timeout ? 'Hết giờ, tự nộp' : 'Đã nộp'} · <Txt f="bold" size={13.5} color={a.passed ? '#17683a' : c.sonChu}>{a.passed ? 'Qua' : 'Chưa qua'}</Txt></Txt>
                  {a.finished_at ? <Txt size={12.5} color={c.muc2}>{formatDateTime(a.finished_at)}</Txt> : null}
                </View>
                <Txt size={14} style={[cell, { width: 62, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>{a.right}/{a.total}</Txt>
                <Txt f="bold" size={14} style={[cell, { width: 66, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>{grade10(a.percent)}</Txt>
              </View>
            ))}
          </View>
          {best !== null ? <Txt f="bold" size={16} color={c.logoInk} testID="quiz-best">Điểm cao nhất: {grade10(best)}/10</Txt> : null}
        </View>
      ) : <Txt size={14.5} color={c.muc2}>Em chưa làm lượt nào.</Txt>}
      {active ? (
        <InfoNote>Lượt đang làm dở: đã trả lời {active.answered}/{active.total} câu, còn {fmtClock(active.left_s)}.</InfoNote>
      ) : null}
      <Flash text={error ?? flash} />
      {outOfHearts && hearts ? <NoHearts hearts={hearts} onLearn={toLesson} onShop={() => openSupport(nav)} /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Btn title={busy ? 'Đang mở bài…' : active ? 'Làm tiếp lượt đang dở' : attempts.length ? 'Làm lại bài quiz' : 'Bắt đầu làm bài'} icon={active ? Play : attempts.length ? RotateCcw : Timer} tone="son"
            disabled={busy || !detail.data} onPress={() => { setCompleted(false); setRound((r) => ({ n: (r?.n ?? 0) + 1, restart: false })); }} testID="quiz-start" />
          {passed ? <Btn title={noBattle ? 'Sang bước 4: Xem kết quả' : 'Sang bước 3: Vào trận đánh'} icon={noBattle ? Trophy : Swords} tone="giay" onPress={toNext} testID="practice-to-next" /> : null}
          <Btn title="Học lại thẻ" icon={BookOpen} tone="giay" onPress={toLesson} testID="practice-to-lesson" />
        </View>
      )}
    </Board>
  );

  const attempt = run && cur ? (
    <View style={{ flexDirection: side ? 'row' : 'column', gap: 16, alignItems: side ? 'flex-start' : 'stretch' }}>
      {!side ? <Board gap={10}><QuizNav items={items} at={at} leftMs={leftMs} limitS={run.timer?.limit_s ?? null} disabled={busy} side={false} onGo={go} onFinish={() => setPage('summary')} /></Board> : null}
      <View style={{ flex: side ? 1 : undefined }}>
        <Board testID="quiz-question">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Txt f="displayHeavy" size={20} color={c.logoInk} accessibilityRole="header">Câu {at + 1}</Txt>
            <Chip text={LOOK_TEXT[itemLook(cur)]} bg={cur.done ? (itemLook(cur) === 'right' ? '#e3f5e9' : itemLook(cur) === 'half' ? c.vangNhat : '#fdeae7') : '#eef4f7'}
              fg={cur.done ? (itemLook(cur) === 'right' ? '#17683a' : itemLook(cur) === 'half' ? c.vangChu : c.sonChu) : c.muc2} />
            <View style={{ flex: 1 }} />
            {hearts?.enabled ? <Chip text={`${hearts.current}/${hearts.max} tim`} icon={Heart} bg="#fde7ee" fg={HEART} /> : null}
            <Chip text={`Đúng ${run.right}/${total}`} icon={Target} bg={c.mocNhat} fg={c.mocChu} />
          </View>
          <Card flat pad={16} style={{ borderRadius: 14, backgroundColor: '#1f3328', borderColor: '#1f4a26', gap: 4 }} testID={`practice-item-${cur.kind}`}>
            <Txt f="bold" size={11.5} color="#f2c66d" upper>{cur.generated ? 'Điền từ còn thiếu' : cur.kind_label}</Txt>
            <Txt f="bold" size={18} color="#ffffff" style={{ lineHeight: 26 }}>{cur.prompt}</Txt>
          </Card>
          {open && !outcome ? <StudyAidBar item={open} boosters={boosters.data} bag={run.bag} disabled={busy} onUse={(code) => { void useAid(code); }} onActivateXp={() => { void activateXp(); }} /> : null}
          <ItemBody key={cur.id} session={session} item={cur} outcome={outcome ?? reviewOutcome(cur)} step={step} busy={busy || Boolean(outcome) || cur.done} onAnswer={(a) => { void answer(a); }} />
          <Flash text={flash} />
          {outcome ? (
            <>
              {outcome.score < 1 && hearts?.enabled ? <Chip text={hearts.current ? `Mất 1 tim, em còn ${hearts.current} tim` : 'Em hết tim, vẫn làm xong bài này được'} icon={Heart} bg="#fde7ee" fg={HEART} style={{ alignSelf: 'flex-start' }} /> : null}
              <Feedback outcome={outcome} kind={cur.kind} onNext={afterFeedback} nextLabel={finished ? 'Xem kết quả' : nextTodo(items, at) >= 0 ? 'Câu tiếp' : 'Kết thúc bài làm…'} />
            </>
          ) : cur.done ? (
            <Feedback outcome={reviewOutcome(cur)!} kind={cur.kind} onNext={() => (at + 1 < items.length ? go(at + 1) : setPage('summary'))} nextLabel={at + 1 < items.length ? 'Câu sau' : 'Kết thúc bài làm…'} />
          ) : null}
          {/* Câu trước / Câu sau như "Previous page / Next page" của Moodle */}
          {outcome ? null : (
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between' }} testID="quiz-pager">
              <Btn title="Câu trước" icon={ChevronLeft} tone="giay" disabled={at === 0 || busy} onPress={() => go(at - 1)} testID="quiz-prev" />
              {at + 1 < items.length
                ? <Btn title="Câu sau" iconRight={ChevronRight} tone="giay" disabled={busy} onPress={() => go(at + 1)} testID="quiz-next" />
                : <Btn title="Kết thúc bài làm…" iconRight={ChevronRight} tone="son" disabled={busy} onPress={() => setPage('summary')} testID="quiz-to-summary" />}
            </View>
          )}
        </Board>
      </View>
      {side ? <View style={[PLATE, { padding: 16, borderRadius: 20 }]}><QuizNav items={items} at={at} leftMs={leftMs} limitS={run.timer?.limit_s ?? null} disabled={busy} side onGo={go} onFinish={() => setPage('summary')} /></View> : null}
    </View>
  ) : null;

  const summary = run ? (
    <Board testID="quiz-summary">
      <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header">Tóm tắt bài làm</Txt>
      {leftMs !== null && run.timer ? <QuizClock leftMs={leftMs} limitS={run.timer.limit_s} /> : null}
      <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', backgroundColor: '#eef6fa' }}>
          <Txt f="bold" size={13} style={[cell, { width: 64 }]}>Câu</Txt>
          <Txt f="bold" size={13} style={[cell, { flex: 1 }]}>Trạng thái</Txt>
        </View>
        {items.map((x, i) => (
          <Pressable key={x.id} onPress={() => { go(i); setPage('attempt'); }} accessibilityRole="link" accessibilityLabel={`Câu ${i + 1}: ${x.done ? 'đã trả lời' : 'chưa trả lời'}. Bấm để mở câu này`} testID={`quiz-summary-${i + 1}`}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 44, borderTopWidth: 1, borderTopColor: '#dde9ef', backgroundColor: pressed ? '#f4f8fa' : '#ffffff' })}>
            <Txt f="bold" size={14} color={c.sonChu} style={[cell, { width: 64, textDecorationLine: 'underline' }]}>{i + 1}</Txt>
            <Txt size={14} color={x.done ? c.muc : c.sonChu} style={[cell, { flex: 1 }]}>{x.done ? 'Đã trả lời' : 'Chưa trả lời'}</Txt>
          </Pressable>
        ))}
      </View>
      <Flash text={flash} />
      {/* 12/12/2026 (ảnh Summary of attempt của Moodle): trả lời hết câu thì bài chưa tự nộp – em xem bảng trên, quay lại sửa nếu cần rồi mới nộp */}
      <View style={{ alignItems: 'center', gap: 12, marginTop: 4 }} testID="quiz-summary-actions">
        <Btn title="Quay lại bài làm" icon={ChevronLeft} tone="giay" onPress={() => { const n = nextTodo(items, -1); if (n >= 0) setAt(n); setPage('attempt'); }} testID="quiz-back-attempt" style={{ alignSelf: 'center' }} />
        <Txt size={14} color={c.muc2} center style={{ lineHeight: 21, maxWidth: 560 }}>
          Em đã trả lời {answered}/{items.length} câu.{answered < items.length ? ' Câu chưa trả lời tính là sai khi nộp bài.' : ' Em xem lại rồi bấm nộp bài nhé.'}{run.timer ? ' Hết giờ thì máy tự nộp bài.' : ''}
        </Txt>
        <Btn title="Nộp bài và kết thúc" icon={Check} tone="son" disabled={busy} onPress={() => setConfirm(true)} testID="quiz-submit" style={{ alignSelf: 'center' }} />
      </View>
    </Board>
  ) : null;

  const review = finished && run ? (
    <Board testID="quiz-review">
      <View style={{ alignItems: 'center', gap: 6 }} testID="practice-result">
        <Txt f="displayHeavy" size={24} color={finished.passed ? c.mocChu : c.sonChu} center accessibilityRole="header">
          {finished.passed ? 'Giỏi lắm! Em đã qua bài quiz tổng.' : finished.timeout ? 'Hết giờ rồi! Em làm lại nhé.' : 'Chưa đủ câu đúng, em làm lại nhé.'}
        </Txt>
        <StarRow n={finished.stars} size={30} />
      </View>
      <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, paddingHorizontal: 12 }} testID="quiz-review-table">
        <InfoRow first label="Trạng thái">{finished.timeout ? 'Hết giờ, máy tự nộp bài' : 'Đã nộp'}</InfoRow>
        <InfoRow label="Số câu đúng">{`${finished.right}/${finished.total} câu${finished.blank ? ` (để trống ${finished.blank} câu)` : ''}`}</InfoRow>
        <InfoRow label="Điểm" testID="quiz-grade">
          <Txt size={14.5}><Txt f="heavy" size={16}>{grade10(finished.percent)}/10</Txt> · đúng {finished.right}/{finished.total} câu = {finished.percent}%</Txt>
        </InfoRow>
        <InfoRow label="Kết quả">
          <Txt f="bold" size={14.5} color={finished.passed ? '#17683a' : c.sonChu}>{finished.passed ? 'Qua' : 'Chưa qua'} <Txt size={14} color={c.muc2}>(cần đúng từ {finished.pass} câu)</Txt></Txt>
        </InfoRow>
        <InfoRow label="Điểm trò chơi">{`${num(finished.points)} điểm (100 mỗi câu đúng${finished.bonus ? `, +${finished.bonus} vì nộp sớm` : ''})`}</InfoRow>
        {finished.xp ? <InfoRow label="Thưởng">{`+${finished.xp} điểm kinh nghiệm`}</InfoRow> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {finished.passed
          ? <Btn title={completed || noBattle ? 'Sang bước 4: Xem kết quả' : 'Sang bước 3: Vào trận đánh'} icon={completed || noBattle ? Trophy : Swords} tone="son" onPress={toNext} testID="practice-to-next" />
          : <Btn title="Học lại thẻ" icon={BookOpen} tone="son" onPress={toLesson} testID="practice-to-lesson" />}
        <Btn title="Về trang bài quiz" icon={ListOrdered} tone="giay" onPress={() => { setRun(null); setFinished(null); setPage('overview'); }} testID="practice-overview" />
      </View>
      <Txt f="bold" size={16} color={c.logoInk} accessibilityRole="header" style={{ marginTop: 4 }}>Xem lại từng câu</Txt>
      <Txt size={13.5} color={c.muc2} style={{ marginTop: -6 }}>Bấm vào một câu để xem em chọn gì, đáp án đúng và lời giải.</Txt>
      {/* 12/12/2026 (người dùng chọn "Kết quả thành bảng", ảnh Moodle): bảng gọn thay danh sách thẻ dài – mỗi câu một dòng, bấm mới mở chi tiết */}
      <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, overflow: 'hidden' }} testID="quiz-review-list">
        <View style={{ flexDirection: 'row', backgroundColor: '#eef6fa' }}>
          <Txt f="bold" size={13} style={[cell, { width: 56 }]}>Câu</Txt>
          <Txt f="bold" size={13} style={[cell, { flex: 1 }]}>Trạng thái</Txt>
          <Txt f="bold" size={13} style={[cell, { width: 64, textAlign: 'right' }]}>Điểm</Txt>
          <View style={{ width: 40 }} />
        </View>
        {items.map((x, i) => {
          const look = itemLook(x);
          const r = x.review ?? {};
          const opened = openRow === i;
          const mark = markOf(x);
          const tint = look === 'right' ? '#17683a' : look === 'half' ? '#8a5a00' : c.sonChu;
          const RowIcon = look === 'right' || look === 'half' ? Check : X;
          const Toggle = opened ? ChevronUp : ChevronDown;
          // như Moodle, câu nào cũng ghi đáp án đúng – kể cả câu để trống, câu chọn địa điểm, câu xếp thứ tự, câu ghép cặp
          const choices = x.kind === 'quiz' || x.kind === 'tactic' ? x.options.map((o) => ({ id: o.id, text: o.text })) : (r.labels ?? []).map((o) => ({ id: o.id, text: o.label }));
          const chosen = choices.find((o) => o.id === r.chosen)?.text ?? null;
          const right = choices.find((o) => o.id === r.correct_id)?.text ?? null;
          const order = x.kind === 'sequence' && look !== 'right' ? (r.order ?? []).map((o) => o.text) : [];
          const pairs = x.kind === 'pairs' && look !== 'right' ? r.pairs ?? [] : [];
          return (
            <View key={x.id} style={{ borderTopWidth: 1, borderTopColor: '#dde9ef', backgroundColor: opened ? '#f7fbfd' : '#ffffff' }}>
              <Pressable onPress={() => setOpenRow(opened ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: opened }} aria-expanded={opened}
                accessibilityLabel={`Câu ${i + 1}: ${LOOK_TEXT[look]}, ${mark} trên 1 điểm. ${opened ? 'Bấm để thu gọn' : 'Bấm để xem em chọn gì, đáp án đúng và lời giải'}`} testID={`quiz-review-${i + 1}`}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 44, backgroundColor: pressed ? '#eef6fa' : 'transparent' })}>
                <Txt f="bold" size={14} style={[cell, { width: 56 }]}>{i + 1}</Txt>
                <View style={[cell, { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                  <RowIcon size={16} color={tint} strokeWidth={3} />
                  <Txt f="semibold" size={14} color={tint}>{LOOK_TEXT[look]}</Txt>
                </View>
                <Txt f="bold" size={14} style={[cell, { width: 64, textAlign: 'right' }]}>{mark}/1</Txt>
                <View style={{ width: 40, alignItems: 'center' }}><Toggle size={18} color={c.muc2} /></View>
              </Pressable>
              {opened ? (
                <View style={{ gap: 6, paddingHorizontal: 12, paddingBottom: 12 }} testID={`quiz-review-detail-${i + 1}`}>
                  <Txt size={14.5} style={{ lineHeight: 21 }}>{x.prompt}</Txt>
                  {chosen && look !== 'right' ? <Txt size={14} color={c.sonChu}>Em chọn: {chosen}</Txt> : null}
                  {look === 'blank' || look === 'todo' ? <Txt size={14} color={c.sonChu}>Em chưa trả lời câu này.</Txt> : null}
                  {right ? <Txt f="semibold" size={14} color="#17683a">Đáp án đúng: {right}</Txt> : null}
                  {order.length ? <Txt f="semibold" size={14} color="#17683a" style={{ lineHeight: 20 }}>Thứ tự đúng: {order.join(' → ')}</Txt> : null}
                  {pairs.length ? <Txt f="semibold" size={14} color="#17683a" style={{ lineHeight: 20 }}>Cặp đúng: {pairs.map((p) => `${p.left} – ${p.right}`).join('; ')}</Txt> : null}
                  {typeof r.explanation === 'string' && r.explanation ? <Txt size={14} color={c.muc2} style={{ lineHeight: 20 }}>{r.explanation}</Txt> : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </Board>
  ) : null;

  return (
    <SagaPage testID="saga-practice" max={page === 'attempt' && side ? 1180 : 920} scrollRef={scroller}>
      <StageBar session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={2} detail={detail.data}
        note={`Quiz tổng · ${total} câu · ${mins} phút · đúng từ ${pass} câu là qua`} />
      {!detail.data && detail.loading ? <LoadState loading error={null} onRetry={detail.reload} />
        : page === 'review' && review ? review
          : page === 'summary' && summary ? summary
            : page === 'attempt' && attempt ? attempt
              : overview}
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Nộp bài và kết thúc?"
        footer={(
          <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Btn title="Hủy" tone="giay" onPress={() => setConfirm(false)} testID="quiz-submit-cancel" />
            <Btn title={busy ? 'Đang nộp…' : 'Nộp bài và kết thúc'} icon={Check} tone="son" disabled={busy} onPress={() => { void submit(); }} testID="quiz-submit-ok" />
          </View>
        )}>
        <View style={{ gap: 8 }} testID="quiz-submit-confirm">
          <Txt size={15} style={{ lineHeight: 22 }}>Nộp rồi thì em không làm tiếp lượt này được nữa.</Txt>
          {answered < items.length ? <Txt f="semibold" size={15} color={c.sonChu}>Còn {items.length - answered} câu chưa trả lời, các câu này tính là sai.</Txt> : null}
        </View>
      </Sheet>
      <StepNav session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={2} detail={detail.data} />
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- Bước 4/4 · Xem kết quả và phần thưởng
const RewardSheet: React.FC<{ completion: Completion; title: string; onClose: () => void }> = ({ completion, title, onClose }) => {
  const { c } = useTheme();
  const r = completion.rewards;
  useEffect(() => { play('reward'); }, []);
  return (
    <Sheet open persistent onClose={onClose} title="Hoàn thành chặng" subtitle={title} footer={<Btn title="Nhận thưởng" icon={Check} tone="son" full onPress={onClose} testID="reward-claim" />}>
      <View style={{ gap: 14 }} testID="reward-overlay" accessibilityLabel="Phần thưởng hoàn thành chặng">
        <View style={{ alignItems: 'center', gap: 6 }}>
          <StarRow n={completion.stars} size={32} />
          <Txt size={13} color={c.muc2}>Sao kiến thức của chặng</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {r.xp ? <Chip text={`+${num(r.xp)} điểm kinh nghiệm`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} /> : null}
          {r.gold ? <Chip text={`+${num(r.gold)} vàng`} icon={Coins} bg={c.vangNhat} fg={c.vangChu} /> : null}
        </View>
        {[r.card, r.bonus_card].map((card) => (card ? (
          <Inset key={card.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Portrait code={card.portrait} size={96} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt f="bold" size={12} color={c.muc3} upper>Thẻ nhân vật mới</Txt>
              <Txt f="displayHeavy" size={20} color={c.logoInk}>{card.name}</Txt>
              <Txt size={13} color={c.muc2}>{card.title}</Txt>
              <Chip text={RARITY[card.rarity]?.label ?? ''} bg={RARITY[card.rarity]?.soft ?? c.adminCanvas} fg={RARITY[card.rarity]?.main ?? c.muc} />
            </View>
          </Inset>
        ) : null))}
        {r.badge ? (
          <Inset style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Medal code={r.badge.code ?? ''} size={52} />
            <View style={{ flex: 1 }}><Txt f="bold" size={12} color={c.muc3} upper>Huy hiệu</Txt><Txt f="bold" size={16}>{r.badge.name}</Txt></View>
          </Inset>
        ) : null}
        {completion.campaign_done ? <InfoNote>Em đã đi hết cuộc kháng chiến này!</InfoNote> : null}
      </View>
    </Sheet>
  );
};

/** Màu biểu đồ (đã chạy bộ kiểm màu: đủ độ đậm, phân biệt được khi mù màu; chấm "đầu vào" nhạt có số in bên cạnh) */
const CHART = { bar: '#1f7ab8', track: '#e3eef4', before: '#4f9fd8', after: '#155f99' };
type Mastery = 'good' | 'mid' | 'weak' | 'none';
const masteryOf = (p: number | null): Mastery => (p === null ? 'none' : p >= 80 ? 'good' : p >= 50 ? 'mid' : 'weak');

/** Một hàng của danh sách thanh đo: tên, thanh (phần trăm của mức tối đa) và con số; màn hẹp thì thanh xuống dưới tên */
const MeterRow: React.FC<{ name: string; sub?: string | null; pct: number | null; figure: string; narrow: boolean; badge?: React.ReactNode; testID?: string }> = ({ name, sub, pct, figure, narrow, badge, testID }) => {
  const { c } = useTheme();
  const bar = (
    <View style={{ flex: narrow ? undefined : 1.1, height: 10, borderRadius: 99, backgroundColor: CHART.track, overflow: 'hidden' }}>
      {pct !== null ? <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', borderRadius: 99, backgroundColor: CHART.bar }} /> : null}
    </View>
  );
  return (
    <View style={{ gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#e3eef4' }} accessible accessibilityLabel={`${name}: ${figure}`} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt f="semibold" size={14.5} color={c.muc}>{name}</Txt>
          {sub ? <Txt size={12.5} color={c.muc2} style={{ lineHeight: 18 }}>{sub}</Txt> : null}
          {badge}
        </View>
        {narrow ? null : bar}
        <Txt f="heavy" size={15} color={c.logoInk} style={{ minWidth: 76, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{figure}</Txt>
      </View>
      {narrow ? bar : null}
    </View>
  );
};

/** Nhãn mức nắm một mục tiêu: biểu tượng + chữ (không chỉ dựa vào màu) */
const MasteryTag: React.FC<{ m: Mastery }> = ({ m }) => {
  const look = m === 'good' ? { text: 'Đã nắm chắc', bg: '#e3f5e9', fg: '#17683a', icon: Check } : m === 'mid' ? { text: 'Ôn thêm một chút', bg: '#fff4d3', fg: '#6b4a07', icon: Lightbulb }
    : m === 'weak' ? { text: 'Cần ôn lại', bg: '#fbe4df', fg: '#8a1b12', icon: RotateCcw } : { text: 'Chưa có câu hỏi', bg: '#eef4f7', fg: '#4d6155', icon: null };
  return <Chip text={look.text} bg={look.bg} fg={look.fg} icon={look.icon ?? undefined} />;
};

/** Trước – sau của một phần kháng chiến (biểu đồ quả tạ): vòng rỗng = bài kiểm tra đầu vào, chấm đặc = bây giờ */
const Dumbbell: React.FC<{ name: string; before: number | null; after: number | null; now: boolean; narrow: boolean }> = ({ name, before, after, now, narrow }) => {
  const { c } = useTheme();
  const lo = before !== null && after !== null ? Math.min(before, after) : null, hi = before !== null && after !== null ? Math.max(before, after) : null;
  const delta = before !== null && after !== null ? after - before : null;
  const figure = `${before ?? '—'}% → ${after === null ? 'chưa học' : `${after}%`}`;
  const track = (
    <View style={{ flex: narrow ? undefined : 1.2, height: 20, justifyContent: 'center' }}>
      <View style={{ height: 4, borderRadius: 99, backgroundColor: CHART.track }} />
      {lo !== null && hi !== null ? <View style={{ position: 'absolute', left: `${lo}%`, width: `${hi - lo}%`, height: 4, backgroundColor: CHART.after, opacity: 0.45 }} /> : null}
      {before !== null ? <View style={{ position: 'absolute', left: `${before}%`, marginLeft: -7, width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: CHART.before, backgroundColor: '#ffffff' }} /> : null}
      {after !== null ? <View style={{ position: 'absolute', left: `${after}%`, marginLeft: -7, width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#ffffff', backgroundColor: CHART.after }} /> : null}
    </View>
  );
  return (
    <View style={{ gap: 6, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#e3eef4' }} accessible
      accessibilityLabel={`${name}: đầu vào ${before ?? 'chưa có'} phần trăm, bây giờ ${after === null ? 'chưa học' : `${after} phần trăm`}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Txt f={now ? 'heavy' : 'semibold'} size={14.5} color={c.muc} style={{ flex: narrow ? 1 : undefined, width: narrow ? undefined : 150 }}>{name}{now ? ' · chặng này' : ''}</Txt>
        {narrow ? null : track}
        <View style={{ minWidth: 118, alignItems: 'flex-end' }}>
          <Txt f="heavy" size={14} color={c.logoInk} style={{ fontVariant: ['tabular-nums'] }}>{figure}</Txt>
          {delta !== null ? <Txt f="bold" size={12.5} color={delta >= 0 ? '#17683a' : '#8a1b12'}>{delta >= 0 ? `tăng ${delta}` : `giảm ${-delta}`} điểm %</Txt> : null}
        </View>
      </View>
      {narrow ? track : null}
    </View>
  );
};

/** Thẻ một phần của trang kết quả */
const Section: React.FC<{ title: string; icon: IconType; children: React.ReactNode; testID?: string; note?: string }> = ({ title, icon: Icon, children, testID, note }) => {
  const { c } = useTheme();
  return (
    <Card flat pad={16} style={{ borderRadius: 16, gap: 10, backgroundColor: '#ffffff', borderColor: '#cfe5ef' }} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: '#e3eef4', alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color={CHART.after} /></View>
        <Txt f="bold" size={17} color={c.logoInk} accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
      </View>
      {note ? <Txt size={13} color={c.muc2} style={{ lineHeight: 19 }}>{note}</Txt> : null}
      {children}
    </Card>
  );
};

const STEP_NAME: Record<'lenh' | 'hoc' | 'luyen' | 'tran', string> = { lenh: 'Bước 1', hoc: 'Bước 2', luyen: 'Quiz tổng', tran: 'Bước 3' };

/**
 * Bước 4/4 · Xem kết quả (12/12/2026, người dùng: "quá sơ sài, chưa nêu rõ là học được gì yếu gì, tổng điểm tính sao, phần trăm tính sao … kết hợp với
 * Năng lực & Lộ trình ôn tập (đầu vào) … đầu ra có AI phân tích, có biểu đồ, học được gì khi đã qua bước 1 đến 3"):
 *   – sao, tổng điểm và bảng cách tính từng phần (câu hỏi trong video, Xếp diễn biến, quiz tổng, trận đánh), luật sao theo phần trăm quiz tổng;
 *   – biểu đồ điểm từng phần, mức nắm từng mục tiêu bài học, "Em học được gì" ở bước 1 – 3;
 *   – điểm mạnh / cần ôn / nên làm (nút mở đúng bước), lời nhận xét của Tiểu Tướng (AI) và câu hỏi gợi ý mở Trợ lý học tập;
 *   – so với bài kiểm tra đầu vào ở Trợ lý học tập (lưu trên máy của em): trước – sau từng phần kháng chiến.
 */
export const SummaryScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const narrow = width < 640;
  const data = useLoad<StageSummary>(session, (t) => saga.summary(t, stageId), [stageId]);
  const sum = data.data;
  const [ai, setAi] = useState<StageAnalysis | null>(null);
  const [aiState, setAiState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [aiError, setAiError] = useState<string | null>(null);
  const [seenReward, setSeenReward] = useState(false);
  const pre = useMemo(() => loadAdaptiveState(session.user.id).preTest, [session.user.id]);
  const [byCampaign, setByCampaign] = useState<Record<number, number | null> | null>(null);
  const askAi = (): void => {
    setAiState('busy'); setAiError(null);
    saga.analysis(session.token, stageId).then((a) => { setAi(a); setAiState('idle'); }).catch((e) => {
      if ((e as { status?: number }).status === 401) session.expired();
      setAiError(errorMessage(e)); setAiState('error');
    });
  };
  // có kết quả thì nhờ Tiểu Tướng nhận xét ngay (máy chủ nhớ lời nhận xét, mở lại trang không phải chờ)
  useEffect(() => { if (sum && !ai && aiState === 'idle') askAi(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [sum]);
  // so với bài kiểm tra đầu vào: điểm quiz tổng trung bình các chặng em đã qua của từng phần
  useEffect(() => {
    if (!pre || !sum) return undefined;
    let live = true;
    Promise.all([1, 2, 3].map((n) => saga.campaign(session.token, n).then((v) => {
      const learned = v.stages.filter((s) => s.knowledge_percent > 0);
      return learned.length ? Math.round(learned.reduce((a, s) => a + s.knowledge_percent, 0) / learned.length) : null;
    }).catch(() => null))).then((list) => { if (live) setByCampaign({ 1: list[0], 2: list[1], 3: list[2] }); });
    return () => { live = false; };
  }, [pre, sum, session.token]);

  const reward = !seenReward ? (nav.reward?.stageId === stageId ? nav.reward.completion : sum?.completion?.first ? sum.completion : null) : null;
  const r = sum?.result ?? null;
  const parts = sum?.parts;
  const score = sum?.score;
  const verdict = !sum || !r ? '' : `${r.stars >= 3 ? 'Toàn thắng' : r.stars === 2 ? 'Đại thắng' : 'Hoàn thành'} ${sum.stage.title}!`;
  const go = (v: 'lenh' | 'hoc' | 'luyen' | 'tran'): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v }, 'replace');
  const ask = (q: string): void => { queueTutorQuestion(q); nav.go('hoi'); };

  // bảng cách tính điểm: mỗi phần một dòng, có công thức và điểm tối đa
  const rows = !parts || !score ? [] : [
    ...(parts.video ? [{
      key: 'video', name: 'Câu hỏi trong video', sub: `Đúng ngay ${parts.video.first_right} câu × 100 + đúng sau khi nghe lại ${parts.video.right - parts.video.first_right} câu × 50`,
      points: score.video, max: parts.video.total * 100,
    }] : []),
    ...(parts.timeline ? [{
      key: 'timeline', name: 'Xếp diễn biến', sub: `${parts.timeline.total} sự kiện × 100 − ${parts.timeline.mistakes} lần sai × 20`, points: score.timeline, max: parts.timeline.total * 100,
    }] : []),
    ...(parts.quiz ? [{
      // thưởng nộp sớm ghi riêng: điểm câu đúng không vượt điểm tối đa, biểu đồ không quá 100%
      key: 'quiz', name: 'Quiz tổng', sub: `Đúng ${parts.quiz.right}/${parts.quiz.total} câu × 100${parts.quiz.bonus ? ` + ${parts.quiz.bonus} điểm nộp sớm` : ''}`, points: score.quiz, max: parts.quiz.total * 100, bonus: parts.quiz.bonus,
    }] : []),
    ...(parts.battle ? [{ key: 'battle', name: `Trận đánh: ${parts.battle.title}`, sub: `Điểm trận cao nhất · ${parts.battle.stars}/3 sao`, points: score.battle, max: null as number | null }] : []),
  ];
  const bonusOf = (x: { bonus?: number }): number => Math.max(0, x.bonus ?? 0);
  const objectives = sum?.objectives ?? [];
  const learned = objectives.filter((o) => masteryOf(o.percent) === 'good');
  const preRows = pre ? ([1, 2, 3] as const).map((n) => ({ n, before: pre.byCampaign[n]?.percent ?? null, after: byCampaign ? byCampaign[n] ?? null : null })) : [];

  return (
    <SagaPage testID="saga-summary" max={860}>
      <StageBar session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={4} />
      {!sum || !r ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <>
          <View testID="summary-banner" style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#8a1b12', paddingVertical: 20, paddingHorizontal: 16, alignItems: 'center', gap: 8 }}>
            <Txt f="displayHeavy" size={26} color="#ffffff" center accessibilityRole="header" style={{ lineHeight: 34 }}>{verdict}</Txt>
            <StarRow n={r.stars} size={34} />
            <Txt f="displayHeavy" size={30} color="#ffe08a" testID="summary-total">{num(r.total_points)} điểm</Txt>
            <Txt f="semibold" size={13.5} color="#fbe4df" center style={{ lineHeight: 19 }}>
              Sao tính theo quiz tổng cao nhất ({r.knowledge_percent}%): từ {sum.rules?.stars[0]?.from ?? 95}% được 3 sao, từ {sum.rules?.stars[1]?.from ?? 75}% được 2 sao, còn lại 1 sao.
            </Txt>
          </View>

          {/* 1. Tổng điểm được tính thế nào */}
          <Section title="Điểm của em được tính thế nào" icon={ListOrdered} testID="summary-score">
            {rows.map((x) => (
              <View key={x.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: '#e3eef4', paddingTop: 8 }} testID={`summary-row-${x.key}`}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt f="semibold" size={14.5}>{x.name}</Txt>
                  <Txt size={12.5} color={c.muc2} style={{ lineHeight: 18 }}>{x.sub}</Txt>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 1 }}>
                  <Txt f="heavy" size={15.5} color={c.logoInk} style={{ textAlign: 'right', fontVariant: ['tabular-nums'] }}>{num(x.points - bonusOf(x))}{x.max ? <Txt size={13} color={c.muc2}>/{num(x.max)}</Txt> : null}</Txt>
                  {bonusOf(x) ? <Txt f="bold" size={12.5} color="#8a5a00" testID={`summary-bonus-${x.key}`}>+{num(bonusOf(x))} nộp sớm</Txt> : null}
                </View>
              </View>
            ))}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 2, borderTopColor: '#a9cfe0', paddingTop: 8 }}>
              <Txt f="bold" size={15.5} style={{ flex: 1 }}>Tổng điểm của chặng</Txt>
              <Txt f="displayHeavy" size={20} color={c.logoInk}>{num(r.total_points)}</Txt>
            </View>
            {parts?.quiz ? (
              <Txt size={13} color={c.muc2} style={{ lineHeight: 19 }} testID="summary-percent-rule">
                Phần trăm quiz tổng = số câu đúng ÷ số câu × 100. Lượt tốt nhất của em: {parts.quiz.right}/{parts.quiz.total} câu = {parts.quiz.percent}% ({parts.quiz.tries} lượt đã làm, qua bài khi đúng từ {parts.quiz.pass} câu).
              </Txt>
            ) : null}
          </Section>

          {/* 2. Biểu đồ: điểm từng phần so với mức tối đa */}
          <Section title="Biểu đồ điểm từng phần" icon={Target} testID="summary-chart-parts" note="Thanh xanh: phần trăm điểm em đạt so với điểm tối đa của phần đó.">
            {rows.filter((x) => x.max).map((x) => {
              const pct = Math.min(100, Math.round(((x.points - bonusOf(x)) / (x.max || 1)) * 100));
              return <MeterRow key={x.key} name={x.name} pct={pct} figure={`${pct}%`} narrow={narrow} testID={`chart-part-${x.key}`} />;
            })}
            {parts?.battle ? <MeterRow name={`Trận đánh: ${parts.battle.title}`} pct={Math.round((parts.battle.stars / 3) * 100)} figure={`${parts.battle.stars}/3 sao`} narrow={narrow} testID="chart-part-battle" /> : null}
          </Section>

          {/* 3. Em học được gì: mức nắm từng mục tiêu + việc đã làm ở bước 1 – 3 */}
          <Section title="Em học được gì" icon={BookOpen} testID="summary-learned" note="Mức nắm từng mục tiêu tính theo các câu của mục tiêu đó trong lượt quiz tổng tốt nhất.">
            {objectives.map((o) => (
              <MeterRow key={o.id} name={o.text} pct={o.percent} figure={o.percent === null ? '—' : `${o.right}/${o.total} câu`} narrow={narrow} badge={<MasteryTag m={masteryOf(o.percent)} />} testID={`objective-${o.id}`} />
            ))}
            <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: '#e3eef4', paddingTop: 10 }} testID="summary-steps-done">
              {parts?.video ? <Txt size={14} style={{ lineHeight: 21 }}><Txt f="bold" size={14}>Bước 1 · Nghe kể chuyện:</Txt> trả lời đúng ngay {parts.video.first_right}/{parts.video.total} câu hỏi{parts.timeline ? `, xếp đúng ${parts.timeline.total} sự kiện (sai ${parts.timeline.mistakes} lần)` : ''}.</Txt> : null}
              {parts ? <Txt size={14} style={{ lineHeight: 21 }}><Txt f="bold" size={14}>Bước 2 · Học thẻ:</Txt> {parts.cards.total} thẻ, {parts.cards.gold} ấn vàng (nhớ ngay lần đầu){parts.quiz ? `; quiz tổng đúng ${parts.quiz.right}/${parts.quiz.total} câu` : ''}.</Txt> : null}
              {parts?.battle ? <Txt size={14} style={{ lineHeight: 21 }}><Txt f="bold" size={14}>Bước 3 · Trận đánh:</Txt> {parts.battle.title}, {parts.battle.stars}/3 sao sau {parts.battle.tries} lượt.</Txt> : null}
              {learned.length ? <Txt f="semibold" size={14} color="#17683a" style={{ lineHeight: 21 }}>Em đã nắm chắc {learned.length}/{objectives.length} mục tiêu của chặng.</Txt> : null}
            </View>
          </Section>

          {/* 4. Điểm mạnh, cần ôn, nên làm (luật cố định) */}
          {sum.analysis ? (
            <Section title="Điểm mạnh và phần cần ôn" icon={Lightbulb} testID="summary-advice">
              {sum.analysis.strengths.map((t, i) => (
                <View key={`s${i}`} style={{ flexDirection: 'row', gap: 8 }}><Check size={17} color="#17683a" strokeWidth={3} style={{ marginTop: 2 }} /><Txt size={14.5} style={{ flex: 1, lineHeight: 21 }}>{t}</Txt></View>
              ))}
              {sum.analysis.weaknesses.map((t, i) => (
                <View key={`w${i}`} style={{ flexDirection: 'row', gap: 8 }}><RotateCcw size={16} color="#8a1b12" strokeWidth={2.6} style={{ marginTop: 3 }} /><Txt size={14.5} style={{ flex: 1, lineHeight: 21 }}>{t}</Txt></View>
              ))}
              {sum.analysis.tips.length ? (
                <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: '#e3eef4', paddingTop: 10 }}>
                  <Txt f="bold" size={14.5}>Em nên làm</Txt>
                  {sum.analysis.tips.map((t, i) => (
                    <View key={`t${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <Txt size={14.5} style={{ flex: 1, minWidth: 200, lineHeight: 21 }}>{t.text}</Txt>
                      <Btn title={`Mở ${STEP_NAME[t.step]}`} iconRight={ChevronRight} tone="giay" onPress={() => go(t.step)} testID={`summary-tip-${i}`} />
                    </View>
                  ))}
                </View>
              ) : null}
            </Section>
          ) : null}

          {/* 5. Tiểu Tướng (AI) nhận xét */}
          <Section title="Tiểu Tướng nhận xét" icon={Sparkles} testID="summary-ai">
            {aiState === 'busy' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><ActivityIndicator color={CHART.after} /><Txt size={14.5} color={c.muc2}>Tiểu Tướng đang đọc kết quả của em…</Txt></View>
            ) : ai ? (
              <>
                <Txt size={15} style={{ lineHeight: 23 }} testID="summary-ai-text">{ai.text}</Txt>
                <Txt size={12} color={c.muc2}>{ai.mode === 'llm' ? 'Nhận xét do AI viết từ kết quả của em.' : 'Nhận xét tự động từ kết quả của em.'}</Txt>
                {ai.followups.length ? (
                  <View style={{ gap: 8 }}>
                    <Txt f="bold" size={14}>Hỏi thêm Tiểu Tướng</Txt>
                    {ai.followups.map((q, i) => (
                      <Pressable key={i} onPress={() => ask(q)} accessibilityRole="button" accessibilityLabel={`Hỏi Tiểu Tướng: ${q}`} testID={`summary-ask-${i}`}
                        style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1.5, borderColor: '#a9cfe0', backgroundColor: pressed ? '#eef6fa' : '#ffffff' })}>
                        <Sparkles size={15} color={CHART.after} />
                        <Txt f="semibold" size={14} style={{ flex: 1 }}>{q}</Txt>
                        <ChevronRight size={16} color={c.muc2} />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </>
            ) : (
              <View style={{ gap: 8 }}>
                <Txt size={14.5} color={c.muc2}>{aiError ?? 'Chưa có nhận xét.'}</Txt>
                <Btn title="Nhờ Tiểu Tướng nhận xét" icon={Sparkles} tone="giay" onPress={askAi} testID="summary-ai-retry" />
              </View>
            )}
          </Section>

          {/* 6. So với bài kiểm tra đầu vào ở Trợ lý học tập */}
          <Section title="So với bài kiểm tra đầu vào" icon={Trophy} testID="summary-compare"
            note={pre ? `Đầu vào: bài kiểm tra ở Trợ lý học tập (${formatDateTime(pre.completedAt)}). Bây giờ: điểm quiz tổng trung bình các chặng em đã qua của từng phần.` : undefined}>
            {pre ? (
              <>
                <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: CHART.before }} /><Txt size={13}>Đầu vào</Txt></View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: CHART.after }} /><Txt size={13}>Bây giờ</Txt></View>
                </View>
                {byCampaign ? preRows.map((x) => <Dumbbell key={x.n} name={`Phần ${x.n}`} before={x.before} after={x.after} now={x.n === campaignNo} narrow={narrow} />)
                  : <ActivityIndicator color={CHART.after} />}
              </>
            ) : <Txt size={14.5} color={c.muc2} style={{ lineHeight: 21 }}>Em chưa làm bài kiểm tra đầu vào. Làm ở Trợ lý học tập để thấy em tiến bộ bao nhiêu sau mỗi chặng.</Txt>}
            <Btn title="Mở Năng lực & Lộ trình ôn tập" icon={MapIcon} tone="giay" onPress={() => nav.go('hoi')} testID="summary-open-hub" />
          </Section>

          <Card flat pad={16} style={{ borderRadius: 16, gap: 8, backgroundColor: '#ffffff', borderColor: '#cfe5ef' }} testID="summary-rewards">
            <Txt f="bold" size={15} color={c.muc2}>Phần thưởng của chặng</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 4 }}>
              <Txt f="displayHeavy" size={21} color={c.logoInk}>+{num(sum.rewards.xp)} <Txt size={15} color={c.muc2}>kinh nghiệm</Txt></Txt>
              <Txt f="displayHeavy" size={21} color="#9a6412">+{num(sum.rewards.gold)} <Txt size={15} color={c.muc2}>vàng</Txt></Txt>
            </View>
          </Card>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Btn title="Về bản đồ" icon={MapIcon} tone="giay" onPress={() => nav.go('chien-dich', { c: campaignNo, s: null, v: null }, 'replace')} testID="summary-map" style={{ flexGrow: 1 }} />
            {sum.next ? <Btn title={`Chặng tiếp: ${sum.next.title}`} icon={Play} tone="son" onPress={() => nav.go('chien-dich', { c: sum.next!.campaign_no, s: sum.next!.id, v: null }, 'replace')} testID="summary-next" style={{ flexGrow: 1 }} /> : null}
          </View>
        </>
      )}
      <StepNav session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={4} />
      {reward && sum ? <RewardSheet completion={reward} title={sum.stage.title} onClose={() => { setSeenReward(true); nav.setReward(null); nav.refresh(); }} /> : null}
    </SagaPage>
  );
};
