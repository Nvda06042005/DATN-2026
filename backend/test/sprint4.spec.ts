/**
 * Sprint 4, phần soạn nội dung (HK.GV.030–044, HK.QT.041, HK.AD.045): ngân hàng câu hỏi nhiều dạng, bộ đề, nhập/xuất Excel,
 * gắn dữ liệu lịch sử, tin nhắn của giáo viên, kho trường chỉ đọc. 27/12/2026: bỏ chia sẻ vào kho trường và trang "Duyệt nội dung"
 * (giáo viên tự kiểm tra lớp bằng phòng thi đấu trực tiếp có mã PIN). HTTP thật trên PostgreSQL tạm.
 */
import { call, download, fillTemplate, hasPostgres, makeXlsx, Started, startApp, upload } from './harness';
import { bootstrap, Fixture } from './fixture';
import type { DatabaseService } from '../src/database/database.service';

let s: Started, f: Fixture, db: DatabaseService;
const api = (method: string, path: string, body?: unknown, token = f.T1.token) => call(s.base, method, path, body, token);
const opts = (...texts: string[]) => texts.map((text, i) => ({ id: String.fromCharCode(97 + i), text }));

const SINGLE = { qtype: 'single', prompt: 'Ai là Quốc công Tiết chế thống lĩnh quân đội nhà Trần?', difficulty: 1, explanation: 'Trần Hưng Đạo.', data: { options: opts('Trần Quang Khải', 'Trần Hưng Đạo', 'Trần Nhật Duật'), correct: 'b' } };
const MULTI = { qtype: 'multiple', prompt: 'Những địa danh nào gắn với kháng chiến chống Nguyên – Mông?', difficulty: 2, data: { options: opts('Bạch Đằng', 'Chương Dương', 'Điện Biên Phủ', 'Hàm Tử'), correct: ['a', 'b', 'd'] } };
const TRUEFALSE = { qtype: 'truefalse', prompt: 'Hội nghị Diên Hồng họp để bàn việc đánh hay hòa.', data: { correct: true } };
const FILL = { qtype: 'fill', prompt: 'Năm ____, quân dân nhà Trần thắng trên sông ____.', data: { blanks: [{ accept: ['1288'] }, { accept: ['Bạch Đằng', 'Bạch Đằng Giang'] }] } };
const ORDER = { qtype: 'order', prompt: 'Sắp xếp các sự kiện theo thứ tự thời gian.', data: { items: opts('Hội nghị Diên Hồng', 'Chiến thắng Hàm Tử', 'Chiến thắng Bạch Đằng') } };
const MAP = { qtype: 'map', prompt: 'Kéo các địa danh lên bản đồ.', data: { targets: [{ label: 'Bạch Đằng', lat: 20.95, lng: 106.8, radius_km: 40 }, { label: 'Thăng Long', lat: 21.03, lng: 105.85, radius_km: 25 }] } };

(hasPostgres() ? describe : describe.skip)('Sprint 4 – soạn câu hỏi, bộ đề, tin nhắn và kho trường', () => {
  let figureId: number, campaignId: number;
  const ids: Record<string, number> = {};

  beforeAll(async () => {
    s = await startApp('sprint4_test');
    db = s.moduleRef.get((await import('../src/database/database.service')).DatabaseService);
    const root = (await call(s.base, 'POST', '/api/auth/login', { username: 'admin', password: 'admin@123', portal: 'root_admin' })).body.token;
    f = await bootstrap(s, root);
    campaignId = (await call(s.base, 'GET', '/api/admin/history/campaigns', undefined, root)).body.items[0].id;
    figureId = (await call(s.base, 'GET', '/api/admin/history/figures', undefined, root)).body.items[0].id;
  });
  afterAll(async () => { await s?.close(); });

  // ------------------------------------------------------------------ HK.GV.032
  test('HK.GV.032 tạo đủ 6 dạng câu hỏi; từ chối nội dung sai cấu trúc; chỉ giáo viên và quản trị tổng soạn', async () => {
    for (const [key, body] of Object.entries({ single: SINGLE, multiple: MULTI, truefalse: TRUEFALSE, fill: FILL, order: ORDER, map: MAP })) {
      const res = await api('POST', '/api/content/questions', { ...body, campaign_id: campaignId });
      expect([key, res.status]).toEqual([key, 201]);
      expect(res.body).toMatchObject({ scope: 'teacher', owner_id: f.T1.id, version_no: 1, can_edit: true, campaign_id: campaignId });
      ids[key] = res.body.id;
    }
    expect(ids.map).toBeGreaterThan(0);
    const bad: Array<[string, unknown]> = [
      ['thiếu đề', { ...SINGLE, prompt: ' a ' }],
      ['dạng lạ', { ...SINGLE, qtype: 'essay' }],
      ['đáp án không có trong lựa chọn', { ...SINGLE, data: { options: opts('A', 'B'), correct: 'z' } }],
      ['độ khó 5', { ...SINGLE, difficulty: 5 }],
      ['hình không https', { ...SINGLE, image_url: 'http://x.vn/a.png' }],
      ['chỗ trống lệch số đáp án', { ...FILL, data: { blanks: [{ accept: ['1288'] }] } }],
      ['bản đồ ngoài Việt Nam', { ...MAP, data: { targets: [{ label: 'Paris', lat: 48, lng: 2 }] } }],
      ['cuộc kháng chiến không có', { ...SINGLE, campaign_id: 9999 }],
    ];
    for (const [name, body] of bad) expect([name, [400, 422]]).toEqual([name, expect.arrayContaining([(await api('POST', '/api/content/questions', body)).status])]);
    expect((await api('GET', '/api/content/questions', undefined, f.A.token)).status).toBe(200); // quản trị trường không soạn
    expect((await api('POST', '/api/content/questions', SINGLE, f.S1.token)).status).toBe(403); // học sinh
    expect((await call(s.base, 'POST', '/api/content/questions', SINGLE)).status).toBe(401);
    const sys = await api('POST', '/api/content/questions', SINGLE, f.root);
    expect(sys.body).toMatchObject({ scope: 'system', school_id: null });
    ids.system = sys.body.id;
  });

  // ------------------------------------------------------------------ HK.GV.030–031
  test('HK.GV.030/031 danh sách theo kho, tìm kiếm không dấu, lọc theo dạng/độ khó/chủ đề; kho riêng không lộ cho người khác', async () => {
    const mine = await api('GET', '/api/content/questions?store=mine');
    expect(mine.body.total).toBe(6);
    expect(mine.body.items.every((q: any) => q.scope === 'teacher' && q.owner_id === f.T1.id && q.can_edit === true)).toBe(true);
    expect((await api('GET', '/api/content/questions?store=system')).body.total).toBe(1);
    expect((await api('GET', '/api/content/questions')).body.total).toBe(7); // của tôi + hệ thống
    expect((await api('GET', '/api/content/questions?q=tiet%20che')).body.items.map((q: any) => q.id)).toEqual(expect.arrayContaining([ids.single]));
    expect((await api('GET', '/api/content/questions?store=mine&qtype=fill')).body.items.map((q: any) => q.id)).toEqual([ids.fill]);
    expect((await api('GET', '/api/content/questions?store=mine&difficulty=1')).body.total).toBeGreaterThanOrEqual(1);
    expect((await api('GET', `/api/content/questions?store=mine&campaign_id=${campaignId}`)).body.total).toBe(6);
    expect((await api('GET', '/api/content/questions?qtype=lạ')).status).toBe(422);
    const page = await api('GET', '/api/content/questions?store=mine&limit=2&page=2');
    expect(page.body).toMatchObject({ total: 6, page: 2, limit: 2 });
    expect(page.body.items).toHaveLength(2);
    expect(page.body.items[0].campaign_title).toBeTruthy(); // nhóm theo chủ đề
    // Giáo viên khác trong cùng trường chỉ thấy kho hệ thống
    expect((await api('GET', '/api/content/questions', undefined, f.T2.token)).body.total).toBe(1);
    expect((await api('GET', `/api/content/questions/${ids.single}`, undefined, f.T2.token)).status).toBe(404);
    expect((await api('GET', `/api/content/questions/${ids.single}`, undefined, f.A.token)).status).toBe(404); // quản trị trường không xem kho riêng của giáo viên
    expect((await api('PUT', `/api/content/questions/${ids.single}`, { prompt: 'Phá hoại' }, f.TB.token)).status).toBe(404);
  });

  // ------------------------------------------------------------------ HK.GV.033
  test('HK.GV.033 sửa câu hỏi lưu lịch sử phiên bản; không thay đổi thì không tạo phiên bản; câu dùng chung chỉ đọc', async () => {
    const edited = await api('PUT', `/api/content/questions/${ids.single}`, { explanation: 'Trần Hưng Đạo (Trần Quốc Tuấn).', difficulty: 2 });
    expect(edited.body).toMatchObject({ version_no: 2, difficulty: 2, explanation: 'Trần Hưng Đạo (Trần Quốc Tuấn).' });
    const same = await api('PUT', `/api/content/questions/${ids.single}`, { difficulty: 2 });
    expect(same.body.version_no).toBe(2);
    const changedAnswer = await api('PUT', `/api/content/questions/${ids.single}`, { data: { options: opts('Trần Quang Khải', 'Trần Hưng Đạo', 'Trần Nhật Duật', 'Trần Khánh Dư'), correct: 'b' } });
    expect(changedAnswer.body.version_no).toBe(3);
    const versions = await api('GET', `/api/content/questions/${ids.single}/versions`);
    expect(versions.body.map((v: any) => v.version_no)).toEqual([3, 2, 1]);
    expect(versions.body[2].snapshot).toMatchObject({ difficulty: 1, prompt: SINGLE.prompt });
    expect(versions.body[0]).toMatchObject({ changed_by_name: 'Nguyễn Văn Sử' });
    expect((await api('PUT', `/api/content/questions/${ids.single}`, { data: { options: opts('A'), correct: 'a' } })).status).toBe(400);
    expect((await api('PUT', `/api/content/questions/${ids.system}`, { prompt: 'Sửa câu hệ thống' })).status).toBe(403); // giáo viên không sửa kho hệ thống
    expect((await api('PUT', `/api/content/questions/${ids.system}`, { explanation: 'Quản trị tổng sửa được.' }, f.root)).body.version_no).toBe(2);
  });

  // ------------------------------------------------------------------ HK.GV.037
  test('HK.GV.037 gắn câu hỏi với dữ liệu lịch sử và lọc theo liên kết', async () => {
    const linked = await api('PUT', `/api/content/questions/${ids.single}`, { links: [{ ref_type: 'figure', ref_id: figureId }, { ref_type: 'campaign', ref_id: campaignId }, { ref_type: 'figure', ref_id: figureId }] });
    expect(linked.body.links.map((l: any) => l.ref_type).sort()).toEqual(['campaign', 'figure']);
    expect(linked.body.links.every((l: any) => l.label)).toBe(true);
    expect(linked.body.version_no).toBe(4);
    const byRef = await api('GET', `/api/content/questions?ref_type=figure&ref_id=${figureId}`);
    expect(byRef.body.items.map((q: any) => q.id)).toEqual([ids.single]);
    expect((await api('PUT', `/api/content/questions/${ids.single}`, { links: [{ ref_type: 'figure', ref_id: 999999 }] })).status).toBe(404);
    expect((await api('PUT', `/api/content/questions/${ids.single}`, { links: [{ ref_type: 'term', ref_id: 1 }] })).status).toBe(422); // câu hỏi không gắn thuật ngữ
    const options = await api('GET', '/api/content/history-options?type=figure');
    expect(options.body).toEqual([]); // giáo viên chỉ chọn mục đã công bố
    expect((await api('GET', '/api/content/history-options?type=figure', undefined, f.root)).body.length).toBeGreaterThan(0);
  });

  // ------------------------------------------------------------------ HK.GV.040–044
  let quizId: number;
  test('HK.GV.041 tạo bộ đề: chọn câu hỏi, thứ tự, thời gian, điểm; kiểm tra đầu vào', async () => {
    const created = await api('POST', '/api/content/quizzes', {
      title: '  Đề   ôn tập Lần I ', description: 'Mười lăm phút', campaign_id: campaignId, seconds_per_question: 30, pass_percent: 70, shuffle_questions: true, shuffle_options: true,
      items: [{ question_id: ids.single, points: 100 }, { question_id: ids.truefalse, points: 50, seconds: 10 }, { question_id: ids.fill }, { question_id: ids.system }],
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ title: 'Đề ôn tập Lần I', scope: 'teacher', seconds_per_question: 30, pass_percent: 70, shuffle_questions: true, locked: false, can_edit: true });
    expect(created.body.items.map((i: any) => [i.question_id, i.points, i.seconds, i.position])).toEqual([[ids.single, 100, null, 1], [ids.truefalse, 50, 10, 2], [ids.fill, 100, null, 3], [ids.system, 100, null, 4]]);
    quizId = created.body.id;
    for (const [name, body] of [
      ['không câu hỏi', { title: 'Rỗng', items: [] }],
      ['câu lặp', { title: 'Lặp', items: [{ question_id: ids.single }, { question_id: ids.single }] }],
      ['câu của người khác', { title: 'Người khác', items: [{ question_id: 999999 }] }],
      ['điểm sai', { title: 'Điểm', items: [{ question_id: ids.single, points: 5 }] }],
      ['thời gian sai', { title: 'Giờ', seconds_per_question: 2, items: [{ question_id: ids.single }] }],
      ['đạt 0%', { title: 'Đạt', pass_percent: 0, items: [{ question_id: ids.single }] }],
      ['tên ngắn', { title: 'A', items: [{ question_id: ids.single }] }],
    ] as Array<[string, unknown]>) expect([name, [400, 422]]).toEqual([name, expect.arrayContaining([(await api('POST', '/api/content/quizzes', body)).status])]);
    // Giáo viên khác không dùng được câu hỏi riêng của người khác
    expect((await api('POST', '/api/content/quizzes', { title: 'Mượn câu', items: [{ question_id: ids.single }] }, f.T2.token)).status).toBe(400);
  });

  test('HK.GV.040/042/043 danh sách, sửa, nhân bản, xóa bộ đề; bộ đề đang giao hoặc đã có người làm thì khóa', async () => {
    const list = await api('GET', '/api/content/quizzes?store=mine');
    expect(list.body.items[0]).toMatchObject({ id: quizId, question_count: 4, total_seconds: 30 + 10 + 30 + 30, assigned: 0, attempts: 0, locked: false });
    expect((await api('GET', '/api/content/quizzes?q=on%20tap')).body.total).toBe(1);

    const edited = await api('PUT', `/api/content/quizzes/${quizId}`, { title: 'Đề ôn tập Lần I (sửa)', items: [{ question_id: ids.single }, { question_id: ids.truefalse }, { question_id: ids.fill }] });
    expect(edited.body.items).toHaveLength(3);
    expect(edited.body.title).toBe('Đề ôn tập Lần I (sửa)');

    const copy = await api('POST', `/api/content/quizzes/${quizId}/duplicate`);
    expect(copy.body).toMatchObject({ title: 'Đề ôn tập Lần I (sửa) (bản sao)', scope: 'teacher', owner_id: f.T1.id });
    expect(copy.body.items).toHaveLength(3);
    expect((await api('DELETE', `/api/content/quizzes/${copy.body.id}`)).status).toBe(204);
    expect((await api('GET', `/api/content/quizzes/${copy.body.id}`)).status).toBe(404);

    // Câu hỏi đang nằm trong bộ đề thì không xóa được; gỡ khỏi bộ đề mới xóa được
    const del = await api('DELETE', `/api/content/questions/${ids.fill}`);
    expect(del.status).toBe(409);
    expect(del.body.detail).toContain('Đề ôn tập Lần I');
    await api('PUT', `/api/content/quizzes/${quizId}`, { items: [{ question_id: ids.single }, { question_id: ids.truefalse }] });
    expect((await api('DELETE', `/api/content/questions/${ids.fill}`)).status).toBe(204);
    expect((await api('DELETE', `/api/content/questions/${ids.system}`)).status).toBe(403);

    // Khóa khi nằm trong hành trình đã phát hành / đã có học sinh làm
    await db.query("INSERT INTO hk_journeys (scope, school_id, owner_id, title, campaign_id, status) VALUES ('teacher', $1, $2, 'Hành trình khóa', $3, 'published')", [f.A.schoolId, f.T1.id, campaignId]);
    const journey = (await db.query<{ id: number }>("SELECT id FROM hk_journeys WHERE title = 'Hành trình khóa'"))[0].id;
    await db.query("INSERT INTO hk_nodes (journey_id, position, kind, title, quiz_id) VALUES ($1, 1, 'quiz', 'Nút đề', $2)", [journey, quizId]);
    const locked = await api('PUT', `/api/content/quizzes/${quizId}`, { title: 'Không được sửa' });
    expect(locked.status).toBe(409);
    expect(locked.body.detail).toContain('Hành trình khóa');
    expect((await api('GET', `/api/content/quizzes/${quizId}`)).body).toMatchObject({ locked: true });
    expect((await api('DELETE', `/api/content/quizzes/${quizId}`)).status).toBe(409);
    expect((await api('POST', `/api/content/quizzes/${quizId}/duplicate`)).status).toBe(200); // nhân bản để chỉnh sửa
    await db.query('DELETE FROM hk_journeys WHERE id = $1', [journey]);
  });

  // ------------------------------------------------------------------ HK.GV.044
  test('HK.GV.044 làm thử bộ đề như học sinh: chấm ở máy chủ, không lộ đáp án trước khi trả lời, không ghi tiến độ', async () => {
    const start = await api('POST', `/api/play/quizzes/${quizId}/preview`);
    expect(start.status).toBe(200);
    expect(start.body).toMatchObject({ mode: 'preview', status: 'active', total: 2, position: 0 });
    expect(JSON.stringify(start.body.current)).not.toMatch(/"correct"|Trần Hưng Đạo \(Trần Quốc Tuấn\)/);
    const q1 = start.body.current.question;
    const right = q1.id === ids.single ? { choice: 'b' } : { value: true };
    const a1 = await api('POST', `/api/play/attempts/${start.body.id}/answer`, { question_id: q1.id, answer: right });
    expect(a1.body.result).toMatchObject({ correct: true, timed_out: false });
    expect(a1.body.result.bonus_points).toBeGreaterThan(0);
    expect(a1.body.finished).toBe(false);
    const next = await api('POST', `/api/play/attempts/${start.body.id}/next`);
    const q2 = next.body.current.question;
    const wrong = q2.id === ids.single ? { choice: 'a' } : { value: false };
    const a2 = await api('POST', `/api/play/attempts/${start.body.id}/answer`, { question_id: q2.id, answer: wrong });
    expect(a2.body).toMatchObject({ finished: true, result: { correct: false }, summary: { total: 2, correct: 1, wrong: 1, percent: 50, passed: false } });
    expect((await db.query('SELECT 1 FROM hk_wrong_questions WHERE user_id = $1', [f.T1.id])).length).toBe(0);
    expect((await db.query('SELECT 1 FROM hk_events WHERE user_id = $1', [f.T1.id])).length).toBe(0);
    expect((await api('GET', `/api/play/attempts/${start.body.id}/review`)).body.items).toHaveLength(2);
    expect((await api('GET', `/api/play/attempts/${start.body.id}`, undefined, f.T2.token)).status).toBe(404); // lượt làm bài của người khác
    expect((await api('POST', `/api/play/quizzes/${quizId}/preview`, undefined, f.S1.token)).status).toBe(403);
    expect((await api('POST', `/api/play/quizzes/${quizId}/preview`, undefined, f.T2.token)).status).toBe(404); // không thấy bộ đề riêng của người khác
    // Làm thử lại xóa lượt thử cũ, không để lại rác
    await api('POST', `/api/play/quizzes/${quizId}/preview`);
    expect((await db.query("SELECT 1 FROM hk_attempts WHERE user_id = $1 AND mode = 'preview'", [f.T1.id])).length).toBe(1);
  });

  // ------------------------------------------------------------------ HK.GV.035–036
  test('HK.GV.035/036 nhập câu hỏi từ Excel (xem trước báo lỗi từng dòng, rồi lưu) và xuất danh sách đã lọc', async () => {
    const tpl = await download(s.base, '/api/content/questions/template', f.T1.token);
    expect(tpl.status).toBe(200);
    expect(tpl.type).toContain('spreadsheetml');
    // file mẫu trình bày như file danh sách lớp: dòng A2 ghi trường nhận file, phần đầu có quốc hiệu, tiêu đề NGÂN HÀNG CÂU HỎI, bảng có cột STT
    const ExcelJS = await import('exceljs');
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(tpl.buffer as never);
    const first = book.worksheets[0];
    expect(String(first.getCell('A2').value)).toMatch(/^Mẫu ngân hàng câu hỏi · /);
    expect(String(first.getCell('L4').value)).toBe('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM');
    expect(String(first.getCell('A8').value)).toBe('NGÂN HÀNG CÂU HỎI');
    expect((first.getRow(15).values as unknown[]).slice(1, 4)).toEqual(['STT', 'DẠNG CÂU HỎI *', 'ĐỀ BÀI *']);
    const header = ['DẠNG CÂU HỎI *', 'ĐỀ BÀI *', 'LỰA CHỌN 1', 'LỰA CHỌN 2', 'LỰA CHỌN 3', 'LỰA CHỌN 4', 'ĐÁP ÁN *', 'GIẢI THÍCH', 'ĐỘ KHÓ', 'CHỦ ĐỀ'];
    const file = await fillTemplate(tpl.buffer, header, [
      ['Một đáp án', 'Vua nào ba lần lãnh đạo kháng chiến?', 'Trần Thái Tông', 'Trần Nhân Tông', 'Lý Thái Tổ', '', '2', 'Nhân Tông là vua thời Lần II và III.', 'Vừa', ''],
      ['Nhiều đáp án', 'Chọn các trận thắng lợi năm 1285', 'Hàm Tử', 'Chương Dương', 'Bạch Đằng', '', '1,2', '', '3', ''],
      ['Đúng/sai', 'Hịch tướng sĩ do Trần Hưng Đạo viết.', '', '', '', '', 'Đúng', '', '1', ''],
      ['Điền khuyết', 'Trận ____ diễn ra năm ____.', '', '', '', '', 'Bạch Đằng|Bạch Đằng Giang; 1288', '', '2', ''],
      ['Sắp xếp', 'Sắp xếp theo thời gian', 'Lần I', 'Lần II', 'Lần III', '', '', '', '2', ''],
      ['Một đáp án', 'Đáp án vượt quá', 'A', 'B', '', '', '5', '', '2', ''],
      ['Điền khuyết', 'Thiếu chỗ trống trong đề', '', '', '', '', 'x', '', '2', ''],
      ['Kéo thả bản đồ', 'Không nhập được từ Excel', '', '', '', '', '', '', '2', ''],
      ['Đúng/sai', 'Đáp án không rõ', '', '', '', '', 'Có thể', '', '2', ''],
      ['Một đáp án', 'Cuộc kháng chiến lạ', 'A', 'B', '', '', '1', '', '2', 'Kháng chiến thứ tư'],
    ]);
    const preview = await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', file, f.T1.token);
    expect(preview.body).toMatchObject({ committed: false, total: 10, valid: 5, errors: 5, created: 0 });
    expect(preview.body.rows.filter((r: any) => r.status === 'error').map((r: any) => r.row)).toEqual([21, 22, 23, 24, 25]);
    expect(preview.body.rows[5].errors[0]).toContain('không khớp');
    const before = (await api('GET', '/api/content/questions?store=mine')).body.total;
    const committed = await upload(s.base, '/api/content/questions/import?commit=true', 'cau-hoi.xlsx', file, f.T1.token);
    expect(committed.body).toMatchObject({ committed: true, created: 5, errors: 5 });
    expect((await api('GET', '/api/content/questions?store=mine')).body.total).toBe(before + 5);
    const imported = await api('GET', `/api/content/questions/${committed.body.rows[0].id}`);
    expect(imported.body).toMatchObject({ qtype: 'single', difficulty: 2, scope: 'teacher', data: { correct: 'b' } });
    const fill = await api('GET', `/api/content/questions/${committed.body.rows[3].id}`);
    expect(fill.body.data.blanks).toEqual([{ accept: ['Bạch Đằng', 'Bạch Đằng Giang'] }, { accept: ['1288'] }]);

    expect((await upload(s.base, '/api/content/questions/import', 'khong-phai.xlsx', Buffer.from('không phải excel'), f.T1.token)).status).toBe(400);
    expect((await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', file, f.S1.token)).status).toBe(403);
    expect((await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', file, f.A.token)).status).toBe(200); // quản trị viên cùng trường
    // chỉ nhận file mẫu của trường mình: trường B, file tự lập (không có dòng nhận diện) và mẫu của kho hệ thống đều bị từ chối
    const other = await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', file, f.B.token);
    expect(other.status).toBe(400);
    expect(other.body.detail).toContain('Chỉ giáo viên của');
    const loose = await makeXlsx(header, [['Một đáp án', 'File tự lập', 'A', 'B', '', '', '1', '', '', '']]);
    expect((await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', loose, f.T1.token)).body.detail).toContain('không phải file mẫu ngân hàng câu hỏi');
    const root = (await call(s.base, 'POST', '/api/auth/login', { username: 'admin', password: 'admin@123', portal: 'root_admin' })).body.token;
    expect((await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', file, root)).status).toBe(400);
    const systemTpl = await download(s.base, '/api/content/questions/template', root);
    const systemFile = await fillTemplate(systemTpl.buffer, header, [['Đúng/sai', 'Câu của kho hệ thống nhập bằng mẫu hệ thống', '', '', '', '', 'Sai', '', 'Dễ', '']]);
    expect((await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', systemFile, f.T1.token)).status).toBe(400);
    expect((await upload(s.base, '/api/content/questions/import', 'cau-hoi.xlsx', systemFile, root)).body).toMatchObject({ valid: 1, errors: 0 });

    // xuất danh sách đã lọc ra PDF
    const out = await download(s.base, '/api/content/questions/export?store=mine&qtype=single', f.T1.token);
    expect(out.status).toBe(200);
    expect(out.type).toContain('application/pdf');
    expect(out.buffer.subarray(0, 5).toString()).toBe('%PDF-');

    // bộ lọc mới: tỉ lệ đúng, đã dùng trong bộ đề, người soạn (kèm danh sách người soạn để chọn)
    const mine = (await api('GET', '/api/content/questions?store=mine')).body;
    expect(mine.owners).toEqual(expect.arrayContaining([expect.objectContaining({ value: String(f.T1.id) })]));
    expect((await api('GET', `/api/content/questions?store=mine&owner=${f.T1.id}`)).body.total).toBe(mine.total);
    const fresh = (await api('GET', '/api/content/questions?store=mine&rate=none&used=no&limit=100')).body;
    expect(fresh.items.map((x: any) => x.id)).toEqual(expect.arrayContaining([committed.body.rows[0].id]));
    expect((await api('GET', '/api/content/questions?store=mine&used=yes')).body.items.every((x: any) => x.used_in > 0)).toBe(true);
    expect((await api('GET', '/api/content/questions?store=mine&rate=high')).body.items.every((x: any) => x.correct_rate >= 80)).toBe(true);
    expect((await api('GET', '/api/content/questions?rate=wrong')).status).toBe(422);
    expect((await api('GET', '/api/content/questions?owner=abc')).status).toBe(422);
  });

  // ------------------------------------------------------------------ thư của giáo viên (16/11/2026, migration 070)
  test('thư của giáo viên: chọn người nhận cùng trường, người nhận được thông báo, người gửi thấy đã đọc; không còn đính kèm nội dung', async () => {
    const people = (await api('GET', '/api/content/messages/recipients')).body;
    const who = people.map((p: any) => p.id);
    expect(who).toEqual(expect.arrayContaining([f.A.id, f.T2.id, f.S1.id]));
    for (const other of [f.T1.id, f.TB.id, f.B.id]) expect(who).not.toContain(other); // không có bản thân, không có người trường khác
    expect((await api('GET', '/api/content/messages/recipients?role=student')).body.every((p: any) => p.role === 'student')).toBe(true);
    expect((await api('POST', '/api/content/messages', { recipient_ids: [f.TB.id], subject: 'Trường khác' })).status).toBe(400);
    expect((await api('POST', '/api/content/messages', { recipient_ids: [f.S1.id], subject: '' })).status).toBe(400);
    // 27/12/2026: bỏ đính kèm câu hỏi / bộ đề / hành trình cùng trang "Duyệt nội dung"; tab cũ còn gửi kèm thì bị từ chối rõ ràng, không lưu thư
    const q = (await api('POST', '/api/content/questions', { qtype: 'truefalse', prompt: 'Thư kèm câu hỏi: trận Bạch Đằng diễn ra năm 1288.', data: { correct: true } })).body;
    const attached = await api('POST', '/api/content/messages', { recipient_ids: [f.A.id, f.S1.id], subject: 'Kèm câu hỏi', entity: 'question', entity_id: q.id });
    expect(attached.status).toBe(400);
    expect(attached.body.detail).toMatch(/không còn gửi kèm/);
    expect((await api('GET', '/api/content/messages')).body.some((m: any) => m.subject === 'Kèm câu hỏi')).toBe(false);
    const sent = await api('POST', '/api/content/messages', { recipient_ids: [f.A.id, f.T2.id, f.S1.id], subject: 'Tài liệu ôn tập', body: 'Các em ôn lại trận Bạch Đằng.' });
    expect(sent.status).toBe(201);
    expect(sent.body).toMatchObject({ subject: 'Tài liệu ôn tập', body: 'Các em ôn lại trận Bạch Đằng.', class_id: null });
    for (const gone of ['share', 'entity', 'entity_id', 'share_id']) expect(sent.body).not.toHaveProperty(gone);
    expect(sent.body.recipients.map((r: any) => r.role_label)).toEqual(['Quản trị trường', 'Giáo viên', 'Học sinh']);
    for (const p of [f.A, f.T2, f.S1]) expect((await api('GET', '/api/classroom/notifications', undefined, p.token)).body.items.some((n: any) => n.title === 'Thư mới: Tài liệu ôn tập')).toBe(true);
    expect((await api('GET', '/api/classroom/notifications', undefined, f.TB.token)).body.items.some((n: any) => n.title === 'Thư mới: Tài liệu ôn tập')).toBe(false);
    await api('POST', '/api/classroom/notifications/read', {}, f.S1.token);
    const list = (await api('GET', '/api/content/messages')).body;
    expect(list[0]).toMatchObject({ id: sent.body.id, recipients: 3, read: 1 });
    for (const gone of ['share_status', 'review_note', 'reviewer', 'entity']) expect(list[0]).not.toHaveProperty(gone);
    expect((await api('GET', `/api/content/messages/${sent.body.id}`, undefined, f.T2.token)).status).toBe(404); // chỉ người gửi xem thư đã gửi
    // 01/01/2027: học sinh có mục "Đã gửi" của riêng mình (không thấy thư của thầy cô); quản trị trường không có hộp thư đã gửi
    expect((await api('GET', '/api/content/messages', undefined, f.S1.token)).body.some((m: any) => m.id === sent.body.id)).toBe(false);
    expect((await api('GET', '/api/content/messages', undefined, f.A.token)).status).toBe(403);
    // thư gửi riêng một học sinh, không cần quản trị trường trong người nhận
    expect((await api('POST', '/api/content/messages', { recipient_ids: [f.S1.id], subject: 'Nhắc nhở', body: 'Em nộp bài trước thứ Sáu.' })).status).toBe(201);
    // migration 115 (27/12/2026): bỏ hẳn phần đính kèm của thư cũ và bảng chia sẻ; thư vẫn đọc được bình thường
    expect((await db.query<{ c: string }>("SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'hk_messages' AND column_name IN ('entity', 'entity_id', 'share_id')")).map((r) => r.c)).toEqual([]);
    expect((await db.query<{ t: string | null }>("SELECT to_regclass('public.hk_shares')::text AS t"))[0].t).toBeNull();
    // 16/11/2026 (migration 071): "Tin nhắn" – gửi kèm mã lớp; học sinh chưa có lớp xem danh mục lớp, đọc tin nhắn, vào đúng lớp bằng mã
    expect((await api('POST', '/api/content/messages', { recipient_ids: [f.S3.id], subject: 'Mã lớp', class_id: f.class7b.id })).status).toBe(400); // không phụ trách 7B
    const withCode = await api('POST', '/api/content/messages', { recipient_ids: [f.S3.id], subject: 'Mã tham gia lớp 7A1', body: `Mã: ${f.class7a.join_code}`, class_id: f.class7a.id });
    expect(withCode.status).toBe(201);
    expect(withCode.body).toMatchObject({ class_id: f.class7a.id, class_name: '7A1', join_code: f.class7a.join_code });
    const inbox = (await api('GET', '/api/content/messages/inbox', undefined, f.S3.token)).body;
    expect(inbox[0]).toMatchObject({ id: withCode.body.id, subject: 'Mã tham gia lớp 7A1', class_id: f.class7a.id, join_code: f.class7a.join_code, read_at: null, sender: expect.any(String) });
    expect((await api('POST', `/api/content/messages/${withCode.body.id}/read`, {}, f.S3.token)).body).toEqual({ ok: true });
    expect((await api('GET', '/api/content/messages/inbox', undefined, f.S3.token)).body[0].read_at).not.toBeNull();
    expect((await api('POST', `/api/content/messages/${withCode.body.id}/read`, {}, f.S2.token)).status).toBe(404); // không phải người nhận
    const catalog = (await api('GET', '/api/student/class-catalog', undefined, f.S3.token)).body;
    expect(catalog.map((c: any) => c.id)).toEqual(expect.arrayContaining([f.class7a.id, f.class7b.id]));
    expect(catalog.find((c: any) => c.id === f.class7a.id)).toMatchObject({ mine: false, teachers: [expect.objectContaining({ full_name: expect.any(String) })] });
    expect(catalog[0]).not.toHaveProperty('join_code'); // danh mục không lộ mã tham gia
    expect((await api('POST', '/api/student/join-class', { code: f.class7a.join_code, class_id: f.class7b.id }, f.S3.token)).status).toBe(400); // mã không đúng lớp đã chọn
    expect((await api('POST', '/api/student/join-class', { code: f.class7a.join_code, class_id: f.class7a.id }, f.S3.token)).status).toBe(200);
    expect((await api('GET', '/api/student/class-catalog', undefined, f.S3.token)).body.find((c: any) => c.id === f.class7a.id).mine).toBe(true);
    await db.query('DELETE FROM app_class_members WHERE class_id = $1 AND user_id = $2', [f.class7a.id, f.S3.id]);
  });

  // ------------------------------------------------------------------ 01/01/2027: tin nhắn của học sinh giống giáo viên (soạn, đã gửi, trả lời)
  test('tin nhắn của học sinh: chỉ gửi thầy cô trong trường, có giới hạn; thầy cô đọc, trả lời; học sinh thấy thầy cô đã đọc', async () => {
    const st = (method: string, path: string, body?: unknown, token = f.S1.token) => api(method, path, body, token);
    // người nhận: chỉ thầy cô đang hoạt động của trường, thầy cô dạy lớp của em xếp trước
    const people = (await st('GET', '/api/content/messages/recipients')).body;
    expect(people.map((p: any) => p.id)).toEqual([f.T1.id, f.T2.id]);
    expect(people[0]).toMatchObject({ role: 'teacher', role_label: 'Giáo viên', mine: true, classes: '7A1' });
    expect(people[1]).toMatchObject({ mine: false, classes: '7A2' });
    expect((await st('GET', '/api/content/messages/recipients?role=mine')).body.map((p: any) => p.id)).toEqual([f.T1.id]);
    expect((await st('GET', `/api/content/messages/recipients?q=${encodeURIComponent('thị')}`)).body.map((p: any) => p.id)).toEqual([f.T2.id]); // tìm theo họ tên
    expect((await st('GET', '/api/content/messages/recipients?role=mine', undefined, f.S3.token)).body).toEqual([]); // chưa vào lớp nào
    expect((await st('GET', '/api/content/messages/recipients', undefined, f.S3.token)).body.map((p: any) => p.id)).toEqual([f.T1.id, f.T2.id]);
    expect((await st('GET', '/api/content/messages/recipients', undefined, f.A.token)).status).toBe(403);
    // không gửi bạn học, quản trị trường, thầy cô trường khác; không kèm mã lớp; tối đa 10 thầy cô mỗi tin nhắn
    for (const to of [[f.S2.id], [f.A.id], [f.TB.id], [f.T1.id, f.S2.id]]) {
      const bad = await st('POST', '/api/content/messages', { recipient_ids: to, subject: 'Thử gửi' });
      expect([to, bad.status, bad.body.detail]).toEqual([to, 400, 'Em chỉ gửi được tin nhắn cho thầy cô đang dạy trong trường']);
    }
    expect((await st('POST', '/api/content/messages', { recipient_ids: [f.T1.id], subject: 'Mã lớp', class_id: f.class7a.id })).body.detail).toMatch(/không gửi kèm mã/);
    expect((await st('POST', '/api/content/messages', { recipient_ids: Array.from({ length: 11 }, (_, i) => 900000 + i), subject: 'Nhiều quá' })).body.detail).toBe('Mỗi tin nhắn em gửi tối đa 10 thầy cô');
    expect((await st('POST', '/api/content/messages', { recipient_ids: [], subject: 'Trống' })).body.detail).toBe('Em hãy chọn thầy cô nhận tin nhắn');
    // gửi được: thầy cô nhận thông báo và thấy thư trong hộp thư đến, kèm mã và lớp của em
    const ask = await st('POST', '/api/content/messages', { recipient_ids: [f.T1.id], subject: 'Em hỏi về trận Bạch Đằng', body: 'Thưa thầy, cọc gỗ được cắm ở đâu ạ?' });
    expect(ask.status).toBe(201);
    expect(ask.body).toMatchObject({ subject: 'Em hỏi về trận Bạch Đằng', class_id: null, recipients: [expect.objectContaining({ id: f.T1.id, role_label: 'Giáo viên', read_at: null })] });
    expect((await api('GET', '/api/classroom/notifications')).body.items.some((n: any) => n.title === 'Thư mới: Em hỏi về trận Bạch Đằng')).toBe(true);
    const got = (await api('GET', '/api/content/messages/inbox')).body.find((m: any) => m.id === ask.body.id);
    const code = (await db.query<{ user_code: string }>('SELECT user_code FROM app_users WHERE id = $1', [f.S1.id]))[0].user_code; // mã HS cấp theo quy ước
    expect(got).toMatchObject({ sender_id: f.S1.id, sender_role: 'student', sender_code: code, sender_classes: '7A1', read_at: null });
    expect((await st('GET', '/api/content/messages')).body[0]).toMatchObject({ id: ask.body.id, recipients: 1, read: 0 });
    expect((await st('GET', `/api/content/messages/${ask.body.id}`, undefined, f.S2.token)).status).toBe(404); // bạn khác không xem được
    // thầy đọc: em thấy "đã đọc"; thầy trả lời: thư nằm trong hộp thư đến của em, có mã người gửi để em trả lời tiếp
    await api('POST', `/api/content/messages/${ask.body.id}/read`, {});
    expect((await st('GET', `/api/content/messages/${ask.body.id}`)).body.recipients[0].read_at).not.toBeNull();
    expect((await st('GET', '/api/content/messages')).body[0]).toMatchObject({ id: ask.body.id, read: 1 });
    const reply = await api('POST', '/api/content/messages', { recipient_ids: [f.S1.id], subject: 'Trả lời: Em hỏi về trận Bạch Đằng', body: 'Ở cửa sông Bạch Đằng, em xem lại bước 1 nhé.' });
    expect(reply.status).toBe(201);
    expect((await st('GET', '/api/content/messages/inbox')).body[0]).toMatchObject({ id: reply.body.id, sender_id: f.T1.id, sender_role: 'teacher', sender_classes: null });
    expect((await st('POST', '/api/content/messages', { recipient_ids: [f.T1.id], subject: 'Trả lời: Em hỏi về trận Bạch Đằng', body: 'Em cảm ơn thầy ạ.' })).status).toBe(201);
    // mỗi ngày em gửi tối đa 20 tin nhắn (đếm theo giờ Việt Nam)
    await db.query("INSERT INTO hk_messages (school_id, sender_id, subject) SELECT $1, $2, 'Tin nhắn thử ' || g FROM generate_series(1, 18) g", [f.A.schoolId, f.S1.id]);
    const over = await st('POST', '/api/content/messages', { recipient_ids: [f.T1.id], subject: 'Tin nhắn thứ 21' });
    expect([over.status, over.body.detail]).toEqual([400, 'Hôm nay em đã gửi 20 tin nhắn, mai em gửi tiếp nhé']);
    expect((await api('POST', '/api/content/messages', { recipient_ids: [f.S1.id], subject: 'Thầy cô không bị giới hạn này' })).status).toBe(201);
    await db.query("DELETE FROM hk_messages WHERE sender_id = $1 AND subject LIKE 'Tin nhắn thử %'", [f.S1.id]);
  });

  // ------------------------------------------------------------------ 27/12/2026: bỏ chia sẻ vào kho trường và "Duyệt nội dung" (HK.GV.039, HK.QT.041); HK.AD.045
  test('đã bỏ chia sẻ / duyệt nội dung: API cũ không còn; chi tiết câu hỏi, bộ đề, hành trình không còn trạng thái chia sẻ', async () => {
    const routes: Array<[string, string]> = [['GET', '/api/content/shares'], ['POST', '/api/content/shares'], ['GET', '/api/content/shares/1'], ['POST', '/api/content/shares/1/review'], ['DELETE', '/api/content/shares/1']];
    for (const [method, path] of routes) {
      for (const token of [f.T1.token, f.A.token, f.root]) {
        const body = method === 'POST' ? { entity: 'question', entity_id: ids.single, target: 'school', approve: true } : undefined;
        expect([method, path, (await api(method, path, body, token)).status]).toEqual([method, path, 404]);
      }
    }
    expect((await api('GET', `/api/content/questions/${ids.single}`)).body).not.toHaveProperty('shares');
    const quiz = (await api('POST', '/api/content/quizzes', { title: 'Đề không chia sẻ', items: [{ question_id: ids.single }] })).body;
    expect((await api('GET', `/api/content/quizzes/${quiz.id}`)).body).not.toHaveProperty('shares');
    const journey = (await api('POST', '/api/content/journeys', { title: 'Hành trình không chia sẻ', campaign_id: campaignId })).body;
    expect(journey.id).toBeGreaterThan(0);
    expect((await api('GET', `/api/content/journeys/${journey.id}`)).body).not.toHaveProperty('shares');
    expect((await api('DELETE', `/api/content/journeys/${journey.id}`)).status).toBe(204);
    expect((await api('DELETE', `/api/content/quizzes/${quiz.id}`)).status).toBe(204);
  });

  test('kho trường đã có (duyệt trước 27/12/2026) vẫn dùng được: giáo viên cùng trường xem chỉ đọc, làm thử, chép về kho riêng; trường khác không thấy', async () => {
    const qid = (await api('POST', '/api/content/questions', { ...SINGLE, prompt: 'Câu hỏi đã có trong kho của trường.' })).body.id;
    const quiz = (await api('POST', '/api/content/quizzes', { title: 'Đề đã có trong kho của trường', items: [{ question_id: qid }, { question_id: ids.system }] })).body.id;
    // giả lập nội dung đã được duyệt vào kho trường trước đây (bản duyệt thuộc kho trường, người soạn là giáo viên gửi)
    await db.query("UPDATE hk_questions SET scope = 'school' WHERE id = $1", [qid]);
    await db.query("UPDATE hk_quizzes SET scope = 'school' WHERE id = $1", [quiz]);
    const school = await api('GET', '/api/content/questions?store=school', undefined, f.T2.token);
    expect(school.body.items.find((x: any) => x.id === qid)).toMatchObject({ scope: 'school', can_edit: false, owner_name: 'Nguyễn Văn Sử' });
    expect((await api('GET', '/api/content/questions?store=school', undefined, f.TB.token)).body.items.map((x: any) => x.id)).not.toContain(qid); // trường khác không thấy
    expect((await api('PUT', `/api/content/questions/${qid}`, { prompt: 'Sửa kho trường' }, f.T2.token)).status).toBe(403);
    expect((await api('GET', `/api/content/quizzes/${quiz}`, undefined, f.T2.token)).body).toMatchObject({ scope: 'school', title: 'Đề đã có trong kho của trường', can_edit: false });
    expect((await api('POST', `/api/play/quizzes/${quiz}/preview`, undefined, f.T2.token)).status).toBe(200); // giáo viên khác làm thử được
    const mineCopy = await api('POST', `/api/content/questions/${qid}/copy`, undefined, f.T2.token);
    expect(mineCopy.body).toMatchObject({ scope: 'teacher', owner_id: f.T2.id, can_edit: true });
    ids.school = qid;
  });

  test('HK.QT.042 quản trị viên trường tạo, xem, sửa, xóa hành trình mẫu của trường; trường khác và giáo viên không sửa được', async () => {
    const made = await api('POST', '/api/content/journeys', { title: 'Hành trình mẫu của trường A', campaign_id: campaignId, description: 'Dùng chung trong trường' }, f.A.token);
    expect(made.body).toMatchObject({ scope: 'school', school_id: f.A.schoolId, can_edit: true, nodes: [] });
    const id = made.body.id;
    // xem: quản trị trường A thấy trong thư viện; bản nháp chưa lộ cho giáo viên; trường B không thấy
    expect((await api('GET', '/api/content/journeys', undefined, f.A.token)).body.map((j: any) => j.id)).toContain(id);
    expect((await api('GET', '/api/content/journeys', undefined, f.T1.token)).body.map((j: any) => j.id)).not.toContain(id);
    expect([403, 404]).toContain((await api('GET', `/api/content/journeys/${id}`, undefined, f.B.token)).status);
    // sửa: chỉ quản trị trường của trường đó
    const edited = await api('PUT', `/api/content/journeys/${id}`, { title: 'Mẫu của trường A (đã sửa)', description: 'Bản sửa' }, f.A.token);
    expect(edited.body).toMatchObject({ title: 'Mẫu của trường A (đã sửa)', description: 'Bản sửa', scope: 'school' });
    for (const who of [f.T1, f.B]) expect([403, 404]).toContain((await api('PUT', `/api/content/journeys/${id}`, { title: 'Chiếm quyền' }, who.token)).status);
    expect([403, 404]).toContain((await api('DELETE', `/api/content/journeys/${id}`, undefined, f.B.token)).status);
    expect((await api('GET', `/api/content/journeys/${id}`, undefined, f.A.token)).body.title).toBe('Mẫu của trường A (đã sửa)');
    // xóa
    expect((await api('DELETE', `/api/content/journeys/${id}`, undefined, f.A.token)).status).toBe(204);
    expect((await api('GET', `/api/content/journeys/${id}`, undefined, f.A.token)).status).toBe(404);
  });

  test('HK.AD.045 quản trị tổng quản lý kho hệ thống: tạo, sửa, xóa; học sinh không dùng được các API soạn nội dung', async () => {
    const created = await api('POST', '/api/content/questions', TRUEFALSE, f.root);
    expect(created.body).toMatchObject({ scope: 'system', can_edit: true });
    expect((await api('GET', '/api/content/questions?store=mine', undefined, f.root)).body.items.every((q: any) => q.scope === 'system')).toBe(true);
    expect((await api('DELETE', `/api/content/questions/${created.body.id}`, undefined, f.root)).status).toBe(204);
    for (const path of ['/api/content/questions', '/api/content/quizzes', '/api/content/journeys']) {
      expect([path, (await api('GET', path, undefined, f.S1.token)).status]).toEqual([path, 403]);
    }
  });
});
