// Temporary standalone Stage A (Character Expression Sheet) & Stage B (Environment Preview)
// Used strictly for local visual QC without polluting src/Root.tsx!

import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { drawCharacterToCanvas, DrawCharacterOptions } from '../engine/StickmanCharacter';
import { CameraSync } from '../engine/CinematicCamera';
import {
  FishingPoolEnv,
  ForestTrailEnv,
  LookoutRidgeEnv,
  MountainRoadEnv,
  ParkingLotEnv,
  RangerStationEnv,
} from './RoyEnvironments';
import { StickmanCharacter } from '../engine/StickmanCharacter';

const SheetCell: React.FC<{ label: string; opts: DrawCharacterOptions }> = ({ label, opts }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const ctx = ref.current.getContext('2d')!;
    drawCharacterToCanvas(ctx, opts);
  });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#f5f1e8', border: '4px solid #181527', borderRadius: 18, padding: 8 }}>
      <canvas ref={ref} width={512} height={768} style={{ width: 224, height: 336 }} />
      <div style={{ fontFamily: 'sans-serif', fontWeight: 900, fontSize: 18, color: '#181527', marginTop: 4 }}>{label}</div>
    </div>
  );
};

const StageACharSheet: React.FC = () => {
  const frame = 24;
  const cells: Array<{ label: string; opts: DrawCharacterOptions }> = [
    { label: 'FRONT / NEUTRAL', opts: { frame, archetype: 'roy_ranger', view: 'front', pose: 'idle', expression: 'neutral' } },
    { label: '3/4 / CURIOUS', opts: { frame, archetype: 'roy_ranger', view: 'three_quarter', pose: 'thumbs_up', expression: 'curious' } },
    { label: 'SIDE / WALK', opts: { frame, archetype: 'roy_ranger', view: 'side', pose: 'walk', expression: 'wary' } },
    { label: 'REAR VIEW', opts: { frame, archetype: 'roy_ranger', view: 'rear', pose: 'carry_bucket', expression: 'neutral', rightHandProp: 'bucket' } },
    { label: 'SHOCK + SKELETON', opts: { frame, archetype: 'roy_ranger', view: 'front', pose: 'shock_jump', expression: 'shocked', skeletonFlash: 1 } },
    { label: 'DAZED + SMOKE', opts: { frame, archetype: 'roy_ranger', view: 'front', pose: 'dazed_wobble', expression: 'dazed', hairElectrified: 1, hatOn: false, hatSmoke: 1, sootAmount: 0.7 } },
    { label: 'NO BROWS (S4)', opts: { frame, archetype: 'roy_ranger', view: 'front', pose: 'arms_crossed', expression: 'deadpan', eyebrowsMissing: true, sootAmount: 0.5, hairGrey: 0.45 } },
    { label: 'HAIR ON FIRE', opts: { frame, archetype: 'roy_ranger', view: 'front', pose: 'douse_head', expression: 'resigned', hatOn: false, cartoonFlame: 0.95, rightHandProp: 'wet_towel' } },
    { label: 'SIT + BINOCULARS', opts: { frame, archetype: 'roy_ranger', view: 'three_quarter', pose: 'binoculars', expression: 'suspicious', leftHandProp: 'binoculars' } },
    { label: 'LAUGH FULL (CW)', opts: { frame, archetype: 'coworker_a', view: 'front', pose: 'laugh_full', expression: 'uncontrollable_laughter' } },
    { label: 'WHISPER (CW)', opts: { frame, archetype: 'coworker_b', view: 'three_quarter', pose: 'whisper_lean', expression: 'terrified' } },
    { label: 'BEAR REACH', opts: { frame, archetype: 'bear', view: 'three_quarter', pose: 'bear_reach', expression: 'curious' } },
  ];
  return (
    <AbsoluteFill style={{ background: '#263345', padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontFamily: 'sans-serif', fontWeight: 900, fontSize: 38, color: '#fff', textAlign: 'center', letterSpacing: 1 }}>
        STAGE A — CHARACTER EXPRESSION & VIEW SHEET (512×768 IK RIG)
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, flex: 1 }}>
        {cells.map((c) => <SheetCell key={c.label} label={c.label} opts={c.opts} />)}
      </div>
    </AbsoluteFill>
  );
};

const StageBEnvPreview: React.FC = () => {
  const frame = useCurrentFrame(); // frame 0..5 picks env!
  const configs: Array<{ name: string; node: React.ReactNode; pos: [number, number, number]; look: [number, number, number] }> = [
    { name: 'ENV 1: LOOKOUT TOWER RIDGE', node: <><LookoutRidgeEnv mood="sunny" frame={12} /><StickmanCharacter frame={12} position={[0.2, 0, 1.4]} archetype="roy_ranger" pose="wave" expression="happy" /></>, pos: [1.4, 2.4, 9.2], look: [0, 2.2, -2.5] },
    { name: 'ENV 2: MOUNTAIN ROAD + TRUCK', node: <><MountainRoadEnv mood="storm" frame={12} /><StickmanCharacter frame={12} position={[2.2, 0, 1.2]} archetype="roy_ranger" pose="thumbs_up" expression="deadpan" /></>, pos: [2.8, 2.3, 7.6], look: [0, 1.3, -1.2] },
    { name: 'ENV 3: RANGER STATION INTERIOR', node: <><RangerStationEnv mood="interior_warm" frame={12} /><StickmanCharacter frame={12} position={[0, 0, 0.2]} archetype="roy_ranger" pose="carry_bucket" rightHandProp="bucket" expression="resigned" /></>, pos: [0.4, 2.2, 5.8], look: [0, 1.8, -2.2] },
    { name: 'ENV 4: PARKING LOT (STRIKE 5)', node: <><ParkingLotEnv mood="storm" frame={12} /><StickmanCharacter frame={12} position={[1.4, 0, 0.8]} archetype="roy_ranger" pose="dazed_wobble" expression="dazed" hatSmoke={1} sootAmount={0.7} missingRightShoe /></>, pos: [1.2, 2.2, 7.4], look: [-0.2, 1.4, -1.5] },
    { name: 'ENV 5: FOREST TRAIL', node: <><ForestTrailEnv mood="storm" frame={12} /><StickmanCharacter frame={12} position={[0.2, 0, 0.6]} archetype="roy_ranger" pose="hop_left_foot" expression="frustrated" /></>, pos: [0.8, 2.1, 6.2], look: [0, 1.3, -1.5] },
    { name: 'ENV 6: FISHING POOL + BEAR', node: <><FishingPoolEnv mood="sunny" frame={12} /><StickmanCharacter frame={12} position={[-1.35, 0.26, 0.7]} archetype="roy_ranger" pose="fish" rightHandProp="fishing_rod" expression="resigned" /><StickmanCharacter frame={12} position={[1.25, 0, 0.4]} archetype="bear" pose="bear_reach" expression="curious" height={2.45} /></>, pos: [0.1, 2.35, 9.6], look: [0, 1.35, -0.8] },
  ];
  const cfg = configs[Math.min(5, Math.max(0, frame))];
  return (
    <AbsoluteFill style={{ background: '#181527' }}>
      <ThreeCanvas width={1080} height={1920} dpr={1} camera={{ fov: 44, near: 0.1, far: 120, position: cfg.pos }}>
        <CameraSync cam={{ pos: cfg.pos, lookAt: cfg.look, fov: 44 }} />
        {cfg.node}
      </ThreeCanvas>
      <div style={{ position: 'absolute', top: 56, left: 0, right: 0, textAlign: 'center', fontFamily: 'sans-serif', fontWeight: 900, fontSize: 34, color: '#fff', WebkitTextStroke: '6px #181527', paintOrder: 'stroke fill' }}>
        {cfg.name}
      </div>
    </AbsoluteFill>
  );
};

const PreviewRoot: React.FC = () => (
  <>
    <Composition id="StageACharSheet" component={StageACharSheet} durationInFrames={1} fps={30} width={1080} height={1620} />
    <Composition id="StageBEnvPreview" component={StageBEnvPreview} durationInFrames={6} fps={30} width={1080} height={1920} />
  </>
);

registerRoot(PreviewRoot);
