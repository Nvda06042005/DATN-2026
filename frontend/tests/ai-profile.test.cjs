const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function read(rel) {
  return fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
}

test('analyticsApi & types expose student AI profile and actionable BKT metadata', () => {
  const analyticsTypes = read('types/analytics.ts');
  const analyticsApi = read('api/analyticsApi.ts');
  const aiTypes = read('types/ai.ts');

  assert.match(analyticsTypes, /export interface StudentAiProfile\b/);
  assert.match(analyticsApi, /meProfile\s*=.*\/me\/profile/);
  assert.match(aiTypes, /export interface BktProfileSummary\b/);
  assert.match(aiTypes, /action_kind\?:/);
  assert.match(aiTypes, /profile_summary\?:/);
});

test('AiHubDashboard renders AI profile diagnostic strip and actionable Luyện ngay / Học ngay controls', () => {
  const hub = read('components/ai/AiHubDashboard.tsx');
  assert.match(hub, /onStartPractice\?:/);
  assert.match(hub, /onGoLearn\?:/);
  assert.match(hub, /Năng lực & Lộ trình ôn tập/);
  assert.match(hub, /Em đang chắc và yếu phần nào\?/);
  assert.match(hub, /title="Luyện ngay"/);
  assert.match(hub, /title="Học ngay"/);
  assert.match(hub, /Cách Tiểu Tướng đánh giá năng lực/);
});

test('AiHubDashboard (nhóm AI) vẫn còn và xuất component công khai', () => {
  assert.match(read('components/ai/AiHubDashboard.tsx'), /export /);
});

test('PersonalizedRoadmapView and personalized-roadmap engine implement 3-step wizard, landing recreate flow, and AI/BKT rebalance', () => {
  const ts = require('typescript');
  const roadmapSrc = read('lib/personalized-roadmap.ts');
  const transpiled = ts.transpileModule(roadmapSrc, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;

  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', transpiled);
  fn(mod.exports, require, mod);
  const {
    createDefaultWizardConfig,
    computePillarWeights,
    generatePersonalizedRoadmap,
    getRoadmapStats,
    toggleRoadmapTaskDone,
    toggleRoadmapTaskPin,
    rebalanceRoadmapWithAiBkt,
  } = mod.exports;

  const cfg = createDefaultWizardConfig();
  assert.equal(cfg.durationDays, 14);
  assert.equal(cfg.dailyMinutes, 30);

  const weights = computePillarWeights({
    ...cfg,
    selfRatings: { KC1: 5, KC2: 2, KC3: 1, NV_NT: 4 },
  });
  assert.equal(weights.KC1 + weights.KC2 + weights.KC3 + weights.NV_NT, 100);
  assert.ok(weights.KC3 > weights.KC1, 'Weaker pillar KC3 should receive a higher weight than strong pillar KC1');

  const bktSample = {
    student_id: 'hs-1',
    total_units: 81,
    weak_count: 2,
    recommendations: [
      {
        unit_id: 'Tran_KC3_BachDang',
        topic: 'Chiến thắng Bạch Đằng 1288',
        current_mastery: 0.25,
        target_mastery: 0.85,
        priority: 'high',
        reason: 'Cần củng cố mốc 9/4/1288',
        action_kind: 'practice',
        topic_type: 'battle',
        topic_id: 3,
      },
    ],
    profile_summary: {
      has_activity: true,
      attempts_count: 5,
      avg_quiz_pct: 62,
      wrong_answers_count: 4,
      completed_nodes_count: 4,
      total_nodes_count: 10,
      weak_topics_count: 2,
      next_available_node: { id: 5, title: 'Chiến thắng Bạch Đằng', topic_type: 'battle', topic_id: 3 },
    },
  };

  const plan = generatePersonalizedRoadmap(cfg, bktSample, new Date('2026-11-12T08:00:00Z'));
  assert.equal(plan.days.length, 14);
  assert.ok(plan.days[0].tasks.length >= 2);

  const firstDay = plan.days[0];
  const firstTask = firstDay.tasks[0];
  const toggled = toggleRoadmapTaskDone(plan, firstDay.date, firstTask.id);
  const statsAfterDone = getRoadmapStats(toggled);
  assert.equal(statsAfterDone.doneTasks, 1);

  const pinned = toggleRoadmapTaskPin(toggled, firstDay.date, firstTask.id);
  assert.equal(pinned.days[0].tasks[0].pinned, true);

  const rebalanced = rebalanceRoadmapWithAiBkt(pinned, bktSample);
  assert.ok(rebalanced.lastAiChangeNotes.length >= 1);
  assert.equal(rebalanced.days[0].tasks[0].status, 'done');
  assert.equal(rebalanced.days[0].tasks[0].pinned, true);

  const viewSrc = read('components/ai/PersonalizedRoadmapView.tsx');
  assert.match(viewSrc, /Bắt đầu lập lộ trình/);
  assert.match(viewSrc, /roadmap-recreate-btn/);
  assert.match(viewSrc, /setStage\('landing'\)/);
  assert.match(viewSrc, /Cập nhật theo tiến độ/);
  assert.match(viewSrc, /Phân bổ luyện tập/);
  assert.match(viewSrc, /useBT\(\)/);
  assert.doesNotMatch(viewSrc, /thẻ nhớ|Bài 15/);
});

test('TeacherApp removes Mở Sa bàn 3D and AiTeacher synchronizes with AI Hub design', () => {
  const teacherApp = read('components/portal/TeacherApp.tsx');
  assert.doesNotMatch(teacherApp, /Mở Sa bàn 3D/);
  assert.doesNotMatch(teacherApp, /SandPresenter/);
  assert.doesNotMatch(teacherApp, /sand-open/);
  assert.match(teacherApp, /TEMP_HIDDEN_TEACHER_TABS: Tab\[\] = \['journeys', 'quizzes', 'ai'\]/);

  const aiTeacher = read('components/admin/AiTeacher.tsx');
  assert.match(aiTeacher, /<PageHeader/);
  assert.match(aiTeacher, /title="Trợ lý AI"/);
  assert.match(aiTeacher, /Tra cứu Sử liệu/);
  assert.match(aiTeacher, /Học sinh đang hỏi gì/);
  assert.match(aiTeacher, /cleanTopicTitle/);
  assert.doesNotMatch(aiTeacher, /👋|SmartExamStudio|Số hóa Đề Word|teacher-ai-authoring-card|Soạn Câu hỏi & Kịch bản|TEACHER_ROLEPLAY_FIGURES|Nhập vai Danh tướng/);
  assert.match(aiTeacher, /<ConversationSidebar/);

  const tt = read('components/portal/TieuTuong.tsx');
  assert.match(tt, /Nội dung tra cứu của thầy cô/);
  assert.match(tt, /export const ConversationSidebar: React\.FC</);
  assert.match(tt, /export const HistorySheet: React\.FC</);
  assert.match(tt, /testID="ai-sidebar-new"/);
  assert.doesNotMatch(tt, /Nhập vai danh tướng|RoleplayPart|FIGURE_INFO/);
  assert.doesNotMatch(read('components/admin/ClassManager.tsx'), /title="Sửa thông tin"/);
});

test('bỏ Flashcards, bỏ Tiểu Tướng trùng & Nhập vai trong Trung tâm AI; giữ Lịch sử chat trên Tiểu Tướng', () => {
  const tt = read('components/portal/TieuTuong.tsx');
  assert.doesNotMatch(tt, /nang-luc|BktAssessment|Đánh giá năng lực|Nhập vai danh tướng|lượt hỏi hôm nay/);
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'components', 'ai', 'BktAssessment.tsx')));
  const hub = read('components/ai/AiHubDashboard.tsx');
  assert.ok(!hub.includes('👋'));
  assert.ok(hub.includes('Năng lực & Lộ trình ôn tập'));
  assert.ok(!hub.includes('Chẩn đoán Năng lực BKT & Chủ điểm cần ôn'));
  assert.ok(!hub.includes('AI Tutor — Thầy Đông A'));
  assert.ok(!hub.includes('{/* Card 1: AI Tutor'));
  assert.doesNotMatch(hub, /Flash Cards|HISTORICAL_FLASHCARDS|activeView === 'flashcards'|activeView === 'tutor'/);
});

test('StudentAiHub tích hợp Trung tâm AI (Lộ trình & Năng lực) và Hỏi đáp + Lịch sử chat vào StudentApp trên main', () => {
  const entry = read('components/ai/StudentAiHub.tsx');
  assert.match(entry, /<AiHubDashboard/);
  assert.match(entry, /<TieuTuongTab/);
  assert.match(entry, /Năng lực & Lộ trình ôn tập/);
  assert.match(entry, /Hỏi đáp & Lịch sử chat/);
  assert.match(entry, /onAskTutor=/);
  assert.doesNotMatch(entry, /Flash Cards/);

  const app = read('components/portal/StudentApp.tsx');
  assert.match(app, /import \{ StudentAiHub \} from '@\/components\/ai\/StudentAiHub'/);
  assert.match(app, /<StudentAiHub[\s\S]*session=\{session\}/);

  const hub = read('components/ai/AiHubDashboard.tsx');
  assert.match(hub, /embedded\?: boolean/);
  assert.match(hub, /Lộ trình/);
  assert.doesNotMatch(hub, /Flash Cards/);

  const roadmapSrc = read('lib/personalized-roadmap.ts');
  assert.doesNotMatch(roadmapSrc, /flashcard|thẻ nhớ|Bài 15/i);
  const roadmapView = read('components/ai/PersonalizedRoadmapView.tsx');
  assert.doesNotMatch(roadmapView, /flashcard|thẻ nhớ|Bài 15/i);
});

test('Động cơ Lộ trình Bứt phá 4 bước: Pre-test 9 câu, xếp thứ tự Yếu→Mạnh (3→1→2), Post-test & Spider Chart Trước/Sau', () => {
  const ts = require('typescript');
  const adaptiveSrc = read('lib/adaptive-path.ts');
  // Bảo đảm dữ kiện lịch sử chuẩn SGK & quy ước nhánh main
  assert.doesNotMatch(adaptiveSrc, /quỷ nước Nam/i);
  assert.doesNotMatch(adaptiveSrc.replace(/18 – 28\/1\/1258/g, ''), /28\/1\/1258|27\/1\/1258|[Đđ]êm 28/);
  assert.match(adaptiveSrc, /29\/1\/1258/);
  assert.match(adaptiveSrc, /Cuối tháng 12\/1287 – đầu tháng 1\/1288/);
  assert.match(adaptiveSrc, /Ta thà làm ma nước Nam/);

  const transpiled = ts.transpileModule(adaptiveSrc, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;

  const mod = { exports: {} };
  new Function('exports', 'require', 'module', transpiled)(mod.exports, require, mod);
  const {
    PRE_TEST_QUESTIONS,
    POST_TEST_QUESTIONS,
    evaluateDiagnostic,
    buildAdaptiveOrder,
    buildAdaptiveSummaryMessage,
    comparePrePost,
  } = mod.exports;

  // Đủ 9 câu đầu vào + 9 câu đầu ra (3 câu / cuộc kháng chiến), không trùng câu
  assert.equal(PRE_TEST_QUESTIONS.length, 9);
  assert.equal(POST_TEST_QUESTIONS.length, 9);
  const preIds = new Set(PRE_TEST_QUESTIONS.map((q) => q.id));
  for (const q of POST_TEST_QUESTIONS) {
    assert.ok(!preIds.has(q.id), `Post-test không được trùng ID ${q.id}`);
  }
  for (const camp of [1, 2, 3]) {
    assert.equal(PRE_TEST_QUESTIONS.filter((q) => q.campaignNo === camp).length, 3);
    assert.equal(POST_TEST_QUESTIONS.filter((q) => q.campaignNo === camp).length, 3);
  }

  // Kịch bản như góp ý nhóm: Giỏi Phần 2 (3/3), TB Phần 1 (2/3), Yếu Phần 3 (0/3) → phải xếp thứ tự 3 → 1 → 2
  const preAnswers = {};
  for (const q of PRE_TEST_QUESTIONS) {
    if (q.campaignNo === 2) {
      preAnswers[q.id] = q.answerIndex;
    } else if (q.campaignNo === 1) {
      preAnswers[q.id] = q.id.endsWith('-3') ? (q.answerIndex + 1) % 4 : q.answerIndex;
    } else {
      preAnswers[q.id] = (q.answerIndex + 1) % 4; // Phần 3 sai hết 0/3
    }
  }

  const preResult = evaluateDiagnostic('pre', preAnswers, new Date('2026-12-09T10:00:00Z'));
  assert.equal(preResult.correctCount, 5);
  assert.equal(preResult.score10, 5.6);
  assert.equal(preResult.byCampaign[3].percent, 0);
  assert.equal(preResult.byCampaign[1].percent, 67);
  assert.equal(preResult.byCampaign[2].percent, 100);
  assert.equal(preResult.radarValues.length, 5);

  const steps = buildAdaptiveOrder(preResult, 7, null, [
    { campaign_no: 1, stages: 3, done: 1, percent: 33 },
    { campaign_no: 2, stages: 6, done: 4, percent: 67 },
    { campaign_no: 3, stages: 4, done: 0, percent: 0 },
  ]);
  assert.deepEqual(steps.map((s) => s.campaignNo), [3, 1, 2]);
  assert.equal(steps[0].statusTag, 'urgent');
  assert.equal(steps[2].statusTag, 'maintain');
  assert.equal(steps[0].sagaTotal, 4);

  const msg = buildAdaptiveSummaryMessage(7, preResult, steps);
  assert.match(msg, /Phần 3 → Phần 1 → Phần 2/);

  // Làm Post-test sau khi học Phần 3: đúng 8/9 câu (8.9/10) → đạt mục tiêu 7+
  const postAnswers = {};
  for (const q of POST_TEST_QUESTIONS) {
    postAnswers[q.id] = q.id === 'post-kc1-3' ? (q.answerIndex + 1) % 4 : q.answerIndex;
  }
  const postResult = evaluateDiagnostic('post', postAnswers, new Date('2026-12-09T11:00:00Z'));
  assert.equal(postResult.correctCount, 8);
  assert.equal(postResult.score10, 8.9);

  const cmp = comparePrePost(preResult, postResult, 7);
  assert.equal(cmp.reachedGoal, true);
  assert.equal(cmp.deltaScore10, 3.3);
  const kc3Delta = cmp.perCampaign.find((c) => c.campaignNo === 3);
  assert.equal(kc3Delta.deltaPct, 100);

  // Kiểm tra liên kết UI: SpiderChart, DiagnosticQuizRunner và deep-link Chiến dịch trong StudentApp
  const spider = read('components/ai/SpiderChart.tsx');
  assert.match(spider, /react-native-svg/);
  assert.match(spider, /testID="ai-spider-chart"/);

  const hub = read('components/ai/AiHubDashboard.tsx');
  assert.match(hub, /<SpiderChart/);
  assert.match(hub, /<DiagnosticQuizRunner/);
  assert.match(hub, /onOpenCampaign\?:/);
  assert.match(hub, /open-campaign-/);
  // Từ ngữ hiển thị cho học sinh THCS phải dễ hiểu, không lộ thuật ngữ chuyên ngành
  assert.doesNotMatch(hub, /Chủ điểm BKT|Spider Chart|Adaptive Sequencing|Pre-test \/ Post-test|đường cong quên lãng Ebbinghaus/);
  assert.match(hub, /Phần em cần ôn thêm/);
  assert.match(hub, /Biểu đồ mạng nhện năng lực/);

  const app = read('components/portal/StudentApp.tsx');
  assert.match(app, /onOpenCampaign=\{\(campaignNo\) =>/);
  assert.match(app, /go\('chien-dich', \{ c: campaignNo, s: null, v: null \}\)/);
});
