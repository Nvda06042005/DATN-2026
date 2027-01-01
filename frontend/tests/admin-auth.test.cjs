const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function loadAuth({ baseUrl = 'https://api.example.test/', respond = () => ({}) } = {}) {
  const modules = new Map();
  const requests = [];
  const fetchMock = async (url, options) => {
    requests.push({ url, ...options });
    const reply = await respond(url, options);
    return { ok: (reply.status ?? 200) < 400, status: reply.status ?? 200, json: async () => reply.body ?? reply };
  };
  const load = name => {
    if (modules.has(name)) return modules.get(name).exports;
    const file = path.join(__dirname, '..', name.replace('@/', '') + '.ts');
    const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const module = { exports: {} };
    modules.set(name, module);
    const run = new vm.Script(`(function(require,module,exports,process,fetch,AbortController,setTimeout,clearTimeout){${compiled}\n})`, { filename: file }).runInThisContext();
    run(load, module, module.exports, { env: { EXPO_PUBLIC_API_URL: baseUrl } }, fetchMock, AbortController, setTimeout, clearTimeout);
    return module.exports;
  };
  return { auth: load('@/api/authApi'), client: load('@/api/client'), portals: load('@/lib/school-portal'), requests };
}

const rootUser = { id: 1, username: 'test-root', full_name: 'Test Root', role: 'root_admin', must_change_password: false };
const rootSession = { token: 'test-token', user: rootUser };

test('Recent /me is reused, forced verification and 401/logout invalidate it', async () => {
  let unauthorized = false;
  const { auth, requests } = loadAuth({ respond: url => url.endsWith('/logout') ? { ok: true } : unauthorized ? { status: 401, body: { detail: 'Hết phiên' } } : rootUser });
  await auth.getMe('cached-token'); await auth.getMe('cached-token');
  assert.equal(requests.length, 1);
  unauthorized = true; await assert.rejects(auth.getMe('cached-token', true), e => e.status === 401);
  unauthorized = false; await auth.getMe('cached-token'); assert.equal(requests.length, 3);
  await auth.logout('cached-token'); await auth.getMe('cached-token'); assert.equal(requests.length, 5);
});

test('Không gửi thông tin đăng nhập khi chưa cấu hình địa chỉ API', async () => {
  const { auth, requests } = loadAuth({ baseUrl: '' });
  await assert.rejects(auth.loginToPortal('test-root', 'test-password', 'root_admin'), error => error.status === 0);
  assert.equal(requests.length, 0);
});

test('Đăng nhập gửi đúng cổng quản trị tổng và giữ mật khẩu trong body', async () => {
  const { auth, requests } = loadAuth({ respond: () => rootSession });
  assert.deepEqual(await auth.loginToPortal('test-root', 'test-password', 'root_admin'), rootSession);
  assert.equal(requests[0].url, 'https://api.example.test/api/auth/login');
  assert.equal(requests[0].method, 'POST');
  assert.deepEqual(JSON.parse(requests[0].body), { username: 'test-root', password: 'test-password', portal: 'root_admin' });
});

test('Từ chối phiên của vai trò khác và phản hồi thiếu token', async () => {
  const wrongRole = loadAuth({ respond: () => ({ token: 'test-token', user: { ...rootUser, role: 'teacher' } }) });
  await assert.rejects(wrongRole.auth.loginToPortal('test-user', 'test-password', 'root_admin'), error => error.status === 403);
  const missingToken = loadAuth({ respond: () => ({ user: rootUser }) });
  await assert.rejects(missingToken.auth.loginToPortal('test-root', 'test-password', 'root_admin'), error => error.status === 502);
});

test('Khôi phục phiên kiểm tra vai trò trên máy chủ và gửi token trong header', async () => {
  const { auth, requests } = loadAuth({ respond: () => rootUser });
  assert.deepEqual(await auth.getMe('test-token'), rootUser);
  assert.equal(requests[0].method, 'GET');
  assert.equal(requests[0].headers.Authorization, 'Bearer test-token');
  assert.equal(requests[0].url.includes('test-token'), false);
});

test('Quên mật khẩu và đặt lại bằng OTP dùng đúng API', async () => {
  const { auth, requests } = loadAuth({ respond: () => ({ ok: true }) });
  await auth.requestPasswordReset('test-root');
  await auth.resetPassword('test-root', '123456', 'new-test-password1');
  assert.equal(requests[0].url, 'https://api.example.test/api/auth/forgot-password');
  assert.deepEqual(JSON.parse(requests[0].body), { identifier: 'test-root' });
  assert.deepEqual(JSON.parse(requests[1].body), { identifier: 'test-root', otp: '123456', new_password: 'new-test-password1' });
  assert.equal(requests[1].headers.Authorization, undefined);
});

test('Gửi lại mã xác thực hai lớp: phiếu cũ đổi lấy phiếu mới qua /api/auth/2fa/resend, không kèm token đăng nhập', async () => {
  const fresh = { two_factor: true, method: 'email', challenge: 'n'.repeat(40), expires_in: 300 };
  const { auth, requests } = loadAuth({ respond: () => fresh });
  assert.deepEqual(await auth.resendTwoFactor('o'.repeat(40), 'root_admin'), fresh);
  assert.equal(requests[0].url, 'https://api.example.test/api/auth/2fa/resend');
  assert.equal(requests[0].method, 'POST');
  assert.deepEqual(JSON.parse(requests[0].body), { challenge: 'o'.repeat(40), portal: 'root_admin' });
  assert.equal(requests[0].headers.Authorization, undefined);
  const expired = loadAuth({ respond: () => ({ status: 401, body: { detail: 'Phiên xác thực đã hết hạn. Hãy đăng nhập lại.' } }) });
  await assert.rejects(expired.auth.resendTwoFactor('o'.repeat(40), 'root_admin'), (error) => error.status === 401 && error.message === 'Phiên xác thực đã hết hạn. Hãy đăng nhập lại.');
});

test('Quên mật khẩu ba bước: nhập mã nhận phiếu, rồi đặt mật khẩu bằng phiếu (không gửi lại mã, không kèm token đăng nhập)', async () => {
  const ticket = 't'.repeat(40);
  const { auth, requests } = loadAuth({ respond: (url) => (url.endsWith('/verify-reset-code') ? { reset_token: ticket, expires_in: 600 } : { ok: true }) });
  const res = await auth.verifyResetCode('test-root', '123456');
  assert.deepEqual(res, { reset_token: ticket, expires_in: 600 });
  await auth.resetPasswordWithTicket(res.reset_token, 'new-test-password1');
  assert.equal(requests[0].url, 'https://api.example.test/api/auth/verify-reset-code');
  assert.equal(requests[0].method, 'POST');
  assert.deepEqual(JSON.parse(requests[0].body), { identifier: 'test-root', otp: '123456' });
  assert.equal(requests[1].url, 'https://api.example.test/api/auth/reset-password');
  assert.deepEqual(JSON.parse(requests[1].body), { reset_token: ticket, new_password: 'new-test-password1' });
  for (const r of requests) assert.equal(r.headers.Authorization, undefined);
});

test('Đổi mật khẩu nhận phiên mới và đăng xuất thu hồi đúng phiên', async () => {
  const { auth, requests } = loadAuth({ respond: () => rootSession });
  await auth.changePassword('test-token', 'old-test-password', 'new-test-password1');
  await auth.logout('test-token');
  assert.deepEqual(JSON.parse(requests[0].body), { current_password: 'old-test-password', new_password: 'new-test-password1' });
  assert.equal(requests[0].headers.Authorization, 'Bearer test-token');
  assert.equal(requests[1].url, 'https://api.example.test/api/auth/logout');
  assert.equal(requests[1].method, 'POST');
  assert.deepEqual(JSON.parse(requests[1].body), {});
});

test('Mật khẩu tạm (01/01/2027): "Hủy" gọi đúng API, giữ token và nhớ tài khoản đã bỏ qua; cửa sổ không còn khóa trang', async () => {
  const skipped = { ...rootUser, role: 'school_admin', must_change_password: true, password_prompt_skipped_at: '2027-01-01T08:00:00+00:00' };
  const { auth, requests } = loadAuth({ respond: () => skipped });
  const user = await auth.skipPasswordChange('temp-token');
  assert.equal(user.password_prompt_skipped_at, skipped.password_prompt_skipped_at);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://api.example.test/api/auth/skip-password-change');
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].headers.Authorization, 'Bearer temp-token');
  await auth.getMe('temp-token'); // /me vừa nhớ tài khoản đã bỏ qua nên không hỏi lại máy chủ
  assert.equal(requests.length, 1);
  const page = fs.readFileSync(path.join(__dirname, '..', 'components', 'auth.tsx'), 'utf8');
  assert.match(page, /if \(user\.must_change_password && !user\.password_prompt_skipped_at\) \{/);
  assert.match(page, /onCancel=\{skip\}/);
  assert.match(page, /<Btn title="Hủy" tone="giay" onPress=\{cancel\}/);
  assert.doesNotMatch(page, /Trang đang khóa|Bắt buộc ở lần đăng nhập đầu tiên|title=\{forced \? 'Đăng xuất'/);
});

test('Hiển thị lỗi xác thực và lỗi mất kết nối', async () => {
  const invalid = loadAuth({ respond: () => ({ status: 401, body: { detail: 'Thông tin đăng nhập chưa đúng.' } }) });
  await assert.rejects(invalid.auth.loginToPortal('test-root', 'invalid', 'root_admin'), error => error.status === 401 && error.message === 'Thông tin đăng nhập chưa đúng.');
  const offline = loadAuth({ respond: () => { throw new Error('offline'); } });
  await assert.rejects(offline.auth.getMe('test-token'), error => error.status === 0);
});

for (const role of ['student', 'teacher', 'school_admin']) {
  test(`Đăng nhập chung gửi đúng vai trò ${role} và nhận phiên tương ứng`, async () => {
    const user = { ...rootUser, id: 10, username: 'school-test', role };
    const session = { token: 'school-test-token', user };
    const { auth, requests } = loadAuth({ respond: () => session });
    assert.deepEqual(await auth.loginWithPassword('school-test', 'example-password1', role), session);
    assert.equal(JSON.parse(requests[0].body).portal, role);
  });
  test(`Chọn ${role} không nhận được phiên quản trị tổng`, async () => {
    const { auth } = loadAuth({ respond: () => rootSession });
    await assert.rejects(auth.loginWithPassword('school-test', 'example-password1', role), error => error.status === 403);
  });
}

test('Quản trị trường có hai lớp chưa nhận token trước khi xác thực và phải giữ đúng cổng', async () => {
  const challenge = { two_factor: true, method: 'totp', challenge: 'synthetic-challenge', expires_in: 300 };
  const user = { ...rootUser, role: 'school_admin' };
  const { auth, requests } = loadAuth({ respond: url => url.endsWith('/2fa/verify') ? { token: 'school-test-token', user } : challenge });
  const pending = await auth.loginWithPassword('school-test', 'example-password1', 'school_admin');
  assert.deepEqual(pending, challenge);
  assert.equal(pending.token, undefined);
  assert.deepEqual(await auth.verifyTwoFactor(pending.challenge, '123456', 'school_admin'), { token: 'school-test-token', user });
  assert.deepEqual(JSON.parse(requests[1].body), { challenge: 'synthetic-challenge', code: '123456', portal: 'school_admin' });
  const wrongSession = loadAuth({ respond: () => ({ token: 'other-token', user: { ...user, role: 'teacher' } }) });
  await assert.rejects(wrongSession.auth.verifyTwoFactor('synthetic-challenge', '123456', 'school_admin'), error => error.status === 403);
});

test('Lựa chọn vai trò từ URL chỉ nhận ba vai trò nhà trường và trỏ đúng khu vực', () => {
  const { portals } = loadAuth();
  assert.deepEqual(portals.SCHOOL_ROLES, ['student', 'teacher', 'school_admin']);
  assert.equal(portals.schoolRoleFromParam('teacher'), 'teacher');
  assert.equal(portals.schoolRoleFromParam(['school_admin', 'root_admin']), 'school_admin');
  for (const value of ['root_admin', 'admin', '', undefined]) assert.equal(portals.schoolRoleFromParam(value), 'student');
  assert.equal(portals.PORTAL_PATH.student, '/hoc-sinh');
  assert.equal(portals.PORTAL_PATH.teacher, '/giao-vien');
  assert.equal(portals.PORTAL_PATH.school_admin, '/portal?role=school_admin');
  assert.equal(portals.isSchoolRole('root_admin'), false);
});

test('Google mặc định là học sinh, không nhận phiên quản trị tổng', async () => {
  const { auth } = loadAuth({ respond: () => rootSession });
  await assert.rejects(auth.loginWithGoogle('synthetic-google-credential'), error => error.status === 403);
});

for (const role of ['student', 'teacher', 'school_admin', 'root_admin']) {
  test(`Google gửi đúng vai trò ${role} và từ chối phiên vai trò khác`, async () => {
    const session = { token: 'test-google-token', user: { ...rootUser, role, school_id: role === 'root_admin' ? null : 42 } };
    const { auth, requests } = loadAuth({ respond: () => session });
    assert.deepEqual(await auth.loginWithGoogle('synthetic-google-credential', role), session);
    assert.deepEqual(JSON.parse(requests[0].body), { id_token: 'synthetic-google-credential', portal: role });
    const wrong = loadAuth({ respond: () => role === 'root_admin' ? { token: 'teacher-token', user: { ...rootUser, role: 'teacher' } } : rootSession });
    await assert.rejects(wrong.auth.loginWithGoogle('synthetic-google-credential', role), error => error.status === 403);
  });
}

test('Google của quản trị trường trả thử thách hai lớp, chưa phải phiên đăng nhập', async () => {
  const challenge = { two_factor: true, method: 'email', challenge: 'test-google-challenge', expires_in: 300 };
  const { auth } = loadAuth({ respond: () => challenge });
  const result = await auth.loginWithGoogle('synthetic-google-credential', 'school_admin');
  assert.deepEqual(result, challenge);
  assert.equal(result.token, undefined);
});

test('Google quản lý tổng giữ thử thách hai lớp và chỉ nhận phiên root_admin sau khi xác thực', async () => {
  const challenge = { two_factor: true, method: 'totp', challenge: 'root-google-challenge', expires_in: 300 };
  const { auth, requests } = loadAuth({ respond: url => url.endsWith('/2fa/verify') ? rootSession : challenge });
  const pending = await auth.loginWithGoogle('synthetic-google-credential', 'root_admin');
  assert.deepEqual(pending, challenge);
  assert.equal(pending.token, undefined);
  assert.deepEqual(await auth.verifyTwoFactor(pending.challenge, '123456', 'root_admin'), rootSession);
  assert.deepEqual(JSON.parse(requests[1].body), { challenge: pending.challenge, code: '123456', portal: 'root_admin' });
});
