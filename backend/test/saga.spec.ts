/**
 * Hành trình Đông A qua API thật trên PostgreSQL tạm (migration 065–066): bản đồ, mở khóa chặng, nghe kể chuyện (câu hỏi trong video) – học thẻ và quiz tổng –
 * xếp diễn biến (09/12/2026, migration 107) – trận đánh, hoàn thành chặng
 * và phần thưởng, chống gửi lặp, thứ tự lệnh, quyền sở hữu phiên, thách đấu, bộ sưu tập. Chỉ học sinh dùng được /api/saga: mục Hành trình Đông A của quản trị tổng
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

/**
 * Bước 1 (xem chuyện, câu cá) rồi mở quiz tổng của bước 2: từ 12/12/2026 vào quiz tổng lần đầu là xong phần học thẻ (trò đóng ấn thẻ gỡ hẳn 14/12/2026).
 * Lượt quiz vừa mở để dang dở; `practice()` gọi sau đó làm tiếp đúng lượt này.
 */
async function learn(code: string, token: string): Promise<void> {
  await watchStory(code, token);
  await fishAll(code, token);
  expect((await api('GET', `/api/saga/stages/${stageId[code]}/lesson`, undefined, token)).body.done).toBe(false);
  expect((await api('POST', `/api/saga/stages/${stageId[code]}/practice`, {}, token)).status).toBe(200);
  expect((await api('GET', `/api/saga/stages/${stageId[code]}/lesson`, undefined, token)).body.done).toBe(true);
}
/** Bước 1 · Nghe kể chuyện (09/12/2026): trả lời các câu hỏi trong video (đáp án đọc trong cơ sở dữ liệu), xếp diễn biến ở cuối video (12/12/2026) rồi báo đã xem xong */
async function watchStory(code: string, token: string, mode: 'video' | 'read' = 'video'): Promise<any> {
  const c0 = await content(code);
  for (const c of c0.checks ?? []) expect((await api('POST', `/api/saga/stages/${stageId[code]}/story/check`, { check: c.id, choice: c.correct }, token)).status).toBe(200);
  if ((c0.timeline ?? []).length) expect((await arrange(code, token)).finished).toBeTruthy();
  const done = await api('POST', `/api/saga/stages/${stageId[code]}/story/done`, { mode }, token);
  expect(done.status).toBe(200);
  return done.body;
}
/** Mọi món câu được ở bước 1 (01/01/2027): các món trợ giúp của quiz tổng, cả Gợi ý 50/50 của Cửa hàng và ba quyền hỏi ý kiến */
const FISH_CODES = ['goi-y-50-50', 'cuon-su-goi-mo', 'nghe-lai-rong-con', 'ngoc-boi-loai-tru', 'moc-neo-su-lieu', 'dong-bang-gio', 'nhan-doi-kn',
  'hoi-y-kien-quan-si', 'hoi-rong-con', 'hoi-nha-thong-thai'];
/** Số món trợ giúp trong Kho đồ của học sinh (Gợi ý 50/50 đếm trong hk_inventory) */
async function kho(token?: string): Promise<Record<string, number>> {
  const b = (await api('GET', '/api/saga/boosters', undefined, token)).body;
  return { ...Object.fromEntries(b.items.map((x: any) => [x.code, x.qty])), 'goi-y-50-50': b.hints_50_50 };
}
/** Bước 1 · Nghe kể chuyện: câu cá đủ 3 lượt (30/11/2026) */
async function fishAll(code: string, token: string): Promise<any> {
  let res: any = null;
  for (let i = 0; i < 3; i += 1) {
    res = await api('POST', `/api/saga/stages/${stageId[code]}/fish`, { fresh: i === 0 }, token);
    expect(res.status).toBe(200);
  }
  return res.body;
}
/** Câu trả lời đúng / sai của câu đang hiển thị (câu tự sinh từ thẻ kiến thức đọc đáp án trong trạng thái phiên) */
async function councilAnswer(sessionId: number, item: any, right: boolean): Promise<unknown> {
  if (item.id > 0) return answerOf(item.id, right);
  const slot = (await sessionState(sessionId)).slots.find((x: any) => x.item_id === item.id);
  return { choice: right ? slot.gen.correct : '__sai__' };
}
/** Trả lời câu hỏi của chặng hoặc của ván thách đấu: báo đọc đề xong, trả lời; `wrong` câu đầu cố ý sai, cho tới khi xong lượt */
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
/** Bài quiz tổng (09/12/2026): trả lời lần lượt từng câu; lật thẻ ghép cặp gửi từng cặp (mã thẻ đọc trong trạng thái phiên); `wrong` câu đầu cố ý sai */
async function playQuiz(view: any, token: string, wrong = 0): Promise<any> {
  let v = view;
  let seq: number = view.seq;
  let res: any = null;
  let missed = 0;
  for (let guard = 0; guard < 80; guard += 1) {
    const cur = v.items[v.index];
    if (!cur) break;
    const right = missed >= wrong;
    if (!right) missed += 1;
    if (cur.kind === 'pairs') {
      const slot = (await sessionState(v.session_id)).slots.find((x: any) => x.item_id === cur.id);
      const byPair: Record<string, string[]> = {};
      for (const [tok, pid] of Object.entries(slot.tokens as Record<string, string>)) (byPair[pid] ??= []).push(tok);
      const pairs = Object.values(byPair).map((t) => [t.find((x) => x.startsWith('l'))!, t.find((x) => x.startsWith('r'))!]);
      // sai: ghép nhầm 6 lần (quá 5 lần là 0 điểm) rồi mới ghép đúng
      const moves = [...(right ? [] : Array.from({ length: 6 }, () => [pairs[0][0], pairs[1][1]])), ...pairs];
      for (const [l, r] of moves) {
        res = await act(v.session_id, seq, { type: 'answer', item_id: cur.id, answer: { left: l, right: r } }, token);
        expect(res.status).toBe(200);
        seq = res.body.seq;
      }
      expect([cur.prompt, res.body.outcome.done, res.body.outcome.correct]).toEqual([cur.prompt, true, right]);
    } else {
      res = await act(v.session_id, seq, { type: 'answer', item_id: cur.id, answer: await councilAnswer(v.session_id, cur, right) }, token);
      expect([cur.prompt, res.status, res.body.outcome.correct]).toEqual([cur.prompt, 200, right]);
      seq = res.body.seq;
    }
    expect(typeof res.body.outcome.explanation).toBe('string');
    v = res.body.view;
    if (res.body.finished) break;
  }
  // 12/12/2026: trả lời hết câu thì bài chưa tự nộp (phiên vẫn mở) – em xem trang Tóm tắt bài làm rồi bấm "Nộp bài và kết thúc"
  expect(res.body.finished).toBeNull();
  expect([res.body.view.index, res.body.view.items.every((i: any) => i.done)]).toEqual([res.body.view.items.length, true]);
  res = await act(v.session_id, seq, { type: 'submit' }, token);
  expect([res.status, res.body.outcome]).toEqual([200, { submitted: true }]);
  return res.body;
}
async function practice(code: string, token: string, wrong = 0): Promise<any> {
  const start = await api('POST', `/api/saga/stages/${stageId[code]}/practice`, {}, token);
  expect(start.status).toBe(200);
  return playQuiz(start.body, token, wrong);
}
/** Xếp diễn biến (09/12/2026; từ 12/12/2026 ở cuối video của bước 1): đặt các sự kiện theo thứ tự đúng (đọc trong trạng thái phiên); `swap` = lần đầu cố ý đổi chỗ hai sự kiện đầu */
async function arrange(code: string, token: string, swap = false): Promise<any> {
  const start = await api('POST', `/api/saga/stages/${stageId[code]}/timeline`, {}, token);
  expect(start.status).toBe(200);
  let v = start.body;
  const order: string[] = (await sessionState(v.session_id)).order;
  if (swap) {
    const first = await act(v.session_id, v.seq, { type: 'check', placement: [order[1], order[0], ...order.slice(2)] }, token);
    expect(first.status).toBe(200);
    v = first.body.view;
  }
  const res = await act(v.session_id, v.seq, { type: 'check', placement: order }, token);
  expect(res.status).toBe(200);
  return res.body;
}

(hasPostgres() ? describe : describe.skip)('Hành trình Đông A (API)', () => {
  beforeAll(async () => {
    s = await startApp('saga_spec');
    const root = (await call(s.base, 'POST', '/api/auth/login', { username: 'admin', password: 'admin@123', portal: 'root_admin' })).body.token;
    f = await bootstrap(s, root);
    clock = s.moduleRef.get((await import('../src/game/clock')).GameClock);
    stageId = Object.fromEntries((await sql<{ code: string; id: number }>(s.url, 'SELECT code, id FROM hk_saga_stages')).map((r) => [r.code, r.id]));
    for (const r of await sql<{ id: number; kind: string; data: any }>(s.url, 'SELECT id, kind, data FROM hk_saga_items')) keys.set(r.id, r);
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
    // 09/12/2026: quiz tổng 15 phút = 6 câu của chặng + 4 câu điền của thẻ; đúng từ 6 câu là qua; Xếp diễn biến 6 sự kiện
    // 12/12/2026 lần 3 (Moodle): tối đa 3 lượt, lấy điểm cao nhất
    expect(detail.body.quiz).toEqual({ total: 10, pass: 6, limit_s: 900, attempts: [], active: null, allowed: 3, grading: 'highest', used: 0 });
    // 12/12/2026: trọng tâm của chặng = các thẻ kiến thức theo loại (chỉ tên thẻ, không lộ nội dung)
    expect(detail.body.focus).toHaveLength(4);
    for (const x of detail.body.focus) expect(Object.keys(x).sort()).toEqual(['id', 'kind', 'kind_label', 'objective', 'title']);
    expect(detail.body.timeline).toEqual({ events: 6, best: 0, tries: 0, passed: false });
    expect(detail.body.quan_lenh.checks).toHaveLength(4);
    expect(detail.body.quan_lenh.watch).toMatchObject({ done: false, total: 4, answered: 0, right: 0, answers: {} });
    for (const secret of ['correct', 'explain', 'feedback', 'cards', 'explore_script', 'steps_script', 'when']) expect([secret, keysOf(detail.body).has(secret)]).toEqual([secret, false]);
  });

  it('chặng khóa không mở được bằng cách gọi thẳng API; trong một chặng phải đi đúng thứ tự xem chuyện (câu hỏi, xếp diễn biến) → câu cá → học thẻ → quiz tổng → vào trận đánh', async () => {
    const locked = stageId['vuon-khong-nha-trong'];
    expect((await api('GET', `/api/saga/stages/${locked}/lesson`)).status).toBe(409);
    for (const kind of ['practice', 'timeline', 'battle']) expect([kind, (await api('POST', `/api/saga/stages/${locked}/${kind}`, {})).status]).toEqual([kind, 409]);
    expect((await api('POST', `/api/saga/stages/${locked}/story/check`, { check: 'v1', choice: 'a' })).status).toBe(409);
    expect((await api('POST', `/api/saga/stages/${locked}/story/done`, { mode: 'video' })).status).toBe(409);
    expect((await api('GET', `/api/saga/stages/${locked}/summary`)).status).toBe(409);
    const open = stageId['binh-le-nguyen'];
    // 12/12/2026: bước 2 chỉ còn quiz tổng – mở khi xong bước 1 (nghe kể chuyện, câu đủ 3 gợi ý)
    expect((await api('POST', `/api/saga/stages/${open}/practice`, {})).body.detail).toMatch(/bước 1/);
    expect((await api('POST', `/api/saga/stages/${open}/battle`, {})).body.detail).toMatch(/quiz tổng/);
    expect((await api('GET', `/api/saga/stages/999999`)).status).toBe(404);
  });

  it('Xếp diễn biến (cuối video của bước 1 từ 12/12/2026): làm được ngay khi chặng mở; kéo 6 sự kiện vào dòng thời gian, ô đúng được khóa và hiện mốc thời gian, đặt sai là một lỗi; xong thì có sao và thưởng một lần', async () => {
    const id = stageId['binh-le-nguyen'];
    const start = await api('POST', `/api/saga/stages/${id}/timeline`, {});
    expect(start.body).toMatchObject({ kind: 'timeline', mode: 'timeline', total: 6, mistakes: 0, checks: 0, resumed: false });
    expect(start.body.locked).toEqual([null, null, null, null, null, null]);
    for (const secret of ['when', 'order', 'deck']) expect([secret, keysOf(start.body).has(secret)]).toEqual([secret, false]);
    const order: string[] = (await sessionState(start.body.session_id)).order;
    const ev = (await content('binh-le-nguyen')).timeline as Array<{ id: string; text: string; when: string | null }>;
    expect(order).toEqual(ev.map((e) => e.id));
    expect(start.body.items.map((e: any) => e.id)).not.toEqual(order); // đã xáo
    expect(start.body.items.map((e: any) => e.text).sort()).toEqual(ev.map((e) => e.text).sort());
    expect((await api('POST', `/api/saga/stages/${id}/timeline`, {})).body).toMatchObject({ session_id: start.body.session_id, resumed: true });
    // lệnh sai dạng: thiếu ô, trùng sự kiện, sự kiện lạ, sai loại lệnh
    const bad = async (action: Record<string, unknown>) => (await act(start.body.session_id, start.body.seq, action)).status;
    expect(await bad({ type: 'check', placement: order.slice(0, 5) })).toBe(400);
    expect(await bad({ type: 'check', placement: [order[0], order[0], ...order.slice(2)] })).toBe(400);
    expect(await bad({ type: 'check', placement: ['x', ...order.slice(1)] })).toBe(400);
    expect(await bad({ type: 'answer' })).toBe(400);
    // đổi chỗ hai sự kiện đầu: 4 ô đúng được khóa và hiện mốc thời gian, 2 ô sai là 2 lỗi
    const one = await act(start.body.session_id, start.body.seq, { type: 'check', placement: [order[1], order[0], ...order.slice(2)] });
    expect(one.body.outcome).toMatchObject({ right: [2, 3, 4, 5], wrong: [0, 1], mistakes: 2 });
    expect(one.body.outcome.placed[0]).toEqual({ slot: 2, id: order[2], when: ev[2].when });
    expect(one.body.view.locked.map((x: any) => x?.id ?? null)).toEqual([null, null, ...order.slice(2)]);
    expect(one.body.finished).toBeNull();
    // ô đã khóa không cần gửi lại
    const two = await act(start.body.session_id, one.body.seq, { type: 'check', placement: [order[0], order[1], null, null, null, null] });
    expect(two.body.finished).toMatchObject({ mode: 'timeline', stars: 2, mistakes: 2, checks: 2, total: 6, accuracy: 75, first: true, xp: 20 });
    expect(two.body.completion).toBeNull(); // chưa học thẻ, chưa làm quiz tổng
    // Xếp diễn biến không còn là một bước riêng: bước tiếp theo vẫn là nghe kể chuyện / câu cá, trận đánh còn khóa
    expect((await api('GET', `/api/saga/stages/${id}`)).body.steps).toMatchObject({ timeline: 'done', order: 'ready', battle: 'locked', summary: 'locked', next: 'order' });
    // chơi lại không sai lần nào: 3 sao, không thưởng thêm
    const again = await arrange('binh-le-nguyen', f.S1.token);
    expect(again.finished).toMatchObject({ stars: 3, mistakes: 0, accuracy: 100, first: false, xp: 0 });
    expect(await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, `hq:timeline:${id}`])).toBe(1);
    expect((await api('GET', `/api/saga/stages/${id}`)).body.timeline).toEqual({ events: 6, best: 100, tries: 2, passed: true });
  });

  it('Nghe kể chuyện: Rồng Con kể nguồn gốc (13 chặng có câu chuyện đầy đủ, chặng chưa có thì dùng tóm tắt); câu hỏi trong video, xem xong có sao; câu cá 3 lượt, mỗi lượt một gợi ý khác nhau; chưa câu đủ thì chưa học thẻ', async () => {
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
    // 107: 4 câu hỏi trong video, hiện sau trang 2, 5, 7, 8; không gửi đáp án và lời giải thích
    expect(d0.quan_lenh.checks.map((c: any) => [c.id, c.page, c.options.length])).toEqual([['v1', 2, 3], ['v2', 5, 3], ['v3', 7, 3], ['v4', 8, 3]]);
    expect(Object.keys(d0.quan_lenh.checks[0]).sort()).toEqual(['id', 'options', 'page', 'prompt']);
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
    // 09/12/2026: chưa xem xong câu chuyện (trả lời đủ câu hỏi trong video) thì chưa câu cá
    const story = (await content('binh-le-nguyen')).checks as Array<{ id: string; correct: string; explain: string; options: Array<{ id: string }> }>;
    const check = (body: unknown) => api('POST', `/api/saga/stages/${id}/story/check`, body);
    const fish0 = await api('POST', `/api/saga/stages/${id}/fish`, { fresh: true });
    expect([fish0.status, fish0.body.detail]).toEqual([409, expect.stringMatching(/xem hết video/)]);
    expect((await api('POST', `/api/saga/stages/${id}/story/done`, { mode: 'video' })).body.detail).toMatch(/còn 4 câu hỏi/);
    expect((await check({ check: 'v9', choice: 'a' })).status).toBe(404);
    expect((await check({ check: 'v1', choice: 'z' })).status).toBe(400);
    expect((await check({ check: 'v1' })).status).toBe(422);
    const wrongChoice = story[0].options.find((o) => o.id !== story[0].correct)!.id;
    const first = await check({ check: 'v1', choice: wrongChoice });
    // 12/12/2026: chọn sai thì chưa lộ đáp án – trả về trang chứa câu trả lời để video tua lại, em nghe lại rồi chọn lại
    expect(first.body).toMatchObject({ check: 'v1', chosen: wrongChoice, correct: false, first: true, first_try: false, tries: 1, wrong: [wrongChoice], page: (await content('binh-le-nguyen')).checks![0].page, right: 0, answered: 0, total: 4 });
    for (const secret of ['correct_id', 'explain']) expect([secret, secret in first.body]).toEqual([secret, false]);
    // câu của trang có đáp án (video tua về câu này, bản đọc tô vàng): nằm trong trang của câu hỏi, có tên người được nhường ngôi
    const blnContent = await content('binh-le-nguyen');
    const pageText: string = blnContent.story.pages[blnContent.checks[0].page - 1].text;
    expect([typeof first.body.line, pageText.includes(first.body.line), first.body.line]).toEqual(['string', true, expect.stringMatching(/Lý Chiêu Hoàng/)]);
    expect((await api('GET', `/api/saga/stages/${id}`)).body.quan_lenh.watch.answers.v1).toEqual({ chosen: wrongChoice, ok: false, first: false, tries: 1, wrong: [wrongChoice] });
    const retry = await check({ check: 'v1', choice: story[0].correct });
    expect(retry.body).toMatchObject({ chosen: story[0].correct, correct: true, first: false, first_try: false, tries: 2, correct_id: story[0].correct, explain: story[0].explain, answered: 1, right: 0 });
    // 13/12/2026 (người dùng: "dù mới học hay học lại thì cũng có sự tương tác trả lời quiz"): câu đã đúng vẫn được hỏi lại khi xem lại –
    // máy chủ chấm lại (sai thì chưa lộ đáp án) nhưng không đổi kết quả lần đầu
    const again = await check({ check: 'v1', choice: wrongChoice });
    expect(again.body).toMatchObject({ chosen: wrongChoice, correct: false, replay: true, answered: 1, right: 0 });
    for (const secret of ['correct_id', 'explain']) expect([secret, secret in again.body]).toEqual([secret, false]);
    expect((await check({ check: 'v1', choice: story[0].correct })).body).toMatchObject({ chosen: story[0].correct, correct: true, replay: true, correct_id: story[0].correct, answered: 1, right: 0 });
    for (const c of story.slice(1)) expect((await check({ check: c.id, choice: c.correct })).body).toMatchObject({ correct: true, first: true, first_try: true, tries: 1 });
    // học sinh khác trả lời đúng hết nhưng chưa xếp diễn biến ở cuối video: chưa được báo xem xong
    for (const c of story) expect((await api('POST', `/api/saga/stages/${id}/story/check`, { check: c.id, choice: c.correct }, f.S3.token)).status).toBe(200);
    const early3 = await api('POST', `/api/saga/stages/${id}/story/done`, { mode: 'video' }, f.S3.token);
    expect([early3.status, early3.body.detail]).toEqual([409, expect.stringMatching(/xếp xong diễn biến/)]);
    const watched = await api('POST', `/api/saga/stages/${id}/story/done`, { mode: 'read' });
    expect(watched.body).toMatchObject({ done: true, mode: 'read', total: 4, answered: 4, right: 3, first: true, xp: 5 });
    expect((await api('POST', `/api/saga/stages/${id}/story/done`, { mode: 'video' })).body).toMatchObject({ done: true, mode: 'read', first: false, xp: 0 });
    expect((await api('POST', `/api/saga/stages/${id}/story/done`, { mode: 'nghe' })).status).toBe(422);
    expect(await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, `hq:story:${id}`])).toBe(1);
    expect((await api('GET', `/api/saga/stages/${id}`)).body.quan_lenh.watch).toMatchObject({ done: true, mode: 'read', right: 3, tries: 5, answers: { v1: { chosen: story[0].correct, ok: true, first: false, tries: 2, wrong: [wrongChoice], correct_id: story[0].correct } } });
    // chưa câu cá thì chưa sang bước 2 (quiz tổng)
    const early = await api('POST', `/api/saga/stages/${id}/practice`, {});
    expect([early.status, early.body.detail]).toEqual([409, expect.stringMatching(/nghe kể chuyện/)]);
    expect((await api('POST', `/api/saga/stages/${stageId['vuon-khong-nha-trong']}/fish`, {})).status).toBe(409); // chặng khóa không câu được
    const seen = new Set<string>();
    const before = await kho();
    for (let i = 1; i <= 3; i += 1) {
      const r = await api('POST', `/api/saga/stages/${id}/fish`, { fresh: i === 1 });
      expect(r.body).toMatchObject({ cast: i, total: 3, done: i === 3, bag: {} });
      // 01/01/2027 (người dùng: "Toàn bộ nào hỗ trợ quiz á thì cho rồng con câu cá với những đồ vật ngẫu nhiên"): câu được mọi món trợ giúp của quiz tổng
      expect(FISH_CODES).toContain(r.body.item.code);
      expect(seen.has(r.body.item.code)).toBe(false); // ba món khác nhau
      seen.add(r.body.item.code);
      // "những đồ dùng đó vẫn có trong kho đồ nha là số bao nhiêu": món câu được vào thẳng Kho đồ, trả về số em đang có
      expect([r.body.item.code, r.body.qty]).toEqual([r.body.item.code, before[r.body.item.code] + 1]);
    }
    expect((await api('POST', `/api/saga/stages/${id}/fish`, {})).status).toBe(409); // lượt thứ tư
    const after = await kho();
    for (const code of FISH_CODES) expect([code, after[code]]).toEqual([code, before[code] + (seen.has(code) ? 1 : 0)]); // còn trong Kho đồ, lần sau dùng được
    const d1 = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(d1.steps).toMatchObject({ order: 'done', lesson: 'ready', next: 'lesson' });
    expect(d1.quan_lenh).toMatchObject({ done: true });
    expect(d1.quan_lenh.casts.map((x: any) => x.code).sort()).toEqual([...seen].sort());
    // món câu được vào thẳng Kho đồ nên mỗi chặng chỉ câu một lượt (3 món) mỗi ngày: câu lượt mới trong ngày bị chặn, không thêm món nào
    expect(d1.quan_lenh.again).toBe(false);
    const sameDay = await api('POST', `/api/saga/stages/${id}/fish`, { fresh: true });
    expect([sameDay.status, sameDay.body.detail]).toEqual([409, 'Hôm nay em đã câu đủ 3 món ở chặng này rồi. Ngày mai em quay lại câu tiếp nhé!']);
    expect(await kho()).toEqual(after);
    // lượt đủ 3 món từ hôm trước: được câu lượt mới, món mới cũng vào Kho đồ; câu xong lại chờ ngày mai
    const earlier = new Date(clock.now().getTime() - 2 * 86_400_000).toISOString();
    await sql(s.url, `UPDATE hk_players SET appearance = jsonb_set(appearance, '{saga_fish,${id},at}', to_jsonb($2::text)) WHERE user_id = $1`, [f.S1.id, earlier]);
    expect((await api('GET', `/api/saga/stages/${id}`)).body.quan_lenh).toMatchObject({ done: true, again: true });
    const more: string[] = [];
    for (let i = 1; i <= 3; i += 1) {
      const r = await api('POST', `/api/saga/stages/${id}/fish`, { fresh: i === 1 });
      expect(r.body).toMatchObject({ cast: i, total: 3, done: i === 3, again: false });
      more.push(r.body.item.code);
    }
    const after2 = await kho();
    for (const code of FISH_CODES) expect([code, after2[code]]).toEqual([code, after[code] + more.filter((x) => x === code).length]);
    expect((await api('GET', `/api/saga/stages/${id}`)).body.quan_lenh).toMatchObject({ done: true, again: false });
    expect((await api('POST', `/api/saga/stages/${id}/fish`, { fresh: true })).status).toBe(409);
  });

  it('Thẻ kiến thức (14/12/2026, người dùng: "2 cái đó bỏ rồi thì bỏ luôn trên website"): trò Khắc ấn Binh thư / Bắt lỗi Rồng Con gỡ cả API; thẻ đọc lại không kèm câu điền, câu kể lại hay đáp án', async () => {
    const id = stageId['binh-le-nguyen'];
    const lesson = await api('GET', `/api/saga/stages/${id}/lesson`);
    expect(lesson.body.cards).toHaveLength(4);
    expect(lesson.body).toMatchObject({ done: false });
    // 111: dữ liệu cũ của trò (thẻ đã đóng ấn `lore`, ấn, câu kể sai) đã xóa, không còn khóa nào trả về
    for (const secret of ['correct', 'seal', 'slip', 'seals', 'lore', 'reward_xp', 'wrong', 'said', 'right']) expect([secret, keysOf(lesson.body).has(secret)]).toEqual([secret, false]);
    for (const c of lesson.body.cards) {
      expect(c.source.url).toMatch(/^https:\/\//); expect(typeof c.objective_text).toBe('string'); expect(typeof c.pic).toBe('string');
      expect(Object.keys(c).sort()).toEqual(['art', 'body', 'facts', 'id', 'kind', 'kind_label', 'objective', 'objective_text', 'pic', 'source', 'tag', 'title']);
    }
    // đường dẫn đóng ấn / bắt lỗi / xong bước học thẻ cũ không còn – trang cũ còn mở cũng không ghi được gì
    for (const body of [{ answer: 'a' }, { line: 0 }, {}]) expect((await api('POST', `/api/saga/stages/${id}/lore/c1`, body)).status).toBe(404);
    expect((await api('POST', `/api/saga/stages/${id}/lesson/complete`, {})).status).toBe(404);
    expect(await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, `hq:lesson:${id}`])).toBe(0);
  });

  it('097: cả 13 chặng có câu điền cho mọi thẻ (từ 13/12/2026 là câu hỏi của quiz tổng) – ba lựa chọn khác nhau, đáp án lấy từ chính thẻ, không lộ ở tên chặng / địa điểm đầu trang', async () => {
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

  it('100: câu hỏi của chặng đúng cấu trúc, không tự lộ đáp án: đáp án đúng không nằm sẵn trong câu hỏi và không dài hơn hẳn phương án khác', async () => {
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

  it('107: cả 13 chặng có 3 – 5 câu hỏi trong video (mỗi câu sau một trang khác nhau, đáp án không nằm trong câu hỏi, đáp án đúng rải ở các vị trí) và 6 sự kiện Xếp diễn biến', async () => {
    const { normalizeStage } = await import('../src/saga/content');
    const rows = await sql<{ code: string; content: any }>(s.url, "SELECT code, content FROM hk_saga_stages WHERE status = 'published' ORDER BY position");
    expect(rows).toHaveLength(13);
    const at: Record<string, number> = {};
    let n = 0;
    for (const r of rows) {
      const c = normalizeStage(r.content);
      // 109 (13/12/2026): sự kiện chỉ lấy trong lời kể của chặng – có chặng còn 5 sự kiện
      expect([r.code, c.checks!.length >= 3 && c.checks!.length <= 5, c.timeline!.length >= 5 && c.timeline!.length <= 6]).toEqual([r.code, true, true]);
      const pages = c.checks!.map((x) => x.page);
      expect([r.code, new Set(pages).size, Math.max(...pages) <= c.story!.pages.length]).toEqual([r.code, pages.length, true]);
      for (const x of c.checks!) {
        n += 1;
        const right = x.options.find((o) => o.id === x.correct)!.text;
        at[x.correct] = (at[x.correct] ?? 0) + 1;
        expect([r.code, x.id, x.prompt.toLowerCase().includes(right.toLowerCase())]).toEqual([r.code, x.id, false]);
      }
    }
    expect(n).toBe(51);
    expect(Math.max(...Object.values(at))).toBeLessThan(n * 0.5); // đáp án đúng không dồn vào một vị trí
  });

  it('Bài quiz tổng (bước 2, 09/12/2026): mọi câu của chặng (cả ghép cặp) xen câu điền của thẻ, một đồng hồ 15 phút cho cả bài; đúng từ 6 câu là qua; gợi ý câu cá dùng trước, Đồng Hồ Cát +1 phút; hết giờ thì phần còn lại tính là chưa làm', async () => {
    const id = stageId['binh-le-nguyen'];
    const start = await api('POST', `/api/saga/stages/${id}/practice`, {});
    expect(start.body).toMatchObject({ kind: 'practice', mode: 'quiz', total: 10, pass: 6, index: 0, right: 0, answered: 0, resumed: false, timer: { limit_s: 900 } });
    expect(start.body.timer.left_ms).toBeGreaterThan(890_000);
    for (const secret of ['correct', 'feedback', 'score_key', 'tokens', 'explanation', 'when', 'gen']) expect(keysOf(start.body.items).has(secret)).toBe(false);
    // 6 câu của chặng (cả lật thẻ ghép cặp) xen 4 câu điền chỗ trống của thẻ kiến thức
    expect(start.body.items.map((i: any) => i.kind)).toEqual(['quiz', 'quiz', 'pairs', 'quiz', 'sequence', 'quiz', 'tactic', 'quiz', 'locate', 'quiz']);
    expect(start.body.items.map((i: any) => i.generated)).toEqual([false, true, false, true, false, true, false, true, false, false]);
    expect(start.body.items.find((i: any) => i.generated).prompt).toMatch(/^Điền vào chỗ trống: .*____/);
    expect((await api('POST', `/api/saga/stages/${id}/practice`, {})).body).toMatchObject({ session_id: start.body.session_id, resumed: true });
    // vào bài lần đầu là xong phần học thẻ của bước 2, thưởng một lần (14/12/2026: không còn trò đóng ấn thẻ)
    expect((await api('GET', `/api/saga/stages/${id}/lesson`)).body.done).toBe(true);
    expect(await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, `hq:lesson:${id}`])).toBe(1);
    // Đồng Hồ Cát trong Kho đồ (01/01/2027: đồ câu được cũng nằm ở đây, không còn túi riêng của chặng): +1 phút cho cả bài, trừ 1 món
    let view = start.body;
    expect(view.bag).toEqual({});
    await sql(s.url, `UPDATE hk_players SET appearance = jsonb_set(appearance, '{saga_boosters}', COALESCE(appearance -> 'saga_boosters', '{}'::jsonb)
      || jsonb_build_object('qty', COALESCE(appearance #> '{saga_boosters,qty}', '{}'::jsonb) || '{"dong-bang-gio": 2}'::jsonb), true) WHERE user_id = $1`, [f.S1.id]);
    const t = await act(view.session_id, view.seq, { type: 'booster', item_id: view.items[0].id, booster: 'dong-bang-gio' });
    expect(t.body.outcome).toMatchObject({ added_s: 60, left: 1, timer: { limit_s: 960 } });
    expect(Object.keys(t.body.outcome)).not.toContain('from_bag');
    expect((await kho())['dong-bang-gio']).toBe(1);
    view = t.body.view;
    // còn giờ thì không báo hết giờ được
    expect((await act(view.session_id, view.seq, { type: 'timeout' })).status).toBe(409);
    // trang tổng quan (kiểu Moodle) thấy lượt đang làm dở
    expect((await api('GET', `/api/saga/stages/${id}`)).body.quiz).toMatchObject({ attempts: [], active: { session_id: view.session_id, answered: 0, total: 10 } });
    // làm hai câu (một đúng, một sai; câu thứ hai chọn ở bảng số câu, bỏ qua câu 2) rồi để quá giờ: máy chủ kết thúc bài, các câu còn lại tính là để trống, chưa qua
    const a1 = await act(view.session_id, view.seq, { type: 'answer', item_id: view.items[0].id, answer: answerOf(view.items[0].id, true) });
    expect(a1.body.outcome).toMatchObject({ correct: true, points: 100, right: 1, total: 10 });
    expect(a1.body.finished).toBeNull();
    expect(a1.body.view.items[0].review).toMatchObject({ chosen: expect.any(String), correct_id: expect.any(String), explanation: expect.any(String) }); // xem lại câu đã làm
    expect((await act(view.session_id, a1.body.seq, { type: 'answer', item_id: view.items[0].id, answer: answerOf(view.items[0].id, true) })).body.detail).toMatch(/đã trả lời rồi/);
    const g1 = a1.body.view.items[3];
    const a2 = await act(view.session_id, a1.body.seq, { type: 'answer', item_id: g1.id, answer: await councilAnswer(view.session_id, g1, false) });
    expect(a2.body.outcome).toMatchObject({ correct: false, points: 0, right: 1 });
    expect(a2.body.view.index).toBe(1); // câu đầu còn trống
    clock.advance(17 * 60_000);
    const late = await act(view.session_id, a2.body.seq, { type: 'answer', item_id: a2.body.view.items[2].id, answer: {} });
    clock.reset();
    expect(late.body.finished).toMatchObject({ mode: 'quiz', passed: false, right: 1, answered: 2, blank: 8, total: 10, timeout: true, stars: 0, first_pass: false, xp: 0, bonus: 0 });
    expect(late.body.view.items.map((i: any) => i.blank)).toEqual([false, true, true, false, true, true, true, true, true, true]);
    expect(late.body.view.items.filter((i: any) => i.blank).every((i: any) => i.timeout && i.review?.explanation)).toBe(true);
    expect((await api('GET', `/api/saga/stages/${id}`)).body.steps).toMatchObject({ lesson: 'done', practice: 'ready', battle: 'locked', next: 'practice' });
    // làm lại: sai 2 câu vẫn qua (đúng 8/10), nộp sớm được thưởng điểm theo thời gian còn lại
    const done = await practice('binh-le-nguyen', f.S1.token, 2);
    expect(done.finished).toMatchObject({ mode: 'quiz', passed: true, right: 8, total: 10, accuracy: 80, stars: 2, first_pass: true, xp: 30, timeout: false });
    expect(done.finished.bonus).toBeGreaterThan(0);
    expect(done.finished.points).toBe(800 + done.finished.bonus);
    expect(done.completion).toBeNull(); // chặng còn trận đánh
    const d1 = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(d1.steps).toMatchObject({ practice: 'done', battle: 'ready', summary: 'locked', next: 'battle' }); // qua quiz thì vào trận đánh (bước 3)
    expect(d1.quan_lenh.bag).toEqual({}); // 01/01/2027: không còn túi riêng của chặng – đồ câu được nằm trong Kho đồ
    const again = await practice('binh-le-nguyen', f.S1.token);
    expect(again.finished).toMatchObject({ accuracy: 100, passed: true, stars: 3, first_pass: false, xp: 0, best: 100, total: 10 });
    expect(await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, `hq:practice:${id}`])).toBe(1);
    const detail = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(detail.practice).toMatchObject({ best: 100, tries: 3, passed: true });
    expect(detail.state).toBe('learning');
    // 12/12/2026 lần 3 (Moodle): tối đa 3 lượt, lấy điểm cao nhất; dùng hết thì học lại ở bước 1 (trả lời lại các câu hỏi trong video) để có thêm 3 lượt
    expect(detail.quiz).toMatchObject({ allowed: 3, used: 3, grading: 'highest' });
    expect(detail.quan_lenh.watch.relearn).toMatchObject({ quiz: true, timeline: false, left: 4 });
    const fourth = await api('POST', `/api/saga/stages/${id}/practice`, {});
    expect([fourth.status, fourth.body.detail]).toEqual([409, expect.stringMatching(/đủ 3 lượt.*xem lại video/)]);
    const checks0 = (await content('binh-le-nguyen')).checks as Array<{ id: string; correct: string }>;
    for (const [i, c] of checks0.entries()) {
      expect((await api('POST', `/api/saga/stages/${id}/story/check`, { check: c.id, choice: c.correct })).body).toMatchObject({ correct: true, replay: true, relearn_done: i === checks0.length - 1 });
    }
    const relearned = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(relearned.quiz).toMatchObject({ used: 0 });
    expect(relearned.quiz.attempts.map((a: any) => a.current)).toEqual([false, false, false]);
    expect(relearned.quan_lenh.watch.relearn).toBeNull();
    // mọi câu trên một trang: chọn / đổi câu trả lời chỉ lưu nháp (chưa chấm, không lộ đáp án), nộp bài mới chấm; câu chưa chọn tính là sai
    const sub = (await api('POST', `/api/saga/stages/${id}/practice`, {})).body;
    const s0 = await act(sub.session_id, sub.seq, { type: 'save', item_id: sub.items[0].id, answer: answerOf(sub.items[0].id, true) });
    expect(s0.body.outcome).toMatchObject({ saved: true, item_id: sub.items[0].id, answered: 1 });
    expect(s0.body.view.items[0]).toMatchObject({ done: false, draft: answerOf(sub.items[0].id, true), review: null });
    for (const secret of ['correct', 'correct_id', 'points']) expect([secret, secret in s0.body.outcome]).toEqual([secret, false]);
    const g0 = sub.items.find((i: any) => i.generated);
    const sWrong = await act(sub.session_id, s0.body.seq, { type: 'save', item_id: g0.id, answer: await councilAnswer(sub.session_id, g0, false) });
    const s1 = await act(sub.session_id, sWrong.body.seq, { type: 'save', item_id: g0.id, answer: await councilAnswer(sub.session_id, g0, true) }); // đổi ý trước khi nộp
    expect(s1.body.view.right).toBe(0); // chưa chấm
    const s2 = await act(sub.session_id, s1.body.seq, { type: 'submit' });
    expect(s2.body.outcome).toEqual({ submitted: true });
    expect(s2.body.finished).toMatchObject({ passed: false, right: 2, answered: 2, blank: 8, timeout: false, bonus: 0, attempt: 1, attempts_allowed: 3 });
    expect(s2.body.view.items.filter((i: any) => i.blank).every((i: any) => !i.timeout)).toBe(true);
    expect(s2.body.view.items.filter((i: any) => !i.blank).every((i: any) => i.score === 1 && i.review)).toBe(true);
    // 13/12/2026 (trang "Xem lại" riêng như Moodle): câu đã chấm gửi kèm câu trả lời em đã nộp; phiên có giờ bắt đầu ("Bắt đầu lúc", "Thời gian làm bài")
    expect(s2.body.view.items.find((i: any) => i.id === g0.id).answer).toEqual(await councilAnswer(sub.session_id, g0, true));
    expect(s2.body.view.items.filter((i: any) => i.blank).every((i: any) => i.answer === undefined)).toBe(true);
    expect(Number.isNaN(Date.parse(s2.body.view.started_at))).toBe(false);
    // 12/12/2026: trang xem lại ghi đáp án đúng cả ở câu để trống (như Moodle): câu chọn có correct_id, câu xếp thứ tự có thứ tự đúng, câu ghép cặp có các cặp
    for (const it of s2.body.view.items.filter((i: any) => i.blank) as any[]) {
      if (it.kind === 'quiz' || it.kind === 'tactic' || it.kind === 'locate') expect(it.options?.some((o: any) => o.id === it.review.correct_id) ?? it.review.labels.some((l: any) => l.id === it.review.correct_id)).toBe(true);
      if (it.kind === 'sequence') expect(it.review.order.length).toBe(it.items.length);
      if (it.kind === 'pairs') expect(it.review.pairs.length).toBe(it.pairs_total);
      expect(it.review.chosen ?? null).toBeNull();
    }
    const over =(await api('GET', `/api/saga/stages/${id}`)).body;
    expect(over.quiz.active).toBeNull();
    expect(over.quiz.attempts.map((a: any) => [a.no, a.right, a.total, a.percent, a.passed, a.timeout, a.current])).toEqual([[1, 1, 10, 10, false, true, false], [2, 8, 10, 80, true, false, false], [3, 10, 10, 100, true, false, false], [4, 2, 10, 20, false, false, true]]);
    expect(over.quiz.attempts.every((a: any) => Number.isInteger(a.session_id))).toBe(true);
    expect(over.quiz.used).toBe(1);
    expect(over.practice).toMatchObject({ best: 100, tries: 4, passed: true });
  });

  it('Xếp diễn biến sai đủ 3 lần thì dừng lượt (không điểm), em phải học lại – trả lời lại các câu hỏi trong video – rồi mới xếp lại (13/12/2026)', async () => {
    const id = stageId['binh-le-nguyen'];
    const t = f.S2.token;
    const checks0 = (await content('binh-le-nguyen')).checks as Array<{ id: string; correct: string; options: Array<{ id: string }> }>;
    for (const c of checks0) expect((await api('POST', `/api/saga/stages/${id}/story/check`, { check: c.id, choice: c.correct }, t)).status).toBe(200);
    const start = (await api('POST', `/api/saga/stages/${id}/timeline`, {}, t)).body;
    const order: string[] = (await sessionState(start.session_id)).order;
    // đặt ngược cả dòng thời gian: ngay lần kiểm tra đầu đã sai quá 3 lần
    const bad = await act(start.session_id, start.seq, { type: 'check', placement: [...order].reverse() }, t);
    expect(bad.body.finished).toMatchObject({ mode: 'timeline', failed: true, points: 0, stars: 0, max_mistakes: 3 });
    expect(bad.body.outcome).toMatchObject({ max_mistakes: 3 });
    const d = (await api('GET', `/api/saga/stages/${id}`, undefined, t)).body;
    expect(d.timeline).toMatchObject({ tries: 1, passed: false });
    expect(d.quan_lenh.watch.relearn).toEqual({ timeline: true, quiz: false, left: checks0.length, replay: {} });
    const blocked = await api('POST', `/api/saga/stages/${id}/timeline`, {}, t);
    expect([blocked.status, blocked.body.detail]).toEqual([409, expect.stringMatching(/sai 3 lần/)]);
    // học lại: trả lời lại từng câu (chọn sai thì nghe lại và chọn lại – máy chủ nhớ câu đã trả lời lại)
    const wrong = checks0[0].options.find((o) => o.id !== checks0[0].correct)!.id;
    expect((await api('POST', `/api/saga/stages/${id}/story/check`, { check: checks0[0].id, choice: wrong }, t)).body).toMatchObject({ correct: false, replay: true, relearn_done: false });
    for (const [i, c] of checks0.entries()) {
      const r = (await api('POST', `/api/saga/stages/${id}/story/check`, { check: c.id, choice: c.correct }, t)).body;
      expect(r).toMatchObject({ correct: true, replay: true, relearn_done: i === checks0.length - 1 });
      if (i < checks0.length - 1) expect(r.relearn).toMatchObject({ timeline: true, left: checks0.length - 1 - i });
    }
    expect((await api('GET', `/api/saga/stages/${id}`, undefined, t)).body.quan_lenh.watch.relearn).toBeNull();
    // xếp lại: lượt mới, sai tối đa 2 lần vẫn qua (2 sao)
    const ok = await arrange('binh-le-nguyen', t, true);
    expect(ok.finished).toMatchObject({ mode: 'timeline', stars: 2, mistakes: 2, first: true });
    expect(ok.finished.failed).toBeUndefined();
  });

  it('gửi lặp một lệnh nhận lại kết quả cũ và không cộng thưởng lần hai; lệnh lệch thứ tự bị từ chối; phiên của người khác không chạm được', async () => {
    const id = stageId['binh-le-nguyen'];
    const start = (await api('POST', `/api/saga/stages/${id}/practice`, {})).body;
    const first = start.items[start.index];
    const actionId = randomUUID();
    const one = await act(start.session_id, start.seq, { type: 'answer', item_id: first.id, answer: answerOf(first.id, true) }, f.S1.token, actionId);
    expect(one.body).toMatchObject({ seq: 1, replayed: false });
    const xpBefore = (await api('GET', '/api/game/me')).body.xp; // câu đúng có thể làm xong một nhiệm vụ ngày: đo sau lệnh đầu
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
    await playQuiz((await api('GET', `/api/saga/sessions/${start.session_id}`)).body, f.S1.token);
  });

  it('vòng 4 bước của một chặng có trận đánh: qua quiz tổng thì vào trận, thắng là xong chặng (thưởng một lần, mở chặng sau); kết quả có cách tính điểm, mục tiêu đã nắm và lời nhận xét', async () => {
    const id = stageId['binh-le-nguyen'];
    // trận đánh mở ngay sau bài quiz tổng: máy chủ giữ trạng thái; mở lại nhận đúng phiên; `restart` bỏ phiên cũ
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
    // bản đồ: chặng xong, chặng sau mở
    const map = (await api('GET', '/api/saga/campaigns/1')).body;
    expect(map.stages.map((x: any) => x.state)).toEqual(['done', 'ready', 'locked']);
    expect(map.stages[0]).toMatchObject({ stars: 3, knowledge_percent: 100 });
    expect(map.stages[0].battle_stars).toBeGreaterThanOrEqual(1);
    // kết quả của chặng (12/12/2026): điểm và cách tính từng phần, mục tiêu đã nắm, điểm mạnh / phần cần ôn / việc nên làm
    const summary = (await api('GET', `/api/saga/stages/${id}/summary`)).body;
    expect(Object.keys(summary).sort()).toEqual(['analysis', 'completion', 'next', 'objectives', 'parts', 'result', 'rewards', 'rules', 'score', 'stage']);
    expect(summary).toMatchObject({ rewards: { xp: 100, gold: 30 }, next: { id: stageId['vuon-khong-nha-trong'] }, completion: null, result: { stars: 3, knowledge_percent: 100, battle: { tries: 2 }, timeline: { best: 100, tries: 2 } } });
    // câu hỏi trong video: 3 câu đúng ngay lần đầu (100 điểm), 1 câu đúng sau khi nghe lại (50 điểm); Xếp diễn biến lượt tốt nhất không sai: 600 điểm
    expect(summary.parts.video).toMatchObject({ total: 4, first_right: 3, right: 4, points: 350 });
    expect(summary.parts.timeline).toMatchObject({ total: 6, mistakes: 0, points: 600, tries: 2 });
    expect(summary.parts.quiz).toMatchObject({ percent: 100, right: 10, total: 10 });
    expect(summary.parts.quiz.items).toHaveLength(10);
    // 14/12/2026: thẻ kiến thức không còn ấn vàng / ấn son – trang kết quả và lời nhận xét của Tiểu Tướng không nhắc tới ấn
    expect(Object.keys(summary.parts).sort()).toEqual(['battle', 'quiz', 'timeline', 'video']);
    expect(JSON.stringify(summary)).not.toMatch(/ấn vàng|ấn son|Khắc ấn|Bắt lỗi Rồng Con/);
    expect(summary.score.total).toBe(summary.score.video + summary.score.timeline + summary.score.quiz + summary.score.battle);
    expect(summary.result.total_points).toBe(summary.score.total);
    expect(summary.score.quiz).toBe(summary.parts.quiz.points);
    // 13/12/2026: mức nắm mục tiêu gộp câu hỏi video, xếp diễn biến và câu quiz tổng (bản đồ đánh giá)
    expect(summary.objectives.every((o: any) => o.percent !== null && o.total > 0 && o.evidence?.quiz?.total === o.total && Array.isArray(o.cards))).toBe(true);
    expect(summary.objectives.some((o: any) => o.evidence?.video && o.evidence?.timeline)).toBe(true);
    expect(summary.analysis.strengths.length).toBeGreaterThan(0);
    expect(summary.analysis.weaknesses.join(' ')).toMatch(/nghe lại/);
    expect(summary.analysis.tips[0]).toMatchObject({ step: 'lenh' });
    // lời nhận xét: chưa bật mô hình AI thì ghép theo luật, mở lại không đổi
    const ai = await api('POST', `/api/saga/stages/${id}/analysis`, {});
    expect(ai.status).toBe(200);
    expect(ai.body).toMatchObject({ mode: 'rules', text: expect.stringMatching(/Bình Lệ Nguyên/) });
    // vài câu ngắn: số mục tiêu đã nắm, phần cần ôn, việc nên làm tiếp – không chép lại danh sách "Nắm chắc: …" ở trên (12/12/2026)
    expect(ai.body.text).toMatch(/^Em đã hoàn thành chặng Bình Lệ Nguyên với \d sao, [\d.]+ điểm\.\nEm nắm chắc \d\/\d mục tiêu của chặng\./);
    expect(ai.body.text).toMatch(/\nPhần cần ôn: /);
    expect(ai.body.text).toMatch(/\nViệc nên làm tiếp: xem lại đoạn /);
    expect(ai.body.text).not.toMatch(/Nắm chắc:|Em làm tốt:|: [^\n]*: /);
    expect(ai.body.followups.length).toBeGreaterThan(0);
    expect((await api('POST', `/api/saga/stages/${id}/analysis`, {})).body).toEqual(ai.body);
    expect((await api('POST', `/api/saga/stages/${stageId['vuon-khong-nha-trong']}/analysis`, {})).status).toBe(409);
    // phiên của phần đã gỡ không mở lại được
    const old = (await sql<{ id: number }>(s.url, "INSERT INTO hk_saga_sessions (user_id, stage_id, kind, state) VALUES ($1, $2, 'explore', '{\"v\":1}') RETURNING id::int AS id", [f.S1.id, id]))[0].id;
    expect((await api('GET', `/api/saga/sessions/${old}`)).status).toBe(404);
    expect((await act(old, 0, { type: 'hint' })).status).toBe(404);
    // chơi lại không được thưởng lần hai
    const replay = await practice('binh-le-nguyen', f.S1.token);
    expect(replay.completion).toMatchObject({ first: false });
    expect(replay.completion.rewards).toMatchObject({ xp: 0, gold: 0, card: null });
    for (const ref of [`hq:stage:${id}`, `hq:battle:${id}`]) expect([ref, await count('SELECT count(*) AS n FROM hk_points WHERE user_id = $1 AND ref_key = $2', [f.S1.id, ref])]).toEqual([ref, 1]);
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
      outfit: { code: 'ao-dan-binh', name: 'Áo dân nam' },
      weapon: { code: 'gay-tre', name: 'Gậy tre' },
      banner: { code: 'co-dong-a', name: 'Cờ Đông A' },
    });
    // khôi phục lại danh hiệu ban đầu cho các ca test tiếp theo
    await api('POST', '/api/saga/cosmetics/equip', { title: 'tan-binh-sat-that' });
  });

  it('đăng nhập lại vẫn đúng tiến độ; thẻ nhân vật mở theo kết quả học', async () => {
    const username = (await sql<{ username: string }>(s.url, 'SELECT username FROM app_users WHERE id = $1', [f.S1.id]))[0].username;
    const login = await call(s.base, 'POST', '/api/auth/login', { username, password: PW, portal: 'student' });
    expect(login.status).toBe(200);
    const home = (await api('GET', '/api/saga/home', undefined, login.body.token)).body;
    expect(home.campaigns[0]).toMatchObject({ done: 1, stars: 3, is_new: false, percent: 33 });
    expect(home.next).toMatchObject({ stage_id: stageId['vuon-khong-nha-trong'] });
    expect(home.hud.xp).toBeGreaterThanOrEqual(210);
    const cards = (await api('GET', '/api/saga/cards', undefined, login.body.token)).body;
    expect([cards.total, cards.owned, cards.latest_code]).toEqual([14, 1, 'le-phu-tran']);
    expect(cards.cards.every((c: any) => c.stage_id)).toBe(true); // thẻ nào cũng có chặng để mở
    // thẻ Ngô Quyền (105) đứng cuối bộ thẻ, mở cùng thẻ Trần Hưng Đạo ở chặng Bạch Đằng
    expect(cards.cards.slice(-2).map((c: any) => [c.code, c.owned, c.stage_title])).toEqual([['tran-hung-dao', false, 'Bạch Đằng'], ['ngo-quyen', false, 'Bạch Đằng']]);
    expect(cards.cards.find((c: any) => c.code === 'le-phu-tran')).toMatchObject({ owned: true });
    expect(cards.cards.find((c: any) => c.code === 'le-phu-tran').intro.length).toBeGreaterThan(20);
    const hidden = cards.cards.find((c: any) => c.code === 'tran-hung-dao');
    expect(hidden).toMatchObject({ owned: false, stage_title: 'Bạch Đằng' });
    expect(hidden.intro).toBeUndefined(); // thẻ chưa mở không lộ phần giới thiệu
  });

  it('118: cả 13 chặng đủ bốn bước – chặng trước không có trận (Vườn không nhà trống) nay có trận trên tranh ở bước 3; qua quiz tổng rồi thắng đúng chương của game 2D mới hoàn thành chặng', async () => {
    expect(await count("SELECT count(*) AS n FROM hk_saga_stages WHERE status = 'published' AND jsonb_typeof(content->'battle') = 'object'")).toBe(13);
    const code = 'vuon-khong-nha-trong', id = stageId[code];
    await learn(code, f.S1.token);
    const pr = await practice(code, f.S1.token);
    expect(pr.completion).toBeNull(); // qua quiz tổng chưa xong chặng: còn bước 3
    const detail = (await api('GET', `/api/saga/stages/${id}`)).body;
    expect(detail).toMatchObject({ has_battle: true, battle_mode: 'topdown', battle: { title: 'Phù Lỗ – Thăng Long', mode: 'topdown', stars: 0, tries: 0, won: false } });
    expect(detail.steps).toMatchObject({ practice: 'done', battle: 'ready', summary: 'locked' });
    // trận trên tranh không có bản chơi theo lượt kiểu cũ
    expect((await api('POST', `/api/saga/stages/${id}/battle`, {})).body.detail).toMatch(/đánh trên tranh/);
    // thắng chương khác của game 2D không tính là trận của chặng
    const other = (await api('POST', '/api/saga/topdown/complete', { chapter: 3, stars: 3, score: 900, tactic_ok: true, stage_id: id })).body;
    expect(other).toMatchObject({ stage_synced: false, battle_xp: 0, completion: null });
    const won = (await api('POST', '/api/saga/topdown/complete', { chapter: 2, stars: 2, score: 700, tactic_ok: true, stage_id: id })).body;
    expect(won).toMatchObject({ stage_synced: true, battle_xp: 50 });
    expect(won.completion).toMatchObject({ first: true, battle: { stars: 2, score: 700 } });
    expect(won.completion.rewards).toMatchObject({ card: { code: 'tran-thu-do' }, bonus_card: null });
    expect((await api('GET', `/api/saga/stages/${id}`)).body.steps).toMatchObject({ battle: 'done', summary: 'done' });
    expect((await api('GET', `/api/saga/stages/${id}/summary`)).body.result).toMatchObject({ battle: { title: 'Phù Lỗ – Thăng Long', stars: 2, score: 700, tries: 1 }, knowledge_percent: 100 });
    // trả tiến trình game 2D về như cũ cho ca "Chiến dịch 2D Top-Down 12 chương" ở dưới (ca đó bắt đầu khi em chưa qua chương nào)
    await sql(s.url, "UPDATE hk_players SET appearance = appearance - 'saga_topdown' WHERE user_id = $1", [f.S1.id]);
  });

  it('Thách đấu: hai bạn cùng lớp trả lời cùng bộ câu, ai nhiều điểm hơn thì thắng; thưởng ba ván mỗi ngày; đấu được với Rồng Con', async () => {
    const duels = async (token = f.S1.token) => (await api('GET', '/api/saga/duels', undefined, token)).body;
    const open = (body: unknown, token = f.S1.token) => api('POST', '/api/saga/duels', body, token);
    // chỉ thách đấu bạn cùng lớp đã học chung ít nhất một chặng
    expect(await duels()).toMatchObject({ learned: true, size: 5, rewards_left: 3, active: null, invites: [], history: [], mates: [{ id: f.S2.id, ready: false, waiting: false }] });
    expect((await open({ opponent: f.S3.id })).status).toBe(400);
    expect((await open({ opponent: f.S2.id })).body.detail).toMatch(/chưa học chung/);
    expect((await open({}, f.S2.token)).body.detail).toMatch(/chặng đầu tiên/);
    await learn('binh-le-nguyen', f.S2.token);
    expect((await duels()).mates[0].ready).toBe(true);

    const start = await open({ opponent: f.S2.id });
    expect(start.body).toMatchObject({ kind: 'duel', mode: 'duel', total: 5, index: 0, timer: null, resumed: false, duel: { name: expect.any(String) } });
    for (const secret of ['correct', 'feedback', 'explanation', 'gen']) expect(keysOf(start.body.items).has(secret)).toBe(false);
    expect((await open({})).body).toMatchObject({ session_id: start.body.session_id, resumed: true }); // đang đấu dở thì tiếp tục ván đó
    expect((await duels()).active).toMatchObject({ id: start.body.duel.id });
    expect((await duels(f.S2.token)).invites).toEqual([]); // bạn chỉ thấy lời thách khi em đã đấu xong
    const first = await playCouncil(start.body, f.S1.token);
    expect(first.finished).toMatchObject({ right: 5, total: 5, result: 'waiting', theirs: null, xp: 5, gold: 0 });
    expect(first.finished.points).toBeGreaterThanOrEqual(500);
    expect((await duels()).mates[0].waiting).toBe(true);
    expect((await open({ opponent: f.S2.id })).body.detail).toMatch(/chờ bạn trả lời/);
    expect(await count("SELECT count(*) AS n FROM app_notifications WHERE user_id = $1 AND kind = 'duel'", [f.S2.id])).toBe(1);

    // bạn nhận lời: đúng bộ câu ấy, sai hai câu nên thua; em được 10 vàng
    const invite = (await duels(f.S2.token)).invites;
    expect(invite).toEqual([{ id: start.body.duel.id, name: expect.any(String) }]);
    expect((await open({ duel: invite[0].id }, f.S3.token)).status).toBe(404);
    const reply = await open({ duel: invite[0].id }, f.S2.token);
    expect(reply.body.items.map((i: any) => i.prompt)).toEqual(start.body.items.map((i: any) => i.prompt));
    const second = await playCouncil(reply.body, f.S2.token, 2);
    expect(second.finished).toMatchObject({ right: 3, result: 'lose', theirs: first.finished.points, xp: 5, gold: 0 });
    expect((await open({ duel: invite[0].id }, f.S2.token)).status).toBe(409);
    expect((await duels()).history).toMatchObject([{ result: 'win', mine: first.finished.points, theirs: second.finished.points }]);
    expect((await duels(f.S2.token)).history).toMatchObject([{ result: 'lose' }]);
    const gold = () => count("SELECT COALESCE(sum(delta), 0) AS n FROM hk_gold_ledger WHERE user_id = $1 AND reason = 'contest'", [f.S1.id]);
    expect(await gold()).toBe(10);

    // đấu với Rồng Con: không có vàng; ván thứ tư trong ngày không còn điểm thưởng
    const xps: number[] = [];
    for (let i = 0; i < 3; i += 1) {
      const bot = await open({});
      expect(bot.body.duel.name).toBe('Rồng Con');
      const done = (await playCouncil(bot.body, f.S1.token, 1)).finished;
      expect(['win', 'lose', 'draw']).toContain(done.result);
      xps.push(done.xp);
    }
    expect(xps).toEqual([5, 5, 0]);
    expect([await gold(), (await duels()).rewards_left, (await duels()).history.length]).toEqual([10, 0, 4]);
    expect((await api('GET', '/api/saga/home', undefined, f.S2.token)).body.duel_invites).toBe(0);
  });

  it('màn Bạch Đằng chơi trọn vẹn qua API: thua khi bày trận sai, thắng khi chơi đúng, nhận thẻ và huy hiệu', async () => {
    const id = stageId['bach-dang'];
    expect((await api('GET', `/api/saga/stages/${id}/lesson`, undefined, f.S2.token)).status).toBe(409);
    // mở sẵn chặng cuối cho học sinh 2 (như một migration nội dung đổi điều kiện mở khóa; không còn trang quản trị để chỉnh)
    await sql(s.url, 'UPDATE hk_saga_stages SET unlock_after = NULL WHERE id = $1', [id]);
    expect((await api('GET', '/api/saga/campaigns/3', undefined, f.S2.token)).body.stages.map((x: any) => x.state)).toEqual(['ready', 'locked', 'locked', 'ready']);
    expect((await api('GET', `/api/saga/stages/${id}`, undefined, f.S2.token)).body.rewards).toMatchObject({ card: { code: 'tran-hung-dao', hidden: true }, bonus_card: { code: 'ngo-quyen', hidden: true } });
    await learn('bach-dang', f.S2.token);
    const p = await practice('bach-dang', f.S2.token);
    expect(p.finished).toMatchObject({ percent: 100, passed: true, total: 12 }); // 7 câu trong kho (cả ghép cặp) + 5 câu điền của thẻ
    expect((await arrange('bach-dang', f.S2.token)).finished).toMatchObject({ stars: 3 });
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
    // lần 2: chơi đúng
    const second = (await api('POST', `/api/saga/stages/${id}/battle`, {}, f.S2.token)).body;
    expect(second.session_id).not.toBe(first.session_id);
    const won = await playBachDang(second, f.S2.token);
    expect(won.finished).toMatchObject({ won: true, stars: 3, stranded: 3, escaped: 0, first_win: true, xp: 50 });
    expect(won.view.result.mistakes).toEqual([]);
    expect(won.completion).toMatchObject({ first: true, stars: 3, campaign_done: false, next: null });
    expect(won.completion.rewards).toMatchObject({ xp: 200, gold: 80 });
    expect(won.completion.rewards.card).toMatchObject({ code: 'tran-hung-dao', rarity: 'legendary' });
    expect(won.completion.rewards.bonus_card).toMatchObject({ code: 'ngo-quyen', name: 'Ngô Quyền', rarity: 'epic' });
    expect((await api('GET', `/api/saga/stages/${id}`, undefined, f.S2.token)).body.rewards).toMatchObject({ card: { hidden: false }, bonus_card: { hidden: false } });
    const album = (await api('GET', '/api/saga/cards', undefined, f.S2.token)).body;
    expect([album.total, album.owned, album.latest_code]).toEqual([14, 2, 'tran-hung-dao']);
    expect(album.cards.find((c: any) => c.code === 'ngo-quyen')).toMatchObject({ owned: true, title: 'Tiền Ngô Vương', stage_title: 'Bạch Đằng' });
    expect(won.completion.rewards.badge).toMatchObject({ name: 'Bạch Đằng' });
    expect((await api('GET', '/api/game/badges', undefined, f.S2.token)).body.find((b: any) => b.code === 'saga-bach-dang')).toMatchObject({ earned: true });
    // bảng xếp hạng tuần của lớp tính cả điểm của hành trình
    const board = (await api('GET', '/api/game/leaderboard?scope=class&period=week', undefined, f.S2.token)).body;
    expect(board.entries.find((e: any) => e.me).xp).toBeGreaterThanOrEqual(290);
    expect(board.entries).toHaveLength(2);
  }, 180_000);

  it('em làm theo luật 5 bước cũ (đã thắng trận nhưng chưa xếp diễn biến): bước Xem kết quả mở, mở trang kết quả là hoàn thành chặng và nhận thưởng một lần', async () => {
    const id = stageId['binh-le-nguyen'];
    const t = f.S2.token;
    await sql(s.url, `UPDATE hk_saga_progress SET practice_passed_at = COALESCE(practice_passed_at, now()), practice_best = GREATEST(practice_best, 90), battle_won_at = now(), battle_best = 500,
      battle_stars = 2, timeline_passed_at = NULL, completed_at = NULL WHERE user_id = $1 AND stage_id = $2 AND lesson_done_at IS NOT NULL`, [f.S2.id, id]);
    const d = (await api('GET', `/api/saga/stages/${id}`, undefined, t)).body;
    expect(d.steps).toMatchObject({ lesson: 'done', practice: 'done', battle: 'done', timeline: 'ready', summary: 'ready', next: 'summary' });
    const first = await api('GET', `/api/saga/stages/${id}/summary`, undefined, t);
    expect(first.status).toBe(200);
    expect(first.body.completion).toMatchObject({ first: true, rewards: { xp: 100, gold: 30 } });
    expect(first.body.result).toMatchObject({ knowledge_percent: 90, stars: 2 });
    expect((await api('GET', `/api/saga/stages/${id}/summary`, undefined, t)).body.completion).toBeNull();
    expect((await api('GET', `/api/saga/stages/${id}`, undefined, t)).body.steps).toMatchObject({ summary: 'done' });
    expect(await count('SELECT count(*) AS n FROM hk_gold_ledger WHERE user_id = $1 AND ref_key = $2', [f.S2.id, `hq:stage:${id}`])).toBe(1);
  });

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
      // 04/12/2026: khám phá 3D, Câu hỏi ôn tập và Tư liệu
      ['POST', `/api/saga/stages/${stageId['bach-dang']}/explore`, f.S1.token], ['GET', '/api/saga/world/book', f.S1.token], ['GET', '/api/saga/review', f.S1.token], ['GET', '/api/saga/archive', f.S1.token],
    ];
    for (const [method, path, token] of gone) expect([method, path, (await call(s.base, method, path, method === 'GET' ? undefined : {}, token)).status]).toEqual([method, path, 404]);
  });

  it('các bảng mới bật RLS: vai trò theo trường chỉ đọc nội dung mẫu và chỉ thấy tiến độ của trường mình', async () => {
    const tables = ['hk_saga_maps', 'hk_saga_stages', 'hk_saga_stage_versions', 'hk_saga_items', 'hk_saga_cards', 'hk_saga_docs', 'hk_saga_progress', 'hk_saga_sessions', 'hk_saga_actions', 'hk_saga_answers', 'hk_saga_review', 'hk_saga_user_cards', 'hk_duels'];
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
      expect(Number((await scoped(f.A.schoolId, f.S1.id, 'SELECT count(*) AS n FROM hk_duels'))[0].n)).toBe(4);
      expect(Number((await scoped(f.B.schoolId, f.TB.id, 'SELECT count(*) AS n FROM hk_duels'))[0].n)).toBe(0);
      expect(Number((await scoped(f.B.schoolId, f.TB.id, 'SELECT count(*) AS n FROM hk_saga_stages'))[0].n)).toBe(18); // nội dung mẫu đọc được ở mọi trường: 13 chặng + 5 chặng bản nháp của 083 (main)
      await expect(scoped(f.B.schoolId, f.TB.id, "UPDATE hk_saga_stages SET title = 'x'")).rejects.toThrow(/permission denied/);
      await expect(scoped(f.B.schoolId, f.TB.id, `INSERT INTO hk_saga_progress (user_id, stage_id) VALUES (${f.S1.id}, ${stageId['tay-ket']})`)).rejects.toThrow();
    } finally { await client.end(); }
  });

  it('Chiến dịch 2D Top-Down 12 chương: lưu tiến trình, mở 12 trang Sổ Tay Sử Việt, lên cấp và chống thưởng trùng', async () => {
    const init = await api('GET', '/api/saga/topdown');
    expect(init.status).toBe(200);
    expect(init.body).toMatchObject({ cleared: [], handbook: [], rank: { level: 0, name: 'Lính mới', cleared: 0, total: 12 } });

    // Hoàn thành chương 1 lần đầu (+25 KN) và chơi lại không nhận thêm KN chương
    const c1 = await api('POST', '/api/saga/topdown/complete', { chapter: 1, stars: 2, score: 1200, tactic_ok: true });
    expect(c1.status).toBe(200);
    expect(c1.body).toMatchObject({ first_chapter: true, chapter_xp: 25 });
    expect(c1.body.progress).toMatchObject({ cleared: [1], handbook: [1], stars: { '1': 2 }, scores: { '1': 1200 }, rank: { level: 1, name: 'Lính giỏi' } });

    const c1Again = await api('POST', '/api/saga/topdown/complete', { chapter: 1, stars: 3, score: 1500, tactic_ok: true });
    expect(c1Again.status).toBe(200);
    expect(c1Again.body).toMatchObject({ first_chapter: false, chapter_xp: 0 });
    expect(c1Again.body.progress.stars['1']).toBe(3);
    expect(c1Again.body.progress.scores['1']).toBe(1500);

    // Chơi hết từ Chương 2 tới Chương 12 → đủ 12 trang sổ tay & cấp cao nhất
    let last: any = null;
    for (let ch = 2; ch <= 12; ch++) {
      // bày kế đã bỏ (01/01/2027): trang mới không gửi tactic_ok; trang cũ còn gửi vẫn được (dòng chương 1 ở trên)
      last = await api('POST', '/api/saga/topdown/complete', { chapter: ch, stars: 3, score: 1000 + ch * 100 });
      expect(last.status).toBe(200);
    }
    expect(last.body.progress.cleared).toHaveLength(12);
    expect(last.body.progress.handbook).toHaveLength(12);
    expect(last.body.progress.rank).toMatchObject({ level: 7, name: 'Đại tướng toàn thắng', next_name: null, cleared: 12, total: 12 });

    // Kiểm tra chỉ học sinh gọi được (giáo viên bị 403)
    expect((await call(s.base, 'GET', '/api/saga/topdown', undefined, f.T1.token)).status).toBe(403);
  });

  it('thang trợ giúp học tập (01/01/2027): bỏ Khiên; Cuộn Sử Gợi Mở → Nghe Lại Rồng Con → Ngọc Bội Loại Trừ / Gợi ý 50/50 → Mốc Neo Sử Liệu trong quiz tổng; ba quyền hỏi ý kiến (quân sĩ, Nhà thông thái, Rồng Con); x2 KN 15 phút', async () => {
    const b0 = (await api('GET', '/api/saga/boosters')).body;
    expect(b0.items.map((x: any) => [x.code, x.price, x.tier, x.ask ?? false])).toEqual([
      ['cuon-su-goi-mo', 15, 1, false], ['nghe-lai-rong-con', 20, 2, false], ['ngoc-boi-loai-tru', 25, 3, false], ['moc-neo-su-lieu', 35, 4, false],
      ['hoi-y-kien-quan-si', 30, null, true], ['hoi-rong-con', 35, null, true], ['hoi-nha-thong-thai', 45, null, true],
      ['dong-bang-gio', 35, null, false], ['nhan-doi-kn', 60, null, false],
    ]);
    // 07/12/2026: không hiện tên ứng dụng / chương trình khác cho học sinh (ba quyền hỏi ý kiến theo chương trình truyền hình chỉ ghi trong chú thích mã)
    expect(JSON.stringify(b0)).not.toMatch(/quizizz|duolingo|classcraft|gimkit|kahoot|triệu phú|millionaire/i);
    expect(JSON.stringify(b0)).not.toMatch(/luot-thu-lai|Khiên/);
    expect((await api('POST', '/api/saga/boosters/buy', { code: 'luot-thu-lai' })).status).toBe(404); // Khiên không còn bán
    // đồ câu được ở các chặng trước cũng nằm trong Kho đồ: đặt lại Kho đồ cho dễ đếm
    await sql(s.url, "UPDATE hk_players SET gold = gold + 600, appearance = appearance - 'saga_boosters' WHERE user_id = $1", [f.S1.id]);
    // Kho đồ giữ được quá mức mua (đồ câu được), Cửa hàng chỉ bán thêm khi em còn dưới mức đó
    await sql(s.url, `UPDATE hk_players SET appearance = appearance || '{"saga_boosters": {"qty": {"dong-bang-gio": 7}}}'::jsonb WHERE user_id = $1`, [f.S1.id]);
    const full = await api('POST', '/api/saga/boosters/buy', { code: 'dong-bang-gio' });
    expect([full.status, full.body.detail]).toEqual([409, 'Em đã có 7 “Đồng Hồ Cát Ngưng Đọng” trong Kho đồ. Cửa hàng chỉ bán thêm khi em còn dưới 5.']);
    expect((await kho())['dong-bang-gio']).toBe(7);
    await sql(s.url, "UPDATE hk_players SET appearance = appearance - 'saga_boosters' WHERE user_id = $1", [f.S1.id]);
    for (const code of ['cuon-su-goi-mo', 'nghe-lai-rong-con', 'ngoc-boi-loai-tru', 'ngoc-boi-loai-tru', 'moc-neo-su-lieu', 'moc-neo-su-lieu', 'nhan-doi-kn',
      'hoi-y-kien-quan-si', 'hoi-y-kien-quan-si', 'hoi-nha-thong-thai', 'hoi-rong-con']) {
      expect([code, (await api('POST', '/api/saga/boosters/buy', { code })).status]).toEqual([code, 200]);
    }
    const qty = async (): Promise<Record<string, number>> => Object.fromEntries((await api('GET', '/api/saga/boosters')).body.items.map((x: any) => [x.code, x.qty]));
    expect(await qty()).toMatchObject({ 'cuon-su-goi-mo': 1, 'nghe-lai-rong-con': 1, 'ngoc-boi-loai-tru': 2, 'moc-neo-su-lieu': 2, 'nhan-doi-kn': 1,
      'hoi-y-kien-quan-si': 2, 'hoi-nha-thong-thai': 1, 'hoi-rong-con': 1 });

    // Kích hoạt x2 KN 15 phút
    const actXp = await api('POST', '/api/saga/boosters/activate', { code: 'nhan-doi-kn' });
    expect(actXp.status).toBe(200);
    expect(actXp.body.xp_boost_left_s).toBeGreaterThan(800);
    expect(actXp.body.items.find((x: any) => x.code === 'nhan-doi-kn').qty).toBe(0);

    // Kho đồ có đúng 1 Gợi ý 50/50 (đồ câu được cũng nằm ở đây); coi như vừa học lại để có lượt quiz tổng mới
    const stage = stageId['binh-le-nguyen'];
    await sql(s.url, "DELETE FROM hk_inventory WHERE user_id = $1 AND item_id IN (SELECT id FROM hk_shop_items WHERE kind = 'hint')", [f.S1.id]);
    await sql(s.url, `INSERT INTO hk_inventory (user_id, item_id, qty) SELECT $1, id, 1 FROM hk_shop_items WHERE code = 'goi-y-50-50'
      ON CONFLICT (user_id, item_id) DO UPDATE SET qty = hk_inventory.qty + 1`, [f.S1.id]);
    await sql(s.url, `UPDATE hk_players SET appearance = jsonb_set(appearance, ARRAY['saga_story', $2::text, 'qw'], to_jsonb(to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')), true)
      WHERE user_id = $1`, [f.S1.id, String(stage)]);
    const sess = (await api('POST', `/api/saga/stages/${stage}/practice`, { restart: true })).body;
    let seq: number = sess.seq;
    const send = async (action: Record<string, unknown>) => {
      const r = await act(sess.session_id, seq, action);
      if (r.status === 200) seq = r.body.seq;
      return r;
    };
    const use = (item_id: number, booster: string) => send({ type: 'booster', item_id, booster });
    const dataOf = async (id: number): Promise<any> => (await sql<{ data: any }>(s.url, 'SELECT data FROM hk_saga_items WHERE id = $1', [id]))[0].data;
    const quizzes = sess.items.filter((x: any) => x.kind === 'quiz' && x.id > 0 && x.options.length === 4);
    expect(quizzes.length).toBeGreaterThanOrEqual(2);
    const [qa, qb] = quizzes;

    // bậc 1: Cuộn Sử Gợi Mở
    const cue = await use(qa.id, 'cuon-su-goi-mo');
    expect(cue.status).toBe(200);
    expect(cue.body.outcome.cue.hint_text.length).toBeGreaterThan(10);
    // bậc 2: Nghe Lại Rồng Con – một trang câu chuyện của chặng (mỗi câu một lần)
    const replay = await use(qa.id, 'nghe-lai-rong-con');
    expect(replay.status).toBe(200);
    const pages = (await sql<{ pages: Array<{ text: string }> }>(s.url, "SELECT content->'story'->'pages' AS pages FROM hk_saga_stages WHERE id = $1", [stage]))[0].pages;
    const rp = replay.body.outcome.replay;
    expect(rp).toMatchObject({ page: expect.any(Number), title: expect.any(String) });
    expect(rp.text).toBe(pages[rp.page].text.trim().slice(0, 1200));
    expect((await use(qa.id, 'nghe-lai-rong-con')).status).toBe(409);
    // bậc 3: Ngọc Bội gạch 1 phương án sai mỗi lần; còn 2 phương án (1 đúng, 1 sai) thì không gạch nữa
    const da = await dataOf(qa.id);
    const n1 = await use(qa.id, 'ngoc-boi-loai-tru');
    expect(n1.status).toBe(200);
    expect(n1.body.outcome).toMatchObject({ left: 1 });
    expect(Object.keys(n1.body.outcome)).not.toContain('from_bag');
    expect(n1.body.outcome.eliminated).toHaveLength(1);
    const n2 = await use(qa.id, 'ngoc-boi-loai-tru');
    expect(n2.body.outcome.eliminated).toHaveLength(2);
    expect(n2.body.outcome.eliminated).not.toContain(da.correct);
    const n3 = await use(qa.id, 'ngoc-boi-loai-tru');
    expect([n3.status, n3.body.detail]).toEqual([409, expect.stringMatching(/chỉ còn 2 phương án/)]);
    // Gợi ý 50/50: một lần là chỉ còn 2 phương án
    const db = await dataOf(qb.id);
    const half = await use(qb.id, 'goi-y-50-50');
    expect(half.status).toBe(200);
    expect(half.body.outcome.eliminated).toHaveLength(2);
    expect(half.body.outcome.eliminated).not.toContain(db.correct);
    expect(half.body.outcome.left).toBe(0);
    expect((await use(qb.id, 'goi-y-50-50')).status).toBe(409);

    // 01/01/2027, ba quyền hỏi ý kiến (theo các quyền trợ giúp của chương trình truyền hình): chỉ cho câu Trắc nghiệm / Chiến thuật / Chọn địa điểm
    // Hỏi Ý Kiến Quân Sĩ – 100 phiếu chia cho các phương án còn lại (qa đã gạch 2 phương án), phương án đúng được 20–90 phiếu
    const poll = await use(qa.id, 'hoi-y-kien-quan-si');
    expect(poll.status).toBe(200);
    const shown = qa.options.map((o: any) => o.id).filter((x: string) => !n2.body.outcome.eliminated.includes(x));
    expect(Object.keys(poll.body.outcome.poll).sort()).toEqual([...shown].sort());
    expect(Object.values(poll.body.outcome.poll).reduce((a: number, b: any) => a + b, 0)).toBe(100);
    expect(poll.body.outcome.poll[da.correct]).toBeGreaterThanOrEqual(20);
    expect(poll.body.outcome.poll[da.correct]).toBeLessThanOrEqual(90);
    expect(poll.body.outcome.left).toBe(1);
    expect([(await use(qa.id, 'hoi-y-kien-quan-si')).body.detail]).toEqual([expect.stringMatching(/đã hỏi ý kiến quân sĩ cho câu này/)]); // mỗi câu một lần
    // câu điền chỗ trống sinh từ thẻ (chưa có lượt trả lời của bạn khác): vẫn hỏi được, đủ 3 phương án
    const gens = sess.items.filter((x: any) => x.generated);
    const pollG = await use(gens[0].id, 'hoi-y-kien-quan-si');
    expect(pollG.status).toBe(200);
    expect(Object.keys(pollG.body.outcome.poll).sort()).toEqual(gens[0].options.map((o: any) => o.id).sort());
    expect(Object.values(pollG.body.outcome.poll).reduce((a: number, b: any) => a + b, 0)).toBe(100);
    expect(pollG.body.outcome.left).toBe(0);
    const none = await use(gens[1].id, 'hoi-y-kien-quan-si'); // hết trong Kho đồ
    expect([none.status, none.body.detail]).toEqual([409, expect.stringMatching(/hết “Hỏi Ý Kiến Quân Sĩ”/)]);
    // Hỏi Nhà Thông Thái – Sử quan và Thầy đồ, mỗi người một phương án và mức chắc chắn
    const tac = sess.items.find((x: any) => x.kind === 'tactic');
    const sages = await use(tac.id, 'hoi-nha-thong-thai');
    expect(sages.status).toBe(200);
    expect(sages.body.outcome.sages.map((x: any) => x.who)).toEqual(['Sử quan', 'Thầy đồ']);
    for (const x of sages.body.outcome.sages) expect([tac.options.map((o: any) => o.id).includes(x.choice), [0, 1, 2].includes(x.sure)]).toEqual([true, true]);
    expect((await use(tac.id, 'hoi-nha-thong-thai')).status).toBe(409);
    // Hỏi Rồng Con Đồng Hành – một câu trong câu chuyện của chặng và phương án Rồng Con nghiêng về
    const loc = sess.items.find((x: any) => x.kind === 'locate');
    const buddy = await use(loc.id, 'hoi-rong-con');
    expect(buddy.status).toBe(200);
    expect(loc.spots.map((x: any) => x.id)).toContain(buddy.body.outcome.buddy.choice);
    expect([0, 1, 2]).toContain(buddy.body.outcome.buddy.sure);
    expect(buddy.body.outcome.buddy.clue.length).toBeGreaterThan(10);
    expect(pages.map((p) => p.text.replace(/\s+/g, ' ')).join(' ')).toContain(buddy.body.outcome.buddy.clue.replace(/…$/, ''));
    expect((await use(loc.id, 'hoi-rong-con')).status).toBe(409);
    // không dùng cho Xếp trình tự / Ghép cặp (không trừ Kho đồ)
    const seqAsk = sess.items.find((x: any) => x.kind === 'sequence');
    expect((await use(seqAsk.id, 'hoi-nha-thong-thai')).status).toBe(400);

    // bậc 4: Mốc Neo Sử Liệu chỉ cho câu Xếp trình tự / Ghép cặp; mốc đứng yên ở đúng vị trí dù gửi thứ tự khác
    expect((await use(qa.id, 'moc-neo-su-lieu')).status).toBe(400);
    const seqItem = sess.items.find((x: any) => x.kind === 'sequence');
    const ds = await dataOf(seqItem.id);
    const pinSeq = await use(seqItem.id, 'moc-neo-su-lieu');
    expect(pinSeq.status).toBe(200);
    const { id: pinId, pos } = pinSeq.body.outcome.anchor;
    expect(ds.items[pos].id).toBe(pinId);
    expect(pinSeq.body.outcome.draft.order[pos]).toBe(pinId);
    const rest = seqItem.items.map((o: any) => o.id).filter((x: string) => x !== pinId);
    const moved = pos === 0 ? [...rest, pinId] : [pinId, ...rest];
    const saveSeq = await send({ type: 'save', item_id: seqItem.id, answer: { order: moved } });
    expect(saveSeq.status).toBe(200);
    expect(saveSeq.body.outcome.draft.order).toHaveLength(ds.items.length);
    expect(saveSeq.body.outcome.draft.order[pos]).toBe(pinId);
    expect((await use(seqItem.id, 'moc-neo-su-lieu')).status).toBe(409);
    // ghép cặp: một cặp đúng được nối sẵn, không ghép vế phải đó cho dòng khác được
    const pairsItem = sess.items.find((x: any) => x.kind === 'pairs');
    const dp = await dataOf(pairsItem.id);
    const pinPair = await use(pairsItem.id, 'moc-neo-su-lieu');
    expect(pinPair.status).toBe(200);
    const { left, right } = pinPair.body.outcome.anchor;
    const text = (t: string): string => pairsItem.cards.find((c: any) => c.token === t).text;
    expect(dp.pairs.some((x: any) => x.left === text(left) && x.right === text(right))).toBe(true);
    const otherLeft = pairsItem.cards.find((c: any) => c.side === 'left' && c.token !== left).token;
    const savePairs = await send({ type: 'save', item_id: pairsItem.id, answer: { map: { [otherLeft]: right } } });
    expect(savePairs.body.outcome.draft.map).toEqual({ [left]: right });
    expect(await qty()).toMatchObject({ 'cuon-su-goi-mo': 0, 'nghe-lai-rong-con': 0, 'ngoc-boi-loai-tru': 0, 'moc-neo-su-lieu': 0,
      'hoi-y-kien-quan-si': 0, 'hoi-nha-thong-thai': 0, 'hoi-rong-con': 0 });
    // tải lại bài đang làm: trợ giúp đã mở vẫn còn ở đúng câu
    const again = (await api('POST', `/api/saga/stages/${stage}/practice`, {})).body;
    expect(again).toMatchObject({ session_id: sess.session_id, resumed: true });
    const byId = (id: number): any => again.items.find((x: any) => x.id === id);
    expect(byId(qa.id)).toMatchObject({ replay: { page: rp.page }, eliminated: n2.body.outcome.eliminated });
    expect(byId(qa.id).cue.hint_text).toBe(cue.body.outcome.cue.hint_text);
    expect(byId(qb.id).eliminated).toEqual(half.body.outcome.eliminated);
    expect(byId(seqItem.id)).toMatchObject({ anchor: { id: pinId, pos }, draft: { order: saveSeq.body.outcome.draft.order } });
    expect(byId(pairsItem.id)).toMatchObject({ anchor: { left, right }, draft: { map: { [left]: right } } });
    expect(byId(qa.id).poll).toEqual(poll.body.outcome.poll);
    expect(byId(tac.id).sages).toEqual(sages.body.outcome.sages);
    expect(byId(loc.id).buddy).toEqual(buddy.body.outcome.buddy);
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

  it('07/12: tim nối với bài quiz tổng (09/12) – sai một câu mất một tim, hết tim thì chưa mở được lượt mới, câu hỏi video đúng được một tim (13/12), "Hồi đầy tim" hồi đủ; Thách đấu không mất tim; xem video tính ngày học', async () => {
    const t = f.S3.token;
    const id = stageId['binh-le-nguyen'];
    const hud = async () => (await api('GET', '/api/saga/home', undefined, t)).body.hud;
    const open = (body: unknown = {}) => api('POST', `/api/saga/stages/${id}/practice`, body, t);
    const checks = (await content('binh-le-nguyen')).checks;
    // 13/12/2026: ô thẻ của bước 2 đã bỏ – xem lại video, mỗi câu hỏi trả lời đúng được một tim
    const ask = (i: number, choice: string) => api('POST', `/api/saga/stages/${id}/story/check`, { check: checks[i].id, choice }, t);
    expect(await hud()).toMatchObject({ hearts: { current: 5, max: 5, enabled: true }, study: { current: 0, longest: 0, today: false } });
    expect((await api('POST', `/api/saga/stages/${id}/fish`, { fresh: true }, t)).status).toBe(409); // chưa xem chuyện thì chưa câu cá
    expect((await hud()).study.today).toBe(false);
    await watchStory('binh-le-nguyen', t);
    await fishAll('binh-le-nguyen', t);
    expect((await hud()).study.today).toBe(true); // 09/12/2026: xem xong câu chuyện có câu hỏi cũng là một buổi học
    expect((await ask(0, checks[0].correct)).body).toMatchObject({ correct: true, replay: true, hearts: { current: 5 }, heart_gain: 0 }); // tim đang đầy
    expect((await hud()).study).toEqual({ current: 1, longest: 1, today: true });

    // sai năm câu trong một bài: hết tim, bài đang làm vẫn làm tiếp tới hết (đúng 5/10 thì chưa qua)
    const start = await open();
    expect(start.body.hearts).toMatchObject({ current: 5, max: 5, enabled: true });
    const done = await playQuiz(start.body, t, 5);
    expect(done.finished).toMatchObject({ passed: false, right: 5, wrong: 5, total: 10 });
    expect(done.view.hearts.current).toBe(0);
    expect((await hud()).hearts).toMatchObject({ current: 0, max: 5 });
    const none = await open();
    expect(none.status).toBe(409);
    expect(none.body.detail).toBe('Em hết tim rồi. Xem lại video ở Bước 1: mỗi câu hỏi trả lời đúng được 1 tim. Hoặc mua "Hồi đầy tim" ở Cửa hàng.');

    // xem lại video: câu sai không được tim, câu đúng được một tim; có tim thì mở được lượt mới và hết tim giữa chừng vẫn mở lại đúng lượt đó
    const bad = checks[1].options.find((o: { id: string }) => o.id !== checks[1].correct)!.id;
    expect((await ask(1, bad)).body).toMatchObject({ correct: false, replay: true });
    expect((await hud()).hearts.current).toBe(0);
    expect((await ask(1, checks[1].correct)).body).toMatchObject({ correct: true, replay: true, hearts: { current: 1, max: 5 }, heart_gain: 1 });
    const again = (await open()).body;
    const cur = again.items[0];
    const miss = await act(again.session_id, again.seq, { type: 'answer', item_id: cur.id, answer: await councilAnswer(again.session_id, cur, false) }, t);
    expect(miss.body.view.hearts.current).toBe(0);
    expect((await open()).body).toMatchObject({ session_id: again.session_id, resumed: true, hearts: { current: 0 } });
    expect((await open({ restart: true })).status).toBe(409); // làm lại từ đầu là lượt mới; lượt cũ vẫn còn
    expect((await open()).body).toMatchObject({ session_id: again.session_id, resumed: true });

    // Cửa hàng: cùng số tim với thanh đầu trang, mua "Hồi đầy tim" thì đầy ngay
    await sql(s.url, 'UPDATE hk_players SET gold = gold + 500 WHERE user_id = $1', [f.S3.id]);
    const shop = (await api('GET', '/api/game/shop', undefined, t)).body;
    expect(shop.hearts).toMatchObject({ current: 0, max: 5, enabled: true });
    const refill = shop.items.find((i: any) => i.kind === 'heart');
    expect((await api('POST', `/api/game/shop/${refill.id}/buy`, undefined, t)).status).toBe(200);
    expect((await hud()).hearts.current).toBe(5);
    expect((await api('POST', `/api/game/shop/${refill.id}/buy`, undefined, t)).body.detail).toBe('Tim của em đã đầy');

    // Thách đấu: sai không mất tim
    const duel = (await playCouncil((await api('POST', '/api/saga/duels', {}, t)).body, t, 2)).finished;
    expect(duel).toMatchObject({ right: 3, total: 5 });
    expect((await hud()).hearts.current).toBe(5);
  });
});
