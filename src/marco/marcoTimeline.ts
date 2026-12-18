export type MarcoWorldId =
  | 'split_hook'
  | 'palengke'
  | 'bahay_living'
  | 'entablado'
  | 'dining_reveal'
  | 'aparador_dawn'
  | 'moral_outro';

export type MarcoMood =
  | 'hook_dramatic'
  | 'hook_cold'
  | 'palengke_dawn'
  | 'palengke_warm'
  | 'palengke_dim'
  | 'sepia_memory'
  | 'home_afternoon'
  | 'home_warm'
  | 'home_tense'
  | 'home_melancholy'
  | 'home_cold'
  | 'home_shadow'
  | 'stage_gold'
  | 'stage_flash'
  | 'dining_warm'
  | 'dining_intimate'
  | 'reveal_glow'
  | 'shock_freeze'
  | 'night_study'
  | 'guilt_close'
  | 'tear_heavy'
  | 'aparador_gold'
  | 'dawn_hope'
  | 'golden_embrace';

export type MarcoSpeaker = 'narrator' | 'nena' | 'marco';

export interface MarcoWordTimecode {
  word: string;
  startTimeInSeconds: number;
  endTimeInSeconds: number;
  startFrame: number;
  endFrame: number;
  speaker: MarcoSpeaker;
  sceneId: string;
}

export interface MarcoShot {
  id: string;
  speaker: MarcoSpeaker;
  world: MarcoWorldId;
  mood: MarcoMood;
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
}

export interface MarcoTimelineData {
  fps: number;
  durationSeconds: number;
  totalFrames: number;
  audioFile: string;
  watermark: string;
  shots: MarcoShot[];
  wordTimecodes: MarcoWordTimecode[];
}

export const MARCO_TIMELINE: MarcoTimelineData = {
  fps: 30,
  durationSeconds: 152.0,
  totalFrames: 4560,
  audioFile: 'audio/marco_mix.mp3',
  watermark: '@synthstoriesPH',
  shots: [
  {
    "id": "sh01_hook_grad",
    "speaker": "narrator",
    "world": "split_hook",
    "mood": "hook_dramatic",
    "text": "Sa araw ng kanyang graduation,",
    "startSec": 0.0,
    "endSec": 2.0,
    "startFrame": 0,
    "endFrame": 60
  },
  {
    "id": "sh02_hook_two_moms",
    "speaker": "narrator",
    "world": "split_hook",
    "mood": "hook_dramatic",
    "text": "dalawang babae ang naghanda para maging nanay ni Marco.",
    "startSec": 2.0,
    "endSec": 5.58,
    "startFrame": 60,
    "endFrame": 167
  },
  {
    "id": "sh03_hook_turn",
    "speaker": "narrator",
    "world": "split_hook",
    "mood": "hook_cold",
    "text": "Pero isa lang sa kanila ang gusto niyang makasama.",
    "startSec": 5.58,
    "endSec": 8.72,
    "startFrame": 167,
    "endFrame": 262
  },
  {
    "id": "sh04_palengke_work",
    "speaker": "narrator",
    "world": "palengke",
    "mood": "palengke_dawn",
    "text": "Labing-anim na taon nang nagtitinda ng isda sa palengke si Aling Nena",
    "startSec": 8.72,
    "endSec": 12.78,
    "startFrame": 262,
    "endFrame": 383
  },
  {
    "id": "sh05_palengke_coins",
    "speaker": "narrator",
    "world": "palengke",
    "mood": "palengke_warm",
    "text": "para mapag-aral ang kanyang nag-iisang anak.",
    "startSec": 12.78,
    "endSec": 15.62,
    "startFrame": 383,
    "endFrame": 469
  },
  {
    "id": "sh06_no_read",
    "speaker": "narrator",
    "world": "palengke",
    "mood": "palengke_dim",
    "text": "Hindi siya marunong magbasa at magsulat",
    "startSec": 15.62,
    "endSec": 17.68,
    "startFrame": 469,
    "endFrame": 530
  },
  {
    "id": "sh07_child_flashback",
    "speaker": "narrator",
    "world": "palengke",
    "mood": "sepia_memory",
    "text": "dahil bata pa lamang siya ay nagtatrabaho na.",
    "startSec": 17.68,
    "endSec": 20.88,
    "startFrame": 530,
    "endFrame": 626
  },
  {
    "id": "sh08_invite_arrives",
    "speaker": "narrator",
    "world": "bahay_living",
    "mood": "home_afternoon",
    "text": "Kaya nang dumating ang imbitasyon para sa graduation ni Marco,",
    "startSec": 20.88,
    "endSec": 24.52,
    "startFrame": 626,
    "endFrame": 736
  },
  {
    "id": "sh09_invite_excited",
    "speaker": "narrator",
    "world": "bahay_living",
    "mood": "home_warm",
    "text": "excited niyang ipinabasa ito sa anak.",
    "startSec": 24.52,
    "endSec": 27.0,
    "startFrame": 736,
    "endFrame": 810
  },
  {
    "id": "sh10_nena_asks",
    "speaker": "nena",
    "world": "bahay_living",
    "mood": "home_warm",
    "text": "\"Anak, anong oras daw tayo pupunta?\"",
    "startSec": 27.0,
    "endSec": 29.36,
    "startFrame": 810,
    "endFrame": 881
  },
  {
    "id": "sh11_marco_silence",
    "speaker": "narrator",
    "world": "bahay_living",
    "mood": "home_tense",
    "text": "Saglit na natahimik si Marco.",
    "startSec": 29.36,
    "endSec": 31.3,
    "startFrame": 881,
    "endFrame": 939
  },
  {
    "id": "sh12_marco_lie",
    "speaker": "marco",
    "world": "bahay_living",
    "mood": "home_tense",
    "text": "\"Ma, sabi rito, bawal daw ang mga magulang. Kulang daw kasi ang upuan.\"",
    "startSec": 31.3,
    "endSec": 36.26,
    "startFrame": 939,
    "endFrame": 1088
  },
  {
    "id": "sh13_nena_plead",
    "speaker": "nena",
    "world": "bahay_living",
    "mood": "home_melancholy",
    "text": "\"Ganun ba? Kahit sa labas lang ako, anak. Gusto ko lang marinig pag tinawag yung pangalan mo.\"",
    "startSec": 36.26,
    "endSec": 41.3,
    "startFrame": 1088,
    "endFrame": 1239
  },
  {
    "id": "sh14_marco_snaps",
    "speaker": "marco",
    "world": "bahay_living",
    "mood": "home_cold",
    "text": "\"Ma naman! Ang kulit mo!\"",
    "startSec": 41.3,
    "endSec": 43.42,
    "startFrame": 1239,
    "endFrame": 1303
  },
  {
    "id": "sh15_ashamed",
    "speaker": "narrator",
    "world": "bahay_living",
    "mood": "home_cold",
    "text": "Pero ang totoo, nahihiya si Marco sa kanyang ina.",
    "startSec": 43.42,
    "endSec": 46.62,
    "startFrame": 1303,
    "endFrame": 1399
  },
  {
    "id": "sh16_secret_tiyahin",
    "speaker": "narrator",
    "world": "bahay_living",
    "mood": "home_shadow",
    "text": "Kaya palihim niyang inimbitahan ang kanyang mayamang tiyahin at sinabing magpanggap muna itong nanay niya.",
    "startSec": 46.62,
    "endSec": 52.94,
    "startFrame": 1399,
    "endFrame": 1588
  },
  {
    "id": "sh17_grad_stage",
    "speaker": "narrator",
    "world": "entablado",
    "mood": "stage_gold",
    "text": "Dumating ang graduation.",
    "startSec": 52.94,
    "endSec": 54.7,
    "startFrame": 1588,
    "endFrame": 1641
  },
  {
    "id": "sh18_climb_tiyahin",
    "speaker": "narrator",
    "world": "entablado",
    "mood": "stage_gold",
    "text": "Masayang umakyat si Marco sa entablado kasama ang kanyang tiyahin.",
    "startSec": 54.7,
    "endSec": 58.7,
    "startFrame": 1641,
    "endFrame": 1761
  },
  {
    "id": "sh19_hug_photos",
    "speaker": "narrator",
    "world": "entablado",
    "mood": "stage_flash",
    "text": "Nagyakapan sila, nagkuhanan ng litrato, at ipinakilala niya ito sa lahat ng kanyang mga kaklase.",
    "startSec": 58.7,
    "endSec": 65.06,
    "startFrame": 1761,
    "endFrame": 1952
  },
  {
    "id": "sh20_home_feast",
    "speaker": "narrator",
    "world": "dining_reveal",
    "mood": "dining_warm",
    "text": "Pag-uwi niya, may nakahandang spaghetti, pritong manok, at maliit na cake sa kanilang mesa.",
    "startSec": 65.06,
    "endSec": 70.7,
    "startFrame": 1952,
    "endFrame": 2121
  },
  {
    "id": "sh21_proud_mama",
    "speaker": "nena",
    "world": "dining_reveal",
    "mood": "dining_warm",
    "text": "\"Congratulations, anak! Proud na proud ako sa'yo!\"",
    "startSec": 70.7,
    "endSec": 73.98,
    "startFrame": 2121,
    "endFrame": 2219
  },
  {
    "id": "sh22_pull_invite",
    "speaker": "narrator",
    "world": "dining_reveal",
    "mood": "dining_intimate",
    "text": "Pagkatapos kumain, inilabas ng kanyang ina ang imbitasyon.",
    "startSec": 73.98,
    "endSec": 77.78,
    "startFrame": 2219,
    "endFrame": 2333
  },
  {
    "id": "sh23_wear_glasses",
    "speaker": "narrator",
    "world": "dining_reveal",
    "mood": "dining_intimate",
    "text": "\"Anak, may sorpresa pala ako sa'yo.\" Dahan-dahan itong nagsuot ng salamin at nagsimulang magbasa.",
    "startSec": 77.78,
    "endSec": 84.18,
    "startFrame": 2333,
    "endFrame": 2525
  },
  {
    "id": "sh24_reading_invite",
    "speaker": "nena",
    "world": "dining_reveal",
    "mood": "reveal_glow",
    "text": "\"Malugod po naming inaanyayahan ang mga magulang na samahan ang kanilang mga anak sa entablado sa araw ng kanilang pagtatapos.\"",
    "startSec": 84.18,
    "endSec": 92.46,
    "startFrame": 2525,
    "endFrame": 2774
  },
  {
    "id": "sh25_marco_freeze",
    "speaker": "narrator",
    "world": "dining_reveal",
    "mood": "shock_freeze",
    "text": "Nanlamig ang buong katawan ni Marco. \"Ma, marunong ka na pong magbasa?\"",
    "startSec": 92.46,
    "endSec": 97.3,
    "startFrame": 2774,
    "endFrame": 2919
  },
  {
    "id": "sh26_night_study",
    "speaker": "nena",
    "world": "dining_reveal",
    "mood": "night_study",
    "text": "Ngumiti ang kanyang ina. \"Isang taon na akong nag-aaral tuwing gabi, anak. Gusto sana kitang sorpresahin ngayon.\"",
    "startSec": 97.3,
    "endSec": 103.64,
    "startFrame": 2919,
    "endFrame": 3109
  },
  {
    "id": "sh27_trembling_ask",
    "speaker": "marco",
    "world": "dining_reveal",
    "mood": "guilt_close",
    "text": "Nanginginig ang boses ni Marco. \"Ma, kailan niyo pa po alam na nagsinungaling ako?\"",
    "startSec": 103.64,
    "endSec": 109.42,
    "startFrame": 3109,
    "endFrame": 3283
  },
  {
    "id": "sh28_silent_echo",
    "speaker": "nena",
    "world": "dining_reveal",
    "mood": "sepia_memory",
    "text": "\"Noong binabasa mo sa akin yung imbitasyon, sumasabay ako sa'yo ng tahimik.\"",
    "startSec": 109.42,
    "endSec": 114.0,
    "startFrame": 3283,
    "endFrame": 3420
  },
  {
    "id": "sh29_marco_cry",
    "speaker": "marco",
    "world": "dining_reveal",
    "mood": "tear_heavy",
    "text": "Tuluyan nang napaiyak si Marco. \"Bakit hindi niyo po ako sinita?\"",
    "startSec": 114.0,
    "endSec": 118.12,
    "startFrame": 3420,
    "endFrame": 3544
  },
  {
    "id": "sh30_aparador_open",
    "speaker": "narrator",
    "world": "aparador_dawn",
    "mood": "aparador_gold",
    "text": "Binuksan ng kanyang ina ang lumang aparador. Sa loob nito ay may bagong bestida, isang pares ng sapatos, at maliit na handbag.",
    "startSec": 118.12,
    "endSec": 126.64,
    "startFrame": 3544,
    "endFrame": 3799
  },
  {
    "id": "sh31_five_am",
    "speaker": "nena",
    "world": "aparador_dawn",
    "mood": "dawn_hope",
    "text": "\"Hanggang kaninang umaga kasi, anak, umaasa akong magbabago pa ang isip mo. Alas-singko pa lang, nakabihis na ako.\"",
    "startSec": 126.64,
    "endSec": 134.22,
    "startFrame": 3799,
    "endFrame": 4027
  },
  {
    "id": "sh32_moral_embrace",
    "speaker": "narrator",
    "world": "moral_outro",
    "mood": "golden_embrace",
    "text": "Kaya ang aral sa kwentong ito, huwag na huwag mong ikahiya ang mga magulang mo dahil sa kanilang kahirapan.",
    "startSec": 134.22,
    "endSec": 140.9,
    "startFrame": 4027,
    "endFrame": 4227
  },
  {
    "id": "sh33_moral_pride",
    "speaker": "narrator",
    "world": "moral_outro",
    "mood": "golden_embrace",
    "text": "Dahil habang abala kang itago sa mundo kung sino ang nanay mo,",
    "startSec": 140.9,
    "endSec": 144.85,
    "startFrame": 4227,
    "endFrame": 4346
  },
  {
    "id": "sh34_moral_crane",
    "speaker": "narrator",
    "world": "moral_outro",
    "mood": "golden_embrace",
    "text": "siya naman, buong buhay niyang ipinagmamalaki sa mundo na ikaw ang anak niya.",
    "startSec": 144.85,
    "endSec": 152.0,
    "startFrame": 4346,
    "endFrame": 4560
  }
],
  wordTimecodes: [
  {
    "word": "Sa",
    "startTimeInSeconds": 0.0,
    "endTimeInSeconds": 0.159,
    "startFrame": 0,
    "endFrame": 5,
    "speaker": "narrator",
    "sceneId": "sh01_hook_grad"
  },
  {
    "word": "araw",
    "startTimeInSeconds": 0.159,
    "endTimeInSeconds": 0.477,
    "startFrame": 5,
    "endFrame": 14,
    "speaker": "narrator",
    "sceneId": "sh01_hook_grad"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 0.477,
    "endTimeInSeconds": 0.574,
    "startFrame": 14,
    "endFrame": 17,
    "speaker": "narrator",
    "sceneId": "sh01_hook_grad"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 0.574,
    "endTimeInSeconds": 0.964,
    "startFrame": 17,
    "endFrame": 29,
    "speaker": "narrator",
    "sceneId": "sh01_hook_grad"
  },
  {
    "word": "graduation,",
    "startTimeInSeconds": 0.964,
    "endTimeInSeconds": 1.76,
    "startFrame": 29,
    "endFrame": 53,
    "speaker": "narrator",
    "sceneId": "sh01_hook_grad"
  },
  {
    "word": "dalawang",
    "startTimeInSeconds": 2.0,
    "endTimeInSeconds": 2.539,
    "startFrame": 60,
    "endFrame": 76,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "babae",
    "startTimeInSeconds": 2.539,
    "endTimeInSeconds": 3.004,
    "startFrame": 76,
    "endFrame": 90,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 3.004,
    "endTimeInSeconds": 3.192,
    "startFrame": 90,
    "endFrame": 96,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "naghanda",
    "startTimeInSeconds": 3.192,
    "endTimeInSeconds": 3.732,
    "startFrame": 96,
    "endFrame": 112,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "para",
    "startTimeInSeconds": 3.732,
    "endTimeInSeconds": 4.058,
    "startFrame": 112,
    "endFrame": 122,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "maging",
    "startTimeInSeconds": 4.058,
    "endTimeInSeconds": 4.434,
    "startFrame": 122,
    "endFrame": 133,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "nanay",
    "startTimeInSeconds": 4.434,
    "endTimeInSeconds": 4.785,
    "startFrame": 133,
    "endFrame": 144,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "ni",
    "startTimeInSeconds": 4.785,
    "endTimeInSeconds": 4.949,
    "startFrame": 144,
    "endFrame": 148,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "Marco.",
    "startTimeInSeconds": 4.949,
    "endTimeInSeconds": 5.3,
    "startFrame": 148,
    "endFrame": 159,
    "speaker": "narrator",
    "sceneId": "sh02_hook_two_moms"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 5.58,
    "endTimeInSeconds": 5.881,
    "startFrame": 167,
    "endFrame": 176,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "isa",
    "startTimeInSeconds": 5.881,
    "endTimeInSeconds": 6.159,
    "startFrame": 176,
    "endFrame": 185,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 6.159,
    "endTimeInSeconds": 6.354,
    "startFrame": 185,
    "endFrame": 191,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 6.354,
    "endTimeInSeconds": 6.505,
    "startFrame": 191,
    "endFrame": 195,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "kanila",
    "startTimeInSeconds": 6.505,
    "endTimeInSeconds": 6.956,
    "startFrame": 195,
    "endFrame": 209,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 6.956,
    "endTimeInSeconds": 7.129,
    "startFrame": 209,
    "endFrame": 214,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "gusto",
    "startTimeInSeconds": 7.129,
    "endTimeInSeconds": 7.452,
    "startFrame": 214,
    "endFrame": 224,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 7.452,
    "endTimeInSeconds": 7.799,
    "startFrame": 224,
    "endFrame": 234,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "makasama.",
    "startTimeInSeconds": 7.799,
    "endTimeInSeconds": 8.4,
    "startFrame": 234,
    "endFrame": 252,
    "speaker": "narrator",
    "sceneId": "sh03_hook_turn"
  },
  {
    "word": "Labing-anim",
    "startTimeInSeconds": 8.72,
    "endTimeInSeconds": 9.382,
    "startFrame": 262,
    "endFrame": 281,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "na",
    "startTimeInSeconds": 9.382,
    "endTimeInSeconds": 9.536,
    "startFrame": 281,
    "endFrame": 286,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "taon",
    "startTimeInSeconds": 9.536,
    "endTimeInSeconds": 9.843,
    "startFrame": 286,
    "endFrame": 295,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 9.843,
    "endTimeInSeconds": 10.043,
    "startFrame": 295,
    "endFrame": 301,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "nagtitinda",
    "startTimeInSeconds": 10.043,
    "endTimeInSeconds": 10.705,
    "startFrame": 301,
    "endFrame": 321,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 10.705,
    "endTimeInSeconds": 10.798,
    "startFrame": 321,
    "endFrame": 324,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "isda",
    "startTimeInSeconds": 10.798,
    "endTimeInSeconds": 11.106,
    "startFrame": 324,
    "endFrame": 333,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 11.106,
    "endTimeInSeconds": 11.26,
    "startFrame": 333,
    "endFrame": 338,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "palengke",
    "startTimeInSeconds": 11.26,
    "endTimeInSeconds": 11.768,
    "startFrame": 338,
    "endFrame": 353,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "si",
    "startTimeInSeconds": 11.768,
    "endTimeInSeconds": 11.922,
    "startFrame": 353,
    "endFrame": 358,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "Aling",
    "startTimeInSeconds": 11.922,
    "endTimeInSeconds": 12.252,
    "startFrame": 358,
    "endFrame": 368,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "Nena",
    "startTimeInSeconds": 12.252,
    "endTimeInSeconds": 12.56,
    "startFrame": 368,
    "endFrame": 377,
    "speaker": "narrator",
    "sceneId": "sh04_palengke_work"
  },
  {
    "word": "para",
    "startTimeInSeconds": 12.78,
    "endTimeInSeconds": 13.099,
    "startFrame": 383,
    "endFrame": 393,
    "speaker": "narrator",
    "sceneId": "sh05_palengke_coins"
  },
  {
    "word": "mapag-aral",
    "startTimeInSeconds": 13.099,
    "endTimeInSeconds": 13.762,
    "startFrame": 393,
    "endFrame": 413,
    "speaker": "narrator",
    "sceneId": "sh05_palengke_coins"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 13.762,
    "endTimeInSeconds": 13.946,
    "startFrame": 413,
    "endFrame": 418,
    "speaker": "narrator",
    "sceneId": "sh05_palengke_coins"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 13.946,
    "endTimeInSeconds": 14.338,
    "startFrame": 418,
    "endFrame": 430,
    "speaker": "narrator",
    "sceneId": "sh05_palengke_coins"
  },
  {
    "word": "nag-iisang",
    "startTimeInSeconds": 14.338,
    "endTimeInSeconds": 15.001,
    "startFrame": 430,
    "endFrame": 450,
    "speaker": "narrator",
    "sceneId": "sh05_palengke_coins"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 15.001,
    "endTimeInSeconds": 15.32,
    "startFrame": 450,
    "endFrame": 460,
    "speaker": "narrator",
    "sceneId": "sh05_palengke_coins"
  },
  {
    "word": "Hindi",
    "startTimeInSeconds": 15.62,
    "endTimeInSeconds": 15.886,
    "startFrame": 469,
    "endFrame": 477,
    "speaker": "narrator",
    "sceneId": "sh06_no_read"
  },
  {
    "word": "siya",
    "startTimeInSeconds": 15.886,
    "endTimeInSeconds": 16.132,
    "startFrame": 477,
    "endFrame": 484,
    "speaker": "narrator",
    "sceneId": "sh06_no_read"
  },
  {
    "word": "marunong",
    "startTimeInSeconds": 16.132,
    "endTimeInSeconds": 16.54,
    "startFrame": 484,
    "endFrame": 496,
    "speaker": "narrator",
    "sceneId": "sh06_no_read"
  },
  {
    "word": "magbasa",
    "startTimeInSeconds": 16.54,
    "endTimeInSeconds": 16.929,
    "startFrame": 496,
    "endFrame": 508,
    "speaker": "narrator",
    "sceneId": "sh06_no_read"
  },
  {
    "word": "at",
    "startTimeInSeconds": 16.929,
    "endTimeInSeconds": 17.052,
    "startFrame": 508,
    "endFrame": 512,
    "speaker": "narrator",
    "sceneId": "sh06_no_read"
  },
  {
    "word": "magsulat",
    "startTimeInSeconds": 17.052,
    "endTimeInSeconds": 17.46,
    "startFrame": 512,
    "endFrame": 524,
    "speaker": "narrator",
    "sceneId": "sh06_no_read"
  },
  {
    "word": "dahil",
    "startTimeInSeconds": 17.68,
    "endTimeInSeconds": 18.055,
    "startFrame": 530,
    "endFrame": 542,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "bata",
    "startTimeInSeconds": 18.055,
    "endTimeInSeconds": 18.403,
    "startFrame": 542,
    "endFrame": 552,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "pa",
    "startTimeInSeconds": 18.403,
    "endTimeInSeconds": 18.578,
    "startFrame": 552,
    "endFrame": 557,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "lamang",
    "startTimeInSeconds": 18.578,
    "endTimeInSeconds": 18.979,
    "startFrame": 557,
    "endFrame": 569,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "siya",
    "startTimeInSeconds": 18.979,
    "endTimeInSeconds": 19.327,
    "startFrame": 569,
    "endFrame": 580,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "ay",
    "startTimeInSeconds": 19.327,
    "endTimeInSeconds": 19.502,
    "startFrame": 580,
    "endFrame": 585,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "nagtatrabaho",
    "startTimeInSeconds": 19.502,
    "endTimeInSeconds": 20.426,
    "startFrame": 585,
    "endFrame": 613,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "na.",
    "startTimeInSeconds": 20.426,
    "endTimeInSeconds": 20.6,
    "startFrame": 613,
    "endFrame": 618,
    "speaker": "narrator",
    "sceneId": "sh07_child_flashback"
  },
  {
    "word": "Kaya",
    "startTimeInSeconds": 20.88,
    "endTimeInSeconds": 21.175,
    "startFrame": 626,
    "endFrame": 635,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 21.175,
    "endTimeInSeconds": 21.367,
    "startFrame": 635,
    "endFrame": 641,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "dumating",
    "startTimeInSeconds": 21.367,
    "endTimeInSeconds": 21.853,
    "startFrame": 641,
    "endFrame": 656,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 21.853,
    "endTimeInSeconds": 22.023,
    "startFrame": 656,
    "endFrame": 661,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "imbitasyon",
    "startTimeInSeconds": 22.023,
    "endTimeInSeconds": 22.657,
    "startFrame": 661,
    "endFrame": 680,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "para",
    "startTimeInSeconds": 22.657,
    "endTimeInSeconds": 22.952,
    "startFrame": 680,
    "endFrame": 689,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 22.952,
    "endTimeInSeconds": 23.099,
    "startFrame": 689,
    "endFrame": 693,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "graduation",
    "startTimeInSeconds": 23.099,
    "endTimeInSeconds": 23.836,
    "startFrame": 693,
    "endFrame": 715,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "ni",
    "startTimeInSeconds": 23.836,
    "endTimeInSeconds": 23.983,
    "startFrame": 715,
    "endFrame": 719,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "Marco,",
    "startTimeInSeconds": 23.983,
    "endTimeInSeconds": 24.3,
    "startFrame": 719,
    "endFrame": 729,
    "speaker": "narrator",
    "sceneId": "sh08_invite_arrives"
  },
  {
    "word": "excited",
    "startTimeInSeconds": 24.52,
    "endTimeInSeconds": 24.982,
    "startFrame": 736,
    "endFrame": 749,
    "speaker": "narrator",
    "sceneId": "sh09_invite_excited"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 24.982,
    "endTimeInSeconds": 25.319,
    "startFrame": 749,
    "endFrame": 760,
    "speaker": "narrator",
    "sceneId": "sh09_invite_excited"
  },
  {
    "word": "ipinabasa",
    "startTimeInSeconds": 25.319,
    "endTimeInSeconds": 26.03,
    "startFrame": 760,
    "endFrame": 781,
    "speaker": "narrator",
    "sceneId": "sh09_invite_excited"
  },
  {
    "word": "ito",
    "startTimeInSeconds": 26.03,
    "endTimeInSeconds": 26.3,
    "startFrame": 781,
    "endFrame": 789,
    "speaker": "narrator",
    "sceneId": "sh09_invite_excited"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 26.3,
    "endTimeInSeconds": 26.447,
    "startFrame": 789,
    "endFrame": 793,
    "speaker": "narrator",
    "sceneId": "sh09_invite_excited"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 26.447,
    "endTimeInSeconds": 26.74,
    "startFrame": 793,
    "endFrame": 802,
    "speaker": "narrator",
    "sceneId": "sh09_invite_excited"
  },
  {
    "word": "\"Anak,",
    "startTimeInSeconds": 27.0,
    "endTimeInSeconds": 27.331,
    "startFrame": 810,
    "endFrame": 820,
    "speaker": "nena",
    "sceneId": "sh10_nena_asks"
  },
  {
    "word": "anong",
    "startTimeInSeconds": 27.331,
    "endTimeInSeconds": 27.687,
    "startFrame": 820,
    "endFrame": 831,
    "speaker": "nena",
    "sceneId": "sh10_nena_asks"
  },
  {
    "word": "oras",
    "startTimeInSeconds": 27.687,
    "endTimeInSeconds": 28.017,
    "startFrame": 831,
    "endFrame": 841,
    "speaker": "nena",
    "sceneId": "sh10_nena_asks"
  },
  {
    "word": "daw",
    "startTimeInSeconds": 28.017,
    "endTimeInSeconds": 28.208,
    "startFrame": 841,
    "endFrame": 846,
    "speaker": "nena",
    "sceneId": "sh10_nena_asks"
  },
  {
    "word": "tayo",
    "startTimeInSeconds": 28.208,
    "endTimeInSeconds": 28.539,
    "startFrame": 846,
    "endFrame": 856,
    "speaker": "nena",
    "sceneId": "sh10_nena_asks"
  },
  {
    "word": "pupunta?\"",
    "startTimeInSeconds": 28.539,
    "endTimeInSeconds": 29.06,
    "startFrame": 856,
    "endFrame": 872,
    "speaker": "nena",
    "sceneId": "sh10_nena_asks"
  },
  {
    "word": "Saglit",
    "startTimeInSeconds": 29.36,
    "endTimeInSeconds": 29.725,
    "startFrame": 881,
    "endFrame": 892,
    "speaker": "narrator",
    "sceneId": "sh11_marco_silence"
  },
  {
    "word": "na",
    "startTimeInSeconds": 29.725,
    "endTimeInSeconds": 29.883,
    "startFrame": 892,
    "endFrame": 896,
    "speaker": "narrator",
    "sceneId": "sh11_marco_silence"
  },
  {
    "word": "natahimik",
    "startTimeInSeconds": 29.883,
    "endTimeInSeconds": 30.541,
    "startFrame": 896,
    "endFrame": 916,
    "speaker": "narrator",
    "sceneId": "sh11_marco_silence"
  },
  {
    "word": "si",
    "startTimeInSeconds": 30.541,
    "endTimeInSeconds": 30.699,
    "startFrame": 916,
    "endFrame": 921,
    "speaker": "narrator",
    "sceneId": "sh11_marco_silence"
  },
  {
    "word": "Marco.",
    "startTimeInSeconds": 30.699,
    "endTimeInSeconds": 31.04,
    "startFrame": 921,
    "endFrame": 931,
    "speaker": "narrator",
    "sceneId": "sh11_marco_silence"
  },
  {
    "word": "\"Ma,",
    "startTimeInSeconds": 31.3,
    "endTimeInSeconds": 31.5,
    "startFrame": 939,
    "endFrame": 945,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "sabi",
    "startTimeInSeconds": 31.5,
    "endTimeInSeconds": 31.901,
    "startFrame": 945,
    "endFrame": 957,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "rito,",
    "startTimeInSeconds": 31.901,
    "endTimeInSeconds": 32.302,
    "startFrame": 957,
    "endFrame": 969,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "bawal",
    "startTimeInSeconds": 32.302,
    "endTimeInSeconds": 32.733,
    "startFrame": 969,
    "endFrame": 982,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "daw",
    "startTimeInSeconds": 32.733,
    "endTimeInSeconds": 32.963,
    "startFrame": 982,
    "endFrame": 989,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 32.963,
    "endTimeInSeconds": 33.194,
    "startFrame": 989,
    "endFrame": 996,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 33.194,
    "endTimeInSeconds": 33.425,
    "startFrame": 996,
    "endFrame": 1003,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "magulang.",
    "startTimeInSeconds": 33.425,
    "endTimeInSeconds": 34.086,
    "startFrame": 1003,
    "endFrame": 1023,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "Kulang",
    "startTimeInSeconds": 34.086,
    "endTimeInSeconds": 34.547,
    "startFrame": 1023,
    "endFrame": 1036,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "daw",
    "startTimeInSeconds": 34.547,
    "endTimeInSeconds": 34.778,
    "startFrame": 1036,
    "endFrame": 1043,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "kasi",
    "startTimeInSeconds": 34.778,
    "endTimeInSeconds": 35.179,
    "startFrame": 1043,
    "endFrame": 1055,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 35.179,
    "endTimeInSeconds": 35.409,
    "startFrame": 1055,
    "endFrame": 1062,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "upuan.\"",
    "startTimeInSeconds": 35.409,
    "endTimeInSeconds": 35.98,
    "startFrame": 1062,
    "endFrame": 1079,
    "speaker": "marco",
    "sceneId": "sh12_marco_lie"
  },
  {
    "word": "\"Ganun",
    "startTimeInSeconds": 36.26,
    "endTimeInSeconds": 36.59,
    "startFrame": 1088,
    "endFrame": 1098,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "ba?",
    "startTimeInSeconds": 36.59,
    "endTimeInSeconds": 36.744,
    "startFrame": 1098,
    "endFrame": 1102,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "Kahit",
    "startTimeInSeconds": 36.744,
    "endTimeInSeconds": 37.075,
    "startFrame": 1102,
    "endFrame": 1112,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 37.075,
    "endTimeInSeconds": 37.228,
    "startFrame": 1112,
    "endFrame": 1117,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "labas",
    "startTimeInSeconds": 37.228,
    "endTimeInSeconds": 37.559,
    "startFrame": 1117,
    "endFrame": 1127,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 37.559,
    "endTimeInSeconds": 37.759,
    "startFrame": 1127,
    "endFrame": 1133,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "ako,",
    "startTimeInSeconds": 37.759,
    "endTimeInSeconds": 38.043,
    "startFrame": 1133,
    "endFrame": 1141,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 38.043,
    "endTimeInSeconds": 38.35,
    "startFrame": 1141,
    "endFrame": 1150,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "Gusto",
    "startTimeInSeconds": 38.35,
    "endTimeInSeconds": 38.68,
    "startFrame": 1150,
    "endFrame": 1160,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 38.68,
    "endTimeInSeconds": 38.834,
    "startFrame": 1160,
    "endFrame": 1165,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 38.834,
    "endTimeInSeconds": 39.034,
    "startFrame": 1165,
    "endFrame": 1171,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "marinig",
    "startTimeInSeconds": 39.034,
    "endTimeInSeconds": 39.518,
    "startFrame": 1171,
    "endFrame": 1186,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "pag",
    "startTimeInSeconds": 39.518,
    "endTimeInSeconds": 39.695,
    "startFrame": 1186,
    "endFrame": 1191,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "tinawag",
    "startTimeInSeconds": 39.695,
    "endTimeInSeconds": 40.179,
    "startFrame": 1191,
    "endFrame": 1205,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "yung",
    "startTimeInSeconds": 40.179,
    "endTimeInSeconds": 40.379,
    "startFrame": 1205,
    "endFrame": 1211,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "pangalan",
    "startTimeInSeconds": 40.379,
    "endTimeInSeconds": 40.886,
    "startFrame": 1211,
    "endFrame": 1227,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "mo.\"",
    "startTimeInSeconds": 40.886,
    "endTimeInSeconds": 41.04,
    "startFrame": 1227,
    "endFrame": 1231,
    "speaker": "nena",
    "sceneId": "sh13_nena_plead"
  },
  {
    "word": "\"Ma",
    "startTimeInSeconds": 41.3,
    "endTimeInSeconds": 41.55,
    "startFrame": 1239,
    "endFrame": 1246,
    "speaker": "marco",
    "sceneId": "sh14_marco_snaps"
  },
  {
    "word": "naman!",
    "startTimeInSeconds": 41.55,
    "endTimeInSeconds": 42.086,
    "startFrame": 1246,
    "endFrame": 1263,
    "speaker": "marco",
    "sceneId": "sh14_marco_snaps"
  },
  {
    "word": "Ang",
    "startTimeInSeconds": 42.086,
    "endTimeInSeconds": 42.374,
    "startFrame": 1263,
    "endFrame": 1271,
    "speaker": "marco",
    "sceneId": "sh14_marco_snaps"
  },
  {
    "word": "kulit",
    "startTimeInSeconds": 42.374,
    "endTimeInSeconds": 42.91,
    "startFrame": 1271,
    "endFrame": 1287,
    "speaker": "marco",
    "sceneId": "sh14_marco_snaps"
  },
  {
    "word": "mo!\"",
    "startTimeInSeconds": 42.91,
    "endTimeInSeconds": 43.16,
    "startFrame": 1287,
    "endFrame": 1295,
    "speaker": "marco",
    "sceneId": "sh14_marco_snaps"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 43.42,
    "endTimeInSeconds": 43.739,
    "startFrame": 1303,
    "endFrame": 1312,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 43.739,
    "endTimeInSeconds": 43.922,
    "startFrame": 1312,
    "endFrame": 1318,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "totoo,",
    "startTimeInSeconds": 43.922,
    "endTimeInSeconds": 44.376,
    "startFrame": 1318,
    "endFrame": 1331,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "nahihiya",
    "startTimeInSeconds": 44.376,
    "endTimeInSeconds": 45.013,
    "startFrame": 1331,
    "endFrame": 1350,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "si",
    "startTimeInSeconds": 45.013,
    "endTimeInSeconds": 45.172,
    "startFrame": 1350,
    "endFrame": 1355,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "Marco",
    "startTimeInSeconds": 45.172,
    "endTimeInSeconds": 45.515,
    "startFrame": 1355,
    "endFrame": 1365,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 45.515,
    "endTimeInSeconds": 45.674,
    "startFrame": 1365,
    "endFrame": 1370,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 45.674,
    "endTimeInSeconds": 46.066,
    "startFrame": 1370,
    "endFrame": 1382,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "ina.",
    "startTimeInSeconds": 46.066,
    "endTimeInSeconds": 46.36,
    "startFrame": 1382,
    "endFrame": 1391,
    "speaker": "narrator",
    "sceneId": "sh15_ashamed"
  },
  {
    "word": "Kaya",
    "startTimeInSeconds": 46.62,
    "endTimeInSeconds": 46.928,
    "startFrame": 1399,
    "endFrame": 1408,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "palihim",
    "startTimeInSeconds": 46.928,
    "endTimeInSeconds": 47.412,
    "startFrame": 1408,
    "endFrame": 1422,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 47.412,
    "endTimeInSeconds": 47.767,
    "startFrame": 1422,
    "endFrame": 1433,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "inimbitahan",
    "startTimeInSeconds": 47.767,
    "endTimeInSeconds": 48.559,
    "startFrame": 1433,
    "endFrame": 1457,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 48.559,
    "endTimeInSeconds": 48.736,
    "startFrame": 1457,
    "endFrame": 1462,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 48.736,
    "endTimeInSeconds": 49.114,
    "startFrame": 1462,
    "endFrame": 1473,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "mayamang",
    "startTimeInSeconds": 49.114,
    "endTimeInSeconds": 49.622,
    "startFrame": 1473,
    "endFrame": 1489,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "tiyahin",
    "startTimeInSeconds": 49.622,
    "endTimeInSeconds": 50.106,
    "startFrame": 1489,
    "endFrame": 1503,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "at",
    "startTimeInSeconds": 50.106,
    "endTimeInSeconds": 50.26,
    "startFrame": 1503,
    "endFrame": 1508,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "sinabing",
    "startTimeInSeconds": 50.26,
    "endTimeInSeconds": 50.768,
    "startFrame": 1508,
    "endFrame": 1523,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "magpanggap",
    "startTimeInSeconds": 50.768,
    "endTimeInSeconds": 51.323,
    "startFrame": 1523,
    "endFrame": 1540,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "muna",
    "startTimeInSeconds": 51.323,
    "endTimeInSeconds": 51.631,
    "startFrame": 1540,
    "endFrame": 1549,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "itong",
    "startTimeInSeconds": 51.631,
    "endTimeInSeconds": 51.961,
    "startFrame": 1549,
    "endFrame": 1559,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "nanay",
    "startTimeInSeconds": 51.961,
    "endTimeInSeconds": 52.292,
    "startFrame": 1559,
    "endFrame": 1569,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "niya.",
    "startTimeInSeconds": 52.292,
    "endTimeInSeconds": 52.6,
    "startFrame": 1569,
    "endFrame": 1578,
    "speaker": "narrator",
    "sceneId": "sh16_secret_tiyahin"
  },
  {
    "word": "Dumating",
    "startTimeInSeconds": 52.94,
    "endTimeInSeconds": 53.457,
    "startFrame": 1588,
    "endFrame": 1604,
    "speaker": "narrator",
    "sceneId": "sh17_grad_stage"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 53.457,
    "endTimeInSeconds": 53.637,
    "startFrame": 1604,
    "endFrame": 1609,
    "speaker": "narrator",
    "sceneId": "sh17_grad_stage"
  },
  {
    "word": "graduation.",
    "startTimeInSeconds": 53.637,
    "endTimeInSeconds": 54.42,
    "startFrame": 1609,
    "endFrame": 1633,
    "speaker": "narrator",
    "sceneId": "sh17_grad_stage"
  },
  {
    "word": "Masayang",
    "startTimeInSeconds": 54.7,
    "endTimeInSeconds": 55.204,
    "startFrame": 1641,
    "endFrame": 1656,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "umakyat",
    "startTimeInSeconds": 55.204,
    "endTimeInSeconds": 55.685,
    "startFrame": 1656,
    "endFrame": 1671,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "si",
    "startTimeInSeconds": 55.685,
    "endTimeInSeconds": 55.837,
    "startFrame": 1671,
    "endFrame": 1675,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "Marco",
    "startTimeInSeconds": 55.837,
    "endTimeInSeconds": 56.165,
    "startFrame": 1675,
    "endFrame": 1685,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 56.165,
    "endTimeInSeconds": 56.318,
    "startFrame": 1685,
    "endFrame": 1690,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "entablado",
    "startTimeInSeconds": 56.318,
    "endTimeInSeconds": 56.951,
    "startFrame": 1690,
    "endFrame": 1709,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "kasama",
    "startTimeInSeconds": 56.951,
    "endTimeInSeconds": 57.409,
    "startFrame": 1709,
    "endFrame": 1722,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 57.409,
    "endTimeInSeconds": 57.585,
    "startFrame": 1722,
    "endFrame": 1728,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 57.585,
    "endTimeInSeconds": 57.959,
    "startFrame": 1728,
    "endFrame": 1739,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "tiyahin.",
    "startTimeInSeconds": 57.959,
    "endTimeInSeconds": 58.44,
    "startFrame": 1739,
    "endFrame": 1753,
    "speaker": "narrator",
    "sceneId": "sh18_climb_tiyahin"
  },
  {
    "word": "Nagyakapan",
    "startTimeInSeconds": 58.7,
    "endTimeInSeconds": 59.431,
    "startFrame": 1761,
    "endFrame": 1783,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "sila,",
    "startTimeInSeconds": 59.431,
    "endTimeInSeconds": 59.77,
    "startFrame": 1783,
    "endFrame": 1793,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "nagkuhanan",
    "startTimeInSeconds": 59.77,
    "endTimeInSeconds": 60.501,
    "startFrame": 1793,
    "endFrame": 1815,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 60.501,
    "endTimeInSeconds": 60.604,
    "startFrame": 1815,
    "endFrame": 1818,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "litrato,",
    "startTimeInSeconds": 60.604,
    "endTimeInSeconds": 61.139,
    "startFrame": 1818,
    "endFrame": 1834,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "at",
    "startTimeInSeconds": 61.139,
    "endTimeInSeconds": 61.308,
    "startFrame": 1834,
    "endFrame": 1839,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "ipinakilala",
    "startTimeInSeconds": 61.308,
    "endTimeInSeconds": 62.301,
    "startFrame": 1839,
    "endFrame": 1869,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "niya",
    "startTimeInSeconds": 62.301,
    "endTimeInSeconds": 62.641,
    "startFrame": 1869,
    "endFrame": 1879,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "ito",
    "startTimeInSeconds": 62.641,
    "endTimeInSeconds": 62.955,
    "startFrame": 1879,
    "endFrame": 1889,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 62.955,
    "endTimeInSeconds": 63.125,
    "startFrame": 1889,
    "endFrame": 1894,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "lahat",
    "startTimeInSeconds": 63.125,
    "endTimeInSeconds": 63.49,
    "startFrame": 1894,
    "endFrame": 1905,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 63.49,
    "endTimeInSeconds": 63.593,
    "startFrame": 1905,
    "endFrame": 1908,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 63.593,
    "endTimeInSeconds": 64.009,
    "startFrame": 1908,
    "endFrame": 1920,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 64.009,
    "endTimeInSeconds": 64.205,
    "startFrame": 1920,
    "endFrame": 1926,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "kaklase.",
    "startTimeInSeconds": 64.205,
    "endTimeInSeconds": 64.74,
    "startFrame": 1926,
    "endFrame": 1942,
    "speaker": "narrator",
    "sceneId": "sh19_hug_photos"
  },
  {
    "word": "Pag-uwi",
    "startTimeInSeconds": 65.06,
    "endTimeInSeconds": 65.564,
    "startFrame": 1952,
    "endFrame": 1967,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "niya,",
    "startTimeInSeconds": 65.564,
    "endTimeInSeconds": 65.9,
    "startFrame": 1967,
    "endFrame": 1977,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "may",
    "startTimeInSeconds": 65.9,
    "endTimeInSeconds": 66.093,
    "startFrame": 1977,
    "endFrame": 1983,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "nakahandang",
    "startTimeInSeconds": 66.093,
    "endTimeInSeconds": 66.842,
    "startFrame": 1983,
    "endFrame": 2005,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "spaghetti,",
    "startTimeInSeconds": 66.842,
    "endTimeInSeconds": 67.422,
    "startFrame": 2005,
    "endFrame": 2023,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "pritong",
    "startTimeInSeconds": 67.422,
    "endTimeInSeconds": 67.834,
    "startFrame": 2023,
    "endFrame": 2035,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "manok,",
    "startTimeInSeconds": 67.834,
    "endTimeInSeconds": 68.195,
    "startFrame": 2035,
    "endFrame": 2046,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "at",
    "startTimeInSeconds": 68.195,
    "endTimeInSeconds": 68.363,
    "startFrame": 2046,
    "endFrame": 2051,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "maliit",
    "startTimeInSeconds": 68.363,
    "endTimeInSeconds": 68.867,
    "startFrame": 2051,
    "endFrame": 2066,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "na",
    "startTimeInSeconds": 68.867,
    "endTimeInSeconds": 69.035,
    "startFrame": 2066,
    "endFrame": 2071,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "cake",
    "startTimeInSeconds": 69.035,
    "endTimeInSeconds": 69.371,
    "startFrame": 2071,
    "endFrame": 2081,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 69.371,
    "endTimeInSeconds": 69.539,
    "startFrame": 2081,
    "endFrame": 2086,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 69.539,
    "endTimeInSeconds": 70.094,
    "startFrame": 2086,
    "endFrame": 2103,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "mesa.",
    "startTimeInSeconds": 70.094,
    "endTimeInSeconds": 70.43,
    "startFrame": 2103,
    "endFrame": 2113,
    "speaker": "narrator",
    "sceneId": "sh20_home_feast"
  },
  {
    "word": "\"Congratulations,",
    "startTimeInSeconds": 70.7,
    "endTimeInSeconds": 71.807,
    "startFrame": 2121,
    "endFrame": 2154,
    "speaker": "nena",
    "sceneId": "sh21_proud_mama"
  },
  {
    "word": "anak!",
    "startTimeInSeconds": 71.807,
    "endTimeInSeconds": 72.15,
    "startFrame": 2154,
    "endFrame": 2165,
    "speaker": "nena",
    "sceneId": "sh21_proud_mama"
  },
  {
    "word": "Proud",
    "startTimeInSeconds": 72.15,
    "endTimeInSeconds": 72.519,
    "startFrame": 2165,
    "endFrame": 2176,
    "speaker": "nena",
    "sceneId": "sh21_proud_mama"
  },
  {
    "word": "na",
    "startTimeInSeconds": 72.519,
    "endTimeInSeconds": 72.691,
    "startFrame": 2176,
    "endFrame": 2181,
    "speaker": "nena",
    "sceneId": "sh21_proud_mama"
  },
  {
    "word": "proud",
    "startTimeInSeconds": 72.691,
    "endTimeInSeconds": 73.06,
    "startFrame": 2181,
    "endFrame": 2192,
    "speaker": "nena",
    "sceneId": "sh21_proud_mama"
  },
  {
    "word": "ako",
    "startTimeInSeconds": 73.06,
    "endTimeInSeconds": 73.377,
    "startFrame": 2192,
    "endFrame": 2201,
    "speaker": "nena",
    "sceneId": "sh21_proud_mama"
  },
  {
    "word": "sa'yo!\"",
    "startTimeInSeconds": 73.377,
    "endTimeInSeconds": 73.72,
    "startFrame": 2201,
    "endFrame": 2212,
    "speaker": "nena",
    "sceneId": "sh21_proud_mama"
  },
  {
    "word": "Pagkatapos",
    "startTimeInSeconds": 73.98,
    "endTimeInSeconds": 74.675,
    "startFrame": 2219,
    "endFrame": 2240,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "kumain,",
    "startTimeInSeconds": 74.675,
    "endTimeInSeconds": 75.16,
    "startFrame": 2240,
    "endFrame": 2255,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "inilabas",
    "startTimeInSeconds": 75.16,
    "endTimeInSeconds": 75.806,
    "startFrame": 2255,
    "endFrame": 2274,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 75.806,
    "endTimeInSeconds": 75.904,
    "startFrame": 2274,
    "endFrame": 2277,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 75.904,
    "endTimeInSeconds": 76.3,
    "startFrame": 2277,
    "endFrame": 2289,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "ina",
    "startTimeInSeconds": 76.3,
    "endTimeInSeconds": 76.599,
    "startFrame": 2289,
    "endFrame": 2298,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 76.599,
    "endTimeInSeconds": 76.785,
    "startFrame": 2298,
    "endFrame": 2304,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "imbitasyon.",
    "startTimeInSeconds": 76.785,
    "endTimeInSeconds": 77.48,
    "startFrame": 2304,
    "endFrame": 2324,
    "speaker": "narrator",
    "sceneId": "sh22_pull_invite"
  },
  {
    "word": "\"Anak,",
    "startTimeInSeconds": 77.78,
    "endTimeInSeconds": 78.157,
    "startFrame": 2333,
    "endFrame": 2345,
    "speaker": "nena",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "may",
    "startTimeInSeconds": 78.157,
    "endTimeInSeconds": 78.374,
    "startFrame": 2345,
    "endFrame": 2351,
    "speaker": "nena",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "sorpresa",
    "startTimeInSeconds": 78.374,
    "endTimeInSeconds": 78.997,
    "startFrame": 2351,
    "endFrame": 2370,
    "speaker": "nena",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "pala",
    "startTimeInSeconds": 78.997,
    "endTimeInSeconds": 79.374,
    "startFrame": 2370,
    "endFrame": 2381,
    "speaker": "nena",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "ako",
    "startTimeInSeconds": 79.374,
    "endTimeInSeconds": 79.723,
    "startFrame": 2381,
    "endFrame": 2392,
    "speaker": "nena",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "sa'yo.\"",
    "startTimeInSeconds": 79.723,
    "endTimeInSeconds": 80.1,
    "startFrame": 2392,
    "endFrame": 2403,
    "speaker": "nena",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "Dahan-dahan",
    "startTimeInSeconds": 80.35,
    "endTimeInSeconds": 81.045,
    "startFrame": 2410,
    "endFrame": 2431,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "itong",
    "startTimeInSeconds": 81.045,
    "endTimeInSeconds": 81.393,
    "startFrame": 2431,
    "endFrame": 2442,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "nagsuot",
    "startTimeInSeconds": 81.393,
    "endTimeInSeconds": 81.902,
    "startFrame": 2442,
    "endFrame": 2457,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 81.902,
    "endTimeInSeconds": 82.0,
    "startFrame": 2457,
    "endFrame": 2460,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "salamin",
    "startTimeInSeconds": 82.0,
    "endTimeInSeconds": 82.509,
    "startFrame": 2460,
    "endFrame": 2475,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "at",
    "startTimeInSeconds": 82.509,
    "endTimeInSeconds": 82.671,
    "startFrame": 2475,
    "endFrame": 2480,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "nagsimulang",
    "startTimeInSeconds": 82.671,
    "endTimeInSeconds": 83.391,
    "startFrame": 2480,
    "endFrame": 2502,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "magbasa.",
    "startTimeInSeconds": 83.391,
    "endTimeInSeconds": 83.9,
    "startFrame": 2502,
    "endFrame": 2517,
    "speaker": "narrator",
    "sceneId": "sh23_wear_glasses"
  },
  {
    "word": "\"Malugod",
    "startTimeInSeconds": 84.2,
    "endTimeInSeconds": 84.989,
    "startFrame": 2526,
    "endFrame": 2550,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "po",
    "startTimeInSeconds": 84.989,
    "endTimeInSeconds": 85.24,
    "startFrame": 2550,
    "endFrame": 2557,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "naming",
    "startTimeInSeconds": 85.24,
    "endTimeInSeconds": 85.817,
    "startFrame": 2557,
    "endFrame": 2575,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "inaanyayahan",
    "startTimeInSeconds": 85.817,
    "endTimeInSeconds": 87.32,
    "startFrame": 2575,
    "endFrame": 2620,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 87.46,
    "endTimeInSeconds": 87.672,
    "startFrame": 2624,
    "endFrame": 2630,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 87.672,
    "endTimeInSeconds": 87.885,
    "startFrame": 2630,
    "endFrame": 2637,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "magulang",
    "startTimeInSeconds": 87.885,
    "endTimeInSeconds": 88.493,
    "startFrame": 2637,
    "endFrame": 2655,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "na",
    "startTimeInSeconds": 88.493,
    "endTimeInSeconds": 88.678,
    "startFrame": 2655,
    "endFrame": 2660,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "samahan",
    "startTimeInSeconds": 88.678,
    "endTimeInSeconds": 89.259,
    "startFrame": 2660,
    "endFrame": 2678,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 89.259,
    "endTimeInSeconds": 89.471,
    "startFrame": 2678,
    "endFrame": 2684,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 89.471,
    "endTimeInSeconds": 90.08,
    "startFrame": 2684,
    "endFrame": 2702,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 90.16,
    "endTimeInSeconds": 90.276,
    "startFrame": 2705,
    "endFrame": 2708,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "anak",
    "startTimeInSeconds": 90.276,
    "endTimeInSeconds": 90.477,
    "startFrame": 2708,
    "endFrame": 2714,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 90.477,
    "endTimeInSeconds": 90.577,
    "startFrame": 2714,
    "endFrame": 2717,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "entablado",
    "startTimeInSeconds": 90.577,
    "endTimeInSeconds": 90.994,
    "startFrame": 2717,
    "endFrame": 2730,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 90.994,
    "endTimeInSeconds": 91.094,
    "startFrame": 2730,
    "endFrame": 2733,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "araw",
    "startTimeInSeconds": 91.094,
    "endTimeInSeconds": 91.295,
    "startFrame": 2733,
    "endFrame": 2739,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 91.295,
    "endTimeInSeconds": 91.356,
    "startFrame": 2739,
    "endFrame": 2741,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 91.356,
    "endTimeInSeconds": 91.688,
    "startFrame": 2741,
    "endFrame": 2751,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "pagtatapos.\"",
    "startTimeInSeconds": 91.688,
    "endTimeInSeconds": 92.12,
    "startFrame": 2751,
    "endFrame": 2764,
    "speaker": "nena",
    "sceneId": "sh24_reading_invite"
  },
  {
    "word": "Nanlamig",
    "startTimeInSeconds": 92.48,
    "endTimeInSeconds": 93.048,
    "startFrame": 2774,
    "endFrame": 2791,
    "speaker": "narrator",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 93.048,
    "endTimeInSeconds": 93.246,
    "startFrame": 2791,
    "endFrame": 2797,
    "speaker": "narrator",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "buong",
    "startTimeInSeconds": 93.246,
    "endTimeInSeconds": 93.616,
    "startFrame": 2797,
    "endFrame": 2808,
    "speaker": "narrator",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "katawan",
    "startTimeInSeconds": 93.616,
    "endTimeInSeconds": 94.158,
    "startFrame": 2808,
    "endFrame": 2825,
    "speaker": "narrator",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "ni",
    "startTimeInSeconds": 94.158,
    "endTimeInSeconds": 94.33,
    "startFrame": 2825,
    "endFrame": 2830,
    "speaker": "narrator",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "Marco.",
    "startTimeInSeconds": 94.33,
    "endTimeInSeconds": 94.7,
    "startFrame": 2830,
    "endFrame": 2841,
    "speaker": "narrator",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "\"Ma,",
    "startTimeInSeconds": 95.02,
    "endTimeInSeconds": 95.204,
    "startFrame": 2851,
    "endFrame": 2856,
    "speaker": "marco",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "marunong",
    "startTimeInSeconds": 95.204,
    "endTimeInSeconds": 95.812,
    "startFrame": 2856,
    "endFrame": 2874,
    "speaker": "marco",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "ka",
    "startTimeInSeconds": 95.812,
    "endTimeInSeconds": 95.996,
    "startFrame": 2874,
    "endFrame": 2880,
    "speaker": "marco",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "na",
    "startTimeInSeconds": 95.996,
    "endTimeInSeconds": 96.18,
    "startFrame": 2880,
    "endFrame": 2885,
    "speaker": "marco",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "pong",
    "startTimeInSeconds": 96.18,
    "endTimeInSeconds": 96.42,
    "startFrame": 2885,
    "endFrame": 2893,
    "speaker": "marco",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "magbasa?\"",
    "startTimeInSeconds": 96.42,
    "endTimeInSeconds": 97.0,
    "startFrame": 2893,
    "endFrame": 2910,
    "speaker": "marco",
    "sceneId": "sh25_marco_freeze"
  },
  {
    "word": "Ngumiti",
    "startTimeInSeconds": 97.32,
    "endTimeInSeconds": 97.796,
    "startFrame": 2920,
    "endFrame": 2934,
    "speaker": "narrator",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 97.796,
    "endTimeInSeconds": 97.97,
    "startFrame": 2934,
    "endFrame": 2939,
    "speaker": "narrator",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 97.97,
    "endTimeInSeconds": 98.341,
    "startFrame": 2939,
    "endFrame": 2950,
    "speaker": "narrator",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "ina.",
    "startTimeInSeconds": 98.341,
    "endTimeInSeconds": 98.62,
    "startFrame": 2950,
    "endFrame": 2959,
    "speaker": "narrator",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "\"Isang",
    "startTimeInSeconds": 98.89,
    "endTimeInSeconds": 99.199,
    "startFrame": 2967,
    "endFrame": 2976,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "taon",
    "startTimeInSeconds": 99.199,
    "endTimeInSeconds": 99.487,
    "startFrame": 2976,
    "endFrame": 2985,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "na",
    "startTimeInSeconds": 99.487,
    "endTimeInSeconds": 99.631,
    "startFrame": 2985,
    "endFrame": 2989,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "akong",
    "startTimeInSeconds": 99.631,
    "endTimeInSeconds": 99.94,
    "startFrame": 2989,
    "endFrame": 2998,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "nag-aaral",
    "startTimeInSeconds": 99.94,
    "endTimeInSeconds": 100.515,
    "startFrame": 2998,
    "endFrame": 3015,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "tuwing",
    "startTimeInSeconds": 100.515,
    "endTimeInSeconds": 100.846,
    "startFrame": 3015,
    "endFrame": 3025,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "gabi,",
    "startTimeInSeconds": 100.846,
    "endTimeInSeconds": 101.133,
    "startFrame": 3025,
    "endFrame": 3034,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 101.133,
    "endTimeInSeconds": 101.421,
    "startFrame": 3034,
    "endFrame": 3043,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "Gusto",
    "startTimeInSeconds": 101.421,
    "endTimeInSeconds": 101.73,
    "startFrame": 3043,
    "endFrame": 3052,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "sana",
    "startTimeInSeconds": 101.73,
    "endTimeInSeconds": 102.018,
    "startFrame": 3052,
    "endFrame": 3061,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "kitang",
    "startTimeInSeconds": 102.018,
    "endTimeInSeconds": 102.349,
    "startFrame": 3061,
    "endFrame": 3070,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "sorpresahin",
    "startTimeInSeconds": 102.349,
    "endTimeInSeconds": 102.989,
    "startFrame": 3070,
    "endFrame": 3090,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "ngayon.\"",
    "startTimeInSeconds": 102.989,
    "endTimeInSeconds": 103.32,
    "startFrame": 3090,
    "endFrame": 3100,
    "speaker": "nena",
    "sceneId": "sh26_night_study"
  },
  {
    "word": "Nanginginig",
    "startTimeInSeconds": 103.66,
    "endTimeInSeconds": 104.477,
    "startFrame": 3110,
    "endFrame": 3134,
    "speaker": "narrator",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 104.477,
    "endTimeInSeconds": 104.688,
    "startFrame": 3134,
    "endFrame": 3141,
    "speaker": "narrator",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "boses",
    "startTimeInSeconds": 104.688,
    "endTimeInSeconds": 105.082,
    "startFrame": 3141,
    "endFrame": 3152,
    "speaker": "narrator",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "ni",
    "startTimeInSeconds": 105.082,
    "endTimeInSeconds": 105.266,
    "startFrame": 3152,
    "endFrame": 3158,
    "speaker": "narrator",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "Marco.",
    "startTimeInSeconds": 105.266,
    "endTimeInSeconds": 105.66,
    "startFrame": 3158,
    "endFrame": 3170,
    "speaker": "narrator",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "\"Ma,",
    "startTimeInSeconds": 106.02,
    "endTimeInSeconds": 106.186,
    "startFrame": 3181,
    "endFrame": 3186,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "kailan",
    "startTimeInSeconds": 106.186,
    "endTimeInSeconds": 106.683,
    "startFrame": 3186,
    "endFrame": 3200,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "niyo",
    "startTimeInSeconds": 106.683,
    "endTimeInSeconds": 107.015,
    "startFrame": 3200,
    "endFrame": 3210,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "pa",
    "startTimeInSeconds": 107.015,
    "endTimeInSeconds": 107.181,
    "startFrame": 3210,
    "endFrame": 3215,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "po",
    "startTimeInSeconds": 107.181,
    "endTimeInSeconds": 107.347,
    "startFrame": 3215,
    "endFrame": 3220,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "alam",
    "startTimeInSeconds": 107.347,
    "endTimeInSeconds": 107.678,
    "startFrame": 3220,
    "endFrame": 3230,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "na",
    "startTimeInSeconds": 107.678,
    "endTimeInSeconds": 107.844,
    "startFrame": 3230,
    "endFrame": 3235,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "nagsinungaling",
    "startTimeInSeconds": 107.844,
    "endTimeInSeconds": 108.773,
    "startFrame": 3235,
    "endFrame": 3263,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "ako?\"",
    "startTimeInSeconds": 108.773,
    "endTimeInSeconds": 109.08,
    "startFrame": 3263,
    "endFrame": 3272,
    "speaker": "marco",
    "sceneId": "sh27_trembling_ask"
  },
  {
    "word": "\"Noong",
    "startTimeInSeconds": 109.42,
    "endTimeInSeconds": 109.756,
    "startFrame": 3283,
    "endFrame": 3293,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "binabasa",
    "startTimeInSeconds": 109.756,
    "endTimeInSeconds": 110.381,
    "startFrame": 3293,
    "endFrame": 3311,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "mo",
    "startTimeInSeconds": 110.381,
    "endTimeInSeconds": 110.538,
    "startFrame": 3311,
    "endFrame": 3316,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 110.538,
    "endTimeInSeconds": 110.694,
    "startFrame": 3316,
    "endFrame": 3321,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "akin",
    "startTimeInSeconds": 110.694,
    "endTimeInSeconds": 111.006,
    "startFrame": 3321,
    "endFrame": 3330,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "yung",
    "startTimeInSeconds": 111.006,
    "endTimeInSeconds": 111.21,
    "startFrame": 3330,
    "endFrame": 3336,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "imbitasyon,",
    "startTimeInSeconds": 111.21,
    "endTimeInSeconds": 111.883,
    "startFrame": 3336,
    "endFrame": 3356,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "sumasabay",
    "startTimeInSeconds": 111.883,
    "endTimeInSeconds": 112.531,
    "startFrame": 3356,
    "endFrame": 3376,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "ako",
    "startTimeInSeconds": 112.531,
    "endTimeInSeconds": 112.82,
    "startFrame": 3376,
    "endFrame": 3385,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "sa'yo",
    "startTimeInSeconds": 112.82,
    "endTimeInSeconds": 113.133,
    "startFrame": 3385,
    "endFrame": 3394,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 113.133,
    "endTimeInSeconds": 113.227,
    "startFrame": 3394,
    "endFrame": 3397,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "tahimik.\"",
    "startTimeInSeconds": 113.227,
    "endTimeInSeconds": 113.72,
    "startFrame": 3397,
    "endFrame": 3412,
    "speaker": "nena",
    "sceneId": "sh28_silent_echo"
  },
  {
    "word": "Tuluyan",
    "startTimeInSeconds": 114.03,
    "endTimeInSeconds": 114.511,
    "startFrame": 3421,
    "endFrame": 3435,
    "speaker": "narrator",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 114.511,
    "endTimeInSeconds": 114.709,
    "startFrame": 3435,
    "endFrame": 3441,
    "speaker": "narrator",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "napaiyak",
    "startTimeInSeconds": 114.709,
    "endTimeInSeconds": 115.319,
    "startFrame": 3441,
    "endFrame": 3460,
    "speaker": "narrator",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "si",
    "startTimeInSeconds": 115.319,
    "endTimeInSeconds": 115.472,
    "startFrame": 3460,
    "endFrame": 3464,
    "speaker": "narrator",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "Marco.",
    "startTimeInSeconds": 115.472,
    "endTimeInSeconds": 115.8,
    "startFrame": 3464,
    "endFrame": 3474,
    "speaker": "narrator",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "\"Bakit",
    "startTimeInSeconds": 116.18,
    "endTimeInSeconds": 116.463,
    "startFrame": 3485,
    "endFrame": 3494,
    "speaker": "marco",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "hindi",
    "startTimeInSeconds": 116.463,
    "endTimeInSeconds": 116.747,
    "startFrame": 3494,
    "endFrame": 3502,
    "speaker": "marco",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "niyo",
    "startTimeInSeconds": 116.747,
    "endTimeInSeconds": 117.01,
    "startFrame": 3502,
    "endFrame": 3510,
    "speaker": "marco",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "po",
    "startTimeInSeconds": 117.01,
    "endTimeInSeconds": 117.142,
    "startFrame": 3510,
    "endFrame": 3514,
    "speaker": "marco",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "ako",
    "startTimeInSeconds": 117.142,
    "endTimeInSeconds": 117.385,
    "startFrame": 3514,
    "endFrame": 3522,
    "speaker": "marco",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "sinita?\"",
    "startTimeInSeconds": 117.385,
    "endTimeInSeconds": 117.78,
    "startFrame": 3522,
    "endFrame": 3533,
    "speaker": "marco",
    "sceneId": "sh29_marco_cry"
  },
  {
    "word": "Binuksan",
    "startTimeInSeconds": 118.15,
    "endTimeInSeconds": 118.652,
    "startFrame": 3544,
    "endFrame": 3560,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 118.652,
    "endTimeInSeconds": 118.744,
    "startFrame": 3560,
    "endFrame": 3562,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 118.744,
    "endTimeInSeconds": 119.117,
    "startFrame": 3562,
    "endFrame": 3574,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "ina",
    "startTimeInSeconds": 119.117,
    "endTimeInSeconds": 119.398,
    "startFrame": 3574,
    "endFrame": 3582,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 119.398,
    "endTimeInSeconds": 119.572,
    "startFrame": 3582,
    "endFrame": 3587,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "lumang",
    "startTimeInSeconds": 119.572,
    "endTimeInSeconds": 119.922,
    "startFrame": 3587,
    "endFrame": 3598,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "aparador.",
    "startTimeInSeconds": 119.922,
    "endTimeInSeconds": 120.53,
    "startFrame": 3598,
    "endFrame": 3616,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "Sa",
    "startTimeInSeconds": 120.9,
    "endTimeInSeconds": 121.089,
    "startFrame": 3627,
    "endFrame": 3633,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "loob",
    "startTimeInSeconds": 121.089,
    "endTimeInSeconds": 121.468,
    "startFrame": 3633,
    "endFrame": 3644,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "nito",
    "startTimeInSeconds": 121.468,
    "endTimeInSeconds": 121.846,
    "startFrame": 3644,
    "endFrame": 3655,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "ay",
    "startTimeInSeconds": 121.846,
    "endTimeInSeconds": 122.035,
    "startFrame": 3655,
    "endFrame": 3661,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "may",
    "startTimeInSeconds": 122.035,
    "endTimeInSeconds": 122.253,
    "startFrame": 3661,
    "endFrame": 3668,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "bagong",
    "startTimeInSeconds": 122.253,
    "endTimeInSeconds": 122.689,
    "startFrame": 3668,
    "endFrame": 3681,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "bestida,",
    "startTimeInSeconds": 122.689,
    "endTimeInSeconds": 123.285,
    "startFrame": 3681,
    "endFrame": 3699,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "isang",
    "startTimeInSeconds": 123.285,
    "endTimeInSeconds": 123.692,
    "startFrame": 3699,
    "endFrame": 3711,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "pares",
    "startTimeInSeconds": 123.692,
    "endTimeInSeconds": 124.099,
    "startFrame": 3711,
    "endFrame": 3723,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 124.099,
    "endTimeInSeconds": 124.214,
    "startFrame": 3723,
    "endFrame": 3726,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "sapatos,",
    "startTimeInSeconds": 124.214,
    "endTimeInSeconds": 124.81,
    "startFrame": 3726,
    "endFrame": 3744,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "at",
    "startTimeInSeconds": 124.81,
    "endTimeInSeconds": 124.999,
    "startFrame": 3744,
    "endFrame": 3750,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "maliit",
    "startTimeInSeconds": 124.999,
    "endTimeInSeconds": 125.566,
    "startFrame": 3750,
    "endFrame": 3767,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "na",
    "startTimeInSeconds": 125.566,
    "endTimeInSeconds": 125.756,
    "startFrame": 3767,
    "endFrame": 3773,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "handbag.",
    "startTimeInSeconds": 125.756,
    "endTimeInSeconds": 126.22,
    "startFrame": 3773,
    "endFrame": 3787,
    "speaker": "narrator",
    "sceneId": "sh30_aparador_open"
  },
  {
    "word": "\"Hanggang",
    "startTimeInSeconds": 126.67,
    "endTimeInSeconds": 127.107,
    "startFrame": 3800,
    "endFrame": 3813,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "kaninang",
    "startTimeInSeconds": 127.107,
    "endTimeInSeconds": 127.66,
    "startFrame": 3813,
    "endFrame": 3830,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "umaga",
    "startTimeInSeconds": 127.66,
    "endTimeInSeconds": 128.138,
    "startFrame": 3830,
    "endFrame": 3844,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "kasi,",
    "startTimeInSeconds": 128.138,
    "endTimeInSeconds": 128.473,
    "startFrame": 3844,
    "endFrame": 3854,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "anak,",
    "startTimeInSeconds": 128.473,
    "endTimeInSeconds": 128.808,
    "startFrame": 3854,
    "endFrame": 3864,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "umaasa",
    "startTimeInSeconds": 128.808,
    "endTimeInSeconds": 129.428,
    "startFrame": 3864,
    "endFrame": 3883,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "akong",
    "startTimeInSeconds": 129.428,
    "endTimeInSeconds": 129.788,
    "startFrame": 3883,
    "endFrame": 3894,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "magbabago",
    "startTimeInSeconds": 129.788,
    "endTimeInSeconds": 130.484,
    "startFrame": 3894,
    "endFrame": 3915,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "pa",
    "startTimeInSeconds": 130.484,
    "endTimeInSeconds": 130.652,
    "startFrame": 3915,
    "endFrame": 3920,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 130.652,
    "endTimeInSeconds": 130.845,
    "startFrame": 3920,
    "endFrame": 3925,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "isip",
    "startTimeInSeconds": 130.845,
    "endTimeInSeconds": 131.18,
    "startFrame": 3925,
    "endFrame": 3935,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "mo.",
    "startTimeInSeconds": 131.52,
    "endTimeInSeconds": 131.68,
    "startFrame": 3946,
    "endFrame": 3950,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "Alas-singko",
    "startTimeInSeconds": 131.68,
    "endTimeInSeconds": 132.37,
    "startFrame": 3950,
    "endFrame": 3971,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "pa",
    "startTimeInSeconds": 132.37,
    "endTimeInSeconds": 132.53,
    "startFrame": 3971,
    "endFrame": 3976,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "lang,",
    "startTimeInSeconds": 132.53,
    "endTimeInSeconds": 132.739,
    "startFrame": 3976,
    "endFrame": 3982,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "nakabihis",
    "startTimeInSeconds": 132.739,
    "endTimeInSeconds": 133.404,
    "startFrame": 3982,
    "endFrame": 4002,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "na",
    "startTimeInSeconds": 133.404,
    "endTimeInSeconds": 133.564,
    "startFrame": 4002,
    "endFrame": 4007,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "ako.\"",
    "startTimeInSeconds": 133.564,
    "endTimeInSeconds": 133.86,
    "startFrame": 4007,
    "endFrame": 4016,
    "speaker": "nena",
    "sceneId": "sh31_five_am"
  },
  {
    "word": "Kaya",
    "startTimeInSeconds": 134.24,
    "endTimeInSeconds": 134.6,
    "startFrame": 4027,
    "endFrame": 4038,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 134.6,
    "endTimeInSeconds": 134.808,
    "startFrame": 4038,
    "endFrame": 4044,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "aral",
    "startTimeInSeconds": 134.808,
    "endTimeInSeconds": 135.168,
    "startFrame": 4044,
    "endFrame": 4055,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 135.168,
    "endTimeInSeconds": 135.348,
    "startFrame": 4055,
    "endFrame": 4060,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "kwentong",
    "startTimeInSeconds": 135.348,
    "endTimeInSeconds": 135.817,
    "startFrame": 4060,
    "endFrame": 4075,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "ito,",
    "startTimeInSeconds": 135.817,
    "endTimeInSeconds": 136.15,
    "startFrame": 4075,
    "endFrame": 4084,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "huwag",
    "startTimeInSeconds": 136.56,
    "endTimeInSeconds": 136.884,
    "startFrame": 4097,
    "endFrame": 4107,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "na",
    "startTimeInSeconds": 136.884,
    "endTimeInSeconds": 137.035,
    "startFrame": 4107,
    "endFrame": 4111,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "huwag",
    "startTimeInSeconds": 137.035,
    "endTimeInSeconds": 137.359,
    "startFrame": 4111,
    "endFrame": 4121,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "mong",
    "startTimeInSeconds": 137.359,
    "endTimeInSeconds": 137.556,
    "startFrame": 4121,
    "endFrame": 4127,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "ikahiya",
    "startTimeInSeconds": 137.556,
    "endTimeInSeconds": 138.136,
    "startFrame": 4127,
    "endFrame": 4144,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 138.136,
    "endTimeInSeconds": 138.309,
    "startFrame": 4144,
    "endFrame": 4149,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 138.309,
    "endTimeInSeconds": 138.483,
    "startFrame": 4149,
    "endFrame": 4154,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "magulang",
    "startTimeInSeconds": 138.483,
    "endTimeInSeconds": 138.981,
    "startFrame": 4154,
    "endFrame": 4169,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "mo",
    "startTimeInSeconds": 138.981,
    "endTimeInSeconds": 139.131,
    "startFrame": 4169,
    "endFrame": 4174,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "dahil",
    "startTimeInSeconds": 139.131,
    "endTimeInSeconds": 139.456,
    "startFrame": 4174,
    "endFrame": 4184,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 139.456,
    "endTimeInSeconds": 139.606,
    "startFrame": 4184,
    "endFrame": 4188,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 139.606,
    "endTimeInSeconds": 140.104,
    "startFrame": 4188,
    "endFrame": 4203,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "kahirapan.",
    "startTimeInSeconds": 140.104,
    "endTimeInSeconds": 140.73,
    "startFrame": 4203,
    "endFrame": 4222,
    "speaker": "narrator",
    "sceneId": "sh32_moral_embrace"
  },
  {
    "word": "Dahil",
    "startTimeInSeconds": 141.04,
    "endTimeInSeconds": 141.393,
    "startFrame": 4231,
    "endFrame": 4242,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "habang",
    "startTimeInSeconds": 141.393,
    "endTimeInSeconds": 141.77,
    "startFrame": 4242,
    "endFrame": 4253,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "abala",
    "startTimeInSeconds": 141.77,
    "endTimeInSeconds": 142.237,
    "startFrame": 4253,
    "endFrame": 4267,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "kang",
    "startTimeInSeconds": 142.237,
    "endTimeInSeconds": 142.45,
    "startFrame": 4267,
    "endFrame": 4274,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "itago",
    "startTimeInSeconds": 142.45,
    "endTimeInSeconds": 142.917,
    "startFrame": 4274,
    "endFrame": 4288,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 142.917,
    "endTimeInSeconds": 143.081,
    "startFrame": 4288,
    "endFrame": 4292,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "mundo",
    "startTimeInSeconds": 143.081,
    "endTimeInSeconds": 143.434,
    "startFrame": 4292,
    "endFrame": 4303,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "kung",
    "startTimeInSeconds": 143.434,
    "endTimeInSeconds": 143.647,
    "startFrame": 4303,
    "endFrame": 4309,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "sino",
    "startTimeInSeconds": 143.647,
    "endTimeInSeconds": 143.975,
    "startFrame": 4309,
    "endFrame": 4319,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 143.975,
    "endTimeInSeconds": 144.164,
    "startFrame": 4319,
    "endFrame": 4325,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "nanay",
    "startTimeInSeconds": 144.164,
    "endTimeInSeconds": 144.516,
    "startFrame": 4325,
    "endFrame": 4335,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "mo,",
    "startTimeInSeconds": 144.516,
    "endTimeInSeconds": 144.68,
    "startFrame": 4335,
    "endFrame": 4340,
    "speaker": "narrator",
    "sceneId": "sh33_moral_pride"
  },
  {
    "word": "siya",
    "startTimeInSeconds": 144.97,
    "endTimeInSeconds": 145.3,
    "startFrame": 4349,
    "endFrame": 4359,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "naman,",
    "startTimeInSeconds": 145.3,
    "endTimeInSeconds": 145.656,
    "startFrame": 4359,
    "endFrame": 4370,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "buong",
    "startTimeInSeconds": 145.656,
    "endTimeInSeconds": 146.011,
    "startFrame": 4370,
    "endFrame": 4380,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "buhay",
    "startTimeInSeconds": 146.011,
    "endTimeInSeconds": 146.366,
    "startFrame": 4380,
    "endFrame": 4391,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 146.366,
    "endTimeInSeconds": 146.747,
    "startFrame": 4391,
    "endFrame": 4402,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "ipinagmamalaki",
    "startTimeInSeconds": 146.747,
    "endTimeInSeconds": 147.903,
    "startFrame": 4402,
    "endFrame": 4437,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 147.903,
    "endTimeInSeconds": 148.068,
    "startFrame": 4437,
    "endFrame": 4442,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "mundo",
    "startTimeInSeconds": 148.068,
    "endTimeInSeconds": 148.424,
    "startFrame": 4442,
    "endFrame": 4453,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "na",
    "startTimeInSeconds": 148.424,
    "endTimeInSeconds": 148.589,
    "startFrame": 4453,
    "endFrame": 4458,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "ikaw",
    "startTimeInSeconds": 148.589,
    "endTimeInSeconds": 148.919,
    "startFrame": 4458,
    "endFrame": 4468,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 148.919,
    "endTimeInSeconds": 149.109,
    "startFrame": 4468,
    "endFrame": 4473,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "anak",
    "startTimeInSeconds": 149.109,
    "endTimeInSeconds": 149.44,
    "startFrame": 4473,
    "endFrame": 4483,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  },
  {
    "word": "niya.",
    "startTimeInSeconds": 149.44,
    "endTimeInSeconds": 149.77,
    "startFrame": 4483,
    "endFrame": 4493,
    "speaker": "narrator",
    "sceneId": "sh34_moral_crane"
  }
],
};
