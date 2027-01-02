// 15/11/2026: trang học sinh được xây dựng lại thành Hành trình Đông A (chọn cuộc kháng chiến → bản đồ → học → luyện tập → nhập vai → trận đánh → tổng kết).
// 20/11/2026: StudentWorkspace có giao diện game riêng; các luồng điều hướng, kiểm tra lớp, API và máy chủ chấm điểm giữ nguyên.
// Giao diện cũ (StudentNav, lộ trình học, bản đồ nhiệm vụ, lớp học, thẻ tướng…) đã xóa và không được nối lại; API và dữ liệu học sinh giữ nguyên.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const exists = (...p) => fs.existsSync(path.join(root, ...p));
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(dir, e.name)] : []));

test('trang học sinh: khung game riêng giữ các mục học tập, điều hướng URL, quyền theo lớp và quản lý phiên', () => {
  const app = read('components', 'portal', 'StudentApp.tsx');
  assert.match(read('app', 'hoc-sinh.tsx'), /<StudentApp session=\{session\} \/>/);
  assert.match(app, /usePortalTab<SagaTab>\('bang-dieu-khien', TABS\)/);
  // 04/12/2026: Thách đấu và Cửa hàng lên thanh đầu trang; Câu hỏi ôn tập, Tư liệu, Kỳ thi bỏ hẳn (đường dẫn cũ mở Thách đấu)
  // 13/12/2026 (người dùng: "tin nhắn đang nằm ở trong khóa học, chuyển ra header"): cột mục học tập còn ba mục, Tin nhắn nằm trên thanh đầu trang
  const menu = [...app.slice(app.indexOf('const NAV:'), app.indexOf('\n];', app.indexOf('const NAV:'))).matchAll(/\{ id: '([a-z-]+)', label: '([^']+)'/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(menu, [['chien-dich', 'Học'], ['nhiem-vu', 'Nhiệm vụ'], ['bo-the', 'Bộ thẻ']]);
  assert.match(app, /const HEADER_TABS = \['bang-dieu-khien', 'thach-dau', 'cua-hang', 'hoi', 'tin-nhan', 'ho-so', 'tro-giup'\] as const;/);
  assert.match(app, /primaryCounts=\{\{ 'thach-dau': home\.data\?\.duel_invites, 'tin-nhan': unread \}\}/);
  const top = read('components', 'portal', 'StudentWorkspace.tsx');
  const header = [...top.slice(top.indexOf('const PRIMARY:'), top.indexOf('\n];', top.indexOf('const PRIMARY:'))).matchAll(/\{ id: '([a-z-]+)', label: '([^']+)'/g)].map((m) => m[2]);
  assert.deepEqual(header, ['Bảng điều khiển', 'Khóa học', 'Thách đấu', 'Cửa hàng', 'Trợ lý học tập', 'Tin nhắn', 'Hồ sơ', 'Trợ giúp']);
  assert.match(read('components', 'portal', 'StudentPackMedia.ts'), /export const PRIMARY_3D_ICON[^]*'tin-nhan': NAV_3D_ICON\['tin-nhan'\],/);
  // Bộ thẻ không còn khối Huy chương (13/12/2026, người dùng: "ở bộ thẻ có huy chương á thì xóa nó đi")
  const album = read('components', 'portal', 'SagaExtras.tsx');
  for (const gone of ['Huy chương', 'gameBadges', '<Medal ']) assert.ok(!album.includes(gone), gone);
  assert.match(app, /'cau-hoi': 'thach-dau', 'ky-thi': 'thach-dau', 'tu-lieu': 'thach-dau'/);
  assert.ok(!app.includes("id: 'nhap-vai'"));
  // 16/11/2026: xóa hẳn mục Khảo sát của trang học sinh; logo ở thanh đầu từng bỏ rồi khôi phục cùng ngày ("khôi phục header cho trang học sinh"), nút loa bỏ hẳn
  for (const gone of ["'khao-sat'", "label: 'Khảo sát'", '<SurveyCenter', 'ClipboardList']) assert.ok(!app.includes(gone), gone);
  assert.doesNotMatch(read('components', 'portal', 'SagaKit.tsx'), /'khao-sat'/);
  assert.match(read('components', 'admin', 'AdminWorkspace.tsx'), /\n {8}<View style=\{\{ flexShrink: 1 \}\}><BrandLogo /);
  assert.doesNotMatch(read('components', 'admin', 'AdminWorkspace.tsx'), /role !== 'student' \? <View style=\{\{ flexShrink: 1 \}\}><BrandLogo/);
  for (const gone of ['sound-toggle', 'Volume2', 'VolumeX']) assert.ok(!app.includes(gone), gone);
  assert.match(app, /useEffect\(\(\) => \{ if \(soundEnabled\(\)\) setSound\(false\); \}, \[\]\);/);
  // Chỉ học sinh dùng bảng màu và nút game; không đổi ThemeContext toàn ứng dụng hay khung của giáo viên / quản trị.
  assert.match(app, /<AdminUiContext\.Provider value=\{false\}>/);
  assert.match(app, /<ThemeContext\.Provider value=\{\{ c: STUDENT_PALETTE, dark: false \}\}>/);
  assert.match(app, /<StudentWorkspace session=\{session\} nav=\{navItems\} active=\{route\.tab === 'lop-hoc' \? 'chien-dich' : route\.tab\} onSelect=\{pick\}\s+onPrimary=\{openPrimary\}/);
  for (const gone of ['RoundIcon', 'student-hud', 'ask-tieu-tuong', 'account-menu', 'PALETTES.dark']) assert.ok(!app.includes(gone), gone);
  // bốn bước của chặng (12/12/2026): nghe kể chuyện (cuối video xếp diễn biến), học thẻ rồi quiz tổng, vào trận đánh, xem kết quả; đường dẫn cũ v=dien-bien mở bước 1
  assert.match(app, /const STEPS: readonly SagaStep\[\] = \['lenh', 'hoc', 'luyen', 'dien-bien', 'tran', 'tong-ket'\];/);
  assert.match(app, /stage && \(route\.v === 'lenh' \|\| route\.v === 'dien-bien'\) \? <QuanLenhScreen /);
  assert.ok(!app.includes('TimelineScreen'), 'Xếp diễn biến không còn là màn riêng');
  for (const screen of ['HomeScreen', 'QuizScreen', 'BattleScreen', 'SummaryScreen', 'DuelScreen', 'CollectionScreen', 'QuestsScreen', 'ShopScreen']) assert.ok(app.includes(`<${screen} `), screen);
  // 12/12/2026 lần 3 (người dùng: bỏ 4 ô thẻ ở bước 2, thay bằng bài kiểm tra kiểu Moodle): bước 2 chỉ còn quiz tổng, đường dẫn cũ v=hoc cũng mở quiz
  assert.match(app, /stage && \(route\.v === 'hoc' \|\| route\.v === 'luyen'\) \? <QuizScreen /);
  assert.ok(!app.includes('LessonScreen') && !exists('components', 'portal', 'SagaSeal.tsx'), 'không còn trò đóng dấu thẻ ở bước 2');
  assert.match(app, /saga\.home\(session\.token\)/);
  // mỗi lần điều hướng là một màn mới chồng lên màn cũ: màn không còn được xem phải gỡ hết nội dung (game Phaser, đồng hồ, phím tắt, hộp thoại)
  assert.match(app, /const focused = useIsFocused\(\);/);
  assert.match(app, /if \(!focused\) return <View style=\{\{ flex: 1 \}\} testID="student-app-hidden" \/>;/);
  // ba kiểu điều hướng: thêm bước lịch sử, thay bước hiện tại (bước chơi vừa xong), đổi ngay trên màn (mở / đóng bảng chặng)
  assert.match(app, /if \(mode === 'params'\) \{ router\.setParams\(/);
  assert.match(app, /router\.replace\(\{ pathname, params:/);
  // tin lên cấp, huy hiệu, nhiệm vụ không chen ngang bước đang chơi; 07/12/2026: lưu vào chuông, không còn hộp "Lên cấp" giữa màn hình
  assert.match(app, /const midStep = route\.v !== null && route\.v !== 'tong-ket';/);
  assert.match(app, /lines\.forEach\(\(t\) => addNote\(userId, t, 'achievement'\)\);/);
  assert.doesNotMatch(app, /levelUp|level-up/);
  assert.match(app, /platform\.prefs\(session\.token\)/);
  const shell = read('components', 'portal', 'StudentWorkspace.tsx');
  for (const text of ['Hồ sơ cá nhân', 'Đổi mật khẩu', 'Đăng xuất', 'session.changePassword()', 'session.logout()', 'Không gian học sinh', '<BrandLogo ', 'testID="student-tabs"', 'accessibilityRole="tablist"', 'accessibilityRole="tab"']) assert.ok(shell.includes(text), text);
  // 20/11/2026 (người dùng chọn "Bỏ menu trái, trang cuộn dọc"): không còn menu trái / ngăn kéo menu – các mục là dải nút ngay dưới thanh trên cùng
  for (const gone of ['student-sidebar', 'student-menu-toggle', '<Modal', 'setMenu(']) assert.ok(!shell.includes(gone), gone);
  assert.match(shell, /authApi\.getProfile\(session\.token\)/);
  assert.match(shell, /authApi\.updateProfile\(session\.token, patch\)/);
  assert.match(shell, /authApi\.uploadAvatar\(session\.token, img\)/);
  // giao diện sáng như các cổng quản trị: bảng Cài đặt không còn chọn sáng / tối; âm thanh trò chơi chỉ bật khi người dùng tự bật
  assert.doesNotMatch(read('components', 'portal', 'NoticeCenter.tsx'), /label: 'Tối'/);
  assert.match(read('lib', 'saga-sound.ts'), /let enabled = false;/);
  // không còn nối tới giao diện cũ
  for (const old of ['StudentNav', 'LearningPath', 'QuestMap', 'ClassTab', 'LiveTab', 'WarPlay', 'GameTabs', 'AiHubDashboard', 'đang được xây dựng lại']) assert.doesNotMatch(app, new RegExp(old), old);
});

test('đã xóa các tệp giao diện cũ của học sinh; giữ phần dùng chung; có đủ tệp của Hành trình Đông A', () => {
  const gone = ['BattleKit', 'Celebrations', 'ClassTab', 'DemoActivityPlayer', 'DuolingoRightPanel', 'GameTabs', 'LearnerHome', 'LearningPath', 'LearningSections', 'LessonSteps', 'LivePlay', 'LiveTab', 'MiniGames', 'PathNodePopover', 'Progress', 'QuestMap', 'StudentNav', 'StudyPlan', 'WarCards', 'WarPlay'];
  for (const f of gone) assert.ok(!exists('components', 'portal', `${f}.tsx`), f);
  for (const f of ['learning-path.ts', 'learning-path-demo.ts']) assert.ok(!exists('lib', f), f);
  const kept = ['TieuTuong', 'QuizPlayer', 'LiveKit', 'LessonReader', 'Library', 'NoticeCenter', 'HelpCenter', 'Media', 'LiveTheme', 'MapGraph', 'GameKit', 'LessonCelebrationView', 'PathArt', 'SandTableView', 'TeacherApp'];
  for (const f of kept) assert.ok(exists('components', 'portal', `${f}.tsx`), f);
  for (const f of ['SagaKit', 'SagaHome', 'SagaLearn', 'SagaPlay', 'SagaExtras', 'GameViewport', 'GameViewport.web']) assert.ok(exists('components', 'portal', `${f}.tsx`), f);
  for (const f of ['index.ts', 'bridge.ts', 'pixel.ts', 'tactics-scene.ts', 'bachdang-scene.ts']) assert.ok(exists('game', f), f);
  // 04/12/2026 ("xóa toàn bộ khám phá thêm 3D"): thế giới khối và các cảnh nhập vai cũ không còn trong mã
  for (const f of ['explore-scene.ts', 'world3d.ts', 'voxel.ts', 'historical-game.ts']) assert.ok(!exists('game', f), f);
  for (const f of ['WorldScreen.tsx', 'WorldViewport.tsx', 'WorldViewport.web.tsx', 'RolePlayWorld.tsx', 'RolePlayLobby.tsx']) assert.ok(!exists('components', 'portal', f), f);
  for (const f of [...walk(path.join('components', 'portal')), ...walk('lib')]) assert.doesNotMatch(read(f), /Khám phá thêm|\/api\/saga\/world|kham-pha/, f);
});

test('Phaser chỉ nạp động từ GameViewport bản web: một khung một game, hủy khi rời màn, không vào bản điện thoại và không nằm trong gói của trang khác', () => {
  const web = read('components', 'portal', 'GameViewport.web.tsx');
  assert.match(web, /import\('@\/game'\)\.then\(\(\{ createGame \}\) =>/);
  assert.match(web, /game\?\.destroy\(\);/);
  assert.doesNotMatch(web, /from 'phaser'/);
  const native = read('components', 'portal', 'GameViewport.tsx');
  assert.doesNotMatch(native, /phaser|import\('@\/game'\)|from '@\/game'/);
  assert.match(read('game', 'index.ts'), /game\.destroy\(true\);/);
  // trang cuộn bên trong một khung nên Phaser phải đo lại vị trí canvas trước mỗi thao tác chuột / chạm; giảm chuyển động thì cảnh không rung, không chớp
  assert.match(read('game', 'index.ts'), /game\.scale\.updateBounds\(\)/);
  assert.match(web, /bridge\.set\('game:calm', reduce\)/);
  // ngoài thư mục game/, không tệp nào nhập Phaser hay nhập tĩnh cảnh game (chỉ được nhập kiểu và cầu nối không phụ thuộc Phaser)
  for (const file of [...walk('components'), ...walk('app'), ...walk('lib'), ...walk('hooks'), ...walk('api')]) {
    const text = read(file);
    assert.doesNotMatch(text, /from ['"]phaser['"]/, file);
    assert.doesNotMatch(text, /from ['"]@\/game(\/(index|pixel|explore-scene|tactics-scene|bachdang-scene))?['"]/, file);
  }
  assert.doesNotMatch(read('game', 'bridge.ts'), /^import /m); // cầu nối không nhập gì nên giao diện dùng được mà không kéo theo Phaser
});

test('giao diện không giữ đáp án và không tự quyết định điểm: mọi lệnh gửi máy chủ kèm mã lệnh và số thứ tự', () => {
  const api = read('lib', 'saga-api.ts');
  assert.match(api, /body: \{ action_id: actionId, seq, action \}/);
  assert.match(api, /if \(\(e as \{ status\?: number \}\)\.status !== 0\) throw e;/); // chỉ gửi lại khi mạng lỗi, luôn cùng một mã lệnh
  const types = read('types', 'saga.ts');
  const item = types.slice(types.indexOf('export type PracticeItem ='), types.indexOf('export interface AnswerOutcome'));
  assert.doesNotMatch(item, /correct|feedback|score: 0 \| 1 \| 2/);
  // các màn chơi chỉ lấy điểm, sao, thưởng từ phản hồi của máy chủ
  for (const f of ['SagaLearn', 'SagaPlay', 'SagaExtras']) {
    const text = read('components', 'portal', `${f}.tsx`);
    assert.match(text, f === 'SagaExtras' ? /useTimedRun</ : /saga\.act</, f); // Thách đấu dùng chung lượt câu hỏi có giờ của bước 3
    assert.doesNotMatch(text, /awardXp|addGold|localStorage/, f);
  }
  // lộ trình 3 chiến dịch: tọa độ các chặng đặt theo tỉ lệ trên bản đồ chiến dịch
  const home = read('components', 'portal', 'SagaHome.tsx');
  assert.match(home, /st\.map_x, 0\.14, 0\.86/);
});

test('trang giáo viên ẩn Hành trình học, Bộ đề và bỏ Trò chơi hóa', () => {
  const teacher = read('components', 'portal', 'TeacherApp.tsx');
  const hiddenTeacher = [...teacher.slice(teacher.indexOf('TEMP_HIDDEN_TEACHER_TABS: Tab[] = ['), teacher.indexOf('];', teacher.indexOf('TEMP_HIDDEN_TEACHER_TABS: Tab[] = ['))).matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
  assert.deepEqual(hiddenTeacher, ['journeys', 'quizzes', 'ai']);
  assert.match(teacher, /const VISIBLE_NAV = NAV\.filter\(\(it\) => !TEMP_HIDDEN_TEACHER_TABS\.includes\(it\.id\)\);/);
  assert.match(teacher, /nav=\{VISIBLE_NAV\}/);
  assert.ok(!teacher.includes('TeacherGame') && !teacher.includes('Trò chơi hóa'), 'TeacherApp không còn mục Trò chơi hóa');
});

test('16/11/2026: giáo viên không còn Khảo sát, trình soạn Quiz (Kahoot-style), Soạn đề bằng AI và nút Tạo lớp; hộp "+ Tạo" chỉ còn Câu hỏi và Phòng thi đấu', () => {
  const teacher = read('components', 'portal', 'TeacherApp.tsx');
  for (const gone of ["'surveys'", 'SurveyPage', '<QuizStudio', 'AiQuizModal', "'studio'", "title: 'Quiz (Kahoot-style)'", "title: 'Soạn đề bằng AI'"]) assert.ok(!teacher.includes(gone), gone);
  // đợt 2 (16/11/2026): bỏ hẳn nút "+ Tạo" ở thanh đầu
  assert.ok(!teacher.includes('CreateMenu') && !teacher.includes('testID="create-menu"'), 'không còn nút + Tạo');
  for (const f of [['components', 'admin', 'QuizStudio.tsx'], ['components', 'admin', 'AiQuizModal.tsx'], ['components', 'portal', 'SurveyCenter.tsx'], ['types', 'studio.ts']]) assert.ok(!exists(...f), f.join('/'));
  assert.doesNotMatch(read('components', 'admin', 'AiTeacher.tsx'), /AiQuizModal|Soạn đề AI theo ma trận Bloom/);
  assert.doesNotMatch(read('api', 'platformApi.ts'), /surveys|survey-templates/);
  assert.doesNotMatch(read('api', 'learningApi.ts'), /\/api\/content\/studio/);
  const classes = read('components', 'admin', 'ClassManager.tsx');
  assert.ok(!classes.includes('testID="class-create"') && !classes.includes('<FormSheet title="Tạo lớp"'), 'giáo viên không tự tạo lớp');
  assert.doesNotMatch(read('api', 'classroomApi.ts'), /export const createClass/);
  // đợt 2: trong lớp chỉ còn danh sách học sinh; không còn Đội, Luật lớp, Trận đánh, Thưởng/phạt, Bài tập, Tiến độ, Thông báo; không tự thêm / nhập học sinh
  for (const gone of ['ClassTeams', 'ClassRules', 'ClassBattleLinks', 'ClassRewards', 'ClassAssignments', 'ClassProgress', 'ClassNotices', 'Segmented label="Mục quản lý lớp"', '<EmptyState']) assert.ok(!classes.includes(gone), gone);
  const people = read('components', 'admin', 'ClassPeople.tsx');
  for (const gone of ['title="Thêm học sinh"', 'title="Nhập từ Excel"', 'const AddStudents', 'const ImportStudents']) assert.ok(!people.includes(gone), gone);
});

test('các màn Hành trình dùng thành phần hiện tại, giữ bản đồ lịch sử, thành tích máy chủ và các luồng vào lớp', () => {
  const kit = read('components', 'portal', 'SagaKit.tsx');
  assert.match(kit, /import \{ ErrorNote \} from '@\/components\/admin\/kit';/);
  for (const gone of ['GameBtn', 'Chunky', 'SkyBg', 'Sunburst', 'Confetti', 'RoundIcon', 'TieuTuongArt', 'CampaignArt']) assert.doesNotMatch(kit, new RegExp(`export (const|function) ${gone}(?![A-Za-z])`), gone);
  assert.doesNotMatch(kit, /LinearGradient/);
  for (const f of ['SagaHome', 'SagaLearn', 'SagaPlay', 'SagaExtras']) {
    const text = read('components', 'portal', `${f}.tsx`);
    assert.match(text, /from '@\/components\/ui';/, f);
    // 12/12/2026: màn của một chặng mở đầu bằng thanh chặng gọn kiểu Moodle (StageBar) thay đầu trang lớn;
    // 12/12/2026: SagaHome chỉ còn trang chủ Hành trình (tiêu đề sảnh "LỘ TRÌNH HÀNH TRÌNH"), đã bỏ trang bản đồ thứ hai có đầu trang SagaHeader
    assert.match(text, f === 'SagaHome' ? /<HallTitle eyebrow="LỘ TRÌNH HÀNH TRÌNH"/ : /<SagaHeader |<StageBar /, f);
    assert.doesNotMatch(text, /GameBtn|Chunky|SkyBg|Sunburst|Confetti|LinearGradient|tone="(green|yellow|purple|navy|white|blue|orange|red)"/, f);
  }
  // 16/11/2026 đợt 5: Chiến dịch mở danh sách lớp trước (không còn menu Lớp học riêng), vào lớp rồi mới tới ba phần; trang bản đồ + bảng chặng cũ đã xóa
  // đợt 7: trang bản đồ = ba phần nối nhau khi cuộn, mỗi phần một bản đồ gốc kiểu sa bàn; Rồng Con đi trên bản đồ tới chặng đang học;
  // bỏ lộ trình uốn lượn, thẻ phần có ảnh thu nhỏ "Bản đồ bên dưới" và dòng ghi nguồn dưới bản đồ (ghi công ở trang Thông tin hình ảnh)
  const home = read('components', 'portal', 'SagaHome.tsx');
  // 30/11/2026: thêm nhân vật em điều khiển đi trên vạch trắng (testID suu-nhi; tối cùng ngày là Rồng Con)
  for (const id of ['home-units', 'duo-path', 'suu-nhi']) assert.ok(home.includes(`testID="${id}"`), id);
  // 12/12/2026: nút "Học tiếp" ở đầu trang bản đồ thứ hai đã bỏ cùng trang đó – chặng học tiếp là bóng "HỌC TIẾP / BẮT ĐẦU" ngay trên ô chặng của bản đồ
  assert.ok(!home.includes('testID="unit-continue"'));
  assert.match(home, /\{st\.state === 'learning' \? 'HỌC TIẾP' : 'BẮT ĐẦU'\}/);
  // khuya 30/11/2026 ("chia mỗi nơi học đến đâu mới được nhận, chứ không phải cố định 5 nhân vật chung 1 bản đồ"): 5 nhân vật danh hiệu
  // nhận dần theo thang danh hiệu, mỗi nhân vật đứng ở nơi đạt bậc đó; không còn nhân vật dẫn đường / đồng hành / thêm cố định.
  // Sau đó ("cũng phải có hiện diện trên bản đồ để có động lực chơi"): chưa nhận vẫn hiện sẵn nhưng mờ xám + ổ khóa + điều kiện; kế tiếp nảy nhẹ "Sắp nhận"
  for (const gone of ['PART_GUIDE_ART', 'PART_GUEST_ART', 'PART_EXTRA_ART', 'PART_GUEST_SPOT', 'testID="path-guide"']) assert.ok(!home.includes(gone), gone);
  const rankRows = [...home.slice(home.indexOf('const RANK_ON_MAP:'), home.indexOf('\n]', home.indexOf('const RANK_ON_MAP:'))).matchAll(/\n {2}\[(\d), HALL_ART\.(chibi\w+),/g)].map((m) => [Number(m[1]), m[2]]);
  assert.deepEqual(rankRows, [[1, 'chibiHocTroNam'], [1, 'chibiThaiHocNu'], [2, 'chibiThamHoaNu'], [3, 'chibiBangNhanNam'], [3, 'chibiTrangNguyenNu']]);
  assert.match(home, /key: RANKS\[level\]\.key, name: RANKS\[level\]\.name/); // tên lấy từ thang danh hiệu chung (lib/scholar-rank.ts)
  assert.match(home, /const ranksHere = useMemo\(\(\) => RANK_ON_MAP\.filter\(\(r\) => r\.part === no\), \[no\]\);/);
  assert.match(home, /const got = r\.level <= rankLevel, next = r\.level === rankLevel \+ 1;/);
  assert.match(home, /\{next \? <Bounce>\{figure\}<\/Bounce> : figure\}/);
  assert.match(home, /\{got \? 'Đã nhận' : next \? `Sắp nhận · \$\{r\.short\}` : r\.short\}/);
  assert.match(home, /`\$\{r\.name\} – chưa nhận, \$\{r\.when\} để nhận/);
  for (const short of ['Bắt đầu', 'Xong Phần 1', 'Xong Phần 2', 'Xong Phần 3', 'Đủ sao 3 phần']) assert.ok(home.includes(`, '${short}'],`), short);
  assert.match(home, /rankLevel=\{scholarRank\(home\.campaigns\)\.level\}/);
  assert.equal((home.match(/rankLevel=\{scholarRank\(/g) || []).length, 1, 'chỉ còn một bản đồ (12/12/2026)');
  assert.match(home, /testID=\{`path-rank-\$\{r\.key\}`\}/);
  assert.ok(!home.includes('testID="my-class"'));
  // 17/11/2026: hòm báu trên lộ trình (máy chủ mở, thưởng một lần) và cột bên phải (chỉ số, cấp độ, giải đấu tuần, nhiệm vụ hằng ngày có hòm báu)
  assert.match(home, /testID=\{`path-chest-\$\{box\.key\}`\}/);
  assert.match(home, /open=\{\(\) => saga\.openChest\(session\.token, opening\.box\.key\)\}/);
  // 17/11/2026: hòm báu bí ẩn – màn mở rương kiểu game (chạm để mở, lóe sáng, tia sáng theo độ hiếm, phần thưởng bật ra, số vàng đếm lên, công bố tỉ lệ)
  const opening = read('components', 'portal', 'SagaChest.tsx');
  for (const id of ['chest-opening', 'chest-tap', 'chest-rarity', 'chest-claim', 'chest-odds', 'chest-loot-gold', 'chest-loot-xp', 'chest-loot-freeze', 'chest-next']) assert.ok(opening.includes(`testID="${id}"`), id);
  for (const t of ['THƯỜNG', 'HIẾM', 'SỬ THI', 'HUYỀN THOẠI', 'Chạm vào hòm để mở!', 'Khiên giữ chuỗi']) assert.ok(opening.includes(t), t);
  assert.match(opening, /AccessibilityInfo\.isReduceMotionEnabled\(\)/);
  assert.doesNotMatch(opening, /[Cc]onfetti/);
  assert.match(home, /<Bounce><ChestArt /);
  assert.match(home, /<SagaRail session=\{session\} nav=\{nav\} wide=\{wide\} \/>/);
  assert.match(read('lib', 'saga-api.ts'), /export const openChest = /);
  const rail = read('components', 'portal', 'SagaRail.tsx');
  for (const id of ['saga-rail', 'home-metrics', 'home-level', 'rail-quests', 'rail-quests-open', 'rail-duel', 'home-duel']) assert.ok(rail.includes(`testID="${id}"`), id);
  // 06/12/2026 (ảnh 6 người dùng gửi: "tìm kiếm chỗ nào giống vậy thì xóa luôn"): bỏ thẻ Giải đấu tuần ("Giải Đồng · XEM BẢNG · Em đang xếp hạng #…") ở cột phải
  for (const gone of ['rail-league', 'league-sheet', 'LeagueSheet', 'leagueView', 'XEM BẢNG', 'VÙNG LÊN HẠNG', 'VÙNG XUỐNG HẠNG']) assert.ok(!rail.includes(gone), `đã bỏ ${gone}`);
  assert.match(rail, /game\.gameQuests\(t\)/);
  assert.ok(rail.includes('XEM TẤT CẢ'));
  assert.doesNotMatch(rail, /duolingo\.com|\.png'\)|require\(/i);
  // 17/11/2026: khung ảnh đại diện (vòng màu xoay, quầng sáng, tia lấp lánh) và danh hiệu (viền nhấp nháy) nhận từ hòm báu, kiểu quà sự kiện của game
  const look = read('components', 'portal', 'SagaLook.tsx');
  for (const name of ['FramedAvatar', 'TitleBadge', 'WardrobeSheet']) assert.match(look, new RegExp(`export const ${name}: React\.FC`), name);
  assert.match(look, /import \{ Loop \} from '@\/components\/motion';/); // Loop đứng yên khi máy bật "Giảm chuyển động"
  assert.match(look, /saga\.equipLook\(session\.token, body\)/);
  for (const code of ['dong-bo-dau', 'chuong-duong', 'bach-dang']) assert.ok(look.includes(`'${code}'`), code);
  assert.match(read('components', 'portal', 'StudentApp.tsx'), /const topAvatar = home\.data\?\.look\?\.frame \|\| home\.data\?\.look\?\.avatar \? <FramedAvatar /);
  assert.match(read('components', 'portal', 'StudentApp.tsx'), /roleLine=\{home\.data\?\.look\?\.title \? <TitleBadge /);
  assert.match(read('components', 'portal', 'StudentWorkspace.tsx'), /\{avatar \?\? <Avatar name=\{session\.user\.full_name\}/);
  assert.match(rail, /testID="rail-profile"/);
  assert.match(rail, /<WardrobeSheet session=\{session\}/);
  assert.match(opening, /testID=\{`chest-unlock-\$\{u\.code\}`\}/);
  // ảnh đại diện có sẵn theo nhân vật (Rồng Con, danh tướng) chọn ở Hồ sơ cá nhân như ô "Set your status"; ảnh ở hồ sơ mang khung / danh hiệu từ hòm báu
  for (const name of ['CharacterAvatar', 'AvatarPicker', 'ProfileLook']) assert.match(look, new RegExp(`export const ${name}: React\.FC`), name);
  for (const code of ['rong-con-vui', 'rong-con-ra-tran', 'tran-hung-dao', 'tran-quoc-toan']) assert.ok(look.includes(`'${code}'`), code);
  assert.match(look, /saga\.equipLook\(session\.token, \{ avatar \}\)/);
  const student = read('components', 'portal', 'StudentApp.tsx');
  assert.match(student, /const profAvatar = <FramedAvatar /);
  assert.match(student, /const profExtra = <ProfileLook session=\{session\} onChanged=\{home\.reload\} \/>;/);
  assert.match(read('components', 'profile.tsx'), /\{avatar \?\? <Avatar name=\{user\.full_name\} uri=\{user\.avatar_url\} size=\{56\} \/>\}/);
  assert.match(read('components', 'portal', 'StudentWorkspace.tsx'), /avatar=\{profileAvatar\} extra=\{profileExtra\}/);
  for (const gone of ['unit-path', 'unit-map-toggle', 'join-class', 'join-code', 'join-submit']) assert.ok(!home.includes(`testID="${gone}"`), gone);
  assert.doesNotMatch(home, /testID="stage-table"|<DataTable columns=\{columns\} rows=\{view\.stages\}|testID="home-path"|'Kéo bản đồ ra'|const ClassStrip|mapOpen|const UnitPath|Bản đồ bên dưới|Vị trí các chặng do nhóm phát triển đánh dấu/);
  assert.match(home, /testID=\{`path-part-\$\{no\}`\}/);
  assert.match(home, /testID=\{`path-unit-\$\{no\}`\}/);
  assert.match(home, /const p1 = useLoad<CampaignView>\(session, \(t\) => saga\.campaign\(t, 1\), \[\]\);/);
  assert.match(home, /const still = useReduceMotion\(\);/);
  assert.doesNotMatch(home, /Xem bản đồ|path-go-|campaign-view-|Bản đồ gốc/);
  assert.match(home, /\{st\.order\}\. \{st\.title\}/);
  // 12/12/2026 (người dùng: thoát trận đánh ra thì "bị lặp lại này hay tạo mới gì á thì xóa đi"): chỉ còn một trang bản đồ – ?c= / ?s= cũng mở trang chủ Hành trình
  assert.doesNotMatch(read('components', 'portal', 'StudentApp.tsx'), /CampaignScreen/);
  assert.doesNotMatch(home, /export const CampaignScreen|title="Lộ trình Hành trình"|label="Chọn phần"/);
  assert.match(read('components', 'portal', 'StudentApp.tsx'), /: route\.c !== null \|\| inClass \? <HomeScreen session=\{session\} nav=\{nav\}/);
  assert.match(home, /const open = route\.s !== null && route\.v === null \? route\.s : null;/);
  assert.match(home, /onPick=\{\(st\) => nav\.go\('chien-dich', \{ c: i \+ 1, s: st\.id, v: null \}, 'params'\)\}/);
  assert.match(home, /\{open !== null \? <StageSheet session=\{session\} nav=\{nav\} stageId=\{open\} campaignNo=\{openNo\} \/> : null\}/);
  // về từ một chặng của Phần 2, 3: cuộn đầu phần đó lên một lần khi ba phần đã tải; các lần mở / đóng bảng chặng sau đó không cuộn
  assert.match(home, /const land = useRef<number \| null>\(route\.c !== null && route\.c >= 2 \? route\.c : null\);/);
  // chờ cả trang đầu (nav.home) lẫn ba phần: lúc trang đầu chưa về thì bản đồ chưa có trên trang, cuộn sớm sẽ trượt (đo 12/12/2026: ?c=2 đứng ở đầu trang)
  assert.match(home, /const ready = Boolean\(home && hud && level\) && parts\.every\(\(p\) => p\.data \|\| p\.error\);/);
  assert.match(home, /if \(!ready \|\| land\.current === null \|\| settle\.current\) return undefined;/);
  assert.match(home, /onLayoutPart=\{landOn\}/);
  assert.match(home, /reveal\(`path-part-\$\{n\}`, 'start', true\)/);
  assert.match(read('components', 'portal', 'SagaKit.tsx'), /if \(dy < 0 \|\| \(how === 'start' && dy > 1\)\)/);
  // lịch sử chỉ một mục bản đồ: sang bước thì bỏ ?s= khỏi mục bản đồ trước, "Về bản đồ" ở kết quả quay lại mục đó (đo: trước đây thoát trận rồi bấm quay lại vẫn gặp bản đồ kèm bảng chặng)
  assert.match(home, /if \(nav\.route\.s === stageId && nav\.route\.v === null\) nav\.go\('chien-dich', \{ c: campaignNo, s: null, v: null \}, 'params'\);\n    nav\.go\('chien-dich', \{ c: campaignNo, s: stageId, v \}\);/);
  // 13/12/2026 (người dùng: "về bản đồ 2 lần quá xấu … xóa hết 1 cái đi"): trang kết quả không còn nút "Về bản đồ" riêng – chỉ còn nút của thanh Bước trước / Bước sau (nav.back)
  assert.doesNotMatch(read('components', 'portal', 'SagaLearn.tsx'), /testID="summary-map"/);
  assert.match(read('components', 'portal', 'SagaSteps.tsx'), /hint=\{`Về bản đồ Phần \$\{campaignNo\}`\} disabled=\{false\} onPress=\{\(\) => nav\.back\('chien-dich', \{ c: campaignNo, s: null, v: null \}\)\} \/>/);
  // tên chặng ở thanh bước, "Thông tin chặng" ở bước 1, "Chặng tiếp" ở bước 4: về bảng chặng trên chính mục bản đồ liền trước – đổi tham số
  // mục đó (theo khóa) rồi lùi về, không thay bước bằng mục bản đồ thứ hai (đo 12/12/2026: trước đây đóng bảng rồi bấm quay lại vẫn gặp bản đồ)
  const appNav = read('components', 'portal', 'StudentApp.tsx');
  // 13/12/2026: mỗi bước là một mục lịch sử riêng (từ trang kết quả mở Bước 1 rồi quay lại thì về trang kết quả) – về bản đồ thì tìm mục bản đồ ở trước
  // các mục bước của cùng chặng và lùi một lần qua hết (POP nhiều mục), vẫn không tạo mục bản đồ thứ hai
  assert.match(appNav, /while \(k >= 0 && shell\(st\.routes\[k\]\) && one\(st\.routes\[k\]\.params\?\.v\) && idOf\(one\(st\.routes\[k\]\.params\?\.s\)\) === stageNow\) k -= 1;/);
  assert.match(appNav, /navigation\.dispatch\(\{ type: 'SET_PARAMS', payload: \{ params: \{ c: String\(to\.c\), s: to\.s != null \? String\(to\.s\) : undefined \} \}, source: target\.key \}\);\r?\n\s+const count = st\.index - k;\r?\n\s+if \(count === 1\) router\.back\(\); else navigation\.dispatch\(\{ type: 'POP', payload: \{ count \} \}\);/);
  const stepsPush = read('components', 'portal', 'SagaSteps.tsx');
  assert.match(stepsPush, /nav\.go\('chien-dich', \{ c: campaignNo, s: stageId, v: stageStepView\(d, n\) \}, 'push'\); \};/);
  assert.match(stepsPush, /const to = \(n: StageStepNo\): void => nav\.go\('chien-dich', \{ c: campaignNo, s: stageId, v: stageStepView\(d, n\) \}, 'push'\);/);
  assert.match(read('components', 'portal', 'SagaLearn.tsx'), /const go = \(v: 'lenh' \| 'hoc' \| 'luyen' \| 'tran'\): void => nav\.go\('chien-dich', \{ c: campaignNo, s: stageId, v: v === 'hoc' \? 'luyen' : v \}, 'push'\);/);
  assert.match(read('components', 'portal', 'SagaLearn.tsx'), /onPress=\{\(\) => nav\.back\('chien-dich', \{ c: sum\.next!\.campaign_no, s: sum\.next!\.id, v: null \}\)\} testID="summary-next"/);
  assert.doesNotMatch(read('components', 'portal', 'SagaLearn.tsx'), /nav\.go\('chien-dich', \{ c: sum\.next/);
  const stepsNav = read('components', 'portal', 'SagaSteps.tsx');
  assert.match(stepsNav, /testID="saga-back" onPress=\{\(\) => nav\.back\('chien-dich', \{ c: campaignNo, s: stageId, v: null \}\)\}/);
  assert.match(stepsNav, /hint="Về bảng thông tin chặng" disabled=\{false\} onPress=\{\(\) => nav\.back\('chien-dich', \{ c: campaignNo, s: stageId, v: null \}\)\}/);
  // bấm lại mục đang mở ("Học" khi đang ở bản đồ) đổi ngay trên mục hiện tại, không đẩy thêm mục bản đồ
  assert.match(appNav, /const pick = \(id: SagaTab\): void => go\(id, \{ c: null, s: null, v: null \}, id === route\.tab && route\.v === null \? 'params' : 'push'\);/);
  assert.match(read('constants', 'map-credits.ts'), /Chongquannguyenlan1\.svg/);
  // học sinh chưa vào lớp: mở được Bảng điều khiển, Hồ sơ, Tiểu Tướng, danh sách lớp (đăng ký bằng mã), Tin nhắn, Trợ giúp
  const app = read('components', 'portal', 'StudentApp.tsx');
  assert.match(app, /const BEFORE_CLASS: readonly SagaTab\[\] = \['bang-dieu-khien', 'ho-so', 'hoi', 'chien-dich', 'tin-nhan', 'tro-giup'\];/);
  assert.match(app, /NAV\.filter\(\(it\) => !gated \|\| BEFORE_CLASS\.includes\(it\.id\)\)/);
  assert.doesNotMatch(app, /\{ id: 'lop-hoc', label: 'Lớp học'/);
  assert.match(app, /: route\.c !== null \|\| inClass \? <HomeScreen session=\{session\} nav=\{nav\} loading=\{home\.loading\} error=\{home\.error\} cls=\{cls\} onLeave=\{\(\) => \{ setLeftClass\(true\); enter\(null\); \}\} \/> : catalog/);
  assert.doesNotMatch(app, /sessionStorage\?\.setItem\(ENTER_KEY, JSON\.stringify\(\{[^}]*token/);
  const classes = read('components', 'portal', 'StudentClasses.tsx');
  for (const id of ['catalog', 'enrol-page', 'enrol-code', 'enrol-submit', 'enrol-enter', 'inbox-list', 'inbox-view', 'inbox-class-code', 'inbox-join']) assert.ok(classes.includes(`testID="${id}"`), id);
  assert.match(classes, /authApi\.joinClass\(session\.token, code\.trim\(\), k\.id\)/);
  assert.match(classes, /onPress=\{\(\) => \(k\.mine \? onEnter\(k\) : setOpenId\(k\.id\)\)\}/);
  // 04/12/2026: bảng xếp hạng tuần chuyển từ Bộ thẻ sang Nhiệm vụ
  assert.doesNotMatch(read('components', 'portal', 'SagaExtras.tsx'), /leaderboard/);
  assert.match(read('components', 'portal', 'StudentQuestsShop.tsx'), /game\.leaderboard\(t, \{ scope: 'class', period: 'week' \}\)/);
});

test('16/11/2026: tạo phòng thi đấu ở trang riêng (không còn hộp thoại); 28/12/2026 chỉ lấy bộ đề trong Thư viện học liệu (bỏ "Chọn từ ngân hàng câu hỏi"); phòng chờ chỉ hiện mã PIN, không còn mã QR', () => {
  const live = read('components', 'admin', 'LiveManager.tsx');
  const code = live.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.match(live, /const CreateRoomPage: React\.FC</);
  assert.match(live, /if \(screen\.kind === 'create'\) return <CreateRoomPage /);
  assert.doesNotMatch(live, /<FormSheet title="Tạo phòng thi đấu"/);
  for (const t of ["label=\"Lớp *\"", "label=\"Tên phòng\"", 'label="Bộ đề trong Thư viện học liệu *"', 'testID="live-create-no-quiz"', 'title="Mở Thư viện học liệu"', 'label="Khóa phòng"', 'label="Tên hiển thị"', 'label="Câu hỏi trên thiết bị học sinh"', 'label="Xáo thứ tự đáp án theo thiết bị"', 'label="Cảnh báo chuyển tab"']) assert.ok(live.includes(t), t);
  // không còn chọn từng câu từ ngân hàng câu hỏi: phòng tạo thẳng từ bộ đề đã chọn
  for (const gone of ['ngân hàng câu hỏi', 'Chọn câu hỏi', '<QuestionPicker', '<Segmented', 'createQuiz', 'LIVE_QTYPES']) assert.ok(!code.includes(gone), gone);
  assert.match(live, /quiz_id: Number\(quiz\)/);
  assert.match(read('components', 'portal', 'TeacherApp.tsx'), /<LiveManager [^\n]*onGoLibrary=\{\(\) => setTab\('library'\)\}/);
  const host = read('components', 'admin', 'LiveHost.tsx');
  assert.match(host, /testID="live-pin-display"/);
  assert.doesNotMatch(host, /join\.qr|quét mã QR|<Image /);
});

test('30/11/2026: trang học sinh không còn sảnh "Trang chủ" riêng – nút Trang chủ / logo mở trang chủ chung của website, đăng nhập xong vào Bảng điều khiển', () => {
  const app = read('components', 'portal', 'StudentApp.tsx');
  const hall = read('components', 'portal', 'StudentHall.tsx');
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  const art = read('components', 'portal', 'StudentArt.tsx');
  const rank = read('lib', 'scholar-rank.ts');
  const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // sảnh cũ (Hoàng thành VÀO TRẬN, nhân vật, Bảng vàng, thư viện, hướng dẫn) đã xóa; StudentHall chỉ còn bảng màu HALL, HallTitle và thang danh hiệu
  for (const gone of ['HallLandingScreen', 'HallHero', 'HallSteps', 'HallCharacters', 'HallBoard', 'HallGallery', 'HallTutorial', 'HallFooter', 'HallAnchorBar', 'RankLadder', 'hall-landing']) assert.ok(!code(hall).includes(gone), gone);
  assert.ok(!code(app).includes('HallLandingScreen'));
  for (const keep of ['export const HALL = {', 'export const HallTitle', 'export { RANKS, scholarRank, type RankState };']) assert.ok(hall.includes(keep), keep);
  assert.doesNotMatch(read('components', 'portal', 'HallMedia.ts'), /HALL_CHARACTERS/);
  assert.doesNotMatch(read('components', 'portal', 'SagaKit.tsx'), /export type SagaTab = [^\n]*'trang-chu'/);
  // không còn tab trang-chu; đường dẫn cũ tab=trang-chu chuyển về Bảng điều khiển; nút Trang chủ và logo mở trang chủ website (/)
  assert.match(app, /const TABS: readonly SagaTab\[\] = \['bang-dieu-khien', /);
  assert.match(app, /'trang-chu': 'bang-dieu-khien'/);
  assert.match(app, /const goSiteHome = useCallback\(\(\) => \{ router\.push\('\/' as Href\); \}, \[router\]\);/);
  assert.match(app, /if \(id === 'trang-chu'\) goSiteHome\(\);/);
  assert.match(ws, /accessibilityLabel="Về trang chủ Đông A" onPress=\{\(\) => onPrimary\('trang-chu'\)\} testID="student-go-home"/);
  // 06/12/2026 (ảnh 5): bỏ chữ "Trang chủ" ở thanh đầu (logo vẫn mở trang chủ website), đổi tên "Khóa học", "Hồ sơ", "Trợ lý học tập"
  for (const t of ["label: 'Bảng điều khiển'", "label: 'Khóa học'", "label: 'Thách đấu'", "label: 'Cửa hàng'", "label: 'Trợ lý học tập'", "label: 'Hồ sơ'", "label: 'Trợ giúp'", 'testID="student-class-subnav"']) assert.ok(ws.includes(t), t);
  for (const t of ["label: 'Trang chủ'", 'Khóa học của tôi', 'Hỏi Tiểu Tướng', 'Hồ sơ của em']) assert.ok(!ws.includes(t), `đã bỏ ${t}`);
  assert.match(app, /<StudentDashboard/);
  assert.match(read('components', 'portal', 'StudentDashboard.tsx'), /scholarRank\(home\?\.campaigns\)/);
  // thang danh hiệu: hình SVG tự vẽ, không tải ảnh ngoài; áo Trạng nguyên đỏ son
  for (const f of [hall, art, rank]) assert.doesNotMatch(f, /localStorage|sessionStorage|awardXp|addGold|saga\.act|apiRequest/);
  assert.doesNotMatch(art, /require\(|uri:|https?:\/\//);
  for (const f of [hall, art, rank]) assert.doesNotMatch(code(f), /VL[- ]?LEGEND/i);
  assert.match(art, /\{ robe: '#b8261b', [^\n]*flower: true \}/);
  for (const t of ['Nguyễn Hiền', '1247']) assert.ok(rank.includes(t), t);
  // 04/12/2026 ("thời này học sinh ít ai biết lắm"): giao diện học sinh và trang chủ không còn tên danh hiệu khoa cử
  for (const f of [...walk('components'), ...walk('constants'), ...walk('lib')]) assert.doesNotMatch(code(read(f)), /Thám hoa|Bảng nhãn|Thái học sinh|Khoa bảng/i, f);
});

test('thang danh hiệu: phần xong liên tiếp từ Phần 1, đủ sao cả ba phần mới là Trạng nguyên, kèm tiến độ tới bậc sau', () => {
  const ts = require('typescript');
  const vm = require('node:vm');
  const compiled = ts.transpileModule(read('lib', 'scholar-rank.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} };
  new vm.Script(`(function(module,exports){${compiled}\n})`).runInThisContext()(loaded, loaded.exports);
  const { scholarRank, RANKS } = loaded.exports;
  const camp = (n, done, stages, stars, max) => ({ campaign_no: n, stages, done, stars, max_stars: max, completed: stages > 0 && done >= stages });
  assert.deepEqual(RANKS.map((r) => r.name), ['Học trò', 'Học trò chăm chỉ', 'Học trò giỏi', 'Học trò xuất sắc', 'Trạng nguyên']);
  assert.deepEqual(scholarRank(null), { level: 0, next: null });
  assert.deepEqual(scholarRank([camp(1, 2, 5, 4, 15), camp(2, 0, 4, 0, 12), camp(3, 0, 4, 0, 12)]), { level: 0, next: { done: 2, total: 5, unit: 'chặng' } });
  // thứ tự trả về không quan trọng; xong Phần 1 thì là Học trò chăm chỉ và đang tới Phần 2
  assert.deepEqual(scholarRank([camp(2, 1, 4, 2, 12), camp(1, 5, 5, 9, 15), camp(3, 0, 4, 0, 12)]), { level: 1, next: { done: 1, total: 4, unit: 'chặng' } });
  // xong Phần 2 mà chưa xong Phần 1 (dữ liệu bất thường) không được nhảy bậc
  assert.equal(scholarRank([camp(1, 4, 5, 9, 15), camp(2, 4, 4, 12, 12), camp(3, 0, 4, 0, 12)]).level, 0);
  assert.deepEqual(scholarRank([camp(1, 5, 5, 9, 15), camp(2, 4, 4, 10, 12), camp(3, 4, 4, 8, 12)]), { level: 3, next: { done: 27, total: 39, unit: 'sao' } });
  assert.deepEqual(scholarRank([camp(1, 5, 5, 15, 15), camp(2, 4, 4, 12, 12), camp(3, 4, 4, 12, 12)]), { level: 4, next: null });
  // phần chưa có chặng nào (chưa có nội dung) không tính là đã xong
  assert.equal(scholarRank([camp(1, 0, 0, 0, 0), camp(2, 0, 0, 0, 0), camp(3, 0, 0, 0, 0)]).level, 0);
});

test('23/11/2026 "Sắc Việt": trang học sinh kiểu trò chơi học tập mang bản sắc Việt – lộ trình uốn lượn, thanh mục dưới đáy trên điện thoại, sân khấu bảng vàng; hình tự vẽ', () => {
  const design = read('components', 'portal', 'StudentDesign.tsx');
  const shell = read('components', 'portal', 'StudentWorkspace.tsx');
  const home = read('components', 'portal', 'SagaHome.tsx');
  const hall = read('components', 'portal', 'StudentHall.tsx');
  const art = read('components', 'portal', 'StudentArt.tsx');
  const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // bảng màu chỉ trong trang học sinh (đỏ son, vàng, xanh tre trên nền giấy dó); nút / thẻ khối dày
  assert.match(design, /export const STUDENT_PALETTE: Palette = \{\r?\n {2}\.\.\.PALETTES\.light,/);
  for (const name of ['GameButton', 'BlockCard', 'IconBadge', 'AdventureHero', 'LearnerStats', 'RookieGuide']) assert.match(design, new RegExp(`export (function|const) ${name}\\b`), name);
  // nhân vật chibi, hoa văn trống đồng, cảnh làng / đình / sông núi, phông sân khấu: SVG tự vẽ, không tải ảnh ngoài, không dùng tên / hình sản phẩm khác
  for (const name of ['chibiG', 'Chibi', 'DrumSun', 'VnScene', 'StageBackdrop']) assert.match(art, new RegExp(`export (function|const) ${name}\\b`), name);
  for (const kind of ['nong-nam', 'nong-nu', 'thu-sinh', 'thieu-nu', 'quan', 'phu-nhan', 'tuong']) assert.ok(art.includes(`'${kind}'`), kind);
  assert.doesNotMatch(design, /require\(|uri:|https?:\/\//);
  for (const f of [design, art, shell, code(home), hall]) assert.doesNotMatch(code(f), /duolingo/i);
  // điện thoại: các mục chính ở hàng thứ hai của thanh đầu trang, bốn mục học tập ở thanh dưới đáy (04/12/2026: không cần nút "Thêm")
  for (const id of ['student-primary-nav', 'student-bottom-tabs']) assert.ok(shell.includes(`testID="${id}"`), id);
  assert.doesNotMatch(shell, /student-nav-more/);
  // lộ trình: nút chặng theo trạng thái máy chủ, hòm báu giữa các chặng, nhân vật dẫn đường ở chặng đang chờ; bấm chặng mở bảng chặng ngay trên trang chủ; đã bỏ nút và chế độ "Xem bản đồ" ở cả 3 phần
  for (const id of ['duo-path', 'suu-nhi']) assert.ok(home.includes(`testID="${id}"`), id);
  assert.match(home, /testID=\{`path-node-\$\{st\.code\}`\}/);
  assert.match(home, /testID=\{`path-chest-\$\{box\.key\}`\}/);
  assert.doesNotMatch(home, /setSheet\(/); // 12/12/2026: bảng chặng mở theo đường dẫn (?c=&s=), xem khối kiểm tra trang bản đồ ở trên
  assert.doesNotMatch(home, /Xem bản đồ|const toMap =|Bản đồ gốc/);
  // Chiến dịch (trong lớp): lộ trình + cột phải (không lặp lại thang danh hiệu vốn đã nằm ở Bảng điều khiển); dòng bản quyền nằm một lần ở chân trang chung (07/12/2026)
  assert.ok(home.includes('{units}{rail}'));
  assert.doesNotMatch(home, /© 2026/);
  assert.ok(shell.includes('© 2026 · Bản quyền thuộc quản lý Đông A'));
  assert.doesNotMatch(home, /<RankLadder /);
  // 30/11/2026: sân khấu Bảng vàng của sảnh học sinh đã xóa cùng sảnh; Bảng vàng sân khấu nằm ở trang chủ website (home-hall.test.cjs)
  assert.doesNotMatch(hall, /<StageBackdrop |<Chibi /);
});

test('Hồ sơ của em, Danh hiệu, Logo cờ hiệu và Huy hiệu tương thích hoàn toàn với Hành trình Đông A 3 phần (không kéo mã Khối 6–9 hay đổi theme xung đột)', () => {
  const app = read('components', 'portal', 'StudentApp.tsx');
  const look = read('components', 'portal', 'SagaLook.tsx');
  const profile = read('components', 'portal', 'StudentProfile.tsx');
  const shop = read('components', 'portal', 'StudentQuestsShop.tsx');
  const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

  assert.ok(read('components', 'portal', 'StudentWorkspace.tsx').includes("{ id: 'ho-so', label: 'Hồ sơ'"));
  assert.ok(app.includes('<StudentProfileScreen '));
  assert.match(look, /export const FlagMark: React\.FC/);
  for (const frameCode of ['go-moc', 'dong-co', 'dong-bo-dau', 'lua-dong-a', 'chuong-duong', 'bach-dang', 'rong-thoi-tran', 'hoa-sen-vang']) assert.ok(look.includes(`'${frameCode}'`), frameCode);
  for (const flagCode of ['sat-that', 'thuyen-chien', 'pha-cuong-dich', 'rong-cuon', 'coc-bach-dang', 'an-dong-a']) assert.ok(look.includes(`'${flagCode}'`), flagCode);
  // 04/12/2026 ("bố cục quá dài dòng"): hồ sơ gọn trong một màn – nhân vật, số liệu, chuỗi ngày học, danh hiệu, huy hiệu; đổi hình và khung nằm trong một bảng mở ra
  for (const id of ['saga-profile', 'profile-hero', 'profile-avatar', 'profile-level', 'profile-look-open', 'profile-stats', 'profile-streak', 'profile-ranks', 'profile-badges', 'profile-account']) assert.ok(profile.includes(`testID="${id}"`), id);
  assert.ok(profile.split('\n').length < 260, 'trang hồ sơ giữ gọn');
  assert.match(profile, /game\.gameBadges\(t\)/);
  assert.match(profile, /game\.streakCalendar\(t\)/);
  assert.match(profile, /<ProfileLook session=\{session\} onChanged=\{nav\.refresh\} \/>/);
  assert.match(profile, /scholarRank\(home\??\.campaigns\)/);
  assert.match(shop, /<FlagMark /);
  assert.doesNotMatch(code(profile), /Khối 6|Khối 7|Khối 8|Khối 9|ThemeScreen|duolingo|VL[- ]?LEGEND/i);
});

test('Bước 4 Vào trận đánh (05/12/2026): 12 trận đánh ngay trên tranh vẽ, lời thoại ngắn dễ hiểu, chọn kế, câu hỏi sau trận Bạch Đằng, sổ tay và đồng bộ máy chủ', () => {
  const play = read('components', 'portal', 'SagaPlay.tsx');
  const screen = read('components', 'portal', 'TopDownGameScreen.tsx');
  const canvasWeb = read('components', 'portal', 'TopDownCanvas.web.tsx');
  const chapters = read('lib', 'topdown-chapters.ts');
  const engine = read('lib', 'battle-engine.ts');
  const scenes = read('lib', 'battle-scenes.ts');
  const media = read('components', 'portal', 'BattleMedia.ts');
  const home = read('components', 'portal', 'SagaHome.tsx');

  assert.match(play, /<TopDownGameScreen/);
  assert.match(home, /chapterForStageCode\(d\.code, campaignNo\)/);
  // trận phủ kín màn hình: trong lớp không dựng cột mục / thanh mục dưới đáy, kẻo trên điện thoại thanh mục đè lên nút của trận (06/12/2026)
  const app = read('components', 'portal', 'StudentApp.tsx');
  assert.match(app, /const inBattle = route\.tab === 'chien-dich' && route\.s !== null && route\.v === 'tran';/);
  assert.match(app, /const showSubNav = [^;]*&& !inBattle;/);
  // 12 trận, mỗi trận một trang sổ tay; tên người nói lấy từ SPEAKERS
  for (let i = 1; i <= 12; i++) assert.ok(chapters.includes(`id: ${i},`), `Trận ${i}`);
  for (const who of [
    'Rồng Con', 'Vua Trần Thái Tông', 'Lê Tần', 'Trần Thủ Độ', 'Trần Quốc Toản', 'Trần Bình Trọng',
    'Trần Nhật Duật', 'Trần Quang Khải', 'Phạm Ngũ Lão', 'Trần Khánh Dư', 'Yết Kiêu', 'Trần Hưng Đạo',
  ]) assert.ok(chapters.includes(`'${who}'`), who);
  // 06/12/2026 (người dùng: "lời thoại phải thật chính xác, không phải thoại không"): không còn nhân vật hư cấu nói câu đệm;
  // Rồng Con kể bối cảnh, nhân vật lịch sử nói lời sử chép; các chỗ từng sai so với Toàn thư không được quay lại
  assert.doesNotMatch(chapters, /who: 'minh-vu'/);
  assert.doesNotMatch(chapters, /giặc Bụt|Hơn 400|đổ cả thóc xuống biển|còn hơn làm vương|nấp sẵn trong lau sậy/);
  for (const t of ['bắt được quân lương, khí giới', '400 chiếc thuyền', 'Tương truyền Yết Kiêu', 'một đồ đồng', 'giặc Phật', 'Trình Bằng Phi', 'chứ không thèm làm vương đất Bắc']) assert.ok(chapters.includes(t), t);
  assert.match(screen, /const narrator = say\?\.who === 'rong-con';/);
  // 06/12/2026 (người dùng: "đổi lại thành ma nha theo đúng sách Toàn thư chép"): lời Trần Bình Trọng dùng chữ "ma" ở mọi nơi
  for (const f of [['lib', 'topdown-chapters.ts'], ['components', 'home.tsx'], ['constants', 'heroes.ts'], ['constants', 'campaigns.ts'], ['components', 'portal', 'TieuTuong.tsx'], ['components', 'ai', 'AiHubDashboard.tsx']]) {
    assert.doesNotMatch(read(...f), /quỷ nước Nam/i, f.join('/'));
  }
  assert.match(chapters, /Ta thà làm ma nước Nam chứ không thèm làm vương đất Bắc/);
  for (const field of ['Bình Lệ Nguyên', 'Phù Lỗ', 'Đông Bộ Đầu', 'Đà Mạc', 'Hàm Tử', 'Chương Dương', 'Vân Đồn', 'Bạch Đằng']) {
    assert.ok(chapters.includes(field), field);
  }
  for (const fact of ['Phá cường địch, báo hoàng ân', 'Vườn không nhà trống', 'Khoan thư sức dân', 'Phàn Tiếp', 'Chiêu Lăng', 'đục thuyền']) {
    assert.ok(chapters.includes(fact), fact);
  }
  // chữ cho học sinh THCS: không dùng tước hiệu khó hiểu
  assert.doesNotMatch(chapters, /Thượng Quốc Công/);
  for (const mode of ['council-plan', 'thanh-da', 'stealth-sabotage', 'bach-dang-master', 'combat-push']) {
    assert.ok(chapters.includes(`'${mode}'`), mode);
  }
  assert.match(chapters, /epilogue: \{/);
  // tranh vẽ là chiến trường (người dùng gửi ảnh 7–12); luật chơi ở lib/battle-engine.ts, kiểm thử riêng ở battle-engine.test.cjs
  for (const art of ['binh-le-nguyen', 'phu-lo', 'dong-bo-dau', 'binh-than', 'da-mac', 'ham-tu', 'van-kiep', 'van-don', 'quan-cang', 'noi-bang', 'bach-dang']) {
    assert.ok(media.includes(`'${art}': require('@/assets/battle/${art}.webp')`), art);
    assert.ok(exists('assets', 'battle', `${art}.webp`), `Thiếu tranh ${art}`);
  }
  assert.match(scenes, /export const BATTLE_SCENES/);
  assert.match(engine, /export function createBattle/);
  assert.match(canvasWeb, /createBattle\(chapter/);
  // vẽ 60 khung hình mỗi giây; phím mũi tên / WASD, Space, J và chạm vào tranh; nút đánh, nút kỹ năng lớn
  assert.match(canvasWeb, /requestAnimationFrame/);
  assert.match(canvasWeb, /pointerdown/);
  assert.match(canvasWeb, /arrowup/);
  assert.match(canvasWeb, /topdown-skill-btn/);
  assert.match(canvasWeb, /topdown-attack-btn/);
  assert.match(canvasWeb, /Bè lửa của ta/);
  // 06/12/2026 (người dùng: "làm tiếp trận đánh cho đẹp hơn"): chỉ đổi phần vẽ, luật chơi giữ nguyên
  for (const t of ['const plank = ', 'const drawMotes = ', 'vignette();', 'const taskMark = ', 'conic-gradient(', 'MEDAL_GOLD', 'TriangleAlert', 'roundRect chưa có']) assert.ok(canvasWeb.includes(t), t);
  assert.doesNotMatch(canvasWeb, /\.roundRect\(|createConicGradient|\.filter = /);
  assert.match(engine, /cooldownMax: skillMax/);
  for (const t of ['testID="topdown-battle-banner"', 'testID="tactic-banner"', '<PopStars n={outcome.stars}', '<CountUp to={outcome.score}', 'text.slice(0, shown)', '<TypeLine key={sayKey} text={say.text}', 'isReduceMotionEnabled', 'ribbon>']) assert.ok(screen.includes(t), t);
  // Lời thoại, chọn kế, câu hỏi sau trận, bảng chọn 12 trận, sổ tay và đồng bộ máy chủ
  for (const id of ['topdown-game-screen', 'topdown-tactic-modal', 'topdown-epilogue-modal', 'topdown-campaign-map', 'topdown-handbook-modal', 'topdown-rank-pill']) {
    assert.ok(screen.includes(id), id);
  }
  assert.match(screen, /SPEAKERS\[say\.who\]/);
  assert.match(screen, /saga\.topDownProgress\(session\.token\)/);
  assert.match(screen, /saga\.completeTopDown\(session\.token/);
  assert.doesNotMatch(screen, /localStorage|awardXp|addGold/);
});

test('05/12/2026: Thách đấu có ô "Thi cùng lớp" – nhập mã PIN thầy cô chiếu để vào phòng thi đấu trực tiếp; phòng chờ, câu hỏi (nút hình – màu khi thầy cô ẩn câu hỏi), kết quả từng câu, bục vinh quang, xem lại', () => {
  const live = read('components', 'portal', 'SagaLive.tsx');
  const extras = read('components', 'portal', 'SagaExtras.tsx');
  const app = read('components', 'portal', 'StudentApp.tsx');
  const host = read('components', 'admin', 'LiveHost.tsx');
  assert.match(extras, /<LiveJoin session=\{session\} pin=\{pin\}/);
  assert.match(extras, /<LiveRoom session=\{session\} roomId=\{live\.room\}/);
  assert.match(extras, /<LiveReviewScreen session=\{session\} roomId=\{live\.review\}/);
  // máy chủ giữ giờ và chấm điểm: giao diện chỉ dùng API và kênh thời gian thực sẵn có của phòng thi
  for (const call of ['live.lookupPin(', 'live.joinRoom(', 'live.requestEntry(', 'live.openRooms', 'live.myMatches', 'live.myReview(', 'useLiveRoom(session.token, roomId, session.expired)', 'useRemaining(q, skew)', 'liveDeviceId()']) {
    assert.ok(live.includes(call), call);
  }
  // thầy cô ẩn câu hỏi trên máy học sinh thì chỉ còn nút hình – màu; câu điền / sắp xếp / bản đồ dùng phần nhập đáp án chung
  assert.match(live, /qv\.hidden \?/);
  assert.match(live, /<LiveShapeButton /);
  assert.match(live, /<QuestionInput q=\{pq\}/);
  // rời tab khi đang trả lời thì báo thầy cô
  assert.match(live, /visibilitychange/);
  for (const id of ['live-join', 'live-pin-input', 'live-found', 'live-request', 'live-waiting', 'live-lobby', 'live-question', 'live-sent', 'live-result', 'live-final', 'live-review', 'live-kicked']) {
    assert.ok(live.includes(`testID="${id}"`), id);
  }
  // đường dẫn ?pin= mở Thách đấu và điền sẵn mã; mã chỉ dùng một lần, xóa sau khi tra phòng xong
  assert.match(app, /let pendingPin:/);
  assert.match(app, /pin=\{livePin\} onPinUsed=\{\(\) => setLivePin\(null\)\}/);
  assert.match(live, /look\(pin\)\.finally\(\(\) => onPinUsed\?\.\(\)\)/);
  // màn chiếu của giáo viên chỉ đúng mục mới
  assert.match(host, /mục “Thách đấu”, nhập mã PIN/);
  assert.doesNotMatch(live, /awardXp|addGold/);
});

test('Bộ 183 tài nguyên hình ảnh Hào Khí Đông A (+60 ảnh mới từ bộ 120 ảnh & 8 vũ khí, +17 ảnh ngày 07/12/2026, +4 cảnh thời Trần và +4 huy chương trên nền mây ngày 08/12/2026, 9 trang phục thời Trần ngày 14/12/2026) + Trang phục khoác trực tiếp lên nhân vật + Chọn vũ khí Xuất trận', () => {
  const media = read('components', 'portal', 'StudentPackMedia.ts');
  const look = read('components', 'portal', 'SagaLook.tsx');
  const profile = read('components', 'portal', 'StudentProfile.tsx');
  const shop = read('components', 'portal', 'StudentQuestsShop.tsx');
  const kit = read('components', 'portal', 'SagaKit.tsx');
  const learn = read('components', 'portal', 'SagaLearn.tsx');
  const extras = read('components', 'portal', 'SagaExtras.tsx');
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  const classes = read('components', 'portal', 'StudentClasses.tsx');
  const dash = read('components', 'portal', 'StudentDashboard.tsx');
  const rail = read('components', 'portal', 'SagaRail.tsx');
  const app = read('components', 'portal', 'StudentApp.tsx');
  const tdScreen = read('components', 'portal', 'TopDownGameScreen.tsx');
  const tdCanvas = read('components', 'portal', 'TopDownCanvas.web.tsx');

  const requires = [...media.matchAll(/require\('@\/assets\/(student-pack\/[^']+)'\)/g)].map((m) => m[1]);
  // 01/01/2027: bỏ hình Khiên Cơ Hội Thứ Hai, thêm 3 hình của thang trợ giúp (Ngọc Bội Loại Trừ, Nghe Lại Rồng Con, Mốc Neo Sử Liệu)
  // và 3 hình của ba quyền hỏi ý kiến (Hỏi Ý Kiến Quân Sĩ, Hỏi Nhà Thông Thái, Hỏi Rồng Con)
  assert.equal(requires.length, 188, `Cần đủ 188 tài nguyên hình ảnh, hiện có ${requires.length}`);
  assert.ok(!exists('assets', 'student-pack', 'shop', 'luot-thu-lai.png'), 'Đã xóa hình Khiên Cơ Hội Thứ Hai');
  assert.doesNotMatch(media, /'luot-thu-lai'/);
  for (const rel of requires) {
    assert.ok(exists('assets', ...rel.split('/')), `Thiếu tệp ảnh: ${rel}`);
  }
  assert.ok(!exists('assets', 'student-pack', 'show'), 'Đã xóa thư mục show của Chơi cùng nhau');
  for (const code of [
    'ngoc-boi-loai-tru', 'nghe-lai-rong-con', 'moc-neo-su-lieu', 'dong-bang-gio', 'nhan-doi-kn', 'cuon-su-goi-mo', 'bao-ve-chuoi-cau',
    'hoi-y-kien-quan-si', 'hoi-nha-thong-thai', 'hoi-rong-con',
    'truong-thuong', 'dai-dao', 'song-chuy', 'hoa-tien', 'long-tuyen-kiem',
    'thong-thao-dia-danh', 'xau-chuoi-su-kien', 'tinh-thong-ba-cuoc-khang-chien',
    'su-gia-thang-long', 'bo-lao-dien-hong', 'hoa-tieu-van-don', 'tho-thuyen-bach-dang', 'nguoi-chep-su', 'dan-cong-tai-luong', 'nguoi-giu-trong',
    'ban-do-song', 'but-long-va-nghien-muc', 'den-dau-hoc-dem', 'the-tre-on-tap', 'trong-lenh', 'tui-luong-hanh-quan',
    'truc-dong', 'trong-hoi-dien-hong', 'hoang-thanh-thang-long', 'but-nghien-dai-viet',
    'hac-trang-bach-hac', 'trong-dien-hong', 'qua-cam-hoai-van', 'sen-vang-dai-viet',
    'hoc-tro-dong-a', 'tieng-trong-dien-hong', 'canh-buom-chuong-duong', 'tinh-anh-dong-a',
  ]) {
    assert.ok(media.includes(`'${code}'`), code);
  }
  for (const navCode of [
    'chien-dich', 'nhiem-vu', 'cua-hang', 'bo-the', 'tin-nhan',
    'trang-chu', 'bang-dieu-khien', 'khoa-hoc', 'hoi', 'ho-so', 'tro-giup',
  ]) {
    assert.ok(media.includes(`nav/${navCode}.png`), navCode);
  }
  for (const statCode of ['streak', 'gold', 'xp', 'flag', 'zap', 'star', 'target', 'swords']) {
    assert.ok(media.includes(`stats/${statCode}.png`), statCode);
  }
  assert.match(dash, /testID="dashboard-dragon-streak"/);
  assert.match(dash, /testID="dragon-energy-bar"/);
  assert.match(dash, /<ChestOpening/);
  assert.match(dash, /autoStart/);
  assert.match(dash, /outfit=\{home\.equipment\?\.outfit\}/);
  assert.match(app, /outfit=\{equippedOutfit\}/);
  assert.match(profile, /outfit=\{home\.equipment\?\.outfit\}/);
  assert.match(rail, /outfit=\{home\.equipment\?\.outfit\}/);
  assert.match(look, /export const WEARABLE_OUTFIT_CODES/);
  assert.match(look, /testID=\{`avatar-worn-outfit-\$\{outfitCode\}`\}/);
  assert.match(tdScreen, /testID="battle-weapon-picker"/);
  assert.match(tdScreen, /testID="topdown-weapon-btn"/);
  assert.match(tdScreen, /weaponCode=\{weaponCode\}/);
  assert.match(read('lib', 'battle-engine.ts'), /export const BATTLE_WEAPONS/);
  assert.match(tdCanvas, /weapon: live\.current\.weaponCode/);
  for (const id of ['quests-list', 'quests-month', 'week-board', 'quests-streak', 'gift-claim', 'quests-daily-goal']) assert.ok(shop.includes(`testID="${id}"`), id);
  assert.match(shop, /testID="shop-all-avatars"/);
  assert.doesNotMatch(shop, /mẫu\)|mẫu có sẵn/);
  assert.doesNotMatch(shop, /Chơi cùng nhau|Chung cả lớp|quests-class-section|quests-scope-filter|ClassCoopShow|classMissions/);
  assert.ok(!exists('components', 'portal', 'ClassCoopShow.tsx'), 'Đã xóa hoàn toàn ClassCoopShow.tsx');
  assert.match(rail, /QUEST_3D_ICON\[q\.metric\]/);
  assert.match(rail, /AVATAR_ART\['rong-con-vua'\]/);
  // 06/12/2026: gam cảnh Hoàng thành (trang chủ và trang học sinh cùng một bảng màu); 07/12/2026: nền là các tầng mây (CloudSky)
  assert.match(ws, /<SkyStage level=\{sky\.level\}/);
  assert.match(ws, /SKY_COURT as K/);
  assert.match(ws, /NAV_3D_ICON\[id\]/);
  assert.match(ws, /PRIMARY_3D_ICON\[id\]/);
  assert.match(read('components', 'portal', 'CloudSky.tsx'), /'student-page-bg'/);
  assert.doesNotMatch(classes, /WORKSPACE_BG/);
  // 07/12/2026: laptop 1366 và 1536 px dùng mục gọn hơn để thanh đầu vẫn một hàng; hẹp nữa thì hàng mục riêng, chia đều.
  // 13/12/2026: 8 mục (thêm Tin nhắn) – mục gọn ở mọi màn máy tính dưới 1680 px, khoảng cách giữa các mục và lề trong nhỏ lại
  assert.match(ws, /const tight = !phone && width < 1680;/);
  assert.match(ws, /const navGap = tight \? 4 : NAV_GAP;/);
  assert.match(ws, /gap: phone \? 5 : tight \? 4 : 7,/);
  assert.match(ws, /const inline = !phone && \(fit\.need > 0 && fit\.row > 0 \? fit\.need <= room : width >= 1340\);/);
  assert.match(ws, /justifyContent: phone \? 'flex-start' : 'space-evenly'/);
  // chip vàng / cấp / đóng băng của Cửa hàng xuống dòng trong bề ngang màn hình (không bị cắt trên điện thoại)
  assert.match(shop, /flexWrap: 'wrap', flexShrink: 1, maxWidth: '100%' \}\} testID="shop-header-stats"/);
  assert.match(look, /AVATAR_ART\[code\]/);
  assert.match(look, /FRAME_ART\[frame\.code\]/);
  assert.match(look, /FLAG_ART\[flag\.code\]/);
  assert.match(look, /TITLE_ART\[title\.code\]/);
  assert.match(look, /INITIALS_VD_ART/);
  assert.match(look, /export const AvatarEquipmentStage: React\.FC/);
  assert.match(look, /export const EquippedGearRow: React\.FC/);
  assert.match(profile, /BADGE_ART\[badge\.code\]/);
  assert.match(dash, /<EquippedGearRow /);
  assert.match(kit, /BADGE_ART\[code\]/);
  assert.match(shop, /SHOP_ITEM_ART\[item\.code\]/);
  assert.match(shop, /SHOP_ITEM_ART\[confirm\.code\]/);
  assert.match(shop, /<AvatarEquipmentStage/);
  assert.match(shop, /testID="shop-all-titles"/);
  assert.match(shop, /saga\.buyCosmetic\(/);
  assert.match(shop, /saga\.buyBooster\(/);
  assert.match(shop, /saga\.activateBooster\(/);
  assert.match(learn, /const StudyAidBar: React\.FC/);
  // đồng bộ bản đồ minh họa ở menu Học (HALL_ART.map1/2/3) cho câu hỏi bản đồ, QuizPlayer và Trang chủ
  const pubHome = read('components', 'home.tsx');
  const quizPlayer = read('components', 'portal', 'QuizPlayer.tsx');
  assert.match(kit, /HALL_ART\.map1/);
  assert.match(kit, /HALL_ART\.map2/);
  assert.match(kit, /HALL_ART\.map3/);
  assert.match(kit, /export const mapSpotPos/);
  assert.doesNotMatch(kit, /ban-do-khang-chien-[123]\.webp/);
  assert.doesNotMatch(pubHome, /ban-do-khang-chien-[123]\.webp/);
  // 06/12/2026: khối Ba lần kháng chiến của trang chủ dùng chung ba tranh bản đồ của lộ trình học sinh (có ghim chặng, STAGE_SPOT)
  assert.match(pubHome, /HALL_ART\.map1/);
  assert.match(learn, /mapSpotPos\(/);
  // bước 2 không còn nhặt thẻ trên bản đồ (30/11/2026) và không còn thẻ lật tự bấm "Đã nhớ" (03/12/2026, xem bài "Khắc ấn Binh thư")
  assert.doesNotMatch(learn, /FlipCard|flash-remember/);
  assert.match(quizPlayer, /DongAInteractiveMap/);
  // 14/12/2026 (người dùng: "2 cái đó bỏ rồi thì bỏ luôn trên website"): trò "Khắc ấn Binh thư" / "Bắt lỗi Rồng Con" gỡ cả API –
  // không còn collectLore, thẻ đọc lại ở trang kết quả không kèm câu điền / câu kể lại, trang kết quả không còn ấn vàng / ấn son
  const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(noComments(read('lib', 'saga-api.ts')), /collectLore|\/lore\//);
  assert.doesNotMatch(noComments(read('types', 'saga.ts')), /LoreCollect|CardSealMark|slip\?:|seals\?:|gold: number; red: number/);
  assert.ok(!exists('components', 'portal', 'SagaSeal.tsx'));
});

test('14/12/2026: bảng "Chuẩn bị vào trận" – chọn vũ khí và trang phục thời Trần ngay trước trận, bày kế không bắt buộc, vị tướng trong trận mặc đúng bộ đã chọn', () => {
  const screen = read('components', 'portal', 'TopDownGameScreen.tsx');
  const canvas = read('components', 'portal', 'TopDownCanvas.web.tsx');
  const media = read('components', 'portal', 'StudentPackMedia.ts');
  const battleMedia = read('components', 'portal', 'BattleMedia.ts');
  const look = read('components', 'portal', 'SagaLook.tsx');
  const costumes = read('lib', 'tran-costumes.ts');
  const migration = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'migrations', '110_trang_phuc_thoi_tran.sql'), 'utf8');
  // người dùng: "vũ khí chỉ chọn thôi, không cần trả lời câu hỏi rồi mới cho chạy": nút Vào trận không chờ chọn kế
  assert.match(screen, /<Btn title="Vào trận" icon=\{Swords\} size="lg" full=\{swipe\} onPress=\{launch\} testID="tactic-launch-battle" \/>/);
  assert.doesNotMatch(screen, /disabled=\{!picked\}/);
  // 01/01/2027 ("bỏ câu hỏi trắc nghiệm đi, chỉ để chọn vũ khí … có thể mua ở đây luôn và hiện vàng … mục ở cửa hàng đó bỏ luôn"):
  // không còn Bày kế, không còn nút / lời nhắc Cửa hàng; số vàng ở đầu bảng, món chưa có bấm vào là hỏi mua ngay
  assert.doesNotMatch(screen, /Bày kế|battle-tactic|tactic-opt|tacticBuff|tactic_ok|chapter\.tactic/);
  assert.doesNotMatch(screen, /mua ở Cửa hàng|ready-go-shop|weapon-modal-go-shop|nav\.go\('cua-hang'\)/);
  assert.doesNotMatch(read('lib', 'topdown-chapters.ts'), /\btactic: \{/);
  assert.doesNotMatch(read('lib', 'battle-engine.ts'), /opt\.buff|tacticBuff/);
  assert.match(screen, /<ReadySheet id="topdown-tactic-modal" title="Chuẩn bị vào trận" max=\{readyMax\} aside=\{goldPill\}/);
  assert.match(screen, /const res = await game\.buyItem\(session\.token, it\.id\);/);
  // món chưa có: đủ cấp thì hỏi mua ngay tại bảng, chưa đủ cấp thì báo cấp cần đạt (vũ khí và trang phục như nhau)
  assert.match(screen, /if \(!w\.owned\) \{ if \(w\.locked\) toast\(`\$\{w\.name\}: em đạt cấp \$\{w\.min_level\} thì mua được/);
  assert.match(screen, /else setBuy\(w\); return; \}/);
  assert.match(screen, /if \(!o\.owned\) \{ if \(o\.locked\) toast\(/);
  assert.match(screen, /else setBuy\(o\); return; \}/);
  assert.match(screen, /disabled=\{short > 0 \|\| gold === null\}/);
  for (const id of ['ready-gold', 'ready-buy', 'ready-buy-price', 'ready-buy-short', 'ready-buy-confirm', 'ready-buy-cancel']) assert.ok(screen.includes(`testID="${id}"`), id);
  // mọi vũ khí luôn hiện (món chưa có khóa kèm giá), cùng trang phục thời Trần; 02/01/2027 bỏ ô ghi chú ba chi tiết đánh số của bộ đang xem
  for (const id of ['battle-weapon-picker', 'battle-weapon-list', 'battle-outfit-picker', 'battle-outfit-list', 'battle-loadout', 'tactic-banner']) {
    assert.ok(screen.includes(`testID="${id}"`), id);
  }
  assert.ok(!screen.includes('battle-outfit-info'));
  assert.doesNotMatch(screen, /lookCode|lookInfo|\.details\.map|\.basis\b/);
  // 02/01/2027: nút trên thanh trận mở đúng bảng như lúc chuẩn bị (vũ khí và trang phục đang chọn có dấu tích), có nút Đóng và Đánh tiếp
  assert.match(screen, /<ReadySheet id="topdown-weapon-modal" title="Vũ khí và trang phục" max=\{readyMax\} aside=\{goldPill\} onClose=\{\(\) => setOpen\(null\)\}/);
  assert.equal(screen.split('{gearPicker}').length - 1, 2);
  assert.equal(screen.split('{loadout}').length - 1, 2);
  assert.match(screen, /testID="topdown-weapon-done"/);
  assert.match(screen, /testID=\{`\$\{id\}-close`\}/);
  assert.match(screen, /<BarBtn icon=\{Swords\} label="Vũ khí và trang phục" onPress=\{openWeapon\} testID="topdown-weapon-btn" \/>/);
  assert.doesNotMatch(screen, /weaponList|hud-weapon/);
  assert.match(screen, /testID=\{`battle-weapon-\$\{w\.code\}`\}/);
  assert.match(screen, /testID=\{`battle-outfit-\$\{o\.code\}`\}/);
  assert.match(screen, /game\.setAppearance\(session\.token, \{ outfit_id: o\.id \}\)/);
  assert.match(screen, /game\.setAppearance\(session\.token, \{ weapon_id: w\.id \}\)/);
  // nút Vào trận nằm ở chân bảng, phần chọn cuộn riêng (không phải cuộn mới thấy nút)
  assert.match(screen, /const ReadySheet: React\.FC/);
  assert.match(screen, /<ScrollView style=\{\{ flexShrink: 1 \}\}/);
  // vị tướng trong trận mặc bộ đã chọn: một tấm 10 ô 225 × 250, ô 0 là hình gốc
  assert.match(screen, /outfitCode=\{outfitCode\}/);
  assert.match(battleMedia, /BATTLE_HERO_LOOKS = require\('@\/assets\/battle\/tuong-trang-phuc\.webp'\)/);
  assert.ok(exists('assets', 'battle', 'tuong-trang-phuc.webp'));
  assert.match(canvas, /heroCell\(live\.current\.outfitCode\)/);
  assert.match(canvas, /loadImage\(BATTLE_HERO_LOOKS\)\.catch\(\(\) => null\)/);
  // 9 bộ trang phục thời Trần: giữ 5 mã cũ (đồ đã mua, đang mặc giữ nguyên), thêm 4 mã mới; ô trong tấm hình không trùng
  const codes = ['ao-dan-binh', 'ao-dan-nu', 'ao-giao-linh', 'giap-da', 'giap-sat', 'chien-bao-do', 'chien-bao-vang', 'quan-phuc-bao-tia', 'thuong-trieu-vua'];
  const cells = new Set();
  for (const code of codes) {
    assert.ok(look.includes(`'${code}'`), `WEARABLE_OUTFIT_CODES thiếu ${code}`);
    assert.ok(media.includes(`'${code}': require('@/assets/student-pack/shop/`), `SHOP_ITEM_ART thiếu ${code}`);
    const m = costumes.match(new RegExp(`'${code}': \\{ who: '[^']+', cell: (\\d+) \\}`));
    assert.ok(m, `TRAN_COSTUMES thiếu ${code}`);
    cells.add(m[1]);
    assert.ok(migration.includes(`'${code}'`), `migration 110 thiếu ${code}`);
  }
  assert.equal(cells.size, codes.length);
  // chỉ học trang phục thời Trần: không đưa đồ của quân giặc hay của nhà sư vào cửa hàng
  assert.doesNotMatch(migration, /Mông Cổ|Nguyên Mông|cà sa/i);
  assert.doesNotMatch(migration, /\b(BEGIN|COMMIT|ROLLBACK)\b/);
  for (const old of ['ao-dan-binh.png', 'giap-da.png', 'giap-sat.png', 'chien-bao-do.png', 'chien-bao-vang.png']) {
    assert.ok(!exists('assets', 'student-pack', 'shop', old), `ảnh cũ ${old} đã thay`);
  }
});

test('vòng chặng (30/11/2026, tên bước đổi 04/12/2026, 09/12/2026; 12/12/2026 còn 4 bước): Rồng Con tự đi tới chặng kế khi bấm một phím, nghe kể chuyện có câu hỏi trong video + xếp diễn biến cuối video + câu 3 gợi ý, học thẻ rồi quiz tổng 15 phút kiểu Moodle, vào trận đánh, xem kết quả chi tiết', () => {
  const home = read('components', 'portal', 'SagaHome.tsx');
  const order = read('components', 'portal', 'SagaOrder.tsx');
  const learn = read('components', 'portal', 'SagaLearn.tsx');
  const steps = read('components', 'portal', 'SagaSteps.tsx');
  const line = read('components', 'portal', 'SagaTimeline.tsx');
  const app = read('components', 'portal', 'StudentApp.tsx');
  const api = read('lib', 'saga-api.ts');
  // bản đồ: nhân vật em điều khiển là Rồng Con (tối 30/11/2026, thay cậu bé Sửu Nhi); chỉ đứng đúng ô chặng mới mở được bảng chặng
  // 01/12/2026 ("đổi thành con rồng"): người kể chuyện ở bước Quân lệnh cũng là Rồng Con (ảnh, tên, nút, cảnh câu cá); lời chào trong câu chuyện đổi ở migration 094
  assert.match(order, /export const RONG_CON_ART: ImageSourcePropType = AVATAR_ART\['rong-con-vui'\];/);
  for (const t of ['>RỒNG CON</Txt>', 'accessibilityLabel="Rồng Con đang câu cá"', '<StoryVideo code={d.code} story={story}']) assert.ok(order.includes(t), t);
  const codeOnly = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const [name, src] of [['SagaOrder', order], ['SagaHome', home], ['SagaLearn', learn]]) assert.doesNotMatch(codeOnly(src), /Sửu Nhi|SUU_NHI|SuuNhi/, name);
  assert.match(home, /const WALKER_ART = AVATAR_ART\['rong-con-vui'\];/);
  assert.match(home, /<Image source=\{WALKER_ART\} style=\{\{ width: kidW, height: kidH \}\} resizeMode="contain" accessibilityLabel="Rồng Con" \/>/);
  // 06/12/2026: Rồng Con đứng ở chặng học tiếp thì chỉ còn một bóng "HỌC TIẾP / BẮT ĐẦU" kèm dòng "Bấm ô chặng để vào"
  assert.match(home, /\{atStage && !moving && atStage\.st\.id !== currentId && kidTipFits\(atStage\) \? \(/);
  assert.match(home, /const kidHere = st\.id === atId && !moving;/);
  assert.match(home, /\{kidHere \? <Txt f="bold" size=\{10\.5\} color=\{S\.muted\} numberOfLines=\{1\}>Bấm ô chặng để vào<\/Txt> : null\}/);
  // 09/12/2026 (người dùng: "nhấn 1 cái là tới luôn ... khi tới là sẽ nằm trên lộ trình"): một phím → / ← tự đi tới chặng kế / chặng trước; tới nơi đứng lên ô chặng, vẽ trên ô
  assert.match(home, /if \(e\.key === 'ArrowRight' \|\| e\.key === 'ArrowDown'\) \{ e\.preventDefault\(\); stepStage\(1\); return; \}/);
  assert.match(home, /if \(e\.key === 'ArrowLeft' \|\| e\.key === 'ArrowUp'\) \{ e\.preventDefault\(\); stepStage\(-1\); return; \}/);
  // 10/12/2026 (người dùng: "Space là hiện bảng thông tin ở đâu khi mình tới đó"): phím cách như Enter – mở bảng chặng nơi Rồng Con đứng, không đi tiếp; đang đi thì tới nơi mới mở
  assert.match(home, /if \(\(e\.key === ' ' \|\| e\.key === 'Enter'\) && !onButton\(e\)\) \{\s*e\.preventDefault\(\);[^}]*openHere\(\);\s*\}/);
  assert.doesNotMatch(home, /stepStage\(1\) && atRef/);
  assert.match(home, /if \(walkRef\.current\) \{ openOnArrive\.current = true; return; \}/);
  assert.match(home, /if \(!openOnArrive\.current\) return;/);
  assert.doesNotMatch(home, /startMove|onPressIn=/); // không còn giữ phím / giữ nút mới đi
  assert.match(home, /const perch = Math\.round\(nodeSize \/ 2\) - 4;/);
  assert.match(home, /zIndex: 9, width: kidW, height: kidH, alignItems: 'center', justifyContent: 'flex-end', transform: \[\{ translateX: kidXY\.x \}, \{ translateY: Animated\.add\(kidXY\.y, hop\) \}\]/);
  assert.match(home, /testID="path-current-tip" style=\{\{ position: 'absolute', bottom: kidHere \? Math\.round\(nodeSize \/ 2 \+ kidH \+ liftAt\(it\.y\) - 4\) : nodeSize \+ 22,/);
  // 10/12/2026 (người dùng: "đang nằm ngoài nè quá xấu"): Rồng Con luôn đứng giữa ô chặng, không đứng cạnh ô; ô sát dải tên phần vẽ sẵn của bản đồ (Bình Lệ Nguyên, Bình Than)
  // thì nhấc thấp hơn, thấp nhất là đứng thẳng trên vạch, để không che chữ "KHÁNG CHIẾN LẦN …"; bản đồ hẹp thì Rồng Con nhỏ theo bản đồ
  assert.match(home, /const BANNER_BOTTOM: Record<number, number> = \{ 1: 0\.095, 2: 0\.065, 3: 0\.09 \};/);
  assert.match(home, /const safeTop = Math\.round\(\(BANNER_BOTTOM\[no\] \?\? 0\.1\) \* mapH\) \+ 2;/);
  assert.doesNotMatch(home, /besideAt|kidOn\b/);
  assert.match(home, /const kidH = Math\.round\(Math\.min\(chibiH \* 0\.66, Math\.max\(50, mapW \* 0\.15\)\)\), kidW = kidH;/);
  // đứng trên vạch mà đầu vẫn chạm dải tên phần thì đứng thấp hơn vạch, tối đa một phần tư ô (chân vẫn trên ô)
  assert.match(home, /const liftAt = useCallback\(\(y: number\): number => Math\.max\(-Math\.round\(nodeSize \/ 4\), Math\.min\(perch, Math\.round\(y - kidH \+ 10 \+ kidPad - safeTop\)\)\)/);
  assert.match(home, /const to = up \? -\(at \? liftAt\(at\.y\) : perch\) : 0;/);
  assert.match(home, /const ranksHere = useMemo\(\(\) => RANK_ON_MAP\.filter\(\(r\) => r\.part === no\), \[no\]\);/);
  assert.match(home, /zIndex: tipBelow \? 8 : current \|\| picked \? 7 : 5 \}\}>/);
  assert.match(home, /const kidTipFits = \(it: PathStage\): boolean => tipClear\(it, 152, it\.y - \(kidH - 10 \+ liftAt\(it\.y\) \+ 34\), it\.y - \(kidH - 10 \+ liftAt\(it\.y\) \+ 34\) \+ 27\);/);
  // 10/12/2026 (người dùng: "nó bị quay lại khi xong chặng"): xong chặng (chặng học tiếp đổi) thì Rồng Con tự đi từ chỗ cũ tới chặng học tiếp, không đứng lại ở chặng vừa xong
  assert.match(home, /const SUU_POS: Record<number, \{ at: number; cur: number \| null \}> = \{\};/);
  assert.match(home, /if \(saved && saved\.cur !== currentId\) \{ go\(homeS\); return; \}/);
  assert.match(home, /\} else if \(before !== undefined && before !== currentId\) \{\s*if \(!walkRef\.current\) \{ go\(homeS\); return; \}/);
  // 09/12/2026 tối (sửa trên điện thoại): chạm vào bóng "HỌC TIẾP" / "BẤM Ô CHẶNG ĐỂ VÀO" cũng như chạm ô chặng; phần trống quanh bóng không chặn bản đồ
  assert.match(home, /<View pointerEvents="box-none" testID="path-current-tip"/);
  assert.match(home, /<Pressable onPress=\{\(\) => tapNode\(st\)\} focusable=\{false\} aria-hidden/);
  assert.match(home, /<Pressable onPress=\{\(\) => tapNode\(atStage\.st\)\} focusable=\{false\} aria-hidden/);
  assert.match(home, /<Animated\.View pointerEvents="box-none" testID="suu-nhi"/);
  assert.match(home, /<Animated\.View pointerEvents="none" style=\{\{ transform: \[\{ translateY: bob\.interpolate/); // ảnh Rồng Con không che ô chặng bên dưới
  assert.match(home, /\{TOUCH \? 'Bấm "Chặng sau" là Rồng Con tự đi tới; tới nơi bấm ô chặng để vào' : 'Phím → \/ ←: tới chặng sau \/ chặng trước · Phím cách hoặc Enter: mở chặng Rồng Con đang đứng'\}/);
  // 09/12/2026: chặng sát mép trên (chặng 1 trên điện thoại) thì bóng nhắc lật xuống dưới nhãn chặng, không bị khung bản đồ cắt
  assert.match(home, /\? tipClear\(it, 144, it\.y - \(kidH \+ liftAt\(it\.y\) - 4 \+ 53\), it\.y - \(kidH \+ liftAt\(it\.y\) - 4\)\)\s*: tipClear\(it, 96, it\.y - \(nodeSize \/ 2 \+ 22 \+ 39\), it\.y - \(nodeSize \/ 2 \+ 22\)\)\);/);
  // 10/12/2026: bóng nhắc phía trên còn phải không đè ô chặng, nhãn chặng khác (bóng của Rồng Con ở Tây Kết từng che nhãn "4. Hàm Tử" trên điện thoại)
  assert.match(home, /if \(top < safeTop\) return false;\s*const tip = boxAt\(it\.x - w \/ 2, top, w, bottom - top\);\s*return stages\.every\(\(o\) => o === it \|\| \(!touches\(tip, o\.node\) && !touches\(tip, o\.label\)\)\);/);
  assert.match(home, /\{current && tipUp \? \(/);
  assert.match(home, /const tipBelow = current \? !tipUp : kidHere && !kidTipFits\(it\);/);
  assert.match(home, /\{tipBelow \? \(\s*<Pressable testID=\{current \? 'path-current-tip' : 'suu-tip'\} onPress=\{\(\) => tapNode\(st\)\}/);
  assert.match(home, /if \(st\.id === atId && !moving\) \{ onPick\(st\); return; \}/);
  assert.match(home, /if \(i >= 0\) walkTo\(route\.stageS\[i\] \?\? 0\);/); // bấm một ô đã mở: Rồng Con tự đi tới
  assert.match(home, /onPress=\{\(\) => tapNode\(st\)\}/);
  assert.match(home, /testID=\{`suu-pad-\$\{no\}`\}/);
  assert.match(home, /const maxS = /); // không đi quá chặng cuối đã mở
  // bốn bước (12/12/2026, người dùng: "xếp diễn biến cho nó vô chung video luôn đi nha và xóa mục số 3 đi giờ còn cụ thể là 1,2,3,4") có tên dễ hiểu với học sinh THCS,
  // dùng đúng tên đó ở thanh bước, bảng chặng, tiêu đề từng bước và mục Hướng dẫn
  const names = [...steps.slice(steps.indexOf('export const STAGE_STEPS'), steps.indexOf('\n];', steps.indexOf('export const STAGE_STEPS'))).matchAll(/n: (\d), title: '([^']+)'/g)].map((m) => m[2]);
  assert.deepEqual(names, ['Nghe kể chuyện', 'Học thẻ kiến thức', 'Vào trận đánh', 'Xem kết quả']);
  assert.match(steps, /export const STEP_OF_VIEW: Record<SagaStep, StageStepNo> = \{ lenh: 1, hoc: 2, luyen: 2, 'dien-bien': 1, tran: 3, 'tong-ket': 4 \};/);
  assert.match(home, /next === 'order' \? \{ title: 'Bước 1: Nghe kể chuyện', v: 'lenh' \}/);
  assert.match(home, /next === 'practice' \? \{ title: 'Bước 2: Làm bài quiz tổng', v: 'luyen' \}/);
  assert.match(home, /next === 'battle' \? \{ title: 'Bước 3: Vào trận đánh', v: 'tran' \}/);
  assert.doesNotMatch(home, /next === 'timeline'|v: 'dien-bien'/);
  // bảng chặng (12/12/2026, người dùng: "ghi nằm trọng tâm sẽ học được gì"): phần chính là mục tiêu kèm thẻ kiến thức của mục tiêu đó
  for (const id of ['stage-focus', 'stage-summary', 'order-steps', 'order-rewards']) assert.ok(home.includes(`testID="${id}"`), id);
  assert.match(home, /Trọng tâm: em sẽ học được gì/);
  assert.match(home, /cards: focus\.filter\(\(f\) => f\.objective === o\.id/);
  const oldStep = /Quân lệnh|Hội đồng quân sự|Xuất trận|Sử quan tổng kết|thẻ Binh thư/i;
  for (const f of walk(path.join('components', 'portal')).filter((x) => !x.includes('RolePlay'))) assert.doesNotMatch(codeOnly(read(f)).replace(/const BATTLE_TITLE = .*/, ''), oldStep, f);
  const m107 = fs.readFileSync(path.join(root, '..', 'database', 'migrations', '107_cau_hoi_video_quiz_tong_xep_dien_bien.sql'), 'utf8');
  assert.match(m107, /Mỗi chặng có 5 bước: Nghe kể chuyện, Học thẻ kiến thức và làm quiz tổng, Xếp diễn biến, Vào trận đánh, Xem kết quả\./);
  const m108 = fs.readFileSync(path.join(root, '..', 'database', 'migrations', '108_bon_buoc_chang_huong_dan_hoc_sinh.sql'), 'utf8');
  assert.match(m108, /Mỗi chặng có 4 bước: 1\. Nghe kể chuyện \(trong video có câu hỏi, cuối video xếp diễn biến\), 2\. Học thẻ kiến thức và làm quiz tổng, 3\. Vào trận đánh, 4\. Xem kết quả\./);
  assert.match(read('constants', 'faq.ts'), /'Mỗi chặng có bốn bước:'/);
  // thanh chặng gọn kiểu Moodle (12/12/2026, người dùng: "chưa có được gọn cho lắm"): đường dẫn Bản đồ › Chặng › Bước, tên bước, 4 ô bước; cuối trang Bước trước / Bước sau
  for (const [f, n] of [['SagaOrder.tsx', 1], ['SagaLearn.tsx', 2], ['SagaPlay.tsx', 3], ['SagaLearn.tsx', 4]]) {
    const src = read('components', 'portal', f);
    assert.match(src, new RegExp(`<StageBar session=\\{session\\} nav=\\{nav\\} stageId=\\{stageId\\} campaignNo=\\{campaignNo\\} at=\\{${n}\\}`), `${f} bước ${n}`);
    assert.match(src, new RegExp(`<StepNav session=\\{session\\} nav=\\{nav\\} stageId=\\{stageId\\} campaignNo=\\{campaignNo\\} at=\\{${n}\\}`), `${f} bước ${n}`);
  }
  assert.doesNotMatch(steps, /export const StageSteps\b/);
  assert.ok(!line.includes('<StageBar') && !line.includes('StageSteps'), 'Xếp diễn biến nằm trong bước 1, không có thanh bước riêng');
  for (const id of ['stage-bar', 'stage-bar-map', 'saga-back', 'stage-steps', 'step-nav', 'steps-locked-hint']) assert.ok(steps.includes(`testID="${id}"`), id);
  assert.match(steps, /const nextOpen = next !== null && open\(looks\[next\.n - 1\]\);/);
  // react-native-web bỏ qua hitSlop: ô bước và đường dẫn tự cao 44 px
  assert.match(steps, /flex: 1, minHeight: 44, flexDirection: narrow \? 'column' : 'row', alignItems: 'center', justifyContent: 'center',/);
  assert.match(steps, /flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 44, marginVertical: -12,/);
  assert.match(learn, /testID=\{`spot-\$\{p\.letter\}`\}\s*style=\{\{ position: 'absolute', left: `\$\{pos\.x \* 100\}%`, top: `\$\{pos\.y \* 100\}%`, marginLeft: -22, marginTop: -22, width: 44, height: 44,/);
  // 12/12/2026 (người dùng: "trong trận đánh quá trời chỗ quay lại"): trận chỉ còn một nút quay lại – về bản đồ; "Bước 3/4" là chữ trong ô tên trận, không bấm được
  const topdown = read('components', 'portal', 'TopDownGameScreen.tsx');
  assert.match(topdown, /<Txt f="bold" size=\{14\.5\} color="#fff6df" numberOfLines=\{1\} accessibilityLabel=\{`Bước 3 trên 4, Vào trận đánh: \$\{chapter\.shortTitle\}`\} testID="topdown-step">Bước 3\/4 · \{chapter\.shortTitle\}<\/Txt>/);
  assert.match(topdown, /<Txt f="semibold" size=\{12\} color="#ffe9b0" numberOfLines=\{1\}>Bước 3\/4<\/Txt>/); // màn hẹp: hai dòng, tên trận không bị cắt
  assert.equal((topdown.match(/testID="topdown-step"/g) || []).length, 2);
  assert.match(topdown, /<BarBtn icon=\{ChevronLeft\} label="Về bản đồ Hành trình" text=\{compact \? undefined : 'Bản đồ'\} onPress=\{onExit\} testID="topdown-exit" \/>/);
  assert.equal((topdown.match(/icon=\{ChevronLeft\}/g) || []).length, 1, 'một nút quay lại');
  assert.doesNotMatch(topdown, /onPrevStep|'Về chặng'|"Về chặng"/);
  const play = read('components', 'portal', 'SagaPlay.tsx');
  assert.match(play, /const backToMap = useCallback\(\(\) => nav\.back\('chien-dich', \{ c: campaignNo, s: null, v: null \}\), \[campaignNo, nav\]\);/);
  assert.match(play, /onExit=\{backToMap\}/);
  assert.doesNotMatch(play, /onPrevStep|backToStage/);
  // nghe kể chuyện: video / bản đọc có câu hỏi, xem xong có sao, rồi nhận lệnh và câu cá; kết quả lượt câu do máy chủ chọn
  assert.match(app, /\(route\.v === 'lenh' \|\| route\.v === 'dien-bien'\) \? <QuanLenhScreen /);
  for (const id of ['order-hello', 'order-story', 'order-star', 'order-from-star', 'order-accept', 'order-fish', 'fish-cast', 'fish-pull', 'order-bag', 'order-to-lesson']) assert.ok(order.includes(`testID="${id}"`), id);
  assert.match(order, /saga\.fish\(session\.token, stageId,/);
  assert.match(order, /saga\.storyCheck\(session\.token, stageId, check\.id, choice\)/);
  assert.match(order, /saga\.storyDone\(session\.token, stageId, mode\)/);
  // điện thoại: sang trang đọc mới thì cuộn lên đầu trang; câu hỏi / lời giải vừa hiện thì cuộn cho thấy trọn; màn cảm ứng không nhắc phím
  assert.match(order, /const t = setTimeout\(\(\) => reveal\(readEnd \? 'order-read-end' : 'order-story', 'top', still\), 60\);/);
  assert.match(order, /\}, \[phase, page, readEnd, still\]\);/);
  assert.match(order, /\{TOUCH \? null : <Txt size=\{12\} color=\{S\.muted\}>Phím Enter hoặc phím cách: thả câu và giật cần\.<\/Txt>\}/);
  const video = read('components', 'portal', 'SagaStoryVideo.tsx');
  assert.match(video, /reveal\(`story-check-\$\{check\.id\}`, 'near', still\)/);
  // câu hỏi hiện ngay trong khung video (12/12/2026): video vừa dừng ở câu hỏi thì cuộn cho thấy trọn khung; cuối video cuộn tới trò xếp diễn biến / bảng điểm
  assert.match(video, /const tm = setTimeout\(\(\) => reveal\('story-video', 'top', still\), 60\);/);
  assert.match(video, /reveal\(phase === 'timeline' \? 'tl-board' : phase === 'relearn' \? 'story-relearn' : 'story-summary', 'top', still\)/);
  assert.match(video, /style=\{\{ flex: c\.ms, height: 44, justifyContent: 'center' \}\}/);
  const kit = read('components', 'portal', 'SagaKit.tsx');
  assert.match(kit, /export const TOUCH = Platform\.OS !== 'web' \|\| \(typeof matchMedia === 'function' && matchMedia\('\(pointer: coarse\)'\)\.matches\);/);
  assert.match(kit, /export function reveal\(testID: string, how: 'top' \| 'near' \| 'start' = 'near', still = false\): boolean \{/);
  assert.match(api, /export const fish = \(token: string, id: number, fresh = false\) => apiRequest<FishResult>\(`\/api\/saga\/stages\/\$\{id\}\/fish`/);
  // 12/12/2026 lần 3: bước 2 không còn trò học thẻ riêng – quiz tổng có câu điền của từng thẻ; một đồng hồ 15 phút (máy chủ giữ giờ), hết giờ báo máy chủ;
  // 01/01/2027: đồ câu cá vào thẳng Kho đồ (không còn túi riêng của chặng) – thanh Trợ giúp chỉ đếm Kho đồ; ba quyền hỏi ý kiến có hộp riêng
  assert.match(app, /route\.v === 'luyen'\) \? <QuizScreen /);
  assert.ok(learn.includes('testID="quiz-clock"'));
  assert.match(learn, /void enqueue\(\(\) => doAct\(\{ type: 'timeout' \}\)\)/);
  assert.match(learn, /<StudyAidBar item=\{x\} boosters=\{boosters\.data\} disabled=\{busy\} stageCode=\{detail\.data\?\.code \?\? null\}/);
  assert.doesNotMatch(learn, /fromBag|TÚI|run\.bag/);
  for (const id of ['study-ask-row', 'study-poll-box', 'study-sages-box', 'study-buddy-box']) assert.ok(learn.includes(`testID="${id}"`), id);
  // màn câu cá: món câu được hiện số em đang có trong Kho đồ; mỗi chặng câu một lượt mỗi ngày (nút câu lượt mới chỉ khi máy chủ cho)
  assert.ok(order.includes('testID="fish-catch-qty"'));
  assert.match(order, /const canAgain = againNow \?\? ql\?\.again \?\? false;/);
  assert.match(order, /if \(runDone && !canAgain\) \{ setPhase\('bag'\); return; \}/);
  assert.match(order, /\{canAgain \? \(\n\s+<GameButton title="Câu lượt mới"[^\n]+testID="order-again" \/>\n\s+\) : \(\n\s+<Txt size=\{13\} color=\{S\.muted\} center testID="order-again-note">Mỗi chặng câu được một lượt mỗi ngày\./);
  assert.doesNotMatch(order, /Túi gợi ý|túi riêng của chặng,|Câu lại túi khác/);
  // 12/12/2026 (người dùng gửi ảnh bài kiểm tra Moodle): trang tổng quan (luật, các lượt đã làm, điểm cao nhất) → làm bài có bảng số câu → tóm tắt → nộp → xem lại;
  // đồng hồ chỉ chạy khi em bấm Bắt đầu; nộp bài hỏi lại trước; câu bỏ trống tính là sai
  for (const id of ['quiz-overview', 'quiz-rules', 'quiz-attempts', 'quiz-best', 'quiz-start', 'quiz-nav', 'quiz-attempt', 'quiz-summary', 'quiz-submit', 'quiz-submit-confirm', 'quiz-submit-ok', 'quiz-review', 'quiz-review-table', 'quiz-grade']) assert.ok(learn.includes(`testID="${id}"`), id);
  assert.match(learn, /type: 'submit'/);
  // 12/12/2026 (người dùng chọn "Cả hai cách trên"): bài chưa tự nộp – luôn qua trang Tóm tắt bài làm (như Moodle) rồi mới nộp; lượt dở mở lại thì giữ câu đã chọn;
  // kết quả là bảng gọn Câu | Trạng thái | Điểm, bấm một câu mới mở em chọn gì, đáp án đúng và lời giải
  assert.match(learn, /setDrafts\(Object\.fromEntries\(v\.items\.filter\(\(x\) => !x\.done && x\.draft\)\.map\(\(x\) => \[x\.id, x\.draft \?\? null\]\)\)\);/);
  assert.match(learn, /onFinish=\{\(\) => setPage\('summary'\)\}/);
  for (const id of ['quiz-summary-actions', 'quiz-back-attempt', 'quiz-summary-table']) assert.ok(learn.includes(`testID="${id}"`), id);
  assert.match(learn, /<View style=\{\{ alignItems: 'center', gap: 12, marginTop: 4 \}\} testID="quiz-summary-actions">/);
  // Btn mặc định bám lề trái (alignSelf: 'flex-start'): hai nút của trang Tóm tắt phải tự canh giữa
  assert.match(learn, /testID="quiz-back-attempt" style=\{\{ alignSelf: 'center' \}\}/);
  assert.match(learn, /testID="quiz-submit" style=\{\{ alignSelf: 'center' \}\}/);
  // react-native-web 0.21 chỉ đưa aria-expanded ra trang web (accessibilityState chỉ còn cho bản điện thoại)
  assert.match(learn, /accessibilityState=\{\{ expanded: opened, disabled \}\} aria-expanded=\{opened\}/);
  // 13/12/2026: trang Xem lại riêng – mọi câu mở sẵn, ô trái "Câu n · Đúng / Sai · Đạt x/1,00" như Moodle
  assert.match(learn, /<Txt size=\{12\.5\} color=\{c\.muc2\}>Đạt \{markOf\(item\)\}\/1,00<\/Txt>/);
  assert.match(learn, /const markOf = \(x: PracticeItem\): string =>/);
  assert.doesNotMatch(learn, /borderColor: look === 'right' \? '#9fd4b2'/);
  assert.match(learn, /\{ code: 'dong-bang-gio', label: '\+1 phút', qty: qtyOf\('dong-bang-gio'\) \}/);
  // nút Trợ giúp chạm được 44 px; bấm "Câu tiếp" ở lời giải cuối trang thì cuộn lên cho thấy đồng hồ và câu mới
  assert.equal((learn.match(/flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44,/g) || []).length, 2);
  assert.match(learn, /const t = setTimeout\(\(\) => reveal\(`quiz-\$\{page\}`, 'top', still\), 60\);/);
  assert.doesNotMatch(learn, /practice-lore|LoreSheet/);
  // xếp diễn biến (12/12/2026 nằm cuối video của bước 1): kéo thả hoặc bấm thẻ rồi bấm ô; máy chủ chấm, ô đúng khóa lại và thắp lửa hiệu; xong thì hiện bảng điểm
  assert.ok(!app.includes('TimelineScreen'));
  assert.match(video, /<TimelineBoard session=\{session\} stageId=\{stageId\} narrow=\{narrow\}/);
  for (const id of ['tl-board', 'tl-line', 'tl-tray', 'tl-check']) assert.ok(line.includes(`testID="${id}"`), id);
  for (const id of ['story-summary', 'story-summary-table', 'story-summary-row-timeline', 'story-summary-total', 'tl-answer', 'story-finish', 'story-replay', 'story-confirm', 'story-confirm-ok', 'story-confirm-cancel']) assert.ok(video.includes(`testID="${id}"`), id);
  assert.match(line, /saga\.act<TimelineSession, TimelineOutcome, TimelineFinished>\(session\.token, run\.session_id, run\.seq, \{ type: 'check', placement: place \}\)/);
  assert.match(line, /PanResponder\.create/);
  // hộp "Kết thúc?" nằm ngay trên nút Kết thúc và chỉ cuộn vừa đủ thấy cả hộp (điện thoại: trước đây hộp rơi xuống mép dưới màn hình)
  assert.match(video, /phase === 'confirm' \? reveal\('story-confirm-box', 'near', still\)/);
  assert.match(video, /justifyContent: 'flex-end', padding: 12 \}\} testID="story-confirm">/);
  // 09/12/2026 (người dùng: "sửa này trên điện thoại"): ngón tay vuốt là cuộn trang, giữ yên HOLD_MS mới kéo thẻ (chặn cuộn từ lúc đó), kéo gần mép thì trang tự cuộn
  assert.match(line, /const HOLD_MS = 220;/);
  assert.match(line, /el\.addEventListener\('touchmove', onMove, \{ passive: false \}\);/);
  assert.match(line, /if \(t\.armed\) \{ if \(e\.cancelable\) e\.preventDefault\(\); return; \}/);
  assert.match(line, /onMoveShouldSetPanResponder: \(_e, g\) => !disabled && \(touch\.current\.on \? touch\.current\.armed : Math\.abs\(g\.dx\) \+ Math\.abs\(g\.dy\) > 6\),/);
  assert.match(line, /onPanResponderTerminationRequest: \(\) => false,/);
  assert.match(line, /onPanResponderGrant: \(_e, g\) => \{ setDragging\(true\); play\('tap'\); startAuto\(g\.moveY \|\| g\.y0\); \},/);
  assert.match(line, /\{TOUCH \? 'Giữ một thẻ rồi kéo vào ô' : 'Kéo từng sự kiện vào một ô'\}/);
  assert.match(api, /export const startTimeline = \(token: string, id: number, restart = false\) => apiRequest<TimelineSession>\(`\/api\/saga\/stages\/\$\{id\}\/timeline`/);
  // xem kết quả (12/12/2026, người dùng: "quá sơ sài, chưa nêu rõ là học được gì yếu gì, tổng điểm tính sao, phần trăm tính sao" – thay luật 04/12/2026 "quá chi tiết rồi"):
  // cách tính từng phần, biểu đồ, mục tiêu đã nắm / cần ôn, điểm mạnh và gợi ý, nhận xét của Tiểu Tướng, so với bài kiểm tra đầu vào ở Trợ lý học tập
  // 13/12/2026: biểu đồ mạng nhện thay biểu đồ thanh, "Em học được gì" là bản đồ đánh giá + điều em đã biết / cần ôn
  for (const id of ['summary-banner', 'summary-score', 'summary-percent-rule', 'summary-chart-parts', 'summary-radar', 'summary-learned', 'assess-map', 'summary-takeaways', 'summary-advice', 'summary-ai', 'summary-compare', 'summary-rewards', 'summary-total-sum']) assert.ok(learn.includes(`testID="${id}"`), id);
  assert.match(learn, /saga\.analysis\(/);
  assert.match(learn, /loadAdaptiveState\(session\.user\.id\)/);
  assert.match(api, /export const analysis = /);
  // thưởng nộp sớm của quiz tổng ghi riêng; mỗi đỉnh của biểu đồ mạng nhện không quá 100%
  assert.match(learn, /const pct = \(a: number, b: number\): number => \(b > 0 \? Math\.max\(0, Math\.min\(100, Math\.round\(\(a \/ b\) \* 100\)\)\) : 0\);/);
  // 13/12/2026 (người dùng: "nhân chia trước rồi mới cộng trừ sau"): phép tính ghi đủ bước, nhân trước rồi mới cộng / trừ
  assert.match(learn, /sub: `\$\{vFirst\} câu đúng ngay × 100 \+ \$\{vLater\} câu đúng sau khi nghe lại × 50 = \$\{num\(vFirst \* 100\)\} \+ \$\{num\(vLater \* 50\)\} = /);
  assert.match(learn, /sub: `\$\{tlN\} sự kiện × 100 − \$\{tlMiss\} lần sai × 20 = \$\{num\(tlN \* 100\)\} − \$\{num\(tlMiss \* 20\)\} = /);
  // băng kết quả sáng (người dùng: "quá tối tăm"): nền trời nhạt / kem, không còn nền đỏ sẫm
  assert.doesNotMatch(learn, /testID="summary-banner" style=\{\{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#8a1b12'/);
  assert.match(learn, /testID=\{`summary-bonus-\$\{x\.key\}`\}>\+\{num\(bonusOf\(x\)\)\} nộp sớm<\/Txt>/);
  // trang xem lại bài quiz: câu nào cũng ghi đáp án đúng (cả câu để trống, chọn địa điểm, xếp thứ tự, ghép cặp)
  assert.match(learn, /<Txt f="bold" size=\{14\} color="#17683a">Thứ tự đúng<\/Txt>/);
  assert.match(learn, /\{!good && want \? <Txt f="semibold" size=\{14\} color="#17683a">Đúng: \{want\}<\/Txt> : null\}/);
  // trang xem lại so câu trả lời em đã nộp (thứ tự em xếp, cặp em ghép) với đáp án – máy chủ gửi kèm `answer`
  const svcR = fs.readFileSync(path.join(root, '..', 'backend', 'src', 'saga', 'saga.service.ts'), 'utf8');
  assert.match(svcR, /\.\.\.\(slot\.done && !slot\.blank && slot\.draft != null \? \{ answer: slot\.draft \} : \{\}\)/);
});

test('12/12/2026 lần 3: bước 2 là bài quiz tổng kiểu Moodle – tối đa 3 lượt lấy điểm cao nhất, mọi câu trên một trang, chọn xong nộp bài mới chấm, xem lại câu sai', () => {
  const learn = read('components', 'portal', 'SagaLearn.tsx');
  const steps = read('components', 'portal', 'SagaSteps.tsx');
  // trang tổng quan như ảnh Moodle (13/12/2026, ảnh 6): nút "Làm lại bài" ở đầu trang, số lượt cho phép, cách tính điểm, bảng các lượt có "Xem lại", điểm cao nhất
  for (const id of ['quiz-allowed', 'quiz-grading', 'quiz-attempts', 'quiz-start', 'quiz-attempt', 'quiz-nav', 'quiz-saving', 'quiz-summary', 'quiz-submit', 'quiz-review', 'quiz-review-table', 'quiz-review-nav', 'quiz-review-done', 'quiz-review-finish', 'quiz-just', 'quiz-best']) assert.ok(learn.includes(`testID="${id}"`), id);
  assert.match(learn, /testID=\{`quiz-attempt-review-\$\{a\.no\}`\}/);
  // 01/01/2027 (người dùng: "mới là khi tổng kết chỉ 1 còn nào làm lại thì lần 2"): nút không ghi trước số lượt sắp làm; số lượt đã làm ghi riêng,
  // số của lượt đang làm chỉ hiện trong khung làm bài và trang tóm tắt trước khi nộp
  assert.match(learn, /'Tiếp tục lượt làm' : attempts\.length \? 'Làm lại bài' : 'Bắt đầu làm bài'/);
  assert.doesNotMatch(learn, /Làm lại bài \(lượt/);
  assert.match(learn, /const attemptNo = attempts\.length \+ 1;/);
  assert.match(learn, /testID="quiz-used">Số lần em đã làm: <Txt f="bold" size=\{15\}>\{used\}\/\{allowed\}<\/Txt>/);
  assert.match(learn, /testID="quiz-attempt-title">Làm bài · Lượt \{attemptNo\}<\/Txt>/);
  assert.match(learn, /testID="quiz-summary-title">Tóm tắt bài làm · Lượt \{attemptNo\}<\/Txt>/);
  assert.match(learn, /setJust\(\{ no: \(detail\.data\?\.quiz\?\.attempts\?\.length \?\? 0\) \+ 1, finished: f \}\)/);
  assert.match(learn, /Cách tính điểm: <Txt f="bold" size=\{15\}>Lấy điểm cao nhất<\/Txt>/);
  // nút làm bài nằm trước bảng các lượt (đầu trang như "Re-attempt quiz")
  const ov = learn.slice(learn.indexOf('const overview = ('), learn.indexOf('// ---- trang làm bài'));
  assert.ok(ov.indexOf(': startBtn}') > 0 && ov.indexOf(': startBtn}') < ov.indexOf('testID="quiz-attempts"'));
  // làm bài: mọi câu trên một trang; chọn câu trả lời chỉ lưu nháp (lệnh save), nộp bài mới chấm (submit); các lệnh gửi nối đuôi nhau
  assert.match(learn, /\{items\.map\(\(x, i\) => \(\s*<QuestionBlock key=\{x\.id\} no=\{i \+ 1\}/);
  assert.match(learn, /doAct\(\{ type: 'save', item_id: itemId, answer \}\)/);
  assert.match(learn, /enqueue\(\(\) => doAct\(\{ type: 'submit' \}\)\)/);
  assert.doesNotMatch(learn.slice(learn.indexOf('export const QuizScreen')), /type: 'answer'/);
  // ghép cặp chọn bằng ô chọn như Moodle
  assert.match(learn, /const DraftPairs: React\.FC<DraftProps>/);
  // 01/01/2027: bỏ Khiên Cơ Hội Thứ Hai (nộp bài mới chấm nên Khiên không dùng được); thang trợ giúp 4 bậc ở mỗi câu
  assert.doesNotMatch(learn, /luot-thu-lai|shield_saved|Khiên/);
  for (const code of ['cuon-su-goi-mo', 'nghe-lai-rong-con', 'ngoc-boi-loai-tru', 'goi-y-50-50', 'moc-neo-su-lieu', 'dong-bang-gio']) {
    assert.match(learn, new RegExp(`code: '${code}'`), `thanh Trợ giúp thiếu ${code}`);
  }
  assert.match(learn, /testID="quiz-aid-tip"/);
  assert.match(learn, /testID="study-replay-box"/);
  // Mốc Neo: sự kiện / cặp được neo đứng yên, không đổi được
  assert.match(learn, /const pin = item\.anchor && 'id' in item\.anchor \? item\.anchor : null;/);
  assert.match(learn, /const pin = item\.anchor && 'left' in item\.anchor \? item\.anchor : null;/);
  assert.match(learn, /if \(pin && \(l === pin\.left \|\| r === pin\.right\)\) return;/);
  // 13/12/2026 (ảnh 4 → ảnh 5): nộp xong về trang tổng quan (không còn khối "Xem lại câu sai" ngay dưới kết quả); "Xem lại" mở trang riêng – mục lịch sử
  // mới có số lượt (`?n=`), bấm quay lại của trình duyệt hay "Kết thúc xem lại" là về trang tổng quan
  assert.doesNotMatch(learn, /quiz-review-filter|setOnlyWrong|'Xem lại câu sai'/);
  assert.match(learn, /if \(res\?\.finished\) afterFinish\(res\.finished\);/);
  assert.match(learn, /const openPast = \(no: number\): void => nav\.go\('chien-dich', \{ c: campaignNo, s: stageId, v: 'luyen', n: no \}, 'push'\);/);
  assert.match(learn, /const endReview = \(\): void => nav\.back\('chien-dich', \{ c: campaignNo, s: stageId, v: 'luyen' \}\);/);
  assert.match(learn, /<QuizReview no=\{reviewNo\} run=\{rv\.run\}/);
  const app = read('components', 'portal', 'StudentApp.tsx');
  assert.match(app, /attemptNo = v === 'luyen' \? idOf\(one\(params\.n\)\) : null;/);
  assert.match(app, /n: target\.n \? String\(target\.n\) : undefined/);
  // bảng Tóm tắt bài làm ba cột (Câu | Câu hỏi | Trạng thái) – không còn khoảng trống lớn
  assert.match(learn, /<Txt f="bold" size=\{13\} style=\{\[cell, \{ flex: 1 \}\]\}>Câu hỏi<\/Txt>/);
  // hết 3 lượt: học lại ở bước 1 (mục lịch sử mới, quay lại được)
  assert.match(learn, /const toStep1 = \(\): void => nav\.go\('chien-dich', \{ c: campaignNo, s: stageId, v: 'lenh' \}, 'push'\);/);
  // bước 2 luôn mở bài quiz
  assert.match(steps, /if \(n === 2\) return 'luyen';/);
  // máy chủ: tối đa 3 lượt, lưu nháp, chấm khi nộp, học lại cho thêm lượt
  const svc = fs.readFileSync(path.join(root, '..', 'backend', 'src', 'saga', 'saga.service.ts'), 'utf8');
  assert.match(svc, /const QUIZ_ATTEMPTS = 3;/);
  assert.match(svc, /if \(action\.type === 'save'\) \{/);
  assert.match(svc, /const g = s\.kind === 'pairs' && isObj\(s\.draft\) && isObj\(s\.draft\.map\) \? gradePairsMap\(item, s, s\.draft\.map as Record<string, string>\) : gradeItem\(item, s, s\.draft\);/);
});

test('13/12/2026: ô thẻ đã bỏ – hết tim thì xem lại video (câu hỏi đúng được 1 tim), thẻ kiến thức đọc lại ngay ở trang kết quả, phép tính quiz có cả thưởng nộp sớm', () => {
  const learn = read('components', 'portal', 'SagaLearn.tsx');
  const order = read('components', 'portal', 'SagaOrder.tsx');
  const svc = fs.readFileSync(path.join(root, '..', 'backend', 'src', 'saga', 'saga.service.ts'), 'utf8');
  // hết tim: chỉ tới video ở Bước 1, không còn "Học lại thẻ"
  assert.match(learn, /Xem lại video ở Bước 1: mỗi câu hỏi em trả lời đúng được 1 tim\./);
  assert.match(learn, /<Btn title="Xem lại video" icon=\{Play\} tone="son" onPress=\{onLearn\} testID="no-hearts-lesson" \/>/);
  assert.doesNotMatch(learn, /Học lại thẻ kiến thức, mỗi thẻ đúng|title="Học lại thẻ"/);
  assert.match(svc, /'Em hết tim rồi\. Xem lại video ở Bước 1: mỗi câu hỏi trả lời đúng được 1 tim\. Hoặc mua "Hồi đầy tim" ở Cửa hàng\.'/);
  // máy chủ hồi tim khi câu hỏi video đúng (lần đầu và khi xem lại); trang bước 1 cập nhật số tim và báo cho em
  assert.equal((svc.match(/await this\.heartBack\(q, user\)/g) || []).length, 2);
  assert.match(order, /if \(r\.hearts\) nav\.patchHud\(\{ hearts: r\.hearts \}\);/);
  assert.match(order, /Đúng rồi! Em được thêm \$\{r\.heart_gain\} tim/);
  // thẻ kiến thức: bấm tên thẻ ở "Em học được gì" để đọc (không gửi em sang "Bộ thẻ" – đó là thẻ nhân vật)
  assert.match(learn, /<CardChip key=\{t\} title=\{t\} strong=\{!good\} onPress=\{\(\) => readCard\(t\)\} \/>/);
  assert.match(learn, /saga\.lesson\(session\.token, stageId\)\.then\(\(v\) => setCards\(v\.cards\)\)/);
  assert.match(learn, /testID="summary-card-reader"/);
  assert.doesNotMatch(learn + svc, /ở mục Bộ thẻ/);
  assert.match(svc, /\(bấm tên thẻ ở mục Em học được gì\) rồi làm lại quiz tổng\./);
  // phép tính quiz: nhân trước, cộng sau, có cả điểm thưởng nộp sớm để khớp dòng tổng
  assert.match(learn, /\.\.\.\(qBonus \? \[\{ say: `\$\{num\(qBonus\)\} điểm thưởng nộp sớm`, value: qBonus \}\] : \[\]\),/);
});

test('01/12/2026: địa danh chỉ giữ tên cũ – không chú thích tỉnh / huyện hiện nay ("(nay thuộc …)", "(Hưng Yên)"…) vì sáp nhập 2025 làm các chú thích này dễ sai', () => {
  const modernNote = /\((?:nay |ngày nay|hiện nay)|\([^()'\n]*(?:Vĩnh Phúc|Hưng Yên|Hải Dương|Hải Phòng|Quảng Ninh|Thái Bình|Nam Định|Ninh Bình|Hà Nội|Lạng Sơn|Phú Thọ|Yên Bái|Thanh Hóa|Thường Tín|Khoái Châu|Móng Cái)[^()'\n]*\)/;
  for (const f of [['constants', 'heroes.ts'], ['lib', 'personalized-roadmap.ts'], ['lib', 'topdown-chapters.ts']]) assert.doesNotMatch(read(...f), modernNote, f.join('/'));
  // tên cũ vẫn còn
  assert.match(read('constants', 'heroes.ts'), /origin: 'Làng Phù Ủng',/);
  // 04/12/2026: Toàn thư ghi Trần Bình Trọng ở bãi Đà Mạc (Mạn Trù), 6 đợt tấn công – không phải "Mạn Trò", "7 ngày đêm"; thuyền ngự nghi binh ra Ngọc Sơn
  assert.doesNotMatch(read('lib', 'topdown-chapters.ts'), /Mạn Trò|7 ngày|Trà Cổ|ghi danh trong Trung Hưng/);
  assert.match(read('lib', 'topdown-chapters.ts'), /place: 'Cửa Hàm Tử',/);
});

test('01/12/2026: Đông Bộ Đầu ghi theo Toàn thư như Tiểu Tướng – 24 tháng Chạp (29/1/1258), không còn "28/1/1258"; Vân Đồn cuối 12/1287 – đầu 1/1288', () => {
  const r = read('lib', 'personalized-roadmap.ts');
  assert.match(r, /'Ngày 29\/1\/1258, quân Trần mở cuộc phản công quyết định tại Đông Bộ Đầu/);
  assert.match(r, /'Cuối tháng 12\/1287 – đầu tháng 1\/1288, Nhân Huệ vương Trần Khánh Dư phục kích tiêu diệt đoàn thuyền lương giặc tại Vân Đồn/);
  assert.doesNotMatch(r, /Tháng 2\/1288, Nhân Huệ vương/);
  const files = [['constants', 'campaigns.ts'], ['constants', 'heroes.ts'], ['lib', 'personalized-roadmap.ts'], ['lib', 'topdown-chapters.ts'], ['components', 'home.tsx'],
    ['components', 'ai', 'AiHubDashboard.tsx'], ['components', 'portal', 'TopDownCanvas.web.tsx']];
  // chỉ còn khoảng "vườn không nhà trống" 18 – 28/1/1258 (trước trận một ngày)
  for (const f of files) assert.doesNotMatch(read(...f).replace(/18 – 28\/1\/1258/g, ''), /28\/1\/1258|27\/1\/1258|[Đđ]êm 28/, f.join('/'));
  assert.match(read('constants', 'campaigns.ts'), /date: '29\/1\/1258',\s*text: 'Ngày 24 tháng Chạp năm Đinh Tỵ, vua Trần Thái Tông/);
  assert.match(read('components', 'home.tsx'), /ngày 24 tháng Chạp \(29\/1\/1258\) phản công/);
  assert.match(read('constants', 'heroes.ts'), /'Ngày 24 tháng Chạp \(29\/1\/1258\) cùng Thái tử Trần Hoảng/);
});

test('01/12/2026: bước Quân lệnh mở bằng video "Rồng Con kể chuyện" (như video mẫu nhưng nhân vật là con rồng) – đọc đủ, có phụ đề; 09/12/2026: có câu hỏi xen giữa, tốc độ x1 – x2, không bỏ qua được, xem xong có sao', () => {
  const order = read('components', 'portal', 'SagaOrder.tsx');
  const video = read('components', 'portal', 'SagaStoryVideo.tsx');
  const voice = read('lib', 'story-voice.ts');
  const data = read('lib', 'story-voice-data.ts');
  // vào bước 1 là video; hết video → xếp diễn biến → bảng điểm → "Kết thúc?" → máy chủ ghi nhận xem xong, hiện ngôi sao (12/12/2026, kiểu video tương tác H5P);
  // "Đọc từng trang" vẫn mở bản đọc và quay lại được video
  assert.match(order, /<StoryVideo code=\{d\.code\} story=\{story\}/);
  assert.match(order, /finale=\{\(replay\) => finale\('video', replay, 'Xem lại video'\)\} onRead=\{openRead\}/);
  assert.match(order, /const openRead = \(\): void => \{ restartAsk\(\); setPage\(0\); setAskAt\(null\); setWrongNow\(false\); setRereading\(false\); setReadEnd\(false\); setPhase\('story'\); play\('tap'\); \};/);
  // chọn sai: video tua về câu có đáp án (máy chủ gửi câu đó, không gửi đáp án), phụ đề câu đó tô vàng, nghe xong hỏi lại; bản đọc tô vàng câu đó
  assert.match(video, /const span = lineCues\(ch, answersRef\.current\[quiz\.id\]\?\.line\);/);
  assert.match(video, /prime\(k, from\); seek\(k, from\); setStatus\('playing'\);/);
  assert.match(video, /testID=\{focus \? 'video-subtitle-focus' : 'video-subtitle'\}/);
  assert.ok(order.includes('testID="story-line-hl"') && order.includes('testID="read-quiz"') && order.includes('testID="story-reask"'));
  assert.ok(order.includes('testID="story-video-back"'));
  for (const id of ['story-video', 'video-frame', 'video-play', 'video-big-play', 'video-read', 'video-toggle', 'video-prev', 'video-next', 'video-speed', 'video-star', 'video-quiz', 'video-finale',
    'video-mute', 'video-cc', 'video-progress', 'video-replay', 'story-check-feedback', 'story-check-next', 'story-check-again']) assert.ok(video.includes(`testID="${id}"`), id);
  // 09/12/2026: không còn nút Bỏ qua; chưa có sao thì không nhảy vượt chương chưa xem; hết trang có câu hỏi thì dừng để trả lời
  assert.doesNotMatch(video, /video-skip|video-done|onDone|>Bỏ qua</);
  assert.match(video, /if \(!canGo\(k\) \|\| status === 'quiz'\) return;/);
  assert.match(video, /const gate = gateAfter\(chap\);\s*\n\s*if \(gate\) \{ pos\.current = ch\.ms; setTick\(ch\.ms\); replayRef\.current = null; setFocus\(null\); setWrongNow\(false\); setQuiz\(gate\); setStatus\('quiz'\); return; \}/);
  assert.match(video, /export const RATES = \[1, 1\.5, 2\] as const;/);
  assert.match(video, /el\.defaultPlaybackRate = rate; el\.playbackRate = rate;/);
  // lần đầu chưa lưu tốc độ trên máy thì là x1 (trước đó đọc ra undefined, trình duyệt báo lỗi và video không chạy)
  assert.match(video, /const r = Number\(v\.rate \?\? 1\);\s*return \{ muted: v\.muted === true, cc: v\.cc !== false, rate: \(RATES as readonly number\[\]\)\.includes\(r\) \? \(r as Rate\) : 1 \};/);
  // bản đọc: trang có câu hỏi thì trả lời mới sang trang sau; trang mới phải đọc vài giây
  assert.match(order, /const q = askAfter\(page\);\s*\n\s*if \(q\) \{ setAskAt\(q\); setWrongNow\(false\); setRereading\(false\); play\('tap'\); return; \}/);
  assert.match(order, /const readWait = \(text: string\): number => Math\.min\(20, Math\.max\(4, /);
  // nhân vật là Rồng Con (ảnh có sẵn), không phải người khác; chân dung đứng cạnh Rồng Con, tranh cảnh lia chậm, bản đồ hiện trọn
  assert.match(video, /vui: AVATAR_ART\['rong-con-vui'\], raTran: AVATAR_ART\['rong-con-ra-tran'\], hocGia: AVATAR_ART\['rong-con-hoc-gia'\], dangYeu: AVATAR_ART\['rong-con-dang-yeu'\]/);
  assert.doesNotMatch(video, /Sửu Nhi|SUU_NHI/);
  assert.match(order, /if \(PORTRAIT_ART\.has\(key\)\) return \{ src: STORY_ART\[key\], fit: 'portrait', aspect: 0\.667 \};/);
  // giảm chuyển động: không lia, không bay; âm thanh chỉ bắt đầu từ thao tác bấm (prime) – không tự phát khi vào trang
  assert.match(video, /const still = useReduceMotion\(\);/);
  assert.match(video, /const \[status, setStatus\] = useState<Status>\('poster'\);/);
  assert.match(video, /if \(status === 'ended' \|\| status === 'poster'\) \{ dropReplay\(\); setQuiz\(null\); setWrongNow\(false\); onRestart\?\.\(\); seek\(0\); prime\(0, 0\); setStatus\('playing'\); return; \}/);
  // phụ đề cắt đúng chữ gốc theo mốc câu; chữ đổi mà chưa đọc lại thì không phát giọng cũ (khóa FNV-1a như tệp Python)
  assert.match(voice, /const ok = clip && clip\.key === textKey\(display\) \? clip : null;/);
  assert.match(voice, /h \^= ch\.codePointAt\(0\) \?\? 0;\r?\n    h = Math\.imul\(h, 0x01000193\) >>> 0;/);
  const py = fs.readFileSync(path.join(root, '..', 'scripts', 'build-story-voice.py'), 'utf8');
  assert.match(py, /h \^= ord\(ch\)\r?\n        h = \(h \* 0x01000193\) & 0xFFFFFFFF/);
  const key = (s) => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const index = JSON.parse(read('assets', 'story-voice', 'index.json'));
  assert.equal(index.clips['ket-thuc'].key, key(index.outro_text));
  // đủ 13 chặng: lời chào + mọi trang, tệp MP3 có thật, mốc câu tăng dần và nằm trong độ dài đoạn
  const stages = [...data.matchAll(/^  '([a-z0-9-]+)': \{$/gm)].map((m) => m[1]);
  assert.equal(stages.length, 13);
  const files = [...data.matchAll(/require\('@\/assets\/story-voice\/([^']+\.mp3)'\)/g)].map((m) => m[1]);
  for (const f of files) assert.ok(exists('assets', 'story-voice', ...f.split('/')), f);
  for (const s of stages) assert.ok(files.includes(`${s}/00.mp3`) && files.includes(`${s}/01.mp3`), s);
  for (const [name, c] of Object.entries(index.clips)) {
    assert.ok(c.ms > 1000 && c.at.length === c.end.length && c.at.length >= 1, name);
    for (let i = 1; i < c.at.length; i += 1) assert.ok(c.at[i] > c.at[i - 1] && c.at[i] < c.ms && c.end[i] > c.end[i - 1], `${name} câu ${i}`);
  }
});

test('07/12/2026: Cửa hàng có ảnh nhân vật mới cả người; Kho đồ nằm ở Hồ sơ; món em đang có đều đổi được trong hộp ảnh đại diện', () => {
  const media = read('components', 'portal', 'StudentPackMedia.ts');
  const shop = read('components', 'portal', 'StudentQuestsShop.tsx');
  const look = read('components', 'portal', 'SagaLook.tsx');
  const profile = read('components', 'portal', 'StudentProfile.tsx');
  const full = [...media.slice(media.indexOf('export const AVATAR_FULL_ART')).matchAll(/'([a-z-]+)': require\('@\/assets\/student-pack\/avatars\/toan-than\/([a-z-]+)\.png'\)/g)];
  assert.equal(full.length, 15);
  for (const [, code, file] of full) { assert.equal(code, file); assert.ok(exists('assets', 'student-pack', 'avatars', `${code}.png`), code); }
  assert.match(shop, /<CharacterFigure code=\{slot\.code\} height=\{108\} \/>/);
  assert.match(shop, /<CharacterFigure code=\{confirmCosmetic\.slot\.code\} height=\{170\} \/>/);
  // Kho đồ: Cửa hàng không còn mục này, Hồ sơ có; nút "Xem Kho đồ" đưa em tới đúng chỗ
  assert.match(profile, /<InventoryPanel session=\{session\} nav=\{nav\} \/>/);
  assert.doesNotMatch(shop, /value: 'inventory'|thế giới khối/);
  for (const id of ['profile-inventory', 'shop-open-inventory', 'inv-open-shop', 'inv-support']) assert.ok(shop.includes(`testID="${id}"`), id);
  assert.match(shop, /const openBag = \(nav: SagaNav\): void => \{ jump\.to = 'bag'; nav\.go\('ho-so'\); \};/);
  for (const id of ['look-outfits', 'look-weapons', 'look-banners', 'look-frames', 'look-flags', 'look-titles', 'look-support']) assert.ok(look.includes(`'${id}'`), id);
  assert.match(read('components', 'home.tsx'), /VÀO HỌC/);
});

test('07/12/2026: tim nối với "Hồi đầy tim"; hai chuỗi ngày và "Phục hồi chuỗi"; để trang mở qua đêm vẫn được tính ngày', () => {
  const app = read('components', 'portal', 'StudentApp.tsx');
  const design = read('components', 'portal', 'StudentDesign.tsx');
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  const shop = read('components', 'portal', 'StudentQuestsShop.tsx');
  const learn = read('components', 'portal', 'SagaLearn.tsx');
  const rail = read('components', 'portal', 'SagaRail.tsx');
  const dash = read('components', 'portal', 'StudentDashboard.tsx');
  // thanh đầu có tim, bấm vào mở đúng mục Hỗ trợ; Cửa hàng hiện số tim; hết tim ở bước 3 thì nói rõ cách lấy lại
  assert.match(design, /h\?\.enabled \? \[\{ icon: Heart, value: `\$\{h\.current\}\/\$\{h\.max\}`/);
  assert.match(ws, /onHearts=\{\(\) => openSupport\(\{ go: onPrimary \}\)\}/);
  assert.ok(shop.includes('testID="shop-hearts"'));
  assert.match(learn, /<NoHearts hearts=\{hearts\} onLearn=\{toStep1\} onShop=\{\(\) => openSupport\(nav\)\} \/>/);
  // hai chuỗi ngày ở Nhiệm vụ, Hồ sơ, Bảng điều khiển; chuỗi vừa đứt thì có lối Phục hồi
  assert.match(rail, /login: \{ title: 'Chuỗi đăng nhập'/);
  assert.match(rail, /study: \{ title: 'Chuỗi ngày học'/);
  for (const src of [shop, read('components', 'portal', 'StudentProfile.tsx')]) assert.match(src, /<StreakPair hud=\{(?:home\.)?hud\} days=\{\w+\.data\?\.days\} onRepair=\{\(\) => openSupport\(nav\)\} \/>/);
  assert.match(dash, /label: 'Chuỗi ngày học', value: `\$\{study\.current\} ngày`/);
  assert.match(dash, />Chuỗi đăng nhập<\/Txt>/);
  assert.ok(dash.includes('testID="dashboard-streak-repair"'));
  assert.match(shop, /streak_repair: 'Phục hồi chuỗi'/);
  // để trang mở qua đêm: sang ngày mới thì tải lại trang đầu để được điểm danh, cách nhau ít nhất 5 phút
  assert.match(app, /if \(vnDay\(\) !== day && Date\.now\(\) - asked\.current > 5 \* 60_000\) setTick/);
  assert.match(app, /addEventListener\('visibilitychange', check\)/);
  // website lên trước máy chủ vài phút vẫn mở được
  assert.match(app, /saga\.home\(session\.token\)\.then\(withNew\)/);
});

test('07/12/2026: thông báo ngắn của học sinh lưu vào chuông; mọi trang cuộn có chân trang, màn trận đánh thì không; giáo viên và quản trị giữ thông báo cũ', () => {
  const app = read('components', 'portal', 'StudentApp.tsx');
  const ui = read('components', 'ui.tsx');
  const kit = read('components', 'portal', 'SagaKit.tsx');
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  const classes = read('components', 'portal', 'StudentClasses.tsx');
  assert.match(app, /useToastSink\(useCallback\(\(msg: string\) => addNote\(userId, msg\), \[userId\]\), focused\);/);
  assert.match(app, /<NoticeBell session=\{session\} notesOf=\{userId\}/);
  assert.ok(ui.includes('testID="bell-toast"'));
  for (const f of ['TeacherApp.tsx']) assert.doesNotMatch(read('components', 'portal', f), /useToastSink|notesOf/, f);
  for (const f of ['AdminApp.tsx', 'SchoolAdmin.tsx', 'AdminWorkspace.tsx']) if (exists('components', 'admin', f)) assert.doesNotMatch(read('components', 'admin', f), /useToastSink|notesOf/, f);
  assert.match(app, /<PageFooterContext\.Provider value=\{inBattle \? null : footer\}>/);
  assert.match(kit, /\{footer\?\.\(\(\) => scroll\.current\?\.scrollTo\(\{ y: 0, animated: true \}\)\)\}/);
  for (const id of ['testID="student-footer"', "'student-footer-sections'", "'student-footer-info'", 'testID="student-footer-top"']) assert.ok(ws.includes(id), id);
  // trang Lớp học có khung cuộn riêng nên tự vẽ chân trang; Trợ giúp, nhập mã lớp, Tin nhắn dùng SagaPage
  assert.match(classes, /PageFooterContext/);
  for (const id of ['saga-enrol', 'saga-inbox']) assert.ok(classes.includes(`testID="${id}"`), id);
  assert.ok(app.includes('testID="saga-help"'));
});

test('Bộ thẻ: cả 14 thẻ có hình riêng, kể cả Ngô Quyền; chặng tặng hai thẻ thì hiện đủ hai; mục Hỗ trợ không hiện tên ứng dụng khác', () => {
  const kit = read('components', 'portal', 'SagaKit.tsx');
  const faces = kit.slice(kit.indexOf('const FACES'), kit.indexOf('export const Portrait'));
  const looks = ['le-phu-tran', 'tran-thu-do', 'tran-thai-tong', 'tran-quoc-toan', 'tran-thanh-tong', 'tran-binh-trong', 'tran-nhat-duat', 'tran-quang-khai', 'tran-nhan-tong', 'pham-ngu-lao',
    'tran-khanh-du', 'nguyen-khoai', 'tran-hung-dao', 'ngo-quyen'].map((code) => { const m = faces.match(new RegExp(`'${code}': (\{.*\}),`)); assert.ok(m, code); return m[1]; });
  assert.equal(new Set(looks).size, 14);
  // tên chặng / danh hiệu trên thẻ hiện đủ chữ, không cắt bằng dấu ba chấm
  assert.match(read('components', 'portal', 'SagaExtras.tsx'), /<Txt size=\{13\} color=\{c\.muc3\} center style=\{\[\{ minHeight: 38 \}, WRAP_BALANCE\]\}>\{card\.owned \? card\.title : card\.stage_title/);
  assert.ok(read('components', 'portal', 'SagaExtras.tsx').includes("`${keepTogether('Mở ở chặng')} ${keepTogether(card.stage_title)}`"));
  assert.ok(read('components', 'portal', 'StudentDashboard.tsx').includes('<Txt f="heavy" size={15} color={S.ink}>{camp.title}</Txt>'));
  assert.ok(read('components', 'portal', 'SagaLive.tsx').includes('<Txt f="bold" size={14.5}>{m.title}</Txt>'));
  assert.ok(read('components', 'portal', 'StudentProfile.tsx').includes('<Txt f="bold" size={12} center color={b.earned ? S.ink : S.muted}>{b.name}</Txt>'));
  assert.ok(read('components', 'ai', 'AiHubDashboard.tsx').includes('<Txt size={12} color={c.muc3} style={{ flex: 1 }}>{keepPages(sgkRef)}</Txt>'));
  assert.match(read('components', 'portal', 'SagaHome.tsx'), /\[d\.rewards\.card, d\.rewards\.bonus_card\]\.map\(/);
  assert.match(read('components', 'portal', 'SagaLearn.tsx'), /\[r\.card, r\.bonus_card\]\.map\(/);
  const shop = read('components', 'portal', 'StudentQuestsShop.tsx');
  assert.ok(shop.includes('Dùng tại: {b.where}</Txt>'));
  assert.doesNotMatch(shop, /inspired_by|Quizizz|Duolingo|Classcraft/i);
});

/** Nạp một tệp lib/*.ts chỉ có hàm thuần; `scope` là các biến toàn cục giả (localStorage…) */
const loadLib = (file, scope = {}) => {
  const ts = require('typescript');
  const compiled = ts.transpileModule(read('lib', file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} };
  new Function('module', 'exports', 'globalThis', compiled)(loaded, loaded.exports, scope);
  return loaded.exports;
};

test('Nền tầng mây: mỗi bậc danh hiệu một bầu trời, năm tầng mây lặp ngang liền mạch, tầng gần trôi nhanh và nâng nhiều hơn tầng xa', (t) => {
  const sky = loadLib('cloud-sky.ts');
  const { RANKS } = loadLib('scholar-rank.ts');
  assert.equal(sky.SKIES.length, RANKS.length);
  assert.equal(sky.TIERS.length, RANKS.length);
  for (const tone of sky.SKIES) {
    assert.deepEqual([tone.sky.length, tone.tiers.length, tone.line.length, tone.edge.length], [3, 5, 5, 5]);
    for (const v of [...tone.sky, ...tone.tiers, ...tone.line, ...tone.edge, tone.shade, tone.sun]) assert.match(v, /^#[0-9a-f]{6}$/);
  }
  assert.equal(new Set(sky.SKIES.map((tone) => tone.sky.join())).size, 5);
  assert.deepEqual(sky.SKIES.map((tone) => Boolean(tone.stars)), [false, false, false, false, true]); // trời sao dành cho Trạng nguyên
  for (const list of [sky.TIER_TOP, sky.TIER_SPEED, sky.TIER_LIFT]) { assert.equal(list.length, 5); list.slice(1).forEach((v, i) => assert.ok(v > list[i])); }
  for (let i = 0; i < 5; i += 1) {
    assert.equal(sky.liftAt(i, 0), 0);
    assert.equal(sky.liftAt(i, -80), 0); // kéo quá đầu trang trên máy Mac
    assert.ok(sky.liftAt(i, 300) < sky.liftAt(i, 900) && sky.liftAt(i, 1e6) <= sky.TIER_LIFT[i]);
  }
  // vẽ bằng bút giả để xem nét và khuôn của từng ô mây
  const log = [];
  const note = (name) => (...v) => log.push([name, ...v]);
  const pen = { createLinearGradient: () => ({ addColorStop: note('stop') }) };
  for (const name of ['save', 'restore', 'beginPath', 'clip', 'rect', 'translate', 'scale', 'fill', 'stroke', 'fillRect']) pen[name] = note(name);
  const did = (name) => log.filter((l) => l[0] === name).map((l) => l.slice(1));
  globalThis.Path2D = class { constructor(d) { this.d = d; } };
  t.after(() => { delete globalThis.Path2D; });
  sky.TIERS.forEach((shape, i) => {
    for (const [k, s, to] of [[0.5, 1.5, 390], [0.66, 2, 820], [0.8, 1.25, 1366], [1.2, 1, 2560]]) {
      log.length = 0;
      sky.paintStrip(pen, shape, sky.inkOf(sky.SKIES[0], i), k, s, sky.tierStart(i, k), 0, to);
      const tiles = did('rect');
      assert.ok(tiles[0][0] <= 0 && tiles[tiles.length - 1][0] + tiles[tiles.length - 1][2] >= to, `tầng ${i} phủ hết bề ngang ${to}`);
      // hai ô cạnh nhau dùng chung một ranh, đúng vạch điểm ảnh: không hở, không chồng
      tiles.forEach(([x, , w], j) => { assert.ok(Math.abs(x * s - Math.round(x * s)) < 1e-6, `tầng ${i}`); if (j) assert.ok(Math.abs(tiles[j - 1][0] + tiles[j - 1][2] - x) < 1e-6 && w > 0, `tầng ${i}`); });
    }
    const paths = [...did('fill'), ...did('stroke')].map(([d]) => d.d);
    for (const d of paths) assert.doesNotMatch(d, /NaN|Infinity|undefined/);
    // viền mây lệch đúng một ô thì trùng khít: mép phải của ô này nối liền mép trái của ô sau
    const ridge = did('stroke')[2][0].d;
    const joints = [...ridge.matchAll(/(?:^M|0 0 1 )(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const n = shape.radii.length;
    assert.ok(joints.length > n && joints[0][0] <= 0 && joints[joints.length - 1][0] >= shape.W, `tầng ${i} phủ hết ô`);
    for (let j = 0; j + n < joints.length; j += 1) { assert.ok(Math.abs(joints[j + n][0] - joints[j][0] - shape.W) < 0.15, `tầng ${i}`); assert.ok(Math.abs(joints[j + n][1] - joints[j][1]) < 0.15, `tầng ${i}`); }
  });
  // cả năm tầng trên một hình: thân mây của từng tầng kéo xuống tới đáy, không lộ khoảng trống
  log.length = 0;
  sky.paintTiers(pen, sky.SKIES[4], 1408, 700, 0.8, 1);
  assert.deepEqual(did('fillRect').map(([x, y, w, h]) => [x, w, y < 700 + 300 && y + h >= 700]), Array.from({ length: 5 }, () => [0, 1408, true]));
  const island = sky.islandPaths([20, 32, 46, 34, 22], 3);
  assert.ok(island.W > 0 && island.H > 0 && island.curls);
  assert.doesNotMatch(island.body + island.curls, /NaN|Infinity|undefined/);
  log.length = 0;
  sky.paintIsland(pen, island, sky.inkOf(sky.SKIES[4], 2), 3, 3);
  assert.deepEqual([did('fill').length, did('stroke').length], [1, 2]);
});

test('Nền tầng mây: máy nhớ bầu trời của từng học sinh; không có hoặc bị chặn lưu trữ thì coi như chưa nhớ gì', () => {
  const box = new Map();
  const a = loadLib('cloud-sky.ts', { localStorage: { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)) } });
  assert.equal(a.savedSky(7), null);
  a.saveSky(7, 0);
  assert.equal(a.savedSky(7), 0); // bậc 0 khác với "chưa nhớ gì": nhờ vậy lần lên bậc đầu tiên vẫn có mây khép mở
  a.saveSky(7, 3);
  assert.deepEqual([a.savedSky(7), a.savedSky(8)], [3, null]);
  for (const bad of ['9', '-1', '1.5', 'x']) { box.set('donga.student.sky.7', bad); assert.equal(a.savedSky(7), null, bad); }
  assert.equal(a.savedGpu(), null);
  a.saveGpu(false);
  assert.equal(a.savedGpu(), false);
  a.saveGpu(true);
  assert.equal(a.savedGpu(), true);
  // mức chuyển động bị hạ chỉ nhớ trong ngày: hôm sau máy được thử lại từ mức cao nhất
  assert.equal(a.savedCap('student'), 2);
  for (const cap of [1, 0]) { a.saveCap('student', cap); assert.equal(a.savedCap('student'), cap); }
  // trang chủ nặng hơn nên nhớ riêng: trang chủ chậm không làm mây của học sinh đứng lại
  assert.equal(a.savedCap('home'), 2);
  a.saveCap('home', 1);
  assert.deepEqual([a.savedCap('home'), a.savedCap('student')], [1, 0]);
  const day = box.get('donga.student.sky.cap').split('@')[1];
  for (const old of ['0@2020-01-01', `7@${day}`, '1', 'x']) { box.set('donga.student.sky.cap', old); assert.equal(a.savedCap('student'), 2, old); }
  const blocked = loadLib('cloud-sky.ts', { get localStorage() { throw new Error('SecurityError'); } });
  blocked.saveSky(7, 2);
  blocked.saveCap('student', 0);
  assert.deepEqual([blocked.savedSky(7), blocked.savedGpu(), blocked.savedCap('student'), loadLib('cloud-sky.ts').savedSky(7)], [null, null, 2, null]);
});

test('08/12/2026 "dùng cho máy yếu không có card đồ họa và điện thoại luôn, tránh giật lag": chọn mức theo tên card và số khung hình đo được', () => {
  const { weakGpu, isSlow } = loadLib('cloud-sky.ts');
  const intel = (name, d3d = 'Direct3D11 vs_5_0 ps_5_0, D3D11') => `ANGLE (Intel, Intel(R) ${name} ${d3d})`;
  for (const name of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'llvmpipe (LLVM 15.0.7, 256 bits)',
    intel('HD Graphics'), intel('HD Graphics 4000 (0x00000166)'), intel('HD Graphics 3000', 'Direct3D9Ex vs_3_0 ps_3_0, D3D9Ex'), intel('HD Graphics 500 (0x00005A85)'), intel('UHD Graphics 600 (0x00003185)'), 'ANGLE (NVIDIA, NVIDIA GeForce 9500 GT Direct3D9Ex vs_3_0 ps_3_0, D3D9Ex)']) assert.equal(weakGpu(name), true, name);
  for (const name of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4050 Laptop GPU (0x000028A1) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Apple GPU', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)',
    intel('HD Graphics 520 (0x00001916)'), intel('HD Graphics 4600 (0x00000416)'), intel('UHD Graphics 620 (0x00005917)'), intel('UHD Graphics (0x00009A60)'), intel('Iris(R) Xe Graphics (0x00009A49)')]) assert.equal(weakGpu(name), false, name);
  const run = (n, ms) => Array.from({ length: n }, () => ms);
  assert.deepEqual([run(60, 16.7), run(150, 6.9), [...run(60, 16.7), 90, 5000], run(8, 120), []].map(isSlow), [false, false, false, false, false]); // vài lần khựng lẻ, hoặc em vừa chuyển tab, thì chưa phải máy chậm
  assert.deepEqual([run(45, 33.3), [...run(30, 16.7), ...run(14, 60)]].map(isSlow), [true, true]);
});

test('08/12/2026: nền mây vẽ một lần rồi dùng lại; hình trang trí lặp mãi do trình duyệt chạy, không dựng lại trang ở mỗi khung hình', () => {
  const sky = read('components', 'portal', 'CloudSky.tsx');
  // máy không có card đồ họa vẽ lại ảnh nền SVG ở mỗi lần chuyển mục mất khoảng 0,4 giây
  assert.doesNotMatch(sky, /data:image|url\(|\bxml\b/);
  assert.match(sky, /const el = kept\.get\(key\) \?\? bake\(w, h, s, paint\);/);
  for (const src of [sky, read('components', 'portal', 'SagaLook.tsx'), read('components', 'portal', 'StudentDashboard.tsx'), read('components', 'home.tsx'), read('components', 'home-hall.tsx')]) assert.doesNotMatch(src, /Animated\.loop|useBob/);
  // máy không có card đồ họa (mức 1): mây nhỏ, thuyền rồng, thuyền chèo do đồng hồ của trang đặt chỗ, để thứ khác chuyển động không kéo theo cả nền mây bị vẽ lại
  assert.equal((sky.match(/beat: gear === 1 \}/g) || []).length, 3);
  assert.match(sky, /run\.pause\(\);\s*go\(\);/);
  // hai hình cùng hiện không được trùng khóa, vì mỗi khóa chỉ có một tấm: từng có lúc ba ổ khóa dùng chung một khóa nên chỉ một mốc có ổ khóa
  const ids = [...sky.matchAll(/<Picture id=(\{`[^`]*`\}|"[^"]*")/g)].map((m) => m[1]);
  assert.ok(ids.length >= 8 && new Set(ids).size === ids.length, ids.join(' '));
  for (const id of ids) assert.match(id, /\$\{(?:level|at)\}/, id);
  const spots = [...sky.matchAll(/<Scene at=(\{`[^`]*`\}|"[^"]*")/g)].map((m) => m[1]);
  assert.deepEqual([spots.length, new Set(spots).size], [4, 4]);
  assert.match(read('components', 'portal', 'SagaHome.tsx'), /const Bounce: React\.FC<\{ children: React\.ReactNode \}> = \(\{ children \}\) => <Loop /);
  // Loop: đứng yên khi em bật "Giảm chuyển động" (hoặc nơi dùng tắt bằng `off`, 10/12/2026), chỉ chạy lúc hình đang nằm trong màn hình
  const motion = read('components', 'motion.tsx');
  const loop = motion.slice(motion.indexOf('export const Loop'), motion.indexOf('export const Lift'));
  assert.match(loop, /if \(!WEB \|\| reduce \|\| off \|\| !box \|\| !el\.animate \|\| typeof IntersectionObserver === 'undefined'\) return undefined;/);
  assert.match(loop, /isIntersecting \? el\.animate\(/);
});

test('07/12/2026 "footer tràn luôn, nền các tầng mây": cột mục của lớp nằm trong phần cuộn nên chân trang tràn hết bề ngang; nền mây không chặn bấm, nhẹ với máy yếu', () => {
  const kit = read('components', 'portal', 'SagaKit.tsx');
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  const app = read('components', 'portal', 'StudentApp.tsx');
  const sky = read('components', 'portal', 'CloudSky.tsx');
  // [cột mục | nội dung] rồi mới tới chân trang, tất cả trong cùng một khung cuộn
  const page = kit.slice(kit.indexOf('export const SagaPage'));
  assert.ok(page.indexOf('{side}') > 0 && page.indexOf('{side}') < page.indexOf('{children}') && page.indexOf('{children}') < page.indexOf('{footer?.('));
  assert.match(ws, /<PageSideContext\.Provider value=\{WEB \? column : null\}>\{children\}<\/PageSideContext\.Provider>/);
  assert.match(ws, /position: 'sticky', top: 14/);
  // viền mây trên chân trang không che nút cuối của cột và cuối nội dung
  assert.match(ws, /<CloudEdge \/>\s*<View testID="student-footer"/);
  assert.match(ws, /paddingBottom: WEB \? 28 \+ cloudEdgeHeight\(width\) : 14/);
  for (const src of [kit, read('components', 'portal', 'StudentClasses.tsx')]) { assert.match(src, /paddingBottom: 48 \+ (?:\(footer \? )?cloudEdgeHeight\(width\)/); assert.match(src, /<ScrollView ref=\{scroll\} \{\.\.\.sky\}/); }
  // trang trí: không nhận bấm, trình đọc màn hình bỏ qua; trong trận đánh thì không dựng
  for (const id of ['student-page-bg', 'student-footer-clouds', 'cloud-gate']) assert.match(sky, new RegExp(`pointerEvents="none" \\{\\.\\.\\.HIDDEN\\} testID=[^>]{0,40}['"]${id}['"]`), id);
  assert.match(app, /<SkyContext\.Provider value=\{inBattle \? null : sky\}>/);
  // bật Giảm chuyển động thì đứng yên, không có cổng mây; điện thoại và máy có card khỏe: cả năm tầng mây trôi; máy còn lại: vài đám mây nhỏ trôi
  assert.match(sky, /return calm \? 0 : \(Math\.min\(top, TOUCH \|\| \(strong && width >= 760\) \? 2 : 1\) as Gear\);/);
  assert.match(sky, /const TICK = TOUCH \? 100 : 50;/); // 10 hoặc 20 nhịp mỗi giây, không vẽ lại ở mọi khung hình
  assert.match(sky, /if \(!WEB \|\| !gear \|\| step === 'gone'\) return null;/);
  // lên bậc thì có thông báo; Hồ sơ bấm từng bậc để xem thử bầu trời
  assert.ok(app.includes('toast(`Em lên ${RANKS[rank].name}! Bầu trời của em đổi màu rồi.`)'));
  const profile = read('components', 'portal', 'StudentProfile.tsx');
  assert.match(profile, /onPress=\{\(\) => sky\?\.peek\(i\)\} accessibilityRole="button"/);
  assert.ok(profile.includes('Mỗi bậc có một bầu trời riêng. Bấm vào từng bậc để xem thử.'));
  // nền mây chỉ có ở trang học sinh và trang chủ
  for (const f of ['TeacherApp.tsx']) assert.doesNotMatch(read('components', 'portal', f), /CloudSky|cloud-sky/, f);
  // danh hiệu dài xuống dòng, không bị cắt hay nằm dưới nút bên cạnh
  assert.ok(read('components', 'portal', 'SagaLook.tsx').includes('<Txt f="heavy" size={small ? 11.5 : 13.5} color={r.text} center style={{ letterSpacing: 0.35, flexShrink: 1 }}>{title.name}</Txt>'));
});

test('08/12/2026 cảnh thời Trần và một xíu game trên nền mây: đường huy chương 1258 – 1285 – 1288 – đủ sao (người dùng chê cờ nét đứt "xấu quá"), voi chiến, thuyền giặc mắc cọc, tháp Phổ Minh, thuyền Trần Quốc Toản', (t) => {
  const lib = loadLib('cloud-sky.ts');
  const { RANKS } = loadLib('scholar-rank.ts');
  // rời bậc nào thì tầng ấy có huy chương của phần vừa học xong: đúng ba năm thắng trận, rồi tới đủ sao
  assert.equal(lib.MARKS.length, RANKS.length - 1);
  lib.MARKS.forEach((m, i) => assert.ok(RANKS[i + 1].need.toLowerCase().includes(m.toLowerCase()), `${m} ↔ ${RANKS[i + 1].need}`));
  let log = [];
  const pen = { measureText: (v) => ({ width: v.length * 9 }) };
  for (const name of ['fill', 'stroke', 'fillText']) pen[name] = (v) => log.push([name, v, pen.fillStyle]);
  globalThis.Path2D = class { constructor(d) { this.d = d; } arc(...v) { this.at = v; } };
  t.after(() => { delete globalThis.Path2D; });
  const did = (name) => log.filter((l) => l[0] === name);
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  // dải băng của mốc đã xong, đang học, chưa tới: ba màu khác nhau, luôn ghi năm, chữ đủ tương phản trên mặt băng
  const faces = ['won', 'here', 'next'].map((state) => {
    log = [];
    lib.paintRibbon(pen, '1285', state);
    const [[, text, ink]] = did('fillText'), face = did('fill')[2][2];
    assert.equal(text, '1285');
    assert.ok(contrast(ink, face) >= 4.5, `${state}: ${contrast(ink, face).toFixed(2)}`);
    return face;
  });
  assert.equal(new Set(faces).size, 3);
  // chuỗi ngọc đi từ mốc dưới lên đúng mốc trên, các hạt cách đều nhau
  for (const [dx, from, to] of [[60, 20, 110], [-60, 60, 90], [0, 10, 24]]) {
    log = [];
    lib.paintPearls(pen, dx, from, to, true);
    const dots = did('fill').map((l) => l[1].at), gaps = dots.slice(1).map(([x, y], i) => Math.hypot(x - dots[i][0], y - dots[i][1]));
    assert.deepEqual([dots[0], dots[dots.length - 1]].map((p) => p.slice(0, 2).map((v) => Math.round(v) + 0)), [[0, -from], [dx, -to]]);
    assert.ok(Math.max(...gaps) - Math.min(...gaps) < 4 && Math.max(...gaps) < 20, gaps.map((g) => g.toFixed(1)).join(' '));
  }
  assert.doesNotMatch(read('lib', 'cloud-sky.ts'), /setLineDash/);
  // hình nhỏ, tải nhanh; nằm trong nền nên không nhận bấm; màn hẹp hoặc cửa sổ thấp thì bỏ cảnh hai bên
  const sky = read('components', 'portal', 'CloudSky.tsx');
  const media = read('components', 'portal', 'StudentPackMedia.ts');
  for (const [key, file, most] of [['voiChien', 'voi-chien', 45000], ['thuyenMacCoc', 'thuyen-mac-coc', 45000], ['thuyenQuocToan', 'thuyen-quoc-toan', 45000], ['thapPhoMinh', 'thap-pho-minh', 45000],
    ['huyChuong1258', 'huy-chuong-1258', 25000], ['huyChuong1285', 'huy-chuong-1285', 25000], ['huyChuong1288', 'huy-chuong-1288', 25000], ['saoVang', 'sao-vang', 25000]]) {
    assert.ok(media.includes(`${key}: require('@/assets/student-pack/bg/${file}.webp')`) && sky.includes(`WORKSPACE_BG.${key}`), key);
    assert.ok(fs.statSync(path.join(root, 'assets', 'student-pack', 'bg', `${file}.webp`)).size < most, file);
  }
  assert.match(sky, /rich = roomy && h >= 470/);
  assert.match(sky, /\{rich \? \[4, 3, 2, 1\]\.map/);
  // chữ trên dải băng không nhỏ hơn 12 px (cỡ gốc 15)
  assert.match(sky, /band = Math\.max\(0\.8, m\)/);
  // trang đầu tiên của học sinh cũng chừa hai lề để thấy cảnh
  assert.match(read('components', 'portal', 'StudentDashboard.tsx'), /const max = width >= 1500 \? 1280 : width >= 1330 \? 1180 : 1420;/);
  assert.ok(read('components', 'portal', 'StudentProfile.tsx').includes("width >= 1330 ? ' Xong mỗi phần, em nhận một huy chương trên mây.' : ''"));
});

test('08/12/2026: chuyển mục không giật – thanh đầu, chuông, cảnh nền có sẵn số đo của màn trước; chân trang không hiện lên lúc đang tải', () => {
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  assert.match(ws, /const \[fit, setFit\] = useState\(lastFit\);\s*useEffect\(\(\) => \{ lastFit = fit; \}, \[fit\]\);/);
  assert.match(read('components', 'portal', 'NoticeCenter.tsx'), /useState\(lastUnread\.token === session\.token \? lastUnread\.n : 0\)/);
  assert.match(read('components', 'portal', 'CloudSky.tsx'), /const \[h, setH\] = useState\(lastTall\);/);
  // còn Spinner trong trang thì phần nội dung cao bằng màn hình, chân trang nằm bên dưới
  assert.match(read('components', 'ui.tsx'), /useLayoutEffect\(\(\) => \{ busy\?\.\(1\); return \(\) => busy\?\.\(-1\); \}, \[busy\]\);/);
  assert.match(read('components', 'portal', 'SagaKit.tsx'), /<View style=\{\[\{ flexGrow: 1, flexDirection: 'row' \}, hold\]\}>/);
  for (const f of ['SagaKit.tsx', 'StudentClasses.tsx']) assert.match(read('components', 'portal', f), /<BusyContext\.Provider value=\{wait\}>/, f);
});

test('Chữ nằm ngoài thẻ trắng luôn có tấm nền trắng phía sau, nên bầu trời nào cũng dễ đọc', () => {
  const kit = read('components', 'portal', 'SagaKit.tsx');
  // tiêu đề trang, dòng đang tải, tiêu đề Cửa hàng / Lộ trình / Góc thành tích, lời chào trang lớp
  assert.match(kit, /export const PLATE: ViewStyle = \{ backgroundColor: 'rgba\(255, 255, 255, 0\.9\)'/);
  assert.match(kit, /<View style=\{\[PLATE, \{ gap: 2, maxWidth: '100%' \}\]\}>\s*<Txt f="heavy" size=\{26\} color=\{K\.ink\} accessibilityRole="header">\{title\}/);
  assert.match(kit, /if \(loading\) return <View style=\{\[PLATE,/);
  // 12/12/2026: bước 1 không còn dòng chữ rời dưới video (người dùng xóa dòng nguồn và dòng "Rồng Con và lời kể là phần sáng tạo…")
  for (const f of ['StudentHall.tsx', 'SagaRail.tsx', 'SagaExtras.tsx', 'StudentClasses.tsx']) assert.match(read('components', 'portal', f), /\bPLATE\b[\s\S]*\bPLATE\b/, f);
  // màn có nhiều dòng chữ rời nằm trên một bảng trắng
  for (const f of ['SagaLearn.tsx', 'SagaExtras.tsx', 'SagaLive.tsx', 'StudentApp.tsx']) assert.match(read('components', 'portal', f), /<Board[ >]/, f);
});

// 09/12/2026 tối (người dùng: "tiếp tục" sau lượt sửa trên điện thoại): rà các màn còn lại trên điện thoại bằng thao tác chạm thật (wt9_tmp/v65/s153, s154)
test('thanh đầu, Bảng điều khiển và trận đánh trên điện thoại: vùng chạm 44 px, nút không nhắc phím trên màn cảm ứng', () => {
  // react-native-web bỏ qua hitSlop: tim trên thanh đầu điện thoại cao 22 px có vùng chạm 44 px nhờ đệm + lề âm, thanh không cao thêm
  assert.match(read('components', 'portal', 'StudentDesign.tsx'), /\.\.\.\(tight && onPress \? \{ paddingVertical: 11, marginVertical: -11 \} : null\),/);
  assert.match(read('components', 'portal', 'StudentWorkspace.tsx'), /onPress=\{\(\) => setProfile\(true\)\} style=\{\{ minHeight: 44, minWidth: 44, marginVertical: -3, marginHorizontal: -4, justifyContent: 'center',/);
  const dash = read('components', 'portal', 'StudentDashboard.tsx');
  assert.match(dash, /padding: 2, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', margin: -2,/);
  assert.match(dash, /testID="dashboard-open-courses" style=\{\{ minHeight: 44, justifyContent: 'center',/);
  const canvas = read('components', 'portal', 'TopDownCanvas.web.tsx');
  assert.match(canvas, /const KEY_HINT = !\(typeof matchMedia === 'function' && matchMedia\('\(pointer: coarse\)'\)\.matches\);/);
  assert.match(canvas, /accessibilityLabel=\{KEY_HINT \? 'Đánh \(phím J\)' : 'Đánh'\} testID="topdown-attack-btn"/);
  // 14/12/2026: nút Đánh / kỹ năng tách thành StrikeBtn / SkillBtn (React.memo) để thanh trận không vẽ lại cả khối mỗi lần số đổi
  assert.match(canvas, /accessibilityLabel=\{`\$\{label\}\$\{KEY_HINT \? ' \(phím Space\)' : ''\}`\} testID="topdown-skill-btn"/);
  assert.match(canvas, /<SkillBtn label=\{ui\.label\} ready=\{ui\.ready\}/);
  // mục Khóa học: ô tìm lớp phủ hết khung trắng 46 px, nút lọc cao 44 px (13/12/2026: nút Tin nhắn riêng đã bỏ – Tin nhắn nằm trên thanh đầu trang)
  const classes = read('components', 'portal', 'StudentClasses.tsx');
  assert.match(classes, /style=\{\{ flex: 1, alignSelf: 'stretch', fontSize: 15, color: K\.ink, paddingVertical: 8, outlineStyle: 'none' \} as object\}/);
  assert.equal((classes.match(/minHeight: 44, borderRadius: 999, paddingHorizontal: 18,/g) || []).length, 1);
  assert.ok(!classes.includes('catalog-open-inbox'));
  // Thách đấu: câu mới sau "Câu tiếp" không nằm khuất dưới thanh đầu
  assert.match(read('components', 'portal', 'SagaLearn.tsx'), /if \(!reveal\('duel-progress', 'top', still\)\) reveal\(`practice-item-\$\{shownKey\.split\(':'\)\[1\]\}`, 'top', still\);/);
  // bài quiz tổng mọi câu trên một trang: bấm ô số câu / dòng ở Tóm tắt bài làm thì cuộn tới đúng câu
  assert.match(read('components', 'portal', 'SagaLearn.tsx'), /const goQuestion = \(i: number\): void => \{ setPage\('attempt'\); setTimeout\(\(\) => reveal\(`quiz-q-\$\{i \+ 1\}`, 'top', still\), 80\); \};/);
  // Thi cùng lớp: câu mới / bảng kết quả của thầy cô hiện ra thì cuộn lên cho thấy đầu
  const liveRoom = read('components', 'portal', 'SagaLive.tsx');
  assert.match(liveRoom, /v\.room\.state === 'question' \? `live-question:\$\{v\.room\.q_index\}` : v\.room\.state === 'results' \? `live-result:\$\{v\.room\.q_index\}`/);
  assert.match(liveRoom, /reveal\(shown\.split\(':'\)\[0\], 'top', still\);/);
});

// 10/12/2026 (người dùng: "tiếp tục"): rà bản đồ lộ trình ở 11 cỡ màn từ 360 đến 1920 px (wt9_tmp/v65/s165). Trước đó bản đồ vẽ theo bề rộng ngoài của khung
// nên mép phải bị cắt 6 px; trên điện thoại và máy tính bảng hòm báu nấp sau nhãn chặng, nhân vật danh hiệu khuất sau nhãn
test('bản đồ lộ trình: hòm báu và nhân vật danh hiệu dời tới chỗ trống gần nhất, không nấp sau nhãn chặng; bản đồ không bị khung cắt', () => {
  const { boxAt, weigh, touches, overlapArea, freeSpot, lineCount } = loadLib('map-spots.ts');
  const area = boxAt(0, 0, 300, 200);
  const square = (size) => (x, y) => [boxAt(x - size / 2, y - size / 2, size, size)];
  const fits = (at, size, blocks) => square(size)(at.x, at.y).every((s) => s.l >= 0 && s.r <= 300 && s.t >= 0 && s.b <= 200 && blocks.every((k) => !touches(s, k, 4)));
  // chỗ muốn đặt còn trống thì giữ nguyên, kể cả số lẻ (bản đồ rộng không đổi gì)
  assert.deepEqual(freeSpot(150.4, 100.6, square(40), [boxAt(0, 0, 60, 60)], area), { x: 150.4, y: 100.6 });
  // bị nhãn che thì dời tới chỗ trống gần nhất, cách nhãn ít nhất 4 px
  const label = boxAt(110, 80, 80, 40);
  const moved = freeSpot(150, 100, square(40), [label], area);
  assert.ok(fits(moved, 40, [label]));
  assert.ok(Math.hypot(moved.x - 150, moved.y - 100) <= 50);
  // khe hẹp ở hướng chéo vẫn tìm thấy (mỗi vòng thử điểm cách nhau khoảng 6 px, không chỉ 16 hướng)
  const walls = [boxAt(0, 0, 189, 200), boxAt(229, 0, 71, 200), boxAt(189, 0, 40, 91.4), boxAt(189, 131.4, 40, 68.6)];
  const slot = freeSpot(150, 100, square(20), walls, area);
  assert.ok(fits(slot, 20, walls), JSON.stringify(slot));
  // hết chỗ trống thì chọn chỗ đè ít nhất: thà đè chỗ nhẹ còn hơn đè hòm báu (nặng gấp 3)
  const chest = weigh(boxAt(120, 70, 60, 60), 3);
  const least = freeSpot(150, 100, square(40), [boxAt(0, 0, 300, 200), chest], area);
  assert.ok(!square(40)(least.x, least.y).some((s) => touches(s, chest, 4)), JSON.stringify(least));
  // không chỗ nào nằm trọn trong bản đồ thì giữ chỗ muốn đặt
  assert.deepEqual(freeSpot(10, 10, square(40), [], boxAt(0, 0, 30, 30)), { x: 10, y: 10 });
  // diện tích đè khớp với phép "chạm nhau"
  const probes = [boxAt(0, 0, 10, 10), boxAt(12, 0, 10, 10), boxAt(14, 3, 6, 6), boxAt(5, 5, 10, 10), boxAt(30, 30, 5, 5)];
  for (const p of probes) for (const q of probes) for (const g of [0, 4]) assert.equal(overlapArea(p, q, g) > 0, touches(p, q, g));
  // nhãn chặng: tên dài xuống hai dòng, không quá hai dòng
  assert.equal(lineCount('4. Hàm Tử', 12, 108), 1);
  assert.equal(lineCount('3. Rút lui chiến lược', 12, 108), 2);
  assert.equal(lineCount('x'.repeat(200), 12, 108), 2);

  const home = read('components', 'portal', 'SagaHome.tsx');
  // bản đồ vẽ theo bề rộng bên trong viền khung
  assert.match(home, /onLayout=\{\(e\) => setBoxW\(Math\.max\(0, e\.nativeEvent\.layout\.width - 2 \* FRAME_EDGE\)\)\}/);
  assert.match(home, /borderWidth: FRAME_EDGE, borderBottomWidth: 6,/);
  // khung hẹp: bản đồ ngang tối thiểu 560 px, bản đồ dọc (Phần 2) tối thiểu 460 px, cuộn ngang
  assert.match(home, /const mapW = boxW > 0 \? \(landscape \? \(boxW < 540 \? 560 : boxW\) : boxW < 440 \? 460 : boxW\) : 0;/);
  // vật cản: ô chặng (nặng gấp 2), nhãn chặng theo số dòng của tên, dải tên phần và khung chú thích vẽ sẵn
  assert.match(home, /node: weigh\(boxAt\(x - nodeSize \/ 2 - 8, y - nodeSize \/ 2 - 8, nodeSize \+ 16, nodeSize \+ 21\), 2\),/);
  assert.match(home, /label: boxAt\(lbl, y \+ nodeSize \/ 2 \+ 7, labelW, 24 \+ 15 \* lineCount\(`\$\{st\.order\}\. \$\{st\.title\}`, 12, labelW - 20\)\),/);
  assert.match(home, /stList\.forEach\(\(it\) => blocks\.push\(it\.node, it\.label\)\);/);
  assert.match(home, /const lblLeft = it\.lbl - \(it\.x - nodeSize \/ 2\);/);
  const painted = Object.fromEntries([...home.matchAll(/^ {2}(\d): \[\[[\d.]+, 0, [\d.]+, ([\d.]+)\]/gm)].map((m) => [m[1], Number(m[2])]));
  assert.deepEqual(painted, { 1: 0.095, 2: 0.065, 3: 0.09 }); // dải tên phần vẽ sẵn = BANNER_BOTTOM
  // hòm báu: dời trong tầm gần nửa đoạn nối hai chặng (vạch cong qua hòm không vòng ra ngoài), hòm không đè hòm
  assert.match(home, /const reach = a && b \? Math\.min\(72, Math\.round\(0\.45 \* Math\.hypot\(b\.x - a\.x, b\.y - a\.y\)\)\) : 72;\s*const at = freeSpot\(cx, cy, shape, blocks, inside, \{ reach \}\);\s*blocks\.push\(\.\.\.shape\(at\.x, at\.y\)\.map\(\(k\) => weigh\(k, 3\)\)\);/);
  assert.match(home, /const cSize = chestSize\(box\);/);
  // nhân vật danh hiệu: tính cả nhãn dưới chân, không đè nhau
  assert.match(home, /const pos = rankSpots\[i\];/);
  assert.match(home, /shape, taken, inside, \{ reach: 180 \}\);\s*taken\.push\(\.\.\.shape\(at\.x, at\.y\)\.map\(\(k\) => weigh\(k, 2\)\)\);/);
  assert.doesNotMatch(home, /chibiBox/);
});

test('Khóa học: lời chào nằm trên tranh lớp học, kiểu chữ và ánh kim như tiêu đề bìa trang chủ', () => {
  // 10/12/2026 (người dùng: "cho này vô lên trên … kiểu chữ và hiệu ứng giống trang bìa của trang chủ"): lời chào không còn là tấm chữ dưới dải thảm đỏ
  const classes = read('components', 'portal', 'StudentClasses.tsx');
  const hero = classes.slice(classes.indexOf('testID="catalog-hero"'), classes.indexOf('Dải thảm đỏ viền vàng'));
  assert.match(hero, /testID="catalog-welcome" pointerEvents="none"/);
  assert.match(hero, /<ClassWelcomeTitle size=\{titleSize\} shine=\{!compact\} \/>/);
  assert.match(hero, /<ClassWelcomeSub size=\{subSize\}>Em xem thông tin và chọn lớp của mình ở dưới nhé\.<\/ClassWelcomeSub>/);
  assert.doesNotMatch(classes.slice(classes.indexOf('Dải thảm đỏ viền vàng')), /Chào mừng em đến với lớp học/);
  // tranh để nguyên màu: không phủ lớp màu lên tranh
  assert.doesNotMatch(hero, /rgba\(0, ?0, ?0|backgroundImage|blurRadius/);
  // 11/12/2026: tranh co lại vừa phần trang nhìn thấy để lời chào ở đáy tranh hiện ngay ở màn đầu (cắt tối đa 20 %, trên tối đa 5 %)
  assert.match(classes, /const heroH = Math\.round\(viewH > 0 \? Math\.max\(heroFull \* 0\.8, Math\.min\(heroFull, viewH - 12\)\) : heroFull\);/);
  assert.match(classes, /const heroCropTop = Math\.min\(Math\.round\(heroFull \* 0\.05\), Math\.max\(0, Math\.round\(heroFull - heroH\)\)\);/);
  assert.match(classes, /testID="student-lobby" onLayout=\{\(e\) => \{ const h = Math\.round\(e\.nativeEvent\.layout\.height\); if \(h && Math\.abs\(h - viewH\) > 1\) setViewH\(h\); \}\}/);
  assert.match(hero, /style=\{\{ width: '100%', height: heroH,/);
  assert.match(hero, /style=\{\{ position: 'absolute', left: 0, top: -heroCropTop, width: '100%', height: Math\.round\(heroFull\) \}\}/);
  assert.doesNotMatch(hero, /aspectRatio: 2/);
  const web = read('components', 'hero-title.web.tsx');
  const fn = web.slice(web.indexOf('export function ClassWelcomeTitle'), web.indexOf('export function ClosingTitle'));
  assert.match(fn, /const enabled = shine && !reduce;/);
  assert.match(fn, /fontFamily: FONT\.heavy/);
  // viền: đủ hai lớp sáng của tiêu đề bìa, chèn thêm lớp kem sát nét chữ để đọc được trên nền gỗ của tranh
  assert.match(web, /const WELCOME_HALO = '0 2px 0 rgba\(255, 250, 235, 0\.95\), 0 0 1px #fffaeb, 0 0 2px #fffaeb, 0 0 4px rgba\(255, 250, 235, 0\.95\), 0 0 18px rgba\(255, 255, 255, 0\.9\)';/);
  assert.match(fn, /color: HERO_INK, textShadow: WELCOME_HALO \}\}>/);
  const sub = web.slice(web.indexOf('export function ClassWelcomeSub'), web.indexOf('export function ClosingTitle'));
  assert.match(sub, /fontFamily: FONT\.bold/);
  assert.match(sub, /color: HERO_INK, textShadow: WELCOME_SUB_HALO/);
  assert.match(fn, /<MetallicWord text="Chào mừng em đến với" family=\{FONT\.heavy\} tint=\{HERO_INK\}/);
  assert.match(fn, /<MetallicWord text="lớp học!" family=\{FONT\.heavy\} tint=\{SKY_COURT\.red\}/);
  assert.match(read('components', 'hero-title.tsx'), /export function ClassWelcomeTitle\(\{ size \}: \{ size: number; shine: boolean \}\)/);
  assert.match(read('components', 'hero-title.tsx'), /export function ClassWelcomeSub\(\{ size, children \}: \{ size: number; children: string \}\)/);
});

/**
 * 11/12/2026: đo xê dịch bố cục (Layout Instability API, CPU chậm 4 lần, wt9_tmp/v65/s184_dich_chuyen_hs.cjs) lúc mở từng mục của học sinh:
 * Hồ sơ 0,28 (lúc chờ rộng 1120 rồi 1180), Tin nhắn 0,13 (vòng quay riêng phía trên rồi biến mất, chân trang bị giữ rồi thả), Trợ giúp 0,10
 * (dòng "Không thấy câu trả lời?" hiện trước rồi bị danh sách đẩy xuống), Khóa học 0,08 (tranh lớp học co lại sau onLayout). Sau khi sửa: 0,04 / 0 / 0,05 / 0.
 */
test('tin nhắn của học sinh giống giáo viên (01/01/2027): Hộp thư đến / Đã gửi, tìm, soạn tin nhắn gửi thầy cô, trả lời; dùng chung phần hộp thư với giáo viên', () => {
  const classes = read('components', 'portal', 'StudentClasses.tsx');
  const inbox = classes.slice(classes.indexOf('export const StudentInbox'));
  assert.match(classes, /import \{ ComposeSheet, InboxView, MailRow, MessageView, replyDraft, useMailbox, type Folder \} from '@\/components\/admin\/ShareInbox';/);
  // học sinh tự bấm mở tin nhắn: màn rộng không mở sẵn thư đầu (tin nhắn mới không bị đánh dấu đã đọc khi em chưa xem)
  assert.match(inbox, /const box = useMailbox\(session, \{ start: 'inbox', wide, autoOpen: false, onRead \}\);/);
  for (const id of ['inbox-compose', 'inbox-search', 'inbox-back', 'inbox-list', 'inbox-loading', 'inbox-class-code', 'inbox-join']) assert.ok(inbox.includes(`testID="${id}"`), id);
  assert.ok(inbox.includes('testID={`inbox-folder-${f.id}`}'), 'nút thư mục');
  assert.ok(inbox.includes("testID={view ? 'inbox-view' : 'inbox-pane'}"), 'khung đọc màn rộng');
  assert.match(inbox, /<GameButton icon=\{PenSquare\} title="Soạn tin nhắn" onPress=\{\(\) => box\.compose\(\)\} testID="inbox-compose" \/>/);
  assert.match(inbox, /<InboxView key=\{box\.current!\.key\} m=\{m\} codeCard=\{codeCard\} onReply=\{\(\) => box\.compose\(replyDraft\(m\)\)\} \/>/);
  assert.match(inbox, /<ComposeSheet student session=\{session\} initial=\{box\.draft\} onClose=\{box\.closeCompose\} onSent=\{box\.afterSent\} \/>/);
  assert.match(inbox, /testID=\{`\$\{r\.kind === 'inbox' \? 'inbox' : 'sent'\}-row-\$\{r\.id\}`\}/);
  assert.doesNotMatch(inbox, /learning\.messageInbox|learning\.readMessage/); // tải và đánh dấu đã đọc qua useMailbox
  const box = read('components', 'admin', 'ShareInbox.tsx');
  // học sinh chỉ chọn thầy cô, tối đa 10 người; không có ô gửi kèm mã lớp; hộp thư đến có nút Trả lời (cả giáo viên)
  assert.match(box, /const STUDENT_TABS: Array<\{ value: string; label: string \}> = \[\{ value: 'mine', label: 'Thầy cô của em' \}, \{ value: 'teacher', label: 'Tất cả thầy cô' \}\];/);
  assert.match(box, /export const STUDENT_MAX_TO = 10;/);
  assert.match(box, /if \(student && merged\.length > STUDENT_MAX_TO\) \{ setFull\(true\); return; \}/);
  assert.match(box, /\{student \? null : \(\s*<AdminSelect label="Gửi kèm mã tham gia lớp"/);
  assert.match(box, /useLoad<ClassRow\[\]>\(\(\) => \(student \? Promise\.resolve\(\[\]\) : classroom\.teacherClasses\(session\.token\)\)/);
  assert.match(box, /\{onReply && m\.sender_id \? <Btn icon=\{Reply\} title="Trả lời" tone="giay" onPress=\{onReply\} style=\{\{ alignSelf: 'flex-start' \}\} testID="mail-reply" \/> : null\}/);
  assert.match(box, /onReply=\{\(\) => box\.compose\(replyDraft\(inboxMsg\)\)\}/);
  assert.match(box, /subject: \(\/\^trả lời:\/i\.test\(m\.subject\) \? m\.subject : `Trả lời: \$\{m\.subject\}`\)\.slice\(0, 150\)/);
  assert.match(box, /const selected = open \?\? \(opts\.wide && opts\.autoOpen \? shown\[0\]\?\.key \?\? null : null\);/);
  assert.match(read('types', 'learning.ts'), /sender_id: number \| null; sender_code: string \| null; sender_classes: string \| null;/);
});

test('mở mục của học sinh không xê dịch bố cục: Hồ sơ, Tin nhắn, Trợ giúp, Khóa học', () => {
  const profile = read('components', 'portal', 'StudentProfile.tsx');
  assert.match(profile, /const PROFILE_MAX = 1180;/);
  assert.match(profile, /if \(!home\) return <SagaPage testID="saga-profile" max=\{PROFILE_MAX\}>/);
  assert.match(profile, /<SagaPage testID="saga-profile" max=\{PROFILE_MAX\}>\s*<SagaHeader title="Hồ sơ"/);

  const classes = read('components', 'portal', 'StudentClasses.tsx');
  const inbox = classes.slice(classes.indexOf('export const StudentInbox'));
  assert.match(inbox, /<BlockCard pad=\{0\} style=\{\{ overflow: 'hidden' \}\} testID="inbox-list">\s*\{box\.loading \? \(\s*<View style=\{\{ padding: 24, minHeight: 104,[^}]*\}\} testID="inbox-loading"><BusyContext\.Provider value=\{null\}><Spinner \/><\/BusyContext\.Provider><\/View>/);
  assert.doesNotMatch(inbox, /<View style=\{\[PLATE, \{ alignSelf: 'center' \}\]\}><Spinner \/><\/View>/);

  const help = read('components', 'portal', 'HelpCenter.tsx');
  const faq = help.slice(help.indexOf('const Faq'), help.indexOf('export const HelpCenter'));
  assert.match(faq, /\{data\.data \|\| data\.error \? <InfoNote><Txt size=\{13\}>Không thấy câu trả lời\?/);
  assert.doesNotMatch(help.slice(help.indexOf('export const HelpCenter')), /Không thấy câu trả lời/);

  const catalog = classes.slice(classes.indexOf('export const StudentCatalog'), classes.indexOf('export const StudentInbox'));
  assert.match(catalog, /useLayoutEffect\(\(\) => \{\s*if \(Platform\.OS !== 'web'\) return;[\s\S]*?getScrollableNode[\s\S]*?offsetHeight[\s\S]*?offsetWidth[\s\S]*?\}, \[width, winH\]\);/);
  assert.match(catalog, /<View ref=\{heroRef\} testID="catalog-hero" onLayout=/);
});

// 12/12/2026 (người dùng: "Đổi chỗ này cho màu sáng sủa đi và hiệu ứng khác với background tổng"): cột Mục học tập kiểu bình minh thay màu tán cây
test('cột Mục học tập theo bầu trời của nền (13/12/2026, người dùng: "quá nhạt chưa phù hợp với background tổng"): không còn nền tán cây hay nền bình minh nhạt; vầng sáng trôi chậm chỉ chạy ở mức chuyển động 2', () => {
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  assert.doesNotMatch(ws, /\$\{K\.forestLight\} 0%, \$\{K\.forest\} 46%|backgroundColor: K\.forest,|SIDE_BG/);
  // nền là trời của bậc danh hiệu hiện tại (cùng bảng SKIES với nền mây), viền phải đỏ son chỉ vàng, chân cột có mây trắng
  assert.match(ws, /const sideBg = \(level: number\): string => \{/);
  assert.match(ws, /`linear-gradient\(180deg, \$\{t\.sky\[0\]\} 0%, \$\{t\.sky\[1\]\} 30%, \$\{t\.tiers\[1\]\} 66%, \$\{t\.tiers\[3\]\} 100%\)`/);
  assert.match(ws, /backgroundImage: sideBg\(sky\?\.level \?\? 0\), boxShadow: `inset -3px 0 0 \$\{K\.gold\}`/);
  assert.match(ws, /const sideStill = useDecorGear\('student'\) < 2;/);
  assert.match(ws, /\{WEB \? <DawnGlow still=\{sideStill\} \/> : null\}/);
  assert.match(ws, /<Loop key=\{i\} off=\{still\} sync tick=\{100\} ms=\{g\.ms\}/);
  assert.match(ws, /\{WEB && selected && !sideStill \? \(/);
  assert.match(ws, /bottom: -120, overflow: 'hidden', WebkitMaskImage: GLOW_FADE, maskImage: GLOW_FADE/);
  // tên cột là băng đỏ chữ vàng như thanh đầu; các mục là thẻ trắng đậm trên nền trời
  assert.match(ws, /<Txt f="heavy" size=\{13\} color="#ffe39a" style=\{\{ letterSpacing: 1\.3 \}\}>MỤC HỌC TẬP<\/Txt>/);
  assert.match(ws, /backgroundColor: selected \? '#fffaf0' : pressed \? K\.skySoft : '#ffffff',/);
  assert.doesNotMatch(ws, /backdropFilter|Animated\.loop/);
});

// 13/12/2026 (người dùng gửi 17 ảnh): nhân vật đi theo phụ đề, video hỏi lại câu hỏi mỗi lần xem, xếp diễn biến sai 3 lần thì học lại, mặt trời / trăng theo giờ
test('13/12/2026: nhân vật đi theo câu đang đọc – nhận ra người và địa danh trong câu, nhân vật trên bản đồ đi tới địa danh câu đó nhắc', () => {
  const cast = loadLib('story-cast.ts');
  const codes = (t) => cast.peopleIn(t).map((p) => p.code);
  assert.deepEqual(codes('Năm 1224, vua Lý Huệ Tông đi tu, nhường ngôi cho con gái mới bảy tuổi là Lý Phật Kim, tức vua Lý Chiêu Hoàng.'), ['ly-hue-tong', 'ly-chieu-hoang']);
  assert.deepEqual(codes('Quan Điện tiền Chỉ huy sứ Trần Thủ Độ liền sắp đặt để Chiêu Hoàng kết duyên với cháu mình là Trần Cảnh.'), ['tran-thu-do', 'ly-chieu-hoang', 'tran-thai-tong']);
  assert.deepEqual(codes('Hưng Đạo vương bàn với vua'), ['tran-hung-dao']);
  assert.deepEqual(codes('Chờ mãi không thấy sứ giả trở về, Ngột Lương Hợp Thai nổi giận'), ['ngot-luong-hop-thai']);
  assert.deepEqual(codes('Đất nước dần yên ổn.'), []);
  assert.equal(cast.peopleIn('Ngột Lương Hợp Thai').find(Boolean).side, 'giac');
  assert.deepEqual(cast.placesIn('xua quân theo dọc sông Thao tràn vào Đại Việt; vua chọn Bình Lệ Nguyên để dàn trận', 1).map((p) => p.key), ['song-thao', 'binh-le-nguyen']);
  assert.deepEqual(cast.placesIn('Thoát Hoan rút khỏi Thăng Long về Vạn Kiếp', 3).map((p) => p.key), ['thang-long', 'van-kiep']);
  for (const no of [1, 2, 3]) for (const side of ['ta', 'giac']) { const h = cast.homeOf(side, no); assert.ok(h.x >= 0 && h.x <= 1 && h.y >= 0 && h.y <= 1); }
  // nhân vật chính của tranh chân dung: "vua-tran" là vua của cuộc kháng chiến đó
  assert.equal(cast.personOfArt('vua-tran', 1).code, 'tran-thai-tong');
  assert.equal(cast.personOfArt('vua-tran', 2).code, 'tran-nhan-tong');
  assert.deepEqual(cast.sentencesOf('Câu một. Câu hai! Câu ba?'), ['Câu một.', 'Câu hai!', 'Câu ba?']);
  // 14/12/2026 ("tiếp tục"): tước hiệu và tên khác trong lời kể; tước hiệu đứng một mình chỉ tính theo cuộc kháng chiến của chặng (1258 / 1285 / 1288)
  const inCampaign = (t, no) => cast.peopleIn(t, no).map((p) => p.code);
  assert.deepEqual(codes('Năm 1284, Hốt Tất Liệt phong con trai là Thoát Hoan làm Trấn Nam vương.'), ['hot-tat-liet', 'thoat-hoan']);
  assert.deepEqual(codes('Trấn Nam vương bỏ chạy.'), ['thoat-hoan']);
  assert.deepEqual(codes('Thua hai lần, vua Nguyên tức giận lắm, quyết sang phục thù.'), ['hot-tat-liet']);
  assert.deepEqual(codes('Thái tử Trần Khâm lên ngôi.'), ['tran-nhan-tong']);
  assert.deepEqual(codes('Vua nhường ngôi cho Thái tử Hoảng.'), ['tran-thanh-tong']);
  assert.deepEqual(codes('Thượng hoàng kể rõ thế giặc mạnh, rồi hỏi các cụ: nên hòa hay nên đánh?'), []);
  assert.deepEqual(inCampaign('Thượng hoàng kể rõ thế giặc mạnh, rồi hỏi các cụ: nên hòa hay nên đánh?', 2), ['tran-thanh-tong']);
  assert.deepEqual(inCampaign('Ở Thanh Hóa, Thượng hoàng và vua Nhân Tông nhận tin thắng trận trong niềm vui khôn xiết.', 2), ['tran-thanh-tong', 'tran-nhan-tong']);
  assert.deepEqual(inCampaign('Thượng hoàng và vua Nhân Tông tha tội cho Trần Khánh Dư.', 3), ['tran-thanh-tong', 'tran-nhan-tong', 'tran-khanh-du']);
  assert.deepEqual(inCampaign('Năm 1278, vua Thánh Tông nhường ngôi cho Thái tử Trần Khâm, tức vua Trần Nhân Tông, rồi lên làm Thượng hoàng.', 2), ['tran-thanh-tong', 'tran-nhan-tong']);
  assert.deepEqual(inCampaign('Ông không mang miếu hiệu Thái Tổ mà chỉ là Thái Tông, vì cha ông là Trần Thừa vẫn còn sống và được tôn làm Thượng hoàng.', 1), ['tran-thai-tong']);
  assert.deepEqual(inCampaign('Ngày 24 tháng Chạp, ta cùng Thái tử ngự lâu thuyền từ sông Thiên Mạc ngược lên, đánh vào Đông Bộ Đầu!', 1), ['tran-thanh-tong']);
  assert.deepEqual(inCampaign('Ngày 24 tháng Chạp, ta cùng Thái tử ngự lâu thuyền từ sông Thiên Mạc ngược lên, đánh vào Đông Bộ Đầu!', 2), []);
  assert.deepEqual(inCampaign('Năm ấy, vua Thái Tông nhường ngôi cho Thái tử Hoảng, tức vua Trần Thánh Tông, rồi lên làm Thái thượng hoàng.', 1), ['tran-thai-tong', 'tran-thanh-tong']);
  assert.deepEqual(inCampaign('Thượng hoàng Thánh Tông mời các bô lão về điện Diên Hồng.', 2), ['tran-thanh-tong', 'bo-lao']);
  // chân dung của mọi người trong danh sách đều có hình: ảnh chibi của người dùng hoặc hình vẽ cũ (không rơi về chân dung mặc định)
  const kit = read('components', 'portal', 'SagaKit.tsx');
  const media = read('components', 'portal', 'HallMedia.ts');
  for (const m of read('lib', 'story-cast.ts').matchAll(/P\('([a-z-]+)'/g)) assert.ok(kit.includes(`'${m[1]}': { hat:`) || media.includes(`'${m[1]}': require(`), m[1]);
  // 13/12/2026 (người dùng: "sử dụng ảnh của tôi á là chibi 2D … chứ này đang 3D"): Portrait hiện ảnh chibi khi có; ô nhân vật trong video chỉ cho người có ảnh;
  // ảnh đúng người theo tên ảnh gốc: ba tệp student-hall cũ đặt nhầm tên đã đổi (Thoát Hoan, Trần Thánh Tông, Ô Mã Nhi); 12 nhân vật người dùng gửi thêm cùng ngày
  assert.match(kit, /const chibi = locked \? null : CHIBI_HEAD\[code\];/);
  for (const [code, file] of [['thoat-hoan', 'thoatHoan'], ['tran-thanh-tong', 'tranThanhTong'], ['o-ma-nhi', 'oMaNhi'], ['tran-thai-tong', 'vuaTran'], ['ngot-luong-hop-thai', 'tuongNguyenMong'], ['tran-quang-khai', 'tranQuangKhai'], ['tran-nhat-duat', 'tranNhatDuat'], ['yet-kieu', 'yetKieu']]) assert.ok(media.includes(`'${code}': HALL_ART.${file},`), code);
  for (const [key, file] of [['tranThanhTong', 'tran-thanh-tong.png'], ['thoatHoan', 'thoat-hoan.png'], ['oMaNhi', 'o-ma-nhi.png'], ['tranQuangKhai', 'tran-quang-khai.webp'], ['tranNhatDuat', 'tran-nhat-duat.webp'], ['yetKieu', 'yet-kieu.webp']]) {
    assert.ok(media.includes(`${key}: require('@/assets/student-hall/${file}')`), key);
    assert.ok(fs.existsSync(path.join(root, 'assets', 'student-hall', file)), file);
  }
  for (const old of ['tran-quang-khai.png', 'tran-nhat-duat.png', 'yet-kieu.png']) assert.ok(!fs.existsSync(path.join(root, 'assets', 'student-hall', old)), old);
  const twelve = ['ly-hue-tong', 'ly-chieu-hoang', 'le-phu-tran', 'tran-quang-khai', 'tran-nhat-duat', 'yet-kieu', 'pham-ngu-lao', 'nguyen-khoai', 'ngo-quyen', 'a-truat', 'toa-do', 'hot-tat-liet'];
  for (const code of ['tran-thu-do', 'tran-thai-tong', 'tran-thanh-tong', 'tran-nhan-tong', 'tran-hung-dao', 'tran-khanh-du', 'ngot-luong-hop-thai', 'thoat-hoan', 'o-ma-nhi', ...twelve]) {
    assert.ok(fs.existsSync(path.join(root, 'assets', 'cast', `${code}.png`)), code);
    assert.ok(media.includes(`'${code}': require('@/assets/cast/${code}.png')`), code);
  }
  // lần 4 cùng ngày: 12 ảnh có tên người dùng gửi thêm (Linh Từ … Trình Bằng Phi) – mọi người trong lời kể đều có ảnh đầu; chỉ ba người dùng ảnh đại diện không có ảnh toàn thân
  const more = ['linh-tu', 'tran-nhat-hieu', 'ha-bong', 'do-khac-chung', 'do-hanh', 'tran-ich-tac', 'thanh-cat-tu-han', 'mong-kha', 'triet-triet-do', 'truong-van-ho', 'pham-tiep', 'trinh-bang-phi'];
  for (const code of more) {
    assert.ok(fs.existsSync(path.join(root, 'assets', 'cast', `${code}.png`)), code);
    assert.ok(fs.existsSync(path.join(root, 'assets', 'student-hall', `${code}.webp`)), code);
  }
  const block = (name) => { const from = media.indexOf(`export const ${name}`); return media.slice(from, media.indexOf('\n};', from)); };
  const heads = block('CHIBI_HEAD'), fulls = block('CHIBI_FULL');
  for (const code of [...twelve, ...more]) assert.ok(new RegExp(`'${code}': (HALL_ART\\.[a-zA-Z]+|require\\('@/assets/student-hall/${code}\\.webp'\\))`).test(fulls), code);
  for (const m of read('lib', 'story-cast.ts').matchAll(/P\('([a-z-]+)'/g)) {
    assert.ok(heads.includes(`'${m[1]}':`), `ảnh đầu: ${m[1]}`);
    assert.ok(fulls.includes(`'${m[1]}':`) || ['bo-lao', 'tran-binh-trong', 'tran-quoc-toan'].includes(m[1]), `ảnh toàn thân: ${m[1]}`);
  }
  // 14 thẻ của Bộ thẻ đều có ảnh chibi
  for (const code of ['le-phu-tran', 'tran-thu-do', 'tran-thai-tong', 'tran-quoc-toan', 'tran-thanh-tong', 'tran-binh-trong', 'tran-nhat-duat', 'tran-quang-khai', 'tran-nhan-tong', 'pham-ngu-lao', 'tran-khanh-du', 'nguyen-khoai', 'tran-hung-dao', 'ngo-quyen']) assert.ok(media.includes(`'${code}': require(`), code);
  assert.doesNotMatch(read('lib', 'story-cast.ts'), /'tuongNguyenMong'|'tranNhatDuat'|'yetKieu'/);
  const castSrc = read('components', 'portal', 'SagaCast.tsx');
  // ảnh người được nhắc (CastChips): lời thoại trận đánh, thẻ kiến thức ở trang kết quả; câu hỏi của quiz, trang xem lại và Thách đấu chỉ hiện người có đúng tên trong câu (không lộ đáp án qua tước hiệu)
  assert.match(castSrc, /\(!exact \|\| text\.includes\(p\.name\)\)/);
  const learnSrc = read('components', 'portal', 'SagaLearn.tsx');
  for (const re of [/<CastChips text=\{shown\.prompt\} size=\{28\} exact /, /<CastChips text=\{item\.prompt\} size=\{30\} exact testID=\{`quiz-q-/, /<CastChips text=\{item\.prompt\} size=\{30\} exact testID=\{`quiz-review-/, /<CastChips text=\{`\$\{card\.title\}\. \$\{card\.body\}`\}/]) assert.match(learnSrc, re);
  assert.match(read('components', 'portal', 'TopDownGameScreen.tsx'), /<CastChips text=\{say\.text\} skip=\{say\.who\}/);
  assert.match(castSrc, /peopleIn\(text, campaignNo\)\.filter\(\(p\) => p\.code !== skip && hasHead\(p\)\)\.slice\(0, 2\)/);
  // mọi nơi hiện ảnh theo lời kể đều biết chặng thuộc cuộc kháng chiến nào (tước hiệu đứng một mình); câu hỏi (exact) thì không cần
  assert.equal((castSrc.match(/peopleIn\(text, campaignNo\)/g) || []).length, 4);
  assert.doesNotMatch(castSrc, /peopleIn\(text\)/);
  assert.match(read('components', 'portal', 'TopDownGameScreen.tsx'), /max=\{compact \? 2 : 3\} campaignNo=\{chapter\.campaignNo\} testID="vn-cast"/);
  assert.match(learnSrc, /size=\{34\} max=\{4\} campaignNo=\{campaignNo\} testID="summary-card-cast"/);
  assert.equal((read('components', 'portal', 'SagaStoryVideo.tsx').match(/<CastCameos [^\n]*campaignNo=\{campaignNo\} \/>/g) || []).length, 2);
  assert.match(read('components', 'portal', 'SagaOrder.tsx'), /<CastCameos [^\n]*campaignNo=\{campaignNo\} \/>/);
  // trang về Trần Quang Khải / Trần Nhật Duật / Yết Kiêu hiện ảnh đúng người (ảnh người dùng gửi thêm)
  const orderSrc = read('components', 'portal', 'SagaOrder.tsx');
  assert.match(orderSrc, /'tran-quang-khai': HALL_ART\.tranQuangKhai, 'tran-khanh-du': HALL_ART\.tranKhanhDu, 'tran-nhat-duat': HALL_ART\.tranNhatDuat,/);
  assert.match(orderSrc, /'yet-kieu': HALL_ART\.yetKieu,/);
  // trang chân dung: Rồng Con sát mép phải, chân dung tròn xếp cột ở khoảng trống giữa nhân vật và Rồng Con – không bị che
  const videoSrc = read('components', 'portal', 'SagaStoryVideo.tsx');
  assert.match(videoSrc, /dragonBox = \{ left: W - size - Math\.round\(W \* 0\.015\), top: Math\.max\(Math\.round\(H \* 0\.16\), 54\), size \};\n      const bandL = figLeft \+ cw \+ 8, bandW = Math\.max\(0, dragonBox\.left - 8 - bandL\);/);
  assert.match(videoSrc, /<CastCameos text=\{cueNow\} size=\{badge\} still=\{still\} skip=\{lead\?\.code\} stack width=\{bandW\}/);
  // video và bản đọc dùng chung: trang chân dung đổi nhân vật toàn thân, tranh cảnh có chân dung tròn, bản đồ có nhân vật đi
  const video = read('components', 'portal', 'SagaStoryVideo.tsx');
  const order = read('components', 'portal', 'SagaOrder.tsx');
  for (const src of [video, order]) for (const x of ['<CastFigure person=', '<CastMap text=', '<CastCameos text=', 'useCastLead(']) assert.ok(src.includes(x), x);
  assert.match(order, /<PageText text=\{cur\.text\} mark=\{mark\} sentences=\{sentences\} now=\{readCue\}/);
});

test('13/12/2026: bước 1 – bỏ dòng nguồn và dòng "Rồng Con và lời kể là phần sáng tạo"; video hỏi lại câu hỏi mỗi lần xem, chưa xem xong không tua vượt; phần nhỏ của bước bấm được; luôn qua Nhận nhiệm vụ → câu cá', () => {
  const video = read('components', 'portal', 'SagaStoryVideo.tsx');
  const order = read('components', 'portal', 'SagaOrder.tsx');
  const steps = read('components', 'portal', 'SagaSteps.tsx');
  for (const src of [video, order]) { assert.doesNotMatch(src, /Nguồn: \{story\.source\}/); assert.doesNotMatch(src, /story\.fiction/); }
  // câu đã đúng lần trước vẫn được hỏi lại ở lần xem này (máy chủ chấm lại, không đổi điểm lần đầu); xem lại từ đầu thì hỏi lại từ đầu
  assert.match(order, /if \(first\?\.ok\) \{ if \(again\[c\.id\]\) out\[c\.id\] = again\[c\.id\]; \} else if \(first\) out\[c\.id\] = first;/);
  assert.match(order, /answers=\{viewAnswers\} onAnswer=\{answer\} watched=\{watched\} who=\{session\.user\.id\}/);
  // chưa có sao (hoặc đang học lại) thì chỉ xem lại đoạn đã xem; chương đã xem nhớ riêng từng học sinh
  assert.match(video, /const free = watched && !relearn;/);
  assert.match(video, /const reachKey = \(who: number, code: string, relearn: boolean\): string => `donga_story_reach_\$\{who\}_\$\{code\}\$\{relearn \? '_hl' : ''\}`;/);
  // phần nhỏ của bước 1 bấm được (vùng chạm 44 px); phần chưa tới thì khóa
  assert.match(steps, /<Pressable onPress=\{can \? x\.onPress : undefined\} disabled=\{!can\} accessibilityRole="tab" testID=\{`order-part-\$\{x\.key\}`\}/);
  assert.match(steps, /flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingHorizontal: 6,/);
  assert.match(order, /\{ key: 'cau', label: 'Câu gợi ý', done: runDone, now: phase === 'fish' \|\| phase === 'bag', locked: !\(stamped \|\| ql\?\.done === true \|\| casts\.length > 0\), onPress: openFish \}/);
  // xem xong luôn sang Nhận nhiệm vụ rồi câu cá; đã làm từ trước thì có thêm nút bỏ qua sang bước 2
  assert.match(order, /<GameButton title="Nhận nhiệm vụ" icon=\{Stamp\} size="lg" onPress=\{\(\) => \{ setStamped\(false\); setPhase\('order'\); \}\}/);
  assert.match(order, /\{ql\?\.done \? <GameButton title="Bỏ qua, sang bước 2"/);
  // xếp diễn biến: sai đủ 3 lần thì lượt dừng, học lại
  const line = read('components', 'portal', 'SagaTimeline.tsx');
  assert.match(line, /export const TIMELINE_MAX = 3;/);
  assert.match(line, /if \(res\.finished\?\.failed\) \{ play\('lose'\); failed\.current\?\.\(res\.finished\); return; \}/);
  assert.match(video, /testID="story-relearn" accessibilityRole="alert"/);
  const svc = fs.readFileSync(path.join(root, '..', 'backend', 'src', 'saga', 'saga.service.ts'), 'utf8');
  assert.match(svc, /const TIMELINE_MAX_MISTAKES = 3;/);
  assert.match(svc, /if \(this\.storyIn\(look, stage\.id\)\.relearn\?\.timeline\) throw new ConflictException\('Em sai 3 lần rồi\./);
});

test('13/12/2026: nền trời theo giờ của máy – sáng mặt trời lề trái lên dần, chiều lề phải xuống dần, tối trăng tròn sáng; không chạy hoạt ảnh (máy yếu, điện thoại đều nhẹ)', () => {
  const sky = loadLib('cloud-sky.ts');
  const at = (h, m = 0) => sky.skyClock(new Date(2026, 11, 13, h, m));
  assert.deepEqual([at(6).body, at(6).side, at(6).part], ['sun', 'left', 'sang']);
  assert.ok(at(6).rise < at(9).rise && at(9).rise < at(11, 59).rise);
  assert.deepEqual([at(12, 30).body, at(12, 30).side, at(12, 30).part], ['sun', 'right', 'trua']);
  assert.ok(at(13).rise > at(16).rise && at(16).rise > at(18).rise);
  assert.deepEqual([at(16).part, at(20).body, at(20).side, at(20).part, at(3).body, at(3).side], ['chieu', 'moon', 'left', 'toi', 'moon', 'right']);
  for (const p of ['sang', 'trua', 'chieu', 'toi']) assert.match(sky.DAY_LIGHT[p].disc, /^#[0-9a-f]{6}$/);
  const cs = read('components', 'portal', 'CloudSky.tsx');
  assert.match(cs, /timer = setInterval\(tick, 60_000\);/);
  assert.match(cs, /testID="sky-moon"/);
  assert.match(cs, /testID="sky-night"/);
  assert.doesNotMatch(cs, /Animated\.loop|data:image|url\(/);
  // mặt trời nằm cao trên tầng mây xa; trang có cột Mục học tập thì mặt trời / trăng ở trong cột (luôn thấy, kể cả trang bản đồ rộng)
  assert.match(cs, /cy: h \* \(0\.115 - 0\.055 \* clock\.rise\)/);
  assert.match(cs, /const disc = inset === 0;/);
  assert.match(cs, /export function SideSky\(\{ width, height \}: \{ width: number; height: number \}\) \{/);
  for (const id of ['side-sky', 'side-moon', 'side-sun']) assert.ok(cs.includes(`testID="${id}"`), id);
  const ws = read('components', 'portal', 'StudentWorkspace.tsx');
  assert.match(ws, /\{WEB && Math\.max\(220, height - 170\) >= 50 \+ nav\.length \* 63 \+ 25 \+ SIDE_SKY_H \? <SideSky width=\{sideW - 22\} height=\{SIDE_SKY_H\} \/> : null\}/);
});

test('14/12/2026 (người dùng: trận đánh "cứ lag suốt khi nhân vật đọc trò chuyện… vô diễn biến xong cứ bị lag map"): chữ chạy, thanh trận và khung vẽ không làm việc thừa mỗi khung hình', () => {
  const screen = read('components', 'portal', 'TopDownGameScreen.tsx');
  const canvas = read('components', 'portal', 'TopDownCanvas.web.tsx');
  // chữ chạy của lời thoại nằm riêng trong TypeLine: 30 ms một lần chỉ vẽ lại dòng chữ, không vẽ lại cả màn trận đánh
  assert.match(screen, /const TypeLine = React\.memo\(\(\{ text, full, size, lineHeight, onDone \}/);
  assert.equal((screen.match(/const \[shown, setShown\]/g) || []).length, 1);
  const typeLine = screen.indexOf('const TypeLine = React.memo(');
  assert.ok(screen.indexOf('const [shown, setShown]') > typeLine && screen.indexOf('const [shown, setShown]') - typeLine < 400);
  assert.match(screen, /const typed = Boolean\(say\) && \(calm \|\| typedKey === sayKey\);/);
  // thanh máu / đếm quân / việc tiếp theo chỉ đổi khi số, chữ đổi; nút trên thanh và khung vẽ giữ nguyên khi màn trận vẽ lại
  assert.match(screen, /setHud\(\(p\) => \(p\.hp === h\.hp && p\.maxHp === h\.maxHp && p\.count === h\.count && p\.target === h\.target && p\.task === h\.task \? p : h\)\);/);
  assert.match(screen, /onHudTick=\{onHudTick\}/);
  assert.match(screen, /const BarBtn = React\.memo\(/);
  for (const t of ['onPress={openWeapon}', 'onPress={openMap}', 'onPress={openBook}']) assert.ok(screen.includes(t), t);
  assert.match(canvas, /export const TopDownCanvas = React\.memo\(BattleCanvas\);/);
  for (const t of ['const HudTip = React.memo(', 'const StrikeBtn = React.memo(', 'const SkillBtn = React.memo(', '<StrikeBtn onPress={strike} />', 'onPress={act} />']) assert.ok(canvas.includes(t), t);
  // khung vẽ phụ giữ trên bộ nhớ thường: máy mất ngữ cảnh card đồ họa thì tranh nền vẽ sẵn không thành màu đen
  assert.match(canvas, /const KEEP: CanvasRenderingContext2DSettings = \{ willReadFrequently: true \};/);
  assert.ok((canvas.match(/getContext\('2d', KEEP\)/g) || []).length >= 5);
  assert.ok(canvas.includes("getContext('2d', { ...KEEP, alpha: false })"));
  assert.equal((canvas.match(/getContext\('2d'\)/g) || []).length, 1);
  // góc tối và tranh nền vẽ sẵn rồi dán; dải màu tạo một lần rồi dùng lại; nhãn trên tranh vẽ sẵn cả bóng mờ
  assert.match(canvas, /g\.drawImage\(vig, 0, 0, view\.w, view\.h\);/);
  assert.match(canvas, /paintBg\(z, \(jx - view\.x\) \* z, \(jy - view\.y\) \* z\);/);
  assert.match(canvas, /g\.drawImage\(bgArt, Math\.round\(ox\), Math\.round\(oy\)\);/);
  const shadow = canvas.slice(canvas.indexOf('const softShadow = '), canvas.indexOf('const softShadow = ') + 400);
  assert.match(shadow, /glow\(radial\(`shadow-/);
  assert.doesNotMatch(shadow, /createRadialGradient/);
  assert.match(canvas, /const pins = new Map</);
  assert.match(canvas, /g\.drawImage\(art, x - w \/ 2 - PIN_PAD, y - h - PIN_PAD,/);
  // khung trận bị bảng chọn kế / câu hỏi che thì vẽ cách một khung hình
  assert.match(canvas, /if \(odd\) \{ owe \+= dt; return; \}/);
});

test('01/01/2027: video "Rồng Con kể chuyện" có nút Toàn màn hình (phím F) – toàn màn hình của trình duyệt, trình duyệt không cho thì khung phủ kín trang', () => {
  const video = read('components', 'portal', 'SagaStoryVideo.tsx');
  // nút ở thanh điều khiển (chỉ web), đổi chữ khi đang toàn màn hình; đang trả lời câu hỏi / làm phần cuối vẫn có nút thoát
  assert.match(video, /label=\{fs \? 'Thoát toàn màn hình' : 'Toàn màn hình'\} onPress=\{toggleFull\} testID="video-fullscreen"/);
  assert.match(video, /\{fs \? <IconBtn icon=\{Minimize2\} label="Thoát toàn màn hình" onPress=\{exitFull\} testID="video-fullscreen" active \/> : null\}/);
  // cả khung video và thanh điều khiển vào toàn màn hình (phần tử gốc story-video), có tiền tố webkit cho Safari máy tính
  assert.match(video, /<View testID="story-video" ref=\{rootRef\} style=\{fs \? FULL_STYLE\[full\] : undefined\}>/);
  assert.match(video, /typeof el\.requestFullscreen === 'function' \? el\.requestFullscreen\(\) : el\.webkitRequestFullscreen\?\.\(\)/);
  assert.ok(video.includes("document.addEventListener('fullscreenchange', onChange);") && video.includes("document.addEventListener('webkitfullscreenchange', onChange);"));
  // Safari trên iPhone không cho phần tử thường vào toàn màn hình: khung phủ kín trang, trang phía sau không cuộn
  assert.match(video, /if \(!el \|\| !fsNative\(el\)\) \{ setFull\('fake'\); return; \}/);
  assert.match(video, /fake: \{ position: 'fixed', left: 0, top: 0, right: 0, bottom: 0, zIndex: 3000,/);
  assert.match(video, /if \(full === 'fake'\) body\.style\.overflow = 'hidden';/);
  // khung 16:9 lớn nhất vừa màn hình, chừa chỗ cho thanh điều khiển
  assert.match(video, /const frameW = fs && vp\.w \? Math\.floor\(Math\.min\(vp\.w, Math\.max\(280, \(\(vp\.h - ctrlH\) \* 16\) \/ 9\)\)\) : 0;/);
  // phím F bật / tắt, Esc thoát khung phủ; đọc từng trang, xem xong hay rời trang thì tự thoát
  assert.match(video, /if \(\(k === 'f' \|\| k === 'F'\) && status !== 'poster'\) \{ toggleFull\(\); return; \}/);
  assert.match(video, /if \(k === 'Escape' && fullRef\.current === 'fake'\) \{ exitFull\(\); return; \}/);
  assert.match(video, /const read = \(\): void => \{ exitFull\(\); onRead\(\); \};/);
  assert.match(video, /onPress=\{read\} testID="video-read"/);
  assert.match(video, /if \(watched && !wasWatched\.current && fullRef\.current !== 'off'\) exitFull\(\);/);
  assert.match(video, /useEffect\(\(\) => \(\) => \{ if \(fullRef\.current === 'native'\) \{ fsExit\(\); unlockTurn\(\); \} \}, \[\]\);/);
});

test('01/01/2027: cả 13 chặng đủ bốn bước – năm chặng trước không có trận nay có trận trên tranh (kiểu topdown, migration 118), bước 3 là trận bắt buộc như các chặng khác', () => {
  const types = read('types', 'saga.ts');
  assert.match(types, /export type BattleMode = 'tactics' \| 'bachdang' \| 'topdown';/);
  assert.match(types, /has_battle: boolean; battle_mode: BattleMode \| null;/);
  assert.match(types, /battle: \{ title: string; mode: BattleMode; best: number; stars: number; tries: number; won: boolean \} \| null;/);
  // bước 3 luôn mở game 2D trên tranh (không mở trận theo lượt kiểu cũ), nên chặng kiểu topdown không cần màn riêng
  assert.match(read('components', 'portal', 'SagaPlay.tsx'), /const \[legacyMode\] = useState\(false\);/);
  // thẻ bước 3: chặng có trận thì ghi tên trận (và số sao khi đã thắng), chỉ chặng không có trận mới ghi "không bắt buộc"
  assert.ok(read('components', 'portal', 'SagaHome.tsx').includes("${d.battle?.won ? ` · ${d.battle.stars} sao` : d.battle ? '' : ' · không bắt buộc'}"));
  assert.match(read('components', 'portal', 'SagaSteps.tsx'), /if \(n === 3\) return s\.battle === 'none' \? \(s\.practice === 'done' \? 'optional' : 'locked'\) : s\.battle;/);
  // qua quiz tổng: chặng có trận (chưa hoàn thành) thì nút sang bước 3
  const learn = read('components', 'portal', 'SagaLearn.tsx');
  assert.match(learn, /const noBattle = detail\.data\?\.steps\.battle === 'none';/);
  assert.match(learn, /title=\{completed \|\| noBattle \? 'Sang bước 4: Xem kết quả' : 'Sang bước 3: Vào trận đánh'\}/);
});

test('02/01/2027: bỏ ghi chú Thang trợ giúp ở Cửa hàng, "Đang có" thống nhất, trang phục chọn là mặc, giáo viên và học sinh có tab Đăng nhập và bảo mật như quản trị', () => {
  // bỏ chú thích để chỉ xét chữ hiện ra
  const code = (...p) => read(...p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const shop = code('components', 'portal', 'StudentQuestsShop.tsx');
  const screen = code('components', 'portal', 'TopDownGameScreen.tsx');
  const order = code('components', 'portal', 'SagaOrder.tsx');
  // 1) không còn ô ghi chú thang trợ giúp ở tab Hỗ trợ của Cửa hàng
  assert.ok(!shop.includes('shop-aid-ladder'));
  assert.ok(!shop.includes('Thang trợ giúp khi làm bài quiz tổng'));
  assert.ok(!shop.includes('bí thì dùng bậc nhẹ trước'));
  // 2) "Em đang có" và "đang có" giữa câu đổi thành một cách ghi: "Đang có"
  for (const [name, s] of [['Cửa hàng', shop], ['bảng Chuẩn bị vào trận', screen], ['câu cá', order]]) assert.doesNotMatch(s, /[Ee]m đang có|[·(] đang có/, name);
  // lời báo của máy chủ khi thiếu vàng, Binh thư, mảnh thẻ cũng ghi "Đang có"
  for (const f of [['saga', 'saga.service.ts'], ['battle', 'war-cards.service.ts']]) assert.doesNotMatch(code('..', 'backend', 'src', ...f), /[Ee]m đang có/, f[1]);
  assert.match(code('..', 'backend', 'src', 'saga', 'saga.service.ts'), /Chưa đủ vàng: cần \$\{price\} vàng\. Đang có \$\{gold\} vàng/);
  assert.match(shop, /line: `Đang có \$\{it\.qty \?\? 0\} cái\.`/);
  assert.match(shop, /· Đang có \$\{num\(gold\)\} vàng`\}/);
  assert.match(screen, /· Đang có \{gold === null \? '…' : fmt\(gold\)\} vàng/);
  assert.match(order, /Đã cất vào Kho đồ · Đang có \{qty\}/);
  // 3) bấm trang phục đã có là mặc ngay (máy chủ lưu), chưa có thì hỏi mua rồi mặc luôn; vị tướng trong trận mặc đúng bộ đó ở cả 13 chặng
  assert.match(screen, /const pickOutfit = useCallback\(\(o: ShopItem\) => \{\n    if \(!o\.owned\)/);
  assert.match(screen, /setOutfitCode\(o\.code\);/);
  assert.match(screen, /title=\{buy\.kind === 'weapon' \? 'Mua và cầm' : 'Mua và mặc'\}/);
  assert.match(read('components', 'portal', 'TopDownCanvas.web.tsx'), /heroCell\(live\.current\.outfitCode\)/);
  assert.doesNotMatch(read('lib', 'tran-costumes.ts'), /details|basis/);
  // 5) tab Đăng nhập và bảo mật (xác thực hai lớp) cho cả bốn vai trò, lời khuyên theo vai trò
  const profile = read('components', 'profile.tsx');
  assert.match(profile, /export const AccountSecurity: React\.FC<\{ session: Session \}>/);
  assert.match(profile, /em báo thầy cô để quản trị trường tắt giúp/);
  assert.match(profile, /quản trị trường có thể tắt giúp bạn/);
  assert.match(profile, /Nên bật cho tài khoản quản trị\./);
  assert.ok(!read('components', 'admin', 'PlatformOps.tsx').includes('export const AccountSecurity'));
  const work = read('components', 'admin', 'AdminWorkspace.tsx');
  assert.match(work, /import \{ AccountSecurity, ProfileSheet \} from '@\/components\/profile';/);
  assert.match(work, /\n\s*<AccountSecurity session=\{session\} \/>\r?\n/);
  assert.doesNotMatch(work, /role === 'root_admin' \|\| role === 'school_admin'\) \? <AccountSecurity/);
  for (const f of ['StudentWorkspace.tsx', 'StudentProfile.tsx']) assert.match(read('components', 'portal', f), /<AccountSecurity session=\{session\} \/>/, f);
  // trang đăng nhập của trường (học sinh, giáo viên, quản trị trường) đã có bước nhập mã
  assert.match(read('components', 'school-login.tsx'), /if \('two_factor' in result\) \{/);
  // quản trị tắt giúp khi mất cả thiết bị lẫn mã dự phòng
  const sheet = read('components', 'admin', 'AccountSheet.tsx');
  assert.match(sheet, /testID="acc-2fa-reset"/);
  assert.match(sheet, /platformApi\.twoFactorReset\(token, u\.id\)/);
  assert.match(read('api', 'platformApi.ts'), /export const twoFactorReset = \(token: string, userId: number\) => apiRequest<\{ reset: boolean \}>\(`\$\{base\}\/2fa\/users\/\$\{userId\}`, \{ token, method: 'DELETE' \}\);/);
  // máy chủ: mọi vai trò dùng được; quản trị trường chỉ tắt giúp giáo viên, học sinh của trường
  const twofa = fs.readFileSync(path.join(root, '..', 'backend', 'src', 'platform', 'twofa.service.ts'), 'utf8');
  assert.match(twofa, /const ELIGIBLE = \['root_admin', 'school_admin', 'teacher', 'student'\];/);
  assert.match(twofa, /target\.school_id !== actor\.school_id\) throw new ForbiddenException/);
  const ctrl = fs.readFileSync(path.join(root, '..', 'backend', 'src', 'platform', 'platform.controller.ts'), 'utf8');
  assert.match(ctrl, /@Post\('2fa\/setup'\) @Roles\('student', 'teacher', 'school_admin', 'root_admin'\)/);
  assert.match(ctrl, /@Delete\('2fa\/users\/:id'\) @Roles\('school_admin', 'root_admin'\)/);
});
