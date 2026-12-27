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

test('nội dung đã gửi (16/11/2026): giáo viên dùng hộp thư như Gmail; người duyệt thấy tiêu đề và lời nhắn', () => {
  const box = read('components', 'admin', 'ShareInbox.tsx');
  assert.match(box, /export const ShareInbox: React\.FC<\{ session: Session \}> = \(\{ session \}\) => \(session\.user\.role === 'teacher' \? <SentMailbox session=\{session\} \/> : session\.user\.role === 'school_admin' \? <SchoolReview session=\{session\} \/> : null\);/);
  // 27/12/2026: bỏ đề xuất lên kho hệ thống – Duyệt nội dung chỉ còn nội dung giáo viên gửi vào kho trường, không còn cột Gửi tới; giáo viên chỉ có nút Gửi vào kho của trường
  for (const gone of ["'Gửi tới'", 'Lên kho hệ thống', 'kho hệ thống.', "role === 'root_admin'"]) assert.ok(!box.includes(gone), `đã bỏ ${gone}`);
  assert.match(read('api', 'learningApi.ts'), /body: \{ entity, entity_id: entityId, target: 'school', \.\.\.mail \}/);
  for (const [file, call] of [['QuestionBank.tsx', "api.requestShare(session.token, 'question', d.id)"], ['QuizManager.tsx', "api.requestShare(session.token, 'quiz', d.id)"], ['JourneyManager.tsx', "api.requestShare(token, 'journey', j.id)"]]) {
    const src = read('components', 'admin', file);
    assert.ok(src.includes(call), file);
    assert.ok(src.includes('title="Gửi vào kho của trường"') && !src.includes('Đề xuất lên kho hệ thống'), file);
  }
  for (const id of ['mail-list', 'mail-view', 'mail-reply', 'mail-withdraw', 'mail-resend', 'share-compose', 'compose-sheet', 'compose-to', 'compose-pick-recipients', 'recipient-picker', 'recipients-done', 'compose-subject', 'compose-message', 'compose-send', 'compose-discard', 'mail-recipients']) assert.ok(box.includes(`testID="${id}"`), id);
  for (const label of ['Hộp thư đến', 'Đã gửi', 'Chờ duyệt', 'Đã duyệt', 'Bị từ chối']) assert.ok(box.includes(`label: '${label}'`), label);
  // đợt 2: chọn người nhận cùng trường (quản trị trường, giáo viên, học sinh), không còn mô tả / chữ gợi ý trong hộp soạn thư
  assert.match(box, /const ROLE_TABS: Array<\{ value: RoleKey; label: string \}> = \[\{ value: 'school_admin', label: 'Quản trị trường' \}, \{ value: 'teacher', label: 'Giáo viên' \}, \{ value: 'student', label: 'Học sinh' \}\];/);
  assert.match(box, /api\.sendMessage\(session\.token, \{ recipient_ids: to\.map\(\(r\) => r\.id\), subject: subject\.trim\(\)/);
  assert.doesNotMatch(box, /Gửi nội dung trong kho riêng tới Ban Giám hiệu|Kính gửi Ban Giám hiệu,\n\nTôi gửi/);
  assert.match(box, /\{d\.subject \? <Txt f="bold" size=\{16\}>\{d\.subject\}<\/Txt> : null\}/);
  assert.match(read('api', 'learningApi.ts'), /mail\?: \{ subject\?: string; message\?: string \}\) =>\r?\n {2}apiRequest<ShareItem>\('\/api\/content\/shares', \{ token, body: \{ entity, entity_id: entityId, target: 'school', \.\.\.mail \} \}\);/);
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

test('thư viện học liệu (16/11/2026): Giáo viên khác cùng trường, Đề kiểm tra gửi duyệt và tổ chức thi có mật khẩu; quản trị trường duyệt; học sinh thấy bài trong Thách đấu', () => {
  const lib = read('components', 'admin', 'TeacherLibraryView.tsx');
  assert.match(lib, /\{ id: 'others' as const, label: 'Giáo viên khác', icon: Users, badge: otherCount \}/);
  assert.match(lib, /\{ id: 'exams' as const, label: 'Đề kiểm tra', icon: ClipboardCheck, badge: examCount \}/);
  assert.match(lib, /section === 'others' \? <OtherTeachersLibrary session=\{session\} onStartLiveQuiz=\{onStartLiveQuiz\} \/>/);
  const ex = read('components', 'admin', 'LibraryExams.tsx');
  assert.ok(ex.includes('bài thi nằm ở mục Thách đấu của học sinh, phần Bài kiểm tra của lớp') && !ex.includes('mục Kỳ thi của học sinh'));
  for (const id of ['library-others', 'library-exams', 'exam-request-sheet', 'exam-organize-sheet', 'exam-password-shown', 'exam-review-sheet', 'exam-approve', 'student-exams', 'student-exam-start', 'student-exam-password']) assert.ok(ex.includes(`testID="${id}"`), id);
  assert.match(ex, /classroom\.organizeExam\(session\.token, exam\.id, \{ password, starts_at: starts, ends_at: ends \}\)/);
  assert.match(ex, /classroom\.startAssignment\(session\.token, entering\.id, password\.trim\(\)\)/);
  assert.match(read('components', 'admin', 'ShareInbox.tsx'), /options=\{\[\{ value: 'shares', label: 'Nội dung chia sẻ' \}, \{ value: 'exams', label: 'Đề kiểm tra' \}\]\}/);
  const student = read('components', 'portal', 'StudentApp.tsx');
  assert.match(student, /n\.kind === 'exam' \|\| n\.kind === 'duel' \? 'thach-dau'/);
  assert.match(read('components', 'portal', 'SagaExtras.tsx'), /<StudentExams session=\{session\} onPlaying=\{setExam\} \/>/);
  assert.match(read('api', 'classroomApi.ts'), /export const organizeExam = /);
});
