/**
 * Hành trình Đông A – các màn mở đầu của vòng chơi:
 *   1. "Học" (16/11/2026): danh sách lớp trước (StudentClasses), vào lớp rồi mới tới lộ trình ba phần theo ba cuộc kháng chiến 1258, 1285, 1287–1288,
 *      cột cấp độ – chuỗi ngày – vàng, nhiệm vụ hôm nay.
 *   2. Lộ trình chiến dịch: ba phần nối nhau khi cuộn, mỗi phần đặt các chặng, hòm báu và nhân vật chibi trên tranh minh họa chiến dịch.
 *   3. Bảng thông tin chặng (12/12/2026): phần chính là trọng tâm em sẽ học (mục tiêu kèm thẻ kiến thức), bốn bước gọn, lý do còn khóa, phần thưởng và nút vào bước tiếp theo.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, ScrollView, View, useWindowDimensions, type ImageSourcePropType, type ScrollViewInstance } from 'react-native';
import Svg, { Path as SvgPath } from 'react-native-svg';
import { Award, BookOpen, CalendarDays, Check, ChevronLeft, ChevronRight, GalleryHorizontalEnd, Lightbulb, Lock, MapPin, Play, Route, Swords, Target, UserRound } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import * as authApi from '@/api/authApi';
import type { Session } from '@/components/auth';
import { Loop } from '@/components/motion';
import {
  KIND_TEXT, LoadState, Portrait, RARITY, STATE, SagaHeader, SagaPage, StarRow, TONE, TOUCH, stageIcon, useLoad, type SagaNav, type SagaStep,
} from '@/components/portal/SagaKit';
import { ChestArt, SagaRail } from '@/components/portal/SagaRail';
import { STAGE_STEPS, stageStepState, stageStepView, type StageStepNo } from '@/components/portal/SagaSteps';
import { ChestOpening } from '@/components/portal/SagaChest';
import { BlockCard, GameButton, LearnerStats, STUDENT as S } from '@/components/portal/StudentDesign';
import { DrumSun } from '@/components/portal/StudentArt';
import { HALL_ART } from '@/components/portal/HallMedia';
import { HallTitle } from '@/components/portal/StudentHall';
import { RANKS, scholarRank } from '@/lib/scholar-rank';
import { chapterForStageCode } from '@/lib/topdown-chapters';
import { boxAt, freeSpot, lineCount, textWidth, touches, weigh, type Box } from '@/lib/map-spots';
import { STAGE_SPOT } from '@/constants/campaigns';
import { AVATAR_ART } from '@/components/portal/StudentPackMedia';
import { useReduceMotion } from '@/hooks/use-motion';
import { Btn, Chip, Inset, Segmented, Sheet, Txt, useToast } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import type { IconType } from '@/types/game';
import type { CampaignView, SagaCampaign, SagaChest, StageBrief, StageDetail } from '@/types/saga';

const StateChip: React.FC<{ state: StageBrief['state'] }> = ({ state }) => {
  const st = STATE[state];
  return <Chip text={st.label} icon={st.icon} bg={st.soft} fg={st.text} />;
};

type MyClass = Awaited<ReturnType<typeof authApi.myClasses>>[number];

// ---------------------------------------------------------------------- lộ trình kiểu trò chơi học tập (23/11/2026, "Sắc Việt")
/**
 * Lộ trình Sắc Việt: mỗi phần là một dải tiêu đề màu (tên cuộc kháng chiến, tiến độ chặng và sao)
 * và lộ trình minh họa qua các chặng – nút tròn khối theo trạng thái (vàng: đã xong, màu của phần: đang mở, be: còn khóa), hòm báu nằm giữa
 * hai chặng, bóng chữ "BẮT ĐẦU / HỌC TIẾP", Rồng Con em điều khiển và các nhân vật danh hiệu em đã nhận (RANK_ON_MAP).
 * Trạng thái, sao, hòm do máy chủ trả về; bấm chặng mở bảng thông tin chặng ngay trên trang.
 */
/** Viền đáy dải tiêu đề phần (màu đậm của TONE: tán cây, sông, thảm đỏ) */
const PART_EDGE: Record<number, string> = { 1: '#1f4a26', 2: '#1c5d7a', 3: '#8a1b12' };
/**
 * Năm nhân vật chibi (tách nền từ bộ 5 bậc danh hiệu) nhận dần theo tiến độ – tối 30/11/2026, người dùng: "chia mỗi nơi học đến đâu mới
 * được nhận, chứ không phải cố định 5 nhân vật chung 1 bản đồ". Mỗi nhân vật đứng ở nơi em đạt bậc đó và chỉ hiện khi đã đạt (thang danh hiệu
 * lib/scholar-rank.ts, tính từ số phần đã xong và số sao máy chủ trả về): Học trò ở chặng đầu Phần 1 ngay từ đầu; Học trò chăm chỉ ở bờ sông giữa Phù Lỗ và Đông Bộ Đầu khi
 * xong Phần 1; Học trò giỏi trên bản đồ Phần 2 khi xong Phần 2; Học trò xuất sắc gần Bạch Đằng khi xong Phần 3; Trạng nguyên về Thăng Long khi đủ sao cả ba phần.
 * Chỗ đứng (tỉ lệ 0..1) không trùng ô chặng, nhãn chặng, hòm báu hay khung chú thích. Rồng Con em điều khiển là nhân vật riêng, đi trên vạch trắng.
 * Sau đó cùng đêm (người dùng: "cũng phải có hiện diện trên bản đồ để có động lực chơi"): nhân vật chưa nhận vẫn đứng sẵn ở chỗ của mình nhưng mờ xám,
 * có ổ khóa và điều kiện nhận; nhân vật kế tiếp em sắp nhận nảy nhẹ với nhãn "Sắp nhận"; đã nhận thì đủ màu, nhãn "Đã nhận".
 */
const RANK_ON_MAP: ReadonlyArray<{ level: number; part: number; key: string; name: string; src: ImageSourcePropType; at: [number, number]; when: string; short: string }> = ([
  [1, HALL_ART.chibiHocTroNam, [0.75, 0.24], 'bắt đầu hành trình', 'Bắt đầu'],
  [1, HALL_ART.chibiThaiHocNu, [0.95, 0.38], 'hoàn thành Phần 1 · 1258', 'Xong Phần 1'],
  [2, HALL_ART.chibiThamHoaNu, [0.18, 0.71], 'hoàn thành Phần 2 · 1285', 'Xong Phần 2'],
  [3, HALL_ART.chibiBangNhanNam, [0.47, 0.86], 'hoàn thành Phần 3 · 1287–1288', 'Xong Phần 3'],
  [3, HALL_ART.chibiTrangNguyenNu, [0.28, 0.71], 'đạt đủ sao ở cả ba phần', 'Đủ sao 3 phần'],
] as ReadonlyArray<[number, ImageSourcePropType, [number, number], string, string]>).map(([part, src, at, when, short], level) => ({ level, part, key: RANKS[level].key, name: RANKS[level].name, src, at, when, short }));
/** 3 bản đồ minh họa chiến dịch cho lộ trình học tập (Phần 1: 1258, Phần 2: 1285, Phần 3: 1287–1288) */
const PATH_MAP: Record<number, { src: ImageSourcePropType; w: number; h: number }> = {
  1: { src: HALL_ART.map1, w: 1024, h: 717 },
  2: { src: HALL_ART.map2, w: 691, h: 1024 },
  3: { src: HALL_ART.map3, w: 1024, h: 766 },
};
/**
 * Mép dưới dải tên phần vẽ sẵn ở đầu mỗi bản đồ ("KHÁNG CHIẾN LẦN 1 · 1258" …), tỉ lệ theo chiều cao ảnh (đo từ ảnh ngày 09/12/2026, đã cộng viền vàng):
 * Rồng Con và bóng nhắc không vẽ lên trên đường này, để không che chữ của dải (Rồng Con nhấc thấp hơn ở ô sát dải, xem `liftAt`).
 */
const BANNER_BOTTOM: Record<number, number> = { 1: 0.095, 2: 0.065, 3: 0.09 };
/** Tọa độ hòm báu (sau chặng k và hòm cuối phần) trên 3 bản đồ chiến dịch */
const CHEST_SPOT: Record<number, Record<number, [number, number]>> = {
  1: { 1: [0.45, 0.54], 2: [0.56, 0.88], 3: [0.88, 0.56] },
  2: { 1: [0.37, 0.19], 2: [0.12, 0.41], 3: [0.44, 0.56], 4: [0.75, 0.38], 5: [0.88, 0.49], 6: [0.58, 0.78] },
  3: { 1: [0.67, 0.20], 2: [0.64, 0.41], 3: [0.59, 0.62], 4: [0.91, 0.58] },
};
const clamp01 = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
/**
 * Viền trái / phải của khung bản đồ (px). 10/12/2026: bản đồ vẽ theo bề rộng bên trong viền – trước đó vẽ theo bề rộng ngoài của khung nên mép phải
 * bản đồ bị khung cắt mất 6 px (ổ khóa của chibi sát mép phải bị cắt nửa ở màn 768 px).
 */
const FRAME_EDGE = 3;
/**
 * Chỗ vẽ sẵn trên tranh bản đồ mà hòm báu và nhân vật danh hiệu không đè lên (10/12/2026, đo trên ảnh, tỉ lệ 0..1: trái, trên, phải, dưới):
 * dải tên phần ở mép trên (mép dưới là `BANNER_BOTTOM`) và khung chú thích mũi tên "Quân Đại Việt / Quân …".
 */
const PAINTED: Record<number, ReadonlyArray<readonly [number, number, number, number]>> = {
  1: [[0.25, 0, 0.75, 0.095], [0.02, 0.83, 0.28, 0.97]],
  2: [[0.16, 0, 0.84, 0.065], [0.025, 0.89, 0.355, 0.98]],
  3: [[0.2, 0, 0.8, 0.09], [0.005, 0.11, 0.21, 0.22]],
};
/** Vị trí Rồng Con trên vạch của từng phần (tỉ lệ 0..1 độ dài vạch) và chặng học tiếp lúc đó – nhớ trong phiên của trang */
const SUU_POS: Record<number, { at: number; cur: number | null }> = {};
/** Nhân vật em điều khiển trên bản đồ: Rồng Con (ảnh có sẵn của bộ ảnh học sinh) */
const WALKER_ART = AVATAR_ART['rong-con-vui'];
/** `lbl`: mép trái nhãn chặng dưới ô (px, đã canh vào trong mép bản đồ); `node`, `label`: chỗ ô chặng (cả vòng sáng) và nhãn chặng chiếm trên bản đồ */
type PathStage = { st: StageBrief; x: number; y: number; chibi: [number, number]; lbl: number; node: Box; label: Box };
type PathChest = { box: SagaChest; x: number; y: number };
/** Nhãn của nhân vật danh hiệu sát mép bản đồ (tỉ lệ ngang `fx`) canh về phía trong: 'end' = theo mép phải nhân vật, 'start' = theo mép trái */
const tagAlign = (fx: number): 'start' | 'center' | 'end' => (fx > 0.85 ? 'end' : fx < 0.15 ? 'start' : 'center');
/** Cỡ hòm báu trên bản đồ (px): hòm cuối phần to hơn hòm giữa hai chặng */
const chestSize = (box: SagaChest): number => (box.kind === 'part' ? 62 : 54);

const nodeLook = (st: StageBrief, no: number): { face: string; edge: string; fg: string; icon: IconType } => {
  if (st.state === 'done') return { face: S.gold, edge: S.goldDeep, fg: '#5a3d00', icon: Check };
  if (st.state === 'locked') return { face: '#e3edf2', edge: '#9fb3bf', fg: '#4d6155', icon: Lock };
  return { face: TONE[no].main, edge: PART_EDGE[no], fg: '#ffffff', icon: st.battle_mode ? Swords : st.state === 'learning' ? BookOpen : Play };
};

/** Một phần của lộ trình: dải tiêu đề + bản đồ chiến dịch minh họa có các chặng, hòm báu và nhân vật chibi */
const PathPart: React.FC<{
  no: number; camp: SagaCampaign | null; view: CampaignView | null; loading: boolean; error: string | null; onRetry: () => void; currentId: number | null; selectedId?: number | null;
  onPick: (st: StageBrief) => void; onChest: (box: SagaChest) => void; onLayoutPart?: (y: number, h: number) => void;
  /** Phần bản đồ đang nhận phím mũi tên (trang có ba phần) và báo khi em bấm vào phần này */
  active?: boolean; onActivate?: () => void;
  /** Bậc danh hiệu em đã đạt (0 = Học trò … 4 = Trạng nguyên, lib/scholar-rank.ts) – quyết định nhân vật nào đã hiện trên bản đồ */
  rankLevel?: number;
}> = ({ no, camp: given, view, loading, error, onRetry, currentId, selectedId = null, onPick, onChest, onLayoutPart, active = false, onActivate, rankLevel = 0 }) => {
  const toast = useToast();
  const still = useReduceMotion();
  const tone = TONE[no];
  const art = PATH_MAP[no] ?? PATH_MAP[1];
  /** bề rộng bên trong khung bản đồ (đã trừ viền FRAME_EDGE hai bên) */
  const [boxW, setBoxW] = useState(0);
  const camp: SagaCampaign = given ?? {
    campaign_no: no, title: view?.map.title ?? `Phần ${no}`, short_title: view?.map.short_title ?? '', years: tone.years, enemy: '', places: '', summary: '',
    stages: view?.totals.stages ?? 0, done: view?.totals.done ?? 0, stars: view?.totals.stars ?? 0, max_stars: view?.totals.max_stars ?? 0, percent: 0, completed: false, is_new: false, available: true,
  };
  const landscape = art.w > art.h;
  // khung hẹp thì vẽ bản đồ rộng hơn khung và cuộn ngang: bản đồ ngang tối thiểu 560 px; bản đồ dọc (Phần 2) tối thiểu 460 px (10/12/2026 – hẹp hơn
  // thì sáu ô chặng, sáu nhãn và sáu hòm báu không đủ chỗ, hòm nấp sau nhãn chặng, nhân vật danh hiệu khuất sau nhãn; đo ở wt9_tmp/v65/s165)
  const mapW = boxW > 0 ? (landscape ? (boxW < 540 ? 560 : boxW) : boxW < 440 ? 460 : boxW) : 0;
  const mapH = mapW > 0 ? Math.round(mapW * (art.h / art.w)) : 460;
  const scrolls = mapW > boxW + 1;
  const nodeSize = mapW >= 680 ? 60 : 52;
  const labelW = Math.min(166, Math.max(128, Math.round(mapW * 0.23)));
  const chibiH = mapW >= 680 ? 128 : 104;
  const chibiW = Math.round(chibiH * 0.58);

  // tọa độ pixel các chặng, hòm báu và đường nối cong đi qua từng hòm báu
  const { stages, chests, trails, route, blocks } = useMemo(() => {
    const stList: PathStage[] = [];
    const chList: PathChest[] = [];
    const paths: string[] = [];
    const pts: Array<[number, number]> = [];
    const stageAt: number[] = [];
    const blocks: Box[] = [];
    if (!view || !mapW) return { stages: stList, chests: chList, trails: paths, route: { pts, cum: [] as number[], stageS: [] as number[] }, blocks };
    view.stages.forEach((st) => {
      const sp = STAGE_SPOT[st.code];
      const nx = sp ? sp.x : clamp01(st.map_x, 0.14, 0.86);
      const ny = sp ? sp.y : clamp01(st.map_y, 0.18, 0.82);
      const chibi: [number, number] = sp
        ? [sp.chibi[0] * mapW, sp.chibi[1] * mapH]
        : [clamp01(nx >= 0.5 ? nx - 0.14 : nx + 0.14, 0.1, 0.9) * mapW, ny * mapH];
      const x = nx * mapW, y = ny * mapH;
      const lbl = Math.max(8, Math.min(mapW - labelW - 8, x - labelW / 2));
      stList.push({
        st, x, y, chibi, lbl,
        node: weigh(boxAt(x - nodeSize / 2 - 8, y - nodeSize / 2 - 8, nodeSize + 16, nodeSize + 21), 2),
        label: boxAt(lbl, y + nodeSize / 2 + 7, labelW, 24 + 15 * lineCount(`${st.order}. ${st.title}`, 12, labelW - 20)),
      });
    });
    // 10/12/2026: vật cản cố định của hòm báu và nhân vật danh hiệu – ô chặng (cả vòng sáng của ô đang học), nhãn chặng (đủ số dòng của tên),
    // dải tên phần và khung chú thích vẽ sẵn. Bản đồ hẹp (điện thoại, máy tính bảng dọc) thì hòm và nhân vật dời tới chỗ trống gần nhất (`freeSpot`).
    stList.forEach((it) => blocks.push(it.node, it.label));
    (PAINTED[no] ?? []).forEach(([l, t, r, b]) => blocks.push(boxAt(l * mapW, t * mapH, (r - l) * mapW, (b - t) * mapH)));
    const inside = boxAt(2, 2, mapW - 4, mapH - 4);
    const partChests = CHEST_SPOT[no] ?? {};
    const chestByAfter = new Map<number, PathChest>();
    (view.chests ?? []).forEach((box) => {
      const sp = partChests[box.after];
      const a = stList[box.after - 1], b = stList[box.after];
      let cx: number, cy: number;
      if (sp) {
        cx = sp[0] * mapW;
        cy = sp[1] * mapH;
      } else {
        cx = a && b ? (a.x + b.x) / 2 : (a ? clamp01(a.x / mapW + 0.1, 0.12, 0.88) * mapW : mapW * 0.5);
        cy = a && b ? (a.y + b.y) / 2 : (a ? clamp01(a.y / mapH + 0.12, 0.16, 0.88) * mapH : mapH * 0.5);
      }
      const size = chestSize(box);
      const shape = (x: number, y: number): Box[] => [boxAt(x - size / 2, y - size / 2, size, size)];
      // hòm giữa hai chặng chỉ dời trong tầm gần nửa đoạn nối hai chặng, để vạch đường cong qua hòm không vòng ra ngoài chặng; hòm không đè hòm
      const reach = a && b ? Math.min(72, Math.round(0.45 * Math.hypot(b.x - a.x, b.y - a.y))) : 72;
      const at = freeSpot(cx, cy, shape, blocks, inside, { reach });
      blocks.push(...shape(at.x, at.y).map((k) => weigh(k, 3)));
      const item: PathChest = { box, x: at.x, y: at.y };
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
    return { stages: stList, chests: chList, trails: paths, route: { pts, cum, stageS: stageAt.map((k) => cum[k] ?? 0) }, blocks };
  }, [view, mapW, mapH, no, nodeSize, labelW]);

  const curIdx = stages.findIndex((it) => it.st.id === currentId);
  // nhân vật danh hiệu của phần này: đã nhận thì đủ màu, chưa nhận thì mờ xám có khóa (vẫn hiện để em thấy phần thưởng phía trước)
  const ranksHere = useMemo(() => RANK_ON_MAP.filter((r) => r.part === no), [no]);
  /**
   * Chỗ đứng (góc trên trái, px) của từng nhân vật danh hiệu: chỗ ghi ở RANK_ON_MAP, giữ trong bản đồ; chạm ô chặng, nhãn chặng, hòm báu hay chỗ vẽ sẵn
   * thì dời tới chỗ trống gần nhất, tính cả nhãn dưới chân (10/12/2026: ở 768 px hòm cuối Phần 1 đè nhãn "Học trò chăm chỉ").
   */
  const rankSpots = useMemo(() => {
    const taken = [...blocks];
    const inside = boxAt(2, 2, mapW - 4, mapH - 4);
    return ranksHere.map((r) => {
      const got = r.level <= rankLevel, next = r.level === rankLevel + 1;
      const tagW = Math.max(textWidth(r.name, 11), textWidth(got ? 'Đã nhận' : next ? `Sắp nhận · ${r.short}` : r.short, 9.5)) + 18;
      const side = tagAlign(r.at[0]);
      const shape = (x: number, y: number): Box[] => {
        const fig = boxAt(x - chibiW / 2, y - chibiH / 2, chibiW, chibiH);
        return [fig, boxAt(side === 'end' ? fig.r + 2 - tagW : side === 'start' ? fig.l - 2 : x - tagW / 2, fig.b - 10, tagW, 32)];
      };
      const at = freeSpot(Math.max(4 + chibiW / 2, Math.min(mapW - chibiW / 2 - 4, r.at[0] * mapW)), Math.max(24 + chibiH / 2, Math.min(mapH - chibiH / 2 - 6, r.at[1] * mapH)), shape, taken, inside, { reach: 180 });
      taken.push(...shape(at.x, at.y).map((k) => weigh(k, 2)));
      return { left: Math.round(at.x - chibiW / 2), top: Math.round(at.y - chibiH / 2) };
    });
  }, [ranksHere, blocks, mapW, mapH, chibiW, chibiH, rankLevel]);


  // ---------------------------------------------------------------- Rồng Con đi theo vạch trắng (30/11/2026, người dùng chọn "tự điều khiển";
  // tối cùng ngày đổi nhân vật từ cậu bé Sửu Nhi sang Rồng Con theo yêu cầu "con rồng di chuyển chứ không phải bé này" – 01/12/2026 người kể chuyện ở bước 1 cũng là Rồng Con)
  // 09/12/2026 (người dùng: "khi nhấn 1 phím thì nó đi theo lộ trình luôn ... nhấn 1 cái là tới luôn và dùng được space luôn nha. Và khi tới là sẽ nằm trên lộ trình"):
  // bấm một lần (phím → ↓ hoặc nút "Chặng sau") là Rồng Con tự đi dọc vạch trắng tới chặng kế tiếp đã mở; ← ↑ hoặc nút "Chặng trước" về chặng trước;
  // tới nơi Rồng Con nhảy lên đứng trên ô chặng, vẽ trên cùng (không bị ô chặng che).
  // 10/12/2026 (người dùng: "Space là hiện bảng thông tin ở đâu khi mình tới đó"): phím cách cũng như Enter – mở bảng chặng nơi Rồng Con đang đứng, không đi tiếp.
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
  // ảnh Rồng Con vuông (256 × 256, nền trong suốt; phần trong suốt trên đầu chiếm 5 % chiều cao).
  // Bản đồ hẹp thì Rồng Con nhỏ theo bản đồ (15 % bề ngang, ít nhất 50 px), để đứng trên ô sát dải tên phần vẫn không che chữ. Từ 10/12/2026 bản đồ
  // trên điện thoại rộng ít nhất 460 px (Phần 2) hoặc 560 px (Phần 1, 3) nên Rồng Con gần như luôn giữ cỡ thường.
  const kidH = Math.round(Math.min(chibiH * 0.66, Math.max(50, mapW * 0.15))), kidW = kidH;
  const kidPad = Math.round(kidH * 0.05);
  /** đứng ở ô chặng: chân Rồng Con đặt lên mép trên của ô (nhấc khỏi vạch bằng nửa ô) */
  const perch = Math.round(nodeSize / 2) - 4;
  /** đường an toàn ngay dưới dải tên phần của bản đồ */
  const safeTop = Math.round((BANNER_BOTTOM[no] ?? 0.1) * mapH) + 2;
  /**
   * Độ nhấc khi đứng ở ô chặng có tâm cao `y`. 10/12/2026 (người dùng: "đang nằm ngoài nè quá xấu"): Rồng Con luôn đứng ngay trên ô, giữa ô –
   * bỏ kiểu đứng cạnh ô của tối 09/12. Ô sát dải tên phần (Bình Lệ Nguyên, Bình Than) thì nhấc thấp hơn, để đầu Rồng Con không che chữ của dải.
   * Đứng thẳng trên vạch (chân ở tâm ô) mà đầu vẫn chạm dải thì đứng thấp hơn vạch, tối đa một phần tư ô – chân vẫn trên ô
   * (Bình Than trên điện thoại 390 px từng chạm viền dải 2 px).
   */
  const liftAt = useCallback((y: number): number => Math.max(-Math.round(nodeSize / 4), Math.min(perch, Math.round(y - kidH + 10 + kidPad - safeTop))), [perch, kidH, kidPad, safeTop, nodeSize]);
  const kidXY = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const hop = useRef(new Animated.Value(0)).current;
  const posRef = useRef<number | null>(null);
  const facingRef = useRef<1 | -1>(1);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [moving, setMoving] = useState(false);
  const [atId, setAtId] = useState<number | null>(null);
  const atRef = useRef<number | null>(null);
  const walkRef = useRef<{ target: number; raf: number | null } | null>(null);
  const scrollRef = useRef<ScrollViewInstance | null>(null);
  const scrollX = useRef(0);
  const curNow = useRef(currentId);
  curNow.current = currentId;
  const place = useCallback((d: number): void => {
    const s0 = Math.max(0, Math.min(maxS, d));
    posRef.current = s0;
    if (total > 0) SUU_POS[no] = { at: s0 / total, cur: curNow.current };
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
  /** tới ô chặng thì nhảy lên đứng trên ô (ô sát dải tên phần thì nhảy thấp hơn, `liftAt`); rời ô thì hạ xuống vạch */
  const perchUp = useCallback((up: boolean, animate: boolean): void => {
    hop.stopAnimation();
    const at = up ? stages.find((it) => it.st.id === atRef.current) : undefined;
    const to = up ? -(at ? liftAt(at.y) : perch) : 0;
    if (!animate || still) { hop.setValue(to); return; }
    if (up) Animated.spring(hop, { toValue: to, friction: 5, tension: 140, useNativeDriver: false }).start();
    else Animated.timing(hop, { toValue: to, duration: 120, useNativeDriver: false }).start();
  }, [hop, perch, still, stages, liftAt]);
  // giá trị mới nhất cho vòng lặp chuyển động và phím: hàm đi cố định, không đăng ký lại phím mỗi lần trang vẽ lại
  const live = useRef({ place, pointAt, mapW, onActivate, onPick, stages, stageS: route.stageS, maxS, perchUp, total });
  live.current = { place, pointAt, mapW, onActivate, onPick, stages, stageS: route.stageS, maxS, perchUp, total };
  /** em bấm phím cách / Enter lúc Rồng Con đang đi: tới nơi thì mở bảng chặng */
  const openOnArrive = useRef(false);
  /** tới nơi: đứng lên ô chặng; có lệnh mở thì mở bảng của chặng vừa tới */
  const arrive = useCallback((animate: boolean): void => {
    walkRef.current = null;
    setMoving(false);
    const L = live.current;
    L.perchUp(atRef.current !== null, animate);
    if (!openOnArrive.current) return;
    openOnArrive.current = false;
    const it = L.stages.find((x) => x.st.id === atRef.current);
    if (it) L.onPick(it.st);
  }, []);
  const stopWalk = useCallback((): void => {
    if (walkRef.current?.raf != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(walkRef.current.raf);
    walkRef.current = null;
    openOnArrive.current = false;
    setMoving(false);
  }, []);
  /** Rồng Con tự đi dọc vạch tới vị trí `goal` (độ dài trên vạch), tới nơi thì đứng lên ô chặng; `open` = tới nơi mở bảng chặng */
  const go = useCallback((goal: number, open = false): void => {
    const L = live.current;
    if (posRef.current === null) return;
    openOnArrive.current = open;
    const target = Math.max(0, Math.min(L.maxS, goal));
    if (walkRef.current?.raf != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(walkRef.current.raf);
    if (still || typeof requestAnimationFrame !== 'function') { L.place(target); arrive(false); return; }
    L.perchUp(false, true);
    setMoving(true);
    let last = 0;
    const tick = (ts: number): void => {
      const now = live.current;
      const cur = posRef.current ?? target;
      const speed = Math.max(170, now.mapW * 0.34);
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016;
      last = ts;
      const dir = Math.sign(target - cur) || 1;
      const nextPos = Math.abs(target - cur) <= speed * dt ? target : cur + dir * speed * dt;
      now.place(nextPos);
      const a = now.pointAt(nextPos - 5), b = now.pointAt(nextPos + 5);
      const fx = (b[0] - a[0]) * dir;
      if (Math.abs(fx) > 1.5) { const f: 1 | -1 = fx < 0 ? -1 : 1; if (f !== facingRef.current) { facingRef.current = f; setFacing(f); } }
      if (nextPos === target) { arrive(true); return; }
      walkRef.current = { target, raf: requestAnimationFrame(tick) };
    };
    walkRef.current = { target, raf: requestAnimationFrame(tick) };
  }, [still, arrive]);
  /** em điều khiển (phím, nút, bấm ô): phần bản đồ này nhận phím rồi Rồng Con đi */
  const walkTo = useCallback((goal: number, open = false): void => { live.current.onActivate?.(); go(goal, open); }, [go]);
  // rời trang lúc Rồng Con đang đi: lần sau Rồng Con đứng ở chặng đang tới
  useEffect(() => () => {
    const w = walkRef.current, L = live.current;
    if (w && L.total > 0) SUU_POS[no] = { at: w.target / L.total, cur: curNow.current };
    stopWalk();
  }, [stopWalk, no]);
  /**
   * Vị trí ban đầu: chặng đang mở bảng; không thì vị trí cũ trong phiên; chưa có thì chặng học tiếp. 10/12/2026 (người dùng: "nó bị quay lại khi xong chặng"):
   * từ lần trước tới giờ em đã xong chặng (chặng học tiếp đổi) thì Rồng Con tự đi từ chỗ cũ tới chặng học tiếp, không đứng lại ở chặng vừa xong.
   */
  const startIdx = stages.findIndex((it) => it.st.id === (selectedId ?? -1));
  const seenCur = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    if (!route.pts.length) return;
    // chặng học tiếp của phần này (chặng máy chủ gợi ý, hoặc chặng đầu tiên chưa xong), không có thì chặng cuối đã mở
    const todo = curIdx >= 0 ? curIdx : stages.findIndex((it) => it.st.state === 'ready' || it.st.state === 'learning');
    const homeS = todo >= 0 ? route.stageS[todo] ?? 0 : (lastOpen >= 0 ? route.stageS[lastOpen] ?? 0 : 0);
    const saved = SUU_POS[no];
    const before = seenCur.current;
    seenCur.current = currentId;
    if (startIdx >= 0) { if (walkRef.current) stopWalk(); place(route.stageS[startIdx] ?? 0); }
    else if (posRef.current === null) {
      place(saved ? saved.at * total : homeS);
      if (saved && saved.cur !== currentId) { go(homeS); return; }
    } else if (before !== undefined && before !== currentId) {
      if (!walkRef.current) { go(homeS); return; }
    } else if (!walkRef.current) place((SUU_POS[no]?.at ?? 0) * total); // bản đồ đổi cỡ: giữ chỗ cũ trên vạch
    if (!walkRef.current) perchUp(atRef.current !== null, false);
  }, [route, place, startIdx, curIdx, lastOpen, total, no, stages, perchUp, currentId, go, stopWalk]);
  /** đi tới chặng đã mở kế tiếp (`1`) hoặc trước đó (`-1`); đang đi thì tính từ chỗ đang tới. Trả false khi không còn chặng nào theo hướng đó */
  const stepStage = useCallback((sign: 1 | -1): boolean => {
    const L = live.current;
    const from = walkRef.current?.target ?? posRef.current;
    if (from === null) return false;
    const open = L.stages.map((it, i) => ({ s: L.stageS[i] ?? 0, open: it.st.state !== 'locked' })).filter((x) => x.open);
    const hit = sign > 0 ? open.find((x) => x.s > from + 2) : [...open].reverse().find((x) => x.s < from - 2);
    if (!hit) return false;
    walkTo(hit.s);
    return true;
  }, [walkTo]);
  /**
   * Mở bảng chặng nơi Rồng Con đang đứng (phím cách, Enter, nút "Vào chặng"). Đang đi thì tới nơi mới mở;
   * đứng giữa hai chặng (em rời trang lúc Rồng Con đang đi) thì đi tới chặng đã mở gần nhất rồi mở.
   */
  const openHere = useCallback((): void => {
    const L = live.current;
    if (walkRef.current) { openOnArrive.current = true; return; }
    const it = L.stages.find((x) => x.st.id === atRef.current);
    if (it) { L.onPick(it.st); return; }
    const from = posRef.current;
    if (from === null) return;
    let best = -1;
    for (let i = 0; i < L.stages.length; i += 1) {
      const s = L.stageS[i] ?? 0;
      if (L.stages[i].st.state !== 'locked' && (best < 0 || Math.abs(s - from) < Math.abs(best - from))) best = s;
    }
    if (best >= 0) walkTo(best, true);
  }, [walkTo]);
  // phím của phần bản đồ đang điều khiển (trang có ba phần: chỉ phần em vừa bấm nhận phím). Rồng Con đi trọn tới chặng kể cả khi cửa sổ mất tiêu điểm.
  useEffect(() => {
    if (!active || Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const typing = (e: KeyboardEvent): boolean => { const t = e.target as HTMLElement | null; return Boolean(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)); };
    // phím cách / Enter đang ở một nút, liên kết, thẻ… thì để chính nút đó nhận phím
    const onButton = (e: KeyboardEvent): boolean => {
      const t = e.target as HTMLElement | null;
      return Boolean(t && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'SELECT' || ['button', 'link', 'tab', 'menuitem', 'checkbox', 'switch', 'radio', 'option'].includes(t.getAttribute('role') ?? '')));
    };
    const down = (e: KeyboardEvent): void => {
      if (typing(e) || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); stepStage(1); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); stepStage(-1); return; }
      if ((e.key === ' ' || e.key === 'Enter') && !onButton(e)) {
        e.preventDefault();
        // phím cách / Enter: mở bảng chặng nơi Rồng Con đang đứng, không đi tiếp (đang đi thì tới nơi mới mở)
        openHere();
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [active, stepStage, openHere]);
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
    if (st.id === atId && !moving) { onPick(st); return; }
    if (st.state === 'locked') { toast(st.lock_reason ?? 'Chặng này còn khóa.'); return; }
    // bấm một ô chặng đã mở: Rồng Con tự đi tới đó; tới nơi bấm ô lần nữa để vào
    const i = stages.findIndex((x) => x.st.id === st.id);
    if (i >= 0) walkTo(route.stageS[i] ?? 0);
  };

  /**
   * Bản đồ cắt phần tràn ra ngoài khung, nên bóng nhắc của ô chặng sát mép trên (chặng 1 trên điện thoại, nơi học sinh mới bắt đầu)
   * được lật xuống dưới nhãn chặng (09/12/2026). Chiều cao bóng tính cả mũi nhọn và nhịp nảy. Từ tối 09/12/2026 bóng cũng không đè lên dải tên phần (`safeTop`).
   */
  /**
   * Bóng nhắc rộng `w` px, từ `top` tới `bottom`, phía trên ô `it`: nằm dưới dải tên phần và không đè ô chặng, nhãn chặng khác. 10/12/2026: trên điện thoại
   * bóng "BẤM Ô CHẶNG ĐỂ VÀO" của Rồng Con đứng ở Tây Kết che nhãn "4. Hàm Tử" – vướng thì bóng lật xuống dưới nhãn của ô mình.
   */
  const tipClear = (it: PathStage, w: number, top: number, bottom: number): boolean => {
    if (top < safeTop) return false;
    const tip = boxAt(it.x - w / 2, top, w, bottom - top);
    return stages.every((o) => o === it || (!touches(tip, o.node) && !touches(tip, o.label)));
  };
  const tipFits = (it: PathStage, kidOnIt: boolean): boolean => (kidOnIt
    ? tipClear(it, 144, it.y - (kidH + liftAt(it.y) - 4 + 53), it.y - (kidH + liftAt(it.y) - 4))
    : tipClear(it, 96, it.y - (nodeSize / 2 + 22 + 39), it.y - (nodeSize / 2 + 22)));
  const kidTipFits = (it: PathStage): boolean => tipClear(it, 152, it.y - (kidH - 10 + liftAt(it.y) + 34), it.y - (kidH - 10 + liftAt(it.y) + 34) + 27);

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
      {ranksHere.map((r, i) => {
        const got = r.level <= rankLevel, next = r.level === rankLevel + 1;
        const pos = rankSpots[i];
        // nhãn sát mép bản đồ thì canh về phía trong để không bị cắt
        const side = tagAlign(r.at[0]);
        const tagSide = side === 'end' ? { right: -2, left: -100, alignItems: 'flex-end' as const } : side === 'start' ? { left: -2, right: -100, alignItems: 'flex-start' as const } : { left: -50, right: -50, alignItems: 'center' as const };
        const figure = (
          <Image source={r.src} style={{ width: chibiW, height: chibiH, opacity: got ? 1 : next ? 0.82 : 0.6, ...(!got && Platform.OS === 'web' ? { filter: next ? 'grayscale(0.7)' : 'grayscale(1)' } as object : {}) }}
            resizeMode="contain" accessibilityLabel={r.name} />
        );
        return (
          <View key={r.key} pointerEvents="none" testID={`path-rank-${r.key}`} accessible
            accessibilityLabel={got ? `${r.name} – em đã nhận (${r.when})` : `${r.name} – chưa nhận, ${r.when} để nhận${next ? ' (sắp nhận)' : ''}`}
            style={{ position: 'absolute', zIndex: 4, width: chibiW, height: chibiH, alignItems: 'center', justifyContent: 'flex-end', ...pos }}>
            <View style={{ position: 'absolute', bottom: 2, width: chibiW * 0.74, height: 13, borderRadius: 999, backgroundColor: 'rgba(26,16,6,0.38)' }} />
            {next ? <Bounce>{figure}</Bounce> : figure}
            {!got ? (
              <View style={{ position: 'absolute', top: 2, right: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: next ? tone.main : '#4d6155', borderWidth: 2, borderColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={13} color="#ffffff" strokeWidth={2.8} />
              </View>
            ) : null}
            <View style={{ position: 'absolute', bottom: -22, ...tagSide }}>
              <View style={{ backgroundColor: got ? 'rgba(255,252,244,0.97)' : 'rgba(250,246,238,0.94)', borderRadius: 10, borderWidth: 2, borderColor: got ? '#b8860b' : next ? tone.main : '#9fb3bf', paddingHorizontal: 7, paddingVertical: 1, alignItems: 'center' }}>
                <Txt f="heavy" size={11} color={got ? S.ink : '#4d6155'} numberOfLines={1}>{r.name}</Txt>
                <Txt f="bold" size={9.5} color={got ? '#8a6a12' : next ? tone.text : '#4d6155'} numberOfLines={1}>{got ? 'Đã nhận' : next ? `Sắp nhận · ${r.short}` : r.short}</Txt>
              </View>
            </View>
          </View>
        );
      })}
      {chests.map((it) => {
        const box = it.box;
        const ready = box.state === 'ready';
        const cSize = chestSize(box);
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
        <Animated.View pointerEvents="box-none" testID="suu-nhi" accessibilityLabel={atStage ? `Rồng Con đang đứng trên ô chặng ${atStage.st.title}` : 'Rồng Con trên vạch đường'}
          style={{ position: 'absolute', left: 0, top: 0, zIndex: 9, width: kidW, height: kidH, alignItems: 'center', justifyContent: 'flex-end', transform: [{ translateX: kidXY.x }, { translateY: Animated.add(kidXY.y, hop) }] }}>
          {/* đứng ở chặng học tiếp thì lời nhắc nằm chung bóng "HỌC TIẾP / BẮT ĐẦU" của ô chặng, không hiện hai bóng chồng nhau (06/12/2026) */}
          {atStage && !moving && atStage.st.id !== currentId && kidTipFits(atStage) ? (
            <View pointerEvents="box-none" testID="suu-tip" style={{ position: 'absolute', top: -34, left: -60, right: -60, alignItems: 'center' }}>
              <Pressable onPress={() => tapNode(atStage.st)} focusable={false} aria-hidden
                style={{ backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 2, borderColor: tone.main, paddingHorizontal: 9, paddingVertical: 3, ...(Platform.OS === 'web' ? { boxShadow: '0 4px 12px rgba(24,14,6,0.35)', cursor: 'pointer' } as object : {}) }}>
                <Txt f="heavy" size={11.5} color={tone.text}>BẤM Ô CHẶNG ĐỂ VÀO</Txt>
              </Pressable>
            </View>
          ) : null}
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 2, width: kidW * 0.74, height: 12, borderRadius: 999, backgroundColor: 'rgba(26,16,6,0.38)' }} />
          <Animated.View pointerEvents="none" style={{ transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) }, { scaleX: facing }] }}>
            <Image source={WALKER_ART} style={{ width: kidW, height: kidH }} resizeMode="contain" accessibilityLabel="Rồng Con" />
          </Animated.View>
        </Animated.View>
      ) : null}
      {stages.map((it) => {
        const st = it.st;
        const look = nodeLook(st, no);
        const current = st.id === currentId, picked = st.id === selectedId;
        const Icon = look.icon;
        const lblLeft = it.lbl - (it.x - nodeSize / 2);
        const kidHere = st.id === atId && !moving;
        // Rồng Con đứng trên ô: bóng nhắc đặt cao hơn đầu Rồng Con
        const tipUp = tipFits(it, kidHere);
        // bóng nhắc lật xuống dưới nhãn: của ô đang học, hoặc lời "Bấm ô chặng để vào" của Rồng Con khi đứng ở chặng khác sát mép trên
        const tipBelow = current ? !tipUp : kidHere && !kidTipFits(it);
        const tipBox = (
          <View style={{ backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 2, borderColor: tone.main, paddingHorizontal: 11, paddingVertical: 3, alignItems: 'center', ...(Platform.OS === 'web' ? { boxShadow: '0 4px 12px rgba(24,14,6,0.35)' } as object : {}) }}>
            {current ? (
              <>
                <Txt f="heavy" size={12} color={tone.text} style={{ letterSpacing: 0.9 }}>{st.state === 'learning' ? 'HỌC TIẾP' : 'BẮT ĐẦU'}</Txt>
                {kidHere ? <Txt f="bold" size={10.5} color={S.muted} numberOfLines={1}>Bấm ô chặng để vào</Txt> : null}
              </>
            ) : <Txt f="heavy" size={11.5} color={tone.text} numberOfLines={1}>BẤM Ô CHẶNG ĐỂ VÀO</Txt>}
          </View>
        );
        return (
          <View key={st.id} pointerEvents="box-none" style={{ position: 'absolute', left: it.x - nodeSize / 2, top: it.y - nodeSize / 2, width: nodeSize, height: nodeSize, alignItems: 'center', zIndex: tipBelow ? 8 : current || picked ? 7 : 5 }}>
            {current || picked ? (
              <View pointerEvents="none" style={{ position: 'absolute', top: -8, left: -8, width: nodeSize + 16, height: nodeSize + 21, borderRadius: (nodeSize + 16) / 2, borderWidth: 4, borderColor: picked ? '#f6c445' : '#ffffff', backgroundColor: 'rgba(255,255,255,0.2)' }} />
            ) : null}
            {current && tipUp ? (
              <View pointerEvents="box-none" testID="path-current-tip" style={{ position: 'absolute', bottom: kidHere ? Math.round(nodeSize / 2 + kidH + liftAt(it.y) - 4) : nodeSize + 22, left: -50, right: -50, alignItems: 'center', zIndex: 10 }}>
                <Pressable onPress={() => tapNode(st)} focusable={false} aria-hidden style={Platform.OS === 'web' ? { cursor: 'pointer' } as object : undefined}>
                  <Bounce>
                    <View style={{ alignItems: 'center' }}>
                      {tipBox}
                      <View style={{ width: 10, height: 10, backgroundColor: '#ffffff', borderRightWidth: 2, borderBottomWidth: 2, borderColor: tone.main, transform: [{ rotate: '45deg' }], marginTop: -6 }} />
                    </View>
                  </Bounce>
                </Pressable>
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
            <View pointerEvents="box-none" style={{ position: 'absolute', top: nodeSize + 7, left: lblLeft - 24, width: labelW + 48, alignItems: 'center', zIndex: tipBelow ? 10 : undefined }}>
              <View pointerEvents="none" style={{ width: labelW, backgroundColor: 'rgba(255,252,244,0.96)', borderRadius: 11, borderWidth: 2, borderColor: current ? tone.main : '#4d6155', paddingHorizontal: 8, paddingVertical: 3, alignItems: 'center', ...(Platform.OS === 'web' ? { boxShadow: '0 3px 10px rgba(28,16,6,0.34)' } as object : {}) }}>
                <Txt f="heavy" size={12} color={st.state === 'locked' ? '#4d6155' : S.ink} numberOfLines={2} center style={{ lineHeight: 15 }}>{st.order}. {st.title}</Txt>
                {st.stars > 0 ? <StarRow n={st.stars} size={12} /> : <Txt size={10} color={S.muted} numberOfLines={1}>{st.date_label}</Txt>}
              </View>
              {tipBelow ? (
                <Pressable testID={current ? 'path-current-tip' : 'suu-tip'} onPress={() => tapNode(st)} focusable={false} aria-hidden
                  style={{ marginTop: 9, alignItems: 'center', ...(Platform.OS === 'web' ? { cursor: 'pointer' } as object : {}) }}>
                  <Bounce>
                    <View style={{ alignItems: 'center' }}>
                      <View style={{ width: 10, height: 10, backgroundColor: '#ffffff', borderLeftWidth: 2, borderTopWidth: 2, borderColor: tone.main, transform: [{ rotate: '45deg' }], marginBottom: -6, zIndex: 2 }} />
                      {tipBox}
                    </View>
                  </Bounce>
                </Pressable>
              ) : null}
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
            <Txt f="heavy" size={12} color="#ffffff" style={{ letterSpacing: 1.6 }}>PHẦN {no} · {tone.years}{camp.completed ? ' · ĐÃ CHINH PHỤC' : ''}</Txt>
            <Txt f="heavy" size={21} color="#ffffff" accessibilityRole="header" style={{ lineHeight: 27 }}>{camp.title}</Txt>
            <Txt f="semibold" size={13} color="#ffffff">{camp.done}/{camp.stages} chặng · {camp.stars}/{camp.max_stars} sao{!camp.available ? ' · mở khi xong phần trước' : ''}</Txt>
          </View>
        </View>
      </View>
      {!view ? <LoadState loading={loading} error={error} onRetry={onRetry} /> : (
        <View onLayout={(e) => setBoxW(Math.max(0, e.nativeEvent.layout.width - 2 * FRAME_EDGE))} onTouchStart={onActivate} style={{ borderRadius: 24, overflow: 'hidden', borderWidth: FRAME_EDGE, borderBottomWidth: 6, borderColor: active ? tone.main : '#a9cfe0', backgroundColor: '#2d4a1e' }}>
          {mapW > 0 ? (scrolls
            ? <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator scrollEventThrottle={16} onScroll={(e) => { scrollX.current = e.nativeEvent.contentOffset.x; }}>{mapCanvas}</ScrollView>
            : mapCanvas) : <View style={{ height: 420 }} />}
          {mapW > 0 && route.pts.length ? (
            <View testID={`suu-pad-${no}`} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 10, backgroundColor: '#d9f0fa', borderTopWidth: 2, borderTopColor: '#a9cfe0' }}>
              <Image source={WALKER_ART} style={{ width: 44, height: 44 }} resizeMode="contain" accessibilityLabel="Rồng Con" />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {([['prev', -1, ChevronLeft, 'Chặng trước', 'Rồng Con đi về chặng trước'], ['next', 1, ChevronRight, 'Chặng sau', 'Rồng Con đi tới chặng sau']] as const).map(([key, sign, Icon, title, label]) => (
                  <Pressable key={key} testID={`suu-${key}-${no}`} accessibilityRole="button" accessibilityLabel={label} onPress={() => { if (!stepStage(sign)) toast(sign > 0 ? 'Chặng sau còn khóa. Học xong chặng này để mở nhé!' : 'Đây là chặng đầu của phần này.'); }}
                    style={({ pressed }) => ({ minHeight: 46, flexDirection: 'row', gap: 4, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? tone.main : '#ffffff', borderWidth: 2, borderBottomWidth: pressed ? 2 : 4, borderColor: pressed ? PART_EDGE[no] : '#a9cfe0' })}>
                    {({ pressed }) => (
                      <>
                        {sign < 0 ? <Icon size={22} color={pressed ? '#ffffff' : '#4d6155'} strokeWidth={2.8} /> : null}
                        <Txt f="heavy" size={13.5} color={pressed ? '#ffffff' : S.ink}>{title}</Txt>
                        {sign > 0 ? <Icon size={22} color={pressed ? '#ffffff' : '#4d6155'} strokeWidth={2.8} /> : null}
                      </>
                    )}
                  </Pressable>
                ))}
              </View>
              <View style={{ flex: 1, minWidth: 150, gap: 2 }} accessibilityLiveRegion="polite">
                <Txt f="bold" size={13} color={S.ink} numberOfLines={2}>{moving ? 'Rồng Con đang đi…' : atStage ? `Đang ở: ${atStage.st.order}. ${atStage.st.title}` : 'Rồng Con đang đứng trên vạch trắng'}</Txt>
                <Txt size={11.5} color={S.muted}>{TOUCH ? 'Bấm "Chặng sau" là Rồng Con tự đi tới; tới nơi bấm ô chặng để vào' : 'Phím → / ←: tới chặng sau / chặng trước · Phím cách hoặc Enter: mở chặng Rồng Con đang đứng'}</Txt>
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

  // cột bên phải: dải chỉ số, cấp độ, giải đấu tuần, nhiệm vụ hằng ngày có hòm báu
  const rail = home && hud && level ? <View style={{ width: wide ? 340 : '100%' }}><SagaRail session={session} nav={nav} wide={wide} /></View> : null;
  const units = home ? (
    <View style={{ gap: 18, flex: wide ? 1 : undefined, width: wide ? undefined : '100%', minWidth: 0 }} testID="home-units">
      <HallTitle eyebrow="LỘ TRÌNH HÀNH TRÌNH" ink="Ba chiến dịch," red={`${home.totals.stages} chặng khám phá`} />
      <View style={{ gap: 26 }} testID="duo-path">
        {parts.map((p, i) => (
          <PathPart key={i + 1} no={i + 1} camp={home.campaigns.find((x) => x.campaign_no === i + 1) ?? null} view={p.data} loading={p.loading} error={p.error} onRetry={p.reload}
            currentId={next && next.campaign_no === i + 1 ? next.stage_id : null} selectedId={sheet?.id ?? null}
            onPick={(st) => setSheet({ id: st.id, no: i + 1 })} onChest={(box) => onChest(box, i + 1)} active={activeNo === i + 1} onActivate={() => setActiveNo(i + 1)}
            rankLevel={scholarRank(home.campaigns).level} />
        ))}
      </View>
      <BlockCard pad={18} color="#cfe6c4" bg={S.greenSoft} style={{ gap: 12 }}>
        <Txt f="heavy" size={17} color={S.ink}>Đổi gió một chút?</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
          <GameButton title="Thách đấu" icon={Swords} tone="paper" onPress={() => nav.go('thach-dau')} />
          <GameButton title="Nhiệm vụ" icon={Target} tone="paper" onPress={() => nav.go('nhiem-vu')} />
          <GameButton title="Bộ thẻ" icon={GalleryHorizontalEnd} tone="paper" onPress={() => nav.go('bo-the')} />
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
/** Nảy nhẹ lên xuống rồi nghỉ (hòm báu đang chờ mở); đứng yên khi bật giảm chuyển động */
const HOP: Keyframe[] = [{ transform: 'translateY(0px) scale(1)', easing: 'ease-out' }, { transform: 'translateY(-7px) scale(1.08)', offset: 0.24, easing: 'ease-in' }, { transform: 'translateY(0px) scale(1)', offset: 0.48 }, { transform: 'translateY(0px) scale(1)' }];
const Bounce: React.FC<{ children: React.ReactNode }> = ({ children }) => <Loop frames={HOP} ms={1740} tick={30}>{children}</Loop>;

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
          onLayoutPart={(y, h) => onLayoutPart(i + 1, y, h)} active={activeNo === i + 1} onActivate={() => setActiveNo(i + 1)}
          rankLevel={scholarRank(nav.home?.campaigns).level} />
      ))}
      {open !== null ? <StageSheet session={session} nav={nav} stageId={open} campaignNo={openNo} /> : null}
      {opening ? (
        <ChestOpening session={session} chest={opening.box} look={nav.home?.look} open={() => saga.openChest(session.token, opening.box.key)}
          onClose={(opened) => { const part = opening.part; setOpening(null); if (opened) { [p1, p2, p3][part - 1].reload(); nav.refresh(); } }} />
      ) : null}
    </SagaPage>
  );
};

// ---------------------------------------------------------------------- 3. bảng thông tin chặng
/** Bước đang chờ em (theo máy chủ) → số bước: bước 1 gồm cả Xếp diễn biến cuối video, bước 2 gồm học thẻ và quiz tổng (12/12/2026) */
const NEXT_STEP: Record<string, StageStepNo> = { order: 1, timeline: 1, lesson: 2, practice: 2, battle: 3, summary: 4, replay: 4 };
/** Biểu tượng theo loại thẻ kiến thức trong phần trọng tâm */
const FOCUS_ICON: Record<'who' | 'where' | 'when' | 'why' | 'how', IconType> = { who: UserRound, where: MapPin, when: CalendarDays, why: Lightbulb, how: Route };

/**
 * Bảng thông tin chặng (12/12/2026, người dùng: "ghi nằm trọng tâm sẽ học được gì"): phần chính là "Em sẽ học được gì" – từng mục tiêu của chặng
 * kèm các thẻ kiến thức của mục tiêu đó (nhân vật, địa điểm, mốc thời gian…); bên dưới là bốn bước gọn và phần thưởng một hàng.
 */
const StageSheet: React.FC<{ session: Session; nav: SagaNav; stageId: number; campaignNo: number; onClose?: () => void }> = ({ session, nav, stageId, campaignNo, onClose }) => {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const data = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const d = data.data;
  const close = (): void => (onClose ? onClose() : nav.go('chien-dich', { c: campaignNo, s: null, v: null }, 'params'));
  const open = (v: SagaStep): void => nav.go('chien-dich', { c: campaignNo, s: stageId, v });
  const locked = d?.state === 'locked';
  const next = d?.steps.next ?? null;
  const loreTotal = d?.lore?.total ?? d?.cards_count ?? 0;
  const loreHave = d?.lore?.have ?? (d?.steps.lesson === 'done' ? loreTotal : 0);
  // bốn bước xếp hai cột khi bảng đủ rộng (bảng rộng tối đa 880 px)
  const twoCol = width >= 760;

  const topDownChapter = d ? chapterForStageCode(d.code, campaignNo) : null;

  const stepNote = (n: StageStepNo): string => {
    if (!d) return '';
    switch (n) {
      case 1: {
        const w = d.quan_lenh?.watch;
        const tl = d.timeline && d.timeline.events >= 3 ? ` · xếp ${d.timeline.events} sự kiện` : '';
        return `Video${w?.total ? ` có ${w.total} câu hỏi` : ''}${tl}${w?.done ? ' · đã có sao' : ''}`;
      }
      case 2: return `${loreHave}/${loreTotal} thẻ · quiz ${d.quiz?.total ?? 10} câu${d.practice.passed ? ` · cao nhất ${d.practice.best}%` : ''}`;
      case 3: return `${topDownChapter?.shortTitle ?? d.battle?.title ?? 'Trận đánh'}${d.battle?.won ? ` · ${d.battle.stars} sao` : d.battle ? '' : ' · không bắt buộc'}`;
      default: return 'Điểm, biểu đồ và nhận xét';
    }
  };

  const ctaInfo: { title: string; v: SagaStep } | null = !d || locked ? null
    : next === 'order' ? { title: 'Bước 1: Nghe kể chuyện', v: 'lenh' }
    : next === 'lesson' ? { title: 'Bước 2: Học thẻ kiến thức', v: 'hoc' }
    : next === 'practice' ? { title: 'Bước 2: Làm bài quiz tổng', v: 'luyen' }
    : next === 'battle' ? { title: 'Bước 3: Vào trận đánh', v: 'tran' }
    : { title: 'Bước 4: Xem kết quả', v: 'tong-ket' };

  const cta = ctaInfo
    ? <Btn title={ctaInfo.title} iconRight={ChevronRight} tone="son" full onPress={() => open(ctaInfo.v)} testID="stage-cta" />
    : undefined;

  // thẻ kiến thức theo mục tiêu; thẻ trỏ tới mục tiêu không có trong danh sách thì gom vào mục tiêu cuối
  const focus = d?.focus ?? [];
  const goals = d ? d.objectives.map((o, i) => ({
    ...o,
    cards: focus.filter((f) => f.objective === o.id || (i === d.objectives.length - 1 && !d.objectives.some((x) => x.id === f.objective))),
  })) : [];

  return (
    <Sheet open onClose={close} wide title={d ? d.title : 'Chặng'} subtitle={d ? `${d.place} · ${d.date_label}` : undefined} footer={cta}>
      {!d ? <LoadState loading={data.loading} error={data.error} onRetry={data.reload} /> : (
        <View style={{ gap: 12 }} testID="stage-sheet">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <StateChip state={d.state} />
            <Chip text={KIND_TEXT[d.kind] ?? d.kind} icon={stageIcon(d.icon)} bg={c.adminCanvas} fg={c.muc2} />
            {d.stars > 0 ? <StarRow n={d.stars} /> : null}
          </View>
          {d.lock_reason ? (
            <Inset style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Lock size={18} color={c.muc2} /><Txt f="semibold" size={14} style={{ flex: 1 }} accessibilityRole="alert">{d.lock_reason}</Txt>
            </Inset>
          ) : null}

          {/* phần chính: trọng tâm của chặng – em sẽ học được gì */}
          <View testID="stage-focus" style={{ backgroundColor: '#fffaf0', borderRadius: 16, borderWidth: 1.5, borderColor: '#efd48c', padding: 14, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: c.son }}>
                <Target size={18} color="#ffffff" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt f="heavy" size={16.5} color={c.logoInk} accessibilityRole="header">Trọng tâm: em sẽ học được gì</Txt>
                <Txt size={12.5} color={c.muc2}>{goals.length} điều cần nắm{focus.length ? ` · ${focus.length} thẻ kiến thức` : ''}</Txt>
              </View>
            </View>
            {goals.map((g, i) => (
              <View key={g.id} testID={`focus-${g.id}`} style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff', borderWidth: 1.5, borderColor: c.son, marginTop: 1 }}>
                  <Txt f="heavy" size={13} color={c.son}>{i + 1}</Txt>
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
                  <Txt f="bold" size={15} color={c.logoInk} style={{ lineHeight: 21 }}>{g.text}</Txt>
                  {g.cards.length ? (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {g.cards.map((f) => {
                        const Icon = FOCUS_ICON[f.kind] ?? BookOpen;
                        return (
                          <View key={f.id} testID={`focus-card-${f.id}`} accessible accessibilityLabel={`${f.kind_label}: ${f.title}`}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#ead7a2' }}>
                            <Icon size={14} color="#8a5a00" />
                            <Txt size={13} color={c.muc2} style={{ flexShrink: 1 }}>{f.kind_label}: <Txt f="bold" size={13} color={c.logoInk}>{f.title}</Txt></Txt>
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              </View>
            ))}
          </View>

          <Txt size={13.5} color={c.muc2} style={{ lineHeight: 20 }} testID="stage-summary">{d.summary}</Txt>

          {/* bốn bước gọn: bấm để mở bước */}
          <View testID="order-steps" style={{ gap: 8 }}>
            <Txt f="bold" size={14.5} color={c.logoInk} accessibilityRole="header">Bốn bước của chặng</Txt>
            <View style={{ flexDirection: twoCol ? 'row' : 'column', flexWrap: twoCol ? 'wrap' : 'nowrap', gap: 8 }}>
              {STAGE_STEPS.map((r) => {
                const s0 = stageStepState(d, r.n);
                const isNow = !locked && next !== null && NEXT_STEP[next] === r.n;
                const can = !locked && s0 !== 'locked' && s0 !== 'none' && (r.n !== 4 || s0 === 'done' || s0 === 'ready');
                const Icon = r.icon;
                const word = s0 === 'done' ? 'đã xong' : s0 === 'locked' ? 'chưa mở' : s0 === 'optional' ? 'tự chọn' : isNow ? 'làm tiếp' : 'sẵn sàng';
                return (
                  <Pressable key={r.n} disabled={!can} onPress={() => open(stageStepView(d, r.n))} accessibilityRole="button" testID={`step-${r.n}`}
                    accessibilityLabel={`Bước ${r.n}, ${r.title}: ${word}. ${stepNote(r.n)}`} accessibilityState={{ disabled: !can }}
                    style={({ pressed }) => ({
                      flexBasis: twoCol ? '48%' : undefined, flexGrow: 1, minHeight: 52,
                      flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12,
                      borderWidth: isNow ? 2 : 1, borderColor: isNow ? c.son : '#cfe5ef',
                      backgroundColor: s0 === 'locked' ? '#eef8fc' : '#ffffff',
                      opacity: pressed && can ? 0.86 : 1,
                    })}>
                    <View style={{
                      width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: s0 === 'done' ? '#e1f2e6' : isNow ? c.son : '#dceef5',
                    }}>
                      {s0 === 'done'
                        ? <Check size={17} color="#1f7a3e" strokeWidth={3} />
                        : s0 === 'locked'
                          ? <Lock size={15} color="#5c7064" />
                          : <Icon size={17} color={isNow ? '#ffffff' : c.muc2} />}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt f="bold" size={14} color={s0 === 'locked' ? '#5c7064' : c.logoInk} numberOfLines={1}>{r.n}. {r.title}</Txt>
                      <Txt size={12.5} color={c.muc2} numberOfLines={1}>{stepNote(r.n)}</Txt>
                    </View>
                    {can ? <ChevronRight size={16} color={c.muc2} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* phần thưởng lần đầu: một hàng */}
          <View testID="order-rewards" style={{ backgroundColor: '#eef8fc', borderRadius: 14, borderWidth: 1, borderColor: '#cfe5ef', paddingVertical: 10, paddingHorizontal: 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Txt f="bold" size={13.5} color={c.logoInk}>Thưởng lần đầu:</Txt>
              <View style={{ backgroundColor: '#faede8', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                <Txt f="bold" size={12.5} color={c.son}>+{d.rewards.xp} KN</Txt>
              </View>
              <View style={{ backgroundColor: '#fff4d3', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 }}>
                <Txt f="bold" size={12.5} color="#8a5a00">+{d.rewards.gold} vàng</Txt>
              </View>
              {d.rewards.has_badge ? <Chip text="Huy hiệu" icon={Award} bg={c.sonNhat} fg={c.sonChu} /> : null}
            </View>
            {[d.rewards.card, d.rewards.bonus_card].map((card) => (card ? (
              <View key={card.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Portrait code={card.portrait} size={40} locked={Boolean(card.hidden)} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt f="bold" size={13.5} color={c.logoInk}>Thẻ nhân vật: {card.name}</Txt>
                  <Txt size={12.5} color={c.muc2}>{RARITY[card.rarity]?.label ?? ''} · {card.hidden ? 'xong chặng để mở' : card.title}</Txt>
                </View>
              </View>
            ) : null))}
            {d.unlocks_next ? <Txt size={12.5} color={c.muc2}>Xong chặng mở: {d.unlocks_next.title}</Txt> : null}
          </View>
        </View>
      )}
    </Sheet>
  );
};
