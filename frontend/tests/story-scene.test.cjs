// 01/01/2027: video "Rồng Con kể chuyện" dùng chính bức tranh trận của chặng như một thước phim (người dùng: "Video kể chuyện nhiều chỗ nó giống
// slide pptx trình chiếu quá giờ tôi muốn nó thật hơn đi và có thể chuyển động luôn cho nó thật"). Phần tính toán ở lib/story-scene.ts: máy quay đổi
// góc theo câu phụ đề, giữ khung trong tranh, người / thuyền cử động trong giới hạn nhỏ, đốm nắng nằm trên mặt nước.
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
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const S = load('story-scene');
const { BATTLE_SCENES, BATTLE_W, BATTLE_H } = load('battle-scenes');
const { chapterForStageCode } = load('topdown-chapters');

/** 13 chặng và trận (tranh) ở bước Vào trận đánh của chặng đó */
const STAGES = [
  ['binh-le-nguyen', 1, 1], ['vuon-khong-nha-trong', 1, 2], ['dong-bo-dau', 1, 3], ['binh-than', 2, 4], ['dien-hong', 2, 4], ['rut-lui-1285', 2, 5],
  ['ham-tu', 2, 6], ['chuong-duong', 2, 7], ['tay-ket', 2, 8], ['chuan-bi-1287', 3, 9], ['van-don', 3, 9], ['van-kiep-1288', 3, 10], ['bach-dang', 3, 12],
];
const SCENE_IDS = [...new Set(STAGES.map(([, , id]) => id))];
/** một chương mẫu: đọc tên trang 2,5 giây rồi kể, 7 câu phụ đề */
const CHAPTER = { len: 30000, body: 2500, cues: [2500, 6000, 9000, 14000, 20000, 26000, 28000] };

test('chặng nào cũng có tranh trận cho video: đúng tranh ở bước Vào trận đánh của chặng đó, có chỗ đáng nhìn và người / thuyền cử động được', () => {
  for (const [code, no, id] of STAGES) {
    assert.equal(S.storySceneId(code, no), id, code);
    assert.equal(S.storySceneId(code, no), chapterForStageCode(code, no).id, code);
    assert.ok(BATTLE_SCENES[id], `${code}: có tranh`);
    assert.ok(S.scenePois(id).length >= 2, `${code}: có chỗ để máy quay nhìn`);
    assert.ok(S.sceneActors(id).length >= 2, `${code}: có người / thuyền trong tranh`);
  }
  // mã lạ không làm hỏng video: dùng tranh trận đầu tiên
  assert.ok(BATTLE_SCENES[S.storySceneId('khong-co', 1)]);
  assert.equal(S.focusOf('fleet'), 'fleet');
  assert.equal(S.focusOf('tran-hung-dao'), null);
  assert.equal(S.focusOf(null), null);
});

test('máy quay đổi góc đúng lúc sang câu phụ đề mới, góc nào cũng đủ dài, lướt êm không giật', () => {
  for (const id of SCENE_IDS) {
    const shots = S.planShots({ sceneId: id, mode: 'scene', focus: 'fleet', seed: 7, ...CHAPTER });
    assert.ok(shots.length >= 3, `tranh ${id}: có nhiều góc máy`);
    assert.equal(shots[0].at, 0);
    assert.equal(shots[shots.length - 1].until, CHAPTER.len);
    for (let i = 0; i < shots.length; i += 1) {
      const s = shots[i];
      if (i) {
        assert.ok([CHAPTER.body, ...CHAPTER.cues].includes(s.at), `tranh ${id}: góc ${i} bắt đầu đúng đầu một câu`);
        assert.equal(s.at, shots[i - 1].until);
      }
      assert.ok(s.until - s.at >= S.SHOT_MIN, `tranh ${id}: góc ${i} dài ít nhất ${S.SHOT_MIN} ms`);
      assert.ok(s.from.z >= 1 && s.to.z <= 1.7, `tranh ${id}: phóng vừa phải`);
    }
    // qua mốc đổi góc: máy không nhảy (lệch dưới 3 điểm ảnh của tranh giữa hai thời điểm cách nhau 1 ms)
    for (const s of shots.slice(1)) {
      const a = S.camAt(shots, s.at - 1), b = S.camAt(shots, s.at);
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 3 && Math.abs(a.z - b.z) < 0.01, `tranh ${id}: lướt êm ở ${s.at} ms`);
      const c = S.camAt(shots, s.at + S.MOVE_MS - 1), d = S.camAt(shots, s.at + S.MOVE_MS);
      assert.ok(Math.hypot(c.x - d.x, c.y - d.y) < 3, `tranh ${id}: hết đoạn lướt vẫn liền`);
    }
    // cùng trang thì cùng góc máy mỗi lần xem
    assert.deepEqual(S.planShots({ sceneId: id, mode: 'scene', focus: 'fleet', seed: 7, ...CHAPTER }), shots);
  }
  // câu sát nhau không làm máy đổi góc liên tục; đoạn cuối chương không quá ngắn
  const dense = S.planShots({ sceneId: 1, mode: 'scene', focus: 'march', seed: 3, len: 12000, body: 1000, cues: [1000, 2000, 3000, 4000, 5000, 6000, 9000, 11000] });
  for (const s of dense) assert.ok(s.until - s.at >= S.SHOT_MIN);
  // mở đầu, kết, nền sau nhân vật đứng: một góc máy trôi chậm suốt chương
  for (const mode of ['title', 'outro', 'portrait']) {
    const one = S.planShots({ sceneId: 6, mode, focus: null, seed: 1, ...CHAPTER });
    assert.equal(one.length, 1, mode);
    assert.equal(one[0].until, CHAPTER.len, mode);
  }
});

test('trang nói về thủy quân nhìn vào thuyền trước, trang nói về hành quân nhìn vào toán quân trước', () => {
  const nearKind = (id, focus) => {
    const shots = S.planShots({ sceneId: id, mode: 'scene', focus, seed: 5, ...CHAPTER });
    const s = shots[1];
    const mid = { x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2 };
    return S.scenePois(id).reduce((best, p) => (Math.hypot(p.x - mid.x, p.y - mid.y) < Math.hypot(best.x - mid.x, best.y - mid.y) ? p : best)).kind;
  };
  for (const id of SCENE_IDS) {
    const kinds = S.scenePois(id).map((p) => p.kind);
    if (kinds.includes('boats')) assert.equal(nearKind(id, 'fleet'), 'boats', `tranh ${id}: trang thủy quân`);
    if (kinds.includes('troops')) assert.equal(nearKind(id, 'march'), 'troops', `tranh ${id}: trang hành quân`);
  }
  // Bạch Đằng: trang bãi cọc nhìn vào bãi cọc
  assert.equal(nearKind(12, 'bach-dang'), 'stakes');
});

test('khung nhìn luôn nằm trong tranh ở mọi cỡ khung (máy tính, điện thoại dọc / ngang) và mọi độ phóng', () => {
  for (const aspect of [16 / 9, 4 / 3, 21 / 9, 9 / 16, 1]) {
    for (const z of [0.8, 1, 1.3, 1.6]) {
      for (const [x, y] of [[0, 0], [BATTLE_W, BATTLE_H], [BATTLE_W / 2, BATTLE_H / 2], [-500, 2000]]) {
        const c = S.fitCam({ x, y, z }, aspect);
        const { vw, vh } = S.viewSize(c.z, aspect);
        assert.ok(c.z >= 1, 'không thu nhỏ hơn tranh');
        assert.ok(c.x - vw / 2 >= -0.01 && c.x + vw / 2 <= BATTLE_W + 0.01, `ngang: tỉ lệ ${aspect.toFixed(2)}, phóng ${z}`);
        assert.ok(c.y - vh / 2 >= -0.01 && c.y + vh / 2 <= BATTLE_H + 0.01, `dọc: tỉ lệ ${aspect.toFixed(2)}, phóng ${z}`);
        // khung nhìn giữ đúng tỉ lệ của khung video
        assert.ok(Math.abs(vw / vh - aspect) < 1e-9);
      }
    }
  }
});

test('người, ngựa, voi, thuyền cử động nhẹ trong giới hạn; giảm chuyển động thì đứng yên đúng chỗ vẽ', () => {
  for (const id of SCENE_IDS) {
    for (const a of S.sceneActors(id)) {
      const x0 = a.home[0] + a.cell[2] / 2, y0 = a.home[1] + a.cell[3];
      for (const march of [false, true]) {
        for (const sec of [0, 0.5, 2, 5, 30]) {
          const p = S.poseAt(a, sec, 100 + sec, march, false);
          assert.ok(Math.abs(p.x - x0) <= 40, `${a.id}: đi không quá xa`);
          assert.equal(p.y, y0);
          // người / ngựa nhún lên; thuyền dập dềnh lên xuống
          assert.ok(Math.abs(p.lift) <= 4.5 && (a.gait === 'thuyen' || p.lift >= 0), `${a.id}: nhún nhẹ`);
          assert.ok(Math.abs(p.rot) <= 0.035, `${a.id}: nghiêng nhẹ`);
          assert.deepEqual(S.poseAt(a, sec, 100 + sec, march, false), p, 'cùng thời điểm thì cùng dáng (tua lại vẫn đúng)');
        }
        if (!march && a.gait !== 'thuyen') assert.equal(S.poseAt(a, 30, 50, false, false).x, x0, `${a.id}: trang không nói về hành quân thì đứng tại chỗ`);
      }
      assert.deepEqual(S.poseAt(a, 9, 99, true, true), { x: x0, y: y0, rot: 0, lift: 0, dir: a.face }, `${a.id}: giảm chuyển động`);
    }
  }
  // người đứng trên thuyền đi theo thuyền
  const riders = S.boatRiders(S.sceneActors(1));
  for (const [who, boat] of Object.entries(riders)) assert.ok(S.sceneActors(1).some((b) => b.id === boat && b.gait === 'thuyen'), `${who} trên thuyền ${boat}`);
});

test('đốm nắng lấp lánh nằm trên mặt nước, không rơi vào bờ, cầu tàu hay thuyền vẽ sẵn; hai tranh trận trên bộ có sông riêng cho video', () => {
  for (const id of SCENE_IDS) {
    const { water, wall } = S.waterOf(id);
    const g = S.waterGlints(id, 56, id * 17 + 3);
    assert.equal(g.length, 56, `tranh ${id}: đủ đốm nắng`);
    for (const q of g) {
      assert.ok(water.some((s) => S.insidePoly(s, q.x, q.y)), `tranh ${id}: đốm nằm trong nước`);
      assert.ok(!wall.some((s) => S.insidePoly(s, q.x, q.y)), `tranh ${id}: đốm không nằm trên cầu tàu / thuyền`);
    }
    assert.deepEqual(S.waterGlints(id, 56, id * 17 + 3), g, 'cố định theo hạt giống');
  }
  assert.equal(BATTLE_SCENES[1].water.length, 0);
  assert.ok(S.waterOf(1).water.length > 0 && S.waterOf(8).water.length > 0);
});

test('khung video: tranh sống trên web, bỏ thẻ "TRANG n/N" phủ kín khung như trang chiếu, tên trang là dòng chữ nhỏ ở góc', () => {
  const video = read('components', 'portal', 'SagaStoryVideo.tsx');
  const web = read('components', 'portal', 'SagaStoryScene.web.tsx');
  const native = read('components', 'portal', 'SagaStoryScene.tsx');
  assert.match(video, /const liveOn = Platform\.OS === 'web';/);
  assert.match(video, /<SagaStoryScene sceneId=\{sceneId\} shotKey=\{frozen \? `\$\{code\}-poster` : `\$\{code\}-\$\{chap\}`\}/);
  for (const mode of ['title', 'outro', 'portrait']) assert.ok(video.includes(`living('${mode}', null, false,`), mode);
  assert.match(video, /living\('scene', focusOf\(p\.art\), BATTLE_TITLE\.test\(p\.title\), `Tranh minh họa: \$\{p\.title\}`\)/);
  // thẻ tiêu đề cũ (khung giấy viền đỏ giữa trời mây) và nhãn số trang ở góc không còn
  assert.doesNotMatch(video, /backgroundColor: '#fff8ec', borderRadius: 18, borderWidth: 3, borderColor: S\.red/);
  assert.doesNotMatch(video, />Trang \{ch\.page \+ 1\}\/\{pages\}<\/Txt>/);
  assert.match(video, /testID="story-lower-third"/);
  // đồng hồ của tranh sống ghi cùng lúc với đồng hồ của chương (không giật khi sang chương)
  assert.match(video, /sceneClock\.current = starts\[k\] \+ ms;/);
  assert.match(video, /sceneClock\.current = starts\[chap\] \+ ms;/);
  assert.match(web, /const ms = Math\.max\(0, Math\.min\(p\.len, p\.clock\.current - p\.base\)\);/);
  // giảm chuyển động: không trôi, không hạt, không hòa tan; tạm dừng thì không vẽ lại; tấm vẽ phụ giữ trong bộ nhớ thường
  assert.match(web, /if \(!still && !p\.lite\) \{/);
  assert.match(web, /if \(prev && !still\) \{/);
  assert.match(web, /if \(!moving && !fading && ms === lastMs && p\.w === lastW && p\.h === lastH\) return;/);
  assert.match(web, /const KEEP: CanvasRenderingContext2DSettings = \{ willReadFrequently: true \};/);
  assert.match(web, /<canvas ref=\{canvasRef\} role="img" aria-label=\{label\}/);
  // bản điện thoại cùng tên, cùng thuộc tính
  assert.match(native, /export const SagaStoryScene = React\.memo\(StoryScene\);/);
  assert.match(web, /export const SagaStoryScene = React\.memo\(StoryScene\);/);
});

// 01/01/2027: "Video kể chuyện của rồng con á thoại sao thì hành động cũng vậy, không có thì bạn tự tạo mới cho nó khớp với thoại. Áp dụng cho toàn bộ
// 13 chặng" – mỗi câu phụ đề thành hành động (planActs), diễn theo thời gian trong tranh (storyFrame).
const beat = (text) => S.storyBeats(text).list.map((b) => `${b.kind}/${b.who}`);
/** một chương từ các câu: câu đầu là tên trang, mỗi câu kể 4 giây */
function chapterOf(lines) {
  const cues = lines.map((_, i) => (i === 0 ? 0 : 2500 + (i - 1) * 4000));
  return { cues, lines, body: 2500, len: 2500 + (lines.length - 1) * 4000 + 1500 };
}
const GW = Math.ceil(BATTLE_W / 22);
const cell = (st, x, y) => st.ground[Math.floor(y / 22) * GW + Math.floor(x / 22)];
const inside = (x, y) => x >= 0 && y >= 0 && x < BATTLE_W && y < BATTLE_H;

test('đọc câu kể ra hành động: ai làm, làm gì – câu phủ định, câu bị động, ý định không phải đang đánh, chuyện chưa xảy ra', () => {
  assert.deepEqual(beat('Ngày 17 tháng 1 năm 1258, đại quân Mông Cổ kéo tới.'), ['march/foe']);
  assert.deepEqual(beat('Quân giặc tan vỡ nhanh chóng.'), ['flee/foe']);
  assert.deepEqual(beat('Quân Nguyên bị giết rất nhiều; Toa Đô tử trận.'), ['fight/ours'], 'bị giết: quân ta đánh');
  assert.deepEqual(beat('Không bắt được vua Trần, Triệt Triệt Đô sợ tội phải uống thuốc độc tự tử.'), [], 'không bắt được: không có ai bị bắt');
  assert.deepEqual(beat('Nhờ hậu phương được sắp xếp gọn gàng, nhà vua và các tướng yên tâm lo việc đánh giặc.'), [], 'lo việc đánh giặc: chưa phải giao chiến');
  assert.deepEqual(beat('Khi ấy còn hơn hai năm nữa giặc mới tràn sang.'), [], 'chuyện chưa xảy ra: giặc chưa kéo vào');
  assert.ok(beat('Mãi đến khi lực lượng chênh lệch quá lớn, đội hình của quân Trần mới bị phá vỡ, Trần Bình Trọng sa vào tay giặc.').includes('mourn/ours'));
  assert.deepEqual(beat('Giữa lúc cả nước một lòng đánh giặc, vẫn có kẻ phản bội.'), []);
  assert.deepEqual(beat('Khắp các nẻo đường, dân binh cũng đổ ra đánh giặc.'), ['fight/ours']);
  const navy = S.storyBeats('Thủy quân Đại Việt bất ngờ đánh thẳng vào quân Mông Cổ ở Đông Bộ Đầu.');
  assert.equal(navy.shipsBy.ours, true); assert.equal(navy.shipsBy.foe, false, 'giặc ở Đông Bộ Đầu đóng trên bờ');
  const sunk = S.storyBeats('Thuyền giặc chiếc bị đánh chìm, chiếc bị bắt.');
  assert.equal(sunk.shipsBy.foe, true); assert.ok(beat('Thuyền giặc chiếc bị đánh chìm, chiếc bị bắt.').includes('sink/foe'));
  assert.equal(S.storyBeats('Đoàn thuyền lặng lẽ lướt trong đêm tối, mái chèo khua đều.').night, true);
  assert.equal(S.storyBeats('Quân Nguyên lùng sục ngày đêm.').night, false, 'ngày đêm: không phải cảnh đêm');
});

test('kế hoạch diễn của chương: hành động nằm trong câu của nó, hành động thứ hai bắt đầu giữa câu, dân đi lánh, giặc trên bờ hay trên nước đúng bên', () => {
  const ch = chapterOf(['Trận Đông Bộ Đầu', 'Thủy quân Đại Việt bất ngờ đánh thẳng vào quân Mông Cổ ở Đông Bộ Đầu.', 'Chẳng mấy chốc, chúng bỏ cả Thăng Long mà tháo chạy về phía bắc.']);
  const plan = S.planActs({ sceneId: 3, ...ch });
  assert.ok(plan.acts.length >= 2);
  for (const a of plan.acts) {
    const at = ch.cues[a.line], until = ch.cues[a.line + 1] ?? ch.len;
    assert.ok(a.at >= at && a.until <= until && a.at < a.until, `hành động ${a.kind} nằm trong câu ${a.line}`);
  }
  const first = plan.acts.filter((a) => a.line === 1);
  assert.equal(first.length, 2);
  assert.ok(first[1].at > first[0].at + 1000 && first[0].until === first[1].at, 'hành động thứ hai bắt đầu khoảng giữa câu');
  assert.ok(first.some((a) => a.who === 'ours' && a.water), 'thủy quân ta trên nước');
  assert.ok(first.every((a) => !a.foeWater), 'giặc đóng trên bờ');
  assert.deepEqual(plan.acts.filter((a) => a.line === 2).map((a) => `${a.kind}/${a.who}`), ['flee/foe']);
  const leave = S.planActs({ sceneId: 2, ...chapterOf(['Rời khỏi kinh thành', 'Theo lệnh triều đình, dân chúng Thăng Long lần lượt rời kinh thành về các làng quê.']) });
  assert.deepEqual(leave.acts.map((a) => `${a.kind}/${a.who}`), ['evacuate/people']);
  assert.equal(S.planActs({ sceneId: 1, ...chapterOf(['Tên trang', 'Bà còn chu đáo lo cả gạo, muối, chăn màn.']) }).acts.length, 0, 'câu không có hành động: cảnh giữ như cũ');
});

test('diễn theo lời kể ở cả 11 tranh của 13 chặng: giặc kéo tới tiến về phía quân ta rồi tháo chạy lùi xa, người đi trên đất, thuyền đi trên nước', () => {
  const lines = ['Tên trang', 'Giặc kéo quân tràn vào.', 'Hai bên giao chiến quyết liệt, quân ta bắn tên như mưa.', 'Quân giặc tan vỡ, tháo chạy.'];
  for (const id of SCENE_IDS) {
    const st = S.storyStage(id);
    assert.ok(st.foe.land || st.foe.water, `tranh ${id}: có đường giặc vào`);
    for (const wet of [false, true]) {
      const text = wet ? ['Tên trang', 'Thuyền giặc kéo tới.', 'Hai bên giao chiến quyết liệt, quân ta bắn tên như mưa.', 'Thuyền giặc tan vỡ, tháo chạy.'] : lines;
      const ch = chapterOf(text);
      const plan = S.planActs({ sceneId: id, ...ch });
      let arrows = 0;
      const gap = (ms) => {
        const fr = S.storyFrame(st, plan, ms, ms / 1000, { still: false, lite: false });
        arrows += fr.arrows.length;
        for (const q of fr.puppets) {
          if (!inside(q.x, q.y)) continue;
          const want = S.PUPPET_BOAT.has(q.key) ? 2 : 1;
          assert.equal(cell(st, q.x, q.y), want, `tranh ${id}: ${q.key} ở (${Math.round(q.x)}, ${Math.round(q.y)}) đứng đúng chỗ`);
        }
        const foes = fr.puppets.filter((q) => q.side === 'foe' && q.alpha > 0.3);
        return foes.length ? Math.min(...foes.map((q) => Math.hypot(q.x - st.ours[0], q.y - st.ours[1]))) : null;
      };
      const a = gap(3200), b = gap(6200);
      if (a !== null && b !== null) assert.ok(b < a + 1, `tranh ${id}: giặc tiến về phía quân ta (${Math.round(a)} → ${Math.round(b)})`);
      for (let ms = 6600; ms < 10400; ms += 400) gap(ms);
      const c = gap(11000), d = gap(13800);
      if (c !== null && d !== null) assert.ok(d > c, `tranh ${id}: giặc tháo chạy lùi xa (${Math.round(c)} → ${Math.round(d)})`);
      assert.ok(arrows > 0, `tranh ${id}: câu "bắn tên như mưa" có tên bay`);
    }
  }
});

test('đánh nhau thì dân không đứng yên mà lo chạy; giảm chuyển động thì cảnh đứng yên; máy yếu ít người hơn', () => {
  const id = SCENE_IDS.find((k) => S.storyStage(k).people.length > 0);
  assert.ok(id, 'có tranh vẽ sẵn người dân');
  const st = S.storyStage(id);
  const plan = S.planActs({ sceneId: id, ...chapterOf(['Tên trang', 'Giặc kéo quân tràn vào làng.', 'Hai bên giao chiến quyết liệt.']) });
  const early = S.storyFrame(st, plan, 2400, 2.4, { still: false, lite: false });
  const late = S.storyFrame(st, plan, 9000, 9, { still: false, lite: false });
  for (const pid of st.people) {
    const n0 = early.nudges[pid], n1 = late.nudges[pid];
    assert.ok(!n0 || Math.hypot(n0.dx, n0.dy) < 1, 'trước khi giặc tới dân đứng yên');
    assert.ok(n1 && (Math.hypot(n1.dx, n1.dy) > 20 || n1.alpha < 0.5), `${pid}: giặc tới thì dân đi lánh`);
  }
  const fight = S.planActs({ sceneId: 1, ...chapterOf(['Tên trang', 'Giặc kéo quân tràn vào.', 'Hai bên giao chiến quyết liệt.']) });
  const st1 = S.storyStage(1);
  const s1 = S.storyFrame(st1, fight, 7000, 7, { still: true, lite: false });
  const s2 = S.storyFrame(st1, fight, 7000, 42, { still: true, lite: false });
  assert.deepEqual(s1, s2, 'giảm chuyển động: không nhún, không dao động theo thời gian');
  const full = S.storyFrame(st1, fight, 7000, 7, { still: false, lite: false });
  const lite = S.storyFrame(st1, fight, 7000, 7, { still: false, lite: true });
  assert.ok(lite.puppets.length <= full.puppets.length && full.puppets.length > 0, 'máy yếu: ít người vẽ thêm hơn');
});

test('khung video đưa chữ từng câu cho tranh sống; tranh sống vẽ hành động, quân vẽ thêm, tên bay, lửa, cọc Bạch Đằng, đêm và mưa', () => {
  const video = read('components', 'portal', 'SagaStoryVideo.tsx');
  assert.match(video, /cueLines = useMemo\(\(\) => chapters\.map\(\(c\) => c\.cues\.map\(\(q\) => q\.text\)\)/);
  assert.match(video, /lines=\{cueLines\[chap\]\}/);
  const web = read('components', 'portal', 'SagaStoryScene.web.tsx');
  for (const k of ['planActs({', 'storyFrame(story, plan, ms, T', 'BATTLE_SPRITES', 'BATTLE_STAKES', 'drawPuppet', 'drawFolk', 'drawEffects', 'drawSky', 'acts: plan?.acts']) assert.ok(web.includes(k), k);
  assert.match(web, /march && !fr\?\.acting|p\.focus === 'march' && !fr\?\.acting/, 'có hành động theo lời kể thì toán quân không tự tiến theo chủ đề trang');
});
