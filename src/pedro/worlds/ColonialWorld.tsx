import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PedroShot } from '../pedroTimeline';
import { StickmanRig } from '../StickmanRig';
import {
  getCalendarPageTexture,
  getColonialMapTexture,
  getDecreeTexture,
  getWoodPlankTexture,
} from '../textures';
import { GroundBlobShadow, SkyDome } from './CommonProps';

interface ColonialWorldProps {
  shot: PedroShot;
  camPos: [number, number, number];
}

export const ColonialWorld: React.FC<ColonialWorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localF = Math.max(0, frame - shot.startFrame);

  const mapTex = useMemo(() => getColonialMapTexture(), []);
  const mahoganyTex = useMemo(() => getWoodPlankTexture('mahogany', '#592919', '#2b1209', 3, 2), []);
  const decreePlain = useMemo(() => getDecreeTexture(false), []);
  const decreeStamped = useMemo(() => getDecreeTexture(true), []);

  const calDec30 = useMemo(() => getCalendarPageTexture('LUNES', 'DISYEMBRE', '30', '1844'), []);
  const calDec31Cross = useMemo(
    () => getCalendarPageTexture('MARTES', 'DISYEMBRE', '31', '1844', { crossedRed: true, burado: true }),
    []
  );
  const calJan1 = useMemo(
    () => getCalendarPageTexture('MIYERKULES', 'ENERO', '1', '1845', { festive: true }),
    []
  );

  // Stamp animation in sh21 (burahin!)
  const stampFrame = shot.id === 'sh21_governor_decree' ? Math.max(0, localF - 66) : 0;
  const stampSpring = spring({ frame: stampFrame, fps, config: { damping: 12, stiffness: 180 } });
  const isStamped = shot.id === 'sh21_governor_decree' && localF >= 70;
  const stampY = shot.id === 'sh21_governor_decree'
    ? interpolate(stampSpring, [0, 1], [1.95, 1.02])
    : 1.9;

  // Hero Calendar flip in sh22 (Mula Disyembre 30, dumiretso agad sa Enero 1)
  const tear1 = spring({
    frame: shot.id === 'sh22_dec30_to_jan1' ? Math.max(0, localF - 24) : 0,
    fps,
    config: { damping: 14, stiffness: 130 },
  });
  const tear2 = spring({
    frame: shot.id === 'sh22_dec30_to_jan1' ? Math.max(0, localF - 56) : 0,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  if (shot.world === 'colonial_map') {
    const galleonBob = Math.sin(localF * 0.14) * 0.06;
    const galleonX = interpolate(localF, [0, 160], [-1.8, 0.5], { extrapolateRight: 'clamp' });

    return (
      <group>
        <SkyDome variant="colonial" />
        {/* Warm Dark Table Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[40, 40]} />
          <meshLambertMaterial map={mahoganyTex} />
        </mesh>

        {/* Parchment Map Slab */}
        <group position={[0, 0.12, 0]}>
          <GroundBlobShadow position={[0, -0.09, 0]} scale={[7.2, 4.0]} opacity={0.6} />
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[6.8, 0.16, 3.6]} />
            <meshLambertMaterial color="#593a1f" />
          </mesh>
          <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.5, 3.35]} />
            <meshBasicMaterial map={mapTex} />
          </mesh>

          {/* Miniature Spanish Galleon */}
          <group position={[galleonX, 0.25 + galleonBob, 0.65]} rotation={[0, 0.25, Math.sin(localF * 0.12) * 0.05]}>
            <mesh position={[0, 0.08, 0]} scale={[1.4, 0.5, 0.65]}>
              <boxGeometry args={[0.45, 0.35, 0.45]} />
              <meshLambertMaterial color="#5c3317" />
            </mesh>
            <mesh position={[0, 0.42, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.68, 6]} />
              <meshLambertMaterial color="#3f2411" />
            </mesh>
            <mesh position={[0.02, 0.46, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.38, 0.42]} />
              <meshBasicMaterial color="#fffbeb" side={THREE.DoubleSide} />
            </mesh>
          </group>

          {/* Floating Philippines vs Asia Day Difference Badges (offset cleanly from map text) */}
          <mesh position={[0.48, 0.52 + Math.sin(localF * 0.14) * 0.05, 0.62]}>
            <cylinderGeometry args={[0.16, 0.16, 0.07, 16]} />
            <meshPhongMaterial color="#dc2626" shininess={50} />
          </mesh>
          <mesh position={[-1.4, 0.55 + Math.cos(localF * 0.14) * 0.05, -0.25]}>
            <cylinderGeometry args={[0.16, 0.16, 0.07, 16]} />
            <meshPhongMaterial color="#eab308" shininess={50} />
          </mesh>
        </group>
      </group>
    );
  }

  if (shot.world === 'colonial_study') {
    return (
      <group>
        <SkyDome variant="colonial" />
        {/* Wood Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[30, 30]} />
          <meshLambertMaterial map={mahoganyTex} />
        </mesh>

        {/* Mahogany Panelled Study Wall */}
        <group position={[0, 0, -2.5]}>
          <mesh position={[0, 2.5, 0]}>
            <boxGeometry args={[11, 5.2, 0.3]} />
            <meshLambertMaterial map={mahoganyTex} />
          </mesh>
          {/* Ornate Gold Frame behind Governor */}
          <mesh position={[0, 2.6, 0.18]}>
            <boxGeometry args={[2.6, 1.5, 0.08]} />
            <meshPhongMaterial color="#ca8a04" shininess={65} />
          </mesh>
          <mesh position={[0, 2.6, 0.23]}>
            <planeGeometry args={[2.25, 1.15]} />
            <meshBasicMaterial map={calDec31Cross} />
          </mesh>
        </group>

        {/* Gobernador-Heneral behind Desk */}
        <StickmanRig
          role="gobernador"
          position={[0, 0.05, -1.05]}
          camPos={camPos}
          scale={1.06}
          expression={shot.id === 'sh21_governor_decree' ? 'angry' : 'neutral'}
          leftArm="crossed"
          rightArm={shot.id === 'sh21_governor_decree' ? 'slam' : 'point'}
          seed={14}
        />

        {/* Mahogany Desk */}
        <group position={[0, 0, 0.25]}>
          <GroundBlobShadow position={[0, 0.02, 0]} scale={[4.4, 2.0]} opacity={0.62} />
          <mesh position={[0, 0.48, 0]}>
            <boxGeometry args={[3.8, 0.96, 1.5]} />
            <meshLambertMaterial map={mahoganyTex} />
          </mesh>
          <mesh position={[0, 0.98, 0]}>
            <boxGeometry args={[4.0, 0.08, 1.65]} />
            <meshLambertMaterial color="#3f1a0e" />
          </mesh>
          {/* Royal Decree Parchment */}
          <mesh position={[-0.08, 1.03, 0.12]} rotation={[-Math.PI / 2, 0, -0.04]}>
            <planeGeometry args={[1.35, 1.56]} />
            <meshBasicMaterial map={isStamped ? decreeStamped : decreePlain} />
          </mesh>
          {/* Giant Wooden/Brass Stamp resting right of stamped text */}
          {shot.id === 'sh21_governor_decree' && (
            <group position={[0.48, stampY, 0.32]}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.09, 0.12, 0.32, 12]} />
                <meshLambertMaterial color="#7f1d1d" />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.34, 0.09, 0.24]} />
                <meshPhongMaterial color="#ca8a04" shininess={60} />
              </mesh>
            </group>
          )}
        </group>
      </group>
    );
  }

  // shot.world === 'calendar_hero' (sh22: Mula Disyembre 30, dumiretso agad sa Enero 1)
  return (
    <group>
      <SkyDome variant="colonial" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[32, 32]} />
        <meshLambertMaterial map={mahoganyTex} />
      </mesh>

      <group position={[0, 0, 0]}>
        <GroundBlobShadow position={[0, 0.02, 0]} scale={[3.0, 1.6]} opacity={0.65} />
        {/* Wooden Pedestal Frame */}
        <mesh position={[0, 1.9, -0.1]}>
          <boxGeometry args={[2.3, 2.75, 0.22]} />
          <meshLambertMaterial color="#3b1d0f" />
        </mesh>

        {/* Base Target Page: Enero 1 */}
        <mesh position={[0, 1.9, 0.03]}>
          <planeGeometry args={[2.05, 2.55]} />
          <meshBasicMaterial map={calJan1} />
        </mesh>

        {/* Middle Page: Disyembre 31 Crossed Out (flies away on tear2) */}
        {localF < 105 && (
          <mesh
            position={[interpolate(tear2, [0, 1], [0, -2.5]), 1.9 + interpolate(tear2, [0, 1], [0, 1.4]), 0.07]}
            rotation={[0, 0, interpolate(tear2, [0, 1], [0, 1.1])]}
          >
            <planeGeometry args={[2.05, 2.55]} />
            <meshBasicMaterial map={calDec31Cross} transparent opacity={1 - tear2} />
          </mesh>
        )}

        {/* Top Page: Disyembre 30 (tears off on tear1) */}
        {localF < 62 && (
          <mesh
            position={[interpolate(tear1, [0, 1], [0, 2.4]), 1.9 - interpolate(tear1, [0, 1], [0, 1.8]), 0.12]}
            rotation={[0, 0, interpolate(tear1, [0, 1], [0, -0.9])]}
          >
            <planeGeometry args={[2.05, 2.55]} />
            <meshBasicMaterial map={calDec30} transparent opacity={1 - tear1} />
          </mesh>
        )}
      </group>
    </group>
  );
};
