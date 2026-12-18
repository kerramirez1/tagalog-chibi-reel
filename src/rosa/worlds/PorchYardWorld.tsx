import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { getCobbleTexture, getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow, SkyDome } from '../../pedro/worlds/CommonProps';
import { RosaShot } from '../rosaTimeline';
import { RosaStickmanRig } from '../RosaStickmanRig';

interface WorldProps {
  shot: RosaShot;
  camPos: [number, number, number];
}

export const PorchYardWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const cobbleTex = useMemo(() => getCobbleTexture(8, 8), []);
  const woodTex = useMemo(() => getWoodPlankTexture('porch_wood', '#7c4d29', '#3d220e', 3, 2), []);

  const tCar =
    shot.id === 'r11_car_arrives'
      ? interpolate(frame, [shot.startFrame, shot.startFrame + 85], [-4.5, -0.55], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.cubic),
        })
      : -0.55;

  const tapeLen =
    shot.id === 'r12_measure_lot'
      ? interpolate(frame, [shot.startFrame, shot.endFrame], [0.2, 2.2], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <group>
      <SkyDome variant="morning" />

      {/* Provincial Dirt & Cobble Yard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[32, 32]} />
        <meshLambertMaterial map={cobbleTex} color="#a89078" />
      </mesh>

      {/* Old Provincial House Porch in Background */}
      <group position={[-1.4, 0, -2.5]}>
        <mesh position={[0, 1.4, 0]}>
          <boxGeometry args={[3.8, 2.8, 2.2]} />
          <meshLambertMaterial map={woodTex} />
        </mesh>
        <mesh position={[0, 3.25, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3.1, 1.4, 4]} />
          <meshLambertMaterial color="#7f1d1d" />
        </mesh>
      </group>

      {/* Shiny Red-Burgundy Sedan Arriving */}
      <group position={[tCar, 0, -0.2]}>
        <GroundBlobShadow position={[0, 0.02, 0]} scale={[3.4, 1.65]} opacity={0.62} />
        {/* Car Body */}
        <mesh position={[0, 0.56, 0]}>
          <boxGeometry args={[2.7, 0.58, 1.18]} />
          <meshLambertMaterial color="#be123c" />
        </mesh>
        {/* Cabin */}
        <mesh position={[-0.1, 1.05, 0]}>
          <boxGeometry args={[1.45, 0.48, 1.02]} />
          <meshLambertMaterial color="#9f1239" />
        </mesh>
        {/* Slanted Glass Windshield flushed against hood-to-cabin step */}
        <mesh position={[0.64, 1.02, 0]} rotation={[0, Math.PI / 2, -0.45]}>
          <planeGeometry args={[0.96, 0.52]} />
          <meshBasicMaterial color="#bae6fd" side={THREE.DoubleSide} />
        </mesh>
        {/* Wheels */}
        {[-0.85, 0.85].map((wx) =>
          [-0.58, 0.58].map((wz) => (
            <mesh key={`${wx}_${wz}`} position={[wx, 0.25, wz]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.25, 0.25, 0.16, 14]} />
              <meshLambertMaterial color="#0f172a" />
            </mesh>
          ))
        )}
      </group>

      {/* Yellow Measuring Tape Stretching on the Land (r12_measure_lot) */}
      {shot.id === 'r12_measure_lot' && (
        <mesh position={[0.85 + tapeLen / 2, 0.08, -0.4]}>
          <boxGeometry args={[tapeLen, 0.04, 0.08]} />
          <meshBasicMaterial color="#facc15" />
        </mesh>
      )}

      {/* Lorna ("walang pamasahe" arriving flashily with car & shades!) */}
      <RosaStickmanRig
        role="lorna"
        position={[0.75, 0, 0.5]}
        camPos={camPos}
        scale={0.95}
        shades
        expression="smug"
        leftArm="crossed"
        rightArm="wave"
        seed={44}
      />

      {/* Ricardo (shows clearly during measure shot r12 so r11 focuses cleanly on Lorna & Car) */}
      {shot.id === 'r12_measure_lot' && (
        <RosaStickmanRig
          role="ricardo"
          position={[1.75, 0, -0.45]}
          camPos={camPos}
          scale={0.98}
          glasses
          expression="greedy"
          leftArm="point"
          rightArm="hold_paper"
          heldProp="tape"
          seed={12}
        />
      )}
    </group>
  );
};
