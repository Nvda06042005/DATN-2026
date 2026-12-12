/**
 * Khung Trợ lý AI cho cổng Học sinh trên nhánh main (đồng bộ hệ màu Hoàng thành):
 * - "Năng lực & Lộ trình ôn tập": vòng 4 bước (Mục tiêu → Test đầu vào → Lộ trình Yếu→Mạnh nối thẳng Chiến dịch → Test đầu ra + Spider Chart).
 * - "Hỏi đáp & Lịch sử chat": trò chuyện trực tiếp cùng Tiểu Tướng kèm lịch sử cuộc trò chuyện.
 */
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SegTabs } from '@/components/ai/AiDesignKit';
import { AiHubDashboard } from '@/components/ai/AiHubDashboard';
import type { Session } from '@/components/auth';
import { TieuTuongTab, type OpenSource } from '@/components/portal/TieuTuong';
import type { SagaCampaign } from '@/types/saga';

export type StudentAiMode = 'hub' | 'tieu-tuong';

/**
 * Câu hỏi gửi sẵn cho Tiểu Tướng từ trang khác (12/12/2026: câu hỏi gợi ý ở trang Kết quả của chặng): lần mở Trợ lý học tập tiếp theo vào thẳng
 * Hỏi đáp và gửi câu này. Chỉ giữ trong bộ nhớ của trang, không lưu.
 */
let queuedQuestion: string | null = null;
export const queueTutorQuestion = (question: string): void => { queuedQuestion = question.trim() || null; };

export interface StudentAiHubProps {
  session: Session;
  campaigns?: SagaCampaign[];
  onOpen: OpenSource;
  onPractice?: () => void;
  onLearn?: () => void;
  onOpenCampaign?: (campaignNo: 1 | 2 | 3) => void;
  onChanged?: () => void;
  initialMode?: StudentAiMode;
}

export const StudentAiHub: React.FC<StudentAiHubProps> = ({
  session,
  campaigns = [],
  onOpen,
  onPractice,
  onLearn,
  onOpenCampaign,
  onChanged,
  initialMode = 'hub',
}) => {
  const [mode, setMode] = useState<StudentAiMode>(() => (queuedQuestion ? 'tieu-tuong' : initialMode));
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(() => queuedQuestion);
  useEffect(() => { queuedQuestion = null; }, []);

  const handleAskTutor = (question: string) => {
    setPendingQuestion(question);
    setMode('tieu-tuong');
  };

  return (
    <View style={{ gap: 16, width: '100%' }} testID="student-ai-hub">
      <SegTabs<StudentAiMode>
        label="Chế độ Trợ lý học tập"
        testID="student-ai-mode-tabs"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'hub', label: 'Năng lực & Lộ trình ôn tập' },
          { value: 'tieu-tuong', label: 'Hỏi đáp & Lịch sử chat' },
        ]}
      />
      {mode === 'hub' ? (
        <AiHubDashboard
          session={session}
          campaigns={campaigns}
          embedded
          onOpenSource={onOpen}
          onStartPractice={() => onPractice?.()}
          onGoLearn={() => onLearn?.()}
          onOpenCampaign={onOpenCampaign}
          onAskTutor={handleAskTutor}
        />
      ) : (
        <TieuTuongTab
          session={session}
          onOpen={onOpen}
          onChanged={onChanged}
          initialQuestion={pendingQuestion}
          onInitialQuestionConsumed={() => setPendingQuestion(null)}
        />
      )}
    </View>
  );
};
