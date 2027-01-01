import { ForbiddenException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool, PoolClient, QueryResult, types } from 'pg';
import { config } from '../config';
import { baseUsername, hashPassword } from '../auth/passwords';
import { sendBatch, tryBatch, type BatchOutcome, type Statement } from './batch';
import { applyMigrations, MigrationError, pgConfig } from './migrator';
import { deletionContext } from './deletion-context';

// Cột DATE (ngày sinh, ngày năm học) giữ dạng chuỗi YYYY-MM-DD, không đổi theo múi giờ máy chủ
types.setTypeParser(1082, (v: string) => v);

/** root_admin: quản trị tổng (/admin); school_admin: quản trị một trường (/school-manager-admin) */
export type Role = 'root_admin' | 'school_admin' | 'teacher' | 'student';

export interface UserRow {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  class_name: string | null;
  password_hash: string;
  token_version: number;
  must_change_password: boolean;
  /** Đã bấm "Hủy" ở cửa sổ đổi mật khẩu tạm (01/01/2027): không hỏi lại ở lần đăng nhập sau, dùng được mọi chức năng với mật khẩu tạm */
  password_prompt_skipped_at: string | null;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
  school_id: number | null;
  user_code: string | null;
  school_code: string | null;
  region: string | null;
  city: string | null;
  birth_date: string | null;
  school_year: string | null;
  email: string | null;
  grade: number | null;
  deleted_at: string | null;
  purge_at: string | null;
  phone: string | null;
  avatar_url: string | null;
  bio: string | null;
  nickname: string | null;
  gender: 'male' | 'female' | 'other' | null;
  /** Email khôi phục (email phụ) của quản trị viên: nhận mã quên mật khẩu cùng email chính (migration 061) */
  recovery_email: string | null;
  lock_reason: string | null;
  locked_at: string | null;
  admin_level: 1 | 2;
  profile_confirmed_at: string | null;
  self_registered: boolean;
}

/** Hồ sơ khi tạo tài khoản (đều tùy chọn) */
export interface UserProfile {
  school_id?: number | null;
  user_code?: string | null;
  school_code?: string | null;
  region?: string | null;
  city?: string | null;
  birth_date?: string | null;
  school_year?: string | null;
  email?: string | null;
  grade?: number | null;
  phone?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  nickname?: string | null;
  admin_level?: 1 | 2;
  self_registered?: boolean;
  profile_confirmed_at?: string | null;
}

export class DuplicateUsername extends Error {}

/** Truy vấn trong một giao dịch (phạm vi một trường hoặc quyền đầy đủ) */
export type Q = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;

export const USER_COLUMNS =
  'id, username, full_name, role, class_name, password_hash, must_change_password, is_active, created_at, last_login_at, ' +
  'school_id, user_code, school_code, region, city, birth_date, school_year, email, grade, deleted_at, purge_at, token_version, phone, avatar_url, bio, nickname, gender, recovery_email, ' +
  'lock_reason, locked_at, admin_level, profile_confirmed_at, self_registered, password_prompt_skipped_at';
const PROFILE_FIELDS = [
  'school_id', 'user_code', 'school_code', 'region', 'city', 'birth_date', 'school_year', 'email', 'grade',
  'phone', 'gender', 'nickname', 'admin_level', 'self_registered', 'profile_confirmed_at',
] as const;
/** Cột cho phép sửa qua updateUser */
const UPDATABLE = ['full_name', 'class_name', 'is_active', 'email', 'grade', 'phone', 'gender', 'birth_date', 'user_code', 'nickname'] as const;

export const nowIso = (): string => new Date().toISOString().replace(/\.\d{3}Z$/, '+00:00');

const iso = (v: unknown): string | null => (v instanceof Date ? v.toISOString() : typeof v === 'string' ? v : null);

/** Một dòng app_users -> tài khoản (cột số nguyên 0/1 thành boolean, mốc thời gian thành chuỗi ISO) */
export const toUser = (row: Record<string, unknown>): UserRow => ({
  ...(row as unknown as UserRow),
  must_change_password: Boolean(row.must_change_password),
  is_active: Boolean(row.is_active),
  grade: row.grade === null || row.grade === undefined ? null : Number(row.grade),
  deleted_at: iso(row.deleted_at),
  purge_at: iso(row.purge_at),
  locked_at: iso(row.locked_at),
  password_prompt_skipped_at: iso(row.password_prompt_skipped_at),
  profile_confirmed_at: iso(row.profile_confirmed_at),
  admin_level: Number(row.admin_level ?? 1) === 2 ? 2 : 1,
  self_registered: Boolean(row.self_registered),
});

/** Chuỗi tìm kiếm không dấu, chữ thường (đánh chỉ mục trigram cho tìm kiếm tức thời) */
export const searchText = (...parts: Array<string | number | null | undefined>): string =>
  parts
    .filter((p) => p !== null && p !== undefined && p !== '')
    .join(' ')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

interface Waiting { statement: Statement; ok: (r: QueryResult) => void; no: (e: Error) => void }
/** Phạm vi của một yêu cầu: `q` khi đang trong giao dịch, `memo` cấu hình đã đọc, `reads` các câu chỉ đọc đang chờ đi chung một lượt */
interface Workspace { schoolId: number | null; userId: number; q?: Q; memo?: Map<string, Promise<unknown>>; reads?: Waiting[] }
/** Câu chỉ đọc (SELECT không khóa dòng) */
const isRead = (sql: string): boolean => /^\s*SELECT\s/i.test(sql) && !/\bFOR\s+(UPDATE|SHARE|NO\s+KEY|KEY\s+SHARE)\b/i.test(sql);

/** Kho dữ liệu PostgreSQL: tài khoản, trường, năm học, lớp, kho lịch sử, hàng đợi email. */
@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly workspace = new AsyncLocalStorage<Workspace>();
  private readonly initializedSchools = new Set<number>();
  get workspaceSchoolId(): number | null { return this.workspace.getStore()?.schoolId ?? null; }
  get inWorkspace(): boolean { return Boolean(this.workspace.getStore()); }
  invalidateWorkspaces(): void { this.initializedSchools.clear(); }
  /** Cấu hình đọc nhiều lần trong một yêu cầu thì chỉ truy vấn một lần; sang yêu cầu khác luôn đọc lại. `fresh` = đọc lại ngay (vừa sửa cấu hình). */
  remember<T>(key: string, load: () => Promise<T>, fresh = false): Promise<T> {
    const memo = this.workspace.getStore()?.memo;
    if (!memo) return load();
    const kept = memo.get(key) as Promise<T> | undefined;
    if (kept && !fresh) return kept;
    const next = load();
    memo.set(key, next);
    next.catch(() => memo.delete(key));
    return next;
  }
  forget(key: string): void { this.workspace.getStore()?.memo?.delete(key); }
  /** Tác vụ hẹn giờ giữ đúng trường, nhưng không giữ kết nối giao dịch đã đóng. */
  detachedWorkspace<T>(run: () => Promise<T>): () => Promise<T> {
    const ctx = this.workspace.getStore();
    return () => ctx ? this.workspace.run({ schoolId:ctx.schoolId,userId:ctx.userId }, run) : run();
  }
  private readonly logger = new Logger('Database');
  private pool: Pool | null = null;
  ready = false;
  /** Gộp câu mở / đóng giao dịch vào cùng lượt gửi với truy vấn (batch.ts); kiểm tra lúc khởi động, không hợp thì gửi lần lượt như cũ */
  batching = false;
  /** Vai trò dong_a_school_scope dùng được: truy vấn của một trường chịu Row-Level Security */
  rlsReady = false;

  async onModuleInit(): Promise<void> {
    if (!config.databaseUrl) {
      this.logger.error('Chưa cấu hình DATABASE_URL – các API cần tài khoản sẽ trả lỗi 503');
      return;
    }
    // Không phục vụ bản phát hành mới trên một CSDL migration lỗi hoặc dở dang
    const applied = await applyMigrations(config.databaseUrl, config.migrationsDir);
    this.logger.log(`Migration sẵn sàng: ${applied.length} file mới`);
    this.pool = new Pool({ ...pgConfig(config.databaseUrl), max: 10 });
    this.pool.on('error', () => this.logger.error('Mất kết nối PostgreSQL (chi tiết kết nối đã ẩn)'));
    await this.detectBatching();
    await this.ensureAdmin();
    await this.detectFeatures();
    await this.backfillSearchText();
    this.ready = true;
  }

  async onModuleDestroy(): Promise<void> {
    this.ready = false;
    await this.pool?.end().catch(() => undefined);
    this.pool = null;
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const ctx = this.workspace.getStore();
    if (ctx?.q) return ctx.q<T>(sql, params);
    if (!ctx && !deletionContext.getStore()) return (await this.openPool().query(sql, params)).rows as T[];
    if (this.batching && ctx?.reads && isRead(sql) && !deletionContext.getStore()) {
      const reads = ctx.reads;
      return (await new Promise<QueryResult>((ok, no) => {
        reads.push({ statement: [sql, params], ok, no });
        if (reads.length === 1) setImmediate(() => { void this.flushReads(ctx); });
      })).rows as T[];
    }
    return (await this.alone(ctx, [[sql, params]]))[0].rows as T[];
  }

  /** Một giao dịch riêng: cả chuỗi mở – truy vấn – đóng đi trong một lượt */
  private async alone(ctx: Workspace | undefined, statements: Statement[]): Promise<QueryResult[]> {
    const open = this.opening(ctx ? this.workspaceScope(ctx) : []);
    return this.withClient(async (client) => {
      const { done, error } = await this.send(client, [...open, ...statements, ['COMMIT']]);
      if (error) throw error;
      return done.slice(open.length, -1);
    });
  }

  /** Các câu chỉ đọc mà một yêu cầu gọi cùng lúc (`Promise.all`) dùng chung một kết nối, một lượt. Có câu lỗi thì chạy riêng từng câu để không kéo nhau lỗi. */
  private async flushReads(ctx: Workspace): Promise<void> {
    const list = ctx.reads!.splice(0);
    try {
      const results = await this.alone(ctx, list.map((x) => x.statement));
      list.forEach((x, i) => x.ok(results[i]));
    } catch (exc) {
      if (list.length === 1) list[0].no(exc as Error);
      else for (const x of list) this.alone(ctx, [x.statement]).then((r) => x.ok(r[0]), x.no);
    }
  }

  private openPool(): Pool {
    if (!this.pool) throw new ServiceUnavailableException('Kho tài khoản chưa sẵn sàng. Kiểm tra cấu hình cơ sở dữ liệu.');
    return this.pool;
  }

  /** Mượn một kết nối; lỗi thì ROLLBACK trước khi trả, không ROLLBACK được thì bỏ hẳn kết nối */
  private async withClient<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.openPool().connect();
    let broken: Error | undefined;
    try {
      return await run(client);
    } catch (exc) {
      await client.query('ROLLBACK').catch((e: Error) => { broken = e; });
      throw exc;
    } finally {
      client.release(broken);
    }
  }

  private async send(client: PoolClient, statements: Statement[]): Promise<BatchOutcome> {
    if (this.batching) return tryBatch(client, statements);
    const done: QueryResult[] = [];
    try { for (const [sql, params = []] of statements) done.push(await client.query(sql, params)); } catch (error) { return { done, error: error as Error }; }
    return { done, error: null };
  }

  /** Các câu mở giao dịch: người xóa (kho dữ liệu đã xóa) và phạm vi trường */
  private opening(scope: Statement[], begin = 'BEGIN'): Statement[] {
    const deletion = deletionContext.getStore();
    return [[begin], ...(deletion ? [["SELECT set_config('app.deletion_context',$1,true)", [JSON.stringify(deletion)]] as Statement] : []), ...scope];
  }

  /** Không có vai trò RLS thì dừng, tuyệt đối không rơi về kết nối có toàn quyền: câu đặt vai trò lỗi thì mọi câu sau bị bỏ qua. */
  private workspaceScope(ctx: { schoolId: number | null; userId: number }): Statement[] {
    return [['SET LOCAL ROLE dong_a_workspace_scope'], ["SELECT set_config('app.school_id',$1,true),set_config('app.user_id',$2,true)", [String(ctx.schoolId ?? 0), String(ctx.userId)]]];
  }

  /**
   * Giao dịch nhiều câu. Các câu gọi cùng lúc (`Promise.all`) đi chung một lượt, vẫn chạy đúng thứ tự gọi; các câu mở giao dịch đi cùng lượt đầu
   * (không câu nào chạy thì không mở). Một câu lỗi thì giao dịch hỏng: các câu sau nó cũng báo lỗi, giống PostgreSQL vẫn làm.
   */
  private async transaction<T>(run: (c: { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> }) => Promise<T>, scope: Statement[] = [], begin = 'BEGIN'): Promise<T> {
    const opening = this.opening(scope, begin);
    return this.withClient(async (client) => {
      const waiting: Waiting[] = [];
      let opened = false, sending = false, closed = false, failed: Error | null = null;
      const flush = async (): Promise<void> => {
        if (sending) return;
        sending = true;
        while (waiting.length) {
          const list = waiting.splice(0);
          if (failed) { for (const x of list) x.no(failed); continue; } // chưa mở được giao dịch hoặc giao dịch đã hỏng: không gửi thêm câu nào
          const open = opened ? [] : opening;
          opened = true;
          const { done, error } = await this.send(client, [...open, ...list.map((x) => x.statement)]).catch((e: Error): BatchOutcome => ({ done: [], error: e }));
          failed = error;
          list.forEach((x, i) => (open.length + i < done.length ? x.ok(done[open.length + i]) : x.no(error!)));
        }
        sending = false;
      };
      const query = (sql: string, params: unknown[] = []): Promise<QueryResult> => {
        const sent = new Promise<QueryResult>((ok, no) => {
          // nhánh chạy song song còn sót sau khi giao dịch đã kết thúc: kết nối có thể đang phục vụ người khác, không được gửi gì nữa
          if (closed) { no(new Error('Giao dịch đã kết thúc')); return; }
          waiting.push({ statement: [sql, params], ok, no });
          if (waiting.length === 1) setImmediate(() => { void flush(); });
        });
        sent.catch(() => undefined); // câu không ai chờ mà lỗi thì không làm sập máy chủ; nơi có chờ vẫn nhận đủ lỗi
        return sent;
      };
      try {
        const result = await run({ query });
        if (opened || waiting.length) await (failed ? client.query('ROLLBACK') : query('COMMIT'));
        return result;
      } finally {
        closed = true;
        for (const x of waiting.splice(0)) x.no(failed ?? new Error('Giao dịch đã kết thúc'));
      }
    });
  }

  /**
   * Chạy truy vấn của một trường trong một giao dịch: vai trò dong_a_school_scope + app.school_id (Row-Level Security),
   * nên kể cả khi một truy vấn thiếu điều kiện WHERE cũng không chạm được dữ liệu trường khác. Truy vấn vẫn lọc school_id.
   */
  async scoped<T>(schoolId: number, run: (q: Q) => Promise<T>): Promise<T> {
    const ctx = this.workspace.getStore();
    if (ctx) {
      if (schoolId !== ctx.schoolId) throw new ForbiddenException('Không truy cập dữ liệu trường khác');
      return ctx.q ? run(ctx.q) : this.workspaceTx(run);
    }
    return this.transaction((c) => run(async <R = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await c.query(sql, params)).rows as R[]),
      [...(this.rlsReady ? [['SET LOCAL ROLE dong_a_school_scope'] as Statement] : []), ["SELECT set_config('app.school_id', $1, true)", [String(schoolId)]]]);
  }

  /**
   * Đọc bảng hệ thống chỉ backend dùng (ví dụ kho logo trường đã xác minh `app_school_logo_assets`, không cấp quyền cho vai trò theo trường)
   * bằng kết nối của máy chủ, ra ngoài phạm vi trường của yêu cầu. Chỉ dùng cho truy vấn ĐỌC cố định, không đưa dữ liệu riêng của trường vào đây.
   * (16/11/2026: giáo viên xuất PDF bị "permission denied for table app_school_logo_assets" vì truy vấn chạy với vai trò dong_a_workspace_scope.)
   */
  async systemRead<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    if (!/^\s*SELECT\s/i.test(sql)) throw new Error('systemRead chỉ dùng cho câu SELECT');
    return this.workspace.exit(() => deletionContext.exit(() => this.query<T>(sql, params)));
  }

  /** Giao dịch với quyền đầy đủ (quản trị tổng, tiến trình nền) */
  async tx<T>(run: (q: Q) => Promise<T>, options: { repeatableRead?: boolean } = {}): Promise<T> {
    const ctx = this.workspace.getStore();
    if (ctx) return ctx.q ? run(ctx.q) : this.workspaceTx(run);
    return this.transaction((c) => run(async <R = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await c.query(sql, params)).rows as R[]), [], options.repeatableRead ? 'BEGIN ISOLATION LEVEL REPEATABLE READ' : 'BEGIN');
  }

  /** Ngữ cảnh chỉ lấy từ người dùng đã xác thực; không nhận school_id từ query/body. */
  async withWorkspace<T>(user: Pick<UserRow, 'id' | 'role' | 'school_id'>, run: () => Promise<T>): Promise<T> {
    if (user.role === 'root_admin') return run();
    const current = this.workspace.getStore();
    if (current && (current.schoolId !== user.school_id || current.userId !== user.id)) throw new ForbiddenException('Không đổi phạm vi trường trong yêu cầu');
    if (user.role === 'school_admin' && !user.school_id) throw new ForbiddenException('Tài khoản chưa được gán trường');
    if (user.school_id && !this.initializedSchools.has(user.school_id)) {
      await this.initializeWorkspace(user.school_id);
      this.initializedSchools.add(user.school_id);
    }
    return this.workspace.run({ schoolId: user.school_id, userId: user.id, memo: current?.memo ?? new Map(), reads: [] }, run);
  }

  private async workspaceTx<T>(run: (q: Q) => Promise<T>): Promise<T> {
    const ctx = this.workspace.getStore()!;
    return this.transaction((c) => {
      const q: Q = async (sql, params = []) => (await c.query(sql, params)).rows;
      return this.workspace.run({ ...ctx, q }, () => run(q));
    }, this.workspaceScope(ctx));
  }

  /** Sao chép cấu hình mặc định đúng một lần; không sao chép bí mật AI hoặc dữ liệu cá nhân. */
  private async initializeWorkspace(schoolId: number): Promise<void> {
    await this.transaction(async (c) => {
      await c.query('SELECT pg_advisory_xact_lock(39901,$1)', [schoolId]);
      if ((await c.query('SELECT 1 FROM app_school_workspaces WHERE school_id=$1', [schoolId])).rows.length) return;
      await c.query('INSERT INTO hk_levels(school_id,level,title,xp_required,reward_gold) SELECT $1,level,title,xp_required,reward_gold FROM hk_levels WHERE school_id IS NULL', [schoolId]);
      await c.query('INSERT INTO hk_settings(school_id,key,value) SELECT $1,key,value FROM hk_settings WHERE school_id IS NULL', [schoolId]);
      await c.query(`INSERT INTO hk_ai_settings(school_id,id,provider,base_url,chat_model,embed_model,temperature,max_tokens,top_k,min_score,system_prompt,refusal_message,banned_terms,index_kinds,daily_per_user,daily_per_school,price_in,price_out)
        SELECT $1,id,'none',NULL,chat_model,embed_model,temperature,max_tokens,top_k,min_score,system_prompt,refusal_message,banned_terms,index_kinds,daily_per_user,daily_per_school,price_in,price_out FROM hk_ai_settings WHERE school_id IS NULL`, [schoolId]);
      await c.query('INSERT INTO app_school_workspaces(school_id) VALUES($1)', [schoolId]);
    });
  }

  /** Kiểm tra chủ sở hữu trước thao tác sửa/xóa; các mẫu chung chỉ được đọc. */
  async assertWorkspaceWritable(table: string, id: number, pk = 'id'): Promise<void> {
    if (!this.inWorkspace) return;
    if (!/^[a-z_]+$/.test(table) || !/^[a-z_]+$/.test(pk)) throw new Error('Invalid internal table');
    const row = (await this.query<{ school_id: number | null }>(`SELECT school_id FROM ${table} WHERE ${pk}=$1`, [id]))[0];
    if (!row) throw new NotFoundException('Không tìm thấy dữ liệu trong trường của bạn');
    if (row.school_id !== this.workspaceSchoolId || row.school_id === null) throw new ForbiddenException('Mẫu hệ thống chỉ để tham khảo; hãy tạo bản riêng cho trường');
  }

  async ping(): Promise<boolean> {
    const rows = await this.query<{ ok: number }>('SELECT 1 AS ok');
    return rows[0]?.ok === 1;
  }

  /** Thử một chuỗi gộp thật: đúng kết quả, đúng tiếng Việt, cấu hình chỉ sống trong giao dịch. Cổng nối không hợp hoặc im lặng quá 5 giây thì gửi lần lượt như cũ. */
  private async detectBatching(): Promise<void> {
    const client = await this.openPool().connect();
    let broken: Error | undefined;
    let timer: NodeJS.Timeout | undefined;
    try {
      const probe = sendBatch(client, [['BEGIN'], ["SELECT set_config('app.school_id',$1,true)", ['7']], ["SELECT current_setting('app.school_id') AS scope, $1::text AS note", ['ổn']], ['COMMIT']]);
      probe.catch(() => undefined);
      const r = await Promise.race([probe, new Promise<never>((_ok, no) => { timer = setTimeout(() => no(new Error('quá 5 giây')), 5000); })]);
      const after = (await client.query("SELECT coalesce(current_setting('app.school_id', true), '') AS scope")).rows[0].scope;
      this.batching = r[2].rows[0].scope === '7' && r[2].rows[0].note === 'ổn' && after !== '7';
    } catch (exc) {
      broken = exc as Error;
    } finally {
      clearTimeout(timer);
      client.release(broken);
    }
    if (!this.batching) this.logger.warn('Cơ sở dữ liệu không nhận chuỗi lệnh gộp – mỗi câu gửi một lượt như cũ');
  }

  /** RLS theo trường có bật được hay không (migration bỏ qua phần CSDL không cho phép) */
  private async detectFeatures(): Promise<void> {
    try {
      await this.transaction(async (c) => {
        await c.query('SET LOCAL ROLE dong_a_school_scope');
      });
      this.rlsReady = true;
    } catch {
      this.rlsReady = false;
      this.logger.warn('Chưa bật được RLS theo trường – truy vấn vẫn lọc theo school_id');
    }
  }

  /** Tài khoản tạo trước migration 006 chưa có chuỗi tìm kiếm */
  private async backfillSearchText(): Promise<void> {
    const rows = await this.query<{ id: number; full_name: string; username: string; user_code: string | null; email: string | null; class_name: string | null }>(
      "SELECT id, full_name, username, user_code, email, class_name FROM app_users WHERE search_text = ''",
    );
    for (const r of rows) await this.query('UPDATE app_users SET search_text = $1 WHERE id = $2', [searchText(r.full_name, r.username, r.user_code, r.email, r.class_name), r.id]);
  }

  private async ensureAdmin(): Promise<void> {
    const existing = await this.query<{ id: number; email: string | null; full_name: string; username: string }>(
      "SELECT id, email, full_name, username FROM app_users WHERE role = 'root_admin' ORDER BY id LIMIT 1",
    );
    if (existing.length) {
      // "Quên mật khẩu" gửi thư tới email của tài khoản: điền ADMIN_EMAIL cho quản trị tổng chưa có email, không ghi đè email đã có
      const [admin] = existing;
      if (config.adminEmail && !admin.email) {
        await this.query('UPDATE app_users SET email = $1, search_text = $2 WHERE id = $3', [config.adminEmail, searchText(admin.full_name, admin.username, config.adminEmail), admin.id]);
      }
      return;
    }
    await this.createUser({
      username: config.adminUsername,
      full_name: 'Quản trị tổng Đông A',
      role: 'root_admin',
      class_name: null,
      password_hash: await hashPassword(config.adminPassword),
      must_change_password: false,
      email: config.adminEmail || null,
      profile_confirmed_at: nowIso(),
    });
    this.logger.warn(`Đã tạo tài khoản quản trị tổng '${config.adminUsername}' (đăng nhập tại trang /admin). Nên đổi mật khẩu mặc định khi triển khai thật.`);
  }

  // ------------------------------------------------------------------ tài khoản
  async getById(id: number, q: Q = (sql, params) => this.query(sql, params)): Promise<UserRow | null> {
    const rows = await q(`SELECT ${USER_COLUMNS} FROM app_users WHERE id = $1`, [id]);
    return rows.length ? toUser(rows[0]) : null;
  }

  /**
   * Đăng nhập bằng tên đăng nhập, email hoặc mã người dùng (mã học sinh). Tên đăng nhập khớp chính xác được ưu tiên (kể cả tài khoản trong
   * thùng rác để báo đúng lý do); email/mã chỉ nhận khi khớp đúng một tài khoản còn dùng được, tránh đăng nhập nhầm khi mã trùng giữa các trường.
   */
  async findForLogin(identifier: string): Promise<UserRow | null> {
    const key = identifier.trim().toLowerCase();
    const rows = (await this.query(
      `SELECT ${USER_COLUMNS} FROM app_users WHERE username = $1 OR (deleted_at IS NULL AND (lower(email) = $1 OR lower(user_code) = $1))`,
      [key],
    )).map(toUser);
    return rows.find((u) => u.username === key) ?? (rows.length === 1 ? rows[0] : null);
  }

  /** Đăng nhập Google (HK.HS.002): email Google phải trùng đúng một tài khoản còn dùng được */
  async findByEmail(email: string): Promise<UserRow | null> {
    const rows = (await this.query(`SELECT ${USER_COLUMNS} FROM app_users WHERE deleted_at IS NULL AND lower(email) = $1`, [email.trim().toLowerCase()])).map(toUser);
    return rows.length === 1 ? rows[0] : null;
  }

  /** Tài khoản của một phiên đăng nhập: gộp ba điều kiện vào một câu vì mọi lệnh đều phải kiểm tra */
  async sessionUser(id: number, tokenHash: string): Promise<{ user: UserRow; revoked: boolean; schoolActive: boolean } | null> {
    const row = (await this.query<Record<string, unknown>>(
      `SELECT ${USER_COLUMNS}, EXISTS (SELECT 1 FROM app_revoked_tokens t WHERE t.token_hash = $2 AND t.expires_at > now()) AS _revoked,
              school_id IS NULL OR EXISTS (SELECT 1 FROM app_schools s WHERE s.id = app_users.school_id AND s.is_active) AS _school_active
       FROM app_users WHERE id = $1`, [id, tokenHash]))[0];
    if (!row) return null;
    const { _revoked, _school_active, ...user } = row;
    return { user: toUser(user), revoked: Boolean(_revoked), schoolActive: Boolean(_school_active) };
  }

  async schoolActive(schoolId: number | null, q: Q = (sql, params) => this.query(sql, params)): Promise<boolean> {
    return schoolId === null || (await q('SELECT 1 FROM app_schools WHERE id = $1 AND is_active', [schoolId])).length > 0;
  }

  async getByUsername(username: string, q: Q = (sql, params) => this.query(sql, params)): Promise<UserRow | null> {
    const rows = await q(`SELECT ${USER_COLUMNS} FROM app_users WHERE username = $1`, [username.trim().toLowerCase()]);
    return rows.length ? toUser(rows[0]) : null;
  }

  /** Giữ nguyên tên đăng nhập cho sẵn (đã đặt theo quy ước); trùng thì thêm số 2, 3, ... phía sau. Tên đăng nhập luôn lưu chữ thường. */
  async uniqueUsernameFrom(base: string, q: Q = (sql, params) => this.query(sql, params)): Promise<string> {
    return this.freeUsername(base, q);
  }

  /**
   * Tên còn trống trên toàn hệ thống (base, base2, ...). Dùng hàm SECURITY DEFINER app_free_username (migration 058) vì
   * trong phiên của quản trị trường RLS che tài khoản trường khác, kiểm tra bằng SELECT thường sẽ bỏ sót và gây lỗi trùng khóa.
   */
  async freeUsername(base: string, q: Q = (sql, params) => this.query(sql, params)): Promise<string> {
    const rows = await q('SELECT public.app_free_username($1) AS u', [base.trim().toLowerCase()]);
    return String(rows[0].u);
  }

  /** Tên đăng nhập kiểu cũ cho tài khoản tạo tay (gv.long.nv, long.nv; quản trị trường: qt.long.nv) */
  async uniqueUsername(fullName: string, role: Role, q: Q = (sql, params) => this.query(sql, params)): Promise<string> {
    const base = role === 'school_admin' ? `qt.${baseUsername(fullName, 'student')}` : role === 'root_admin' ? `ad.${baseUsername(fullName, 'student')}` : baseUsername(fullName, role);
    return this.freeUsername(base, q);
  }

  async createUser(
    u: { username: string; full_name: string; role: Role; class_name: string | null; password_hash: string; must_change_password: boolean } & UserProfile,
    q: Q = (sql, params) => this.query(sql, params),
  ): Promise<UserRow> {
    const username = u.username.trim().toLowerCase();
    if ((await q('SELECT 1 FROM app_users WHERE username = $1', [username])).length) throw new DuplicateUsername(username);
    const profile = PROFILE_FIELDS.map((f) => {
      const value = u[f];
      return value === undefined || value === '' ? (f === 'admin_level' ? 1 : f === 'self_registered' ? false : null) : value;
    });
    const rows = await q<Record<string, unknown>>(
      `INSERT INTO app_users (username, full_name, role, class_name, password_hash, must_change_password, is_active, created_at, search_text, ${PROFILE_FIELDS.join(', ')})
       VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8, ${PROFILE_FIELDS.map((_, i) => `$${i + 9}`).join(', ')}) RETURNING ${USER_COLUMNS}`,
      [
        username, u.full_name.trim(), u.role, u.class_name?.trim() || null, u.password_hash, u.must_change_password ? 1 : 0, nowIso(),
        searchText(u.full_name, username, u.user_code, u.email, u.class_name), ...profile,
      ],
    );
    return toUser(rows[0]);
  }

  async updateUser(id: number, fields: Partial<Record<(typeof UPDATABLE)[number], string | number | boolean | null>>, q: Q = (sql, params) => this.query(sql, params)): Promise<UserRow | null> {
    const allowed = Object.entries(fields).filter(([k, v]) => (UPDATABLE as readonly string[]).includes(k) && v !== undefined);
    if (allowed.length) {
      const sets = allowed.map(([k], i) => `${k} = $${i + 1}`);
      const active = allowed.findIndex(([k]) => k === 'is_active');
      if (active >= 0) sets.push(`token_version = token_version + CASE WHEN is_active <> $${active + 1} THEN 1 ELSE 0 END`);
      const values = allowed.map(([k, v]) => (k === 'is_active' ? (v ? 1 : 0) : v));
      await q(`UPDATE app_users SET ${sets.join(', ')} WHERE id = $${allowed.length + 1}`, [...values, id]);
      const u = await this.getById(id, q);
      if (u) await q('UPDATE app_users SET search_text = $1 WHERE id = $2', [searchText(u.full_name, u.username, u.user_code, u.email, u.class_name), id]);
    }
    return this.getById(id, q);
  }

  /** Khóa/mở khóa kèm lý do (HK.AD.023, HK.QT.019/030); khóa thu hồi mọi phiên đăng nhập */
  async setLocked(id: number, locked: boolean, reason: string | null, by: number, q: Q = (sql, params) => this.query(sql, params)): Promise<void> {
    await q(
      `UPDATE app_users SET is_active = $2, lock_reason = $3, locked_at = CASE WHEN $4 THEN now() ELSE NULL END, locked_by = CASE WHEN $4 THEN $5::integer ELSE NULL END,
         token_version = token_version + 1 WHERE id = $1`,
      [id, locked ? 0 : 1, locked ? reason : null, locked, by],
    );
  }

  /**
   * Đặt mật khẩu: chỉ lưu bản băm một chiều. Từ 08/12/2026 (migration 106, người dùng: "theo kiểu như bên Facebook") không ai xem được mật khẩu người dùng
   * tự đặt; mật khẩu tạm do quản trị cấp thì nơi cấp tự lưu bản mã hóa vào initial_password_enc (migration 060) cho tới khi người dùng đổi.
   */
  async setPassword(id: number, passwordHash: string, mustChange: boolean, q: Q = (sql, params) => this.query(sql, params)): Promise<void> {
    // mật khẩu mới (quản trị cấp mật khẩu tạm mới, người dùng đặt lại): cửa sổ đổi mật khẩu tạm lại hiện một lần dù trước đó đã bấm "Hủy" (01/01/2027)
    await q('UPDATE app_users SET password_hash = $1, must_change_password = $2, password_prompt_skipped_at = NULL, token_version = token_version + 1 WHERE id = $3', [passwordHash, mustChange ? 1 : 0, id]);
  }

  async touchLogin(id: number): Promise<void> {
    await this.query('UPDATE app_users SET last_login_at = $1 WHERE id = $2', [nowIso(), id]);
  }

  /**
   * Tài khoản đã "phát sinh dữ liệu"? Đã đăng nhập, có tiến độ học, đã thực hiện thao tác (nhật ký), hoặc là giáo viên được phân công lớp.
   * Dùng cho các chức năng "chỉ xóa khi chưa phát sinh dữ liệu" (HK.AD.025, HK.QT.021, HK.QT.032).
   */
  async accountHasData(id: number, q: Q = (sql, params) => this.query(sql, params)): Promise<string | null> {
    const rows = await q<{ logged_in: boolean; learned: boolean; acted: boolean; teaching: boolean }>(
      `SELECT (u.last_login_at IS NOT NULL) AS logged_in,
              EXISTS (SELECT 1 FROM app_progress p WHERE p.user_id = u.id AND (p.xp > 0 OR p.questions_answered > 0 OR p.lessons_completed > 0)) AS learned,
              EXISTS (SELECT 1 FROM app_audit_events a WHERE a.actor_id = u.id) AS acted,
              (EXISTS (SELECT 1 FROM app_class_teacher_assignments t WHERE t.teacher_id = u.id) OR EXISTS (SELECT 1 FROM app_classes c WHERE c.teacher_id = u.id)) AS teaching
       FROM app_users u WHERE u.id = $1`,
      [id],
    );
    const r = rows[0];
    if (!r) return null;
    if (r.teaching) return 'đang được phân công phụ trách lớp';
    if (r.learned) return 'đã có dữ liệu học tập';
    if (r.logged_in) return 'đã từng đăng nhập';
    if (r.acted) return 'đã có thao tác trong nhật ký';
    return null;
  }

  // ------------------------------------------------------------------ quên mật khẩu
  /** Tài khoản còn hoạt động, có email và đúng vai trò của trang; tìm theo tên đăng nhập, hoặc theo email nếu chỉ một tài khoản dùng email đó */
  async findForPasswordReset(identifier: string, roles: Role[]): Promise<UserRow | null> {
    const key = identifier.trim().toLowerCase();
    const rows = await this.query(
      `SELECT ${USER_COLUMNS} FROM app_users
       WHERE (username = $1 OR lower(email) = $1 OR lower(user_code) = $1 OR lower(recovery_email) = $1) AND role = ANY($2) AND is_active = 1 AND deleted_at IS NULL AND email IS NOT NULL`,
      [key, roles],
    );
    const users = rows.map(toUser);
    // trùng giữa email chính của tài khoản này và email khôi phục của tài khoản khác: ưu tiên email chính / mã người dùng
    const direct = users.filter((u) => u.email?.toLowerCase() === key || u.user_code?.toLowerCase() === key);
    return users.find((u) => u.username === key) ?? (users.length === 1 ? users[0] : direct.length === 1 ? direct[0] : null);
  }

  /** Lưu băm của mã đặt lại; mã chưa dùng trước đó của tài khoản hết hiệu lực, mã quá hạn từ hơn một ngày bị dọn */
  async createPasswordReset(userId: number, tokenHash: string, ttlMinutes: number): Promise<void> {
    await this.tx(async (q) => {
      await q("DELETE FROM app_password_resets WHERE expires_at < now() - interval '1 day'");
      await q('UPDATE app_password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
      await q("INSERT INTO app_password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, now() + ($3 || ' minutes')::interval)", [userId, tokenHash, String(ttlMinutes)]);
    });
  }

  /**
   * Kiểm tra mã OTP quên mật khẩu: lấy mã mới nhất còn hạn và chưa dùng của tài khoản. Sai thì tăng số lần thử (quá 5 lần mã bị vô hiệu,
   * vì OTP 6 chữ số dễ bị dò); đúng thì đánh dấu đã dùng. Trả về đúng/sai, không nêu lý do.
   */
  async consumePasswordOtp(userId: number, tokenHash: string): Promise<boolean> {
    return this.transaction(async (c) => {
      const row = (await c.query('SELECT id, token_hash, attempts FROM app_password_resets WHERE user_id = $1 AND used_at IS NULL AND expires_at > now() ORDER BY id DESC LIMIT 1 FOR UPDATE', [userId])).rows[0];
      if (!row || Number(row.attempts) >= 5) return false;
      if (row.token_hash !== tokenHash) {
        await c.query('UPDATE app_password_resets SET attempts = attempts + 1 WHERE id = $1', [row.id]);
        return false;
      }
      await c.query('UPDATE app_password_resets SET used_at = now() WHERE id = $1', [row.id]);
      return true;
    });
  }

  /**
   * Bước "nhập mã" của quên mật khẩu: kiểm tra OTP giống consumePasswordOtp (sai thì tăng số lần thử, quá 5 lần mã bị vô hiệu) nhưng khi đúng
   * chưa đánh dấu đã dùng, chỉ trả về số hiệu của mã để cấp phiếu đổi mật khẩu; mã được đánh dấu đã dùng ở bước đặt mật khẩu (consumePasswordReset).
   */
  async checkPasswordOtp(userId: number, tokenHash: string): Promise<number | null> {
    return this.transaction(async (c) => {
      const row = (await c.query('SELECT id, token_hash, attempts FROM app_password_resets WHERE user_id = $1 AND used_at IS NULL AND expires_at > now() ORDER BY id DESC LIMIT 1 FOR UPDATE', [userId])).rows[0];
      if (!row || Number(row.attempts) >= 5) return null;
      if (row.token_hash !== tokenHash) {
        await c.query('UPDATE app_password_resets SET attempts = attempts + 1 WHERE id = $1', [row.id]);
        return null;
      }
      return Number(row.id);
    });
  }

  /** Dùng mã đã được xác nhận ở bước nhập mã: chỉ thành công một lần và chỉ khi chưa có mã mới thay thế (yêu cầu mã mới làm mã cũ hết hiệu lực) */
  async consumePasswordReset(resetId: number, userId: number): Promise<boolean> {
    return (await this.query('UPDATE app_password_resets SET used_at = now() WHERE id = $1 AND user_id = $2 AND used_at IS NULL RETURNING id', [resetId, userId])).length > 0;
  }

  /** OTP đăng ký tự học (HK.HS.003): cùng cách kiểm tra như quên mật khẩu nhưng theo email, chưa có tài khoản */
  async createSignupOtp(email: string, otpHash: string, ttlMinutes: number): Promise<void> {
    await this.tx(async (q) => {
      await q("DELETE FROM app_signup_otps WHERE expires_at < now() - interval '1 day'");
      await q('UPDATE app_signup_otps SET used_at = now() WHERE lower(email) = $1 AND used_at IS NULL', [email]);
      await q("INSERT INTO app_signup_otps (email, otp_hash, expires_at) VALUES ($1, $2, now() + ($3 || ' minutes')::interval)", [email, otpHash, String(ttlMinutes)]);
    });
  }

  async consumeSignupOtp(email: string, otpHash: string, q?: Q): Promise<boolean> {
    const run = async (c: Q): Promise<boolean> => {
      const row = (await c('SELECT id, otp_hash, attempts FROM app_signup_otps WHERE lower(email) = $1 AND used_at IS NULL AND expires_at > now() ORDER BY id DESC LIMIT 1 FOR UPDATE', [email]))[0] as { id: number; otp_hash: string; attempts: number } | undefined;
      if (!row || Number(row.attempts) >= 5) return false;
      if (row.otp_hash !== otpHash) {
        await c('UPDATE app_signup_otps SET attempts = attempts + 1 WHERE id = $1', [row.id]);
        return false;
      }
      await c('UPDATE app_signup_otps SET used_at = now() WHERE id = $1', [row.id]);
      return true;
    };
    return q ? run(q) : this.tx(run);
  }

  /**
   * Xóa hẳn tài khoản (các bảng liên quan theo FK CASCADE/SET NULL). AccountService kiểm tra quyền/quy tắc trước khi gọi;
   * quản trị tổng dọn app_progress (bảng cũ không có FK) trong cùng giao dịch. Vai trò theo trường chỉ xóa tài khoản chưa dùng.
   */
  async deleteUser(id: number, q: Q = (sql, params) => this.query(sql, params)): Promise<void> {
    await q('DELETE FROM app_users WHERE id = $1', [id]);
  }
}

export { MigrationError };
