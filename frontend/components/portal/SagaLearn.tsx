/**
 * Hành trình Đông A – các bước học chính trong mỗi chặng (tên bước đổi ngày 04/12/2026 cho học sinh THCS dễ hiểu):
 *   - Bước 2/5 · Học thẻ kiến thức: SagaSeal.tsx, rồi bài quiz tổng (QuizScreen, 09/12/2026, người dùng: "khi xem video xong sẽ làm 1 bài quiz tổng ... thời hạn 15p
 *     ... dùng được quyền gợi ý khi câu cá"): mọi câu của chặng (trắc nghiệm, ghép cặp, xếp thứ tự, chọn trên bản đồ, chiến thuật) xen câu điền của thẻ, một đồng hồ
 *     15 phút cho cả bài (máy chủ giữ giờ), mỗi câu trả lời một lần, đúng từ 6 câu là qua; dùng túi gợi ý câu được ở bước 1 trước, rồi tới vật phẩm trong kho
 *     (Đồng Hồ Cát +1 phút). Tim (07/12/2026): sai một câu mất một tim; hết tim vẫn làm xong bài đang làm, muốn làm bài mới thì học lại thẻ hoặc mua "Hồi đầy tim".
 *   - Bước 3/5 · Xếp diễn biến: SagaTimeline.tsx. (Phần "Trả lời câu hỏi" 10 giây mỗi câu đã bỏ; Thách đấu – SagaExtras.tsx – vẫn dùng useTimedRun và TimedQuestion.)
 *   - Bước 5/5 · Xem kết quả (SummaryScreen): sao, tổng điểm, điểm từng bước và phần thưởng. Người dùng yêu cầu bỏ mọi phần giải thích dài.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Pressable, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import {
  ArrowDown, ArrowUp, BookOpen, Check, ChevronRight, Coins, Heart, Lightbulb, ListOrdered, Map as MapIcon, Play, RotateCcw, Sparkles, Swords, Target, Timer, Trophy, X,
} from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import {
  Board, Flash, LoadState, Medal, OptionButton, Portrait, RARITY, SagaHeader, SagaPage, SourceLine, StarRow, mapSize, mapSource, mapSpotPos, num, reveal, useFlash, useKeys, useLoad, type OptionMark, type SagaNav,
} from '@/components/portal/SagaKit';
import { HEART } from '@/components/portal/StudentDesign';
import { SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { openSupport } from '@/components/portal/StudentQuestsShop';
import { StageSteps } from '@/components/portal/SagaSteps';
import { Btn, Card, Chip, InfoNote, Inset, Sheet, Txt } from '@/components/ui';
import { useReduceMotion, useShake } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { play } from '@/lib/saga-sound';
import type {
  ActResult, AnswerOutcome, Choice, Completion, FishCode, PracticeItem, QuizFinished, QuizSession, SagaHome, SagaMapInfo, StageDetail, StageSummary, StudyBoosterCode, StudyBoostersView, TimedSession,
} from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };
const backToStage = (nav: SagaNav, campaignNo: number, stageId: number) => ({ label: 'Thông tin chặng', hint: 'Về bảng thông tin chặng', onPress: () => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null }) });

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

/**
 * Bước 2/5 · bài quiz tổng (09/12/2026). Máy chủ giữ đồng hồ 15 phút của cả bài và chấm từng câu; trình duyệt chỉ hiện câu đang làm,
 * lời giải sau khi trả lời và báo hết giờ khi đồng hồ về 0 (máy chủ tự kết thúc bài nếu quá giờ, kể cả khi trang đã đóng).
 */
export const QuizScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const boosters = useLoad<StudyBoostersView>(session, (t) => saga.boosters(t), [stageId]);
  const [round, setRound] = useState({ n: 0, restart: false });
  const [run, setRun] = useState<QuizSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<AnswerOutcome | null>(null);
  const [step, setStep] = useState<AnswerOutcome | null>(null);
  const [shown, setShown] = useState<PracticeItem | null>(null);
  const [finished, setFinished] = useState<QuizFinished | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [completed, setCompleted] = useState(false);
  const [stepsTick, setStepsTick] = useState(0);
  const lock = useRef(false);
  const expired = useRef(session.expired);
  expired.current = session.expired;
  const { patchHud } = nav;

  useEffect(() => {
    let live = true;
    setRun(null); setError(null); setOutcome(null); setStep(null); setShown(null); setFinished(null); setOver(false); setUntil(null);
    saga.startPractice(session.token, stageId, round.restart).then((v) => {
      if (!live) return;
      setRun(v);
      if (v.timer) setUntil(Date.now() + v.timer.left_ms);
    }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e));
    });
    return () => { live = false; };
  }, [session.token, stageId, round]);
  useEffect(() => { if (run?.hearts) patchHud({ hearts: run.hearts }); }, [run?.hearts, patchHud]); // tim trên thanh đầu đổi theo ngay
  useEffect(() => {
    if (!until || finished) return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [until, finished]);
  const leftMs = until ? Math.max(0, until - now) : null;
  const scroller = useShowFeedback(outcome);
  const still = useReduceMotion();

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
        setStepsTick((n) => n + 1);
        detail.reload();
      }
      if (res.completion) { setCompleted(true); if (res.completion.first) nav.setReward({ stageId, completion: res.completion }); }
      return res;
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401) expired.current();
      else if (status === 409) setRound((r) => ({ n: r.n + 1, restart: false })); // bài đã đổi ở thẻ khác: tải lại trạng thái chuẩn
      setFlash(errorMessage(e));
      return null;
    } finally { lock.current = false; setBusy(false); }
  };

  const item = run && run.index < run.items.length ? run.items[run.index] : null;
  const answer = async (a: Record<string, unknown>): Promise<void> => {
    if (!item || outcome) return;
    const res = await send({ type: 'answer', item_id: item.id, answer: a });
    if (!res) return;
    const o = res.outcome;
    if (o.detail?.shield_saved) { play('step'); setFlash('Khiên đã đỡ giúp em một lần sai, em chọn lại nhé!'); return; }
    if (!o.done && o.detail?.left) { setStep(o); return; } // ghép cặp: mới lật xong một cặp
    if (!o.item_id) { setOver(true); return; } // hết giờ ngay lúc gửi: máy chủ đã kết thúc bài
    setShown(item); setOutcome(o); setStep(null);
    if (item.kind !== 'pairs') play(o.correct ? 'right' : 'wrong');
  };
  const next = (): void => {
    setOutcome(null); setShown(null);
    if (finished) { setOver(true); play(finished.passed ? 'win' : 'lose'); }
  };
  // hết giờ: báo máy chủ; máy chủ chấm phần còn lại là chưa làm
  useEffect(() => {
    if (leftMs !== 0 || !run || finished || busy || outcome) return;
    void send({ type: 'timeout' }).then((res) => { if (res?.finished) { setOver(true); play('lose'); } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftMs === 0, run?.session_id, finished, busy, outcome]);

  const useAid = async (code: 'goi-y-50-50' | StudyBoosterCode): Promise<void> => {
    if (!run || !item || outcome) return;
    const have = ((run.bag as Record<string, number | undefined>)[code] ?? 0) + (code === 'goi-y-50-50' ? (boosters.data?.hints_50_50 ?? 0) : (boosters.data?.items.find((x) => x.code === code)?.qty ?? 0));
    if (have <= 0) { setFlash('Em chưa có món này. Câu thêm ở bước 1 hoặc mua ở Cửa hàng nhé!'); return; }
    const res = await send({ type: 'booster', item_id: item.id, booster: code });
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
  const toTimeline = (): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'dien-bien' }, 'replace');
  const total = run?.total ?? detail.data?.quiz?.total ?? 10;
  const pass = run?.pass ?? detail.data?.quiz?.pass ?? 6;
  const current = shown ?? item;
  // bấm "Câu tiếp" ở lời giải cuối trang: điện thoại đang đứng dưới thấp, câu mới khuất phía trên – cuộn lên cho thấy đồng hồ và câu hỏi
  const shownKey = current && !outcome ? `${current.id}:${current.kind}` : null;
  useEffect(() => {
    if (!shownKey) return undefined;
    const t = setTimeout(() => { if (!reveal('quiz-clock', 'top', still)) reveal(`practice-item-${shownKey.split(':')[1]}`, 'top', still); }, 60);
    return () => clearTimeout(t);
  }, [shownKey, still]);
  return (
    <SagaPage testID="saga-practice" max={920} scrollRef={scroller}>
      <SagaHeader title={run?.stage ? run.stage.title : 'Bài quiz tổng'} subtitle={`Bước 2/5 · Quiz tổng · ${total} câu · ${Math.round((detail.data?.quiz?.limit_s ?? 900) / 60)} phút · đúng từ ${pass} câu là qua`} back={backToStage(nav, campaignNo, stageId)} />
      <StageSteps session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={2} detail={detail.data} reload={stepsTick} />
      {!run ? (error && hearts?.enabled && hearts.current <= 0
        ? <NoHearts hearts={hearts} onLearn={toLesson} onShop={() => openSupport(nav)} />
        : <LoadState loading={!error} error={error} onRetry={() => setRound((r) => ({ n: r.n + 1, restart: false }))} />) : over && finished ? (
        <Card flat pad={20} style={{ borderRadius: 14, alignItems: 'center', gap: 10 }} testID="practice-result">
          <Txt f="displayHeavy" size={26} color={finished.passed ? c.mocChu : c.sonChu} center accessibilityRole="header">
            {finished.passed ? 'Giỏi lắm! Em đã qua bài quiz tổng.' : finished.timeout ? 'Hết giờ rồi! Em làm lại nhé.' : 'Chưa đủ câu đúng, em làm lại nhé.'}
          </Txt>
          <StarRow n={finished.stars} size={30} />
          <Txt f="displayHeavy" size={38} color={c.logoInk}>{num(finished.points ?? 0)} điểm</Txt>
          <Txt size={14} color={c.muc2} center>Đúng {finished.right}/{finished.total} câu{finished.passed ? '' : ` · cần đúng từ ${finished.pass} câu`}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {finished.bonus ? <Chip text={`+${finished.bonus} điểm vì nộp sớm`} icon={Timer} bg={c.vangNhat} fg={c.vangChu} /> : null}
            {finished.xp ? <Chip text={`+${finished.xp} điểm kinh nghiệm`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} /> : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 6 }}>
            {finished.passed
              ? completed
                ? <Btn title="Xem kết quả" icon={Trophy} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tong-ket' }, 'replace')} testID="practice-to-summary" />
                : <Btn title="Sang bước 3: Xếp diễn biến" icon={ListOrdered} tone="son" onPress={toTimeline} testID="practice-to-timeline" />
              : <Btn title="Học lại thẻ" icon={BookOpen} tone="son" onPress={toLesson} testID="practice-to-lesson" />}
            <Btn title="Làm lại" icon={RotateCcw} tone="giay" onPress={() => { setCompleted(false); setRound((r) => ({ n: r.n + 1, restart: true })); }} testID="practice-retry" />
          </View>
        </Card>
      ) : (
        <Board>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }} accessible accessibilityLabel={`Câu ${Math.min(run.index + 1, total)} trên ${total}, đã đúng ${run.right} câu`} testID="quiz-progress">
            <Txt f="bold" size={14} color={c.logoInk}>Câu {Math.min(run.index + (outcome ? 0 : 1), total)}/{total}</Txt>
            {run.items.map((x, i) => (
              <View key={x.id} style={{ width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderWidth: i === run.index && !outcome ? 2 : 0, borderColor: c.son,
                backgroundColor: x.done ? (x.score !== null && x.score >= 1 ? '#1f8a4c' : x.timeout ? '#a8b8c0' : c.son) : '#dceef5' }}>
                {x.done && x.score !== null && x.score >= 1 ? <Check size={11} color="#ffffff" strokeWidth={3} /> : x.done && !x.timeout ? <X size={11} color="#ffffff" strokeWidth={3} /> : null}
              </View>
            ))}
            <View style={{ flex: 1 }} />
            {hearts?.enabled ? <Chip text={`${hearts.current}/${hearts.max} tim`} icon={Heart} bg="#fde7ee" fg={HEART} /> : null}
            <Chip text={`Đúng ${run.right}/${pass}`} icon={Target} bg={c.mocNhat} fg={c.mocChu} />
            <Chip text={`${num(run.points)} điểm`} icon={Sparkles} bg={c.vangNhat} fg={c.vangChu} />
          </View>
          {leftMs !== null && run.timer ? <QuizClock leftMs={leftMs} limitS={run.timer.limit_s} /> : null}
          {current ? (
            <>
              <Card flat pad={16} style={{ borderRadius: 14, backgroundColor: '#1f3328', borderColor: '#1f4a26', gap: 4 }} testID={`practice-item-${current.kind}`}>
                <Txt f="bold" size={11.5} color="#f2c66d" upper>{current.generated ? 'Điền từ còn thiếu' : current.kind_label}</Txt>
                <Txt f="bold" size={18} color="#ffffff" accessibilityRole="header" style={{ lineHeight: 26 }}>{current.prompt}</Txt>
              </Card>
              {outcome || !item ? null : <StudyAidBar item={item} boosters={boosters.data} bag={run.bag} disabled={busy} onUse={(code) => { void useAid(code); }} onActivateXp={() => { void activateXp(); }} />}
              <ItemBody session={session} item={current} outcome={outcome} step={step} busy={busy || Boolean(outcome)} onAnswer={(a) => { void answer(a); }} />
              <Flash text={flash} />
              {outcome ? (
                <>
                  {outcome.score < 1 && hearts?.enabled ? <Chip text={hearts.current ? `Mất 1 tim, em còn ${hearts.current} tim` : 'Em hết tim, vẫn làm xong bài này được'} icon={Heart} bg="#fde7ee" fg={HEART} style={{ alignSelf: 'flex-start' }} /> : null}
                  <Feedback outcome={outcome} kind={(shown ?? current).kind} onNext={next} nextLabel={finished ? 'Xem kết quả' : 'Câu tiếp'} />
                </>
              ) : null}
            </>
          ) : <LoadState loading error={null} onRetry={() => undefined} />}
        </Board>
      )}
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- Bước 5/5 · Xem kết quả và phần thưởng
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

export const SummaryScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const data = useLoad<StageSummary>(session, (t) => saga.summary(t, stageId), [stageId]);
  const sum = data.data;
  const reward = nav.reward?.stageId === stageId ? nav.reward.completion : null;
  const r = sum?.result ?? null;
  const verdict = !sum || !r ? '' : `${r.stars >= 3 ? 'Toàn thắng' : r.stars === 2 ? 'Đại thắng' : 'Hoàn thành'} ${sum.stage.title}!`;
  return (
    <SagaPage testID="saga-summary" max={760}>
      <StageSteps session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={5} />
      {!sum || !r ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <>
          <View testID="summary-banner" style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#8a1b12', paddingVertical: 22, paddingHorizontal: 16, alignItems: 'center', gap: 8 }}>
            <Txt f="displayHeavy" size={26} color="#ffffff" center accessibilityRole="header" style={{ lineHeight: 34 }}>{verdict}</Txt>
            <StarRow n={r.stars} size={34} />
            <Txt f="semibold" size={14} color="#fbe4df" center>{sum.stage.place} · {sum.stage.date_label}</Txt>
          </View>

          <Card flat pad={16} style={{ borderRadius: 16, gap: 10, backgroundColor: '#eef8fc', borderColor: '#cfe5ef' }} testID="summary-points">
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <Txt f="bold" size={15} color={c.muc2}>Tổng điểm của chặng</Txt>
              <Txt f="displayHeavy" size={34} color={c.logoInk}>{num(r.total_points)}</Txt>
            </View>
            {[
              { label: 'Quiz tổng', value: `${r.knowledge_percent}%`, hint: `${r.practice_tries} lượt` },
              ...(r.timeline ? [{ label: 'Xếp diễn biến', value: `${r.timeline.best}%`, hint: `${r.timeline.tries} lượt` }] : []),
              ...(r.battle ? [{ label: r.battle.title, value: `${num(r.battle.score)} điểm`, hint: `${r.battle.stars} sao · ${r.battle.tries} lượt` }] : []),
            ].map((x) => (
              <View key={x.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderColor: '#cfe5ef', paddingTop: 10 }}>
                <Txt f="semibold" size={15} color={c.muc} style={{ flex: 1 }}>{x.label}</Txt>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt f="displayHeavy" size={19} color={c.logoInk}>{x.value}</Txt>
                  <Txt size={13} color={c.muc2}>{x.hint}</Txt>
                </View>
              </View>
            ))}
          </Card>

          <Card flat pad={16} style={{ borderRadius: 16, gap: 8, backgroundColor: '#ffffff', borderColor: '#cfe5ef' }} testID="summary-rewards">
            <Txt f="bold" size={15} color={c.muc2}>Phần thưởng</Txt>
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
      {reward && sum ? <RewardSheet completion={reward} title={sum.stage.title} onClose={() => { nav.setReward(null); nav.refresh(); }} /> : null}
    </SagaPage>
  );
};
