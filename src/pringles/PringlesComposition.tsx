// PringlesCanBurial: "The Man Buried in a Pringles Can" — 66.91s English RicksClips-style short.
// Quality bar: Otis + heart-forest references (textured sets, 1-2s reframing, mechanism
// close-ups, crowd chorus, comedy payoff, silent grave hold). Character-first acting,
// cinematic motivated camera, verb-by-verb coverage (action-table.md), no watermark.
// Generic snack tube, original label — no Pringles logo/mascot artwork.

import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { BEATS, SHOTS } from './pringlesTimeline';
import timing from './narration-timing.json';
import { ChipBag, PringlesSceneId, PringlesWorld, PringlesWorldState, SaddleChip, SnackTube } from './PringlesWorld';
import { StickmanCharacter } from '../engine/StickmanCharacter';
import { CameraShotState, CameraSync, cameraYawFromState } from '../engine/CinematicCamera';
import { CharacterPoseState, POSE_PRESETS, interpolatePose } from '../engine/CharacterPoseController';
import { EXPRESSION_PRESETS, ExpressionName, FaceParams, interpolateExpression } from '../engine/FacialExpressionController';
import { clamp01, easeOutBack, lerp, smoothstep } from '../engine/motionMath';

type V3 = [number, number, number];
const seg = (t: number, a: number, b: number) => smoothstep(clamp01((t - a) / (b - a)));
const between = (t: number, a: number, b: number) => t >= a && t < b;
const P = POSE_PRESETS;
const pose = (base: CharacterPoseState, over: Partial<CharacterPoseState>): CharacterPoseState => ({ ...base, ...over });
const blend = (a: CharacterPoseState, b: CharacterPoseState, t: number) => interpolatePose(a, b, smoothstep(clamp01(t)));

for (let i = 0; i < SHOTS.length - 1; i++) {
  if (SHOTS[i].endFrame !== SHOTS[i + 1].startFrame) throw new Error(`shot gap at ${SHOTS[i].id}`);
}

/** Continuous life layer on EVERY character, every frame (unsynchronized by seed). */
function alive(base: CharacterPoseState, frame: number, seed: number, amp = 1): CharacterPoseState {
  const b = Math.sin(frame * 0.045 + seed * 1.7);
  const s = Math.sin(frame * 0.021 + seed * 3.1);
  const h = Math.sin(frame * 0.033 + seed * 5.3);
  return {
    ...base,
    torsoLean: base.torsoLean + s * 0.03 * amp,
    hipOffsetY: base.hipOffsetY + b * 3.6 * amp,
    headOffsetY: base.headOffsetY + b * 2.6 * amp,
    headRot: base.headRot + h * 0.05 * amp,
    leftHandTarget: {
      x: base.leftHandTarget.x + Math.sin(frame * 0.05 + seed * 2.2) * 5.5 * amp,
      y: base.leftHandTarget.y + Math.cos(frame * 0.042 + seed) * 6 * amp,
    },
    rightHandTarget: {
      x: base.rightHandTarget.x + Math.cos(frame * 0.047 + seed * 4.1) * 5.5 * amp,
      y: base.rightHandTarget.y + Math.sin(frame * 0.039 + seed * 2.6) * 6 * amp,
    },
    leftFootTarget: { x: base.leftFootTarget.x, y: base.leftFootTarget.y + Math.max(0, Math.sin(frame * 0.06 + seed)) * 2.6 * amp },
    rightFootTarget: { x: base.rightFootTarget.x, y: base.rightFootTarget.y + Math.max(0, Math.cos(frame * 0.055 + seed * 2)) * 2.6 * amp },
  };
}

function exprTrack(keys: Array<[number, ExpressionName]>, t: number): FaceParams {
  let cur = EXPRESSION_PRESETS[keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      cur = interpolateExpression(keys[i - 1][1], keys[i][1], seg(t, keys[i][0] - 0.4, keys[i][0] + 0.18));
      break;
    }
    cur = EXPRESSION_PRESETS[keys[i][1]];
  }
  return cur;
}

// ---------- multi-keyframe action poses ----------
const poses = {
  hugTube: (frame: number) => {
    const squeeze = Math.sin(frame * 0.09) * 0.5 + 0.5;
    return pose(P.idle, {
      torsoLean: 0.16 + squeeze * 0.09, headRot: 0.14 + squeeze * 0.16, hipOffsetY: 6 - squeeze * 9,
      leftHandTarget: { x: 82 + squeeze * 10, y: -10 - squeeze * 12 }, rightHandTarget: { x: 110 + squeeze * 8, y: 38 - squeeze * 16 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -34, y: 162 }, rightFootTarget: { x: 40, y: 162 },
    });
  },
  patTube: (frame: number) => {
    const pat = Math.max(0, Math.sin(frame * 0.34)) ** 2;
    return pose(P.idle, {
      torsoLean: 0.1, headRot: 0.12, hipOffsetY: pat * 3,
      rightHandTarget: { x: 120, y: -34 - pat * 26 }, rightHandStyle: 'open',
      leftHandTarget: { x: -60, y: 96 }, leftHandStyle: 'fist',
    });
  },
  present: (frame: number) => {
    const pump = Math.sin(frame * 0.16);
    return pose(P.idle, {
      torsoLean: -0.07 + pump * 0.04, headRot: -0.1 + pump * 0.05, hipOffsetY: -Math.abs(pump) * 9,
      rightHandTarget: { x: 138 + pump * 8, y: -58 + pump * 26 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -92, y: 58 - Math.abs(pump) * 34 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 42, y: 162 - Math.abs(pump) * 14 },
    });
  },
  pointAt: (frame: number, up = 0) => pose(P.idle, {
    torsoLean: 0.05, headRot: -0.04 - up * 0.15,
    rightHandTarget: { x: 124 + Math.sin(frame * 0.22) * 14, y: -24 - up * 78 + Math.sin(frame * 0.22) * 13 }, rightHandStyle: 'point',
    leftHandTarget: { x: -78, y: 92 + Math.cos(frame * 0.22) * 12 }, leftHandStyle: 'fist',
  }),
  shakeBag: (frame: number, seed: number) => {
    const sh = Math.sin(frame * 0.55 + seed);
    return pose(P.idle, {
      torsoLean: 0.08 + sh * 0.06, headRot: 0.14 + sh * 0.09, hipOffsetY: Math.abs(sh) * 7,
      rightHandTarget: { x: 96 + sh * 24, y: -52 + Math.cos(frame * 0.55 + seed) * 20 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -72, y: 84 + sh * 14 }, leftHandStyle: 'open',
    });
  },
  pourBag: (frame: number) => {
    const shake = Math.sin(frame * 0.5) * seg(frame / 30, 0, 1);
    return pose(P.idle, {
      torsoLean: 0.22, headRot: 0.2, hipOffsetY: 6,
      rightHandTarget: { x: 74 + shake * 8, y: -72 + Math.cos(frame * 0.5) * 7 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -44, y: 58 }, leftHandStyle: 'open',
    });
  },
  biteChip: (frame: number) => {
    const chew = Math.sin(frame * 0.3) * 0.5 + 0.5;
    return pose(P.idle, {
      torsoLean: 0.06, headRot: 0.1 + chew * 0.05, hipOffsetY: chew * 2,
      rightHandTarget: { x: 40, y: -66 + chew * 6 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -62, y: 102 }, leftHandStyle: 'open',
    });
  },
  squeezeBag: (frame: number) => {
    const sq = Math.sin(frame * 0.13) * 0.5 + 0.5;
    return pose(P.idle, {
      torsoLean: 0.14 + sq * 0.08, headRot: 0.12, hipOffsetY: 5 + sq * 5,
      leftHandTarget: { x: -34 + sq * 20, y: 6 }, rightHandTarget: { x: 38 - sq * 20, y: 2 },
      leftHandStyle: 'grip', rightHandStyle: 'grip',
      leftFootTarget: { x: -44, y: 162 }, rightFootTarget: { x: 46, y: 162 },
    });
  },
  sketch: (frame: number) => {
    const stroke = Math.sin(frame * 0.42);
    return pose(P.idle, {
      torsoLean: 0.3, headRot: 0.24, hipOffsetY: 9,
      rightHandTarget: { x: 58 + stroke * 30, y: 44 + Math.cos(frame * 0.42) * 16 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -56, y: 66 }, leftHandStyle: 'open',
    });
  },
  eureka: (frame: number) => {
    const hop = Math.abs(Math.sin(frame * 0.17));
    return pose(P.idle, {
      torsoLean: -0.08, headRot: -0.14, hipOffsetY: -hop * 15,
      rightHandTarget: { x: 70, y: -126 }, rightHandStyle: 'point',
      leftHandTarget: { x: -84, y: -34 - hop * 18 }, leftHandStyle: 'open',
      leftFootTarget: { x: -32, y: 162 - hop * 12 }, rightFootTarget: { x: 36, y: 162 },
    });
  },
  laughPoint: (frame: number, seed: number) => {
    const bob = Math.abs(Math.sin(frame * 0.3 + seed * 2.1));
    const jab = Math.sin(frame * 0.3 + seed);
    return pose(P.idle, {
      torsoLean: -0.12 + bob * 0.16, headRot: -0.26 + bob * 0.2, hipOffsetY: -bob * 17,
      rightHandTarget: { x: 122 + jab * 18, y: -34 + jab * 20 }, rightHandStyle: 'point',
      leftHandTarget: { x: -84, y: 66 - bob * 22 }, leftHandStyle: 'open',
      leftFootTarget: { x: -40, y: 162 - bob * 12 }, rightFootTarget: { x: 44, y: 162 },
    });
  },
  kneeSlap: (frame: number, seed: number) => {
    const slap = Math.max(0, Math.sin(frame * 0.42 + seed * 1.9)) ** 1.5;
    const bob = Math.abs(Math.sin(frame * 0.21 + seed));
    return pose(P.idle, {
      torsoLean: 0.34 + bob * 0.14, headRot: 0.3 - slap * 0.12, hipOffsetY: 12 + bob * 8,
      rightHandTarget: { x: 58, y: 34 + slap * 74 }, rightHandStyle: 'open',
      leftHandTarget: { x: -58, y: 96 - slap * 26 }, leftHandStyle: 'open',
      leftFootTarget: { x: -46, y: 162 }, rightFootTarget: { x: 50, y: 162 - slap * 8 },
    });
  },
  doubleOver: (frame: number, seed: number) => {
    const bob = Math.sin(frame * 0.26 + seed * 1.7) * 0.5 + 0.5;
    return pose(P.idle, {
      torsoLean: 0.44 + bob * 0.22, headRot: 0.32 + bob * 0.12, hipOffsetY: 14 + bob * 11,
      leftHandTarget: { x: -54, y: 104 + bob * 14 }, rightHandTarget: { x: 58, y: 108 + bob * 14 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -40, y: 162 }, rightFootTarget: { x: 44, y: 162 },
    });
  },
  cheer: (frame: number, seed: number) => {
    const bounce = Math.abs(Math.sin(frame * 0.24 + seed * 2.3));
    return pose(P.idle, {
      torsoLean: Math.sin(frame * 0.12 + seed) * 0.1, hipOffsetY: -bounce * 25,
      headRot: Math.sin(frame * 0.15 + seed) * 0.13,
      leftHandTarget: { x: -102, y: -96 - bounce * 30 }, rightHandTarget: { x: 102, y: -100 - bounce * 28 },
      leftHandStyle: 'wave', rightHandStyle: 'wave',
    });
  },
  polish: (frame: number) => pose(P.idle, {
    torsoLean: 0.1, headRot: 0.14,
    rightHandTarget: { x: 134 + Math.cos(frame * 0.3) * 18, y: -28 + Math.sin(frame * 0.3) * 24 },
    rightHandStyle: 'open', leftHandTarget: { x: -58, y: 94 }, leftHandStyle: 'grip',
  }),
  tellGesture: (frame: number) => {
    const g = Math.sin(frame * 0.15);
    return pose(P.idle, {
      torsoLean: 0.12 + g * 0.06, headRot: 0.04 + g * 0.1, hipOffsetY: Math.abs(g) * 5,
      leftHandTarget: { x: -88 + g * 30, y: 6 - Math.abs(g) * 26 }, rightHandTarget: { x: 90 - g * 30, y: 2 - Math.abs(g) * 30 },
      leftHandStyle: 'open', rightHandStyle: 'open',
    });
  },
  gasp: (frame: number, seed: number) => pose(P.idle, {
    torsoLean: -0.12, headRot: Math.sin(frame * 0.09 + seed) * 0.09, hipOffsetY: -4 + Math.sin(frame * 0.18 + seed) * 4,
    leftHandTarget: { x: -58, y: -56 + Math.sin(frame * 0.18 + seed) * 7 }, rightHandTarget: { x: 58, y: -56 + Math.cos(frame * 0.18 + seed) * 7 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  laughWave: (frame: number, seed: number) => {
    const bob = Math.abs(Math.sin(frame * 0.27 + seed * 1.9));
    return pose(P.idle, {
      torsoLean: -0.09 + bob * 0.13, headRot: -0.2 + bob * 0.16, hipOffsetY: -bob * 15,
      rightHandTarget: { x: 100, y: -66 + Math.sin(frame * 0.45 + seed) * 24 }, rightHandStyle: 'wave',
      leftHandTarget: { x: -76, y: 78 - bob * 18 }, leftHandStyle: 'open',
    });
  },
  deadpan: () => pose(P.idle, {
    torsoLean: 0.01, headRot: 0.02,
    leftHandTarget: { x: -64, y: 108 }, rightHandTarget: { x: 64, y: 108 },
    leftHandStyle: 'fist', rightHandStyle: 'fist',
  }),
  walk: (frame: number, seed: number, sad = 0) => {
    const ph = frame * 0.34 + seed * 1.9;
    const sw = Math.sin(ph);
    return pose(P.walk, {
      torsoLean: 0.14 + sad * 0.18, hipOffsetY: -Math.abs(Math.cos(ph)) * 10 + sad * 7,
      headRot: 0.05 + sad * 0.24,
      leftHandTarget: { x: -66 + sw * 42 * (1 - sad * 0.6), y: 74 + sad * 26 },
      rightHandTarget: { x: 66 - sw * 42 * (1 - sad * 0.6), y: 74 + sad * 26 },
      leftHandStyle: 'fist', rightHandStyle: 'fist',
      leftFootTarget: { x: sw * 72, y: 162 - Math.max(0, Math.cos(ph)) * 40 },
      rightFootTarget: { x: -sw * 72, y: 162 - Math.max(0, -Math.cos(ph)) * 40 },
    });
  },
  carryUrn: (frame: number, seed: number) => {
    const ph = frame * 0.3 + seed;
    const sw = Math.sin(ph);
    return pose(P.walk, {
      torsoLean: 0.2, hipOffsetY: -Math.abs(Math.cos(ph)) * 8 + 5, headRot: 0.26,
      leftHandTarget: { x: -26, y: 44 }, rightHandTarget: { x: 28, y: 44 },
      leftHandStyle: 'grip', rightHandStyle: 'grip',
      leftFootTarget: { x: sw * 62, y: 162 - Math.max(0, Math.cos(ph)) * 34 },
      rightFootTarget: { x: -sw * 62, y: 162 - Math.max(0, -Math.cos(ph)) * 34 },
    });
  },
  debate: (frame: number, seed: number, holdUp = 0) => {
    // Tube hand jabs toward the opponent on a ~22f cycle; head snaps between
    // own tube and opponent; free fist pumps. Reads in 15f-apart strips.
    const jab = Math.sin(frame * 0.285 + seed * 2.4);
    const look = Math.sin(frame * 0.14 + seed * 1.3);
    return pose(P.idle, {
      torsoLean: 0.13 + jab * 0.1, headRot: look * 0.17 - holdUp * 0.05,
      hipOffsetY: -Math.abs(jab) * 8 + holdUp * 2,
      // Tube in the OUTER hand, thrust up beside the face (never over it);
      // inner hand jabs a point at the opponent.
      leftHandTarget: { x: -128 - jab * 11, y: -60 - holdUp * 32 + Math.cos(frame * 0.285 + seed * 2.4) * 15 },
      leftHandStyle: 'grip',
      rightHandTarget: { x: 112 + jab * 24, y: -16 - holdUp * 22 + Math.sin(frame * 0.285 + seed * 2.4) * 13 },
      rightHandStyle: 'point',
      leftFootTarget: { x: -46, y: 162 - Math.max(0, jab) * 16 }, rightFootTarget: { x: 50, y: 162 - Math.max(0, -jab) * 16 },
    });
  },
  // Trophy lift: overshoot raise, then pump-bob with free-fist celebration.
  trophyLift: (frame: number) => {
    const lift = easeOutBack(clamp01(frame / 17), 1.9);
    const pump = frame > 17 ? Math.sin((frame - 17) * 0.3) : 0;
    const hop = frame > 17 ? Math.abs(Math.sin((frame - 17) * 0.3)) : 0;
    return pose(P.idle, {
      torsoLean: 0.1 - lift * 0.2, headRot: 0.08 - lift * 0.24 + pump * 0.04,
      hipOffsetY: 4 - lift * 8 - hop * 15,
      leftHandTarget: { x: -132 - pump * 6, y: -56 - lift * 76 + pump * 13 }, leftHandStyle: 'grip',
      rightHandTarget: { x: 96, y: 62 - lift * 92 - hop * 28 }, rightHandStyle: 'fist',
      leftFootTarget: { x: -42, y: 162 - hop * 18 }, rightFootTarget: { x: 48, y: 162 - (1 - hop) * 10 * lift },
    });
  },
  // Daughter in chose: vigorous nod, then inner hand rises to tap the tube.
  nodTap: (frame: number) => {
    const nod = Math.sin(frame * 0.42) * seg(frame, 0, 10) * (1 - seg(frame, 26, 38));
    const tap = seg(frame, 24, 36) * (1 - seg(frame, 44, 54) * 0.55);
    const hop = Math.abs(Math.sin(frame * 0.3)) * seg(frame, 36, 48);
    return pose(P.idle, {
      torsoLean: 0.06 + nod * 0.07 + tap * 0.08, headRot: nod * 0.24 - tap * 0.1,
      hipOffsetY: Math.abs(nod) * 6 - hop * 13,
      rightHandTarget: { x: 96 + tap * 52, y: 44 - tap * 118 + nod * 8 }, rightHandStyle: 'open',
      leftHandTarget: { x: -126, y: 30 - hop * 16 }, leftHandStyle: 'grip',
      leftFootTarget: { x: -42, y: 162 - hop * 14 }, rightFootTarget: { x: 46, y: 162 },
    });
  },
  // Held tube lowered at the hip (daughter keeps her flavour tube in chose).
  holdLow: (frame: number, seed: number) => {
    const sway = Math.sin(frame * 0.17 + seed);
    return pose(P.idle, {
      torsoLean: 0.05 + sway * 0.03, headRot: sway * 0.08, hipOffsetY: Math.abs(sway) * 4,
      leftHandTarget: { x: -126 - sway * 8, y: 28 + Math.cos(frame * 0.17 + seed) * 10 }, leftHandStyle: 'grip',
      rightHandTarget: { x: 88, y: 62 - Math.abs(sway) * 36 }, rightHandStyle: 'fist',
    });
  },
  solemnLift: (frame: number) => {
    const lift = Math.sin(Math.min(1, frame / 26) * Math.PI * 0.5);
    return pose(P.idle, {
      torsoLean: -0.04 - lift * 0.04, headRot: -0.1 - lift * 0.08, hipOffsetY: -lift * 5,
      rightHandTarget: { x: 128, y: 30 - lift * 104 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -66, y: 96 }, leftHandStyle: 'fist',
    });
  },
  lowerTube: (frame: number) => {
    const bend = Math.sin(Math.min(1, frame / 52) * Math.PI * 0.5);
    const tremble = Math.sin(frame * 0.5) * bend * 2.5;
    return pose(P.idle, {
      torsoLean: 0.08 + bend * 0.3, headRot: 0.12 + bend * 0.2, hipOffsetY: 4 + bend * 16,
      // Hands flank the can wide (+-98px) so both arms run visibly from
      // shoulder to wrist outside the tube silhouette, never hidden behind it.
      leftHandTarget: { x: -108, y: 26 + bend * 72 + tremble }, rightHandTarget: { x: 112, y: 26 + bend * 72 - tremble },
      leftHandStyle: 'grip', rightHandStyle: 'grip',
      leftFootTarget: { x: -46, y: 162 }, rightFootTarget: { x: 48, y: 162 },
    });
  },
  shovel: (frame: number, seed: number) => {
    const cyc = ((frame + seed * 9) % 36) / 36;
    const swing = cyc < 0.45 ? -Math.sin((cyc / 0.45) * Math.PI * 0.5) : Math.cos(((cyc - 0.45) / 0.55) * Math.PI * 0.5);
    return pose(P.idle, {
      torsoLean: 0.32 + swing * 0.24, headRot: 0.2 + swing * 0.08, hipOffsetY: 12 - swing * 9,
      leftHandTarget: { x: -42 + swing * 42, y: 70 - swing * 42 }, rightHandTarget: { x: 50 + swing * 46, y: 34 - swing * 58 },
      leftHandStyle: 'grip', rightHandStyle: 'grip',
      leftFootTarget: { x: -48, y: 162 }, rightFootTarget: { x: 52, y: 162 },
    });
  },
  bowHead: (frame: number, seed: number) => {
    const sway = Math.sin(frame * 0.07 + seed * 2.2);
    const nod = Math.sin(frame * 0.16 + seed) * 0.5 + 0.5;
    return pose(P.idle, {
      torsoLean: 0.18 + nod * 0.07, headRot: 0.3 + nod * 0.1, hipOffsetY: 7 + nod * 5,
      leftHandTarget: { x: -70 + sway * 7, y: 112 }, rightHandTarget: { x: 72 - sway * 7, y: 112 },
      leftHandStyle: 'fist', rightHandStyle: 'fist',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 42, y: 162 },
    });
  },
  // Stack/protected ECU acting: point-track the falling chips -> duck/flinch
  // as one lands -> proud chest, hands on hips. 72f cycle, never held static.
  stackReact: (frame: number) => {
    const cyc = ((frame % 72) + 72) % 72;
    const track = pose(P.idle, {
      torsoLean: -0.04, headRot: -0.3 + Math.sin(cyc * 0.3) * 0.1, hipOffsetY: -3,
      rightHandTarget: { x: 118, y: -104 + (cyc / 30) * 62 }, rightHandStyle: 'point',
      leftHandTarget: { x: -80, y: 84 }, leftHandStyle: 'open',
    });
    const flinch = pose(P.idle, {
      torsoLean: -0.2, headRot: 0.24, hipOffsetY: 17,
      rightHandTarget: { x: 66, y: -88 }, rightHandStyle: 'open',
      leftHandTarget: { x: -62, y: -80 }, leftHandStyle: 'open',
      leftFootTarget: { x: -50, y: 162 }, rightFootTarget: { x: 54, y: 162 },
    });
    const proud = pose(P.idle, {
      torsoLean: -0.14, headRot: -0.2, hipOffsetY: -6 + Math.sin(frame * 0.2) * 3,
      rightHandTarget: { x: 84, y: 74 }, rightHandStyle: 'fist',
      leftHandTarget: { x: -84, y: 74 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -44, y: 162 }, rightFootTarget: { x: 48, y: 162 },
    });
    if (cyc < 30) return track;
    if (cyc < 40) return blend(track, flinch, (cyc - 30) / 7);
    if (cyc < 50) return blend(flinch, proud, (cyc - 40) / 8);
    return blend(proud, track, seg(cyc, 64, 72));
  },
  shrug: (frame: number, seed: number) => {
    const s = Math.sin(frame * 0.14 + seed) * 0.5 + 0.5;
    return pose(P.shrug, {
      torsoLean: 0.03, headRot: 0.14 - s * 0.1, hipOffsetY: -s * 5,
      leftHandTarget: { x: -98, y: -6 - s * 22 }, rightHandTarget: { x: 98, y: -6 - s * 22 },
      leftHandStyle: 'open', rightHandStyle: 'open',
    });
  },
};


// ---------- supermarket debate choreography ----------
// 72f cycle, four 18f beats so any 15f strip catches a change:
// son argues -> daughter argues -> son pleads (daughter inspects her tube)
// -> daughter pleads (son inspects his). Anticipation dip, overshoot thrust,
// weight-shift step toward/away, expression swap per beat. Pose space is
// local (+x = toward opponent; daughter's flip mirrors it).
type DebateAct = { pose: CharacterPoseState; expr: FaceParams; xOff: number };
function debateBeat(beat: number, lf: number, frame: number, isSon: boolean, holdUp: number): DebateAct {
  const speaker = beat === 0 ? isSon : beat === 1 ? !isSon : beat === 2 ? isSon : !isSon;
  const pleading = beat >= 2;
  const inspecting = !speaker && pleading;
  // anticipation (0-4f dip) -> overshoot thrust (4-11f) -> jab settle
  const thrust = lf < 4 ? -0.35 * (lf / 4) : easeOutBack(clamp01((lf - 4) / 7), 2.2);
  const jab = Math.sin(frame * 0.42) * seg(lf, 9, 14);
  const bounce = Math.abs(Math.sin(frame * 0.3));
  if (speaker && !pleading) {
    // ARGUE: tube thrust up beside face, free hand jabs point at opponent,
    // lean + step in, head snaps opponent -> own tube -> opponent.
    const lookTube = Math.sin((lf / 18) * Math.PI * 2);
    return {
      xOff: 0.055 * clamp01(thrust),
      expr: EXPRESSION_PRESETS[holdUp > 0.8 ? 'angry' : 'frustrated'],
      pose: pose(P.idle, {
        torsoLean: 0.1 + thrust * 0.16, headRot: -0.16 * lookTube - holdUp * 0.04,
        hipOffsetY: 5 - thrust * 11 - bounce * 4,
        leftHandTarget: { x: -124 - thrust * 16, y: -34 - thrust * 52 - holdUp * 26 + jab * 9 },
        leftHandStyle: 'grip',
        rightHandTarget: { x: 96 + thrust * 38 + jab * 16, y: -8 - thrust * 26 + jab * 12 },
        rightHandStyle: 'point',
        leftFootTarget: { x: -48, y: 162 }, rightFootTarget: { x: 58, y: 162 - Math.max(0, thrust) * 14 },
      }),
    };
  }
  if (speaker && pleading) {
    // PLEAD: tube offered up, free palm open toward opponent, head tilt,
    // small begging bounce, step in then rock back.
    return {
      xOff: 0.04 * Math.sin((lf / 18) * Math.PI),
      expr: EXPRESSION_PRESETS[holdUp > 0.8 ? 'panicked_realization' : 'nervous_smile'],
      pose: pose(P.idle, {
        torsoLean: 0.14 + bounce * 0.05, headRot: 0.22 - bounce * 0.1,
        hipOffsetY: 4 - bounce * 9,
        leftHandTarget: { x: -118, y: -58 - thrust * 30 - holdUp * 22 }, leftHandStyle: 'grip',
        rightHandTarget: { x: 104 + jab * 10, y: 6 - bounce * 30 }, rightHandStyle: 'open',
        leftFootTarget: { x: -44, y: 162 - bounce * 10 }, rightFootTarget: { x: 52, y: 162 },
      }),
    };
  }
  if (inspecting) {
    // DECIDE: raise own tube to face height, head down at the label, free
    // hand taps chin then the tube; weight settles back, considering.
    const tap = seg(lf, 8, 13);
    return {
      xOff: -0.03,
      expr: EXPRESSION_PRESETS[lf < 9 ? 'curious' : 'suspicious'],
      pose: pose(P.idle, {
        torsoLean: -0.05 + tap * 0.06, headRot: 0.3 - tap * 0.08,
        hipOffsetY: 3 - tap * 3,
        leftHandTarget: { x: -104, y: -66 - holdUp * 18 }, leftHandStyle: 'grip',
        rightHandTarget: { x: 30 - tap * 96, y: -52 - tap * 16 }, rightHandStyle: 'point',
        leftFootTarget: { x: -46, y: 162 }, rightFootTarget: { x: 44, y: 162 },
      }),
    };
  }
  // LISTEN/WORRY: tube dropped to hip, free hand clutching chest, head
  // turned away, step back, worried sway. (Early-debate worried read.)
  const sway = Math.sin(frame * 0.18);
  return {
    xOff: -0.05 * clamp01(thrust + 0.35),
    expr: EXPRESSION_PRESETS[holdUp > 0.8 ? 'shocked' : 'wary'],
    pose: pose(P.idle, {
      torsoLean: -0.13 + sway * 0.04, headRot: -0.24 + sway * 0.07,
      hipOffsetY: 8 + bounce * 3,
      leftHandTarget: { x: -122, y: 34 - holdUp * 20 }, leftHandStyle: 'grip',
      rightHandTarget: { x: 34, y: -30 + sway * 8 }, rightHandStyle: 'open',
      leftFootTarget: { x: -52, y: 162 }, rightFootTarget: { x: 40, y: 162 - Math.max(0, -sway) * 12 },
    }),
  };
}
function debateAct(frame: number, isSon: boolean, holdUp: number): DebateAct {
  const cyc = ((frame % 72) + 72) % 72;
  const beat = Math.floor(cyc / 18);
  const lf = cyc % 18;
  const cur = debateBeat(beat, lf, frame, isSon, holdUp);
  if (lf >= 6) return cur;
  const prev = debateBeat((beat + 3) % 4, 17, frame - lf - 1, isSon, holdUp);
  const k = seg(lf, 0, 6);
  return {
    pose: blend(prev.pose, cur.pose, k),
    expr: interpolateExpression(prev.expr, cur.expr, k),
    xOff: lerp(prev.xOff, cur.xOff, k),
  };
}

// ---------- camera: motivated reframing every shot, impact shake on contacts ----------
const CAM: Record<string, { from: [V3, V3, number]; to: [V3, V3, number]; minDist: number }> = {
  // Fix round 2 framing: characters were 25-35% of frame height with dead
  // headroom/floor and one repeated medium-wide. Now varied shot sizes —
  // close mediums for debate/chose/family, ECU for stack/protected, wides
  // only for journey/final — lookY lowered so heads sit ~18-24% from top and
  // feet ~66-72% (above the caption band). Faces keep >=~10% side margin:
  // half-width at the character plane is ~0.245*dist, checked per shot.
  hook: { from: [[-0.3, 1.02, 4.45], [0.02, 0.86, 0.3], 47], to: [[-0.02, 0.98, 4.22], [0.02, 0.86, 0.3], 47], minDist: 3.8 },
  buriedName: { from: [[-0.18, 1.0, 4.35], [-0.02, 0.85, 0.3], 47], to: [[0.08, 0.97, 4.15], [-0.02, 0.85, 0.3], 47], minDist: 3.72 },
  sixties: { from: [[-0.26, 1.02, 4.6], [0.02, 0.86, 0.3], 47], to: [[0.14, 0.99, 4.4], [0.02, 0.86, 0.3], 47], minDist: 3.95 },
  brokeStale: { from: [[-0.2, 0.98, 4.05], [-0.04, 0.84, 0.3], 46], to: [[0.04, 0.95, 3.88], [-0.04, 0.84, 0.3], 46], minDist: 3.45 },
  halfAir: { from: [[-0.08, 1.28, 4.05], [-0.1, 0.95, 0.3], 46], to: [[0.14, 1.32, 4.3], [-0.1, 0.97, 0.3], 47], minDist: 3.6 },
  tube: { from: [[-0.24, 1.03, 4.4], [-0.04, 0.9, 0.3], 47], to: [[0.05, 1.0, 4.22], [-0.04, 0.9, 0.3], 47], minDist: 3.76 },
  // ECU on the cutaway tube (world tube top ~2.05); Frederick reacts at left edge.
  stack: { from: [[0.24, 1.38, 4.42], [0.05, 1.24, 0.3], 46], to: [[-0.04, 1.32, 4.24], [0.03, 1.2, 0.3], 46], minDist: 3.7 },
  // ECU while protected, motivated pull-back to the laughing crowd.
  protectedLaughed: { from: [[0.22, 1.36, 4.14], [0.06, 1.22, 0.3], 46], to: [[-0.08, 1.02, 4.96], [0, 0.87, 0.3], 47], minDist: 3.6 },
  worked: { from: [[-0.24, 1.04, 5.0], [0, 0.9, 0.3], 47], to: [[0.18, 1.0, 4.82], [0, 0.9, 0.3], 47], minDist: 4.35 },
  worldwide: { from: [[0.05, 1.18, 5.95], [0.05, 0.97, 0.3], 47], to: [[0.13, 1.22, 5.75], [0.05, 0.97, 0.3], 47], minDist: 5.25 },
  proudOld: { from: [[0.2, 0.99, 4.25], [0, 0.86, 0.3], 47], to: [[-0.02, 0.96, 4.05], [0, 0.86, 0.3], 47], minDist: 3.62 },
  toldFamily: { from: [[-0.2, 1.0, 4.62], [0.02, 0.87, 0.3], 47], to: [[0.12, 0.97, 4.42], [0.02, 0.87, 0.3], 47], minDist: 3.98 },
  ashes: { from: [[0.14, 0.99, 4.5], [0.02, 0.87, 0.3], 47], to: [[-0.06, 0.96, 4.32], [0.02, 0.87, 0.3], 47], minDist: 3.88 },
  joking: { from: [[-0.12, 0.99, 4.52], [0.02, 0.87, 0.3], 47], to: [[0.04, 0.96, 4.34], [0.02, 0.87, 0.3], 47], minDist: 3.9 },
  died: { from: [[-0.24, 1.06, 4.72], [-0.04, 0.88, 0.3], 47], to: [[0.12, 1.02, 4.52], [-0.02, 0.88, 0.3], 47], minDist: 4.08 },
  // Journey wide -> arrival medium as they enter the aisle.
  walgreens: { from: [[-0.3, 1.08, 5.05], [-0.04, 0.9, 0.3], 47], to: [[0.14, 1.0, 4.5], [0.04, 0.88, 0.3], 47], minDist: 4.05 },
  debate: { from: [[-0.22, 1.0, 4.66], [0.03, 0.88, 0.3], 47], to: [[0.16, 0.97, 4.48], [0.03, 0.88, 0.3], 47], minDist: 4.02 },
  whichFlavor: { from: [[0.15, 0.98, 4.52], [0.03, 0.9, 0.3], 46], to: [[-0.13, 0.96, 4.34], [0.03, 0.9, 0.3], 46], minDist: 3.9 },
  chose: { from: [[-0.06, 0.99, 4.48], [0.02, 0.9, 0.3], 47], to: [[0.08, 0.97, 4.3], [0.02, 0.9, 0.3], 47], minDist: 3.86 },
  placed: { from: [[0.18, 1.3, 5.0], [-0.02, 0.86, 0.3], 47], to: [[0.02, 1.16, 4.82], [-0.02, 0.86, 0.3], 47], minDist: 4.35 },
  youSee: { from: [[-0.12, 1.06, 4.95], [0, 0.9, 0.3], 47], to: [[0.1, 1.14, 5.35], [0, 0.9, 0.3], 47], minDist: 4.5 },
  final: { from: [[0.06, 1.08, 5.2], [0, 0.92, 0.3], 47], to: [[0, 1.24, 5.7], [0, 0.92, 0.3], 47], minDist: 4.75 },
}

function shotAt(frame: number): { id: string; local: number; p: number } {
  for (const s of SHOTS) {
    if (frame >= s.startFrame && frame < s.endFrame) {
      return { id: s.id, local: frame - s.startFrame, p: (frame - s.startFrame) / (s.endFrame - s.startFrame) };
    }
  }
  const last = SHOTS[SHOTS.length - 1];
  return { id: last.id, local: frame - last.startFrame, p: 1 };
}

function cameraAt(frame: number, t: number): CameraShotState {
  const { id, p } = shotAt(frame);
  const c = CAM[id];
  const e = smoothstep(clamp01(p));
  const lookAt: V3 = [
    Math.max(-0.18, Math.min(0.18, lerp(c.from[1][0], c.to[1][0], e))),
    Math.max(0.78, Math.min(1.46, lerp(c.from[1][1], c.to[1][1], e))),
    lerp(c.from[1][2], c.to[1][2], e),
  ];
  const pos: V3 = [
    Math.max(-0.55, Math.min(0.55, lerp(c.from[0][0], c.to[0][0], e))),
    lerp(c.from[0][1], c.to[0][1], e),
    Math.max(lookAt[2] + c.minDist, lerp(c.from[0][2], c.to[0][2], e)),
  ];
  const shakes: Array<[number, number]> = [
    [BEATS.broke, 0.02], [BEATS.tallTube + 0.35, 0.03], [BEATS.protected + 0.5, 0.035],
    [BEATS.choseOriginal, 0.02], [BEATS.buriedWith, 0.025],
  ];
  for (const [at, amp] of shakes) {
    const dt = t - at;
    if (dt >= 0 && dt < 0.45) {
      const decay = Math.exp(-dt * 9) * amp;
      pos[0] += Math.sin(frame * 2.4) * decay;
      pos[1] += Math.cos(frame * 2.9) * decay;
    }
  }
  return { pos, lookAt, fov: c.from[2] };
}

type Arch = React.ComponentProps<typeof StickmanCharacter>['archetype'];

const SceneContent: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  const B = BEATS;
  const cam = cameraAt(frame, t);
  const camYaw = cameraYawFromState(cam);
  const { id: shot, local, p } = shotAt(frame);

  const chr = (
    key: string, archetype: Arch, pos: V3, pPose: CharacterPoseState,
    expr: ExpressionName | FaceParams, height = 1.42, flip: 1 | -1 = 1,
    opts: { hairGrey?: number; mustache?: boolean; amp?: number; seedOff?: number;
      heldProp?: React.ReactNode; gripHand?: 'left' | 'right' | 'both';
      gripRadius?: number; gripOffset?: [number, number, number]; gripRotation?: [number, number, number] } = {},
  ) => {
    // Per-character phase seed: full-string hash. (key.length gave every crowd
    // member the same seed -> identical blink/breath/idle = synchronized crowd.)
    let hash = 7;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) % 997;
    const seed = hash + (opts.seedOff ?? 0);
    return (
    <>
    <mesh position={[pos[0], 0.012, pos[2] + 0.25]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <circleGeometry args={[0.3, 24]} />
      <meshBasicMaterial color="#1a2418" transparent opacity={0.38} depthWrite={false} />
    </mesh>
    <StickmanCharacter
      key={key} frame={frame} seed={seed} position={[pos[0], pos[1], pos[2] + 0.25]} cameraYaw={camYaw}
      view="three_quarter" flip={flip} archetype={archetype}
      pose={alive(pPose, frame + seed * 3, seed, opts.amp ?? (0.85 + (hash % 5) * 0.12))}
      expression={expr} hatOn={false} height={height * 1.12} renderOrder={6} shadow={true}
      hairGrey={opts.hairGrey} mustache={opts.mustache} phase={hash % 11}
      heldProp={opts.heldProp} gripHand={opts.gripHand} gripRadius={opts.gripRadius}
      gripOffset={opts.gripOffset} gripRotation={opts.gripRotation}
    />
    </>
    );
  };

  const fredExpr = exprTrack([
    [0, 'proud'], [B.sixties, 'curious'], [B.broke, 'disappointed'], [B.stale, 'disgusted'],
    [B.halfAir, 'confused'], [B.designed, 'curious'], [B.tallTube, 'proud'], [B.laughed, 'embarrassed'],
    [B.chipsInCan, 'frustrated'], [B.worked, 'proud'], [B.neverStopped, 'proud'],
    [B.toldFamily, 'neutral'], [B.joking, 'deadpan'], [B.wasNot, 'deadpan'],
  ], t);
  const old = { hairGrey: 1, mustache: true };

  // scene + world state per shot
  let scene: PringlesSceneId = 'cemetery';
  const state: PringlesWorldState = {};
  if (shot === 'hook' || shot === 'buriedName') { scene = 'cemetery'; state.dusk = 0.35; state.epitaph = ['FREDERICK', 'BAUER']; }
  else if (shot === 'sixties' || shot === 'brokeStale' || shot === 'halfAir') {
    scene = 'kitchen';
    state.bagCrush = shot === 'brokeStale' ? seg(t, B.broke, B.stale) * 0.7 : shot === 'halfAir' ? 0.4 + Math.sin(frame * 0.13) * 0.25 : 0;
  } else if (shot === 'tube') { scene = 'desk'; state.drawProgress = seg(t, 15.37, B.tallTube); state.lidOpen = seg(t, B.tallTube + 0.2, B.tallTube + 0.8); }
  else if (shot === 'stack') { scene = 'cutaway'; state.lidOpen = 1; state.tubeWobble = 0.3; state.stackBuild = seg(t, B.stacked - 0.18, B.stacked + 1.05); }
  else if (shot === 'protectedLaughed') {
    if (t < B.laughed) { scene = 'cutaway'; state.lidOpen = 1; state.stackBuild = 1; state.tubeWobble = seg(t, B.protected + 0.4, B.protected + 0.9) * 0.8; }
    else scene = 'factory';
  } else if (shot === 'worked') scene = 'factory';
  else if (shot === 'worldwide') { scene = 'globe'; state.pop = seg(t, B.became, B.recognizable + 0.8); }
  else if (shot === 'proudOld') { scene = 'desk'; state.drawProgress = 1; }
  else if (shot === 'toldFamily' || shot === 'ashes' || shot === 'joking') scene = 'kitchen';
  else if (shot === 'died') { scene = 'cemetery'; state.graveOpen = 1; state.dusk = 0.15; state.epitaph = ['FREDERICK', 'BAUER']; }
  else if (shot === 'walgreens') {
    // Journey -> arrival: ~1.1s hurrying past the graves/funeral home, then
    // cut to the aisle as they arrive (well before the shot midpoint, so the
    // mid-shot reads arrival/storefront, not a cemetery duplicate).
    if (t < B.funeralHome + 0.28) { scene = 'cemetery'; state.dusk = 0.2; state.epitaph = ['FREDERICK', 'BAUER']; }
    else { scene = 'aisle'; state.highlight = 0.35; }
  }
  else if (shot === 'debate' || shot === 'whichFlavor' || shot === 'chose') {
    scene = 'aisle'; state.highlight = shot === 'chose' ? seg(t, B.choseOriginal, B.choseOriginal + 0.7) : 0.35;
  } else if (shot === 'placed' || shot === 'youSee' || shot === 'final') {
    scene = 'cemetery'; state.graveOpen = shot === 'placed' ? 1 - seg(t, B.buriedWith, B.youSee) * 0.85 : 0.12;
    state.dusk = shot === 'final' ? 0.55 : 0.3; state.epitaph = ['FREDERICK', 'BAUER'];
  }

  // Crowd restaged in two depth rows, shrunk, faces clear of the
  // protagonist and both frame edges (head half-width ~0.19 at h1.2;
  // |x| + head <= ~0.92 at the back plane, front row flanks Fred).
  const crowdLaugh = () => {
    const slots: Array<[number, number, number, number]> = [
      // [x, y, z, height] back row of four raised so every face clears the
      // front row and Fred; front row of two flanking him
      [-0.84, 0.32, -0.1, 0.98], [-0.44, 0.32, -0.1, 1.02], [0.44, 0.32, -0.1, 1.02], [0.84, 0.32, -0.1, 0.98],
      [-0.68, 0, 0.72, 1.04], [0.68, 0, 0.72, 1.04],
    ];
    return slots.map(([x, y, z, h], i) => {
      const arch = (['townsfolk', 'coworker_a', 'marites', 'coworker_c', 'bert', 'nestor'] as Arch[])[i % 6];
      const f = frame + i * 17;
      const cyc = [poses.laughPoint, poses.doubleOver, poses.kneeSlap, poses.laughWave];
      const slot = Math.floor(f / 30);
      const cur = cyc[(i + slot) % 4](f, i * 1.7 + 1);
      const nxt = cyc[(i + slot + 1) % 4](f, i * 1.7 + 1);
      const pPose = blend(cur, nxt, seg(f % 30, 22, 30));
      const expr = (['relieved_laughter', 'happy', 'relieved_laughter', 'happy', 'proud', 'relieved_laughter'] as ExpressionName[])[i];
      // Point/laugh toward centre: flip by side so arms never cross a face.
      return chr(`laugh${i}`, arch, [x, y, z], pPose, expr, h, x < 0 ? 1 : -1, { amp: 0.85 + (i % 4) * 0.22, seedOff: i * 37 });
    });
  };
  const crowdCheer = () => {
    const slots: Array<[number, number, number, number]> = [
      [-0.82, 0.36, -0.04, 0.96], [0.82, 0.36, -0.04, 0.96], // back pair, raised
      [-0.64, 0, 0.68, 1.08], [0.68, 0, 0.68, 1.08], // front pair, clear of Fred + held can
    ];
    return slots.map(([x, y, z, h], i) => {
      const arch = (['coworker_b', 'marites', 'townsfolk', 'coworker_c'] as Arch[])[i];
      const expr = (['happy', 'proud', 'relieved_laughter', 'happy'] as ExpressionName[])[i];
      const f = frame + i * 19;
      const slot = Math.floor(f / 36);
      const cur = slot % 2 === 0 ? poses.cheer(f, i * 2.3 + 2) : poses.laughPoint(f, i * 2.3 + 2);
      const nxt = slot % 2 === 0 ? poses.laughPoint(f, i * 2.3 + 2) : poses.cheer(f, i * 2.3 + 2);
      const pPose = blend(cur, nxt, seg(f % 36, 28, 36));
      return chr(`cheer${i}`, arch, [x, y, z], pPose, expr, h, x < 0 ? 1 : -1, { amp: 0.85 + (i % 3) * 0.28, seedOff: i * 53 });
    });
  };
  return (
    <>
      <CameraSync cam={cam} />
      <PringlesWorld scene={scene} frame={frame} state={state}>
        {shot === 'hook' && (
          <>
            <SnackTube frame={frame} position={[0.42, 0, 0.25]} scale={1.5} lidOpen={0} wobble={0.18} />
            {chr('fredOld', 'inventor', [-0.08, 0, 0.42],
              t < B.proud + 0.7 ? blend(poses.present(frame), poses.hugTube(frame), seg(t, 0.25, 1.0)) : poses.hugTube(frame),
              fredExpr, 1.5, 1, old)}
          </>
        )}
        {shot === 'buriedName' && (
          <>
            <SnackTube frame={frame} position={[0.36, 0, 0.1]} scale={1.12} lidOpen={seg(t, B.name, B.name + 0.6)} chipsVisible />
            {chr('fredOld2', 'inventor', [-0.3, 0, 0.45],
              t < B.name ? poses.pointAt(frame, 0) : blend(poses.pointAt(frame, 0), poses.patTube(frame), seg(t, B.name, B.name + 0.7)),
              fredExpr, 1.5, 1, old)}
          </>
        )}
        {shot === 'sixties' && (
          <>
            {chr('shopper', 'coworker_b', [-0.52 + p * 0.32, 0, 0.5], poses.shakeBag(frame, 3), 'curious', 1.42, 1)}
            <ChipBag frame={frame} position={[-0.52 + p * 0.32 + 0.36 + Math.sin(frame * 0.62 + 3) * 0.03, 0.56 + Math.cos(frame * 0.62 + 3) * 0.03, 0.78]}
              scale={0.58} color="#2e6f6a" label="CHIPS" seed={3} />
            {chr('fredYoung', 'inventor', [0.56, 0, 0.42], poses.shrug(frame, 2), fredExpr, 1.46, -1)}
          </>
        )}
        {shot === 'brokeStale' && (
          <>
            {chr('fredPour', 'inventor', [-0.38, 0, 0.5],
              t < B.stale ? poses.pourBag(frame) : poses.biteChip(frame), fredExpr, 1.5, 1)}
            {t < B.stale ? (
              <>
                <ChipBag frame={frame} position={[-0.02, 1.14, 0.78]} rotation={[0, 0, -2.2]} scale={0.62} crush={seg(t, B.broke, B.stale) * 0.55} color="#2e6f6a" label="CHIPS" seed={4} />
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const fp = ((frame * 0.05 + i / 6) % 1);
                  return <SaddleChip key={i} radius={0.055} position={[0.06 + Math.sin(i * 2.7) * 0.12, 1.02 - fp * 0.55, 0.8]} rotation={[frame * 0.14 + i, i, 0.5]} />;
                })}
              </>
            ) : (
              <SaddleChip radius={0.1} position={[-0.16, 1.06, 0.8]} rotation={[0.4, 0.2, -0.9 - Math.sin(frame * 0.1) * 0.12]} />
            )}
            <ChipBag frame={frame} position={[0.58, 0.5, 0.35]} scale={0.8} droop={seg(t, B.stale, B.halfAir)} color="#a8542e" label="CHIPS" seed={7} />
          </>
        )}
        {shot === 'halfAir' && (
          <>
            {chr('fredSqueeze', 'inventor', [-0.46, 0, 0.88],
              t < B.designed - 0.5 ? poses.squeezeBag(frame) : blend(poses.squeezeBag(frame), poses.eureka(frame), seg(t, B.designed - 0.5, B.designed + 0.35)),
              fredExpr, 1.5, 1)}
            <ChipBag frame={frame} position={[-0.42, 0.5, 1.18]} scale={0.54 + Math.sin(frame * 0.13) * 0.06}
              crush={0.25 + (Math.sin(frame * 0.13) * 0.5 + 0.5) * 0.5} color="#2e6f6a" label="CHIPS" seed={5} />
            {[0, 1, 2].map((i) => {
              const ap = ((frame * 0.035 + i / 3) % 1);
              return (
                <mesh key={i} position={[-0.18 + ap * 0.5, 0.82 + Math.sin(ap * Math.PI) * 0.2, 1.2]}>
                  <sphereGeometry args={[0.045 + ap * 0.05, 10, 10]} />
                  <meshBasicMaterial color="#ffffff" transparent opacity={0.55 * (1 - ap)} />
                </mesh>
              );
            })}
          </>
        )}
        {shot === 'tube' && (
          <>
            {chr('fredDesign', 'inventor', [-0.44, 0, 0.85],
              t < B.tallTube ? poses.sketch(frame) : blend(poses.eureka(frame), poses.present(frame), seg(t, B.tallTube + 0.4, B.tallTube + 1.2)),
              fredExpr, 1.48, 1)}
            <SnackTube frame={frame} position={[0.08, lerp(0.645, 0.42, seg(t, B.tallTube - 0.4, B.tallTube + 0.35)), lerp(0.05, 0.42, seg(t, B.tallTube - 0.4, B.tallTube + 0.35))]}
              scale={0.35 + seg(t, B.tallTube - 0.4, B.tallTube + 0.45) * 0.68}
              lidOpen={seg(t, B.tallTube + 0.2, B.tallTube + 0.85)} chipsVisible variant={t < B.tallTube ? 'prototype' : 'label'}
              wobble={seg(t, B.tallTube + 0.35, B.tallTube + 1.4) * 0.5} />
          </>
        )}
        {shot === 'stack' && (
          <>
            {/* Chip build-up is internal (state.stackBuild); Frederick
                point-tracks it, flinches, then proud-chests at the tube's edge. */}
            {chr('fredStack', 'inventor', [-0.3, 0, 0.98], poses.stackReact(frame),
              Math.floor(frame / 36) % 2 ? 'proud' : 'happy', 1.42, 1)}
          </>
        )}
        {shot === 'protectedLaughed' && t < B.laughed && (
          <>
            <ChipBag frame={frame} position={[0.6, 0.52, 0.55]} scale={0.92}
              crush={seg(t, B.protected + 0.45, B.protected + 0.95)} color="#2e6f6a" label="CHIPS" seed={9} />
            {chr('fredProtect', 'inventor', [-0.3, 0, 0.98],
              blend(poses.stackReact(frame + 36), poses.pointAt(frame, 1), seg(t, B.protected + 0.5, B.protected + 1.1)),
              'proud', 1.42, 1)}
          </>
        )}
        {shot === 'protectedLaughed' && t >= B.laughed && (
          <>
            <SnackTube frame={frame} position={[0, 0.3, 0.28]} scale={0.72} lidOpen={0} />
            {crowdLaugh()}
            {chr('fredLaughed', 'inventor', [0, 0, 0.98],
              blend(poses.shrug(frame, 5), poses.pointAt(frame, 1), seg(t, B.chipsInCan - 0.4, B.chipsInCan + 0.4)),
              fredExpr, 1.42, 1)}
          </>
        )}
        {shot === 'worked' && (
          <>
            {crowdCheer()}
            {chr('fredWorked', 'inventor', [-0.04, 0, 1.05], poses.present(frame), fredExpr, 1.5, 1, {
              gripHand: 'right', gripRadius: 0.151, gripOffset: [0, -0.32, 0],
              gripRotation: [0, 0, Math.sin(frame * 0.16) * 0.08],
              heldProp: <SnackTube frame={frame} scale={0.72} labelColor="#d81f26" flavor="ORIGINAL"
                lidOpen={seg(t, B.worked + 0.3, B.worked + 0.9)} chipsVisible wobble={0.4} />,
            })}
          </>
        )}
        {shot === 'worldwide' && (
          <>
            {chr('fredGlobe', 'inventor', [-0.48, 0, 0.98], poses.present(frame), 'proud', 1.46, 1)}
            {chr('fan1', 'marites', [0.48, 0, 1.0], poses.cheer(frame + 17, 4), 'happy', 1.44, -1, { seedOff: 71 })}
          </>
        )}
        {shot === 'proudOld' && (
          <>
            <SnackTube frame={frame} position={[0.22, 0.645, 0.12]} scale={0.78} lidOpen={0} />
            {chr('fredProudOld', 'inventor', [-0.3, 0, 0.78],
              t < B.neverStopped + 1.1 ? poses.polish(frame) : blend(poses.polish(frame), poses.hugTube(frame), seg(t, B.neverStopped + 1.1, B.neverStopped + 1.9)),
              fredExpr, 1.46, 1, old)}
          </>
        )}
        {(shot === 'toldFamily' || shot === 'ashes' || shot === 'joking') && (
          <>
            <SnackTube frame={frame} position={[-0.06, 0.7, -0.45]} scale={0.68} lidOpen={shot === 'ashes' ? seg(t, B.ashes, B.ashes + 0.7) : 0} chipsVisible={shot === 'ashes'} />
            {chr('fredTell', 'inventor', [-0.44, 0, 0.6],
              shot === 'joking' ? poses.deadpan() : poses.tellGesture(frame),
              shot === 'joking' ? 'deadpan' : fredExpr, 1.46, 1, { ...old, amp: shot === 'joking' ? 0.25 : 1.1 })}
            {chr('son', 'marco', [0.24, 0, 0.65],
              shot === 'joking' && t < B.wasNot - 0.35 ? poses.laughWave(frame + 9, 1)
                : shot === 'joking' ? blend(poses.laughWave(frame, 1), poses.gasp(frame, 1), seg(t, B.wasNot - 0.35, B.wasNot + 0.25))
                : Math.floor(frame / 34) % 2 ? poses.pointAt(frame + 9, 0) : poses.gasp(frame + 9, 1),
              shot === 'joking' && t < B.wasNot - 0.35 ? 'relieved_laughter' : 'shocked', 1.42, -1, { seedOff: 29 })}
            {chr('daughter', 'marites', [0.5, 0, 0.85],
              shot === 'joking' && t < B.wasNot - 0.2 ? poses.doubleOver(frame + 23, 3)
                : shot === 'joking' ? blend(poses.doubleOver(frame, 3), poses.gasp(frame, 3), seg(t, B.wasNot - 0.2, B.wasNot + 0.4))
                : poses.gasp(frame + 23, 3),
              shot === 'joking' && t < B.wasNot - 0.2 ? 'relieved_laughter' : 'shocked', 1.38, -1, { seedOff: 83 })}
          </>
        )}
        {shot === 'died' && (
          <>
            {chr('sonWalk', 'marco', [-0.42 + p * 0.72, 0, 0.55], poses.carryUrn(frame, 1), 'resigned', 1.44, 1, {
              gripHand: 'both', gripRadius: 0.11, gripOffset: [0, -0.14, 0],
              heldProp: (
                <mesh>
                  <cylinderGeometry args={[0.11, 0.13, 0.3, 18]} />
                  <meshToonMaterial color="#8a7a5c" />
                </mesh>
              ),
            })}
            {chr('daughterWalk', 'marites', [-0.74 + p * 0.72, 0, 0.8], poses.walk(frame + 14, 3, 1), 'disappointed', 1.4, 1, { seedOff: 41 })}
          </>
        )}
        {shot === 'walgreens' && (() => {
          // Leg 1 (cemetery, ~1.1s): hurry left->right past the graves.
          // Leg 2 (aisle arrival): walk in from the left, slow, look around
          // and point at the shelves, settling near debate positions.
          const arriveAt = B.funeralHome + 0.28;
          const leg = seg(t, arriveAt, arriveAt + 1.15);
          const settle = seg(t, arriveAt + 1.15, arriveAt + 1.7);
          const sonX = t < arriveAt ? -0.52 + seg(t, B.funeralHome - 0.86, arriveAt) * 0.95 : -0.68 + leg * 0.3;
          const dauX = t < arriveAt ? -0.74 + seg(t, B.funeralHome - 0.86, arriveAt) * 0.95 : -0.28 + leg * 0.72;
          // Arrival acting: 24f slots — son points at shelf, turns to
          // daughter gesturing, points again; daughter shrugs, gasps at
          // shelf, pleads. Expressions worried->confused->wary.
          const slot = Math.floor(frame / 24) % 3;
          const slotK = seg(frame % 24, 17, 24);
          const sonActs = [poses.pointAt(frame, 1), poses.tellGesture(frame), poses.pointAt(frame, 0)];
          const dauActs = [poses.shrug(frame + 16, 4), poses.gasp(frame + 16, 4), poses.tellGesture(frame + 16)];
          const sonArrive = blend(sonActs[slot], sonActs[(slot + 1) % 3], slotK);
          const dauArrive = blend(dauActs[slot], dauActs[(slot + 1) % 3], slotK);
          const sonPose = t < arriveAt || settle < 1
            ? blend(poses.walk(frame, 1, 0), sonArrive, settle) : sonArrive;
          const dauPose = t < arriveAt || settle < 1
            ? blend(poses.walk(frame + 16, 4, 0), dauArrive, settle) : dauArrive;
          const sonExpr = (['curious', 'wary', 'confused'] as ExpressionName[])[slot];
          const dauExpr = (['confused', 'shocked', 'nervous_smile'] as ExpressionName[])[slot];
          return (
          <>
            {chr('sonHurry', 'marco', [sonX, 0, 0.65], sonPose, settle > 0.5 ? sonExpr : 'curious', 1.46, 1)}
            {chr('daughterHurry', 'marites', [dauX, 0, 0.9], dauPose, settle > 0.5 ? dauExpr : 'curious', 1.42, 1, { seedOff: 59 })}
          </>
          );
        })()}
        {(shot === 'debate' || shot === 'whichFlavor') && (() => {
          // They step toward each other on alternating beats, jabbing BIG
          // tubes (scale 0.72, r 0.151 = gripRadius) beside their faces.
          const holdUp = shot === 'whichFlavor' ? 1 : 0.35;
          const sonAct = debateAct(frame, true, holdUp);
          const dauAct = debateAct(frame, false, holdUp);
          return (
          <>
            {chr('sonDebate', 'marco', [-0.19 + sonAct.xOff, 0, 0.62], sonAct.pose,
              sonAct.expr, 1.48, 1, {
                gripHand: 'left', gripRadius: 0.147, gripOffset: [0, -0.31, 0],
                gripRotation: [0, 0, Math.sin(frame * 0.285 + 2.4) * 0.1],
                heldProp: <SnackTube frame={frame} scale={0.7} labelColor="#0e8a3c" flavor="SOUR CREAM" lidOpen={0} />,
              })}
            {chr('daughterDebate', 'marites', [0.27 - dauAct.xOff, 0, 0.62], dauAct.pose,
              dauAct.expr, 1.44, -1, {
                seedOff: 67, gripHand: 'left', gripRadius: 0.147, gripOffset: [0, -0.31, 0],
                gripRotation: [0, 0, -Math.sin(frame * 0.285 + 9.6) * 0.1],
                heldProp: <SnackTube frame={frame} scale={0.7} labelColor="#a1127a" flavor="BBQ" lidOpen={0} />,
              })}
          </>
          );
        })()}
        {shot === 'chose' && (() => {
          const since = frame - Math.round(B.choseOriginal * 30);
          const together = seg(t, B.choseOriginal, B.choseOriginal + 0.8) * 0.1;
          const sonPre = debateAct(frame, true, 0.7);
          const dauPre = debateAct(frame, false, 0.7);
          return (
          <>
            {chr('sonChose', 'marco', [-0.19 + (t < B.choseOriginal ? sonPre.xOff : together), 0, 0.62],
              t < B.choseOriginal ? sonPre.pose : poses.trophyLift(since),
              t < B.choseOriginal ? sonPre.expr : 'relieved_laughter', 1.48, 1, {
                gripHand: 'left', gripRadius: 0.156, gripOffset: [0, -0.33, 0],
                gripRotation: [0, 0, t < B.choseOriginal ? Math.sin(frame * 0.285 + 2.4) * 0.1 : Math.sin(since * 0.3) * 0.07],
                heldProp: <SnackTube frame={frame} scale={0.74} labelColor="#d81f26" flavor="ORIGINAL" lidOpen={0}
                  wobble={seg(t, B.choseOriginal + 0.5, B.choseOriginal + 1.3) * 0.55} />,
              })}
            {chr('daughterChose', 'marites', [0.27 - (t < B.choseOriginal ? dauPre.xOff : together), 0, 0.62],
              t < B.choseOriginal ? dauPre.pose
                : blend(poses.holdLow(frame, 4), poses.nodTap(since), seg(since, 2, 12)),
              t < B.choseOriginal ? dauPre.expr : 'happy', 1.44, -1, {
                seedOff: 67, gripHand: 'left', gripRadius: 0.143, gripOffset: [0, -0.3, 0],
                heldProp: <SnackTube frame={frame} scale={0.68} labelColor="#a1127a" flavor="BBQ" lidOpen={0} />,
              })}
          </>
          );
        })()}
        {shot === 'placed' && (() => {
          const settle = seg(t, B.placedInside + 0.6, B.buriedWith);
          return (
          <>
            {chr('daughterPlace', 'marites', [-0.62, 0, 1.05],
              t < B.buriedWith ? poses.lowerTube(local) : poses.bowHead(frame + 12, 2), 'resigned', 1.44, 1,
              t < B.buriedWith ? {
                gripHand: 'both' as const, gripRadius: 0.109,
                gripOffset: [0.13, lerp(-0.4, -0.5, settle), 0] as [number, number, number],
                gripRotation: [lerp(0, 0.1, settle), 0, 0] as [number, number, number],
                heldProp: <SnackTube frame={frame} scale={0.52} labelColor="#d81f26" flavor="ORIGINAL" lidOpen={0} />,
              } : {})}
            {t >= B.buriedWith && (
              <SnackTube frame={frame} position={[-0.38, 0.03, 1.35]} scale={0.52}
                labelColor="#d81f26" flavor="ORIGINAL" lidOpen={0} rotation={[0.12, 0, 0]} />
            )}
            {chr('sonShovel', 'marco', [0.52, 0, 0.88],
              t < B.buriedWith ? poses.bowHead(frame, 1) : poses.shovel(frame, 1), 'resigned', 1.48, -1, { seedOff: 29 })}
          </>
          );
        })()}
        {shot === 'youSee' && (
          <>
            <SnackTube frame={frame} position={[0.1, 0.06, 0.3]} scale={0.85} labelColor="#c0392b" flavor="ORIGINAL" lidOpen={0} />
            {chr('sonLeave', 'marco', [-0.3 - p * 0.42, 0, 0.7], poses.walk(frame, 1, 0.45), 'resigned', 1.44, -1)}
            {chr('daughterLeave', 'marites', [0.48 - p * 0.42, 0, 0.95], poses.walk(frame + 16, 4, 0.45), 'resigned', 1.4, -1, { seedOff: 59 })}
          </>
        )}
        {shot === 'final' && (
          <>
            <SnackTube frame={frame} position={[0.12, 0.06, 0.3]} scale={0.9} labelColor="#c0392b" flavor="ORIGINAL"
              lidOpen={0} wobble={0.12} />
            {chr('sonFinal', 'marco', [-0.6, 0, 0.95], poses.bowHead(frame, 1), 'resigned', 1.34, 1)}
            {chr('daughterFinal', 'marites', [0.62, 0, 0.95], poses.bowHead(frame + 21, 3), 'resigned', 1.3, -1, { seedOff: 83 })}
          </>
        )}
      </PringlesWorld>
    </>
  );
};

interface CaptionChunk { text: string; startSec: number; endSec: number; highlight?: boolean }
const CAPTIONS = (timing as { captionChunks: CaptionChunk[] }).captionChunks;

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = frame / fps;
  const active = CAPTIONS.find((c) => now >= c.startSec && now < c.endSec);
  if (!active) return null;
  const pop = easeOutBack(clamp01((now - active.startSec) * fps / 4.5), 1.6);
  return (
    <div style={{
      position: 'absolute', left: 36, right: 36, top: 1552, display: 'flex', justifyContent: 'center',
      pointerEvents: 'none', zIndex: 30,
    }}>
      <div style={{
        fontFamily: '"Arial Rounded MT Bold", "Nunito", "Montserrat", Arial, sans-serif',
        fontWeight: 900, fontSize: active.text.length > 24 ? 47 : active.text.length > 16 ? 55 : 64, lineHeight: 1.08, maxWidth: '100%', boxSizing: 'border-box',
        textAlign: 'center', color: active.highlight ? '#ffe135' : '#ffffff',
        backgroundColor: '#181527', borderRadius: 999, padding: '14px 38px 18px',
        transform: `scale(${(0.84 + 0.16 * pop).toFixed(4)})`,
      }}>
        {active.text}
      </div>
    </div>
  );
};

export const PringlesComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: '#f2d8b0', width, height, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/pringles_master.mp3')} />
      <ThreeCanvas width={width} height={height} dpr={1} camera={{ fov: 48, near: 0.1, far: 100, position: [-0.5, 1.2, 4.6] }}>
        <SceneContent frame={frame} t={t} />
      </ThreeCanvas>
      <Captions />
    </AbsoluteFill>
  );
};
