/**
 * Lộ trình ôn tập cá nhân hóa theo ngày — đồng bộ hoàn toàn hệ thiết kế "Binh thư Sát Thát":
 * - Trang giới thiệu gọn với 3 bước lập lịch
 * - Wizard 3 bước thật: 1. Mục tiêu & thời gian → 2. Mức độ từng mảng → 3. Xem tóm tắt & Tạo lịch
 * - Dashboard: Hôm nay / Tuần / Tháng, tự điều chỉnh theo tiến độ làm bài, đọc hướng dẫn Bài 14, thêm/ghim/dời việc
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Clock,
  MoreHorizontal,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import {
  BtBar,
  BtButton,
  BtCard,
  Columns,
  Eyebrow,
  Pill,
  SegTabs,
  SerifTitle,
  TtSays,
  useBT,
} from '@/components/portal/StudentDesign';
import { Btn, Field, Sheet, Txt, useToast } from '@/components/ui';
import {
  addCustomRoadmapTask,
  createDefaultWizardConfig,
  generatePersonalizedRoadmap,
  getRoadmapStats,
  GOAL_TIER_META,
  loadStoredRoadmapPlan,
  moveRoadmapTaskOrder,
  moveRoadmapTaskToNextDay,
  PILLAR_ID_TO_KEY,
  PILLAR_META,
  rebalanceRoadmapWithAiBkt,
  removeOrSkipRoadmapTask,
  saveStoredRoadmapPlan,
  toggleRoadmapTaskDone,
  toggleRoadmapTaskPin,
  type FoundationLevel,
  type GoalTier,
  type PersonalizedRoadmapPlan,
  type PillarKey,
  type RoadmapDayTask,
  type RoadmapReadingGuide,
  type RoadmapWizardConfig,
  type StudyPurpose,
} from '@/lib/personalized-roadmap';
import type { BktRecommendationItem, BktRecommendationsResponse } from '@/types/ai';

export interface PersonalizedRoadmapViewProps {
  userId: number;
  bktData?: BktRecommendationsResponse | null;
  onBackToHub?: () => void;
  onStartPractice?: (rec: BktRecommendationItem) => void;
  onAskTutor?: (question: string) => void;
  onGoLearn?: (nodeId?: number) => void;
}

type Stage = 'landing' | 'wizard' | 'dashboard';
type ViewScope = 'today' | 'week' | 'month';

const WEEKDAY_VN = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const REST_DAY_BUTTONS: Array<{ day: number; label: string }> = [
  { day: 1, label: 'T2' },
  { day: 2, label: 'T3' },
  { day: 3, label: 'T4' },
  { day: 4, label: 'T5' },
  { day: 5, label: 'T6' },
  { day: 6, label: 'T7' },
  { day: 0, label: 'CN' },
];

const CONCERN_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'nho_moc_nam', label: 'Hay quên mốc năm & địa danh' },
  { id: 'nham_nhan_vat', label: 'Dễ nhầm tên danh tướng / tướng giặc' },
  { id: 'phan_tich_nguyen_nhan', label: 'Khó làm câu hỏi Vận dụng / Nguyên nhân' },
  { id: 'it_thoi_gian', label: 'Ít thời gian ôn trước kỳ thi' },
  { id: 'kho_hoc_deu', label: 'Khó duy trì học đều mỗi ngày' },
];

function formatVnDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  return `${WEEKDAY_VN[d.getDay()] ?? ''}, ${dateStr.slice(8, 10)}/${dateStr.slice(5, 7)}`;
}

function formatShortRange(days: PersonalizedRoadmapPlan['days']): string {
  if (!days.length) return '';
  const fmt = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
  return `${fmt(days[0].date)} – ${fmt(days[days.length - 1].date)}`;
}

export const PersonalizedRoadmapView: React.FC<PersonalizedRoadmapViewProps> = ({
  userId,
  bktData,
  onBackToHub,
  onStartPractice,
  onAskTutor,
  onGoLearn,
}) => {
  const t = useBT();
  const toast = useToast();

  const [plan, setPlan] = useState<PersonalizedRoadmapPlan | null>(null);
  const [stage, setStage] = useState<Stage>('landing');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [quickGoalEditOnly, setQuickGoalEditOnly] = useState(false);
  const [config, setConfig] = useState<RoadmapWizardConfig>(() => createDefaultWizardConfig(bktData));

  const [viewScope, setViewScope] = useState<ViewScope>('today');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [expandedReasonIds, setExpandedReasonIds] = useState<Set<string>>(new Set());
  const [openTaskMenuId, setOpenTaskMenuId] = useState<string | null>(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPillar, setNewTaskPillar] = useState<PillarKey>('KC3');
  const [newTaskMinutes, setNewTaskMinutes] = useState('15');
  const [activeGuide, setActiveGuide] = useState<{ dayDate: string; task: RoadmapDayTask; guide: RoadmapReadingGuide } | null>(null);

  useEffect(() => {
    const saved = loadStoredRoadmapPlan(userId);
    if (saved) {
      setPlan(saved);
      setConfig(saved.config);
      setStage('dashboard');
    }
  }, [userId]);

  const realRatingsByPillar = useMemo(() => {
    const map: Partial<Record<PillarKey, { pct: number; answered: number }>> = {};
    for (const item of bktData?.profile?.campaign_breakdown ?? []) {
      const k = PILLAR_ID_TO_KEY[item.pillar_id];
      if (k && item.has_data) {
        map[k] = {
          pct: item.accuracy_pct ?? Math.round((item.avg_mastery ?? 0.3) * 100),
          answered: item.answered,
        };
      }
    }
    return map;
  }, [bktData]);

  const savePlan = (next: PersonalizedRoadmapPlan | null) => {
    setPlan(next);
    saveStoredRoadmapPlan(userId, next);
  };

  const currentDay = useMemo(() => {
    if (!plan || !plan.days.length) return null;
    const idx = Math.min(plan.days.length - 1, Math.max(0, selectedDayIdx));
    return plan.days[idx];
  }, [plan, selectedDayIdx]);

  const handleCreateRoadmap = () => {
    const generated = generatePersonalizedRoadmap({ ...config, generationMode: 'ai_bkt' }, bktData);
    savePlan(generated);
    setSelectedDayIdx(0);
    setQuickGoalEditOnly(false);
    setStage('dashboard');
    toast('Đã tạo lịch ôn tập cá nhân của em!');
  };

  const handleAiRebalance = () => {
    if (!plan) return;
    savePlan(rebalanceRoadmapWithAiBkt(plan, bktData));
    toast('Đã cập nhật lịch ôn theo kết quả làm bài mới nhất!');
  };

  const handleStartTask = (dayDate: string, task: RoadmapDayTask) => {
    if (task.kind === 'reading' || task.guide) {
      const guide = task.guide ?? {
        title: task.title,
        categoryLabel: PILLAR_META[task.pillar].label,
        sgkRef: PILLAR_META[task.pillar].sgkSection,
        overview: [task.reason],
        tactics: ['Đọc kỹ mục tương ứng trong SGK Lịch sử 7 (KNTT) - Bài 14 và ghi nhớ mốc năm, nhân vật chính.'],
        commonMistakes: ['Chú ý phân biệt diễn biến giữa 3 lần kháng chiến (1258, 1285, 1287–1288).'],
        keyQuestion: `Trình bày nội dung cốt lõi của chủ điểm: ${task.title}?`,
      };
      setActiveGuide({ dayDate, task, guide });
      return;
    }
    if (plan && task.status !== 'done') {
      savePlan(toggleRoadmapTaskDone(plan, dayDate, task.id));
    }
    if (task.kind === 'ai_tutor' && onAskTutor) {
      onAskTutor(`Tiểu Tướng giải thích ngắn gọn giúp em về: ${task.title}`);
      return;
    }
    if ((task.kind === 'quiz' || task.kind === 'wrong_review' || task.kind === 'checkpoint') && onStartPractice) {
      onStartPractice({
        unit_id: task.unitId || task.id,
        topic: task.title,
        action_kind: task.kind === 'wrong_review' ? 'practice_wrong' : 'practice_topic',
        topic_type: task.topicType,
        topic_id: task.topicId,
        node_id: task.nodeId,
      });
      return;
    }
    onGoLearn?.(task.nodeId);
  };

  const optionBoxStyle = (selected: boolean) => ({
    padding: 12,
    borderRadius: 14,
    borderWidth: selected ? 2 : 1,
    borderColor: selected ? t.teal : t.line,
    backgroundColor: selected ? t.tealSoft : t.card2,
    gap: 3,
  });

  // ============================================================================
  // TRÌNH ĐỌC HƯỚNG DẪN ÔN TẬP
  // ============================================================================
  if (activeGuide) {
    const { dayDate, task, guide } = activeGuide;
    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 48, gap: 14, maxWidth: 1020, alignSelf: 'center', width: '100%' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <BtButton icon={ArrowLeft} title="Quay lại Lộ trình" tone="ghost" size="sm" onPress={() => setActiveGuide(null)} />
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Pill text={guide.categoryLabel} bg={t.tealSoft} fg={t.teal} strong />
            <Pill text={guide.sgkRef} />
          </View>
        </View>

        <BtCard pad={20} style={{ gap: 16 }}>
          <View style={{ gap: 4, borderBottomWidth: 1, borderBottomColor: t.line, paddingBottom: 12 }}>
            <SerifTitle size={21}>{guide.title}</SerifTitle>
            <Txt size={13} color={t.muted}>
              Tóm tắt kiến thức trọng tâm, mẹo ghi nhớ nhanh và lỗi hay gặp ({guide.sgkRef}).
            </Txt>
          </View>

          <BtCard tone="gold" pad={14} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 220, gap: 4 }}>
              <Eyebrow text="Tóm tắt trọng tâm · Thời Trần" color={t.goldInk} />
              <Txt f="bold" size={15} color={t.ink}>Đọc nhanh trong {task.minutes} phút trước khi luyện câu hỏi</Txt>
            </View>
            {onAskTutor ? (
              <BtButton
                icon={Sparkles}
                title="Hỏi Tiểu Tướng phần này"
                tone="accent"
                size="sm"
                onPress={() => {
                  setActiveGuide(null);
                  onAskTutor(guide.keyQuestion);
                }}
              />
            ) : null}
          </BtCard>

          <View style={{ gap: 8 }}>
            <Txt f="bold" size={15} color={t.ink}>I. Nội dung cốt lõi</Txt>
            {guide.overview.map((line, idx) => (
              <View key={idx} style={{ flexDirection: 'row', gap: 8 }}>
                <Txt f="bold" size={14} color={t.accent}>•</Txt>
                <Txt size={13.5} color={t.ink} style={{ flex: 1, lineHeight: 20 }}>{line}</Txt>
              </View>
            ))}
          </View>

          <View style={{ gap: 8 }}>
            <Txt f="bold" size={15} color={t.ink}>II. Mẹo ghi nhớ nhanh</Txt>
            {guide.tactics.map((line, idx) => (
              <View key={idx} style={{ flexDirection: 'row', gap: 8 }}>
                <Txt f="bold" size={14} color={t.green}>✓</Txt>
                <Txt size={13.5} color={t.ink} style={{ flex: 1, lineHeight: 20 }}>{line}</Txt>
              </View>
            ))}
          </View>

          <View style={{ gap: 8 }}>
            <Txt f="bold" size={15} color={t.ink}>III. Lỗi hay nhầm cần tránh</Txt>
            {guide.commonMistakes.map((line, idx) => (
              <View key={idx} style={{ flexDirection: 'row', gap: 8 }}>
                <Txt f="bold" size={14} color={t.danger}>!</Txt>
                <Txt size={13.5} color={t.ink} style={{ flex: 1, lineHeight: 20 }}>{line}</Txt>
              </View>
            ))}
          </View>

          <BtCard tone="sunk" pad={12}>
            <Eyebrow text="Câu hỏi tự kiểm tra" color={t.teal} />
            <Txt f="semibold" size={14} color={t.ink}>{guide.keyQuestion}</Txt>
          </BtCard>

          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
            <BtButton title="Đóng" tone="ghost" size="sm" onPress={() => setActiveGuide(null)} />
            <BtButton
              icon={Check}
              title={task.status === 'done' ? 'Đã hoàn thành bài đọc' : 'Đánh dấu Đã xong'}
              tone="green"
              size="sm"
              onPress={() => {
                if (plan && task.status !== 'done') {
                  savePlan(toggleRoadmapTaskDone(plan, dayDate, task.id));
                }
                setActiveGuide(null);
              }}
            />
          </View>
        </BtCard>
      </ScrollView>
    );
  }

  // ============================================================================
  // MÀN HÌNH 1: GIỚI THIỆU GỌN GÀNG ĐỒNG BỘ BINH THƯ SÁT THÁT
  // ============================================================================
  if (stage === 'landing') {
    return (
      <View style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          {onBackToHub ? (
            <BtButton icon={ArrowLeft} title="Quay lại Hồ sơ & Năng lực" tone="ghost" size="sm" onPress={onBackToHub} />
          ) : <View />}
          {plan ? (
            <BtButton icon={Calendar} title="Quay lại lịch đang học" tone="green" size="sm" onPress={() => setStage('dashboard')} />
          ) : null}
        </View>

        <BtCard pad={20}>
          <Columns
            split={1.25}
            left={(
              <View style={{ gap: 12 }}>
                <View style={{ alignSelf: 'flex-start' }}>
                  <Pill text="Lập trong 30 giây · 3 bước" bg={t.tealSoft} fg={t.teal} strong />
                </View>
                <SerifTitle size={25}>Lộ trình ôn tập riêng cho em</SerifTitle>
                <Txt size={14} color={t.soft} style={{ lineHeight: 21 }}>
                  Chỉ cần cho biết mục tiêu điểm số, thời gian rảnh mỗi ngày và phần em hay nhầm — hệ thống sẽ tự chia bài học gọn nhẹ và cập nhật khi em làm bài mới.
                </Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {['1. Mục tiêu & giờ rảnh', '2. Mức độ từng mảng', '3. Nhận lịch theo ngày'].map((lbl) => (
                    <Pill key={lbl} text={lbl} />
                  ))}
                </View>
                <View style={{ alignSelf: 'flex-start', paddingTop: 4 }}>
                  <BtButton
                    icon={ArrowRight}
                    title="Bắt đầu lập lộ trình"
                    tone="green"
                    size="md"
                    onPress={() => {
                      setConfig(createDefaultWizardConfig(bktData));
                      setQuickGoalEditOnly(false);
                      setWizardStep(1);
                      setStage('wizard');
                    }}
                    testID="roadmap-start-wizard-btn"
                  />
                </View>
              </View>
            )}
            right={(
              <BtCard tone="sunk" pad={16} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <View>
                    <Eyebrow text="Ví dụ · Ngày 3/14" />
                    <Txt f="bold" size={15} color={t.ink}>Mục tiêu Điểm 8+</Txt>
                  </View>
                  <Pill text="30 phút/ngày" bg={t.tealSoft} fg={t.teal} strong />
                </View>
                <BtBar value={0.66} color={t.green} label="Ví dụ tiến độ 66%" />
                {[
                  { title: 'Tóm tắt nhanh: Kháng chiến lần 1 (1258)', mins: '5 phút', done: true },
                  { title: 'Đọc tư liệu: Đại thắng Bạch Đằng 1288', mins: '10 phút', done: true },
                  { title: 'Luyện 6 câu: Trận Vân Đồn (1288)', mins: '15 phút', done: false },
                ].map((item, idx) => (
                  <View
                    key={idx}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: 10,
                      borderRadius: 12,
                      backgroundColor: t.card,
                      borderWidth: 1,
                      borderColor: item.done ? t.green : t.line,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt f="semibold" size={12.5} color={item.done ? t.muted : t.ink} style={item.done ? { textDecorationLine: 'line-through' } : undefined}>
                        {item.title}
                      </Txt>
                      <Txt size={11} color={t.muted}>{item.mins}</Txt>
                    </View>
                    <Pill text={item.done ? 'Xong' : 'Chờ làm'} bg={item.done ? t.greenSoft : t.card2} fg={item.done ? t.green : t.muted} />
                  </View>
                ))}
              </BtCard>
            )}
          />
        </BtCard>
      </View>
    );
  }

  // ============================================================================
  // MÀN HÌNH 2: WIZARD 3 BƯỚC THẬT (KHÔNG CÓ BƯỚC GIẢ)
  // ============================================================================
  if (stage === 'wizard') {
    const stepLabels = [
      { step: 1, label: '1. Mục tiêu & Lịch rảnh' },
      { step: 2, label: '2. Mức độ từng mảng' },
      { step: 3, label: '3. Xem trước & Tạo lịch' },
    ];

    const toggleRestDay = (day: number) => {
      setConfig((prev) => {
        const exists = prev.restDays.includes(day);
        if (exists) return { ...prev, restDays: prev.restDays.filter((d) => d !== day) };
        if (prev.restDays.length >= 3) {
          toast('Chỉ chọn tối đa 3 ngày nghỉ mỗi tuần');
          return prev;
        }
        return { ...prev, restDays: [...prev.restDays, day] };
      });
    };

    const toggleConcern = (id: string) => {
      setConfig((prev) => {
        const exists = prev.concerns.includes(id);
        return { ...prev, concerns: exists ? prev.concerns.filter((x) => x !== id) : [...prev.concerns, id] };
      });
    };

    const previewWeights = generatePersonalizedRoadmap({ ...config, generationMode: 'ai_bkt' }, bktData).pillarWeights;

    return (
      <View style={{ maxWidth: 820, alignSelf: 'center', width: '100%' }}>
        <BtCard pad={20} style={{ gap: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
              {stepLabels.map((s) => {
                const done = wizardStep > s.step;
                const active = wizardStep === s.step;
                return (
                  <View key={s.step} style={{ flex: 1, gap: 5 }}>
                    <View style={{ height: 5, borderRadius: 3, backgroundColor: done || active ? t.accent : t.line }} />
                    <Txt size={11.5} f={active ? 'bold' : 'semibold'} color={done || active ? t.accent : t.muted}>
                      {done ? `✓ ${s.label.slice(3)}` : s.label}
                    </Txt>
                  </View>
                );
              })}
            </View>
            <BtButton icon={X} title="Thoát" tone="ghost" size="sm" onPress={() => setStage(plan ? 'dashboard' : 'landing')} />
          </View>

          {wizardStep === 1 ? (
            <View style={{ gap: 16 }} testID="roadmap-step-1">
              <View style={{ gap: 2 }}>
                <Eyebrow text="Bước 1 / 3" />
                <SerifTitle size={20}>Mục tiêu & Quỹ thời gian</SerifTitle>
                <Txt size={13} color={t.muted}>Chọn đích đến và số phút em học thoải mái mỗi ngày.</Txt>
              </View>

              <View style={{ gap: 8 }}>
                <Txt f="semibold" size={14} color={t.ink}>Em muốn đạt mục tiêu nào?</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {(['foundation', 'exam_ready', 'mastery'] as GoalTier[]).map((tier) => {
                    const meta = GOAL_TIER_META[tier];
                    const selected = config.goalTier === tier;
                    return (
                      <Pressable key={tier} onPress={() => setConfig((p) => ({ ...p, goalTier: tier }))} style={[{ flex: 1, minWidth: 185 }, optionBoxStyle(selected)]}>
                        <View style={{ alignSelf: 'flex-start' }}><Pill text={meta.badge} /></View>
                        <Txt f="bold" size={14.5} color={t.ink}>{meta.title}</Txt>
                        <Txt size={12} color={t.soft}>{meta.subtitle}</Txt>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Txt f="semibold" size={14} color={t.ink}>Ôn tập trong bao lâu?</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {[7, 14, 21, 30, 60].map((d) => {
                    const selected = config.durationDays === d;
                    return (
                      <Pressable key={d} onPress={() => setConfig((p) => ({ ...p, durationDays: d }))} style={[{ minWidth: 88, alignItems: 'center' }, optionBoxStyle(selected)]}>
                        <Txt f="bold" size={13.5} color={selected ? t.teal : t.ink}>{d} ngày</Txt>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Txt f="semibold" size={14} color={t.ink}>Mỗi ngày em học được bao nhiêu phút?</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {[15, 30, 45, 60].map((m) => {
                    const selected = config.dailyMinutes === m;
                    return (
                      <Pressable key={m} onPress={() => setConfig((p) => ({ ...p, dailyMinutes: m }))} style={[{ minWidth: 92, alignItems: 'center' }, optionBoxStyle(selected)]}>
                        <Txt f="bold" size={13.5} color={selected ? t.teal : t.ink}>{m} phút</Txt>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Txt f="semibold" size={14} color={t.ink}>Mục đích ôn tập & ngày nghỉ (tối đa 3 ngày)</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {[
                    { id: 'kiem_tra_15p' as StudyPurpose, label: 'Kiểm tra 15p / 1 tiết' },
                    { id: 'thi_hoc_ky' as StudyPurpose, label: 'Thi giữa / cuối kỳ' },
                    { id: 'boi_duong_hsg' as StudyPurpose, label: 'Bồi dưỡng HSG Sử' },
                    { id: 'yeu_thich' as StudyPurpose, label: 'Yêu thích Lịch sử' },
                  ].map((p) => {
                    const selected = config.purpose === p.id;
                    return (
                      <Pressable key={p.id} onPress={() => setConfig((prev) => ({ ...prev, purpose: p.id }))} style={[{ flex: 1, minWidth: 140, alignItems: 'center' }, optionBoxStyle(selected)]}>
                        <Txt f="semibold" size={12.5} color={selected ? t.teal : t.ink}>{p.label}</Txt>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 2 }}>
                  {REST_DAY_BUTTONS.map((b) => {
                    const selected = config.restDays.includes(b.day);
                    return (
                      <Pressable key={b.day} onPress={() => toggleRestDay(b.day)} style={[{ minWidth: 58, alignItems: 'center', paddingVertical: 8 }, optionBoxStyle(selected)]}>
                        <Txt f="bold" size={12.5} color={selected ? t.teal : t.ink}>{b.label}</Txt>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                {quickGoalEditOnly ? (
                  <BtButton icon={Check} title="Lưu & Cập nhật lịch" tone="green" onPress={handleCreateRoadmap} />
                ) : (
                  <BtButton iconRight={ArrowRight} title="Tiếp tục" tone="accent" onPress={() => setWizardStep(2)} />
                )}
              </View>
            </View>
          ) : null}

          {wizardStep === 2 ? (
            <View style={{ gap: 16 }} testID="roadmap-step-2">
              <View style={{ gap: 2 }}>
                <Eyebrow text="Bước 2 / 3" />
                <SerifTitle size={20}>Mức độ nắm bài hiện tại</SerifTitle>
                <Txt size={13} color={t.muted}>
                  Chọn mức tự tin từ 1 (chưa nhớ) đến 5 (rất chắc). Phần nào đã có bài làm trên hệ thống được điền sẵn cho em.
                </Txt>
              </View>

              <View style={{ gap: 10 }}>
                {(['KC1', 'KC2', 'KC3', 'NV_NT'] as PillarKey[]).map((pKey) => {
                  const meta = PILLAR_META[pKey];
                  const val = config.selfRatings[pKey] ?? 3;
                  const real = realRatingsByPillar[pKey];
                  return (
                    <View
                      key={pKey}
                      style={{
                        padding: 12,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: t.line,
                        backgroundColor: t.card2,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 10,
                      }}
                    >
                      <View style={{ flex: 1, minWidth: 190, gap: 3 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <Txt f="bold" size={13.5} color={t.ink}>{meta.label}</Txt>
                          {real ? <Pill text={`Điểm làm bài: ${real.pct}%`} bg={t.greenSoft} fg={t.green} strong /> : null}
                        </View>
                        <Txt size={11.5} color={t.muted}>
                          {val <= 2 ? 'Nên ưu tiên ôn kỹ phần này' : val === 3 ? 'Nhớ sơ lược, cần luyện thêm' : 'Khá vững'}
                        </Txt>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {[1, 2, 3, 4, 5].map((score) => {
                          const active = val === score;
                          return (
                            <Pressable
                              key={score}
                              onPress={() => setConfig((prev) => ({ ...prev, selfRatings: { ...prev.selfRatings, [pKey]: score } }))}
                              style={{
                                width: 40,
                                height: 36,
                                borderRadius: 10,
                                borderWidth: 1.5,
                                borderColor: active ? t.teal : t.line2,
                                backgroundColor: active ? t.teal : t.card,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              <Txt f="bold" size={13} color={active ? '#FFFFFF' : t.ink}>{score}</Txt>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
              </View>

              <View style={{ gap: 8 }}>
                <Txt f="semibold" size={14} color={t.ink}>Mức nền tảng chung & điểm hay vướng</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {[
                    { id: 'mat_goc' as FoundationLevel, title: 'Chưa nhớ rõ' },
                    { id: 'co_ban' as FoundationLevel, title: 'Cơ bản' },
                    { id: 'kha' as FoundationLevel, title: 'Khá' },
                    { id: 'tot' as FoundationLevel, title: 'Vững vàng' },
                  ].map((lv) => {
                    const selected = config.foundationLevel === lv.id;
                    return (
                      <Pressable key={lv.id} onPress={() => setConfig((p) => ({ ...p, foundationLevel: lv.id }))} style={[{ flex: 1, minWidth: 120, alignItems: 'center' }, optionBoxStyle(selected)]}>
                        <Txt f="bold" size={13} color={selected ? t.teal : t.ink}>{lv.title}</Txt>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 2 }}>
                  {CONCERN_OPTIONS.map((item) => {
                    const selected = config.concerns.includes(item.id);
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => toggleConcern(item.id)}
                        style={{
                          paddingVertical: 7,
                          paddingHorizontal: 12,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: selected ? t.teal : t.line2,
                          backgroundColor: selected ? t.tealSoft : t.card,
                        }}
                      >
                        <Txt f="semibold" size={12} color={selected ? t.teal : t.ink}>
                          {selected ? `✓ ${item.label}` : item.label}
                        </Txt>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {onStartPractice ? (
                <BtCard tone="gold" pad={12} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <Txt size={12.5} color={t.ink} style={{ flex: 1, minWidth: 200 }}>
                    Muốn hệ thống tự đo bằng bài làm thật trước khi lập lịch?
                  </Txt>
                  <BtButton title="Làm bài kiểm tra ngắn" tone="gold" size="sm" onPress={() => onStartPractice({ unit_id: 'PLACEMENT', topic: 'Kiểm tra đầu vào' })} />
                </BtCard>
              ) : null}

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <BtButton icon={ArrowLeft} title="Quay lại" tone="ghost" onPress={() => setWizardStep(1)} />
                <BtButton iconRight={ArrowRight} title="Xem tóm tắt" tone="accent" onPress={() => setWizardStep(3)} />
              </View>
            </View>
          ) : null}

          {wizardStep === 3 ? (
            <View style={{ gap: 16 }} testID="roadmap-step-3">
              <View style={{ gap: 2 }}>
                <Eyebrow text="Bước 3 / 3" />
                <SerifTitle size={20}>Xác nhận lịch ôn tập của em</SerifTitle>
                <Txt size={13} color={t.muted}>
                  Lịch học kết hợp mục tiêu của em với kết quả làm bài thật trên hệ thống; em có thể sửa, ghim hoặc dời bài bất cứ lúc nào.
                </Txt>
              </View>

              <BtCard tone="sunk" pad={14} style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Pill text={`Mục tiêu: ${GOAL_TIER_META[config.goalTier].title}`} bg={t.tealSoft} fg={t.teal} strong />
                  <Pill text={`${config.durationDays} ngày`} />
                  <Pill text={`${config.dailyMinutes} phút/ngày`} />
                </View>
                <Txt f="bold" size={13.5} color={t.ink}>Phân bổ ưu tiên dự kiến:</Txt>
                {(['KC1', 'KC2', 'KC3', 'NV_NT'] as PillarKey[]).map((pKey) => (
                  <View key={pKey} style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Txt size={12.5} color={t.ink}>{PILLAR_META[pKey].label}</Txt>
                      <Txt f="bold" size={12.5} color={t.teal}>{previewWeights[pKey]}%</Txt>
                    </View>
                    <BtBar value={previewWeights[pKey] / 100} color={t.teal} height={6} label={`${PILLAR_META[pKey].shortLabel}: ${previewWeights[pKey]}%`} />
                  </View>
                ))}
              </BtCard>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <BtButton icon={ArrowLeft} title="Quay lại" tone="ghost" onPress={() => setWizardStep(2)} />
                <BtButton icon={Sparkles} title="Tạo lộ trình" tone="green" onPress={handleCreateRoadmap} testID="roadmap-confirm-create-btn" />
              </View>
            </View>
          ) : null}
        </BtCard>
      </View>
    );
  }

  // ============================================================================
  // MÀN HÌNH 3: DASHBOARD LỘ TRÌNH ĐÃ TẠO
  // ============================================================================
  if (!plan || !currentDay) return null;
  const stats = getRoadmapStats(plan);
  const goalMeta = GOAL_TIER_META[plan.config.goalTier];
  const dayActiveTasks = currentDay.tasks.filter((task) => task.status !== 'skipped');
  const dayDoneMinutes = dayActiveTasks.filter((task) => task.status === 'done').reduce((acc, task) => acc + task.minutes, 0);
  const dayPlanMinutes = dayActiveTasks.reduce((acc, task) => acc + task.minutes, 0) || currentDay.targetMinutes || 30;
  const dayPct = dayPlanMinutes > 0 ? Math.min(100, Math.round((dayDoneMinutes / dayPlanMinutes) * 100)) : 0;

  return (
    <View style={{ gap: 14 }}>
      {onBackToHub ? (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <BtButton icon={ArrowLeft} title="Quay lại Hồ sơ & Năng lực" tone="ghost" size="sm" onPress={onBackToHub} />
        </View>
      ) : null}

      <BtCard pad={18} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1, minWidth: 250 }}>
          <View
            style={{
              width: 68,
              height: 68,
              borderRadius: 34,
              borderWidth: 5,
              borderColor: stats.percent > 0 ? t.green : t.line2,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: t.card2,
            }}
          >
            <Txt f="bold" size={16} color={t.ink}>{stats.percent}%</Txt>
            <Txt size={10} color={t.muted}>hoàn thành</Txt>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <SerifTitle size={20}>Lộ trình {goalMeta.title} của em</SerifTitle>
            <Txt size={12.5} color={t.muted}>{formatShortRange(plan.days)}</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              <Pill text={`Ngày ${currentDay.dayIndex}/${stats.totalDays}`} bg={t.tealSoft} fg={t.teal} strong />
              <Pill text={`Xong ${stats.doneTasks}/${stats.totalTasks} việc`} bg={t.greenSoft} fg={t.green} strong />
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <BtButton icon={RefreshCw} title="Cập nhật theo tiến độ" tone="accent" size="sm" onPress={handleAiRebalance} testID="roadmap-ai-update-btn" />
          <BtButton icon={RotateCcw} title="Tạo lại" tone="gold" size="sm" onPress={() => setStage('landing')} testID="roadmap-recreate-btn" />
          <Pressable
            onPress={() => setHeaderMenuOpen(true)}
            testID="roadmap-more-menu-btn"
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: t.line2,
              backgroundColor: t.card2,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MoreHorizontal size={18} color={t.ink} />
          </Pressable>
        </View>
      </BtCard>

      {plan.lastAiChangeNotes.length > 0 ? (
        <TtSays tone="light">
          <Txt f="heavy" size={12.5} color={t.teal}>Lịch ôn vừa được cập nhật theo kết quả mới</Txt>
          {plan.lastAiChangeNotes.map((note, idx) => (
            <Txt key={idx} size={12.5} color={t.ink}>• {note}</Txt>
          ))}
        </TtSays>
      ) : null}

      <SegTabs<ViewScope>
        label="Chế độ xem lịch học"
        value={viewScope}
        onChange={setViewScope}
        options={[
          { value: 'today', label: 'Hôm nay' },
          { value: 'week', label: 'Tuần' },
          { value: 'month', label: 'Tháng' },
        ]}
      />

      <Columns
        split={1.7}
        left={(
          <View style={{ gap: 12 }}>
            {viewScope === 'today' ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <BtButton title="‹" tone="ghost" size="sm" disabled={selectedDayIdx <= 0} onPress={() => setSelectedDayIdx((i) => Math.max(0, i - 1))} />
                  <View style={{ alignItems: 'center' }}>
                    <Txt f="bold" size={16} color={t.ink}>
                      {selectedDayIdx === 0 ? `Hôm nay - ${formatVnDate(currentDay.date)}` : formatVnDate(currentDay.date)}
                    </Txt>
                    <Txt size={12} color={t.muted}>
                      Ngày {currentDay.dayIndex}/{stats.totalDays} · {currentDay.isRestDay ? 'Ngày nghỉ' : 'Ngày học'}
                    </Txt>
                  </View>
                  <BtButton title="›" tone="ghost" size="sm" disabled={selectedDayIdx >= plan.days.length - 1} onPress={() => setSelectedDayIdx((i) => Math.min(plan.days.length - 1, i + 1))} />
                </View>

                <BtCard pad={14} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <View style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 4, borderColor: dayPct > 0 ? t.green : t.line2, alignItems: 'center', justifyContent: 'center' }}>
                    <Txt f="bold" size={12} color={t.ink}>{dayPct}%</Txt>
                  </View>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Txt f="bold" size={13.5} color={t.ink} numberOfLines={1}>{currentDay.themeTitle}</Txt>
                    <BtBar value={dayPct / 100} color={t.green} height={6} label={`Tiến độ ngày: ${dayPct}%`} />
                    <Txt size={11.5} color={t.muted}>
                      Đã học {dayDoneMinutes}/{currentDay.targetMinutes} phút · dự kiến {dayPlanMinutes} phút
                    </Txt>
                  </View>
                </BtCard>

                {currentDay.isRestDay && dayActiveTasks.length === 0 ? (
                  <BtCard pad={18} style={{ alignItems: 'center', gap: 6 }}>
                    <Txt f="bold" size={15} color={t.ink}>Hôm nay là ngày nghỉ trong lịch của em</Txt>
                    <Txt size={13} color={t.muted} center>
                      Em có thể nghỉ ngơi cho nhẹ đầu hoặc bấm “+ Thêm nhiệm vụ” nếu muốn ôn thêm.
                    </Txt>
                  </BtCard>
                ) : (
                  dayActiveTasks.map((task) => {
                    const isDone = task.status === 'done';
                    const reasonOpen = expandedReasonIds.has(task.id);
                    const menuOpen = openTaskMenuId === task.id;
                    return (
                      <BtCard
                        key={task.id}
                        pad={14}
                        style={{
                          borderColor: isDone ? t.green : t.line,
                          backgroundColor: isDone ? t.greenSoft : t.card,
                          gap: 10,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 200 }}>
                            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: t.card2, borderWidth: 1, borderColor: t.line2, alignItems: 'center', justifyContent: 'center' }}>
                              <BookOpen size={17} color={t.teal} />
                            </View>
                            <View style={{ flex: 1, gap: 2 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <Txt f="bold" size={14} color={t.ink}>{task.title}</Txt>
                                {task.pinned ? <Pill text="Đã ghim" /> : null}
                              </View>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Txt size={12} color={t.muted}>{task.typeLabel}</Txt>
                                <Txt f="semibold" size={12} color={isDone ? t.green : t.muted}>{isDone ? 'Đã xong' : 'Chưa làm'}</Txt>
                              </View>
                            </View>
                          </View>

                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <BtButton icon={Play} title="Bắt đầu" tone="green" size="sm" onPress={() => handleStartTask(currentDay.date, task)} />
                            <BtButton icon={Check} title={isDone ? 'Đã xong' : 'Xong'} tone="ghost" size="sm" onPress={() => savePlan(toggleRoadmapTaskDone(plan, currentDay.date, task.id))} />
                            <Pressable
                              onPress={() => setOpenTaskMenuId(menuOpen ? null : task.id)}
                              style={{ width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: t.line2, backgroundColor: t.card2, alignItems: 'center', justifyContent: 'center' }}
                            >
                              <MoreHorizontal size={16} color={t.muted} />
                            </Pressable>
                          </View>
                        </View>

                        <Pressable
                          onPress={() =>
                            setExpandedReasonIds((prev) => {
                              const next = new Set(prev);
                              if (next.has(task.id)) next.delete(task.id);
                              else next.add(task.id);
                              return next;
                            })
                          }
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                        >
                          <ChevronRight size={13} color={t.muted} />
                          <Txt size={12} color={t.muted}>Vì sao có nhiệm vụ này?</Txt>
                        </Pressable>
                        {reasonOpen ? (
                          <BtCard tone="sunk" pad={10}>
                            <Txt size={12} color={t.soft}>{task.reason}</Txt>
                          </BtCard>
                        ) : null}

                        {menuOpen ? (
                          <BtCard tone="sunk" pad={8} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                            <BtButton icon={Pin} title={task.pinned ? 'Bỏ ghim' : 'Ghim'} tone="ghost" size="sm" onPress={() => { savePlan(toggleRoadmapTaskPin(plan, currentDay.date, task.id)); setOpenTaskMenuId(null); }} />
                            <BtButton icon={ArrowUp} title="Lên" tone="ghost" size="sm" onPress={() => { savePlan(moveRoadmapTaskOrder(plan, currentDay.date, task.id, -1)); setOpenTaskMenuId(null); }} />
                            <BtButton icon={ArrowDown} title="Xuống" tone="ghost" size="sm" onPress={() => { savePlan(moveRoadmapTaskOrder(plan, currentDay.date, task.id, 1)); setOpenTaskMenuId(null); }} />
                            <BtButton icon={Calendar} title="Dời ngày kế" tone="ghost" size="sm" onPress={() => { savePlan(moveRoadmapTaskToNextDay(plan, currentDay.date, task.id)); setOpenTaskMenuId(null); toast('Đã dời sang ngày học tiếp theo'); }} />
                            <BtButton title="Bỏ qua" tone="ghost" size="sm" onPress={() => { savePlan(removeOrSkipRoadmapTask(plan, currentDay.date, task.id, 'skip')); setOpenTaskMenuId(null); }} />
                            <BtButton icon={Trash2} title="Xoá" tone="accent" size="sm" onPress={() => { savePlan(removeOrSkipRoadmapTask(plan, currentDay.date, task.id, 'delete')); setOpenTaskMenuId(null); }} />
                          </BtCard>
                        ) : null}
                      </BtCard>
                    );
                  })
                )}

                <View style={{ alignSelf: 'flex-start' }}>
                  <BtButton icon={Plus} title="Thêm nhiệm vụ" tone="ghost" size="sm" onPress={() => setAddSheetOpen(true)} />
                </View>
              </>
            ) : null}

            {viewScope === 'week' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {plan.days.slice(Math.floor(selectedDayIdx / 7) * 7, Math.floor(selectedDayIdx / 7) * 7 + 7).map((d) => {
                  const activeTasks = d.tasks.filter((task) => task.status !== 'skipped');
                  const doneCnt = activeTasks.filter((task) => task.status === 'done').length;
                  return (
                    <Pressable
                      key={d.date}
                      onPress={() => { setSelectedDayIdx(d.dayIndex - 1); setViewScope('today'); }}
                      style={{
                        width: '48%',
                        flexGrow: 1,
                        minWidth: 210,
                        padding: 14,
                        borderRadius: 14,
                        borderWidth: 1.5,
                        borderColor: d.dayIndex - 1 === selectedDayIdx ? t.teal : t.line,
                        backgroundColor: t.card,
                        gap: 6,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Txt f="bold" size={13.5} color={t.ink}>Ngày {d.dayIndex} · {d.date.slice(8, 10)}/{d.date.slice(5, 7)}</Txt>
                        <Pill text={d.isRestDay ? 'Nghỉ' : `${doneCnt}/${activeTasks.length} xong`} bg={d.isRestDay ? t.card2 : t.tealSoft} fg={d.isRestDay ? t.muted : t.teal} />
                      </View>
                      <Txt size={12} color={t.soft} numberOfLines={2}>{d.themeTitle}</Txt>
                      <Txt size={11} color={t.muted}>{d.targetMinutes} phút</Txt>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {viewScope === 'month' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {plan.days.map((d) => {
                  const activeTasks = d.tasks.filter((task) => task.status !== 'skipped');
                  const doneCnt = activeTasks.filter((task) => task.status === 'done').length;
                  const pct = activeTasks.length ? Math.round((doneCnt / activeTasks.length) * 100) : 0;
                  return (
                    <Pressable
                      key={d.date}
                      onPress={() => { setSelectedDayIdx(d.dayIndex - 1); setViewScope('today'); }}
                      style={{
                        width: 112,
                        padding: 10,
                        borderRadius: 12,
                        borderWidth: 1.5,
                        borderColor: d.dayIndex - 1 === selectedDayIdx ? t.teal : t.line,
                        backgroundColor: pct === 100 ? t.greenSoft : t.card,
                        gap: 3,
                      }}
                    >
                      <Txt f="bold" size={12} color={t.ink}>Ngày {d.dayIndex}</Txt>
                      <Txt size={11} color={t.muted}>{d.date.slice(8, 10)}/{d.date.slice(5, 7)}</Txt>
                      <Txt f="semibold" size={11} color={d.isRestDay ? t.muted : t.teal}>
                        {d.isRestDay ? 'Nghỉ' : `${d.targetMinutes}p · ${pct}%`}
                      </Txt>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        )}
        right={(
          <View style={{ gap: 12 }}>
            <BtCard pad={16} style={{ gap: 12 }}>
              <View>
                <Eyebrow text="Tỷ lệ ưu tiên" />
                <SerifTitle size={18}>Phân bổ luyện tập</SerifTitle>
              </View>
              <Txt size={12.5} color={t.soft} style={{ lineHeight: 19 }}>{plan.strategySummary}</Txt>
              <View style={{ height: 1, backgroundColor: t.line }} />
              {(['KC1', 'KC2', 'KC3', 'NV_NT'] as PillarKey[]).map((pKey) => {
                const w = plan.pillarWeights[pKey] ?? 25;
                return (
                  <View key={pKey} style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Txt size={12} f="semibold" color={t.ink}>{PILLAR_META[pKey].shortLabel}</Txt>
                      <Txt size={12} f="bold" color={t.teal}>{w}%</Txt>
                    </View>
                    <BtBar value={w / 100} color={t.teal} height={6} label={`${PILLAR_META[pKey].shortLabel}: ${w}%`} />
                  </View>
                );
              })}
            </BtCard>

            {onGoLearn ? (
              <BtCard tone="gold" pad={16} style={{ gap: 8 }}>
                <Eyebrow text="Hành trình Chiến dịch" color={t.goldInk} />
                <Txt f="bold" size={14} color={t.ink}>Vừa học sử liệu vừa mở hòm báu</Txt>
                <Txt size={12.5} color={t.soft}>Đi từng chặng 5 bước trên bản đồ Chiến dịch để ghi nhận điểm thật.</Txt>
                <View style={{ alignSelf: 'flex-start' }}>
                  <BtButton iconRight={ArrowRight} title="Mở Chiến dịch" tone="gold" size="sm" onPress={() => onGoLearn()} />
                </View>
              </BtCard>
            ) : null}
          </View>
        )}
      />

      <Sheet open={headerMenuOpen} onClose={() => setHeaderMenuOpen(false)} title="Tùy chọn lộ trình">
        <View style={{ gap: 10 }}>
          <Btn
            icon={Clock}
            title="Chỉnh mục tiêu & thời gian học"
            tone="giay"
            onPress={() => {
              setHeaderMenuOpen(false);
              setQuickGoalEditOnly(true);
              setWizardStep(1);
              setStage('wizard');
            }}
          />
          <Btn
            icon={Trash2}
            title="Xoá và tạo lộ trình mới"
            tone="son"
            onPress={() => {
              setHeaderMenuOpen(false);
              savePlan(null);
              setConfig(createDefaultWizardConfig(bktData));
              setStage('landing');
              toast('Đã xoá lộ trình cũ.');
            }}
          />
        </View>
      </Sheet>

      <Sheet
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        title="Thêm nhiệm vụ vào ngày học"
        footer={
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
            <Btn title="Hủy" tone="giay" onPress={() => setAddSheetOpen(false)} />
            <Btn
              title="Thêm vào ngày này"
              tone="ngoc"
              onPress={() => {
                if (!newTaskTitle.trim()) {
                  toast('Hãy nhập tên nhiệm vụ');
                  return;
                }
                savePlan(
                  addCustomRoadmapTask(plan, currentDay.date, {
                    title: newTaskTitle,
                    pillar: newTaskPillar,
                    minutes: Number(newTaskMinutes) || 15,
                  }),
                );
                setNewTaskTitle('');
                setAddSheetOpen(false);
              }}
            />
          </View>
        }
      >
        <View style={{ gap: 12 }}>
          <Field label="Tên nhiệm vụ *" value={newTaskTitle} onChangeText={setNewTaskTitle} placeholder="Ví dụ: Ôn 10 câu trận Bạch Đằng 1288" />
          <Field label="Thời lượng (phút)" value={newTaskMinutes} onChangeText={setNewTaskMinutes} keyboardType="numeric" />
          <View style={{ gap: 6 }}>
            <Txt f="semibold" size={13} color={t.ink}>Chuyên đề</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(['KC1', 'KC2', 'KC3', 'NV_NT'] as PillarKey[]).map((p) => (
                <Pressable key={p} onPress={() => setNewTaskPillar(p)} style={optionBoxStyle(newTaskPillar === p)}>
                  <Txt f="semibold" size={12.5} color={newTaskPillar === p ? t.teal : t.ink}>
                    {PILLAR_META[p].shortLabel}
                  </Txt>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Sheet>
    </View>
  );
};
