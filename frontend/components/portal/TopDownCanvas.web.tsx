/**
 * Engine Game 2D Top-Down toàn màn hình (60fps) nâng cấp đồ họa minh họa 2D chi tiết + 5 chế độ chơi đa dạng:
 *   1. `council-plan`: Bàn kế sách & lên kế hoạch trực tiếp trên bản đồ 2D (Bình Than – Diên Hồng, Sa bàn Nội Bàng).
 *   2. `thanh-da`: Thực thi kế Vườn không nhà trống (Thanh dã): sơ tán kho lương xuống thuyền & phá cầu cản địch (Phù Lỗ – Thăng Long, Mạn Trò).
 *   3. `stealth-sabotage`: Thủy đặc công Yết Kiêu lặn sâu tàng hình tránh đèn tuần tra & đục thủng đáy chiến thuyền đêm.
 *   4. `bach-dang-master`: Trận Bạch Đằng 4 giai đoạn thực thụ (Triều rút tự tay cắm cọc gỗ lim → Triều cường dụ địch qua bãi cọc → Nước rút cọc nhô làm địch mắc bẫy & thả bè hỏa công → Bắt sống Ô Mã Nhi & Phàn Tiếp). Có cơ chế SAI-PHẠT thật nếu cắm cọc chắn cửa lạch mai phục, phóng hỏa công quá sớm khi triều cao, hoặc để hạm đội địch lọt khe hở thoát ra biển!
 *   5. `combat-push`: Các trận then chốt giàu bối cảnh (Bình Lệ Nguyên hộ giá xuống bến Lãnh Mỹ, Đông Bộ Đầu đánh úp đêm đuốc, Hàm Tử cùng quân Tống Triệu Trung, Chương Dương phá đồn giải phóng Thăng Long, Vạn Kiếp – Tây Kết diệt Toa Đô & Thoát Hoan chui ống đồng, Hải chiến Vân Đồn diệt 70 thuyền lương Trương Văn Hổ).
 *
 * Điều khiển kép: WASD / Phím mũi tên + Space VÀ Chạm/Nhấp chuột mặt đất + Minimap chiến thuật + Mũi tên vàng + Nút kỹ năng lớn ngữ cảnh.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import { Anchor, Compass, Flame, Hammer, ScrollText, Shield, Sparkles, Swords, Waves } from 'lucide-react-native';
import type { BattlefieldTheme, EnemyArchetype, TopDownChapter } from '@/lib/topdown-chapters';
import { Txt } from '@/components/ui';

export interface TopDownBattleOutcome {
  won: boolean;
  stars: number;
  score: number;
  defeated: number;
  hpPercent: number;
  elapsedSec: number;
  mistakes?: string[];
  failReason?: string;
}

export interface TopDownCanvasProps {
  chapter: TopDownChapter;
  tacticBuff: boolean;
  paused: boolean;
  weaponCode?: string | null;
  onFinish: (result: TopDownBattleOutcome) => void;
  onHudTick?: (hud: {
    hp: number; maxHp: number; defeated: number; target: number; score: number;
    bossActive: boolean; tideLabel: string | null; phaseLabel: string;
  }) => void;
}

interface BattleWeaponSpec {
  code: string;
  name: string;
  dmgMul: number;
  cd: number;
  reach: number;
  slashColor: string;
  stunSec?: number;
  wideArc?: boolean;
  ranged?: { count: number; spread: number; speed: number; color: string; radius: number; life: number; fire?: boolean };
}

const BATTLE_WEAPONS: Record<string, BattleWeaponSpec> = {
  'gay-tre': { code: 'gay-tre', name: 'Gậy tre', dmgMul: 1.0, cd: 0.36, reach: 112, slashColor: '#fde047' },
  'kiem-sat': { code: 'kiem-sat', name: 'Kiếm sắt', dmgMul: 1.15, cd: 0.30, reach: 118, slashColor: '#e2e8f0' },
  'truong-thuong': { code: 'truong-thuong', name: 'Trường thương Đông A', dmgMul: 1.18, cd: 0.34, reach: 158, slashColor: '#fbbf24' },
  'dai-dao': { code: 'dai-dao', name: 'Đại đao Sát Thát', dmgMul: 1.38, cd: 0.44, reach: 140, slashColor: '#ef4444', wideArc: true },
  'song-chuy': { code: 'song-chuy', name: 'Song chùy đồng cổ', dmgMul: 1.28, cd: 0.42, reach: 118, slashColor: '#f59e0b', stunSec: 0.95 },
  'cung-no': {
    code: 'cung-no', name: 'Cung nỏ', dmgMul: 1.06, cd: 0.34, reach: 116, slashColor: '#fde68a',
    ranged: { count: 1, spread: 0, speed: 520, color: '#fef08a', radius: 6, life: 0.95 },
  },
  'hoa-tien': {
    code: 'hoa-tien', name: 'Hỏa tiễn Thần cơ', dmgMul: 0.86, cd: 0.48, reach: 116, slashColor: '#fb923c',
    ranged: { count: 3, spread: 0.16, speed: 465, color: '#f97316', radius: 7, life: 0.95, fire: true },
  },
  'long-tuyen-kiem': {
    code: 'long-tuyen-kiem', name: 'Bảo kiếm Long Tuyền', dmgMul: 1.32, cd: 0.28, reach: 136, slashColor: '#fde047',
    ranged: { count: 1, spread: 0, speed: 540, color: '#facc15', radius: 8, life: 0.65 },
  },
};

const weaponSpecOf = (code?: string | null): BattleWeaponSpec => BATTLE_WEAPONS[code ?? 'gay-tre'] ?? BATTLE_WEAPONS['gay-tre'];

const WORLD_W = 1480;
const WORLD_H = 880;

interface Vec2 { x: number; y: number }
interface Stake { x: number; y: number; h: number; inShoal: boolean; badMouth: boolean }
interface EnemyEnt {
  id: number; name: string; kind: EnemyArchetype['kind']; isBoss: boolean;
  x: number; y: number; hp: number; maxHp: number; speed: number; damage: number;
  ranged: boolean; color: string; accent: string; radius: number;
  atkCd: number; hitFlash: number; stunTimer: number; burnTimer: number; stuckTimer: number;
  patrolAngle?: number; alerted?: boolean; sinking?: number;
}
interface ProjEnt { x: number; y: number; vx: number; vy: number; fromAlly: boolean; damage: number; color: string; radius: number; life: number; fire?: boolean }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string }
interface FloatText { x: number; y: number; text: string; color: string; life: number; maxLife: number }
interface SlashArc { x: number; y: number; angle: number; radius: number; color: string; life: number; maxLife: number }
interface PlanNodeState {
  id: string; x: number; y: number; label: string; role: string;
  icon: 'scroll' | 'granary' | 'bridge' | 'banner' | 'trap' | 'king' | 'boat';
  actionText: string; doneText: string; done: boolean; progress: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(bx - ax, by - ay);
const isWaterChapter = (t: BattlefieldTheme) => t === 'van-don' || t === 'luc-dau-dem' || t === 'bach-dang';

/** Vùng bãi cạn chiến lược sông Bạch Đằng (ngã ba sông Chanh) nơi cần cắm cọc gỗ lim */
const BD_SHOAL = { x: 520, y: 235, w: 510, h: 410 };
/** 2 cửa lạch mai phục của quân ta (cấm cắm cọc chắn cửa lạch thả bè hỏa công!) */
const BD_CREEK_MOUTHS = [
  { x: 640, y: 150, w: 170, h: 75 },
  { x: 850, y: 655, w: 170, h: 75 },
];
const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) =>
  x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** Dựng sẵn lớp nền minh họa 2D chi tiết lên offscreen canvas (vẽ 1 lần mỗi chương -> giữ 60fps tuyệt đối!) */
function buildTerrainLayer(theme: BattlefieldTheme): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const g = c.getContext('2d');
  if (!g) return c;

  const water = isWaterChapter(theme);
  const bgMap: Record<BattlefieldTheme, [string, string]> = {
    'binh-le-nguyen': ['#4e7b3b', '#3f6830'],
    'thang-long-phu-lo': ['#6a8444', '#556e35'],
    'dong-bo-dau': ['#1d2c3c', '#152230'],
    'binh-than-dien-hong': ['#5a8244', '#466a34'],
    'man-tro': ['#246c8a', '#1b5570'],
    'ham-tu': ['#4b763f', '#3c6132'],
    'chuong-duong': ['#4c7241', '#3b5b32'],
    'van-kiep-tay-ket': ['#4c6e35', '#3a5728'],
    'van-don': ['#115872', '#0b4257'],
    'luc-dau-dem': ['#0e2538', '#081726'],
    'noi-bang-chi-lang': ['#385932', '#294425'],
    'bach-dang': ['#196179', '#124a5e'],
  };
  const [c1, c2] = bgMap[theme];
  const grad = g.createLinearGradient(0, 0, 0, WORLD_H);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  g.fillStyle = grad;
  g.fillRect(0, 0, WORLD_W, WORLD_H);

  // Họa tiết địa hình nhiều lớp (cỏ, ruộng bậc thang, cát, sỏi)
  if (!water) {
    for (let i = 0; i < 160; i++) {
      const rx = ((i * 211 + 37) % (WORLD_W - 80)) + 40;
      const ry = ((i * 149 + 53) % (WORLD_H - 80)) + 40;
      g.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 210, 0.055)' : 'rgba(20, 42, 16, 0.08)';
      g.beginPath();
      g.ellipse(rx, ry, 28 + (i % 34), 14 + (i % 18), (i % 5) * 0.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Helper vẽ mái đình / cung điện cổ Việt Nam 2D Top-Down chi tiết
  const drawPavilion = (x: number, y: number, w: number, h: number, roof: string, label: string) => {
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.fillRect(x + 8, y + 10, w, h);
    // Sân gạch lát đá
    g.fillStyle = '#c8b48e';
    g.fillRect(x - 14, y - 14, w + 28, h + 28);
    g.strokeStyle = '#9c835b';
    g.lineWidth = 2;
    g.strokeRect(x - 14, y - 14, w + 28, h + 28);
    // Mái ngói cong 2 tầng
    g.fillStyle = roof;
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#f6c445';
    g.lineWidth = 3;
    g.strokeRect(x + 4, y + 4, w - 8, h - 8);
    // Sống mái vàng
    g.strokeStyle = '#fde68a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x + 14, y + h / 2);
    g.lineTo(x + w - 14, y + h / 2);
    g.stroke();
    // Đường gân ngói
    g.strokeStyle = 'rgba(0,0,0,0.2)';
    g.lineWidth = 1;
    for (let tx = x + 14; tx < x + w - 10; tx += 14) {
      g.beginPath(); g.moveTo(tx, y + 4); g.lineTo(tx, y + h - 4); g.stroke();
    }
    g.fillStyle = '#fef9c3';
    g.font = 'bold 13px sans-serif';
    g.textAlign = 'center';
    g.fillText(label, x + w / 2, y + h + 28);
    g.restore();
  };

  // Helper vẽ nhà mái tranh & cây xanh bóng đổ
  const drawTree = (x: number, y: number, r: number, dark = '#1f4d28', light = '#3a7d3d') => {
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath(); g.ellipse(x + 6, y + 8, r, r * 0.72, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = dark;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = light;
    g.beginPath(); g.arc(x - r * 0.22, y - r * 0.22, r * 0.65, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(254, 240, 138, 0.16)';
    g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, r * 0.3, 0, Math.PI * 2); g.fill();
  };
  const drawHut = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = 'rgba(0,0,0,0.26)';
    g.fillRect(x + 5, y + 6, w, h);
    g.fillStyle = '#b98f4f';
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#785222';
    g.lineWidth = 2;
    g.strokeRect(x, y, w, h);
    g.strokeStyle = '#e5c88a';
    g.beginPath(); g.moveTo(x + 6, y + h / 2); g.lineTo(x + w - 6, y + h / 2); g.stroke();
  };

  if (theme === 'binh-le-nguyen') {
    // Hai con rạch cắt ngang cánh đồng Bình Lệ Nguyên + đường đất + cầu gỗ + Bến Lãnh Mỹ
    g.strokeStyle = '#d4b886'; g.lineWidth = 54; g.lineCap = 'round';
    g.beginPath(); g.moveTo(60, 460); g.bezierCurveTo(450, 420, 920, 510, 1420, 440); g.stroke();
    // Rạch nước xanh có viền bờ đất
    for (const [y1, y2, y3] of [[210, 270, 170], [700, 640, 725]]) {
      g.strokeStyle = '#8b734b'; g.lineWidth = 56;
      g.beginPath(); g.moveTo(0, y1); g.bezierCurveTo(420, y2, 920, y3, WORLD_W, y1 + 25); g.stroke();
      g.strokeStyle = '#257ca0'; g.lineWidth = 42;
      g.beginPath(); g.moveTo(0, y1); g.bezierCurveTo(420, y2, 920, y3, WORLD_W, y1 + 25); g.stroke();
    }
    // Cầu gỗ qua rạch
    for (const bx of [370, 880]) {
      g.fillStyle = '#7c4a21'; g.fillRect(bx, 165, 76, 108);
      g.strokeStyle = '#4e2d11'; g.lineWidth = 2;
      for (let py = 175; py < 268; py += 12) { g.beginPath(); g.moveTo(bx + 2, py); g.lineTo(bx + 74, py); g.stroke(); }
    }
    // Bến thuyền Lãnh Mỹ phía Tây Nam có thuyền rồng chờ hộ giá
    g.fillStyle = '#7c4a21'; g.fillRect(95, 650, 210, 62);
    g.strokeStyle = '#f6c445'; g.lineWidth = 2; g.strokeRect(98, 653, 204, 56);
    g.fillStyle = '#fef3c7'; g.font = 'bold 13px sans-serif'; g.fillText('BẾN THUYỀN LÃNH MỸ', 124, 686);
    for (const [tx, ty] of [[120, 110], [210, 95], [560, 105], [1180, 120], [1340, 130], [1280, 780], [640, 785]]) drawTree(tx, ty, 32);
  } else if (theme === 'thang-long-phu-lo') {
    // Kinh thành Thăng Long tường gạch son đỏ bên Tây + Khu phố chợ + Sông Cà Lồ + Cầu Phù Lỗ!
    g.fillStyle = '#b9a37d'; g.fillRect(36, 72, 360, 736);
    g.strokeStyle = '#7e1616'; g.lineWidth = 10; g.strokeRect(42, 78, 348, 724);
    drawPavilion(80, 115, 120, 78, '#991b1b', 'ĐIỆN ĐẠI MINH');
    drawHut(95, 290, 62, 42); drawHut(180, 290, 62, 42);
    drawHut(95, 500, 62, 42); drawHut(180, 500, 62, 42);
    drawHut(95, 690, 62, 42);
    // Đường lớn từ Thăng Long ra cầu Phù Lỗ
    g.fillStyle = '#cbb082'; g.fillRect(390, 395, 1060, 86);
    // Sông Cà Lồ rộng chảy từ Bắc xuống Nam
    g.fillStyle = '#9a7e52'; g.fillRect(665, 0, 166, WORLD_H);
    g.fillStyle = '#247496'; g.fillRect(678, 0, 140, WORLD_H);
    // Cầu gỗ Phù Lỗ chi tiết
    g.fillStyle = '#8b572a'; g.fillRect(648, 386, 200, 104);
    g.strokeStyle = '#4a2b10'; g.lineWidth = 2;
    for (let px = 656; px < 842; px += 14) { g.beginPath(); g.moveTo(px, 388); g.lineTo(px, 488); g.stroke(); }
    g.fillStyle = '#fef3c7'; g.font = 'bold 14px sans-serif'; g.fillText('CẦU PHÙ LỖ · SÔNG CÀ LỒ', 666, 372);
    // Bến thuyền Thiên Mạc phía Nam
    g.fillStyle = '#7c4a21'; g.fillRect(425, 730, 180, 56);
    g.fillStyle = '#fef3c7'; g.fillText('BẾN THUYỀN THIÊN MẠC', 435, 763);
    for (const [tx, ty] of [[490, 130], [560, 175], [960, 130], [1160, 180], [1340, 140], [1040, 740], [1310, 710]]) drawTree(tx, ty, 34);
  } else if (theme === 'dong-bo-dau') {
    // Đêm phản công Đông Bộ Đầu: Sông Hồng ánh trăng phía Nam + Cọc gỗ bến sông + Lều trại Mông Cổ rực đuốc phía Bắc
    g.fillStyle = '#153b57'; g.fillRect(0, 580, WORLD_W, 300);
    g.fillStyle = '#8a6d43'; g.fillRect(0, 560, WORLD_W, 24);
    for (let x = 130; x < 1320; x += 260) {
      g.fillStyle = '#6e421e'; g.fillRect(x, 545, 118, 66);
      g.strokeStyle = '#a8763e'; g.lineWidth = 2; g.strokeRect(x + 3, 548, 112, 60);
    }
    // Lều tròn Mông Cổ (yurt) chi tiết
    for (let x = 280; x < 1340; x += 220) {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(x + 6, 196, 40, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#85715c'; g.beginPath(); g.arc(x, 190, 38, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#d9b98b'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#473628'; g.beginPath(); g.arc(x, 190, 10, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#fde68a'; g.font = 'bold 15px sans-serif'; g.fillText('BẾN ĐÔNG BỘ ĐẦU · ĐÊM 24 THÁNG CHẠP (29/1/1258)', 140, 542);
  } else if (theme === 'binh-than-dien-hong') {
    // Khung cảnh hội nghị cực đẹp: Sông Lục Đầu xanh phía Bắc + Bến thuyền Bình Than + Điện Diên Hồng mái ngói đỏ lộng lẫy phía Đông Nam!
    g.fillStyle = '#9a7e52'; g.fillRect(0, 0, WORLD_W, 185);
    g.fillStyle = '#227093'; g.fillRect(0, 0, WORLD_W, 168);
    // Đường lát gạch nối 5 điểm bàn kế sách
    g.strokeStyle = '#d4bd91'; g.lineWidth = 42; g.lineCap = 'round';
    g.beginPath(); g.moveTo(255, 220); g.lineTo(560, 245); g.lineTo(930, 265); g.lineTo(1090, 535); g.lineTo(520, 565); g.closePath(); g.stroke();
    // Cầu tàu bến Bình Than
    for (const bx of [210, 515, 885]) {
      g.fillStyle = '#7c4a21'; g.fillRect(bx, 130, 96, 62);
      g.strokeStyle = '#f6c445'; g.lineWidth = 2; g.strokeRect(bx + 3, 133, 90, 56);
    }
    drawPavilion(980, 445, 220, 130, '#991b1b', 'ĐIỆN DIÊN HỒNG · HỘI NGHỊ BÔ LÃO');
    drawPavilion(160, 480, 150, 95, '#854d0e', 'THAO TRƯỜNG SÁT THÁT');
    for (const [tx, ty] of [[110, 290], [115, 740], [380, 760], [790, 740], [1340, 240], [1350, 680], [740, 395]]) drawTree(tx, ty, 34);
  } else if (theme === 'man-tro') {
    // Bãi nổi Mạn Trò giữa sông Hồng + bờ Tây Thăng Long sơ tán + chiến lũy Bảo Nghĩa vương!
    g.fillStyle = '#5a7f3c'; g.fillRect(0, 0, 260, WORLD_H);
    g.fillStyle = '#bfa271'; g.fillRect(245, 0, 26, WORLD_H);
    drawHut(65, 210, 66, 44); drawHut(65, 620, 66, 44);
    // Bãi cát nổi khổng lồ chia đôi dòng sông
    g.fillStyle = '#d7ba7e';
    g.beginPath(); g.ellipse(760, 450, 410, 240, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6d8e44';
    g.beginPath(); g.ellipse(760, 450, 345, 185, 0, 0, Math.PI * 2); g.fill();
    // Lũy gỗ chắn của Trần Bình Trọng
    g.strokeStyle = '#5c3317'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(640, 300); g.lineTo(750, 450); g.lineTo(640, 610); g.stroke();
    g.fillStyle = '#fef9c3'; g.font = 'bold 14px sans-serif'; g.fillText('BÃI NỔI MẠN TRÒ · CHỐT CHẶN 7 NGÀY ĐÊM', 585, 265);
    for (const [tx, ty] of [[780, 340], [870, 520], [950, 410], [120, 120], [135, 770]]) drawTree(tx, ty, 26);
  } else if (theme === 'ham-tu' || theme === 'chuong-duong') {
    g.fillStyle = '#9a7e52'; g.fillRect(0, 600, WORLD_W, 22);
    g.fillStyle = '#206b8c'; g.fillRect(0, 620, WORLD_W, 260);
    for (const bx of [220, 620, 1040]) {
      g.fillStyle = '#7c4a21'; g.fillRect(bx, 585, 140, 74);
      g.strokeStyle = '#f6c445'; g.lineWidth = 2; g.strokeRect(bx + 3, 588, 134, 68);
    }
    if (theme === 'chuong-duong') drawPavilion(1150, 100, 210, 110, '#991b1b', 'THÀNH THĂNG LONG');
    else drawPavilion(140, 110, 175, 95, '#1f6f5b', 'DOANH TRẠI HÀM TỬ');
    for (const [tx, ty] of [[440, 120], [720, 110], [950, 140], [120, 410], [1360, 420]]) drawTree(tx, ty, 34);
  } else if (theme === 'van-kiep-tay-ket') {
    g.fillStyle = '#206884'; g.fillRect(0, 675, WORLD_W, 205);
    g.strokeStyle = '#bfa271'; g.lineWidth = 64;
    g.beginPath(); g.moveTo(0, 420); g.bezierCurveTo(460, 350, 960, 510, WORLD_W, 400); g.stroke();
    // Cụm lau sậy vàng rậm rạp phục kích 3 vạn quân Phạm Ngũ Lão
    for (let i = 0; i < 36; i++) {
      const rx = 90 + ((i * 179) % 1300);
      const ry = 90 + ((i * 113) % 540);
      g.fillStyle = 'rgba(196, 170, 82, 0.5)';
      g.beginPath(); g.ellipse(rx, ry, 48, 24, 0.2, 0, Math.PI * 2); g.fill();
    }
    for (const [tx, ty] of [[150, 130], [520, 120], [980, 140], [1320, 160]]) drawTree(tx, ty, 36);
  } else if (theme === 'van-don') {
    // Biển đảo đá vôi Hạ Long – Vân Đồn xanh ngọc cực kỳ sinh động
    const islands = [[190, 175, 92], [585, 145, 76], [1080, 165, 96], [340, 725, 88], [955, 735, 94], [1320, 690, 82]];
    for (const [ix, iy, ir] of islands) {
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.arc(ix, iy, ir + 18, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d8c394'; g.beginPath(); g.arc(ix, iy, ir + 8, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2d6a42'; g.beginPath(); g.arc(ix, iy, ir, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1b472b'; g.beginPath(); g.arc(ix - 14, iy - 14, ir * 0.55, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#7c4a21'; g.fillRect(100, 230, 125, 42);
    g.fillStyle = '#fef3c7'; g.font = 'bold 12px sans-serif'; g.fillText('THƯƠNG CẢNG VÂN ĐỒN', 96, 290);
  } else if (theme === 'luc-dau-dem') {
    // Sông Lục Đầu đêm sương + rào gỗ trại thủy quân hai bờ
    g.fillStyle = '#1e2c3a'; g.fillRect(0, 0, WORLD_W, 96); g.fillRect(0, WORLD_H - 96, WORLD_W, 96);
    g.strokeStyle = '#6b4a2b'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(0, 96); g.lineTo(WORLD_W, 96); g.moveTo(0, WORLD_H - 96); g.lineTo(WORLD_W, WORLD_H - 96); g.stroke();
  } else if (theme === 'noi-bang-chi-lang') {
    // Hẻm núi tre gai Thích Trúc – Nội Bàng với đường mòn quanh co & suối cắt ngang
    g.fillStyle = '#7a6345';
    g.beginPath(); g.moveTo(0, 345); g.bezierCurveTo(430, 295, 960, 495, WORLD_W, 365);
    g.lineTo(WORLD_W, 520); g.bezierCurveTo(960, 625, 430, 440, 0, 485); g.closePath(); g.fill();
    // Suối cắt ngang đường rút bộ (vị trí cầu gỗ)
    g.fillStyle = '#277494'; g.fillRect(505, 0, 82, WORLD_H);
    g.fillStyle = '#8b572a'; g.fillRect(492, 348, 108, 105);
    for (let x = 60; x < WORLD_W; x += 98) {
      drawTree(x, 82 + (x % 42), 46, '#1a4224', '#2d6a38');
      drawTree(x, WORLD_H - 86 - (x % 42), 46, '#1a4224', '#2d6a38');
    }
    drawPavilion(120, 355, 125, 88, '#991b1b', 'SA BÀN HƯNG ĐẠO VƯƠNG');
  } else if (theme === 'bach-dang') {
    // Sông Bạch Đằng: vẽ sẵn hai bờ rừng mai phục + 2 lạch bè hỏa công (mực nước & cọc vẽ động mỗi frame!)
    g.fillStyle = '#386330'; g.fillRect(0, 0, WORLD_W, 130); g.fillRect(0, WORLD_H - 130, WORLD_W, 130);
    // Hai lạch nước ẩn bè hỏa công ở bờ Bắc và bờ Nam
    g.fillStyle = '#185a73';
    g.fillRect(675, 0, 100, 155);
    g.fillRect(885, WORLD_H - 155, 100, 155);
    for (let x = 75; x < WORLD_W; x += 125) {
      if (Math.abs(x - 725) > 85) drawTree(x, 55, 36, '#1d4a25', '#347338');
      if (Math.abs(x - 935) > 85) drawTree(x, WORLD_H - 55, 36, '#1d4a25', '#347338');
    }
    g.fillStyle = '#fef3c7'; g.font = 'bold 12px sans-serif';
    g.fillText('LẠCH BÈ HỎA CÔNG (BẮC)', 650, 26);
    g.fillText('LẠCH BÈ HỎA CÔNG (NAM)', 860, WORLD_H - 18);
    g.fillText('QUÁN BÀ HÀNG NƯỚC · BẾN ĐÒ RỪNG', 65, 118);
    g.fillText('CỬA BIỂN (ĐỊCH THOÁT = THUA!)', WORLD_W - 235, 118);
  }

  g.strokeStyle = 'rgba(255, 244, 214, 0.35)';
  g.lineWidth = 4;
  g.strokeRect(24, 24, WORLD_W - 48, WORLD_H - 48);
  return c;
}

export const TopDownCanvas: React.FC<TopDownCanvasProps> = ({ chapter, tacticBuff, paused, weaponCode, onFinish, onHudTick }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const weaponRef = useRef<string>(weaponCode ?? 'gay-tre');
  weaponRef.current = weaponCode ?? 'gay-tre';
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const hudRef = useRef(onHudTick);
  hudRef.current = onHudTick;

  const [calm, setCalm] = useState(false);
  const calmRef = useRef(false);
  calmRef.current = calm;
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => { if (live) setCalm(Boolean(r)); }).catch(() => undefined);
    return () => { live = false; };
  }, []);

  const [ui, setUi] = useState({
    cd: 0, ready: true, banner: '' as string | null, warn: '' as string | null,
    tideLabel: null as string | null, tideLow: false,
    actionLabel: chapter.ally.skillName, actionHint: 'SPACE',
    bdPhase: 'stake' as 'stake' | 'lure' | 'counter',
    bdStakesCount: 0,
    stealthActive: false,
  });

  const simRef = useRef<{
    triggerPrimary: () => void;
    triggerAttack: () => void;
    advanceBdPhase: () => void;
  }>({ triggerPrimary: () => undefined, triggerAttack: () => undefined, advanceBdPhase: () => undefined });

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const mode = chapter.gameplayMode;
    const waterMode = isWaterChapter(chapter.theme);
    const terrainImg = buildTerrainLayer(chapter.theme);
    const maxHp = tacticBuff ? 150 : 120;
    const atkPower = tacticBuff ? 35 : 27;
    const skillMaxCd = Math.max(4.0, chapter.ally.skillCooldown - (tacticBuff ? 1.0 : 0));

    const planNodes: PlanNodeState[] = (chapter.planTasks ?? []).map((t) => ({ ...t, done: false, progress: 0 }));

    const state = {
      time: 0,
      finished: false,
      shake: 0,
      camX: 0,
      camY: 0,
      viewW: 960,
      viewH: 560,
      player: {
        x: mode === 'bach-dang-master' ? 420 : 210,
        y: WORLD_H * 0.52,
        facing: 0,
        hp: maxHp,
        maxHp,
        speed: tacticBuff ? 278 : 254,
        shield: 0,
        buffTimer: 0,
        stealthTimer: 0,
        atkCd: 0,
        skillCd: 0,
        hitFlash: 0,
        stepPhase: 0,
      },
      ally: { x: mode === 'bach-dang-master' ? 355 : 155, y: WORLD_H * 0.52 - 52, facing: 0, atkCd: 0, stepPhase: 0 },
      ally2: chapter.secondaryAlly ? { x: 150, y: WORLD_H * 0.52 + 54, facing: 0, atkCd: 0, stepPhase: 0 } : null,
      waypoint: null as (Vec2 & { pulse: number }) | null,
      targetEnemyId: null as number | null,
      keys: new Set<string>(),
      enemies: [] as EnemyEnt[],
      nextEnemyId: 1,
      spawnCd: 0.9,
      defeated: 0,
      target: chapter.objectiveTarget,
      bossSpawned: false,
      bossDefeated: false,
      score: tacticBuff ? 250 : 0,
      projectiles: [] as ProjEnt[],
      particles: [] as Particle[],
      floats: [] as FloatText[],
      slashes: [] as SlashArc[],
      planNodes,
      bannerText: chapter.objectiveLabel,
      bannerTimer: 5.5,
      warnText: null as string | null,
      warnTimer: 0,
      mistakes: [] as string[],
      // Trạng thái riêng cho Trận Bạch Đằng 4 giai đoạn
      bdPhase: 'stake' as 'stake' | 'lure' | 'counter',
      bdStakes: [] as Stake[],
      bdEscaped: 0,
      bdLureTimer: 0,
      tideLevel: mode === 'bach-dang-master' ? 0.12 : 0.85,
      hudAcc: 0,
    };

    const addParticles = (x: number, y: number, color: string, n: number, spd = 115) => {
      if (calmRef.current) n = Math.min(n, 3);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = (0.3 + Math.random() * 0.7) * spd;
        state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.35 + Math.random() * 0.35, maxLife: 0.7, size: 2.5 + Math.random() * 3.5, color });
      }
    };
    const addFloat = (x: number, y: number, text: string, color: string) => {
      state.floats.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
    };
    const addWarn = (msg: string, recordMistake?: string) => {
      state.warnText = msg;
      state.warnTimer = 4.2;
      if (recordMistake && !state.mistakes.includes(recordMistake)) state.mistakes.push(recordMistake);
    };

    const spawnEnemy = (isBoss = false, customPos?: Vec2, kindOverride?: EnemyArchetype['kind']) => {
      const arch = chapter.enemyTypes[Math.floor(Math.random() * chapter.enemyTypes.length)];
      let sx = customPos?.x ?? WORLD_W - 95;
      let sy = customPos?.y ?? 165 + Math.random() * (WORLD_H - 330);
      if (isBoss && !customPos) { sx = WORLD_W - 140; sy = WORLD_H * 0.5; }
      const hp = isBoss ? Math.round(250 + chapter.id * 20) : Math.round(arch.hp * (1 + (chapter.id - 1) * 0.035));
      state.enemies.push({
        id: state.nextEnemyId++,
        name: isBoss ? chapter.bossName : arch.name,
        kind: kindOverride ?? (isBoss ? 'boss' : arch.kind),
        isBoss,
        x: sx, y: sy, hp, maxHp: hp,
        speed: isBoss ? 96 : arch.speed,
        damage: isBoss ? 15 : arch.damage,
        ranged: isBoss ? true : Boolean(arch.ranged),
        color: isBoss ? '#7f1d1d' : arch.color,
        accent: isBoss ? '#facc15' : arch.accent,
        radius: isBoss ? 29 : arch.radius,
        atkCd: 1.2, hitFlash: 0, stunTimer: 0, burnTimer: 0, stuckTimer: 0,
        patrolAngle: Math.random() * Math.PI * 2,
      });
      if (isBoss) {
        state.bannerText = `Tướng giặc xuất hiện: ${chapter.bossName} (${chapter.bossTitle})!`;
        state.bannerTimer = 4.2;
        addParticles(sx, sy, '#ef4444', 24, 170);
      }
    };

    // Khởi tạo đối tượng theo từng chế độ chơi!
    if (mode === 'combat-push') {
      for (let i = 0; i < 3; i++) spawnEnemy(false);
    } else if (mode === 'thanh-da') {
      // Chỉ vài kỵ binh trinh sát nhẹ ở phía Đông để tạo nhịp khẩn trương mà không phải đánh nhau liên tục
      spawnEnemy(false, { x: 1180, y: 260 });
      spawnEnemy(false, { x: 1220, y: 610 });
    } else if (mode === 'stealth-sabotage') {
      // 5 chiến thuyền lớn của Ô Mã Nhi đang neo đậu tuần tra ban đêm trên sông Lục Đầu!
      const spots: Vec2[] = [{ x: 460, y: 250 }, { x: 640, y: 610 }, { x: 880, y: 310 }, { x: 1090, y: 580 }, { x: 1260, y: 380 }];
      spots.forEach((pt, idx) => {
        spawnEnemy(idx === 4, pt, idx === 4 ? 'boss' : 'ship');
        const e = state.enemies[state.enemies.length - 1];
        e.hp = idx === 4 ? 140 : 90;
        e.maxHp = e.hp;
        e.speed = 24;
        e.name = idx === 4 ? 'Kỳ hạm tuần tra Ô Mã Nhi' : `Chiến thuyền Nguyên #${idx + 1}`;
      });
    } else if (mode === 'bach-dang-master') {
      state.bannerText = 'Giai đoạn 1 (Triều rút): Di chuyển hoặc chạm vào vùng Bãi Cạn để cắm đủ 8 cọc gỗ lim [Space]! Tránh cắm chắn 2 cửa lạch bè lửa!';
      state.bannerTimer = 7.0;
    }

    const damageEnemy = (e: EnemyEnt, rawDmg: number, knockFrom?: Vec2, tag?: string) => {
      if (e.hp <= 0) return;
      const mult = state.player.buffTimer > 0 ? 1.35 : 1;
      const dmg = Math.max(5, Math.round(rawDmg * mult));
      e.hp -= dmg;
      e.hitFlash = 0.16;
      if (knockFrom && mode !== 'stealth-sabotage') {
        const a = Math.atan2(e.y - knockFrom.y, e.x - knockFrom.x);
        const push = e.isBoss ? 14 : 28;
        e.x = clamp(e.x + Math.cos(a) * push, 65, WORLD_W - 65);
        e.y = clamp(e.y + Math.sin(a) * push, 75, WORLD_H - 75);
      }
      addFloat(e.x, e.y - e.radius - 6, tag ? `${tag} -${dmg}` : `-${dmg}`, tag ? '#fde047' : '#ffffff');
      addParticles(e.x, e.y, '#fbbf24', 7, 120);
      if (e.hp <= 0) {
        state.defeated += 1;
        state.score += e.isBoss ? 520 : e.kind === 'supply-ship' ? 170 : 110;
        addParticles(e.x, e.y, e.isBoss ? '#facc15' : '#ef4444', e.isBoss ? 36 : 18, 175);
        addFloat(e.x, e.y - 24, e.isBoss ? (chapter.id === 8 ? 'THOÁT HOAN CHUI ỐNG ĐỒNG CHẠY!' : chapter.id === 12 ? 'BẮT SỐNG Ô MÃ NHI & PHÀN TIẾP!' : `HẠ GỤC ${e.name.toUpperCase()}!`) : 'ĐÁNH CHÌM / HẠ GỤC!', '#facc15');
        if (e.isBoss) state.bossDefeated = true;
        if (state.targetEnemyId === e.id) state.targetEnemyId = null;
      }
    };

    const beginBachDangLure = () => {
      if (mode !== 'bach-dang-master' || state.bdPhase !== 'stake') return;
      const inShoalCount = state.bdStakes.filter((s) => s.inShoal).length;
      if (state.bdStakes.length < 4) {
        addWarn('Cần cắm ít nhất 4 cụm cọc gỗ lim (tốt nhất ≥ 8 cọc trong vùng Bãi Cạn) trước khi chờ triều cường!');
        return;
      }
      if (inShoalCount < 5) {
        addWarn('Cảnh báo: Bãi cạn trung tâm cắm còn thưa cọc — thuyền Ô Mã Nhi có thể lọt khe hở thoát ra biển!', 'Đóng cọc quá thưa ở bãi cạn ngã ba sông Chanh');
      }
      state.bdPhase = 'lure';
      state.bdLureTimer = 0;
      state.bannerText = 'Giai đoạn 2 (Triều cường dâng cao): Cọc đã ngập ẩn! Hãy tiến gần hạm đội Ô Mã Nhi bấm [Space] khiêu chiến và dụ chúng đi xuyên qua vùng bãi cọc!';
      state.bannerTimer = 6.5;
      // Xuất hiện hạm đội Ô Mã Nhi & Phàn Tiếp từ cửa sông phía Tây!
      const fleetY = [295, 390, 480, 565];
      fleetY.forEach((fy, i) => {
        spawnEnemy(i === 1, { x: 145 + (i % 2) * 55, y: fy }, i === 1 ? 'boss' : 'ship');
        const ship = state.enemies[state.enemies.length - 1];
        ship.hp = i === 1 ? 260 : 120;
        ship.maxHp = ship.hp;
        ship.speed = 68;
        ship.name = i === 1 ? 'Kỳ hạm Ô Mã Nhi & Phàn Tiếp' : `Chiến thuyền Nguyên #${i + 1}`;
      });
    };

    const plantStakeAt = (wx: number, wy: number) => {
      if (wy < 150 || wy > WORLD_H - 150) {
        addWarn('Không thể cắm cọc trên bờ rừng! Hãy cắm xuống lòng sông Bạch Đằng lúc triều rút.');
        return;
      }
      if (state.bdStakes.some((s) => dist(s.x, s.y, wx, wy) < 42)) {
        addWarn('Ô này đã có cọc gỗ lim rồi — hãy di chuyển sang vị trí bãi cạn kế bên!');
        return;
      }
      const badMouth = BD_CREEK_MOUTHS.some((m) => inRect(wx, wy, m));
      const inShoal = inRect(wx, wy, BD_SHOAL);
      state.bdStakes.push({ x: wx, y: wy, h: 24, inShoal, badMouth });
      addParticles(wx, wy, badMouth ? '#ef4444' : '#d4b475', 14, 120);
      if (badMouth) {
        addFloat(wx, wy - 20, 'CHẮN CỬA LẠCH BÈ LỬA!', '#f87171');
        addWarn('SAI CHIẾN THUẬT: Em vừa cắm cọc chắn cửa lạch mai phục, làm cản đường bè hỏa công của quân ta!', 'Cắm cọc chắn cửa lạch bè hỏa công');
        state.score = Math.max(0, state.score - 50);
      } else if (inShoal) {
        addFloat(wx, wy - 20, `CỌC GỖ LIM #${state.bdStakes.filter((s) => s.inShoal).length}/8`, '#fde047');
        state.score += 65;
        if (state.bdStakes.filter((s) => s.inShoal).length >= 8) {
          beginBachDangLure();
        }
      } else {
        addFloat(wx, wy - 20, 'Cọc rìa (nên cắm giữa bãi cạn)', '#cbd5e1');
        state.score += 20;
      }
    };

    const doBasicAttack = () => {
      if (state.finished || pausedRef.current || state.player.atkCd > 0) return;
      if (mode === 'council-plan' || (mode === 'bach-dang-master' && state.bdPhase === 'stake')) {
        doPrimaryAction();
        return;
      }
      const p = state.player;
      const wSpec = weaponSpecOf(weaponRef.current);
      p.atkCd = wSpec.cd;
      let nearest: EnemyEnt | null = null;
      let bestD = wSpec.ranged ? 360 : Math.max(160, wSpec.reach + 45);
      for (const e of state.enemies) {
        if (e.hp > 0) {
          const d = dist(p.x, p.y, e.x, e.y);
          if (d < bestD) { bestD = d; nearest = e; }
        }
      }
      if (nearest) p.facing = Math.atan2(nearest.y - p.y, nearest.x - p.x);

      const reach = waterMode ? Math.max(136, wSpec.reach + 16) : wSpec.reach;
      const dmg = Math.round(atkPower * wSpec.dmgMul);
      const isPureRanged = wSpec.code === 'cung-no' || wSpec.code === 'hoa-tien';
      if (!isPureRanged) {
        state.slashes.push({ x: p.x, y: p.y, angle: p.facing, radius: wSpec.wideArc ? Math.max(reach, 176) : reach, color: wSpec.slashColor, life: 0.19, maxLife: 0.19 });
      }
      let hitAny = false;
      if (!isPureRanged) {
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (d <= reach + e.radius) {
            if (mode === 'bach-dang-master' && state.bdPhase === 'lure') {
              addWarn('Chưa tới giờ nước rút! Hãy dụ địch vào bãi cọc thay vì giao chiến trực diện quá sớm!', 'Đánh sớm khi nước triều còn cao');
              damageEnemy(e, 8, p, 'NHỬ ĐỊCH');
              hitAny = true;
            } else {
              if (wSpec.stunSec) e.stunTimer = Math.max(e.stunTimer, wSpec.stunSec);
              damageEnemy(e, dmg, p, wSpec.stunSec ? 'CHOÁNG!' : undefined);
              hitAny = true;
            }
          }
        }
      }
      if (wSpec.ranged && mode !== 'stealth-sabotage') {
        const rg = wSpec.ranged;
        const half = (rg.count - 1) / 2;
        for (let i = 0; i < rg.count; i += 1) {
          const ang = p.facing + (i - half) * rg.spread;
          state.projectiles.push({
            x: p.x + Math.cos(ang) * 20, y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * rg.speed, vy: Math.sin(ang) * rg.speed,
            fromAlly: true,
            damage: wSpec.code === 'long-tuyen-kiem' ? Math.round(dmg * 0.68) : dmg,
            color: rg.color, radius: rg.radius, life: rg.life, fire: rg.fire,
          });
        }
        addParticles(p.x + Math.cos(p.facing) * 18, p.y + Math.sin(p.facing) * 18, rg.color, rg.fire ? 8 : 4, 95);
      } else if (waterMode && !hitAny && mode !== 'stealth-sabotage') {
        state.projectiles.push({
          x: p.x + Math.cos(p.facing) * 20, y: p.y + Math.sin(p.facing) * 20,
          vx: Math.cos(p.facing) * 430, vy: Math.sin(p.facing) * 430,
          fromAlly: true, damage: Math.round(dmg * 0.8), color: '#fbbf24', radius: 6, life: 0.72, fire: true,
        });
      }
      if (hitAny && !calmRef.current) state.shake = Math.max(state.shake, wSpec.wideArc || wSpec.stunSec ? 6 : 4);
    };

    const doPrimaryAction = () => {
      if (state.finished || pausedRef.current) return;
      const p = state.player;

      // 1. Chế độ BÀN KẾ SÁCH & THANH DÃ: Tương tác với điểm kế hoạch / kho lương / nhịp cầu gần nhất!
      if (mode === 'council-plan' || mode === 'thanh-da') {
        const nearNode = state.planNodes.find((n) => !n.done && dist(p.x, p.y, n.x, n.y) <= 95);
        if (nearNode) {
          nearNode.done = true;
          nearNode.progress = 1;
          state.score += 180;
          addParticles(nearNode.x, nearNode.y, '#facc15', 26, 175);
          addFloat(nearNode.x, nearNode.y - 28, 'HOÀN THÀNH KẾ SÁCH!', '#fde047');
          state.bannerText = nearNode.doneText;
          state.bannerTimer = 4.5;
          if (!calmRef.current) state.shake = 5;
          // Kiểm tra hoàn thành toàn bộ kế hoạch!
          if (state.planNodes.every((n) => n.done)) {
            state.finished = true;
            const hpPct = Math.round((p.hp / p.maxHp) * 100);
            const stars = hpPct >= 65 && tacticBuff ? 3 : hpPct >= 40 ? 2 : 1;
            finishRef.current({ won: true, stars, score: state.score + 350, defeated: state.planNodes.length, hpPercent: hpPct, elapsedSec: Math.round(state.time) });
          }
          return;
        }
        // Nếu chưa đứng gần điểm kế hoạch thì kích hoạt kỹ năng hộ thân (đẩy lùi trinh sát ở chế độ thanh dã)
        if (p.skillCd <= 0 && mode === 'thanh-da') {
          p.skillCd = skillMaxCd;
          p.buffTimer = 5;
          addFloat(p.x, p.y - 32, chapter.ally.skillName.toUpperCase(), '#fde047');
          addParticles(p.x, p.y, '#facc15', 22, 180);
          for (const e of state.enemies) if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 210) { e.stunTimer = 2.5; damageEnemy(e, atkPower * 1.8, p, 'CẢN ĐỊCH'); }
        } else {
          const nextNode = state.planNodes.find((n) => !n.done);
          if (nextNode) {
            state.waypoint = { x: nextNode.x, y: nextNode.y, pulse: 1 };
            addFloat(p.x, p.y - 26, `Đi tới: ${nextNode.label}`, '#93c5fd');
          }
        }
        return;
      }

      // 2. Chế độ THỦY ĐẶC CÔNG YẾT KIÊU: Lặn tàng hình hoặc Đục thủng đáy thuyền!
      if (mode === 'stealth-sabotage') {
        const nearShip = state.enemies.find((e) => e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= e.radius + 54);
        if (nearShip) {
          addParticles(nearShip.x, nearShip.y, '#38bdf8', 32, 190);
          damageEnemy(nearShip, 160, undefined, 'ĐỤC THỦNG ĐÁY THUYỀN!');
          if (!calmRef.current) state.shake = 9;
          return;
        }
        if (p.skillCd <= 0) {
          p.skillCd = 6.0;
          p.stealthTimer = 4.6;
          addFloat(p.x, p.y - 28, 'LẶN SÂU TÀNG HÌNH!', '#67e8f9');
          addParticles(p.x, p.y, '#38bdf8', 20, 140);
        }
        return;
      }

      // 3. Chế độ BẠCH ĐẰNG 4 GIAI ĐOẠN!
      if (mode === 'bach-dang-master') {
        if (state.bdPhase === 'stake') {
          plantStakeAt(p.x, p.y);
          return;
        }
        if (state.bdPhase === 'lure') {
          if (p.skillCd <= 0) {
            p.skillCd = 3.5;
            addFloat(p.x, p.y - 30, 'KHIÊU CHIẾN! NHỬ Ô MÃ NHI ĐUỔI THEO!', '#fde047');
            addParticles(p.x, p.y, '#facc15', 22, 170);
            for (const e of state.enemies) e.alerted = true;
          }
          return;
        }
        // Giai đoạn 3 (triều rút): Phóng loạt Bè Hỏa Công từ hai cửa lạch vào hạm đội đang mắc cọc!
        if (p.skillCd <= 0) {
          p.skillCd = 5.0;
          const blockedMouths = state.bdStakes.filter((s) => s.badMouth).length;
          const raftCount = Math.max(3, 8 - blockedMouths * 2);
          if (blockedMouths > 0) addWarn(`Do có ${blockedMouths} cọc chắn cửa lạch mai phục nên bè hỏa công ra ít hơn!`);
          state.bannerText = 'BÈ HỎA CÔNG XUẤT KÍCH! THIÊU RỤI HẠM ĐỘI Ô MÃ NHI ĐANG MẮC CỌC!';
          state.bannerTimer = 3.5;
          if (!calmRef.current) state.shake = 10;
          for (let i = 0; i < raftCount; i++) {
            const fromNorth = i % 2 === 0;
            const sx = fromNorth ? 725 : 935;
            const sy = fromNorth ? 140 : WORLD_H - 140;
            const targetShip = state.enemies.find((e) => e.hp > 0 && e.stuckTimer > 0) ?? state.enemies.find((e) => e.hp > 0);
            const ang = targetShip ? Math.atan2(targetShip.y - sy, targetShip.x - sx) + (Math.random() - 0.5) * 0.25 : (fromNorth ? Math.PI / 2 : -Math.PI / 2);
            state.projectiles.push({
              x: sx, y: sy, vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340,
              fromAlly: true, damage: Math.round(atkPower * 2.1), color: '#f97316', radius: 13, life: 2.1, fire: true,
            });
          }
        }
        return;
      }

      // 4. Chế độ TRẬN THEN CHỐT (`combat-push`): Kỹ năng đặc trưng của danh tướng từng chương
      if (p.skillCd > 0) return;
      p.skillCd = skillMaxCd;
      const sk = chapter.ally.skillKind;
      state.bannerText = `${chapter.ally.name}: “${chapter.ally.skillName}!”`;
      state.bannerTimer = 2.8;
      if (!calmRef.current) state.shake = 9;
      if (sk === 'shield-wave') {
        p.shield = 4.4; p.hp = Math.min(p.maxHp, p.hp + 22);
        addFloat(p.x, p.y - 34, 'VÁN THUYỀN CHE TÊN +22 HP', '#4ade80');
        state.slashes.push({ x: p.x, y: p.y, angle: 0, radius: 195, color: '#60a5fa', life: 0.34, maxLife: 0.34 });
        for (const e of state.enemies) if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 205) { e.stunTimer = 2.2; damageEnemy(e, atkPower * 1.9, p, 'CHẤN ĐỘNG'); }
      } else if (sk === 'banner-charge') {
        p.buffTimer = 5.5;
        const nx = clamp(p.x + Math.cos(p.facing) * 165, 70, WORLD_W - 70);
        const ny = clamp(p.y + Math.sin(p.facing) * 165, 80, WORLD_H - 80);
        for (const e of state.enemies) if (e.hp > 0 && (dist(p.x, p.y, e.x, e.y) <= 215 || dist(nx, ny, e.x, e.y) <= 155)) { e.stunTimer = 1.4; damageEnemy(e, atkPower * 2.35, p, 'XUNG KÍCH'); }
        p.x = nx; p.y = ny;
        state.slashes.push({ x: p.x, y: p.y, angle: p.facing, radius: 175, color: '#ef4444', life: 0.28, maxLife: 0.28 });
        addParticles(p.x, p.y, '#facc15', 28, 220);
      } else if (sk === 'fire-barrage') {
        for (let i = 0; i < 10; i++) {
          const a = p.facing + ((i - 4.5) * 0.25);
          state.projectiles.push({ x: p.x, y: p.y, vx: Math.cos(a) * 450, vy: Math.sin(a) * 450, fromAlly: true, damage: Math.round(atkPower * 1.55), color: '#fb923c', radius: 9, life: 1.05, fire: true });
        }
        addParticles(p.x, p.y, '#f97316', 26, 190);
      } else if (sk === 'water-strike') {
        addParticles(p.x, p.y, '#38bdf8', 30, 200);
        for (const e of state.enemies) if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 290) {
          e.burnTimer = 3.5;
          damageEnemy(e, atkPower * (e.kind === 'supply-ship' ? 2.9 : 2.1), p, 'HẢI CHIẾN');
        }
      } else {
        p.buffTimer = 5.5; p.hp = Math.min(p.maxHp, p.hp + 16);
        addFloat(p.x, p.y - 36, 'HÀO KHÍ ĐÔNG A!', '#fde047');
        for (const e of state.enemies) if (e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= 240) { e.stunTimer = 2.0; damageEnemy(e, atkPower * 2.0, p, 'UY HIẾP'); }
      }
    };

    simRef.current = { triggerPrimary: doPrimaryAction, triggerAttack: doBasicAttack, advanceBdPhase: beginBachDangLure };

    const handlePoint = (clientX: number, clientY: number) => {
      if (state.finished || pausedRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;

      // Nhấp trực tiếp lên Minimap chiến thuật (góc trên trái 14,14 -> 182,114) để điều quân nhanh!
      if (sx >= 14 && sx <= 182 && sy >= 14 && sy <= 114) {
        const wx = clamp(((sx - 14) / 168) * WORLD_W, 55, WORLD_W - 55);
        const wy = clamp(((sy - 14) / 100) * WORLD_H, 65, WORLD_H - 65);
        state.targetEnemyId = null;
        state.waypoint = { x: wx, y: wy, pulse: 1 };
        return;
      }

      const wx = clamp(sx + state.camX, 55, WORLD_W - 55);
      const wy = clamp(sy + state.camY, 65, WORLD_H - 65);

      // Ở Giai đoạn 1 Bạch Đằng: chạm gần bãi sông để chạy tới và cắm cọc ngay nếu ở trong tầm!
      if (mode === 'bach-dang-master' && state.bdPhase === 'stake' && dist(state.player.x, state.player.y, wx, wy) <= 135) {
        plantStakeAt(wx, wy);
        return;
      }
      // Chế độ bàn kế sách / thanh dã: chạm điểm nhiệm vụ nếu đã đứng gần -> thực thi luôn!
      if (mode === 'council-plan' || mode === 'thanh-da') {
        const node = state.planNodes.find((n) => !n.done && dist(wx, wy, n.x, n.y) <= 52);
        if (node && dist(state.player.x, state.player.y, node.x, node.y) <= 105) {
          doPrimaryAction();
          return;
        }
      }

      let picked: EnemyEnt | null = null;
      for (const e of state.enemies) {
        if (e.hp > 0 && dist(wx, wy, e.x, e.y) <= e.radius + 26) { picked = e; break; }
      }
      if (picked) {
        state.targetEnemyId = picked.id;
        state.waypoint = { x: picked.x, y: picked.y, pulse: 1 };
        if (mode === 'stealth-sabotage' && dist(state.player.x, state.player.y, picked.x, picked.y) <= picked.radius + 54) {
          doPrimaryAction();
        } else if (dist(state.player.x, state.player.y, picked.x, picked.y) <= 135) {
          doBasicAttack();
        }
      } else {
        state.targetEnemyId = null;
        state.waypoint = { x: wx, y: wy, pulse: 1 };
      }
    };

    let pointerDown = false;
    const onPointerDown = (ev: PointerEvent) => { pointerDown = true; handlePoint(ev.clientX, ev.clientY); };
    const onPointerMove = (ev: PointerEvent) => { if (pointerDown) handlePoint(ev.clientX, ev.clientY); };
    const onPointerUp = () => { pointerDown = false; };
    const onKeyDown = (ev: KeyboardEvent) => {
      const k = ev.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'j', 'enter'].includes(k)) {
        if (!pausedRef.current) ev.preventDefault();
      }
      state.keys.add(k);
      if (k === ' ') doPrimaryAction();
      else if (k === 'j' || k === 'enter') doBasicAttack();
    };
    const onKeyUp = (ev: KeyboardEvent) => state.keys.delete(ev.key.toLowerCase());

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, host.clientWidth);
      const h = Math.max(260, host.clientHeight);
      state.viewW = w; state.viewH = h;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // ------------------------------------------------------------------ VẼ NHÂN VẬT & THUYỀN 2D CHI TIẾT
    const drawHero = (
      x: number, y: number, facing: number, robe: string, accent: string, label: string,
      opts: { isPlayer?: boolean; isBoat?: boolean; shield?: boolean; stealth?: boolean; bannerText?: string; step?: number; flash?: number } = {},
    ) => {
      ctx.save();
      ctx.translate(x, y);
      if (opts.stealth) ctx.globalAlpha = 0.42;

      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath(); ctx.ellipse(0, opts.isBoat ? 15 : 17, opts.isBoat ? 28 : 16, opts.isBoat ? 12 : 7, 0, 0, Math.PI * 2); ctx.fill();

      if (opts.isBoat) {
        ctx.save();
        ctx.rotate(facing);
        // Sóng rẽ nước sau đuôi thuyền
        ctx.strokeStyle = 'rgba(224, 247, 255, 0.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(-42, -15); ctx.moveTo(-26, 6); ctx.lineTo(-42, 15); ctx.stroke();
        // Mái chèo nhịp nhàng
        const oar = Math.sin((opts.step ?? 0) * 14) * 5;
        ctx.strokeStyle = '#d4a373'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(-10 + oar, -23); ctx.moveTo(6, -12); ctx.lineTo(2 + oar, -23);
        ctx.moveTo(-6, 12); ctx.lineTo(-10 + oar, 23); ctx.moveTo(6, 12); ctx.lineTo(2 + oar, 23); ctx.stroke();
        // Thân thuyền rồng gỗ nâu viền vàng
        ctx.fillStyle = '#7c4a21';
        ctx.beginPath(); ctx.moveTo(32, 0); ctx.quadraticCurveTo(10, 16, -26, 11); ctx.lineTo(-30, 0); ctx.lineTo(-26, -11); ctx.quadraticCurveTo(10, -16, 32, 0); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
        ctx.restore();
      }

      if (opts.isPlayer) {
        ctx.strokeStyle = opts.stealth ? '#38bdf8' : 'rgba(250, 204, 21, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, 14, 22, 10, 0, 0, Math.PI * 2); ctx.stroke();
      }
      if (opts.shield) {
        ctx.strokeStyle = '#60a5fa'; ctx.fillStyle = 'rgba(96, 165, 250, 0.2)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      const bob = Math.sin((opts.step ?? 0) * 10) * 2.2;
      // Áo choàng phất sau lưng Minh Vũ
      if (opts.isPlayer) {
        ctx.save(); ctx.rotate(facing + Math.PI);
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); ctx.moveTo(4, -7); ctx.lineTo(22 + Math.sin(state.time * 10) * 3, -11); ctx.lineTo(22, 11); ctx.lineTo(4, 7); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = (opts.flash ?? 0) > 0 ? '#ffffff' : robe;
      ctx.beginPath(); ctx.ellipse(0, 3 + bob, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2.3; ctx.stroke();

      ctx.save(); ctx.rotate(facing);
      if (opts.isPlayer) {
        const wc = weaponRef.current;
        if (wc === 'truong-thuong') {
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(34, 4); ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath(); ctx.moveTo(32, 0); ctx.lineTo(44, 4); ctx.lineTo(32, 8); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(30, 8, 3.2, 0, Math.PI * 2); ctx.fill();
        } else if (wc === 'dai-dao') {
          ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(22, 4); ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath(); ctx.moveTo(20, 2); ctx.quadraticCurveTo(32, -5, 40, 3); ctx.lineTo(22, 9); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6; ctx.stroke();
        } else if (wc === 'song-chuy') {
          ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.moveTo(6, 7); ctx.lineTo(22, 9); ctx.moveTo(6, -7); ctx.lineTo(22, -9); ctx.stroke();
          ctx.fillStyle = '#eab308';
          ctx.beginPath(); ctx.arc(24, 9, 5.2, 0, Math.PI * 2); ctx.arc(24, -9, 5.2, 0, Math.PI * 2); ctx.fill();
        } else if (wc === 'cung-no') {
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.moveTo(8, 5); ctx.lineTo(24, 5); ctx.stroke();
          ctx.strokeStyle = '#d97706'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(20, 5, 10, -1.1, 1.1); ctx.stroke();
          ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(14, 5); ctx.lineTo(32, 5); ctx.stroke();
        } else if (wc === 'hoa-tien') {
          ctx.fillStyle = '#b91c1c'; ctx.fillRect(8, 1, 20, 9);
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6; ctx.strokeRect(8, 1, 20, 9);
          ctx.fillStyle = '#fb923c';
          ctx.beginPath(); ctx.arc(30, 5.5, 4.2, 0, Math.PI * 2); ctx.fill();
        } else if (wc === 'long-tuyen-kiem') {
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5; ctx.globalAlpha = 0.45;
          ctx.beginPath(); ctx.moveTo(10, 5); ctx.lineTo(36, 3); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(9, 5); ctx.lineTo(35, 3); ctx.stroke();
          ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(11, 10); ctx.stroke();
        } else if (wc === 'gay-tre') {
          ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3.4;
          ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(30, 4); ctx.stroke();
          ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(17, 5); ctx.lineTo(20, 5); ctx.stroke();
        } else {
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(30, 4); ctx.stroke();
          ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(10, 10); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(28, 4); ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = '#f9d2b0';
      ctx.beginPath(); ctx.arc(0, -10 + bob, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = opts.isPlayer ? '#b91c1c' : accent;
      ctx.beginPath(); ctx.arc(0, -13 + bob, 9.5, Math.PI, Math.PI * 2); ctx.fill();

      if (opts.bannerText) {
        const wave = Math.sin(state.time * 6) * 4;
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-12, -56); ctx.stroke();
        ctx.fillStyle = '#c81e1e';
        ctx.beginPath(); ctx.moveTo(-12, -56); ctx.lineTo(44, -49 + wave); ctx.lineTo(38, -24 + wave); ctx.lineTo(-12, -29); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.font = 'bold 8px sans-serif';
        ctx.fillText('PHÁ CƯỜNG ĐỊCH', -9, -42 + wave * 0.4);
        ctx.fillText('BÁO HOÀNG ÂN', -9, -32 + wave * 0.4);
      }

      ctx.globalAlpha = 1;
      ctx.font = opts.isPlayer ? 'bold 12px sans-serif' : '600 11px sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(label).width + 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(-tw / 2, 21, tw, 16);
      ctx.fillStyle = opts.isPlayer ? '#fde047' : '#f8fafc';
      ctx.fillText(label, 0, 33);
      ctx.restore();
    };

    const drawEnemy = (e: EnemyEnt) => {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Vòng đèn tuần tra cho chế độ Thủy đặc công Yết Kiêu!
      if (mode === 'stealth-sabotage') {
        const ang = e.patrolAngle ?? 0;
        ctx.fillStyle = 'rgba(253, 224, 71, 0.17)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 170, ang - 0.38, ang + 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (state.targetEnemyId === e.id) {
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2); ctx.stroke();
      }

      if (e.kind === 'ship' || e.kind === 'supply-ship' || (waterMode && e.isBoss)) {
        // Thuyền chiến / thuyền lương Nguyên chi tiết có cánh buồm nẹp tre
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.ellipse(4, 9, e.radius + 11, e.radius * 0.68, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
        ctx.beginPath(); ctx.ellipse(0, 2, e.radius + 10, e.radius * 0.66, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = e.accent; ctx.lineWidth = 2.5; ctx.stroke();
        if (e.kind === 'supply-ship') {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(-14, -8, 11, 13); ctx.fillRect(1, -8, 11, 13);
          ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.5; ctx.strokeRect(-14, -8, 11, 13); ctx.strokeRect(1, -8, 11, 13);
        } else {
          ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-6, -21, 19, 25);
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1;
          for (let sy = -16; sy <= 0; sy += 5) { ctx.beginPath(); ctx.moveTo(-6, sy); ctx.lineTo(13, sy); ctx.stroke(); }
          ctx.fillStyle = '#b91c1c'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('元', -1, -4);
        }
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.ellipse(0, 14, e.radius + 2, 8, 0, 0, Math.PI * 2); ctx.fill();
        // Hình dáng ngựa cho kỵ binh Mông Cổ
        if (e.kind === 'cavalry') {
          ctx.fillStyle = '#6b4226';
          ctx.beginPath(); ctx.ellipse(0, 6, e.radius + 4, 10, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : e.color;
        ctx.beginPath(); ctx.arc(0, -1, e.radius * 0.88, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = e.accent; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.moveTo(-9, -7); ctx.lineTo(0, -21); ctx.lineTo(9, -7); ctx.closePath(); ctx.fill();
      }

      if (e.burnTimer > 0) {
        ctx.fillStyle = `rgba(249, 115, 22, ${0.65 + Math.sin(state.time * 16) * 0.25})`;
        ctx.beginPath(); ctx.arc(0, -6, e.radius * 0.72, 0, Math.PI * 2); ctx.fill();
      }
      if (e.stuckTimer > 0) {
        ctx.fillStyle = '#fde047'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('MẮC CỌC GỖ LIM!', 0, -e.radius - 20);
      }
      const bw = e.isBoss ? 72 : 40;
      ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillRect(-bw / 2, -e.radius - 13, bw, 6);
      ctx.fillStyle = e.isBoss ? '#facc15' : '#ef4444'; ctx.fillRect(-bw / 2 + 1, -e.radius - 12, Math.max(0, (bw - 2) * (e.hp / Math.max(1, e.maxHp))), 4);
      if (e.isBoss || mode === 'stealth-sabotage') {
        ctx.font = 'bold 11.5px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fef08a';
        ctx.fillText(e.name, 0, e.radius + 17);
      }
      ctx.restore();
    };

    // ------------------------------------------------------------------ VÒNG LẶP 60FPS
    let last = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (!pausedRef.current && !state.finished) {
        state.time += dt;
        const p = state.player;
        if (p.atkCd > 0) p.atkCd = Math.max(0, p.atkCd - dt);
        if (p.skillCd > 0) p.skillCd = Math.max(0, p.skillCd - dt);
        if (p.shield > 0) p.shield = Math.max(0, p.shield - dt);
        if (p.buffTimer > 0) p.buffTimer = Math.max(0, p.buffTimer - dt);
        if (p.stealthTimer > 0) p.stealthTimer = Math.max(0, p.stealthTimer - dt);
        if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
        if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
        if (state.warnTimer > 0) state.warnTimer = Math.max(0, state.warnTimer - dt);
        if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);

        // Chuyển mực nước thủy triều thực tế của Trận Bạch Đằng!
        if (mode === 'bach-dang-master') {
          const targetTide = state.bdPhase === 'stake' ? 0.12 : state.bdPhase === 'lure' ? 0.94 : 0.05;
          state.tideLevel += (targetTide - state.tideLevel) * Math.min(1, dt * 1.4);
          if (state.bdPhase === 'lure') {
            state.bdLureTimer += dt;
            const shipsInShoal = state.enemies.filter((e) => e.hp > 0 && inRect(e.x, e.y, BD_SHOAL)).length;
            if (shipsInShoal >= 2 || state.bdLureTimer >= 13) {
              state.bdPhase = 'counter';
              state.bannerText = 'GIỮA TRƯA — THỦY TRIỀU RÚT MẠNH! BÃI CỌC GỖ LIM LỘ DIỆN — BẤM [SPACE] THẢ BÈ HỎA CÔNG!';
              state.bannerTimer = 6.5;
              if (!calmRef.current) state.shake = 10;
              if (shipsInShoal === 0) {
                addWarn('Chưa nhử kịp hạm đội địch vào giữa bãi cọc trước lúc nước rút! Chặn ngay kẻo chúng thoát ra biển!', 'Nhử địch chưa vào đúng bãi cọc');
              }
            }
          }
        }

        // Điều khiển Minh Vũ (WASD/Mũi tên + Chạm đất)
        let mx = 0; let my = 0;
        if (state.keys.has('w') || state.keys.has('arrowup')) my -= 1;
        if (state.keys.has('s') || state.keys.has('arrowdown')) my += 1;
        if (state.keys.has('a') || state.keys.has('arrowleft')) mx -= 1;
        if (state.keys.has('d') || state.keys.has('arrowright')) mx += 1;

        if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my); mx /= len; my /= len;
          state.waypoint = null; state.targetEnemyId = null;
        } else {
          if (state.targetEnemyId !== null) {
            const tgt = state.enemies.find((e) => e.id === state.targetEnemyId && e.hp > 0);
            if (tgt) state.waypoint = { x: tgt.x, y: tgt.y, pulse: 0.7 };
            else { state.targetEnemyId = null; state.waypoint = null; }
          }
          if (state.waypoint) {
            const dx = state.waypoint.x - p.x; const dy = state.waypoint.y - p.y;
            const d = Math.hypot(dx, dy);
            state.waypoint.pulse = Math.max(0, state.waypoint.pulse - dt * 0.9);
            if (d > 14) { mx = dx / d; my = dy / d; } else state.waypoint = null;
          }
        }

        const spd = p.speed * (p.buffTimer > 0 ? 1.18 : 1);
        p.x = clamp(p.x + mx * spd * dt, 54, WORLD_W - 54);
        p.y = clamp(p.y + my * spd * dt, mode === 'bach-dang-master' ? 142 : 66, mode === 'bach-dang-master' ? WORLD_H - 142 : WORLD_H - 66);
        if (mx !== 0 || my !== 0) { p.facing = Math.atan2(my, mx); p.stepPhase += dt; }

        // Tự chém / bắn khi kẻ địch vào tầm vũ khí ở chế độ combat-push / bach-dang counter
        if (mode === 'combat-push' || mode === 'thanh-da' || (mode === 'bach-dang-master' && state.bdPhase === 'counter')) {
          const wSpec = weaponSpecOf(weaponRef.current);
          const autoRange = wSpec.ranged && (wSpec.code === 'cung-no' || wSpec.code === 'hoa-tien')
            ? 240
            : Math.max(waterMode ? 104 : 88, wSpec.reach - 18);
          const closeEnemy = state.enemies.find((e) => e.hp > 0 && dist(p.x, p.y, e.x, e.y) <= autoRange + e.radius);
          if (closeEnemy && p.atkCd <= 0) doBasicAttack();
        }

        // Cập nhật Danh tướng đồng hành
        const updateAlly = (al: { x: number; y: number; facing: number; atkCd: number; stepPhase: number }, ox: number, oy: number, dmgScale: number) => {
          if (al.atkCd > 0) al.atkCd = Math.max(0, al.atkCd - dt);
          const fightAllowed = mode === 'combat-push' || mode === 'thanh-da' || (mode === 'bach-dang-master' && state.bdPhase === 'counter');
          let foe: EnemyEnt | null = null;
          if (fightAllowed) {
            let best = 235;
            for (const e of state.enemies) if (e.hp > 0) { const d = dist(al.x, al.y, e.x, e.y); if (d < best) { best = d; foe = e; } }
          }
          const gx = foe ? foe.x : clamp(p.x + ox, 62, WORLD_W - 62);
          const gy = foe ? foe.y : clamp(p.y + oy, 72, WORLD_H - 72);
          const d = dist(al.x, al.y, gx, gy);
          if (d > (foe ? 58 : 26)) {
            const a = Math.atan2(gy - al.y, gx - al.x);
            al.x = clamp(al.x + Math.cos(a) * 214 * dt, 60, WORLD_W - 60);
            al.y = clamp(al.y + Math.sin(a) * 214 * dt, 70, WORLD_H - 70);
            al.facing = a; al.stepPhase += dt;
          }
          if (foe && d <= 86 + foe.radius && al.atkCd <= 0) {
            al.atkCd = 0.92;
            damageEnemy(foe, Math.round(atkPower * dmgScale), al);
            state.slashes.push({ x: al.x, y: al.y, angle: al.facing, radius: 66, color: chapter.ally.accentColor, life: 0.16, maxLife: 0.16 });
          }
        };
        updateAlly(state.ally, -66, -46, 0.72);
        if (state.ally2) updateAlly(state.ally2, -70, 52, 0.56);

        // Sinh quân địch chỉ ở chế độ combat-push! (Các chế độ bàn kế hoạch / thanh dã / yết kiêu / bạch đằng không spam mob!)
        if (mode === 'combat-push') {
          const alive = state.enemies.filter((e) => e.hp > 0).length;
          if (!state.bossSpawned && state.defeated >= Math.max(4, Math.floor(state.target * 0.65))) {
            state.bossSpawned = true;
            spawnEnemy(true);
          }
          state.spawnCd -= dt;
          const maxAlive = Math.min(7, 4 + Math.floor(chapter.id / 3));
          if (state.spawnCd <= 0 && alive < maxAlive && (state.defeated + alive < state.target + 2 || !state.bossDefeated)) {
            spawnEnemy(false);
            state.spawnCd = Math.max(1.4, 2.5 - chapter.id * 0.06);
          }
        }

        // Cập nhật kẻ địch theo từng chế độ
        for (const e of state.enemies) {
          if (e.hp <= 0) continue;
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
          if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
          if (e.stuckTimer > 0) e.stuckTimer = Math.max(0, e.stuckTimer - dt);
          if (e.atkCd > 0) e.atkCd = Math.max(0, e.atkCd - dt);

          if (e.burnTimer > 0) {
            const prev = Math.floor(e.burnTimer * 2);
            e.burnTimer = Math.max(0, e.burnTimer - dt);
            if (Math.floor(e.burnTimer * 2) !== prev) damageEnemy(e, e.stuckTimer > 0 ? 22 : 11, undefined, 'HỎA CÔNG');
          }

          // Chế độ Yết Kiêu tàng hình: đèn tuần tra xoay quanh chiến thuyền!
          if (mode === 'stealth-sabotage') {
            e.patrolAngle = (e.patrolAngle ?? 0) + dt * (e.isBoss ? 1.05 : 0.72);
            const dToP = dist(e.x, e.y, p.x, p.y);
            if (p.stealthTimer <= 0 && dToP < 168) {
              const angToP = Math.atan2(p.y - e.y, p.x - e.x);
              let diff = angToP - e.patrolAngle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              if (Math.abs(diff) < 0.38 && e.atkCd <= 0) {
                e.atkCd = 1.1;
                addFloat(e.x, e.y - 30, 'PHÁT HIỆN! BẮN TÊN!', '#f87171');
                state.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(angToP) * 320, vy: Math.sin(angToP) * 320, fromAlly: false, damage: 14, color: '#ef4444', radius: 6, life: 1.2 });
              }
            }
            continue;
          }

          // Chế độ Bạch Đằng: thuyền địch tiến ra cửa biển phía Đông (x tăng dần), dính cọc gỗ lim khi triều rút!
          if (mode === 'bach-dang-master') {
            if (state.bdPhase === 'counter' && state.tideLevel < 0.48 && e.stuckTimer <= 0) {
              for (const st of state.bdStakes) {
                if (dist(e.x, e.y, st.x, st.y) <= e.radius + 14) {
                  e.stuckTimer = 4.5;
                  damageEnemy(e, 46, undefined, 'MẮC CỌC GỖ LIM!');
                  addParticles(e.x, e.y, '#e2e8f0', 16, 145);
                  break;
                }
              }
            }
            const shipSpd = e.stuckTimer > 0 ? 5 : e.speed;
            if (state.bdPhase === 'lure') {
              // Đuổi theo thuyền nhẹ Nguyễn Khoái/Minh Vũ nếu đã khiêu chiến, đồng thời xuôi dòng về phía Đông
              const tx = e.alerted ? p.x + 110 : WORLD_W - 60;
              const ty = e.alerted ? p.y : e.y;
              const a = Math.atan2(ty - e.y, Math.max(40, tx - e.x));
              e.x += Math.cos(a) * shipSpd * dt;
              e.y = clamp(e.y + Math.sin(a) * shipSpd * 0.7 * dt, 165, WORLD_H - 165);
            } else {
              // Giai đoạn phản công: hạm đội địch tìm đường chạy thục mạng ra cửa biển phía Đông!
              e.x += shipSpd * dt;
              if (e.x > WORLD_W - 60) {
                e.hp = 0;
                state.bdEscaped += 1;
                addWarn(`Một chiến thuyền địch đã lọt khe cọc thoát ra biển! (${state.bdEscaped}/2)`, 'Thuyền địch lọt khe cọc thoát ra biển');
              }
            }
            if (dist(e.x, e.y, p.x, p.y) < 260 && e.atkCd <= 0) {
              e.atkCd = 2.0;
              const a = Math.atan2(p.y - e.y, p.x - e.x);
              state.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, fromAlly: false, damage: 11, color: '#ef4444', radius: 6, life: 1.5 });
            }
            continue;
          }

          if (e.stunTimer > 0) continue;
          const dToP = dist(e.x, e.y, p.x, p.y);
          const angle = Math.atan2(p.y - e.y, p.x - e.x);
          if (e.kind === 'supply-ship') {
            e.x -= e.speed * dt;
            e.y += Math.sin(state.time * 1.4 + e.id) * 26 * dt;
            if (e.x < 90) e.x = WORLD_W - 110;
          } else if (e.ranged && dToP < 270 && dToP > 130) {
            if (e.atkCd <= 0) {
              e.atkCd = e.isBoss ? 1.6 : 2.2;
              state.projectiles.push({ x: e.x, y: e.y, vx: Math.cos(angle) * 290, vy: Math.sin(angle) * 290, fromAlly: false, damage: e.damage, color: '#ef4444', radius: e.isBoss ? 7 : 5, life: 1.6 });
            }
          } else if (dToP > e.radius + 20) {
            e.x = clamp(e.x + Math.cos(angle) * e.speed * dt, 58, WORLD_W - 58);
            e.y = clamp(e.y + Math.sin(angle) * e.speed * dt, 70, WORLD_H - 70);
          } else if (e.atkCd <= 0) {
            e.atkCd = 1.05;
            const taken = p.shield > 0 ? Math.round(e.damage * 0.25) : e.damage;
            p.hp = Math.max(0, p.hp - taken); p.hitFlash = 0.18;
            addFloat(p.x, p.y - 26, p.shield > 0 ? `CHẮN -${taken}` : `-${taken}`, p.shield > 0 ? '#60a5fa' : '#f87171');
            if (!calmRef.current) state.shake = Math.max(state.shake, 5);
          }
        }
        state.enemies = state.enemies.filter((e) => e.hp > 0);

        // Cập nhật đạn & bè hỏa công
        for (const pr of state.projectiles) {
          pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
          if (pr.fire && Math.random() < 0.5) addParticles(pr.x, pr.y, '#fb923c', 1, 38);
          if (pr.fromAlly) {
            for (const e of state.enemies) {
              if (e.hp > 0 && dist(pr.x, pr.y, e.x, e.y) <= e.radius + pr.radius) {
                if (pr.fire) e.burnTimer = Math.max(e.burnTimer, 3.2);
                const bonus = e.stuckTimer > 0 ? 1.85 : 1;
                damageEnemy(e, pr.damage * bonus, pr, e.stuckTimer > 0 ? 'BÈ LỬA THIÊU CỌC!' : pr.fire ? 'HỎA CÔNG' : undefined);
                pr.life = 0; break;
              }
            }
          } else if (dist(pr.x, pr.y, p.x, p.y) <= 20 + pr.radius) {
            const taken = p.shield > 0 ? Math.round(pr.damage * 0.25) : pr.damage;
            p.hp = Math.max(0, p.hp - taken); p.hitFlash = 0.18;
            addFloat(p.x, p.y - 24, `-${taken}`, '#f87171');
            pr.life = 0;
          }
        }
        state.projectiles = state.projectiles.filter((pr) => pr.life > 0);
        for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
        state.particles = state.particles.filter((pt) => pt.life > 0);
        for (const sl of state.slashes) sl.life -= dt;
        state.slashes = state.slashes.filter((sl) => sl.life > 0);
        for (const fl of state.floats) { fl.y -= 36 * dt; fl.life -= dt; }
        state.floats = state.floats.filter((fl) => fl.life > 0);

        // Điều kiện Thắng / Thua theo từng chế độ
        if (p.hp <= 0) {
          state.finished = true;
          finishRef.current({ won: false, stars: 0, score: state.score, defeated: state.defeated, hpPercent: 0, elapsedSec: Math.round(state.time), mistakes: state.mistakes, failReason: 'Sinh lực Minh Vũ đã cạn — hãy di chuyển linh hoạt và tận dụng kỹ năng danh tướng!' });
        } else if (mode === 'bach-dang-master' && state.bdEscaped >= 2) {
          state.finished = true;
          finishRef.current({ won: false, stars: 0, score: state.score, defeated: state.defeated, hpPercent: Math.round((p.hp / p.maxHp) * 100), elapsedSec: Math.round(state.time), mistakes: state.mistakes, failReason: 'Hạm đội Ô Mã Nhi đã lọt qua khe hở bãi cọc thoát ra biển! Hãy cắm kín bãi cạn ngã ba sông Chanh lúc triều rút và dụ địch đi thẳng vào trận địa!' });
        } else if (mode === 'bach-dang-master' && state.bdPhase === 'counter' && state.enemies.length === 0) {
          state.finished = true;
          const hpPct = Math.round((p.hp / p.maxHp) * 100);
          const stars = state.mistakes.length === 0 && tacticBuff ? 3 : state.mistakes.length <= 1 ? 2 : 1;
          finishRef.current({ won: true, stars, score: state.score + 550, defeated: state.defeated, hpPercent: hpPct, elapsedSec: Math.round(state.time), mistakes: state.mistakes });
        } else if (mode === 'stealth-sabotage' && state.enemies.length === 0) {
          state.finished = true;
          const hpPct = Math.round((p.hp / p.maxHp) * 100);
          const stars = hpPct >= 70 && tacticBuff ? 3 : 2;
          finishRef.current({ won: true, stars, score: state.score + 420, defeated: 5, hpPercent: hpPct, elapsedSec: Math.round(state.time) });
        } else if (mode === 'combat-push' && state.bossDefeated && state.defeated >= state.target) {
          state.finished = true;
          const hpPct = Math.round((p.hp / p.maxHp) * 100);
          const stars = hpPct >= 65 && tacticBuff ? 3 : hpPct >= 40 ? 2 : 1;
          finishRef.current({ won: true, stars, score: state.score + Math.round(hpPct * 4) + (tacticBuff ? 250 : 0), defeated: state.defeated, hpPercent: hpPct, elapsedSec: Math.round(state.time) });
        }

        // Camera bám mượt theo Minh Vũ
        state.camX += (clamp(p.x - state.viewW * 0.5, 0, Math.max(0, WORLD_W - state.viewW)) - state.camX) * Math.min(1, dt * 8);
        state.camY += (clamp(p.y - state.viewH * 0.5, 0, Math.max(0, WORLD_H - state.viewH)) - state.camY) * Math.min(1, dt * 8);

        // Đồng bộ HUD 10Hz
        state.hudAcc += dt;
        if (state.hudAcc >= 0.1) {
          state.hudAcc = 0;
          const doneNodes = state.planNodes.filter((n) => n.done).length;
          const curProgress = (mode === 'council-plan' || mode === 'thanh-da')
            ? doneNodes
            : mode === 'bach-dang-master'
              ? (state.bdPhase === 'stake' ? state.bdStakes.filter((s) => s.inShoal).length : state.defeated)
              : state.defeated;
          const curTarget = (mode === 'council-plan' || mode === 'thanh-da')
            ? state.planNodes.length
            : mode === 'bach-dang-master'
              ? (state.bdPhase === 'stake' ? 8 : 4)
              : state.target;

          const tideLow = mode === 'bach-dang-master' && state.tideLevel < 0.48;
          const tideLabel = mode === 'bach-dang-master'
            ? (state.bdPhase === 'stake' ? `Triều Rút · Cắm cọc bãi cạn (${state.bdStakes.filter((s) => s.inShoal).length}/8)`
              : state.bdPhase === 'lure' ? 'Triều Cường · Nhử Ô Mã Nhi vào bãi cọc!'
                : 'Triều Rút Mạnh · Cọc lộ diện · Phóng Bè Hỏa Công!')
            : null;
          const actionLabel = mode === 'council-plan' ? 'Bàn kế / Thực thi'
            : mode === 'thanh-da' ? 'Sơ tán / Phá cầu'
              : mode === 'stealth-sabotage' ? (state.enemies.some((e) => dist(p.x, p.y, e.x, e.y) <= e.radius + 54) ? 'Đục Đáy Thuyền!' : 'Lặn Tàng Hình')
                : mode === 'bach-dang-master'
                  ? (state.bdPhase === 'stake' ? 'Cắm Cọc Gỗ Lim' : state.bdPhase === 'lure' ? 'Khiêu Chiến Nhử Địch' : 'Thả Bè Hỏa Công')
                  : chapter.ally.skillName;
          const phaseLabel = mode === 'council-plan' ? 'Bàn kế sách'
            : mode === 'thanh-da' ? 'Thanh dã'
              : mode === 'stealth-sabotage' ? 'Thủy đặc công'
                : mode === 'bach-dang-master' ? (state.bdPhase === 'stake' ? 'GĐ 1: Cắm cọc' : state.bdPhase === 'lure' ? 'GĐ 2: Nhử địch' : 'GĐ 3: Hỏa công')
                  : 'Giao chiến';

          setUi({
            cd: p.skillCd,
            ready: mode === 'council-plan' || (mode === 'bach-dang-master' && state.bdPhase === 'stake') || p.skillCd <= 0.01,
            banner: state.bannerTimer > 0 ? state.bannerText : null,
            warn: state.warnTimer > 0 ? state.warnText : null,
            tideLabel, tideLow, actionLabel, actionHint: 'SPACE',
            bdPhase: state.bdPhase,
            bdStakesCount: state.bdStakes.filter((s) => s.inShoal).length,
            stealthActive: p.stealthTimer > 0,
          });
          hudRef.current?.({
            hp: Math.ceil(p.hp), maxHp: p.maxHp,
            defeated: Math.min(curProgress, curTarget), target: curTarget,
            score: state.score, bossActive: state.bossSpawned && !state.bossDefeated,
            tideLabel, phaseLabel,
          });
        }
      }

      // ------------------------------------------------------------------ VẼ KHUNG HÌNH 60FPS
      ctx.save();
      const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
      ctx.translate(-Math.round(state.camX) + sx, -Math.round(state.camY) + sy);

      // 1. Nền minh họa 2D chi tiết đã dựng sẵn
      ctx.drawImage(terrainImg, 0, 0);

      // 2. Sóng nước & hiệu ứng ánh sáng sống động trên mặt sông/biển
      if (waterMode || chapter.theme === 'man-tro' || chapter.theme === 'dong-bo-dau') {
        ctx.strokeStyle = chapter.theme === 'luc-dau-dem' ? 'rgba(148, 226, 255, 0.14)' : 'rgba(224, 247, 255, 0.2)';
        ctx.lineWidth = 2;
        const startY = chapter.theme === 'dong-bo-dau' ? 600 : 155;
        const endY = chapter.theme === 'bach-dang' ? WORLD_H - 155 : WORLD_H - 40;
        for (let y = startY; y < endY; y += 58) {
          ctx.beginPath();
          for (let x = 0; x <= WORLD_W; x += 72) {
            const wy = y + Math.sin(x * 0.016 + state.time * 2.3 + y * 0.03) * 5;
            if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }
      }

      // 3. Lớp thủy triều động + Vùng bãi cạn + Cọc gỗ lim do chính tay người chơi cắm ở Bạch Đằng!
      if (mode === 'bach-dang-master') {
        const exposed = 1 - state.tideLevel;
        // Vùng bãi cạn chiến lược ngã ba sông Chanh
        ctx.save();
        ctx.fillStyle = `rgba(218, 190, 130, ${0.14 + exposed * 0.34})`;
        ctx.fillRect(BD_SHOAL.x, BD_SHOAL.y, BD_SHOAL.w, BD_SHOAL.h);
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = state.bdPhase === 'stake' ? '#fde047' : 'rgba(254, 240, 138, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(BD_SHOAL.x, BD_SHOAL.y, BD_SHOAL.w, BD_SHOAL.h);
        ctx.setLineDash([]);
        ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('BÃI CẠN NGÃ BA SÔNG CHANH — CẮM CỌC TẠI ĐÂY', BD_SHOAL.x + BD_SHOAL.w / 2, BD_SHOAL.y + 22);
        // Hai vùng cửa lạch mai phục (cấm cắm cọc chắn!)
        if (state.bdPhase === 'stake') {
          for (const m of BD_CREEK_MOUTHS) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.22)'; ctx.fillRect(m.x, m.y, m.w, m.h);
            ctx.strokeStyle = '#f87171'; ctx.lineWidth = 2; ctx.strokeRect(m.x, m.y, m.w, m.h);
            ctx.fillStyle = '#fecaca'; ctx.font = 'bold 11px sans-serif';
            ctx.fillText('CỬA LẠCH BÈ LỬA (CẤM CHẮN)', m.x + m.w / 2, m.y + m.h / 2 + 4);
          }
        }
        // Vẽ từng cọc gỗ lim bịt sắt theo mực nước thủy triều!
        for (const st of state.bdStakes) {
          if (exposed < 0.35) {
            ctx.strokeStyle = 'rgba(254, 240, 138, 0.42)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(st.x, st.y, 10, 5, 0, 0, Math.PI * 2); ctx.stroke();
          } else {
            const vh = st.h * exposed;
            ctx.strokeStyle = 'rgba(224, 247, 255, 0.78)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.ellipse(st.x, st.y + 3, 13 + Math.sin(state.time * 5 + st.x) * 2, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = st.badMouth ? '#991b1b' : '#5c3317';
            ctx.fillRect(st.x - 5, st.y - vh, 10, vh + 4);
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath(); ctx.moveTo(st.x - 5, st.y - vh); ctx.lineTo(st.x, st.y - vh - 10); ctx.lineTo(st.x + 5, st.y - vh); ctx.closePath(); ctx.fill();
          }
        }
        ctx.restore();
      }

      // 4. Các điểm tương tác Bàn kế sách / Kho lương Thanh dã / Nhịp cầu / Hầm chông
      for (const n of state.planNodes) {
        ctx.save();
        ctx.translate(n.x, n.y);
        const pulse = 26 + Math.sin(state.time * 5) * 4;
        ctx.fillStyle = n.done ? 'rgba(34, 197, 94, 0.25)' : 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath(); ctx.arc(0, 0, n.done ? 24 : pulse, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = n.done ? '#4ade80' : '#facc15'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
        // Biểu tượng trung tâm
        ctx.fillStyle = n.done ? '#166534' : '#7e1616';
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(n.done ? '✓' : n.icon === 'granary' ? '🌾' : n.icon === 'bridge' ? '✕' : n.icon === 'king' ? '♛' : n.icon === 'trap' ? '▲' : '★', 0, 5);
        // Bảng tên điểm kế hoạch
        const tag = n.done ? `✓ ${n.label}` : n.label;
        ctx.font = 'bold 11.5px sans-serif';
        const tw = ctx.measureText(tag).width + 14;
        ctx.fillStyle = n.done ? 'rgba(20, 83, 45, 0.86)' : 'rgba(36, 20, 14, 0.88)';
        ctx.fillRect(-tw / 2, 26, tw, 18);
        ctx.fillStyle = n.done ? '#bbf7d0' : '#fef08a';
        ctx.fillText(tag, 0, 39);
        ctx.restore();
      }

      // 5. Vòng đích khi chạm/nhấp chuột mặt đất
      if (state.waypoint) {
        const wp = state.waypoint;
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(wp.x, wp.y, 12 + Math.sin(state.time * 9) * 4, 0, Math.PI * 2); ctx.stroke();
      }

      // 6. Các nhân vật: Danh tướng phụ, Danh tướng chính, Kẻ địch, Minh Vũ
      if (state.ally2 && chapter.secondaryAlly) {
        drawHero(state.ally2.x, state.ally2.y, state.ally2.facing, chapter.secondaryAlly.robeColor, chapter.secondaryAlly.accentColor, chapter.secondaryAlly.name, { isBoat: waterMode, step: state.ally2.stepPhase });
      }
      drawHero(state.ally.x, state.ally.y, state.ally.facing, chapter.ally.robeColor, chapter.ally.accentColor, chapter.ally.name, {
        isBoat: waterMode, bannerText: chapter.ally.hasSixWordBanner ? chapter.ally.bannerText : undefined, step: state.ally.stepPhase,
      });
      for (const e of state.enemies) drawEnemy(e);
      drawHero(state.player.x, state.player.y, state.player.facing, '#b91c1c', '#facc15', 'Minh Vũ', {
        isPlayer: true, isBoat: waterMode && state.player.stealthTimer <= 0, shield: state.player.shield > 0,
        stealth: state.player.stealthTimer > 0, step: state.player.stepPhase, flash: state.player.hitFlash,
      });

      // 7. MŨI TÊN VÀNG CHỈ ĐƯỜNG quanh Minh Vũ trỏ thẳng tới mục tiêu kế tiếp!
      const nextPlan = state.planNodes.find((n) => !n.done);
      const priorityPt: Vec2 | null = nextPlan
        ? { x: nextPlan.x, y: nextPlan.y }
        : (mode === 'bach-dang-master' && state.bdPhase === 'stake')
          ? { x: BD_SHOAL.x + BD_SHOAL.w * 0.5, y: BD_SHOAL.y + BD_SHOAL.h * 0.5 }
          : (state.enemies.find((e) => e.isBoss && e.hp > 0) ?? state.enemies.reduce<EnemyEnt | null>((best, cur) => {
            if (cur.hp <= 0) return best;
            return !best || dist(state.player.x, state.player.y, cur.x, cur.y) < dist(state.player.x, state.player.y, best.x, best.y) ? cur : best;
          }, null));
      if (priorityPt) {
        const ang = Math.atan2(priorityPt.y - state.player.y, priorityPt.x - state.player.x);
        const ad = 50 + Math.sin(state.time * 7) * 3;
        ctx.save();
        ctx.translate(state.player.x + Math.cos(ang) * ad, state.player.y + Math.sin(ang) * ad);
        ctx.rotate(ang);
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -9); ctx.lineTo(-4, 0); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 8. Vệt chém, đạn/bè lửa, hạt, chữ nổi
      for (const sl of state.slashes) {
        const alpha = sl.life / sl.maxLife;
        ctx.save(); ctx.translate(sl.x, sl.y); ctx.strokeStyle = sl.color; ctx.globalAlpha = alpha * 0.85; ctx.lineWidth = 7;
        ctx.beginPath();
        if (sl.radius >= 175) ctx.arc(0, 0, sl.radius * (1 - alpha * 0.25), 0, Math.PI * 2);
        else ctx.arc(0, 0, sl.radius * 0.72, sl.angle - 1.05, sl.angle + 1.05);
        ctx.stroke(); ctx.restore();
      }
      for (const pr of state.projectiles) {
        ctx.fillStyle = pr.color; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2); ctx.fill();
        if (pr.fire) { ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius * 0.5, 0, Math.PI * 2); ctx.fill(); }
      }
      for (const pt of state.particles) { ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.textAlign = 'center';
      for (const fl of state.floats) {
        ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife); ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color; ctx.fillText(fl.text, fl.x, fl.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // 9. MINIMAP CHIẾN THUẬT GÓC TRÊN TRÁI (bấm thẳng vào để di chuyển nhanh!)
      ctx.save();
      const mx0 = 14; const my0 = 14; const mw = 168; const mh = 100;
      ctx.fillStyle = 'rgba(20, 14, 10, 0.82)'; ctx.fillRect(mx0, my0, mw, mh);
      ctx.drawImage(terrainImg, mx0 + 2, my0 + 2, mw - 4, mh - 4);
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(mx0 + 2, my0 + 2, mw - 4, mh - 4);
      ctx.strokeStyle = '#d99a06'; ctx.lineWidth = 2; ctx.strokeRect(mx0, my0, mw, mh);
      const sxm = (mw - 4) / WORLD_W; const sym = (mh - 4) / WORLD_H;
      for (const st of state.bdStakes) { ctx.fillStyle = st.badMouth ? '#ef4444' : '#fde047'; ctx.fillRect(mx0 + 2 + st.x * sxm - 1.5, my0 + 2 + st.y * sym - 1.5, 3, 3); }
      for (const n of state.planNodes) { ctx.fillStyle = n.done ? '#4ade80' : '#facc15'; ctx.beginPath(); ctx.arc(mx0 + 2 + n.x * sxm, my0 + 2 + n.y * sym, 3.8, 0, Math.PI * 2); ctx.fill(); }
      for (const e of state.enemies) { ctx.fillStyle = e.isBoss ? '#fb7185' : '#ef4444'; ctx.beginPath(); ctx.arc(mx0 + 2 + e.x * sxm, my0 + 2 + e.y * sym, e.isBoss ? 4.5 : 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(mx0 + 2 + state.player.x * sxm, my0 + 2 + state.player.y * sym, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.restore();

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [chapter, tacticBuff]);

  const PrimaryIcon = chapter.gameplayMode === 'council-plan' ? ScrollText
    : chapter.gameplayMode === 'thanh-da' ? Hammer
      : chapter.gameplayMode === 'stealth-sabotage' ? Waves
        : chapter.gameplayMode === 'bach-dang-master'
          ? (ui.bdPhase === 'stake' ? Anchor : ui.bdPhase === 'lure' ? Compass : Flame)
          : chapter.ally.skillKind === 'shield-wave' ? Shield : Sparkles;

  const triggerPrimary = useCallback(() => simRef.current.triggerPrimary(), []);
  const triggerAttack = useCallback(() => simRef.current.triggerAttack(), []);
  const advanceBdPhase = useCallback(() => simRef.current.advanceBdPhase(), []);

  return (
    <View style={{ flex: 1, position: 'relative', backgroundColor: '#13241b', overflow: 'hidden' }} testID="topdown-canvas-wrap">
      <div ref={hostRef} style={{ position: 'absolute', inset: 0, touchAction: 'none', userSelect: 'none' }}>
        <canvas ref={canvasRef} style={{ display: 'block', cursor: 'crosshair' }} aria-label={`Chiến trường 2D ${chapter.title}`} />
      </div>

      {/* Chỉ dẫn nhiệm vụ / diễn biến ở trên giữa */}
      {ui.banner ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 14, left: 196, right: 16, alignItems: 'center' }}>
          <View style={{ backgroundColor: 'rgba(28, 20, 12, 0.88)', borderWidth: 1.5, borderColor: '#f6c445', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 7, maxWidth: 680 }}>
            <Txt f="bold" size={13} color="#fef3c7" center>{ui.banner}</Txt>
          </View>
        </View>
      ) : null}

      {/* Cảnh báo sai lầm chiến thuật (đặc biệt khi cắm cọc sai / nhử sai trên Bạch Đằng!) */}
      {ui.warn ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 68, left: 196, right: 16, alignItems: 'center' }}>
          <View style={{ backgroundColor: 'rgba(153, 27, 27, 0.94)', borderWidth: 1.5, borderColor: '#fecaca', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 6, maxWidth: 640 }}>
            <Txt f="bold" size={12.5} color="#ffffff" center>⚠ {ui.warn}</Txt>
          </View>
        </View>
      ) : null}

      {/* Thanh Con nước thủy triều & nút chuyển giai đoạn cho Bạch Đằng */}
      {ui.tideLabel ? (
        <View style={{ position: 'absolute', top: ui.warn ? 112 : 66, left: 196, right: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: ui.tideLow ? 'rgba(180, 83, 9, 0.94)' : 'rgba(14, 116, 144, 0.9)', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5, borderWidth: 1.5, borderColor: '#fde68a' }}>
            <Waves size={15} color="#fef08a" />
            <Txt f="bold" size={12.5} color="#ffffff">{ui.tideLabel}</Txt>
          </View>
          {chapter.gameplayMode === 'bach-dang-master' && ui.bdPhase === 'stake' && ui.bdStakesCount >= 4 ? (
            <Pressable onPress={advanceBdPhase} accessibilityRole="button" testID="bd-ready-lure"
              style={({ pressed }) => ({
                backgroundColor: pressed ? '#14532d' : '#166534', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1.5, borderColor: '#86efac',
              })}>
              <Txt f="heavy" size={12} color="#ffffff">Xong bãi cọc → Đợi triều cường</Txt>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Gợi ý điều khiển góc dưới trái */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 16, bottom: 16, backgroundColor: 'rgba(18, 16, 14, 0.78)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(246, 196, 69, 0.45)', paddingHorizontal: 12, paddingVertical: 8, maxWidth: 340 }}>
        <Txt f="bold" size={12} color="#fde68a">WASD / Mũi tên · Chạm đất hoặc Minimap để chạy</Txt>
        <Txt size={11.5} color="#f5f0e4">
          {chapter.gameplayMode === 'council-plan' ? 'Đi tới biểu tượng vàng · Space: Bàn kế / Thực thi'
            : chapter.gameplayMode === 'thanh-da' ? 'Space: Sơ tán kho lương & phá nhịp cầu Phù Lỗ'
              : chapter.gameplayMode === 'stealth-sabotage' ? (ui.stealthActive ? 'Đang lặn tàng hình — áp sát thuyền bấm Space đục đáy!' : 'Space: Lặn tàng hình tránh đèn / Đục đáy thuyền')
                : chapter.gameplayMode === 'bach-dang-master' ? 'Space / Chạm bãi cạn: Cắm cọc · Nhử địch · Thả bè lửa'
                  : 'Space: Kỹ năng danh tướng · J / Chạm địch: Xung kích'}
        </Txt>
      </View>

      {/* Cụm nút hành động & NÚT KỸ NĂNG LỚN NGỮ CẢNH góc dưới phải */}
      <View style={{ position: 'absolute', right: 18, bottom: 18, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        {chapter.gameplayMode === 'combat-push' || (chapter.gameplayMode === 'bach-dang-master' && ui.bdPhase === 'counter') ? (
          <Pressable onPress={triggerAttack} accessibilityRole="button" accessibilityLabel="Tấn công nhanh (phím J)" testID="topdown-attack-btn"
            style={({ pressed }) => ({
              width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center',
              backgroundColor: pressed ? '#7f1d1d' : '#b3261e', borderWidth: 3, borderColor: '#fde68a',
              boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
            } as object)}>
            <Swords size={26} color="#ffffff" />
            <Txt f="heavy" size={10} color="#fef08a">ĐÁNH [J]</Txt>
          </Pressable>
        ) : null}

        <View style={{ alignItems: 'center', gap: 4 }}>
          <Pressable onPress={triggerPrimary} disabled={!ui.ready} accessibilityRole="button" testID="topdown-skill-btn"
            accessibilityLabel={`${ui.actionLabel} (phím Space)`}
            style={({ pressed }) => ({
              width: 90, height: 90, borderRadius: 45, alignItems: 'center', justifyContent: 'center',
              backgroundColor: ui.ready ? (pressed ? '#b45309' : '#d97706') : 'rgba(51, 65, 85, 0.86)',
              borderWidth: 4, borderColor: ui.ready ? '#fef08a' : '#94a3b8',
              boxShadow: ui.ready ? '0 0 24px rgba(250, 204, 21, 0.72)' : '0 4px 12px rgba(0,0,0,0.4)',
            } as object)}>
            <PrimaryIcon size={30} color={ui.ready ? '#ffffff' : '#cbd5e1'} />
            <Txt f="heavy" size={12} color="#ffffff">{ui.ready ? ui.actionHint : `${Math.ceil(ui.cd)}s`}</Txt>
          </Pressable>
          <View style={{ backgroundColor: 'rgba(18, 16, 14, 0.86)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, borderWidth: 1, borderColor: '#f6c445' }}>
            <Txt f="bold" size={11.5} color="#fef08a" numberOfLines={1}>{ui.actionLabel}</Txt>
          </View>
        </View>
      </View>
    </View>
  );
};
