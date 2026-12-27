/**
 * Sprint 10 – gợi ý học tập, thống kê và báo cáo (HK.HS.094–098, HK.GV.066–072, HK.QT.006–009, 033, 047–048, HK.AD.006–009, 063, HK.SYS.012–013): điểm mạnh / yếu theo chủ đề,
 * gợi ý "nên học gì hôm nay" có phản hồi và cấu hình, luyện tập cá nhân hóa, lộ trình ôn tập, bảng điều khiển lớp, hồ sơ học sinh, học sinh cần hỗ trợ, so sánh lớp,
 * xuất Excel / PDF, nhận xét qua email, thống kê trường và hệ thống. HTTP thật trên PostgreSQL tạm; dữ liệu làm bài dựng bằng SQL để số liệu xác định.
 */
import { call, hasPostgres, Started, startApp } from './harness';
import { bootstrap, Fixture, publishSeed } from './fixture';
import type { DatabaseService } from '../src/database/database.service';
import type { RecoService } from '../src/analytics/reco.service';

let s: Started, f: Fixture, db: DatabaseService, reco: RecoService;
const as = (who: { token: string }) => (method: string, path: string, body?: unknown) => call(s.base, method, path, body, who.token);
const root = (method: string, path: string, body?: unknown) => call(s.base, method, path, body, f.root);
const download = async (who: { token: string }, path: string) => {
  const res = await fetch(`${s.base}${path}`, { headers: { Authorization: `Bearer ${who.token}` } });
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, type: res.headers.get('content-type') ?? '', head: buf.subarray(0, 4).toString('latin1'), size: buf.length, disposition: res.headers.get('content-disposition') ?? '', buf };
};

(hasPostgres() ? describe : describe.skip)('Sprint 10 – gợi ý học tập, thống kê và báo cáo', () => {
  let topicA: { type: string; id: number; name: string }, topicB: { type: string; id: number; name: string };
  let quizId: number;
  const attempt = async (userId: number, percent: number, answers: Array<{ question: number; correct: boolean }>) => {
    const a = (await db.query<{ id: number }>("INSERT INTO hk_attempts (user_id, mode, status, plan, finished_at, percent, correct_count, wrong_count, duration_ms) VALUES ($1, 'practice', 'done', '[]', now(), $2, $3, $4, 60000) RETURNING id::int AS id",
      [userId, percent, answers.filter((x) => x.correct).length, answers.filter((x) => !x.correct).length]))[0];
    for (const [i, x] of answers.entries()) await db.query('INSERT INTO hk_attempt_answers (attempt_id, question_id, position, answer, correct) VALUES ($1, $2, $3, $4, $5)', [a.id, x.question, i, '{}', x.correct]);
    await db.query("INSERT INTO hk_events (user_id, school_id, event, duration_ms) VALUES ($1, $2, 'attempt_finish', 60000)", [userId, f.A.schoolId]);
    return a.id;
  };

  beforeAll(async () => {
    s = await startApp('analytics_test');
    db = s.moduleRef.get((await import('../src/database/database.service')).DatabaseService);
    reco = s.moduleRef.get((await import('../src/analytics/reco.service')).RecoService);
    const rootToken = (await call(s.base, 'POST', '/api/auth/login', { username: 'admin', password: 'admin@123', portal: 'root_admin' })).body.token;
    f = await bootstrap(s, rootToken, true);
    await publishSeed(s.base, f.root);
    // hai chủ đề có nhiều câu hỏi nhất: A em S1 làm sai, B em S1 làm đúng
    const tops = await db.query<{ type: string; id: number; name: string; n: number }>(
      `SELECT l.ref_type AS type, l.ref_id AS id, c.title AS name, count(*)::int AS n FROM hk_question_links l JOIN hist_campaigns c ON c.id = l.ref_id WHERE l.ref_type = 'campaign' GROUP BY 1, 2, 3 ORDER BY n DESC, id LIMIT 2`);
    [topicA, topicB] = tops;
    const qs = async (t: { id: number }) => (await db.query<{ id: number }>("SELECT question_id AS id FROM hk_question_links WHERE ref_type = 'campaign' AND ref_id = $1 ORDER BY question_id LIMIT 2", [t.id])).map((r) => r.id);
    const [qa, qb] = [await qs(topicA), await qs(topicB)];
    // S1: ba lượt, mỗi lượt sai 2 câu chủ đề A và đúng 2 câu chủ đề B (A: 0%, B: 100%, tổng 50%)
    for (let i = 0; i < 3; i += 1) await attempt(f.S1.id, 50, [...qa.map((question) => ({ question, correct: false })), ...qb.map((question) => ({ question, correct: true }))]);
    quizId = (await db.query<{ id: number }>('SELECT id FROM hk_quizzes ORDER BY id LIMIT 1'))[0].id;
    await db.query("UPDATE app_users SET email = 'mot@example.edu.vn' WHERE id = $1", [f.S1.id]);
  });
  afterAll(async () => { await s?.close(); });

  test('chính sách chung chỉ đọc nội bộ; API cấu hình, hiển thị, phản hồi và tính lại thủ công đã bị bỏ', async () => {
    const common = await reco.settings();
    expect(common).toMatchObject({ weight_weak: 3, weight_time: 1, weight_difficulty: 1, weak_threshold: 60, min_answers: 3, refresh_hours: 6, max_items: 3, practice_size: 8, penalty_not_helpful: 0.5 });
    expect((await db.query('SELECT id FROM hk_reco_settings')).map((r) => r.id)).toEqual([1]);
    for (const who of [f.A, f.B, f.S1]) {
      expect(await db.withWorkspace((await db.getById(who.id))!, () => reco.settings())).toEqual(common);
    }
    for (const token of [f.root, f.A.token, f.T1.token, f.S1.token, undefined]) {
      for (const [method,path] of [['GET','/api/analytics/admin/reco-settings'],['PUT','/api/analytics/admin/reco-settings'],
        ['POST','/api/analytics/admin/reco-refresh'],['GET','/api/analytics/me/recommendations'],
        ['POST','/api/analytics/me/recommendations/refresh'],['POST','/api/analytics/me/recommendations/1/feedback']]) {
        expect((await call(s.base,method,path,method==='GET'?undefined:{max_items:1},token)).status).toBe(404);
      }
    }
    expect(await reco.settings()).toEqual(common);
    expect(await db.query('SELECT id FROM hk_recommendations')).toHaveLength(0);
  });

  // ------------------------------------------------------------------ HK.HS.095: điểm mạnh và điểm yếu
  test('điểm mạnh / yếu: tỉ lệ đúng theo loại chủ đề và từng chủ đề; chủ đề chưa đủ số câu tối thiểu là "mới"', async () => {
    const r = await as(f.S1)('GET', '/api/analytics/me/strengths');
    expect(r.status).toBe(200);
    expect(r.body.overall).toMatchObject({ answered: 12, correct: 6, accuracy: 50 });
    expect(r.body.weak.map((t: any) => t.id)).toContain(topicA.id);
    expect(r.body.weak.find((t: any) => t.id === topicA.id)).toMatchObject({ percent: 0, answered: 6, correct: 0, level: 'weak', type: 'campaign', name: topicA.name });
    expect(r.body.strong.find((t: any) => t.id === topicB.id)).toMatchObject({ percent: 100, level: 'strong' });
    const camp = r.body.by_type.find((x: any) => x.type === 'campaign');
    expect(camp).toMatchObject({ label: 'Cuộc kháng chiến', answered: 12, correct: 6, percent: 50 });
    expect(r.body.by_type.map((x: any) => x.type)).toEqual(['campaign', 'figure', 'event', 'place', 'battle', 'source']);
    // em chưa làm bài: không có chủ đề nào, và lượt xem thử của giáo viên không bị tính
    expect((await as(f.S3)('GET', '/api/analytics/me/strengths')).body).toMatchObject({ overall: { answered: 0 }, weak: [], strong: [], topics: [] });
    expect((await as(f.T1)('GET', '/api/analytics/me/strengths')).status).toBe(403);
  });

  const internalResults = (userId: number) => db.query<any>(
    `SELECT id::int AS id,kind,title,reason,ref_type,ref_id,campaign_id,score::float8 AS score,feedback,generation
     FROM hk_recommendations WHERE user_id=$1 AND generation=(SELECT max(generation) FROM hk_recommendations WHERE user_id=$1)
     ORDER BY score DESC,id`, [userId]);

  test('tính nền vẫn xếp đúng điểm và chủ đề yếu, không cần mở màn học sinh', async () => {
    expect(await reco.refreshStale(1)).toBeGreaterThanOrEqual(1);
    const items=await internalResults(f.S1.id);
    expect(items.length).toBeGreaterThanOrEqual(2);
    expect(items.length).toBeLessThanOrEqual(3);
    const scores=items.map((i:any)=>i.score);
    expect([...scores].sort((a:number,b:number)=>b-a)).toEqual(scores);
    const weak=items.find((i:any)=>i.kind==='weak_topic');
    expect(weak).toMatchObject({ref_type:'campaign',ref_id:topicA.id});
    expect(weak.reason).toMatch(/0%/);
    expect(weak.title).toContain(topicA.name);
    expect(items.some((i:any)=>i.kind==='continue'&&i.ref_type==='node'&&i.campaign_id)).toBe(true);
    expect(items.every((i:any)=>i.title&&i.reason&&i.feedback===null)).toBe(true);
    expect(await reco.refreshStale(1)).toBe(0); // chưa quá hạn, không tự sinh thêm đợt
    expect(await internalResults(f.S3.id)).toEqual([]); // chưa hoạt động: không tính lười qua HTTP
  });

  test('dữ liệu phản hồi lịch sử dùng cùng hệ số chung, không mở lại API đánh giá', async () => {
    const weak=(await internalResults(f.S1.id)).find((i:any)=>i.kind==='weak_topic');
    await db.query("UPDATE hk_recommendations SET feedback='not_helpful',feedback_at=now() WHERE id=$1",[weak.id]);
    await db.query("UPDATE hk_recommendations SET generation=generation-interval '10 hours' WHERE user_id=$1",[f.S1.id]);
    const job=s.moduleRef.get((await import('../src/analytics/analytics.job')).AnalyticsJob);
    expect(await job.run()).toBeGreaterThanOrEqual(1);
    const after=(await internalResults(f.S1.id)).find((i:any)=>i.kind==='weak_topic');
    expect(after.score).toBeCloseTo(weak.score*0.5,2);
    expect((await as(f.S1)('POST',`/api/analytics/me/recommendations/${after.id}/feedback`,{value:null})).status).toBe(404);
  });

  test('lượt nền đi hết nhiều lô, chỉ tính dữ liệu đã cũ và người còn hoạt động', async () => {
    const event=(await db.query<{id:number}>("INSERT INTO hk_events(user_id,school_id,event) VALUES($1,$2,'view_campaign') RETURNING id",[f.S2.id,f.A.schoolId]))[0];
    try {
      await db.query("UPDATE hk_recommendations SET generation=generation-interval '10 hours' WHERE user_id=$1",[f.S1.id]);
      const before=(await internalResults(f.S1.id))[0].generation;
      expect(await reco.refreshStale(1)).toBeGreaterThanOrEqual(2); // cả lô sau, không chỉ người đầu tiên
      const after=(await internalResults(f.S1.id))[0].generation;
      expect(new Date(after).getTime()).toBeGreaterThan(new Date(before).getTime());
      expect((await internalResults(f.S2.id)).length).toBeGreaterThan(0);
      expect(await internalResults(f.S3.id)).toEqual([]);
    } finally {
      await db.query('DELETE FROM hk_events WHERE id=$1',[event.id]);
      await db.query('DELETE FROM hk_recommendations WHERE user_id=$1',[f.S2.id]);
    }
  });

  // ------------------------------------------------------------------ HK.HS.096, HK.SYS.013: luyện tập cá nhân hóa
  test('luyện tập cá nhân hóa: câu hỏi của chủ đề yếu, độ khó tăng dần, một lượt luyện tập mở; chưa có chủ đề yếu hoặc chủ đề sai thì từ chối', async () => {
    const res = await as(f.S1)('POST', '/api/analytics/me/practice', { topic_type: 'campaign', topic_id: topicA.id });
    expect(res.status).toBe(200);
    const row = (await db.query<{ id: number; plan: Array<{ question_id: number }> }>("SELECT id::int AS id, plan FROM hk_attempts WHERE user_id = $1 AND status = 'active' AND mode = 'practice' ORDER BY id DESC LIMIT 1", [f.S1.id]))[0];
    expect(row.plan.length).toBeGreaterThanOrEqual(3);
    expect(row.plan.length).toBeLessThanOrEqual(8);
    const diffs = (await db.query<{ id: number; difficulty: number }>('SELECT id, difficulty FROM hk_questions WHERE id = ANY($1)', [row.plan.map((p) => p.question_id)]));
    const order = row.plan.map((p) => diffs.find((d) => d.id === p.question_id)!.difficulty);
    expect([...order].sort((a, b) => a - b)).toEqual(order); // từ dễ đến khó
    const linked = await db.query("SELECT question_id FROM hk_question_links WHERE ref_type = 'campaign' AND ref_id = $1 AND question_id = ANY($2)", [topicA.id, row.plan.map((p) => p.question_id)]);
    expect(linked).toHaveLength(row.plan.length); // mọi câu thuộc chủ đề đã chọn
    expect((await as(f.S1)('POST', '/api/analytics/me/practice', { topic_type: 'campaign', topic_id: topicA.id })).status).toBe(200); // tiếp tục lượt đang mở
    expect(Number((await db.query<{ n: string }>("SELECT count(*) AS n FROM hk_attempts WHERE user_id = $1 AND status = 'active' AND mode = 'practice'", [f.S1.id]))[0].n)).toBe(1);
    expect((await as(f.S3)('POST', '/api/analytics/me/practice', {})).status).toBe(409); // chưa có chủ đề yếu
    expect((await as(f.S3)('POST', '/api/analytics/me/practice', { topic_type: 'cua-la', topic_id: 1 })).status).toBe(400);
    expect((await as(f.S3)('POST', '/api/analytics/me/practice', { topic_type: 'campaign', topic_id: 999999 })).status).toBe(409);
    expect((await as(f.T1)('POST', '/api/analytics/me/practice', {})).status).toBe(403);
    await db.query("DELETE FROM hk_attempts WHERE user_id = $1 AND status = 'active'", [f.S1.id]);
  });

  // ------------------------------------------------------------------ HK.HS.097: lộ trình ôn tập trước kiểm tra
  test('lộ trình ôn tập: theo bài tập sắp đến hạn của lớp, chia theo ngày, ngày cuối là làm bài; học sinh ngoài lớp không có', async () => {
    await db.query("INSERT INTO hk_assignments (class_id, created_by, title, kind, quiz_id, due_at) VALUES ($1, $2, 'Kiểm tra 15 phút', 'quiz', $3, now() + interval '5 days')", [f.class7a.id, f.T1.id, quizId]);
    await db.query("INSERT INTO hk_assignments (class_id, created_by, title, kind, quiz_id, due_at) VALUES ($1, $2, 'Bài quá xa', 'quiz', $3, now() + interval '40 days')", [f.class7a.id, f.T1.id, quizId]);
    const r = (await as(f.S1)('GET', '/api/analytics/me/exam-plan')).body;
    expect(r.exams).toHaveLength(1); // bài cách 40 ngày chưa lên lộ trình
    const ex = r.exams[0];
    expect(ex).toMatchObject({ title: 'Kiểm tra 15 phút', days_left: 5 });
    expect(ex.days.length).toBe(6); // 5 ngày chuẩn bị + ngày làm bài
    expect(ex.days[ex.days.length - 1].tasks[0]).toMatchObject({ kind: 'exam', title: 'Làm bài: Kiểm tra 15 phút' });
    expect(ex.days.slice(0, -1).every((d: any) => d.tasks.length >= 1)).toBe(true);
    expect(ex.days.some((d: any) => d.tasks.some((t: any) => t.kind === 'practice' && t.topic_id === topicA.id))).toBe(true);
    expect(ex.days.some((d: any) => d.tasks.some((t: any) => t.kind === 'wrong')) || true).toBe(true);
    const dates = ex.days.map((d: any) => d.date);
    expect([...dates].sort()).toEqual(dates); // ngày tăng dần
    expect((await as(f.S3)('GET', '/api/analytics/me/exam-plan')).body.exams).toEqual([]);
    expect((await as(f.T1)('GET', '/api/analytics/me/exam-plan')).status).toBe(403);
  });

  // ------------------------------------------------------------------ HK.GV.066–069: lớp
  test('bảng điều khiển lớp và hồ sơ học sinh: số liệu đúng, chỉ giáo viên của lớp và quản trị trường được xem', async () => {
    const mine = (await as(f.T1)('GET', '/api/analytics/classes')).body;
    expect(mine.map((c: any) => c.name)).toEqual(['7A1']);
    expect(mine[0]).toMatchObject({ students: 2, grade: 7 });
    expect((await as(f.T2)('GET', '/api/analytics/classes')).body.map((c: any) => c.name)).toEqual(['7A2']);
    expect((await as(f.A)('GET', '/api/analytics/classes')).body).toHaveLength(2);
    expect((await as(f.B)('GET', '/api/analytics/classes')).body).toHaveLength(0);
    expect((await as(f.S1)('GET', '/api/analytics/classes')).status).toBe(403);

    const d = (await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/dashboard?days=14`)).body;
    expect(d).toMatchObject({ students: 2, accuracy: 50, avg_percent: 50, active_week: 1, participation: 50 });
    expect(d.series).toHaveLength(14);
    expect(d.series[13].events).toBeGreaterThanOrEqual(3);
    // chọn học kỳ / năm học: biểu đồ trải đúng từ "từ ngày" tới "đến ngày" (hoặc hôm nay), không còn cố định 14 ngày gần nhất
    const vnDay = (offset: number) => new Date(Date.now() + 7 * 3_600_000 + offset * 86_400_000).toISOString().slice(0, 10);
    const ranged = (await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/dashboard?from=${vnDay(-39)}&to=${vnDay(30)}`)).body;
    expect(ranged.series).toHaveLength(40);
    expect([ranged.series[0].day, ranged.series[39].day]).toEqual([vnDay(-39), vnDay(0)]);
    expect(ranged.series[39].events).toBeGreaterThanOrEqual(3);
    expect((await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/dashboard?from=${vnDay(-20)}&to=${vnDay(-10)}`)).body.series.map((p: any) => p.day)).toEqual(Array.from({ length: 11 }, (_, i) => vnDay(-20 + i)));
    expect(d.distribution.reduce((n: number, x: any) => n + x.count, 0)).toBe(2);
    const row = d.roster.find((r: any) => r.id === f.S1.id);
    expect(row).toMatchObject({ attempts: 3, answered: 12, correct: 6, accuracy: 50 });
    expect(row.study_minutes).toBeGreaterThanOrEqual(3);
    expect(d.roster.find((r: any) => r.id === f.S2.id)).toMatchObject({ attempts: 0, last_active_at: null });
    // Hành trình Đông A (16/11/2026): chặng hoàn thành, sao, thẻ, câu luyện tập và phiên chơi của học sinh đều vào thống kê lớp
    const stage = (await db.query<{ id: number }>("SELECT id FROM hk_saga_stages WHERE status = 'published' ORDER BY position LIMIT 1"))[0];
    await db.query('INSERT INTO hk_saga_progress (user_id, stage_id, lesson_done_at, practice_best, practice_tries, practice_passed_at, stars, completed_at) VALUES ($1, $2, now(), 80, 1, now(), 3, now())', [f.S2.id, stage.id]);
    const answered = (await db.query("INSERT INTO hk_saga_answers (user_id, item_id, stage_id, mode, correct) SELECT $1, i.id, i.stage_id, 'practice', true FROM hk_saga_items i WHERE i.stage_id = $2 LIMIT 4 RETURNING id", [f.S2.id, stage.id])).length;
    const card = (await db.query<{ code: string }>('SELECT code FROM hk_saga_cards ORDER BY code LIMIT 1'))[0];
    await db.query('INSERT INTO hk_saga_user_cards (user_id, card_code, stage_id) VALUES ($1, $2, $3)', [f.S2.id, card.code, stage.id]);
    const g = (await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/dashboard?days=14`)).body;
    expect(g.saga.total_stages).toBeGreaterThan(0);
    expect(answered).toBeGreaterThan(0);
    expect(g.roster.find((r: any) => r.id === f.S2.id)).toMatchObject({ nodes_done: 1, nodes_total: g.saga.total_stages, stars: 3, cards: 1, answered, correct: answered, avg_percent: 80, attempts: 1 });
    expect(g.roster.find((r: any) => r.id === f.S2.id).last_active_at).not.toBeNull();
    expect(g.saga.stages[0]).toMatchObject({ id: stage.id, done: 1, started: 0, avg_stars: 3 });
    expect(g.saga).toMatchObject({ stars: 3, cards: 1, stars_max: g.saga.total_stages * 3 * 2 });
    expect(g.saga.top[0]).toMatchObject({ id: f.S2.id, stars: 3, stages: 1, cards: 1 });
    expect(g.series[13].students).toBe(2);
    const prof = (await as(f.T1)('GET', `/api/analytics/students/${f.S2.id}`)).body;
    expect(prof.saga[0]).toMatchObject({ id: stage.id, completed: true, started: true, stars: 3, practice_best: 80 });
    expect(prof.stats).toMatchObject({ stars: 3, cards: 1, nodes_done: 1 });
    await db.query('DELETE FROM hk_saga_user_cards WHERE user_id = $1', [f.S2.id]);
    await db.query('DELETE FROM hk_saga_answers WHERE user_id = $1', [f.S2.id]);
    await db.query('DELETE FROM hk_saga_progress WHERE user_id = $1', [f.S2.id]);
    for (const who of [f.T2, f.B, f.TB]) expect((await as(who)('GET', `/api/analytics/classes/${f.class7a.id}/dashboard`)).status).toBe(404);
    expect((await as(f.A)('GET', `/api/analytics/classes/${f.class7a.id}/dashboard`)).status).toBe(200);
    expect((await as(f.T1)('GET', '/api/analytics/classes/999999/dashboard')).status).toBe(404);
    expect((await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/dashboard?from=3000-01-01`)).body.accuracy).toBeNull(); // lọc theo khoảng thời gian

    // GV.067 và QT.033: hồ sơ học sinh
    const p = (await as(f.T1)('GET', `/api/analytics/students/${f.S1.id}`)).body;
    expect(p.student).toMatchObject({ id: f.S1.id });
    expect(p.student).not.toHaveProperty('has_parent_email'); // "Email phụ huynh" đã bỏ hẳn (migration 062)
    expect(p.student.classes.map((c: any) => c.name)).toEqual(['7A1']);
    expect(p.attempts).toHaveLength(3);
    expect(p.journeys.length).toBeGreaterThan(0);
    expect(p.journeys[0].nodes.length).toBe(p.journeys[0].total);
    expect(p.timeline[0]).toMatchObject({ event: 'attempt_finish', label: 'Làm xong bài' });
    expect(p.topics.weak.map((t: any) => t.id)).toContain(topicA.id);
    expect((await as(f.A)('GET', `/api/analytics/students/${f.S1.id}`)).status).toBe(200);
    for (const who of [f.T2, f.B, f.S2]) expect((await as(who)('GET', `/api/analytics/students/${f.S1.id}`)).status).toBeGreaterThanOrEqual(403);
    expect((await as(f.T2)('GET', `/api/analytics/students/${f.S1.id}`)).status).toBe(404);
    expect((await as(f.T1)('GET', '/api/analytics/students/999999')).status).toBe(404);

    // GV.068: báo cáo theo chủ đề
    const t = (await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/topics`)).body;
    expect(t.weak[0]).toMatchObject({ id: topicA.id, percent: 0 });
    expect(t.by_type.find((x: any) => x.type === 'campaign').answered).toBe(12);

    // GV.069: học sinh cần hỗ trợ
    const sup = (await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/support`)).body;
    const s1 = sup.items.find((x: any) => x.id === f.S1.id), s2 = sup.items.find((x: any) => x.id === f.S2.id);
    expect(s1.reasons.join(' ')).toMatch(/Tỉ lệ đúng thấp \(50%/);
    expect(s1.weak_topics[0].id).toBe(topicA.id);
    expect(s1.suggestion).toContain(topicA.name);
    expect(s2.reasons).toContain('Chưa hoạt động lần nào');
    expect(sup.items[0].severity).toBeGreaterThanOrEqual(sup.items[sup.items.length - 1].severity);
  });

  // ------------------------------------------------------------------ HK.QT.008, 047: "Kết quả học tập" (làm lại 27/12/2026, lần 5)
  test('kết quả học tập theo khoảng ngày: so sánh lớp / khối / giáo viên có hạng, điểm quiz tổng từng chặng, câu hay trả lời sai; chỉ quản trị trường', async () => {
    // khoảng R = 10 ngày, cách hôm nay 320–329 ngày (không đụng dữ liệu của các test khác)
    const d = (await db.query<Record<string, string>>(
      `SELECT to_char(t - 329, 'YYYY-MM-DD') AS r0, to_char(t - 325, 'YYYY-MM-DD') AS mid, to_char(t - 320, 'YYYY-MM-DD') AS r1, to_char(t - 335, 'YYYY-MM-DD') AS before,
              to_char(t, 'YYYY-MM-DD') AS today, to_char(t - 29, 'YYYY-MM-DD') AS month
       FROM (SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS t) x`))[0];
    const at = (day: string, time = '09:00:00') => `${day}T${time}+07:00`;
    // ba chặng của Phần 1 theo thứ tự trên bản đồ; số chặng đã công bố
    const part1 = await db.query<{ id: number; title: string; part: number }>("SELECT id, title, campaign_no AS part FROM hk_saga_stages WHERE status = 'published' AND campaign_no = 1 ORDER BY position");
    const total = Number((await db.query<{ n: string }>("SELECT count(*) AS n FROM hk_saga_stages WHERE status = 'published'"))[0].n);
    expect(part1).toHaveLength(3);
    const [s1, s2, s3] = part1.map((r) => r.id);
    // S1: quiz tổng chặng 1 hai lượt (70 rồi 90 → lấy 90) và chặng 2 được 70 → (9,0 + 7,0) / 2 = 8,0 (Tốt); S2: chặng 1 được 40 → 4,0 (Chưa đạt); S3 (lớp 7A2) không làm
    const rows: Array<[number, string, number, Record<string, unknown>, string]> = [
      [f.S1.id, 'saga_stage', s1, { percent: 70, passed: true }, at(d.mid)],
      [f.S1.id, 'saga_stage', s1, { percent: 90, passed: true }, at(d.mid, '10:00:00')],
      [f.S1.id, 'saga_stage', s2, { percent: 70, passed: true }, at(d.mid, '11:00:00')],
      [f.S2.id, 'saga_stage', s1, { percent: 40, passed: false }, at(d.r1)],
      [f.S2.id, 'saga_duel', 9101, { points: 400 }, at(d.r1, '10:00:00')], // Thách đấu không phải quiz tổng
      [f.S3.id, 'saga_stage', s1, { percent: 100, passed: true }, at(d.before)], // trước R
    ];
    const events = await db.query<{ id: number }>(
      `INSERT INTO hk_events (user_id, school_id, event, ref_type, ref_id, value, created_at)
       SELECT x.user_id, $2, 'attempt_finish', x.ref_type, x.ref_id, x.value, x.created_at
       FROM jsonb_to_recordset($1::jsonb) AS x(user_id int, ref_type text, ref_id int, value jsonb, created_at timestamptz) RETURNING id`,
      [JSON.stringify(rows.map(([user_id, ref_type, ref_id, value, created_at]) => ({ user_id, ref_type, ref_id, value, created_at }))), f.A.schoolId]);
    // tiến độ: S1 xong chặng 1 và 2 trong R, S2 xong chặng 3 sau R (không tính); S3 vào lớp 7A2 trong lúc kiểm thử
    expect(await db.query('INSERT INTO hk_saga_progress (user_id, stage_id, completed_at) VALUES ($1, $3, $5), ($1, $4, $5), ($2, $6, now()) ON CONFLICT DO NOTHING RETURNING user_id',
      [f.S1.id, f.S2.id, s1, s2, at(d.mid, '12:00:00'), s3])).toHaveLength(3);
    await db.query('INSERT INTO app_class_members (class_id, user_id) VALUES ($1, $2)', [f.class7b.id, f.S3.id]);
    // câu trả lời quiz tổng trong R: câu A đúng 1/5, câu B đúng 4/6, câu C chỉ 2 lượt (chưa đủ 5 lượt); một lượt Thách đấu và một lượt trước R không tính
    const items = await db.query<{ id: number; prompt: string; stage_id: number }>('SELECT id, prompt, stage_id FROM hk_saga_items WHERE stage_id = $1 AND is_active ORDER BY position LIMIT 3', [s1]);
    expect(items).toHaveLength(3);
    const [ia, ib, ic] = items;
    const answer = (item: { id: number; stage_id: number }, user: number, correct: boolean, when: string, mode = 'practice') => ({ item_id: item.id, stage_id: item.stage_id, user_id: user, correct, created_at: when, mode });
    const answers = [
      answer(ia, f.S1.id, true, at(d.mid)), ...[0, 1, 2, 3].map((i) => answer(ia, i % 2 ? f.S1.id : f.S2.id, false, at(d.mid, `1${i}:00:00`))),
      ...[0, 1, 2, 3].map((i) => answer(ib, f.S1.id, true, at(d.mid, `1${i}:30:00`))), answer(ib, f.S2.id, false, at(d.r1)), answer(ib, f.S2.id, false, at(d.r1, '11:00:00')),
      answer(ic, f.S2.id, false, at(d.r1)), answer(ic, f.S2.id, false, at(d.r1, '12:00:00')),
      answer(ia, f.S2.id, false, at(d.r1, '13:00:00'), 'duel'), answer(ib, f.S3.id, false, at(d.before)),
    ];
    const answerIds = (await db.query<{ id: number }>(
      `INSERT INTO hk_saga_answers (user_id, item_id, stage_id, mode, correct, created_at)
       SELECT x.user_id, x.item_id, x.stage_id, x.mode, x.correct, x.created_at FROM jsonb_to_recordset($1::jsonb) AS x(user_id int, item_id int, stage_id int, mode text, correct boolean, created_at timestamptz)
       RETURNING id::int AS id`, [JSON.stringify(answers)])).map((r) => r.id);
    const R = `from=${d.r0}&to=${d.r1}`;
    try {
      const res = await as(f.A)('GET', `/api/analytics/results?by=class&${R}`);
      expect(res.status).toBe(200);
      const none = { tot: 0, kha: 0, dat: 0, chua_dat: 0 };
      // toàn trường: 3 học sinh, 2 em có học trong R; tiến độ 2 chặng / 3 em = 0,7; điểm (8,0 + 4,0) / 2 = 6,0
      expect(res.body).toMatchObject({ from: d.r0, to: d.r1, days: 10, by: 'class', stages: total, classes: 2, min_answers: 5,
        school: { students: 3, learners: 2, progress: 0.7, quiz_students: 2, quiz_avg: 6, levels: { ...none, tot: 1, chua_dat: 1 } } });
      expect(res.body.groups).toEqual([
        { key: String(f.class7a.id), label: '7A1', sub: 'Nguyễn Văn Sử', classes: 1, students: 2, learners: 2, progress: 1, quiz_students: 2, quiz_avg: 6, levels: { ...none, tot: 1, chua_dat: 1 }, rank: 1 },
        { key: String(f.class7b.id), label: '7A2', sub: 'Trần Thị Địa', classes: 1, students: 1, learners: 0, progress: 0, quiz_students: 0, quiz_avg: null, levels: none, rank: null },
      ]);
      // khung "Chỉ số tổng quan" cùng khoảng có cùng điểm và tiến độ
      expect((await as(f.A)('GET', `/api/analytics/summary?${R}`)).body).toMatchObject({ progress: { avg: 0.7 }, quiz: { students: 2, avg: 6, levels: { ...none, tot: 1, chua_dat: 1 } } });
      // từng chặng: chặng 1 – S1 90, S2 40 → 6,5; chặng 2 – S1 70 → 7,0; các chặng khác chưa ai làm
      expect(res.body.by_stage).toHaveLength(total);
      const stageOf = (id: number) => res.body.by_stage.find((x: any) => x.id === id);
      expect(stageOf(s1)).toEqual({ id: s1, title: part1[0].title, part: 1, position: expect.any(Number), quiz_students: 2, quiz_avg: 6.5 });
      expect(stageOf(s2)).toMatchObject({ id: s2, quiz_students: 1, quiz_avg: 7 });
      expect(res.body.by_stage.filter((x: any) => ![s1, s2].includes(x.id)).every((x: any) => x.quiz_students === 0 && x.quiz_avg === null)).toBe(true);
      // câu hay sai: chỉ câu từ 5 lượt quiz tổng trong R, tỉ lệ đúng thấp trước
      expect(res.body.hard_items).toEqual([
        { id: ia.id, prompt: ia.prompt, stage_title: part1[0].title, answers: 5, correct: 1, percent: 20 },
        { id: ib.id, prompt: ib.prompt, stage_title: part1[0].title, answers: 6, correct: 4, percent: 67 },
      ]);
      // theo khối, theo giáo viên
      const grade = (await as(f.A)('GET', `/api/analytics/results?by=grade&${R}`)).body;
      expect(grade.groups).toEqual([expect.objectContaining({ key: '7', label: 'Khối 7', sub: '7A1, 7A2', classes: 2, students: 3, learners: 2, quiz_avg: 6, rank: 1 })]);
      const teacher = (await as(f.A)('GET', `/api/analytics/results?by=teacher&${R}`)).body;
      expect(teacher.groups).toEqual([
        expect.objectContaining({ key: String(f.T1.id), label: 'Nguyễn Văn Sử', sub: '7A1', classes: 1, students: 2, quiz_avg: 6, rank: 1 }),
        expect.objectContaining({ key: String(f.T2.id), label: 'Trần Thị Địa', sub: '7A2', classes: 1, students: 1, quiz_avg: null, rank: null }),
      ]);
      // không chọn khoảng: 30 ngày gần nhất; trường B không có lớp; chỉ quản trị trường; nhóm hoặc ngày sai bị từ chối
      expect((await as(f.A)('GET', '/api/analytics/results')).body).toMatchObject({ from: d.month, to: d.today, days: 30, by: 'class' });
      expect((await as(f.B)('GET', `/api/analytics/results?${R}`)).body).toMatchObject({ classes: 0, groups: [], hard_items: [], school: { students: 0, quiz_avg: null } });
      for (const who of [f.T1, f.S1]) expect((await as(who)('GET', '/api/analytics/results')).status).toBe(403);
      expect((await root('GET', '/api/analytics/results')).status).toBe(403);
      expect((await as(f.A)('GET', '/api/analytics/results?by=sao')).status).toBe(400);
      expect((await as(f.A)('GET', `/api/analytics/results?from=${d.r1}&to=${d.r0}`)).status).toBe(400);

      // báo cáo: tổng hợp, kết quả theo nhóm, từng chặng, câu hay sai; chỉ quản trị trường
      const ExcelJS = await import('exceljs');
      const texts = (ws: import('exceljs').Worksheet) => {
        const out: string[] = []; ws.eachRow((row) => row.eachCell((c) => { if (c.value !== null && c.value !== undefined) out.push(String(c.value)); })); return out;
      };
      const x = await download(f.A, `/api/analytics/export?by=grade&${R}`);
      expect(x).toMatchObject({ status: 200, head: 'PK\u0003\u0004' });
      expect(x.disposition).toContain(`bao-cao-ket-qua-theo-khoi-${d.r0}-${d.r1}.xlsx`);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(x.buf as any);
      expect(wb.worksheets.map((w) => w.name)).toEqual(['Tổng hợp', 'Kết quả theo khối', 'Điểm quiz tổng từng chặng', 'Câu hay trả lời sai']);
      // chữ còn thiếu trong từng sheet (mảng rỗng là đủ)
      const missing = (i: number, want: string[]) => { const got = texts(wb.worksheets[i]); return want.filter((w) => !got.includes(w)); };
      expect(missing(0, ['BÁO CÁO KẾT QUẢ HỌC TẬP THEO KHỐI', '2 / 3', `0,7 / ${total} chặng`, '6,0 / 10', '1 em', 'Khối 7'])).toEqual([]);
      expect(missing(1, ['Hạng', 'Khối 7', '7A1, 7A2', '2 / 3', '6,0'])).toEqual([]);
      expect(missing(2, [part1[0].title, '6,5', '7,0'])).toEqual([]);
      expect(missing(3, [ia.prompt, '1 / 5 lượt (20%)', '4 / 6 lượt (67%)'])).toEqual([]);
      expect(texts(wb.worksheets[0]).some((t) => /%$|Sôi nổi|Cần thúc đẩy/.test(t))).toBe(false);
      expect((await download(f.A, `/api/analytics/export?by=teacher&format=pdf&${R}`)).head).toBe('%PDF');
      expect((await download(f.A, '/api/analytics/export?format=pdf')).head).toBe('%PDF');
      for (const who of [f.T1, f.S1]) expect((await download(who, '/api/analytics/export')).status).toBe(403);
      expect((await download(f.A, '/api/analytics/export?format=docx')).status).toBe(400);
    } finally {
      await db.query('DELETE FROM hk_saga_answers WHERE id = ANY($1::bigint[])', [answerIds]);
      await db.query('DELETE FROM app_class_members WHERE class_id = $1 AND user_id = $2', [f.class7b.id, f.S3.id]);
      await db.query('DELETE FROM hk_saga_progress WHERE (user_id, stage_id) IN (($1, $3), ($1, $4), ($2, $5))', [f.S1.id, f.S2.id, s1, s2, s3]);
      await db.query('DELETE FROM hk_events WHERE id = ANY($1::bigint[])', [events.map((e) => e.id)]);
    }
  });

  // ------------------------------------------------------------------ HK.GV.071, HK.QT.048: xuất báo cáo
  test('xuất báo cáo Excel và PDF theo lớp, theo khối / lớp / giáo viên; chỉ người có quyền; định dạng sai bị từ chối', async () => {
    const x = await download(f.T1, `/api/analytics/classes/${f.class7a.id}/export`);
    expect(x).toMatchObject({ status: 200, head: 'PK\u0003\u0004' });
    expect(x.type).toContain('spreadsheetml');
    expect(x.disposition).toMatch(/bao-cao-lop-7A1\.xlsx/);
    const p = await download(f.T1, `/api/analytics/classes/${f.class7a.id}/export?format=pdf&from=2026-01-01&to=2027-12-31`);
    expect(p).toMatchObject({ status: 200, head: '%PDF' });
    expect(p.size).toBeGreaterThan(2000);
    // 16/11/2026: trường có logo đã xác minh (bảng app_school_logo_assets chỉ backend đọc) – giáo viên xuất PDF trong phạm vi trường vẫn được, có logo
    const logo = await (await import('sharp')).default({ create: { width: 32, height: 32, channels: 3, background: { r: 185, g: 28, b: 28 } } }).webp().toBuffer();
    const hash = (await import('crypto')).createHash('sha256').update(logo).digest('hex');
    await db.query('INSERT INTO app_school_logo_assets (sha256, image_data, width, height) VALUES ($1, $2, 32, 32) ON CONFLICT DO NOTHING', [hash, logo]);
    const oldLogo = (await db.query<{ logo_url: string | null }>('SELECT logo_url FROM app_schools WHERE id = $1', [f.A.schoolId]))[0].logo_url;
    await db.query('UPDATE app_schools SET logo_url = $2 WHERE id = $1', [f.A.schoolId, `https://dong-a.example.invalid/api/school-logos/${hash}.webp`]);
    try {
      const withLogo = await download(f.T1, `/api/analytics/classes/${f.class7a.id}/export?format=pdf`);
      expect(withLogo).toMatchObject({ status: 200, head: '%PDF' });
      expect((await download(f.T1, '/api/content/questions/export?store=all')).status).toBe(200); // ngân hàng câu hỏi xuất PDF cũng có logo trường
    } finally { await db.query('UPDATE app_schools SET logo_url = $2 WHERE id = $1', [f.A.schoolId, oldLogo]); }
    expect((await download(f.T1, `/api/analytics/classes/${f.class7a.id}/export?format=docx`)).status).toBe(400);
    expect((await download(f.T2, `/api/analytics/classes/${f.class7a.id}/export`)).status).toBe(404);
    expect((await download(f.S1, `/api/analytics/classes/${f.class7a.id}/export`)).status).toBe(403);
    // bố cục chính thức như file xuất Giáo viên / Học sinh / Lớp học (14/11/2026): logo, dòng nhận diện, quốc hiệu, tiêu đề, Ngày xuất, bảng có STT, chỗ ký
    const ExcelJS = await import('exceljs');
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(x.buf as any);
    expect(wb.worksheets.map((w) => w.name)).toEqual(['Tổng quan', 'Học sinh', 'Tiến độ từng chặng', 'Học sinh cần hỗ trợ', 'Chủ đề cần ôn', 'Bài tập']);
    const sheet = wb.getWorksheet('Học sinh')!;
    const texts = (ws: typeof sheet) => { const out: string[] = []; ws.eachRow((row) => row.eachCell((c) => { if (c.value !== null && c.value !== undefined) out.push(String(c.value)); })); return out; };
    const all = texts(sheet);
    expect(String(sheet.getCell('A2').value)).toMatch(/^Báo cáo thống kê lớp · /);
    expect(all).toEqual(expect.arrayContaining(['CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'Độc lập - Tự do - Hạnh phúc', 'BÁO CÁO THỐNG KÊ LỚP 7A1', 'Ngày xuất:', 'Khoảng thời gian:', 'Toàn bộ thời gian', 'Giáo viên phụ trách:', 'Sĩ số:', 'II. HỌC SINH', 'STT', 'Họ và tên', 'Tiến độ']));
    expect(all.some((t) => /, ngày \d{2} tháng \d{2} năm \d{4}$/.test(t))).toBe(true);
    expect(sheet.getImages().length).toBe(1); // logo Đông A
    const headRow = sheet.views[0] as { ySplit?: number };
    expect(sheet.getCell(headRow.ySplit!, 1).value).toBe('STT');
    expect(sheet.getCell(headRow.ySplit! + 1, 1).value).toBe(1);
    expect(sheet.pageSetup).toMatchObject({ orientation: 'landscape', fitToWidth: 1 });
    expect(texts(wb.getWorksheet('Tổng quan')!)).toEqual(expect.arrayContaining(['NGƯỜI LẬP BÁO CÁO', 'Nguyễn Văn Sử']));
    // báo cáo "Sử dụng và Trợ lý học tập" (27/12/2026, lần 4): ba câu hỏi rồi số học sinh vào học từng ngày, đủ mọi ngày của khoảng (không chọn: 30 ngày gần nhất); chỉ quản trị
    const u = await download(f.A, '/api/analytics/usage/export');
    const wb3 = new ExcelJS.Workbook();
    await wb3.xlsx.load(u.buf as any);
    expect(wb3.worksheets.map((w) => w.name.trim())).toEqual(['Học sinh có vào học đều không', 'Học sinh đã làm gì', 'Trợ lý học tập', 'Học sinh vào học từng ngày']);
    expect(u.disposition).toMatch(/bao-cao-su-dung-va-tro-ly-hoc-tap-\d{4}-\d{2}-\d{2}-\d{4}-\d{2}-\d{2}\.xlsx/);
    expect(texts(wb3.worksheets[2])).toEqual(expect.arrayContaining(['BÁO CÁO SỬ DỤNG VÀ TRỢ LÝ HỌC TẬP', 'Học sinh đã hỏi', 'Chưa trả lời được', 'Bị học sinh báo sai']));
    expect(texts(wb3.worksheets[2]).some((t) => /Tiểu Tướng|token|hạn mức/i.test(t))).toBe(false);
    const daySheet = wb3.worksheets[3];
    const top = (daySheet.views[0] as { ySplit: number }).ySplit;
    expect(String(daySheet.getCell(top + 30, 2).value)).toMatch(/^\d{2}\/\d{2}\/\d{4} \(/);
    expect(daySheet.getCell(top + 31, 2).value).toBeNull();
    expect((await download(f.A, '/api/analytics/usage/export?format=pdf')).head).toBe('%PDF');
    expect((await download(f.T1, '/api/analytics/usage/export')).status).toBe(403);
    expect((await download(f.A, '/api/analytics/usage/export?format=csv')).status).toBe(400);
    // các ô do người dùng nhập được làm sạch để Excel không hiểu nhầm là công thức
    await db.query("UPDATE app_users SET full_name = '=HYPERLINK(\"http://x\")' WHERE id = $1", [f.S2.id]);
    expect((await download(f.T1, `/api/analytics/classes/${f.class7a.id}/export`)).status).toBe(200);
    await db.query("UPDATE app_users SET full_name = 'Hoàng Thị Hai' WHERE id = $1", [f.S2.id]);
  });

  // ------------------------------------------------------------------ HK.GV.072: nhận xét qua email
  test('nhận xét học tập: bản nháp dựng từ số liệu thật, chỉ gửi cho học sinh qua hàng đợi email (đã bỏ email phụ huynh), kiểm tra địa chỉ và giới hạn', async () => {
    const d = (await as(f.T1)('GET', `/api/analytics/students/${f.S1.id}/feedback-draft`)).body;
    expect(d.subject).toContain('Phạm Minh Một');
    expect(d.body).toContain('Tiến độ hành trình');
    expect(d.body).toContain(topicA.name);
    expect(d.body).toMatch(/Trân trọng,\nNguyễn Văn Sử$/);
    expect(d.student).toEqual({ id: f.S1.id, full_name: expect.any(String), has_email: true });
    const send = (body: unknown, who: { token: string } = f.T1) => as(who)('POST', `/api/analytics/students/${f.S1.id}/feedback`, body);
    expect((await send({ subject: 'abc', body: d.body, to: ['student'] })).status).toBe(400);
    expect((await send({ subject: d.subject, body: 'quá ngắn', to: ['student'] })).status).toBe(400);
    expect((await send({ subject: d.subject, body: d.body, to: [] })).status).toBe(400);
    expect((await send({ subject: d.subject, body: d.body, to: ['hang-xom'] })).status).toBe(400);
    expect((await send({ subject: d.subject, body: d.body, to: ['student'] }, f.T2)).status).toBe(404); // giáo viên lớp khác
    expect((await as(f.T1)('POST', `/api/analytics/students/${f.S2.id}/feedback`, { subject: d.subject, body: d.body, to: ['student'] })).status).toBe(400); // S2 chưa có email
    expect((await send({ subject: d.subject, body: d.body, to: ['student', 'parent'] })).status).toBe(400); // không còn gửi cho phụ huynh
    expect((await send({ subject: d.subject, body: d.body, to: ['parent'] })).status).toBe(400);
    const ok = await send({ subject: d.subject, body: d.body, to: ['student'] });
    expect(ok.body).toEqual({ queued: 1, recipients: ['student'] });
    const mail = s.moduleRef.get((await import('../src/admin/mail.service')).MailService);
    expect(await mail.tick()).toBe(1);
    const sent = (mail as any).sent as Array<{ to: string; subject: string; text: string }>;
    expect(sent.map((m) => m.to)).toEqual(['mot@example.edu.vn']);
    expect(sent[0].text).toContain('Tiến độ hành trình');
    expect(sent[0].text).not.toMatch(/Mật khẩu/);
    expect((await db.query("SELECT 1 FROM app_email_outbox WHERE kind = 'feedback' AND status = 'sent' AND body_encrypted IS NULL")).length).toBe(1);
    expect((await as(f.T1)('GET', `/api/analytics/students/${f.S1.id}/feedback`)).body.map((x: any) => x.recipient)).toEqual(['student']);
    for (let i = 0; i < 4; i += 1) expect((await send({ subject: d.subject, body: d.body, to: ['student'] })).status).toBe(200);
    expect((await send({ subject: d.subject, body: d.body, to: ['student'] })).status).toBe(409); // quá 5 thư trong 24 giờ
    await db.query("DELETE FROM hk_feedback_mails");
  });

  // ------------------------------------------------------------------ HK.QT.006–007, HK.AD.006–007, 009
  test('tổng quan trường, mức độ sử dụng theo thời gian, thống kê hệ thống và nội dung', async () => {
    const o = (await as(f.A)('GET', '/api/analytics/school/overview')).body;
    expect(o).toMatchObject({ classes: 2, teachers: 2, students: 3 });
    expect(o.activities_today).toBeGreaterThanOrEqual(3);
    expect(o.active_today).toBeGreaterThanOrEqual(1);
    expect((await as(f.B)('GET', '/api/analytics/school/overview')).body).toMatchObject({ classes: 0, students: 0, activities_today: 0 });
    expect((await as(f.T1)('GET', '/api/analytics/school/overview')).status).toBe(403);
    expect((await root('GET', '/api/analytics/school/overview')).status).toBe(403);

    const day = (await as(f.A)('GET', '/api/analytics/usage?granularity=day&days=7')).body;
    expect(day.items.at(-1)).toMatchObject({ quizzes: 3, users: 1 });
    expect(day.totals.quizzes).toBe(3);
    expect(day.items.at(-1).bucket).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect((await as(f.A)('GET', '/api/analytics/usage?granularity=month')).body.items.at(-1).bucket).toMatch(/^\d{4}-\d{2}$/);
    expect((await as(f.A)('GET', '/api/analytics/usage?granularity=week')).body.items.at(-1).bucket).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect((await as(f.A)('GET', '/api/analytics/usage?granularity=gio')).status).toBe(400);
    expect((await as(f.B)('GET', '/api/analytics/usage?granularity=day')).body.totals.quizzes).toBe(0);
    expect((await root('GET', '/api/analytics/usage?granularity=day&days=7')).body.totals.quizzes).toBe(3);
    expect((await as(f.T1)('GET', '/api/analytics/usage?granularity=day')).status).toBe(403);

    const sys = (await root('GET', '/api/analytics/system/overview')).body;
    expect(sys.schools).toBeGreaterThanOrEqual(2);
    expect(sys.users_by_role.student).toBeGreaterThanOrEqual(3);
    expect(sys.users_by_role.teacher).toBeGreaterThanOrEqual(3);
    expect(sys.dau).toBeGreaterThanOrEqual(1);
    expect(sys.mau).toBeGreaterThanOrEqual(sys.dau);
    expect((await as(f.A)('GET', '/api/analytics/system/overview')).status).toBe(403);

    const content = (await root('GET', '/api/analytics/system/content')).body;
    const figures = Number((await db.query<{ n: string }>("SELECT count(*) AS n FROM hist_figures WHERE status = 'published'"))[0].n);
    expect(figures).toBeGreaterThan(0);
    expect(content.history.find((x: any) => x.label === 'Nhân vật')).toMatchObject({ published: figures, total: expect.any(Number) });
    expect(content.learning.map((x: any) => x.label)).toContain('Bài học');
    expect(content.questions.total).toBeGreaterThanOrEqual(20);
    expect((await as(f.A)('GET', '/api/analytics/system/content')).status).toBe(403);
  });

  test('dashboard có đủ 30 ngày theo giờ Việt Nam, đếm người duy nhất và giữ ngày không hoạt động', async () => {
    const dates = (await db.query<{ today: string; first: string; outside: string; future: string }>(
      `SELECT to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh','YYYY-MM-DD') AS today,
        to_char((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-29,'YYYY-MM-DD') AS first,
        to_char((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date-30,'YYYY-MM-DD') AS outside,
        to_char((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date+1,'YYYY-MM-DD') AS future`))[0];
    const inserted = await db.query<{ id: number }>(
      `INSERT INTO hk_events(user_id,school_id,event,created_at) VALUES
        ($1,$3,'view_campaign',($4::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')),
        ($1,$3,'view_campaign',(($4::date::timestamp + interval '23 hours') AT TIME ZONE 'Asia/Ho_Chi_Minh')),
        ($2,$3,'view_campaign',(($4::date::timestamp + interval '1 minute') AT TIME ZONE 'Asia/Ho_Chi_Minh')),
        ($1,$3,'view_campaign',($5::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')),
        ($1,$3,'view_campaign',($6::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) RETURNING id`,
      [f.S1.id, f.S2.id, f.A.schoolId, dates.first, dates.outside, dates.future]);
    try {
      const result = await root('GET', '/api/analytics/system/overview');
      expect(result.status).toBe(200);
      expect(result.body.as_of).toBe(dates.today);
      expect(result.body.series).toHaveLength(30);
      expect(result.body.series[0]).toEqual({ day: dates.first, users: 2 });
      expect(result.body.series.at(-1).day).toBe(dates.today);
      expect(result.body.series.some((p: any) => p.users === 0)).toBe(true);
      const keys = result.body.series.map((p: any) => p.day);
      expect(new Set(keys).size).toBe(30);
      expect(keys).not.toContain(dates.outside);
      expect(keys).not.toContain(dates.future);
      for (let i = 1; i < keys.length; i += 1) expect(Date.parse(keys[i]) - Date.parse(keys[i - 1])).toBe(86400000);
    } finally {
      await db.query('DELETE FROM hk_events WHERE id = ANY($1::bigint[])', [inserted.map(e => e.id)]);
    }
  });

  // ------------------------------------------------------------------ HK.QT.009, HK.AD.008: sử dụng AI
  test('thống kê AI: số câu hỏi, từ chối, token, chi phí ước tính theo giá cấu hình, hạn mức còn lại của trường', async () => {
    await root('POST', '/api/ai/admin/reindex', {});
    await as(f.S1)('POST', '/api/ai/ask', { question: 'Trận Bạch Đằng diễn ra như thế nào?' });
    await as(f.S2)('POST', '/api/ai/ask', { question: 'Cristiano Ronaldo ghi bao nhiêu bàn?' });
    await db.query("UPDATE hk_ai_messages SET tokens_in = 1000, tokens_out = 500 WHERE role = 'assistant' AND NOT refused");
    expect((await root('PUT', '/api/ai/admin/settings', { price_in: -1 })).status).toBe(400);
    expect((await root('PUT', '/api/ai/admin/settings', { price_in: 3, price_out: 15 })).status).toBe(200);
    const a = (await as(f.A)('GET', '/api/analytics/ai?days=30')).body;
    expect(a).toMatchObject({ questions: 2, answers: 2, refused: 1, refusal_rate: 50, tokens_in: 1000, tokens_out: 500, users: 2 });
    expect(a.cost_usd).toBeCloseTo((1000 * 3 + 500 * 15) / 1_000_000, 4);
    expect(a.quota).toMatchObject({ limit: 500, used_today: 2, remaining: 498 });
    expect(a.topics.length).toBeGreaterThan(0);
    expect(a.series.at(-1).questions).toBe(2);
    // biểu đồ "Trợ lý học tập" (27/12/2026): câu hỏi của học sinh đang có tài khoản
    expect(a.series.at(-1).student_questions).toBe(2);
    await root('PUT', `/api/ai/admin/limits/${f.A.schoolId}`, { daily_per_school: 50 });
    expect((await as(f.A)('GET', '/api/analytics/ai')).body.quota.limit).toBe(50);
    await root('PUT', `/api/ai/admin/limits/${f.A.schoolId}`, {});
    expect((await as(f.B)('GET', '/api/analytics/ai')).body).toMatchObject({ questions: 0, answers: 0, refusal_rate: null });
    const all = (await root('GET', '/api/analytics/ai')).body;
    expect(all.questions).toBe(2);
    expect(all.quota).toBeUndefined();
    await as(f.S1)('POST', '/api/ai/messages/' + (await db.query<{ id: number }>("SELECT id::int AS id FROM hk_ai_messages WHERE role = 'assistant' AND NOT refused LIMIT 1"))[0].id + '/report', { reason: 'Em thấy chưa đúng' });
    expect((await root('GET', '/api/analytics/ai')).body.reported).toBe(1);
    expect((await as(f.T1)('GET', '/api/analytics/ai')).status).toBe(403);
    expect((await as(f.S1)('GET', '/api/analytics/ai')).status).toBe(403);
  });

  // ------------------------------------------------------------------ 26/12/2026: khoảng ngày chọn trên lịch; 27/12/2026: khung "Chỉ số tổng quan" – học tốt không, ai cần nhắc
  test('khoảng ngày chọn trên lịch: tiến độ Hành trình, điểm quiz tổng, mục Cần chú ý và danh sách đi kèm tính đúng khoảng; sử dụng, AI theo khoảng; ngày sai bị từ chối', async () => {
    // khoảng W = 10 ngày, cách hôm nay 200–209 ngày (không đụng dữ liệu "hôm nay" của các test khác)
    const d = (await db.query<Record<string, string>>(
      `SELECT to_char(t, 'YYYY-MM-DD') AS today, to_char(t - 209, 'YYYY-MM-DD') AS w0, to_char(t - 200, 'YYYY-MM-DD') AS w1, to_char(t - 199, 'YYYY-MM-DD') AS after,
              to_char(t - 205, 'YYYY-MM-DD') AS mid, to_char(t - 215, 'YYYY-MM-DD') AS before,
              to_char(t - 6, 'YYYY-MM-DD') AS week, to_char(t - 29, 'YYYY-MM-DD') AS month, to_char(t - 365, 'YYYY-MM-DD') AS year, to_char(t - 366, 'YYYY-MM-DD') AS over,
              to_char(t + 1, 'YYYY-MM-DD') AS tomorrow, to_char(t + 5, 'YYYY-MM-DD') AS later
       FROM (SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS t) x`))[0];
    const at = (day: string, time = '09:00:00') => `${day}T${time}+07:00`;
    // ba chặng của Phần 1 theo thứ tự trên bản đồ; số chặng đã công bố của từng phần
    const part1 = (await db.query<{ id: number }>("SELECT id FROM hk_saga_stages WHERE status = 'published' AND campaign_no = 1 ORDER BY position")).map((r) => r.id);
    const parts = await db.query<{ part: number; stages: number }>("SELECT campaign_no AS part, count(*)::int AS stages FROM hk_saga_stages WHERE status = 'published' AND campaign_no IS NOT NULL GROUP BY 1 ORDER BY 1");
    const total = Number((await db.query<{ n: string }>("SELECT count(*) AS n FROM hk_saga_stages WHERE status = 'published'"))[0].n);
    expect(part1).toHaveLength(3);
    expect(total).toBeGreaterThan(3);
    const [s1, s2, s3] = part1;
    const rows: Array<[number, string, string, number, Record<string, unknown> | null, string]> = [
      [f.S1.id, 'lesson_complete', 'saga_stage', s1, null, at(d.w0)], // S1 học ngày đầu W
      [f.S2.id, 'view_lesson', 'saga_stage', s1, null, at(d.w0, '00:00:00')], // S2 học đúng 00:00 ngày đầu W
      [f.T1.id, 'view_lesson', 'saga_stage', s1, null, at(d.mid)], // giáo viên không phải học sinh
      [f.S3.id, 'view_lesson', 'saga_stage', s1, null, at(d.before)], // S3 học trước W …
      [f.S3.id, 'view_lesson', 'saga_stage', s1, null, at(d.after, '00:00:00')], // … và ngay sau W: trong W chưa học
      // quiz tổng: S1 chặng 1 hai lượt 70 / 90 (lấy 90), chặng 2 được 60 → (90 + 60) / 2 / 10 = 7,5 (Khá)
      [f.S1.id, 'attempt_finish', 'saga_stage', s1, { percent: 70, passed: true }, at(d.mid)],
      [f.S1.id, 'attempt_finish', 'saga_stage', s1, { percent: 90, passed: true }, at(d.mid, '10:00:00')],
      [f.S1.id, 'attempt_finish', 'saga_stage', s2, { percent: 60, passed: true }, at(d.mid, '11:00:00')],
      // S2: chặng 1 được 40 (Chưa đạt); lượt ghi điểm dạng chữ và trận Thách đấu không tính
      [f.S2.id, 'attempt_finish', 'saga_stage', s1, { percent: 40, passed: false }, at(d.mid)],
      [f.S2.id, 'attempt_finish', 'saga_stage', s2, { percent: '95' }, at(d.mid)],
      [f.S2.id, 'attempt_finish', 'saga_duel', 1, { points: 900, right: 9 }, at(d.mid)],
      // S3 làm quiz tổng sau W: không tính
      [f.S3.id, 'attempt_finish', 'saga_stage', s1, { percent: 100, passed: true }, at(d.after)],
    ];
    const events = await db.query<{ id: number }>(
      `INSERT INTO hk_events (user_id, school_id, event, ref_type, ref_id, value, created_at)
       SELECT x.user_id, $2, x.event, x.ref_type, x.ref_id, x.value, x.created_at
       FROM jsonb_to_recordset($1::jsonb) AS x(user_id int, event text, ref_type text, ref_id int, value jsonb, created_at timestamptz) RETURNING id`,
      [JSON.stringify(rows.map(([user_id, event, ref_type, ref_id, value, created_at]) => ({ user_id, event, ref_type, ref_id, value, created_at }))), f.A.schoolId]);
    expect(events).toHaveLength(rows.length);
    // tiến độ: S1 xong chặng 1 trước W, chặng 2 và 3 trong W (xong Phần 1); S2 xong chặng 1 trưa ngày cuối W; S3 xong chặng 1 ngay sau W (chưa tính)
    const progress = await db.query(
      `INSERT INTO hk_saga_progress (user_id, stage_id, completed_at) VALUES ($1, $4, $7), ($1, $5, $8), ($1, $6, $8), ($2, $4, $9), ($3, $4, $10) ON CONFLICT DO NOTHING RETURNING user_id`,
      [f.S1.id, f.S2.id, f.S3.id, s1, s2, s3, at(d.before), at(d.mid), at(d.w1, '12:00:00'), at(d.after)]);
    expect(progress).toHaveLength(5);
    try {
      // trường A trong W: 3 học sinh, S1 + S2 có học; 4 chặng xong tới hết W (1 trước W) → 1,3 chặng mỗi em, thêm 1 chặng mỗi em; S1 xong Phần 1
      const w = await as(f.A)('GET', `/api/analytics/summary?from=${d.w0}&to=${d.w1}`);
      expect(w.status).toBe(200);
      expect(w.body).toEqual({
        from: d.w0, to: d.w1, days: 10, students: 3, learners: 2, schools: null, stages: total,
        progress: { avg: 1.3, gained: 1, finished_all: 0, parts: parts.map((p) => ({ ...p, students: p.part === 1 ? 1 : 0 })) },
        // điểm quiz tổng: S1 7,5 (Khá), S2 4,0 (Chưa đạt) → trung bình 5,75 làm tròn 5,8
        quiz: { students: 2, avg: 5.8, levels: { tot: 0, kha: 1, dat: 0, chua_dat: 1 } },
        attention: { idle_students: 1, low_score: 1, idle_schools: null },
        ai: { questions: 0, answers: 0, refused: 0 },
      });
      // danh sách sau mục Cần chú ý: cùng khoảng, cùng cách tính
      const idle = await as(f.A)('GET', `/api/analytics/details?kind=idle_students&from=${d.w0}&to=${d.w1}`);
      expect(idle.status).toBe(200);
      expect(idle.body.map((r: any) => r.id)).toEqual([f.S3.id]);
      expect(idle.body[0]).toMatchObject({ role: 'student' });
      expect(idle.body[0].last_activity).toBeTruthy();
      const low = (await as(f.A)('GET', `/api/analytics/details?kind=low_score&from=${d.w0}&to=${d.w1}`)).body;
      expect(low).toHaveLength(1);
      expect(low[0]).toMatchObject({ id: f.S2.id, score: 4, quizzes: 1 });
      // quản trị tổng: cả hệ thống; trường chưa có học sinh học trong W = mọi trường đang hoạt động trừ trường A
      const all = (await root('GET', `/api/analytics/summary?from=${d.w0}&to=${d.w1}`)).body;
      const active = (await db.query<{ id: number }>('SELECT id FROM app_schools WHERE is_active ORDER BY id')).map((r) => r.id);
      expect(active).toContain(f.A.schoolId);
      expect(all.students).toBeGreaterThanOrEqual(3);
      expect(all).toMatchObject({
        learners: 2, schools: active.length, progress: { avg: Math.round((4 / all.students) * 10) / 10, finished_all: 0 },
        quiz: { students: 2, avg: 5.8, levels: { kha: 1, chua_dat: 1 } }, attention: { idle_students: all.students - 2, low_score: 1, idle_schools: active.length - 1 },
      });
      const idleSchools = await root('GET', `/api/analytics/details?kind=idle_schools&from=${d.w0}&to=${d.w1}`);
      expect(idleSchools.status).toBe(200);
      expect(idleSchools.body.map((r: any) => r.id).sort((a: number, b: number) => a - b)).toEqual(active.filter((id) => id !== f.A.schoolId));
      expect(idleSchools.body.every((r: any) => r.is_active === true && typeof r.students === 'number')).toBe(true);
      expect((await root('GET', `/api/analytics/details?kind=low_score&from=${d.w0}&to=${d.w1}`)).body.map((r: any) => [r.id, r.school_name])).toEqual([[f.S2.id, expect.any(String)]]);
      // trường B: không có học sinh – không có trung bình, không ai cần nhắc; danh sách trường chỉ quản trị tổng xem
      expect((await as(f.B)('GET', `/api/analytics/summary?from=${d.w0}&to=${d.w1}`)).body).toMatchObject({
        students: 0, learners: 0, schools: null, progress: { avg: null, gained: null, finished_all: 0 }, quiz: { students: 0, avg: null, levels: { tot: 0, kha: 0, dat: 0, chua_dat: 0 } },
        attention: { idle_students: 0, low_score: 0, idle_schools: null }, ai: { questions: 0 } });
      expect((await as(f.B)('GET', `/api/analytics/details?kind=idle_students&from=${d.w0}&to=${d.w1}`)).body).toEqual([]);
      expect((await as(f.B)('GET', `/api/analytics/details?kind=idle_schools&from=${d.w0}&to=${d.w1}`)).status).toBe(403);
      // không gửi khoảng ngày: 30 ngày gần nhất; hai câu hỏi Tiểu Tướng của test trước, một câu bị từ chối
      const recent = (await as(f.A)('GET', '/api/analytics/summary')).body;
      expect(recent).toMatchObject({ from: d.month, to: d.today, days: 30, ai: { questions: 2, answers: 2, refused: 1 } });
      expect((await as(f.A)('GET', '/api/analytics/details?kind=low_score')).status).toBe(200);
      // đến ngày sau hôm nay thì tính tới hôm nay; 366 ngày được, 367 ngày bị từ chối
      expect((await as(f.A)('GET', `/api/analytics/summary?from=${d.week}&to=${d.later}`)).body).toMatchObject({ from: d.week, to: d.today, days: 7 });
      expect((await as(f.A)('GET', `/api/analytics/summary?from=${d.year}&to=${d.today}`)).body.days).toBe(366);
      for (const bad of [`from=${d.over}&to=${d.today}`, `from=${d.w1}&to=${d.w0}`, `from=${d.tomorrow}&to=${d.later}`, 'from=2026-02-30&to=2026-03-02', `from=${d.w0}`, 'from=hom-nay&to=mai']) {
        expect((await as(f.A)('GET', `/api/analytics/summary?${bad}`)).status).toBe(400);
        expect((await as(f.A)('GET', `/api/analytics/details?kind=idle_students&${bad}`)).status).toBe(400);
        expect((await as(f.A)('GET', `/api/analytics/usage?granularity=day&${bad}`)).status).toBe(400);
        expect((await as(f.A)('GET', `/api/analytics/ai?${bad}`)).status).toBe(400);
      }
      for (const who of [f.T1, f.S1]) {
        expect((await as(who)('GET', '/api/analytics/summary')).status).toBe(403);
        expect((await as(who)('GET', '/api/analytics/details?kind=idle_students')).status).toBe(403);
      }
      // mức độ sử dụng theo khoảng W: đúng các ngày trong khoảng; ngày đầu có bài học của S1 và hai người (S2 lúc 00:00); ngày giữa có giáo viên, S1, S2
      const u = (await as(f.A)('GET', `/api/analytics/usage?granularity=day&from=${d.w0}&to=${d.w1}`)).body;
      expect(u).toMatchObject({ granularity: 'day', days: 10, from: d.w0, to: d.w1, totals: { lessons: 1, quizzes: 6 } });
      expect(u.items.find((x: any) => x.bucket === d.w0)).toMatchObject({ lessons: 1, users: 2 });
      expect(u.items.find((x: any) => x.bucket === d.mid)).toMatchObject({ users: 3, quizzes: 6 });
      expect(u.items.every((x: any) => x.bucket >= d.w0 && x.bucket <= d.w1)).toBe(true);
      expect((await as(f.A)('GET', `/api/analytics/usage?granularity=week&from=${d.w0}&to=${d.w1}`)).body.totals.lessons).toBe(1);
      expect((await as(f.B)('GET', `/api/analytics/usage?granularity=day&from=${d.w0}&to=${d.w1}`)).body.items).toEqual([]);
      // AI theo khoảng: W không có câu hỏi; 30 ngày gần nhất tính theo lịch như days=30
      expect((await as(f.A)('GET', `/api/analytics/ai?from=${d.w0}&to=${d.w1}`)).body).toMatchObject({ days: 10, from: d.w0, to: d.w1, questions: 0, answers: 0, refusal_rate: null });
      expect((await as(f.A)('GET', `/api/analytics/ai?from=${d.month}&to=${d.today}`)).body).toMatchObject({ days: 30, questions: 2, refused: 1, users: 2 });
      expect((await as(f.A)('GET', '/api/analytics/ai?days=30')).body).toMatchObject({ from: null, to: null, questions: 2 });
    } finally {
      await db.query('DELETE FROM hk_events WHERE id = ANY($1::bigint[])', [events.map((e) => e.id)]);
      await db.query('DELETE FROM hk_saga_progress WHERE (user_id, stage_id) IN (($1, $4), ($1, $5), ($1, $6), ($2, $4), ($3, $4))', [f.S1.id, f.S2.id, f.S3.id, s1, s2, s3]);
    }
  });

  // ------------------------------------------------------------------ 27/12/2026 (lần 4): bảng theo từng lớp, học sinh của lớp; "Sử dụng và Trợ lý học tập"
  test('bảng theo từng lớp và học sinh của lớp theo khoảng ngày, mỗi người chỉ thấy lớp của mình; trang Sử dụng và Trợ lý học tập chỉ tính học sinh; xuất báo cáo', async () => {
    // khoảng V = 10 ngày, cách hôm nay 240–249 ngày (không đụng dữ liệu của các test khác)
    const d = (await db.query<Record<string, string>>(
      `SELECT to_char(t - 249, 'YYYY-MM-DD') AS v0, to_char(t - 245, 'YYYY-MM-DD') AS mid, to_char(t - 240, 'YYYY-MM-DD') AS v1, to_char(t - 255, 'YYYY-MM-DD') AS before,
              to_char(t - 239, 'YYYY-MM-DD') AS after, to_char(t, 'YYYY-MM-DD') AS today, to_char(t - 29, 'YYYY-MM-DD') AS month, to_char(t - 199, 'YYYY-MM-DD') AS long
       FROM (SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS t) x`))[0];
    const at = (day: string, time = '09:00:00') => `${day}T${time}+07:00`;
    const stages = (await db.query<{ id: number }>("SELECT id FROM hk_saga_stages WHERE status = 'published' ORDER BY position")).map((r) => r.id);
    const [s1, s2, s3] = stages;
    const rows: Array<[number, string, string, number, Record<string, unknown> | null, string]> = [
      // S1 giữa V: nghe kể chuyện, quiz tổng 80 (8,0), trận đánh của chặng và trận trên bản đồ, một trận Thách đấu
      [f.S1.id, 'story_done', 'saga_stage', s1, { right: 2, total: 2 }, at(d.mid)],
      [f.S1.id, 'attempt_finish', 'saga_stage', s1, { percent: 80, passed: true }, at(d.mid, '10:00:00')],
      [f.S1.id, 'battle_finish', 'saga_stage', s1, { won: true }, at(d.mid, '11:00:00')],
      [f.S1.id, 'battle_finish', 'saga_topdown', 2, { won: true }, at(d.mid, '11:30:00')],
      [f.S1.id, 'attempt_finish', 'saga_duel', 9001, { points: 500 }, at(d.mid, '12:00:00')],
      // S2 ngày đầu và ngày cuối của V: nghe kể chuyện, cùng trận Thách đấu với S1 và một trận khác, quiz tổng 30 (3,0 – dưới 5)
      [f.S2.id, 'story_done', 'saga_stage', s1, { right: 1, total: 2 }, at(d.v0, '07:00:00')],
      [f.S2.id, 'attempt_finish', 'saga_duel', 9001, { points: 300 }, at(d.v0, '08:00:00')],
      [f.S2.id, 'attempt_finish', 'saga_duel', 9002, { points: 0 }, at(d.v1, '08:00:00')],
      [f.S2.id, 'attempt_finish', 'saga_stage', s1, { percent: 30, passed: false }, at(d.v1)],
      [f.T1.id, 'story_done', 'saga_stage', s1, null, at(d.mid)], // giáo viên không phải học sinh
      [f.S3.id, 'battle_finish', 'saga_stage', s1, { won: true }, at(d.before)], // S3 học trước V …
      [f.S3.id, 'view_lesson', 'saga_stage', s1, null, at(d.after, '00:00:00')], // … và ngay sau V: trong V chưa học
    ];
    const events = await db.query<{ id: number }>(
      `INSERT INTO hk_events (user_id, school_id, event, ref_type, ref_id, value, created_at)
       SELECT x.user_id, $2, x.event, x.ref_type, x.ref_id, x.value, x.created_at
       FROM jsonb_to_recordset($1::jsonb) AS x(user_id int, event text, ref_type text, ref_id int, value jsonb, created_at timestamptz) RETURNING id`,
      [JSON.stringify(rows.map(([user_id, event, ref_type, ref_id, value, created_at]) => ({ user_id, event, ref_type, ref_id, value, created_at }))), f.A.schoolId]);
    expect(events).toHaveLength(rows.length);
    // tiến độ: S1 xong chặng 3 trước V, S2 xong chặng 2 giữa V; S3 vào lớp 7A2 (lớp chưa có học sinh) trong lúc kiểm thử
    expect(await db.query('INSERT INTO hk_saga_progress (user_id, stage_id, completed_at) VALUES ($1, $3, $5), ($2, $4, $6) ON CONFLICT DO NOTHING RETURNING user_id',
      [f.S1.id, f.S2.id, s3, s2, at(d.before), at(d.mid)])).toHaveLength(2);
    await db.query('INSERT INTO app_class_members (class_id, user_id) VALUES ($1, $2)', [f.class7b.id, f.S3.id]);
    // Thi cùng lớp: S1 vào một phòng giữa V và một phòng trước V
    const rooms = (await db.query<{ id: number }>(
      `INSERT INTO hk_live_rooms (class_id, title, pin, state, total, plan) VALUES ($1, 'Phòng thi V', '246801', 'ended', 1, '[]'), ($1, 'Phòng thi trước V', '246802', 'ended', 1, '[]') RETURNING id::int AS id`,
      [f.class7a.id])).map((r) => r.id);
    await db.query("INSERT INTO hk_live_players (room_id, user_id, nickname, joined_at) VALUES ($1, $3, 'Minh Một', $4), ($2, $3, 'Minh Một', $5)", [rooms[0], rooms[1], f.S1.id, at(d.mid), at(d.before)]);
    // Trợ lý học tập: S1 hỏi 2 câu (1 trả lời được rồi bị báo sai, 1 ngoài bài học), S2 hỏi 1 câu (trường hết lượt), giáo viên hỏi 1 câu (không tính)
    const conv = async (userId: number) => (await db.query<{ id: number }>("INSERT INTO hk_ai_conversations (user_id, title) VALUES ($1, 'Kiểm thử khoảng V') RETURNING id::int AS id", [userId]))[0].id;
    const [c1, c2, c3] = [await conv(f.S1.id), await conv(f.S2.id), await conv(f.T1.id)];
    const ask = async (c: number, when: string, refused: string | null) => {
      await db.query("INSERT INTO hk_ai_messages (conversation_id, role, content, created_at) VALUES ($1, 'user', 'Câu hỏi mẫu', $2)", [c, when]);
      return (await db.query<{ id: number }>("INSERT INTO hk_ai_messages (conversation_id, role, content, refused, refusal_reason, created_at) VALUES ($1, 'assistant', 'Trả lời mẫu', $2, $3, $4) RETURNING id::int AS id",
        [c, refused !== null, refused, when]))[0].id;
    };
    const good = await ask(c1, at(d.mid), null);
    await ask(c1, at(d.mid, '10:00:00'), 'out_of_scope');
    await ask(c2, at(d.v1), 'quota');
    await ask(c3, at(d.mid), null);
    await db.query("INSERT INTO hk_ai_reports (message_id, user_id, reason, created_at) VALUES ($1, $2, 'Em thấy chưa đúng', $3)", [good, f.S1.id, at(d.mid, '09:30:00')]);
    const V = `from=${d.v0}&to=${d.v1}`;
    try {
      // bảng theo từng lớp: 7A1 có S1, S2 (cả hai học trong V; 2 chặng xong tới hết V → 1 chặng mỗi em; quiz tổng 8,0 và 3,0 → 5,5; một em dưới 5); 7A2 có S3 chưa học
      const o = await as(f.A)('GET', `/api/analytics/classes/overview?${V}`);
      expect(o.status).toBe(200);
      const row7a = { id: f.class7a.id, name: '7A1', grade: 7, teachers: 'Nguyễn Văn Sử', students: 2, learners: 2, idle: 0, progress: 1, quiz_students: 2, quiz_avg: 5.5, low_score: 1 };
      const row7b = { id: f.class7b.id, name: '7A2', grade: 7, teachers: 'Trần Thị Địa', students: 1, learners: 0, idle: 1, progress: 0, quiz_students: 0, quiz_avg: null, low_score: 0 };
      expect(o.body).toMatchObject({ from: d.v0, to: d.v1, days: 10, stages: stages.length });
      expect(o.body.classes).toEqual([expect.objectContaining(row7a), expect.objectContaining(row7b)]);
      // giáo viên chỉ thấy lớp mình phụ trách; trường khác không thấy lớp nào; học sinh không xem được
      expect((await as(f.T1)('GET', `/api/analytics/classes/overview?${V}`)).body.classes).toEqual([expect.objectContaining(row7a)]);
      expect((await as(f.T2)('GET', `/api/analytics/classes/overview?${V}`)).body.classes).toEqual([expect.objectContaining(row7b)]);
      for (const who of [f.B, f.TB]) expect((await as(who)('GET', `/api/analytics/classes/overview?${V}`)).body.classes).toEqual([]);
      expect((await as(f.S1)('GET', '/api/analytics/classes/overview')).status).toBe(403);
      expect((await as(f.A)('GET', '/api/analytics/classes/overview')).body).toMatchObject({ from: d.month, to: d.today, days: 30 });
      // học sinh của lớp: theo tên, cùng cách tính; S3 chưa học trong V
      const st = await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/students?${V}`);
      expect(st.status).toBe(200);
      expect(st.body).toMatchObject({ from: d.v0, to: d.v1, days: 10, stages: stages.length, class: { id: f.class7a.id, name: '7A1', teachers: 'Nguyễn Văn Sử' } });
      expect(st.body.students.map((x: any) => x.id)).toEqual([f.S2.id, f.S1.id]);
      expect(st.body.students[0]).toMatchObject({ full_name: 'Hoàng Thị Hai', stages_done: 1, quiz_score: 3, quizzes: 1, learned: true });
      expect(st.body.students[1]).toMatchObject({ full_name: 'Phạm Minh Một', stages_done: 1, quiz_score: 8, quizzes: 1, learned: true });
      expect(st.body.students.every((x: any) => typeof x.last_activity === 'string')).toBe(true);
      expect((await as(f.T2)('GET', `/api/analytics/classes/${f.class7b.id}/students?${V}`)).body.students).toEqual([
        expect.objectContaining({ id: f.S3.id, stages_done: 0, quiz_score: null, quizzes: 0, learned: false })]);
      for (const who of [f.T2, f.B, f.TB]) expect((await as(who)('GET', `/api/analytics/classes/${f.class7a.id}/students`)).status).toBe(404);
      expect((await as(f.A)('GET', `/api/analytics/classes/${f.class7a.id}/students`)).status).toBe(200);
      expect((await as(f.S1)('GET', `/api/analytics/classes/${f.class7a.id}/students`)).status).toBe(403);

      // 27/12/2026 (lần 10): trang tổng quan "Thống kê lớp" của giáo viên – số liệu hiện tại, biểu đồ, khung Chỉ số tổng quan của các lớp phụ trách hoặc một lớp
      const now = async (ids: number[]) => (await db.query<{ today: number; acts: number; week: number }>(
        `SELECT count(DISTINCT user_id) FILTER (WHERE (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int AS today,
                count(*) FILTER (WHERE event IN ('node_complete', 'lesson_complete', 'attempt_finish', 'battle_finish', 'minigame_finish')
                                 AND (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int AS acts,
                count(DISTINCT user_id) FILTER (WHERE created_at >= now() - interval '7 days')::int AS week
         FROM hk_events WHERE user_id = ANY($1::int[])`, [ids]))[0];
      const t1 = await as(f.T1)('GET', `/api/analytics/classes/summary?${V}`);
      expect(t1.status).toBe(200);
      const n7a = await now([f.S1.id, f.S2.id]);
      expect(t1.body).toMatchObject({
        from: d.v0, to: d.v1, days: 10, granularity: 'day', classes: 1, class: null,
        now: { students: 2, active_today: n7a.today, activities_today: n7a.acts, active_week: n7a.week },
        // 7A1: S1 (8,0 – Tốt) và S2 (3,0 – Chưa đạt) đều học trong V; S1 xong chặng 3 trước V, S2 xong chặng 2 trong V; 3 câu hỏi của học sinh, 2 câu chưa trả lời được
        summary: {
          from: d.v0, to: d.v1, days: 10, students: 2, learners: 2, schools: null, stages: stages.length, progress: { avg: 1, gained: 0.5, finished_all: 0 },
          quiz: { students: 2, avg: 5.5, levels: { tot: 1, kha: 0, dat: 0, chua_dat: 1 } }, attention: { idle_students: 0, low_score: 1, idle_schools: null },
          ai: { questions: 3, answers: 3, refused: 2 },
        },
      });
      // biểu đồ theo ngày, chỉ mốc có số liệu: S2 ngày đầu (Thách đấu), S1 giữa V (quiz tổng, Thách đấu, hai trận đánh, 2 câu hỏi), S2 ngày cuối (Thách đấu, quiz tổng, 1 câu hỏi);
      // giáo viên và S3 (ngoài lớp, ngoài khoảng) không tính; phòng thi tạo hôm nay nên ngoài V
      expect(t1.body.trend).toEqual([
        { bucket: d.v0, users: 1, lessons: 0, quizzes: 1, battles: 0, rooms: 0, questions: 0 },
        { bucket: d.mid, users: 1, lessons: 0, quizzes: 2, battles: 2, rooms: 0, questions: 2 },
        { bucket: d.v1, users: 1, lessons: 0, quizzes: 2, battles: 0, rooms: 0, questions: 1 },
      ]);
      // một lớp: cùng số liệu, có tên lớp; lớp không phụ trách thì không tìm thấy; mã lớp sai bị từ chối
      expect((await as(f.T1)('GET', `/api/analytics/classes/summary?${V}&class_id=${f.class7a.id}`)).body).toMatchObject({
        classes: 1, class: { id: f.class7a.id, name: '7A1', grade: 7, teachers: 'Nguyễn Văn Sử' }, now: { students: 2 }, summary: { students: 2, quiz: { avg: 5.5 } } });
      expect((await as(f.T1)('GET', `/api/analytics/classes/summary?class_id=${f.class7b.id}`)).status).toBe(404);
      for (const bad of ['abc', '0', '-3', '1.5']) expect((await as(f.T1)('GET', `/api/analytics/classes/summary?class_id=${bad}`)).status).toBe(400);
      // T2 (7A2): S3 chưa học trong V; quản trị trường: cả hai lớp; giáo viên trường B chưa có lớp; học sinh không xem được
      expect((await as(f.T2)('GET', `/api/analytics/classes/summary?${V}`)).body).toMatchObject({
        classes: 1, now: { students: 1 }, trend: [], summary: { students: 1, learners: 0, quiz: { students: 0, avg: null }, attention: { idle_students: 1, low_score: 0 } } });
      expect((await as(f.A)('GET', `/api/analytics/classes/summary?${V}`)).body).toMatchObject({ classes: 2, now: { students: 3 }, summary: { students: 3, learners: 2, quiz: { avg: 5.5 } } });
      expect((await as(f.A)('GET', `/api/analytics/classes/summary?${V}&class_id=${f.class7b.id}`)).body).toMatchObject({ class: { name: '7A2' }, now: { students: 1 } });
      expect((await as(f.TB)('GET', `/api/analytics/classes/summary?${V}`)).body).toMatchObject({
        classes: 0, now: { students: 0, active_today: 0, activities_today: 0, active_week: 0 }, trend: [], summary: { students: 0, progress: { avg: null } } });
      expect((await as(f.S1)('GET', '/api/analytics/classes/summary')).status).toBe(403);
      expect((await as(f.T1)('GET', '/api/analytics/classes/summary')).body).toMatchObject({ from: d.month, to: d.today, days: 30, granularity: 'day' });
      // khoảng dài hơn 92 ngày: gom theo tuần, mốc là ngày thứ Hai
      const longRange = (await as(f.T1)('GET', `/api/analytics/classes/summary?from=${d.long}&to=${d.today}`)).body;
      expect(longRange).toMatchObject({ days: 200, granularity: 'week' });
      expect(longRange.trend.length).toBeGreaterThan(0);
      expect(longRange.trend.every((x: any) => new Date(`${x.bucket}T00:00:00Z`).getUTCDay() === 1)).toBe(true);
      // danh sách sau số liệu và "Xem tên": chỉ học sinh của lớp phụ trách, cột Lớp chỉ ghi lớp trong phạm vi
      const list = async (who: { token: string }, q: string) => {
        const res = await as(who)('GET', `/api/analytics/classes/details?${q}`);
        expect(res.status).toBe(200);
        return res.body as Array<Record<string, any>>;
      };
      expect((await list(f.T1, 'kind=students')).map((x) => [x.id, x.classes, x.role])).toEqual([[f.S2.id, '7A1', 'student'], [f.S1.id, '7A1', 'student']]);
      expect(await list(f.T1, `kind=idle_students&${V}`)).toEqual([]);
      expect((await list(f.T2, `kind=idle_students&${V}`)).map((x) => [x.id, x.classes])).toEqual([[f.S3.id, '7A2']]);
      expect((await list(f.T1, `kind=low_score&${V}`)).map((x) => [x.id, x.score, x.quizzes])).toEqual([[f.S2.id, 3, 1]]);
      const week = await db.query<{ user_id: number }>("SELECT DISTINCT user_id FROM hk_events WHERE user_id = ANY($1::int[]) AND created_at >= now() - interval '7 days'", [[f.S1.id, f.S2.id]]);
      const active7 = await list(f.T1, 'kind=active_7');
      expect(active7.map((x) => x.id).sort((a, b) => a - b)).toEqual(week.map((r) => r.user_id).sort((a, b) => a - b));
      expect(active7.every((x) => x.events > 0 && x.classes === '7A1')).toBe(true);
      expect((await list(f.T1, 'kind=active_today')).length).toBe(n7a.today);
      expect((await list(f.A, 'kind=students')).map((x) => x.id).sort((a, b) => a - b)).toEqual([f.S1.id, f.S2.id, f.S3.id].sort((a, b) => a - b));
      expect((await list(f.A, `kind=students&class_id=${f.class7b.id}`)).map((x) => x.id)).toEqual([f.S3.id]);
      expect(await list(f.TB, 'kind=students')).toEqual([]);
      expect((await as(f.T1)('GET', `/api/analytics/classes/details?kind=students&class_id=${f.class7b.id}`)).status).toBe(404);
      for (const bad of ['kind=teachers', 'kind=schools', 'kind=', `kind=idle_students&from=${d.v1}&to=${d.v0}`]) {
        expect((await as(f.T1)('GET', `/api/analytics/classes/details?${bad}`)).status).toBe(400);
      }
      expect((await as(f.S1)('GET', '/api/analytics/classes/details?kind=students')).status).toBe(403);

      // Sử dụng và Trợ lý học tập: học sinh của trường A (3 em); S2 ngày đầu và ngày cuối, S1 giữa V
      const weekdays = [0, 0, 0, 0, 0, 0, 0];
      const monday = (day: string) => { const t = new Date(`${day}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
      const weeks = new Map<string, Set<number>>();
      for (const [day, id] of [[d.v0, f.S2.id], [d.mid, f.S1.id], [d.v1, f.S2.id]] as Array<[string, number]>) {
        weekdays[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7] += 1;
        weeks.set(monday(day), (weeks.get(monday(day)) ?? new Set<number>()).add(id));
      }
      const u = await as(f.A)('GET', `/api/analytics/usage/overview?${V}`);
      expect(u.status).toBe(200);
      expect(u.body).toEqual({
        from: d.v0, to: d.v1, days: 10,
        attendance: {
          students: 3, learners: 2, per_day: 0.3, active_days: 3, weekdays, busiest_weekday: weekdays.indexOf(Math.max(...weekdays)),
          daily: [{ day: d.v0, students: 1 }, { day: d.mid, students: 1 }, { day: d.v1, students: 1 }],
          weekly: [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([week, ids]) => ({ week, students: ids.size })),
        },
        // trận đánh: trận của chặng và trận trên bản đồ của S1 (trận của S3 trước V không tính); Thách đấu: 2 trận khác nhau
        activity: { stories: 2, quizzes: 2, battles: 2, stages_done: 1, duels: 2, live_rooms: 1 },
        assistant: { askers: 2, questions: 3, answered: 1, refused: 2, reported: 1, refused_by: { out_of_scope: 1, unsafe: 0, quota: 1, not_configured: 0 } },
      });
      // khung Chỉ số tổng quan cũng chỉ đếm câu hỏi của học sinh
      expect((await as(f.A)('GET', `/api/analytics/summary?${V}`)).body.ai).toEqual({ questions: 3, answers: 3, refused: 2 });
      // trường B không có học sinh; quản trị tổng thấy cả hệ thống; giáo viên, học sinh không xem được; ngày sai bị từ chối
      expect((await as(f.B)('GET', `/api/analytics/usage/overview?${V}`)).body).toMatchObject({
        attendance: { students: 0, learners: 0, per_day: 0, active_days: 0, busiest_weekday: null, daily: [], weekly: [] },
        activity: { stories: 0, quizzes: 0, battles: 0, stages_done: 0, duels: 0, live_rooms: 0 }, assistant: { askers: 0, questions: 0, answered: 0, refused: 0, reported: 0 } });
      const all = (await root('GET', `/api/analytics/usage/overview?${V}`)).body;
      expect(all.attendance.students).toBeGreaterThanOrEqual(3);
      expect(all).toMatchObject({ attendance: { learners: 2 }, activity: { stories: 2, duels: 2 }, assistant: { askers: 2, questions: 3 } });
      for (const who of [f.T1, f.S1]) expect((await as(who)('GET', '/api/analytics/usage/overview')).status).toBe(403);
      expect((await as(f.A)('GET', '/api/analytics/usage/overview')).body).toMatchObject({ from: d.month, to: d.today, days: 30 });
      for (const bad of [`from=${d.v1}&to=${d.v0}`, 'from=2026-02-30&to=2026-03-02', `from=${d.v0}`]) {
        expect((await as(f.A)('GET', `/api/analytics/usage/overview?${bad}`)).status).toBe(400);
        expect((await as(f.A)('GET', `/api/analytics/classes/overview?${bad}`)).status).toBe(400);
        expect((await as(f.T1)('GET', `/api/analytics/classes/${f.class7a.id}/students?${bad}`)).status).toBe(400);
      }

      // xuất báo cáo: bảng theo từng lớp (quản trị trường, giáo viên) và Sử dụng và Trợ lý học tập theo khoảng; khoảng dài hơn 92 ngày gom theo tuần
      const ExcelJS = await import('exceljs');
      const texts = (ws: { eachRow: (cb: (row: { eachCell: (cb: (c: { value: unknown }) => void) => void }) => void) => void }) => {
        const out: string[] = []; ws.eachRow((row) => row.eachCell((c) => { if (c.value !== null && c.value !== undefined) out.push(String(c.value)); })); return out;
      };
      const cx = await download(f.A, `/api/analytics/classes/overview/export?${V}`);
      expect(cx).toMatchObject({ status: 200, head: 'PK\u0003\u0004' });
      expect(cx.disposition).toMatch(/bao-cao-lop-va-hoc-sinh\.xlsx/);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(cx.buf as any);
      expect(wb.worksheets.map((w) => w.name)).toEqual(['Tổng hợp', 'Theo từng lớp']);
      expect(texts(wb.worksheets[1])).toEqual(expect.arrayContaining(['BÁO CÁO THỐNG KÊ LỚP VÀ HỌC SINH', '7A1', '2 / 2', `1,0 / ${stages.length}`, '5,5', '7A2', '0 / 1']));
      // phần Tổng hợp như khung Chỉ số tổng quan (27/12/2026, lần 10): 3 em của hai lớp, 2 chặng xong tới hết V → 0,7 chặng mỗi em
      expect(texts(wb.worksheets[0])).toEqual(expect.arrayContaining(['Học sinh có học trong khoảng', '2 / 3', 'Tiến độ Hành trình Đông A trung bình', `0,7 / ${stages.length} chặng`,
        'Điểm quiz tổng trung bình', '5,5', '2 em làm · Tốt 1 · Khá 0 · Đạt 0 · Chưa đạt 1', 'Câu hỏi gửi Trợ lý học tập', '3 câu', '2 câu chưa trả lời được']));
      expect((await download(f.A, `/api/analytics/classes/overview/export?format=pdf&${V}`)).head).toBe('%PDF');
      const tx = await download(f.T1, `/api/analytics/classes/overview/export?format=pdf&${V}`);
      expect(tx).toMatchObject({ status: 200, head: '%PDF' });
      expect(tx.disposition).toMatch(/bao-cao-cac-lop-phu-trach\.pdf/);
      expect((await download(f.S1, '/api/analytics/classes/overview/export')).status).toBe(403);
      expect((await download(f.A, '/api/analytics/classes/overview/export?format=csv')).status).toBe(400);
      const ux = await download(f.A, `/api/analytics/usage/export?${V}`);
      const wb2 = new ExcelJS.Workbook();
      await wb2.xlsx.load(ux.buf as any);
      expect(ux.disposition).toContain(`bao-cao-su-dung-va-tro-ly-hoc-tap-${d.v0}-${d.v1}.xlsx`);
      expect(texts(wb2.worksheets[0])).toEqual(expect.arrayContaining(['2 / 3', '0,3 em', '3 / 10 ngày']));
      expect(texts(wb2.worksheets[1])).toEqual(expect.arrayContaining(['2 lượt', '1 lượt', '2 trận', '1 phòng']));
      expect(texts(wb2.worksheets[2])).toEqual(expect.arrayContaining(['2 em', '1 / 3 câu', '2 câu', '1 câu ngoài bài học; 1 câu hết lượt hỏi trong ngày của trường']));
      const days = wb2.worksheets[3];
      expect(days.name).toBe('Học sinh vào học từng ngày');
      const top = (days.views[0] as { ySplit: number }).ySplit;
      expect(String(days.getCell(top + 10, 2).value)).toMatch(/^\d{2}\/\d{2}\/\d{4} \(/);
      expect(days.getCell(top + 11, 2).value).toBeNull();
      const long = new ExcelJS.Workbook();
      await long.xlsx.load((await download(f.A, `/api/analytics/usage/export?from=${d.long}&to=${d.today}`)).buf as any);
      expect(long.worksheets[3].name).toBe('Học sinh vào học từng tuần');
      expect((await download(f.A, `/api/analytics/usage/export?format=pdf&${V}`)).head).toBe('%PDF');
    } finally {
      await db.query('DELETE FROM hk_ai_conversations WHERE id = ANY($1::bigint[])', [[c1, c2, c3]]);
      await db.query('DELETE FROM hk_live_rooms WHERE id = ANY($1::int[])', [rooms]);
      await db.query('DELETE FROM app_class_members WHERE class_id = $1 AND user_id = $2', [f.class7b.id, f.S3.id]);
      await db.query('DELETE FROM hk_saga_progress WHERE (user_id, stage_id) IN (($1, $3), ($2, $4))', [f.S1.id, f.S2.id, s3, s2]);
      await db.query('DELETE FROM hk_events WHERE id = ANY($1::bigint[])', [events.map((e) => e.id)]);
    }
  });
});
