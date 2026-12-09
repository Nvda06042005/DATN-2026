/**
 * Thách đấu · "Thi cùng lớp" (05/12/2026, người dùng: "làm tiếp phần thách đấu và làm mã PIN do thầy cô tổ chức"):
 * học sinh vào phòng thi đấu trực tiếp của thầy cô bằng mã PIN 6 số rồi trả lời cùng cả lớp. Máy chủ (/api/live, kênh /api/live/ws)
 * đã có từ Sprint 8; trang học sinh cũ bị xóa ngày 15/11/2026, đây là phần giao diện dựng lại theo kiểu trang học sinh hiện tại.
 *   - LiveJoin (đầu trang Thách đấu): nhập mã PIN → xem phòng → chọn hình (và biệt danh nếu thầy cô cho đổi) → phòng chờ.
 *     Phòng đã khóa thì xin vào và chờ thầy cô duyệt. Em đã ở trong phòng thì có nút Vào lại; trận đã thi thì xem lại từng câu.
 *   - LiveRoom: phòng chờ → câu hỏi (đồng hồ theo giờ máy chủ, đáp án có hình khối ▲ ◆ ● ■ như màn chiếu; thầy cô ẩn câu hỏi trên máy
 *     học sinh thì chỉ còn nút hình – màu) → kết quả câu (đúng / sai, điểm, hạng) → bục vinh quang. Rời tab khi đang trả lời thì thầy cô được báo.
 * Máy chủ giữ giờ, chấm điểm và trao thưởng; trang này chỉ hiển thị và gửi đáp án.
 */
import React, { useEffect, useState } from 'react';
import { Platform, TextInput, View } from 'react-native';
import { Check, DoorOpen, Hourglass, Lock, Send, Sparkles, Trophy, WifiOff, X } from 'lucide-react-native';
import * as live from '@/api/liveApi';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { BossPanel, LiveAvatar, LiveAvatarPicker, LiveBoard, LiveChoice, LiveCountdown, LivePodium, LiveShapeButton } from '@/components/portal/LiveKit';
import { MediaView } from '@/components/portal/Media';
import { QuestionInput, buildAnswer, initialDraft, keyLines, ready, type Draft } from '@/components/portal/QuizPlayer';
import { Board, LoadState, SagaHeader, SagaPage, num, reveal, useLoad } from '@/components/portal/SagaKit';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { Btn, Chip, Field, InfoNote, Spinner, Txt } from '@/components/ui';
import { FONT } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/use-motion';
import { liveDeviceId, useLiveRoom, useRemaining } from '@/hooks/use-live-room';
import type { PlayQuestion } from '@/types/learning';
import { LIVE_AVATARS, LIVE_MODE_TEXT, type LiveLookup, type LiveOptionView, type LiveView } from '@/types/live';

const PIN = /^[0-9]{6}$/;
const CHOICE = ['single', 'multiple', 'truefalse', 'poll'];

// ---------------------------------------------------------------------- vào phòng bằng mã PIN
export const LiveJoin: React.FC<{ session: Session; pin?: string | null; onPinUsed?: () => void; onEnter: (roomId: number) => void; onReview: (roomId: number) => void }> = ({ session, pin, onPinUsed, onEnter, onReview }) => {
  const [code, setCode] = useState(pin && PIN.test(pin) ? pin : '');
  const [found, setFound] = useState<LiveLookup | null>(null);
  const [nick, setNick] = useState('');
  const [avatar, setAvatar] = useState<string>(LIVE_AVATARS[session.user.id % LIVE_AVATARS.length]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rooms = useLoad(session, live.openRooms, []);
  const past = useLoad(session, live.myMatches, []);

  const fail = (e: unknown): void => { if ((e as { status?: number }).status === 401) session.expired(); setError(errorMessage(e)); };
  const join = async (value: string, info: LiveLookup): Promise<void> => {
    setBusy(true); setError(null);
    try {
      // vào lại phòng cũ thì giữ nguyên tên, hình; phòng dùng tên theo hồ sơ thì không gửi biệt danh
      const res = await live.joinRoom(session.token, { pin: value, ...(info.mine || info.profile_names ? {} : { nickname: nick.trim() }), ...(info.mine ? {} : { avatar }), device_id: liveDeviceId() });
      onEnter(res.room_id);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const look = async (value = code): Promise<void> => {
    if (!PIN.test(value) || busy) return;
    setBusy(true); setError(null);
    try {
      const info = await live.lookupPin(session.token, value);
      if (info.mine) { setBusy(false); await join(value, info); return; }
      setFound(info); setNick(info.suggested);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const ask = async (): Promise<void> => {
    setBusy(true); setError(null);
    try { const r = await live.requestEntry(session.token, code); setFound((f) => (f ? { ...f, request: { status: r.status } } : f)); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const reset = (): void => { setFound(null); setCode(''); setError(null); };

  // mở từ đường dẫn có ?pin=: xem phòng ngay; mã chỉ dùng một lần để quay về Thách đấu không bị đưa lại vào phòng.
  // Xóa mã sau khi tra xong: lúc đổi đường dẫn, màn cũ có thể dựng ô này trước khi bị thay bằng màn mới
  useEffect(() => {
    if (!pin || !PIN.test(pin)) return;
    setCode(pin); setFound(null);
    void look(pin).finally(() => onPinUsed?.());
  }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps
  // đang chờ thầy cô duyệt: hỏi lại mỗi 5 giây (máy chủ giới hạn 20 lần mỗi phút)
  const waiting = Boolean(found?.locked && found.request?.status === 'pending');
  useEffect(() => {
    if (!waiting) return undefined;
    const t = setInterval(() => { live.lookupPin(session.token, code).then((info) => setFound((f) => (f ? info : f))).catch(() => undefined); }, 5000);
    return () => clearInterval(t);
  }, [waiting, code, session.token]);

  const blocked = Boolean(found?.locked && found.request?.status !== 'approved');
  const resume = (rooms.data ?? []).filter((r) => r.joined);
  const others = (rooms.data ?? []).filter((r) => !r.joined).slice(0, 2);
  return (
    <BlockCard pad={16} style={{ gap: 12 }} testID="live-join">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <DoorOpen size={24} color={S.red} />
        <View style={{ flex: 1 }}>
          <Txt f="heavy" size={18} accessibilityRole="header">Thi cùng lớp</Txt>
          <Txt size={14} color={S.muted}>Thầy cô chiếu mã PIN trên bảng, em nhập vào đây.</Txt>
        </View>
      </View>
      {resume.map((r) => (
        <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 2, borderColor: S.red, backgroundColor: '#fff6ee' }} testID={`live-resume-${r.id}`}>
          <Txt f="bold" size={15} style={{ flex: 1 }}>Em đang ở phòng “{r.title}”</Txt>
          <GameButton title="Vào lại" size="sm" onPress={() => onEnter(r.id)} testID={`live-resume-btn-${r.id}`} />
        </View>
      ))}
      {!found ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <TextInput value={code} onChangeText={(t) => { setCode(t.replace(/\D/g, '').slice(0, 6)); setError(null); }} onSubmitEditing={() => void look()}
            keyboardType="number-pad" inputMode="numeric" maxLength={6} placeholder="Mã PIN" placeholderTextColor={S.muted} accessibilityLabel="Mã PIN 6 số" testID="live-pin-input"
            style={{ flexGrow: 1, flexBasis: 170, maxWidth: 260, minHeight: 54, paddingHorizontal: 16, borderRadius: 14, borderWidth: 2, borderColor: PIN.test(code) ? S.green : S.line2, backgroundColor: S.white, color: S.ink, fontFamily: FONT.mono, fontSize: 26, fontWeight: '700', letterSpacing: 6 }} />
          <GameButton title="Vào" icon={DoorOpen} onPress={() => void look()} disabled={!PIN.test(code) || busy} testID="live-pin-go" />
          {busy ? <Spinner label="Đang tìm phòng…" /> : null}
        </View>
      ) : (
        <View style={{ gap: 12 }} testID="live-found">
          <View style={{ gap: 2 }}>
            <Txt f="heavy" size={17}>{found.title}</Txt>
            <Txt size={14} color={S.muted}>{[found.class_name, found.host_name, `${found.total} câu`, LIVE_MODE_TEXT[found.mode]].filter(Boolean).join(' · ')}</Txt>
          </View>
          {blocked ? (
            found.request?.status === 'pending' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} testID="live-waiting"><Spinner label="" /><Txt f="bold" size={15}>Đang chờ thầy cô cho vào…</Txt></View>
            ) : found.request?.status === 'rejected' ? (
              <Txt f="bold" size={15} color={S.redDeep} testID="live-rejected">Thầy cô chưa cho em vào phòng này.</Txt>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Lock size={20} color={S.goldDeep} />
                <Txt f="bold" size={15} style={{ flexShrink: 1 }}>Phòng đã khóa.</Txt>
                <GameButton title="Xin vào phòng" size="sm" tone="gold" onPress={() => void ask()} disabled={busy} testID="live-request" />
              </View>
            )
          ) : (
            <>
              {found.profile_names ? (
                <Txt size={15}>Tên của em trong phòng: <Txt f="bold" size={15}>{found.suggested}</Txt></Txt>
              ) : (
                <Field label="Biệt danh" value={nick} onChangeText={setNick} maxLength={20} autoCorrect={false} testID="live-nick" />
              )}
              <View style={{ gap: 6 }}>
                <Txt f="bold" size={14} color={S.muted}>Chọn hình</Txt>
                <LiveAvatarPicker value={avatar} onChange={setAvatar} />
              </View>
            </>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {blocked ? null : <GameButton title="Vào phòng" icon={DoorOpen} onPress={() => void join(code, found)} disabled={busy || (!found.profile_names && nick.trim().length < 2)} testID="live-join-btn" />}
            <Btn title="Nhập mã khác" tone="giay" onPress={reset} testID="live-pin-reset" />
          </View>
        </View>
      )}
      {error ? <Txt f="bold" size={14} color={S.redDeep} testID="live-join-error">{error}</Txt> : null}
      {!found && others.length ? others.map((r) => <Txt key={r.id} size={14} color={S.muted}>Lớp {r.class_name} đang có phòng thi “{r.title}”.</Txt>) : null}
      {past.data?.length ? (
        <View style={{ gap: 4 }} testID="live-past">
          <Txt f="heavy" size={15}>Trận đã thi</Txt>
          {past.data.slice(0, 3).map((m, i) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: S.line }}>
              <View style={{ flex: 1 }}>
                <Txt f="bold" size={14.5}>{m.title}</Txt>
                <Txt size={13.5} color={S.muted}>Hạng {m.rank}/{m.players} · {num(m.score)} điểm</Txt>
              </View>
              <Btn title="Xem lại" tone="giay" size="sm" onPress={() => onReview(m.id)} testID={`live-review-${m.id}`} />
            </View>
          ))}
        </View>
      ) : null}
    </BlockCard>
  );
};

// ---------------------------------------------------------------------- trong phòng
const Lobby: React.FC<{ view: LiveView; onAvatar: (avatar: string) => Promise<unknown> }> = ({ view, onAvatar }) => {
  const me = view.me;
  const [err, setErr] = useState<string | null>(null);
  return (
    <View style={{ gap: 16 }} testID="live-lobby">
      <BlockCard pad={20} style={{ alignItems: 'center', gap: 10 }}>
        {me ? <LiveAvatar avatar={me.avatar} size={72} label="Hình của em" /> : null}
        <Txt f="heavy" size={22} center>{me?.nickname ?? ''}</Txt>
        {me?.team_name ? <Chip text={`Đội ${me.team_name}`} bg={S.indigoSoft} fg={S.indigo} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Hourglass size={20} color={S.goldDeep} />
          <Txt f="bold" size={17}>Chờ thầy cô bắt đầu…</Txt>
        </View>
        <Txt size={15} color={S.muted} accessibilityLiveRegion="polite">{view.player_count} bạn đã vào phòng</Txt>
        {view.boss ? <Txt size={15} center>Cả lớp cùng đánh {view.boss.name}. Trả lời đúng để trùm mất máu.</Txt> : null}
      </BlockCard>
      <View style={{ gap: 8 }}>
        <Txt f="bold" size={15}>Đổi hình</Txt>
        <LiveAvatarPicker value={me?.avatar ?? ''} onChange={(a) => { setErr(null); onAvatar(a).catch((e) => setErr(errorMessage(e))); }} />
        {err ? <Txt size={14} color={S.redDeep}>{err}</Txt> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="live-players">
        {view.players.slice(0, 60).map((p) => (
          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 12, borderRadius: 999, borderWidth: 2, borderColor: p.online ? S.green : S.line, backgroundColor: S.white, opacity: p.online ? 1 : 0.6 }}>
            <LiveAvatar avatar={p.avatar} size={32} />
            <Txt f="bold" size={14}>{p.nickname}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
};

/** Một câu hỏi. Chọn một đáp án là gửi luôn; câu nhiều đáp án, điền, sắp xếp, bản đồ thì bấm Gửi */
const Ask: React.FC<{ view: LiveView; skew: number; answered: { count: number; online: number } | null; send: (qIndex: number, value: unknown) => Promise<unknown> }> = ({ view, skew, answered, send }) => {
  const q = view.question!;
  const me = view.me;
  const qv = q.view;
  const pq = qv as unknown as PlayQuestion;
  const remaining = useRemaining(q, skew);
  const [draft, setDraft] = useState<Draft>(() => initialDraft(pq));
  const [picked, setPicked] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const choice = CHOICE.includes(q.qtype);
  const opts: LiveOptionView[] = q.qtype === 'truefalse'
    ? (qv.hidden ? qv.options ?? [{ id: 'true', shape: 0 }, { id: 'false', shape: 1 }] : [{ id: 'true', text: 'Đúng', shape: 0 }, { id: 'false', text: 'Sai', shape: 1 }])
    : qv.options ?? [];
  const late = me ? q.index < me.joined_q : true;
  const done = Boolean(me?.answered) || sent;
  const over = remaining <= 0 && !q.paused;
  const submit = (value: unknown): void => {
    if (done || over || q.paused) return;
    setSent(true); setErr(null);
    send(q.index, value).catch((e) => { setSent(false); setErr(errorMessage(e)); });
  };
  const tap = (id: string): void => {
    if (q.qtype === 'multiple') { setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); return; }
    submit(q.qtype === 'truefalse' ? { value: id === 'true' } : { choice: id });
  };
  return (
    <View style={{ gap: 14 }} testID="live-question">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Txt f="heavy" size={17}>Câu {q.index + 1}/{q.total}</Txt>
        {me ? <Chip text={`${num(me.score)} điểm`} icon={Trophy} bg={S.goldSoft} fg={S.goldInk} /> : null}
      </View>
      <LiveCountdown remaining={remaining} total={q.seconds} paused={q.paused} />
      {view.boss ? <BossPanel boss={view.boss} /> : null}
      {q.paused ? <InfoNote>Thầy cô đang tạm dừng.</InfoNote> : null}
      {late ? <InfoNote>Em vào giữa chừng, chờ câu sau nhé.</InfoNote> : done ? (
        <BlockCard pad={20} style={{ alignItems: 'center', gap: 8 }} testID="live-sent">
          <Check size={36} color={S.green} />
          <Txt f="heavy" size={20} center>Đã gửi! Chờ các bạn khác…</Txt>
          <Txt size={15} color={S.muted} accessibilityLiveRegion="polite">{answered?.count ?? view.answered.count}/{view.player_count} bạn đã trả lời</Txt>
        </BlockCard>
      ) : over ? (
        <BlockCard pad={20} style={{ alignItems: 'center', gap: 8 }} testID="live-timeup">
          <Hourglass size={34} color={S.goldDeep} />
          <Txt f="heavy" size={20}>Hết giờ!</Txt>
        </BlockCard>
      ) : (
        <>
          {qv.hidden ? <InfoNote>Nhìn câu hỏi trên bảng, rồi bấm hình đúng.</InfoNote> : (
            <BlockCard pad={18} style={{ gap: 10 }}>
              <Txt f="heavy" size={20} accessibilityRole="header">{qv.prompt}</Txt>
              <MediaView image={qv.image_url} video={qv.video_url} label={qv.prompt} height={220} />
            </BlockCard>
          )}
          {!choice ? <QuestionInput q={pq} draft={draft} setDraft={setDraft} disabled={q.paused} /> : qv.hidden ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {opts.map((o) => <LiveShapeButton key={o.id} shape={o.shape} selected={picked.includes(o.id)} disabled={q.paused} onPress={() => tap(o.id)} testID={`live-shape-${o.shape}`} />)}
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {opts.map((o, i) => <LiveChoice key={o.id} index={i} shape={o.shape} text={o.text ?? ''} selected={picked.includes(o.id)} disabled={q.paused} onPress={() => tap(o.id)} testID={`live-choice-${o.shape}`} />)}
            </View>
          )}
          {q.qtype === 'multiple' ? <Txt size={14} color={S.muted}>Chọn tất cả đáp án đúng rồi bấm Gửi.</Txt> : null}
          {q.qtype === 'multiple' || !choice ? (
            <GameButton title="Gửi" icon={Send} onPress={() => submit(q.qtype === 'multiple' ? { choices: picked } : buildAnswer(q.qtype, draft))}
              disabled={q.paused || (q.qtype === 'multiple' ? !picked.length : !ready(pq, draft))} testID="live-send" style={{ alignSelf: 'stretch' }} />
          ) : null}
        </>
      )}
      {err ? <Txt f="bold" size={14} color={S.redDeep} testID="live-error">{err}</Txt> : null}
    </View>
  );
};

/** Kết quả một câu: đúng / sai, điểm, đáp án đúng, hạng của em và năm bạn dẫn đầu */
const Result: React.FC<{ view: LiveView }> = ({ view }) => {
  const r = view.results!;
  const me = view.me;
  const last = me?.last ?? null;
  const late = me ? r.index < me.joined_q : true;
  const gave = Boolean(last && last.elapsed_ms !== null);
  const tone = r.skipped || r.poll || late ? 'info' : last?.correct ? 'good' : 'bad';
  const head = r.skipped ? 'Câu này không tính điểm' : r.poll ? (gave ? 'Em đã bình chọn' : 'Câu bình chọn') : late ? 'Em vào sau câu này'
    : last?.correct ? 'Đúng rồi!' : gave ? 'Chưa đúng' : 'Em chưa trả lời câu này';
  const look = tone === 'good' ? { color: S.green, bg: S.greenSoft, Icon: Check } : tone === 'bad' ? { color: S.red, bg: '#fde4dc', Icon: X } : { color: S.line2, bg: S.white, Icon: Hourglass };
  return (
    <View style={{ gap: 14 }} testID="live-result">
      <BlockCard pad={20} color={look.color} bg={look.bg} style={{ alignItems: 'center', gap: 6 }} testID={`live-result-${tone}`}>
        <look.Icon size={36} color={look.color} />
        <Txt f="heavy" size={24} center accessibilityLiveRegion="polite">{head}</Txt>
        {last?.correct && last.points ? <Txt f="heavy" size={20} color={S.greenInk}>+{num(last.points)} điểm</Txt> : null}
        {view.boss && last?.damage ? <Txt size={15} center>Em đánh trùm mất {last.damage} máu.</Txt> : null}
      </BlockCard>
      {!r.skipped && !r.poll ? <Txt size={16}><Txt f="bold" size={16}>Đáp án: </Txt>{keyLines(r.qtype, r.answer_key).join(' · ')}</Txt> : null}
      {r.explanation ? <Txt size={15} color={S.muted}>{r.explanation}</Txt> : null}
      {view.boss ? <BossPanel boss={view.boss} hit={r.boss_hit} /> : null}
      {me?.rank ? <Txt f="bold" size={16}>Em đang hạng {me.rank} · {num(me.score)} điểm</Txt> : null}
      {r.top.length ? <LiveBoard rows={r.top} me={me?.nickname ?? null} /> : null}
      <Txt size={14} color={S.muted} center>{r.last ? 'Chờ thầy cô công bố kết quả…' : 'Chờ thầy cô sang câu sau…'}</Txt>
    </View>
  );
};

const Final: React.FC<{ view: LiveView; onReview: () => void; onExit: () => void }> = ({ view, onReview, onExit }) => {
  const f = view.final!;
  const me = view.me;
  return (
    <View style={{ gap: 16 }} testID="live-final">
      <Txt f="heavy" size={26} center accessibilityRole="header">Hết trận!</Txt>
      {view.boss ? <BossPanel boss={view.boss} /> : null}
      {f.podium.length ? <LivePodium items={f.podium.map((p) => ({ rank: p.rank, name: p.nickname, avatar: p.avatar, score: p.score, sub: p.team_name }))} /> : null}
      {me ? (
        <BlockCard pad={18} style={{ alignItems: 'center', gap: 8 }} testID="live-mine">
          <Txt f="heavy" size={20} center>Em hạng {me.rank ?? '–'}/{view.player_count} · {num(me.score)} điểm</Txt>
          <Txt size={15} color={S.muted}>Đúng {me.correct_count}/{Math.max(0, f.played - me.joined_q)} câu</Txt>
          {me.xp_awarded ? <Chip text={`+${me.xp_awarded} điểm`} icon={Sparkles} bg={S.goldSoft} fg={S.goldInk} style={{ alignSelf: 'center' }} /> : null}
        </BlockCard>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
        <GameButton title="Xem lại từng câu" tone="gold" onPress={onReview} testID="live-review-open" />
        <GameButton title="Về Thách đấu" tone="paper" onPress={onExit} testID="live-exit" />
      </View>
    </View>
  );
};

export const LiveRoom: React.FC<{ session: Session; roomId: number; onExit: () => void; onReview: (roomId: number) => void }> = ({ session, roomId, onExit, onReview }) => {
  const room = useLiveRoom(session.token, roomId, session.expired);
  const v = room.view;
  const { blur } = room;
  // rời tab / thu nhỏ trình duyệt khi đang trả lời: báo thầy cô (khi phòng bật cảnh báo)
  const asking = v && v.room.state === 'question' && v.room.tab_alert && v.me && !v.me.answered ? v.question?.index ?? -1 : -1;
  useEffect(() => {
    if (asking < 0 || Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const onHide = (): void => { if (document.visibilityState === 'hidden') void blur(asking); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [asking, blur]);
  // điện thoại (09/12/2026): em kéo xuống để chọn đáp án; thầy cô chuyển câu mới hay bảng kết quả thì cuộn lên cho thấy đầu (Câu n/N, đồng hồ).
  // reveal chỉ cuộn khi đầu phần đó đang khuất phía trên.
  const still = useReduceMotion();
  const shown = !v ? null : v.room.state === 'question' ? `live-question:${v.room.q_index}` : v.room.state === 'results' ? `live-result:${v.room.q_index}` : v.room.state === 'ended' ? 'live-final:' : null;
  useEffect(() => {
    if (!shown) return undefined;
    const t = setTimeout(() => { reveal(shown.split(':')[0], 'top', still); }, 60);
    return () => clearTimeout(t);
  }, [shown, still]);
  return (
    <SagaPage testID="live-room" max={920}>
      <SagaHeader title={v?.room.title ?? 'Thi cùng lớp'} subtitle={v ? [v.room.class_name, v.room.host_name].filter(Boolean).join(' · ') : undefined}
        back={{ label: 'Thách đấu', hint: 'Về trang Thách đấu. Em vẫn ở trong phòng, bấm Vào lại để quay lại', onPress: onExit }}
        actions={v && !room.connected && v.room.state !== 'ended' ? <Chip text="Đang nối lại…" icon={WifiOff} bg={S.goldSoft} fg={S.goldInk} /> : undefined} />
      {room.kicked ? (
        <BlockCard pad={22} style={{ alignItems: 'center', gap: 12 }} testID="live-kicked">
          <Txt f="heavy" size={20} center>Thầy cô đã mời em ra khỏi phòng.</Txt>
          <GameButton title="Về Thách đấu" tone="paper" onPress={onExit} />
        </BlockCard>
      ) : !v ? <LoadState loading={!room.error} error={room.error} onRetry={() => { void room.refresh().catch(() => undefined); }} /> : (
        <Board>
          {room.error ? <InfoNote>{room.error}</InfoNote> : null}
          {v.room.state === 'lobby' ? <Lobby view={v} onAvatar={(avatar) => room.profile({ avatar })} />
            : v.room.state === 'question' && v.question ? <Ask key={v.question.index} view={v} skew={room.skew} answered={room.answered} send={room.answer} />
            : v.room.state === 'results' && v.results ? <Result view={v} />
            : v.room.state === 'ended' && v.final ? <Final view={v} onReview={() => onReview(roomId)} onExit={onExit} />
            : <LoadState loading error={null} onRetry={() => undefined} />}
        </Board>
      )}
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- xem lại trận đã thi
export const LiveReviewScreen: React.FC<{ session: Session; roomId: number; onBack: () => void }> = ({ session, roomId, onBack }) => {
  const data = useLoad(session, (token) => live.myReview(token, roomId), [roomId]);
  const r = data.data;
  const status = (it: NonNullable<typeof r>['items'][number]): { text: string; bg: string; fg: string } => (
    it.skipped ? { text: 'Không tính điểm', bg: S.paper2, fg: S.muted }
      : it.poll ? { text: it.answered ? 'Em đã bình chọn' : 'Không bình chọn', bg: S.indigoSoft, fg: S.indigo }
        : it.correct ? { text: `Đúng · +${num(it.points)} điểm`, bg: S.greenSoft, fg: S.greenInk }
          : it.answered ? { text: 'Chưa đúng', bg: '#fde4dc', fg: S.redDeep } : { text: 'Không trả lời', bg: S.paper2, fg: S.muted }
  );
  return (
    <SagaPage testID="live-review" max={920}>
      <SagaHeader title="Xem lại trận" subtitle={r?.room.title} back={{ label: 'Thách đấu', onPress: onBack }} />
      {!r ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip text={`Hạng ${r.summary.rank ?? '–'}/${r.summary.players}`} icon={Trophy} bg={S.goldSoft} fg={S.goldInk} />
            <Chip text={`${num(r.summary.score)} điểm`} bg={S.paper2} fg={S.ink} />
            <Chip text={`Đúng ${r.summary.correct_count}/${r.items.filter((it) => !it.poll && !it.skipped).length} câu`} bg={S.greenSoft} fg={S.greenInk} />
            {r.summary.xp_awarded ? <Chip text={`+${r.summary.xp_awarded} điểm thưởng`} icon={Sparkles} bg={S.goldSoft} fg={S.goldInk} /> : null}
          </View>
          {r.items.map((it) => {
            const st = status(it);
            return (
              <BlockCard key={it.index} pad={14} style={{ gap: 6 }} testID={`live-review-item-${it.index}`}>
                <Txt f="bold" size={15.5}>Câu {it.index + 1}. {it.prompt}</Txt>
                <Chip text={st.text} bg={st.bg} fg={st.fg} style={{ alignSelf: 'flex-start' }} />
                {!it.poll && !it.skipped ? <Txt size={14.5}><Txt f="bold" size={14.5}>Đáp án: </Txt>{keyLines(it.qtype, it.answer_key).join(' · ')}</Txt> : null}
                {it.class_correct_rate !== null ? <Txt size={13.5} color={S.muted}>Cả lớp đúng {it.class_correct_rate}%</Txt> : null}
                {it.explanation ? <Txt size={13.5} color={S.muted}>{it.explanation}</Txt> : null}
              </BlockCard>
            );
          })}
        </>
      )}
    </SagaPage>
  );
};
