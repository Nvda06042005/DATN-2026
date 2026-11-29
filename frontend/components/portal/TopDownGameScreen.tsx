/**
 * Màn chơi toàn màn hình Game 2D Top-Down (60fps) của Bước 4: Xuất trận:
 *   - Hệ thống Cốt truyện Visual Novel đầu và cuối mỗi chương kèm chân dung minh họa.
 *   - 1 Tình huống Lựa chọn Chiến thuật mỗi chương ("Lấy nhu chế cương", "Vườn không nhà trống", "Khoan thư sức dân").
 *   - Không gian chiến trường 2D Top-Down 60fps với Minh Vũ + 11 danh tướng + nút kỹ năng lớn & mũi tên vàng chỉ đường.
 *   - Bản Đồ Chiến Dịch chọn tự do cả 12 Chương hoặc đi liền mạch Chương 1 → 12.
 *   - Sổ Tay Sử Việt 12 trang (trích từ Lịch Sử Việt Nam Bằng Tranh Tập 5) & thăng cấp Quân hàm lên Đại vương Thượng Quốc Công.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import {
  Award, BookOpen, Check, ChevronLeft, ChevronRight, Crown, Flame, Heart, Lock, Map as MapIcon,
  Maximize2, Minimize2, Play, RotateCcw, Shield, Sparkles, Star, Store, Swords, X,
} from 'lucide-react-native';
import * as game from '@/api/gameApi';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { Portrait, StarRow, type SagaNav } from '@/components/portal/SagaKit';
import { SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { TopDownCanvas, type TopDownBattleOutcome } from '@/components/portal/TopDownCanvas';
import {
  CAMPAIGN_OVERVIEWS, DOCTRINE_META, MILITARY_RANKS, MODE_BADGE, TOPDOWN_CHAPTERS, chapterById, rankForCleared,
  type TacticalOption, type TopDownChapter,
} from '@/lib/topdown-chapters';
import { Btn, Txt, useToast } from '@/components/ui';
import type { ShopItem } from '@/types/gamification';
import type { TopDownCompleteResult, TopDownProgress } from '@/types/saga';

const WEAPON_TRAIT: Record<string, string> = {
  'gay-tre': 'Cân bằng · Mặc định',
  'kiem-sat': 'Chém nhanh · +15% ST',
  'truong-thuong': 'Đâm xa · Xuyên địch',
  'dai-dao': 'Quét rộng · +38% ST',
  'song-chuy': 'Đánh choáng · Đẩy lùi',
  'cung-no': 'Bắn tên tầm xa',
  'hoa-tien': '3 mũi hỏa tiễn cháy',
  'long-tuyen-kiem': 'Siêu tốc · Kiếm khí',
};

type Phase = 'intro' | 'tactic' | 'battle' | 'outro' | 'epilogue' | 'victory' | 'defeat';

export interface TopDownGameScreenProps {
  session: Session;
  nav: SagaNav;
  stageId: number;
  campaignNo: number;
  initialChapterId: number;
  stageCode?: string | null;
  onExit: () => void;
  onStageSummary: () => void;
}

const EMPTY_PROGRESS: TopDownProgress = {
  cleared: [],
  stars: {},
  scores: {},
  handbook: [],
  rank: { level: 0, name: 'Tiểu tốt Đông A', next_name: 'Đội trưởng Thánh Dực', cleared: 0, total: 12 },
};

export const TopDownGameScreen: React.FC<TopDownGameScreenProps> = ({
  session, nav, stageId, initialChapterId, stageCode, onExit, onStageSummary,
}) => {
  const toast = useToast();
  const { width } = useWindowDimensions();
  const compact = width < 780;

  const [chapterId, setChapterId] = useState<number>(initialChapterId);
  const [runKey, setRunKey] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [lineIdx, setLineIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<TacticalOption | null>(null);
  const [pickedEpilogue, setPickedEpilogue] = useState<TacticalOption | null>(null);
  const [tacticBuff, setTacticBuff] = useState(false);

  const [progress, setProgress] = useState<TopDownProgress>(EMPTY_PROGRESS);
  const [outcome, setOutcome] = useState<TopDownBattleOutcome | null>(null);
  const [savedRes, setSavedRes] = useState<TopDownCompleteResult | null>(null);
  const [saving, setSaving] = useState(false);

  const [mapOpen, setMapOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [weaponOpen, setWeaponOpen] = useState(false);
  const [bookPage, setBookPage] = useState<number>(initialChapterId);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [weapons, setWeapons] = useState<ShopItem[]>([]);
  const [weaponCode, setWeaponCode] = useState<string>(nav.home?.equipment?.weapon?.code ?? 'gay-tre');
  const [switchingWeapon, setSwitchingWeapon] = useState(false);

  const [hud, setHud] = useState({ hp: 120, maxHp: 120, defeated: 0, target: 10, score: 0, bossActive: false, tideLabel: null as string | null, phaseLabel: '' });

  const chapter: TopDownChapter = useMemo(() => chapterById(chapterId), [chapterId]);
  const rankInfo = useMemo(() => rankForCleared(progress.cleared.length), [progress.cleared.length]);
  const activeWeapon = useMemo(
    () => weapons.find((w) => w.code === weaponCode) ?? weapons.find((w) => w.equipped) ?? null,
    [weaponCode, weapons],
  );
  const ownedWeaponCount = useMemo(() => weapons.filter((w) => w.owned).length, [weapons]);

  // Nạp tiến trình 12 chương, Sổ Tay Sử Việt và kho vũ khí đã sở hữu từ máy chủ
  useEffect(() => {
    let live = true;
    saga.topDownProgress(session.token).then((p) => {
      if (live) setProgress(p);
    }).catch(() => undefined);
    game.gameShop(session.token).then((sh) => {
      if (!live) return;
      const list = sh.items.filter((it) => it.kind === 'weapon');
      setWeapons(list);
      const eq = list.find((it) => it.equipped) ?? list.find((it) => it.owned);
      if (eq) setWeaponCode(eq.code);
    }).catch(() => undefined);
    return () => { live = false; };
  }, [session.token]);

  const pickBattleWeapon = useCallback((w: ShopItem) => {
    if (!w.owned) {
      toast(`Chưa có ${w.name} — ghé Cửa hàng để đổi (${w.price} vàng${w.min_level > 1 ? `, từ cấp ${w.min_level}` : ''}) nhé!`);
      return;
    }
    setWeaponCode(w.code);
    setWeapons((prev) => prev.map((it) => ({ ...it, equipped: it.id === w.id })));
    setSwitchingWeapon(true);
    game.setAppearance(session.token, { weapon_id: w.id })
      .then(() => {
        nav.refresh();
        toast(`Đã chọn vũ khí Xuất trận: ${w.name}`);
      })
      .catch(() => undefined)
      .finally(() => setSwitchingWeapon(false));
  }, [nav, session.token, toast]);

  // Đồng bộ trạng thái Fullscreen trình duyệt
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      const el = document.querySelector('[data-testid="topdown-game-screen"]') ?? document.documentElement;
      void el.requestFullscreen?.().catch(() => undefined);
    }
  }, []);

  const startChapter = useCallback((id: number) => {
    const ch = chapterById(id);
    setChapterId(ch.id);
    setRunKey((k) => k + 1);
    setPhase('intro');
    setLineIdx(0);
    setPickedOption(null);
    setPickedEpilogue(null);
    setTacticBuff(false);
    setOutcome(null);
    setSavedRes(null);
    setMapOpen(false);
    setBookOpen(false);
    setBookPage(ch.id);
    setHud({ hp: 120, maxHp: 120, defeated: 0, target: ch.objectiveTarget, score: 0, bossActive: false, tideLabel: null, phaseLabel: '' });
  }, []);

  const onBattleFinish = useCallback((res: TopDownBattleOutcome) => {
    setOutcome(res);
    if (!res.won) {
      setPhase('defeat');
      return;
    }
    setLineIdx(0);
    setPhase('outro');
    setSaving(true);
    // Nếu đang ở chương gắn với chặng hiện tại (hoặc bất kỳ chương nào), lưu tiến trình 12 chương + đồng bộ hoàn thành chặng!
    const matchesStage = Boolean(stageCode && chapter.stageCodes.includes(stageCode)) || chapter.id === initialChapterId;
    saga.completeTopDown(session.token, {
      chapter: chapter.id,
      stars: Math.max(1, Math.min(3, res.stars)),
      score: res.score,
      tactic_ok: tacticBuff,
      ...(matchesStage && stageId > 0 ? { stage_id: stageId } : {}),
    }).then((r) => {
      setSavedRes(r);
      setProgress(r.progress);
      if (r.completion?.first) {
        nav.setReward({ stageId, completion: r.completion });
      }
      if (r.chapter_xp > 0 || r.battle_xp > 0 || r.stage_synced) {
        nav.refresh();
      }
    }).catch((e) => {
      toast(errorMessage(e, 'Chưa lưu được kết quả lên máy chủ.'));
    }).finally(() => {
      setSaving(false);
    });
  }, [chapter, initialChapterId, nav, session.token, stageCode, stageId, tacticBuff, toast]);

  const activeDialogue = phase === 'intro' ? chapter.introDialogue : phase === 'outro' ? chapter.outroDialogue : [];
  const currentLine = activeDialogue[lineIdx] ?? null;

  const advanceDialogue = useCallback(() => {
    if (phase === 'intro') {
      if (lineIdx + 1 < chapter.introDialogue.length) {
        setLineIdx((i) => i + 1);
      } else {
        setPhase('tactic');
      }
    } else if (phase === 'outro') {
      if (lineIdx + 1 < chapter.outroDialogue.length) {
        setLineIdx((i) => i + 1);
      } else if (chapter.epilogueDecision) {
        setPhase('epilogue');
      } else {
        setPhase('victory');
      }
    }
  }, [chapter.epilogueDecision, chapter.introDialogue.length, chapter.outroDialogue.length, lineIdx, phase]);

  // Phím Space / Enter để qua thoại Visual Novel nhanh
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    if ((phase !== 'intro' && phase !== 'outro') || mapOpen || bookOpen || weaponOpen) return undefined;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === ' ' || ev.key === 'Enter') {
        ev.preventDefault();
        advanceDialogue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advanceDialogue, bookOpen, mapOpen, phase, weaponOpen]);

  const paused = phase !== 'battle' || mapOpen || bookOpen || weaponOpen;
  const doctrine = DOCTRINE_META[chapter.tactical.doctrine];
  const modeBadge = MODE_BADGE[chapter.gameplayMode];
  const nextChapter = chapter.id < 12 ? chapterById(chapter.id + 1) : null;
  const currentHandbook = chapterById(bookPage).handbook;
  const isCurrentBookUnlocked = progress.handbook.includes(bookPage);

  return (
    <View
      testID="topdown-game-screen"
      style={Platform.OS === 'web'
        ? ({ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 90, backgroundColor: '#121a14' } as object)
        : { flex: 1, backgroundColor: '#121a14' }}
    >
      {/* THANH HUD ĐỈNH TOÀN MÀN HÌNH */}
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8,
        paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#24140e', borderBottomWidth: 2, borderBottomColor: '#b48a3e',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
          <Pressable onPress={onExit} accessibilityRole="button" accessibilityLabel="Quay lại thông tin chặng" testID="topdown-exit"
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
              backgroundColor: pressed ? '#4a2518' : '#3a1d13', borderWidth: 1, borderColor: '#8f6a2e',
            })}>
            <ChevronLeft size={16} color="#fef3c7" />
            <Txt f="bold" size={12.5} color="#fef3c7">Về chặng</Txt>
          </Pressable>
          <View style={{ backgroundColor: '#991b1b', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#f6c445' }}>
            <Txt f="heavy" size={12} color="#fef08a">CHƯƠNG {chapter.id}/12</Txt>
          </View>
          <View style={{ flexShrink: 1 }}>
            <Txt f="heavy" size={14.5} color="#fff7e6" numberOfLines={1}>{chapter.shortTitle} · {chapter.dateLabel}</Txt>
            {!compact ? <Txt size={11.5} color="#e6d3ad" numberOfLines={1}>{chapter.place}</Txt> : null}
          </View>
        </View>

        {/* Chỉ số trận đấu: Máu Minh Vũ + Tiến độ tiêu diệt + Điểm */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#1a110d', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: '#7f1d1d' }}>
            <Heart size={14} color="#ef4444" fill="#ef4444" />
            <View style={{ width: compact ? 64 : 96, height: 8, borderRadius: 99, backgroundColor: '#3f2020', overflow: 'hidden' }}>
              <View style={{ width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%`, height: '100%', backgroundColor: hud.hp / Math.max(1, hud.maxHp) > 0.35 ? '#22c55e' : '#ef4444' }} />
            </View>
            <Txt f="bold" size={12} color="#fef2f2">{hud.hp}/{hud.maxHp}</Txt>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#1a110d', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: '#b48a3e' }}>
            <Swords size={14} color="#facc15" />
            <Txt f="bold" size={12} color="#fef08a">{hud.phaseLabel ? `${hud.phaseLabel} · ` : ''}{hud.defeated}/{hud.target}{hud.bossActive ? ' · Tướng địch!' : ''}</Txt>
          </View>
          {!compact ? (
            <View style={{ backgroundColor: modeBadge.bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: modeBadge.color }}>
              <Txt f="heavy" size={11} color={modeBadge.color}>{modeBadge.label}</Txt>
            </View>
          ) : null}
        </View>

        {/* Nút Vũ khí · Quân hàm · Bản Đồ Chiến Dịch · Sổ Tay Sử Việt · Toàn màn hình */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Pressable
            onPress={() => { setMapOpen(false); setBookOpen(false); setWeaponOpen((v) => !v); }}
            accessibilityRole="button"
            accessibilityLabel={`Chọn vũ khí xuất trận, đang cầm ${activeWeapon?.name ?? 'Gậy tre'}`}
            testID="topdown-weapon-btn"
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10,
              backgroundColor: pressed || weaponOpen ? '#7c2d12' : '#4a1d11', borderWidth: 1.5, borderColor: '#f59e0b',
            })}>
            {SHOP_ITEM_ART[weaponCode] ? (
              <Image source={SHOP_ITEM_ART[weaponCode]} style={{ width: 20, height: 20 }} resizeMode="contain" />
            ) : (
              <Swords size={15} color="#fde047" />
            )}
            <Txt f="heavy" size={12} color="#fef08a" numberOfLines={1}>
              {activeWeapon?.name ?? nav.home?.equipment?.weapon?.name ?? 'Gậy tre'}
            </Txt>
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#3b2412', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: '#f6c445' }} testID="topdown-rank-pill">
            <Crown size={14} color="#facc15" />
            <Txt f="bold" size={12} color="#fef08a">{rankInfo.current.name}</Txt>
          </View>

          <Pressable onPress={() => { setBookOpen(false); setWeaponOpen(false); setMapOpen(true); }} accessibilityRole="button" testID="topdown-open-map"
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
              backgroundColor: pressed ? '#14532d' : '#166534', borderWidth: 1, borderColor: '#86efac',
            })}>
            <MapIcon size={15} color="#ffffff" />
            <Txt f="bold" size={12} color="#ffffff">Bản Đồ ({progress.cleared.length}/12)</Txt>
          </Pressable>

          <Pressable onPress={() => { setMapOpen(false); setWeaponOpen(false); setBookPage(chapter.id); setBookOpen(true); }} accessibilityRole="button" testID="topdown-open-book"
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
              backgroundColor: pressed ? '#78350f' : '#92400e', borderWidth: 1, borderColor: '#fde68a',
            })}>
            <BookOpen size={15} color="#fef08a" />
            <Txt f="bold" size={12} color="#fef08a">Sổ Tay ({progress.handbook.length}/12)</Txt>
          </Pressable>

          {Platform.OS === 'web' ? (
            <Pressable onPress={toggleFullscreen} accessibilityRole="button" accessibilityLabel={isFullscreen ? 'Thu nhỏ màn hình' : 'Phóng toàn màn hình'} testID="topdown-fullscreen-btn"
              style={({ pressed }) => ({
                padding: 7, borderRadius: 10, backgroundColor: pressed ? '#4a2518' : '#3a1d13', borderWidth: 1, borderColor: '#8f6a2e',
              })}>
              {isFullscreen ? <Minimize2 size={15} color="#fef3c7" /> : <Maximize2 size={15} color="#fef3c7" />}
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* KHÔNG GIAN CHIẾN TRƯỜNG 2D 60FPS TOÀN MÀN HÌNH */}
      <View style={{ flex: 1, position: 'relative' }}>
        <TopDownCanvas
          key={`${chapter.id}-${runKey}`}
          chapter={chapter}
          tacticBuff={tacticBuff}
          paused={paused}
          weaponCode={weaponCode}
          onFinish={onBattleFinish}
          onHudTick={setHud}
        />

        {/* ============================================================ VISUAL NOVEL OVERLAY (ĐẦU & CUỐI CHƯƠNG) */}
        {(phase === 'intro' || phase === 'outro') && currentLine ? (
          <View testID={`vn-${phase}`} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.56)', justifyContent: 'flex-end', padding: compact ? 14 : 28 }}>
            <View style={{
              width: '100%', maxWidth: 880, alignSelf: 'center', backgroundColor: '#fbf5e8', borderRadius: 22,
              borderWidth: 3, borderColor: '#b48a3e', padding: compact ? 14 : 20, gap: 14,
              ...(Platform.OS === 'web' ? { boxShadow: '0 18px 46px rgba(0,0,0,0.55)' } as object : {}),
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ backgroundColor: phase === 'intro' ? '#991b1b' : '#166534', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                    <Txt f="heavy" size={11.5} color="#ffffff">{phase === 'intro' ? `CỐT TRUYỆN ĐẦU CHƯƠNG ${chapter.id}` : `KHÚC KHẢI HOÀN CHƯƠNG ${chapter.id}`}</Txt>
                  </View>
                  <Txt f="semibold" size={12.5} color="#7c5a2b">{chapter.campaignLabel} · {chapter.dateLabel}</Txt>
                </View>
                <Txt f="bold" size={12} color="#8a6c44">Thoại {lineIdx + 1} / {activeDialogue.length}</Txt>
              </View>

              <View style={{ flexDirection: currentLine.side === 'right' ? 'row-reverse' : 'row', alignItems: 'center', gap: 16 }}>
                <View style={{ padding: 4, borderRadius: 18, borderWidth: 3, borderColor: currentLine.side === 'right' ? '#991b1b' : '#c99325', backgroundColor: '#ffffff' }}>
                  <Portrait code={currentLine.portrait} size={compact ? 72 : 96} />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                    <Txt f="heavy" size={18} color="#7e1616">{currentLine.speaker}</Txt>
                    <Txt f="semibold" size={12.5} color="#6b5638">({currentLine.title})</Txt>
                  </View>
                  <Txt size={15.5} color="#231c15" style={{ lineHeight: 24 }}>“{currentLine.text}”</Txt>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <Pressable onPress={() => setPhase(phase === 'intro' ? 'tactic' : chapter.epilogueDecision ? 'epilogue' : 'victory')} accessibilityRole="button"
                  style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
                  <Txt f="semibold" size={13} color="#7c5a2b">{phase === 'intro' ? 'Bỏ qua thoại → Lựa chọn chiến thuật' : chapter.epilogueDecision ? 'Sang cảnh Hậu sự Ô Mã Nhi' : 'Xem tổng kết ngay'}</Txt>
                </Pressable>
                <Btn
                  title={lineIdx + 1 < activeDialogue.length ? 'Lời thoại tiếp theo' : (phase === 'intro' ? 'Vào Lựa chọn Chiến thuật' : chapter.epilogueDecision ? 'Hậu sự: Bắt giam & Xử lý Ô Mã Nhi' : 'Nhận chiến công & Sổ Tay')}
                  iconRight={ChevronRight}
                  tone="son"
                  onPress={advanceDialogue}
                  testID="vn-next-btn"
                />
              </View>
            </View>
          </View>
        ) : null}

        {/* ============================================================ TÌNH HUỐNG LỰA CHỌN CHIẾN THUẬT */}
        {phase === 'tactic' ? (
          <View testID="topdown-tactic-modal" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.72)', justifyContent: 'center', padding: 16 }}>
            <ScrollView style={{ maxHeight: '100%' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
              <View style={{
                width: '100%', maxWidth: 780, backgroundColor: '#fbf5e8', borderRadius: 24,
                borderWidth: 3, borderColor: '#b48a3e', padding: compact ? 16 : 24, gap: 14,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ backgroundColor: doctrine.bg, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1.5, borderColor: doctrine.color }}>
                      <Txt f="heavy" size={12} color={doctrine.color}>TƯ DUY QUÂN SỰ NHÀ TRẦN · {doctrine.name.toUpperCase()}</Txt>
                    </View>
                  </View>
                  <Txt f="bold" size={12.5} color="#7c5a2b">{chapter.title}</Txt>
                </View>

                <View style={{ backgroundColor: '#f3e8d2', borderRadius: 14, padding: 12, borderLeftWidth: 4, borderLeftColor: '#991b1b', gap: 4 }}>
                  <Txt f="bold" size={13} color="#7e1616">TÌNH HUỐNG CHIẾN TRƯỜNG</Txt>
                  <Txt size={14.5} color="#2b2118" style={{ lineHeight: 22 }}>{chapter.tactical.situation}</Txt>
                </View>

                <Txt f="heavy" size={16} color="#1f1710">{chapter.tactical.prompt}</Txt>

                <View style={{ gap: 10 }}>
                  {chapter.tactical.options.map((opt) => {
                    const selected = pickedOption?.id === opt.id;
                    const border = selected ? (opt.best ? '#166534' : '#b91c1c') : '#d8c5a0';
                    const bg = selected ? (opt.best ? '#e6f6ec' : '#fdecec') : '#fffdf8';
                    return (
                      <Pressable
                        key={opt.id}
                        testID={`tactic-opt-${opt.id}`}
                        accessibilityRole="button"
                        onPress={() => {
                          setPickedOption(opt);
                          if (opt.best) setTacticBuff(true);
                        }}
                        style={({ pressed }) => ({
                          flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 13, borderRadius: 14,
                          borderWidth: selected ? 2.5 : 1.5, borderColor: border, backgroundColor: pressed ? '#f5ebd6' : bg,
                        })}
                      >
                        <View style={{
                          width: 28, height: 28, borderRadius: 99, alignItems: 'center', justifyContent: 'center',
                          backgroundColor: selected ? (opt.best ? '#166534' : '#b91c1c') : '#e6d8bd',
                        }}>
                          <Txt f="heavy" size={13} color={selected ? '#ffffff' : '#5c462b'}>{opt.id.toUpperCase()}</Txt>
                        </View>
                        <Txt f="semibold" size={14.5} color="#231c15" style={{ flex: 1, lineHeight: 21 }}>{opt.text}</Txt>
                      </Pressable>
                    );
                  })}
                </View>

                {pickedOption ? (
                  <View style={{
                    backgroundColor: pickedOption.best ? '#e5f5eb' : '#fff3e0', borderRadius: 14, padding: 14, gap: 6,
                    borderWidth: 1.5, borderColor: pickedOption.best ? '#166534' : '#c2410c',
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {pickedOption.best ? <Check size={18} color="#166534" /> : <Sparkles size={18} color="#c2410c" />}
                      <Txt f="heavy" size={14} color={pickedOption.best ? '#166534' : '#9a3412'}>
                        {pickedOption.best ? 'Chính xác! Em đã thấu hiểu binh pháp nhà Trần' : 'Gợi ý sử học — Em có thể chọn lại phương án tối ưu'}
                      </Txt>
                    </View>
                    <Txt size={14} color="#231c15" style={{ lineHeight: 21 }}>{pickedOption.feedback}</Txt>
                    {pickedOption.buffLabel ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Flame size={15} color="#b45309" />
                        <Txt f="bold" size={13} color="#92400e">Thưởng chiến thuật: {pickedOption.buffLabel}</Txt>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {/* CHỌN VŨ KHÍ XUẤT TRẬN TỪ KHO ĐỒ */}
                {weapons.length > 0 ? (
                  <View testID="battle-weapon-picker" style={{ backgroundColor: '#fff8ea', borderRadius: 16, padding: 12, borderWidth: 1.5, borderColor: '#d9b574', gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Swords size={16} color="#991b1b" />
                        <Txt f="heavy" size={13.5} color="#5c2406">CHỌN VŨ KHÍ XUẤT TRẬN ({ownedWeaponCount}/{weapons.length} đã mở)</Txt>
                      </View>
                      <Txt size={11.5} color="#7c5a2b">Đổi vũ khí đã mua để thay chiêu đánh trên chiến trường</Txt>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {weapons.map((w) => {
                        const selected = weaponCode === w.code;
                        const art = SHOP_ITEM_ART[w.code];
                        return (
                          <Pressable
                            key={w.id}
                            disabled={switchingWeapon}
                            onPress={() => pickBattleWeapon(w)}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            testID={`battle-weapon-${w.code}`}
                            style={({ pressed }) => ({
                              flexDirection: 'row', alignItems: 'center', gap: 7,
                              paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12,
                              borderWidth: selected ? 2.5 : 1.5,
                              borderColor: selected ? '#15803d' : w.owned ? '#cfa663' : '#dfd2bc',
                              backgroundColor: selected ? '#e6f7ec' : w.owned ? '#ffffff' : '#f4eee2',
                              opacity: w.owned ? (pressed ? 0.85 : 1) : 0.65,
                            })}>
                            {art ? (
                              <Image source={art} style={{ width: 28, height: 28 }} resizeMode="contain" />
                            ) : (
                              <Swords size={18} color="#92400e" />
                            )}
                            <View style={{ gap: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Txt f="heavy" size={12} color={selected ? '#14532d' : '#231c15'}>{w.name}</Txt>
                                {selected ? <Check size={13} color="#15803d" strokeWidth={3} /> : !w.owned ? <Lock size={11} color="#8c7a64" /> : null}
                              </View>
                              <Txt size={10.5} color={w.owned ? '#7c5a2b' : '#8c7a64'}>
                                {w.owned ? (WEAPON_TRAIT[w.code] ?? 'Sẵn sàng ra trận') : `${w.price} vàng · Cửa hàng`}
                              </Txt>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <Txt size={12.5} color="#6b5638" style={{ flex: 1 }}>{doctrine.summary}</Txt>
                  <Btn
                    title={tacticBuff ? 'Xuất trận với Lợi thế Chiến thuật!' : 'Xuất trận ngay'}
                    icon={Swords}
                    tone="son"
                    disabled={!pickedOption}
                    onPress={() => setPhase('battle')}
                    testID="tactic-launch-battle"
                  />
                </View>
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* ============================================================ KHO VŨ KHÍ ĐỔI TRỰC TIẾP TRONG TRẬN */}
        {weaponOpen ? (
          <View testID="topdown-weapon-modal" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.78)', justifyContent: 'center', padding: 16, zIndex: 25 }}>
            <ScrollView style={{ maxHeight: '100%' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ width: '100%', maxWidth: 740, backgroundColor: '#fbf5e8', borderRadius: 24, borderWidth: 3, borderColor: '#c99325', padding: compact ? 16 : 22, gap: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Swords size={22} color="#991b1b" />
                    <View>
                      <Txt f="heavy" size={18} color="#231c15">Kho vũ khí Xuất trận ({ownedWeaponCount}/{weapons.length})</Txt>
                      <Txt size={12.5} color="#6b5638">Chọn vũ khí em đã sở hữu để đổi ngay trên chiến trường 2D</Txt>
                    </View>
                  </View>
                  <Pressable onPress={() => setWeaponOpen(false)} accessibilityRole="button" accessibilityLabel="Đóng kho vũ khí"
                    style={{ padding: 8, borderRadius: 10, backgroundColor: '#efe2c6' }}>
                    <X size={18} color="#5c3d1e" />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {weapons.map((w) => {
                    const selected = weaponCode === w.code;
                    const art = SHOP_ITEM_ART[w.code];
                    return (
                      <Pressable
                        key={w.id}
                        disabled={switchingWeapon}
                        onPress={() => {
                          pickBattleWeapon(w);
                          if (w.owned) setWeaponOpen(false);
                        }}
                        accessibilityRole="button"
                        testID={`hud-weapon-${w.code}`}
                        style={({ pressed }) => ({
                          flexGrow: 1, flexBasis: compact ? '46%' : '30%', minWidth: 165,
                          borderRadius: 16, padding: 12, gap: 8,
                          borderWidth: selected ? 2.5 : 1.5,
                          borderColor: selected ? '#15803d' : w.owned ? '#d8b67c' : '#e0d6c4',
                          backgroundColor: selected ? '#eaf9ef' : w.owned ? '#ffffff' : '#f4eee2',
                          opacity: w.owned ? (pressed ? 0.88 : 1) : 0.72,
                        })}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: '#fff6e2', borderWidth: 1.5, borderColor: '#e5c17b', alignItems: 'center', justifyContent: 'center' }}>
                            {art ? <Image source={art} style={{ width: 38, height: 38 }} resizeMode="contain" /> : <Swords size={22} color="#92400e" />}
                          </View>
                          <View style={{ flex: 1, gap: 2 }}>
                            <Txt f="heavy" size={14} color="#231c15" numberOfLines={1}>{w.name}</Txt>
                            <Txt f="bold" size={11.5} color={selected ? '#15803d' : w.owned ? '#92400e' : '#7a6c5a'}>
                              {selected ? '✓ Đang cầm ra trận' : w.owned ? (WEAPON_TRAIT[w.code] ?? 'Sẵn sàng') : `Chưa mở · ${w.price} vàng`}
                            </Txt>
                          </View>
                        </View>
                        {w.description ? <Txt size={12} color="#5c4a36" numberOfLines={2}>{w.description}</Txt> : null}
                      </Pressable>
                    );
                  })}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <Btn
                    title="Ghé Cửa hàng mua thêm vũ khí"
                    icon={Store}
                    tone="giay"
                    onPress={() => { setWeaponOpen(false); nav.go('cua-hang'); }}
                    testID="weapon-modal-go-shop"
                  />
                  <Btn title="Quay lại trận đánh" icon={Play} tone="son" onPress={() => setWeaponOpen(false)} testID="weapon-modal-close" />
                </View>
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* ============================================================ HẬU SỰ ĐẶC BIỆT: BẮT GIAM & XỬ LÝ Ô MÃ NHI (1288–1289) */}
        {phase === 'epilogue' && chapter.epilogueDecision ? (
          <View testID="topdown-epilogue-modal" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.82)', justifyContent: 'center', padding: 16 }}>
            <ScrollView style={{ maxHeight: '100%' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ width: '100%', maxWidth: 800, backgroundColor: '#fbf5e8', borderRadius: 24, borderWidth: 3, borderColor: '#d99a06', padding: compact ? 16 : 24, gap: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <View style={{ padding: 3, borderRadius: 16, borderWidth: 2.5, borderColor: '#991b1b', backgroundColor: '#fff' }}>
                      <Portrait code="o-ma-nhi" size={64} />
                    </View>
                    <View style={{ padding: 3, borderRadius: 16, borderWidth: 2.5, borderColor: '#d99a06', backgroundColor: '#fff' }}>
                      <Portrait code="tran-nhan-tong" size={64} />
                    </View>
                  </View>
                  <View style={{ flex: 1, minWidth: 220, gap: 3 }}>
                    <View style={{ alignSelf: 'flex-start', backgroundColor: '#7e1616', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                      <Txt f="heavy" size={11} color="#fef08a">HẬU SỰ LỊCH SỬ · THĂNG LONG 1288–1289</Txt>
                    </View>
                    <Txt f="heavy" size={18} color="#231c15">{chapter.epilogueDecision.title}</Txt>
                  </View>
                </View>

                <View style={{ backgroundColor: '#f3e8d2', borderRadius: 14, padding: 14, borderLeftWidth: 4, borderLeftColor: '#991b1b', gap: 4 }}>
                  <Txt f="bold" size={12.5} color="#7e1616">DIỄN BIẾN SAU KHI BẮT SỐNG Ô MÃ NHI & PHÀN TIẾP</Txt>
                  <Txt size={14.5} color="#2b2118" style={{ lineHeight: 22 }}>{chapter.epilogueDecision.context}</Txt>
                </View>

                <Txt f="heavy" size={15.5} color="#1f1710">{chapter.epilogueDecision.prompt}</Txt>

                <View style={{ gap: 10 }}>
                  {chapter.epilogueDecision.options.map((opt) => {
                    const sel = pickedEpilogue?.id === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        testID={`epilogue-opt-${opt.id}`}
                        accessibilityRole="button"
                        onPress={() => setPickedEpilogue(opt)}
                        style={({ pressed }) => ({
                          flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 13, borderRadius: 14,
                          borderWidth: sel ? 2.5 : 1.5, borderColor: sel ? (opt.best ? '#166534' : '#b91c1c') : '#d8c5a0',
                          backgroundColor: pressed ? '#f5ebd6' : sel ? (opt.best ? '#e6f6ec' : '#fdecec') : '#fffdf8',
                        })}
                      >
                        <View style={{ width: 28, height: 28, borderRadius: 99, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? (opt.best ? '#166534' : '#b91c1c') : '#e6d8bd' }}>
                          <Txt f="heavy" size={13} color={sel ? '#ffffff' : '#5c462b'}>{opt.id.toUpperCase()}</Txt>
                        </View>
                        <Txt f="semibold" size={14.5} color="#231c15" style={{ flex: 1, lineHeight: 21 }}>{opt.text}</Txt>
                      </Pressable>
                    );
                  })}
                </View>

                {pickedEpilogue ? (
                  <View style={{ backgroundColor: pickedEpilogue.best ? '#e5f5eb' : '#fff3e0', borderRadius: 14, padding: 14, gap: 6, borderWidth: 1.5, borderColor: pickedEpilogue.best ? '#166534' : '#c2410c' }}>
                    <Txt f="heavy" size={14} color={pickedEpilogue.best ? '#166534' : '#9a3412'}>
                      {pickedEpilogue.best ? 'Chính xác! Mưu kế ngoại giao tuyệt đỉnh của nhà Trần' : 'Gợi ý sử học — Hãy cân nhắc phương án vừa trừ hậu họa vừa tránh chiến tranh lần 4'}
                    </Txt>
                    <Txt size={14} color="#231c15" style={{ lineHeight: 21 }}>{pickedEpilogue.feedback}</Txt>
                    {pickedEpilogue.best ? (
                      <Txt f="semibold" size={13.5} color="#14532d" style={{ lineHeight: 20 }}>Kết cục lịch sử (1289): {chapter.epilogueDecision.historicalEnding}</Txt>
                    ) : null}
                  </View>
                ) : null}

                <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                  <Btn title="Nhận phong tước Đại vương Thượng Quốc Công!" icon={Crown} tone="son" disabled={!pickedEpilogue} onPress={() => setPhase('victory')} testID="epilogue-finish-btn" />
                </View>
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* ============================================================ TỔNG KẾT CHIẾN THẮNG & MỞ SỔ TAY SỬ VIỆT */}
        {phase === 'victory' && outcome ? (
          <View testID="topdown-victory-modal" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.78)', justifyContent: 'center', padding: 16 }}>
            <ScrollView style={{ maxHeight: '100%' }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center' }}>
              <View style={{
                width: '100%', maxWidth: 720, backgroundColor: '#fbf5e8', borderRadius: 24,
                borderWidth: 3, borderColor: '#d99a06', padding: compact ? 18 : 24, gap: 14,
              }}>
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <View style={{ backgroundColor: '#fef3c7', paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999, borderWidth: 1.5, borderColor: '#d99a06' }}>
                    <Txt f="heavy" size={12} color="#92400e">ĐẠI THẮNG CHƯƠNG {chapter.id}/12</Txt>
                  </View>
                  <Txt f="heavy" size={24} color="#7e1616" center>{chapter.title}</Txt>
                  <StarRow n={outcome.stars} size={30} />
                </View>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                  <View style={{ backgroundColor: '#fffdf8', borderRadius: 14, borderWidth: 1, borderColor: '#e2d2b3', paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', minWidth: 120 }}>
                    <Txt size={11.5} color="#7c5a2b">Điểm chiến công</Txt>
                    <Txt f="heavy" size={20} color="#7e1616">{outcome.score}</Txt>
                  </View>
                  <View style={{ backgroundColor: '#fffdf8', borderRadius: 14, borderWidth: 1, borderColor: '#e2d2b3', paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', minWidth: 150 }}>
                    <Txt size={11.5} color="#7c5a2b">Quân hàm hiện tại</Txt>
                    <Txt f="heavy" size={15} color="#92400e">{rankInfo.current.name}</Txt>
                  </View>
                  <View style={{ backgroundColor: '#fffdf8', borderRadius: 14, borderWidth: 1, borderColor: '#e2d2b3', paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center', minWidth: 120 }}>
                    <Txt size={11.5} color="#7c5a2b">Sổ Tay Sử Việt</Txt>
                    <Txt f="heavy" size={18} color="#166534">{progress.handbook.length}/12 trang</Txt>
                  </View>
                </View>

                {savedRes && (savedRes.chapter_xp > 0 || savedRes.battle_xp > 0) ? (
                  <View style={{ backgroundColor: '#e5f5eb', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#166534', alignItems: 'center' }}>
                    <Txt f="bold" size={13.5} color="#166534">
                      +{savedRes.chapter_xp + savedRes.battle_xp} KN đã cộng vào hồ sơ học sinh{savedRes.stage_synced ? ' · Đã hoàn thành Bước 4 của chặng!' : ''}
                    </Txt>
                  </View>
                ) : saving ? (
                  <Txt size={13} color="#7c5a2b" center>Đang lưu chiến công và trang Sổ Tay Sử Việt lên máy chủ…</Txt>
                ) : null}

                {/* Thẻ mở khóa trang Sổ Tay Sử Việt */}
                <View style={{ backgroundColor: '#f3e8d2', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#c9a66b', gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <BookOpen size={17} color="#7e1616" />
                      <Txt f="heavy" size={14} color="#7e1616">ĐÃ MỞ TRANG {chapter.id}/12 — SỔ TAY SỬ VIỆT</Txt>
                    </View>
                    <Pressable onPress={() => { setBookPage(chapter.id); setBookOpen(true); }} accessibilityRole="button">
                      <Txt f="bold" size={13} color="#92400e">Đọc chi tiết →</Txt>
                    </Pressable>
                  </View>
                  <Txt f="bold" size={15} color="#231c15">{chapter.handbook.title}</Txt>
                  <Txt size={13.5} color="#473726" style={{ lineHeight: 20 }}>“{chapter.handbook.quote}” — {chapter.handbook.quoteBy}</Txt>
                  <Txt size={11.5} color="#7c5a2b">Nguồn: {chapter.handbook.pdfRef}</Txt>
                </View>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
                  <Btn title="Bản Đồ 12 Chương" icon={MapIcon} tone="giay" onPress={() => setMapOpen(true)} />
                  <Btn title="Đánh lại" icon={RotateCcw} tone="giay" onPress={() => startChapter(chapter.id)} />
                  {savedRes?.stage_synced ? (
                    <Btn title="Sử quan tổng kết" icon={Award} tone="giay" onPress={onStageSummary} testID="topdown-to-summary" />
                  ) : null}
                  {nextChapter ? (
                    <Btn title={`Sang Chương ${nextChapter.id}: ${nextChapter.shortTitle}`} iconRight={ChevronRight} tone="son" onPress={() => startChapter(nextChapter.id)} testID="topdown-next-chapter" />
                  ) : (
                    <Btn title="Về chặng hoàn tất" icon={Crown} tone="son" onPress={onExit} />
                  )}
                </View>
              </View>
            </ScrollView>
          </View>
        ) : null}

        {/* ============================================================ THẤT BẠI — PHÂN TÍCH SAI LẦM & ĐÁNH LẠI NGAY */}
        {phase === 'defeat' ? (
          <View testID="topdown-defeat-modal" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.78)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
            <View style={{ width: '100%', maxWidth: 540, backgroundColor: '#fbf5e8', borderRadius: 22, borderWidth: 3, borderColor: '#991b1b', padding: 22, gap: 14, alignItems: 'center' }}>
              <Shield size={40} color="#991b1b" />
              <Txt f="heavy" size={22} color="#7e1616" center>Thế trận chưa thành công!</Txt>
              <Txt size={14.5} color="#3a2c1e" center style={{ lineHeight: 22 }}>
                {outcome?.failReason ?? `Quân giặc quá đông — hãy di chuyển linh hoạt tránh tên bắn, tận dụng kỹ năng “${chapter.ally.skillName}” (Space) và chọn đúng tư duy chiến thuật nhà Trần!`}
              </Txt>
              {outcome?.mistakes?.length ? (
                <View style={{ width: '100%', backgroundColor: '#fdecec', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#f87171', gap: 4 }}>
                  <Txt f="heavy" size={12.5} color="#991b1b">Rút kinh nghiệm chiến thuật:</Txt>
                  {outcome.mistakes.map((m) => <Txt key={m} size={13} color="#7f1d1d">• {m}</Txt>)}
                </View>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Btn title="Về chặng" tone="giay" onPress={onExit} />
                <Btn title="Thử lại chương này" icon={RotateCcw} tone="son" onPress={() => startChapter(chapter.id)} testID="topdown-retry-btn" />
              </View>
            </View>
          </View>
        ) : null}

        {/* ============================================================ BẢN ĐỒ CHIẾN DỊCH (12 CHƯƠNG & QUÂN HÀM) */}
        {mapOpen ? (
          <View testID="topdown-campaign-map" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.8)', justifyContent: 'center', padding: 16 }}>
            <View style={{ width: '100%', maxWidth: 980, maxHeight: '94%', alignSelf: 'center', backgroundColor: '#fbf5e8', borderRadius: 24, borderWidth: 3, borderColor: '#b48a3e', overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#7e1616', borderBottomWidth: 2, borderBottomColor: '#d99a06' }}>
                <View style={{ gap: 2 }}>
                  <Txt f="heavy" size={19} color="#ffffff">Bản Đồ Chiến Dịch — 12 Trận Đánh Đông A</Txt>
                  <Txt size={12.5} color="#fde68a">Chọn tự do bất kỳ chương nào hoặc đi liền mạch 1 → 12 để thăng quân hàm Đại vương Thượng Quốc Công</Txt>
                </View>
                <Pressable onPress={() => setMapOpen(false)} accessibilityRole="button" accessibilityLabel="Đóng bản đồ chiến dịch"
                  style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={20} color="#ffffff" />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
                {/* Thanh Quân hàm lên Thượng Quốc Công */}
                <View style={{ backgroundColor: '#f3e8d2', borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: '#c9a66b', gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Crown size={20} color="#b45309" />
                      <Txt f="heavy" size={15} color="#7e1616">Quân hàm của Minh Vũ: {rankInfo.current.name} ({progress.cleared.length}/12 chương)</Txt>
                    </View>
                    <Txt size={12.5} color="#6b5638">
                      {rankInfo.next ? `Bậc kế tiếp: ${rankInfo.next.name} (cần ${rankInfo.next.minCleared} chương)` : 'Đã đạt đỉnh cao Thượng Quốc Công!'}
                    </Txt>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {MILITARY_RANKS.map((r) => {
                      const reached = progress.cleared.length >= r.minCleared;
                      return (
                        <View key={r.level} style={{
                          paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999,
                          backgroundColor: reached ? '#7e1616' : '#e6dac4', borderWidth: 1, borderColor: reached ? '#f6c445' : '#ccb999',
                        }}>
                          <Txt f="bold" size={11.5} color={reached ? '#fef08a' : '#6b5638'}>{r.name}</Txt>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Danh sách 12 chương chia 3 cuộc kháng chiến kèm tóm tắt Diễn biến/Chiến thuật & Trận then chốt */}
                {CAMPAIGN_OVERVIEWS.map((group) => (
                  <View key={group.no} style={{ gap: 10 }}>
                    <View style={{ backgroundColor: '#f7efe0', borderRadius: 14, padding: 12, borderLeftWidth: 4, borderLeftColor: group.color, gap: 4 }}>
                      <Txt f="heavy" size={15.5} color={group.color}>{group.title}</Txt>
                      <Txt size={12.5} color="#3a2c1e" style={{ lineHeight: 19 }}>• Diễn biến & chiến thuật: {group.tacticsSummary}</Txt>
                      <Txt size={12.5} color="#5c3317" style={{ lineHeight: 19 }}>• Trận then chốt & kết quả: {group.keyBattlesSummary}</Txt>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                      {TOPDOWN_CHAPTERS.filter((c) => c.campaignNo === group.no).map((c) => {
                        const done = progress.cleared.includes(c.id);
                        const st = progress.stars[String(c.id)] ?? 0;
                        const active = c.id === chapter.id;
                        const mb = MODE_BADGE[c.gameplayMode];
                        return (
                          <Pressable
                            key={c.id}
                            testID={`map-chapter-${c.id}`}
                            accessibilityRole="button"
                            onPress={() => startChapter(c.id)}
                            style={({ pressed }) => ({
                              width: compact ? '100%' : '48.8%', backgroundColor: active ? '#fff8e7' : '#fffdf8',
                              borderRadius: 16, borderWidth: active ? 2.5 : 1.5, borderColor: active ? '#991b1b' : done ? '#166534' : '#dccab0',
                              padding: 12, gap: 6, opacity: pressed ? 0.88 : 1,
                            })}
                          >
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
                                <Portrait code={c.ally.portrait} size={40} round />
                                <View style={{ flexShrink: 1 }}>
                                  <Txt f="heavy" size={14} color="#231c15" numberOfLines={1}>Chương {c.id}: {c.shortTitle}</Txt>
                                  <Txt size={11.5} color="#7c5a2b" numberOfLines={1}>{c.dateLabel} · {c.ally.name}</Txt>
                                </View>
                              </View>
                              {done ? (
                                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                                  <View style={{ flexDirection: 'row', gap: 2 }}>
                                    {[1, 2, 3].map((k) => <Star key={k} size={13} color="#d99a06" fill={k <= st ? '#facc15' : 'transparent'} />)}
                                  </View>
                                  <Txt f="bold" size={11} color="#166534">Đã vượt qua</Txt>
                                </View>
                              ) : (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#faede8', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 }}>
                                  <Play size={12} color="#991b1b" />
                                  <Txt f="bold" size={11.5} color="#991b1b">Vào chơi</Txt>
                                </View>
                              )}
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                              <View style={{ backgroundColor: mb.bg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 }}>
                                <Txt f="bold" size={10.5} color={mb.color}>{mb.label}</Txt>
                              </View>
                              <Txt size={11.5} color="#5c462b" numberOfLines={1} style={{ flexShrink: 1 }}>{c.place}</Txt>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        ) : null}

        {/* ============================================================ SỔ TAY SỬ VIỆT (12 TRANG TỪ PDF TẬP 5) */}
        {bookOpen ? (
          <View testID="topdown-handbook-modal" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12, 10, 8, 0.82)', justifyContent: 'center', padding: 16 }}>
            <View style={{ width: '100%', maxWidth: 940, maxHeight: '94%', alignSelf: 'center', backgroundColor: '#fbf5e8', borderRadius: 24, borderWidth: 3, borderColor: '#b48a3e', overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#5c3317', borderBottomWidth: 2, borderBottomColor: '#f6c445' }}>
                <View style={{ gap: 2 }}>
                  <Txt f="heavy" size={19} color="#fef3c7">Sổ Tay Sử Việt ({progress.handbook.length}/12 trang)</Txt>
                  <Txt size={12.5} color="#e6d3ad">Biên soạn từ Lịch Sử Việt Nam Bằng Tranh — Tập 5: Nhà Trần thắng giặc Nguyên Mông</Txt>
                </View>
                <Pressable onPress={() => setBookOpen(false)} accessibilityRole="button" accessibilityLabel="Đóng Sổ Tay Sử Việt"
                  style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                  <X size={20} color="#ffffff" />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
                {/* Thanh chọn 12 trang Sổ Tay */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {TOPDOWN_CHAPTERS.map((c) => {
                    const owned = progress.handbook.includes(c.id);
                    const sel = bookPage === c.id;
                    return (
                      <Pressable
                        key={c.id}
                        testID={`handbook-tab-${c.id}`}
                        accessibilityRole="button"
                        onPress={() => setBookPage(c.id)}
                        style={{
                          paddingHorizontal: 11, paddingVertical: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 5,
                          backgroundColor: sel ? '#7e1616' : owned ? '#e5f5eb' : '#ece3d2',
                          borderWidth: 1.5, borderColor: sel ? '#f6c445' : owned ? '#166534' : '#ccb999',
                        }}
                      >
                        {owned ? <Check size={12} color={sel ? '#fef08a' : '#166534'} /> : <Lock size={12} color={sel ? '#fef08a' : '#7c674d'} />}
                        <Txt f="bold" size={12} color={sel ? '#ffffff' : owned ? '#166534' : '#6b5638'}>Trang {c.id}</Txt>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Nội dung trang Sổ Tay Sử Việt đang chọn */}
                {isCurrentBookUnlocked ? (
                  <View style={{ backgroundColor: '#fffdf7', borderRadius: 18, borderWidth: 2, borderColor: '#d4be96', padding: 18, gap: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <Portrait code={chapterById(bookPage).ally.portrait} size={64} />
                      <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
                        <Txt f="heavy" size={12} color="#991b1b">TRANG {currentHandbook.chapter}/12 · {currentHandbook.dateLabel}</Txt>
                        <Txt f="heavy" size={19} color="#231c15">{currentHandbook.title}</Txt>
                        <Txt size={13} color="#6b5638">{currentHandbook.place}</Txt>
                      </View>
                    </View>
                    <Txt size={15} color="#2b2118" style={{ lineHeight: 24 }}>{currentHandbook.summary}</Txt>
                    <View style={{ gap: 6, backgroundColor: '#f7efe0', borderRadius: 12, padding: 12 }}>
                      <Txt f="heavy" size={13} color="#7e1616">Dữ kiện lịch sử cần nhớ</Txt>
                      {currentHandbook.keyFacts.map((fact) => (
                        <Txt key={fact} size={14} color="#2b2118" style={{ lineHeight: 21 }}>• {fact}</Txt>
                      ))}
                    </View>
                    <View style={{ borderLeftWidth: 4, borderLeftColor: '#b48a3e', paddingLeft: 12, gap: 3 }}>
                      <Txt f="bold" size={14.5} color="#5c3317">“{currentHandbook.quote}”</Txt>
                      <Txt size={12.5} color="#7c5a2b">— {currentHandbook.quoteBy}</Txt>
                    </View>
                    <Txt size={12} color="#8a6c44">Nguồn tham khảo: {currentHandbook.pdfRef}</Txt>
                  </View>
                ) : (
                  <View style={{ backgroundColor: '#f3e8d2', borderRadius: 18, borderWidth: 1.5, borderColor: '#c9a66b', padding: 24, alignItems: 'center', gap: 10 }}>
                    <Lock size={34} color="#7c5a2b" />
                    <Txt f="heavy" size={17} color="#5c3317" center>Trang {bookPage}: {chapterById(bookPage).shortTitle} chưa mở khóa</Txt>
                    <Txt size={14} color="#6b5638" center>Hoàn thành Chương {bookPage} trong Chiến dịch 2D Top-Down để sưu tầm trang Sổ Tay Sử Việt này!</Txt>
                    <Btn title={`Xuất trận Chương ${bookPage} ngay`} icon={Swords} tone="son" onPress={() => startChapter(bookPage)} />
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
};
