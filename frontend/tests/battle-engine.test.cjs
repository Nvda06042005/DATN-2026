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
const { createBattle, buildGround, CELL, GRID_W, BATTLE_WEAPONS } = load('battle-engine');
const { TOPDOWN_CHAPTERS } = load('topdown-chapters');
const { BATTLE_SCENES, BATTLE_W, BATTLE_H } = load('battle-scenes');
const { BATTLE_CAST } = load('battle-cast');

const seeded = (n) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Xem lời kể mở đầu như trên màn hình: câu nào có việc phải chờ thì đợi nhân vật diễn xong mới sang câu sau */
function watchStory(b, ch) {
  for (const name of [...ch.intro.map((_, i) => `intro-${i}`), 'tactic']) {
    b.cue(name);
    let k = 0;
    do { b.animate(1 / 30); k += 1 / 30; } while ((b.busy() || k < 1) && k < 15);
  }
}

/**
 * Học sinh máy: nghĩ lại sau mỗi `slow` giây; `skill` = có bấm nút kỹ năng khi đánh nhau không.
 * `story`: xem lời kể mở đầu rồi mới vào trận như trên màn hình (nhân vật trong tranh đã đi tới chỗ của họ); `watch` được gọi sau mỗi bước.
 */
function play(ch, { seed = 1, slow = 0.35, skill = true, idle = false, limit = 240, weapon = 'gay-tre', story = true, watch } = {}) {
  let out = null;
  const b = createBattle(ch, { weapon, random: seeded(seed * 7919 + ch.id), onFinish: (r) => { out = r; } });
  const s = b.state;
  const dt = 1 / 60;
  if (story) { watchStory(b, ch); b.cue('battle'); }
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
    watch?.(b, t);
  }
  return out && { ...out, cues: [...s.cues], battle: b };
}

/** Tên các tấm nhân vật chung (SPRITES trong components/portal/BattleMedia.ts) */
const media = fs.readFileSync(path.join(root, 'components', 'portal', 'BattleMedia.ts'), 'utf8');
const spriteBlock = media.slice(media.indexOf('export const SPRITES'), media.indexOf('};', media.indexOf('export const SPRITES')));
const SPRITE_KEYS = new Set([...spriteBlock.matchAll(/^\s+'?([a-z0-9-]+)'?: \{ at:/gm)].map((m) => m[1]));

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

// 01/01/2027 (người dùng: "bỏ câu hỏi trắc nghiệm đi, chỉ để chọn vũ khí để bắt đầu vào trận"): không còn bày kế; 3 sao nhờ đánh tốt
test('cả 12 trận đều thắng được với bốn kiểu chơi (không còn bày kế); đánh nhanh, dùng kỹ năng thì đạt 3 sao, chậm mà không dùng kỹ năng thì ít sao hơn', () => {
  const styles = [
    { name: 'nhanh, dùng kỹ năng', slow: 0.35, skill: true },
    { name: 'nhanh, dùng kỹ năng, cầm kiếm sắt', slow: 0.35, skill: true, weapon: 'kiem-sat' },
    { name: 'chậm, không dùng kỹ năng', slow: 1.2, skill: false },
    { name: 'chậm, không dùng kỹ năng, cầm kiếm sắt', slow: 1.2, skill: false, weapon: 'kiem-sat' },
  ];
  const stars = {};
  for (const ch of TOPDOWN_CHAPTERS) {
    for (const style of styles) {
      for (const seed of [1, 2]) {
        const out = play(ch, { ...style, seed });
        assert.ok(out?.won, `Trận ${ch.id} (${ch.shortTitle}), ${style.name}, lần ${seed}: ${out ? out.failReason : 'chưa xong sau 4 phút'}`);
        assert.ok(out.stars >= 1 && out.stars <= 3, `Trận ${ch.id}: ${out.stars} sao`);
        (stars[style.name] ??= []).push(out.stars);
      }
    }
  }
  const three = (name) => stars[name].filter((n) => n === 3).length;
  const sum = (name) => stars[name].reduce((a, n) => a + n, 0);
  console.log('    số lần 3 sao (trên 24):', Object.fromEntries(Object.keys(stars).map((k) => [k, three(k)])));
  assert.ok(three('nhanh, dùng kỹ năng') >= 12, `đánh tốt mà chỉ ${three('nhanh, dùng kỹ năng')}/24 lần 3 sao`);
  assert.ok(sum('chậm, không dùng kỹ năng') < sum('nhanh, dùng kỹ năng'), 'đánh chậm, không dùng kỹ năng phải ít sao hơn');
});

test('đứng yên không bấm gì thì không thắng được trận nào (nhân vật và tướng đi cùng không tự đánh hộ)', () => {
  for (const ch of TOPDOWN_CHAPTERS) {
    const out = play(ch, { idle: true, limit: 300 });
    assert.ok(!out?.won, `Trận ${ch.id} (${ch.shortTitle}) đứng yên vẫn thắng`);
  }
});

// 02/01/2027: bảng "Chuẩn bị vào trận" cho mua vũ khí ngay tại bảng, nên vũ khí nào cũng phải thắng được cả 12 trận khi em chỉ bấm
// vào giặc rồi để nhân vật tự đánh. Trước đây nhân vật dừng cách giặc 220 dù tầm tự đánh co theo cỡ người trong tranh: nỏ, hỏa tiễn
// dừng ngoài tầm tự bắn ở Bình Lệ Nguyên, bảo kiếm Long Tuyền dừng ngoài tầm chém ở Vân Đồn, em đứng yên chịu tên
test('vũ khí nào cũng thắng được cả 12 trận khi em bấm vào giặc rồi để nhân vật tự đánh', () => {
  const codes = Object.keys(BATTLE_WEAPONS);
  assert.ok(codes.length >= 8, `chỉ có ${codes.length} vũ khí`);
  for (const weapon of codes) {
    for (const ch of TOPDOWN_CHAPTERS) {
      for (const style of [{ slow: 0.35, skill: true }, { slow: 1.2, skill: false }]) {
        const out = play(ch, { weapon, seed: 3, ...style });
        assert.ok(out?.won, `Trận ${ch.id} (${ch.shortTitle}) cầm ${BATTLE_WEAPONS[weapon].name}, ${style.skill ? 'nhanh' : 'chậm'}: ${out ? out.failReason : 'chưa xong sau 4 phút'}`);
      }
    }
  }
});

// 06/12/2026 (người dùng: "còn lại tôi muốn di chuyển và hành động cho giống thoại … quân địch ngẫu nhiên xuất hiện thì không hay lắm")
/** Kích thước tấm ảnh webp (VP8X / VP8L / VP8) */
function webpSize(file) {
  const b = fs.readFileSync(file);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}

test('nhân vật vẽ trong tranh: có tấm ảnh, ô ảnh nằm trong tấm, kịch bản và cổng quân địch chỉ gọi nhân vật có thật', () => {
  for (const [art, cast] of Object.entries(BATTLE_CAST)) {
    const file = path.join(root, 'assets', 'battle', `${art}-vat.webp`);
    assert.ok(fs.existsSync(file), `Thiếu tấm nhân vật ${art}-vat.webp`);
    const [w, h] = webpSize(file);
    const ids = new Set(cast.actors.map((a) => a.id));
    assert.equal(ids.size, cast.actors.length, `${art}: trùng mã nhân vật`);
    for (const a of cast.actors) {
      // dân thường có đường chạy lánh; tướng, lính của ta không chạy
      if (a.role === 'dan') assert.ok(a.flee?.length, `${art}/${a.id}: dân thường chưa có đường chạy lánh`);
      else assert.ok(!a.flee && !a.scare && a.back === undefined, `${art}/${a.id}: chỉ dân thường mới chạy lánh`);
      // người, thuyền thêm vào cho khớp lời thoại: vẽ bằng tấm nhân vật chung, lúc đầu còn khuất (tranh không vẽ sẵn)
      if (a.sprite) {
        assert.ok(SPRITE_KEYS.has(a.sprite), `${art}/${a.id}: không có tấm nhân vật chung ${a.sprite}`);
        assert.ok(a.hidden, `${art}/${a.id}: người thêm vào phải khuất lúc đầu`);
        assert.ok(!a.zoom || (a.zoom >= 0.5 && a.zoom <= 2), `${art}/${a.id}: cỡ ${a.zoom} lạ`);
        continue;
      }
      const [x, y, cw, ch] = a.cell;
      assert.ok(x >= 0 && y >= 0 && x + cw <= w && y + ch <= h, `${art}/${a.id}: ô ${a.cell} ra ngoài tấm ${w}×${h}`);
    }
    // việc trên tranh mà kịch bản chờ (task-<mã>) phải có ở một trận dùng tranh này
    const spots = new Set(Object.values(BATTLE_SCENES).filter((sc) => sc.art === art).flatMap((sc) => Object.keys(sc.spots ?? {})));
    const allActs = [cast.acts, ...Object.values(cast.chapters ?? {}).map((c) => c.acts ?? {})];
    for (const [no, c] of Object.entries(cast.chapters ?? {})) assert.equal(BATTLE_SCENES[no]?.art, art, `${art}: kịch bản riêng cho trận ${no} không dùng tranh này`);
    for (const a of allActs) for (const name of Object.keys(a)) if (name.startsWith('task-')) assert.ok(spots.has(name.slice(5)), `${art}: kịch bản chờ việc ${name.slice(5)} không có trên tranh`);
    for (const [name, cues] of allActs.flatMap((a) => Object.entries(a))) {
      assert.match(name, /^(intro-\d+|tactic|battle|wave-\d+|task-[a-z0-9-]+|won|outro-\d+|tide-(lure|counter))$/, `${art}: đoạn kịch bản lạ ${name}`);
      for (const c of cues) {
        for (const id of [c.who].flat()) assert.ok(ids.has(id), `${art}/${name}: không có nhân vật ${id}`);
        for (const st of c.steps) {
          // bắn vào một nhân vật, hoặc bắn xuống một chỗ (kỵ binh giặc bắn tên dò nước sông Phù Lỗ)
          if (st.do === 'shoot') assert.ok(st.at ? ids.has(st.at) : Array.isArray(st.to), `${art}/${name}: bắn vào nhân vật không có ${st.at}`);
          if (st.do === 'go') assert.ok(st.to?.length || st.by || (st.near && ids.has(st.near)), `${art}/${name}: đi tới chỗ không rõ ${st.near ?? ''}`);
          if (st.do === 'ride' && st.on) assert.ok(ids.has(st.on), `${art}/${name}: đứng trên nhân vật không có ${st.on}`);
          if (st.do === 'shield' && st.from) assert.ok(ids.has(st.from), `${art}/${name}: che tên từ nhân vật không có ${st.from}`);
          if (st.do === 'label' || st.do === 'say') assert.ok(st.text.trim(), `${art}/${name}: nhãn trống`);
        }
        // việc làm song song không được kéo nhân vật đi chỗ khác (đụng việc đang đi)
        if (c.also) for (const st of c.steps) assert.ok(!['go', 'hop', 'turn'].includes(st.do), `${art}/${name}: việc song song ${st.do}`);
      }
    }
  }
  for (const [id, sc] of Object.entries(BATTLE_SCENES)) {
    // trận nào cũng có người, ngựa, thuyền vẽ trong tranh cử động được
    assert.ok(BATTLE_CAST[sc.art]?.actors.length, `Trận ${id}: tranh ${sc.art} chưa có nhân vật cử động`);
    const ids = new Set((BATTLE_CAST[sc.art]?.actors ?? []).map((a) => a.id));
    for (const g of sc.gates ?? []) if (typeof g.from === 'string') assert.ok(ids.has(g.from), `Trận ${id}: cổng ${g.from} không phải nhân vật trong tranh`);
    for (const w of sc.waveGates ?? []) for (const i of w) assert.ok(sc.gates?.[i], `Trận ${id}: đợt giặc gọi cổng ${i} không có`);
  }
});

// 01/01/2027 (người dùng: "chỗ nào hiện làm nhiệm vụ thì để xong rồi mới tới cái khác … phải đi theo trình tự chứ như lịch sử vậy")
test('việc trên tranh làm lần lượt theo thứ tự lịch sử: chỉ việc đầu tiên chưa xong là đang mở, việc sau chưa làm được', () => {
  const withTasks = TOPDOWN_CHAPTERS.filter((ch) => Object.keys(ch.tasks ?? {}).length);
  assert.deepEqual(withTasks.map((ch) => ch.id), [2, 4, 5, 11]);
  for (const ch of withTasks) {
    const order = Object.keys(ch.tasks);
    const b = createBattle(ch, { weapon: 'gay-tre', random: seeded(ch.id), onFinish: () => undefined });
    const s = b.state;
    assert.deepEqual(s.tasks.map((t) => t.id), order, `Trận ${ch.id}: việc chưa xếp theo thứ tự lịch sử`);
    assert.equal(b.hud().task, s.tasks[0].verb, `Trận ${ch.id}: thanh trên chưa ghi việc đầu tiên`);
    // đứng ngay chỗ việc thứ hai mà bấm nút: chưa làm được, nhân vật được chỉ tới việc đầu tiên
    const second = s.tasks[1];
    s.hero.x = second.x; s.hero.y = second.y;
    b.act();
    assert.equal(s.work, null, `Trận ${ch.id}: làm được việc ${second.id} khi việc ${order[0]} chưa xong`);
    assert.equal(s.goal?.task, order[0], `Trận ${ch.id}: nút chính chưa chỉ tới việc đầu tiên`);
    // chạm vào chỗ việc thứ hai cũng không chọn việc đó
    s.goal = null; b.tap(second.x, second.y - 30);
    assert.notEqual(s.goal?.task, second.id, `Trận ${ch.id}: chạm vào việc sau mà vẫn chọn được`);
    // chơi hết trận: các việc xong đúng thứ tự
    const out = play(ch, { seed: 1 });
    assert.ok(out?.won, `Trận ${ch.id}: chưa thắng`);
    assert.deepEqual(out.cues.filter((c) => c.startsWith('task-')).map((c) => c.slice(5)), order, `Trận ${ch.id}: việc xong sai thứ tự`);
  }
});

// 01/01/2027 (người dùng: "đánh nhau mà dân làng vẫn còn không lo chạy")
test('vào trận thì dân thường chạy lánh (hô "Chạy mau!") rồi khuất; thắng trận thì dân quay về chỗ cũ, trừ dân đã đi lánh hẳn', () => {
  let checked = 0;
  for (const ch of TOPDOWN_CHAPTERS) {
    if (!['combat-push', 'thanh-da'].includes(ch.gameplayMode)) continue;
    const folk = (BATTLE_CAST[BATTLE_SCENES[ch.id].art]?.actors ?? []).filter((a) => a.role === 'dan');
    if (!folk.length) continue;
    const gone = new Map(); let shouted = false; let away = null;
    const out = play(ch, {
      seed: 1,
      watch: (b, t) => {
        // dân đã rời chỗ trong lúc kể chuyện (xuống thuyền, vào kho) thì không còn ở đó để chạy
        away ??= new Set(b.state.cast.filter((a) => a.spec.role === 'dan' && !a.fled && a.alpha < 0.5).map((a) => a.spec.id));
        for (const a of b.state.cast) {
          if (a.spec.role !== 'dan') continue;
          if (a.fled && a.alpha < 0.05 && !gone.has(a.spec.id)) gone.set(a.spec.id, t);
        }
        if (b.state.notes.some((n) => n.text === 'Chạy mau!')) shouted = true;
      },
    });
    assert.ok(out?.won, `Trận ${ch.id}: chưa thắng`);
    if (folk.some((a) => a.scare !== 'near')) assert.ok(shouted, `Trận ${ch.id}: dân chạy mà không ai hô "Chạy mau!"`);
    for (const a of folk) {
      if (a.scare === 'near' || away.has(a.id)) continue;
      assert.ok(gone.has(a.id), `Trận ${ch.id}: ${a.id} chưa chạy lánh khi vào trận`);
      assert.ok(gone.get(a.id) < 25, `Trận ${ch.id}: ${a.id} chạy lánh quá chậm (${gone.get(a.id).toFixed(1)} giây)`);
    }
    // thắng trận: cho nhân vật trong tranh diễn thêm 3 giây
    const b = out.battle; const s = b.state;
    for (let k = 0; k < 3; k += 1 / 30) { if (s.done) b.animate(1 / 30); else b.step(1 / 30, { x: 0, y: 0 }); }
    for (const spec of folk) {
      const a = s.cast.find((c) => c.spec.id === spec.id);
      if (!gone.has(spec.id)) continue;
      if (spec.back === false) { assert.ok(a.alpha < 0.05, `Trận ${ch.id}: ${spec.id} đã đi lánh hẳn mà lại hiện ra`); continue; }
      assert.ok(!a.fled && a.alpha > 0.9, `Trận ${ch.id}: ${spec.id} chưa quay về sau khi thắng`);
      assert.ok(Math.abs(a.x - (spec.home[0] + spec.cell[2] / 2)) < 2 && Math.abs(a.y - (spec.home[1] + spec.cell[3])) < 2, `Trận ${ch.id}: ${spec.id} quay về sai chỗ`);
    }
    checked += 1;
  }
  assert.ok(checked >= 5, `chỉ kiểm được ${checked} trận có dân`);
});

// 01/01/2027 (người dùng: "Người chỉ huy thì cũng phải đi tham gia đánh trận luôn")
test('tướng, lính của ta vẽ trong tranh cùng xông vào đánh khi em đang chơi; em đứng yên thì họ cũng chờ', () => {
  const hits = {};
  for (const ch of TOPDOWN_CHAPTERS) {
    const chiefs = (BATTLE_CAST[BATTLE_SCENES[ch.id].art]?.actors ?? []).filter((a) => a.role === 'tuong' || a.role === 'linh');
    if (!chiefs.length || !['combat-push', 'thanh-da', 'bach-dang-master'].includes(ch.gameplayMode)) continue;
    const count = (opts) => {
      let n = 0; const last = new Map();
      const out = play(ch, {
        ...opts,
        watch: (b) => {
          for (const a of b.state.cast) {
            if (a.spec.role !== 'tuong' && a.spec.role !== 'linh') continue;
            if (a.atk > (last.get(a.spec.id) ?? 0) + 0.5) n += 1;
            last.set(a.spec.id, a.atk);
          }
        },
      });
      return { n, out };
    };
    const live = count({ seed: 1 });
    assert.ok(live.out?.won, `Trận ${ch.id}: chưa thắng`);
    hits[ch.id] = live.n;
    // đứng yên: sau 3 giây không thao tác thì tướng, lính không đánh nữa (không ai thắng hộ em)
    const idle = count({ idle: true, limit: 120 });
    assert.ok(!idle.out?.won, `Trận ${ch.id}: đứng yên vẫn thắng`);
    assert.ok(idle.n <= 4, `Trận ${ch.id}: em đứng yên mà tướng, lính vẫn đánh ${idle.n} lần`);
  }
  console.log('    số nhát đánh / loạt tên của tướng, lính trong tranh:', hits);
  for (const id of [3, 5, 6, 7, 8, 12]) assert.ok(hits[id] >= 1, `Trận ${id}: tướng, lính trong tranh chưa vào đánh`);
});

test('quân địch kéo vào từ cổng (toán quân vẽ trong tranh, cửa thành, trại giặc hoặc ngoài mép tranh), đường vào kết thúc ở chỗ đi được, không hiện ra ngẫu nhiên giữa trận', () => {
  for (const ch of TOPDOWN_CHAPTERS) {
    const sc = BATTLE_SCENES[ch.id];
    if (!['combat-push', 'thanh-da'].includes(ch.gameplayMode)) continue;
    assert.ok(sc.gates?.length, `Trận ${ch.id} (${ch.shortTitle}) chưa có cổng quân địch`);
    const g = buildGround(sc); const want = sc.foeMove === 'water' ? 2 : 1;
    for (const gt of sc.gates) {
      const [x, y] = gt.lane ? gt.lane[gt.lane.length - 1] : gt.from;
      assert.equal(g[Math.floor(y / CELL) * GRID_W + Math.floor(x / CELL)], want, `Trận ${ch.id}: đường vào ${JSON.stringify(gt.lane)} dừng ở chỗ không đi được`);
    }
    // chơi thật và ghi chỗ mỗi tên giặc xuất hiện lần đầu
    const b = createBattle(ch, { weapon: 'gay-tre', random: seeded(ch.id), onFinish: () => undefined });
    const seen = new Set();
    for (let t = 0; t < 70; t += 1 / 30) {
      for (const e of b.state.foes) {
        if (seen.has(e.id)) continue;
        seen.add(e.id);
        const out = e.x < 0 || e.y < 0 || e.x > BATTLE_W || e.y > BATTLE_H;
        const band = sc.gates.map((gt) => (typeof gt.from === 'string' ? b.state.cast.find((a) => a.spec.id === gt.from) : null)).filter(Boolean)
          .some((a) => Math.hypot(a.x - e.x, a.y - e.y) < a.spec.cell[2] * 0.5 + 30);
        const door = sc.gates.some((gt) => typeof gt.from !== 'string' && Math.hypot(gt.from[0] - e.x, gt.from[1] - e.y) < 40);
        assert.ok(out || band || door, `Trận ${ch.id}: giặc hiện ra giữa tranh ở ${Math.round(e.x)}, ${Math.round(e.y)}`);
      }
      const h = b.state.hero; const near = b.state.foes.filter((e) => e.hp > 0).sort((p, q) => gap(p, h) - gap(q, h))[0];
      if (near && !b.state.goal) b.tap(near.x, near.y);
      if (ch.gameplayMode === 'thanh-da') b.act();
      b.step(1 / 30, { x: 0, y: 0 });
    }
    assert.ok(seen.size >= 2, `Trận ${ch.id}: chưa thấy giặc`);
  }
});

test('Bình Lệ Nguyên: người, voi, ngựa trong tranh diễn đúng lời thoại; lui quân nhanh, diễn xong mới sang câu sau; Lê Tần giơ ván che tên', () => {
  const ch = TOPDOWN_CHAPTERS.find((c) => c.id === 1);
  let won = false;
  const b = createBattle(ch, { weapon: 'gay-tre', random: seeded(3), onFinish: (r) => { won = r.won; } });
  const s = b.state; const who = (id) => s.cast.find((a) => a.spec.id === id);
  const home = Object.fromEntries(s.cast.map((a) => [a.spec.id, [a.x, a.y]]));
  // xem lần lượt từng câu như trên màn hình: câu nào có việc phải chờ thì đợi diễn xong mới sang câu sau
  const say = (name, rest = 0.5) => { b.cue(name); let k = 0; do { b.animate(1 / 30); k += 1 / 30; } while ((b.busy() || k < rest) && k < 15); return k; };
  say('intro-0', 2);
  say('intro-1');
  assert.ok(who('voi-a').x < 0 && who('voi-b').x < 0, 'voi chưa chạy khỏi tranh mà đã sang câu sau');
  say('intro-2', 1);
  // câu "lui quân xuống thuyền": đang lui thì câu thoại phải chờ; lui xong (chưa tới 8 giây) mới sang câu sau
  b.cue('intro-3');
  assert.deepEqual(s.cues, ['intro-0', 'intro-1', 'intro-2', 'intro-3']);
  assert.equal(b.busy(), true, 'đang lui quân mà câu thoại không chờ');
  let t = 0;
  while (b.busy() && t < 15) { b.animate(1 / 30); t += 1 / 30; }
  assert.ok(t < 8, `lui quân quá chậm: ${t.toFixed(1)} giây`);
  for (const id of ['voi-c', 'linh-trai', 'linh-duoi-4', 'dan-ben-1', 'dan-ben-5', 'le-tan']) assert.equal(who(id).alpha, 0, `${id} chưa xuống thuyền`);
  b.cue('tactic');
  for (let k = 0; k < 6; k += 1 / 30) b.animate(1 / 30);
  // voi trúng tên quay đầu chạy khỏi tranh; người cày dắt trâu tránh đi; kỵ binh giặc tiến lên
  assert.ok(who('voi-a').x < 0 && who('voi-b').x < 0, 'hai con voi chưa chạy khỏi tranh');
  assert.equal(who('voi-a').dir, -1);
  assert.equal(who('trau').alpha, 0);
  assert.ok(who('ky-3').y > home['ky-3'][1], 'kỵ binh giặc chưa tiến');
  // vào trận: đợt 1 tách ra từ hai toán kỵ binh bên trái, hai toán đó tan dần
  b.cue('battle');
  for (let k = 0; k < 4; k += 1 / 30) b.step(1 / 30, { x: 0, y: 0 });
  assert.ok(s.cues.includes('wave-1'));
  assert.ok(who('ky-1').alpha < 0.05 && who('ky-2').alpha < 0.05, 'toán kỵ binh chưa tách hết thành từng tên');
  assert.ok(who('ky-3').alpha > 0.9 && who('ky-4').alpha > 0.9, 'toán sau chưa tới lượt mà đã tan');
  // đánh cho xong (giặc đứng yên chịu đòn)
  for (let k = 0; k < 120 && !s.result; k += 1 / 30) {
    for (const e of s.foes) if (e.hp > 0 && !e.lane?.length) e.hp = 0, e.out = 0.1, s.defeated += 1, e.boss && (s.bossDown = true);
    b.step(1 / 30, { x: 0, y: 0 });
  }
  assert.ok(s.result?.won, 'chưa thắng');
  assert.ok(s.cues.includes('won'));
  // hết trận màn hình chuyển sang lời kết: trận dừng, nhân vật trong tranh vẫn diễn (animate)
  for (let k = 0; k < 2; k += 1 / 30) { if (s.done) b.animate(1 / 30); else b.step(1 / 30, { x: 0, y: 0 }); }
  assert.ok(won, 'chưa báo thắng');
  const boat = who('thuyen-tren'); const le = who('le-tan');
  assert.equal(le.ride?.id, 'thuyen-tren', 'Lê Tần phải đứng trên thuyền vua');
  assert.equal(s.heroAway, true, 'nhân vật của em phải theo vua xuống thuyền, không còn đứng trên bờ');
  assert.ok(le.alpha > 0.9 && Math.abs(le.y - (boat.y - 30)) < 1, 'Lê Tần chưa hiện trên thuyền vua');
  // lời kết 1: kỵ binh trên bờ bắn theo, Lê Tần giơ ván, tên cắm vào ván; bắn xong mới sang câu sau
  b.cue('outro-0'); b.animate(0.05);
  assert.ok(le.shield > 0 && le.guard === 'ky-muon' && le.labelT > 0 && boat.labelT > 0, 'chưa giơ ván / chưa có nhãn tên');
  assert.equal(b.busy(), true);
  t = 0;
  while (b.busy() && t < 15) { b.animate(1 / 30); t += 1 / 30; }
  assert.ok(t < 10, 'bắn tên quá lâu');
  for (let k = 0; k < 1; k += 1 / 30) b.animate(1 / 30);
  assert.ok(le.arrows.length >= 6, `tên chưa cắm vào ván (${le.arrows.length})`);
  assert.ok(who('ky-muon').x < 1300, 'kỵ binh tới muộn chưa tới bờ sông');
  // lời kết 2: thuyền vua lui nhanh ra khỏi tranh, Lê Tần theo thuyền
  b.cue('outro-1'); b.animate(0.05);
  assert.equal(b.busy(), true);
  t = 0;
  while (b.busy() && t < 15) { b.animate(1 / 30); t += 1 / 30; }
  assert.ok(t < 6 && boat.x > 1672 && le.x > 1650, 'thuyền vua chưa lui khỏi tranh');
  // 07/12/2026: không còn sót thuyền nào trên sông (trước đây thuyền buồm lớn ở góc trên đứng yên)
  for (const id of ['thuyen-tren', 'thuyen-duoi', 'thuyen-nho', 'thuyen-buom']) assert.ok(who(id).x > 1672, `${id} chưa lui khỏi tranh`);
});

