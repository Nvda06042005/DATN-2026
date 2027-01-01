/**
 * Hành trình Đông A – các bước học chính trong mỗi chặng (tên bước đổi ngày 04/12/2026 cho học sinh THCS dễ hiểu):
 *   - Bước 2/4 · Học thẻ kiến thức: bài quiz tổng (QuizScreen, 09/12/2026, người dùng: "khi xem video xong sẽ làm 1 bài quiz tổng ... thời hạn 15p
 *     ... dùng được quyền gợi ý khi câu cá"): mọi câu của chặng (trắc nghiệm, ghép cặp, xếp thứ tự, chọn trên bản đồ, chiến thuật) xen câu điền của thẻ, một đồng hồ
 *     15 phút cho cả bài (máy chủ giữ giờ), mỗi câu trả lời một lần, đúng từ 6 câu là qua; trợ giúp lấy trong Kho đồ (01/01/2027: món Rồng Con câu được
 *     ở bước 1 vào thẳng Kho đồ, thêm ba quyền hỏi ý kiến – quân sĩ, Nhà thông thái, Rồng Con). Tim (07/12/2026): sai một câu mất một tim; hết tim vẫn làm xong bài đang làm, muốn làm bài mới thì xem lại video ở bước 1
 *     (mỗi câu hỏi đúng được 1 tim, 13/12/2026) hoặc mua "Hồi đầy tim".
 *     12/12/2026: bài quiz làm theo bài kiểm tra Moodle (tổng quan – làm bài có bảng số câu – tóm tắt – nộp – xem lại); 13/12/2026 bỏ ô thẻ và trò đóng ấn (SagaSeal.tsx),
 *     tối đa 3 lượt, lấy điểm cao nhất, hết 3 lượt thì xem lại video và trả lời lại câu hỏi để có 3 lượt mới.
 *   - Xếp diễn biến (SagaTimeline.tsx) từ 12/12/2026 nằm cuối video của bước 1. (Phần "Trả lời câu hỏi" 10 giây mỗi câu đã bỏ; Thách đấu – SagaExtras.tsx – vẫn dùng useTimedRun và TimedQuestion.)
 *   - Bước 4/4 · Xem kết quả (SummaryScreen): 12/12/2026 thêm cách tính điểm, biểu đồ, học được gì, điểm mạnh / cần ôn, nhận xét của Tiểu Tướng và so với bài kiểm tra đầu vào.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Platform, Pressable, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import {
  ArrowDown, ArrowUp, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Coins, Heart, Lightbulb, ListOrdered, Map as MapIcon, Pause, Pin, Play, RotateCcw, Sparkles, Swords, Target, Timer, Trophy, Volume2, X,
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
import { CastChips } from '@/components/portal/SagaCast';
import { storyArt } from '@/components/portal/SagaOrder';
import { queueTutorQuestion } from '@/components/ai/StudentAiHub';
import { SpiderChart } from '@/components/ai/SpiderChart';
import { loadAdaptiveState } from '@/lib/adaptive-path';
import { fmtClock, formatDateTime } from '@/lib/format';
import type { IconType } from '@/types/game';
import { Btn, Card, Chip, InfoNote, Inset, Sheet, Txt } from '@/components/ui';
import { useReduceMotion, useShake } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { play } from '@/lib/saga-sound';
import { clipUri, pageDisplay, textKey } from '@/lib/story-voice';
import { STORY_VOICE } from '@/lib/story-voice-data';
import type {
  ActResult, AnswerOutcome, Choice, Completion, LessonCard, PracticeItem, QuizFinished, QuizSession, SagaHome, SagaMapInfo, StageAnalysis, StageDetail, StageSummary, StudyBoosterCode, StudyBoostersView, StudyBuddy,
  StudyPoll, StudyReplay, StudySage, StudySure, TimedSession,
} from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };

// ---------------------------------------------------------------------- các mẫu minigame
interface BodyProps { session: Session; item: PracticeItem; outcome: AnswerOutcome | null; step: AnswerOutcome | null; busy: boolean; onAnswer: (answer: Record<string, unknown>) => void;
  /** bài làm mọi câu trên một trang: điểm em đã chọn trước đó (chưa chấm) */
  initial?: string | null }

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

const LocateBody: React.FC<BodyProps> = ({ session, item, outcome, busy, onAnswer, initial = null }) => {
  const { c } = useTheme();
  const no = item.kind === 'locate' ? item.campaign_no : 1;
  const spots = item.kind === 'locate' ? item.spots : [];
  const eliminated = useMemo(() => new Set(item.eliminated ?? []), [item.eliminated]);
  const map = useMapInfo(session, no);
  const [picked, setPicked] = useState<string | null>(initial);
  useEffect(() => setPicked(initial), [item.id, item.eliminated?.length]); // eslint-disable-line react-hooks/exhaustive-deps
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

/** Món trợ giúp dùng trong bài quiz tổng: Gợi ý 50/50 của Cửa hàng hoặc một vật phẩm hỗ trợ học tập */
type AidCode = 'goi-y-50-50' | StudyBoosterCode;
/**
 * Thang trợ giúp (01/01/2027, người dùng: "tham khảo nhiều nguồn để nâng cấp hỗ trợ học tập"): bậc của từng món, thanh Trợ giúp xếp từ nhẹ tới mạnh –
 * 1 gợi mở, 2 xem lại nguồn, 3 loại trừ, 4 đặt sẵn một phần (gợi ý theo bậc, gợi ý đáp án cuối cùng để sau cùng – Koedinger & Aleven 2007)
 */
const AID_TIER: Partial<Record<AidCode, number>> = { 'cuon-su-goi-mo': 1, 'nghe-lai-rong-con': 2, 'ngoc-boi-loai-tru': 3, 'goi-y-50-50': 3, 'moc-neo-su-lieu': 4 };

/** Đoạn câu chuyện mở bằng Nghe Lại Rồng Con: chữ của trang và giọng Rồng Con đọc trang đó (bản web, khi giọng đã đọc đúng chữ hiện tại) */
const ReplayBox: React.FC<{ replay: StudyReplay; stageCode: string | null; testID?: string }> = ({ replay, stageCode, testID }) => {
  const { c } = useTheme();
  const uri = useMemo(() => {
    const clip = stageCode ? STORY_VOICE[stageCode]?.pages[replay.page] : undefined;
    return clip && clip.key === textKey(pageDisplay(replay.title, replay.text)) ? clipUri(clip.src) : null;
  }, [stageCode, replay]);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => { audio.current?.pause(); audio.current = null; }, []);
  const toggle = (): void => {
    if (!uri || typeof Audio === 'undefined') return;
    if (!audio.current) {
      const a = new Audio(uri);
      a.onplay = () => setPlaying(true);
      a.onpause = () => setPlaying(false);
      a.onended = () => setPlaying(false);
      audio.current = a;
    }
    if (audio.current.paused) void audio.current.play().catch(() => setPlaying(false));
    else audio.current.pause();
  };
  return (
    <Card flat pad={12} style={{ borderRadius: 12, backgroundColor: '#fff7ea', borderColor: '#f1c27d', gap: 6 }} testID={testID}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {SHOP_ITEM_ART['nghe-lai-rong-con'] ? <Image source={SHOP_ITEM_ART['nghe-lai-rong-con']} style={{ width: 24, height: 24 }} resizeMode="contain" /> : null}
        <Txt f="bold" size={13} color="#7a3d06" style={{ flex: 1 }}>Nghe Lại Rồng Con · Trang {replay.page + 1}: {replay.title}</Txt>
      </View>
      <Txt size={14} color={c.muc} style={{ lineHeight: 21 }}>{replay.text}</Txt>
      {uri ? (
        <Btn title={playing ? 'Dừng đọc' : 'Nghe Rồng Con đọc'} icon={playing ? Pause : Volume2} tone="giay" size="sm" onPress={toggle} testID={testID ? `${testID}-play` : undefined} style={{ alignSelf: 'flex-start' }} />
      ) : null}
      <Txt size={11.5} color={c.muc3}>Đọc lại rồi tự chọn câu trả lời nhé.</Txt>
    </Card>
  );
};

/** Mức chắc chắn của một ý kiến (2 chắc chắn, 1 khá chắc, 0 chưa chắc) */
const SURE_LABEL: Record<StudySure, string> = { 2: 'chắc chắn', 1: 'khá chắc', 0: 'chưa chắc' };
/** Phương án theo thứ tự em thấy trên trang: Trắc nghiệm / Chiến thuật "phương án B (chữ)", Chọn địa điểm "điểm B trên bản đồ" */
const choiceText = (item: PracticeItem, id: string, withText = true): string => {
  if (item.kind === 'quiz' || item.kind === 'tactic') {
    const i = item.options.findIndex((o) => o.id === id);
    return i < 0 ? 'một phương án' : `phương án ${LETTERS[i]}${withText ? ` (${item.options[i].text})` : ''}`;
  }
  if (item.kind === 'locate') {
    const spot = item.spots.find((x) => x.id === id);
    return spot ? `điểm ${spot.letter} trên bản đồ` : 'một điểm trên bản đồ';
  }
  return 'một phương án';
};
const letterOf = (item: PracticeItem, id: string): string =>
  item.kind === 'quiz' || item.kind === 'tactic' ? LETTERS[item.options.findIndex((o) => o.id === id)] ?? '?' : item.kind === 'locate' ? item.spots.find((x) => x.id === id)?.letter ?? '?' : '?';

/**
 * Hỏi Ý Kiến Quân Sĩ (01/01/2027): 100 quân sĩ bình chọn. Mỗi phương án còn lại một thanh, xếp A, B, C… như trên trang (không xếp theo số phiếu),
 * số phiếu ghi bằng chữ cạnh thanh – không chỉ dựa vào màu.
 */
const PollBox: React.FC<{ item: PracticeItem; poll: StudyPoll }> = ({ item, poll }) => {
  const { c } = useTheme();
  const rows = Object.entries(poll).map(([id, n]) => ({ id, n, letter: letterOf(item, id) })).sort((a, b) => a.letter.localeCompare(b.letter));
  return (
    <Card flat pad={12} style={{ borderRadius: 12, backgroundColor: '#fff6f5', borderColor: '#f0b9b4', gap: 8 }} testID="study-poll-box">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {SHOP_ITEM_ART['hoi-y-kien-quan-si'] ? <Image source={SHOP_ITEM_ART['hoi-y-kien-quan-si']} style={{ width: 24, height: 24 }} resizeMode="contain" /> : null}
        <Txt f="bold" size={13} color="#8a1c1c" style={{ flex: 1 }}>Hỏi Ý Kiến Quân Sĩ · 100 quân sĩ bình chọn</Txt>
      </View>
      {rows.map((r) => (
        <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessible accessibilityLabel={`${choiceText(item, r.id, false)}: ${r.n} quân sĩ chọn`} testID={`poll-${r.letter}`}>
          <Txt f="heavy" size={13} color={c.muc} style={{ width: 18 }}>{r.letter}</Txt>
          <View style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: '#f6dcd9', overflow: 'hidden' }}>
            <View style={{ width: `${Math.max(0, Math.min(100, r.n))}%`, height: '100%', borderRadius: 7, backgroundColor: '#b91c1c' }} />
          </View>
          <Txt f="bold" size={13} color={c.muc} style={{ width: 44, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{r.n}%</Txt>
        </View>
      ))}
      <Txt size={11.5} color={c.muc3}>Quân sĩ cũng có lúc chọn nhầm. Em xem rồi tự quyết nhé.</Txt>
    </Card>
  );
};

/** Hỏi Nhà Thông Thái (01/01/2027): Sử quan và Thầy đồ, mỗi người một phương án và mức chắc chắn */
const SagesBox: React.FC<{ item: PracticeItem; sages: StudySage[] }> = ({ item, sages }) => {
  const { c } = useTheme();
  return (
    <Card flat pad={12} style={{ borderRadius: 12, backgroundColor: '#f0f4ff', borderColor: '#b9c8ef', gap: 6 }} testID="study-sages-box">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {SHOP_ITEM_ART['hoi-nha-thong-thai'] ? <Image source={SHOP_ITEM_ART['hoi-nha-thong-thai']} style={{ width: 24, height: 24 }} resizeMode="contain" /> : null}
        <Txt f="bold" size={13} color="#1e3a8a" style={{ flex: 1 }}>Hỏi Nhà Thông Thái · hai ý kiến</Txt>
      </View>
      {sages.map((x, i) => (
        <Txt key={`${x.who}-${i}`} size={13.5} color={c.muc} style={{ lineHeight: 20 }} testID={`study-sage-${i + 1}`}>
          <Txt f="bold" size={13.5} color={c.muc}>{x.who}: </Txt>“Ta chọn {choiceText(item, x.choice)}.” ({SURE_LABEL[x.sure]})
        </Txt>
      ))}
      <Txt size={11.5} color={c.muc3}>Hai ý kiến có thể không giống nhau và không chắc luôn đúng. Em tự quyết nhé.</Txt>
    </Card>
  );
};

/** Hỏi Rồng Con Đồng Hành (01/01/2027): một câu trong câu chuyện của chặng và phương án Rồng Con nghiêng về */
const BuddyBox: React.FC<{ item: PracticeItem; buddy: StudyBuddy }> = ({ item, buddy }) => {
  const { c } = useTheme();
  return (
    <Card flat pad={12} style={{ borderRadius: 12, backgroundColor: '#effaf4', borderColor: '#a7d8bf', gap: 6 }} testID="study-buddy-box">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {SHOP_ITEM_ART['hoi-rong-con'] ? <Image source={SHOP_ITEM_ART['hoi-rong-con']} style={{ width: 24, height: 24 }} resizeMode="contain" /> : null}
        <Txt f="bold" size={13} color="#065f46" style={{ flex: 1 }}>Hỏi Rồng Con Đồng Hành</Txt>
      </View>
      {buddy.clue ? <Txt size={13.5} color={c.muc} style={{ lineHeight: 20 }} testID="study-buddy-clue">Rồng Con nhớ trong câu chuyện: “{buddy.clue}”</Txt> : null}
      <Txt f="semibold" size={13.5} color={c.muc} style={{ lineHeight: 20 }} testID="study-buddy-choice">Rồng Con nghiêng về {choiceText(item, buddy.choice)} ({SURE_LABEL[buddy.sure]}).</Txt>
      <Txt size={11.5} color={c.muc3}>Rồng Con cũng có thể nhầm, em tự quyết nhé.</Txt>
    </Card>
  );
};

/**
 * Thanh trợ giúp dùng ngay trong lúc làm bài quiz tổng của chặng. 01/01/2027: mọi món lấy trong Kho đồ (món Rồng Con câu được ở bước 1 cũng vào Kho đồ);
 * hàng "Hỏi ý kiến" (câu Trắc nghiệm / Chiến thuật / Chọn địa điểm) có ba quyền theo các quyền trợ giúp của chương trình truyền hình – ý kiến có thể sai.
 */
const StudyAidBar: React.FC<{
  item: PracticeItem;
  boosters: StudyBoostersView | null;
  disabled: boolean;
  onUse: (code: AidCode) => void;
  onActivateXp: () => void;
  /** mã chặng: tìm giọng Rồng Con cho đoạn Nghe Lại Rồng Con */
  stageCode?: string | null;
}> = ({ item, boosters, disabled, onUse, onActivateXp, stageCode = null }) => {
  const { c } = useTheme();
  if (!boosters) return null;
  const qtyOf = (code: StudyBoosterCode): number => boosters.items.find((x) => x.code === code)?.qty ?? 0;
  const choiceLike = item.kind === 'quiz' || item.kind === 'tactic' || item.kind === 'locate';
  // câu chỉ còn 2 phương án thì không loại thêm được (không bao giờ chỉ còn mỗi đáp án đúng)
  const options = item.kind === 'quiz' || item.kind === 'tactic' ? item.options.length : item.kind === 'locate' ? item.spots.length : 0;
  const narrowed = options - (item.eliminated?.length ?? 0) <= 2;
  const xpLeftMin = Math.ceil((boosters.xp_boost_left_s ?? 0) / 60);
  const xpQty = qtyOf('nhan-doi-kn');

  const aids: Array<{ code: AidCode; label: string; qty: number; done?: boolean }> = [
    { code: 'cuon-su-goi-mo', label: item.cue ? 'Đã mở gợi mở' : 'Gợi mở', qty: qtyOf('cuon-su-goi-mo'), done: Boolean(item.cue) },
    { code: 'nghe-lai-rong-con', label: item.replay ? 'Đã mở đoạn kể' : 'Nghe lại', qty: qtyOf('nghe-lai-rong-con'), done: Boolean(item.replay) },
    ...(choiceLike ? [
      { code: 'ngoc-boi-loai-tru' as const, label: 'Loại 1 phương án', qty: qtyOf('ngoc-boi-loai-tru'), done: narrowed },
      { code: 'goi-y-50-50' as const, label: '50/50', qty: boosters.hints_50_50, done: narrowed },
    ] : [
      { code: 'moc-neo-su-lieu' as const, label: item.anchor ? 'Đã đặt mốc' : 'Đặt 1 mốc', qty: qtyOf('moc-neo-su-lieu'), done: Boolean(item.anchor) },
    ]),
    { code: 'dong-bang-gio', label: '+1 phút', qty: qtyOf('dong-bang-gio') },
  ];
  // ba quyền hỏi ý kiến: mỗi câu mỗi quyền một lần
  const asks: Array<{ code: AidCode; label: string; qty: number; done?: boolean }> = choiceLike ? [
    { code: 'hoi-y-kien-quan-si', label: item.poll ? 'Đã hỏi quân sĩ' : 'Hỏi quân sĩ', qty: qtyOf('hoi-y-kien-quan-si'), done: Boolean(item.poll) },
    { code: 'hoi-nha-thong-thai', label: item.sages ? 'Đã hỏi Nhà thông thái' : 'Nhà thông thái', qty: qtyOf('hoi-nha-thong-thai'), done: Boolean(item.sages) },
    { code: 'hoi-rong-con', label: item.buddy ? 'Đã hỏi Rồng Con' : 'Hỏi Rồng Con', qty: qtyOf('hoi-rong-con'), done: Boolean(item.buddy) },
  ] : [];
  const chip = (a: { code: AidCode; label: string; qty: number; done?: boolean }): React.ReactElement => {
    const art = SHOP_ITEM_ART[a.code];
    const tier = AID_TIER[a.code];
    const off = disabled || Boolean(a.done);
    return (
      <Pressable
        key={a.code}
        onPress={() => onUse(a.code)}
        disabled={off}
        accessibilityRole="button"
        accessibilityState={{ disabled: off }}
        accessibilityLabel={`${a.label}${tier ? `, bậc ${tier}` : ''}${a.done ? '' : `, còn ${a.qty} trong Kho đồ`}`}
        testID={`aid-${a.code}`}
        style={({ pressed }) => ({
          flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44,
          paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
          borderWidth: 1.5,
          borderColor: a.qty > 0 && !a.done ? c.dong : c.adminLine,
          backgroundColor: a.done ? c.adminCanvas : a.qty > 0 ? '#ffffff' : c.the,
          opacity: pressed ? 0.8 : a.done ? 0.65 : a.qty === 0 ? 0.72 : 1,
        })}>
        {tier ? (
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#1f3328', alignItems: 'center', justifyContent: 'center' }}>
            <Txt f="heavy" size={10.5} color="#ffffff">{tier}</Txt>
          </View>
        ) : null}
        {art ? <Image source={art} style={{ width: 20, height: 20 }} resizeMode="contain" /> : null}
        <Txt f="bold" size={12} color={a.qty > 0 && !a.done ? c.muc : c.muc3}>
          {a.label}{a.done ? '' : ` (${a.qty})`}
        </Txt>
      </Pressable>
    );
  };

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
        {aids.map(chip)}
      </View>
      {asks.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }} testID="study-ask-row">
          <Txt f="bold" size={13} color={c.muc2}>Hỏi ý kiến:</Txt>
          {asks.map(chip)}
        </View>
      ) : null}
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
      {item.replay ? <ReplayBox replay={item.replay} stageCode={stageCode} testID="study-replay-box" /> : null}
      {item.poll ? <PollBox item={item} poll={item.poll} /> : null}
      {item.sages?.length ? <SagesBox item={item} sages={item.sages} /> : null}
      {item.buddy ? <BuddyBox item={item} buddy={item.buddy} /> : null}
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
        <View style={{ marginTop: 4 }}><CastChips text={shown.prompt} size={28} exact testID="duel-cast" /></View>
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

/** Hết tim ở quiz tổng: nói rõ hai cách lấy lại tim, có nút đi ngay (13/12/2026: ô thẻ đã bỏ, lấy tim bằng câu hỏi trong video ở Bước 1) */
const NoHearts: React.FC<{ hearts: SagaHome['hud']['hearts']; onLearn: () => void; onShop: () => void }> = ({ hearts, onLearn, onShop }) => {
  const { c } = useTheme();
  const mins = hearts.next_in_ms ? Math.max(1, Math.ceil(hearts.next_in_ms / 60_000)) : 0;
  return (
    <Card flat pad={22} style={{ borderRadius: 16, alignItems: 'center', gap: 10 }} testID="practice-no-hearts">
      <View style={{ flexDirection: 'row', gap: 6 }}>{Array.from({ length: hearts.max }).map((_, i) => <Heart key={i} size={26} color={HEART} strokeWidth={2.2} />)}</View>
      <Txt f="displayHeavy" size={24} color={c.logoInk} center accessibilityRole="header">Em hết tim rồi</Txt>
      <Txt size={15.5} color={c.muc2} center style={{ lineHeight: 24, maxWidth: 460 }}>
        Xem lại video ở Bước 1: mỗi câu hỏi em trả lời đúng được 1 tim. {mins ? `Hoặc chờ ${mins >= 60 ? `khoảng ${Math.round(mins / 60)} giờ` : `${mins} phút`} để có thêm 1 tim.` : ''}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 4 }}>
        <Btn title="Xem lại video" icon={Play} tone="son" onPress={onLearn} testID="no-hearts-lesson" />
        <Btn title="Mua Hồi đầy tim" icon={Heart} tone="giay" onPress={onShop} testID="no-hearts-shop" />
      </View>
    </Card>
  );
};

const AID_DONE: Record<AidCode, string> = {
  'goi-y-50-50': 'Chỉ còn 2 phương án, em chọn nhé!', 'ngoc-boi-loai-tru': 'Đã gạch 1 phương án sai.', 'dong-bang-gio': 'Thêm 1 phút cho bài!',
  'cuon-su-goi-mo': 'Đã mở gợi mở.', 'nghe-lai-rong-con': 'Đã mở lại đoạn kể chuyện.', 'moc-neo-su-lieu': 'Đã đặt sẵn 1 mốc đúng.', 'nhan-doi-kn': 'Nhân đôi điểm kinh nghiệm trong 15 phút!',
  'hoi-y-kien-quan-si': '100 quân sĩ đã bình chọn. Em xem rồi tự quyết nhé!', 'hoi-nha-thong-thai': 'Hai nhà thông thái đã nói ý kiến.', 'hoi-rong-con': 'Rồng Con đã bàn cùng em.',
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

/** Câu trả lời em đang chọn ở một câu (chưa chấm): trắc nghiệm `choice`, xếp trình tự `order`, ghép cặp `map` */
type Draft = Record<string, unknown> | null;
const answeredDraft = (d: Draft | undefined): boolean => Boolean(d && Object.keys(d).length);

/** Nút chữ nhỏ "Bỏ chọn" (vùng chạm 44 px) */
const ClearChoice: React.FC<{ onPress: () => void; testID: string }> = ({ onPress, testID }) => {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Bỏ câu trả lời đã chọn" testID={testID}
      style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}>
      <Txt f="semibold" size={13.5} color={c.sonChu} style={{ textDecorationLine: 'underline' }}>Bỏ chọn</Txt>
    </Pressable>
  );
};

interface DraftProps { session: Session; item: PracticeItem; draft: Draft; disabled: boolean; onDraft: (d: Draft) => void }

/** Trắc nghiệm / quyết định chiến thuật: chọn một phương án, đổi được tới khi nộp bài */
const DraftChoice: React.FC<DraftProps> = ({ item, draft, disabled, onDraft }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const options = item.kind === 'quiz' || item.kind === 'tactic' ? item.options : [];
  const out = new Set(item.eliminated ?? []);
  const chosen = typeof draft?.choice === 'string' ? draft.choice : null;
  const grid = item.kind === 'quiz' && width >= 760;
  return (
    <View style={{ gap: 8 }}>
      {item.kind === 'tactic' ? (
        <Inset style={{ flexDirection: 'row', gap: 8 }}>
          <Swords size={17} color={c.son} style={{ marginTop: 2 }} />
          <Txt size={15} style={{ flex: 1 }}>{item.situation}</Txt>
        </Inset>
      ) : null}
      <View style={{ flexDirection: grid ? 'row' : 'column', flexWrap: grid ? 'wrap' : 'nowrap', gap: 8 }} accessibilityRole="radiogroup">
        {options.map((o, i) => {
          const crossed = out.has(o.id);
          return (
            <OptionButton key={o.id} badge={LETTERS[i]} text={crossed ? `${o.text} (đã loại)` : o.text} mark={crossed ? 'dim' : o.id === chosen ? 'picked' : 'idle'} disabled={disabled || crossed}
              onPress={() => { play('tap'); onDraft({ choice: o.id }); }} testID={`q${item.id}-option-${LETTERS[i]}`}
              label={`Phương án ${LETTERS[i]}: ${o.text}${crossed ? ' (đã loại bỏ)' : o.id === chosen ? ' (em đang chọn)' : ''}`} style={grid ? { flexBasis: '48%', flexGrow: 1 } : undefined} />
          );
        })}
      </View>
      {chosen && !disabled ? <ClearChoice onPress={() => onDraft(null)} testID={`q${item.id}-clear`} /> : null}
    </View>
  );
};

/** Xếp trình tự: mũi tên lên / xuống; lần đầu đổi chỗ (hoặc bấm "Chọn thứ tự này") là đã trả lời. Sự kiện có Mốc Neo đứng yên ở đúng chỗ, các sự kiện khác đi vòng qua nó */
const DraftSequence: React.FC<DraftProps> = ({ item, draft, disabled, onDraft }) => {
  const { c } = useTheme();
  const source = item.kind === 'sequence' ? item.items : [];
  const byId = new Map(source.map((o) => [o.id, o]));
  const saved = Array.isArray(draft?.order) ? (draft.order as unknown[]).map((id) => byId.get(String(id))).filter((o): o is Choice => Boolean(o)) : [];
  const list = saved.length === source.length ? saved : source;
  const pin = item.anchor && 'id' in item.anchor ? item.anchor : null;
  const set = (next: Choice[]): void => onDraft({ order: next.map((o) => o.id) });
  const swap = (i: number, d: number): void => {
    let j = i + d;
    if (pin && list[j]?.id === pin.id) j += d;
    if (j < 0 || j >= list.length || list[i].id === pin?.id) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    play('step');
    set(next);
  };
  // có thể đưa lên / xuống không (bỏ qua ô có mốc neo)
  const canMove = (i: number, d: number): boolean => {
    let j = i + d;
    if (pin && list[j]?.id === pin.id) j += d;
    return j >= 0 && j < list.length;
  };
  return (
    <View style={{ gap: 8 }}>
      <Txt size={14} color={c.muc2}>Xếp từ sớm nhất (trên) tới muộn nhất (dưới) bằng nút mũi tên.</Txt>
      {list.map((o, i) => {
        const fixed = pin?.id === o.id;
        return (
          <View key={o.id} testID={`q${item.id}-seq-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 10, borderWidth: fixed ? 2 : 1.5,
            borderColor: fixed ? '#9f1239' : '#cfe5ef', backgroundColor: fixed ? '#fff1f2' : '#ffffff' }}>
            <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: fixed ? '#9f1239' : '#eef6fa', alignItems: 'center', justifyContent: 'center' }}>
              <Txt f="bold" size={14} color={fixed ? '#ffffff' : c.muc2}>{i + 1}</Txt>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt f="semibold" size={15}>{o.text}</Txt>
              {fixed ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} testID={`q${item.id}-seq-pin`}>
                  <Pin size={13} color="#9f1239" />
                  <Txt f="bold" size={12} color="#9f1239">Mốc neo: đúng vị trí {pin!.pos + 1}</Txt>
                </View>
              ) : null}
            </View>
            {fixed ? null : (
              <>
                <Btn icon={ArrowUp} tone="giay" size="sm" label={`Đưa “${o.text}” lên trên`} disabled={!canMove(i, -1) || disabled} onPress={() => swap(i, -1)} testID={`q${item.id}-up-${i}`} />
                <Btn icon={ArrowDown} tone="giay" size="sm" label={`Đưa “${o.text}” xuống dưới`} disabled={!canMove(i, 1) || disabled} onPress={() => swap(i, 1)} testID={`q${item.id}-down-${i}`} />
              </>
            )}
          </View>
        );
      })}
      {!answeredDraft(draft) && !disabled ? <Btn title="Chọn thứ tự này" icon={Check} tone="giay" size="sm" onPress={() => set(list)} testID={`q${item.id}-seq-keep`} style={{ alignSelf: 'flex-start' }} /> : null}
    </View>
  );
};

/** Ghép cặp: mỗi dòng vế trái có một ô chọn vế phải (như câu ghép đôi của Moodle); chọn trùng thì dòng kia được bỏ chọn */
const DraftPairs: React.FC<DraftProps> = ({ item, draft, disabled, onDraft }) => {
  const { c } = useTheme();
  const [open, setOpen] = useState<string | null>(null);
  if (item.kind !== 'pairs') return null;
  const lefts = item.cards.filter((x) => x.side === 'left');
  const rights = item.cards.filter((x) => x.side === 'right');
  // Mốc Neo Sử Liệu: một cặp đúng được nối sẵn, không đổi được
  const pin = item.anchor && 'left' in item.anchor ? item.anchor : null;
  const map: Record<string, string> = draft && typeof draft.map === 'object' && draft.map ? { ...(draft.map as Record<string, string>) } : {};
  if (pin) map[pin.left] = pin.right;
  const pick = (l: string, r: string | null): void => {
    if (pin && (l === pin.left || r === pin.right)) return;
    const next = { ...map };
    for (const k of Object.keys(next)) if (next[k] === r) delete next[k];
    if (r) next[l] = r; else delete next[l];
    if (pin) next[pin.left] = pin.right;
    onDraft(Object.keys(next).length ? { map: next } : null);
    setOpen(null);
    play('tap');
  };
  return (
    <View style={{ gap: 8 }}>
      <Txt size={14} color={c.muc2}>Mỗi dòng {item.left_label.toLowerCase()} chọn một {item.right_label.toLowerCase()} đúng.</Txt>
      {lefts.map((l, i) => {
        const r = rights.find((x) => x.token === map[l.token]) ?? null;
        const fixed = pin?.left === l.token;
        const opened = open === l.token && !fixed;
        if (fixed) {
          return (
            <View key={l.token} style={{ gap: 6, padding: 10, borderRadius: 10, borderWidth: 2, borderColor: '#9f1239', backgroundColor: '#fff1f2' }} testID={`q${item.id}-pair-${i}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Txt f="semibold" size={15} style={{ flex: 1, minWidth: 140 }}>{l.text}</Txt>
                <View style={{ minHeight: 44, minWidth: 180, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1.5, borderColor: '#9f1239', backgroundColor: '#ffffff' }}>
                  <Txt f="bold" size={14.5} color="#9f1239" style={{ flex: 1 }} numberOfLines={2}>{r?.text ?? ''}</Txt>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} testID={`q${item.id}-pair-pin`}>
                <Pin size={13} color="#9f1239" />
                <Txt f="bold" size={12} color="#9f1239">Mốc neo: cặp này đã đúng, em ghép các dòng còn lại</Txt>
              </View>
            </View>
          );
        }
        return (
          <View key={l.token} style={{ gap: 6, padding: 10, borderRadius: 10, borderWidth: 1.5, borderColor: '#cfe5ef', backgroundColor: '#ffffff' }} testID={`q${item.id}-pair-${i}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Txt f="semibold" size={15} style={{ flex: 1, minWidth: 140 }}>{l.text}</Txt>
              <Pressable onPress={() => setOpen(opened ? null : l.token)} disabled={disabled} accessibilityRole="button" accessibilityState={{ expanded: opened, disabled }} aria-expanded={opened}
                accessibilityLabel={`${l.text}: ${r ? `đang chọn ${r.text}` : 'chưa chọn'}. Bấm để chọn`} testID={`q${item.id}-pair-${i}-open`}
                style={({ pressed }) => ({ minHeight: 44, minWidth: 180, flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1.5,
                  borderColor: r ? c.logoInk : '#b8c9d2', backgroundColor: pressed || r ? '#eef6fa' : '#ffffff' })}>
                <Txt f={r ? 'bold' : 'semibold'} size={14.5} color={r ? c.logoInk : c.muc2} style={{ flex: 1 }} numberOfLines={2}>{r ? r.text : 'Chọn…'}</Txt>
                {opened ? <ChevronUp size={18} color={c.muc2} /> : <ChevronDown size={18} color={c.muc2} />}
              </Pressable>
            </View>
            {opened ? (
              <View style={{ gap: 6 }} accessibilityRole="radiogroup">
                {rights.map((x, k) => {
                  const on = map[l.token] === x.token;
                  const taken = pin?.right === x.token;
                  return (
                    <Pressable key={x.token} onPress={() => pick(l.token, on ? null : x.token)} disabled={taken} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: taken }} testID={`q${item.id}-pair-${i}-pick-${k}`}
                      style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: on ? 2 : 1,
                        borderColor: on ? c.son : '#cfe5ef', backgroundColor: taken ? '#f1f5f9' : pressed ? '#f4f8fa' : on ? '#fff5f3' : '#f9fcfd', opacity: taken ? 0.6 : 1 })}>
                      <Txt f="bold" size={13} color={c.muc2}>{LETTERS[k]}</Txt>
                      <Txt f="semibold" size={14.5} style={{ flex: 1 }}>{x.text}</Txt>
                      {taken ? <Txt size={12} color={c.muc2}>Đã là mốc neo</Txt> : on ? <Check size={16} color={c.son} strokeWidth={3} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
};

/** Thân câu theo loại, ở chế độ chọn nháp (chưa chấm) */
const DraftBody: React.FC<DraftProps> = (p) =>
  p.item.kind === 'sequence' ? <DraftSequence {...p} />
    : p.item.kind === 'pairs' ? <DraftPairs {...p} />
      : p.item.kind === 'locate' ? <LocateBody session={p.session} item={p.item} outcome={null} step={null} busy={p.disabled} initial={typeof p.draft?.choice === 'string' ? p.draft.choice : null} onAnswer={(a) => p.onDraft(a)} />
        : <DraftChoice {...p} />;

/** Một câu của trang làm bài (như Moodle: ô thông tin "Câu n · trạng thái · điểm tối đa" bên trái, nội dung câu bên phải) */
const QuestionBlock: React.FC<{ no: number; item: PracticeItem; draft: Draft; disabled: boolean; narrow: boolean; session: Session; onDraft: (d: Draft) => void; aid?: React.ReactNode }> = ({ no, item, draft, disabled, narrow, session, onDraft, aid }) => {
  const { c } = useTheme();
  const done = answeredDraft(draft);
  return (
    <View style={{ flexDirection: narrow ? 'column' : 'row', gap: narrow ? 6 : 12, alignItems: narrow ? 'stretch' : 'flex-start' }} testID={`quiz-q-${no}`}>
      <View style={{ width: narrow ? undefined : 128, flexDirection: narrow ? 'row' : 'column', flexWrap: 'wrap', alignItems: narrow ? 'center' : 'flex-start', columnGap: 12, rowGap: 3,
        padding: 10, borderRadius: 10, borderWidth: 1.5, borderColor: '#cfe5ef', backgroundColor: '#f6fafc' }}>
        <Txt f="heavy" size={16} color={c.logoInk} accessibilityRole="header">Câu {no}</Txt>
        <Txt f="semibold" size={12.5} color={done ? '#17683a' : c.muc2} testID={`quiz-q-${no}-state`}>{done ? 'Đã trả lời' : 'Chưa trả lời'}</Txt>
        <Txt size={12.5} color={c.muc2}>Điểm tối đa 1,00</Txt>
      </View>
      <Card flat pad={14} style={{ flex: narrow ? undefined : 1, borderRadius: 14, backgroundColor: '#eef7fb', borderColor: '#cfe5ef', gap: 10 }}>
        <Txt f="bold" size={11.5} color={c.sonChu} upper>{item.generated ? 'Điền từ còn thiếu' : item.kind_label}</Txt>
        <Txt f="bold" size={17} color={c.logoInk} style={{ lineHeight: 25 }}>{item.prompt}</Txt>
        <CastChips text={item.prompt} size={30} exact testID={`quiz-q-${no}-cast`} />
        {aid}
        <DraftBody session={session} item={item} draft={draft} disabled={disabled} onDraft={onDraft} />
      </Card>
    </View>
  );
};

/** Bảng "Điều hướng bài làm": đồng hồ, ô số từng câu (ô đã trả lời tô nửa dưới như Moodle), trạng thái lưu, "Kết thúc bài làm…" */
const QuizPanel: React.FC<{ items: PracticeItem[]; drafts: Record<number, Draft>; leftMs: number | null; limitS: number | null; saving: boolean; side: boolean; onGo: (i: number) => void; onFinish: () => void }> = ({ items, drafts, leftMs, limitS, saving, side, onGo, onFinish }) => {
  const { c } = useTheme();
  return (
    <View style={{ gap: 12, width: side ? 264 : '100%' }} testID="quiz-nav">
      <Txt f="bold" size={15} color={c.logoInk} accessibilityRole="header">Điều hướng bài làm</Txt>
      {leftMs !== null && limitS ? <QuizClock leftMs={leftMs} limitS={limitS} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {items.map((x, i) => {
          const a = answeredDraft(drafts[x.id]);
          return (
            <Pressable key={x.id} onPress={() => onGo(i)} accessibilityRole="link" accessibilityLabel={`Câu ${i + 1}: ${a ? 'đã trả lời' : 'chưa trả lời'}. Bấm để tới câu này`} testID={`quiz-nav-${i + 1}`}
              style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 8, borderWidth: 1.5, borderColor: a ? c.logoInk : '#b8c9d2', backgroundColor: '#ffffff', overflow: 'hidden', alignItems: 'center', opacity: pressed ? 0.75 : 1 })}>
              <Txt f="heavy" size={14} color={c.logoInk} style={{ marginTop: 5, fontVariant: ['tabular-nums'] }}>{i + 1}</Txt>
              {a ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 13, backgroundColor: '#5a7fa3' }} /> : null}
            </Pressable>
          );
        })}
      </View>
      <Txt size={12.5} color={c.muc2} testID="quiz-saving">{saving ? 'Đang lưu câu trả lời…' : 'Đã lưu bài làm. Câu trả lời chỉ được chấm khi em nộp bài.'}</Txt>
      <Pressable onPress={onFinish} accessibilityRole="button" accessibilityLabel="Kết thúc bài làm: xem tóm tắt rồi nộp bài" testID="quiz-finish-attempt"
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

// ---------------------------------------------------------------------- trang "Xem lại" một lượt đã nộp (như trang review của Moodle)
/** Màu theo kết quả một câu: đúng xanh lá, đúng một phần vàng, sai / để trống đỏ */
const LOOK_TONE: Record<ItemLook, { fg: string; bg: string; line: string }> = {
  right: { fg: '#17683a', bg: '#e6f5ea', line: '#2f9e5b' }, half: { fg: '#8a5a00', bg: '#fff4d6', line: '#d9a521' },
  wrong: { fg: '#b3261e', bg: '#fdeceb', line: '#d9534f' }, blank: { fg: '#b3261e', bg: '#fdeceb', line: '#d9534f' }, todo: { fg: '#5b6b75', bg: '#f1f5f7', line: '#b8c9d2' },
};

/** Một phương án ở trang xem lại (chỉ để xem): em chọn đúng – viền xanh ✓; em chọn sai – viền đỏ ✗; đáp án đúng em không chọn – viền xanh nét đứt */
const ReviewOption: React.FC<{ badge: string; text: string; chosen: boolean; correct: boolean; testID?: string }> = ({ badge, text, chosen, correct, testID }) => {
  const { c } = useTheme();
  const tone = chosen ? (correct ? 'right' : 'wrong') : correct ? 'key' : 'idle';
  const line = tone === 'right' || tone === 'key' ? '#2f9e5b' : tone === 'wrong' ? '#d9534f' : '#cfe5ef';
  const tag = chosen ? (correct ? 'Em chọn · đúng' : 'Em chọn · sai') : correct ? 'Đáp án đúng' : null;
  return (
    <View testID={testID} accessible accessibilityLabel={`Phương án ${badge}: ${text}${tag ? ` – ${tag}` : ''}`}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, borderWidth: tone === 'idle' ? 1.5 : 2,
        borderStyle: tone === 'key' ? 'dashed' : 'solid', borderColor: line, backgroundColor: tone === 'right' ? '#e6f5ea' : tone === 'wrong' ? '#fdeceb' : '#ffffff' }}>
      <View style={{ minWidth: 28, height: 28, paddingHorizontal: 5, borderRadius: 8, backgroundColor: tone === 'idle' ? '#eef6fa' : line, alignItems: 'center', justifyContent: 'center' }}>
        <Txt f="heavy" size={13} color={tone === 'idle' ? c.muc2 : '#ffffff'}>{badge}</Txt>
      </View>
      <Txt f="semibold" size={15} style={{ flex: 1, lineHeight: 21 }}>{text}</Txt>
      {tag ? <Txt f="bold" size={12.5} color={tone === 'wrong' ? '#b3261e' : '#17683a'}>{tag}</Txt> : null}
      {chosen ? (correct ? <Check size={18} color="#17683a" strokeWidth={3} /> : <X size={18} color="#b3261e" strokeWidth={3} />) : null}
    </View>
  );
};

/** Phần trả lời của một câu ở trang xem lại: em chọn / em xếp / em ghép gì, so với đáp án đúng */
const ReviewAnswer: React.FC<{ item: PracticeItem }> = ({ item }) => {
  const { c } = useTheme();
  const r = item.review ?? {};
  const a = (item.answer ?? {}) as Record<string, unknown>;
  const look = itemLook(item);
  const chosen = typeof r.chosen === 'string' ? r.chosen : typeof a.choice === 'string' ? a.choice : null;
  if (item.kind === 'quiz' || item.kind === 'tactic') {
    return (
      <View style={{ gap: 8 }}>
        {item.kind === 'tactic' ? <Inset style={{ flexDirection: 'row', gap: 8 }}><Swords size={17} color={c.son} style={{ marginTop: 2 }} /><Txt size={15} style={{ flex: 1 }}>{item.situation}</Txt></Inset> : null}
        {item.options.map((o, i) => <ReviewOption key={o.id} badge={LETTERS[i]} text={o.text} chosen={o.id === chosen} correct={o.id === r.correct_id} testID={`q${item.id}-review-${LETTERS[i]}`} />)}
        {item.kind === 'tactic' && typeof r.feedback === 'string' && r.feedback ? <Txt size={14} color={c.muc2} style={{ lineHeight: 20 }}>{r.feedback}</Txt> : null}
      </View>
    );
  }
  if (item.kind === 'locate') {
    const names = new Map((r.labels ?? []).map((l) => [l.id, l.label]));
    return (
      <View style={{ gap: 8 }}>
        {item.spots.map((sp) => <ReviewOption key={sp.id} badge={sp.letter} text={`Điểm ${sp.letter}${names.get(sp.id) ? ` – ${names.get(sp.id)}` : ''}`} chosen={sp.id === chosen} correct={sp.id === r.correct_id} testID={`q${item.id}-review-${sp.letter}`} />)}
      </View>
    );
  }
  if (item.kind === 'sequence') {
    const byId = new Map(item.items.map((o) => [o.id, o.text]));
    const mine = Array.isArray(a.order) ? (a.order as unknown[]).map((id) => byId.get(String(id))).filter((t): t is string => Boolean(t)) : [];
    const ok = Array.isArray(r.right) ? r.right : [];
    return (
      <View style={{ gap: 10 }}>
        {mine.length ? (
          <View style={{ gap: 6 }} testID={`q${item.id}-review-mine`}>
            <Txt f="bold" size={14} color={c.muc2}>Em xếp</Txt>
            {mine.map((t, i) => <ReviewOption key={`m${i}`} badge={String(i + 1)} text={t} chosen correct={Boolean(ok[i])} />)}
          </View>
        ) : null}
        {look !== 'right' && r.order?.length ? (
          <View style={{ gap: 6 }} testID={`q${item.id}-review-key`}>
            <Txt f="bold" size={14} color="#17683a">Thứ tự đúng</Txt>
            {r.order.map((o, i) => <ReviewOption key={o.id} badge={String(i + 1)} text={o.when ? `${o.text} (${o.when})` : o.text} chosen={false} correct />)}
          </View>
        ) : null}
      </View>
    );
  }
  // ghép cặp: mỗi dòng vế trái – thứ em ghép; ghép sai thì có thêm thứ đúng
  const map = (isMap(a.map) ? a.map : isMap(r.map) ? r.map : {}) as Record<string, string>;
  const lefts = item.cards.filter((x) => x.side === 'left');
  const rightOf = new Map(item.cards.filter((x) => x.side === 'right').map((x) => [x.token, x.text]));
  return (
    <View style={{ gap: 8 }}>
      {lefts.map((l, i) => {
        const got = rightOf.get(map[l.token] ?? '') ?? null;
        const want = (r.pairs ?? []).find((p) => p.left === l.text)?.right ?? null;
        const good = Boolean(got && want && got === want);
        return (
          <View key={l.token} testID={`q${item.id}-review-pair-${i}`} style={{ gap: 4, padding: 10, borderRadius: 12, borderWidth: 2, borderColor: good ? '#2f9e5b' : '#d9534f', backgroundColor: good ? '#e6f5ea' : '#fdeceb' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Txt f="bold" size={15} style={{ flexShrink: 1 }}>{l.text}</Txt>
              <ChevronRight size={16} color={c.muc2} />
              <Txt f="semibold" size={15} color={good ? '#17683a' : '#b3261e'} style={{ flex: 1, minWidth: 120 }}>{got ?? 'Em chưa ghép'}</Txt>
              {good ? <Check size={18} color="#17683a" strokeWidth={3} /> : <X size={18} color="#b3261e" strokeWidth={3} />}
            </View>
            {!good && want ? <Txt f="semibold" size={14} color="#17683a">Đúng: {want}</Txt> : null}
          </View>
        );
      })}
    </View>
  );
};
const isMap = (v: unknown): v is Record<string, string> => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/** Một câu ở trang xem lại: ô "Câu n · Đúng / Sai · Đạt x/1,00" bên trái (như Moodle), nội dung câu, em trả lời gì, đáp án và lời giải bên phải */
const ReviewBlock: React.FC<{ no: number; item: PracticeItem; narrow: boolean }> = ({ no, item, narrow }) => {
  const { c } = useTheme();
  const look = itemLook(item);
  const tone = LOOK_TONE[look];
  const r = item.review ?? {};
  return (
    <View style={{ flexDirection: narrow ? 'column' : 'row', gap: narrow ? 6 : 12, alignItems: narrow ? 'stretch' : 'flex-start' }} testID={`quiz-review-${no}`}>
      <View style={{ width: narrow ? undefined : 128, flexDirection: narrow ? 'row' : 'column', flexWrap: 'wrap', alignItems: narrow ? 'center' : 'flex-start', columnGap: 12, rowGap: 3,
        padding: 10, borderRadius: 10, borderWidth: 1.5, borderColor: tone.line, backgroundColor: tone.bg }}>
        <Txt f="heavy" size={16} color={c.logoInk} accessibilityRole="header">Câu {no}</Txt>
        <Txt f="bold" size={13} color={tone.fg} testID={`quiz-review-${no}-state`}>{LOOK_TEXT[look]}</Txt>
        <Txt size={12.5} color={c.muc2}>Đạt {markOf(item)}/1,00</Txt>
      </View>
      <Card flat pad={14} style={{ flex: narrow ? undefined : 1, borderRadius: 14, backgroundColor: '#eef7fb', borderColor: '#cfe5ef', gap: 10 }}>
        <Txt f="bold" size={11.5} color={c.sonChu} upper>{item.generated ? 'Điền từ còn thiếu' : item.kind_label}</Txt>
        <Txt f="bold" size={17} color={c.logoInk} style={{ lineHeight: 25 }}>{item.prompt}</Txt>
        <CastChips text={item.prompt} size={30} exact testID={`quiz-review-${no}-cast`} />
        {look === 'blank' ? <Txt f="semibold" size={14} color="#b3261e">Em chưa trả lời câu này – máy tính là sai.</Txt> : null}
        <ReviewAnswer item={item} />
        {typeof r.explanation === 'string' && r.explanation ? (
          <View style={{ padding: 10, borderRadius: 10, backgroundColor: '#fff8e6', borderWidth: 1, borderColor: '#efd48c', gap: 4 }} testID={`quiz-review-${no}-why`}>
            <Txt f="bold" size={13} color="#8a5a00">Lời giải</Txt>
            <Txt size={14} style={{ lineHeight: 21 }}>{r.explanation}</Txt>
          </View>
        ) : null}
      </Card>
    </View>
  );
};

/** Khung "Điều hướng bài làm" của trang xem lại: ô số câu theo kết quả (xanh đúng, vàng đúng một phần, đỏ sai / để trống), "Kết thúc xem lại" */
const ReviewPanel: React.FC<{ items: PracticeItem[]; side: boolean; onGo: (i: number) => void; onDone: () => void }> = ({ items, side, onGo, onDone }) => {
  const { c } = useTheme();
  return (
    <View style={{ gap: 12, width: side ? 264 : '100%' }} testID="quiz-review-nav">
      <Txt f="bold" size={15} color={c.logoInk} accessibilityRole="header">Điều hướng bài làm</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {items.map((x, i) => {
          const look = itemLook(x);
          const tone = LOOK_TONE[look];
          const Mark = look === 'right' ? Check : look === 'half' ? Check : X;
          return (
            <Pressable key={x.id} onPress={() => onGo(i)} accessibilityRole="link" accessibilityLabel={`Câu ${i + 1}: ${LOOK_TEXT[look]}. Bấm để tới câu này`} testID={`quiz-review-nav-${i + 1}`}
              style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 8, borderWidth: 1.5, borderColor: tone.line, backgroundColor: '#ffffff', overflow: 'hidden', alignItems: 'center', opacity: pressed ? 0.75 : 1 })}>
              <Txt f="heavy" size={14} color={c.logoInk} style={{ marginTop: 4, fontVariant: ['tabular-nums'] }}>{i + 1}</Txt>
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 15, backgroundColor: tone.line, alignItems: 'center', justifyContent: 'center' }}>
                <Mark size={11} color="#ffffff" strokeWidth={3.4} />
              </View>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={onDone} accessibilityRole="link" accessibilityLabel="Kết thúc xem lại: về trang bài quiz" testID="quiz-review-finish"
        style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}>
        <Txt f="bold" size={14.5} color={c.sonChu} style={{ textDecorationLine: 'underline' }}>Kết thúc xem lại</Txt>
      </Pressable>
    </View>
  );
};

/** Thời gian làm bài "12 phút 5 giây" */
const tookText = (from?: string | null, to?: string | null): string | null => {
  if (!from || !to) return null;
  const sec = Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / 1000));
  if (!Number.isFinite(sec)) return null;
  const m = Math.floor(sec / 60), s = sec % 60;
  return m ? `${m} phút${s ? ` ${s} giây` : ''}` : `${s} giây`;
};

/**
 * Trang "Xem lại" một lượt đã nộp – một trang riêng (mục lịch sử riêng, `?n=` số lượt), như trang review của Moodle (13/12/2026, người dùng gửi ảnh:
 * "khi nhấn vô xem lại sẽ hiển ra 1 trang giống ảnh 5 nè là mới hoàn toàn chỉ có 1 cái đó thui"): bảng thông tin lượt làm, mọi câu kèm em trả lời gì, đáp án,
 * lời giải; khung "Điều hướng bài làm" bên phải; "Kết thúc xem lại" về trang tổng quan của bài quiz.
 */
const QuizReview: React.FC<{ no: number; run: QuizSession; finished: QuizFinished; finishedAt: string | null; pass: number; side: boolean; narrow: boolean; onDone: () => void }> = ({ no, run, finished, finishedAt, pass, side, narrow, onDone }) => {
  const { c } = useTheme();
  const still = useReduceMotion();
  const items = run.items;
  const took = tookText(run.started_at, finishedAt);
  const goQuestion = (i: number): void => { reveal(`quiz-review-${i + 1}`, 'top', still); };
  const panel = <ReviewPanel items={items} side={side} onGo={goQuestion} onDone={onDone} />;
  return (
    <View style={{ flexDirection: side ? 'row' : 'column', gap: 16, alignItems: side ? 'flex-start' : 'stretch' }} testID="quiz-review">
      {!side ? <Board gap={10}>{panel}</Board> : null}
      <View style={{ flex: side ? 1 : undefined }}>
        <Board gap={18}>
          <View style={{ gap: 2 }}>
            <Txt f="bold" size={13} color={c.muc2} upper>Bài quiz tổng</Txt>
            <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header">Xem lại lượt {no}</Txt>
          </View>
          <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, paddingHorizontal: 12 }} testID="quiz-review-table">
            {run.started_at ? <InfoRow first label="Bắt đầu lúc">{formatDateTime(run.started_at)}</InfoRow> : null}
            <InfoRow first={!run.started_at} label="Trạng thái">{finished.timeout ? 'Hết giờ, máy tự nộp bài' : 'Đã nộp'}</InfoRow>
            {finishedAt ? <InfoRow label="Hoàn thành lúc">{formatDateTime(finishedAt)}</InfoRow> : null}
            {took ? <InfoRow label="Thời gian làm bài">{took}</InfoRow> : null}
            <InfoRow label="Số câu đúng">{`${finished.right}/${finished.total} câu${finished.blank ? ` (để trống ${finished.blank} câu)` : ''}`}</InfoRow>
            <InfoRow label="Điểm" testID="quiz-grade">
              <Txt size={14.5}><Txt f="heavy" size={16}>{grade10(finished.percent)}</Txt> trên 10 ({finished.percent}%)</Txt>
            </InfoRow>
            <InfoRow label="Kết quả">
              <Txt f="bold" size={14.5} color={finished.passed ? '#17683a' : c.sonChu}>{finished.passed ? 'Qua' : 'Chưa qua'} <Txt size={14} color={c.muc2}>(cần đúng từ {finished.pass ?? pass} câu)</Txt></Txt>
            </InfoRow>
          </View>
          {items.map((x, i) => <ReviewBlock key={x.id} no={i + 1} item={x} narrow={narrow} />)}
          <View style={{ alignItems: 'flex-end' }}>
            <Btn title="Kết thúc xem lại" icon={ListOrdered} tone="son" onPress={onDone} testID="quiz-review-done" style={{ alignSelf: 'flex-end' }} />
          </View>
        </Board>
      </View>
      {side ? <View style={[PLATE, { padding: 16, borderRadius: 20, position: 'sticky' as never, top: 12 }]}>{panel}</View> : null}
    </View>
  );
};

type QuizAct = ActResult<QuizSession, QuizOutcome, QuizFinished> | null;

/**
 * Bước 2/4 · bài quiz tổng – làm theo bài kiểm tra Moodle người dùng gửi (09/12/2026; 12/12/2026 lần 3: "4 chỗ trong ảnh số 7 tui muốn bạn xóa đi … thay bằng hình
 * ảnh số 8 rồi khi nhấn bắt đầu thì ra hình ảnh số 9 là có tất cả các câu hỏi … Tối đa 3 lần làm lại và chỉ lấy điểm cao nhất … Khi xong sẽ có chỗ review câu sai"):
 *   Tổng quan: số lượt được làm (3), cách tính điểm (lấy cao nhất), bảng các lượt đã làm có "Xem lại", nút Bắt đầu / Tiếp tục lượt làm / Làm lại.
 *   Làm bài: mọi câu trên một trang (câu điền của từng thẻ kiến thức + câu của chặng), bảng "Điều hướng bài làm"; chọn / đổi câu trả lời thoải mái (máy chủ lưu nháp,
 *   chưa chấm), "Kết thúc bài làm…" → Tóm tắt bài làm → "Nộp bài và kết thúc" → máy chủ chấm cả bài.
 *   Xem lại: 13/12/2026 (người dùng gửi ảnh Moodle) nộp xong về trang tổng quan – nút "Làm lại bài" ở đầu trang, bảng các lượt có "Xem lại"; bấm "Xem lại"
 *   mở trang riêng `QuizReview` (mục lịch sử riêng, `?n=` số lượt) như trang review của Moodle. Không còn khối "Xem lại câu sai" ngay dưới kết quả.
 * Máy chủ giữ đồng hồ 15 phút và chấm; hết giờ thì máy chủ tự nộp bài. Dùng hết 3 lượt thì học lại ở bước 1 (trả lời lại các câu hỏi trong video) để có thêm 3 lượt.
 */
export const QuizScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const side = width >= 1000;
  const narrow = width < 640;
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const boosters = useLoad<StudyBoostersView>(session, (t) => saga.boosters(t), [stageId]);
  const [page, setPage] = useState<QuizPage>('overview');
  const [round, setRound] = useState<{ n: number; restart: boolean } | null>(null);
  const [run, setRunState] = useState<QuizSession | null>(null);
  const runRef = useRef<QuizSession | null>(null);
  const setRun = (v: QuizSession | null): void => { runRef.current = v; setRunState(v); };
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState<QuizFinished | null>(null);
  /** lượt vừa nộp: một dòng kết quả ở đầu trang tổng quan (xem chi tiết bằng "Xem lại") */
  const [just, setJust] = useState<{ no: number; finished: QuizFinished } | null>(null);
  /** trang "Xem lại" (`?n=` số lượt): phiên của lượt đó tải từ máy chủ */
  const reviewNo = nav.route.n ?? null;
  const [rv, setRv] = useState<{ no: number; run: QuizSession } | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(0);
  const [flash, setFlash] = useFlash();
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [completed, setCompleted] = useState(false);
  const expired = useRef(session.expired);
  expired.current = session.expired;
  const { patchHud } = nav;
  const still = useReduceMotion();

  // bấm Bắt đầu / Tiếp tục: máy chủ mở lượt mới (hoặc trả lượt đang dở) – đồng hồ bắt đầu từ lúc này; câu đã chọn của lượt dở được giữ
  useEffect(() => {
    if (!round) return undefined;
    let live = true;
    setError(null); setFinished(null); setJust(null); setUntil(null); setBusy(true);
    saga.startPractice(session.token, stageId, round.restart).then((v) => {
      if (!live) return;
      setRun(v);
      setDrafts(Object.fromEntries(v.items.filter((x) => !x.done && x.draft).map((x) => [x.id, x.draft ?? null])));
      if (v.timer) setUntil(Date.now() + v.timer.left_ms);
      setPage('attempt');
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

  // ---- mọi lệnh gửi máy chủ đi nối đuôi nhau (mỗi lệnh cần số thứ tự mới nhất của phiên): lưu nháp, trợ giúp, nộp bài, hết giờ
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(new Map<number, Draft>());
  const doAct = async (action: Record<string, unknown>): Promise<QuizAct> => {
    const r = runRef.current;
    if (!r || r.status !== 'active') return null;
    try {
      const res = await saga.act<QuizSession, QuizOutcome, QuizFinished>(session.token, r.session_id, r.seq, action);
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
      else if (status === 409) setRound((x) => ({ n: (x?.n ?? 0) + 1, restart: false })); // bài đã đổi ở thẻ khác: tải lại trạng thái chuẩn
      setFlash(errorMessage(e));
      return null;
    }
  };
  const enqueue = (job: () => Promise<QuizAct>): Promise<QuizAct> => {
    const p = chain.current.then(job, job);
    chain.current = p.catch(() => undefined);
    return p;
  };
  /** chọn / đổi câu trả lời: hiện ngay, máy chủ lưu nháp (nhiều lần chọn liền nhau ở cùng câu chỉ gửi lần cuối) */
  const saveDraft = (itemId: number, d: Draft): void => {
    setDrafts((x) => ({ ...x, [itemId]: d }));
    const queued = pending.current.has(itemId);
    pending.current.set(itemId, d);
    if (queued) return;
    setSaving((n) => n + 1);
    void enqueue(async () => {
      const answer = pending.current.get(itemId) ?? null;
      pending.current.delete(itemId);
      try { return await doAct({ type: 'save', item_id: itemId, answer }); } finally { setSaving((n) => Math.max(0, n - 1)); }
    });
  };
  /** nộp xong (hay hết giờ): về trang tổng quan, có dòng kết quả của lượt vừa nộp và lượt đó trong bảng các lượt (có "Xem lại") */
  const afterFinish = (f: QuizFinished): void => {
    setConfirm(false);
    // số lượt theo bảng các lượt (đếm cả lượt trước lần học lại), không theo `attempt` của máy chủ (chỉ đếm từ lần học lại gần nhất)
    setJust({ no: (detail.data?.quiz?.attempts?.length ?? 0) + 1, finished: f });
    setPage('overview');
    play(f.passed ? 'win' : 'lose');
  };
  const submit = async (): Promise<void> => {
    setBusy(true);
    const res = await enqueue(() => doAct({ type: 'submit' }));
    setBusy(false);
    setConfirm(false);
    if (res?.finished) afterFinish(res.finished);
  };
  // hết giờ: báo máy chủ (sau các câu đang lưu); máy chủ chấm phần đã chọn, câu chưa chọn tính là sai
  useEffect(() => {
    if (leftMs !== 0 || !run || finished || run.status !== 'active') return;
    void enqueue(() => doAct({ type: 'timeout' })).then((res) => { if (res?.finished) afterFinish(res.finished); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftMs === 0, run?.session_id, finished]);

  /** "Xem lại" một lượt: mở trang riêng (mục lịch sử mới) – bấm quay lại của trình duyệt là về trang tổng quan */
  const openPast = (no: number): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'luyen', n: no }, 'push');
  const reviewAttempt = reviewNo !== null ? (detail.data?.quiz?.attempts ?? []).find((a) => a.no === reviewNo) ?? null : null;
  useEffect(() => {
    const sid = reviewAttempt?.session_id;
    if (reviewNo === null || !sid) return undefined;
    let live = true;
    saga.session<QuizSession>(session.token, sid).then((v) => { if (live) setRv({ no: reviewNo, run: v }); }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e));
    });
    return () => { live = false; };
  }, [reviewNo, reviewAttempt?.session_id, session.token]);
  const endReview = (): void => nav.back('chien-dich', { c: campaignNo, s: stageId, v: 'luyen' });

  const useAid = async (item: PracticeItem, code: AidCode): Promise<void> => {
    const r = runRef.current;
    if (!r) return;
    // 01/01/2027: mọi món lấy trong Kho đồ (đồ câu được ở bước 1 cũng nằm ở đây)
    const have = code === 'goi-y-50-50' ? (boosters.data?.hints_50_50 ?? 0) : (boosters.data?.items.find((x) => x.code === code)?.qty ?? 0);
    if (have <= 0) { setFlash('Kho đồ của em chưa có món này. Câu thêm ở bước 1 hoặc mua ở Cửa hàng nhé!'); return; }
    const res = await enqueue(() => doAct({ type: 'booster', item_id: item.id, booster: code }));
    if (!res) return;
    // Mốc Neo đặt sẵn mốc vào câu trả lời nháp; phương án em đang chọn bị gạch thì máy chủ bỏ chọn – lấy nháp mới của câu từ máy chủ
    const fresh = res.view.items.find((x) => x.id === item.id);
    if (fresh && (code === 'moc-neo-su-lieu' || code === 'goi-y-50-50' || code === 'ngoc-boi-loai-tru')) setDrafts((x) => ({ ...x, [item.id]: fresh.draft ?? null }));
    boosters.reload();
    play('step');
    setFlash(AID_DONE[code]);
  };
  const activateXp = async (): Promise<void> => {
    try { boosters.set(await saga.activateBooster(session.token, 'nhan-doi-kn')); play('reward'); setFlash(AID_DONE['nhan-doi-kn']); } catch (e) { setFlash(errorMessage(e)); }
  };

  const hearts = run?.hearts ?? nav.home?.hud.hearts;
  const noBattle = detail.data?.steps.battle === 'none';
  const toStep1 = (): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'lenh' }, 'push');
  const toNext = (): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: completed || noBattle ? 'tong-ket' : 'tran' }, 'push');
  const quiz = detail.data?.quiz;
  const total = run?.total ?? quiz?.total ?? 10;
  const pass = run?.pass ?? quiz?.pass ?? 6;
  const mins = Math.round((quiz?.limit_s ?? 900) / 60);
  const passed = detail.data?.steps.practice === 'done';
  const allowed = quiz?.allowed ?? 3;
  const attempts = quiz?.attempts ?? [];
  const used = quiz?.used ?? attempts.length;
  /**
   * Số của lượt đang làm theo bảng các lượt. 01/01/2027 (người dùng: "mới là khi tổng kết chỉ 1 còn nào làm lại thì lần 2"): làm xong lượt đầu thì
   * trang tổng quan chỉ có số 1 (dòng "Lượt 1", bảng, "Số lần em đã làm: 1/3"), nút là "Làm lại bài" – số 2 chỉ hiện khi em bấm làm lại (khung làm bài "Lượt 2").
   */
  const attemptNo = attempts.length + 1;
  const left = Math.max(0, allowed - used);
  useEffect(() => {
    const t = setTimeout(() => reveal(`quiz-${page}`, 'top', still), 60);
    return () => clearTimeout(t);
  }, [page, still]);
  const goQuestion = (i: number): void => { setPage('attempt'); setTimeout(() => reveal(`quiz-q-${i + 1}`, 'top', still), 80); };

  const best = attempts.length ? Math.max(...attempts.map((a) => a.percent)) : null;
  const active = quiz?.active ?? null;
  // số món trợ giúp trong Kho đồ (cả đồ câu được ở bước 1)
  const hints = boosters.data ? boosters.data.hints_50_50 + boosters.data.items.reduce((a, x) => a + x.qty, 0) : 0;
  const outOfHearts = Boolean(hearts?.enabled && hearts.current <= 0 && !active);
  const items = run?.items ?? [];
  const answeredN = items.filter((x) => answeredDraft(drafts[x.id])).length;
  const cell = { paddingVertical: 8, paddingHorizontal: 8 };

  // ---- trang tổng quan, như trang bài kiểm tra của Moodle sau khi làm (ảnh 6 người dùng gửi 13/12/2026): nút "Làm lại bài" ở đầu trang, số lượt cho phép,
  // cách tính điểm, bảng các lượt (Lượt | Trạng thái | Số câu đúng | Điểm /10 | Xem lại – lượt điểm cao nhất tô nền), dòng "Điểm cao nhất"
  const bestNo = best !== null ? attempts.find((a) => a.percent === best && a.current !== false)?.no ?? attempts.find((a) => a.percent === best)?.no ?? null : null;
  const startBtn = active || left > 0 ? (
    <Btn title={busy ? 'Đang mở bài…' : active ? 'Tiếp tục lượt làm' : attempts.length ? 'Làm lại bài' : 'Bắt đầu làm bài'} icon={active ? Play : attempts.length ? RotateCcw : Timer} tone="son"
      disabled={busy || !detail.data} onPress={() => { setCompleted(false); setRound((r) => ({ n: (r?.n ?? 0) + 1, restart: false })); }} testID="quiz-start" style={{ alignSelf: 'flex-start' }} />
  ) : null;
  const overview = (
    <Board testID="quiz-overview">
      <View style={{ gap: 4 }}>
        <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header">Bài quiz tổng</Txt>
        <Txt size={14.5} color={c.muc2} style={{ lineHeight: 21 }}>Mọi câu trên một trang: câu điền của từng thẻ kiến thức và câu hỏi của cả chặng.</Txt>
      </View>
      {just ? (
        <View testID="quiz-just" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: 12, borderRadius: 12, borderWidth: 1.5,
          borderColor: just.finished.passed ? '#2f9e5b' : '#d9534f', backgroundColor: just.finished.passed ? '#e6f5ea' : '#fdeceb' }} accessibilityLiveRegion="polite">
          <StarRow n={just.finished.stars ?? 0} size={22} />
          <Txt f="bold" size={15} color={just.finished.passed ? '#17683a' : '#b3261e'} style={{ flex: 1, minWidth: 200, lineHeight: 22 }}>
            {just.finished.timeout ? 'Hết giờ, máy đã tự nộp bài. ' : ''}Lượt {just.no}: đúng {just.finished.right}/{just.finished.total} câu, {grade10(just.finished.percent)} điểm – {just.finished.passed ? 'em đã qua bài!' : `chưa qua (cần đúng từ ${just.finished.pass ?? pass} câu).`}
          </Txt>
        </View>
      ) : null}
      <Flash text={error ?? flash} />
      {active ? <InfoNote>Lượt đang làm dở: còn {fmtClock(active.left_s)}. Bấm “Tiếp tục lượt làm”, câu em đã chọn vẫn còn.</InfoNote> : null}
      {/* nút làm bài ở đầu trang như "Re-attempt quiz" của Moodle; hết tim thì là khung lấy lại tim */}
      {outOfHearts && hearts ? <NoHearts hearts={hearts} onLearn={toStep1} onShop={() => openSupport(nav)} /> : startBtn}
      {!active && left === 0 ? (
        <View style={{ gap: 10 }}>
          <View testID="quiz-no-attempts">
            <InfoNote>
              {passed ? `Em đã làm đủ ${allowed} lượt, điểm cao nhất được giữ lại.` : `Em đã làm hết ${allowed} lượt mà chưa qua bài.`} Muốn có thêm {allowed} lượt, em học lại ở Bước 1: xem lại video và trả lời lại các câu hỏi.
            </InfoNote>
          </View>
          <Btn title="Học lại ở Bước 1" icon={BookOpen} tone={passed ? 'giay' : 'son'} onPress={toStep1} testID="practice-to-relearn" style={{ alignSelf: 'flex-start' }} />
        </View>
      ) : null}
      <View style={{ gap: 6 }} testID="quiz-rules">
        <Txt size={15} testID="quiz-allowed">Số lần làm bài cho phép: <Txt f="bold" size={15}>{allowed}</Txt> <Txt size={14} color={c.muc2}>(không bắt buộc làm hết)</Txt></Txt>
        {attempts.length ? (
          <Txt size={15} testID="quiz-used">Số lần em đã làm: <Txt f="bold" size={15}>{used}/{allowed}</Txt>{attempts.some((a) => a.current === false) ? <Txt size={14} color={c.muc2}> (tính từ lần học lại gần nhất)</Txt> : null}</Txt>
        ) : null}
        <Txt size={15} testID="quiz-grading">Cách tính điểm: <Txt f="bold" size={15}>Lấy điểm cao nhất</Txt></Txt>
        <Txt size={14.5} color={c.muc2} style={{ lineHeight: 21 }}>
          {total} câu · {mins} phút mỗi lượt (đồng hồ chạy khi em bấm làm bài) · qua bài khi đúng từ {pass}/{total} câu{hints ? ` · Kho đồ có ${hints} món trợ giúp` : ''}
        </Txt>
      </View>
      {attempts.length ? (
        <View style={{ gap: 10 }}>
          <Txt f="heavy" size={18} color={c.logoInk} accessibilityRole="header">Tóm tắt các lượt em đã làm</Txt>
          <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, overflow: 'hidden' }} testID="quiz-attempts">
            <View style={{ flexDirection: 'row', backgroundColor: '#eef6fa' }}>
              <Txt f="bold" size={13} style={[cell, { width: 52, textAlign: 'center' }]}>Lượt</Txt>
              <Txt f="bold" size={13} style={[cell, { flex: 1 }]}>Trạng thái</Txt>
              {narrow ? null : <Txt f="bold" size={13} style={[cell, { width: 132, textAlign: 'center' }]}>Số câu đúng / {total}</Txt>}
              <Txt f="bold" size={13} style={[cell, { width: 78, textAlign: 'center' }]}>Điểm / 10</Txt>
              <Txt f="bold" size={13} style={[cell, { width: 80, textAlign: 'center' }]}>Xem lại</Txt>
            </View>
            {attempts.map((a) => {
              const top = a.no === bestNo;
              return (
                <View key={a.no} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#dde9ef', alignItems: 'center', backgroundColor: top ? '#dcefff' : '#ffffff', opacity: a.current === false ? 0.7 : 1 }} testID={`quiz-attempt-${a.no}`}>
                  <Txt f="bold" size={14} style={[cell, { width: 52, textAlign: 'center' }]}>{a.no}</Txt>
                  <View style={[cell, { flex: 1 }]}>
                    <Txt size={14}>{a.timeout ? 'Hết giờ, máy tự nộp' : 'Đã nộp'} · <Txt f="bold" size={14} color={a.passed ? '#17683a' : c.sonChu}>{a.passed ? 'Qua' : 'Chưa qua'}</Txt></Txt>
                    {a.finished_at ? <Txt size={12.5} color={c.muc2}>Nộp lúc {formatDateTime(a.finished_at)}{a.current === false ? ' · trước lần học lại' : ''}</Txt> : null}
                  </View>
                  {narrow ? null : <Txt size={14.5} style={[cell, { width: 132, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>{a.right}</Txt>}
                  <Txt f="bold" size={14.5} style={[cell, { width: 78, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>{grade10(a.percent)}</Txt>
                  <View style={{ width: 80, alignItems: 'center' }}>
                    {a.session_id ? (
                      <Pressable onPress={() => openPast(a.no)} accessibilityRole="link" accessibilityLabel={`Xem lại lượt ${a.no}`} testID={`quiz-attempt-review-${a.no}`}
                        style={({ pressed }) => ({ minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
                        <Txt f="bold" size={14} color={c.sonChu} style={{ textDecorationLine: 'underline' }}>Xem lại</Txt>
                      </Pressable>
                    ) : <Txt size={13} color={c.muc3}>—</Txt>}
                  </View>
                </View>
              );
            })}
          </View>
          {best !== null ? <Txt f="heavy" size={18} color={c.logoInk} testID="quiz-best">Điểm cao nhất: {grade10(best)} / 10.</Txt> : null}
        </View>
      ) : <Txt size={14.5} color={c.muc2}>Em chưa làm lượt nào.</Txt>}
      {passed ? <Btn title={completed || noBattle ? 'Sang bước 4: Xem kết quả' : 'Sang bước 3: Vào trận đánh'} icon={completed || noBattle ? Trophy : Swords} tone={left > 0 || active ? 'giay' : 'son'} onPress={toNext} testID="practice-to-next" style={{ alignSelf: 'flex-start' }} /> : null}
    </Board>
  );

  // ---- trang làm bài: mọi câu trên một trang (như ảnh trang làm bài Moodle người dùng gửi)
  const panel = (
    <QuizPanel items={items} drafts={drafts} leftMs={leftMs} limitS={run?.timer?.limit_s ?? null} saving={saving > 0} side={side} onGo={goQuestion} onFinish={() => setPage('summary')} />
  );
  const attempt = run ? (
    <View style={{ flexDirection: side ? 'row' : 'column', gap: 16, alignItems: side ? 'flex-start' : 'stretch' }} testID="quiz-attempt">
      {!side ? <Board gap={10}>{panel}</Board> : null}
      <View style={{ flex: side ? 1 : undefined }}>
        <Board gap={18}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* tiêu đề giữ trọn một dòng; màn hẹp thì hai nhãn xuống dòng dưới */}
            <Txt f="displayHeavy" size={20} color={c.logoInk} accessibilityRole="header" style={{ flexGrow: 1 }} testID="quiz-attempt-title">Làm bài · Lượt {attemptNo}</Txt>
            {hearts?.enabled ? <Chip text={`${hearts.current}/${hearts.max} tim`} icon={Heart} bg="#fde7ee" fg={HEART} /> : null}
            <Chip text={`Đã trả lời ${answeredN}/${items.length}`} icon={Target} bg={c.mocNhat} fg={c.mocChu} />
          </View>
          <Flash text={flash} />
          <Txt size={13.5} color={c.muc2} style={{ lineHeight: 20 }} testID="quiz-aid-tip">Trợ giúp ở mỗi câu xếp từ nhẹ tới mạnh: 1 gợi mở → 2 nghe lại → 3 loại trừ → 4 đặt sẵn một mốc. Hàng "Hỏi ý kiến" cho em nghe quân sĩ, Nhà thông thái, Rồng Con – ý kiến có thể sai. Em tự nghĩ trước rồi mới dùng.</Txt>
          {items.map((x, i) => (
            <QuestionBlock key={x.id} no={i + 1} item={x} draft={drafts[x.id] ?? null} disabled={busy || x.done} narrow={narrow} session={session}
              onDraft={(d) => saveDraft(x.id, d)}
              aid={x.done ? null : <StudyAidBar item={x} boosters={boosters.data} disabled={busy} stageCode={detail.data?.code ?? null} onUse={(code) => { void useAid(x, code); }} onActivateXp={() => { void activateXp(); }} />} />
          ))}
          <View style={{ alignItems: 'flex-end' }}>
            <Btn title="Kết thúc bài làm…" iconRight={ChevronRight} tone="son" onPress={() => setPage('summary')} testID="quiz-to-summary" />
          </View>
        </Board>
      </View>
      {side ? <View style={[PLATE, { padding: 16, borderRadius: 20, position: 'sticky' as never, top: 12 }]}>{panel}</View> : null}
    </View>
  ) : null;

  // ---- tóm tắt bài làm trước khi nộp (như "Summary of attempt" của Moodle)
  const summary = run ? (
    <Board testID="quiz-summary">
      <Txt f="displayHeavy" size={22} color={c.logoInk} accessibilityRole="header" testID="quiz-summary-title">Tóm tắt bài làm · Lượt {attemptNo}</Txt>
      {leftMs !== null && run.timer ? <QuizClock leftMs={leftMs} limitS={run.timer.limit_s} /> : null}
      {/* 13/12/2026 (người dùng: "canh cho nó đều đi gì mà còn trống nhiều vậy"): ba cột Câu | Câu hỏi | Trạng thái – không còn khoảng trống lớn bên phải */}
      <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, overflow: 'hidden' }} testID="quiz-summary-table">
        <View style={{ flexDirection: 'row', backgroundColor: '#eef6fa' }}>
          <Txt f="bold" size={13} style={[cell, { width: 60, textAlign: 'center' }]}>Câu</Txt>
          {narrow ? null : <Txt f="bold" size={13} style={[cell, { flex: 1 }]}>Câu hỏi</Txt>}
          <Txt f="bold" size={13} style={[cell, narrow ? { flex: 1 } : { width: 150 }]}>Trạng thái</Txt>
        </View>
        {items.map((x, i) => {
          const a = answeredDraft(drafts[x.id]);
          return (
            <Pressable key={x.id} onPress={() => goQuestion(i)} accessibilityRole="link" accessibilityLabel={`Câu ${i + 1}: ${a ? 'đã trả lời' : 'chưa trả lời'}. Bấm để mở câu này`} testID={`quiz-summary-${i + 1}`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 48, borderTopWidth: 1, borderTopColor: '#dde9ef', backgroundColor: pressed ? '#f4f8fa' : i % 2 ? '#fbfdfe' : '#ffffff' })}>
              <Txt f="bold" size={14.5} color={c.sonChu} style={[cell, { width: 60, textAlign: 'center', textDecorationLine: 'underline' }]}>{i + 1}</Txt>
              {narrow ? null : (
                <View style={[cell, { flex: 1, gap: 1 }]}>
                  <Txt f="bold" size={11} color={c.muc2} upper>{x.generated ? 'Điền từ còn thiếu' : x.kind_label}</Txt>
                  <Txt size={14} color={c.muc} numberOfLines={1}>{x.prompt}</Txt>
                </View>
              )}
              <View style={[cell, narrow ? { flex: 1 } : { width: 150 }, { flexDirection: 'row', alignItems: 'center', gap: 6 }]}>
                {a ? <Check size={16} color="#17683a" strokeWidth={3} /> : <X size={16} color={c.sonChu} strokeWidth={3} />}
                <Txt f="semibold" size={14} color={a ? '#17683a' : c.sonChu}>{a ? 'Đã trả lời' : 'Chưa trả lời'}</Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Flash text={flash} />
      {/* hai nút giữa trang xếp dọc như Moodle: quay lại sửa, hoặc nộp bài */}
      <View style={{ alignItems: 'center', gap: 12, marginTop: 4 }} testID="quiz-summary-actions">
        <Btn title="Quay lại bài làm" icon={ChevronLeft} tone="giay" onPress={() => setPage('attempt')} testID="quiz-back-attempt" style={{ alignSelf: 'center' }} />
        <Txt size={14} color={c.muc2} center style={{ lineHeight: 21, maxWidth: 560 }}>
          Em đã trả lời {answeredN}/{items.length} câu.{answeredN < items.length ? ' Câu chưa trả lời tính là sai khi nộp bài.' : ' Em xem lại rồi bấm nộp bài nhé.'}{run.timer ? ' Hết giờ thì máy tự nộp bài.' : ''}
        </Txt>
        <Btn title="Nộp bài và kết thúc" icon={Check} tone="son" disabled={busy} onPress={() => setConfirm(true)} testID="quiz-submit" style={{ alignSelf: 'center' }} />
      </View>
    </Board>
  ) : null;

  return (
    <SagaPage testID="saga-practice" max={(page === 'attempt' || reviewNo !== null) && side ? 1180 : 920}>
      <StageBar session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={2} detail={detail.data}
        note={`Quiz tổng · ${total} câu · ${mins} phút · tối đa ${allowed} lượt, lấy điểm cao nhất`} />
      {!detail.data && detail.loading ? <LoadState loading error={null} onRetry={detail.reload} />
        : reviewNo !== null ? (
          // trang "Xem lại" một lượt: trang riêng, chỉ có phần xem lại
          rv && rv.no === reviewNo && reviewAttempt ? (
            <QuizReview no={reviewNo} run={rv.run} finished={(rv.run.result ?? {}) as unknown as QuizFinished} finishedAt={reviewAttempt.finished_at} pass={pass} side={side} narrow={narrow} onDone={endReview} />
          ) : detail.data && !reviewAttempt ? (
            <Board testID="quiz-review-missing">
              <Txt size={15}>Không tìm thấy lượt {reviewNo} của bài quiz này.</Txt>
              <Btn title="Về trang bài quiz" icon={ListOrdered} tone="son" onPress={endReview} testID="quiz-review-done" style={{ alignSelf: 'flex-start' }} />
            </Board>
          ) : <LoadState loading={!error} error={error} onRetry={detail.reload} />
        )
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
          <Txt size={15} style={{ lineHeight: 22 }}>Nộp rồi thì em không sửa lượt này được nữa. Máy chấm cả bài ngay khi em nộp.</Txt>
          {answeredN < items.length ? <Txt f="semibold" size={15} color={c.sonChu}>Còn {items.length - answeredN} câu chưa trả lời, các câu này tính là sai.</Txt> : null}
        </View>
      </Sheet>
      {reviewNo === null ? <StepNav session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={2} detail={detail.data} /> : null}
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

type Tone = 'good' | 'mid' | 'weak' | 'none';
const toneOf = (score: number, total: number): Tone => (total <= 0 ? 'none' : score / total >= 0.8 ? 'good' : score / total >= 0.5 ? 'mid' : 'weak');
const TONE: Record<Tone, { bg: string; fg: string; line: string; icon: IconType | null; word: string }> = {
  good: { bg: '#e3f5e9', fg: '#17683a', line: '#7cc79a', icon: Check, word: 'tốt' },
  mid: { bg: '#fff4d3', fg: '#6b4a07', line: '#e2b54a', icon: Lightbulb, word: 'khá' },
  weak: { bg: '#fbe4df', fg: '#8a1b12', line: '#e59a8f', icon: X, word: 'cần ôn' },
  none: { bg: '#f2f5f7', fg: '#4d6155', line: '#cfdde4', icon: null, word: 'chưa có' },
};
/** Một ô của bản đồ đánh giá: con số + biểu tượng theo mức (không chỉ dựa vào màu) */
const EvidenceCell: React.FC<{ text: string; tone: Tone; label: string; sub?: string | null }> = ({ text, tone, label, sub }) => {
  const t = TONE[tone];
  const Icon = t.icon;
  return (
    <View accessible accessibilityLabel={`${label}: ${tone === 'none' ? 'chưa có' : `${text}, ${t.word}`}`}
      style={{ minWidth: 70, alignItems: 'center', justifyContent: 'center', gap: 1, paddingVertical: 5, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1.5, borderColor: t.line, backgroundColor: t.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {Icon ? <Icon size={13} color={t.fg} strokeWidth={3} /> : null}
        <Txt f="heavy" size={13.5} color={t.fg} style={{ fontVariant: ['tabular-nums'] }}>{tone === 'none' ? '—' : text}</Txt>
      </View>
      {sub && tone !== 'none' ? <Txt size={11} color={t.fg}>{sub}</Txt> : null}
    </View>
  );
};

/**
 * Bản đồ đánh giá của chặng (13/12/2026): mỗi hàng là một mục tiêu bài học, mỗi cột là một cách kiểm tra mục tiêu đó (câu hỏi trong video, Xếp diễn biến,
 * quiz tổng) và cột cuối là mức nắm gộp lại. Màn hẹp: mỗi mục tiêu một thẻ.
 */
const AssessMap: React.FC<{ objectives: NonNullable<StageSummary['objectives']>; narrow: boolean }> = ({ objectives, narrow }) => {
  const { c } = useTheme();
  const cells = (o: NonNullable<StageSummary['objectives']>[number]) => {
    const e = o.evidence;
    return [
      { key: 'video', label: 'Câu hỏi video', text: e?.video ? `${e.video.right}/${e.video.total}` : '', sub: e?.video?.later ? `+${e.video.later} nghe lại` : null,
        tone: e?.video ? toneOf(e.video.right + e.video.later * 0.5, e.video.total) : 'none' as Tone },
      { key: 'timeline', label: 'Xếp diễn biến', text: e?.timeline ? `${e.timeline.percent}%` : '', sub: e?.timeline ? `sai ${e.timeline.mistakes} lần` : null,
        tone: e?.timeline ? toneOf(e.timeline.percent, 100) : 'none' as Tone },
      { key: 'quiz', label: 'Quiz tổng', text: e?.quiz ? `${e.quiz.right}/${e.quiz.total}` : '', sub: e?.quiz?.half ? `+${e.quiz.half} đúng một phần` : null,
        tone: e?.quiz ? toneOf(e.quiz.right + e.quiz.half * 0.5, e.quiz.total) : 'none' as Tone },
    ];
  };
  if (narrow) {
    return (
      <View style={{ gap: 10 }} testID="assess-map">
        {objectives.map((o, i) => (
          <View key={o.id} style={{ gap: 8, padding: 10, borderRadius: 12, borderWidth: 1.5, borderColor: '#cfe5ef', backgroundColor: '#f9fcfd' }} testID={`assess-row-${o.id}`}>
            <Txt f="semibold" size={14} style={{ lineHeight: 20 }}><Txt f="heavy" size={14} color={c.logoInk}>Mục tiêu {i + 1}. </Txt>{o.text}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {cells(o).map((x) => (
                <View key={x.key} style={{ gap: 3, alignItems: 'center' }}>
                  <Txt size={11.5} color={c.muc2}>{x.label}</Txt>
                  <EvidenceCell text={x.text} tone={x.tone} label={x.label} sub={x.sub} />
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MasteryTag m={masteryOf(o.percent)} />
              {o.percent !== null ? <Txt f="heavy" size={14} color={c.logoInk}>{o.percent}%</Txt> : null}
            </View>
          </View>
        ))}
      </View>
    );
  }
  const head = (t: string, w?: number) => <Txt f="bold" size={12.5} color={c.muc2} center={Boolean(w)} style={{ width: w, flex: w ? undefined : 1, paddingHorizontal: 6 }}>{t}</Txt>;
  return (
    <View style={{ borderWidth: 1.5, borderColor: '#cfe5ef', borderRadius: 12, overflow: 'hidden' }} testID="assess-map" accessibilityRole="summary">
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#eef6fa', paddingVertical: 8 }}>
        {head('Mục tiêu bài học')}{head('Câu hỏi video', 96)}{head('Xếp diễn biến', 96)}{head('Quiz tổng', 96)}{head('Mức nắm', 132)}
      </View>
      {objectives.map((o, i) => (
        <View key={o.id} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#dde9ef', paddingVertical: 8 }} testID={`assess-row-${o.id}`}>
          <Txt size={13.5} style={{ flex: 1, paddingHorizontal: 8, lineHeight: 19 }}><Txt f="heavy" size={13.5} color={c.logoInk}>{i + 1}. </Txt>{o.text}</Txt>
          {cells(o).map((x) => <View key={x.key} style={{ width: 96, alignItems: 'center' }}><EvidenceCell text={x.text} tone={x.tone} label={x.label} sub={x.sub} /></View>)}
          <View style={{ width: 132, alignItems: 'center', gap: 3 }}>
            <MasteryTag m={masteryOf(o.percent)} />
            {o.percent !== null ? <Txt f="heavy" size={13.5} color={c.logoInk}>{o.percent}%</Txt> : null}
          </View>
        </View>
      ))}
    </View>
  );
};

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
  // đọc lại thẻ kiến thức ngay trên trang kết quả (13/12/2026: ô thẻ của bước 2 đã bỏ, "Bộ thẻ" là thẻ nhân vật): bấm tên thẻ thì mở thẻ
  const [reading, setReading] = useState<string | null>(null);
  const [cards, setCards] = useState<LessonCard[] | null>(null);
  const [cardError, setCardError] = useState<string | null>(null);
  const loadingCards = useRef(false);
  const readCard = (title: string): void => {
    setReading(title);
    if (cards || loadingCards.current) return;
    loadingCards.current = true; setCardError(null);
    saga.lesson(session.token, stageId).then((v) => setCards(v.cards)).catch((e) => {
      if ((e as { status?: number }).status === 401) session.expired();
      setCardError(errorMessage(e));
    }).finally(() => { loadingCards.current = false; });
  };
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
  // 13/12/2026 (người dùng: "back qua bước 1 … rồi back về lại là trang kết quả chứ không phải ra lộ trình học"): mở bước bằng mục lịch sử mới
  const go = (v: 'lenh' | 'hoc' | 'luyen' | 'tran'): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: v === 'hoc' ? 'luyen' : v }, 'push');
  const ask = (q: string): void => { queueTutorQuestion(q); nav.go('hoi'); };

  // bảng cách tính điểm: mỗi phần một dòng, có phép tính và điểm tối đa. 13/12/2026 (người dùng: "tính có sự nhầm lẫn. Tất là nhân chia trước rồi mới
  // cộng trừ sau"): ghi đủ từng bước – làm phép nhân trước, được bao nhiêu rồi mới cộng / trừ – để em tự tính lại ra đúng số điểm
  const vFirst = parts?.video?.first_right ?? 0, vLater = parts?.video ? parts.video.right - parts.video.first_right : 0;
  const tlN = parts?.timeline?.total ?? 0, tlMiss = parts?.timeline?.mistakes ?? 0;
  const qRight = parts?.quiz?.right ?? 0, qHalf = parts?.quiz?.items.filter((i) => i.half).length ?? 0, qBonus = Math.max(0, parts?.quiz?.bonus ?? 0);
  // quiz tổng: nhân trước (câu đúng × 100, câu đúng một phần × 50), cộng sau – thưởng nộp sớm cũng nằm trong phép cộng để khớp với dòng tổng điểm
  const qTerms = [
    { say: `${qRight} câu đúng × 100`, value: qRight * 100 },
    ...(qHalf ? [{ say: `${qHalf} câu đúng một phần × 50`, value: qHalf * 50 }] : []),
    ...(qBonus ? [{ say: `${num(qBonus)} điểm thưởng nộp sớm`, value: qBonus }] : []),
  ];
  const qSub = `${qTerms.map((t) => t.say).join(' + ')} = ${qTerms.length > 1 ? `${qTerms.map((t) => num(t.value)).join(' + ')} = ` : ''}${num(qTerms.reduce((n, t) => n + t.value, 0))}`;
  const rows = !parts || !score ? [] : [
    ...(parts.video ? [{
      key: 'video', name: 'Câu hỏi trong video',
      sub: `${vFirst} câu đúng ngay × 100 + ${vLater} câu đúng sau khi nghe lại × 50 = ${num(vFirst * 100)} + ${num(vLater * 50)} = ${num(vFirst * 100 + vLater * 50)}`,
      points: score.video, max: parts.video.total * 100,
    }] : []),
    ...(parts.timeline ? [{
      key: 'timeline', name: 'Xếp diễn biến',
      sub: `${tlN} sự kiện × 100 − ${tlMiss} lần sai × 20 = ${num(tlN * 100)} − ${num(tlMiss * 20)} = ${num(Math.max(tlN * 20, tlN * 100 - tlMiss * 20))}`,
      points: score.timeline, max: parts.timeline.total * 100,
    }] : []),
    ...(parts.quiz ? [{
      // thưởng nộp sớm ghi riêng ở cột điểm: điểm câu đúng không vượt điểm tối đa, biểu đồ không quá 100%
      key: 'quiz', name: 'Quiz tổng (lượt cao nhất)', sub: qSub,
      points: score.quiz, max: parts.quiz.total * 100, bonus: parts.quiz.bonus,
    }] : []),
    ...(parts.battle ? [{ key: 'battle', name: `Trận đánh: ${parts.battle.title}`, sub: `Điểm trận cao nhất · ${parts.battle.stars}/3 sao`, points: score.battle, max: null as number | null }] : []),
  ];
  const bonusOf = (x: { bonus?: number }): number => Math.max(0, x.bonus ?? 0);
  const objectives = sum?.objectives ?? [];
  const learned = objectives.filter((o) => masteryOf(o.percent) === 'good');
  const graded = objectives.filter((o) => o.percent !== null);
  // biểu đồ mạng nhện của chặng (13/12/2026, thay biểu đồ thanh theo ảnh mẫu của người dùng): mỗi đỉnh là một phần của chặng, tính phần trăm điểm em đạt
  const pct = (a: number, b: number): number => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
  const radar = !parts || !score ? [] : [
    ...(parts.video ? [{ key: 'video', label: 'Câu hỏi', sub: 'trong video', value: pct(score.video, parts.video.total * 100) }] : []),
    ...(parts.timeline ? [{ key: 'timeline', label: 'Xếp', sub: 'diễn biến', value: pct(score.timeline, parts.timeline.total * 100) }] : []),
    ...(parts.quiz ? [{ key: 'quiz', label: 'Quiz tổng', sub: 'cao nhất', value: Math.round(parts.quiz.percent) }] : []),
    ...(parts.battle ? [{ key: 'battle', label: 'Trận đánh', sub: `${parts.battle.stars}/3 sao`, value: pct(parts.battle.stars, 3) }] : []),
    ...(graded.length ? [{ key: 'goal', label: 'Mục tiêu', sub: 'đã nắm', value: Math.round(graded.reduce((n, o) => n + (o.percent ?? 0), 0) / graded.length) }] : []),
  ];
  const preRows = pre ? ([1, 2, 3] as const).map((n) => ({ n, before: pre.byCampaign[n]?.percent ?? null, after: byCampaign ? byCampaign[n] ?? null : null })) : [];

  return (
    <SagaPage testID="saga-summary" max={860}>
      <StageBar session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={4} />
      {!sum || !r ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <>
          {/* 13/12/2026 (người dùng: "đổi lại này đi quá tối tăm"): băng kết quả sáng theo nền trời – trời nhạt trên, kem ánh vàng dưới, viền vàng, chữ đỏ son */}
          <View testID="summary-banner" style={[{ borderRadius: 18, overflow: 'hidden', borderWidth: 3, borderColor: '#e2b54a', paddingVertical: 18, paddingHorizontal: 16, alignItems: 'center', gap: 8, backgroundColor: '#fffaf0' },
            Platform.OS === 'web' ? ({ backgroundImage: 'linear-gradient(180deg, #d8eefa 0%, #fffaf0 50%, #ffefc2 100%)' } as object) : null]}>
            <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#ffffff', borderWidth: 3, borderColor: '#e2b54a', alignItems: 'center', justifyContent: 'center' }}>
              <Trophy size={26} color="#b3261e" strokeWidth={2.4} />
            </View>
            <Txt f="displayHeavy" size={26} color="#8a1b12" center accessibilityRole="header" style={{ lineHeight: 34 }}>{verdict}</Txt>
            <StarRow n={r.stars} size={34} />
            <Txt f="displayHeavy" size={30} color="#b3261e" testID="summary-total">{num(r.total_points)} điểm</Txt>
            <Txt f="semibold" size={13.5} color="#5a4a2a" center style={{ lineHeight: 19 }}>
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
              <View style={{ flex: 1, gap: 2 }}>
                <Txt f="bold" size={15.5}>Tổng điểm của chặng</Txt>
                <Txt size={12.5} color={c.muc2} style={{ lineHeight: 18 }} testID="summary-total-sum">{rows.map((x) => num(x.points)).join(' + ')} = {num(r.total_points)}</Txt>
              </View>
              <Txt f="displayHeavy" size={20} color={c.logoInk}>{num(r.total_points)}</Txt>
            </View>
            {parts?.quiz ? (
              <Txt size={13} color={c.muc2} style={{ lineHeight: 19 }} testID="summary-percent-rule">
                Phần trăm quiz tổng = số câu đúng ÷ số câu × 100. Lượt tốt nhất của em: {parts.quiz.right}/{parts.quiz.total} câu = {parts.quiz.percent}% ({parts.quiz.tries} lượt đã làm, qua bài khi đúng từ {parts.quiz.pass} câu).
              </Txt>
            ) : null}
          </Section>

          {/* 2. Biểu đồ mạng nhện (13/12/2026, người dùng: "thay biểu đồ này thành biểu đồ ảnh 13") */}
          <Section title="Biểu đồ năng lực của chặng" icon={Target} testID="summary-chart-parts"
            note="Mỗi đỉnh là một phần của chặng: phần trăm điểm em đạt. Hình càng rộng là em càng chắc; vòng nét đứt là mức tốt 80%.">
            {radar.length >= 3 ? (
              <View testID="summary-radar" style={{ width: '100%' }}>
                <SpiderChart beforeValues={radar.map((x) => x.value)} axes={radar} targetPct={80} beforeLabel="Kết quả chặng này" size={Math.min(400, width - 64)} />
              </View>
            ) : radar.map((x) => <MeterRow key={x.key} name={`${x.label} ${x.sub}`} pct={x.value} figure={`${x.value}%`} narrow={narrow} testID={`chart-part-${x.key}`} />)}
          </Section>

          {/* 3. Em học được gì – bản đồ đánh giá (13/12/2026, người dùng: "quá la man chưa nêu trọng tâm là đã học được gì … đưa ra bản đồ đánh giá") */}
          <Section title="Em học được gì" icon={BookOpen} testID="summary-learned"
            note="Bản đồ đánh giá: mỗi mục tiêu của chặng được kiểm tra bằng câu hỏi trong video, xếp diễn biến và quiz tổng.">
            <Txt f="heavy" size={16.5} color={learned.length === objectives.length && objectives.length ? '#17683a' : c.logoInk} testID="summary-learned-head">
              {graded.length ? `Em đã nắm chắc ${learned.length}/${objectives.length} mục tiêu của chặng.` : 'Em làm quiz tổng để có đủ bằng chứng đánh giá nhé.'}
            </Txt>
            <AssessMap objectives={objectives} narrow={narrow} />
            <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: '#e3eef4', paddingTop: 10 }} testID="summary-takeaways">
              {objectives.map((o) => {
                const m = masteryOf(o.percent);
                const good = m === 'good';
                return (
                  <View key={o.id} style={{ flexDirection: 'row', gap: 8 }}>
                    {good ? <Check size={17} color="#17683a" strokeWidth={3} style={{ marginTop: 2 }} /> : <RotateCcw size={16} color={m === 'none' ? c.muc2 : '#8a1b12'} strokeWidth={2.6} style={{ marginTop: 3 }} />}
                    <View style={{ flex: 1, gap: 6 }}>
                      <Txt size={14.5} style={{ lineHeight: 21 }}>
                        <Txt f="bold" size={14.5} color={good ? '#17683a' : m === 'none' ? c.muc2 : '#8a1b12'}>{good ? 'Em đã biết: ' : m === 'none' ? 'Chưa đánh giá: ' : 'Cần ôn: '}</Txt>
                        {o.text.replace(/[.。]\s*$/, '')}.{!good && o.cards?.length ? ' Bấm tên thẻ để đọc lại.' : ''}
                      </Txt>
                      {o.cards?.length ? (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                          {o.cards.map((t) => <CardChip key={t} title={t} strong={!good} onPress={() => readCard(t)} />)}
                        </View>
                      ) : null}
                    </View>
                  </View>
                );
              })}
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

          {/* 13/12/2026 (người dùng: "về bản đồ 2 lần quá xấu … xóa hết 1 cái đi"): "Về bản đồ" chỉ còn ở thanh Bước trước / Bước sau cuối trang */}
          {sum.next ? <Btn title={`Chặng tiếp: ${sum.next.title}`} icon={Play} tone="son" full onPress={() => nav.back('chien-dich', { c: sum.next!.campaign_no, s: sum.next!.id, v: null })} testID="summary-next" /> : null}
        </>
      )}
      <StepNav session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={4} />
      {reward && sum ? <RewardSheet completion={reward} title={sum.stage.title} onClose={() => { setSeenReward(true); nav.setReward(null); nav.refresh(); }} /> : null}
      <CardSheet title={reading} card={cards?.find((x) => x.title === reading) ?? null} error={cardError} campaignNo={campaignNo} onClose={() => setReading(null)} />
    </SagaPage>
  );
};

/** Tên một thẻ kiến thức ở mục "Em học được gì": bấm để đọc lại thẻ (nút cao 44 px) */
const CardChip: React.FC<{ title: string; strong: boolean; onPress: () => void }> = ({ title, strong, onPress }) => {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Đọc lại thẻ ${title}`} testID={`summary-card-${title}`}
      style={({ pressed }) => ({ minHeight: 44, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5,
        borderColor: strong ? '#e2b54a' : '#cfe3ec', backgroundColor: pressed ? '#fff1cc' : strong ? '#fffaf0' : '#ffffff' })}>
      <BookOpen size={16} color={strong ? '#8a5a00' : c.muc2} />
      <Txt f="bold" size={14} color={c.logoInk} style={{ flexShrink: 1 }}>{title}</Txt>
      <ChevronRight size={15} color={c.muc2} />
    </Pressable>
  );
};

/** Đọc lại một thẻ kiến thức: tranh của thẻ, lời thẻ và các ý chính (13/12/2026) */
const CardSheet: React.FC<{ title: string | null; card: LessonCard | null; error: string | null; campaignNo: number; onClose: () => void }> = ({ title, card, error, campaignNo, onClose }) => {
  const { c } = useTheme();
  const art = card ? storyArt({ art: card.pic ?? null }, campaignNo) : null;
  return (
    <Sheet open={title !== null} onClose={onClose} title={card?.title ?? title ?? ''} subtitle={card ? `Thẻ kiến thức · ${card.kind_label}` : 'Thẻ kiến thức'}
      footer={<Btn title="Đóng thẻ" icon={Check} tone="giay" full onPress={onClose} testID="summary-card-close" />}>
      {card && art ? (
        <View style={{ gap: 12 }} testID="summary-card-reader">
          <View style={{ height: 190, borderRadius: 14, overflow: 'hidden', backgroundColor: '#dceef5' }}>
            <Image source={art.src} accessibilityIgnoresInvertColors resizeMode={art.fit === 'scene' ? 'cover' : 'contain'} style={{ width: '100%', height: '100%' }} />
          </View>
          <Txt f="serif" size={17} color={c.logoInk} style={{ lineHeight: 27 }}>{card.body}</Txt>
          <CastChips text={`${card.title}. ${card.body}`} size={34} max={4} campaignNo={campaignNo} testID="summary-card-cast" />
          {card.facts.length ? (
            <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: '#e3eef4', paddingTop: 10 }}>
              {card.facts.map((f) => (
                <View key={f.label} style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Txt f="bold" size={14.5} color={c.muc2}>{f.label}:</Txt>
                  <Txt f="bold" size={14.5} color={c.logoInk} style={{ flexShrink: 1 }}>{f.value}</Txt>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : error ? <Txt size={14.5} color={c.son} testID="summary-card-error">{error}</Txt> : (
        <View style={{ paddingVertical: 24, alignItems: 'center' }}><ActivityIndicator color={CHART.after} accessibilityLabel="Đang mở thẻ" /></View>
      )}
    </Sheet>
  );
};
