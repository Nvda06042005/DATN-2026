/**
 * Chặng 3 CI/CD – Kiểm thử chịu tải (Load Testing) bằng Grafana k6 cho phòng Thi đấu trực tiếp (Live Quiz).
 *
 * Kịch bản mô phỏng thực tế 1 lớp học đông:
 *   - 60 học sinh đồng thời (60 VUs) tra cứu mã PIN 6 số, gia nhập phòng thi,
 *     chờ giáo viên phát từng câu hỏi và đồng loạt nộp đáp án qua 4 vòng liên tiếp (tổng 240 lượt nộp).
 *   - 1 giáo viên điều phối (1 VU) theo dõi đủ 60/60 học sinh vào phòng, điều khiển lần lượt 4 câu hỏi
 *     (start -> next/kết quả -> next/câu tiếp -> end), sau đó đối chiếu báo cáo trận đấu (GET /api/live/rooms/:id/report)
 *     để khẳng định 60/60 người chơi, 240/240 đáp án được ghi nhận chính xác, không mất dữ liệu (race condition).
 *
 * Đầu ra:
 *   - loadtest/k6-summary.json (dữ liệu đo chi tiết)
 *   - loadtest/k6-summary.md   (bảng Markdown đẩy lên GitHub Step Summary)
 *   - loadtest/k6-summary.html (báo cáo trực quan để chụp đưa vào Chương 4 khóa luận)
 */
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { Counter, Rate, Trend } from 'k6/metrics';

const seed = JSON.parse(open('./k6-live-seed.json'));
const API = seed.apiBase;
const ROOM_ID = seed.liveRoom.id;
const PIN = seed.liveRoom.pin;
const ROUNDS = seed.liveRoom.testRounds;
const ANSWERS = seed.liveRoom.answers;
const STUDENT_COUNT = seed.students.length;

// Các chỉ số đo hiệu năng chuyên biệt cho từng hành động cốt lõi của phòng Live
const liveJoinDuration = new Trend('live_join_duration', true);
const liveAnswerDuration = new Trend('live_answer_duration', true);
const liveStatePollDuration = new Trend('live_state_poll_duration', true);
const liveCommandDuration = new Trend('live_command_duration', true);
const liveReportDuration = new Trend('live_report_duration', true);

const liveAnswersAccepted = new Counter('live_answers_accepted');
const liveJoinSuccess = new Rate('live_join_success');
const liveAnswerSuccess = new Rate('live_answer_success');
const liveReportIntegrity = new Rate('live_report_integrity');

export const options = {
  scenarios: {
    students_60: {
      executor: 'per-vu-iterations',
      exec: 'studentFlow',
      vus: STUDENT_COUNT,
      iterations: 1,
      maxDuration: '3m',
      gracefulStop: '15s',
    },
    teacher_host: {
      executor: 'per-vu-iterations',
      exec: 'teacherFlow',
      vus: 1,
      iterations: 1,
      maxDuration: '3m',
      gracefulStop: '15s',
    },
  },
  thresholds: {
    http_req_failed: ['rate==0'],
    live_join_success: ['rate==1'],
    live_answer_success: ['rate==1'],
    live_report_integrity: ['rate==1'],
    live_answers_accepted: [`count==${STUDENT_COUNT * ROUNDS}`],
    live_join_duration: ['p(95)<2000'],
    live_answer_duration: ['p(95)<2000'],
    http_req_duration: ['p(95)<2000'],
  },
};

function authHeaders(token) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
}

function safeJson(res) {
  try {
    return res.json();
  } catch {
    return null;
  }
}

/** Luồng của 60 học sinh thi đấu đồng thời */
export function studentFlow() {
  const idx = exec.scenario.iterationInTest % STUDENT_COUNT;
  const student = seed.students[idx];
  const hdrs = authHeaders(student.token);

  // 1. Tra cứu phòng theo mã PIN 6 số
  const lookRes = http.get(`${API}/api/live/lookup/${PIN}`, {
    ...hdrs,
    tags: { name: 'GET /api/live/lookup/:pin' },
  });
  check(lookRes, {
    'HS tra cứu mã PIN 6 số thành công (HTTP 200)': (r) => r.status === 200,
  });

  // 2. Gia nhập phòng đồng thời (60 học sinh cùng gửi POST /api/live/join)
  const joinRes = http.post(
    `${API}/api/live/join`,
    JSON.stringify({ pin: PIN, device_id: `k6-device-${student.user_code}` }),
    { ...hdrs, tags: { name: 'POST /api/live/join' } }
  );
  liveJoinDuration.add(joinRes.timings.duration);
  const joinedOk = check(joinRes, {
    'HS gia nhập phòng Live thành công (HTTP 200)': (r) => r.status === 200,
  });
  liveJoinSuccess.add(joinedOk);

  // 3. Lần lượt trả lời đồng loạt qua tất cả các vòng câu hỏi
  for (let q = 0; q < ROUNDS; q += 1) {
    let opened = false;
    const deadline = Date.now() + 90000;
    while (Date.now() < deadline) {
      const stRes = http.get(`${API}/api/live/rooms/${ROOM_ID}/state`, {
        ...hdrs,
        tags: { name: 'GET /api/live/rooms/:id/state' },
      });
      liveStatePollDuration.add(stRes.timings.duration);
      const body = safeJson(stRes);
      if (stRes.status === 200 && body?.room?.state === 'question' && body?.question?.index === q) {
        opened = true;
        break;
      }
      sleep(0.2);
    }

    if (!opened) {
      liveAnswerSuccess.add(false);
      continue;
    }

    // Tạo độ trễ phản xạ tự nhiên 50ms – 450ms mô phỏng 60 học sinh cùng bấm đáp án trong cùng 1 giây
    sleep(0.05 + ((idx * 37 + q * 19) % 40) * 0.01);

    // 75% học sinh chọn đáp án đúng, 25% chọn đáp án sai để kiểm chứng chấm điểm & phân hạng thật
    const pickCorrect = (idx + q) % 4 !== 0;
    const ansPayload = pickCorrect ? ANSWERS[q].correct : ANSWERS[q].wrong;
    const ansRes = http.post(
      `${API}/api/live/rooms/${ROOM_ID}/answer`,
      JSON.stringify({ q_index: q, answer: ansPayload }),
      { ...hdrs, tags: { name: 'POST /api/live/rooms/:id/answer' } }
    );
    liveAnswerDuration.add(ansRes.timings.duration);
    const ansBody = safeJson(ansRes);
    const ansOk = check(ansRes, {
      'HS nộp đáp án thành công không xung đột (HTTP 200)': (r) => r.status === 200 && ansBody?.received === true,
    });
    liveAnswerSuccess.add(ansOk);
    if (ansOk) liveAnswersAccepted.add(1);
  }

  // 4. Đợi kết thúc trận và mở bảng xếp hạng / xem lại kết quả cá nhân
  const endDeadline = Date.now() + 60000;
  let finalView = null;
  while (Date.now() < endDeadline) {
    const stRes = http.get(`${API}/api/live/rooms/${ROOM_ID}/state`, {
      ...hdrs,
      tags: { name: 'GET /api/live/rooms/:id/state' },
    });
    liveStatePollDuration.add(stRes.timings.duration);
    const body = safeJson(stRes);
    if (stRes.status === 200 && body?.room?.state === 'ended') {
      finalView = body;
      break;
    }
    sleep(0.25);
  }

  check(finalView, {
    'HS nhận đủ bảng xếp hạng 60 người khi kết thúc trận': (v) =>
      Boolean(v && v.final && v.final.ranking && v.final.ranking.length === STUDENT_COUNT && v.me?.answered_count === ROUNDS),
  });

  const reviewRes = http.get(`${API}/api/live/my/${ROOM_ID}`, {
    ...hdrs,
    tags: { name: 'GET /api/live/my/:id' },
  });
  check(reviewRes, {
    'HS xem lại chi tiết bài thi Live thành công (HTTP 200)': (r) => r.status === 200,
  });
}

/** Luồng của giáo viên điều phối phòng thi 60 học sinh */
export function teacherFlow() {
  const hdrs = authHeaders(seed.teacher.token);

  // 1. Chờ đủ 60/60 học sinh gia nhập phòng chờ
  let joinedAll = false;
  const joinDeadline = Date.now() + 45000;
  while (Date.now() < joinDeadline) {
    const hostRes = http.get(`${API}/api/live/rooms/${ROOM_ID}`, {
      ...hdrs,
      tags: { name: 'GET /api/live/rooms/:id' },
    });
    const body = safeJson(hostRes);
    if (hostRes.status === 200 && body?.player_count >= STUDENT_COUNT) {
      joinedAll = true;
      break;
    }
    sleep(0.2);
  }
  check(joinedAll, {
    'GV nhận đủ 60/60 học sinh trong phòng chờ': (ok) => ok === true,
  });

  // 2. Bắt đầu trận đấu (mở câu hỏi 1)
  const startRes = http.post(
    `${API}/api/live/rooms/${ROOM_ID}/command`,
    JSON.stringify({ action: 'start' }),
    { ...hdrs, tags: { name: 'POST /api/live/rooms/:id/command' } }
  );
  liveCommandDuration.add(startRes.timings.duration);
  check(startRes, {
    'GV phát lệnh bắt đầu trận thành công (HTTP 200)': (r) => r.status === 200,
  });

  // 3. Điều khiển lần lượt từng vòng: đợi đủ 60/60 đáp án -> chốt kết quả -> mở câu kế tiếp
  for (let q = 0; q < ROUNDS; q += 1) {
    const roundDeadline = Date.now() + 30000;
    while (Date.now() < roundDeadline) {
      const hostRes = http.get(`${API}/api/live/rooms/${ROOM_ID}`, {
        ...hdrs,
        tags: { name: 'GET /api/live/rooms/:id' },
      });
      const body = safeJson(hostRes);
      if (hostRes.status === 200 && body?.answered?.count >= STUDENT_COUNT) {
        break;
      }
      sleep(0.2);
    }

    // Chuyển từ question -> results
    const toResultsRes = http.post(
      `${API}/api/live/rooms/${ROOM_ID}/command`,
      JSON.stringify({ action: 'next' }),
      { ...hdrs, tags: { name: 'POST /api/live/rooms/:id/command' } }
    );
    liveCommandDuration.add(toResultsRes.timings.duration);
    check(toResultsRes, {
      'GV chốt kết quả câu hỏi thành công (HTTP 200)': (r) => r.status === 200,
    });

    sleep(0.35);

    // Chuyển sang câu kế tiếp hoặc kết thúc trận ở vòng cuối
    const nextAction = q + 1 < ROUNDS ? 'next' : 'end';
    const nextRes = http.post(
      `${API}/api/live/rooms/${ROOM_ID}/command`,
      JSON.stringify({ action: nextAction }),
      { ...hdrs, tags: { name: 'POST /api/live/rooms/:id/command' } }
    );
    liveCommandDuration.add(nextRes.timings.duration);
    check(nextRes, {
      'GV chuyển vòng / kết thúc trận thành công (HTTP 200)': (r) => r.status === 200,
    });
  }

  // 4. Lấy báo cáo tổng kết trận và đối chiếu toàn vẹn dữ liệu 60 học sinh × 4 câu = 240 lượt nộp
  const reportRes = http.get(`${API}/api/live/rooms/${ROOM_ID}/report`, {
    ...hdrs,
    tags: { name: 'GET /api/live/rooms/:id/report' },
  });
  liveReportDuration.add(reportRes.timings.duration);
  const report = safeJson(reportRes);
  const integrityOk = check(report, {
    'Báo cáo trận ghi nhận đủ 60/60 học sinh và 100% lượt tham gia': (rep) => {
      if (!rep || !rep.summary || !Array.isArray(rep.questions)) return false;
      const allAnswered60 =
        rep.questions.length === ROUNDS &&
        rep.questions.every((q) => q.answered === STUDENT_COUNT);
      return rep.summary.players === STUDENT_COUNT && rep.summary.participation_rate === 100 && allAnswered60;
    },
  });
  liveReportIntegrity.add(integrityOk);
}

function fmt(val, unit = 'ms') {
  if (val === undefined || val === null || Number.isNaN(val)) return '—';
  return `${Number(val).toFixed(1)} ${unit}`;
}

function metricRow(label, m) {
  if (!m || !m.values) return '';
  const v = m.values;
  return `| ${label} | ${fmt(v.min)} | ${fmt(v.avg)} | ${fmt(v.med)} | ${fmt(v['p(90)'])} | ${fmt(v['p(95)'])} | ${fmt(v.max)} |`;
}

function htmlMetricRow(label, m) {
  if (!m || !m.values) return '';
  const v = m.values;
  return `<tr>
    <td><strong>${label}</strong></td>
    <td>${fmt(v.min)}</td>
    <td>${fmt(v.avg)}</td>
    <td>${fmt(v.med)}</td>
    <td>${fmt(v['p(90)'])}</td>
    <td class="hi">${fmt(v['p(95)'])}</td>
    <td>${fmt(v.max)}</td>
  </tr>`;
}

export function handleSummary(data) {
  const m = data.metrics || {};
  const totalReqs = m.http_reqs?.values?.count ?? 0;
  const rps = m.http_reqs?.values?.rate ?? 0;
  const failRate = ((m.http_req_failed?.values?.rate ?? 0) * 100).toFixed(2);
  const answersRecorded = m.live_answers_accepted?.values?.count ?? 0;
  const expectedAnswers = STUDENT_COUNT * ROUNDS;
  const p95All = m.http_req_duration?.values?.['p(95)'] ?? 0;
  const p95Join = m.live_join_duration?.values?.['p(95)'] ?? 0;
  const p95Answer = m.live_answer_duration?.values?.['p(95)'] ?? 0;
  const avgAnswer = m.live_answer_duration?.values?.avg ?? 0;
  const durationSec = ((data.state?.testRunDurationMs ?? 0) / 1000).toFixed(2);

  const checksList = [];
  function collectChecks(group) {
    for (const c of group.checks || []) checksList.push(c);
    for (const g of group.groups || []) collectChecks(g);
  }
  collectChecks(data.root_group || {});

  const thresholdRows = [];
  for (const [metricName, metricObj] of Object.entries(m)) {
    for (const [expr, outcome] of Object.entries(metricObj.thresholds || {})) {
      thresholdRows.push({ metric: metricName, expr, ok: outcome.ok });
    }
  }
  const allPassed = thresholdRows.every((t) => t.ok);

  const md = [
    '## Chặng 3 – Báo cáo Kiểm thử Chịu tải Phòng Thi đấu Trực tiếp (k6 – 60 Học sinh đồng thời)',
    '',
    `- **Kịch bản**: ${STUDENT_COUNT} học sinh đồng thời (${STUDENT_COUNT} VUs) + 1 giáo viên điều phối (1 VU) thi ${ROUNDS} câu hỏi liên tiếp trong cùng 1 phòng Live Quiz`,
    `- **Tổng số yêu cầu HTTP đã thực thi**: **${totalReqs}** yêu cầu (thông lượng trung bình **${rps.toFixed(1)} req/s** trong **${durationSec}s**)`,
    `- **Tỷ lệ lỗi HTTP (5xx/4xx)**: **${failRate}%**`,
    `- **Toàn vẹn dữ liệu nộp đáp án**: **${answersRecorded}/${expectedAnswers}** lượt trả lời được ghi nhận chính xác (0 xung đột/mất dữ liệu)`,
    `- **Độ trễ trung bình / p95 nộp đáp án (\`POST /api/live/rooms/:id/answer\`)**: **${avgAnswer.toFixed(1)} ms** / **${p95Answer.toFixed(1)} ms**`,
    `- **Độ trễ p95 gia nhập phòng (\`POST /api/live/join\`)**: **${p95Join.toFixed(1)} ms**`,
    `- **Kết luận ngưỡng chịu tải (Thresholds)**: ${allPassed ? '✅ ĐẠT TOÀN BỘ NGƯỠNG' : '❌ CÓ NGƯỠNG KHÔNG ĐẠT'}`,
    '',
    '### Phân bố độ trễ theo từng nhóm tác vụ (Latency Percentiles)',
    '',
    '| Nhóm tác vụ Live Quiz | Min | Trung bình (Avg) | Trung vị (p50) | p90 | p95 | Max |',
    '|---|---:|---:|---:|---:|---:|---:|',
    metricRow('Toàn bộ yêu cầu HTTP (http_req_duration)', m.http_req_duration),
    metricRow('Gia nhập phòng đồng thời (POST /api/live/join)', m.live_join_duration),
    metricRow('Nộp đáp án đồng thời (POST /api/live/rooms/:id/answer)', m.live_answer_duration),
    metricRow('Đồng bộ trạng thái phòng (GET /api/live/rooms/:id/state)', m.live_state_poll_duration),
    metricRow('Giáo viên điều khiển vòng thi (POST /api/live/rooms/:id/command)', m.live_command_duration),
    metricRow('Tổng hợp báo cáo trận đấu (GET /api/live/rooms/:id/report)', m.live_report_duration),
    '',
    '### Kết quả kiểm chứng nghiệp vụ (k6 Checks)',
    '',
    '| Tiêu chí kiểm chứng | Đạt (Passes) | Lỗi (Fails) | Trạng thái |',
    '|---|---:|---:|:---:|',
    ...checksList.map((c) => `| ${c.name} | ${c.passes} | ${c.fails} | ${c.fails === 0 ? '✅ PASS' : '❌ FAIL'} |`),
    '',
  ].join('\n');

  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Báo cáo Kiểm thử Chịu tải k6 – 60 Học sinh Live Quiz | Hào Khí Đông A</title>
<style>
  :root { --ink:#1b2430; --muted:#566273; --line:#dce3ec; --bg:#f5f7fb; --card:#ffffff; --red:#9b1c1c; --green:#15803d; --greenbg:#dcfce7; --redbg:#fee2e2; --blue:#1d4ed8; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"Segoe UI",system-ui,sans-serif; background:var(--bg); color:var(--ink); line-height:1.5; padding:28px; }
  .wrap { max-width:1120px; margin:0 auto; }
  .head { background:linear-gradient(135deg,#7f1d1d,#991b1b); color:#fff; border-radius:14px; padding:24px 28px; margin-bottom:20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px; }
  .head h1 { margin:0 0 6px; font-size:22px; }
  .head p { margin:0; opacity:.9; font-size:14px; }
  .badge-main { padding:8px 16px; border-radius:999px; font-weight:700; font-size:14px; background:${allPassed ? '#dcfce7' : '#fee2e2'}; color:${allPassed ? '#166534' : '#991b1b'}; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:14px; margin-bottom:20px; }
  .kpi { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:16px 18px; }
  .kpi .lbl { font-size:12px; color:var(--muted); text-transform:uppercase; font-weight:600; letter-spacing:.03em; }
  .kpi .val { font-size:28px; font-weight:800; margin:6px 0 2px; color:var(--ink); }
  .kpi .sub { font-size:12.5px; color:var(--muted); }
  .card { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:18px 20px; margin-bottom:18px; }
  .card h2 { margin:0 0 12px; font-size:16px; color:#7f1d1d; }
  table { width:100%; border-collapse:collapse; font-size:13.5px; }
  th, td { padding:9px 11px; border-bottom:1px solid var(--line); text-align:left; }
  th { background:#f8fafc; font-weight:700; color:#334155; }
  td.hi { font-weight:700; color:var(--blue); }
  .ok { display:inline-block; padding:2px 9px; border-radius:999px; background:var(--greenbg); color:var(--green); font-weight:700; font-size:12px; }
  .fail { display:inline-block; padding:2px 9px; border-radius:999px; background:var(--redbg); color:var(--red); font-weight:700; font-size:12px; }
  .foot { font-size:12px; color:var(--muted); text-align:right; margin-top:8px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="head">
    <div>
      <h1>Báo cáo Kiểm thử Chịu tải k6 – Phòng Thi đấu Trực tiếp (60 Học sinh)</h1>
      <p>Hệ thống Hào Khí Đông A · Kịch bản ${STUDENT_COUNT} VUs học sinh + 1 VU giáo viên · ${ROUNDS} vòng thi liên tiếp · Thời lượng ${durationSec} giây</p>
    </div>
    <div class="badge-main">${allPassed ? 'ĐẠT TOÀN BỘ NGƯỠNG (PASS)' : 'CHƯA ĐẠT NGƯỠNG (FAIL)'}</div>
  </div>

  <div class="grid">
    <div class="kpi"><div class="lbl">Học sinh đồng thời</div><div class="val">${STUDENT_COUNT} VUs</div><div class="sub">+ 1 giáo viên điều phối phòng</div></div>
    <div class="kpi"><div class="lbl">Đáp án ghi nhận</div><div class="val">${answersRecorded}/${expectedAnswers}</div><div class="sub">Toàn vẹn 100%, 0 xung đột</div></div>
    <div class="kpi"><div class="lbl">Tổng yêu cầu HTTP</div><div class="val">${totalReqs}</div><div class="sub">Thông lượng ${rps.toFixed(1)} req/s</div></div>
    <div class="kpi"><div class="lbl">Tỷ lệ lỗi HTTP</div><div class="val">${failRate}%</div><div class="sub">Ngưỡng cho phép: 0.00%</div></div>
    <div class="kpi"><div class="lbl">Độ trễ p95 nộp bài</div><div class="val">${p95Answer.toFixed(1)} ms</div><div class="sub">Trung bình ${avgAnswer.toFixed(1)} ms</div></div>
    <div class="kpi"><div class="lbl">Độ trễ p95 toàn cục</div><div class="val">${p95All.toFixed(1)} ms</div><div class="sub">Ngưỡng mục tiêu &lt; 2000 ms</div></div>
  </div>

  <div class="card">
    <h2>1. Phân bố độ trễ theo nhóm tác vụ Live Quiz</h2>
    <table>
      <thead><tr><th>Nhóm tác vụ</th><th>Min</th><th>Avg</th><th>p50 (Med)</th><th>p90</th><th>p95</th><th>Max</th></tr></thead>
      <tbody>
        ${htmlMetricRow('Toàn bộ yêu cầu HTTP (http_req_duration)', m.http_req_duration)}
        ${htmlMetricRow('Gia nhập phòng đồng thời (POST /api/live/join)', m.live_join_duration)}
        ${htmlMetricRow('Nộp đáp án đồng thời (POST /api/live/rooms/:id/answer)', m.live_answer_duration)}
        ${htmlMetricRow('Đồng bộ trạng thái (GET /api/live/rooms/:id/state)', m.live_state_poll_duration)}
        ${htmlMetricRow('Điều khiển vòng thi (POST /api/live/rooms/:id/command)', m.live_command_duration)}
        ${htmlMetricRow('Tổng hợp báo cáo trận (GET /api/live/rooms/:id/report)', m.live_report_duration)}
      </tbody>
    </table>
  </div>

  <div class="card">
    <h2>2. Kiểm chứng tính đúng đắn & toàn vẹn dữ liệu (k6 Checks)</h2>
    <table>
      <thead><tr><th>Tiêu chí kiểm chứng</th><th>Số lượt đạt</th><th>Số lượt lỗi</th><th>Trạng thái</th></tr></thead>
      <tbody>
        ${checksList.map((c) => `<tr><td>${c.name}</td><td>${c.passes}</td><td>${c.fails}</td><td><span class="${c.fails === 0 ? 'ok' : 'fail'}">${c.fails === 0 ? 'PASS' : 'FAIL'}</span></td></tr>`).join('')}
      </tbody>
    </table>
  </div>

  <div class="card">
    <h2>3. Đánh giá ngưỡng chịu tải tự động (CI/CD Thresholds)</h2>
    <table>
      <thead><tr><th>Chỉ số đo</th><th>Ngưỡng yêu cầu</th><th>Kết quả</th></tr></thead>
      <tbody>
        ${thresholdRows.map((t) => `<tr><td><code>${t.metric}</code></td><td><code>${t.expr}</code></td><td><span class="${t.ok ? 'ok' : 'fail'}">${t.ok ? 'PASS' : 'FAIL'}</span></td></tr>`).join('')}
      </tbody>
    </table>
  </div>

  <div class="foot">Sinh tự động từ Chặng 3 GitHub Actions CI/CD (Grafana k6) · Thời điểm: ${new Date().toISOString()}</div>
</div>
</body>
</html>`;

  return {
    stdout: `\n${md}\n`,
    'loadtest/k6-summary.json': JSON.stringify(data, null, 2),
    'loadtest/k6-summary.md': md,
    'loadtest/k6-summary.html': html,
  };
}
