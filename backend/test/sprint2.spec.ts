/**
 * Sprint 2, phần quản trị viên trường học (HK.QT.010–040): thông tin trường, năm học, khối lớp, giáo viên, học sinh, lớp học,
 * nhập/xuất Excel có xem trước, nhân bản lớp sang năm học mới. HTTP thật trên PostgreSQL tạm; email chỉ ghi nhận trong bộ nhớ.
 */
import { activate, adminLogin, call, download, hasPostgres, makeXlsx, Started, startApp, upload, vnYY } from './harness';
import type { MailService } from '../src/admin/mail.service';
import type { DatabaseService } from '../src/database/database.service';

let s: Started, db: DatabaseService, mail: MailService, root: string;
const PW = 'Matkhau-12345';
const api = (method: string, path: string, body?: unknown, token = root) => call(s.base, method, path, body, token);
const TEACHER_HEADER = ['Họ và tên *', 'Email *', 'Bộ môn', 'Số điện thoại', 'Mã giáo viên', 'Ngày sinh'];
const STUDENT_HEADER = ['Mã học sinh', 'Họ và tên *', 'Ngày sinh *', 'Giới tính', 'Lớp', 'Email', 'Email phụ huynh', 'SĐT'];

async function readRows(buffer: Buffer): Promise<string[][]> {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  const rows: string[][] = [];
  workbook.worksheets[0].eachRow((row) => rows.push((row.values as unknown[]).slice(1).map((v) => String(v ?? ''))));
  return rows;
}

(hasPostgres() ? describe : describe.skip)('Sprint 2 – quản trị viên trường học', () => {
  let A: { id: number; token: string }, B: { id: number; token: string };
  let y25: number, y26: number;
  const qa = (method: string, path: string, body?: unknown) => api(method, path, body, A.token);

  async function school(code: string, name: string, email: string) {
    const created = await api('POST', '/api/admin/schools', { school_code: code, name, admin: { full_name: `Quản Trị ${code}`, email } });
    const active = await activate(s.base, created.body.admin.username, created.body.temporary_password, PW, 'school_admin');
    return { id: created.body.school.id as number, token: active.token };
  }

  beforeAll(async () => {
    s = await startApp('sprint2_test');
    db = s.moduleRef.get((await import('../src/database/database.service')).DatabaseService);
    mail = s.moduleRef.get((await import('../src/admin/mail.service')).MailService);
    root = await adminLogin(s.base);
    A = await school('8001', 'THCS Quản Lý A', 'qt8001@example.edu.vn');
    B = await school('8002', 'THCS Quản Lý B', 'qt8002@example.edu.vn');
  });
  afterAll(async () => { await s?.close(); });

  // ------------------------------------------------------------------ HK.QT.010–011
  test('HK.QT.010/011 xem và cập nhật thông tin trường; không tự đổi mã trường hay vô hiệu hóa trường', async () => {
    const view = await qa('GET', '/api/admin/school');
    expect(view.body).toMatchObject({ id: A.id, school_code: '8001', name: 'THCS Quản Lý A', is_active: true, counts: { admins: 1, teachers: 0, students: 0, classes: 0 }, current_year: null });
    const change = {
      name: '  THCS   Quản Lý   A  (đã đổi) ', logo_url: 'https://example.edu.vn/logo.png', address: '12 Phố Thử, Hà Nội', contact_name: 'Thầy Hiệu Trưởng', contact_email: 'HieuTruong@Example.edu.vn', contact_phone: '024 1234 5678',
      school_code: '9999', is_active: false,
    };
    // 18/11/2026: người liên hệ là tài khoản quản trị viên trường – điện thoại phải đúng 10 số (ghép tên đăng nhập); sai thì từ chối cả yêu cầu, tên trường cũng không đổi
    expect((await qa('PATCH', '/api/admin/school', change)).status).toBe(422);
    expect((await qa('GET', '/api/admin/school')).body).toMatchObject({ name: 'THCS Quản Lý A', logo_url: null });
    const edited = await qa('PATCH', '/api/admin/school', { ...change, contact_phone: '0241234567', contact_birth_date: '1980-02-03' });
    expect(edited.body).toMatchObject({ school_code: '8001', is_active: true, name: 'THCS Quản Lý A (đã đổi)', logo_url: 'https://example.edu.vn/logo.png', address: '12 Phố Thử, Hà Nội', contact_email: 'hieutruong@example.edu.vn',
      reissued: { full_name: 'Thầy Hiệu Trưởng', email: 'hieutruong@example.edu.vn', self: true } });
    // đổi người liên hệ là chính mình thì phiên cũ hết hạn: đăng nhập lại bằng thông tin mới
    expect((await qa('GET', '/api/admin/school')).status).toBe(401);
    A = { ...A, token: (await activate(s.base, edited.body.reissued.username.toLowerCase(), edited.body.reissued.temporary_password, PW, 'school_admin')).token };
    expect((await qa('PATCH', '/api/admin/school', { logo_url: 'http://khong-https/logo.png' })).status).toBe(422);
    expect((await qa('PATCH', '/api/admin/school', { name: 'A' })).status).toBe(422);
    expect((await qa('PATCH', '/api/admin/school', { contact_email: 'khong-phai-email' })).status).toBe(422);
  });

  // ------------------------------------------------------------------ HK.QT.012
  test('HK.QT.012 năm học: thêm, sửa, kích hoạt (một năm hoạt động), kết thúc; năm đã kết thúc không sửa được', async () => {
    for (const bad of [{ label: '2025-2027' }, { label: '2025/2026' }, { label: '2025-2026', starts_on: '2026-06-01' }]) {
      expect([JSON.stringify(bad), (await qa('POST', '/api/admin/school-years', { starts_on: '2025-09-05', ends_on: '2026-05-31', ...bad })).status]).toEqual([JSON.stringify(bad), bad.starts_on ? 422 : 422]);
    }
    const first = await qa('POST', '/api/admin/school-years', { label: '2025-2026', starts_on: '2025-09-05', ends_on: '2026-05-31' });
    expect(first.status).toBe(201);
    y25 = first.body.id;
    expect(first.body.status).toBe('planned');
    expect((await qa('POST', '/api/admin/school-years', { label: '2025-2026', starts_on: '2025-09-05', ends_on: '2026-05-31' })).status).toBe(409);
    const second = await qa('POST', '/api/admin/school-years', { label: '2026-2027', starts_on: '2026-09-05', ends_on: '2027-05-31' });
    y26 = second.body.id;
    expect((await qa('PATCH', `/api/admin/school-years/${y26}`, { ends_on: '2027-06-15' })).body.ends_on).toBe('2027-06-15');
    expect((await qa('PATCH', `/api/admin/school-years/${y26}`, { starts_on: '2027-07-01' })).status).toBe(422);
    expect((await qa('POST', `/api/admin/school-years/${y25}/activate`)).body.status).toBe('active');
    const conflict = await qa('POST', `/api/admin/school-years/${y26}/activate`);
    expect(conflict.status).toBe(409);
    expect(conflict.body.detail).toContain('2025-2026');
    expect((await qa('POST', `/api/admin/school-years/${y26}/end`)).status).toBe(409); // chỉ kết thúc năm đang hoạt động
    // Khối của năm đầu tiên là 6–9; năm sau chép từ năm trước
    expect((await qa('GET', `/api/admin/school-grades?year_id=${y25}`)).body.grades.map((g: any) => g.grade)).toEqual([6, 7, 8, 9]);
    expect((await qa('GET', `/api/admin/school-grades?year_id=${y26}`)).body.grades.map((g: any) => [g.grade, g.is_active])).toEqual([[6, true], [7, true], [8, true], [9, true]]);
    expect((await qa('GET', '/api/admin/school-years')).body.map((y: any) => [y.label, y.status])).toEqual([['2026-2027', 'planned'], ['2025-2026', 'active']]);
    // Năm học của trường khác không đọc/sửa được
    expect((await call(s.base, 'POST', `/api/admin/school-years/${y25}/end`, undefined, B.token)).status).toBe(404);
    expect((await call(s.base, 'GET', `/api/admin/school-grades?year_id=${y25}`, undefined, B.token)).status).toBe(404);
  });

  // ------------------------------------------------------------------ HK.QT.013
  test('HK.QT.013 khối lớp: tắt/bật/xóa khối; không tạo lớp ở khối chưa bật; không tắt hoặc xóa khối còn lớp', async () => {
    expect((await qa('PUT', '/api/admin/school-grades', { year_id: y25, grade: 6, is_active: false })).body).toMatchObject({ grade: 6, is_active: false });
    const blocked = await qa('POST', '/api/admin/classes', { year_id: y25, grade: 6, name: '6A1' });
    expect(blocked.status).toBe(409);
    expect(blocked.body.detail).toContain('Khối 6 chưa được bật');
    await qa('PUT', '/api/admin/school-grades', { year_id: y25, grade: 6, is_active: true });
    expect((await qa('POST', '/api/admin/classes', { year_id: y25, grade: 6, name: '6A1' })).status).toBe(201);
    expect((await qa('PUT', '/api/admin/school-grades', { year_id: y25, grade: 6, is_active: false })).status).toBe(409);
    expect((await call(s.base, 'DELETE', `/api/admin/school-grades?year_id=${y25}&grade=6`, undefined, A.token)).status).toBe(409);
    expect((await call(s.base, 'DELETE', `/api/admin/school-grades?year_id=${y25}&grade=9`, undefined, A.token)).status).toBe(204);
    expect((await qa('GET', `/api/admin/school-grades?year_id=${y25}`)).body.grades.map((g: any) => g.grade)).toEqual([6, 7, 8]);
    expect((await call(s.base, 'DELETE', `/api/admin/school-grades?year_id=${y25}&grade=9`, undefined, A.token)).status).toBe(404);
    expect((await qa('PUT', '/api/admin/school-grades', { year_id: y25, grade: 10, is_active: true })).status).toBe(422);
    await qa('PUT', '/api/admin/school-grades', { year_id: y25, grade: 9, is_active: true });
  });

  // ------------------------------------------------------------------ HK.QT.014–016, 018–021, 023
  test('HK.QT.014–016/018–021 giáo viên: thêm (mật khẩu tạm + email), tìm/lọc, sửa, khóa/mở khóa, đặt lại mật khẩu, xóa khi chưa có dữ liệu', async () => {
    const created = await qa('POST', '/api/admin/teachers', { full_name: '  Nguyễn  Văn  Sử ', email: 'Su.Nguyen@Example.edu.vn', phone: '0901234567', user_code: 'GV01', birth_date: '1985-03-15' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ user: { role: 'teacher', full_name: 'Nguyễn Văn Sử', email: 'su.nguyen@example.edu.vn', school_id: A.id, must_change_password: true }, mail: 'queued' });
    expect(created.body.user).not.toHaveProperty('subject'); // bộ môn đã bỏ hẳn (migration 053)
    // tên đăng nhập/mật khẩu theo quy ước GV + tên + 4 số cuối SĐT + ngày sinh (11/11/2026)
    expect(created.body).toMatchObject({ display_username: 'GVSu456715031985', temporary_password: 'DongAGVSu15031985' });
    await mail.tick();
    expect(mail.sent.find((m) => m.to === 'su.nguyen@example.edu.vn')?.text).toContain(created.body.temporary_password);
    await qa('POST', '/api/admin/teachers', { full_name: 'Trần Thị Địa', email: 'dia@example.edu.vn', phone: '0900000051', birth_date: '1985-03-15' });
    for (const bad of [{ full_name: 'Thiếu Email' }, { full_name: 'Email Hỏng', email: 'khong-phai-email' }, { full_name: 'X', email: 'x@example.edu.vn' }, { full_name: 'Điện Thoại', email: 'dt@example.edu.vn', phone: 'abc' }]) {
      expect([JSON.stringify(bad), (await qa('POST', '/api/admin/teachers', bad)).status]).toEqual([JSON.stringify(bad), 422]);
    }
    expect((await qa('POST', '/api/admin/teachers', { full_name: 'Trùng Email', email: 'SU.NGUYEN@example.edu.vn', phone: '0900000052', birth_date: '1985-03-15' })).status).toBe(409);
    // mã giáo viên luôn do máy chủ cấp từ ngày sinh (nay bắt buộc), mã gõ tay như GV01 không được giữ nên không còn trường hợp trùng mã nhập tay
    expect((await call(s.base, 'POST', '/api/admin/teachers', { full_name: 'Trường B Cùng Mã', email: 'b.gv@example.edu.vn', user_code: 'GV01', phone: '0900000054', birth_date: '1985-03-15' }, B.token)).status).toBe(201); // mã trùng giữa các trường được phép

    const all = await qa('GET', '/api/admin/teachers');
    expect(all.body.items.map((t: any) => t.full_name)).toEqual(['Nguyễn Văn Sử', 'Trần Thị Địa']);
    expect(all.body.items.every((t: any) => t.role === 'teacher' && t.school_id === A.id && !('password_hash' in t))).toBe(true);
    expect((await qa('GET', '/api/admin/teachers?q=nguyen%20van%20su')).body.items).toHaveLength(1);
    expect((await qa('GET', '/api/admin/teachers?q=dia@example')).body.items).toHaveLength(1);
    expect((await qa('GET', '/api/admin/teachers?subject=lịch')).body.items).toHaveLength(2); // không còn lọc theo bộ môn: tham số bị bỏ qua

    const id = created.body.user.id;
    const edited = await qa('PATCH', `/api/admin/users/${id}`, { full_name: 'Nguyễn Văn Sử Mới', email: 'su.moi@example.edu.vn', subject: 'Lịch sử – Địa lí', phone: '0988000111' });
    expect(edited.body).toMatchObject({ full_name: 'Nguyễn Văn Sử Mới', email: 'su.moi@example.edu.vn', phone: '0988000111' });
    expect(edited.body).not.toHaveProperty('subject'); // gửi subject cũng bị bỏ qua
    expect((await qa('PATCH', `/api/admin/users/${id}`, { email: 'dia@example.edu.vn' })).status).toBe(409);
    expect((await qa('PATCH', `/api/admin/users/${id}`, { email: null })).status).toBe(422);
    expect((await qa('GET', '/api/admin/teachers?q=su%20moi')).body.items).toHaveLength(1); // chuỗi tìm kiếm cập nhật theo tên mới
    expect((await call(s.base, 'PATCH', `/api/admin/users/${id}`, { full_name: 'Người Trường Khác' }, B.token)).status).toBe(404);

    const session = (await activate(s.base, created.body.user.username, created.body.temporary_password, PW, 'teacher')).token;
    expect((await qa('POST', `/api/admin/users/${id}/lock`, { locked: true, reason: 'Nghỉ việc' })).body.is_active).toBe(false);
    expect((await call(s.base, 'GET', '/api/auth/me', undefined, session)).status).toBe(401);
    expect((await qa('GET', '/api/admin/teachers?active=false')).body.items.map((t: any) => t.id)).toEqual([id]);
    await qa('POST', `/api/admin/users/${id}/lock`, { locked: false });
    const reset = await qa('POST', `/api/admin/users/${id}/reset-password`);
    expect(reset.body.user.must_change_password).toBe(true);
    const gone = await qa('DELETE', `/api/admin/users/${id}`);
    expect(gone.status).toBe(409); // đã đăng nhập nên chỉ khóa được
    const fresh = await qa('POST', '/api/admin/teachers', { full_name: 'Giáo Viên Xóa Được', email: 'xoa@example.edu.vn', phone: '0900000055', birth_date: '1985-03-15' });
    expect((await qa('DELETE', `/api/admin/users/${fresh.body.user.id}`)).status).toBe(204);
    // Quản trị trường không khóa/xóa được tài khoản quản trị hay chính mình
    const self = (await qa('GET', '/api/auth/me')).body;
    expect((await qa('POST', `/api/admin/users/${self.id}/lock`, { locked: true, reason: 'tự khóa' })).status).toBe(400);
  });

  test('HK.QT.017 nhập giáo viên từ Excel: xem trước báo lỗi từng dòng (trùng email, thiếu dữ liệu, sai định dạng) rồi lưu dòng hợp lệ', async () => {
    const file = await makeXlsx(TEACHER_HEADER, [
      ['Lê Văn Nhập Một', 'nhap1@example.edu.vn', 'Lịch sử', '0901111222', 'GV11', '01/01/1980'],
      ['Phạm Thị Nhập Hai', 'nhap2@example.edu.vn', 'Địa lí', '0902222333', 'GV12', '02/02/1981'],
      ['Trùng Trong File', 'NHAP1@example.edu.vn', '', '0903333444', '', '03/03/1982'],
      ['', 'thieu.ten@example.edu.vn', '', '0904444555', '', '04/04/1983'],
      ['Thiếu Email', '', '', '0905555666', '', '05/05/1984'],
      ['Email Hỏng', 'khong-phai-email', '', '0906666777', '', '06/06/1985'],
      ['Trùng Trong Trường', 'dia@example.edu.vn', '', '0907777888', '', '07/07/1986'],
      ['Điện Thoại Sai', 'dt.sai@example.edu.vn', '', 'abc', '', '08/08/1987'],
      ['Thiếu Điện Thoại', 'thieu.sdt@example.edu.vn', '', '', '', '09/09/1988'],
      ['Thiếu Ngày Sinh', 'thieu.ns@example.edu.vn', '', '0908888999', '', ''],
    ]);
    const preview = await upload(s.base, '/api/admin/teachers/import', (await qa('GET','/api/admin/teachers/import-spec')).body.filename, file, A.token);
    expect(preview.status).toBe(200);
    expect(preview.body).toMatchObject({ committed: false, total: 10, valid: 2, errors: 8, created: 0, credentials: [] });
    expect(preview.body.rows.map((r: any) => [r.row, r.status])).toEqual([[2, 'ok'], [3, 'ok'], [4, 'error'], [5, 'error'], [6, 'error'], [7, 'error'], [8, 'error'], [9, 'error'], [10, 'error'], [11, 'error']]);
    expect(preview.body.rows[2].errors).toEqual(['Email trùng với dòng trước trong file']);
    expect(preview.body.rows[3].errors).toEqual(['Thiếu họ tên']);
    expect(preview.body.rows[6].errors[0]).toContain('đã được dùng cho một tài khoản khác');
    expect(preview.body.rows[8].errors).toEqual(['Thiếu SĐT']); // đủ họ tên, SĐT, email, ngày sinh mới tạo tài khoản
    expect(preview.body.rows[9].errors).toEqual(['Thiếu ngày sinh']);
    expect(await db.query("SELECT 1 FROM app_users WHERE email IN ('nhap1@example.edu.vn', 'nhap2@example.edu.vn')")).toHaveLength(0); // xem trước không lưu
    const commit = await upload(s.base, '/api/admin/teachers/import?commit=true', (await qa('GET','/api/admin/teachers/import-spec')).body.filename, file, A.token);
    expect(commit.body).toMatchObject({ committed: true, created: 2, errors: 8 });
    expect(commit.body.credentials.map((c: any) => c.email)).toEqual(['nhap1@example.edu.vn', 'nhap2@example.edu.vn']);
    expect(commit.body.credentials[0]).toMatchObject({ username: 'GVMot122201011980', password: 'DongAGVMot01011980' }); // quy ước GV + tên + 4 số cuối SĐT + ngày sinh
    expect(await db.query("SELECT 1 FROM app_users WHERE role = 'teacher' AND email IN ('nhap1@example.edu.vn', 'nhap2@example.edu.vn')")).toHaveLength(2);
    // Chạy lại cùng file: hai dòng đầu giờ là trùng
    expect((await upload(s.base, '/api/admin/teachers/import?commit=true', (await qa('GET','/api/admin/teachers/import-spec')).body.filename, file, A.token)).body.created).toBe(0);
    // File sai: thiếu cột, đuôi sai, không phải xlsx
    expect((await upload(s.base, '/api/admin/teachers/import', 'x.xlsx', await makeXlsx(['Họ và tên *'], [['A B']]), A.token)).status).toBe(400);
    expect((await upload(s.base, '/api/admin/teachers/import', 'x.csv', Buffer.from('a,b'), A.token)).status).toBe(400);
    expect((await upload(s.base, '/api/admin/teachers/import', 'x.xlsx', Buffer.from('khong phai zip'), A.token)).status).toBe(400);
    const template = await download(s.base, '/api/admin/teachers/template', A.token);
    expect(template.status).toBe(200);
    // mẫu mới: khối tiêu đề "Đông A" phía trên, bảng Số thứ tự, Mã giáo viên, Họ và tên, Giới tính, SĐT, Email, Ngày tháng năm sinh (không có Bộ môn); chi tiết ở teacher_excel.spec.ts
    const sheet = await readRows(template.buffer);
    expect(sheet[0][0]).toMatch(/^Mẫu nhập danh sách giáo viên · /); // logo Đông A là ảnh ở dòng 1 (không có ô chữ), dòng có chữ đầu tiên là tên trường
    expect(sheet.find((r) => r.includes('Họ và tên *'))).toEqual(['Số thứ tự', 'Mã giáo viên', 'Họ và tên *', 'Giới tính', 'SĐT *', 'Email *', 'Ngày tháng năm sinh *']);
  });

  test('HK.QT.023 xuất danh sách giáo viên ra Excel theo bộ lọc', async () => {
    const table = (rows: string[][]) => { const at = rows.findIndex((r) => r.includes('Họ và tên')); return { header: rows[at], data: rows.slice(at + 1) }; };
    const all = table(await readRows((await download(s.base, '/api/admin/teachers/export', A.token)).buffer));
    expect(all.header).toEqual(['Số thứ tự', 'Mã giáo viên', 'Họ và tên', 'Giới tính', 'SĐT', 'Email', 'Ngày tháng năm sinh', 'Lớp đang dạy', 'Trạng thái']);
    expect(all.data.length).toBe((await qa('GET', '/api/admin/teachers')).body.total);
    const filtered = table(await readRows((await download(s.base, '/api/admin/teachers/export?q=nhap', A.token)).buffer));
    expect(filtered.data.map((r) => r[2]).sort()).toEqual(['Lê Văn Nhập Một', 'Phạm Thị Nhập Hai'].sort()); // lọc theo từ khóa như ở danh sách
  });

  test('14/11/2026: xuất PDF danh sách giáo viên / học sinh theo thể thức văn bản của nhà trường (A4 ngang vì nhiều cột, phông Tinos như Times New Roman)', async () => {
    const pdf = await download(s.base, '/api/admin/teachers/export?format=pdf&q=nhap', A.token);
    expect([pdf.status, pdf.type, pdf.buffer.subarray(0, 4).toString('latin1')]).toEqual([200, 'application/pdf', '%PDF']);
    const raw = pdf.buffer.toString('latin1');
    expect(raw).toMatch(/\/BaseFont \/[A-Z]{6}\+Tinos-Bold/);
    expect(raw).toMatch(/\/MediaBox \[0 0 841\.89 595\.28\]/);
    const students = await download(s.base, '/api/admin/students/export?format=pdf', A.token);
    expect([students.status, students.buffer.subarray(0, 4).toString('latin1')]).toEqual([200, '%PDF']);
    expect((await download(s.base, '/api/admin/teachers/export?format=docx', A.token)).status).toBeGreaterThanOrEqual(400);
    expect((await download(s.base, '/api/admin/teachers/export', A.token)).type).toContain('spreadsheetml'); // API Excel vẫn còn (quản trị tổng)
  });

  // ------------------------------------------------------------------ HK.QT.035–040 (lớp) và HK.QT.022
  let c7a: { id: number; join_code: string }, c7b: { id: number }, t1: number;
  test('HK.QT.036/022 tạo lớp theo năm học và khối, phân công một giáo viên mỗi học kỳ; tên lớp không trùng trong năm; mã tham gia duy nhất', async () => {
    [t1] = (await qa('GET', '/api/admin/teachers?q=nhap')).body.items.map((t: any) => t.id);
    const created = await qa('POST', '/api/admin/classes', { year_id: y25, grade: 7, name: '7A1', teacher_ids: [t1], expected_size: 40, description: 'Lớp chọn' });
    expect(created.status).toBe(201);
    c7a = created.body;
    expect(created.body).toMatchObject({ name: '7A1', grade: 7, school_year: '2025-2026', is_active: true, join_open: true, expected_size: 40, students: 0, year_status: 'active' });
    // có giáo viên phụ trách: mã tham gia theo quy ước DongA + lớp + giáo viên + HK + năm học, như khi xếp lớp từ Excel (13/11/2026)
    expect(created.body.join_code).toMatch(/^DongA7A1VanNhapMotHK[12]2025-2026$/);
    expect(created.body.teachers.map((t: any) => t.id).sort()).toEqual([t1]);
    c7b = (await qa('POST', '/api/admin/classes', { year_id: y25, grade: 7, name: '7A2' })).body;
    expect(c7b).toMatchObject({ teachers: [], students: 0 });
    expect((c7b as any).join_code).toBeNull(); // 19/11/2026: chưa có giáo viên thì chưa có mã tham gia (mã chỉ theo quy ước)
    expect(new Set([c7a.join_code, (c7b as any).join_code]).size).toBe(2);
    expect((await qa('POST', '/api/admin/classes', { year_id: y25, grade: 7, name: ' 7a1 ' })).status).toBe(409);
    expect((await qa('POST', '/api/admin/classes', { year_id: y26, grade: 7, name: '7A1' })).status).toBe(201); // cùng tên ở năm khác được
    expect((await qa('POST', '/api/admin/classes', { year_id: y25, grade: 7, name: '7A3', teacher_ids: [(await qa('GET', '/api/auth/me')).body.id] })).status).toBe(422); // không phải giáo viên
    expect((await call(s.base, 'POST', '/api/admin/classes', { year_id: y25, grade: 7, name: '7A4', teacher_ids: [(await call(s.base, 'GET', '/api/admin/teachers', undefined, B.token)).body.items[0].id] }, A.token)).status).toBe(422); // giáo viên trường khác
    expect((await call(s.base, 'POST', '/api/admin/classes', { year_id: y25, grade: 7, name: '7A9' }, B.token)).status).toBe(404); // năm học của trường khác
    expect((await qa('POST', '/api/admin/classes', { year_id: y25, grade: 10, name: 'X' })).status).toBe(422);
  });

  test('HK.QT.035/037 xem danh sách lớp (lọc theo năm, khối, giáo viên, từ khóa) và sửa lớp, đổi giáo viên phụ trách', async () => {
    const list = await qa('GET', `/api/admin/classes?year_id=${y25}`);
    expect(list.body.items.map((c: any) => [c.name, c.teachers.length, c.students])).toEqual([['6A1', 0, 0], ['7A1', 1, 0], ['7A2', 0, 0]]);
    expect((await qa('GET', `/api/admin/classes?year_id=${y25}&grade=7&q=a2`)).body.items.map((c: any) => c.name)).toEqual(['7A2']);
    expect((await qa('GET', `/api/admin/classes?teacher_id=${t1}`)).body.items.map((c: any) => c.name)).toEqual(['7A1']);
    const edited = await qa('PATCH', `/api/admin/classes/${c7a.id}`, { name: '7A1 chọn', teacher_ids: [t1], expected_size: 35 });
    expect(edited.body).toMatchObject({ name: '7A1 chọn', expected_size: 35 });
    expect(edited.body.teachers.map((t: any) => t.id)).toEqual([t1]);
    await qa('PATCH', `/api/admin/classes/${c7a.id}`, { name: '7A1', teacher_ids: [t1] });
    expect((await qa('PATCH', `/api/admin/classes/${c7a.id}`, { name: '7A2' })).status).toBe(409);
    const events = await qa('GET', `/api/admin/classes/${c7a.id}/events`);
    expect(events.body.map((e: any) => e.kind)).toEqual(expect.arrayContaining(['create', 'update', 'assign']));
    expect((await call(s.base, 'GET', `/api/admin/classes/${c7a.id}`, undefined, B.token)).status).toBe(404);
    expect((await call(s.base, 'PATCH', `/api/admin/classes/${c7a.id}`, { name: 'Hack' }, B.token)).status).toBe(404);
  });

  // ------------------------------------------------------------------ HK.QT.024–034
  let students: number[];
  const studentCodes:Record<string,string>={};
  test('HK.QT.024–028 học sinh: thêm (mã, ngày sinh, giới tính, lớp), mật khẩu tạm, tìm/lọc, sửa họ tên – ngày sinh (email phụ huynh đã bỏ hẳn)', async () => {
    const s1 = await qa('POST', '/api/admin/students', { user_code: 'HS001', full_name: 'Nguyễn Văn Một', birth_date: '2013-03-15', gender: 'male', class_id: c7a.id, parent_email: 'PhuHuynh1@example.com', phone: '0909990000', email: 'tu.dong56.sprint2@example.edu.vn' }); // parent_email cũ bị bỏ qua
    expect(s1.status).toBe(201);
    expect(s1.body.user).toMatchObject({ role: 'student', user_code: expect.stringMatching(new RegExp(`^HS[A-Z0-9]+${vnYY()}15032013\\d{3}$`)), birth_date: '2013-03-15', gender: 'male', grade: 7, school_year: '2025-2026', must_change_password: true });
    expect(s1.body.user).not.toHaveProperty('parent_email'); // cột đã xóa (migration 062)
    expect(s1.body.mail).toBe('queued'); // email bắt buộc (11/11/2026)
    // tên đăng nhập/mật khẩu theo quy ước HS + tên + 4 số cuối SĐT + ngày sinh (11/11/2026)
    expect(s1.body).toMatchObject({ display_username: 'HSMot000015032013', temporary_password: 'DongAHSMot15032013' });
    const s2 = await qa('POST', '/api/admin/students', { user_code: 'HS002', full_name: 'Trần Thị Hai', birth_date: '2013-07-20', gender: 'female', class_id: c7a.id, email: 'hs002@example.edu.vn', phone: '0900000057' });
    const s3 = await qa('POST', '/api/admin/students', { user_code: 'HS003', full_name: 'Lê Văn Ba', birth_date: '2013-11-01', class_id: c7b.id, phone: '0900000058', email: 'tu.dong59.sprint2@example.edu.vn' });
    students = [s1.body.user.id, s2.body.user.id, s3.body.user.id];
    studentCodes.HS001=s1.body.user.user_code;studentCodes.HS002=s2.body.user.user_code;studentCodes.HS003=s3.body.user.user_code;
    for (const bad of [{ full_name: '', birth_date: '2013-01-01' }, { user_code: 'HS9', full_name: 'Thiếu Sinh' }, { user_code: 'HS9', full_name: 'Sinh Sai', birth_date: '15/03/2013' }, { user_code: 'HS9', full_name: 'Sai Số Điện Thoại', birth_date: '2013-01-01', phone: '090000' }]) {
      expect([JSON.stringify(bad), (await qa('POST', '/api/admin/students', bad)).status]).toEqual([JSON.stringify(bad), 422]);
    }
    // 19/11/2026: học sinh không bắt buộc SĐT, email (giáo viên vẫn bắt buộc)
    expect((await qa('POST', '/api/admin/teachers', { full_name: 'Thiếu Số Điện Thoại', birth_date: '1985-01-01', email: 'thieu.sdt@example.edu.vn' })).status).toBe(422);
    const canonical=await qa('POST','/api/admin/students',{user_code:studentCodes.HS001,full_name:'Mã Do Máy Chủ Cấp',birth_date:'2013-01-01', phone: '0900000060', email: 'tu.dong61.sprint2@example.edu.vn'});expect(canonical.status).toBe(201);expect(canonical.body.user.user_code).not.toBe(studentCodes.HS001);await qa('DELETE',`/api/admin/users/${canonical.body.user.id}`);
    expect((await qa('POST', '/api/admin/students', { user_code: 'HS777', full_name: 'Trùng Email', birth_date: '2013-01-01', email: 'HS002@example.edu.vn', phone: '0900000062' })).status).toBe(409);
    expect((await qa('POST', '/api/admin/students', { user_code: 'HS778', full_name: 'Lớp Lạ', birth_date: '2013-01-01', class_id: 999999, phone: '0900000063', email: 'tu.dong64.sprint2@example.edu.vn' })).status).toBe(404);
    expect((await call(s.base, 'POST', '/api/admin/students', { user_code: 'HS001', full_name: 'Học Sinh Trường B', birth_date: '2013-01-01', phone: '0900000065', email: 'tu.dong66.sprint2@example.edu.vn' }, B.token)).status).toBe(201); // trùng mã khác trường

    expect((await qa('GET', '/api/admin/students')).body.items.map((x: any) => x.user_code)).toEqual([studentCodes.HS003,studentCodes.HS001,studentCodes.HS002]); // theo họ tên
    expect((await qa('GET', '/api/admin/students?q=tran%20thi')).body.items.map((x: any) => x.user_code)).toEqual([studentCodes.HS002]);
    expect((await qa('GET', `/api/admin/students?q=${studentCodes.HS001}`)).body.items).toHaveLength(1);
    expect((await qa('GET', `/api/admin/students?class_id=${c7a.id}`)).body.items.map((x: any) => x.user_code)).toEqual([studentCodes.HS001,studentCodes.HS002]);
    expect((await qa('GET', '/api/admin/students?grade=7')).body.total).toBe(3);
    expect((await qa('GET', '/api/admin/students?grade=8')).body.total).toBe(0);
    expect((await qa('GET', '/api/admin/students')).body.items.find((x: any) => x.user_code === studentCodes.HS001).classes.map((c: any) => c.name)).toEqual(['7A1']);

    const edited = await qa('PATCH', `/api/admin/users/${students[0]}`, { full_name: 'Nguyễn Văn Một Sửa', birth_date: '2013-03-16', parent_email: 'moi@example.com' });
    expect(edited.body).toMatchObject({ full_name: 'Nguyễn Văn Một Sửa', birth_date: '2013-03-16' });
    // 18/11/2026: đổi họ tên phải viết hoa chữ cái đầu mỗi từ
    const lower = await qa('PATCH', `/api/admin/users/${students[0]}`, { full_name: 'Nguyễn vũ Đức Anh' });
    expect([lower.status, lower.body.detail]).toEqual([422, expect.stringContaining('“Nguyễn Vũ Đức Anh”')]);
    expect(edited.body).not.toHaveProperty('parent_email');
    expect((await qa('PATCH', `/api/admin/users/${students[0]}`, { birth_date: '16/03/2013' })).status).toBe(422);
    studentCodes.HS001=edited.body.user_code;expect((await qa('PATCH', `/api/admin/users/${students[0]}`, { user_code:studentCodes.HS002 })).body.user_code).toBe(studentCodes.HS001);
    expect((await qa('PATCH', `/api/admin/users/${students[0]}`, { school_id: B.id })).status).toBe(403); // quản trị trường không chuyển trường
  });

  test('HK.QT.029/030/031/032 chuyển lớp cùng khối giữ nguyên dữ liệu, khóa/mở khóa, đặt lại mật khẩu, xóa khi chưa có dữ liệu học', async () => {
    const [h1, h2, h3] = students;
    await qa('PATCH', `/api/admin/users/${h1}`, { full_name: 'Nguyễn Văn Một' });
    const moved = await qa('POST', '/api/admin/classes/transfer', { student_id: h1, from_class_id: c7a.id, to_class_id: c7b.id });
    expect(moved.body).toMatchObject({ moved: true, from: { students: 1 }, to: { students: 2 } });
    expect((await qa('GET', `/api/admin/students?class_id=${c7b.id}`)).body.items.map((x: any) => x.user_code)).toEqual([studentCodes.HS003,studentCodes.HS001]);
    expect(await db.getById(h1)).toMatchObject({ user_code:studentCodes.HS001,birth_date:'2013-03-16' });
    const other = (await qa('POST', '/api/admin/classes', { year_id: y25, grade: 8, name: '8A1' })).body;
    expect((await qa('POST', '/api/admin/classes/transfer', { student_id: h1, from_class_id: c7b.id, to_class_id: other.id })).status).toBe(409); // khác khối
    expect((await qa('POST', '/api/admin/classes/transfer', { student_id: h1, from_class_id: c7b.id, to_class_id: c7b.id })).status).toBe(400);
    expect((await qa('POST', '/api/admin/classes/transfer', { student_id: h2, from_class_id: c7b.id, to_class_id: c7a.id })).status).toBe(404); // không ở lớp nguồn
    const bClass = await (async () => {
      const y = (await call(s.base, 'POST', '/api/admin/school-years', { label: '2025-2026', starts_on: '2025-09-05', ends_on: '2026-05-31' }, B.token)).body.id;
      return (await call(s.base, 'POST', '/api/admin/classes', { year_id: y, grade: 7, name: '7B' }, B.token)).body;
    })();
    expect((await qa('POST', '/api/admin/classes/transfer', { student_id: h1, from_class_id: c7b.id, to_class_id: bClass.id })).status).toBe(404); // lớp trường khác

    const session = (await activate(s.base, (await db.getById(h2))!.username, (await qa('POST', `/api/admin/users/${h2}/reset-password`)).body.temporary_password, PW, 'student')).token;
    expect((await qa('POST', `/api/admin/users/${h2}/lock`, { locked: true, reason: 'Nghỉ học tạm thời' })).body.lock_reason).toBe('Nghỉ học tạm thời');
    expect((await call(s.base, 'GET', '/api/auth/me', undefined, session)).status).toBe(401);
    expect((await qa('GET', '/api/admin/students?active=false')).body.items.map((x: any) => x.id)).toEqual([h2]);
    // Học sinh bị khóa không được xếp vào lớp mới
    expect((await qa('POST', `/api/admin/classes/${c7a.id}/members`, { student_ids: [h2] })).status).toBe(422);
    await qa('POST', `/api/admin/users/${h2}/lock`, { locked: false });
    // tài khoản cũ chưa có email (tạo trước khi email bắt buộc): đặt lại mật khẩu không gửi được thư
    await qa('PATCH', `/api/admin/users/${h3}`, { email: null });
    const reset = await qa('POST', `/api/admin/users/${h3}/reset-password`);
    expect(reset.body).toMatchObject({ mail: 'no_email', user: { must_change_password: true } });
    expect((await qa('DELETE', `/api/admin/users/${h2}`)).status).toBe(409); // đã đăng nhập
    const fresh = await qa('POST', '/api/admin/students', { user_code: 'HS900', full_name: 'Học Sinh Xóa Được', birth_date: '2013-01-01', class_id: c7a.id, phone: '0900000067', email: 'tu.dong68.sprint2@example.edu.vn' });
    expect((await qa('DELETE', `/api/admin/users/${fresh.body.user.id}`)).status).toBe(204);
    expect(await db.query('SELECT 1 FROM app_class_members WHERE user_id = $1', [fresh.body.user.id])).toHaveLength(0);
    // Giáo viên không dùng được các route quản trị
    const gv = (await db.query<{ id: number }>("SELECT id FROM app_users WHERE email = 'nhap1@example.edu.vn'"))[0].id;
    const gvTemp = (await qa('POST', `/api/admin/users/${gv}/reset-password`)).body.temporary_password;
    const gvToken = (await activate(s.base, (await db.getById(gv))!.username, gvTemp, PW, 'teacher')).token;
    expect((await call(s.base, 'POST', `/api/admin/users/${h1}/lock`, { locked: true, reason: 'x' }, gvToken)).status).toBe(403);
  });

  test('HK.QT.027 nhập học sinh từ Excel: xem trước báo trùng mã, sai định dạng, lớp không có; lưu dòng hợp lệ kèm xếp lớp', async () => {
    const file = await makeXlsx(STUDENT_HEADER, [
      ['HS101', 'Đỗ Văn Một Trăm', '01/02/2013', 'Nam', '7A1', 'hs101@example.edu.vn', 'ph101@example.com', '0911000101'],
      ['HS102', 'Vũ Thị Một Không Hai', '2013-05-06', 'Nữ', '7a2', 'hs102@example.edu.vn', '', '0911000102'],
      ['HS101', 'Trùng Mã Trong File', '2013-01-01', '', '', 'dup101@example.edu.vn', '', '0911000103'],
      [studentCodes.HS001,'Trùng Mã Trong Trường', '2013-01-01', '', '', 'dup001@example.edu.vn', '', '0911000104'],
      ['HS103', 'Ngày Sinh Sai', '31/02/2013', '', '', 'hs103@example.edu.vn', '', '0911000105'],
      ['HS104', 'Giới Tính Sai', '2013-01-01', 'Robot', '', 'hs104@example.edu.vn', '', '0911000106'],
      ['HS105', 'Lớp Không Có', '2013-01-01', '', '9Z9', 'hs105@example.edu.vn', '', '0911000107'],
      ['', '', '2013-01-01', '', '', '', '', ''],
      ['HS106', 'Email Học Sinh Trùng', '2013-01-01', '', '', 'hs002@example.edu.vn', '', '0911000108'],
      ['HS107', 'Không Lớp', '2013-01-01', '', '', 'hs107@example.edu.vn', '', '0911000109'],
    ]);
    const preview = await upload(s.base, `/api/admin/students/import?year_id=${y25}`, (await qa('GET','/api/admin/students/import-spec')).body.legacy_filename,file, A.token);
    expect(preview.body).toMatchObject({ committed: false, total: 10, valid: 3, errors: 7, year_id: y25 });
    expect(preview.body.rows.filter((r: any) => r.status === 'error').map((r: any) => r.errors[0])).toEqual([
      'Mã trùng với dòng trước trong file', `Mã ${studentCodes.HS001} đã có trong trường`, 'Ngày sinh sai định dạng (dd/mm/yyyy)', 'Giới tính phải là Nam, Nữ hoặc Khác',
      'Không có lớp "9Z9" trong năm học đã chọn', 'Thiếu họ tên', expect.stringContaining('hs002@example.edu.vn'),
    ]);
    expect(await db.query("SELECT 1 FROM app_users WHERE user_code IN ('HS101', 'HS102', 'HS107')")).toHaveLength(0);
    const commit = await upload(s.base, `/api/admin/students/import?commit=true&year_id=${y25}`, (await qa('GET','/api/admin/students/import-spec')).body.legacy_filename,file, A.token);
    expect(commit.body).toMatchObject({ committed: true, created: 3, errors: 7 });
    expect(commit.body.credentials).toHaveLength(3);
    for(const r of commit.body.rows.filter((r:any)=>r.status==='created')) {const key=r.email?.match(/^hs(101|102|107)@/)?.[1];if(key)studentCodes['HS'+key]=r.user_code;}
    const byCode=async(code:string)=>(await qa('GET',`/api/admin/students?q=${studentCodes[code.toUpperCase()]}`)).body.items[0];
    expect((await byCode('hs101')).classes.map((c: any) => c.name)).toEqual(['7A1']);
    expect((await byCode('hs102')).classes.map((c: any) => c.name)).toEqual(['7A2']);
    expect(await byCode('hs102')).toMatchObject({ gender: 'female', birth_date: '2013-05-06' });
    expect((await byCode('hs107')).classes).toEqual([]);
    // thư đi qua hàng đợi (có thể đang gửi lô khác): chờ đến khi thư của HS101 tới
    for (let i = 0; i < 50 && !mail.sent.some((m) => m.to === 'hs101@example.edu.vn'); i += 1) { await mail.tick(); await new Promise((r) => setTimeout(r, 100)); }
    expect(mail.sent.find((m) => m.to === 'hs101@example.edu.vn')?.text).toContain(commit.body.credentials[0].password);
    // Năm học đã kết thúc: không nhập vào lớp của năm đó
    const template = await download(s.base, '/api/admin/students/template', A.token);
    // mẫu mới cùng bố cục với giáo viên (chi tiết ở student_excel.spec.ts); file cũ theo STUDENT_HEADER ở trên vẫn nhập được
    const sheet = await readRows(template.buffer);
    expect(sheet.find((r) => r.includes('Họ và tên *'))).toEqual(['Số thứ tự', 'Mã học sinh', 'Họ và tên *', 'Giới tính', 'SĐT *', 'Email *', 'Ngày tháng năm sinh *']);
  });

  test('HK.QT.034 xuất danh sách học sinh ra Excel theo lớp', async () => {
    const all = await readRows((await download(s.base, `/api/admin/students/export?class_id=${c7a.id}`, A.token)).buffer);
    const at = all.findIndex((r) => r.includes('Họ và tên'));
    expect(all[at]).toEqual(['Số thứ tự', 'Mã học sinh', 'Họ và tên', 'Giới tính', 'SĐT', 'Email', 'Ngày tháng năm sinh', 'Lớp', 'Khối', 'Trạng thái']);
    expect(all.slice(at + 1).map((r) => [r[1], r[7]]).sort()).toEqual([[studentCodes.HS002,'7A1'],[studentCodes.HS101,'7A1']].sort());
  });

  // ------------------------------------------------------------------ HK.QT.038–040
  test('HK.QT.039 xếp nhiều học sinh vào lớp (chọn hoặc nhập Excel); học sinh đã có trong lớp được bỏ qua', async () => {
    const [h1] = students;
    const added = await qa('POST', `/api/admin/classes/${c7a.id}/members`, { student_ids: students });
    expect(added.body).toMatchObject({ added: 2, skipped: 1 }); // h2 đã ở 7A1; h1, h3 mới vào (học sinh thuộc nhiều lớp)
    expect((await qa('GET', `/api/admin/students?q=${studentCodes.HS001}`)).body.items[0].classes.map((c: any) => c.name).sort()).toEqual(['7A1', '7A2']);
    // xếp lớp từ file mẫu: mỗi sheet một lớp, đủ Lớp, Khối, Học kỳ, Giáo viên phụ trách (chi tiết ở class_excel.spec.ts)
    const spec = (await qa('GET', `/api/admin/classes/import-spec?year_id=${y25}`)).body;
    const teacher = (await qa('GET', '/api/admin/teachers?limit=200')).body.items.find((t: any) => t.is_active && t.user_code);
    const wb = new (await import('exceljs')).Workbook();
    await wb.xlsx.load((await download(s.base, `/api/admin/classes/template?year_id=${y25}`, A.token)).buffer as never);
    const ws = wb.getWorksheet('Xếp lớp')!;
    ws.getCell('C11').value = '7A1'; ws.getCell('E11').value = '7'; ws.getCell('C12').value = '1'; ws.getCell('C13').value = `${teacher.user_code} · ${teacher.full_name}`;
    [studentCodes.HS107, studentCodes.HS107, 'HS999'].forEach((code, i) => { ws.getCell(17 + i, 2).value = code; });
    const file = Buffer.from(await wb.xlsx.writeBuffer());
    // file cũ (tiêu đề ở dòng 1, không có ô Lớp/Khối/Học kỳ/Giáo viên) và sai tên file đều bị từ chối
    expect((await upload(s.base, `/api/admin/classes/import?year_id=${y25}`, spec.filename, await makeXlsx(['Mã học sinh *', 'Lớp *'], [[studentCodes.HS107, '7A1']]), A.token)).status).toBe(400);
    expect((await upload(s.base, `/api/admin/classes/import?year_id=${y25}`, 'phan-lop.xlsx', file, A.token)).status).toBe(400);
    const preview = await upload(s.base, `/api/admin/classes/import?year_id=${y25}`, spec.filename, file, A.token);
    expect(preview.body).toMatchObject({ committed: false, total: 3, valid: 1, errors: 2 });
    const commit = await upload(s.base, `/api/admin/classes/import?commit=true&year_id=${y25}`, spec.filename, file, A.token);
    expect(commit.body).toMatchObject({ added: 1, errors: 2 });
    expect(commit.body.rows[1].errors).toEqual(['Học sinh trùng với dòng trước trong lớp']);
    // lưu xong lớp có mã tham gia theo quy ước DongA + lớp + giáo viên + HK + năm học
    c7a.join_code = (await qa('GET', `/api/admin/classes/${c7a.id}`)).body.join_code;
    expect(c7a.join_code).toMatch(/^DongA7A1[A-Za-z]+HK12025-2026$/);
    expect((await qa('DELETE', `/api/admin/classes/${c7a.id}/members/${h1}`)).status).toBe(204);
    expect((await qa('DELETE', `/api/admin/classes/${c7a.id}/members/${h1}`)).status).toBe(404);
    expect((await qa('GET', `/api/admin/classes/${c7a.id}`)).body.members.map((m: any) => m.user_code).sort()).toEqual([studentCodes.HS002,studentCodes.HS003,studentCodes.HS101,studentCodes.HS107].sort());
    // mẫu mới cùng bố cục với mẫu giáo viên/học sinh (chi tiết ở class_excel.spec.ts)
    const templateRows = await readRows((await download(s.base, `/api/admin/classes/template?year_id=${y25}`, A.token)).buffer);
    expect(templateRows.find((r) => r.includes('MÃ HỌC SINH'))).toEqual(['STT', 'MÃ HỌC SINH', 'HỌ VÀ TÊN', 'NGÀY SINH', 'GIỚI TÍNH', 'LỚP']);
  });

  test('HK.QT.038 lớp đã có học sinh chỉ lưu trữ, lớp trống được xóa; lớp lưu trữ khôi phục được', async () => {
    const empty = (await qa('POST', '/api/admin/classes', { year_id: y25, grade: 6, name: '6A9' })).body;
    expect((await qa('DELETE', `/api/admin/classes/${empty.id}`)).status).toBe(204);
    expect(await db.query('SELECT 1 FROM app_classes WHERE id = $1', [empty.id])).toHaveLength(0);
    const used = await qa('DELETE', `/api/admin/classes/${c7a.id}`);
    expect(used.status).toBe(409);
    expect(used.body.detail).toContain('chỉ lưu trữ');
    const archived = await qa('POST', `/api/admin/classes/${c7b.id}/archive`, { archived: true });
    expect(archived.body).toMatchObject({ is_active: false });
    expect(archived.body.closed_at).toBeTruthy();
    expect((await qa('GET', `/api/admin/classes?year_id=${y25}&active=false`)).body.items.map((c: any) => c.name)).toEqual(['7A2']);
    expect((await qa('POST', `/api/admin/classes/${c7b.id}/members`, { student_ids: [students[0]] })).status).toBe(409);
    expect((await qa('POST', `/api/admin/classes/${c7b.id}/archive`, { archived: false })).body.is_active).toBe(true);
  });

  test('HK.QT.040 nhân bản lớp sang năm học mới (lên lớp): khối + 1, học sinh được chọn, giáo viên; lớp khối 9, trùng tên, khối chưa bật bị bỏ qua có lý do', async () => {
    const c9 = (await qa('POST', '/api/admin/classes', { year_id: y25, grade: 9, name: '9A1' })).body;
    const c8 = (await qa('POST', '/api/admin/classes', { year_id: y25, grade: 8, name: 'Lớp Chọn Tám', teacher_ids: [t1] })).body;
    await qa('POST', `/api/admin/classes/${c9.id}/members`, { student_ids: [students[2]] });
    const [hs101] = (await qa('GET', '/api/admin/students?q=hs101')).body.items;
    // Năm đích 2026-2027 đã có 7A1 (tạo ở bài trước) nên 6A1 → 7A1 bị bỏ qua; khối 9 kết thúc chương trình
    const dry = await qa('POST', '/api/admin/classes/clone', { from_year_id: y25, to_year_id: y26 });
    expect(dry.status).toBe(200);
    const names = dry.body.created.map((c: any) => `${c.from_class}→${c.name}`);
    expect(names).toEqual(expect.arrayContaining(['7A1→8A1', '7A2→8A2', '8A1→9A1', 'Lớp Chọn Tám→Lớp Chọn Tám'.replace('Lớp Chọn Tám→Lớp Chọn Tám', 'Lớp Chọn Tám→Lớp Chọn Tám')]));
    expect(dry.body.skipped).toEqual(expect.arrayContaining([
      { class: '6A1', reason: 'Lớp 7A1 đã có trong năm học 2026-2027' },
      { class: '9A1', reason: 'Khối 9 đã hoàn thành chương trình, không lên lớp' },
    ]));
    const eight = dry.body.created.find((c: any) => c.from_class === '7A1');
    expect(eight).toMatchObject({ name: '8A1', grade: 8, students: 4 });
    expect((await qa('GET', `/api/admin/students?q=hs101`)).body.items[0].classes.map((c: any) => [c.name, c.school_year]).sort()).toEqual([['7A1', '2025-2026'], ['8A1', '2026-2027']]);
    expect(await db.getById(hs101.id)).toMatchObject({ grade: 8, school_year: '2026-2027' });
    const clone = (await qa('GET', `/api/admin/classes/${eight.id}`)).body;
    expect(clone).toMatchObject({ school_year: '2026-2027', grade: 8, year_status: 'planned' });
    expect(clone.teachers.map((t: any) => t.id).sort()).toEqual([t1]);
    expect(clone.join_code).not.toBe(c7a.join_code);
    expect((await qa('GET', `/api/admin/classes/${eight.id}/events`)).body.map((e: any) => e.kind)).toContain('clone');
    // Chạy lại: mọi lớp đã nhân bản nên bị bỏ qua, không tạo trùng
    const again = await qa('POST', '/api/admin/classes/clone', { from_year_id: y25, to_year_id: y26 });
    expect(again.body.created).toEqual([]);
    expect(again.body.skipped.length).toBeGreaterThan(0);
    // Chọn một lớp và một số học sinh, không lên lớp
    const selective = await qa('POST', '/api/admin/classes/clone', { from_year_id: y25, to_year_id: y26, class_ids: [c8.id], promote: false, copy_teachers: false, student_ids: [] });
    expect(selective.body.skipped).toEqual([{ class: 'Lớp Chọn Tám', reason: 'Lớp Lớp Chọn Tám đã có trong năm học 2026-2027' }]);
    expect((await qa('POST', '/api/admin/classes/clone', { from_year_id: y26, to_year_id: y25 })).status).toBe(409); // năm đích phải sau năm nguồn
    expect((await qa('POST', '/api/admin/classes/clone', { from_year_id: y25, to_year_id: y25 })).status).toBe(400);
    expect((await call(s.base, 'POST', '/api/admin/classes/clone', { from_year_id: y25, to_year_id: y26 }, B.token)).status).toBe(404);
  });

  test('HK.QT.012 kết thúc năm học: dữ liệu của năm đó (lớp, học sinh trong lớp) không sửa được nữa, năm mới vẫn làm việc bình thường', async () => {
    expect((await qa('POST', `/api/admin/school-years/${y25}/end`)).body).toMatchObject({ status: 'ended' });
    expect((await qa('POST', `/api/admin/school-years/${y25}/end`)).status).toBe(409);
    expect((await qa('PATCH', `/api/admin/school-years/${y25}`, { ends_on: '2026-06-30' })).status).toBe(409);
    expect((await qa('POST', `/api/admin/school-years/${y25}/activate`)).status).toBe(409);
    for (const [method, path, body] of [
      ['POST', '/api/admin/classes', { year_id: y25, grade: 7, name: '7Z' }],
      ['PATCH', `/api/admin/classes/${c7a.id}`, { name: '7A1 sửa' }],
      ['POST', `/api/admin/classes/${c7a.id}/archive`, { archived: true }],
      ['DELETE', `/api/admin/classes/${c7a.id}`, undefined],
      ['POST', `/api/admin/classes/${c7a.id}/members`, { student_ids: [students[1]] }],
      ['DELETE', `/api/admin/classes/${c7a.id}/members/${students[1]}`, undefined],
      ['POST', '/api/admin/students', { user_code: 'HS555', full_name: 'Vào Lớp Đã Đóng', birth_date: '2013-01-01', class_id: c7a.id, phone: '0900000069', email: 'tu.dong70.sprint2@example.edu.vn' }],
      ['PUT', '/api/admin/school-grades', { year_id: y25, grade: 7, is_active: false }],
    ] as Array<[string, string, unknown]>) {
      expect([method, path, (await qa(method, path, body)).status]).toEqual([method, path, 409]);
    }
    expect((await qa('GET', `/api/admin/classes/${c7a.id}`)).status).toBe(200); // vẫn xem được
    expect((await qa('POST', `/api/admin/school-years/${y26}/activate`)).body.status).toBe('active');
    expect((await qa('POST', '/api/admin/classes', { year_id: y26, grade: 7, name: '7M' })).status).toBe(201);
    // Học sinh không tham gia được lớp của năm đã kết thúc
    const student = (await qa('POST', '/api/admin/students', { user_code: 'HS556', full_name: 'Vào Lớp Cũ', birth_date: '2013-01-01', phone: '0900000071', email: 'tu.dong72.sprint2@example.edu.vn' })).body;
    const token = (await activate(s.base, student.user.username, student.temporary_password, PW, 'student')).token;
    expect((await call(s.base, 'POST', '/api/student/join-class', { code: c7a.join_code }, token)).status).toBe(409);
  });

  test('cách ly dữ liệu theo trường: Row-Level Security chặn truy vấn thiếu điều kiện school_id', async () => {
    const dbService = s.moduleRef.get((await import('../src/database/database.service')).DatabaseService);
    expect(dbService.rlsReady).toBe(true);
    const own = await dbService.scoped(A.id, (q) => q<{ school_id: number }>('SELECT DISTINCT school_id FROM app_classes'));
    expect(own.map((r) => r.school_id)).toEqual([A.id]);
    const users = await dbService.scoped(B.id, (q) => q<{ school_id: number }>('SELECT DISTINCT school_id FROM app_users'));
    expect(users.map((r) => r.school_id)).toEqual([B.id]);
    expect(await dbService.scoped(B.id, (q) => q('SELECT * FROM app_class_teachers'))).toEqual([]);
    expect(await dbService.scoped(B.id, (q) => q('SELECT * FROM app_school_years WHERE school_id = $1', [A.id]))).toEqual([]);
    await expect(dbService.scoped(A.id, (q) => q('SELECT * FROM hist_figures'))).rejects.toThrow(); // vai trò theo trường không có quyền với kho lịch sử
    await expect(dbService.scoped(A.id, (q) => q('SELECT * FROM app_password_resets'))).rejects.toThrow();
  });
});
