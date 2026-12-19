// Exact frame-locked 19-shot timeline & kinetic Tagalog captions for MaritesAtAngTsinelas
// Authoritative audio: uploaded_media_1797663795000.wav (132.490s -> 3975 frames @ 30fps)

import { CaptionChunk } from '../engine/AnimatedCaption';

export type MaritesShotId =
  | 'shot01_hook'
  | 'shot02_question'
  | 'shot03_18years'
  | 'shot04_safe_answer'
  | 'shot05_trap'
  | 'shot06_water_break'
  | 'shot07_sweet_reset'
  | 'shot08_house'
  | 'shot09_bed'
  | 'shot10_bags'
  | 'shot11_slippers'
  | 'shot12_size_six_explode'
  | 'shot13_reverse'
  | 'shot14_motorcycle'
  | 'shot15_car'
  | 'shot16_who_is_he'
  | 'shot17_only_invented'
  | 'shot18_richard'
  | 'shot19_final_reveal';

export interface MaritesShotDef {
  id: MaritesShotId;
  startFrame: number;
  endFrame: number;
  label?: string;
}

export const MARITES_SHOTS: MaritesShotDef[] = [
  { id: 'shot01_hook', startFrame: 0, endFrame: 170 },
  { id: 'shot02_question', startFrame: 170, endFrame: 462, label: 'ISANG GABI...' },
  { id: 'shot03_18years', startFrame: 462, endFrame: 728, label: '18 TAONG KASAL' },
  { id: 'shot04_safe_answer', startFrame: 728, endFrame: 922 },
  { id: 'shot05_trap', startFrame: 922, endFrame: 1176 },
  { id: 'shot06_water_break', startFrame: 1176, endFrame: 1290, label: 'KALMA LANG...' },
  { id: 'shot07_sweet_reset', startFrame: 1290, endFrame: 1595 },
  { id: 'shot08_house', startFrame: 1595, endFrame: 1775, label: 'TANONG #1: BAHAY' },
  { id: 'shot09_bed', startFrame: 1775, endFrame: 1960, label: 'TANONG #2: KAMA' },
  { id: 'shot10_bags', startFrame: 1960, endFrame: 2124, label: 'TANONG #3: MGA BAG' },
  { id: 'shot11_slippers', startFrame: 2124, endFrame: 2430, label: 'TANONG #4: TSINELAS' },
  { id: 'shot12_size_six_explode', startFrame: 2430, endFrame: 2662 },
  { id: 'shot13_reverse', startFrame: 2662, endFrame: 2898, label: 'BUMALIKTAD!' },
  { id: 'shot14_motorcycle', startFrame: 2898, endFrame: 3045, label: 'YUNG MOTOR KO?' },
  { id: 'shot15_car', startFrame: 3045, endFrame: 3194 },
  { id: 'shot16_who_is_he', startFrame: 3194, endFrame: 3478 },
  { id: 'shot17_only_invented', startFrame: 3478, endFrame: 3702 },
  { id: 'shot18_richard', startFrame: 3702, endFrame: 3840 },
  { id: 'shot19_final_reveal', startFrame: 3840, endFrame: 3975 },
];

export const MARITES_TIMELINE = {
  fps: 30,
  totalFrames: 3975,
  width: 1080,
  height: 1920,
  shots: MARITES_SHOTS,
};

for (let i = 0; i < MARITES_SHOTS.length; i++) {
  if (i === 0 && MARITES_SHOTS[i].startFrame !== 0) throw new Error('Must start at 0');
  if (i > 0 && MARITES_SHOTS[i].startFrame !== MARITES_SHOTS[i - 1].endFrame) {
    throw new Error(`Gap at ${MARITES_SHOTS[i].id}`);
  }
}
if (MARITES_SHOTS[MARITES_SHOTS.length - 1].endFrame !== MARITES_TIMELINE.totalFrames) {
  throw new Error('Must end at totalFrames 3975');
}

/** Dramatic freeze & key gag trigger frames synced to exact spoken words. */
export const MARITES_CUES = {
  trapExplode: 1096,     // "PUTANG INA MO! BUHAY PA AKO..." (~36.5s)
  slipperAnswer: 2214,   // "Size six lang yun. Otso ka." (~73.8s)
  freeze1Start: 2248,    // dead silence + fan stops!
  freeze1End: 2436,      // "AH, SIZE SIX PALA, HA?!"
  carReveal: 3119,       // "Hindi! May kotse siya!" (~104s)
  maritesLaugh: 3256,    // "Humagalpak sa kakatawa si Marites"
  richardAnswer: 3784,   // "Akala ko si Richard." (~126.1s)
  freeze2Start: 3810,    // second dramatic dead silence!
  finalShout: 3849,      // "BAKIT?! ANONG SINABI NI RICHARD SA'YO?!"
};

/** Dynamic 1–2 word Tagalog captions strictly timed to the 82 RMS segments of uploaded WAV. */
export const MARITES_CAPTIONS: CaptionChunk[] = [
  // Shot 01 Hook (0.00 -> 4.90)
  { text: 'NALAMAN NI', startSec: 0.0, endSec: 0.72 },
  { text: 'MARITES', startSec: 0.72, endSec: 1.32, highlight: true },
  { text: 'MAY KABIT', startSec: 1.32, endSec: 2.38, highlight: true },
  { text: 'DAHIL LANG', startSec: 2.72, endSec: 3.55 },
  { text: 'SA TSINELAS', startSec: 3.55, endSec: 5.05, highlight: true },
  // Shot 02 (6.04 -> 14.32)
  { text: 'ISANG GABI,', startSec: 6.04, endSec: 6.80 },
  { text: 'MARITES AT NESTOR', startSec: 7.04, endSec: 9.45 },
  { text: 'NAGTANONG:', startSec: 9.86, endSec: 11.12 },
  { text: 'LOVE,', startSec: 11.76, endSec: 12.22 },
  { text: 'MAG-AASAWA', startSec: 12.44, endSec: 13.40, highlight: true },
  { text: 'KA ULIT?', startSec: 13.40, endSec: 14.48, highlight: true },
  // Shot 03 (15.64 -> 23.44)
  { text: 'DI SUMAGOT', startSec: 15.64, endSec: 16.82 },
  { text: 'LABINGWALONG', startSec: 17.66, endSec: 18.42, highlight: true },
  { text: 'TAON KASAL', startSec: 18.42, endSec: 19.22, highlight: true },
  { text: 'KAHIT ANONG', startSec: 20.56, endSec: 21.82 },
  { text: 'ISAGOT NIYA,', startSec: 22.12, endSec: 22.85 },
  { text: 'MAY AWAY.', startSec: 22.85, endSec: 23.62, highlight: true },
  // Shot 04 (24.54 -> 30.20)
  { text: 'TINATANONG KITA!', startSec: 24.54, endSec: 25.95 },
  { text: 'SYEMPRE HINDI NA!', startSec: 26.70, endSec: 28.02, highlight: true },
  { text: 'IKAW LANG', startSec: 28.16, endSec: 29.10 },
  { text: 'HABANG-BUHAY', startSec: 29.10, endSec: 30.35 },
  // Shot 05 (30.90 -> 38.62)
  { text: 'BAKIT?', startSec: 30.90, endSec: 31.32 },
  { text: 'GANUN KASAMA?', startSec: 31.46, endSec: 33.82 },
  { text: 'EH DI SIGE,', startSec: 34.64, endSec: 35.28 },
  { text: 'MAG-AASAWA ULIT!', startSec: 35.38, endSec: 36.44, highlight: true },
  { text: 'PUTANG INA MO!', startSec: 36.52, endSec: 37.38, highlight: true },
  { text: 'BUHAY PA AKO!', startSec: 37.38, endSec: 38.78, highlight: true },
  // Shot 06 Water (39.42 -> 41.56)
  { text: 'BUMANGON', startSec: 39.42, endSec: 40.38 },
  { text: 'UMINOM NG TUBIG', startSec: 40.64, endSec: 41.78 },
  // Shot 07 Sweet reset (42.32 -> 52.42)
  { text: 'NIYAKAP NI', startSec: 42.32, endSec: 43.20 },
  { text: 'MARITES', startSec: 43.20, endSec: 44.32 },
  { text: 'SORRY NA LOVE', startSec: 45.00, endSec: 46.88 },
  { text: 'DI MAGAGALIT', startSec: 47.36, endSec: 48.68, highlight: true },
  { text: 'SIGURADO KA?', startSec: 49.50, endSec: 50.32 },
  { text: 'KUNWARI LANG', startSec: 50.86, endSec: 52.56, highlight: true },
  // Shot 08 House (53.44 -> 58.66)
  { text: 'DITO RIN BA', startSec: 55.08, endSec: 56.22 },
  { text: 'BAHAY NATIN?', startSec: 56.74, endSec: 57.58, highlight: true },
  { text: 'OO NAMAN!', startSec: 57.58, endSec: 58.78 },
  // Shot 09 Bed (59.42 -> 64.84)
  { text: 'DITO RIN BA', startSec: 60.36, endSec: 61.35 },
  { text: 'KAMA NATIN?', startSec: 61.35, endSec: 62.25, highlight: true },
  { text: 'SIGURO LOVE', startSec: 62.98, endSec: 64.96 },
  // Shot 10 Bags (65.52 -> 70.28)
  { text: 'MGA BAG KO?', startSec: 65.52, endSec: 66.38, highlight: true },
  { text: 'IPAPAGAMIT?', startSec: 67.06, endSec: 68.98 },
  { text: 'KUNG GUSTO NIYA', startSec: 69.58, endSec: 70.48 },
  // Shot 11 Slippers & Freeze (71.08 -> 80.44)
  { text: 'MAMAHALIN KONG', startSec: 71.08, endSec: 72.12, highlight: true },
  { text: 'TSINELAS?', startSec: 72.12, endSec: 72.88, highlight: true },
  { text: 'AY, HINDI.', startSec: 73.26, endSec: 73.92 },
  { text: 'SIZE SIX', startSec: 73.92, endSec: 74.68, highlight: true },
  { text: 'OTSO KA!', startSec: 74.68, endSec: 75.32, highlight: true },
  { text: 'TUMAHIMIK', startSec: 75.74, endSec: 77.50 },
  { text: 'NAGULAT SIYA!', startSec: 78.10, endSec: 80.58 },
  // Shot 12 Size Six Explode (81.20 -> 88.20)
  { text: 'SIZE SIX PALA!', startSec: 81.20, endSec: 82.52, highlight: true },
  { text: 'KUNWARI LANG!', startSec: 82.92, endSec: 84.74 },
  { text: 'PATAY NA AKO!', startSec: 85.06, endSec: 86.72, highlight: true },
  { text: 'ANO PANG ALAM MO?', startSec: 86.72, endSec: 88.45, highlight: true },
  // Shot 13 Reverse (89.00 -> 96.04)
  { text: 'BINALIKTAD NIYA', startSec: 89.00, endSec: 92.16 },
  { text: 'MAG-AASAWA KA?', startSec: 92.62, endSec: 95.24 },
  { text: 'OO!', startSec: 95.64, endSec: 96.22, highlight: true },
  // Shot 14 Motorcycle (96.86 -> 100.68)
  { text: 'YUNG MOTOR KO?', startSec: 96.86, endSec: 98.66, highlight: true },
  { text: 'HINDI!', startSec: 99.42, endSec: 100.82, highlight: true },
  // Shot 15 Car (101.82 -> 106.14)
  { text: 'MAY MOTOR SIYA?', startSec: 101.82, endSec: 103.32 },
  { text: 'HINDI!', startSec: 103.50, endSec: 103.90 },
  { text: 'MAY KOTSE SIYA!', startSec: 103.96, endSec: 104.88, highlight: true },
  // Shot 16 Who is he / Laugh (106.66 -> 115.46)
  { text: 'SINO YAN?!', startSec: 106.66, endSec: 107.98, highlight: true },
  { text: 'HUMAGALPAK!', startSec: 108.54, endSec: 110.28 },
  { text: 'MASAKIT DI BA?', startSec: 111.14, endSec: 113.02 },
  { text: 'INIIMBENTO KO', startSec: 113.36, endSec: 114.62, highlight: true },
  { text: 'LANG YAN!', startSec: 114.62, endSec: 115.62, highlight: true },
  // Shot 17 Relief (116.22 -> 122.28)
  { text: 'SALAMAT LOVE!', startSec: 118.34, endSec: 120.12 },
  { text: 'KINABAHAN AKO', startSec: 120.16, endSec: 122.42 },
  // Shot 18 Richard (123.68 -> 127.28)
  { text: 'AKALA MO SINO?', startSec: 123.68, endSec: 125.12 },
  { text: 'SI RICHARD.', startSec: 126.12, endSec: 127.58, highlight: true },
  // Shot 19 Final reveal (128.30 -> 132.49)
  { text: 'BAKIT?!', startSec: 128.30, endSec: 129.18, highlight: true },
  { text: 'ANONG SINABI NI', startSec: 129.18, endSec: 131.22, highlight: true },
  { text: "RICHARD SA'YO?!", startSec: 131.22, endSec: 132.48, highlight: true },
];
