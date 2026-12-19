// CinematicCamera: deterministic camera choreography synced to Remotion frames.
import React from 'react';
import { useThree } from '@react-three/fiber';

export interface CameraShotState {
  pos: [number, number, number];
  lookAt: [number, number, number];
  fov?: number;
}

export const CameraSync: React.FC<{ cam: CameraShotState }> = ({ cam }) => {
  const camera = useThree((s) => s.camera);
  React.useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
    if (cam.fov && 'fov' in camera && Math.abs((camera as { fov: number }).fov - cam.fov) > 0.05) {
      (camera as { fov: number; updateProjectionMatrix: () => void }).fov = cam.fov;
      (camera as { updateProjectionMatrix: () => void }).updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }, [camera, cam.pos, cam.lookAt, cam.fov]);
  return null;
};

/** Computes camera yaw angle in radians around Y so billboarded characters pick front/3q/side/rear accurately. */
export function cameraYawFromState(cam: CameraShotState): number {
  return Math.atan2(cam.pos[0] - cam.lookAt[0], cam.pos[2] - cam.lookAt[2]);
}
