// 05/12/2026: bước "Vào trận đánh" chơi ngay trên 12 tranh vẽ (người dùng: "2D quá xấu", gửi ảnh 7–12).
// Luật chơi ở lib/battle-engine.ts, dùng chung cho bản web và bản điện thoại. Kiểm thử chạy thật luật chơi với dữ liệu
// 12 trận bằng một "học sinh máy" có bốn kiểu chơi: trận nào cũng phải thắng được, chọn sai kế không được 3 sao,
// còn đứng yên không bấm gì thì không thắng được trận nào.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const cache = {};
function load(name) {
  if (cache[name]) return cache[name];
  const src = fs.readFileSync(path.join(root, 'lib', `${name}.ts`), 'utf8');
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  cache[name] = mod.exports;
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (m) => load(m.replace('@/lib/', '')));
  return (cache[name] = mod.exports);
}
const { createBattle } = load('battle-engine');
const { TOPDOWN_CHAPTERS } = load('topdown-chapters');
const { BATTLE_SCENES } = load('battle-scenes');

const seeded = (n) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Học sinh máy: nghĩ lại sau mỗi `slow` giây; `skill` = có bấm nút kỹ năng khi đánh nhau không */
function play(ch, { buff = true, seed = 1, slow = 0.35, skill = true, idle = false, limit = 240 } = {}) {
  let out = null;
  const b = createBattle(ch, { buff, weapon: 'gay-tre', random: seeded(seed * 7919 + ch.id), onFinish: (r) => { out = r; } });
  const s = b.state;
  const dt = 1 / 60;
  let think = 0; let t = 0;
  while (!out && t < limit) {
    t += dt; think -= dt;
    if (!idle && think <= 0 && !s.result) {
      think = slow;
      const h = s.hero;
      const alive = s.foes.filter((e) => e.hp > 0);
      const near = alive.slice().sort((p, q) => gap(p, h) - gap(q, h))[0];
      const mode = ch.gameplayMode;
      if (mode === 'combat-push') {
        if (skill && near && gap(near, h) < 200) b.act();
        if (near && !s.goal) b.tap(near.x, near.y - 34 * b.sizeAt(near.y));
      } else if (mode === 'thanh-da' || mode === 'council-plan') {
        if (!s.goal) b.act();
      } else if (mode === 'stealth-sabotage') {
        const ship = alive.filter((e) => e.look === 'moored').sort((p, q) => gap(p, h) - gap(q, h))[0];
        if (ship) {
          if ((gap(ship, h) < 300 || gap(near, h) < 280) && h.skill <= 0 && h.dive <= 0) b.act();
          if (!s.goal) b.tap(ship.x, ship.y - 34 * b.sizeAt(ship.y));
        }
      } else if (s.tidePhase === 'stake') {
        if (!s.goal) b.act();
      } else if (s.tidePhase === 'lure') {
        const e = alive.find((x) => !x.lured);
        if (e && gap(e, h) > 240) { if (!s.goal) b.tap(e.x, e.y); if (s.goal) s.goal.foe = undefined; } else if (e) b.act();
        else if (!s.goal) b.tap(760, 440);
      } else b.act();
    }
    b.step(dt, { x: 0, y: 0 });
  }
  return out;
}

test('mỗi trận có cảnh trên tranh, và mỗi chỗ phải tới làm việc đều có câu báo khi làm xong', () => {
  assert.equal(TOPDOWN_CHAPTERS.length, 12);
  for (const ch of TOPDOWN_CHAPTERS) {
    const scene = BATTLE_SCENES[ch.id];
    assert.ok(scene, `Trận ${ch.id} chưa có cảnh`);
    assert.ok(fs.existsSync(path.join(root, 'assets', 'battle', `${scene.art}.webp`)), `Thiếu tranh ${scene.art}`);
    const spots = Object.keys(scene.spots ?? {}).sort();
    assert.deepEqual(Object.keys(ch.tasks ?? {}).sort(), spots, `Trận ${ch.id}: việc trên tranh và câu báo không khớp`);
    for (const id of spots) assert.ok(ch.tasks[id].trim(), `Trận ${ch.id}: việc ${id} chưa có câu báo`);
    if (ch.gameplayMode === 'council-plan' || ch.gameplayMode === 'thanh-da') assert.equal(spots.length, ch.objectiveTarget, `Trận ${ch.id}`);
  }
});

test('cả 12 trận đều thắng được với bốn kiểu chơi; chọn sai kế không được 3 sao', () => {
  const styles = [
    { name: 'đúng kế, nhanh', buff: true, slow: 0.35, skill: true },
    { name: 'sai kế, nhanh', buff: false, slow: 0.35, skill: true },
    { name: 'đúng kế, chậm, không dùng kỹ năng', buff: true, slow: 1.2, skill: false },
    { name: 'sai kế, chậm, không dùng kỹ năng', buff: false, slow: 1.2, skill: false },
  ];
  for (const ch of TOPDOWN_CHAPTERS) {
    for (const style of styles) {
      for (const seed of [1, 2]) {
        const out = play(ch, { ...style, seed });
        assert.ok(out?.won, `Trận ${ch.id} (${ch.shortTitle}), ${style.name}, lần ${seed}: ${out ? out.failReason : 'chưa xong sau 4 phút'}`);
        assert.ok(out.stars >= 1 && out.stars <= 3, `Trận ${ch.id}: ${out.stars} sao`);
        if (!style.buff) assert.ok(out.stars <= 2, `Trận ${ch.id}: chọn sai kế mà được ${out.stars} sao`);
      }
    }
  }
});

test('đứng yên không bấm gì thì không thắng được trận nào (nhân vật và tướng đi cùng không tự đánh hộ)', () => {
  for (const ch of TOPDOWN_CHAPTERS) {
    const out = play(ch, { idle: true, limit: 300 });
    assert.ok(!out?.won, `Trận ${ch.id} (${ch.shortTitle}) đứng yên vẫn thắng`);
  }
});
