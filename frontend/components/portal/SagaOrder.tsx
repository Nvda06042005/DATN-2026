/**
 * Bước 1/4 · Nghe kể chuyện (30/11/2026, theo yêu cầu người dùng; tên cũ: Quân lệnh):
 *   Rồng Con chào ("Xin chào!") → kể "nguồn gốc" từng trang kèm tranh của website (máy chủ gửi câu chuyện của chặng) → học sinh bấm nhận nhiệm vụ
 *   → nối tiếp ngay trò câu cá: 3 lượt, lượt nào cũng dính, máy chủ chọn ngẫu nhiên 3 món trợ giúp quiz khác nhau → sang bước 2 Học thẻ kiến thức.
 *   01/01/2027 (người dùng: "Toàn bộ nào hỗ trợ quiz á thì cho rồng con câu cá với những đồ vật ngẫu nhiên", "những đồ dùng đó vẫn có trong kho đồ nha là số
 *   bao nhiêu á"): câu được mọi món trợ giúp của Cửa hàng (Gợi ý 50/50, thang gợi ý, ba quyền hỏi ý kiến, Đồng Hồ Cát, Nhân Đôi Kinh Nghiệm); món câu được
 *   vào thẳng Kho đồ (không còn túi riêng của chặng), dùng được ở mọi chặng và lần sau; sau mỗi lần câu hiện số em đang có.
 *   Mỗi chặng câu một lượt (3 món) mỗi ngày – máy chủ chặn lượt mới trong ngày (`again`), để đồ miễn phí không câu được vô hạn.
 * Người kể chuyện là Rồng Con – linh vật Đông A, cùng nhân vật em điều khiển trên bản đồ (01/12/2026, người dùng gửi ảnh: "đổi thành con rồng";
 * trước đó là cậu bé Sửu Nhi). Phần câu cá chỉ là hiệu ứng: kết quả do máy chủ quyết định khi giật cần.
 * Cùng ngày (người dùng gửi video mẫu có robot hướng dẫn + 8 tranh câu chuyện: "làm thành video tương tự nhưng là con rồng, chi tiết, có thể skip"):
 * vào bước 1 là video "Rồng Con kể chuyện" (`SagaStoryVideo.tsx`) – Rồng Con đọc đủ nguyên văn từng trang kèm tranh chuyển động và phụ đề;
 * "Đọc từng trang" vẫn mở bản đọc như cũ.
 * 09/12/2026 (người dùng): video và bản đọc có 3 – 5 câu hỏi xen giữa, không bỏ qua được; xem / đọc xong thì máy chủ ghi nhận và em được một ngôi sao,
 * rồi mới nhận nhiệm vụ, câu cá. Bản đọc: trang mới phải đọc ít giây mới bấm Trang sau được.
 * 12/12/2026 (người dùng gửi ảnh video tương tác H5P: "video chạy tương tác trong video luôn, đọc trang cũng vậy … chọn sai thì tua lại câu sai cho nghe lại
 * và làm lại … xong 3-5 câu thì hiện bảng tổng kết"; "xếp diễn biến cho vô chung video, xóa mục số 3"):
 *   – câu hỏi hiện ngay trong khung video / khung tranh của bản đọc; chọn sai thì video tua về câu có đáp án, bản đọc tô vàng câu đó để em đọc lại rồi chọn lại;
 *   – hết video / hết trang cuối: Xếp diễn biến (trước là bước 3 riêng) → bảng tổng kết điểm → hộp "Kết thúc?" → ngôi sao (`StoryFinale`);
 *   – đầu trang là `StageBar` (đường dẫn, tên bước, bốn bước, các phần của bước 1), cuối trang `StepNav` (Bước trước / Bước sau) như trang hoạt động Moodle.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import Svg, { Ellipse, Line, Path, Circle } from 'react-native-svg';
import { BookOpen, Check, ChevronLeft, ChevronRight, CircleHelp, Fish, Play, RotateCcw, ScrollText, Sparkles, Stamp, Star } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { Flash, LoadState, SagaPage, TOUCH, reveal, useFlash, useKeys, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { StageBar, StepNav } from '@/components/portal/SagaSteps';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { HALL_ART } from '@/components/portal/HallMedia';
import { AVATAR_ART, SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { QuestionCard, StoryFinale, StoryVideo, lineSpan, type StoryArt } from '@/components/portal/SagaStoryVideo';
import { CastCameos, CastFigure, CastMap, containBox, useCastLead } from '@/components/portal/SagaCast';
import { sentencesOf } from '@/lib/story-cast';
import { Txt } from '@/components/ui';
import { useReduceMotion } from '@/hooks/use-motion';
import { play } from '@/lib/saga-sound';
import type { FishCode, FishItem, FishResult, StageDetail, StoryAnswer, StoryCheck, StoryCheckResult, StoryPage, StudyBoostersView } from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };

/** Rồng Con: ảnh có sẵn của bộ ảnh học sinh (vuông, nền trong suốt) – cùng nhân vật đi trên bản đồ chiến dịch */
export const RONG_CON_ART: ImageSourcePropType = AVATAR_ART['rong-con-vui'];

/**
 * Mã tranh của câu chuyện (content.story.pages[].art) → tranh của website. 13/12/2026: ba ảnh tên cũ đặt nhầm (thật ra là Trần Thánh Tông, Thoát Hoan, Ô Mã Nhi)
 * đã đổi tên; trang về Trần Quang Khải, Trần Nhật Duật, Yết Kiêu dùng ảnh chibi đúng người người dùng gửi cùng ngày (`HALL_ART.tranQuangKhai`…).
 */
const STORY_ART: Record<string, ImageSourcePropType> = {
  citadel: HALL_ART.citadel, 'tran-thu-do': HALL_ART.tranThuDo, 'vua-tran': HALL_ART.vuaTran, 'tran-hung-dao': HALL_ART.tranHungDao,
  'tran-nhan-tong': HALL_ART.tranNhanTong, 'tran-quang-khai': HALL_ART.tranQuangKhai, 'tran-khanh-du': HALL_ART.tranKhanhDu, 'tran-nhat-duat': HALL_ART.tranNhatDuat,
  'yet-kieu': HALL_ART.yetKieu, 'tuong-nguyen-mong': HALL_ART.tuongNguyenMong, 'bach-dang': HALL_ART.sceneBachDang, river: HALL_ART.sceneRiver, march: HALL_ART.sceneMarch,
  fleet: HALL_ART.sceneFleet, 'map-1': HALL_ART.map1, 'map-2': HALL_ART.map2, 'map-3': HALL_ART.map3,
};
const MAP_ART: Record<number, ImageSourcePropType> = { 1: HALL_ART.map1, 2: HALL_ART.map2, 3: HALL_ART.map3 };
/** Tranh chân dung (dọc): hiện trọn hình trên nền giấy thay vì cắt khung ngang */
const PORTRAIT_ART = new Set(['tran-thu-do', 'vua-tran', 'tran-hung-dao', 'tran-nhan-tong', 'tran-quang-khai', 'tran-khanh-du', 'tran-nhat-duat', 'yet-kieu', 'tuong-nguyen-mong', 'map-1', 'map-2', 'map-3']); // chân dung và bản đồ: hiện trọn hình
/** Tỉ lệ rộng / cao của tranh (đo từ tệp ảnh) – video dùng để lia máy: tranh cảnh dọc 4:5, tranh Hoàng thành toàn cảnh 3:1, chân dung 2:3 */
const STORY_ASPECT: Record<string, number> = { citadel: 3.003, 'bach-dang': 0.8, river: 0.8, march: 0.8, fleet: 0.8, 'map-1': 1.427, 'map-2': 0.675, 'map-3': 1.336 };
const MAP_ASPECT: Record<number, number> = { 1: 1.427, 2: 0.675, 3: 1.336 };
/** Tranh của một trang truyện hoặc một thẻ kiến thức: tranh cảnh lấp khung, chân dung nền trong suốt, bản đồ hiện trọn */
export function storyArt(p: Pick<StoryPage, 'art'>, campaignNo: number): StoryArt {
  const key = p.art && STORY_ART[p.art] ? p.art : null;
  if (!key) return MAP_ART[campaignNo] ? { src: MAP_ART[campaignNo], fit: 'map', aspect: MAP_ASPECT[campaignNo] } : { src: HALL_ART.sceneMarch, fit: 'scene', aspect: 0.8 };
  if (key.startsWith('map-')) return { src: STORY_ART[key], fit: 'map', aspect: STORY_ASPECT[key] ?? 1.4 };
  if (PORTRAIT_ART.has(key)) return { src: STORY_ART[key], fit: 'portrait', aspect: 0.667 };
  return { src: STORY_ART[key], fit: 'scene', aspect: STORY_ASPECT[key] ?? 0.8 };
}

type Phase = 'hello' | 'story' | 'star' | 'order' | 'fish' | 'bag' | 'timeline';
/** Giây phải đọc một trang chưa đọc trong bản đọc (khoảng 8 chữ mỗi giây, ít nhất 4 giây, nhiều nhất 20 giây) */
const readWait = (text: string): number => Math.min(20, Math.max(4, Math.round(text.trim().split(/\s+/).length / 8)));
/** Nền tối của khung video / khung tranh khi câu hỏi hoặc phần cuối hiện trong khung */
const FRAME_DARK = '#22394a';

/** Bong bóng lời Rồng Con cạnh ảnh */
const RongConSays: React.FC<{ text: string; size?: number; testID?: string }> = ({ text, size = 108, testID }) => (
  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }} testID={testID}>
    <Image source={RONG_CON_ART} style={{ width: Math.round(size * 0.86), height: Math.round(size * 0.86) }} resizeMode="contain" accessibilityLabel="Rồng Con" />
    <View style={{ flex: 1, backgroundColor: S.white, borderRadius: 16, borderWidth: 2, borderColor: S.line2, padding: 12, marginBottom: 14 }}>
      <Txt f="heavy" size={11.5} color={S.deep} style={{ letterSpacing: 1 }}>RỒNG CON</Txt>
      <Txt size={15} color={S.ink} style={{ lineHeight: 22 }} accessibilityLiveRegion="polite">{text}</Txt>
    </View>
  </View>
);

/** Cảnh bờ sông câu cá: mặt nước, lau sậy, phao câu nhấp nhô; `bite` = cá đang cắn câu (phao giật mạnh) */
const Pond: React.FC<{ width: number; cast: boolean; bite: boolean; still: boolean }> = ({ width, cast, bite, still }) => {
  const h = Math.round(Math.min(260, Math.max(190, width * 0.42)));
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still || !cast) { bob.setValue(0); return undefined; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: bite ? 160 : 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
      Animated.timing(bob, { toValue: 0, duration: bite ? 160 : 900, easing: Easing.inOut(Easing.sin), useNativeDriver: false }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [bob, cast, bite, still]);
  const waterTop = Math.round(h * 0.46);
  const floatX = Math.round(width * 0.66), floatY = waterTop + Math.round(h * 0.2);
  const kidW = Math.round(h * 0.52), kidH = kidW; // ảnh Rồng Con vuông
  const kidLeft = Math.round(width * 0.06), kidTop = h - kidH - 6;
  // chân trước của Rồng Con (giữa thân, ngang bụng) – cần câu vẽ dưới ảnh nên trông như rồng ôm cần
  const hand = { x: kidLeft + Math.round(kidW * 0.56), y: kidTop + Math.round(kidH * 0.66) };
  const rodTip = { x: Math.round(Math.max(hand.x + 90, width * 0.44)), y: Math.round(h * 0.1) };
  return (
    <View style={{ width, height: h, borderRadius: 18, overflow: 'hidden', backgroundColor: '#cfe9f2' }} testID="fish-pond"
      accessible accessibilityLabel={!cast ? 'Bờ sông, Rồng Con cầm cần câu' : bite ? 'Phao giật mạnh: cá đã cắn câu' : 'Phao câu đang nổi trên mặt nước'}>
      <Svg width={width} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Path d={`M0 ${waterTop - 30} Q ${width * 0.3} ${waterTop - 64} ${width * 0.55} ${waterTop - 34} T ${width} ${waterTop - 40} L ${width} ${waterTop} L 0 ${waterTop} Z`} fill="#8fbf7a" />
        <Path d={`M0 ${waterTop} L ${width} ${waterTop} L ${width} ${h} L 0 ${h} Z`} fill="#3f8fb0" />
        {[0.18, 0.4, 0.72, 0.88].map((x, i) => (
          <Path key={i} d={`M ${width * x - 26} ${waterTop + 22 + i * 14} q 13 -6 26 0 t 26 0`} stroke="#9fd3e6" strokeWidth={2} fill="none" opacity={0.7} />
        ))}
        <Path d={`M0 ${h} L0 ${waterTop - 12} Q ${width * 0.12} ${waterTop - 8} ${width * 0.3} ${waterTop + 4} L ${width * 0.34} ${h} Z`} fill="#b98a55" />
        {[0.06, 0.1, 0.14, 0.9, 0.94].map((x, i) => (
          <Line key={`r${i}`} x1={width * x} y1={h} x2={width * x + (i % 2 ? 6 : -4)} y2={waterTop - 26 - (i % 3) * 10} stroke="#5d7a2c" strokeWidth={3} strokeLinecap="round" />
        ))}
        {cast ? <Line x1={rodTip.x} y1={rodTip.y} x2={floatX} y2={floatY - 6} stroke="#2b1d12" strokeWidth={1.4} /> : null}
        <Line x1={hand.x} y1={hand.y} x2={rodTip.x} y2={rodTip.y} stroke="#6b4423" strokeWidth={4} strokeLinecap="round" />
        {cast ? <Ellipse cx={floatX} cy={floatY + 7} rx={bite ? 22 : 14} ry={bite ? 6 : 4} stroke="#d8f1fa" strokeWidth={2} fill="none" opacity={0.85} /> : null}
      </Svg>
      {cast ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: floatX - 8, top: floatY - 22, transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, bite ? 9 : 4] }) }] }}>
          <Svg width={16} height={26}><Circle cx={8} cy={8} r={7} fill="#d6281e" stroke="#ffffff" strokeWidth={2} /><Line x1={8} y1={15} x2={8} y2={25} stroke="#ffffff" strokeWidth={2} /></Svg>
        </Animated.View>
      ) : null}
      <Image source={RONG_CON_ART} style={{ position: 'absolute', left: kidLeft, top: kidTop, width: kidW, height: kidH }} resizeMode="contain" accessibilityLabel="Rồng Con đang câu cá" />
    </View>
  );
};

/** Thẻ một món câu được (ảnh vật phẩm của Cửa hàng + công dụng); `qty` = số em đang có trong Kho đồ (01/01/2027) */
const CatchCard: React.FC<{ item: FishItem; fresh?: boolean; qty?: number | null }> = ({ item, fresh = false, qty = null }) => {
  const pop = useRef(new Animated.Value(fresh ? 0 : 1)).current;
  const still = useReduceMotion();
  useEffect(() => {
    if (!fresh || still) { pop.setValue(1); return; }
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 120, useNativeDriver: false }).start();
  }, [pop, fresh, still]);
  const art = SHOP_ITEM_ART[item.code];
  return (
    <Animated.View style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }], opacity: pop }} testID={`fish-catch-${item.code}`}>
      <BlockCard color={item.color} pad={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {art ? <Image source={art} style={{ width: 54, height: 54 }} resizeMode="contain" accessibilityLabel={item.name} /> : <Fish size={40} color={item.color} />}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt f="heavy" size={15.5} color={S.ink}>{item.name}</Txt>
          <Txt f="bold" size={12} color={item.color}>{item.badge}</Txt>
          <Txt size={13} color={S.muted} style={{ lineHeight: 18 }}>{item.description}</Txt>
          {qty !== null ? <Txt f="bold" size={12.5} color={S.greenInk} testID="fish-catch-qty">Đã cất vào Kho đồ · Đang có {qty}</Txt> : null}
        </View>
      </BlockCard>
    </Animated.View>
  );
};

/**
 * Chữ một trang của bản đọc; `mark` = đoạn [đầu, cuối) tô vàng (câu có đáp án em cần đọc lại).
 * 12/12/2026 (nhân vật đi theo câu): câu đang sáng (`now`) là câu tranh phía trên đang diễn – nền xanh nhạt; bấm một câu để tranh diễn câu đó.
 */
const PageText: React.FC<{ text: string; mark: [number, number] | null; sentences: string[]; now: number; onPick: (i: number) => void }> = ({ text, mark, sentences, now, onPick }) => {
  if (mark) {
    return (
      <Txt f="serif" size={17} color={S.ink} style={{ lineHeight: 28 }} testID="story-page-text">
        {text.slice(0, mark[0])}
        <Txt f="serif" size={17} color={S.ink} testID="story-line-hl" accessibilityLabel={`Câu tô vàng: ${text.slice(mark[0], mark[1])}`}
          style={{ lineHeight: 28, backgroundColor: '#ffe08a', borderRadius: 4, fontWeight: '700' }}>{text.slice(mark[0], mark[1])}</Txt>
        {text.slice(mark[1])}
      </Txt>
    );
  }
  return (
    <Txt f="serif" size={17} color={S.ink} style={{ lineHeight: 28 }} testID="story-page-text">
      {sentences.map((x, i) => (
        <Txt key={i} f="serif" size={17} color={S.ink} onPress={() => onPick(i)} testID={i === now ? 'story-sentence-now' : undefined}
          accessibilityRole="button" accessibilityLabel={`Câu ${i + 1}${i === now ? ' (tranh đang diễn câu này)' : ''}: ${x}`}
          style={{ lineHeight: 28, ...(i === now ? { backgroundColor: '#dff0fa', borderRadius: 4 } : {}) }}>{x}{i + 1 < sentences.length ? ' ' : ''}</Txt>
      ))}
    </Txt>
  );
};

/** Số em đang có trong Kho đồ của từng món trợ giúp (Gợi ý 50/50 đếm trong Kho đồ của Cửa hàng, các món khác trong vật phẩm hỗ trợ học tập) */
const khoOf = (v: StudyBoostersView): Partial<Record<FishCode, number>> => ({ 'goi-y-50-50': v.hints_50_50, ...Object.fromEntries(v.items.map((i) => [i.code, i.qty ?? 0])) });

/** Bản đọc: mỗi câu diễn trên tranh khoảng bao lâu (theo số chữ, chừng 3 chữ mỗi giây) */
const sentenceMs = (x: string): number => Math.min(9000, Math.max(2600, x.trim().split(/\s+/).length * 330));

export const QuanLenhScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const still = useReduceMotion();
  const { width } = useWindowDimensions();
  const narrow = width < 760;
  const data = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const d = data.data;
  const ql = d?.quan_lenh ?? null;
  const story = ql?.story ?? null;
  const checks: StoryCheck[] = ql?.checks ?? [];
  const [phase, setPhase] = useState<Phase>('hello');
  const [page, setPage] = useState(0);
  const [stamped, setStamped] = useState(false);
  const [caught, setCaught] = useState<FishItem[] | null>(null);
  const [lastCatch, setLastCatch] = useState<FishItem | null>(null);
  const [cast, setCast] = useState(false);
  const [bite, setBite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [freshRun, setFreshRun] = useState(false);
  /** số em đang có trong Kho đồ của từng món (01/01/2027: đồ câu được vào thẳng Kho đồ) */
  const [kho, setKho] = useState<Partial<Record<FishCode, number>>>({});
  /** máy chủ báo sau lượt câu thứ 3: hôm nay còn câu lượt mới ở chặng này được không (null = theo dữ liệu chặng) */
  const [againNow, setAgainNow] = useState<boolean | null>(null);
  const [flash, setFlash] = useFlash();
  const [pondW, setPondW] = useState(0);
  /** câu hỏi em đã trả lời (máy chủ gửi kèm đáp án đúng và lời giải khi em chọn đúng; chọn sai thì chỉ có câu cần nghe / đọc lại) */
  const [answers, setAnswers] = useState<Record<string, StoryAnswer>>({});
  /**
   * 12/12/2026 (người dùng: "dù mới học hay học lại thì cũng có sự tương tác trả lời quiz từ 3 đến 5 câu"): câu đã đúng ở lần xem trước vẫn được hỏi lại
   * mỗi lần xem / đọc lại – đây là câu trả lời của lần xem này (không đổi điểm lần đầu). Đang học lại thì bắt đầu từ các câu đã trả lời lại (máy chủ nhớ).
   */
  const [again, setAgain] = useState<Record<string, StoryAnswer>>({});
  /** đã xem / đọc xong (có sao) */
  const [watched, setWatched] = useState(false);
  const [star, setStar] = useState<{ right: number; total: number; xp: number; first: boolean; mode: 'video' | 'read' } | null>(null);
  /** bản đọc: câu hỏi đang hiện trong khung tranh, vừa chọn sai, đang đọc lại câu tô vàng, đã tới phần cuối; trang xa nhất đã đọc; giây còn phải đọc */
  const [askAt, setAskAt] = useState<StoryCheck | null>(null);
  const [wrongNow, setWrongNow] = useState(false);
  const [rereading, setRereading] = useState(false);
  const [readEnd, setReadEnd] = useState(false);
  const [readTo, setReadTo] = useState(0);
  const [wait, setWait] = useState(0);
  const [asking, setAsking] = useState(false);
  const [frameW, setFrameW] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!ql?.watch) return;
    setAnswers((a) => ({ ...ql.watch!.answers, ...a }));
    if (ql.watch.done) setWatched(true);
    if (ql.watch.relearn?.replay) setAgain((g) => ({ ...ql.watch!.relearn!.replay!, ...g }));
  }, [ql?.watch]);
  /** đang học lại: sai 3 lần ở Xếp diễn biến hoặc đã dùng hết lượt quiz tổng – phải trả lời lại đủ câu hỏi */
  const relearn = ql?.watch?.relearn ?? null;
  /** câu hỏi của lần xem này: câu đã đúng lần trước thì lấy câu trả lời lại (chưa trả lời lại = hỏi lại), câu chưa đúng thì lấy như cũ */
  const viewAnswers = useMemo(() => {
    const out: Record<string, StoryAnswer> = {};
    for (const c of checks) {
      const first = answers[c.id];
      if (first?.ok) { if (again[c.id]) out[c.id] = again[c.id]; } else if (first) out[c.id] = first;
    }
    return out;
  }, [checks, answers, again]);
  /** bắt đầu xem / đọc lại từ đầu: hỏi lại mọi câu (đang học lại thì giữ các câu máy chủ đã nhớ) */
  const restartAsk = (): void => setAgain(relearn?.replay ? { ...relearn.replay } : {});

  const pages = story?.pages ?? [];
  const casts = caught ?? ql?.casts ?? [];
  const total = ql?.total ?? 3;
  const runDone = casts.length >= total;
  /** lượt đã đủ 3 món mà hôm nay chưa câu ở chặng này: được câu lượt mới (mỗi chặng một lượt mỗi ngày) */
  const canAgain = againNow ?? ql?.again ?? false;
  // màn "Đồ Rồng Con vừa câu được": lấy số em đang có trong Kho đồ của từng món
  useEffect(() => {
    if (phase !== 'bag') return undefined;
    let live = true;
    saga.boosters(session.token).then((v) => { if (live) setKho(khoOf(v)); }).catch(() => undefined);
    return () => { live = false; };
  }, [phase, session.token]);
  /** chặng đã câu cá trước khi có câu hỏi trong video (trước 09/12/2026): không bắt xem lại */
  const legacy = Boolean(ql?.done) && !watched;
  /** Xếp diễn biến ở cuối video: chặng có từ 3 sự kiện; độ chính xác tốt nhất nếu em đã xếp xong */
  const tlEvents = d?.timeline?.events ?? 0;
  const tlBest = d?.timeline?.passed ? d.timeline.best : null;
  const goLesson = (): void => { nav.refresh(); nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'luyen' }, 'push'); };

  // ---------------------------------------------------------------- câu hỏi trong video / bản đọc
  /** trả lời đúng được hồi tim (13/12/2026, thay cho ô thẻ đã bỏ): cập nhật số tim ở đầu trang và báo cho em */
  const heartNews = (r: StoryCheckResult): void => {
    if (r.hearts) nav.patchHud({ hearts: r.hearts });
    if (r.heart_gain) setFlash(`Đúng rồi! Em được thêm ${r.heart_gain} tim (${r.hearts?.current ?? ''}/${r.hearts?.max ?? ''}).`);
  };
  const answer = async (check: StoryCheck, choice: string): Promise<StoryAnswer | null> => {
    try {
      const r = await saga.storyCheck(session.token, stageId, check.id, choice);
      if (r.replay) {
        // hỏi lại câu đã đúng lần trước: chỉ đổi câu trả lời của lần xem này
        const prev = again[check.id];
        const wrong = r.correct ? (prev?.wrong ?? []) : [...new Set([...(prev?.wrong ?? []), choice])];
        const got: StoryAnswer = { chosen: choice, ok: r.correct, first: false, tries: wrong.length + (r.correct ? 1 : 0), wrong, correct_id: r.correct_id, explain: r.explain, line: r.line };
        setAgain((g) => ({ ...g, [check.id]: got }));
        play(r.correct ? 'right' : 'wrong');
        heartNews(r);
        if (r.relearn_done) { setFlash('Em đã học lại xong! Giờ em làm tiếp được rồi.'); data.reload(); }
        return got;
      }
      const got: StoryAnswer = { chosen: r.chosen, ok: r.correct, first: r.first_try, tries: r.tries, wrong: r.wrong, correct_id: r.correct_id, explain: r.explain, line: r.line };
      setAnswers((a) => ({ ...a, [check.id]: got }));
      play(r.correct ? 'right' : 'wrong');
      heartNews(r);
      return got;
    } catch (e) {
      if ((e as { status?: number }).status === 401) session.expired();
      setFlash(errorMessage(e));
      return null;
    }
  };
  /** bấm Kết thúc ở bảng tổng kết: máy chủ ghi nhận (lần đầu được sao và 5 điểm kinh nghiệm) rồi hiện ngôi sao */
  const finish = async (mode: 'video' | 'read'): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await saga.storyDone(session.token, stageId, mode);
      setWatched(true);
      setStar({ right: r.right, total: r.total, xp: r.xp, first: r.first, mode });
      setPhase('star');
      setReadEnd(false);
      data.reload();
      play('reward');
      if (r.xp) nav.refresh();
    } catch (e) {
      if ((e as { status?: number }).status === 401) session.expired();
      setFlash(errorMessage(e));
    } finally { setBusy(false); }
  };
  /** bản đọc: câu hỏi ngay sau trang `n` mà em chưa trả lời đúng */
  const askAfter = (n: number, skip?: string): StoryCheck | null => checks.find((x) => x.page === n + 1 && !viewAnswers[x.id]?.ok && x.id !== skip) ?? null;
  // trang mới chưa đọc: chờ ít giây mới bấm Trang sau (đã có sao thì đọc tự do)
  useEffect(() => {
    if (phase !== 'story' || readEnd || (watched && !relearn) || page < readTo || !pages[page]) { setWait(0); return undefined; }
    setWait(readWait(pages[page].text));
    const t = setInterval(() => setWait((w) => { if (w <= 1) { clearInterval(t); return 0; } return w - 1; }), 1000);
    return () => clearInterval(t);
  }, [phase, page, readTo, watched, pages, readEnd, relearn]);
  // sang trang đọc mới / tới phần cuối: điện thoại đang đứng ở nút cuối trang cũ thì cuộn lên cho thấy tranh và đầu trang mới
  useEffect(() => {
    if (phase !== 'story') return undefined;
    const t = setTimeout(() => reveal(readEnd ? 'order-read-end' : 'order-story', 'top', still), 60);
    return () => clearTimeout(t);
  }, [phase, page, readEnd, still]);
  // đọc lại câu tô vàng: cuộn tới câu đó
  useEffect(() => {
    if (!rereading) return undefined;
    const t = setTimeout(() => reveal('story-line-hl', 'near', still) || reveal('story-page-text', 'near', still), 80);
    return () => clearTimeout(t);
  }, [rereading, still]);
  const nextPage = (): void => {
    setReadTo((r) => Math.max(r, page + 1));
    if (page + 1 < pages.length) { setPage(page + 1); play('tap'); } else { setReadEnd(true); play('step'); }
  };
  const turnPage = (): void => {
    if (wait > 0) return;
    const q = askAfter(page);
    if (q) { setAskAt(q); setWrongNow(false); setRereading(false); play('tap'); return; }
    nextPage();
  };
  const pickRead = async (choice: string): Promise<void> => {
    if (!askAt || asking || viewAnswers[askAt.id]?.ok) return;
    setAsking(true);
    try {
      const got = await answer(askAt, choice);
      if (got && !got.ok) setWrongNow(true);
    } finally { setAsking(false); }
  };
  /** đã đúng: câu khác của cùng trang (phòng xa) hoặc sang trang sau / phần cuối */
  const afterAsk = (): void => {
    const more = askAfter(page, askAt?.id);
    if (more) { setAskAt(more); setWrongNow(false); setRereading(false); return; }
    setAskAt(null); setWrongNow(false); setRereading(false);
    nextPage();
  };
  const openRead = (): void => { restartAsk(); setPage(0); setAskAt(null); setWrongNow(false); setRereading(false); setReadEnd(false); setPhase('story'); play('tap'); };

  // ---------------------------------------------------------------- nhận nhiệm vụ, câu cá
  // vào cảnh câu cá: lượt đang dở thì câu tiếp; lượt cũ đã đủ 3 món thì câu lượt mới nếu hôm nay chưa câu ở chặng này,
  // không thì mở màn đồ vừa câu (đồ đã câu vẫn nằm trong Kho đồ)
  const startFishing = (): void => {
    if (runDone && !canAgain) { setPhase('bag'); return; }
    setFreshRun(runDone);
    if (runDone) setCaught([]);
    setLastCatch(null);
    setPhase('fish');
  };
  const accept = (): void => {
    if (stamped) return;
    setStamped(true);
    play('step');
    timer.current = setTimeout(startFishing, still ? 0 : 900);
  };
  const throwLine = (): void => {
    if (busy || cast) return;
    setLastCatch(null);
    setCast(true);
    setBite(false);
    play('tap');
    // chờ cá cắn câu 1–2,4 giây (hiệu ứng; kết quả do máy chủ quyết định khi giật cần)
    timer.current = setTimeout(() => { setBite(true); play('step'); }, still ? 0 : 1000 + Math.round(Math.random() * 1400));
  };
  const pull = async (): Promise<void> => {
    if (busy || !bite) return;
    setBusy(true);
    try {
      const r: FishResult = await saga.fish(session.token, stageId, freshRun && (caught?.length ?? 0) === 0);
      setFreshRun(false);
      setCaught(r.caught);
      setLastCatch(r.item);
      setKho((k) => ({ ...k, [r.item.code]: r.qty }));
      if (r.done && typeof r.again === 'boolean') setAgainNow(r.again);
      play('reward');
      if (r.done) { nav.refresh(); data.reload(); }
    } catch (e) {
      if ((e as { status?: number }).status === 401) session.expired();
      setFlash(errorMessage(e));
      data.reload();
    } finally {
      setBusy(false); setCast(false); setBite(false);
    }
  };
  useKeys((k) => {
    if (k !== 'Enter' && k !== ' ') return;
    if (phase === 'fish') { if (bite) void pull(); else if (!cast && !runDone) throwLine(); }
  }, phase === 'fish');

  const sayFish = useMemo(() => {
    if (runDone) return `Câu đủ ${total} món rồi! Cả ${total} món đã vào Kho đồ, em dùng được khi làm quiz tổng ở mọi chặng, cả lần sau nhé.`;
    if (bite) return 'Phao giật rồi! Bấm “Giật cần” nhanh lên!';
    if (cast) return 'Suỵt… chờ cá cắn câu nhé…';
    if (lastCatch) {
      const have = kho[lastCatch.code];
      return `Dính “${lastCatch.name}”! Đã cất vào Kho đồ${have ? ` · Đang có ${have}` : ''}. Còn ${total - casts.length} lượt câu nữa.`;
    }
    return `Ra bờ sông câu gợi ý nào! Em có ${total} lượt, lượt nào cũng được một món trợ giúp ngẫu nhiên, cất thẳng vào Kho đồ.`;
  }, [runDone, bite, cast, lastCatch, total, casts.length, kho]);

  const allRight = checks.every((c) => answers[c.id]?.ok);
  const seen = watched || legacy;
  const tlDone = tlEvents < 3 || tlBest !== null || seen;
  const watching = phase === 'hello' || phase === 'story';
  const relearnTl = Boolean(relearn?.timeline);
  // 12/12/2026 (người dùng: "những chỗ này cho back qua back lại hiện tại chưa bấm được"): bấm một phần để mở phần đó – Xem chuyện luôn mở được,
  // Xếp diễn biến khi đã trả lời đúng các câu hỏi (đang học lại thì phải trả lời lại trước), Nhận nhiệm vụ / Câu gợi ý khi đã xem xong
  const openFish = (): void => { if (runDone) setPhase('bag'); else startFishing(); };
  const parts: Array<{ key: string; label: string; done: boolean; now: boolean; onPress?: () => void; locked?: boolean }> = [
    { key: 'xem', label: 'Xem chuyện', done: seen || allRight && checks.length > 0, now: watching && !(seen || allRight && checks.length > 0) || phase === 'hello', onPress: () => setPhase('hello') },
    ...(tlEvents >= 3 ? [{ key: 'tl', label: 'Xếp diễn biến', done: tlDone && !relearnTl, now: phase === 'timeline' || watching && allRight && !tlDone && phase !== 'hello',
      locked: !(allRight || seen) || relearnTl, onPress: () => { setPhase('timeline'); play('tap'); } }] : []),
    { key: 'lenh', label: 'Nhận nhiệm vụ', done: stamped || ql?.done === true, now: phase === 'order' || phase === 'star', locked: !seen, onPress: () => { setStamped(false); setPhase('order'); } },
    { key: 'cau', label: 'Câu gợi ý', done: runDone, now: phase === 'fish' || phase === 'bag', locked: !(stamped || ql?.done === true || casts.length > 0), onPress: openFish },
  ];
  const firstCount = checks.filter((c) => answers[c.id]?.ok && answers[c.id]?.first).length;
  const finale = (mode: 'video' | 'read', onReplay: () => void, replayLabel: string, startAt?: 'timeline'): React.ReactNode => (
    <StoryFinale session={session} stageId={stageId} narrow={narrow} mode={mode} checks={checks} answers={answers} events={tlEvents} passedBest={tlBest}
      busy={busy} error={flash} onFinish={() => { void finish(mode); }} onReplay={onReplay} replayLabel={replayLabel} onTimeline={() => data.reload()}
      relearn={relearnTl} onFailed={() => data.reload()} startAt={startAt} />
  );

  // bản đọc: câu đang hỏi và câu tô vàng (chỉ khi em đã chọn sai câu này)
  const cur = pages[page];
  // bản đọc: câu đang diễn trên tranh (nhân vật đi theo câu, 12/12/2026) – tự sang câu sau theo độ dài câu; bấm một câu để tranh diễn câu đó
  const sentences = useMemo(() => sentencesOf(cur?.text ?? ''), [cur?.text]);
  const [readCue, setReadCue] = useState(0);
  useEffect(() => { setReadCue(0); }, [page, phase]);
  useEffect(() => {
    if (phase !== 'story' || readEnd || askAt || readCue + 1 >= sentences.length) return undefined;
    const t = setTimeout(() => setReadCue((n) => n + 1), sentenceMs(sentences[readCue] ?? ''));
    return () => clearTimeout(t);
  }, [phase, readEnd, askAt, readCue, sentences]);
  const readText = sentences[readCue] ?? '';
  const readLead = useCastLead(`read-${d?.code ?? ''}-${page}`, cur?.art ?? null, campaignNo, readText);
  const readArt = cur ? storyArt(cur, campaignNo) : null;
  const askAns = askAt ? viewAnswers[askAt.id] ?? null : null;
  const mark = cur && askAt && !askAns?.ok && askAns?.line ? lineSpan(cur.text, askAns.line) : null;
  const H = frameW ? Math.round((frameW * 9) / 16) : 0;

  return (
    <SagaPage testID="saga-order" max={860}>
      <StageBar session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={1} detail={d} parts={d && story ? parts : undefined} />
      {!d || !story ? <LoadState loading={data.loading} error={data.error ?? (d && !story ? 'Chặng này chưa có câu chuyện. Em tải lại trang nhé.' : null)} onRetry={data.reload} /> : (
        <View style={{ gap: 14 }}>
          {phase !== 'fish' ? <Flash text={flash} /> : null}

          {phase === 'hello' ? (
            <>
              <BlockCard pad={0} style={{ overflow: 'hidden' }} testID="order-hello">
                <StoryVideo code={d.code} story={story} stageTitle={d.title} place={d.place} dateLabel={d.date_label} order={d.order} campaignNo={campaignNo}
                  artOf={(p) => storyArt(p, campaignNo)} checks={checks} answers={viewAnswers} onAnswer={answer} watched={watched} who={session.user.id}
                  relearn={Boolean(relearn)} onRestart={restartAsk} finale={(replay) => finale('video', replay, 'Xem lại video')} onRead={openRead} />
              </BlockCard>
              {relearn ? (
                <BlockCard pad={14} color={S.goldDeep} bg="#fff8e6" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }} testID="order-relearn">
                  <RotateCcw size={26} color={S.goldInk} />
                  <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
                    <Txt f="heavy" size={15.5} color={S.ink}>Em đang học lại</Txt>
                    <Txt size={14} color={S.ink} style={{ lineHeight: 20 }}>
                      Xem lại câu chuyện và trả lời lại {relearn.left} câu hỏi {relearn.timeline ? 'để xếp lại diễn biến' : `để có thêm 3 lượt làm quiz tổng`}.
                    </Txt>
                  </View>
                </BlockCard>
              ) : null}
              {seen && !relearn ? (
                <BlockCard pad={14} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }} testID="order-watched">
                  {watched ? <Star size={30} color={S.gold} fill={S.gold} /> : <Check size={28} color={S.greenDeep} strokeWidth={3} />}
                  <Txt f="bold" size={15} color={S.ink} style={{ flex: 1, minWidth: 180 }}>{watched ? 'Em đã xem xong câu chuyện này. Xem lại bao nhiêu lần cũng được, câu hỏi vẫn hiện để em ôn.' : 'Em đã xong bước này từ trước.'}</Txt>
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    <GameButton title="Nhận nhiệm vụ" icon={Stamp} size="md" onPress={() => { setStamped(false); setPhase('order'); }} testID="order-skip-watched" />
                    {ql?.done ? <GameButton title="Sang bước 2" icon={ChevronRight} tone="paper" size="md" onPress={goLesson} testID="order-skip-to-lesson" /> : null}
                  </View>
                </BlockCard>
              ) : null}
            </>
          ) : null}

          {phase === 'story' && cur && !readEnd ? (
            <BlockCard pad={0} style={{ overflow: 'hidden' }} testID="order-story">
              {/* khung tranh: câu hỏi hiện ngay trong khung (tranh mờ phía sau), khung cao thêm khi câu hỏi dài – như video */}
              <View onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w !== frameW) setFrameW(w); }}
                style={{ width: '100%', ...(H ? { minHeight: H } : { aspectRatio: 16 / 9 }), backgroundColor: askAt && !rereading ? FRAME_DARK : S.paper2, overflow: 'hidden' }}>
                <View style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: H || '100%', opacity: askAt && !rereading ? 0.45 : 1 }}>
                  {readArt?.fit === 'portrait' && frameW && H ? (
                    <CastFigure person={readLead} fallback={readArt.src} w={frameW} h={H} still={still} label={`Tranh minh họa: ${cur.title}`} />
                  ) : (
                    <Image source={storyArt(cur, campaignNo).src} style={{ width: '100%', height: '100%' }}
                      resizeMode={cur.art && PORTRAIT_ART.has(cur.art) ? 'contain' : 'cover'} accessibilityLabel={`Tranh minh họa: ${cur.title}`} />
                  )}
                  {/* nhân vật đi theo câu đang sáng ở dưới: bản đồ – nhân vật đi tới địa danh; tranh khác – chân dung người được nhắc ở góc */}
                  {readArt && frameW && H && !(askAt && !rereading) ? (
                    readArt.fit === 'map'
                      ? <CastMap text={readText} campaignNo={campaignNo} pageKey={`read-${page}`} box={containBox(frameW, H, readArt.aspect)} still={still} />
                      : <CastCameos text={readText} size={Math.round(Math.max(48, H * 0.2))} still={still} skip={readArt.fit === 'portrait' ? readLead?.code : null} at={{ right: 10, top: 10 }} campaignNo={campaignNo} />
                  ) : null}
                </View>
                <View style={{ position: 'absolute', left: 12, top: 12, backgroundColor: 'rgba(43,29,18,0.78)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}>
                  <Txt f="heavy" size={12} color="#ffe9c2">Trang {page + 1}/{pages.length}</Txt>
                </View>
                {askAt && !rereading ? (
                  <View style={{ minHeight: H, alignItems: 'center', justifyContent: 'center', padding: (frameW || width) < 480 ? 8 : 16 }} testID="read-quiz">
                    <QuestionCard key={`${askAt.id}${askAns?.tries ?? 0}`} check={askAt} no={checks.findIndex((x) => x.id === askAt.id) + 1} total={checks.length} answer={askAns}
                      mode={askAns?.ok ? 'right' : wrongNow ? 'wrong' : 'ask'} busy={asking} stars={checks.filter((c) => viewAnswers[c.id]?.ok).length}
                      onCheck={(c) => { void pickRead(c); }} onAgain={() => { setWrongNow(false); setRereading(true); }} againIcon={BookOpen}
                      againLabel={mark ? 'Đọc lại câu tô vàng' : 'Đọc lại trang này'}
                      againNote={mark ? 'Câu có đáp án đã được tô vàng trong trang. Em đọc lại rồi chọn lại nhé.' : 'Em đọc lại trang này rồi chọn lại nhé.'}
                      onContinue={afterAsk} continueLabel={page + 1 < pages.length ? 'Đọc tiếp' : 'Xem phần kết'} />
                  </View>
                ) : null}
              </View>
              <View style={{ padding: 16, gap: 10 }}>
                <Txt f="displayHeavy" size={21} color={S.ink} accessibilityRole="header">{cur.title}</Txt>
                <PageText text={cur.text} mark={mark} sentences={sentences} now={readCue} onPick={(i) => { setReadCue(i); play('tap'); }} />
                {askAt && rereading ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', backgroundColor: S.goldSoft, borderRadius: 12, padding: 10, borderWidth: 2, borderColor: S.goldDeep }} testID="story-reread">
                    <BookOpen size={18} color={S.goldInk} />
                    <Txt f="bold" size={14} color={S.ink} style={{ flex: 1, minWidth: 170 }}>{mark ? 'Đọc kỹ câu tô vàng rồi trả lời lại nhé.' : 'Đọc lại trang này rồi trả lời lại nhé.'}</Txt>
                    <GameButton title="Trả lời lại" icon={CircleHelp} size="sm" onPress={() => setRereading(false)} testID="story-reask" />
                  </View>
                ) : askAt ? null : (
                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                    <GameButton title="Xem video" icon={Play} tone="paper" size="sm" onPress={() => setPhase('hello')} testID="story-video-back" />
                    <GameButton title="Trang trước" icon={ChevronLeft} tone="paper" size="sm" disabled={page === 0} onPress={() => setPage((n) => Math.max(0, n - 1))} testID="story-prev" />
                    {page + 1 < pages.length
                      ? <GameButton title={wait ? `Trang sau (${wait})` : askAfter(page) ? 'Trả lời câu hỏi' : 'Trang sau'} icon={ChevronRight} size="sm" disabled={wait > 0} onPress={turnPage} testID="story-next" />
                      : <GameButton title={wait ? `Đọc xong (${wait})` : askAfter(page) ? 'Trả lời câu hỏi' : 'Đọc xong'} icon={ScrollText} size="sm" disabled={wait > 0 || busy} onPress={turnPage} testID="story-done" />}
                  </View>
                )}
                {checks.length && !watched ? (
                  <Txt size={12.5} color={S.muted}>
                    Đọc hết {pages.length} trang, trả lời {checks.length} câu hỏi{tlEvents >= 3 ? ' và xếp diễn biến' : ''} để nhận ngôi sao.
                  </Txt>
                ) : null}
              </View>
            </BlockCard>
          ) : null}

          {phase === 'story' && readEnd ? (
            <BlockCard pad={0} style={{ overflow: 'hidden' }} testID="order-read-end">
              <View style={{ backgroundColor: FRAME_DARK, alignItems: 'center', padding: narrow ? 8 : 16 }}>
                {finale('read', () => { setReadEnd(false); setPage(0); }, 'Đọc lại từ đầu')}
              </View>
            </BlockCard>
          ) : null}

          {phase === 'timeline' ? (
            <BlockCard pad={0} style={{ overflow: 'hidden' }} testID="order-timeline">
              <View style={{ backgroundColor: FRAME_DARK, alignItems: 'center', padding: narrow ? 8 : 16 }}>
                {finale('video', () => setPhase('hello'), 'Xem lại video', 'timeline')}
              </View>
            </BlockCard>
          ) : null}

          {phase === 'star' && star ? (
            <BlockCard pad={20} color={S.goldDeep} bg="#fffaf0" style={{ alignItems: 'center', gap: 12 }} testID="order-star">
              <StarBurst still={still} />
              <Txt f="displayHeavy" size={24} color={S.ink} center accessibilityRole="header">{star.mode === 'read' ? 'Em đã đọc xong câu chuyện!' : 'Em đã xem xong câu chuyện!'}</Txt>
              {star.total ? <Txt f="bold" size={16} color={S.muted} center testID="order-star-score">Đúng ngay lần đầu {firstCount}/{star.total} câu hỏi.</Txt> : null}
              {star.xp ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: S.goldSoft, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 }}><Sparkles size={16} color={S.goldInk} /><Txt f="heavy" size={14} color={S.goldInk}>+{star.xp} kinh nghiệm</Txt></View> : null}
              <RongConSays text="Giờ mình cùng nhận nhiệm vụ rồi ra bờ sông câu gợi ý nhé!" size={90} />
              {/* 12/12/2026 (người dùng: "nhận nhiệm vụ trò chơi câu cá của tôi đâu rồi"): luôn qua Nhận nhiệm vụ → câu cá; đã làm từ trước thì có thêm nút sang thẳng bước 2 */}
              <GameButton title="Nhận nhiệm vụ" icon={Stamp} size="lg" onPress={() => { setStamped(false); setPhase('order'); }} style={{ alignSelf: 'stretch' }} testID="order-from-star" />
              {ql?.done ? <GameButton title="Bỏ qua, sang bước 2" icon={ChevronRight} tone="paper" size="sm" onPress={goLesson} testID="order-star-to-lesson" /> : null}
            </BlockCard>
          ) : null}

          {phase === 'order' ? (
            <BlockCard pad={18} color={S.deep} bg="#ffffff" style={{ gap: 12 }} testID="order-card">
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Txt f="heavy" size={13} color={S.deep} style={{ letterSpacing: 2 }}>NHIỆM VỤ</Txt>
                <Txt f="displayHeavy" size={22} color={S.ink} center accessibilityRole="header">{d.title}</Txt>
                <Txt size={13} color={S.muted} center>{d.place} · {d.date_label}</Txt>
              </View>
              <Txt size={15} color={S.ink} style={{ lineHeight: 22 }}>{d.summary}</Txt>
              <View style={{ gap: 6 }}>
                {d.objectives.map((o, i) => (
                  <View key={o.id} style={{ flexDirection: 'row', gap: 8 }}>
                    <Txt f="heavy" size={14} color={S.red}>{i + 1}.</Txt>
                    <Txt size={14.5} color={S.ink} style={{ flex: 1, lineHeight: 21 }}>{o.text}</Txt>
                  </View>
                ))}
              </View>
              <View style={{ alignItems: 'center', minHeight: 64, justifyContent: 'center' }}>
                {stamped ? (
                  <View style={{ borderWidth: 4, borderColor: S.red, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 6, transform: [{ rotate: '-8deg' }] }} accessibilityLiveRegion="polite" testID="order-stamped">
                    <Txt f="heavy" size={20} color={S.red} style={{ letterSpacing: 2 }}>ĐÃ NHẬN</Txt>
                  </View>
                ) : (
                  <GameButton title="Nhận nhiệm vụ" icon={Stamp} size="lg" onPress={accept} style={{ alignSelf: 'stretch' }} testID="order-accept" />
                )}
              </View>
              <RongConSays text={stamped ? 'Giờ mình ra bờ sông câu gợi ý nhé!' : 'Đọc xong thì bấm nhận nhiệm vụ nha!'} size={90} />
            </BlockCard>
          ) : null}

          {phase === 'fish' ? (
            <BlockCard pad={14} style={{ gap: 12 }} testID="order-fish">
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <Txt f="displayHeavy" size={19} color={S.ink} accessibilityRole="header">Câu gợi ý bên sông</Txt>
                <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Đã câu ${casts.length} trên ${total} lượt`} testID="fish-count">
                  {Array.from({ length: total }).map((_, i) => (
                    <View key={i} style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: i < casts.length ? S.green : S.line }}>
                      {i < casts.length ? <Check size={16} color="#ffffff" strokeWidth={3} /> : <Fish size={15} color={S.muted} />}
                    </View>
                  ))}
                </View>
              </View>
              <View onLayout={(e) => setPondW(Math.round(e.nativeEvent.layout.width))} style={{ alignSelf: 'stretch' }}>
                {pondW > 0 ? <Pond width={pondW} cast={cast} bite={bite} still={still} /> : <View style={{ height: 220 }} />}
              </View>
              <RongConSays text={sayFish} size={84} />
              <Flash text={flash} />
              {lastCatch ? <CatchCard key={`${lastCatch.code}${casts.length}`} item={lastCatch} fresh qty={kho[lastCatch.code] ?? null} /> : null}
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                {runDone ? (
                  <GameButton title="Xem đồ vừa câu" icon={Check} tone="green" size="lg" onPress={() => setPhase('bag')} style={{ flexGrow: 1 }} testID="fish-bag" />
                ) : bite ? (
                  <GameButton title={busy ? 'Đang kéo…' : 'Giật cần!'} icon={Fish} tone="gold" size="lg" disabled={busy} onPress={() => { void pull(); }} style={{ flexGrow: 1 }} testID="fish-pull" />
                ) : (
                  <GameButton title={cast ? 'Đang chờ cá…' : `Thả câu (lượt ${casts.length + 1}/${total})`} icon={Fish} size="lg" disabled={cast || busy} onPress={throwLine} style={{ flexGrow: 1 }} testID="fish-cast" />
                )}
              </View>
              {TOUCH ? null : <Txt size={12} color={S.muted}>Phím Enter hoặc phím cách: thả câu và giật cần.</Txt>}
            </BlockCard>
          ) : null}

          {phase === 'bag' ? (
            <BlockCard pad={16} style={{ gap: 12 }} testID="order-bag">
              <Txt f="displayHeavy" size={20} color={S.ink} accessibilityRole="header">Đồ Rồng Con vừa câu được</Txt>
              <Txt size={14} color={S.muted} style={{ lineHeight: 20 }}>
                Các món này đã vào Kho đồ của em (xem ở Hồ sơ). Em dùng được khi làm bài quiz tổng ở bước 2 của mọi chặng, cả lần sau.
              </Txt>
              {casts.map((it, i) => <CatchCard key={`${it.code}${i}`} item={it} qty={kho[it.code] ?? null} />)}
              <GameButton title="Sang bước 2: Học thẻ" icon={ChevronRight} size="lg" onPress={goLesson} style={{ alignSelf: 'stretch' }} testID="order-to-lesson" />
              {canAgain ? (
                <GameButton title="Câu lượt mới" icon={RotateCcw} tone="paper" size="md" onPress={() => { setStamped(false); setPhase('order'); }} testID="order-again" />
              ) : (
                <Txt size={13} color={S.muted} center testID="order-again-note">Mỗi chặng câu được một lượt mỗi ngày. Ngày mai em quay lại câu tiếp nhé!</Txt>
              )}
            </BlockCard>
          ) : null}

        </View>
      )}
      <StepNav session={session} nav={nav} stageId={stageId} campaignNo={campaignNo} at={1} detail={d} />
    </SagaPage>
  );
};

/** Ngôi sao "đã xem xong": bật lên rồi đứng yên (giảm chuyển động thì hiện thẳng) */
const StarBurst: React.FC<{ still: boolean }> = ({ still }) => {
  const pop = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) { pop.setValue(1); return; }
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 110, useNativeDriver: false }).start();
  }, [pop, still]);
  return (
    <Animated.View accessible accessibilityLabel="Một ngôi sao: đã xem xong" testID="order-star-icon"
      style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '0deg'] }) }], opacity: pop }}>
      <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: '#fff1c2', alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: S.gold }}>
        <Star size={70} color={S.goldDeep} fill={S.gold} strokeWidth={1.6} />
      </View>
    </Animated.View>
  );
};
