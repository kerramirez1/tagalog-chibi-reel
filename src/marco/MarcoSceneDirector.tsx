import React, { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame } from 'remotion';
import { MARCO_TIMELINE, MarcoShot } from './marcoTimeline';
import {
  getMarcoCameraState,
  getMarcoMoodLightSpec,
  MarcoCameraState,
} from './marcoCameraRig';
import { SplitHookWorld } from './worlds/SplitHookWorld';
import { PalengkeWorld } from './worlds/PalengkeWorld';
import { BahayLivingWorld } from './worlds/BahayLivingWorld';
import { EntabladoWorld } from './worlds/EntabladoWorld';

const CameraSync: React.FC<{ cam: MarcoCameraState }> = ({ cam }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, cam.pos, cam.lookAt]);
  return null;
};

const SceneContents: React.FC<{ shot: MarcoShot; frame: number }> = ({ shot, frame }) => {
  const cam = getMarcoCameraState(frame, shot);
  const lights = getMarcoMoodLightSpec(shot.mood, frame);

  return (
    <>
      <color attach="background" args={[lights.bg]} />
      <fog attach="fog" args={[lights.fogColor, lights.fogNear, lights.fogFar]} />

      <CameraSync cam={cam} />

      {/* Fixed 3-light rig (zero dynamic light mount/unmount -> zero shader stalls on SwiftShader) */}
      <hemisphereLight args={[lights.hemiSky, lights.hemiGround, lights.hemiInt]} />
      <directionalLight
        color={lights.dirColor}
        intensity={lights.dirInt}
        position={lights.dirPos}
      />
      <pointLight
        color={lights.pointColor}
        intensity={lights.pointInt}
        distance={16}
        decay={2}
        position={lights.pointPos}
      />

      {shot.world === 'split_hook' && <SplitHookWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'palengke' && <PalengkeWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'entablado' && <EntabladoWorld shot={shot} camPos={cam.pos} />}
      {(shot.world === 'bahay_living' ||
        shot.world === 'dining_reveal' ||
        shot.world === 'aparador_dawn' ||
        shot.world === 'moral_outro') && <BahayLivingWorld shot={shot} camPos={cam.pos} />}
    </>
  );
};

export const MarcoSceneDirector: React.FC = () => {
  const frame = useCurrentFrame();
  const shot =
    MARCO_TIMELINE.shots.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    (frame < MARCO_TIMELINE.shots[0].startFrame
      ? MARCO_TIMELINE.shots[0]
      : MARCO_TIMELINE.shots[MARCO_TIMELINE.shots.length - 1]);

  return (
    <ThreeCanvas
      width={1080}
      height={1920}
      dpr={1}
      shadows={false}
      camera={{ fov: 46, near: 0.1, far: 240, position: [0, 1.85, 6.2] }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
    >
      <SceneContents shot={shot} frame={frame} />
    </ThreeCanvas>
  );
};
