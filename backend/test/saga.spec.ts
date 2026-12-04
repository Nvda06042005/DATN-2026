/**
 * Hành trình Đông A qua API thật trên PostgreSQL tạm (migration 065–066): bản đồ, mở khóa chặng, học – luyện tập – nhập vai – trận đánh, hoàn thành chặng và phần thưởng,
 * chống gửi lặp, thứ tự lệnh, quyền sở hữu phiên, ôn tập, bộ sưu tập, kho tư liệu. Chỉ học sinh dùng được /api/saga: mục Hành trình Đông A của quản trị tổng
 * và báo cáo của giáo viên đã xóa theo yêu cầu ngày 16/11/2026.
 * Đáp án lấy thẳng từ cơ sở dữ liệu (học sinh không bao giờ nhận được dữ liệu này qua API).
 */
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { call, hasPostgres, sql, Started, startApp } from './harness';
import { bootstrap, Fixture, PW } from './fixture';
import type { GameClock } from '../src/game/clock';

let s: Started, f: Fixture, clock: GameClock;
let stageId: Record<string, number> = {};
const keys = new Map<number, { kind: string; data: any }>();
const api = (method: string, path: string, body?: unknown, token = f.S1.token) => call(s.base, method, path, body, token);
const act = (sessionId: number, seq: number, action: Record<string, unknown>, token = f.S1.token, actionId: string = randomUUID()) =>
  api('POST', `/api/saga/sessions/${sessionId}/actions`, { action_id: actionId, seq, action }, token);

function keysOf(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.add(k); keysOf(x, out); }
  return out;
}
const count = async (text: string, params: unknown[] = []): Promise<number> => Number((await sql<{ n: string }>(s.url, text, params))[0].n);
const sessionState = async (id: number): Promise<any> => (await sql<{ state: any }>(s.url, 'SELECT state FROM hk_saga_sessions WHERE id = $1', [id]))[0].state;
const content = async (code: string): Promise<any> => (await sql<{ content: any }>(s.url, 'SELECT content FROM hk_saga_stages WHERE code = $1', [code]))[0].content;

/** Câu trả lời đúng (hoặc cố ý sai) của một câu luyện tập không phải ghép cặp */
function answerOf(itemId: number, right: boolean): unknown {
  const { kind, data } = keys.get(itemId)!;
  if (kind === 'quiz' || kind === 'locate') return { choice: right ? data.correct : '__sai__' };
  if (kind === 'tactic') return { choice: data.options.find((o: any) => (right ? o.score === 2 : o.score === 0)).id };
  const order = data.items.map((i: any) => i.id);
  return { order: right ? order : [order[1], order[0], ...order.slice(2)] };
}

/** Làm hết một lượt luyện tập hoặc ôn tập; `wrong` là số câu (không phải ghép cặp) cố ý trả lời sai */
async function playItems(view: any, token: string, wrong = 0): Promise<any> {
  let seq: number = view.seq;
  let res: any = null;
  let missed = 0;
  for (const item of view.items as any[]) {
    if (item.done) continue;
    if (item.kind === 'pairs') {
      const tokens = (await sessionState(view.session_id)).slots.find((x: any) => x.item_id === item.id).tokens as Record<string, string>;
      for (const left of Object.keys(tokens).filter((k) => k.startsWith('l'))) {
        const right = Object.keys(tokens).find((k) => k.startsWith('r') && tokens[k] === tokens[left])!;
        res = await act(view.session_id, seq, { type: 'answer', item_id: item.id, answer: { left, right } }, token);
        expect([res.status, res.body.outcome.correct]).toEqual([200, true]);
        seq = res.body.seq;
      }
      continue;
    }
    const right = missed >= wrong;
    if (!right) missed += 1;
    res = await act(view.session_id, seq, { type: 'answer', item_id: item.id, answer: answerOf(item.id, right) }, token);
    expect([item.prompt, res.status, res.body.outcome.correct]).toEqual([item.prompt, 200, right]);
    expect(typeof res.body.outcome.explanation).toBe('string'); // giải thích chỉ có sau khi trả lời
    seq = res.body.seq;
  }
  return res.body;
}

/** Trận đánh theo lượt: đọc trạng thái chuẩn của máy chủ rồi đánh bằng người chơi máy của động cơ */
async function playTactics(view: any, code: string, token: string): Promise<any> {
  const { autoTactics, normalizeTactics } = await import('../src/saga/tactics');
  const scn = normalizeTactics((await content(code)).battle);
  let seq: number = view.seq;
  let res: any = null;
  for (let guard = 0; guard < 200; guard++) {
    const engine = (await sessionState(view.session_id)).engine;
    if (engine.status !== 'active') break;
    res = await act(view.session_id, seq, autoTactics(scn, engine) as any, token);
    expect(res.status).toBe(200);
    seq = res.body.seq;
  }
  return res.body;
}

const BD_STAKES: Array<[number, number]> = [[5, 1], [6, 1], [7, 1], [8, 1], [7, 0], [8, 0]];
const BD_LURE = [{ type: 'provoke' }, { type: 'move', to: [5, 1] }, { type: 'move', to: [6, 1] }, { type: 'move', to: [7, 1] }, { type: 'move', to: [8, 0] }];
/** Màn Bạch Đằng chỉ qua API (không đọc trạng thái nội bộ): đóng cọc theo con nước, nhử theo `lure`, phản công bằng các lựa chọn máy chủ đưa ra */
async function playBachDang(start: any, token: string, stakes = BD_STAKES, lure: Array<Record<string, unknown>> = BD_LURE): Promise<any> {
  let view = start;
  let res: any = null;
  const send = async (action: Record<string, unknown>) => {
    res = await act(view.session_id, view.seq, action, token);
    expect([JSON.stringify(action), res.status]).toEqual([JSON.stringify(action), 200]);
    view = res.body.view;
  };
  const todo = [...stakes];
  for (let guard = 0; view.phase === 'prepare' && guard < 40; guard++) {
    if (view.tide.level === 0 && todo.length && view.stakes_turn_left > 0) await send({ type: 'stake', at: todo.shift() });
    else await send(todo.length ? { type: 'wait' } : { type: 'ready' });
  }
  for (const a of lure) if (view.status === 'active' && view.phase === 'lure') await send(a);
  for (let guard = 0; view.status === 'active' && view.phase === 'lure' && guard < 10; guard++) await send({ type: 'wait' });
  for (let guard = 0; view.status === 'active' && guard < 200; guard++) {
    const allies = view.options.allies as Array<{ unit: string; moves: Array<{ to: [number, number]; attack: string[]; fire: string[] }> }>;
    if (!allies.length) { await send({ type: 'end_turn' }); continue; }
    const units = Object.fromEntries((view.units as any[]).map((u) => [u.id, u]));
    const foes = (view.units as any[]).filter((u) => u.side === 'enemy' && ['free', 'slow', 'stuck'].includes(u.state));
    let best: { sc: number; a: Record<string, unknown> } | null = null;
    const consider = (sc: number, a: Record<string, unknown>) => { if (!best || sc > best.sc) best = { sc, a }; };
    for (const ally of allies) for (const m of ally.moves) {
      for (const t of m.fire) if (units[t].state !== 'free' && units[t].burn === 0) consider(70 + (units[t].flagship ? 8 : 0), { type: 'order', unit: ally.unit, to: m.to, fire: t });
      for (const t of m.attack) consider((units[t].state === 'stuck' ? 50 : 45) + (units[t].flagship ? 8 : 0) - units[t].hp * 0.5, { type: 'order', unit: ally.unit, to: m.to, attack: t });
      if (!m.attack.length) consider(10 - Math.min(...foes.map((e) => Math.abs(m.to[0] - e.x) + Math.abs(m.to[1] - e.y))), { type: 'order', unit: ally.unit, to: m.to });
    }
    await send(best!.a);
  }
  return res.body;
}

/** Đi hết cảnh khám phá bằng đúng thao tác của người chơi; tới điểm chạm trán thì đánh trận rồi quay lại cảnh */
async function playExplore(code: string, token: string, opts: { battle?: (start: any) => Promise<any>; stopAtBattle?: boolean } = {}): Promise<any> {
  const id = stageId[code];
  const script = (await content(code)).explore;
  const start = await api('POST', `/api/saga/stages/${id}/explore`, {}, token);
  expect(start.status).toBe(200);
  let view = start.body;
  let res: any = null;
  const send = async (action: Record<string, unknown>) => {
    res = await act(view.session_id, view.seq, action, token);
    expect([JSON.stringify(action), res.status]).toEqual([JSON.stringify(action), 200]);
    view = res.body.view;
  };
  for (let guard = 0; view.status === 'active' && guard < 60; guard++) {
    const step = script.steps[view.progress.step];
    expect(view.current.goal).toBe(step.goal);
    if (step.type === 'talk' || step.type === 'find' || step.type === 'give') await send({ type: 'interact', target: `npc:${step.npc}` });
    else if (step.type === 'pickup') await send({ type: 'interact', target: `item:${step.item}` });
    else if (step.type === 'ask') { await send({ type: 'interact', target: `npc:${step.npc}` }); await send({ type: 'answer', choice: step.correct }); }
    else if (step.type === 'zone') await send({ type: 'interact', target: `zone:${step.zone}` });
    else {
      await send({ type: 'interact', target: `zone:${step.zone}` });
      if (res.body.outcome.events.some((e: any) => e.t === 'battle')) {
        if (opts.stopAtBattle) return { view, at_battle: true };
        const battle = await api('POST', `/api/saga/stages/${id}/battle`, {}, token);
        expect(battle.status).toBe(200);
        const done = await opts.battle!(battle.body);
        expect(done.finished.won).toBe(true);
        await send({ type: 'interact', target: `zone:${step.zone}` });
      }
    }
  }
  return res.body;
}

async function learn(code: string, token: string): Promise<void> {
  await fishAll(code, token);
  expect((await api('GET', `/api/saga/stages/${stageId[code]}/lesson`, undefined, token)).status).toBe(200);
  expect((await sealAll(code, token)).body).toMatchObject({ done: true });
}
/** Bước 2 · Khắc ấn Binh thư (03/12/2026): trả lời đúng câu điền của từng thẻ (đáp án đọc trong cơ sở dữ liệu) */
async function sealAll(code: string, token?: string): Promise<any> {
  let res: any = null;
  for (const c of (await content(code)).cards) res = await api('POST', `/api/saga/stages/${stageId[code]}/lore/${c.id}`, { answer: c.seal.correct }, token);
  return res;
}
/** Bước 1 · Quân lệnh: câu cá đủ 3 lượt (30/11/2026) */
async function fishAll(code: string, token: string): Promise<any> {
  let res: any = null;
  for (let i = 0; i < 3; i += 1) {
    res = await api('POST', `/api/saga/stages/${stageId[code]}/fish`, { fresh: i === 0 }, token);
    expect(res.status).toBe(200);
  }
  return res.body;
}
/** Câu trả lời đúng / sai của câu đang hiển thị ở Hội đồng quân sự (câu tự sinh từ thẻ Binh thư đọc đáp án trong trạng thái phiên) */
async function councilAnswer(sessionId: number, item: any, right: boolean): Promise<unknown> {
  if (item.id > 0) return answerOf(item.id, right);
  const slot = (await sessionState(sessionId)).slots.find((x: any) => x.item_id === item.id);
  return { choice: right ? slot.gen.correct : '__sai__' };
}
/** Hội đồng quân sự kiểu mới: báo mở câu, trả lời; `wrong` câu đầu cố ý sai (mỗi câu sai được bổ sung câu mới) cho tới khi đúng đủ 6 câu */
async function playCouncil(view: any, token: string, wrong = 0): Promise<any> {
  let v = view;
  let seq: number = view.seq;
  let res: any = null;
  let missed = 0;
  for (let guard = 0; guard < 80; guard += 1) {
    const cur = v.items[v.index];
    if (!cur) break;
    const ready = await act(v.session_id, seq, { type: 'ready', item_id: cur.id }, token);
    expect(ready.status).toBe(200);
    seq = ready.body.seq;
    const right = missed >= wrong;
    if (!right) missed += 1;
    res = await act(v.session_id, seq, { type: 'answer', item_id: cur.id, answer: await councilAnswer(v.session_id, cur, right) }, token);
    expect([cur.prompt, res.status, res.body.outcome.correct]).toEqual([cur.prompt, 200, right]);
    expect(typeof res.body.outcome.explanation).toBe('string');
    seq = res.body.seq;
    v = res.body.view;
    if (res.body.finished) break;
  }
  return res.body;
}
async function practice(code: string, token: string, wrong = 0): Promise<any> {
  const start = await api('POST', `/api/saga/stages/${stageId[code]}/practice`, {}, token);
  expect(start.status).toBe(200);
  return playCouncil(start.body, token, wrong);
}

(hasPostgres() ? describe : describe.skip)('Hành trình Đông A (API)', () => {
  beforeAll(async () => {
    s = await startApp('saga_spec');
    const root = (await call(s.base, 'POST', '/api/auth/login', { username: 'admin', password: 'admin@123', portal: 'root_admin' })).body.token;
    f = await bootstrap(s, root);
    clock = s.moduleRef.get((await import('../src/game/clock')).GameClock);
    stageId = Object.fromEntries((await sql<{ code: string; id: number }>(s.url, 'SELECT code, id FROM hk_saga_stages')).map((r) => [r.code, r.id]));
    for (const r of await sql<{ id: number; kind: string; data: any }>(s.url, 'SELECT id, kind, data FROM hk_saga_items')) keys.set(r.id, r);
    // 21/11/2026: cả 13 chặng nay mở thế giới khối ở bước nhập vai (thử ở world.spec.ts). Bỏ nhiệm vụ khối trong cơ sở dữ liệu thử để tệp này tiếp tục thử
    // luồng dự phòng của máy chủ (cảnh nhập vai 2D theo content.explore) cùng học, luyện tập, trận đánh, hoàn thành chặng và phần thưởng
    await sql(s.url, "UPDATE hk_saga_stages SET content = content - 'world'");
  }, 240_000);
  afterAll(async () => { clock?.reset(); await s?.close(); });

  it('nội dung khởi tạo đã công bố: ba cuộc kháng chiến, 13 chặng trên bản đồ, vị trí điểm theo tỉ lệ ảnh', async () => {
    const home = await api('GET', '/api/saga/home');
    expect(home.status).toBe(200);
    expect(home.body.campaigns.map((c: any) => [c.campaign_no, c.years, c.stages, c.done, c.is_new])).toEqual([[1, '1258', 3, 0, true], [2, '1285', 6, 0, true], [3, '1287–1288', 4, 0, true]]);
    expect(home.body.next).toMatchObject({ stage_id: stageId['binh-le-nguyen'] });
    expect(home.body.hud.level.level).toBe(1);
    const map = await api('GET', '/api/saga/campaigns/1');
    expect(map.body.map).toMatchObject({ image_key: 'ban-do-khang-chien-1', image_w: 1500, image_h: 1052 });
    expect(map.body.map.credit).toMatch(/Wikimedia Commons/);
    expect(map.body.stages.map((x: any) => [x.code, x.state, x.order])).toEqual([['binh-le-nguyen', 'ready', 1], ['vuon-khong-nha-trong', 'locked', 2], ['dong-bo-dau', 'locked', 3]]);
    for (const st of map.body.stages) { expect(st.map_x).toBeGreaterThan(0); expect(st.map_x).toBeLessThan(1); expect(st.map_y).toBeGreaterThan(0); expect(st.map_y).toBeLessThan(1); }
    expect(map.body.stages[1].lock_reason).toMatch(/Bình Lệ Nguyên/);
    expect((await api('GET', '/api/saga/campaigns/9')).status).toBe(404);
    // thẻ của điểm trên bản đồ: kiến thức sẽ học, yêu cầu mở khóa, kết quả cũ; không lộ nội dung bài và đáp án
    const detail = await api('GET', `/api/saga/stages/${stageId['vuon-khong-nha-trong']}`);
    expect(detail.body).toMatchObject({ state: 'locked', pass_percent: 70, cards_count: 4 });
    expect(detail.body.objectives).toHaveLength(2);
    expect(detail.body.practice.items).toBe(6);
    for (const secret of ['correct', 'feedback', 'cards', 'explore_script', 'steps_script']) expect(keysOf(detail.body).has(secret)).toBe(false);
  });

  it('chặng khóa không mở được bằng cách gọi thẳng API; trong một chặng phải đi đúng thứ tự Thám sử → Hội đồng quân sự → Xuất trận', async () => {
    const locked = stageId['vuon-khong-nha-trong'];
    expect((await api('GET', `/api/saga/stages/${locked}/lesson`)).status).toBe(409);
    expect((await api('POST', `/api/saga/stages/${locked}/lore/c1`, {})).status).toBe(409);
    expect((await api('POST', `/api/saga/stages/${locked}/lesson/complete`, {})).status).toBe(409);
    for (const kind of ['practice', 'explore', 'battle']) expect([kind, (await api('POST', `/api/saga/stages/${locked}/${kind}`, {})).status]).toEqual([kind, 409]);
    expect((await api('GET', `/api/saga/stages/${locked}/summary`)).status).toBe(409);
    const open = stageId['binh-le-nguyen'];
    expect((await api('POST', `/api/saga/stages/${open}/practice`, {})).body.detail).toMatch(/bước 2/);
    expect((await api('POST', `/api/saga/stages/${open}/explore`, {})).body.detail).toMatch(/đúng đủ 6 câu/);
    expect((await api('POST', `/api/saga/stages/${open}/battle`, {})).body.detail).toMatch(/Hội đồng quân sự/);
    expect((await api('GET', `/api/saga/stages/999999`)).status).toBe(404);
  });

  it('Quân lệnh: Rồng Con kể nguồn gốc (13 chặng có câu chuyện đầy đủ, chặng chưa có thì dùng tóm tắt); câu cá 3 lượt, mỗi lượt một gợi ý khác nhau; chưa câu đủ thì chưa học thẻ', async () => {
    const id = stageId['binh-le-nguyen'];
    const d0 = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(d0.steps).toMatchObject({ order: 'ready', lesson: 'locked', next: 'order' });
    expect(d0.quan_lenh).toMatchObject({ total: 3, done: false, casts: [] });
    expect(d0.quan_lenh.story).toMatchObject({ fallback: false });
    expect(d0.quan_lenh.story.greeting).toMatch(/Xin chào/);
    // 094 (01/12/2026): người kể chuyện là Rồng Con, không còn cậu bé Sửu Nhi
    expect(d0.quan_lenh.story.greeting).toMatch(/^Xin chào! Tớ là Rồng Con, linh vật của Đông A\./);
    expect(d0.quan_lenh.story.fiction).toMatch(/^Rồng Con và lời kể là phần sáng tạo/);
    // 092: câu chuyện đầy đủ 8 trang (nhà Trần ra đời → Mông Cổ → sứ giả → trận Bình Lệ Nguyên)
    expect(d0.quan_lenh.story.pages).toHaveLength(8);
    expect(d0.quan_lenh.story.pages.slice(0, 3).map((x: any) => x.art)).toEqual(['march', 'tran-thu-do', 'vua-tran']);
    expect(d0.quan_lenh.story.pages[1].text).toMatch(/216 năm/);
    expect(d0.quan_lenh.story.pages.map((x: any) => x.text).join(' ')).toMatch(/17 tháng 1 năm 1258/);
    expect(d0.quan_lenh.story.source).not.toMatch(/PDF|pdf/);
    expect(d0.council).toEqual({ target: 6, limit_s: 10 });
    // ba chặng Phần 1 (092) và mười chặng Phần 2 – 3 (093) đều có câu chuyện đầy đủ; dòng nguồn không nêu tên tệp
    const full: Array<[string, number]> = [['vuon-khong-nha-trong', 7], ['dong-bo-dau', 6], ['binh-than', 8], ['dien-hong', 7], ['rut-lui-1285', 8], ['ham-tu', 7],
      ['chuong-duong', 7], ['tay-ket', 7], ['chuan-bi-1287', 7], ['van-don', 7], ['van-kiep-1288', 8], ['bach-dang', 8]];
    const texts: Record<string, string> = {};
    // 095 (01/12/2026): tên địa điểm chỉ giữ tên cũ, không chú thích tỉnh / huyện hiện nay ("(nay thuộc …)", "(Hưng Yên)"…); giữ "(Thăng Long)"
    expect(d0.place).toBe('Bình Lệ Nguyên');
    const modernNote = /\((?:nay |ngày nay|hiện nay)|\([^()]*(?:Vĩnh Phúc|Hưng Yên|Hải Dương|Quảng Ninh|Thái Bình|Nam Định|Ninh Bình|Lạng Sơn|Phú Thọ|Yên Bái|Thường Tín|Khoái Châu|Hà Nội)[^()]*\)/;
    // Video "Rồng Con kể chuyện" (01/12/2026): giọng đọc tạo sẵn phải khớp chữ của câu chuyện sau mọi migration. Migration mới đổi chữ câu chuyện mà
    // test này đỏ thì chạy lại `python scripts/build-story-voice.py <cơ sở dữ liệu>` (trang học sinh không phát giọng cũ, chỉ chạy phụ đề).
    const voice = JSON.parse(readFileSync(join(__dirname, '..', '..', 'frontend', 'assets', 'story-voice', 'index.json'), 'utf8')) as { clips: Record<string, { key: string }> };
    const textKey = (x: string): string => { let h = 0x811c9dc5; for (const ch of x) { h ^= ch.codePointAt(0) ?? 0; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
    const display = (p: { title: string; text: string }): string => `${p.title.trim()}${/[.!?…]$/.test(p.title.trim()) ? ' ' : '. '}${p.text.trim()}`;
    const voiceOk = (code: string, st: any): void => {
      const want = [st.greeting.trim(), ...st.pages.map(display)].map((x: string, i: number) => [`${code}/${String(i).padStart(2, '0')}`, textKey(x)]);
      expect(want.map(([k]) => [k, voice.clips[k]?.key ?? null])).toEqual(want);
    };
    voiceOk('binh-le-nguyen', d0.quan_lenh.story);
    for (const [code, n] of full) {
      const body = (await api('GET', `/api/saga/stages/${stageId[code]}`)).body;
      const st = body.quan_lenh.story;
      expect([code, modernNote.test(`${body.place} ${JSON.stringify(st)}`)]).toEqual([code, false]);
      expect([code, st.fallback, st.pages.length, /PDF|pdf/.test(st.source), /Sửu Nhi/.test(`${st.greeting} ${st.fiction}`), /Rồng Con/.test(st.greeting)]).toEqual([code, false, n, false, false, true]);
      texts[code] = st.pages.map((x: any) => x.text).join(' ');
      voiceOk(code, st);
    }
    expect(await sql(s.url, "SELECT code FROM hk_saga_stages WHERE status = 'published' AND NOT content ? 'story'")).toEqual([]);
    // 096 (01/12/2026): ngày Đông Bộ Đầu theo Toàn thư (24 tháng Chạp năm Đinh Tỵ = 29/1/1258), giống Tiểu Tướng; không còn "28/1/1258"
    expect(texts['dong-bo-dau']).toMatch(/Ngày 24 tháng Chạp năm Đinh Tỵ \(29 tháng 1 năm 1258\), vua Trần Thái Tông/);
    expect(await sql(s.url, "SELECT code, date_label FROM hk_saga_stages WHERE code IN ('dong-bo-dau', 'vuon-khong-nha-trong') ORDER BY code"))
      .toEqual([{ code: 'dong-bo-dau', date_label: '29/1/1258' }, { code: 'vuon-khong-nha-trong', date_label: '18 – 28/1/1258' }]);
    expect(await sql(s.url, `SELECT 'x' FROM hk_saga_stages WHERE concat(summary, content::text) ~ '28/1/1258|28 tháng 1 năm 1258'
      UNION ALL SELECT 'x' FROM hk_saga_items WHERE concat(data::text, explanation) ~ '28/1/1258'
      UNION ALL SELECT 'x' FROM hk_scenarios WHERE content::text ~ '28/1/1258' UNION ALL SELECT 'x' FROM hk_minigames WHERE params::text ~ '28/1/1258|12580128'
      UNION ALL SELECT 'x' FROM hist_battles WHERE course ~ '28/1/1258'`)).toEqual([]);
    // 093: chỗ sách tranh ghi khác thì theo thẻ Binh thư / sử liệu
    expect(texts['rut-lui-1285']).toMatch(/Ta thà làm ma nước Nam/);
    expect(texts['rut-lui-1285']).toMatch(/bãi Đà Mạc/);
    expect(texts['rut-lui-1285']).toMatch(/còn gọi là bãi Mạn Trù/); // 04/12/2026: Toàn thư chú là Mạn Trù, trước ghi nhầm 'Mạn Trò'
    expect(texts['tay-ket']).toMatch(/24 tháng 6 năm 1285/);
    expect(texts['bach-dang']).toMatch(/9 tháng 4 năm 1288/);
    expect(texts['dien-hong']).not.toMatch(/50 vạn/);
    // chặng chưa có câu chuyện thì Rồng Con kể tóm tắt của chặng
    const [{ story: kept }] = await sql<{ story: unknown }>(s.url, "SELECT content->'story' AS story FROM hk_saga_stages WHERE code = 'bach-dang'");
    await sql(s.url, "UPDATE hk_saga_stages SET content = content - 'story' WHERE code = 'bach-dang'");
    const other = (await api('GET', `/api/saga/stages/${stageId['bach-dang']}`)).body;
    expect(other.quan_lenh.story).toMatchObject({ fallback: true });
    expect(other.quan_lenh.story.greeting).toMatch(/^Xin chào! Tớ là Rồng Con\./);
    await sql(s.url, "UPDATE hk_saga_stages SET content = jsonb_set(content, '{story}', $1::jsonb) WHERE code = 'bach-dang'", [JSON.stringify(kept)]);
    // chưa câu cá thì chưa học thẻ
    const ids0 = (await api('GET', `/api/saga/stages/${id}/lesson`)).body.cards.map((c: any) => c.id);
    const early = await api('POST', `/api/saga/stages/${id}/lore/${ids0[0]}`, {});
    expect([early.status, early.body.detail]).toEqual([409, expect.stringMatching(/Quân lệnh/)]);
    expect((await api('POST', `/api/saga/stages/${stageId['vuon-khong-nha-trong']}/fish`, {})).status).toBe(409); // chặng khóa không câu được
    const seen = new Set<string>();
    for (let i = 1; i <= 3; i += 1) {
      const r = await api('POST', `/api/saga/stages/${id}/fish`, { fresh: i === 1 });
      expect(r.body).toMatchObject({ cast: i, total: 3, done: i === 3 });
      expect(['goi-y-50-50', 'luot-thu-lai', 'cuon-su-goi-mo', 'dong-bang-gio']).toContain(r.body.item.code);
      expect(seen.has(r.body.item.code)).toBe(false); // ba gợi ý khác nhau
      seen.add(r.body.item.code);
      expect(Object.values(r.body.bag).reduce((n: number, x: any) => n + x, 0)).toBe(i);
    }
    expect((await api('POST', `/api/saga/stages/${id}/fish`, {})).status).toBe(409); // lượt thứ tư
    const d1 = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(d1.steps).toMatchObject({ order: 'done', lesson: 'ready', next: 'lesson' });
    expect(d1.quan_lenh).toMatchObject({ done: true });
    expect(d1.quan_lenh.casts.map((x: any) => x.code).sort()).toEqual([...seen].sort());
  });

  it('Khắc ấn Binh thư: đọc thẻ rồi điền chỗ trống; đúng ngay lần đầu ấn vàng, sai rồi mới đúng ấn son, khắc lại lấy được ấn vàng; đủ thẻ thì xong bước và chỉ thưởng một lần', async () => {
    const id = stageId['binh-le-nguyen'];
    const lesson = await api('GET', `/api/saga/stages/${id}/lesson`);
    expect(lesson.body.cards).toHaveLength(4);
    expect(lesson.body).toMatchObject({ lore: [], reward_xp: 10, seals: { c1: null, c2: null, c3: null, c4: null } });
    expect(keysOf(lesson.body).has('correct')).toBe(false); // đáp án không gửi về trình duyệt
    for (const c of lesson.body.cards) {
      expect(c.source.url).toMatch(/^https:\/\//); expect(typeof c.objective_text).toBe('string');
      expect(c.seal.options).toHaveLength(3); expect(typeof c.pic).toBe('string');
      expect(Object.keys(c.slip)).toEqual(['lines']); expect(c.slip.lines).toHaveLength(3); // bắt lỗi Rồng Con: không kèm câu sai và chữ đúng
    }
    const cards = (await content('binh-le-nguyen')).cards;
    const answers: Record<string, string> = Object.fromEntries(cards.map((c: any) => [c.id, c.seal.correct]));
    const seal = (card: string, answer?: string) => api('POST', `/api/saga/stages/${id}/lore/${card}`, answer === undefined ? {} : { answer });
    const slip = (card: string, line: unknown) => api('POST', `/api/saga/stages/${id}/lore/${card}`, { line });
    const bad = (card: string) => ['a', 'b', 'c'].find((x) => x !== answers[card])!;
    // trang cũ còn mở (không gửi đáp án) hoặc lựa chọn lạ: báo tải lại, không cho qua
    expect((await seal('c1')).status).toBe(400);
    expect((await seal('c1', 'zz')).status).toBe(400);
    expect((await seal('khong-co', 'a')).status).toBe(404);
    expect((await seal('SAI!', 'a')).status).toBe(404);
    expect((await seal('c1', answers.c1)).body).toMatchObject({ correct: true, seal: 'vang', fresh: true, done: false, lore: ['c1'], total: 4, xp: 0 });
    expect((await seal('c1', answers.c1)).body).toMatchObject({ correct: true, seal: 'vang', fresh: false, lore: ['c1'] });
    // chọn sai: chưa qua thẻ; chọn đúng sau đó chỉ được ấn son
    expect((await seal('c2', bad('c2'))).body).toMatchObject({ correct: false, seal: null, lore: ['c1'], done: false, xp: 0 });
    expect((await seal('c2', answers.c2)).body).toMatchObject({ correct: true, seal: 'son', lore: ['c1', 'c2'] });
    // không có đường tắt bỏ qua câu hỏi
    expect((await api('POST', `/api/saga/stages/${id}/lesson/complete`, {})).status).toBe(409);
    // chưa có ấn thì chưa được bắt lỗi Rồng Con (không dùng trò này để bỏ qua câu điền)
    expect((await slip('c3', cards[2].slip.wrong)).status).toBe(409);
    await seal('c3', answers.c3);
    expect((await seal('c4', answers.c4)).body).toMatchObject({ done: true, first_done: true, xp: 10, total: 4 });
    // khắc lại là trò bắt lỗi Rồng Con: chỉ nhầm câu thì lượt này vẫn là ấn son, lượt sau chỉ ra ngay câu sai thì lên ấn vàng; chữ đúng chỉ gửi về khi em chỉ đúng
    const { wrong, said, right } = cards[1].slip;
    const missed = await slip('c2', (wrong + 1) % 3);
    expect(missed.body).toMatchObject({ correct: false, seal: 'son', done: true }); expect(missed.body.fix).toBeUndefined();
    expect((await slip('c2', wrong)).body).toMatchObject({ correct: true, seal: 'son', fix: { said, right }, first_done: false, xp: 0 });
    expect((await slip('c2', wrong)).body).toMatchObject({ correct: true, seal: 'vang', fix: { said, right }, first_done: false, xp: 0 });
    for (const line of [4, -1, 'a']) expect((await slip('c2', line)).status).toBe(422);
    // sai thì ấn vàng đã có vẫn giữ
    expect((await seal('c1', bad('c1'))).body).toMatchObject({ correct: false, seal: 'vang', done: true });
    expect((await seal('c1', answers.c1)).body.seal).toBe('vang');
    expect((await api('GET', `/api/saga/stages/${id}/lesson`)).body).toMatchObject({ done: true, seals: { c1: 'vang', c2: 'vang', c3: 'vang', c4: 'vang' } });
    expect((await api('POST', `/api/saga/stages/${id}/lesson/complete`, {})).body).toMatchObject({ done: true, first: false, xp: 0 });
    expect(await count("SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2", [f.S1.id, `hq:lesson:${id}`])).toBe(1);
  });

  it('097: cả 13 chặng có câu điền cho mọi thẻ – ba lựa chọn khác nhau, đáp án lấy từ chính thẻ, không lộ ở tên chặng / địa điểm đầu trang', async () => {
    const { normalizeStage } = await import('../src/saga/content');
    const rows = await sql<{ code: string; title: string; place: string; content: any }>(s.url, "SELECT code, title, place, content FROM hk_saga_stages WHERE status = 'published'");
    expect(rows).toHaveLength(13);
    let n = 0;
    for (const r of rows) {
      const cards = normalizeStage(r.content).cards; // đúng cấu trúc
      for (const c of cards) {
        n += 1;
        const right = c.seal!.options.find((o) => o.id === c.seal!.correct)!.text;
        expect([r.code, c.id, new Set(c.seal!.options.map((o) => o.text)).size, typeof c.pic]).toEqual([r.code, c.id, 3, 'string']);
        expect([r.code, c.id, `${r.title} ${r.place}`.toLowerCase().includes(right.toLowerCase().replace(/!$/, ''))]).toEqual([r.code, c.id, false]);
        const text = `${c.title} ${c.body} ${c.facts.map((x) => x.value).join(' ')}`.toLowerCase();
        if (right !== 'về nước') expect([r.code, c.id, text.includes(right.toLowerCase())]).toEqual([r.code, c.id, true]);
      }
    }
    expect(n).toBe(53);
  });

  it('099: cả 53 thẻ có ba câu Rồng Con kể lại, đúng một câu kể nhầm; chữ đúng có trong thẻ, chữ kể nhầm thì không, hai câu kia không lộ đáp án', async () => {
    const { normalizeStage } = await import('../src/saga/content');
    const rows = await sql<{ code: string; content: any }>(s.url, "SELECT code, content FROM hk_saga_stages WHERE status = 'published'");
    const at = [0, 0, 0];
    for (const r of rows) for (const c of normalizeStage(r.content).cards) {
      const { lines, wrong, said, right } = c.slip!;
      const has = (text: string, part: string): boolean => text.toLowerCase().includes(part.toLowerCase());
      const card = `${c.title} ${c.body} ${c.facts.map((x) => x.value).join(' ')}`, others = lines.filter((_, i) => i !== wrong).join(' ');
      expect([r.code, c.id, lines.length, has(card, right), has(card, said), has(`${c.title} ${others}`, right), has(others, said)]).toEqual([r.code, c.id, 3, true, false, false, false]);
      at[wrong] += 1;
    }
    expect(at.reduce((a, b) => a + b, 0)).toBe(53);
    expect(Math.min(...at)).toBeGreaterThan(12); // câu sai rải đều ba vị trí, không đoán theo chỗ đứng được
  });

  it('100: câu hỏi Hội đồng quân sự đúng cấu trúc, không tự lộ đáp án: đáp án đúng không nằm sẵn trong câu hỏi và không dài hơn hẳn phương án khác', async () => {
    const { normalizeItem } = await import('../src/saga/practice');
    const rows = await sql<{ code: string; kind: any; prompt: string; data: any }>(s.url, `SELECT i.code, i.kind, i.prompt, i.data FROM hk_saga_items i JOIN hk_saga_stages t ON t.id = i.stage_id AND t.status = 'published' WHERE i.is_active`);
    const choice = rows.filter((r) => { normalizeItem(r.kind, r.data); return r.kind === 'quiz' || r.kind === 'tactic'; });
    expect(choice).toHaveLength(47);
    let longest = 0;
    for (const r of choice) {
      const right = r.data.options.find((o: any) => o.id === r.data.correct || o.score === 2), rest = Math.max(...r.data.options.filter((o: any) => o !== right).map((o: any) => o.text.length));
      expect([r.code, right.text.length <= 1.1 * rest, r.prompt.toLowerCase().includes(right.text.toLowerCase())]).toEqual([r.code, true, false]);
      if (right.text.length > rest) longest += 1;
    }
    expect(longest).toBeLessThan(16); // chọn phương án dài nhất không hơn gì đoán bừa
  });

  it('Hội đồng quân sự: 6 câu, mỗi câu 10 giây; sai hoặc hết giờ thì bổ sung câu mới (cả câu điền của thẻ Binh thư) tới khi đúng đủ 6 câu; gợi ý câu cá dùng trước', async () => {
    const id = stageId['binh-le-nguyen'];
    const start = await api('POST', `/api/saga/stages/${id}/practice`, {});
    expect(start.body).toMatchObject({ kind: 'practice', mode: 'council', total: 6, index: 0, target: 6, right: 0, answered: 0, resumed: false });
    for (const secret of ['correct', 'feedback', 'score_key', 'tokens', 'explanation', 'when', 'gen']) expect(keysOf(start.body.items).has(secret)).toBe(false);
    // ghép cặp không hợp với 10 giây: 5 câu trong kho + 1 câu điền chỗ trống của thẻ Binh thư
    expect(start.body.items.map((i: any) => i.kind).sort()).toEqual(['locate', 'quiz', 'quiz', 'quiz', 'sequence', 'tactic']);
    expect(start.body.items.filter((i: any) => i.generated)).toHaveLength(1);
    expect(start.body.items.find((i: any) => i.generated).prompt).toMatch(/^Điền vào chỗ trống: .*____/);
    expect(start.body.timer).toBeNull(); // đồng hồ chạy khi câu hiện lên (lệnh ready)
    expect((await api('POST', `/api/saga/stages/${id}/practice`, {})).body).toMatchObject({ session_id: start.body.session_id, resumed: true });
    // câu 1: báo mở câu rồi để hết giờ → tính sai, bổ sung câu mới
    const cur = start.body.items[0];
    const ready = await act(start.body.session_id, start.body.seq, { type: 'ready', item_id: cur.id });
    expect(ready.body.outcome.timer).toMatchObject({ limit_s: 10 });
    // Đồng Hồ Cát từ túi câu cá (nếu câu được): +10 giây, không trừ vật phẩm trong kho
    const bag = ready.body.view.bag;
    let seq = ready.body.seq;
    if (bag['dong-bang-gio']) {
      const t = await act(start.body.session_id, seq, { type: 'booster', item_id: cur.id, booster: 'dong-bang-gio' });
      expect(t.body.outcome).toMatchObject({ added_s: 10, limit_s: 20, from_bag: true, bag_left: 0 });
      seq = t.body.seq;
      clock.advance(10_000);
    }
    clock.advance(12_000);
    const late = await act(start.body.session_id, seq, { type: 'answer', item_id: cur.id, answer: await councilAnswer(start.body.session_id, cur, true) });
    clock.reset();
    expect(late.body.outcome).toMatchObject({ correct: false, timeout: true, points: 0, added: true, right: 0 });
    expect(late.body.view).toMatchObject({ total: 7, answered: 1, right: 0, index: 1 });
    // 2 câu nữa cố ý sai, còn lại đúng: phải đúng đủ 6 câu mới xong (9 câu đã trả lời, đúng 6)
    const done = await playCouncil(late.body.view, f.S1.token, 2);
    expect(done.finished).toMatchObject({ mode: 'council', passed: true, right: 6, answered: 9, wrong: 3, accuracy: 67, stars: 1, first_pass: true, xp: 30, target: 6 });
    expect(done.finished.points).toBeGreaterThanOrEqual(600);
    expect(done.completion).toBeNull();
    expect((await api('GET', `/api/saga/stages/${id}`)).body.steps).toMatchObject({ practice: 'done', battle: 'ready' }); // đúng đủ 6 câu thì được xuất trận
    expect((await api('GET', '/api/saga/review')).body.due.length).toBeGreaterThanOrEqual(1); // câu sai trong kho vào danh sách ôn
    expect((await api('GET', `/api/saga/stages/${id}`)).body.quan_lenh.bag).toEqual({}); // xong lượt Hội đồng thì túi gợi ý câu cá được dùng hết
    const again = await practice('binh-le-nguyen', f.S1.token);
    expect(again.finished).toMatchObject({ accuracy: 100, passed: true, stars: 3, first_pass: false, xp: 0, best: 100, answered: 6 });
    expect(await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, `hq:practice:${id}`])).toBe(1);
    const detail = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(detail.practice).toMatchObject({ best: 100, tries: 2, passed: true });
    expect(detail.state).toBe('learning');
  });

  it('gửi lặp một lệnh nhận lại kết quả cũ và không cộng thưởng lần hai; lệnh lệch thứ tự bị từ chối; phiên của người khác không chạm được', async () => {
    const id = stageId['binh-le-nguyen'];
    const start = (await api('POST', `/api/saga/stages/${id}/practice`, {})).body;
    const first = start.items[start.index];
    const actionId = randomUUID();
    const xpBefore = (await api('GET', '/api/game/me')).body.xp;
    const one = await act(start.session_id, start.seq, { type: 'answer', item_id: first.id, answer: answerOf(first.id, true) }, f.S1.token, actionId);
    expect(one.body).toMatchObject({ seq: 1, replayed: false });
    // cùng mã lệnh gửi lại (bấm hai lần, mạng chập chờn): kết quả cũ, không xử lý lại
    const dup = await act(start.session_id, start.seq, { type: 'answer', item_id: first.id, answer: answerOf(first.id, false) }, f.S1.token, actionId);
    expect(dup.status).toBe(200);
    expect(dup.body).toMatchObject({ seq: 1, replayed: true });
    expect(dup.body.outcome).toEqual(one.body.outcome);
    expect(await count('SELECT count(*) AS n FROM hk_saga_answers WHERE session_id = $1', [start.session_id])).toBe(1);
    expect(await count('SELECT count(*) AS n FROM hk_saga_actions WHERE session_id = $1', [start.session_id])).toBe(1);
    // lệnh mới nhưng dựa trên trạng thái cũ (seq 0): từ chối, trạng thái không đổi
    const other = start.items.find((i: any) => i.kind === 'locate');
    const stale = await act(start.session_id, 0, { type: 'answer', item_id: other.id, answer: answerOf(other.id, true) });
    expect(stale.status).toBe(409);
    expect((await api('GET', `/api/saga/sessions/${start.session_id}`)).body).toMatchObject({ seq: 1, index: 1 });
    // trả lời lại câu đã trả lời, sai định dạng lệnh
    expect((await act(start.session_id, 1, { type: 'answer', item_id: first.id, answer: answerOf(first.id, true) })).status).toBe(400);
    expect((await api('POST', `/api/saga/sessions/${start.session_id}/actions`, { action_id: 'ngan', seq: 1, action: { type: 'answer' } })).status).toBe(422);
    expect((await api('POST', `/api/saga/sessions/${start.session_id}/actions`, { action_id: randomUUID(), seq: 1, action: 'x' })).status).toBe(422);
    // học sinh khác: không xem, không gửi lệnh vào phiên của bạn
    expect((await api('GET', `/api/saga/sessions/${start.session_id}`, undefined, f.S2.token)).status).toBe(404);
    expect((await act(start.session_id, 1, { type: 'answer', item_id: other.id, answer: answerOf(other.id, true) }, f.S2.token)).status).toBe(404);
    expect((await api('GET', '/api/game/me')).body.xp).toBe(xpBefore);
    // làm nốt lượt này để không còn phiên dở
    await playCouncil((await api('GET', `/api/saga/sessions/${start.session_id}`)).body, f.S1.token);
  });

  it('vòng 5 bước của một chặng có trận đánh: Xuất trận ngay sau Hội đồng, thắng là xong chặng (thưởng một lần, mở chặng sau), Sử quan tổng kết có bảng so sánh, khám phá thêm không bắt buộc', async () => {
    const id = stageId['binh-le-nguyen'];
    // trận đánh mở ngay sau Hội đồng quân sự: máy chủ giữ trạng thái; mở lại nhận đúng phiên; `restart` bỏ phiên cũ
    const battle = await api('POST', `/api/saga/stages/${id}/battle`, {});
    expect(battle.body).toMatchObject({ kind: 'battle', mode: 'tactics', status: 'active', resumed: false });
    expect(keysOf(battle.body).has('correct')).toBe(false);
    expect(battle.body.units.filter((u: any) => u.side === 'ally')).toHaveLength(4);
    expect((await api('POST', `/api/saga/stages/${id}/battle`, {})).body).toMatchObject({ session_id: battle.body.session_id, resumed: true });
    const fresh = await api('POST', `/api/saga/stages/${id}/battle`, { restart: true });
    expect(fresh.body.session_id).not.toBe(battle.body.session_id);
    expect((await sql(s.url, 'SELECT status FROM hk_saga_sessions WHERE id = $1', [battle.body.session_id]))[0]).toEqual({ status: 'abandoned' });
    expect((await act(battle.body.session_id, 0, { type: 'defend' })).status).toBe(409); // phiên đã bỏ không nhận lệnh
    // lệnh không hợp lệ bị máy chủ từ chối và không làm đổi trạng thái
    expect((await act(fresh.body.session_id, fresh.body.seq, { type: 'attack', target: 'khong_co' })).status).toBe(400);
    expect((await act(fresh.body.session_id, fresh.body.seq, { type: 'thang_luon' })).status).toBe(400);
    expect((await api('GET', `/api/saga/sessions/${fresh.body.session_id}`)).body.seq).toBe(fresh.body.seq);
    const won = await playTactics(fresh.body, 'binh-le-nguyen', f.S1.token);
    expect(won.finished).toMatchObject({ won: true, first_win: true, xp: 50 });
    expect(won.finished.stars).toBeGreaterThanOrEqual(1);
    expect(won.completion).toMatchObject({ first: true, stars: 3, knowledge_percent: 100, campaign_done: false });
    expect(won.completion.rewards).toMatchObject({ xp: 100, gold: 30, badge: null });
    expect(won.completion.rewards.card).toMatchObject({ code: 'le-phu-tran', name: 'Lê Phụ Trần' });
    expect(won.completion.next).toMatchObject({ id: stageId['vuon-khong-nha-trong'] });
    // khám phá thêm vẫn chơi được và thưởng 20 điểm một lần (không bắt buộc để xong chặng)
    const done = await playExplore('binh-le-nguyen', f.S1.token);
    expect(done.finished).toMatchObject({ hints: 0, mistakes: 0, first: true, xp: 20 });
    expect(done.completion).toMatchObject({ first: false });
    // bản đồ: chặng xong, chặng sau mở
    const map = (await api('GET', '/api/saga/campaigns/1')).body;
    // chặng đã xong nhưng còn 3 câu từng trả lời sai chưa ôn lại nên mang trạng thái "cần ôn"
    expect(map.stages.map((x: any) => x.state)).toEqual(['review', 'ready', 'locked']);
    expect(map.stages[0]).toMatchObject({ stars: 3, knowledge_percent: 100, review_due: 3 });
    expect(map.stages[0].battle_stars).toBeGreaterThanOrEqual(1);
    // Sử quan tổng kết: so sánh Em và lịch sử, nhận xét Tiểu Tướng, diễn biến lịch sử đã kiểm chứng kèm nguồn và ghi chú phần sáng tạo
    const summary = (await api('GET', `/api/saga/stages/${id}/summary`)).body;
    expect(summary.compare.length).toBeGreaterThanOrEqual(1);
    expect(typeof summary.comment).toBe('string');
    expect(summary.debrief.paragraphs.length).toBeGreaterThanOrEqual(3);
    expect(summary.debrief.sources[0].url).toMatch(/^https:\/\//);
    expect(summary.debrief.fiction).toMatch(/sáng tạo/);
    // chơi lại không được thưởng lần hai
    const replay = await practice('binh-le-nguyen', f.S1.token);
    expect(replay.completion).toMatchObject({ first: false });
    expect(replay.completion.rewards).toMatchObject({ xp: 0, gold: 0, card: null });
    const again = await playExplore('binh-le-nguyen', f.S1.token, { battle: (b) => playTactics(b, 'binh-le-nguyen', f.S1.token) });
    expect(again.finished).toMatchObject({ first: false, xp: 0 });
    for (const ref of [`hq:stage:${id}`, `hq:explore:${id}`, `hq:battle:${id}`]) expect([ref, await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, ref])]).toEqual([ref, 1]);
    expect(await count('SELECT count(*) AS n FROM hk_gold_ledger WHERE user_id = $1 AND ref_key = $2', [f.S1.id, `hq:stage:${id}`])).toBe(1);
    expect(await count('SELECT count(*) AS n FROM hk_saga_user_cards WHERE user_id = $1', [f.S1.id])).toBe(1);
  });

  it('hòm báu trên bản đồ: hòm giữa hai chặng mở khi xong chặng trước, hòm cuối phần mở khi xong cả phần; máy chủ kiểm tra điều kiện, mỗi hòm chỉ thưởng một lần', async () => {
    const id = stageId['binh-le-nguyen'], id2 = stageId['vuon-khong-nha-trong'];
    const map = (await api('GET', '/api/saga/campaigns/1')).body;
    expect(map.chests.map((c: any) => [c.key, c.kind, c.after, c.state, c.max_gold])).toEqual([[`s${id}`, 'stage', 1, 'ready', 100], [`s${id2}`, 'stage', 2, 'locked', 100], ['p1', 'part', 3, 'locked', 100]]);
    // hòm bí ẩn: không lộ độ hiếm trước khi mở, công bố tỉ lệ; hòm cuối phần không có loại Thường
    expect(map.chests[0].odds).toEqual([{ rarity: 'common', percent: 55 }, { rarity: 'rare', percent: 30 }, { rarity: 'epic', percent: 12 }, { rarity: 'legendary', percent: 3 }]);
    expect(map.chests[2].odds.map((o: any) => o.rarity)).toEqual(['rare', 'epic', 'legendary']);
    for (const c of map.chests) expect(Object.keys(c)).not.toContain('rarity');
    expect((await api('POST', `/api/saga/chests/s${id2}/open`, {})).status).toBe(409);
    expect((await api('POST', '/api/saga/chests/p1/open', {})).status).toBe(409);
    expect((await api('POST', `/api/saga/chests/s${stageId['dong-bo-dau']}/open`, {})).status).toBe(404); // chặng cuối phần không có hòm "sau chặng"
    for (const bad of ['xyz', 'p9', 's99999']) expect((await api('POST', `/api/saga/chests/${bad}/open`, {})).status).toBe(404);
    // học sinh khác chưa xong chặng thì không mở được hòm của chặng đó
    expect((await api('POST', `/api/saga/chests/s${id}/open`, {}, f.S2.token)).status).toBe(409);
    const gold = async () => Number((await sql<{ gold: number }>(s.url, 'SELECT gold FROM hk_players WHERE user_id = $1', [f.S1.id]))[0].gold);
    const before = await gold();
    const opened = await api('POST', `/api/saga/chests/s${id}/open`, {});
    expect(opened.status).toBe(200);
    expect(opened.body).toMatchObject({ key: `s${id}`, kind: 'stage', first: true, opened: 1, total: 13, next: { name: 'Hiệu úy Đông A', left: 2 } });
    expect(['common', 'rare', 'epic', 'legendary']).toContain(opened.body.rarity);
    expect(opened.body.gold).toBeGreaterThanOrEqual(10);
    expect(opened.body.gold).toBeLessThanOrEqual(115);
    // hòm đầu tiên mở khóa danh hiệu "Tân binh Sát Thát" và tự trang bị vì ô danh hiệu đang trống
    expect(opened.body.unlocked).toEqual([{ kind: 'title', code: 'tan-binh-sat-that', name: 'Tân binh Sát Thát', rarity: 'common', equipped: true }]);
    // mở lại: cùng độ hiếm (không đổi được kết quả), không thưởng thêm
    expect((await api('POST', `/api/saga/chests/s${id}/open`, {})).body).toMatchObject({ first: false, rarity: opened.body.rarity, gold: 0, xp: 0, freeze: 0, unlocked: [] });
    expect(await gold()).toBe(before + opened.body.gold);
    expect(await count("SELECT count(*) AS n FROM hk_gold_ledger WHERE user_id = $1 AND reason = 'chest' AND ref_key = $2", [f.S1.id, `hq:chest:s${id}`])).toBe(1);
    expect((await api('GET', '/api/saga/campaigns/1')).body.chests[0].state).toBe('opened');
    expect((await api('GET', '/api/saga/campaigns/1', undefined, f.S2.token)).body.chests[0].state).toBe('locked');
  });

  it('hòm báu bí ẩn: độ hiếm theo tỉ lệ công bố, cố định theo học sinh và hòm, phần thưởng đúng khoảng của độ hiếm', async () => {
    const { rollChest } = await import('../src/saga/saga.service');
    const count = (kind: 'stage' | 'part') => { const n: Record<string, number> = {}; for (let u = 1; u <= 4000; u += 1) { const r = rollChest(u, kind === 'stage' ? 's7' : 'p2', kind); n[r.rarity] = (n[r.rarity] ?? 0) + 1; } return n; };
    const st = count('stage'), pt = count('part');
    expect(st.common / 4000).toBeGreaterThan(0.5); expect(st.common / 4000).toBeLessThan(0.6);
    expect(st.legendary / 4000).toBeGreaterThan(0.015); expect(st.legendary / 4000).toBeLessThan(0.045);
    expect(pt.common ?? 0).toBe(0);
    expect(pt.legendary / 4000).toBeGreaterThan(0.12); expect(pt.legendary / 4000).toBeLessThan(0.18);
    expect(rollChest(42, 's3', 'stage')).toEqual(rollChest(42, 's3', 'stage'));
    for (let u = 1; u <= 300; u += 1) {
      const r = rollChest(u, 'p1', 'part');
      const range = { common: [10, 20], rare: [20, 35], epic: [35, 60], legendary: [60, 100] }[r.rarity];
      expect(r.gold).toBeGreaterThanOrEqual(range[0]); expect(r.gold).toBeLessThanOrEqual(range[1]);
      expect(r.xp).toBe({ common: 0, rare: 10, epic: 25, legendary: 50 }[r.rarity] + 20);
      expect(r.freeze).toBe(r.rarity === 'epic' || r.rarity === 'legendary' ? 1 : 0);
    }
  });

  it('khung ảnh đại diện, cờ hiệu (logo), nhân vật và danh hiệu: đổi bằng vàng tại Cửa hàng, chỉ trang bị món đã sở hữu, trang chủ trả món đang trang bị', async () => {
    const w = (await api('GET', '/api/saga/cosmetics')).body;
    expect(w).toMatchObject({ opened: 1, total: 13, equipped: { frame: null, title: { code: 'tan-binh-sat-that', rarity: 'common' }, flag: null } });
    // Cả 20 khung ảnh & 20 logo cờ hiệu góc ảnh đều mua bằng vàng (không mở miễn phí sẵn)
    expect(w.frames).toHaveLength(20);
    expect(w.frames.every((x: any) => !x.unlocked && x.price > 0)).toBe(true);
    expect(w.flags).toHaveLength(20);
    expect(w.flags.every((x: any) => !x.unlocked && x.price > 0)).toBe(true);
    expect(w.frames.find((x: any) => x.code === 'dong-co')).toMatchObject({ source: null, price: 80 });
    expect(w.flags.find((x: any) => x.code === 'thuyen-chien')).toMatchObject({ source: null, price: 90 });
    expect(w.titles).toHaveLength(25);
    expect(w.titles.slice(0, 7).map((x: any) => x.unlocked)).toEqual([true, false, false, false, false, false, false]); // chỉ tân binh Sát Thát mở nhờ hòm #1
    expect(w.titles.slice(5, 7).map((x: any) => x.code)).toEqual(['nguoi-giu-lang', 'dong-long-giu-nuoc']);
    expect(w.titles.find((x: any) => x.code === 'hoc-tro-dong-a')).toMatchObject({ unlocked: false, price: 60 });
    expect(w.titles[4]).toMatchObject({ code: 'dai-tuong-hao-khi', need: 'Mở 13 hòm báu trên bản đồ' });
    expect((await api('GET', '/api/saga/home')).body.look).toEqual(w.equipped);
    // Chưa mua thì không trang bị được (409)
    expect((await api('POST', '/api/saga/cosmetics/equip', { frame: 'bach-dang' })).status).toBe(409);
    expect((await api('POST', '/api/saga/cosmetics/equip', { frame: 'go-moc' })).status).toBe(409);
    expect((await api('POST', '/api/saga/cosmetics/equip', { title: 'hieu-uy-dong-a' })).status).toBe(409);
    expect((await api('POST', '/api/saga/cosmetics/equip', { flag: 'coc-bach-dang' })).status).toBe(409);
    expect((await api('POST', '/api/saga/cosmetics/equip', { avatar: 'tran-hung-dao' })).status).toBe(409);
    expect((await api('POST', '/api/saga/cosmetics/equip', { title: 'khong-co' })).status).toBe(404);
    expect((await api('POST', '/api/saga/cosmetics/equip', { flag: 'khong-co' })).status).toBe(404);
    expect((await api('POST', '/api/saga/cosmetics/equip', { avatar: 'khong-co' })).status).toBe(404);
    expect((await api('POST', '/api/saga/cosmetics/equip', { title: 'Sai Định Dạng!' })).status).toBe(422);
    const off = await api('POST', '/api/saga/cosmetics/equip', { title: null });
    expect(off.status).toBe(200);
    expect(off.body.equipped).toEqual({ frame: null, title: null, avatar: null, flag: null });
    // 19 nhân vật: chỉ 1 Rồng Con vui vẻ miễn phí mặc định, 18 nhân vật còn lại mua bằng vàng
    expect(w.avatar_items).toHaveLength(19);
    expect(w.avatars).toEqual(['rong-con-vui']);
    expect((await api('POST', '/api/saga/cosmetics/equip', { avatar: 'rong-con-vui', title: 'tan-binh-sat-that' })).body.equipped).toMatchObject({
      avatar: 'rong-con-vui', title: { code: 'tan-binh-sat-that' },
    });
    expect((await api('POST', '/api/saga/cosmetics/equip', { avatar: null }, f.S2.token)).body.equipped.avatar).toBeNull();
    // học sinh khác chưa mở hòm nào & chưa mua gì: không trang bị được món khóa
    expect((await api('POST', '/api/saga/cosmetics/equip', { title: 'tan-binh-sat-that' }, f.S2.token)).status).toBe(409);
    expect((await api('GET', '/api/saga/cosmetics', undefined, f.S2.token)).body).toMatchObject({ opened: 0, equipped: { frame: null, title: null, avatar: null, flag: null } });
    // đổi vàng mua khung, cờ hiệu, nhân vật và danh hiệu: trừ vàng qua sổ cái, tự gắn và chống mua lặp
    expect((await api('POST', '/api/saga/cosmetics/buy', { kind: 'flag', code: 'thuyen-chien' }, f.S2.token)).status).toBe(409); // chưa đủ vàng
    await sql(s.url, 'UPDATE hk_players SET gold = gold + 600 WHERE user_id = $1', [f.S1.id]);
    const boughtFrame = await api('POST', '/api/saga/cosmetics/buy', { kind: 'frame', code: 'go-moc' });
    expect(boughtFrame.status).toBe(200);
    expect(boughtFrame.body.wardrobe.equipped.frame).toMatchObject({ code: 'go-moc', name: 'Khung Gỗ mộc' });
    const boughtAvatar = await api('POST', '/api/saga/cosmetics/buy', { kind: 'avatar', code: 'rong-con-vua' });
    expect(boughtAvatar.status).toBe(200);
    expect(boughtAvatar.body.wardrobe.equipped.avatar).toBe('rong-con-vua');
    expect(boughtAvatar.body.wardrobe.avatars).toContain('rong-con-vua');
    expect((await api('POST', '/api/saga/cosmetics/buy', { kind: 'avatar', code: 'rong-con-vua' })).status).toBe(409); // đã sở hữu
    const boughtFlag = await api('POST', '/api/saga/cosmetics/buy', { kind: 'flag', code: 'thuyen-chien' });
    expect(boughtFlag.status).toBe(200);
    expect(boughtFlag.body.wardrobe.flags.find((x: any) => x.code === 'thuyen-chien')).toMatchObject({ unlocked: true, source: 'shop' });
    expect(boughtFlag.body.wardrobe.equipped.flag).toMatchObject({ code: 'thuyen-chien', name: 'Cờ Thuyền chiến' });
    expect((await api('POST', '/api/saga/cosmetics/buy', { kind: 'flag', code: 'thuyen-chien' })).status).toBe(409); // đã sở hữu
    const boughtTitle = await api('POST', '/api/saga/cosmetics/buy', { kind: 'title', code: 'nguoi-giu-lang' });
    expect(boughtTitle.status).toBe(200);
    expect(boughtTitle.body.wardrobe.titles.find((x: any) => x.code === 'nguoi-giu-lang')).toMatchObject({ unlocked: true, source: 'shop' });
    expect(boughtTitle.body.wardrobe.equipped.title).toMatchObject({ code: 'nguoi-giu-lang', name: 'Người giữ làng' });
    // trang bị nằm trong hk_players.appearance, không làm mất ngoại hình nhân vật cũ
    const look = (await sql<{ appearance: Record<string, unknown> }>(s.url, 'SELECT appearance FROM hk_players WHERE user_id = $1', [f.S1.id]))[0].appearance;
    expect(look).toMatchObject({ saga_title: 'nguoi-giu-lang', saga_avatar: 'rong-con-vua', saga_flag: 'thuyen-chien', saga_frame: 'go-moc' });
    // trang chủ trả cả trang bị đang mặc (kèm mã code để hiển thị hình trên khung đại diện)
    const homeWithEq = (await api('GET', '/api/saga/home')).body;
    expect(homeWithEq.equipment).toMatchObject({
      outfit: { code: 'ao-dan-binh', name: 'Áo dân binh' },
      weapon: { code: 'gay-tre', name: 'Gậy tre' },
      banner: { code: 'co-dong-a', name: 'Cờ Đông A' },
    });
    // khôi phục lại danh hiệu ban đầu cho các ca test tiếp theo
    await api('POST', '/api/saga/cosmetics/equip', { title: 'tan-binh-sat-that' });
  });

  it('đăng nhập lại vẫn đúng tiến độ; thẻ nhân vật và tư liệu mở theo kết quả học', async () => {
    const username = (await sql<{ username: string }>(s.url, 'SELECT username FROM app_users WHERE id = $1', [f.S1.id]))[0].username;
    const login = await call(s.base, 'POST', '/api/auth/login', { username, password: PW, portal: 'student' });
    expect(login.status).toBe(200);
    const home = (await api('GET', '/api/saga/home', undefined, login.body.token)).body;
    expect(home.campaigns[0]).toMatchObject({ done: 1, stars: 3, is_new: false, percent: 33 });
    expect(home.next).toMatchObject({ stage_id: stageId['vuon-khong-nha-trong'] });
    expect(home.hud.xp).toBeGreaterThanOrEqual(210);
    const cards = (await api('GET', '/api/saga/cards', undefined, login.body.token)).body;
    // 13 thẻ của 066 + thẻ Ngô Quyền do 083 của main thêm (Supabase đã chạy; chặng Bạch Đằng 938 về bản nháp ở 090, thẻ giữ lại để không mất thẻ học sinh đã nhận)
    expect([cards.total, cards.owned, cards.latest_code]).toEqual([14, 1, 'le-phu-tran']);
    expect(cards.cards.find((c: any) => c.code === 'le-phu-tran')).toMatchObject({ owned: true });
    expect(cards.cards.find((c: any) => c.code === 'le-phu-tran').intro.length).toBeGreaterThan(20);
    const hidden = cards.cards.find((c: any) => c.code === 'tran-hung-dao');
    expect(hidden).toMatchObject({ owned: false, stage_title: 'Bạch Đằng' });
    expect(hidden.intro).toBeUndefined(); // thẻ chưa mở không lộ phần giới thiệu
    const archive = (await api('GET', '/api/saga/archive', undefined, login.body.token)).body;
    expect(archive.maps).toHaveLength(3);
    expect(archive.timeline.length).toBeGreaterThanOrEqual(13);
    const doc = archive.texts.find((t: any) => t.code === 'loi-tran-thu-do');
    expect(doc).toMatchObject({ locked: true, lock: { stage_title: 'Vườn không nhà trống' } });
    expect(doc.body).toBeUndefined();
  });

  it('chặng không có trận đánh hoàn thành ngay sau Hội đồng quân sự; phần khám phá thêm vẫn chơi được và ghi nhận gợi ý', async () => {
    const code = 'vuon-khong-nha-trong';
    await learn(code, f.S1.token);
    const pr = await practice(code, f.S1.token);
    expect(pr.completion).toMatchObject({ first: true, battle: null });
    expect(pr.completion.rewards.card).toMatchObject({ code: 'tran-thu-do' });
    expect(pr.completion.rewards.docs.map((d: any) => d.title)).toEqual(['Lời Thái sư Trần Thủ Độ']);
    expect((await api('POST', `/api/saga/stages/${stageId[code]}/battle`, {})).body.detail).toMatch(/không có trận đánh/);
    const sum = (await api('GET', `/api/saga/stages/${stageId[code]}/summary`)).body;
    expect(sum.compare.length).toBeGreaterThanOrEqual(1);
    const start = (await api('POST', `/api/saga/stages/${stageId[code]}/explore`, {})).body;
    expect(start.battle).toBeNull();
    // hỏi nhầm người ở bước đầu chỉ nhận câu chào; xem lại manh mối sau khi đã nghe lệnh được tính là một lần gợi ý
    const idle = await act(start.session_id, start.seq, { type: 'interact', target: 'npc:boy' });
    expect(idle.body.outcome.events[0]).toMatchObject({ t: 'say' });
    expect(idle.body.view.progress).toMatchObject({ step: 0, mistakes: 0 });
    const talk = await act(start.session_id, idle.body.seq, { type: 'interact', target: 'npc:chief' });
    const hint = await act(start.session_id, talk.body.seq, { type: 'hint' });
    expect(hint.body.outcome.events[0].t).toBe('clue');
    expect(hint.body.view.progress).toMatchObject({ step: 1, hints: 1 });
    const done = await playExplore(code, f.S1.token);
    expect(done.finished).toMatchObject({ hints: 1, mistakes: 0, first: true });
    expect(done.completion).toMatchObject({ first: false, battle: null });
    const archive = (await api('GET', '/api/saga/archive')).body;
    expect(archive.texts.find((t: any) => t.code === 'loi-tran-thu-do')).toMatchObject({ locked: false });
    expect(archive.texts.find((t: any) => t.code === 'loi-tran-thu-do').body.lines[0]).toMatch(/Đầu thần/);
  });

  it('ôn tập: ưu tiên câu đã sai, đồng hồ do máy chủ giữ, trả lời đúng thì câu ra khỏi danh sách ôn và mỗi câu chỉ thưởng một lần trong ngày', async () => {
    const before = (await api('GET', '/api/saga/review')).body;
    expect(before.due).toHaveLength(3);
    expect(before.can_start).toBe(true);
    const start = (await api('POST', '/api/saga/review/start', {})).body;
    expect(start).toMatchObject({ kind: 'review', stage: null, index: 0 });
    expect(start.items.length).toBe(Math.min(10, before.pool));
    expect(start.items.every((i: any) => i.kind !== 'pairs')).toBe(true);
    expect(start.timer.left_ms).toBeGreaterThan(15_000);
    const dueIds = before.due.map((d: any) => d.item_id).sort();
    expect(start.items.slice(0, 3).map((i: any) => i.id).sort()).toEqual(dueIds);
    // phải trả lời đúng câu đang hiển thị
    expect((await act(start.session_id, 0, { type: 'answer', item_id: start.items[1].id, answer: answerOf(start.items[1].id, true) })).status).toBe(400);
    const one = await act(start.session_id, 0, { type: 'answer', item_id: start.items[0].id, answer: answerOf(start.items[0].id, true) });
    expect(one.body.outcome).toMatchObject({ correct: true, timeout: false, streak: 1, xp: 5 });
    // đồng hồ của câu sau chỉ chạy khi học sinh mở câu đó: thời gian đọc lời giải thích không bị trừ
    expect(one.body.view.timer).toBeNull();
    clock.advance(60_000);
    const ready = await act(start.session_id, 1, { type: 'ready' });
    expect(ready.body.outcome).toMatchObject({ ready: true, item_id: start.items[1].id });
    expect(ready.body.view.timer.left_ms).toBeGreaterThan(15_000);
    // quá giờ: dù gửi đáp án đúng vẫn tính sai và chuỗi đúng về 0
    clock.advance(120_000);
    const late = await act(start.session_id, 2, { type: 'answer', item_id: start.items[1].id, answer: answerOf(start.items[1].id, true) });
    expect(late.body.outcome).toMatchObject({ correct: false, timeout: true, streak: 0, xp: 0 });
    // không báo mở câu mà để quá lâu (hơn 90 giây đọc giải thích cộng giờ làm bài) thì vẫn bị tính hết giờ
    clock.advance(200_000);
    const skipped = await act(start.session_id, 3, { type: 'answer', item_id: start.items[2].id, answer: answerOf(start.items[2].id, true) });
    expect(skipped.body.outcome).toMatchObject({ correct: false, timeout: true });
    clock.reset();
    const rest = await playItems(skipped.body.view, f.S1.token);
    expect(rest.finished).toMatchObject({ total: start.items.length, right: start.items.length - 2 });
    const stillWrong = [start.items[1].id, start.items[2].id].sort();
    const after = (await api('GET', '/api/saga/review')).body;
    expect(after.due.map((d: any) => d.item_id).sort()).toEqual(stillWrong);
    // lượt ôn thứ hai cùng ngày: câu đã thưởng không thưởng nữa
    const second = (await api('POST', '/api/saga/review/start', {})).body;
    const firstAgain = await act(second.session_id, 0, { type: 'answer', item_id: second.items[0].id, answer: answerOf(second.items[0].id, true) });
    expect(firstAgain.body.outcome.correct).toBe(true);
    expect(second.items.slice(0, 2).map((i: any) => i.id).sort()).toEqual(stillWrong); // các câu còn sai lên đầu
    await playItems(firstAgain.body.view, f.S1.token);
    expect((await api('GET', '/api/saga/review')).body.due).toEqual([]);
    expect(await count("SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key LIKE 'hq:rv:%'", [f.S1.id])).toBe(start.items.length);
    expect((await api('GET', '/api/saga/campaigns/1')).body.stages[0].state).toBe('done');
  });

  it('màn Bạch Đằng chơi trọn vẹn qua API: thua khi bày trận sai, thắng khi chơi đúng, nhận thẻ và huy hiệu', async () => {
    const id = stageId['bach-dang'];
    expect((await api('GET', `/api/saga/stages/${id}/lesson`, undefined, f.S2.token)).status).toBe(409);
    // mở sẵn chặng cuối cho học sinh 2 (như một migration nội dung đổi điều kiện mở khóa; không còn trang quản trị để chỉnh)
    await sql(s.url, 'UPDATE hk_saga_stages SET unlock_after = NULL WHERE id = $1', [id]);
    expect((await api('GET', '/api/saga/campaigns/3', undefined, f.S2.token)).body.stages.map((x: any) => x.state)).toEqual(['ready', 'locked', 'locked', 'ready']);
    await learn('bach-dang', f.S2.token);
    const p = await practice('bach-dang', f.S2.token);
    expect(p.finished).toMatchObject({ percent: 100, passed: true, answered: 6 }); // 7 câu trong kho trừ câu ghép cặp
    const stopped = await playExplore('bach-dang', f.S2.token, { stopAtBattle: true });
    expect(stopped.at_battle).toBe(true);
    // lần 1: nhử theo lạch sâu, nước rút không thuyền nào vướng cọc
    const first = (await api('POST', `/api/saga/stages/${id}/battle`, {}, f.S2.token)).body;
    expect(first).toMatchObject({ mode: 'bachdang', phase: 'prepare' });
    expect(first.tide).toMatchObject({ level: 2, label: 'Cao' });
    expect(first.grid.revealed).toBe(false);
    expect(first.rules.length).toBeGreaterThanOrEqual(6);
    const lost = await playBachDang(first, f.S2.token, BD_STAKES, [{ type: 'provoke' }, { type: 'move', to: [5, 2] }, { type: 'move', to: [7, 2] }, { type: 'move', to: [9, 2] }, { type: 'move', to: [10, 2] }]);
    expect(lost.finished).toMatchObject({ won: false, stars: 0, first_win: false, xp: 0 });
    expect(lost.finished.mistakes.map((m: any) => m.code)).toContain('no_strand');
    expect(lost.completion).toBeNull();
    expect((await api('GET', `/api/saga/stages/${id}`, undefined, f.S2.token)).body.battle).toMatchObject({ won: false, tries: 1 });
    // thua thì chưa qua được điểm chạm trán
    const still = await act(stopped.view.session_id, stopped.view.seq, { type: 'interact', target: 'zone:river' }, f.S2.token);
    expect(still.body.outcome.events).toEqual([{ t: 'battle' }]);
    // lần 2: chơi đúng
    const second = (await api('POST', `/api/saga/stages/${id}/battle`, {}, f.S2.token)).body;
    expect(second.session_id).not.toBe(first.session_id);
    const won = await playBachDang(second, f.S2.token);
    expect(won.finished).toMatchObject({ won: true, stars: 3, stranded: 3, escaped: 0, first_win: true, xp: 50 });
    expect(won.view.result.mistakes).toEqual([]);
    expect(won.completion).toMatchObject({ first: true, stars: 3, campaign_done: false, next: null });
    expect(won.completion.rewards).toMatchObject({ xp: 200, gold: 80 });
    expect(won.completion.rewards.card).toMatchObject({ code: 'tran-hung-dao', rarity: 'legendary' });
    expect(won.completion.rewards.badge).toMatchObject({ name: 'Bạch Đằng' });
    expect(won.completion.rewards.docs.map((d: any) => d.title)).toEqual(expect.arrayContaining(['Toàn thư chép trận Bạch Đằng']));
    const done = await playExplore('bach-dang', f.S2.token);
    expect(done.completion).toMatchObject({ first: false });
    expect((await api('GET', '/api/game/badges', undefined, f.S2.token)).body.find((b: any) => b.code === 'saga-bach-dang')).toMatchObject({ earned: true });
    // bảng xếp hạng tuần của lớp tính cả điểm của hành trình
    const board = (await api('GET', '/api/game/leaderboard?scope=class&period=week', undefined, f.S2.token)).body;
    expect(board.entries.find((e: any) => e.me).xp).toBeGreaterThanOrEqual(310);
    expect(board.entries).toHaveLength(2);
  }, 180_000);

  it('chỉ học sinh dùng được /api/saga; mục Hành trình Đông A của quản trị tổng và báo cáo lớp của giáo viên đã xóa hẳn (404)', async () => {
    expect((await call(s.base, 'GET', '/api/saga/home')).status).toBe(401);
    expect((await call(s.base, 'GET', '/api/saga/home', undefined, f.T1.token)).status).toBe(403);
    expect((await call(s.base, 'GET', '/api/saga/home', undefined, f.A.token)).status).toBe(403);
    expect((await call(s.base, 'GET', '/api/saga/home', undefined, f.root)).status).toBe(403);
    const gone: Array<[string, string, string]> = [
      ['GET', '/api/saga/admin/overview', f.root], ['GET', `/api/saga/admin/stages/${stageId['bach-dang']}`, f.root], ['PUT', '/api/saga/admin/maps/1', f.root],
      ['PUT', `/api/saga/admin/stages/${stageId['bach-dang']}/position`, f.root], ['PUT', `/api/saga/admin/stages/${stageId['bach-dang']}`, f.root],
      ['PATCH', `/api/saga/admin/stages/${stageId['bach-dang']}/status`, f.root], ['PUT', '/api/saga/admin/items/1', f.root],
      ['GET', `/api/saga/teacher/classes/${f.class7a.id}`, f.T1.token], ['GET', `/api/saga/teacher/classes/${f.class7a.id}`, f.A.token],
    ];
    for (const [method, path, token] of gone) expect([method, path, (await call(s.base, method, path, method === 'GET' ? undefined : {}, token)).status]).toEqual([method, path, 404]);
  });

  it('các bảng mới bật RLS: vai trò theo trường chỉ đọc nội dung mẫu và chỉ thấy tiến độ của trường mình', async () => {
    const tables = ['hk_saga_maps', 'hk_saga_stages', 'hk_saga_stage_versions', 'hk_saga_items', 'hk_saga_cards', 'hk_saga_docs', 'hk_saga_progress', 'hk_saga_sessions', 'hk_saga_actions', 'hk_saga_answers', 'hk_saga_review', 'hk_saga_user_cards'];
    expect(await count('SELECT count(*) AS n FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = $1 AND c.relname = ANY($2) AND c.relrowsecurity', ['public', tables])).toBe(tables.length);
    expect(await count("SELECT count(*) AS n FROM information_schema.role_table_grants WHERE table_name = ANY($1) AND grantee = 'PUBLIC'", [tables])).toBe(0);
    const { Client } = await import('pg');
    const client = new Client({ connectionString: s.url.replace('?sslmode=disable', '') });
    await client.connect();
    const scoped = async (schoolId: number, userId: number, text: string): Promise<any[]> => {
      await client.query('BEGIN');
      try {
        await client.query('SET LOCAL ROLE dong_a_workspace_scope');
        await client.query("SELECT set_config('app.school_id', $1, true), set_config('app.user_id', $2, true)", [String(schoolId), String(userId)]);
        return (await client.query(text)).rows;
      } finally { await client.query('ROLLBACK'); }
    };
    try {
      expect(Number((await scoped(f.A.schoolId, f.S1.id, 'SELECT count(*) AS n FROM hk_saga_progress'))[0].n)).toBeGreaterThanOrEqual(2);
      expect(Number((await scoped(f.B.schoolId, f.TB.id, 'SELECT count(*) AS n FROM hk_saga_progress'))[0].n)).toBe(0);
      expect(Number((await scoped(f.B.schoolId, f.TB.id, 'SELECT count(*) AS n FROM hk_saga_sessions'))[0].n)).toBe(0);
      expect(Number((await scoped(f.B.schoolId, f.TB.id, 'SELECT count(*) AS n FROM hk_saga_answers'))[0].n)).toBe(0);
      expect(Number((await scoped(f.B.schoolId, f.TB.id, 'SELECT count(*) AS n FROM hk_saga_stages'))[0].n)).toBe(18); // nội dung mẫu đọc được ở mọi trường: 13 chặng + 5 chặng bản nháp của 083 (main)
      await expect(scoped(f.B.schoolId, f.TB.id, "UPDATE hk_saga_stages SET title = 'x'")).rejects.toThrow(/permission denied/);
      await expect(scoped(f.B.schoolId, f.TB.id, `INSERT INTO hk_saga_progress (user_id, stage_id) VALUES (${f.S1.id}, ${stageId['tay-ket']})`)).rejects.toThrow();
    } finally { await client.end(); }
  });

  it('Chiến dịch 2D Top-Down 12 chương: lưu tiến trình, mở 12 trang Sổ Tay Sử Việt, thăng quân hàm lên Thượng Quốc Công và chống thưởng trùng', async () => {
    const init = await api('GET', '/api/saga/topdown');
    expect(init.status).toBe(200);
    expect(init.body).toMatchObject({ cleared: [], handbook: [], rank: { level: 0, name: 'Tiểu tốt Đông A', cleared: 0, total: 12 } });

    // Hoàn thành chương 1 lần đầu (+25 KN) và chơi lại không nhận thêm KN chương
    const c1 = await api('POST', '/api/saga/topdown/complete', { chapter: 1, stars: 2, score: 1200, tactic_ok: true });
    expect(c1.status).toBe(200);
    expect(c1.body).toMatchObject({ first_chapter: true, chapter_xp: 25 });
    expect(c1.body.progress).toMatchObject({ cleared: [1], handbook: [1], stars: { '1': 2 }, scores: { '1': 1200 }, rank: { level: 1, name: 'Đội trưởng Thánh Dực' } });

    const c1Again = await api('POST', '/api/saga/topdown/complete', { chapter: 1, stars: 3, score: 1500, tactic_ok: true });
    expect(c1Again.status).toBe(200);
    expect(c1Again.body).toMatchObject({ first_chapter: false, chapter_xp: 0 });
    expect(c1Again.body.progress.stars['1']).toBe(3);
    expect(c1Again.body.progress.scores['1']).toBe(1500);

    // Chơi hết từ Chương 2 tới Chương 12 → đủ 12 trang Sổ Tay Sử Việt & quân hàm Đại vương Thượng Quốc Công
    let last: any = null;
    for (let ch = 2; ch <= 12; ch++) {
      last = await api('POST', '/api/saga/topdown/complete', { chapter: ch, stars: 3, score: 1000 + ch * 100, tactic_ok: true });
      expect(last.status).toBe(200);
    }
    expect(last.body.progress.cleared).toHaveLength(12);
    expect(last.body.progress.handbook).toHaveLength(12);
    expect(last.body.progress.rank).toMatchObject({ level: 7, name: 'Đại vương Thượng Quốc Công', next_name: null, cleared: 12, total: 12 });

    // Kiểm tra chỉ học sinh gọi được (giáo viên bị 403)
    expect((await call(s.base, 'GET', '/api/saga/topdown', undefined, f.T1.token)).status).toBe(403);
  });

  it('5 Sách lược hỗ trợ học tập mới: mua bằng vàng vào Kho đồ, kích hoạt x2 KN 15 phút, dùng Khiên Cơ Hội Thứ Hai & Cuộn Sử Gợi Mở trong luyện tập', async () => {
    const b0 = (await api('GET', '/api/saga/boosters')).body;
    expect(b0.items.map((x: any) => x.code)).toEqual([
      'luot-thu-lai', 'dong-bang-gio', 'nhan-doi-kn', 'cuon-su-goi-mo', 'bao-ve-chuoi-cau',
    ]);
    await sql(s.url, 'UPDATE hk_players SET gold = gold + 300 WHERE user_id = $1', [f.S1.id]);

    const buyShield = await api('POST', '/api/saga/boosters/buy', { code: 'luot-thu-lai' });
    expect(buyShield.status).toBe(200);
    expect(buyShield.body.boosters.items.find((x: any) => x.code === 'luot-thu-lai').qty).toBe(1);

    const buyCue = await api('POST', '/api/saga/boosters/buy', { code: 'cuon-su-goi-mo' });
    expect(buyCue.status).toBe(200);
    expect(buyCue.body.boosters.items.find((x: any) => x.code === 'cuon-su-goi-mo').qty).toBe(1);

    const buyXp = await api('POST', '/api/saga/boosters/buy', { code: 'nhan-doi-kn' });
    expect(buyXp.status).toBe(200);
    expect(buyXp.body.boosters.items.find((x: any) => x.code === 'nhan-doi-kn').qty).toBe(1);

    // Kích hoạt x2 KN 15 phút
    const actXp = await api('POST', '/api/saga/boosters/activate', { code: 'nhan-doi-kn' });
    expect(actXp.status).toBe(200);
    expect(actXp.body.xp_boost_left_s).toBeGreaterThan(800);
    expect(actXp.body.items.find((x: any) => x.code === 'nhan-doi-kn').qty).toBe(0);

    // Dùng trực tiếp Cuộn Sử Gợi Mở & Khiên Cơ Hội Thứ Hai trong phiên luyện tập thật
    // Hội đồng chỉ nhận trợ giúp ở câu đang hiển thị: trả lời đúng các câu trước cho tới câu Trắc nghiệm đầu tiên trong kho
    let sess = (await api('POST', `/api/saga/stages/${stageId['binh-le-nguyen']}/practice`, { restart: true })).body;
    while (sess.items[sess.index].kind !== 'quiz' || sess.items[sess.index].id < 0) {
      const cur = sess.items[sess.index];
      const r = await act(sess.session_id, sess.seq, { type: 'answer', item_id: cur.id, answer: await councilAnswer(sess.session_id, cur, true) });
      expect(r.status).toBe(200);
      sess = r.body.view;
    }
    const quizItem = sess.items[sess.index];
    expect(quizItem).toBeDefined();

    const cueRes = await api('POST', `/api/saga/sessions/${sess.session_id}/actions`, {
      action_id: 'boost_cue_01', seq: sess.seq, action: { type: 'booster', item_id: quizItem.id, booster: 'cuon-su-goi-mo' },
    });
    expect(cueRes.status).toBe(200);
    expect(cueRes.body.outcome.cue.hint_text.length).toBeGreaterThan(10);

    const shieldRes = await api('POST', `/api/saga/sessions/${sess.session_id}/actions`, {
      action_id: 'boost_shield_01', seq: cueRes.body.seq, action: { type: 'booster', item_id: quizItem.id, booster: 'luot-thu-lai' },
    });
    expect(shieldRes.status).toBe(200);
    const dbItem = (await sql<{ data: { correct: string; options: Array<{ id: string }> } }>(s.url, 'SELECT data FROM hk_saga_items WHERE id = $1', [quizItem.id]))[0].data;
    const wrongOpt = dbItem.options.find((o) => o.id !== dbItem.correct)!.id;
    const savedAttempt = await api('POST', `/api/saga/sessions/${sess.session_id}/actions`, {
      action_id: 'boost_try_wrong_01', seq: shieldRes.body.seq, action: { type: 'answer', item_id: quizItem.id, answer: { choice: wrongOpt } },
    });
    expect(savedAttempt.status).toBe(200);
    expect(savedAttempt.body.outcome.done).toBe(false);
    expect(savedAttempt.body.outcome.detail.shield_saved).toBe(true);
    expect(savedAttempt.body.outcome.detail.eliminated).toContain(wrongOpt);

    const rightAttempt = await api('POST', `/api/saga/sessions/${sess.session_id}/actions`, {
      action_id: 'boost_try_right_01', seq: savedAttempt.body.seq, action: { type: 'answer', item_id: quizItem.id, answer: { choice: dbItem.correct } },
    });
    expect(rightAttempt.status).toBe(200);
    expect(rightAttempt.body.outcome.done).toBe(true);
    expect(rightAttempt.body.outcome.correct).toBe(true);
  });

  it('Rương Năng Lượng Rồng Sử Nhi chuỗi 7 ngày: nạp từ 0/7 đến 7/7, chỉ mở được khi đủ 7 ngày, thưởng nguyên tử và sang chu kỳ tiếp theo ở ngày 8', async () => {
    await sql(s.url, 'UPDATE hk_players SET streak_current = 1, streak_longest = GREATEST(streak_longest, 1) WHERE user_id = $1', [f.S2.id]);
    const h1 = (await api('GET', '/api/saga/home', undefined, f.S2.token)).body;
    expect(h1.streak_chest).toMatchObject({ key: 'streak1', cycle: 1, days: 1, target: 7, ready: false, opened: false, total_opened: 0 });
    expect((await api('POST', '/api/saga/chests/streak1/open', {}, f.S2.token)).status).toBe(409);

    await sql(s.url, 'UPDATE hk_players SET streak_current = 7, streak_longest = GREATEST(streak_longest, 7) WHERE user_id = $1', [f.S2.id]);
    const h7 = (await api('GET', '/api/saga/home', undefined, f.S2.token)).body;
    expect(h7.streak_chest).toMatchObject({ key: 'streak1', cycle: 1, days: 7, target: 7, percent: 100, ready: true, opened: false });

    const goldBefore = Number((await sql<{ gold: number }>(s.url, 'SELECT gold FROM hk_players WHERE user_id = $1', [f.S2.id]))[0].gold);
    const opened = await api('POST', '/api/saga/chests/streak1/open', {}, f.S2.token);
    expect(opened.status).toBe(200);
    expect(opened.body).toMatchObject({ key: 'streak1', kind: 'streak', first: true });
    expect(opened.body.gold).toBeGreaterThanOrEqual(20);
    const goldAfter = Number((await sql<{ gold: number }>(s.url, 'SELECT gold FROM hk_players WHERE user_id = $1', [f.S2.id]))[0].gold);
    // mở rương còn cộng KN có thể kích hoạt thưởng đạt mục tiêu ngày / lên cấp / nhiệm vụ tùy ngày chạy; kiểm tra sổ cái rương khớp tuyệt đối
    expect(goldAfter).toBeGreaterThanOrEqual(goldBefore + opened.body.gold);
    const chestGold = Number((await sql<{ delta: number }>(s.url, "SELECT delta FROM hk_gold_ledger WHERE user_id = $1 AND ref_key = 'hq:chest:streak1'", [f.S2.id]))[0]?.delta ?? 0);
    expect(chestGold).toBe(opened.body.gold);

    const dup = await api('POST', '/api/saga/chests/streak1/open', {}, f.S2.token);
    expect(dup.status).toBe(200);
    expect(dup.body).toMatchObject({ first: false, gold: 0, xp: 0, freeze: 0 });
    const h7Done = (await api('GET', '/api/saga/home', undefined, f.S2.token)).body;
    expect(h7Done.streak_chest).toMatchObject({ key: 'streak1', days: 7, target: 7, ready: false, opened: true, total_opened: 1 });
    expect((await api('GET', '/api/saga/cosmetics', undefined, f.S2.token)).body.opened).toBe(0);

    await sql(s.url, 'UPDATE hk_players SET streak_current = 8, streak_longest = GREATEST(streak_longest, 8) WHERE user_id = $1', [f.S2.id]);
    const h8 = (await api('GET', '/api/saga/home', undefined, f.S2.token)).body;
    expect(h8.streak_chest).toMatchObject({ key: 'streak2', cycle: 2, days: 1, target: 7, ready: false, opened: false, total_opened: 1 });
  });

  it('kho vũ khí Đông A (8 vũ khí từ migration 086, trước là 083 của nhánh): mua và trang bị Trường thương Đông A đồng bộ ngay qua /api/saga/home', async () => {
    const shopRes = await api('GET', '/api/game/shop', undefined, f.S1.token);
    expect(shopRes.status).toBe(200);
    const weapons = shopRes.body.items.filter((i: any) => i.kind === 'weapon');
    expect(weapons.map((w: any) => w.code)).toEqual(
      expect.arrayContaining(['gay-tre', 'kiem-sat', 'cung-no', 'truong-thuong', 'dai-dao', 'song-chuy', 'hoa-tien', 'long-tuyen-kiem']),
    );
    await sql(s.url, 'UPDATE hk_players SET gold = gold + 500 WHERE user_id = $1', [f.S1.id]);
    const spear = weapons.find((w: any) => w.code === 'truong-thuong');
    expect(spear).toBeDefined();
    expect((await api('POST', `/api/game/shop/${spear.id}/buy`, {}, f.S1.token)).status).toBe(200);
    expect((await api('PUT', '/api/game/appearance', { weapon_id: spear.id }, f.S1.token)).status).toBe(200);
    const home = (await api('GET', '/api/saga/home', undefined, f.S1.token)).body;
    expect(home.equipment?.weapon?.code).toBe('truong-thuong');
  });

  it('bộ 60 tài nguyên mở rộng (migration 087 + 088): 6 bảo vật, 2 trang phục đổi sang mua vàng, 3 huy hiệu mới và mua nhân vật / khung / cờ / danh hiệu', async () => {
    // 1. 6 bảo vật Cửa hàng Đông A (087) + 2 trang phục đổi sang mua bằng vàng (088: giap-da 120v, chien-bao-vang 380v)
    const shopRes = await api('GET', '/api/game/shop', undefined, f.S1.token);
    expect(shopRes.status).toBe(200);
    const outfits = shopRes.body.items.filter((i: any) => i.kind === 'outfit');
    expect(outfits.find((o: any) => o.code === 'giap-da')).toMatchObject({ price: 120, min_level: 1 });
    expect(outfits.find((o: any) => o.code === 'chien-bao-vang')).toMatchObject({ price: 380, min_level: 1 });
    const banners = shopRes.body.items.filter((i: any) => i.kind === 'banner');
    expect(banners.map((b: any) => b.code)).toEqual(
      expect.arrayContaining(['co-dong-a', 'ban-do-song', 'but-long-va-nghien-muc', 'den-dau-hoc-dem', 'the-tre-on-tap', 'trong-lenh', 'tui-luong-hanh-quan']),
    );
    await sql(s.url, 'UPDATE hk_players SET gold = gold + 1500 WHERE user_id = $1', [f.S1.id]);
    const mapItem = banners.find((b: any) => b.code === 'ban-do-song');
    expect(mapItem).toBeDefined();
    expect((await api('POST', `/api/game/shop/${mapItem.id}/buy`, {}, f.S1.token)).status).toBe(200);
    expect((await api('PUT', '/api/game/appearance', { banner_id: mapItem.id }, f.S1.token)).status).toBe(200);
    expect((await api('GET', '/api/saga/home', undefined, f.S1.token)).body.equipment?.banner?.code).toBe('ban-do-song');

    // 2. 3 huy hiệu thành tựu mới (migration 087) có trong /api/game/badges
    const badgesRes = await api('GET', '/api/game/badges', undefined, f.S1.token);
    expect(badgesRes.status).toBe(200);
    expect(badgesRes.body.map((b: any) => b.code)).toEqual(
      expect.arrayContaining(['thong-thao-dia-danh', 'xau-chuoi-su-kien', 'tinh-thong-ba-cuoc-khang-chien']),
    );

    // 3. Mua nhân vật mới, khung, cờ hiệu và dải danh hiệu mới bằng vàng qua /api/saga/cosmetics/buy
    expect((await api('POST', '/api/saga/cosmetics/buy', { kind: 'avatar', code: 'su-gia-thang-long' }, f.S1.token)).status).toBe(200);
    expect((await api('POST', '/api/saga/cosmetics/buy', { kind: 'frame', code: 'trong-hoi-dien-hong' }, f.S1.token)).status).toBe(200);
    expect((await api('POST', '/api/saga/cosmetics/buy', { kind: 'flag', code: 'trong-dien-hong' }, f.S1.token)).status).toBe(200);
    expect((await api('POST', '/api/saga/cosmetics/buy', { kind: 'title', code: 'tieng-trong-dien-hong' }, f.S1.token)).status).toBe(200);
    const lookAfter = (await api('GET', '/api/saga/home', undefined, f.S1.token)).body.look;
    expect(lookAfter).toMatchObject({
      avatar: 'su-gia-thang-long',
      frame: { code: 'trong-hoi-dien-hong' },
      flag: { code: 'trong-dien-hong' },
      title: { code: 'tieng-trong-dien-hong' },
    });

    // 4. Migration 089: nhiệm vụ hằng ngày tăng lên 6 nhiệm vụ & nhiệm vụ tuần tăng lên 5 nhiệm vụ
    const questsRes = await api('GET', '/api/game/quests', undefined, f.S1.token);
    expect(questsRes.status).toBe(200);
    expect(questsRes.body.daily).toHaveLength(6);
    expect(questsRes.body.weekly).toHaveLength(5);
  });
});
