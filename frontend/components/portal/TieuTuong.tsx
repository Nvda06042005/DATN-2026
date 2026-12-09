/**
 * AI Tutor "Tiểu Tướng" & Hệ thống Trợ lý AI Sử học Đông A (Sprint 9, HK.HS.086–093; HK.GV.073):
 * Kết nối trực tiếp với Model NLP Đông A (81 chủ điểm chuyên sâu, Giải quyết đồng tham chiếu đa lượt,
 * Kiểm chứng Đồ thị Tri thức & Hồ sơ BKT).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { BookOpen, Flag, History as HistoryIcon, Plus, RotateCcw, SendHorizontal, ShieldQuestion, Sparkles, SquarePen, Trash2 } from 'lucide-react-native';
import * as api from '@/api/aiApi';
import { ApiError, errorMessage } from '@/api/client';
import { ErrorNote, useAction, useLoad } from '@/components/admin/kit';
import type { Session } from '@/components/auth';
import { Btn, Card, Chip, ConfirmSheet, EmptyState, Field, InfoNote, Sheet, Spinner, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { buildAdaptiveOrder, CAMPAIGN_META, loadAdaptiveState } from '@/lib/adaptive-path';
import { REFUSAL_TEXT, type AiConversation, type AiMessage, type AiReply, type Citation } from '@/types/ai';

export type OpenSource = (kind: string, id: number) => void;
const SAMPLES = [
  'Trần Hưng Đạo là ai?',
  'Trận Bạch Đằng diễn ra như thế nào?',
  'Hội nghị Diên Hồng là gì?',
  'Vì sao quân Trần chiến thắng quân Nguyên?',
  'Vì sao Trần Quốc Toản lại bóp nát quả cam?',
  'Tại sao Thoát Hoan phải chui vào ống đồng?',
];

/** Gợi ý câu hỏi: chữ dài xuống dòng trong khung thay vì tràn khỏi màn hình điện thoại */
const Suggest: React.FC<{ text: string; onPress: () => void }> = ({ text, onPress }) => {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 44, maxWidth: '100%', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 2, borderColor: c.vien, backgroundColor: pressed ? c.the2 : c.the, justifyContent: 'center' })}>
      <Txt f="semibold" size={14} style={{ flexShrink: 1 }}>{text}</Txt>
    </Pressable>
  );
};

// ---------------------------------------------------------------------- hiển thị Markdown / Text định dạng (bóc tách ký tự **, *, ` thành chữ định dạng)
export const renderFormattedInline = (rawText: string, defaultColor?: string) => {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/\$P\(L_0\)\$/g, 'P(L₀)')
    .replace(/\$P\(L\)\$/g, 'P(L)');

  if (!cleaned.includes('*') && !cleaned.includes('`')) {
    return cleaned;
  }

  // **đậm**, *nghiêng* (cả khi nằm giữa câu, vd. *'Nên đánh hay nên hòa?'*) và `mã` (hiện đậm); trước đây dấu * của chữ nghiêng giữa câu bị lộ ra
  const parts = cleaned.split(/(\*\*[\s\S]+?\*\*|`[^`]+`|\*[^*\s](?:[^*]*?[^*\s])?\*)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
      return <Txt key={idx} f="bold" color={defaultColor}>{part.slice(2, -2).replace(/`/g, '').replace(/^\*([\s\S]+)\*$/, '$1')}</Txt>;
    }
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
      return <Txt key={idx} f="bold" color={defaultColor}>{part.slice(1, -1)}</Txt>;
    }
    if (part.length > 2 && part.startsWith('*') && part.endsWith('*')) {
      return <Txt key={idx} color={defaultColor} style={{ fontStyle: 'italic' }}>{part.slice(1, -1)}</Txt>;
    }
    // dấu ** lẻ (không có cặp) thì bỏ, để không hiện ký tự thừa
    return <Txt key={idx} color={defaultColor}>{part.replace(/\*\*/g, '')}</Txt>;
  });
};

export const MarkdownText: React.FC<{
  content: string;
  size?: number;
  lineHeight?: number;
  color?: string;
  selectable?: boolean;
}> = ({ content, size = 15, lineHeight = 23, color, selectable = true }) => {
  const { c } = useTheme();
  const textColor = color ?? c.muc;

  if (!content) return null;

  const lines = content.split('\n');

  return (
    <View style={{ gap: 5 }}>
      {lines.map((rawLine, lIdx) => {
        const line = rawLine.trimEnd();

        if (!line.trim()) {
          return <View key={lIdx} style={{ height: 4 }} />;
        }

        if (line.trim() === '---') {
          return <View key={lIdx} style={{ height: 1, backgroundColor: c.vien, marginVertical: 6 }} />;
        }

        // Ordered list (1. 2. 3.)
        const numMatch = line.match(/^(\d+)[.)]\s+(.*)$/);
        if (numMatch) {
          const num = numMatch[1];
          const body = numMatch[2];
          return (
            <View key={lIdx} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingVertical: 2 }}>
              <Txt f="bold" size={size} color={c.dongChu} style={{ lineHeight }}>
                {num}.
              </Txt>
              <Txt size={size} color={textColor} style={{ flex: 1, lineHeight }} selectable={selectable}>
                {renderFormattedInline(body, textColor)}
              </Txt>
            </View>
          );
        }

        // Bullet list (•, -, *)
        const bulletMatch = line.match(/^\s*[-•*]\s+(.*)$/);
        if (bulletMatch) {
          const body = bulletMatch[1];
          return (
            <View key={lIdx} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingVertical: 1 }}>
              <Txt f="bold" size={size} color={c.dongChu} style={{ lineHeight }}>
                •
              </Txt>
              <Txt size={size} color={textColor} style={{ flex: 1, lineHeight }} selectable={selectable}>
                {renderFormattedInline(body, textColor)}
              </Txt>
            </View>
          );
        }

        // Heading (###, ##, #)
        const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
        if (headingMatch) {
          return (
            <Txt key={lIdx} f="bold" size={size + 1} color={c.dongChu} style={{ lineHeight: lineHeight + 2, marginTop: 4 }} selectable={selectable}>
              {renderFormattedInline(headingMatch[1], c.dongChu)}
            </Txt>
          );
        }

        // Paragraph line
        return (
          <Txt key={lIdx} size={size} color={textColor} style={{ lineHeight }} selectable={selectable}>
            {renderFormattedInline(line, textColor)}
          </Txt>
        );
      })}
    </View>
  );
};

export const AiBubble: React.FC<{ msg: AiMessage; onOpen?: OpenSource; onAsk?: (q: string) => void; onReport?: (m: AiMessage) => void }> = ({ msg, onOpen, onAsk, onReport }) => {
  const { c } = useTheme();
  if (msg.role === 'user') {
    return (
      <View style={{ alignSelf: 'flex-end', maxWidth: '88%', padding: 12, borderRadius: 16, borderBottomRightRadius: 4, backgroundColor: c.thuyNhat }}>
        <Txt size={15} style={{ lineHeight: 22 }}>{msg.content}</Txt>
      </View>
    );
  }
  const refused = Boolean(msg.refused);
  const speakerName = msg.character_name || 'Tiểu Tướng Đông A';

  return (
    <View accessibilityLiveRegion="polite" style={{ alignSelf: 'flex-start', maxWidth: '96%', gap: 8 }}>
      <View style={{ padding: 14, borderRadius: 16, borderBottomLeftRadius: 4, borderWidth: 2, borderColor: refused ? c.dong : c.vien, backgroundColor: refused ? c.dongNhat : c.the, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Sparkles size={16} color={c.dongChu} />
          <Txt f="bold" size={13} color={c.dongChu}>{speakerName}</Txt>
          {refused && msg.refusal_reason ? <Chip text={REFUSAL_TEXT[msg.refusal_reason] ?? 'Ngoài phạm vi'} bg={c.dongNhat} fg={c.dongChu} /> : null}
          {!refused && msg.answer_mode === 'llm' ? <Chip text="Chuẩn SGK Lịch sử 7" bg={c.ngocNhat} fg={c.ngocChu} /> : null}
          {msg.answer_mode === 'extractive' ? <Chip text="Trích từ sách sử" bg={c.the2} fg={c.muc2} /> : null}
        </View>
        <MarkdownText content={msg.content} size={15} lineHeight={23} />
        {msg.citations?.length ? (
          <View style={{ gap: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: c.vien }}>
            <Txt f="bold" size={12} color={c.muc3}>Tài liệu đối chiếu</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {msg.citations.map((ct: Citation) => ct.openable && onOpen
                ? <Btn key={`${ct.kind}${ct.id}`} icon={BookOpen} title={`[${ct.n}] ${ct.title}`} label={`Mở ${ct.kind_label}: ${ct.title}`} tone="thuy" size="sm" onPress={() => onOpen(ct.kind, ct.id)} />
                : <Chip key={`${ct.kind}${ct.id}`} text={`${ct.kind_label || ct.title}`} bg={c.the2} fg={c.muc2} />)}
            </View>
          </View>
        ) : null}
      </View>
      {msg.followups?.length && onAsk ? (
        <View style={{ gap: 6 }}>
          <Txt f="bold" size={12} color={c.muc3}>{refused ? 'Em có thể hỏi' : 'Em có thể hỏi tiếp'}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {msg.followups.map((q) => <Suggest key={q} text={q} onPress={() => onAsk(q)} />)}
          </View>
        </View>
      ) : null}
      {onReport && !refused ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Báo cáo câu trả lời chưa chính xác" disabled={msg.reported} onPress={() => onReport(msg)} style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
          <Flag size={14} color={msg.reported ? c.ngocChu : c.muc3} />
          <Txt size={12} color={msg.reported ? c.ngocChu : c.muc3}>{msg.reported ? 'Đã báo cáo, cảm ơn em' : 'Câu trả lời chưa chính xác?'}</Txt>
        </Pressable>
      ) : null}
    </View>
  );
};

export const ReportSheet: React.FC<{ session: Session; message: AiMessage; onClose: () => void; onDone: () => void }> = ({ session, message, onClose, onDone }) => {
  const { busy, run } = useAction(session.expired);
  const [reason, setReason] = useState('');
  const send = async () => { if (await run(() => api.aiReport(session.token, message.id, reason), 'Đã gửi báo cáo cho quản trị viên')) { onDone(); onClose(); } };
  return (
    <Sheet open onClose={onClose} title="Báo cáo câu trả lời" subtitle="Giúp thầy cô kiểm tra lại tư liệu"
      footer={<View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}><Btn title="Hủy" tone="giay" onPress={onClose} /><Btn title="Gửi báo cáo" tone="son" loading={busy} disabled={reason.trim().length < 3} onPress={send} testID="ai-report-send" /></View>}>
      <Field label="Câu trả lời sai ở đâu?" value={reason} onChangeText={setReason} placeholder="Ví dụ: sai năm diễn ra, thiếu tên người chỉ huy…" multiline numberOfLines={4} inputStyle={{ minHeight: 100, textAlignVertical: 'top' }} maxLength={500} nativeID="ai-report-reason" />
    </Sheet>
  );
};

// ---------------------------------------------------------------------- khung trò chuyện
interface ChatProps {
  session: Session;
  mode: 'tutor' | 'roleplay' | 'teacher';
  figure?: { id: number; name: string } | null;
  initial?: { id: number; messages: AiMessage[] } | null;
  initialQuestion?: string | null;
  onInitialQuestionConsumed?: () => void;
  onOpen?: OpenSource;
  onChanged?: () => void;
  samples?: string[];
  placeholder?: string;
  onScrollToEnd?: () => void;
  /** Báo id cuộc trò chuyện khi máy chủ tạo / tiếp tục cuộc (cột lịch sử tô đúng cuộc) */
  onConversation?: (id: number) => void;
}

export const ChatPanel: React.FC<ChatProps> = ({
  session,
  mode,
  figure,
  initial,
  initialQuestion,
  onInitialQuestionConsumed,
  onOpen,
  onChanged,
  samples = SAMPLES,
  placeholder = 'Nhập câu hỏi lịch sử thời Trần (VD: Vì sao Trần Quốc Toản bóp nát quả cam?)...',
  onScrollToEnd,
  onConversation,
}) => {
  const { c } = useTheme();
  const toast = useToast();
  const [conversation, setConversation] = useState<number | null>(initial?.id ?? null);
  const [messages, setMessages] = useState<AiMessage[]>(initial?.messages ?? []);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reporting, setReporting] = useState<AiMessage | null>(null);
  const consumedInitRef = useRef<string | null>(null);

  useEffect(() => {
    if (messages.length > 0 || busy) {
      const t = setTimeout(() => onScrollToEnd?.(), 80);
      return () => clearTimeout(t);
    }
  }, [messages.length, busy, onScrollToEnd]);

  const send = useCallback(async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setBusy(true); setError(null); setText('');
    const pending: AiMessage = { id: -Date.now(), role: 'user', content: question, created_at: new Date().toISOString() };
    setMessages((m) => [...m, pending]);
    setTimeout(() => onScrollToEnd?.(), 40);
    try {
      const res: AiReply = await api.aiAsk(session.token, { question, conversation_id: conversation ?? undefined, mode, figure_id: figure?.id });
      setConversation(res.conversation.id);
      onConversation?.(res.conversation.id);
      setMessages((m) => [...m.filter((x) => x.id !== pending.id), res.user_message, res.message]);
      onChanged?.();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) session.expired();
      setMessages((m) => m.filter((x) => x.id !== pending.id));
      setText(question);
      setError(errorMessage(e));
    } finally { setBusy(false); }
  }, [busy, conversation, figure?.id, mode, onChanged, onConversation, onScrollToEnd, session]);

  useEffect(() => {
    if (initialQuestion && initialQuestion.trim() && consumedInitRef.current !== initialQuestion) {
      consumedInitRef.current = initialQuestion;
      onInitialQuestionConsumed?.();
      send(initialQuestion);
    }
  }, [initialQuestion, onInitialQuestionConsumed, send]);

  const handleResetChat = async () => {
    setMessages([]);
    setError(null);
    try {
      await api.aiResetSession(session.token, conversation ?? undefined);
    } catch {}
    setConversation(null);
    toast('Đã bắt đầu cuộc trò chuyện mới');
  };

  const last = messages[messages.length - 1];
  return (
    <View style={{ gap: 12 }}>
      {!messages.length ? (
        <Card flat pad={16} style={{ gap: 12 }}>
          <Txt f="bold" size={16}>
            {figure
              ? `Đang trò chuyện cùng ${figure.name}`
              : mode === 'teacher'
                ? 'Xin chào Thầy Cô! Tôi là Trợ lý Sử học Đông A'
                : 'Chào em! Mình là Tiểu Tướng — bạn học Lịch sử Đông A'}
          </Txt>
          <Txt size={14} color={c.muc2}>
            {figure
              ? 'Nhân vật trò chuyện dựa trên chính sử Đại Việt Sử Ký Toàn Thư và SGK Lịch sử 7.'
              : mode === 'teacher'
                ? 'Tra cứu nhanh sự kiện, nhân vật và ba cuộc kháng chiến thời Trần đối chiếu trực tiếp với SGK Lịch sử 7 và Đại Việt Sử Ký Toàn Thư.'
                : 'Em cứ hỏi tự nhiên như nói chuyện với bạn — Tiểu Tướng nhớ được câu em vừa hỏi và trả lời bám sát SGK Lịch sử 7.'}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {samples.map((q) => <Suggest key={q} text={q} onPress={() => send(q)} />)}
          </View>
        </Card>
      ) : (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' }}>
          <Btn icon={RotateCcw} title="Cuộc trò chuyện mới" tone="giay" size="sm" disabled={busy} onPress={handleResetChat} />
        </View>
      )}
      <View style={{ gap: 12 }}>
        {messages.map((m) => <AiBubble key={m.id} msg={m} onOpen={onOpen} onAsk={m === last ? send : undefined} onReport={mode === 'roleplay' ? undefined : setReporting} />)}
        {busy ? <View style={{ alignSelf: 'flex-start' }}><Spinner label="Tiểu Tướng đang tìm câu trả lời cho em…" /></View> : null}
      </View>
      <ErrorNote message={error} />
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Field label={mode === 'teacher' ? 'Nội dung tra cứu của thầy cô' : 'Câu hỏi của em'} value={text} onChangeText={setText} placeholder={placeholder} maxLength={500} multiline numberOfLines={2} inputStyle={{ minHeight: 56, textAlignVertical: 'top' }} editable={!busy}
            onSubmitEditing={() => send(text)} nativeID="ai-input" />
        </View>
        <Btn icon={SendHorizontal} label="Gửi câu hỏi" tone="ngoc" size="lg" disabled={busy || text.trim().length < 2} onPress={() => send(text)} testID="ai-send" />
      </View>
      <Txt size={12} color={c.muc3}>Câu trả lời bám sát SGK Lịch sử 7 và chính sử Đại Việt Sử Ký Toàn Thư.</Txt>
      {reporting ? <ReportSheet session={session} message={reporting} onClose={() => setReporting(null)} onDone={() => { setMessages((m) => m.map((x) => (x.id === reporting.id ? { ...x, reported: true } : x))); toast('Đã gửi báo cáo'); }} /> : null}
    </View>
  );
};

// ---------------------------------------------------------------------- lịch sử trò chuyện (HK.HS.092)
const dayOf = (iso: string): string => {
  const d = new Date(iso);
  const today = new Date();
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return 'Hôm nay';
  const y = new Date(today); y.setDate(today.getDate() - 1);
  return same(d, y) ? 'Hôm qua' : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const HistorySheet: React.FC<{ session: Session; onClose: () => void; onPick: (id: number) => void; reloadKey?: number }> = ({ session, onClose, onPick, reloadKey }) => {
  const { c } = useTheme();
  const list = useLoad(() => api.aiConversations(session.token), [session.token, reloadKey], session.expired);
  const { run } = useAction(session.expired);
  const [remove, setRemove] = useState<AiConversation | null>(null);
  const groups: Array<[string, AiConversation[]]> = [];
  for (const cv of list.data ?? []) { const k = dayOf(cv.updated_at); const g = groups.find((x) => x[0] === k); if (g) g[1].push(cv); else groups.push([k, [cv]]); }
  return (
    <Sheet open onClose={onClose} title="Lịch sử trò chuyện" subtitle="Theo ngày; em có thể xóa từng cuộc" wide footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Btn title="Đóng" tone="giay" onPress={onClose} /></View>}>
      <ErrorNote message={list.error} />
      {list.loading && !list.data ? <Spinner /> : null}
      {list.data && !list.data.length ? <EmptyState mood="thinking" title="Chưa có cuộc trò chuyện nào" text="Hãy hỏi Tiểu Tướng một câu để bắt đầu." /> : null}
      {groups.map(([day, items]) => (
        <View key={day} style={{ gap: 6 }}>
          <Txt f="bold" size={13} color={c.muc3}>{day}</Txt>
          {items.map((cv) => (
            <View key={cv.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={`Mở cuộc trò chuyện: ${cv.title}`} onPress={() => { onPick(cv.id); onClose(); }} style={({ pressed }) => ({ flex: 1, minHeight: 48, padding: 10, borderRadius: 12, borderWidth: 2, borderColor: c.vien, backgroundColor: pressed ? c.the2 : c.the, gap: 2 })}>
                <Txt f="semibold" size={14} numberOfLines={2}>{cv.title}</Txt>
                <Txt size={12} color={c.muc3}>{cv.questions ?? 0} câu hỏi</Txt>
              </Pressable>
              <Btn icon={Trash2} label={`Xóa cuộc trò chuyện ${cv.title}`} tone="giay" size="sm" onPress={() => setRemove(cv)} />
            </View>
          ))}
        </View>
      ))}
      <ConfirmSheet open={Boolean(remove)} title="Xóa cuộc trò chuyện này?" message="Cuộc trò chuyện sẽ biến mất khỏi danh sách của em." confirmLabel="Xóa" onCancel={() => setRemove(null)}
        onConfirm={async () => { if (!remove) return; if (await run(() => api.aiDeleteConversation(session.token, remove.id).then(() => true), 'Đã xóa')) { setRemove(null); list.reload(); } }} />
    </Sheet>
  );
};

/**
 * Cột lịch sử trò chuyện bên trái như ChatGPT (16/11/2026): nút "Cuộc trò chuyện mới", các cuộc đã lưu nhóm theo ngày (Hôm nay, Hôm qua, ngày…),
 * cuộc đang mở được tô nổi, xóa từng cuộc. Dùng cho Tiểu Tướng (học sinh) và Tra cứu sử liệu (giáo viên).
 */
export const ConversationSidebar: React.FC<{ session: Session; activeId: number | null; reloadKey: number; onPick: (id: number) => void; onNew: () => void; filter?: (cv: AiConversation) => boolean }> = ({ session, activeId, reloadKey, onPick, onNew, filter }) => {
  const { c } = useTheme();
  const list = useLoad(() => api.aiConversations(session.token), [session.token, reloadKey], session.expired);
  const { run } = useAction(session.expired);
  const [remove, setRemove] = useState<AiConversation | null>(null);
  const groups: Array<[string, AiConversation[]]> = [];
  for (const cv of (list.data ?? []).filter((x) => !filter || filter(x))) { const k = dayOf(cv.updated_at); const g = groups.find((x) => x[0] === k); if (g) g[1].push(cv); else groups.push([k, [cv]]); }
  return (
    <Card flat pad={10} style={{ gap: 8, borderRadius: 12, maxHeight: 680 }} testID="ai-sidebar">
      <Btn icon={SquarePen} title="Cuộc trò chuyện mới" tone="giay" size="sm" onPress={onNew} testID="ai-sidebar-new" />
      <Txt f="bold" size={12} color={c.muc3} style={{ paddingHorizontal: 6, marginTop: 4 }}>Gần đây</Txt>
      <ScrollView style={{ maxHeight: 600 }} contentContainerStyle={{ gap: 2, paddingBottom: 6 }}>
        <ErrorNote message={list.error} />
        {list.loading && !list.data ? <Spinner /> : null}
        {list.data && !groups.length ? <Txt size={13} color={c.muc3} style={{ paddingHorizontal: 6 }}>Chưa có cuộc trò chuyện nào.</Txt> : null}
        {groups.map(([day, items]) => (
          <View key={day} style={{ gap: 2, marginBottom: 6 }}>
            <Txt size={11} color={c.muc3} style={{ paddingHorizontal: 6, paddingTop: 4 }}>{day}</Txt>
            {items.map((cv) => {
              const on = cv.id === activeId;
              return (
                <View key={cv.id} style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 8, backgroundColor: on ? c.adminTint : 'transparent' }}>
                  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Mở cuộc trò chuyện: ${cv.title}`} onPress={() => onPick(cv.id)} testID={`ai-conv-${cv.id}`}
                    style={({ pressed }) => ({ flex: 1, minHeight: 40, justifyContent: 'center', paddingHorizontal: 8, borderRadius: 8, backgroundColor: pressed && !on ? c.adminCanvas : 'transparent' })}>
                    <Txt f={on ? 'bold' : 'semibold'} size={13} numberOfLines={1} color={on ? c.logoRed : c.muc}>{cv.title}</Txt>
                  </Pressable>
                  <Btn icon={Trash2} label={`Xóa cuộc trò chuyện ${cv.title}`} tone="ghost" size="sm" onPress={() => setRemove(cv)} />
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <ConfirmSheet open={Boolean(remove)} title="Xóa cuộc trò chuyện này?" message="Cuộc trò chuyện sẽ biến mất khỏi lịch sử." confirmLabel="Xóa" onCancel={() => setRemove(null)}
        onConfirm={async () => { if (!remove) return; const gone = remove.id; if (await run(() => api.aiDeleteConversation(session.token, gone).then(() => true), 'Đã xóa')) { setRemove(null); list.reload(); if (gone === activeId) onNew(); } }} />
    </Card>
  );
};

// ---------------------------------------------------------------------- tab Tiểu Tướng (Hỏi đáp kèm lịch sử trò chuyện)
export const TieuTuongTab: React.FC<{
  session: Session;
  onOpen: OpenSource;
  onChanged?: () => void;
  initialQuestion?: string | null;
  onInitialQuestionConsumed?: () => void;
}> = ({ session, onOpen, onChanged, initialQuestion, onInitialQuestionConsumed }) => {
  const { c } = useTheme();
  const status = useLoad(() => api.aiStatus(session.token), [session.token], session.expired);
  const [fresh, setFresh] = useState(0);
  const [history, setHistory] = useState(false);
  const [initial, setInitial] = useState<{ id: number; messages: AiMessage[] } | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [listKey, setListKey] = useState(0);
  const { width } = useWindowDimensions();
  const wide = width >= 1100;
  const st = status.data;
  const startNew = () => { setInitial(null); setActiveId(null); setFresh((k) => k + 1); };
  const seen = (id: number) => { setActiveId(id); setListKey((k) => k + 1); };

  const openConversation = async (id: number) => {
    try {
      const cv = await api.aiConversation(session.token, id);
      setInitial({ id: cv.id, messages: cv.messages });
      setActiveId(cv.id);
      setFresh((k) => k + 1);
    } catch (e) { if (e instanceof ApiError && e.status === 401) session.expired(); }
  };
  const adaptiveSamples = useMemo(() => {
    const state = loadAdaptiveState(session.user.id);
    if (!state.preTest) return SAMPLES;
    const steps = buildAdaptiveOrder(state.preTest, state.goalScore, null, [], state.postTest);
    const weakest = steps[0];
    if (!weakest) return SAMPLES;
    const focusPrompt = `Tóm tắt ngắn gọn 3 ý dễ nhớ nhất của ${CAMPAIGN_META[weakest.campaignNo].shortLabel}`;
    return [focusPrompt, ...SAMPLES.slice(0, 5)];
  }, [session.user.id, fresh]);

  const quota = st?.quota;
  const body = (
    <View style={{ gap: 14, flex: 1, minWidth: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <ShieldQuestion size={26} color={c.dongChu} />
        <Txt f="displayHeavy" size={22} accessibilityRole="header" style={{ flex: 1 }}>Hỏi đáp Tiểu Tướng</Txt>
        {wide ? null : <Btn icon={HistoryIcon} title="Lịch sử" tone="giay" size="sm" onPress={() => setHistory(true)} testID="ai-history" />}
        {wide ? null : <Btn icon={Plus} title="Cuộc mới" tone="giay" size="sm" onPress={startNew} testID="ai-new" />}
      </View>
      <ErrorNote message={status.error} />
      {st ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip text={st.mode === 'llm' || st.mode === 'grounded' ? 'Tiểu Tướng · Hỏi đáp Lịch sử' : 'Chế độ tra cứu sách giáo khoa'} bg={st.mode === 'llm' || st.mode === 'grounded' ? c.ngocNhat : c.the2} fg={st.mode === 'llm' || st.mode === 'grounded' ? c.ngocChu : c.muc2} />
          {quota && !quota.unlimited ? <Chip text={`Còn ${quota.remaining ?? 0} lượt hỏi hôm nay`} bg={(quota.remaining ?? 0) > 0 ? c.thuyNhat : c.sonNhat} fg={(quota.remaining ?? 0) > 0 ? c.thuyChu : c.sonChu} /> : null}
        </View>
      ) : null}
      {st && !st.ready ? <InfoNote><Txt size={14}>Tiểu Tướng đang cập nhật thêm bài học, em thử lại sau ít phút nhé.</Txt></InfoNote> : null}
      <ChatPanel
        key={`chat${fresh}`}
        session={session}
        mode="tutor"
        samples={adaptiveSamples}
        initial={initial}
        initialQuestion={initialQuestion}
        onInitialQuestionConsumed={onInitialQuestionConsumed}
        onOpen={onOpen}
        onConversation={seen}
        onChanged={() => { status.reload(); onChanged?.(); }}
      />
      {history ? <HistorySheet session={session} onClose={() => setHistory(false)} onPick={openConversation} reloadKey={fresh} /> : null}
    </View>
  );
  if (!wide) return body;
  return (
    <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
      <View style={{ width: 270 }}><ConversationSidebar session={session} activeId={activeId} reloadKey={listKey} onPick={(id) => { void openConversation(id); }} onNew={startNew} /></View>
      {body}
    </View>
  );
};

// ---------------------------------------------------------------------- "Hỏi Tiểu Tướng" ở màn xem lại bài (HK.HS.089)
export const ExplainSheet: React.FC<{ session: Session; attemptId: number; questionId: number; onClose: () => void; onOpen: OpenSource }> = ({ session, attemptId, questionId, onClose, onOpen }) => {
  const res = useLoad(() => api.aiExplain(session.token, attemptId, questionId), [session.token, attemptId, questionId], session.expired);
  return (
    <Sheet open onClose={onClose} title="Hỏi Tiểu Tướng" subtitle="Vì sao em chưa đúng?" wide footer={<View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><Btn title="Đóng" tone="giay" onPress={onClose} testID="explain-close" /></View>}>
      <ErrorNote message={res.error} />
      {res.loading && !res.data ? <Spinner label="Tiểu Tướng đang xem lại câu hỏi…" /> : null}
      {res.data ? <AiBubble msg={res.data.message} onOpen={(k, id) => { onClose(); onOpen(k, id); }} /> : null}
    </Sheet>
  );
};
