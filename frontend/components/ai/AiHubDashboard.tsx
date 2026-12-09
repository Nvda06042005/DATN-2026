/**
 * Trung tâm Đánh giá Năng lực & Lộ trình Bứt phá (4 bước khép kín, đồng bộ Hoàng thành):
 *   Bước 1: Chọn mục tiêu điểm số (7+ / 8+ / 9+)
 *   Bước 2: Làm bài kiểm tra đầu vào nhanh (9 câu = 3 phần × 3 câu) → vẽ biểu đồ mạng nhện lớp 1
 *   Bước 3: Sắp thứ tự ưu tiên từ phần yếu đến phần mạnh (vd: Phần 3 → Phần 1 → Phần 2), nối thẳng sang bản đồ Chiến dịch
 *   Bước 4: Làm bài kiểm tra lại sau khi học (9 câu mới) → chồng lớp 2 lên biểu đồ mạng nhện để so sánh Trước – Sau
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Info,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react-native';
import * as aiApi from '@/api/aiApi';
import {
  BtBar,
  BtButton,
  BtCard,
  Columns,
  Eyebrow,
  Pill,
  SerifTitle,
  StatTile,
  TtSays,
  useBT,
} from '@/components/ai/AiDesignKit';
import { DiagnosticQuizRunner } from '@/components/ai/DiagnosticQuizRunner';
import { SpiderChart } from '@/components/ai/SpiderChart';
import type { Session } from '@/components/auth';
import { Btn, Sheet, Spinner, Txt } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import {
  bktToRadarValues,
  buildAdaptiveOrder,
  buildAdaptiveSummaryMessage,
  comparePrePost,
  evaluateDiagnostic,
  getQuestionsForPhase,
  GOAL_OPTIONS,
  loadAdaptiveState,
  resetAdaptiveState,
  saveAdaptiveState,
  type AdaptivePathState,
  type AssessmentPhase,
  type CampaignNo,
  type DiagnosticAttempt,
  type GoalScore,
} from '@/lib/adaptive-path';
import type { BktRecommendationItem, BktRecommendationsResponse } from '@/types/ai';
import type { SagaCampaign } from '@/types/saga';

export interface AiHubDashboardProps {
  session: Session;
  campaigns?: SagaCampaign[];
  onOpenSource?: (kind: string, id: number) => void;
  onStartPractice?: (rec: BktRecommendationItem) => void;
  onGoLearn?: (nodeId?: number) => void;
  onOpenCampaign?: (campaignNo: CampaignNo) => void;
  onAskTutor?: (question: string) => void;
  onClose?: () => void;
  embedded?: boolean;
}

const HubFrame: React.FC<{ embedded: boolean; children: React.ReactNode }> = ({ embedded, children }) => {
  const t = useBT();
  if (embedded) {
    return <View style={{ gap: 14, width: '100%', paddingBottom: 24 }}>{children}</View>;
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 16, maxWidth: 1120, alignSelf: 'center', width: '100%' }}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
};

/** “Trang 71–72” luôn đi liền một dòng, không ngắt giữa hai số trang */
const keepPages = (ref: string): string => ref.replace(/Trang (\d+)–(\d+)/g, 'Trang\u00a0$1\u2060–\u2060$2');

/** Lọc thuật ngữ kỹ thuật (nếu có từ máy chủ cũ) sang lời dễ hiểu cho học sinh THCS */
const friendlyReason = (text: string): string => text
  .replace(/\bBKT\b/g, 'đánh giá')
  .replace(/P\(L[₀0]?\)/gi, 'mức nắm bài')
  .replace(/\bEbbinghaus\b/gi, 'quên dần theo thời gian');

const STEP_LABELS = [
  { step: 1, title: 'Chọn mục tiêu' },
  { step: 2, title: 'Kiểm tra đầu vào' },
  { step: 3, title: 'Học phần yếu trước' },
  { step: 4, title: 'Kiểm tra lại' },
] as const;

export const AiHubDashboard: React.FC<AiHubDashboardProps> = ({
  session,
  campaigns = [],
  onStartPractice,
  onGoLearn,
  onOpenCampaign,
  onAskTutor,
  onClose,
  embedded = false,
}) => {
  const { c } = useTheme();
  const t = useBT();

  const [bktData, setBktData] = useState<BktRecommendationsResponse | null>(null);
  const [bktLoading, setBktLoading] = useState<boolean>(false);
  const [bktExplainerOpen, setBktExplainerOpen] = useState<boolean>(false);

  const [adaptive, setAdaptive] = useState<AdaptivePathState>(() => loadAdaptiveState(session.user.id));
  const [quizPhase, setQuizPhase] = useState<AssessmentPhase | null>(null);
  const [reviewOpen, setReviewOpen] = useState<boolean>(false);
  const [reviewPhase, setReviewPhase] = useState<AssessmentPhase>('pre');

  useEffect(() => {
    setAdaptive(loadAdaptiveState(session.user.id));
  }, [session.user.id]);

  const loadBktRecommendations = useCallback(async () => {
    setBktLoading(true);
    try {
      const res = await aiApi.aiBktRecommendations(session.token, 6);
      setBktData(res);
    } catch {
      // Giữ trạng thái mặc định an toàn nếu chưa có dữ liệu từ máy chủ
    } finally {
      setBktLoading(false);
    }
  }, [session.token]);

  useEffect(() => {
    loadBktRecommendations();
  }, [loadBktRecommendations]);

  const persistState = useCallback(
    (next: AdaptivePathState) => {
      setAdaptive(next);
      saveAdaptiveState(session.user.id, next);
    },
    [session.user.id],
  );

  const handleSelectGoal = (goalScore: GoalScore) => {
    persistState({
      ...adaptive,
      goalScore,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleQuizSubmit = (answers: Record<string, number>) => {
    if (!quizPhase) return;
    const result: DiagnosticAttempt = evaluateDiagnostic(quizPhase, answers);
    const next: AdaptivePathState = quizPhase === 'pre'
      ? {
        ...adaptive,
        preTest: result,
        postTest: null,
        updatedAt: result.completedAt,
      }
      : {
        ...adaptive,
        postTest: result,
        updatedAt: result.completedAt,
      };
    persistState(next);
    setReviewPhase(quizPhase);
    setQuizPhase(null);
  };

  const handleResetPath = () => {
    const fresh = resetAdaptiveState(session.user.id, adaptive.goalScore);
    setAdaptive(fresh);
    setQuizPhase(null);
    setReviewOpen(false);
  };

  const handleAskFromTopic = (prompt: string) => {
    onAskTutor?.(prompt);
  };

  const handleJumpCampaign = (campaignNo: CampaignNo) => {
    if (onOpenCampaign) {
      onOpenCampaign(campaignNo);
    } else {
      onGoLearn?.();
    }
  };

  const recs = bktData?.recommendations ?? [];
  const params = bktData?.bkt_parameters ?? { p_l0: 0.3, p_t: 0.15, p_g: 0.25, p_s: 0.1, mastery_threshold: 0.6 };
  const summary = bktData?.profile_summary;
  const hasActivity = Boolean(summary?.has_activity);
  const bktRadar = useMemo(() => bktToRadarValues(bktData), [bktData]);

  const preTest = adaptive.preTest;
  const postTest = adaptive.postTest;
  const targetPct = adaptive.goalScore * 10;

  const prioritySteps = useMemo(
    () => (preTest ? buildAdaptiveOrder(preTest, adaptive.goalScore, bktData, campaigns, postTest) : []),
    [preTest, adaptive.goalScore, bktData, campaigns, postTest],
  );

  const orderText = prioritySteps.map((s) => `Phần ${s.campaignNo}`).join(' → ');
  const comparison = useMemo(
    () => (preTest && postTest ? comparePrePost(preTest, postTest, adaptive.goalScore) : null),
    [preTest, postTest, adaptive.goalScore],
  );

  const activeStepNumber = quizPhase === 'pre'
    ? 2
    : quizPhase === 'post'
      ? 4
      : !preTest
        ? 1
        : !postTest
          ? 3
          : 4;

  const totalSagaDone = campaigns.reduce((acc, item) => acc + (item.done ?? 0), 0);
  const totalSagaStages = campaigns.reduce((acc, item) => acc + (item.stages ?? 0), 0);

  const activeReviewAttempt = reviewPhase === 'post' && postTest ? postTest : preTest;
  const activeReviewQuestions = getQuestionsForPhase(reviewPhase === 'post' && postTest ? 'post' : 'pre');

  // Phần gợi ý ôn tập từ dữ liệu bài làm thật trên web (dùng ngôn ngữ gần gũi học sinh THCS)
  const renderBktSection = () => (
    <BtCard pad={16} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Eyebrow text="Gợi ý từ các bài em đã làm" />
          <SerifTitle size={17}>Phần em cần ôn thêm</SerifTitle>
        </View>
        {hasActivity && summary ? (
          <Pill text={`Đúng ${summary.accuracy ?? 0}% (${summary.answered ?? 0} câu)`} bg={t.tealSoft} fg={t.teal} strong />
        ) : null}
      </View>

      {bktLoading && !recs.length ? (
        <Spinner label="Đang xem lại các bài em đã làm…" />
      ) : recs.length > 0 ? (
        <View style={{ gap: 10 }}>
          {recs.slice(0, 3).map((rec) => {
            const hasAttempts = (rec.attempts ?? 0) > 0 || rec.action_kind === 'practice_wrong';
            const masteryVal = rec.current_mastery ?? rec.current_p_l ?? 0.3;
            const pct = Math.round(masteryVal * 100);
            const canPractice = Boolean(onStartPractice) && (
              (rec.action_kind === 'practice_topic' && rec.topic_type && rec.topic_id)
              || rec.action_kind === 'practice_wrong'
            );
            const canJumpLearn = Boolean(onGoLearn) && rec.action_kind === 'journey_node';

            return (
              <View
                key={rec.unit_id}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: t.card2,
                  borderWidth: 1,
                  borderColor: rec.due_urgent ? t.accent : t.line,
                  gap: 7,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <Txt f="bold" size={13.5} color={t.ink} style={{ flex: 1 }} numberOfLines={2}>
                    {rec.topic}
                  </Txt>
                  <Pill
                    text={hasAttempts ? `Nắm ${pct}%` : 'Mới'}
                    bg={hasAttempts ? (pct >= 60 ? t.goldSoft : t.dangerSoft) : t.tealSoft}
                    fg={hasAttempts ? (pct >= 60 ? t.goldInk : t.danger) : t.teal}
                    strong
                  />
                </View>

                {rec.reason || rec.recommendation_reason ? (
                  <Txt size={12} color={t.soft} style={{ lineHeight: 17 }} numberOfLines={2}>
                    {friendlyReason(rec.reason || rec.recommendation_reason || '')}
                  </Txt>
                ) : null}

                {(() => {
                  const sgkRef = rec.sgk_reference || 'SGK Lịch sử 7 - Bài 14';
                  return (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <BookOpen size={12} color={c.muc3} />
                      <Txt size={12} color={c.muc3} style={{ flex: 1 }}>{keepPages(sgkRef)}</Txt>
                    </View>
                  );
                })()}

                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {canPractice ? (
                    <BtButton
                      title="Luyện ngay"
                      tone="green"
                      size="sm"
                      onPress={() => onStartPractice?.(rec)}
                    />
                  ) : canJumpLearn ? (
                    <BtButton
                      title="Học ngay"
                      tone="green"
                      size="sm"
                      onPress={() => onGoLearn?.(rec.node_id)}
                    />
                  ) : null}
                  <BtButton
                    icon={Sparkles}
                    title="Hỏi Tiểu Tướng"
                    tone="ghost"
                    size="sm"
                    onPress={() => handleAskFromTopic(`Giải thích ngắn gọn giúp em những ý cần nhớ nhất về: ${rec.topic}`)}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <Txt size={13} color={t.soft} style={{ lineHeight: 19 }}>
          {hasActivity
            ? 'Các chủ điểm em đã luyện trên web đều đang ở mức ổn định. Tiếp tục chinh phục lộ trình ưu tiên bên trên nhé!'
            : 'Khi em học các chặng trong Chiến dịch hoặc Thách đấu, Tiểu Tướng sẽ tự động ghi nhận thêm các câu hay sai ở đây.'}
        </Txt>
      )}
    </BtCard>
  );

  // Cột trái sau khi đã làm bài đầu vào: Biểu đồ mạng nhện (1 lớp hoặc 2 lớp Trước/Sau) + nút Bước 4
  const renderSpiderColumn = () => {
    if (!preTest) return null;
    return (
      <View style={{ gap: 14 }}>
        <BtCard pad={16} style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Eyebrow text="Biểu đồ mạng nhện năng lực" />
              <SerifTitle size={19}>Em đang chắc và yếu phần nào?</SerifTitle>
            </View>
            <Pill text={`Mục tiêu ${adaptive.goalScore}+`} bg={t.goldSoft} fg={t.goldInk} strong />
          </View>

          <SpiderChart
            beforeValues={preTest.radarValues}
            afterValues={postTest?.radarValues ?? null}
            targetPct={targetPct}
            beforeLabel={`Lúc đầu (${preTest.score10}/10)`}
            afterLabel={postTest ? `Sau khi học (${postTest.score10}/10)` : 'Sau khi học'}
          />

          {/* Bảng so sánh ngắn 3 phần Trước – Sau khi đã làm Post-test */}
          {comparison ? (
            <View style={{ gap: 6, paddingTop: 4 }}>
              {comparison.perCampaign.map((row) => {
                const up = row.deltaPct > 0;
                const same = row.deltaPct === 0;
                return (
                  <View
                    key={row.campaignNo}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      backgroundColor: t.card2,
                      borderWidth: 1,
                      borderColor: t.line,
                      gap: 8,
                    }}
                  >
                    <Txt f="bold" size={13} color={t.ink} style={{ flex: 1 }}>{row.shortLabel}</Txt>
                    <Txt size={12.5} color={t.soft}>
                      {row.prePct}% → <Txt f="heavy" size={13} color={row.postPct >= targetPct ? t.green : t.ink}>{row.postPct}%</Txt>
                    </Txt>
                    <Pill
                      text={up ? `+${row.deltaPct}%` : same ? 'Giữ nguyên' : `${row.deltaPct}%`}
                      bg={up ? t.greenSoft : same ? t.tealSoft : t.dangerSoft}
                      fg={up ? t.green : same ? t.teal : t.danger}
                      strong
                    />
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* Nút Bước 4: Kiểm tra lại sau khi học + Xem đáp án */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
            <BtButton
              icon={Award}
              title={postTest ? 'Kiểm tra lại lần nữa' : 'Bước 4: Kiểm tra lại sau khi học (9 câu mới)'}
              tone={postTest ? 'ghost' : 'green'}
              size="md"
              onPress={() => setQuizPhase('post')}
              testID="start-posttest-btn"
            />
            <BtButton
              icon={reviewOpen ? ChevronUp : ChevronDown}
              title={reviewOpen ? 'Ẩn chi tiết đáp án' : 'Xem đáp án vừa làm'}
              tone="ghost"
              size="sm"
              onPress={() => setReviewOpen((o) => !o)}
              testID="toggle-review-btn"
            />
          </View>

          {!postTest ? (
            <Txt size={12} color={t.muted} style={{ lineHeight: 18 }}>
              Học xong phần yếu bên cạnh, bấm “Kiểm tra lại sau khi học” (9 câu mới hoàn toàn) để xem hình mạng nhện nở rộng và điểm tăng bao nhiêu nhé!
            </Txt>
          ) : null}

          {/* Bảng xem lại đáp án gọn (tùy chọn mở) */}
          {reviewOpen && activeReviewAttempt ? (
            <View style={{ gap: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: t.line }}>
              {postTest ? (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <BtButton
                    title={`Bài lúc đầu (${preTest.correctCount}/${preTest.totalCount})`}
                    tone={reviewPhase === 'pre' ? 'teal' : 'ghost'}
                    size="sm"
                    onPress={() => setReviewPhase('pre')}
                  />
                  <BtButton
                    title={`Bài sau khi học (${postTest.correctCount}/${postTest.totalCount})`}
                    tone={reviewPhase === 'post' ? 'green' : 'ghost'}
                    size="sm"
                    onPress={() => setReviewPhase('post')}
                  />
                </View>
              ) : null}
              {activeReviewQuestions.map((q, idx) => {
                const picked = activeReviewAttempt.answers[q.id];
                const ok = picked === q.answerIndex;
                return (
                  <View
                    key={q.id}
                    style={{
                      padding: 10,
                      borderRadius: 12,
                      backgroundColor: ok ? t.greenSoft : t.dangerSoft,
                      borderWidth: 1,
                      borderColor: ok ? t.green : t.danger,
                      gap: 4,
                    }}
                  >
                    <Txt f="bold" size={12.5} color={t.ink}>
                      Câu {idx + 1} (Phần {q.campaignNo}): {ok ? 'Đúng' : 'Chưa đúng'}
                    </Txt>
                    <Txt size={12} color={t.ink} style={{ lineHeight: 17 }}>{q.prompt}</Txt>
                    <Txt size={12} f="semibold" color={t.green}>
                      Đáp án đúng: {q.options[q.answerIndex]}
                    </Txt>
                    <Txt size={11.5} color={t.soft} style={{ lineHeight: 16 }}>{q.explanation}</Txt>
                  </View>
                );
              })}
            </View>
          ) : null}
        </BtCard>
      </View>
    );
  };

  // Cột phải sau khi đã làm Pre-test: Lộ trình Bứt phá theo thứ tự Yếu → Mạnh nối thẳng Chiến dịch
  const renderPriorityColumn = () => {
    if (!preTest) return null;
    return (
      <View style={{ gap: 14 }}>
        <BtCard pad={16} style={{ gap: 12 }} testID="adaptive-priority-list">
          <View style={{ gap: 3 }}>
            <Eyebrow text="Bước 3 · Thứ tự nên học (Phần yếu học trước)" />
            <SerifTitle size={19}>Nên học theo thứ tự: {orderText}</SerifTitle>
            <Txt size={12.5} color={t.soft} style={{ lineHeight: 18 }}>
              Không cần học cứng từ Phần 1. Em bấm thẳng vào phần đang yếu nhất để vào học ngay trên bản đồ Chiến dịch nhé!
            </Txt>
          </View>

          <View style={{ gap: 10 }}>
            {prioritySteps.map((step) => {
              const badgeLook = step.statusTag === 'urgent'
                ? { bg: t.dangerSoft, fg: t.danger, border: t.accent }
                : step.statusTag === 'strengthen'
                  ? { bg: t.goldSoft, fg: t.goldInk, border: t.bronze }
                  : { bg: t.greenSoft, fg: t.green, border: t.line };

              const currentScorePct = step.postPct ?? step.diagnosticPct;

              return (
                <View
                  key={step.campaignNo}
                  testID={`priority-step-${step.rank}-campaign-${step.campaignNo}`}
                  style={{
                    padding: 13,
                    borderRadius: 16,
                    backgroundColor: step.rank === 1 ? t.card : t.card2,
                    borderWidth: step.rank === 1 ? 2 : 1.5,
                    borderColor: badgeLook.border,
                    gap: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Pill text={step.statusLabel} bg={badgeLook.bg} fg={badgeLook.fg} strong />
                    <Txt size={12} f="semibold" color={t.muted}>
                      Tiến độ Chiến dịch: {step.sagaDone}/{step.sagaTotal} chặng ({step.sagaPct}%)
                    </Txt>
                  </View>

                  <View style={{ gap: 2 }}>
                    <Txt f="heavy" size={15} color={t.ink}>
                      Phần {step.campaignNo}: {step.meta.title}
                    </Txt>
                    <Txt size={12.5} color={t.soft} style={{ lineHeight: 18 }}>
                      {step.reason}
                    </Txt>
                  </View>

                  <View style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Txt size={11.5} f="semibold" color={t.muted}>
                        {step.postPct !== null
                          ? `Lúc đầu ${step.diagnosticPct}% → Sau khi học ${step.postPct}%`
                          : `Điểm lúc đầu: ${step.diagnosticCorrect}/${step.diagnosticTotal} câu (${step.diagnosticPct}%)`}
                      </Txt>
                      <Txt size={11.5} f="bold" color={currentScorePct >= targetPct ? t.green : t.accent}>
                        Mục tiêu {targetPct}%
                      </Txt>
                    </View>
                    <BtBar
                      value={Math.max(0.05, currentScorePct / 100)}
                      color={currentScorePct >= targetPct ? t.green : step.statusTag === 'urgent' ? t.accent : t.bronze}
                      height={7}
                      label={`Phần ${step.campaignNo}: ${currentScorePct}%`}
                    />
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 2 }}>
                    <BtButton
                      icon={Compass}
                      iconRight={ArrowRight}
                      title={`Vào học Phần ${step.campaignNo}`}
                      tone={step.rank === 1 ? 'green' : 'teal'}
                      size="sm"
                      onPress={() => handleJumpCampaign(step.campaignNo)}
                      testID={`open-campaign-${step.campaignNo}`}
                    />
                    {onAskTutor ? (
                      <BtButton
                        icon={Sparkles}
                        title="Hỏi Tiểu Tướng phần này"
                        tone="ghost"
                        size="sm"
                        onPress={() => handleAskFromTopic(step.meta.tutorPrompt)}
                      />
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </BtCard>
      </View>
    );
  };

  return (
    <HubFrame embedded={embedded}>
      {/* Đầu trang gọn nhẹ đồng bộ với hệ thống */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 240, gap: 2 }}>
          <Eyebrow text="Hồ sơ học tập · Tiểu Tướng" />
          <SerifTitle size={24}>Năng lực & Lộ trình ôn tập</SerifTitle>
          <Txt size={13.5} color={t.muted} style={{ lineHeight: 20 }}>
            Chọn điểm mục tiêu → Làm 9 câu kiểm tra đầu vào → Học phần yếu trước → Kiểm tra lại xem mình tiến bộ thế nào.
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {preTest && !quizPhase ? (
            <BtButton
              icon={RotateCcw}
              title="Đổi mục tiêu / Làm lại"
              tone="ghost"
              size="sm"
              onPress={handleResetPath}
              testID="reset-adaptive-btn"
            />
          ) : null}
          <BtButton
            icon={RefreshCw}
            title="Cập nhật"
            tone="ghost"
            size="sm"
            loading={bktLoading}
            onPress={loadBktRecommendations}
          />
          {onClose ? <BtButton title="Đóng" tone="ghost" size="sm" onPress={onClose} /> : null}
        </View>
      </View>

      {/* Dải tiến trình 4 bước rõ ràng */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="adaptive-stepper">
        {STEP_LABELS.map((item) => {
          const isDone = (item.step === 1 && Boolean(preTest))
            || (item.step === 2 && Boolean(preTest))
            || (item.step === 3 && Boolean(postTest))
            || (item.step === 4 && Boolean(postTest));
          const isCurrent = item.step === activeStepNumber && !isDone;
          return (
            <View
              key={item.step}
              style={{
                flexGrow: 1,
                flexBasis: 140,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 11,
                paddingVertical: 9,
                borderRadius: 12,
                backgroundColor: isDone ? t.greenSoft : isCurrent ? t.tealSoft : t.card,
                borderWidth: 1.5,
                borderColor: isDone ? t.green : isCurrent ? t.teal : t.line,
              }}
            >
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isDone ? t.green : isCurrent ? t.teal : t.card2,
                }}
              >
                {isDone ? (
                  <CheckCircle2 size={14} color="#ffffff" />
                ) : (
                  <Txt size={11.5} f="heavy" color={isCurrent ? '#ffffff' : t.muted}>{item.step}</Txt>
                )}
              </View>
              <Txt size={12.5} f={isDone || isCurrent ? 'bold' : 'semibold'} color={isDone ? t.green : isCurrent ? t.teal : t.soft}>
                {item.title}
              </Txt>
            </View>
          );
        })}
      </View>

      {/* Khi đang làm bài kiểm tra đầu vào / đầu ra */}
      {quizPhase ? (
        <DiagnosticQuizRunner
          phase={quizPhase}
          goalScore={adaptive.goalScore}
          onCancel={() => setQuizPhase(null)}
          onSubmit={handleQuizSubmit}
        />
      ) : !preTest ? (
        /* Trạng thái ban đầu: Bước 1 (Chọn mục tiêu) + Bước 2 (Bắt đầu Test đầu vào 9 câu) */
        <>
          <BtCard tone="hero" pad={18} style={{ gap: 14 }} testID="adaptive-goal-card">
            <View style={{ gap: 4 }}>
              <Eyebrow text="Bước 1 & 2 · Bắt đầu lộ trình của em" color={t.gold} />
              <SerifTitle size={21} color={t.onHero}>
                Em muốn đạt mấy điểm? Làm nhanh 9 câu để biết mình yếu phần nào
              </SerifTitle>
              <Txt size={13} color={t.onHeroMuted} style={{ lineHeight: 19 }}>
                Chỉ mất khoảng 3 phút. Tiểu Tướng sẽ vẽ biểu đồ mạng nhện 5 mặt và xếp thứ tự học từ phần em yếu nhất trước, nối thẳng vào bản đồ Chiến dịch.
              </Txt>
            </View>

            {/* 3 thẻ mục tiêu 7+ / 8+ / 9+ */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {GOAL_OPTIONS.map((opt) => {
                const active = adaptive.goalScore === opt.score;
                return (
                  <Pressable
                    key={opt.score}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    testID={`goal-option-${opt.score}`}
                    onPress={() => handleSelectGoal(opt.score)}
                    style={{
                      flexGrow: 1,
                      flexBasis: 170,
                      padding: 13,
                      borderRadius: 14,
                      backgroundColor: active ? t.goldSoft : 'rgba(255,255,255,0.10)',
                      borderWidth: 2,
                      borderColor: active ? t.gold : 'rgba(255,255,255,0.24)',
                      gap: 4,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Txt f="heavy" size={20} color={active ? t.goldInk : '#ffffff'}>{opt.badge}</Txt>
                      <Pill
                        text={active ? 'Đang chọn' : `≥ ${opt.targetPct}%`}
                        bg={active ? t.gold : 'rgba(255,255,255,0.16)'}
                        fg={active ? '#3d2600' : '#ffffff'}
                        strong
                      />
                    </View>
                    <Txt f="bold" size={13.5} color={active ? t.ink : '#ffffff'}>{opt.label}</Txt>
                    <Txt size={11.5} color={active ? t.soft : t.onHeroMuted} style={{ lineHeight: 16 }}>
                      {opt.summary}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingTop: 2 }}>
              <BtButton
                icon={Target}
                iconRight={ArrowRight}
                title={`Làm bài kiểm tra đầu vào (9 câu · Mục tiêu ${adaptive.goalScore}+)`}
                tone="gold"
                size="lg"
                onPress={() => setQuizPhase('pre')}
                testID="start-pretest-btn"
              />
            </View>
          </BtCard>

          {/* 2 cột tổng quan trước khi làm kiểm tra đầu vào */}
          <Columns
            split={1.08}
            left={(
              <BtCard pad={16} style={{ gap: 10 }}>
                <View style={{ gap: 2 }}>
                  <Eyebrow text="Biểu đồ mạng nhện năng lực" />
                  <SerifTitle size={19}>Em đang chắc và yếu phần nào?</SerifTitle>
                </View>
                <SpiderChart
                  beforeValues={bktRadar}
                  targetPct={targetPct}
                  beforeLabel="Từ các bài em đã làm"
                />
                <Txt size={12.5} color={t.soft} center style={{ lineHeight: 18 }}>
                  {bktRadar
                    ? 'Biểu đồ tạm vẽ từ các bài em đã làm trước đó. Làm 9 câu kiểm tra đầu vào bên trên để Tiểu Tướng xếp thứ tự học phần yếu trước.'
                    : 'Chưa có bài kiểm tra đầu vào. Em chọn mục tiêu rồi làm nhanh 9 câu bên trên để xem hình mạng nhện năng lực của mình nhé!'}
                </Txt>
              </BtCard>
            )}
            right={renderBktSection()}
          />
        </>
      ) : (
        /* Trạng thái đã có bài đầu vào (Bước 3 đang học hoặc Bước 4 đã kiểm tra lại) */
        <>
          {comparison ? (
            <BtCard tone={comparison.reachedGoal ? 'teal' : 'gold'} pad={16} style={{ gap: 12 }} testID="pre-post-comparison-card">
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                <View style={{ flex: 1, minWidth: 220, gap: 3 }}>
                  <Eyebrow
                    text="So sánh Trước và Sau khi học"
                    color={comparison.reachedGoal ? t.teal : t.goldInk}
                  />
                  <SerifTitle size={19}>{comparison.headline}</SerifTitle>
                  <Txt size={13} color={t.soft} style={{ lineHeight: 19 }}>{comparison.detail}</Txt>
                </View>
                <Pill
                  text={comparison.reachedGoal ? `Đạt mục tiêu ${adaptive.goalScore}+` : `Mục tiêu ${adaptive.goalScore}+`}
                  bg={comparison.reachedGoal ? t.greenSoft : t.card}
                  fg={comparison.reachedGoal ? t.green : t.goldInk}
                  strong
                />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <StatTile value={`${comparison.preScore10}/10`} label={`Lúc đầu (${preTest.correctCount}/${preTest.totalCount})`} color={t.accent} />
                <StatTile value={`${comparison.postScore10}/10`} label={`Sau khi học (${postTest?.correctCount ?? 0}/${postTest?.totalCount ?? 9})`} color={t.green} />
                <StatTile
                  value={`${comparison.deltaScore10 >= 0 ? '+' : ''}${comparison.deltaScore10} điểm`}
                  label={totalSagaStages > 0 ? `Chiến dịch: ${totalSagaDone}/${totalSagaStages} chặng` : 'Mức tăng điểm'}
                  color={comparison.deltaScore10 >= 0 ? t.teal : t.accent}
                />
              </View>
            </BtCard>
          ) : (
            <TtSays tone="card">
              <Txt f="heavy" size={12.5} color={t.teal}>Gợi ý học của Tiểu Tướng dành cho em</Txt>
              <Txt size={13.5} color={t.ink} style={{ lineHeight: 20 }}>
                {buildAdaptiveSummaryMessage(adaptive.goalScore, preTest, prioritySteps)}
              </Txt>
            </TtSays>
          )}

          {/* Hai cột chính: Biểu đồ mạng nhện (trái) + Thứ tự học nối thẳng Chiến dịch (phải) */}
          <Columns split={1.04} left={renderSpiderColumn()} right={renderPriorityColumn()} />

          {/* Phần bổ trợ từ BKT trên máy chủ */}
          {renderBktSection()}
        </>
      )}

      {/* Nút giải thích dễ hiểu cách hệ thống tính điểm năng lực */}
      <View style={{ alignItems: 'flex-start', paddingTop: 4 }}>
        <BtButton
          icon={Info}
          title="Tiểu Tướng tính mức hiểu bài thế nào?"
          tone="ghost"
          size="sm"
          onPress={() => setBktExplainerOpen(true)}
        />
      </View>

      {bktExplainerOpen ? (
        <Sheet
          open={bktExplainerOpen}
          onClose={() => setBktExplainerOpen(false)}
          title="Cách Tiểu Tướng đánh giá năng lực"
          subtitle="Chấm bài gần gũi như thầy cô: phân biệt thuộc thật, khoanh may và lỡ tay"
          footer={
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <Btn title="Đã hiểu" tone="thuy" onPress={() => setBktExplainerOpen(false)} />
            </View>
          }
        >
          <View style={{ gap: 10 }}>
            <Txt size={13.5} color={t.ink} style={{ lineHeight: 20 }}>
              Tiểu Tướng kết hợp bài kiểm tra 9 câu (lúc đầu và sau khi học) cùng các câu em đã làm trong Chiến dịch, dựa theo 4 quy tắc dễ hiểu:
            </Txt>
            {[
              {
                title: '1. Không đánh giá em từ con số 0',
                badge: `Mức nền ${Math.round(params.p_l0 * 100)}%`,
                desc: `Trước khi có bài làm, Tiểu Tướng tạm ước lượng em đã nhớ sơ khoảng ${Math.round(params.p_l0 * 100)}% kiến thức trên lớp, rồi điều chỉnh ngay theo bài làm thực tế.`,
              },
              {
                title: '2. Phân biệt “thuộc thật” với “khoanh may”',
                badge: `Khoanh may ${Math.round(params.p_g * 100)}%`,
                desc: `Trắc nghiệm 4 đáp án luôn có ${Math.round(params.p_g * 100)}% cơ hội chọn đại mà đúng. Vì thế Tiểu Tướng cần em làm đúng ổn định (từ ${Math.round((params.mastery_threshold || 0.6) * 100)}% trở lên) mới xác nhận là đã nắm chắc.`,
              },
              {
                title: '3. Cảm thông khi em lỡ tay đọc nhầm',
                badge: `Trừ hao nhầm ${Math.round(params.p_s * 100)}%`,
                desc: `Nếu em đang làm bài tốt mà bất chợt sai 1 câu do vội, mức đánh giá không bị tụt mạnh ngay vì luôn trừ hao khoảng ${Math.round(params.p_s * 100)}% khả năng nhầm ngoài ý muốn.`,
              },
              {
                title: '4. Càng ôn càng chắc — bỏ lâu sẽ tự nhắc',
                badge: `Tăng +${Math.round(params.p_t * 100)}%/lần`,
                desc: `Mỗi lần luyện tập hoặc gỡ câu sai, mức hiểu bài sẽ tăng thêm. Ngược lại, phần nào bỏ lâu chưa xem lại sẽ giảm dần (~5%/ngày) để Tiểu Tướng kịp nhắc em ôn lại.`,
              },
            ].map((item) => (
              <BtCard key={item.title} tone="sunk" pad={12} style={{ gap: 5 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <Txt f="bold" size={13.5} color={t.ink} style={{ flex: 1 }}>{item.title}</Txt>
                  <Pill text={item.badge} bg={t.tealSoft} fg={t.teal} strong />
                </View>
                <Txt size={12.5} color={t.soft} style={{ lineHeight: 19 }}>{item.desc}</Txt>
              </BtCard>
            ))}
            <Txt size={11.5} color={t.muted} style={{ lineHeight: 17 }}>
              Mẹo nhỏ: Em cứ học phần được xếp đầu tiên trước rồi làm lại bài kiểm tra 9 câu mới để thấy hình mạng nhện nở rộng rõ rệt nhé!
            </Txt>
          </View>
        </Sheet>
      ) : null}
    </HubFrame>
  );
};
