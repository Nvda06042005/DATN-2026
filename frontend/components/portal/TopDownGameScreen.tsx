/**
 * Bước 4 · Vào trận đánh (toàn màn hình): nghe tướng sĩ nói → chọn kế → đánh trận trên tranh → xem điểm.
 * Có thêm: chọn vũ khí, chọn trận khác trong 12 trận, sổ tay lịch sử. Điểm, sao, phần thưởng do máy chủ lưu.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { BookOpen, Check, ChevronLeft, ChevronRight, Heart, Lock, Map as MapIcon, Maximize2, Minimize2, RotateCcw, Store, Swords, X } from 'lucide-react-native';
import * as game from '@/api/gameApi';
import * as saga from '@/lib/saga-api';
import { errorMessage } from '@/api/client';
import type { Session } from '@/components/auth';
import { BATTLE_THUMBS } from '@/components/portal/BattleMedia';
import { Portrait, StarRow, type SagaNav } from '@/components/portal/SagaKit';
import { SHOP_ITEM_ART } from '@/components/portal/StudentPackMedia';
import { TopDownCanvas } from '@/components/portal/TopDownCanvas';
import { Btn, Txt, useToast } from '@/components/ui';
import type { BattleOutcome } from '@/lib/battle-engine';
import { BATTLE_SCENES } from '@/lib/battle-scenes';
import { SPEAKERS, TOPDOWN_CHAPTERS, chapterById, type TacticalOption, type TopDownChapter } from '@/lib/topdown-chapters';
import type { ShopItem } from '@/types/gamification';
import type { IconType } from '@/types/game';
import type { TopDownCompleteResult, TopDownProgress } from '@/types/saga';

const PAPER = '#fbf5e8';
const LINE = '#b48a3e';
const INK = '#231c15';
const SOFT = '#6b5638';
const RED = '#8e1b1b';
const GREEN = '#166534';

const WEAPON_TRAIT: Record<string, string> = {
  'gay-tre': 'Cân bằng', 'kiem-sat': 'Chém nhanh', 'truong-thuong': 'Đâm xa', 'dai-dao': 'Quét rộng',
  'song-chuy': 'Làm choáng', 'cung-no': 'Bắn xa', 'hoa-tien': 'Bắn ba mũi lửa', 'long-tuyen-kiem': 'Rất nhanh',
};
const PARTS: [1 | 2 | 3, string][] = [[1, 'Lần 1 · 1258'], [2, 'Lần 2 · 1285'], [3, 'Lần 3 · 1287–1288']];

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

const EMPTY_PROGRESS: TopDownProgress = { cleared: [], stars: {}, scores: {}, handbook: [], rank: { level: 0, name: '', next_name: null, cleared: 0, total: 12 } };

/** Hộp giữa màn hình; có onClose thì có nút đóng */
const Panel: React.FC<{ id: string; title: string; max?: number; onClose?: () => void; children: React.ReactNode }> = ({ id, title, max = 640, onClose, children }) => (
  <View testID={id} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20, 12, 6, 0.55)', zIndex: 20 }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 14 }}>
      <View style={{ width: '100%', maxWidth: max, backgroundColor: PAPER, borderRadius: 20, borderWidth: 3, borderColor: LINE, padding: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt f="heavy" size={21} color={RED} style={{ flex: 1 }}>{title}</Txt>
          {onClose ? (
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Đóng" testID={`${id}-close`}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#efe2c6' }}>
              <X size={20} color={INK} />
            </Pressable>
          ) : null}
        </View>
        {children}
      </View>
    </ScrollView>
  </View>
);

const BarBtn: React.FC<{ icon: IconType; label: string; onPress: () => void; testID: string }> = ({ icon: Icon, label, onPress, testID }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} testID={testID}
    style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? '#5a3518' : 'rgba(36, 22, 10, 0.86)', borderWidth: 2, borderColor: '#e0b860' })}>
    <Icon size={20} color="#ffe9b0" />
  </Pressable>
);

/** Ba cách làm để chọn: chọn xong hiện đúng / sai và lời giải thích */
const Choices: React.FC<{ options: readonly TacticalOption[]; picked: TacticalOption | null; onPick: (o: TacticalOption) => void; testID: string }> = ({ options, picked, onPick, testID }) => (
  <View style={{ gap: 9 }}>
    {options.map((o) => {
      const on = picked?.id === o.id; const tone = o.best ? GREEN : '#b91c1c';
      return (
        <Pressable key={o.id} testID={`${testID}-${o.id}`} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onPick(o)}
          style={({ pressed }) => ({
            flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, minHeight: 52, borderRadius: 14,
            borderWidth: 2, borderColor: on ? tone : '#d8c5a0', backgroundColor: pressed ? '#f5ebd6' : on ? (o.best ? '#e6f6ec' : '#fdecec') : '#fffdf8',
          })}>
          <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tone : '#e6d8bd' }}>
            {on ? (o.best ? <Check size={16} color="#ffffff" strokeWidth={3} /> : <X size={16} color="#ffffff" strokeWidth={3} />) : <Txt f="heavy" size={13} color="#5c462b">{o.id.toUpperCase()}</Txt>}
          </View>
          <Txt f="semibold" size={15} color={INK} style={{ flex: 1, lineHeight: 22 }}>{o.text}</Txt>
        </Pressable>
      );
    })}
    {picked ? (
      <View style={{ borderRadius: 12, padding: 12, backgroundColor: picked.best ? '#e5f5eb' : '#fff3e0' }}>
        <Txt size={14.5} color={INK} style={{ lineHeight: 21 }}><Txt f="heavy" size={14.5} color={picked.best ? GREEN : '#9a3412'}>{picked.best ? 'Đúng rồi! ' : 'Chưa đúng, em chọn lại nhé. '}</Txt>{picked.feedback}</Txt>
      </View>
    ) : null}
  </View>
);

/** Ảnh nhỏ của một trận (cắt từ tấm 4 × 3) */
const Thumb: React.FC<{ id: number; w: number }> = ({ id, w }) => {
  const h = Math.round((w * 9) / 16); const i = id - 1;
  return (
    <View style={{ width: w, height: h, overflow: 'hidden' }}>
      <Image source={BATTLE_THUMBS} resizeMode="stretch" style={{ position: 'absolute', width: w * 4, height: h * 3, left: -(i % 4) * w, top: -Math.floor(i / 4) * h }} />
    </View>
  );
};

export const TopDownGameScreen: React.FC<TopDownGameScreenProps> = ({ session, nav, stageId, initialChapterId, stageCode, onExit, onStageSummary }) => {
  const toast = useToast();
  const { width } = useWindowDimensions();
  const compact = width < 780;

  const [chapterId, setChapterId] = useState(initialChapterId);
  const [runKey, setRunKey] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [line, setLine] = useState(0);
  const [picked, setPicked] = useState<TacticalOption | null>(null);
  const [pickedEnd, setPickedEnd] = useState<TacticalOption | null>(null);
  const [tacticBuff, setTacticBuff] = useState(false);
  const [progress, setProgress] = useState<TopDownProgress>(EMPTY_PROGRESS);
  const [outcome, setOutcome] = useState<BattleOutcome | null>(null);
  const [saved, setSaved] = useState<TopDownCompleteResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState<'map' | 'book' | 'weapon' | null>(null);
  const [page, setPage] = useState(initialChapterId);
  const [full, setFull] = useState(false);
  const [weapons, setWeapons] = useState<ShopItem[]>([]);
  const [weaponCode, setWeaponCode] = useState<string>(nav.home?.equipment?.weapon?.code ?? 'gay-tre');
  const [hud, setHud] = useState({ hp: 120, maxHp: 120, count: 0, target: 1 });

  const chapter: TopDownChapter = useMemo(() => chapterById(chapterId), [chapterId]);
  const scene = BATTLE_SCENES[chapter.id];
  const owned = useMemo(() => weapons.filter((w) => w.owned), [weapons]);

  useEffect(() => {
    let live = true;
    saga.topDownProgress(session.token).then((p) => { if (live) setProgress(p); }).catch(() => undefined);
    game.gameShop(session.token).then((sh) => {
      if (!live) return;
      const list = sh.items.filter((it) => it.kind === 'weapon');
      setWeapons(list);
      const now = list.find((it) => it.equipped) ?? list.find((it) => it.owned);
      if (now) setWeaponCode(now.code);
    }).catch(() => undefined);
    return () => { live = false; };
  }, [session.token]);

  const pickWeapon = useCallback((w: ShopItem) => {
    if (!w.owned) { toast(`${w.name} giá ${w.price} vàng, mua ở Cửa hàng`); return; }
    setWeaponCode(w.code);
    setWeapons((list) => list.map((it) => ({ ...it, equipped: it.id === w.id })));
    game.setAppearance(session.token, { weapon_id: w.id }).then(() => nav.refresh()).catch(() => undefined);
  }, [nav, session.token, toast]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return undefined;
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFull);
    return () => document.removeEventListener('fullscreenchange', onFull);
  }, []);
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) { void document.exitFullscreen().catch(() => undefined); return; }
    const el = document.querySelector('[data-testid="topdown-game-screen"]') ?? document.documentElement;
    void el.requestFullscreen?.().catch(() => undefined);
  }, []);

  const startChapter = useCallback((id: number) => {
    setChapterId(id); setPage(id); setRunKey((k) => k + 1);
    setPhase('intro'); setLine(0); setPicked(null); setPickedEnd(null); setTacticBuff(false);
    setOutcome(null); setSaved(null); setOpen(null);
  }, []);

  const onFinish = useCallback((res: BattleOutcome) => {
    setOutcome(res);
    if (!res.won) { setPhase('defeat'); return; }
    setLine(0); setPhase('outro'); setSaving(true);
    // đúng trận của chặng đang học thì tính luôn là xong bước 4
    const ofStage = Boolean(stageCode && chapter.stageCodes.includes(stageCode)) || chapter.id === initialChapterId;
    saga.completeTopDown(session.token, {
      chapter: chapter.id, stars: Math.max(1, Math.min(3, res.stars)), score: res.score, tactic_ok: tacticBuff,
      ...(ofStage && stageId > 0 ? { stage_id: stageId } : {}),
    }).then((r) => {
      setSaved(r); setProgress(r.progress);
      if (r.completion?.first) nav.setReward({ stageId, completion: r.completion });
      if (r.chapter_xp > 0 || r.battle_xp > 0 || r.stage_synced) nav.refresh();
    }).catch((e) => toast(errorMessage(e, 'Chưa lưu được kết quả lên máy chủ.'))).finally(() => setSaving(false));
  }, [chapter, initialChapterId, nav, session.token, stageCode, stageId, tacticBuff, toast]);

  const talk = phase === 'intro' ? chapter.intro : phase === 'outro' ? chapter.outro : [];
  const say = talk[line] ?? null;
  const afterTalk: Phase = phase === 'intro' ? 'tactic' : chapter.epilogue ? 'epilogue' : 'victory';
  const next = useCallback(() => { if (line + 1 < talk.length) setLine(line + 1); else setPhase(afterTalk); }, [afterTalk, line, talk.length]);

  // Space / Enter để xem câu tiếp theo
  useEffect(() => {
    if (Platform.OS !== 'web' || !say || open) return undefined;
    const onKey = (ev: KeyboardEvent) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); next(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, open, say]);

  const weaponList = (list: ShopItem[], id: string) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {list.map((w) => {
        const on = weaponCode === w.code; const art = SHOP_ITEM_ART[w.code];
        return (
          <Pressable key={w.id} onPress={() => pickWeapon(w)} accessibilityRole="button" accessibilityState={{ selected: on }} testID={`${id}-${w.code}`}
            style={({ pressed }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12,
              borderWidth: 2, borderColor: on ? GREEN : '#d8c5a0', backgroundColor: on ? '#e6f7ec' : '#fffdf8', opacity: w.owned ? (pressed ? 0.85 : 1) : 0.55,
            })}>
            {art ? <Image source={art} style={{ width: 30, height: 30 }} resizeMode="contain" /> : <Swords size={20} color={RED} />}
            <View>
              <Txt f="bold" size={13.5} color={INK}>{w.name}</Txt>
              <Txt size={12} color={SOFT}>{w.owned ? WEAPON_TRAIT[w.code] ?? '' : `${w.price} vàng`}</Txt>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  const note = chapterById(page).handbook;
  const xp = (saved?.chapter_xp ?? 0) + (saved?.battle_xp ?? 0);
  const cardW = compact ? Math.floor((Math.min(width, 900) - 100) / 2) : 163;

  return (
    <View testID="topdown-game-screen"
      style={Platform.OS === 'web' ? ({ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 90, backgroundColor: '#1d2a1c' } as object) : { flex: 1, backgroundColor: '#1d2a1c' }}>
      <TopDownCanvas key={`${chapter.id}-${runKey}`} chapter={chapter} tacticBuff={tacticBuff} paused={phase !== 'battle' || open !== null} weaponCode={weaponCode} onFinish={onFinish} onHudTick={setHud} />

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 10, right: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <BarBtn icon={ChevronLeft} label="Về chặng" onPress={onExit} testID="topdown-exit" />
        <View pointerEvents="none" style={{ flexDirection: 'row', alignItems: 'center', gap: 9, height: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: 'rgba(36, 22, 10, 0.86)', borderWidth: 2, borderColor: '#e0b860', flexShrink: 1 }}>
          {phase === 'battle' ? (
            <>
              <Heart size={16} color="#ff6b5e" fill="#ff6b5e" />
              <View accessibilityLabel={`Máu ${hud.hp} trên ${hud.maxHp}`} style={{ width: compact ? 56 : 100, height: 9, borderRadius: 5, backgroundColor: '#5b3a2c', overflow: 'hidden' }}>
                <View style={{ width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%`, height: '100%', backgroundColor: hud.hp / Math.max(1, hud.maxHp) > 0.35 ? '#4fc16b' : '#ff6b5e' }} />
              </View>
              <Txt f="heavy" size={15} color="#ffe9b0">{hud.count}/{hud.target}</Txt>
              {!compact ? <Txt f="semibold" size={14} color="#fff6df" numberOfLines={1} style={{ flexShrink: 1 }}>{scene.goal}</Txt> : null}
            </>
          ) : <Txt f="bold" size={14.5} color="#fff6df" numberOfLines={1}>{chapter.shortTitle}</Txt>}
        </View>
        <View pointerEvents="none" style={{ flex: 1 }} />
        <BarBtn icon={Swords} label="Chọn vũ khí" onPress={() => setOpen('weapon')} testID="topdown-weapon-btn" />
        <BarBtn icon={MapIcon} label="Chọn trận khác" onPress={() => setOpen('map')} testID="topdown-open-map" />
        {!compact ? <BarBtn icon={BookOpen} label="Sổ tay lịch sử" onPress={() => { setPage(chapter.id); setOpen('book'); }} testID="topdown-open-book" /> : null}
        {!compact && Platform.OS === 'web' ? <BarBtn icon={full ? Minimize2 : Maximize2} label={full ? 'Thu nhỏ' : 'Toàn màn hình'} onPress={toggleFull} testID="topdown-fullscreen-btn" /> : null}
      </View>

      {say ? (
        <View testID={`vn-${phase}`} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: compact ? 10 : 22, zIndex: 10 }}>
          <View style={{ width: '100%', maxWidth: 820, alignSelf: 'center', backgroundColor: PAPER, borderRadius: 20, borderWidth: 3, borderColor: LINE, padding: compact ? 14 : 18, gap: 10 }}>
            <View style={{ flexDirection: say.who === 'minh-vu' ? 'row-reverse' : 'row', alignItems: 'center', gap: 14 }}>
              <Portrait code={say.who} size={compact ? 66 : 92} />
              <View style={{ flex: 1, gap: 4 }}>
                <Txt f="heavy" size={17} color={RED}>{SPEAKERS[say.who]}</Txt>
                <Txt size={compact ? 15 : 16} color={INK} style={{ lineHeight: compact ? 23 : 25 }}>{say.text}</Txt>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10 }}>
              <Btn title="Bỏ qua" tone="ghost" onPress={() => setPhase(afterTalk)} testID="vn-skip-btn" />
              <Btn title="Tiếp" iconRight={ChevronRight} onPress={next} testID="vn-next-btn" />
            </View>
          </View>
        </View>
      ) : null}

      {phase === 'tactic' ? (
        <Panel id="topdown-tactic-modal" title="Em chọn kế nào?">
          <Txt size={15.5} color={INK} style={{ lineHeight: 23 }}>{chapter.tactic.situation}</Txt>
          <Choices options={chapter.tactic.options} picked={picked} testID="tactic-opt" onPick={(o) => { setPicked(o); if (o.best) setTacticBuff(true); }} />
          {owned.length > 1 ? (
            <View testID="battle-weapon-picker" style={{ gap: 8 }}>
              <Txt f="bold" size={14} color={SOFT}>Vũ khí</Txt>
              {weaponList(owned, 'battle-weapon')}
            </View>
          ) : null}
          <Btn title="Vào trận" icon={Swords} full disabled={!picked} onPress={() => setPhase('battle')} testID="tactic-launch-battle" />
        </Panel>
      ) : null}

      {phase === 'epilogue' && chapter.epilogue ? (
        <Panel id="topdown-epilogue-modal" title="Sau trận đánh">
          <Txt size={15} color={INK} style={{ lineHeight: 22 }}>{chapter.epilogue.context}</Txt>
          <Txt f="bold" size={15.5} color={INK} style={{ lineHeight: 23 }}>{chapter.epilogue.prompt}</Txt>
          <Choices options={chapter.epilogue.options} picked={pickedEnd} onPick={setPickedEnd} testID="epilogue-opt" />
          <Btn title="Tiếp" iconRight={ChevronRight} full disabled={!pickedEnd} onPress={() => setPhase('victory')} testID="epilogue-finish-btn" />
        </Panel>
      ) : null}

      {phase === 'victory' && outcome ? (
        <Panel id="topdown-victory-modal" title={`Thắng trận ${chapter.shortTitle}!`} max={480}>
          <View style={{ alignItems: 'center', gap: 8 }}>
            <StarRow n={outcome.stars} size={40} />
            <Txt f="heavy" size={26} color={INK}>{outcome.score.toLocaleString('vi-VN')} điểm</Txt>
            {xp > 0 ? <Txt f="bold" size={16} color={GREEN}>+{xp} kinh nghiệm</Txt> : null}
          </View>
          {saving || saved?.stage_synced ? (
            <Btn title="Xem kết quả" iconRight={ChevronRight} full loading={saving} onPress={onStageSummary} testID="topdown-to-summary" />
          ) : (
            <Btn title={chapter.id < 12 ? 'Trận tiếp theo' : 'Về chặng'} iconRight={ChevronRight} full onPress={() => (chapter.id < 12 ? startChapter(chapter.id + 1) : onExit())} testID="topdown-next-chapter" />
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            <Btn title="Đánh lại" icon={RotateCcw} tone="giay" onPress={() => startChapter(chapter.id)} />
            <Btn title="Sổ tay" icon={BookOpen} tone="giay" onPress={() => { setPage(chapter.id); setOpen('book'); }} />
          </View>
        </Panel>
      ) : null}

      {phase === 'defeat' ? (
        <Panel id="topdown-defeat-modal" title="Chưa thắng rồi!" max={480}>
          <Txt size={15.5} color={INK} style={{ lineHeight: 23 }}>{outcome?.failReason ?? 'Em thử lại nhé!'}</Txt>
          {outcome?.mistakes?.map((m) => <Txt key={m} size={14.5} color="#7f1d1d">• {m}</Txt>)}
          <Btn title="Đánh lại" icon={RotateCcw} full onPress={() => startChapter(chapter.id)} testID="topdown-retry-btn" />
          <Btn title="Về chặng" tone="giay" full onPress={onExit} />
        </Panel>
      ) : null}

      {open === 'weapon' ? (
        <Panel id="topdown-weapon-modal" title="Chọn vũ khí" onClose={() => setOpen(null)}>
          {weaponList(weapons, 'hud-weapon')}
          <Btn title="Cửa hàng" icon={Store} tone="giay" onPress={() => { setOpen(null); nav.go('cua-hang'); }} testID="weapon-modal-go-shop" />
        </Panel>
      ) : null}

      {open === 'map' ? (
        <Panel id="topdown-campaign-map" title="Chọn trận" max={920} onClose={() => setOpen(null)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <Txt f="bold" size={15} color={SOFT} testID="topdown-rank-pill">Đã thắng {progress.cleared.length}/12 trận{progress.rank.name ? ` · ${progress.rank.name}` : ''}</Txt>
            <Btn title="Sổ tay" icon={BookOpen} tone="giay" size="sm" onPress={() => { setPage(chapter.id); setOpen('book'); }} />
          </View>
          {PARTS.map(([no, name]) => (
            <View key={no} style={{ gap: 8 }}>
              <Txt f="heavy" size={16} color={RED}>{name}</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {TOPDOWN_CHAPTERS.filter((k) => k.campaignNo === no).map((k) => (
                  <Pressable key={k.id} testID={`map-chapter-${k.id}`} accessibilityRole="button" accessibilityLabel={`Trận ${k.shortTitle}`} onPress={() => startChapter(k.id)}
                    style={({ pressed }) => ({ width: cardW + 4, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: k.id === chapter.id ? RED : '#d8c5a0', backgroundColor: '#fffdf8', opacity: pressed ? 0.85 : 1 })}>
                    <Thumb id={k.id} w={cardW} />
                    <View style={{ padding: 8, gap: 3 }}>
                      <Txt f="bold" size={13.5} color={INK} numberOfLines={2}>{k.shortTitle}</Txt>
                      <StarRow n={progress.stars[String(k.id)] ?? 0} size={14} />
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </Panel>
      ) : null}

      {open === 'book' ? (
        <Panel id="topdown-handbook-modal" title="Sổ tay lịch sử" max={760} onClose={() => setOpen(null)}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {TOPDOWN_CHAPTERS.map((k) => {
              const got = progress.handbook.includes(k.id); const on = page === k.id;
              return (
                <Pressable key={k.id} testID={`handbook-tab-${k.id}`} accessibilityRole="button" accessibilityLabel={`Trang ${k.id}${got ? '' : ', chưa mở'}`} accessibilityState={{ selected: on }} onPress={() => setPage(k.id)}
                  style={{ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on ? RED : '#d8c5a0', backgroundColor: on ? RED : got ? '#e6f6ec' : '#efe6d4' }}>
                  {got ? <Txt f="heavy" size={15} color={on ? '#ffffff' : GREEN}>{k.id}</Txt> : <Lock size={15} color={on ? '#ffffff' : SOFT} />}
                </Pressable>
              );
            })}
          </View>
          {progress.handbook.includes(page) ? (
            <View style={{ gap: 10 }}>
              <View>
                <Txt f="heavy" size={18} color={INK}>{note.title}</Txt>
                <Txt size={14} color={SOFT}>{note.dateLabel} · {note.place}</Txt>
              </View>
              <Txt size={15.5} color={INK} style={{ lineHeight: 24 }}>{note.summary}</Txt>
              {note.keyFacts.map((fact) => <Txt key={fact} size={15} color={INK} style={{ lineHeight: 22 }}>• {fact}</Txt>)}
              <Txt f="semibold" size={15} color="#5c3317" style={{ lineHeight: 22 }}>“{note.quote}” – {note.quoteBy}</Txt>
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 14 }}>
              <Lock size={30} color={SOFT} />
              <Txt f="bold" size={15.5} color={INK} center>Thắng trận {chapterById(page).shortTitle} để mở trang này</Txt>
              <Btn title="Vào trận" icon={Swords} onPress={() => startChapter(page)} />
            </View>
          )}
        </Panel>
      ) : null}
    </View>
  );
};
