// Thông báo ngắn của trang học sinh lưu ở chuông (07/12/2026): lib/student-notes.ts
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');

const compiled = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/student-notes.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
/** Mỗi lần nạp là một thẻ trình duyệt mới; `disk` là localStorage dùng chung, null = trình duyệt chặn lưu trữ */
function open(disk) {
  const loaded = { exports: {} };
  const localStorage = disk ? { getItem: (k) => disk.get(k) ?? null, setItem: (k, v) => { disk.set(k, v); } } : { getItem() { throw new Error('chặn'); }, setItem() { throw new Error('chặn'); } };
  new vm.Script(`(function(module,exports,globalThis){${compiled}\n})`).runInThisContext()(loaded, loaded.exports, { localStorage });
  return loaded.exports;
}
const at = (m) => new Date(Date.UTC(2026, 11, 7, 3, m));
const texts = (n, user) => n.readNotes(user).map((x) => x.text);

test('mới nhất ở đầu, trùng nội dung thì đưa lên đầu và thành chưa đọc, tối đa 30 mục, riêng từng tài khoản', () => {
  const n = open(new Map());
  n.addNote(1, 'A', undefined, at(1));
  n.addNote(1, 'B', undefined, at(2));
  n.markNotesRead(1);
  n.addNote(1, 'A', undefined, at(3));
  assert.deepEqual(n.readNotes(1).map((x) => [x.text, x.read]), [['A', false], ['B', true]]);
  for (let i = 0; i < 40; i += 1) n.addNote(1, `câu ${i}`, undefined, at(4)); // cùng một thời điểm thì mã vẫn tăng dần
  const ids = n.readNotes(1).map((x) => x.id);
  assert.equal(ids.length, n.NOTES_MAX);
  assert.ok(ids.every((id, i) => i === 0 || id < ids[i - 1]));
  assert.deepEqual(texts(n, 2), []);
  assert.deepEqual(n.readNotes(undefined), []);
});

test('tải lại trang và mở thẻ thứ hai vẫn còn đủ; trình duyệt chặn lưu trữ thì vẫn nhớ trong lúc mở trang', () => {
  const disk = new Map();
  const a = open(disk), b = open(disk);
  a.addNote(1, 'A', undefined, at(1));
  b.addNote(1, 'B', undefined, at(2));
  a.addNote(1, 'C', undefined, at(3));
  assert.deepEqual(texts(open(disk), 1), ['C', 'B', 'A']);
  disk.set('donga.student.notes.9', '{hỏng');
  assert.deepEqual(texts(open(disk), 9), []);
  const m = open(null);
  m.addNote(1, 'A', undefined, at(1));
  assert.deepEqual(texts(m, 1), ['A']);
});

test('danh sách chỉ đổi khi có thay đổi (useSyncExternalStore), người nghe được báo', () => {
  const n = open(new Map());
  let calls = 0;
  const stop = n.subscribeNotes(() => { calls += 1; });
  n.addNote(1, 'A', undefined, at(1));
  const same = n.readNotes(1);
  assert.equal(n.readNotes(1), same);
  n.markNotesRead(1, [12345]); // không có mục này
  assert.equal(n.readNotes(1), same);
  assert.equal(calls, 1);
  n.markNotesRead(1, [same[0].id]);
  assert.equal(calls, 2);
  stop();
  n.removeNotes(1);
  assert.deepEqual([texts(n, 1), calls], [[], 2]);
});

test('lên cấp / huy hiệu đã có thông báo của máy chủ thì bỏ bản trên máy, đã đọc thì đánh dấu đọc luôn bản máy chủ', () => {
  const n = open(new Map());
  n.addNote(1, 'Em vừa lên cấp 3!', 'achievement', at(1));
  n.addNote(1, 'Em vừa lên cấp 3!', undefined, at(2)); // dòng nhỏ dưới chuông ghi lại cùng câu: vẫn là một mục Thành tích
  n.addNote(1, 'Đã cất Đại đao', undefined, at(3));
  assert.deepEqual(n.readNotes(1).map((x) => x.kind), ['system', 'achievement']);
  n.markNotesRead(1);
  assert.deepEqual([...n.settleNotes(1, [{ id: 7, body: 'Chúc mừng! Em vừa lên cấp 3! Học tiếp nhé.', read_at: null }, { id: 8, body: 'Đã cất Đại đao', read_at: null }])], [7]);
  assert.deepEqual(texts(n, 1), ['Đã cất Đại đao']);
});
