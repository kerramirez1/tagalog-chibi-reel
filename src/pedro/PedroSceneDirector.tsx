import React, { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame } from 'remotion';
import { PEDRO_TIMELINE, PedroShot } from './pedroTimeline';
import { CameraState, getCameraState, getMoodLightSpec } from './cameraRig';
import { ManilaWorld } from './worlds/ManilaWorld';
import { NightBedroomWorld } from './worlds/NightBedroomWorld';
import { ColonialWorld } from './worlds/ColonialWorld';
import { KusinaWorld } from './worlds/KusinaWorld';

const CameraSync: React.FC<{ cam: CameraState }> = ({ cam }) => {
  const camera = useThree((s) => s.camera);
  useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, cam.pos, cam.lookAt]);
  return null;
};

const SceneContents: React.FC<{ shot: PedroShot; frame: number }> = ({ shot, frame }) => {
  const cam = getCameraState(frame, shot);
  const lights = getMoodLightSpec(shot.mood, frame);

  return (
    <>
      <color attach="background" args={[lights.bg]} />
      <fog attach="fog" args={[lights.fogColor, lights.fogNear, lights.fogFar]} />

      <CameraSync cam={cam} />

      {/* Fixed 3-light rig (no dynamic mount/unmount -> zero shader compile stalls) */}
      <hemisphereLight args={[lights.hemiSky, lights.hemiGround, lights.hemiInt]} />
      <directionalLight
        color={lights.dirColor}
        intensity={lights.dirInt}
        position={lights.dirPos}
      />
      <pointLight
        color={lights.pointColor}
        intensity={lights.pointInt}
        distance={14}
        decay={2}
        position={lights.pointPos}
      />

      {(shot.world === 'manila_street' || shot.world === 'plaza_calendar') && (
        <ManilaWorld shot={shot} camPos={cam.pos} />
      )}
      {shot.world === 'night_bedroom' && <NightBedroomWorld shot={shot} camPos={cam.pos} />}
      {(shot.world === 'colonial_map' ||
        shot.world === 'colonial_study' ||
        shot.world === 'calendar_hero') && <ColonialWorld shot={shot} camPos={cam.pos} />}
      {shot.world === 'kusina' && <KusinaWorld shot={shot} camPos={cam.pos} />}
    </>
  );
};

export const PedroSceneDirector: React.FC = () => {
  const frame = useCurrentFrame();
  const shot =
    PEDRO_TIMELINE.shots.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    PEDRO_TIMELINE.shots[PEDRO_TIMELINE.shots.length - 1];

  return (
    <ThreeCanvas
      width={1080}
      height={1920}
      dpr={1}
      shadows={false}
      camera={{ fov: 46, near: 0.1, far: 240, position: [0, 1.8, 6.2] }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
    >
      <SceneContents shot={shot} frame={frame} />
    </ThreeCanvas>
  );
};
