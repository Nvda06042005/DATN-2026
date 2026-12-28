#!/usr/bin/env node
/**
 * Đọc kết quả JSON của Playwright (e2e/results.json) và tạo bảng tổng hợp tiếng Việt
 * cho GitHub Actions Step Summary + tệp e2e/ui-summary.md.
 */
import fs from 'node:fs';
import path from 'node:path';

const resultsPath = path.resolve(process.cwd(), 'results.json');
if (!fs.existsSync(resultsPath)) {
  console.error('Không tìm thấy tệp e2e/results.json');
  process.exit(1);
}

const report = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));
const rows = [];

function formatBrowserName(projectName) {
  const raw = String(projectName || 'chromium').toLowerCase();
  if (raw === 'chromium') return 'Chromium';
  if (raw === 'firefox') return 'Firefox';
  if (raw === 'webkit') return 'WebKit';
  return projectName || 'Chromium';
}

function walk(suite) {
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      const last = t.results?.[t.results.length - 1];
      const status = t.status === 'expected' || last?.status === 'passed' ? 'PASS' : 'FAIL';
      rows.push({
        browser: formatBrowserName(t.projectName),
        title: spec.title,
        status,
        durationMs: last?.duration ?? 0,
      });
    }
  }
  for (const child of suite.suites || []) walk(child);
}
for (const s of report.suites || []) walk(s);

const passed = rows.filter((r) => r.status === 'PASS').length;
const total = rows.length;
const totalSec = (rows.reduce((sum, r) => sum + r.durationMs, 0) / 1000).toFixed(2);
const rate = total ? ((passed / total) * 100).toFixed(2) : '0.00';

const browsers = [...new Set(rows.map((r) => r.browser))];
const browserSummary = browsers
  .map((b) => {
    const sub = rows.filter((r) => r.browser === b);
    const subPass = sub.filter((r) => r.status === 'PASS').length;
    return `${b}: ${subPass}/${sub.length}`;
  })
  .join(' | ');

const lines = [
  '## Chặng 2 – Báo cáo Kiểm thử Giao diện End-to-End đa trình duyệt (Playwright Chromium & Firefox)',
  '',
  `- **Tổng số ca kiểm thử UI**: ${passed}/${total} đạt (${rate}%) — ${browserSummary}`,
  `- **Tổng thời gian thực thi**: ${totalSec} giây`,
  `- **Trình duyệt**: ${browsers.join(' & ')} Desktop (1440×900, locale vi-VN)`,
  '',
  '| STT | Trình duyệt | Ca kiểm thử giao diện | Kết quả | Thời gian |',
  '|---:|:---:|---|:---:|---:|',
  ...rows.map((r, i) => `| ${i + 1} | ${r.browser} | ${r.title} | ${r.status === 'PASS' ? '✅ PASS' : '❌ FAIL'} | ${(r.durationMs / 1000).toFixed(2)}s |`),
  '',
];

const md = lines.join('\n');
fs.writeFileSync(path.resolve(process.cwd(), 'ui-summary.md'), md, 'utf8');
console.log(md);

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`, 'utf8');
}
if (process.env.GITHUB_ACTIONS) {
  console.log(`::notice title=Stage 2 Playwright UI (Chromium & Firefox)::Passed=${passed}/${total} (${rate}%) | ${browserSummary} | Duration=${totalSec}s`);
}
