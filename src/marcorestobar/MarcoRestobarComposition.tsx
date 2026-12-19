// MarcoRestobarComposition: "Ang Tatay ni Marco" — 145.97s Tagalog restobar comedy.
// One persistent 3D restobar, flat illustrated stickmen, near-constant cinematic camera,
// every action verb animated on its spoken word, freeze-frame reveal, zero watermark.

import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { BEATS, MARCO_RESTOBAR_CAPTIONS } from './marcoRestobarTimeline';
import { BeerBucket, ChairProp, MicProp, RestobarWorld } from './RestobarWorld';
import { StickmanCharacter } from '../engine/StickmanCharacter';
import { CameraShotState, CameraSync, cameraYawFromState } from '../engine/CinematicCamera';
import { AnimatedCaption } from '../engine/AnimatedCaption';
import { ThoughtBubble } from '../engine/ThoughtBubbleSystem';
import { CharacterPoseState, POSE_PRESETS } from '../engine/CharacterPoseController';
import { EXPRESSION_PRESETS, ExpressionName, FaceParams } from '../engine/FacialExpressionController';
import { clamp01, directionalShake, easeOutBack, lerp, lerpVec3, smoothstep } from '../engine/motionMath';

type V3 = [number, number, number];
const seg = (t: number, a: number, b: number) => smoothstep(clamp01((t - a) / (b - a)));
const between = (t: number, a: number, b: number) => t >= a && t < b;

/** Position track: keys [time, x, y, z], smoothstep-interpolated. */
function track(keys: Array<[number, number, number, number]>, t: number): V3 {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2], keys[0][3]];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, x0, y0, z0] = keys[i - 1];
      const [t1, x1, y1, z1] = keys[i];
      const p = smoothstep(clamp01((t - t0) / Math.max(0.001, t1 - t0)));
      return [lerp(x0, x1, p), lerp(y0, y1, p), lerp(z0, z1, p)];
    }
  }
  const last = keys[keys.length - 1];
  return [last[1], last[2], last[3]];
}

const CAM_KEYS: Array<[number, V3, V3, number]> = [
  [0.0, [2.35, 1.88, 6.3], [0.55, 1.5, 0.0], 47],
  [2.6, [1.95, 1.82, 5.6], [0.65, 1.5, 0.0], 47],
  [5.08, [0.4, 2.5, 8.6], [0.2, 1.65, -0.7], 46],
  [7.4, [-0.6, 2.6, 9.4], [-0.6, 1.65, -0.9], 46],
  [8.7, [-1.55, 2.05, 3.7], [-3.3, 1.72, -2.0], 45],
  [11.64, [-0.35, 2.0, 4.7], [-0.35, 1.45, -0.55], 46],
  [14.6, [2.7, 2.45, 7.9], [0.1, 1.6, -0.6], 46],
  [18.36, [-2.9, 2.35, 7.3], [0.1, 1.6, -0.6], 46],
  [21.5, [2.4, 2.05, 6.6], [3.2, 1.5, -1.2], 46],
  [24.62, [2.9, 2.0, 6.3], [1.9, 1.5, 0.1], 46],
  [26.26, [1.55, 1.85, 5.3], [0.85, 1.5, 0.1], 46],
  [33.16, [-0.15, 1.85, 4.25], [-0.62, 1.45, -0.6], 45],
  [37.48, [0.5, 2.15, 6.5], [0.2, 1.55, -0.6], 46],
  [39.94, [-0.7, 2.25, 7.5], [-0.3, 1.5, -0.2], 46],
  [45.0, [-0.85, 1.92, 5.1], [-1.05, 1.45, -0.1], 46],
  [49.6, [-2.3, 2.15, 5.7], [-2.4, 1.8, -0.7], 46],
  [53.12, [-0.1, 1.72, 3.5], [-0.6, 1.35, -0.5], 44],
  [57.92, [0.75, 1.95, 5.3], [0.35, 1.5, -0.5], 46],
  [62.68, [1.55, 1.9, 4.7], [1.0, 1.5, -0.45], 45],
  [68.28, [-0.2, 1.85, 4.4], [-0.62, 1.45, -0.6], 45],
  [71.68, [-0.85, 2.0, 5.7], [-0.9, 1.5, 0.0], 46],
  [74.24, [2.25, 2.0, 6.1], [2.6, 1.4, 0.8], 46],
  [76.9, [0.4, 1.5, 6.9], [0.4, 1.62, 0.9], 50],
  [79.5, [0.4, 1.68, 5.3], [0.4, 1.58, 0.95], 48],
  [85.14, [1.65, 2.0, 6.3], [0.8, 1.55, 0.8], 46],
  [87.52, [0.95, 1.9, 5.4], [0.75, 1.55, 0.95], 46],
  [92.0, [1.35, 1.85, 4.6], [0.95, 1.55, 0.95], 45],
  [95.32, [0.0, 2.65, 9.3], [0.1, 1.6, -0.5], 46],
  [97.44, [2.7, 2.25, 6.5], [4.0, 1.6, -3.0], 46],
  [99.4, [1.65, 2.05, 7.1], [1.65, 1.55, 0.5], 46],
  [101.96, [-0.8, 1.95, 5.9], [-1.4, 1.55, 0.7], 46],
  [104.64, [0.25, 2.0, 6.7], [0.2, 1.55, 0.3], 46],
  [106.34, [0.35, 1.92, 5.8], [0.3, 1.55, 0.55], 46],
  [108.7, [1.2, 1.88, 5.0], [0.95, 1.55, 0.9], 45],
  [113.7, [0.9, 1.95, 6.2], [0.5, 1.55, 0.7], 46],
  [114.15, [0.4, 1.85, 5.05], [0.3, 1.55, 0.75], 50],
  [117.2, [0.65, 2.1, 6.5], [0.5, 1.55, 0.6], 46],
  [119.46, [1.25, 1.9, 5.2], [0.95, 1.5, 0.9], 45],
  [122.06, [1.1, 1.9, 5.4], [0.7, 1.55, 0.6], 46],
  [124.58, [-0.15, 1.85, 4.6], [-0.55, 1.5, -0.2], 45],
  [128.6, [1.3, 1.92, 5.3], [1.0, 1.5, 0.85], 45],
  [130.38, [1.35, 1.9, 5.7], [1.1, 1.25, 0.3], 46],
  [134.3, [0.95, 1.9, 5.4], [0.8, 1.45, 0.7], 46],
  [137.68, [-0.45, 1.88, 5.2], [-0.85, 1.52, 0.45], 45],
  [141.02, [-0.75, 1.82, 4.6], [-0.95, 1.55, 0.65], 44],
  [143.94, [-0.2, 2.3, 7.6], [-0.2, 1.6, 0.0], 46],
  [145.97, [0.0, 2.55, 8.9], [0.0, 1.62, -0.4], 46],
];

function getCamera(t: number, frame: number): CameraShotState {
  let pos: V3 = CAM_KEYS[0][1];
  let lookAt: V3 = CAM_KEYS[0][2];
  let fov = CAM_KEYS[0][3];
  for (let i = 1; i < CAM_KEYS.length; i++) {
    if (t <= CAM_KEYS[i][0]) {
      const [t0, p0, l0, f0] = CAM_KEYS[i - 1];
      const [t1, p1, l1, f1] = CAM_KEYS[i];
      const p = smoothstep(clamp01((t - t0) / Math.max(0.001, t1 - t0)));
      pos = lerpVec3(p0, p1, p);
      lookAt = lerpVec3(l0, l1, p);
      fov = lerp(f0, f1, p);
      break;
    }
    pos = CAM_KEYS[i][1]; lookAt = CAM_KEYS[i][2]; fov = CAM_KEYS[i][3];
  }
  // impact shakes on the big beats
  for (const cue of [BEATS.silence, BEATS.sleepsBeside, BEATS.collar, BEATS.reveal + 0.2]) {
    const [sx, sy] = directionalShake(frame, Math.round(cue * 30), [0.7, 0.8, 0], 0.16, 9);
    pos = [pos[0] + sx, pos[1] + sy, pos[2]];
  }
  return { pos, lookAt, fov };
}

// ---- custom poses built on engine presets ----
const P = POSE_PRESETS;
const pose = (base: CharacterPoseState, over: Partial<CharacterPoseState>): CharacterPoseState => ({ ...base, ...over });

function walkPose(phase: number, drunk = 0): CharacterPoseState {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return pose(P.walk, {
    torsoLean: 0.08 + drunk * Math.sin(phase * 0.5) * 0.16,
    headRot: drunk * Math.sin(phase * 0.5 + 1) * 0.22,
    hipOffsetY: Math.abs(c) * -7,
    leftFootTarget: { x: -30 + s * 34, y: 160 - Math.max(0, c) * 26 },
    rightFootTarget: { x: 30 - s * 34, y: 160 - Math.max(0, -c) * 26 },
    leftHandTarget: { x: -80 - s * 26, y: 104 + drunk * Math.sin(phase * 0.7) * 22 },
    rightHandTarget: { x: 80 + s * 26, y: 98 - drunk * Math.cos(phase * 0.6) * 22 },
  });
}

const POSES = {
  eat: (ph: number) => pose(P.sit, {
    torsoLean: 0.1,
    rightHandTarget: { x: 34 - Math.sin(ph) * 16, y: 6 - Math.max(0, Math.sin(ph)) * 52 },
    rightHandStyle: 'grip',
    leftHandTarget: { x: -52, y: 92 },
  }),
  spoonDown: pose(P.sit, {
    torsoLean: 0.06, headRot: 0.05,
    rightHandTarget: { x: 58, y: 88 }, rightHandStyle: 'grip',
    leftHandTarget: { x: -52, y: 92 },
  }),
  sitCalm: pose(P.sit, { leftHandTarget: { x: -54, y: 94 }, rightHandTarget: { x: 54, y: 94 } }),
  sitTalk: pose(P.sit, {
    torsoLean: 0.08,
    leftHandTarget: { x: -78, y: 58 }, rightHandTarget: { x: 80, y: 66 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  accuse: pose(P.explode_point, { torsoLean: 0.2 }),
  micSing: (sway: number) => pose(P.idle, {
    torsoLean: sway * 0.09, headRot: sway * 0.12,
    rightHandTarget: { x: 30, y: -58 }, rightHandStyle: 'grip',
    leftHandTarget: { x: -96, y: 30 + sway * 18 }, leftHandStyle: 'open',
  }),
  micDown: pose(P.idle, {
    headRot: 0.16, torsoLean: 0.05,
    rightHandTarget: { x: 74, y: 122 }, rightHandStyle: 'grip',
    leftHandTarget: { x: -70, y: 116 },
  }),
  chairDrag: (ph: number) => pose(walkPose(ph, 0.7), {
    rightHandTarget: { x: 96, y: 92 }, rightHandStyle: 'grip',
  }),
  announce: pose(P.idle, {
    torsoLean: -0.06, headRot: -0.08,
    rightHandTarget: { x: 54, y: -112 }, rightHandStyle: 'grip',
    leftHandTarget: { x: -118, y: -38 }, leftHandStyle: 'open',
    leftFootTarget: { x: -40, y: 162 }, rightFootTarget: { x: 40, y: 162 },
  }),
  collarGrab: (shake: number) => pose(P.idle, {
    torsoLean: -0.18, headRot: -0.1,
    leftHandTarget: { x: 138 - shake, y: -52 }, leftHandStyle: 'grip',
    rightHandTarget: { x: -84, y: 62 }, rightHandStyle: 'fist',
    leftFootTarget: { x: -46, y: 162 }, rightFootTarget: { x: 38, y: 162 },
  }),
  choked: (shake: number) => pose(P.dazed_wobble, {
    torsoLean: 0.16, headRot: shake * 0.02, hipOffsetY: -8,
    leftHandTarget: { x: -52, y: -34 }, rightHandTarget: { x: 52, y: -30 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  restrain: pose(P.idle, {
    torsoLean: -0.12,
    leftHandTarget: { x: -118, y: 6 }, leftHandStyle: 'open',
    rightHandTarget: { x: 66, y: 92 },
  }),
  phoneEar: pose(P.idle, {
    rightHandTarget: { x: 52, y: -72 }, rightHandStyle: 'grip',
    leftHandTarget: { x: -84, y: 40 }, leftHandStyle: 'open',
  }),
  phoneLive: pose(P.idle, {
    torsoLean: 0.07,
    leftHandTarget: { x: -26, y: -34 }, rightHandTarget: { x: 30, y: -38 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
  }),
  doorPush: pose(P.idle, {
    torsoLean: 0.2,
    leftHandTarget: { x: -30, y: -6 }, rightHandTarget: { x: 34, y: -10 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  bow: pose(P.idle, {
    torsoLean: 0.34, headRot: 0.24, hipOffsetY: 8,
    leftHandTarget: { x: -16, y: 66 }, rightHandTarget: { x: 18, y: 70 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  present: pose(P.idle, {
    torsoLean: 0.12,
    leftHandTarget: { x: -44, y: 52 }, rightHandTarget: { x: 48, y: 52 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  stopHand: pose(P.idle, {
    torsoLean: 0.05,
    rightHandTarget: { x: 96, y: -34 }, rightHandStyle: 'open',
    leftHandTarget: { x: -72, y: 112 },
  }),
};

const tatayFace = (name: ExpressionName): FaceParams => ({
  ...EXPRESSION_PRESETS[name],
  blush: 1,
  eyeOpenL: EXPRESSION_PRESETS[name].eyeOpenL * 0.82,
  eyeOpenR: EXPRESSION_PRESETS[name].eyeOpenR * 0.82,
});

interface CharState {
  pos: V3;
  pose: CharacterPoseState | keyof typeof P;
  expr: ExpressionName | FaceParams;
  flip?: 1 | -1;
  talk?: number;
  squash?: number;
  vein?: number;
  smoke?: number;
}

const SceneContent: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  const cam = getCamera(t, frame);
  const camYaw = cameraYawFromState(cam);

  const silenceFreeze = between(t, BEATS.silence, 7.45);
  const revealFreeze = between(t, BEATS.reveal + 0.28, BEATS.gripLoose);
  const frozen = silenceFreeze || revealFreeze;
  const charFrame = frozen ? Math.round((silenceFreeze ? BEATS.silence : BEATS.reveal + 0.28) * 30) : frame;
  const dim = silenceFreeze ? 0.42 : revealFreeze ? 0.5 : between(t, BEATS.announce, BEATS.bertSnap) ? 0.22 : 0;
  const karaokeOn = t < BEATS.silence || t >= BEATS.bukas;
  const spotlight = between(t, BEATS.announce - 0.3, BEATS.bertSnap)
    ? seg(t, BEATS.announce - 0.3, BEATS.announce + 0.4) * (1 - seg(t, BEATS.bertSnap - 0.4, BEATS.bertSnap))
    : 0;

  const doorOpen =
    t < BEATS.drunkEnters ? 0
    : t < 24.4 ? seg(t, BEATS.drunkEnters, BEATS.drunkEnters + 0.7) * (1 - seg(t, 23.8, 24.4) * 0.65)
    : t < BEATS.door ? 0.35
    : t < 102.4 ? 0.35 * (1 - seg(t, BEATS.door, BEATS.door + 0.45))
    : seg(t, 102.4, 103.1) * (1 - seg(t, 104.2, 104.9));

  // ---------- TATAY ----------
  const tatayPos = track([
    [0, 1.82, 0, 0.95], [11.6, 1.82, 0, 0.95],
    [11.65, 4.72, 0, -3.55], [21.5, 4.72, 0, -3.55],
    [22.2, 4.4, 0, -2.2], [23.2, 3.1, 0, 1.95], [24.62, 1.85, 0, 0.8], [39.94, 1.85, 0, 0.8],
    [43.6, -1.58, 0, 0.62], [44.4, -1.58, 0.34, 0.45],
    [71.68, -1.58, 0.34, 0.45], [72.6, -1.5, 0, 0.7],
    [74.24, 2.55, 0, 0.95], [76.2, 2.55, 0, 0.95],
    [76.9, 0.4, 0, 1.18], [87.52, 0.4, 0, 1.18],
    [88.2, 0.32, 0, 1.18], [117.2, 0.32, 0, 1.18],
    [119.46, 0.12, 0, 1.0], [137.68, 0.12, 0, 1.0],
    [140.2, -1.38, 0, 0.98], [145.97, -1.38, 0, 0.98],
  ], t);
  const tatayWalking = between(t, BEATS.drunkEnters, BEATS.toTable) || between(t, BEATS.chair, 43.6)
    || between(t, 72.6, BEATS.micGrab) || between(t, 76.2, BEATS.announce) || between(t, BEATS.whisper, 140.2);
  const tataySeated = between(t, 44.4, 71.68);
  const collarShake = between(t, BEATS.collar, BEATS.reveal) ? Math.sin(frame * 0.85) * 7 : 0;
  let tatay: CharState;
  if (t < BEATS.birthday) {
    tatay = { pos: tatayPos, pose: POSES.accuse, expr: tatayFace('mischievous'), flip: -1, talk: between(t, 0.2, 4.0) ? 0.9 : 0, squash: Math.sin(frame * 0.3) * 0.03 };
  } else if (tatayWalking) {
    tatay = {
      pos: [tatayPos[0], tatayPos[1] + Math.abs(Math.sin(frame * 0.32)) * 0.05, tatayPos[2]],
      pose: between(t, BEATS.chair, 43.6) ? POSES.chairDrag(frame * 0.32) : walkPose(frame * 0.32, 1),
      expr: tatayFace('dazed'), flip: between(t, BEATS.chair, 43.6) ? -1 : 1,
    };
  } else if (tataySeated) {
    tatay = {
      pos: tatayPos, pose: POSES.sitTalk, flip: 1,
      expr: tatayFace(between(t, BEATS.window, BEATS.spoonDown) ? 'smug' : 'mischievous'),
      talk: between(t, BEATS.nightly, BEATS.spoonDown) ? 0.85 : 0,
      squash: Math.sin(frame * 0.16) * 0.035,
    };
  } else if (between(t, BEATS.micGrab, BEATS.announce)) {
    tatay = { pos: tatayPos, pose: pose(P.idle, { rightHandTarget: { x: 88, y: 30 }, rightHandStyle: 'grip', torsoLean: 0.14 }), expr: tatayFace('mischievous'), flip: 1 };
  } else if (between(t, BEATS.announce, BEATS.collar)) {
    tatay = {
      pos: tatayPos, pose: POSES.announce, expr: tatayFace('proud'), flip: 1,
      talk: between(t, BEATS.announce, BEATS.bertSnap) ? 0.95 : 0,
      squash: Math.sin(frame * 0.22) * 0.03,
    };
  } else if (between(t, BEATS.collar, BEATS.gripLoose)) {
    tatay = {
      pos: [tatayPos[0] + collarShake * 0.006, tatayPos[1] + Math.abs(Math.sin(frame * 0.85)) * 0.03, tatayPos[2]],
      pose: POSES.choked(collarShake), expr: tatayFace(revealFreeze ? 'smug' : 'dazed'), flip: 1,
    };
  } else if (t >= BEATS.whisper) {
    const wink = t >= BEATS.college;
    tatay = {
      pos: tatayPos, pose: t >= 140.2 ? P.whisper_lean : P.idle, flip: 1,
      expr: wink
        ? { ...tatayFace('mischievous'), eyeOpenR: 0.08, mouthSmile: 0.95, mouthOpen: 0.35 }
        : tatayFace('happy'),
      talk: between(t, BEATS.bukas, 145.6) ? 0.55 : 0,
      squash: t >= BEATS.college ? Math.sin(frame * 0.4) * 0.05 : 0,
    };
  } else {
    tatay = {
      pos: tatayPos, pose: between(t, BEATS.toTable, BEATS.chair) ? POSES.accuse : P.dazed_wobble,
      expr: tatayFace(between(t, BEATS.firstKiss, BEATS.chair) ? 'mischievous' : 'happy'),
      flip: -1, talk: between(t, BEATS.firstKiss, BEATS.marcoCalm) ? 0.9 : 0,
      squash: Math.sin(frame * 0.18) * 0.035,
    };
  }
  const tatayHasMic = between(t, BEATS.micGrab + 0.6, BEATS.collar);
  const draggedChairPos: V3 = t < BEATS.chair
    ? [3.15, 0, 1.05]
    : t < 43.6
      ? [tatayPos[0] + 0.62, 0, tatayPos[2] + 0.18]
      : [-1.58, 0, 0.18];

  // ---------- MARCO ----------
  const marcoPos = track([
    [0, -0.62, 0.34, -0.62], [104.64, -0.62, 0.34, -0.62],
    [105.6, -0.62, 0, -0.3], [137.68, -0.62, 0, -0.3],
    [140.2, -0.58, 0, 0.6], [145.97, -0.58, 0, 0.6],
  ], t);
  const marcoEating = between(t, BEATS.sisig, BEATS.spoonDown) || between(t, BEATS.sigh + 1.2, BEATS.notStop);
  let marco: CharState;
  if (t >= BEATS.college) {
    marco = { pos: marcoPos, pose: P.laugh_full, expr: 'uncontrollable_laughter', squash: Math.sin(frame * 0.45) * 0.06 };
  } else if (t >= BEATS.whisper) {
    marco = { pos: marcoPos, pose: pose(P.idle, { torsoLean: -0.1, headRot: -0.14 }), expr: between(t, BEATS.bukas, BEATS.college) ? 'shocked' : 'curious', flip: -1 };
  } else if (between(t, BEATS.marcoStands, BEATS.whisper)) {
    marco = {
      pos: marcoPos,
      pose: between(t, BEATS.bitawan, BEATS.bertRefuses) || between(t, BEATS.reveal, BEATS.gripLoose) ? POSES.stopHand : P.idle,
      expr: between(t, BEATS.threeTimes, BEATS.hiya) ? 'frustrated' : between(t, BEATS.reveal, BEATS.sorry) ? 'deadpan' : 'resigned',
      talk: between(t, BEATS.bitawan, BEATS.bertRefuses) || between(t, BEATS.reveal, BEATS.gripLoose) || between(t, BEATS.threeTimes, BEATS.hiya) ? 0.85 : 0,
      vein: between(t, BEATS.threeTimes, BEATS.hiya) ? 0.7 : 0,
    };
  } else if (between(t, BEATS.spoonDown, BEATS.bertStops + 1)) {
    marco = { pos: marcoPos, pose: POSES.spoonDown, expr: 'deadpan', talk: between(t, BEATS.pa, BEATS.pa + 0.55) ? 0.7 : 0 };
  } else if (between(t, BEATS.sigh, BEATS.sigh + 1.2)) {
    marco = { pos: marcoPos, pose: pose(POSES.sitCalm, { headRot: 0.18, torsoLean: 0.1 }), expr: 'resigned' };
  } else if (marcoEating) {
    marco = { pos: marcoPos, pose: POSES.eat(frame * 0.14), expr: 'deadpan' };
  } else if (between(t, BEATS.birthday, BEATS.drunkEnters)) {
    marco = {
      pos: marcoPos, pose: between(t, BEATS.invite, BEATS.drunkEnters) ? POSES.sitTalk : 'wave',
      expr: 'happy', talk: between(t, BEATS.invite, 17.4) ? 0.6 : 0,
      squash: Math.sin(frame * 0.25) * 0.04,
    };
  } else {
    marco = {
      pos: marcoPos, pose: POSES.sitCalm,
      expr: silenceFreeze ? 'shocked' : between(t, BEATS.sleepsBeside, BEATS.marcoStands) ? 'embarrassed' : 'neutral',
    };
  }

  // ---------- BERT ----------
  const bertPos = track([
    [0, 1.12, 0.34, -0.62], [57.92, 1.12, 0.34, -0.62],
    [58.8, 0.72, 0.34, -0.62], [62.68, 0.72, 0.34, -0.62],
    [63.6, 1.12, 0.34, -0.62], [85.14, 1.12, 0.34, -0.62],
    [86.4, 1.18, 0, 1.05], [128.6, 1.18, 0, 1.05],
    [130.38, 1.55, 0, 0.95], [145.97, 1.55, 0, 0.95],
  ], t);
  let bert: CharState;
  if (t >= BEATS.college) {
    bert = { pos: bertPos, pose: P.laugh_full, expr: 'uncontrollable_laughter', squash: Math.sin(frame * 0.45 + 2) * 0.06 };
  } else if (between(t, BEATS.collar, BEATS.gripLoose)) {
    bert = {
      pos: bertPos, pose: POSES.collarGrab(collarShake), flip: -1,
      expr: revealFreeze ? 'shocked' : 'angry',
      talk: between(t, BEATS.swear, BEATS.standUp) || between(t, BEATS.bertRefuses, BEATS.reveal) ? 0.95 : 0,
      vein: revealFreeze ? 0 : 1, smoke: revealFreeze ? 0 : 0.75,
      squash: Math.sin(frame * 0.5) * 0.03,
    };
  } else if (between(t, BEATS.bertSnap, BEATS.collar)) {
    bert = { pos: [bertPos[0], bertPos[1] + Math.abs(Math.sin(frame * 0.4)) * 0.06, bertPos[2]], pose: walkPose(frame * 0.4), expr: 'angry', flip: -1, vein: 1, smoke: 0.6 };
  } else if (between(t, BEATS.gripLoose, BEATS.hiya)) {
    bert = {
      pos: bertPos, flip: -1,
      pose: between(t, BEATS.sorry, BEATS.whyNotTell) ? POSES.bow : P.shrug,
      expr: 'embarrassed',
      talk: between(t, BEATS.sorry, BEATS.threeTimes) ? 0.8 : 0,
    };
  } else if (between(t, BEATS.hiya, BEATS.whisper)) {
    bert = {
      pos: bertPos, flip: -1,
      pose: between(t, BEATS.peace, BEATS.whisper) ? POSES.present : POSES.bow,
      expr: between(t, BEATS.peace, BEATS.whisper) ? 'nervous_smile' : 'embarrassed',
      talk: between(t, BEATS.peace, BEATS.whisper) ? 0.75 : 0,
    };
  } else if (between(t, BEATS.bertStops, BEATS.sigh)) {
    bert = {
      pos: bertPos, pose: POSES.restrain, flip: -1, expr: 'nervous_smile',
      talk: between(t, BEATS.kalma, BEATS.sigh) ? 0.85 : 0,
    };
  } else {
    bert = {
      pos: bertPos, pose: between(t, BEATS.birthday, BEATS.drunkEnters) ? POSES.sitTalk : POSES.sitCalm,
      expr: silenceFreeze ? 'shocked' : between(t, BEATS.sleepsBeside, BEATS.bertSnap) ? 'angry' : between(t, BEATS.birthday, BEATS.drunkEnters) ? 'happy' : 'suspicious',
      vein: between(t, BEATS.sleepsBeside, BEATS.bertSnap) ? 0.8 : 0,
      squash: between(t, BEATS.birthday, BEATS.drunkEnters) ? Math.sin(frame * 0.28 + 1) * 0.04 : 0,
    };
  }

  // ---------- COWORKERS ----------
  const cowA = track([
    [0, -2.05, 0.34, -0.35], [95.32, -2.05, 0.34, -0.35],
    [97.44, 4.15, 0, -3.35], [104.64, 4.15, 0, -3.35],
    [108, 3.1, 0, -1.6], [145.97, 3.1, 0, -1.6],
  ], t);
  const cowB = track([
    [0, 2.3, 0.34, -0.35], [95.32, 2.3, 0.34, -0.35],
    [96.6, 2.45, 0, 0.35], [145.97, 2.45, 0, 0.35],
  ], t);
  const cowC = track([
    [0, 0.25, 0.34, -1.35], [95.32, 0.25, 0.34, -1.35],
    [101.96, -1.78, 0, 0.95], [145.97, -1.78, 0, 0.95],
  ], t);
  const groupExpr: ExpressionName = silenceFreeze || revealFreeze ? 'shocked'
    : between(t, BEATS.birthday, BEATS.drunkEnters) ? 'happy'
    : between(t, BEATS.sleepsBeside, BEATS.standUp) ? 'shocked'
    : t >= BEATS.college ? 'uncontrollable_laughter'
    : between(t, BEATS.gripLoose, BEATS.college) ? 'relieved_laughter'
    : 'curious';
  const lookFlip = between(t, BEATS.looks, BEATS.chair) ? (Math.sin(frame * 0.09) > 0 ? 1 : -1) as 1 | -1 : 1;

  // ---------- SINGER + GUARD ----------
  const singerSinging = karaokeOn;
  const guardPos = track([
    [0, 5.4, 0, -4.6], [102.4, 5.4, 0, -4.6],
    [104.6, 3.85, 0, -2.75], [145.97, 3.85, 0, -2.75],
  ], t);
  const bucketPos: V3 = t < BEATS.bucket
    ? [1.72, 1.02, 0.28]
    : [lerp(1.72, 1.08, seg(t, BEATS.bucket, BEATS.bucket + 2.6)), 1.02 + Math.sin(seg(t, BEATS.bucket, BEATS.bucket + 2.6) * Math.PI) * 0.04, 0.28];

  const renderChar = (
    key: string,
    archetype: React.ComponentProps<typeof StickmanCharacter>['archetype'],
    st: CharState,
    extra: Partial<React.ComponentProps<typeof StickmanCharacter>> = {}
  ) => (
    <StickmanCharacter
      key={key}
      frame={charFrame}
      seed={key.length * 7 + key.charCodeAt(0)}
      position={st.pos}
      cameraYaw={camYaw}
      view="three_quarter"
      flip={st.flip ?? 1}
      archetype={archetype}
      pose={st.pose}
      expression={st.expr}
      talkAmount={st.talk ?? 0}
      squash={st.squash ?? 0}
      angerVein={st.vein ?? 0}
      hatSmoke={st.smoke ?? 0}
      hatOn={false}
      height={2.3}
      renderOrder={5}
      {...extra}
    />
  );

  return (
    <>
      <CameraSync cam={cam} />
      <RestobarWorld
        frame={frozen ? charFrame : frame}
        dim={dim}
        doorOpen={doorOpen}
        spotlight={spotlight}
        spotlightTarget={[tatayPos[0], 1.4, tatayPos[2]]}
        confettiBursts={[Math.round(BEATS.birthday * 30), Math.round(BEATS.bukas * 30)]}
        karaokeOn={karaokeOn}
      />

      {/* main-table chairs */}
      <ChairProp pos={[-0.62, 0, -0.98]} />
      <ChairProp pos={[1.12, 0, -0.98]} />
      <ChairProp pos={[-2.05, 0, -0.72]} />
      <ChairProp pos={[2.3, 0, -0.72]} />
      <ChairProp pos={[0.25, 0, -1.72]} />
      <ChairProp pos={draggedChairPos} rotY={t < 43.6 ? -0.5 : 0.12} />

      {/* singer on stage */}
      {renderChar('singer', 'marites', {
        pos: [-3.35, 0.31, -1.95],
        pose: singerSinging ? POSES.micSing(Math.sin(frame * 0.09)) : POSES.micDown,
        expr: singerSinging ? 'happy' : silenceFreeze || revealFreeze || between(t, BEATS.sleepsBeside, BEATS.bertSnap) ? 'shocked' : t >= BEATS.college ? 'uncontrollable_laughter' : 'deadpan',
        talk: singerSinging ? 0.8 : 0,
        squash: singerSinging ? Math.sin(frame * 0.18) * 0.04 : 0,
      }, { height: 2.22 })}
      <MicProp
        pos={singerSinging ? [-3.55, 1.95 + Math.sin(frame * 0.09) * 0.05, -1.78] : [-3.02, 1.22, -1.78]}
        rot={[0.5, 0, singerSinging ? -0.35 : 0.5]}
      />

      {renderChar('cowC', 'coworker_c', {
        pos: cowC,
        pose: between(t, BEATS.fbLive, BEATS.gripLoose) ? POSES.phoneLive : t >= BEATS.college ? P.laugh_full : t >= BEATS.gripLoose ? P.idle : between(t, BEATS.birthday, BEATS.drunkEnters) ? POSES.sitTalk : POSES.sitCalm,
        expr: groupExpr, flip: t >= BEATS.fbLive ? 1 : lookFlip,
        squash: t >= BEATS.college ? Math.sin(frame * 0.45 + 4) * 0.05 : 0,
      }, { height: 2.24 })}
      {between(t, BEATS.fbLive, BEATS.gripLoose) && (
        <group position={[cowC[0] + 0.42, 1.58, cowC[2] + 0.42]} rotation={[-0.12, 0.25, 0]}>
          <mesh>
            <boxGeometry args={[0.24, 0.44, 0.035]} />
            <meshBasicMaterial color="#14141c" />
          </mesh>
          <mesh position={[0, 0, 0.021]}>
            <planeGeometry args={[0.2, 0.39]} />
            <meshBasicMaterial color="#1d2c47" />
          </mesh>
          <mesh position={[0, 0.14, 0.024]}>
            <planeGeometry args={[0.13, 0.055]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </group>
      )}

      {renderChar('cowA', 'coworker_a', {
        pos: cowA,
        pose: between(t, BEATS.standUp, BEATS.door + 1.2) ? walkPose(frame * 0.42)
          : between(t, BEATS.door + 1.2, BEATS.guard + 1.5) ? POSES.doorPush
          : between(t, BEATS.birthday, BEATS.drunkEnters) ? POSES.sitTalk : POSES.sitCalm,
        expr: groupExpr, flip: between(t, BEATS.standUp, BEATS.door + 1.2) ? 1 : lookFlip,
        squash: t >= BEATS.college ? Math.sin(frame * 0.45 + 1) * 0.05 : 0,
      }, { height: 2.32 })}
      {renderChar('cowB', 'coworker_b', {
        pos: cowB,
        pose: between(t, BEATS.guard, BEATS.marcoStands) ? POSES.phoneEar
          : between(t, BEATS.birthday, BEATS.drunkEnters) ? POSES.sitTalk : POSES.sitCalm,
        expr: groupExpr, flip: lookFlip,
        talk: between(t, BEATS.guard, BEATS.guard + 1.6) ? 0.8 : 0,
        squash: t >= BEATS.college ? Math.sin(frame * 0.45 + 3) * 0.05 : 0,
      }, { height: 2.27 })}

      {between(t, BEATS.guard, BEATS.marcoStands) && (
        <group position={[cowB[0] + 0.34, 1.86, cowB[2] + 0.3]} rotation={[0, 0.2, -0.15]}>
          <mesh>
            <boxGeometry args={[0.2, 0.38, 0.035]} />
            <meshBasicMaterial color="#14141c" />
          </mesh>
          <mesh position={[0, 0, 0.021]}>
            <planeGeometry args={[0.16, 0.33]} />
            <meshBasicMaterial color="#7dd3fc" />
          </mesh>
        </group>
      )}
      {t >= 102.4 && renderChar('guard', 'guard', {
        pos: guardPos,
        pose: between(t, 102.4, 104.6) ? walkPose(frame * 0.38) : 'arms_crossed',
        expr: revealFreeze ? 'shocked' : t >= BEATS.college ? 'happy' : 'suspicious',
        flip: -1,
      }, { height: 2.38, headwear: 'cap' })}

      {renderChar('marco', 'marco', marco, { height: 2.3, headwear: 'party' })}
      {renderChar('bert', 'bert', bert, { height: 2.36 })}
      {/* tatay hidden during birthday flashback setup until he enters */}
      {!(between(t, BEATS.birthday, BEATS.drunkEnters)) &&
        renderChar('tatay', 'tatay', tatay, { height: 2.12, mustache: true })}
      {tatayHasMic && (
        <MicProp pos={[tatayPos[0] - 0.42, 1.8, tatayPos[2] + 0.32]} rot={[0.55, 0, 0.42]} scale={1.15} />
      )}
      {/* hiccup bubbles over tatay */}
      {!frozen && (tatayWalking || tataySeated) && [0, 1, 2].map((i) => {
        const p = ((frame * 0.02 + i / 3) % 1);
        return (
          <mesh key={i} position={[tatayPos[0] + 0.3 + Math.sin(frame * 0.1 + i * 2) * 0.08, 2.25 + p * 0.6, tatayPos[2] + 0.25]}>
            <sphereGeometry args={[0.05 + p * 0.05, 10, 8]} />
            <meshBasicMaterial color="#c9f4ff" transparent opacity={0.5 * (1 - p)} depthWrite={false} />
          </mesh>
        );
      })}

      {/* peace-offering bucket sliding across the table */}
      {t >= BEATS.bucket - 0.5 && <BeerBucket pos={bucketPos} scale={0.92} />}
    </>
  );
};


export const MarcoRestobarComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const revealFreeze = between(t, BEATS.reveal + 0.28, BEATS.gripLoose);
  const liveOn = between(t, BEATS.fbLive, BEATS.gripLoose);
  const viewers = liveOn ? Math.min(4821, 37 + Math.floor((t - BEATS.fbLive) * 310)) : 0;
  const bannerPop = revealFreeze ? easeOutBack(clamp01((t - BEATS.reveal - 0.28) / 0.22), 2.0) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#181527', width, height, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/marco_restobar_master.mp3')} />
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        camera={{ fov: 46, near: 0.1, far: 100, position: [3.1, 2.05, 6.6] }}
      >
        <SceneContent frame={frame} t={t} />
      </ThreeCanvas>

      {/* karaoke music notes (stop dead at the silence beat) */}
      {(t < BEATS.silence || t >= BEATS.bukas) && [0, 1, 2].map((i) => {
        const p = ((frame * 0.014 + i / 3) % 1);
        return (
          <div key={i} style={{
            position: 'absolute', left: 120 + i * 90 + Math.sin(frame * 0.08 + i * 2) * 26,
            top: 560 - p * 330, fontSize: 64, color: '#7dd3fc', opacity: 0.9 * (1 - p),
            textShadow: '0 4px 0 #181527', zIndex: 18, pointerEvents: 'none', fontWeight: 900,
          }}>♪</div>
        );
      })}

      {/* window-climb flashback thought bubble */}
      {between(t, BEATS.nightly + 0.4, BEATS.spoonDown) && (
        <ThoughtBubble frame={frame} appearFrame={Math.round((BEATS.nightly + 0.4) * 30)}
          exitFrame={Math.round(BEATS.spoonDown * 30)} right={56} top={196} width={470} height={400} tailSide="left">
          <svg width="430" height="350" viewBox="0 0 430 350">
            <rect x="70" y="90" width="290" height="240" rx="14" fill="#f2d8b8" stroke="#181527" strokeWidth="8" />
            <path d="M45 100 L215 18 L385 100 Z" fill="#a63d3d" stroke="#181527" strokeWidth="8" strokeLinejoin="round" />
            <rect x="165" y="140" width="105" height="125" fill="#16283e" stroke="#181527" strokeWidth="8" />
            <line x1="217" y1="140" x2="217" y2="265" stroke="#181527" strokeWidth="7" />
            <line x1="165" y1="202" x2="270" y2="202" stroke="#181527" strokeWidth="7" />
            <circle cx="330" cy="70" r="30" fill="#f6ead2" stroke="#181527" strokeWidth="6" />
            {/* ladder + climbing tatay silhouette */}
            <g stroke="#7c4f2c" strokeWidth="9" strokeLinecap="round">
              <line x1="120" y1="345" x2="185" y2="180" />
              <line x1="168" y1="345" x2="228" y2="190" />
              {[0, 1, 2, 3].map((i) => (
                <line key={i} x1={132 + i * 15} y1={312 - i * 38} x2={180 + i * 15} y2={318 - i * 38} />
              ))}
            </g>
            <g transform={`translate(${168 + Math.sin(frame * 0.22) * 4} ${232 - Math.abs(Math.sin(frame * 0.22)) * 9})`}>
              <circle cx="0" cy="-52" r="34" fill="#f3d9bd" stroke="#181527" strokeWidth="7" />
              <path d="M-34 -62 A34 34 0 0 1 34 -62 L34 -48 A34 20 0 0 0 -34 -48 Z" fill="#c9ccd1" stroke="#181527" strokeWidth="5" />
              <ellipse cx="0" cy="8" rx="30" ry="42" fill="#f4efe4" stroke="#181527" strokeWidth="7" />
              <g stroke="#181527" strokeWidth="10" strokeLinecap="round">
                <line x1="18" y1="-8" x2="58" y2="-44" />
                <line x1="-18" y1="-4" x2="-48" y2="24" />
                <line x1="-10" y1="46" x2="-30" y2="88" />
                <line x1="12" y1="46" x2="34" y2="78" />
              </g>
              <path d="M-22 -34 Q0 -26 22 -34 Q12 -20 0 -23 Q-12 -20 -22 -34Z" fill="#b9bcc2" stroke="#181527" strokeWidth="4" />
              <circle cx="-11" cy="-54" r="4.5" fill="#181527" />
              <circle cx="12" cy="-54" r="4.5" fill="#181527" />
            </g>
            <text x="215" y="330" textAnchor="middle" fontFamily="Arial" fontWeight="900" fontSize="27" fill="#181527">
              TUWING GABI?!
            </text>
          </svg>
        </ThoughtBubble>
      )}

      {/* Facebook Live UI gag */}
      {liveOn && (
        <div style={{ position: 'absolute', top: 118, left: 44, zIndex: 26, pointerEvents: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              background: '#e41e3f', color: '#fff', fontFamily: 'Arial, sans-serif', fontWeight: 900,
              fontSize: 34, padding: '8px 22px', borderRadius: 12, letterSpacing: '0.08em',
              boxShadow: '0 5px 0 rgba(24,21,39,0.8)',
            }}>● LIVE</div>
            <div style={{
              background: 'rgba(24,21,39,0.82)', color: '#fff', fontFamily: 'Arial, sans-serif', fontWeight: 700,
              fontSize: 30, padding: '8px 20px', borderRadius: 12,
            }}>👁 {viewers.toLocaleString()}</div>
          </div>
          {[0, 1, 2, 3].map((i) => {
            const p = ((frame * 0.016 + i / 4) % 1);
            return (
              <div key={i} style={{
                position: 'absolute', left: 30 + i * 56 + Math.sin(frame * 0.12 + i * 2.4) * 20,
                top: 420 - p * 340, fontSize: 46, opacity: 0.95 * (1 - p),
              }}>{['❤️', '😂', '😮', '👍'][i]}</div>
            );
          })}
        </div>
      )}

      {/* freeze-frame reveal banner */}
      {revealFreeze && (
        <div style={{
          position: 'absolute', top: 228, left: 0, right: 0, display: 'flex', justifyContent: 'center',
          zIndex: 27, pointerEvents: 'none', transform: `scale(${bannerPop.toFixed(3)}) rotate(-2deg)`,
        }}>
          <div style={{
            background: '#7f1d1d', border: '9px solid #ffe135', borderRadius: 26, padding: '16px 64px',
            fontFamily: '"Arial Rounded MT Bold", Arial, sans-serif', fontWeight: 900, fontSize: 84,
            color: '#ffe135', boxShadow: '0 12px 0 #181527', letterSpacing: '0.04em',
          }}>TATAY?!</div>
        </div>
      )}

      <AnimatedCaption chunks={MARCO_RESTOBAR_CAPTIONS} bottomPx={320} />
    </AbsoluteFill>
  );
};
