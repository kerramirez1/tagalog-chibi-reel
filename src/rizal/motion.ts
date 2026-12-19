// Deterministic handcrafted animation & physics helpers for PedroUtang1844
// Strictly no linear easing on character limbs, heads, or props.

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export const smoothstep = (t: number): number => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

export const easeOutCubic = (t: number): number => {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x) * (1 - x);
};

export const easeInCubic = (t: number): number => {
  const x = clamp01(t);
  return x * x * x;
};

export const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

export const easeOutBack = (t: number, overshoot = 1.70158): number => {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + overshoot * Math.pow(x - 1, 2);
};

export const easeInBack = (t: number, overshoot = 1.5): number => {
  const x = clamp01(t);
  const c3 = overshoot + 1;
  return c3 * x * x * x - overshoot * x * x;
};

/**
 * Analytic damped harmonic spring settle (0 -> 1 with crisp overshoot).
 * Deterministic from frame count only — safe for arbitrary frame seeking & chunked rendering.
 */
export function dampedSpring(
  elapsedFrames: number,
  opts?: { stiffness?: number; damping?: number; fps?: number }
): number {
  if (elapsedFrames <= 0) return 0;
  const fps = opts?.fps ?? 30;
  const t = elapsedFrames / fps;
  const k = opts?.stiffness ?? 260;
  const c = opts?.damping ?? 15;
  const w0 = Math.sqrt(k);
  const zeta = c / (2 * w0);

  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * w0 * t);
    return 1 - decay * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }
  const decay = Math.exp(-w0 * t);
  return 1 - decay * (1 + w0 * t);
}

/**
 * Anticipation -> Fast Action -> Overshoot & Settle curve (0 -> 1).
 * Pulls back by `anticipationAmt` for `anticipationFrames`, snaps across `actionFrames`,
 * then overshoots by ~`overshootAmt` and settles via damped oscillation.
 */
export function anticipateOvershoot(
  elapsedFrames: number,
  opts?: {
    anticipationFrames?: number;
    actionFrames?: number;
    anticipationAmt?: number;
    overshootAmt?: number;
    settleFreq?: number;
    settleDecay?: number;
  }
): number {
  if (elapsedFrames <= 0) return 0;
  const antF = opts?.anticipationFrames ?? 5;
  const actF = opts?.actionFrames ?? 4;
  const antAmt = opts?.anticipationAmt ?? 0.16;
  const ovAmt = opts?.overshootAmt ?? 0.11;
  const freq = opts?.settleFreq ?? 0.72;
  const decay = opts?.settleDecay ?? 0.24;

  if (elapsedFrames <= antF) {
    const p = elapsedFrames / antF;
    return -antAmt * Math.sin(p * Math.PI * 0.85);
  }
  if (elapsedFrames <= antF + actF) {
    const p = (elapsedFrames - antF) / actF;
    const startVal = -antAmt * Math.sin(0.85 * Math.PI);
    const targetVal = 1 + ovAmt;
    return startVal + (targetVal - startVal) * easeOutCubic(p);
  }
  const s = elapsedFrames - (antF + actF);
  return 1 + ovAmt * Math.exp(-decay * s) * Math.cos(freq * s);
}

/**
 * Volume-preserving 2D squash-and-stretch.
 * stretch > 0 -> tall & thin (jump / shock); stretch < 0 -> wide & flat (landing / heavy impact).
 */
export function squashStretch(stretch: number): { sx: number; sy: number } {
  const clamped = Math.max(-0.34, Math.min(0.36, stretch));
  const sy = 1 + clamped;
  const sx = 1 / sy;
  return { sx, sy };
}

/**
 * Curved 3D parabolic arc interpolation between two points.
 */
export function arcVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
  liftY = 0.25,
  bowZ = 0.0
): [number, number, number] {
  const x = clamp01(t);
  const h = 4 * x * (1 - x);
  return [
    a[0] + (b[0] - a[0]) * x,
    a[1] + (b[1] - a[1]) * x + liftY * h,
    a[2] + (b[2] - a[2]) * x + bowZ * h,
  ];
}

/**
 * Sample a pose/value function with secondary-motion lag (2-4 frames behind primary).
 */
export function delayedFollow<T>(
  fn: (f: number) => T,
  frame: number,
  lagFrames = 3
): T {
  return fn(Math.max(0, frame - lagFrames));
}

/**
 * Hit-stop remapper: pauses character/prop clock for `holdFrames` at `impactFrame`.
 */
export function applyHitStop(
  frame: number,
  impactFrame: number,
  holdFrames = 3
): number {
  if (frame < impactFrame) return frame;
  if (frame < impactFrame + holdFrames) return impactFrame;
  return frame - holdFrames;
}

/**
 * Impact squash pulse decaying after an impact frame.
 */
export function impactPulse(frame: number, impactFrame: number, strength = 0.16, decay = 0.34): number {
  const d = frame - impactFrame;
  if (d < 0 || d > 28) return 0;
  return -strength * Math.exp(-decay * d) * Math.cos(d * 0.95);
}

/**
 * Decaying directional camera shake after heavy impact hits.
 */
export function directionalShake(
  frame: number,
  impactFrame: number,
  dir: [number, number, number],
  amplitude = 0.16,
  duration = 14
): [number, number, number] {
  const d = frame - impactFrame;
  if (d < 0 || d >= duration) return [0, 0, 0];
  const env = Math.pow(1 - d / duration, 1.8) * Math.sin(d * 2.55);
  const m = env * amplitude;
  return [dir[0] * m, dir[1] * m, dir[2] * m];
}

/**
 * Deterministic multi-octave non-repetitive handheld sway (never robotic single sine).
 */
export function handheldSway(frame: number, seed: number, amp = 0.03): [number, number] {
  const t = frame / 30;
  const x =
    Math.sin(t * 1.13 + seed * 1.7) * 0.55 +
    Math.sin(t * 2.71 + seed * 3.1) * 0.3 +
    Math.sin(t * 5.07 + seed * 0.9) * 0.15;
  const y =
    Math.cos(t * 0.91 + seed * 2.3) * 0.5 +
    Math.sin(t * 2.19 + seed * 4.7) * 0.32 +
    Math.cos(t * 4.63 + seed * 1.3) * 0.18;
  return [x * amp, y * amp * 0.72];
}

/**
 * Seeded pseudo-random hash (0..1) for deterministic blinks, eye darts, dust motes.
 */
export function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Unsynchronized natural character blink (irregular intervals per seed, double-blink occasional).
 */
export function isNaturalBlink(frame: number, seed: number): boolean {
  const period = 82 + Math.floor(hash01(seed * 19.3) * 53); // 82..134 frames (~2.7-4.5s)
  const offset = Math.floor(hash01(seed * 7.1) * period);
  const cycle = Math.floor((frame + offset) / period);
  const inCycle = (frame + offset) % period;
  const dur = 3 + (hash01(cycle * 3.7 + seed) > 0.7 ? 1 : 0);
  if (inCycle < dur) return true;
  // Occasional double-blink
  if (hash01(cycle * 11.3 + seed * 2.9) > 0.8 && inCycle >= dur + 5 && inCycle < dur + 8) {
    return true;
  }
  return false;
}

/**
 * Natural organic breathing curve (pause slightly at bottom, gentle chest rise).
 */
export function naturalBreath(frame: number, seed: number, rate = 0.085): number {
  const p = (frame * rate + seed * 1.9) % (Math.PI * 2);
  // Asymmetric inhale/exhale shape
  const raw = Math.sin(p) * 0.7 + Math.sin(p * 2 - 0.8) * 0.22;
  return raw;
}

/**
 * Step-function pose hold helper: snaps pose changes every `hold` frames
 * while keeping smooth camera motion at 30 fps ("animated film" feel).
 */
export function steppedFrame(frame: number, hold = 1): number {
  if (hold <= 1) return frame;
  return Math.floor(frame / hold) * hold;
}

/**
 * Deterministic smear opacity for very fast actions (arm wave, page rip, door vibration).
 */
export function smearWindow(frame: number, startF: number, endF: number): number {
  if (frame < startF || frame > endF) return 0;
  const p = (frame - startF) / Math.max(1, endF - startF);
  return Math.sin(p * Math.PI);
}

/**
 * Smooth weighted 2D eye-dart target shifting between talking partner and focal prop.
 */
export function eyeDartOffset(frame: number, seed: number, biasX = 0, biasY = 0): [number, number] {
  const beat = Math.floor((frame + seed * 17) / 42);
  const dx = (hash01(beat * 5.3 + seed) - 0.5) * 6.0 + biasX;
  const dy = (hash01(beat * 8.9 + seed * 1.7) - 0.5) * 3.5 + biasY;
  // Transition smoothly over 3 frames from previous beat
  const local = (frame + seed * 17) % 42;
  const prevBeat = beat - 1;
  const px = (hash01(prevBeat * 5.3 + seed) - 0.5) * 6.0 + biasX;
  const py = (hash01(prevBeat * 8.9 + seed * 1.7) - 0.5) * 3.5 + biasY;
  const blend = easeOutCubic(Math.min(1, local / 4));
  return [px + (dx - px) * blend, py + (dy - py) * blend];
}
