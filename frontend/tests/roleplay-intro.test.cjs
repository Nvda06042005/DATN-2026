const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.join(__dirname, '..');
function load(file, requireStub = () => { throw Error('Unexpected runtime dependency'); }) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 } }).outputText;
  vm.runInNewContext(code, { exports, require: requireStub });
  return exports;
}
const story = load('lib/roleplay-story.ts');

test('historical opening has its prior context, distinguishes the three campaigns and supplies source notes', () => {
  const chapters = story.ROLEPLAY_CHAPTERS;
  assert.equal(chapters[0].id,'foundation');
  assert.equal(chapters[0].year,1206);
  assert.equal(chapters[1].id,'west');
  assert.deepEqual(Array.from(chapters.slice(0,5),c=>c.year),[1206,1219,1223,1238,1240]);
  assert.match(chapters.find(c=>c.id==='warning').time,/1257/);
  assert.match(chapters.find(c=>c.id==='first').body,/Trần Thái Tông/);
  const later = chapters.find(c=>c.id==='later');
  assert.match(later.time,/1285.*1287–1288/);
  assert.match(later.body,/Vua đương triều là Trần Nhân Tông/);
  assert.match(later.body,/Thượng hoàng Trần Thánh Tông/);
  assert.ok(chapters.every(c=>c.source && c.question));
  assert.match(chapters[chapters.length-1].source,/hư cấu/);
});
