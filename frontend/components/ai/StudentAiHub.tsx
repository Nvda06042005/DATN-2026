/**
 * Trung tâm AI của cổng Học sinh: Lộ trình Cá nhân hóa 4 bước & Chẩn đoán Năng lực BKT.
 * Hỏi đáp & Lịch sử trò chuyện nằm tập trung tại màn Hỏi Tiểu Tướng (SagaAsk.tsx).
 */
import React from 'react';
import { View } from 'react-native';
import { AiHubDashboard } from '@/components/ai/AiHubDashboard';
import type { Session } from '@/components/auth';
import type { OpenSource } from '@/components/portal/TieuTuong';

export interface StudentAiHubProps {
  session: Session;
  onOpen: OpenSource;
  onPractice?: () => void;
  onLearn?: () => void;
  onAskTutor?: (question: string) => void;
}

export const StudentAiHub: React.FC<StudentAiHubProps> = ({
  session,
  onOpen,
  onPractice,
  onLearn,
  onAskTutor,
}) => (
  <View style={{ gap: 16, width: '100%' }} testID="student-ai-hub">
    <AiHubDashboard
      session={session}
      embedded
      onOpenSource={onOpen}
      onStartPractice={() => onPractice?.()}
      onGoLearn={() => onLearn?.()}
      onAskTutor={onAskTutor}
    />
  </View>
);
