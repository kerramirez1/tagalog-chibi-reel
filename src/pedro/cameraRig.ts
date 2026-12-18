import { Easing, interpolate } from 'remotion';
import { PedroMood, PedroShot } from './pedroTimeline';

export interface CameraState {
  pos: [number, number, number];
  lookAt: [number, number, number];
}

export interface MoodLightSpec {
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

export function getCameraState(frame: number, shot: PedroShot): CameraState {
  const localF = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const tRaw = Math.min(1, localF / dur);
  const t = Easing.out(Easing.quad)(tRaw);

  let pos: [number, number, number] = [0, 1.8, 6.2];
  let lookAt: [number, number, number] = [0, 0.9, 0];

  switch (shot.id) {
    case 'sh01_hook_sack':
      pos = lerpVec([0.08, 1.55, 5.9], [0.02, 1.75, 7.25], t);
      lookAt = lerpVec([0.02, 0.96, 1.85], [0.0, 0.96, 1.85], t);
      break;
    case 'sh02_hook_trick':
      pos = lerpVec([0.02, 1.78, 6.95], [0.08, 1.88, 6.35], t);
      lookAt = lerpVec([0.04, 1.32, 1.65], [0.06, 1.48, 1.58], t);
      break;
    case 'sh03_manila_wide':
      pos = lerpVec([-2.4, 5.8, 8.8], [-1.8, 2.5, 6.5], t);
      lookAt = lerpVec([-2.5, 1.8, 0.5], [-1.8, 0.9, 0.2], t);
      break;
    case 'sh04_tindahan_arrive':
      pos = lerpVec([-1.9, 1.85, 5.9], [-0.1, 1.8, 5.85], t);
      lookAt = lerpVec([-0.9, 1.05, -0.8], [-0.15, 1.05, -1.2], t);
      break;
    case 'sh05_pedro_ask_rice':
      pos = lerpVec([-1.45, 1.75, 3.35], [-1.15, 1.72, 2.75], t);
      lookAt = lerpVec([-0.38, 1.25, -0.65], [-0.35, 1.28, -0.65], t);
      break;
    case 'sh06_pedro_dec31':
      pos = lerpVec([-1.05, 1.74, 2.75], [-0.85, 1.76, 2.3], t);
      lookAt = [-0.35, 1.32, -0.65];
      break;
    case 'sh07_rosa_brow':
      pos = lerpVec([0.75, 1.74, 1.55], [0.58, 1.76, 1.22], t);
      lookAt = [0.25, 1.32, -2.15];
      break;
    case 'sh08_rosa_bukas':
      pos = lerpVec([0.2, 1.7, 1.45], [0.4, 1.74, 0.95], t);
      lookAt = [0.42, 1.26, -2.15];
      break;
    case 'sh09_rosa_pasko':
      pos = lerpVec([0.85, 1.8, 1.65], [1.0, 1.85, 1.25], t);
      lookAt = [0.85, 1.5, -2.0];
      break;
    case 'sh10_pedro_smug':
      pos = lerpVec([-0.15, 1.65, 2.6], [-0.35, 1.7, 1.9], t);
      lookAt = [-0.45, 1.24, -0.45];
      break;
    case 'sh11_pedro_paper':
      pos = lerpVec([-0.8, 2.45, 1.4], [-0.5, 2.15, 0.95], t);
      lookAt = [-0.25, 1.15, -1.2];
      break;
    case 'sh12_rice_handover':
      pos = lerpVec([-0.4, 1.9, 5.2], [2.2, 2.0, 5.5], t);
      lookAt = lerpVec([0.1, 0.95, -0.3], [2.2, 1.0, 0.1], t);
      break;
    case 'sh13_night_sleep':
      pos = lerpVec([0.2, 2.25, 5.05], [-0.32, 2.02, 4.25], t);
      lookAt = lerpVec([-0.42, 1.04, -0.55], [-0.55, 1.02, -0.55], t);
      break;
    case 'sh14_wake_town_shock': {
      const shake = localF > 66 && localF < 80 ? Math.sin((localF - 66) * 2.4) * 0.15 * (1 - (localF - 66) / 14) : 0;
      pos = lerpVec([-0.35, 2.08, 8.2], [-0.28 + shake, 2.05 + shake * 0.5, 7.65], t);
      lookAt = [-0.35, 1.25, -0.45];
      break;
    }
    case 'sh15_lunes_miyerkules':
      pos = lerpVec([0.52, 2.05, 6.2], [0.65, 2.0, 5.2], t);
      lookAt = [0.65, 1.68, -0.5];
      break;
    case 'sh16_bagong_taon':
      pos = lerpVec([0.15, 2.08, 6.8], [-0.22, 2.18, 7.7], t);
      lookAt = [-0.28, 1.42, -0.45];
      break;
    case 'sh17_paano_question':
      pos = lerpVec([-0.3, 1.9, 5.8], [-0.92, 1.84, 4.5], t);
      lookAt = [-0.95, 1.22, 0.4];
      break;
    case 'sh18_spanish_era':
      pos = lerpVec([-1.5, 4.45, 6.7], [-0.1, 4.1, 6.2], t);
      lookAt = [0.0, 0.25, 0.0];
      break;
    case 'sh19_asia_dateline':
      pos = lerpVec([-0.6, 3.85, 5.4], [0.28, 3.55, 4.8], t);
      lookAt = [0.05, 0.2, 0.0];
      break;
    case 'sh20_year_1844':
      pos = lerpVec([0.55, 1.8, 5.2], [0.1, 1.88, 3.9], t);
      lookAt = [0, 1.35, -0.5];
      break;
    case 'sh21_governor_decree': {
      const impact = localF >= 69 && localF < 82 ? Math.sin((localF - 69) * 2.6) * 0.14 * (1 - (localF - 69) / 13) : 0;
      pos = lerpVec([0.12, 2.52, 3.85], [0.05 + impact, 2.32 + impact * 0.5, 3.35], t);
      lookAt = [0.0, 1.28, -0.35];
      break;
    }
    case 'sh22_dec30_to_jan1':
      pos = lerpVec([-0.65, 2.05, 5.5], [0.25, 1.98, 4.85], t);
      lookAt = [0, 1.85, 0];
      break;
    case 'sh23_never_came_celebr':
      pos = lerpVec([-0.1, 1.65, 5.2], [0.15, 1.9, 4.4], t);
      lookAt = [0.05, 1.15, 0.1];
      break;
    case 'sh24_cooking_rice':
      pos = lerpVec([-2.4, 1.95, 3.6], [-0.45, 1.85, 3.35], t);
      lookAt = [-1.45, 1.0, -0.6];
      break;
    case 'sh25_knock_on_door': {
      const shake = localF >= 52 && localF < 70 ? Math.sin((localF - 52) * 2.8) * 0.16 * (1 - (localF - 52) / 18) : 0;
      pos = lerpVec([-0.28, 1.9, 5.75], [-0.08 + shake, 1.94 + shake * 0.6, 5.55], t);
      lookAt = lerpVec([-0.18, 1.2, -0.2], [0.02, 1.25, -0.65], t);
      break;
    }
    case 'sh26_rosa_listahan':
      pos = lerpVec([0.65, 1.48, 3.25], [0.85, 1.54, 2.48], t);
      lookAt = [1.15, 1.32, -1.7];
      break;
    case 'sh27_rosa_petsa':
      pos = lerpVec([-0.35, 1.65, 3.55], [-0.15, 1.7, 2.75], t);
      lookAt = [-0.1, 1.25, 0.1];
      break;
    case 'sh28_rosa_punchline':
      pos = lerpVec([-0.05, 1.62, 3.45], [0.12, 1.52, 2.88], t);
      lookAt = [0.2, 1.16, 0.35];
      break;
  }

  return { pos, lookAt };
}

export function getMoodLightSpec(mood: PedroMood, frame: number): MoodLightSpec {
  const lampFlicker = 7 + Math.sin(frame * 0.35) * 1.5;

  switch (mood) {
    case 'night':
      return {
        bg: '#091224',
        fogColor: '#0f1d38',
        fogNear: 10,
        fogFar: 55,
        hemiSky: '#6893de',
        hemiGround: '#1a243d',
        hemiInt: 0.85,
        dirColor: '#a6ccff',
        dirInt: 1.55,
        dirPos: [-6, 10, -8],
        pointColor: '#ffb347',
        pointInt: lampFlicker,
        pointPos: [-2.15, 1.3, -0.5],
      };
    case 'colonial':
    case 'colonial_warm':
      return {
        bg: '#d9b583',
        fogColor: '#d9b583',
        fogNear: 16,
        fogFar: 70,
        hemiSky: '#fde6b8',
        hemiGround: '#4a2e1a',
        hemiInt: 0.92,
        dirColor: '#ffd494',
        dirInt: 2.15,
        dirPos: [8, 12, 6],
        pointColor: '#ffbf69',
        pointInt: mood === 'colonial_warm' ? 55 : 0,
        pointPos: [0, 2.8, 0.5],
      };
    case 'kusina_warm':
      return {
        bg: '#e5bc88',
        fogColor: '#d9b589',
        fogNear: 14,
        fogFar: 60,
        hemiSky: '#ffe7bd',
        hemiGround: '#59371f',
        hemiInt: 0.95,
        dirColor: '#ffdda8',
        dirInt: 1.85,
        dirPos: [7, 10, 6],
        pointColor: '#ff8a2b',
        pointInt: 68,
        pointPos: [-2.0, 1.25, -0.8],
      };
    case 'kusina_dramatic':
    case 'kusina_punchline':
      return {
        bg: '#b58d63',
        fogColor: '#a67f56',
        fogNear: 12,
        fogFar: 55,
        hemiSky: '#ffd9a6',
        hemiGround: '#3b2416',
        hemiInt: 0.85,
        dirColor: '#ffcf8f',
        dirInt: 2.05,
        dirPos: [4, 8, -4],
        pointColor: '#ff9b3d',
        pointInt: 45,
        pointPos: [0.4, 2.2, 1.2],
      };
    case 'sepia_question':
      return {
        bg: '#c7aa82',
        fogColor: '#c7aa82',
        fogNear: 12,
        fogFar: 60,
        hemiSky: '#f5dfc0',
        hemiGround: '#543c29',
        hemiInt: 0.95,
        dirColor: '#ffe0b0',
        dirInt: 1.8,
        dirPos: [8, 12, 8],
        pointColor: '#ffffff',
        pointInt: 0,
        pointPos: [0, 3, 0],
      };
    case 'morning_dim':
    case 'morning_cool':
      return {
        bg: '#8fb4db',
        fogColor: '#b9cde3',
        fogNear: 16,
        fogFar: 75,
        hemiSky: '#98c2f0',
        hemiGround: '#5a4332',
        hemiInt: 0.88,
        dirColor: '#fff0d4',
        dirInt: 1.9,
        dirPos: [10, 14, 8],
        pointColor: '#ffffff',
        pointInt: 0,
        pointPos: [0, 3, 0],
      };
    case 'morning_festive':
    case 'morning':
    default:
      return {
        bg: '#9ac6f0',
        fogColor: '#d7e2ec',
        fogNear: 18,
        fogFar: 85,
        hemiSky: '#a8d1ff',
        hemiGround: '#6e513b',
        hemiInt: 1.0,
        dirColor: '#fff3da',
        dirInt: 2.25,
        dirPos: [10, 14, 8],
        pointColor: '#ffffff',
        pointInt: 0,
        pointPos: [0, 3, 0],
      };
  }
}
