// CharacterPoseController: view selection (NEVER rotating flat cards edge-on!),
// full-body pose presets with TwoBoneIK hand & foot targets, and HandAttachment world socket transform.

import { Vec2 } from './TwoBoneIK';
import { lerp } from './motionMath';

export type CharacterView = 'front' | 'three_quarter' | 'side' | 'rear';

export type PoseName =
  | 'idle'
  | 'wave'
  | 'binoculars'
  | 'walk'
  | 'run'
  | 'drive'
  | 'sit'
  | 'hop_left_foot'
  | 'carry_bucket'
  | 'pat_head'
  | 'douse_head'
  | 'fish'
  | 'hold_branch'
  | 'arms_crossed'
  | 'thumbs_up'
  | 'dazed_wobble'
  | 'crawl'
  | 'laugh_full'
  | 'whisper_lean'
  | 'point_up'
  | 'shock_jump'
  | 'bear_reach'
  | 'bear_retreat'
  | 'hug_sweet'
  | 'explode_point'
  | 'pillow_hide'
  | 'drink_water'
  | 'fan_self'
  | 'clutch_chest'
  | 'shrug'
  | 'hold_slippers';

export type HandStyle = 'fist' | 'open' | 'thumbs_up' | 'grip' | 'wave' | 'point';

export interface CharacterPoseState {
  torsoLean: number; // radians (+ right)
  hipOffsetY: number; // canvas px (+ down)
  headOffsetY: number;
  headRot: number;
  leftHandTarget: Vec2; // relative to shoulder center (0,0) in canvas px
  rightHandTarget: Vec2;
  leftFootTarget: Vec2; // relative to hip center (0,0) in canvas px
  rightFootTarget: Vec2;
  leftHandStyle: HandStyle;
  rightHandStyle: HandStyle;
  armBendL: 1 | -1;
  armBendR: 1 | -1;
  legBendL: 1 | -1;
  legBendR: 1 | -1;
  facingFlip?: 1 | -1; // flips silhouette cleanly for left/right side views
}

/**
 * Resolves discrete illustrated character view from world yaw vs camera yaw.
 * Prevents flat-plane paper-thin rotation during camera orbits!
 */
export function resolveViewMode(charYaw: number, cameraYaw: number): { view: CharacterView; flip: 1 | -1 } {
  let diff = (charYaw - cameraYaw) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  const abs = Math.abs(diff);
  const flip: 1 | -1 = diff < 0 ? -1 : 1;

  if (abs < 0.36) return { view: 'front', flip: 1 };
  if (abs < 1.05) return { view: 'three_quarter', flip };
  if (abs < 2.08) return { view: 'side', flip };
  return { view: 'rear', flip: 1 };
}

export const POSE_PRESETS: Record<PoseName, CharacterPoseState> = {
  idle: {
    torsoLean: 0, hipOffsetY: 0, headOffsetY: 0, headRot: 0,
    leftHandTarget: { x: -72, y: 118 }, rightHandTarget: { x: 72, y: 118 },
    leftFootTarget: { x: -28, y: 162 }, rightFootTarget: { x: 28, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  wave: {
    torsoLean: -0.05, hipOffsetY: -4, headOffsetY: 0, headRot: -0.06,
    leftHandTarget: { x: -74, y: 112 }, rightHandTarget: { x: 118, y: -62 },
    leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 32, y: 162 },
    leftHandStyle: 'fist', rightHandStyle: 'wave',
    armBendL: 1, armBendR: 1, legBendL: -1, legBendR: 1,
  },
  binoculars: {
    torsoLean: 0.04, hipOffsetY: 0, headOffsetY: 4, headRot: 0.04,
    leftHandTarget: { x: -34, y: -74 }, rightHandTarget: { x: 34, y: -74 },
    leftFootTarget: { x: -32, y: 162 }, rightFootTarget: { x: 32, y: 162 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  walk: {
    torsoLean: 0.06, hipOffsetY: 0, headOffsetY: 0, headRot: -0.03,
    leftHandTarget: { x: -82, y: 102 }, rightHandTarget: { x: 82, y: 92 },
    leftFootTarget: { x: -42, y: 158 }, rightFootTarget: { x: 42, y: 148 },
    leftHandStyle: 'fist', rightHandStyle: 'fist',
    armBendL: 1, armBendR: -1, legBendL: 1, legBendR: 1,
  },
  run: {
    torsoLean: 0.22, hipOffsetY: 8, headOffsetY: 2, headRot: -0.1,
    leftHandTarget: { x: -98, y: 66 }, rightHandTarget: { x: 102, y: 54 },
    leftFootTarget: { x: -64, y: 138 }, rightFootTarget: { x: 66, y: 144 },
    leftHandStyle: 'fist', rightHandStyle: 'fist',
    armBendL: 1, armBendR: -1, legBendL: 1, legBendR: 1,
  },
  drive: {
    torsoLean: 0.05, hipOffsetY: 36, headOffsetY: 0, headRot: 0,
    leftHandTarget: { x: -32, y: 42 }, rightHandTarget: { x: 46, y: 38 },
    leftFootTarget: { x: -24, y: 112 }, rightFootTarget: { x: 34, y: 112 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: 1, legBendR: 1,
  },
  sit: {
    torsoLean: -0.02, hipOffsetY: 38, headOffsetY: 0, headRot: 0,
    leftHandTarget: { x: -48, y: 98 }, rightHandTarget: { x: 48, y: 98 },
    leftFootTarget: { x: -34, y: 120 }, rightFootTarget: { x: 36, y: 120 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  hop_left_foot: {
    torsoLean: -0.12, hipOffsetY: -20, headOffsetY: 0, headRot: 0.12,
    leftHandTarget: { x: -96, y: 62 }, rightHandTarget: { x: 26, y: 134 },
    leftFootTarget: { x: -16, y: 162 }, rightFootTarget: { x: 46, y: 98 },
    leftHandStyle: 'open', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  carry_bucket: {
    torsoLean: -0.04, hipOffsetY: 2, headOffsetY: 0, headRot: 0,
    leftHandTarget: { x: -72, y: 114 }, rightHandTarget: { x: 86, y: 96 },
    leftFootTarget: { x: -28, y: 162 }, rightFootTarget: { x: 28, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  pat_head: {
    torsoLean: -0.04, hipOffsetY: 0, headOffsetY: 2, headRot: 0.08,
    leftHandTarget: { x: -46, y: -140 }, rightHandTarget: { x: 64, y: -128 },
    leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 30, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  douse_head: {
    torsoLean: 0.06, hipOffsetY: 8, headOffsetY: 6, headRot: -0.08,
    leftHandTarget: { x: -64, y: -102 }, rightHandTarget: { x: 52, y: -136 },
    leftFootTarget: { x: -34, y: 162 }, rightFootTarget: { x: 34, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  fish: {
    torsoLean: 0.08, hipOffsetY: 28, headOffsetY: 4, headRot: 0.14,
    leftHandTarget: { x: 28, y: 66 }, rightHandTarget: { x: 84, y: 42 },
    leftFootTarget: { x: -26, y: 122 }, rightFootTarget: { x: 42, y: 122 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: 1, legBendR: 1,
  },
  hold_branch: {
    torsoLean: 0.16, hipOffsetY: 4, headOffsetY: 0, headRot: -0.06,
    leftHandTarget: { x: 44, y: 36 }, rightHandTarget: { x: 96, y: 10 },
    leftFootTarget: { x: -48, y: 162 }, rightFootTarget: { x: 42, y: 162 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  arms_crossed: {
    torsoLean: -0.03, hipOffsetY: 0, headOffsetY: 0, headRot: 0,
    leftHandTarget: { x: 26, y: 66 }, rightHandTarget: { x: -26, y: 74 },
    leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 30, y: 162 },
    leftHandStyle: 'fist', rightHandStyle: 'fist',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  thumbs_up: {
    torsoLean: -0.03, hipOffsetY: 0, headOffsetY: 0, headRot: 0.1,
    leftHandTarget: { x: -72, y: 118 }, rightHandTarget: { x: 98, y: 24 },
    leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 30, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'thumbs_up',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  dazed_wobble: {
    torsoLean: 0.14, hipOffsetY: 12, headOffsetY: 4, headRot: -0.18,
    leftHandTarget: { x: -86, y: 82 }, rightHandTarget: { x: 92, y: 40 },
    leftFootTarget: { x: -38, y: 160 }, rightFootTarget: { x: 40, y: 160 },
    leftHandStyle: 'open', rightHandStyle: 'thumbs_up',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  crawl: {
    torsoLean: 0.72, hipOffsetY: 82, headOffsetY: -6, headRot: -0.45,
    leftHandTarget: { x: 84, y: 92 }, rightHandTarget: { x: 118, y: 78 },
    leftFootTarget: { x: -58, y: 78 }, rightFootTarget: { x: -24, y: 78 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: -1, armBendR: -1, legBendL: 1, legBendR: 1,
  },
  laugh_full: {
    torsoLean: 0.18, hipOffsetY: 18, headOffsetY: -4, headRot: -0.16,
    leftHandTarget: { x: -24, y: 82 }, rightHandTarget: { x: 24, y: 82 },
    leftFootTarget: { x: -36, y: 156 }, rightFootTarget: { x: 36, y: 156 },
    leftHandStyle: 'fist', rightHandStyle: 'fist',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  whisper_lean: {
    torsoLean: 0.14, hipOffsetY: 4, headOffsetY: 0, headRot: 0.12,
    leftHandTarget: { x: -64, y: 114 }, rightHandTarget: { x: 28, y: -42 },
    leftFootTarget: { x: -28, y: 162 }, rightFootTarget: { x: 32, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  point_up: {
    torsoLean: -0.05, hipOffsetY: 0, headOffsetY: 0, headRot: -0.12,
    leftHandTarget: { x: -72, y: 112 }, rightHandTarget: { x: 74, y: -112 },
    leftFootTarget: { x: -28, y: 162 }, rightFootTarget: { x: 28, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'point',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  shock_jump: {
    torsoLean: -0.08, hipOffsetY: -36, headOffsetY: -6, headRot: -0.12,
    leftHandTarget: { x: -116, y: -44 }, rightHandTarget: { x: 116, y: -44 },
    leftFootTarget: { x: -46, y: 142 }, rightFootTarget: { x: 46, y: 142 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  bear_reach: {
    torsoLean: 0.18, hipOffsetY: 10, headOffsetY: 0, headRot: 0.1,
    leftHandTarget: { x: -72, y: 78 }, rightHandTarget: { x: 122, y: 42 },
    leftFootTarget: { x: -42, y: 158 }, rightFootTarget: { x: 44, y: 158 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  bear_retreat: {
    torsoLean: -0.14, hipOffsetY: 4, headOffsetY: 0, headRot: -0.1,
    leftHandTarget: { x: -94, y: -22 }, rightHandTarget: { x: 88, y: 6 },
    leftFootTarget: { x: -48, y: 162 }, rightFootTarget: { x: 44, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  hug_sweet: {
    torsoLean: 0.14, hipOffsetY: 4, headOffsetY: 0, headRot: 0.12,
    leftHandTarget: { x: 56, y: 42 }, rightHandTarget: { x: 96, y: 64 },
    leftFootTarget: { x: -24, y: 162 }, rightFootTarget: { x: 24, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  explode_point: {
    torsoLean: 0.24, hipOffsetY: -6, headOffsetY: -4, headRot: 0.08,
    leftHandTarget: { x: -86, y: 74 }, rightHandTarget: { x: 136, y: -26 },
    leftFootTarget: { x: -36, y: 162 }, rightFootTarget: { x: 38, y: 162 },
    leftHandStyle: 'fist', rightHandStyle: 'point',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  pillow_hide: {
    torsoLean: -0.12, hipOffsetY: 22, headOffsetY: 16, headRot: -0.06,
    leftHandTarget: { x: -22, y: -12 }, rightHandTarget: { x: 36, y: -8 },
    leftFootTarget: { x: -34, y: 146 }, rightFootTarget: { x: 34, y: 146 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  drink_water: {
    torsoLean: -0.08, hipOffsetY: 2, headOffsetY: -2, headRot: -0.16,
    leftHandTarget: { x: -68, y: 112 }, rightHandTarget: { x: 18, y: -48 },
    leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 30, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  fan_self: {
    torsoLean: -0.06, hipOffsetY: 6, headOffsetY: 0, headRot: -0.12,
    leftHandTarget: { x: -64, y: 110 }, rightHandTarget: { x: 82, y: -46 },
    leftFootTarget: { x: -32, y: 162 }, rightFootTarget: { x: 32, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  clutch_chest: {
    torsoLean: -0.1, hipOffsetY: 6, headOffsetY: 0, headRot: -0.06,
    leftHandTarget: { x: -18, y: 46 }, rightHandTarget: { x: 24, y: 36 },
    leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 30, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  shrug: {
    torsoLean: 0, hipOffsetY: 4, headOffsetY: 4, headRot: 0.14,
    leftHandTarget: { x: -108, y: 32 }, rightHandTarget: { x: 108, y: 32 },
    leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 30, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
  hold_slippers: {
    torsoLean: 0.06, hipOffsetY: 0, headOffsetY: 0, headRot: 0.05,
    leftHandTarget: { x: -78, y: 98 }, rightHandTarget: { x: 106, y: -22 },
    leftFootTarget: { x: -28, y: 162 }, rightFootTarget: { x: 28, y: 162 },
    leftHandStyle: 'open', rightHandStyle: 'grip',
    armBendL: 1, armBendR: -1, legBendL: -1, legBendR: 1,
  },
};

export function interpolatePose(a: CharacterPoseState, b: CharacterPoseState, t: number): CharacterPoseState {
  const x = Math.max(0, Math.min(1, t));
  return {
    torsoLean: lerp(a.torsoLean, b.torsoLean, x),
    hipOffsetY: lerp(a.hipOffsetY, b.hipOffsetY, x),
    headOffsetY: lerp(a.headOffsetY, b.headOffsetY, x),
    headRot: lerp(a.headRot, b.headRot, x),
    leftHandTarget: { x: lerp(a.leftHandTarget.x, b.leftHandTarget.x, x), y: lerp(a.leftHandTarget.y, b.leftHandTarget.y, x) },
    rightHandTarget: { x: lerp(a.rightHandTarget.x, b.rightHandTarget.x, x), y: lerp(a.rightHandTarget.y, b.rightHandTarget.y, x) },
    leftFootTarget: { x: lerp(a.leftFootTarget.x, b.leftFootTarget.x, x), y: lerp(a.leftFootTarget.y, b.leftFootTarget.y, x) },
    rightFootTarget: { x: lerp(a.rightFootTarget.x, b.rightFootTarget.x, x), y: lerp(a.rightFootTarget.y, b.rightFootTarget.y, x) },
    leftHandStyle: x > 0.5 ? b.leftHandStyle : a.leftHandStyle,
    rightHandStyle: x > 0.5 ? b.rightHandStyle : a.rightHandStyle,
    armBendL: x > 0.5 ? b.armBendL : a.armBendL,
    armBendR: x > 0.5 ? b.armBendR : a.armBendR,
    legBendL: x > 0.5 ? b.legBendL : a.legBendL,
    legBendR: x > 0.5 ? b.legBendR : a.legBendR,
  };
}

/**
 * HandAttachment: converts a character-local canvas hand offset (512x768)
 * to world 3D coordinates around the character anchor.
 */
export function handCanvasToWorld(
  charWorldPos: [number, number, number],
  charHeightUnits: number,
  handCanvasPx: Vec2,
  shoulderCanvasY = 398,
  flip: 1 | -1 = 1
): [number, number, number] {
  const scaleY = charHeightUnits / 768;
  const scaleX = scaleY * (512 / 512);
  const cx = 256 + flip * handCanvasPx.x;
  const cy = shoulderCanvasY + handCanvasPx.y;
  const worldX = charWorldPos[0] + (cx - 256) * scaleX;
  const worldY = charWorldPos[1] + (736 - cy) * scaleY; // foot baseline at y=736
  return [worldX, worldY, charWorldPos[2] + 0.08];
}
