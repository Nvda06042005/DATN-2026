/**
 * 17/11/2026: "máy tôi chạy mượt, máy người khác thiếu chức năng / mất luôn". Bộ điều hướng (expo-router / React Navigation) gọi Array.prototype.toSpliced,
 * findLast, findLastIndex – không có trên Chrome 109 (Windows 7/8.1) và iPhone chưa lên iOS 16, nên bấm Quay lại là văng lỗi, trang trắng, menu chết.
 * Kiểm tra: polyfill nạp đầu tiên ở app/_layout.tsx và chạy đúng trong một môi trường JavaScript đã xóa các hàm đó; trang đánh thức máy chủ khi mở,
 * câu báo lỗi kết nối nói rõ máy chủ có thể đang khởi động; AI chờ đủ lâu.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const acorn = require('acorn');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');

test('polyfill nạp đầu tiên trong bố cục gốc, trước mọi import khác', () => {
  const layout = read('app', '_layout.tsx');
  const imports = layout.split('\n').filter((l) => l.startsWith('import '));
  assert.equal(imports[0].trim(), "import '@/lib/polyfills';");
});

test('polyfill bổ sung đúng các hàm thiếu trên trình duyệt cũ và không đè hàm có sẵn', () => {
  const js = ts.transpileModule(read('lib', 'polyfills.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText;
  const ctx = vm.createContext({ exports: {}, module: { exports: {} } });
  // mô phỏng Chrome 109: xóa các hàm mới trong "trình duyệt" riêng của vm
  vm.runInContext("for (const k of ['toSpliced','findLast','findLastIndex','at','toSorted','toReversed','with']) delete Array.prototype[k]; delete String.prototype.at; delete Object.hasOwn;", ctx);
  assert.equal(vm.runInContext('typeof [].toSpliced', ctx), 'undefined');
  vm.runInContext(js, ctx);
  const check = (expr) => JSON.parse(vm.runInContext(`JSON.stringify(${expr})`, ctx));
  assert.deepEqual(check('[1,2,3,4].toSpliced(1, 2, "x")'), [1, 'x', 4]);
  assert.deepEqual(check('(() => { const a = [1,2,3]; const b = a.toSpliced(0, 1); return [a, b]; })()'), [[1, 2, 3], [2, 3]]);
  assert.deepEqual(check('[1,2,3].toSpliced(1)'), [1]);
  assert.deepEqual(check('[1,2,3].toSpliced()'), [1, 2, 3]);
  assert.equal(check('[1,2,3,4].findLast((x) => x % 2 === 1)'), 3);
  assert.equal(check('[1,2,3,4].findLastIndex((x) => x < 3)'), 1);
  assert.equal(check('[1,2,3].findLastIndex((x) => x > 9)'), -1);
  assert.equal(check('[5,6,7].at(-1)'), 7);
  assert.deepEqual(check('[3,1,2].toSorted()'), [1, 2, 3]);
  assert.deepEqual(check('[1,2,3].toReversed()'), [3, 2, 1]);
  assert.deepEqual(check('[1,2,3].with(-1, 9)'), [1, 2, 9]);
  assert.equal(check('"abc".at(-1)'), 'c');
  assert.equal(check('Object.hasOwn({ a: 1 }, "a")'), true);
  // Safari cũ: không có requestIdleCallback; crypto.randomUUID có thể là thuộc tính mang giá trị undefined
  const ctx2 = vm.createContext({ exports: {}, module: { exports: {} }, setTimeout, clearTimeout });
  vm.runInContext("globalThis.crypto = { randomUUID: undefined, getRandomValues: (a) => { for (let i = 0; i < a.length; i += 1) a[i] = (i * 37 + 11) & 255; return a; } };", ctx2);
  vm.runInContext(js, ctx2);
  assert.equal(vm.runInContext('typeof requestIdleCallback + "/" + typeof cancelIdleCallback', ctx2), 'function/function');
  assert.match(vm.runInContext('crypto.randomUUID()', ctx2), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(vm.runInContext('typeof Promise.withResolvers', ctx2), 'function');
  // không liệt kê trong for…in (giống hàm gốc)
  assert.deepEqual(check('(() => { const keys = []; for (const k in [1]) keys.push(k); return keys; })()'), ['0']);
});

test('đánh thức máy chủ khi mở trang; báo lỗi kết nối rõ ràng; yêu cầu chỉ đọc tự thử lại; AI chờ đủ lâu', () => {
  const client = read('api', 'client.ts');
  assert.match(client, /export function wakeServer\(\): void \{/);
  assert.match(client, /fetch\(`\$\{API_BASE_URL\}\/api\/health`/);
  assert.match(client, /if \(method !== 'GET' \|\| isAbort\(e\)\) throw/);
  assert.match(client, /\[502, 503, 504\]\.includes\(res\.status\) \? WAKING/);
  assert.match(client, /đang khởi động lại sau thời gian nghỉ/);
  assert.match(read('app', '_layout.tsx'), /useEffect\(\(\) => \{ wakeServer\(\); \}, \[\]\);/);
  assert.match(read('api', 'aiApi.ts'), /`\$\{base\}\/ask`, \{ token, body, timeoutMs: 120_000 \}/);
  const tutor = fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'src', 'ai', 'ai-tutor.service.ts'), 'utf8');
  assert.match(tutor, /const ENGINE_WAIT_MS = 25_000;/);
  assert.match(tutor, /const ready = await this\.engineReady\(ENGINE_WAIT_MS\);/);
  assert.match(tutor, /throw new ServiceUnavailableException\('Tiểu Tướng đang khởi động mô hình/);
});

test('bộ kiểm tra bản build (CI) bắt cú pháp và hàm mới mà trình duyệt cũ không chạy được', () => {
  const { spawnSync } = require('node:child_process');
  const os = require('node:os');
  const script = path.join(__dirname, '..', 'scripts', 'check-browser-support.cjs');
  const run = (code) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'donga-browsers-'));
    fs.mkdirSync(path.join(dir, '_expo'), { recursive: true });
    fs.writeFileSync(path.join(dir, '_expo', 'a.js'), code);
    const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
    fs.rmSync(dir, { recursive: true, force: true });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  const ok = run('const a = [3, 1].toSorted(); const b = x?.y ?? 1; class K { f = 1; static s = 2 } requestIdleCallback(() => 0);');
  assert.equal(ok.status, 0, ok.out);
  for (const [code, hint] of [
    ['class K { #p = 1; get() { return this.#p; } }', 'tên riêng'],
    ['class K { static { init(); } }', 'static'],
    ['const r = /(?<=a)b/;', 'nhìn lùi'],
    ['const c = structuredClone({});', 'structuredClone'],
    ['const g = Object.groupBy([], (x) => x);', 'groupBy'],
    ['const x = a ||= {', 'cú pháp'],
  ]) {
    const bad = run(code);
    assert.equal(bad.status, 1, code);
    assert.match(bad.out, new RegExp(hint), code);
  }
  assert.match(read('package.json'), /"check:browsers": "node scripts\/check-browser-support\.cjs dist"/);
  assert.match(fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'ci.yml'), 'utf8'), /run: npm run check:browsers/);
});

test('lịch giữ máy chủ thức: GitHub Actions gọi /api/health?warm=ai mỗi 10 phút, không dùng bí mật', () => {
  const wf = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'keep-alive.yml'), 'utf8');
  assert.match(wf, /cron: '\*\/10 \* \* \* \*'/);
  assert.match(wf, /https:\/\/dong-a-api\.onrender\.com\/api\/health\?warm=ai/);
  assert.match(wf, /permissions: \{\}/);
  assert.doesNotMatch(wf, /\$\{\{\s*secrets\.|Authorization:|-u\s+\S+:/);
});

/**
 * 11/12/2026: lần đầu vào trang phải tải và chạy khoảng 1,2 MB mã rồi chờ đủ phông mới vẽ được ứng dụng – trước đây màn hình trắng trơn 2–10 giây.
 * `public/index.html` (mẫu HTML của Expo) có màn chờ nền trời viết bằng HTML / CSS nên hiện ngay; đoạn mã nhỏ bỏ màn chờ khi ứng dụng vẽ chữ đầu tiên.
 */
test('màn chờ của index.html: hiện ngay, không chặn chạm, bỏ khi ứng dụng vẽ chữ, 20 giây báo mạng chậm, chạy được trên trình duyệt cũ', () => {
  const html = read('public', 'index.html');
  // vẫn là mẫu của Expo: còn chỗ điền tiêu đề, ngôn ngữ, khối #root và kiểu gốc của react-native-web
  for (const s of ['<html lang="%LANG_ISO_CODE%">', '<title>%WEB_TITLE%</title>', '<div id="root"></div>', '<style id="expo-reset">', '</head>', '</body>']) assert.ok(html.includes(s), s);
  const cssStart = html.indexOf('<style id="donga-splash-style">');
  const css = html.slice(cssStart, html.indexOf('</style>', cssStart));
  assert.match(css, /#donga-splash \{[^}]*position: fixed;[^}]*pointer-events: none;/);
  // lề 8px mặc định của body bỏ ngay từ đầu: không đợi react-native-web bỏ (trước đó mọi trang xê dịch một lần lúc mã chạy)
  assert.match(css, /\bbody \{\s*margin: 0;\s*\}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*animation: none;/);
  // Chrome 80 / Safari 14.1: không dùng `inset`, không dùng `gap` của flex
  assert.doesNotMatch(css, /\binset\s*:/);
  assert.doesNotMatch(css, /(^|[\s;{])(row-|column-)?gap\s*:/);
  assert.match(html, /<div class="dsp-pill" role="status" aria-live="polite">[\s\S]*?Đang tải…/);
  assert.match(html, /<button type="button" class="dsp-reload" onclick="location\.reload\(\)">Tải lại trang<\/button>/);
  // tắt JavaScript thì màn chờ không che câu nhắc bật JavaScript
  assert.match(html, /<noscript>\s*<style>\s*#donga-splash \{\s*display: none;\s*\}\s*<\/style>/);

  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  assert.equal(scripts.length, 1);
  acorn.parse(scripts[0], { ecmaVersion: 5 }); // chỉ cú pháp ES5
  // mờ dần ngay khi có chữ, không cần chờ khung hình (requestAnimationFrame): khung hình đầu có nội dung đã là khung đầu của hiệu ứng mờ
  assert.doesNotMatch(scripts[0], /requestAnimationFrame/);

  const run = () => {
    const timers = [];
    let observer = null;
    function Observer(cb) { observer = this; this.cb = cb; this.disconnected = false; this.target = null; }
    Observer.prototype.observe = function observe(target, opts) { this.target = target; this.opts = opts; };
    Observer.prototype.disconnect = function disconnect() { this.disconnected = true; };
    const body = { removeChild(el) { el.parentNode = null; } };
    const splash = { style: {}, className: '', parentNode: body };
    const root = { innerText: '', textContent: '' };
    const ctx = vm.createContext({
      document: { getElementById: (id) => ({ 'donga-splash': splash, root })[id] || null },
      window: { MutationObserver: Observer, addEventListener() {} },
      MutationObserver: Observer,
      setTimeout: (f, ms) => timers.push({ f, ms }),
      clearTimeout: (id) => { if (timers[id - 1]) timers[id - 1].cleared = true; },
    });
    vm.runInContext(scripts[0], ctx);
    return { timers, observer: () => observer, splash, root };
  };

  // ứng dụng chưa vẽ chữ: màn chờ còn; vẽ chữ rồi: thôi theo dõi, mờ dần, 300 ms sau gỡ khỏi trang; quá 20 giây cũng không báo chậm nữa
  const a = run();
  const obs = a.observer();
  assert.equal(obs.target, a.root);
  assert.deepEqual({ ...obs.opts }, { childList: true, subtree: true, characterData: true });
  obs.cb();
  assert.equal(a.splash.style.opacity, undefined);
  a.root.innerText = 'Đăng nhập';
  obs.cb();
  assert.equal(obs.disconnected, true);
  assert.equal(a.splash.style.opacity, '0');
  const removal = a.timers.find((t) => t.ms === 300);
  removal.f();
  assert.equal(a.splash.parentNode, null);
  const slow = a.timers.find((t) => t.ms === 20000);
  assert.equal(slow.cleared, true);
  slow.f();
  assert.equal(a.splash.className, '');

  // 20 giây vẫn chưa có chữ: hiện câu mạng chậm và nút Tải lại trang; có chữ sau đó thì vẫn bỏ màn chờ
  const b = run();
  b.timers.find((t) => t.ms === 20000).f();
  assert.match(b.splash.className, /\bdsp-slow\b/);
  b.root.innerText = 'Bảng điều khiển';
  b.observer().cb();
  assert.equal(b.splash.style.opacity, '0');
});

/**
 * 11/12/2026 (người dùng: "lúc load trang … chữ hiện giống như ảnh bìa, có hiệu ứng giống ảnh 2, phong cách chữ cũng vậy"):
 * tiêu đề màn chờ là hình vector do `scripts/build-splash-title.cjs` sinh từ nét chữ Manrope ExtraBold và nét logo "Đông A" của tiêu đề bìa,
 * nên hiện ngay, không chờ phông, không tải ảnh. Ánh kim (thay hiệu ứng kim loại lỏng WebGL của bìa) là thẻ svg riêng: các mảng sáng trôi
 * qua lại chỉ bằng `transform`; bật giảm chuyển động thì đứng yên.
 */
test('tiêu đề màn chờ: hình vector như tiêu đề bìa, có nhãn cho trình đọc màn hình, ánh kim nhẹ và đứng yên khi giảm chuyển động', () => {
  const html = read('public', 'index.html');
  // trang đầu phải nhỏ: nét logo đã làm gọn (bản gốc dò theo điểm ảnh dài 14,6 KB)
  assert.ok(Buffer.byteLength(html) < 24 * 1024, `index.html ${Buffer.byteLength(html)} byte`);
  const start = html.indexOf('<!-- dsp-title: tạo bằng scripts/build-splash-title.cjs, không sửa tay -->');
  const end = html.indexOf('<!-- /dsp-title -->');
  assert.ok(start > 0 && end > start, 'khối tiêu đề do script sinh');
  const block = html.slice(start, end);
  assert.ok(start > html.indexOf('<div id="donga-splash"') && start < html.indexOf('<div class="dsp-pill"'), 'tiêu đề nằm trong màn chờ, trên dòng Đang tải');
  // một hình có nhãn đọc được; lớp ánh kim ẩn với trình đọc màn hình và chồng đúng khung của chữ
  assert.match(block, /<svg class="dsp-word" viewBox="([^"]+)" role="img" aria-label="Hào Khí Đông A" focusable="false">/);
  assert.match(block, /<svg class="dsp-sheen" viewBox="([^"]+)" aria-hidden="true" focusable="false">/);
  const boxes = [...block.matchAll(/<svg class="dsp-(?:word|sheen)" viewBox="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(boxes.length, 2);
  assert.equal(boxes[0], boxes[1]);
  // nét chữ và nét logo có sẵn trong trang: không thẻ text (cần phông), không ảnh, không địa chỉ ngoài
  for (const id of ['dsp-hk', 'dsp-da', 'dsp-ds']) assert.match(block, new RegExp(`<path id="${id}"[^>]* d="M[^"]{200,}"`), id);
  assert.doesNotMatch(block, /<text\b|<image\b|<foreignObject|https?:|@font-face/);
  assert.doesNotMatch(html, /<link[^>]+rel="preload"/);
  // mọi url(#…) trỏ tới phần đã khai báo trong trang
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, ref] of block.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) assert.ok(ids.has(ref), `thiếu #${ref}`);

  const cssStart = html.indexOf('<style id="donga-splash-style">');
  const css = html.slice(cssStart, html.indexOf('</style>', cssStart));
  // các mảng sáng chỉ dời bằng transform, trong lớp riêng (không vẽ lại quầng sáng); mỗi nhóm trong lớp đều có hoạt ảnh của mình
  assert.match(css, /\.dsp-sheen \{[^}]*will-change: transform;/);
  const groups = [...block.matchAll(/<g class="dsp-flow (dsp-flow-[a-z])">/g)].map((m) => m[1]);
  assert.ok(groups.length >= 2, groups.join(', '));
  for (const g of groups) {
    assert.match(css, new RegExp(`\\.${g} \\{\\s*animation: ${g} [\\d.]+s ease-in-out infinite alternate;`), g);
    const at = css.indexOf(`@keyframes ${g} {`);
    assert.ok(at > 0, `@keyframes ${g}`);
    // khối @keyframes kết thúc ở quy tắc kế tiếp (@keyframes khác hoặc #donga-splash …), lấy chỗ gặp trước
    const stop = Math.min(...['@keyframes', '#donga-splash'].map((k) => css.indexOf(k, at + 10)).filter((i) => i > 0));
    const frames = css.slice(at, stop);
    const props = [...frames.matchAll(/([a-z-]+)\s*:\s*[^;{}]+;/g)].map((m) => m[1]);
    assert.ok(props.length >= 2 && props.every((p) => p === 'transform'), `${g}: ${props.join(', ')}`);
  }
  // giảm chuyển động: các mảng sáng đứng yên (vẫn thấy ánh kim như ảnh bìa)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*\.dsp-flow \{\s*animation: none;/);
  // tiêu đề cùng cỡ tiêu đề bìa ở màn rộng (khung 766,4 đơn vị = chữ 726 px), co theo bề ngang, không tràn điện thoại 320 px
  assert.match(css, /#donga-splash \.dsp-title \{[^}]*width: 100%;[^}]*max-width: 766px;/);
  assert.match(css, /#donga-splash \.dsp-word \{[^}]*width: 100%;[^}]*height: auto;/);
});

/**
 * 11/12/2026: trên WebKit (Safari máy Mac, mọi trình duyệt trên iPhone / iPad) trang chờ 14–22 giây mới hiện. useFonts của expo-font 58
 * nối từng @font-face vào cùng một thẻ <style> rồi chờ document.fonts.load(); WebKit tạo lại các phông khi bảng kiểu đổi nên lời hứa
 * của các phông trước không bao giờ xong, ứng dụng chờ hết 12 giây. Bản web nạp phông bằng FontFace (hooks/use-app-fonts.web.ts).
 */
test('phông chữ trên web nạp bằng FontFace, không qua useFonts của expo-font (WebKit chờ 12 giây)', async () => {
  const layout = read('app', '_layout.tsx');
  assert.match(layout, /import \{ useAppFonts \} from '@\/hooks\/use-app-fonts';/);
  // không gọi và không nhập useFonts (chú thích nhắc tên thì được)
  assert.doesNotMatch(layout, /\buseFonts\s*\(/);
  assert.doesNotMatch(layout, /^import[^;]*from 'expo-font'/m);
  // bản điện thoại giữ useFonts; bản web không gọi useFonts
  assert.match(read('hooks', 'use-app-fonts.ts'), /export \{ useFonts as useAppFonts \} from 'expo-font';/);
  const src = read('hooks', 'use-app-fonts.web.ts');
  assert.doesNotMatch(src, /\buseFonts\s*\(/);
  assert.doesNotMatch(src, /^import[^;]*\buseFonts\b/m);
  assert.match(src, /new Face\(family, `url\(\$\{JSON\.stringify\(url\)\}\)`\)/);

  const ts = require('typescript');
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText;
  const mod = { exports: {} };
  const fallback = [];
  const stubs = { react: { useEffect() {}, useState: (v) => [v, () => {}] }, 'expo-font': { loadAsync: (m) => { fallback.push(m); return Promise.resolve(); } } };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (m) => stubs[m]);
  const { loadWebFonts, fontUri, WEB_FONT_TIMEOUT_MS } = mod.exports;
  assert.equal(WEB_FONT_TIMEOUT_MS, 12000);

  // bản build web: mỗi tệp .ttf là một chuỗi địa chỉ; { uri } như expo-font; mã số của Metro thì để expo-font tự đọc
  assert.equal(fontUri('/assets/a/Manrope_400Regular.abc.ttf'), '/assets/a/Manrope_400Regular.abc.ttf');
  assert.equal(fontUri({ uri: '/x.ttf' }), '/x.ttf');
  assert.equal(fontUri({ default: '/y.ttf' }), '/y.ttf');
  assert.equal(fontUri(12), null);
  assert.equal(fontUri(''), null);

  // mỗi phông một FontFace thêm vào document.fonts; xong khi tất cả tải xong
  const added = [];
  const make = (behave) => class {
    constructor(family, source) { this.family = family; this.source = source; }
    load() { return behave(this.family); }
  };
  const doc = { fonts: { add: (f) => added.push(f) } };
  const ok = await loadWebFonts({ A: '/a.ttf', B: '/b "x".ttf' }, { doc, Face: make(() => Promise.resolve()), timeoutMs: 500 });
  assert.equal(ok, undefined);
  assert.deepEqual(added.map((f) => [f.family, f.source]), [['A', 'url("/a.ttf")'], ['B', 'url("/b \\"x\\".ttf")']]);

  // một phông lỗi → lỗi (bố cục gốc vẫn vẽ trang bằng phông dự phòng)
  await assert.rejects(loadWebFonts({ A: '/a.ttf' }, { doc, Face: make(() => Promise.reject(new Error('mạng'))), timeoutMs: 500 }), /mạng/);
  // phông không bao giờ xong (như lời hứa treo trên WebKit) → hết giờ chờ thì báo lỗi, không treo trang
  const t0 = Date.now();
  await assert.rejects(loadWebFonts({ A: '/a.ttf' }, { doc, Face: make(() => new Promise(() => {})), timeoutMs: 60 }), /chưa tải xong/);
  assert.ok(Date.now() - t0 < 1000);
  // trình duyệt không có FontFace: không chặn trang
  assert.equal(await loadWebFonts({ A: '/a.ttf' }, { doc: undefined, Face: undefined }), undefined);
  assert.equal(fallback.length, 0);
});

/**
 * 11/12/2026: tiêu đề màn chờ đứng yên từ khung hình đầu. Trước đây tiêu đề, dòng "Đang tải…" và nút "Tải lại trang" cùng được căn giữa:
 * Chrome vẽ khung đầu khi mới đọc tới tiêu đề (CPU chậm, đo bằng wt9_tmp/v65/s181_dich_chuyen.cjs), dòng Đang tải vào sau đẩy tiêu đề lên
 * 23 px (dịch chuyển 0,0024); nút Tải lại hiện ra lúc mạng chậm cũng đẩy tiêu đề. Giờ chỉ khối tiêu đề được căn giữa, phần dưới treo bằng
 * position: absolute; lề dưới 65px giữ tiêu đề đúng chỗ cũ.
 */
test('màn chờ: chỉ tiêu đề được căn giữa, dòng Đang tải và nút Tải lại treo bên dưới nên không đẩy tiêu đề', () => {
  const html = read('public', 'index.html');
  assert.match(html, /<div class="dsp-stack">\s*<!-- dsp-title: [^\n]*-->\s*<div class="dsp-title">[\s\S]*?<!-- \/dsp-title -->\s*<div class="dsp-under">\s*<div class="dsp-pill" role="status" aria-live="polite">[\s\S]*?<\/div>\s*<button type="button" class="dsp-reload" onclick="location\.reload\(\)">Tải lại trang<\/button>\s*<\/div>\s*<\/div>/);
  const css = html.slice(html.indexOf('<style id="donga-splash-style">'), html.indexOf('</style>', html.indexOf('<style id="donga-splash-style">')));
  const rule = (sel) => { const m = css.match(new RegExp(sel.replace(/[.#]/g, '\\$&') + ' \\{([^}]*)\\}')); assert.ok(m, sel); return m[1]; };
  const under = rule('#donga-splash .dsp-under');
  assert.match(under, /position: absolute;/);
  assert.match(under, /top: 100%;/);
  assert.match(under, /padding-top: 18px;/);
  // 65px = 18px + dòng Đang tải cao 47px (44px + viền 1,5px hai bên): tiêu đề nằm đúng chỗ như khi cả cụm căn giữa
  assert.match(rule('#donga-splash .dsp-stack'), /margin: 0 0 65px;/);
  assert.match(rule('#donga-splash .dsp-pill'), /min-height: 44px;[\s\S]*border: 1\.5px solid/);
  assert.match(rule('#donga-splash .dsp-title'), /margin: 0;/);
  // nút Tải lại vẫn bấm được (màn chờ chặn chuột, riêng nút này nhận)
  assert.match(css, /#donga-splash\.dsp-slow \.dsp-reload \{[^}]*pointer-events: auto;/);
});

/**
 * 11/12/2026: Safari trên iPhone / iPad tự phóng to cả trang khi chạm vào ô nhập có chữ dưới 16 px (26 / 28 ô của ứng dụng ở cỡ điện thoại,
 * kể cả ô đăng nhập, đo bằng wt9_tmp/pw/kt_o_nhap.cjs) và không thu lại. Chỉ trên iOS, thẻ viewport thêm maximum-scale=1: chặn tự phóng to,
 * người dùng vẫn chụm hai ngón để phóng to (Safari bỏ qua giới hạn này với thao tác tay từ iOS 10). Android, máy tính giữ nguyên vì ở đó
 * maximum-scale chặn cả phóng to bằng tay.
 */
test('viewport: chỉ iPhone / iPad thêm maximum-scale=1 (không tự phóng to khi chạm ô nhập), máy khác vẫn phóng to được', () => {
  const html = read('public', 'index.html');
  const meta = html.match(/<meta name="viewport" content="([^"]+)" \/>/);
  assert.ok(meta, 'có thẻ viewport');
  assert.doesNotMatch(meta[1], /maximum-scale|user-scalable/);
  const m = html.match(/<script id="donga-ios-zoom">([\s\S]*?)<\/script>/);
  assert.ok(m, 'có đoạn mã cho iOS');
  // chạy trong <head>, trước mã của ứng dụng; viết theo ES5 như các đoạn mã khác trong trang
  assert.ok(html.indexOf('<script id="donga-ios-zoom">') > html.indexOf('<meta name="viewport"') && html.indexOf('<script id="donga-ios-zoom">') < html.indexOf('</head>'));
  acorn.parse(m[1], { ecmaVersion: 5 });
  const run = (nav) => {
    let content = meta[1];
    const tag = { setAttribute: (k, v) => { assert.equal(k, 'content'); content = v; } };
    new Function('navigator', 'document', m[1])(nav, { querySelector: (q) => (q === 'meta[name="viewport"]' ? tag : null) });
    return content;
  };
  const IOS = 'width=device-width, initial-scale=1, maximum-scale=1, shrink-to-fit=no';
  const SAFARI = 'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5';
  assert.equal(run({ userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) ${SAFARI} Mobile/15E148 Safari/604.1`, platform: 'iPhone', maxTouchPoints: 5 }), IOS);
  assert.equal(run({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1', platform: 'iPhone', maxTouchPoints: 5 }), IOS);
  // iPad (iPadOS 13 trở lên) báo là máy Mac nhưng có màn cảm ứng
  assert.equal(run({ userAgent: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${SAFARI} Safari/605.1.15`, platform: 'MacIntel', maxTouchPoints: 5 }), IOS);
  // Android, máy Mac, Windows: giữ nguyên
  assert.equal(run({ userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36', platform: 'Linux armv8l', maxTouchPoints: 5 }), meta[1]);
  assert.equal(run({ userAgent: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${SAFARI} Safari/605.1.15`, platform: 'MacIntel', maxTouchPoints: 0 }), meta[1]);
  assert.equal(run({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', platform: 'Win32', maxTouchPoints: 0 }), meta[1]);
});
