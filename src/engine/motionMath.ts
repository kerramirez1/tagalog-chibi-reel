// Deterministic frame-driven motion math & physics helpers for Remotion + Three.js.
// Zero real-time clocks, zero unseeded randomness, zero accumulated simulation error.

export {
  clamp01,
  smoothstep,
  easeOutCubic,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeInBack,
  dampedSpring,
  anticipateOvershoot,
  squashStretch,
  arcVec3,
  impactPulse,
  directionalShake,
  handheldSway,
  isNaturalBlink,
  naturalBreath,
  smearWindow,
} from '../rizal/motion';

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const lerpVec3 = (
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Deterministic Mulberry32-style hash in [0, 1). */
export function seededRandom(seed: number): number {
  let t = (Math.floor(seed * 1000) + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Smooth 1D value noise driven purely by continuous float t + integer seed. */
export function smoothNoise1D(t: number, seed = 1): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  const a = seededRandom(i + seed * 97.3);
  const b = seededRandom(i + 1 + seed * 97.3);
  return a + (b - a) * u;
}

export interface ReactionState {
  anticipation: number;
  impulse: number;
  wobble: number;
  stretch: number;
  settle: number;
}

/**
 * Computes classic 6-phase character reaction envelope from exact trigger frame:
 * 1. Anticipation -> 2. Primary action -> 3. Contact -> 4. Follow-through -> 5. Overshoot -> 6. Settle.
 */
export function CharacterReaction(
  frame: number,
  triggerFrame: number,
  opts?: { antFrames?: number; activeFrames?: number; settleDecay?: number; wobbleFreq?: number }
): ReactionState {
  const ant = opts?.antFrames ?? 5;
  const act = opts?.activeFrames ?? 4;
  const decay = opts?.settleDecay ?? 0.16;
  const freq = opts?.wobbleFreq ?? 0.68;
  const dt = frame - triggerFrame;

  if (dt < -ant || dt > 70) {
    return { anticipation: 0, impulse: 0, wobble: 0, stretch: 0, settle: dt > 70 ? 1 : 0 };
  }
  if (dt < 0) {
    const p = 1 + dt / ant; // 0 -> 1 before trigger
    const s = Math.sin(p * Math.PI * 0.5);
    return { anticipation: s, impulse: 0, wobble: 0, stretch: -0.14 * s, settle: 0 };
  }
  if (dt < act) {
    const p = dt / act;
    const ease = 1 - Math.pow(1 - p, 3);
    return {
      anticipation: Math.max(0, 1 - p * 2),
      impulse: ease,
      wobble: Math.sin(p * Math.PI) * 0.25,
      stretch: 0.28 * Math.sin(p * Math.PI),
      settle: 0,
    };
  }
  const s = dt - act;
  const env = Math.exp(-decay * s);
  const osc = Math.cos(freq * s);
  return {
    anticipation: 0,
    impulse: 1 + 0.14 * env * osc,
    wobble: env * Math.sin(freq * s * 1.15),
    stretch: -0.12 * env * osc,
    settle: 1 - env,
  };
}

/**
 * Lightning bolt impact flash envelope:
 * - frames 0..1: intense white-blue full flash + silhouette
 * - frames 2..3: X-ray cartoon skeleton flash
 * - frames 4..12: rapid cool sky afterglow decay
 */
export function lightningEnvelope(frame: number, strikeFrame: number) {
  const dt = frame - strikeFrame;
  if (dt < -4 || dt > 30) {
    return { preFlicker: 0, flash: 0, skeleton: 0, boltVisible: 0, afterglow: 0, smoke: dt > 30 ? 1 : 0 };
  }
  if (dt < 0) {
    return { preFlicker: dt === -1 ? 0.35 : 0, flash: 0, skeleton: 0, boltVisible: 0, afterglow: 0, smoke: 0 };
  }
  if (dt === 0) return { preFlicker: 0, flash: 1.0, skeleton: 0.0, boltVisible: 1.0, afterglow: 1.0, smoke: 0 };
  if (dt === 1) return { preFlicker: 0, flash: 0.65, skeleton: 1.0, boltVisible: 1.0, afterglow: 0.9, smoke: 0 };
  if (dt === 2) return { preFlicker: 0, flash: 0.25, skeleton: 1.0, boltVisible: 0.85, afterglow: 0.72, smoke: 0.2 };
  if (dt === 3) return { preFlicker: 0, flash: 0.12, skeleton: 0.35, boltVisible: 0.45, afterglow: 0.55, smoke: 0.45 };
  const decay = Math.exp(-(dt - 3) * 0.24);
  return {
    preFlicker: 0,
    flash: dt <= 5 ? 0.08 * decay : 0,
    skeleton: 0,
    boltVisible: dt <= 6 ? 0.25 * decay : 0,
    afterglow: decay * 0.45,
    smoke: Math.min(1, (dt - 2) / 6),
  };
}
