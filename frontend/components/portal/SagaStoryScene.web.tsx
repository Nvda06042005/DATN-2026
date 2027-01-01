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
 * Tấm vẽ phụ giữ trong bộ nhớ thường (`willReadFrequently`) như khung trận: card đồ họa mất ngữ cảnh thì tấm trên card bị xóa trắng.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { BATTLE_ART, BATTLE_CAST_ART } from '@/components/portal/BattleMedia';
import type { CastActor } from '@/lib/battle-cast';
import { BATTLE_H, BATTLE_SCENES, BATTLE_W } from '@/lib/battle-scenes';
import { boatRiders, camAt, fitCam, planShots, poseAt, sceneActors, smokeSpots, viewSize, waterGlints, type Cam, type Glint, type Shot, type StorySceneProps } from '@/lib/story-scene';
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

interface Art { bg: HTMLImageElement; soft: HTMLCanvasElement | null; cast: HTMLImageElement | HTMLCanvasElement | null }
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
    let prev: HTMLCanvasElement | null = null, fadeAt = 0;
    let key = '', lastMs = -1, lastW = 0, lastH = 0, odd = false, first = true;
    let vignette: HTMLCanvasElement | null = null, grainAt = 0, grainX = 0, grainY = 0;

    Promise.all([loadImage(BATTLE_ART[scene.art]), BATTLE_CAST_ART[scene.art] ? loadImage(BATTLE_CAST_ART[scene.art] as ImageSourcePropType).catch(() => null) : Promise.resolve(null)])
      .then(([bg, cast]) => {
        if (off) return;
        art = { bg, soft: blurred(bg), cast: cast ? tint(cast, scene.tone) : null };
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

    const draw = (p: StorySceneProps, ms: number, now: number) => {
      if (!art) return;
      const dpr = resize(p);
      const W = p.w, H = p.h, aspect = W / Math.max(1, H);
      const still = p.still;
      const T = (p.base + ms) / 1000;
      const sec = Math.max(0, ms - p.body) / 1000;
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
        // người, ngựa, voi, thuyền: bóng mờ dưới chân (tranh nền đã xóa bóng vẽ sẵn) rồi hình cắt từ tranh
        if (art.cast) {
          const march = p.mode === 'scene' && p.focus === 'march';
          const poses = new Map<string, ReturnType<typeof poseAt>>();
          for (const a of stage.actors) poses.set(a.id, poseAt(a, sec, T, march, still));
          for (const a of stage.actors) {
            let pose = poses.get(a.id);
            if (!pose) continue;
            const on = stage.riders[a.id] ? stage.actors.find((b) => b.id === stage.riders[a.id]) : undefined;
            const bp = on ? poses.get(on.id) : undefined;
            if (on && bp) {
              // đứng trên thuyền: đi theo thuyền, dập dềnh cùng thuyền
              const fx = a.home[0] + a.cell[2] / 2, fy = a.home[1] + a.cell[3];
              pose = { x: fx + (bp.x - (on.home[0] + on.cell[2] / 2)), y: fy, rot: bp.rot, lift: bp.lift, dir: a.face };
            }
            const [cx, cy, cw, ch] = a.cell;
            const boat = a.gait === 'thuyen';
            const sh = blob(boat ? '16, 48, 52' : '40, 26, 10');
            if (sh) {
              g.globalAlpha = boat ? 0.26 : 0.3;
              const rw = cw * (boat ? 0.5 : a.gait === 'nguoi' ? 0.42 : 0.46), rh = Math.max(4, ch * (boat ? 0.14 : 0.1));
              g.drawImage(sh, pose.x - rw, pose.y - rh * 0.7 - (boat ? 4 : 1), rw * 2, rh * 1.4);
              g.globalAlpha = 1;
            }
            g.save();
            g.translate(pose.x, pose.y - pose.lift);
            if (pose.dir !== a.face) g.scale(-1, 1);
            if (pose.rot) g.rotate(pose.rot);
            g.drawImage(art.cast, cx, cy, cw, ch, -cw / 2, -ch, cw, ch);
            g.restore();
          }
        }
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
      if (sig !== shotSig) {
        const changed = p.shotKey !== key;
        shotSig = sig;
        shots = planShots({ sceneId, mode: p.mode, focus: p.focus, cues: p.cues, body: p.body, len: p.len, seed: sceneId * 1009 + p.shotKey.length * 97 + [...p.shotKey].reduce((a, c) => a + c.charCodeAt(0), 0) });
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
