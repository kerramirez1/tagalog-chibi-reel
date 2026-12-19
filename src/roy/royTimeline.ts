// Exact frame-locked timeline, caption chunks & SFX events for StruckSevenTimes
// Locked to authoritative ElevenLabs WAV: uploaded_media_1797657130447.wav (69.980s / 2100 frames @ 30fps)

import { CaptionChunk } from '../engine/AnimatedCaption';
import { SfxEvent } from '../engine/SoundEffectTimeline';

export type RoyShotId =
  | 'shot01_hook'
  | 'shot02_mountains'
  | 'shot03_strike1_tower'
  | 'shot04_strike2_truck'
  | 'shot05_strike3_distance'
  | 'shot06_edu_diagram'
  | 'shot07_lightning_rod'
  | 'shot08_strike4_fire'
  | 'shot09_bucket'
  | 'shot10_strike5_parking'
  | 'shot11_strike6_fishing'
  | 'shot12_strike7_bear'
  | 'shot13_record'
  | 'shot14_eighth_bolt';

export interface RoyShotDef {
  id: RoyShotId;
  startFrame: number;
  endFrame: number; // exclusive
  label?: string;
}

export const ROY_SHOTS: RoyShotDef[] = [
  { id: 'shot01_hook', startFrame: 0, endFrame: 208 },
  { id: 'shot02_mountains', startFrame: 208, endFrame: 376, label: 'MOUNTAIN RANGER' },
  { id: 'shot03_strike1_tower', startFrame: 376, endFrame: 560, label: 'STRIKE 1 · LOOKOUT TOWER' },
  { id: 'shot04_strike2_truck', startFrame: 560, endFrame: 756, label: 'STRIKE 2 · MOUNTAIN ROAD' },
  { id: 'shot05_strike3_distance', startFrame: 756, endFrame: 1018, label: 'STRIKE 3 · KEEP BACK' },
  { id: 'shot06_edu_diagram', startFrame: 1018, endFrame: 1216, label: 'WHY IT HAPPENED' },
  { id: 'shot07_lightning_rod', startFrame: 1216, endFrame: 1320, label: 'HUMAN LIGHTNING ROD' },
  { id: 'shot08_strike4_fire', startFrame: 1320, endFrame: 1404, label: 'STRIKE 4 · HAIR ON FIRE' },
  { id: 'shot09_bucket', startFrame: 1404, endFrame: 1482, label: 'SAFETY PROTOCOL' },
  { id: 'shot10_strike5_parking', startFrame: 1482, endFrame: 1538, label: 'STRIKE 5 · PARKING LOT' },
  { id: 'shot11_strike6_fishing', startFrame: 1538, endFrame: 1594, label: 'STRIKE 6 · FISHING' },
  { id: 'shot12_strike7_bear', startFrame: 1594, endFrame: 1732, label: 'STRIKE 7 · THE BEAR' },
  { id: 'shot13_record', startFrame: 1732, endFrame: 1924, label: 'WORLD RECORD' },
  { id: 'shot14_eighth_bolt', startFrame: 1924, endFrame: 2100 },
];

export const ROY_TIMELINE = {
  fps: 30,
  totalFrames: 2100,
  width: 1080,
  height: 1920,
  shots: ROY_SHOTS,
};

// Runtime zero-gap validation
for (let i = 0; i < ROY_SHOTS.length; i++) {
  if (i === 0 && ROY_SHOTS[i].startFrame !== 0) {
    throw new Error('ROY_SHOTS must start at frame 0');
  }
  if (i > 0 && ROY_SHOTS[i].startFrame !== ROY_SHOTS[i - 1].endFrame) {
    throw new Error(`Gap/overlap between ${ROY_SHOTS[i - 1].id} and ${ROY_SHOTS[i].id}`);
  }
}
if (ROY_SHOTS[ROY_SHOTS.length - 1].endFrame !== ROY_TIMELINE.totalFrames) {
  throw new Error('ROY_SHOTS must end at totalFrames (2100)');
}

/** Exact lightning strike trigger frames synced to narration words. */
export const STRIKE_FRAMES = {
  hook: 32,       // "struck by lightning"
  strike1: 402,   // "The first bolt hit him"
  strike2: 598,   // "The second bolt found him"
  strike3: 780,   // "By the third strike"
  strike4: 1340,  // "The fourth bolt set his hair on fire"
  strike5: 1500,  // "The fifth hit him in a parking lot"
  strike6: 1558,  // "The sixth while he was fishing"
  strike7: 1618,  // "The seventh while he was walking"
  distant8: 1995, // faint distant rumble near "the eighth bolt"
};

/** 1–2 word kinetic English captions synced to exact RMS phrase segments of uploaded 69.98s WAV. */
export const ROY_CAPTIONS: CaptionChunk[] = [
  // Seg 01: 0.00 -> 1.90 "A park ranger was struck by lightning"
  { text: 'A PARK', startSec: 0.0, endSec: 0.48 },
  { text: 'RANGER', startSec: 0.48, endSec: 0.85 },
  { text: 'WAS STRUCK', startSec: 0.85, endSec: 1.38 },
  { text: 'BY LIGHTNING', startSec: 1.38, endSec: 2.02 },
  // Seg 02: 2.14 -> 3.24 "seven times."
  { text: 'SEVEN TIMES', startSec: 2.14, endSec: 3.38, highlight: true },
  // Seg 03: 3.74 -> 6.34 "And somehow, he survived every single one."
  { text: 'AND SOMEHOW,', startSec: 3.74, endSec: 4.55 },
  { text: 'HE SURVIVED', startSec: 4.55, endSec: 5.28, highlight: true },
  { text: 'EVERY SINGLE', startSec: 5.28, endSec: 5.95, highlight: true },
  { text: 'ONE.', startSec: 5.95, endSec: 6.45, highlight: true },
  // Seg 04: 7.28 -> 8.06 "His name was Roy,"
  { text: 'HIS NAME', startSec: 7.28, endSec: 7.68 },
  { text: 'WAS ROY,', startSec: 7.68, endSec: 8.20, highlight: true },
  // Seg 05: 8.40 -> 11.86 "and he worked in the mountains where storms rolled in almost every afternoon."
  { text: 'WORKED IN', startSec: 8.40, endSec: 8.95 },
  { text: 'THE MOUNTAINS', startSec: 8.95, endSec: 9.65 },
  { text: 'WHERE STORMS', startSec: 9.65, endSec: 10.32 },
  { text: 'ROLLED IN', startSec: 10.32, endSec: 10.88 },
  { text: 'EVERY AFTERNOON.', startSec: 10.88, endSec: 12.05 },
  // Seg 06: 12.94 -> 15.66 "The first bolt hit him while he was standing in a fire lookout tower."
  { text: 'THE FIRST', startSec: 12.94, endSec: 13.45, highlight: true },
  { text: 'BOLT HIT HIM', startSec: 13.45, endSec: 14.05 },
  { text: 'IN A FIRE', startSec: 14.05, endSec: 14.80 },
  { text: 'LOOKOUT TOWER.', startSec: 14.80, endSec: 15.78, highlight: true },
  // Seg 07: 16.08 -> 18.18 "It burned his leg and tore off his toenail."
  { text: 'BURNED HIS LEG', startSec: 16.08, endSec: 16.95 },
  { text: 'TORE OFF', startSec: 16.95, endSec: 17.48 },
  { text: 'HIS TOENAIL.', startSec: 17.48, endSec: 18.35, highlight: true },
  // Seg 08-09: 19.04 -> 21.90 "The second bolt found him years later, driving down a mountain road."
  { text: 'SECOND BOLT', startSec: 19.04, endSec: 19.72, highlight: true },
  { text: 'YEARS LATER,', startSec: 19.72, endSec: 20.42 },
  { text: 'DRIVING DOWN', startSec: 20.42, endSec: 21.12 },
  { text: 'MOUNTAIN ROAD.', startSec: 21.12, endSec: 22.05 },
  // Seg 10: 22.48 -> 24.72 "It knocked him unconscious and burned his eyebrows off."
  { text: 'UNCONSCIOUS', startSec: 22.48, endSec: 23.38 },
  { text: 'AND BURNED', startSec: 23.38, endSec: 23.95 },
  { text: 'EYEBROWS OFF.', startSec: 23.95, endSec: 24.95, highlight: true },
  // Seg 11-13: 25.74 -> 29.12 "By the third strike, people stopped laughing and started keeping their distance."
  { text: 'THIRD STRIKE,', startSec: 25.74, endSec: 26.58, highlight: true },
  { text: 'STOPPED LAUGHING', startSec: 26.78, endSec: 27.68 },
  { text: 'KEEPING DISTANCE.', startSec: 27.84, endSec: 29.25 },
  // Seg 14-16: 29.84 -> 33.22 "'Stay away from Roy,' they whispered. 'The sky is hunting him.'"
  { text: 'STAY AWAY', startSec: 29.84, endSec: 30.42, highlight: true },
  { text: 'FROM ROY,', startSec: 30.42, endSec: 31.02, highlight: true },
  { text: 'THEY WHISPERED.', startSec: 31.26, endSec: 31.88 },
  { text: 'SKY IS HUNTING', startSec: 32.28, endSec: 33.42, highlight: true },
  // Seg 17-20: 34.28 -> 39.64 "You see, Roy was tall, worked outdoors, and spent his life near metal towers and open ridges."
  { text: 'YOU SEE,', startSec: 34.28, endSec: 34.72 },
  { text: 'ROY WAS TALL,', startSec: 34.76, endSec: 35.72 },
  { text: 'OUTDOORS,', startSec: 35.92, endSec: 36.88 },
  { text: 'METAL TOWERS', startSec: 37.24, endSec: 38.45, highlight: true },
  { text: 'OPEN RIDGES.', startSec: 38.45, endSec: 39.78 },
  // Seg 21-22: 40.34 -> 43.20 "He was, without knowing it, the tallest lightning rod on the mountain."
  { text: 'WITHOUT KNOWING', startSec: 40.34, endSec: 41.42 },
  { text: 'THE TALLEST', startSec: 41.52, endSec: 42.18 },
  { text: 'LIGHTNING ROD', startSec: 42.18, endSec: 42.85, highlight: true },
  { text: 'ON THE MOUNTAIN.', startSec: 42.85, endSec: 43.45 },
  // Seg 23-24: 44.36 -> 45.94 "The fourth bolt set his hair on fire."
  { text: 'FOURTH BOLT', startSec: 44.36, endSec: 45.02, highlight: true },
  { text: 'HAIR ON FIRE.', startSec: 45.10, endSec: 46.12, highlight: true },
  // Seg 25: 46.62 -> 48.70 "He carried a bucket of water everywhere after that."
  { text: 'BUCKET OF', startSec: 46.62, endSec: 47.42, highlight: true },
  { text: 'WATER', startSec: 47.42, endSec: 47.92, highlight: true },
  { text: 'EVERYWHERE.', startSec: 47.92, endSec: 48.88 },
  // Seg 26: 49.62 -> 50.90 "The fifth hit him in a parking lot."
  { text: 'FIFTH: PARKING LOT', startSec: 49.62, endSec: 51.05, highlight: true },
  // Seg 27: 51.42 -> 52.62 "The sixth while he was fishing."
  { text: 'SIXTH: FISHING.', startSec: 51.42, endSec: 52.78, highlight: true },
  // Seg 28-29: 53.24 -> 56.88 "The seventh while he was walking, and a bear tried to steal his fish right after."
  { text: 'SEVENTH: WALKING', startSec: 53.24, endSec: 54.62, highlight: true },
  { text: 'AND A BEAR', startSec: 55.02, endSec: 55.72 },
  { text: 'TRIED TO STEAL', startSec: 55.72, endSec: 56.42 },
  { text: 'HIS FISH.', startSec: 56.42, endSec: 57.08, highlight: true },
  // Seg 30-33: 57.86 -> 63.34 "Seven lightning strikes. Seven survivals. A world record nobody wants to break."
  { text: '7 STRIKES.', startSec: 57.86, endSec: 59.22, highlight: true },
  { text: '7 SURVIVALS.', startSec: 59.74, endSec: 60.88, highlight: true },
  { text: 'WORLD RECORD', startSec: 61.66, endSec: 62.45, highlight: true },
  { text: 'NOBODY WANTS.', startSec: 62.45, endSec: 63.52 },
  // Seg 34-37: 64.56 -> 69.64 "Roy did not fear the storms. He feared that one day, the eighth bolt would finally finish the job."
  { text: 'DID NOT FEAR', startSec: 64.56, endSec: 65.25 },
  { text: 'THE STORMS.', startSec: 65.25, endSec: 65.98 },
  { text: 'ONE DAY,', startSec: 66.50, endSec: 67.42 },
  { text: 'THE EIGHTH BOLT', startSec: 67.74, endSec: 68.42, highlight: true },
  { text: 'FINISH THE JOB.', startSec: 68.62, endSec: 69.68, highlight: true },
];

export const ROY_SFX_EVENTS: SfxEvent[] = [
  { frame: STRIKE_FRAMES.hook, kind: 'thunder_1', gainDb: -4, note: 'Opening strike' },
  { frame: 402, kind: 'thunder_2', gainDb: -5, note: 'Tower strike' },
  { frame: 406, kind: 'fire_crackle', gainDb: -16, durationFrames: 120 },
  { frame: 496, kind: 'toenail_ping', gainDb: -10, note: 'Toenail arc' },
  { frame: 598, kind: 'thunder_3', gainDb: -4, note: 'Truck strike' },
  { frame: 760, kind: 'coworker_laugh', gainDb: -15, durationFrames: 50 },
  { frame: 780, kind: 'thunder_4', gainDb: -8, note: 'Third strike window flash' },
  { frame: 1340, kind: 'thunder_5', gainDb: -5, note: 'Fourth strike hair fire' },
  { frame: 1344, kind: 'fire_crackle', gainDb: -16, durationFrames: 58 },
  { frame: 1412, kind: 'water_slosh', gainDb: -14, durationFrames: 68 },
  { frame: 1500, kind: 'thunder_6', gainDb: -5, note: 'Parking lot strike' },
  { frame: 1510, kind: 'water_pour', gainDb: -13, durationFrames: 28 },
  { frame: 1558, kind: 'thunder_7', gainDb: -5, note: 'Fishing strike' },
  { frame: 1564, kind: 'fishing_splash', gainDb: -14, durationFrames: 30 },
  { frame: 1618, kind: 'thunder_2', gainDb: -6, note: 'Trail seventh strike' },
  { frame: 1995, kind: 'thunder_distant', gainDb: -12, note: 'Eighth bolt tease' },
];
