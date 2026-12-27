// Thêm trường từ danh mục (mã, khu vực, logo tự điền) và đường dẫn riêng donga_<mã>_<tên>_<khu vực> làm cổng đăng nhập của trường.
// Logic thuần (nhận dạng đường dẫn, danh sách logo chính thức) chạy thật bằng cách biên dịch TypeScript; thành phần React Native không nạp được trong Node
// nên phần giao diện kiểm tra các mắt xích nối nhau (ô chọn → hàm gọi API → đường dẫn máy chủ).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');

function loadLib() {
  const compiled = ts.transpileModule(read('lib', 'school-link.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  new vm.Script(`(function(module,exports){${compiled}\n})`).runInThisContext()(module, module.exports);
  return module.exports;
}
const lib = loadLib();

test('nhận dạng đường dẫn của trường: chỉ dạng donga_<4–8 chữ số>[_tên_khu vực] không dấu; các địa chỉ khác vẫn là trang 404', () => {
  for (const ok of ['donga_79765507_phumy_binhthanh', 'DONGA_79765507_PhuMy', 'donga_0017', 'donga_0017_phumy']) assert.equal(lib.isSchoolSlug(ok), true, ok);
  for (const bad of ['donga_12', 'donga_123456789_x', 'donga_abc_x', 'hoc-sinh', 'admin', 'portal', 'donga_79765507_phú_mỹ', 'donga_79765507_../x', '', undefined, 5]) assert.equal(lib.isSchoolSlug(bad), false, String(bad));
  assert.equal(lib.schoolCodeOfSlug('donga_79765507_phumy_binhthanh'), '79765507');
  assert.equal(lib.schoolCodeOfSlug('DONGA_0017'), '0017');
  assert.equal(lib.schoolCodeOfSlug('hoc-sinh'), null);
});

function loadLogos() {
  const compiled = ts.transpileModule(read('lib', 'school-logos.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  new vm.Script(`(function(module,exports){${compiled}\n})`).runInThisContext()(module, module.exports);
  return module.exports;
}

test('logo chính thức: mỗi mã trong danh sách có đúng một tệp ảnh, không có tệp mồ côi, và trường chưa có logo thì trả null (không vẽ logo giả)', () => {
  const { SCHOOL_LOGO_CODES, schoolLogoUrl } = loadLogos();
  const dir = path.join(root, 'public', 'school-logos');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, '')).sort();
  assert.deepEqual([...SCHOOL_LOGO_CODES].sort(), files);
  assert.ok(files.length >= 100, `chỉ có ${files.length} logo`);
  for (const code of files) assert.match(code, /^[a-zA-Z0-9_-]{4,80}$/);
  assert.equal(schoolLogoUrl('79765507'), '/school-logos/79765507.webp');
  assert.equal(schoolLogoUrl('01015507'), null);
  assert.equal(schoolLogoUrl(''), null);
  // mọi logo đã qua kiểm tra: tệp WebP hợp lệ, nhỏ gọn
  for (const code of files) {
    const buf = fs.readFileSync(path.join(dir, `${code}.webp`));
    assert.equal(buf.subarray(0, 4).toString('latin1'), 'RIFF', code);
    assert.equal(buf.subarray(8, 12).toString('latin1'), 'WEBP', code);
    assert.ok(buf.length < 80 * 1024, `${code} nặng ${buf.length} byte`);
  }
});

test('nguồn của từng logo được ghi lại từ website trường và cổng giáo dục chính thức', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '..', 'scripts', 'school-logos.json'), 'utf8'));
  const { SCHOOL_LOGO_CODES } = loadLogos();
  assert.equal(manifest.schools.length, SCHOOL_LOGO_CODES.size);
  for (const m of manifest.schools) {
    assert.ok(SCHOOL_LOGO_CODES.has(m.code), m.code);
    assert.match(new URL(m.site).hostname, /\.(edu|gov)\.vn$/, m.code);
    assert.match(new URL(m.source ?? manifest.portal).hostname, /(?:^|\.)(?:[a-z0-9-]+\.)*(?:edu|gov)\.vn$/, m.code);
    assert.ok(['logo-named', 'img-logo', 'og-only', 'icon'].includes(m.confidence), `${m.code}: ${m.confidence}`);
    assert.ok(/^https?:\/\//.test(m.logo_source), m.code);
  }
});

test('thêm trường: ô tên trường gợi ý từ danh mục và chọn xong tự điền tên, mã, khu vực, tỉnh/thành', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  const api = read('api', 'adminApi.ts');
  assert.match(api, /export const searchSchoolDirectory = \(token: string, q: string, excludeSchoolId\?: number\) => apiRequest<\{ items: SchoolDirectoryItem\[\]; duplicates: SchoolDuplicate\[\] \}>\(`\/api\/admin\/school-directory\$\{qs\(\{ q, limit: 30, exclude_school_id: excludeSchoolId \}\)\}`, \{ token \}\)/);
  assert.match(admin, /\{ name: 'name', label: 'Tên trường', required: true, render: \(values, set\) => <SchoolPicker token=\{token\} values=\{values\} set=\{set\} \/> \}/);
  assert.match(admin, /fields=\{CREATE_FIELDS\(token\)\}/);
  const choose = /const choose = \(item: SchoolDirectoryItem\) => \{([\s\S]*?)\n  \};/.exec(admin)[1];
  for (const field of ['name', 'directory_code', 'city']) assert.match(choose, new RegExp(`set\\('${field}', item\\.${field === 'directory_code' ? 'code' : field}\\)`));
  // 18/11/2026: phường / xã mới (có thể chưa biết), đường, quận cũ để báo, gợi ý; địa chỉ tự cập nhật theo trường đã chọn
  assert.match(choose, /set\('region', item\.region \?\? ''\)/);
  assert.match(choose, /set\('street', item\.street \?\? ''\)/);
  assert.match(choose, /set\('suggested_region', item\.suggested_region \?\? ''\)/);
  assert.match(choose, /set\('address', item\.address \?\? composeAddress\(item\.street, item\.region, item\.city\)\)/);
  // thêm trường: mã trường hiện ngay trong ô Mã trường khi chọn từ danh mục (không gửi lên máy chủ, mã lấy từ directory_code); sửa trường thì giữ mã đang có
  assert.doesNotMatch(choose, /set\('school_code'/); // mã trường do hệ thống cấp khi lưu (khác mã trong danh mục) nên chọn danh mục không điền mã vào ô Mã trường
  // gợi ý tìm sau khi gõ, bỏ kết quả cũ khi gõ tiếp, và không tìm lại ngay sau khi vừa chọn
  assert.match(admin, /useDebounced\(name\.trim\(\), 250\)/);
  assert.match(admin, /let live = true;[\s\S]*return \(\) => \{ live = false; \};/);
  assert.match(admin, /if \(justPicked\)/);
  // trường đã có trong hệ thống không chọn lại được
  assert.match(admin, /disabled=\{r\.exists && r\.code !== currentDirectoryCode\}/);
  // không còn ô dán logo khi thêm trường: huy hiệu tự hiện
  assert.doesNotMatch(admin.slice(admin.indexOf('const CREATE_FIELDS'), admin.indexOf('const SchoolsPanel')), /name: 'logo_url'/);
  assert.match(admin, /logoUrl=\{picked\.logo_url\}/);
});

test('không có hook sau lệnh return sớm trong ô chọn trường (lỗi React #310 từng làm sập trình soạn Quiz)', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  const picker = admin.slice(admin.indexOf('const SchoolPicker'), admin.indexOf('const SchoolDetailSheet'));
  const firstReturn = picker.indexOf('\n  return (');
  assert.ok(firstReturn > 0);
  assert.doesNotMatch(picker.slice(firstReturn), /\buse(State|Effect|Memo|Callback|Debounced|Load)\(/);
});

test('chi tiết trường của quản trị tổng có mục Lớp học (27/12/2026): theo năm học, số lớp, học sinh, giáo viên phụ trách từng lớp; bấm lớp xem học sinh', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  const detail = admin.slice(admin.indexOf('const SchoolDetailSheet'), admin.indexOf('function classTeachers'));
  assert.match(detail, /<SchoolClassList session=\{session\} schoolId=\{data\.id\} yearId=\{yearId\} onYear=\{setYearId\} onOpen=\{setOpenClass\} \/>/);
  // mở trường là thấy lớp: mục Lớp học ngay dưới hàng số liệu, trước đường dẫn riêng, địa chỉ và quản trị viên
  const at = (s) => detail.indexOf(s);
  assert.ok(at('lớp (mọi năm học)') > 0 && at('lớp (mọi năm học)') < at('<SchoolClassList'));
  assert.ok(at('<SchoolClassList') < at('<SchoolLinkBox link={data.link} />') && at('<SchoolLinkBox link={data.link} />') < at('Quản trị viên trường học'));
  // mở một lớp thay bảng chi tiết trường; mọi hook đứng trước lệnh return sớm (lỗi React #310)
  const early = detail.indexOf('if (openClass && data) return <SchoolClassSheet');
  assert.ok(early > 0);
  assert.doesNotMatch(detail.slice(early), /\buse(State|Effect|Memo|Callback|Load|Action|Theme)\(/);
  const list = admin.slice(admin.indexOf('const SchoolClassList'), admin.indexOf('const SchoolClassSheet'));
  assert.match(list, /api\.listYears\(session\.token, schoolId\)/);
  assert.match(list, /api\.listClasses\(session\.token, \{ school_id: schoolId, year_id: year\.id, limit: 200 \}\)/);
  assert.match(list, /lớp<\/Txt>[\s\S]*học sinh · [\s\S]*giáo viên phụ trách/);
  assert.match(list, /onRowPress=\{onOpen\}/);
  const sheet = admin.slice(admin.indexOf('const SchoolClassSheet'), admin.indexOf('// ---------------------------------------------------------------------- người dùng'));
  assert.match(sheet, /api\.getClass\(session\.token, cls\.id\)/);
  assert.match(sheet, /Học kỳ \{n\}: \{names \|\| 'Chưa phân công'\}/);
  // máy chủ trả giáo viên của cả hai học kỳ trong danh sách lớp
  assert.match(fs.readFileSync(path.join(root, '..', 'backend', 'src', 'admin', 'class.service.ts'), 'utf8'), /AS term_teachers,\s*\(SELECT count\(\*\)::int FROM app_class_members/);
});

test('tạo xong: hộp thông tin hiện đường dẫn riêng (sao chép, mở); danh sách và chi tiết trường của quản trị tổng cũng có đường dẫn và huy hiệu; quản trị trường không hiện', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  assert.match(admin, /title="Đã thêm trường"[\s\S]*<SchoolLinkBox link=\{created\.school\.link\} \/>/);
  assert.match(admin, /<SchoolLinkBox link=\{data\.link\} \/>/);
  assert.match(admin, /<SchoolEmblem name=\{s\.name\} code=\{s\.school_code\} logoUrl=\{s\.logo_url\} size=\{36\} \/>/);
  assert.match(read('components', 'admin', 'kit.tsx'), /onClose: \(\) => void; extra\?: React\.ReactNode \}> = \(\{ title, account, onClose, extra \}\)/);
  // cổng quản trị trường không hiện lại đường dẫn riêng: quản trị viên đã ở trong cổng của trường, đường dẫn do quản trị tổng chép và gửi cho trường
  assert.doesNotMatch(read('components', 'admin', 'SchoolAdmin.tsx'), /SchoolLinkBox/);
  const brand = read('components', 'school-brand.tsx');
  assert.match(brand, /copyText\(link\.url\)/);
  assert.match(brand, /Linking\.openURL\(link\.url\)/);
});

test('đường dẫn của trường mở trang đăng nhập riêng: kiểm tra dạng đường dẫn, lấy thông tin trường, 404 khi không có', () => {
  const route = read('app', '[school].tsx');
  assert.match(route, /isSchoolSlug\(slug\) \? <SchoolLinkLogin key=\{slug\} slug=\{slug\} \/> : <ErrorPage kind="not-found" \/>/);
  assert.match(route, /authApi\.getSchoolLink\(slug\)/);
  assert.match(route, /error instanceof ApiError && error\.status === 404\) setStatus\('missing'\)/);
  assert.match(route, /<PortalApp[^>]*portal=\{role\} school=\{school\}/);
  assert.match(route, /role === 'school_admin' \? <SchoolAdmin session=\{session\} \/>/);
  assert.doesNotMatch(route, /router\.replace\(PORTAL_PATH/);
  assert.match(read('api', 'authApi.ts'), /export const getSchoolLink = \(slug: string\) => apiRequest<SchoolLinkInfo>\(`\/api\/auth\/school-link\/\$\{encodeURIComponent\(slug\)\}`\)/);
});

test('đăng nhập qua đường dẫn gửi mã trường (mật khẩu và Google); đăng nhập thường không gửi gì thêm', () => {
  const auth = read('api', 'authApi.ts');
  assert.match(auth, /body: \{ username, password, portal, \.\.\.\(schoolCode \? \{ school_code: schoolCode \} : \{\}\) \}/);
  assert.match(auth, /body: \{ id_token: idToken, portal, \.\.\.\(schoolCode \? \{ school_code: schoolCode \} : \{\}\) \}/);
  const login = read('components', 'school-login.tsx');
  assert.match(login, /authApi\.loginWithPassword\(username\.trim\(\), password, role, school\?\.school_code\)/);
  assert.match(login, /authApi\.loginWithGoogle\(idToken, role, school\?\.school_code\)/);
  assert.match(login, /brand=\{school \? <SchoolBadge school=\{school\} small=\{!wide\} \/> : undefined\}/);
  assert.match(read('components', 'login-layout.tsx'), /const logo = brand \?\? <BrandLogo subtitle=\{subtitle\} \/>;/);
});

test('đường dẫn máy chủ khớp với hàm gọi API', () => {
  const server = path.join(root, '..', 'backend', 'src');
  if (!fs.existsSync(server)) return;
  const admin = fs.readFileSync(path.join(server, 'admin', 'admin.controller.ts'), 'utf8');
  assert.match(admin, /@Get\('school-directory'\)\s*@Roles\('root_admin'\)/);
  const auth = fs.readFileSync(path.join(server, 'auth', 'auth.controller.ts'), 'utf8');
  assert.match(auth, /@Get\('school-link\/:slug'\)/);
  assert.match(auth, /school_code\?: string/);
});

test('thêm trường: xem số kế tiếp từ máy chủ, không gửi mã xem trước; hộp kết quả hiện mã chính thức', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  // Chỉ xem bộ cấp mã; không đoán từ danh sách đang phân trang hoặc gửi số xem trước để đặt mã.
  assert.doesNotMatch(admin, /Tự sinh khi lưu|Bấm Tạo trường: hệ thống cấp mã trường/);
  const createFields = admin.slice(admin.indexOf('const CREATE_FIELDS'), admin.indexOf('const SchoolsPanel'));
  assert.doesNotMatch(createFields, /name: 'school_code'/);
  // 18/11/2026: mã trường do hệ thống tự sinh nên không hiện ở biểu mẫu Thêm trường; hộp kết quả hiện mã chính thức
  assert.doesNotMatch(createFields, /code_preview|SchoolCodePreview/);
  assert.doesNotMatch(admin, /api\.previewSchoolCode\(token\)/);
  // sửa trường: mã trường là ô chỉ đọc (nền xám, không sửa được)
  assert.match(admin, /\{ name: 'school_code', label: 'Mã trường', readOnly: true/);
  assert.match(read('components', 'ui.tsx'), /rest\.editable === false \? \[\{ backgroundColor: admin \? c\.adminLine : c\.giay2, color: c\.muc2 \}/);
  const submit = admin.slice(admin.indexOf("if (String(v.name)"), admin.indexOf('setCreated(res)'));
  assert.doesNotMatch(submit, /body\.(school_code|code_preview)|v\.(school_code|code_preview)/);
  assert.match(admin, /testID="created-school-code">\{created\.school\.school_code\}<\/Txt>/);
  assert.match(admin, /Đã lưu vào danh sách Trường học/);
  // báo trước trường đã có (kể cả trường nhập tay chưa gắn danh mục), nêu mã; trường đã có không chọn lại được
  assert.match(admin, /testID="school-duplicate"/);
  assert.match(admin, /Trường này đã có trong hệ thống, đừng tạo thêm/);
  assert.match(admin, /text=\{r\.existing_code \? `Đã có · mã \$\{r\.existing_code\}` : 'Đã có trong hệ thống'\}/);
  assert.match(admin, /api\.searchSchoolDirectory\(token, query, excludeSchoolId\)/);
  assert.match(admin, /excludeSchoolId=\{editing\.id\}/);
});

test('chi tiết trường nhập tay: gợi ý liên kết danh mục để dùng logo chính thức, chỉ liên kết và giữ nguyên tên, khu vực, mã, đường dẫn riêng', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  assert.match(admin, /const suggestions = \(match\.data\?\.items \?\? \[\]\)\.filter\(\(item\) => item\.matches_school && !item\.exists\);/);
  assert.match(admin, /data && !data\.directory_code \? api\.searchSchoolDirectory\(session\.token, data\.name, data\.id\)/);
  assert.match(admin, /api\.updateSchool\(session\.token, data\.id, \{ directory_code: item\.code, link_only: true \}\)/);
  assert.match(admin, /testID=\{`school-link-apply-\$\{item\.code\}`\}/);
  assert.match(admin, /<SchoolDetailSheet session=\{session\} id=\{detail\} onClose=\{\(\) => setDetail\(null\)\} onChanged=\{reload\} \/>/);
  assert.match(read('types', 'api.ts'), /matches_school\?: boolean;/);
  // máy chủ: link_only chỉ nhận cùng directory_code, không đụng tên, khu vực, địa chỉ
  const server = path.join(root, '..', 'backend', 'src', 'admin');
  if (!fs.existsSync(server)) return;
  const service = fs.readFileSync(path.join(server, 'school.service.ts'), 'utf8');
  assert.match(service, /body\.link_only\s*\? \{ directory_code: selected\.code, logo_url: logoUrl \}/);
  assert.match(service, /không tạo thêm một trường đã có/);
});

test('trang đăng nhập không còn nút "Vào nhanh giao diện ... (Bản xem thử)" và không tự tạo người dùng giả', () => {
  const login = read('components', 'school-login.tsx');
  assert.doesNotMatch(login, /demo|Bản xem thử|Vào nhanh|Sparkles/i);
  assert.doesNotMatch(login, /mockUser|onLogin\(demo/);
  // đăng nhập duy nhất qua máy chủ: tên đăng nhập và mật khẩu, hoặc Google
  assert.match(login, /authApi\./);
  assert.match(login, /GoogleSignIn/);
});

// 18/11/2026: khu vực theo mô hình hai cấp (không còn quận / huyện), địa chỉ tự ghép, ngày kết thúc, nút gạt, logo tải lên
function loadUnits(apiRequest) {
  const compiled = ts.transpileModule(read('lib', 'admin-units.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  const fake = (name) => { if (name === '@/api/client') return { apiRequest }; throw new Error(`không nạp ${name}`); };
  new vm.Script(`(function(module,exports,require){${compiled}\n})`).runInThisContext()(module, module.exports, fake);
  return module.exports;
}

test('địa chỉ hai cấp: nhận diện quận / huyện cũ, tách phần đường, ghép địa chỉ mới, lọc phường / xã không dấu, khớp tên tỉnh / thành', async () => {
  const calls = [];
  const units = loadUnits(async (url) => { calls.push(url); return url.includes('city=') ? { wards: ['Phường Thạnh Mỹ Tây', 'Phường Bình Thạnh', 'Xã An Thạnh', 'Phường Tân Định'] } : { provinces: [{ code: '79', name: 'Thành phố Hồ Chí Minh', wards: 168 }, { code: '01', name: 'Thành phố Hà Nội', wards: 126 }] }; });
  assert.equal(units.isOldDistrict('Quận Bình Thạnh'), true);
  assert.equal(units.isOldDistrict('Phường Thạnh Mỹ Tây'), false);
  assert.equal(units.isNewUnit('Đặc khu Phú Quốc'), true);
  assert.equal(units.streetPart('120B Ngô Tất Tố, phường Thạnh Mỹ Tây, Thành phố Hồ Chí Minh'), '120B Ngô Tất Tố');
  assert.equal(units.streetPart('12 Lê Lợi, P. Bến Thành, Q.1, TP.HCM'), '12 Lê Lợi');
  assert.equal(units.streetPart('5 Đường Thử, Hồ Chí Minh', 'Thành phố Hồ Chí Minh'), '5 Đường Thử');
  assert.equal(units.composeAddress('120B Ngô Tất Tố', 'Phường Thạnh Mỹ Tây', 'Thành phố Hồ Chí Minh'), '120B Ngô Tất Tố, Phường Thạnh Mỹ Tây, Thành phố Hồ Chí Minh');
  assert.equal(units.placeText('Quận 2', 'Thành phố Hồ Chí Minh'), 'Thành phố Hồ Chí Minh');
  assert.equal(units.placeText('Phường An Khánh', 'Thành phố Hồ Chí Minh'), 'Phường An Khánh · Thành phố Hồ Chí Minh');
  assert.equal(units.addressText({ address: null, region: 'Phường An Khánh', city: 'Thành phố Hồ Chí Minh' }), 'Phường An Khánh, Thành phố Hồ Chí Minh');
  assert.equal(units.addressText({ address: null, region: 'Quận 2', city: 'Thành phố Hồ Chí Minh' }), 'Thành phố Hồ Chí Minh');
  const provinces = await units.loadProvinces('t');
  await units.loadProvinces('t');
  assert.equal(calls.length, 1); // tải một lần
  assert.equal(units.matchProvince(provinces, 'TP. Hồ Chí Minh').code, '79');
  assert.equal(units.matchProvince(provinces, 'Thành Phố Hồ Chí Minh').code, '79');
  assert.equal(units.matchProvince(provinces, 'Tỉnh Bình Dương'), null);
  const wards = await units.loadWards('t', 'Thành phố Hồ Chí Minh');
  assert.ok(calls[1].endsWith('?city=Th%C3%A0nh%20ph%E1%BB%91%20H%E1%BB%93%20Ch%C3%AD%20Minh'));
  assert.deepEqual(units.filterWards(wards, 'thanh'), ['Phường Thạnh Mỹ Tây', 'Phường Bình Thạnh', 'Xã An Thạnh']);
  assert.deepEqual(units.filterWards(wards, 'phuong tan'), ['Phường Tân Định']);
});

test('trang Trường học: nút gạt thay chữ Vô hiệu / Kích hoạt, cột Ngày kết thúc, chọn phường / xã, logo tải lên thay liên kết https; quản trị trường giống vậy', () => {
  const admin = read('components', 'admin', 'RootAdmin.tsx');
  const ui = read('components', 'ui.tsx');
  assert.match(ui, /export const Switch: React\.FC<\{ value: boolean; onChange: \(v: boolean\) => void; label: string; disabled\?: boolean; testID\?: string \}>/);
  assert.match(ui, /accessibilityRole="switch" accessibilityLabel=\{label\} accessibilityState=\{\{ checked: value, disabled: !!disabled \}\}/);
  assert.match(ui, /minWidth: 48, minHeight: 44/);
  assert.doesNotMatch(admin, /title=\{s\.is_active \? 'Vô hiệu' : 'Kích hoạt'\}/);
  assert.match(admin, /<Switch value=\{s\.is_active\} onChange=\{\(\) => setToggling\(s\)\}/);
  assert.match(admin, /\{ key: 'ended', label: 'Ngày kết thúc', render: \(s\) =>[^\n]*s\.deactivated_at \? dateText\(s\.deactivated_at\) : 'Không rõ ngày'/);
  assert.match(admin, /\.\.\.placeFields\(token\)/);
  assert.doesNotMatch(admin, /name: 'logo_url'|Logo riêng \(liên kết https/);
  // 18/11/2026: chọn logo chỉ xem trước; lưu khi bấm Lưu (Hủy thì giữ logo cũ)
  assert.match(admin, /await saveStagedLogo\(v, \(data\) => api\.uploadSchoolLogo\(token, editing\.id, data\), \(\) => api\.removeSchoolLogo\(token, editing\.id\)\);/);
  // sửa trường không gửi logo_url (logo đổi ngay khi tải lên, không bị giá trị cũ ghi đè khi bấm Lưu)
  const editSubmit = admin.slice(admin.indexOf('Sửa thông tin trường'), admin.indexOf('<ConfirmSheet open={!!toggling}'));
  assert.doesNotMatch(editSubmit.slice(editSubmit.indexOf('onSubmit')), /logo_url/);
  const place = read('components', 'admin', 'SchoolPlace.tsx');
  assert.match(place, /label="Phường \/ xã \/ đặc khu"/);
  assert.match(place, /label="Địa chỉ \(tự cập nhật\)"[^\n]*editable=\{false\}/);
  assert.match(place, /set\('address', composeAddress\(next\.street, isNewUnit\(next\.region\) \? next\.region : null, next\.city\)\)/);
  assert.match(place, /Từ 01\/07\/2025 không còn cấp quận \/ huyện \/ thị xã/);
  const api = read('api', 'adminApi.ts');
  assert.match(api, /\/api\/admin\/schools\/\$\{id\}\/logo`, \{ token, body: \{ data \} \}/);
  assert.match(api, /\/api\/admin\/school\/logo\$\{qs\(\{ school_id: schoolId \}\)\}`, \{ token, method: 'DELETE' \}/);
  const school = read('components', 'admin', 'SchoolAdmin.tsx');
  assert.doesNotMatch(school, /name: 'logo_url'/);
  assert.match(school, /await saveStagedLogo\(v, \(data\) => api\.uploadMySchoolLogo\(token, data\), \(\) => api\.removeMySchoolLogo\(token\)\);/);
  assert.match(place, /if \(values\.logo_data\) await upload\(String\(values\.logo_data\)\);/);
  assert.match(school, /\.\.\.placeFields\(token\)/);
  // 18/11/2026 (đợt sau): bỏ hẳn mục "Khối lớp" (khối 6–9 tự có khi tạo / kích hoạt năm học, migration 077)
  assert.doesNotMatch(school, /title="Khối lớp"|grade-active|listGrades|setGrade|removeGrade/);
  assert.doesNotMatch(school, /title=\{row\.is_active \? 'Tắt' : 'Bật'\}/);
  // trang đăng nhập của trường, ô chọn trường: không hiện quận / huyện cũ là khu vực
  assert.match(read('components', 'school-brand.tsx'), /const place = placeText\(school\.region, school\.city\);/);
});

test('họ tên viết hoa chữ cái đầu mỗi từ (18/11/2026): Nguyễn Vũ Đức Anh được; Nguyễn vũ Đức Anh, Nguyễn vũ đức Anh, NGUYỄN VŨ không; gợi ý cách viết đúng', () => {
  const compiled = ts.transpileModule(read('lib', 'person-name.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  new vm.Script(`(function(module,exports){${compiled}\n})`).runInThisContext()(module, module.exports);
  const { nameCaseError, properName } = module.exports;
  for (const ok of ['Nguyễn Vũ Đức Anh', 'Đặng Thu Hà', 'Lê A', 'Quản Trị 2', '', '  ']) assert.equal(nameCaseError(ok), null, ok);
  for (const bad of ['Nguyễn vũ Đức Anh', 'Nguyễn vũ đức Anh', 'NGUYỄN VŨ', 'nguyễn vũ đức anh']) assert.match(nameCaseError(bad), /“Nguyễn Vũ|“Nguyễn Vũ Đức Anh”/, bad);
  assert.equal(properName('  nguyễn   vũ ĐỨC anh '), 'Nguyễn Vũ Đức Anh');
  // tổ hợp dấu tách rời (NFD, gõ trên một số máy Mac) vẫn được chuẩn hóa
  assert.equal(nameCaseError('Nguyễn Vũ'.normalize('NFD')), null);
});

test('18/11/2026: bộ lọc cột hiện danh sách giá trị; nhật ký lọc cụ thể từng cột, không hiện đường dẫn kỹ thuật, không cột IP, không tab Lỗi hệ thống; email tự nhập; tên ở thanh đầu cùng kiểu chữ ô Họ tên', () => {
  const kit = read('components', 'admin', 'kit.tsx');
  assert.match(kit, /suggest\?: \(term: string\) => Promise<Array<\{ value: string; label: string \}>>;/);
  assert.match(kit, /suggest\(typedTerm\)\.then\(\(items\) => \{ if \(live\) setFound\(\{ term: typedTerm, items \}\); \}\)/);
  for (const [file, re] of [
    [['components', 'admin', 'PasswordList.tsx'], /textFilter\('name', 'Họ và tên hoặc mã', values\('name'/],
    [['components', 'admin', 'RootAdmin.tsx'], /textFilter\('name', 'Họ tên', userValues\('name'/],
    [['components', 'admin', 'RootAdmin.tsx'], /textFilter\('name', 'Trường', schoolValues\('name'/],
    [['components', 'admin', 'SchoolPeople.tsx'], /textFilter\('name', 'Họ và tên', memberValues\('name'/],
    [['components', 'admin', 'SchoolClasses.tsx'], /textFilter\('name', 'Tên lớp', classValues\('name'/],
  ]) assert.match(read(...file), re, file.join('/'));
  const ops = read('components', 'admin', 'PlatformOps.tsx');
  assert.match(ops, /\{ key: 'what', filter: f_action, label: 'Thao tác', flex: 2, render: \(i\) => <Cell main=\{i\.label\} \/> \}/);
  assert.doesNotMatch(ops, /sub=\{i\.action\}|i\.ip|Địa chỉ IP|ErrorTable/);
  assert.match(read('api', 'platformApi.ts'), /export const logFacets = /);
  const sheet = read('components', 'admin', 'CreateSchoolAdminSheet.tsx');
  assert.match(sheet, /<Field label="Email \*" nativeID="field-email"/);
  assert.doesNotMatch(sheet, /AccountSuggestField|admin-suggest/);
  assert.match(read('components', 'admin', 'AdminWorkspace.tsx'), /<Txt f="bold" size=\{15\} color=\{c\.logoInk\} numberOfLines=\{1\} style=\{\{ lineHeight: 21 \}\}>\{session\.user\.full_name\}<\/Txt>/);
});

test('18/11/2026: Soạn thông báo có chip "Tất cả" (không còn chú thích "bỏ trống ="), hẹn giờ chọn bằng lịch; Hướng dẫn: nhóm chọn trong danh sách, tải ảnh / video, thứ tự tự động', () => {
  const comms = read('components', 'admin', 'PlatformComms.tsx');
  assert.doesNotMatch(comms, /bỏ trống =|dạng 2026-11-05 07:30/);
  assert.match(comms, /<Chips<number> label="Gửi tới các trường" all="Tất cả các trường"/);
  assert.match(comms, /<Chips<string> label="Vai trò nhận" all="Tất cả"/);
  assert.match(comms, /\{all \? chip\('__all', all, value\.length === 0, \(\) => onChange\(\[\]\)/);
  assert.match(comms, /<DateTimeInput label="Hẹn giờ gửi \(giờ Việt Nam\)"/);
  const kit = read('components', 'admin', 'kit.tsx');
  assert.match(kit, /type: 'datetime-local'/);
  assert.match(kit, /onChange\(e\.target\.value\.replace\('T', ' '\)\.slice\(0, 16\)\)/);
  const ops = read('components', 'admin', 'PlatformOps.tsx');
  assert.match(ops, /\{ value: NEW_GROUP, label: '\+ Nhóm mới…' \}/);
  assert.match(ops, /const res = await uploadMedia\(token, \{ name: picked\.name, data \}\);/);
  assert.doesNotMatch(ops, /name: 'position'|Thứ tự hiển thị/);
  assert.match(read('components', 'portal', 'HelpCenter.tsx'), /export const mediaUrl = \(u: string\): string => \(u\.startsWith\('\/api\/'\) \? `\$\{API_BASE_URL\}\$\{u\}` : u\);/);
});

test('18/11/2026: đổi người liên hệ của trường cấp lại đăng nhập cho tài khoản quản trị viên trường (có ngày sinh, cảnh báo, hiện thông tin đăng nhập mới)', () => {
  const school = read('components', 'admin', 'SchoolAdmin.tsx');
  assert.match(school, /name: 'contact_birth_date', label: 'Ngày sinh người liên hệ', type: 'date', calendar: true/);
  assert.match(school, /Người liên hệ là tài khoản quản trị viên trường/);
  assert.match(school, /if \(res\.reissued\) setReissued\(res\.reissued\);/);
  assert.match(school, /<CredentialSheet title="Đã cấp lại đăng nhập cho người liên hệ"/);
  assert.match(school, /if \(self\) session\.expired\(\);/);
  assert.match(read('api', 'adminApi.ts'), /export interface ContactReissue \{/);
});
