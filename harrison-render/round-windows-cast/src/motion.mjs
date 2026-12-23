import { sin, cos } from './ink.mjs';
export const actions = Object.freeze([
  'idle',
  'wave',
  'walk',
  'talk',
  'think',
  'point',
  'laugh',
  'surprise',
]);

// Ang kanan at kaliwa ay ayon sa screen habang nakaharap sa camera ang tauhan.
// Ang mga keyframe ay nasa local space ng rig. Huwag isama ang posisyon ng camera o scene dito.
export function motion(a, t, action, phase) {
  const sway = sin(t * 2.65 + phase),
    hip = a.legs;
  const o = {
    t,
    lean: 0.016 * sway,
    tilt: -0.024 * sway,
    bounce: 0.011 * sway,
    happy: a.happy,
    gaze: 0.6 * sin(1.68 * t + phase),
    yaw: 0.092 * cos(1.18 * t + phase),
  };
  switch (action) {
    case 'idle': {
      const side = phase % 2 === 0 ? 1 : -1;
      o[side > 0 ? 'gripR' : 'gripL'] = [
        side * (a.width - 0.008),
        hip + 0.213 + 0.02 * sway,
        0.226,
      ];
      break;
    }
    case 'wave': {
      const w = sin(t * 8);
      o.gripR = [0.85 + 0.173 * w, hip + 1.297 - 0.051 * w * w, 0.285];
      o.happy = 1;
      o.tilt = 0.083 + 0.021 * w;
      o.lean = 0.041;
      o.gaze = 0.79;
      break;
    }
    case 'walk': {
      // Ang paa sa sahig ang sumasalo ng bigat. Iangat lang ang paa na isinusulong.
      // Ang unang kalahati ng hakbang ay lapat sa lupa, kasunod ang pag-angat.
      const q = t * 2 * Math.PI * 1.19;
      o.bounce = -0.045 * Math.cos(q * 2) - 0.018;
      o.lean = -0.047;
      o.yaw = 0.294;
      o.gaze = 0.81;
      for (const s of [-1, 1]) {
        const step = s * cos(q);
        const up = Math.max(0, -s * sin(q));
        const forward = 0.168 * step;
        o[s < 0 ? 'footL' : 'footR'] = [
          s * 0.24 + 0.103 * up,
          0.171 * up * up,
          0.046 + 0.185 * up,
        ];
        o[s < 0 ? 'gripL' : 'gripR'] = [
          s * (a.width + 0.119) - forward,
          hip + 0.024 + 0.104 * step * step,
          0.32 - 0.054 * step,
        ];
      }
      break;
    }
    case 'talk':
      o.talk = 0.18 + 0.69 * Math.abs(sin(12 * t) * cos(3.4 * t));
      o.nod = 0.097 * sin(4 * t);
      o.gripL = [-0.716 + 0.079 * sway, hip + 0.542 + 0.139 * cos(t * 4), 0.312];
      o.gripR = [0.636, hip + 0.196 - 0.086 * sway, 0.242];
      break;
    case 'think':
      o.gripR = [0.09, hip + 0.939 + 0.012 * sway, 0.33];
      o.gripL = [-0.447, hip + 0.266, 0.254];
      o.happy = 0;
      o.frown = 0.412;
      o.tilt = -0.123;
      o.look = 0.91;
      o.gaze = -0.843;
      break;
    case 'point':
      o.lean = -0.083;
      o.yaw = 0.397;
      o.gaze = 1;
      o.gripR = [1.319, hip + 0.861 + 0.073 * sway, 0.226];
      o.gripL = [-0.382, hip + 0.261, 0.27];
      o.grip = 0.95;
      break;
    case 'laugh':
      o.laugh = 0.77 + 0.216 * cos(17 * t);
      o.tilt = 0.064 * sin(t * 6);
      o.nod = -0.196;
      o.bounce = 0.029 * sin(17 * t);
      o.gripL = [-0.211, hip + 0.318 + 0.027 * sway, 0.357];
      o.gripR = [0.265, hip + 0.394 + 0.016 * sway, 0.37];
      break;
    case 'surprise':
      o.alert = 1;
      o.happy = 0;
      o.surprise = 0.991;
      o.nod = -0.142;
      o.gripL = [-0.614, hip + 1.024, 0.233];
      o.gripR = [0.603, hip + 1.037, 0.23];
      break;
    default:
      throw new RangeError('Unknown motion ' + action);
  }
  return o;
}
