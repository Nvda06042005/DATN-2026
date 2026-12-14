/**
 * Bước "Vào trận đánh": trận đánh diễn ra ngay trên tranh. Tệp này chỉ vẽ và nhận điều khiển, luật chơi ở lib/battle-engine.ts.
 * Chạm (hoặc giữ) để đi, phím mũi tên hay WASD để đi, Space là nút chính, J là đánh.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, type ImageSourcePropType, Pressable, View, useWindowDimensions } from 'react-native';
import { Anchor, Flame, Footprints, Hammer, Lightbulb, Sparkles, Swords, TriangleAlert, Waves } from 'lucide-react-native';
import { BATTLE_ART, BATTLE_CAST_ART, BATTLE_EXTRA, BATTLE_HERO_LOOKS, BATTLE_SPRITES, BATTLE_STAKES, SPRITES } from '@/components/portal/BattleMedia';
import { Btn, Txt } from '@/components/ui';
import { type Battle, type BattleCanvasProps, type CastState, createBattle, type Foe } from '@/lib/battle-engine';
import {
  BACH_DANG_CREEKS, BACH_DANG_PATCH, BACH_DANG_STAKES, BATTLE_H, BATTLE_SCENES, BATTLE_W, PHU_LO_SPANS, QUAN_CANG_PATCH, QUAN_CANG_SHIPS, type Shape,
} from '@/lib/battle-scenes';
import { clipUri } from '@/lib/story-voice';
import { heroCell } from '@/lib/tran-costumes';

const FONT = 'Manrope_700Bold, Manrope, system-ui, sans-serif';
/** màn cảm ứng (điện thoại, máy tính bảng): nhãn đọc màn hình của nút Đánh / nút chính không nhắc phím J, Space (09/12/2026) */
const KEY_HINT = !(typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
const INK = '#2b1a0c';
const GOLD = '#ffd54a';

/** '#rrggbb' → rgba(); màu không đúng dạng thì giữ nguyên */
const rgba = (hex: string, a: number): string => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};
/** Đốm mềm (tâm đậm, mép tan) vẽ sẵn theo màu: khói bụi, tia lửa không phải tạo dải màu mỗi khung hình */
const BLOBS = new Map<string, HTMLCanvasElement>();
const blob = (color: string): HTMLCanvasElement | null => {
  const old = BLOBS.get(color);
  if (old) return old;
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const b = c.getContext('2d');
  if (!b) return null;
  const gr = b.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, rgba(color, 1)); gr.addColorStop(0.42, rgba(color, 0.55)); gr.addColorStop(1, rgba(color, 0));
  b.fillStyle = gr; b.fillRect(0, 0, 64, 64);
  BLOBS.set(color, c);
  return c;
};
/** Tia lửa, ánh vàng thì cộng sáng; bụi đất, bọt nước thì vẽ thường */
const WARM = new Set(['#fbbf24', '#facc15', '#ef4444', '#fb923c', '#fde047']);

const loadImage = (src: ImageSourcePropType) => new Promise<HTMLImageElement>((ok, fail) => {
  const img = new Image();
  img.onload = () => ok(img);
  img.onerror = () => fail(new Error('image'));
  img.src = clipUri(src as Parameters<typeof clipUri>[0]) ?? '';
});

type Sheet = HTMLCanvasElement | HTMLImageElement;
/** heroes: vị tướng mặc từng bộ trang phục thời Trần (tải không được thì vẫn dùng hình gốc trong sprites) */
interface Art { bg: HTMLImageElement; sprites: Sheet; heroes: Sheet | null; extra: HTMLImageElement | null; stakes: HTMLImageElement | null; cast: HTMLImageElement | null }

/** Nhân vật trong cảnh đêm, cảnh chiều ngả theo màu trời của tranh */
function tint(img: HTMLImageElement, tone?: 'dem' | 'chieu'): Sheet {
  if (!tone) return img;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const g = c.getContext('2d');
  if (!g) return img;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = tone === 'dem' ? 'rgba(16, 26, 66, 0.3)' : 'rgba(130, 62, 18, 0.14)';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function createPainter(g: CanvasRenderingContext2D, art: Art, battle: Battle, chapterId: number, calm: boolean, look: () => number) {
  const { scene, state: s } = battle;
  const night = scene.tone === 'dem';
  const view = { x: 0, y: 0, z: 0, w: 1, h: 1, dpr: 1 };
  const glints = Array.from({ length: 90 }, () => ({ x: Math.random() * BATTLE_W, y: Math.random() * BATTLE_H, p: Math.random() * 6.28, l: 7 + Math.random() * 13 }))
    .filter((w) => battle.groundAt(w.x, w.y) === 2);
  const fallen: Record<string, number> = {};
  const gone: Record<number, number> = {};
  let t = 0;
  let reveal = 0;

  const path = (p: Shape) => {
    g.beginPath();
    g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath();
  };
  const oval = (x: number, y: number, rx: number, ry = rx * 0.4) => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); };
  const fillStroke = (fill: string, width = 2.4) => { g.fillStyle = fill; g.fill(); g.lineWidth = width; g.strokeStyle = INK; g.stroke(); };
  /** Hình chữ nhật bo góc (tự vẽ vì roundRect chưa có trên trình duyệt cũ) */
  const rrect = (x: number, y: number, w: number, h: number, r: number) => {
    const q = Math.max(0, Math.min(r, w / 2, h / 2));
    g.beginPath(); g.moveTo(x + q, y);
    g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q);
    g.closePath();
  };

  // không khí của tranh: cánh hoa bay trên cảnh ban ngày ở đất liền, đom đóm trên cảnh đêm; tắt khi máy bật giảm chuyển động
  const ambient: 'petal' | 'firefly' | null = calm ? null : night ? 'firefly' : scene.foeMove === 'water' ? null : 'petal';
  const motes = Array.from({ length: ambient === 'firefly' ? 18 : ambient ? 14 : 0 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6.28, v: 0.6 + Math.random() * 0.8, s: 0.7 + Math.random() * 0.6 }));
  const drawMotes = (dt: number) => {
    for (const m of motes) {
      if (ambient === 'petal') { m.x -= (0.018 + 0.012 * m.v) * dt; m.y += (0.03 + 0.02 * m.v) * dt; m.p += dt * 2.2 * m.v; }
      else { m.x += Math.sin(m.p) * 0.006 * dt; m.y -= 0.012 * m.v * dt; m.p += dt * 1.3 * m.v; }
      if (m.x < -0.05) m.x += 1.1;
      if (m.y > 1.05) m.y -= 1.1; else if (m.y < -0.05) m.y += 1.1;
      const x = m.x * view.w + (ambient === 'petal' ? Math.sin(m.p) * 14 : 0); const y = m.y * view.h;
      if (ambient === 'petal') {
        // cánh hoa đào: hồng nhạt, viền hồng đậm để nổi trên nền tranh sáng
        g.save(); g.translate(x, y); g.rotate(m.p); g.scale(1, 0.55 + Math.sin(m.p * 1.7) * 0.35);
        g.globalAlpha = 0.9; g.fillStyle = m.v > 1 ? '#f9b8cb' : '#fcd5e0';
        g.beginPath(); g.ellipse(0, 0, 7 * m.s, 4.2 * m.s, 0, 0, Math.PI * 2); g.fill();
        g.lineWidth = 1; g.strokeStyle = 'rgba(170, 62, 98, 0.6)'; g.stroke();
        g.restore();
      } else {
        const glow = blob('#ffe58a'); const r = (7 + Math.sin(m.p * 2) * 2) * m.s;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 + Math.sin(m.p * 2) * 0.35;
        if (glow) g.drawImage(glow, x - r, y - r, r * 2, r * 2);
        g.globalCompositeOperation = 'source-over';
      }
    }
    g.globalAlpha = 1;
  };
  // bốn góc màn hình tối nhẹ để mắt nhìn vào giữa trận
  let vig: CanvasGradient | null = null; let vigKey = '';
  const vignette = () => {
    const key = `${view.w}x${view.h}`;
    if (!vig || key !== vigKey) {
      vigKey = key;
      const r = Math.hypot(view.w, view.h) / 2;
      vig = g.createRadialGradient(view.w / 2, view.h / 2, r * 0.5, view.w / 2, view.h / 2, r);
      vig.addColorStop(0, 'rgba(24, 12, 4, 0)'); vig.addColorStop(1, night ? 'rgba(6, 8, 24, 0.5)' : 'rgba(34, 18, 6, 0.34)');
    }
    g.fillStyle = vig; g.fillRect(0, 0, view.w, view.h);
  };

  /** Vẽ một nhân vật, chân đặt tại (x, y); trả về chiều cao để đặt thanh máu phía trên */
  const sprite = (key: string, x: number, y: number, scale: number, dir: 1 | -1, o: { rot?: number; lift?: number; alpha?: number; flash?: number } = {}) => {
    const p = SPRITES[key];
    const [sx, sy, sw, sh] = p.at;
    const k = (p.size * scale) / (p.boat ? sw : sh);
    const w = sw * k; const h = sh * k; const foot = p.boat ? 0.84 : 0.98;
    g.save();
    g.translate(x, y - (o.lift ?? 0));
    if (dir !== p.face) g.scale(-1, 1);
    if (o.rot) g.rotate(dir === p.face ? o.rot : -o.rot);
    g.globalAlpha = o.alpha ?? 1;
    // vị tướng mặc bộ trang phục đang chọn: lấy ô tương ứng trên tấm tuong-trang-phuc (ô 225 × 250 giống ô 'hero')
    const cell = key === 'hero' && art.heroes ? look() : 0;
    const src = cell > 0 && art.heroes ? art.heroes : art.sprites;
    const fromX = cell > 0 ? cell * sw : sx; const fromY = cell > 0 ? 0 : sy;
    g.drawImage(src, fromX, fromY, sw, sh, -w / 2, -h * foot, w, h);
    if (o.flash) {
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(0.8, o.flash * 4);
      g.drawImage(src, fromX, fromY, sw, sh, -w / 2, -h * foot, w, h);
    }
    g.restore();
    return h * foot;
  };

  const flame = (x: number, y: number, h: number) => {
    const lean = Math.sin(t * 9 + x) * 0.12 * h; const high = 1 + Math.sin(t * 13 + y) * 0.1;
    for (const [k, color] of [[1, '#e5481d'], [0.68, '#fb9f1e'], [0.38, '#fff2ad']] as const) {
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x - h * 0.46 * k, y - h * 0.08 * k, x - h * 0.24 * k, y - h * 0.55 * k, x + lean * k, y - h * k * high);
      g.bezierCurveTo(x + h * 0.26 * k, y - h * 0.5 * k, x + h * 0.46 * k, y - h * 0.06 * k, x, y);
      g.fillStyle = color; g.fill();
      if (k === 1) { g.lineWidth = 1.6; g.strokeStyle = '#5c1c0c'; g.stroke(); }
    }
  };

  const wake = (x: number, y: number, r: number, moving: boolean, dir: 1 | -1) => {
    g.strokeStyle = night ? 'rgba(176, 208, 255, 0.5)' : 'rgba(255, 255, 255, 0.62)'; g.lineWidth = 2.2;
    for (let i = 0; i < 3; i += 1) {
      const p = (t * 0.55 + i / 3) % 1;
      g.globalAlpha = (1 - p) * 0.8;
      g.beginPath(); g.ellipse(x - (moving ? dir * p * r * 0.9 : 0), y + 3, r * (0.62 + p * 0.5), r * (0.13 + p * 0.1), 0, 0.15, Math.PI - 0.15); g.stroke();
    }
    g.globalAlpha = 1;
  };
  const shadow = (x: number, y: number, r: number) => { g.fillStyle = 'rgba(30, 18, 8, 0.28)'; oval(x, y, r, r * 0.27); g.fill(); };

  const drawFoe = (e: Foe) => {
    if (e.look === 'moored') return;
    const k = battle.sizeAt(e.y) * (e.boss && e.look !== 'boss' ? 1.16 : 1);
    const boat = Boolean(SPRITES[e.look].boat);
    const dead = e.hp <= 0; const p = dead ? 1 - Math.max(0, e.out) / 0.9 : 0;
    if (!dead) { if (boat) wake(e.x, e.y, SPRITES[e.look].size * 0.46 * k, e.stun <= 0 && e.stuck <= 0, e.dir); else shadow(e.x, e.y, 34 * k); }
    const rot = dead ? (boat ? p * 0.5 : p * 1.35)
      : boat ? (e.stuck > 0 ? 0.13 : Math.sin(t * 1.7 + e.id) * 0.024)
        : e.stun > 0 ? Math.sin(t * 22) * 0.05 : Math.sin(e.walk * 11) * 0.035;
    const lift = dead ? (boat ? -p * 34 * k : 0) : boat ? 0 : Math.abs(Math.sin(e.walk * 11)) * 5 * k;
    const high = sprite(e.look, e.x, e.y, k, e.dir, { rot, lift, alpha: dead ? 1 - p : 1, flash: e.flash });
    if (dead) return;
    if (e.burn > 0) { flame(e.x - 18 * k, e.y - high * 0.26, 34 * k); flame(e.x + 16 * k, e.y - high * 0.3, 44 * k); }
    if (e.hp < e.maxHp || e.boss) {
      // thanh máu bo tròn, viền mực; tướng giặc có viền vàng
      const w = e.boss ? 84 : 46; const bh = e.boss ? 8 : 6; const y = e.y - high - 14;
      rrect(e.x - w / 2 - 2, y - 2, w + 4, bh + 4, (bh + 4) / 2); g.fillStyle = 'rgba(30, 16, 6, 0.88)'; g.fill();
      if (e.boss) { g.lineWidth = 1.6; g.strokeStyle = '#e0b860'; g.stroke(); }
      rrect(e.x - w / 2, y, w, bh, bh / 2); g.fillStyle = '#efe0c0'; g.fill();
      const f = Math.max(0, e.hp / e.maxHp);
      if (f > 0) {
        rrect(e.x - w / 2, y, Math.max(bh, w * f), bh, bh / 2);
        const fill = g.createLinearGradient(0, y, 0, y + bh);
        fill.addColorStop(0, e.boss ? '#ff6b57' : '#f6a35c'); fill.addColorStop(1, e.boss ? '#b3121b' : '#c2410c');
        g.fillStyle = fill; g.fill();
      }
    }
  };

  /** Người, voi, ngựa, thuyền vẽ sẵn trong tranh (đã tách lớp riêng): đi thì nhún bước, thuyền dập dềnh, voi trúng tên thì chồm lên */
  const drawActor = (a: CastState) => {
    const img = art.cast;
    if (!img) return;
    const sp = a.spec; const [cx, cy, cw, ch] = sp.cell;
    // đi lại gần thì to ra, đi ra xa thì nhỏ lại, theo chiều sâu của tranh
    const k = battle.sizeAt(a.y) / battle.sizeAt(sp.home[1] + ch);
    const w = cw * k; const h = ch * k; const boat = sp.gait === 'thuyen';
    const pace = sp.gait === 'ngua' ? 11 : sp.gait === 'nguoi' ? 9 : sp.gait === 'voi' ? 4.2 : 3.4;
    const bob = a.moving && !calm ? Math.sin(a.walk * pace) : 0;
    let rot = 0; let lift = 0; let jx = 0;
    if (boat) { if (!calm) { rot = Math.sin(t * 1.3 + cx * 0.013) * 0.016; lift = Math.sin(t * 1.1 + cy * 0.02) * 1.2; } }
    else { rot = bob * (sp.gait === 'voi' ? 0.016 : 0.03); lift = Math.abs(bob) * (sp.gait === 'ngua' ? 4 : sp.gait === 'nguoi' ? 2.6 : 2) * k; }
    if (a.hop) lift += Math.sin(Math.min(1, a.t / 0.45) * Math.PI) * 16 * k;
    let lean = 0;
    if (a.rear > 0 && !calm) { lean = 0.1 + 0.05 * Math.sin(a.rear * 10); jx = Math.sin(t * 38) * 1.6; }
    g.save(); g.globalAlpha = a.alpha;
    // tranh nền đã xóa bóng vẽ sẵn, nên vẽ lại bóng mờ: dưới chân người / thú, bóng nước dưới thuyền
    if (boat) softShadow(a.x, a.y - 4 * k, w * 0.48, h * 0.13, '16, 48, 52', 0.26);
    else softShadow(a.x, a.y - 2, w * (sp.gait === 'nguoi' ? 0.4 : 0.44), Math.max(4, w * (sp.gait === 'nguoi' ? 0.11 : 0.08)), '40, 26, 10', 0.34);
    g.translate(a.x + jx, a.y - lift);
    if (a.dir !== sp.face) g.scale(-1, 1);
    if (rot) g.rotate(rot);
    if (lean) {
      // chồm lên: nhấc phía trước, xoay quanh chân sau
      const back = -sp.face * w * 0.28;
      g.translate(back, 0); g.rotate(-lean * sp.face); g.translate(-back, 0);
    }
    g.drawImage(img, cx, cy, cw, ch, -w / 2, -h, w, h);
    g.restore();
    if (a.shield > 0) {
      // ván thuyền giơ lên chắn về phía giặc bắn tới; tên bắn tới cắm vào ván
      const sp = battle.shieldAt(a); const up = Math.min(1, a.shield / 0.5);
      const px = -sp.uy; const py = sp.ux;
      for (const q of [-1, 0, 1]) plank(sp.x + px * q * 17 * sp.k, sp.y + py * q * 5 * sp.k, sp.k * 1.55, a.alpha * up, a.hit);
      for (const r of a.arrows) stuck(sp.x + r.dx, sp.y + r.dy, r.ang, sp.k);
    }
  };
  /** Mũi tên đã cắm vào ván: chỉ còn thân và lông đuôi chĩa ra */
  const stuck = (x: number, y: number, ang: number, k: number) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.beginPath(); g.moveTo(-19 * k, 0); g.lineTo(-2 * k, 0);
    g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = '#c9b8a0'; g.lineWidth = 1.6; g.stroke();
    path([-19 * k, 0, -24 * k, -4 * k, -21 * k, 0, -24 * k, 4 * k]); fillStroke('#efe6d4', 1);
    g.restore();
  };
  /** Bóng mềm hình bầu dục: đậm ở giữa, tan dần ra mép */
  const softShadow = (x: number, y: number, rx: number, ry: number, rgb: string, a: number) => {
    g.save(); g.translate(x, y); g.scale(1, ry / Math.max(1, rx));
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb}, ${a})`); gr.addColorStop(0.55, `rgba(${rgb}, ${a * 0.7})`); gr.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
    g.restore();
  };
  /** Mũi tên chỉ để nhìn của các nhân vật trong tranh */
  const drawDarts = () => {
    for (const d of s.darts) {
      g.save(); g.translate(d.x, d.y); g.rotate(Math.atan2(d.vy, d.vx));
      g.beginPath(); g.moveTo(-18, 0); g.lineTo(8, 0);
      g.strokeStyle = INK; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = '#c9b8a0'; g.lineWidth = 2; g.stroke();
      path([6, -4.5, 15, 0, 6, 4.5]); fillStroke('#d8dde2', 1.4);
      g.restore();
    }
  };

  // ván gỗ che tên (kỹ năng Ván che tên, Giơ khiên)
  let shieldFrom = -9; let lastShield = 0;
  /** Một tấm khiên ván (ba nẹp gỗ ghép, hai đai buộc), chân đặt tại (x, y); lóe sáng khi đỡ đòn */
  const plank = (x: number, y: number, k: number, alpha: number, hit: number) => {
    const w = 21 * k; const h = 44 * k; const l = x - w / 2; const u = y - h;
    g.save(); g.globalAlpha = alpha;
    rrect(l, u, w, h, 5 * k);
    const wood = g.createLinearGradient(l, 0, l + w, 0);
    wood.addColorStop(0, '#e0aa66'); wood.addColorStop(0.5, '#ad6d33'); wood.addColorStop(1, '#7a491b');
    g.fillStyle = wood; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    // khe ghép giữa các nẹp
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(58, 30, 8, 0.6)';
    for (const q of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(l + w * q, u + 3 * k); g.lineTo(l + w * q, y - 3 * k); g.stroke(); }
    // hai đai buộc ngang
    g.fillStyle = '#4a2c12';
    for (const q of [0.24, 0.7]) g.fillRect(l + 1, u + h * q, w - 2, 3.2 * k);
    // mép sáng bên trái
    g.lineWidth = 1.4; g.strokeStyle = 'rgba(255, 228, 170, 0.55)';
    g.beginPath(); g.moveTo(l + 2.5 * k, u + 6 * k); g.lineTo(l + 2.5 * k, y - 6 * k); g.stroke();
    if (hit > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * Math.min(0.75, hit * 4); rrect(l, u, w, h, 5 * k); g.fillStyle = '#fff3cf'; g.fill(); }
    g.restore();
  };
  /** Sáu tấm ván quay chậm quanh nhân vật: tấm phía sau vẽ trước nhân vật, tấm phía trước vẽ sau */
  const planks = (front: boolean, k: number, water: boolean) => {
    const h = s.hero; const pop = calm ? 1 : Math.min(1, (t - shieldFrom) / 0.25);
    const R = (water ? 96 : 60) * k * (0.55 + 0.45 * pop); const spin = calm ? 0.4 : t * 0.9;
    const list = Array.from({ length: 6 }, (_, i) => spin + (i * Math.PI) / 3)
      .map((a) => ({ x: h.x + Math.cos(a) * R, y: h.y + Math.sin(a) * R * 0.36, back: Math.sin(a) < 0 }))
      .filter((p) => p.back !== front).sort((a, b) => a.y - b.y);
    for (const p of list) plank(p.x, p.y, k * (0.75 + 0.25 * pop), Math.min(1, h.shield / 0.6), h.flash);
  };

  const drawHero = () => {
    const h = s.hero; const k = battle.sizeAt(h.y);
    const water = battle.groundAt(h.x, h.y) === 2; const swim = scene.art === 'quan-cang';
    const ring = (swim ? 46 : water ? 88 : 40) * k;
    if (h.shield > lastShield + 0.5) shieldFrom = t;
    lastShield = h.shield;
    if (!water) shadow(h.x, h.y, 36 * k);
    // vòng dưới chân: một lớp sáng mờ rộng và một nét mảnh rõ (xanh khi có ván che, đỏ cam khi đang hăng)
    const tone = h.shield > 0 ? '142, 203, 255' : h.buff > 0 ? '255, 160, 110' : '255, 213, 74';
    const ry = ring * (water ? 0.24 : 0.33); const cy = h.y + (water ? 4 : 0);
    oval(h.x, cy, ring, ry); g.lineWidth = 9; g.strokeStyle = `rgba(${tone}, 0.24)`; g.stroke();
    g.lineWidth = 3; g.strokeStyle = `rgba(${tone}, 0.95)`; g.stroke();
    if (h.buff > 0) {
      const p = calm ? 0.5 : (Math.sin(t * 6) + 1) / 2;
      oval(h.x, cy, ring * 1.2, ry * 1.2); g.lineWidth = 5; g.strokeStyle = `rgba(248, 113, 113, ${0.2 + p * 0.3})`; g.stroke();
    }
    if (h.shield > 0) {
      const R = (water ? 96 : 60) * k;
      g.save(); g.translate(h.x, h.y); g.scale(1, 0.36);
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.2);
      glow.addColorStop(0, 'rgba(147, 197, 253, 0.34)'); glow.addColorStop(1, 'rgba(147, 197, 253, 0)');
      g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R * 1.2, 0, Math.PI * 2); g.fill();
      g.restore();
      planks(false, k, water);
    }
    let high: number;
    if (swim) high = sprite('swim', h.x, h.y, 1.1, h.dir, { alpha: h.dive > 0 ? 0.34 : 1, rot: Math.sin(t * 2.6) * 0.03 });
    else if (water) { wake(h.x, h.y, 88 * k, h.moving, h.dir); high = sprite('boat', h.x, h.y, k, h.dir, { rot: Math.sin(t * 1.8) * 0.022, flash: h.flash }); }
    else {
      const gallop = h.moving ? Math.sin(h.walk * 12) : 0; const lunge = h.atk > 0.18 ? 8 : 0;
      high = sprite('hero', h.x + h.dir * lunge, h.y, k, h.dir, { rot: gallop * 0.035, lift: Math.abs(gallop) * 6 * k, flash: h.flash });
    }
    if (h.shield > 0) planks(true, k, water);
    // dấu tam giác vàng để em luôn thấy mình ở đâu
    const y = h.y - high - 16 + Math.sin(t * 4) * 3;
    path([h.x - 10, y - 9, h.x + 10, y - 9, h.x, y + 5]); fillStroke(GOLD);
    if (s.work) {
      const cy = h.y - high * 0.45;
      g.lineWidth = 9; g.strokeStyle = 'rgba(43, 26, 12, 0.75)'; g.beginPath(); g.arc(h.x, cy, 46, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 6; g.strokeStyle = GOLD; g.beginPath(); g.arc(h.x, cy, 46, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, s.work.t / s.work.need)); g.stroke();
    }
  };

  /** Hai nhịp ván cầu Phù Lỗ: còn nguyên cho tới khi em phá, phá xong thì rơi xuống sông */
  const drawSpans = () => {
    for (const { id, land: l } of PHU_LO_SPANS) {
      const broken = s.spans.find((k) => k.id === id)?.broken;
      if (broken && !fallen[id]) fallen[id] = t;
      const p = broken ? Math.min(1, (t - fallen[id]) / 0.9) : 0;
      if (p >= 1) continue;
      g.save(); g.globalAlpha = 1 - p * p; g.translate(0, p * p * 90);
      path([l[6], l[7], l[4], l[5], l[4], l[5] + 13, l[6], l[7] + 13]); fillStroke('#6e4420', 3);
      path(l); fillStroke('#d39c4c', 3);
      g.lineWidth = 1.8; g.strokeStyle = 'rgba(74, 42, 16, 0.8)';
      for (let i = 1; i < 10; i += 1) {
        const q = i / 10;
        g.beginPath(); g.moveTo(l[0] + (l[2] - l[0]) * q, l[1] + (l[3] - l[1]) * q); g.lineTo(l[6] + (l[4] - l[6]) * q, l[7] + (l[5] - l[7]) * q); g.stroke();
      }
      g.restore();
    }
  };

  /** Quân cảng đêm: bốn chiến thuyền neo chìm dần khi bị đục, đèn tuần quét trên mặt nước */
  const drawHarbour = (extra: HTMLImageElement) => {
    QUAN_CANG_SHIPS.forEach((ship, i) => {
      const alive = s.foes.some((f) => f.look === 'moored' && f.hp > 0 && f.x === ship.at[0] && f.y === ship.at[1]);
      if (!alive && !gone[i]) gone[i] = t;
      const p = alive ? 0 : Math.min(1, (t - gone[i]) / 1.6);
      if (p >= 1) return;
      const [x, y, w, h] = ship.box;
      g.globalAlpha = 1 - p;
      g.drawImage(extra, x - QUAN_CANG_PATCH[0], y - QUAN_CANG_PATCH[1], w, h, x, y, w, h);
      g.globalAlpha = 1;
    });
    for (const e of s.foes) {
      if (e.hp <= 0) continue;
      const r = e.route ? 230 : 200; const y = e.y - 24;
      const light = g.createRadialGradient(e.x, y, 8, e.x, y, r);
      light.addColorStop(0, 'rgba(255, 224, 130, 0.5)'); light.addColorStop(1, 'rgba(255, 214, 110, 0)');
      g.fillStyle = light; g.beginPath(); g.moveTo(e.x, y); g.arc(e.x, y, r, e.lamp - 0.36, e.lamp + 0.36); g.closePath(); g.fill();
    }
  };

  /** Bạch Đằng: cụm cọc đã cắm hiện ra khi nước cạn, mờ đi khi nước lên */
  const drawStakes = (img: HTMLImageElement) => {
    const seen = Math.max(0, 1 - s.tide * 1.2);
    BACH_DANG_STAKES.forEach((c, i) => {
      if (s.stakes[i]) {
        if (seen <= 0.02) return;
        g.save(); path(c.show); g.clip(); g.globalAlpha = seen; g.drawImage(img, BACH_DANG_PATCH[0], BACH_DANG_PATCH[1]); g.restore();
      } else if (s.tidePhase === 'stake') {
        const [x, y] = c.at; const up = Math.sin(t * 3 + i) * 3;
        g.setLineDash([9, 7]); g.lineDashOffset = -t * 16; g.lineWidth = 3; g.strokeStyle = GOLD; oval(x, y, 40, 15); g.stroke(); g.setLineDash([]);
        path([x - 6, y - 4, x - 6, y - 40 + up, x, y - 54 + up, x + 6, y - 40 + up, x + 6, y - 4]); fillStroke('#9b6330');
      }
    });
  };

  const drawShots = () => {
    for (const p of s.shots) {
      g.save(); g.translate(p.x, p.y);
      if (p.raft) {
        for (let i = -1; i <= 1; i += 1) { oval(0, i * 6, 24, 4.4); fillStroke('#8a5628', 2); }
        g.restore(); flame(p.x - 9, p.y, 34); flame(p.x + 9, p.y + 3, 42);
        continue;
      }
      g.rotate(Math.atan2(p.vy, p.vx));
      // vệt bay mờ sau mũi tên
      const trail = g.createLinearGradient(-46, 0, -16, 0);
      trail.addColorStop(0, 'rgba(255, 250, 230, 0)'); trail.addColorStop(1, p.mine ? 'rgba(255, 236, 170, 0.6)' : 'rgba(255, 255, 255, 0.42)');
      g.beginPath(); g.moveTo(-46, 0); g.lineTo(-16, 0); g.strokeStyle = trail; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.moveTo(-18, 0); g.lineTo(8, 0);
      g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.strokeStyle = p.mine ? '#f3d08a' : '#c9b8a0'; g.lineWidth = 2.2; g.stroke();
      path([6, -5, 16, 0, 6, 5]); fillStroke(p.mine ? p.color : '#d8dde2', 1.6);
      g.restore();
      if (p.fire) flame(p.x, p.y + 4, 20);
    }
  };

  const drawArcs = () => {
    for (const a of s.arcs) {
      const p = 1 - a.life / a.max;
      g.save(); g.translate(a.x, a.y);
      if (a.wide && a.max > 0.3) {
        // sóng kỹ năng: quầng sáng loang trên mặt đất, viền màu kỹ năng có lõi trắng
        const rx = a.r * (0.3 + p * 0.7);
        g.save(); g.scale(1, 0.5);
        const wave = g.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx * 1.08);
        wave.addColorStop(0, rgba(a.color, 0)); wave.addColorStop(0.82, rgba(a.color, 0.42 * (1 - p))); wave.addColorStop(1, rgba(a.color, 0));
        g.globalCompositeOperation = 'lighter'; g.fillStyle = wave; g.beginPath(); g.arc(0, 0, rx * 1.08, 0, Math.PI * 2); g.fill();
        g.restore();
        g.globalAlpha = (1 - p) * 0.95; g.lineWidth = 9 * (1 - p) + 2; g.strokeStyle = a.color; oval(0, 0, rx, rx * 0.5); g.stroke();
        g.globalCompositeOperation = 'lighter'; g.lineWidth = 2.4; g.strokeStyle = 'rgba(255, 252, 235, 0.9)'; g.stroke();
      } else {
        // nhát chém: vầng trăng khuyết sáng dần về phía mũi, quầng mờ, viền trắng và vài tia lửa ở mũi
        const half = a.wide ? 1.25 : 0.9; const from = -half + p * 0.5;
        g.rotate(a.angle);
        const crescent = (r: number) => { g.beginPath(); g.arc(0, 0, r, from, half); g.arc(-r * 0.26, 0, r * 0.94, half * 0.9, from * 0.9, true); g.closePath(); };
        const fade = 1 - p;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = fade * 0.3;
        crescent(a.r * 1.08); g.fillStyle = rgba(a.color, 0.6); g.fill();
        // viền mực mờ như nét tranh để nhát chém nổi trên nền sáng, rồi thân nhát chém đậm dần về phía mũi
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, fade * 1.25);
        crescent(a.r);
        g.lineWidth = 4; g.strokeStyle = 'rgba(43, 26, 12, 0.5)'; g.stroke();
        const sweep = g.createLinearGradient(Math.cos(from) * a.r, Math.sin(from) * a.r, Math.cos(half) * a.r, Math.sin(half) * a.r);
        sweep.addColorStop(0, rgba(a.color, 0.15)); sweep.addColorStop(0.45, a.color); sweep.addColorStop(1, '#fffbea');
        g.fillStyle = sweep; g.fill();
        g.lineWidth = 2.6; g.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        g.beginPath(); g.arc(0, 0, a.r, Math.max(from, half - 0.7), half); g.stroke();
        if (p < 0.6) {
          const tx = Math.cos(half) * a.r; const ty = Math.sin(half) * a.r;
          for (let i = 0; i < 3; i += 1) {
            const d = half + 0.5 + i * 0.55; const l = (10 + i * 4) * fade;
            g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + Math.cos(d) * l, ty + Math.sin(d) * l);
            g.lineWidth = 3.6; g.strokeStyle = 'rgba(43, 26, 12, 0.35)'; g.stroke();
            g.lineWidth = 2; g.strokeStyle = 'rgba(255, 240, 180, 0.98)'; g.stroke();
          }
        }
      }
      g.restore();
    }
  };

  /** Chỗ cần tới: quầng vàng trên mặt đất, vòng ngoài thở nhẹ, vòng nét đứt quay chậm */
  const taskMark = (x: number, y: number) => {
    const r = 34 + (calm ? 0 : Math.sin(t * 3) * 3);
    g.save(); g.translate(x, y); g.scale(1, 0.4);
    const halo = g.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.3);
    halo.addColorStop(0, 'rgba(255, 222, 120, 0.42)'); halo.addColorStop(1, 'rgba(255, 222, 120, 0)');
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, r * 1.3, 0, Math.PI * 2); g.fill();
    g.restore();
    oval(x, y, r); g.lineWidth = 3; g.strokeStyle = GOLD; g.stroke();
    g.setLineDash([6, 8]); g.lineDashOffset = calm ? 0 : -t * 14;
    oval(x, y, r * 0.7); g.lineWidth = 2; g.strokeStyle = 'rgba(255, 248, 220, 0.9)'; g.stroke();
    g.setLineDash([]);
  };

  // ---------------------------------------------------------------- vẽ theo màn hình: chữ luôn rõ, không phóng theo tranh
  const sx = (x: number) => (x - view.x) * view.z;
  const sy = (y: number) => (y - view.y) * view.z;
  const words = (text: string, x: number, y: number, size: number, color: string) => {
    g.font = `800 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = size * 0.3; g.strokeStyle = 'rgba(30, 16, 6, 0.85)'; g.strokeText(text, x, y);
    g.fillStyle = color; g.fillText(text, x, y);
  };
  /** Bảng chữ nhỏ có mũi nhọn chỉ xuống chỗ cần tới */
  const pin = (text: string, wx: number, wy: number, hot: boolean) => {
    const size = view.w < 640 ? 12.5 : 14;
    g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(text).width + (hot ? 34 : 22); const h = size + 14; const px = sx(wx);
    const y = sy(wy) - 24 + (hot && !calm ? Math.sin(t * 4) * 4 : 0);
    if (px < -w / 2 || px > view.w + w / 2 || y < 0 || y > view.h + 40) return;
    const x = Math.max(w / 2 + 6, Math.min(view.w - w / 2 - 6, px));
    const r = h / 2; const l = x - w / 2; const u = y - h;
    g.beginPath();
    g.moveTo(l + r, u); g.arcTo(l + w, u, l + w, u + h, r); g.arcTo(l + w, u + h, l, u + h, r);
    g.lineTo(x + 7, u + h); g.lineTo(x, u + h + 10); g.lineTo(x - 7, u + h);
    g.arcTo(l, u + h, l, u, r); g.arcTo(l, u, l + w, u, r); g.closePath();
    // nhãn giấy có bóng đổ; chỗ gần nhất có viền vàng và chấm son
    g.save(); g.shadowColor = 'rgba(20, 10, 4, 0.42)'; g.shadowBlur = 8; g.shadowOffsetY = 2; g.fillStyle = hot ? '#fff6dc' : '#f2e7cf'; g.fill(); g.restore();
    g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    if (hot) {
      g.beginPath(); g.moveTo(l + r + 2, u + 3); g.arcTo(l + w - 3, u + 3, l + w - 3, u + h - 3, r - 3); g.arcTo(l + w - 3, u + h - 3, l + 3, u + h - 3, r - 3);
      g.arcTo(l + 3, u + h - 3, l + 3, u + 3, r - 3); g.arcTo(l + 3, u + 3, l + w - 3, u + 3, r - 3); g.closePath();
      g.lineWidth = 1.6; g.strokeStyle = '#d4a23a'; g.stroke();
      g.fillStyle = '#c0261b'; g.beginPath(); g.arc(l + 13, u + h / 2, 3.4, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = hot ? '#9b1c13' : '#4b3621'; g.fillText(text, x + (hot ? 6 : 0), y - h / 2 + 0.5);
  };
  /** Mũi tên ở mép màn hình chỉ về chỗ cần tới hoặc quân địch ở ngoài tầm nhìn */
  const pointer = (wx: number, wy: number, color: string) => {
    const x = sx(wx); const y = sy(wy);
    if (x > 10 && x < view.w - 10 && y > 60 && y < view.h - 10) return;
    g.save();
    g.translate(Math.max(30, Math.min(view.w - 30, x)), Math.max(92, Math.min(view.h - 30, y)));
    g.rotate(Math.atan2(y - view.h / 2, x - view.w / 2));
    path([16, 0, -10, -13, -4, 0, -10, 13]); fillStroke(color);
    g.restore();
  };
  const nearest = <T,>(list: T[], at: (v: T) => readonly [number, number]): T | undefined => {
    let best: T | undefined; let bd = Infinity;
    for (const v of list) { const p = at(v); const d = Math.hypot(p[0] - s.hero.x, p[1] - s.hero.y); if (d < bd) { bd = d; best = v; } }
    return best;
  };

  const drawGuide = () => {
    const todo = s.tasks.filter((k) => !k.done);
    const next = nearest(todo, (k) => [k.x, k.y]);
    for (const k of todo) if (k !== next) pin(k.verb, k.x, k.y - 8, false);
    if (next) { pin(next.verb, next.x, next.y - 8, true); pointer(next.x, next.y, GOLD); }
    if (chapterId === 12 && s.tidePhase === 'stake') {
      for (const c of BACH_DANG_CREEKS) pin('Bè lửa của ta', c.at[0], c.at[1], false);
      const c = nearest(BACH_DANG_STAKES.filter((_, i) => !s.stakes[i]), (k) => k.at);
      if (c) { pin('Cắm cọc', c.at[0], c.at[1] - 52, true); pointer(c.at[0], c.at[1], GOLD); }
    }
    const foes = s.foes.filter((e) => e.hp > 0 && !e.route);
    const boss = foes.find((e) => e.boss);
    if (boss) words(boss.name, sx(boss.x), sy(boss.y - 160 * battle.sizeAt(boss.y)) - 12, view.w < 640 ? 12 : 14, '#ffd9c9');
    if (!foes.some((e) => sx(e.x) > 0 && sx(e.x) < view.w && sy(e.y) > 0 && sy(e.y) < view.h)) {
      const e = nearest(foes, (k) => [k.x, k.y]);
      if (e) pointer(e.x, e.y, '#ef4f3a');
    }
  };

  const camera = (dt: number) => {
    const cover = Math.max(view.w / BATTLE_W, view.h / BATTLE_H);
    const wide = Boolean(s.result?.won) && (chapterId === 12 || chapterId === 11);
    const want = wide ? cover : Math.max(cover * 1.06, Math.min(1.35, view.h / 620, view.w / 540));
    const snap = view.z === 0;
    view.z = snap ? want : view.z + (want - view.z) * Math.min(1, dt * 2.2);
    // đang kể chuyện: máy quay nhìn vào chỗ câu thoại nói tới, đặt cao hơn giữa màn hình vì khung lời thoại che phía dưới
    const look = s.look ? { x: s.look[0], y: s.look[1] } : null;
    const f = look ?? (s.result ? s.foes.find((e) => e.route && e.hp > 0 && e.leg > 0) : undefined) ?? s.hero;
    const vw = view.w / view.z; const vh = view.h / view.z; const soft = snap ? 1 : Math.min(1, dt * (look ? 1.8 : 4.5));
    view.x = Math.max(0, Math.min(BATTLE_W - vw, view.x + (f.x - vw / 2 - view.x) * soft));
    view.y = Math.max(0, Math.min(BATTLE_H - vh, view.y + ((look ? f.y - vh * 0.4 : f.y - 40 - vh / 2) - view.y) * soft));
  };

  const draw = (dt: number) => {
    t += dt;
    camera(dt);
    const z = view.z * view.dpr;
    const jx = (Math.random() - 0.5) * s.shake; const jy = (Math.random() - 0.5) * s.shake;
    g.setTransform(z, 0, 0, z, (jx - view.x) * z, (jy - view.y) * z);
    g.drawImage(art.bg, 0, 0, BATTLE_W, BATTLE_H);

    g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = night ? '#a9c6ff' : '#ffffff';
    for (const w of glints) {
      const a = Math.sin(t * 0.9 + w.p);
      if (a <= 0) continue;
      const x = w.x + Math.sin(t * 0.35 + w.p) * 8;
      g.globalAlpha = a * 0.42; g.beginPath(); g.moveTo(x - w.l, w.y); g.quadraticCurveTo(x, w.y - 5, x + w.l, w.y); g.stroke();
    }
    g.globalAlpha = 1;

    if (chapterId === 2) drawSpans();
    if (art.stakes) drawStakes(art.stakes); else if (art.extra) drawHarbour(art.extra);

    g.lineWidth = 3; g.strokeStyle = GOLD;
    if (s.goal && s.goal.foe === undefined) { const p = (t * 1.4) % 1; g.globalAlpha = 1 - p; oval(s.goal.x, s.goal.y, 12 + p * 18); g.stroke(); g.globalAlpha = 1; }
    for (const k of s.tasks) if (!k.done) taskMark(k.x, k.y);

    // thắng trận Bình Lệ Nguyên: nhân vật của em đã theo vua xuống thuyền nên không vẽ trên bờ nữa
    const list: { y: number; go: () => void }[] = s.heroAway ? [] : [{ y: s.hero.y, go: drawHero }];
    for (const a of s.cast) if (a.alpha > 0.01) list.push({ y: a.z, go: () => drawActor(a) });
    for (const e of s.foes) list.push({ y: e.y, go: () => drawFoe(e) });
    for (const k of s.tasks) if (k.done) list.push({ y: k.y, go: () => { sprite('flag', k.x, k.y, battle.sizeAt(k.y), 1); } });
    for (const k of scene.cover ?? []) list.push({ y: k.base, go: () => { g.save(); path(k.shape); g.clip(); g.drawImage(art.bg, 0, 0, BATTLE_W, BATTLE_H); g.restore(); } });
    for (const a of s.heroAway ? [] : s.allies) {
      list.push({ y: a.y, go: () => {
        const k = battle.sizeAt(a.y); const gallop = Math.sin(a.walk * 12);
        if (battle.groundAt(a.x, a.y) === 2) { wake(a.x, a.y, 76 * k, true, a.dir); sprite('boat', a.x, a.y, k * 0.86, a.dir, { rot: Math.sin(t * 1.7 + a.x) * 0.022 }); return; }
        shadow(a.x, a.y, 30 * k); sprite(a.look, a.x, a.y, k, a.dir, { rot: gallop * 0.035, lift: Math.abs(gallop) * 5 * k });
      } });
    }
    list.sort((a, b) => a.y - b.y);
    for (const i of list) i.go();

    drawArcs(); drawShots(); drawDarts();
    // khói bụi, bọt nước là đốm mềm; tia lửa, ánh vàng cộng sáng
    for (const p of s.puffs) {
      const a = Math.max(0, p.life / p.max); const warm = WARM.has(p.color); const soft = blob(p.color);
      const r = p.size * (1.5 - a * 0.5) * (warm ? 2.4 : 3.1);
      g.globalCompositeOperation = warm ? 'lighter' : 'source-over'; g.globalAlpha = a * (warm ? 0.95 : 0.8);
      if (soft) g.drawImage(soft, p.x - r, p.y - r, r * 2, r * 2);
      else { g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, r / 2.5, 0, Math.PI * 2); g.fill(); }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;

    // thắng trận Bạch Đằng: hiện cả bức tranh chiến thắng
    if (chapterId === 12 && s.result?.won && art.extra) { reveal = Math.min(1, reveal + dt * 0.8); g.globalAlpha = reveal; g.drawImage(art.extra, 0, 0, BATTLE_W, BATTLE_H); g.globalAlpha = 1; }

    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    if (ambient) drawMotes(dt);
    vignette();
    if (!s.result) drawGuide();
    // nhãn tên trên đầu nhân vật trong tranh (Lê Tần, Thuyền vua) để thấy rõ ai đang làm gì
    for (const a of s.cast) {
      if (a.labelT <= 0 || a.alpha < 0.3) continue;
      const k = battle.sizeAt(a.y) / battle.sizeAt(a.spec.home[1] + a.spec.cell[3]);
      pin(a.label, a.x, a.y - a.spec.cell[3] * k - 6, a.spec.gait !== 'thuyen');
    }
    // chữ nổi (số máu, tên kỹ năng): bật to một chút lúc mới hiện
    if (reveal < 0.5) {
      for (const n of s.notes) {
        const pop = calm ? 1 : 1 + Math.max(0, 0.16 - (n.max - n.life)) * 2.4;
        g.globalAlpha = Math.min(1, (n.life / n.max) * 2); words(n.text, sx(n.x), sy(n.y), (n.big ? 19 : 15) * pop, n.color);
      }
    }
    g.globalAlpha = 1;
    if (s.hero.flash > 0) {
      const r = Math.max(view.w, view.h) * 0.72; const v = g.createRadialGradient(view.w / 2, view.h / 2, r * 0.55, view.w / 2, view.h / 2, r);
      v.addColorStop(0, 'rgba(190, 20, 12, 0)'); v.addColorStop(1, `rgba(190, 20, 12, ${Math.min(0.5, s.hero.flash * 2.2)})`);
      g.fillStyle = v; g.fillRect(0, 0, view.w, view.h);
    }
  };

  return { view, draw, toWorld: (x: number, y: number) => ({ x: x / view.z + view.x, y: y / view.z + view.y }) };
}

const KEYS: Record<string, [number, number]> = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };

const iconOf = (label: string) => (/^Tới/.test(label) ? Footprints : /cọc/.test(label) ? Anchor : /lửa/.test(label) ? Flame : /^(Lặn|Đục|Nhử)/.test(label) ? Waves : Hammer);

// nút tròn kiểu huy hiệu đồng: viền mực, bóng đổ; nút sẵn sàng có quầng vàng
const MEDAL_SHADOW = '0 0 0 3px rgba(43, 26, 12, 0.85), 0 6px 16px rgba(0, 0, 0, 0.45)';
const MEDAL_GOLD = { backgroundImage: 'radial-gradient(circle at 35% 30%, #ffd27a 0%, #e48c18 48%, #9a4a08 100%)', boxShadow: `${MEDAL_SHADOW}, 0 0 22px rgba(255, 190, 70, 0.6)` };
const MEDAL_RED = { backgroundImage: 'radial-gradient(circle at 35% 30%, #e8604f 0%, #a82018 55%, #6d0f0a 100%)', boxShadow: MEDAL_SHADOW };

export const TopDownCanvas: React.FC<BattleCanvasProps> = ({ chapter, tacticBuff, paused, weaponCode, outfitCode, cue, onCastBusy, onFinish, onHudTick }) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const battleRef = useRef<Battle | null>(null);
  const live = useRef({ paused, weaponCode, outfitCode, cue, onCastBusy, onFinish, onHudTick });
  live.current = { paused, weaponCode, outfitCode, cue, onCastBusy, onFinish, onHudTick };
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading');
  const [tries, setTries] = useState(0);
  const [ui, setUi] = useState<ReturnType<Battle['hud']> | null>(null);
  // chọn kế xong trận được tạo lại (máu, sức đánh theo kế): người, voi, ngựa trong tranh giữ nguyên chỗ và việc đang làm
  const carry = useRef<Pick<Battle['state'], 'cast' | 'cues' | 'look' | 'darts'> | null>(null);

  useEffect(() => { battleRef.current?.setWeapon(weaponCode); }, [weaponCode]);
  // câu thoại / bước đang hiện: nhân vật trong tranh diễn đúng đoạn đó
  useEffect(() => { if (cue) battleRef.current?.cue(cue); }, [cue]);

  useEffect(() => {
    const host = hostRef.current; const canvas = canvasRef.current; const g = canvas?.getContext('2d');
    if (!host || !canvas || !g) return undefined;
    let off = false; let frame = 0; let stop = () => undefined as void;
    setLoad('loading');

    const start = (art: Art, calm: boolean) => {
      const battle = createBattle(chapter, { buff: tacticBuff, weapon: live.current.weaponCode, calm, onFinish: (r) => live.current.onFinish(r) });
      if (carry.current) Object.assign(battle.state, carry.current);
      const painter = createPainter(g, art, battle, chapter.id, calm, () => heroCell(live.current.outfitCode));
      battleRef.current = battle;
      if (live.current.cue) battle.cue(live.current.cue);
      const resize = () => {
        const w = Math.max(1, host.clientWidth); const h = Math.max(1, host.clientHeight);
        // giữ khoảng 2,6 triệu điểm ảnh để máy yếu vẫn mượt
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2600000 / (w * h))));
        Object.assign(painter.view, { w, h, dpr, z: 0 });
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      };
      resize();

      const keys = new Set<string>();
      const onKeyDown = (ev: KeyboardEvent) => {
        const key = ev.key.toLowerCase();
        if (live.current.paused || /^(input|textarea|select)$/i.test((ev.target as HTMLElement | null)?.tagName ?? '')) return;
        if (KEYS[key]) keys.add(key); else if (key === ' ') { if (!ev.repeat) battle.act(); } else if (key === 'j' || key === 'enter') battle.strike(); else return;
        ev.preventDefault();
      };
      const onKeyUp = (ev: KeyboardEvent) => { keys.delete(ev.key.toLowerCase()); };
      const at = (ev: PointerEvent) => { const r = canvas.getBoundingClientRect(); return painter.toWorld(ev.clientX - r.left, ev.clientY - r.top); };
      let held: PointerEvent | null = null; let heldFor = 0;
      const onDown = (ev: PointerEvent) => { if (live.current.paused) return; ev.preventDefault(); const p = at(ev); battle.tap(p.x, p.y); held = ev; heldFor = 0; };
      const onMove = (ev: PointerEvent) => { if (held?.pointerId === ev.pointerId) held = ev; };
      const onUp = () => { held = null; };
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
      ro?.observe(host);
      canvas.addEventListener('pointerdown', onDown);
      const events: [string, (ev: never) => void][] = [['resize', resize], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['keydown', onKeyDown], ['keyup', onKeyUp]];
      for (const [name, fn] of events) window.addEventListener(name, fn as EventListener);
      stop = () => { ro?.disconnect(); canvas.removeEventListener('pointerdown', onDown); for (const [name, fn] of events) window.removeEventListener(name, fn as EventListener); };

      let last = performance.now(); let tick = 0; let seen = ''; let wasBusy = false;
      const loop = (now: number) => {
        if (off) return;
        frame = requestAnimationFrame(loop);
        const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000)); last = now;
        if (live.current.paused) {
          keys.clear(); held = null;
          // đang nghe kể chuyện hoặc chọn kế: trận dừng nhưng người, voi, ngựa trong tranh vẫn diễn theo lời thoại
          if (/^(intro|tactic|outro)/.test(live.current.cue ?? '')) battle.animate(dt);
        } else {
          const stick = { x: 0, y: 0 };
          for (const k of keys) { stick.x += KEYS[k][0]; stick.y += KEYS[k][1]; }
          // giữ ngón tay hoặc chuột: đi theo chỗ đang chỉ
          if (held) { heldFor += dt; if (heldFor > 0.3 && battle.state.goal?.task === undefined && battle.state.goal?.foe === undefined) { heldFor = 0.16; const p = at(held); battle.tap(p.x, p.y); } }
          battle.step(dt, stick);
        }
        painter.draw(dt);
        tick -= dt;
        if (tick > 0) return;
        tick = 0.1;
        // nhân vật trong tranh còn đang diễn việc mà câu thoại phải chờ (lui quân, voi bỏ chạy…): nút Tiếp đợi
        const busy = battle.busy();
        if (busy !== wasBusy) { wasBusy = busy; live.current.onCastBusy?.(busy); }
        // thời gian hồi chiêu cập nhật 4 lần mỗi giây để vòng quanh nút chạy đều
        const h = battle.hud(); const key = [h.hp, h.count, h.target, h.label, h.ready, Math.ceil(h.cooldown * 4), h.tip, h.canStrike].join('|');
        if (key !== seen) { seen = key; setUi(h); live.current.onHudTick?.({ hp: h.hp, maxHp: h.maxHp, count: h.count, target: h.target }); }
      };
      setLoad('ready');
      frame = requestAnimationFrame(loop);
    };

    const scene = BATTLE_SCENES[chapter.id] ?? BATTLE_SCENES[1];
    const extra = BATTLE_EXTRA[scene.art];
    const people = BATTLE_CAST_ART[scene.art];
    Promise.all([
      loadImage(BATTLE_ART[scene.art]), loadImage(BATTLE_SPRITES), extra ? loadImage(extra) : null, chapter.id === 12 ? loadImage(BATTLE_STAKES) : null,
      people ? loadImage(people) : null, AccessibilityInfo.isReduceMotionEnabled().catch(() => false), loadImage(BATTLE_HERO_LOOKS).catch(() => null),
    ]).then(([bg, sprites, more, stakes, cast, calm, heroes]) => {
      if (!off) start({ bg, sprites: tint(sprites, scene.tone), heroes: heroes ? tint(heroes, scene.tone) : null, extra: more, stakes, cast }, Boolean(calm));
    })
      .catch(() => { if (!off) setLoad('error'); });
    return () => {
      off = true; cancelAnimationFrame(frame); stop();
      const st = battleRef.current?.state;
      if (st) carry.current = { cast: st.cast, cues: st.cues, look: st.look, darts: st.darts };
      battleRef.current = null;
    };
  }, [chapter, tacticBuff, tries]);

  const { width } = useWindowDimensions();
  const Icon = !ui || ui.label === chapter.skill.name ? Sparkles : iconOf(ui.label);
  const on = load === 'ready' && !paused;
  // màn hình rộng đã có việc phải làm ở thanh trên cùng
  const tip = ui && (width < 780 || ui.tip !== BATTLE_SCENES[chapter.id]?.goal) ? ui.tip : '';

  return (
    <View style={{ flex: 1, position: 'relative', backgroundColor: '#1d2a1c', overflow: 'hidden' }} testID="topdown-canvas-wrap">
      <div ref={hostRef} style={{ position: 'absolute', inset: 0, touchAction: 'none', userSelect: 'none' }}>
        <canvas ref={canvasRef} style={{ display: 'block', cursor: 'pointer', touchAction: 'none' }} aria-label={`Trận đánh ${chapter.shortTitle}`} />
      </div>

      {load !== 'ready' ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          {load === 'loading' ? <ActivityIndicator color={GOLD} size="large" /> : (
            <>
              <Txt f="bold" size={15} color="#fff6df" center>Chưa tải được trận đánh</Txt>
              <Btn title="Thử lại" onPress={() => setTries((n) => n + 1)} />
            </>
          )}
        </View>
      ) : null}

      {on && ui && tip ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 68, left: 12, right: 12, alignItems: 'center' }}>
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 560, borderRadius: 16, borderWidth: 2, paddingHorizontal: 14, paddingVertical: 8,
            backgroundColor: ui.bad ? 'rgba(146, 22, 16, 0.95)' : 'rgba(36, 22, 10, 0.9)', borderColor: ui.bad ? '#ffb4a8' : '#e0b860',
            ...({ boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)' } as object),
          }}>
            {ui.bad ? <TriangleAlert size={17} color="#ffd9d2" /> : <Lightbulb size={17} color="#ffe08a" />}
            <Txt f="bold" size={14} color="#fff6df" style={{ flexShrink: 1 }}>{tip}</Txt>
          </View>
        </View>
      ) : null}

      {on && ui ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', right: 14, bottom: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
          {ui.canStrike ? (
            <Pressable onPress={() => battleRef.current?.strike()} accessibilityRole="button" accessibilityLabel={KEY_HINT ? 'Đánh (phím J)' : 'Đánh'} testID="topdown-attack-btn"
              style={({ pressed }) => ({
                width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#ffe9b0',
                transform: [{ scale: pressed ? 0.93 : 1 }], ...(MEDAL_RED as object),
              })}>
              <Swords size={27} color="#ffffff" />
            </Pressable>
          ) : null}
          <View pointerEvents="box-none" style={{ alignItems: 'center', gap: 6 }}>
            <View pointerEvents="none" style={{ backgroundColor: '#fbf3df', borderRadius: 9, borderWidth: 2, borderColor: '#b48a3e', paddingHorizontal: 11, paddingVertical: 3 }}>
              <Txt f="heavy" size={12.5} color="#3b2410" numberOfLines={1}>{ui.label}</Txt>
            </View>
            <Pressable onPress={() => battleRef.current?.act()} disabled={!ui.ready} accessibilityRole="button" accessibilityLabel={`${ui.label}${KEY_HINT ? ' (phím Space)' : ''}`} testID="topdown-skill-btn"
              style={({ pressed }) => {
                // đang hồi chiêu: vòng vàng chạy quanh nút cho tới khi dùng lại được
                const sweep = Math.round((1 - Math.min(1, ui.cooldown / Math.max(0.1, ui.cooldownMax))) * 360);
                return {
                  width: 86, height: 86, borderRadius: 43, alignItems: 'center', justifyContent: 'center', borderWidth: 4,
                  borderColor: ui.ready ? '#ffe9b0' : '#a3927a', transform: [{ scale: pressed ? 0.94 : 1 }],
                  ...((ui.ready ? MEDAL_GOLD : { backgroundImage: `conic-gradient(rgba(255, 206, 84, 0.95) 0deg ${sweep}deg, rgba(48, 36, 24, 0.94) ${sweep}deg 360deg)`, boxShadow: MEDAL_SHADOW }) as object),
                };
              }}>
              {ui.ready ? <Icon size={36} color="#ffffff" /> : (
                <View style={{ width: 62, height: 62, borderRadius: 31, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(40, 28, 18, 0.96)' }}>
                  <Txt f="heavy" size={24} color="#ffe9b0">{Math.ceil(ui.cooldown)}</Txt>
                </View>
              )}
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
};
