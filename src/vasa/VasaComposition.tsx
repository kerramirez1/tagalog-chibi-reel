// VasaComposition: "The Warship That Sank Itself" — 58.01s English RicksClips-style short.
// CORRECTIONS APPLIED (user feedback on Marco render):
//  1. Character animation PRIMARY, camera secondary: every character continuously alive
//     (breathing, blinking, eye/brow micro-motion, head tilts, limb micro-motion) plus
//     multi-keyframe action poses (anticipation -> fast action -> overshoot + spring settle).
//  2. Sparse set, no overflow: one harbor, one ship, one dock, safe margins everywhere.
//  3. Verb-by-verb action coverage (see action-table.md), synced to word timestamps.

import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { BEATS, SHOTS } from './vasaTimeline';
import timing from './narration-timing.json';
import { FloatingDebris, HarborWorld, Ship, ShipState } from './HarborWorld';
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

// zero-gap invariant check (throws in dev/render if violated)
for (let i = 0; i < SHOTS.length - 1; i++) {
  if (SHOTS[i].endFrame !== SHOTS[i + 1].startFrame) throw new Error(`shot gap at ${SHOTS[i].id}`);
}

/** Continuous life layer on EVERY character, every frame. */
function alive(base: CharacterPoseState, frame: number, seed: number, amp = 1): CharacterPoseState {
  const b = Math.sin(frame * 0.045 + seed * 1.7);
  const s = Math.sin(frame * 0.021 + seed * 3.1);
  const h = Math.sin(frame * 0.033 + seed * 5.3);
  return {
    ...base,
    torsoLean: base.torsoLean + s * 0.016 * amp,
    hipOffsetY: base.hipOffsetY + b * 2.2 * amp,
    headOffsetY: base.headOffsetY + b * 1.6 * amp,
    headRot: base.headRot + h * 0.028 * amp,
    leftHandTarget: {
      x: base.leftHandTarget.x + Math.sin(frame * 0.05 + seed * 2.2) * 3.4 * amp,
      y: base.leftHandTarget.y + Math.cos(frame * 0.042 + seed) * 3.8 * amp,
    },
    rightHandTarget: {
      x: base.rightHandTarget.x + Math.cos(frame * 0.047 + seed * 4.1) * 3.4 * amp,
      y: base.rightHandTarget.y + Math.sin(frame * 0.039 + seed * 2.6) * 3.8 * amp,
    },
    leftFootTarget: { x: base.leftFootTarget.x, y: base.leftFootTarget.y + Math.max(0, Math.sin(frame * 0.06 + seed)) * 2.4 * amp },
    rightFootTarget: { x: base.rightFootTarget.x, y: base.rightFootTarget.y + Math.max(0, Math.cos(frame * 0.055 + seed * 2)) * 2.4 * amp },
  };
}

function exprTrack(keys: Array<[number, ExpressionName]>, t: number, pupil?: [number, number]): FaceParams {
  let cur = EXPRESSION_PRESETS[keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      cur = interpolateExpression(keys[i - 1][1], keys[i][1], seg(t, keys[i][0] - 0.45, keys[i][0] + 0.2));
      break;
    }
    cur = EXPRESSION_PRESETS[keys[i][1]];
  }
  if (pupil) cur = { ...cur, pupilX: pupil[0], pupilY: pupil[1] };
  return cur;
}

// ---------- action poses (multi-keyframe, anticipation -> action -> overshoot/settle) ----------
const poses = {
  /** hammering a hull plank: wind-up, strike, recoil */
  hammer: (frame: number, seed: number) => {
    const cyc = ((frame + seed * 7) % 22) / 22;
    const swing = cyc < 0.45 ? -Math.sin((cyc / 0.45) * Math.PI * 0.5) : Math.cos(((cyc - 0.45) / 0.55) * Math.PI * 0.5);
    return pose(P.idle, {
      torsoLean: 0.14 + swing * 0.13, headRot: -0.06 + swing * 0.08, hipOffsetY: Math.abs(swing) * 5,
      rightHandTarget: { x: 62 + swing * 38, y: -58 + swing * 74 }, rightHandStyle: 'grip',
      leftHandTarget: { x: -52, y: 66 - swing * 10 }, leftHandStyle: 'open',
      leftFootTarget: { x: -40, y: 162 }, rightFootTarget: { x: 44, y: 162 },
    });
  },
  /** circular polishing of gold carving */
  polish: (frame: number) => pose(P.idle, {
    torsoLean: 0.1, headRot: -0.12,
    rightHandTarget: { x: 74 + Math.cos(frame * 0.32) * 26, y: -34 + Math.sin(frame * 0.32) * 26 },
    rightHandStyle: 'open',
    leftHandTarget: { x: -58, y: 92 }, leftHandStyle: 'grip',
  }),
  /** shoving a cannon into its port: crouch, drive, settle */
  shove: (frame: number, seed: number) => {
    const cyc = ((frame + seed * 11) % 34) / 34;
    const drive = cyc < 0.3 ? -Math.sin((cyc / 0.3) * Math.PI) * 0.5 : Math.sin(((cyc - 0.3) / 0.7) * Math.PI);
    return pose(P.idle, {
      torsoLean: 0.3 + drive * 0.16, headRot: 0.12, hipOffsetY: 8 - drive * 6,
      leftHandTarget: { x: -30 + drive * 22, y: 26 }, rightHandTarget: { x: 34 + drive * 22, y: 22 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -52, y: 162 }, rightFootTarget: { x: 58, y: 150 },
    });
  },
  /** full run cycle, direction handled by flip */
  run: (frame: number, seed: number) => {
    const ph = frame * 0.52 + seed * 1.9;
    const sw = Math.sin(ph);
    return pose(P.run, {
      torsoLean: 0.4 + Math.abs(Math.cos(ph)) * 0.07, hipOffsetY: -Math.abs(Math.sin(ph)) * 19,
      headRot: -0.08 + Math.sin(ph * 0.5) * 0.04,
      leftHandTarget: { x: -78 + sw * 68, y: 36 - Math.abs(sw) * 24 },
      rightHandTarget: { x: 78 - sw * 68, y: 36 - Math.abs(Math.cos(ph)) * 24 },
      leftHandStyle: 'fist', rightHandStyle: 'fist',
      leftFootTarget: { x: sw * 96, y: 162 - Math.max(0, Math.cos(ph)) * 58 },
      rightFootTarget: { x: -sw * 96, y: 162 - Math.max(0, -Math.cos(ph)) * 58 },
    });
  },
  /** sliding downhill, grabbing rail/mast */
  grab: (frame: number, seed: number) => pose(P.idle, {
    torsoLean: -0.34 + Math.sin(frame * 0.09 + seed) * 0.05, headRot: 0.3, hipOffsetY: 12,
    leftHandTarget: { x: -104, y: -66 + Math.sin(frame * 0.3 + seed) * 8 }, leftHandStyle: 'grip',
    rightHandTarget: { x: 88, y: -30 }, rightHandStyle: 'open',
    leftFootTarget: { x: -62, y: 162 }, rightFootTarget: { x: 30, y: 138 },
  }),
  /** nervous official: clasped hands trembling, shrinking */
  nervous: (frame: number, seed: number, shrink = 0) => pose(P.idle, {
    torsoLean: 0.12 + shrink * 0.14, headRot: 0.18 + shrink * 0.12, hipOffsetY: 6 + shrink * 14,
    leftHandTarget: { x: -16 + Math.sin(frame * 0.7 + seed) * 3, y: 52 }, rightHandTarget: { x: 16 + Math.cos(frame * 0.66 + seed) * 3, y: 54 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
    leftFootTarget: { x: -24, y: 162 }, rightFootTarget: { x: 26, y: 162 },
  }),
  /** king demanding: imperious point + stomp */
  demand: (frame: number) => {
    const stomp = Math.max(0, Math.sin(frame * 0.16)) ** 3;
    return pose(P.idle, {
      torsoLean: -0.06, headRot: -0.1, hipOffsetY: -stomp * 7,
      rightHandTarget: { x: 122, y: -52 + Math.sin(frame * 0.22) * 9 }, rightHandStyle: 'point',
      leftHandTarget: { x: -74, y: 84 }, leftHandStyle: 'fist',
      leftFootTarget: { x: -34, y: 162 }, rightFootTarget: { x: 42, y: 162 - stomp * 34 },
    });
  },
  /** crowd cheering: bounce + arms up, unsynchronized */
  cheer: (frame: number, seed: number) => {
    const bounce = Math.abs(Math.sin(frame * 0.21 + seed * 2.3));
    return pose(P.idle, {
      torsoLean: Math.sin(frame * 0.1 + seed) * 0.07, hipOffsetY: -bounce * 17, headRot: Math.sin(frame * 0.13 + seed) * 0.09,
      leftHandTarget: { x: -96, y: -88 - bounce * 22 }, rightHandTarget: { x: 96, y: -92 - Math.abs(Math.cos(frame * 0.21 + seed * 2.3)) * 22 },
      leftHandStyle: 'wave', rightHandStyle: 'wave',
      leftFootTarget: { x: -30, y: 162 }, rightFootTarget: { x: 32, y: 162 },
    });
  },
  /** hands to cheeks, shocked gasp */
  gasp: (frame: number, seed: number) => pose(P.idle, {
    torsoLean: -0.08, headRot: Math.sin(frame * 0.05 + seed) * 0.05, hipOffsetY: 3,
    leftHandTarget: { x: -52, y: -44 }, rightHandTarget: { x: 52, y: -44 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  /** admiral stop signal: arms slash into X then hold */
  stopSignal: (frame: number) => {
    const slash = Math.sin(Math.min(1, frame / 9) * Math.PI * 0.5);
    return pose(P.idle, {
      torsoLean: 0.06, headRot: -0.05,
      leftHandTarget: { x: lerp(-110, -38, slash), y: lerp(-96, -58, slash) },
      rightHandTarget: { x: lerp(110, 38, slash), y: lerp(-96, -58, slash) },
      leftHandStyle: 'open', rightHandStyle: 'open',
    });
  },
  /** proud salute */
  salute: (frame: number, seed: number) => pose(P.idle, {
    torsoLean: -0.03, headRot: -0.06 + Math.sin(frame * 0.04 + seed) * 0.02,
    rightHandTarget: { x: 58, y: -104 }, rightHandStyle: 'open',
    leftHandTarget: { x: -66, y: 112 }, leftHandStyle: 'fist',
  }),
  /** covering ears for the salute cannon */
  coverEars: (frame: number, seed: number) => pose(P.idle, {
    torsoLean: 0.16, headRot: 0.14, hipOffsetY: 9 + Math.sin(frame * 0.3 + seed) * 2,
    leftHandTarget: { x: -56, y: -52 }, rightHandTarget: { x: 56, y: -52 },
    leftHandStyle: 'open', rightHandStyle: 'open',
  }),
  /** presenting the ship, arm sweeping */
  present: (frame: number) => pose(P.idle, {
    torsoLean: -0.04, headRot: -0.07,
    rightHandTarget: { x: 104, y: -26 + Math.sin(frame * 0.07) * 16 }, rightHandStyle: 'open',
    leftHandTarget: { x: -64, y: 104 }, leftHandStyle: 'open',
  }),
  /** one finger up: "one tiny issue", then gulp look-up */
  oneFinger: (frame: number, lookUp: number) => pose(P.idle, {
    torsoLean: -0.02 - lookUp * 0.08, headRot: -0.05 - lookUp * 0.3, hipOffsetY: lookUp * 5,
    rightHandTarget: { x: 66, y: -118 }, rightHandStyle: 'point',
    leftHandTarget: { x: -62, y: 100 }, leftHandStyle: 'open',
  }),
};

// ---------- ship state from narration time ----------
function shipStateAt(t: number, frame: number): ShipState {
  const B = BEATS;
  let roll = 0;
  if (between(t, B.tinyIssue, B.testing)) {
    roll = Math.sin((t - B.tinyIssue) * 2.6) * 0.045 * seg(t, B.tinyIssue, B.topHeavy);
  } else if (between(t, B.testing, B.tilted)) {
    const amp = lerp(0.035, 0.14, seg(t, B.ran, B.upright));
    roll = Math.sin((t - B.ran) * 3.9) * amp;
  } else if (between(t, B.tilted, B.unsafe)) {
    const peak = seg(t, B.tilted, B.tilted + 0.7);
    const righting = seg(t, B.stopTest, B.unsafe);
    roll = lerp(0, -0.3, peak) * (1 - righting) + Math.sin((t - B.stopTest) * 4.2) * 0.05 * righting * (1 - seg(t, B.unsafe - 0.6, B.unsafe));
  } else if (between(t, B.demanded, B.launch)) {
    roll = Math.sin((t - B.demanded) * 2.2) * 0.035 * seg(t, B.demanded, B.topDeck);
  } else if (t >= B.breeze && t < B.poured) {
    // slow dramatic tip onto its side (accelerating ease, hit-stop near side)
    const p = clamp01((t - B.breeze - 0.6) / (B.side - B.breeze - 0.2));
    roll = -1.22 * (p * p * (3 - 2 * p)) - Math.sin(p * Math.PI) * 0.03;
  } else if (t >= B.poured) {
    roll = -1.22 + Math.sin((t - B.poured) * 1.4) * 0.02 * (1 - seg(t, B.sank, B.without));
  }
  let sinkY = 0;
  sinkY -= seg(t, B.demanded, B.topDeck) * 0.07;
  sinkY -= seg(t, B.tipped, B.side) * 0.22;
  sinkY -= seg(t, B.poured, B.minutes) * 0.42;
  sinkY -= seg(t, B.minutes, B.without) * 2.15;
  sinkY -= seg(t, B.without, B.end - 0.4) * 0.75;
  const muzzleT = (frame - Math.round(B.fired * 30)) / 30;
  return {
    roll,
    sinkY,
    extraCannons: seg(t, B.demanded + 0.5, B.topDeck),
    sailOpen: seg(t, B.launch, B.gathered),
    supports: t < B.launch - 0.55 ? 1 : 0,
    flagFlutter: between(t, B.launch, B.fired) ? 0.45
      : between(t, B.breeze - 0.3, B.tipped + 1) ? seg(t, B.breeze - 0.3, B.breeze + 0.5)
      : t >= B.tipped ? 0.25 : 0.12,
    smoke: between(t, B.fired, B.fired + 2.6) ? clamp01((t - B.fired) / 1.15) : 0,
    muzzle: muzzleT >= 0 && muzzleT < 0.22 ? 1 - muzzleT / 0.22 : 0,
    streams: between(t, B.poured - 0.4, B.minutes + 0.6)
      ? seg(t, B.poured - 0.4, B.poured + 0.5) * (1 - seg(t, B.minutes, B.minutes + 0.6)) : 0,
    cannonFill: lerp(0.2, 1, seg(t, B.packed, B.cannons)),
    goldGlow: between(t, B.powerful, B.packed) ? seg(t, B.powerful, B.massive) * (1 - seg(t, B.covered + 0.8, B.packed)) + 0.25 : 0,
  };
}

// ---------- slow secondary camera, one framing per shot + impact shake ----------
const CAM: Record<string, { from: [V3, V3, number]; to: [V3, V3, number] }> = {
  build: { from: [[-0.5, 1.7, 5.2], [-0.15, 1.55, 0], 48], to: [[-0.15, 1.85, 5.9], [0, 1.7, 0], 48] },
  gold: { from: [[0.45, 1.6, 4.4], [0.55, 1.45, 0], 47], to: [[0.3, 1.7, 4.9], [0.35, 1.55, 0], 47] },
  cannons: { from: [[-0.35, 1.05, 4.5], [-0.1, 0.85, 0], 47], to: [[0.25, 1.15, 4.9], [0.15, 0.9, 0], 47] },
  topheavy: { from: [[0, 1.95, 5.8], [0, 1.8, 0], 48], to: [[0.15, 2.05, 6.1], [0, 1.85, 0], 48] },
  runtest: { from: [[0, 1.95, 5.1], [0, 1.7, 0], 48], to: [[-0.2, 2.0, 5.4], [0, 1.75, 0], 48] },
  tiltstop: { from: [[0.2, 1.95, 5.8], [0, 1.7, 0], 48], to: [[0, 1.9, 6.0], [0, 1.65, 0], 48] },
  tellking: { from: [[-0.15, 1.35, 4.7], [0, 1.15, 0.6], 47], to: [[0.05, 1.4, 5.0], [0.05, 1.2, 0.6], 47] },
  demand: { from: [[0.35, 1.5, 5.4], [0.2, 1.35, 0.2], 48], to: [[0.1, 1.75, 5.9], [0.05, 1.6, 0], 48] },
  launch: { from: [[0, 1.7, 6.0], [0, 1.45, 0.3], 48], to: [[-0.15, 1.85, 6.3], [0, 1.6, 0.2], 48] },
  salute: { from: [[-0.3, 1.6, 5.6], [-0.1, 1.4, 0], 48], to: [[-0.05, 1.7, 5.9], [0, 1.5, 0], 48] },
  tip: { from: [[0, 1.8, 6.0], [0, 1.5, 0], 48], to: [[0.2, 1.7, 6.3], [0.1, 1.35, 0], 48] },
  pour: { from: [[0.25, 1.35, 5.2], [0.1, 1.05, 0], 47], to: [[0.05, 1.25, 5.6], [0, 0.95, 0], 47] },
  sink: { from: [[0, 1.35, 5.7], [0, 1.0, 0], 48], to: [[-0.1, 1.2, 6.0], [0, 0.85, 0.2], 48] },
  final: { from: [[0, 1.15, 5.5], [0, 0.8, 0.4], 48], to: [[0, 1.1, 5.8], [0, 0.75, 0.4], 48] },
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

function cameraAt(frame: number, t: number): CameraShotState {
  const { id, p } = shotAt(frame);
  const c = CAM[id];
  const e = smoothstep(clamp01(p));
  const pos: V3 = [lerp(c.from[0][0], c.to[0][0], e), lerp(c.from[0][1], c.to[0][1], e), lerp(c.from[0][2], c.to[0][2], e)];
  const lookAt: V3 = [lerp(c.from[1][0], c.to[1][0], e), lerp(c.from[1][1], c.to[1][1], e), lerp(c.from[1][2], c.to[1][2], e)];
  // impact shake: salute boom, tip contact, water rush
  const shakes: Array<[number, number]> = [[BEATS.fired, 0.05], [BEATS.side, 0.035], [BEATS.poured, 0.025]];
  for (const [at, amp] of shakes) {
    const dt = t - at;
    if (dt >= 0 && dt < 0.45) {
      const decay = Math.exp(-dt * 9) * amp;
      pos[0] += Math.sin(frame * 2.4) * decay;
      pos[1] += Math.cos(frame * 2.9) * decay;
    }
  }
  return { pos, lookAt, fov: c.from[2] + 4 };
}

const SceneContent: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  const B = BEATS;
  const cam = cameraAt(frame, t);
  const camYaw = cameraYawFromState(cam);
  const { id: shot, local } = shotAt(frame);
  const ship = shipStateAt(t, frame);
  const dusk = seg(t, B.sank, B.end);

  const chr = (
    key: string,
    archetype: React.ComponentProps<typeof StickmanCharacter>['archetype'],
    pos: V3, p: CharacterPoseState, expr: ExpressionName | FaceParams,
    height = 0.92, flip: 1 | -1 = 1, headwear?: 'crown' | 'sailor_cap' | 'cap',
  ) => (
    <StickmanCharacter
      key={key} frame={frame} seed={key.length * 13 + 7} position={pos} cameraYaw={camYaw}
      view="three_quarter" flip={flip} archetype={archetype} pose={alive(p, frame, key.length * 3 + 1, 1.1)}
      expression={expr} hatOn={false} headwear={headwear} height={height} renderOrder={6} shadow={false}
    />
  );

  const admiralExpr = exprTrack([
    [0, 'proud'], [B.tinyIssue, 'curious'], [B.topHeavy, 'wary'], [B.ran, 'frustrated'],
    [B.tilted, 'terrified'], [B.stopTest, 'angry'], [B.unsafe, 'wary'], [B.launch, 'proud'],
    [B.fired, 'happy'], [B.breeze, 'curious'], [B.tipped, 'shocked'], [B.poured, 'terrified'],
  ], t);

  // deck sailors: runners during test, grabbers during tilt/tip
  const deckCrew = () => {
    if (shot === 'runtest') {
      return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const row = i % 2;
        const phase = (t - B.ran) * 1.95 + i * 0.85;
        const x = Math.sin(phase) * 0.95;
        const dir: 1 | -1 = Math.cos(phase) >= 0 ? 1 : -1;
        const expr: ExpressionName = t > B.upright - 0.6 ? 'wary' : 'frustrated';
        return chr(`runner${i}`, 'sailor', [x, 0.12, row ? 0.3 : 0.44], poses.run(frame, i), expr, 0.95, dir, 'sailor_cap');
      });
    }
    if (shot === 'tiltstop' || shot === 'tip') {
      return [-0.85, -0.3, 0.3, 0.8].map((x, i) =>
        chr(`grab${i}`, 'sailor', [x, 0.09, 0.14], poses.grab(frame, i * 2), 'terrified', 0.95, -1, 'sailor_cap'));
    }
    if (shot === 'salute') {
      return [-0.55, 0.05, 0.6].map((x, i) =>
        chr(`gun${i}`, 'sailor', [x, 0.09, 0.14],
          t < B.fired ? poses.shove(frame, i) : poses.coverEars(frame, i),
          t < B.fired ? 'frustrated' : 'shocked', 0.95, 1, 'sailor_cap'));
    }
    if (shot === 'build' || shot === 'gold' || shot === 'launch') {
      return [-0.6, 0.45].map((x, i) =>
        chr(`deck${i}`, 'sailor', [x, 0.09, 0.14], poses.salute(frame, i), 'proud', 0.95, 1, 'sailor_cap'));
    }
    return null;
  };

  const crowd = (mode: 'cheer' | 'gasp' | 'still') =>
    [-1.02, -0.74, -0.46, -0.16, 0.14, 0.44, 0.74, 1.02].map((x, i) => {
      const arch = (['townsfolk', 'coworker_a', 'marites', 'coworker_c'] as const)[i % 4];
      const p = mode === 'cheer' ? poses.cheer(frame, i)
        : mode === 'gasp' ? poses.gasp(frame, i)
        : pose(P.idle, { torsoLean: 0.06, headRot: 0.1, leftHandTarget: { x: -58, y: 96 }, rightHandTarget: { x: 58, y: 96 } });
      const expr: ExpressionName = mode === 'cheer' ? 'happy' : mode === 'gasp' ? 'shocked' : 'disappointed';
      return chr(`crowd${i}`, arch, [x, 0.12, 1.5 + (i % 2) * 0.16], p, expr, 1.0, i % 2 ? -1 : 1);
    });

  return (
    <>
      <CameraSync cam={cam} />
      <HarborWorld frame={frame} dusk={dusk} />
      <Ship frame={frame} state={ship}>{deckCrew()}</Ship>
      <FloatingDebris frame={frame} amount={seg(t, B.sank, B.without)} />

      {/* single light breeze: one leaf spirals past */}
      {between(t, B.breeze - 0.2, B.tipped + 0.8) && (() => {
        const p = clamp01((t - B.breeze + 0.2) / 3);
        return (
          <mesh position={[lerp(-1.5, 1.4, p), 2.5 - p * 0.9 + Math.sin(frame * 0.22) * 0.09, 0.9]}
            rotation={[frame * 0.11, frame * 0.07, frame * 0.13]}>
            <planeGeometry args={[0.11, 0.07]} />
            <meshBasicMaterial color="#7da95c" side={2} />
          </mesh>
        );
      })()}

      {/* ---- shot staging ---- */}
      {shot === 'build' && (
        <>
          {/* scaffold platform + hammering shipwrights (hook action, frame 1) */}
          <mesh position={[-0.95, 0.52, 0.62]} material={undefined}>
            <boxGeometry args={[0.85, 0.07, 0.5]} />
            <meshToonMaterial color="#7a5a3c" />
          </mesh>
          {chr('wright1', 'coworker_a', [-1.12, 0.56, 0.62], poses.hammer(frame, 1), 'frustrated', 0.92, 1)}
          {chr('wright2', 'coworker_c', [-0.68, 0.56, 0.7], poses.hammer(frame, 5), 'proud', 0.92, 1)}
          {chr('admiral', 'admiral', [0.72, 0.12, 1.45],
            t < B.powerful ? poses.present(frame) : poses.salute(frame, 2), admiralExpr, 0.98, -1, 'cap')}
          {/* wood chips flying from hammer contact */}
          {[0, 1, 2].map((i) => {
            const p = ((frame * 0.045 + i / 3) % 1);
            return (
              <mesh key={i} position={[-0.82 + p * 0.3, 0.95 + Math.sin(p * Math.PI) * 0.22 - p * 0.3, 0.66]} rotation={[frame * 0.2 + i, 0, frame * 0.15]}>
                <boxGeometry args={[0.045, 0.02, 0.02]} />
                <meshBasicMaterial color="#c9a06a" transparent opacity={1 - p} />
              </mesh>
            );
          })}
        </>
      )}

      {shot === 'gold' && (
        <>
          <mesh position={[0.98, 0.85, 0.62]}>
            <boxGeometry args={[0.52, 0.07, 0.5]} />
            <meshToonMaterial color="#7a5a3c" />
          </mesh>
          {chr('polisher', 'coworker_b', [0.98, 0.89, 0.62], poses.polish(frame), 'proud', 0.92, 1)}
          {chr('admiral', 'admiral', [-0.95, 0.12, 1.45], poses.present(frame), admiralExpr, 0.98, 1, 'cap')}
        </>
      )}

      {shot === 'cannons' && (
        <>
          {[-0.72, -0.05, 0.62].map((x, i) =>
            chr(`loader${i}`, 'sailor', [x, 0.12, 1.05], poses.shove(frame, i * 3), 'frustrated', 0.9, 1, 'sailor_cap'))}
          {chr('admiral', 'admiral', [1.15, 0.12, 1.4],
            pose(P.idle, {
              rightHandTarget: { x: -96 + Math.sin(frame * 0.09) * 26, y: -30 }, rightHandStyle: 'point',
              leftHandTarget: { x: -60, y: 100 }, headRot: -0.08,
            }), 'proud', 0.98, -1, 'cap')}
        </>
      )}

      {shot === 'topheavy' && (
        <>
          {chr('admiral', 'admiral', [-0.85, 0.12, 1.45],
            poses.oneFinger(frame, seg(t, B.topHeavy - 0.4, B.topHeavy + 0.4)), admiralExpr, 1.0, 1, 'cap')}
          {chr('official1', 'admiral', [0.75, 0.12, 1.45], poses.nervous(frame, 3), 'wary', 0.95, -1, 'cap')}
          {chr('official2', 'townsfolk', [1.18, 0.12, 1.5], poses.gasp(frame, 6), 'shocked', 0.92, -1)}
          {/* plumb line from mast showing the lean */}
          <group position={[0.08, 3.32, 0.35]} rotation={[0, 0, Math.sin((t - B.tinyIssue) * 2.6) * 0.3 * seg(t, B.tinyIssue, B.topHeavy)]}>
            <mesh position={[0, -0.55, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 1.1, 6]} />
              <meshBasicMaterial color="#2c2218" />
            </mesh>
            <mesh position={[0, -1.14, 0]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <meshBasicMaterial color="#8a6a34" />
            </mesh>
          </group>
        </>
      )}

      {(shot === 'runtest' || shot === 'tiltstop') && (
        <>
          {chr('admiral', 'admiral', [-0.88, 0.12, 1.45],
            shot === 'tiltstop' && t >= B.stopTest - 0.3 ? poses.stopSignal(local) : poses.grab(frame, 4),
            admiralExpr, 0.98, 1, 'cap')}
          {chr('official1', 'townsfolk', [1.1, 0.12, 1.48], poses.gasp(frame, 8), 'terrified', 0.92, -1)}
        </>
      )}

      {shot === 'tellking' && (
        <>
          {/* officials huddle left, king on throne right */}
          {[-1.15, -0.78].map((x, i) =>
            chr(`off${i}`, 'admiral', [x, 0.12, 1.45], poses.nervous(frame, i * 4, 0.4), 'wary', 0.95, 1, 'cap'))}
          {(() => {
            // brave official steps forward, shrinks back (twice, smaller second time)
            const step = Math.sin(clamp01((t - B.unsafe - 0.6) / 2.6) * Math.PI);
            return chr('brave', 'admiral', [lerp(-0.35, 0.28, step), 0.12, 1.42],
              poses.nervous(frame, 9, step * 0.9), step > 0.55 ? 'terrified' : 'wary', 0.97, 1, 'cap');
          })()}
          <mesh position={[0.74, 0.38, 1.32]}>
            <boxGeometry args={[0.55, 0.55, 0.4]} />
            <meshToonMaterial color="#7a1f2b" />
          </mesh>
          <mesh position={[0.74, 0.94, 1.18]}>
            <boxGeometry args={[0.55, 0.85, 0.12]} />
            <meshToonMaterial color="#5f1622" />
          </mesh>
          {chr('king', 'king', [0.74, 0.64, 1.38],
            pose(P.sit, {
              torsoLean: -0.05, headRot: -0.1 + Math.sin(frame * 0.03) * 0.03,
              rightHandTarget: { x: 66, y: 62 }, rightHandStyle: 'open',
              leftHandTarget: { x: -66, y: 62 }, leftHandStyle: 'open',
            }), 'smug', 1.0, -1, 'crown')}
        </>
      )}

      {shot === 'demand' && (
        <>
          <mesh position={[0.82, 0.38, 1.25]}>
            <boxGeometry args={[0.55, 0.55, 0.4]} />
            <meshToonMaterial color="#7a1f2b" />
          </mesh>
          {chr('king', 'king', [0.82, 0.12, 1.48], poses.demand(frame), 'angry', 1.02, -1, 'crown')}
          {[-0.95, -0.5].map((x, i) =>
            chr(`hoist${i}`, 'sailor', [x, 0.12, 1.1],
              pose(P.idle, {
                torsoLean: 0.18 + Math.sin(frame * 0.14 + i * 2) * 0.07, headRot: -0.16,
                leftHandTarget: { x: -34, y: -84 + Math.sin(frame * 0.28 + i * 2) * 30 }, leftHandStyle: 'grip',
                rightHandTarget: { x: 34, y: -84 + Math.cos(frame * 0.28 + i * 2) * 30 }, rightHandStyle: 'grip',
              }), 'frustrated', 0.9, 1, 'sailor_cap'))}
          {chr('admiral', 'admiral', [0.35, 0.12, 1.45], poses.nervous(frame, 5, 0.7), 'terrified', 0.95, 1, 'cap')}
        </>
      )}

      {shot === 'launch' && crowd('cheer')}
      {shot === 'salute' && (
        <>
          {chr('admiral', 'admiral', [1.05, 0.12, 1.45],
            t < B.breeze ? poses.salute(frame, 1) : poses.gasp(frame, 2), admiralExpr, 0.98, -1, 'cap')}
          {[-0.95, -0.62].map((x, i) =>
            chr(`watch${i}`, 'townsfolk', [x, 0.12, 1.48],
              t < B.breeze ? poses.cheer(frame, i + 3) : poses.gasp(frame, i), t < B.breeze ? 'happy' : 'curious', 0.88, 1))}
        </>
      )}
      {(shot === 'tip' || shot === 'pour') && crowd('gasp')}
      {shot === 'sink' && crowd('gasp')}
      {shot === 'final' && crowd('still')}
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
      position: 'absolute', left: 70, right: 130, top: 1490, display: 'flex', justifyContent: 'center',
      pointerEvents: 'none', zIndex: 30,
    }}>
      <div style={{
        fontFamily: '"Arial Rounded MT Bold", "Nunito", "Montserrat", Arial, sans-serif',
        fontWeight: 900, fontSize: active.text.length > 16 ? 56 : 64, lineHeight: 1.08,
        textAlign: 'center', color: active.highlight ? '#ffe135' : '#ffffff',
        backgroundColor: '#181527', borderRadius: 999, padding: '14px 38px 18px',
        transform: `scale(${(0.84 + 0.16 * pop).toFixed(4)})`,
      }}>
        {active.text}
      </div>
    </div>
  );
};

export const VasaComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: '#bcd9ef', width, height, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/vasa_master.mp3')} />
      <ThreeCanvas width={width} height={height} dpr={1} camera={{ fov: 48, near: 0.1, far: 100, position: [-0.5, 1.7, 5.2] }}>
        <SceneContent frame={frame} t={t} />
      </ThreeCanvas>
      <Captions />
    </AbsoluteFill>
  );
};
