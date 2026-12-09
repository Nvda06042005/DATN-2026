/**
 * Trình làm bài đánh giá nhanh 9 câu (dùng chung cho Bước 2: Test đầu vào và Bước 4: Test đầu ra).
 * Thiết kế gọn, mỗi câu hiện rõ thuộc cuộc kháng chiến nào, không chồng nhiều tầng modal.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ArrowLeft, ArrowRight, CheckCircle2, X } from 'lucide-react-native';
import {
  BtBar,
  BtButton,
  BtCard,
  Eyebrow,
  Pill,
  SerifTitle,
  useBT,
} from '@/components/ai/AiDesignKit';
import { Txt } from '@/components/ui';
import {
  CAMPAIGN_META,
  getQuestionsForPhase,
  type AssessmentPhase,
  type GoalScore,
} from '@/lib/adaptive-path';

export interface DiagnosticQuizRunnerProps {
  phase: AssessmentPhase;
  goalScore: GoalScore;
  onCancel: () => void;
  onSubmit: (answers: Record<string, number>) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const DiagnosticQuizRunner: React.FC<DiagnosticQuizRunnerProps> = ({
  phase,
  goalScore,
  onCancel,
  onSubmit,
}) => {
  const t = useBT();
  const questions = useMemo(() => getQuestionsForPhase(phase), [phase]);
  const [index, setIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const current = questions[index];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length;
  const campMeta = CAMPAIGN_META[current.campaignNo];
  const chosen = answers[current.id];

  const handleSelect = (optIdx: number) => {
    setAnswers((prev) => ({ ...prev, [current.id]: optIdx }));
  };

  const handleNextOrSubmit = () => {
    if (index < questions.length - 1) {
      setIndex((i) => i + 1);
      return;
    }
    if (allAnswered) {
      onSubmit(answers);
      return;
    }
    const firstMissing = questions.findIndex((q) => answers[q.id] === undefined);
    if (firstMissing >= 0) setIndex(firstMissing);
  };

  return (
    <BtCard pad={20} style={{ gap: 16 }} testID={`diagnostic-quiz-${phase}`}>
      {/* Đầu bài kiểm tra */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
          <Eyebrow
            text={phase === 'pre' ? 'Bước 2 · Kiểm tra đầu vào' : 'Bước 4 · Kiểm tra lại sau khi học (9 câu mới)'}
            color={phase === 'pre' ? t.teal : t.green}
          />
          <SerifTitle size={20}>
            {phase === 'pre'
              ? `Kiểm tra nhanh 3 cuộc kháng chiến (Mục tiêu ${goalScore}+)`
              : `Kiểm tra xem em tiến bộ thế nào (Mục tiêu ${goalScore}+)`}
          </SerifTitle>
        </View>
        <BtButton icon={X} title="Quay lại" tone="ghost" size="sm" onPress={onCancel} />
      </View>

      {/* Thanh tiến độ + các chấm chọn nhanh câu 1..9 */}
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Pill text={campMeta.shortLabel} bg={t.tealSoft} fg={t.teal} strong />
          <Txt size={12.5} f="semibold" color={t.soft}>
            Câu {index + 1}/{questions.length} · Đã chọn {answeredCount}/{questions.length}
          </Txt>
        </View>
        <BtBar
          value={answeredCount / questions.length}
          color={phase === 'pre' ? t.teal : t.green}
          height={8}
          label={`Tiến độ làm bài: ${answeredCount}/${questions.length} câu`}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {questions.map((q, idx) => {
            const isCurrent = idx === index;
            const isDone = answers[q.id] !== undefined;
            return (
              <Pressable
                key={q.id}
                accessibilityRole="button"
                accessibilityLabel={`Chuyển đến câu ${idx + 1}`}
                onPress={() => setIndex(idx)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isCurrent ? t.teal : isDone ? t.greenSoft : t.card2,
                  borderWidth: 1.5,
                  borderColor: isCurrent ? t.teal : isDone ? t.green : t.line,
                }}
              >
                <Txt size={12} f="heavy" color={isCurrent ? '#ffffff' : isDone ? t.green : t.soft}>
                  {idx + 1}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Nội dung câu hỏi */}
      <BtCard tone="soft" pad={16} style={{ gap: 14 }}>
        <Txt f="bold" size={16} color={t.ink} style={{ lineHeight: 24 }}>
          Câu {index + 1}. {current.prompt}
        </Txt>

        <View style={{ gap: 9 }}>
          {current.options.map((opt, optIdx) => {
            const selected = chosen === optIdx;
            return (
              <Pressable
                key={`${current.id}-opt-${optIdx}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                testID={`quiz-option-${optIdx}`}
                onPress={() => handleSelect(optIdx)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  padding: 13,
                  borderRadius: 14,
                  backgroundColor: selected ? t.tealSoft : t.card,
                  borderWidth: 2,
                  borderColor: selected ? t.teal : t.line,
                }}
              >
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 9,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: selected ? t.teal : t.card2,
                    borderWidth: 1,
                    borderColor: selected ? t.teal : t.line2,
                  }}
                >
                  <Txt size={12.5} f="heavy" color={selected ? '#ffffff' : t.ink}>
                    {OPTION_LETTERS[optIdx]}
                  </Txt>
                </View>
                <Txt size={14} f={selected ? 'bold' : 'body'} color={t.ink} style={{ flex: 1, lineHeight: 20 }}>
                  {opt}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </BtCard>

      {/* Điều hướng câu hỏi & Nộp bài */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <BtButton
          icon={ArrowLeft}
          title="Câu trước"
          tone="ghost"
          size="md"
          disabled={index === 0}
          onPress={() => setIndex((i) => Math.max(0, i - 1))}
        />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {index < questions.length - 1 ? (
            <BtButton
              iconRight={ArrowRight}
              title="Câu tiếp"
              tone={chosen !== undefined ? 'teal' : 'ghost'}
              size="md"
              onPress={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
              testID="quiz-next-btn"
            />
          ) : null}
          {allAnswered || index === questions.length - 1 ? (
            <BtButton
              icon={CheckCircle2}
              title={
                allAnswered
                  ? phase === 'pre'
                    ? 'Nộp bài & Xem gợi ý học'
                    : 'Nộp bài & Xem kết quả Trước – Sau'
                  : `Còn ${questions.length - answeredCount} câu chưa chọn`
              }
              tone={allAnswered ? 'green' : 'gold'}
              size="md"
              onPress={handleNextOrSubmit}
              testID="quiz-submit-btn"
            />
          ) : null}
        </View>
      </View>
    </BtCard>
  );
};
