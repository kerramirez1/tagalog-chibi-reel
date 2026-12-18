import { Easing } from 'remotion';
import { RosaMood, RosaShot } from './rosaTimeline';

export interface RosaCameraState {
  pos: [number, number, number];
  lookAt: [number, number, number];
}

export interface RosaMoodLightSpec {
  bg: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiInt: number;
  dirColor: string;
  dirInt: number;
  dirPos: [number, number, number];
  pointColor: string;
  pointInt: number;
  pointPos: [number, number, number];
}

function lerpVec(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

export function getRosaCameraState(frame: number, shot: RosaShot): RosaCameraState {
  const localF = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const tRaw = Math.min(1, localF / dur);
  const t = Easing.inOut(Easing.quad)(tRaw);

  let pos: [number, number, number] = [0, 1.9, 6.2];
  let lookAt: [number, number, number] = [0, 1.15, -0.4];

  switch (shot.id) {
    // ACT I: Empty Christmas -> Mana Chat Hook
    case 'r01_xmas_empty':
      pos = lerpVec([-0.9, 2.15, 6.4], [-0.15, 1.75, 4.35], t);
      lookAt = [0, 1.18, -0.45];
      break;
    case 'r02_chat_sent':
      pos = lerpVec([-0.2, 1.78, 4.4], [0.45, 1.72, 3.6], t);
      lookAt = [0.25, 1.38, -0.45];
      break;
    case 'r03_all_seven':
      pos = lerpVec([0.2, 2.25, 8.2], [-0.1, 2.0, 6.8], t);
      lookAt = [0, 1.25, -0.5];
      break;
    case 'r04_five_words':
      pos = lerpVec([0.1, 1.88, 5.1], [0.45, 1.82, 4.25], t);
      lookAt = [0.35, 1.58, -0.45];
      break;

    // ACT II: Alone at 78 & Ignored Messages
    case 'r05_rosa_alone':
      pos = lerpVec([-1.6, 2.25, 6.8], [0.25, 1.85, 4.65], t);
      lookAt = [-0.2, 1.18, -0.5];
      break;
    case 'r06_past_crowd':
      pos = lerpVec([1.4, 2.2, 7.6], [-0.3, 2.05, 6.4], t);
      lookAt = [0, 1.2, -0.55];
      break;
    case 'r07_one_sardines':
      pos = lerpVec([-0.4, 1.72, 3.45], [-0.1, 1.6, 2.55], t);
      lookAt = [-0.1, 1.15, -0.35];
      break;
    case 'r08_afternoon_msg':
      pos = lerpVec([-0.55, 1.78, 4.05], [-0.15, 1.72, 3.2], t);
      lookAt = [-0.25, 1.35, -0.45];
      break;
    case 'r09_seen_only':
      pos = lerpVec([0.1, 1.78, 3.4], [0.65, 1.76, 2.75], t);
      lookAt = [0.65, 1.52, -0.45];
      break;
    case 'r10_excuses_kids':
      pos = lerpVec([-2.4, 2.0, 6.2], [2.4, 2.0, 6.2], t);
      lookAt = lerpVec([-1.2, 1.25, -0.4], [1.2, 1.25, -0.4], t);
      break;

    // ACT III: Car Arrival & Tape Measure
    case 'r11_car_arrives':
      pos = lerpVec([-1.8, 2.25, 7.8], [0.4, 1.9, 5.6], t);
      lookAt = [0.2, 1.15, -0.4];
      break;
    case 'r12_measure_lot':
      pos = lerpVec([0.8, 1.95, 5.2], [2.1, 1.85, 4.1], t);
      lookAt = [1.55, 1.2, -0.85];
      break;

    // ACT IV: Cooking & Siblings Arguing
    case 'r13_cooking_argue':
      pos = lerpVec([-0.8, 1.9, 4.8], [0.85, 1.85, 4.2], t);
      lookAt = [0.35, 1.25, -0.75];
      break;
    case 'r14_rosa_smiles_cook':
      pos = lerpVec([-0.45, 1.76, 3.4], [-0.75, 1.72, 2.4], t);
      lookAt = [-0.72, 1.38, -0.45];
      break;

    // ACT V: Brown Envelope, Calendar & Days
    case 'r15_brown_envelope':
      pos = lerpVec([0.3, 2.25, 6.6], [0.0, 1.95, 4.8], t);
      lookAt = [0.0, 1.2, -0.45];
      break;
    case 'r16_old_calendar':
      pos = lerpVec([-0.15, 2.35, 2.95], [0.0, 2.1, 2.15], t);
      lookAt = [0.0, 1.05, -0.15];
      break;
    case 'r17_write_days':
      pos = lerpVec([0.35, 1.98, 4.2], [-0.1, 1.76, 3.1], t);
      lookAt = [0.0, 1.28, -0.45];
      break;
    case 'r18_siblings_confused':
      pos = lerpVec([0.8, 1.95, 4.9], [1.35, 1.82, 3.65], t);
      lookAt = [1.15, 1.32, -0.55];
      break;
    case 'r19_ito_na_nga':
      pos = lerpVec([-0.35, 1.78, 3.4], [0.0, 1.72, 2.55], t);
      lookAt = [-0.1, 1.36, -0.8];
      break;
    case 'r20_remove_glasses':
      pos = lerpVec([-0.1, 1.75, 3.15], [-0.05, 1.72, 2.25], t);
      lookAt = [-0.05, 1.38, -0.82];
      break;

    // ACT VI: Silence, Crying & Old Phone Reveal
    case 'r21_house_silence':
      pos = lerpVec([0.0, 2.15, 5.2], [0.0, 2.35, 7.6], t);
      lookAt = [0.0, 1.25, -0.4];
      break;
    case 'r22_just_dinner':
      pos = lerpVec([0.1, 1.78, 3.4], [-0.12, 1.72, 2.35], t);
      lookAt = [-0.05, 1.38, -0.82];
      break;
    case 'r23_bunso_cries':
      pos = lerpVec([-0.9, 1.82, 4.2], [-1.35, 1.72, 2.95], t);
      lookAt = [-1.42, 1.32, -0.35];
      break;
    case 'r24_wipes_tears':
      pos = lerpVec([0.0, 1.72, 2.9], [-0.05, 1.72, 2.25], t);
      lookAt = [-0.05, 1.38, -0.82];
      break;
    case 'r25_old_phone_chat':
    case 'r26_chat_scroll':
      pos = lerpVec([-0.15, 1.82, 4.35], [0.25, 1.76, 3.55], t);
      lookAt = [0.32, 1.52, -0.45];
      break;
    case 'r27_only_one_reply':
      pos = lerpVec([0.25, 1.78, 3.55], [0.48, 1.78, 3.1], t);
      lookAt = [0.42, 1.54, -0.45];
      break;

    // ACT VII: Bowed Heads, Kitchen Rice & Reunion
    case 'r28_heads_bowed':
      pos = lerpVec([0.0, 2.1, 6.2], [0.0, 2.25, 6.9], t);
      lookAt = [0.0, 1.2, -0.4];
      break;
    case 'r29_panganay_kitchen':
      pos = lerpVec([-0.8, 1.9, 4.8], [0.65, 1.85, 3.9], t);
      lookAt = [0.35, 1.32, -0.45];
      break;
    case 'r30_ilang_takal':
      pos = lerpVec([0.65, 1.82, 3.7], [0.85, 1.76, 2.85], t);
      lookAt = [0.82, 1.38, -0.45];
      break;
    case 'r31_rosa_happy_tears':
      pos = lerpVec([-0.55, 1.76, 3.05], [-0.72, 1.72, 2.3], t);
      lookAt = [-0.72, 1.38, -0.45];
      break;
    case 'r32_moral_huwag_hintay':
      pos = lerpVec([0.0, 1.95, 5.4], [0.0, 1.85, 4.35], t);
      lookAt = [0.0, 1.3, -0.3];
      break;
    case 'r33_moral_grow_old':
      pos = lerpVec([0.0, 1.88, 4.4], [0.0, 2.65, 7.6], t);
      lookAt = [0.0, 1.28, -0.35];
      break;
    case 'r34_moral_uwi_ka':
    default:
      pos = lerpVec([0.0, 2.1, 5.2], [0.0, 1.74, 2.35], t);
      lookAt = [0.0, 1.36, -0.3];
      break;
  }

  return { pos, lookAt };
}

export function getRosaMoodLightSpec(mood: RosaMood, frame: number): RosaMoodLightSpec {
  const flicker = Math.sin(frame * 0.22) * 2.0;

  switch (mood) {
    case 'warm_nostalgia':
    case 'warm_chat':
      return {
        bg: '#1c1518',
        fogColor: '#21191d',
        fogNear: 11,
        fogFar: 32,
        hemiSky: '#fde68a',
        hemiGround: '#4a2c17',
        hemiInt: 0.85,
        dirColor: '#fffbeb',
        dirInt: 1.2,
        dirPos: [2, 7, 5],
        pointColor: '#fbbf24',
        pointInt: 46 + flicker,
        pointPos: [0, 2.9, 0.3],
      };
    case 'bright_crowd':
    case 'hook_mana':
      return {
        bg: '#261816',
        fogColor: '#2b1b18',
        fogNear: 14,
        fogFar: 42,
        hemiSky: '#fef3c7',
        hemiGround: '#78350f',
        hemiInt: 1.05,
        dirColor: '#fde047',
        dirInt: 1.6,
        dirPos: [3, 8, 6],
        pointColor: '#f59e0b',
        pointInt: 58,
        pointPos: [0.4, 3.0, 0.6],
      };
    case 'lonely_afternoon':
    case 'lonely_dim':
    case 'chat_ignored':
    case 'chat_excuses':
      return {
        bg: '#151c26',
        fogColor: '#1a222e',
        fogNear: 10,
        fogFar: 32,
        hemiSky: '#94a3b8',
        hemiGround: '#2e241b',
        hemiInt: 0.72,
        dirColor: '#cbd5e1',
        dirInt: 1.05,
        dirPos: [-3, 6, 4],
        pointColor: '#fed7aa',
        pointInt: 34,
        pointPos: [-0.4, 2.6, 0.5],
      };
    case 'sepia_feast':
    case 'afternoon_warm':
      return {
        bg: '#2e2115',
        fogColor: '#362618',
        fogNear: 12,
        fogFar: 36,
        hemiSky: '#fde68a',
        hemiGround: '#5c3c22',
        hemiInt: 0.96,
        dirColor: '#fcd34d',
        dirInt: 1.45,
        dirPos: [3, 7, 5],
        pointColor: '#f59e0b',
        pointInt: 44,
        pointPos: [0, 2.8, 0.4],
      };
    case 'morning_bright':
    case 'morning_harsh':
      return {
        bg: '#2b4a6f',
        fogColor: '#6082a8',
        fogNear: 20,
        fogFar: 60,
        hemiSky: '#e0f2fe',
        hemiGround: '#7c5d41',
        hemiInt: 1.15,
        dirColor: '#fffbeb',
        dirInt: 1.8,
        dirPos: [5, 10, 7],
        pointColor: '#fef08a',
        pointInt: 32,
        pointPos: [0, 3.2, 1.0],
      };
    case 'kusina_tense':
    case 'kusina_warm':
      return {
        bg: '#241a13',
        fogColor: '#291e16',
        fogNear: 12,
        fogFar: 36,
        hemiSky: '#fed7aa',
        hemiGround: '#4a2c17',
        hemiInt: 0.95,
        dirColor: '#ffedd5',
        dirInt: 1.4,
        dirPos: [2, 7, 5],
        pointColor: '#fbbf24',
        pointInt: 48,
        pointPos: [-0.6, 2.7, 0.3],
      };
    case 'silence_chill':
    case 'tear_heavy':
      return {
        bg: '#101520',
        fogColor: '#141a28',
        fogNear: 8,
        fogFar: 26,
        hemiSky: '#94a3b8',
        hemiGround: '#1e1b18',
        hemiInt: 0.56,
        dirColor: '#bae6fd',
        dirInt: 0.92,
        dirPos: [-2, 6, 4],
        pointColor: '#fde68a',
        pointInt: 34,
        pointPos: [0, 2.6, 0.4],
      };
    case 'phone_glow':
    case 'phone_contrast':
      return {
        bg: '#0c121e',
        fogColor: '#101828',
        fogNear: 8,
        fogFar: 26,
        hemiSky: '#7dd3fc',
        hemiGround: '#1e293b',
        hemiInt: 0.65,
        dirColor: '#bae6fd',
        dirInt: 1.05,
        dirPos: [-3, 6, 4],
        pointColor: '#38bdf8',
        pointInt: 36,
        pointPos: [0.6, 2.2, 0.6],
      };
    case 'golden_reunion':
    case 'golden_embrace_rosa':
      return {
        bg: '#2b1b0f',
        fogColor: '#382414',
        fogNear: 14,
        fogFar: 44,
        hemiSky: '#fef08a',
        hemiGround: '#6b3e1b',
        hemiInt: 1.15,
        dirColor: '#fef3c7',
        dirInt: 1.7,
        dirPos: [2, 8, 5],
        pointColor: '#fbbf24',
        pointInt: 62 + flicker,
        pointPos: [0, 3.0, 0.6],
      };
    default:
      return {
        bg: '#241a12',
        fogColor: '#291e15',
        fogNear: 12,
        fogFar: 36,
        hemiSky: '#fef3c7',
        hemiGround: '#4a2c17',
        hemiInt: 0.96,
        dirColor: '#ffedd5',
        dirInt: 1.4,
        dirPos: [2, 7, 5],
        pointColor: '#fbbf24',
        pointInt: 46,
        pointPos: [0, 2.8, 0.4],
      };
  }
}
