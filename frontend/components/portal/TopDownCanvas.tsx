/**
 * Bản dự phòng cho nền tảng di động gốc (tương thích chữ ký Props của TopDownCanvas.web.tsx).
 */
import React, { useState } from 'react';
import { View } from 'react-native';
import { Sparkles, Swords } from 'lucide-react-native';
import type { TopDownChapter } from '@/lib/topdown-chapters';
import { Btn, Txt } from '@/components/ui';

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

export const TopDownCanvas: React.FC<TopDownCanvasProps> = ({ chapter, tacticBuff, onFinish }) => {
  const [hits, setHits] = useState(0);
  const need = Math.max(4, Math.ceil(chapter.objectiveTarget / 2));
  const strike = (power: number) => {
    const next = hits + power;
    setHits(next);
    if (next >= need) {
      onFinish({ won: true, stars: tacticBuff ? 3 : 2, score: 1150 + (tacticBuff ? 250 : 0), defeated: chapter.objectiveTarget, hpPercent: 88, elapsedSec: 25 });
    }
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#1b2e24', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 }}>
      <Txt f="heavy" size={20} color="#fef3c7" center>{chapter.title}</Txt>
      <Txt size={14} color="#e2e8f0" center>{chapter.objectiveLabel}</Txt>
      <Txt f="bold" size={16} color="#fde047">Tiến độ: {Math.min(hits, need)} / {need}</Txt>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Btn title="Thực thi cùng Minh Vũ" icon={Swords} tone="son" onPress={() => strike(1)} />
        <Btn title={chapter.ally.skillName} icon={Sparkles} tone="giay" onPress={() => strike(2)} />
      </View>
    </View>
  );
};
