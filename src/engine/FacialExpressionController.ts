// Reusable FacialExpressionController with all 23 required cartoon expressions,
// smooth interpolation, independent pupil tracking, brow asymmetry, cheek squash,
// detailed mouths (teeth + tongue), tears, sweat, blinks, and missing eyebrows state.

import { clamp01, lerp } from './motionMath';

export type ExpressionName =
  | 'neutral'
  | 'curious'
  | 'suspicious'
  | 'confused'
  | 'happy'
  | 'innocent'
  | 'smug'
  | 'embarrassed'
  | 'angry'
  | 'terrified'
  | 'shocked'
  | 'disgusted'
  | 'frustrated'
  | 'disappointed'
  | 'proud'
  | 'uncontrollable_laughter'
  | 'deadpan'
  | 'mischievous'
  | 'nervous_smile'
  | 'sarcastic_eyeroll'
  | 'dazed'
  | 'resigned'
  | 'wary'
  | 'sweet_dangerous_smile'
  | 'jealous_interrogation'
  | 'panicked_realization'
  | 'relieved_laughter'
  | 'final_stunned_suspicion';

export interface FaceParams {
  eyeOpenL: number; // 0 closed .. 1 normal .. 1.35 wide
  eyeOpenR: number;
  pupilScale: number; // 0.35 tiny shocked .. 1.0 normal .. 1.25 happy
  pupilX: number; // -1..1
  pupilY: number; // -1..1
  eyeArcStyle: number; // 0 normal circle, 1 happy/laugh ^^ arc, -1 wince > <
  eyeSpiral: number; // 0 normal, 1 dazed spirals
  browYL: number; // -1 raised .. 1 lowered
  browYR: number;
  browRotL: number; // radians, + tilts inner down (angry)
  browRotR: number;
  mouthWidth: number; // 0.3..1.4
  mouthOpen: number; // 0 closed .. 1 wide open
  mouthSmile: number; // -1 frown .. 0 flat .. 1 big smile
  mouthSkew: number; // -1..1 smirk asymmetry
  showTeeth: number; // 0..1
  showTongue: number; // 0..1
  mouthWavy: number; // 0..1 confused/dazed/nervous wave
  blush: number; // 0..1
  cheekSquash: number; // 0..1 pushes lower eyelids/cheeks up
  headTilt: number; // radians
  tears: number; // 0..1
  sweatDrop: number; // 0..1
  eyebrowFade?: number; // 0 visible, 1 singed/missing!
  browSoot?: number; // 0..1 black smudge where brows used to be
  angerVein?: number; // 0..1 popping anime/cartoon cross vein on forehead!
}

const BASE: FaceParams = {
  eyeOpenL: 1,
  eyeOpenR: 1,
  pupilScale: 1,
  pupilX: 0,
  pupilY: 0,
  eyeArcStyle: 0,
  eyeSpiral: 0,
  browYL: 0,
  browYR: 0,
  browRotL: 0,
  browRotR: 0,
  mouthWidth: 0.72,
  mouthOpen: 0,
  mouthSmile: 0.08,
  mouthSkew: 0,
  showTeeth: 0,
  showTongue: 0,
  mouthWavy: 0,
  blush: 0.25,
  cheekSquash: 0,
  headTilt: 0,
  tears: 0,
  sweatDrop: 0,
};

export const EXPRESSION_PRESETS: Record<ExpressionName, FaceParams> = {
  neutral: { ...BASE },
  curious: {
    ...BASE,
    eyeOpenL: 1.08, eyeOpenR: 0.96, pupilX: 0.25, pupilY: -0.25,
    browYL: -0.65, browYR: 0.15, browRotL: -0.18, browRotR: 0.12,
    mouthWidth: 0.45, mouthSmile: 0.12, mouthSkew: 0.25, headTilt: 0.11,
  },
  suspicious: {
    ...BASE,
    eyeOpenL: 0.48, eyeOpenR: 0.56, pupilX: 0.55, pupilY: 0,
    browYL: 0.55, browYR: -0.15, browRotL: 0.24, browRotR: -0.05,
    mouthWidth: 0.58, mouthSmile: -0.12, mouthSkew: -0.35, headTilt: -0.06,
  },
  confused: {
    ...BASE,
    eyeOpenL: 1.12, eyeOpenR: 0.75, pupilX: -0.15, pupilY: -0.35,
    browYL: -0.7, browYR: 0.45, browRotL: -0.22, browRotR: 0.2,
    mouthWidth: 0.56, mouthOpen: 0.2, mouthSmile: -0.25, mouthWavy: 0.85, headTilt: 0.14,
  },
  happy: {
    ...BASE,
    eyeOpenL: 1.06, eyeOpenR: 1.06, pupilScale: 1.12,
    browYL: -0.35, browYR: -0.35, browRotL: -0.08, browRotR: 0.08,
    mouthWidth: 0.96, mouthOpen: 0.55, mouthSmile: 0.95, showTeeth: 0.9, showTongue: 0.7,
    blush: 0.65, cheekSquash: 0.45,
  },
  innocent: {
    ...BASE,
    eyeOpenL: 1.24, eyeOpenR: 1.24, pupilScale: 1.25, pupilY: -0.15,
    browYL: -0.5, browYR: -0.5, browRotL: -0.24, browRotR: 0.24,
    mouthWidth: 0.46, mouthSmile: 0.38, blush: 0.75, headTilt: 0.08,
  },
  smug: {
    ...BASE,
    eyeOpenL: 0.62, eyeOpenR: 0.78, pupilX: 0.25,
    browYL: -0.45, browYR: 0.35, browRotL: -0.12, browRotR: 0.22,
    mouthWidth: 0.8, mouthSmile: 0.65, mouthSkew: 0.65, headTilt: -0.09,
  },
  embarrassed: {
    ...BASE,
    eyeOpenL: 0.86, eyeOpenR: 0.86, pupilX: -0.45, pupilY: 0.28,
    browYL: -0.2, browYR: -0.2, browRotL: -0.36, browRotR: 0.36,
    mouthWidth: 0.52, mouthSmile: -0.25, mouthWavy: 0.55, blush: 1.0, sweatDrop: 1.0, headTilt: -0.08,
  },
  angry: {
    ...BASE,
    eyeOpenL: 0.82, eyeOpenR: 0.82, pupilScale: 0.78,
    browYL: 0.85, browYR: 0.85, browRotL: 0.45, browRotR: -0.45,
    mouthWidth: 0.92, mouthOpen: 0.55, mouthSmile: -0.8, showTeeth: 1.0, blush: 0.4,
  },
  terrified: {
    ...BASE,
    eyeOpenL: 1.38, eyeOpenR: 1.38, pupilScale: 0.36,
    browYL: -1.0, browYR: -1.0, browRotL: -0.38, browRotR: 0.38,
    mouthWidth: 0.9, mouthOpen: 0.95, mouthSmile: -0.75, showTeeth: 0.85, mouthWavy: 0.65, sweatDrop: 1.0, blush: 0.0,
  },
  shocked: {
    ...BASE,
    eyeOpenL: 1.35, eyeOpenR: 1.35, pupilScale: 0.38, pupilY: -0.1,
    browYL: -0.95, browYR: -0.95, browRotL: -0.22, browRotR: 0.22,
    mouthWidth: 0.62, mouthOpen: 1.0, mouthSmile: -0.15, showTongue: 0.5, blush: 0.0,
  },
  disgusted: {
    ...BASE,
    eyeOpenL: 0.5, eyeOpenR: 0.62, pupilY: 0.15,
    browYL: 0.6, browYR: 0.35, browRotL: 0.32, browRotR: -0.18,
    mouthWidth: 0.72, mouthOpen: 0.25, mouthSmile: -0.75, mouthSkew: -0.4, mouthWavy: 0.5,
  },
  frustrated: {
    ...BASE,
    eyeArcStyle: -1, eyeOpenL: 0.4, eyeOpenR: 0.4,
    browYL: 0.7, browYR: 0.7, browRotL: 0.38, browRotR: -0.38,
    mouthWidth: 0.85, mouthOpen: 0.45, mouthSmile: -0.65, showTeeth: 1.0, sweatDrop: 0.65,
  },
  disappointed: {
    ...BASE,
    eyeOpenL: 0.62, eyeOpenR: 0.62, pupilY: 0.35,
    browYL: 0.15, browYR: 0.15, browRotL: -0.32, browRotR: 0.32,
    mouthWidth: 0.62, mouthSmile: -0.62, blush: 0.1, headTilt: -0.05,
  },
  proud: {
    ...BASE,
    eyeOpenL: 0.72, eyeOpenR: 0.72, eyeArcStyle: 0.6,
    browYL: -0.35, browYR: -0.35, browRotL: 0.08, browRotR: -0.08,
    mouthWidth: 0.86, mouthSmile: 0.75, cheekSquash: 0.35, blush: 0.55, headTilt: -0.08,
  },
  uncontrollable_laughter: {
    ...BASE,
    eyeArcStyle: 1.0, eyeOpenL: 0.25, eyeOpenR: 0.25,
    browYL: -0.6, browYR: -0.6, browRotL: -0.18, browRotR: 0.18,
    mouthWidth: 1.24, mouthOpen: 0.98, mouthSmile: 1.0, showTeeth: 1.0, showTongue: 1.0,
    blush: 0.85, cheekSquash: 0.95, tears: 1.0, headTilt: -0.14,
  },
  deadpan: {
    ...BASE,
    eyeOpenL: 0.62, eyeOpenR: 0.62, pupilScale: 0.92,
    browYL: 0.28, browYR: 0.28, browRotL: 0.02, browRotR: -0.02,
    mouthWidth: 0.64, mouthOpen: 0, mouthSmile: -0.04, blush: 0.15,
  },
  mischievous: {
    ...BASE,
    eyeOpenL: 0.72, eyeOpenR: 0.82, pupilX: 0.45, pupilY: -0.1,
    browYL: 0.45, browYR: -0.35, browRotL: 0.36, browRotR: -0.12,
    mouthWidth: 0.96, mouthOpen: 0.22, mouthSmile: 0.9, mouthSkew: 0.52, showTeeth: 0.9,
  },
  nervous_smile: {
    ...BASE,
    eyeOpenL: 0.94, eyeOpenR: 0.88, pupilX: 0.35, pupilY: 0.15,
    browYL: -0.45, browYR: -0.35, browRotL: -0.3, browRotR: 0.3,
    mouthWidth: 0.92, mouthOpen: 0.24, mouthSmile: 0.55, showTeeth: 1.0, sweatDrop: 1.0, blush: 0.55,
  },
  sarcastic_eyeroll: {
    ...BASE,
    eyeOpenL: 0.74, eyeOpenR: 0.74, pupilX: 0.15, pupilY: -0.82,
    browYL: -0.55, browYR: 0.25, browRotL: -0.12, browRotR: 0.18,
    mouthWidth: 0.68, mouthSmile: -0.22, mouthSkew: -0.55, headTilt: 0.1,
  },
  dazed: {
    ...BASE,
    eyeSpiral: 1.0, eyeOpenL: 1.05, eyeOpenR: 0.88,
    browYL: -0.35, browYR: 0.35, browRotL: -0.32, browRotR: 0.22,
    mouthWidth: 0.62, mouthOpen: 0.36, mouthSmile: 0.05, mouthWavy: 0.9, showTongue: 0.35,
    blush: 0.3, headTilt: 0.18,
  },
  resigned: {
    ...BASE,
    eyeOpenL: 0.48, eyeOpenR: 0.48, pupilY: 0.22,
    browYL: 0.12, browYR: 0.12, browRotL: -0.22, browRotR: 0.22,
    mouthWidth: 0.58, mouthOpen: 0, mouthSmile: -0.18, blush: 0.18, headTilt: 0.04,
  },
  wary: {
    ...BASE,
    eyeOpenL: 0.92, eyeOpenR: 0.84, pupilX: 0.2, pupilY: -0.68,
    browYL: -0.42, browYR: 0.28, browRotL: -0.18, browRotR: 0.22,
    mouthWidth: 0.54, mouthSmile: -0.14, mouthSkew: -0.2, blush: 0.18, headTilt: -0.06,
  },
  sweet_dangerous_smile: {
    ...BASE,
    eyeOpenL: 0.42, eyeOpenR: 0.42, pupilScale: 0.68, pupilX: 0.35,
    browYL: 0.38, browYR: 0.38, browRotL: 0.28, browRotR: -0.28,
    mouthWidth: 1.02, mouthOpen: 0.14, mouthSmile: 0.95, showTeeth: 1.0,
    blush: 0.2, headTilt: 0.12, angerVein: 0.85,
  },
  jealous_interrogation: {
    ...BASE,
    eyeOpenL: 0.52, eyeOpenR: 0.56, pupilX: 0.48, pupilScale: 0.72,
    browYL: 0.72, browYR: -0.15, browRotL: 0.38, browRotR: -0.08,
    mouthWidth: 0.68, mouthSmile: -0.28, mouthSkew: -0.45,
    headTilt: -0.09, angerVein: 0.45,
  },
  panicked_realization: {
    ...BASE,
    eyeOpenL: 1.42, eyeOpenR: 1.42, pupilScale: 0.28, pupilY: 0.08,
    browYL: -1.0, browYR: -1.0, browRotL: -0.4, browRotR: 0.4,
    mouthWidth: 0.72, mouthOpen: 0.68, mouthSmile: -0.6, showTeeth: 0.9, mouthWavy: 0.9,
    sweatDrop: 1.0, blush: 0.0,
  },
  relieved_laughter: {
    ...BASE,
    eyeArcStyle: 1.0, eyeOpenL: 0.3, eyeOpenR: 0.3,
    browYL: -0.45, browYR: -0.45, browRotL: -0.15, browRotR: 0.15,
    mouthWidth: 1.05, mouthOpen: 0.65, mouthSmile: 0.95, showTeeth: 0.8,
    blush: 0.55, sweatDrop: 0.75,
  },
  final_stunned_suspicion: {
    ...BASE,
    eyeOpenL: 1.4, eyeOpenR: 1.25, pupilScale: 0.32, pupilX: -0.35,
    browYL: -0.85, browYR: 0.42, browRotL: -0.15, browRotR: 0.32,
    mouthWidth: 0.72, mouthOpen: 0.58, mouthSmile: -0.45, showTeeth: 0.85,
    blush: 0.0, angerVein: 1.0,
  },
};

export function interpolateExpression(from: ExpressionName | FaceParams, to: ExpressionName | FaceParams, t: number): FaceParams {
  const a = typeof from === 'string' ? EXPRESSION_PRESETS[from] : from;
  const b = typeof to === 'string' ? EXPRESSION_PRESETS[to] : to;
  const x = clamp01(t);
  return {
    eyeOpenL: lerp(a.eyeOpenL, b.eyeOpenL, x),
    eyeOpenR: lerp(a.eyeOpenR, b.eyeOpenR, x),
    pupilScale: lerp(a.pupilScale, b.pupilScale, x),
    pupilX: lerp(a.pupilX, b.pupilX, x),
    pupilY: lerp(a.pupilY, b.pupilY, x),
    eyeArcStyle: lerp(a.eyeArcStyle, b.eyeArcStyle, x),
    eyeSpiral: lerp(a.eyeSpiral, b.eyeSpiral, x),
    browYL: lerp(a.browYL, b.browYL, x),
    browYR: lerp(a.browYR, b.browYR, x),
    browRotL: lerp(a.browRotL, b.browRotL, x),
    browRotR: lerp(a.browRotR, b.browRotR, x),
    mouthWidth: lerp(a.mouthWidth, b.mouthWidth, x),
    mouthOpen: lerp(a.mouthOpen, b.mouthOpen, x),
    mouthSmile: lerp(a.mouthSmile, b.mouthSmile, x),
    mouthSkew: lerp(a.mouthSkew, b.mouthSkew, x),
    showTeeth: lerp(a.showTeeth, b.showTeeth, x),
    showTongue: lerp(a.showTongue, b.showTongue, x),
    mouthWavy: lerp(a.mouthWavy, b.mouthWavy, x),
    blush: lerp(a.blush, b.blush, x),
    cheekSquash: lerp(a.cheekSquash, b.cheekSquash, x),
    headTilt: lerp(a.headTilt, b.headTilt, x),
    tears: lerp(a.tears, b.tears, x),
    sweatDrop: lerp(a.sweatDrop, b.sweatDrop, x),
    eyebrowFade: lerp(a.eyebrowFade ?? 0, b.eyebrowFade ?? 0, x),
    browSoot: lerp(a.browSoot ?? 0, b.browSoot ?? 0, x),
    angerVein: lerp(a.angerVein ?? 0, b.angerVein ?? 0, x),
  };
}

/**
 * High-level FacialExpressionController: applies blinking, pupil look override,
 * eyebrow singeing, and subtle living asymmetry deterministically from `frame`.
 */
export function resolveFacialParams(
  frame: number,
  seed: number,
  expr: ExpressionName | FaceParams,
  overrides?: {
    blink?: boolean;
    pupilTarget?: [number, number];
    eyebrowsMissing?: boolean;
    browSoot?: number;
    talkAmount?: number;
  }
): FaceParams {
  const base = typeof expr === 'string' ? EXPRESSION_PRESETS[expr] : expr;
  const microX = Math.sin(frame * 0.043 + seed * 1.7) * 0.06;
  const microY = Math.cos(frame * 0.031 + seed * 2.9) * 0.04;
  const talk = overrides?.talkAmount ?? 0;

  return {
    ...base,
    eyeOpenL: overrides?.blink ? 0.05 : base.eyeOpenL,
    eyeOpenR: overrides?.blink ? 0.05 : base.eyeOpenR,
    pupilX: Math.max(-1, Math.min(1, (overrides?.pupilTarget?.[0] ?? base.pupilX) + microX)),
    pupilY: Math.max(-1, Math.min(1, (overrides?.pupilTarget?.[1] ?? base.pupilY) + microY)),
    mouthOpen: Math.min(1, base.mouthOpen + talk * 0.42),
    eyebrowFade: overrides?.eyebrowsMissing ? 1 : (base.eyebrowFade ?? 0),
    browSoot: overrides?.browSoot ?? (overrides?.eyebrowsMissing ? 0.85 : (base.browSoot ?? 0)),
  };
}
