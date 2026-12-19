// Frame-locked timeline & captions for MarcoRestobar (Ang Tatay ni Marco)
// Authoritative audio: Generated_Audio_December_19__2026_-_2_48PM.wav (145.97s -> 4379 frames @ 30fps)
// Phrase timings from faster-whisper word timestamps, captions corrected to the true script.

import { CaptionChunk } from '../engine/AnimatedCaption';

export const MARCO_RESTOBAR_TIMELINE = {
  fps: 30,
  totalFrames: 4379,
  width: 1080,
  height: 1920,
};

/** Key story beats in seconds, synced to spoken words. */
export const BEATS = {
  hookLine: 0.0,          // "Marco! Ilang beses ko nang nakatalik ang nanay mo!"
  silence: 5.08,          // whole bar goes silent
  singerMicDown: 8.68,    // My Way singer lowers mic
  birthday: 11.64,        // birthday ni Marco
  invite: 13.52,          // coworkers invited
  drunkEnters: 21.5,      // drunk old man enters (flashback staging)
  toTable: 24.62,         // dumiretso sa mesa
  firstKiss: 26.26,       // "unang lalaking nakahalik"
  marcoCalm: 33.16,       // hindi sumagot
  sisig: 34.94,           // kumain ng sisig
  looks: 37.48,           // nagkatinginan
  chair: 39.94,           // kumuha ng upuan, tumabi
  nightly: 45.0,          // tuwing gabi pumupunta
  window: 49.6,           // sa bintana dumadaan
  spoonDown: 53.12,       // ibinaba ang kutsara
  pa: 56.26,              // "Pa—"
  bertStops: 57.92,       // inawat ni Bert
  kalma: 62.68,           // "Pare, kalma"
  sigh: 68.28,            // bumuntong-hininga
  notStop: 71.68,         // hindi tumigil
  micGrab: 74.24,         // kinuha ang mikropono
  announce: 76.9,         // "Para sa kaalaman ng lahat!"
  sleepsBeside: 79.5,     // magkatabi pa ring matulog
  bertSnap: 85.14,        // nawalan ng pasensya
  collar: 87.52,          // hinawakan sa kuwelyo
  swear: 89.76,           // "P*tang ina mo, kanina ka pa!"
  respeto: 92.0,          // respeto sa pamilya
  standUp: 95.32,         // tumayo ang katrabaho
  door: 97.44,            // nagsara ng pinto
  guard: 99.4,            // tinawag ang security guard
  fbLive: 101.96,         // nag-Facebook Live
  marcoStands: 104.64,    // biglang tumayo si Marco
  bitawan: 106.34,        // "Bert, bitawan mo yan"
  bertRefuses: 108.7,     // "Hindi pare..."
  reveal: 113.94,         // "Bert, tatay ko yan."
  gripLoose: 117.2,       // lumuwag ang hawak
  sorry: 119.46,          // "Tito, pasensya na po"
  whyNotTell: 122.06,     // bakit hindi agad sinabi
  threeTimes: 124.58,     // tatlong beses tinatawag na Papa
  hiya: 128.6,            // sobrang hiya
  bucket: 130.38,         // umorder ng bucket ng beer
  peace: 134.3,           // peace offering
  whisper: 137.68,        // ngumiti at bumulong
  bukas: 141.02,          // "Anak, bukas dito ulit tayo"
  college: 143.94,        // tropa noong college
  end: 145.97,
};

export const MARCO_RESTOBAR_CAPTIONS: CaptionChunk[] = [
  { text: 'MARCO! ILANG', startSec: 0.0, endSec: 1.86, highlight: true },
  { text: 'BESES KO NANG', startSec: 1.86, endSec: 2.94 },
  { text: 'NAKATALIK ANG', startSec: 2.94, endSec: 3.64, highlight: true },
  { text: 'NANAY MO!', startSec: 3.64, endSec: 4.02 },
  { text: 'BIGLANG TUMAHIMIK', startSec: 5.08, endSec: 5.9, highlight: true },
  { text: 'ANG BUONG', startSec: 5.9, endSec: 6.56 },
  { text: 'INUMAN.', startSec: 6.56, endSec: 6.98 },
  { text: 'PATI YUNG', startSec: 7.46, endSec: 8.15 },
  { text: 'KUMAKANTA NG', startSec: 8.15, endSec: 8.68 },
  { text: 'MY WAY, IBINABA', startSec: 8.68, endSec: 9.77, highlight: true },
  { text: 'YUNG MIKROPONO.', startSec: 9.77, endSec: 10.86, highlight: true },
  { text: 'BIRTHDAY KASI', startSec: 11.64, endSec: 12.38, highlight: true },
  { text: 'NI MARCO NOON.', startSec: 12.38, endSec: 13.1, highlight: true },
  { text: 'KAYA NIYAYA', startSec: 13.52, endSec: 14.23 },
  { text: 'NIYA ANG MGA', startSec: 14.23, endSec: 14.94 },
  { text: 'BAGO NIYANG', startSec: 14.94, endSec: 15.71 },
  { text: 'KATRABAHO NA', startSec: 15.71, endSec: 16.37 },
  { text: 'MAG-INUMAN SA', startSec: 16.37, endSec: 16.89 },
  { text: 'ISANG RESTOBAR.', startSec: 16.89, endSec: 17.42 },
  { text: 'MASAYA SILANG', startSec: 18.36, endSec: 19.14 },
  { text: 'NAGKUKUWENTUHAN NANG', startSec: 19.14, endSec: 19.78 },
  { text: 'BIGLANG MAY', startSec: 19.78, endSec: 20.59 },
  { text: 'PUMASOK NA', startSec: 20.59, endSec: 21.36 },
  { text: 'MATANDANG LALAKING', startSec: 21.36, endSec: 22.51 },
  { text: 'LASING NA', startSec: 22.51, endSec: 23.5, highlight: true },
  { text: 'LASING.', startSec: 23.5, endSec: 23.86, highlight: true },
  { text: 'DUMIRETSO ITO', startSec: 24.62, endSec: 25.38 },
  { text: 'SA MESA NILA', startSec: 25.38, endSec: 25.94 },
  { text: 'MARCO.', startSec: 25.94, endSec: 26.26, highlight: true },
  { text: 'HOY MARCO!', startSec: 26.26, endSec: 27.71, highlight: true },
  { text: 'ALAM MO BANG', startSec: 27.71, endSec: 28.95 },
  { text: 'AKO ANG UNANG', startSec: 28.95, endSec: 30.12, highlight: true },
  { text: 'LALAKING NAKAHALIK', startSec: 30.12, endSec: 31.25, highlight: true },
  { text: 'SA NANAY MO?', startSec: 31.25, endSec: 31.82 },
  { text: 'HINDI SUMAGOT', startSec: 33.16, endSec: 33.72 },
  { text: 'SI MARCO.', startSec: 33.72, endSec: 34.08, highlight: true },
  { text: 'TAHIMIK LANG', startSec: 34.94, endSec: 35.52 },
  { text: 'SIYANG KUMAIN', startSec: 35.52, endSec: 36.08 },
  { text: 'NG SISIG.', startSec: 36.08, endSec: 36.68, highlight: true },
  { text: 'NAGKATINGINAN ANG', startSec: 37.48, endSec: 38.16 },
  { text: 'MGA KATRABAHO', startSec: 38.16, endSec: 38.92 },
  { text: 'NIYA.', startSec: 38.92, endSec: 39.2 },
  { text: 'MAYA-MAYA, KUMUHA', startSec: 39.94, endSec: 40.22 },
  { text: 'NG UPUAN YUNG', startSec: 40.18, endSec: 41.5 },
  { text: 'MATANDA AT', startSec: 41.5, endSec: 41.98 },
  { text: 'TUMABI PA', startSec: 41.98, endSec: 43.02 },
  { text: 'KAY MARCO.', startSec: 43.02, endSec: 43.92, highlight: true },
  { text: 'ALAM MO BANG', startSec: 45.0, endSec: 45.67 },
  { text: 'DATI, TUWING', startSec: 45.67, endSec: 46.73 },
  { text: 'GABI AKONG', startSec: 46.73, endSec: 47.42 },
  { text: 'PUMUPUNTA SA', startSec: 47.42, endSec: 48.22 },
  { text: 'BAHAY NG NANAY', startSec: 48.22, endSec: 48.82 },
  { text: 'MO?', startSec: 48.82, endSec: 49.1 },
  { text: 'MINSAN NGA,', startSec: 49.6, endSec: 50.16 },
  { text: 'SA BINTANA', startSec: 50.16, endSec: 51.2, highlight: true },
  { text: 'PA AKO DUMADAAN.', startSec: 51.2, endSec: 52.16 },
  { text: 'DAHAN-DAHANG IBINABA', startSec: 53.12, endSec: 53.82 },
  { text: 'NI MARCO ANG', startSec: 53.82, endSec: 54.76, highlight: true },
  { text: 'KANYANG KUTSARA.', startSec: 54.76, endSec: 55.34 },
  { text: 'PA—', startSec: 56.26, endSec: 56.8, highlight: true },
  { text: 'PERO BAGO', startSec: 57.92, endSec: 58.76 },
  { text: 'PA SIYA MATAPOS', startSec: 58.76, endSec: 59.36 },
  { text: 'MAGSALITA, BIGLA', startSec: 59.36, endSec: 60.51 },
  { text: 'SIYANG INAWAT', startSec: 60.51, endSec: 61.07 },
  { text: 'NG KAIBIGAN', startSec: 61.07, endSec: 61.56 },
  { text: 'NIYANG SI', startSec: 61.56, endSec: 61.88 },
  { text: 'BERT.', startSec: 61.88, endSec: 62.16, highlight: true },
  { text: 'PARE, KALMA.', startSec: 62.68, endSec: 63.94 },
  { text: 'BIRTHDAY MO', startSec: 63.94, endSec: 64.7, highlight: true },
  { text: 'NGAYON. HUWAG', startSec: 64.7, endSec: 65.4 },
  { text: 'MONG PATULAN.', startSec: 65.4, endSec: 66.75 },
  { text: 'LASING LANG', startSec: 66.75, endSec: 67.08, highlight: true },
  { text: 'YAN.', startSec: 67.08, endSec: 67.36 },
  { text: 'BUMUNTONG-HININGA SI', startSec: 68.28, endSec: 69.19 },
  { text: 'MARCO AT NAGPATULOY', startSec: 69.19, endSec: 70.1, highlight: true },
  { text: 'SA PAGKAIN.', startSec: 70.1, endSec: 70.7 },
  { text: 'PERO HINDI', startSec: 71.68, endSec: 72.12 },
  { text: 'PA RIN TUMIGIL', startSec: 72.12, endSec: 72.98 },
  { text: 'YUNG MATANDA.', startSec: 72.98, endSec: 73.46 },
  { text: 'KINUHA PA', startSec: 74.24, endSec: 74.66 },
  { text: 'NITO YUNG', startSec: 74.66, endSec: 74.94 },
  { text: 'MIKROPONO SA', startSec: 74.9, endSec: 75.5, highlight: true },
  { text: 'KATABING MESA.', startSec: 75.5, endSec: 76.06 },
  { text: 'PARA SA KAALAMAN', startSec: 76.9, endSec: 78.28 },
  { text: 'NG LAHAT!', startSec: 78.28, endSec: 79.02, highlight: true },
  { text: 'HANGGANG NGAYON,', startSec: 79.5, endSec: 80.89 },
  { text: 'MAGKATABI PA', startSec: 80.89, endSec: 81.56, highlight: true },
  { text: 'RIN KAMING', startSec: 81.56, endSec: 82.22 },
  { text: 'MATULOG NG', startSec: 82.22, endSec: 83.07 },
  { text: 'NANAY NI MARCO!', startSec: 83.07, endSec: 83.94, highlight: true },
  { text: 'DITO NA NAWALAN', startSec: 85.14, endSec: 86.11 },
  { text: 'NG PASENSYA', startSec: 86.11, endSec: 86.56 },
  { text: 'SI BERT.', startSec: 86.56, endSec: 86.84, highlight: true },
  { text: 'HINAWAKAN NIYA', startSec: 87.52, endSec: 88.06 },
  { text: 'SA KUWELYO', startSec: 88.06, endSec: 88.44, highlight: true },
  { text: 'YUNG MATANDA.', startSec: 88.44, endSec: 88.88 },
  { text: 'P*TANG INA', startSec: 89.76, endSec: 90.42, highlight: true },
  { text: 'MO, KANINA', startSec: 90.42, endSec: 90.91 },
  { text: 'KA PA!', startSec: 90.91, endSec: 91.32 },
  { text: 'WALA KA BANG', startSec: 92.0, endSec: 92.58 },
  { text: 'RESPETO SA', startSec: 92.58, endSec: 93.14, highlight: true },
  { text: 'PAMILYA NG', startSec: 93.14, endSec: 93.7 },
  { text: 'KAIBIGAN KO?', startSec: 93.7, endSec: 94.3 },
  { text: 'TUMAYO NA', startSec: 95.32, endSec: 95.8 },
  { text: 'RIN YUNG IBA', startSec: 95.8, endSec: 96.2 },
  { text: 'NILANG KATRABAHO.', startSec: 96.2, endSec: 96.86 },
  { text: 'YUNG ISA,', startSec: 97.44, endSec: 98.2 },
  { text: 'NAGSARA NG', startSec: 98.2, endSec: 98.6 },
  { text: 'PINTO.', startSec: 98.6, endSec: 98.92, highlight: true },
  { text: 'YUNG ISA,', startSec: 99.4, endSec: 100.28 },
  { text: 'TINAWAG YUNG', startSec: 100.28, endSec: 100.78 },
  { text: 'SECURITY GUARD.', startSec: 100.78, endSec: 101.38, highlight: true },
  { text: 'YUNG ISA NAMAN,', startSec: 101.96, endSec: 103.16 },
  { text: 'NAG-FACEBOOK LIVE', startSec: 103.16, endSec: 103.72, highlight: true },
  { text: 'NA.', startSec: 103.72, endSec: 104.0 },
  { text: 'BIGLANG TUMAYO', startSec: 104.64, endSec: 105.42 },
  { text: 'SI MARCO.', startSec: 105.42, endSec: 105.82, highlight: true },
  { text: 'BERT, BITAWAN', startSec: 106.34, endSec: 107.64, highlight: true },
  { text: 'MO YAN.', startSec: 107.64, endSec: 107.92 },
  { text: 'HINDI PARE,', startSec: 108.7, endSec: 109.96 },
  { text: 'KAHIT MAGKAIBIGAN', startSec: 109.96, endSec: 110.64 },
  { text: 'PA TAYO,', startSec: 110.64, endSec: 111.1 },
  { text: 'HINDI KO KAYANG', startSec: 111.38, endSec: 112.05 },
  { text: 'PANOORIN NA', startSec: 112.05, endSec: 112.84 },
  { text: 'BINABASTOS YUNG', startSec: 112.84, endSec: 113.45 },
  { text: 'NANAY MO.', startSec: 113.45, endSec: 113.73 },
  { text: 'BERT, TATAY', startSec: 113.94, endSec: 115.78, highlight: true },
  { text: 'KO YAN.', startSec: 115.78, endSec: 116.14 },
  { text: 'BIGLANG LUMUWAG', startSec: 117.2, endSec: 117.86 },
  { text: 'YUNG PAGKAKAHAWAK', startSec: 117.86, endSec: 118.6 },
  { text: 'NI BERT.', startSec: 118.6, endSec: 118.88, highlight: true },
  { text: 'TITO, PASENSYA', startSec: 119.46, endSec: 121.01, highlight: true },
  { text: 'NA PO.', startSec: 121.01, endSec: 121.29 },
  { text: 'MARCO, BAKIT', startSec: 122.06, endSec: 122.78, highlight: true },
  { text: 'HINDI MO AGAD', startSec: 122.78, endSec: 123.3 },
  { text: 'SINABI?', startSec: 123.3, endSec: 123.58 },
  { text: 'TATLONG BESES', startSec: 124.58, endSec: 125.21 },
  { text: 'KO NA SIYANG', startSec: 125.21, endSec: 125.87 },
  { text: 'TINATAWAG NA', startSec: 125.87, endSec: 126.51 },
  { text: 'PAPA, P*TANG', startSec: 126.51, endSec: 126.79, highlight: true },
  { text: 'INA, INAAWAT', startSec: 126.69, endSec: 126.99 },
  { text: 'MO AKO EH!', startSec: 126.99, endSec: 127.58 },
  { text: 'DAHIL SA SOBRANG', startSec: 128.6, endSec: 129.52 },
  { text: 'HIYA,', startSec: 129.52, endSec: 129.8, highlight: true },
  { text: 'AGAD NA UMORDER', startSec: 130.38, endSec: 130.98 },
  { text: 'SI BERT NG', startSec: 130.98, endSec: 131.54, highlight: true },
  { text: 'ISANG BUCKET', startSec: 131.54, endSec: 132.1, highlight: true },
  { text: 'NG BEER PARA', startSec: 132.1, endSec: 133.18 },
  { text: 'SA MATANDA.', startSec: 133.18, endSec: 133.62 },
  { text: 'TITO, PEACE', startSec: 134.3, endSec: 135.48, highlight: true },
  { text: 'OFFERING KO', startSec: 135.48, endSec: 135.98 },
  { text: 'NA LANG PO', startSec: 135.98, endSec: 136.38 },
  { text: 'ITO SA INYO.', startSec: 136.38, endSec: 136.92 },
  { text: 'BIGLANG NGUMITI', startSec: 137.68, endSec: 138.58 },
  { text: 'YUNG MATANDA', startSec: 138.58, endSec: 139.2 },
  { text: 'AT BUMULONG', startSec: 139.2, endSec: 140.02, highlight: true },
  { text: 'KAY MARCO.', startSec: 140.02, endSec: 140.44, highlight: true },
  { text: 'ANAK, BUKAS', startSec: 141.02, endSec: 142.48, highlight: true },
  { text: 'DITO ULIT', startSec: 142.48, endSec: 142.96 },
  { text: 'TAYO.', startSec: 142.96, endSec: 143.26 },
  { text: 'ISAMA MO NAMAN', startSec: 143.94, endSec: 144.64 },
  { text: 'YUNG MGA TROPA', startSec: 144.64, endSec: 145.18 },
  { text: 'MO NOONG COLLEGE.', startSec: 145.18, endSec: 145.62, highlight: true },
];
