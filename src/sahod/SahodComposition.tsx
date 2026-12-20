// SahodDumadaanLang: "Ang Sahod na Dumadaan Lang" — 75.56s Tagalog emotional
// breadwinner short. Salary = glowing coins/light through open hands into
// rent, light, water, padala, tuition, the family table — and finally a
// little kept for himself. No watermark.
//
// Fix pass 2 (critic pass 1 FAIL 10/20, see critique-log.md):
// - GRIP: engine GripFingers wrap a cylinder of gripRadius (Pringles passes
//   gripRadius ~= tube radius). Pass 1 passed 0.045-0.085 for wide flat props,
//   so fingers shrank to dots and props floated. Now gripRadius matches each
//   prop's gripped width and gripOffset puts the hand on one edge, fingers
//   across the front, thumb behind, prop following the hand every frame.
// - Expenses choreographed per sub-beat: extend -> recipient takes two hands
//   -> hero recoil/shoulder drop -> recipient exits WITH the envelope.
// - Dark grade overlay (characters are unlit canvas planes, so the grade is
//   screen-space): shots 9/10/15 dark with phone-glow key, bulb off; shot 17
//   grade lifts + bulb returns as a visible change.
// - Reframed closer (dead floor cropped), hook ECU, doubt/jar/final close-ups.
// Fix pass 3 (critic pass 2 FAIL 12/20, see critique-log.md):
// - Edge grips: engine gripFingerOffsetX/gripReach/gripThumbBehind (additive)
//   so phone/envelope fingers hug one edge, thumb behind, screen/label clear.
// - Envelope handoff is one continuous transfer: recipient hands contact the
//   envelope at the hero's extension point, gripOffset eases it to the
//   recipient's chest while the hero releases and recoils — no teleport.
// - Expenses cast walks in/out (no pop under a caption); final hold animated
//   with unsynced breathing/blink/head turns, staggered hand-to-chest.
// Fix pass 4 (critic pass 3 FAIL 12/20, see critique-log.md):
// - ROOT CAUSE: chr() never passed gripBallSpread to the engine, so two-hand
//   balls fell back to ~0.06 from prop centre (stamped on envelope face);
//   take offset stacked on reach+flip anchor hid the envelope behind the
//   hero at swap (vanish f429-433). Now: ball = IK hand end BY CONSTRUCTION
//   (pose hand targets sit AT the tangent point, gripOffset = prop centre
//   minus ball, fingerOffset cancels the engine ball offset), ball radius =
//   canvas fist (23px), spread = prop half-width + ball radius, handoff
//   staging solved so giver/recipient prop centres coincide at swap.

import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { BEATS, CAPTIONS, SHOTS } from './sahodTimeline';
import {
  BookStack, CardProp, Coin, CoinPile, CupProp, EnvelopeProp, JarProp, ParcelProp,
  BagProp, PhoneProp, SahodSceneId, SahodWorld, SahodWorldState, WalletProp,
} from './SahodWorld';
import { StickmanCharacter } from '../engine/StickmanCharacter';
import { CameraShotState, CameraSync, cameraYawFromState } from '../engine/CinematicCamera';
import { CharacterPoseState, POSE_PRESETS, interpolatePose } from '../engine/CharacterPoseController';
import { EXPRESSION_PRESETS, ExpressionName, FaceParams, interpolateExpression } from '../engine/FacialExpressionController';
import { clamp01, easeOutBack, lerp, smoothstep } from '../engine/motionMath';

type V3 = [number, number, number];
const seg = (t: number, a: number, b: number) => smoothstep(clamp01((t - a) / (b - a)));
const P = POSE_PRESETS;
const pose = (base: CharacterPoseState, over: Partial<CharacterPoseState>): CharacterPoseState => ({ ...base, ...over });
const blend = (a: CharacterPoseState, b: CharacterPoseState, t: number) => interpolatePose(a, b, smoothstep(clamp01(t)));

/** Continuous life layer on EVERY character, every frame (unsynced by seed). */
function alive(base: CharacterPoseState, frame: number, seed: number, amp = 1): CharacterPoseState {
  const b = Math.sin(frame * 0.045 + seed * 1.7);
  const s = Math.sin(frame * 0.021 + seed * 3.1);
  const h = Math.sin(frame * 0.033 + seed * 5.3);
  return {
    ...base,
    torsoLean: base.torsoLean + s * 0.028 * amp,
    hipOffsetY: base.hipOffsetY + b * 3.4 * amp,
    headOffsetY: base.headOffsetY + b * 2.4 * amp,
    headRot: base.headRot + h * 0.045 * amp,
    leftHandTarget: {
      x: base.leftHandTarget.x + Math.sin(frame * 0.05 + seed * 2.2) * 5 * amp,
      y: base.leftHandTarget.y + Math.cos(frame * 0.042 + seed) * 5.5 * amp,
    },
    rightHandTarget: {
      x: base.rightHandTarget.x + Math.cos(frame * 0.047 + seed * 4.1) * 5 * amp,
      y: base.rightHandTarget.y + Math.sin(frame * 0.039 + seed * 2.6) * 5.5 * amp,
    },
    leftFootTarget: { x: base.leftFootTarget.x, y: base.leftFootTarget.y + Math.max(0, Math.sin(frame * 0.06 + seed)) * 2.4 * amp },
    rightFootTarget: { x: base.rightFootTarget.x, y: base.rightFootTarget.y + Math.max(0, Math.cos(frame * 0.055 + seed * 2)) * 2.4 * amp },
  };
}

function exprTrack(keys: Array<[number, ExpressionName | FaceParams]>, t: number): FaceParams {
  const at = (k: ExpressionName | FaceParams) => (typeof k === 'string' ? EXPRESSION_PRESETS[k] : k);
  let cur = at(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      cur = interpolateExpression(at(keys[i - 1][1]), at(keys[i][1]), seg(t, keys[i][0] - 0.45, keys[i][0] + 0.2));
      break;
    }
    cur = at(keys[i][1]);
  }
  return cur;
}

/** Per-character face variants (critic P1: cast differentiation). Merges a
 *  character's resting eye/brow/mouth signature over any expression. */
function faceVar(expr: ExpressionName | FaceParams, who: 'nanay' | 'kapatid' | 'landlord' | 'hero'): FaceParams {
  const b = typeof expr === 'string' ? EXPRESSION_PRESETS[expr] : expr;
  switch (who) {
    case 'nanay': // softer half-lids, raised kind brows, smaller mouth, blush
      return { ...b, eyeOpenL: b.eyeOpenL * 0.86, eyeOpenR: b.eyeOpenR * 0.86,
        browYL: b.browYL - 0.28, browYR: b.browYR - 0.28, browRotL: b.browRotL - 0.14, browRotR: b.browRotR + 0.14,
        mouthWidth: b.mouthWidth * 0.82, mouthOpen: b.mouthOpen * 0.7, showTeeth: 0, showTongue: 0, blush: Math.max(b.blush, 0.55) };
    case 'kapatid': // big round eyes, high brows, small open mouth
      return { ...b, eyeOpenL: Math.min(1.35, b.eyeOpenL * 1.22), eyeOpenR: Math.min(1.35, b.eyeOpenR * 1.22),
        pupilScale: b.pupilScale * 1.15, browYL: b.browYL - 0.4, browYR: b.browYR - 0.4,
        mouthWidth: b.mouthWidth * 0.78, showTeeth: b.showTeeth * 0.4, blush: Math.max(b.blush, 0.6) };
    case 'landlord': // heavy half-lids, flat brows over the mustache
      return { ...b, eyeOpenL: b.eyeOpenL * 0.68, eyeOpenR: b.eyeOpenR * 0.68,
        browYL: b.browYL + 0.42, browYR: b.browYR + 0.42, browRotL: 0.1, browRotR: -0.1,
        mouthWidth: b.mouthWidth * 0.85, mouthOpen: b.mouthOpen * 0.18, showTeeth: 0, showTongue: 0, blush: 0.05 };
    default: // hero: no tongue band (doubled mouth ring at ECU)
      return { ...b, showTongue: 0, mouthOpen: b.mouthOpen * 0.78 };
  }
}

/** Hook face: open smile WITHOUT teeth/tongue bands (the doubled mouth ring). */
const HOOK_FACE: FaceParams = {
  ...EXPRESSION_PRESETS.happy, mouthOpen: 0.3, mouthWidth: 0.8, mouthSmile: 0.85,
  showTeeth: 0, showTongue: 0, eyeOpenL: 1.14, eyeOpenR: 1.14,
};
/** Counting wince per expense deduction: squeezed eyes, gritted flat mouth. */
const WINCE: FaceParams = {
  ...EXPRESSION_PRESETS.frustrated, eyeArcStyle: -0.7, eyeOpenL: 0.45, eyeOpenR: 0.45,
  mouthOpen: 0.12, mouthWidth: 0.66, mouthSmile: -0.35, showTeeth: 0.7, sweatDrop: 0.5,
};

// ---------- acting poses (anticipation / action / overshoot / settle) ----------
const poses = {
  // Open palms up, coins slipping through; fingers flex trying to catch.
  openPalms: (frame: number, sink = 0) => {
    const flex = Math.sin(frame * 0.16) * 0.5 + 0.5;
    return pose(P.idle, {
      torsoLean: 0.14 + sink * 0.12, headRot: 0.22 + sink * 0.14, hipOffsetY: 4 + sink * 10,
      leftHandTarget: { x: -94 + flex * 14, y: 22 - flex * 20 + sink * 24 },
      rightHandTarget: { x: 94 - flex * 14, y: 18 - (1 - flex) * 20 + sink * 24 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 42, y: 162 },
    });
  },
  catchCoins: (frame: number) => {
    const grab = Math.max(0, Math.sin(frame * 0.22)) ** 1.6;
    return pose(P.idle, {
      torsoLean: 0.08 - grab * 0.06, headRot: -0.12 + grab * 0.1, hipOffsetY: -grab * 9,
      leftHandTarget: { x: -102 + grab * 22, y: -18 - grab * 38 },
      rightHandTarget: { x: 104 - grab * 18, y: -24 - (1 - grab) * 34 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -40, y: 162 - grab * 10 }, rightFootTarget: { x: 44, y: 162 },
    });
  },
  // Phone gripped in right hand beside face; left index taps the screen edge.
  phoneHold: (frame: number, tapAmt = 1, sink = 0) => {
    const tap = Math.max(0, Math.sin(frame * 0.34)) ** 2 * tapAmt;
    const lift = Math.sin(frame * 0.07) * 4;
    return pose(P.idle, {
      torsoLean: 0.1 + sink * 0.16, headRot: 0.26 + sink * 0.16, hipOffsetY: 3 + sink * 12,
      // right ball fist AT phone right-edge tangent point (ball = hand)
      rightHandTarget: { x: 171, y: 10 + lift + sink * 26 }, rightHandStyle: 'grip',
      // left ball taps the phone LEFT edge: touches at tap peak, never crosses
      leftHandTarget: { x: 18 + tap * 28, y: 44 - tap * 8 + sink * 20 }, leftHandStyle: 'point',
      leftFootTarget: { x: -36, y: 162 }, rightFootTarget: { x: 40, y: 162 },
    });
  },
  phoneRaise: (frame: number, k: number) => {
    const over = easeOutBack(clamp01(k), 1.7);
    return pose(P.idle, {
      torsoLean: 0.16 - over * 0.08, headRot: 0.3 - over * 0.1, hipOffsetY: 6 - over * 7,
      rightHandTarget: { x: 143 + over * 28, y: 96 - over * 88 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -64 + over * 82, y: 92 - over * 48 + Math.sin(frame * 0.2) * 5 }, leftHandStyle: 'open',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 42, y: 162 - over * 8 },
    });
  },
  // Envelope extended in right grip toward receiver; left arm balances.
  giveEnvelope: (frame: number, k: number) => {
    const over = easeOutBack(clamp01(k), 1.6);
    const tremble = Math.sin(frame * 0.4) * 2.2 * clamp01(k);
    return pose(P.idle, {
      torsoLean: 0.06 + over * 0.14, headRot: 0.05 + over * 0.06, hipOffsetY: 4 - over * 4,
      // ball fist at envelope LEFT-edge tangent; k=0 envelope low at side
      // (visible from shot start, raise/pull-out into the extension)
      rightHandTarget: { x: 62 + over * 48, y: 96 - over * 66 + tremble }, rightHandStyle: 'grip',
      leftHandTarget: { x: -72 - over * 18, y: 84 - over * 26 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -42, y: 162 }, rightFootTarget: { x: 52, y: 162 - over * 6 },
    });
  },
  // Recoil after the envelope leaves: lean back, empty hand opens and drops,
  // shoulders sink, other hand drifts to chest. k 0..1.
  recoil: (frame: number, k: number) => {
    const e = easeOutBack(clamp01(k), 1.4);
    const sink = seg(k, 0.35, 1);
    return pose(P.idle, {
      torsoLean: 0.2 - e * 0.3 + sink * 0.16, headRot: 0.1 + sink * 0.24,
      hipOffsetY: 2 + sink * 13,
      // starts exactly at the give extension point (110,30): no jump on release
      rightHandTarget: { x: 110 - e * 22, y: 30 + e * 62 + sink * 10 }, rightHandStyle: 'open',
      leftHandTarget: { x: -84 + e * 52, y: 62 - e * 44 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -42, y: 162 }, rightFootTarget: { x: 46, y: 162 },
    });
  },
  // Recipient takes / carries with BOTH hands (gripHand 'both', hands flank prop).
  takeTwoHands: (frame: number, seed: number, joy = 0, spreadPx = 101, handY = 30) => {
    const bob = Math.abs(Math.sin(frame * 0.18 + seed)) * joy;
    return pose(P.idle, {
      torsoLean: 0.14, headRot: 0.1 - joy * 0.08, hipOffsetY: 3 - bob * 10,
      // hands AT the prop side-edge tangent points (spreadPx = spread / pxScale)
      leftHandTarget: { x: -spreadPx, y: handY - bob * 12 },
      rightHandTarget: { x: spreadPx, y: handY - bob * 12 },
      leftHandStyle: 'grip', rightHandStyle: 'grip',
      leftFootTarget: { x: -34, y: 162 - bob * 8 }, rightFootTarget: { x: 38, y: 162 },
    });
  },
  // Recipient reaching TOWARD the giver: both hands contact the envelope
  // side edges at the giver's extension point (mean shifts by reachPx in
  // canvas space; flip mirrors it to screen-left), then settle to the chest
  // carry as k 1->0. Balls stay tangent to the edges the whole path.
  takeReach: (frame: number, seed: number, k: number, spreadPx = 101, reachPx = 92,
    handYReach = 4, handYCarry = 30) => {
    const bob = Math.abs(Math.sin(frame * 0.18 + seed)) * (1 - k) * 0.5;
    const mean = k * reachPx;
    const hy = handYCarry + k * (handYReach - handYCarry) - bob * 10;
    return pose(P.idle, {
      torsoLean: 0.14 + k * 0.12, headRot: 0.1 - k * 0.04, hipOffsetY: 3 - bob * 8,
      leftHandTarget: { x: mean - spreadPx, y: hy },
      rightHandTarget: { x: mean + spreadPx, y: hy },
      leftHandStyle: 'grip', rightHandStyle: 'grip',
      leftFootTarget: { x: -34, y: 162 }, rightFootTarget: { x: 38, y: 162 },
    });
  },
  // Walking while carrying a prop in both hands at waist height.
  carryWalk: (frame: number, seed: number, spreadPx = 101, handY = 38) => {
    const ph = frame * 0.32 + seed * 1.9;
    const sw = Math.sin(ph);
    return pose(P.walk, {
      torsoLean: 0.12, hipOffsetY: -Math.abs(Math.cos(ph)) * 9, headRot: 0.08,
      leftHandTarget: { x: -spreadPx, y: handY + Math.cos(ph) * 4 },
      rightHandTarget: { x: spreadPx, y: handY - Math.cos(ph) * 4 },
      leftHandStyle: 'grip', rightHandStyle: 'grip',
      leftFootTarget: { x: sw * 68, y: 162 - Math.max(0, Math.cos(ph)) * 38 },
      rightFootTarget: { x: -sw * 68, y: 162 - Math.max(0, -Math.cos(ph)) * 38 },
    });
  },
  receive: (frame: number, seed: number, joy = 0) => {
    const bob = Math.abs(Math.sin(frame * 0.18 + seed)) * joy;
    return pose(P.idle, {
      torsoLean: 0.12, headRot: 0.08 - joy * 0.1, hipOffsetY: 3 - bob * 12,
      leftHandTarget: { x: -52, y: 26 - bob * 16 }, rightHandTarget: { x: 52, y: 22 - bob * 16 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -34, y: 162 - bob * 9 }, rightFootTarget: { x: 38, y: 162 },
    });
  },
  // Side hug: arms reach toward the partner (flip mirrors), head tilts in,
  // face stays clear of the partner's face.
  hug: (frame: number, seed: number) => {
    const squeeze = Math.sin(frame * 0.09 + seed) * 0.5 + 0.5;
    return pose(P.idle, {
      torsoLean: 0.16 + squeeze * 0.06, headRot: 0.3 + squeeze * 0.1, hipOffsetY: 5 - squeeze * 6,
      leftHandTarget: { x: 58 + squeeze * 14, y: 6 - squeeze * 8 },
      rightHandTarget: { x: 104 + squeeze * 12, y: 44 - squeeze * 12 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -36, y: 162 }, rightFootTarget: { x: 44, y: 162 },
    });
  },
  slump: (frame: number, rub = 0) => {
    const sway = Math.sin(frame * 0.06) * 0.04;
    const rubM = rub * Math.sin(frame * 0.3) * 16;
    return pose(P.idle, {
      torsoLean: 0.36 + sway, headRot: 0.4, hipOffsetY: 15,
      leftHandTarget: { x: -56, y: 104 }, rightHandTarget: { x: 58 - rub * 34, y: 104 - rub * 158 + rubM },
      leftHandStyle: 'fist', rightHandStyle: rub > 0.5 ? 'open' : 'fist',
      leftFootTarget: { x: -44, y: 162 }, rightFootTarget: { x: 48, y: 162 },
    });
  },
  walk: (frame: number, seed: number, sad = 0) => {
    const ph = frame * 0.34 + seed * 1.9;
    const sw = Math.sin(ph);
    return pose(P.walk, {
      torsoLean: 0.13 + sad * 0.2, hipOffsetY: -Math.abs(Math.cos(ph)) * 10 + sad * 8,
      headRot: 0.04 + sad * 0.26,
      leftHandTarget: { x: -64 + sw * 42 * (1 - sad * 0.55), y: 76 + sad * 26 },
      rightHandTarget: { x: 64 - sw * 42 * (1 - sad * 0.55), y: 76 + sad * 26 },
      leftHandStyle: 'fist', rightHandStyle: 'fist',
      leftFootTarget: { x: sw * 72, y: 162 - Math.max(0, Math.cos(ph)) * 40 },
      rightFootTarget: { x: -sw * 72, y: 162 - Math.max(0, -Math.cos(ph)) * 40 },
    });
  },
  walkCup: (frame: number, seed: number, lift = 0) => {
    const ph = frame * 0.32 + seed * 1.9;
    const sw = Math.sin(ph);
    return pose(P.walk, {
      torsoLean: 0.16 - lift * 0.16, hipOffsetY: -Math.abs(Math.cos(ph)) * 10 + (1 - lift) * 6,
      headRot: 0.22 - lift * 0.26,
      leftHandTarget: { x: -64 + sw * 44, y: 78 }, leftHandStyle: 'fist',
      rightHandTarget: { x: 115, y: 30 - lift * 16 + Math.cos(ph) * 5 }, rightHandStyle: 'grip',
      leftFootTarget: { x: sw * 72, y: 162 - Math.max(0, Math.cos(ph)) * 40 },
      rightFootTarget: { x: -sw * 72, y: 162 - Math.max(0, -Math.cos(ph)) * 40 },
    });
  },
  patPocket: (frame: number) => {
    const pat = Math.max(0, Math.sin(frame * 0.3)) ** 2;
    return pose(P.idle, {
      torsoLean: 0.18, headRot: 0.3, hipOffsetY: 7 + pat * 3,
      rightHandTarget: { x: 60, y: 92 - pat * 22 }, rightHandStyle: 'open',
      leftHandTarget: { x: -78, y: 66 }, leftHandStyle: 'grip',
      leftFootTarget: { x: -40, y: 162 }, rightFootTarget: { x: 46, y: 162 },
    });
  },
  shrugEmpty: (frame: number, seed: number) => {
    const s = Math.sin(frame * 0.13 + seed) * 0.5 + 0.5;
    return pose(P.shrug, {
      torsoLean: 0.05, headRot: 0.16 - s * 0.08, hipOffsetY: 4 - s * 4,
      leftHandTarget: { x: -102, y: 16 - s * 26 }, rightHandTarget: { x: 98, y: 22 - s * 20 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 42, y: 162 },
    });
  },
  // Head shake with hands DOWN at the sides (no palms-forward default).
  headShake: (frame: number, amp = 1, nod = 0) => {
    const shake = Math.sin(frame * 0.24) * 0.17 * amp * (1 - nod);
    const nodM = nod * Math.sin(frame * 0.2) * 0.12;
    return pose(P.idle, {
      torsoLean: 0.06 + nodM * 0.4, headRot: shake + nodM, hipOffsetY: 3,
      leftHandTarget: { x: -80, y: 88 - nod * 30 }, rightHandTarget: { x: 82, y: 92 - nod * 26 },
      leftHandStyle: 'fist', rightHandStyle: 'fist',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 42, y: 162 },
    });
  },
  chestHand: (frame: number, both = 0) => {
    const breath = Math.sin(frame * 0.055) * 3;
    return pose(P.idle, {
      torsoLean: 0.03, headRot: -0.04 + Math.sin(frame * 0.04) * 0.03, hipOffsetY: breath * 0.5,
      rightHandTarget: { x: 14, y: 30 + breath }, rightHandStyle: 'open',
      leftHandTarget: { x: -18 * both - 74 * (1 - both), y: 24 * both + 96 * (1 - both) },
      leftHandStyle: both > 0.5 ? 'open' : 'fist',
      leftFootTarget: { x: -36, y: 162 }, rightFootTarget: { x: 40, y: 162 },
    });
  },
  // Hands clasped low in front (Nanay final / welcome).
  clasp: (frame: number, seed: number) => {
    const sway = Math.sin(frame * 0.07 + seed) * 4;
    return pose(P.idle, {
      torsoLean: 0.08, headRot: 0.1 + Math.sin(frame * 0.05 + seed) * 0.04, hipOffsetY: 4,
      leftHandTarget: { x: -16 + sway, y: 62 }, rightHandTarget: { x: 18 + sway, y: 58 },
      leftHandStyle: 'fist', rightHandStyle: 'fist',
      leftFootTarget: { x: -34, y: 162 }, rightFootTarget: { x: 38, y: 162 },
    });
  },
  // Hand to own cheek, looking sideways (mirror beat).
  cheekTouch: (frame: number, k: number) => {
    const e = easeOutBack(clamp01(k), 1.5);
    return pose(P.idle, {
      torsoLean: 0.1 - e * 0.04, headRot: 0.24 - e * 0.1, hipOffsetY: 5 - e * 3,
      rightHandTarget: { x: 78 - e * 34, y: 84 - e * 128 + Math.sin(frame * 0.09) * 3 }, rightHandStyle: 'open',
      leftHandTarget: { x: -72, y: 92 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 42, y: 162 },
    });
  },
  // Sip: cup rises TO the mouth, head tips back to meet it.
  sip: (frame: number, k: number) => {
    const over = easeOutBack(clamp01(k), 1.5);
    return pose(P.idle, {
      torsoLean: 0.08 - over * 0.12, headRot: 0.14 - over * 0.3, hipOffsetY: 4 - over * 5,
      rightHandTarget: { x: 115 + over * 3, y: 36 - over * 116 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -70, y: 88 - over * 18 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 44, y: 162 - over * 7 },
    });
  },
  // One-arm stretch (other hand keeps the cup low and steady).
  stretch: (frame: number, k: number) => {
    const over = easeOutBack(clamp01(k), 1.8);
    const sway = Math.sin(frame * 0.12) * 6 * clamp01(k);
    return pose(P.idle, {
      torsoLean: -0.08 * over, headRot: -0.2 * over, hipOffsetY: -over * 10,
      leftHandTarget: { x: -70 - over * 36 + sway, y: 70 - over * 200 },
      rightHandTarget: { x: 115, y: 34 - over * 10 },
      leftHandStyle: 'open', rightHandStyle: 'grip',
      leftFootTarget: { x: -42, y: 162 - over * 10 }, rightFootTarget: { x: 46, y: 162 },
    });
  },
  study: (frame: number, seed: number) => {
    const scribble = Math.sin(frame * 0.42 + seed);
    const pageTurn = Math.max(0, Math.sin(frame * 0.07 + seed)) ** 6;
    return pose(P.idle, {
      torsoLean: 0.3, headRot: 0.34, hipOffsetY: 12,
      rightHandTarget: { x: 44 + scribble * 22, y: -52 + Math.cos(frame * 0.42 + seed) * 9 - pageTurn * 34 },
      rightHandStyle: 'grip',
      leftHandTarget: { x: -58 + pageTurn * 66, y: -48 - pageTurn * 26 }, leftHandStyle: 'open',
      leftFootTarget: { x: -40, y: 162 }, rightFootTarget: { x: 44, y: 162 },
    });
  },
  // Seated eating: spoon hand travels plate -> mouth, head meets it, laugh bob.
  eat: (frame: number, seed: number) => {
    const bite = Math.max(0, Math.sin(frame * 0.16 + seed * 2.4)) ** 1.5;
    const laugh = Math.abs(Math.sin(frame * 0.22 + seed));
    return pose(P.idle, {
      torsoLean: 0.18 - bite * 0.06, headRot: 0.24 - bite * 0.26, hipOffsetY: 8 - laugh * 5,
      rightHandTarget: { x: 60 - bite * 34, y: -28 - bite * 54 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -58, y: -24 - laugh * 12 }, leftHandStyle: 'open',
      leftFootTarget: { x: -38, y: 186 }, rightFootTarget: { x: 42, y: 186 },
    });
  },
  serve: (frame: number) => {
    const sweep = Math.sin(frame * 0.14);
    return pose(P.idle, {
      torsoLean: 0.2, headRot: 0.14, hipOffsetY: 5 + Math.abs(sweep) * 4,
      leftHandTarget: { x: -84 + sweep * 26, y: -18 + Math.cos(frame * 0.14) * 16 },
      rightHandTarget: { x: 88 + sweep * 26, y: -24 - Math.cos(frame * 0.14) * 16 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -40, y: 162 }, rightFootTarget: { x: 46, y: 162 },
    });
  },
  pointAt: (frame: number, up = 0, dir: 1 | -1 = 1) => pose(P.idle, {
    torsoLean: 0.05, headRot: -0.05 - up * 0.18,
    rightHandTarget: { x: dir * (122 + Math.sin(frame * 0.2) * 12), y: -20 - up * 82 + Math.sin(frame * 0.2) * 12 },
    rightHandStyle: 'point',
    leftHandTarget: { x: -dir * 74, y: 90 }, leftHandStyle: 'fist',
    leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 44, y: 162 },
  }),
  wave: (frame: number, seed: number) => {
    const w = Math.sin(frame * 0.34 + seed);
    const bounce = Math.abs(Math.sin(frame * 0.2 + seed));
    return pose(P.idle, {
      torsoLean: -0.04, headRot: -0.08 + w * 0.05, hipOffsetY: -bounce * 11,
      rightHandTarget: { x: 104 + w * 26, y: -96 + Math.cos(frame * 0.34 + seed) * 10 }, rightHandStyle: 'wave',
      leftHandTarget: { x: -72, y: 82 - bounce * 16 }, leftHandStyle: 'open',
      leftFootTarget: { x: -38, y: 162 - bounce * 9 }, rightFootTarget: { x: 42, y: 162 },
    });
  },
  cheer: (frame: number, seed: number) => {
    const bounce = Math.abs(Math.sin(frame * 0.24 + seed * 2.3));
    return pose(P.idle, {
      torsoLean: Math.sin(frame * 0.12 + seed) * 0.09, hipOffsetY: -bounce * 22,
      headRot: Math.sin(frame * 0.15 + seed) * 0.12,
      leftHandTarget: { x: -100, y: -92 - bounce * 28 }, rightHandTarget: { x: 100, y: -96 - bounce * 26 },
      leftHandStyle: 'wave', rightHandStyle: 'wave',
      leftFootTarget: { x: -40, y: 162 - bounce * 12 }, rightFootTarget: { x: 44, y: 162 },
    });
  },
  typeWork: (frame: number, tired = 0) => {
    const tapL = Math.max(0, Math.sin(frame * 0.5)) * 9;
    const tapR = Math.max(0, Math.cos(frame * 0.46)) * 9;
    const nod = tired * Math.max(0, Math.sin(frame * 0.09)) ** 3;
    return pose(P.idle, {
      torsoLean: 0.24 + tired * 0.12 + nod * 0.14, headRot: 0.3 + nod * 0.22, hipOffsetY: 10 + tired * 5,
      leftHandTarget: { x: -48, y: -38 - tapL }, rightHandTarget: { x: 52, y: -38 - tapR },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -42, y: 162 }, rightFootTarget: { x: 46, y: 162 },
    });
  },
  // Right grip carries one coin up and OVER the jar mouth, then opens.
  coinDrop: (frame: number, k: number) => {
    const over = easeOutBack(clamp01(k), 1.5);
    return pose(P.idle, {
      torsoLean: 0.12 + over * 0.12, headRot: 0.2 + over * 0.1, hipOffsetY: 4 - over * 4,
      // ball at coin LEFT-edge tangent; coin centre lands over jar mouth
      rightHandTarget: { x: 64 + over * 48, y: 60 - over * 166 + Math.sin(frame * 0.3) * 2 },
      rightHandStyle: 'grip',
      leftHandTarget: { x: -70, y: 86 - over * 14 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 46, y: 162 - over * 5 },
    });
  },
  // Hand hovers protectively over the jar after the drop.
  jarHover: (frame: number, tx = 89, ty = -90) => pose(P.idle, {
    torsoLean: 0.14, headRot: 0.16, hipOffsetY: 4,
    // ball fist tangent to the jar's left wall at rim height (guarding it)
    rightHandTarget: { x: tx + Math.sin(frame * 0.08) * 5, y: ty + Math.cos(frame * 0.1) * 5 },
    rightHandStyle: 'open',
    leftHandTarget: { x: -72, y: 88 }, leftHandStyle: 'fist',
    leftFootTarget: { x: -38, y: 162 }, rightFootTarget: { x: 44, y: 162 },
  }),
};

// ---------- camera: closer, scale-varied, motivated push/pull/track ----------
type CamKey = [V3, V3, number]; // pos, lookAt, fov
const CAM: Record<string, { from: CamKey; mid?: CamKey; to: CamKey }> = {
  hook: { from: [[0.3, 1.12, 2.86], [0, 0.95, 0.8], 44], to: [[0.08, 1.06, 2.62], [0, 0.93, 0.8], 44] },
  dumadaan: { from: [[0.08, 1.06, 2.72], [0, 0.91, 0.8], 45], to: [[-0.14, 1.02, 3.1], [0, 0.88, 0.75], 45] },
  paydayPhone: { from: [[-0.3, 1.04, 3.58], [0.02, 0.86, 0.6], 46], to: [[0.16, 1.0, 3.3], [0.04, 0.86, 0.6], 46] },
  balanceUp: { from: [[0.22, 1.0, 3.18], [0.08, 0.88, 0.65], 46], to: [[0.3, 0.98, 2.96], [0.1, 0.88, 0.65], 46] },
  pinakawalan: { from: [[0.14, 1.0, 3.28], [0.02, 0.86, 0.6], 46], to: [[-0.18, 1.05, 3.86], [0, 0.87, 0.5], 46] },
  expenses1: { // wide enough for door->hero walk, gentle pan with landlord
    from: [[0.14, 1.06, 4.34], [0.12, 0.87, 0.45], 46],
    mid: [[0.02, 1.05, 4.28], [0.02, 0.87, 0.45], 46],
    to: [[0.16, 1.04, 4.3], [0.14, 0.86, 0.45], 46],
  },
  expenses2: { // kapatid in frame left from the start, pan with Nanay
    from: [[0.14, 1.05, 4.34], [0.1, 0.86, 0.45], 46],
    mid: [[0.0, 1.05, 4.28], [0.0, 0.87, 0.45], 46],
    to: [[0.14, 1.03, 4.3], [0.1, 0.85, 0.45], 46],
  },
  drained: { from: [[-0.2, 1.08, 3.72], [0.04, 0.89, 0.5], 46], to: [[0.14, 1.02, 3.38], [0.05, 0.87, 0.55], 46] },
  staring: { from: [[0.12, 0.99, 3.0], [0.04, 0.89, 0.7], 44], to: [[0.04, 0.97, 2.74], [0.03, 0.88, 0.7], 44] },
  minsan: { from: [[0.04, 0.97, 2.86], [0.02, 0.88, 0.7], 44], to: [[-0.16, 1.1, 3.42], [-0.02, 0.9, 0.55], 45] },
  paraKanino: { from: [[-0.34, 1.05, 3.86], [0, 0.87, 0.5], 46], to: [[0.2, 1.0, 3.6], [0.03, 0.86, 0.55], 46] },
  lahat: { from: [[-0.05, 1.09, 4.42], [0, 0.87, 0.45], 46], to: [[0.12, 1.05, 4.2], [0.02, 0.86, 0.5], 46] },
  hindiAyaw: { from: [[-0.2, 1.0, 3.66], [0, 0.86, 0.55], 46], to: [[0.08, 0.98, 3.44], [0.04, 0.85, 0.55], 46] },
  mahal: { from: [[-0.24, 1.05, 4.38], [0.0, 0.86, 0.5], 46], to: [[0.18, 1.02, 4.16], [0.02, 0.85, 0.55], 46] },
  gabingPagod: { from: [[0.26, 1.0, 3.84], [0.02, 0.85, 0.55], 46], to: [[-0.02, 0.97, 3.5], [0, 0.84, 0.6], 46] },
  walangMabili: { from: [[-0.42, 1.05, 4.06], [0.02, 0.9, 0.45], 46], to: [[0.28, 1.01, 3.86], [0.06, 0.88, 0.5], 46] },
  pakinggan: { from: [[0.02, 0.96, 3.82], [0, 0.85, 0.55], 46], to: [[-0.16, 1.06, 3.28], [0, 0.88, 0.6], 45] },
  familyTable: { from: [[-0.28, 1.06, 3.86], [-0.02, 0.8, 0.3], 46], to: [[0.22, 1.02, 3.68], [0.02, 0.79, 0.35], 46] },
  bahayIlaw: { from: [[0.2, 1.02, 4.42], [0.04, 0.98, 0.1], 46], to: [[-0.1, 1.16, 4.78], [0.02, 1.02, 0], 46] },
  kapatidAral: { from: [[-0.22, 1.06, 4.14], [0.02, 0.88, 0.45], 46], to: [[0.1, 1.02, 3.86], [0.04, 0.87, 0.5], 46] },
  nakalimutan: { from: [[0.2, 1.0, 3.62], [-0.04, 0.86, 0.5], 46], to: [[-0.04, 0.97, 3.34], [-0.06, 0.85, 0.55], 46] },
  kasamaKa: { from: [[-0.3, 1.03, 3.98], [-0.02, 0.86, 0.45], 46], to: [[0.2, 1.0, 3.76], [0.02, 0.85, 0.5], 46] },
  magtira: { from: [[0.28, 1.0, 2.92], [0.14, 0.87, 0.65], 45], to: [[0.16, 0.96, 2.68], [0.15, 0.86, 0.65], 45] },
  hindiMakasarili: { from: [[0.02, 0.98, 3.22], [0.04, 0.86, 0.65], 45], to: [[-0.1, 0.96, 3.04], [0.02, 0.85, 0.65], 45] },
  makakapagpatuloy: { from: [[-0.4, 1.05, 4.22], [0.08, 0.9, 0.45], 46], to: [[0.28, 1.08, 4.02], [0.1, 0.92, 0.45], 46] },
  hindiKaAtm: { from: [[0.3, 1.03, 3.88], [0.06, 0.87, 0.45], 46], to: [[-0.1, 1.0, 3.62], [-0.04, 0.86, 0.5], 46] },
  taoKaRin: { from: [[-0.16, 1.1, 4.62], [0, 0.98, 0.25], 46], to: [[0.04, 1.02, 4.02], [0.01, 0.93, 0.35], 46] },
};

function shotAt(frame: number): { id: string; local: number; p: number } {
  for (const s of SHOTS) {
    if (frame >= s.startFrame && frame < s.endFrame) {
      return { id: s.id, local: frame - s.startFrame, p: (frame - s.startFrame) / (s.endFrame - s.startFrame) };
    }
  }
  const last = SHOTS[SHOTS.length - 1];
  return { id: last.id, local: frame - last.startFrame, p: 1 };
}

const lerpKey = (a: CamKey, b: CamKey, e: number): CamKey => [
  [lerp(a[0][0], b[0][0], e), lerp(a[0][1], b[0][1], e), lerp(a[0][2], b[0][2], e)],
  [lerp(a[1][0], b[1][0], e), lerp(a[1][1], b[1][1], e), lerp(a[1][2], b[1][2], e)],
  lerp(a[2], b[2], e),
];

function cameraAt(frame: number): CameraShotState {
  const { id, p } = shotAt(frame);
  const c = CAM[id];
  const e = smoothstep(clamp01(p)) * 0.92 + p * 0.08;
  const key = c.mid
    ? (e < 0.5 ? lerpKey(c.from, c.mid, smoothstep(e * 2)) : lerpKey(c.mid, c.to, smoothstep((e - 0.5) * 2)))
    : lerpKey(c.from, c.to, e);
  const driftX = Math.sin(frame * 0.021) * 0.012;
  const driftY = Math.cos(frame * 0.017) * 0.009;
  return { pos: [key[0][0] + driftX, key[0][1] + driftY, key[0][2]], lookAt: key[1], fov: key[2] };
}

/** Screen-space dark grade + glow key (characters are unlit canvas planes).
 *  Pass 4: ONE continuous keyframe track over time — dark/glow/position/
 *  colour all smoothstep between keys, so light never jumps at a cut. */
type GradeKey = [number, number, number, number, number, [number, number, number]];
const GRADE_KEYS: GradeKey[] = [
  // t, dark, glowAmt, gx, gy, glowRGB
  [0, 0.34, 0.16, 50, 44, [255, 207, 92]],
  [2.57, 0.3, 0.13, 50, 44, [255, 207, 92]],
  [5.77, 0.16, 0.13, 58, 43, [200, 220, 190]],
  [7.2, 0.07, 0.14, 62, 42, [159, 216, 210]],
  [11.13, 0.05, 0.1, 60, 42, [190, 220, 205]],
  [13.87, 0.05, 0.07, 54, 42, [255, 233, 201]],
  [16.53, 0.06, 0.07, 54, 42, [255, 233, 201]],
  [19.2, 0.12, 0.1, 58, 42, [210, 220, 200]],
  [20.8, 0.22, 0.12, 60, 42, [159, 216, 210]],
  [22.23, 0.34, 0.2, 63, 40, [159, 216, 210]],
  [24.6, 0.68, 0.3, 63, 40, [159, 216, 210]],
  [25.94, 0.62, 0.24, 62, 40, [200, 215, 190]],
  [27.0, 0.44, 0.18, 58, 41, [255, 217, 138]],
  [27.78, 0.3, 0.12, 54, 42, [188, 212, 232]],
  [29.5, 0.14, 0.08, 52, 42, [210, 222, 225]],
  [30.3, 0.1, 0.08, 50, 42, [255, 233, 201]],
  [33.63, 0.06, 0.1, 50, 42, [255, 233, 201]],
  [36.33, 0.02, 0.13, 50, 42, [255, 217, 138]],
  [39.23, 0.16, 0.1, 42, 38, [220, 205, 180]],
  [40.5, 0.62, 0.16, 26, 31, [143, 168, 216]],
  [41.67, 0.58, 0.16, 34, 33, [180, 190, 200]],
  [42.72, 0.4, 0.18, 58, 36, [255, 207, 138]],
  [44.17, 0.5, 0.12, 50, 40, [220, 210, 180]],
  [45.46, 0.2, 0.2, 50, 42, [255, 217, 138]],
  [47.0, 0.04, 0.22, 50, 42, [255, 217, 138]],
  [51.0, 0.02, 0.13, 50, 42, [255, 217, 138]],
  [52.1, 0.1, 0.16, 50, 40, [255, 207, 138]],
  [53.67, 0.06, 0.1, 52, 41, [255, 233, 201]],
  [56.96, 0.22, 0.13, 62, 39, [207, 228, 226]],
  [59.52, 0.08, 0.13, 54, 41, [255, 217, 138]],
  [62.27, 0.04, 0.12, 56, 41, [255, 217, 138]],
  [65.27, 0.04, 0.12, 56, 41, [255, 217, 138]],
  [67.17, 0.2, 0.1, 62, 38, [255, 214, 150]],
  [68.66, 0.3, 0.1, 66, 36, [255, 207, 120]],
  [69.9, 0.12, 0.18, 70, 35, [255, 207, 120]],
  [70.8, 0.06, 0.16, 68, 36, [255, 214, 150]],
  [72.14, 0.1, 0.18, 70, 35, [255, 207, 120]],
  [74.0, 0.02, 0.2, 72, 34, [255, 207, 120]],
  [75.57, 0, 0.2, 72, 34, [255, 207, 120]],
];
function gradeAt(frame: number, t: number): { dark: number; gx: number; gy: number; glow: string; glowAmt: number } {
  void frame;
  let a = GRADE_KEYS[0];
  let b = GRADE_KEYS[GRADE_KEYS.length - 1];
  for (let i = 1; i < GRADE_KEYS.length; i++) {
    if (t < GRADE_KEYS[i][0]) { a = GRADE_KEYS[i - 1]; b = GRADE_KEYS[i]; break; }
    a = GRADE_KEYS[i]; b = GRADE_KEYS[i];
  }
  const e = seg(t, a[0], Math.max(a[0] + 0.001, b[0]));
  const rgb = a[5].map((v, i) => Math.round(lerp(v, b[5][i], e)));
  return {
    dark: lerp(a[1], b[1], e), glowAmt: lerp(a[2], b[2], e),
    gx: lerp(a[3], b[3], e), gy: lerp(a[4], b[4], e),
    glow: rgb.join(','),
  };
}

/** Continuous world light tracks (pass 4): smoothstep between time keys so
 *  room/street/house light, bulb, food and sun ramp across cuts. */
function trackAt(keys: Array<[number, number]>, t: number): number {
  let a = keys[0]; let b = keys[keys.length - 1];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) { a = keys[i - 1]; b = keys[i]; break; }
    a = keys[i]; b = keys[i];
  }
  return lerp(a[1], b[1], seg(t, a[0], Math.max(a[0] + 0.001, b[0])));
}

type Arch = React.ComponentProps<typeof StickmanCharacter>['archetype'];

/** Coin arcing from A to B with a soft trail; p 0..1 (hidden outside). */
const FlyingCoin: React.FC<{ a: V3; b: V3; p: number; frame: number; scale?: number; arc?: number }> =
  ({ a, b, p, frame, scale = 0.85, arc = 0.42 }) => {
    if (p <= 0 || p >= 1) return null;
    const e = p * p * (3 - 2 * p);
    const pos: V3 = [
      lerp(a[0], b[0], e),
      lerp(a[1], b[1], e) + Math.sin(p * Math.PI) * arc,
      lerp(a[2], b[2], e),
    ];
    const s = scale * (0.55 + 0.45 * Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.5));
    return (
      <>
        <Coin position={pos} scale={s} glow={0.8} spin={frame * 0.32} />
      </>
    );
  };

/** Coins slipping through the hero's open hands, in two columns clear of the face. */
const FallingCoins: React.FC<{ frame: number; center: V3; count?: number; spread?: number; top?: number; bottom?: number; speed?: number }> =
  ({ frame, center, count = 14, spread = 0.34, top = 1.85, bottom = 0.2, speed = 0.011 }) => (
    <>
      {Array.from({ length: count }, (_, i) => {
        const ph = ((frame * speed * (0.8 + (i % 5) * 0.13) + i / count) % 1);
        const side = i % 2 === 0 ? -1 : 1;
        const x = center[0] + side * (0.31 + Math.abs(Math.sin(i * 2.39)) * spread)
          + Math.sin(frame * 0.05 + i * 1.7) * 0.025;
        const y = lerp(top, bottom, ph * ph * 0.55 + ph * 0.45);
        const s = 0.55 + (i % 4) * 0.11;
        const fade = Math.min(1, ph * 6) * Math.min(1, (1 - ph) * 5);
        if (fade <= 0.03) return null;
        return (
          <Coin key={i} position={[x, y, center[2] + Math.cos(i * 1.91) * 0.12]}
            scale={s * (0.5 + 0.5 * fade)} glow={0.75} spin={frame * 0.24 + i * 1.3} />
        );
      })}
    </>
  );

/** Rising glow motes REMOVED pass 4 (critic: remaining bokeh). No-op. */
const RisingGlow: React.FC<{ frame: number; center: V3; count?: number; spread?: number }> = () => null;

const SceneContent: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  const B = BEATS;
  const cam = cameraAt(frame);
  const camYaw = cameraYawFromState(cam);
  const { id: shot } = shotAt(frame);

  const chr = (
    key: string, archetype: Arch, pos: V3, pPose: CharacterPoseState,
    expr: ExpressionName | FaceParams, height = 1.68, flip: 1 | -1 = 1,
    opts: {
      hairGrey?: number; mustache?: boolean; amp?: number; seedOff?: number;
      heldProp?: React.ReactNode; gripHand?: 'left' | 'right' | 'both';
      gripRadius?: number; gripOffset?: [number, number, number]; gripRotation?: [number, number, number];
      gripFingerOffsetX?: number; gripReach?: number; gripThumbBehind?: boolean; gripBallSpread?: number;
    } = {},
  ) => {
    let hash = 7;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) % 997;
    const seed = hash + (opts.seedOff ?? 0);
    return (
      <React.Fragment key={key}>
        <mesh position={[pos[0], 0.014, pos[2] + 0.27]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[0.3, 24]} />
          <meshBasicMaterial color="#1a2418" transparent opacity={0.36} depthWrite={false} />
        </mesh>
        <StickmanCharacter
          frame={frame} seed={seed} position={[pos[0], pos[1], pos[2] + 0.25]} cameraYaw={camYaw}
          view="three_quarter" flip={flip} archetype={archetype}
          pose={alive(pPose, frame + seed * 3, seed, opts.amp ?? (0.85 + (hash % 5) * 0.12))}
          expression={expr} hatOn={false} height={height * 1.12} renderOrder={6} shadow={true}
          hairGrey={opts.hairGrey} mustache={opts.mustache} phase={hash % 11}
          heldProp={opts.heldProp} gripHand={opts.gripHand} gripRadius={opts.gripRadius}
          gripOffset={opts.gripOffset} gripRotation={opts.gripRotation}
          gripFingerOffsetX={opts.gripFingerOffsetX} gripReach={opts.gripReach}
          gripThumbBehind={opts.gripThumbBehind} gripBallSpread={opts.gripBallSpread}
          gripBallRadius={23 * (height * 1.12) / 768}
        />
      </React.Fragment>
    );
  };

  const heroExpr = exprTrack([
    [0, 'happy'], [B.dumadaan, 'curious'], [B.arawSahod, 'happy'], [B.pumasokPera, 'proud'],
    [B.tapos, 'nervous_smile'], [B.renta, 'wary'], [B.kuryente, WINCE], [B.tubig, 'disappointed'],
    [B.padala, 'nervous_smile'], [B.tuition, WINCE], [B.halosUbos, 'disappointed'],
    [B.nakatingin, 'resigned'], [B.paraKanino, 'confused'], [B.bakitLahat, 'disappointed'],
    [B.hindiAyaw, 'nervous_smile'], [B.mahalMoSila, 'happy'], [B.gabingPagod, 'resigned'],
    [B.walangMabili, 'disappointed'], [B.pakinggan, 'curious'], [B.hindiNawawala, 'relieved_laughter'],
    [B.napupunta, 'happy'], [B.nakalimutan, 'confused'], [B.kasamaKaRin, 'happy'],
    [B.magtira, 'proud'], [B.hindiMakasarili, 'happy'], [B.makakapagpatuloy, 'proud'],
    [B.hindiKaAtm, 'happy'], [B.taoKaRin, 'happy'],
  ], t);
  const heroFace = faceVar(heroExpr, 'hero');
  const nanay = { hairGrey: 0.92 };
  // Cast scale, consistent everywhere: hero 1.68, Nanay 1.5, kapatid 1.32, landlord 1.66.
  const HERO = 1.68; const NANAY = 1.5; const KAPATID = 1.32;

  // --- Grip presets (pass 4): ball fist = IK hand end, TANGENT to prop edge.
  // Ball radius = canvas fist 23px: hero .056, Nanay .050, landlord .056,
  // kapatid .044. gripOffset = prop centre - ball; gripFingerOffsetX cancels
  // the engine ball offset (palmSide*radius*0.55) so ball lands on the hand.
  const phone = (balance: number, bar: number, glow = 0.75) => (
    <PhoneProp balance={balance} bar={bar} glow={glow} scale={0.78} />
  );
  // Phone half-width .0975 + ball .056 = tangent .154; ball on RIGHT edge.
  const phoneGrip = {
    gripHand: 'right' as const, gripRadius: 0.048,
    gripOffset: [-0.156, 0, 0.01] as [number, number, number],
    gripRotation: [0, 0, 0] as [number, number, number],
    gripFingerOffsetX: 0.182, gripReach: 0.3, gripThumbBehind: true,
  };
  // Envelope half-width .189 + ball .056 = tangent .245; giver ball on LEFT
  // edge, slightly below centre (oy .05) so recipient's left ball (stacked
  // +0.033) doesn't exactly coincide with the giver fist at contact.
  const envelopeGrip = (label: string, glow = 0.65) => ({
    gripHand: 'right' as const, gripRadius: 0.055,
    gripOffset: [0.247, 0.05, 0.01] as [number, number, number],
    gripRotation: [0, 0, 0] as [number, number, number],
    gripFingerOffsetX: -0.217, gripReach: 0.4, gripThumbBehind: true,
    heldProp: <EnvelopeProp label={label} scale={0.86} glow={glow} />,
  });
  // Recipient two-hand take: balls tangent at BOTH side edges
  // (spread = .189 + recipient ball radius), prop centre = hand mean.
  const envelopeTake = (label: string, glow: number, spread: number) => ({
    gripHand: 'both' as const, gripRadius: 0.06,
    gripOffset: [0, 0, 0.01] as [number, number, number],
    gripRotation: [0, 0, 0] as [number, number, number],
    gripReach: 0.3, gripBallSpread: spread,
    heldProp: <EnvelopeProp label={label} scale={0.86} glow={glow} />,
  });

  // Scene + world state per shot. Light/bulb/food/sun come from continuous
  // time tracks (pass 4) so they ramp across cuts, never jump per shot.
  let scene: SahodSceneId = 'room';
  const state: SahodWorldState = {};
  state.light = trackAt([[0, 0.34], [2.57, 0.36], [5.77, 0.55], [7.2, 0.85],
    [11.13, 0.84], [13.87, 0.82], [16.53, 0.82], [19.2, 0.66], [20.8, 0.56],
    [22.23, 0.3], [24.6, 0.1], [25.94, 0.14], [27.0, 0.3], [27.78, 0.62],
    [29.5, 0.68], [30.3, 0.76], [33.63, 0.8], [36.33, 0.95], [39.23, 0.55],
    [40.5, 0.1], [41.67, 0.16], [42.72, 0.3], [44.17, 0.16], [45.46, 0.55],
    [47.0, 0.95], [51.0, 0.95], [53.67, 0.88], [56.96, 0.52], [59.52, 0.92],
    [62.27, 0.9], [65.27, 0.9], [67.17, 0.5], [75.57, 0.95]], t);
  state.bulb = trackAt([[0, 0.14], [5.77, 0.3], [7.2, 0.75], [13.87, 0.35],
    [14.76, 0.14], [15.21, 0.95], [16.53, 0.95], [19.2, 0.72], [22.23, 0.25],
    [24.6, 0], [27.78, 0.3], [30.3, 0.8], [36.33, 1], [39.23, 0.45],
    [40.5, 0], [44.17, 0.05], [45.46, 0.55], [47.0, 1], [51.0, 1],
    [56.96, 0.45], [59.52, 1], [67.17, 0.95]], t);
  state.food = trackAt([[0, 0], [33.63, 0.1], [36.33, 0.55], [39.23, 0.35],
    [41.67, 0.15], [47.0, 0.55], [48.4, 1], [51.0, 0.85], [56.96, 0.7],
    [59.52, 0.9], [62.27, 0.5], [67.17, 0.3]], t);
  state.sun = trackAt([[0, 0], [41.67, 0], [44.17, 0.06], [51.38, 0.14],
    [53.67, 0.3], [67.17, 0.08], [68.66, 0.3], [69.9, 0.72], [70.8, 0.85],
    [72.14, 0.55], [74.0, 0.92], [75.57, 1]], t);
  state.fan = true;
  if (shot === 'paraKanino') { scene = 'work'; state.jeepX = lerp(-1.6, 1.7, seg(t, B.paraKanino - 0.4, B.nagtatrabaho + 1.1)); }
  else if (shot === 'gabingPagod') { state.bed = true; }
  else if (shot === 'walangMabili') { scene = 'street'; state.jeepX = lerp(-2.8, 2.9, seg(t, B.walangMabili - 0.3, B.paraSaSarili + 1.2)); }
  else if (shot === 'bahayIlaw') {
    scene = 'house';
    state.windowsLit = seg(t, B.bahayIlaw + 0.15, B.dahilSayo1 + 0.75) * 3.2;
  } else if (shot === 'kapatidAral') { scene = 'school'; }
  else if (shot === 'nakalimutan') { state.mirror = true; state.emptyChair = true; }
  else if (shot === 'kasamaKa') { state.mirror = true; }
  else if (shot === 'makakapagpatuloy') {
    scene = 'street'; state.sky = 'sunrise';
    state.jeepX = lerp(-2.9, 3.0, seg(t, B.makakapagpatuloy - 0.4, B.bukas + 0.9));
  } else if (shot === 'hindiKaAtm') {
    scene = 'atm'; state.atmCrack = seg(t, B.hindiKaAtm + 0.3, B.hindiKaAtm + 1.1);
  } else if (shot === 'taoKaRin') {
    scene = 'house'; state.windowsLit = 3.2;
  }
  if (shot === 'expenses1') state.faucet = seg(t, B.tubig, B.tubig + 0.4);
  if (shot === 'drained') state.clockH = 0.6 + seg(t, B.walaPangOras, B.halosUbos + 0.5) * Math.PI * 2;

  return (
    <>
      <CameraSync cam={cam} />
      <SahodWorld scene={scene} frame={frame} state={state}>
        {/* 1-2 HOOK ECU: hands + coins fill frame, face above, coins clear of face */}
        {(shot === 'hook' || shot === 'dumadaan') && (
          <>
            <FallingCoins frame={frame} center={[0, 0, 0.8]}
              count={shot === 'hook' ? 14 : 9} spread={0.13}
              top={1.78} bottom={0.26} speed={shot === 'hook' ? 0.012 : 0.008} />
            {chr('heroHook', 'marco', [0, 0, 0.55],
              shot === 'hook'
                ? blend(poses.catchCoins(frame), poses.openPalms(frame), seg(t, 1.1, 2.1))
                : blend(poses.openPalms(frame), poses.openPalms(frame, 1), seg(t, B.dumadaan, B.kamayMo + 0.35)),
              shot === 'hook' ? HOOK_FACE : heroFace, 1.72, 1, { amp: 1.05 })}
            {shot === 'dumadaan' && (
              <Coin position={[0.27, lerp(0.9, 0.09, seg(t, B.dumadaan + 0.5, B.kamayMo + 0.45) ** 2), 1.02]}
                scale={0.8} glow={0.8} spin={frame * 0.3} />
            )}
            <CoinPile position={[-0.33, 0.02, 0.84]} count={5} scale={0.58} glow={0.45} />
            <CoinPile position={[0.34, 0.02, 0.82]} count={4} scale={0.54} glow={0.4} />
          </>
        )}

        {/* 3 PAYDAY: phone lifted in grip, tap to open */}
        {shot === 'paydayPhone' && (
          <>
            {chr('heroPayday', 'marco', [-0.05, 0, 0.5],
              blend(poses.phoneRaise(frame, seg(t, B.arawSahod, B.binuksan + 0.35)),
                poses.phoneHold(frame, seg(t, B.cellphone - 0.2, B.cellphone + 0.3)), seg(t, B.binuksan + 0.2, B.cellphone)),
              heroFace, HERO, 1, { ...phoneGrip, heldProp: phone(Math.round(seg(t, B.cellphone, B.cellphone + 0.6) * 4200), seg(t, B.cellphone, B.cellphone + 0.6) * 0.3) })}
            <RisingGlow frame={frame} center={[0.28, 0.55, 0.85]} count={10} spread={0.38} />
          </>
        )}

        {/* 4 BALANCE UP: number counts up, coins stack beside him */}
        {shot === 'balanceUp' && (
          <>
            {chr('heroBalance', 'marco', [-0.14, 0, 0.52], poses.phoneHold(frame, 0.35),
              heroFace, HERO, 1, {
                ...phoneGrip,
                heldProp: phone(Math.round(4200 + seg(t, B.nakita + 0.1, B.pumasokPera + 0.85) * 11050),
                  0.3 + seg(t, B.nakita + 0.1, B.pumasokPera + 0.85) * 0.7, 0.9),
              })}
            <CoinPile position={[0.44, 0.7, 0.04]} count={2 + seg(t, B.pumasokPera, B.pumasokPera + 0.9) * 11} glow={0.75} />
            <FlyingCoin a={[0.16, 1.02, 0.85]} b={[0.44, 0.92, 0.12]} p={seg(t, B.pumasokPera + 0.15, B.pumasokPera + 0.85)} frame={frame} />
            <RisingGlow frame={frame} center={[0.3, 0.6, 0.7]} count={12} spread={0.42} />
          </>
        )}

        {/* 5 PINAKAWALAN: tap send, first coins lift off the stack */}
        {shot === 'pinakawalan' && (
          <>
            {chr('heroRelease', 'marco', [-0.16, 0, 0.52],
              poses.phoneHold(frame, seg(t, B.isaIsa - 0.2, B.pinakawalan + 0.3), seg(t, B.pinakawalan, B.pinakawalan + 0.7) * 0.5),
              heroFace, HERO, 1, {
                ...phoneGrip,
                heldProp: phone(Math.round(15250 - seg(t, B.pinakawalan, B.pinakawalan + 0.9) * 4200),
                  1 - seg(t, B.pinakawalan, B.pinakawalan + 0.9) * 0.3),
              })}
            <CoinPile position={[0.44, 0.7, 0.04]} count={13 - seg(t, B.isaIsa, B.pinakawalan + 0.9) * 6} glow={0.7} />
            {[0, 1, 2].map((i) => (
              <FlyingCoin key={i} a={[0.44, 0.95, 0.12]} b={[0.95 - i * 0.85, 1.72 - i * 0.12, -0.7]}
                p={seg(t, B.isaIsa + 0.25 + i * 0.32, B.pinakawalan + 0.55 + i * 0.32)} frame={frame + i * 9} scale={0.75} />
            ))}
          </>
        )}

        {/* 6 EXPENSES 1: landlord walks in from the door (in frame), hero
            raises RENTA from his side and extends it; recipient hands land
            on the envelope side edges at the extension point (prop centres
            coincide at swap: hero -0.32 + hand .307 + offset .247 = .234;
            landlord .50 - anchor .266 = .234), envelope eases to his chest
            as hero releases+recoils, landlord carries it back to the door
            and stays visible holding it; bulb lights, water runs. */}
        {shot === 'expenses1' && (() => {
          const take = B.renta + 0.42; // 14.30 hands contact / swap
          const settle = seg(t, take, take + 0.62);
          const enterK = seg(t, B.renta - 0.72, take - 0.08);
          const exitK = seg(t, take + 0.85, B.tubig + 0.3);
          const lordX = exitK > 0 ? lerp(0.5, 0.84, exitK) : lerp(0.84, 0.5, enterK);
          return (
            <>
              {chr('landlord', 'tatay', [lordX, 0, 0.2],
                t < take
                  ? blend(poses.carryWalk(frame, 3, 101, 38), poses.takeReach(frame, 3, seg(t, take - 0.34, take), 101, 92, 4, 30), enterK)
                  : exitK > 0.02
                    ? blend(poses.takeTwoHands(frame, 3, 0.6, 101, 30), poses.carryWalk(frame, 3, 101, 38), seg(t, take + 0.85, take + 1.15))
                    : blend(poses.takeReach(frame, 3, 1 - settle, 101, 92, 4, 30), poses.takeTwoHands(frame, 3, settle * 0.7, 101, 30), settle),
                faceVar(t < take ? 'curious' : 'happy', 'landlord'), 1.66, -1,
                { seedOff: 41, mustache: true, amp: 0.4,
                  ...(t >= take ? envelopeTake('RENTA', 0.55, 0.245) : {}) })}
              {chr('heroRent', 'marco', [-0.32, 0, 0.52],
                t < take + 0.16
                  ? poses.giveEnvelope(frame, seg(t, B.renta - 0.3, take - 0.04))
                  : t < B.tubig - 0.15
                    ? blend(poses.recoil(frame, seg(t, take + 0.16, take + 0.72)),
                        poses.pointAt(frame, 1), seg(t, B.kuryente - 0.05, B.kuryente + 0.45))
                    : blend(poses.pointAt(frame, 1), poses.pointAt(frame, 0, -1), seg(t, B.tubig - 0.15, B.tubig + 0.35)),
                { ...heroFace, pupilX: t < B.kuryente ? 0.55 : -0.2, pupilY: t < B.kuryente ? 0.1 : -0.55 },
                HERO, 1, { amp: 0.4, ...(t < take ? envelopeGrip('RENTA', 0.6) : {}) })}
              <FlyingCoin a={[0.05, 0.8, 0.8]} b={[-0.74, 1.98, -0.3]} p={seg(t, B.kuryente + 0.05, B.kuryente + 0.65)} frame={frame} arc={0.3} />
              <FlyingCoin a={[-0.2, 0.78, 0.8]} b={[-1.06, 1.1, -0.85]} p={seg(t, B.tubig + 0.05, B.tubig + 0.65)} frame={frame + 7} arc={0.25} />
            </>
          );
        })()}

        {/* 7 EXPENSES 2: kapatid in frame at the books from the start (no
            edge-slice entry); Nanay walks in from the door for PADALA
            (prop centres coincide at swap: hero -0.30 + hand .272 + offset
            .247 = .219; Nanay .44 - anchor .221 = .219; reach handY -31
            matches giver envelope height), carries it back to the door and
            stays visible; tuition coin arcs LOW to the books, clear of faces. */}
        {shot === 'expenses2' && (() => {
          const take = B.padala + 0.48; // 17.00 hands contact / swap
          const settle = seg(t, take, take + 0.62);
          const enterK = seg(t, B.padala - 0.55, take - 0.08);
          const exitK = seg(t, take + 0.9, B.kapatidMo + 0.55);
          const nanayX = exitK > 0 ? lerp(0.44, 0.84, exitK) : lerp(0.84, 0.44, enterK);
          return (
            <>
              {chr('kapatidTuition', 'coworker_c', [-0.58, 0, 0.3],
                t < B.tuition + 0.35 ? poses.clasp(frame, 5)
                  : blend(poses.receive(frame, 5, 0.8), poses.cheer(frame, 5), seg(t, B.kapatidMo, B.kapatidMo + 0.55)),
                faceVar(t < B.tuition ? 'curious' : 'happy', 'kapatid'), KAPATID, 1, { seedOff: 67 })}
              <BookStack position={[-0.58, 0.02, 0.8]} count={2 + Math.round(seg(t, B.tuition + 0.4, B.kapatidMo + 0.4) * 2)} scale={0.92} />
              {chr('nanayPadala', 'marites', [nanayX, 0, 0.22],
                t < take
                  ? blend(poses.carryWalk(frame, 2, 109, 38), poses.takeReach(frame, 2, seg(t, take - 0.34, take), 109, 82, -31, 30), enterK)
                  : exitK > 0.02
                    ? blend(poses.takeTwoHands(frame, 2, 0.55, 109, 30), poses.carryWalk(frame, 2, 109, 38), seg(t, take + 0.9, take + 1.2))
                    : blend(poses.takeReach(frame, 2, 1 - settle, 109, 82, -31, 30), poses.takeTwoHands(frame, 2, settle * 0.65, 109, 30), settle),
                faceVar(t < take ? 'curious' : 'happy', 'nanay'), NANAY, -1,
                { ...nanay, seedOff: 23, amp: 0.4,
                  ...(t >= take ? envelopeTake('PADALA', 0.7, 0.239) : {}) })}
              {chr('heroPadala', 'marco', [-0.3, 0, 0.55],
                t < take + 0.16
                  ? pose(poses.giveEnvelope(frame, seg(t, B.padala - 0.35, take - 0.04)),
                      { rightHandTarget: { x: 62 + easeOutBack(clamp01(seg(t, B.padala - 0.35, take - 0.04)), 1.6) * 34, y: 96 - easeOutBack(clamp01(seg(t, B.padala - 0.35, take - 0.04)), 1.6) * 66 } })
                  : t < B.tuition + 0.1
                    ? blend(pose(poses.giveEnvelope(frame, 1), { rightHandTarget: { x: 96, y: 30 } }),
                        poses.recoil(frame, seg(t, take + 0.16, take + 0.72)), seg(t, take + 0.16, take + 0.4))
                    : blend(poses.recoil(frame, 1), poses.pointAt(frame, 0, -1), seg(t, B.tuition + 0.1, B.tuition + 0.55)),
                { ...heroFace, pupilX: t < B.tuition ? 0.55 : -0.6, pupilY: 0.12 },
                HERO, 1, { amp: 0.4, ...(t < take ? envelopeGrip('PADALA', 0.7) : {}) })}
              <FlyingCoin a={[-0.05, 0.72, 0.85]} b={[-0.58, 0.34, 0.8]} p={seg(t, B.tuition + 0.1, B.tuition + 0.75)} frame={frame} arc={0.12} />
            </>
          );
        })()}

        {/* 8 DRAINED: clock spins an hour, stack collapses, balance drains */}
        {shot === 'drained' && (
          <>
            {chr('heroDrained', 'marco', [-0.18, 0, 0.52],
              poses.phoneHold(frame, 0.25, seg(t, B.halosUbos - 0.3, B.halosUbos + 0.6)),
              heroFace, HERO, 1, {
                ...phoneGrip,
                heldProp: phone(Math.round(6800 - seg(t, B.walaPangOras + 0.2, B.halosUbos + 0.55) * 6653),
                  0.48 - seg(t, B.walaPangOras + 0.2, B.halosUbos + 0.55) * 0.44, 0.55),
              })}
            <CoinPile position={[0.46, 0.7, 0.04]} count={8 - seg(t, B.walaPangOras + 0.2, B.halosUbos + 0.5) * 6.5} glow={0.5} />
            {[0, 1, 2, 3].map((i) => (
              <FlyingCoin key={i} a={[0.46, 0.9, 0.12]} b={[0.9 - i * 0.55, 1.86, -0.8]}
                p={seg(t, B.walaPangOras + 0.35 + i * 0.3, B.halosUbos + 0.3 + i * 0.3)} frame={frame + i * 11} scale={0.7} />
            ))}
          </>
        )}

        {/* 9-10 STARING / MINSAN: dark doubt-hold CU, phone-glow key, bulb off;
            grin drains, shoulders sink; then a look up */}
        {(shot === 'staring' || shot === 'minsan') && (
          <>
            {chr('heroStare', 'marco', [-0.04, 0, 0.55],
              shot === 'staring'
                ? poses.phoneHold(frame, 0.08, 0.35 + seg(t, B.natitirangNumero, B.screen + 0.55) * 0.65)
                : blend(poses.phoneHold(frame, 0.05, 1),
                    pose(poses.phoneHold(frame, 0, 0.55), { headRot: -0.2, torsoLean: 0.02 }),
                    seg(t, B.minsan + 0.35, B.minsan + 1.35)),
              heroFace, 1.74, 1, {
                ...phoneGrip, amp: 0.55,
                heldProp: phone(147, 0.035, shot === 'staring' ? 1 : 0.6),
              })}
            <CoinPile position={[0.52, 0.7, 0.04]} count={2} glow={0.3} />
          </>
        )}

        {/* 11 PARA KANINO: tired at work desk, jeepney passing the blinds */}
        {shot === 'paraKanino' && (
          <>
            {chr('heroWork', 'marco', [0.1, 0, 0.28],
              t < B.nagtatrabaho
                ? poses.typeWork(frame, 0.65)
                : blend(poses.typeWork(frame, 0.65), poses.slump(frame, seg(t, B.nagtatrabaho + 0.3, B.nagtatrabaho + 0.9)), seg(t, B.nagtatrabaho, B.nagtatrabaho + 0.8)),
              heroFace, HERO, 1)}
            <PhoneProp position={[0.8, 0.76, 0.04]} rotation={[-Math.PI / 2.25, 0, 0.3]} scale={0.68} balance={147} bar={0.035} glow={0.3} />
          </>
        )}

        {/* 12 LAHAT MAY NATATANGGAP: parcels gripped in recipients' two hands,
            hero empty-handed between them, faces clear */}
        {shot === 'lahat' && (
          <>
            {chr('nanayLahat', 'marites', [-0.54, 0, 0.2],
              poses.takeTwoHands(frame, 2, seg(t, B.mayNatatanggap, B.mayNatatanggap + 0.7), 86, 48),
              faceVar('happy', 'nanay'), NANAY, 1, {
                ...nanay, seedOff: 23, gripHand: 'both', gripRadius: 0.06, gripReach: 0.3, gripBallSpread: 0.189,
                gripOffset: [0, 0, 0.01],
                heldProp: <ParcelProp scale={0.82} glow={0.55} />,
              })}
            {chr('kapatidLahat', 'coworker_c', [0.54, 0, 0.24],
              poses.takeTwoHands(frame, 5, seg(t, B.mayNatatanggap + 0.35, B.mayNatatanggap + 1.05), 92, 48),
              faceVar('happy', 'kapatid'), KAPATID, -1, {
                seedOff: 67, gripHand: 'both', gripRadius: 0.06, gripReach: 0.3, gripBallSpread: 0.177,
                gripOffset: [0, 0, 0.01],
                heldProp: <ParcelProp scale={0.78} color="#2e6f6a" glow={0.55} />,
              })}
            {chr('heroLahat', 'marco', [0, 0, 0.62],
              blend(poses.openPalms(frame, 0.4), poses.shrugEmpty(frame, 1), seg(t, B.malibanSaAkin - 0.25, B.malibanSaAkin + 0.55)),
              heroFace, HERO, 1)}
            <FlyingCoin a={[0, 0.78, 0.9]} b={[-0.54, 0.72, 0.55]} p={seg(t, B.bakitLahat + 0.5, B.mayNatatanggap + 0.15)} frame={frame} arc={0.18} />
            <FlyingCoin a={[0, 0.78, 0.9]} b={[0.54, 0.7, 0.6]} p={seg(t, B.mayNatatanggap + 0.1, B.mayNatatanggap + 0.8)} frame={frame + 9} arc={0.18} />
          </>
        )}

        {/* 13 HINDI AYAW TUMULONG: SAHOD envelope visible in hero's hand
            LOW at his side from the first frame (no pop-in), head-shake,
            then raise/pull-out and extend; Nanay hands land on side edges
            (prop centres coincide: hero -0.28+.306+.247=.273, Nanay
            .48-.205=.275), eases to her chest, hero recoils to chest hand. */}
        {shot === 'hindiAyaw' && (() => {
          const give = B.ayawTumulong + 0.15; // 35.25 raise begins
          const take = give + 0.62; // 35.87 hands contact / swap
          const settle = seg(t, take, take + 0.55);
          return (
            <>
              {chr('nanayAyaw', 'marites', [0.48, 0, 0.26],
                t < give ? poses.clasp(frame, 2)
                  : t < take ? blend(poses.clasp(frame, 2), poses.takeReach(frame, 2, seg(t, take - 0.34, take), 109, 74, -31, 30), seg(t, give, take - 0.2))
                    : blend(poses.takeReach(frame, 2, 1 - settle, 109, 74, -31, 30), poses.takeTwoHands(frame, 2, settle * 0.6, 109, 30), settle),
                faceVar('happy', 'nanay'), NANAY, -1,
                { ...nanay, seedOff: 23, amp: 0.4,
                  ...(t >= take ? envelopeTake('SAHOD', 0.55, 0.239) : {}) })}
              {chr('heroAyaw', 'marco', [-0.28, 0, 0.55],
                t < give
                  ? pose(poses.headShake(frame, 0.85), { rightHandTarget: { x: 62, y: 96 }, rightHandStyle: 'grip' })
                  : t < take + 0.14
                    ? blend(pose(poses.headShake(frame, 0.3), { rightHandTarget: { x: 62, y: 96 }, rightHandStyle: 'grip' }),
                        poses.giveEnvelope(frame, seg(t, give, take - 0.05)), seg(t, give - 0.05, give + 0.3))
                    : blend(poses.recoil(frame, seg(t, take + 0.14, take + 0.62)), poses.chestHand(frame), seg(t, take + 0.4, B.mahalMoSila)),
                heroFace, HERO, 1, { amp: 0.4, ...(t < take ? envelopeGrip('SAHOD', 0.55) : {}) })}
            </>
          );
        })()}

        {/* 14 MAHAL MO SILA: side hug, faces separated, kapatid joins;
            Nanay keeps the SAHOD envelope visible the whole hug, clutched
            at her waist with one ball fist tangent to its bottom edge,
            other arm hugging hero. Envelope never vanishes. */}
        {shot === 'mahal' && (
          <>
            {chr('kapatidMahal', 'coworker_c', [0.66, 0, 0.36],
              blend(poses.wave(frame, 5), poses.hug(frame, 5), seg(t, B.mahalMoSila + 0.6, B.kayaGinagawa + 0.3)),
              'happy', KAPATID, -1, { seedOff: 67 })}
            {chr('nanayMahal', 'marites', [0.05, 0, 0.4],
              blend(
                pose(poses.takeTwoHands(frame, 2, 0.3, 109, 62), { headRot: 0.22 }),
                pose(poses.hug(frame, 2), {
                  // canvas-left hand (screen-right) holds envelope bottom edge;
                  // canvas-right hand hugs toward hero (flip mirrors)
                  leftHandTarget: { x: -35, y: 156 }, leftHandStyle: 'grip',
                  rightHandTarget: { x: 118, y: 30 }, rightHandStyle: 'open',
                  headRot: 0.3,
                }),
                seg(t, B.mahalMoSila + 0.15, B.mahalMoSila + 0.95)),
              faceVar('happy', 'nanay'), NANAY, -1,
              { ...nanay, seedOff: 23, amp: 0.55,
                gripHand: 'left' as const, gripRadius: 0.06,
                gripOffset: [0, 0.17, 0.01] as [number, number, number],
                gripRotation: [0, 0, 0] as [number, number, number],
                gripFingerOffsetX: 0.033, gripReach: 0.3, gripThumbBehind: true,
                heldProp: <EnvelopeProp label="SAHOD" scale={0.86} glow={0.55} /> })}
            {chr('heroMahal', 'marco', [-0.42, 0, 0.52],
              blend(poses.chestHand(frame), poses.hug(frame, 0), seg(t, B.mahalMoSila + 0.15, B.mahalMoSila + 0.95)),
              heroFace, HERO, 1)}
          </>
        )}

        {/* 15 GABING PAGOD: dark room, hero walks in FOREGROUND (legs clear
            of the table), readable backpack beside the body, strap over the
            shoulder slides down the arm, bag drops to the floor */}
        {shot === 'gabingPagod' && (() => {
          const heroX = lerp(-0.62, -0.28, seg(t, B.gabingPagod - 0.25, B.gabingPagod + 0.75));
          const slide = seg(t, B.gabingPagod + 0.65, B.gabingPagod + 1.35);
          const drop = seg(t, B.gabingPagod + 1.3, B.gabingPagod + 1.85);
          const bagX = heroX + lerp(0.44, 0.62, slide);
          const bagY = lerp(lerp(0.66, 0.46, slide), 0.24, drop ** 2)
            + (drop > 0.85 ? Math.sin((drop - 0.85) * 22) * 0.015 * (1 - drop) : 0);
          const shX = heroX + 0.24; const shY = 1.14 - slide * 0.3;
          const topX = bagX - 0.05; const topY = bagY + 0.26;
          const strapLen = Math.hypot(topX - shX, topY - shY);
          const strapAng = Math.atan2(topY - shY, topX - shX) + Math.PI / 2;
          return (
            <>
              {chr('heroPagod', 'marco', [heroX, 0, 0.66],
                blend(poses.walk(frame, 1, 0.85),
                  pose(poses.slump(frame, seg(t, B.gabingPagod + 1.7, B.gabingPagod + 2.3)),
                    { rightHandTarget: { x: 84, y: 96 } }),
                  seg(t, B.gabingPagod + 0.7, B.gabingPagod + 1.45)),
                heroFace, HERO, 1, { amp: 0.7 })}
              {drop < 0.98 && (
                <mesh position={[(shX + topX) / 2, (shY + topY) / 2, 1.0]}
                  rotation={[0, 0, strapAng]}>
                  <boxGeometry args={[0.055, Math.max(0.05, strapLen), 0.02]} />
                  <meshToonMaterial color="#e8a33d" />
                </mesh>
              )}
              <BagProp position={[bagX, bagY, 0.88]} rotation={[0, 0.22, slide * 0.18 + drop * 0.08]} scale={1.05} />
            </>
          );
        })()}

        {/* 16 WALANG MABILI: sari-sari window, empty wallet held UP from
            below (ball fist tangent to wallet bottom edge, flap opens clear
            of the fist), walks past */}
        {shot === 'walangMabili' && (() => {
          const patK = seg(t, B.walangMabili + 0.75, B.walangMabili + 1.35);
          const base = t < B.paraSaSarili - 0.15
            ? blend(poses.walk(frame, 1, 0.7), poses.patPocket(frame), patK)
            : blend(poses.patPocket(frame), poses.walk(frame, 1, 0.9), seg(t, B.paraSaSarili + 0.35, B.paraSaSarili + 1.0));
          return (
            <>
              {chr('heroMabili', 'marco',
                [lerp(-0.72, 0.28, seg(t, B.walangMabili - 0.35, B.paraSaSarili + 1.15)), 0, 0.55],
                pose(base, {
                  leftHandTarget: { x: -92 + Math.sin(frame * 0.32) * 16 * (1 - patK) - patK * 8, y: 94 + Math.cos(frame * 0.32) * 7 * (1 - patK) },
                  leftHandStyle: 'grip',
                }),
                heroFace, HERO, 1, {
                  gripHand: 'left', gripRadius: 0.05, gripOffset: [0, 0.128, 0.01],
                  gripRotation: [0, 0, 0], gripFingerOffsetX: -0.0275, gripReach: 0.35, gripThumbBehind: true,
                  heldProp: <WalletProp open={seg(t, B.walangMabili + 0.9, B.walangMabili + 1.5)} scale={0.78} />,
                })}
            </>
          );
        })()}

        {/* 17 PAKINGGAN: grade lifts, bulb returns, head lifts to chest hand */}
        {shot === 'pakinggan' && (
          <>
            {chr('heroPakinggan', 'marco', [-0.02, 0, 0.55],
              blend(poses.slump(frame), poses.chestHand(frame), seg(t, B.pakinggan + 0.45, B.hindiNawawala + 0.75)),
              heroFace, 1.72, 1, { amp: 0.85 })}
            <FallingCoins frame={frame} center={[0.9, 0, 0.95]} count={7} spread={0.12}
              top={1.85} bottom={1.02} speed={0.0045} />
            <RisingGlow frame={frame} center={[0, 0.45, 0.85]} count={18} spread={0.72} />
          </>
        )}

        {/* 18 FAMILY TABLE: all three SEATED behind the table, eating,
            food + steam on the table, hero serves then eats then chest */}
        {shot === 'familyTable' && (
          <>
            {chr('nanayTable', 'marites', [-0.56, 0.2, -0.38], poses.eat(frame, 2), faceVar('happy', 'nanay'), NANAY, 1, { ...nanay, seedOff: 23 })}
            {chr('kapatidTable', 'coworker_c', [0.56, 0.2, -0.38], poses.eat(frame, 5), faceVar('relieved_laughter', 'kapatid'), KAPATID, -1, { seedOff: 67 })}
            {chr('heroTable', 'marco', [0, 0.2, -0.42],
              t < B.hindiMakakakain + 0.4
                ? blend(poses.serve(frame), poses.eat(frame, 0), seg(t, B.napupunta + 0.7, B.hindiMakakakain + 0.2))
                : blend(poses.eat(frame, 0), poses.chestHand(frame), seg(t, B.hindiMakakakain + 0.9, B.hindiMakakakain + 1.8)),
              heroFace, HERO, 1)}
            <FlyingCoin a={[0, 0.86, 0.9]} b={[0, 0.84, 0.02]} p={seg(t, B.napupunta + 0.25, B.napupunta + 1.05)} frame={frame} scale={0.9} arc={0.16} />
            <RisingGlow frame={frame} center={[0, 0.72, 0.4]} count={12} spread={0.62} />
          </>
        )}

        {/* 19 BAHAY MAY ILAW: windows light one by one, hero points home */}
        {shot === 'bahayIlaw' && (
          <>
            {chr('heroBahay', 'marco', [-0.44, 0, 0.55],
              blend(poses.clasp(frame, 0), poses.pointAt(frame, 1), seg(t, B.bahayIlaw + 0.35, B.bahayIlaw + 1.05)),
              heroFace, 1.64, 1)}
            <FlyingCoin a={[-0.2, 0.98, 0.85]} b={[-0.72, 1.32, -1.05]} p={seg(t, B.bahayIlaw + 0.3, B.bahayIlaw + 0.95)} frame={frame} scale={0.75} />
            <FlyingCoin a={[-0.2, 0.98, 0.85]} b={[0.98, 1.32, -1.05]} p={seg(t, B.dahilSayo1 + 0.05, B.dahilSayo1 + 0.7)} frame={frame + 9} scale={0.75} />
          </>
        )}

        {/* 20 KAPATID ARAL: sibling waves, then studies under the lamp */}
        {shot === 'kapatidAral' && (
          <>
            {chr('heroAral', 'marco', [-0.42, 0, 0.5],
              blend(poses.wave(frame, 0), poses.chestHand(frame), seg(t, B.kapatidAral + 0.9, B.dahilSayo2 + 0.2)),
              'happy', 1.64, 1)}
            {chr('kapatidStudy', 'coworker_c', [0.3, 0.1, -0.36],
              t < B.kapatidAral + 0.85
                ? poses.wave(frame, 5)
                : blend(poses.wave(frame, 5), poses.study(frame, 5), seg(t, B.kapatidAral + 0.85, B.kapatidAral + 1.55)),
              faceVar(t < B.kapatidAral + 0.85 ? 'happy' : 'curious', 'kapatid'), KAPATID, -1, { seedOff: 67 })}
            <FlyingCoin a={[-0.38, 1.02, 0.85]} b={[0.2, 0.94, -0.1]} p={seg(t, B.kapatidAral + 0.3, B.kapatidAral + 1.05)} frame={frame} scale={0.8} />
          </>
        )}

        {/* 21 NAKALIMUTAN: mirror right, empty chair + untouched plate,
            hand to own cheek, then chest */}
        {shot === 'nakalimutan' && (
          <>
            {chr('heroMirror', 'marco', [-0.42, 0, 0.52],
              blend(poses.cheekTouch(frame, seg(t, B.nakalimutan + 0.3, B.nakalimutan + 1.1)),
                poses.chestHand(frame), seg(t, B.nakalimutan + 1.5, B.nakalimutan + 2.3)),
              heroFace, 1.72, 1, { amp: 0.65 })}
            <RisingGlow frame={frame} center={[0.55, 0.95, 0.1]} count={6} spread={0.26} />
          </>
        )}

        {/* 22 KASAMA KA: steps into the family circle, welcomed */}
        {shot === 'kasamaKa' && (
          <>
            {chr('nanayKasama', 'marites', [-0.58, 0, 0.18],
              blend(poses.wave(frame, 2), poses.clasp(frame, 2), seg(t, B.dapatBuhayin, B.dapatBuhayin + 0.8)),
              faceVar('happy', 'nanay'), NANAY, 1, { ...nanay, seedOff: 23 })}
            {chr('kapatidKasama', 'coworker_c', [0.58, 0, 0.22], poses.cheer(frame, 5), faceVar('happy', 'kapatid'), KAPATID, -1, { seedOff: 67 })}
            {chr('heroKasama', 'marco',
              [lerp(-0.36, 0, seg(t, B.kasamaKaRin + 0.25, B.dapatBuhayin + 0.75)), 0, 0.58],
              t < B.dapatBuhayin + 0.35
                ? poses.walk(frame, 1, 0.15)
                : blend(poses.walk(frame, 1, 0.1), poses.chestHand(frame, 1), seg(t, B.dapatBuhayin + 0.35, B.dapatBuhayin + 1.1)),
              heroFace, HERO, 1)}
            <RisingGlow frame={frame} center={[0, 0.55, 0.65]} count={14} spread={0.68} />
          </>
        )}

        {/* 23 MAGTIRA: coin gripped at its LEFT edge, carried over the jar
            mouth, released from exactly the gripped position into the jar,
            fist then guards the jar wall (tangent) */}
        {shot === 'magtira' && (
          <>
            <JarProp position={[0.44, 0.7, 0.08]} scale={1.02}
              fill={0.22 + seg(t, B.magtira + 0.75, B.paraSarili2 + 0.5) * 0.3}
              glow={0.45 + seg(t, B.paraSarili2, B.paraSarili2 + 0.7) * 0.5} />
            {chr('heroJar', 'marco', [0, 0, 0.55],
              t < B.magtira + 0.85
                ? poses.coinDrop(frame, seg(t, B.kahitMaliit + 0.25, B.magtira + 0.7))
                : blend(poses.coinDrop(frame, 1), poses.jarHover(frame, 89, -90), seg(t, B.magtira + 0.85, B.paraSarili2 + 0.3)),
              heroFace, HERO, 1, t < B.magtira + 0.8 ? {
                gripHand: 'right' as const, gripRadius: 0.045,
                gripOffset: [0.124, 0, 0.01] as [number, number, number],
                gripRotation: [0, 0, 0] as [number, number, number],
                gripFingerOffsetX: -0.099, gripReach: 0.4, gripThumbBehind: true,
                heldProp: <Coin scale={0.62} glow={0.85} spin={0} />,
              } : {})}
            {t >= B.magtira + 0.8 && t < B.paraSarili2 + 0.55 && (
              <Coin position={[0.443, lerp(1.049, 0.92, seg(t, B.magtira + 0.8, B.paraSarili2 + 0.35) ** 2), 0.14]}
                scale={0.62} glow={0.85} spin={frame * 0.3} />
            )}
          </>
        )}

        {/* 24 HINDI MAKASARILI: hands-down shake melts to nod, hand over jar */}
        {shot === 'hindiMakasarili' && (
          <>
            <JarProp position={[0.46, 0.7, 0.1]} scale={1.08} fill={0.52}
              glow={0.7 + Math.sin(frame * 0.12) * 0.22} />
            {chr('heroMakasarili', 'marco', [-0.06, 0, 0.55],
              blend(poses.headShake(frame, 0.8),
                blend(poses.headShake(frame, 0.15, 1), poses.jarHover(frame, 119, -98), seg(t, B.hindiMakasarili + 1.0, B.hindiMakasarili + 1.6)),
                seg(t, B.hindiMakasarili + 0.55, B.hindiMakasarili + 1.2)),
              heroFace, 1.72, 1)}
            <RisingGlow frame={frame} center={[0.42, 0.92, 0.35]} count={8} spread={0.26} />
          </>
        )}

        {/* 25 MAKAKAPAGPATULOY: sunrise, coffee sip TO mouth, walks on, stretch */}
        {shot === 'makakapagpatuloy' && (
          <>
            {chr('heroSunrise', 'marco',
              [lerp(-0.44, 0.3, seg(t, B.dahilan + 0.55, B.bukas + 0.75)), 0, 0.55],
              t < B.makakapagpatuloy - 0.1
                ? blend(poses.sip(frame, seg(t, B.dahilan + 0.15, B.dahilan + 0.8)),
                    poses.sip(frame, 1 - seg(t, B.dahilan + 0.95, B.makakapagpatuloy - 0.1) * 0.6),
                    seg(t, B.dahilan + 0.9, B.makakapagpatuloy - 0.1))
                : blend(poses.walkCup(frame, 1, seg(t, B.makakapagpatuloy, B.bukas + 0.5)),
                    poses.stretch(frame, seg(t, B.bukas - 0.15, B.bukas + 0.55)),
                    seg(t, B.bukas - 0.2, B.bukas + 0.45) * 0.6),
              heroFace, HERO, 1, {
                // ball tangent to cup handle tip (handle rightmost .162 + ball .056)
                gripHand: 'right', gripRadius: 0.06, gripOffset: [-0.22, 0, 0.01],
                gripRotation: [0, 0, 0], gripReach: 0.55, gripFingerOffsetX: 0.253,
                heldProp: <CupProp scale={0.95} frame={frame} steam={1} />,
              })}
            <RisingGlow frame={frame} center={[0.3, 0.5, 0.6]} count={12} spread={0.68} />
          </>
        )}

        {/* 26 HINDI KA ATM: steps out of the machine silhouette, ATM cracks,
            smaller card lowered in grip — ball fist tangent to card LEFT
            edge (flip -1: canvas-right hand is screen-left), arm connected */}
        {shot === 'hindiKaAtm' && (
          <>
            {chr('heroAtm', 'marco',
              [lerp(0.3, -0.4, seg(t, B.hindiKaAtm + 0.3, B.hindiKaAtm + 1.25)), 0, 0.55],
              t < B.hindiKaAtm + 0.3
                ? pose(poses.slump(frame), { rightHandTarget: { x: 147, y: 88 }, rightHandStyle: 'grip' })
                : blend(pose(poses.walk(frame, 1, 0.25), { rightHandTarget: { x: 147, y: 84 }, rightHandStyle: 'grip' }),
                    pose(poses.headShake(frame, 0.55), { rightHandTarget: { x: 149, y: 88 }, rightHandStyle: 'grip' }),
                    seg(t, B.hindiKaAtm + 1.05, B.hindiKaAtm + 1.5)),
              heroFace, HERO, -1, {
                gripHand: 'right', gripRadius: 0.045, gripOffset: [0.166, 0, 0.01],
                gripRotation: [0, 0, 0], gripFingerOffsetX: -0.191, gripReach: 0.35, gripThumbBehind: true,
                heldProp: <CardProp scale={0.72} />,
              })}
          </>
        )}

        {/* 27 TAO KA RIN: acted sunrise finale — hero STEPS FORWARD toward
            camera, looks at Nanay then kapatid (head + pupils), raises one
            arm toward the sunrise, then hand to chest; family steps in,
            staggered chest/wave/nod, unsynced breathing/blink. */}
        {shot === 'taoKaRin' && (() => {
          const wavePulse = Math.max(0, Math.sin((t - B.taoKaRin) * 2.6)) ** 3;
          const nodPulse = Math.max(0, Math.sin((t - B.kasamaAlagaan) * 3.1 + 1.2)) ** 2;
          const stepK = seg(t, B.taoKaRin + 0.1, B.kasamaAlagaan + 0.2);
          const lookK = Math.sin((t - B.taoKaRin) * 1.55);
          const sunK = seg(t, B.alagaan - 1.35, B.alagaan - 0.75) * (1 - seg(t, B.alagaan - 0.35, B.alagaan + 0.25));
          const chestK = seg(t, B.kasamaAlagaan + 0.3, B.alagaan - 0.5);
          const heroPose = blend(
            blend(poses.walk(frame, 1, 0), poses.clasp(frame, 0), stepK),
            pose(poses.chestHand(frame), {
              headRot: lookK * 0.22, torsoLean: 0.03 + lookK * 0.045 - sunK * 0.05,
              rightHandTarget: { x: 14 + sunK * 108, y: 30 - sunK * 148 },
              rightHandStyle: sunK > 0.4 ? 'wave' : 'open',
              leftHandTarget: { x: -74 + chestK * 56, y: 96 - chestK * 72 },
            }),
            chestK);
          return (
            <>
              {chr('nanayFinal', 'marites', [lerp(-0.6, -0.5, stepK), 0, 0.2],
                blend(poses.clasp(frame, 2),
                  pose(poses.chestHand(frame, 1), { headRot: 0.05 + nodPulse * 0.17, torsoLean: 0.03 + nodPulse * 0.07 }),
                  seg(t, B.kasamaAlagaan + 0.35, B.alagaan - 0.25)),
                faceVar('happy', 'nanay'), NANAY, 1, { ...nanay, seedOff: 23, amp: 1.25 })}
              {chr('kapatidFinal', 'coworker_c', [lerp(0.6, 0.5, stepK), 0, 0.24],
                blend(
                  blend(poses.chestHand(frame), poses.wave(frame, 5), wavePulse * seg(t, B.taoKaRin + 0.2, B.kasamaAlagaan)),
                  poses.chestHand(frame), seg(t, B.alagaan - 0.55, B.alagaan + 0.15)),
                faceVar('happy', 'kapatid'), KAPATID, -1, { seedOff: 67, amp: 1.35 })}
              {chr('heroFinal', 'marco', [0, 0, lerp(0.52, 0.84, stepK)],
                heroPose,
                { ...heroFace, pupilX: lookK * 0.65, pupilY: -sunK * 0.4, mouthOpen: 0.3, showTeeth: 0.3, showTongue: 0 },
                lerp(1.68, 1.74, stepK), 1, { amp: 1.3 })}
            </>
          );
        })()}
      </SahodWorld>
    </>
  );
};

// Captions verbatim, complete phrases: white / yellow-highlight on a dark
// pill at 100% opacity, lower safe zone (top 1552 = 80.8% of 1920).
const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = frame / fps;
  const active = CAPTIONS.find((c) => now >= c.startSec && now < c.endSec);
  if (!active) return null;
  const pop = easeOutBack(clamp01((now - active.startSec) * fps / 4.5), 1.6);
  const len = active.text.length;
  return (
    <div style={{
      position: 'absolute', left: 36, right: 36, top: 1552, display: 'flex', justifyContent: 'center',
      pointerEvents: 'none', zIndex: 30,
    }}>
      <div style={{
        fontFamily: '"Arial Rounded MT Bold", "Nunito", "Montserrat", Arial, sans-serif',
        fontWeight: 900, fontSize: len > 38 ? 40 : len > 30 ? 46 : len > 22 ? 52 : len > 15 ? 58 : 64,
        lineHeight: 1.1, maxWidth: '96%', boxSizing: 'border-box',
        textAlign: 'center', color: active.highlight ? '#ffe135' : '#ffffff',
        backgroundColor: '#181527', borderRadius: 40, padding: '14px 36px 18px',
        transform: `scale(${(0.84 + 0.16 * pop).toFixed(4)})`,
      }}>
        {active.text}
      </div>
    </div>
  );
};

export const SahodComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const g = gradeAt(frame, t);
  return (
    <AbsoluteFill style={{ backgroundColor: '#2c3558', width, height, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/sahod_master.mp3')} />
      <ThreeCanvas width={width} height={height} dpr={1} camera={{ fov: 46, near: 0.1, far: 100, position: [0.34, 1.1, 2.56] }}>
        <SceneContent frame={frame} t={t} />
      </ThreeCanvas>
      {/* dark grade + glow key, under captions */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 20,
        background:
          `radial-gradient(ellipse 62% 46% at ${g.gx}% ${g.gy}%, rgba(${g.glow},${g.glowAmt}) 0%, rgba(${g.glow},0) 62%),` +
          `radial-gradient(ellipse 88% 72% at 50% 44%, rgba(8,10,30,${(g.dark * 0.38).toFixed(3)}) 0%, rgba(5,7,24,${(g.dark * 0.94).toFixed(3)}) 100%),` +
          `linear-gradient(rgba(8,10,30,${(g.dark * 0.3).toFixed(3)}), rgba(8,10,30,${(g.dark * 0.3).toFixed(3)}))`,
      }} />
      <Captions />
    </AbsoluteFill>
  );
};
