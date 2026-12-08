// 03/12/2026 (người dùng: "hay bị văng ra rồi phải đăng nhập lại lâu lắm … đăng nhập vô là vẫn bên trong tài khoản", cả bốn vai trò):
// máy còn giữ phiên thì không hiện form đăng nhập – kể cả khi máy chủ đang khởi động lại, khi một chức năng lẻ báo 401, hay khi về trang chủ rồi bấm "Vào học ngay".
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');

class ApiError extends Error { constructor(status, message) { super(message); this.status = status; } }

/** Chạy thật hook useSavedAccounts với React giả: kho phiên và máy chủ do bài kiểm tra điều khiển */
async function run({ tokens, me, roles = ['student', 'teacher', 'school_admin'] }) {
  const src = read('components', 'saved-accounts.tsx');
  const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
  const state = []; let idx = 0, effects = [];
  const react = {
    useState: (init) => { const i = idx++; if (!(i in state)) state[i] = typeof init === 'function' ? init() : init; return [state[i], (v) => { state[i] = typeof v === 'function' ? v(state[i]) : v; }]; },
    useEffect: (fn) => { effects.push(fn); }, useCallback: (fn) => fn, createElement: () => null, Fragment: 'f',
  };
  const store = { ...tokens };
  const mods = {
    react, 'react-native': {}, 'expo-router': {}, 'lucide-react-native': {},
    '@/api/authApi': { getMe: async (token) => { const r = me[token]; if (r instanceof Error) throw r; return r; } },
    '@/api/client': { ApiError, errorMessage: (e) => e.message },
    '@/lib/storage': { readToken: async (r) => store[r] ?? null, readTokenNow: (r) => store[r] ?? null, saveToken: async (r, t) => { if (t === null) delete store[r]; else store[r] = t; } },
  };
  const sandbox = { exports: {}, require: (n) => mods[n] ?? {}, setTimeout: () => 1, clearTimeout: () => undefined, Promise };
  vm.runInNewContext(out, sandbox);
  const first = sandbox.exports.useSavedAccounts(roles);
  for (const fn of effects) fn();
  await new Promise((r) => setImmediate(() => setImmediate(() => setTimeout(r, 5))));
  idx = 0; effects = [];
  return { first: first.kind, last: sandbox.exports.useSavedAccounts(roles), store };
}

test('không có phiên nào: hiện form đăng nhập ngay, không qua màn chờ', async () => {
  const r = await run({ tokens: {}, me: {} });
  assert.equal(r.first, 'none');
  assert.equal(r.last.kind, 'none');
});

test('một phiên còn hạn: vào thẳng tài khoản đó; nhiều phiên thì cho chọn', async () => {
  const one = await run({ tokens: { student: 's1' }, me: { s1: { role: 'student', full_name: 'A' } } });
  assert.equal(one.first, 'checking');
  assert.equal(one.last.kind, 'ready');
  assert.deepEqual(Array.from(one.last.accounts, (a) => a.role), ['student']);
  const two = await run({ tokens: { student: 's1', teacher: 't1' }, me: { s1: { role: 'student' }, t1: { role: 'teacher' } } });
  assert.deepEqual(Array.from(two.last.accounts, (a) => a.role), ['student', 'teacher']);
  // địa chỉ ghi rõ ?role=teacher: chỉ xét phiên giáo viên, nên máy đang là học sinh vẫn đăng nhập thêm được giáo viên
  const asked = await run({ tokens: { student: 's1' }, me: { s1: { role: 'student' } }, roles: ['teacher'] });
  assert.equal(asked.last.kind, 'none');
});

test('phiên hết hạn (401) thì bỏ và hiện form; máy chủ đang khởi động lại thì giữ phiên và chờ', async () => {
  const gone = await run({ tokens: { student: 's1' }, me: { s1: new ApiError(401, 'hết hạn') } });
  assert.equal(gone.last.kind, 'none');
  assert.deepEqual(gone.store, {});
  for (const status of [0, 502, 503]) {
    const wait = await run({ tokens: { student: 's1' }, me: { s1: new ApiError(status, 'Máy chủ đang khởi động lại') } });
    assert.equal(wait.last.kind, 'offline', String(status));
    assert.deepEqual(wait.store, { student: 's1' }, 'không được xóa phiên');
  }
});

test('/portal hỏi phiên đã lưu trước khi hiện form; "Dùng tài khoản khác" mở form mà không xóa phiên', () => {
  const portal = read('app', 'portal.tsx');
  assert.match(portal, /const saved = useSavedAccounts\(isSchoolRole\(params\.role\) \? \[params\.role\] : SCHOOL_ROLES\);/);
  assert.match(portal, /if \(!other && saved\.kind !== 'none'\) return <LoginTone><SavedAccounts state=\{saved\} onOther=\{\(\) => setOther\(true\)\} \/><\/LoginTone>;/);
  const saved = read('components', 'saved-accounts.tsx');
  assert.match(saved, /useEffect\(\(\) => \{ if \(only\) void open\(only\); \}/); // một tài khoản: tự mở
  assert.match(saved, /router\.replace\(await schoolSessionPath\(a\.token, a\.user\)/); // replace: bấm Quay lại không rơi về trang này
  assert.match(saved, /testID="saved-other"/);
});

test('trang riêng của trường: máy chủ đang khởi động lại thì chờ và tự nối lại, không hiện trang "đã có sự cố"', () => {
  const page = read('app', '[school].tsx');
  assert.match(page, /error\.status === 0 \|\| error\.status === 429 \|\| error\.status >= 500\) \? 'waiting' : 'failed'/);
  assert.match(page, /setInterval\(load, 5000\)/);
  assert.ok(page.indexOf('if (waiting) {') < page.indexOf('kind="crash"'));
});

test('cả bốn cổng (PortalApp): lỗi không phải 401 thì chờ máy chủ, tự nối lại mỗi 5 giây; 401 của một chức năng phải hỏi lại máy chủ mới đăng xuất', () => {
  const auth = read('components', 'auth.tsx');
  assert.match(auth, /if \(!\(err instanceof ApiError\) \|\| err\.status !== 401\) setOffline\(errorMessage\(err\)\);/);
  assert.match(auth, /const reconnecting = Boolean\(offline\) && \(!token \|\| !user\);/);
  assert.match(auth, /setTimeout\(\(\) => setAttempt\(\(n\) => n \+ 1\), 5000\)/);
  assert.ok(auth.includes('if (reconnecting) return <LoginWait>'));
  assert.ok(auth.indexOf('if (reconnecting) return') < auth.indexOf("if (portal === 'root_admin') return <LoginScreen"), 'màn chờ đứng trước form đăng nhập');
  assert.match(auth, /authApi\.getMe\(token, true\)\.catch\(\(err\) => \{ if \(err instanceof ApiError && err\.status === 401\) end\('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại\.'\); \}\);/);
  assert.doesNotMatch(auth, /expired: \(\) => end\(/);
});
