/**
 * Bước "Vào trận đánh" trên ứng dụng điện thoại gốc (bản web vẽ cả trận trên tranh, xem TopDownCanvas.web.tsx).
 */
import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { Sparkles, Swords } from 'lucide-react-native';
import { BATTLE_ART } from '@/components/portal/BattleMedia';
import { Btn, Txt } from '@/components/ui';
import type { BattleCanvasProps } from '@/lib/battle-engine';
import { BATTLE_SCENES } from '@/lib/battle-scenes';

export const TopDownCanvas: React.FC<BattleCanvasProps> = ({ chapter, tacticBuff, onFinish }) => {
  const [hits, setHits] = useState(0);
  const need = Math.max(4, Math.ceil(chapter.objectiveTarget / 2));
  const scene = BATTLE_SCENES[chapter.id] ?? BATTLE_SCENES[1];
  const strike = (power: number) => {
    const next = hits + power;
    setHits(next);
    if (next >= need) onFinish({ won: true, stars: tacticBuff ? 3 : 2, score: 1150 + (tacticBuff ? 250 : 0), defeated: chapter.objectiveTarget, hpPercent: 88, elapsedSec: 25 });
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#1d2a1c', justifyContent: 'flex-end' }}>
      <Image source={BATTLE_ART[scene.art]} resizeMode="cover" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, width: '100%', height: '100%' }} />
      <View style={{ margin: 14, padding: 14, gap: 12, borderRadius: 16, backgroundColor: 'rgba(36, 22, 10, 0.88)', alignItems: 'center' }}>
        <Txt f="bold" size={15} color="#fff6df" center>{scene.goal}</Txt>
        <Txt f="bold" size={15} color="#ffe9b0">{Math.min(hits, need)} / {need}</Txt>
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Btn title="Đánh" icon={Swords} tone="son" onPress={() => strike(1)} />
          <Btn title={chapter.skill.name} icon={Sparkles} tone="giay" onPress={() => strike(2)} />
        </View>
      </View>
    </View>
  );
};
