/**
 * Bước 2/5 · Học thẻ Binh thư – trò "Khắc ấn Binh thư" (03/12/2026). Người dùng xem bản phác ba phương án và chọn áp dụng theo phương án đề xuất;
 * thay thẻ lật tự bấm "Đã nhớ" (không biết em nhớ thật hay không, học xong thì không mở lại thẻ được).
 *   Đọc thẻ → thẻ úp lại (giấu cả tiêu đề vì tiêu đề có thể lộ đáp án) → điền một chỗ trống, không tính giờ.
 *   Đúng ngay lần đầu: ấn vàng. Sai: thẻ mở lại để đọc rồi chọn tiếp, đúng thì được ấn son. Máy chủ chấm và nhớ ấn; đáp án không gửi về trình duyệt.
 *   Đủ thẻ: màn hoàn thành có sao, phần thưởng, quyển Binh thư mở lại được từng thẻ, khắc lại để lấy ấn vàng, và đường vào Hội đồng quân sự.
 *   Khắc lại thẻ đã có ấn là trò "Bắt lỗi Rồng Con" (04/12/2026, phương án 2 của bản phác): Rồng Con kể lại thẻ bằng ba câu, em chỉ ra câu kể sai.
 * Chỉ học được sau khi nhận Quân lệnh và câu đủ 3 gợi ý ở bước 1.
 */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, Linking, Pressable, View, useWindowDimensions } from 'react-native';
import { ArrowRight, Check, ExternalLink, RotateCcw, ScrollText, Star, Swords } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { Flash, LoadState, SagaHeader, SagaPage, useFlash, useKeys, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { storyArt } from '@/components/portal/SagaOrder';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { Btn, Txt } from '@/components/ui';
import { useReduceMotion } from '@/hooks/use-motion';
import { play } from '@/lib/saga-sound';
import type { CardSealMark, LessonCard, LessonView, LoreCollect, StageDetail } from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };
type Step = 'read' | 'try' | 'sealed';

/** Màu ấn: vàng = đúng ngay lần đầu, son = đúng sau khi đọc lại */
const SEAL: Record<CardSealMark, { name: string; bg: string; line: string; ink: string }> = {
  vang: { name: 'ấn vàng', bg: S.gold, line: S.goldDeep, ink: '#3d2600' },
  son: { name: 'ấn son', bg: S.red, line: S.redDeep, ink: '#ffffff' },
};

/** Dấu ấn vuông nhỏ; chưa có ấn thì hiện số thứ tự thẻ */
const SealMark: React.FC<{ mark: CardSealMark | null; no: number; active?: boolean; size?: number }> = ({ mark, no, active = false, size = 46 }) => {
  const m = mark ? SEAL[mark] : null;
  return (
    <View accessible accessibilityLabel={`Thẻ ${no}: ${m ? m.name : active ? 'đang học' : 'chưa có ấn'}`} testID={`seal-slot-${no}`}
      style={{ width: size, height: size, borderRadius: size * 0.24, borderWidth: 3, borderColor: m ? m.line : active ? S.red : S.line2, backgroundColor: m ? m.bg : S.canvas, alignItems: 'center', justifyContent: 'center' }}>
      <Txt f="heavy" size={size * 0.33} color={m ? m.ink : S.ink}>{m ? 'ẤN' : no}</Txt>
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
      <Txt f="heavy" size={25} color={gold ? '#7a5200' : '#b3241a'}>{gold ? 'ẤN VÀNG' : 'ẤN SON'}</Txt>
    </Animated.View>
  );
};

/** Tranh cảnh dọc 4:5 đặt trong khung ngang: phần trăm chiều cao bỏ qua ở trên để thấy mũ trụ, thuyền, người chỉ huy */
const SCENE_TOP: Record<string, number> = { river: 8, march: 40, fleet: 51, 'bach-dang': 33 };

const CardPicture: React.FC<{ card: LessonCard; campaignNo: number; height: number }> = ({ card, campaignNo, height }) => {
  const art = storyArt({ art: card.pic ?? null }, campaignNo);
  const tall = art.fit === 'scene' && art.aspect < 1;
  return (
    <View style={{ height, backgroundColor: art.fit === 'map' ? '#efe2c8' : '#d4edf7', overflow: 'hidden' }}>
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
  <View testID="seal-reread" style={{ borderRadius: 16, borderWidth: 2, borderColor: S.line2, backgroundColor: '#fffdf6', padding: 14 }}><CardText card={card} title={19} /></View>
);

/** "Bắt lỗi Rồng Con": chỉ nhầm thì thẻ mở ra để so lại, chỉ đúng thì câu kể được sửa và thẻ đóng ấn */
const SlipGame: React.FC<{ card: LessonCard; lines: string[]; fix: LoreCollect['fix'] | null; mark: CardSealMark; wrong: string[]; picked: string; busy: boolean; wide: boolean; onPick: (id: string) => void; children: React.ReactNode }> = ({ card, lines, fix, mark, wrong, picked, busy, wide, onPick, children }) => (
  <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: wide ? 'flex-start' : 'stretch' }}>
    <BlockCard color={S.line2} bg="#fffdf6" style={{ flex: wide ? 1 : undefined, gap: 16 }} testID="slip-story">
      <View style={{ flexDirection: wide ? 'column' : 'row', alignItems: 'center', gap: wide ? 8 : 12 }}>
        <Image source={AVATAR_ART[fix ? 'rong-con-dang-yeu' : 'rong-con-vui']} style={{ width: wide ? 200 : 96, height: wide ? 200 : 96 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
        <View style={{ flex: wide ? undefined : 1, gap: 6 }} accessibilityLiveRegion="polite">
          <Txt f="displayHeavy" size={wide ? 22 : 18.5} color={S.ink} center={wide} accessibilityRole="header">{fix ? `À đúng rồi, là “${fix.right}”!` : `Tớ kể lại thẻ “${card.title}”, nhưng nhớ nhầm một chỗ.`}</Txt>
          <Txt f="semibold" size={16} color={S.muted} center={wide} style={{ lineHeight: 23 }}>
            {fix ? (mark === 'son' ? 'Cảm ơn em! Lần sau chỉ ra ngay câu sai là được ấn vàng.' : wrong.length ? 'Cảm ơn em! Ấn vàng vẫn là của em.' : 'Em dạy lại được cho tớ, vậy là em nhớ thẻ này rồi.')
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
  /** thẻ còn phải khắc của lượt này; null = theo tiến độ máy chủ gửi */
  const [queue, setQueue] = useState<string[] | null>(null);
  /** thẻ đã có ấn của lượt khắc lại: chơi "Bắt lỗi Rồng Con" thay cho câu điền cũ */
  const [slips, setSlips] = useState<string[]>([]);
  const [fix, setFix] = useState<LoreCollect['fix'] | null>(null);
  const [phase, setStep] = useState<Step>('read');
  const [wrong, setWrong] = useState<string[]>([]);
  /** lựa chọn vừa bấm: sáng lên ngay trong lúc máy chủ chấm, và là chữ điền vào câu khi đúng */
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();

  const view = data.data;
  const cards = view?.cards ?? [];
  const marks = seals ?? view?.seals ?? {};
  const lore = have ?? view?.lore ?? [];
  const todo = cards.filter((x) => !lore.includes(x.id));
  // kiểu thẻ lật cũ: em đã xem đủ thẻ nhưng chưa bấm hoàn thành, máy chủ chưa mở Hội đồng → khắc ấn từ thẻ đầu
  const deck = queue ?? (todo.length || view?.done ? todo : cards).map((x) => x.id);
  const card = cards.find((x) => x.id === deck[0]) ?? null;
  const slip = card && slips.includes(card.id) ? card.slip ?? null : null;
  const step: Step = slip && phase === 'read' ? 'try' : phase; // bắt lỗi thì vào thẳng câu đố, không đọc thẻ trước
  const ordered = detail.data ? (detail.data.steps.order ?? 'done') === 'done' : true;
  /** Máy tính: thẻ mở lại khi chọn sai hoặc đã đóng ấn. Điện thoại: thẻ ở trên khung câu hỏi nên giữ gấp, chữ cần đọc lại hiện ngay trong khung câu hỏi */
  const folded = step !== 'read' && (!wide || (step === 'try' && !wrong.length));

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
      setStep('sealed');
      play('reward');
      if (res.first_done) nav.refresh();
    } catch (e) {
      if ((e as { status?: number }).status === 401) session.expired();
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };
  const start = (): void => { if (card?.seal) { setStep('try'); play('tap'); } else void send(); };
  const turn = (ids: string[]): void => { setQueue(ids); setStep('read'); setWrong([]); setFix(null); play('tap'); };
  const next = (): void => turn(deck.slice(1));
  /** Khắc lại các thẻ chưa có ấn vàng; đủ ấn vàng rồi thì chơi lại cả quyển */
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
      <GameButton title={deck.length > 1 ? 'Thẻ tiếp theo' : 'Mở quyển Binh thư'} icon={ArrowRight} size="lg" onPress={next} testID="seal-next" style={{ alignSelf: 'stretch' }} />
    </>
  ) : null;

  return (
    <SagaPage testID="saga-lesson" max={1120}>
      <SagaHeader title={view ? view.stage.title : 'Học thẻ Binh thư'} subtitle={view ? `Bước 2/5 · Học thẻ Binh thư · ${view.stage.date_label}` : 'Bước 2/5 · Học thẻ Binh thư'}
        back={{ label: 'Thông tin chặng', hint: 'Về bảng thông tin chặng', onPress: () => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null }) }}
        actions={view ? <View style={{ flexDirection: 'row', gap: 8 }}>{cards.map((x, i) => <SealMark key={x.id} no={i + 1} mark={marks[x.id] ?? null} active={card?.id === x.id} />)}</View> : undefined} />
      {!view ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : !ordered && !view.done ? (
        <BlockCard style={{ gap: 10 }} testID="lesson-need-order">
          <Txt f="displayHeavy" size={20} color={S.ink}>Nhận Quân lệnh trước đã!</Txt>
          <Txt size={15} color={S.muted} style={{ lineHeight: 22 }}>Nghe Rồng Con kể nguồn gốc, bấm nhận lệnh và câu đủ 3 gợi ý cho Hội đồng quân sự rồi mới học thẻ nhé.</Txt>
          <GameButton title="Về bước 1: Quân lệnh" icon={ScrollText} onPress={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'lenh' }, 'replace')} testID="lesson-to-order" />
        </BlockCard>
      ) : card && slip ? (
        <SlipGame card={card} lines={slip.lines} fix={fix} mark={marks[card.id] ?? 'son'} wrong={wrong} picked={picked} busy={busy} wide={wide} onPick={(id) => { void send(id); }}><Flash text={flash} />{sealed}</SlipGame>
      ) : card ? (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: wide ? 'flex-start' : 'stretch' }}>
          {/* thẻ: đọc → úp lại khi thử sức → mở lại khi chọn sai hoặc đã đóng ấn */}
          <BlockCard pad={0} color={S.line2} bg="#fffdf6" style={{ flex: wide ? 1 : undefined, overflow: 'hidden' }} testID="seal-card">
            <CardPicture card={card} campaignNo={campaignNo} height={wide ? 250 : 180} />
            <View style={{ padding: 18, gap: 10 }}>
              {folded ? (
                <>
                  <Txt f="displayHeavy" size={22} color={S.ink} accessibilityRole="header">{step === 'sealed' ? card.title : 'Thẻ đã úp lại'}</Txt>
                  <Txt size={16} color={S.muted}>{step === 'sealed' ? 'Đã vào quyển Binh thư của em.' : 'Em còn nhớ không?'}</Txt>
                </>
              ) : <CardText card={card} title={23} />}
            </View>
          </BlockCard>

          <BlockCard style={{ flex: wide ? 1 : undefined, gap: 16 }} testID="seal-panel">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Image source={AVATAR_ART[step === 'sealed' ? 'rong-con-vui' : 'rong-con-hoc-gia']} style={{ width: 96, height: 96 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
              <Txt f="semibold" size={16.5} color={S.ink} style={{ flex: 1, lineHeight: 24 }} accessibilityLiveRegion="polite">
                {step === 'read' ? (card.seal ? 'Đọc kỹ thẻ này nhé. Lát nữa tớ úp thẻ lại rồi đố em một chỗ, đúng ngay lần đầu là được ấn vàng!' : 'Đọc kỹ thẻ này nhé.')
                  : step === 'try' ? (wrong.length ? 'Chưa đúng. Tớ mở lại thẻ rồi, em đọc rồi chọn lại nhé.' : 'Điền vào chỗ trống, không nhìn thẻ nha!')
                    : marks[card.id] === 'vang' ? 'Nhớ ngay lần đầu! Ấn vàng là của em.' : 'Đúng rồi! Thẻ này được đóng ấn son.'}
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
            {step === 'read' ? <GameButton title={card.seal ? 'Đọc xong, thử sức' : 'Đọc xong, đóng ấn'} icon={ArrowRight} size="lg" disabled={busy} onPress={start} testID="seal-start" style={{ alignSelf: 'stretch' }} /> : null}
            {sealed}
          </BlockCard>
        </View>
      ) : (
        <Finish view={view} marks={marks} detail={detail.data} campaignNo={campaignNo} wide={wide} onAgain={again}
          onCouncil={() => nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'luyen' }, 'replace')} />
      )}
    </SagaPage>
  );
};

/** Màn hoàn thành: sao, phần thưởng, quyển Binh thư mở lại được từng thẻ */
const Finish: React.FC<{ view: LessonView; marks: Record<string, CardSealMark | null>; detail: StageDetail | null; campaignNo: number; wide: boolean; onAgain: () => void; onCouncil: () => void }> = ({ view, marks, detail, campaignNo, wide, onAgain, onCouncil }) => {
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(view.cards[0]?.id ?? '');
  const n = view.cards.length;
  const gold = view.cards.filter((x) => marks[x.id] === 'vang').length;
  const sealed = view.cards.filter((x) => marks[x.id]).length;
  const stars = gold === n ? 3 : gold * 2 >= n ? 2 : sealed ? 1 : 0;
  const hints = Object.values(detail?.quan_lenh?.bag ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  const card = view.cards.find((x) => x.id === open) ?? view.cards[0];
  const tile = width >= 560 ? '47%' : '100%';
  const stat = (value: string, label: string) => (
    <View key={label} style={{ flex: 1, backgroundColor: '#6f1212', borderRadius: 14, paddingVertical: 10, alignItems: 'center' }}>
      <Txt f="heavy" size={21} color="#ffffff">{value}</Txt>
      <Txt f="semibold" size={13.5} color="#ffffff">{label}</Txt>
    </View>
  );
  const book = (
    <BlockCard key="book" color={S.line2} bg="#fffdf6" style={{ flex: wide ? 1.7 : undefined, gap: 14 }} testID="seal-book">
      <Txt f="displayHeavy" size={21} color={S.ink} accessibilityRole="header">Quyển Binh thư của em</Txt>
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
      <GameButton title="Vào Hội đồng quân sự" icon={Swords} tone="gold" size="lg" onPress={onCouncil} testID="lesson-finish" style={{ alignSelf: 'stretch' }} />
      <GameButton title={!sealed ? 'Khắc ấn các thẻ này' : gold < n ? 'Bắt lỗi Rồng Con để lấy ấn vàng' : 'Chơi Bắt lỗi Rồng Con'} icon={sealed ? RotateCcw : Check} tone="paper" size="sm" onPress={onAgain} testID="seal-again" style={{ alignSelf: 'stretch' }} />
      <Txt size={14} color="#f9e6d8" center>{`Trả lời đúng đủ ${detail?.council?.target ?? 6} câu, mỗi câu ${detail?.council?.limit_s ?? 10} giây.`}</Txt>
    </View>
  );
  // điện thoại thấy kết quả trước, máy tính thấy quyển Binh thư bên trái: thứ tự đọc luôn khớp thứ tự nhìn
  return <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: wide ? 'flex-start' : 'stretch' }} testID="lesson-done">{wide ? [book, result] : [result, book]}</View>;
};
