/**
 * Gộp lượt truy vấn (03/12/2026): máy chủ web ở xa cơ sở dữ liệu nên mỗi lượt đi về mất khoảng 95 ms. Các bài này giữ hai điều:
 * số lượt gửi không phình lại, và RLS theo trường không bao giờ bị bỏ qua khi các câu đi chung một lượt.
 */
import { Client, type PoolClient } from 'pg';
import { call, hasPostgres, Started, startApp } from './harness';
import { bootstrap, Fixture } from './fixture';
import { tryBatch } from '../src/database/batch';
import type { DatabaseService } from '../src/database/database.service';

(hasPostgres() ? describe : describe.skip)('Gộp lượt truy vấn khi cơ sở dữ liệu ở xa', () => {
  let s: Started, f: Fixture, db: DatabaseService;
  const member = (p: { id: number; schoolId: number }) => ({ id: p.id, role: 'school_admin' as const, school_id: p.schoolId });
  const inA = <T>(run: () => Promise<T>) => db.withWorkspace(member(f.A), run);
  const inB = <T>(run: () => Promise<T>) => db.withWorkspace(member(f.B), run);
  const rows = async () => (await db.query<{ n: number }>('SELECT n FROM thu_gop ORDER BY n')).map((r) => r.n);
  /** Các lần gửi có chứa chữ đánh dấu (bỏ qua tác vụ nền chạy xen kẽ) */
  const sends = async (mark: string, run: () => Promise<unknown>): Promise<string[][]> => {
    const spy = jest.spyOn(Client.prototype, 'query');
    try {
      await run();
      return (spy.mock.calls as unknown as Array<[string | { text?: string; parts?: Array<{ text: string }> }]>)
        .map(([q]) => (typeof q === 'string' ? [q] : q.parts ? q.parts.map((p) => p.text) : [q.text ?? ''])).filter((list) => list.some((t) => t.includes(mark)));
    } finally { spy.mockRestore(); }
  };

  beforeAll(async () => {
    s = await startApp('db_batch_test');
    db = s.moduleRef.get((await import('../src/database/database.service')).DatabaseService);
    const token = (await call(s.base, 'POST', '/api/auth/login', { username: 'admin', password: 'admin@123', portal: 'root_admin' })).body.token;
    f = await bootstrap(s, token, true);
    await db.query('CREATE TABLE thu_gop (n int PRIMARY KEY)');
  });
  afterAll(async () => { await s?.close(); });
  beforeEach(async () => { await db.query('DELETE FROM thu_gop'); });

  test('truy vấn theo trường đi một lượt; các câu đọc gọi cùng lúc cũng chung một lượt', async () => {
    expect(db.batching).toBe(true);
    const one = await sends('dau_1', () => inA(() => db.query("SELECT 'dau_1' AS x")));
    expect(one).toHaveLength(1);
    expect(one[0][0]).toBe('BEGIN');
    expect(one[0][1]).toBe('SET LOCAL ROLE dong_a_workspace_scope');
    expect(one[0][one[0].length - 1]).toBe('COMMIT');
    const three = await sends('dau_2', () => inA(() => Promise.all([db.query("SELECT 'dau_2a' AS x"), db.query("SELECT 'dau_2b' AS x"), db.query("SELECT 'dau_2c' AS x")])));
    expect(three).toHaveLength(1);
    // trong giao dịch: câu mở đi cùng lượt đầu, hai câu gọi cùng lúc chung một lượt
    const tx = await sends('dau_3', () => inA(() => db.tx(async (q) => { await Promise.all([q("SELECT 'dau_3a' AS x"), q("SELECT 'dau_3b' AS x")]); await q("SELECT 'dau_3c' AS x"); })));
    expect(tx.map((list) => list.length)).toEqual([5, 1]);
  });

  test('trang kiểm tra báo gộp lượt đang bật và truy vấn đúng vai trò của trường', async () => {
    const { body } = await call(s.base, 'GET', '/api/database/health');
    expect(body).toMatchObject({ status: 'connected', batching: true, school_scope: true, ping_ms: expect.any(Number) });
  });

  test('đặt vai trò RLS hỏng thì câu phía sau không chạy', async () => {
    const pool = (db as unknown as { pool: { connect: () => Promise<PoolClient> } }).pool;
    const client = await pool.connect();
    try {
      const r = await tryBatch(client, [['BEGIN'], ['SET LOCAL ROLE khong_co_vai_tro_nay'], ['INSERT INTO thu_gop VALUES ($1)', [1]], ['COMMIT']]);
      expect(r.error?.message).toMatch(/khong_co_vai_tro_nay/);
      expect(r.done).toHaveLength(1);
      await client.query('ROLLBACK');
    } finally { client.release(); }
    expect(await rows()).toEqual([]);
  });

  test.each([['gộp lượt', true], ['gửi lần lượt (dự phòng)', false]])('%s: kết quả, thứ tự, lỗi và hủy giao dịch như nhau', async (_name, on) => {
    db.batching = on;
    try {
      expect(await inA(() => db.query<Record<string, unknown>>("SELECT $1::text AS chu, $2::int AS so, DATE '2026-12-03' AS ngay, NULL AS trong", ['Đông Bộ Đầu', 7]))).toEqual([{ chu: 'Đông Bộ Đầu', so: 7, ngay: '2026-12-03', trong: null }]);
      const order = await db.tx(async (q) => {
        await Promise.all([q('INSERT INTO thu_gop VALUES (1)'), q('INSERT INTO thu_gop VALUES (2)')]);
        return Promise.all([q<{ n: number }>('SELECT count(*)::int AS n FROM thu_gop'), q('INSERT INTO thu_gop VALUES (3)'), q<{ n: number }>('SELECT count(*)::int AS n FROM thu_gop')]);
      });
      expect([order[0][0], order[2][0]]).toEqual([{ n: 2 }, { n: 3 }]);
      // một câu hỏng: câu trước nó có kết quả, câu sau báo lỗi, cả giao dịch bị hủy và kết nối vẫn dùng tiếp được
      let settled: string[] = [];
      await expect(db.tx(async (q) => {
        const list = await Promise.allSettled([q('INSERT INTO thu_gop VALUES (4)'), q('SELECT 1/0'), q('INSERT INTO thu_gop VALUES (5)')]);
        settled = list.map((x) => x.status);
        await q('INSERT INTO thu_gop VALUES (6)');
      })).rejects.toThrow(/division by zero/);
      expect(settled).toEqual(['fulfilled', 'rejected', 'rejected']);
      expect(await rows()).toEqual([1, 2, 3]);
      await expect(db.query('INSERT INTO thu_gop VALUES (1)')).rejects.toMatchObject({ code: '23505' });
      await expect(inA(() => db.query('SELECT 1/0'))).rejects.toThrow(/division by zero/);
      // các câu đọc cùng lúc: một câu hỏng không kéo câu khác
      const reads = await inA(() => Promise.allSettled([db.query('SELECT 1 AS a'), db.query('SELECT 1/0'), db.query('SELECT 2 AS a')]));
      expect(reads.map((x) => x.status)).toEqual(['fulfilled', 'rejected', 'fulfilled']);
    } finally { db.batching = true; }
  });

  test('nhánh chạy sót sau khi giao dịch kết thúc không gửi được gì nữa', async () => {
    let late: Promise<unknown> = Promise.resolve();
    await expect(db.tx(async (q) => {
      await q('SELECT 1');
      late = (async () => { await q('SELECT pg_sleep(0.05)'); await q('INSERT INTO thu_gop VALUES (9)'); })();
      late.catch(() => undefined);
      await new Promise((r) => setTimeout(r, 10));
      throw new Error('dừng giữa chừng');
    })).rejects.toThrow('dừng giữa chừng');
    await expect(late).rejects.toThrow('Giao dịch đã kết thúc');
    expect(await rows()).toEqual([]);
  });

  test('hai trường gọi cùng lúc không lẫn phạm vi, phạm vi không sót lại trên kết nối', async () => {
    const scope = () => Promise.all([1, 2].map(async () => (await db.query<{ s: string }>("SELECT current_setting('app.school_id') AS s"))[0].s));
    const all = await Promise.all(Array.from({ length: 24 }, (_x, i) => (i % 2 ? inA(scope) : inB(scope))));
    all.forEach((got, i) => expect(got).toEqual([String(i % 2 ? f.A.schoolId : f.B.schoolId), String(i % 2 ? f.A.schoolId : f.B.schoolId)]));
    const left = await Promise.all(Array.from({ length: 10 }, async () => (await db.query<{ s: string | null; r: string }>("SELECT current_setting('app.school_id', true) AS s, current_user AS r"))[0]));
    for (const x of left) expect([x.s || null, x.r]).toEqual([null, 'test_runner']);
  });

  test('cấu hình trong một yêu cầu chỉ đọc một lần, yêu cầu sau đọc lại', async () => {
    const { SettingsService } = await import('../src/game/settings');
    const settings = s.moduleRef.get(SettingsService);
    const reads = await sends("key = 'game'", () => inA(async () => { for (let i = 0; i < 4; i += 1) await settings.get(); }));
    expect(reads).toHaveLength(1);
    const before = await inA(() => settings.get());
    const changed = await inA(async () => { await settings.update(f.A.id, { hearts: { max: before.hearts.max + 1 } }); return settings.get(); });
    expect(changed.hearts.max).toBe(before.hearts.max + 1);
    expect((await inA(() => settings.get())).hearts.max).toBe(before.hearts.max + 1);
    expect((await inB(() => settings.get())).hearts.max).toBe(before.hearts.max);
  });
});
