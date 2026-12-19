// Exact 15-second / 450-frame zero-gap slapstick storyboard
export type KulasSceneId =
  | 's1_arrogant'
  | 's2_big_catch'
  | 's3_epic_battle'
  | 's4_pants_off'
  | 's5_fish_twist';

export interface KulasScene {
  id: KulasSceneId;
  startFrame: number; // inclusive
  endFrame: number;   // exclusive
}

export const KULAS_TIMELINE = {
  fps: 30,
  durationSeconds: 15,
  totalFrames: 450,
  audioFile: 'audio/kulas_fishing_mix.mp3',
  watermark: '@synthstoriesPH',
  scenes: [
    { id: 's1_arrogant',    startFrame: 0,   endFrame: 90  }, // 0-3s  | frames 0-89
    { id: 's2_big_catch',   startFrame: 90,  endFrame: 180 }, // 3-6s  | frames 90-179
    { id: 's3_epic_battle', startFrame: 180, endFrame: 300 }, // 6-10s | frames 180-299
    { id: 's4_pants_off',   startFrame: 300, endFrame: 390 }, // 10-13s| frames 300-389
    { id: 's5_fish_twist',  startFrame: 390, endFrame: 450 }, // 13-15s| frames 390-449
  ] as KulasScene[],
};

// Runtime zero-gap continuity invariant
if (KULAS_TIMELINE.scenes[0].startFrame !== 0) {
  throw new Error('Scene 1 must start at frame 0');
}
if (KULAS_TIMELINE.scenes[KULAS_TIMELINE.scenes.length - 1].endFrame !== KULAS_TIMELINE.totalFrames) {
  throw new Error('Final scene must end at totalFrames (450)');
}
for (let i = 0; i < KULAS_TIMELINE.scenes.length - 1; i++) {
  if (KULAS_TIMELINE.scenes[i].endFrame !== KULAS_TIMELINE.scenes[i + 1].startFrame) {
    throw new Error(`Gap detected between ${KULAS_TIMELINE.scenes[i].id} and ${KULAS_TIMELINE.scenes[i + 1].id}`);
  }
}
