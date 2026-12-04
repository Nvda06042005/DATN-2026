// 04/12/2026: gọi sẵn một lệnh đọc mà màn sắp hiện sẽ cần – dùng đúng một lần, không dùng lại sau khi đã ghi dữ liệu hay đổi tài khoản
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function load() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'api', 'client.ts'), 'utf8');
  const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const calls = [];
  const clock = { now: 1_000_000 };
  const sandbox = {
    exports: {}, require: () => ({ forgetVerifiedUser() {} }), process: { env: { EXPO_PUBLIC_API_URL: 'http://may-chu' } }, AbortController, Map, Promise, setTimeout: () => 1, clearTimeout: () => undefined,
    Date: { now: () => clock.now }, JSON, Error,
    fetch: async (url, init) => {
      calls.push(`${init.method ?? 'GET'} ${url.replace('http://may-chu', '')} ${init.headers?.Authorization ?? ''}`.trim());
      const n = calls.length;
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ n }), text: async () => JSON.stringify({ n }) };
    },
  };
  vm.runInNewContext(out, sandbox);
  return { api: sandbox.exports, calls, clock };
}

test('gọi sẵn rồi gọi thật: chỉ một yêu cầu; lần gọi sau đó đọc lại từ máy chủ', async () => {
  const { api, calls } = load();
  api.prefetch('/api/game/quests', 'A');
  api.prefetch('/api/game/quests', 'A'); // hai nơi cùng gọi sẵn cũng chỉ một yêu cầu
  assert.equal((await api.apiRequest('/api/game/quests', { token: 'A' })).n, 1);
  assert.equal(calls.length, 1);
  assert.equal((await api.apiRequest('/api/game/quests', { token: 'A' })).n, 2);
});

test('tài khoản khác, quá 10 giây hoặc vừa ghi dữ liệu thì không dùng kết quả gọi sẵn', async () => {
  const { api, calls, clock } = load();
  api.prefetch('/api/game/quests', 'A');
  await api.apiRequest('/api/game/quests', { token: 'B' });
  assert.deepEqual(calls.map((c) => c.split(' ').pop()), ['A', 'B']);
  clock.now += 11_000;
  await api.apiRequest('/api/game/quests', { token: 'A' });
  assert.equal(calls.length, 3);
  api.prefetch('/api/game/league', 'A');
  await api.apiRequest('/api/saga/stages/1/fish', { token: 'A', body: {} });
  await api.apiRequest('/api/game/league', { token: 'A' });
  assert.equal(calls.filter((c) => c.includes('/api/game/league')).length, 2);
});
