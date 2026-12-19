// MaritesComposition: All 19 escalating marital-comedy shots synced to the 132.49s Tagalog WAV!
// Zero watermark. Preserves every joke, silence freeze, size-six vs size-eight slippers & Richard twist.

import React from 'react';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { ThreeCanvas } from '@remotion/three';
import { MARITES_CAPTIONS, MARITES_CUES, MARITES_TIMELINE } from './maritesTimeline';
import { BedBlanketOverlay, FilipinoBedroomEnv, FilipinoKitchenEnv } from './MaritesEnvironments';
import { StickmanCharacter } from '../engine/StickmanCharacter';
import { CameraShotState, CameraSync, cameraYawFromState } from '../engine/CinematicCamera';
import { AnimatedCaption } from '../engine/AnimatedCaption';
import { ThoughtBubble } from '../engine/ThoughtBubbleSystem';
import {
  CalendarFlipSVG,
  HandbagsShelfSVG,
  HouseMiniSVG,
  MotorcycleSVG,
  ShinyCarSVG,
  SilhouetteFigureSVG,
  SlipperPairGraphic,
} from '../engine/PropInteraction';
import { clamp01, directionalShake, easeInOutCubic, easeOutBack, easeOutCubic, lerpVec3 } from '../engine/motionMath';

function activeShot(frame: number) {
  for (const s of MARITES_TIMELINE.shots) {
    if (frame >= s.startFrame && frame < s.endFrame) return s;
  }
  return MARITES_TIMELINE.shots[MARITES_TIMELINE.shots.length - 1];
}

function getCamera(frame: number): CameraShotState {
  const s = activeShot(frame);
  const lf = frame - s.startFrame;
  const dur = s.endFrame - s.startFrame;
  const p = clamp01(lf / Math.max(1, dur));

  switch (s.id) {
    case 'shot01_hook':
      return { pos: lerpVec3([0, 2.35, 9.2], [0, 2.25, 8.4], easeOutCubic(Math.min(1, lf / 45))), lookAt: [0, 1.9, -1.0], fov: 46 };
    case 'shot02_question':
      return { pos: lerpVec3([0.5, 2.4, 9.8], [-0.15, 2.25, 8.8], easeInOutCubic(p)), lookAt: [0, 1.9, -1.0], fov: 46 };
    case 'shot03_18years':
      return { pos: [0, 2.35, 9.4], lookAt: [0, 1.9, -1.0], fov: 46 };
    case 'shot04_safe_answer':
      return { pos: lerpVec3([0.2, 2.25, 8.8], [0, 2.2, 8.0], easeInOutCubic(p)), lookAt: [0, 1.92, -1.0], fov: 46 };
    case 'shot05_trap': {
      const [sx, sy] = directionalShake(frame, MARITES_CUES.trapExplode, [0.8, 0.8, 0], 0.2, 10);
      return { pos: [0 + sx, 2.25 + sy, 8.6], lookAt: [0, 1.92, -1.0], fov: 46 };
    }
    case 'shot06_water_break':
      return { pos: lerpVec3([0.4, 2.2, 6.8], [0.1, 2.05, 5.6], easeInOutCubic(p)), lookAt: [0.1, 1.55, -1.2], fov: 44 };
    case 'shot07_sweet_reset':
      return { pos: lerpVec3([0, 2.25, 8.6], [-0.2, 2.2, 7.6], easeInOutCubic(p)), lookAt: [0, 1.92, -1.0], fov: 46 };
    case 'shot08_house':
    case 'shot09_bed':
    case 'shot10_bags':
      return { pos: [0, 2.35, 9.6], lookAt: [0, 1.9, -1.0], fov: 46 };
    case 'shot11_slippers': {
      const freeze = frame >= MARITES_CUES.freeze1Start;
      const t = freeze ? 1 : easeOutCubic(p);
      return { pos: lerpVec3([0.2, 2.35, 9.4], [0.05, 2.2, 8.0], t), lookAt: [0, 1.9, -1.0], fov: 46 };
    }
    case 'shot12_size_six_explode': {
      const [sx, sy] = directionalShake(frame, MARITES_CUES.freeze1End, [0.8, 0.9, 0], 0.22, 10);
      return { pos: [0 + sx, 2.25 + sy, 8.4], lookAt: [0, 1.9, -1.0], fov: 46 };
    }
    case 'shot13_reverse':
      return { pos: lerpVec3([0.3, 2.3, 9.0], [-0.15, 2.25, 8.4], easeInOutCubic(p)), lookAt: [0, 1.9, -1.0], fov: 46 };
    case 'shot14_motorcycle':
    case 'shot15_car':
      return { pos: [0, 2.35, 9.6], lookAt: [0, 1.9, -1.0], fov: 46 };
    case 'shot16_who_is_he':
      return { pos: lerpVec3([0, 2.28, 8.8], [-0.25, 2.2, 8.0], easeInOutCubic(p)), lookAt: [0, 1.9, -1.0], fov: 46 };
    case 'shot17_only_invented':
      return { pos: lerpVec3([0.1, 2.25, 8.8], [0.35, 2.2, 8.2], easeInOutCubic(p)), lookAt: [0.1, 1.9, -1.0], fov: 46 };
    case 'shot18_richard': {
      const f2 = frame >= MARITES_CUES.freeze2Start;
      return { pos: lerpVec3([0, 2.28, 9.0], [0.22, 2.18, 7.6], f2 ? 1 : easeInOutCubic(p)), lookAt: [0.1, 1.92, -1.0], fov: 46 };
    }
    case 'shot19_final_reveal': {
      const [sx, sy] = directionalShake(frame, MARITES_CUES.finalShout, [0.6, 0.9, 0], 0.22, 10);
      return { pos: [-0.45 + sx, 2.18 + sy, 7.0], lookAt: [-0.35, 1.95, -1.0], fov: 46 };
    }
  }
}

const SceneContent: React.FC<{ frame: number }> = ({ frame }) => {
  const shot = activeShot(frame);
  const cam = getCamera(frame);
  const camYaw = cameraYawFromState(cam);

  // Kitchen water break shot
  if (shot.id === 'shot06_water_break') {
    const sip = Math.sin(frame * 0.14) > 0.25;
    return (
      <>
        <CameraSync cam={cam} />
        <FilipinoKitchenEnv frame={frame} />
        <StickmanCharacter
          frame={frame}
          position={[0.1, 0, -0.2]}
          cameraYaw={camYaw}
          archetype="nestor"
          pose="drink_water"
          rightHandProp="glass_water"
          expression={sip ? 'resigned' : 'panicked_realization'}
          height={2.3}
        />
      </>
    );
  }

  // All other 18 shots take place in the cozy Filipino bedroom!
  const isFreeze1 = shot.id === 'shot11_slippers' && frame >= MARITES_CUES.freeze1Start;
  const isFreeze2 = shot.id === 'shot18_richard' && frame >= MARITES_CUES.freeze2Start;
  const frozen = isFreeze1 || isFreeze2;

  let mExpr: React.ComponentProps<typeof StickmanCharacter>['expression'] = 'innocent';
  let nExpr: React.ComponentProps<typeof StickmanCharacter>['expression'] = 'neutral';
  let mPose: React.ComponentProps<typeof StickmanCharacter>['pose'] = 'idle';
  let nPose: React.ComponentProps<typeof StickmanCharacter>['pose'] = 'idle';
  let mProp: React.ComponentProps<typeof StickmanCharacter>['rightHandProp'] = 'none';
  let nProp: React.ComponentProps<typeof StickmanCharacter>['rightHandProp'] = 'none';
  let mVein = 0;
  let nHalo = false;
  let blanketPull = 0;
  let mFlip: 1 | -1 = 1;
  let nFlip: 1 | -1 = -1;
  let mView: 'front' | 'three_quarter' = 'three_quarter';
  let nView: 'front' | 'three_quarter' = 'three_quarter';
  let mSquash = 0;
  let nSquash = 0;

  switch (shot.id) {
    case 'shot01_hook':
      mExpr = 'sweet_dangerous_smile'; mPose = 'hold_slippers'; mProp = 'slipper_8'; mView = 'front';
      nExpr = 'panicked_realization'; nPose = 'pillow_hide'; blanketPull = 0.55;
      break;
    case 'shot02_question':
      mExpr = 'innocent'; mPose = 'idle';
      nExpr = 'nervous_smile'; nPose = 'idle'; nView = 'front';
      break;
    case 'shot03_18years':
      mExpr = 'curious'; mPose = 'idle';
      nExpr = 'panicked_realization'; nPose = 'clutch_chest';
      break;
    case 'shot04_safe_answer':
      nExpr = 'nervous_smile'; nPose = 'thumbs_up'; nHalo = true;
      mExpr = 'suspicious'; mPose = 'arms_crossed';
      break;
    case 'shot05_trap': {
      const boom = frame >= MARITES_CUES.trapExplode;
      mExpr = boom ? 'angry' : 'jealous_interrogation';
      mPose = boom ? 'explode_point' : 'arms_crossed';
      mVein = boom ? 1 : 0.4;
      mSquash = boom ? Math.sin((frame - MARITES_CUES.trapExplode) * 0.4) * 0.08 : 0;
      nExpr = boom ? 'terrified' : 'embarrassed';
      nPose = boom ? 'pillow_hide' : 'shrug';
      if (boom) { nProp = 'pillow'; blanketPull = 0.65; }
      break;
    }
    case 'shot07_sweet_reset':
      mExpr = frame > 1470 ? 'sweet_dangerous_smile' : 'happy';
      mPose = 'hug_sweet';
      nExpr = 'relieved_laughter'; nPose = 'idle';
      break;
    case 'shot08_house':
      mExpr = 'curious'; mPose = 'idle';
      nExpr = 'neutral'; nPose = 'shrug';
      break;
    case 'shot09_bed':
      mExpr = 'suspicious'; mPose = 'arms_crossed';
      nExpr = 'innocent'; nPose = 'idle';
      break;
    case 'shot10_bags':
      mExpr = 'jealous_interrogation'; mPose = 'arms_crossed'; mVein = 0.55;
      nExpr = 'nervous_smile'; nPose = 'shrug';
      break;
    case 'shot11_slippers':
      if (isFreeze1) {
        mExpr = 'sweet_dangerous_smile'; mPose = 'hold_slippers'; mProp = 'slipper_8'; mVein = 0.85;
        nExpr = 'panicked_realization'; nPose = 'clutch_chest'; blanketPull = 0.6;
      } else {
        mExpr = 'sweet_dangerous_smile'; mPose = 'hold_slippers'; mProp = 'slipper_8';
        nExpr = 'happy'; nPose = 'shrug';
      }
      break;
    case 'shot12_size_six_explode':
      mExpr = 'angry'; mPose = 'explode_point'; mVein = 1.0; mProp = 'slipper_8';
      nExpr = 'terrified'; nPose = 'pillow_hide'; nProp = 'pillow'; blanketPull = 0.7;
      break;
    case 'shot13_reverse':
      nExpr = 'smug'; nPose = 'explode_point'; nFlip = -1;
      mExpr = 'deadpan'; mPose = 'arms_crossed';
      break;
    case 'shot14_motorcycle':
      nExpr = 'jealous_interrogation'; nPose = 'shrug';
      mExpr = 'mischievous'; mPose = 'arms_crossed';
      break;
    case 'shot15_car': {
      const shock = frame >= MARITES_CUES.carReveal;
      nExpr = shock ? 'shocked' : 'curious';
      nPose = shock ? 'clutch_chest' : 'idle';
      mExpr = 'smug'; mPose = 'arms_crossed';
      break;
    }
    case 'shot16_who_is_he': {
      const laugh = frame >= MARITES_CUES.maritesLaugh;
      nExpr = laugh ? 'confused' : 'angry';
      nPose = laugh ? 'idle' : 'explode_point';
      mExpr = laugh ? 'uncontrollable_laughter' : 'mischievous';
      mPose = laugh ? 'laugh_full' : 'shrug';
      mSquash = laugh ? Math.sin(frame * 0.55) * 0.08 : 0;
      break;
    }
    case 'shot17_only_invented':
      mExpr = 'relieved_laughter'; mPose = 'shrug';
      nExpr = 'relieved_laughter'; nPose = 'fan_self'; nProp = 'paper_fan';
      break;
    case 'shot18_richard':
      if (isFreeze2) {
        mExpr = 'final_stunned_suspicion'; mPose = 'idle'; mVein = 1.0; mView = 'front';
        nExpr = 'panicked_realization'; nPose = 'clutch_chest'; blanketPull = 0.5;
      } else {
        mExpr = 'curious'; mPose = 'idle';
        nExpr = 'innocent'; nPose = 'shrug';
      }
      break;
    case 'shot19_final_reveal':
      mExpr = 'final_stunned_suspicion'; mPose = 'explode_point'; mVein = 1.0; mView = 'front'; mProp = 'slipper_8';
      nExpr = 'terrified'; nPose = 'pillow_hide'; blanketPull = 1.0;
      break;
  }

  return (
    <>
      <CameraSync cam={cam} />
      <FilipinoBedroomEnv frame={frame} frozen={frozen} blanketLevel={blanketPull} />
      <StickmanCharacter
        frame={frozen ? 12 : frame}
        seed={1}
        position={[-0.92, 0.78, -1.2]}
        cameraYaw={camYaw}
        view={mView}
        flip={mFlip}
        archetype="marites"
        pose={mPose}
        expression={mExpr}
        rightHandProp={mProp}
        angerVein={mVein}
        squash={mSquash}
        hideLegs
        shadow={false}
        height={2.35}
        renderOrder={4}
      />
      <StickmanCharacter
        frame={frozen ? 12 : frame}
        seed={2}
        position={[0.92, 0.78, -1.2]}
        cameraYaw={camYaw}
        view={nView}
        flip={nFlip}
        archetype="nestor"
        pose={nPose}
        expression={nExpr}
        rightHandProp={nProp}
        halo={nHalo}
        squash={nSquash}
        hideLegs
        shadow={false}
        height={2.4}
        renderOrder={4}
      />
      <BedBlanketOverlay pullUpRight={blanketPull} />
    </>
  );
};

export const MaritesComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const shot = activeShot(frame);

  const isFreeze1 = shot.id === 'shot11_slippers' && frame >= MARITES_CUES.freeze1Start;
  const isFreeze2 = shot.id === 'shot18_richard' && frame >= MARITES_CUES.freeze2Start;

  return (
    <AbsoluteFill style={{ backgroundColor: '#181527', width, height, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/marites_master.mp3')} />

      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        camera={{ fov: 44, near: 0.1, far: 100, position: [0, 2.25, 7.6] }}
      >
        <SceneContent frame={frame} />
      </ThreeCanvas>

      {/* Top clean pill label */}
      {shot.label && (
        <div style={{ position: 'absolute', top: 132, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 20 }}>
          <div style={{ background: 'rgba(19,46,61,0.92)', border: '4px solid #f4d27a', borderRadius: 999, padding: '10px 32px', fontFamily: '"Arial Rounded MT Bold", sans-serif', fontWeight: 900, fontSize: 30, color: '#fff', letterSpacing: '0.06em' }}>
            {shot.label}
          </div>
        </div>
      )}

      {/* Shot 01 Hook Thought Bubble: Size-6 hypothetical slippers! */}
      {shot.id === 'shot01_hook' && (
        <ThoughtBubble frame={frame} appearFrame={8} right={52} top={210} width={340} height={270} tailSide="left">
          <SlipperPairGraphic sizeLabel="SIZE 6" scale={0.95} spotlight />
        </ThoughtBubble>
      )}

      {/* Shot 03: 18 Years Calendar Flip */}
      {shot.id === 'shot03_18years' && (
        <ThoughtBubble frame={frame} appearFrame={495} exitFrame={716} left={62} top={210} width={310} height={310} tailSide="right">
          <CalendarFlipSVG year={Math.min(18, 1 + Math.floor((frame - 495) / 10))} />
        </ThoughtBubble>
      )}

      {/* Shot 08: House + Faceless Woman Silhouette */}
      {shot.id === 'shot08_house' && (
        <ThoughtBubble frame={frame} appearFrame={1612} exitFrame={1765} right={60} top={215} width={450} height={310} tailSide="left">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <HouseMiniSVG />
            <SilhouetteFigureSVG variant="woman" height={170} />
          </div>
        </ThoughtBubble>
      )}

      {/* Shot 09: Bedroom silhouette */}
      {shot.id === 'shot09_bed' && (
        <ThoughtBubble frame={frame} appearFrame={1790} exitFrame={1950} left={60} top={215} width={440} height={280} tailSide="right">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <SilhouetteFigureSVG variant="woman" height={155} />
            <div style={{ width: 260, height: 34, borderRadius: 12, background: '#3b6ea5', border: '5px solid #181527' }} />
          </div>
        </ThoughtBubble>
      )}

      {/* Shot 10: Handbags shelf */}
      {shot.id === 'shot10_bags' && (
        <ThoughtBubble frame={frame} appearFrame={1972} exitFrame={2114} right={60} top={215} width={450} height={270} tailSide="left">
          <HandbagsShelfSVG />
        </ThoughtBubble>
      )}

      {/* Shot 11: Size 8 vs Size 6 dramatic spotlight reveal! */}
      {shot.id === 'shot11_slippers' && (
        <ThoughtBubble frame={frame} appearFrame={2200} top={220} left={120} width={840} height={310} accentColor={isFreeze1 ? '#ef4444' : '#ffe135'}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', width: '100%', padding: '0 24px' }}>
            <SlipperPairGraphic sizeLabel="SIZE 8" />
            <div style={{ fontFamily: 'sans-serif', fontWeight: 900, fontSize: 54, color: '#ef4444' }}>VS</div>
            <SlipperPairGraphic sizeLabel="SIZE 6" spotlight={isFreeze1} />
          </div>
        </ThoughtBubble>
      )}

      {/* Shot 14: Motorcycle */}
      {shot.id === 'shot14_motorcycle' && (
        <ThoughtBubble frame={frame} appearFrame={2914} exitFrame={3036} left={70} top={220} width={410} height={260} tailSide="right">
          <MotorcycleSVG />
        </ThoughtBubble>
      )}

      {/* Shot 15: Shiny Car rolls in! */}
      {shot.id === 'shot15_car' && (
        <ThoughtBubble frame={frame} appearFrame={3090} exitFrame={3184} right={60} top={215} width={470} height={270} tailSide="left" accentColor="#ef4444">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShinyCarSVG />
          </div>
        </ThoughtBubble>
      )}

      {/* Shot 18 Freeze #2: Dramatic RICHARD banner! */}
      {isFreeze2 && (
        <div style={{ position: 'absolute', top: 215, left: 0, right: 0, display: 'flex', justifyContent: 'center', zIndex: 25 }}>
          <div style={{ background: '#7f1d1d', border: '8px solid #ffe135', borderRadius: 24, padding: '18px 58px', fontFamily: '"Arial Rounded MT Bold", sans-serif', fontWeight: 900, fontSize: 72, color: '#ffe135', boxShadow: '0 10px 0 #181527', letterSpacing: '0.06em' }}>
            RICHARD?!
          </div>
        </div>
      )}

      {/* Shot 19 Final reveal: Size-6 slipper callback */}
      {shot.id === 'shot19_final_reveal' && (
        <div style={{ position: 'absolute', top: 210, right: 54, zIndex: 25 }}>
          <SlipperPairGraphic sizeLabel="SIZE 6" scale={0.92} spotlight />
        </div>
      )}

      {/* Animated word-by-word Tagalog captions (no watermark!) */}
      <AnimatedCaption chunks={MARITES_CAPTIONS} bottomPx={320} />
    </AbsoluteFill>
  );
};
