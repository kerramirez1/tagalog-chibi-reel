// Frame-locked timeline for SahodDumadaanLang ("Ang Sahod na Dumadaan Lang").
// Audio: public/audio/sahod_master.mp3 (75.56s -> 2267 frames @ 30fps).
// Beat times from narration-timing.json (faster-whisper word alignment);
// shot boundaries from shot-timing-proposal.md (zero-gap, verified below).

export const SAHOD_TIMELINE = {
  fps: 30,
  totalFrames: 2267,
  width: 1080,
  height: 1920,
};

/** Word/phrase beat times (seconds) the acting and camera key off. */
export const BEATS = {
  napansin: 0.0, sahodMo: 1.24, hindiNahahawakan: 2.56, dumadaan: 4.2, kamayMo: 5.32,
  arawSahod: 6.28, binuksan: 7.66, cellphone: 8.22, nakita: 9.16, pumasokPera: 9.7,
  tapos: 11.12, isaIsa: 12.02, pinakawalan: 12.72,
  renta: 13.88, kuryente: 14.76, tubig: 15.74, padala: 16.52, kayNanay: 17.13,
  tuition: 17.47, kapatidMo: 18.1,
  walaPangOras: 19.2, halosUbos: 20.8, nakatingin: 22.22, natitirangNumero: 23.7, screen: 24.6,
  minsan: 25.94, paraKanino: 27.78, nagtatrabaho: 29.06,
  bakitLahat: 30.3, mayNatatanggap: 31.58, malibanSaAkin: 32.68,
  hindiAyaw: 34.18, ayawTumulong: 35.1, mahalMoSila: 36.34, kayaGinagawa: 37.52,
  gabingPagod: 39.22, walangMabili: 41.66, paraSaSarili: 42.72,
  pakinggan: 44.18, hindiNawawala: 45.46, napupunta: 47.66, hindiMakakakain: 48.56,
  bahayIlaw: 51.38, dahilSayo1: 52.1, kapatidAral: 53.68, dahilSayo2: 55.54,
  nakalimutan: 56.96, kasamaKaRin: 59.52, dapatBuhayin: 60.5,
  kahitMaliit: 62.28, magtira: 62.9, paraSarili2: 63.76, hindiMakasarili: 65.26,
  dahilan: 67.16, makakapagpatuloy: 68.66, bukas: 69.9,
  hindiKaAtm: 70.8, taoKaRin: 72.14, kasamaAlagaan: 72.84, alagaan: 74.74, end: 75.56,
};

/** Zero-gap shot list: shots[i].endFrame === shots[i+1].startFrame. */
export const SHOTS = [
  { id: 'hook', startFrame: 0, endFrame: 77 }, // 0.00-2.57s,
  { id: 'dumadaan', startFrame: 77, endFrame: 173 }, // 2.57-5.77s,
  { id: 'paydayPhone', startFrame: 173, endFrame: 275 }, // 5.77-9.17s,
  { id: 'balanceUp', startFrame: 275, endFrame: 334 }, // 9.17-11.13s,
  { id: 'pinakawalan', startFrame: 334, endFrame: 416 }, // 11.13-13.87s,
  { id: 'expenses1', startFrame: 416, endFrame: 496 }, // 13.87-16.53s,
  { id: 'expenses2', startFrame: 496, endFrame: 576 }, // 16.53-19.20s,
  { id: 'drained', startFrame: 576, endFrame: 667 }, // 19.20-22.23s,
  { id: 'staring', startFrame: 667, endFrame: 761 }, // 22.23-25.37s,
  { id: 'minsan', startFrame: 761, endFrame: 833 }, // 25.37-27.77s,
  { id: 'paraKanino', startFrame: 833, endFrame: 909 }, // 27.77-30.30s,
  { id: 'lahat', startFrame: 909, endFrame: 1009 }, // 30.30-33.63s,
  { id: 'hindiAyaw', startFrame: 1009, endFrame: 1090 }, // 33.63-36.33s,
  { id: 'mahal', startFrame: 1090, endFrame: 1177 }, // 36.33-39.23s,
  { id: 'gabingPagod', startFrame: 1177, endFrame: 1250 }, // 39.23-41.67s,
  { id: 'walangMabili', startFrame: 1250, endFrame: 1325 }, // 41.67-44.17s,
  { id: 'pakinggan', startFrame: 1325, endFrame: 1430 }, // 44.17-47.67s,
  { id: 'familyTable', startFrame: 1430, endFrame: 1530 }, // 47.67-51.00s,
  { id: 'bahayIlaw', startFrame: 1530, endFrame: 1610 }, // 51.00-53.67s,
  { id: 'kapatidAral', startFrame: 1610, endFrame: 1709 }, // 53.67-56.97s,
  { id: 'nakalimutan', startFrame: 1709, endFrame: 1786 }, // 56.97-59.53s,
  { id: 'kasamaKa', startFrame: 1786, endFrame: 1868 }, // 59.53-62.27s,
  { id: 'magtira', startFrame: 1868, endFrame: 1958 }, // 62.27-65.27s,
  { id: 'hindiMakasarili', startFrame: 1958, endFrame: 2015 }, // 65.27-67.17s,
  { id: 'makakapagpatuloy', startFrame: 2015, endFrame: 2114 }, // 67.17-70.47s,
  { id: 'hindiKaAtm', startFrame: 2114, endFrame: 2164 }, // 70.47-72.13s,
  { id: 'taoKaRin', startFrame: 2164, endFrame: 2267 }, // 72.13-75.57s
];

for (let i = 0; i < SHOTS.length - 1; i++) {
  if (SHOTS[i].endFrame !== SHOTS[i + 1].startFrame) throw new Error(`sahod shot gap at ${SHOTS[i].id}`);
}
if (SHOTS[SHOTS.length - 1].endFrame !== SAHOD_TIMELINE.totalFrames) throw new Error('sahod totalFrames mismatch');

export interface CaptionChunk { text: string; startSec: number; endSec: number; highlight?: boolean }
/** Verbatim words from Captions.srt, rechunked into complete phrases (critic pass 1 #9),
 *  timed to word beats and shot boundaries; highlight = yellow key phrase. */
export const CAPTIONS: CaptionChunk[] = [
  { text: "Napansin mo ba?", startSec: 0.00, endSec: 0.89 },
  { text: "Ang sahod mo,", startSec: 1.24, endSec: 2.35, highlight: true },
  { text: "hindi mo na nahahawakan.", startSec: 2.56, endSec: 4.20, highlight: true },
  { text: "Dumadaan lang ito sa kamay mo.", startSec: 4.20, endSec: 5.97, highlight: true },
  { text: "Araw ng sahod, binuksan mo ang cellphone mo.", startSec: 6.28, endSec: 9.05, highlight: true },
  { text: "Nakita mo ang pumasok na pera.", startSec: 9.16, endSec: 11.12 },
  { text: "Tapos, isa-isa mo itong pinakawalan.", startSec: 11.12, endSec: 13.63, highlight: true },
  { text: "Renta, kuryente, tubig,", startSec: 13.88, endSec: 16.52, highlight: true },
  { text: "padala kay nanay,", startSec: 16.52, endSec: 17.47, highlight: true },
  { text: "tuition ng kapatid mo.", startSec: 17.47, endSec: 18.91, highlight: true },
  { text: "Wala pang isang oras, halos ubos na.", startSec: 19.20, endSec: 22.03, highlight: true },
  { text: "At ikaw, nakatingin lang sa natitirang numero sa screen.", startSec: 22.22, endSec: 25.13 },
  { text: "Minsan, naiisip mo,", startSec: 25.94, endSec: 27.45 },
  { text: "para kanino ba talaga ako nagtatrabaho?", startSec: 27.78, endSec: 30.01 },
  { text: "Bakit parang lahat ay may natatanggap maliban sa akin?", startSec: 30.30, endSec: 33.81, highlight: true },
  { text: "Hindi mo naman sinasabing ayaw mong tumulong.", startSec: 34.18, endSec: 36.31, highlight: true },
  { text: "Mahal mo sila, kaya nga ginagawa mo ito.", startSec: 36.34, endSec: 39.22, highlight: true },
  { text: "Pero may mga gabing pagod ka na at wala kang mabili kahit para sa sarili mo.", startSec: 39.22, endSec: 43.83, highlight: true },
  { text: "Pakinggan mo ito.", startSec: 44.18, endSec: 45.19, highlight: true },
  { text: "Hindi nawawala ang sahod mo.", startSec: 45.46, endSec: 47.41, highlight: true },
  { text: "Napupunta ito sa mga taong hindi makakakain kung wala ka.", startSec: 47.66, endSec: 51.23, highlight: true },
  { text: "Sa bahay na may ilaw dahil sayo.", startSec: 51.38, endSec: 53.59, highlight: true },
  { text: "Sa kapatid mong nakakapag-aral dahil sayo.", startSec: 53.68, endSec: 56.96, highlight: true },
  { text: "Pero may nakalimutan ka.", startSec: 56.96, endSec: 59.21, highlight: true },
  { text: "Kasama ka rin sa mga dapat mong buhayin.", startSec: 59.52, endSec: 62.07, highlight: true },
  { text: "Kahit maliit, magtira ka para sa sarili mo.", startSec: 62.28, endSec: 65.07, highlight: true },
  { text: "Hindi yun pagiging makasarili.", startSec: 65.26, endSec: 66.89, highlight: true },
  { text: "Iyon ang dahilan kung bakit ka pa rin makakapagpatuloy bukas.", startSec: 67.16, endSec: 70.57, highlight: true },
  { text: "Hindi ka ATM.", startSec: 70.80, endSec: 71.77, highlight: true },
  { text: "Tao ka rin.", startSec: 72.14, endSec: 72.84, highlight: true },
  { text: "At kasama ka sa mga dapat mong alagaan.", startSec: 72.84, endSec: 75.57, highlight: true }
];
