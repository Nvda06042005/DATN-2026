/**
 * Bước 2/4 · Học thẻ kiến thức – trò đóng dấu thẻ (03/12/2026; tên cũ: "Khắc ấn Binh thư"). Người dùng xem bản phác ba phương án và chọn áp dụng theo phương án đề xuất;
 * thay thẻ lật tự bấm "Đã nhớ" (không biết em nhớ thật hay không, học xong thì không mở lại thẻ được).
 *   Đọc thẻ → thẻ úp lại (giấu cả tiêu đề vì tiêu đề có thể lộ đáp án) → điền một chỗ trống, không tính giờ.
 *   Đúng ngay lần đầu: dấu vàng. Sai: thẻ mở lại để đọc rồi chọn tiếp, đúng thì được dấu đỏ. Máy chủ chấm và nhớ dấu; đáp án không gửi về trình duyệt.
 *   Đủ thẻ: màn hoàn thành có sao, phần thưởng, các thẻ mở lại được, chơi lại để lấy dấu vàng, và đường sang bài quiz tổng 15 phút (09/12/2026: quiz tổng
 *   là phần thứ hai của bước 2, thay phần trả lời câu hỏi ở bước 3 cũ); qua quiz rồi thì sang bước 3 Vào trận đánh (chặng không có trận: bước 4 Xem kết quả).
 *   12/12/2026: Xếp diễn biến chuyển vào cuối video của bước 1, chặng còn bốn bước; đầu trang là `StageBar`, cuối trang `StepNav`.
 *   Chơi lại thẻ đã có dấu là trò "Bắt lỗi Rồng Con" (04/12/2026, phương án 2 của bản phác): Rồng Con kể lại thẻ bằng ba câu, em chỉ ra câu kể sai.
 * Chỉ học được sau khi nhận nhiệm vụ và câu đủ 3 gợi ý ở bước 1.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Linking, Pressable, View, useWindowDimensions } from 'react-native';
import { ArrowRight, Check, ExternalLink, Heart, RotateCcw, ScrollText, Star, Swords, Timer, Trophy } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { Flash, LoadState, SagaPage, reveal, useFlash, useKeys, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { storyArt } from '@/components/portal/SagaOrder';
import { StageBar, StepNav } from '@/components/portal/SagaSteps';
import { BlockCard, GameButton, HEART, STUDENT as S } from '@/components/portal/StudentDesign';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { Btn, Chip, Txt } from '@/components/ui';
import { useReduceMotion } from '@/hooks/use-motion';
import { play } from '@/lib/saga-sound';
import type { CardSealMark, LessonCard, LessonView, LoreCollect, SagaHome, StageDetail } from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };
type Step = 'read' | 'try' | 'sealed';

/** Màu dấu: vàng = đúng ngay lần đầu, đỏ (`son`) = đúng sau khi đọc lại */
const SEAL: Record<CardSealMark, { name: string; bg: string; line: string; ink: string }> = {
  vang: { name: 'dấu vàng', bg: S.gold, line: S.goldDeep, ink: '#3d2600' },
  son: { name: 'dấu đỏ', bg: S.red, line: S.redDeep, ink: '#ffffff' },
};

/** Con dấu vuông nhỏ; chưa có dấu thì hiện số thứ tự thẻ */
const SealMark: React.FC<{ mark: CardSealMark | null; no: number; active?: boolean; size?: number }> = ({ mark, no, active = false, size = 46 }) => {
  const m = mark ? SEAL[mark] : null;
  return (
    <View accessible accessibilityLabel={`Thẻ ${no}: ${m ? m.name : active ? 'đang học' : 'chưa có dấu'}`} testID={`seal-slot-${no}`}
      style={{ width: size, height: size, borderRadius: size * 0.24, borderWidth: 3, borderColor: m ? m.line : active ? S.red : S.line2, backgroundColor: m ? m.bg : S.canvas, alignItems: 'center', justifyContent: 'center' }}>
      {m ? <Check size={size * 0.5} color={m.ink} strokeWidth={3.5} /> : <Txt f="heavy" size={size * 0.33} color={S.ink}>{no}</Txt>}
    </View>
  );
};

/** Con dấu đóng xuống khi trả lời đúng */
const Stamp: React.FC<{ mark: CardSealMark; still: boolean }> = ({ mark, still }) => {
  const drop = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) { drop.setValue(1); return; }
    Animated.spring(drop, { toValue: 1, friction: 5, tension: 130, useNativeDriver: false }).start();
  }, [drop, still]);
  const gold = mark === 'vang';
  return (
    <Animated.View testID={`seal-stamp-${mark}`} accessibilityLiveRegion="polite" style={{ alignSelf: 'center', opacity: drop.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
      transform: [{ rotate: '-7deg' }, { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [2, 1] }) }], borderWidth: 5, borderRadius: 14, borderColor: SEAL[mark].line, paddingHorizontal: 22, paddingVertical: 8 }}>
      <Txt f="heavy" size={25} color={gold ? '#7a5200' : '#b3241a'}>{gold ? 'DẤU VÀNG' : 'DẤU ĐỎ'}</Txt>
    </Animated.View>
  );
};

/** Tranh cảnh dọc 4:5 đặt trong khung ngang: phần trăm chiều cao bỏ qua ở trên để thấy mũ trụ, thuyền, người chỉ huy */
const SCENE_TOP: Record<string, number> = { river: 8, march: 40, fleet: 51, 'bach-dang': 33 };

const CardPicture: React.FC<{ card: LessonCard; campaignNo: number; height: number }> = ({ card, campaignNo, height }) => {
  const art = storyArt({ art: card.pic ?? null }, campaignNo);
  const tall = art.fit === 'scene' && art.aspect < 1;
  return (
    <View style={{ height, backgroundColor: art.fit === 'map' ? '#dceef5' : '#d4edf7', overflow: 'hidden' }}>
      <Image source={art.src} accessibilityIgnoresInvertColors resizeMode={art.fit === 'scene' ? 'cover' : 'contain'}
        style={tall ? { width: '100%', height: 'auto', aspectRatio: art.aspect, transform: [{ translateY: `-${SCENE_TOP[card.pic ?? ''] ?? 34}%` }] } : { width: '100%', height: '100%' }} />
    </View>
  );
};

const CardText: React.FC<{ card: LessonCard; title: number; source?: boolean }> = ({ card, title, source = false }) => (
  <View style={{ gap: 10 }}>
    <Txt f="displayHeavy" size={title} color={S.ink} accessibilityRole="header">{card.title}</Txt>
    <Txt f="serif" size={18} color={S.ink} style={{ lineHeight: 28 }}>{card.body}</Txt>
    {card.facts.map((f) => (
      <View key={f.label} style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Txt f="bold" size={14.5} color={S.muted}>{f.label}:</Txt>
        <Txt f="bold" size={14.5} color={S.ink} style={{ flexShrink: 1 }}>{f.value}</Txt>
      </View>
    ))}
    {source && card.source?.url ? <Btn title="Mở nguồn" icon={ExternalLink} tone="giay" size="sm" label={`Mở nguồn của thẻ ${card.title}`} onPress={() => { void Linking.openURL(card.source!.url!); }} style={{ alignSelf: 'flex-start' }} /> : null}
  </View>
);

/** Viền và nền của nút lựa chọn; kết quả luôn kèm chữ (gạch ngang, "Câu này đúng", "Đã sửa"), không chỉ bằng màu */
const OPTION = { open: [S.line2, S.white], checking: [S.goldDeep, S.goldSoft], wrong: [S.red, S.mint], fine: [S.line2, S.paper2], fixed: [S.greenDeep, S.greenSoft] } as const;

/** Nút lựa chọn của cả hai trò; `no` cũng là phím tắt */
const SealOption: React.FC<{ id: string; no: number; label: string; tone: keyof typeof OPTION; disabled: boolean; onPress: () => void; children: React.ReactNode }> = ({ id, no, label, tone, disabled, onPress, children }) => (
  <Pressable testID={id} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 56, borderRadius: 16, borderWidth: 2, borderBottomWidth: pressed ? 2 : 5, marginTop: pressed ? 3 : 0, borderColor: OPTION[tone][0], backgroundColor: OPTION[tone][1], flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 })}>
    <Txt f="heavy" size={15} color={S.muted} style={{ width: 11 }}>{no}</Txt>
    <View style={{ flex: 1 }}>{children}</View>
    {tone === 'checking' ? <ActivityIndicator size="small" color={S.goldDeep} accessibilityLabel="Đang chấm" /> : null}
  </Pressable>
);

/** Chữ của thẻ để đọc lại */
const Reread: React.FC<{ card: LessonCard }> = ({ card }) => (
  <View testID="seal-reread" style={{ borderRadius: 16, borderWidth: 2, borderColor: S.line2, backgroundColor: '#ffffff', padding: 14 }}><CardText card={card} title={19} /></View>
);

/** "Bắt lỗi Rồng Con": chỉ nhầm thì thẻ mở ra để so lại, chỉ đúng thì câu kể được sửa và thẻ được đóng dấu */
const SlipGame: React.FC<{ card: LessonCard; lines: string[]; fix: LoreCollect['fix'] | null; mark: CardSealMark; wrong: string[]; picked: string; busy: boolean; wide: boolean; onPick: (id: string) => void; children: React.ReactNode }> = ({ card, lines, fix, mark, wrong, picked, busy, wide, onPick, children }) => (
  <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: wide ? 'flex-start' : 'stretch' }}>
    <BlockCard color={S.line2} bg="#ffffff" style={{ flex: wide ? 1 : undefined, gap: 16 }} testID="slip-story">
      <View style={{ flexDirection: wide ? 'column' : 'row', alignItems: 'center', gap: wide ? 8 : 12 }}>
        <Image source={AVATAR_ART[fix ? 'rong-con-dang-yeu' : 'rong-con-vui']} style={{ width: wide ? 200 : 96, height: wide ? 200 : 96 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
        <View style={{ flex: wide ? undefined : 1, gap: 6 }} accessibilityLiveRegion="polite">
          <Txt f="displayHeavy" size={wide ? 22 : 18.5} color={S.ink} center={wide} accessibilityRole="header">{fix ? `À đúng rồi, là “${fix.right}”!` : `Tớ kể lại thẻ “${card.title}”, nhưng nhớ nhầm một chỗ.`}</Txt>
          <Txt f="semibold" size={16} color={S.muted} center={wide} style={{ lineHeight: 23 }}>
            {fix ? (mark === 'son' ? 'Cảm ơn em! Lần sau chỉ ra ngay câu sai là được dấu vàng.' : wrong.length ? 'Cảm ơn em! Dấu vàng vẫn là của em.' : 'Em dạy lại được cho tớ, vậy là em nhớ thẻ này rồi.')
              : wrong.length ? 'Câu đó tớ kể đúng mà. Em đọc lại thẻ rồi chọn câu khác nhé.' : 'Em chỉ giúp tớ câu nào sai nhé.'}
          </Txt>
        </View>
      </View>
      {wide && (fix || wrong.length) ? <Reread card={card} /> : null}
    </BlockCard>
    <BlockCard style={{ flex: wide ? 1 : undefined, gap: 14 }} testID="slip-panel">
      {lines.map((line, i) => {
        const id = String(i), told = wrong.includes(id), fixed = Boolean(fix) && picked === id;
        const [before, after] = fixed ? line.split(fix!.said) : [line, ''];
        return (
          <SealOption key={id} id={`slip-line-${id}`} no={i + 1} tone={fixed ? 'fixed' : told ? 'fine' : busy && picked === id ? 'checking' : 'open'} disabled={busy || told || Boolean(fix)} onPress={() => onPick(id)}
            label={fixed ? `Đã sửa: ${before}${fix!.right}${after}` : told ? `${line} Câu này đúng` : line}>
            <Txt f="bold" size={17} color={S.ink} style={{ lineHeight: 25 }}>{before}{fixed ? <Txt f="heavy" size={17} color={S.greenInk} style={{ textDecorationLine: 'underline' }}>{fix!.right}</Txt> : null}{after}</Txt>
            {told || fixed ? <Txt f="bold" size={14} color={fixed ? S.greenInk : S.muted}>{fixed ? 'Đã sửa' : 'Câu này đúng'}</Txt> : null}
          </SealOption>
        );
      })}
      {!wide && wrong.length && !fix ? <Reread card={card} /> : null}
      {children}
    </BlockCard>
  </View>
);

export const LessonScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const still = useReduceMotion();
  const { width } = useWindowDimensions();
  const wide = width >= 880;
  const data = useLoad<LessonView>(session, (t) => saga.lesson(t, stageId), [stageId]);
  const detail = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const [seals, setSeals] = useState<Record<string, CardSealMark | null> | null>(null);
  const [have, setHave] = useState<string[] | null>(null);
  /** thẻ còn phải học của lượt này; null = theo tiến độ máy chủ gửi */
  const [queue, setQueue] = useState<string[] | null>(null);
  /** thẻ đã có dấu của lượt chơi lại: chơi "Bắt lỗi Rồng Con" thay cho câu điền cũ */
  const [slips, setSlips] = useState<string[]>([]);
  const [fix, setFix] = useState<LoreCollect['fix'] | null>(null);
  const [phase, setStep] = useState<Step>('read');
  const [wrong, setWrong] = useState<string[]>([]);
  /** lựa chọn vừa bấm: sáng lên ngay trong lúc máy chủ chấm, và là chữ điền vào câu khi đúng */
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState(false);
  const [gain, setGain] = useState(0);
  const [flash, setFlash] = useFlash();

  const view = data.data;
  const cards = view?.cards ?? [];
  const marks = seals ?? view?.seals ?? {};
  const lore = have ?? view?.lore ?? [];
  const todo = cards.filter((x) => !lore.includes(x.id));
  // kiểu thẻ lật cũ: em đã xem đủ thẻ nhưng chưa bấm hoàn thành, máy chủ chưa mở bước 3 → học từ thẻ đầu
  const deck = queue ?? (todo.length || view?.done ? todo : cards).map((x) => x.id);
  const card = cards.find((x) => x.id === deck[0]) ?? null;
  const slip = card && slips.includes(card.id) ? card.slip ?? null : null;
  const step: Step = slip && phase === 'read' ? 'try' : phase; // bắt lỗi thì vào thẳng câu đố, không đọc thẻ trước
  const ordered = detail.data ? (detail.data.steps.order ?? 'done') === 'done' : true;
  /** Máy tính: thẻ mở lại khi chọn sai hoặc đã đóng dấu. Điện thoại: thẻ ở trên khung câu hỏi nên giữ gấp, chữ cần đọc lại hiện ngay trong khung câu hỏi */
  const folded = step !== 'read' && (!wide || (step === 'try' && !wrong.length));
  // điện thoại (09/12/2026): nút "Thẻ tiếp theo" nằm cuối trang nên thẻ mới hiện ra khi trang còn cuộn ở dưới, đầu thẻ khuất sau thanh đầu.
  // Sang thẻ mới thì cuộn lên cho thấy đầu thẻ; úp thẻ để đố (thẻ ngắn lại) thì cho thấy Rồng Con và câu điền; xong lượt thì cho thấy màn hoàn thành.
  // reveal chỉ cuộn khi đầu phần đó đang khuất phía trên: màn đủ cao thì không cuộn.
  const shownKey = !view ? null : !card ? 'done' : `${card.id}:${slip ? 'slip' : step === 'read' ? 'read' : 'try'}`;
  useEffect(() => {
    if (!shownKey) return undefined;
    const target = shownKey === 'done' ? 'lesson-done' : shownKey.endsWith(':read') ? 'seal-card' : shownKey.endsWith(':slip') ? 'slip-story' : 'seal-panel';
    const t = setTimeout(() => { reveal(target, 'top', still); }, 60);
    return () => clearTimeout(t);
  }, [shownKey, still]);

  const send = async (answer?: string): Promise<void> => {
    if (!card || busy) return;
    setBusy(true);
    setPicked(answer ?? '');
    try {
      const res = await saga.collectLore(session.token, stageId, card.id, slip ? { line: Number(answer) } : answer ? { answer } : {});
      if (res.correct === false) { setWrong((w) => [...w, answer!]); play('wrong'); return; }
      setFix(res.fix ?? null);
      setQueue(deck); // giữ nguyên lượt đang chơi: thẻ vừa xong còn ở lại để hiện con dấu
      setHave(res.lore);
      setSeals({ ...marks, [card.id]: res.seal });
      setGain(res.heart_gain ?? 0);
      if (res.hearts) nav.patchHud({ hearts: res.hearts });
      setStep('sealed');
      play('reward');
      if (res.first_done) { nav.refresh(); detail.reload(); }
    } catch (e) {
      if ((e as { status?: number }).status === 401) session.expired();
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };
  const start = (): void => { if (card?.seal) { setStep('try'); play('tap'); } else void send(); };
  const turn = (ids: string[]): void => { setQueue(ids); setStep('read'); setWrong([]); setFix(null); play('tap'); };
  const next = (): void => turn(deck.slice(1));
  /** Chơi lại các thẻ chưa có dấu vàng; đủ dấu vàng rồi thì chơi lại mọi thẻ */
  const again = (): void => {
    const rest = cards.filter((x) => marks[x.id] !== 'vang');
    const list = rest.length ? rest : cards;
    setSlips(list.filter((x) => x.slip && marks[x.id]).map((x) => x.id));
    turn(list.map((x) => x.id));
  };
  useKeys((k) => {
    if (!card) return;
    if (k === 'Enter' || k === ' ') { if (step === 'read') start(); else if (step === 'sealed') next(); } else if (step === 'try') {
      const id = slip ? (slip.lines[Number(k) - 1] ? String(Number(k) - 1) : undefined) : card.seal?.options[Number(k) - 1]?.id;
      if (id && !wrong.includes(id)) void send(id);
    }
  }, Boolean(card) && !busy);

  const sealed = card && step === 'sealed' ? (
    <>
      <Stamp key={card.id} mark={marks[card.id] ?? 'son'} still={still} />
      {gain ? <Chip text={`+${gain} tim`} icon={Heart} bg="#fde7ee" fg={HEART} style={{ alignSelf: 'center' }} /> : null}
      <GameButton title={deck.length > 1 ? 'Thẻ tiếp theo' : 'Xem các thẻ của em'} icon={ArrowRight} size="lg" onPress={next} testID="seal-next" style={{ alignSelf: 'stretch' }} />
    </>
  ) : null;

  return (
    <SagaPage testID="saga-lesson" max={1120}>
      <StageBar session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={2} detail={detail.data} note={view ? `${cards.length} thẻ · rồi quiz tổng` : undefined}
        actions={view ? <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }} testID="seal-marks">{cards.map((x, i) => <SealMark key={x.id} no={i + 1} mark={marks[x.id] ?? null} active={card?.id === x.id} />)}</View> : undefined} />
      {!view ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : !ordered && !view.done ? (
        <BlockCard style={{ gap: 10 }} testID="lesson-need-order">
          <Txt f="displayHeavy" size={20} color={S.ink}>Em nghe kể chuyện trước nhé!</Txt>
          <Txt size={15} color={S.muted} style={{ lineHeight: 22 }}>Nghe Rồng Con kể, nhận nhiệm vụ và câu đủ 3 gợi ý thì mới học thẻ được.</Txt>
          <GameButton title="Về bước 1: Nghe kể chuyện" icon={ScrollText} onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'lenh' }, 'replace')} testID="lesson-to-order" />
        </BlockCard>
      ) : card && slip ? (
        <SlipGame card={card} lines={slip.lines} fix={fix} mark={marks[card.id] ?? 'son'} wrong={wrong} picked={picked} busy={busy} wide={wide} onPick={(id) => { void send(id); }}><Flash text={flash} />{sealed}</SlipGame>
      ) : card ? (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: wide ? 'flex-start' : 'stretch' }}>
          {/* thẻ: đọc → úp lại khi thử sức → mở lại khi chọn sai hoặc đã đóng dấu */}
          <BlockCard pad={0} color={S.line2} bg="#ffffff" style={{ flex: wide ? 1 : undefined, overflow: 'hidden' }} testID="seal-card">
            <CardPicture card={card} campaignNo={campaignNo} height={wide ? 250 : 180} />
            <View style={{ padding: 18, gap: 10 }}>
              {folded ? (
                <>
                  <Txt f="displayHeavy" size={22} color={S.ink} accessibilityRole="header">{step === 'sealed' ? card.title : 'Thẻ đã úp lại'}</Txt>
                  <Txt size={16} color={S.muted}>{step === 'sealed' ? 'Thẻ này là của em rồi.' : 'Em còn nhớ không?'}</Txt>
                </>
              ) : <CardText card={card} title={23} />}
            </View>
          </BlockCard>

          <BlockCard style={{ flex: wide ? 1 : undefined, gap: 16 }} testID="seal-panel">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Image source={AVATAR_ART[step === 'sealed' ? 'rong-con-vui' : 'rong-con-hoc-gia']} style={{ width: 96, height: 96 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
              <Txt f="semibold" size={16.5} color={S.ink} style={{ flex: 1, lineHeight: 24 }} accessibilityLiveRegion="polite">
                {step === 'read' ? (card.seal ? 'Đọc kỹ thẻ này nhé. Lát nữa tớ úp thẻ lại rồi đố em, đúng ngay lần đầu là được dấu vàng!' : 'Đọc kỹ thẻ này nhé.')
                  : step === 'try' ? (wrong.length ? 'Chưa đúng. Tớ mở lại thẻ rồi, em đọc rồi chọn lại nhé.' : 'Điền vào chỗ trống, không nhìn thẻ nha!')
                    : marks[card.id] === 'vang' ? 'Nhớ ngay lần đầu! Dấu vàng là của em.' : 'Đúng rồi! Thẻ này được đóng dấu đỏ.'}
              </Txt>
            </View>
            {!wide && step === 'try' && wrong.length ? <Reread card={card} /> : null}
            {card.seal && step !== 'read' ? (
              <Txt f="bold" size={20} color={S.ink} style={{ lineHeight: 31 }} testID="seal-sentence">
                {card.seal.before}
                <Txt f="heavy" size={20} color={step === 'sealed' ? S.greenDeep : S.deep}>{(step === 'sealed' && card.seal.options.find((o) => o.id === picked)?.text) || '………'}</Txt>
                {card.seal.after}
              </Txt>
            ) : null}
            {step === 'try' ? card.seal?.options.map((o, i) => {
              const bad = wrong.includes(o.id);
              return (
                <SealOption key={o.id} id={`seal-option-${o.id}`} no={i + 1} tone={bad ? 'wrong' : busy && picked === o.id ? 'checking' : 'open'} disabled={busy || bad} label={bad ? `${o.text}, chưa đúng` : o.text} onPress={() => { void send(o.id); }}>
                  <Txt f="bold" size={17.5} color={S.ink} style={{ textDecorationLine: bad ? 'line-through' : 'none' }}>{o.text}</Txt>
                </SealOption>
              );
            }) : null}
            <Flash text={flash} />
            {step === 'read' ? <GameButton title={card.seal ? 'Đọc xong, thử sức' : 'Đọc xong, đóng dấu'} icon={ArrowRight} size="lg" disabled={busy} onPress={start} testID="seal-start" style={{ alignSelf: 'stretch' }} /> : null}
            {sealed}
          </BlockCard>
        </View>
      ) : (
        <Finish view={view} marks={marks} detail={detail.data} campaignNo={campaignNo} wide={wide} hearts={nav.home?.hud.hearts} onAgain={again}
          onQuiz={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'luyen' }, 'replace')}
          onNext={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: detail.data?.steps.battle === 'none' ? 'tong-ket' : 'tran' }, 'replace')} />
      )}
      <StepNav session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={2} detail={detail.data} />
    </SagaPage>
  );
};

/** Màn hoàn thành: sao, phần thưởng, các thẻ mở lại được */
const Finish: React.FC<{ view: LessonView; marks: Record<string, CardSealMark | null>; detail: StageDetail | null; campaignNo: number; wide: boolean; hearts?: SagaHome['hud']['hearts']; onAgain: () => void; onQuiz: () => void; onNext: () => void }> = ({ view, marks, detail, campaignNo, wide, hearts, onAgain, onQuiz, onNext }) => {
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(view.cards[0]?.id ?? '');
  const n = view.cards.length;
  const gold = view.cards.filter((x) => marks[x.id] === 'vang').length;
  const sealed = view.cards.filter((x) => marks[x.id]).length;
  const stars = gold === n ? 3 : gold * 2 >= n ? 2 : sealed ? 1 : 0;
  const hints = Object.values(detail?.quan_lenh?.bag ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  const card = view.cards.find((x) => x.id === open) ?? view.cards[0];
  const tile = width >= 560 ? '47%' : '100%';
  const out = Boolean(hearts?.enabled && !hearts.current); // hết tim: chơi lại thẻ để lấy tim là việc chính
  const passed = detail?.steps.practice === 'done';
  const quiz = detail?.quiz ?? { total: 10, pass: 6, limit_s: 900 };
  const stat = (value: string, label: string) => (
    <View key={label} style={{ flex: 1, backgroundColor: '#6f1212', borderRadius: 14, paddingVertical: 10, alignItems: 'center' }}>
      <Txt f="heavy" size={21} color="#ffffff">{value}</Txt>
      <Txt f="semibold" size={13.5} color="#ffffff">{label}</Txt>
    </View>
  );
  const book = (
    <BlockCard key="book" color={S.line2} bg="#ffffff" style={{ flex: wide ? 1.7 : undefined, gap: 14 }} testID="seal-book">
      <Txt f="displayHeavy" size={21} color={S.ink} accessibilityRole="header">Các thẻ của em</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {view.cards.map((x, i) => (
          <Pressable key={x.id} testID={`seal-reopen-${x.id}`} accessibilityRole="button" accessibilityState={{ selected: x.id === card.id }} accessibilityLabel={`Mở lại thẻ ${x.title}`} onPress={() => setOpen(x.id)}
            style={{ flexGrow: 1, flexBasis: tile, borderRadius: 16, borderWidth: 3, borderColor: x.id === card.id ? S.red : S.line2, backgroundColor: S.white, overflow: 'hidden' }}>
            <CardPicture card={x} campaignNo={campaignNo} height={100} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 }}>
              <SealMark no={i + 1} mark={marks[x.id] ?? null} size={34} />
              <Txt f="bold" size={15.5} color={S.ink} numberOfLines={2} style={{ flex: 1 }}>{x.title}</Txt>
            </View>
          </Pressable>
        ))}
      </View>
      <View testID="seal-open-card"><CardText card={card} title={19} source /></View>
    </BlockCard>
  );
  const result = (
    <View key="result" style={{ flex: wide ? 1 : undefined, backgroundColor: '#8d1919', borderRadius: 22, padding: 20, gap: 14, alignItems: 'center' }}>
      <Image source={AVATAR_ART['rong-con-dang-yeu']} style={{ width: 138, height: 138 }} resizeMode="contain" accessibilityLabel="Rồng Con vui mừng" />
      {sealed ? (
        <View accessible accessibilityLabel={`${stars} trên 3 sao học thẻ`} testID="seal-stars" style={{ flexDirection: 'row', gap: 6 }}>
          {[1, 2, 3].map((i) => <Star key={i} size={42} color={i <= stars ? S.gold : '#c25a52'} fill={i <= stars ? S.gold : 'transparent'} strokeWidth={2} />)}
        </View>
      ) : null}
      <Txt f="displayHeavy" size={23} color="#ffffff" center>{sealed === n ? `Em đã thuộc cả ${n} thẻ!` : `Em đã học đủ ${n} thẻ`}</Txt>
      <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
        {stat(`+${view.reward_xp ?? 10}`, 'kinh nghiệm')}
        {hints ? stat(String(hints), 'gợi ý mang theo') : null}
      </View>
      {passed ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#6f1212', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'stretch' }} testID="lesson-quiz-passed">
            <Check size={18} color="#ffe08a" strokeWidth={3} />
            <Txt f="bold" size={14.5} color="#ffffff" style={{ flex: 1 }}>Em đã qua bài quiz tổng · cao nhất {detail?.practice.best ?? 0}%</Txt>
          </View>
          {detail?.steps.battle === 'none'
            ? <GameButton title="Sang bước 4: Xem kết quả" icon={Trophy} tone="gold" size="lg" onPress={onNext} testID="lesson-to-next" style={{ alignSelf: 'stretch' }} />
            : <GameButton title="Sang bước 3: Vào trận đánh" icon={Swords} tone="gold" size="lg" onPress={onNext} testID="lesson-to-next" style={{ alignSelf: 'stretch' }} />}
          <GameButton title="Làm lại quiz tổng" icon={RotateCcw} tone="paper" size="sm" onPress={onQuiz} testID="lesson-finish" style={{ alignSelf: 'stretch' }} />
        </>
      ) : (
        <>
          <Txt f="semibold" size={14.5} color="#ffffff" center>Tiếp theo: bài quiz tổng {quiz.total} câu trong {Math.round(quiz.limit_s / 60)} phút. Đúng từ {quiz.pass} câu là qua.</Txt>
          <GameButton title="Làm bài quiz tổng" icon={Timer} tone={out ? 'paper' : 'gold'} size={out ? 'sm' : 'lg'} onPress={onQuiz} testID="lesson-finish" style={{ alignSelf: 'stretch' }} />
        </>
      )}
      {hearts?.enabled && hearts.current < hearts.max ? <Txt f="semibold" size={14.5} color="#ffffff" center testID="seal-hearts">Em có {hearts.current}/{hearts.max} tim. Chơi lại, mỗi thẻ đúng được 1 tim.</Txt> : null}
      <GameButton title={!sealed ? 'Đóng dấu các thẻ này' : gold < n ? 'Bắt lỗi Rồng Con để lấy dấu vàng' : 'Chơi Bắt lỗi Rồng Con'} icon={sealed ? RotateCcw : Check} tone={out ? 'gold' : 'paper'} size={out ? 'lg' : 'sm'} onPress={onAgain} testID="seal-again" style={{ alignSelf: 'stretch' }} />
    </View>
  );
  // điện thoại thấy kết quả trước, máy tính thấy các thẻ bên trái: thứ tự đọc luôn khớp thứ tự nhìn
  return <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: wide ? 'flex-start' : 'stretch' }} testID="lesson-done">{wide ? [book, result] : [result, book]}</View>;
};
