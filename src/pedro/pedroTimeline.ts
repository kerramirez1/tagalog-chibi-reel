export type PedroWorldId =
  | 'manila_street'
  | 'night_bedroom'
  | 'plaza_calendar'
  | 'colonial_map'
  | 'colonial_study'
  | 'calendar_hero'
  | 'kusina';

export type PedroMood =
  | 'morning'
  | 'morning_dim'
  | 'morning_cool'
  | 'morning_festive'
  | 'sepia_question'
  | 'night'
  | 'colonial'
  | 'colonial_warm'
  | 'kusina_warm'
  | 'kusina_dramatic'
  | 'kusina_punchline';

export interface PedroWordTimecode {
  word: string;
  startTimeInSeconds: number;
  endTimeInSeconds: number;
  startFrame: number;
  endFrame: number;
  speaker: 'narrator' | 'pedro' | 'rosa';
  sceneId: string;
}

export interface PedroShot {
  id: string;
  speaker: 'narrator' | 'pedro' | 'rosa';
  world: PedroWorldId;
  mood: PedroMood;
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
}

export interface PedroTimelineData {
  fps: number;
  durationSeconds: number;
  totalFrames: number;
  audioFile: string;
  shots: PedroShot[];
  wordTimecodes: PedroWordTimecode[];
}

export const PEDRO_TIMELINE: PedroTimelineData = {
  "fps": 30,
  "durationSeconds": 99.318,
  "totalFrames": 2980,
  "audioFile": "audio/pedro_mix.mp3",
  "shots": [
    {
      "id": "sh01_hook_sack",
      "speaker": "narrator",
      "world": "manila_street",
      "mood": "morning",
      "text": "Nangutang ang lalaking ito ng isang sakong bigas,",
      "startSec": 0.0,
      "endSec": 3.05,
      "startFrame": 0,
      "endFrame": 92
    },
    {
      "id": "sh02_hook_trick",
      "speaker": "narrator",
      "world": "manila_street",
      "mood": "morning_dim",
      "text": "at sinadyang piliin ang araw ng bayaran na alam niyang hindi kailanman darating.",
      "startSec": 3.05,
      "endSec": 8.3,
      "startFrame": 92,
      "endFrame": 249
    },
    {
      "id": "sh03_manila_wide",
      "speaker": "narrator",
      "world": "manila_street",
      "mood": "morning",
      "text": "Isang Lunes ng umaga sa Maynila,",
      "startSec": 8.3,
      "endSec": 10.85,
      "startFrame": 249,
      "endFrame": 326
    },
    {
      "id": "sh04_tindahan_arrive",
      "speaker": "narrator",
      "world": "manila_street",
      "mood": "morning",
      "text": "pumunta si Pedro sa tindahan ni Aling Rosa.",
      "startSec": 10.85,
      "endSec": 13.75,
      "startFrame": 326,
      "endFrame": 412
    },
    {
      "id": "sh05_pedro_ask_rice",
      "speaker": "pedro",
      "world": "manila_street",
      "mood": "morning",
      "text": "\"Aling Rosa, pautang naman po ng isang sakong bigas.",
      "startSec": 13.75,
      "endSec": 17.35,
      "startFrame": 412,
      "endFrame": 520
    },
    {
      "id": "sh06_pedro_dec31",
      "speaker": "pedro",
      "world": "manila_street",
      "mood": "morning",
      "text": "Magbabayad ako sa Disyembre 31.\"",
      "startSec": 17.35,
      "endSec": 19.95,
      "startFrame": 520,
      "endFrame": 598
    },
    {
      "id": "sh07_rosa_brow",
      "speaker": "narrator",
      "world": "manila_street",
      "mood": "morning_cool",
      "text": "Napataas ang kilay ng tindera.",
      "startSec": 19.95,
      "endSec": 22.55,
      "startFrame": 598,
      "endFrame": 676
    },
    {
      "id": "sh08_rosa_bukas",
      "speaker": "rosa",
      "world": "manila_street",
      "mood": "morning",
      "text": "\"Bukas na 'yun ah! 'Yung huli mong sinabing bukas,",
      "startSec": 22.55,
      "endSec": 25.55,
      "startFrame": 676,
      "endFrame": 766
    },
    {
      "id": "sh09_rosa_pasko",
      "speaker": "rosa",
      "world": "manila_street",
      "mood": "morning",
      "text": "inabot ng dalawang Pasko!\"",
      "startSec": 25.55,
      "endSec": 27.45,
      "startFrame": 766,
      "endFrame": 824
    },
    {
      "id": "sh10_pedro_smug",
      "speaker": "narrator",
      "world": "manila_street",
      "mood": "morning",
      "text": "Pero kumpiyansang ngumiti si Pedro.",
      "startSec": 27.45,
      "endSec": 29.95,
      "startFrame": 824,
      "endFrame": 898
    },
    {
      "id": "sh11_pedro_paper",
      "speaker": "pedro",
      "world": "manila_street",
      "mood": "morning",
      "text": "\"Isulat niyo pa po sa papel!\"",
      "startSec": 29.95,
      "endSec": 31.95,
      "startFrame": 898,
      "endFrame": 958
    },
    {
      "id": "sh12_rice_handover",
      "speaker": "narrator",
      "world": "manila_street",
      "mood": "morning",
      "text": "Kaya ibinigay sa kanya ang isang sakong bigas.",
      "startSec": 31.95,
      "endSec": 35.5,
      "startFrame": 958,
      "endFrame": 1065
    },
    {
      "id": "sh13_night_sleep",
      "speaker": "narrator",
      "world": "night_bedroom",
      "mood": "night",
      "text": "Pagdating ng gabi, mahimbing na natulog si Pedro.",
      "startSec": 35.5,
      "endSec": 39.35,
      "startFrame": 1065,
      "endFrame": 1180
    },
    {
      "id": "sh14_wake_town_shock",
      "speaker": "narrator",
      "world": "plaza_calendar",
      "mood": "morning",
      "text": "Pero nang magising siya kinabukasan, nagulat ang buong bayan.",
      "startSec": 39.35,
      "endSec": 43.75,
      "startFrame": 1180,
      "endFrame": 1312
    },
    {
      "id": "sh15_lunes_miyerkules",
      "speaker": "narrator",
      "world": "plaza_calendar",
      "mood": "morning",
      "text": "Mula sa araw ng Lunes, bigla na lang naging Miyerkules.",
      "startSec": 43.75,
      "endSec": 47.5,
      "startFrame": 1312,
      "endFrame": 1425
    },
    {
      "id": "sh16_bagong_taon",
      "speaker": "narrator",
      "world": "plaza_calendar",
      "mood": "morning_festive",
      "text": "At ang mas nakakapagtaka, Bagong Taon na agad!",
      "startSec": 47.5,
      "endSec": 51.2,
      "startFrame": 1425,
      "endFrame": 1536
    },
    {
      "id": "sh17_paano_question",
      "speaker": "narrator",
      "world": "plaza_calendar",
      "mood": "sepia_question",
      "text": "Pero paano nangyari 'yun?",
      "startSec": 51.2,
      "endSec": 53.6,
      "startFrame": 1536,
      "endFrame": 1608
    },
    {
      "id": "sh18_spanish_era",
      "speaker": "narrator",
      "world": "colonial_map",
      "mood": "colonial",
      "text": "Kasi, noong panahon ng mga Kastila,",
      "startSec": 53.6,
      "endSec": 56.38,
      "startFrame": 1608,
      "endFrame": 1691
    },
    {
      "id": "sh19_asia_dateline",
      "speaker": "narrator",
      "world": "colonial_map",
      "mood": "colonial",
      "text": "isang araw na nahuhuli ang kalendaryo ng Pilipinas sa mga karatig-bansa nito sa Asya.",
      "startSec": 56.38,
      "endSec": 62.0,
      "startFrame": 1691,
      "endFrame": 1860
    },
    {
      "id": "sh20_year_1844",
      "speaker": "narrator",
      "world": "colonial_study",
      "mood": "colonial_warm",
      "text": "Kaya noong taong 1844,",
      "startSec": 62.0,
      "endSec": 65.5,
      "startFrame": 1860,
      "endFrame": 1965
    },
    {
      "id": "sh21_governor_decree",
      "speaker": "narrator",
      "world": "colonial_study",
      "mood": "colonial_warm",
      "text": "iniutos ng Gobernador-Heneral na burahin ang isang buong araw sa kalendaryo ng Pilipinas.",
      "startSec": 65.5,
      "endSec": 71.55,
      "startFrame": 1965,
      "endFrame": 2146
    },
    {
      "id": "sh22_dec30_to_jan1",
      "speaker": "narrator",
      "world": "calendar_hero",
      "mood": "colonial_warm",
      "text": "Mula Disyembre 30, dumiretso agad sa Enero 1.",
      "startSec": 71.55,
      "endSec": 75.65,
      "startFrame": 2146,
      "endFrame": 2270
    },
    {
      "id": "sh23_never_came_celebr",
      "speaker": "narrator",
      "world": "kusina",
      "mood": "morning",
      "text": "Ibig sabihin, hindi kailanman dumating ang araw na ipinangakong bayaran ni Pedro!",
      "startSec": 75.65,
      "endSec": 81.3,
      "startFrame": 2270,
      "endFrame": 2439
    },
    {
      "id": "sh24_cooking_rice",
      "speaker": "narrator",
      "world": "kusina",
      "mood": "kusina_warm",
      "text": "Tuwang-tuwa siyang nagsaing ng kanyang inutang na bigas.",
      "startSec": 81.3,
      "endSec": 85.1,
      "startFrame": 2439,
      "endFrame": 2553
    },
    {
      "id": "sh25_knock_on_door",
      "speaker": "narrator",
      "world": "kusina",
      "mood": "kusina_warm",
      "text": "Pero bago pa man siya makasubo, may biglang kumatok sa pintuan.",
      "startSec": 85.1,
      "endSec": 89.2,
      "startFrame": 2553,
      "endFrame": 2676
    },
    {
      "id": "sh26_rosa_listahan",
      "speaker": "narrator",
      "world": "kusina",
      "mood": "kusina_dramatic",
      "text": "Si Aling Rosa, hawak ang kanyang listahan.",
      "startSec": 89.2,
      "endSec": 92.65,
      "startFrame": 2676,
      "endFrame": 2780
    },
    {
      "id": "sh27_rosa_petsa",
      "speaker": "rosa",
      "world": "kusina",
      "mood": "kusina_dramatic",
      "text": "\"Pedro, ang binura ng gobernador ay 'yung petsa.",
      "startSec": 92.65,
      "endSec": 96.26,
      "startFrame": 2780,
      "endFrame": 2888
    },
    {
      "id": "sh28_rosa_punchline",
      "speaker": "rosa",
      "world": "kusina",
      "mood": "kusina_punchline",
      "text": "'Yung utang mo, ako lang ang pwedeng magbura niyan!\"",
      "startSec": 96.26,
      "endSec": 99.318,
      "startFrame": 2888,
      "endFrame": 2980
    }
  ],
  "wordTimecodes": [
    {
      "word": "Nangutang",
      "startTimeInSeconds": 0.0,
      "endTimeInSeconds": 0.54,
      "startFrame": 0,
      "endFrame": 16,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 0.54,
      "endTimeInSeconds": 0.74,
      "startFrame": 16,
      "endFrame": 22,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "lalaking",
      "startTimeInSeconds": 0.74,
      "endTimeInSeconds": 1.14,
      "startFrame": 22,
      "endFrame": 34,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "ito",
      "startTimeInSeconds": 1.14,
      "endTimeInSeconds": 1.52,
      "startFrame": 34,
      "endFrame": 46,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 1.52,
      "endTimeInSeconds": 1.64,
      "startFrame": 46,
      "endFrame": 49,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "isang",
      "startTimeInSeconds": 1.64,
      "endTimeInSeconds": 1.94,
      "startFrame": 49,
      "endFrame": 58,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "sakong",
      "startTimeInSeconds": 1.94,
      "endTimeInSeconds": 2.36,
      "startFrame": 58,
      "endFrame": 71,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "bigas,",
      "startTimeInSeconds": 2.36,
      "endTimeInSeconds": 2.88,
      "startFrame": 71,
      "endFrame": 86,
      "speaker": "narrator",
      "sceneId": "sh01_hook_sack"
    },
    {
      "word": "at",
      "startTimeInSeconds": 3.257,
      "endTimeInSeconds": 3.36,
      "startFrame": 98,
      "endFrame": 101,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "sinadyang",
      "startTimeInSeconds": 3.36,
      "endTimeInSeconds": 3.78,
      "startFrame": 101,
      "endFrame": 113,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "piliin",
      "startTimeInSeconds": 3.78,
      "endTimeInSeconds": 4.34,
      "startFrame": 113,
      "endFrame": 130,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 4.34,
      "endTimeInSeconds": 4.46,
      "startFrame": 130,
      "endFrame": 134,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "araw",
      "startTimeInSeconds": 4.46,
      "endTimeInSeconds": 4.84,
      "startFrame": 134,
      "endFrame": 145,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 4.84,
      "endTimeInSeconds": 4.96,
      "startFrame": 145,
      "endFrame": 149,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "bayaran",
      "startTimeInSeconds": 4.96,
      "endTimeInSeconds": 5.44,
      "startFrame": 149,
      "endFrame": 163,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "na",
      "startTimeInSeconds": 5.44,
      "endTimeInSeconds": 5.86,
      "startFrame": 163,
      "endFrame": 176,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "alam",
      "startTimeInSeconds": 5.86,
      "endTimeInSeconds": 6.1,
      "startFrame": 176,
      "endFrame": 183,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "niyang",
      "startTimeInSeconds": 6.1,
      "endTimeInSeconds": 6.28,
      "startFrame": 183,
      "endFrame": 188,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "hindi",
      "startTimeInSeconds": 6.28,
      "endTimeInSeconds": 6.72,
      "startFrame": 188,
      "endFrame": 202,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "kailanman",
      "startTimeInSeconds": 6.72,
      "endTimeInSeconds": 7.28,
      "startFrame": 202,
      "endFrame": 218,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "darating.",
      "startTimeInSeconds": 7.28,
      "endTimeInSeconds": 7.8,
      "startFrame": 218,
      "endFrame": 234,
      "speaker": "narrator",
      "sceneId": "sh02_hook_trick"
    },
    {
      "word": "Isang",
      "startTimeInSeconds": 8.819,
      "endTimeInSeconds": 9.08,
      "startFrame": 265,
      "endFrame": 272,
      "speaker": "narrator",
      "sceneId": "sh03_manila_wide"
    },
    {
      "word": "Lunes",
      "startTimeInSeconds": 9.08,
      "endTimeInSeconds": 9.38,
      "startFrame": 272,
      "endFrame": 281,
      "speaker": "narrator",
      "sceneId": "sh03_manila_wide"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 9.38,
      "endTimeInSeconds": 9.58,
      "startFrame": 281,
      "endFrame": 287,
      "speaker": "narrator",
      "sceneId": "sh03_manila_wide"
    },
    {
      "word": "umaga",
      "startTimeInSeconds": 9.58,
      "endTimeInSeconds": 9.98,
      "startFrame": 287,
      "endFrame": 299,
      "speaker": "narrator",
      "sceneId": "sh03_manila_wide"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 9.98,
      "endTimeInSeconds": 10.16,
      "startFrame": 299,
      "endFrame": 305,
      "speaker": "narrator",
      "sceneId": "sh03_manila_wide"
    },
    {
      "word": "Maynila,",
      "startTimeInSeconds": 10.16,
      "endTimeInSeconds": 10.62,
      "startFrame": 305,
      "endFrame": 319,
      "speaker": "narrator",
      "sceneId": "sh03_manila_wide"
    },
    {
      "word": "pumunta",
      "startTimeInSeconds": 11.137,
      "endTimeInSeconds": 11.42,
      "startFrame": 334,
      "endFrame": 343,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "si",
      "startTimeInSeconds": 11.42,
      "endTimeInSeconds": 11.62,
      "startFrame": 343,
      "endFrame": 349,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "Pedro",
      "startTimeInSeconds": 11.62,
      "endTimeInSeconds": 11.92,
      "startFrame": 349,
      "endFrame": 358,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 11.92,
      "endTimeInSeconds": 12.18,
      "startFrame": 358,
      "endFrame": 365,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "tindahan",
      "startTimeInSeconds": 12.18,
      "endTimeInSeconds": 12.6,
      "startFrame": 365,
      "endFrame": 378,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "ni",
      "startTimeInSeconds": 12.6,
      "endTimeInSeconds": 12.78,
      "startFrame": 378,
      "endFrame": 383,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "Aling",
      "startTimeInSeconds": 12.78,
      "endTimeInSeconds": 13.08,
      "startFrame": 383,
      "endFrame": 392,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "Rosa.",
      "startTimeInSeconds": 13.08,
      "endTimeInSeconds": 13.32,
      "startFrame": 392,
      "endFrame": 400,
      "speaker": "narrator",
      "sceneId": "sh04_tindahan_arrive"
    },
    {
      "word": "\"Aling",
      "startTimeInSeconds": 14.155,
      "endTimeInSeconds": 14.36,
      "startFrame": 425,
      "endFrame": 431,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "Rosa,",
      "startTimeInSeconds": 14.36,
      "endTimeInSeconds": 14.62,
      "startFrame": 431,
      "endFrame": 439,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "pautang",
      "startTimeInSeconds": 15.226,
      "endTimeInSeconds": 15.58,
      "startFrame": 457,
      "endFrame": 467,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "naman",
      "startTimeInSeconds": 15.58,
      "endTimeInSeconds": 15.8,
      "startFrame": 467,
      "endFrame": 474,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "po",
      "startTimeInSeconds": 15.8,
      "endTimeInSeconds": 15.96,
      "startFrame": 474,
      "endFrame": 479,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 15.96,
      "endTimeInSeconds": 16.1,
      "startFrame": 479,
      "endFrame": 483,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "isang",
      "startTimeInSeconds": 16.1,
      "endTimeInSeconds": 16.34,
      "startFrame": 483,
      "endFrame": 490,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "sakong",
      "startTimeInSeconds": 16.34,
      "endTimeInSeconds": 16.68,
      "startFrame": 490,
      "endFrame": 500,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "bigas.",
      "startTimeInSeconds": 16.68,
      "endTimeInSeconds": 17.16,
      "startFrame": 500,
      "endFrame": 515,
      "speaker": "pedro",
      "sceneId": "sh05_pedro_ask_rice"
    },
    {
      "word": "Magbabayad",
      "startTimeInSeconds": 17.596,
      "endTimeInSeconds": 18.12,
      "startFrame": 528,
      "endFrame": 544,
      "speaker": "pedro",
      "sceneId": "sh06_pedro_dec31"
    },
    {
      "word": "ako",
      "startTimeInSeconds": 18.12,
      "endTimeInSeconds": 18.24,
      "startFrame": 544,
      "endFrame": 547,
      "speaker": "pedro",
      "sceneId": "sh06_pedro_dec31"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 18.24,
      "endTimeInSeconds": 18.38,
      "startFrame": 547,
      "endFrame": 551,
      "speaker": "pedro",
      "sceneId": "sh06_pedro_dec31"
    },
    {
      "word": "Disyembre",
      "startTimeInSeconds": 18.38,
      "endTimeInSeconds": 18.84,
      "startFrame": 551,
      "endFrame": 565,
      "speaker": "pedro",
      "sceneId": "sh06_pedro_dec31"
    },
    {
      "word": "31.\"",
      "startTimeInSeconds": 18.84,
      "endTimeInSeconds": 19.36,
      "startFrame": 565,
      "endFrame": 581,
      "speaker": "pedro",
      "sceneId": "sh06_pedro_dec31"
    },
    {
      "word": "Napataas",
      "startTimeInSeconds": 20.497,
      "endTimeInSeconds": 21.08,
      "startFrame": 615,
      "endFrame": 632,
      "speaker": "narrator",
      "sceneId": "sh07_rosa_brow"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 21.08,
      "endTimeInSeconds": 21.2,
      "startFrame": 632,
      "endFrame": 636,
      "speaker": "narrator",
      "sceneId": "sh07_rosa_brow"
    },
    {
      "word": "kilay",
      "startTimeInSeconds": 21.2,
      "endTimeInSeconds": 21.58,
      "startFrame": 636,
      "endFrame": 647,
      "speaker": "narrator",
      "sceneId": "sh07_rosa_brow"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 21.58,
      "endTimeInSeconds": 21.7,
      "startFrame": 647,
      "endFrame": 651,
      "speaker": "narrator",
      "sceneId": "sh07_rosa_brow"
    },
    {
      "word": "tindera.",
      "startTimeInSeconds": 21.7,
      "endTimeInSeconds": 22.24,
      "startFrame": 651,
      "endFrame": 667,
      "speaker": "narrator",
      "sceneId": "sh07_rosa_brow"
    },
    {
      "word": "\"Bukas",
      "startTimeInSeconds": 22.801,
      "endTimeInSeconds": 23.22,
      "startFrame": 684,
      "endFrame": 697,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "na",
      "startTimeInSeconds": 23.22,
      "endTimeInSeconds": 23.42,
      "startFrame": 697,
      "endFrame": 703,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "'yun",
      "startTimeInSeconds": 23.42,
      "endTimeInSeconds": 23.52,
      "startFrame": 703,
      "endFrame": 706,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "ah!",
      "startTimeInSeconds": 23.52,
      "endTimeInSeconds": 23.734,
      "startFrame": 706,
      "endFrame": 712,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "'Yung",
      "startTimeInSeconds": 24.12,
      "endTimeInSeconds": 24.24,
      "startFrame": 724,
      "endFrame": 727,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "huli",
      "startTimeInSeconds": 24.24,
      "endTimeInSeconds": 24.4,
      "startFrame": 727,
      "endFrame": 732,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "mong",
      "startTimeInSeconds": 24.4,
      "endTimeInSeconds": 24.56,
      "startFrame": 732,
      "endFrame": 737,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "sinabing",
      "startTimeInSeconds": 24.56,
      "endTimeInSeconds": 25.0,
      "startFrame": 737,
      "endFrame": 750,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "bukas,",
      "startTimeInSeconds": 25.0,
      "endTimeInSeconds": 25.46,
      "startFrame": 750,
      "endFrame": 764,
      "speaker": "rosa",
      "sceneId": "sh08_rosa_bukas"
    },
    {
      "word": "inabot",
      "startTimeInSeconds": 25.7,
      "endTimeInSeconds": 26.14,
      "startFrame": 771,
      "endFrame": 784,
      "speaker": "rosa",
      "sceneId": "sh09_rosa_pasko"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 26.14,
      "endTimeInSeconds": 26.24,
      "startFrame": 784,
      "endFrame": 787,
      "speaker": "rosa",
      "sceneId": "sh09_rosa_pasko"
    },
    {
      "word": "dalawang",
      "startTimeInSeconds": 26.24,
      "endTimeInSeconds": 26.64,
      "startFrame": 787,
      "endFrame": 799,
      "speaker": "rosa",
      "sceneId": "sh09_rosa_pasko"
    },
    {
      "word": "Pasko!\"",
      "startTimeInSeconds": 26.64,
      "endTimeInSeconds": 27.1,
      "startFrame": 799,
      "endFrame": 813,
      "speaker": "rosa",
      "sceneId": "sh09_rosa_pasko"
    },
    {
      "word": "Pero",
      "startTimeInSeconds": 27.836,
      "endTimeInSeconds": 28.0,
      "startFrame": 835,
      "endFrame": 840,
      "speaker": "narrator",
      "sceneId": "sh10_pedro_smug"
    },
    {
      "word": "kumpiyansang",
      "startTimeInSeconds": 28.0,
      "endTimeInSeconds": 28.78,
      "startFrame": 840,
      "endFrame": 863,
      "speaker": "narrator",
      "sceneId": "sh10_pedro_smug"
    },
    {
      "word": "ngumiti",
      "startTimeInSeconds": 28.78,
      "endTimeInSeconds": 29.12,
      "startFrame": 863,
      "endFrame": 874,
      "speaker": "narrator",
      "sceneId": "sh10_pedro_smug"
    },
    {
      "word": "si",
      "startTimeInSeconds": 29.12,
      "endTimeInSeconds": 29.36,
      "startFrame": 874,
      "endFrame": 881,
      "speaker": "narrator",
      "sceneId": "sh10_pedro_smug"
    },
    {
      "word": "Pedro.",
      "startTimeInSeconds": 29.36,
      "endTimeInSeconds": 29.68,
      "startFrame": 881,
      "endFrame": 890,
      "speaker": "narrator",
      "sceneId": "sh10_pedro_smug"
    },
    {
      "word": "\"Isulat",
      "startTimeInSeconds": 30.26,
      "endTimeInSeconds": 30.66,
      "startFrame": 908,
      "endFrame": 920,
      "speaker": "pedro",
      "sceneId": "sh11_pedro_paper"
    },
    {
      "word": "niyo",
      "startTimeInSeconds": 30.66,
      "endTimeInSeconds": 30.78,
      "startFrame": 920,
      "endFrame": 923,
      "speaker": "pedro",
      "sceneId": "sh11_pedro_paper"
    },
    {
      "word": "pa",
      "startTimeInSeconds": 30.78,
      "endTimeInSeconds": 30.92,
      "startFrame": 923,
      "endFrame": 928,
      "speaker": "pedro",
      "sceneId": "sh11_pedro_paper"
    },
    {
      "word": "po",
      "startTimeInSeconds": 30.92,
      "endTimeInSeconds": 31.02,
      "startFrame": 928,
      "endFrame": 931,
      "speaker": "pedro",
      "sceneId": "sh11_pedro_paper"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 31.02,
      "endTimeInSeconds": 31.14,
      "startFrame": 931,
      "endFrame": 934,
      "speaker": "pedro",
      "sceneId": "sh11_pedro_paper"
    },
    {
      "word": "papel!\"",
      "startTimeInSeconds": 31.14,
      "endTimeInSeconds": 31.62,
      "startFrame": 934,
      "endFrame": 949,
      "speaker": "pedro",
      "sceneId": "sh11_pedro_paper"
    },
    {
      "word": "Kaya",
      "startTimeInSeconds": 32.25,
      "endTimeInSeconds": 32.46,
      "startFrame": 968,
      "endFrame": 974,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "ibinigay",
      "startTimeInSeconds": 32.46,
      "endTimeInSeconds": 32.96,
      "startFrame": 974,
      "endFrame": 989,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 32.96,
      "endTimeInSeconds": 33.14,
      "startFrame": 989,
      "endFrame": 994,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "kanya",
      "startTimeInSeconds": 33.14,
      "endTimeInSeconds": 33.46,
      "startFrame": 994,
      "endFrame": 1004,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 33.46,
      "endTimeInSeconds": 33.8,
      "startFrame": 1004,
      "endFrame": 1014,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "isang",
      "startTimeInSeconds": 33.8,
      "endTimeInSeconds": 34.08,
      "startFrame": 1014,
      "endFrame": 1022,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "sakong",
      "startTimeInSeconds": 34.08,
      "endTimeInSeconds": 34.5,
      "startFrame": 1022,
      "endFrame": 1035,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "bigas.",
      "startTimeInSeconds": 34.5,
      "endTimeInSeconds": 34.98,
      "startFrame": 1035,
      "endFrame": 1049,
      "speaker": "narrator",
      "sceneId": "sh12_rice_handover"
    },
    {
      "word": "Pagdating",
      "startTimeInSeconds": 36.005,
      "endTimeInSeconds": 36.34,
      "startFrame": 1080,
      "endFrame": 1090,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 36.34,
      "endTimeInSeconds": 36.56,
      "startFrame": 1090,
      "endFrame": 1097,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "gabi,",
      "startTimeInSeconds": 36.56,
      "endTimeInSeconds": 36.9,
      "startFrame": 1097,
      "endFrame": 1107,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "mahimbing",
      "startTimeInSeconds": 37.3,
      "endTimeInSeconds": 37.82,
      "startFrame": 1119,
      "endFrame": 1135,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "na",
      "startTimeInSeconds": 37.82,
      "endTimeInSeconds": 38.0,
      "startFrame": 1135,
      "endFrame": 1140,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "natulog",
      "startTimeInSeconds": 38.0,
      "endTimeInSeconds": 38.46,
      "startFrame": 1140,
      "endFrame": 1154,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "si",
      "startTimeInSeconds": 38.46,
      "endTimeInSeconds": 38.58,
      "startFrame": 1154,
      "endFrame": 1157,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "Pedro.",
      "startTimeInSeconds": 38.58,
      "endTimeInSeconds": 38.96,
      "startFrame": 1157,
      "endFrame": 1169,
      "speaker": "narrator",
      "sceneId": "sh13_night_sleep"
    },
    {
      "word": "Pero",
      "startTimeInSeconds": 39.677,
      "endTimeInSeconds": 39.84,
      "startFrame": 1190,
      "endFrame": 1195,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "nang",
      "startTimeInSeconds": 39.84,
      "endTimeInSeconds": 40.02,
      "startFrame": 1195,
      "endFrame": 1201,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "magising",
      "startTimeInSeconds": 40.02,
      "endTimeInSeconds": 40.48,
      "startFrame": 1201,
      "endFrame": 1214,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "siya",
      "startTimeInSeconds": 40.48,
      "endTimeInSeconds": 40.66,
      "startFrame": 1214,
      "endFrame": 1220,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "kinabukasan,",
      "startTimeInSeconds": 40.66,
      "endTimeInSeconds": 41.4,
      "startFrame": 1220,
      "endFrame": 1242,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "nagulat",
      "startTimeInSeconds": 41.857,
      "endTimeInSeconds": 42.38,
      "startFrame": 1256,
      "endFrame": 1271,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 42.38,
      "endTimeInSeconds": 42.58,
      "startFrame": 1271,
      "endFrame": 1277,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "buong",
      "startTimeInSeconds": 42.58,
      "endTimeInSeconds": 42.9,
      "startFrame": 1277,
      "endFrame": 1287,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "bayan.",
      "startTimeInSeconds": 42.9,
      "endTimeInSeconds": 43.42,
      "startFrame": 1287,
      "endFrame": 1303,
      "speaker": "narrator",
      "sceneId": "sh14_wake_town_shock"
    },
    {
      "word": "Mula",
      "startTimeInSeconds": 43.969,
      "endTimeInSeconds": 44.22,
      "startFrame": 1319,
      "endFrame": 1327,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 44.22,
      "endTimeInSeconds": 44.42,
      "startFrame": 1327,
      "endFrame": 1333,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "araw",
      "startTimeInSeconds": 44.42,
      "endTimeInSeconds": 44.72,
      "startFrame": 1333,
      "endFrame": 1342,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 44.72,
      "endTimeInSeconds": 44.86,
      "startFrame": 1342,
      "endFrame": 1346,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "Lunes,",
      "startTimeInSeconds": 44.86,
      "endTimeInSeconds": 45.24,
      "startFrame": 1346,
      "endFrame": 1357,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "bigla",
      "startTimeInSeconds": 45.696,
      "endTimeInSeconds": 45.96,
      "startFrame": 1371,
      "endFrame": 1379,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "na",
      "startTimeInSeconds": 45.96,
      "endTimeInSeconds": 46.12,
      "startFrame": 1379,
      "endFrame": 1384,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "lang",
      "startTimeInSeconds": 46.12,
      "endTimeInSeconds": 46.3,
      "startFrame": 1384,
      "endFrame": 1389,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "naging",
      "startTimeInSeconds": 46.3,
      "endTimeInSeconds": 46.5,
      "startFrame": 1389,
      "endFrame": 1395,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "Miyerkules.",
      "startTimeInSeconds": 46.5,
      "endTimeInSeconds": 47.16,
      "startFrame": 1395,
      "endFrame": 1415,
      "speaker": "narrator",
      "sceneId": "sh15_lunes_miyerkules"
    },
    {
      "word": "At",
      "startTimeInSeconds": 47.848,
      "endTimeInSeconds": 47.96,
      "startFrame": 1435,
      "endFrame": 1439,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 47.96,
      "endTimeInSeconds": 48.1,
      "startFrame": 1439,
      "endFrame": 1443,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "mas",
      "startTimeInSeconds": 48.1,
      "endTimeInSeconds": 48.34,
      "startFrame": 1443,
      "endFrame": 1450,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "nakakapagtaka,",
      "startTimeInSeconds": 48.34,
      "endTimeInSeconds": 49.16,
      "startFrame": 1450,
      "endFrame": 1475,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "Bagong",
      "startTimeInSeconds": 49.663,
      "endTimeInSeconds": 50.12,
      "startFrame": 1490,
      "endFrame": 1504,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "Taon",
      "startTimeInSeconds": 50.12,
      "endTimeInSeconds": 50.42,
      "startFrame": 1504,
      "endFrame": 1513,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "na",
      "startTimeInSeconds": 50.42,
      "endTimeInSeconds": 50.5,
      "startFrame": 1513,
      "endFrame": 1515,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "agad!",
      "startTimeInSeconds": 50.5,
      "endTimeInSeconds": 50.88,
      "startFrame": 1515,
      "endFrame": 1526,
      "speaker": "narrator",
      "sceneId": "sh16_bagong_taon"
    },
    {
      "word": "Pero",
      "startTimeInSeconds": 51.575,
      "endTimeInSeconds": 51.78,
      "startFrame": 1547,
      "endFrame": 1553,
      "speaker": "narrator",
      "sceneId": "sh17_paano_question"
    },
    {
      "word": "paano",
      "startTimeInSeconds": 51.78,
      "endTimeInSeconds": 52.42,
      "startFrame": 1553,
      "endFrame": 1573,
      "speaker": "narrator",
      "sceneId": "sh17_paano_question"
    },
    {
      "word": "nangyari",
      "startTimeInSeconds": 52.42,
      "endTimeInSeconds": 52.8,
      "startFrame": 1573,
      "endFrame": 1584,
      "speaker": "narrator",
      "sceneId": "sh17_paano_question"
    },
    {
      "word": "'yun?",
      "startTimeInSeconds": 52.8,
      "endTimeInSeconds": 53.06,
      "startFrame": 1584,
      "endFrame": 1592,
      "speaker": "narrator",
      "sceneId": "sh17_paano_question"
    },
    {
      "word": "Kasi,",
      "startTimeInSeconds": 54.083,
      "endTimeInSeconds": 54.36,
      "startFrame": 1622,
      "endFrame": 1631,
      "speaker": "narrator",
      "sceneId": "sh18_spanish_era"
    },
    {
      "word": "noong",
      "startTimeInSeconds": 54.76,
      "endTimeInSeconds": 54.92,
      "startFrame": 1643,
      "endFrame": 1648,
      "speaker": "narrator",
      "sceneId": "sh18_spanish_era"
    },
    {
      "word": "panahon",
      "startTimeInSeconds": 54.92,
      "endTimeInSeconds": 55.28,
      "startFrame": 1648,
      "endFrame": 1658,
      "speaker": "narrator",
      "sceneId": "sh18_spanish_era"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 55.28,
      "endTimeInSeconds": 55.42,
      "startFrame": 1658,
      "endFrame": 1663,
      "speaker": "narrator",
      "sceneId": "sh18_spanish_era"
    },
    {
      "word": "mga",
      "startTimeInSeconds": 55.42,
      "endTimeInSeconds": 55.58,
      "startFrame": 1663,
      "endFrame": 1667,
      "speaker": "narrator",
      "sceneId": "sh18_spanish_era"
    },
    {
      "word": "Kastila,",
      "startTimeInSeconds": 55.58,
      "endTimeInSeconds": 56.16,
      "startFrame": 1667,
      "endFrame": 1685,
      "speaker": "narrator",
      "sceneId": "sh18_spanish_era"
    },
    {
      "word": "isang",
      "startTimeInSeconds": 56.6,
      "endTimeInSeconds": 56.84,
      "startFrame": 1698,
      "endFrame": 1705,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "araw",
      "startTimeInSeconds": 56.84,
      "endTimeInSeconds": 57.28,
      "startFrame": 1705,
      "endFrame": 1718,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "na",
      "startTimeInSeconds": 57.28,
      "endTimeInSeconds": 57.4,
      "startFrame": 1718,
      "endFrame": 1722,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "nahuhuli",
      "startTimeInSeconds": 57.4,
      "endTimeInSeconds": 57.94,
      "startFrame": 1722,
      "endFrame": 1738,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 57.94,
      "endTimeInSeconds": 58.12,
      "startFrame": 1738,
      "endFrame": 1744,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "kalendaryo",
      "startTimeInSeconds": 58.12,
      "endTimeInSeconds": 58.66,
      "startFrame": 1744,
      "endFrame": 1760,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 58.66,
      "endTimeInSeconds": 58.8,
      "startFrame": 1760,
      "endFrame": 1764,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "Pilipinas",
      "startTimeInSeconds": 58.8,
      "endTimeInSeconds": 59.4,
      "startFrame": 1764,
      "endFrame": 1782,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 59.4,
      "endTimeInSeconds": 59.84,
      "startFrame": 1782,
      "endFrame": 1795,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "mga",
      "startTimeInSeconds": 59.84,
      "endTimeInSeconds": 60.02,
      "startFrame": 1795,
      "endFrame": 1801,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "karatig-bansa",
      "startTimeInSeconds": 60.02,
      "endTimeInSeconds": 60.86,
      "startFrame": 1801,
      "endFrame": 1826,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "nito",
      "startTimeInSeconds": 60.86,
      "endTimeInSeconds": 61.18,
      "startFrame": 1826,
      "endFrame": 1835,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 61.18,
      "endTimeInSeconds": 61.38,
      "startFrame": 1835,
      "endFrame": 1841,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "Asya.",
      "startTimeInSeconds": 61.38,
      "endTimeInSeconds": 61.68,
      "startFrame": 1841,
      "endFrame": 1850,
      "speaker": "narrator",
      "sceneId": "sh19_asia_dateline"
    },
    {
      "word": "Kaya",
      "startTimeInSeconds": 62.325,
      "endTimeInSeconds": 62.48,
      "startFrame": 1870,
      "endFrame": 1874,
      "speaker": "narrator",
      "sceneId": "sh20_year_1844"
    },
    {
      "word": "noong",
      "startTimeInSeconds": 62.48,
      "endTimeInSeconds": 62.82,
      "startFrame": 1874,
      "endFrame": 1885,
      "speaker": "narrator",
      "sceneId": "sh20_year_1844"
    },
    {
      "word": "taong",
      "startTimeInSeconds": 62.82,
      "endTimeInSeconds": 63.12,
      "startFrame": 1885,
      "endFrame": 1894,
      "speaker": "narrator",
      "sceneId": "sh20_year_1844"
    },
    {
      "word": "1844,",
      "startTimeInSeconds": 63.12,
      "endTimeInSeconds": 65.351,
      "startFrame": 1894,
      "endFrame": 1961,
      "speaker": "narrator",
      "sceneId": "sh20_year_1844"
    },
    {
      "word": "iniutos",
      "startTimeInSeconds": 65.687,
      "endTimeInSeconds": 66.16,
      "startFrame": 1971,
      "endFrame": 1985,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 66.16,
      "endTimeInSeconds": 66.4,
      "startFrame": 1985,
      "endFrame": 1992,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "Gobernador-Heneral",
      "startTimeInSeconds": 66.4,
      "endTimeInSeconds": 67.52,
      "startFrame": 1992,
      "endFrame": 2026,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "na",
      "startTimeInSeconds": 67.52,
      "endTimeInSeconds": 67.88,
      "startFrame": 2026,
      "endFrame": 2036,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "burahin",
      "startTimeInSeconds": 67.88,
      "endTimeInSeconds": 68.44,
      "startFrame": 2036,
      "endFrame": 2053,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 68.44,
      "endTimeInSeconds": 68.56,
      "startFrame": 2053,
      "endFrame": 2057,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "isang",
      "startTimeInSeconds": 68.56,
      "endTimeInSeconds": 68.86,
      "startFrame": 2057,
      "endFrame": 2066,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "buong",
      "startTimeInSeconds": 68.86,
      "endTimeInSeconds": 69.28,
      "startFrame": 2066,
      "endFrame": 2078,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "araw",
      "startTimeInSeconds": 69.28,
      "endTimeInSeconds": 69.74,
      "startFrame": 2078,
      "endFrame": 2092,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 69.74,
      "endTimeInSeconds": 69.9,
      "startFrame": 2092,
      "endFrame": 2097,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "kalendaryo",
      "startTimeInSeconds": 69.9,
      "endTimeInSeconds": 70.44,
      "startFrame": 2097,
      "endFrame": 2113,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 70.44,
      "endTimeInSeconds": 70.56,
      "startFrame": 2113,
      "endFrame": 2117,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "Pilipinas.",
      "startTimeInSeconds": 70.56,
      "endTimeInSeconds": 71.16,
      "startFrame": 2117,
      "endFrame": 2135,
      "speaker": "narrator",
      "sceneId": "sh21_governor_decree"
    },
    {
      "word": "Mula",
      "startTimeInSeconds": 71.884,
      "endTimeInSeconds": 72.1,
      "startFrame": 2157,
      "endFrame": 2163,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "Disyembre",
      "startTimeInSeconds": 72.1,
      "endTimeInSeconds": 72.4,
      "startFrame": 2163,
      "endFrame": 2172,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "30,",
      "startTimeInSeconds": 72.4,
      "endTimeInSeconds": 73.08,
      "startFrame": 2172,
      "endFrame": 2192,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "dumiretso",
      "startTimeInSeconds": 73.58,
      "endTimeInSeconds": 74.18,
      "startFrame": 2207,
      "endFrame": 2225,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "agad",
      "startTimeInSeconds": 74.18,
      "endTimeInSeconds": 74.48,
      "startFrame": 2225,
      "endFrame": 2234,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 74.48,
      "endTimeInSeconds": 74.66,
      "startFrame": 2234,
      "endFrame": 2240,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "Enero",
      "startTimeInSeconds": 74.66,
      "endTimeInSeconds": 75.14,
      "startFrame": 2240,
      "endFrame": 2254,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "1.",
      "startTimeInSeconds": 75.14,
      "endTimeInSeconds": 75.32,
      "startFrame": 2254,
      "endFrame": 2260,
      "speaker": "narrator",
      "sceneId": "sh22_dec30_to_jan1"
    },
    {
      "word": "Ibig",
      "startTimeInSeconds": 75.977,
      "endTimeInSeconds": 76.2,
      "startFrame": 2279,
      "endFrame": 2286,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "sabihin,",
      "startTimeInSeconds": 76.2,
      "endTimeInSeconds": 76.66,
      "startFrame": 2286,
      "endFrame": 2300,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "hindi",
      "startTimeInSeconds": 77.16,
      "endTimeInSeconds": 77.46,
      "startFrame": 2315,
      "endFrame": 2324,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "kailanman",
      "startTimeInSeconds": 77.46,
      "endTimeInSeconds": 78.04,
      "startFrame": 2324,
      "endFrame": 2341,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "dumating",
      "startTimeInSeconds": 78.04,
      "endTimeInSeconds": 78.38,
      "startFrame": 2341,
      "endFrame": 2351,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 78.38,
      "endTimeInSeconds": 78.58,
      "startFrame": 2351,
      "endFrame": 2357,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "araw",
      "startTimeInSeconds": 78.58,
      "endTimeInSeconds": 78.98,
      "startFrame": 2357,
      "endFrame": 2369,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "na",
      "startTimeInSeconds": 78.98,
      "endTimeInSeconds": 79.1,
      "startFrame": 2369,
      "endFrame": 2373,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "ipinangakong",
      "startTimeInSeconds": 79.1,
      "endTimeInSeconds": 79.78,
      "startFrame": 2373,
      "endFrame": 2393,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "bayaran",
      "startTimeInSeconds": 79.78,
      "endTimeInSeconds": 80.2,
      "startFrame": 2393,
      "endFrame": 2406,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "ni",
      "startTimeInSeconds": 80.2,
      "endTimeInSeconds": 80.36,
      "startFrame": 2406,
      "endFrame": 2411,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "Pedro!",
      "startTimeInSeconds": 80.36,
      "endTimeInSeconds": 80.68,
      "startFrame": 2411,
      "endFrame": 2420,
      "speaker": "narrator",
      "sceneId": "sh23_never_came_celebr"
    },
    {
      "word": "Tuwang-tuwa",
      "startTimeInSeconds": 81.93,
      "endTimeInSeconds": 82.62,
      "startFrame": 2458,
      "endFrame": 2479,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "siyang",
      "startTimeInSeconds": 82.62,
      "endTimeInSeconds": 82.78,
      "startFrame": 2479,
      "endFrame": 2483,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "nagsaing",
      "startTimeInSeconds": 82.78,
      "endTimeInSeconds": 83.38,
      "startFrame": 2483,
      "endFrame": 2501,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 83.38,
      "endTimeInSeconds": 83.5,
      "startFrame": 2501,
      "endFrame": 2505,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "kanyang",
      "startTimeInSeconds": 83.5,
      "endTimeInSeconds": 83.84,
      "startFrame": 2505,
      "endFrame": 2515,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "inutang",
      "startTimeInSeconds": 83.84,
      "endTimeInSeconds": 84.26,
      "startFrame": 2515,
      "endFrame": 2528,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "na",
      "startTimeInSeconds": 84.26,
      "endTimeInSeconds": 84.36,
      "startFrame": 2528,
      "endFrame": 2531,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "bigas.",
      "startTimeInSeconds": 84.36,
      "endTimeInSeconds": 84.78,
      "startFrame": 2531,
      "endFrame": 2543,
      "speaker": "narrator",
      "sceneId": "sh24_cooking_rice"
    },
    {
      "word": "Pero",
      "startTimeInSeconds": 85.375,
      "endTimeInSeconds": 85.54,
      "startFrame": 2561,
      "endFrame": 2566,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "bago",
      "startTimeInSeconds": 85.54,
      "endTimeInSeconds": 85.9,
      "startFrame": 2566,
      "endFrame": 2577,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "pa",
      "startTimeInSeconds": 85.9,
      "endTimeInSeconds": 86.02,
      "startFrame": 2577,
      "endFrame": 2581,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "man",
      "startTimeInSeconds": 86.02,
      "endTimeInSeconds": 86.18,
      "startFrame": 2581,
      "endFrame": 2585,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "siya",
      "startTimeInSeconds": 86.18,
      "endTimeInSeconds": 86.32,
      "startFrame": 2585,
      "endFrame": 2590,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "makasubo,",
      "startTimeInSeconds": 86.32,
      "endTimeInSeconds": 86.88,
      "startFrame": 2590,
      "endFrame": 2606,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "may",
      "startTimeInSeconds": 87.3,
      "endTimeInSeconds": 87.38,
      "startFrame": 2619,
      "endFrame": 2621,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "biglang",
      "startTimeInSeconds": 87.38,
      "endTimeInSeconds": 87.78,
      "startFrame": 2621,
      "endFrame": 2633,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "kumatok",
      "startTimeInSeconds": 87.78,
      "endTimeInSeconds": 88.2,
      "startFrame": 2633,
      "endFrame": 2646,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "sa",
      "startTimeInSeconds": 88.2,
      "endTimeInSeconds": 88.34,
      "startFrame": 2646,
      "endFrame": 2650,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "pintuan.",
      "startTimeInSeconds": 88.34,
      "endTimeInSeconds": 88.82,
      "startFrame": 2650,
      "endFrame": 2665,
      "speaker": "narrator",
      "sceneId": "sh25_knock_on_door"
    },
    {
      "word": "Si",
      "startTimeInSeconds": 89.499,
      "endTimeInSeconds": 89.66,
      "startFrame": 2685,
      "endFrame": 2690,
      "speaker": "narrator",
      "sceneId": "sh26_rosa_listahan"
    },
    {
      "word": "Aling",
      "startTimeInSeconds": 89.66,
      "endTimeInSeconds": 90.04,
      "startFrame": 2690,
      "endFrame": 2701,
      "speaker": "narrator",
      "sceneId": "sh26_rosa_listahan"
    },
    {
      "word": "Rosa,",
      "startTimeInSeconds": 90.04,
      "endTimeInSeconds": 90.34,
      "startFrame": 2701,
      "endFrame": 2710,
      "speaker": "narrator",
      "sceneId": "sh26_rosa_listahan"
    },
    {
      "word": "hawak",
      "startTimeInSeconds": 90.94,
      "endTimeInSeconds": 91.3,
      "startFrame": 2728,
      "endFrame": 2739,
      "speaker": "narrator",
      "sceneId": "sh26_rosa_listahan"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 91.3,
      "endTimeInSeconds": 91.4,
      "startFrame": 2739,
      "endFrame": 2742,
      "speaker": "narrator",
      "sceneId": "sh26_rosa_listahan"
    },
    {
      "word": "kanyang",
      "startTimeInSeconds": 91.4,
      "endTimeInSeconds": 91.7,
      "startFrame": 2742,
      "endFrame": 2751,
      "speaker": "narrator",
      "sceneId": "sh26_rosa_listahan"
    },
    {
      "word": "listahan.",
      "startTimeInSeconds": 91.7,
      "endTimeInSeconds": 92.22,
      "startFrame": 2751,
      "endFrame": 2767,
      "speaker": "narrator",
      "sceneId": "sh26_rosa_listahan"
    },
    {
      "word": "\"Pedro,",
      "startTimeInSeconds": 93.02,
      "endTimeInSeconds": 93.3,
      "startFrame": 2791,
      "endFrame": 2799,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 93.86,
      "endTimeInSeconds": 93.94,
      "startFrame": 2816,
      "endFrame": 2818,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "binura",
      "startTimeInSeconds": 93.94,
      "endTimeInSeconds": 94.26,
      "startFrame": 2818,
      "endFrame": 2828,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "ng",
      "startTimeInSeconds": 94.26,
      "endTimeInSeconds": 94.46,
      "startFrame": 2828,
      "endFrame": 2834,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "gobernador",
      "startTimeInSeconds": 94.46,
      "endTimeInSeconds": 95.06,
      "startFrame": 2834,
      "endFrame": 2852,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "ay",
      "startTimeInSeconds": 95.06,
      "endTimeInSeconds": 95.28,
      "startFrame": 2852,
      "endFrame": 2858,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "'yung",
      "startTimeInSeconds": 95.28,
      "endTimeInSeconds": 95.46,
      "startFrame": 2858,
      "endFrame": 2864,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "petsa.",
      "startTimeInSeconds": 95.46,
      "endTimeInSeconds": 96.0,
      "startFrame": 2864,
      "endFrame": 2880,
      "speaker": "rosa",
      "sceneId": "sh27_rosa_petsa"
    },
    {
      "word": "'Yung",
      "startTimeInSeconds": 96.52,
      "endTimeInSeconds": 96.64,
      "startFrame": 2896,
      "endFrame": 2899,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "utang",
      "startTimeInSeconds": 96.64,
      "endTimeInSeconds": 96.98,
      "startFrame": 2899,
      "endFrame": 2909,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "mo,",
      "startTimeInSeconds": 96.98,
      "endTimeInSeconds": 97.18,
      "startFrame": 2909,
      "endFrame": 2915,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "ako",
      "startTimeInSeconds": 97.56,
      "endTimeInSeconds": 97.68,
      "startFrame": 2927,
      "endFrame": 2930,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "lang",
      "startTimeInSeconds": 97.68,
      "endTimeInSeconds": 97.84,
      "startFrame": 2930,
      "endFrame": 2935,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "ang",
      "startTimeInSeconds": 97.84,
      "endTimeInSeconds": 97.96,
      "startFrame": 2935,
      "endFrame": 2939,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "pwedeng",
      "startTimeInSeconds": 97.96,
      "endTimeInSeconds": 98.32,
      "startFrame": 2939,
      "endFrame": 2950,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "magbura",
      "startTimeInSeconds": 98.32,
      "endTimeInSeconds": 98.64,
      "startFrame": 2950,
      "endFrame": 2959,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    },
    {
      "word": "niyan!\"",
      "startTimeInSeconds": 98.64,
      "endTimeInSeconds": 98.92,
      "startFrame": 2959,
      "endFrame": 2968,
      "speaker": "rosa",
      "sceneId": "sh28_rosa_punchline"
    }
  ]
};
