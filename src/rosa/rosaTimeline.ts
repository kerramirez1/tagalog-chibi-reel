export type RosaWorldId =
  | 'christmas_table'
  | 'provincial_home'
  | 'porch_yard'
  | 'kusina_cook'
  | 'mana_table'
  | 'golden_outro';

export type RosaMood =
  | 'warm_nostalgia'
  | 'warm_chat'
  | 'bright_crowd'
  | 'hook_mana'
  | 'lonely_afternoon'
  | 'sepia_feast'
  | 'lonely_dim'
  | 'afternoon_warm'
  | 'chat_ignored'
  | 'chat_excuses'
  | 'morning_bright'
  | 'morning_harsh'
  | 'kusina_tense'
  | 'kusina_warm'
  | 'dinner_warm'
  | 'dinner_curious'
  | 'dinner_intimate'
  | 'dinner_hush'
  | 'reveal_soft'
  | 'silence_chill'
  | 'reveal_tearful'
  | 'tear_heavy'
  | 'phone_glow'
  | 'phone_contrast'
  | 'reunion_warm'
  | 'golden_reunion'
  | 'golden_embrace_rosa';

export type RosaSpeaker = 'narrator' | 'rosa' | 'ricardo' | 'lorna' | 'mario';

export interface RosaWordTimecode {
  word: string;
  startTimeInSeconds: number;
  endTimeInSeconds: number;
  startFrame: number;
  endFrame: number;
  speaker: RosaSpeaker;
  sceneId: string;
}

export interface RosaShot {
  id: string;
  speaker: RosaSpeaker;
  world: RosaWorldId;
  mood: RosaMood;
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
}

export interface RosaTimelineData {
  fps: number;
  durationSeconds: number;
  totalFrames: number;
  audioFile: string;
  watermark: string;
  shots: RosaShot[];
  wordTimecodes: RosaWordTimecode[];
}

export const ROSA_TIMELINE: RosaTimelineData = {
  fps: 30,
  durationSeconds: 252.0,
  totalFrames: 7560,
  audioFile: 'audio/rosa_mix.mp3',
  watermark: '@synthstoriesPH',
  shots: [
  {
    "id": "r01_xmas_empty",
    "speaker": "rosa",
    "world": "christmas_table",
    "mood": "warm_nostalgia",
    "text": "Tatlong pasko nang hindi makumpleto ni Aling Rosa ang pito niyang anak.",
    "startSec": 0.0,
    "endSec": 4.53,
    "startFrame": 0,
    "endFrame": 136
  },
  {
    "id": "r02_chat_sent",
    "speaker": "narrator",
    "world": "christmas_table",
    "mood": "warm_chat",
    "text": "Pero nang magpadala siya ng isang mensahe sa kanilang group chat,",
    "startSec": 4.53,
    "endSec": 7.79,
    "startFrame": 136,
    "endFrame": 234
  },
  {
    "id": "r03_all_seven",
    "speaker": "narrator",
    "world": "christmas_table",
    "mood": "bright_crowd",
    "text": "kinabukasan, kumpleto silang pito. Pati mga manugang niya, nag-leave sa trabaho.",
    "startSec": 7.79,
    "endSec": 14.25,
    "startFrame": 234,
    "endFrame": 428
  },
  {
    "id": "r04_five_words",
    "speaker": "narrator",
    "world": "christmas_table",
    "mood": "hook_mana",
    "text": "At limang salita lang ang laman ng kanyang mensahe: \"Hahatiin ko na ang mana.\"",
    "startSec": 14.25,
    "endSec": 20.32,
    "startFrame": 428,
    "endFrame": 610
  },
  {
    "id": "r05_rosa_alone",
    "speaker": "narrator",
    "world": "provincial_home",
    "mood": "lonely_afternoon",
    "text": "Pitumpu't walong taong gulang na si Aling Rosa. Mula nang mamatay ang kanyang asawa, mag-isa na lamang siyang naninirahan sa kanilang lumang bahay sa probinsya.",
    "startSec": 20.32,
    "endSec": 29.41,
    "startFrame": 610,
    "endFrame": 882
  },
  {
    "id": "r06_past_crowd",
    "speaker": "narrator",
    "world": "provincial_home",
    "mood": "sepia_feast",
    "text": "Dati, halos hindi magkasya sa hapag-kainan ang kanilang pamilya.",
    "startSec": 29.41,
    "endSec": 33.79,
    "startFrame": 882,
    "endFrame": 1014
  },
  {
    "id": "r07_one_sardines",
    "speaker": "narrator",
    "world": "provincial_home",
    "mood": "lonely_dim",
    "text": "Pero ngayon, kahit isang lata ng sardinas, inaabot pa siya ng dalawang kainan.",
    "startSec": 33.79,
    "endSec": 39.65,
    "startFrame": 1014,
    "endFrame": 1190
  },
  {
    "id": "r08_afternoon_msg",
    "speaker": "rosa",
    "world": "provincial_home",
    "mood": "afternoon_warm",
    "text": "Tuwing hapon, palagi siyang nagpapadala ng mensahe sa kanyang mga anak. \"Mga anak, may uuwi ba ngayon? Dadagdagan ko ba ang sinaing?\"",
    "startSec": 39.65,
    "endSec": 48.77,
    "startFrame": 1190,
    "endFrame": 1463
  },
  {
    "id": "r09_seen_only",
    "speaker": "narrator",
    "world": "provincial_home",
    "mood": "chat_ignored",
    "text": "Pero madalas, binabasa lang nila ito.",
    "startSec": 48.77,
    "endSec": 51.61,
    "startFrame": 1463,
    "endFrame": 1548
  },
  {
    "id": "r10_excuses_kids",
    "speaker": "narrator",
    "world": "provincial_home",
    "mood": "chat_excuses",
    "text": "Palaging abala ang panganay sa negosyo, walang pamasahe ang pangalawa, at hindi naman daw makapag-leave sa trabaho ang bunso.",
    "startSec": 51.61,
    "endSec": 59.23,
    "startFrame": 1548,
    "endFrame": 1777
  },
  {
    "id": "r11_car_arrives",
    "speaker": "narrator",
    "world": "porch_yard",
    "mood": "morning_bright",
    "text": "Pero nang mabanggit ang tungkol sa mana, biglang nagkaroon ng oras ang lahat. 'Yung anak niyang walang pamasahe, dumating pa sakay ng bagong sasakyan.",
    "startSec": 59.23,
    "endSec": 68.41,
    "startFrame": 1777,
    "endFrame": 2052
  },
  {
    "id": "r12_measure_lot",
    "speaker": "narrator",
    "world": "porch_yard",
    "mood": "morning_harsh",
    "text": "May dala pang metro ang panganay para sukatin ang lupang katabi ng bahay.",
    "startSec": 68.41,
    "endSec": 72.63,
    "startFrame": 2052,
    "endFrame": 2179
  },
  {
    "id": "r13_cooking_argue",
    "speaker": "ricardo",
    "world": "kusina_cook",
    "mood": "kusina_tense",
    "text": "Habang nagluluto si Aling Rosa, naririnig na niyang nagtatalo ang kanyang mga anak. \"Sa akin dapat yung bahay! Ako ang panganay!\" \"Eh paano naman yung lupa sa kanto?\"",
    "startSec": 72.63,
    "endSec": 82.86,
    "startFrame": 2179,
    "endFrame": 2486
  },
  {
    "id": "r14_rosa_smiles_cook",
    "speaker": "rosa",
    "world": "kusina_cook",
    "mood": "kusina_warm",
    "text": "\"Ma, sana pantay-pantay ang hatian, ha?\" Ngumiti lamang ang matanda.",
    "startSec": 82.86,
    "endSec": 87.82,
    "startFrame": 2486,
    "endFrame": 2635
  },
  {
    "id": "r15_brown_envelope",
    "speaker": "narrator",
    "world": "mana_table",
    "mood": "dinner_warm",
    "text": "Pagkatapos kumain, inilabas niya ang isang malaking brown envelope. Agad na nagsilapitan ang magkakapatid.",
    "startSec": 87.82,
    "endSec": 94.64,
    "startFrame": 2635,
    "endFrame": 2839
  },
  {
    "id": "r16_old_calendar",
    "speaker": "narrator",
    "world": "mana_table",
    "mood": "dinner_curious",
    "text": "Pero nang buksan niya ito, isang lumang kalendaryo lamang ang laman.",
    "startSec": 94.64,
    "endSec": 99.0,
    "startFrame": 2839,
    "endFrame": 2970
  },
  {
    "id": "r17_write_days",
    "speaker": "rosa",
    "world": "mana_table",
    "mood": "dinner_intimate",
    "text": "Kumuha siya ng ballpen at nagsimulang magsulat. \"Ricardo, sa iyo ang Lunes.\" \"Lorna, sa iyo ang Martes.\" \"Mario, sa iyo ang Miyerkules.\"",
    "startSec": 99.0,
    "endSec": 110.73,
    "startFrame": 2970,
    "endFrame": 3322
  },
  {
    "id": "r18_siblings_confused",
    "speaker": "ricardo",
    "world": "mana_table",
    "mood": "dinner_curious",
    "text": "Nagkatinginan ang magkakapatid. \"Ma, sandali lang. Kailan po natin paghahatian yung mana?\"",
    "startSec": 110.73,
    "endSec": 117.33,
    "startFrame": 3322,
    "endFrame": 3520
  },
  {
    "id": "r19_ito_na_nga",
    "speaker": "rosa",
    "world": "mana_table",
    "mood": "dinner_hush",
    "text": "Huminto sa pagsusulat ang matanda. \"Ito na nga, anak.\" \"Anong ibig niyong sabihin?\"",
    "startSec": 117.33,
    "endSec": 123.01,
    "startFrame": 3520,
    "endFrame": 3690
  },
  {
    "id": "r20_remove_glasses",
    "speaker": "rosa",
    "world": "mana_table",
    "mood": "reveal_soft",
    "text": "Dahan-dahang tinanggal ni Aling Rosa ang kanyang salamin. \"Pito kayong magkakapatid. Pito rin ang araw sa isang linggo. Baka pwede niyo namang paghatian yung mga araw na natitira sa buhay ko?\"",
    "startSec": 123.01,
    "endSec": 135.01,
    "startFrame": 3690,
    "endFrame": 4050
  },
  {
    "id": "r21_house_silence",
    "speaker": "narrator",
    "world": "mana_table",
    "mood": "silence_chill",
    "text": "Biglang tumahimik ang buong bahay.",
    "startSec": 135.01,
    "endSec": 137.63,
    "startFrame": 4050,
    "endFrame": 4129
  },
  {
    "id": "r22_just_dinner",
    "speaker": "rosa",
    "world": "mana_table",
    "mood": "reveal_tearful",
    "text": "\"Kahit hapunan lang, mga anak. Kahit hindi na kayo magdala ng pagkain, ako na ang magluluto. Gusto ko lang sana, bago ako mawala, maranasan ko ulit na may kasabay akong kumain.\"",
    "startSec": 137.63,
    "endSec": 149.7,
    "startFrame": 4129,
    "endFrame": 4491
  },
  {
    "id": "r23_bunso_cries",
    "speaker": "mario",
    "world": "mana_table",
    "mood": "tear_heavy",
    "text": "Nagsimulang umiyak ang bunso. \"Ma, bakit hindi niyo po sinabi sa amin na nalulungkot na pala kayo?\"",
    "startSec": 149.7,
    "endSec": 156.28,
    "startFrame": 4491,
    "endFrame": 4688
  },
  {
    "id": "r24_wipes_tears",
    "speaker": "rosa",
    "world": "mana_table",
    "mood": "reveal_tearful",
    "text": "Ngumiti ang matanda habang pinupunasan ang kanyang mga luha. \"Anak, araw-araw ko namang sinasabi sa inyo.\"",
    "startSec": 156.28,
    "endSec": 163.91,
    "startFrame": 4688,
    "endFrame": 4917
  },
  {
    "id": "r25_old_phone_chat",
    "speaker": "narrator",
    "world": "mana_table",
    "mood": "phone_glow",
    "text": "Kinuha niya ang kanyang lumang cellphone at ipinakita ang kanilang group chat. Puro mensahe niya ang laman nito.",
    "startSec": 163.91,
    "endSec": 171.08,
    "startFrame": 4917,
    "endFrame": 5132
  },
  {
    "id": "r26_chat_scroll",
    "speaker": "rosa",
    "world": "mana_table",
    "mood": "phone_glow",
    "text": "\"Mga anak, dadagdagan ko ba ang sinaing? May uuwi ba ngayong gabi? Nagluto ako ng paborito niyong adobo. Anak, kahit sino sa inyo, daan naman kayo.\"",
    "startSec": 171.08,
    "endSec": 182.47,
    "startFrame": 5132,
    "endFrame": 5474
  },
  {
    "id": "r27_only_one_reply",
    "speaker": "narrator",
    "world": "mana_table",
    "mood": "phone_contrast",
    "text": "At sa loob ng ilang buwan, iisang mensahe lamang ang sinagot nilang lahat: \"Hahatiin ko na ang mana.\"",
    "startSec": 182.47,
    "endSec": 189.87,
    "startFrame": 5474,
    "endFrame": 5696
  },
  {
    "id": "r28_heads_bowed",
    "speaker": "narrator",
    "world": "mana_table",
    "mood": "tear_heavy",
    "text": "Napayuko ang magkakapatid.",
    "startSec": 189.87,
    "endSec": 191.94,
    "startFrame": 5696,
    "endFrame": 5758
  },
  {
    "id": "r29_panganay_kitchen",
    "speaker": "ricardo",
    "world": "kusina_cook",
    "mood": "reunion_warm",
    "text": "Pero ang tuluyang nagpaiyak sa kanila ay nang tumayo ang panganay at pumunta sa kusina.",
    "startSec": 191.94,
    "endSec": 197.81,
    "startFrame": 5758,
    "endFrame": 5934
  },
  {
    "id": "r30_ilang_takal",
    "speaker": "ricardo",
    "world": "kusina_cook",
    "mood": "reunion_warm",
    "text": "\"Ma, dito po kaming lahat matutulog ngayong gabi. Ako na ang magsasaing para bukas. Ilang takal po ba?\"",
    "startSec": 197.81,
    "endSec": 205.23,
    "startFrame": 5934,
    "endFrame": 6157
  },
  {
    "id": "r31_rosa_happy_tears",
    "speaker": "rosa",
    "world": "kusina_cook",
    "mood": "golden_reunion",
    "text": "Sandaling natahimik si Aling Rosa. Pagkatapos, napangiti siya habang tumutulo ang kanyang mga luha. \"Sandali lang, anak. Nakalimutan ko na kung ilang takal ang bigas kapag kumpleto tayo.\"",
    "startSec": 205.23,
    "endSec": 218.79,
    "startFrame": 6157,
    "endFrame": 6564
  },
  {
    "id": "r32_moral_huwag_hintay",
    "speaker": "narrator",
    "world": "golden_outro",
    "mood": "golden_reunion",
    "text": "Kaya ang aral sa kwentong ito, huwag nating hintaying magkaroon ng mamanahin bago tayo matutong umuwi sa ating mga magulang.",
    "startSec": 218.79,
    "endSec": 227.0,
    "startFrame": 6564,
    "endFrame": 6810
  },
  {
    "id": "r33_moral_grow_old",
    "speaker": "narrator",
    "world": "golden_outro",
    "mood": "golden_reunion",
    "text": "Habang lumalaki tayo, tumatanda rin sila. At habang nangangarap tayong mabigyan sila ng malaking bahay, baka ang tanging hinihiling lang pala nila ay may makasama sa loob nito.",
    "startSec": 227.0,
    "endSec": 238.64,
    "startFrame": 6810,
    "endFrame": 7159
  },
  {
    "id": "r34_moral_uwi_ka",
    "speaker": "rosa",
    "world": "golden_outro",
    "mood": "golden_embrace_rosa",
    "text": "Kaya sa susunod na magtanong ang nanay mo kung dadagdagan ba niya ang sinaing, tandaan mo, baka ang gusto lang talaga niyang sabihin ay: \"Anak, miss na miss na kita. Uwi ka naman.\"",
    "startSec": 238.64,
    "endSec": 252.0,
    "startFrame": 7159,
    "endFrame": 7560
  }
],
  wordTimecodes: [
  {
    "word": "Tatlong",
    "startTimeInSeconds": 0.0,
    "endTimeInSeconds": 0.377,
    "startFrame": 0,
    "endFrame": 11,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "pasko",
    "startTimeInSeconds": 0.377,
    "endTimeInSeconds": 0.708,
    "startFrame": 11,
    "endFrame": 21,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 0.708,
    "endTimeInSeconds": 0.909,
    "startFrame": 21,
    "endFrame": 27,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "hindi",
    "startTimeInSeconds": 0.909,
    "endTimeInSeconds": 1.24,
    "startFrame": 27,
    "endFrame": 37,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "makumpleto",
    "startTimeInSeconds": 1.24,
    "endTimeInSeconds": 1.901,
    "startFrame": 37,
    "endFrame": 57,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "ni",
    "startTimeInSeconds": 1.901,
    "endTimeInSeconds": 2.055,
    "startFrame": 57,
    "endFrame": 62,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "Aling",
    "startTimeInSeconds": 2.055,
    "endTimeInSeconds": 2.386,
    "startFrame": 62,
    "endFrame": 72,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "Rosa",
    "startTimeInSeconds": 2.386,
    "endTimeInSeconds": 2.694,
    "startFrame": 72,
    "endFrame": 81,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 2.694,
    "endTimeInSeconds": 2.871,
    "startFrame": 81,
    "endFrame": 86,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "pito",
    "startTimeInSeconds": 2.871,
    "endTimeInSeconds": 3.178,
    "startFrame": 86,
    "endFrame": 95,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 3.178,
    "endTimeInSeconds": 3.532,
    "startFrame": 95,
    "endFrame": 106,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 3.532,
    "endTimeInSeconds": 3.84,
    "startFrame": 106,
    "endFrame": 115,
    "speaker": "narrator",
    "sceneId": "r01_xmas_empty"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 4.53,
    "endTimeInSeconds": 4.768,
    "startFrame": 136,
    "endFrame": 143,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 4.768,
    "endTimeInSeconds": 4.923,
    "startFrame": 143,
    "endFrame": 148,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "magpadala",
    "startTimeInSeconds": 4.923,
    "endTimeInSeconds": 5.417,
    "startFrame": 148,
    "endFrame": 162,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "siya",
    "startTimeInSeconds": 5.417,
    "endTimeInSeconds": 5.655,
    "startFrame": 162,
    "endFrame": 170,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 5.655,
    "endTimeInSeconds": 5.727,
    "startFrame": 170,
    "endFrame": 172,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "isang",
    "startTimeInSeconds": 5.727,
    "endTimeInSeconds": 5.982,
    "startFrame": 172,
    "endFrame": 179,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "mensahe",
    "startTimeInSeconds": 5.982,
    "endTimeInSeconds": 6.357,
    "startFrame": 179,
    "endFrame": 191,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 6.357,
    "endTimeInSeconds": 6.476,
    "startFrame": 191,
    "endFrame": 194,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 6.476,
    "endTimeInSeconds": 6.869,
    "startFrame": 194,
    "endFrame": 206,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "group",
    "startTimeInSeconds": 6.869,
    "endTimeInSeconds": 7.125,
    "startFrame": 206,
    "endFrame": 214,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "chat,",
    "startTimeInSeconds": 7.125,
    "endTimeInSeconds": 7.28,
    "startFrame": 214,
    "endFrame": 218,
    "speaker": "narrator",
    "sceneId": "r02_chat_sent"
  },
  {
    "word": "kinabukasan,",
    "startTimeInSeconds": 7.79,
    "endTimeInSeconds": 8.6,
    "startFrame": 234,
    "endFrame": 258,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "kumpleto",
    "startTimeInSeconds": 9.07,
    "endTimeInSeconds": 9.652,
    "startFrame": 272,
    "endFrame": 290,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "silang",
    "startTimeInSeconds": 9.652,
    "endTimeInSeconds": 10.058,
    "startFrame": 290,
    "endFrame": 302,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "pito.",
    "startTimeInSeconds": 10.058,
    "endTimeInSeconds": 10.41,
    "startFrame": 302,
    "endFrame": 312,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "Pati",
    "startTimeInSeconds": 11.02,
    "endTimeInSeconds": 11.285,
    "startFrame": 331,
    "endFrame": 339,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 11.285,
    "endTimeInSeconds": 11.437,
    "startFrame": 339,
    "endFrame": 343,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "manugang",
    "startTimeInSeconds": 11.437,
    "endTimeInSeconds": 11.875,
    "startFrame": 343,
    "endFrame": 356,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "niya,",
    "startTimeInSeconds": 11.875,
    "endTimeInSeconds": 12.14,
    "startFrame": 356,
    "endFrame": 364,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "nag-leave",
    "startTimeInSeconds": 12.44,
    "endTimeInSeconds": 13.024,
    "startFrame": 373,
    "endFrame": 391,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 13.024,
    "endTimeInSeconds": 13.17,
    "startFrame": 391,
    "endFrame": 395,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "trabaho.",
    "startTimeInSeconds": 13.17,
    "endTimeInSeconds": 13.63,
    "startFrame": 395,
    "endFrame": 409,
    "speaker": "narrator",
    "sceneId": "r03_all_seven"
  },
  {
    "word": "At",
    "startTimeInSeconds": 14.25,
    "endTimeInSeconds": 14.409,
    "startFrame": 428,
    "endFrame": 432,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "limang",
    "startTimeInSeconds": 14.409,
    "endTimeInSeconds": 14.777,
    "startFrame": 432,
    "endFrame": 443,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "salita",
    "startTimeInSeconds": 14.777,
    "endTimeInSeconds": 15.255,
    "startFrame": 443,
    "endFrame": 458,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 15.255,
    "endTimeInSeconds": 15.463,
    "startFrame": 458,
    "endFrame": 464,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 15.463,
    "endTimeInSeconds": 15.646,
    "startFrame": 464,
    "endFrame": 469,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "laman",
    "startTimeInSeconds": 15.646,
    "endTimeInSeconds": 15.989,
    "startFrame": 469,
    "endFrame": 480,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 15.989,
    "endTimeInSeconds": 16.086,
    "startFrame": 480,
    "endFrame": 483,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 16.086,
    "endTimeInSeconds": 16.477,
    "startFrame": 483,
    "endFrame": 494,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "mensahe:",
    "startTimeInSeconds": 16.477,
    "endTimeInSeconds": 16.98,
    "startFrame": 494,
    "endFrame": 509,
    "speaker": "narrator",
    "sceneId": "r04_five_words"
  },
  {
    "word": "\"Hahatiin",
    "startTimeInSeconds": 17.76,
    "endTimeInSeconds": 18.49,
    "startFrame": 533,
    "endFrame": 555,
    "speaker": "rosa",
    "sceneId": "r04_five_words"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 18.49,
    "endTimeInSeconds": 18.672,
    "startFrame": 555,
    "endFrame": 560,
    "speaker": "rosa",
    "sceneId": "r04_five_words"
  },
  {
    "word": "na",
    "startTimeInSeconds": 18.672,
    "endTimeInSeconds": 18.855,
    "startFrame": 560,
    "endFrame": 566,
    "speaker": "rosa",
    "sceneId": "r04_five_words"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 18.855,
    "endTimeInSeconds": 19.065,
    "startFrame": 566,
    "endFrame": 572,
    "speaker": "rosa",
    "sceneId": "r04_five_words"
  },
  {
    "word": "mana.\"",
    "startTimeInSeconds": 19.065,
    "endTimeInSeconds": 19.43,
    "startFrame": 572,
    "endFrame": 583,
    "speaker": "rosa",
    "sceneId": "r04_five_words"
  },
  {
    "word": "Pitumpu't",
    "startTimeInSeconds": 20.32,
    "endTimeInSeconds": 20.789,
    "startFrame": 610,
    "endFrame": 624,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "walong",
    "startTimeInSeconds": 20.789,
    "endTimeInSeconds": 21.115,
    "startFrame": 624,
    "endFrame": 633,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "taong",
    "startTimeInSeconds": 21.115,
    "endTimeInSeconds": 21.421,
    "startFrame": 633,
    "endFrame": 643,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "gulang",
    "startTimeInSeconds": 21.421,
    "endTimeInSeconds": 21.747,
    "startFrame": 643,
    "endFrame": 652,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "na",
    "startTimeInSeconds": 21.747,
    "endTimeInSeconds": 21.889,
    "startFrame": 652,
    "endFrame": 657,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "si",
    "startTimeInSeconds": 21.889,
    "endTimeInSeconds": 22.031,
    "startFrame": 657,
    "endFrame": 661,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "Aling",
    "startTimeInSeconds": 22.031,
    "endTimeInSeconds": 22.336,
    "startFrame": 661,
    "endFrame": 670,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "Rosa.",
    "startTimeInSeconds": 22.336,
    "endTimeInSeconds": 22.62,
    "startFrame": 670,
    "endFrame": 679,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "Mula",
    "startTimeInSeconds": 23.16,
    "endTimeInSeconds": 23.409,
    "startFrame": 695,
    "endFrame": 702,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 23.409,
    "endTimeInSeconds": 23.572,
    "startFrame": 702,
    "endFrame": 707,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "mamatay",
    "startTimeInSeconds": 23.572,
    "endTimeInSeconds": 23.965,
    "startFrame": 707,
    "endFrame": 719,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 23.965,
    "endTimeInSeconds": 24.109,
    "startFrame": 719,
    "endFrame": 723,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 24.109,
    "endTimeInSeconds": 24.415,
    "startFrame": 723,
    "endFrame": 732,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "asawa,",
    "startTimeInSeconds": 24.415,
    "endTimeInSeconds": 24.77,
    "startFrame": 732,
    "endFrame": 743,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "mag-isa",
    "startTimeInSeconds": 25.18,
    "endTimeInSeconds": 25.574,
    "startFrame": 755,
    "endFrame": 767,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "na",
    "startTimeInSeconds": 25.574,
    "endTimeInSeconds": 25.705,
    "startFrame": 767,
    "endFrame": 771,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "lamang",
    "startTimeInSeconds": 25.705,
    "endTimeInSeconds": 26.007,
    "startFrame": 771,
    "endFrame": 780,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "siyang",
    "startTimeInSeconds": 26.007,
    "endTimeInSeconds": 26.31,
    "startFrame": 780,
    "endFrame": 789,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "naninirahan",
    "startTimeInSeconds": 26.31,
    "endTimeInSeconds": 26.986,
    "startFrame": 789,
    "endFrame": 810,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 26.986,
    "endTimeInSeconds": 27.117,
    "startFrame": 810,
    "endFrame": 814,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 27.117,
    "endTimeInSeconds": 27.551,
    "startFrame": 814,
    "endFrame": 827,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "lumang",
    "startTimeInSeconds": 27.551,
    "endTimeInSeconds": 27.853,
    "startFrame": 827,
    "endFrame": 836,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "bahay",
    "startTimeInSeconds": 27.853,
    "endTimeInSeconds": 28.135,
    "startFrame": 836,
    "endFrame": 844,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 28.135,
    "endTimeInSeconds": 28.267,
    "startFrame": 844,
    "endFrame": 848,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "probinsya.",
    "startTimeInSeconds": 28.267,
    "endTimeInSeconds": 28.72,
    "startFrame": 848,
    "endFrame": 862,
    "speaker": "narrator",
    "sceneId": "r05_rosa_alone"
  },
  {
    "word": "Dati,",
    "startTimeInSeconds": 29.41,
    "endTimeInSeconds": 29.87,
    "startFrame": 882,
    "endFrame": 896,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "halos",
    "startTimeInSeconds": 30.28,
    "endTimeInSeconds": 30.577,
    "startFrame": 908,
    "endFrame": 917,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "hindi",
    "startTimeInSeconds": 30.577,
    "endTimeInSeconds": 30.874,
    "startFrame": 917,
    "endFrame": 926,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "magkasya",
    "startTimeInSeconds": 30.874,
    "endTimeInSeconds": 31.33,
    "startFrame": 926,
    "endFrame": 940,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 31.33,
    "endTimeInSeconds": 31.468,
    "startFrame": 940,
    "endFrame": 944,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "hapag-kainan",
    "startTimeInSeconds": 31.468,
    "endTimeInSeconds": 32.18,
    "startFrame": 944,
    "endFrame": 965,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 32.18,
    "endTimeInSeconds": 32.339,
    "startFrame": 965,
    "endFrame": 970,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 32.339,
    "endTimeInSeconds": 32.795,
    "startFrame": 970,
    "endFrame": 984,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "pamilya.",
    "startTimeInSeconds": 32.795,
    "endTimeInSeconds": 33.23,
    "startFrame": 984,
    "endFrame": 997,
    "speaker": "narrator",
    "sceneId": "r06_past_crowd"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 33.79,
    "endTimeInSeconds": 34.064,
    "startFrame": 1014,
    "endFrame": 1022,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "ngayon,",
    "startTimeInSeconds": 34.064,
    "endTimeInSeconds": 34.38,
    "startFrame": 1022,
    "endFrame": 1031,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "kahit",
    "startTimeInSeconds": 34.86,
    "endTimeInSeconds": 35.229,
    "startFrame": 1046,
    "endFrame": 1057,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "isang",
    "startTimeInSeconds": 35.229,
    "endTimeInSeconds": 35.597,
    "startFrame": 1057,
    "endFrame": 1068,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "lata",
    "startTimeInSeconds": 35.597,
    "endTimeInSeconds": 35.94,
    "startFrame": 1068,
    "endFrame": 1078,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 35.94,
    "endTimeInSeconds": 36.044,
    "startFrame": 1078,
    "endFrame": 1081,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "sardinas,",
    "startTimeInSeconds": 36.044,
    "endTimeInSeconds": 36.61,
    "startFrame": 1081,
    "endFrame": 1098,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "inaabot",
    "startTimeInSeconds": 36.99,
    "endTimeInSeconds": 37.53,
    "startFrame": 1110,
    "endFrame": 1126,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "pa",
    "startTimeInSeconds": 37.53,
    "endTimeInSeconds": 37.67,
    "startFrame": 1126,
    "endFrame": 1130,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "siya",
    "startTimeInSeconds": 37.67,
    "endTimeInSeconds": 37.951,
    "startFrame": 1130,
    "endFrame": 1139,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 37.951,
    "endTimeInSeconds": 38.036,
    "startFrame": 1139,
    "endFrame": 1141,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "dalawang",
    "startTimeInSeconds": 38.036,
    "endTimeInSeconds": 38.499,
    "startFrame": 1141,
    "endFrame": 1155,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "kainan.",
    "startTimeInSeconds": 38.499,
    "endTimeInSeconds": 38.92,
    "startFrame": 1155,
    "endFrame": 1168,
    "speaker": "narrator",
    "sceneId": "r07_one_sardines"
  },
  {
    "word": "Tuwing",
    "startTimeInSeconds": 39.65,
    "endTimeInSeconds": 40.002,
    "startFrame": 1190,
    "endFrame": 1200,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "hapon,",
    "startTimeInSeconds": 40.002,
    "endTimeInSeconds": 40.33,
    "startFrame": 1200,
    "endFrame": 1210,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "palagi",
    "startTimeInSeconds": 40.73,
    "endTimeInSeconds": 41.129,
    "startFrame": 1222,
    "endFrame": 1234,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "siyang",
    "startTimeInSeconds": 41.129,
    "endTimeInSeconds": 41.436,
    "startFrame": 1234,
    "endFrame": 1243,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "nagpapadala",
    "startTimeInSeconds": 41.436,
    "endTimeInSeconds": 42.121,
    "startFrame": 1243,
    "endFrame": 1264,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 42.121,
    "endTimeInSeconds": 42.202,
    "startFrame": 1264,
    "endFrame": 1266,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "mensahe",
    "startTimeInSeconds": 42.202,
    "endTimeInSeconds": 42.621,
    "startFrame": 1266,
    "endFrame": 1279,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 42.621,
    "endTimeInSeconds": 42.754,
    "startFrame": 1279,
    "endFrame": 1283,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 42.754,
    "endTimeInSeconds": 43.081,
    "startFrame": 1283,
    "endFrame": 1292,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 43.081,
    "endTimeInSeconds": 43.234,
    "startFrame": 1292,
    "endFrame": 1297,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 43.234,
    "endTimeInSeconds": 43.5,
    "startFrame": 1297,
    "endFrame": 1305,
    "speaker": "narrator",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "\"Mga",
    "startTimeInSeconds": 44.12,
    "endTimeInSeconds": 44.336,
    "startFrame": 1324,
    "endFrame": 1330,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "anak,",
    "startTimeInSeconds": 44.336,
    "endTimeInSeconds": 44.71,
    "startFrame": 1330,
    "endFrame": 1341,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "may",
    "startTimeInSeconds": 45.16,
    "endTimeInSeconds": 45.319,
    "startFrame": 1355,
    "endFrame": 1360,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "uuwi",
    "startTimeInSeconds": 45.319,
    "endTimeInSeconds": 45.693,
    "startFrame": 1360,
    "endFrame": 1371,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "ba",
    "startTimeInSeconds": 45.693,
    "endTimeInSeconds": 45.831,
    "startFrame": 1371,
    "endFrame": 1375,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "ngayon?",
    "startTimeInSeconds": 45.831,
    "endTimeInSeconds": 46.15,
    "startFrame": 1375,
    "endFrame": 1384,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "Dadagdagan",
    "startTimeInSeconds": 46.7,
    "endTimeInSeconds": 47.256,
    "startFrame": 1401,
    "endFrame": 1418,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 47.256,
    "endTimeInSeconds": 47.385,
    "startFrame": 1418,
    "endFrame": 1422,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "ba",
    "startTimeInSeconds": 47.385,
    "endTimeInSeconds": 47.514,
    "startFrame": 1422,
    "endFrame": 1425,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 47.514,
    "endTimeInSeconds": 47.663,
    "startFrame": 1425,
    "endFrame": 1430,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "sinaing?\"",
    "startTimeInSeconds": 47.663,
    "endTimeInSeconds": 48.07,
    "startFrame": 1430,
    "endFrame": 1442,
    "speaker": "rosa",
    "sceneId": "r08_afternoon_msg"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 48.77,
    "endTimeInSeconds": 49.053,
    "startFrame": 1463,
    "endFrame": 1472,
    "speaker": "narrator",
    "sceneId": "r09_seen_only"
  },
  {
    "word": "madalas,",
    "startTimeInSeconds": 49.053,
    "endTimeInSeconds": 49.5,
    "startFrame": 1472,
    "endFrame": 1485,
    "speaker": "narrator",
    "sceneId": "r09_seen_only"
  },
  {
    "word": "binabasa",
    "startTimeInSeconds": 49.8,
    "endTimeInSeconds": 50.338,
    "startFrame": 1494,
    "endFrame": 1510,
    "speaker": "narrator",
    "sceneId": "r09_seen_only"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 50.338,
    "endTimeInSeconds": 50.513,
    "startFrame": 1510,
    "endFrame": 1515,
    "speaker": "narrator",
    "sceneId": "r09_seen_only"
  },
  {
    "word": "nila",
    "startTimeInSeconds": 50.513,
    "endTimeInSeconds": 50.782,
    "startFrame": 1515,
    "endFrame": 1523,
    "speaker": "narrator",
    "sceneId": "r09_seen_only"
  },
  {
    "word": "ito.",
    "startTimeInSeconds": 50.782,
    "endTimeInSeconds": 51.03,
    "startFrame": 1523,
    "endFrame": 1531,
    "speaker": "narrator",
    "sceneId": "r09_seen_only"
  },
  {
    "word": "Palaging",
    "startTimeInSeconds": 51.61,
    "endTimeInSeconds": 52.051,
    "startFrame": 1548,
    "endFrame": 1562,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "abala",
    "startTimeInSeconds": 52.051,
    "endTimeInSeconds": 52.431,
    "startFrame": 1562,
    "endFrame": 1573,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 52.431,
    "endTimeInSeconds": 52.585,
    "startFrame": 1573,
    "endFrame": 1578,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "panganay",
    "startTimeInSeconds": 52.585,
    "endTimeInSeconds": 53.026,
    "startFrame": 1578,
    "endFrame": 1591,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 53.026,
    "endTimeInSeconds": 53.159,
    "startFrame": 1591,
    "endFrame": 1595,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "negosyo,",
    "startTimeInSeconds": 53.159,
    "endTimeInSeconds": 53.58,
    "startFrame": 1595,
    "endFrame": 1607,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "walang",
    "startTimeInSeconds": 54.04,
    "endTimeInSeconds": 54.332,
    "startFrame": 1621,
    "endFrame": 1630,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "pamasahe",
    "startTimeInSeconds": 54.332,
    "endTimeInSeconds": 54.838,
    "startFrame": 1630,
    "endFrame": 1645,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 54.838,
    "endTimeInSeconds": 54.984,
    "startFrame": 1645,
    "endFrame": 1650,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "pangalawa,",
    "startTimeInSeconds": 54.984,
    "endTimeInSeconds": 55.51,
    "startFrame": 1650,
    "endFrame": 1665,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "at",
    "startTimeInSeconds": 55.98,
    "endTimeInSeconds": 56.107,
    "startFrame": 1679,
    "endFrame": 1683,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "hindi",
    "startTimeInSeconds": 56.107,
    "endTimeInSeconds": 56.38,
    "startFrame": 1683,
    "endFrame": 1691,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "naman",
    "startTimeInSeconds": 56.38,
    "endTimeInSeconds": 56.654,
    "startFrame": 1691,
    "endFrame": 1700,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "daw",
    "startTimeInSeconds": 56.654,
    "endTimeInSeconds": 56.8,
    "startFrame": 1700,
    "endFrame": 1704,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "makapag-leave",
    "startTimeInSeconds": 56.8,
    "endTimeInSeconds": 57.563,
    "startFrame": 1704,
    "endFrame": 1727,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 57.563,
    "endTimeInSeconds": 57.69,
    "startFrame": 1727,
    "endFrame": 1731,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "trabaho",
    "startTimeInSeconds": 57.69,
    "endTimeInSeconds": 58.09,
    "startFrame": 1731,
    "endFrame": 1743,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 58.09,
    "endTimeInSeconds": 58.237,
    "startFrame": 1743,
    "endFrame": 1747,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "bunso.",
    "startTimeInSeconds": 58.237,
    "endTimeInSeconds": 58.51,
    "startFrame": 1747,
    "endFrame": 1755,
    "speaker": "narrator",
    "sceneId": "r10_excuses_kids"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 59.23,
    "endTimeInSeconds": 59.508,
    "startFrame": 1777,
    "endFrame": 1785,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 59.508,
    "endTimeInSeconds": 59.69,
    "startFrame": 1785,
    "endFrame": 1791,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "mabanggit",
    "startTimeInSeconds": 59.69,
    "endTimeInSeconds": 60.171,
    "startFrame": 1791,
    "endFrame": 1805,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 60.171,
    "endTimeInSeconds": 60.331,
    "startFrame": 1805,
    "endFrame": 1810,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "tungkol",
    "startTimeInSeconds": 60.331,
    "endTimeInSeconds": 60.672,
    "startFrame": 1810,
    "endFrame": 1820,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 60.672,
    "endTimeInSeconds": 60.812,
    "startFrame": 1820,
    "endFrame": 1824,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "mana,",
    "startTimeInSeconds": 60.812,
    "endTimeInSeconds": 61.09,
    "startFrame": 1824,
    "endFrame": 1833,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "biglang",
    "startTimeInSeconds": 61.5,
    "endTimeInSeconds": 61.89,
    "startFrame": 1845,
    "endFrame": 1857,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "nagkaroon",
    "startTimeInSeconds": 61.89,
    "endTimeInSeconds": 62.55,
    "startFrame": 1857,
    "endFrame": 1877,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 62.55,
    "endTimeInSeconds": 62.647,
    "startFrame": 1877,
    "endFrame": 1879,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "oras",
    "startTimeInSeconds": 62.647,
    "endTimeInSeconds": 62.965,
    "startFrame": 1879,
    "endFrame": 1889,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 62.965,
    "endTimeInSeconds": 63.148,
    "startFrame": 1889,
    "endFrame": 1894,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "lahat.",
    "startTimeInSeconds": 63.148,
    "endTimeInSeconds": 63.49,
    "startFrame": 1894,
    "endFrame": 1905,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "'Yung",
    "startTimeInSeconds": 64.02,
    "endTimeInSeconds": 64.172,
    "startFrame": 1921,
    "endFrame": 1925,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "anak",
    "startTimeInSeconds": 64.172,
    "endTimeInSeconds": 64.406,
    "startFrame": 1925,
    "endFrame": 1932,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 64.406,
    "endTimeInSeconds": 64.674,
    "startFrame": 1932,
    "endFrame": 1940,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "walang",
    "startTimeInSeconds": 64.674,
    "endTimeInSeconds": 64.943,
    "startFrame": 1940,
    "endFrame": 1948,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "pamasahe,",
    "startTimeInSeconds": 64.943,
    "endTimeInSeconds": 65.41,
    "startFrame": 1948,
    "endFrame": 1962,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "dumating",
    "startTimeInSeconds": 65.76,
    "endTimeInSeconds": 66.308,
    "startFrame": 1973,
    "endFrame": 1989,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "pa",
    "startTimeInSeconds": 66.308,
    "endTimeInSeconds": 66.473,
    "startFrame": 1989,
    "endFrame": 1994,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "sakay",
    "startTimeInSeconds": 66.473,
    "endTimeInSeconds": 66.83,
    "startFrame": 1994,
    "endFrame": 2005,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 66.83,
    "endTimeInSeconds": 66.931,
    "startFrame": 2005,
    "endFrame": 2008,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "bagong",
    "startTimeInSeconds": 66.931,
    "endTimeInSeconds": 67.312,
    "startFrame": 2008,
    "endFrame": 2019,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "sasakyan.",
    "startTimeInSeconds": 67.312,
    "endTimeInSeconds": 67.86,
    "startFrame": 2019,
    "endFrame": 2036,
    "speaker": "narrator",
    "sceneId": "r11_car_arrives"
  },
  {
    "word": "May",
    "startTimeInSeconds": 68.41,
    "endTimeInSeconds": 68.571,
    "startFrame": 2052,
    "endFrame": 2057,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "dala",
    "startTimeInSeconds": 68.571,
    "endTimeInSeconds": 68.85,
    "startFrame": 2057,
    "endFrame": 2066,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "pang",
    "startTimeInSeconds": 68.85,
    "endTimeInSeconds": 69.032,
    "startFrame": 2066,
    "endFrame": 2071,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "metro",
    "startTimeInSeconds": 69.032,
    "endTimeInSeconds": 69.332,
    "startFrame": 2071,
    "endFrame": 2080,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 69.332,
    "endTimeInSeconds": 69.493,
    "startFrame": 2080,
    "endFrame": 2085,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "panganay",
    "startTimeInSeconds": 69.493,
    "endTimeInSeconds": 69.954,
    "startFrame": 2085,
    "endFrame": 2099,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "para",
    "startTimeInSeconds": 69.954,
    "endTimeInSeconds": 70.234,
    "startFrame": 2099,
    "endFrame": 2107,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "sukatin",
    "startTimeInSeconds": 70.234,
    "endTimeInSeconds": 70.674,
    "startFrame": 2107,
    "endFrame": 2120,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 70.674,
    "endTimeInSeconds": 70.834,
    "startFrame": 2120,
    "endFrame": 2125,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "lupang",
    "startTimeInSeconds": 70.834,
    "endTimeInSeconds": 71.156,
    "startFrame": 2125,
    "endFrame": 2135,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "katabi",
    "startTimeInSeconds": 71.156,
    "endTimeInSeconds": 71.575,
    "startFrame": 2135,
    "endFrame": 2147,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 71.575,
    "endTimeInSeconds": 71.66,
    "startFrame": 2147,
    "endFrame": 2150,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "bahay.",
    "startTimeInSeconds": 71.66,
    "endTimeInSeconds": 71.96,
    "startFrame": 2150,
    "endFrame": 2159,
    "speaker": "narrator",
    "sceneId": "r12_measure_lot"
  },
  {
    "word": "Habang",
    "startTimeInSeconds": 72.63,
    "endTimeInSeconds": 72.951,
    "startFrame": 2179,
    "endFrame": 2189,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "nagluluto",
    "startTimeInSeconds": 72.951,
    "endTimeInSeconds": 73.531,
    "startFrame": 2189,
    "endFrame": 2206,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "si",
    "startTimeInSeconds": 73.531,
    "endTimeInSeconds": 73.671,
    "startFrame": 2206,
    "endFrame": 2210,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "Aling",
    "startTimeInSeconds": 73.671,
    "endTimeInSeconds": 73.971,
    "startFrame": 2210,
    "endFrame": 2219,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "Rosa,",
    "startTimeInSeconds": 73.971,
    "endTimeInSeconds": 74.25,
    "startFrame": 2219,
    "endFrame": 2228,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "naririnig",
    "startTimeInSeconds": 74.65,
    "endTimeInSeconds": 75.204,
    "startFrame": 2240,
    "endFrame": 2256,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "na",
    "startTimeInSeconds": 75.204,
    "endTimeInSeconds": 75.337,
    "startFrame": 2256,
    "endFrame": 2260,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 75.337,
    "endTimeInSeconds": 75.645,
    "startFrame": 2260,
    "endFrame": 2269,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "nagtatalo",
    "startTimeInSeconds": 75.645,
    "endTimeInSeconds": 76.198,
    "startFrame": 2269,
    "endFrame": 2286,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 76.198,
    "endTimeInSeconds": 76.352,
    "startFrame": 2286,
    "endFrame": 2291,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 76.352,
    "endTimeInSeconds": 76.68,
    "startFrame": 2291,
    "endFrame": 2300,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 76.68,
    "endTimeInSeconds": 76.833,
    "startFrame": 2300,
    "endFrame": 2305,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 76.833,
    "endTimeInSeconds": 77.1,
    "startFrame": 2305,
    "endFrame": 2313,
    "speaker": "narrator",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "\"Sa",
    "startTimeInSeconds": 77.65,
    "endTimeInSeconds": 77.81,
    "startFrame": 2330,
    "endFrame": 2334,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "akin",
    "startTimeInSeconds": 77.81,
    "endTimeInSeconds": 78.131,
    "startFrame": 2334,
    "endFrame": 2344,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "dapat",
    "startTimeInSeconds": 78.131,
    "endTimeInSeconds": 78.476,
    "startFrame": 2344,
    "endFrame": 2354,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "yung",
    "startTimeInSeconds": 78.476,
    "endTimeInSeconds": 78.685,
    "startFrame": 2354,
    "endFrame": 2361,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "bahay!",
    "startTimeInSeconds": 78.685,
    "endTimeInSeconds": 79.03,
    "startFrame": 2361,
    "endFrame": 2371,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "Ako",
    "startTimeInSeconds": 79.28,
    "endTimeInSeconds": 79.559,
    "startFrame": 2378,
    "endFrame": 2387,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 79.559,
    "endTimeInSeconds": 79.732,
    "startFrame": 2387,
    "endFrame": 2392,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "panganay!\"",
    "startTimeInSeconds": 79.732,
    "endTimeInSeconds": 80.23,
    "startFrame": 2392,
    "endFrame": 2407,
    "speaker": "ricardo",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "\"Eh",
    "startTimeInSeconds": 80.72,
    "endTimeInSeconds": 80.854,
    "startFrame": 2422,
    "endFrame": 2426,
    "speaker": "lorna",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "paano",
    "startTimeInSeconds": 80.854,
    "endTimeInSeconds": 81.236,
    "startFrame": 2426,
    "endFrame": 2437,
    "speaker": "lorna",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "naman",
    "startTimeInSeconds": 81.236,
    "endTimeInSeconds": 81.525,
    "startFrame": 2437,
    "endFrame": 2446,
    "speaker": "lorna",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "yung",
    "startTimeInSeconds": 81.525,
    "endTimeInSeconds": 81.699,
    "startFrame": 2446,
    "endFrame": 2451,
    "speaker": "lorna",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "lupa",
    "startTimeInSeconds": 81.699,
    "endTimeInSeconds": 81.967,
    "startFrame": 2451,
    "endFrame": 2459,
    "speaker": "lorna",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 81.967,
    "endTimeInSeconds": 82.102,
    "startFrame": 2459,
    "endFrame": 2463,
    "speaker": "lorna",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "kanto?\"",
    "startTimeInSeconds": 82.102,
    "endTimeInSeconds": 82.39,
    "startFrame": 2463,
    "endFrame": 2472,
    "speaker": "lorna",
    "sceneId": "r13_cooking_argue"
  },
  {
    "word": "\"Ma,",
    "startTimeInSeconds": 82.86,
    "endTimeInSeconds": 83.22,
    "startFrame": 2486,
    "endFrame": 2497,
    "speaker": "mario",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "sana",
    "startTimeInSeconds": 83.52,
    "endTimeInSeconds": 83.806,
    "startFrame": 2506,
    "endFrame": 2514,
    "speaker": "mario",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "pantay-pantay",
    "startTimeInSeconds": 83.806,
    "endTimeInSeconds": 84.464,
    "startFrame": 2514,
    "endFrame": 2534,
    "speaker": "mario",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 84.464,
    "endTimeInSeconds": 84.628,
    "startFrame": 2534,
    "endFrame": 2539,
    "speaker": "mario",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "hatian,",
    "startTimeInSeconds": 84.628,
    "endTimeInSeconds": 85.057,
    "startFrame": 2539,
    "endFrame": 2552,
    "speaker": "mario",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "ha?\"",
    "startTimeInSeconds": 85.057,
    "endTimeInSeconds": 85.2,
    "startFrame": 2552,
    "endFrame": 2556,
    "speaker": "mario",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "Ngumiti",
    "startTimeInSeconds": 85.84,
    "endTimeInSeconds": 86.273,
    "startFrame": 2575,
    "endFrame": 2588,
    "speaker": "narrator",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "lamang",
    "startTimeInSeconds": 86.273,
    "endTimeInSeconds": 86.589,
    "startFrame": 2588,
    "endFrame": 2598,
    "speaker": "narrator",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 86.589,
    "endTimeInSeconds": 86.747,
    "startFrame": 2598,
    "endFrame": 2602,
    "speaker": "narrator",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "matanda.",
    "startTimeInSeconds": 86.747,
    "endTimeInSeconds": 87.18,
    "startFrame": 2602,
    "endFrame": 2615,
    "speaker": "narrator",
    "sceneId": "r14_rosa_smiles_cook"
  },
  {
    "word": "Pagkatapos",
    "startTimeInSeconds": 87.82,
    "endTimeInSeconds": 88.415,
    "startFrame": 2635,
    "endFrame": 2652,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "kumain,",
    "startTimeInSeconds": 88.415,
    "endTimeInSeconds": 88.83,
    "startFrame": 2652,
    "endFrame": 2665,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "inilabas",
    "startTimeInSeconds": 89.18,
    "endTimeInSeconds": 89.74,
    "startFrame": 2675,
    "endFrame": 2692,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "niya",
    "startTimeInSeconds": 89.74,
    "endTimeInSeconds": 90.021,
    "startFrame": 2692,
    "endFrame": 2701,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 90.021,
    "endTimeInSeconds": 90.182,
    "startFrame": 2701,
    "endFrame": 2705,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "isang",
    "startTimeInSeconds": 90.182,
    "endTimeInSeconds": 90.483,
    "startFrame": 2705,
    "endFrame": 2714,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "malaking",
    "startTimeInSeconds": 90.483,
    "endTimeInSeconds": 90.946,
    "startFrame": 2714,
    "endFrame": 2728,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "brown",
    "startTimeInSeconds": 90.946,
    "endTimeInSeconds": 91.15,
    "startFrame": 2728,
    "endFrame": 2734,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "envelope.",
    "startTimeInSeconds": 91.15,
    "endTimeInSeconds": 91.71,
    "startFrame": 2734,
    "endFrame": 2751,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "Agad",
    "startTimeInSeconds": 92.11,
    "endTimeInSeconds": 92.374,
    "startFrame": 2763,
    "endFrame": 2771,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "na",
    "startTimeInSeconds": 92.374,
    "endTimeInSeconds": 92.506,
    "startFrame": 2771,
    "endFrame": 2775,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "nagsilapitan",
    "startTimeInSeconds": 92.506,
    "endTimeInSeconds": 93.207,
    "startFrame": 2775,
    "endFrame": 2796,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 93.207,
    "endTimeInSeconds": 93.359,
    "startFrame": 2796,
    "endFrame": 2801,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "magkakapatid.",
    "startTimeInSeconds": 93.359,
    "endTimeInSeconds": 94.06,
    "startFrame": 2801,
    "endFrame": 2822,
    "speaker": "narrator",
    "sceneId": "r15_brown_envelope"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 94.64,
    "endTimeInSeconds": 94.871,
    "startFrame": 2839,
    "endFrame": 2846,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 94.871,
    "endTimeInSeconds": 95.021,
    "startFrame": 2846,
    "endFrame": 2851,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "buksan",
    "startTimeInSeconds": 95.021,
    "endTimeInSeconds": 95.286,
    "startFrame": 2851,
    "endFrame": 2859,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "niya",
    "startTimeInSeconds": 95.286,
    "endTimeInSeconds": 95.517,
    "startFrame": 2859,
    "endFrame": 2866,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "ito,",
    "startTimeInSeconds": 95.517,
    "endTimeInSeconds": 95.73,
    "startFrame": 2866,
    "endFrame": 2872,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "isang",
    "startTimeInSeconds": 96.23,
    "endTimeInSeconds": 96.549,
    "startFrame": 2887,
    "endFrame": 2896,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "lumang",
    "startTimeInSeconds": 96.549,
    "endTimeInSeconds": 96.891,
    "startFrame": 2896,
    "endFrame": 2907,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "kalendaryo",
    "startTimeInSeconds": 96.891,
    "endTimeInSeconds": 97.529,
    "startFrame": 2907,
    "endFrame": 2926,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "lamang",
    "startTimeInSeconds": 97.529,
    "endTimeInSeconds": 97.87,
    "startFrame": 2926,
    "endFrame": 2936,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 97.87,
    "endTimeInSeconds": 98.041,
    "startFrame": 2936,
    "endFrame": 2941,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "laman.",
    "startTimeInSeconds": 98.041,
    "endTimeInSeconds": 98.36,
    "startFrame": 2941,
    "endFrame": 2951,
    "speaker": "narrator",
    "sceneId": "r16_old_calendar"
  },
  {
    "word": "Kumuha",
    "startTimeInSeconds": 99.0,
    "endTimeInSeconds": 99.402,
    "startFrame": 2970,
    "endFrame": 2982,
    "speaker": "narrator",
    "sceneId": "r17_write_days"
  },
  {
    "word": "siya",
    "startTimeInSeconds": 99.402,
    "endTimeInSeconds": 99.67,
    "startFrame": 2982,
    "endFrame": 2990,
    "speaker": "narrator",
    "sceneId": "r17_write_days"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 99.67,
    "endTimeInSeconds": 99.751,
    "startFrame": 2990,
    "endFrame": 2993,
    "speaker": "narrator",
    "sceneId": "r17_write_days"
  },
  {
    "word": "ballpen",
    "startTimeInSeconds": 99.751,
    "endTimeInSeconds": 100.08,
    "startFrame": 2993,
    "endFrame": 3002,
    "speaker": "narrator",
    "sceneId": "r17_write_days"
  },
  {
    "word": "at",
    "startTimeInSeconds": 100.39,
    "endTimeInSeconds": 100.518,
    "startFrame": 3012,
    "endFrame": 3016,
    "speaker": "narrator",
    "sceneId": "r17_write_days"
  },
  {
    "word": "nagsimulang",
    "startTimeInSeconds": 100.518,
    "endTimeInSeconds": 101.088,
    "startFrame": 3016,
    "endFrame": 3033,
    "speaker": "narrator",
    "sceneId": "r17_write_days"
  },
  {
    "word": "magsulat.",
    "startTimeInSeconds": 101.088,
    "endTimeInSeconds": 101.51,
    "startFrame": 3033,
    "endFrame": 3045,
    "speaker": "narrator",
    "sceneId": "r17_write_days"
  },
  {
    "word": "\"Ricardo,",
    "startTimeInSeconds": 102.25,
    "endTimeInSeconds": 102.85,
    "startFrame": 3068,
    "endFrame": 3086,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 103.28,
    "endTimeInSeconds": 103.482,
    "startFrame": 3098,
    "endFrame": 3104,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "iyo",
    "startTimeInSeconds": 103.482,
    "endTimeInSeconds": 103.854,
    "startFrame": 3104,
    "endFrame": 3116,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 103.854,
    "endTimeInSeconds": 104.086,
    "startFrame": 3116,
    "endFrame": 3123,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "Lunes.\"",
    "startTimeInSeconds": 104.086,
    "endTimeInSeconds": 104.52,
    "startFrame": 3123,
    "endFrame": 3136,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "\"Lorna,",
    "startTimeInSeconds": 105.07,
    "endTimeInSeconds": 105.59,
    "startFrame": 3152,
    "endFrame": 3168,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 105.99,
    "endTimeInSeconds": 106.188,
    "startFrame": 3180,
    "endFrame": 3186,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "iyo",
    "startTimeInSeconds": 106.188,
    "endTimeInSeconds": 106.555,
    "startFrame": 3186,
    "endFrame": 3197,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 106.555,
    "endTimeInSeconds": 106.783,
    "startFrame": 3197,
    "endFrame": 3203,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "Martes.\"",
    "startTimeInSeconds": 106.783,
    "endTimeInSeconds": 107.24,
    "startFrame": 3203,
    "endFrame": 3217,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "\"Mario,",
    "startTimeInSeconds": 107.78,
    "endTimeInSeconds": 108.31,
    "startFrame": 3233,
    "endFrame": 3249,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 108.71,
    "endTimeInSeconds": 108.881,
    "startFrame": 3261,
    "endFrame": 3266,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "iyo",
    "startTimeInSeconds": 108.881,
    "endTimeInSeconds": 109.197,
    "startFrame": 3266,
    "endFrame": 3276,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 109.197,
    "endTimeInSeconds": 109.394,
    "startFrame": 3276,
    "endFrame": 3282,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "Miyerkules.\"",
    "startTimeInSeconds": 109.394,
    "endTimeInSeconds": 110.13,
    "startFrame": 3282,
    "endFrame": 3304,
    "speaker": "rosa",
    "sceneId": "r17_write_days"
  },
  {
    "word": "Nagkatinginan",
    "startTimeInSeconds": 110.73,
    "endTimeInSeconds": 111.445,
    "startFrame": 3322,
    "endFrame": 3343,
    "speaker": "narrator",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 111.445,
    "endTimeInSeconds": 111.595,
    "startFrame": 3343,
    "endFrame": 3348,
    "speaker": "narrator",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "magkakapatid.",
    "startTimeInSeconds": 111.595,
    "endTimeInSeconds": 112.29,
    "startFrame": 3348,
    "endFrame": 3369,
    "speaker": "narrator",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "\"Ma,",
    "startTimeInSeconds": 112.93,
    "endTimeInSeconds": 113.24,
    "startFrame": 3388,
    "endFrame": 3397,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "sandali",
    "startTimeInSeconds": 113.59,
    "endTimeInSeconds": 114.071,
    "startFrame": 3408,
    "endFrame": 3422,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "lang.",
    "startTimeInSeconds": 114.071,
    "endTimeInSeconds": 114.27,
    "startFrame": 3422,
    "endFrame": 3428,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "Kailan",
    "startTimeInSeconds": 114.76,
    "endTimeInSeconds": 115.144,
    "startFrame": 3443,
    "endFrame": 3454,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "po",
    "startTimeInSeconds": 115.144,
    "endTimeInSeconds": 115.272,
    "startFrame": 3454,
    "endFrame": 3458,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "natin",
    "startTimeInSeconds": 115.272,
    "endTimeInSeconds": 115.548,
    "startFrame": 3458,
    "endFrame": 3466,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "paghahatian",
    "startTimeInSeconds": 115.548,
    "endTimeInSeconds": 116.207,
    "startFrame": 3466,
    "endFrame": 3486,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "yung",
    "startTimeInSeconds": 116.207,
    "endTimeInSeconds": 116.374,
    "startFrame": 3486,
    "endFrame": 3491,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "mana?\"",
    "startTimeInSeconds": 116.374,
    "endTimeInSeconds": 116.63,
    "startFrame": 3491,
    "endFrame": 3499,
    "speaker": "ricardo",
    "sceneId": "r18_siblings_confused"
  },
  {
    "word": "Huminto",
    "startTimeInSeconds": 117.33,
    "endTimeInSeconds": 117.743,
    "startFrame": 3520,
    "endFrame": 3532,
    "speaker": "narrator",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 117.743,
    "endTimeInSeconds": 117.873,
    "startFrame": 3532,
    "endFrame": 3536,
    "speaker": "narrator",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "pagsusulat",
    "startTimeInSeconds": 117.873,
    "endTimeInSeconds": 118.437,
    "startFrame": 3536,
    "endFrame": 3553,
    "speaker": "narrator",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 118.437,
    "endTimeInSeconds": 118.587,
    "startFrame": 3553,
    "endFrame": 3558,
    "speaker": "narrator",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "matanda.",
    "startTimeInSeconds": 118.587,
    "endTimeInSeconds": 119.0,
    "startFrame": 3558,
    "endFrame": 3570,
    "speaker": "narrator",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "\"Ito",
    "startTimeInSeconds": 119.64,
    "endTimeInSeconds": 119.945,
    "startFrame": 3589,
    "endFrame": 3598,
    "speaker": "rosa",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "na",
    "startTimeInSeconds": 119.945,
    "endTimeInSeconds": 120.11,
    "startFrame": 3598,
    "endFrame": 3603,
    "speaker": "rosa",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "nga,",
    "startTimeInSeconds": 120.11,
    "endTimeInSeconds": 120.3,
    "startFrame": 3603,
    "endFrame": 3609,
    "speaker": "rosa",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "anak.\"",
    "startTimeInSeconds": 120.3,
    "endTimeInSeconds": 120.63,
    "startFrame": 3609,
    "endFrame": 3619,
    "speaker": "rosa",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "\"Anong",
    "startTimeInSeconds": 121.21,
    "endTimeInSeconds": 121.468,
    "startFrame": 3636,
    "endFrame": 3644,
    "speaker": "ricardo",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "ibig",
    "startTimeInSeconds": 121.468,
    "endTimeInSeconds": 121.707,
    "startFrame": 3644,
    "endFrame": 3651,
    "speaker": "ricardo",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "niyong",
    "startTimeInSeconds": 121.707,
    "endTimeInSeconds": 121.983,
    "startFrame": 3651,
    "endFrame": 3659,
    "speaker": "ricardo",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "sabihin?\"",
    "startTimeInSeconds": 121.983,
    "endTimeInSeconds": 122.36,
    "startFrame": 3659,
    "endFrame": 3671,
    "speaker": "ricardo",
    "sceneId": "r19_ito_na_nga"
  },
  {
    "word": "Dahan-dahang",
    "startTimeInSeconds": 123.01,
    "endTimeInSeconds": 123.639,
    "startFrame": 3690,
    "endFrame": 3709,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "tinanggal",
    "startTimeInSeconds": 123.639,
    "endTimeInSeconds": 124.127,
    "startFrame": 3709,
    "endFrame": 3724,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "ni",
    "startTimeInSeconds": 124.127,
    "endTimeInSeconds": 124.269,
    "startFrame": 3724,
    "endFrame": 3728,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "Aling",
    "startTimeInSeconds": 124.269,
    "endTimeInSeconds": 124.573,
    "startFrame": 3728,
    "endFrame": 3737,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "Rosa",
    "startTimeInSeconds": 124.573,
    "endTimeInSeconds": 124.855,
    "startFrame": 3737,
    "endFrame": 3746,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 124.855,
    "endTimeInSeconds": 125.018,
    "startFrame": 3746,
    "endFrame": 3751,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 125.018,
    "endTimeInSeconds": 125.365,
    "startFrame": 3751,
    "endFrame": 3761,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "salamin.",
    "startTimeInSeconds": 125.365,
    "endTimeInSeconds": 125.81,
    "startFrame": 3761,
    "endFrame": 3774,
    "speaker": "narrator",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "\"Pito",
    "startTimeInSeconds": 126.59,
    "endTimeInSeconds": 126.856,
    "startFrame": 3798,
    "endFrame": 3806,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "kayong",
    "startTimeInSeconds": 126.856,
    "endTimeInSeconds": 127.163,
    "startFrame": 3806,
    "endFrame": 3815,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "magkakapatid.",
    "startTimeInSeconds": 127.163,
    "endTimeInSeconds": 127.87,
    "startFrame": 3815,
    "endFrame": 3836,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "Pito",
    "startTimeInSeconds": 128.5,
    "endTimeInSeconds": 128.803,
    "startFrame": 3855,
    "endFrame": 3864,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "rin",
    "startTimeInSeconds": 128.803,
    "endTimeInSeconds": 128.977,
    "startFrame": 3864,
    "endFrame": 3869,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 128.977,
    "endTimeInSeconds": 129.151,
    "startFrame": 3869,
    "endFrame": 3875,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "araw",
    "startTimeInSeconds": 129.151,
    "endTimeInSeconds": 129.454,
    "startFrame": 3875,
    "endFrame": 3884,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 129.454,
    "endTimeInSeconds": 129.606,
    "startFrame": 3884,
    "endFrame": 3888,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "isang",
    "startTimeInSeconds": 129.606,
    "endTimeInSeconds": 129.931,
    "startFrame": 3888,
    "endFrame": 3898,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "linggo.",
    "startTimeInSeconds": 129.931,
    "endTimeInSeconds": 130.28,
    "startFrame": 3898,
    "endFrame": 3908,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "Baka",
    "startTimeInSeconds": 130.95,
    "endTimeInSeconds": 131.209,
    "startFrame": 3928,
    "endFrame": 3936,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "pwede",
    "startTimeInSeconds": 131.209,
    "endTimeInSeconds": 131.487,
    "startFrame": 3936,
    "endFrame": 3945,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "niyo",
    "startTimeInSeconds": 131.487,
    "endTimeInSeconds": 131.746,
    "startFrame": 3945,
    "endFrame": 3952,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "namang",
    "startTimeInSeconds": 131.746,
    "endTimeInSeconds": 132.043,
    "startFrame": 3952,
    "endFrame": 3961,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "paghatian",
    "startTimeInSeconds": 132.043,
    "endTimeInSeconds": 132.58,
    "startFrame": 3961,
    "endFrame": 3977,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "yung",
    "startTimeInSeconds": 132.58,
    "endTimeInSeconds": 132.749,
    "startFrame": 3977,
    "endFrame": 3982,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 132.749,
    "endTimeInSeconds": 132.898,
    "startFrame": 3982,
    "endFrame": 3987,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "araw",
    "startTimeInSeconds": 132.898,
    "endTimeInSeconds": 133.156,
    "startFrame": 3987,
    "endFrame": 3995,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "na",
    "startTimeInSeconds": 133.156,
    "endTimeInSeconds": 133.286,
    "startFrame": 3995,
    "endFrame": 3999,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "natitira",
    "startTimeInSeconds": 133.286,
    "endTimeInSeconds": 133.803,
    "startFrame": 3999,
    "endFrame": 4014,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 133.803,
    "endTimeInSeconds": 133.932,
    "startFrame": 4014,
    "endFrame": 4018,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "buhay",
    "startTimeInSeconds": 133.932,
    "endTimeInSeconds": 134.211,
    "startFrame": 4018,
    "endFrame": 4026,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "ko?\"",
    "startTimeInSeconds": 134.211,
    "endTimeInSeconds": 134.34,
    "startFrame": 4026,
    "endFrame": 4030,
    "speaker": "rosa",
    "sceneId": "r20_remove_glasses"
  },
  {
    "word": "Biglang",
    "startTimeInSeconds": 135.01,
    "endTimeInSeconds": 135.401,
    "startFrame": 4050,
    "endFrame": 4062,
    "speaker": "narrator",
    "sceneId": "r21_house_silence"
  },
  {
    "word": "tumahimik",
    "startTimeInSeconds": 135.401,
    "endTimeInSeconds": 136.062,
    "startFrame": 4062,
    "endFrame": 4082,
    "speaker": "narrator",
    "sceneId": "r21_house_silence"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 136.062,
    "endTimeInSeconds": 136.245,
    "startFrame": 4082,
    "endFrame": 4087,
    "speaker": "narrator",
    "sceneId": "r21_house_silence"
  },
  {
    "word": "buong",
    "startTimeInSeconds": 136.245,
    "endTimeInSeconds": 136.587,
    "startFrame": 4087,
    "endFrame": 4098,
    "speaker": "narrator",
    "sceneId": "r21_house_silence"
  },
  {
    "word": "bahay.",
    "startTimeInSeconds": 136.587,
    "endTimeInSeconds": 136.93,
    "startFrame": 4098,
    "endFrame": 4108,
    "speaker": "narrator",
    "sceneId": "r21_house_silence"
  },
  {
    "word": "\"Kahit",
    "startTimeInSeconds": 137.63,
    "endTimeInSeconds": 137.987,
    "startFrame": 4129,
    "endFrame": 4140,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "hapunan",
    "startTimeInSeconds": 137.987,
    "endTimeInSeconds": 138.51,
    "startFrame": 4140,
    "endFrame": 4155,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "lang,",
    "startTimeInSeconds": 138.51,
    "endTimeInSeconds": 138.727,
    "startFrame": 4155,
    "endFrame": 4162,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 138.727,
    "endTimeInSeconds": 138.918,
    "startFrame": 4162,
    "endFrame": 4168,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 138.918,
    "endTimeInSeconds": 139.25,
    "startFrame": 4168,
    "endFrame": 4177,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "Kahit",
    "startTimeInSeconds": 139.75,
    "endTimeInSeconds": 140.041,
    "startFrame": 4192,
    "endFrame": 4201,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "hindi",
    "startTimeInSeconds": 140.041,
    "endTimeInSeconds": 140.331,
    "startFrame": 4201,
    "endFrame": 4210,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "na",
    "startTimeInSeconds": 140.331,
    "endTimeInSeconds": 140.466,
    "startFrame": 4210,
    "endFrame": 4214,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "kayo",
    "startTimeInSeconds": 140.466,
    "endTimeInSeconds": 140.737,
    "startFrame": 4214,
    "endFrame": 4222,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "magdala",
    "startTimeInSeconds": 140.737,
    "endTimeInSeconds": 141.162,
    "startFrame": 4222,
    "endFrame": 4235,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 141.162,
    "endTimeInSeconds": 141.244,
    "startFrame": 4235,
    "endFrame": 4237,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "pagkain,",
    "startTimeInSeconds": 141.244,
    "endTimeInSeconds": 141.67,
    "startFrame": 4237,
    "endFrame": 4250,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "ako",
    "startTimeInSeconds": 142.08,
    "endTimeInSeconds": 142.35,
    "startFrame": 4262,
    "endFrame": 4270,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "na",
    "startTimeInSeconds": 142.35,
    "endTimeInSeconds": 142.496,
    "startFrame": 4270,
    "endFrame": 4275,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 142.496,
    "endTimeInSeconds": 142.664,
    "startFrame": 4275,
    "endFrame": 4280,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "magluluto.",
    "startTimeInSeconds": 142.664,
    "endTimeInSeconds": 143.27,
    "startFrame": 4280,
    "endFrame": 4298,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "Gusto",
    "startTimeInSeconds": 143.97,
    "endTimeInSeconds": 144.297,
    "startFrame": 4319,
    "endFrame": 4329,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 144.297,
    "endTimeInSeconds": 144.448,
    "startFrame": 4329,
    "endFrame": 4333,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 144.448,
    "endTimeInSeconds": 144.646,
    "startFrame": 4333,
    "endFrame": 4339,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "sana,",
    "startTimeInSeconds": 144.646,
    "endTimeInSeconds": 144.95,
    "startFrame": 4339,
    "endFrame": 4348,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "bago",
    "startTimeInSeconds": 145.36,
    "endTimeInSeconds": 145.62,
    "startFrame": 4361,
    "endFrame": 4369,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "ako",
    "startTimeInSeconds": 145.62,
    "endTimeInSeconds": 145.86,
    "startFrame": 4369,
    "endFrame": 4376,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "mawala,",
    "startTimeInSeconds": 145.86,
    "endTimeInSeconds": 146.25,
    "startFrame": 4376,
    "endFrame": 4388,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "maranasan",
    "startTimeInSeconds": 146.71,
    "endTimeInSeconds": 147.271,
    "startFrame": 4401,
    "endFrame": 4418,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 147.271,
    "endTimeInSeconds": 147.406,
    "startFrame": 4418,
    "endFrame": 4422,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "ulit",
    "startTimeInSeconds": 147.406,
    "endTimeInSeconds": 147.677,
    "startFrame": 4422,
    "endFrame": 4430,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "na",
    "startTimeInSeconds": 147.677,
    "endTimeInSeconds": 147.812,
    "startFrame": 4430,
    "endFrame": 4434,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "may",
    "startTimeInSeconds": 147.812,
    "endTimeInSeconds": 147.968,
    "startFrame": 4434,
    "endFrame": 4439,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "kasabay",
    "startTimeInSeconds": 147.968,
    "endTimeInSeconds": 148.394,
    "startFrame": 4439,
    "endFrame": 4452,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "akong",
    "startTimeInSeconds": 148.394,
    "endTimeInSeconds": 148.684,
    "startFrame": 4452,
    "endFrame": 4461,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "kumain.\"",
    "startTimeInSeconds": 148.684,
    "endTimeInSeconds": 149.09,
    "startFrame": 4461,
    "endFrame": 4473,
    "speaker": "rosa",
    "sceneId": "r22_just_dinner"
  },
  {
    "word": "Nagsimulang",
    "startTimeInSeconds": 149.7,
    "endTimeInSeconds": 150.334,
    "startFrame": 4491,
    "endFrame": 4510,
    "speaker": "narrator",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "umiyak",
    "startTimeInSeconds": 150.334,
    "endTimeInSeconds": 150.76,
    "startFrame": 4510,
    "endFrame": 4523,
    "speaker": "narrator",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 150.76,
    "endTimeInSeconds": 150.924,
    "startFrame": 4523,
    "endFrame": 4528,
    "speaker": "narrator",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "bunso.",
    "startTimeInSeconds": 150.924,
    "endTimeInSeconds": 151.23,
    "startFrame": 4528,
    "endFrame": 4537,
    "speaker": "narrator",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "\"Ma,",
    "startTimeInSeconds": 151.84,
    "endTimeInSeconds": 152.19,
    "startFrame": 4555,
    "endFrame": 4566,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "bakit",
    "startTimeInSeconds": 152.68,
    "endTimeInSeconds": 152.949,
    "startFrame": 4580,
    "endFrame": 4588,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "hindi",
    "startTimeInSeconds": 152.949,
    "endTimeInSeconds": 153.218,
    "startFrame": 4588,
    "endFrame": 4597,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "niyo",
    "startTimeInSeconds": 153.218,
    "endTimeInSeconds": 153.468,
    "startFrame": 4597,
    "endFrame": 4604,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "po",
    "startTimeInSeconds": 153.468,
    "endTimeInSeconds": 153.593,
    "startFrame": 4604,
    "endFrame": 4608,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "sinabi",
    "startTimeInSeconds": 153.593,
    "endTimeInSeconds": 153.968,
    "startFrame": 4608,
    "endFrame": 4619,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 153.968,
    "endTimeInSeconds": 154.093,
    "startFrame": 4619,
    "endFrame": 4623,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "amin",
    "startTimeInSeconds": 154.093,
    "endTimeInSeconds": 154.343,
    "startFrame": 4623,
    "endFrame": 4630,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "na",
    "startTimeInSeconds": 154.343,
    "endTimeInSeconds": 154.468,
    "startFrame": 4630,
    "endFrame": 4634,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "nalulungkot",
    "startTimeInSeconds": 154.468,
    "endTimeInSeconds": 155.025,
    "startFrame": 4634,
    "endFrame": 4651,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "na",
    "startTimeInSeconds": 155.025,
    "endTimeInSeconds": 155.15,
    "startFrame": 4651,
    "endFrame": 4654,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "pala",
    "startTimeInSeconds": 155.15,
    "endTimeInSeconds": 155.4,
    "startFrame": 4654,
    "endFrame": 4662,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "kayo?\"",
    "startTimeInSeconds": 155.4,
    "endTimeInSeconds": 155.65,
    "startFrame": 4662,
    "endFrame": 4669,
    "speaker": "mario",
    "sceneId": "r23_bunso_cries"
  },
  {
    "word": "Ngumiti",
    "startTimeInSeconds": 156.28,
    "endTimeInSeconds": 156.737,
    "startFrame": 4688,
    "endFrame": 4702,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 156.737,
    "endTimeInSeconds": 156.903,
    "startFrame": 4702,
    "endFrame": 4707,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "matanda",
    "startTimeInSeconds": 156.903,
    "endTimeInSeconds": 157.36,
    "startFrame": 4707,
    "endFrame": 4721,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "habang",
    "startTimeInSeconds": 157.71,
    "endTimeInSeconds": 158.029,
    "startFrame": 4731,
    "endFrame": 4741,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "pinupunasan",
    "startTimeInSeconds": 158.029,
    "endTimeInSeconds": 158.743,
    "startFrame": 4741,
    "endFrame": 4762,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 158.743,
    "endTimeInSeconds": 158.903,
    "startFrame": 4762,
    "endFrame": 4767,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 158.903,
    "endTimeInSeconds": 159.243,
    "startFrame": 4767,
    "endFrame": 4777,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 159.243,
    "endTimeInSeconds": 159.403,
    "startFrame": 4777,
    "endFrame": 4782,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "luha.",
    "startTimeInSeconds": 159.403,
    "endTimeInSeconds": 159.68,
    "startFrame": 4782,
    "endFrame": 4790,
    "speaker": "narrator",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "\"Anak,",
    "startTimeInSeconds": 160.26,
    "endTimeInSeconds": 160.72,
    "startFrame": 4808,
    "endFrame": 4822,
    "speaker": "rosa",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "araw-araw",
    "startTimeInSeconds": 161.26,
    "endTimeInSeconds": 161.839,
    "startFrame": 4838,
    "endFrame": 4855,
    "speaker": "rosa",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 161.839,
    "endTimeInSeconds": 161.984,
    "startFrame": 4855,
    "endFrame": 4860,
    "speaker": "rosa",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "namang",
    "startTimeInSeconds": 161.984,
    "endTimeInSeconds": 162.317,
    "startFrame": 4860,
    "endFrame": 4870,
    "speaker": "rosa",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "sinasabi",
    "startTimeInSeconds": 162.317,
    "endTimeInSeconds": 162.896,
    "startFrame": 4870,
    "endFrame": 4887,
    "speaker": "rosa",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 162.896,
    "endTimeInSeconds": 163.041,
    "startFrame": 4887,
    "endFrame": 4891,
    "speaker": "rosa",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "inyo.\"",
    "startTimeInSeconds": 163.041,
    "endTimeInSeconds": 163.33,
    "startFrame": 4891,
    "endFrame": 4900,
    "speaker": "rosa",
    "sceneId": "r24_wipes_tears"
  },
  {
    "word": "Kinuha",
    "startTimeInSeconds": 163.91,
    "endTimeInSeconds": 164.286,
    "startFrame": 4917,
    "endFrame": 4929,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "niya",
    "startTimeInSeconds": 164.286,
    "endTimeInSeconds": 164.537,
    "startFrame": 4929,
    "endFrame": 4936,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 164.537,
    "endTimeInSeconds": 164.681,
    "startFrame": 4936,
    "endFrame": 4940,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 164.681,
    "endTimeInSeconds": 164.988,
    "startFrame": 4940,
    "endFrame": 4950,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "lumang",
    "startTimeInSeconds": 164.988,
    "endTimeInSeconds": 165.277,
    "startFrame": 4950,
    "endFrame": 4958,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "cellphone",
    "startTimeInSeconds": 165.277,
    "endTimeInSeconds": 165.71,
    "startFrame": 4958,
    "endFrame": 4971,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "at",
    "startTimeInSeconds": 166.07,
    "endTimeInSeconds": 166.203,
    "startFrame": 4982,
    "endFrame": 4986,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "ipinakita",
    "startTimeInSeconds": 166.203,
    "endTimeInSeconds": 166.848,
    "startFrame": 4986,
    "endFrame": 5005,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 166.848,
    "endTimeInSeconds": 167.001,
    "startFrame": 5005,
    "endFrame": 5010,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "kanilang",
    "startTimeInSeconds": 167.001,
    "endTimeInSeconds": 167.44,
    "startFrame": 5010,
    "endFrame": 5023,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "group",
    "startTimeInSeconds": 167.44,
    "endTimeInSeconds": 167.727,
    "startFrame": 5023,
    "endFrame": 5032,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "chat.",
    "startTimeInSeconds": 167.727,
    "endTimeInSeconds": 167.9,
    "startFrame": 5032,
    "endFrame": 5037,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "Puro",
    "startTimeInSeconds": 168.52,
    "endTimeInSeconds": 168.798,
    "startFrame": 5056,
    "endFrame": 5064,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "mensahe",
    "startTimeInSeconds": 168.798,
    "endTimeInSeconds": 169.236,
    "startFrame": 5064,
    "endFrame": 5077,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "niya",
    "startTimeInSeconds": 169.236,
    "endTimeInSeconds": 169.513,
    "startFrame": 5077,
    "endFrame": 5085,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 169.513,
    "endTimeInSeconds": 169.673,
    "startFrame": 5085,
    "endFrame": 5090,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "laman",
    "startTimeInSeconds": 169.673,
    "endTimeInSeconds": 169.972,
    "startFrame": 5090,
    "endFrame": 5099,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "nito.",
    "startTimeInSeconds": 169.972,
    "endTimeInSeconds": 170.25,
    "startFrame": 5099,
    "endFrame": 5107,
    "speaker": "narrator",
    "sceneId": "r25_old_phone_chat"
  },
  {
    "word": "\"Mga",
    "startTimeInSeconds": 171.08,
    "endTimeInSeconds": 171.288,
    "startFrame": 5132,
    "endFrame": 5139,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "anak,",
    "startTimeInSeconds": 171.288,
    "endTimeInSeconds": 171.65,
    "startFrame": 5139,
    "endFrame": 5150,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "dadagdagan",
    "startTimeInSeconds": 172.08,
    "endTimeInSeconds": 172.648,
    "startFrame": 5162,
    "endFrame": 5179,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 172.648,
    "endTimeInSeconds": 172.78,
    "startFrame": 5179,
    "endFrame": 5183,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "ba",
    "startTimeInSeconds": 172.78,
    "endTimeInSeconds": 172.912,
    "startFrame": 5183,
    "endFrame": 5187,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 172.912,
    "endTimeInSeconds": 173.064,
    "startFrame": 5187,
    "endFrame": 5192,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "sinaing?",
    "startTimeInSeconds": 173.064,
    "endTimeInSeconds": 173.48,
    "startFrame": 5192,
    "endFrame": 5204,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "May",
    "startTimeInSeconds": 174.08,
    "endTimeInSeconds": 174.23,
    "startFrame": 5222,
    "endFrame": 5227,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "uuwi",
    "startTimeInSeconds": 174.23,
    "endTimeInSeconds": 174.581,
    "startFrame": 5227,
    "endFrame": 5237,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "ba",
    "startTimeInSeconds": 174.581,
    "endTimeInSeconds": 174.711,
    "startFrame": 5237,
    "endFrame": 5241,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "ngayong",
    "startTimeInSeconds": 174.711,
    "endTimeInSeconds": 175.03,
    "startFrame": 5241,
    "endFrame": 5251,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "gabi?",
    "startTimeInSeconds": 175.03,
    "endTimeInSeconds": 175.29,
    "startFrame": 5251,
    "endFrame": 5259,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "Nagluto",
    "startTimeInSeconds": 175.91,
    "endTimeInSeconds": 176.378,
    "startFrame": 5277,
    "endFrame": 5291,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "ako",
    "startTimeInSeconds": 176.378,
    "endTimeInSeconds": 176.652,
    "startFrame": 5291,
    "endFrame": 5300,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 176.652,
    "endTimeInSeconds": 176.742,
    "startFrame": 5300,
    "endFrame": 5302,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "paborito",
    "startTimeInSeconds": 176.742,
    "endTimeInSeconds": 177.336,
    "startFrame": 5302,
    "endFrame": 5320,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "niyong",
    "startTimeInSeconds": 177.336,
    "endTimeInSeconds": 177.677,
    "startFrame": 5320,
    "endFrame": 5330,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "adobo.",
    "startTimeInSeconds": 177.677,
    "endTimeInSeconds": 178.1,
    "startFrame": 5330,
    "endFrame": 5343,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "Anak,",
    "startTimeInSeconds": 178.75,
    "endTimeInSeconds": 179.14,
    "startFrame": 5362,
    "endFrame": 5374,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "kahit",
    "startTimeInSeconds": 179.52,
    "endTimeInSeconds": 179.836,
    "startFrame": 5386,
    "endFrame": 5395,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "sino",
    "startTimeInSeconds": 179.836,
    "endTimeInSeconds": 180.13,
    "startFrame": 5395,
    "endFrame": 5404,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 180.13,
    "endTimeInSeconds": 180.276,
    "startFrame": 5404,
    "endFrame": 5408,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "inyo,",
    "startTimeInSeconds": 180.276,
    "endTimeInSeconds": 180.57,
    "startFrame": 5408,
    "endFrame": 5417,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "daan",
    "startTimeInSeconds": 180.81,
    "endTimeInSeconds": 181.112,
    "startFrame": 5424,
    "endFrame": 5433,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "naman",
    "startTimeInSeconds": 181.112,
    "endTimeInSeconds": 181.438,
    "startFrame": 5433,
    "endFrame": 5443,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "kayo.\"",
    "startTimeInSeconds": 181.438,
    "endTimeInSeconds": 181.74,
    "startFrame": 5443,
    "endFrame": 5452,
    "speaker": "rosa",
    "sceneId": "r26_chat_scroll"
  },
  {
    "word": "At",
    "startTimeInSeconds": 182.47,
    "endTimeInSeconds": 182.616,
    "startFrame": 5474,
    "endFrame": 5478,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 182.616,
    "endTimeInSeconds": 182.762,
    "startFrame": 5478,
    "endFrame": 5483,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "loob",
    "startTimeInSeconds": 182.762,
    "endTimeInSeconds": 183.054,
    "startFrame": 5483,
    "endFrame": 5492,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 183.054,
    "endTimeInSeconds": 183.142,
    "startFrame": 5492,
    "endFrame": 5494,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "ilang",
    "startTimeInSeconds": 183.142,
    "endTimeInSeconds": 183.456,
    "startFrame": 5494,
    "endFrame": 5504,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "buwan,",
    "startTimeInSeconds": 183.456,
    "endTimeInSeconds": 183.77,
    "startFrame": 5504,
    "endFrame": 5513,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "iisang",
    "startTimeInSeconds": 184.25,
    "endTimeInSeconds": 184.681,
    "startFrame": 5528,
    "endFrame": 5540,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "mensahe",
    "startTimeInSeconds": 184.681,
    "endTimeInSeconds": 185.133,
    "startFrame": 5540,
    "endFrame": 5554,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "lamang",
    "startTimeInSeconds": 185.133,
    "endTimeInSeconds": 185.463,
    "startFrame": 5554,
    "endFrame": 5564,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 185.463,
    "endTimeInSeconds": 185.629,
    "startFrame": 5564,
    "endFrame": 5569,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "sinagot",
    "startTimeInSeconds": 185.629,
    "endTimeInSeconds": 186.081,
    "startFrame": 5569,
    "endFrame": 5582,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "nilang",
    "startTimeInSeconds": 186.081,
    "endTimeInSeconds": 186.411,
    "startFrame": 5582,
    "endFrame": 5592,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "lahat:",
    "startTimeInSeconds": 186.411,
    "endTimeInSeconds": 186.72,
    "startFrame": 5592,
    "endFrame": 5602,
    "speaker": "narrator",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "\"Hahatiin",
    "startTimeInSeconds": 187.53,
    "endTimeInSeconds": 188.181,
    "startFrame": 5626,
    "endFrame": 5645,
    "speaker": "rosa",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 188.181,
    "endTimeInSeconds": 188.344,
    "startFrame": 5645,
    "endFrame": 5650,
    "speaker": "rosa",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "na",
    "startTimeInSeconds": 188.344,
    "endTimeInSeconds": 188.507,
    "startFrame": 5650,
    "endFrame": 5655,
    "speaker": "rosa",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 188.507,
    "endTimeInSeconds": 188.694,
    "startFrame": 5655,
    "endFrame": 5661,
    "speaker": "rosa",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "mana.\"",
    "startTimeInSeconds": 188.694,
    "endTimeInSeconds": 189.02,
    "startFrame": 5661,
    "endFrame": 5671,
    "speaker": "rosa",
    "sceneId": "r27_only_one_reply"
  },
  {
    "word": "Napayuko",
    "startTimeInSeconds": 189.87,
    "endTimeInSeconds": 190.409,
    "startFrame": 5696,
    "endFrame": 5712,
    "speaker": "narrator",
    "sceneId": "r28_heads_bowed"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 190.409,
    "endTimeInSeconds": 190.565,
    "startFrame": 5712,
    "endFrame": 5717,
    "speaker": "narrator",
    "sceneId": "r28_heads_bowed"
  },
  {
    "word": "magkakapatid.",
    "startTimeInSeconds": 190.565,
    "endTimeInSeconds": 191.28,
    "startFrame": 5717,
    "endFrame": 5738,
    "speaker": "narrator",
    "sceneId": "r28_heads_bowed"
  },
  {
    "word": "Pero",
    "startTimeInSeconds": 191.94,
    "endTimeInSeconds": 192.2,
    "startFrame": 5758,
    "endFrame": 5766,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 192.2,
    "endTimeInSeconds": 192.35,
    "startFrame": 5766,
    "endFrame": 5770,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "tuluyang",
    "startTimeInSeconds": 192.35,
    "endTimeInSeconds": 192.78,
    "startFrame": 5770,
    "endFrame": 5783,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "nagpaiyak",
    "startTimeInSeconds": 192.78,
    "endTimeInSeconds": 193.32,
    "startFrame": 5783,
    "endFrame": 5800,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 193.32,
    "endTimeInSeconds": 193.45,
    "startFrame": 5800,
    "endFrame": 5803,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "kanila",
    "startTimeInSeconds": 193.45,
    "endTimeInSeconds": 193.84,
    "startFrame": 5803,
    "endFrame": 5815,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "ay",
    "startTimeInSeconds": 194.22,
    "endTimeInSeconds": 194.36,
    "startFrame": 5827,
    "endFrame": 5831,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "nang",
    "startTimeInSeconds": 194.36,
    "endTimeInSeconds": 194.543,
    "startFrame": 5831,
    "endFrame": 5836,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "tumayo",
    "startTimeInSeconds": 194.543,
    "endTimeInSeconds": 194.965,
    "startFrame": 5836,
    "endFrame": 5849,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 194.965,
    "endTimeInSeconds": 195.126,
    "startFrame": 5849,
    "endFrame": 5854,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "panganay",
    "startTimeInSeconds": 195.126,
    "endTimeInSeconds": 195.59,
    "startFrame": 5854,
    "endFrame": 5868,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "at",
    "startTimeInSeconds": 195.85,
    "endTimeInSeconds": 195.994,
    "startFrame": 5876,
    "endFrame": 5880,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "pumunta",
    "startTimeInSeconds": 195.994,
    "endTimeInSeconds": 196.446,
    "startFrame": 5880,
    "endFrame": 5893,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 196.446,
    "endTimeInSeconds": 196.589,
    "startFrame": 5893,
    "endFrame": 5898,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "kusina.",
    "startTimeInSeconds": 196.589,
    "endTimeInSeconds": 197.02,
    "startFrame": 5898,
    "endFrame": 5911,
    "speaker": "narrator",
    "sceneId": "r29_panganay_kitchen"
  },
  {
    "word": "\"Ma,",
    "startTimeInSeconds": 197.81,
    "endTimeInSeconds": 198.13,
    "startFrame": 5934,
    "endFrame": 5944,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "dito",
    "startTimeInSeconds": 198.67,
    "endTimeInSeconds": 198.918,
    "startFrame": 5960,
    "endFrame": 5968,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "po",
    "startTimeInSeconds": 198.918,
    "endTimeInSeconds": 199.042,
    "startFrame": 5968,
    "endFrame": 5971,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "kaming",
    "startTimeInSeconds": 199.042,
    "endTimeInSeconds": 199.327,
    "startFrame": 5971,
    "endFrame": 5980,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "lahat",
    "startTimeInSeconds": 199.327,
    "endTimeInSeconds": 199.594,
    "startFrame": 5980,
    "endFrame": 5988,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "matutulog",
    "startTimeInSeconds": 199.594,
    "endTimeInSeconds": 200.108,
    "startFrame": 5988,
    "endFrame": 6003,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "ngayong",
    "startTimeInSeconds": 200.108,
    "endTimeInSeconds": 200.412,
    "startFrame": 6003,
    "endFrame": 6012,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "gabi.",
    "startTimeInSeconds": 200.412,
    "endTimeInSeconds": 200.66,
    "startFrame": 6012,
    "endFrame": 6020,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "Ako",
    "startTimeInSeconds": 201.23,
    "endTimeInSeconds": 201.488,
    "startFrame": 6037,
    "endFrame": 6045,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "na",
    "startTimeInSeconds": 201.488,
    "endTimeInSeconds": 201.628,
    "startFrame": 6045,
    "endFrame": 6049,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 201.628,
    "endTimeInSeconds": 201.789,
    "startFrame": 6049,
    "endFrame": 6054,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "magsasaing",
    "startTimeInSeconds": 201.789,
    "endTimeInSeconds": 202.39,
    "startFrame": 6054,
    "endFrame": 6072,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "para",
    "startTimeInSeconds": 202.39,
    "endTimeInSeconds": 202.669,
    "startFrame": 6072,
    "endFrame": 6080,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "bukas.",
    "startTimeInSeconds": 202.669,
    "endTimeInSeconds": 202.97,
    "startFrame": 6080,
    "endFrame": 6089,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "Ilang",
    "startTimeInSeconds": 203.51,
    "endTimeInSeconds": 203.817,
    "startFrame": 6105,
    "endFrame": 6115,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "takal",
    "startTimeInSeconds": 203.817,
    "endTimeInSeconds": 204.124,
    "startFrame": 6115,
    "endFrame": 6124,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "po",
    "startTimeInSeconds": 204.124,
    "endTimeInSeconds": 204.267,
    "startFrame": 6124,
    "endFrame": 6128,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "ba?\"",
    "startTimeInSeconds": 204.267,
    "endTimeInSeconds": 204.41,
    "startFrame": 6128,
    "endFrame": 6132,
    "speaker": "ricardo",
    "sceneId": "r30_ilang_takal"
  },
  {
    "word": "Sandaling",
    "startTimeInSeconds": 205.23,
    "endTimeInSeconds": 205.728,
    "startFrame": 6157,
    "endFrame": 6172,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "natahimik",
    "startTimeInSeconds": 205.728,
    "endTimeInSeconds": 206.327,
    "startFrame": 6172,
    "endFrame": 6190,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "si",
    "startTimeInSeconds": 206.327,
    "endTimeInSeconds": 206.471,
    "startFrame": 6190,
    "endFrame": 6194,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "Aling",
    "startTimeInSeconds": 206.471,
    "endTimeInSeconds": 206.782,
    "startFrame": 6194,
    "endFrame": 6203,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "Rosa.",
    "startTimeInSeconds": 206.782,
    "endTimeInSeconds": 207.07,
    "startFrame": 6203,
    "endFrame": 6212,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "Pagkatapos,",
    "startTimeInSeconds": 207.68,
    "endTimeInSeconds": 208.4,
    "startFrame": 6230,
    "endFrame": 6252,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "napangiti",
    "startTimeInSeconds": 208.8,
    "endTimeInSeconds": 209.38,
    "startFrame": 6264,
    "endFrame": 6281,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "siya",
    "startTimeInSeconds": 209.38,
    "endTimeInSeconds": 209.66,
    "startFrame": 6281,
    "endFrame": 6290,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "habang",
    "startTimeInSeconds": 209.96,
    "endTimeInSeconds": 210.299,
    "startFrame": 6299,
    "endFrame": 6309,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "tumutulo",
    "startTimeInSeconds": 210.299,
    "endTimeInSeconds": 210.887,
    "startFrame": 6309,
    "endFrame": 6327,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 210.887,
    "endTimeInSeconds": 211.056,
    "startFrame": 6327,
    "endFrame": 6332,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "kanyang",
    "startTimeInSeconds": 211.056,
    "endTimeInSeconds": 211.417,
    "startFrame": 6332,
    "endFrame": 6343,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 211.417,
    "endTimeInSeconds": 211.586,
    "startFrame": 6343,
    "endFrame": 6348,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "luha.",
    "startTimeInSeconds": 211.586,
    "endTimeInSeconds": 211.88,
    "startFrame": 6348,
    "endFrame": 6356,
    "speaker": "narrator",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "\"Sandali",
    "startTimeInSeconds": 212.59,
    "endTimeInSeconds": 213.122,
    "startFrame": 6378,
    "endFrame": 6394,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "lang,",
    "startTimeInSeconds": 213.122,
    "endTimeInSeconds": 213.342,
    "startFrame": 6394,
    "endFrame": 6400,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "anak.",
    "startTimeInSeconds": 213.342,
    "endTimeInSeconds": 213.68,
    "startFrame": 6400,
    "endFrame": 6410,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "Nakalimutan",
    "startTimeInSeconds": 214.35,
    "endTimeInSeconds": 215.049,
    "startFrame": 6430,
    "endFrame": 6451,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "ko",
    "startTimeInSeconds": 215.049,
    "endTimeInSeconds": 215.185,
    "startFrame": 6451,
    "endFrame": 6456,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "na",
    "startTimeInSeconds": 215.185,
    "endTimeInSeconds": 215.321,
    "startFrame": 6456,
    "endFrame": 6460,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "kung",
    "startTimeInSeconds": 215.321,
    "endTimeInSeconds": 215.498,
    "startFrame": 6460,
    "endFrame": 6465,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "ilang",
    "startTimeInSeconds": 215.498,
    "endTimeInSeconds": 215.79,
    "startFrame": 6465,
    "endFrame": 6474,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "takal",
    "startTimeInSeconds": 215.79,
    "endTimeInSeconds": 216.082,
    "startFrame": 6474,
    "endFrame": 6482,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 216.082,
    "endTimeInSeconds": 216.238,
    "startFrame": 6482,
    "endFrame": 6487,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "bigas",
    "startTimeInSeconds": 216.238,
    "endTimeInSeconds": 216.53,
    "startFrame": 6487,
    "endFrame": 6496,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "kapag",
    "startTimeInSeconds": 216.78,
    "endTimeInSeconds": 217.121,
    "startFrame": 6503,
    "endFrame": 6514,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "kumpleto",
    "startTimeInSeconds": 217.121,
    "endTimeInSeconds": 217.643,
    "startFrame": 6514,
    "endFrame": 6529,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "tayo.\"",
    "startTimeInSeconds": 217.643,
    "endTimeInSeconds": 217.96,
    "startFrame": 6529,
    "endFrame": 6539,
    "speaker": "rosa",
    "sceneId": "r31_rosa_happy_tears"
  },
  {
    "word": "Kaya",
    "startTimeInSeconds": 218.79,
    "endTimeInSeconds": 219.107,
    "startFrame": 6564,
    "endFrame": 6573,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 219.107,
    "endTimeInSeconds": 219.289,
    "startFrame": 6573,
    "endFrame": 6579,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "aral",
    "startTimeInSeconds": 219.289,
    "endTimeInSeconds": 219.606,
    "startFrame": 6579,
    "endFrame": 6588,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 219.606,
    "endTimeInSeconds": 219.764,
    "startFrame": 6588,
    "endFrame": 6593,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "kwentong",
    "startTimeInSeconds": 219.764,
    "endTimeInSeconds": 220.177,
    "startFrame": 6593,
    "endFrame": 6605,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "ito,",
    "startTimeInSeconds": 220.177,
    "endTimeInSeconds": 220.47,
    "startFrame": 6605,
    "endFrame": 6614,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "huwag",
    "startTimeInSeconds": 221.06,
    "endTimeInSeconds": 221.357,
    "startFrame": 6632,
    "endFrame": 6641,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "nating",
    "startTimeInSeconds": 221.357,
    "endTimeInSeconds": 221.674,
    "startFrame": 6641,
    "endFrame": 6650,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "hintaying",
    "startTimeInSeconds": 221.674,
    "endTimeInSeconds": 222.151,
    "startFrame": 6650,
    "endFrame": 6665,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "magkaroon",
    "startTimeInSeconds": 222.151,
    "endTimeInSeconds": 222.724,
    "startFrame": 6665,
    "endFrame": 6682,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 222.724,
    "endTimeInSeconds": 222.807,
    "startFrame": 6682,
    "endFrame": 6684,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "mamanahin",
    "startTimeInSeconds": 222.807,
    "endTimeInSeconds": 223.38,
    "startFrame": 6684,
    "endFrame": 6701,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "bago",
    "startTimeInSeconds": 223.71,
    "endTimeInSeconds": 224.004,
    "startFrame": 6711,
    "endFrame": 6720,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "tayo",
    "startTimeInSeconds": 224.004,
    "endTimeInSeconds": 224.298,
    "startFrame": 6720,
    "endFrame": 6729,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "matutong",
    "startTimeInSeconds": 224.298,
    "endTimeInSeconds": 224.783,
    "startFrame": 6729,
    "endFrame": 6744,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "umuwi",
    "startTimeInSeconds": 224.783,
    "endTimeInSeconds": 225.202,
    "startFrame": 6744,
    "endFrame": 6756,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 225.202,
    "endTimeInSeconds": 225.349,
    "startFrame": 6756,
    "endFrame": 6760,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "ating",
    "startTimeInSeconds": 225.349,
    "endTimeInSeconds": 225.665,
    "startFrame": 6760,
    "endFrame": 6770,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "mga",
    "startTimeInSeconds": 225.665,
    "endTimeInSeconds": 225.835,
    "startFrame": 6770,
    "endFrame": 6775,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "magulang.",
    "startTimeInSeconds": 225.835,
    "endTimeInSeconds": 226.32,
    "startFrame": 6775,
    "endFrame": 6790,
    "speaker": "narrator",
    "sceneId": "r32_moral_huwag_hintay"
  },
  {
    "word": "Habang",
    "startTimeInSeconds": 227.0,
    "endTimeInSeconds": 227.333,
    "startFrame": 6810,
    "endFrame": 6820,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "lumalaki",
    "startTimeInSeconds": 227.333,
    "endTimeInSeconds": 227.911,
    "startFrame": 6820,
    "endFrame": 6837,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "tayo,",
    "startTimeInSeconds": 227.911,
    "endTimeInSeconds": 228.2,
    "startFrame": 6837,
    "endFrame": 6846,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "tumatanda",
    "startTimeInSeconds": 228.59,
    "endTimeInSeconds": 229.227,
    "startFrame": 6858,
    "endFrame": 6877,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "rin",
    "startTimeInSeconds": 229.227,
    "endTimeInSeconds": 229.403,
    "startFrame": 6877,
    "endFrame": 6882,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "sila.",
    "startTimeInSeconds": 229.403,
    "endTimeInSeconds": 229.71,
    "startFrame": 6882,
    "endFrame": 6891,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "At",
    "startTimeInSeconds": 230.23,
    "endTimeInSeconds": 230.376,
    "startFrame": 6907,
    "endFrame": 6911,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "habang",
    "startTimeInSeconds": 230.376,
    "endTimeInSeconds": 230.713,
    "startFrame": 6911,
    "endFrame": 6921,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "nangangarap",
    "startTimeInSeconds": 230.713,
    "endTimeInSeconds": 231.363,
    "startFrame": 6921,
    "endFrame": 6941,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "tayong",
    "startTimeInSeconds": 231.363,
    "endTimeInSeconds": 231.7,
    "startFrame": 6941,
    "endFrame": 6951,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "mabigyan",
    "startTimeInSeconds": 231.7,
    "endTimeInSeconds": 232.182,
    "startFrame": 6951,
    "endFrame": 6965,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "sila",
    "startTimeInSeconds": 232.182,
    "endTimeInSeconds": 232.475,
    "startFrame": 6965,
    "endFrame": 6974,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "ng",
    "startTimeInSeconds": 232.475,
    "endTimeInSeconds": 232.563,
    "startFrame": 6974,
    "endFrame": 6977,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "malaking",
    "startTimeInSeconds": 232.563,
    "endTimeInSeconds": 233.046,
    "startFrame": 6977,
    "endFrame": 6991,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "bahay,",
    "startTimeInSeconds": 233.046,
    "endTimeInSeconds": 233.36,
    "startFrame": 6991,
    "endFrame": 7001,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "baka",
    "startTimeInSeconds": 233.87,
    "endTimeInSeconds": 234.136,
    "startFrame": 7016,
    "endFrame": 7024,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 234.136,
    "endTimeInSeconds": 234.288,
    "startFrame": 7024,
    "endFrame": 7029,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "tanging",
    "startTimeInSeconds": 234.288,
    "endTimeInSeconds": 234.614,
    "startFrame": 7029,
    "endFrame": 7038,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "hinihiling",
    "startTimeInSeconds": 234.614,
    "endTimeInSeconds": 235.186,
    "startFrame": 7038,
    "endFrame": 7056,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 235.186,
    "endTimeInSeconds": 235.359,
    "startFrame": 7056,
    "endFrame": 7061,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "pala",
    "startTimeInSeconds": 235.359,
    "endTimeInSeconds": 235.624,
    "startFrame": 7061,
    "endFrame": 7069,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "nila",
    "startTimeInSeconds": 235.624,
    "endTimeInSeconds": 235.89,
    "startFrame": 7069,
    "endFrame": 7077,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "ay",
    "startTimeInSeconds": 236.3,
    "endTimeInSeconds": 236.446,
    "startFrame": 7089,
    "endFrame": 7093,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "may",
    "startTimeInSeconds": 236.446,
    "endTimeInSeconds": 236.614,
    "startFrame": 7093,
    "endFrame": 7098,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "makasama",
    "startTimeInSeconds": 236.614,
    "endTimeInSeconds": 237.199,
    "startFrame": 7098,
    "endFrame": 7116,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 237.199,
    "endTimeInSeconds": 237.345,
    "startFrame": 7116,
    "endFrame": 7120,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "loob",
    "startTimeInSeconds": 237.345,
    "endTimeInSeconds": 237.638,
    "startFrame": 7120,
    "endFrame": 7129,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "nito.",
    "startTimeInSeconds": 237.638,
    "endTimeInSeconds": 237.93,
    "startFrame": 7129,
    "endFrame": 7138,
    "speaker": "narrator",
    "sceneId": "r33_moral_grow_old"
  },
  {
    "word": "Kaya",
    "startTimeInSeconds": 238.64,
    "endTimeInSeconds": 238.929,
    "startFrame": 7159,
    "endFrame": 7168,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "sa",
    "startTimeInSeconds": 238.929,
    "endTimeInSeconds": 239.074,
    "startFrame": 7168,
    "endFrame": 7172,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "susunod",
    "startTimeInSeconds": 239.074,
    "endTimeInSeconds": 239.529,
    "startFrame": 7172,
    "endFrame": 7186,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "na",
    "startTimeInSeconds": 239.529,
    "endTimeInSeconds": 239.673,
    "startFrame": 7186,
    "endFrame": 7190,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "magtanong",
    "startTimeInSeconds": 239.673,
    "endTimeInSeconds": 240.173,
    "startFrame": 7190,
    "endFrame": 7205,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 240.173,
    "endTimeInSeconds": 240.339,
    "startFrame": 7205,
    "endFrame": 7210,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "nanay",
    "startTimeInSeconds": 240.339,
    "endTimeInSeconds": 240.65,
    "startFrame": 7210,
    "endFrame": 7220,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "mo",
    "startTimeInSeconds": 240.65,
    "endTimeInSeconds": 240.795,
    "startFrame": 7220,
    "endFrame": 7224,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "kung",
    "startTimeInSeconds": 240.795,
    "endTimeInSeconds": 240.983,
    "startFrame": 7224,
    "endFrame": 7229,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "dadagdagan",
    "startTimeInSeconds": 240.983,
    "endTimeInSeconds": 241.605,
    "startFrame": 7229,
    "endFrame": 7248,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "ba",
    "startTimeInSeconds": 241.605,
    "endTimeInSeconds": 241.749,
    "startFrame": 7248,
    "endFrame": 7252,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "niya",
    "startTimeInSeconds": 241.749,
    "endTimeInSeconds": 242.038,
    "startFrame": 7252,
    "endFrame": 7261,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 242.038,
    "endTimeInSeconds": 242.205,
    "startFrame": 7261,
    "endFrame": 7266,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "sinaing,",
    "startTimeInSeconds": 242.205,
    "endTimeInSeconds": 242.66,
    "startFrame": 7266,
    "endFrame": 7280,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "tandaan",
    "startTimeInSeconds": 243.12,
    "endTimeInSeconds": 243.606,
    "startFrame": 7294,
    "endFrame": 7308,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "mo,",
    "startTimeInSeconds": 243.606,
    "endTimeInSeconds": 243.76,
    "startFrame": 7308,
    "endFrame": 7313,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "baka",
    "startTimeInSeconds": 244.29,
    "endTimeInSeconds": 244.535,
    "startFrame": 7329,
    "endFrame": 7336,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "ang",
    "startTimeInSeconds": 244.535,
    "endTimeInSeconds": 244.677,
    "startFrame": 7336,
    "endFrame": 7340,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "gusto",
    "startTimeInSeconds": 244.677,
    "endTimeInSeconds": 244.94,
    "startFrame": 7340,
    "endFrame": 7348,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "lang",
    "startTimeInSeconds": 244.94,
    "endTimeInSeconds": 245.1,
    "startFrame": 7348,
    "endFrame": 7353,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "talaga",
    "startTimeInSeconds": 245.1,
    "endTimeInSeconds": 245.468,
    "startFrame": 7353,
    "endFrame": 7364,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "niyang",
    "startTimeInSeconds": 245.468,
    "endTimeInSeconds": 245.751,
    "startFrame": 7364,
    "endFrame": 7373,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "sabihin",
    "startTimeInSeconds": 245.751,
    "endTimeInSeconds": 246.137,
    "startFrame": 7373,
    "endFrame": 7384,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "ay:",
    "startTimeInSeconds": 246.137,
    "endTimeInSeconds": 246.26,
    "startFrame": 7384,
    "endFrame": 7388,
    "speaker": "narrator",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "\"Anak,",
    "startTimeInSeconds": 246.82,
    "endTimeInSeconds": 247.23,
    "startFrame": 7405,
    "endFrame": 7417,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "miss",
    "startTimeInSeconds": 247.77,
    "endTimeInSeconds": 247.993,
    "startFrame": 7433,
    "endFrame": 7440,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "na",
    "startTimeInSeconds": 247.993,
    "endTimeInSeconds": 248.164,
    "startFrame": 7440,
    "endFrame": 7445,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "miss",
    "startTimeInSeconds": 248.164,
    "endTimeInSeconds": 248.387,
    "startFrame": 7445,
    "endFrame": 7452,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "na",
    "startTimeInSeconds": 248.387,
    "endTimeInSeconds": 248.558,
    "startFrame": 7452,
    "endFrame": 7457,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "kita.",
    "startTimeInSeconds": 248.558,
    "endTimeInSeconds": 248.9,
    "startFrame": 7457,
    "endFrame": 7467,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "Uwi",
    "startTimeInSeconds": 249.48,
    "endTimeInSeconds": 249.787,
    "startFrame": 7484,
    "endFrame": 7494,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "ka",
    "startTimeInSeconds": 249.787,
    "endTimeInSeconds": 249.953,
    "startFrame": 7494,
    "endFrame": 7499,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  },
  {
    "word": "naman.\"",
    "startTimeInSeconds": 249.953,
    "endTimeInSeconds": 250.31,
    "startFrame": 7499,
    "endFrame": 7509,
    "speaker": "rosa",
    "sceneId": "r34_moral_uwi_ka"
  }
],
};
