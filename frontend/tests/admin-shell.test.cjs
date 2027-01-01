// Khung chung của cổng quản trị tổng, quản trị trường và giáo viên (AdminWorkspace): cùng ngôn ngữ thiết kế với trang chủ, có dòng bản quyền như trang đăng nhập,
// không còn thanh "Quản trị tổng · Toàn hệ thống". Thành phần React Native không nạp được trong Node nên kiểm tra mã nguồn.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');
const shell = read('components', 'admin', 'AdminWorkspace.tsx');
const kit = read('components', 'admin', 'kit.tsx');

test('đã xóa thanh vai trò và phạm vi ("Quản trị tổng · Toàn hệ thống", "Bạn quản lý mọi trường")', () => {
  for (const gone of ['admin-scope', 'Toàn hệ thống', 'Bạn quản lý mọi trường', 'Bạn chỉ truy cập dữ liệu của trường này', 'ShieldCheck', 'schoolCount']) {
    assert.ok(!shell.includes(gone), `AdminWorkspace còn ${gone}`);
  }
  assert.ok(!read('components', 'admin', 'RootAdmin.tsx').includes('schoolCount'));
});

test('tên trường (quản trị trường, giáo viên, học sinh) chuyển lên đường dẫn trang ở thanh đầu để không mất thông tin', () => {
  // mục nằm trong nhóm (vd. Quản lý / Học sinh) thì đường dẫn ghi cả tên nhóm; từ 16/11/2026 trang học sinh dùng chung khung này ("Học sinh / Chiến dịch")
  assert.match(shell, /const trail = \[schoolName, `\$\{role === 'teacher' \? 'Giáo viên' : role === 'student' \? 'Học sinh' : 'Quản trị'\} \/ \$\{activeGroup \? `\$\{activeGroup\.label\} \/ ` : ''\}\$\{label\}`\]\.filter\(Boolean\)\.join\(' · '\);/);
  assert.match(shell, /numberOfLines=\{1\} style=\{\{ flex: 1 \}\}>\{trail\}<\/Txt>/);
});

test('cùng ngôn ngữ thiết kế với trang chủ: nền giấy dó có hoa văn, thanh đầu viên thuốc nổi, nút Đăng xuất tối bo tròn', () => {
  assert.match(shell, /backgroundColor: c\.logoPaper \}, WRAP_PRETTY\]\}>\s*<PatternOverlay opacity=\{0\.075\} \/>/);
  assert.match(shell, /testID="admin-topbar" style=\{\[\{[^\]]*borderRadius: 999, borderWidth: 1, borderColor: c\.bienXanh, backgroundColor: c\.kinhDac/);
  assert.match(shell, /backdropFilter: 'blur\(10px\)'/);
  assert.match(shell, /testID="admin-logout"[^\n]*backgroundColor: pressed \? c\.logoInk : c\.den[^\n]*borderRadius: 999|borderRadius: 999, backgroundColor: pressed \? c\.logoInk : c\.den/);
  // thanh bên bo góc nổi trên máy tính, ngăn kéo toàn chiều cao trên điện thoại; không lộ thanh cuộn ở mép bo
  assert.match(shell, /wide \? \{ width: 232, marginLeft: 16, marginBottom: 12, borderRadius: 20, overflow: 'hidden' \} : \{ width: 260, height: '100%' \}/);
  assert.match(shell, /<ScrollView showsVerticalScrollIndicator=\{false\}/);
});

test('dòng bản quyền giống trang đăng nhập nằm ở chân khung, ngoài vùng cuộn', () => {
  assert.match(shell, /<Txt testID="admin-copyright" f="body" size=\{11\} color=\{c\.muc3\} center[^>]*>© 2026 · Bản quyền thuộc quản lý Đông A<\/Txt>/);
  assert.ok(read('components', 'login-layout.tsx').includes('© 2026 · Bản quyền thuộc quản lý Đông A'), 'chữ ở trang đăng nhập đã đổi: cập nhật lại cho khớp');
  assert.ok(shell.indexOf('{children}') < shell.indexOf('admin-copyright'));
});

test('tiêu đề trang quản trị: hai nửa đều nhau như trang chủ (nửa đầu đậm mực, nửa sau nghiêng đỏ), chia theo cụm từ; mọi trang dùng chung PageHeader', () => {
  const header = kit.slice(kit.indexOf('export const PageHeader'), kit.indexOf('export const Page:'));
  assert.match(header, /const \[head, tail\] = splitTitle\(title\);/);
  assert.match(header, /<Txt f="displayHeavy" size=\{26\} color=\{c\.logoInk\} accessibilityRole="header" style=\{\[\{ lineHeight: 34 \}, WRAP_BALANCE\]\}>\{head\}\{tail \? ' ' : ''\}\{tail \? <Txt f="serifItalic" size=\{26\} color=\{c\.logoRed\} style=\{\{ lineHeight: 34 \}\}>\{tail\}<\/Txt> : null\}<\/Txt>/);
  assert.ok(!header.includes('words[words.length - 1]'), 'không còn tách riêng chữ cuối');
  // trang Thống kê hệ thống có tiêu đề riêng, cùng kiểu: "Thống kê | hệ thống"
  const dash = read('components', 'admin', 'SystemDashboard.tsx');
  assert.match(dash, /accessibilityRole="header" style=\{\{ lineHeight: 28 \}\}>Thống kê <Txt f="serifItalic" size=\{22\} color=\{c\.logoRed\} style=\{\{ lineHeight: 28 \}\}>hệ thống<\/Txt><\/Txt>/);
  // chữ phải xuống dòng thì chia đều hai dòng, không để lẻ một từ (web)
  assert.match(kit, /export const WRAP_BALANCE = \(Platform\.OS === 'web' \? \{ textWrap: 'balance' \} : null\) as object;/);
  assert.match(kit, /<Txt f="semibold" size=\{14\} numberOfLines=\{2\} style=\{WRAP_BALANCE\}>\{main\}<\/Txt>/);
  // khung quản trị đặt text-wrap: pretty ở gốc (thuộc tính được kế thừa) để mọi đoạn chữ không còn dòng cuối chỉ có một từ lẻ
  assert.match(shell, /const WRAP_PRETTY = \(Platform\.OS === 'web' \? \{ textWrap: 'pretty' \} : null\)/);
  assert.match(shell, /testID="admin-workspace" style=\{\[\{ flex: 1, backgroundColor: c\.logoPaper \}, WRAP_PRETTY\]\}/);
});

test('cột bảng đủ rộng để tên thường gặp không phải xuống dòng: "Thành phố Hồ Chí Minh", "Quản trị viên trường học"', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  assert.match(admin, /key: 'city', filter: f_city, label: 'Tỉnh \/ thành', flex: 1\.4,/);
  assert.match(admin, /key: 'role', filter: f_role, label: 'Vai trò', flex: 1\.5,/);
  // 26/12/2026: nhãn ô "Chỉ số tổng quan" (thay đồng hồ) một dòng, ngắn (≤ 18 chữ) nên vừa ô hẹp nhất; ô gọn luôn cao bằng nhau (27/12: "Tiến độ Hành trình", "Điểm quiz tổng")
  assert.match(read('components', 'admin', 'DashboardSummary.tsx'), /<Txt size=\{z\.label\} f="semibold" color=\{c\.muc2\} numberOfLines=\{1\} style=\{\{ flexShrink: 1 \}\}>\{label\}<\/Txt>/);
  // ô số liệu gọn ở cửa sổ 1240–1400 px bỏ ô biểu tượng để nhãn không bị cắt thành "Hoạt động hôm …"
  assert.match(read('components', 'admin', 'DashboardMetric.tsx'), /const showIcon = width >= 1400 \|\| width < 1240;/);
});

test('thu nhỏ vừa đủ: trang hẹp lại, thanh tìm kiếm và khung lọc có giới hạn rộng, hộp nhập liệu hai cột, nút chuyển trang gọn, hộp hồ sơ chia tab', () => {
  // nội dung trang không trải hết màn hình lớn
  assert.match(kit, /gap: 16, maxWidth: 1120, width: '100%', alignSelf: 'center'/);
  // thanh tìm kiếm + Bộ lọc và khung lọc
  assert.match(kit, /accessibilityRole="search" style=\{\{ flex: 1, minWidth: 260, maxWidth: 520, minHeight: 44,/);
  assert.match(kit, /testID="filter-panel" style=\{\{ alignSelf: 'flex-start', width: '100%', maxWidth: 680,/);
  assert.match(kit, /maxWidth: flex > 1 \? 360 : 280/);
  // hộp nhập liệu: ô ngắn xếp hai cột, ô dài/tùy biến/chọn nhiều chiếm cả hàng; hộp rộng giới hạn 720 px
  assert.match(kit, /const full = Boolean\(f\.render\) \|\| f\.type === 'textarea' \|\| f\.type === 'multi';/);
  assert.match(kit, /flexBasis: full \? '100%' : 240/);
  assert.match(kit, /panelStyle=\{wide \? \{ maxWidth: 720 \} : undefined\}/);
  // nút chuyển trang gọn, nằm giữa
  assert.match(kit, /minWidth: 34, height: 34, paddingHorizontal: 10, borderRadius: 999/);
  assert.match(kit, /testID="pager"[^\n]*justifyContent: 'center'/);
  // hộp Hồ sơ cá nhân: hẹp 520 px, tab Thông tin / Đăng nhập và bảo mật khi có phần bảo mật, giữ cả hai tab trong bộ nhớ
  const profile = read('components', 'profile.tsx');
  assert.match(profile, /panelStyle=\{\{ maxWidth: 520 \}\}/);
  assert.match(profile, /label: 'Thông tin' \}, \{ value: 'security', label: 'Đăng nhập và bảo mật' \}/);
  assert.match(profile, /display: tab === 'info' \? 'flex' : 'none'/);
  assert.match(profile, /display: tab === 'security' \? 'flex' : 'none'/);
  assert.match(profile, /<Avatar name=\{user\.full_name\} uri=\{user\.avatar_url\} size=\{56\} \/>/);
});

test('bộ lọc kiểu Excel: nút mũi tên ở tiêu đề từng cột mở danh sách giá trị; thanh tìm kiếm chỉ còn ô tìm và nút Xóa lọc ở màn rộng', () => {
  // cột nhận bộ lọc, tiêu đề cột có nút, nút mở danh sách đặt ngay dưới nút bằng Modal (không bị bảng cắt)
  assert.match(kit, /Bộ lọc của cột: hiện nút mũi tên ở tiêu đề cột \(kiểu Excel\)/);
  assert.match(kit, /filter\?: SearchFilter;/);
  assert.match(kit, /\{col\.filter \? <ColumnFilter filter=\{col\.filter\} \/> : null\}/);
  assert.match(kit, /ref\.current\?\.measureInWindow\(\(x, y, w, h\) => setAnchor/);
  assert.match(kit, /<Modal transparent visible animationType="none" onRequestClose=\{close\}/);
  for (const id of ['col-filter-menu', 'col-filter-search', 'col-filter-${filter.key}-option-', 'testID={`col-filter-${filter.key}`}']) assert.ok(kit.includes(id), id);
  // chọn một giá trị rồi đóng; dòng đầu của mỗi danh sách là "Tất cả" (giá trị rỗng) để bỏ lọc; danh sách dài (hơn 8 giá trị) có ô tìm
  assert.match(kit, /filter\.onChange\(o\.value\); close\(\);/);
  assert.match(kit, /filter\.options\.length > 8/);
  // đang lọc: nút đỏ có phễu; bảng rỗng do lọc vẫn giữ tiêu đề để bỏ lọc được
  assert.match(kit, /backgroundColor: on \? c\.logoRed/);
  assert.match(kit, /const filterable = table && columns\.some\(\(col\) => col\.filter\);/);
  assert.match(kit, /if \(!rows\.length && !filterable\) return <EmptyState/);
  // màn rộng: không còn nút "Bộ lọc" và khung lọc trong thanh tìm kiếm; màn hẹp (danh sách thẻ không có tiêu đề cột) vẫn có
  assert.match(kit, /const inHeader = width >= TABLE_MIN_WIDTH;/);
  assert.match(kit, /\{filters\.length && !inHeader \? \(/);
  assert.match(kit, /\{!inHeader && open && filters\.length \? \(/);
  assert.match(kit, /Xóa lọc \(\{active\.length\}\)/);
  // các bảng dùng bộ lọc cột: trường, người dùng, yêu cầu hỗ trợ, nhật ký thao tác, nhật ký đăng nhập (18/11/2026: bỏ tab Lỗi hệ thống; mỗi cột nhật ký lọc theo giá trị cụ thể)
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  const ops = read('components', 'admin', 'PlatformOps.tsx');
  for (const [src, col, f] of [[admin, 'city', 'city'], [admin, 'status', 'active'], [admin, 'role', 'role'], [admin, 'school', 'school'], [ops, 'from', 'role'], [ops, 'status', 'status'], [ops, 'who', 'actor'], [ops, 'what', 'action'], [ops, 'time', 'date'], [ops, 'res', 'ok'], [ops, 'portal', 'portal'], [ops, 'device', 'device']]) {
    assert.ok(src.includes(`key: '${col}', filter: f_${f}, `), `${col} ← f_${f}`);
  }
});

test('menu quản trị tổng: Thống kê hệ thống đứng đầu rồi Trường học, Người dùng; các mục còn lại giữ nguyên thứ tự; mở trang là Thống kê', () => {
  const root = read('components', 'admin', 'RootAdmin.tsx');
  const ids = [...root.slice(root.indexOf('const NAV'), root.indexOf('type Tab')).matchAll(/id: '(\w+)'/g)].map((m) => m[1]);
  // Mật khẩu tài khoản (13/11/2026) ngay sau Người dùng. Mục "Hành trình Đông A" thêm ngày 15/11 đã xóa hẳn theo yêu cầu 16/11/2026.
  assert.deepEqual(ids, ['stats', 'schools', 'users', 'passwords', 'notices', 'logs', 'faq', 'support']);
  assert.match(root, /usePortalTab<Tab>\('stats', navLeaves<Tab>\(NAV\)\.map/);
  // nhóm "Quản lý" giống quản trị trường (14/11/2026): Trường học, Người dùng, Mật khẩu tài khoản
  assert.match(root, /\{ group: 'manage', label: 'Quản lý', icon: FolderCog, items: \[\s*\{ id: 'schools'[^\n]*\n\s*\{ id: 'users'[^\n]*\n\s*\{ id: 'passwords'[^\n]*\n\s*\] \}/);
});

test('thống kê hệ thống: một trang tổng quan vừa một màn hình, khung Chỉ số tổng quan theo khoảng ngày chọn trên lịch; số liệu thực từ API; cửa sổ nhỏ thì xếp chồng và cuộn', () => {
  const dash = read('components', 'admin', 'SystemDashboard.tsx');
  const panels = read('components', 'admin', 'DashboardPanels.tsx');
  assert.match(read('components', 'admin', 'AnalyticsAdmin.tsx'), /export const SystemStats: React\.FC<\{ session: Session \}> = \(\{ session \}\) => <SystemDashboard session=\{session\} \/>;/);
  // một khoảng ngày chung (chọn nhanh hoặc chọn trên lịch, 26/12/2026) cho biểu đồ, AI, khung Chỉ số tổng quan và danh sách "Cần chú ý"
  for (const call of ['api.systemOverview(token)', 'api.usage(token, granularity, undefined, { from, to })', 'api.aiUsage(token, days, { from, to })', 'api.summary(token, { from, to })']) assert.ok(dash.includes(call), call);
  assert.match(dash, /const \{ range, bar \} = useDashboardRange\('dashboard'\);/);
  // 26/12/2026: bỏ tỉ lệ "Nội dung xuất bản" (nội dung học sinh học nay nằm trong migration) và sáu đồng hồ nửa vòng
  assert.ok(!dash.includes('api.systemContent(token)'));
  assert.doesNotMatch(dash, /<DashboardGauge |moreGauges|gaugeArea|\[7, 14, 30\]/);
  // hàng chỉ số + biểu đồ chuyển tab + khung Chỉ số tổng quan; hàng biểu đồ co giãn theo chiều cao cửa sổ
  for (const id of ['dashboard-metrics', 'dashboard-summary', 'dashboard-tab-${t.value}', 'dashboard-users-trend', 'dashboard-learning-trend', 'dashboard-ai-trend']) assert.ok(dash.includes(id), id);
  assert.match(dash, /<DashboardSummary id="dashboard-summary" data=\{summary\.data\} loading=\{summary\.loading\} wide=\{wide\} onDetail=\{setDetail\} \/>/);
  assert.match(dash, /<DashboardDetailSheet session=\{session\} kind=\{detail\} period=\{\{ from, to \}\} onClose=/);
  // 27/12/2026: hàng biểu đồ cao tối thiểu 256, khung Chỉ số tổng quan rộng hơn (biểu đồ 2 : khung 1,5) cho hai ô và ba dòng "Cần chú ý"
  assert.match(dash, /flexGrow: 1, flexShrink: 0, flexBasis: 256, maxHeight: 560/);
  assert.match(dash, /<Card flat pad=\{12\} style=\{\{ flex: wide \? 2 : undefined, minWidth: 0/);
  assert.match(dash, /contentContainerStyle=\{\{ flexGrow: 1, padding: 10/);
  assert.match(dash, /flexDirection: wide \? 'row' : 'column'/);
  // 18/11/2026: bốn thẻ tóm tắt cũ thay bằng bảng theo từng trường; bấm từng ô số liệu mở danh sách cụ thể; biểu đồ cột số nguyên, không còn trung bình trượt
  for (const card of ['RolesCard', 'ContentCard', 'UsageCard', 'AiCard']) assert.ok(!dash.includes(`<${card} `), card);
  // 11/12/2026: danh sách trường do trang tải, trang chờ có danh sách rồi mới vẽ (bảng về sau làm hàng biểu đồ co lại)
  assert.match(dash, /<SchoolsCard list=\{schools\} \/>/);
  assert.match(dash, /onPress=\{\(\) => setDetail\('students'\)\}/);
  assert.match(dash, /<TrendChart bars compact[^\n]*id="dashboard-users-trend"/);
  assert.doesNotMatch(dash, /rollingAverage|Trung bình 7 ngày/);
  for (const id of ['dashboard-roles', 'dashboard-content']) assert.ok(panels.includes(`testID="${id}"`), id);
  // 27/12/2026: thẻ sử dụng học tập và thẻ trợ lý AI (token, chi phí, tư liệu) chỉ trang "Sử dụng và AI" cũ dùng, đã bỏ cùng trang đó
  for (const card of ['UsageCard', 'AiCard']) assert.ok(!panels.includes(`export function ${card}`), card);
  // 27/12/2026 (lần 5): đồng hồ nửa vòng cuối cùng (tab Kết quả của Thống kê trường) đã bỏ, thành phần DashboardGauge xóa hẳn
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'components', 'admin', 'DashboardGauge.tsx')));
  assert.ok(!panels.includes('export function ResultsCard'));
  // biểu đồ gọn: số liệu mốc đang chọn là một dòng phía trên, không phủ lên biểu đồ
  const trend = read('components', 'admin', 'TrendChart.tsx');
  assert.match(trend, /compact\?: boolean; chartHeight\?: number/);
  assert.match(trend, /\{point && !compact && <View pointerEvents="none"/);
});

test('quản trị trường học: Thống kê trường đứng đầu menu, gộp Báo cáo; bỏ Trò chơi hóa, Mô phỏng và mini-game, Game thẻ tướng, Nghiên cứu, Khảo sát, Hành trình mẫu, AI Tutor', () => {
  const school = read('components', 'admin', 'SchoolAdmin.tsx');
  const ids = [...school.slice(school.indexOf('const NAV'), school.indexOf('type Tab')).matchAll(/id: '(\w+)'/g)].map((m) => m[1]);
  // 19/11/2026: thêm "Phân công giáo viên" (assign) ngay dưới Lớp học
  assert.deepEqual(ids, ['stats', 'school', 'teachers', 'students', 'classes', 'assign', 'passwords', 'notices', 'logs', 'help']);
  // 27/12/2026: bỏ "Duyệt nội dung" (giáo viên chia sẻ vào kho trường, đề kiểm tra giữa kỳ / cuối kỳ); giáo viên tự tổ chức phòng thi có mã PIN
  assert.doesNotMatch(school, /ShareInbox|tab === 'review'|label: 'Duyệt nội dung'/);
  // 14/11/2026: xóa hẳn Kho lịch sử, Bài học, Ngân hàng câu hỏi, Bộ đề khỏi quản trị trường (dữ liệu giữ); 27/12/2026 giáo viên cũng bỏ Ngân hàng câu hỏi
  for (const gone of ['HistoryManager', 'LessonManager', 'QuestionBank', 'QuizManager']) assert.doesNotMatch(school, new RegExp(gone), gone);
  for (const file of ['HistoryManager.tsx', 'LessonManager.tsx']) assert.ok(!require('node:fs').existsSync(require('node:path').join(__dirname, '..', 'components', 'admin', file)), file);
  assert.doesNotMatch(read('components', 'portal', 'TeacherApp.tsx'), /QuestionBank/);
  const labels = [...school.slice(school.indexOf('const NAV'), school.indexOf('type Tab')).matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
  for (const gone of ['Báo cáo', 'Trò chơi hóa', 'Mô phỏng và mini-game', 'Game thẻ tướng', 'Nghiên cứu', 'Khảo sát', 'Hành trình mẫu', 'AI Tutor']) assert.ok(!labels.includes(gone), gone);
  for (const file of ['GameAdmin.tsx', 'AiAdmin.tsx', 'BattleAdmin.tsx', 'WarAdmin.tsx', 'ResearchAdmin.tsx']) assert.ok(!require('node:fs').existsSync(require('node:path').join(__dirname, '..', 'components', 'admin', file)), file);
  assert.doesNotMatch(read('components', 'admin', 'PlatformComms.tsx'), /SurveyManager/);
  assert.match(school, /usePortalTab<Tab>\('stats', navLeaves<Tab>\(NAV\)\.map/);
  // nhóm "Quản lý" (14/11/2026): bấm Quản lý thì hiện Giáo viên, Học sinh, Lớp học, Mật khẩu tài khoản; giữ vị trí cũ sau Trường và năm học
  assert.match(school, /\{ id: 'school'[^\n]*\n[^\n]*\n\s*\{ group: 'manage', label: 'Quản lý', icon: FolderCog, items: \[\s*\{ id: 'teachers'[^\n]*\n\s*\{ id: 'students'[^\n]*\n\s*\{ id: 'classes'[^\n]*\n[^\n]*\n\s*\{ id: 'assign'[^\n]*\n\s*\{ id: 'passwords'[^\n]*\n\s*\] \},\s*\{ id: 'notices'/);
  const shell = read('components', 'admin', 'AdminWorkspace.tsx');
  assert.match(shell, /testID=\{`admin-nav-group-\$\{entry\.group\}`\} accessibilityRole="button"/);
  assert.match(shell, /accessibilityState=\{\{ expanded: isOpen \}\}/);
  assert.match(shell, /const expanded = \(g: NavGroup<T>\) => groups\[g\.group\] \?\? g\.items\.some\(i => i\.id === active\);/); // nhóm chứa trang đang mở thì mở sẵn
  assert.match(school, /\{ id: 'stats' as const, label: 'Thống kê trường', icon: ChartColumn \}/);
  assert.match(school, /\{tab === 'stats' \? <SchoolReports session=\{session\} schoolName=\{school\?\.name\} \/>/);
  // Thống kê trường gộp Báo cáo: Tổng quan là trang thống kê một màn hình, các phần báo cáo chi tiết chọn bằng thanh tab
  const reports = read('components', 'admin', 'AnalyticsAdmin.tsx');
  assert.match(reports, /\{part === 'overview' \? <SchoolDashboard session=\{session\} schoolName=\{schoolName\} years=\{yearList\} \/>/);
  // 14/11/2026: hai tab Sử dụng và AI gộp thành một dashboard; 27/12/2026: gọi theo tên mục của trang học sinh "Trợ lý học tập"
  assert.match(reports, /\{ value: 'overview', label: 'Tổng quan' \}, \{ value: 'classes', label: 'Lớp và học sinh' \}, \{ value: 'results', label: 'Kết quả' \}, \{ value: 'usage', label: 'Sử dụng và Trợ lý học tập' \}\];/);
});

test('Thống kê trường (14/11/2026, làm lại 27/12/2026): Lớp và học sinh = bảng theo từng lớp, Kết quả, Sử dụng và Trợ lý học tập = ba câu hỏi; chọn học kỳ / năm học; chỉ xuất PDF; tải lâu thì báo và cho thử lại', () => {
  const reports = read('components', 'admin', 'AnalyticsAdmin.tsx');
  const teacher = read('components', 'admin', 'AnalyticsTeacher.tsx');
  const kit = read('components', 'admin', 'ReportKit.tsx');
  // các tab dùng chung năm học của trường để chọn nhanh Học kỳ 1, Học kỳ 2, Cả năm học
  assert.match(reports, /adminApi\.listYears\(session\.token\)/);
  assert.match(reports, /part === 'classes' \? <ClassOverview session=\{session\} years=\{yearList\} schoolName=\{schoolName\} \/>/);
  assert.match(reports, /part === 'results' \? <ResultsDashboard session=\{session\} years=\{yearList\} schoolName=\{schoolName\} \/>/);
  assert.match(reports, /: <UsageDashboard session=\{session\} schoolName=\{schoolName\} years=\{yearList\} \/>/);
  // 27/12/2026: chọn khoảng ngày trên lịch như Tổng quan (quản trị trường có Học kỳ 1, Học kỳ 2, Cả năm học; giáo viên chỉ 7 / 30 / 90 ngày và lịch)
  assert.match(teacher, /const \{ range, bar \} = useDashboardRange\('class', years, !teacher\);/);
  assert.match(reports, /const \{ range, bar \} = useDashboardRange\('usage', years, true\);/);
  assert.match(teacher, /const \{ range, bar \} = useDashboardRange\('results', years, true\);/);
  const range = read('components', 'admin', 'SystemDashboard.tsx');
  for (const label of ["'Học kỳ 1'", "'Học kỳ 2'", "'Cả năm học'", "'7 ngày'", "'30 ngày'", "'90 ngày'"]) assert.ok(range.includes(label), label);
  // 27/12/2026 (lần 5): bộ chọn cũ (Tất cả / Tùy chọn) bỏ cùng tab Kết quả cũ; không còn đồng hồ nửa vòng
  for (const src of [teacher, reports, kit]) assert.doesNotMatch(src, /usePeriodPicker|<DashboardGauge |\bgrade\(/);
  // bố cục dashboard: tiêu đề hai nửa, hàng chỉ số, biểu đồ + đồng hồ, các thẻ, bảng
  assert.match(kit, /const \[head, tail\] = splitTitle\(title\);/);
  // "Lớp và học sinh" / "Thống kê lớp" (27/12/2026, "quá chi tiết rồi và cũng không hiểu gì"): một bảng theo từng lớp, bấm lớp mở danh sách học sinh
  for (const id of ['class-overview', 'class-open-${r.id}', 'class-students', 'class-students-summary', 'class-student-mail-${s.id}']) assert.ok(teacher.includes(id), id);
  for (const label of ["label: 'Sĩ số'", "label: 'Đang học'", "label: 'Tiến độ Hành trình'", "label: 'Điểm quiz tổng'", "label: 'Cần chú ý'", "label: 'Học gần nhất'", "label: 'Ghi chú'", 'Không ai cần nhắc', 'em dưới 5 điểm', 'em chưa học']) assert.ok(teacher.includes(label), label);
  assert.match(teacher, /const levelOf = \(score: number\) => \(score >= 8 \? 'Tốt' : score >= 6\.5 \? 'Khá' : score >= 5 \? 'Đạt' : 'Chưa đạt'\);/);
  for (const id of ['class-metrics', 'class-gauges', 'class-distribution', 'class-topics', 'class-support', 'class-compare', 'class-stages', 'class-top', 'class-roster']) assert.ok(!teacher.includes(id), `đã bỏ ${id}`);
  // "Kết quả" (27/12/2026, lần 5, "làm lại tab kết quả đi"): ba câu hỏi, bảng có hạng theo điểm quiz tổng; không còn đồng hồ "Sôi nổi / Cần thúc đẩy", điểm phần trăm, thẻ Nổi bật
  for (const id of ['results-groups', 'results-by-${o.value}', 'results-school', 'results-verdict', 'results-stages', 'results-stage-${x.id}', 'results-items', 'results-item-${h.id}']) assert.ok(teacher.includes(id), id);
  for (const label of ['1. Lớp nào học tốt, lớp nào cần giúp?', '2. Chặng nào học sinh còn yếu?', '3. Câu nào học sinh hay trả lời sai?', "label: 'Từng lớp'", "label: 'Theo khối'", "label: 'Theo giáo viên'", "label: 'Số em theo mức'"]) assert.ok(teacher.includes(label), label);
  for (const id of ['results-metrics', 'results-compare', 'results-gauges', 'results-highlights', 'results-table', 'results-classes', 'Sôi nổi', 'Cần thúc đẩy', 'Tỉ lệ đúng']) assert.ok(!teacher.includes(id), `đã bỏ ${id}`);
  // "Sử dụng và Trợ lý học tập" (27/12/2026, "quá là khó hiểu"): ba câu hỏi, gọi các bước theo trang học sinh; không còn đồng hồ, token, hạn mức, tư liệu
  for (const id of ['usage-attendance', 'usage-facts', 'usage-attendance-trend', 'usage-activity', 'usage-step-${s.key}', 'usage-duels', 'usage-live', 'usage-assistant', 'usage-ai-refused']) assert.ok(reports.includes(id), id);
  for (const label of ['1. Học sinh có vào học đều không?', '2. Học sinh đã làm gì?', '3. Trợ lý học tập', "'Nghe kể chuyện'", "'Làm bài quiz tổng'", "'Vào trận đánh'", "'Hoàn thành chặng'", '"Thách đấu"', '"Thi cùng lớp"', 'chỉ đếm, không hiện nội dung câu hỏi']) assert.ok(reports.includes(label), label);
  assert.doesNotMatch(reports, /<AiCard |<UsageCard |<DashboardGauge |Hạn mức|Token đã dùng|Tư liệu được hỏi nhiều|usage-gauges/);
  // xuất báo cáo: lớp, kết quả, sử dụng và AI — chỉ PDF (14/11/2026 bỏ xuất Excel ở cổng quản trị trường)
  // 11/12/2026: nút Xuất PDF có mặt (tắt) ngay lúc danh sách lớp còn đang tải, để hàng nút không nhảy xuống dòng khi lớp về
  assert.match(teacher, /pdf=\{\(\) => api\.exportClassesOverview\(token, 'pdf', \{ from, to \}\)\} pdfReady=\{!!d && rows\.length > 0\}/);
  assert.match(teacher, /<DownloadButton title="Tải báo cáo PDF của lớp" fetchBlob=\{\(\) => api\.exportClass\(token, row\.id, 'pdf', \{ from, to \}\)\}/);
  assert.match(teacher, /pdf=\{\(\) => api\.exportResults\(token, by, 'pdf', \{ from, to \}\)\} pdfReady=\{!!d\}/);
  assert.match(reports, /pdf=\{\(\) => api\.exportUsage\(token, 'pdf', \{ from, to \}\)\}/);
  for (const src of [teacher, reports, kit]) assert.doesNotMatch(src, /'xlsx'|Xuất Excel/);
  const analyticsApi = read('api', 'analyticsApi.ts');
  assert.match(analyticsApi, /`\$\{base\}\/usage\/export\$\{qs\(\{ format, \.\.\.p \}\)\}`/);
  for (const route of ['/classes/overview$', '/classes/overview/export$', '/classes/${id}/students$', '/usage/overview$']) assert.ok(analyticsApi.includes(route), route);
  // tải lâu (máy chủ khởi động) thì báo rõ và có nút Thử lại, không chỉ "Đang tải…"
  assert.match(kit, /Máy chủ đang khởi động hoặc đang bận/);
  for (const src of [teacher, reports]) assert.match(src, /<SlowNote loading=/);
  // giáo viên: trang tổng quan "Thống kê lớp" riêng (27/12/2026, lần 10), dùng chung bảng các lớp và bảng học sinh của lớp
  assert.doesNotMatch(teacher, /TeacherAnalytics/);
  // tên trợ lý theo trang học sinh ("Trợ lý học tập") ở mọi trang thống kê của quản trị tổng, quản trị trường và giáo viên (27/12/2026)
  for (const f of ['AnalyticsAdmin.tsx', 'AnalyticsTeacher.tsx', 'TeacherDashboard.tsx', 'SystemDashboard.tsx', 'SchoolDashboard.tsx', 'DashboardSummary.tsx', 'DashboardDetail.tsx', 'DashboardPanels.tsx', 'AiTeacher.tsx']) {
    assert.ok(!read('components', 'admin', f).includes('Tiểu Tướng'), `${f} gọi là Trợ lý học tập`);
  }
  assert.ok(read('components', 'admin', 'SystemDashboard.tsx').includes("{ value: 'ai', label: 'Trợ lý học tập' }"));
});

test('Thống kê lớp của giáo viên (27/12/2026, lần 10, "cần làm chi tiết và rõ hơn nè như cái tổng quan á"): bố cục trang Tổng quan, chọn một lớp, bấm số liệu xem tên học sinh', () => {
  const app = read('components', 'portal', 'TeacherApp.tsx');
  const page = read('components', 'admin', 'TeacherDashboard.tsx');
  const detail = read('components', 'admin', 'DashboardDetail.tsx');
  const analyticsApi = read('api', 'analyticsApi.ts');
  assert.match(app, /import \{ openClassStats, TeacherDashboard \} from '@\/components\/admin\/TeacherDashboard';/);
  assert.match(app, /tab === 'analytics' \? <TeacherDashboard session=\{session\} \/>/);
  // như Thống kê trường: tiêu đề hai nửa, khoảng ngày trên lịch, hàng chỉ số hiện tại, biểu đồ chuyển tab kèm khung Chỉ số tổng quan, bảng cuối trang
  assert.match(page, /splitTitle\('Thống kê lớp'\)/);
  assert.match(page, /const \{ range, bar \} = useDashboardRange\('teacher'\);/);
  for (const id of ['teacher-dashboard', 'teacher-classes', 'teacher-class-all', 'teacher-class-${r.id}', 'teacher-metrics', 'metric-classes', 'metric-class', 'metric-students', 'metric-active-today',
    'metric-active-7', 'teacher-chart', 'teacher-tab-${t.value}', 'teacher-users-trend', 'teacher-learning-trend', 'teacher-ai-trend', 'teacher-class-table', 'teacher-class-students',
    'teacher-class-back', 'teacher-class-students-summary', 'teacher-refresh']) assert.ok(page.includes(id), id);
  for (const label of ["label: 'Học sinh'", "label: 'Học tập'", "label: 'Trợ lý học tập'", '"Lớp phụ trách"', '"Lớp đang xem"', '"Học hôm nay"', '"Học 7 ngày qua"', 'Tất cả lớp']) assert.ok(page.includes(label), label);
  assert.match(page, /<DashboardSummary id="teacher-summary" data=\{d\?\.summary \?\? null\} loading=\{stale\} wide=\{wide\} onDetail=\{setDetail\}/);
  assert.match(read('components', 'admin', 'DashboardSummary.tsx'), /noStudents = 'Trường chưa có học sinh'/);
  // dùng chung bảng các lớp và bảng học sinh với "Lớp và học sinh" của quản trị trường
  assert.match(page, /<ClassOverviewTable rows=\{rows\} stages=\{stages\} teacher onOpen=\{\(r\) => pick\(r\.id\)\} \/>/);
  assert.match(page, /<ClassStudentsTable list=\{list\}/);
  // số liệu của các lớp đang phụ trách hoặc một lớp; danh sách tên chỉ có học sinh của phạm vi đó, bấm tên mở hồ sơ
  assert.match(analyticsApi, /`\$\{base\}\/classes\/summary\$\{qs\(\{ \.\.\.p, class_id: classId \?\? undefined \}\)\}`/);
  assert.ok(detail.includes('/api/analytics/classes/details?kind='));
  assert.match(page, /classScope=\{\{ classId, label: scopeLabel \}\} onPerson=\{setProfile\}/);
  // xuất PDF: một lớp là báo cáo của lớp, tất cả lớp là bảng theo từng lớp; không có Excel, không có đồng hồ nửa vòng
  assert.match(page, /api\.exportClass\(token, one\.id, 'pdf', \{ from, to \}\)/);
  assert.match(page, /api\.exportClassesOverview\(token, 'pdf', \{ from, to \}\)/);
  assert.doesNotMatch(page, /'xlsx'|Xuất Excel|<DashboardGauge /);
});

test('quản trị trường (14/11/2026): không còn nút xuất Excel nào, chỉ xuất PDF; Nhập từ Excel và file mẫu để nhập vẫn giữ', () => {
  const people = read('components', 'admin', 'SchoolPeople.tsx');
  const classes = read('components', 'admin', 'SchoolClasses.tsx');
  assert.match(people, /<DownloadButton title="Xuất PDF" fetchBlob=\{\(\) => api\.downloadFile\(token, `\/api\/admin\/\$\{kind\}\/export\?/);
  assert.match(people, /filename=\{`danh_sach_\$\{teacher \? 'giao-vien' : 'hoc-sinh'\}_\$\{year\?\.label \?\? 'moi-nam-hoc'\}_hoc-ky-\$\{year \? semester : 'ca-nam'\}\.pdf`\}/);
  // mọi trang của cổng quản trị trường: không có nút tải file .xlsx nào ngoài file mẫu để nhập
  const pages = ['SchoolAdmin.tsx', 'SchoolPeople.tsx', 'SchoolClasses.tsx', 'PasswordList.tsx', 'SchoolYears.tsx', 'PlatformComms.tsx', 'PlatformOps.tsx', 'SchoolDashboard.tsx', 'AnalyticsAdmin.tsx', 'AnalyticsTeacher.tsx', 'ReportKit.tsx'];
  for (const file of pages) {
    const src = read('components', 'admin', file);
    assert.doesNotMatch(src, /Xuất Excel/, file);
    for (const m of src.matchAll(/<DownloadButton [^\n]*/g)) assert.doesNotMatch(m[0], /\.xlsx/, `${file}: ${m[0].slice(0, 80)}`);
  }
  assert.match(people, /title="Nhập từ Excel"/);
  assert.match(classes, /title="Xếp lớp từ Excel"/);
});

test('trang Thống kê trường: cùng bố cục một màn hình với Thống kê hệ thống, cùng bộ chọn khoảng ngày và khung Chỉ số tổng quan, tiêu đề hai nửa đều nhau', () => {
  const dash = read('components', 'admin', 'SchoolDashboard.tsx');
  const panels = read('components', 'admin', 'DashboardPanels.tsx');
  for (const call of ['api.schoolOverview(token)', 'api.usage(token, granularity, undefined, { from, to })', 'api.aiUsage(token, days, { from, to })', 'api.summary(token, { from, to })']) assert.ok(dash.includes(call), call);
  // 26/12/2026: thêm mốc Học kỳ 1 / Học kỳ 2 / Cả năm học từ năm học của trường; bỏ sáu đồng hồ và số liệu kết quả theo khối chỉ dùng cho đồng hồ
  assert.match(dash, /const \{ range, bar \} = useDashboardRange\('school', years, true\);/);
  assert.ok(!dash.includes("api.results(token, 'grade')"));
  assert.doesNotMatch(dash, /<DashboardGauge |moreGauges|gaugeArea|\[7, 14, 30\]/);
  for (const id of ['school-metrics', 'school-summary', 'school-tab-${t.value}', 'school-users-trend', 'school-learning-trend', 'school-ai-trend']) assert.ok(dash.includes(id), id);
  assert.match(dash, /<DashboardSummary id="school-summary" data=\{summary\.data\} loading=\{summary\.loading\} wide=\{wide\} onDetail=\{setDetail\} \/>/);
  assert.match(dash, /<DashboardDetailSheet session=\{session\} kind=\{detail\} period=\{\{ from, to \}\} onClose=/);
  assert.match(dash, /flexGrow: 1, flexShrink: 0, flexBasis: 256, maxHeight: 560/);
  assert.match(dash, /<Card flat pad=\{12\} style=\{\{ flex: wide \? 2 : undefined, minWidth: 0/);
  assert.match(dash, /const \[titleHead, titleTail\] = splitTitle\('Thống kê trường'\);/);
  // bốn thẻ: cơ cấu người dùng (chỉ giáo viên và học sinh), kết quả theo khối, sử dụng, trợ lý AI không có chi phí
  // 18/11/2026: như Thống kê hệ thống – bốn thẻ tóm tắt thay bằng bảng theo từng lớp, bấm ô số liệu mở danh sách
  for (const card of ['RolesCard', 'ResultsCard', 'UsageCard', 'AiCard']) assert.ok(!dash.includes(`<${card} `), card);
  assert.match(dash, /<ClassesCard list=\{classes\} \/>/);
  assert.match(dash, /onPress=\{\(\) => setDetail\('classes'\)\}/);
  assert.ok(!panels.includes('testID="school-results"')); // 27/12/2026: thẻ kết quả theo khối (không trang nào dùng từ 18/11/2026) xóa cùng kiểu số liệu cũ của tab Kết quả
  assert.match(panels, /newUsers != null \?/);
});

test('quản trị trường học theo quản trị tổng: bộ lọc kiểu Excel ở tiêu đề cột cho giáo viên, học sinh, lớp học, bộ đề và hành trình', () => {
  const read2 = (f) => read('components', 'admin', f);
  const want = {
    // 19/11/2026: Khối / Lớp chọn ở ô chọn cạnh Năm học, Học kỳ (member-grade, member-class-filter), cột không còn nút lọc riêng
    'SchoolPeople.tsx': ["key: 'status', filter: f_active", "key: 'stt', filter: f_stt", 'testID="member-grade"', 'testID="member-class-filter"'],
    // 19/11/2026: khối chọn ở ô chọn (class-grade) như trang Giáo viên / Học sinh
    'SchoolClasses.tsx': ['testID="class-grade"', "key: 'status', filter: f_active"],
    'QuizManager.tsx': ["key: 'scope', filter: f_store"],
    'JourneyManager.tsx': ["key: 'campaign', filter: f_campaign", "key: 'scope', filter: f_store"],
  };
  for (const [file, parts] of Object.entries(want)) {
    const src = read2(file);
    for (const part of parts) assert.ok(src.includes(part), `${file}: ${part}`);
    assert.ok(src.includes('<SearchFilterBar '), `${file} dùng thanh tìm kiếm chung`);
  }
  // Bộ môn đã bỏ khỏi trang Giáo viên (nền tảng dạy Lịch sử): không còn cột hay bộ lọc theo bộ môn
  assert.doesNotMatch(read2('SchoolPeople.tsx'), /Bộ môn|subject/);
  assert.match(kit, /custom\?: boolean;/);
  assert.match(kit, /col-filter-\$\{filter\.key\}-option-custom/);
  // năm học và học kỳ hiện cạnh ô tìm kiếm ở cả ba danh sách
  assert.match(read2('AdminSelect.tsx'), /bare\?: boolean;/);
  assert.match(read2('SchoolPeople.tsx'), /<AdminSelect bare label="Năm học"/);
  assert.match(read2('SchoolPeople.tsx'), /<AdminSelect bare label="Học kỳ"/);
  assert.match(read2('SchoolClasses.tsx'), /<AdminSelect bare label="Năm học"/);
});

test('tài khoản quản trị trường theo quy ước: điện thoại và ngày sinh bắt buộc, gợi ý tên đăng nhập QLY... và mật khẩu DongA...@, tên đăng nhập hiện chữ hoa', () => {
  const sheet = read('components', 'admin', 'CreateSchoolAdminSheet.tsx');
  assert.match(sheet, /label="Số điện thoại \*"/);
  assert.match(sheet, /label="Ngày tháng năm sinh \*"/);
  assert.ok(sheet.includes('!/^\\d{10}$/.test(phone)'));
  assert.ok(sheet.includes("/^\\d{4}-\\d{2}-\\d{2}$/.test(birth)"));
  assert.match(sheet, /phone, birth_date: birth, school_id: Number\(schoolId\)/);
  // 18/11/2026: bỏ ghi chú quy ước tên đăng nhập / mật khẩu trong hộp tạo; họ tên không có danh sách thả xuống, viết hoa chữ cái đầu mỗi từ
  assert.doesNotMatch(sheet, /QLYGOTAN6720|DongA06042005@AN|admin-credential-rule/);
  assert.doesNotMatch(sheet, /kind="full_name"/);
  assert.match(sheet, /<Field label="Họ và tên \*" nativeID="field-full_name"/);
  assert.match(sheet, /if \(nameCaseError\(name\)\)/);
  const nameLib = read('lib', 'person-name.ts');
  assert.match(nameLib, /\/\^\\p\{Lu\}\[\\p\{Ll\}\\p\{M\}\]\*\$\/u/);
  assert.match(read('api', 'adminApi.ts'), /createAdminAccount = \(token: string, body: \{[^}]*birth_date\?: string \| null/);
  const root = read('components', 'admin', 'RootAdmin.tsx');
  // 18/11/2026: thêm trường không còn khai báo quản trị viên đầu tiên; tạo xong thì "Thêm quản trị viên trường" mở hộp này với trường chọn sẵn
  assert.doesNotMatch(root, /admin_phone|admin_birth_date|Quản trị viên trường đầu tiên/);
  assert.match(root, /<CreateSchoolAdminSheet session=\{session\} initialSchoolId=\{addingAdmin\}/);
  assert.match(sheet, /useState\(initialSchoolId \? String\(initialSchoolId\) : ''\)/);
  assert.match(root, /username: credential\.user\.username\.toUpperCase\(\)/);
  assert.match(root, /credential\.user\.role === 'school_admin' \? credential\.user\.username\.toUpperCase\(\)/);
});

test('Hành trình Đông A chỉ có ở trang học sinh: quản trị tổng và giáo viên không còn mục này (xóa hẳn ngày 16/11/2026), không còn tệp hay API quản trị', () => {
  const fs = require('node:fs');
  assert.ok(!fs.existsSync(path.join(__dirname, '..', 'components', 'admin', 'SagaAdmin.tsx')));
  for (const file of [['components', 'admin', 'RootAdmin.tsx'], ['components', 'admin', 'SchoolAdmin.tsx'], ['components', 'portal', 'TeacherApp.tsx']]) {
    const text = read(...file);
    assert.doesNotMatch(text, /SagaAdmin|SagaClassReport|Hành trình Đông A|'saga'/, file.join('/'));
  }
  assert.doesNotMatch(read('lib', 'saga-api.ts'), /\/api\/saga\/(admin|teacher)/);
});

// 11/12/2026 (người dùng: "tiếp tục"): đo dịch chuyển bố cục từng mục của giáo viên, quản trị trường, quản trị tổng (wt9_tmp/v65/s192_dich_chuyen_qt.cjs)
test('mở các mục quản trị / giáo viên không xê dịch bố cục; Thư viện học liệu cuộn được và không tràn ngang trên điện thoại', () => {
  const adminRead = (f) => read('components', 'admin', f);
  // chừa sẵn chỗ thanh cuộn: bảng tải xong dài hơn màn hình thì trang không hẹp lại 15 px
  assert.match(kit, /export const PAGE_SCROLL = \(Platform\.OS === 'web' \? \{ flex: 1, scrollbarGutter: 'stable' \} : \{ flex: 1 \}\) as ViewStyle;/);
  assert.match(kit, /export const Page: React\.FC<\{ children: React\.ReactNode \}> = \(\{ children \}\) => \(\s*<ScrollView style=\{PAGE_SCROLL\}/);
  for (const f of ['SystemDashboard.tsx', 'SchoolDashboard.tsx', 'ReportKit.tsx', 'AiTeacher.tsx', 'TeacherLibraryView.tsx']) assert.match(adminRead(f), /style=\{PAGE_SCROLL\}/, f);
  // nút tải PDF tắt được, để luôn có mặt thay vì hiện ra sau
  assert.match(kit, /export const DownloadButton: React\.FC<\{ title: string; fetchBlob: \(\) => Promise<Blob>; filename: string; tone\?: 'giay' \| 'son'; disabled\?: boolean \}>/);
  assert.match(kit, /loading=\{busy\} disabled=\{disabled\}/);
  // Trường và năm học: một vòng quay tới khi có cả thông tin trường và năm học (trước đây bảng năm học bị thẻ trường đẩy xuống 196 px)
  const school = adminRead('SchoolAdmin.tsx');
  assert.match(school, /const yearsLoading = !years && yearsBusy;/);
  assert.match(school, /loading=\{\(!school && schoolLoading\) \|\| yearsLoading\}/);
  assert.match(school, /\{loading \? <Spinner label="Đang tải thông tin trường…" \/> : !school \? null : \(/);
  assert.match(school, /\{loading \? null : <SchoolYears session=\{session\} years=\{years\} onChanged=\{onChanged\} \/>\}/);
  assert.equal((school.match(/yearsLoading=\{yearsLoading\}/g) || []).length, 2, 'Lớp học và Phân công giáo viên đều biết năm học còn đang tải');
  // Lớp học / Phân công: không báo tạm "Chưa có năm học", nút Xuất PDF luôn có mặt, vòng quay giữ chỗ bảng lớp
  const classes = adminRead('SchoolClasses.tsx');
  assert.match(classes, /\{!years\.length && !yearsLoading \? <Inset><Txt size=\{14\}>Chưa có năm học nào\./);
  assert.equal((classes.match(/<DownloadButton title="Xuất PDF[^\n]*\.pdf`\} disabled=\{!yearId\} \/>/g) || []).length, 2);
  assert.ok(!/\{yearId \? <DownloadButton/.test(classes));
  assert.match(classes, /\{yearsLoading \|\| \(yearId \? !data && !error : loading && !data\) \? <Spinner label="Đang tải danh sách lớp…" \/> : null\}/);
  // Thư viện học liệu: cả trang là vùng cuộn (trước đây đề dưới đáy màn không tới được), bảng thư mục vuốt ngang trong thẻ, nhóm nút co lại để xuống dòng
  const lib = adminRead('TeacherLibraryView.tsx');
  assert.match(lib, /<ScrollView style=\{PAGE_SCROLL\} contentContainerStyle=\{\{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, padding: 20, alignItems: 'flex-start' \}\} keyboardShouldPersistTaps="handled">/);
  assert.match(lib, /onConfirm=\{handleDeleteExam\}\s*\/>\s*<\/ScrollView>\s*\);\s*\};/);
  assert.match(lib, /<ScrollView horizontal contentContainerStyle=\{\{ flexGrow: 1 \}\}>\s*<View style=\{\{ borderTopWidth: 1, borderTopColor: c\.vien, flexGrow: 1, minWidth: 720 \}\}>/);
  assert.ok(!lib.includes("<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>"), 'nhóm nút phải co được (flexShrink: 1)');
  assert.match(lib, /const stacked = useWindowDimensions\(\)\.width < 640;/);
  assert.match(lib, /<View style=\{\{ width: stacked \? '100%' : 240, flexGrow: 0, flexShrink: 0, gap: 14 \}\}>/);
  // Thống kê lớp: nút Xuất PDF có mặt (tắt) khi lớp chưa về
  assert.match(adminRead('ReportKit.tsx'), /<DownloadButton title="Xuất PDF" fetchBlob=\{pdf\} filename=\{`\$\{filename\}\.pdf`\} disabled=\{!pdfReady\} \/>/);
});

// 11/12/2026: Thống kê hệ thống / Thống kê trường còn xê dịch 0,021: bảng theo từng trường về sau làm hàng biểu đồ co lại 65 px,
// biểu đồ và đồng hồ vẽ cỡ tạm rồi mới đổi cỡ theo onLayout (react-native-web báo sau khi trang đã vẽ)
test('trang thống kê chờ đủ bảng rồi mới vẽ; biểu đồ, đồng hồ, vùng biểu đồ đo cỡ trước lần vẽ đầu', () => {
  const adminRead = (f) => read('components', 'admin', f);
  assert.match(kit, /export function useSizeBeforePaint\(ref: React\.RefObject<unknown>, apply: \(width: number, height: number\) => void, deps: React\.DependencyList\) \{\s*useLayoutEffect\(\(\) => \{\s*if \(Platform\.OS !== 'web'\) return;/);
  assert.match(kit, /apply\(node\.offsetWidth, node\.offsetHeight\);/, 'cùng số đo với onLayout của react-native-web (offsetWidth / offsetHeight)');
  const system = adminRead('SystemDashboard.tsx');
  assert.match(system, /const schools = useLoad\(\(\) => dashboardDetails\(token, 'schools'\), \[token, refreshKey\], expired\);/);
  assert.match(system, /const ready = !!d && settled\(schools\) && settled\(usage\) && settled\(summary\);/);
  assert.match(system, /\{`Số liệu đến \$\{dateText\(d\?\.as_of \?\? todayVn\(\)\)\} · Giờ Việt Nam · Câu hỏi của học sinh chỉ được đếm`\}/, 'câu dưới tiêu đề không đổi độ dài khi số liệu về');
  assert.match(system, /\{\(overview\.loading && !d\) \|\| \(d && !ready\) \? <Spinner label="Đang tải dashboard…" \/> : null\}\s*\{d && ready \? <>/);
  const school = adminRead('SchoolDashboard.tsx');
  assert.match(school, /const classes = useLoad\(\(\) => dashboardDetails\(token, 'classes'\), \[token, refreshKey\], expired\);/);
  assert.match(school, /const ready = !!o && settled\(classes\) && settled\(usage\) && settled\(summary\);/);
  assert.match(school, /\{\(overview\.loading && !o\) \|\| \(o && !ready\) \? <Spinner label="Đang tải thống kê trường…" \/> : null\}\s*\{o && ready \? <>/);
  for (const [f, dash] of [['SystemDashboard.tsx', system], ['SchoolDashboard.tsx', school]]) {
    assert.match(dash, /useSizeBeforePaint\(chartBox, \(_w, h\) => setChartArea\(h\), \[ready, wide, width, winH\]\);/, f);
    // đang tải khoảng ngày mới: giữ biểu đồ cũ, mờ đi (26/12/2026)
    assert.match(dash, /<View ref=\{chartBox\} style=\{\[wide \? \{ flex: 1, minHeight: 0 \} : null, \{ opacity: \(tab === 'ai' \? ai\.loading : usage\.loading\) \? 0\.55 : 1 \}\]\} onLayout=/, f);
  }
  const detail = adminRead('DashboardDetail.tsx');
  assert.match(detail, /export function ClassesCard\(\{ list \}: \{ list: LoadedRows \}\)/);
  assert.match(detail, /export function SchoolsCard\(\{ list \}: \{ list: LoadedRows \}\)/);
  assert.match(adminRead('TrendChart.tsx'), /useSizeBeforePaint\(box, \(w\) => setWidth\(Math\.max\(100, w\)\), \[data\.length > 0\]\);[\s\S]*<View ref=\{box\} onLayout=/);
});

// 26/12/2026 (người dùng gửi ảnh ba đồng hồ: "Này vô nghĩa cần làm lại", "Cho chọn lịch á để chứ không phải 30 ngày không")
// 27/12/2026 (người dùng gửi ảnh bốn ô có so sánh: "này để vẫn chưa có ý nghĩa", chọn "Học tốt không, ai cần nhắc")
test('thống kê: chọn khoảng ngày trên lịch thay 7 / 14 / 30 ngày; Chỉ số tổng quan trả lời học tốt không, ai cần nhắc; không còn so sánh và nhãn đánh giá tự đặt', () => {
  const dash = read('components', 'admin', 'SystemDashboard.tsx');
  // chọn nhanh 7 / 30 / 90 ngày; quản trị trường thêm học kỳ và năm học đang chạy (đã bắt đầu, tính tới hôm nay)
  for (const p of ["{ id: 'd7', label: '7 ngày'", "{ id: 'd30', label: '30 ngày'", "{ id: 'd90', label: '90 ngày'", "add('term1', 'Học kỳ 1'", "add('term2', 'Học kỳ 2'", "add('year', 'Cả năm học'"]) assert.ok(dash.includes(p), p);
  // ba nút học kỳ / năm học luôn giữ chỗ (mờ khi đang tải năm học, chưa có năm học hoặc học kỳ chưa bắt đầu): danh sách năm học về sau không làm hàng nút dài ra, xuống dòng (s192: CLS 0,0326)
  assert.match(dash, /const off = years === undefined \? 'đang tải năm học' : !year \? 'chưa có năm học đang chạy' : !from \|\| !to \? 'năm học chưa ghi ngày của học kỳ' : from > today \? 'chưa bắt đầu' : '';/);
  assert.match(dash, /disabled=\{!!p\.off\} onPress=\{\(\) => choose\(p\)\}/);
  assert.match(dash, /const choose = \(p: Preset\) => \{\n    if \(p\.off\) return;/);
  assert.match(dash, /accessibilityState=\{\{ selected: on, disabled \}\} aria-selected=\{on\} aria-disabled=\{disabled\} disabled=\{disabled\}/);
  // hai ô ngày luôn hiện: ô lịch của trình duyệt, bấm vào đâu cũng mở lịch, không chọn được sau hôm nay
  assert.match(dash, /type: 'date', id: testID, 'data-testid': testID, 'aria-label': label/);
  assert.match(dash, /event\.currentTarget\.showPicker\?\.\(\)/);
  assert.match(dash, /testID=\{`\$\{idPrefix\}-range-from`\} label="Từ ngày"/);
  assert.match(dash, /testID=\{`\$\{idPrefix\}-range-to`\} label="Đến ngày"[^\n]*max=\{today\}/);
  assert.match(dash, /testID=\{`\$\{idPrefix\}-range-\$\{p\.id\}`\}/);
  // khoảng sai: giữ số liệu cũ, báo lỗi cạnh ô; tối đa 366 ngày như máy chủ
  assert.match(dash, /export const RANGE_MAX_DAYS = 366;/);
  for (const msg of ['Từ ngày phải trước hoặc trùng đến ngày', 'Đến ngày không được sau hôm nay', 'Chọn tối đa ${RANGE_MAX_DAYS} ngày']) assert.ok(dash.includes(msg), msg);
  assert.match(dash, /if \(!problem\(next\)\) setRange\(\{ \.\.\.next, days: spanDays\(next\.from, next\.to\) \}\);/);
  // khoảng dài gom theo tuần; biểu đồ vẽ theo khoảng của chính số liệu đã về
  assert.match(dash, /const keys = u\.from && u\.to \? rangeBuckets\(u\.from, u\.to, u\.granularity\)/);
  assert.match(read('api', 'analyticsApi.ts'), /export const summary = \(token: string, p: Period\) => apiRequest<PeriodSummary>\(`\$\{base\}\/summary\$\{qs\(\{ \.\.\.p \}\)\}`, \{ token \}\);/);
  // hai ô: tiến độ Hành trình (chặng trung bình mỗi em / số chặng, xong Phần 1, xong mọi chặng) và điểm quiz tổng thang 10 (số em Tốt / Khá / Đạt / Chưa đạt)
  const sum = read('components', 'admin', 'DashboardSummary.tsx');
  assert.ok(sum.includes('<Tile testID={`${id}-progress`} icon={Route} color={c.vangChu} background={c.vangNhat} label="Tiến độ Hành trình"'));
  assert.ok(sum.includes('<Tile testID={`${id}-quiz`} icon={ClipboardCheck} color={c.mocChu} background={c.mocNhat} label="Điểm quiz tổng"'));
  assert.ok(sum.includes('em xong Phần 1') && sum.includes('em xong cả {fmt(s.stages)} chặng'));
  assert.ok(sum.includes('Tốt {bold(fmt(q.levels.tot))} · Khá {bold(fmt(q.levels.kha))}') && sum.includes('Đạt {bold(fmt(q.levels.dat))} · Chưa đạt {bold(fmt(q.levels.chua_dat))}'));
  // mốc xếp mức như máy chủ (Điều 9 Thông tư 22/2021/TT-BGDĐT: 8,0 / 6,5 / 5,0), ghi rõ nguồn trên khung
  assert.match(sum, /const LEVEL_MARKS = '8,0 \/ 6,5 \/ 5,0';/);
  assert.ok(sum.includes("const TT22 = 'Thông\\u00a0tư\\u00a022';") && sum.includes('theo ${TT22}'));
  const service = fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'src', 'analytics', 'analytics.service.ts'), 'utf8');
  assert.match(service, /export const QUIZ_LEVELS = \{ tot: 8, kha: 6\.5, dat: 5 \} as const;/);
  // "Cần chú ý": luôn ba dòng (chưa học / trường chưa có học sinh học, điểm quiz tổng dưới 5, Trợ lý học tập chưa trả lời được), biểu tượng đi cùng chữ;
  // có người cần nhắc thì nút mở danh sách tên theo đúng khoảng ngày
  assert.ok(sum.includes("['first', 'quiz', 'ai']"));
  for (const part of ["action: 'Xem tên', kind: 'idle_students'", "action: 'Xem tên', kind: 'low_score'", "action: 'Xem trường', kind: 'idle_schools'",
    'học sinh chưa học', 'trường chưa có học sinh học', 'học sinh điểm quiz tổng dưới 5', 'câu hỏi Trợ lý học tập chưa trả lời được', 'Học sinh nào cũng có học', 'Không em nào điểm quiz tổng dưới 5']) assert.ok(sum.includes(part), part);
  assert.match(sum, /note\.tone === 'warn' \? \[TriangleAlert, c\.vangChu\] : note\.tone === 'ok' \? \[CircleCheck, c\.mocChu\]/);
  assert.match(sum, /minHeight: touch \? 44 : z\.row/);
  const detail = read('components', 'admin', 'DashboardDetail.tsx');
  assert.match(detail, /const RANGED: DetailKind\[\] = \['idle_students', 'low_score', 'idle_schools'\];/);
  assert.ok(detail.includes("apiRequest<DetailRow[]>(`/api/analytics/details?kind=${kind}${p ? `&from=${p.from}&to=${p.to}` : ''}`, { token })"));
  assert.ok(detail.includes("idle_students: 'Học sinh chưa học', low_score: 'Học sinh điểm quiz tổng dưới 5', idle_schools: 'Trường chưa có học sinh học'"));
  assert.match(detail, /const p = RANGED\.includes\(kind\) \? period : undefined;/);
  assert.match(read('types', 'analytics.ts'), /attention: \{ idle_students: number; low_score: number; idle_schools: number \| null \};/);
  assert.match(sum, /opacity: loading && s \? 0\.55 : 1/);
  // cửa sổ thấp (1366×657, 1280×680): đo chỗ trước lần vẽ đầu, ít chỗ thì cỡ gọn (bỏ tiêu đề "Cần chú ý" và câu giải thích), chữ không tràn khỏi khung (s234)
  assert.match(sum, /useSizeBeforePaint\(box, \(_w, h\) => setArea\(h\), \[wide, width, height, data != null\]\);/);
  assert.match(sum, /const size: Size = !wide \? 'roomy' : area >= BIG_AREA \? 'big' : area >= ROOMY_AREA \? 'roomy' : 'compact';/);
  assert.match(sum, /const captions = size === 'big' \|\| !wide;/);
  assert.match(sum, /<View ref=\{box\} onLayout=\{\(event\) => setArea\(event\.nativeEvent\.layout\.height\)\}/);
  // chỉ xét mã (chú thích còn ghi lại các nhãn cũ đã bỏ): không còn nhãn đánh giá tự đặt, không còn so sánh với khoảng liền trước
  const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const judged of ['Cần thúc đẩy', 'Cần xuất bản', 'Ổn định', 'Thiếu tư liệu', 'Sôi nổi']) assert.ok(!code(sum).includes(judged) && !code(dash).includes(judged), judged);
  for (const old of ['ArrowUpRight', 'ArrowDownRight', 'so với', 'prev']) assert.ok(!code(sum).includes(old), old);
});

// 11/12/2026: trên điện thoại hàng ô chọn Năm học / Học kỳ / Khối / Lớp (Giáo viên, Học sinh, Lớp học, Phân công giáo viên của quản trị trường)
// rộng 766 px, bị cắt ở mép phải màn 390 px: không chọn được Khối, Lớp (wt9_tmp/v65/s197_cuon_toi_day.cjs)
test('thanh tìm kiếm: các ô chọn kèm theo co lại và xuống dòng trong bề ngang màn hình', () => {
  assert.match(kit, /\{extra \? <View style=\{\{ flexShrink: 1, maxWidth: '100%' \}\}>\{extra\}<\/View> : null\}/);
  for (const f of ['SchoolPeople.tsx', 'SchoolClasses.tsx']) {
    const src = read('components', 'admin', f);
    assert.match(src, /extra=\{<View style=\{\{ ?flexDirection: ?'row', ?flexWrap: ?'wrap', ?gap: ?12 ?\}\}>/, f);
  }
});

test('trang lớp của giáo viên (27/12/2026, lần 11): học sinh theo việc học như Thống kê lớp, thẻ mã gọn, nút Xem Thống kê lớp; menu không còn Ngân hàng câu hỏi', () => {
  const view = read('components', 'admin', 'ClassManager.tsx');
  const people = read('components', 'admin', 'ClassPeople.tsx');
  const shared = read('components', 'admin', 'AnalyticsTeacher.tsx');
  const app = read('components', 'portal', 'TeacherApp.tsx');
  const dash = read('components', 'admin', 'TeacherDashboard.tsx');
  // bảng cũ chỉ có nhân vật và điểm · vàng · tim của trò chơi (mọi em đều "Chưa chọn nhân vật")
  const block = people.slice(people.indexOf('export const ClassStudents'), people.indexOf('// ---------------------------------------------------------------------- đội (HK.GV.016)'));
  for (const gone of ['Chưa chọn nhân vật', 'Điểm · vàng · tim', "label: 'Nhân vật'", 'biệt danh', 'hearts_max', 'character_name']) assert.ok(!block.includes(gone), gone);
  assert.match(block, /stats\.classStudents\(token, cls\.id\)/);
  assert.match(block, /<ClassStudentsTable list=\{rows\} stages=\{stages\} onProfile=\{setProfile\} onMail=\{setMail\} onRemove=\{cls\.is_active \? setRemoving : undefined\} empty=\{empty\} \/>/);
  for (const id of ['class-metric-students', 'class-metric-learned', 'class-metric-progress', 'class-metric-quiz', 'class-show-all', 'class-show-idle', 'class-show-low', 'class-student-search', 'class-stats-open', 'class-learning-span', 'class-leave-requests']) assert.ok(block.includes(`testID="${id}"`), id);
  assert.match(block, /<StudentProfileSheet session=\{session\} studentId=\{profile\}/);
  assert.match(block, /<FeedbackSheet session=\{session\} studentId=\{mail\}/);
  assert.match(block, /foldText\(`\$\{s\.full_name\} \$\{s\.user_code \?\? ''\}`\)\.includes\(term\)/);
  assert.match(shared, /testID=\{`class-student-remove-\$\{s\.id\}`\}/);
  assert.match(shared, /export const LOW_SCORE = 5;/);
  // thẻ mã tham gia: Sao chép mã, Cập nhật mã theo quy ước; không còn "Tạo mã mới"
  assert.doesNotMatch(view, /Tạo mã mới|KeyRound/);
  for (const id of ['class-code-card', 'class-code', 'class-code-copy', 'class-code-update']) assert.ok(view.includes(`testID="${id}"`), id);
  assert.match(view, /copyText\(cls\.join_code\)/);
  assert.match(view, /api\.regenerateCode\(token, id\)/);
  assert.match(view, /Mã đã đúng quy ước nên giữ nguyên\./);
  // nút "Xem Thống kê lớp": sang Thống kê lớp và chọn sẵn lớp này. Đổi mục là một màn mới của expo-router (state của TeacherApp cũ không sang),
  // nên lớp đi qua biến của module, trang mới lấy một lần; chọn mục trên menu thì Thống kê lớp về "Tất cả lớp"
  assert.match(app, /<ClassManager session=\{session\} onStats=\{\(id\) => \{ openClassStats\(id\); setTab\('analytics'\); \}\} \/>/);
  assert.match(app, /onSelect=\{setTab\}/);
  assert.doesNotMatch(app, /statsClass/);
  assert.match(dash, /let pendingClass: number \| null = null;/);
  assert.match(dash, /const takePendingClass = \(\) => \{ const id = pendingClass; pendingClass = null; return id; \};/);
  assert.match(dash, /useState<number \| null>\(takePendingClass\)/);
  // menu giáo viên không còn Ngân hàng câu hỏi
  const labels = [...app.slice(app.indexOf('const NAV'), app.indexOf('const VISIBLE_NAV')).matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
  assert.ok(labels.includes('Thư viện học liệu') && !labels.includes('Ngân hàng câu hỏi'), labels.join(', '));
});

test('giáo viên không còn soạn thông báo (01/01/2027, "Trang giáo viên bỏ cách soạn thông báo đi và vĩnh viễn luôn nha")', () => {
  const app = read('components', 'portal', 'TeacherApp.tsx');
  assert.doesNotMatch(app, /BroadcastManager|'notices'|label: 'Thông báo'/);
  assert.doesNotMatch(read('components', 'admin', 'ClassRewards.tsx'), /ClassNotices|api\.announce/);
  assert.doesNotMatch(read('api', 'classroomApi.ts'), /announce/);
  assert.doesNotMatch(read('types', 'classroom.ts'), /AnnouncementRow/);
});

test('thông báo của quản trị kiểu hộp thư (01/01/2027, "giống gửi mail đi và có hẹn được ngày giờ gửi"): mốc hẹn giờ nhanh theo giờ Việt Nam', () => {
  const ts = require('typescript');
  const vm = require('node:vm');
  const out = ts.transpileModule(read('lib', 'format.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new vm.Script(`(function(module,exports,require){${out}\n})`).runInThisContext()(mod, mod.exports, (name) => (name === 'react-native' ? { Platform: { OS: 'web' } } : require(name)));
  const { schedulePresets, vnLong } = mod.exports;
  // 20:00 thứ Sáu 01/01/2027 giờ Việt Nam (13:00 UTC)
  assert.deepEqual(schedulePresets(new Date('2027-01-01T13:00:00Z')).map((p) => [p.key, p.at]), [['morning', '2027-01-02 08:00'], ['afternoon', '2027-01-02 13:00'], ['monday', '2027-01-04 08:00']]);
  // 23:30 thứ Bảy giờ Việt Nam vẫn là thứ Bảy dù UTC còn 16:30; Chủ nhật thì "Sáng mai" đã là thứ Hai nên không lặp mốc
  assert.deepEqual(schedulePresets(new Date('2027-01-02T16:30:00Z')).map((p) => p.at), ['2027-01-03 08:00', '2027-01-03 13:00', '2027-01-04 08:00']);
  assert.deepEqual(schedulePresets(new Date('2027-01-03T03:00:00Z')).map((p) => p.key), ['morning', 'afternoon']);
  // thứ Hai: "Sáng thứ Hai" là thứ Hai tuần sau
  assert.equal(schedulePresets(new Date('2027-01-04T03:00:00Z'))[2].at, '2027-01-11 08:00');
  // 17:05 UTC = 00:05 ngày hôm sau ở Việt Nam
  assert.equal(vnLong('2027-01-01T17:05:00Z'), '00:05, Thứ Bảy 02/01/2027');
  assert.equal(vnLong(null), '—');

  const page = read('components', 'admin', 'PlatformComms.tsx');
  for (const label of ['Soạn thông báo', 'Đã gửi', 'Đã hẹn giờ', 'Chọn người nhận', 'Hẹn giờ gửi', 'Đặt lịch gửi', 'Gửi ngay', 'Đổi giờ gửi', 'Hủy lịch gửi', 'Thu hồi', 'Sửa nội dung']) {
    assert.ok(page.includes(label), `trang Thông báo thiếu "${label}"`);
  }
  assert.match(page, /title: 'Đến'|>Đến</);
  assert.match(page, /MailRow/); // dùng chung dòng thư với hộp thư tin nhắn
  assert.match(read('components', 'admin', 'ShareInbox.tsx'), /scheduled\?: boolean/);
  assert.match(page, /updateBroadcast\(session\.token, b\.id, \{ send_at: '' \}\)/); // "Gửi ngay" = bỏ giờ hẹn, máy chủ gửi luôn
  assert.match(read('..', 'backend', 'src', 'platform', 'notice.service.ts'), /done\.immediate \? await this\.send\(done\.id\)/);
});
