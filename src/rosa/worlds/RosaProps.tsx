import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow } from '../../pedro/worlds/CommonProps';
import { getParolTexture } from '../rosaTextures';

export const RosaWoodenChair: React.FC<{
  position: [number, number, number];
  rotY?: number;
}> = ({ position, rotY = 0 }) => {
  const chairWood = useMemo(() => getWoodPlankTexture('rosa_chair', '#6e4020', '#381e0c', 1, 1), []);
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <GroundBlobShadow position={[0, 0.015, 0.05]} scale={[0.88, 0.88]} opacity={0.5} />
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.56, 0.06, 0.52]} />
        <meshLambertMaterial map={chairWood} />
      </mesh>
      {[-0.22, 0.22].map((lx) =>
        [-0.2, 0.2].map((lz) => (
          <mesh key={`${lx}_${lz}`} position={[lx, 0.225, lz]}>
            <cylinderGeometry args={[0.025, 0.025, 0.45, 8]} />
            <meshLambertMaterial color="#3b2010" />
          </mesh>
        ))
      )}
      {[-0.22, 0.22].map((px) => (
        <mesh key={px} position={[px, 0.84, -0.22]}>
          <cylinderGeometry args={[0.025, 0.025, 0.78, 8]} />
          <meshLambertMaterial color="#3b2010" />
        </mesh>
      ))}
      <mesh position={[0, 1.05, -0.22]}>
        <boxGeometry args={[0.48, 0.16, 0.04]} />
        <meshLambertMaterial map={chairWood} />
      </mesh>
      <mesh position={[0, 0.78, -0.22]}>
        <boxGeometry args={[0.48, 0.1, 0.04]} />
        <meshLambertMaterial map={chairWood} />
      </mesh>
    </group>
  );
};

export const RosaDiningTable: React.FC<{
  position?: [number, number, number];
  width?: number;
  depth?: number;
}> = ({ position = [0, 0, -0.1], width = 2.9, depth = 1.15 }) => {
  const tableWood = useMemo(() => getWoodPlankTexture('rosa_table', '#8f5930', '#4a2912', 3, 2), []);
  const hx = width / 2 - 0.18;
  const hz = depth / 2 - 0.16;
  return (
    <group position={position}>
      <GroundBlobShadow position={[0, 0.018, 0]} scale={[width + 0.45, depth + 0.45]} opacity={0.62} />
      <mesh position={[0, 0.82, 0]}>
        <boxGeometry args={[width, 0.1, depth]} />
        <meshLambertMaterial map={tableWood} />
      </mesh>
      {[-hx, hx].map((lx) =>
        [-hz, hz].map((lz) => (
          <mesh key={`${lx}_${lz}`} position={[lx, 0.41, lz]}>
            <cylinderGeometry args={[0.045, 0.045, 0.82, 8]} />
            <meshLambertMaterial color="#422510" />
          </mesh>
        ))
      )}
    </group>
  );
};

export const ParolLantern: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => {
  const parolTex = useMemo(() => getParolTexture(), []);
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh>
        <planeGeometry args={[0.85, 0.85]} />
        <meshBasicMaterial map={parolTex} alphaTest={0.2} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export const PaintedHomeBackdrop: React.FC<{
  wallTex: THREE.Texture;
  floorTex: THREE.Texture;
  wallColor?: string;
  wainscotColor?: string;
  windowColor?: string;
}> = ({
  wallTex,
  floorTex,
  wallColor = '#ffffff',
  wainscotColor = '#4a2c17',
  windowColor = '#fef3c7',
}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[28, 28]} />
      <meshLambertMaterial map={floorTex} />
    </mesh>
    <mesh position={[0, 2.35, -2.55]}>
      <planeGeometry args={[16, 4.8]} />
      <meshLambertMaterial map={wallTex} color={wallColor} />
    </mesh>
    <mesh position={[0, 0.48, -2.52]}>
      <planeGeometry args={[16, 0.96]} />
      <meshLambertMaterial color={wainscotColor} />
    </mesh>
    <mesh position={[0, 0.98, -2.51]}>
      <boxGeometry args={[16, 0.06, 0.05]} />
      <meshLambertMaterial color="#2e190b" />
    </mesh>
    {/* Window Left */}
    <group position={[-2.6, 2.15, -2.48]}>
      <mesh>
        <boxGeometry args={[1.5, 1.35, 0.08]} />
        <meshLambertMaterial color="#4a2b12" />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[1.28, 1.12]} />
        <meshBasicMaterial color={windowColor} />
      </mesh>
    </group>
    {/* Overhead Bulb */}
    <group position={[0, 3.35, -0.35]}>
      <mesh position={[0, -0.3, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.6, 6]} />
        <meshBasicMaterial color="#1f2937" />
      </mesh>
      <mesh position={[0, -0.62, 0]}>
        <coneGeometry args={[0.25, 0.16, 12]} />
        <meshLambertMaterial color="#92400e" />
      </mesh>
      <mesh position={[0, -0.7, 0]}>
        <sphereGeometry args={[0.085, 10, 8]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
    </group>
  </group>
);
