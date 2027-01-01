/**
 * Cảnh "tranh sống" của video Rồng Con kể chuyện – bản điện thoại (Android / iOS): chỉ hiện bức tranh trận của chặng đứng yên.
 * Tranh chuyển động (máy quay đổi góc theo câu, người và thuyền cử động, nước lấp lánh) vẽ trên canvas của trình duyệt: SagaStoryScene.web.tsx.
 * Khung video trên điện thoại hiện vẫn dùng cách vẽ cũ (SagaStoryVideo.tsx chỉ gọi cảnh này trên web); thành phần này giữ cùng tên, cùng thuộc tính.
 */
import React from 'react';
import { Image, View } from 'react-native';
import { BATTLE_ART } from '@/components/portal/BattleMedia';
import { BATTLE_SCENES } from '@/lib/battle-scenes';
import type { StorySceneProps } from '@/lib/story-scene';

const StoryScene: React.FC<StorySceneProps> = ({ sceneId, w, h, label }) => {
  const scene = BATTLE_SCENES[sceneId] ?? BATTLE_SCENES[1];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, overflow: 'hidden', backgroundColor: '#1d2a1c' }} testID="story-scene">
      <Image source={BATTLE_ART[scene.art]} resizeMode="cover" accessibilityLabel={label} style={{ width: w, height: h }} />
    </View>
  );
};

export const SagaStoryScene = React.memo(StoryScene);
