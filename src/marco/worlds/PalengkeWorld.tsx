import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { MarcoShot } from '../marcoTimeline';
import { MarcoStickmanRig } from '../MarcoStickmanRig';
import { getFishSignTexture, getFishTrayTexture, getWetTileFloorTexture } from '../marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow, SkyDome } from '../../pedro/worlds/CommonProps';

interface WorldProps {
  shot: MarcoShot;
  camPos: [number, number, number];
}

export const PalengkeWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const wetFloorTex = useMemo(() => getWetTileFloorTexture(6, 6), []);
  const woodStallTex = useMemo(() => getWoodPlankTexture('stall', '#8c5a32', '#4a2b12', 2, 2), []);
  const fishTrayTex = useMemo(() => getFishTrayTexture(), []);
  const fishSignTex = useMemo(() => getFishSignTexture(), []);

  const isFlashback = shot.id === 'sh07_child_flashback';
  const sway = Math.sin(frame * 0.07) * 0.06;

  if (isFlashback) {
    return (
      <group>
        <SkyDome variant="colonial" />
        {/* Warm sepia rustic stone path for child Nena flashback */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[28, 28]} />
          <meshLambertMaterial map={wetFloorTex} color="#b08968" />
        </mesh>
        {/* Old woven baskets & rustic wooden cart wheels (no modern store sign in child flashback!) */}
        {[-1.45, 1.25].map((bx, i) => (
          <group key={bx} position={[bx, 0, -1.1 + i * 0.35]}>
            <GroundBlobShadow position={[0, 0.016, 0]} scale={[1.2, 0.9]} opacity={0.55} />
            <mesh position={[0, 0.28, 0]}>
              <cylinderGeometry args={[0.42, 0.32, 0.54, 10]} />
              <meshLambertMaterial map={woodStallTex} color="#c49a6c" />
            </mesh>
          </group>
        ))}
        {/* Rustic wooden fence posts in sepia distance */}
        {[-2.2, -0.6, 0.9, 2.2].map((fx) => (
          <mesh key={fx} position={[fx, 0.65, -2.4]}>
            <boxGeometry args={[0.14, 1.3, 0.14]} />
            <meshLambertMaterial color="#5c3a21" />
          </mesh>
        ))}
        <mesh position={[0, 0.85, -2.4]}>
          <boxGeometry args={[5.2, 0.1, 0.08]} />
          <meshLambertMaterial color="#5c3a21" />
        </mesh>

        <MarcoStickmanRig
          role="young_nena"
          position={[-0.2 + Math.sin(frame * 0.05) * 0.15, 0, -0.3]}
          camPos={camPos}
          scale={0.78}
          expression="tired"
          leftArm="hold_plate"
          rightArm="plead"
          heldProp="basket"
          sweatDrop
          seed={41}
        />
      </group>
    );
  }

  return (
    <group>
      <SkyDome variant="night" />

      {/* Wet Palengke Tile Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshLambertMaterial map={wetFloorTex} />
      </mesh>

      {/* Market Back Wall & Stall Neighbor Silhouettes */}
      <mesh position={[0, 2.5, -3.4]}>
        <planeGeometry args={[18, 5.2]} />
        <meshLambertMaterial color="#334155" />
      </mesh>

      {/* Main Wooden Fish Stall */}
      <group position={[0, 0, -0.95]}>
        <GroundBlobShadow position={[0, 0.018, 0.2]} scale={[3.8, 1.7]} opacity={0.62} />
        {/* Wooden Table Base */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[3.1, 0.9, 1.1]} />
          <meshLambertMaterial map={woodStallTex} />
        </mesh>
        {/* Tilted Metal Batya Ice Trays loaded with painted Fish */}
        {[-0.85, 0.85].map((tx) => (
          <group key={tx} position={[tx, 0.96, 0.08]} rotation={[0.14, 0, 0]}>
            <mesh>
              <boxGeometry args={[1.35, 0.12, 0.88]} />
              <meshLambertMaterial color="#94a3b8" />
            </mesh>
            <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.26, 0.78]} />
              <meshBasicMaterial map={fishTrayTex} />
            </mesh>
          </group>
        ))}

        {/* Wooden Awning Posts & Striped Market Roof */}
        {[-1.55, 1.55].map((px) => (
          <mesh key={px} position={[px, 1.85, -0.4]}>
            <boxGeometry args={[0.14, 3.7, 0.14]} />
            <meshLambertMaterial color="#4a2e16" />
          </mesh>
        ))}
        <mesh position={[0, 3.55, 0.15]} rotation={[0.22, 0, 0]}>
          <boxGeometry args={[3.7, 0.12, 2.25]} />
          <meshLambertMaterial color="#1d4ed8" />
        </mesh>

        {/* Hanging Signboard ISDA • PRESKO */}
        <mesh position={[0, 2.95, 0.85]}>
          <boxGeometry args={[1.85, 0.76, 0.08]} />
          <meshBasicMaterial map={fishSignTex} />
        </mesh>

        {/* Swaying Hanging Warm Tungsten Lamp + Light Cone */}
        <group position={[0, 3.4, 0.4]} rotation={[0, 0, sway]}>
          <mesh position={[0, -0.35, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.7, 6]} />
            <meshBasicMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, -0.72, 0]}>
            <coneGeometry args={[0.28, 0.18, 12]} />
            <meshLambertMaterial color="#334155" />
          </mesh>
          <mesh position={[0, -0.82, 0]}>
            <sphereGeometry args={[0.1, 10, 8]} />
            <meshBasicMaterial color="#fef08a" />
          </mesh>
          <mesh position={[0, -1.9, 0]}>
            <coneGeometry args={[1.4, 2.4, 14, 1, true]} />
            <meshBasicMaterial
              color="#fde68a"
              transparent
              opacity={0.09}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      </group>

      {/* Plastic Ice Bucket next to stall */}
      <group position={[-1.9, 0, -0.3]}>
        <GroundBlobShadow position={[0, 0.016, 0]} scale={[0.9, 0.9]} opacity={0.55} />
        <mesh position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.3, 0.25, 0.56, 12]} />
          <meshLambertMaterial color="#0284c7" />
        </mesh>
      </group>

      {/* Aling Nena working cleanly BEHIND the fish stall counter */}
      <MarcoStickmanRig
        role="nena"
        outfit="apron"
        position={[-0.08, 0, -1.72]}
        camPos={camPos}
        scale={0.98}
        expression={
          shot.id === 'sh06_no_read'
            ? 'plead'
            : shot.id === 'sh05_palengke_coins'
            ? 'warm_smile'
            : 'tired'
        }
        leftArm={shot.id === 'sh05_palengke_coins' ? 'hold_paper' : 'point'}
        rightArm={shot.id === 'sh05_palengke_coins' ? 'hold_plate' : 'wave'}
        heldProp={shot.id === 'sh05_palengke_coins' ? 'coins' : null}
        sweatDrop={shot.id === 'sh04_palengke_work' || shot.id === 'sh06_no_read'}
        seed={11}
      />

      {/* Young Marco in background uniform during sh05 */}
      {shot.id === 'sh05_palengke_coins' && (
        <MarcoStickmanRig
          role="marco"
          outfit="uniform"
          position={[1.45, 0, -1.6]}
          camPos={camPos}
          scale={0.82}
          expression="happy"
          rightArm="wave"
          seed={5}
        />
      )}
    </group>
  );
};
