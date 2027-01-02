/**
 * Trang chủ 27/11/2026 (người dùng gửi ảnh các chỗ sửa): các khối lấy từ sảnh nhánh feat/giao_dien_hs_than_thien nằm đúng chỗ, khối "Các vị vua thời Trần"
 * đã xóa và mục "Danh tướng" trỏ tới khu Bậc danh hiệu / Nhân vật thời Trần (mở sẵn thẻ Nhân vật), thứ tự menu trùng thứ tự trên trang,
 * khu trưng bày + Bảng vàng theo tông logo, rèm Bảng vàng khép / mở, bản đồ minh họa chỉ ở trang chủ, Bảng vàng công khai là ví dụ.
 * 06/12/2026 (người dùng gửi 7 ảnh): đã xóa khối "Khám phá Đông A" (Tính năng) và sân khấu Bảng vàng; "Chín màn chiến dịch" và "Ba lần kháng chiến"
 * theo 13 chặng và bản đồ có ghim của trang học sinh; cả trang theo gam cảnh Hoàng thành (SKY_COURT / HOME_PALETTE).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const exists = (...p) => fs.existsSync(path.join(root, ...p));
/** Bỏ chú thích để chỉ kiểm mã đang chạy */
const code = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('thứ tự khối trang chủ và neo "danh-tuong"; khối Các vị vua thời Trần, Tính năng và Bảng vàng đã xóa', () => {
  const home = read('components', 'home.tsx');
  const body = home.slice(home.indexOf('export const HomeSections'));
  const order = ['<PhaseCampaignGallery', '<TrangNguyenSection', 'id="danh-tuong"', '<TranShowcase initial="ranks"', '<ExplorerSection', '<QuotesSection', '<GallerySection', '<HowSection', '<ClosingSection'];
  let at = -1;
  for (const tag of order) {
    const i = body.indexOf(tag);
    assert.ok(i > at, `${tag} phải nằm sau khối trước`);
    at = i;
  }
  assert.match(body, /<View id="danh-tuong" onLayout=\{\(e\) => onSection\('danh-tuong', e\.nativeEvent\.layout\.y\)\} style=\{ANCHOR\}>/);
  assert.ok(!home.includes('CastSection') && !home.includes('title="Các vị vua"'), 'không còn khối Các vị vua thời Trần');
  assert.equal((body.match(/<TranShowcase /g) || []).length, 1, 'chỉ một khu trưng bày');
  assert.ok(!home.includes('HeroGallery'), 'không còn lưới ảnh tượng');
  for (const f of [['components', 'hero-gallery.tsx'], ['components', 'hero-photo.tsx'], ['components', 'lore-chip.tsx'], ['constants', 'hero-photos.ts'], ['assets', 'hero-photos']]) assert.ok(!exists(...f), `${f.join('/')} đã xóa`);
  // 06/12/2026 ("xóa Bảng vàng và xóa hình ảnh 4"): không còn khối "Khám phá Đông A – Nơi học sinh khám phá lịch sử" (mục Tính năng) và sân khấu Bảng vàng
  for (const gone of ['ShowcaseSection', 'HistoryShowcase', 'BoardStage', "'kham-pha'", 'Tính năng']) assert.ok(!code(home).includes(gone), `đã xóa ${gone}`);
  assert.ok(!exists('components', 'history-showcase.tsx'), 'history-showcase.tsx đã xóa');
  assert.doesNotMatch(read('components', 'home-hall.tsx'), /export const BoardStage|home-board-/);
});

test('thanh điều hướng: thứ tự trùng trang, "Danh tướng" mở thẻ Nhân vật rồi cuộn tới khu trưng bày', () => {
  const home = read('components', 'home.tsx');
  const nav = home.slice(home.indexOf('export const NAV'), home.indexOf('] as const;', home.indexOf('export const NAV')));
  const ids = [...nav.matchAll(/id: '([a-z-]+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['danh-tuong', 'khang-chien', 'cach-hoat-dong', 'cau-hoi']);
  const foot = home.slice(home.indexOf('const FOOT_LINKS'), home.indexOf('];', home.indexOf('const FOOT_LINKS')));
  assert.deepEqual([...foot.matchAll(/id: '([a-z-]+)'/g)].map((m) => m[1]), ['home', 'danh-tuong', 'khang-chien', 'cach-hoat-dong', 'cau-hoi']);
  const index = read('app', 'index.tsx');
  assert.match(index, /import \{ openShowcaseTab \} from '@\/components\/home-hall';/);
  assert.match(index, /if \(id === 'danh-tuong'\) openShowcaseTab\('heroes'\);/);
  assert.match(read('components', 'home-hall.tsx'), /export function openShowcaseTab\(mode: ShowcaseMode\): void/);
});

test('trang chủ và trang công khai theo gam cảnh Hoàng thành (06/12/2026); giáo viên, quản trị giữ bảng sáng cũ', () => {
  const theme = read('constants', 'theme.ts');
  for (const color of ["sky: '#8fd3ec'", "forest: '#2c6334'", "brick: '#e7b64c'", "gold: '#f3c552'", "red: '#b8261b'", "river: '#2c7fa1'", "cream: '#f2e2b8'"]) assert.ok(theme.includes(color), `có màu ${color}`);
  assert.match(theme, /export const HOME_PALETTE: Palette = \{\n  \.\.\.light,/);
  assert.match(read('app', 'index.tsx'), /const HOME_THEME = \{ c: HOME_PALETTE, dark: false \};/);
  assert.match(read('components', 'info-page.tsx'), /const INFO_THEME = \{ c: HOME_PALETTE, dark: false \};/);
  assert.match(read('app', '_layout.tsx'), /const LIGHT = \{ c: PALETTES\.light, dark: false \};/);
  assert.match(read('components', 'art.tsx'), /c\.hoaTiet \? \{ tintColor: c\.hoaTiet \} : null/);
  const hall = read('components', 'home-hall.tsx');
  // 10/12/2026 (người dùng: "tôi muốn nó đồng nhất và có hiệu ứng giống kiểu hoa hậu á, tôn vinh, bỏ màu xanh lá cây"): khu trưng bày là sân khấu vinh danh một gam màu –
  // không còn nền tán cây xanh lá chuyển màu hay nền riêng từng nhân vật; đèn rọi, hào quang tỏa tia, vầng sáng, đốm sao, kim tuyến, vệt sáng ruy-băng;
  // giảm chuyển động thì đứng yên, không có kim tuyến. Cùng ngày người dùng chê bản xanh đêm "nhìn này vẫn còn tối quá": sân khấu sáng một gam xanh trời,
  // ánh đèn trắng (không phủ vàng trong suốt lên nền xanh vì pha ra màu rêu), chữ trên tấm trắng – không đưa lại nền tối
  assert.match(hall, /top: '#2f7fc4', mid: '#5aa8de', floor: '#aedcf4', bg: '#5aa8de',/);
  assert.doesNotMatch(hall, /#0e2a47|#0a2039|inkDeep|rgba\(5, ?18, ?34/);
  assert.match(hall, /const bg: ViewStyle = STAGE_BG;/);
  const lights = hall.slice(hall.indexOf('// ---------------------------------------------------------------------- ánh sáng sân khấu'), hall.indexOf('// ---------------------------------------------------------------------- 3.'));
  assert.doesNotMatch(lights, /rgba\(255, ?(230|214|244), ?(166|120|211)/, 'không phủ vàng trong suốt lên nền xanh');
  assert.match(hall, /<StageLoop frames=\{TURN\} ms=\{48000\} pointerEvents="none" testID=\{`\$\{beamId\}-rays`\}/);
  assert.match(hall, /<Rays id=\{`\$\{beamId\}-rays`\} \/>/);
  const show = hall.slice(hall.indexOf('export const TranShowcase'), hall.indexOf('// ---------------------------------------------------------------------- 3.'));
  assert.doesNotMatch(show, /forest|#24543a|rgba\(14, 38, 20|rgba\(31,74,38/);
  assert.doesNotMatch(hall, /backdrop: '#|ch\.backdrop|hero\.backdrop/);
  assert.match(show, /<StageLights \/>/);
  assert.match(show, /<Honor beamId="home-honor-beam-rank"/);
  assert.match(show, /<Honor beamId="home-honor-beam-cast"/);
  assert.match(hall, /\{still \? null : GLITTER\.map\(/);
  // cùng ngày: máy tính không có card đồ họa thì sân khấu đứng yên (đo trên máy vẽ bằng CPU: CPU gấp khoảng hai lần rưỡi khi hiệu ứng chạy);
  // máy khác chạy mọi hiệu ứng của sân khấu cùng nhịp 50 ms (Loop sync), không đặt tick riêng
  assert.match(show, /const gear = useDecorGear\('home'\);\n  const still = reduce \|\| gear < 2;/);
  assert.match(show, /<StillStage\.Provider value=\{still\}>/);
  assert.match(hall, /return <Loop \{\.\.\.props\} off=\{still\} sync \/>;/);
  assert.match(hall, /<Bob px=\{5\} off=\{still\} sync>/);
  assert.equal((hall.match(/<Loop\b/g) || []).length, 1, 'mọi hiệu ứng lặp của khu trưng bày đi qua StageLoop');
  assert.doesNotMatch(hall, /tick=\{/);
  const motion = read('components', 'motion.tsx');
  assert.match(motion, /if \(!WEB \|\| reduce \|\| off \|\| !box/);
  assert.match(motion, /duration: sync \? n \* tick : ms, iterations: Infinity, easing: `steps\(\$\{n\}, end\)`/);
  assert.match(motion, /if \(run && typeof now === 'number'\) run\.startTime = Math\.floor\(now \/ tick\) \* tick;/);
  const sky = read('components', 'portal', 'CloudSky.tsx');
  assert.match(sky, /export function useDecorGear\(at: Place\): Gear \{/);
  assert.match(sky, /const strong = useSyncExternalStore\(hear, \(\) => gpu === true, \(\) => false\);/);
  assert.match(sky, /gpu = probeGpu\(\); saveGpu\(gpu\); ears\.forEach\(\(f\) => f\(\)\);/);
  assert.match(hall, /testID="home-ribbon-shine"/);
  for (const old of ["'#23382f'", "'#dfb66f'", "'#faf4e7'", '#24292f', '#1890ff', '#3b2d1f']) assert.ok(!hall.includes(old), `bỏ màu cũ ${old}`);
  assert.match(hall, /const live = seen && onScreen && !reduce;/);
  assert.match(hall, /testID="home-cast-stage"/);
  // đăng nhập, màn chờ phiên, nối lại, đặt mật khẩu lần đầu, xác nhận hồ sơ cùng gam trời (mọi vai trò, 08/12/2026); tự đổi mật khẩu thì giáo viên, quản trị vẫn PALETTES.light
  const auth = read('components', 'auth.tsx');
  assert.match(read('components', 'login-layout.tsx'), /const LOGIN_THEME = \{ c: HOME_PALETTE, dark: false \};/);
  assert.match(auth, /if \(reconnecting\) return <LoginWait>/);
  assert.match(auth, /<LoginTone>\s*<View[^>]*><LoginSky \/><\/View>\s*<ConfirmProfileSheet/);
  assert.match(auth, /if \(changing\) return <LoginTone on=\{portal === 'student'\}><ChangePasswordScreen /);
  // trang chủ gọi trợ lý AI bằng tên mục của trang học sinh ("Trợ lý học tập")
  for (const f of ['home.tsx', 'home-hall.tsx']) assert.ok(!code(read('components', f)).includes('Tiểu Tướng'), `${f} dùng tên Trợ lý học tập`);
  assert.match(hall, /cùng Trợ lý học tập mọi lúc/);
  // 07/12/2026 (người dùng: "Sửa"): trang Câu hỏi thường gặp và Điều khoản sử dụng gọi trợ lý là "Trợ lý học tập", không còn "Quân Sư AI"
  for (const f of ['faq.ts', 'terms.ts']) {
    const text = read('constants', f);
    assert.ok(!text.includes('Quân Sư'), `${f} không còn tên Quân Sư AI`);
    assert.match(text, /Trợ lý học tập/);
  }
});

// 06/12/2026: "Ba lần kháng chiến" cập nhật theo trang học sinh – ba tranh bản đồ của lộ trình học sinh, ghim chặng ở cùng vị trí (STAGE_SPOT dùng chung)
test('khối Ba lần kháng chiến dùng bản đồ của trang học sinh, ghim chặng đúng vị trí trên lộ trình học sinh', () => {
  const home = read('components', 'home.tsx');
  for (const n of [1, 2, 3]) assert.match(home, new RegExp(`${n}: \\{ src: HALL_ART\\.map${n}, w: `));
  assert.ok(!code(home).includes('ban-do-minh-hoa-'), 'không còn tranh bản đồ cũ của trang chủ');
  assert.ok(!/require\('\.\.\/assets\/ban-do-khang-chien-/.test(home), 'trang chủ không dùng bản đồ gốc');
  assert.match(home, /STAGE_SPOT\[s\.code\]/);
  assert.match(read('components', 'portal', 'SagaHome.tsx'), /import \{ STAGE_SPOT \} from '@\/constants\/campaigns';/);
  assert.match(home, /không theo tỉ lệ/);
});

test('"Mười ba chặng hành trình" chép đúng 13 chặng của trang học sinh (3 / 6 / 4); trang chủ không gọi API', () => {
  const camp = read('constants', 'campaigns.ts');
  const start = camp.indexOf('export const SAGA_STAGES');
  const block = camp.slice(start, camp.indexOf('];', start));
  const rows = [...block.matchAll(/\{ code: '([a-z0-9-]+)', part: (\d), no: (\d), title: '([^']+)', place: '([^']+)', date: '([^']+)'/g)];
  assert.equal(rows.length, 13);
  assert.deepEqual([1, 2, 3].map((n) => rows.filter((r) => Number(r[2]) === n).length), [3, 6, 4]);
  const spots = camp.slice(camp.indexOf('export const STAGE_SPOT'));
  const dir = path.join(root, '..', 'database', 'migrations');
  const migrations = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  for (const [, code, , , title, place, date] of rows) {
    assert.ok(spots.includes(`'${code}': { x:`), `có vị trí ghim ${code}`);
    for (const t of [code, title, place, date]) assert.ok(migrations.includes(t), `${t} có trong dữ liệu chặng của trang học sinh`);
  }
  const home = read('components', 'home.tsx');
  assert.match(home, /title="Mười ba chặng" accent="hành trình"/);
  assert.match(home, /SAGA_STAGES\.map\(\(s\) =>/);
  assert.ok(!/PHASE_REAL|\bPHASES\b|màn chơi|Chín màn/.test(code(home)), 'không còn chín màn cũ');
  const hall = read('components', 'home-hall.tsx');
  assert.ok(!/apiRequest|leaderboard|saga-api|game-api/.test(hall), 'không gọi API từ trang chủ');
  assert.match(hall, /import \{ HERO_PROFILE \} from '@\/constants\/heroes'/);
  assert.ok(!/Diên Hồng \(1284\)/.test(hall.slice(hall.indexOf('const CAST'))), 'dữ liệu nhân vật không ghi Hội nghị Diên Hồng năm 1284');
  // 30/11/2026: điều kiện 5 bậc theo luật 3 phần của trò chơi hiện tại (lib/scholar-rank.ts), không còn "Khối 6 – 9 / bốn khối" của bản cũ
  assert.match(hall, /import \{ RANKS \} from '@\/lib\/scholar-rank';/);
  assert.doesNotMatch(hall, /Khối [6-9]|bốn khối/);
  assert.match(read('lib', 'scholar-rank.ts'), /need: 'Đủ sao cả ba phần'/);
});

test('lời mời cuối trang là tranh pixel trong khung viền vàng; tranh bàn kế trận Bạch Đằng còn trong thư viện tranh', () => {
  // 08/12/2026: tranh bàn kế trận Bạch Đằng thôi làm nền khung phim, vẫn có trong thư viện tranh (khung phim – video giới thiệu – đã xóa 22/12/2026)
  assert.match(read('components', 'home-hall.tsx'), /key: 'bach-dang-plan'/);
  const home = read('components', 'home.tsx');
  assert.match(home, /require\('\.\.\/assets\/loi-moi-bach-dang\.jpg'\)/);
  assert.ok(exists('assets', 'loi-moi-bach-dang.jpg'));
  const closing = home.slice(home.indexOf('const ClosingSection'), home.indexOf('const FOOT_LINKS'));
  assert.ok(!closing.includes('FilmBackdrop'), 'lời mời cuối trang không còn ảnh bìa điện ảnh');
  assert.match(closing, /<SkyFrame [^>]*>\s*<Image source=\{CLOSING_ART\}/);
});

test('thư viện tranh (ảnh 15) ngay sau Lời ông cha còn vang mãi; tự đổi chỗ nhưng dừng khi rê chuột, ra khỏi màn hình hoặc giảm chuyển động', () => {
  const home = read('components', 'home.tsx');
  const body = home.slice(home.indexOf('export const HomeSections'));
  assert.match(body, /<QuotesSection wide=\{wide\} onSection=\{onSection\} \/>[^<]*(<!--)?[\s\S]{0,200}\*\/\}\s*<GallerySection wide=\{wide\} \/>/);
  const hall = read('components', 'home-hall.tsx');
  assert.match(hall, /THƯ VIỆN/);
  assert.match(hall, /Sống động & sáng tạo/);
  assert.match(hall, /const live = seen && onScreen && !reduce && !hover;/);
  assert.equal((hall.match(/\{ key: '[a-z0-9-]+', title: '/g) || []).filter(Boolean).length >= 10, true);
});

// 08/12/2026 (người dùng gửi ảnh nền mây của trang học sinh: "áp dụng bên trang chủ luôn đi", rồi "áp dụng toàn bộ trang chủ, điều khoản, câu hỏi thường gặp")
test('cả trang chủ nằm trên bầu trời tầng mây của trang học sinh: khối trong suốt, chữ rời nằm trên tấm trắng, nhẹ với máy yếu', () => {
  const home = read('components', 'home.tsx');
  const index = read('app', 'index.tsx');
  const hall = read('components', 'home-hall.tsx');
  // nền đứng yên sau trang cuộn; mở trang khác thì gỡ để không chạy ngầm
  assert.match(index, /const here = useIsFocused\(\);/);
  assert.match(index, /\{here \? <SkyStage home hero level=\{0\} inset=\{0\} bus=\{bus\} \/> : null\}/);
  assert.ok(!index.includes('<PaperBg'));
  for (const id of ['khang-chien', 'loi-ong-cha', 'cach-hoat-dong', 'cau-hoi']) assert.match(home, new RegExp(`<SkyBand id="${id}"`), id);
  for (const id of ['phases-heading', 'campaigns-heading', 'quotes-heading', 'how-heading']) assert.match(home, new RegExp(`<SkyPlate wide=\\{wide\\}><SectionHeading [^\\n]*testID="${id}" /></SkyPlate>`), id);
  assert.match(hall, /<SkyPlate wide=\{wide\} max=\{1080\}/);
  // khu trưng bày: khung xanh viền vàng nổi trên mây, không còn dải xanh tràn ngang
  assert.match(hall, /testID="home-showcase" style=\{\{ width: '100%', paddingHorizontal[^\n]*\n\s*<SkyFrame wide=\{wide\} style=\{\{ \.\.\.bg,/);
  // nền liền một mảnh nên không còn dải ngăn giữa các khối
  for (const f of [['components', 'section-cloud.tsx'], ['components', 'threaded-wave-band.tsx'], ['lib', 'cloud-morph.ts']]) assert.ok(!exists(...f), f.join('/'));
  // kính mờ phải làm mờ lại ở mỗi nhịp mây trôi: máy không có card đồ họa tốn gấp đôi
  assert.ok(!code(home).includes('backdropFilter'));
});

test('Điều khoản, Câu hỏi thường gặp, Thông tin hình ảnh cùng nền mây; chân trang có viền mây và dải đỏ viền vàng như trang học sinh', () => {
  const info = read('components', 'info-page.tsx');
  assert.match(info, /\{here \? <SkyStage home level=\{0\} inset=\{0\} bus=\{bus\} \/> : null\}/);
  assert.ok(!info.includes('PaperBg'));
  for (const f of ['faq-page.tsx', 'terms-page.tsx', 'image-credits.tsx']) {
    const page = read('components', f);
    assert.match(page, /<InfoBand>/, f);
    assert.match(page, /<SkyPlate /, f);
    assert.ok(!/GoldRings|PAPER_CARD|<Band /.test(page), f);
  }
  const home = read('components', 'home.tsx');
  const footer = home.slice(home.indexOf('export const FooterSection'), home.indexOf('export const HomeSections'));
  assert.match(footer, /<CloudEdge home="chan-trang" \/>\s*<View testID="home-footer"/);
  assert.match(footer, /backgroundColor: K\.red, borderTopWidth: 3, borderTopColor: K\.gold/);
  // các màn đã qua vẫn nằm bên dưới mà hình mây chỉ có một tấm: chỉ màn đang xem được vẽ viền mây
  const sky = read('components', 'portal', 'CloudSky.tsx');
  assert.match(sky.slice(sky.indexOf('export const CloudEdge')), /here = useIsFocused\(\);[\s\S]*?if \(!WEB \|\| !here\) return null;/);
});

// 08/12/2026 (người dùng: "sửa luôn"): máy tính bảng dọc 768 px từng mất cột phải của chân trang, ba nút "Ba lần kháng chiến" bị ép còn 256 px
test('máy tính bảng dọc: chân trang xếp hai cột dưới phần giới thiệu, ba nút chọn cuộc kháng chiến ngang hàng', () => {
  const home = read('components', 'home.tsx');
  assert.match(home, /const three = width >= 1000;/);
  assert.match(home, /flexWrap: wide && !three \? 'wrap' : 'nowrap'/);
  assert.match(home, /<View style=\{\{ width: three \? 340 : '100%', gap: 16 \}\}>/);
  assert.match(home, /const two = width >= 1000, tablet = wide && !two;/);
  assert.match(home, /testID="home-campaign-picks" style=\{\{ gap: 10, flexDirection: tablet \? 'row' : 'column' \}\}/);
  assert.match(home, /\{two \? null : picks\}/);
});

// 08/12/2026 (người dùng: "Áp dụng cho trang đăng nhập luôn đi và video này thì xóa luôn đi đổi thành ảnh 3d á cho toàn bộ trang đăng nhập")
test('mọi trang đăng nhập: nền tầng mây, ảnh 3D thay ảnh động, không còn nền thành lũy và sóng', () => {
  const layout = read('components', 'login-layout.tsx');
  for (const f of ['dang-nhap-3d-doc.webp', 'dang-nhap-3d-ngang.webp']) {
    assert.ok(layout.includes(`require('../assets/${f}')`), f);
    assert.ok(fs.statSync(path.join(root, 'assets', f)).size < 200_000, `${f} nhẹ`);
  }
  assert.match(layout, /return useIsFocused\(\) \? <SkyStage home level=\{0\} inset=\{0\} bus=\{bus\} \/> : null;/);
  // cả bốn cổng, trang riêng của trường, tài khoản đã lưu và quên mật khẩu của quản lý tổng dùng chung khung này
  for (const f of [['school-login.tsx'], ['saved-accounts.tsx'], ['admin', 'AdminLogin.tsx']]) assert.match(read('components', ...f), /<LoginLayout kind=/, f.join('/'));
  // cổng quản lý tổng độc lập: không có nút về trang chủ
  assert.match(read('components', 'admin', 'AdminLogin.tsx'), /<LoginLayout kind="admin" subtitle=\{COPY\[portal\]\.label\}>/);
  assert.match(layout, /const home = onHome \? \{ onPress: onHome, accessibilityRole: 'link', accessibilityLabel: 'Về trang chủ' \} as const : null;/);
  // lần chờ ngắn (kiểm tra phiên, mở trang của trường) không vẽ mây ngay để máy yếu vào trang nhanh
  assert.match(read('components', 'auth.tsx'), /if \(checking && \(!token \|\| !user\)\) return <LoginWait late>/);
  for (const f of [['components', 'flowing-waves.tsx'], ['components', 'flowing-waves.web.tsx'], ['components', 'admin', 'HeritageBackdrop.tsx'], ['lib', 'flowing-waves.ts'], ['assets', 'dang-nhap-thanh-luy.webp'], ['assets', 'anh-bia-1-doc.jpg'], ['assets', 'anh-bia-hat.png']]) assert.ok(!exists(...f), `${f.join('/')} đã xóa`);
  assert.ok(!/FilmBackdrop|HeritageBackdrop|FlowingWaves|PaperBg/.test(code(layout) + code(read('components', 'art.tsx')).replace(/export const PaperBg[\s\S]*?\n\};/, '')));
});

// 08/12/2026 (người dùng: "Bỏ đi"): trò chơi và AI đã chạy nên ô "sẽ quay lại ở các giai đoạn sau" không còn đúng; các câu trả lời theo trang web hiện nay
test('Điều khoản và Câu hỏi thường gặp: bỏ ô thông báo cũ, không còn chi tiết của bản cũ', () => {
  for (const f of ['info-page.tsx', 'faq-page.tsx', 'terms-page.tsx']) assert.ok(!read('components', f).includes('PublicSiteNotice'), f);
  const text = read('constants', 'faq.ts') + read('constants', 'terms.ts');
  for (const old of ['giai đoạn sau', 'Điền Trang', 'Doanh Trại', 'Quốc Tử Giám', 'Ấn Tín', 'thùng rác', '45 ngày', '12 giờ', '60 giây', 'PBKDF2', 'không lưu mật khẩu gốc', 'quản trị tổng xem được mật khẩu', 'gồm cả mật khẩu']) assert.ok(!text.includes(old), `còn "${old}"`);
  for (const now of ['13 chặng', '30 ngày', 'khóa tạm 15 phút', 'mã hóa (AES-256-GCM)', 'không ai xem được']) assert.ok(text.includes(now), `thiếu "${now}"`);
  assert.match(text, /export const TERMS_UPDATED = '03\/01\/2027';/);
});

// 02/01/2027 (người dùng: "xem kỹ trang quản trị trường, học sinh và giáo viên để viết đúng với các điều khoản sử dụng và câu hỏi thường gặp"):
// hai trang chỉ tả điều có trên trang hiện nay; chức năng đã bỏ hoặc chưa từng có không được nhắc lại
test('Câu hỏi thường gặp và Điều khoản: đúng với trang học sinh, giáo viên và quản trị trường hiện nay', () => {
  const faq = read('constants', 'faq.ts');
  const terms = read('constants', 'terms.ts');
  const text = faq + terms;
  for (const gone of ['bài thi', 'nhờ AI soạn', 'câu hỏi do AI soạn', 'trò chuyện với danh tướng', 'điền chỗ trống', 'ở lần đăng nhập đầu.', 'không có macro', 'File tự tạo', 'Có thể nhờ AI soạn đề'])
    assert.ok(!text.includes(gone), `còn "${gone}"`);
  for (const now of ['xác thực hai lớp', 'mã dự phòng', 'Hẹn giờ gửi', 'Thư viện học liệu', 'Tổ chức thi', 'Mật khẩu tài khoản', 'Nhắc em học mỗi ngày', 'Kho đồ', 'Ngọc Bội Loại Trừ', 'Mốc Neo Sử Liệu', 'kiểm tra đầu vào', 'mỗi tab giữ phiên riêng', 'lần sau không hỏi lại'])
    assert.ok(faq.includes(now), `Câu hỏi thường gặp thiếu "${now}"`);
  for (const now of ['xác thực hai lớp', 'Yêu cầu hỗ trợ', 'Bạn cùng lớp', 'thư nhận xét', 'không hỏi lại', 'không gắn công cụ thống kê truy cập của bên thứ ba'])
    assert.ok(terms.includes(now), `Điều khoản thiếu "${now}"`);
});

// 03/01/2027 (người dùng: "tiếp tục" sau khi rà Trợ giúp): so từng câu của hai trang với mã, ba điều chưa đúng đã sửa; khóa cả chữ lẫn điều mã đang làm
test('Câu hỏi thường gặp và Điều khoản: quyền xóa của quản trị trường, ai thấy gì ở bảng xếp hạng, nơi ghi nguồn đúng với mã', () => {
  const faq = read('constants', 'faq.ts');
  const terms = read('constants', 'terms.ts');
  const text = faq + terms;
  for (const gone of ['tài khoản chưa có dữ liệu học.', 'chưa có dữ liệu học;', 'chưa có dữ liệu học và chuyển', 'đều ghi nguồn ở cuối', 'có nguồn để em mở ra đọc thêm', 'thấy tên, ảnh đại diện và điểm của em trên bảng xếp hạng tuần'])
    assert.ok(!text.includes(gone), `còn "${gone}"`);
  // quản trị trường chỉ xóa tài khoản chưa phát sinh dữ liệu: máy chủ chặn cả tài khoản đã từng đăng nhập hoặc đang phụ trách lớp
  assert.ok(faq.includes('chưa phát sinh dữ liệu: chưa từng đăng nhập') && terms.includes('chỉ xóa được tài khoản chưa phát sinh dữ liệu'));
  const db = read('..', 'backend', 'src', 'database', 'database.service.ts');
  for (const why of ["return 'đang được phân công phụ trách lớp'", "return 'đã có dữ liệu học tập'", "return 'đã từng đăng nhập'"]) assert.ok(db.includes(why), why);
  assert.match(read('..', 'backend', 'src', 'admin', 'account.service.ts'), /if \(actor\.role === 'root_admin'\) return null;\s*return this\.db\.accountHasData\(target\.id, q\);/);
  // nguồn: thẻ nhân vật có dòng nguồn (nút Mở nguồn), phần giải thích sau câu Thách đấu có nguồn; thẻ kiến thức và video không ghi nguồn
  assert.ok(faq.includes('ở thẻ nhân vật, em bấm “Mở nguồn”') && faq.includes('phần giải thích sau mỗi câu Thách đấu'));
  assert.match(code(read('components', 'portal', 'SagaExtras.tsx')), /\{card\.source \? <SourceLine /);
  assert.match(code(read('components', 'portal', 'SagaKit.tsx')), /<Btn title="Mở nguồn"/);
  assert.match(code(read('components', 'portal', 'SagaLearn.tsx')), /\{outcome\.source \? <SourceLine source=\{outcome\.source\} \/> : null\}/);
  // bảng xếp hạng tuần của lớp: tên hiển thị và điểm, không có ảnh; bảng của trường chỉ hiện biệt danh; phòng thi đấu dùng biểu tượng có sẵn
  assert.ok(terms.includes('học sinh ẩn danh') && terms.includes('biểu tượng em chọn'));
  const shop = code(read('components', 'portal', 'StudentQuestsShop.tsx'));
  const board = shop.slice(shop.indexOf('const WeekBoard'), shop.indexOf('export const QuestsScreen'));
  assert.ok(board.includes('e.name') && !/avatar|FramedAvatar|<Image/.test(board), 'bảng xếp hạng tuần có ảnh đại diện: sửa lại Điều khoản');
  assert.match(read('..', 'backend', 'src', 'game', 'board.service.ts'), /const ANON = 'Học sinh ẩn danh';/);
  assert.match(read('..', 'backend', 'src', 'live', 'live.service.ts'), /export const LIVE_AVATARS = \['star', /);
});

// 09/12/2026 tối (người dùng: "sửa này trên điện thoại đi"): Safari trên iPhone không cho trang đổi âm lượng nên vòng giảm âm lượng cũ chờ mãi và nhạc
// không tắt được; ngón tay chỉ được tính là thao tác lúc nhấc lên nên nhạc chờ thao tác đầu tiên không bao giờ phát trên điện thoại
test('nút nhạc nền trên điện thoại: tắt được trên iPhone, nhạc chờ thao tác phát từ lần chạm đầu tiên, tệp nhạc nén sẵn ở mức nhỏ', () => {
  // từ 23/12/2026 phần nhạc nằm ở components/site-music.tsx (nhạc chung của các trang công khai)
  const home = code(read('components', 'site-music.tsx'));
  assert.match(home, /const MUSIC_VOLUME = 1;/);
  // giảm âm lượng đếm đúng 20 nhịp rồi tạm dừng, không chờ volume về 0
  assert.match(home, /try \{ a\.volume = Math\.min\(1, Math\.max\(0, from \+ \(\(to - from\) \* k\) \/ 20\)\); \} catch \{/);
  assert.match(home, /if \(k < 20\) return;[\s\S]{0,200}if \(to === 0\) a\.pause\(\);/);
  assert.doesNotMatch(home, /Math\.abs\(to - a\.volume\)/);
  // lắng nghe cả lúc nhấc ngón tay; chỉ thôi lắng nghe khi nhạc phát được thật
  assert.match(home, /const KINDS = \['pointerdown', 'pointerup', 'touchend', 'keydown'\] as const;/);
  assert.match(home, /if \(e\.type === 'pointerdown' && \(e as PointerEvent\)\.pointerType !== 'mouse'\) return;/);
  assert.match(home, /void start\(\)\.then\(\(ok\) => \{ if \(ok\) off\(\); \}\);/);
  assert.match(home, /return a\.play\(\)\.then\(\(\) => \{ setOn\(true\); ramp\(MUSIC_VOLUME\); return true; \}\)\.catch\(\(\) => \{ setOn\(false\); return false; \}\);/);
  const size = fs.statSync(path.join(root, 'assets', 'nhac', 'hao-khi-dong-a.m4a')).size;
  assert.ok(size > 600_000 && size < 1_600_000, `tệp nhạc ${size} byte`);
});

// 22/12/2026 (người dùng: "giờ này cho nó vô trang là nhạc luôn tự bật đi"): vào trang là nhạc tự bật (trước đây mặc định tắt, nhớ lựa chọn "bật" trên máy);
// trình duyệt chặn tiếng khi chưa có thao tác thì phát ở lần chạm / bấm phím đầu tiên. Đã sang trang khác (expo-router giữ trang chủ ở dưới) thì nhạc
// nhường, quay lại thì phát tiếp – không phát tiếp ở trang đăng nhập. (Video giới thiệu, từng làm nhạc nhường tiếng, đã xóa cùng ngày.)
test('nhạc nền tự bật khi vào trang, chờ thao tác đầu tiên khi trình duyệt chặn, không nhớ lựa chọn tắt', () => {
  const music = code(read('components', 'site-music.tsx'));
  // mặc định muốn nghe; không còn lựa chọn lưu trên máy
  assert.match(music, /const want = useRef\(true\);/);
  for (const t of [music, code(read('components', 'home.tsx'))]) assert.doesNotMatch(t, /donga_home_music|MUSIC_KEY|localStorage/);
  // lần đầu thử khi trang rảnh; lắng nghe thao tác đầu tiên ngay khi vào trang
  assert.match(music, /const idle = window\.requestIdleCallback\(\(\) => \{ void resume\(\); \}, \{ timeout: 1500 \}\);/);
  assert.match(music, /for \(const k of KINDS\) window\.addEventListener\(k, first, true\);\s*return off;/);
  // không ở trang công khai: không phát; quay lại thì phát tiếp (cả khi nhạc chưa phát được lần nào)
  assert.match(music, /if \(!want\.current \|\| held\.current \|\| \(typeof document !== 'undefined' && document\.hidden\)\) return Promise\.resolve\(false\);/);
  assert.match(music, /if \(held\.current\) return;/);
  assert.match(music, /if \(document\.hidden\) \{ if \(a && !a\.paused\) a\.pause\(\); return; \}\s*void resume\(\);/);
});

// 23/12/2026 (người dùng: "vô toàn bộ này là nổi nhạc lên nè", chọn "Các trang công khai"): nhạc chung của trang chủ, trang đăng nhập và ba trang thông tin,
// chạy liền khi chuyển giữa các trang đó (một thẻ Audio ở app/_layout.tsx); vào trang học sinh / giáo viên / quản trị hay màn chờ trước khi vào tài khoản thì dừng.
test('nhạc nền chung của các trang công khai: chạy liền khi chuyển trang, dừng ở trang học sinh / giáo viên / quản trị', () => {
  const music = code(read('components', 'site-music.tsx'));
  assert.match(code(read('app', '_layout.tsx')), /<SiteMusic>\s*<Stack /);
  // chỉ trang công khai dùng nhạc: khung chung, trang chủ, ba trang thông tin (InfoShell), khung đăng nhập (cổng học tập, trường, quản lý tổng, tài khoản đã lưu)
  const users = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.join(dir, e.name);
      if (e.isDirectory()) walk(rel);
      else if (/\.tsx?$/.test(e.name) && /from '@\/components\/site-music'/.test(read(rel))) users.push(rel.split(path.sep).join('/'));
    }
  };
  for (const d of ['app', 'components', 'hooks', 'lib']) walk(d);
  assert.deepEqual(users.sort(), ['app/_layout.tsx', 'app/index.tsx', 'components/info-page.tsx', 'components/login-layout.tsx']);
  const index = code(read('app', 'index.tsx'));
  assert.match(index, /useSiteMusic\(\);/);
  assert.match(index, /<MusicButton \/>/);
  const info = code(read('components', 'info-page.tsx'));
  assert.match(info, /useSiteMusic\(\);/);
  assert.match(info, /<BackToTop scrollY=\{scrollY\} visible=\{showTop\} onPress=\{top\} \/>\s*<MusicButton \/>/);
  const login = code(read('components', 'login-layout.tsx'));
  const layout = login.slice(login.indexOf('export function LoginLayout'), login.indexOf('export function LoginHeading'));
  assert.match(layout, /useSiteMusic\(\);/);
  // máy tính / điện thoại xoay ngang: cạnh nút "Về trang chủ" (hàng cao sẵn 56 px, nút về trang chủ không xê dịch); dải ảnh đủ rộng: góc trên bên phải dải;
  // điện thoại dọc: cuối hàng logo trong khung trắng (hàng cao sẵn 48 px) – trên dải ảnh hẹp nút che thuyền rồng
  assert.match(layout, /bottom: 12, height: 56, flexDirection: 'row'[\s\S]{0,700}<MusicButton place="card" size=\{56\} \/>/);
  assert.match(layout, /\{over && <View pointerEvents="box-none"[^\n]*<MusicButton place="card" size=\{48\} \/>/);
  assert.match(layout, /\{!wide && !over && <View style=\{\{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 \}\}>\s*<View testID=\{`\$\{prefix\}-brand`\}[^\n]*\s*<MusicButton place="card" size=\{48\} \/>/);
  // màn chờ ngay trước khi vào tài khoản không có nhạc
  assert.doesNotMatch(login.slice(login.indexOf('export function LoginWait'), login.indexOf('const tallArt')), /useSiteMusic|MusicButton/);
  // trang chỉ tính khi đang hiện (expo-router giữ trang đã qua ở dưới); chuyển giữa hai trang công khai không ngắt nhạc
  assert.match(music, /if \(!WEB \|\| !zones \|\| !on \|\| !focused\) return undefined;/);
  assert.match(music, /const LEAVE_MS = 700;/);
  assert.match(music, /leaving\.current = setTimeout\(\(\) => \{ leaving\.current = null; if \(!zones\.current\.size\) setActive\(false\); \}, LEAVE_MS\);/);
  // rời trang công khai: nhỏ dần rồi dừng; quay lại (kể cả lúc đang nhỏ dần) thì phát tiếp
  assert.match(music, /if \(a && !a\.paused && fadingTo\.current !== 0\) ramp\(0\);/);
  assert.match(music, /if \(audio\.current && !audio\.current\.paused && fadingTo\.current !== 0\) return Promise\.resolve\(true\);/);
  // nút chỉ hiện ở trang công khai đang xem; trang chủ không còn mã nhạc riêng
  assert.match(music, /if \(!WEB \|\| !music \|\| !music\.active \|\| !focused\) return null;/);
  assert.doesNotMatch(code(read('components', 'home.tsx')), /new window\.Audio|MusicButton|hao-khi-dong-a\.m4a/);
});

// 26/12/2026 (người dùng gửi ảnh màn chào "Vào trang" của 23/12: "Lúc nào cũng bật chứ không phải vậy"): bỏ màn chào và đoạn phát thử im lặng. Trình duyệt
// chặn tiếng thì nhạc phát ở lần chạm / bấm đầu tiên; máy nào muốn vào là có nhạc ngay thì cho phép trên trình duyệt (Chrome: Cài đặt trang web → Âm thanh →
// Cho phép; Edge: Phát tự động phương tiện truyền thông → Cho phép), không cần mã riêng.
test('trang chủ không có màn chào chặn trang; nhạc phát ở thao tác đầu tiên, giữ sửa lỗi âm lượng 0 của Firefox', () => {
  const music = code(read('components', 'site-music.tsx'));
  for (const f of [['app', 'index.tsx'], ['components', 'info-page.tsx'], ['components', 'login-layout.tsx'], ['app', '_layout.tsx']]) assert.doesNotMatch(code(read(...f)), /MusicGate/);
  assert.doesNotMatch(music, /MusicGate|site-music-gate|<Modal|data:audio|probe|setBlocked/);
  // Firefox cho phát ở âm lượng 0 rồi tự dừng khi tiếng to lên: bắt đầu từ 0,01 (23/12/2026)
  assert.match(music, /if \(a\.volume === 0\) \{ try \{ a\.volume = 0\.01; \} catch \{[^}]*\} \}\s*return a\.play\(\)/);
  // thao tác đầu tiên: Esc / phím Shift, Ctrl, Alt, Win không tính; bấm thẳng vào nút nhạc thì để nút xử lý
  assert.match(music, /if \(key === 'Escape' \|\| key === 'Shift' \|\| key === 'Control' \|\| key === 'Alt' \|\| key === 'Meta'\) return;/);
  assert.match(music, /t\?\.closest\?\.\(`\[data-testid="\$\{BUTTON\}"\]`\)\) return;/);
  assert.match(music, /tried\.current = true;\s*const idle = window\.requestIdleCallback/);
});

// 22/12/2026 (người dùng: "xóa video giới thiệu đi ồn ào quá xóa vĩnh viễn"): khối video giới thiệu của trang chủ đã xóa hẳn – mã, tệp video, ảnh chờ,
// móc kéo khung video và thư viện expo-video (chỉ khối này dùng). Không thêm lại.
test('video giới thiệu đã xóa vĩnh viễn khỏi trang chủ', () => {
  for (const f of [['components', 'home-video.tsx'], ['assets', 'gioi-thieu-dong-a.mp4'], ['assets', 'gioi-thieu-dong-a-poster.jpg'], ['hooks', 'use-drag-scroll.ts']]) {
    assert.ok(!exists(...f), `${f.join('/')} đã xóa`);
  }
  const home = code(read('components', 'home.tsx'));
  const index = code(read('app', 'index.tsx'));
  for (const t of [home, index]) assert.doesNotMatch(t, /HomeVideo|home-video|gioi-thieu-dong-a|video-gioi-thieu|videoImmersive|videoSound|onVideo/);
  assert.doesNotMatch(read('package.json'), /"expo-video"/);
  assert.doesNotMatch(read('app.json'), /"expo-video"/);
  // thanh đầu và nút về đầu trang không còn ẩn theo video phóng toàn màn hình
  assert.match(index, /\n\s*<Header width=\{width\} scrollY=\{scrollY\}/);
  assert.match(index, /\n\s*<BackToTop scrollY=\{scrollY\}/);
});

// 10/12/2026 (vòng "tiếp tục" thứ hai, rà ở 320 – 1920 px): ô đang chọn trong hàng ảnh của khu trưng bày từng thấp hơn ô bên cạnh 2 – 3 px vì cả ô
// phóng to 1,04; tên một dòng và hai dòng làm chấm lệch nhau. Nút Phóng to bản đồ (36 px) và "Về đầu trang" ở chân trang (40 px) thấp hơn 44 px.
test('hàng ảnh của khu trưng bày thẳng hàng; nút Phóng to bản đồ và Về đầu trang cao 44 px', () => {
  const hall = code(read('components', 'home-hall.tsx'));
  const thumb = hall.slice(hall.indexOf('const Thumb'), hall.indexOf('const CastFigure'));
  assert.match(thumb, /transform: \[\{ scale: pressed \? 0\.98 : 1 \}\]/);
  assert.match(thumb, /opacity: selected \? 1 : 0\.66, transform: \[\{ scale: selected \? 1\.04 : 1 \}\] \}, boxStyle\]/);
  assert.match(thumb, /width: '100%', flexGrow: 1, minHeight: 26,/);
  assert.doesNotMatch(hall, /scale: selected \? 1\.04 : pressed/);
  // hàng bậc danh hiệu, hàng chín nhân vật và ba hàng ba nhân vật: các ô cao bằng nhau
  assert.match(hall, /flexDirection: 'row', gap: wide \? 12 : 5, alignItems: 'stretch' \}\}>/);
  assert.equal((hall.match(/flexDirection: 'row', gap: 10, alignItems: 'stretch' \}\}/g) || []).length, 2);
  assert.doesNotMatch(hall, /flexDirection: 'row', gap: 10, alignItems: 'flex-start' \}\}/);
  const home = code(read('components', 'home.tsx'));
  assert.match(home, /paddingHorizontal: 12, minHeight: 44, borderRadius: 22, backgroundColor: pressed \? K\.riverDeep : K\.river/);
  assert.match(home, /accessibilityLabel="Về đầu trang" onPress=\{onTop\} style=\{\(\{ pressed \}\) => \(\{ minHeight: 44,/);
});

/**
 * 11/12/2026: onLayout của react-native-web chỉ báo cỡ sau khi trang đã vẽ (qua ResizeObserver rồi setTimeout), máy chậm trễ cả giây.
 * Khung đầu trang chủ trước đây vẽ Hoàng thành theo chỗ trống "vô hạn" (chưa đo đáy phần chữ): tranh to đè lên tiêu đề rồi mới co lại, tụt xuống
 * (chỉ số xê dịch bố cục 0,10 trên máy tính, CPU chậm 4 lần thì đè gần 2 giây). Giờ đo khung và đáy phần chữ trong useLayoutEffect, trước lần vẽ đầu.
 */
test('khung đầu trang chủ: đo chỗ trống của Hoàng thành trước lần vẽ đầu, tranh không đè tiêu đề rồi nhảy', () => {
  const home = code(read('components', 'home.tsx'));
  const hero = home.slice(home.indexOf('const HeroSection'), home.indexOf('const HeroSection') + 9000);
  assert.match(hero, /useLayoutEffect\(\(\) => \{\s*if \(!WEB\) return;[\s\S]*?cap\.offsetTop \+ cap\.offsetHeight[\s\S]*?setBox\([\s\S]*?\}, \[width, height, wide, insets\.top\]\);/);
  assert.match(hero, /<View\s+ref=\{heroRef\}\s+testID="home-hero-section"/);
  assert.match(hero, /<Animated\.View\s+ref=\{captionRef\}\s+testID="home-hero-caption"/);
  // onLayout vẫn giữ để theo kịp khi đổi cỡ cửa sổ
  assert.match(hero, /testID="home-hero-caption"\s+onLayout=/);
});

// 11/12/2026 (người dùng: "tiếp tục sửa đi", trang đăng nhập nhảy 0,005): Google vẽ nút tạm trong trang rồi chèn iframe nút thật xuống dưới,
// trong một khung hình khung nút cao 64 px nên cả khung đăng nhập nhảy 10 px; đo trên trang thật sau khi sửa: 0
test('nút Google không làm trang đăng nhập nhảy: khung cao đúng 44 px, nút tạm và iframe chồng trong một ô, nút rộng cố định', () => {
  const g = code(read('components', 'google-sign-in.tsx'));
  assert.match(g, /const BUTTON_WIDTH = 240;/);
  assert.match(g, /const HOST_CSS = '\[data-google-host\] > div \{ display: grid; \} \[data-google-host\] > div > \* \{ grid-area: 1 \/ 1; \}';/);
  assert.match(g, /renderButton\(host\.current, \{ theme: 'outline', size: 'medium', text: 'signin_with', locale: 'vi', width: BUTTON_WIDTH \}\)/);
  assert.match(g, /<div ref=\{host\} data-google-host aria-label="Đăng nhập bằng Google" aria-disabled=\{disabled\} style=\{\{ height: 44, display: 'flex', alignItems: 'center',/);
  assert.ok(!/minHeight: 44, display: 'flex'/.test(g), 'khung nút không được cao thêm khi Google chèn iframe');
  // kiểu chồng lớp có trước khi Google vẽ nút, và chỉ chèn một lần
  assert.ok(g.indexOf('if (!document.getElementById(HOST_STYLE_ID))') > -1 && g.indexOf('if (!document.getElementById(HOST_STYLE_ID))') < g.indexOf('const render = () =>'));
});
