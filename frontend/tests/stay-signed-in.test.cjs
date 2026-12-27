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
async function run({ tokens, me, roles = ['student', 'teacher', 'school_admin'], signedOut }) {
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
    '@/lib/storage': { readToken: async (r) => store[r] ?? null, readTokenNow: (r) => store[r] ?? null, saveToken: async (r, t) => { if (t === null) delete store[r]; else store[r] = t; }, forgetToken: async (r, t) => { if (store[r] === t) delete store[r]; }, signedOutHere: (r) => (signedOut ?? []).includes(r) },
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

test('tab vừa bấm Đăng xuất vai trò nào thì /portal không tự mở lại tài khoản nhớ trên máy của vai trò đó (27/12/2026)', async () => {
  const r = await run({ tokens: { student: 's2', teacher: 't1' }, me: { s2: { role: 'student' }, t1: { role: 'teacher' } }, signedOut: ['student'] });
  assert.deepEqual(Array.from(r.last.accounts, (a) => a.role), ['teacher']);
  assert.deepEqual(r.store, { student: 's2', teacher: 't1' }, 'không xóa phiên của tab khác');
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

// ---- 27/12/2026 (người dùng: "cùng 1 trang chrome á thì 1 tab đăng xuất thì tab nếu nhân đôi cũng không có được đăng xuất theo") ----
/** Kho lưu trữ giả của trình duyệt (có length / key như localStorage thật) */
const memStore = () => {
  const map = new Map();
  return { map, get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => { map.set(k, String(v)); }, removeItem: (k) => { map.delete(k); } };
};
const transpile = (file) => ts.transpileModule(read('lib', file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
/** Một tab: localStorage dùng chung cả trình duyệt, sessionStorage riêng của tab */
function openTab(local, session = memStore()) {
  const load = (file, deps, extra = {}) => {
    const module = { exports: {} };
    vm.runInNewContext(`(function(require,module,exports){${transpile(file)}\n})`, extra)((k) => deps[k], module, module.exports);
    return module.exports;
  };
  const verified = load('verified-session.ts', {});
  return Object.assign(load('storage.ts', { 'react-native': { Platform: { OS: 'web' } }, 'expo-secure-store': {}, '@/lib/verified-session': verified }, { window: { localStorage: local, sessionStorage: session } }), { session });
}
const KEY = 'donga_token_school_admin_school_00000001';

test('mỗi tab giữ phiên riêng: đăng xuất ở một tab không làm tab nhân đôi, tab mở thêm đăng xuất theo; tab mới mở sau đó phải đăng nhập', async () => {
  const local = memStore();
  const A = openTab(local);
  await A.saveToken('school_admin', 'T1', '00000001');
  await A.saveToken('school_admin', 'T1');
  assert.equal(A.tabToken('school_admin', '00000001'), 'T1');
  assert.equal(local.getItem(KEY), 'T1', 'đăng nhập ghi cả phiên nhớ trên máy');
  // tab nhân đôi: Chrome chép sessionStorage của tab gốc; tab mở thêm: sessionStorage trống, vào bằng phiên nhớ trên máy rồi giữ bản riêng
  const copied = memStore();
  for (const [k, v] of A.session.map) copied.setItem(k, v);
  const B = openTab(local, copied);
  const C = openTab(local);
  assert.equal(C.tabToken('school_admin', '00000001'), null);
  assert.equal(await C.readToken('school_admin', '00000001'), 'T1');
  C.keepInTab('school_admin', 'T1', '00000001');
  const offA = A.markTabUse('T1'), offB = B.markTabUse('T1'), offC = C.markTabUse('T1');
  assert.equal(A.otherTabUses('T1'), true);
  assert.equal(A.otherTabUses('khác'), false);
  for (const [k, v] of local.map) if (k.startsWith('donga_tab_')) assert.ok(!v.includes('T1'), 'mục của tab không chứa token');
  // tab A đăng xuất: bỏ phiên của tab A và phiên nhớ trên máy, phiên riêng của B, C giữ nguyên
  offA();
  await A.forgetToken('school_admin', 'T1', '00000001');
  await A.forgetToken('school_admin', 'T1');
  assert.equal(await A.readToken('school_admin', '00000001'), null);
  assert.equal(local.getItem(KEY), null);
  assert.equal(await B.readToken('school_admin', '00000001'), 'T1');
  assert.equal(await C.readToken('school_admin', '00000001'), 'T1');
  assert.equal(await openTab(local).readToken('school_admin', '00000001'), null, 'tab mới mở sau khi đăng xuất thì hiện form đăng nhập');
  assert.equal(A.otherTabUses('T1'), true, 'B, C còn dùng nên máy chủ chưa thu hồi');
  // tab A vừa bấm Đăng xuất: dấu chỉ ở tab A, đăng nhập lại ở tab A thì bỏ dấu
  A.markSignedOut('school_admin', '00000001');
  assert.equal(A.signedOutHere('school_admin', '00000001'), true);
  assert.equal(B.signedOutHere('school_admin', '00000001'), false);
  await A.saveToken('school_admin', 'T2', '00000001');
  assert.equal(A.signedOutHere('school_admin', '00000001'), false);
  await A.forgetToken('school_admin', 'T2', '00000001');
  offB(); offB(); offC();
  assert.equal(A.otherTabUses('T1'), false, 'tab cuối cùng đăng xuất thì thu hồi trên máy chủ');
  assert.deepEqual([...local.map.keys()].filter((k) => k.startsWith('donga_tab_')), []);
});

test('bỏ phiên chỉ bỏ đúng phiên đó: tab khác đã đăng nhập tài khoản khác thì phiên nhớ trên máy giữ nguyên; mục tab cũ quá 7 ngày bị bỏ qua', async () => {
  const local = memStore();
  const A = openTab(local), B = openTab(local);
  await A.saveToken('teacher', 'X1');
  await B.saveToken('teacher', 'Y1');
  assert.equal(await A.readToken('teacher'), 'X1', 'đăng nhập ở tab B không đổi tab A');
  await A.forgetToken('teacher', 'X1');
  assert.equal(await A.readToken('teacher'), 'Y1', 'tab A không còn phiên riêng thì đọc phiên nhớ trên máy');
  assert.equal(local.getItem('donga_token_teacher'), 'Y1');
  await B.saveToken('teacher', null);
  assert.equal(await B.readToken('teacher'), null);
  const before = new Set(local.map.keys());
  const off = B.markTabUse('Z1');
  const entry = [...local.map.keys()].find((k) => !before.has(k));
  assert.ok(entry && entry.startsWith('donga_tab_'));
  local.setItem(entry, JSON.stringify({ ...JSON.parse(local.getItem(entry)), at: Date.now() - 8 * 24 * 60 * 60_000 }));
  local.setItem('donga_tab_hong', '{không phải JSON');
  assert.equal(A.otherTabUses('Z1'), false);
  assert.equal(local.getItem(entry), null, 'mục cũ đã xóa');
  assert.equal(local.getItem('donga_tab_hong'), null);
  off();
});

test('PortalApp: đăng xuất chỉ thu hồi phiên trên máy chủ khi không còn tab khác dùng; tab đã có phiên riêng không theo đăng nhập / đăng xuất của tab khác', () => {
  const auth = read('components', 'auth.tsx');
  assert.match(auth, /const shared = token \? otherTabUses\(token\) : false;\s*try \{\s*if \(token && !shared\) await authApi\.logout\(token\);/);
  assert.match(auth, /shared \? 'Đã đăng xuất ở tab này\. Tab khác đang mở vẫn giữ đăng nhập\.'/);
  const listener = auth.slice(auth.indexOf('const storageChanged'), auth.indexOf("window.addEventListener('storage', storageChanged)"));
  assert.ok(listener.indexOf('if (tabToken(portal, school?.school_code) || (school && tabToken(portal))) return;') > 0);
  assert.ok(listener.indexOf('return;') < listener.indexOf('void run(true)'));
  // xác minh xong chỉ giữ bản cho tab, không ghi lại phiên nhớ trên máy; đăng xuất / 401 chỉ bỏ đúng phiên đó
  assert.match(auth, /keepInTab\(portal, saved, school\?\.school_code\);/);
  assert.doesNotMatch(auth, /saveToken\(portal, saved|saveToken\(portal, null/);
  assert.match(auth, /void forgetToken\(portal, token, school\?\.school_code\);\s*if \(school\) void forgetToken\(portal, token\);/);
  // tab vừa bấm Đăng xuất không tự vào lại bằng phiên nhớ trên máy (kể cả khi tab hiện lại hay tab khác đăng nhập tài khoản khác)
  const check = auth.slice(auth.indexOf('const own = tabToken(portal, school?.school_code)'), auth.indexOf('if (!saved) {'));
  assert.match(check, /if \(saved && saved !== own && \(signedOutHere\(portal, school\?\.school_code\) \|\| \(school && signedOutHere\(portal\)\)\)\) \{\s*setToken\(null\); setUser\(null\); setOffline\(null\); return;/);
  const out = auth.slice(auth.indexOf('const logout = useCallback'), auth.indexOf('const expired = useCallback'));
  assert.equal((out.match(/signedOut\(\);/g) ?? []).length, 2, 'đăng xuất (kể cả khi phiên đã hết) đều ghi dấu');
  assert.match(auth, /markSignedOut\(portal, school\?\.school_code\);\s*if \(school\) markSignedOut\(portal\);/);
  // tab đang đăng nhập ghi dấu; hook đứng trước mọi lệnh return sớm
  const mark = auth.indexOf('useEffect(() => (signedIn && token ? markTabUse(token) : undefined), [signedIn, token]);');
  assert.ok(mark > 0 && mark < auth.indexOf('if (reconnecting) return'));
  assert.match(read('components', 'saved-accounts.tsx'), /await forgetToken\(role, token\);/);
});
