/**
 * Trung tâm AI cho học sinh — đồng bộ hệ thiết kế "Binh thư Sát Thát":
 * - Tổng quan năng lực thật theo 4 mảng kiến thức Lịch sử 7 (KNTT Bài 14)
 * - 1 điểm vào duy nhất cho Lộ trình ôn tập cá nhân hóa 3 bước
 * - Nối thẳng sang Luyện tập, Chiến dịch và Hỏi Tiểu Tướng
 */
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
  BookOpen,
  Calendar,
  Info,
  RefreshCw,
  Sparkles,
} from 'lucide-react-native';
import * as aiApi from '@/api/aiApi';
import { PersonalizedRoadmapView } from '@/components/ai/PersonalizedRoadmapView';
import type { Session } from '@/components/auth';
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
} from '@/components/portal/StudentDesign';
import { Btn, Sheet, Spinner, Txt } from '@/components/ui';
import { getRoadmapStats, loadStoredRoadmapPlan, type PersonalizedRoadmapPlan } from '@/lib/personalized-roadmap';
import type { BktPillarItem, BktRecommendationItem, BktRecommendationsResponse } from '@/types/ai';

export type AiHubView = 'hub' | 'roadmap';

export interface AiHubDashboardProps {
  session: Session;
  onOpenSource?: (kind: string, id: number) => void;
  onStartPractice?: (rec: BktRecommendationItem) => void;
  onGoLearn?: (nodeId?: number) => void;
  onAskTutor?: (question: string) => void;
  onClose?: () => void;
  embedded?: boolean;
}

const DEFAULT_PILLARS: BktPillarItem[] = [
  { pillar_id: 'KHANG_CHIEN_1', label: 'Kháng chiến chống Mông Cổ lần 1 (1258)', sgk_reference: 'Bài 14 · Mục 1', has_data: false, answered: 0, correct: 0, accuracy_pct: null, avg_mastery: 0.3, status: 'Chưa đánh giá' },
  { pillar_id: 'KHANG_CHIEN_2', label: 'Kháng chiến chống quân Nguyên lần 2 (1285)', sgk_reference: 'Bài 14 · Mục 2', has_data: false, answered: 0, correct: 0, accuracy_pct: null, avg_mastery: 0.3, status: 'Chưa đánh giá' },
  { pillar_id: 'KHANG_CHIEN_3', label: 'Kháng chiến chống quân Nguyên lần 3 (1287–1288)', sgk_reference: 'Bài 14 · Mục 3', has_data: false, answered: 0, correct: 0, accuracy_pct: null, avg_mastery: 0.3, status: 'Chưa đánh giá' },
  { pillar_id: 'NHAN_VAT_HOI_NGHI', label: 'Nhân vật, Hội nghị & Nghệ thuật quân sự', sgk_reference: 'Bài 14 · Mục 4', has_data: false, answered: 0, correct: 0, accuracy_pct: null, avg_mastery: 0.3, status: 'Chưa đánh giá' },
];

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

export const AiHubDashboard: React.FC<AiHubDashboardProps> = ({
  session,
  onStartPractice,
  onGoLearn,
  onAskTutor,
  onClose,
  embedded = false,
}) => {
  const t = useBT();
  const [activeView, setActiveView] = useState<AiHubView>('hub');
  const [bktData, setBktData] = useState<BktRecommendationsResponse | null>(null);
  const [bktLoading, setBktLoading] = useState<boolean>(false);
  const [bktExplainerOpen, setBktExplainerOpen] = useState<boolean>(false);
  const [storedPlan, setStoredPlan] = useState<PersonalizedRoadmapPlan | null>(() => loadStoredRoadmapPlan(session.user.id));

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

  useEffect(() => {
    if (activeView === 'hub') {
      setStoredPlan(loadStoredRoadmapPlan(session.user.id));
    }
  }, [activeView, session.user.id]);

  const handleAskFromBkt = (topicTitle: string) => {
    onAskTutor?.(`Giải thích ngắn gọn giúp em những ý cần nhớ nhất về: ${topicTitle}`);
  };

  if (activeView === 'roadmap') {
    return (
      <HubFrame embedded={embedded}>
        <PersonalizedRoadmapView
          userId={session.user.id}
          bktData={bktData}
          onBackToHub={() => setActiveView('hub')}
          onStartPractice={onStartPractice}
          onAskTutor={(q) => onAskTutor?.(q)}
          onGoLearn={onGoLearn}
        />
      </HubFrame>
    );
  }

  const recs = bktData?.recommendations ?? [];
  const params = bktData?.bkt_parameters ?? { p_l0: 0.3, p_t: 0.15, p_g: 0.25, p_s: 0.1, mastery_threshold: 0.6 };
  const summary = bktData?.profile_summary;
  const pillars = bktData?.profile?.campaign_breakdown?.length ? bktData.profile.campaign_breakdown : DEFAULT_PILLARS;
  const hasActivity = Boolean(summary?.has_activity);
  const diagnosisText = bktData?.profile?.ai_diagnosis
    || (hasActivity
      ? `Em đã hoàn thành ${summary?.answered ?? 0} câu hỏi (đạt ${summary?.accuracy ?? 0}%). Tiểu Tướng đang ưu tiên những phần em còn dễ nhầm ở cột bên cạnh.`
      : 'Tiểu Tướng chưa có bài làm nào của em để đo năng lực thật. Hãy làm nhanh vài câu ở mục Luyện tập hoặc lập lịch ôn 3 bước bên cạnh để bắt đầu nhé.');

  const planStats = storedPlan ? getRoadmapStats(storedPlan) : null;

  const statusTone = (item: BktPillarItem) => {
    if (!item.has_data) return { bg: t.card2, fg: t.muted };
    if (item.avg_mastery >= 0.75) return { bg: t.greenSoft, fg: t.green };
    if (item.avg_mastery >= 0.55) return { bg: t.goldSoft, fg: t.goldInk };
    return { bg: t.dangerSoft, fg: t.danger };
  };

  const leftColumn = (
    <BtCard pad={16} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Eyebrow text="Đánh giá theo 4 mảng kiến thức" />
          <SerifTitle size={19}>Em đang chắc và yếu phần nào?</SerifTitle>
        </View>
        {bktData?.profile?.mastery_rank ? (
          <Pill text={bktData.profile.mastery_rank} bg={t.tealSoft} fg={t.teal} strong />
        ) : null}
      </View>

      {bktLoading && !bktData ? (
        <Spinner label="Tiểu Tướng đang tổng hợp kết quả làm bài…" />
      ) : (
        <View style={{ gap: 10 }}>
          {pillars.map((p) => {
            const st = statusTone(p);
            const pct = p.has_data ? (p.accuracy_pct ?? Math.round((p.avg_mastery ?? 0) * 100)) : 0;
            return (
              <View
                key={p.pillar_id}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: t.card2,
                  borderWidth: 1,
                  borderColor: t.line,
                  gap: 7,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <Txt f="bold" size={14} color={t.ink}>{p.label}</Txt>
                    <Txt size={11.5} color={t.muted}>
                      {p.has_data
                        ? `Đã làm ${p.answered} câu (đúng ${p.correct}/${p.answered} · ${pct}%)`
                        : `${p.sgk_reference || 'Bài 14'} · Chưa có lượt làm bài`}
                    </Txt>
                  </View>
                  <Pill text={p.status} bg={st.bg} fg={st.fg} strong />
                </View>

                <BtBar
                  value={p.has_data ? Math.max(0.06, pct / 100) : 0}
                  color={!p.has_data ? t.line2 : pct >= 75 ? t.green : pct >= 55 ? t.bronze : t.accent}
                  height={7}
                  label={`${p.label}: ${p.has_data ? `${pct}%` : 'Chưa đánh giá'}`}
                />

                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 6, flexWrap: 'wrap' }}>
                  {onStartPractice && p.topic_type && p.topic_id ? (
                    <BtButton
                      title="Ôn phần này"
                      tone="ghost"
                      size="sm"
                      onPress={() => onStartPractice({
                        unit_id: p.pillar_id,
                        topic: p.label,
                        action_kind: 'practice_topic',
                        topic_type: p.topic_type,
                        topic_id: p.topic_id,
                      })}
                    />
                  ) : null}
                  {onAskTutor ? (
                    <BtButton
                      icon={Sparkles}
                      title="Hỏi Tiểu Tướng"
                      tone="ghost"
                      size="sm"
                      onPress={() => handleAskFromBkt(p.label)}
                    />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </BtCard>
  );

  const rightColumn = (
    <View style={{ gap: 14 }}>
      {/* 1 thẻ duy nhất cho Lộ trình theo ngày */}
      <BtCard tone="hero" pad={16} style={{ gap: 10 }}>
        <Eyebrow text={storedPlan ? 'Kế hoạch đang theo' : 'Lộ trình cá nhân'} color={t.gold} />
        <SerifTitle size={20} color={t.onHero}>
          {storedPlan ? 'Lịch ôn tập hằng ngày của em' : 'Lập lịch ôn tập gọn theo ngày'}
        </SerifTitle>
        <Txt size={13} color={t.onHeroMuted} style={{ lineHeight: 19 }}>
          {storedPlan && planStats
            ? `Em đã hoàn thành ${planStats.doneTasks}/${planStats.totalTasks} nhiệm vụ (${planStats.percent}%) trong kế hoạch ${planStats.totalDays} ngày.`
            : 'Chỉ cần 3 bước (mục tiêu, lịch rảnh và mức độ hiện tại) để xếp việc ôn phù hợp từng ngày.'}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 2 }}>
          <BtButton
            icon={Calendar}
            title={storedPlan ? 'Mở lịch học hôm nay' : 'Lập lộ trình 3 bước'}
            tone="gold"
            size="md"
            onPress={() => setActiveView('roadmap')}
            testID="aihub-roadmap-btn"
          />
        </View>
      </BtCard>

      {/* Danh sách chủ điểm nên ưu tiên */}
      <BtCard pad={16} style={{ gap: 10 }}>
        <View>
          <Eyebrow text="Việc nên ưu tiên" />
          <SerifTitle size={18}>Chủ điểm cần xem lại</SerifTitle>
        </View>

        {bktLoading && !recs.length ? (
          <Spinner label="Đang tìm chủ điểm phù hợp…" />
        ) : recs.length > 0 ? (
          <View style={{ gap: 10 }}>
            {recs.slice(0, 4).map((rec) => {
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
                    gap: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <Txt f="bold" size={13.5} color={t.ink} style={{ flex: 1 }} numberOfLines={2}>
                      {rec.topic}
                    </Txt>
                    <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                      {rec.due_urgent ? <Pill text="Ưu tiên" bg={t.dangerSoft} fg={t.danger} strong /> : null}
                      <Pill
                        text={hasAttempts ? `${pct}%` : 'Khởi đầu'}
                        bg={hasAttempts ? (pct >= 60 ? t.goldSoft : t.dangerSoft) : t.tealSoft}
                        fg={hasAttempts ? (pct >= 60 ? t.goldInk : t.danger) : t.teal}
                        strong
                      />
                    </View>
                  </View>

                  {rec.reason || rec.recommendation_reason ? (
                    <Txt size={12} color={t.soft} style={{ lineHeight: 17 }} numberOfLines={2}>
                      {rec.reason || rec.recommendation_reason}
                    </Txt>
                  ) : null}

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <BookOpen size={12} color={t.muted} />
                    <Txt size={11.5} color={t.muted} numberOfLines={1} style={{ flex: 1 }}>
                      {rec.sgk_reference || 'SGK Lịch sử 7 - Bài 14'}
                    </Txt>
                  </View>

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
                      onPress={() => handleAskFromBkt(rec.topic)}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        ) : hasActivity ? (
          <Txt size={13} color={t.green} f="semibold">
            Các chủ điểm em đã làm đều đang ở mức ổn định. Hãy tiếp tục chinh phục chặng tiếp theo nhé!
          </Txt>
        ) : (
          <View style={{ gap: 10 }}>
            <Txt size={13} color={t.soft} style={{ lineHeight: 19 }}>
              Chưa có câu sai hay chủ đề yếu nào vì em chưa bắt đầu làm bài.
            </Txt>
            {onStartPractice ? (
              <BtButton
                title="Làm bài kiểm tra ngắn ngay"
                tone="green"
                size="sm"
                onPress={() => onStartPractice({ unit_id: 'START', topic: 'Khởi động kiến thức' })}
              />
            ) : null}
          </View>
        )}
      </BtCard>
    </View>
  );

  return (
    <HubFrame embedded={embedded}>
      {/* Đầu trang gọn nhẹ đồng bộ với Doanh trại / Hỏi Tiểu Tướng */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 240, gap: 2 }}>
          <Eyebrow text="Hồ sơ học tập · Tiểu Tướng" />
          <SerifTitle size={24}>Năng lực & Lộ trình ôn tập</SerifTitle>
          <Txt size={13.5} color={t.muted} style={{ lineHeight: 20 }}>
            Xem phần kiến thức nào em đã chắc, phần nào hay nhầm và lịch ôn gọn nhẹ mỗi ngày.
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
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

      {/* Khối tóm tắt năng lực thực tế */}
      {hasActivity && summary ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <StatTile value={`${summary.accuracy ?? 0}%`} label={`Chính xác (${summary.answered ?? 0} câu)`} color={t.teal} />
          <StatTile value={`${summary.streak_current ?? 0} ngày`} label="Chuỗi học tập" color={t.green} />
          <StatTile
            value={`${(summary.wrong_questions_count ?? 0) > 0 ? summary.wrong_questions_count : (summary.weak_topics_count ?? 0)}`}
            label={(summary.wrong_questions_count ?? 0) > 0 ? 'Câu sai chưa gỡ' : 'Phần cần ôn lại'}
            color={t.accent}
          />
        </View>
      ) : null}

      <TtSays tone={hasActivity ? 'card' : 'light'}>
        <Txt f="heavy" size={12.5} color={t.teal}>Nhận xét của Tiểu Tướng</Txt>
        <Txt size={13.5} color={t.ink} style={{ lineHeight: 20 }}>{diagnosisText}</Txt>
        {summary?.upcoming_assignment ? (
          <View style={{ paddingTop: 4, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pill
              text={`Sắp tới: ${summary.upcoming_assignment.title} (còn ${summary.upcoming_assignment.days_left} ngày)`}
              bg={t.dangerSoft}
              fg={t.danger}
              strong
            />
          </View>
        ) : null}
      </TtSays>

      {/* Hai cột đồng bộ màn rộng */}
      <Columns split={1.15} left={leftColumn} right={rightColumn} />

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
          subtitle="Chấm bài như thầy cô: phân biệt thuộc thật, khoanh may và lỡ tay"
          footer={
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <Btn title="Đã hiểu" tone="thuy" onPress={() => setBktExplainerOpen(false)} />
            </View>
          }
        >
          <View style={{ gap: 10 }}>
            <Txt size={13.5} color={t.ink} style={{ lineHeight: 20 }}>
              Điểm đúng/sai đơn thuần đôi khi chưa phản ánh đúng sức học thật: có câu em khoanh đại vẫn trúng, cũng có câu em thuộc bài nhưng đọc vội nên sai. Vì vậy hệ thống dựa vào 4 nguyên tắc gần gũi sau:
            </Txt>
            {[
              {
                title: '1. Không đánh giá em từ con số 0',
                badge: `Mức nền ${Math.round(params.p_l0 * 100)}%`,
                desc: `Trước khi làm bài, hệ thống tạm ước lượng em đã nhớ sơ khoảng ${Math.round(params.p_l0 * 100)}% kiến thức đã nghe trên lớp, rồi mới điều chỉnh theo bài làm thực tế.`,
              },
              {
                title: '2. Phân biệt “thuộc thật” với “khoanh may”',
                badge: `Đoán trúng ${Math.round(params.p_g * 100)}%`,
                desc: `Câu trắc nghiệm 4 đáp án luôn có ${Math.round(params.p_g * 100)}% cơ hội chọn đại mà đúng. Vì thế hệ thống cần em làm đúng ổn định qua vài câu (từ ${Math.round((params.mastery_threshold || 0.6) * 100)}% trở lên) mới công nhận là đã nắm chắc.`,
              },
              {
                title: '3. Cảm thông khi em lỡ tay đọc nhầm',
                badge: `Sơ suất ${Math.round(params.p_s * 100)}%`,
                desc: `Nếu em đang làm bài tốt mà bất chợt sai một câu do vội vàng, mức đánh giá không bị tụt mạnh ngay vì luôn trừ hao khoảng ${Math.round(params.p_s * 100)}% khả năng nhầm ngoài ý muốn.`,
              },
              {
                title: '4. Càng ôn càng chắc — bỏ lâu sẽ tự nhắc',
                badge: `Tiến bộ +${Math.round(params.p_t * 100)}%/lần`,
                desc: `Mỗi lần luyện tập hoặc gỡ một câu sai, độ hiểu bài tăng thêm (+${Math.round(params.p_t * 100)}% phần còn thiếu). Ngược lại, phần nào bỏ qua nhiều ngày chưa xem lại sẽ giảm dần (~5%/ngày) để hệ thống kịp nhắc em ôn trước kỳ kiểm tra.`,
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
              Ghi chú chuyên môn: Các quy tắc trên được tính tự động bằng mô hình BKT 4 tham số và đường cong quên lãng Ebbinghaus.
            </Txt>
          </View>
        </Sheet>
      ) : null}
    </HubFrame>
  );
};
