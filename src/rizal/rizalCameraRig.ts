import { RizalMood, RizalShot } from './rizalTimeline';
import {
  directionalShake,
  easeInOutCubic,
  easeOutCubic,
  handheldSway,
} from './motion';

export interface RizalCameraState {
  pos: [number, number, number];
  lookAt: [number, number, number];
}

export interface RizalLightSpec {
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
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function getRizalCameraState(frame: number, shot: RizalShot): RizalCameraState {
  const localF = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const tRaw = Math.min(1, localF / dur);
  const t = easeInOutCubic(tRaw);
  const tOut = easeOutCubic(tRaw);

  let pos: [number, number, number] = [0, 1.8, 6.2];
  let lookAt: [number, number, number] = [0, 1.2, 0];

  // Subtle living handheld drift on intimate shots
  const [hx, hy] = handheldSway(frame, 17, 0.032);

  switch (shot.id) {
    case 'rs01_hook_ticket':
      pos = lerpVec([0.08, 2.25, 5.55], [-0.04, 2.08, 4.75], t);
      lookAt = lerpVec([-0.08, 1.56, 0.0], [0.0, 1.52, 0.12], t);
      break;
    case 'rs02_exile_arrival':
      // Sweeping vertical crane reveal onto Dapitan beach
      pos = lerpVec([-1.4, 4.2, 9.8], [0.25, 2.15, 7.6], tOut);
      lookAt = lerpVec([0, 1.15, -3.5], [-0.1, 1.05, -0.6], tOut);
      break;
    case 'rs03_doctor_teacher':
      pos = lerpVec([-0.75, 1.92, 7.85], [0.55, 1.88, 7.55], t);
      lookAt = lerpVec([-0.1, 1.15, 0.3], [0.1, 1.18, 0.35], t);
      break;
    case 'rs04_school_water':
      pos = lerpVec([0.35, 2.1, 8.2], [0.22, 1.98, 7.65], tOut);
      lookAt = [0.28, 1.12, -0.9];
      break;
    case 'rs05_manila_news':
      pos = lerpVec([-0.5, 2.6, 8.2], [0.45, 2.4, 7.6], t);
      lookAt = lerpVec([-0.15, 1.38, -1.6], [0.15, 1.48, -1.5], t);
      break;
    case 'rs06_ticket_9736':
      pos = lerpVec([-0.42, 2.22, 5.65], [0.04, 2.04, 4.85], t);
      lookAt = lerpVec([-0.22, 1.55, -0.08], [0.0, 1.5, 0.25], t);
      break;
    case 'rs07_win_result': {
      const [sx, sy] = directionalShake(frame, 1430, [0.4, 1.0, 0.0], 0.16, 15);
      pos = lerpVec([0.08, 2.25, 5.55], [0.0 + sx, 2.04 + sy, 4.85], tOut);
      lookAt = [0.0 + sx * 0.4, 1.56 + sy * 0.3, -0.1];
      break;
    }
    case 'rs08_scale_millions':
      pos = lerpVec([-0.1, 2.25, 6.45], [0.15, 2.38, 6.0], t);
      lookAt = [0.0, 1.65, 0.05];
      break;
    case 'rs09_buy_land':
      pos = lerpVec([-1.8, 3.9, 9.4], [0.8, 3.25, 8.5], t);
      lookAt = [0, 0.9, -1.8];
      break;
    case 'rs10_build_trio':
      pos = lerpVec([-0.35, 2.95, 12.2], [0.15, 2.75, 11.4], t);
      lookAt = [0, 1.35, -3.2];
      break;
    case 'rs11_give_father_town':
      if (frame < 2265) {
        pos = lerpVec([0.0, 2.15, 5.3], [-0.08, 2.05, 4.8], easeOutCubic(Math.min(1, localF / 70)));
        lookAt = [-0.08, 1.65, -0.1];
      } else {
        const pt = easeOutCubic(Math.min(1, (frame - 2265) / 87));
        pos = lerpVec([0.35, 1.9, 6.4], [-0.1, 1.86, 5.8], pt);
        lookAt = [0.02, 1.15, 0.55];
      }
      break;
    case 'rs12_mid_reflection': {
      const ang = -0.32 + t * 0.64;
      const rad = 6.9;
      pos = [Math.sin(ang) * rad, 2.2 + Math.sin(t * Math.PI) * 0.35, Math.cos(ang) * rad - 0.5];
      lookAt = [0, 1.25, -0.6];
      break;
    }
    case 'rs13_bagumbayan_1896':
      // Calm, dignified, very slow creeping push-in
      pos = lerpVec([0.0, 1.65, 6.2], [0.0, 1.72, 4.85], t);
      lookAt = [0, 1.55, -2.5];
      break;
    case 'rs14_shrine_today':
      pos = lerpVec([-0.5, 2.8, 9.8], [0.2, 2.35, 8.2], tOut);
      lookAt = [0, 1.48, -2.2];
      break;
    case 'rs15_moral_sharing':
      pos = lerpVec([-0.3, 1.95, 6.8], [0.15, 1.88, 5.8], t);
      lookAt = [0, 1.28, 0.25];
      break;
    case 'rs16_finale_tag':
      // Slow graceful crane pullback revealing glowing shrine & fading ticket
      pos = lerpVec([0, 2.05, 6.4], [0, 3.35, 10.6], tOut);
      lookAt = lerpVec([0, 1.75, 0.1], [0, 2.0, -1.6], tOut);
      break;
  }

  // Apply gentle handheld breathing sway (muted on Bagumbayan & wide cranes for serenity)
  const swayScale = shot.id === 'rs13_bagumbayan_1896' || shot.id === 'rs16_finale_tag' ? 0.3 : 1.0;
  return {
    pos: [pos[0] + hx * swayScale, pos[1] + hy * swayScale, pos[2]],
    lookAt: [lookAt[0] + hx * 0.25 * swayScale, lookAt[1] + hy * 0.25 * swayScale, lookAt[2]],
  };
}

export function getRizalLightSpec(mood: RizalMood, frame: number): RizalLightSpec {
  const glow = 14 + Math.sin(frame * 0.14) * 2.5;
  switch (mood) {
    case 'hook_warm':
    case 'desk_warm':
      return {
        bg: '#dcc199',
        fogColor: '#d9be95',
        fogNear: 14,
        fogFar: 60,
        hemiSky: '#ffebd0',
        hemiGround: '#54351e',
        hemiInt: 0.96,
        dirColor: '#ffe0aa',
        dirInt: 2.05,
        dirPos: [7, 11, 6],
        pointColor: '#ffc86b',
        pointInt: glow,
        pointPos: [0.6, 2.4, 1.2],
      };
    case 'desk_bright':
      return {
        bg: '#e8d7bc',
        fogColor: '#e2cfb0',
        fogNear: 16,
        fogFar: 65,
        hemiSky: '#fff5e0',
        hemiGround: '#634329',
        hemiInt: 1.0,
        dirColor: '#fff0d0',
        dirInt: 2.15,
        dirPos: [8, 12, 7],
        pointColor: '#ffd485',
        pointInt: 10,
        pointPos: [0, 2.6, 1.4],
      };
    case 'desk_gold':
      return {
        bg: '#e0b97a',
        fogColor: '#dfbd86',
        fogNear: 16,
        fogFar: 65,
        hemiSky: '#ffefc8',
        hemiGround: '#59371e',
        hemiInt: 1.0,
        dirColor: '#ffd98f',
        dirInt: 2.25,
        dirPos: [6, 11, 6],
        pointColor: '#ffcf5c',
        pointInt: 24,
        pointPos: [0, 2.2, 1.2],
      };
    case 'ocean':
      return {
        bg: '#8cbde0',
        fogColor: '#bedcf0',
        fogNear: 20,
        fogFar: 82,
        hemiSky: '#b8e0ff',
        hemiGround: '#24587a',
        hemiInt: 1.02,
        dirColor: '#fff4de',
        dirInt: 2.15,
        dirPos: [10, 14, 8],
        pointColor: '#ffffff',
        pointInt: 0,
        pointPos: [0, 3, 0],
      };
    case 'bagumbayan':
      return {
        bg: '#735b4c',
        fogColor: '#a68268',
        fogNear: 10,
        fogFar: 55,
        hemiSky: '#e8c49b',
        hemiGround: '#3d3028',
        hemiInt: 0.72,
        dirColor: '#f7c78f',
        dirInt: 1.5,
        dirPos: [0, 5, -14],
        pointColor: '#ffbe78',
        pointInt: 8,
        pointPos: [0, 1.6, -2.6],
      };
    case 'shrine':
    case 'golden':
      return {
        bg: '#e2be84',
        fogColor: '#ebd0a2',
        fogNear: 18,
        fogFar: 75,
        hemiSky: '#ffe3ad',
        hemiGround: '#5a4931',
        hemiInt: 0.98,
        dirColor: '#ffd485',
        dirInt: 2.25,
        dirPos: [9, 10, -4],
        pointColor: '#ffdd94',
        pointInt: 16,
        pointPos: [0, 3.0, 0.8],
      };
    case 'noon':
      return {
        bg: '#87bceb',
        fogColor: '#cbe1f5',
        fogNear: 20,
        fogFar: 85,
        hemiSky: '#c4e2ff',
        hemiGround: '#596e3c',
        hemiInt: 1.02,
        dirColor: '#fff8e8',
        dirInt: 2.25,
        dirPos: [6, 16, 8],
        pointColor: '#ffffff',
        pointInt: 0,
        pointPos: [0, 3, 0],
      };
    case 'morning':
    default:
      return {
        bg: '#9bc4e8',
        fogColor: '#d9e3e8',
        fogNear: 18,
        fogFar: 80,
        hemiSky: '#b8d9ff',
        hemiGround: '#635d3b',
        hemiInt: 0.98,
        dirColor: '#ffefd4',
        dirInt: 2.15,
        dirPos: [10, 12, 8],
        pointColor: '#ffffff',
        pointInt: 0,
        pointPos: [0, 3, 0],
      };
  }
}
