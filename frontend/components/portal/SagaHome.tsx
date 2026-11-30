/**
 * Hành trình Đông A – các màn mở đầu của vòng chơi:
 *   1. "Học" (16/11/2026): danh sách lớp trước (StudentClasses), vào lớp rồi mới tới lộ trình ba phần theo ba cuộc kháng chiến 1258, 1285, 1287–1288,
 *      cột cấp độ – chuỗi ngày – vàng, nhiệm vụ hôm nay, câu cần ôn, kỳ thi.
 *   2. Lộ trình chiến dịch: ba phần nối nhau khi cuộn, mỗi phần đặt các chặng, hòm báu và nhân vật chibi trên tranh minh họa chiến dịch.
 *   3. Bảng thông tin chặng (Quân lệnh · 5 bước): mục tiêu học, các bước, lý do còn khóa, kết quả cũ và nút bắt đầu / học tiếp / tổng kết.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, ScrollView, View, useWindowDimensions, type ImageSourcePropType, type ScrollViewInstance } from 'react-native';
import Svg, { Path as SvgPath } from 'react-native-svg';
import { Award, BookOpen, Box, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Lock, Map as MapIcon, Play, RotateCcw, ScrollText, Swords, Target, Users } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import * as authApi from '@/api/authApi';
import type { Session } from '@/components/auth';
import {
  BlockTitle, KIND_TEXT, LoadState, Portrait, RARITY, STATE, SagaHeader, SagaPage, StarRow, TONE, stageIcon, useLoad, type SagaNav, type SagaStep,
} from '@/components/portal/SagaKit';
import { ChestArt, SagaRail } from '@/components/portal/SagaRail';
import { ChestOpening } from '@/components/portal/SagaChest';
import { BlockCard, GameButton, LearnerStats, STUDENT as S } from '@/components/portal/StudentDesign';
import { DrumSun } from '@/components/portal/StudentArt';
import { HALL_ART } from '@/components/portal/HallMedia';
import { HALL, HallTitle } from '@/components/portal/StudentHall';
import { chapterForStageCode } from '@/lib/topdown-chapters';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { useReduceMotion } from '@/hooks/use-motion';
import { Btn, Chip, Inset, Segmented, Sheet, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { IconType } from '@/types/game';
import type { CampaignView, SagaCampaign, SagaChest, StageBrief, StageDetail, StepState } from '@/types/saga';

const StateChip: React.FC<{ state: StageBrief['state'] }> = ({ state }) => {
  const st = STATE[state];
  return <Chip text={st.label} icon={st.icon} bg={st.soft} fg={st.text} />;
};

type MyClass = Awaited<ReturnType<typeof authApi.myClasses>>[number];

// ---------------------------------------------------------------------- lộ trình kiểu trò chơi học tập (23/11/2026, "Sắc Việt")
/**
 * Lộ trình Sắc Việt: mỗi phần là một dải tiêu đề màu (tên cuộc kháng chiến, tiến độ chặng và sao)
 * và lộ trình minh họa qua các chặng – nút tròn khối theo trạng thái (vàng: đã xong, màu của phần: đang mở, cam: cần ôn, be: còn khóa), hòm báu nằm giữa
 * hai chặng, bóng chữ "BẮT ĐẦU / HỌC TIẾP" và nhân vật chibi đứng cạnh chặng đang chờ.
 * Trạng thái, sao, hòm do máy chủ trả về; bấm chặng mở bảng thông tin chặng ngay trên trang.
 */
const PART_EDGE: Record<number, string> = { 1: '#0f5e2c', 2: '#8f300a', 3: '#7f1d1d' };
/** Nhân vật chibi khoa bảng mới (tách nền từ bộ 5 bậc danh hiệu Học trò → Trạng nguyên) đứng trên 3 bản đồ chiến dịch:
 * nhân vật dẫn đường (nam) đứng cạnh chặng đang học, nhân vật đồng hành (nữ) đứng ở góc riêng của mỗi bản đồ.
 * Tối 30/11/2026 đưa nhân vật dẫn đường về đúng chỗ cũ (người dùng: "những chương đó thiếu ảnh số 2, đưa về đúng vị trí cũ") –
 * Rồng Con em điều khiển đi trên vạch trắng là nhân vật riêng, không thay nhân vật dẫn đường. */
const PART_GUIDE_ART: Record<number, { src: ImageSourcePropType; label: string }> = {
  1: { src: HALL_ART.chibiHocTroNam, label: 'Học trò dẫn đường Phần 1' },
  2: { src: HALL_ART.chibiThaiHocNam, label: 'Thái học sinh dẫn đường Phần 2' },
  3: { src: HALL_ART.chibiBangNhanNam, label: 'Bảng nhãn dẫn đường Phần 3' },
};
const PART_GUEST_ART: Record<number, { src: ImageSourcePropType; label: string }> = {
  1: { src: HALL_ART.chibiThaiHocNu, label: 'Nữ Thái học sinh đồng hành Phần 1' },
  2: { src: HALL_ART.chibiThamHoaNu, label: 'Nữ Thám hoa đồng hành Phần 2' },
  3: { src: HALL_ART.chibiTrangNguyenNu, label: 'Nữ Trạng nguyên đồng hành Phần 3' },
};
/**
 * Ba bậc Khoa bảng còn lại của mỗi bản đồ (tối 30/11/2026, người dùng: "tôi có 5 nhân vật mà vô bản đồ chỉ còn 3", chọn "đủ 5 bậc trên mỗi bản đồ"):
 * cùng nhân vật dẫn đường và đồng hành, bản đồ nào cũng có đủ Học trò, Thái học sinh, Thám hoa, Bảng nhãn, Trạng nguyên.
 * Đứng ở chỗ trống cố định (tỉ lệ 0..1), không trùng ô chặng, nhãn chặng, hòm báu, khung chú thích hay chỗ của nhân vật dẫn đường / đồng hành.
 */
const PART_EXTRA_ART: Record<number, ReadonlyArray<{ src: ImageSourcePropType; label: string; at: [number, number] }>> = {
  1: [
    { src: HALL_ART.chibiThamHoaNu, label: 'Nữ Thám hoa trên bản đồ Phần 1', at: [0.92, 0.14] },
    { src: HALL_ART.chibiBangNhanNam, label: 'Bảng nhãn trên bản đồ Phần 1', at: [0.93, 0.40] },
    { src: HALL_ART.chibiTrangNguyenNu, label: 'Nữ Trạng nguyên trên bản đồ Phần 1', at: [0.33, 0.86] },
  ],
  2: [
    { src: HALL_ART.chibiHocTroNam, label: 'Học trò trên bản đồ Phần 2', at: [0.95, 0.08] },
    { src: HALL_ART.chibiBangNhanNam, label: 'Bảng nhãn trên bản đồ Phần 2', at: [0.07, 0.49] },
    { src: HALL_ART.chibiTrangNguyenNu, label: 'Nữ Trạng nguyên trên bản đồ Phần 2', at: [0.06, 0.66] },
  ],
  3: [
    { src: HALL_ART.chibiHocTroNam, label: 'Học trò trên bản đồ Phần 3', at: [0.08, 0.33] },
    { src: HALL_ART.chibiThaiHocNu, label: 'Nữ Thái học sinh trên bản đồ Phần 3', at: [0.20, 0.90] },
    { src: HALL_ART.chibiThamHoaNu, label: 'Nữ Thám hoa trên bản đồ Phần 3', at: [0.47, 0.86] },
  ],
};
/** 3 bản đồ minh họa chiến dịch cho lộ trình học tập (Phần 1: 1258, Phần 2: 1285, Phần 3: 1287–1288) */
const PATH_MAP: Record<number, { src: ImageSourcePropType; w: number; h: number }> = {
  1: { src: HALL_ART.map1, w: 1024, h: 717 },
  2: { src: HALL_ART.map2, w: 691, h: 1024 },
  3: { src: HALL_ART.map3, w: 1024, h: 766 },
};
/** Tọa độ chuẩn (0..1) các chặng và vị trí đứng nhân vật chibi trên 3 bản đồ chiến dịch */
const STAGE_SPOT: Record<string, { x: number; y: number; chibi: [number, number] }> = {
  // Phần 1 · 1258
  'binh-le-nguyen': { x: 0.60, y: 0.24, chibi: [0.75, 0.24] },
  'vuon-khong-nha-trong': { x: 0.31, y: 0.62, chibi: [0.16, 0.60] },
  'dong-bo-dau': { x: 0.85, y: 0.77, chibi: [0.70, 0.86] },
  // Phần 2 · 1285
  'binh-than': { x: 0.59, y: 0.14, chibi: [0.85, 0.13] },
  'dien-hong': { x: 0.14, y: 0.24, chibi: [0.34, 0.21] },
  'rut-lui-1285': { x: 0.15, y: 0.56, chibi: [0.17, 0.72] },
  'ham-tu': { x: 0.64, y: 0.46, chibi: [0.46, 0.57] },
  'chuong-duong': { x: 0.84, y: 0.30, chibi: [0.69, 0.28] },
  'tay-ket': { x: 0.77, y: 0.68, chibi: [0.18, 0.71] },
  // Phần 3 · 1287–1288
  'chuan-bi-1287': { x: 0.15, y: 0.47, chibi: [0.27, 0.33] },
  'van-don': { x: 0.86, y: 0.38, chibi: [0.74, 0.29] },
  'van-kiep-1288': { x: 0.42, y: 0.37, chibi: [0.28, 0.71] },
  'bach-dang': { x: 0.77, y: 0.72, chibi: [0.28, 0.71] },
};
/** Tọa độ hòm báu (sau chặng k và hòm cuối phần) trên 3 bản đồ chiến dịch */
const CHEST_SPOT: Record<number, Record<number, [number, number]>> = {
  1: { 1: [0.45, 0.54], 2: [0.56, 0.88], 3: [0.88, 0.56] },
  2: { 1: [0.37, 0.19], 2: [0.12, 0.41], 3: [0.44, 0.56], 4: [0.75, 0.38], 5: [0.88, 0.49], 6: [0.58, 0.78] },
  3: { 1: [0.67, 0.20], 2: [0.64, 0.41], 3: [0.59, 0.62], 4: [0.91, 0.58] },
};
/** Vị trí nhân vật đồng hành thứ hai (mặc định + dự phòng nếu trùng vị trí nhân vật dẫn đường) */
const PART_GUEST_SPOT: Record<number, { primary: [number, number]; alt: [number, number] }> = {
  1: { primary: [0.16, 0.60], alt: [0.75, 0.24] },
  2: { primary: [0.18, 0.71], alt: [0.85, 0.13] },
  3: { primary: [0.28, 0.71], alt: [0.74, 0.29] },
};
const clamp01 = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
/** Vị trí Rồng Con trên vạch của từng phần (tỉ lệ 0..1 độ dài vạch) – nhớ trong phiên của trang */
const SUU_POS: Record<number, number> = {};
/** Nhân vật em điều khiển trên bản đồ: Rồng Con (ảnh có sẵn của bộ ảnh học sinh) */
const WALKER_ART = AVATAR_ART['rong-con-vui'];
type PathStage = { st: StageBrief; x: number; y: number; chibi: [number, number] };
type PathChest = { box: SagaChest; x: number; y: number };

const nodeLook = (st: StageBrief, no: number): { face: string; edge: string; fg: string; icon: IconType } => {
  if (st.state === 'done') return { face: S.gold, edge: S.goldDeep, fg: '#5a3d00', icon: Check };
  if (st.state === 'review') return { face: '#f08a24', edge: '#b25a0a', fg: '#ffffff', icon: RotateCcw };
  if (st.state === 'locked') return { face: '#f2e6cf', edge: '#a68d67', fg: '#6b5638', icon: Lock };
  return { face: TONE[no].main, edge: PART_EDGE[no], fg: '#ffffff', icon: st.battle_mode ? Swords : st.state === 'learning' ? BookOpen : Play };
};

/** Một phần của lộ trình: dải tiêu đề + bản đồ chiến dịch minh họa có các chặng, hòm báu và nhân vật chibi */
const PathPart: React.FC<{
  no: number; camp: SagaCampaign | null; view: CampaignView | null; loading: boolean; error: string | null; onRetry: () => void; currentId: number | null; selectedId?: number | null;
  onPick: (st: StageBrief) => void; onChest: (box: SagaChest) => void; onLayoutPart?: (y: number, h: number) => void;
  /** Phần bản đồ đang nhận phím mũi tên (trang có ba phần) và báo khi em bấm vào phần này */
  active?: boolean; onActivate?: () => void;
}> = ({ no, camp: given, view, loading, error, onRetry, currentId, selectedId = null, onPick, onChest, onLayoutPart, active = false, onActivate }) => {
  const toast = useToast();
  const still = useReduceMotion();
  const tone = TONE[no];
  const art = PATH_MAP[no] ?? PATH_MAP[1];
  const [boxW, setBoxW] = useState(0);
  const camp: SagaCampaign = given ?? {
    campaign_no: no, title: view?.map.title ?? `Phần ${no}`, short_title: view?.map.short_title ?? '', years: tone.years, enemy: '', places: '', summary: '',
    stages: view?.totals.stages ?? 0, done: view?.totals.done ?? 0, stars: view?.totals.stars ?? 0, max_stars: view?.totals.max_stars ?? 0, percent: 0, completed: false, is_new: false, available: true,
  };
  const landscape = art.w > art.h;
  const mapW = boxW > 0 ? (landscape && boxW < 540 ? 560 : boxW) : 0;
  const mapH = mapW > 0 ? Math.round(mapW * (art.h / art.w)) : 460;
  const scrolls = mapW > boxW + 1;
  const nodeSize = mapW >= 680 ? 60 : 52;
  const labelW = Math.min(166, Math.max(128, Math.round(mapW * 0.23)));
  const chibiH = mapW >= 680 ? 128 : 104;
  const chibiW = Math.round(chibiH * 0.58);

  // tọa độ pixel các chặng, hòm báu và đường nối cong đi qua từng hòm báu
  const { stages, chests, trails, route } = useMemo(() => {
    const stList: PathStage[] = [];
    const chList: PathChest[] = [];
    const paths: string[] = [];
    const pts: Array<[number, number]> = [];
    const stageAt: number[] = [];
    if (!view || !mapW) return { stages: stList, chests: chList, trails: paths, route: { pts, cum: [] as number[], stageS: [] as number[] } };
    view.stages.forEach((st) => {
      const sp = STAGE_SPOT[st.code];
      const nx = sp ? sp.x : clamp01(st.map_x, 0.14, 0.86);
      const ny = sp ? sp.y : clamp01(st.map_y, 0.18, 0.82);
      const chibi: [number, number] = sp
        ? [sp.chibi[0] * mapW, sp.chibi[1] * mapH]
        : [clamp01(nx >= 0.5 ? nx - 0.14 : nx + 0.14, 0.1, 0.9) * mapW, ny * mapH];
      stList.push({ st, x: nx * mapW, y: ny * mapH, chibi });
    });
    const partChests = CHEST_SPOT[no] ?? {};
    const chestByAfter = new Map<number, PathChest>();
    (view.chests ?? []).forEach((box) => {
      const sp = partChests[box.after];
      let cx: number, cy: number;
      if (sp) {
        cx = sp[0] * mapW;
        cy = sp[1] * mapH;
      } else {
        const a = stList[box.after - 1];
        const b = stList[box.after];
        cx = a && b ? (a.x + b.x) / 2 : (a ? clamp01(a.x / mapW + 0.1, 0.12, 0.88) * mapW : mapW * 0.5);
        cy = a && b ? (a.y + b.y) / 2 : (a ? clamp01(a.y / mapH + 0.12, 0.16, 0.88) * mapH : mapH * 0.5);
      }
      const item: PathChest = { box, x: cx, y: cy };
      chList.push(item);
      chestByAfter.set(box.after, item);
    });
    for (let i = 0; i < stList.length - 1; i += 1) {
      const a = stList[i], b = stList[i + 1];
      const mid = chestByAfter.get(i + 1);
      // điểm mẫu dọc vạch (Rồng Con đi theo): đường cong qua hòm báu hoặc đoạn thẳng
      const qx = mid ? 2 * mid.x - 0.5 * (a.x + b.x) : (a.x + b.x) / 2;
      const qy = mid ? 2 * mid.y - 0.5 * (a.y + b.y) : (a.y + b.y) / 2;
      if (i === 0) { pts.push([a.x, a.y]); stageAt.push(0); }
      for (let k = 1; k <= 28; k += 1) { const t = k / 28, u = 1 - t; pts.push([u * u * a.x + 2 * u * t * qx + t * t * b.x, u * u * a.y + 2 * u * t * qy + t * t * b.y]); }
      stageAt.push(pts.length - 1);
      if (mid) {
        paths.push(`M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      } else {
        paths.push(`M ${a.x.toFixed(1)} ${a.y.toFixed(1)} L ${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
      }
    }
    if (stList.length === 1) { pts.push([stList[0].x, stList[0].y]); stageAt.push(0); }
    const lastStage = stList[stList.length - 1];
    const endChest = chestByAfter.get(stList.length);
    if (lastStage && endChest) {
      paths.push(`M ${lastStage.x.toFixed(1)} ${lastStage.y.toFixed(1)} L ${endChest.x.toFixed(1)} ${endChest.y.toFixed(1)}`);
    }
    const cum: number[] = pts.map(() => 0);
    for (let i = 1; i < pts.length; i += 1) cum[i] = cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { stages: stList, chests: chList, trails: paths, route: { pts, cum, stageS: stageAt.map((k) => cum[k] ?? 0) } };
  }, [view, mapW, mapH, no]);

  const curIdx = stages.findIndex((it) => it.st.id === currentId);
  const guideStage = curIdx >= 0 ? stages[curIdx] : (stages.find((it) => it.st.state !== 'locked') ?? stages[0] ?? null);
  const guidePos = guideStage ? { x: guideStage.chibi[0], y: guideStage.chibi[1] } : null;
  const guestCfg = PART_GUEST_SPOT[no] ?? PART_GUEST_SPOT[1];
  const guestRaw = useMemo(() => {
    if (!mapW || stages.length === 0) return null;
    const p: [number, number] = [guestCfg.primary[0] * mapW, guestCfg.primary[1] * mapH];
    const a: [number, number] = [guestCfg.alt[0] * mapW, guestCfg.alt[1] * mapH];
    const tooClose = guidePos ? Math.hypot(p[0] - guidePos.x, p[1] - guidePos.y) < chibiW * 1.45 : false;
    const [gx, gy] = tooClose ? a : p;
    return { x: gx, y: gy };
  }, [mapW, mapH, stages.length, guestCfg, guidePos, chibiW]);


  // ---------------------------------------------------------------- Rồng Con đi theo vạch trắng (30/11/2026, người dùng chọn "tự điều khiển";
  // tối cùng ngày đổi nhân vật từ cậu bé Sửu Nhi sang Rồng Con theo yêu cầu "con rồng di chuyển chứ không phải bé này" – Sửu Nhi vẫn kể chuyện ở bước Quân lệnh)
  // phím mũi tên (máy tính) hoặc 4 nút dưới bản đồ: đi dọc vạch theo hướng gần với hướng bấm nhất; không đi quá chặng cuối đã mở;
  // chỉ khi đứng đúng ô chặng mới bấm vào ô (hoặc Enter) để mở bảng chặng
  const total = route.cum.length ? route.cum[route.cum.length - 1] : 0;
  const lastOpen = (() => { let k = -1; stages.forEach((it, i) => { if (it.st.state !== 'locked') k = i; }); return k; })();
  const maxS = lastOpen >= 0 ? route.stageS[lastOpen] ?? 0 : 0;
  const pointAt = useCallback((d: number): [number, number] => {
    const { pts, cum } = route;
    if (!pts.length) return [0, 0];
    if (d <= 0) return pts[0];
    for (let i = 1; i < pts.length; i += 1) {
      if (cum[i] >= d) {
        const seg = cum[i] - cum[i - 1] || 1, t = (d - cum[i - 1]) / seg;
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
      }
    }
    return pts[pts.length - 1];
  }, [route]);
  // ảnh Rồng Con vuông (256 × 256, nền trong suốt)
  const kidH = Math.round(chibiH * 0.66), kidW = kidH;
  const kidXY = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const posRef = useRef<number | null>(null);
  const facingRef = useRef<1 | -1>(1);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [moving, setMoving] = useState(false);
  const [atId, setAtId] = useState<number | null>(null);
  const atRef = useRef<number | null>(null);
  const dirRef = useRef<[number, number] | null>(null);
  const rafRef = useRef<number | null>(null);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const scrollX = useRef(0);
  const place = useCallback((d: number): void => {
    const s0 = Math.max(0, Math.min(maxS, d));
    posRef.current = s0;
    if (total > 0) SUU_POS[no] = s0 / total;
    const [x, y] = pointAt(s0);
    kidXY.setValue({ x: x - kidW / 2, y: y - kidH + 10 });
    let near: number | null = null;
    stages.forEach((it, i) => { if (it.st.state !== 'locked' && Math.abs((route.stageS[i] ?? -999) - s0) <= 16) near = it.st.id; });
    if (near !== atRef.current) { atRef.current = near; setAtId(near); }
    if (scrolls && scrollRef.current) {
      if (x < scrollX.current + 70) scrollRef.current.scrollTo({ x: Math.max(0, x - 120), animated: false });
      else if (x > scrollX.current + boxW - 70) scrollRef.current.scrollTo({ x: Math.max(0, x - boxW + 120), animated: false });
    }
  }, [maxS, total, pointAt, kidXY, kidW, kidH, stages, route, scrolls, boxW, no]);
  // giá trị mới nhất cho vòng lặp chuyển động và phím: hàm bắt đầu / dừng đi cố định, không đăng ký lại phím mỗi lần trang vẽ lại
  const live = useRef({ place, pointAt, mapW, onActivate, onPick, stages });
  live.current = { place, pointAt, mapW, onActivate, onPick, stages };
  // vị trí ban đầu: chặng đang mở bảng / vị trí cũ trong phiên / chặng đang học
  const startIdx = stages.findIndex((it) => it.st.id === (selectedId ?? -1));
  useEffect(() => {
    if (!route.pts.length) return;
    if (startIdx >= 0) { place(route.stageS[startIdx] ?? 0); return; }
    if (posRef.current === null && SUU_POS[no] !== undefined) { place(SUU_POS[no] * total); return; }
    // chưa có vị trí: đứng ở chặng đang học của phần này (chặng máy chủ gợi ý, hoặc chặng đầu tiên chưa xong), không có thì chặng cuối đã mở
    const todo = curIdx >= 0 ? curIdx : stages.findIndex((it) => it.st.state === 'ready' || it.st.state === 'learning');
    place(posRef.current ?? (todo >= 0 ? route.stageS[todo] ?? 0 : (lastOpen >= 0 ? route.stageS[lastOpen] ?? 0 : 0)));
  }, [route, place, startIdx, curIdx, lastOpen, total, no, stages]);
  const stopMove = useCallback((): void => {
    dirRef.current = null;
    if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setMoving(false);
  }, []);
  const startMove = useCallback((dir: [number, number]): void => {
    live.current.onActivate?.();
    dirRef.current = dir;
    if (rafRef.current !== null || typeof requestAnimationFrame !== 'function') return;
    setMoving(true);
    let last = 0;
    const tick = (ts: number): void => {
      const d = dirRef.current;
      if (!d || posRef.current === null) { rafRef.current = null; return; }
      const { place: placeNow, pointAt: at, mapW: mw } = live.current;
      const speed = Math.max(120, mw * 0.22);
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      const cur = posRef.current;
      const a = at(cur - 5), b = at(cur + 5);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len;
      const dot = tx * d[0] + ty * d[1];
      if (Math.abs(dot) > 0.2) {
        const sign = dot > 0 ? 1 : -1;
        placeNow(cur + sign * speed * dt);
        const fx = tx * sign;
        if (Math.abs(fx) > 0.15) { const f: 1 | -1 = fx < 0 ? -1 : 1; if (f !== facingRef.current) { facingRef.current = f; setFacing(f); } }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);
  useEffect(() => () => stopMove(), [stopMove]);
  const openHere = useCallback((): void => {
    const it = live.current.stages.find((x) => x.st.id === atRef.current);
    if (it) live.current.onPick(it.st);
  }, []);
  // phím mũi tên / Enter của phần bản đồ đang điều khiển (trang có ba phần: chỉ phần em vừa bấm nhận phím)
  useEffect(() => {
    if (!active || Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const DIRS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const typing = (e: KeyboardEvent): boolean => { const t = e.target as HTMLElement | null; return Boolean(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)); };
    const down = (e: KeyboardEvent): void => {
      if (typing(e)) return;
      const d = DIRS[e.key];
      if (d) { e.preventDefault(); if (!e.repeat || !dirRef.current) startMove(d); return; }
      if (e.key === 'Enter' && atRef.current !== null) { e.preventDefault(); openHere(); }
    };
    const up = (e: KeyboardEvent): void => { if (DIRS[e.key] && dirRef.current && DIRS[e.key][0] === dirRef.current[0] && DIRS[e.key][1] === dirRef.current[1]) stopMove(); };
    document.addEventListener('keydown', down);
    document.addEventListener('keyup', up);
    window.addEventListener('blur', stopMove);
    return () => { document.removeEventListener('keydown', down); document.removeEventListener('keyup', up); window.removeEventListener('blur', stopMove); stopMove(); };
  }, [active, startMove, stopMove, openHere]);
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moving || still) { bob.setValue(0); return undefined; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: false }),
      Animated.timing(bob, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [moving, still, bob]);
  const atStage = stages.find((it) => it.st.id === atId) ?? null;
  const tapNode = (st: StageBrief): void => {
    onActivate?.();
    if (st.id === atId) { onPick(st); return; }
    if (st.state === 'locked') { toast(st.lock_reason ?? 'Chặng này còn khóa.'); return; }
    toast(`Điều khiển Rồng Con đi theo vạch trắng tới “${st.title}” rồi bấm vào ô chặng nhé (phím mũi tên hoặc nút bên dưới bản đồ).`);
  };

  const chibiBox = (pt: { x: number; y: number }, wBox: number, hBox: number): { left: number; top: number } => ({
    left: Math.max(4, Math.min(mapW - wBox - 4, pt.x - wBox / 2)),
    top: Math.max(24, Math.min(mapH - hBox - 6, pt.y - hBox / 2)),
  });

  const guideArt = PART_GUIDE_ART[no] ?? PART_GUIDE_ART[1];
  const guestArt = PART_GUEST_ART[no] ?? PART_GUEST_ART[1];
  const mapCanvas = (
    <View style={{ width: mapW, height: mapH, position: 'relative', overflow: 'hidden' }}>
      <Image source={art.src} style={{ width: mapW, height: mapH }} resizeMode="cover" accessibilityLabel={`Bản đồ chiến dịch ${camp.title} (${tone.years})`} />
      {trails.length > 0 ? (
        <Svg width={mapW} height={mapH} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
          {trails.map((d, idx) => (
            <React.Fragment key={idx}>
              <SvgPath d={d} fill="none" stroke="rgba(44,24,8,0.48)" strokeWidth={9} strokeDasharray="1 15" strokeLinecap="round" />
              <SvgPath d={d} fill="none" stroke="#fff6d6" strokeWidth={4.5} strokeDasharray="1 15" strokeLinecap="round" />
            </React.Fragment>
          ))}
        </Svg>
      ) : null}
      {guestRaw ? (() => {
        const gh = Math.round(chibiH * 0.94);
        const gw = Math.round(chibiW * 0.94);
        const pos = chibiBox(guestRaw, gw, gh);
        return (
          <View pointerEvents="none" style={{ position: 'absolute', zIndex: 3, width: gw, height: gh, alignItems: 'center', justifyContent: 'flex-end', ...pos }}>
            <View style={{ position: 'absolute', bottom: 2, width: gw * 0.72, height: 12, borderRadius: 999, backgroundColor: 'rgba(26,16,6,0.34)' }} />
            <Image source={guestArt.src} style={{ width: gw, height: gh }} resizeMode="contain" accessibilityLabel={guestArt.label} />
          </View>
        );
      })() : null}
      {(PART_EXTRA_ART[no] ?? []).map((ex, i) => {
        const eh = Math.round(chibiH * 0.9), ew = Math.round(chibiW * 0.9);
        const pos = chibiBox({ x: ex.at[0] * mapW, y: ex.at[1] * mapH }, ew, eh);
        return (
          <View key={`rank-${i}`} pointerEvents="none" testID={`path-rank-${no}-${i + 1}`} style={{ position: 'absolute', zIndex: 3, width: ew, height: eh, alignItems: 'center', justifyContent: 'flex-end', ...pos }}>
            <View style={{ position: 'absolute', bottom: 2, width: ew * 0.72, height: 12, borderRadius: 999, backgroundColor: 'rgba(26,16,6,0.34)' }} />
            <Image source={ex.src} style={{ width: ew, height: eh }} resizeMode="contain" accessibilityLabel={ex.label} />
          </View>
        );
      })}
      {guidePos ? (() => {
        const pos = chibiBox(guidePos, chibiW, chibiH);
        return (
          <View pointerEvents="none" testID="path-guide" style={{ position: 'absolute', zIndex: 4, width: chibiW, height: chibiH, alignItems: 'center', justifyContent: 'flex-end', ...pos }}>
            <View style={{ position: 'absolute', bottom: 2, width: chibiW * 0.74, height: 13, borderRadius: 999, backgroundColor: 'rgba(26,16,6,0.38)' }} />
            <Image source={guideArt.src} style={{ width: chibiW, height: chibiH }} resizeMode="contain" accessibilityLabel={guideArt.label} />
          </View>
        );
      })() : null}
      {chests.map((it) => {
        const box = it.box;
        const ready = box.state === 'ready';
        const cSize = box.kind === 'part' ? 62 : 54;
        return (
          <Pressable key={box.key} onPress={() => onChest(box)} accessibilityRole="button" testID={`path-chest-${box.key}`}
            accessibilityLabel={`${box.kind === 'part' ? 'Hòm báu cuối phần' : `Hòm báu sau chặng ${box.after}`}: ${box.state === 'opened' ? 'đã mở' : ready ? `hòm bí ẩn, bấm để mở – phần thưởng lên tới ${box.max_gold ?? 100} vàng` : 'còn khóa'}`}
            style={({ pressed }) => ({
              position: 'absolute', zIndex: 4, left: it.x - cSize / 2, top: it.y - cSize / 2, width: cSize, height: cSize,
              alignItems: 'center', justifyContent: 'center', borderRadius: cSize / 2, opacity: pressed ? 0.85 : 1,
              backgroundColor: ready ? 'rgba(255,204,51,0.34)' : 'transparent',
              ...(ready && Platform.OS === 'web' ? { boxShadow: '0 0 18px 4px rgba(250,204,21,0.55)' } as object : {}),
            })}>
            <View pointerEvents="none" style={{ position: 'absolute', bottom: 5, width: cSize * 0.72, height: 10, borderRadius: 999, backgroundColor: 'rgba(26,16,6,0.32)' }} />
            {ready ? <Bounce><ChestArt size={cSize} state="ready" /></Bounce> : <ChestArt size={cSize - 2} state={box.state} />}
          </Pressable>
        );
      })}
      {route.pts.length ? (
        <Animated.View pointerEvents="none" testID="suu-nhi" accessibilityLabel={atStage ? `Rồng Con đang đứng ở chặng ${atStage.st.title}` : 'Rồng Con trên vạch đường'}
          style={{ position: 'absolute', left: 0, top: 0, zIndex: 6, width: kidW, height: kidH, alignItems: 'center', justifyContent: 'flex-end', transform: [{ translateX: kidXY.x }, { translateY: kidXY.y }] }}>
          {atStage && !moving ? (
            <View style={{ position: 'absolute', top: -34, left: -60, right: -60, alignItems: 'center' }}>
              <View style={{ backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 2, borderColor: tone.main, paddingHorizontal: 9, paddingVertical: 3, ...(Platform.OS === 'web' ? { boxShadow: '0 4px 12px rgba(24,14,6,0.35)' } as object : {}) }}>
                <Txt f="heavy" size={11.5} color={tone.text}>BẤM Ô CHẶNG ĐỂ VÀO</Txt>
              </View>
            </View>
          ) : null}
          <View style={{ position: 'absolute', bottom: 2, width: kidW * 0.74, height: 12, borderRadius: 999, backgroundColor: 'rgba(26,16,6,0.38)' }} />
          <Animated.View style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }, { scaleX: facing }] }}>
            <Image source={WALKER_ART} style={{ width: kidW, height: kidH }} resizeMode="contain" accessibilityLabel="Rồng Con" />
          </Animated.View>
        </Animated.View>
      ) : null}
      {stages.map((it) => {
        const st = it.st;
        const look = nodeLook(st, no);
        const current = st.id === currentId, picked = st.id === selectedId;
        const Icon = look.icon;
        const lblLeft = Math.max(8, Math.min(mapW - labelW - 8, it.x - labelW / 2)) - (it.x - nodeSize / 2);
        return (
          <View key={st.id} pointerEvents="box-none" style={{ position: 'absolute', left: it.x - nodeSize / 2, top: it.y - nodeSize / 2, width: nodeSize, height: nodeSize, alignItems: 'center', zIndex: current || picked ? 7 : 5 }}>
            {current || picked ? (
              <View pointerEvents="none" style={{ position: 'absolute', top: -8, left: -8, width: nodeSize + 16, height: nodeSize + 21, borderRadius: (nodeSize + 16) / 2, borderWidth: 4, borderColor: picked ? '#f6c445' : '#ffffff', backgroundColor: 'rgba(255,255,255,0.2)' }} />
            ) : null}
            {current ? (
              <View pointerEvents="none" style={{ position: 'absolute', top: -52, left: -50, right: -50, alignItems: 'center' }}>
                <Bounce>
                  <View style={{ alignItems: 'center' }}>
                    <View style={{ backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 2, borderColor: tone.main, paddingHorizontal: 11, paddingVertical: 3, ...(Platform.OS === 'web' ? { boxShadow: '0 4px 12px rgba(24,14,6,0.35)' } as object : {}) }}>
                      <Txt f="heavy" size={12} color={tone.text} style={{ letterSpacing: 0.9 }}>{st.state === 'learning' ? 'HỌC TIẾP' : st.state === 'review' ? 'ÔN LẠI' : 'BẮT ĐẦU'}</Txt>
                    </View>
                    <View style={{ width: 10, height: 10, backgroundColor: '#ffffff', borderRightWidth: 2, borderBottomWidth: 2, borderColor: tone.main, transform: [{ rotate: '45deg' }], marginTop: -6 }} />
                  </View>
                </Bounce>
              </View>
            ) : null}
            <Pressable testID={`path-node-${st.code}`} accessibilityRole="button" onPress={() => tapNode(st)}
              accessibilityLabel={`Chặng ${st.order}: ${st.title}, ${st.date_label}. ${STATE[st.state].label}${st.stars ? `, ${st.stars} sao` : ''}${st.lock_reason ? `. ${st.lock_reason}` : ''}${st.id === atId ? '. Rồng Con đang đứng đây, bấm để vào' : '. Đưa Rồng Con tới đây để vào'}`}
              style={{ width: nodeSize, height: nodeSize + 5 }}>
              {({ pressed }) => (
                <>
                  <View style={{ position: 'absolute', top: 5, left: 0, width: nodeSize, height: nodeSize, borderRadius: nodeSize / 2, backgroundColor: look.edge, ...(Platform.OS === 'web' ? { boxShadow: '0 6px 14px rgba(28,16,6,0.42)' } as object : {}) }} />
                  <View style={{ position: 'absolute', top: pressed ? 4 : 0, left: 0, width: nodeSize, height: nodeSize, borderRadius: nodeSize / 2, backgroundColor: look.face, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#ffffff' }}>
                    <Icon size={Math.round(nodeSize * 0.44)} color={look.fg} strokeWidth={2.7} />
                  </View>
                </>
              )}
            </Pressable>
            <View pointerEvents="none" style={{ position: 'absolute', top: nodeSize + 7, left: lblLeft, width: labelW, backgroundColor: 'rgba(255,252,244,0.96)', borderRadius: 11, borderWidth: 2, borderColor: current ? tone.main : '#7c5a2b', paddingHorizontal: 8, paddingVertical: 3, alignItems: 'center', ...(Platform.OS === 'web' ? { boxShadow: '0 3px 10px rgba(28,16,6,0.34)' } as object : {}) }}>
              <Txt f="heavy" size={12} color={st.state === 'locked' ? '#5c4b34' : S.ink} numberOfLines={2} center style={{ lineHeight: 15 }}>{st.order}. {st.title}</Txt>
              {st.stars > 0 ? <StarRow n={st.stars} size={12} /> : <Txt size={10} color={S.muted} numberOfLines={1}>{st.date_label}</Txt>}
            </View>
          </View>
        );
      })}
    </View>
  );

  return (
    <View style={{ gap: 12 }} testID={`path-part-${no}`} onLayout={onLayoutPart ? (e) => onLayoutPart(e.nativeEvent.layout.y, e.nativeEvent.layout.height) : undefined}>
      <View testID={`path-unit-${no}`} style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: tone.main, borderBottomWidth: 6, borderBottomColor: PART_EDGE[no] }}>
        <DrumSun size={240} color="#ffffff" opacity={0.16} style={{ position: 'absolute', right: -70, top: -90 }} />
        <View style={{ padding: 16, paddingLeft: 18, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, minWidth: 210, gap: 3 }}>
            <Txt f="heavy" size={12} color="#ffe9c2" style={{ letterSpacing: 1.6 }}>PHẦN {no} · {tone.years}{camp.completed ? ' · ĐÃ CHINH PHỤC' : ''}</Txt>
            <Txt f="heavy" size={21} color="#ffffff" accessibilityRole="header" style={{ lineHeight: 27 }}>{camp.title}</Txt>
            <Txt f="semibold" size={13} color="#fff4e2">{camp.done}/{camp.stages} chặng · {camp.stars}/{camp.max_stars} sao{!camp.available ? ' · mở khi xong phần trước' : ''}</Txt>
          </View>
        </View>
      </View>
      {!view ? <LoadState loading={loading} error={error} onRetry={onRetry} /> : (
        <View onLayout={(e) => setBoxW(e.nativeEvent.layout.width)} onTouchStart={onActivate} style={{ borderRadius: 24, overflow: 'hidden', borderWidth: 3, borderBottomWidth: 6, borderColor: active ? tone.main : '#c8a566', backgroundColor: '#2d4a1e' }}>
          {mapW > 0 ? (scrolls
            ? <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator scrollEventThrottle={16} onScroll={(e) => { scrollX.current = e.nativeEvent.contentOffset.x; }}>{mapCanvas}</ScrollView>
            : mapCanvas) : <View style={{ height: 420 }} />}
          {mapW > 0 && route.pts.length ? (
            <View testID={`suu-pad-${no}`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 10, backgroundColor: '#f8ecd6', borderTopWidth: 2, borderTopColor: '#c8a566' }}>
              <Image source={WALKER_ART} style={{ width: 44, height: 44 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {([['left', [-1, 0], ChevronLeft, 'Rồng Con đi sang trái'], ['up', [0, -1], ChevronUp, 'Rồng Con đi lên'], ['down', [0, 1], ChevronDown, 'Rồng Con đi xuống'], ['right', [1, 0], ChevronRight, 'Rồng Con đi sang phải']] as const).map(([key, dir, Icon, label]) => (
                  <Pressable key={key} testID={`suu-${key}-${no}`} accessibilityRole="button" accessibilityLabel={label}
                    onPressIn={() => startMove([dir[0], dir[1]])} onPressOut={stopMove}
                    style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? tone.main : '#ffffff', borderWidth: 2, borderBottomWidth: 4, borderColor: pressed ? PART_EDGE[no] : '#c8a566' })}>
                    {({ pressed }) => <Icon size={24} color={pressed ? '#ffffff' : '#5c4b34'} strokeWidth={2.8} />}
                  </Pressable>
                ))}
              </View>
              <View style={{ flex: 1, minWidth: 150, gap: 2 }} accessibilityLiveRegion="polite">
                <Txt f="bold" size={13} color={S.ink} numberOfLines={2}>{atStage ? `Đang ở: ${atStage.st.order}. ${atStage.st.title}` : 'Rồng Con đang đi trên vạch trắng'}</Txt>
                <Txt size={11.5} color={S.muted}>{Platform.OS === 'web' ? 'Giữ phím mũi tên hoặc nút để đi; tới ô chặng thì bấm ô (Enter)' : 'Giữ nút để đi; tới ô chặng thì bấm ô để vào'}</Txt>
              </View>
              <GameButton title="Vào chặng" icon={Play} size="sm" disabled={!atStage} onPress={openHere} testID={`suu-enter-${no}`} />
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
};

// ---------------------------------------------------------------------- 1. trang chủ: sảnh Hành trình Đông A (trang cuộn dọc)
/**
 * Trang chủ học sinh, mở sau khi em chọn lớp ở danh sách lớp. 23/11/2026 ("Sắc Việt"):
 * lộ trình kiểu trò chơi học tập của cả ba phần (13 chặng) cạnh cột nhiệm vụ / giải đấu bên phải;
 * bấm chặng mở bảng thông tin chặng ngay trên trang. Mọi số liệu lấy từ máy chủ.
 */
export const HomeScreen: React.FC<{ session: Session; nav: SagaNav; loading: boolean; error: string | null; cls: MyClass | null; onLeave: () => void }> = ({ session, nav, loading, error }) => {
  const toast = useToast();
  const { width } = useWindowDimensions();
  const wide = width >= 1180;
  const home = nav.home;
  const hud = home?.hud ?? null;
  const next = home?.next ?? null;
  const level = hud?.level ?? null;
  const p1 = useLoad<CampaignView>(session, (t) => saga.campaign(t, 1), []);
  const p2 = useLoad<CampaignView>(session, (t) => saga.campaign(t, 2), []);
  const p3 = useLoad<CampaignView>(session, (t) => saga.campaign(t, 3), []);
  const parts = [p1, p2, p3];
  const [sheet, setSheet] = useState<{ id: number; no: number } | null>(null);
  const [opening, setOpening] = useState<{ box: SagaChest; part: number } | null>(null);
  const [activeNo, setActiveNo] = useState<number>(next?.campaign_no ?? 1);

  const onChest = (box: SagaChest, part: number): void => {
    if (box.state === 'opened') { toast('Em đã mở hòm báu này rồi.'); return; }
    if (box.state === 'locked') { toast(box.kind === 'part' ? 'Hoàn thành mọi chặng của phần này để mở hòm báu cuối phần.' : `Hoàn thành chặng ${box.after} để mở hòm báu này.`); return; }
    setOpening({ box, part });
  };

  // cột bên phải: dải chỉ số, cấp độ, giải đấu tuần, nhiệm vụ hằng ngày có hòm báu, ôn tập, kỳ thi
  const rail = home && hud && level ? <View style={{ width: wide ? 340 : '100%' }}><SagaRail session={session} nav={nav} wide={wide} /></View> : null;
  const units = home ? (
    <View style={{ gap: 18, flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0 }} testID="home-units">
      <HallTitle eyebrow="LỘ TRÌNH HÀNH TRÌNH" ink="Ba chiến dịch," red={`${home.totals.stages} chặng khám phá`} />
      <View style={{ gap: 26 }} testID="duo-path">
        {parts.map((p, i) => (
          <PathPart key={i + 1} no={i + 1} camp={home.campaigns.find((x) => x.campaign_no === i + 1) ?? null} view={p.data} loading={p.loading} error={p.error} onRetry={p.reload}
            currentId={next && next.campaign_no === i + 1 ? next.stage_id : null} selectedId={sheet?.id ?? null}
            onPick={(st) => setSheet({ id: st.id, no: i + 1 })} onChest={(box) => onChest(box, i + 1)} active={activeNo === i + 1} onActivate={() => setActiveNo(i + 1)} />
        ))}
      </View>
      <BlockCard pad={18} color="#cfe6c4" bg={S.greenSoft} style={{ gap: 12 }}>
        <Txt f="heavy" size={17} color={S.ink}>Đổi gió một chút?</Txt>
        <Txt size={15} color={S.muted}>Luyện trí nhớ, làm nhiệm vụ hoặc khám phá bộ thẻ của em.</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
          <GameButton title="Ôn tập" icon={RotateCcw} tone="paper" onPress={() => nav.go('cau-hoi')} />
          <GameButton title="Nhiệm vụ" icon={Target} tone="paper" onPress={() => nav.go('nhiem-vu')} />
          <GameButton title="Bộ thẻ" icon={Award} tone="paper" onPress={() => nav.go('bo-the')} />
        </View>
      </BlockCard>
    </View>
  ) : null;
  return (
    <SagaPage testID="saga-home" max={1320}>
      {!home || !hud || !level ? <LoadState loading={loading} error={error} onRetry={nav.refresh} /> : (
        <>
          {width < 560 ? <LearnerStats home={home} compact /> : null}
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: 24, alignItems: 'flex-start' }}>
            {units}{rail}
          </View>
          <Txt size={12} color={HALL.muted} center style={{ lineHeight: 18 }}>
            © 2026 · Bản quyền thuộc quản lý Đông A
          </Txt>
        </>
      )}
      {sheet ? <StageSheet session={session} nav={nav} stageId={sheet.id} campaignNo={sheet.no} onClose={() => setSheet(null)} /> : null}
      {opening ? (
        <ChestOpening session={session} chest={opening.box} look={nav.home?.look} open={() => saga.openChest(session.token, opening.box.key)}
          onClose={(opened) => { const part = opening.part; setOpening(null); if (opened) { parts[part - 1].reload(); nav.refresh(); } }} />
      ) : null}
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- 2. màn lộ trình chiến dịch (cuộn tới phần đang chọn)
/** Nảy nhẹ lên xuống (hòm báu đang chờ mở); đứng yên khi bật giảm chuyển động */
const Bounce: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    let a: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live || reduce) return;
      a = Animated.loop(Animated.sequence([Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: false }),
        Animated.timing(v, { toValue: 0, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: false }), Animated.delay(900)]));
      a.start();
    }).catch(() => undefined);
    return () => { live = false; a?.stop(); };
  }, [v]);
  return <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>{children}</Animated.View>;
};

/**
 * Trang Lộ trình Hành trình: hiển thị 3 phần kháng chiến (1258, 1285, 1287–1288) và tự cuộn tới phần đang chọn.
 * Bấm chặng mở bảng thông tin chặng; bấm hòm báu mở rương thưởng. Đã bỏ nút chuyển bản đồ phụ ở cả 3 phần theo yêu cầu.
 */
export const CampaignScreen: React.FC<{ session: Session; nav: SagaNav; no: number }> = ({ session, nav, no }) => {
  const toast = useToast();
  const p1 = useLoad<CampaignView>(session, (t) => saga.campaign(t, 1), []);
  const p2 = useLoad<CampaignView>(session, (t) => saga.campaign(t, 2), []);
  const p3 = useLoad<CampaignView>(session, (t) => saga.campaign(t, 3), []);
  // hòm báu: còn khóa / đã mở thì báo; sẵn sàng thì mở màn mở rương – chạm vào hòm mới gọi máy chủ (máy chủ tung độ hiếm, trao thưởng một lần)
  const [opening, setOpening] = useState<{ box: SagaChest; part: number } | null>(null);
  const onChest = (box: SagaChest, part: number): void => {
    if (box.state === 'opened') { toast('Em đã mở hòm báu này rồi.'); return; }
    if (box.state === 'locked') { toast(box.kind === 'part' ? 'Hoàn thành mọi chặng của phần này để mở hòm báu cuối phần.' : `Hoàn thành chặng ${box.after} để mở hòm báu này.`); return; }
    setOpening({ box, part });
  };
  const parts = [p1, p2, p3];
  const next = nav.home?.next ?? null;
  const [activeNo, setActiveNo] = useState<number>(no);
  useEffect(() => { setActiveNo(no); }, [no]);
  const open = nav.route.s !== null && nav.route.v === null ? nav.route.s : null;
  const openNo = open === null ? no : (parts.findIndex((p) => p.data?.stages.some((st) => st.id === open)) + 1 || no);
  const pick = (st: StageBrief): void => nav.go('chien-dich', { c: no, s: st.id, v: null }, 'params');
  const sum = (k: 'done' | 'stages' | 'stars' | 'max_stars') => parts.reduce((n, p) => n + (p.data?.totals[k] ?? 0), 0);
  // cuộn tới phần đang chọn
  const scroll = useRef<ScrollViewInstance | null>(null);
  const lay = useRef<Record<number, { y: number; h: number }>>({});
  const shown = useRef<number | null>(null);
  const settle = useRef(0);
  const target = useRef(no);
  target.current = no;
  const loaded = parts.every((p) => p.data || p.error);
  const jump = useCallback((animated: boolean) => {
    const n = target.current, first = lay.current[1];
    if (!first) return;
    let y = first.y;
    for (let k = 1; k < n; k += 1) { const sec = lay.current[k]; if (!sec) return; y += sec.h + 16; }
    scroll.current?.scrollTo({ y: n === 1 ? 0 : Math.max(0, y - 8), animated });
  }, []);
  useEffect(() => {
    if (!loaded || shown.current === no) return undefined;
    const animated = shown.current !== null;
    shown.current = no;
    settle.current = Date.now() + 2000;
    const t = setTimeout(() => jump(animated), 120);
    return () => clearTimeout(t);
  }, [loaded, no, jump]);
  const onLayoutPart = (n: number, y: number, h: number): void => {
    lay.current[n] = { y, h };
    if (shown.current !== null && Date.now() < settle.current) jump(false);
  };
  return (
    <SagaPage testID="saga-campaign" max={1180} scrollRef={scroll}>
      <SagaHeader title="Lộ trình Hành trình" subtitle={loaded ? `Ba lần kháng chiến chống quân Mông – Nguyên · đã xong ${sum('done')}/${sum('stages')} chặng · ${sum('stars')}/${sum('max_stars')} sao` : 'Ba lần kháng chiến chống quân Mông – Nguyên (1258, 1285, 1287–1288)'}
        back={{ label: 'Chiến dịch', hint: 'Về ba phần của Hành trình', onPress: () => nav.back('chien-dich', { c: null, s: null, v: null }) }}
        actions={next ? <Btn icon={Play} title={`${next.state === 'learning' ? 'Học tiếp' : 'Bắt đầu'}: ${next.title}`} tone="son" size="sm" onPress={() => nav.go('chien-dich', { c: next.campaign_no, s: next.stage_id, v: null }, 'params')} testID="unit-continue" /> : undefined} />
      <Segmented<number> label="Chọn phần" value={no} onChange={(n) => nav.go('chien-dich', { c: n, s: null, v: null }, 'params')}
        options={[1, 2, 3].map((n) => ({ value: n, label: `Phần ${n} · ${TONE[n].years}` }))} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        {(Object.keys(STATE) as Array<keyof typeof STATE>).map((k) => <StateChip key={k} state={k} />)}
      </View>
      {parts.map((p, i) => (
        <PathPart key={i + 1} no={i + 1} camp={nav.home?.campaigns.find((x) => x.campaign_no === i + 1) ?? null} view={p.data} loading={p.loading} error={p.error} onRetry={p.reload}
          currentId={next && next.campaign_no === i + 1 ? next.stage_id : null} selectedId={open} onPick={pick} onChest={(box) => onChest(box, i + 1)}
          onLayoutPart={(y, h) => onLayoutPart(i + 1, y, h)} active={activeNo === i + 1} onActivate={() => setActiveNo(i + 1)} />
      ))}
      {open !== null ? <StageSheet session={session} nav={nav} stageId={open} campaignNo={openNo} /> : null}
      {opening ? (
        <ChestOpening session={session} chest={opening.box} look={nav.home?.look} open={() => saga.openChest(session.token, opening.box.key)}
          onClose={(opened) => { const part = opening.part; setOpening(null); if (opened) { [p1, p2, p3][part - 1].reload(); nav.refresh(); } }} />
      ) : null}
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- 3. bảng thông tin chặng (Quân lệnh · 5 bước)
const STAGE_STEPS: ReadonlyArray<{ key: 'order' | 'lesson' | 'practice' | 'battle' | 'summary'; n: number; title: string; icon: IconType; v: SagaStep | null }> = [
  { key: 'order', n: 1, title: 'Quân lệnh', icon: ScrollText, v: 'lenh' },
  { key: 'lesson', n: 2, title: 'Học thẻ Binh thư', icon: MapIcon, v: 'hoc' },
  { key: 'practice', n: 3, title: 'Hội đồng quân sự', icon: Users, v: 'luyen' },
  { key: 'battle', n: 4, title: 'Xuất trận', icon: Swords, v: 'tran' },
  { key: 'summary', n: 5, title: 'Sử quan tổng kết', icon: BookOpen, v: 'tong-ket' },
];

const StageSheet: React.FC<{ session: Session; nav: SagaNav; stageId: number; campaignNo: number; onClose?: () => void }> = ({ session, nav, stageId, campaignNo, onClose }) => {
  const { c } = useTheme();
  const data = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const d = data.data;
  const close = (): void => (onClose ? onClose() : nav.go('chien-dich', { c: campaignNo, s: null, v: null }, 'params'));
  const open = (v: SagaStep): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v });
  const locked = d?.state === 'locked';
  const next = d?.steps.next ?? null;
  const worldState: StepState = d?.steps.world ?? d?.steps.explore ?? 'none';
  const loreTotal = d?.lore?.total ?? d?.cards_count ?? 0;
  const loreHave = d?.lore?.have ?? (d?.steps.lesson === 'done' ? loreTotal : 0);

  const topDownChapter = d ? chapterForStageCode(d.code, campaignNo) : null;

  const stepState = (k: (typeof STAGE_STEPS)[number]['key']): StepState => {
    if (!d) return 'locked';
    if (k === 'order') return d.steps.order ?? (locked ? 'locked' : 'ready');
    if (k === 'summary') return d.steps.summary ?? (d.completed_at ? 'done' : 'locked');
    // Chặng không có trận bắt buộc cũ vẫn mở khóa Chiến dịch 2D Top-Down tương ứng sau khi mở chặng
    if (k === 'battle' && d.steps.battle === 'none') return locked ? 'locked' : 'ready';
    return d.steps[k];
  };

  const stepNote = (k: (typeof STAGE_STEPS)[number]['key']): string => {
    if (!d) return '';
    switch (k) {
      case 'order': return `Sửu Nhi kể nguồn gốc · nhận lệnh · câu ${Math.min(d.quan_lenh?.casts.length ?? 0, d.quan_lenh?.total ?? 3)}/${d.quan_lenh?.total ?? 3} gợi ý cho Hội đồng`;
      case 'lesson': return `Lật ${loreTotal} thẻ ghi nhớ (đã nhớ ${loreHave})`;
      case 'practice': return `Đúng đủ ${d.council?.target ?? 6} câu · mỗi câu ${d.council?.limit_s ?? 10} giây · sai thì có câu mới${d.practice.tries ? ` · chính xác tốt nhất ${d.practice.best}%` : ''}`;
      case 'battle': {
        const chText = topDownChapter ? `${topDownChapter.title} · Game 2D Top-Down & Sổ Tay Sử Việt` : 'Chiến dịch 2D Top-Down';
        return d.battle ? `${chText}${d.battle.won ? ` · ${d.battle.stars} sao` : ''}` : `${chText} (tự chọn)`;
      }
      default: return d.completed_at ? 'Xem lại so sánh với lịch sử và lời nhận xét' : 'So sánh lựa chọn của em với lịch sử';
    }
  };

  const ctaInfo: { title: string; v: SagaStep } | null = !d || locked ? null
    : next === 'order' ? { title: 'Nhận quân lệnh', v: 'lenh' }
    : next === 'lesson' ? { title: 'Vào bước 2: Học thẻ', v: 'hoc' }
    : next === 'practice' ? { title: 'Vào bước 3: Hội đồng quân sự', v: 'luyen' }
    : next === 'battle' ? { title: 'Vào bước 4: Xuất trận', v: 'tran' }
    : { title: 'Xem Sử quan tổng kết', v: 'tong-ket' };

  const cta = ctaInfo
    ? <Btn title={ctaInfo.title} iconRight={ChevronRight} tone="son" full onPress={() => open(ctaInfo.v)} testID="stage-cta" />
    : undefined;

  return (
    <Sheet open onClose={close} wide title={d ? d.title : 'Chặng'} subtitle={d ? `${d.place} · ${d.date_label}` : undefined} footer={cta}>
      {!d ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <View style={{ gap: 14 }} testID="stage-sheet">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <StateChip state={d.state} />
            <Chip text={KIND_TEXT[d.kind] ?? d.kind} icon={stageIcon(d.icon)} bg={c.adminCanvas} fg={c.muc2} />
            {d.stars > 0 ? <StarRow n={d.stars} /> : null}
          </View>
          <Txt size={14.5} style={{ lineHeight: 21 }}>{d.summary}</Txt>
          {d.lock_reason ? (
            <Inset style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Lock size={18} color={c.muc2} /><Txt f="semibold" size={14} style={{ flex: 1 }} accessibilityRole="alert">{d.lock_reason}</Txt>
            </Inset>
          ) : null}

          <View style={{ gap: 6 }}>
            <BlockTitle title="Sau chặng này em sẽ" />
            {d.objectives.map((o) => (
              <View key={o.id} style={{ flexDirection: 'row', gap: 8 }}><Target size={15} color={c.son} style={{ marginTop: 3 }} /><Txt size={14} style={{ flex: 1, lineHeight: 20 }}>{o.text}</Txt></View>
            ))}
          </View>

          <View testID="order-steps" style={{ backgroundColor: '#fffdf8', borderRadius: 16, borderWidth: 1, borderColor: '#e6decb', padding: 14, gap: 10 }}>
            <Txt f="bold" size={15} color={c.logoInk}>Năm bước của chặng</Txt>
            {STAGE_STEPS.map((r) => {
              const s = stepState(r.key);
              if (s === 'none') return null;
              const isNow = !locked && ((next === 'order' && r.key === 'order') || (next === 'lesson' && r.key === 'lesson') || (next === 'practice' && r.key === 'practice') || (next === 'battle' && r.key === 'battle') || ((next === 'summary' || next === 'replay') && r.key === 'summary'));
              const can = !locked && s !== 'locked' && r.v !== null && (r.key !== 'summary' || s === 'done');
              const Icon = r.icon;
              return (
                <Pressable key={r.key} disabled={!can} onPress={() => { if (r.v) open(r.v); }} accessibilityRole="button" testID={`step-${r.key}`}
                  accessibilityLabel={`Bước ${r.n}, ${r.title}: ${s === 'done' ? 'đã xong' : s === 'ready' ? 'sẵn sàng' : 'chưa mở'}. ${stepNote(r.key)}`}
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11, borderRadius: 12,
                    borderWidth: isNow ? 2 : 1, borderColor: isNow ? c.son : '#e6decb',
                    backgroundColor: s === 'locked' ? '#f3ede1' : '#fffdf9',
                    opacity: pressed && can ? 0.86 : 1,
                  })}>
                  <View style={{
                    width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: s === 'done' ? '#e1f2e6' : isNow ? c.son : '#ebe3d3',
                  }}>
                    {s === 'done'
                      ? <Check size={18} color="#1f7a3e" strokeWidth={3} />
                      : s === 'locked'
                        ? <Lock size={16} color="#8a7c6a" />
                        : <Icon size={18} color={isNow ? '#ffffff' : c.muc2} />}
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                    <Txt f="bold" size={14.5} color={s === 'locked' ? '#6d6050' : c.logoInk}>{r.n}. {r.title}</Txt>
                    <Txt size={12.5} color={c.muc2}>{stepNote(r.key)}</Txt>
                  </View>
                  {can ? <ChevronRight size={17} color={c.muc2} /> : null}
                </Pressable>
              );
            })}
            {worldState !== 'none' ? (
              <Pressable disabled={locked || worldState === 'locked'} onPress={() => open('kham-pha')} accessibilityRole="button" testID="step-world"
                accessibilityLabel={`Khám phá thêm (3D, không bắt buộc): ${worldState === 'done' ? 'đã khám phá' : worldState === 'ready' ? 'sẵn sàng' : 'mở sau khi qua Hội đồng quân sự'}`}
                style={({ pressed }) => ({
                  flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11, borderRadius: 12,
                  borderWidth: 1, borderStyle: 'dashed', borderColor: '#d3c8b4',
                  backgroundColor: worldState === 'locked' ? '#f9f5ec' : '#fffdf9',
                  opacity: pressed && worldState !== 'locked' ? 0.86 : 1,
                })}>
                <View style={{ width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e6eff2' }}>
                  <Box size={18} color="#3b6b7c" />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                  <Txt f="bold" size={14.5} color={worldState === 'locked' ? '#5c5247' : c.logoInk}>Khám phá thêm (3D, không bắt buộc)</Txt>
                  <Txt size={12.5} color={c.muc2}>
                    {worldState === 'locked' ? 'Mở sau khi qua Hội đồng quân sự' : worldState === 'done' ? 'Đã khám phá · +20 KN' : 'Dạo bối cảnh của chặng cùng lớp · +20 KN'}
                  </Txt>
                </View>
                {!locked && worldState !== 'locked' ? <ChevronRight size={17} color={c.muc2} /> : null}
              </Pressable>
            ) : null}
          </View>

          <View testID="order-rewards" style={{ backgroundColor: '#f3ede1', borderRadius: 16, borderWidth: 1, borderColor: '#e6decb', padding: 14, gap: 10 }}>
            <Txt f="bold" size={14.5} color={c.logoInk}>Phần thưởng lần đầu</Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <View style={{ backgroundColor: '#faede8', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                <Txt f="bold" size={12.5} color={c.son}>+{d.rewards.xp} KN</Txt>
              </View>
              <View style={{ backgroundColor: '#fbf1d7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                <Txt f="bold" size={12.5} color="#8a5a00">+{d.rewards.gold} vàng</Txt>
              </View>
              {d.rewards.has_badge ? <Chip text="Huy hiệu" icon={Award} bg={c.sonNhat} fg={c.sonChu} /> : null}
            </View>
            {d.rewards.card ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Portrait code={d.rewards.card.portrait} size={48} locked={Boolean(d.rewards.card.hidden)} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt f="bold" size={14} color={c.logoInk}>Thẻ nhân vật: {d.rewards.card.name}</Txt>
                  <Txt size={12.5} color={c.muc2}>{RARITY[d.rewards.card.rarity]?.label ?? ''} · {d.rewards.card.hidden ? 'xong chặng để mở' : d.rewards.card.title}</Txt>
                </View>
              </View>
            ) : null}
            {d.unlocks_next ? <Txt size={13} color={c.muc2}>Xong chặng mở: {d.unlocks_next.title}</Txt> : null}
          </View>

          {d.completed_at && d.review_due > 0 ? (
            <Btn title={`Ôn ${d.review_due} câu đã sai`} icon={RotateCcw} tone="giay" size="sm" onPress={() => nav.go('cau-hoi', { c: null, s: null, v: null })} testID="replay-review" style={{ alignSelf: 'flex-start' }} />
          ) : null}
        </View>
      )}
    </Sheet>
  );
};
