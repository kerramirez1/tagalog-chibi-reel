// StruckSevenTimesComposition: All 14 deterministic animated shots, HUD badges,
// lightning flash frames, rear-view mirror eyebrow gag, flying toenail & shoe,
// 7-strike counter icons, educational lightning-rod callout, and synced captions.
// ZERO watermark (per user instruction A3).

import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { ROY_CAPTIONS, ROY_TIMELINE, STRIKE_FRAMES } from './royTimeline';
import {
  FishingPoolEnv,
  ForestTrailEnv,
  LightningBoltFX,
  LookoutRidgeEnv,
  MountainRoadEnv,
  ParkingLotEnv,
  RangerStationEnv,
  StormDiagramEnv,
} from './RoyEnvironments';
import { StickmanCharacter } from '../engine/StickmanCharacter';
import { CameraShotState, CameraSync, cameraYawFromState } from '../engine/CinematicCamera';
import { AnimatedCaption } from '../engine/AnimatedCaption';
import { CharacterWalkCycle } from '../engine/TwoBoneIK';
import { POSE_PRESETS } from '../engine/CharacterPoseController';
import {
  CharacterReaction,
  clamp01,
  directionalShake,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerpVec3,
  lightningEnvelope,
} from '../engine/motionMath';

function activeShot(frame: number) {
  for (const s of ROY_TIMELINE.shots) {
    if (frame >= s.startFrame && frame < s.endFrame) return s;
  }
  return ROY_TIMELINE.shots[ROY_TIMELINE.shots.length - 1];
}

function getCamera(frame: number): CameraShotState {
  const s = activeShot(frame);
  const lf = frame - s.startFrame;
  const dur = s.endFrame - s.startFrame;
  const p = clamp01(lf / Math.max(1, dur));

  switch (s.id) {
    case 'shot01_hook': {
      // Cold open tight on Roy -> pull back smoothly on strike -> hold thumbs up!
      const [sx, sy] = directionalShake(frame, STRIKE_FRAMES.hook, [0.4, 1, 0], 0.24, 10);
      const t = easeOutCubic(Math.min(1, lf / 48));
      return {
        pos: [lerpVec3([0.1, 2.0, 5.2], [0.25, 2.3, 7.6], t)[0] + sx, lerpVec3([0.1, 2.0, 5.2], [0.25, 2.3, 7.6], t)[1] + sy, lerpVec3([0.1, 2.0, 5.2], [0.25, 2.3, 7.6], t)[2]],
        lookAt: lerpVec3([0, 1.55, 0], [0, 1.6, -1.0], t),
        fov: 44,
      };
    }
    case 'shot02_mountains': {
      // Sweeping cinematic reveal across valley ridges toward tower!
      const t = easeInOutCubic(p);
      return { pos: lerpVec3([-2.8, 3.8, 12.6], [1.4, 2.5, 9.0], t), lookAt: lerpVec3([0, 2.2, -5.0], [0, 2.1, -2.0], t), fov: 46 };
    }
    case 'shot03_strike1_tower': {
      const [sx, sy] = directionalShake(frame, STRIKE_FRAMES.strike1, [0.5, 1, 0], 0.22, 10);
      const t = easeOutCubic(Math.min(1, lf / 65));
      return { pos: [lerpVec3([1.8, 2.9, 8.8], [0.6, 2.1, 6.2], t)[0] + sx, lerpVec3([1.8, 2.9, 8.8], [0.6, 2.1, 6.2], t)[1] + sy, lerpVec3([1.8, 2.9, 8.8], [0.6, 2.1, 6.2], t)[2]], lookAt: lerpVec3([0, 2.8, -2.5], [0.1, 1.35, 0.2], t), fov: 44 };
    }
    case 'shot04_strike2_truck': {
      const [sx, sy] = directionalShake(frame, STRIKE_FRAMES.strike2, [0.4, 1, 0], 0.2, 10);
      const t = easeInOutCubic(p);
      return { pos: [lerpVec3([0.6, 2.35, 9.2], [0.25, 2.15, 8.2], t)[0] + sx, lerpVec3([0.6, 2.35, 9.2], [0.25, 2.15, 8.2], t)[1] + sy, lerpVec3([0.6, 2.35, 9.2], [0.25, 2.15, 8.2], t)[2]], lookAt: [0.15, 1.35, -0.6], fov: 44 };
    }
    case 'shot05_strike3_distance': {
      const t = easeInOutCubic(p);
      return { pos: lerpVec3([0, 2.25, 9.4], [0, 2.15, 8.8], t), lookAt: [0, 1.5, -0.6], fov: 45 };
    }
    case 'shot06_edu_diagram': {
      const t = easeInOutCubic(p);
      return { pos: lerpVec3([-1.2, 2.9, 10.6], [0.8, 2.7, 9.6], t), lookAt: [0, 2.0, -1.2], fov: 46 };
    }
    case 'shot07_lightning_rod': {
      const t = easeOutCubic(Math.min(1, lf / 40));
      return { pos: lerpVec3([0.3, 2.3, 7.8], [0.1, 2.5, 6.5], t), lookAt: [0, 1.8, -0.5], fov: 44 };
    }
    case 'shot08_strike4_fire': {
      const [sx, sy] = directionalShake(frame, STRIKE_FRAMES.strike4, [0.5, 1, 0], 0.2, 10);
      return { pos: [0.2 + sx, 2.15 + sy, 5.4], lookAt: [0, 1.6, 0], fov: 44 };
    }
    case 'shot09_bucket': {
      const t = easeInOutCubic(p);
      return { pos: lerpVec3([-1.0, 2.1, 6.6], [1.1, 2.1, 6.4], t), lookAt: lerpVec3([-0.5, 1.4, 0], [0.8, 1.4, 0], t), fov: 44 };
    }
    case 'shot10_strike5_parking': {
      const [sx, sy] = directionalShake(frame, STRIKE_FRAMES.strike5, [0.5, 1, 0], 0.22, 10);
      return { pos: [0.15 + sx, 2.35 + sy, 9.4], lookAt: [-0.25, 1.35, -0.8], fov: 46 };
    }
    case 'shot11_strike6_fishing': {
      const [sx, sy] = directionalShake(frame, STRIKE_FRAMES.strike6, [0.4, 1, 0], 0.22, 10);
      return { pos: [-0.25 + sx, 2.3 + sy, 8.8], lookAt: [-0.45, 1.35, 0.2], fov: 44 };
    }
    case 'shot12_strike7_bear': {
      const [sx, sy] = directionalShake(frame, STRIKE_FRAMES.strike7, [0.4, 1, 0], 0.18, 10);
      const t = easeInOutCubic(p);
      return { pos: [lerpVec3([0, 2.35, 9.8], [0, 2.25, 9.1], t)[0] + sx, lerpVec3([0, 2.35, 9.8], [0, 2.25, 9.1], t)[1] + sy, lerpVec3([0, 2.35, 9.8], [0, 2.25, 9.1], t)[2]], lookAt: [0, 1.35, 0.3], fov: 46 };
    }
    case 'shot13_record': {
      const t = easeOutCubic(Math.min(1, lf / 48));
      return { pos: lerpVec3([0, 2.2, 7.8], [0, 2.05, 6.2], t), lookAt: [0, 1.65, 0], fov: 44 };
    }
    case 'shot14_eighth_bolt': {
      // Quiet slow push-in toward Roy's wary face at sunset!
      const t = easeInOutCubic(p);
      return { pos: lerpVec3([0.4, 2.25, 7.8], [0.1, 1.95, 4.4], t), lookAt: lerpVec3([0, 1.55, -0.5], [0, 1.65, 0.4], t), fov: 44 };
    }
  }
}

const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  const shot = activeShot(frame);
  const lf = frame - shot.startFrame;
  const cam = getCamera(frame);
  const camYaw = cameraYawFromState(cam);

  // Combined lightning envelope from any active strike near this frame
  const envs = Object.values(STRIKE_FRAMES).map((sf) => lightningEnvelope(frame, sf));
  const envFlash = Math.max(...envs.map((e) => e.flash));
  const envSkel = Math.max(...envs.map((e) => e.skeleton));
  const envBolt = Math.max(...envs.map((e) => e.boltVisible));

  if (shot.id === 'shot01_hook') {
    const react = CharacterReaction(frame, STRIKE_FRAMES.hook);
    const postStrike = frame >= STRIKE_FRAMES.hook + 4;
    const thumbUp = frame >= 125;
    return (
      <>
        <CameraSync cam={cam} />
        <LookoutRidgeEnv mood="storm" frame={frame} flash={envFlash} towerPos={[-1.9, 0, -5.8]} />
        <LightningBoltFX target={[0, 2.4, 0.4]} topY={10.5} visible={envBolt} seed={1} />
        <StickmanCharacter
          frame={frame}
          position={[0, 0, 0.4]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose={envSkel > 0.3 ? 'shock_jump' : thumbUp ? 'dazed_wobble' : postStrike ? 'idle' : 'idle'}
          expression={postStrike ? (thumbUp ? 'dazed' : 'shocked') : 'curious'}
          pupilTarget={postStrike ? [0, 0] : [0.2, -0.75]}
          skeletonFlash={envSkel}
          hairElectrified={postStrike ? 1 : 0}
          hatOn={!postStrike}
          hatSmoke={postStrike ? 1 : 0}
          sootAmount={postStrike ? 0.72 : 0}
          squash={react.stretch}
        />
      </>
    );
  }

  if (shot.id === 'shot02_mountains') {
    const stormShift = lf > 80;
    return (
      <>
        <CameraSync cam={cam} />
        <LookoutRidgeEnv mood={stormShift ? 'storm' : 'sunny'} frame={frame} towerPos={[0, 0, -3.8]} />
        <StickmanCharacter
          frame={frame}
          position={[0.15, 0, 0.6]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose={stormShift ? 'point_up' : 'wave'}
          expression={stormShift ? 'wary' : 'happy'}
        />
      </>
    );
  }

  if (shot.id === 'shot03_strike1_tower') {
    const hit = frame >= STRIKE_FRAMES.strike1;
    const hop = frame >= 455;
    const toenailT = clamp01((frame - 494) / 30);
    const toenailVisible = frame >= 494 && frame < 555;
    const tnX = 0.25 + toenailT * 1.9;
    const tnY = 0.22 + Math.sin(toenailT * Math.PI) * 1.65;
    return (
      <>
        <CameraSync cam={cam} />
        <LookoutRidgeEnv mood="storm" frame={frame} flash={envFlash} towerOnFire={hit ? 1 : 0} towerPos={[-0.2, 0, -4.4]} />
        <LightningBoltFX target={[0.1, 2.3, 0.4]} topY={10.5} visible={envBolt} seed={2} />
        <StickmanCharacter
          frame={frame}
          position={[0.1, hop ? Math.abs(Math.sin((frame - 455) * 0.34)) * 0.38 : 0, 0.4]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose={envSkel > 0.3 ? 'shock_jump' : hop ? 'hop_left_foot' : 'binoculars'}
          leftHandProp={hit ? 'none' : 'binoculars'}
          expression={toenailVisible ? 'disappointed' : hit ? 'frustrated' : 'curious'}
          skeletonFlash={envSkel}
          hatSmoke={hit ? 0.85 : 0}
          sootAmount={hit ? 0.65 : 0}
          missingRightShoe={toenailVisible}
        />
        {toenailVisible && (
          <mesh position={[tnX, tnY, 0.6]} rotation={[0, 0, toenailT * 14]} scale={[1.25, 0.65, 0.4]}>
            <sphereGeometry args={[0.14, 10, 10]} />
            <meshBasicMaterial color="#fff1f2" />
          </mesh>
        )}
      </>
    );
  }

  if (shot.id === 'shot04_strike2_truck') {
    const preHit = frame < STRIKE_FRAMES.strike2;
    const tx = preHit ? -1.8 + (lf / 38) * 1.15 : -0.68;
    const woke = frame >= 668;
    return (
      <>
        <CameraSync cam={cam} />
        <MountainRoadEnv
          mood="storm"
          frame={frame}
          flash={envFlash}
          truckPos={[tx, 0, -1.1]}
          truckWheelSpin={preHit ? frame * 0.25 : 0}
          truckHit={envBolt}
        />
        <LightningBoltFX target={[tx + 0.55, 2.1, -0.4]} topY={10.2} visible={envBolt} seed={3} />
        {!preHit && (
          <StickmanCharacter
            frame={frame}
            position={[tx + 1.85, 0, 0.65]}
            cameraYaw={camYaw}
            archetype="roy_ranger"
            pose={woke ? 'arms_crossed' : 'dazed_wobble'}
            expression={woke ? 'deadpan' : 'dazed'}
            eyebrowsMissing={true}
            hairGrey={0.28}
            sootAmount={0.75}
            hatSmoke={0.9}
            skeletonFlash={envSkel}
          />
        )}
      </>
    );
  }

  if (shot.id === 'shot05_strike3_distance') {
    const thirdFlash = frame >= STRIKE_FRAMES.strike3;
    const whisper = frame >= 885;
    const cwSlide = easeOutBack(clamp01((frame - 792) / 18), 1.4);
    return (
      <>
        <CameraSync cam={cam} />
        <RangerStationEnv mood="storm" frame={frame} flash={envFlash} />
        <StickmanCharacter
          frame={frame}
          position={[0, 0, 0.45]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose="arms_crossed"
          expression={thirdFlash ? 'resigned' : 'deadpan'}
          eyebrowsMissing={true}
          hairGrey={0.35}
          height={2.25}
        />
        <StickmanCharacter
          frame={frame}
          position={[-0.95 - cwSlide * 0.35, 0, -0.15]}
          cameraYaw={camYaw}
          archetype="coworker_a"
          pose={whisper ? 'whisper_lean' : thirdFlash ? 'shock_jump' : 'laugh_full'}
          expression={whisper ? 'terrified' : thirdFlash ? 'shocked' : 'uncontrollable_laughter'}
          view="three_quarter"
          flip={1}
          height={2.1}
        />
        <StickmanCharacter
          frame={frame}
          position={[0.95 + cwSlide * 0.35, 0, -0.15]}
          cameraYaw={camYaw}
          archetype="coworker_b"
          pose={whisper ? 'whisper_lean' : thirdFlash ? 'shock_jump' : 'laugh_full'}
          expression={whisper ? 'suspicious' : thirdFlash ? 'terrified' : 'uncontrollable_laughter'}
          view="three_quarter"
          flip={-1}
          height={2.1}
        />
      </>
    );
  }

  if (shot.id === 'shot06_edu_diagram') {
    return (
      <>
        <CameraSync cam={cam} />
        <StormDiagramEnv frame={frame} />
        <StickmanCharacter
          frame={frame}
          position={[0, 1.0, 0.4]}
          cameraYaw={camYaw}
          height={1.8}
          archetype="roy_ranger"
          pose="point_up"
          expression="confused"
          hairGrey={0.38}
        />
      </>
    );
  }

  if (shot.id === 'shot07_lightning_rod') {
    return (
      <>
        <CameraSync cam={cam} />
        <LookoutRidgeEnv mood="storm" frame={frame} showTower={false} />
        {/* Glowing yellow height-comparison target arrow right over tall Roy's hat! */}
        <mesh position={[0, 3.05 + Math.sin(frame * 0.25) * 0.1, 0.4]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.24, 0.52, 6]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
        <StickmanCharacter
          frame={frame}
          position={[0, 0, 0.35]}
          cameraYaw={camYaw}
          height={2.65}
          archetype="roy_ranger"
          pose="idle"
          expression="wary"
          pupilTarget={[0, -0.82]}
          hairGrey={0.4}
        />
      </>
    );
  }

  if (shot.id === 'shot08_strike4_fire') {
    const onFire = frame >= STRIKE_FRAMES.strike4 + 2;
    const douse = frame >= 1372;
    return (
      <>
        <CameraSync cam={cam} />
        <RangerStationEnv mood="interior_warm" frame={frame} flash={envFlash} />
        <LightningBoltFX target={[0, 2.2, 0.25]} topY={9.0} visible={envBolt} seed={4} />
        <StickmanCharacter
          frame={frame}
          position={[0, 0, 0.25]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose={douse ? 'douse_head' : onFire ? 'pat_head' : 'idle'}
          rightHandProp={douse ? 'wet_towel' : 'none'}
          expression={douse ? 'resigned' : onFire ? 'deadpan' : 'neutral'}
          cartoonFlame={onFire ? (douse ? 0.45 : 1.0) : 0}
          hatOn={!onFire}
          hairGrey={0.46}
          skeletonFlash={envSkel}
        />
      </>
    );
  }

  if (shot.id === 'shot09_bucket') {
    // True CharacterWalkCycle synced to distance traveled (zero foot sliding!)
    const walkDist = -1.6 + (lf / 78) * 3.1;
    const phase = (walkDist + 1.6) / 1.5;
    const wc = CharacterWalkCycle(phase, { dir: 1 });
    const base = POSE_PRESETS.carry_bucket;
    const walkPose = {
      ...base,
      torsoLean: wc.torsoLean,
      hipOffsetY: wc.hipBob,
      headRot: wc.headCounterTilt,
      leftFootTarget: { x: wc.leftFoot.x * 0.65, y: 158 + wc.leftFoot.y * 0.65 },
      rightFootTarget: { x: wc.rightFoot.x * 0.65, y: 158 + wc.rightFoot.y * 0.65 },
      leftHandTarget: { x: -72 + wc.leftHandOffset.x * 0.65, y: 112 + wc.leftHandOffset.y * 0.4 },
    };
    return (
      <>
        <CameraSync cam={cam} />
        <RangerStationEnv mood="interior_warm" frame={frame} />
        <StickmanCharacter
          frame={frame}
          position={[-2.0, 0, -1.0]}
          cameraYaw={camYaw}
          archetype="coworker_c"
          pose="thumbs_up"
          expression="proud"
          height={2.2}
        />
        <StickmanCharacter
          frame={frame}
          position={[walkDist, 0, 0.35]}
          cameraYaw={camYaw}
          view="three_quarter"
          flip={1}
          archetype="roy_ranger"
          pose={walkPose}
          rightHandProp="bucket"
          expression="resigned"
          hairGrey={0.5}
        />
      </>
    );
  }

  if (shot.id === 'shot10_strike5_parking') {
    const hit = frame >= STRIKE_FRAMES.strike5;
    const pour = frame >= 1510;
    const shoeT = clamp01((frame - 1502) / 24);
    return (
      <>
        <CameraSync cam={cam} />
        <ParkingLotEnv mood="storm" frame={frame} flash={envFlash} />
        <LightningBoltFX target={[1.15, 2.25, 0.5]} topY={10.5} visible={envBolt} seed={5} />
        <StickmanCharacter
          frame={frame}
          position={[1.15, 0, 0.5]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose={envSkel > 0.3 ? 'shock_jump' : pour ? 'douse_head' : hit ? 'dazed_wobble' : 'idle'}
          rightHandProp={pour ? 'bucket' : 'none'}
          expression={hit ? 'dazed' : 'wary'}
          skeletonFlash={envSkel}
          missingRightShoe={hit}
          hatSmoke={hit ? 1 : 0}
          sootAmount={hit ? 0.8 : 0}
          hairGrey={0.56}
        />
        {hit && shoeT < 1 && (
          <mesh position={[1.25 + shoeT * 1.9, 0.25 + Math.sin(shoeT * Math.PI) * 1.7, 0.7]} rotation={[0, 0, shoeT * 11]}>
            <boxGeometry args={[0.32, 0.16, 0.18]} />
            <meshBasicMaterial color="#2a201b" />
          </mesh>
        )}
      </>
    );
  }

  if (shot.id === 'shot11_strike6_fishing') {
    const hit = frame >= STRIKE_FRAMES.strike6;
    return (
      <>
        <CameraSync cam={cam} />
        <FishingPoolEnv mood="storm" frame={frame} flash={envFlash} />
        <LightningBoltFX target={[-1.25, 2.4, 0.7]} topY={10.2} visible={envBolt} seed={6} />
        <StickmanCharacter
          frame={frame}
          position={[-1.25, 0.26, 0.7]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose={envSkel > 0.3 ? 'shock_jump' : 'fish'}
          rightHandProp="fishing_rod"
          expression={hit ? 'shocked' : 'resigned'}
          skeletonFlash={envSkel}
          hatSmoke={hit ? 1 : 0}
          hairElectrified={hit ? 1 : 0}
          hatOn={!hit}
          hairGrey={0.62}
        />
      </>
    );
  }

  if (shot.id === 'shot12_strike7_bear') {
    const hit = frame >= STRIKE_FRAMES.strike7;
    const bearAppears = frame >= 1646;
    const shooBear = frame >= 1686;
    const bearX = !bearAppears ? 2.8 : shooBear ? 0.98 + easeOutCubic(clamp01((frame - 1686) / 36)) * 0.65 : 1.75 - easeOutCubic(clamp01((frame - 1646) / 26)) * 0.78;
    return (
      <>
        <CameraSync cam={cam} />
        <ForestTrailEnv mood="storm" frame={frame} flash={envFlash} />
        <LightningBoltFX target={[-0.95, 2.2, 0.5]} topY={10.2} visible={envBolt} seed={7} />
        <StickmanCharacter
          frame={frame}
          position={[-0.95, 0, 0.5]}
          cameraYaw={camYaw}
          view="three_quarter"
          flip={1}
          archetype="roy_ranger"
          pose={envSkel > 0.3 ? 'shock_jump' : shooBear ? 'hold_branch' : 'idle'}
          leftHandProp={shooBear ? 'trout' : 'none'}
          rightHandProp={shooBear ? 'branch' : 'trout'}
          expression={shooBear ? 'angry' : hit ? 'dazed' : 'resigned'}
          skeletonFlash={envSkel}
          hatSmoke={hit ? 0.9 : 0}
          sootAmount={hit ? 0.65 : 0}
          hairGrey={0.68}
        />
        {bearAppears && (
          <StickmanCharacter
            frame={frame}
            position={[bearX, 0, 0.55]}
            cameraYaw={camYaw}
            view="three_quarter"
            flip={-1}
            height={2.38}
            archetype="bear"
            pose={shooBear ? 'bear_retreat' : 'bear_reach'}
            expression={shooBear ? 'innocent' : 'curious'}
          />
        )}
      </>
    );
  }

  if (shot.id === 'shot13_record') {
    return (
      <>
        <CameraSync cam={cam} />
        <LookoutRidgeEnv mood="sunny" frame={frame} towerPos={[0, 0, -5.2]} />
        <StickmanCharacter
          frame={frame}
          position={[0, 0, 0.4]}
          cameraYaw={camYaw}
          archetype="roy_ranger"
          pose="arms_crossed"
          expression="deadpan"
          hairGrey={0.72}
        />
      </>
    );
  }

  // Shot 14: Quiet sunset ridge holding bucket, distant rumble, wary glance up!
  const wary = frame >= STRIKE_FRAMES.distant8;
  return (
    <>
      <CameraSync cam={cam} />
      <LookoutRidgeEnv mood="sunset" frame={frame} flash={envFlash * 0.45} towerPos={[-1.9, 0, -5.8]} />
      <StickmanCharacter
        frame={frame}
        position={[0, 0, 0.4]}
        cameraYaw={camYaw}
        archetype="roy_ranger"
        pose="carry_bucket"
        rightHandProp="bucket"
        expression={wary ? 'wary' : 'resigned'}
        pupilTarget={wary ? [0.15, -0.88] : [0, -0.35]}
        hairGrey={0.78}
      />
    </>
  );
};

export const StruckSevenTimesComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const shot = activeShot(frame);

  // Brief white-blue full-screen lightning flash overlay (1-2 frames crisp punch!)
  const maxFlash = Math.max(...Object.values(STRIKE_FRAMES).map((sf) => lightningEnvelope(frame, sf).flash));
  // Cut cleanly to black on final word "job." (f2091..2100) for seamless loop back to hook!
  const cutBlack = frame >= 2092;

  // Rear-view mirror eyebrow gag card in Shot 04!
  const showMirror = shot.id === 'shot04_strike2_truck' && frame >= 668;
  // Counter badge pops
  const showSevenCounter = shot.id === 'shot01_hook' && frame >= 64;
  const showRecordIcons = shot.id === 'shot13_record';
  const litIcons = showRecordIcons ? Math.min(7, Math.floor((frame - 1732) / 14) + 1) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#181527', width, height, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/roy_lightning_master.mp3')} />

      {!cutBlack && (
        <ThreeCanvas
          width={width}
          height={height}
          dpr={1}
          camera={{ fov: 44, near: 0.1, far: 140, position: [0.25, 2.3, 7.6] }}
        >
          <SceneContent frame={frame} />
        </ThreeCanvas>
      )}

      {/* White-blue lightning flash frame overlay */}
      {maxFlash > 0.08 && !cutBlack && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#e0f2fe',
            opacity: Math.min(0.68, maxFlash * 0.72),
            pointerEvents: 'none',
            zIndex: 15,
          }}
        />
      )}

      {/* Clean STYLE_BIBLE top pill label (no watermark!) */}
      {shot.label && !cutBlack && (
        <div
          style={{
            position: 'absolute',
            top: 150,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 20,
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(19, 46, 61, 0.92)',
              border: '4px solid #f4d27a',
              borderRadius: 999,
              padding: '12px 34px',
              fontFamily: '"Arial Rounded MT Bold", "Montserrat", sans-serif',
              fontWeight: 900,
              fontSize: 32,
              letterSpacing: '0.06em',
              color: '#ffffff',
              boxShadow: '0 6px 0 rgba(24,21,39,0.55)',
            }}
          >
            {shot.label}
          </div>
        </div>
      )}

      {/* Shot 01 Counter: SEVEN TIMES */}
      {showSevenCounter && (
        <div
          style={{
            position: 'absolute',
            top: 230,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 22,
          }}
        >
          <div
            style={{
              background: '#132e3d',
              border: '6px solid #ffe135',
              borderRadius: 24,
              padding: '16px 42px',
              color: '#ffe135',
              fontFamily: '"Arial Rounded MT Bold", sans-serif',
              fontWeight: 900,
              fontSize: 58,
              boxShadow: '0 8px 0 #181527',
            }}
          >
            7 TIMES
          </div>
        </div>
      )}

      {/* Shot 04 Rear-View Mirror Eyebrow Gag */}
      {showMirror && (
        <div
          style={{
            position: 'absolute',
            top: 290,
            right: 54,
            width: 310,
            height: 170,
            borderRadius: 28,
            background: '#dbeafe',
            border: '10px solid #181527',
            boxShadow: '0 10px 0 rgba(24,21,39,0.6)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 22,
          }}
        >
          <div style={{ display: 'flex', gap: 38, alignItems: 'center' }}>
            <div style={{ width: 38, height: 42, borderRadius: '50%', background: '#fff', border: '6px solid #181527', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#181527' }} />
            </div>
            <div style={{ width: 38, height: 42, borderRadius: '50%', background: '#fff', border: '6px solid #181527', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#181527' }} />
            </div>
          </div>
          <div style={{ marginTop: 12, fontFamily: 'sans-serif', fontWeight: 900, fontSize: 22, color: '#ef4444', letterSpacing: 1 }}>
            NO EYEBROWS!
          </div>
        </div>
      )}

      {/* Shot 13: 7 Lightning Icons Record Card */}
      {showRecordIcons && (
        <div
          style={{
            position: 'absolute',
            top: 265,
            left: 56,
            right: 56,
            background: 'rgba(19, 46, 61, 0.94)',
            border: '6px solid #f4d27a',
            borderRadius: 28,
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            boxShadow: '0 10px 0 rgba(24,21,39,0.65)',
            zIndex: 22,
          }}
        >
          <div style={{ display: 'flex', gap: 16 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((idx) => (
              <div
                key={idx}
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 20,
                  background: idx <= litIcons ? '#ffe135' : '#264457',
                  border: '5px solid #181527',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 52,
                  color: '#181527',
                  fontWeight: 900,
                }}
              >
                {idx <= litIcons ? '⚡' : idx}
              </div>
            ))}
          </div>
          <div style={{ fontFamily: '"Arial Rounded MT Bold", sans-serif', fontWeight: 900, fontSize: 44, color: '#ffe135', letterSpacing: 1 }}>
            7 STRIKES · 7 SURVIVALS
          </div>
        </div>
      )}

      {/* Dynamic word-by-word captions (no watermark!) */}
      {!cutBlack && <AnimatedCaption chunks={ROY_CAPTIONS} bottomPx={320} />}
    </AbsoluteFill>
  );
};
