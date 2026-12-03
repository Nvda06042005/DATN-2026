/**
 * Bước 1/5 · Quân lệnh (30/11/2026, theo yêu cầu người dùng):
 *   Rồng Con chào ("Xin chào!") → kể "nguồn gốc" từng trang kèm tranh của website (máy chủ gửi câu chuyện của chặng) → học sinh bấm nhận quân lệnh
 *   → nối tiếp ngay trò câu cá: 3 lượt, lượt nào cũng dính, máy chủ chọn 3 gợi ý khác nhau (vật phẩm hỗ trợ học tập của Cửa hàng) vào túi riêng của chặng,
 *   dùng trong Hội đồng quân sự → sang bước 2 Học thẻ.
 * Người kể chuyện là Rồng Con – linh vật Đông A, cùng nhân vật em điều khiển trên bản đồ (01/12/2026, người dùng gửi ảnh: "đổi thành con rồng";
 * trước đó là cậu bé Sửu Nhi). Phần câu cá chỉ là hiệu ứng: kết quả do máy chủ quyết định khi giật cần.
 * Cùng ngày (người dùng gửi video mẫu có robot hướng dẫn + 8 tranh câu chuyện: "làm thành video tương tự nhưng là con rồng, chi tiết, có thể skip"):
 * vào bước 1 là video "Rồng Con kể chuyện" (`SagaStoryVideo.tsx`) – Rồng Con đọc đủ nguyên văn từng trang kèm tranh chuyển động và phụ đề, bỏ qua được;
 * "Đọc từng trang" vẫn mở bản đọc như cũ.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, View, type ImageSourcePropType } from 'react-native';
import Svg, { Ellipse, Line, Path, Circle } from 'react-native-svg';
import { Check, ChevronLeft, ChevronRight, Fish, Play, RotateCcw, ScrollText, Stamp } from 'lucide-react-native';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { Flash, LoadState, SagaHeader, SagaPage, useFlash, useKeys, useLoad, type SagaNav } from '@/components/portal/SagaKit';
import { BlockCard, GameButton, STUDENT as S } from '@/components/portal/StudentDesign';
import { HALL_ART } from '@/components/portal/HallMedia';
import { AVATAR_ART, SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { StoryVideo, type StoryArt } from '@/components/portal/SagaStoryVideo';
import { InfoNote, Txt } from '@/components/ui';
import { useReduceMotion } from '@/hooks/use-motion';
import { play } from '@/lib/saga-sound';
import type { FishItem, FishResult, StageDetail, StoryPage } from '@/types/saga';

type StageProps = { session: Session; nav: SagaNav; stageId: number; campaignNo: number };

/** Rồng Con: ảnh có sẵn của bộ ảnh học sinh (vuông, nền trong suốt) – cùng nhân vật đi trên bản đồ chiến dịch */
export const RONG_CON_ART: ImageSourcePropType = AVATAR_ART['rong-con-vui'];

/** Mã tranh của câu chuyện (content.story.pages[].art) → tranh của website */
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
/** Tranh của một trang (video Quân lệnh) hoặc một thẻ Binh thư: tranh cảnh lấp khung, chân dung nền trong suốt, bản đồ hiện trọn */
export function storyArt(p: Pick<StoryPage, 'art'>, campaignNo: number): StoryArt {
  const key = p.art && STORY_ART[p.art] ? p.art : null;
  if (!key) return MAP_ART[campaignNo] ? { src: MAP_ART[campaignNo], fit: 'map', aspect: MAP_ASPECT[campaignNo] } : { src: HALL_ART.sceneMarch, fit: 'scene', aspect: 0.8 };
  if (key.startsWith('map-')) return { src: STORY_ART[key], fit: 'map', aspect: STORY_ASPECT[key] ?? 1.4 };
  if (PORTRAIT_ART.has(key)) return { src: STORY_ART[key], fit: 'portrait', aspect: 0.667 };
  return { src: STORY_ART[key], fit: 'scene', aspect: STORY_ASPECT[key] ?? 0.8 };
}

type Phase = 'hello' | 'story' | 'order' | 'fish' | 'bag';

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

/** Thẻ một gợi ý câu được (ảnh vật phẩm của Cửa hàng + công dụng) */
const CatchCard: React.FC<{ item: FishItem; fresh?: boolean }> = ({ item, fresh = false }) => {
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
        </View>
      </BlockCard>
    </Animated.View>
  );
};

export const QuanLenhScreen: React.FC<StageProps> = ({ session, nav, stageId, campaignNo }) => {
  const still = useReduceMotion();
  const data = useLoad<StageDetail>(session, (t) => saga.stage(t, stageId), [stageId]);
  const d = data.data;
  const ql = d?.quan_lenh ?? null;
  const story = ql?.story ?? null;
  const [phase, setPhase] = useState<Phase>('hello');
  const [page, setPage] = useState(0);
  const [stamped, setStamped] = useState(false);
  const [caught, setCaught] = useState<FishItem[] | null>(null);
  const [lastCatch, setLastCatch] = useState<FishItem | null>(null);
  const [cast, setCast] = useState(false);
  const [bite, setBite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [freshRun, setFreshRun] = useState(false);
  const [flash, setFlash] = useFlash();
  const [pondW, setPondW] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const pages = story?.pages ?? [];
  const casts = caught ?? ql?.casts ?? [];
  const total = ql?.total ?? 3;
  const runDone = casts.length >= total;
  const goLesson = (): void => { nav.refresh(); nav.go('chien-dich', { c: campaignNo, s: stageId, v: 'hoc' }, 'replace'); };

  // vào cảnh câu cá: lượt cũ đã câu đủ thì đây là lần nhận lệnh mới (câu túi mới, thay túi cũ); lượt đang dở thì câu tiếp
  const startFishing = (): void => {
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
      play('reward');
      if (r.done) nav.refresh();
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
    if (runDone) return `Câu đủ ${total} gợi ý rồi! Túi gợi ý này dùng được ngay ở Hội đồng quân sự của chặng.`;
    if (bite) return 'Phao giật rồi! Bấm “Giật cần” nhanh lên!';
    if (cast) return 'Suỵt… chờ cá cắn câu nhé…';
    if (lastCatch) return `Dính “${lastCatch.name}”! Còn ${total - casts.length} lượt câu nữa.`;
    return `Ra bờ sông câu gợi ý cho Hội đồng quân sự nào! Em có ${total} lượt, lượt nào cũng dính một gợi ý khác nhau.`;
  }, [runDone, bite, cast, lastCatch, total, casts.length]);

  return (
    <SagaPage testID="saga-order" max={860}>
      <SagaHeader title={d ? d.title : 'Quân lệnh'} subtitle={d ? `Bước 1/5 · Quân lệnh · ${d.place} · ${d.date_label}` : 'Bước 1/5 · Quân lệnh'}
        back={{ label: 'Thông tin chặng', hint: 'Về bảng thông tin chặng', onPress: () => nav.back('chien-dich', { c: campaignNo, s: stageId, v: null }) }} />
      {!d || !story ? <LoadState loading={data.loading} error={data.error ?? (d && !story ? 'Chặng này chưa có Quân lệnh – tải lại trang giúp tớ nhé.' : null)} onRetry={data.reload} /> : (
        <View style={{ gap: 14 }}>
          {/* thanh tiến trình nhỏ của bước 1 */}
          <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`Bước 1: ${phase === 'hello' ? 'xem Rồng Con kể chuyện' : phase === 'story' ? 'đọc từng trang' : phase === 'order' ? 'nhận lệnh' : 'câu cá'}`}>
            {(['hello', 'story', 'order', 'fish'] as const).map((k, i) => {
              const at = ['hello', 'story', 'order', 'fish', 'bag'].indexOf(phase);
              return <View key={k} style={{ flex: 1, height: 6, borderRadius: 99, backgroundColor: i <= at ? S.red : S.line }} />;
            })}
          </View>

          {phase === 'hello' ? (
            <BlockCard pad={0} style={{ overflow: 'hidden' }} testID="order-hello">
              <StoryVideo code={d.code} story={story} stageTitle={d.title} place={d.place} dateLabel={d.date_label} order={d.order} campaignNo={campaignNo}
                artOf={(p) => storyArt(p, campaignNo)} onDone={() => { setPhase('order'); play('step'); }} onRead={() => { setPage(0); setPhase('story'); play('tap'); }} />
            </BlockCard>
          ) : null}

          {phase === 'story' && pages[page] ? (
            <BlockCard pad={0} style={{ overflow: 'hidden' }} testID="order-story">
              <View style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: S.paper2 }}>
                <Image source={storyArt(pages[page], campaignNo).src} style={{ width: '100%', height: '100%' }}
                  resizeMode={pages[page].art && PORTRAIT_ART.has(pages[page].art!) ? 'contain' : 'cover'}
                  accessibilityLabel={`Tranh minh họa: ${pages[page].title}`} />
                <View style={{ position: 'absolute', left: 12, top: 12, backgroundColor: 'rgba(43,29,18,0.78)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 }}>
                  <Txt f="heavy" size={12} color="#ffe9c2">Trang {page + 1}/{pages.length}</Txt>
                </View>
              </View>
              <View style={{ padding: 16, gap: 10 }}>
                <Txt f="displayHeavy" size={21} color={S.ink} accessibilityRole="header">{pages[page].title}</Txt>
                <Txt f="serif" size={17} color={S.ink} style={{ lineHeight: 28 }}>{pages[page].text}</Txt>
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
                  <GameButton title="Xem video" icon={Play} tone="paper" size="sm" onPress={() => setPhase('hello')} testID="story-video-back" />
                  <GameButton title="Trang trước" icon={ChevronLeft} tone="paper" size="sm" disabled={page === 0} onPress={() => setPage((n) => Math.max(0, n - 1))} testID="story-prev" />
                  {page + 1 < pages.length
                    ? <GameButton title="Trang sau" icon={ChevronRight} size="sm" onPress={() => { setPage((n) => n + 1); play('tap'); }} testID="story-next" />
                    : <GameButton title="Nghe xong, nhận quân lệnh" icon={ScrollText} size="sm" onPress={() => { setPhase('order'); play('step'); }} testID="story-done" />}
                </View>
                <Txt size={12} color={S.muted}>Nguồn: {story.source}</Txt>
              </View>
            </BlockCard>
          ) : null}

          {phase === 'order' ? (
            <BlockCard pad={18} color={S.deep} bg="#fff5e6" style={{ gap: 12 }} testID="order-card">
              <View style={{ alignItems: 'center', gap: 4 }}>
                <Txt f="heavy" size={13} color={S.deep} style={{ letterSpacing: 2 }}>QUÂN LỆNH</Txt>
                <Txt f="displayHeavy" size={22} color={S.ink} center accessibilityRole="header">{d.title}</Txt>
                <Txt size={13} color={S.muted} center>{d.place} · {d.date_label}</Txt>
              </View>
              <Txt size={15} color={S.ink} style={{ lineHeight: 22 }}>{d.summary}</Txt>
              <View style={{ gap: 6 }}>
                <Txt f="bold" size={13.5} color={S.deep}>Nhiệm vụ của em ở chặng này:</Txt>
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
                    <Txt f="heavy" size={20} color={S.red} style={{ letterSpacing: 2 }}>ĐÃ NHẬN LỆNH</Txt>
                  </View>
                ) : (
                  <GameButton title="Bấm nhận quân lệnh" icon={Stamp} size="lg" onPress={accept} style={{ alignSelf: 'stretch' }} testID="order-accept" />
                )}
              </View>
              <RongConSays text={stamped ? 'Tuân lệnh! Tớ ra bờ sông câu gợi ý cho Hội đồng quân sự đây – đi cùng tớ nhé!' : 'Đọc kỹ nhiệm vụ rồi bấm nhận lệnh nha!'} size={90} />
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
              {lastCatch ? <CatchCard key={`${lastCatch.code}${casts.length}`} item={lastCatch} fresh /> : null}
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                {runDone ? (
                  <GameButton title="Xem túi gợi ý" icon={Check} tone="green" size="lg" onPress={() => setPhase('bag')} style={{ flexGrow: 1 }} testID="fish-bag" />
                ) : bite ? (
                  <GameButton title={busy ? 'Đang kéo…' : 'Giật cần!'} icon={Fish} tone="gold" size="lg" disabled={busy} onPress={() => { void pull(); }} style={{ flexGrow: 1 }} testID="fish-pull" />
                ) : (
                  <GameButton title={cast ? 'Đang chờ cá…' : `Thả câu (lượt ${casts.length + 1}/${total})`} icon={Fish} size="lg" disabled={cast || busy} onPress={throwLine} style={{ flexGrow: 1 }} testID="fish-cast" />
                )}
              </View>
              <Txt size={12} color={S.muted}>Phím Enter / Space: thả câu và giật cần. Kết quả mỗi lượt do máy chủ chọn ngẫu nhiên, không biết trước.</Txt>
            </BlockCard>
          ) : null}

          {phase === 'bag' ? (
            <BlockCard pad={16} style={{ gap: 12 }} testID="order-bag">
              <Txt f="displayHeavy" size={20} color={S.ink} accessibilityRole="header">Túi gợi ý cho Hội đồng quân sự</Txt>
              <Txt size={14} color={S.muted} style={{ lineHeight: 20 }}>
                Ba gợi ý này chỉ dùng trong Hội đồng quân sự của chặng “{d.title}” và không bị trừ vào kho đồ. Hết túi thì em vẫn dùng được vật phẩm mua ở Cửa hàng.
              </Txt>
              {casts.map((it, i) => <CatchCard key={`${it.code}${i}`} item={it} />)}
              <GameButton title="Sang bước 2: Học thẻ" icon={ChevronRight} size="lg" onPress={goLesson} style={{ alignSelf: 'stretch' }} testID="order-to-lesson" />
              <GameButton title="Nhận lệnh lại & câu túi mới" icon={RotateCcw} tone="paper" size="sm" onPress={() => { setStamped(false); setPhase('order'); }} testID="order-again" />
            </BlockCard>
          ) : null}

          <InfoNote>{story.fiction}</InfoNote>
        </View>
      )}
    </SagaPage>
  );
};
