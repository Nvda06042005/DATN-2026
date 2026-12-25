#!/usr/bin/env node
/**
 * Khởi tạo dữ liệu kiểm thử sạch trên máy chủ NestJS + PostgreSQL tạm cho Chặng 2 (Playwright UI) và Chặng 3 (k6 60 học sinh).
 * Không bao giờ chạm vào cơ sở dữ liệu production.
 *
 * Biến môi trường:
 *   API_BASE       - URL máy chủ NestJS đang chạy (mặc định http://127.0.0.1:4100)
 *   DATABASE_URL   - Chuỗi kết nối PostgreSQL tạm để đọc bản chụp câu hỏi (plan) của phòng Live
 *   STUDENT_COUNT  - Số học sinh cần tạo trong lớp 7A1 (mặc định 2 cho Playwright, 60 cho k6)
 *   CREATE_LIVE    - "1" để tạo sẵn bộ đề 4 câu + 1 phòng Thi đấu trực tiếp kèm đáp án cho k6 / Playwright
 *   PUBLISH_SEED   - "1" để công bố nội dung học mẫu (hành trình, bài học, lịch sử, mini-game) cho Playwright
 *   OUT_FILE       - Đường dẫn xuất tệp JSON fixture kết quả
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { Client } = require(path.resolve(process.cwd(), 'backend/node_modules/pg'));

const API_BASE = (process.env.API_BASE || 'http://127.0.0.1:4100').replace(/\/+$/, '');
const DATABASE_URL = process.env.DATABASE_URL;
const STUDENT_COUNT = Math.max(1, Number(process.env.STUDENT_COUNT || 2));
const CREATE_LIVE = process.env.CREATE_LIVE === '1';
const PUBLISH_SEED = process.env.PUBLISH_SEED === '1';
const OUT_FILE = process.env.OUT_FILE || path.resolve(process.cwd(), 'ci-seed.json');
const NEW_PW = 'Matkhau@12345';

async function api(method, route, body, token) {
  const res = await fetch(`${API_BASE}${route}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  if (!res.ok) {
    throw new Error(`${method} ${route} -> HTTP ${res.status}: ${typeof json === 'string' ? json : JSON.stringify(json)}`);
  }
  return json;
}

async function waitHealth(maxWaitMs = 60_000) {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${API_BASE}/api/health`);
      if (r.ok) return;
    } catch {
      // chờ server khởi động
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Máy chủ ${API_BASE} không phản hồi /api/health sau ${maxWaitMs}ms`);
}

async function activateAccount(username, tempPassword, portal) {
  const login = await api('POST', '/api/auth/login', { username, password: tempPassword, portal });
  const changed = await api(
    'POST',
    '/api/auth/change-password',
    { current_password: tempPassword, new_password: NEW_PW },
    login.token
  );
  let token = changed.token;
  if (portal === 'student') {
    const confirmed = await api('POST', '/api/auth/confirm-profile', {}, token);
    if (confirmed?.token) token = confirmed.token;
  }
  return {
    id: changed.user.id,
    username: changed.user.username,
    full_name: changed.user.full_name,
    password: NEW_PW,
    token,
  };
}

async function publishSeedContent(rootToken) {
  console.log('[seed-ci] Đang công bố học liệu mẫu (hồ sơ lịch sử, bài học, hành trình, mini-game)...');
  for (const entity of ['campaigns', 'places', 'figures', 'sources', 'terms', 'events', 'battles']) {
    const list = await api('GET', `/api/admin/history/${entity}?limit=100`, undefined, rootToken);
    for (const item of list.items || []) {
      for (const status of ['verified', 'published']) {
        try {
          await api('POST', `/api/admin/history/${entity}/${item.id}/status`, { status }, rootToken);
        } catch {
          // đã ở trạng thái tương ứng thì bỏ qua
        }
      }
    }
  }
  const lessons = await api('GET', '/api/content/lessons', undefined, rootToken);
  for (const l of lessons || []) {
    try {
      await api('PATCH', `/api/content/lessons/${l.id}/status`, { status: 'published' }, rootToken);
    } catch {
      // bỏ qua nếu đã công bố
    }
  }
  const journeys = await api('GET', '/api/content/journeys?store=system', undefined, rootToken);
  for (const j of journeys || []) {
    try {
      await api('PATCH', `/api/content/journeys/${j.id}/status`, { status: 'published' }, rootToken);
      await api('PATCH', `/api/content/journeys/${j.id}/default`, { value: true }, rootToken);
    } catch {
      // bỏ qua nếu đã công bố
    }
  }
  const minigames = await api('GET', '/api/battle/admin/minigames', undefined, rootToken);
  for (const m of minigames || []) {
    try {
      await api('POST', `/api/battle/admin/minigames/${m.id}/status`, { status: 'published' }, rootToken);
    } catch {
      // bỏ qua
    }
  }
}

function extractAnswer(snap, right) {
  const { qtype, data } = snap;
  switch (qtype) {
    case 'single': {
      const wrongOpt = (data.options || []).find((o) => o.id !== data.correct);
      return { choice: right ? data.correct : wrongOpt ? wrongOpt.id : data.correct };
    }
    case 'multiple': {
      const wrongOpt = (data.options || []).find((o) => !(data.correct || []).includes(o.id));
      return { choices: right ? data.correct : [wrongOpt ? wrongOpt.id : data.correct[0]] };
    }
    case 'truefalse':
      return { value: right ? data.correct : !data.correct };
    case 'fill':
      return { blanks: (data.blanks || []).map((b) => (right ? b.accept[0] : 'sai')) };
    case 'order': {
      const ids = (data.items || []).map((i) => i.id);
      return { order: right ? ids : [...ids].reverse() };
    }
    case 'poll':
      return { choice: data.options[0].id };
    default:
      return {
        placements: Object.fromEntries(
          (data.targets || []).map((t) => [t.id, right ? { lat: t.lat, lng: t.lng } : { lat: 10, lng: 106 }])
        ),
      };
  }
}

async function main() {
  console.log(`[seed-ci] Đang chờ máy chủ ${API_BASE}...`);
  await waitHealth();

  // 1. Đăng nhập Root Admin
  const rootUsername = process.env.ADMIN_USERNAME || 'admin';
  const rootPassword = process.env.ADMIN_PASSWORD || 'admin@123';
  const rootLogin = await api('POST', '/api/auth/login', {
    username: rootUsername,
    password: rootPassword,
    portal: 'root_admin',
  });
  const rootToken = rootLogin.token;

  if (PUBLISH_SEED) {
    await publishSeedContent(rootToken);
  }

  // 2. Tạo trường học & kích hoạt Quản trị trường
  const schoolRes = await api(
    'POST',
    '/api/admin/schools',
    {
      school_code: '8801',
      name: 'THCS Kiểm Thử Đông A',
      admin: { full_name: 'Quản Trị Đông A', email: 'quantri.8801@donga.test' },
    },
    rootToken
  );
  const school = schoolRes.school;
  const schoolAdmin = await activateAccount(
    schoolRes.admin.username,
    schoolRes.temporary_password,
    'school_admin'
  );

  // 3. Tạo & kích hoạt năm học 2026-2027
  const year = await api(
    'POST',
    '/api/admin/school-years',
    { label: '2026-2027', starts_on: '2026-09-05', ends_on: '2027-05-31' },
    schoolAdmin.token
  );
  await api('POST', `/api/admin/school-years/${year.id}/activate`, undefined, schoolAdmin.token);

  // 4. Tạo & kích hoạt Giáo viên
  const teacherRes = await api(
    'POST',
    '/api/admin/teachers',
    {
      full_name: 'Nguyễn Văn Sử',
      email: 'giaovien.su@donga.test',
      phone: '0901234567',
      birth_date: '1988-05-15',
    },
    schoolAdmin.token
  );
  const teacher = await activateAccount(
    teacherRes.user.username,
    teacherRes.temporary_password,
    'teacher'
  );

  // 5. Tạo lớp 7A1 gán cho giáo viên
  const cls = await api(
    'POST',
    '/api/admin/classes',
    { year_id: year.id, grade: 7, name: '7A1', teacher_ids: [teacher.id] },
    schoolAdmin.token
  );

  // 6. Tạo N học sinh và kích hoạt theo lô (batch 10 để nhanh)
  console.log(`[seed-ci] Đang khởi tạo ${STUDENT_COUNT} học sinh vào lớp 7A1...`);
  const students = [];
  const BATCH = 10;
  for (let start = 1; start <= STUDENT_COUNT; start += BATCH) {
    const end = Math.min(STUDENT_COUNT, start + BATCH - 1);
    const jobs = [];
    for (let i = start; i <= end; i += 1) {
      const num = String(i).padStart(4, '0');
      const code = `HS${num}`;
      jobs.push(
        (async () => {
          const stRes = await api(
            'POST',
            '/api/admin/students',
            {
              user_code: code,
              full_name: `Học Sinh Số ${num}`,
              birth_date: '2013-06-15',
              class_id: cls.id,
              phone: `091000${num}`,
              email: `hs${num}@donga.test`,
            },
            schoolAdmin.token
          );
          const activated = await activateAccount(
            stRes.user.username,
            stRes.temporary_password,
            'student'
          );
          return { ...activated, user_code: code };
        })()
      );
    }
    const batchDone = await Promise.all(jobs);
    students.push(...batchDone);
  }
  students.sort((a, b) => a.user_code.localeCompare(b.user_code));

  // 7. Tạo bộ đề 4 câu thời Trần (thời gian 45 giây/câu) và phòng Thi đấu trực tiếp nếu CREATE_LIVE=1
  let quizId = null;
  let liveRoom = null;
  if (CREATE_LIVE) {
    const qs = [
      ['Cuộc kháng chiến chống quân Mông Cổ lần thứ nhất diễn ra vào năm nào?', '1258', '1285', '1288', '1077'],
      ['Ai là người nói câu “Đầu thần chưa rơi xuống đất, xin bệ hạ đừng lo”?', 'Trần Thủ Độ', 'Trần Quốc Toản', 'Trần Quang Khải', 'Phạm Ngũ Lão'],
      ['Hội nghị Diên Hồng diễn ra vào thời gian nào trước kháng chiến lần hai?', 'Đầu năm 1285', 'Năm 1258', 'Năm 1288', 'Năm 1226'],
      ['Chiến thắng quyết định kết thúc cuộc kháng chiến lần ba năm 1288 diễn ra trên sông nào?', 'Sông Bạch Đằng', 'Sông Như Nguyệt', 'Sông Gianh', 'Sông Rạch Gầm'],
    ];
    const qIds = [];
    for (const [prompt, a, b, c, d] of qs) {
      const createdQ = await api(
        'POST',
        '/api/content/questions',
        {
          qtype: 'single',
          prompt,
          difficulty: 1,
          cognitive_level: 1,
          data: {
            options: [
              { id: 'a', text: a },
              { id: 'b', text: b },
              { id: 'c', text: c },
              { id: 'd', text: d },
            ],
            correct: 'a',
          },
        },
        teacher.token
      );
      qIds.push(createdQ.id);
    }
    const createdQuiz = await api(
      'POST',
      '/api/content/quizzes',
      {
        title: 'Bộ đề Kiểm thử Tải Live Quiz – Thời Trần',
        seconds_per_question: 45,
        shuffle_questions: false,
        shuffle_options: false,
        items: qIds.map((id) => ({ question_id: id, seconds: 45, points: 1000 })),
      },
      teacher.token
    );
    quizId = createdQuiz.id;

    const roomView = await api(
      'POST',
      '/api/live/rooms',
      {
        class_id: cls.id,
        quiz_id: quizId,
        mode: 'solo',
        title: 'Phòng thi kiểm thử chịu tải 60 học sinh – Lớp 7A1',
        profile_names: true,
        hide_on_device: false,
        shuffle_device: false,
        auto_lock_seconds: null,
        tab_alert: true,
      },
      teacher.token
    );
    const roomId = roomView.room.id;

    if (!DATABASE_URL) {
      throw new Error('Thiếu biến môi trường DATABASE_URL để đọc đáp án phòng Live');
    }
    const pg = new Client({ connectionString: DATABASE_URL.replace('?sslmode=disable', '') });
    await pg.connect();
    try {
      const planRes = await pg.query('SELECT plan FROM hk_live_rooms WHERE id = $1', [roomId]);
      const plan = planRes.rows[0].plan;
      const rounds = plan.length;
      const answers = [];
      for (let i = 0; i < rounds; i += 1) {
        answers.push({
          q_index: i,
          qtype: plan[i].snap.qtype,
          correct: extractAnswer(plan[i].snap, true),
          wrong: extractAnswer(plan[i].snap, false),
        });
      }
      liveRoom = {
        id: roomId,
        pin: roomView.room.pin,
        title: roomView.room.title,
        totalQuestionsInQuiz: plan.length,
        testRounds: rounds,
        answers,
      };
    } finally {
      await pg.end();
    }
  }

  const payload = {
    apiBase: API_BASE,
    school: { id: school.id, code: school.school_code, name: school.name, slug: `donga_${school.school_code}` },
    rootAdmin: {
      username: rootUsername,
      password: rootPassword,
      token: rootToken,
    },
    schoolAdmin,
    teacher,
    class7a: { id: cls.id, name: cls.name, join_code: cls.join_code },
    quizId,
    students,
    liveRoom,
  };

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
  console.log(
    `[seed-ci] Hoàn tất! Trường ${school.school_code}, 1 GV, ${students.length} HS${liveRoom ? `, phòng Live #${liveRoom.id} (PIN ${liveRoom.pin}, ${liveRoom.testRounds} vòng)` : ''} -> ${OUT_FILE}`
  );
}

main().catch((err) => {
  console.error('[seed-ci] LỖI:', err);
  process.exit(1);
});
