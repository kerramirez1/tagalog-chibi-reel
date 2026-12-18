import { Easing, interpolate } from 'remotion';
import { MarcoMood, MarcoShot } from './marcoTimeline';

export interface MarcoCameraState {
  pos: [number, number, number];
  lookAt: [number, number, number];
}

export interface MarcoMoodLightSpec {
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

export function getMarcoCameraState(frame: number, shot: MarcoShot): MarcoCameraState {
  const localF = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const tRaw = Math.min(1, localF / dur);
  const t = Easing.inOut(Easing.quad)(tRaw);

  let pos: [number, number, number] = [0, 1.85, 6.2];
  let lookAt: [number, number, number] = [0, 1.15, 0];

  switch (shot.id) {
    // ACT I — Split Hook
    case 'sh01_hook_grad':
      pos = lerpVec([0, 2.1, 8.9], [0, 1.92, 7.6], t);
      lookAt = [0, 1.28, -0.2];
      break;
    case 'sh02_hook_two_moms':
      pos = lerpVec([-2.4, 1.95, 6.4], [2.4, 1.95, 6.4], t);
      lookAt = lerpVec([-1.3, 1.25, -0.4], [1.3, 1.25, -0.4], t);
      break;
    case 'sh03_hook_turn':
      pos = lerpVec([0.3, 1.9, 5.1], [1.25, 1.82, 3.85], t);
      lookAt = lerpVec([0.0, 1.38, -0.15], [0.55, 1.42, -0.35], t);
      break;

    // ACT II — Palengke
    case 'sh04_palengke_work':
      pos = lerpVec([-2.6, 3.2, 7.6], [-0.4, 1.9, 5.6], t);
      lookAt = lerpVec([-0.3, 1.2, -0.5], [0.0, 1.15, -0.6], t);
      break;
    case 'sh05_palengke_coins':
      pos = lerpVec([-0.55, 1.85, 4.1], [-0.15, 1.78, 3.0], t);
      lookAt = [0.0, 1.35, -0.55];
      break;
    case 'sh06_no_read':
      pos = lerpVec([0.35, 1.82, 3.1], [-0.15, 1.74, 2.45], t);
      lookAt = [-0.05, 1.32, -0.55];
      break;
    case 'sh07_child_flashback':
      pos = lerpVec([-2.1, 1.65, 5.2], [0.9, 1.6, 4.7], t);
      lookAt = lerpVec([-0.6, 0.92, -0.3], [0.2, 0.95, -0.3], t);
      break;

    // ACT III — Bahay Living & Invitation
    case 'sh08_invite_arrives':
      pos = lerpVec([1.4, 2.35, 5.6], [0.35, 1.85, 4.2], t);
      lookAt = [0.05, 1.18, -0.35];
      break;
    case 'sh09_invite_excited':
      pos = lerpVec([-0.9, 1.82, 4.1], [-0.15, 1.76, 3.45], t);
      lookAt = [0.0, 1.26, -0.45];
      break;
    case 'sh10_nena_asks':
      pos = lerpVec([-0.95, 1.76, 2.95], [-0.72, 1.74, 2.25], t);
      lookAt = [-0.85, 1.48, -0.45];
      break;
    case 'sh11_marco_silence':
      pos = lerpVec([0.75, 1.78, 3.05], [0.92, 1.76, 2.18], t);
      lookAt = [0.92, 1.52, -0.45];
      break;
    case 'sh12_marco_lie':
      pos = lerpVec([0.15, 1.85, 3.3], [0.85, 1.78, 2.75], t);
      lookAt = [0.72, 1.38, -0.75];
      break;
    case 'sh13_nena_plead':
      pos = lerpVec([-0.6, 1.74, 2.85], [-0.85, 1.72, 2.1], t);
      lookAt = [-0.85, 1.42, -0.45];
      break;
    case 'sh14_marco_snaps':
      pos = lerpVec([1.25, 1.48, 2.85], [0.95, 1.65, 2.2], t);
      lookAt = [0.9, 1.46, -0.45];
      break;
    case 'sh15_ashamed':
      pos = lerpVec([0.5, 1.8, 3.6], [-0.1, 1.92, 5.1], t);
      lookAt = [0.0, 1.18, -0.45];
      break;
    case 'sh16_secret_tiyahin':
      pos = lerpVec([-0.15, 1.88, 5.1], [0.1, 1.78, 4.4], t);
      lookAt = [0.08, 1.45, -0.55];
      break;

    // ACT IV — Graduation Stage
    case 'sh17_grad_stage':
      pos = lerpVec([0, 2.25, 9.8], [0, 2.05, 7.6], t);
      lookAt = [0, 1.45, -1.2];
      break;
    case 'sh18_climb_tiyahin':
      pos = lerpVec([-1.8, 1.55, 6.4], [0.45, 2.0, 4.65], t);
      lookAt = [0.05, 1.65, -1.1];
      break;
    case 'sh19_hug_photos':
      if (tRaw > 0.65) {
        pos = lerpVec([0.2, 1.95, 4.5], [1.45, 1.8, 5.2], (tRaw - 0.65) / 0.35);
        lookAt = lerpVec([0.0, 1.6, -1.0], [1.2, 1.3, 0.8], (tRaw - 0.65) / 0.35);
      } else {
        pos = lerpVec([0.85, 2.05, 4.2], [-0.55, 2.1, 3.7], tRaw / 0.65);
        lookAt = [0.0, 1.68, -1.1];
      }
      break;

    // ACT V — Dining Celebration & Glasses Reveal
    case 'sh20_home_feast':
      pos = lerpVec([-1.8, 2.55, 5.1], [0.95, 2.05, 4.1], t);
      lookAt = [0.0, 1.12, -0.45];
      break;
    case 'sh21_proud_mama':
      pos = lerpVec([-0.85, 1.8, 3.6], [-0.68, 1.76, 2.75], t);
      lookAt = [-0.72, 1.44, -0.78];
      break;
    case 'sh22_pull_invite':
      pos = lerpVec([-0.25, 2.0, 3.55], [-0.55, 1.84, 2.65], t);
      lookAt = [-0.55, 1.36, -0.62];
      break;
    case 'sh23_wear_glasses':
      pos = lerpVec([-0.68, 1.78, 2.9], [-0.74, 1.76, 2.25], t);
      lookAt = [-0.74, 1.54, -0.82];
      break;
    case 'sh24_reading_invite':
      if (tRaw > 0.45 && tRaw < 0.72) {
        // Reaction cutaway to Marco widening eyes
        const st = (tRaw - 0.45) / 0.27;
        pos = lerpVec([0.85, 1.78, 2.95], [0.82, 1.76, 2.35], st);
        lookAt = [0.85, 1.5, -0.82];
      } else {
        pos = lerpVec([-0.65, 1.78, 2.65], [-0.78, 1.76, 2.28], t);
        lookAt = [-0.74, 1.48, -0.82];
      }
      break;
    case 'sh25_marco_freeze': {
      const tremble = localF < 16 ? Math.sin(localF * 2.1) * 0.045 * (1 - localF / 16) : 0;
      pos = lerpVec([0.92 + tremble, 1.74, 2.5], [0.85, 1.76, 1.95], t);
      lookAt = [0.85, 1.52, -0.35];
      break;
    }
    case 'sh26_night_study':
      pos = lerpVec([-1.35, 1.95, 3.8], [-0.15, 1.65, 2.75], t);
      lookAt = [0.05, 1.22, -0.45];
      break;
    case 'sh27_trembling_ask':
      pos = lerpVec([0.65, 1.78, 3.1], [0.92, 1.74, 2.22], t);
      lookAt = [0.82, 1.48, -0.35];
      break;
    case 'sh28_silent_echo':
      pos = lerpVec([-0.9, 1.84, 3.6], [0.1, 1.76, 3.15], t);
      lookAt = [-0.45, 1.38, -0.35];
      break;
    case 'sh29_marco_cry':
      pos = lerpVec([0.82, 1.72, 2.55], [0.85, 1.66, 1.85], t);
      lookAt = [0.85, 1.44, -0.35];
      break;

    // ACT VI — Aparador, 5:00 AM Dawn & Golden Moral Crane-Out
    case 'sh30_aparador_open':
      pos = lerpVec([0.35, 1.95, 5.4], [0.08, 1.86, 4.15], t);
      lookAt = [0.05, 1.42, -1.1];
      break;
    case 'sh31_five_am':
      pos = lerpVec([0.85, 1.82, 4.9], [-0.25, 1.62, 3.55], t);
      lookAt = lerpVec([-0.15, 1.38, -0.7], [-0.55, 1.32, -0.35], t);
      break;
    case 'sh32_moral_embrace':
      pos = lerpVec([0.0, 1.78, 3.65], [0.0, 1.72, 2.75], t);
      lookAt = [0.0, 1.34, -0.22];
      break;
    case 'sh33_moral_pride':
      pos = lerpVec([-0.45, 1.76, 3.15], [-0.15, 1.72, 2.85], t);
      lookAt = [0.0, 1.38, -0.22];
      break;
    case 'sh34_moral_crane':
    default: {
      const slowUp = Easing.inOut(Easing.cubic)(tRaw);
      pos = lerpVec([-0.1, 1.74, 3.0], [0.15, 3.25, 7.6], slowUp);
      lookAt = lerpVec([0.0, 1.34, -0.22], [0.0, 1.25, -0.4], slowUp);
      break;
    }
  }

  return { pos, lookAt };
}

export function getMarcoMoodLightSpec(mood: MarcoMood, frame: number): MarcoMoodLightSpec {
  const flicker = Math.sin(frame * 0.24) * 2.5;

  switch (mood) {
    case 'hook_dramatic':
      return {
        bg: '#0c101a',
        fogColor: '#0c101a',
        fogNear: 9,
        fogFar: 28,
        hemiSky: '#c7d2fe',
        hemiGround: '#1e1b2e',
        hemiInt: 0.72,
        dirColor: '#fffbeb',
        dirInt: 1.55,
        dirPos: [2, 8, 5],
        pointColor: '#fcd34d',
        pointInt: 38 + flicker,
        pointPos: [0, 3.4, 1.2],
      };
    case 'hook_cold':
      return {
        bg: '#090d16',
        fogColor: '#090d16',
        fogNear: 8,
        fogFar: 25,
        hemiSky: '#7dd3fc',
        hemiGround: '#0f172a',
        hemiInt: 0.6,
        dirColor: '#bae6fd',
        dirInt: 1.25,
        dirPos: [4, 7, 4],
        pointColor: '#38bdf8',
        pointInt: 34,
        pointPos: [2.2, 2.8, 1.5],
      };
    case 'palengke_dawn':
      return {
        bg: '#1c2a3a',
        fogColor: '#223346',
        fogNear: 12,
        fogFar: 38,
        hemiSky: '#93c5fd',
        hemiGround: '#334155',
        hemiInt: 0.85,
        dirColor: '#bfdbfe',
        dirInt: 1.1,
        dirPos: [-4, 8, 6],
        pointColor: '#fbbf24',
        pointInt: 52 + flicker,
        pointPos: [0, 3.3, 0.2],
      };
    case 'palengke_warm':
      return {
        bg: '#233142',
        fogColor: '#2b3a4c',
        fogNear: 14,
        fogFar: 42,
        hemiSky: '#cbd5e1',
        hemiGround: '#475569',
        hemiInt: 0.92,
        dirColor: '#fde68a',
        dirInt: 1.35,
        dirPos: [2, 7, 5],
        pointColor: '#f59e0b',
        pointInt: 56 + flicker,
        pointPos: [0, 3.1, 0.2],
      };
    case 'palengke_dim':
      return {
        bg: '#17212c',
        fogColor: '#1b2634',
        fogNear: 10,
        fogFar: 32,
        hemiSky: '#94a3b8',
        hemiGround: '#1e293b',
        hemiInt: 0.7,
        dirColor: '#cbd5e1',
        dirInt: 1.0,
        dirPos: [-3, 6, 4],
        pointColor: '#f59e0b',
        pointInt: 42 + flicker,
        pointPos: [0, 3.1, 0.3],
      };
    case 'sepia_memory':
      return {
        bg: '#382a1e',
        fogColor: '#433325',
        fogNear: 11,
        fogFar: 32,
        hemiSky: '#fde68a',
        hemiGround: '#451a03',
        hemiInt: 0.95,
        dirColor: '#fcd34d',
        dirInt: 1.45,
        dirPos: [4, 7, 4],
        pointColor: '#f59e0b',
        pointInt: 36,
        pointPos: [-1, 2.5, 1.5],
      };
    case 'home_afternoon':
    case 'home_warm':
      return {
        bg: '#2b2017',
        fogColor: '#2f2318',
        fogNear: 14,
        fogFar: 40,
        hemiSky: '#fef3c7',
        hemiGround: '#5c3c22',
        hemiInt: 1.05,
        dirColor: '#fffbeb',
        dirInt: 1.5,
        dirPos: [3, 7, 6],
        pointColor: '#fbbf24',
        pointInt: 44 + flicker * 0.5,
        pointPos: [0, 3.2, 0.6],
      };
    case 'home_tense':
    case 'home_cold':
      return {
        bg: '#161b26',
        fogColor: '#1b2230',
        fogNear: 10,
        fogFar: 30,
        hemiSky: '#94a3b8',
        hemiGround: '#27272a',
        hemiInt: 0.72,
        dirColor: '#cbd5e1',
        dirInt: 1.05,
        dirPos: [-3, 6, 5],
        pointColor: '#93c5fd',
        pointInt: 34,
        pointPos: [0.6, 2.9, 1.2],
      };
    case 'home_melancholy':
      return {
        bg: '#1d212b',
        fogColor: '#222733',
        fogNear: 11,
        fogFar: 32,
        hemiSky: '#bfdbfe',
        hemiGround: '#3b2c20',
        hemiInt: 0.8,
        dirColor: '#e2e8f0',
        dirInt: 1.15,
        dirPos: [-4, 6, 5],
        pointColor: '#fed7aa',
        pointInt: 32,
        pointPos: [-0.8, 2.8, 0.8],
      };
    case 'home_shadow':
      return {
        bg: '#0d1018',
        fogColor: '#0f131d',
        fogNear: 8,
        fogFar: 26,
        hemiSky: '#64748b',
        hemiGround: '#18181b',
        hemiInt: 0.55,
        dirColor: '#93c5fd',
        dirInt: 0.9,
        dirPos: [5, 6, 3],
        pointColor: '#f472b6',
        pointInt: 26,
        pointPos: [2.1, 2.4, 0.6],
      };
    case 'stage_gold':
      return {
        bg: '#231317',
        fogColor: '#28161a',
        fogNear: 15,
        fogFar: 46,
        hemiSky: '#fde68a',
        hemiGround: '#450a0a',
        hemiInt: 1.08,
        dirColor: '#fef08a',
        dirInt: 1.85,
        dirPos: [2, 9, 6],
        pointColor: '#fbbf24',
        pointInt: 68,
        pointPos: [0, 4.2, 0.8],
      };
    case 'stage_flash': {
      const camFlash = frame >= 1803 && frame <= 1811 ? 85 : 0;
      return {
        bg: '#1c1218',
        fogColor: '#1f151b',
        fogNear: 14,
        fogFar: 44,
        hemiSky: '#fef3c7',
        hemiGround: '#312e81',
        hemiInt: 1.0,
        dirColor: '#ffffff',
        dirInt: 1.7 + camFlash * 0.015,
        dirPos: [2, 8, 6],
        pointColor: '#fde68a',
        pointInt: 64 + camFlash,
        pointPos: [0, 3.8, 1.2],
      };
    }
    case 'dining_warm':
      return {
        bg: '#241810',
        fogColor: '#291c12',
        fogNear: 13,
        fogFar: 38,
        hemiSky: '#fef3c7',
        hemiGround: '#4a2c16',
        hemiInt: 1.08,
        dirColor: '#ffedd5',
        dirInt: 1.55,
        dirPos: [2, 7, 5],
        pointColor: '#f59e0b',
        pointInt: 52 + flicker * 0.4,
        pointPos: [0, 2.75, 0.2],
      };
    case 'dining_intimate':
      return {
        bg: '#1c130d',
        fogColor: '#211710',
        fogNear: 11,
        fogFar: 32,
        hemiSky: '#fed7aa',
        hemiGround: '#3b2414',
        hemiInt: 0.88,
        dirColor: '#fde68a',
        dirInt: 1.25,
        dirPos: [-2, 6, 4],
        pointColor: '#fbbf24',
        pointInt: 46,
        pointPos: [-0.3, 2.6, 0.3],
      };
    case 'reveal_glow':
      return {
        bg: '#1d160f',
        fogColor: '#241b12',
        fogNear: 11,
        fogFar: 34,
        hemiSky: '#fef9c3',
        hemiGround: '#451a03',
        hemiInt: 0.94,
        dirColor: '#fffbeb',
        dirInt: 1.45,
        dirPos: [0, 6, 4],
        pointColor: '#fde047',
        pointInt: 54,
        pointPos: [-0.5, 2.3, 0.4],
      };
    case 'shock_freeze':
      return {
        bg: '#080e1a',
        fogColor: '#0b1322',
        fogNear: 7,
        fogFar: 21,
        hemiSky: '#94a3b8',
        hemiGround: '#0f172a',
        hemiInt: 0.45,
        dirColor: '#bae6fd',
        dirInt: 0.85,
        dirPos: [-2, 6, 4],
        pointColor: '#7dd3fc',
        pointInt: 32,
        pointPos: [0.85, 2.25, 0.4],
      };
    case 'night_study':
      return {
        bg: '#070b14',
        fogColor: '#090e1a',
        fogNear: 6,
        fogFar: 20,
        hemiSky: '#475569',
        hemiGround: '#1c140e',
        hemiInt: 0.56,
        dirColor: '#93c5fd',
        dirInt: 0.65,
        dirPos: [-4, 6, 3],
        pointColor: '#fbbf24',
        pointInt: 58 + flicker * 0.6,
        pointPos: [-0.35, 1.9, 0.3],
      };
    case 'guilt_close':
    case 'tear_heavy':
      return {
        bg: '#111622',
        fogColor: '#151c2b',
        fogNear: 8,
        fogFar: 24,
        hemiSky: '#93c5fd',
        hemiGround: '#271a12',
        hemiInt: 0.74,
        dirColor: '#bae6fd',
        dirInt: 1.1,
        dirPos: [-3, 6, 4],
        pointColor: '#fcd34d',
        pointInt: 38,
        pointPos: [0.0, 2.4, 0.6],
      };
    case 'aparador_gold':
      return {
        bg: '#1b140d',
        fogColor: '#221910',
        fogNear: 10,
        fogFar: 30,
        hemiSky: '#fef08a',
        hemiGround: '#452712',
        hemiInt: 0.85,
        dirColor: '#fde68a',
        dirInt: 1.45,
        dirPos: [1, 6, 5],
        pointColor: '#fbbf24',
        pointInt: 64 + flicker * 0.4,
        pointPos: [0.0, 2.0, -0.35],
      };
    case 'dawn_hope':
      return {
        bg: '#172336',
        fogColor: '#1d2b40',
        fogNear: 10,
        fogFar: 32,
        hemiSky: '#bae6fd',
        hemiGround: '#3f2e21',
        hemiInt: 0.88,
        dirColor: '#e0f2fe',
        dirInt: 1.25,
        dirPos: [-4, 6, 5],
        pointColor: '#fde68a',
        pointInt: 40,
        pointPos: [-0.2, 2.4, 0.6],
      };
    case 'golden_embrace':
    default:
      return {
        bg: '#2b1b0f',
        fogColor: '#362213',
        fogNear: 13,
        fogFar: 42,
        hemiSky: '#fef08a',
        hemiGround: '#6b3e1b',
        hemiInt: 1.18,
        dirColor: '#fef3c7',
        dirInt: 1.75,
        dirPos: [2, 8, 5],
        pointColor: '#fbbf24',
        pointInt: 66 + flicker * 0.5,
        pointPos: [0, 3.2, 0.8],
      };
  }
}
