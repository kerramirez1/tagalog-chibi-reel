import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getBurlapSackTexture, getContactShadowTexture, getSkyTexture } from '../textures';

export const SkyDome: React.FC<{ variant: 'morning' | 'night' | 'colonial' | 'festive' }> = ({ variant }) => {
  const tex = useMemo(() => getSkyTexture(variant), [variant]);
  return (
    <mesh position={[0, 4, 0]}>
      <sphereGeometry args={[120, 24, 16]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} />
    </mesh>
  );
};

export const GroundBlobShadow: React.FC<{
  position: [number, number, number];
  scale?: [number, number];
  opacity?: number;
}> = ({ position, scale = [1.4, 1.0], opacity = 0.55 }) => {
  const tex = useMemo(() => getContactShadowTexture(), []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={scale} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
};

export const RiceSackMesh: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  withLabel?: boolean;
  withShadow?: boolean;
}> = ({ position, rotation = [0, 0, 0], scale = 1, withLabel = true, withShadow = true }) => {
  const tex = useMemo(() => getBurlapSackTexture(withLabel), [withLabel]);
  return (
    <group position={position} rotation={rotation} scale={[scale, scale, scale]}>
      {withShadow && <GroundBlobShadow position={[0, 0.015, 0]} scale={[1.25, 0.9]} opacity={0.58} />}
      {/* Plump burlap sack body */}
      <mesh position={[0, 0.48, 0]} scale={[0.92, 1.15, 0.72]}>
        <sphereGeometry args={[0.46, 14, 12]} />
        <meshLambertMaterial map={tex} />
      </mesh>
      {/* Tied neck & rope ring */}
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[0.16, 0.09, 0.22, 10]} />
        <meshLambertMaterial color="#c49a62" />
      </mesh>
      <mesh position={[0, 0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.11, 0.025, 6, 12]} />
        <meshLambertMaterial color="#6d4822" />
      </mesh>
    </group>
  );
};
