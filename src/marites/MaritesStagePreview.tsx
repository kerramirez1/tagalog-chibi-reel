// Standalone Stage A & B preview root for MaritesAtAngTsinelas (never bundled in production Root!)

import React, { useEffect, useRef } from 'react';
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { drawCharacterToCanvas, DrawCharacterOptions, StickmanCharacter } from '../engine/StickmanCharacter';
import { CameraSync } from '../engine/CinematicCamera';
import { BedBlanketOverlay, FilipinoBedroomEnv, FilipinoKitchenEnv, GarageEnv } from './MaritesEnvironments';

const Cell: React.FC<{ label: string; opts: DrawCharacterOptions }> = ({ label, opts }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    drawCharacterToCanvas(ref.current.getContext('2d')!, opts);
  });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#f5f1e8', border: '4px solid #181527', borderRadius: 18, padding: 8 }}>
      <canvas ref={ref} width={512} height={768} style={{ width: 224, height: 336 }} />
      <div style={{ fontFamily: 'sans-serif', fontWeight: 900, fontSize: 16, color: '#181527', marginTop: 4 }}>{label}</div>
    </div>
  );
};

const MaritesStageA: React.FC = () => {
  const f = 18;
  const cells: Array<{ label: string; opts: DrawCharacterOptions }> = [
    { label: 'MARITES: FRONT / SWEET', opts: { frame: f, archetype: 'marites', view: 'front', pose: 'idle', expression: 'innocent' } },
    { label: 'MARITES: 3/4 / SLIPPERS', opts: { frame: f, archetype: 'marites', view: 'three_quarter', pose: 'hold_slippers', rightHandProp: 'slipper_8', expression: 'sweet_dangerous_smile' } },
    { label: 'MARITES: EXPLODE', opts: { frame: f, archetype: 'marites', view: 'front', pose: 'explode_point', expression: 'angry', angerVein: 1 } },
    { label: 'MARITES: LAUGH FULL', opts: { frame: f, archetype: 'marites', view: 'front', pose: 'laugh_full', expression: 'uncontrollable_laughter' } },
    { label: 'MARITES: JEALOUS', opts: { frame: f, archetype: 'marites', view: 'three_quarter', pose: 'arms_crossed', expression: 'jealous_interrogation' } },
    { label: 'MARITES: RICHARD?!', opts: { frame: f, archetype: 'marites', view: 'front', pose: 'explode_point', expression: 'final_stunned_suspicion' } },
    { label: 'NESTOR: FRONT / NERVOUS', opts: { frame: f, archetype: 'nestor', view: 'front', pose: 'idle', expression: 'nervous_smile' } },
    { label: 'NESTOR: SIDE / WALK', opts: { frame: f, archetype: 'nestor', view: 'side', pose: 'walk', expression: 'neutral' } },
    { label: 'NESTOR: SAFE HALO', opts: { frame: f, archetype: 'nestor', view: 'front', pose: 'thumbs_up', expression: 'happy', halo: true } },
    { label: 'NESTOR: WATER BREAK', opts: { frame: f, archetype: 'nestor', view: 'three_quarter', pose: 'drink_water', rightHandProp: 'glass_water', expression: 'resigned' } },
    { label: 'NESTOR: PANICKED', opts: { frame: f, archetype: 'nestor', view: 'front', pose: 'pillow_hide', rightHandProp: 'pillow', expression: 'panicked_realization' } },
    { label: 'NESTOR: RELIEVED FAN', opts: { frame: f, archetype: 'nestor', view: 'front', pose: 'fan_self', rightHandProp: 'paper_fan', expression: 'relieved_laughter' } },
  ];
  return (
    <AbsoluteFill style={{ background: '#263345', padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontFamily: 'sans-serif', fontWeight: 900, fontSize: 36, color: '#fff', textAlign: 'center' }}>
        STAGE A — MARITES & NESTOR EXPRESSION SHEET
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, flex: 1 }}>
        {cells.map((c) => <Cell key={c.label} label={c.label} opts={c.opts} />)}
      </div>
    </AbsoluteFill>
  );
};

const MaritesStageB: React.FC = () => {
  const frame = useCurrentFrame();
  const configs = [
    { name: 'BEDROOM (NIGHT WARM/COOL)', node: <><FilipinoBedroomEnv frame={14} /><StickmanCharacter frame={14} position={[-0.78, 0.36, -1.3]} archetype="marites" pose="hold_slippers" rightHandProp="slipper_8" expression="sweet_dangerous_smile" hideLegs shadow={false} /><StickmanCharacter frame={14} position={[0.78, 0.36, -1.3]} archetype="nestor" pose="pillow_hide" expression="panicked_realization" hideLegs shadow={false} /><BedBlanketOverlay pullUpRight={0.5} /></>, pos: [0, 2.25, 7.6] as [number,number,number], look: [0, 1.55, -1.0] as [number,number,number] },
    { name: 'BEDROOM (SPOTLIGHT FREEZE)', node: <><FilipinoBedroomEnv frame={14} frozen /><StickmanCharacter frame={14} position={[-0.78, 0.36, -1.3]} archetype="marites" pose="idle" expression="final_stunned_suspicion" angerVein={1} hideLegs shadow={false} /><StickmanCharacter frame={14} position={[0.78, 0.36, -1.3]} archetype="nestor" pose="clutch_chest" expression="panicked_realization" hideLegs shadow={false} /><BedBlanketOverlay pullUpRight={0.45} /></>, pos: [0.1, 2.15, 6.4] as [number,number,number], look: [0, 1.6, -1.0] as [number,number,number] },
    { name: 'KITCHEN WATER BREAK', node: <><FilipinoKitchenEnv frame={14} /><StickmanCharacter frame={14} position={[0.1, 0, -0.2]} archetype="nestor" pose="drink_water" rightHandProp="glass_water" expression="resigned" /></>, pos: [0.3, 2.1, 6.2] as [number,number,number], look: [0.1, 1.55, -1.2] as [number,number,number] },
    { name: 'GARAGE ENV', node: <><GarageEnv frame={14} /><StickmanCharacter frame={14} position={[0, 0, -0.5]} archetype="nestor" pose="shrug" expression="confused" /></>, pos: [0, 2.1, 6.8] as [number,number,number], look: [0, 1.4, -1.2] as [number,number,number] },
  ];
  const cfg = configs[Math.min(3, Math.max(0, frame))];
  return (
    <AbsoluteFill style={{ background: '#181527' }}>
      <ThreeCanvas width={1080} height={1920} dpr={1} camera={{ fov: 44, near: 0.1, far: 100, position: cfg.pos }}>
        <CameraSync cam={{ pos: cfg.pos, lookAt: cfg.look, fov: 44 }} />
        {cfg.node}
      </ThreeCanvas>
      <div style={{ position: 'absolute', top: 64, left: 0, right: 0, textAlign: 'center', fontFamily: 'sans-serif', fontWeight: 900, fontSize: 34, color: '#fff', WebkitTextStroke: '6px #181527', paintOrder: 'stroke fill' }}>{cfg.name}</div>
    </AbsoluteFill>
  );
};

registerRoot(() => (
  <>
    <Composition id="MaritesStageA" component={MaritesStageA} durationInFrames={1} fps={30} width={1080} height={1620} />
    <Composition id="MaritesStageB" component={MaritesStageB} durationInFrames={4} fps={30} width={1080} height={1920} />
  </>
));
