/**
 * Hành trình Đông A – hai mục ngoài bản đồ:
 *   - "Thách đấu" (04/12/2026, thay Câu hỏi ôn tập, Tư liệu và Kỳ thi): hai bạn cùng lớp trả lời cùng một bộ câu, ai nhiều điểm hơn thì thắng; không có bạn nào rảnh thì
 *     đấu với Rồng Con. Bài kiểm tra thầy cô tổ chức nằm cuối trang này. Máy chủ chọn câu, giữ giờ, chấm điểm và trao thưởng.
 *     Đầu trang có ô "Thi cùng lớp" (05/12/2026): nhập mã PIN thầy cô chiếu để vào phòng thi đấu trực tiếp (SagaLive.tsx).
 *   - "Bộ thẻ": thẻ nhân vật đã mở và huy chương (bảng xếp hạng tuần đã chuyển sang Nhiệm vụ).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Coins, Lock, Map as MapIcon, Play, Sparkles, Swords } from 'lucide-react-native';
import * as game from '@/api/gameApi';
import * as saga from '@/lib/saga-api';
import { WRAP_BALANCE } from '@/components/admin/kit';
import { StudentExams } from '@/components/admin/LibraryExams';
import type { Session } from '@/components/auth';
import { BlockTitle, Board, LoadState, Medal, PLATE, Portrait, RARITY, SagaHeader, SagaPage, SourceLine, StarRow, num, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { TimedQuestion, useShowFeedback, useTimedRun } from '@/components/portal/SagaLearn';
import { LiveJoin, LiveReviewScreen, LiveRoom } from '@/components/portal/SagaLive';
import { FramedAvatar } from '@/components/portal/SagaLook';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { Btn, Card, Chip, EmptyState, InfoNote, Inset, Sheet, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { play } from '@/lib/saga-sound';
import type { BadgeItem } from '@/types/gamification';
import type { CardAlbum, DuelFinished, DuelResult, DuelSession, DuelsView, SagaCard } from '@/types/saga';

// ---------------------------------------------------------------------- "Thách đấu"
/** Thách một bạn (`opponent`), nhận lời thách (`duel`) hoặc đấu với Rồng Con (để trống) */
interface DuelStart { opponent?: number; duel?: number }
const RESULT: Record<DuelResult, { text: string; bg: string; fg: string; title: (name: string) => string }> = {
  win: { text: 'Thắng', bg: '#dcfce7', fg: '#166534', title: () => 'Em thắng rồi!' },
  lose: { text: 'Thua', bg: '#fee2e2', fg: '#991b1b', title: (name) => `${name} thắng ván này` },
  draw: { text: 'Hòa', bg: '#fff4d3', fg: '#6b4a07', title: (name) => `Em hòa với ${name}` },
  waiting: { text: 'Chờ bạn', bg: '#e0f2fe', fg: '#075985', title: (name) => `Chờ ${name} trả lời nhé!` },
};

/** Một ván đấu. Ván chỉ được mở một lần; tải lại giữa chừng thì lấy lại đúng ván đó, không mở ván khác */
const DuelFight: React.FC<{ session: Session; nav: SagaNav; start: DuelStart; onExit: () => void }> = ({ session, nav, start, onExit }) => {
  const opened = useRef<number | null>(null);
  const q = useTimedRun<DuelSession, DuelFinished>(session, async () => {
    const run = opened.current ? await saga.session<DuelSession>(session.token, opened.current) : await saga.startDuel(session.token, start);
    opened.current = run.session_id;
    if (run.status !== 'active') onExit();
    return run;
  }, 'duel', (res) => { if (res.finished) nav.refresh(); });
  const { run, finished, over } = q;
  const scroller = useShowFeedback(q.outcome);
  useEffect(() => { if (over && finished) play(finished.result === 'lose' ? 'lose' : 'win'); }, [over, finished]);
  const score = (name: string, points: number | null, color: string): React.ReactElement => (
    <View style={{ alignItems: 'center', minWidth: 110, maxWidth: 190 }}>
      <Txt f="heavy" size={40} color={color}>{points === null ? '?' : num(points)}</Txt>
      <Txt f="bold" size={15} color={S.muted} numberOfLines={1}>{name}</Txt>
    </View>
  );
  return (
    <SagaPage testID="saga-duel" max={920} scrollRef={scroller}>
      <SagaHeader title={run ? `Đấu với ${run.duel.name}` : 'Thách đấu'} back={{ label: 'Thách đấu', hint: 'Về trang Thách đấu, ván đang đấu được giữ lại', onPress: onExit }} />
      {!run ? <LoadState loading={!q.error} error={q.error} onRetry={() => q.reload()} /> : over && finished ? (
        <BlockCard pad={24} style={{ alignItems: 'center', gap: 16 }} testID="duel-result">
          <Txt f="heavy" size={26} color={RESULT[finished.result].fg} center accessibilityRole="header">{RESULT[finished.result].title(finished.name)}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            {score('Em', finished.points, S.red)}
            <Swords size={30} color={S.muted} />
            {score(finished.name, finished.theirs, S.ink)}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {finished.xp ? <Chip text={`+${finished.xp} điểm`} icon={Sparkles} bg="#fff4d3" fg="#6b4a07" /> : null}
            {finished.gold ? <Chip text={`+${finished.gold} vàng`} icon={Coins} bg="#fff7ed" fg="#9a3412" /> : null}
          </View>
          <GameButton title="Đấu ván khác" icon={Swords} onPress={onExit} testID="duel-done" style={{ alignSelf: 'center' }} />
        </BlockCard>
      ) : (
        <Board>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }} testID="duel-progress">
            <Txt f="heavy" size={16}>Câu {Math.min(run.total, q.outcome ? run.index : run.index + 1)}/{run.total}</Txt>
            <Chip text={`${num(run.points)} điểm`} icon={Sparkles} bg="#fff4d3" fg="#6b4a07" />
          </View>
          <TimedQuestion session={session} q={q} />
        </Board>
      )}
    </SagaPage>
  );
};

const ROOM = 11;
export const DuelScreen: React.FC<{ session: Session; nav: SagaNav; pin?: string | null; onPinUsed?: () => void }> = ({ session, nav, pin, onPinUsed }) => {
  const { c } = useTheme();
  const [round, setRound] = useState(0);
  const [fight, setFight] = useState<DuelStart | null>(null);
  const [exam, setExam] = useState(false);
  const [all, setAll] = useState(false);
  // "Thi cùng lớp": phòng thi đấu thầy cô tổ chức (vào bằng mã PIN) hoặc xem lại một trận đã thi
  const [live, setLive] = useState<{ room: number } | { review: number } | null>(null);
  const data = useLoad<DuelsView>(session, saga.duels, [round]);
  if (fight) return <DuelFight session={session} nav={nav} start={fight} onExit={() => { setFight(null); setRound((n) => n + 1); nav.refresh(); }} />;
  if (live && 'room' in live) return <LiveRoom session={session} roomId={live.room} onExit={() => { setLive(null); nav.refresh(); }} onReview={(id) => setLive({ review: id })} />;
  if (live) return <LiveReviewScreen session={session} roomId={live.review} onBack={() => setLive(null)} />;
  const d = data.data;
  const ready = d?.mates.filter((m) => m.ready) ?? [];
  const later = (d?.mates.length ?? 0) - ready.length;
  const dragon = (size: number): React.ReactElement => <Image source={AVATAR_ART['rong-con-vui']} style={{ width: size, height: size }} resizeMode="contain" />;
  const rival = (key: string, face: React.ReactNode, name: string, note: string, waiting: boolean, start: DuelStart): React.ReactElement => (
    <BlockCard key={key} pad={14} style={{ flexGrow: 1, flexBasis: 160, maxWidth: 230, alignItems: 'center', gap: 8 }} testID={`rival-${key}`}>
      <View style={{ height: 62, justifyContent: 'center' }}>{face}</View>
      <View style={{ alignItems: 'center' }}>
        <Txt f="heavy" size={15} center numberOfLines={1}>{name}</Txt>
        <Txt size={13} color={S.muted}>{note}</Txt>
      </View>
      <GameButton title={waiting ? 'Chờ bạn' : 'Thách đấu'} label={waiting ? `Đang chờ ${name} trả lời` : `Thách đấu ${name}`} size="sm" tone={waiting ? 'paper' : 'red'} disabled={waiting} onPress={() => { play('tap'); setFight(start); }} style={{ alignSelf: 'center' }} />
    </BlockCard>
  );
  return (
    <SagaPage testID="saga-duels">
      {exam ? null : (
        <>
          <SagaHeader title="Thách đấu" subtitle={d ? `Trả lời ${d.size} câu, ai nhiều điểm hơn thì thắng.` : undefined}
            actions={d?.learned ? <Chip text={d.rewards_left ? `Hôm nay còn ${d.rewards_left} ván có thưởng` : 'Hôm nay em nhận đủ thưởng rồi'} icon={Sparkles} bg="#fff4d3" fg="#6b4a07" /> : undefined} />
          <LiveJoin session={session} pin={pin} onPinUsed={onPinUsed} onEnter={(id) => setLive({ room: id })} onReview={(id) => setLive({ review: id })} />
          {!d ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : !d.learned ? (
            <EmptyState title="Học chặng đầu tiên rồi hãy thách đấu nhé!" action={<GameButton title="Vào học" icon={Play} onPress={() => nav.go('chien-dich')} testID="duel-learn" />} />
          ) : (
            <>
              {d.active || d.invites.length ? (
                <View style={{ gap: 10 }} testID="duel-invites">
                  {[...(d.active ? [{ ...d.active, now: true }] : []), ...d.invites.map((v) => ({ ...v, now: false }))].map((v) => (
                    <BlockCard key={v.id} pad={14} color={S.red} bg="#fff6ee" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Swords size={26} color={S.red} />
                      <Txt f="heavy" size={16} style={{ flex: 1 }}>{v.now ? `Em đang đấu dở với ${v.name}` : `${v.name} thách đấu em!`}</Txt>
                      <GameButton title={v.now ? 'Đấu tiếp' : 'Nhận lời'} size="sm" onPress={() => { play('tap'); setFight(v.now ? {} : { duel: v.id }); }} testID={`duel-accept-${v.id}`} />
                    </BlockCard>
                  ))}
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }} testID="duel-rivals">
                {rival('rong-con', dragon(62), 'Rồng Con', 'Lúc nào cũng rảnh', false, {})}
                {(all ? ready : ready.slice(0, ROOM)).map((m) => rival(String(m.id), <FramedAvatar name={m.name} uri={m.avatar_url} preset={m.avatar} size={54} />, m.name, `Cấp ${m.level}`, m.waiting, { opponent: m.id }))}
              </View>
              {!all && ready.length > ROOM ? <Btn title={`Xem thêm ${ready.length - ROOM} bạn`} tone="giay" onPress={() => setAll(true)} style={{ alignSelf: 'center' }} testID="duel-more" /> : null}
              {later ? <Txt size={14} color={c.muc2} style={[PLATE, { alignSelf: 'flex-start' }]}>{later} bạn chưa học chung chặng nào với em nên chưa đấu được.</Txt> : null}
              {d.history.length ? (
                <BlockCard pad={14} testID="duel-history">
                  <Txt f="heavy" size={16} accessibilityRole="header">Ván gần đây</Txt>
                  {d.history.slice(0, 5).map((h, i) => (
                    <View key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderTopWidth: i ? 1 : 0, borderTopColor: S.line }}>
                      <Txt f="bold" size={15} style={{ flex: 1 }} numberOfLines={1}>{h.name}</Txt>
                      <Txt f="semibold" size={14} color={S.muted}>{num(h.mine)} – {h.theirs === null ? '?' : num(h.theirs)}</Txt>
                      <Chip text={RESULT[h.result].text} bg={RESULT[h.result].bg} fg={RESULT[h.result].fg} />
                    </View>
                  ))}
                </BlockCard>
              ) : null}
            </>
          )}
        </>
      )}
      <StudentExams session={session} onPlaying={setExam} />
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- "Bộ thẻ": thẻ nhân vật, huy chương
/** Cụm từ ngắn đi liền một dòng (“Mở ở chặng / Hội nghị Bình Than”), tên chặng dài thì xuống dòng bình thường */
const keepTogether = (name: string): string => (name.length <= 20 ? name.replace(/ /g, '\u00a0') : name);
const HeroCard: React.FC<{ card: SagaCard; onPress: () => void; latest?: boolean; testID?: string }> = ({ card, onPress, latest, testID }) => {
  const { c } = useTheme();
  const r = RARITY[card.rarity] ?? RARITY.common;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} testID={testID}
      accessibilityLabel={card.owned ? `Thẻ ${card.name}, ${card.title}, độ hiếm ${r.label.toLowerCase()}` : `Thẻ ${card.name} chưa mở${card.stage_title ? `: hoàn thành chặng ${card.stage_title}` : ''}`}
      style={({ pressed }) => ({ flexGrow: 1, flexBasis: 150, maxWidth: 220, minWidth: 140, borderRadius: 12, borderWidth: latest ? 2 : 1, borderColor: latest ? c.son : c.adminLine, backgroundColor: pressed ? c.adminCanvas : c.the, padding: 10, gap: 6, alignItems: 'center' })}>
      <Portrait code={card.portrait} size={104} locked={!card.owned} />
      <Txt f="bold" size={14} center numberOfLines={2}>{card.name}</Txt>
      {/* không cắt chữ; luôn chừa chỗ hai dòng để nhãn bên dưới thẳng hàng */}
      <Txt size={13} color={c.muc3} center style={[{ minHeight: 38 }, WRAP_BALANCE]}>{card.owned ? card.title : card.stage_title ? `${keepTogether('Mở ở chặng')} ${keepTogether(card.stage_title)}` : 'Chưa mở'}</Txt>
      {card.owned ? <Chip text={r.label} bg={r.soft} fg={r.main} style={{ alignSelf: 'center' }} /> : <Chip text="Chưa mở" icon={Lock} bg={c.dichNhat} fg={c.dich} style={{ alignSelf: 'center' }} />}
      {latest ? <Txt f="bold" size={11} color={c.son} upper>Thẻ mới nhất</Txt> : null}
    </Pressable>
  );
};

const CardDetail: React.FC<{ card: SagaCard; onClose: () => void; onStage: () => void }> = ({ card, onClose, onStage }) => {
  const { c } = useTheme();
  const r = RARITY[card.rarity] ?? RARITY.common;
  return (
    <Sheet open onClose={onClose} title={card.name} subtitle={`${card.title}${card.years ? ` · ${card.years}` : ''}`}
      footer={<View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
        {card.stage_id ? <Btn title="Tới chặng" icon={MapIcon} tone="giay" onPress={onStage} testID="card-stage" /> : null}
        <Btn title="Đóng" tone="son" onPress={onClose} testID="card-close" />
      </View>}>
      <View style={{ gap: 12 }} testID="card-detail">
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Portrait code={card.portrait} size={110} locked={!card.owned} />
          <View style={{ flex: 1, gap: 6 }}>
            {card.owned ? <Chip text={r.label} bg={r.soft} fg={r.main} /> : <Chip text="Chưa mở" icon={Lock} bg={c.dichNhat} fg={c.dich} />}
            {card.stage_title ? <Txt size={13} color={c.muc2}>{card.owned ? 'Mở ở chặng' : 'Hoàn thành chặng'} “{card.stage_title}”{card.owned ? '' : ' để mở thẻ'}</Txt> : null}
            {card.owned ? <StarRow n={r.stars} max={5} size={14} /> : null}
          </View>
        </View>
        {card.owned ? (
          <>
            {card.intro ? <Txt size={15}>{card.intro}</Txt> : null}
            {card.role_text ? <Inset style={{ gap: 4 }}><Txt f="bold" size={12} color={c.muc3} upper>Trong cuộc kháng chiến</Txt><Txt size={15}>{card.role_text}</Txt></Inset> : null}
            {card.quote ? <View style={{ borderLeftWidth: 3, borderLeftColor: c.son, paddingLeft: 12, gap: 2 }}><Txt f="serifItalic" size={18}>“{card.quote.replace(/ \/ /g, '\n')}”</Txt>{card.quote_source ? <Txt size={12} color={c.muc3}>{card.quote_source}</Txt> : null}</View> : null}
            {card.source ? <SourceLine source={{ title: card.source, publisher: 'Tranh chân dung trên thẻ là hình minh họa cách điệu, không phải chân dung lịch sử', url: card.source_url ?? null, note: null }} /> : null}
          </>
        ) : (
          <Txt size={15}>Thẻ này còn khóa. Phần giới thiệu nhân vật sẽ mở cùng thẻ khi em hoàn thành chặng.</Txt>
        )}
      </View>
    </Sheet>
  );
};

export const CollectionScreen: React.FC<{ session: Session; nav: SagaNav }> = ({ session, nav }) => {
  const { c } = useTheme();
  const album = useLoad<CardAlbum>(session, saga.cards, []);
  const badges = useLoad<BadgeItem[]>(session, (t) => game.gameBadges(t).catch((e) => { if ((e as { status?: number }).status === 401) throw e; return []; }), []);
  const [open, setOpen] = useState<SagaCard | null>(null);
  const latest = album.data?.latest_code ?? null;
  const medals = useMemo(() => {
    const list = badges.data ?? [];
    return [...list.filter((b) => b.code.startsWith('saga-')), ...list.filter((b) => !b.code.startsWith('saga-') && b.earned)].slice(0, 8);
  }, [badges.data]);
  return (
    <SagaPage testID="saga-collection" max={1320}>
      <SagaHeader title="Bộ thẻ nhân vật" subtitle={album.data ? `Đã mở ${album.data.owned}/${album.data.total} thẻ. Xong một chặng là mở thẻ của chặng đó.` : undefined} />
      {!album.data ? <LoadState loading={album.loading} error={album.error} onRetry={album.reload} /> : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {album.data.cards.map((card) => <HeroCard key={card.code} card={card} latest={card.code === latest} onPress={() => setOpen(card)} testID={card.code === latest ? 'card-latest' : `card-${card.code}`} />)}
        </View>
      )}
      {medals.length ? (
        <Card flat pad={14} style={{ borderRadius: 12, gap: 10 }}>
          <BlockTitle title="Huy chương" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {medals.map((m) => (
              <View key={m.id} accessible accessibilityLabel={`Huy chương ${m.name}: ${m.earned ? 'đã đạt' : 'chưa đạt'}. ${m.description ?? ''}`} style={{ alignItems: 'center', width: 90, gap: 2 }}>
                <Medal code={m.code} size={52} earned={m.earned} />
                <Txt f="semibold" size={12} color={m.earned ? c.muc : c.muc3} center numberOfLines={2}>{m.name}</Txt>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
      <InfoNote style={PLATE}>Hình trên thẻ là tranh minh họa cách điệu của trò chơi, không phải chân dung lịch sử.</InfoNote>
      {open ? <CardDetail card={open} onClose={() => setOpen(null)} onStage={() => { const cd = open; setOpen(null); if (cd.stage_id && cd.campaign_no) nav.go('chien-dich', { c: cd.campaign_no, s: cd.stage_id, v: null }); }} /> : null}
    </SagaPage>
  );
};
