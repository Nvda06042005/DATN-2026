/**
 * Nâng cấp Bài học, Ngân hàng câu hỏi, Bộ đề (14/11/2026), học từ các nền tảng giáo dục trong và ngoài nước:
 * mức độ nhận thức (Công văn 7991), tỉ lệ đúng và phân tích phương án (Moodle, Wayground), tạo đề theo ma trận (MobiEdu, McMix),
 * thống kê bộ đề, mục tiêu bài học và xem trước như học sinh (Nearpod).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');

test('ngân hàng câu hỏi: mức độ Biết/Hiểu/Vận dụng ở biểu mẫu, bộ lọc và cột; cột tỉ lệ đúng; thống kê từng phương án trong chi tiết', () => {
  const bank = read('components', 'admin', 'QuestionBank.tsx');
  assert.match(bank, /const LEVEL_OPTIONS = \[\{ value: '1', label: 'Biết' \}, \{ value: '2', label: 'Hiểu' \}, \{ value: '3', label: 'Vận dụng' \}\];/);
  assert.match(bank, /<AdminSelect label="Mức độ nhận thức" value=\{s\.level\} options=\{\[\{ value: '', label: 'Theo độ khó' \}, \.\.\.LEVEL_OPTIONS\]\}/);
  assert.match(bank, /\.\.\.\(s\.level \? \{ cognitive_level: Number\(s\.level\) \} : \{\}\)/);
  assert.match(bank, /filters=\{\[f_qtype, f_campaign, f_store, f_level, f_difficulty, f_rate, f_used, f_owner\]\}/);
  assert.match(bank, /\{ key: 'level', filter: f_level, label: 'Mức độ'/);
  assert.match(bank, /\{ key: 'rate', filter: f_rate, label: 'Tỉ lệ đúng'/);
  assert.match(bank, /\{d\.stats \? <QuestionStatsCard stats=\{d\.stats\} \/> : null\}/);
  assert.match(bank, /testID="question-stats"/);
  assert.match(bank, /lượt làm thử của giáo viên không tính/);
  assert.match(read('types', 'learning.ts'), /export const LEVEL_TEXT: Record<number, string> = \{ 1: 'Biết', 2: 'Hiểu', 3: 'Vận dụng' \};/);
});

test('bộ đề: nút Tạo đề theo ma trận, ô số câu theo chủ đề × mức độ có số câu sẵn có, gợi ý tỉ lệ Công văn 7991; bảng ma trận và thống kê kết quả trong chi tiết', () => {
  const quiz = read('components', 'admin', 'QuizManager.tsx');
  assert.match(quiz, /<Btn icon=\{Table2\} title="Tạo đề theo ma trận" tone="thuy" size="sm" onPress=\{\(\) => setMatrix\(true\)\} testID="quiz-matrix-open" \/>/);
  assert.match(quiz, /api\.quizMatrixStock\(session\.token, store\)/);
  assert.match(quiz, /api\.createQuizFromMatrix\(session\.token, \{ title, store, cells,/);
  assert.match(quiz, /label=\{`\$\{LEVEL_TEXT\[l\]\} \(có \$\{have\}\)`\}/);
  assert.match(quiz, /Gợi ý theo Công văn 7991\/BGDĐT-GDTrH: khoảng 70% Biết \+ Hiểu và 30% Vận dụng/);
  assert.match(quiz, /disabled=\{!total \|\| !title\.trim\(\) \|\| over\.length > 0\}/);
  assert.match(quiz, /\{d\.items\.length \? <QuizMatrixTable items=\{d\.items\} \/> : null\}/);
  assert.match(quiz, /api\.quizStats\(session\.token, id\)/);
  assert.match(quiz, /\{showStats \? <QuizStatsPanel session=\{session\} id=\{d\.id\} \/> : null\}/);
  assert.match(quiz, /Tỉ lệ đúng từng câu \(câu nhiều học sinh sai nhất ở trên\)/);
  const api = read('api', 'learningApi.ts');
  assert.match(api, /`\/api\/content\/quizzes\/matrix\$\{qs\(\{ store \}\)\}`/);
  assert.match(api, /'\/api\/content\/quizzes\/matrix', \{ token, body \}/);
  assert.match(api, /`\/api\/content\/quizzes\/\$\{id\}\/stats`/);
});

// Trang Bài học của quản trị trường đã xóa (14/11/2026); mục tiêu bài học vẫn hiện cho học sinh ở đầu bài
test('bài học: học sinh thấy mục tiêu ở đầu bài', () => {
  const reader = read('components', 'portal', 'LessonReader.tsx');
  assert.match(reader, /export const LessonObjectives: React\.FC<\{ text: string \| null \| undefined \}>/);
  assert.match(reader, /<LessonObjectives text=\{data\.objectives\} \/>/);
});

test('ngân hàng câu hỏi (16/11/2026): cột nào cũng có bộ lọc, xuất PDF, mẫu nhập theo bố cục file danh sách lớp của trường', () => {
  const bank = read('components', 'admin', 'QuestionBank.tsx');
  const table = bank.slice(bank.indexOf('<DataTable<QuestionItem> paginate={false}'), bank.indexOf('<Pager page={page}'));
  const columns = table.match(/\{ key: '[a-z]+'[^\n]*/g) ?? [];
  assert.ok(columns.length >= 9, 'đủ các cột của bảng');
  for (const col of columns) assert.match(col, /filter: f_[a-z]+/, col.slice(0, 40));
  assert.match(bank, /<DownloadButton title="Xuất PDF" fetchBlob=\{\(\) => api\.exportQuestions\(session\.token, filters\)\} filename="ngan-hang-cau-hoi\.pdf" \/>/);
  assert.doesNotMatch(bank, /Xuất Excel|["']cau-hoi\.xlsx|pptx/);
  assert.match(bank, /filename: 'mau-ngan-hang-cau-hoi\.xlsx'/);
  assert.match(bank, /Chỉ nhận file mẫu của trường mình/);
});

test('tin nhắn của giáo viên (16/11/2026): hộp thư như Gmail; 27/12/2026 bỏ "Duyệt nội dung", chia sẻ vào kho trường và đính kèm nội dung', () => {
  const box = read('components', 'admin', 'ShareInbox.tsx');
  assert.match(box, /export const ShareInbox: React\.FC<\{ session: Session \}> = \(\{ session \}\) => \(session\.user\.role === 'teacher' \? <SentMailbox session=\{session\} \/> : null\);/);
  for (const gone of ['SchoolReview', 'ReviewInbox', 'ReviewSheet', 'AttachmentBlock', 'ShareView', 'listShares', 'getShare', 'reviewShare', 'withdrawShare', 'compose-attach-toggle', 'compose-attachment', 'QuestionPicker', 'ExamReview', 'Chờ duyệt', 'Đã duyệt', 'Bị từ chối', 'entity_id']) assert.ok(!box.includes(gone), `đã bỏ ${gone}`);
  const learning = read('api', 'learningApi.ts');
  for (const gone of ['requestShare', 'listShares', 'getShare', 'reviewShare', 'withdrawShare', '/api/content/shares']) assert.ok(!learning.includes(gone), `learningApi: ${gone}`);
  assert.match(learning, /export const sendMessage = \(token: string, body: \{ recipient_ids: number\[\]; subject: string; body\?: string; class_id\?: number \}\) =>/);
  for (const file of ['QuestionBank.tsx', 'QuizManager.tsx', 'JourneyManager.tsx']) {
    const src = read('components', 'admin', file);
    for (const gone of ['requestShare', 'Gửi vào kho của trường', 'shareTarget', '.shares.', 'Lý do từ chối']) assert.ok(!src.includes(gone), `${file}: ${gone}`);
  }
  assert.doesNotMatch(read('types', 'learning.ts'), /ShareItem|ShareDetail|ShareState|share_status|shares:/);
  for (const id of ['mail-list', 'mail-view', 'share-compose', 'compose-sheet', 'compose-to', 'compose-pick-recipients', 'recipient-picker', 'recipients-done', 'compose-subject', 'compose-message', 'compose-class', 'compose-send', 'compose-discard', 'mail-recipients']) assert.ok(box.includes(`testID="${id}"`), id);
  assert.deepEqual([...box.matchAll(/\{ id: '(\w+)', label: '([^']+)', icon: \w+ \}/g)].map((m) => m[2]), ['Hộp thư đến', 'Đã gửi']);
  // chọn người nhận cùng trường (quản trị trường, giáo viên, học sinh), không còn mô tả / chữ gợi ý trong hộp soạn thư
  assert.match(box, /const ROLE_TABS: Array<\{ value: RoleKey; label: string \}> = \[\{ value: 'school_admin', label: 'Quản trị trường' \}, \{ value: 'teacher', label: 'Giáo viên' \}, \{ value: 'student', label: 'Học sinh' \}\];/);
  assert.match(box, /api\.sendMessage\(session\.token, \{ recipient_ids: to\.map\(\(r\) => r\.id\), subject: subject\.trim\(\), body: message\.trim\(\) \|\| undefined, \.\.\.\(classId \? \{ class_id: Number\(classId\) \} : \{\}\) \}\)/);
  assert.doesNotMatch(box, /Gửi nội dung trong kho riêng tới Ban Giám hiệu|Kính gửi Ban Giám hiệu/);
  // thư đã gửi kèm mã lớp hiện mã trong khung đọc thư như hộp thư đến
  assert.match(box, /\{d\.class_id && d\.join_code \? <Card flat pad=\{12\}/);
});

test('thống kê lớp (16/11/2026, gọn lại 27/12/2026): tiến độ theo Hành trình Đông A trên bảng theo từng lớp; Tiến độ từng chặng, Chủ đề cần ôn, Học sinh cần hỗ trợ nằm trong PDF của lớp', () => {
  const ui = read('components', 'admin', 'AnalyticsTeacher.tsx');
  // bảng theo từng lớp và danh sách học sinh của lớp: số chặng Hành trình Đông A đã hoàn thành trên tổng số chặng
  assert.match(ui, /\{ key: 'progress', label: 'Tiến độ Hành trình', width: 170, grow: 1,/);
  assert.ok(ui.includes('`${dec(r.progress)} / ${stages} chặng`') && ui.includes('{s.stages_done}/{stages} chặng'));
  assert.doesNotMatch(ui, /nodes_total\} nút|Hành trình đang học|<Panel title="Tiến độ từng chặng"|<Panel title="Bảng vàng thành tích"/);
  const exportClass = fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'src', 'analytics', 'analytics.controller.ts'), 'utf8');
  for (const part of ["title: 'Tiến độ từng chặng'", "title: 'Học sinh cần hỗ trợ'", "title: 'Chủ đề cần ôn'"]) assert.ok(exportClass.includes(part), part);
  assert.match(ui, /<Txt f="bold" size=\{15\} accessibilityRole="header">Hành trình Đông A<\/Txt>/);
  assert.match(read('types', 'analytics.ts'), /saga: SagaClassStats;/);
});

test('thư viện học liệu: 27/12/2026 bỏ "Giáo viên khác", "Đề kiểm tra" (gửi duyệt, tổ chức thi có mật khẩu) và "Bài kiểm tra của lớp" của học sinh; giáo viên tự tổ chức phòng thi có mã PIN', () => {
  const lib = read('components', 'admin', 'TeacherLibraryView.tsx');
  for (const gone of ["id: 'others'", "id: 'exams'", 'OtherTeachersLibrary', 'ExamRequests', 'LibraryExams', 'listExams', 'otherCount', 'examCount']) assert.ok(!lib.includes(gone), gone);
  assert.match(lib, /type LibrarySection = 'folders' \| 'created_by_me' \| 'recently_used' \| 'assigned' \| 'collection';/);
  assert.ok(lib.includes('onStartLiveQuiz'), '"Tổ chức thi" vẫn mở phòng thi đấu trực tiếp có mã PIN');
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'components', 'admin', 'LibraryExams.tsx')), 'đã xóa LibraryExams.tsx');
  const duels = read('components', 'portal', 'SagaExtras.tsx');
  assert.doesNotMatch(duels, /StudentExams|setExam|Bài kiểm tra thầy cô tổ chức nằm cuối trang/);
  assert.match(duels, /<SagaPage testID="saga-duels">\r?\n\s*<SagaHeader title="Thách đấu"/);
  assert.match(duels, /<LiveJoin session=\{session\} pin=\{pin\} onPinUsed=\{onPinUsed\} onEnter=\{\(id\) => setLive\(\{ room: id \}\)\}/);
  const room = read('api', 'classroomApi.ts');
  for (const gone of ['listExams', 'requestExam', 'cancelExam', 'reviewExam', 'organizeExam', 'ExamItem']) assert.ok(!room.includes(gone), `classroomApi: ${gone}`);
  assert.match(room, /export const startAssignment = \(token: string, id: number\) =>/);
  // 27/12/2026 migration 115 xóa hẳn đề kiểm tra cũ (bảng hk_exams, thông báo loại 'exam'): không còn trường exam_* hay chuyển thông báo 'exam'
  assert.match(read('components', 'portal', 'StudentApp.tsx'), /n\.kind === 'duel' \? 'thach-dau'/);
  assert.doesNotMatch(read('components', 'portal', 'StudentApp.tsx'), /n\.kind === 'exam'/);
  assert.doesNotMatch(read('types', 'classroom.ts'), /exam_kind|exam_semester|exam_starts_at|exam_ends_at/);
});
