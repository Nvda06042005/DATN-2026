/** Migration runner (file SQL + PostgreSQL tạm). Không dùng dữ liệu thật. */
import { copyFileSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import { createDatabase, hasPostgres, sql } from './harness';
import type * as Migrator from '../src/database/migrator';
import { directoryEntry, directoryInfo, searchDirectory } from '../src/admin/school-directory';

const MIGRATIONS = resolve(__dirname, '..', '..', 'database', 'migrations');
const TOTAL = readdirSync(MIGRATIONS).filter((n) => n.endsWith('.sql')).length;
let m: typeof Migrator;
const temps: string[] = [];

function tempDir(copyMigrations = false): string {
  const dir = mkdtempSync(join(tmpdir(), 'dong_a_migration_files_'));
  temps.push(dir);
  if (copyMigrations) for (const f of readdirSync(MIGRATIONS).filter((n) => n.endsWith('.sql'))) copyFileSync(join(MIGRATIONS, f), join(dir, f));
  return dir;
}

beforeAll(async () => {
  process.env.DATABASE_URL = '';
  m = await import('../src/database/migrator');
});

afterAll(() => {
  for (const dir of temps) rmSync(dir, { recursive: true, force: true });
});

describe('file migration', () => {
  test('không đọc được UTF-8 thì báo MigrationError', () => {
    const dir = tempDir();
    writeFileSync(join(dir, '001_broken.sql'), Buffer.from([0xff]));
    expect(() => m.loadMigrations(dir)).toThrow(/Cannot read UTF-8/);
  });

  test('xuống dòng Windows và Linux cho cùng checksum', () => {
    const dir = tempDir();
    writeFileSync(join(dir, '001_first.sql'), 'SELECT 1;\r\n');
    const windows = m.loadMigrations(dir)[0].checksum;
    writeFileSync(join(dir, '001_first.sql'), 'SELECT 1;\n');
    expect(m.loadMigrations(dir)[0].checksum).toBe(windows);
  });

  test('từ chối trùng số thứ tự và file chỉ có comment', () => {
    const dup = tempDir();
    writeFileSync(join(dup, '001_first.sql'), 'SELECT 1;');
    writeFileSync(join(dup, '001_second.sql'), 'SELECT 2;');
    expect(() => m.loadMigrations(dup)).toThrow(/Duplicate/);
    const empty = tempDir();
    writeFileSync(join(empty, '001_empty.sql'), '-- TODO\n/* no statements */');
    expect(() => m.loadMigrations(empty)).toThrow(/no SQL/);
  });

  test('cấm tự mở/đóng transaction nhưng cho phép khối DO và chuỗi chứa COMMIT', () => {
    const dir = tempDir();
    for (const text of ['BEGIN; SELECT 1; COMMIT;', 'SELECT 1; COMMIT;', 'CREATE INDEX CONCURRENTLY idx ON x (id);', 'VACUUM;']) {
      writeFileSync(join(dir, '001_guard.sql'), text);
      expect(() => m.loadMigrations(dir)).toThrow(m.MigrationError);
    }
    writeFileSync(join(dir, '001_guard.sql'), "/* nested /* comment */ */ DO $body$ BEGIN PERFORM 1; END $body$; SELECT 'COMMIT;', E'\\\\';");
    expect(m.loadMigrations(dir)).toHaveLength(1);
  });

  test('lệnh check không cần CSDL và thấy đủ file migration, số thứ tự liên tục', async () => {
    const { main } = await import('../src/database/migrate.cli');
    const lines: string[] = [];
    const spy = jest.spyOn(console, 'log').mockImplementation((line: string) => void lines.push(line));
    try {
      expect(await main(['check'])).toBe(0);
    } finally {
      spy.mockRestore();
    }
    expect(lines.filter((l) => l.startsWith('OK '))).toHaveLength(TOTAL);
    expect(m.loadMigrations(MIGRATIONS).map((x) => x.version)).toEqual(Array.from({ length: TOTAL }, (_, i) => i + 1));
  });
});

(hasPostgres() ? describe : describe.skip)('PostgreSQL', () => {
  let url: string;
  let dir: string;
  let n = 0;
  const count = async (text: string) => Number((await sql<{ n: string }>(url, text))[0].n);

  beforeEach(async () => {
    n += 1;
    url = await createDatabase(`migration_${n}`);
    dir = tempDir(true);
  });

  test('status chỉ đọc, chạy lại không áp dụng lần hai, mọi bảng bật RLS', async () => {
    expect((await m.migrationStatus(url, dir)).every((s) => !s.applied)).toBe(true);
    expect((await sql(url, "SELECT to_regclass('public.app_schema_migrations') AS t"))[0].t).toBeNull();
    expect(await m.applyMigrations(url, dir)).toHaveLength(TOTAL);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    expect((await m.migrationStatus(url, dir)).every((s) => s.applied)).toBe(true);
    expect(await count('SELECT count(*) AS n FROM public.app_schema_migrations')).toBe(TOTAL);
    expect(await count("SELECT count(*) AS n FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity")).toBe(0);
    // Chính sách RLS theo trường chỉ dành cho vai trò dong_a_school_scope, không mở cho vai trò khác (kho lịch sử không có chính sách nào)
    expect(await count("SELECT count(*) AS n FROM pg_policies WHERE schemaname = 'public' AND NOT ('dong_a_school_scope' = ANY(roles) OR 'dong_a_workspace_scope' = ANY(roles))")).toBe(0);
    expect(await count("SELECT count(*) AS n FROM pg_policies WHERE schemaname = 'public' AND tablename LIKE 'hist\\_%' AND NOT ('dong_a_workspace_scope'=ANY(roles))")).toBe(0);
    expect(await count("SELECT count(*) AS n FROM pg_policies WHERE schemaname = 'public' AND tablename IN ('app_school_years', 'app_class_teachers') AND 'dong_a_school_scope'=ANY(roles)")).toBe(2);
  });

  test('054 giữ mã cũ/phân công cũ; chuyển lớp một giáo viên sang cả hai học kỳ, không tự chọn ở lớp nhiều giáo viên', async () => {
    for(const name of readdirSync(dir).filter(name=>/^\d+_.*\.sql$/.test(name)&&Number(name.split('_')[0])>54)) renameSync(join(dir,name),join(dir,`${name}.held`));
    const change=readdirSync(dir).find(name=>name.startsWith('054_'))!;
    renameSync(join(dir,change),join(dir,change+'.held'));
    await m.applyMigrations(url,dir);
    await sql(url,`INSERT INTO app_schools(id,school_code,name) VALUES(9531,'9531','Trường nâng cấp');
      INSERT INTO app_users(id,username,full_name,role,password_hash,school_id,user_code,created_at) VALUES
      (9531,'fixture-up-1','Giáo viên một','teacher','fixture-hash',9531,'MA-CU',now()),
      (9532,'fixture-up-2','Giáo viên hai','teacher','fixture-hash',9531,NULL,now());
      INSERT INTO app_classes(id,school_id,school_year,class_code,name,grade) VALUES
      (9531,9531,'2026-2027','7A1','7A1',7),(9532,9531,'2026-2027','7A2','7A2',7);
      INSERT INTO app_class_teachers(class_id,teacher_id) VALUES(9531,9531),(9532,9531),(9532,9532);`);
    renameSync(join(dir,change+'.held'),join(dir,change));
    expect(await m.applyMigrations(url,dir)).toEqual([change]);
    expect(await sql(url,'SELECT user_code FROM app_users WHERE id=9531')).toEqual([{user_code:'MA-CU'}]);
    expect((await sql<any>(url,'SELECT user_code FROM app_users WHERE id=9532'))[0].user_code).toMatch(/^GV\d{8}$/);
    expect(await sql(url,'SELECT class_code,name FROM app_classes WHERE id=9531')).toEqual([{class_code:'7A1',name:'7A1'}]);
    expect((await sql<any>(url,'SELECT registration_code FROM app_classes WHERE id=9531'))[0].registration_code).toMatch(/^LH\d{8}$/);
    expect(await sql(url,'SELECT semester,teacher_id FROM app_class_term_teachers WHERE class_id=9531 ORDER BY semester')).toEqual([{semester:1,teacher_id:9531},{semester:2,teacher_id:9531}]);
    expect(await sql(url,'SELECT * FROM app_class_term_teachers WHERE class_id=9532')).toEqual([]);
    expect(await count('SELECT count(*) AS n FROM app_class_teachers WHERE class_id IN(9531,9532)')).toBe(3);
    expect(await m.applyMigrations(url,dir)).toEqual([]);
  });

  test('052 thêm kho xóa một năm, giữ dữ liệu đang dùng và ngày xóa cũ của hội thoại ẩn, không mở quyền API', async () => {
    // giữ 052 và mọi migration sau nó: migration mới hơn không được chạy trước 052
    const later = readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 52);
    const change = later.find(name => name.startsWith('052_'))!;
    for (const file of later) renameSync(join(dir,file),join(dir,`${file}.held`));
    await m.applyMigrations(url,dir);
    // Mô phỏng default privileges trực tiếp của Supabase, không chỉ quyền qua PUBLIC.
    await sql(url, `DO $$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon;
      ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO anon;
      INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES(88001,'archive.fixture','Giữ tài khoản','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_ai_conversations(id,user_id,title,deleted_at) VALUES(88001,88001,'Đã ẩn',now()-interval '2 months'),(88002,88001,'Đang dùng',NULL);
      INSERT INTO hk_ai_messages(conversation_id,role,content) VALUES(88001,'assistant','Giữ nội dung hội thoại');`);
    const before = await sql(url, 'SELECT username,password_hash FROM app_users WHERE id=88001');
    renameSync(join(dir,`${change}.held`),join(dir,change));
    expect(await m.applyMigrations(url,dir)).toEqual([change]);
    expect(await sql(url, 'SELECT username,password_hash FROM app_users WHERE id=88001')).toEqual(before);
    const copied = await sql<any>(url, "SELECT actor_role,delete_kind,related_data,expires_at=deleted_at+interval '1 year' AS valid,deleted_at= (SELECT deleted_at FROM hk_ai_conversations WHERE id=88001) AS original_date FROM app_deleted_records");
    expect(copied).toHaveLength(1); expect(copied[0]).toMatchObject({ actor_role: 'system', delete_kind: 'legacy_soft_delete', valid: true, original_date: true });
    expect(copied[0].related_data.hk_ai_messages[0].content).toBe('Giữ nội dung hội thoại');
    expect(await sql(url, "SELECT has_table_privilege('anon','app_deleted_records','SELECT') AS read,has_function_privilege('anon','app_purge_deleted_records()','EXECUTE') AS purge,has_function_privilege('anon','app_install_delete_archives()','EXECUTE') AS install")).toEqual([{ read:false,purge:false,install:false }]);
    expect(await m.applyMigrations(url,dir)).toEqual([]);
    expect(await sql(url, 'SELECT count(*)::int AS n FROM app_deleted_records')).toEqual([{n:1}]);
    expect(await sql(url, 'SELECT id FROM hk_ai_conversations ORDER BY id')).toHaveLength(2);
    await sql(url, 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon; ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE SELECT,INSERT,UPDATE,DELETE ON TABLES FROM anon');
    for (const file of later.filter(file => file !== change)) renameSync(join(dir,`${file}.held`),join(dir,file));
  });

  test('042 thêm mã tham chiếu và bộ sinh mã, giữ nguyên trường và đường dẫn cũ', async () => {
    for (const name of readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) > 42)) renameSync(join(dir,name),join(dir,`${name}.held`));
    const change = readdirSync(dir).find(name => name.startsWith('042_'))!;
    renameSync(join(dir, change), join(dir, `${change}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, "INSERT INTO app_schools(id,school_code,name,region) VALUES(9901,'00000001','Trường giữ nguyên','Khu vực cũ')");
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toHaveLength(1);
    expect(await sql(url, 'SELECT school_code,name,region,directory_code FROM app_schools WHERE id=9901')).toEqual([{ school_code: '00000001', name: 'Trường giữ nguyên', region: 'Khu vực cũ', directory_code: null }]);
    expect(await sql(url, 'SELECT public.next_school_registration_code() AS code')).toEqual([{ code: '00000002' }]);
    expect(await sql(url, 'SELECT public.next_school_registration_code() AS code')).toEqual([{ code: '00000003' }]);
    expect(await count("SELECT count(*) AS n FROM information_schema.routine_privileges WHERE routine_schema='public' AND routine_name='next_school_registration_code' AND grantee='PUBLIC'")).toBe(0);
  });

  test('040 chỉ xóa sáu bảng quản trị nội dung cũ; giữ nguyên tài khoản, trường và kho đang dùng', async () => {
    // Kiểm tra riêng bước 040, không áp dụng các điều chỉnh dữ liệu tham chiếu ở phiên bản sau.
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) > 40)) {
      renameSync(join(dir, name), join(dir, `${name}.held`));
    }
    const removal = readdirSync(dir).find((name) => name.startsWith('040_'))!;
    renameSync(join(dir, removal), join(dir, `${removal}.held`));
    expect(await m.applyMigrations(url, dir)).toHaveLength(39);
    const obsolete = ['app_content_history', 'app_curriculum_nodes', 'app_question_bank', 'app_ai_sources', 'app_hero_cards', 'app_exp_rules'];
    await sql(url, `INSERT INTO app_schools(id,school_code,name) VALUES(9001,'9001','Trường được giữ lại');
      INSERT INTO app_users(id,username,full_name,role,password_hash,school_id,is_active,created_at)
      VALUES(9001,'migration.student','Học sinh kiểm thử','student','synthetic-hash',9001,1,'2026-11-06T00:00:00Z');`);
    const before = await sql<{ tab: string }>(url, "SELECT tablename AS tab FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
    const retained = before.map((r) => r.tab).filter((tab) => !obsolete.includes(tab) && tab !== 'app_schema_migrations');
    const snapshots = new Map<string, unknown>();
    // So sánh toàn bộ dòng của các bảng được giữ, không chỉ đếm dòng.
    const snapshot = (tab: string) => sql(url, `SELECT to_jsonb(t) AS row FROM public."${tab}" t ORDER BY to_jsonb(t)::text`);
    for (const tab of retained) snapshots.set(tab, await snapshot(tab));
    expect(obsolete.every((tab) => before.some((r) => r.tab === tab))).toBe(true);
    renameSync(join(dir, `${removal}.held`), join(dir, removal));
    expect(await m.applyMigrations(url, dir)).toEqual([removal]);
    const after = await sql<{ tab: string }>(url, "SELECT tablename AS tab FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
    expect(after.map((r) => r.tab)).toEqual(before.map((r) => r.tab).filter((tab) => !obsolete.includes(tab)));
    for (const tab of retained) expect(await snapshot(tab)).toEqual(snapshots.get(tab));
    expect(await m.applyMigrations(url, dir)).toEqual([]);
  });

  test('041 giữ chính sách chung đã có và FAQ tự sửa, cập nhật đúng hướng dẫn khởi tạo', async () => {
    for (const name of readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) > 41)) renameSync(join(dir,name),join(dir,`${name}.held`));
    const change=readdirSync(dir).find((name)=>name.startsWith('041_'))!;
    renameSync(join(dir,change),join(dir,`${change}.held`));
    expect(await m.applyMigrations(url,dir)).toHaveLength(40);
    await sql(url,"UPDATE hk_reco_settings SET max_items=2 WHERE id=1; INSERT INTO hk_faq(audience,category,question,answer) VALUES('student','Lớp học','Tôi thấy bài tập của lớp ở đâu?','Hướng dẫn riêng của quản trị');");
    renameSync(join(dir,`${change}.held`),join(dir,change));
    expect(await m.applyMigrations(url,dir)).toEqual([change]);
    expect((await sql(url,'SELECT id,max_items FROM hk_reco_settings'))).toEqual([{id:1,max_items:2}]);
    const answers=(await sql<{answer:string}>(url,"SELECT answer FROM hk_faq WHERE audience='student' AND question='Tôi thấy bài tập của lớp ở đâu?' ORDER BY id")).map((r)=>r.answer);
    expect(answers[0]).toContain('Kế hoạch học');
    expect(answers[0]).not.toContain('Gợi ý học tập');
    expect(answers[1]).toBe('Hướng dẫn riêng của quản trị');
  });

  test('046 (ảnh đại diện tải lên) nới ràng buộc avatar_url: nhận đường dẫn kho tệp, vẫn nhận liên kết https cũ, từ chối dạng khác; không đổi dữ liệu', async () => {
    const later = readdirSync(dir).find((name) => name.startsWith('046_'))!;
    const held = readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.slice(0, 3)) >= 46);
    for (const file of held) renameSync(join(dir, file), join(dir, `${file}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_schools(id,school_code,name) VALUES(9101,'9101','Trường thử 046');
      INSERT INTO app_users(id,username,full_name,role,password_hash,school_id,is_active,avatar_url,created_at)
      VALUES(9101,'cu.https','Dùng liên kết https','student','synthetic-hash',9101,1,'https://example.edu.vn/a.png','2026-11-06T00:00:00Z')`);
    // trước 046: đường dẫn kho tệp bị từ chối
    await expect(sql(url, "UPDATE app_users SET avatar_url = '/api/content/media/' || repeat('a', 32) WHERE id = 9101")).rejects.toThrow();
    renameSync(join(dir, `${later}.held`), join(dir, later));
    expect(await m.applyMigrations(url, dir)).toEqual([later]);
    expect(await sql(url, 'SELECT avatar_url FROM app_users WHERE id = 9101')).toEqual([{ avatar_url: 'https://example.edu.vn/a.png' }]);
    const defs = await sql<{ def: string }>(url, "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'public.app_users'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%avatar_url%'");
    expect(defs).toHaveLength(1);
    expect(defs[0].def).toMatch(/api\/content\/media/);
    await sql(url, "UPDATE app_users SET avatar_url = '/api/content/media/' || repeat('a', 32) WHERE id = 9101");
    await sql(url, 'UPDATE app_users SET avatar_url = NULL WHERE id = 9101');
    for (const bad of ["'http://khong-bao-mat.vn/a.png'", "'/api/content/media/abc'", "'/api/content/media/' || repeat('A', 32)", "'/api/khac/' || repeat('a', 32)", "'javascript:alert(1)'"]) {
      await expect(sql(url, `UPDATE app_users SET avatar_url = ${bad} WHERE id = 9101`)).rejects.toThrow();
    }
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    for (const file of held.filter(file => file !== later)) renameSync(join(dir, `${file}.held`), join(dir, file));
  });

  test('048 và 049 xóa các mục tham chiếu cũ đã sáp nhập, thêm trường mới hình thành sau sáp nhập, giữ trường đăng ký và mọi tài khoản', async () => {
    const held = readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 48);
    for (const file of held) renameSync(join(dir, file), join(dir, `${file}.held`));
    await m.applyMigrations(url, dir);
    const retired = searchDirectory('', 20000).flatMap(row => row.previous_codes ?? []);
    expect((await sql(url, 'SELECT code FROM app_school_directory WHERE code=$1', ['01020513'])).length).toBe(1);
    expect((await sql(url, 'SELECT code FROM app_school_directory WHERE code=$1', ['hn-dongocdu-2026'])).length).toBe(1);
    await sql(url, `INSERT INTO app_schools(id,school_code,directory_code,name,region) VALUES(9481,'9481','01020513','Trường đã đăng ký','Khu vực giữ lại');
      INSERT INTO app_users(id,username,full_name,role,password_hash,school_id,is_active,created_at)
      VALUES(9481,'fixture.retired','Tài khoản được giữ','student','synthetic-hash',9481,1,'2026-11-07T00:00:00Z');
      INSERT INTO app_schools(id,school_code,directory_code,name,region) VALUES(9482,'9482','79765508','THCS Cửu Long đã đăng ký','Khu vực giữ lại 2')`);
    expect((await sql(url, 'SELECT code FROM app_school_directory WHERE code=$1', ['79765508'])).length).toBe(1);
    const school = await sql(url, 'SELECT * FROM app_schools WHERE id=9481');
    const school2 = await sql(url, 'SELECT * FROM app_schools WHERE id=9482');
    const user = await sql(url, 'SELECT * FROM app_users WHERE id=9481');
    const assets = await count('SELECT count(*) AS n FROM app_school_logo_assets');
    // 048 xóa các mục cũ đã sáp nhập đến 06/11; 049 gỡ thêm các trường TP.HCM đã gộp (danh sách Dân trí) và thêm trường mới: sau cả hai, CSDL khớp danh mục trong mã nguồn
    const changes = held.filter(file => /^04[89]_/.test(file)).sort();
    expect(changes).toHaveLength(2);
    for (const file of changes) renameSync(join(dir, `${file}.held`), join(dir, file));
    expect(await m.applyMigrations(url, dir)).toEqual(changes);
    expect(await sql(url, 'SELECT code FROM app_school_directory WHERE code=ANY($1::text[])', [retired])).toEqual([]);
    // 049: THCS Cửu Long gộp vào THCS Phú Mỹ và các trường THCS khác đã gộp không còn trong danh mục; tên và mã cũ trỏ tới trường hiện tại
    const merged049 = ['79765508', '79760508', '79764510', '79776504', '79776512', '77751513', '77751503', '79760505', '79760507', '74725512', '74725508', '74718514', '74723513', '77754503', '77751506', '42445505', '42445504', '37374516', '37369510'];
    expect(await sql(url, 'SELECT code FROM app_school_directory WHERE code=ANY($1::text[])', [merged049])).toEqual([]);
    expect((await sql<{ previous_codes: string[] }>(url, "SELECT previous_codes FROM app_school_directory WHERE code='79765507'"))[0].previous_codes).toContain('79765508');
    expect((await sql(url, "SELECT name FROM app_school_directory WHERE code='hcm-tandinh-2026'"))[0]).toEqual({ name: 'Tiểu học - THCS Tân Định' });
    expect((await sql(url, "SELECT name, previous_codes FROM app_school_directory WHERE code='ht-thachha-2026'"))[0]).toEqual({ name: 'Trường THCS Thạch Hà', previous_codes: ['42445504', '42445505'] });
    expect(directoryEntry('79765508')?.code).toBe('79765507');
    expect(searchDirectory('Cửu Long Bình Thạnh').some(row => row.code === '79765508')).toBe(false);
    expect(await count('SELECT count(*) AS n FROM app_school_directory')).toBe(directoryInfo().schools);
    expect((await sql(url, 'SELECT name FROM app_school_directory WHERE code=$1', ['30297509']))[0]).toEqual({ name: 'Trường THCS Hoàng Diệu' });
    expect(await sql(url, 'SELECT * FROM app_schools WHERE id=9481')).toEqual(school);
    expect(await sql(url, 'SELECT * FROM app_schools WHERE id=9482')).toEqual(school2);
    expect(await sql(url, 'SELECT * FROM app_users WHERE id=9481')).toEqual(user);
    expect(await count('SELECT count(*) AS n FROM app_school_logo_assets')).toBe(assets);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    for (const file of held.filter(file => !changes.includes(file))) renameSync(join(dir, `${file}.held`), join(dir, file));
  });

  test('050 thêm học kỳ 1 và 2 vào năm học: năm học cũ giữ nguyên và chưa có học kỳ, CSDL chặn học kỳ sai', async () => {
    const held = readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 50);
    expect(held.some(name => name.startsWith('050_'))).toBe(true);
    for (const file of held) renameSync(join(dir, file), join(dir, `${file}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_schools(id,school_code,name,region) VALUES(9501,'9501','Trường có năm học cũ','Khu vực thử');
      INSERT INTO app_school_years(school_id,label,starts_on,ends_on,status) VALUES(9501,'2025-2026','2025-09-05','2026-05-31','active')`);
    const before = await sql(url, "SELECT id,label,starts_on,ends_on,status FROM app_school_years WHERE school_id=9501");
    expect(before).toHaveLength(1);
    const applied = held.filter(name => name.startsWith('050_'));
    for (const file of applied) renameSync(join(dir, `${file}.held`), join(dir, file));
    expect(await m.applyMigrations(url, dir)).toEqual(applied);
    // năm học đã có không đổi gì, bốn ngày học kỳ đều trống
    expect(await sql(url, "SELECT id,label,starts_on,ends_on,status FROM app_school_years WHERE school_id=9501")).toEqual(before);
    expect(await sql(url, "SELECT term1_starts_on,term1_ends_on,term2_starts_on,term2_ends_on FROM app_school_years WHERE school_id=9501")).toEqual([{ term1_starts_on: null, term1_ends_on: null, term2_starts_on: null, term2_ends_on: null }]);
    const insert = (terms: string) => sql(url, `INSERT INTO app_school_years(school_id,label,starts_on,ends_on,term1_starts_on,term1_ends_on,term2_starts_on,term2_ends_on) VALUES(9501,'2026-2027','2026-09-05','2027-05-31',${terms})`);
    await expect(insert("'2026-09-05',NULL,NULL,NULL")).rejects.toThrow(/app_school_years_terms_ok/);
    await expect(insert("'2026-09-05','2027-01-16','2027-01-10','2027-05-31'")).rejects.toThrow(/app_school_years_terms_ok/);
    await expect(insert("'2026-09-01','2027-01-16','2027-01-18','2027-05-31'")).rejects.toThrow(/app_school_years_terms_ok/);
    await insert("'2026-09-05','2027-01-16','2027-01-18','2027-05-31'");
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    for (const file of held.filter(file => !applied.includes(file))) renameSync(join(dir, `${file}.held`), join(dir, file));
  });

  test('051 bổ sung/sửa đúng mẫu khung cũ, giữ lịch riêng, trạng thái và dữ liệu; không mở quyền thực thi công khai', async () => {
    const held = readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 51);
    for (const file of held) renameSync(join(dir, file), join(dir, `${file}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_schools(id,school_code,name) VALUES(9511,'9511','Trường kiểm thử khung');
      INSERT INTO app_school_years(school_id,label,starts_on,ends_on,status,ended_at,term1_starts_on,term1_ends_on,term2_starts_on,term2_ends_on) VALUES
      (9511,'2025-2026','2025-09-05','2026-05-31','ended','2026-06-01',NULL,NULL,NULL,NULL),
      (9511,'2026-2027','2026-09-05','2027-05-31','planned',NULL,'2026-09-05','2027-01-16','2027-01-18','2027-05-31'),
      (9511,'2020-2021','2020-09-05','2021-05-31','planned',NULL,'2020-09-05','2021-01-16','2021-01-18','2021-05-31'),
      (9511,'2024-2025','2024-09-09','2025-05-28','active',NULL,'2024-09-09','2025-01-10','2025-01-13','2025-05-28')`);
    const before = await sql(url, 'SELECT id,label,status,ended_at FROM app_school_years WHERE school_id=9511 ORDER BY id');
    const custom = await sql<any>(url, "SELECT to_jsonb(y) AS row FROM app_school_years y WHERE school_id=9511 AND label='2024-2025'");
    const applied = held.filter(name => name.startsWith('051_'));
    expect(applied).toHaveLength(1);
    for (const file of applied) renameSync(join(dir, `${file}.held`), join(dir, file));
    expect(await m.applyMigrations(url, dir)).toEqual(applied);
    expect(await sql(url, 'SELECT id,label,status,ended_at FROM app_school_years WHERE school_id=9511 ORDER BY id')).toEqual(before);
    const years = (await sql<any>(url, 'SELECT to_jsonb(y) AS row FROM app_school_years y WHERE school_id=9511 ORDER BY label')).map(item => item.row);
    expect(years.find(y => y.label === '2025-2026')).toMatchObject({ calendar_mode: 'national', term1_ends_on: '2026-01-17', term2_ends_on: '2026-05-30' });
    expect(years.find(y => y.label === '2026-2027')).toMatchObject({ calendar_mode: 'national', term1_ends_on: '2027-01-17', term2_starts_on: '2027-01-18' });
    expect(years.find(y => y.label === '2020-2021')).toMatchObject({ calendar_mode: 'national', term1_ends_on: '2021-01-15', term2_ends_on: '2021-05-24' });
    expect(years.find(y => y.label === '2024-2025')).toEqual({ ...custom[0].row, calendar_mode: 'manual' });
    expect((await sql<any>(url, "SELECT public.school_year_framework('2029-2030') AS f"))[0].f).toMatchObject({ decision: '2308/QĐ-BGDĐT', term1_finish_before: '2030-01-18', term1_teaching_weeks: 18, term2_teaching_weeks: 17 });
    for (const invalid of ['invalid', '2019-2020', '2026-2028']) expect((await sql<any>(url, 'SELECT public.school_year_framework($1) AS f', [invalid]))[0].f).toBeNull();
    expect(await sql(url, "SELECT a.privilege_type FROM pg_proc p CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a WHERE p.oid='public.school_year_framework(text)'::regprocedure AND a.grantee=0 AND a.privilege_type='EXECUTE'")).toEqual([]);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    for (const file of held.filter(file => !applied.includes(file))) renameSync(join(dir, `${file}.held`), join(dir, file));
  });

  test('053 bỏ cột bộ môn của giáo viên: dữ liệu bộ môn cũ mất cùng cột, mọi cột và tài khoản khác giữ nguyên', async () => {
    const held = readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 53);
    expect(held.some(name => name.startsWith('053_'))).toBe(true);
    for (const file of held) renameSync(join(dir, file), join(dir, `${file}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_schools(id,school_code,name,region) VALUES(9531,'9531','Trường có giáo viên','Khu vực thử');
      INSERT INTO app_users(id,username,full_name,role,password_hash,school_id,is_active,created_at,subject,email) VALUES(9531,'gv.bomon','Giáo viên bộ môn cũ','teacher','synthetic-hash',9531,1,'2026-11-08T00:00:00Z','Địa lí','gv.bomon@example.edu.vn')`);
    expect((await sql(url, 'SELECT subject FROM app_users WHERE id = 9531'))[0]).toEqual({ subject: 'Địa lí' });
    const { subject, ...before } = (await sql(url, 'SELECT * FROM app_users WHERE id = 9531'))[0];
    expect(subject).toBe('Địa lí');
    const applied = held.filter(name => name.startsWith('053_'));
    for (const file of applied) renameSync(join(dir, `${file}.held`), join(dir, file));
    expect(await m.applyMigrations(url, dir)).toEqual(applied);
    expect(await sql(url, "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'app_users' AND column_name = 'subject'")).toEqual([]);
    expect((await sql(url, 'SELECT * FROM app_users WHERE id = 9531'))[0]).toEqual(before);
    await expect(sql(url, "UPDATE app_users SET subject = 'x' WHERE id = 9531")).rejects.toThrow(/subject/);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    for (const file of held.filter(file => !applied.includes(file))) renameSync(join(dir, `${file}.held`), join(dir, file));
  });

  test('073 thêm ngày kết thúc của trường: trường đã vô hiệu hóa lấy gần đúng từ nhật ký sửa trường, không có nhật ký thì để trống; trường đang hoạt động không có ngày kết thúc', async () => {
    const held = readdirSync(dir).filter(name => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 73);
    expect(held.some(name => name.startsWith('073_'))).toBe(true);
    for (const file of held) renameSync(join(dir, file), join(dir, `${file}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_schools(id,school_code,name,region,city,is_active) VALUES
        (9731,'00009731','Trường đã tắt có nhật ký','Phường Bến Thành','Thành phố Hồ Chí Minh',false),
        (9732,'00009732','Trường đã tắt không nhật ký',NULL,NULL,false),
        (9733,'00009733','Trường đang hoạt động','Quận 2','Thành phố Hồ Chí Minh',true);
      INSERT INTO app_audit_events(actor_name,actor_role,school_id,action,target_type,target_id,success,created_at) VALUES
        ('Quản trị thử','root_admin',9731,'PATCH /api/admin/schools/:id','school','9731',true,'2026-11-01T03:00:00Z'),
        ('Quản trị thử','root_admin',9731,'PATCH /api/admin/schools/:id','school','9731',true,'2026-11-05T03:00:00Z'),
        ('Quản trị thử','root_admin',9731,'PATCH /api/admin/schools/:id','school','9731',false,'2026-11-09T03:00:00Z'),
        ('Quản trị thử','root_admin',9733,'PATCH /api/admin/schools/:id','school','9733',true,'2026-11-06T03:00:00Z')`);
    const before = await sql(url, 'SELECT id,school_code,name,region,city,is_active FROM app_schools WHERE id IN (9731,9732,9733) ORDER BY id');
    const applied = held.filter(name => name.startsWith('073_'));
    for (const file of applied) renameSync(join(dir, `${file}.held`), join(dir, file));
    expect(await m.applyMigrations(url, dir)).toEqual(applied);
    expect(await sql(url, 'SELECT id,school_code,name,region,city,is_active FROM app_schools WHERE id IN (9731,9732,9733) ORDER BY id')).toEqual(before);
    const ended = await sql<{ id: number; deactivated_at: Date | null }>(url, 'SELECT id, deactivated_at FROM app_schools WHERE id IN (9731,9732,9733) ORDER BY id');
    expect(ended.map(r => [r.id, r.deactivated_at && new Date(r.deactivated_at).toISOString()])).toEqual([[9731, '2026-11-05T03:00:00.000Z'], [9732, null], [9733, null]]);
    // đang hoạt động thì không có ngày kết thúc
    await expect(sql(url, "UPDATE app_schools SET deactivated_at = now() WHERE id = 9733")).rejects.toThrow(/app_schools_deactivated_only_inactive/);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    for (const file of held.filter(file => !applied.includes(file))) renameSync(join(dir, `${file}.held`), join(dir, file));
  });

  test('giữ nguyên dữ liệu đã nhập và lịch sử _prisma_migrations', async () => {
    await sql(url, readFileSync(join(dir, '001_initial_postgres_schema.sql'), 'utf8'));
    await sql(url, `INSERT INTO public."User" (id, email, "passwordHash", "fullName", "updatedAt") VALUES ('legacy-id', 'fixture@example.invalid', 'fake-hash', 'Fixture', now())`);
    await sql(url, "INSERT INTO public._prisma_migrations (id, checksum, migration_name) VALUES ('fixture', 'original-checksum', 'original-import')");
    expect(await m.applyMigrations(url, dir)).toHaveLength(TOTAL);
    expect(await sql(url, 'SELECT id, email FROM public."User"')).toEqual([{ id: 'legacy-id', email: 'fixture@example.invalid' }]);
    expect(await sql(url, 'SELECT checksum FROM public._prisma_migrations')).toEqual([{ checksum: 'original-checksum' }]);
  });

  test('014 giữ nguyên lớp, giáo viên, học sinh hiện có: tạo năm học, mã tham gia (079: theo quy ước), bảng giáo viên–lớp', async () => {
    // Chỉ bản sao tạm của file từ 014 trở đi được dời đi (so bằng số: 100 trở lên không bắt đầu bằng 0); migration trong repo giữ nguyên
    const held = new Map<string, string>();
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql') && Number(x.split('_')[0]) >= 14)) {
      renameSync(join(dir, f), join(dir, `${f}.held`));
      held.set(f, `${f}.held`);
    }
    expect(await m.applyMigrations(url, dir)).toHaveLength(13);
    await sql(url, `
      INSERT INTO app_schools (id, school_code, name) VALUES (901, '0901', 'Trường cũ');
      INSERT INTO app_users (id, username, full_name, role, password_hash, school_id, created_at, is_active) VALUES
        (901, 'gv.cu', 'Giáo viên cũ', 'teacher', 'x', 901, '2025-01-01', 1), (902, 'hs.cu', 'Học sinh cũ', 'student', 'x', 901, '2025-01-01', 0);
      INSERT INTO app_classes (id, school_id, teacher_id, class_code, school_year, name, join_password_hash, status, grade) VALUES
        (901, 901, 901, '7A1', '2025-2026', 'Lớp 7A1', 'hash', 'APPROVED', 7), (902, 901, 901, '7A2', '2026-2027', 'Lớp 7A2', 'hash', 'APPROVED', 7), (903, 901, NULL, 'LAB', 'năm lạ', 'Lớp lạ', 'hash', 'PENDING', NULL);
      INSERT INTO app_class_members (class_id, user_id) VALUES (901, 902);`);
    for (const [f, h] of held) renameSync(join(dir, h), join(dir, f));
    expect(await m.applyMigrations(url, dir)).toHaveLength(TOTAL - 13);
    // Năm học nhận từ dữ liệu cũ; năm mới nhất đang hoạt động, năm trước đã kết thúc; năm viết sai định dạng bị bỏ qua, lớp đó giữ nguyên
    expect(await sql(url, 'SELECT label, status FROM app_school_years WHERE school_id = 901 ORDER BY label')).toEqual([{ label: '2025-2026', status: 'ended' }, { label: '2026-2027', status: 'active' }]);
    expect(await sql(url, 'SELECT c.id, y.label AS year FROM app_classes c LEFT JOIN app_school_years y ON y.id = c.year_id WHERE c.school_id = 901 ORDER BY c.id')).toEqual([
      { id: 901, year: '2025-2026' }, { id: 902, year: '2026-2027' }, { id: 903, year: null },
    ]);
    // 014 cấp mã 6 ký tự; 079 (19/11/2026, mã chỉ theo quy ước): lớp có giáo viên đổi sang DongA + lớp + giáo viên + HK + năm học, lớp chưa từng có giáo viên bỏ mã
    const codes = await sql<{ id: number; join_code: string | null }>(url, 'SELECT id, join_code FROM app_classes WHERE school_id = 901 ORDER BY id');
    expect(codes.map((c) => c.id)).toEqual([901, 902, 903]);
    expect(codes[0].join_code).toMatch(/^DongALop7A1[A-Za-z0-9]*HK[12]2025-2026$/);
    expect(codes[1].join_code).toMatch(/^DongALop7A2[A-Za-z0-9]*HK[12]2026-2027$/);
    expect(codes[2].join_code).toBeNull();
    expect(await sql(url, 'SELECT class_id, teacher_id FROM app_class_teachers ORDER BY class_id')).toEqual([{ class_id: 901, teacher_id: 901 }, { class_id: 902, teacher_id: 901 }]);
    // Dữ liệu cũ còn nguyên: lớp có mật khẩu gia nhập cũ, học sinh bị khóa vẫn bị khóa, thành viên lớp còn
    expect(await sql(url, 'SELECT is_active, lock_reason, admin_level FROM app_users WHERE id = 902')).toEqual([{ is_active: 0, lock_reason: null, admin_level: 1 }]);
    expect(await sql(url, 'SELECT user_id FROM app_class_members WHERE class_id = 901')).toEqual([{ user_id: 902 }]);
    expect((await sql(url, 'SELECT join_password_hash FROM app_classes WHERE id = 901'))[0]).toEqual({ join_password_hash: 'hash' });
    // Xóa giáo viên không còn kéo theo xóa lớp
    await sql(url, 'DELETE FROM app_users WHERE id = 901');
    expect(await count('SELECT count(*) AS n FROM app_classes WHERE school_id = 901')).toBe(3);
  });

  test('016 khởi tạo kho lịch sử ở trạng thái Nháp, có phiên bản 1 và liên kết', async () => {
    await m.applyMigrations(url, dir);
    expect(await sql(url, 'SELECT slug FROM hist_campaigns ORDER BY sort_order')).toEqual([{ slug: 'khang-chien-lan-1-1258' }, { slug: 'khang-chien-lan-2-1285' }, { slug: 'khang-chien-lan-3-1287-1288' }]);
    for (const table of ['hist_campaigns', 'hist_places', 'hist_figures', 'hist_events', 'hist_battles', 'hist_sources', 'hist_terms']) {
      expect(await count(`SELECT count(*) AS n FROM ${table} WHERE status <> 'draft'`)).toBe(0);
      expect(await count(`SELECT count(*) AS n FROM ${table}`)).toBeGreaterThan(0);
    }
    expect(await count('SELECT count(*) AS n FROM hist_versions')).toBe(await count("SELECT (SELECT count(*) FROM hist_campaigns) + (SELECT count(*) FROM hist_places) + (SELECT count(*) FROM hist_figures) + (SELECT count(*) FROM hist_events) + (SELECT count(*) FROM hist_battles) + (SELECT count(*) FROM hist_sources) + (SELECT count(*) FROM hist_terms) AS n"));
    expect(await count('SELECT count(*) AS n FROM hist_links')).toBeGreaterThan(20);
    expect(await sql(url, "SELECT b.slug AS battle, e.slug AS event, p.slug AS place FROM hist_battles b JOIN hist_events e ON e.id = b.event_id JOIN hist_places p ON p.id = b.place_id WHERE b.slug = 'bach-dang'")).toEqual([{ battle: 'bach-dang', event: 'dai-thang-bach-dang-1288', place: 'bach-dang' }]);
  });

  test('017–019 tạo ngân hàng câu hỏi, hành trình học và nội dung học mẫu ở trạng thái Nháp; mọi câu hỏi mẫu qua kiểm tra cấu trúc của máy chủ', async () => {
    await m.applyMigrations(url, dir);
    expect(await count("SELECT count(*) AS n FROM hk_questions WHERE scope = 'system' AND school_id IS NULL")).toBe(27);
    expect(await count('SELECT count(*) AS n FROM hk_question_versions')).toBe(27);
    expect(await count('SELECT count(*) AS n FROM hk_quizzes')).toBe(9);
    expect(await count('SELECT count(*) AS n FROM hk_quiz_questions')).toBe(40);
    expect(await count("SELECT count(*) AS n FROM hk_lessons WHERE status = 'draft'")).toBe(3);
    expect(await count("SELECT count(*) AS n FROM hk_lessons WHERE status <> 'draft'")).toBe(0);
    expect(await count("SELECT count(*) AS n FROM hk_lesson_checks")).toBe(3);
    expect(await count("SELECT count(*) AS n FROM hk_journeys WHERE scope = 'system' AND status = 'draft' AND NOT is_default")).toBe(3);
    // 14 nút của migration 019 + 15 nút lộ trình dạng đường đi của migration 027 (nghe kể chuyện, luyện tập, rương, kiểm tra cuối cửa)
    expect(await count('SELECT count(*) AS n FROM hk_nodes')).toBe(29);
    expect(await count("SELECT count(*) AS n FROM hk_nodes WHERE kind = 'final' AND pass_percent = 70")).toBe(3);
    expect(await count('SELECT count(*) AS n FROM hk_node_unlocks')).toBe(1);
    expect(await count('SELECT count(*) AS n FROM hk_question_links')).toBeGreaterThan(30);
    expect(await sql(url, "SELECT j.campaign_id, (SELECT kind FROM hk_nodes n WHERE n.journey_id = j.id ORDER BY position DESC LIMIT 1) AS last FROM hk_journeys j ORDER BY j.campaign_id")).toHaveLength(3);
    const { normalizeData } = await import('../src/content/questions');
    const { normalizeBlocks } = await import('../src/content/lesson.service');
    for (const q of await sql<{ id: number; qtype: never; prompt: string; data: Record<string, unknown> }>(url, 'SELECT id, qtype, prompt, data FROM hk_questions')) {
      expect(() => normalizeData(q.qtype, q.data, q.prompt)).not.toThrow();
      expect(normalizeData(q.qtype, q.data, q.prompt)).toEqual(q.data);
    }
    for (const l of await sql<{ blocks: unknown[] }>(url, 'SELECT blocks FROM hk_lessons')) expect(normalizeBlocks(l.blocks)).toEqual(l.blocks);
    // Mỗi bộ đề có ít nhất 3 câu; bộ đề Quyết chiến có đủ nhiều dạng câu hỏi
    expect(await count('SELECT count(*) AS n FROM (SELECT quiz_id FROM hk_quiz_questions GROUP BY quiz_id HAVING count(*) < 3) x')).toBe(0);
    expect(await count("SELECT count(DISTINCT t.qtype) AS n FROM hk_quiz_questions qq JOIN hk_questions t ON t.id = qq.question_id JOIN hk_quizzes z ON z.id = qq.quiz_id WHERE z.title LIKE 'Quyết chiến%'")).toBe(6);
    // Chạy lại không nhân đôi
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
  });

  test('020–021 tạo bảng trò chơi hóa và nội dung khởi tạo: cấp độ tăng dần, ba lớp nhân vật, huy hiệu có điều kiện hợp lệ, thẻ gắn nhân vật lịch sử', async () => {
    await m.applyMigrations(url, dir);
    expect(await sql(url, 'SELECT level, xp_required FROM hk_levels ORDER BY level')).toEqual([0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200].map((xp, i) => ({ level: i + 1, xp_required: xp })));
    expect((await sql<{ code: string }>(url, 'SELECT code FROM hk_character_classes ORDER BY sort_order')).map((r) => r.code)).toEqual(['tuong_quan', 'quan_su', 'luong_y']);
    expect(await count('SELECT count(*) AS n FROM hk_shop_items')).toBe(30); // 14 (021) + 5 vũ khí (086) + 6 bảo vật (087) + Phục hồi chuỗi (104) + 4 trang phục thời Trần (110)
    expect(await count("SELECT count(*) AS n FROM hk_shop_items WHERE kind IN ('outfit', 'weapon', 'banner') AND price = 0 AND min_level = 1")).toBe(3); // mỗi loại một đồ mặc định miễn phí
    expect(await count('SELECT count(*) AS n FROM hk_quest_templates')).toBe(22); // 8 (021) + 2 (083 của main, tắt ở 090) + 12 (089)
    expect(await count("SELECT count(*) AS n FROM hk_quest_templates WHERE period = 'daily'")).toBe(12);
    expect(await count("SELECT count(*) AS n FROM hk_quest_templates WHERE period = 'daily' AND is_active")).toBe(10); // 090 mở lại mẫu 021, tắt hai mẫu của main
    expect(await count('SELECT count(*) AS n FROM hk_badges WHERE rule IS NOT NULL')).toBe(15); // 12 (021) + 3 (087)
    expect(await count("SELECT count(*) AS n FROM hk_badges WHERE rule->>'type' = 'campaign_complete' AND (rule->>'campaign_id') IS NOT NULL")).toBe(3);
    expect(await count('SELECT count(*) AS n FROM hk_cards')).toBe(17); // 13 thẻ tướng (021) + 4 thẻ chiến thuật (029)
    expect(await count("SELECT count(*) AS n FROM hk_cards WHERE figure_id IS NULL AND kind = 'general'")).toBe(0); // thẻ tướng đều gắn nhân vật; thẻ chiến thuật (029) gắn sự kiện nên không có nhân vật
    expect(await sql(url, "SELECT rarity, count(*)::int AS n FROM hk_cards GROUP BY rarity ORDER BY rarity")).toEqual([{ rarity: 'common', n: 6 }, { rarity: 'epic', n: 4 }, { rarity: 'legendary', n: 2 }, { rarity: 'rare', n: 5 }]); // 029: hai thẻ tướng lên Sử thi và bốn thẻ chiến thuật
    expect(await count('SELECT count(*) AS n FROM hk_players')).toBe(0); // không tạo dữ liệu người chơi
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
  });

  test('022–023 tạo bảng mô phỏng trận đánh và mini-game; kịch bản và tham số khởi tạo hợp lệ theo engine; tất cả ở trạng thái Nháp', async () => {
    await m.applyMigrations(url, dir);
    const { normalizeScenario, normalizeMinigame } = await import('../src/battle/engine');
    expect(await count('SELECT count(*) AS n FROM hk_scenarios')).toBe(6);
    expect(await count("SELECT count(*) AS n FROM hk_scenarios WHERE status <> 'draft'")).toBe(0);
    expect((await sql<{ slug: string }>(url, 'SELECT b.slug FROM hk_scenarios s JOIN hist_battles b ON b.id = s.battle_id ORDER BY b.sort_order')).map((r) => r.slug)).toEqual(['dong-bo-dau', 'ham-tu', 'chuong-duong', 'tay-ket', 'van-don', 'bach-dang']);
    for (const row of await sql<{ content: unknown }>(url, 'SELECT content FROM hk_scenarios')) expect(normalizeScenario(row.content)).toEqual(row.content);
    expect(await count('SELECT count(*) AS n FROM hk_minigames')).toBe(4);
    expect(await count("SELECT count(*) AS n FROM hk_minigames WHERE status <> 'draft'")).toBe(0);
    for (const row of await sql<{ kind: 'match' | 'timeline' | 'crossword'; params: unknown }>(url, 'SELECT kind, params FROM hk_minigames')) expect(normalizeMinigame(row.kind, row.params)).toEqual(row.params);
    expect(await count('SELECT count(*) AS n FROM hk_game_runs')).toBe(0); // không tạo dữ liệu lượt chơi
    // điểm và vàng nhận thêm lý do mới nhưng vẫn từ chối lý do lạ
    await expect(sql(url, "INSERT INTO hk_points (user_id, points, reason, ref_key) VALUES (1, 1, 'khong-co', 'x')")).rejects.toThrow();
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
  });

  test('024 tạo bảng lớp học (đội, bài tập, bài nộp, thưởng/phạt, mục tiêu, yêu cầu rời lớp, kỹ năng, đường nối nút) có RLS; không tạo dữ liệu người dùng', async () => {
    await m.applyMigrations(url, dir);
    const tables = ['hk_teams', 'hk_team_members', 'hk_leave_requests', 'hk_adjustments', 'hk_class_goals', 'hk_assignments', 'hk_submissions', 'hk_skill_uses', 'hk_node_edges'];
    const rows = await sql<{ relname: string; rowsecurity: boolean }>(url, "SELECT c.relname, c.relrowsecurity AS rowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = ANY($1) ORDER BY c.relname", [tables]);
    expect(rows.map((r) => r.relname)).toEqual([...tables].sort());
    expect(rows.every((r) => r.rowsecurity)).toBe(true);
    for (const table of tables) expect(await count(`SELECT count(*) AS n FROM public.${table}`)).toBe(0);
    // điểm: giáo viên được trừ điểm nhưng không ghi dòng 0; lý do mới được chấp nhận
    const defs = (await sql<{ def: string }>(url, "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname IN ('hk_points_reason_check', 'hk_gold_ledger_reason_check', 'hk_points_points_check', 'hk_attempts_mode_check')")).map((r) => r.def).join(' ');
    expect(defs).toMatch(/'teacher'/);
    expect(defs).toMatch(/'assignment'/);
    expect(defs).toMatch(/points <> 0/);
    // lịch giao hành trình: kết thúc phải sau bắt đầu; nút mới có cột vị trí, điều kiện, thưởng
    expect(await count("SELECT count(*) AS n FROM information_schema.columns WHERE table_name = 'hk_nodes' AND column_name IN ('pos_x', 'pos_y', 'opens_at', 'min_percent', 'min_stars', 'reward_gold', 'reward_card_id', 'reward_badge_id')")).toBe(8);
    expect(await count("SELECT count(*) AS n FROM pg_constraint WHERE conname = 'hk_class_journeys_window_check'")).toBe(1);
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
  });

  test('nâng từ schema 24 giữ tài khoản, điểm, vàng và nút cũ; migration mới chỉ chạy một lần', async () => {
    const held = readdirSync(dir).filter((name) => name.endsWith('.sql') && Number(name.slice(0, 3)) > 24);
    for (const name of held) renameSync(join(dir, name), join(dir, `${name}.pending`));
    expect(await m.applyMigrations(url, dir)).toHaveLength(24);
    await sql(url, `INSERT INTO public.app_users (id, username, full_name, role, password_hash, created_at)
      VALUES (991, 'upgrade-fixture', 'Upgrade fixture', 'student', 'fake-test-hash', '2026-11-01');
      INSERT INTO public.hk_players (user_id, xp, gold, hearts) VALUES (991, 105, 37, 3);
      INSERT INTO public.hk_points (user_id, points, reason, ref_key) VALUES (991, -5, 'teacher', 'upgrade-fixture');`);
    const oldNodes = await sql(url, 'SELECT id, title, kind FROM public.hk_nodes ORDER BY id');
    for (const name of held) renameSync(join(dir, `${name}.pending`), join(dir, name));
    expect(await m.applyMigrations(url, dir)).toHaveLength(TOTAL - 24);
    expect(await sql(url, 'SELECT username, full_name FROM public.app_users WHERE id = 991')).toEqual([{ username: 'upgrade-fixture', full_name: 'Upgrade fixture' }]);
    expect(await sql(url, 'SELECT xp, gold, hearts, binh_thu FROM public.hk_players WHERE user_id = 991')).toEqual([{ xp: 105, gold: 37, hearts: 3, binh_thu: 0 }]);
    expect(await sql(url, 'SELECT points, reason, ref_key FROM public.hk_points WHERE user_id = 991')).toEqual([{ points: -5, reason: 'teacher', ref_key: 'upgrade-fixture' }]);
    expect(await sql(url, 'SELECT id, title, kind FROM public.hk_nodes ORDER BY id')).toEqual(expect.arrayContaining(oldNodes));
    expect(await count('SELECT max(version) AS n FROM public.app_schema_migrations')).toBe(TOTAL);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
  });

  test('025 tạo bảng thi đấu trực tiếp (phòng, người chơi, câu trả lời) có RLS; mã PIN chỉ duy nhất giữa các phòng chưa kết thúc; thêm lý do điểm "live"', async () => {
    await m.applyMigrations(url, dir);
    const tables = ['hk_live_rooms', 'hk_live_players', 'hk_live_answers'];
    const rows = await sql<{ relname: string; rowsecurity: boolean }>(url, "SELECT c.relname, c.relrowsecurity AS rowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = ANY($1) ORDER BY c.relname", [tables]);
    expect(rows.map((r) => r.relname)).toEqual([...tables].sort());
    expect(rows.every((r) => r.rowsecurity)).toBe(true);
    for (const table of tables) expect(await count(`SELECT count(*) AS n FROM public.${table}`)).toBe(0);
    const defs = (await sql<{ def: string }>(url, "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'hk_points_reason_check'")).map((r) => r.def).join(' ');
    expect(defs).toMatch(/'live'/);
    expect(defs).toMatch(/'teacher'/); // giữ nguyên các lý do cũ
    const idx = (await sql<{ indexdef: string }>(url, "SELECT indexdef FROM pg_indexes WHERE indexname = 'hk_live_rooms_pin_open'"))[0].indexdef;
    expect(idx).toMatch(/UNIQUE/);
    expect(idx).toMatch(/WHERE/);
    expect(await count("SELECT count(*) AS n FROM pg_indexes WHERE indexname = 'hk_live_players_nickname'")).toBe(1);
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
  });

  test('026–027 thêm Cửa, bốn loại nút mới, Binh thư (có RLS); chia ba hành trình mẫu thành các Cửa mà không đổi trạng thái Nháp hay làm mất nút cũ', async () => {
    await m.applyMigrations(url, dir);
    for (const table of ['hk_gates', 'hk_binh_thu_ledger']) {
      expect((await sql<{ rowsecurity: boolean }>(url, "SELECT c.relrowsecurity AS rowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = $1", [table]))[0].rowsecurity).toBe(true);
    }
    const kinds = (await sql<{ def: string }>(url, "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'hk_nodes_kind_check'"))[0].def;
    for (const kind of ['practice', 'listen', 'chest', 'gate_test', 'final']) expect(kinds).toContain(`'${kind}'`);
    // Hành trình mẫu: vẫn là bản nháp, mỗi hành trình có đúng 2 Cửa, nút cũ còn nguyên, nút Quyết chiến vẫn ở cuối
    const journeys = await sql<{ id: number; status: string; gates: string; nodes: string; last: string }>(
      url, `SELECT j.id, j.status, (SELECT count(*) FROM public.hk_gates g WHERE g.journey_id = j.id) AS gates, (SELECT count(*) FROM public.hk_nodes n WHERE n.journey_id = j.id) AS nodes,
              (SELECT n.kind FROM public.hk_nodes n WHERE n.journey_id = j.id ORDER BY n.position DESC LIMIT 1) AS last FROM public.hk_journeys j WHERE j.scope = 'system' ORDER BY j.id`);
    expect(journeys).toHaveLength(3);
    for (const j of journeys) {
      expect(j.status).toBe('draft');
      expect(Number(j.gates)).toBe(2);
      expect(j.last).toBe('final');
    }
    expect(journeys.map((j) => Number(j.nodes))).toEqual([9, 11, 9]);
    // Vị trí liên tục từ 1 và mọi nút của hành trình có Cửa
    expect(await count("SELECT count(*) AS n FROM (SELECT journey_id, count(*) AS c, max(position) AS mx, min(position) AS mn FROM public.hk_nodes GROUP BY journey_id) x WHERE c <> mx OR mn <> 1")).toBe(0);
    expect(await count('SELECT count(*) AS n FROM public.hk_nodes WHERE gate_id IS NULL')).toBe(0);
    // Chạy lại không nhân đôi nút (migration chỉ động vào hành trình chưa chia Cửa)
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
    expect(await count('SELECT count(*) AS n FROM public.hk_gates')).toBe(6);
  });

  test('028–029 tạo bảng game thẻ tướng (có RLS) và nội dung khởi tạo ở trạng thái Nháp: thẻ Sử thi và thẻ chiến thuật, chiêu thức, 6 màn chơi, 3 bản đồ hành quân, hội thoại, chỉ huy', async () => {
    await m.applyMigrations(url, dir);
    const tables = ['hk_card_fragments', 'hk_card_moves', 'hk_formations', 'hk_commanders', 'hk_commanders_seen', 'hk_stages', 'hk_war_battles', 'hk_stage_progress', 'hk_march_maps', 'hk_march_points',
      'hk_march_edges', 'hk_dialogs', 'hk_march_state', 'hk_march_visits', 'hk_dialog_log', 'hk_game_assets', 'hk_war_play'];
    expect(await count(`SELECT count(*) AS n FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = ANY(ARRAY[${tables.map((t) => `'${t}'`).join(',')}]) AND c.relrowsecurity`)).toBe(tables.length);
    expect((await sql<{ def: string }>(url, "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'hk_cards_rarity_check'"))[0].def).toContain("'epic'");
    expect(await count("SELECT count(*) AS n FROM hk_cards WHERE kind = 'tactic' AND tactic IS NOT NULL")).toBe(4);
    expect(await count("SELECT count(*) AS n FROM hk_cards WHERE rarity = 'epic'")).toBe(4);
    expect(await count("SELECT count(*) AS n FROM hk_cards WHERE kind = 'general' AND branch IS NOT NULL")).toBe(13);
    expect(await count('SELECT count(*) AS n FROM hk_card_moves')).toBe(31);
    expect(await count('SELECT count(*) AS n FROM hk_commanders')).toBe(5);
    expect(await count("SELECT count(*) AS n FROM hk_stages WHERE status = 'draft'")).toBe(6);
    expect(await count("SELECT count(*) AS n FROM hk_march_maps WHERE status = 'draft'")).toBe(3);
    expect((await sql<{ n: string }>(url, 'SELECT count(*) AS n FROM hk_march_points GROUP BY map_id ORDER BY map_id')).map((r) => Number(r.n))).toEqual([6, 8, 6]);
    expect(await count("SELECT count(*) AS n FROM hk_dialogs WHERE status = 'draft'")).toBe(6);
    // mọi điểm trận đánh trỏ tới một màn chơi có thật và mọi điểm có đường nối
    expect(await count("SELECT count(*) AS n FROM hk_march_points p WHERE p.kind = 'battle' AND NOT EXISTS (SELECT 1 FROM hk_stages s WHERE s.id = (p.payload->>'stage_id')::int)")).toBe(0);
    expect(await count('SELECT count(*) AS n FROM hk_march_points p WHERE NOT EXISTS (SELECT 1 FROM hk_march_edges e WHERE e.from_point = p.id OR e.to_point = p.id)')).toBe(0);
    for (const col of ['war_enabled', 'war_grades', 'war_from', 'war_to', 'war_minutes']) expect(await count(`SELECT count(*) AS n FROM information_schema.columns WHERE table_name = 'hk_school_settings' AND column_name = '${col}'`)).toBe(1);
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
    expect(await count('SELECT count(*) AS n FROM hk_card_moves')).toBe(31); // dữ liệu khởi tạo không nhân đôi
  });

  test('030 tạo bảng AI Tutor (có RLS), cấu hình mặc định một dòng và không lưu khóa API dạng rõ', async () => {
    await m.applyMigrations(url, dir);
    const tables = ['hk_ai_settings', 'hk_ai_school_limits', 'hk_ai_docs', 'hk_ai_chunks', 'hk_ai_conversations', 'hk_ai_messages', 'hk_ai_reports'];
    expect(await count(`SELECT count(*) AS n FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = ANY(ARRAY[${tables.map((t) => `'${t}'`).join(',')}]) AND c.relrowsecurity`)).toBe(tables.length);
    expect(await count('SELECT count(*) AS n FROM hk_ai_settings')).toBe(1);
    expect(await count("SELECT count(*) AS n FROM hk_ai_settings WHERE provider = 'none' AND api_key_enc IS NULL AND length(system_prompt) > 100")).toBe(1);
    await expect(sql(url, "INSERT INTO public.hk_ai_settings (id, system_prompt, refusal_message) VALUES (2, repeat('x', 30), repeat('y', 10))")).rejects.toThrow(); // chỉ một dòng cấu hình
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
    expect(await count('SELECT count(*) AS n FROM hk_ai_settings')).toBe(1);
  });

  test('031–034 (Sprint 10–12) tạo bảng gợi ý, nền tảng, khảo sát và nghiên cứu đều có RLS; dữ liệu khởi tạo đúng; giữ nguyên nhật ký đăng nhập cũ', async () => {
    await m.applyMigrations(url, dir);
    const tables = ['hk_reco_settings', 'hk_recommendations', 'hk_feedback_mails', 'hk_user_prefs', 'hk_broadcasts', 'hk_support_tickets', 'hk_support_messages', 'hk_faq', 'hk_system_settings', 'hk_feature_flags',
      'hk_message_templates', 'hk_permission_features', 'hk_permissions', 'hk_two_factor', 'hk_two_factor_codes', 'hk_error_log', 'hk_job_heartbeats', 'hk_backups', 'hk_survey_templates', 'hk_surveys',
      'hk_survey_responses', 'hk_experiment_groups', 'hk_experiment_classes'];
    expect(await count(`SELECT count(*) AS n FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = ANY(ARRAY[${tables.map((t) => `'${t}'`).join(',')}]) AND c.relrowsecurity`)).toBe(tables.length);
    // ma trận phân quyền theo đặc tả: 38 nhóm × 4 vai trò, 8 tính năng đã nối, quyền gốc trùng quyền hiện hành
    expect(await count('SELECT count(*) AS n FROM hk_permission_features')).toBe(38);
    expect(await count('SELECT count(*) AS n FROM hk_permissions')).toBe(152);
    expect(await count('SELECT count(*) AS n FROM hk_permission_features WHERE enforced')).toBe(8);
    expect(await count('SELECT count(*) AS n FROM hk_permissions WHERE allowed <> baseline')).toBe(0);
    expect(await count("SELECT count(*) AS n FROM hk_permissions WHERE feature_key = 'reports' AND allowed")).toBe(3);
    expect(await count('SELECT count(*) AS n FROM hk_feature_flags WHERE enabled')).toBe(8);
    expect(await count('SELECT count(*) AS n FROM hk_system_settings')).toBe(1);
    expect(await count("SELECT count(*) AS n FROM hk_system_settings WHERE language = 'vi' AND timezone = 'Asia/Ho_Chi_Minh' AND rate_ip_per_min IS NULL AND backup_enabled")).toBe(1);
    await expect(sql(url, "INSERT INTO public.hk_system_settings (id) VALUES (2)")).rejects.toThrow(); // chỉ một dòng cấu hình
    expect(await count('SELECT count(*) AS n FROM hk_reco_settings')).toBe(1);
    expect(await count("SELECT count(DISTINCT audience) AS n FROM hk_faq")).toBe(4);
    // các migration sau ẩn câu đã cũ (114: Duyệt nội dung, 116: Giao bài tập, 117: Hành trình học), không xóa dòng
    expect(await count('SELECT count(*) AS n FROM hk_faq WHERE is_published')).toBeGreaterThanOrEqual(28);
    expect(await count('SELECT count(*) AS n FROM hk_survey_templates WHERE is_active')).toBe(3);
    expect(await count("SELECT count(*) AS n FROM hk_survey_templates WHERE jsonb_array_length(questions) >= 7")).toBe(3);
    expect(await count('SELECT count(*) AS n FROM hk_message_templates')).toBe(0); // mẫu thư mặc định nằm trong mã nguồn
    for (const bad of ["INSERT INTO hk_faq (audience, category, question, answer, image_url) VALUES ('all', 'x', 'Câu hỏi hợp lệ?', 'Trả lời hợp lệ', 'http://khong-bao-mat.vn/a.png')",
      "INSERT INTO hk_support_tickets (user_id, role, category, subject, body) VALUES (1, 'student', 'khac', 'Tiêu đề', 'Nội dung đủ dài')",
      "INSERT INTO hk_survey_templates (title, audience, questions) VALUES ('Mẫu rỗng', 'student', '[]')",
      "INSERT INTO hk_experiment_groups (name) VALUES ('x')"]) await expect(sql(url, bad)).rejects.toThrow();
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
    expect(await count('SELECT count(*) AS n FROM hk_permissions')).toBe(152); // dữ liệu khởi tạo không nhân đôi
  });

  test('037 (giải đấu cấu hình số hạng) nới ràng buộc hạng lên 0–9, mỗi cột còn đúng một ràng buộc và chạy lại không đổi gì', async () => {
    await m.applyMigrations(url, dir);
    for (const [table, col] of [['hk_players', 'league_tier'], ['hk_league_members', 'tier']]) {
      const defs = await sql<{ def: string }>(url, `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'public.${table}'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%${col}%'`);
      expect(defs).toHaveLength(1);
      expect(defs[0].def).toMatch(/<= 9/);
      expect(defs[0].def).not.toMatch(/<= 3/);
    }
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
  });

  test('038 (bình chọn, video và nhạc tải lên) nới ràng buộc loại câu hỏi, video câu hỏi và kho tệp; mỗi cột còn đúng một ràng buộc; chạy lại không đổi gì', async () => {
    await m.applyMigrations(url, dir);
    const one = async (table: string, like: string): Promise<string> => {
      const defs = await sql<{ def: string }>(url, `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'public.${table}'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%${like}%'`);
      expect(defs).toHaveLength(1);
      return defs[0].def;
    };
    expect(await one('hk_questions', 'qtype')).toMatch(/'poll'/);
    expect(await one('hk_questions', 'video_url')).toMatch(/api\/content\/media/);
    expect(await one('hk_media', 'audio/ogg')).toMatch(/video\/mp4.*video\/webm.*audio\/mpeg.*audio\/ogg/);
    expect(await one('hk_media', '8388608')).toMatch(/size_bytes/);
    // câu bình chọn lưu được; loại lạ và video lạ vẫn bị từ chối
    await sql(url, "INSERT INTO hk_questions (scope, qtype, prompt, data) VALUES ('system', 'poll', 'Câu bình chọn thử nghiệm', '{\"options\": []}')");
    await expect(sql(url, "INSERT INTO hk_questions (scope, qtype, prompt, data) VALUES ('system', 'vote', 'Loại câu hỏi lạ', '{}')")).rejects.toThrow();
    await sql(url, "INSERT INTO hk_questions (scope, qtype, prompt, data, video_url) VALUES ('system', 'truefalse', 'Có video tải lên', '{\"correct\": true}', '/api/content/media/' || repeat('a', 32))");
    await expect(sql(url, "INSERT INTO hk_questions (scope, qtype, prompt, data, video_url) VALUES ('system', 'truefalse', 'Video lạ', '{\"correct\": true}', 'http://khong-bao-mat.vn/v.mp4')")).rejects.toThrow();
    // kho tệp: video và nhạc nhận tới 8 MB, ảnh vẫn tối đa 1,5 MB
    const media = (mime: string, size: number) => `INSERT INTO hk_media (token, mime, size_bytes, data) VALUES (md5(random()::text), '${mime}', ${size}, '\\x00')`;
    for (const ok of [media('video/mp4', 8388608), media('video/webm', 1000), media('audio/mpeg', 4000000), media('audio/ogg', 5), media('image/png', 1572864)]) await sql(url, ok);
    for (const bad of [media('video/mp4', 8388609), media('image/png', 1572865), media('image/gif', 5000000), media('video/avi', 100), media('audio/wav', 100), media('video/mp4', 0)]) await expect(sql(url, bad)).rejects.toThrow();
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
  });

  test('035–036 (ver0.2 Sprint 7–8) thêm bảng ảnh tải lên, bản nháp Quiz, yêu cầu vào phòng, nhật ký phòng, gắn cửa – trận đều có RLS; ràng buộc đúng; sa bàn khởi tạo cho 6 trận', async () => {
    await m.applyMigrations(url, dir);
    const tables = ['hk_media', 'hk_quiz_drafts', 'hk_live_requests', 'hk_live_events', 'hk_class_battle_links'];
    expect(await count(`SELECT count(*) AS n FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = ANY(ARRAY[${tables.map((t) => `'${t}'`).join(',')}]) AND c.relrowsecurity`)).toBe(tables.length);
    // phòng thi: thêm chế độ đánh trùm, mặc định chống tra cứu bật, tự khóa khi bắt đầu không áp cho phòng cũ (NULL = không tự khóa)
    const cols = await sql<{ column_name: string; column_default: string | null }>(url, "SELECT column_name, column_default FROM information_schema.columns WHERE table_name = 'hk_live_rooms' AND column_name IN ('locked', 'profile_names', 'hide_on_device', 'shuffle_device', 'tab_alert', 'auto_lock_seconds')");
    const dflt = Object.fromEntries(cols.map((c) => [c.column_name, c.column_default]));
    expect(dflt).toMatchObject({ locked: 'false', profile_names: 'true', hide_on_device: 'true', shuffle_device: 'true', tab_alert: 'true' });
    expect(dflt.auto_lock_seconds).toBeNull();
    const modeCheck = (await sql<{ def: string }>(url, "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'public.hk_live_rooms'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%mode%boss%'"));
    expect(modeCheck).toHaveLength(1);
    // ảnh câu hỏi: nhận liên kết https và ảnh tải lên, từ chối còn lại
    const imgCheck = (await sql<{ def: string }>(url, "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'public.hk_questions'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%image_url%'"));
    expect(imgCheck).toHaveLength(1);
    expect(imgCheck[0].def).toMatch(/api\/content\/media/);
    for (const bad of ["INSERT INTO hk_media (token, mime, size_bytes, data) VALUES ('abc', 'image/png', 1, '\x00')", "INSERT INTO hk_media (token, mime, size_bytes, data) VALUES (repeat('a', 32), 'image/svg+xml', 1, '\x00')",
      "INSERT INTO hk_media (token, mime, size_bytes, data) VALUES (repeat('b', 32), 'image/png', 9999999, '\x00')", "INSERT INTO hk_live_requests (room_id, user_id, status) VALUES (1, 1, 'khac')",
      "INSERT INTO hk_live_events (room_id, kind) VALUES (1, 'khong-co')"]) await expect(sql(url, bad)).rejects.toThrow();
    await expect(sql(url, "UPDATE hk_quizzes SET theme = '[]' WHERE id = (SELECT min(id) FROM hk_quizzes)")).rejects.toThrow(); // giao diện của Quiz phải là một đối tượng
    await expect(sql(url, "UPDATE hk_quizzes SET cover_url = 'javascript:alert(1)' WHERE id = (SELECT min(id) FROM hk_quizzes)")).rejects.toThrow(); // ảnh bìa chỉ nhận https hoặc ảnh đã tải lên
    expect(await count("SELECT count(*) AS n FROM pg_constraint WHERE conrelid = 'public.hk_class_settings'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%war_minutes%'")).toBe(1); // phút chơi từ 5 đến 240
    // sa bàn khởi tạo (Nháp) cho 6 trận, đúng dạng
    expect(await count("SELECT count(*) AS n FROM hk_stages WHERE sandtable IS NOT NULL AND status = 'draft' AND jsonb_array_length(sandtable->'steps') >= 3 AND jsonb_array_length(sandtable->'armies') = 2")).toBe(6);
    expect(await count("SELECT count(*) AS n FROM hk_stages WHERE sandtable->>'note' LIKE '%minh họa%'")).toBe(6);
    expect(await m.applyMigrations(url, dir)).toHaveLength(0);
    expect(await count('SELECT count(*) AS n FROM hk_stages WHERE sandtable IS NOT NULL')).toBe(6); // không nhân đôi hay ghi đè
  });

  test('032 giữ nguyên nhật ký đăng nhập và hàng đợi thư cũ, thêm cột IP và loại thư mới', async () => {
    const held = readdirSync(dir).filter((name) => name.endsWith('.sql') && Number(name.slice(0, 3)) > 31);
    for (const name of held) renameSync(join(dir, name), join(dir, `${name}.pending`));
    expect(await m.applyMigrations(url, dir)).toHaveLength(31);
    await sql(url, "INSERT INTO public.app_users (id, username, full_name, role, password_hash, created_at) VALUES (950, 'cu950', 'Người Cũ', 'teacher', 'x', '2026-10-01T00:00:00Z')");
    await sql(url, "INSERT INTO public.app_login_events (user_id, username, portal, success, reason) VALUES (950, 'cu950', 'teacher', true, 'success'), (NULL, 'la', 'teacher', false, 'credentials')");
    await sql(url, "INSERT INTO public.app_email_outbox (user_id, kind, to_email, subject, body_encrypted) VALUES (950, 'bulk', 'cu@example.edu.vn', 'Thư cũ', 'x')");
    for (const name of held) renameSync(join(dir, `${name}.pending`), join(dir, name));
    expect(await m.applyMigrations(url, dir)).toHaveLength(TOTAL - 31);
    expect(await sql(url, 'SELECT username, success, reason, ip, user_agent FROM public.app_login_events ORDER BY id')).toEqual([
      { username: 'cu950', success: true, reason: 'success', ip: null, user_agent: null }, { username: 'la', success: false, reason: 'credentials', ip: null, user_agent: null }]);
    expect(await count("SELECT count(*) AS n FROM public.app_email_outbox WHERE kind = 'bulk' AND subject = 'Thư cũ'")).toBe(1);
    await sql(url, "INSERT INTO public.app_email_outbox (user_id, kind, to_email, subject, body_encrypted) VALUES (950, 'notice', 'cu@example.edu.vn', 'Nhắc học', 'x')");
    await sql(url, "INSERT INTO public.app_login_events (user_id, username, portal, success, reason, ip, user_agent) VALUES (950, 'cu950', 'root_admin', false, 'two_factor', '203.0.113.9', 'Chrome')");
    await expect(sql(url, "INSERT INTO public.app_login_events (username, portal, success, reason) VALUES ('x', 'teacher', false, 'khong-co')")).rejects.toThrow();
  });

  test('một file lỗi thì hoàn tác cả lô và lịch sử', async () => {
    await m.applyMigrations(url, dir);
    const base = Math.max(TOTAL, ...m.ABSORBED.keys());
    const next = String(base + 1).padStart(3, '0'), after = String(base + 2).padStart(3, '0');
    writeFileSync(join(dir, `${next}_create_marker.sql`), 'CREATE TABLE public.rollback_marker (id INT);');
    writeFileSync(join(dir, `${after}_fail.sql`), 'SELECT * FROM deliberately_missing_relation;');
    await expect(m.applyMigrations(url, dir)).rejects.toThrow(/42P01/);
    expect((await sql(url, "SELECT to_regclass('public.rollback_marker') AS t"))[0].t).toBeNull();
    expect(await count('SELECT count(*) AS n FROM public.app_schema_migrations')).toBe(TOTAL);
    writeFileSync(join(dir, `${after}_fail.sql`), 'INSERT INTO public.rollback_marker VALUES (1);');
    expect(await m.applyMigrations(url, dir)).toHaveLength(2);
    expect(await sql(url, 'SELECT id FROM public.rollback_marker')).toEqual([{ id: 1 }]);
  });

  test('file đã chạy bị sửa, đổi tên hoặc xóa thì bị từ chối', async () => {
    await m.applyMigrations(url, dir);
    const path = join(dir, '002_app_users.sql');
    writeFileSync(path, readFileSync(path, 'utf8') + '\n-- changed after applying\n');
    await expect(m.applyMigrations(url, dir)).rejects.toThrow(/was changed/);
    renameSync(path, join(dir, '002_renamed.sql'));
    await expect(m.migrationStatus(url, dir)).rejects.toThrow(/was changed/);
    renameSync(join(dir, '002_renamed.sql'), join(dir, 'removed_migration.txt'));
    await expect(m.applyMigrations(url, dir)).rejects.toThrow(/is missing/);
  });

  test('migration mới chen vào trước file đã chạy thì bị từ chối', async () => {
    await m.applyMigrations(url, dir);
    writeFileSync(join(dir, '000_inserted_late.sql'), 'SELECT 1;');
    await expect(m.applyMigrations(url, dir)).rejects.toThrow(/inserted before/);
  });

  test('hai tiến trình chạy cùng lúc: mỗi file chỉ chạy một lần', async () => {
    const results = await Promise.all([m.applyMigrations(url, dir), m.applyMigrations(url, dir)]);
    expect(results.map((r) => r.length).sort((a, b) => a - b)).toEqual([0, TOTAL]);
    expect(await count('SELECT count(*) AS n FROM public.app_schema_migrations')).toBe(TOTAL);
  });

  test('backend khởi động tự chạy migration, ghi tài khoản và lớp; khởi động lại không đổi dữ liệu, quản trị tổng nhận ADMIN_EMAIL', async () => {
    process.env.DATABASE_URL = url;
    process.env.ADMIN_EMAIL = 'fill@example.invalid';
    jest.resetModules();
    const { DatabaseService } = await import('../src/database/database.service');
    const { hashPassword } = await import('../src/auth/passwords');
    const db = new DatabaseService();
    await db.onModuleInit();
    try {
      expect(db.ready).toBe(true);
      const hash = await hashPassword('fixture-only', 4);
      const user = await db.createUser({ username: 'migration_student', full_name: 'Fixture', role: 'student', class_name: null, password_hash: hash, must_change_password: true });
      expect(await db.accountHasData(user.id)).toBeNull();
      expect(await sql(url, "SELECT email, admin_level FROM public.app_users WHERE role = 'root_admin'")).toEqual([{ email: 'fill@example.invalid', admin_level: 1 }]);
      await sql(url, "UPDATE public.app_users SET email = NULL WHERE role = 'root_admin'");
      const again = new DatabaseService();
      await again.onModuleInit();
      expect(await sql(url, "SELECT email FROM public.app_users WHERE role = 'root_admin'")).toEqual([{ email: 'fill@example.invalid' }]);
      expect((await again.getByUsername('migration_student'))!.id).toBe(user.id);
      await again.onModuleDestroy();
      expect(await count('SELECT count(*) AS n FROM public.app_schema_migrations')).toBe(TOTAL);
      await db.deleteUser(user.id);
      expect(await db.getByUsername('migration_student')).toBeNull();
    } finally {
      await db.onModuleDestroy();
    }
  });

  test('102 đổi "quỷ nước Nam" thành "ma nước Nam" theo Toàn thư ở nội dung mẫu của hệ thống; bản riêng của trường giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('102_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 102)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    // trước 102: mẫu hệ thống còn chữ "quỷ"; một trường tự soạn bản riêng cũng dùng chữ đó
    expect((await sql<{ q: string }>(url, "SELECT famous_quote AS q FROM hist_figures WHERE slug = 'tran-binh-trong' AND school_id IS NULL"))[0].q).toContain('quỷ nước Nam');
    await sql(url, `INSERT INTO app_schools(id,school_code,name) VALUES(9102,'9102','Trường thử 102');
      INSERT INTO hist_figures(slug,name,famous_quote,school_id) VALUES('tran-binh-trong','Trần Bình Trọng','Ta thà làm quỷ nước Nam, chứ không thèm làm vương đất Bắc!',9102)`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    expect(await sql(url, "SELECT school_id, famous_quote AS q FROM hist_figures WHERE slug = 'tran-binh-trong' ORDER BY school_id NULLS FIRST")).toEqual([
      { school_id: null, q: 'Ta thà làm ma nước Nam, chứ không thèm làm vương đất Bắc!' },
      { school_id: 9102, q: 'Ta thà làm quỷ nước Nam, chứ không thèm làm vương đất Bắc!' },
    ]);
    expect(await count("SELECT count(*) AS n FROM hk_questions WHERE scope = 'system' AND prompt LIKE '%quỷ nước Nam%'")).toBe(0);
    expect(await count("SELECT count(*) AS n FROM hk_questions WHERE scope = 'system' AND prompt LIKE '%ma nước Nam%' AND search_text LIKE '%ma nuoc nam%'")).toBe(1);
    expect(await count("SELECT count(*) AS n FROM hk_card_moves WHERE name = 'Làm ma nước Nam' AND anecdote LIKE '%ma nước Nam%'")).toBe(1);
    expect(await count("SELECT count(*) AS n FROM hk_dialogs WHERE title = 'Thà làm ma nước Nam' AND lines::text LIKE '%ma nước Nam%' AND lines::text NOT LIKE '%quỷ%'")).toBe(1);
  });
  test('103 mục Hướng dẫn của học sinh gọi đúng tên mục mới (Khóa học, Trợ lý học tập); câu quản trị đã tự sửa giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('103_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 103)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    // trước 103: hai câu mẫu còn "Khóa học của tôi", câu về trợ lý ở nhóm "Tiểu Tướng (AI)"; một câu quản trị tự soạn cũng có chữ cũ
    expect(await count(`SELECT count(*) AS n FROM hk_faq WHERE audience = 'student' AND updated_by IS NULL AND answer LIKE '%Mở "Khóa học của tôi"%'`)).toBe(2);
    expect(await count("SELECT count(*) AS n FROM hk_faq WHERE audience = 'student' AND category = 'Tiểu Tướng (AI)'")).toBe(1);
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES(91030,'faq.editor','Người sửa hướng dẫn','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience,category,question,answer,updated_by) VALUES('student','Lớp học','Câu trường tự soạn','Mở "Khóa học của tôi" rồi chọn lớp.',91030)`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    expect(await count(`SELECT count(*) AS n FROM hk_faq WHERE audience = 'student' AND updated_by IS NULL AND answer LIKE '%Khóa học của tôi%'`)).toBe(0);
    expect(await count(`SELECT count(*) AS n FROM hk_faq WHERE audience = 'student' AND updated_by IS NULL AND answer LIKE 'Mở "Khóa học",%'`)).toBe(2);
    expect(await sql(url, "SELECT category, question, answer FROM hk_faq WHERE audience = 'student' AND question LIKE 'Trợ lý học tập%'")).toEqual([{
      category: 'Trợ lý học tập',
      question: 'Trợ lý học tập có an toàn và chính xác không?',
      answer: expect.stringMatching(/^Trợ lý học tập \(Tiểu Tướng\) chỉ trả lời .*Mỗi ngày em có số lượt hỏi nhất định\. Nếu thấy câu trả lời chưa đúng, em hãy bấm/),
    }]);
    expect(await count("SELECT count(*) AS n FROM hk_faq WHERE category = 'Tiểu Tướng (AI)' OR question LIKE '%Hỏi Tiểu Tướng%'")).toBe(0);
    expect((await sql<{ answer: string }>(url, "SELECT answer FROM hk_faq WHERE question = 'Câu trường tự soạn'"))[0].answer).toBe('Mở "Khóa học của tôi" rồi chọn lớp.');
  });

  test('104 chuỗi ngày học lấy lại từ lịch sử (ngày chỉ đăng nhập không tính, theo giờ Việt Nam), vật phẩm Phục hồi chuỗi, hai câu Hướng dẫn mới; câu quản trị đã tự sửa giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('104_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 104)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES
        (91040,'study.streak','Học sinh học đều','student','fixture-hash',1,'2026-01-01'), (91041,'login.only','Học sinh chỉ vào trang','student','fixture-hash',1,'2026-01-01'), (91042,'faq.editor','Người sửa hướng dẫn','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_players(user_id, streak_current, streak_longest, streak_last_day, gold) VALUES (91040, 7, 7, '2026-12-06', 55), (91041, 2, 2, '2026-12-06', 5);
      INSERT INTO hk_daily(user_id, day, goal, xp) SELECT 91040, d::date, 50, 5 FROM generate_series('2026-11-30'::date, '2026-12-06'::date, '1 day') d;
      INSERT INTO hk_daily(user_id, day, goal, xp) VALUES (91041, '2026-12-05', 50, 5), (91041, '2026-12-06', 50, 5);
      INSERT INTO hk_points(user_id, points, reason, ref_key, created_at) VALUES
        (91040, 10, 'node', 'n1', '2026-11-30T03:00:00Z'), (91040, 10, 'lesson', 'l1', '2026-12-01T03:00:00Z'), (91040, 50, 'battle', 'b1', '2026-12-02T03:00:00Z'), (91040, 5, 'login', 'login:2026-12-03', '2026-12-03T03:00:00Z'),
        (91040, 5, 'chest', 'c1', '2026-12-04T03:00:00Z'), (91040, 30, 'practice', 'p1', '2026-12-05T17:30:00Z'), (91041, 5, 'login', 'login:2026-12-06', '2026-12-06T03:00:00Z');
      INSERT INTO hk_saga_answers(user_id, item_id, stage_id, mode, correct, created_at) SELECT 91040, id, stage_id, 'practice', false, '2026-12-05T03:00:00Z' FROM hk_saga_items ORDER BY id LIMIT 1;
      INSERT INTO hk_faq(audience,category,question,answer,updated_by) VALUES('student','Học bài','Trả lời sai thì sao?','Câu trường tự soạn.',91042)`);
    expect(await count("SELECT count(*) AS n FROM hk_faq WHERE audience = 'student' AND updated_by IS NULL AND question IN ('Chuỗi ngày học tính thế nào?', 'Trả lời sai thì sao?')")).toBe(2);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // 30/11–02/12 học ba ngày liền (dài nhất), 03 chỉ đăng nhập, 04 chỉ mở hòm, 05 trả lời câu hỏi, 06 luyện tập lúc 0 giờ 30 (giờ Việt Nam)
    expect(await sql(url, "SELECT user_id, study_streak, study_longest, study_last_day::text AS last, streak_current, streak_lost, streak_lost_day, gold FROM hk_players WHERE user_id IN (91040, 91041) ORDER BY user_id")).toEqual([
      { user_id: 91040, study_streak: 2, study_longest: 3, last: '2026-12-06', streak_current: 7, streak_lost: 0, streak_lost_day: null, gold: 55 },
      { user_id: 91041, study_streak: 0, study_longest: 0, last: null, streak_current: 2, streak_lost: 0, streak_lost_day: null, gold: 5 },
    ]);
    expect((await sql<{ day: string }>(url, "SELECT to_char(day, 'DD/MM') AS day FROM hk_daily WHERE studied ORDER BY hk_daily.day")).map((r) => r.day)).toEqual(['30/11', '01/12', '02/12', '05/12', '06/12']);
    expect(await sql(url, "SELECT kind, name, price, min_level, is_active FROM hk_shop_items WHERE code = 'phuc-hoi-chuoi'")).toEqual([{ kind: 'streak_repair', name: 'Phục hồi chuỗi', price: 120, min_level: 1, is_active: true }]);
    expect((await sql<{ d: string }>(url, "SELECT description AS d FROM hk_shop_items WHERE code = 'dong-bang-chuoi'"))[0].d).toBe('Giữ chuỗi ngày đăng nhập khi em nghỉ một ngày (tối đa 2 cái).');
    const faq = await sql<{ question: string; answer: string; own: boolean }>(url, "SELECT question, answer, updated_by IS NOT NULL AS own FROM hk_faq WHERE audience = 'student' AND (question LIKE '%chuỗi ngày%' OR question LIKE 'Chuỗi ngày%' OR question LIKE 'Trả lời sai%') ORDER BY own, question");
    expect(faq.map((r) => [r.question, r.own])).toEqual([['Hai chuỗi ngày tính thế nào?', false], ['Trả lời sai thì sao? Tim là gì?', false], ['Trả lời sai thì sao?', true]]);
    expect(faq[0].answer).toContain('"Phục hồi chuỗi"');
    expect(faq[1].answer).toContain('mỗi thẻ đúng được 1 tim');
    expect(faq[2].answer).toBe('Câu trường tự soạn.');
    // một ngày quên chỉ thêm lại được một lần; bảng mới có RLS
    await sql(url, "INSERT INTO hk_streak_repairs(user_id, week_start, filled_day) VALUES (91041, '2026-11-30', '2026-12-04')");
    await expect(sql(url, "INSERT INTO hk_streak_repairs(user_id, week_start, filled_day) VALUES (91041, '2026-11-30', '2026-12-04')")).rejects.toThrow(/unique/);
    expect((await sql<{ rls: boolean }>(url, "SELECT relrowsecurity AS rls FROM pg_class WHERE oid = 'public.hk_streak_repairs'::regclass"))[0].rls).toBe(true);
  });

  test('105 thẻ Ngô Quyền mở ở chặng Bạch Đằng: em đã xong chặng nhận thẻ ngay, em có thẻ từ trước giữ ngày nhận, em khác chưa có', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('105_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 105)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES
        (91050,'card.done','Đã xong Bạch Đằng','student','fixture-hash',1,'2026-01-01'), (91051,'card.kept','Có thẻ từ trước','student','fixture-hash',1,'2026-01-01'),
        (91052,'card.learning','Đang học Bạch Đằng','student','fixture-hash',1,'2026-01-01'), (91053,'card.other','Xong chặng khác','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_saga_progress(user_id, stage_id, completed_at) SELECT v.u, s.id, v.done::timestamptz FROM hk_saga_stages s JOIN (VALUES
        (91050, 'bach-dang', '2026-12-01T03:00:00Z'), (91051, 'bach-dang', '2026-12-02T03:00:00Z'), (91052, 'bach-dang', NULL), (91053, 'binh-le-nguyen', '2026-12-03T03:00:00Z')) AS v(u, code, done) ON v.code = s.code;
      INSERT INTO hk_saga_user_cards(user_id, card_code, stage_id, unlocked_at) SELECT 91051, 'ngo-quyen', id, '2026-11-27T03:00:00Z' FROM hk_saga_stages WHERE code = 'bach-dang-938'`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    expect(await sql(url, `SELECT uc.user_id, uc.card_code, s.code AS stage, to_char(uc.unlocked_at AT TIME ZONE 'UTC', 'DD/MM') AS day FROM hk_saga_user_cards uc JOIN hk_saga_stages s ON s.id = uc.stage_id WHERE uc.user_id BETWEEN 91050 AND 91053 ORDER BY uc.user_id`)).toEqual([
      { user_id: 91050, card_code: 'ngo-quyen', stage: 'bach-dang', day: '01/12' },
      { user_id: 91051, card_code: 'ngo-quyen', stage: 'bach-dang-938', day: '27/11' },
    ]);
    expect(await sql(url, "SELECT code, bonus_stage FROM hk_saga_cards ORDER BY sort_order DESC LIMIT 2")).toEqual([{ code: 'ngo-quyen', bonus_stage: 'bach-dang' }, { code: 'tran-hung-dao', bonus_stage: null }]);
  });

  test('107 vòng chặng mới: câu hỏi trong video và sự kiện Xếp diễn biến cho 13 chặng, cột tiến độ bước 3, loại phiên timeline, mục Hướng dẫn theo các bước mới; câu quản trị đã tự sửa giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('107_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 107)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91070,'faq.editor7','Người sửa hướng dẫn','student','fixture-hash',1,'2026-01-01'), (91071,'saga.old','Học sinh đã học','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience,category,question,answer,updated_by) VALUES('student','Bắt đầu','Đồng hồ 10 giây chạy từ lúc nào?','Câu trường tự soạn.',91070);
      INSERT INTO hk_saga_progress(user_id, stage_id, lesson_done_at, practice_best, practice_tries, practice_passed_at) SELECT 91071, id, now(), 80, 2, now() FROM hk_saga_stages WHERE code = 'binh-le-nguyen'`);
    await expect(sql(url, `INSERT INTO hk_saga_sessions(user_id, stage_id, kind, state) SELECT 91071, id, 'timeline', '{}' FROM hk_saga_stages WHERE code = 'binh-le-nguyen'`)).rejects.toThrow(/check/);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // tiến độ cũ giữ nguyên, bước 3 chưa làm
    expect(await sql(url, "SELECT practice_best, practice_tries, practice_passed_at IS NOT NULL AS passed, timeline_best, timeline_tries, timeline_passed_at FROM hk_saga_progress WHERE user_id = 91071")).toEqual([{ practice_best: 80, practice_tries: 2, passed: true, timeline_best: 0, timeline_tries: 0, timeline_passed_at: null }]);
    await sql(url, `INSERT INTO hk_saga_sessions(user_id, stage_id, kind, state) SELECT 91071, id, 'timeline', '{}' FROM hk_saga_stages WHERE code = 'binh-le-nguyen'`);
    await expect(sql(url, "UPDATE hk_saga_progress SET timeline_best = 101 WHERE user_id = 91071")).rejects.toThrow(/check/);
    expect(await sql(url, `SELECT count(*)::int AS n FROM hk_saga_stages WHERE status = 'published' AND jsonb_array_length(content->'checks') BETWEEN 3 AND 5 AND jsonb_array_length(content->'timeline') = 6`)).toEqual([{ n: 13 }]);
    const faq = await sql<{ question: string; answer: string; own: boolean }>(url, "SELECT question, answer, updated_by IS NOT NULL AS own FROM hk_faq WHERE audience = 'student' AND category = 'Bắt đầu' ORDER BY own, question");
    expect(faq.map((r) => [r.question, r.own])).toEqual([['Bài quiz tổng làm thế nào?', false], ['Bắt đầu học từ đâu?', false], ['Trả lời sai thì sao? Tim là gì?', false], ['Đồng hồ 10 giây chạy từ lúc nào?', true]]);
    expect(faq[0].answer).toMatch(/15 phút.*3 gợi ý câu cá.*Đúng từ 6 câu/);
    expect(faq[1].answer).toContain('Nghe kể chuyện, Học thẻ kiến thức và làm quiz tổng, Xếp diễn biến, Vào trận đánh, Xem kết quả');
    expect(faq[2].answer).toContain('Ở bài quiz tổng, mỗi câu sai mất 1 tim');
    expect(faq[3].answer).toBe('Câu trường tự soạn.');
    expect((await sql<{ answer: string }>(url, "SELECT answer FROM hk_faq WHERE audience = 'student' AND question = 'Hai chuỗi ngày tính thế nào?' AND updated_by IS NULL"))[0].answer).toContain('xem xong câu chuyện, học thẻ, làm quiz, xếp diễn biến hoặc đánh trận');
  });

  test('108 vòng chặng 4 bước: mục Hướng dẫn "Bắt đầu học từ đâu?" và "Bài quiz tổng làm thế nào?" theo 4 bước; câu quản trị đã tự sửa giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('108_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 108)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91080,'faq.editor8','Người sửa hướng dẫn','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience,category,question,answer,updated_by) VALUES('student','Bắt đầu','Bắt đầu học từ đâu?','Câu trường tự soạn.',91080)`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    const faq = await sql<{ question: string; answer: string; own: boolean }>(url, "SELECT question, answer, updated_by IS NOT NULL AS own FROM hk_faq WHERE audience = 'student' AND question IN ('Bắt đầu học từ đâu?', 'Bài quiz tổng làm thế nào?') ORDER BY own, question");
    expect(faq.map((r) => [r.question, r.own])).toEqual([['Bài quiz tổng làm thế nào?', false], ['Bắt đầu học từ đâu?', false], ['Bắt đầu học từ đâu?', true]]);
    expect(faq[0].answer).toMatch(/Đồng hồ chỉ chạy khi em bấm "Bắt đầu".*câu bỏ trống tính là sai.*Đúng từ 6 câu là qua bước 2/);
    expect(faq[1].answer).toContain('Mỗi chặng có 4 bước: 1. Nghe kể chuyện (trong video có câu hỏi, cuối video xếp diễn biến), 2. Học thẻ kiến thức và làm quiz tổng, 3. Vào trận đánh, 4. Xem kết quả');
    expect(faq[1].answer).not.toContain('5 bước');
    expect(faq[2].answer).toBe('Câu trường tự soạn.');
  });

  test('109 xếp diễn biến theo lời kể (lượt xếp dở của chặng đổi sự kiện đóng lại), câu hỏi video có mục tiêu, bỏ địa danh hiện nay, Hướng dẫn quiz 3 lượt và lấy tim bằng câu hỏi video; câu quản trị đã sửa giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('109_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 109)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91090,'faq.editor9','Người sửa hướng dẫn','student','fixture-hash',1,'2026-01-01'), (91091,'saga.tl9','Học sinh xếp dở','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience,category,question,answer,updated_by) VALUES('student','Bắt đầu','Trả lời sai thì sao? Tim là gì?','Câu trường tự soạn.',91090);
      INSERT INTO hk_saga_sessions(user_id, stage_id, kind, state) SELECT 91091, id, 'timeline', '{}' FROM hk_saga_stages WHERE code IN ('binh-le-nguyen', 'van-don')`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // lượt xếp đang dở của chặng có sự kiện mới đóng lại; chặng giữ nguyên sự kiện thì lượt vẫn mở
    expect(await sql(url, "SELECT s.code, x.status FROM hk_saga_sessions x JOIN hk_saga_stages s ON s.id = x.stage_id WHERE x.user_id = 91091 ORDER BY s.code")).toEqual([{ code: 'binh-le-nguyen', status: 'abandoned' }, { code: 'van-don', status: 'active' }]);
    // sự kiện có trong lời kể của chặng; Hàm Tử và Chuẩn bị 1287 còn 5 sự kiện
    expect(await sql(url, "SELECT code, jsonb_array_length(content->'timeline') AS n FROM hk_saga_stages WHERE code IN ('binh-le-nguyen', 'ham-tu', 'chuan-bi-1287') ORDER BY code")).toEqual([{ code: 'binh-le-nguyen', n: 6 }, { code: 'chuan-bi-1287', n: 5 }, { code: 'ham-tu', n: 5 }]);
    expect(await sql(url, "SELECT content->'timeline'->5->>'text' AS t FROM hk_saga_stages WHERE code = 'binh-le-nguyen'")).toEqual([{ t: 'Lê Tần can vua, vua quyết định lui quân để giữ lực lượng' }]);
    // mọi câu hỏi video của 13 chặng có mục tiêu thuộc chặng đó; trò xếp diễn biến cũng có mục tiêu
    expect(await sql(url, `SELECT count(*)::int AS n FROM hk_saga_stages s WHERE s.status = 'published' AND jsonb_array_length(s.content->'checks') BETWEEN 3 AND 5
      AND s.content->>'timeline_objective' IN (SELECT o->>'id' FROM jsonb_array_elements(s.content->'objectives') o)
      AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(s.content->'checks') c WHERE c->>'objective' IS NULL OR c->>'objective' NOT IN (SELECT o->>'id' FROM jsonb_array_elements(s.content->'objectives') o))`)).toEqual([{ n: 13 }]);
    // lời kể không còn chú thích địa danh hiện nay
    expect(await sql(url, `SELECT code FROM hk_saga_stages WHERE status = 'published' AND (position('(sông Cầu)' in (content->'story')::text) > 0 OR position('Hưng Yên' in (content->'story')::text) > 0
      OR position('Vân Nam ngày nay' in (content->'story')::text) > 0 OR position('Đồng Má Ngựa' in (content->'story')::text) > 0)`)).toEqual([]);
    // Hướng dẫn: quiz tổng 3 lượt lấy điểm cao nhất, hết tim thì xem lại video; câu quản trị đã sửa giữ nguyên
    const faq = await sql<{ question: string; answer: string; own: boolean }>(url, "SELECT question, answer, updated_by IS NOT NULL AS own FROM hk_faq WHERE audience = 'student' AND question IN ('Bắt đầu học từ đâu?', 'Bài quiz tổng làm thế nào?', 'Trả lời sai thì sao? Tim là gì?') ORDER BY own, question");
    expect(faq.map((r) => [r.question, r.own])).toEqual([['Bài quiz tổng làm thế nào?', false], ['Bắt đầu học từ đâu?', false], ['Trả lời sai thì sao? Tim là gì?', false], ['Trả lời sai thì sao? Tim là gì?', true]]);
    expect(faq[0].answer).toContain('Em được làm tối đa 3 lượt, lấy điểm cao nhất');
    expect(faq[1].answer).toContain('Xếp diễn biến sai đủ 3 lần thì em xem lại video');
    expect(faq[2].answer).toContain('em xem lại video ở bước 1: mỗi câu hỏi trả lời đúng được 1 tim');
    expect(faq[2].answer).not.toContain('mỗi thẻ đúng');
    expect(faq[3].answer).toBe('Câu trường tự soạn.');
  });

  test('110 trang phục thời Trần: 5 trang phục cũ giữ mã, giá, cấp, đồ đã mua và đồ đang mặc, chỉ đổi tên; thêm 4 bộ mua bằng vàng; bản riêng của trường giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('110_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 110)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    await sql(url, `INSERT INTO app_schools(id,school_code,name) VALUES(9110,'9110','Trường có cửa hàng riêng');
      INSERT INTO hk_shop_items(school_id, code, kind, name, description, price, min_level, sort_order) VALUES (9110, 'ao-dan-binh', 'outfit', 'Áo dân binh của trường', 'Bản riêng của trường.', 0, 1, 1);
      INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91100,'wear.old','Học sinh đã mua giáp','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_inventory(user_id, item_id, qty) SELECT 91100, id, 1 FROM hk_shop_items WHERE school_id IS NULL AND code = 'giap-sat';
      INSERT INTO hk_players(user_id, appearance) SELECT 91100, jsonb_build_object('outfit_id', id) FROM hk_shop_items WHERE school_id IS NULL AND code = 'giap-sat'`);
    const before = await sql(url, "SELECT id, code, kind, price, min_level, is_active FROM hk_shop_items WHERE school_id IS NULL AND kind = 'outfit' ORDER BY id");
    expect(before.map((r: any) => r.code)).toEqual(['ao-dan-binh', 'giap-da', 'giap-sat', 'chien-bao-do', 'chien-bao-vang']);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // mã, id, giá, cấp của 5 bộ cũ không đổi; đồ đã mua và đồ đang mặc giữ nguyên
    expect(await sql(url, "SELECT id, code, kind, price, min_level, is_active FROM hk_shop_items WHERE school_id IS NULL AND code IN ('ao-dan-binh', 'giap-da', 'giap-sat', 'chien-bao-do', 'chien-bao-vang') ORDER BY id")).toEqual(before);
    expect(await sql(url, "SELECT i.code, v.qty FROM hk_inventory v JOIN hk_shop_items i ON i.id = v.item_id WHERE v.user_id = 91100")).toEqual([{ code: 'giap-sat', qty: 1 }]);
    expect(await sql(url, "SELECT i.code, i.name FROM hk_players p JOIN hk_shop_items i ON i.id = (p.appearance->>'outfit_id')::int WHERE p.user_id = 91100")).toEqual([{ code: 'giap-sat', name: 'Giáp vảy võ sĩ' }]);
    // 9 bộ theo thứ tự; bộ mặc định miễn phí vẫn là Áo dân nam
    expect(await sql(url, "SELECT code, name, price, min_level FROM hk_shop_items WHERE school_id IS NULL AND kind = 'outfit' ORDER BY sort_order, id")).toEqual([
      { code: 'ao-dan-binh', name: 'Áo dân nam', price: 0, min_level: 1 },
      { code: 'ao-dan-nu', name: 'Áo dân nữ', price: 100, min_level: 1 },
      { code: 'giap-da', name: 'Quân phục lính Lý – Trần', price: 120, min_level: 1 },
      { code: 'giap-sat', name: 'Giáp vảy võ sĩ', price: 150, min_level: 1 },
      { code: 'ao-giao-linh', name: 'Áo tứ thân giao lĩnh', price: 160, min_level: 2 },
      { code: 'chien-bao-do', name: 'Chiến bào Trần Quốc Toản', price: 300, min_level: 5 },
      { code: 'quan-phuc-bao-tia', name: 'Quan phục bào tía', price: 320, min_level: 4 },
      { code: 'chien-bao-vang', name: 'Võ phục Trần Hưng Đạo', price: 380, min_level: 1 },
      { code: 'thuong-trieu-vua', name: 'Thường triều vua Trần', price: 500, min_level: 6 },
    ]);
    expect(await count("SELECT count(*) AS n FROM hk_shop_items WHERE school_id IS NULL AND kind = 'outfit' AND price = 0 AND min_level = 1")).toBe(1);
    expect(await count("SELECT count(*) AS n FROM hk_shop_items WHERE school_id IS NULL AND kind = 'outfit' AND (description IS NULL OR length(description) < 40)")).toBe(0);
    // bản riêng của trường không bị đổi
    expect(await sql(url, "SELECT name, description FROM hk_shop_items WHERE school_id = 9110")).toEqual([{ name: 'Áo dân binh của trường', description: 'Bản riêng của trường.' }]);
    // chạy lại không đổi gì thêm (không thêm dòng trùng)
    await sql(url, readFileSync(join(dir, change), 'utf8'));
    expect(await count("SELECT count(*) AS n FROM hk_shop_items WHERE school_id IS NULL AND kind = 'outfit'")).toBe(9);
  });

  test('111 xóa dữ liệu cũ của trò Khắc ấn Binh thư: câu kể sai (slip) của 53 thẻ, ấn và thẻ đã đóng ấn trong appearance, cột hk_saga_progress.lore; câu điền, tranh, trang phục, câu cá và tiến độ giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('111_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 111)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const cards = "SELECT count(*) AS n FROM hk_saga_stages s, jsonb_array_elements(s.content->'cards') AS c(card) WHERE ";
    expect(await count(cards + "c.card ? 'slip'")).toBe(53);
    const kept = await count(cards + "c.card ? 'seal' AND c.card ? 'pic'");
    expect(kept).toBeGreaterThanOrEqual(53);
    const before = await sql(url, "SELECT code, jsonb_path_query_array(content, '$.cards[*].seal') AS seals, jsonb_path_query_array(content, '$.cards[*].pic') AS pics, content - 'cards' AS rest FROM hk_saga_stages ORDER BY code");
    // trước 111: một em đóng ấn dở ở một chặng (cột lore cũ cũng có thẻ), một em chưa chơi
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES
        (91110,'seal.half','Học sinh đóng ấn dở','student','fixture-hash',1,'2026-01-01'), (91111,'seal.none','Học sinh chưa chơi','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_players(user_id, appearance) VALUES
        (91110, '{"outfit_id": 7, "saga_fish": {"1": {"casts": ["a"], "bag": {}, "at": ""}}, "saga_seals": {"1": {"c1": {"s": "vang"}, "c2": {"s": "son", "m": 1}}}, "saga_lore": {"1": ["c1", "c2"]}}'),
        (91111, '{"outfit_id": 3}');
      INSERT INTO hk_saga_progress(user_id, stage_id, lesson_done_at, practice_best, lore) SELECT 91110, id, '2026-12-03T03:00:00Z', 80, ARRAY['c1', 'c2', 'c3', 'c4'] FROM hk_saga_stages WHERE code = 'binh-le-nguyen'`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // thẻ: chỉ mất slip – câu điền (quiz tổng, Thách đấu), tranh và phần khác của chặng giữ nguyên
    expect(await count(cards + "c.card ? 'slip'")).toBe(0);
    expect(await count(cards + "c.card ? 'seal' AND c.card ? 'pic'")).toBe(kept);
    expect(await sql(url, "SELECT code, jsonb_path_query_array(content, '$.cards[*].seal') AS seals, jsonb_path_query_array(content, '$.cards[*].pic') AS pics, content - 'cards' AS rest FROM hk_saga_stages ORDER BY code")).toEqual(before);
    // appearance: chỉ mất saga_seals và saga_lore
    expect(await sql(url, 'SELECT user_id, appearance FROM hk_players WHERE user_id IN (91110, 91111) ORDER BY user_id')).toEqual([
      { user_id: 91110, appearance: { outfit_id: 7, saga_fish: { 1: { casts: ['a'], bag: {}, at: '' } } } },
      { user_id: 91111, appearance: { outfit_id: 3 } },
    ]);
    // cột lore cũ không còn; tiến độ khác giữ nguyên
    expect(await count("SELECT count(*) AS n FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'hk_saga_progress' AND column_name = 'lore'")).toBe(0);
    expect(await sql(url, 'SELECT user_id, practice_best, lesson_done_at IS NOT NULL AS done FROM hk_saga_progress WHERE user_id = 91110')).toEqual([{ user_id: 91110, practice_best: 80, done: true }]);
    // chạy lại không đổi gì thêm
    await sql(url, readFileSync(join(dir, change), 'utf8'));
    expect(await count(cards + "c.card ? 'slip'")).toBe(0);
    expect(await count(cards + "c.card ? 'seal' AND c.card ? 'pic'")).toBe(kept);
  });

  test('112 xóa lượt chơi cũ của Hội đồng quân sự (phiên practice v1, v2, trận hội đồng) cùng nhật ký thao tác; quiz tổng, trận đánh, Xếp diễn biến, Thách đấu, ôn tập, câu trả lời, câu hỏi và tiến độ giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('112_'))!;
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 112)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const stage = async (code: string) => (await sql<{ id: number }>(url, 'SELECT id FROM hk_saga_stages WHERE code = $1', [code]))[0].id;
    const ble = await stage('binh-le-nguyen');
    const dh = await stage('dien-hong');
    const item = (await sql<{ id: number }>(url, 'SELECT id FROM hk_saga_items WHERE stage_id = $1 ORDER BY id LIMIT 1', [ble]))[0].id;
    const items = await count('SELECT count(*) AS n FROM hk_saga_items');
    // trước 112: một em đã qua chặng bằng Hội đồng cũ, có đủ các loại phiên
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91120,'council.old','Học sinh qua Hội đồng cũ','student','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_saga_progress(user_id, stage_id, lesson_done_at, practice_best, practice_tries, practice_passed_at, stars, completed_at)
        VALUES (91120, ${ble}, '2026-12-01T03:00:00Z', 83, 2, '2026-12-01T03:10:00Z', 2, '2026-12-01T04:00:00Z')`);
    const add = async (stageId: number | null, kind: string, status: string, state: object) =>
      (await sql<{ id: number }>(url, 'INSERT INTO hk_saga_sessions(user_id, stage_id, kind, status, state) VALUES (91120, $1, $2, $3, $4) RETURNING id::int AS id', [stageId, kind, status, JSON.stringify(state)]))[0].id;
    const v1 = await add(ble, 'practice', 'done', { v: 1, slots: [] });
    const v2 = await add(ble, 'practice', 'done', { v: 2, target: 6, slots: [], used: [] });
    await add(dh, 'practice', 'active', { v: 2, target: 6, slots: [], used: [] });
    await add(dh, 'battle', 'done', { v: 1, mode: 'council', engine: {}, knowledge: 0 });
    const v3 = await add(ble, 'practice', 'done', { v: 3, slots: [], started_at: 0, limit_ms: 900000 });
    const tactics = await add(ble, 'battle', 'done', { v: 1, mode: 'tactics', engine: {}, knowledge: 83 });
    const timeline = await add(ble, 'timeline', 'done', { v: 1, order: [], deck: [], locked: [], mistakes: 0, checks: 0 });
    const duel = await add(null, 'duel', 'done', { v: 1, duel: 1, slots: [] });
    const review = await add(null, 'review', 'done', { v: 1, slots: [], streak: 0, best_streak: 0 });
    await sql(url, `INSERT INTO hk_saga_actions(session_id, seq, user_id, action_id, action, outcome) VALUES (${v1}, 1, 91120, 'luyen-tap-cu-1', '{}', '{}'), (${v2}, 1, 91120, 'hoi-dong-cu-1', '{}', '{}'), (${v3}, 1, 91120, 'quiz-tong-01', '{}', '{}');
      INSERT INTO hk_saga_answers(user_id, item_id, stage_id, session_id, mode, correct) VALUES (91120, ${item}, ${ble}, ${v2}, 'practice', true), (91120, ${item}, ${ble}, ${v3}, 'practice', false)`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // chỉ còn quiz tổng, trận chiến thuật, Xếp diễn biến, Thách đấu, ôn tập; nhật ký thao tác của phiên cũ xóa theo
    expect((await sql<{ id: number }>(url, 'SELECT id::int AS id FROM hk_saga_sessions WHERE user_id = 91120 ORDER BY id')).map((r) => r.id)).toEqual([v3, tactics, timeline, duel, review]);
    expect(await sql(url, 'SELECT session_id::int AS s, action_id FROM hk_saga_actions WHERE user_id = 91120')).toEqual([{ s: v3, action_id: 'quiz-tong-01' }]);
    // câu trả lời giữ nguyên, câu của phiên đã xóa chỉ mất liên kết tới phiên
    expect(await sql(url, 'SELECT session_id::int AS s, correct FROM hk_saga_answers WHERE user_id = 91120 ORDER BY id')).toEqual([{ s: null, correct: true }, { s: v3, correct: false }]);
    expect(await sql(url, 'SELECT practice_best, practice_tries, stars, practice_passed_at IS NOT NULL AS passed, completed_at IS NOT NULL AS done FROM hk_saga_progress WHERE user_id = 91120'))
      .toEqual([{ practice_best: 83, practice_tries: 2, stars: 2, passed: true, done: true }]);
    expect(await count('SELECT count(*) AS n FROM hk_saga_items')).toBe(items);
    // chạy lại không đổi gì thêm
    await sql(url, readFileSync(join(dir, change), 'utf8'));
    expect(await count('SELECT count(*) AS n FROM hk_saga_sessions WHERE user_id = 91120')).toBe(5);
  });

  test('113 sau 112 xóa câu trả lời đã ghi trong lượt Hội đồng quân sự cũ; câu trả lời của quiz tổng, Thách đấu, ôn tập giữ nguyên', async () => {
    const changes = readdirSync(dir).filter((name) => /^11[23]_/.test(name)).sort();
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 112)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const ble = (await sql<{ id: number }>(url, "SELECT id FROM hk_saga_stages WHERE code = 'binh-le-nguyen'"))[0].id;
    const item = (await sql<{ id: number }>(url, 'SELECT id FROM hk_saga_items WHERE stage_id = $1 ORDER BY id LIMIT 1', [ble]))[0].id;
    await sql(url, "INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91130,'answers.old','Học sinh có câu trả lời cũ','student','fixture-hash',1,'2026-01-01')");
    const add = async (kind: string, state: object) =>
      (await sql<{ id: number }>(url, "INSERT INTO hk_saga_sessions(user_id, stage_id, kind, status, state) VALUES (91130, $1, $2, 'done', $3) RETURNING id::int AS id", [kind === 'practice' ? ble : null, kind, JSON.stringify(state)]))[0].id;
    const v1 = await add('practice', { v: 1, slots: [] });
    const v2 = await add('practice', { v: 2, target: 6, slots: [], used: [] });
    const v3 = await add('practice', { v: 3, slots: [], started_at: 0, limit_ms: 900000 });
    const duel = await add('duel', { v: 1, duel: 1, slots: [] });
    const review = await add('review', { v: 1, slots: [], streak: 0, best_streak: 0 });
    // trước 112: hai câu của Hội đồng cũ (v1, v2), một câu quiz tổng, một câu Thách đấu, hai câu ôn tập (một câu không gắn phiên)
    await sql(url, `INSERT INTO hk_saga_answers(user_id, item_id, stage_id, session_id, mode, correct) VALUES
      (91130, ${item}, ${ble}, ${v1}, 'practice', true), (91130, ${item}, ${ble}, ${v2}, 'practice', false), (91130, ${item}, ${ble}, ${v3}, 'practice', true),
      (91130, ${item}, ${ble}, ${duel}, 'duel', true), (91130, ${item}, ${ble}, ${review}, 'review', false), (91130, ${item}, ${ble}, NULL, 'review', true)`);
    for (const name of changes) renameSync(join(dir, `${name}.held`), join(dir, name));
    expect(await m.applyMigrations(url, dir)).toEqual(changes);
    expect(changes.map((name) => name.slice(0, 3))).toEqual(['112', '113']);
    expect(await sql(url, 'SELECT session_id::int AS s, mode, correct FROM hk_saga_answers WHERE user_id = 91130 ORDER BY id')).toEqual([
      { s: v3, mode: 'practice', correct: true }, { s: duel, mode: 'duel', correct: true }, { s: review, mode: 'review', correct: false }, { s: null, mode: 'review', correct: true },
    ]);
    // chạy lại không đổi gì thêm
    await sql(url, readFileSync(join(dir, changes[1]), 'utf8'));
    expect(await count('SELECT count(*) AS n FROM hk_saga_answers WHERE user_id = 91130')).toBe(4);
  });

  test('114 bỏ "Duyệt nội dung": ẩn câu Hướng dẫn của quản trị trường, câu của học sinh chỉ cách vào phòng bằng mã PIN; câu quản trị đã sửa và dữ liệu chia sẻ / đề kiểm tra giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('114_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE|ALTER)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 114)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const review = 'Duyệt nội dung của giáo viên gửi lên?';
    const exam = 'Bài kiểm tra của lớp ở đâu?';
    const faq = (audience: string, question: string) =>
      sql<{ answer: string; is_published: boolean; edited: boolean }>(url, 'SELECT answer, is_published, updated_by IS NOT NULL AS edited FROM hk_faq WHERE audience = $1 AND question = $2 ORDER BY id', [audience, question]);
    // trước 114: câu mẫu của hệ thống còn hiện; thêm hai câu cùng tên do quản trị tự sửa
    expect(await faq('school_admin', review)).toEqual([expect.objectContaining({ is_published: true, edited: false })]);
    expect(await faq('student', exam)).toEqual([{ answer: 'Khi thầy cô mở bài, bài hiện trong mục "Thách đấu".', is_published: true, edited: false }]);
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91140,'faq.editor','Quản trị sửa hướng dẫn','root_admin','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience, category, question, answer, position, is_published, updated_by) VALUES
        ('school_admin', 'Nội dung', '${review}', 'Câu quản trị tự viết.', 90, true, 91140),
        ('student', 'Lớp học', '${exam}', 'Câu quản trị tự sửa.', 90, true, 91140)`);
    const rows = await count('SELECT count(*) AS n FROM hk_faq');
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    expect(await faq('school_admin', review)).toEqual([
      expect.objectContaining({ is_published: false, edited: false }), { answer: 'Câu quản trị tự viết.', is_published: true, edited: true },
    ]);
    expect(await faq('student', exam)).toEqual([{ answer: 'Câu quản trị tự sửa.', is_published: true, edited: true }]);
    expect(await faq('student', 'Thầy cô cho thi trên lớp thì vào đâu?')).toEqual([
      { answer: 'Thầy cô mở phòng thi và cho em mã PIN 6 số. Em mở "Thách đấu", nhập mã ở ô "Thi cùng lớp" rồi bấm "Vào".', is_published: true, edited: false },
    ]);
    expect(await sql(url, "SELECT note FROM hk_permission_features WHERE key = 'question_bank'")).toEqual([{ note: 'Giáo viên: của mình; QTV trường: kho trường; QTV tổng: kho hệ thống' }]);
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows);
    expect(await count("SELECT count(*) AS n FROM hk_faq WHERE answer LIKE '%Duyệt nội dung%' AND is_published AND updated_by IS NULL")).toBe(0);
    // bảng chia sẻ và đề kiểm tra cũ vẫn còn
    expect((await sql(url, "SELECT to_regclass('public.hk_shares') IS NOT NULL AS a, to_regclass('public.hk_exams') IS NOT NULL AS b"))[0]).toEqual({ a: true, b: true });
    // chạy lại không đổi gì thêm
    await sql(url, text);
    expect(await count("SELECT count(*) AS n FROM hk_faq WHERE question = 'Thầy cô cho thi trên lớp thì vào đâu?'")).toBe(1);
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows);
  });

  test('115 xóa hẳn chia sẻ và đề kiểm tra cũ: bỏ bảng hk_shares, hk_exams, bài thi đã tổ chức cùng bài nộp, lượt làm, thông báo và phần đính kèm của thư; thư, kho trường, bài tập thường giữ nguyên', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('115_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 115)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    // trước 115: lớp có một bài thi giữa kỳ đã tổ chức và một bài tập thường; một thư cũ kèm bộ đề đã gửi vào kho trường
    await sql(url, `INSERT INTO app_schools(id,school_code,name) VALUES(9115,'9115','Trường có đề kiểm tra cũ');
      INSERT INTO app_users(id,username,full_name,role,password_hash,school_id,is_active,created_at) VALUES
        (91150,'gv.dekiemtra','Giáo viên ra đề','teacher','fixture-hash',9115,1,'2026-01-01'),
        (91151,'hs.dekiemtra','Học sinh làm bài thi','student','fixture-hash',9115,1,'2026-01-01'),
        (91152,'qt.dekiemtra','Quản trị trường duyệt đề','school_admin','fixture-hash',9115,1,'2026-01-01');
      INSERT INTO app_classes(id,school_id,school_year,class_code,name,grade) VALUES(9115,9115,'2026-2027','7A9','7A9',7);
      INSERT INTO hk_quizzes(id,scope,school_id,owner_id,title) VALUES(91150,'teacher',9115,91150,'Bộ đề giữa kỳ'),(91151,'school',9115,NULL,'Bộ đề giữa kỳ (kho trường)');
      INSERT INTO hk_questions(id,scope,school_id,owner_id,qtype,prompt,data) VALUES(91150,'teacher',9115,91150,'single','Trận Bạch Đằng năm nào?','{"options":["938","1288"],"answer":1}');
      INSERT INTO hk_assignments(id,class_id,created_by,title,kind,quiz_id,due_at,max_attempts) VALUES
        (91150,9115,91150,'Kiểm tra giữa kỳ HK1: Bộ đề giữa kỳ','quiz',91150,'2026-11-20T10:00:00Z',1),
        (91151,9115,91150,'Bài tập về nhà','quiz',91150,'2026-12-31T10:00:00Z',3);
      INSERT INTO hk_submissions(assignment_id,user_id,attempts,best_percent) VALUES(91150,91151,1,80),(91151,91151,1,60);
      INSERT INTO hk_attempts(id,user_id,quiz_id,mode,status,plan,assignment_id) VALUES(91150,91151,91150,'assignment','done','[]',91150),(91151,91151,91150,'assignment','done','[]',91151);
      INSERT INTO hk_attempt_answers(attempt_id,question_id,position,correct) VALUES(91150,91150,0,true),(91151,91150,0,false);
      INSERT INTO hk_exams(school_id,class_id,teacher_id,quiz_id,kind,semester,title,status,password_hash,starts_at,ends_at,assignment_id) VALUES
        (9115,9115,91150,91150,'midterm',1,'Bộ đề giữa kỳ','scheduled','fixture-hash','2026-11-20T08:00:00Z','2026-11-20T10:00:00Z',91150),
        (9115,9115,91150,91150,'final',1,'Bộ đề cuối kỳ','pending',NULL,NULL,NULL,NULL);
      INSERT INTO hk_shares(id,entity,entity_id,target,status,result_id,school_id,requested_by,reviewed_by) VALUES(91150,'quiz',91150,'school','approved',91151,9115,91150,91152);
      INSERT INTO hk_messages(id,school_id,sender_id,subject,body,entity,entity_id,share_id) VALUES(91150,9115,91150,'Gửi bộ đề giữa kỳ','Nhờ thầy cô xem giúp.','quiz',91150,91150);
      INSERT INTO hk_message_recipients(message_id,user_id,school_id,read_at) VALUES(91150,91152,9115,'2026-11-02T00:00:00Z');
      INSERT INTO app_notifications(user_id,school_id,kind,title,body,class_id,ref) VALUES
        (91152,9115,'exam','Đề kiểm tra chờ duyệt: Bộ đề giữa kỳ','Giáo viên ra đề gửi đề giữa kỳ.',9115,NULL),
        (91151,9115,'exam','Bài kiểm tra: Kiểm tra giữa kỳ HK1','Nhập mật khẩu thầy cô cung cấp để làm bài.',9115,'{"assignment_id":91150}'),
        (91151,9115,'assignment','Giáo viên đã chấm bài: Kiểm tra giữa kỳ HK1','80/100',9115,'{"assignment_id":91150}'),
        (91151,9115,'assignment','Bài tập mới: Bài tập về nhà','Hạn nộp 31/12/2026',9115,'{"assignment_id":91151}'),
        (91152,9115,'message','Thư mới: Gửi bộ đề giữa kỳ','Giáo viên ra đề',NULL,'{"message_id":91150}')`);
    const archived = await count('SELECT count(*) AS n FROM app_deleted_records');
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // hai bảng và phần đính kèm của thư đã bỏ
    expect((await sql(url, "SELECT to_regclass('public.hk_shares')::text AS a, to_regclass('public.hk_exams')::text AS b"))[0]).toEqual({ a: null, b: null });
    expect(await sql(url, "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'hk_messages' AND column_name IN ('entity', 'entity_id', 'share_id')")).toEqual([]);
    // bài thi đã tổ chức cùng bài nộp, lượt làm, câu trả lời và thông báo của nó đã xóa; bài tập thường giữ nguyên
    expect((await sql<{ id: number }>(url, 'SELECT id FROM hk_assignments WHERE class_id = 9115 ORDER BY id')).map((r) => r.id)).toEqual([91151]);
    expect(await sql(url, 'SELECT assignment_id, best_percent FROM hk_submissions WHERE user_id = 91151')).toEqual([{ assignment_id: 91151, best_percent: 60 }]);
    expect(await sql(url, 'SELECT id::int AS id, assignment_id FROM hk_attempts WHERE user_id = 91151')).toEqual([{ id: 91151, assignment_id: 91151 }]);
    expect(await sql(url, 'SELECT attempt_id::int AS a, correct FROM hk_attempt_answers WHERE question_id = 91150')).toEqual([{ a: 91151, correct: false }]);
    expect(await sql(url, 'SELECT kind, title FROM app_notifications WHERE school_id = 9115 ORDER BY id')).toEqual([
      { kind: 'assignment', title: 'Bài tập mới: Bài tập về nhà' }, { kind: 'message', title: 'Thư mới: Gửi bộ đề giữa kỳ' },
    ]);
    // thư, người nhận, bộ đề của giáo viên và bản trong kho trường giữ nguyên
    expect(await sql(url, 'SELECT subject, body FROM hk_messages WHERE id = 91150')).toEqual([{ subject: 'Gửi bộ đề giữa kỳ', body: 'Nhờ thầy cô xem giúp.' }]);
    expect(await sql(url, 'SELECT user_id, read_at IS NOT NULL AS read FROM hk_message_recipients WHERE message_id = 91150')).toEqual([{ user_id: 91152, read: true }]);
    expect(await sql(url, 'SELECT id, scope FROM hk_quizzes WHERE school_id = 9115 ORDER BY id')).toEqual([{ id: 91150, scope: 'teacher' }, { id: 91151, scope: 'school' }]);
    expect(await count('SELECT count(*) AS n FROM hk_questions WHERE id = 91150')).toBe(1);
    // xóa trong migration không ghi vào kho dữ liệu đã xóa
    expect(await count('SELECT count(*) AS n FROM app_deleted_records')).toBe(archived);
    // chạy lại không đổi gì thêm
    await sql(url, text);
    expect(await count('SELECT count(*) AS n FROM app_notifications WHERE school_id = 9115')).toBe(2);
    expect(await count('SELECT count(*) AS n FROM hk_assignments WHERE class_id = 9115')).toBe(1);
    expect(await count('SELECT count(*) AS n FROM hk_messages WHERE id = 91150')).toBe(1);
  });

  test('116 trang lớp làm lại và bỏ Ngân hàng câu hỏi của giáo viên: sửa ba câu Hướng dẫn của giáo viên, ẩn câu Giao bài tập; câu quản trị đã sửa giữ nguyên, chạy lại không đổi gì', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('116_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE|ALTER|INSERT)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 116)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const bank = 'Soạn câu hỏi và bộ đề ở đâu?';
    const invite = 'Tạo lớp và mời học sinh vào lớp thế nào?';
    const report = 'Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?';
    const work = 'Giao bài tập và chấm điểm như thế nào?';
    const faq = (question: string) =>
      sql<{ answer: string; is_published: boolean; edited: boolean }>(url, "SELECT answer, is_published, updated_by IS NOT NULL AS edited FROM hk_faq WHERE audience = 'teacher' AND question = $1 ORDER BY id", [question]);
    // trước 116: câu mẫu của hệ thống còn nói về Ngân hàng câu hỏi, mã lớp 6 ký tự và mục Bài tập trong lớp
    expect(await faq(bank)).toEqual([expect.objectContaining({ answer: expect.stringContaining('Ngân hàng câu hỏi'), is_published: true, edited: false })]);
    expect(await faq(invite)).toEqual([expect.objectContaining({ answer: expect.stringContaining('mã lớp 6 ký tự'), is_published: true, edited: false })]);
    expect(await faq(work)).toEqual([expect.objectContaining({ is_published: true, edited: false })]);
    // một câu cùng tên do quản trị tự sửa: giữ nguyên
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91160,'faq.editor116','Quản trị sửa hướng dẫn giáo viên','root_admin','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience, category, question, answer, position, is_published, updated_by) VALUES ('teacher', 'Nội dung', '${bank}', 'Câu quản trị tự viết.', 90, true, 91160)`);
    const rows = await count('SELECT count(*) AS n FROM hk_faq');
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    expect(await faq(bank)).toEqual([
      { answer: expect.stringContaining('Mục "Thư viện học liệu" → "Tạo đề"'), is_published: true, edited: false },
      { answer: 'Câu quản trị tự viết.', is_published: true, edited: true },
    ]);
    expect(await faq(invite)).toEqual([]);
    expect(await faq('Mời học sinh vào lớp thế nào?')).toEqual([{ answer: expect.stringContaining('bấm "Sao chép mã"'), is_published: true, edited: false }]);
    expect(await faq(report)).toEqual([{ answer: expect.stringContaining('nút lọc "Chưa học", "Dưới 5 điểm"'), is_published: true, edited: false }]);
    expect(await faq(work)).toEqual([expect.objectContaining({ is_published: false, edited: false })]);
    expect(await count("SELECT count(*) AS n FROM hk_faq WHERE audience = 'teacher' AND is_published AND updated_by IS NULL AND (answer LIKE '%Ngân hàng câu hỏi%' OR answer LIKE '%6 ký tự%')")).toBe(0);
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows);
    // chạy lại không đổi gì thêm (kể cả thời điểm sửa)
    const snapshot = () => sql(url, "SELECT id, question, answer, is_published, updated_at FROM hk_faq WHERE audience = 'teacher' ORDER BY id");
    const before = await snapshot();
    await sql(url, text);
    expect(await snapshot()).toEqual(before);
  });

  test('117 phần 1 – phòng thi đấu chỉ lấy bộ đề trong Thư viện học liệu; Hướng dẫn chỉ nói điều có trên trang: sửa năm câu (hai câu chung, ba câu của giáo viên), ẩn câu Hành trình học; câu quản trị đã sửa giữ nguyên, chạy lại không đổi gì', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 117)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const forgot = 'Tôi quên mật khẩu thì làm thế nào?';
    const first = 'Vì sao hệ thống bắt tôi đổi mật khẩu khi đăng nhập lần đầu?';
    const compose = 'Soạn câu hỏi và bộ đề ở đâu?';
    const live = 'Tổ chức thi đấu trực tiếp trên lớp ra sao?';
    const bug = 'Gặp lỗi hệ thống thì báo ở đâu?';
    const journey = 'Thiết kế hành trình học cho lớp như thế nào?';
    const faq = (audience: string, question: string) =>
      sql<{ answer: string; is_published: boolean; edited: boolean }>(url, 'SELECT answer, is_published, updated_by IS NOT NULL AS edited FROM hk_faq WHERE audience = $1 AND question = $2 ORDER BY id', [audience, question]);
    // trước 117: câu mẫu nói sai quy tắc mật khẩu, nhờ giáo viên đặt lại mật khẩu, còn mã QR, thẻ "Gửi yêu cầu hỗ trợ" không có, và mục Hành trình học đã ẩn khỏi menu
    expect(await faq('all', forgot)).toEqual([expect.objectContaining({ answer: expect.stringContaining('nhờ giáo viên'), is_published: true, edited: false })]);
    expect(await faq('all', first)).toEqual([expect.objectContaining({ answer: expect.stringContaining('tối thiểu 8 ký tự'), is_published: true, edited: false })]);
    expect(await faq('teacher', compose)).toEqual([expect.objectContaining({ answer: expect.stringContaining('vẫn được giữ'), is_published: true, edited: false })]);
    expect(await faq('teacher', live)).toEqual([expect.objectContaining({ answer: expect.stringContaining('mã QR'), is_published: true, edited: false })]);
    expect(await faq('teacher', bug)).toEqual([expect.objectContaining({ answer: expect.stringContaining('Gửi yêu cầu hỗ trợ'), is_published: true, edited: false })]);
    expect(await faq('teacher', journey)).toEqual([expect.objectContaining({ is_published: true, edited: false })]);
    // một câu cùng tên do quản trị tự sửa: giữ nguyên
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91170,'faq.editor117','Quản trị sửa hướng dẫn','root_admin','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience, category, question, answer, position, is_published, updated_by) VALUES ('teacher', 'Thi đấu', '${live}', 'Câu quản trị tự viết.', 90, true, 91170)`);
    const rows = await count('SELECT count(*) AS n FROM hk_faq');
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    expect(await faq('all', forgot)).toEqual([{ answer: expect.stringContaining('rồi bấm "Gửi mã xác thực"'), is_published: true, edited: false }]);
    // phần 5 (01/01/2027) đổi tiếp câu này theo cách mới: cửa sổ đổi mật khẩu tạm có nút "Hủy"
    expect(await faq('all', first)).toEqual([]);
    expect(await faq('all', 'Có phải đổi mật khẩu tạm ngay khi đăng nhập lần đầu không?')).toEqual([{ answer: expect.stringContaining('từ 6 ký tự, có chữ không dấu, số và ký tự đặc biệt'), is_published: true, edited: false }]);
    // phần 9 (02/01/2027) viết lại câu này theo trang "Tạo đề" hiện nay (thẻ, nút đúng tên)
    expect(await faq('teacher', compose)).toEqual([{ answer: expect.stringContaining('"Tải lên & Số hóa Word/PDF"'), is_published: true, edited: false }]);
    expect(await faq('teacher', live)).toEqual([
      { answer: expect.stringContaining('"Tạo phòng thi": chọn lớp và một bộ đề trong Thư viện học liệu'), is_published: true, edited: false },
      { answer: 'Câu quản trị tự viết.', is_published: true, edited: true },
    ]);
    expect(await faq('teacher', bug)).toEqual([{ answer: expect.stringContaining('"Gửi phản hồi"'), is_published: true, edited: false }]);
    expect(await faq('teacher', journey)).toEqual([expect.objectContaining({ is_published: false, edited: false })]);
    // câu mẫu đang hiện cho giáo viên không còn nói tới thứ không có trên trang
    expect(await count(`SELECT count(*) AS n FROM hk_faq WHERE audience IN ('teacher', 'all') AND is_published AND updated_by IS NULL
      AND (answer ILIKE '%mã QR%' OR answer LIKE '%8 ký tự%' OR answer LIKE '%Hành trình học%' OR answer LIKE '%Gửi yêu cầu hỗ trợ%' OR answer ILIKE '%ngân hàng câu hỏi%' OR answer LIKE '%nhờ giáo viên%' OR answer LIKE '%vẫn được giữ%')`)).toBe(0);
    // 117 thêm đúng chín câu Hướng dẫn: thang trợ giúp của học sinh (phần 3), tin nhắn của học sinh và giáo viên (phần 4), sáu câu của phần 9
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows + 9);
    // chạy lại không đổi gì thêm (kể cả thời điểm sửa)
    const snapshot = () => sql(url, "SELECT id, question, answer, is_published, updated_at FROM hk_faq WHERE audience IN ('teacher', 'all') ORDER BY id");
    const before = await snapshot();
    await sql(url, text);
    expect(await snapshot()).toEqual(before);
  });
  test('117 phần 2 (gộp từ 118) – bốn bước cho cả 13 chặng: năm chặng chưa có trận (Vườn không nhà trống, Bình Than, Diên Hồng, chuẩn bị 1287, Vạn Kiếp 1288) có trận trên tranh kiểu topdown; không ghi đè trận đã có, không xóa dòng', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 117)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const { normalizeStage } = await import('../src/saga/content');
    const stages = () => sql<{ code: string; status: string; content: any }>(url, 'SELECT code, status, content FROM hk_saga_stages ORDER BY id');
    const five = ['vuon-khong-nha-trong', 'binh-than', 'dien-hong', 'chuan-bi-1287', 'van-kiep-1288'];
    // trước phần 2: 8 chặng đang học có trận theo lượt kiểu cũ, 5 chặng không có (bước 3 "không bắt buộc")
    const before = await stages();
    const published = (rows: typeof before) => rows.filter((r) => r.status === 'published');
    expect(published(before)).toHaveLength(13);
    expect(published(before).filter((r) => !r.content.battle).map((r) => r.code).sort()).toEqual([...five].sort());
    const rows = await count('SELECT count(*) AS n FROM hk_saga_stages');
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    const after = await stages();
    // cả 13 chặng có trận; năm chặng mới là trận trên tranh với đúng chương của game 2D
    expect(published(after).every((r) => r.content.battle && typeof r.content.battle === 'object')).toBe(true);
    expect(Object.fromEntries(published(after).filter((r) => five.includes(r.code)).map((r) => [r.code, r.content.battle]))).toEqual({
      'vuon-khong-nha-trong': { mode: 'topdown', title: 'Phù Lỗ – Thăng Long', chapters: [2] },
      'binh-than': { mode: 'topdown', title: 'Bình Than – Diên Hồng', chapters: [4] },
      'dien-hong': { mode: 'topdown', title: 'Bình Than – Diên Hồng', chapters: [4] },
      'chuan-bi-1287': { mode: 'topdown', title: 'Vân Đồn', chapters: [9] },
      'van-kiep-1288': { mode: 'topdown', title: 'Vạn Kiếp – Nội Bàng', chapters: [10, 11] },
    });
    // nội dung còn lại của mọi chặng (kể cả 8 trận kiểu cũ và chặng nháp) giữ nguyên; nội dung mới vẫn đúng cấu trúc của máy chủ
    for (const r of after) {
      const old = before.find((x) => x.code === r.code)!;
      if (five.includes(r.code)) { const { battle: _n, ...rest } = r.content; const { battle: _o, ...was } = old.content; expect(rest).toEqual(was); }
      else expect(r.content).toEqual(old.content);
      if (r.status === 'published') expect(normalizeStage(r.content).battle).not.toBeNull();
    }
    expect(await count('SELECT count(*) AS n FROM hk_saga_stages')).toBe(rows);
    // chạy lại không ghi đè trận đã sửa sau đó
    await sql(url, `UPDATE hk_saga_stages SET content = jsonb_set(content, '{battle,title}', '"Tên trận đã sửa"') WHERE code = 'binh-than'`);
    const snapshot = await stages();
    await sql(url, text);
    expect(await stages()).toEqual(snapshot);
  });

  test('117 phần 3 (gộp từ 119) – bỏ Khiên Cơ Hội Thứ Hai: hoàn 40 vàng mỗi Khiên còn trong Kho đồ (tối đa 5, một lần), Khiên trong túi câu cá đổi thành Ngọc Bội Loại Trừ, mô tả Gợi ý 50/50 mới, thêm câu Hướng dẫn thang trợ giúp; không xóa dòng', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 117)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    // học sinh 91190: 2 Khiên + 1 Cuộn Sử Gợi Mở trong Kho đồ, Khiên câu được ở chặng 7 (casts + túi), chặng 8 không có Khiên;
    // 91191: 9 Khiên (chỉ hoàn tối đa 5 như số tối đa được giữ); 91192: không có Khiên
    await sql(url, `INSERT INTO app_users(id, username, full_name, role, password_hash, created_at) VALUES
        (91190, 'khien.a', 'Học sinh A', 'student', 'synthetic-hash', '2026-12-01'),
        (91191, 'khien.b', 'Học sinh B', 'student', 'synthetic-hash', '2026-12-01'),
        (91192, 'khien.c', 'Học sinh C', 'student', 'synthetic-hash', '2026-12-01');
      INSERT INTO hk_players(user_id, gold, appearance) VALUES
        (91190, 100, '{"outfit_id": 3, "saga_boosters": {"qty": {"luot-thu-lai": 2, "cuon-su-goi-mo": 1}, "xp_until": "2026-12-31T00:00:00.000Z"},
          "saga_fish": {"7": {"casts": ["goi-y-50-50", "luot-thu-lai", "dong-bang-gio"], "bag": {"luot-thu-lai": 1, "dong-bang-gio": 1}, "at": "2026-12-30T00:00:00.000Z"},
                        "8": {"casts": ["goi-y-50-50", "cuon-su-goi-mo", "dong-bang-gio"], "bag": {"cuon-su-goi-mo": 1}, "at": "2026-12-30T00:00:00.000Z"}}}'),
        (91191, 10, '{"saga_boosters": {"qty": {"luot-thu-lai": 9}}}'),
        (91192, 50, '{"saga_boosters": {"qty": {"dong-bang-gio": 2}}}')`);
    const players = () => sql<{ user_id: number; gold: number; appearance: any }>(url, 'SELECT user_id, gold, appearance FROM hk_players WHERE user_id BETWEEN 91190 AND 91192 ORDER BY user_id');
    const before = await players();
    const shop = () => sql<{ code: string; description: string }>(url, "SELECT code, description FROM hk_shop_items WHERE code = 'goi-y-50-50' ORDER BY id");
    expect((await shop()).length).toBeGreaterThan(0);
    const rows = { faq: await count('SELECT count(*) AS n FROM hk_faq'), shop: await count('SELECT count(*) AS n FROM hk_shop_items'), players: await count('SELECT count(*) AS n FROM hk_players') };
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    const after = await players();
    // 1) vàng hoàn đúng 40 / Khiên qua sổ cái, khóa Khiên bỏ khỏi Kho đồ, món khác giữ nguyên
    expect(after.map((r) => r.gold)).toEqual([180, 210, 50]);
    expect(await sql(url, "SELECT user_id, delta, reason, ref_key FROM hk_gold_ledger WHERE ref_key = 'refund:luot-thu-lai' ORDER BY user_id")).toEqual([
      { user_id: 91190, delta: 80, reason: 'shop', ref_key: 'refund:luot-thu-lai' },
      { user_id: 91191, delta: 200, reason: 'shop', ref_key: 'refund:luot-thu-lai' },
    ]);
    // (phần 8 chạy sau: túi của chặng 7 – Ngọc Bội vừa đổi từ Khiên, Đồng Hồ Cát – và chặng 8 – Cuộn Sử – vào Kho đồ)
    expect(after.map((r) => r.appearance.saga_boosters.qty)).toEqual([{ 'cuon-su-goi-mo': 2, 'ngoc-boi-loai-tru': 1, 'dong-bang-gio': 1 }, {}, { 'dong-bang-gio': 2 }]);
    expect(after[0].appearance.saga_boosters.xp_until).toBe('2026-12-31T00:00:00.000Z');
    // 2) Khiên câu được ở chặng 7 thành Ngọc Bội Loại Trừ (vẫn đủ 3 lượt câu), lượt câu của chặng 8 không đổi; túi của hai chặng đã chuyển vào Kho đồ (phần 8)
    expect(after[0].appearance.saga_fish['7']).toEqual({ casts: ['goi-y-50-50', 'ngoc-boi-loai-tru', 'dong-bang-gio'], bag: {}, at: '2026-12-30T00:00:00.000Z' });
    expect(after[0].appearance.saga_fish['8']).toEqual({ ...before[0].appearance.saga_fish['8'], bag: {} });
    const { saga_boosters: _a, saga_fish: _b, ...restA } = after[0].appearance;
    const { saga_boosters: _c, saga_fish: _d, ...wasA } = before[0].appearance;
    expect(restA).toEqual(wasA);
    expect(JSON.stringify(after)).not.toContain('luot-thu-lai');
    // 3) mô tả Gợi ý 50/50 mới; 4) câu Hướng dẫn thang trợ giúp của học sinh
    expect((await shop()).every((r) => r.description.startsWith('Chỉ để lại 2 phương án (1 đúng, 1 sai)'))).toBe(true);
    expect(await sql(url, "SELECT category, position, is_published, answer FROM hk_faq WHERE audience = 'student' AND question = 'Trợ giúp khi làm quiz tổng dùng thế nào?'")).toEqual([
      { category: 'Bắt đầu', position: 3, is_published: true, answer: expect.stringContaining('"Mốc Neo Sử Liệu"') },
    ]);
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows.faq + 9); // ba câu của phần 3 và 4, sáu câu của phần 9
    expect(await count('SELECT count(*) AS n FROM hk_shop_items')).toBe(rows.shop);
    expect(await count('SELECT count(*) AS n FROM hk_players')).toBe(rows.players);
    // chạy lại không hoàn vàng lần hai, không thêm câu Hướng dẫn
    const snapshot = await players();
    await sql(url, text);
    expect(await players()).toEqual(snapshot);
    expect(await count("SELECT count(*) AS n FROM hk_gold_ledger WHERE ref_key = 'refund:luot-thu-lai'")).toBe(2);
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows.faq + 9);
  });

  test('117 phần 4 (gộp từ 120) – tin nhắn của học sinh giống giáo viên: hai câu Hướng dẫn (học sinh nhắn thầy cô, giáo viên đọc và trả lời), không đổi dòng cũ, chạy lại không trùng', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 117)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const faq = () => sql<{ id: number; audience: string; category: string; question: string; answer: string; position: number; is_published: boolean }>(url, 'SELECT id, audience, category, question, answer, position, is_published FROM hk_faq ORDER BY id');
    const before = await faq();
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    const after = await faq();
    // dòng cũ của học sinh giữ mã, câu hỏi, nhóm, vị trí và trạng thái (phần 9 chỉ sửa chữ câu trả lời theo trang hiện nay)
    const oldIds = new Set(before.map((r) => r.id));
    const keep = ({ answer: _answer, ...rest }: (typeof before)[number]) => rest;
    expect(after.filter((r) => oldIds.has(r.id) && r.audience === 'student').map(keep)).toEqual(before.filter((r) => r.audience === 'student').map(keep));
    const added = after.filter((r) => !oldIds.has(r.id) && /nhắn/i.test(r.question)); // hai câu của phần 4 ("Nhắn tin…", "…tin nhắn…")
    expect(added.map(({ id: _id, answer: _answer, ...rest }) => rest)).toEqual([
      { audience: 'student', category: 'Lớp học', question: 'Nhắn tin cho thầy cô thế nào?', position: 6, is_published: true },
      { audience: 'teacher', category: 'Lớp học', question: 'Đọc và trả lời tin nhắn của học sinh ở đâu?', position: 1, is_published: true },
    ]);
    // câu trả lời chỉ nói chữ có trên trang
    const [student, teacher] = added.map((r) => r.answer);
    for (const word of ['"Tin nhắn"', '"Soạn tin nhắn"', '"Chọn thầy cô"', '"Thầy cô của em"', '"Tất cả thầy cô"', '"Gửi"', '"Đã gửi"', '"Trả lời"', 'tối đa 10 thầy cô', 'tối đa 20 tin nhắn']) expect(student).toContain(word);
    for (const word of ['"Tin nhắn"', '"Hộp thư đến"', '"Trả lời"', '"Đã gửi"']) expect(teacher).toContain(word);
    // câu của học sinh đứng ngay sau "Vào lớp của thầy cô thế nào?" (cùng vị trí 6, id lớn hơn), trước "Thầy cô cho thi trên lớp thì vào đâu?"
    const order = (await sql<{ question: string }>(url, "SELECT question FROM hk_faq WHERE is_published AND audience = 'student' ORDER BY position, id")).map((r) => r.question);
    expect(order.indexOf('Nhắn tin cho thầy cô thế nào?')).toBe(order.indexOf('Vào lớp của thầy cô thế nào?') + 1);
    // chạy lại không thêm câu trùng
    await sql(url, text);
    expect(await faq()).toEqual(after);
  });

  test('117 phần 5–7 (01/01/2027) – mật khẩu tạm có nút "Hủy" (cột password_prompt_skipped_at), giáo viên không còn soạn thông báo, trang Thông báo kiểu hộp thư: câu quản trị đã sửa giữ nguyên, chạy lại không đổi', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 117)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    const column = () => count("SELECT count(*) AS n FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'app_users' AND column_name = 'password_prompt_skipped_at'");
    const cell = () => sql<{ allowed: boolean; baseline: boolean }>(url, "SELECT allowed, baseline FROM hk_permissions WHERE feature_key = 'announce' AND role = 'teacher'");
    const faq = (audience: string, question: string) =>
      sql<{ answer: string; is_published: boolean }>(url, 'SELECT answer, is_published FROM hk_faq WHERE audience = $1 AND question = $2 ORDER BY id', [audience, question]);
    const teacherNotice = 'Gửi thông báo tới lớp và đặt lịch gửi?';
    const schoolNotice = 'Gửi thông báo cho cả trường, một khối hoặc một số lớp?';
    const schoolMail = 'Gửi thông báo và hẹn ngày giờ gửi thế nào?';
    // trước 117: chưa có cột, giáo viên còn quyền soạn thông báo, hai câu Hướng dẫn cũ
    expect(await column()).toBe(0);
    expect(await cell()).toEqual([{ allowed: true, baseline: true }]);
    expect(await faq('teacher', teacherNotice)).toEqual([expect.objectContaining({ is_published: true })]);
    expect(await faq('school_admin', schoolNotice)).toEqual([expect.objectContaining({ answer: expect.stringContaining('Thông báo của trường'), is_published: true })]);
    const users = await count('SELECT count(*) AS n FROM app_users');
    // một câu cùng tên do quản trị tự sửa: giữ nguyên
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91175,'faq.editor1175','Quản trị sửa hướng dẫn','root_admin','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience, category, question, answer, position, is_published, updated_by) VALUES ('school_admin', 'Thông báo', '${schoolNotice}', 'Câu quản trị tự viết.', 90, true, 91175)`);
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // phần 5: cột mới để trống cho mọi tài khoản sẵn có
    expect(await column()).toBe(1);
    expect(await count('SELECT count(*) AS n FROM app_users WHERE password_prompt_skipped_at IS NOT NULL')).toBe(0);
    expect(await count('SELECT count(*) AS n FROM app_users')).toBe(users + 1);
    // phần 6: ô "Gửi thông báo / Giáo viên" tắt hẳn, câu Hướng dẫn của giáo viên ẩn (không xóa)
    expect(await cell()).toEqual([{ allowed: false, baseline: false }]);
    expect(await faq('teacher', teacherNotice)).toEqual([expect.objectContaining({ is_published: false })]);
    expect(await count("SELECT count(*) AS n FROM hk_permissions WHERE feature_key = 'announce' AND role IN ('school_admin', 'root_admin') AND allowed AND baseline")).toBe(2);
    // phần 7: câu của quản trị trường nói đúng chữ trên trang mới; câu quản trị tự sửa giữ nguyên
    const [mail] = await faq('school_admin', schoolMail);
    for (const word of ['"Thông báo"', '"Soạn thông báo"', '"Đến"', '"Chọn người nhận"', '"Xong"', '"Gửi"', '"Hẹn giờ gửi"', '"Đặt lịch gửi"', '"Đã hẹn giờ"', '"Gửi ngay"', '"Đổi giờ gửi"', '"Sửa"', '"Hủy lịch gửi"', '"Đã gửi"']) expect(mail.answer).toContain(word);
    expect(await faq('school_admin', schoolNotice)).toEqual([{ answer: 'Câu quản trị tự viết.', is_published: true }]);
    // chạy lại không đổi gì
    const snapshot = async () => [await cell(), await sql(url, 'SELECT id, question, answer, is_published FROM hk_faq ORDER BY id'), await sql(url, 'SELECT note FROM hk_permission_features ORDER BY key')];
    const once = await snapshot();
    await sql(url, text);
    expect(await snapshot()).toEqual(once);
  });

  test('117 phần 8 (01/01/2027) – đồ câu cá vào Kho đồ: túi riêng của từng chặng chuyển vào Kho đồ (Gợi ý 50/50 vào hk_inventory, món khác cộng vào saga_boosters, tối đa 99), khóa lạ và lượt câu giữ nguyên, câu Hướng dẫn thang trợ giúp nói ba quyền hỏi ý kiến; chạy lại không cộng lần hai', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 117)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    // 91200: túi hai chặng (50/50, Cuộn Sử đã có 98 → tối đa 99, Đồng Hồ Cát, một khóa lạ, một giá trị hỏng), đã có 2 Gợi ý 50/50 trong Kho đồ;
    // 91201: chỉ có Gợi ý 50/50 trong túi, chưa có trong Kho đồ; 91202: chưa câu cá
    await sql(url, `INSERT INTO app_users(id, username, full_name, role, password_hash, created_at) VALUES
        (91200, 'cau.ca.a', 'Học sinh A', 'student', 'synthetic-hash', '2026-12-01'),
        (91201, 'cau.ca.b', 'Học sinh B', 'student', 'synthetic-hash', '2026-12-01'),
        (91202, 'cau.ca.c', 'Học sinh C', 'student', 'synthetic-hash', '2026-12-01');
      INSERT INTO hk_players(user_id, gold, appearance) VALUES
        (91200, 100, '{"outfit_id": 4, "saga_boosters": {"qty": {"cuon-su-goi-mo": 98, "hoi-rong-con": 1}, "xp_boost_until": null},
          "saga_fish": {"3": {"casts": ["cuon-su-goi-mo", "goi-y-50-50", "dong-bang-gio"], "bag": {"cuon-su-goi-mo": 1, "goi-y-50-50": 1, "dong-bang-gio": 1}, "at": "2026-12-30T00:00:00.000Z"},
                        "4": {"casts": ["cuon-su-goi-mo", "nghe-lai-rong-con"], "bag": {"cuon-su-goi-mo": 2, "la-la": 1, "nghe-lai-rong-con": "x"}, "at": "2026-12-31T00:00:00.000Z"},
                        "5": {"casts": [], "at": ""}}}'),
        (91201, 10, '{"saga_fish": {"1": {"casts": ["goi-y-50-50"], "bag": {"goi-y-50-50": 2}, "at": ""}, "2": {"casts": ["goi-y-50-50"], "bag": {"goi-y-50-50": 1}, "at": ""}}}'),
        (91202, 50, '{"outfit_id": 2}');
      INSERT INTO hk_inventory(user_id, item_id, qty)
        SELECT 91200, id, 2 FROM hk_shop_items WHERE code = 'goi-y-50-50' AND kind = 'hint' ORDER BY school_id NULLS FIRST, id LIMIT 1`);
    const players = () => sql<{ user_id: number; gold: number; appearance: any }>(url, 'SELECT user_id, gold, appearance FROM hk_players WHERE user_id BETWEEN 91200 AND 91202 ORDER BY user_id');
    const hints = () => sql<{ user_id: number; qty: number }>(url, "SELECT i.user_id, sum(i.qty)::int AS qty FROM hk_inventory i JOIN hk_shop_items s ON s.id = i.item_id WHERE s.kind = 'hint' AND i.user_id BETWEEN 91200 AND 91202 GROUP BY i.user_id ORDER BY i.user_id");
    const question = 'Trợ giúp khi làm quiz tổng dùng thế nào?';
    const before = await players();
    const rows = { players: await count('SELECT count(*) AS n FROM hk_players'), inventory: await count('SELECT count(*) AS n FROM hk_inventory'), faq: await count('SELECT count(*) AS n FROM hk_faq') };
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    const after = await players();
    // 1) món hỗ trợ cộng vào Kho đồ (tối đa 99), túi bỏ các món đã chuyển; khóa lạ giữ nguyên; lượt câu, thời điểm và phần khác của appearance giữ nguyên
    expect(after[0].appearance.saga_boosters).toEqual({ qty: { 'cuon-su-goi-mo': 99, 'hoi-rong-con': 1, 'dong-bang-gio': 1 }, xp_boost_until: null });
    expect(after[0].appearance.saga_fish).toEqual({
      3: { ...before[0].appearance.saga_fish['3'], bag: {} },
      4: { ...before[0].appearance.saga_fish['4'], bag: { 'la-la': 1 } },
      5: before[0].appearance.saga_fish['5'],
    });
    expect(after[0].appearance.outfit_id).toBe(4);
    expect(after[1].appearance).toEqual({ saga_fish: { 1: { casts: ['goi-y-50-50'], bag: {}, at: '' }, 2: { casts: ['goi-y-50-50'], bag: {}, at: '' } } });
    expect(after[2]).toEqual(before[2]);
    expect(after.map((r) => r.gold)).toEqual(before.map((r) => r.gold));
    // 2) Gợi ý 50/50 trong túi vào hk_inventory (cộng vào dòng sẵn có)
    expect(await hints()).toEqual([{ user_id: 91200, qty: 3 }, { user_id: 91201, qty: 3 }]);
    // 3) câu Hướng dẫn nói đúng trang mới
    const [faq] = await sql<{ answer: string }>(url, "SELECT answer FROM hk_faq WHERE audience = 'student' AND question = $1", [question]);
    for (const word of ['"Hỏi ý kiến"', '"Hỏi Ý Kiến Quân Sĩ"', '"Hỏi Nhà Thông Thái"', '"Hỏi Rồng Con Đồng Hành"', '"Kho đồ"', '"Cửa hàng" → "Hỗ trợ"']) expect(faq.answer).toContain(word);
    expect(faq.answer).not.toMatch(/túi gợi ý|không trừ Kho đồ/);
    expect(await count('SELECT count(*) AS n FROM hk_players')).toBe(rows.players);
    expect(await count('SELECT count(*) AS n FROM hk_inventory')).toBe(rows.inventory + 1);
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows.faq + 9); // ba câu của phần 3 và 4, sáu câu của phần 9; phần 8 không thêm câu
    // chạy lại: túi đã rỗng, không cộng lần hai, không đổi thời điểm sửa
    const snapshot = async () => [await players(), await hints(), await sql(url, 'SELECT id, answer, updated_at FROM hk_faq ORDER BY id'), await sql(url, 'SELECT user_id, updated_at FROM hk_players ORDER BY user_id')];
    const once = await snapshot();
    await sql(url, text);
    expect(await snapshot()).toEqual(once);
  });

  test('117 phần 9 (02/01/2027) – Trợ giúp của từng trang nói đúng chữ trên trang: sửa câu của quản trị trường và học sinh (đổi tên câu nói tới thứ không có), nhóm "Thống kê" cho câu của giáo viên, ẩn câu Khảo sát, thêm sáu câu; câu quản trị đã sửa giữ nguyên, câu còn chữ cũ được sửa, chạy lại không đổi', async () => {
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    const text = readFileSync(join(dir, change), 'utf8');
    expect(text).not.toMatch(/\b(DELETE|DROP|TRUNCATE)\b/i);
    for (const name of readdirSync(dir).filter((name) => /^\d+_.*\.sql$/.test(name) && Number(name.split('_')[0]) >= 117)) renameSync(join(dir, name), join(dir, `${name}.held`));
    await m.applyMigrations(url, dir);
    type Row = { category: string; position: number; answer: string; is_published: boolean; edited: boolean };
    const faq = (audience: string, question: string) =>
      sql<Row>(url, 'SELECT category, position, answer, is_published, updated_by IS NOT NULL AS edited FROM hk_faq WHERE audience = $1 AND question = $2 ORDER BY id', [audience, question]);
    const survey = 'Tạo khảo sát trải nghiệm cho học sinh, giáo viên?';
    const stats = 'Xem tiến độ lớp và học sinh cần hỗ trợ ở đâu?';
    const report = 'Xem báo cáo của trường và xuất file?';
    // quản trị trường: tên cũ → tên mới, nhóm, vị trí và chữ phải có trên trang
    const renamed: [string, string, string, number, string[]][] = [
      ['Thiết lập năm học và khối lớp như thế nào?', 'Sửa thông tin trường và thêm năm học ở đâu?', 'Trường và năm học', 1, ['"Sửa thông tin"', '"Thêm năm học"', 'khối 6, 7, 8, 9']],
      ['Tạo tài khoản giáo viên, học sinh hàng loạt?', 'Thêm giáo viên, học sinh từng người hoặc từ Excel?', 'Tài khoản', 2, ['"Nhập từ Excel"', '"Tải file mẫu"', '"Tải danh sách tài khoản (CSV)"']],
      ['Xếp lớp, chuyển lớp và mở lại lớp?', 'Tạo lớp, phân công giáo viên và xếp học sinh vào lớp?', 'Lớp học', 3, ['"Tạo lớp"', '"Lưu trữ"', '"Khôi phục"', '"Phân công lớp"', '"Duyệt thay đổi"']],
      [report, 'Xem thống kê của trường và xuất báo cáo?', 'Thống kê', 5, ['"Thống kê trường"', '"Lớp và học sinh"', '"Sử dụng và Trợ lý học tập"', '"Xuất PDF"']],
    ];
    // sáu câu mới: người xem, nhóm, câu hỏi, vị trí và chữ phải có trên trang
    const added: [string, string, string, number, string[]][] = [
      ['all', 'Tài khoản', 'Đổi mật khẩu và bật xác thực hai lớp ở đâu?', 4, ['"Đăng nhập và bảo mật"', '"Đổi mật khẩu"', '"Tắt xác thực hai lớp"', '8 mã dự phòng']],
      ['school_admin', 'Tài khoản', 'Xem mật khẩu tạm và cấp lại mật khẩu ở đâu?', 2, ['"Mật khẩu tài khoản"', '"Hiện mật khẩu"', '"Cấp lại và gửi email"']],
      ['school_admin', 'Tài khoản', 'Khóa tài khoản hoặc tắt xác thực hai lớp giúp người dùng?', 2, ['"Lý do khóa"', '"Khóa tài khoản"', '"Mở khóa"', '"Tắt xác thực hai lớp"']],
      ['student', 'Bắt đầu', 'Chọn và mua vũ khí, trang phục trước trận thế nào?', 3, ['"Chuẩn bị vào trận"', '"Mua và cầm"', '"Mua và mặc"', '"Vào trận"', '"Vũ khí và trang phục"', '"Đánh tiếp"']],
      ['student', 'Trợ lý học tập', 'Lộ trình ôn tập ở Trợ lý học tập dùng thế nào?', 8, ['"Năng lực & Lộ trình ôn tập"', '"Làm bài kiểm tra đầu vào"', '"Luyện ngay"', '"Hỏi Tiểu Tướng"']],
      ['teacher', 'Lớp học', 'Muốn đổi giáo viên phụ trách lớp thì làm sao?', 1, ['"Đề nghị đổi giáo viên"', '"Tôi cam kết bàn giao lớp"', '"Gửi đơn"', '"Rút đơn"']],
    ];
    // trước 117: câu cũ nói tới khối lớp, nút "Nhập Excel", mục "Báo cáo" xuất Excel, mục "Khảo sát" đã bỏ; câu của học sinh còn "học thẻ", giới hạn lượt hỏi
    for (const [was, now] of renamed) {
      expect(await faq('school_admin', was)).toEqual([expect.objectContaining({ is_published: true, edited: false })]);
      expect(await faq('school_admin', now)).toEqual([]);
    }
    expect(await faq('school_admin', report)).toEqual([expect.objectContaining({ category: 'Báo cáo', answer: expect.stringContaining('xuất Excel') })]);
    expect(await faq('school_admin', survey)).toEqual([expect.objectContaining({ is_published: true, edited: false })]);
    expect(await faq('student', 'Hai chuỗi ngày tính thế nào?')).toEqual([expect.objectContaining({ answer: expect.stringContaining('học thẻ') })]);
    expect(await faq('student', 'Trợ lý học tập có an toàn và chính xác không?')).toEqual([expect.objectContaining({ answer: expect.stringContaining('số lượt hỏi') })]);
    const [statsBefore] = await faq('teacher', stats);
    expect(statsBefore).toEqual(expect.objectContaining({ category: 'Báo cáo', is_published: true, edited: false }));
    for (const [audience, , question] of added) expect(await faq(audience, question)).toEqual([]);
    // hai câu do quản trị tự sửa (một câu mang tên cũ sẽ đổi): giữ nguyên
    await sql(url, `INSERT INTO app_users(id,username,full_name,role,password_hash,is_active,created_at) VALUES (91179,'faq.editor1179','Quản trị sửa hướng dẫn','root_admin','fixture-hash',1,'2026-01-01');
      INSERT INTO hk_faq(audience, category, question, answer, position, is_published, updated_by) VALUES
        ('student', 'Thách đấu', 'Thách đấu với bạn thế nào?', 'Câu quản trị tự viết.', 90, true, 91179),
        ('school_admin', 'Báo cáo', '${report}', 'Câu quản trị tự viết.', 91, true, 91179)`);
    const rows = await count('SELECT count(*) AS n FROM hk_faq');
    renameSync(join(dir, `${change}.held`), join(dir, change));
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    // 1) câu của quản trị trường mang tên mới, đúng nhóm và vị trí, nói đúng chữ trên trang; câu tên cũ chỉ còn bản quản trị tự viết
    for (const [was, now, category, position, words] of renamed) {
      expect(await faq('school_admin', was)).toEqual(was === report ? [{ category: 'Báo cáo', position: 91, answer: 'Câu quản trị tự viết.', is_published: true, edited: true }] : []);
      const found = await faq('school_admin', now);
      expect(found).toEqual([{ category, position, answer: expect.any(String), is_published: true, edited: false }]);
      for (const word of words) expect(found[0].answer).toContain(word);
    }
    for (const [question, words] of [
      ['Xem ai đã làm gì trong trường?', ['"Thao tác"', '"Đăng nhập"']],
      ['Gửi yêu cầu hỗ trợ tới quản trị tổng?', ['"Gửi phản hồi"', '1,5 MB', 'ô "Trả lời thêm" rồi bấm "Gửi trả lời"']],
    ] as [string, string[]][]) {
      const [found] = await faq('school_admin', question);
      for (const word of words) expect(found.answer).toContain(word);
    }
    // 2) câu Khảo sát ẩn (không xóa); câu thống kê của giáo viên sang nhóm "Thống kê", chữ giữ nguyên
    expect(await faq('school_admin', survey)).toEqual([expect.objectContaining({ is_published: false, edited: false })]);
    expect(await faq('teacher', stats)).toEqual([{ ...statsBefore, category: 'Thống kê' }]);
    // 3) câu của học sinh: bốn bước đúng tên, chuỗi ngày, Trợ lý học tập không giới hạn lượt hỏi, Thách đấu; câu quản trị tự viết giữ nguyên
    const [start] = await faq('student', 'Bắt đầu học từ đâu?');
    for (const word of ['"Nghe kể chuyện"', '"Học thẻ kiến thức"', '"Vào trận đánh"', '"Xem kết quả"', '"Kho đồ"']) expect(start.answer).toContain(word);
    const [streak] = await faq('student', 'Hai chuỗi ngày tính thế nào?');
    for (const word of ['"Đóng băng chuỗi"', '"Phục hồi chuỗi"']) expect(streak.answer).toContain(word);
    expect(streak.answer).not.toContain('học thẻ');
    const [tutor] = await faq('student', 'Trợ lý học tập có an toàn và chính xác không?');
    expect(tutor.answer).toContain('"Câu trả lời chưa chính xác?"');
    expect(tutor.answer).not.toContain('số lượt hỏi');
    const duel = await faq('student', 'Thách đấu với bạn thế nào?');
    expect(duel).toEqual([
      { category: 'Thách đấu', position: 9, answer: expect.stringContaining('"Nhận lời"'), is_published: true, edited: false },
      { category: 'Thách đấu', position: 90, answer: 'Câu quản trị tự viết.', is_published: true, edited: true },
    ]);
    expect(duel[0].answer).toContain('"Đấu tiếp"');
    // 4) sáu câu mới đúng người xem, nhóm, vị trí và chữ; ở nhóm "Bắt đầu", câu mua đồ đứng sau câu về tim và câu thang trợ giúp (cùng vị trí 3, thêm sau)
    for (const [audience, category, question, position, words] of added) {
      const found = await faq(audience, question);
      expect(found).toEqual([{ category, position, answer: expect.any(String), is_published: true, edited: false }]);
      for (const word of words) expect(found[0].answer).toContain(word);
    }
    const order = (await sql<{ question: string }>(url, "SELECT question FROM hk_faq WHERE is_published AND audience = 'student' ORDER BY position, id")).map((r) => r.question);
    expect(order.indexOf('Trợ giúp khi làm quiz tổng dùng thế nào?')).toBe(order.indexOf('Trả lời sai thì sao? Tim là gì?') + 1);
    expect(order.indexOf('Chọn và mua vũ khí, trang phục trước trận thế nào?')).toBe(order.indexOf('Trợ giúp khi làm quiz tổng dùng thế nào?') + 1);
    expect(order.indexOf('Lộ trình ôn tập ở Trợ lý học tập dùng thế nào?')).toBe(order.indexOf('Trợ lý học tập có an toàn và chính xác không?') + 1);
    // 5) không câu mẫu đang hiện nào còn nói tới nút, mục đã bỏ hay giới hạn không còn
    expect(await count(`SELECT count(*) AS n FROM hk_faq WHERE is_published AND updated_by IS NULL
      AND (answer LIKE '%"Gửi yêu cầu hỗ trợ"%' OR answer LIKE '%"Nhập Excel"%' OR answer LIKE '%Mục "Báo cáo"%' OR answer LIKE '%Mục "Khảo sát"%'
        OR answer LIKE '%"Đặt mật khẩu mới"%' OR answer LIKE '%học thẻ,%' OR answer LIKE '%số lượt hỏi%' OR question LIKE '%khối lớp%')`)).toBe(0);
    expect(await count('SELECT count(*) AS n FROM hk_faq')).toBe(rows + 9); // ba câu của phần 3 và 4, sáu câu của phần 9; không xóa dòng nào
    // 6) CSDL đã chạy bản 117 trước (như Supabase): câu còn chữ cũ, tên cũ, nhóm cũ, câu Khảo sát còn hiện → chạy lại thì về đúng trạng thái cuối
    const state = () => sql(url, 'SELECT id, audience, category, question, answer, position, is_published, updated_by FROM hk_faq ORDER BY id');
    const final = await state();
    await sql(url, `UPDATE hk_faq SET answer = 'Chữ cũ.' WHERE updated_by IS NULL AND ((audience = 'all' AND question = 'Có phải đổi mật khẩu tạm ngay khi đăng nhập lần đầu không?')
        OR (audience = 'student' AND question IN ('Trợ giúp khi làm quiz tổng dùng thế nào?', 'Hai chuỗi ngày tính thế nào?')) OR (audience = 'teacher' AND question = 'Soạn câu hỏi và bộ đề ở đâu?'));
      UPDATE hk_faq SET question = '${report}', category = 'Báo cáo', answer = 'Chữ cũ.' WHERE audience = 'school_admin' AND question = 'Xem thống kê của trường và xuất báo cáo?' AND updated_by IS NULL;
      UPDATE hk_faq SET category = 'Báo cáo' WHERE audience = 'teacher' AND question = '${stats}';
      UPDATE hk_faq SET is_published = true WHERE audience = 'school_admin' AND question = '${survey}'`);
    expect(await state()).not.toEqual(final);
    await sql(url, text);
    expect(await state()).toEqual(final);
    // chạy lại lần nữa không đổi gì (kể cả thời điểm sửa)
    const full = () => sql(url, 'SELECT id, category, question, answer, position, is_published, updated_at FROM hk_faq ORDER BY id');
    const once = await full();
    await sql(url, text);
    expect(await full()).toEqual(once);
  });

  test('117 là migration lặp lại: CSDL đã chạy 117 bản cũ và 118–120 (như Supabase ngày 01/01/2027) thì runner xóa lịch sử 118–120, chạy lại 117 một lần mà dữ liệu không đổi; sửa 117 thì chạy lại, file mang số đã gộp hay sửa migration khác vẫn bị từ chối', async () => {
    await m.applyMigrations(url, dir);
    const change = readdirSync(dir).find((name) => name.startsWith('117_'))!;
    expect([...m.REPEATABLE]).toEqual([117]);
    expect(Object.fromEntries(m.ABSORBED)).toEqual({ 118: 117, 119: 117, 120: 117 });
    expect([117, 118, 119, 120, 116].map(m.canonicalVersion)).toEqual([117, 117, 117, 117, 116]);
    // lịch sử như Supabase: 117 bản 28/12/2026 (checksum khác) và ba dòng 118–120 đã chạy
    await sql(url, `UPDATE app_schema_migrations SET checksum = 'checksum-117-ban-cu' WHERE version = 117;
      INSERT INTO app_schema_migrations (version, name, checksum) VALUES
        (118, '118_bon_buoc_ca_13_chang.sql', 'checksum-118'), (119, '119_thang_tro_giup_bo_khien.sql', 'checksum-119'), (120, '120_tin_nhan_hoc_sinh.sql', 'checksum-120')`);
    expect((await m.migrationStatus(url, dir)).filter((s) => !s.applied)).toEqual([{ name: change, applied: false }]);
    const data = async () => (await sql(url, `SELECT
        (SELECT jsonb_agg(to_jsonb(f) ORDER BY id) FROM hk_faq f) AS faq,
        (SELECT jsonb_agg(jsonb_build_object('code', code, 'content', content, 'updated_at', updated_at) ORDER BY id) FROM hk_saga_stages) AS stages,
        (SELECT jsonb_agg(to_jsonb(i) ORDER BY id) FROM hk_shop_items i) AS shop,
        (SELECT count(*) FROM hk_gold_ledger) AS ledger`))[0];
    const before = await data();
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    const history = await sql<{ version: string; name: string; checksum: string }>(url, 'SELECT version, name, checksum FROM app_schema_migrations WHERE version >= 117 ORDER BY version');
    expect(history.map((r) => [Number(r.version), r.name])).toEqual([[117, change]]);
    expect(history[0].checksum).toMatch(/^[0-9a-f]{64}$/);
    expect(await count('SELECT count(*) AS n FROM app_schema_migrations')).toBe(TOTAL);
    expect(await count('SELECT max(version) AS n FROM app_schema_migrations')).toBe(117);
    // chạy lại cả file không đổi dữ liệu nào (kể cả thời điểm sửa); lần khởi động sau không chạy gì
    expect(await data()).toEqual(before);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    expect((await m.migrationStatus(url, dir)).every((s) => s.applied)).toBe(true);
    // file mang số đã gộp bị từ chối
    writeFileSync(join(dir, '119_tro_lai.sql'), 'SELECT 1;');
    await expect(m.applyMigrations(url, dir)).rejects.toThrow(/merged into 117/);
    rmSync(join(dir, '119_tro_lai.sql'));
    // nội dung 117 đổi (thêm lệnh chạy lại được) thì chạy lại đúng 117 và ghi checksum mới
    const path = join(dir, change);
    writeFileSync(path, readFileSync(path, 'utf8') + '\n-- phần thêm sau\nUPDATE public.hk_faq SET position = position WHERE false;\n');
    expect(await m.applyMigrations(url, dir)).toEqual([change]);
    expect(await m.applyMigrations(url, dir)).toEqual([]);
    // migration khác bị sửa vẫn bị từ chối; lịch sử thiếu số không thuộc diện gộp vẫn bị từ chối
    const old = join(dir, '116_trang_lop_bo_ngan_hang_cau_hoi.sql');
    writeFileSync(old, readFileSync(old, 'utf8') + '\n-- changed after applying\n');
    await expect(m.applyMigrations(url, dir)).rejects.toThrow(/was changed/);
    await sql(url, "INSERT INTO app_schema_migrations (version, name, checksum) VALUES (121, '121_khong_co_file.sql', 'x')");
    await expect(m.migrationStatus(url, dir)).rejects.toThrow(/was changed|is missing/);
  });
});
