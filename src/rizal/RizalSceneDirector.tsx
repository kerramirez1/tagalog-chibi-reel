import React, { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame } from 'remotion';
import { RIZAL_TIMELINE, RizalShot } from './rizalTimeline';
import {
  getRizalCameraState,
  getRizalLightSpec,
  RizalCameraState,
} from './rizalCameraRig';
import { DeskWorld } from './worlds/DeskWorld';
import { DapitanCoastWorld } from './worlds/DapitanCoastWorld';
import { OceanMailWorld } from './worlds/OceanMailWorld';
import { BagumbayanWorld } from './worlds/BagumbayanWorld';

const CameraSync: React.FC<{ cam: RizalCameraState }> = ({ cam }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, cam.pos, cam.lookAt]);
  return null;
};

const SceneContents: React.FC<{ shot: RizalShot; frame: number }> = ({ shot, frame }) => {
  const cam = getRizalCameraState(frame, shot);
  const lights = getRizalLightSpec(shot.mood, frame);

  const showDeskInSplit = shot.world === 'desk_dapitan' && frame < 2265;

  return (
    <>
      <color attach="background" args={[lights.bg]} />
      <fog attach="fog" args={[lights.fogColor, lights.fogNear, lights.fogFar]} />

      <CameraSync cam={cam} />

      {/* Fixed 3-light rig: zero shader-compile stalls across chunks */}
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

      {(shot.world === 'desk' || showDeskInSplit) && <DeskWorld shot={shot} camPos={cam.pos} />}
      {(shot.world === 'dapitan' ||
        shot.world === 'shrine' ||
        (shot.world === 'desk_dapitan' && !showDeskInSplit)) && (
        <DapitanCoastWorld shot={shot} camPos={cam.pos} />
      )}
      {shot.world === 'ocean' && <OceanMailWorld shot={shot} />}
      {shot.world === 'bagumbayan' && <BagumbayanWorld shot={shot} camPos={cam.pos} />}
    </>
  );
};

export const RizalSceneDirector: React.FC = () => {
  const frame = useCurrentFrame();
  const shot =
    RIZAL_TIMELINE.shots.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    RIZAL_TIMELINE.shots[RIZAL_TIMELINE.shots.length - 1];

  return (
    <ThreeCanvas
      width={1080}
      height={1920}
      dpr={1}
      shadows={false}
      camera={{ fov: 46, near: 0.1, far: 240, position: [0, 1.8, 6.2] }}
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
