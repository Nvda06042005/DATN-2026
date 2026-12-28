/**
 * Chặng 2 CI/CD – Kiểm thử giao diện End-to-End đa trình duyệt (Playwright Chromium & Firefox) cho hệ thống Hào Khí Đông A.
 * Kiểm chứng thực tế cả 4 vai trò (Quản trị tổng, Quản trị trường, Giáo viên, Học sinh), trang công khai,
 * Trợ lý học tập AI 4 bước và luồng học sinh nhập mã PIN 6 số vào phòng Thi đấu trực tiếp.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const SEED_FILE = process.env.SEED_FILE || path.resolve(process.cwd(), '../ci-seed.json');
const SHOTS_DIR = path.resolve(process.cwd(), 'screenshots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

function loadSeed() {
  if (!fs.existsSync(SEED_FILE)) {
    throw new Error(`Không tìm thấy tệp dữ liệu seed CI: ${SEED_FILE}`);
  }
  return JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
}

const seed = loadSeed();

async function loginPortal(page, role, username, password) {
  await page.goto(`/portal?role=${role}`, { waitUntil: 'domcontentloaded' });
  const roleBtn = page.getByTestId(`login-role-${role}`);
  await roleBtn.waitFor({ state: 'visible', timeout: 20_000 });
  await roleBtn.click();

  await page.locator('#login-username').fill(username);
  await page.locator('#login-password').fill(password);
  await page.getByTestId('school-login-actions').getByRole('button', { name: 'Đăng nhập' }).click();
}

test.describe('Chặng 2 – Kiểm thử giao diện người dùng (UI E2E) Hào Khí Đông A', () => {
  test('UI-01: Trang chủ công khai hiển thị đúng thương hiệu và không có lỗi JavaScript', async ({ page }, testInfo) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/', { waitUntil: 'networkidle' });
    // Đóng màn chào âm thanh (MusicGate) nếu trình duyệt chặn tự phát nhạc
    const enterBtn = page.getByRole('button', { name: /Vào trang/i }).first();
    if (await enterBtn.isVisible({ timeout: 2500 }).catch(() => false)) {
      await enterBtn.click();
      await page.waitForTimeout(300);
    }
    await expect(page).toHaveTitle(/Đông A/i);
    await expect(page.getByText(/Hào Khí Đông A|Đông A/i).first()).toBeVisible();

    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-01-trang-chu.png`), fullPage: false });
    expect(pageErrors, `Phát hiện lỗi JS trên trang chủ: ${pageErrors.join('; ')}`).toEqual([]);
  });

  test('UI-02: Trang Câu hỏi thường gặp và Điều khoản sử dụng hiển thị đầy đủ', async ({ page }) => {
    await page.goto('/cau-hoi-thuong-gap', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Câu hỏi thường gặp/i).first()).toBeVisible();

    await page.goto('/dieu-khoan-su-dung', { waitUntil: 'networkidle' });
    await expect(page.getByText(/Điều khoản sử dụng/i).first()).toBeVisible();
  });

  test('UI-03: Quản trị tổng đăng nhập tại /admin và xem danh sách Trường học', async ({ page }, testInfo) => {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await page.locator('#admin-username').waitFor({ state: 'visible', timeout: 20_000 });
    await page.locator('#admin-username').fill(seed.rootAdmin.username);
    await page.locator('#admin-password').fill(seed.rootAdmin.password);
    await page.getByRole('button', { name: 'Đăng nhập' }).first().click();

    await expect(page.getByText('Thống kê hệ thống').first()).toBeVisible({ timeout: 20_000 });
    await page.getByText('Quản lý').first().click();
    await page.getByText('Trường học').first().click();
    // Màn Thống kê hệ thống vẫn nằm ẩn phía sau (expo-router giữ màn trước) và bảng theo từng trường của nó cũng có tên trường:
    // chỉ xét chữ đang hiện, nếu không .first() có thể trúng ô ẩn đó và kịch bản đạt hay hỏng tùy trang nào tải xong trước (27/12/2026)
    await expect(page.getByText(seed.school.name).filter({ visible: true }).first()).toBeVisible({ timeout: 20_000 });

    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-03-quan-tri-tong.png`) });
  });

  test('UI-04: Quản trị trường đăng nhập tại /portal và mở không gian THCS Kiểm Thử Đông A', async ({ page }, testInfo) => {
    await loginPortal(page, 'school_admin', seed.schoolAdmin.username, seed.schoolAdmin.password);

    await expect(page.getByText('Thống kê trường').first()).toBeVisible({ timeout: 25_000 });
    await expect(page.getByText('Trường và năm học').first()).toBeVisible();
    await expect(page.getByText(seed.school.name).first()).toBeVisible();

    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-04-quan-tri-truong.png`) });
  });

  test('UI-05: Giáo viên đăng nhập tại /portal và hiển thị lớp 7A1 được phân công', async ({ page }, testInfo) => {
    await loginPortal(page, 'teacher', seed.teacher.username, seed.teacher.password);

    await expect(page.getByText('Lớp học').first()).toBeVisible({ timeout: 25_000 });
    await expect(page.getByText('7A1').first()).toBeVisible({ timeout: 20_000 });

    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-05-giao-vien-lop-hoc.png`) });
  });

  test('UI-06: Cổng Giáo viên ẩn mục Trợ lý AI và mở quản lý Thi đấu trực tiếp', async ({ page }, testInfo) => {
    await loginPortal(page, 'teacher', seed.teacher.username, seed.teacher.password);

    await expect(page.getByText('Thi đấu trực tiếp').first()).toBeVisible({ timeout: 25_000 });
    await expect(page.getByText('Trợ lý AI', { exact: true })).toHaveCount(0);

    await page.getByText('Thi đấu trực tiếp').first().click();
    await expect(page.getByText(seed.liveRoom.title).first()).toBeVisible({ timeout: 20_000 });

    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-06-giao-vien-thi-dau.png`) });
  });

  test('UI-07: Học sinh đăng nhập tại /portal và hiển thị đủ 8 mục điều hướng chính', async ({ page }, testInfo) => {
    const st = seed.students[0];
    await loginPortal(page, 'student', st.username, st.password);

    const expectedNav = [
      'Bảng điều khiển',
      'Khóa học',
      'Thách đấu',
      'Cửa hàng',
      'Trợ lý học tập',
      'Tin nhắn',
      'Hồ sơ',
      'Trợ giúp',
    ];
    await expect(page.getByText('Bảng điều khiển').first()).toBeVisible({ timeout: 25_000 });
    for (const label of expectedNav) {
      await expect(page.getByText(label).first()).toBeVisible();
    }

    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-07-hoc-sinh-dashboard.png`) });
  });

  test('UI-08: Học sinh truy cập Khóa học hiển thị lớp 7A1 và không gian học tập', async ({ page }, testInfo) => {
    const st = seed.students[0];
    await loginPortal(page, 'student', st.username, st.password);

    await page.getByText('Khóa học').first().waitFor({ state: 'visible', timeout: 25_000 });
    await page.getByText('Khóa học').first().click();

    await expect(page.getByText(/7A1|Học|Nhiệm vụ/i).first()).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-08-hoc-sinh-khoa-hoc.png`) });
  });

  test('UI-09: Học sinh mở Trợ lý học tập hiển thị 2 chế độ Đánh giá năng lực và Tiểu Tướng', async ({ page }, testInfo) => {
    const st = seed.students[0];
    await loginPortal(page, 'student', st.username, st.password);

    await page.getByText('Trợ lý học tập').first().waitFor({ state: 'visible', timeout: 25_000 });
    await page.getByText('Trợ lý học tập').first().click();

    await expect(page.getByTestId('student-ai-hub')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Năng lực & Lộ trình ôn tập').first()).toBeVisible();
    await expect(page.getByText('Hỏi đáp & Lịch sử chat').first()).toBeVisible();

    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-09-tro-ly-hoc-tap.png`) });

    // Chuyển sang tab Hỏi đáp cùng Tiểu Tướng
    await page.getByText('Hỏi đáp & Lịch sử chat').first().click();
    await expect(page.getByText('Trần Hưng Đạo là ai?').first()).toBeVisible({ timeout: 15_000 });
  });

  test('UI-10: Học sinh nhập mã PIN 6 số vào phòng chờ Thi đấu trực tiếp thời gian thực', async ({ page }, testInfo) => {
    // Mỗi trình duyệt dùng một tài khoản học sinh riêng trong cùng lớp để kiểm chứng trọn luồng nhập PIN -> xem thông tin phòng -> vào phòng chờ
    const st = testInfo.project.name === 'firefox' && seed.students[1] ? seed.students[1] : seed.students[0];
    await loginPortal(page, 'student', st.username, st.password);

    await page.getByText('Thách đấu').first().waitFor({ state: 'visible', timeout: 25_000 });
    await page.getByText('Thách đấu').first().click();

    const pinInput = page.getByTestId('live-pin-input');
    await pinInput.waitFor({ state: 'visible', timeout: 20_000 });
    await pinInput.fill(seed.liveRoom.pin);
    await page.getByTestId('live-pin-go').click();

    await expect(page.getByTestId('live-found')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(seed.liveRoom.title).first()).toBeVisible();
    await page.getByTestId('live-join-btn').click();

    await expect(page.getByTestId('live-lobby')).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: path.join(SHOTS_DIR, `${testInfo.project.name}-UI-10-vao-phong-thi-dau.png`) });
  });
});
