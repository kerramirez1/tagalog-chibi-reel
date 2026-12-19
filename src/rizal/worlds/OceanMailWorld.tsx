import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { RizalShot } from '../rizalTimeline';
import {
  getAgedWoodTexture,
  getDustPuffTexture,
  getGrassHillTexture,
  getNewsBannerTexture,
  getOceanWaveTexture,
} from '../rizalTextures';
import { dampedSpring, easeOutCubic } from '../motion';
import { DustMotes, PalmTree, RizalSkyDome } from './RizalCommonProps';

export const OceanMailWorld: React.FC<{ shot: RizalShot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const localF = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const t = localF / dur;

  const oceanTex = useMemo(() => {
    const tex = getOceanWaveTexture(6, 5).clone();
    tex.needsUpdate = true;
    return tex;
  }, []);
  const woodTex = useMemo(() => getAgedWoodTexture('boat_wood', '#6c3e20', '#3a1f0e', 2, 1), []);
  const grassTex = useMemo(() => getGrassHillTexture(3, 2), []);
  const bannerTex = useMemo(() => getNewsBannerTexture('LOTTO SA MAYNILA'), []);
  const steamTex = useMemo(() => getDustPuffTexture(), []);

  // Deterministic wave scroll (no clock!)
  oceanTex.offset.x = (frame * 0.008) % 1;
  oceanTex.offset.y = Math.sin(frame * 0.025) * 0.04;

  // Boat sails from left across waves toward Dapitan headland on the right
  const boatX = -2.2 + easeOutCubic(Math.min(1, t * 1.15)) * 3.1;
  const boatBobY = Math.sin(frame * 0.085) * 0.11;
  const boatPitch = Math.sin(frame * 0.085 - 0.8) * 0.055;
  const flagLag = Math.sin(Math.max(0, frame - 3) * 0.18) * 0.14;

  const bannerPop = dampedSpring(Math.max(0, localF - 88), { stiffness: 250, damping: 14 });
  const envT = Math.max(0, Math.min(1, (localF - 105) / 85));

  return (
    <group>
      <RizalSkyDome variant="ocean" />

      {/* Painted Rolling Ocean Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[70, 55]} />
        <meshLambertMaterial map={oceanTex} />
      </mesh>

      {/* Distant Dapitan Headland Silhouette */}
      <group position={[4.5, -0.2, -9.5]}>
        <mesh scale={[5.2, 2.2, 2.6]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshLambertMaterial map={grassTex} color="#8ab08e" />
        </mesh>
        <PalmTree position={[-1.4, 1.35, 0.2]} scale={0.72} seed={31} />
        <PalmTree position={[0.6, 1.75, -0.4]} scale={0.85} seed={32} />
      </group>

      {/* 1892 Vintage Steam / Mail Boat */}
      <group position={[boatX, 0.18 + boatBobY, -1.6]} rotation={[0, 0.12, boatPitch]}>
        {/* Wooden Hull */}
        <mesh position={[0, 0.22, 0]} scale={[1.85, 0.48, 0.72]}>
          <boxGeometry args={[1.45, 0.9, 1.1]} />
          <meshLambertMaterial map={woodTex} />
        </mesh>
        {/* Prow tip */}
        <mesh position={[1.45, 0.3, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.38, 0.75, 6]} />
          <meshLambertMaterial color="#593318" />
        </mesh>
        {/* Cream Cabin Deckhouse */}
        <mesh position={[-0.1, 0.68, 0]}>
          <boxGeometry args={[1.65, 0.56, 0.64]} />
          <meshLambertMaterial color="#f2e6cf" />
        </mesh>
        {/* Portholes */}
        {[-0.5, 0.0, 0.5].map((px) => (
          <mesh key={px} position={[px, 0.72, 0.33]}>
            <circleGeometry args={[0.08, 12]} />
            <meshBasicMaterial color="#1f3a52" />
          </mesh>
        ))}
        {/* Dark Smokestack Funnel */}
        <mesh position={[0.25, 1.28, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.85, 10]} />
          <meshLambertMaterial color="#2b2724" />
        </mesh>
        <mesh position={[0.25, 1.56, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.14, 10]} />
          <meshBasicMaterial color="#991b1b" />
        </mesh>
        {/* Mast & Fluttering Mail Flag */}
        <mesh position={[-0.7, 1.48, 0]}>
          <cylinderGeometry args={[0.03, 0.04, 1.55, 6]} />
          <meshLambertMaterial color="#3c2212" />
        </mesh>
        <mesh position={[-0.95, 2.08, 0]} rotation={[0, flagLag, 0]}>
          <planeGeometry args={[0.48, 0.28]} />
          <meshBasicMaterial color="#e6c677" side={THREE.DoubleSide} />
        </mesh>
        {/* Gentle cartoon steam puffs drifting behind funnel */}
        {[0, 1, 2, 3].map((i) => {
          const cycle = ((frame * 0.032 + i * 0.25) % 1);
          return (
            <mesh
              key={i}
              position={[0.25 - cycle * 1.45, 1.82 + cycle * 0.95, 0]}
              scale={[0.3 + cycle * 0.55, 0.25 + cycle * 0.45, 1]}
            >
              <planeGeometry args={[1, 1]} />
              <meshBasicMaterial
                map={steamTex}
                transparent
                opacity={(1 - cycle) * 0.65}
                depthWrite={false}
              />
            </mesh>
          );
        })}
      </group>

      {/* Floating News Banner ("BALITA • 1892 / LOTTO SA MAYNILA") */}
      {bannerPop > 0.01 && (
        <group
          position={[0.0, 2.58 + Math.sin(frame * 0.08) * 0.06, -0.5]}
          scale={[bannerPop, bannerPop, 1]}
        >
          <mesh>
            <planeGeometry args={[2.55, 0.8]} />
            <meshBasicMaterial map={bannerTex} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* Gliding vintage envelope carrying news toward Dapitan */}
      {envT > 0.01 && (
        <group
          position={[
            boatX * (1 - envT) + 2.1 * envT,
            1.65 + Math.sin(envT * Math.PI) * 1.2,
            -1.0,
          ]}
          rotation={[0, 0, Math.sin(envT * Math.PI * 2) * 0.16]}
        >
          <mesh>
            <planeGeometry args={[0.62, 0.4]} />
            <meshBasicMaterial color="#f8edd2" />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[0.06, 12]} />
            <meshBasicMaterial color="#991b1b" />
          </mesh>
        </group>
      )}

      <DustMotes count={10} spread={[6, 2.2, 3]} origin={[0, 1.9, -1]} color="#eaf6ff" seed={55} />
    </group>
  );
};
