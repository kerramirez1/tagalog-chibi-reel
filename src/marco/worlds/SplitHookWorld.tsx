import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate, useCurrentFrame } from 'remotion';
import { MarcoShot } from '../marcoTimeline';
import { MarcoStickmanRig } from '../MarcoStickmanRig';
import { getBestidaFloralTexture, getSparkleGlowTexture } from '../marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow } from '../../pedro/worlds/CommonProps';

interface WorldProps {
  shot: MarcoShot;
  camPos: [number, number, number];
}

export const SplitHookWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const floorTex = useMemo(() => getWoodPlankTexture('hook_floor', '#3a2b22', '#1d140f', 5, 5), []);
  const dressTex = useMemo(() => getBestidaFloralTexture(), []);
  const glowTex = useMemo(() => getSparkleGlowTexture(), []);

  const turnT =
    shot.id === 'sh03_hook_turn'
      ? interpolate(frame, [shot.startFrame, shot.endFrame], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <group>
      {/* Dramatic reflective dark wooden stage floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshLambertMaterial map={floorTex} color="#7c6858" />
      </mesh>

      {/* Atmospheric back divider silhouette pillar */}
      <mesh position={[0, 2.5, -2.8]}>
        <boxGeometry args={[0.24, 5.2, 0.24]} />
        <meshLambertMaterial color="#1e1b24" />
      </mesh>

      {/* Soft overhead light cones on Left (Aling Nena) & Right (Tiyahin) */}
      <mesh position={[-1.25, 2.6, -0.45]}>
        <coneGeometry args={[1.2, 5.2, 16, 1, true]} />
        <meshBasicMaterial
          color="#fcd34d"
          transparent
          opacity={shot.id === 'sh03_hook_turn' ? 0.04 : 0.09}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh position={[1.25, 2.6, -0.45]}>
        <coneGeometry args={[1.2, 5.2, 16, 1, true]} />
        <meshBasicMaterial
          color="#f472b6"
          transparent
          opacity={0.1}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* LEFT SIDE: Modest Wooden Ironing Table + Folded Bestida */}
      <group position={[-1.65, 0, -1.05]}>
        <GroundBlobShadow position={[0, 0.018, 0]} scale={[1.6, 0.9]} opacity={0.55} />
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[1.25, 0.1, 0.65]} />
          <meshLambertMaterial map={floorTex} />
        </mesh>
        {[-0.5, 0.5].map((lx) => (
          <mesh key={lx} position={[lx, 0.36, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.72, 8]} />
            <meshLambertMaterial color="#4a311d" />
          </mesh>
        ))}
        {/* Prepared Bestida folded lovingly */}
        <mesh position={[0.1, 0.82, 0]}>
          <boxGeometry args={[0.58, 0.1, 0.42]} />
          <meshLambertMaterial map={dressTex} />
        </mesh>
      </group>

      {/* RIGHT SIDE: Chic Vanity Mirror & Gift Box */}
      <group position={[1.65, 0, -1.05]}>
        <GroundBlobShadow position={[0, 0.018, 0]} scale={[1.5, 0.9]} opacity={0.55} />
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[0.95, 1.5, 0.12]} />
          <meshLambertMaterial color="#92400e" />
        </mesh>
        <mesh position={[0, 0.92, 0.07]}>
          <planeGeometry args={[0.72, 1.15]} />
          <meshBasicMaterial color="#cbd5e1" />
        </mesh>
        {/* Warm mirror frame highlight glow */}
        <mesh position={[0, 1.75, 0.15]}>
          <planeGeometry args={[0.9, 0.9]} />
          <meshBasicMaterial map={glowTex} transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>

      {/* CHARACTERS */}
      {/* Aling Nena left */}
      <MarcoStickmanRig
        role="nena"
        outfit="house"
        position={[-1.12, 0, -0.35]}
        camPos={camPos}
        scale={0.92}
        expression={shot.id === 'sh03_hook_turn' ? 'sad' : 'warm_smile'}
        leftArm="down"
        rightArm={shot.id === 'sh03_hook_turn' ? 'plead' : 'hold_paper'}
        heldProp={shot.id === 'sh03_hook_turn' ? null : 'invitation'}
        seed={7}
      />

      {/* Mayamang Tiyahin right */}
      <MarcoStickmanRig
        role="tiyahin"
        position={[1.12, 0, -0.35]}
        camPos={camPos}
        scale={0.95}
        expression="smug"
        shades
        leftArm="crossed"
        rightArm="wave"
        seed={19}
      />

      {/* Marco center in Graduation Toga turning away from Nena toward Tiyahin */}
      <MarcoStickmanRig
        role="marco"
        outfit="toga"
        gradCap
        position={[turnT * 0.42, 0, 0.2]}
        camPos={camPos}
        scale={0.98}
        expression={shot.id === 'sh03_hook_turn' ? 'shy' : 'neutral'}
        leftArm="down"
        rightArm={shot.id === 'sh03_hook_turn' ? 'point' : 'down'}
        tiltZ={-turnT * 0.06}
        seed={3}
      />
    </group>
  );
};
