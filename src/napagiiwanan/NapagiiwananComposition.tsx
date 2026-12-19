// NapagiiwananComposition: "Hindi Ka Napag-iiwanan, Pagod Ka Lang" — 69.71s quiet emotional short.
// CORRECTIONS APPLIED (user feedback on Marco render):
//  1. Character animation PRIMARY, camera secondary: every character is continuously alive
//     (breathing, blinking, eye/brow micro-motion, head tilts, limb micro-motion) plus
//     keyframed action poses blended smoothly. Camera only drifts slowly and follows action.
//  2. Sparse set, no overflow: one bedroom, few large props, safe margins everywhere.
//  3. Vignettes = one clear subject each inside a single phone-post panel.

import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { BEATS } from './napagiiwananTimeline';
import timing from './narration-timing.json';
import {
  BedroomWorld, BillsProp, CoinProp, DiplomaProp, GradCapProp, HeartProp,
  HouseProp, MotorProp, PhoneProp, WalletProp,
} from './BedroomWorld';
import { StickmanCharacter } from '../engine/StickmanCharacter';
import { CameraShotState, CameraSync, cameraYawFromState } from '../engine/CinematicCamera';
import { CharacterPoseState, POSE_PRESETS, interpolatePose } from '../engine/CharacterPoseController';
import { EXPRESSION_PRESETS, ExpressionName, FaceParams, interpolateExpression } from '../engine/FacialExpressionController';
import { clamp01, easeOutBack, lerp, lerpVec3, smoothstep } from '../engine/motionMath';

type V3 = [number, number, number];
const seg = (t: number, a: number, b: number) => smoothstep(clamp01((t - a) / (b - a)));
const between = (t: number, a: number, b: number) => t >= a && t < b;
const P = POSE_PRESETS;
const pose = (base: CharacterPoseState, over: Partial<CharacterPoseState>): CharacterPoseState => ({ ...base, ...over });
const blend = (a: CharacterPoseState, b: CharacterPoseState, t: number) => interpolatePose(a, b, smoothstep(clamp01(t)));

/** Continuous life layer: breathing, sway, limb/head micro-motion on EVERY character, every frame. */
function alive(base: CharacterPoseState, frame: number, seed: number, amp = 1): CharacterPoseState {
  const b = Math.sin(frame * 0.045 + seed * 1.7);          // breath ~4.6s cycle
  const s = Math.sin(frame * 0.021 + seed * 3.1);          // slow sway
  const h = Math.sin(frame * 0.033 + seed * 5.3);          // head drift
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

/** Expression track: smooth interpolation between named expressions at beat times. */
function exprTrack(keys: Array<[number, ExpressionName]>, t: number, pupil?: [number, number]): FaceParams {
  let cur = EXPRESSION_PRESETS[keys[0][1]];
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const p = seg(t, keys[i][0] - 0.55, keys[i][0] + 0.25);
      cur = interpolateExpression(keys[i - 1][1], keys[i][1], p);
      break;
    }
    cur = EXPRESSION_PRESETS[keys[i][1]];
  }
  if (pupil) cur = { ...cur, pupilX: pupil[0], pupilY: pupil[1] };
  return cur;
}

// ---------- hero poses (all frame-animated) ----------
const heroPoses = {
  /** holding phone with both hands, thumb scrolling */
  scroll: (frame: number) => pose(P.sit, {
    torsoLean: 0.1, headRot: 0.1, headOffsetY: 6,
    leftHandTarget: { x: -34, y: 62 }, rightHandTarget: { x: 36, y: 58 + Math.sin(frame * 0.34) * 17 },
    leftHandStyle: 'grip', rightHandStyle: 'grip',
    leftFootTarget: { x: -54, y: 132 }, rightFootTarget: { x: 56, y: 132 },
  }),
  /** thumb taps the like button */
  tapLike: (frame: number) => {
    const tap = Math.max(0, Math.sin(frame * 0.42));
    return pose(P.sit, {
      torsoLean: 0.1, headRot: 0.08, headOffsetY: 5,
      leftHandTarget: { x: -34, y: 62 }, rightHandTarget: { x: 30 - tap * 7, y: 66 - tap * 12 },
      leftHandStyle: 'grip', rightHandStyle: 'point',
      leftFootTarget: { x: -54, y: 132 }, rightFootTarget: { x: 56, y: 132 },
    });
  },
  /** phone lowered to lap, shoulders dropping */
  lowered: pose(P.sit, {
    torsoLean: 0.14, headRot: 0.2, headOffsetY: 12, hipOffsetY: 44,
    leftHandTarget: { x: -46, y: 104 }, rightHandTarget: { x: 48, y: 106 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    leftFootTarget: { x: -56, y: 134 }, rightFootTarget: { x: 58, y: 134 },
  }),
  /** looking around the room: head sweeps, body follows a little */
  lookAround: (frame: number) => {
    const sweep = Math.sin(frame * 0.026);
    return pose(P.sit, {
      torsoLean: sweep * 0.07, headRot: sweep * 0.34, headOffsetY: 2,
      leftHandTarget: { x: -58, y: 100 }, rightHandTarget: { x: 58, y: 100 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -56, y: 134 }, rightFootTarget: { x: 58, y: 134 },
    });
  },
  /** counting coins one by one on the bed */
  counting: (frame: number) => {
    const cyc = (frame % 26) / 26;
    const reach = Math.sin(cyc * Math.PI);
    return pose(P.sit, {
      torsoLean: 0.2, headRot: 0.24, headOffsetY: 12,
      leftHandTarget: { x: -52, y: 96 },
      rightHandTarget: { x: 26 + reach * 44, y: 96 - reach * 20 },
      leftHandStyle: 'open', rightHandStyle: 'point',
      leftFootTarget: { x: -56, y: 134 }, rightFootTarget: { x: 58, y: 134 },
    });
  },
  /** slumped, head in hands */
  headHands: (frame: number) => pose(P.sit, {
    torsoLean: 0.3 + Math.sin(frame * 0.04) * 0.02, headRot: 0.34, headOffsetY: 20, hipOffsetY: 48,
    leftHandTarget: { x: -40, y: -28 }, rightHandTarget: { x: 42, y: -24 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    leftFootTarget: { x: -58, y: 136 }, rightFootTarget: { x: 60, y: 136 },
  }),
  /** hand on chest, deep breath */
  chest: (frame: number) => {
    const br = Math.sin(frame * 0.035);
    return pose(P.sit, {
      torsoLean: 0.04 - br * 0.03, headRot: -0.04 - br * 0.03, headOffsetY: 2 - br * 3,
      leftHandTarget: { x: -56, y: 100 }, rightHandTarget: { x: 8, y: 38 - br * 5 },
      leftHandStyle: 'open', rightHandStyle: 'open',
      leftFootTarget: { x: -56, y: 134 }, rightFootTarget: { x: 58, y: 134 },
    });
  },
  /** resting, hands loose, slow breath */
  rest: pose(P.sit, {
    torsoLean: 0.05, headRot: 0.03, headOffsetY: 3,
    leftHandTarget: { x: -56, y: 102 }, rightHandTarget: { x: 56, y: 102 },
    leftHandStyle: 'open', rightHandStyle: 'open',
    leftFootTarget: { x: -56, y: 134 }, rightFootTarget: { x: 58, y: 134 },
  }),
};

function heroPoseAt(t: number, frame: number): CharacterPoseState {
  const B = BEATS;
  let p: CharacterPoseState;
  if (t < B.phone) p = blend(heroPoses.lowered, heroPoses.scroll(frame), seg(t, B.open + 1.2, B.phone));
  else if (t < B.likes) p = heroPoses.scroll(frame);
  else if (t < B.happy) p = blend(heroPoses.scroll(frame), heroPoses.tapLike(frame), seg(t, B.likes, B.likes + 0.5));
  else if (t < B.lower) p = blend(heroPoses.tapLike(frame), heroPoses.scroll(frame), seg(t, B.happy, B.happy + 0.6));
  else if (t < B.lookLife) p = blend(heroPoses.scroll(frame), heroPoses.lowered, seg(t, B.lower, B.lookLife - 0.4));
  else if (t < B.coins) p = blend(heroPoses.lowered, heroPoses.lookAround(frame), seg(t, B.lookLife, B.lookLife + 0.8));
  else if (t < B.askSelf) p = blend(heroPoses.lookAround(frame), heroPoses.counting(frame), seg(t, B.coins, B.coins + 0.7));
  else if (t < B.wholeStory) p = blend(heroPoses.counting(frame), heroPoses.headHands(frame), seg(t, B.askSelf + 0.6, B.umuusad + 0.8));
  else if (t < B.highlight) p = blend(heroPoses.headHands(frame), heroPoses.lowered, seg(t, B.wholeStory, B.wholeStory + 1.2));
  else if (t < B.minsan) p = heroPoses.lowered;
  else if (t < B.echo1) p = blend(heroPoses.lowered, heroPoses.chest(frame), seg(t, B.minsan + 0.4, B.hindiTalaga + 0.8));
  else p = blend(heroPoses.chest(frame), heroPoses.rest, seg(t, B.echo1 + 1.5, B.pagod2));
  return alive(p, frame, 3, 1);
}

// ---------- slow, secondary camera ----------
const CAM_KEYS: Array<[number, V3, V3, number]> = [
  [0, [-0.42, 1.86, 4.7], [-0.52, 1.62, 0], 46],
  [5.73, [-0.18, 1.92, 5.9], [-0.25, 1.66, -0.2], 46],
  [14.75, [0.1, 1.95, 6.25], [0.02, 1.7, -0.3], 46],
  [22.4, [-0.05, 1.92, 6.0], [-0.3, 1.62, -0.2], 46],
  [30.86, [-0.28, 1.85, 5.5], [-0.48, 1.45, 0], 46],
  [36.38, [-0.4, 1.88, 5.05], [-0.55, 1.66, 0], 45],
  [44.43, [0.05, 1.95, 6.15], [0.05, 1.72, -0.3], 46],
  [54.42, [0, 1.98, 6.35], [0, 1.74, -0.3], 46],
  [62.57, [-0.2, 1.9, 5.7], [-0.4, 1.64, -0.1], 46],
  [69.71, [-0.05, 2.0, 6.55], [-0.15, 1.6, -0.3], 46],
];

function getCamera(t: number): CameraShotState {
  let pos: V3 = CAM_KEYS[0][1]; let lookAt: V3 = CAM_KEYS[0][2]; let fov = CAM_KEYS[0][3];
  for (let i = 1; i < CAM_KEYS.length; i++) {
    if (t <= CAM_KEYS[i][0]) {
      const [t0, p0, l0, f0] = CAM_KEYS[i - 1];
      const [t1, p1, l1, f1] = CAM_KEYS[i];
      const p = smoothstep(clamp01((t - t0) / Math.max(0.001, t1 - t0)));
      pos = lerpVec3(p0, p1, p); lookAt = lerpVec3(l0, l1, p); fov = lerp(f0, f1, p);
      break;
    }
    pos = CAM_KEYS[i][1]; lookAt = CAM_KEYS[i][2]; fov = CAM_KEYS[i][3];
  }
  return { pos, lookAt, fov };
}

// ---------- vignette panel (one subject at a time) ----------
const Panel: React.FC<{
  pos: V3; scale: number; bg: string; frame: number; children: React.ReactNode;
}> = ({ pos, scale, bg, frame, children }) => (
  <group position={[pos[0], pos[1] + Math.sin(frame * 0.03) * 0.02, pos[2]]} scale={scale}>
    <mesh position={[0, 0, -0.04]}>
      <boxGeometry args={[1.34, 1.66, 0.07]} />
      <meshBasicMaterial color="#f4f1ea" />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <planeGeometry args={[1.22, 1.54]} />
      <meshBasicMaterial color={bg} />
    </mesh>
    {/* post header dots */}
    <mesh position={[-0.48, 0.66, 0.02]}><circleGeometry args={[0.07, 16]} /><meshBasicMaterial color="#c9cedb" /></mesh>
    <mesh position={[-0.22, 0.66, 0.02]}><planeGeometry args={[0.42, 0.07]} /><meshBasicMaterial color="#aab2c4" /></mesh>
    {children}
  </group>
);

const SceneContent: React.FC<{ frame: number; t: number }> = ({ frame, t }) => {
  const B = BEATS;
  const cam = getCamera(t);
  const camYaw = cameraYawFromState(cam);

  const dawn = seg(t, B.echo1, B.end);
  const lamp = 1 - seg(t, B.echo2, B.end) * 0.45;
  const phoneHeld = t < B.lower ? seg(t, B.open + 1.2, B.phone) : 1 - seg(t, B.lower, B.lookLife - 0.4);
  const phonePos: V3 = [
    lerp(0.28, -0.34, phoneHeld),
    lerp(0.8, 1.16 + Math.sin(frame * 0.045) * 0.012, phoneHeld),
    lerp(0.32, 0.42, phoneHeld),
  ];
  const phoneScreen = t < B.grad ? '#bcd8ff' : t < B.job ? '#ffe9a8' : t < B.motor ? '#bfe3ff'
    : t < B.wedding ? '#ffd9c4' : t < B.happy ? '#ffc4d6' : '#9fc4ee';

  const heroExpr = exprTrack([
    [0, 'resigned'], [B.phone, 'deadpan'], [B.grad, 'curious'], [B.happy, 'happy'],
    [B.lower, 'disappointed'], [B.room, 'resigned'], [B.coins, 'disappointed'],
    [B.umuusad, 'frustrated'], [B.wholeStory, 'curious'], [B.iyak, 'disappointed'],
    [B.highlight, 'resigned'], [B.hindiTalaga, 'neutral'], [B.echo1, 'neutral'], [B.end, 'happy'],
  ], t, t < B.lower ? [0.35, 0.55] : t < B.coins ? [Math.sin(frame * 0.026) * 0.8, 0.1] : [0, 0.25]);

  // vignette state
  const postKind = t < B.job ? 'grad' : t < B.motor ? 'job' : t < B.wedding ? 'motor' : 'wedding';
  const postScale = between(t, B.grad - 0.4, B.happy + 0.9)
    ? easeOutBack(clamp01((t - (B.grad - 0.4)) / 0.45), 1.6) * (1 - seg(t, B.happy + 0.3, B.happy + 0.9))
    : 0;
  const hiddenKind = t < B.pagodNila ? 'utang' : t < B.iyak ? 'pagod' : 'iyak';
  const hiddenScale = between(t, B.utang - 0.4, B.highlight)
    ? easeOutBack(clamp01((t - (B.utang - 0.4)) / 0.45), 1.6) * (1 - seg(t, B.highlight - 0.6, B.highlight))
    : 0;
  const metaphor = between(t, B.highlight, B.minsan + 0.6)
    ? easeOutBack(clamp01((t - B.highlight) / 0.5), 1.5) * (1 - seg(t, B.minsan, B.minsan + 0.6))
    : 0;

  const mini = (
    key: string,
    archetype: React.ComponentProps<typeof StickmanCharacter>['archetype'],
    pos: V3, p: CharacterPoseState, expr: ExpressionName | FaceParams, height = 1.08, flip: 1 | -1 = 1,
  ) => (
    <StickmanCharacter
      key={key} frame={frame} seed={key.length * 11 + 5} position={pos} cameraYaw={camYaw}
      view="three_quarter" flip={flip} archetype={archetype} pose={alive(p, frame, key.length * 3, 1.15)}
      expression={expr} hatOn={false} height={height} renderOrder={6} shadow={false}
    />
  );

  const capToss = between(t, B.grad + 0.7, B.grad + 1.9) ? Math.sin(seg(t, B.grad + 0.7, B.grad + 1.9) * Math.PI) : 0;
  const likeHearts = between(t, B.likes, B.happy + 0.4);

  return (
    <>
      <CameraSync cam={cam} />
      <BedroomWorld frame={frame} dawn={dawn} lamp={lamp} phoneGlow={phoneHeld} phoneGlowPos={phonePos} />

      {/* hero seated on bed edge */}
      <StickmanCharacter
        frame={frame} seed={7} position={[-0.58, 0.44, 0.3]} cameraYaw={camYaw}
        view="three_quarter" flip={1} archetype="nestor" pose={heroPoseAt(t, frame)}
        expression={heroExpr} hatOn={false} height={2.08} renderOrder={5}
      />
      <PhoneProp
        pos={phonePos}
        rot={[lerp(-Math.PI / 2 + 0.15, -0.38, phoneHeld), 0, lerp(0.25, 0.04, phoneHeld)]}
        screen={phoneScreen} glow={0.25 + phoneHeld * 0.75} scale={0.62}
      />

      {/* like hearts popping from the phone */}
      {likeHearts && [0, 1, 2].map((i) => {
        const p = ((frame * 0.022 + i / 3) % 1);
        return (
          <HeartProp
            key={i}
            pos={[-0.18 + p * 0.22 + Math.sin(frame * 0.09 + i * 2.4) * 0.08, 1.38 + p * 0.7, 0.55]}
            scale={0.55 + p * 0.5} opacity={0.95 * (1 - p)}
          />
        );
      })}

      {/* wallet + coins for the counting beat */}
      {between(t, B.coins - 0.6, B.askSelf + 0.8) && (
        <>
          <WalletProp pos={[-0.98, 0.82, 0.42]} rot={[-0.5, 0.15, 0]} open={seg(t, B.coins - 0.4, B.coins + 0.4)} />
          {[0, 1, 2, 3, 4].map((i) => {
            const counted = seg(t, B.coins + 0.5 + i * 0.52, B.coins + 0.85 + i * 0.52);
            return (
              <CoinProp
                key={i}
                pos={[lerp(-0.86, -0.24 + (i % 3) * 0.15, counted), 0.78 + Math.sin(counted * Math.PI) * 0.09, 0.52 + Math.floor(i / 3) * 0.14]}
                rot={[Math.PI / 2.3, 0, counted * 2]}
              />
            );
          })}
        </>
      )}

      {/* ---- phone-post vignette: ONE subject at a time ---- */}
      {postScale > 0.02 && (
        <Panel pos={[0.6, 2.38, -0.72]} scale={postScale * 0.84} bg={postKind === 'grad' ? '#ffe9a8' : postKind === 'job' ? '#cfe4f5' : postKind === 'motor' ? '#bfe0d8' : '#ffd9c4'} frame={frame}>
          {postKind === 'grad' && (
            <>
              {mini('grad', 'coworker_a', [-0.08, -0.74, 0.06],
                pose(P.idle, {
                  torsoLean: Math.sin(frame * 0.09) * 0.06,
                  leftHandTarget: { x: -95, y: -70 + Math.sin(frame * 0.16) * 16 },
                  rightHandTarget: { x: 95, y: -78 + Math.cos(frame * 0.16) * 16 },
                  leftHandStyle: 'open', rightHandStyle: 'open',
                  hipOffsetY: -Math.abs(Math.sin(frame * 0.14)) * 10,
                }), 'happy', 1.22)}
              <GradCapProp pos={[0.05, 0.18 + capToss * 0.3, 0.1]} rot={[capToss * 2.4, 0, capToss * 1.2]} />
              <DiplomaProp pos={[-0.42, -0.3, 0.1]} rot={[0, 0, Math.sin(frame * 0.08) * 0.12]} />
            </>
          )}
          {postKind === 'job' && (
            <>
              {mini('job', 'coworker_b', [0, -0.72, 0.06],
                pose(P.idle, {
                  torsoLean: 0.08,
                  leftHandTarget: { x: -46, y: 52 + Math.sin(frame * 0.5) * 9 },
                  rightHandTarget: { x: 46, y: 52 + Math.cos(frame * 0.5) * 9 },
                  leftHandStyle: 'point', rightHandStyle: 'point',
                  headRot: Math.sin(frame * 0.05) * 0.07,
                }), 'proud')}
              {/* desk + laptop + ID lanyard */}
              <mesh position={[0, -0.52, 0.12]}><boxGeometry args={[0.95, 0.07, 0.3]} /><meshBasicMaterial color="#5a4230" /></mesh>
              <mesh position={[0, -0.36, 0.1]} rotation={[-0.25, 0, 0]}><boxGeometry args={[0.52, 0.36, 0.04]} /><meshBasicMaterial color="#2b3040" /></mesh>
              <mesh position={[0, -0.36, 0.13]} rotation={[-0.25, 0, 0]}><planeGeometry args={[0.46, 0.3]} /><meshBasicMaterial color="#9fd4ff" /></mesh>
              <mesh position={[0, -0.08, 0.14]}><planeGeometry args={[0.13, 0.18]} /><meshBasicMaterial color="#f4c542" /></mesh>
            </>
          )}
          {postKind === 'motor' && (
            <>
              <MotorProp pos={[0, -0.78, 0.05]} lean={Math.sin(frame * 0.07) * 0.05} wheelSpin={-frame * 0.35} />
              {mini('motor', 'coworker_c', [-0.05, -0.42 + Math.abs(Math.sin(frame * 0.3)) * 0.03, 0.12],
                pose(P.drive, {
                  torsoLean: 0.22, headRot: -0.1 + Math.sin(frame * 0.06) * 0.05,
                  leftHandTarget: { x: -58, y: 18 }, rightHandTarget: { x: 62, y: 14 },
                }), 'happy', 0.98)}
              {[0, 1, 2].map((i) => {
                const p = ((frame * 0.05 + i / 3) % 1);
                return (
                  <mesh key={i} position={[0.55 - p * 1.1, -0.62 + i * 0.16, 0.02]}>
                    <planeGeometry args={[0.3, 0.03]} />
                    <meshBasicMaterial color="#ffffff" transparent opacity={0.55 * (1 - p)} />
                  </mesh>
                );
              })}
            </>
          )}
          {postKind === 'wedding' && (
            <>
              <HouseProp pos={[0, -0.8, -0.02]} scale={0.52} />
              {mini('groom', 'coworker_b', [-0.4, -0.8, 0.18],
                pose(P.idle, {
                  torsoLean: Math.sin(frame * 0.05) * 0.05,
                  rightHandTarget: { x: 66, y: 66 }, leftHandTarget: { x: -70, y: 96 },
                }), 'happy', 0.92)}
              {mini('bride', 'marites', [0.4, -0.8, 0.18],
                pose(P.idle, {
                  torsoLean: Math.cos(frame * 0.05) * 0.05,
                  leftHandTarget: { x: -66, y: 66 }, rightHandTarget: { x: 70, y: 96 },
                }), 'happy', 0.92, -1)}
              <HeartProp pos={[0, 0.28 + Math.sin(frame * 0.08) * 0.05, 0.16]} scale={0.8} />
            </>
          )}
        </Panel>
      )}

      {/* ---- hidden side: same people at night ---- */}
      {hiddenScale > 0.02 && (
        <Panel pos={[0.6, 2.38, -0.72]} scale={hiddenScale * 0.84} bg="#232a3d" frame={frame}>
          {hiddenKind === 'utang' && (
            <>
              {mini('utang', 'coworker_b', [-0.18, -0.72, 0.06],
                pose(P.sit, {
                  torsoLean: 0.26, headRot: 0.3, headOffsetY: 16,
                  leftHandTarget: { x: -38, y: -16 }, rightHandTarget: { x: 40, y: 84 },
                }), 'disappointed')}
              <BillsProp pos={[0.34, -0.28, 0.12]} flutter={frame * 0.06} />
            </>
          )}
          {hiddenKind === 'pagod' && (
            <>
              {mini('pagod', 'coworker_a', [0, -0.72, 0.06],
                pose(P.sit, {
                  torsoLean: 0.34 + Math.sin(frame * 0.035) * 0.05,
                  headRot: 0.38 + Math.max(0, Math.sin(frame * 0.05)) * 0.14, headOffsetY: 22,
                  leftHandTarget: { x: -52, y: 88 }, rightHandTarget: { x: 54, y: 88 },
                }), 'resigned')}
              <mesh position={[0, -0.56, 0.14]}><boxGeometry args={[0.95, 0.07, 0.3]} /><meshBasicMaterial color="#3a3f52" /></mesh>
            </>
          )}
          {hiddenKind === 'iyak' && (
            <>
              {mini('iyak', 'marites', [0, -0.72, 0.06],
                pose(P.sit, {
                  torsoLean: 0.18 + Math.sin(frame * 0.16) * 0.03, headRot: 0.22, headOffsetY: 14,
                  leftHandTarget: { x: -34, y: -34 + Math.sin(frame * 0.22) * 8 },
                  rightHandTarget: { x: 52, y: 92 },
                  leftHandStyle: 'open',
                }), { ...EXPRESSION_PRESETS.disappointed, tears: 0.95, eyeOpenL: 0.4, eyeOpenR: 0.4 })}
              <mesh position={[0.4, 0.42, 0.02]}><circleGeometry args={[0.11, 18]} /><meshBasicMaterial color="#dfe9ff" transparent opacity={0.8} /></mesh>
            </>
          )}
        </Panel>
      )}

      {/* ---- metaphor: bright highlight vs heavy dark frame ---- */}
      {metaphor > 0.02 && (
        <>
          <Panel pos={[-0.66, 2.58, -0.85]} scale={metaphor * 0.68} bg="#ffe9a8" frame={frame}>
            {mini('bright', 'coworker_a', [0, -0.72, 0.06],
              pose(P.idle, {
                leftHandTarget: { x: -95, y: -70 + Math.sin(frame * 0.16) * 14 },
                rightHandTarget: { x: 95, y: -78 + Math.cos(frame * 0.16) * 14 },
                leftHandStyle: 'open', rightHandStyle: 'open',
                hipOffsetY: -Math.abs(Math.sin(frame * 0.14)) * 9,
              }), 'happy')}
            <mesh position={[0.42, 0.5, 0.02]}><circleGeometry args={[0.14, 18]} /><meshBasicMaterial color="#ffd94d" /></mesh>
          </Panel>
          <Panel pos={[0.66, 2.58, -0.85]} scale={metaphor * 0.68} bg="#232a3d" frame={frame}>
            {mini('heavy', 'nestor', [0, -0.78, 0.06],
              pose(P.sit, {
                torsoLean: 0.32, headRot: 0.36, headOffsetY: 20,
                leftHandTarget: { x: -40, y: -24 }, rightHandTarget: { x: 42, y: -20 },
              }), 'disappointed')}
            {/* weight pressing down */}
            <mesh position={[0, 0.34 - Math.sin(frame * 0.05) * 0.03, 0.08]}>
              <boxGeometry args={[0.62, 0.34, 0.3]} />
              <meshBasicMaterial color="#3a3f52" />
            </mesh>
            <mesh position={[0, 0.62 - Math.sin(frame * 0.05) * 0.03, 0.08]}>
              <torusGeometry args={[0.13, 0.035, 8, 18]} />
              <meshBasicMaterial color="#3a3f52" />
            </mesh>
          </Panel>
        </>
      )}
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
      position: 'absolute', left: 70, right: 130, top: 1375, display: 'flex', justifyContent: 'center',
      pointerEvents: 'none', zIndex: 30,
    }}>
      <div style={{
        fontFamily: '"Arial Rounded MT Bold", "Nunito", "Montserrat", Arial, sans-serif',
        fontWeight: 900, fontSize: active.text.length > 16 ? 58 : 66, lineHeight: 1.08,
        textAlign: 'center', color: active.highlight ? '#ffe9a8' : '#ffffff',
        WebkitTextStroke: '12px #181527', paintOrder: 'stroke fill',
        filter: 'drop-shadow(0px 6px 0px rgba(24,21,39,0.72))',
        transform: `scale(${(0.82 + 0.18 * pop).toFixed(4)})`,
      }}>
        {active.text}
      </div>
    </div>
  );
};

export const NapagiiwananComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: '#141a2a', width, height, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/napagiiwanan_master.mp3')} />
      <ThreeCanvas width={width} height={height} dpr={1} camera={{ fov: 46, near: 0.1, far: 100, position: [-0.42, 1.86, 4.7] }}>
        <SceneContent frame={frame} t={t} />
      </ThreeCanvas>
      <Captions />
    </AbsoluteFill>
  );
};
