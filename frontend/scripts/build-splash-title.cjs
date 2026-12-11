#!/usr/bin/env node
/**
 * Sinh tiêu đề "Hào Khí Đông A" của màn chờ trong public/index.html (11/12/2026, người dùng: "lúc load trang … chữ hiện giống như ảnh bìa,
 * có hiệu ứng giống ảnh 2, phong cách chữ cũng vậy"). Màn chờ hiện trước khi có mã và phông chữ, nên tiêu đề là hình vector viết sẵn trong trang:
 *  - "Hào Khí": nét chữ của chính phông Manrope ExtraBold (FONT.heavy) cỡ 96, giãn chữ −3,6 như tiêu đề bìa (components/hero-title.web.tsx);
 *  - "Đông A": nét logo (BRAND_CORE_INK, BRAND_SWASH của constants/brand.ts), cao 106, đặt đúng chỗ như tiêu đề bìa
 *    (đo trên trang chủ 1366 px: logo cách đầu chữ 353,14, chân chữ "Hào Khí" thấp hơn đỉnh logo 93,53).
 * Nét logo vốn dò theo từng điểm ảnh (bậc thang 1 đơn vị, 14,6 KB) nên được làm gọn (Ramer–Douglas–Peucker, sai lệch ≤ 0,9 đơn vị ≈ 0,4 px khi hiện,
 * còn 3,1 KB); đổi mức bằng biến EPS. Màn chờ và hoạt ảnh ánh kim: CSS trong public/index.html (#donga-splash-style), cách đo ở docs/TOC_DO_TRANG.md.
 *
 * Chạy lại khi đổi phông, logo hoặc chữ tiêu đề:  node scripts/build-splash-title.cjs
 * Cần fontkit (có sẵn trong backend/node_modules vì pdfkit dùng).
 */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const loadFontkit = () => {
  for (const id of ['fontkit', path.join(ROOT, '..', 'backend', 'node_modules', 'fontkit')]) {
    try { const m = require(id); return m.openSync ? m : m.default; } catch { /* thử chỗ khác */ }
  }
  throw new Error('Không tìm thấy fontkit: chạy npm install trong backend/ trước.');
};

/** Số đo của tiêu đề bìa (cỡ màn rộng) */
const FONT_SIZE = 96;
const TRACKING = -3.6;
const BASELINE = 93.53;
const BRAND_X = 353.14;
const BRAND_H = 106;
const PAD = 20; // chỗ cho quầng sáng quanh chữ

const r1 = (v) => {
  const s = (Math.round(v * 10) / 10).toFixed(1);
  return (s.endsWith('.0') ? s.slice(0, -2) : s).replace(/^-0$/, '0');
};

function titleOutline() {
  const fontkit = loadFontkit();
  const font = fontkit.openSync(path.join(ROOT, 'node_modules', '@expo-google-fonts', 'manrope', '800ExtraBold', 'Manrope_800ExtraBold.ttf'));
  const run = font.layout('Hào Khí'.normalize('NFC'));
  const k = FONT_SIZE / font.unitsPerEm;
  let x = 0;
  let d = '';
  run.glyphs.forEach((glyph, i) => {
    const pos = run.positions[i];
    const ox = x + pos.xOffset * k;
    const oy = BASELINE - pos.yOffset * k;
    for (const cmd of glyph.path.commands) {
      const a = cmd.args;
      const p = (j) => `${r1(ox + a[j] * k)} ${r1(oy - a[j + 1] * k)}`;
      if (cmd.command === 'moveTo') d += `M${p(0)}`;
      else if (cmd.command === 'lineTo') d += `L${p(0)}`;
      else if (cmd.command === 'quadraticCurveTo') d += `Q${p(0)} ${p(2)}`;
      else if (cmd.command === 'bezierCurveTo') d += `C${p(0)} ${p(2)} ${p(4)}`;
      else if (cmd.command === 'closePath') d += 'Z';
    }
    x += pos.xAdvance * k + TRACKING;
  });
  return { d, width: x };
}

/** Làm gọn một vòng khép kín (Ramer–Douglas–Peucker) */
function simplifyRing(pts, eps) {
  const rdp = (a) => {
    if (a.length < 3) return a;
    const [x1, y1] = a[0];
    const [x2, y2] = a[a.length - 1];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    let worst = 0, at = 0;
    for (let i = 1; i < a.length - 1; i++) {
      const dist = Math.abs(dy * a[i][0] - dx * a[i][1] + x2 * y1 - y2 * x1) / len;
      if (dist > worst) { worst = dist; at = i; }
    }
    if (worst <= eps) return [a[0], a[a.length - 1]];
    const left = rdp(a.slice(0, at + 1));
    return left.slice(0, -1).concat(rdp(a.slice(at)));
  };
  let far = 0, best = -1;
  for (let i = 1; i < pts.length; i++) {
    const dist = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]);
    if (dist > best) { best = dist; far = i; }
  }
  const a = rdp(pts.slice(0, far + 1));
  const b = rdp(pts.slice(far).concat([pts[0]]));
  return a.slice(0, -1).concat(b.slice(0, -1));
}

/** Nét logo trong đơn vị gốc (810 × 230), làm gọn rồi ghi bằng lệnh tương đối; thu nhỏ bằng `transform` của thẻ path */
function brandPath(d, eps = Number(process.env.EPS || 0.9)) {
  let out = '';
  for (const ring of d.split('Z').filter((s) => s.trim())) {
    const nums = ring.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number);
    const pts = [];
    for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
    const simple = simplifyRing(pts, eps);
    let [px, py] = simple[0];
    out += `M${px} ${py}`;
    for (const [x, y] of simple.slice(1)) { out += `l${x - px} ${y - py}`.replace(/ -/g, '-'); px = x; py = y; }
    out += 'z';
  }
  return out;
}

function brandSources() {
  const src = fs.readFileSync(path.join(ROOT, 'constants', 'brand.ts'), 'utf8');
  const get = (name) => {
    const m = src.match(new RegExp(`export const ${name}\\s*=\\s*'([^']*)'`));
    if (!m) throw new Error(`Không thấy ${name} trong constants/brand.ts`);
    return m[1];
  };
  if (!/export const BRAND_HEIGHT = 230;/.test(src)) throw new Error('BRAND_HEIGHT đã đổi: sửa lại tỉ lệ trong script');
  return { ink: get('BRAND_CORE_INK'), swash: get('BRAND_SWASH') };
}

function markup() {
  const hk = titleOutline();
  const brand = brandSources();
  const ink = brandPath(brand.ink);
  const swash = brandPath(brand.swash);
  const right = BRAND_X + (810 * BRAND_H) / 230;
  const brandMove = `translate(${BRAND_X} 0) scale(${+(BRAND_H / 230).toFixed(5)})`;
  const vb = `${-PAD} ${-PAD} ${r1(right + PAD * 2)} ${r1(BRAND_H + PAD * 2)}`;
  // Lớp tĩnh (vẽ một lần), theo tiêu đề bìa đo trên trang chủ (wt9_tmp/v65/s198_do_tieu_de_bia.cjs): "Hào Khí" mực gần đen (#110802) có quầng trắng
  // và đường kem dưới chân nét; logo đỏ son tối ở mép trên, sáng dần xuống phần dưới nét, mép dưới ửng hồng, nét cong chữ A đỏ thẫm.
  const word = [
    `<svg class="dsp-word" viewBox="${vb}" role="img" aria-label="Hào Khí Đông A" focusable="false">`,
    '<defs>',
    `<path id="dsp-hk" d="${hk.d}"/>`,
    `<path id="dsp-da" fill-rule="evenodd" transform="${brandMove}" d="${ink}"/>`,
    `<path id="dsp-ds" fill-rule="evenodd" transform="${brandMove}" d="${swash}"/>`,
    '<clipPath id="dsp-hk-clip"><use href="#dsp-hk"/></clipPath>',
    '<clipPath id="dsp-da-clip"><use href="#dsp-da" clip-rule="evenodd"/><use href="#dsp-ds" clip-rule="evenodd"/></clipPath>',
    '<clipPath id="dsp-da-low"><use href="#dsp-da" y="1.4" clip-rule="evenodd"/><use href="#dsp-ds" y="1.4" clip-rule="evenodd"/></clipPath>',
    '<linearGradient id="dsp-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c0d06"/><stop offset="1" stop-color="#0d0602"/></linearGradient>',
    '<linearGradient id="dsp-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a0806"/><stop offset="0.12" stop-color="#6a0a08"/><stop offset="0.3" stop-color="#940e0b"/><stop offset="0.5" stop-color="#b4130e"/><stop offset="0.66" stop-color="#c42a22"/><stop offset="0.78" stop-color="#b0150f"/><stop offset="1" stop-color="#7a0c09"/></linearGradient>',
    '<linearGradient id="dsp-swash" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a100c"/><stop offset="0.5" stop-color="#520a08"/><stop offset="1" stop-color="#300504"/></linearGradient>',
    '<filter id="dsp-glow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>',
    '</defs>',
    '<use href="#dsp-hk" fill="#ffffff" fill-opacity="0.9" filter="url(#dsp-glow)"/>',
    '<use href="#dsp-hk" y="2" fill="#fffaeb" fill-opacity="0.95"/>',
    '<use href="#dsp-hk" fill="url(#dsp-ink)"/>',
    // logo: cả hình màu đỏ hồng (còn lại thành mép dưới hơi sáng), hình dời lên 1,6 màu đỏ đen (còn lại thành mép trên), thân là phần giao còn lại
    '<use href="#dsp-da" fill="#a8282c"/><use href="#dsp-ds" fill="#7a1c1e"/>',
    '<g clip-path="url(#dsp-da-clip)"><use href="#dsp-da" y="-1.6" fill="#3a0604"/><use href="#dsp-ds" y="-1.6" fill="#2a0403"/>',
    '<g clip-path="url(#dsp-da-low)"><use href="#dsp-da" y="-1.6" fill="url(#dsp-red)"/><use href="#dsp-ds" y="-1.6" fill="url(#dsp-swash)"/></g></g>',
    '</svg>',
  ].join('');
  // Lớp ánh kim (thẻ svg riêng): thay hiệu ứng kim loại lỏng WebGL của bìa (chỉ chạy được khi đã có mã). Các mảng ánh đồng nằm ở nửa dưới nét "Hào Khí",
  // vệt bóng hồng ở phần dưới nét logo và trong đỉnh chữ A; ba nhóm trôi ngang qua lại (CSS animation trên `transform`, mỗi nhóm một nhịp)
  // nên ánh sáng đổi chỗ trong nét chữ như mặt kim loại. Giảm chuyển động thì các mảng đứng yên.
  const blob = (fill, [cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${fill})"/>`;
  // Như bìa: ánh đồng dồn nhiều ở "Hào" và chân chữ "K", "hí" thưa hơn (đo vị trí mảng sáng trên 4 khung hình của bìa)
  const AMBER_A = [[-30, 80, 40, 26], [30, 78, 36, 28], [86, 84, 40, 22], [140, 78, 38, 28], [196, 88, 30, 14], [250, 88, 22, 10], [300, 89, 24, 10], [352, 80, 34, 24]];
  const AMBER_B = [[10, 88, 22, 9], [110, 90, 24, 9], [160, 86, 18, 9], [320, 91, 16, 6]];
  const GLOSS = [[378, 74, 20, 10], [436, 66, 14, 14], [474, 78, 18, 10], [520, 76, 22, 9], [570, 98, 18, 8], [641, 30, 9, 16], [690, 70, 28, 7], [612, 80, 12, 6]];
  const sheen = [
    `<svg class="dsp-sheen" viewBox="${vb}" aria-hidden="true" focusable="false">`,
    '<defs>',
    '<radialGradient id="dsp-amber"><stop offset="0" stop-color="#d47a3c"/><stop offset="0.25" stop-color="#a8481a" stop-opacity="0.95"/><stop offset="0.55" stop-color="#5e1c08" stop-opacity="0.6"/><stop offset="1" stop-color="#1a0703" stop-opacity="0"/></radialGradient>',
    '<radialGradient id="dsp-amber-hi"><stop offset="0" stop-color="#f0a070" stop-opacity="0.7"/><stop offset="0.5" stop-color="#b0582a" stop-opacity="0.35"/><stop offset="1" stop-color="#5e1c08" stop-opacity="0"/></radialGradient>',
    '<radialGradient id="dsp-gloss"><stop offset="0" stop-color="#ffb0b4" stop-opacity="0.9"/><stop offset="0.4" stop-color="#e0505a" stop-opacity="0.45"/><stop offset="1" stop-color="#c02020" stop-opacity="0"/></radialGradient>',
    '</defs>',
    `<g clip-path="url(#dsp-hk-clip)"><g class="dsp-flow dsp-flow-a">${AMBER_A.map((e) => blob('dsp-amber', e)).join('')}</g><g class="dsp-flow dsp-flow-b">${AMBER_B.map((e) => blob('dsp-amber-hi', e)).join('')}</g></g>`,
    `<g clip-path="url(#dsp-da-clip)"><g class="dsp-flow dsp-flow-c">${GLOSS.map((e) => blob('dsp-gloss', e)).join('')}</g></g>`,
    '</svg>',
  ].join('');
  return { html: `<div class="dsp-title">${word}${sheen}</div>`, sizes: { hk: hk.d.length, ink: ink.length, swash: swash.length, width: r1(right) } };
}

const START = '<!-- dsp-title: tạo bằng scripts/build-splash-title.cjs, không sửa tay -->';
const END = '<!-- /dsp-title -->';
const file = path.join(ROOT, 'public', 'index.html');
const html = fs.readFileSync(file, 'utf8');
const eol = html.includes('\r\n') ? '\r\n' : '\n'; // giữ kiểu xuống dòng của tệp (Git trên Windows có thể lấy ra CRLF)
const { html: title, sizes } = markup();
// thụt lề theo dòng đánh dấu có sẵn (khối tiêu đề nằm trong .dsp-stack), để chạy lại không đổi tệp
const indent = html.includes(START) ? html.slice(0, html.indexOf(START)).match(/[ \t]*$/)[0] : '      ';
const block = `${START}${eol}${indent}${title}${eol}${indent}${END}`;
let next;
if (html.includes(START)) {
  next = html.slice(0, html.indexOf(START)) + block + html.slice(html.indexOf(END) + END.length);
} else {
  const old = /<div class="dsp-title">[\s\S]*?<\/div>\r?\n/;
  if (!old.test(html)) throw new Error('Không thấy chỗ đặt tiêu đề màn chờ trong public/index.html');
  next = html.replace(old, `${block}${eol}`);
}
fs.writeFileSync(file, next);
console.log('Đã ghi tiêu đề màn chờ vào public/index.html', sizes);
