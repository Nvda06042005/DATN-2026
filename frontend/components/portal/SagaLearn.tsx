/**
 * Hành trình Đông A – các bước học chính của vòng 5 bước trong mỗi chặng:
 *   - Bước 2/5 · Học thẻ Binh thư (LessonScreen, 30/11/2026: dạng flashcard): lật từng thẻ (Nhân vật, Địa thế, Thời cơ, Thế trận, Kế sách) kèm nguồn,
 *     "Đã nhớ" / "Xem lại sau". Nhớ đủ thẻ thì Hội đồng quân sự mở. Chỉ học được sau khi nhận Quân lệnh và câu đủ 3 gợi ý.
 *   - Bước 3/5 · Hội đồng quân sự (PracticeScreen, 30/11/2026): mỗi câu đếm ngược 10 giây (máy chủ giữ giờ), sai / hết giờ thì máy chủ bổ sung câu mới,
 *     đúng đủ 6 câu là xong (không còn ngưỡng 70%); dùng túi gợi ý câu được ở bước Quân lệnh trước, rồi tới vật phẩm trong kho.
 *   - Bước 5/5 · Sử quan tổng kết (SummaryScreen): dải đầu có sao, tổng điểm (Hội đồng + Xuất trận), bảng Quyết định – Của em – Lịch sử, nhận xét của
 *     Tiểu Tướng, phần thưởng, sử quan chép kèm nguồn và chặng tiếp.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import {
  ArrowDown, ArrowUp, BookOpen, Box, Check, ChevronRight, Coins, Compass, Hourglass, Lightbulb, Map as MapIcon, MapPin, MessageSquareText, Play, RotateCcw, ScrollText, Sparkles, Swords, Target, Users, X,
} from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import { DashboardMetric as Metric } from '@/components/admin/DashboardMetric';
import type { Session } from '@/components/auth';
import {
  BlockTitle, Flash, LoadState, Medal, Meter, OptionButton, Portrait, RARITY, SagaHeader, SagaPage, SourceLine, StarRow, mapSize, mapSource, mapSpotPos, num, useFlash, useKeys, useLoad, type OptionMark, type SagaNav,
} from '@/components/portal/SagaKit';
import { SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { Btn, Card, Chip, InfoNote, Inset, Sheet, Txt, useToast } from '@/components/ui';
import { useReduceMotion, useShake } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { play } from '@/lib/saga-sound';
import type { IconType } from '@/types/game';
import type { AnswerOutcome, Choice, Completion, FishCode, LessonCard, LessonView, LoreCollect, PracticeFinished, PracticeItem, PracticeSession, SagaMapInfo, StageDetail, StageSummary, StudyBoosterCode, StudyBoostersView } from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };
const backToStage = (nav: SagaNav, campaignNo: number, stageId: number) => ({ label: 'Thông tin chặng', hint: 'Về bảng thông tin chặng', onPress: () => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null }) });

// ---------------------------------------------------------------------- Bước 2/5 · Thám sử (nhặt thẻ Binh thư)
const LORE_ICON: Record<LessonCard['kind'], IconType> = { who: Users, where: MapPin, when: Hourglass, why: Compass, how: Swords };
const LORE_TAG_FALLBACK: Record<LessonCard['kind'], string> = { who: 'Nhân vật', where: 'Địa thế', when: 'Thời cơ', why: 'Thế trận', how: 'Kế sách' };
/** Hộp chi tiết một thẻ Binh thư: nội dung, dữ kiện, mục tiêu, nguồn, nhận thẻ vào Binh thư */
const LoreSheet: React.FC<{ card: LessonCard; got: boolean; busy: boolean; readOnly?: boolean; onClose: () => void; onCollect?: () => void; onNext?: (() => void) | null; onAsk?: () => void }> = ({
  card, got, busy, readOnly = false, onClose, onCollect, onNext, onAsk,
}) => {
  const { c } = useTheme();
  const tag = card.tag ?? LORE_TAG_FALLBACK[card.kind] ?? card.kind_label;
  return (
    <Sheet open onClose={onClose} title={card.title} subtitle={`${tag} · ${card.kind_label}`}
      footer={readOnly ? <Btn title="Đóng" tone="giay" full onPress={onClose} /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {got ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, flexGrow: 1 }}>
              <Check size={17} color="#1f7a3e" strokeWidth={2.8} />
              <Txt f="bold" size={14} color="#1f7a3e">Đã có trong Binh thư</Txt>
            </View>
          ) : (
            <Btn title="Nhận thẻ vào Binh thư" icon={BookOpen} tone="son" loading={busy} onPress={() => onCollect?.()} style={{ flexGrow: 1 }} testID="lore-collect" />
          )}
          {onNext ? <Btn title="Thẻ kế" iconRight={ChevronRight} tone="giay" disabled={busy} onPress={onNext} testID="lore-next" /> : null}
        </View>
      )}>
      <View style={{ gap: 12 }} testID="lore-sheet">
        <Txt size={15.5} style={{ lineHeight: 24 }}>{card.body}</Txt>
        {card.facts.length ? (
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: c.adminLine, overflow: 'hidden' }}>
            {card.facts.map((f, idx) => (
              <View key={`${f.label}${idx}`} style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: idx ? 1 : 0, borderTopColor: c.adminLine, backgroundColor: idx % 2 ? c.the : '#faf6ee' }}>
                <Txt f="bold" size={13} color={c.muc2} style={{ width: 112 }}>{f.label}</Txt>
                <Txt f="semibold" size={13.5} style={{ flex: 1 }}>{f.value}</Txt>
              </View>
            ))}
          </View>
        ) : null}
        {card.objective_text ? (
          <View style={{ flexDirection: 'row', gap: 8 }}><Target size={15} color={c.son} style={{ marginTop: 3 }} /><Txt size={13.5} color={c.muc2} style={{ flex: 1 }}>Mục tiêu: {card.objective_text}</Txt></View>
        ) : null}
        {card.source ? <Inset><SourceLine source={card.source} /></Inset> : null}
        {onAsk ? <Btn title="Hỏi Tiểu Tướng về thẻ này" icon={MessageSquareText} tone="giay" size="sm" onPress={onAsk} style={{ alignSelf: 'flex-start' }} testID="lore-ask" /> : null}
      </View>
    </Sheet>
  );
};

/** Thẻ lật kiểu flashcard: mặt trước là loại thẻ + tiêu đề, mặt sau là nội dung, dữ kiện, nguồn (30/11/2026: bước 2 học giống flashcard) */
const FlipCard: React.FC<{ card: LessonCard; flipped: boolean; onFlip: () => void; still: boolean }> = ({ card, flipped, onFlip, still }) => {
  const { c } = useTheme();
  const turn = useRef(new Animated.Value(flipped ? 1 : 0)).current;
  useEffect(() => {
    if (still) { turn.setValue(flipped ? 1 : 0); return; }
    Animated.timing(turn, { toValue: flipped ? 1 : 0, duration: 380, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [flipped, still, turn]);
  const Icon = LORE_ICON[card.kind] ?? BookOpen;
  const tag = card.tag ?? LORE_TAG_FALLBACK[card.kind] ?? card.kind_label;
  const front = turn.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] });
  const back = turn.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] });
  const spin = turn.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', '90deg', '0deg'] });
  return (
    <Pressable onPress={onFlip} accessibilityRole="button" testID="flash-card" accessibilityState={{ expanded: flipped }}
      accessibilityLabel={flipped ? `Mặt sau thẻ ${card.title}. Bấm để lật lại` : `Thẻ ${tag}: ${card.title}. Bấm để lật xem nội dung`}>
      <Animated.View style={{ transform: [{ perspective: 900 }, { rotateY: spin }], minHeight: 300 }}>
        <Animated.View pointerEvents={flipped ? 'none' : 'auto'} style={{ opacity: front, position: flipped ? 'absolute' : 'relative', left: 0, right: 0, top: 0 }}>
          <View style={{ minHeight: 300, borderRadius: 22, padding: 22, backgroundColor: '#8b1e1e', borderWidth: 3, borderBottomWidth: 7, borderColor: '#5e1212', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <View style={{ width: 74, height: 74, borderRadius: 37, backgroundColor: '#f5cf7b', alignItems: 'center', justifyContent: 'center' }}><Icon size={36} color="#5e1212" strokeWidth={2.4} /></View>
            <Txt f="heavy" size={13} color="#f5cf7b" style={{ letterSpacing: 2 }}>{tag.toUpperCase()}</Txt>
            <Txt f="displayHeavy" size={26} color="#ffffff" center style={{ lineHeight: 34 }}>{card.title}</Txt>
            <Txt size={13} color="#f9e6d8">Chạm để lật thẻ</Txt>
          </View>
        </Animated.View>
        <Animated.View pointerEvents={flipped ? 'auto' : 'none'} style={{ opacity: back, position: flipped ? 'relative' : 'absolute', left: 0, right: 0, top: 0 }}>
          <View style={{ minHeight: 300, borderRadius: 22, padding: 18, backgroundColor: '#fffdf6', borderWidth: 3, borderBottomWidth: 7, borderColor: '#d9c49e', gap: 10 }}>
            <Txt f="heavy" size={12} color={c.son} style={{ letterSpacing: 1.5 }}>{tag.toUpperCase()} · {card.title}</Txt>
            <Txt f="serif" size={17} style={{ lineHeight: 27 }}>{card.body}</Txt>
            {card.facts.length ? (
              <View style={{ borderRadius: 12, borderWidth: 1, borderColor: c.adminLine, overflow: 'hidden' }}>
                {card.facts.map((f, idx) => (
                  <View key={`${f.label}${idx}`} style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: idx ? 1 : 0, borderTopColor: c.adminLine, backgroundColor: idx % 2 ? c.the : '#faf6ee' }}>
                    <Txt f="bold" size={13} color={c.muc2} style={{ width: 112 }}>{f.label}</Txt>
                    <Txt f="semibold" size={13.5} style={{ flex: 1 }}>{f.value}</Txt>
                  </View>
                ))}
              </View>
            ) : null}
            {card.source ? <SourceLine source={card.source} /> : null}
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

export const LessonScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const toast = useToast();
  const still = useReduceMotion();
  const { width } = useWindowDimensions();
  const wide = width >= 880;
  const data = useLoad<LessonView>(session, (t) => saga.lesson(t, stageId), [stageId]);
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const [have, setHave] = useState<Set<string> | null>(null);
  const [deck, setDeck] = useState<string[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const view = data.data;
  const owned = useMemo(() => have ?? new Set(view?.lore ?? (view?.done ? view.cards.map((x) => x.id) : [])), [have, view]);
  const total = view?.cards.length ?? 0;
  const done = Boolean(view) && (view!.done || (total > 0 && view!.cards.every((card) => owned.has(card.id))));
  const ordered = detail.data ? (detail.data.steps.order ?? 'done') === 'done' : true;
  // chồng thẻ: thẻ chưa nhớ theo thứ tự; "Chưa nhớ" đưa thẻ xuống cuối chồng
  const queue = deck ?? (view ? view.cards.filter((x) => !owned.has(x.id)).map((x) => x.id) : []);
  const card = view?.cards.find((x) => x.id === queue[0]) ?? null;
  useKeys((k) => { if ((k === ' ' || k === 'Enter') && card && !busy) setFlipped((f) => !f); }, Boolean(card));

  const later = (): void => {
    if (!card) return;
    setDeck([...queue.slice(1), card.id]);
    setFlipped(false);
    play('tap');
  };
  const remember = async (): Promise<void> => {
    if (!card || busy) return;
    setBusy(true);
    try {
      const res: LoreCollect = await saga.collectLore(session.token, stageId, card.id);
      setHave(new Set(res.lore));
      setDeck(queue.slice(1).filter((id) => !res.lore.includes(id)));
      setFlipped(false);
      play('reward');
      if (res.first_done) { toast(`Đã nhớ đủ ${res.total} thẻ!${res.xp ? ` +${res.xp} KN.` : ''} Hội đồng quân sự đã mở.`); nav.refresh(); }
    } catch (e) {
      if ((e as { status?: number }).status === 401) session.expired();
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };

  return (
    <SagaPage testID="saga-lesson" max={1120}>
      <SagaHeader
        title={view ? view.stage.title : 'Học thẻ Binh thư'}
        subtitle={view ? `Bước 2/5 · Học thẻ Binh thư · ${view.stage.place} · ${view.stage.date_label}` : 'Bước 2/5 · Học thẻ Binh thư'}
        back={backToStage(nav, campaignNo, stageId)}
        actions={view ? <Chip text={`Đã nhớ ${owned.size}/${total} thẻ`} icon={BookOpen} bg={done ? c.mocNhat : c.vangNhat} fg={done ? c.mocChu : c.vangChu} /> : undefined}
      />
      {!view ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : !ordered && !done ? (
        <Card flat pad={18} style={{ borderRadius: 16, gap: 10 }} testID="lesson-need-order">
          <Txt f="displayHeavy" size={19} color={c.logoInk}>Nhận Quân lệnh trước đã!</Txt>
          <Txt size={14.5} color={c.muc2} style={{ lineHeight: 21 }}>Nghe Rồng Con kể nguồn gốc, bấm nhận lệnh và câu đủ 3 gợi ý cho Hội đồng quân sự rồi mới học thẻ nhé.</Txt>
          <Btn title="Về bước 1: Quân lệnh" icon={ScrollText} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'lenh' }, 'replace')} testID="lesson-to-order" style={{ alignSelf: 'flex-start' }} />
        </Card>
      ) : (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ flex: wide ? 1.35 : undefined, alignSelf: 'stretch', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Meter value={total ? owned.size / total : 0} color="#1f8a4c" label={`Đã nhớ ${owned.size}/${total} thẻ`} style={{ flex: 1 }} />
              <Txt f="bold" size={13} color={done ? '#1f7a3e' : c.muc2}>{owned.size}/{total} thẻ</Txt>
            </View>
            {card ? (
              <>
                <Txt size={14} color={c.muc2} style={{ lineHeight: 20 }}>Lật thẻ, đọc kỹ rồi tự hỏi mình còn nhớ không. Nhớ rồi bấm “Đã nhớ”; chưa chắc thì “Xem lại sau”, thẻ quay về cuối chồng.</Txt>
                <FlipCard key={card.id} card={card} flipped={flipped} onFlip={() => setFlipped((f) => !f)} still={still} />
                <Flash text={flash} />
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                  {!flipped ? (
                    <Btn title="Lật thẻ" icon={RotateCcw} tone="son" full onPress={() => setFlipped(true)} testID="flash-flip" />
                  ) : (
                    <>
                      <Btn title="Xem lại sau" icon={RotateCcw} tone="giay" disabled={busy || queue.length < 2} onPress={later} testID="flash-later" style={{ flexGrow: 1 }} />
                      <Btn title="Đã nhớ" icon={Check} tone="son" loading={busy} onPress={() => { void remember(); }} testID="flash-remember" style={{ flexGrow: 1 }} />
                    </>
                  )}
                </View>
                <Txt size={12.5} color={c.muc3}>Còn {queue.length} thẻ trong chồng · phím Space / Enter để lật thẻ</Txt>
              </>
            ) : null}
            {done ? (
              <Card flat pad={16} style={{ borderRadius: 14, gap: 10, backgroundColor: '#8d1919', borderColor: '#731414' }} testID="lesson-done">
                <Txt f="bold" size={11.5} color="#f5cf7b" upper>Đã nhớ đủ thẻ Binh thư</Txt>
                <Txt f="displayHeavy" size={20} color="#ffffff">Hội đồng quân sự đang chờ em</Txt>
                <Txt size={13.5} color="#f9e6d8" style={{ lineHeight: 20 }}>Trả lời đúng đủ 6 câu, mỗi câu 10 giây. Câu sai sẽ có câu mới thay vào – dùng gợi ý vừa câu được nếu cần!</Txt>
                <Btn title="Vào bước 3: Hội đồng quân sự" iconRight={ChevronRight} tone="giay" full onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'luyen' }, 'replace')} testID="lesson-finish" />
              </Card>
            ) : null}
          </View>
          <View style={{ flex: wide ? 1 : undefined, alignSelf: 'stretch', gap: 12 }}>
            <Card flat pad={14} style={{ borderRadius: 14, gap: 8 }} testID="lesson-objectives">
              <BlockTitle title="Mục tiêu của chặng" icon={Target} />
              {view.objectives.map((o) => (
                <View key={o.id} style={{ flexDirection: 'row', gap: 8 }}>
                  <Target size={15} color={c.son} style={{ marginTop: 3 }} />
                  <Txt size={14} style={{ flex: 1, lineHeight: 20 }}>{o.text}</Txt>
                </View>
              ))}
            </Card>
            <View style={{ gap: 8 }} testID="lore-list">
              {view.cards.map((x) => {
                const got = owned.has(x.id);
                const Icon = LORE_ICON[x.kind] ?? BookOpen;
                return (
                  <View key={x.id} testID={`lore-card-${x.id}`} accessibilityLabel={`${x.title}${got ? ', đã nhớ' : ', chưa học'}`}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: got ? '#1f8a4c' : c.adminLine, backgroundColor: got ? '#eef9f1' : c.the }}>
                    <View style={{ width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: got ? '#1f8a4c' : c.vangNhat }}>
                      {got ? <Check size={16} color="#ffffff" strokeWidth={3} /> : <Icon size={16} color={c.vangChu} />}
                    </View>
                    <Txt f="bold" size={13.5} color={c.logoInk} numberOfLines={2} style={{ flex: 1 }}>{x.title}</Txt>
                  </View>
                );
              })}
            </View>
            <InfoNote>Mỗi thẻ ghi rõ nguồn sử liệu. Hội đồng quân sự sẽ hỏi đúng các dữ kiện trong thẻ – có câu còn hỏi “dữ kiện này nằm trong thẻ nào?”.</InfoNote>
          </View>
        </View>
      )}
    </SagaPage>
  );
};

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
        <View style={{ width: '100%', maxWidth: maxW, aspectRatio: ratio, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: '#d9c49e', backgroundColor: '#f5ead6' }}>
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
                <Pressable accessibilityRole="button" accessibilityLabel={`Điểm ${p.letter}${placeName ? `: ${placeName}` : ''}${crossed ? ' (đã loại)' : ''}`} disabled={Boolean(outcome) || busy || crossed} onPress={() => pick(p.id)} testID={`spot-${p.letter}`} hitSlop={6}
                  style={{ position: 'absolute', left: `${pos.x * 100}%`, top: `${pos.y * 100}%`, marginLeft: -20, marginTop: -20, width: 40, height: 40, borderRadius: 20, backgroundColor: fill(m), opacity: crossed ? 0.35 : 1, borderWidth: 2.5, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
                  <Txt f="bold" size={16} color="#ffffff">{p.letter}</Txt>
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

/** Thân của một câu luyện tập theo đúng mẫu minigame của nó */
export const ItemBody: React.FC<BodyProps> = (p) =>
  p.item.kind === 'sequence' ? <SequenceBody {...p} /> : p.item.kind === 'pairs' ? <PairsBody {...p} /> : p.item.kind === 'locate' ? <LocateBody {...p} /> : <ChoiceBody {...p} />;

/** Thanh Sách lược hỗ trợ học tập dùng trực tiếp trong Hội đồng quân sự & Câu hỏi ôn tập */
export const StudyAidBar: React.FC<{
  mode: 'practice' | 'review' | 'council';
  item: PracticeItem;
  boosters: StudyBoostersView | null;
  streakShield?: boolean;
  disabled: boolean;
  onUse: (code: 'goi-y-50-50' | StudyBoosterCode) => void;
  onActivateXp: () => void;
  /** Túi gợi ý câu được ở bước Quân lệnh (Hội đồng quân sự): dùng trước, không trừ kho */
  bag?: Partial<Record<FishCode, number>>;
}> = ({ mode, item, boosters, streakShield = false, disabled, onUse, onActivateXp, bag = {} }) => {
  const { c } = useTheme();
  if (!boosters) return null;
  const fromBag = (code: string): number => (bag as Record<string, number | undefined>)[code] ?? 0;
  const qtyOf = (code: StudyBoosterCode): number => (boosters.items.find((x) => x.code === code)?.qty ?? 0) + fromBag(code);
  const choiceLike = item.kind === 'quiz' || item.kind === 'tactic' || item.kind === 'locate';
  const xpLeftMin = Math.ceil((boosters.xp_boost_left_s ?? 0) / 60);
  const xpQty = qtyOf('nhan-doi-kn');

  const allAids: Array<{
    code: 'goi-y-50-50' | StudyBoosterCode;
    label: string;
    qty: number;
    active?: boolean;
    done?: boolean;
    show: boolean;
  }> = [
    { code: 'goi-y-50-50', label: 'Gợi ý 50/50', qty: boosters.hints_50_50 + fromBag('goi-y-50-50'), done: (item.eliminated?.length ?? 0) >= 2, show: choiceLike },
    { code: 'luot-thu-lai', label: item.second_chance ? 'Khiên đang bật' : 'Cơ hội thứ 2', qty: qtyOf('luot-thu-lai'), active: Boolean(item.second_chance), show: choiceLike },
    { code: 'cuon-su-goi-mo', label: item.cue ? 'Đã mở gợi mở' : 'Sử gợi mở', qty: qtyOf('cuon-su-goi-mo'), done: Boolean(item.cue), show: true },
    { code: 'dong-bang-gio', label: mode === 'council' ? '+10 giây' : '+30 giây', qty: qtyOf('dong-bang-gio'), show: mode !== 'practice' },
    { code: 'bao-ve-chuoi-cau', label: streakShield ? 'Đang giữ chuỗi' : 'Giữ chuỗi đúng', qty: qtyOf('bao-ve-chuoi-cau'), active: streakShield, show: mode === 'review' },
  ];
  const aids = allAids.filter((a) => a.show);

  return (
    <View style={{ gap: 8 }} testID="study-aid-bar">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Txt f="bold" size={12} color={c.muc3} upper>Trợ giúp học tập:</Txt>
        {xpLeftMin > 0 ? (
          <Chip text={`x2 KN đang bật · còn ~${xpLeftMin}p`} icon={Sparkles} bg="#fef3c7" fg="#92400e" />
        ) : xpQty > 0 ? (
          <Pressable
            onPress={onActivateXp}
            disabled={disabled}
            accessibilityRole="button"
            testID="aid-activate-xp"
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 6,
              paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
              borderWidth: 1.5, borderColor: '#d97706', backgroundColor: '#fffbeb',
              opacity: pressed ? 0.82 : 1,
            })}>
            {SHOP_ITEM_ART['nhan-doi-kn'] ? <Image source={SHOP_ITEM_ART['nhan-doi-kn']} style={{ width: 20, height: 20 }} resizeMode="contain" /> : null}
            <Txt f="heavy" size={12} color="#92400e">Bật x2 KN ({xpQty})</Txt>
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
                flexDirection: 'row', alignItems: 'center', gap: 6,
                paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
                borderWidth: 1.5,
                borderColor: a.active ? '#15803d' : a.qty > 0 ? c.dong : c.adminLine,
                backgroundColor: a.active ? '#dcfce7' : a.done ? c.adminCanvas : a.qty > 0 ? '#fffdf5' : c.the,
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
        <Card flat pad={12} style={{ borderRadius: 12, backgroundColor: '#fffbeb', borderColor: '#e6c88a', gap: 4 }} testID="study-cue-box">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {SHOP_ITEM_ART['cuon-su-goi-mo'] ? <Image source={SHOP_ITEM_ART['cuon-su-goi-mo']} style={{ width: 22, height: 22 }} resizeMode="contain" /> : null}
            <Txt f="bold" size={13} color="#92400e">Cuộn Sử Gợi Mở (không lộ đáp án)</Txt>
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
export const Feedback: React.FC<{ outcome: AnswerOutcome; kind: PracticeItem['kind']; onNext: () => void; nextLabel: string }> = ({ outcome, kind, onNext, nextLabel }) => {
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
          {outcome.streak_saved ? <Chip text="Bùa đã giữ nguyên chuỗi đúng!" bg="#dcfce7" fg="#166534" /> : null}
          {outcome.xp ? <Chip text={`+${outcome.xp} điểm`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} /> : null}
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

// ---------------------------------------------------------------------- Bước 3/5 · Hội đồng quân sự
/** Đồng hồ đếm ngược của câu đang làm (máy chủ giữ giờ chuẩn; trình duyệt chỉ hiển thị và báo hết giờ) */
const Countdown: React.FC<{ leftMs: number; limitS: number }> = ({ leftMs, limitS }) => {
  const { c } = useTheme();
  const sec = Math.max(0, Math.ceil(leftMs / 1000));
  const low = sec <= 3;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel={`Còn ${sec} giây`} testID="council-timer">
      <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: low ? c.son : '#2d2118', borderWidth: 3, borderColor: low ? '#ffd2c8' : '#f2c66d' }}>
        <Txt f="heavy" size={21} color="#ffffff">{sec}</Txt>
      </View>
      <View style={{ flex: 1, height: 10, borderRadius: 99, backgroundColor: '#efe4cf', overflow: 'hidden' }}>
        <View style={{ width: `${Math.max(0, Math.min(100, (leftMs / (limitS * 1000)) * 100))}%`, height: '100%', backgroundColor: low ? c.son : '#1f8a4c' }} />
      </View>
    </View>
  );
};

export const PracticeScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const loreData = useLoad<LessonView>(session, (t) => saga.lesson(t, stageId), [stageId]);
  const boosters = useLoad<StudyBoostersView>(session, (t) => saga.boosters(t), [stageId]);
  const [sess, setSess] = useState<PracticeSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [outcome, setOutcome] = useState<AnswerOutcome | null>(null);
  const [finished, setFinished] = useState<PracticeFinished | null>(null);
  const [completed, setCompleted] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [peekCard, setPeekCard] = useState<LessonCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [round, setRound] = useState(0);
  const [deadline, setDeadline] = useState<{ at: number; limit: number } | null>(null);
  const [answered, setAnswered] = useState<PracticeItem | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const restart = useRef(false);
  const timedOut = useRef<number | null>(null);
  const expired = useRef(session.expired);
  expired.current = session.expired;
  const scroller = useRef<ScrollViewInstance | null>(null);
  useEffect(() => {
    if (!outcome) return undefined;
    const t = setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(t);
  }, [outcome]);

  useEffect(() => {
    let live = true;
    setLoading(true); setError(null); setOutcome(null); setFinished(null); setShowResult(false); setCompleted(false); setDeadline(null);
    saga.startPractice(session.token, stageId, restart.current).then((p) => { if (!live) return; restart.current = false; setSess(p); setLoading(false); }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e)); setLoading(false);
    });
    return () => { live = false; };
  }, [session.token, stageId, round]);

  const item = sess && sess.index < sess.items.length ? sess.items[sess.index] : null;
  const target = sess?.target ?? detail.data?.council?.target ?? 6;
  const right = sess?.right ?? 0;
  const send = async (action: Record<string, unknown>): Promise<import('@/types/saga').ActResult<PracticeSession, AnswerOutcome & { timer?: { limit_s: number; left_ms: number } | null; ready?: boolean }, PracticeFinished> | null> => {
    if (!sess) return null;
    try {
      const res = await saga.act<PracticeSession, AnswerOutcome & { timer?: { limit_s: number; left_ms: number } | null; ready?: boolean }, PracticeFinished>(session.token, sess.session_id, sess.seq, action);
      setSess(res.view);
      return res;
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401) session.expired();
      else if (status === 409) setRound((n) => n + 1); // phiên đã đổi ở thẻ khác: tải lại trạng thái chuẩn
      setFlash(errorMessage(e));
      return null;
    }
  };
  // câu hiện lên: báo máy chủ bắt đầu tính 10 giây (đã chạy rồi thì lấy giờ còn lại)
  useEffect(() => {
    if (!sess || !item || outcome || showResult) return;
    if (sess.timer) { setDeadline({ at: Date.now() + sess.timer.left_ms, limit: sess.timer.limit_s }); return; }
    let live = true;
    void send({ type: 'ready', item_id: item.id }).then((res) => {
      if (!live || !res) return;
      const t = res.outcome.timer ?? res.view.timer ?? null;
      if (t) setDeadline({ at: Date.now() + t.left_ms, limit: t.limit_s });
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sess?.session_id, item?.id, outcome, showResult]);
  useEffect(() => {
    if (!deadline || outcome) return undefined;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [deadline, outcome]);
  const leftMs = deadline ? Math.max(0, deadline.at - now) : null;

  const answer = async (a: Record<string, unknown>, timeout = false): Promise<void> => {
    if (!sess || !item || busy || outcome) return;
    setBusy(true);
    const res = await send({ type: 'answer', item_id: item.id, answer: a, ...(timeout ? { timeout: true } : {}) });
    setBusy(false);
    if (!res) return;
    if (res.outcome.detail?.shield_saved) {
      play('step');
      setFlash('Khiên Cơ Hội Thứ Hai đã đỡ lỗi! Phương án sai vừa chọn đã gạch bỏ, đồng hồ đếm lại từ đầu.');
      const t = res.outcome.timer;
      if (t) setDeadline({ at: Date.now() + t.left_ms, limit: t.limit_s });
      return;
    }
    setAnswered(item);
    setOutcome(res.outcome);
    setDeadline(null);
    play(res.outcome.correct ? 'right' : 'wrong');
    if (res.finished) { setFinished(res.finished); if (res.finished.xp) nav.refresh(); }
    if (res.completion) setCompleted(true);
    if (res.completion?.first) nav.setReward({ stageId, completion: res.completion });
  };
  // hết 10 giây mà chưa trả lời: gửi câu trả lời rỗng, máy chủ chấm là sai (hết giờ) và bổ sung câu mới
  useEffect(() => {
    if (leftMs === null || leftMs > 0 || !item || !sess || outcome || busy) return;
    if (timedOut.current === sess.index) return;
    timedOut.current = sess.index;
    void answer({}, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leftMs, item?.id, outcome, busy]);

  const useAid = async (code: 'goi-y-50-50' | StudyBoosterCode): Promise<void> => {
    if (!sess || !item || busy || outcome) return;
    const bagHas = ((sess.bag ?? {}) as Record<string, number | undefined>)[code] ?? 0;
    const have = bagHas + (code === 'goi-y-50-50' ? (boosters.data?.hints_50_50 ?? 0) : (boosters.data?.items.find((x) => x.code === code)?.qty ?? 0));
    if (have <= 0) { setFlash('Em chưa có vật phẩm này — câu thêm ở bước Quân lệnh hoặc đổi ở Cửa hàng nhé!'); return; }
    setBusy(true);
    const res = await send({ type: 'booster', item_id: item.id, booster: code });
    setBusy(false);
    if (!res) return;
    boosters.reload();
    play('step');
    const extra = res.outcome as unknown as { added_s?: number; from_bag?: boolean };
    if (code === 'dong-bang-gio' && typeof extra.added_s === 'number') {
      const add = extra.added_s;
      setDeadline((d) => (d ? { at: d.at + add * 1000, limit: d.limit + add } : d));
    }
    const fromBag = Boolean(extra.from_bag);
    setFlash(`${code === 'goi-y-50-50' ? 'Gợi ý 50/50: đã gạch bớt phương án sai!' : code === 'luot-thu-lai' ? 'Đã bật Khiên Cơ Hội Thứ Hai cho câu này!' : code === 'dong-bang-gio' ? 'Đồng Hồ Cát: thêm 10 giây!' : 'Đã mở Cuộn Sử Gợi Mở bên trên!'}${fromBag ? ' (lấy từ túi câu cá)' : ''}`);
  };
  const activateXp = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      boosters.set(await saga.activateBooster(session.token, 'nhan-doi-kn'));
      play('reward');
      setFlash('Đã kích hoạt Cổ Vũ Hào Khí: x2 điểm KN trong 15 phút!');
    } catch (e) { setFlash(errorMessage(e)); } finally { setBusy(false); }
  };
  const next = (): void => {
    setOutcome(null);
    if (finished) { setShowResult(true); play(finished.passed ? 'win' : 'lose'); }
  };
  const d = detail.data;
  const hasBattle = Boolean(d?.battle);
  const hasWorld = Boolean(d?.has_world ?? (d?.steps.world && d.steps.world !== 'none'));
  const ownedLore = (loreData.data?.cards ?? []).filter((x) => loreData.data!.done || (loreData.data!.lore ?? []).includes(x.id));
  const shown = outcome ? answered ?? item : item;
  return (
    <SagaPage testID="saga-practice" max={920} scrollRef={scroller}>
      <SagaHeader title={sess?.stage ? sess.stage.title : 'Hội đồng quân sự'}
        subtitle={`Bước 3/5 · Hội đồng quân sự · đúng đủ ${target} câu, mỗi câu ${d?.council?.limit_s ?? 10} giây`}
        back={backToStage(nav, campaignNo, stageId)}
      />
      {!sess ? <LoadState loading={loading} error={error} onRetry={() => setRound((n) => n + 1)} /> : showResult && finished ? (
        <Card flat pad={20} style={{ borderRadius: 14, alignItems: 'center', gap: 10 }} testID="practice-result">
          <Txt f="displayHeavy" size={26} color={finished.passed ? c.mocChu : c.sonChu} accessibilityRole="header">
            {finished.passed ? 'Hội đồng tán thành!' : 'Hội đồng tạm hoãn'}
          </Txt>
          <StarRow n={finished.stars} size={30} />
          <Txt f="displayHeavy" size={38} color={c.logoInk}>{num(finished.points ?? 0)} điểm</Txt>
          <Txt size={14} color={c.muc2} center>
            Đúng {finished.right}/{finished.answered ?? finished.total} câu đã trả lời · chính xác {finished.accuracy ?? finished.percent}% · tốt nhất của em {finished.best}%
          </Txt>
          {finished.xp ? <Chip text={`+${finished.xp} điểm kinh nghiệm`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} style={{ alignSelf: 'center' }} /> : null}
          {(finished.wrong ?? 0) > 0 ? <Txt size={13.5} color={c.muc2} center>Các câu em trả lời sai đã vào mục Câu hỏi ôn tập để ôn lại.</Txt> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 6 }}>
            {finished.passed
              ? hasBattle && !completed
                ? <Btn title="Vào bước 4: Xuất trận" icon={Swords} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tran' }, 'replace')} testID="practice-to-battle" />
                : <Btn title="Sử quan tổng kết" icon={ScrollText} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tong-ket' }, 'replace')} testID="practice-to-summary" />
              : <Btn title="Học lại thẻ Binh thư" icon={BookOpen} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'hoc' }, 'replace')} testID="practice-to-lesson" />}
            <Btn title="Bàn lại" icon={RotateCcw} tone="giay" onPress={() => { restart.current = true; setRound((n) => n + 1); }} testID="practice-retry" />
            {finished.passed && hasWorld ? (
              <Btn title="Khám phá thêm (3D)" icon={Box} tone="giay" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'kham-pha' }, 'replace')} testID="practice-to-world" />
            ) : null}
          </View>
        </Card>
      ) : !shown ? <LoadState loading error={null} onRetry={() => setRound((n) => n + 1)} /> : (
        <>
          <View style={{ gap: 8 }} testID="council-progress">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }} accessibilityLabel={`Đã đúng ${right} trên ${target} câu`}>
              <Txt f="bold" size={13} color={c.logoInk}>Đúng {right}/{target}</Txt>
              {Array.from({ length: target }).map((_, i) => (
                <View key={i} style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: i < right ? '#1f8a4c' : '#efe4cf' }}>
                  {i < right ? <Check size={13} color="#ffffff" strokeWidth={3} /> : null}
                </View>
              ))}
              <View style={{ flex: 1 }} />
              <Chip text={`${num(sess.points ?? 0)} điểm`} icon={Sparkles} bg={c.vangNhat} fg={c.vangChu} />
              {(sess.wrong ?? 0) > 0 ? <Chip text={`${sess.wrong} câu sai · đã thêm câu mới`} bg={c.sonNhat} fg={c.sonChu} /> : null}
            </View>
            {!outcome && leftMs !== null && deadline ? <Countdown leftMs={leftMs} limitS={deadline.limit} /> : null}
          </View>
          <Card flat pad={16} style={{ borderRadius: 14, backgroundColor: '#2d2118', borderColor: '#3f2f22', gap: 4 }} testID={`practice-item-${shown.kind}`}>
            <Txt f="bold" size={11.5} color="#f2c66d" upper>Hội đồng hỏi · {shown.generated ? 'Câu hỏi từ thẻ Binh thư' : shown.kind_label}</Txt>
            <Txt f="bold" size={18} color="#fff9ef" accessibilityRole="header" style={{ lineHeight: 26 }}>{shown.prompt}</Txt>
          </Card>
          {!outcome && item ? <StudyAidBar mode="council" item={item} boosters={boosters.data} bag={sess.bag} disabled={busy} onUse={(code) => { void useAid(code); }} onActivateXp={() => { void activateXp(); }} /> : null}
          <ItemBody session={session} item={shown} outcome={outcome} step={null} busy={busy || leftMs === null} onAnswer={(a) => { void answer(a); }} />
          <Flash text={flash} />
          {outcome ? (
            <>
              {outcome.correct ? <Chip text={`+${outcome.points ?? 0} điểm`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} style={{ alignSelf: 'flex-start' }} />
                : outcome.added ? <Chip text="Đã bổ sung một câu mới vào Hội đồng" bg={c.sonNhat} fg={c.sonChu} style={{ alignSelf: 'flex-start' }} /> : null}
              <Feedback outcome={outcome} kind={shown.kind} onNext={next} nextLabel={finished ? 'Xem kết quả' : 'Câu tiếp'} />
            </>
          ) : null}
          {ownedLore.length ? (
            <View style={{ gap: 8, marginTop: 4 }} testID="practice-lore">
              <Txt f="bold" size={13} color={c.logoInk}>Thẻ Binh thư em đã học ({ownedLore.length}) · bấm để tra nhanh</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {ownedLore.map((card, k) => {
                  const tag = card.tag ?? LORE_TAG_FALLBACK[card.kind] ?? card.kind_label;
                  return (
                    <Pressable key={card.id} onPress={() => setPeekCard(card)} accessibilityRole="button" accessibilityLabel={`Tra nhanh thẻ ${tag}: ${card.title}`}
                      style={({ pressed }) => ({ flexGrow: 1, flexBasis: 140, maxWidth: 220, minHeight: 52, borderRadius: 10, padding: 10, backgroundColor: ['#2f5563', '#8b1e1e', '#5b4632'][k % 3], opacity: pressed ? 0.86 : 1 })}>
                      <Txt f="bold" size={10.5} color="#f5cf7b" upper>{tag}</Txt>
                      <Txt f="semibold" size={12} color="#fff7ea" numberOfLines={2}>{card.title}</Txt>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </>
      )}
      {peekCard ? <LoreSheet card={peekCard} got busy={false} readOnly onClose={() => setPeekCard(null)} /> : null}
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- Bước 5/5 · Sử quan tổng kết và phần thưởng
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
        {r.card ? (
          <Inset style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Portrait code={r.card.portrait} size={96} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt f="bold" size={12} color={c.muc3} upper>Thẻ nhân vật mới</Txt>
              <Txt f="displayHeavy" size={20} color={c.logoInk}>{r.card.name}</Txt>
              <Txt size={13} color={c.muc2}>{r.card.title}</Txt>
              <Chip text={RARITY[r.card.rarity]?.label ?? ''} bg={RARITY[r.card.rarity]?.soft ?? c.adminCanvas} fg={RARITY[r.card.rarity]?.main ?? c.muc} />
            </View>
          </Inset>
        ) : null}
        {r.badge ? (
          <Inset style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Medal code={r.badge.code ?? ''} size={52} />
            <View style={{ flex: 1 }}><Txt f="bold" size={12} color={c.muc3} upper>Huy hiệu</Txt><Txt f="bold" size={16}>{r.badge.name}</Txt></View>
          </Inset>
        ) : null}
        {r.docs.length ? <InfoNote>Mở trong Kho tư liệu: {r.docs.map((d) => d.title).join(', ')}</InfoNote> : null}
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
  const total = r ? (r.total_points ?? (r.council?.points ?? 0) + (r.battle?.score ?? 0)) : 0;
  return (
    <SagaPage testID="saga-summary" max={960}>
      {!sum || !r ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <>
          {/* dải đầu: bước 5/5, kết quả, sao (theo mẫu người dùng gửi) */}
          <View testID="summary-banner" style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#8b1a12', paddingVertical: 20, paddingHorizontal: 16, alignItems: 'center', gap: 8 }}>
            <Txt f="heavy" size={12.5} color="#f5cf7b" style={{ letterSpacing: 1.6 }}>BƯỚC 5/5 · SỬ QUAN TỔNG KẾT</Txt>
            <Txt f="displayHeavy" size={26} color="#ffffff" center accessibilityRole="header" style={{ lineHeight: 34 }}>{verdict}</Txt>
            <StarRow n={r.stars} size={34} />
            <Txt f="semibold" size={13.5} color="#fbe3d4" center>{sum.stage.place} · {sum.stage.date_label}</Txt>
          </View>

          <Card flat pad={16} style={{ borderRadius: 16, gap: 10, backgroundColor: '#fff8ec', borderColor: '#ecdcc2' }} testID="summary-points">
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <Txt f="bold" size={13} color={c.muc2} upper>Tổng điểm của chặng</Txt>
              <Txt f="displayHeavy" size={34} color={c.logoInk}>{num(total)}</Txt>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Metric compact label="Hội đồng quân sự" value={r.council ? `${num(r.council.points)} điểm` : `${r.knowledge_percent}%`}
                hint={r.council ? `đúng ${r.council.right}/${r.council.answered} câu · chính xác ${r.knowledge_percent}%` : `${r.practice_tries} lượt`} icon={Users} color={c.mocChu} background={c.mocNhat} />
              {r.battle ? <Metric compact label={r.battle.title ?? 'Xuất trận'} value={`${num(r.battle.score)} điểm`} hint={`${r.battle.stars} sao · ${r.battle.tries} lượt`} icon={Swords} color={c.sonChu} background={c.sonNhat} /> : null}
            </View>
            {sum.battle_text ? <Txt size={14} color={c.muc2} style={{ lineHeight: 20 }}>{sum.battle_text}</Txt> : null}
          </Card>

          {sum.compare && sum.compare.length > 0 ? (
            <Card flat pad={0} style={{ borderRadius: 14, overflow: 'hidden', borderColor: '#9bc0e6', borderWidth: 2 }} testID="summary-compare">
              <View style={{ flexDirection: 'row', backgroundColor: '#f3ead9', paddingHorizontal: 12, paddingVertical: 9 }}>
                <Txt f="bold" size={13} color={c.muc2} style={{ flex: 1.1 }}>Quyết định</Txt>
                <Txt f="bold" size={13} color={c.muc2} style={{ flex: 1 }}>Của em</Txt>
                <Txt f="bold" size={13} color={c.muc2} style={{ flex: 1 }}>Lịch sử</Txt>
              </View>
              {sum.compare.map((row, i) => (
                <View key={`${row.label}${i}`} style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#ecdcc2', backgroundColor: row.ok ? '#fffdf8' : '#fdecea' }}
                  accessible accessibilityLabel={`${row.label}. Em: ${row.mine}. Lịch sử: ${row.history}. ${row.ok ? 'Giống lịch sử' : 'Khác lịch sử'}`}>
                  <Txt f="bold" size={13.5} color={c.logoInk} style={{ flex: 1.1 }}>{row.label}</Txt>
                  <Txt size={13.5} color={row.ok ? '#1f7a3e' : c.sonChu} style={{ flex: 1 }}>{row.ok ? '✓' : '✗'} {row.mine}</Txt>
                  <Txt size={13.5} style={{ flex: 1 }}>{row.history}</Txt>
                </View>
              ))}
            </Card>
          ) : null}

          {sum.comment ? (
            <Card flat pad={14} style={{ borderRadius: 14, flexDirection: 'row', gap: 12, backgroundColor: '#fffdf8', borderColor: '#ecdcc2' }} testID="summary-comment">
              <View style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: '#2f5563', alignItems: 'center', justifyContent: 'center' }}><Txt f="heavy" size={14} color="#f5cf7b">TT</Txt></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt f="bold" size={14} color={c.logoInk}>Tiểu Tướng nhận xét</Txt>
                <Txt size={14} style={{ lineHeight: 21 }}>{sum.comment}{sum.comment_source ? <Txt size={13} color={c.muc3}> Nguồn: {sum.comment_source}.</Txt> : null}</Txt>
              </View>
            </Card>
          ) : null}

          {sum.rewards ? (
            <View style={{ gap: 8 }} testID="summary-rewards">
              <Txt f="bold" size={14} color={c.logoInk}>Phần thưởng</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                <Card flat pad={14} style={{ borderRadius: 14, flexGrow: 1, flexBasis: 160, gap: 2, backgroundColor: '#ffffff', borderColor: '#ecdcc2' }}>
                  <Txt f="displayHeavy" size={20} color={c.logoInk}>+{num(sum.rewards.xp)} <Txt size={14} color={c.muc2}>kinh nghiệm</Txt></Txt>
                  <Txt f="displayHeavy" size={20} color="#b7791f">+{num(sum.rewards.gold)} <Txt size={14} color={c.muc2}>vàng</Txt></Txt>
                </Card>
                {sum.rewards.card ? (
                  <View style={{ borderRadius: 14, flexGrow: 1, flexBasis: 160, padding: 14, backgroundColor: '#2b1d12', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Portrait code={sum.rewards.card.portrait} size={46} />
                    <View style={{ flex: 1 }}>
                      <Txt f="heavy" size={11.5} color="#f5cf7b" upper>Thẻ {RARITY[sum.rewards.card.rarity]?.label ?? ''}</Txt>
                      <Txt f="displayHeavy" size={17} color="#ffffff">{sum.rewards.card.name}</Txt>
                    </View>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          <Card flat pad={16} style={{ borderRadius: 14, gap: 10 }} testID="summary-debrief">
            <BlockTitle title={`Sử quan chép · ${sum.debrief.title}`} icon={ScrollText} />
            {sum.debrief.paragraphs.map((p, i) => <Txt key={i} f="serif" size={17} style={{ lineHeight: 28 }}>{p}</Txt>)}
            <Txt f="bold" size={12} color={c.muc3} upper>Nguồn tham khảo</Txt>
            {sum.debrief.sources.map((src) => <SourceLine key={src.key} source={src} />)}
          </Card>

          <InfoNote>Phần sáng tạo trong trò chơi: {sum.debrief.fiction}</InfoNote>

          {sum.weak_objectives.length ? (
            <Card flat pad={14} style={{ borderRadius: 14, gap: 8 }}>
              <BlockTitle title="Nên ôn lại" icon={Target} />
              {sum.weak_objectives.map((w) => (
                <View key={w.objective} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <Txt size={14} style={{ flex: 1 }}>{w.text}</Txt><Txt f="bold" size={13} color={c.hoaChu}>{w.percent}% đúng</Txt>
                </View>
              ))}
              <Btn title="Ôn câu hỏi" icon={RotateCcw} tone="giay" size="sm" onPress={() => nav.go('cau-hoi', { c: null, s: null, v: null })} testID="summary-review" />
            </Card>
          ) : null}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {r.battle && r.battle.stars < 3 ? <Btn title="Đánh lại lấy 3 sao" icon={Swords} tone="giay" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tran' }, 'replace')} testID="summary-replay" style={{ flexGrow: 1 }} /> : null}
            <Btn title="Về bản đồ" icon={MapIcon} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: null, v: null }, 'replace')} testID="summary-map" style={{ flexGrow: 1 }} />
            {sum.next ? <Btn title={`Chặng tiếp theo: ${sum.next.title}`} icon={Play} tone="son" onPress={() => nav.go('chien-dich', { c: sum.next!.campaign_no, s: sum.next!.id, v: null }, 'replace')} testID="summary-next" style={{ flexGrow: 1 }} /> : null}
          </View>
        </>
      )}
      {reward && sum ? <RewardSheet completion={reward} title={sum.stage.title} onClose={() => { nav.setReward(null); nav.refresh(); }} /> : null}
    </SagaPage>
  );
};
