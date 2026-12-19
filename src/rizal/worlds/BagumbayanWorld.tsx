import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { RizalShot } from '../rizalTimeline';
import { getGrassHillTexture, getSparkleTexture } from '../rizalTextures';
import { RizalStickmanRig } from '../RizalStickmanRig';
import { DustMotes, PalmTree, RizalSkyDome, SunbeamShaft } from './RizalCommonProps';

export const BagumbayanWorld: React.FC<{
  shot: RizalShot;
  camPos: [number, number, number];
}> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const localF = Math.max(0, frame - shot.startFrame);
  const grassTex = useMemo(() => getGrassHillTexture(5, 5), []);
  const sunGlowTex = useMemo(() => getSparkleTexture(), []);

  // Solemn, serene, respectful tribute — zero graphic violence or blood
  return (
    <group>
      <RizalSkyDome variant="bagumbayan" />

      {/* Quiet dawn field (muted sepia olive) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[90, 90]} />
        <meshLambertMaterial map={grassTex} color="#7e6c5a" />
      </mesh>

      {/* Soft radial golden sunrise halo behind horizon (zero hard polygon edge) */}
      <mesh position={[0, 2.15, -16]}>
        <planeGeometry args={[16, 14]} />
        <meshBasicMaterial
          map={sunGlowTex}
          color="#f7cfa0"
          transparent
          opacity={0.78}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Soft mist rays */}
      <SunbeamShaft position={[-1.4, 3.6, -6]} rotationZ={0.22} width={3.6} height={8.5} opacity={0.22} />
      <SunbeamShaft position={[1.4, 3.6, -6]} rotationZ={-0.22} width={3.6} height={8.5} opacity={0.22} />

      {/* Distant calm silhouette trees */}
      <PalmTree position={[-4.8, 0, -9]} scale={1.15} seed={81} tint="#433834" />
      <PalmTree position={[4.6, 0, -10]} scale={1.08} seed={82} tint="#433834" />

      {/* Lone dignified silhouette of Dr. Jose Rizal standing upright at sunrise */}
      <RizalStickmanRig
        role="bagumbayan_silhouette"
        position={[0, 0, -1.8]}
        camPos={camPos}
        scale={1.12}
        expression="calm"
        leftArm="behind_back"
        rightArm="behind_back"
        seed={96}
        withShadow={true}
      />

      {/* Quiet tiny birds slowly soaring upward across morning sky */}
      {[0, 1, 2, 3, 4].map((i) => {
        const rise = (localF / 316) * 2.8 + i * 0.14;
        const bx = -2.2 + i * 1.15 + Math.sin(localF * 0.03 + i * 2) * 0.35;
        const by = 2.6 + rise * 0.85;
        const wing = Math.sin(localF * 0.18 + i * 1.6) * 0.12;
        return (
          <group key={i} position={[bx, by, -8.5]} scale={[0.18, 0.18, 0.18]}>
            <mesh position={[-0.45, wing, 0]} rotation={[0, 0, 0.35 + wing * 2]}>
              <boxGeometry args={[0.9, 0.08, 0.04]} />
              <meshBasicMaterial color="#2a2220" side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0.45, wing, 0]} rotation={[0, 0, -0.35 - wing * 2]}>
              <boxGeometry args={[0.9, 0.08, 0.04]} />
              <meshBasicMaterial color="#2a2220" side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}

      {/* Minimalist subtle "1896" memorial dust floating slowly */}
      <DustMotes count={12} spread={[5, 3.2, 4]} origin={[0, 2.0, -2.5]} color="#f6dfc0" seed={1896} />
    </group>
  );
};
