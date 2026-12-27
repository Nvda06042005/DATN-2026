/**
 * Trợ lý AI cho Giáo viên — đồng bộ thiết kế phẳng AdminWorkspace (Page + PageHeader), gồm đúng 2 tab thiết yếu:
 * 1. Tra cứu Sử liệu (HK.GV.073): hỏi đáp đối chiếu SGK Lịch sử 7 & Đại Việt Sử Ký Toàn Thư kèm cột lịch sử trò chuyện.
 * 2. Học sinh đang hỏi gì (HK.GV.074): thống kê ẩn danh từ khóa và nguồn sử liệu học sinh lớp mình hỏi nhiều (7 / 30 / 90 ngày).
 */
import React, { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { History, RefreshCw, SquarePen } from 'lucide-react-native';
import * as api from '@/api/aiApi';
import { Cell, DataTable, ErrorNote, PAGE_SCROLL, PageHeader, useLoad } from '@/components/admin/kit';
import type { Session } from '@/components/auth';
import { DetailSheet } from '@/components/portal/Library';
import { ChatPanel, ConversationSidebar, HistorySheet } from '@/components/portal/TieuTuong';
import { Btn, Card, Chip, EmptyState, InfoNote, Segmented, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { AiMessage } from '@/types/ai';

type TeacherAiTab = 'ask' | 'topics';

const KIND_LABEL: Record<string, string> = {
  figure: 'Nhân vật',
  event: 'Sự kiện',
  place: 'Địa danh',
  battle: 'Trận đánh',
  source: 'Tư liệu',
  term: 'Thuật ngữ',
  lesson: 'Bài học',
  doc: 'Tài liệu',
};

const TEACHER_SAMPLES = [
  'Hội nghị Diên Hồng diễn ra khi nào và có ý nghĩa gì?',
  'So sánh chiến thuật ba lần kháng chiến chống quân Mông – Nguyên',
  'Trận Bạch Đằng năm 1288 có những chi tiết chính sử nào cần nhấn mạnh cho học sinh?',
  'Hoàn cảnh ra đời và giá trị của bài Hịch tướng sĩ là gì?',
];

/** Làm sạch tên nguồn lịch sử (bỏ đuôi .pdf kỹ thuật) để giáo viên đọc gọn rõ */
const cleanTopicTitle = (raw: string): string => (raw || '')
  .replace(/\s*\(Dai-viet-su-ki-toan-thu\.pdf\)/gi, '')
  .replace(/Dai-viet-su-ki-toan-thu\.pdf/gi, 'Đại Việt Sử Ký Toàn Thư')
  .replace(/\s*\(KNTT\)/gi, '')
  .replace(/\s*\(Tr\.\s*(\d+)\)/gi, ' · Tr. $1')
  .replace(/\s{2,}/g, ' ')
  .trim() || 'Tư liệu Lịch sử 7';

// ---------------------------------------------------------------------- Tab 1: Tra cứu sử liệu + cột lịch sử
const TeacherAskTab: React.FC<{ session: Session }> = ({ session }) => {
  const { width } = useWindowDimensions();
  const wide = width >= 1100;
  const [initial, setInitial] = useState<{ id: number; messages: AiMessage[] } | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [fresh, setFresh] = useState(0);
  const [listKey, setListKey] = useState(0);
  const [history, setHistory] = useState(false);
  const [detail, setDetail] = useState<{ type: string; id: number } | null>(null);

  const startNew = () => {
    setInitial(null);
    setActiveId(null);
    setFresh((k) => k + 1);
  };

  const open = async (id: number) => {
    try {
      const cv = await api.aiConversation(session.token, id);
      setInitial({ id: cv.id, messages: cv.messages });
      setActiveId(cv.id);
      setFresh((k) => k + 1);
    } catch {
      // bỏ qua nếu cuộc trò chuyện không còn tồn tại
    }
  };

  const chat = (
    <View style={{ flex: 1, minWidth: 0, gap: 12 }} testID="teacher-ai-ask-panel">
      {!wide ? (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          <Btn icon={History} title="Lịch sử" tone="giay" size="sm" onPress={() => setHistory(true)} testID="teacher-ai-history" />
          <Btn icon={SquarePen} title="Cuộc mới" tone="giay" size="sm" onPress={startNew} />
        </View>
      ) : null}
      <ChatPanel
        key={`teacher-chat-${fresh}`}
        session={session}
        mode="teacher"
        initial={initial}
        onConversation={(id) => { setActiveId(id); setListKey((k) => k + 1); }}
        onOpen={(kind, id) => setDetail({ type: kind, id })}
        samples={TEACHER_SAMPLES}
        placeholder="Thầy cô muốn tra cứu sự kiện, nhân vật hay so sánh sử liệu nào?"
      />
    </View>
  );

  return (
    <View style={{ gap: 14 }}>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ width: 270 }}>
            <ConversationSidebar
              session={session}
              activeId={activeId}
              reloadKey={listKey}
              onPick={(id) => { void open(id); }}
              onNew={startNew}
            />
          </View>
          {chat}
        </View>
      ) : chat}
      {history ? <HistorySheet session={session} onClose={() => setHistory(false)} onPick={(id) => { void open(id); }} reloadKey={listKey} /> : null}
      {detail ? <DetailSheet session={session} type={detail.type} id={detail.id} onClose={() => setDetail(null)} onOpen={(type, id) => setDetail({ type, id })} /> : null}
    </View>
  );
};

// ---------------------------------------------------------------------- Tab 2: Học sinh đang hỏi gì (HK.GV.074)
const TeacherTopicsTab: React.FC<{ session: Session }> = ({ session }) => {
  const { c } = useTheme();
  const [days, setDays] = useState(30);
  const topics = useLoad(() => api.aiTopics(session.token, days), [session.token, days], session.expired);
  const d = topics.data;

  return (
    <View style={{ gap: 14 }} testID="teacher-ai-topics-panel">
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <Segmented<number>
          label="Khoảng thời gian thống kê"
          value={days}
          onChange={setDays}
          options={[7, 30, 90].map((n) => ({ value: n, label: `${n} ngày gần đây` }))}
        />
        <Btn icon={RefreshCw} title="Làm mới" tone="giay" size="sm" loading={topics.loading} onPress={topics.reload} />
      </View>

      <ErrorNote message={topics.error} />
      {topics.loading && !d ? <Spinner label="Đang tổng hợp câu hỏi của học sinh…" /> : null}

      {d ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip text={`${d.questions} lượt hỏi`} bg={c.thuyNhat} fg={c.thuyChu} />
            <Chip text={`${d.students} học sinh đã hỏi`} bg={c.ngocNhat} fg={c.ngocChu} />
            <Chip text={`${d.refused} câu ngoài phạm vi`} bg={c.the2} fg={c.muc2} />
          </View>

          {d.keywords.length ? (
            <Card flat pad={16} style={{ gap: 10, borderRadius: 14 }}>
              <Txt f="bold" size={15} color={c.muc}>Từ khóa học sinh hỏi nhiều nhất</Txt>
              <Txt size={12.5} color={c.muc2}>
                Giúp thầy cô nhận diện nhanh sự kiện, nhân vật hoặc mốc lịch sử lớp đang quan tâm hoặc còn vướng.
              </Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {d.keywords.map((k) => (
                  <Chip key={k.word} text={`${k.word} · ${k.count}`} bg={c.dongNhat} fg={c.dongChu} />
                ))}
              </View>
            </Card>
          ) : null}

          {!d.topics.length ? (
            <EmptyState
              mood="thinking"
              title="Chưa có câu hỏi nào trong khoảng thời gian này"
              text="Khi học sinh trong lớp của thầy cô hỏi Trợ lý học tập, các chủ đề và từ khóa được hỏi nhiều sẽ tự động tổng hợp tại đây."
            />
          ) : (
            <DataTable
              rows={d.topics}
              rowKey={(r) => `${r.kind}-${r.id}-${r.title}`}
              empty="Chưa có dữ liệu"
              columns={[
                {
                  key: 't',
                  label: 'Nguồn sử liệu được nhắc tới',
                  flex: 3,
                  render: (r) => <Cell main={cleanTopicTitle(r.title)} sub={KIND_LABEL[r.kind] ?? r.kind} />,
                },
                {
                  key: 'n',
                  label: 'Số lượt hỏi',
                  render: (r) => <Txt f="bold" size={14}>{r.asked}</Txt>,
                },
              ]}
            />
          )}

          {d.note ? <InfoNote><Txt size={13}>{d.note}</Txt></InfoNote> : null}
        </>
      ) : null}
    </View>
  );
};

// ---------------------------------------------------------------------- Component chính: AiTeacher (phẳng, 2 tab gọn)
export const AiTeacher: React.FC<{ session: Session; onGoLibrary?: () => void }> = ({ session }) => {
  const [tab, setTab] = useState<TeacherAiTab>('ask');

  return (
    <ScrollView
      style={PAGE_SCROLL}
      contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 16, maxWidth: 1120, width: '100%', alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
    >
      <PageHeader
        title="Trợ lý AI"
        subtitle="Tra cứu sử liệu đối chiếu SGK Lịch sử 7 – chính sử và theo dõi chủ đề học sinh đang hỏi nhiều."
      />
      <Segmented<TeacherAiTab>
        label="Chế độ Trợ lý AI giáo viên"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'ask', label: 'Tra cứu Sử liệu' },
          { value: 'topics', label: 'Học sinh đang hỏi gì' },
        ]}
      />
      {tab === 'ask' ? <TeacherAskTab session={session} /> : <TeacherTopicsTab session={session} />}
    </ScrollView>
  );
};
