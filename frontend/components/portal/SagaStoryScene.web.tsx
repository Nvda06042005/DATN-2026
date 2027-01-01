/**
 * Cảnh "tranh sống" của video Rồng Con kể chuyện, bản web vẽ trên canvas (01/01/2027, người dùng: "Video kể chuyện nhiều chỗ nó giống slide pptx
 * trình chiếu quá giờ tôi muốn nó thật hơn đi và có thể chuyển động luôn cho nó thật").
 *
 * Nền là bức tranh trận của chặng (bước Vào trận đánh); người, ngựa, voi, thuyền vẽ sẵn trong tranh đã tách lớp nên thở, nhún bước, dập dềnh,
 * trang nói về hành quân thì toán quân tiến lên (lib/story-scene.ts). Máy quay đổi góc theo từng câu phụ đề và lướt êm giữa các góc; mặt nước
 * lấp lánh, sương trôi chậm hơn tranh (thấy chiều sâu), chim bay qua, trang nói về trận có khói và tàn lửa; viền tối và hạt phim như thước phim.
 * Sang trang mới thì cảnh cũ hòa tan vào cảnh mới. Nền sau nhân vật đứng (trang chân dung) là tranh mờ như máy quay lấy nét vào người.
 * Thời gian theo đồng hồ của video: tạm dừng thì cảnh đứng yên và không vẽ lại (đỡ tốn máy), tua thì cảnh nhảy theo.
 * Giảm chuyển động: không trôi, không hạt, nhân vật đứng yên – chỉ đổi góc theo câu.
 * Người dùng (01/01/2027): "Video kể chuyện của rồng con á thoại sao thì hành động cũng vậy, không có thì bạn tự tạo mới cho nó khớp với thoại" –
 * mỗi câu phụ đề thành hành động (lib/story-scene.ts planActs / storyFrame): giặc kéo tới theo đường giặc vào của tranh, giao chiến, tháo chạy,
 * thuyền chìm, mắc cọc; quân ta tiến, lui, reo mừng; dân đi lánh khi giặc tới. Tranh thiếu người thì vẽ thêm bằng hình quân của bước Vào trận
 * đánh (nhan-vat.webp) và người dân cắt từ tranh Phù Lỗ. Máy quay nhìn vào chỗ đang có hành động.
 * Tấm vẽ phụ giữ trong bộ nhớ thường (`willReadFrequently`) như khung trận: card đồ họa mất ngữ cảnh thì tấm trên card bị xóa trắng.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { BATTLE_ART, BATTLE_CAST_ART, BATTLE_SPRITES, BATTLE_STAKES, SPRITES } from '@/components/portal/BattleMedia';
import type { CastActor } from '@/lib/battle-cast';
import { BACH_DANG_PATCH, BACH_DANG_STAKES, BATTLE_H, BATTLE_SCENES, BATTLE_W, type Shape } from '@/lib/battle-scenes';
import {
  boatRiders, camAt, depthScale, fitCam, planActs, planShots, poseAt, sceneActors, smokeSpots, storyFrame, storyStage, viewSize, VILLAGER_IDS, waterGlints,
  type ActPlan, type Cam, type Glint, type Pose, type Puppet, type Shot, type StoryFrame, type StorySceneProps, type Villager,
} from '@/lib/story-scene';
import type { Spot } from '@/lib/battle-scenes';
import { clipUri } from '@/lib/story-voice';

const KEEP: CanvasRenderingContext2DSettings = { willReadFrequently: true };
/** Thời gian hòa tan cảnh cũ sang cảnh mới (ms, đồng hồ thật: tua lúc đang dừng vẫn hòa tan hết) */
const FADE_MS = 700;

const IMAGES = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: ImageSourcePropType): Promise<HTMLImageElement> {
  const uri = clipUri(src as Parameters<typeof clipUri>[0]) ?? '';
  const old = IMAGES.get(uri);
  if (old) return old;
  const p = new Promise<HTMLImageElement>((ok, fail) => {
    const img = new window.Image();
    img.decoding = 'async';
    img.onload = () => ok(img);
    img.onerror = () => { IMAGES.delete(uri); fail(new Error('image')); };
    img.src = uri;
  });
  IMAGES.set(uri, p);
  return p;
}
function sheet(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d', KEEP);
  return g ? [c, g] : null;
}
/** Đốm mềm (tâm đậm, mép tan) vẽ sẵn theo màu: sương, khói, tàn lửa, đốm sáng không phải tạo dải màu mỗi khung hình */
const BLOBS = new Map<string, HTMLCanvasElement>();
function blob(rgb: string): HTMLCanvasElement | null {
  const old = BLOBS.get(rgb);
  if (old) return old;
  const s = sheet(64, 64);
  if (!s) return null;
  const [c, b] = s;
  const gr = b.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb}, 1)`); gr.addColorStop(0.45, `rgba(${rgb}, 0.5)`); gr.addColorStop(1, `rgba(${rgb}, 0)`);
  b.fillStyle = gr; b.fillRect(0, 0, 64, 64);
  BLOBS.set(rgb, c);
  return c;
}
/** Hạt phim: nhiễu xám nhỏ lặp lại */
let GRAIN: HTMLCanvasElement | null = null;
function grain(): HTMLCanvasElement | null {
  if (GRAIN) return GRAIN;
  const s = sheet(160, 160);
  if (!s) return null;
  const [c, b] = s;
  const data = b.createImageData(160, 160);
  for (let i = 0; i < data.data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    data.data[i] = v; data.data[i + 1] = v; data.data[i + 2] = v; data.data[i + 3] = 255;
  }
  b.putImageData(data, 0, 0);
  GRAIN = c;
  return c;
}
/** Tranh mờ cho nền sau nhân vật đứng: thu nhỏ dần hai lần rồi phóng lại (mờ đều, trình duyệt nào cũng vẽ được) */
function blurred(img: HTMLImageElement): HTMLCanvasElement | null {
  const a = sheet(img.naturalWidth / 4, img.naturalHeight / 4);
  const b = sheet(img.naturalWidth / 12, img.naturalHeight / 12);
  if (!a || !b) return null;
  a[1].imageSmoothingQuality = 'high'; a[1].drawImage(img, 0, 0, a[0].width, a[0].height);
  b[1].imageSmoothingQuality = 'high'; b[1].drawImage(a[0], 0, 0, b[0].width, b[0].height);
  return b[0];
}
/** Nhân vật trong cảnh đêm, cảnh chiều ngả theo màu trời của tranh (như ở bước Vào trận đánh) */
function tint(img: HTMLImageElement, tone?: 'dem' | 'chieu'): HTMLImageElement | HTMLCanvasElement {
  if (!tone) return img;
  const s = sheet(img.naturalWidth, img.naturalHeight);
  if (!s) return img;
  const [c, g] = s;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = tone === 'dem' ? 'rgba(16, 26, 66, 0.3)' : 'rgba(130, 62, 18, 0.14)';
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

interface Art {
  bg: HTMLImageElement; soft: HTMLCanvasElement | null; cast: HTMLImageElement | HTMLCanvasElement | null;
  /** Hình quân vẽ thêm (nhan-vat.webp, ngả theo màu trời của tranh), bãi cọc Bạch Đằng, người dân cắt từ tranh Phù Lỗ */
  sprites: HTMLImageElement | HTMLCanvasElement | null; stakes: HTMLImageElement | null; folk: HTMLImageElement | HTMLCanvasElement | null;
  /** Chỗ tranh che người đứng sau (cổng thành): cắt sẵn một lần */
  covers: { base: number; cut: HTMLCanvasElement; x: number; y: number; w: number; h: number }[];
}
/** Người dân vẽ thêm: ô cắt trên tranh Phù Lỗ */
const FOLK = sceneActors(2).filter((a) => (VILLAGER_IDS as readonly string[]).includes(a.id));
/** Cỡ người dân vẽ thêm khi đứng gần (như người lính của bước Vào trận đánh) */
const FOLK_SIZE = 88;
const shape = (g: CanvasRenderingContext2D, p: Shape) => {
  g.beginPath(); g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
};
/** Lửa ba lớp như ở bước Vào trận đánh */
const flame = (g: CanvasRenderingContext2D, x: number, y: number, h: number, t: number) => {
  const lean = Math.sin(t * 9 + x) * 0.12 * h, high = 1 + Math.sin(t * 13 + y) * 0.1;
  for (const [k, color] of [[1, '#e5481d'], [0.68, '#fb9f1e'], [0.38, '#fff2ad']] as const) {
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x - h * 0.46 * k, y - h * 0.08 * k, x - h * 0.24 * k, y - h * 0.55 * k, x + lean * k, y - h * k * high);
    g.bezierCurveTo(x + h * 0.26 * k, y - h * 0.5 * k, x + h * 0.46 * k, y - h * 0.06 * k, x, y);
    g.fillStyle = color; g.fill();
    if (k === 1) { g.lineWidth = 1.6; g.strokeStyle = '#5c1c0c'; g.stroke(); }
  }
};
/** Số liệu của tranh dùng khi vẽ: nhân vật, người trên thuyền, đốm nước, chỗ bốc khói */
interface Stage { actors: CastActor[]; riders: Record<string, string>; glints: Glint[]; smoke: Spot[]; tone?: 'dem' | 'chieu' }

const StoryScene: React.FC<StorySceneProps> = (props) => {
  const { sceneId, w, h, label } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const live = useRef(props);
  live.current = props;
  /** Lớp tranh đứng yên lót dưới cho tới khi canvas vẽ khung đầu tiên (tải tranh chậm, máy không vẽ được canvas vẫn thấy tranh) */
  const [drawn, setDrawn] = useState(false);
  const scene = BATTLE_SCENES[sceneId] ?? BATTLE_SCENES[1];

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return undefined;
    let off = false, frame = 0, art: Art | null = null;
    const stage: Stage = { actors: [], riders: {}, glints: [], smoke: [], tone: scene.tone };
    let shots: Shot[] = [], shotSig = '', glintN = 0;
    let plan: ActPlan | null = null, planLines: readonly string[] | undefined;
    let lastAct = '', lastExtra = -1;
    let prev: HTMLCanvasElement | null = null, fadeAt = 0;
    let key = '', lastMs = -1, lastW = 0, lastH = 0, odd = false, first = true;
    let vignette: HTMLCanvasElement | null = null, grainAt = 0, grainX = 0, grainY = 0;

    const story = storyStage(sceneId);
    const opt = (src: ImageSourcePropType | undefined | false): Promise<HTMLImageElement | null> => (src ? loadImage(src).catch(() => null) : Promise.resolve(null));
    Promise.all([
      loadImage(BATTLE_ART[scene.art]), opt(BATTLE_CAST_ART[scene.art]), opt(BATTLE_SPRITES), opt(scene.art === 'bach-dang' && BATTLE_STAKES),
      opt(story.villagers.length > 0 && scene.art !== 'phu-lo' && BATTLE_CAST_ART['phu-lo']),
    ])
      .then(([bg, cast, sprites, stakes, folk]) => {
        if (off) return;
        const castArt = cast ? tint(cast, scene.tone) : null;
        const covers = (scene.cover ?? []).flatMap((k) => {
          const xs = k.shape.filter((_, i) => i % 2 === 0), ys = k.shape.filter((_, i) => i % 2 === 1);
          const x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys));
          const cw = Math.ceil(Math.max(...xs)) - x0, chh = Math.ceil(Math.max(...ys)) - y0;
          const kx = (bg.naturalWidth || BATTLE_W) / BATTLE_W, ky = (bg.naturalHeight || BATTLE_H) / BATTLE_H;
          const s2 = sheet(cw * kx, chh * ky);
          if (!s2) return [];
          const [cut, q] = s2;
          q.scale(kx, ky); q.translate(-x0, -y0);
          shape(q, k.shape); q.clip();
          q.drawImage(bg, 0, 0, BATTLE_W, BATTLE_H);
          return [{ base: k.base, cut, x: x0, y: y0, w: cw, h: chh }];
        });
        art = {
          bg, soft: blurred(bg), cast: castArt, sprites: sprites ? tint(sprites, scene.tone) : null, stakes,
          folk: scene.art === 'phu-lo' ? castArt : folk ? tint(folk, scene.tone) : null, covers,
        };
        stage.actors = sceneActors(sceneId).sort((a, b) => a.home[1] + a.cell[3] - (b.home[1] + b.cell[3]));
        stage.riders = boatRiders(stage.actors);
        stage.smoke = smokeSpots(sceneId, sceneId * 31);
      })
      .catch(() => undefined);

    /** Chỗ đặt khung vẽ theo cỡ khung video; giữ khoảng 2,4 triệu điểm ảnh (máy yếu ít hơn) */
    const resize = (p: StorySceneProps): number => {
      const cap = p.lite ? 1.25 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, cap, Math.max(1, Math.sqrt(2400000 / Math.max(1, p.w * p.h))));
      if (p.w !== lastW || p.h !== lastH || canvas.width !== Math.round(p.w * dpr)) {
        canvas.width = Math.max(1, Math.round(p.w * dpr)); canvas.height = Math.max(1, Math.round(p.h * dpr));
        canvas.style.width = `${p.w}px`; canvas.style.height = `${p.h}px`;
        lastW = p.w; lastH = p.h; vignette = null; lastMs = -1;
      }
      return dpr;
    };
    /** Góc tối bốn góc khung, vẽ sẵn theo cỡ khung */
    const vig = (W: number, H: number): HTMLCanvasElement | null => {
      if (vignette) return vignette;
      const s = sheet(W, H);
      if (!s) return null;
      const [c, b] = s;
      const gr = b.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.32, W / 2, H * 0.5, Math.hypot(W, H) * 0.62);
      gr.addColorStop(0, 'rgba(12, 8, 4, 0)'); gr.addColorStop(0.7, 'rgba(12, 8, 4, 0.16)'); gr.addColorStop(1, 'rgba(12, 8, 4, 0.5)');
      b.fillStyle = gr; b.fillRect(0, 0, W, H);
      vignette = c;
      return c;
    };

    /** Quân, thuyền vẽ thêm: ô trên tấm nhan-vat.webp, chân ở `y` (thuyền: mạn thuyền), cỡ theo chỗ đứng gần xa */
    const drawPuppet = (img: HTMLImageElement | HTMLCanvasElement, q: Puppet) => {
      const sp = SPRITES[q.key];
      const [sx, sy, sw, sh] = sp.at;
      const k = (sp.size * q.scale) / (sp.boat ? sw : sh);
      const w = sw * k, hh = sh * k, foot = sp.boat ? 0.84 : 0.98;
      shadowOf(q.x, q.y, w * (sp.boat ? 0.42 : 0.3), Math.max(4, hh * (sp.boat ? 0.12 : 0.08)), !!sp.boat, q.alpha);
      g.save();
      g.translate(q.x, q.y - q.lift);
      if (q.dir !== sp.face) g.scale(-1, 1);
      if (q.rot) g.rotate(q.dir === sp.face ? q.rot : -q.rot);
      g.globalAlpha = q.alpha;
      g.drawImage(img, sx, sy, sw, sh, -w / 2, -hh * foot, w, hh);
      if (q.flash > 0) {
        // ánh binh khí lóe lên khi giao chiến
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(0.8, q.flash * 4) * q.alpha * 0.5;
        g.drawImage(img, sx, sy, sw, sh, -w / 2, -hh * foot, w, hh);
        g.globalCompositeOperation = 'source-over';
      }
      g.restore();
    };
    /** Người dân vẽ thêm: hình cắt từ tranh Phù Lỗ, cỡ như người lính đứng cùng chỗ */
    const drawFolk = (img: HTMLImageElement | HTMLCanvasElement, v: Villager) => {
      const a = FOLK.find((x) => x.id === v.id) ?? FOLK[0];
      if (!a) return;
      const [cx, cy, cw, ch] = a.cell;
      const k = (FOLK_SIZE * depthScale(sceneId, v.y)) / Math.max(1, ch);
      const w = cw * k, hh = ch * k;
      shadowOf(v.x, v.y, w * 0.42, Math.max(4, hh * 0.1), false, v.alpha);
      g.save();
      g.translate(v.x, v.y - v.lift);
      if (v.dir !== a.face) g.scale(-1, 1);
      if (v.rot) g.rotate(v.rot);
      g.globalAlpha = v.alpha;
      g.drawImage(img, cx, cy, cw, ch, -w / 2, -hh, w, hh);
      g.restore();
    };
    const shadowOf = (x: number, y: number, rw: number, rh: number, boat: boolean, alpha: number) => {
      const sh = blob(boat ? '16, 48, 52' : '40, 26, 10');
      if (!sh) return;
      g.globalAlpha = (boat ? 0.26 : 0.3) * alpha;
      g.drawImage(sh, x - rw, y - rh * 0.7 - (boat ? 4 : 1), rw * 2, rh * 1.4);
      g.globalAlpha = 1;
    };
    /** Tên bay, bụi, ánh binh khí, lửa, nước bắn, tia lửa lò rèn */
    const drawEffects = (fr: StoryFrame, t: number) => {
      const dust = blob('150, 128, 96'), glow = blob('255, 236, 190'), spark = blob('255, 170, 60');
      if (dust) for (const d of fr.dust) { g.globalAlpha = d.a; g.drawImage(dust, d.x - d.r, d.y - d.r, d.r * 2, d.r * 2); }
      g.globalAlpha = 1;
      for (const f of fr.flames) flame(g, f.x, f.y, f.h, t);
      g.strokeStyle = 'rgba(255, 255, 255, 0.8)'; g.lineWidth = 2.2;
      for (const w of fr.splashes) { g.globalAlpha = w.a; g.beginPath(); g.ellipse(w.x, w.y, w.r, w.r * 0.28, 0, 0, Math.PI * 2); g.stroke(); }
      g.globalAlpha = 1;
      // tên: thân mảnh màu gỗ sẫm, đầu sáng
      g.lineCap = 'round';
      for (const a of fr.arrows) {
        const dx = Math.cos(a.a), dy = Math.sin(a.a);
        g.strokeStyle = 'rgba(48, 30, 14, 0.9)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(a.x - dx * 24, a.y - dy * 24); g.lineTo(a.x, a.y); g.stroke();
        g.strokeStyle = 'rgba(255, 246, 220, 0.85)'; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(a.x - dx * 6, a.y - dy * 6); g.lineTo(a.x, a.y); g.stroke();
      }
      if (glow || spark) {
        g.globalCompositeOperation = 'lighter';
        if (glow) for (const c of fr.clash) { g.globalAlpha = Math.max(0, c.a) * 0.55; g.drawImage(glow, c.x - 14, c.y - 14, 28, 28); }
        if (spark) for (const [x, y] of fr.sparks) { g.globalAlpha = 0.9; g.drawImage(spark, x - 4, y - 4, 8, 8); }
        g.globalCompositeOperation = 'source-over';
      }
      g.globalAlpha = 1;
    };
    /** Màn đêm, mưa, u buồn phủ lên khung hình (sau tranh, trước viền tối) */
    const drawSky = (fr: StoryFrame, W: number, H: number, t: number, lite: boolean) => {
      if (fr.night > 0.01) { g.fillStyle = `rgba(10, 16, 46, ${fr.night})`; g.fillRect(0, 0, W, H); }
      if (fr.dim > 0.01) { g.fillStyle = `rgba(22, 16, 10, ${fr.dim})`; g.fillRect(0, 0, W, H); }
      if (fr.rain > 0.01) {
        g.strokeStyle = `rgba(214, 226, 240, ${0.32 * fr.rain})`; g.lineWidth = 1.1;
        g.beginPath();
        const n = lite ? 60 : 130;
        for (let i = 0; i < n; i += 1) {
          const x = ((i * 97.3 + t * 240) % (W + 80)) - 40, y = ((i * 57.1 + t * 900) % (H + 60)) - 30;
          g.moveTo(x, y); g.lineTo(x - 7, y + 20);
        }
        g.stroke();
      }
    };

    const draw = (p: StorySceneProps, ms: number, now: number) => {
      if (!art) return;
      const dpr = resize(p);
      const W = p.w, H = p.h, aspect = W / Math.max(1, H);
      const still = p.still;
      const T = (p.base + ms) / 1000;
      const sec = Math.max(0, ms - p.body) / 1000;
      // hành động theo lời kể của câu đang đọc (trang cảnh; trang chân dung, mở đầu, kết không diễn)
      const frame0: StoryFrame | null = plan && p.mode === 'scene' ? storyFrame(story, plan, ms, T, { still, lite: p.lite }) : null;
      // câu đang diễn gì, bao nhiêu người / thuyền vẽ thêm (ghi lên canvas khi đổi, để kiểm tra)
      const cur = frame0 && plan ? plan.acts.find((a) => a.at <= ms && ms < a.until) : undefined;
      const actTag = cur ? `${cur.kind}/${cur.who}` : '';
      const extra = frame0 ? frame0.puppets.length + frame0.villagers.length : 0;
      if (actTag !== lastAct) { lastAct = actTag; canvas.setAttribute('data-act', actTag); }
      if (extra !== lastExtra) { lastExtra = extra; canvas.setAttribute('data-extra', String(extra)); }
      // máy quay: giảm chuyển động thì đứng ở giữa góc máy hiện tại (chỉ đổi góc theo câu, không trôi, không lướt)
      let cam: Cam;
      if (still) {
        let i = 0;
        while (i + 1 < shots.length && shots[i + 1].at <= ms) i += 1;
        const s = shots[i];
        cam = s ? { x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2, z: (s.from.z + s.to.z) / 2 } : { x: BATTLE_W / 2, y: BATTLE_H / 2, z: 1.03 };
      } else cam = camAt(shots, ms);
      cam = fitCam(cam, aspect);
      const { vw, vh } = viewSize(cam.z, aspect);
      const sc = W / vw, ox = cam.x - vw / 2, oy = cam.y - vh / 2;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#1d2a1c'; g.fillRect(0, 0, W, H);
      g.save();
      g.scale(sc, sc); g.translate(-ox, -oy);
      const portrait = p.mode === 'portrait';
      if (portrait && art.soft) {
        g.imageSmoothingQuality = 'high';
        g.drawImage(art.soft, 0, 0, BATTLE_W, BATTLE_H);
      } else {
        g.drawImage(art.bg, 0, 0, BATTLE_W, BATTLE_H);
        // mặt nước lấp lánh: đốm nắng lóe lên rồi tắt, kéo dài theo chiều ngang
        if (!still && stage.glints.length) {
          const dot = blob('255, 250, 228');
          if (dot) {
            g.globalCompositeOperation = 'lighter';
            for (const q of stage.glints) {
              const a = Math.sin(T * q.sp + q.ph);
              if (a < 0.55) continue;
              g.globalAlpha = ((a - 0.55) / 0.45) * (stage.tone === 'dem' ? 0.35 : 0.55);
              g.drawImage(dot, q.x - q.len / 2, q.y - 1.6, q.len, 3.2);
            }
            g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
          }
        }
        // hành động theo lời kể của câu đang đọc
        const fr = frame0;
        // bãi cọc Bạch Đằng lộ ra khi nước triều rút
        if (fr && fr.stakes > 0.01 && art.stakes) {
          for (const c of BACH_DANG_STAKES) { g.save(); shape(g, c.show); g.clip(); g.globalAlpha = fr.stakes; g.drawImage(art.stakes, BACH_DANG_PATCH[0], BACH_DANG_PATCH[1]); g.restore(); }
          g.globalAlpha = 1;
        }
        // người, ngựa, voi, thuyền vẽ sẵn và vẽ thêm: xếp theo chỗ chân (người đứng sau vẽ trước), bóng mờ dưới chân rồi hình
        const items: { y: number; go: () => void }[] = [];
        if (art.cast) {
          const castImg = art.cast;
          const march = p.mode === 'scene' && p.focus === 'march' && !fr?.acting;
          const poses = new Map<string, Pose & { alpha: number }>();
          for (const a of stage.actors) {
            const b = poseAt(a, sec, T, march, still);
            const n = fr?.nudges[a.id];
            poses.set(a.id, n ? { x: b.x + n.dx, y: b.y + n.dy, rot: b.rot + n.rot, lift: b.lift + n.lift, dir: n.flip ? (b.dir === 1 ? -1 : 1) : b.dir, alpha: n.alpha } : { ...b, alpha: 1 });
          }
          for (const a of stage.actors) {
            let pose = poses.get(a.id);
            if (!pose) continue;
            const on = stage.riders[a.id] ? stage.actors.find((b) => b.id === stage.riders[a.id]) : undefined;
            const bp = on ? poses.get(on.id) : undefined;
            if (on && bp) {
              // đứng trên thuyền: đi theo thuyền, dập dềnh cùng thuyền
              const fx = a.home[0] + a.cell[2] / 2, fy = a.home[1] + a.cell[3];
              const ox0 = bp.x - (on.home[0] + on.cell[2] / 2), oy0 = bp.y - (on.home[1] + on.cell[3]);
              pose = { x: fx + ox0, y: fy + oy0, rot: bp.rot, lift: bp.lift, dir: a.face, alpha: Math.min(pose.alpha, bp.alpha) };
            }
            const ps = pose;
            if (ps.alpha <= 0.01) continue;
            items.push({
              y: ps.y,
              go: () => {
                const [cx, cy, cw, ch] = a.cell;
                const boat = a.gait === 'thuyen';
                shadowOf(ps.x, ps.y, cw * (boat ? 0.5 : a.gait === 'nguoi' ? 0.42 : 0.46), Math.max(4, ch * (boat ? 0.14 : 0.1)), boat, ps.alpha);
                g.save();
                g.translate(ps.x, ps.y - ps.lift);
                if (ps.dir !== a.face) g.scale(-1, 1);
                if (ps.rot) g.rotate(ps.rot);
                g.globalAlpha = ps.alpha;
                g.drawImage(castImg, cx, cy, cw, ch, -cw / 2, -ch, cw, ch);
                g.restore();
              },
            });
          }
        }
        const spritesImg = art.sprites;
        if (fr && spritesImg) {
          for (const q of fr.puppets) {
            const sp = SPRITES[q.key];
            if (!sp || q.alpha <= 0.01) continue;
            items.push({ y: q.y, go: () => drawPuppet(spritesImg, q) });
          }
        }
        const folkImg = art.folk;
        if (fr && folkImg) for (const v of fr.villagers) if (v.alpha > 0.01) items.push({ y: v.y, go: () => drawFolk(folkImg, v) });
        if (fr) for (const k of art.covers) items.push({ y: k.base, go: () => g.drawImage(k.cut, k.x, k.y, k.w, k.h) });
        items.sort((a, b) => a.y - b.y);
        for (const it of items) it.go();
        if (fr) drawEffects(fr, T);
        // chim bay ngang trời (cảnh ban ngày): một đàn mỗi 26 giây
        if (!still && stage.tone !== 'dem') {
          const cycle = 26, t0 = T % cycle;
          if (t0 < 18) {
            const k = t0 / 18;
            g.strokeStyle = 'rgba(38, 28, 18, 0.55)'; g.lineWidth = 1.7; g.lineCap = 'round';
            const dir = Math.floor(T / cycle) % 2 === 0 ? 1 : -1;
            const bx = dir > 0 ? -90 + k * (BATTLE_W + 180) : BATTLE_W + 90 - k * (BATTLE_W + 180);
            const by = BATTLE_H * (0.09 + 0.05 * Math.sin(Math.floor(T / cycle) * 1.7)) + Math.sin(T * 0.8) * 6;
            for (let i = 0; i < 4; i += 1) {
              const x = bx - dir * i * 26, y = by + (i % 2) * 11 + i * 3;
              const flap = Math.sin(T * 9 + i * 1.3) * 4;
              g.beginPath(); g.moveTo(x - 7, y - 2 - flap); g.quadraticCurveTo(x - 3, y - 3, x, y); g.quadraticCurveTo(x + 3, y - 3, x + 7, y - 2 - flap); g.stroke();
            }
          }
        }
        // trang nói về trận đánh: khói bốc lên, tàn lửa bay
        if (!still && p.battle && stage.smoke.length) {
          const puff = blob('92, 80, 70'), spark = blob('255, 170, 60');
          for (const [sx, sy] of stage.smoke) {
            for (let i = 0; i < 6; i += 1) {
              const life = ((T / 6 + i / 6 + sx * 0.001) % 1 + 1) % 1;
              const r = 26 + life * 90;
              if (puff) { g.globalAlpha = Math.sin(life * Math.PI) * 0.3; g.drawImage(puff, sx - r + Math.sin(T * 0.4 + i) * 16 + life * 30, sy - life * 150 - r, r * 2, r * 2); }
            }
            if (spark) {
              g.globalCompositeOperation = 'lighter';
              for (let i = 0; i < 8; i += 1) {
                const life = ((T / 3.2 + i / 8 + sy * 0.001) % 1 + 1) % 1;
                g.globalAlpha = (1 - life) * 0.8;
                g.drawImage(spark, sx + Math.sin(T * 2 + i * 2.1) * 24 + (i - 4) * 9 - 4, sy + 10 - life * 120 - 4, 8, 8);
              }
              g.globalCompositeOperation = 'source-over';
            }
          }
          g.globalAlpha = 1;
        }
      }
      g.restore();
      // sương trôi ngang vùng núi xa: chậm hơn tranh khi máy quay lướt (ở xa hơn tranh)
      if (!still) {
        const mist = blob('255, 252, 244');
        if (mist) {
          g.save();
          g.scale(sc, sc); g.translate(-ox * 0.6 - BATTLE_W * 0.2, -oy * 0.6);
          for (let i = 0; i < 3; i += 1) {
            const span = BATTLE_W * 1.6;
            const x = ((i * 0.37 * span + T * (9 + i * 4)) % span + span) % span - BATTLE_W * 0.1;
            const y = BATTLE_H * (0.1 + i * 0.09);
            g.globalAlpha = portrait ? 0.14 : stage.tone === 'dem' ? 0.1 : 0.2;
            g.drawImage(mist, x, y, 620 + i * 140, 150 + i * 30);
          }
          g.restore();
        }
      }
      g.globalAlpha = 1;
      if (portrait) {
        // nền sau nhân vật: tối bớt để người đứng nổi lên, đốm sáng mờ trôi chậm như ánh đèn ngoài nét
        g.fillStyle = 'rgba(20, 14, 8, 0.28)'; g.fillRect(0, 0, W, H);
        const glow = blob('255, 226, 170');
        if (glow && !still) {
          g.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 9; i += 1) {
            const k = ((T * 0.02 + i * 0.113) % 1 + 1) % 1;
            const r = H * (0.05 + (i % 3) * 0.03);
            g.globalAlpha = 0.12 + 0.08 * Math.sin(T * 0.7 + i);
            g.drawImage(glow, W * ((i * 0.27) % 1) + Math.sin(T * 0.3 + i) * 20 - r, H * (1 - k) - r, r * 2, r * 2);
          }
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        }
      }
      if (frame0) drawSky(frame0, W, H, T, p.lite);
      // viền tối bốn góc, hạt phim
      const v = vig(W, H);
      if (v) g.drawImage(v, 0, 0, W, H);
      if (!still && !p.lite) {
        const n = grain();
        if (n) {
          if (now - grainAt > 90) { grainAt = now; grainX = Math.random() * 160; grainY = Math.random() * 160; }
          const pat = g.createPattern(n, 'repeat');
          if (pat) {
            g.save(); g.globalAlpha = 0.045; g.globalCompositeOperation = 'overlay';
            g.translate(-grainX, -grainY); g.fillStyle = pat; g.fillRect(grainX, grainY, W, H);
            g.restore();
          }
        }
      }
      // cảnh cũ hòa tan vào cảnh mới
      if (prev && !still) {
        const k = (now - fadeAt) / FADE_MS;
        if (k < 1) { g.globalAlpha = 1 - (0.5 - Math.cos(Math.PI * k) / 2); g.drawImage(prev, 0, 0, W, H); g.globalAlpha = 1; } else prev = null;
      }
    };

    const loop = (now: number) => {
      if (off) return;
      frame = requestAnimationFrame(loop);
      const p = live.current;
      if (!art || p.w < 2 || p.h < 2) return;
      // chương mới: tính lại các góc máy; cảnh đang hiện giữ lại để hòa tan
      const sig = `${p.shotKey}|${p.mode}|${p.focus}|${p.len}|${p.body}|${p.cues.join(',')}`;
      if (sig !== shotSig || p.lines !== planLines) {
        const changed = p.shotKey !== key;
        shotSig = sig; planLines = p.lines;
        // mỗi câu phụ đề thành hành động trong tranh; máy quay nhìn vào chỗ có hành động
        plan = p.mode === 'scene' && p.lines?.length ? planActs({ sceneId, cues: p.cues, lines: p.lines, body: p.body, len: p.len }) : null;
        shots = planShots({
          sceneId, mode: p.mode, focus: p.focus, cues: p.cues, body: p.body, len: p.len, seed: sceneId * 1009 + p.shotKey.length * 97 + [...p.shotKey].reduce((a, c) => a + c.charCodeAt(0), 0),
          acts: plan?.acts, stage: plan ? story : undefined,
        });
        if (changed && !first && !p.still && canvas.width > 1) {
          const s = sheet(p.w, p.h);
          if (s) { s[1].drawImage(canvas, 0, 0, p.w, p.h); prev = s[0]; fadeAt = now; }
        }
        key = p.shotKey; lastMs = -1;
      }
      const n = p.lite ? 24 : 56;
      if (glintN !== n) { glintN = n; stage.glints = waterGlints(sceneId, n, sceneId * 17 + 3); lastMs = -1; }
      // ms trong chương; sang chương sau mà khung video chưa đổi chương thì dừng ở cuối chương cũ (không giật về đầu chương)
      const ms = Math.max(0, Math.min(p.len, p.clock.current - p.base));
      const fading = prev !== null;
      const moving = p.playing && !p.still;
      if (!moving && !fading && ms === lastMs && p.w === lastW && p.h === lastH) return;
      // máy yếu: vẽ cách một khung hình (khoảng 30 khung mỗi giây) khi đang chạy
      if (moving && p.lite && !fading) { odd = !odd; if (odd && lastMs >= 0) return; }
      lastMs = ms;
      draw(p, ms, now);
      if (first) { first = false; setDrawn(true); }
    };
    frame = requestAnimationFrame(loop);
    return () => { off = true; cancelAnimationFrame(frame); };
  }, [sceneId, scene.art, scene.tone]);

  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, overflow: 'hidden', backgroundColor: '#1d2a1c' }} testID="story-scene">
      {drawn ? null : <Image source={BATTLE_ART[scene.art]} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }} accessibilityIgnoresInvertColors />}
      <canvas ref={canvasRef} role="img" aria-label={label} data-scene={scene.art} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, display: 'block' }} />
    </View>
  );
};

export const SagaStoryScene = React.memo(StoryScene);
