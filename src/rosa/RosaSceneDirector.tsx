import React, { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame } from 'remotion';
import { ROSA_TIMELINE, RosaShot } from './rosaTimeline';
import {
  getRosaCameraState,
  getRosaMoodLightSpec,
  RosaCameraState,
} from './rosaCameraRig';
import { ChristmasTableWorld } from './worlds/ChristmasTableWorld';
import { ProvincialHomeWorld } from './worlds/ProvincialHomeWorld';
import { PorchYardWorld } from './worlds/PorchYardWorld';
import { KusinaCookWorld } from './worlds/KusinaCookWorld';
import { ManaTableWorld } from './worlds/ManaTableWorld';
import { GoldenOutroWorld } from './worlds/GoldenOutroWorld';

const CameraSync: React.FC<{ cam: RosaCameraState }> = ({ cam }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, cam.pos, cam.lookAt]);
  return null;
};

const SceneContents: React.FC<{ shot: RosaShot; frame: number }> = ({ shot, frame }) => {
  const cam = getRosaCameraState(frame, shot);
  const lights = getRosaMoodLightSpec(shot.mood, frame);

  return (
    <>
      <color attach="background" args={[lights.bg]} />
      <fog attach="fog" args={[lights.fogColor, lights.fogNear, lights.fogFar]} />

      <CameraSync cam={cam} />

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

      {shot.world === 'christmas_table' && <ChristmasTableWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'provincial_home' && <ProvincialHomeWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'porch_yard' && <PorchYardWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'kusina_cook' && <KusinaCookWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'mana_table' && <ManaTableWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'golden_outro' && <GoldenOutroWorld shot={shot} camPos={cam.pos} />}
    </>
  );
};

export const RosaSceneDirector: React.FC = () => {
  const frame = useCurrentFrame();
  const shot =
    ROSA_TIMELINE.shots.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    (frame < ROSA_TIMELINE.shots[0].startFrame
      ? ROSA_TIMELINE.shots[0]
      : ROSA_TIMELINE.shots[ROSA_TIMELINE.shots.length - 1]);

  return (
    <ThreeCanvas
      width={1080}
      height={1920}
      dpr={1}
      shadows={false}
      camera={{ fov: 46, near: 0.1, far: 240, position: [0, 1.9, 6.2] }}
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
