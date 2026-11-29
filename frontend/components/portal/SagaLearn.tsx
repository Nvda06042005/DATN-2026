/**
 * Hành trình Đông A – các bước học chính của vòng 5 bước trong mỗi chặng:
 *   - Bước 2/5 · Thám sử (LessonScreen): bản đồ cảnh có các điểm sáng; chạm để đọc thẻ Binh thư (Nhân vật, Địa thế, Thời cơ, Thế trận, Kế sách) kèm nguồn
 *     và bấm "Nhận thẻ vào Binh thư". Nhặt đủ thẻ thì Hội đồng quân sự mở.
 *   - Bước 3/5 · Hội đồng quân sự (PracticeScreen): năm mẫu câu hỏi (trắc nghiệm, quyết định chiến thuật, xếp trình tự, lật thẻ ghép cặp, chọn địa điểm)
 *     do máy chủ chấm; hiển thị dải thẻ Binh thư đã nhặt để tra cứu nhanh. Đạt ngưỡng thì sang Xuất trận (hoặc Sử quan tổng kết nếu chặng không có trận).
 *   - Bước 5/5 · Sử quan tổng kết (SummaryScreen): sao, bảng so sánh "Em và lịch sử", nhận xét của Tiểu Tướng, sử quan chép kèm nguồn, phần thưởng và chặng tiếp.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Pressable, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import {
  ArrowDown, ArrowUp, BookOpen, Box, Check, ChevronRight, Coins, Compass, Footprints, Hourglass, Lightbulb, Map as MapIcon, MapPin, MessageSquareText, Play, Puzzle, RotateCcw, ScrollText, Sparkles, Swords, Target, Users, X,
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
import type { AnswerOutcome, Choice, Completion, LessonCard, LessonView, LoreCollect, PracticeFinished, PracticeItem, PracticeSession, SagaMapInfo, StageDetail, StageSummary, StudyBoosterCode, StudyBoostersView } from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };
const backToStage = (nav: SagaNav, campaignNo: number, stageId: number) => ({ label: 'Thông tin chặng', hint: 'Về bảng thông tin chặng', onPress: () => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null }) });

// ---------------------------------------------------------------------- Bước 2/5 · Thám sử (nhặt thẻ Binh thư)
const LORE_ICON: Record<LessonCard['kind'], IconType> = { who: Users, where: MapPin, when: Hourglass, why: Compass, how: Swords };
const LORE_TAG_FALLBACK: Record<LessonCard['kind'], string> = { who: 'Nhân vật', where: 'Địa thế', when: 'Thời cơ', why: 'Thế trận', how: 'Kế sách' };
const LORE_SPOTS: Array<[number, number]> = [[0.20, 0.34], [0.56, 0.25], [0.80, 0.38], [0.30, 0.68], [0.76, 0.66], [0.46, 0.56]];

/** Vòng sáng nhịp nhàng quanh điểm Binh thư chưa nhặt (đứng yên khi bật giảm chuyển động) */
const SpotPulse: React.FC<{ color: string; size: number }> = ({ color, size }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    let a: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live || reduce) return;
      a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: false }));
      a.start();
    }).catch(() => undefined);
    return () => { live = false; a?.stop(); };
  }, [v]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: color,
      opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.72, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.65] }) }] }} />
  );
};

/** Bản đồ cảnh Thám sử: đồng bộ trọn vẹn với bộ 3 bản đồ chiến dịch Đông A của menu Học (giữ nguyên tỉ lệ, không cắt tiêu đề/chú thích) */
const LoreScene: React.FC<{ campaignNo: number; cards: LessonCard[]; have: Set<string>; onOpen: (i: number) => void }> = ({ campaignNo, cards, have, onOpen }) => {
  const { c } = useTheme();
  const mapRef = { image_key: `ban-do-khang-chien-${campaignNo}`, image_url: null, image_w: 1024, image_h: 717 };
  const bgMap = mapSource(mapRef);
  const { w: imgW, h: imgH } = mapSize(mapRef);
  const ratio = imgW / Math.max(1, imgH);
  const maxW = ratio < 1 ? 460 : 720;
  return (
    <View testID="lore-scene"
      style={{ width: '100%', maxWidth: maxW, alignSelf: 'center', aspectRatio: ratio, borderRadius: 16, overflow: 'hidden', borderWidth: 2, borderColor: '#d9c49e', backgroundColor: '#f3ebd8' }}>
      <Image source={bgMap} style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={`Bản đồ chiến dịch lần ${campaignNo}`} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', backgroundColor: 'rgba(24, 14, 6, 0.12)' }} />
      {cards.map((card, i) => {
        const [sx, sy] = LORE_SPOTS[i % LORE_SPOTS.length];
        const got = have.has(card.id);
        const Icon = LORE_ICON[card.kind] ?? BookOpen;
        const tag = card.tag ?? LORE_TAG_FALLBACK[card.kind] ?? card.kind_label;
        const size = 46;
        return (
          <View key={card.id} pointerEvents="box-none" style={{ position: 'absolute', left: `${sx * 100}%`, top: `${sy * 100}%`, marginLeft: -60, marginTop: -size / 2, width: 120, alignItems: 'center' }}>
            {!got ? <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', position: 'absolute' }}><SpotPulse color={c.logoGold} size={size} /></View> : null}
            <Pressable onPress={() => onOpen(i)} accessibilityRole="button" testID={`lore-spot-${card.id}`} hitSlop={4}
              accessibilityLabel={`Thẻ ${i + 1}: ${tag}, ${card.title}${got ? ', đã nhận' : ', chưa nhận'}`}
              style={({ pressed }) => ({
                width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
                backgroundColor: got ? '#1f8a4c' : c.son, borderWidth: 3, borderColor: got ? '#dcfce7' : c.logoGold, opacity: pressed ? 0.85 : 1,
              })}>
              {got ? <Check size={20} color="#ffffff" strokeWidth={3} /> : <Icon size={20} color="#ffffff" strokeWidth={2.4} />}
            </Pressable>
            <View pointerEvents="none" style={{ marginTop: 4, backgroundColor: 'rgba(255,253,248,0.96)', borderRadius: 6, borderWidth: 1, borderColor: '#e0d6c2', paddingHorizontal: 7, paddingVertical: 1 }}>
              <Txt f="bold" size={11} color={got ? '#1f7a3e' : c.logoInk} numberOfLines={1}>{tag}</Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
};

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

export const LessonScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 880;
  const data = useLoad<LessonView>(session, (t) => saga.lesson(t, stageId), [stageId]);
  const [have, setHave] = useState<Set<string> | null>(null);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const view = data.data;
  const owned = useMemo(() => have ?? new Set(view?.lore ?? (view?.done ? view.cards.map((x) => x.id) : [])), [have, view]);
  const total = view?.cards.length ?? 0;
  const done = Boolean(view) && (view!.done || (total > 0 && view!.cards.every((card) => owned.has(card.id))));

  const collect = async (i: number): Promise<void> => {
    const card = view?.cards[i];
    if (!card || busy) return;
    setBusy(true);
    try {
      const res: LoreCollect = await saga.collectLore(session.token, stageId, card.id);
      setHave(new Set(res.lore));
      play('reward');
      if (res.first_done) { toast(`Đủ ${res.total} thẻ Binh thư!${res.xp ? ` +${res.xp} KN.` : ''} Hội đồng quân sự đã mở.`); nav.refresh(); }
      else if (res.fresh) toast(`Đã nhận thẻ “${card.title}” (${res.lore.length}/${res.total})`);
      const nextUncollected = view!.cards.findIndex((x, k) => k !== i && !res.lore.includes(x.id));
      setOpenIdx(nextUncollected >= 0 ? nextUncollected : null);
    } catch (e) {
      if ((e as { status?: number }).status === 401) session.expired();
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };

  const nextOf = (i: number): number | null => {
    if (!view) return null;
    const after = view.cards.findIndex((x, j) => j > i && !owned.has(x.id));
    if (after >= 0) return after;
    const anyLeft = view.cards.findIndex((x, j) => j !== i && !owned.has(x.id));
    return anyLeft >= 0 ? anyLeft : i + 1 < total ? i + 1 : null;
  };

  const openCard = openIdx !== null && view ? view.cards[openIdx] ?? null : null;
  return (
    <SagaPage testID="saga-lesson" max={1120}>
      <SagaHeader
        title={view ? view.stage.title : 'Thám sử'}
        subtitle={view ? `Bước 2/5 · Thám sử · ${view.stage.place} · ${view.stage.date_label}` : 'Bước 2/5 · Thám sử'}
        back={backToStage(nav, campaignNo, stageId)}
        actions={view ? <Chip text={`${owned.size}/${total} thẻ`} icon={BookOpen} bg={done ? c.mocNhat : c.vangNhat} fg={done ? c.mocChu : c.vangChu} /> : undefined}
      />
      {!view ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ flex: wide ? 1.45 : undefined, alignSelf: 'stretch', gap: 12 }}>
            <Txt size={14} color={c.muc2} style={{ lineHeight: 20 }}>
              Chạm vào các điểm sáng trên bản đồ hoặc danh sách bên dưới để đọc thẻ Binh thư. Nhận đủ {total} thẻ thì Hội đồng quân sự mở.
            </Txt>
            <LoreScene campaignNo={campaignNo} cards={view.cards} have={owned} onOpen={setOpenIdx} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Meter value={total ? owned.size / total : 0} color="#1f8a4c" label={`Đã nhận ${owned.size}/${total} thẻ Binh thư`} style={{ flex: 1 }} />
              <Txt f="bold" size={13} color={done ? '#1f7a3e' : c.muc2}>{owned.size}/{total} thẻ</Txt>
            </View>
            <Flash text={flash} />
            <View style={{ gap: 8 }} testID="lore-list">
              {view.cards.map((card, i) => {
                const got = owned.has(card.id);
                const Icon = LORE_ICON[card.kind] ?? BookOpen;
                const tag = card.tag ?? LORE_TAG_FALLBACK[card.kind] ?? card.kind_label;
                return (
                  <Pressable key={card.id} onPress={() => setOpenIdx(i)} accessibilityRole="button" testID={`lore-card-${card.id}`}
                    accessibilityLabel={`${tag}: ${card.title}${got ? ', đã nhận' : ', chưa nhận'}`}
                    style={({ pressed }) => ({
                      flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 1,
                      borderColor: got ? '#1f8a4c' : c.adminLine, backgroundColor: got ? '#eef9f1' : c.the, opacity: pressed ? 0.88 : 1,
                    })}>
                    <View style={{ width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: got ? '#1f8a4c' : c.vangNhat }}>
                      {got ? <Check size={18} color="#ffffff" strokeWidth={3} /> : <Icon size={18} color={c.vangChu} />}
                    </View>
                    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Txt f="bold" size={11} color={got ? '#1f7a3e' : c.son} upper>{tag}</Txt>
                      <Txt f="bold" size={14.5} color={c.logoInk} numberOfLines={2}>{card.title}</Txt>
                    </View>
                    <ChevronRight size={18} color={c.muc3} />
                  </Pressable>
                );
              })}
            </View>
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
            {done ? (
              <Card flat pad={16} style={{ borderRadius: 14, gap: 10, backgroundColor: '#8d1919', borderColor: '#731414' }} testID="lesson-done">
                <Txt f="bold" size={11.5} color="#f5cf7b" upper>Đủ thẻ Binh thư</Txt>
                <Txt f="displayHeavy" size={20} color="#ffffff">Hội đồng quân sự đang chờ em</Txt>
                <Txt size={13.5} color="#f9e6d8" style={{ lineHeight: 20 }}>Dùng các thẻ vừa nhặt để trả lời câu hỏi và bàn kế sách cùng Hội đồng.</Txt>
                <Btn title="Vào Hội đồng quân sự" iconRight={ChevronRight} tone="giay" full onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'luyen' }, 'replace')} testID="lesson-finish" />
              </Card>
            ) : (
              <InfoNote>Mỗi thẻ ghi rõ nguồn sử liệu. Đọc kỹ phần Dữ kiện trong từng thẻ: Hội đồng quân sự sẽ hỏi đúng những điều đó.</InfoNote>
            )}
            {view.sources.length ? (
              <Card flat pad={14} style={{ borderRadius: 14, gap: 8 }}>
                <Txt f="bold" size={12} color={c.muc3} upper>Nguồn của chặng</Txt>
                {view.sources.map((src) => <SourceLine key={src.key} source={src} />)}
              </Card>
            ) : null}
          </View>
        </View>
      )}
      {openCard && openIdx !== null ? (
        <LoreSheet card={openCard} got={owned.has(openCard.id)} busy={busy} onClose={() => setOpenIdx(null)}
          onCollect={() => { void collect(openIdx); }}
          onNext={nextOf(openIdx) !== null ? () => setOpenIdx(nextOf(openIdx)) : null}
          onAsk={() => { setOpenIdx(null); nav.go('hoi', { c: null, s: null, v: null }); }} />
      ) : null}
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
  mode: 'practice' | 'review';
  item: PracticeItem;
  boosters: StudyBoostersView | null;
  streakShield?: boolean;
  disabled: boolean;
  onUse: (code: 'goi-y-50-50' | StudyBoosterCode) => void;
  onActivateXp: () => void;
}> = ({ mode, item, boosters, streakShield = false, disabled, onUse, onActivateXp }) => {
  const { c } = useTheme();
  if (!boosters) return null;
  const qtyOf = (code: StudyBoosterCode): number => boosters.items.find((x) => x.code === code)?.qty ?? 0;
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
    { code: 'goi-y-50-50', label: 'Gợi ý 50/50', qty: boosters.hints_50_50, done: (item.eliminated?.length ?? 0) >= 2, show: choiceLike },
    { code: 'luot-thu-lai', label: item.second_chance ? 'Khiên đang bật' : 'Cơ hội thứ 2', qty: qtyOf('luot-thu-lai'), active: Boolean(item.second_chance), show: choiceLike },
    { code: 'cuon-su-goi-mo', label: item.cue ? 'Đã mở gợi mở' : 'Sử gợi mở', qty: qtyOf('cuon-su-goi-mo'), done: Boolean(item.cue), show: true },
    { code: 'dong-bang-gio', label: '+30 giây', qty: qtyOf('dong-bang-gio'), show: mode === 'review' },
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
export const PracticeScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const { c } = useTheme();
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const loreData = useLoad<LessonView>(session, (t) => saga.lesson(t, stageId), [stageId]);
  const boosters = useLoad<StudyBoostersView>(session, (t) => saga.boosters(t), [stageId]);
  const [sess, setSess] = useState<PracticeSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState(0);
  const [outcome, setOutcome] = useState<AnswerOutcome | null>(null);
  const [step, setStep] = useState<AnswerOutcome | null>(null);
  const [finished, setFinished] = useState<PracticeFinished | null>(null);
  const [completed, setCompleted] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [peekCard, setPeekCard] = useState<LessonCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const [round, setRound] = useState(0);
  const restart = useRef(false);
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
    setLoading(true); setError(null); setOutcome(null); setStep(null); setFinished(null); setShowResult(false); setCompleted(false);
    saga.startPractice(session.token, stageId, restart.current).then((p) => { if (!live) return; restart.current = false; setSess(p); setCursor(Math.min(p.index, p.total - 1)); setLoading(false); }).catch((e) => {
      if (!live) return;
      if ((e as { status?: number }).status === 401) expired.current();
      setError(errorMessage(e)); setLoading(false);
    });
    return () => { live = false; };
  }, [session.token, stageId, round]);

  const item = sess?.items[cursor] ?? null;
  const answer = async (a: Record<string, unknown>): Promise<void> => {
    if (!sess || !item || busy) return;
    setBusy(true);
    try {
      const res = await saga.act<PracticeSession, AnswerOutcome, PracticeFinished>(session.token, sess.session_id, sess.seq, { type: 'answer', item_id: item.id, answer: a });
      setSess(res.view);
      if (res.outcome.detail?.shield_saved) {
        play('step');
        setFlash('Khiên Cơ Hội Thứ Hai đã đỡ lỗi! Phương án sai vừa chọn đã gạch bỏ — hãy suy nghĩ chọn lại nhé.');
      } else if (res.outcome.done) { setOutcome(res.outcome); if (item.kind !== 'pairs') play(res.outcome.correct ? 'right' : 'wrong'); } else setStep(res.outcome);
      if (res.finished) { setFinished(res.finished); if (res.finished.xp) nav.refresh(); }
      if (res.completion) setCompleted(true);
      if (res.completion?.first) nav.setReward({ stageId, completion: res.completion });
    } catch (e) {
      const status = (e as { status?: number }).status;
      if (status === 401) session.expired();
      else if (status === 409) setRound((n) => n + 1); // phiên đã đổi ở thẻ khác: tải lại trạng thái chuẩn
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };
  const useAid = async (code: 'goi-y-50-50' | StudyBoosterCode): Promise<void> => {
    if (!sess || !item || busy || outcome) return;
    const have = code === 'goi-y-50-50' ? (boosters.data?.hints_50_50 ?? 0) : (boosters.data?.items.find((x) => x.code === code)?.qty ?? 0);
    if (have <= 0) {
      setFlash('Em chưa có vật phẩm này — ghé Cửa hàng → Hỗ trợ để đổi bằng vàng nhé!');
      return;
    }
    setBusy(true);
    try {
      const res = await saga.act<PracticeSession, AnswerOutcome, PracticeFinished>(session.token, sess.session_id, sess.seq, { type: 'booster', item_id: item.id, booster: code });
      setSess(res.view);
      boosters.reload();
      play('step');
      setFlash(
        code === 'goi-y-50-50' ? 'Đã dùng Gợi ý 50/50 — loại bỏ bớt phương án sai!'
          : code === 'luot-thu-lai' ? 'Đã bật Khiên Cơ Hội Thứ Hai cho câu này!'
          : 'Đã mở Cuộn Sử Gợi Mở bên trên!',
      );
    } catch (e) {
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };
  const activateXp = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      const nextB = await saga.activateBooster(session.token, 'nhan-doi-kn');
      boosters.set(nextB);
      play('reward');
      setFlash('Đã kích hoạt Cổ Vũ Hào Khí: x2 điểm KN trong 15 phút!');
    } catch (e) {
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };
  const next = (): void => {
    if (!sess) return;
    setOutcome(null); setStep(null);
    if (finished) { setShowResult(true); play(finished.passed ? 'win' : 'lose'); return; }
    const i = sess.items.findIndex((it) => !it.done);
    setCursor(i < 0 ? sess.total - 1 : i);
  };
  const doneCount = sess?.items.filter((it) => it.done).length ?? 0;
  const d = detail.data;
  const hasBattle = Boolean(d?.battle);
  const hasWorld = Boolean(d?.has_world ?? (d?.steps.world && d.steps.world !== 'none'));
  const ownedLore = (loreData.data?.cards ?? []).filter((x) => loreData.data!.done || (loreData.data!.lore ?? []).includes(x.id));
  return (
    <SagaPage testID="saga-practice" max={920} scrollRef={scroller}>
      <SagaHeader
        title={sess?.stage ? sess.stage.title : 'Hội đồng quân sự'}
        subtitle={sess ? `Bước 3/5 · Hội đồng quân sự · cần đạt ${sess.pass_percent ?? 70}%` : 'Bước 3/5 · Hội đồng quân sự'}
        back={backToStage(nav, campaignNo, stageId)}
      />
      {!sess || !item ? <LoadState loading={loading} error={error} onRetry={() => setRound((n) => n + 1)} /> : showResult && finished ? (
        <Card flat pad={20} style={{ borderRadius: 14, alignItems: 'center', gap: 10 }} testID="practice-result">
          <Txt f="displayHeavy" size={26} color={finished.passed ? c.mocChu : c.sonChu} accessibilityRole="header">
            {finished.passed ? 'Hội đồng tán thành!' : 'Hội đồng chưa đồng ý'}
          </Txt>
          <StarRow n={finished.stars} size={30} />
          <Txt f="displayHeavy" size={40} color={c.logoInk}>{finished.percent}%</Txt>
          <Txt size={14} color={c.muc2} center>Đúng trọn vẹn {finished.right}/{finished.total} câu · cần đạt {finished.pass_percent}% · tốt nhất của em {finished.best}%</Txt>
          {finished.xp ? <Chip text={`+${finished.xp} điểm kinh nghiệm`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} style={{ alignSelf: 'center' }} /> : null}
          {!finished.passed ? <Txt size={14} color={c.muc2} center>Xem lại thẻ Binh thư rồi bàn lại. Các câu em trả lời sai đã được đưa vào mục Câu hỏi ôn tập.</Txt> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 6 }}>
            {finished.passed
              ? hasBattle && !completed
                ? <Btn title="Xuất trận" icon={Swords} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tran' }, 'replace')} testID="practice-to-battle" />
                : <Btn title="Sử quan tổng kết" icon={ScrollText} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tong-ket' }, 'replace')} testID="practice-to-summary" />
              : <Btn title="Xem lại thẻ Binh thư" icon={BookOpen} tone="son" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'hoc' }, 'replace')} testID="practice-to-lesson" />}
            <Btn title="Bàn lại" icon={RotateCcw} tone="giay" onPress={() => { restart.current = true; setRound((n) => n + 1); }} testID="practice-retry" />
            {finished.passed && hasWorld ? (
              <Btn title="Khám phá thêm (3D)" icon={Box} tone="giay" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'kham-pha' }, 'replace')} testID="practice-to-world" />
            ) : null}
          </View>
        </Card>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Chip text={`Câu ${cursor + 1}/${sess.total}`} bg={c.adminCanvas} fg={c.muc} />
            <Meter value={doneCount / sess.total} label={`Đã làm ${doneCount} trên ${sess.total} câu`} style={{ flex: 1, minWidth: 120 }} />
            <Chip text={item.kind_label} icon={item.kind === 'locate' ? MapIcon : item.kind === 'tactic' ? Swords : Puzzle} bg={c.adminCanvas} fg={c.muc2} />
          </View>
          <Card flat pad={16} style={{ borderRadius: 14, backgroundColor: '#2d2118', borderColor: '#3f2f22', gap: 4 }} testID={`practice-item-${item.kind}`}>
            <Txt f="bold" size={11.5} color="#f2c66d" upper>Hội đồng hỏi · {item.kind_label}</Txt>
            <Txt f="bold" size={18} color="#fff9ef" accessibilityRole="header" style={{ lineHeight: 26 }}>{item.prompt}</Txt>
          </Card>
          {!outcome ? <StudyAidBar mode="practice" item={item} boosters={boosters.data} disabled={busy} onUse={(code) => { void useAid(code); }} onActivateXp={() => { void activateXp(); }} /> : null}
          <ItemBody session={session} item={item} outcome={outcome} step={step} busy={busy} onAnswer={(a) => { void answer(a); }} />
          <Flash text={flash} />
          {outcome ? <Feedback outcome={outcome} kind={item.kind} onNext={next} nextLabel={finished ? 'Xem kết quả' : 'Câu tiếp'} /> : null}
          {ownedLore.length ? (
            <View style={{ gap: 8, marginTop: 4 }} testID="practice-lore">
              <Txt f="bold" size={13} color={c.logoInk}>Thẻ Binh thư em đang có ({ownedLore.length}) · bấm để tra nhanh</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {ownedLore.map((card, k) => {
                  const tag = card.tag ?? LORE_TAG_FALLBACK[card.kind] ?? card.kind_label;
                  return (
                    <Pressable key={card.id} onPress={() => setPeekCard(card)} accessibilityRole="button"
                      accessibilityLabel={`Tra nhanh thẻ ${tag}: ${card.title}`}
                      style={({ pressed }) => ({
                        flexGrow: 1, flexBasis: 140, maxWidth: 220, minHeight: 52, borderRadius: 10, padding: 10,
                        backgroundColor: ['#2f5563', '#8b1e1e', '#5b4632'][k % 3], opacity: pressed ? 0.86 : 1,
                      })}>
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
  const stats = useMemo(() => (sum ? [
    { label: 'Hội đồng quân sự', value: `${sum.result.knowledge_percent}%`, hint: `${sum.result.practice_tries} lượt`, icon: Users, color: c.mocChu, bg: c.mocNhat },
    ...(sum.result.battle ? [{ label: sum.result.battle.title ?? 'Xuất trận', value: `${sum.result.battle.stars} sao`, hint: `${num(sum.result.battle.score)} điểm`, icon: Swords, color: c.sonChu, bg: c.sonNhat }] : []),
    ...(sum.result.explore_hints || sum.result.explore_mistakes ? [{ label: 'Khám phá 3D', value: `${sum.result.explore_hints}/${sum.result.explore_mistakes}`, hint: 'gợi ý / sai', icon: Footprints, color: c.thuyChu, bg: c.thuyNhat }] : []),
  ] : []), [sum, c]);
  return (
    <SagaPage testID="saga-summary" max={960}>
      <SagaHeader title={sum ? sum.stage.title : 'Sử quan tổng kết'} subtitle={sum ? `Bước 5/5 · Sử quan tổng kết · ${sum.stage.place} · ${sum.stage.date_label}` : 'Bước 5/5 · Sử quan tổng kết'}
        back={{ label: 'Bản đồ chiến dịch', hint: 'Về bản đồ chiến dịch', onPress: () => nav.back('chien-dich', { c: campaignNo, s: null, v: null }) }} />
      {!sum ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <>
          <Card flat pad={16} style={{ borderRadius: 14, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <StarRow n={sum.result.stars} size={28} />
              <Txt f="displayHeavy" size={20} color={c.logoInk}>
                {sum.result.stars >= 3 ? 'Toàn thắng!' : sum.result.stars === 2 ? 'Thắng lợi' : 'Hoàn thành chặng'}
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {stats.map((st) => <Metric key={st.label} compact label={st.label} value={st.value} hint={st.hint} icon={st.icon} color={st.color} background={st.bg} />)}
            </View>
            {sum.battle_text ? <Txt size={14} color={c.muc2} style={{ lineHeight: 20 }}>{sum.battle_text}</Txt> : null}
          </Card>

          {sum.compare && sum.compare.length > 0 ? (
            <Card flat pad={0} style={{ borderRadius: 14, overflow: 'hidden' }} testID="summary-compare">
              <View style={{ padding: 14, paddingBottom: 10 }}>
                <BlockTitle title="Em và lịch sử" icon={Compass} />
              </View>
              {sum.compare.map((r, i) => (
                <View key={`${r.label}${i}`} style={{ padding: 14, gap: 8, borderTopWidth: 1, borderTopColor: c.adminLine }}
                  accessible accessibilityLabel={`${r.label}. Em: ${r.mine}. Lịch sử: ${r.history}. ${r.ok ? 'Giống lịch sử' : 'Khác lịch sử'}`}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Txt f="bold" size={12.5} color={c.muc2} upper style={{ flex: 1 }}>{r.label}</Txt>
                    <Chip text={r.ok ? 'Giống lịch sử' : 'Khác lịch sử'} bg={r.ok ? c.mocNhat : c.sonNhat} fg={r.ok ? c.mocChu : c.sonChu} />
                  </View>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt f="bold" size={11.5} color={c.son}>EM</Txt>
                      <Txt size={14} style={{ lineHeight: 20 }}>{r.mine}</Txt>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt f="bold" size={11.5} color={c.thuyChu}>LỊCH SỬ</Txt>
                      <Txt size={14} style={{ lineHeight: 20 }}>{r.history}</Txt>
                    </View>
                  </View>
                </View>
              ))}
            </Card>
          ) : null}

          {sum.comment ? (
            <Card flat pad={14} style={{ borderRadius: 14, gap: 6, backgroundColor: '#f3f8f9', borderColor: '#cfe0e5' }} testID="summary-comment">
              <Txt f="bold" size={12.5} color={c.thuyChu} upper>Tiểu Tướng nhận xét</Txt>
              <Txt size={14.5} style={{ lineHeight: 22 }}>{sum.comment}</Txt>
              {sum.comment_source ? <Txt size={12} color={c.muc3}>Đối chiếu: {sum.comment_source}</Txt> : null}
            </Card>
          ) : null}

          <Card flat pad={16} style={{ borderRadius: 14, gap: 10 }} testID="summary-debrief">
            <BlockTitle title={`Sử quan chép · ${sum.debrief.title}`} icon={ScrollText} />
            {sum.debrief.paragraphs.map((p, i) => <Txt key={i} f="serif" size={17} style={{ lineHeight: 28 }}>{p}</Txt>)}
            <Txt f="bold" size={12} color={c.muc3} upper>Nguồn tham khảo</Txt>
            {sum.debrief.sources.map((src) => <SourceLine key={src.key} source={src} />)}
          </Card>

          {sum.rewards ? (
            <Card flat pad={14} style={{ borderRadius: 14, gap: 8, backgroundColor: '#f5efe4', borderColor: '#e6decb' }} testID="summary-rewards">
              <Txt f="bold" size={14} color={c.logoInk}>Phần thưởng lần đầu của chặng</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <Chip text={`+${sum.rewards.xp} KN`} icon={Sparkles} bg={c.thongNhat} fg={c.thongChu} />
                <Chip text={`+${sum.rewards.gold} vàng`} icon={Coins} bg={c.vangNhat} fg={c.vangChu} />
              </View>
              {sum.rewards.card ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Portrait code={sum.rewards.card.portrait} size={46} />
                  <Txt f="semibold" size={13.5} style={{ flex: 1 }}>Thẻ nhân vật: {sum.rewards.card.name}</Txt>
                </View>
              ) : null}
            </Card>
          ) : null}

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
            {sum.next ? <Btn title={`Chặng tiếp theo: ${sum.next.title}`} icon={Play} tone="son" onPress={() => nav.go('chien-dich', { c: sum.next!.campaign_no, s: sum.next!.id, v: null }, 'replace')} testID="summary-next" /> : null}
            {sum.result.battle && sum.result.battle.stars < 3 ? <Btn title="Đánh lại lấy 3 sao" icon={Swords} tone="giay" onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'tran' }, 'replace')} testID="summary-replay" /> : null}
            <Btn title="Về bản đồ" icon={MapIcon} tone="giay" onPress={() => nav.go('chien-dich', { c: campaignNo, s: null, v: null }, 'replace')} testID="summary-map" />
          </View>
        </>
      )}
      {reward && sum ? <RewardSheet completion={reward} title={sum.stage.title} onClose={() => { nav.setReward(null); nav.refresh(); }} /> : null}
    </SagaPage>
  );
};
