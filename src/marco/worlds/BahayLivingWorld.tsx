import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { MarcoShot } from '../marcoTimeline';
import { MarcoStickmanRig } from '../MarcoStickmanRig';
import {
  getAbakadaTexture,
  getBedroomPlasterTexture,
  getBestidaFloralTexture,
  getClock5AMTexture,
  getInvitationTexture,
  getSparkleGlowTexture,
  getStudyWallTexture,
  getWarmHomePlasterTexture,
} from '../marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow } from '../../pedro/worlds/CommonProps';

interface WorldProps {
  shot: MarcoShot;
  camPos: [number, number, number];
}

const WoodenChair: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const chairWood = useMemo(() => getWoodPlankTexture('chair_wood', '#6e4020', '#381e0c', 1, 1), []);
  return (
    <group position={position}>
      <GroundBlobShadow position={[0, 0.015, 0.05]} scale={[0.9, 0.9]} opacity={0.5} />
      {/* Seat */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.56, 0.06, 0.52]} />
        <meshLambertMaterial map={chairWood} />
      </mesh>
      {/* 4 Legs */}
      {[-0.22, 0.22].map((lx) =>
        [-0.2, 0.2].map((lz) => (
          <mesh key={`${lx}_${lz}`} position={[lx, 0.225, lz]}>
            <cylinderGeometry args={[0.025, 0.025, 0.45, 8]} />
            <meshLambertMaterial color="#3b2010" />
          </mesh>
        ))
      )}
      {/* Backrest posts & slats */}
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

export const BahayLivingWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();

  const floorTex = useMemo(() => getWoodPlankTexture('bahay_floor', '#6e4526', '#382010', 4, 4), []);
  const homeWallTex = useMemo(() => getWarmHomePlasterTexture(), []);
  const bedroomWallTex = useMemo(() => getBedroomPlasterTexture(), []);
  const studyWallTex = useMemo(() => getStudyWallTexture(), []);
  const tableWoodTex = useMemo(() => getWoodPlankTexture('dining_table', '#8f5930', '#4a2912', 2, 2), []);
  const aparadorWoodTex = useMemo(() => getWoodPlankTexture('aparador', '#5c3317', '#2b1507', 2, 3), []);
  const inviteTex = useMemo(() => getInvitationTexture(true), []);
  const abakadaTex = useMemo(() => getAbakadaTexture(), []);
  const bestidaTex = useMemo(() => getBestidaFloralTexture(), []);
  const clock5Tex = useMemo(() => getClock5AMTexture(), []);
  const glowTex = useMemo(() => getSparkleGlowTexture(), []);

  const sid = shot.id;

  // --- SUB-SCENE 1: Midnight Study Flashback (sh26_night_study) ---
  if (sid === 'sh26_night_study') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[24, 24]} />
          <meshLambertMaterial map={floorTex} color="#3d4b63" />
        </mesh>
        <mesh position={[0, 2.3, -2.2]}>
          <planeGeometry args={[14, 4.8]} />
          <meshLambertMaterial map={studyWallTex} />
        </mesh>

        {/* Simple Wall Shelf in Background Study */}
        <mesh position={[1.2, 2.05, -2.1]}>
          <boxGeometry args={[1.35, 0.08, 0.25]} />
          <meshLambertMaterial color="#3b2010" />
        </mesh>
        {[
          [0.75, '#7f1d1d'],
          [0.86, '#1e3a8a'],
          [0.98, '#065f46'],
        ].map(([bx, bcol]) => (
          <mesh key={String(bx)} position={[bx as number, 2.22, -2.08]}>
            <boxGeometry args={[0.09, 0.26, 0.16]} />
            <meshLambertMaterial color={bcol as string} />
          </mesh>
        ))}

        {/* 3D Chair Behind Desk for Aling Nena (y=0!) */}
        <WoodenChair position={[0.25, 0, -0.95]} />

        {/* Study Desk in Front (z = -0.22) */}
        <group position={[-0.08, 0, -0.22]}>
          <GroundBlobShadow position={[0, 0.016, 0]} scale={[2.4, 1.4]} opacity={0.62} />
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[1.95, 0.1, 1.0]} />
            <meshLambertMaterial map={tableWoodTex} />
          </mesh>
          {[-0.82, 0.82].map((lx) =>
            [-0.38, 0.38].map((lz) => (
              <mesh key={`${lx}_${lz}`} position={[lx, 0.39, lz]}>
                <cylinderGeometry args={[0.04, 0.04, 0.78, 8]} />
                <meshLambertMaterial color="#3b2010" />
              </mesh>
            ))
          )}

          {/* Open Abakada Study Notebook */}
          <mesh position={[0.16, 0.84, 0.04]} rotation={[-Math.PI / 2, 0, 0.06]}>
            <planeGeometry args={[0.74, 0.56]} />
            <meshBasicMaterial map={abakadaTex} />
          </mesh>

          {/* Desk Lamp + Compact Warm Glow Cone onto Book */}
          <group position={[-0.6, 0.83, -0.2]}>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.14, 0.18, 0.08, 12]} />
              <meshLambertMaterial color="#92400e" />
            </mesh>
            <mesh position={[0.08, 0.34, 0.04]} rotation={[0, 0, -0.35]}>
              <cylinderGeometry args={[0.025, 0.025, 0.62, 8]} />
              <meshLambertMaterial color="#b45309" />
            </mesh>
            <mesh position={[0.24, 0.58, 0.08]} rotation={[0, 0, -0.5]}>
              <coneGeometry args={[0.18, 0.2, 12]} />
              <meshLambertMaterial color="#b45309" />
            </mesh>
            <mesh position={[0.26, 0.52, 0.08]}>
              <sphereGeometry args={[0.065, 10, 8]} />
              <meshBasicMaterial color="#fef08a" />
            </mesh>
            <mesh position={[0.38, 0.27, 0.12]} rotation={[0, 0, -0.24]}>
              <coneGeometry args={[0.42, 0.5, 14, 1, true]} />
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

        {/* Aling Nena seated cleanly ON THE CHAIR at floor y=0! */}
        <MarcoStickmanRig
          role="nena"
          outfit="house"
          position={[0.25, 0, -0.92]}
          camPos={camPos}
          scale={0.95}
          glasses
          sitting
          expression="tired"
          leftArm="plead"
          rightArm="hold_paper"
          speakingRole="nena"
          seed={31}
        />
      </group>
    );
  }

  // --- SUB-SCENE 2: Secret Late-Night Call to Tiyahin (sh16_secret_tiyahin) ---
  if (sid === 'sh16_secret_tiyahin') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[24, 24]} />
          <meshLambertMaterial map={floorTex} color="#344054" />
        </mesh>
        <mesh position={[0, 2.35, -2.2]}>
          <planeGeometry args={[14, 4.8]} />
          <meshLambertMaterial map={studyWallTex} />
        </mesh>

        {/* Tall Moonlight Bedroom Window on Left */}
        <group position={[-1.4, 1.9, -2.14]}>
          <mesh>
            <boxGeometry args={[1.3, 1.9, 0.08]} />
            <meshLambertMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[1.08, 1.66]} />
            <meshBasicMaterial color="#1e3a8a" />
          </mesh>
        </group>

        {/* Marco whispering on compact smartphone on left */}
        <MarcoStickmanRig
          role="marco"
          outfit="casual"
          position={[-0.68, 0, -0.35]}
          camPos={camPos}
          scale={0.98}
          expression="shy"
          leftArm="down"
          rightArm="hold_phone"
          heldProp="phone"
          sweatDrop
          seed={5}
        />

        {/* Gold-bordered Circular Phone Call Vignette cleanly separated upper-right */}
        <group position={[0.92, 0.65, -0.75]}>
          <mesh position={[0, 1.32, -0.25]}>
            <circleGeometry args={[0.88, 28]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
          <mesh position={[0, 1.32, -0.22]}>
            <circleGeometry args={[0.82, 28]} />
            <meshBasicMaterial color="#1e1b4b" />
          </mesh>
          <MarcoStickmanRig
            role="tiyahin"
            position={[0, 0.14, 0]}
            camPos={camPos}
            scale={0.68}
            expression="smug"
            shades
            rightArm="hold_phone"
            heldProp="phone"
            seed={77}
          />
        </group>
      </group>
    );
  }

  // --- SUB-SCENE 3: Aparador Reveal & 5:00 AM Dawn (sh30_aparador_open, sh31_five_am) ---
  if (shot.world === 'aparador_dawn') {
    const openAngle =
      sid === 'sh30_aparador_open'
        ? interpolate(frame, [shot.startFrame + 6, shot.startFrame + 72], [0.05, 1.38], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.inOut(Easing.cubic),
          })
        : 1.38;

    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <planeGeometry args={[28, 28]} />
          <meshLambertMaterial map={floorTex} />
        </mesh>

        {/* Soft Painted Bedroom Plaster Wall + Deep Wood Trim */}
        <mesh position={[0, 2.5, -2.1]}>
          <planeGeometry args={[14, 4.8]} />
          <meshLambertMaterial map={bedroomWallTex} />
        </mesh>
        <mesh position={[0, 0.45, -2.07]}>
          <planeGeometry args={[14, 0.9]} />
          <meshLambertMaterial color="#3b2616" />
        </mesh>

        {/* Dawn Blue Window Frame */}
        <group position={[-2.35, 2.1, -2.02]}>
          <mesh>
            <boxGeometry args={[1.25, 1.4, 0.08]} />
            <meshLambertMaterial color="#3b2010" />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[1.04, 1.18]} />
            <meshBasicMaterial color={sid === 'sh31_five_am' ? '#7dd3fc' : '#93c5fd'} />
          </mesh>
        </group>

        {/* Vintage 5:00 AM Wall Clock cleanly left of cabinet molding */}
        <group position={[-1.42, 2.28, -2.02]}>
          <mesh>
            <circleGeometry args={[0.35, 24]} />
            <meshBasicMaterial map={clock5Tex} />
          </mesh>
        </group>

        {/* Tall Hinged Vintage Wooden Aparador */}
        <group position={[0.14, 0, -1.28]}>
          <GroundBlobShadow position={[0, 0.018, 0.1]} scale={[2.2, 1.35]} opacity={0.68} />

          <mesh position={[0, 1.28, -0.35]}>
            <boxGeometry args={[1.65, 2.52, 0.08]} />
            <meshLambertMaterial color="#2a1608" />
          </mesh>
          <mesh position={[0, 1.3, -0.29]}>
            <planeGeometry args={[1.48, 2.3]} />
            <meshBasicMaterial color="#612809" />
          </mesh>
          <mesh position={[0, 1.55, -0.22]}>
            <planeGeometry args={[1.6, 1.8]} />
            <meshBasicMaterial
              map={glowTex}
              transparent
              opacity={0.32}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>

          <mesh position={[0, 2.56, 0]}>
            <boxGeometry args={[1.76, 0.14, 0.82]} />
            <meshLambertMaterial map={aparadorWoodTex} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <boxGeometry args={[1.68, 0.45, 0.76]} />
            <meshLambertMaterial map={aparadorWoodTex} />
          </mesh>
          <mesh position={[0, 0.88, 0]}>
            <boxGeometry args={[1.56, 0.06, 0.7]} />
            <meshLambertMaterial map={aparadorWoodTex} />
          </mesh>
          <mesh position={[-0.81, 1.28, 0]}>
            <boxGeometry args={[0.08, 2.48, 0.76]} />
            <meshLambertMaterial map={aparadorWoodTex} />
          </mesh>
          <mesh position={[0.81, 1.28, 0]}>
            <boxGeometry args={[0.08, 2.48, 0.76]} />
            <meshLambertMaterial map={aparadorWoodTex} />
          </mesh>

          <mesh position={[0, 2.25, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 1.55, 8]} />
            <meshLambertMaterial color="#94a3b8" />
          </mesh>

          {/* 1. Hanging Floral Bestida Dress */}
          <group position={[-0.08, 2.2, 0.02]} rotation={[0, 0, Math.sin(frame * 0.07) * 0.025]}>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.015, 0.015, 0.14, 6]} />
              <meshLambertMaterial color="#cbd5e1" />
            </mesh>
            <mesh position={[0, -0.14, 0]}>
              <boxGeometry args={[0.56, 0.04, 0.04]} />
              <meshLambertMaterial color="#a16207" />
            </mesh>
            <mesh position={[0, -0.38, 0]}>
              <boxGeometry args={[0.42, 0.42, 0.12]} />
              <meshLambertMaterial map={bestidaTex} />
            </mesh>
            <mesh position={[0, -0.82, 0]}>
              <cylinderGeometry args={[0.24, 0.44, 0.56, 12]} />
              <meshLambertMaterial map={bestidaTex} />
            </mesh>
          </group>

          {/* 2. Dark Polished Dress Shoes */}
          {[-0.36, -0.14].map((sx, idx) => (
            <group key={sx} position={[sx, 0.96, 0.08]} rotation={[0, idx === 0 ? 0.14 : -0.1, 0]}>
              <mesh>
                <boxGeometry args={[0.14, 0.09, 0.28]} />
                <meshLambertMaterial color="#18181b" />
              </mesh>
              <mesh position={[0, 0.05, 0.07]}>
                <sphereGeometry args={[0.068, 8, 8]} />
                <meshLambertMaterial color="#27272a" />
              </mesh>
            </group>
          ))}

          {/* 3. Small Burgundy Leather Handbag */}
          <group position={[0.38, 1.04, 0.08]}>
            <mesh>
              <boxGeometry args={[0.34, 0.24, 0.14]} />
              <meshLambertMaterial color="#881337" />
            </mesh>
            <mesh position={[0, 0.03, 0.076]}>
              <boxGeometry args={[0.07, 0.05, 0.02]} />
              <meshBasicMaterial color="#facc15" />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <torusGeometry args={[0.1, 0.018, 6, 12, Math.PI]} />
              <meshLambertMaterial color="#4c0519" />
            </mesh>
          </group>

          {/* Hinged Doors */}
          <group position={[-0.78, 1.48, 0.37]} rotation={[0, -openAngle, 0]}>
            <mesh position={[0.39, 0, 0]}>
              <boxGeometry args={[0.78, 1.98, 0.06]} />
              <meshLambertMaterial map={aparadorWoodTex} />
            </mesh>
            <mesh position={[0.68, -0.05, 0.04]}>
              <sphereGeometry args={[0.038, 8, 8]} />
              <meshBasicMaterial color="#fbbf24" />
            </mesh>
          </group>
          <group position={[0.78, 1.48, 0.37]} rotation={[0, openAngle, 0]}>
            <mesh position={[-0.39, 0, 0]}>
              <boxGeometry args={[0.78, 1.98, 0.06]} />
              <meshLambertMaterial map={aparadorWoodTex} />
            </mesh>
            <mesh position={[-0.68, -0.05, 0.04]}>
              <sphereGeometry args={[0.038, 8, 8]} />
              <meshBasicMaterial color="#fbbf24" />
            </mesh>
          </group>
        </group>

        {/* Wooden Bedroom Chair under Nena in sh31_five_am (y=0! NO floating!) */}
        {sid === 'sh31_five_am' && <WoodenChair position={[-0.92, 0, -0.18]} />}

        {sid === 'sh30_aparador_open' ? (
          <MarcoStickmanRig
            role="nena"
            outfit="house"
            position={[-0.92, 0, 0.06]}
            camPos={camPos}
            scale={0.92}
            glasses
            expression="sad"
            leftArm="down"
            rightArm="point"
            tears
            seed={17}
          />
        ) : (
          <MarcoStickmanRig
            role="nena"
            outfit="bestida"
            position={[-0.92, 0, -0.14]}
            camPos={camPos}
            scale={0.94}
            sitting
            glasses={false}
            expression="plead"
            leftArm="down"
            rightArm="plead"
            tears
            speakingRole="nena"
            seed={17}
          />
        )}

        <MarcoStickmanRig
          role="marco"
          outfit="toga"
          position={[0.98, 0, 0.08]}
          camPos={camPos}
          scale={0.96}
          expression="crying"
          tears
          leftArm="down"
          rightArm="plead"
          seed={5}
        />
      </group>
    );
  }

  // --- SUB-SCENE 4: Living / Dining Celebration / Moral Ending (sh08-sh15, sh20-sh29, sh32-sh34) ---
  const isFeast = shot.world === 'dining_reveal';
  const showGlasses =
    (sid === 'sh23_wear_glasses' && frame >= shot.startFrame + 38) ||
    sid === 'sh24_reading_invite' ||
    sid === 'sh25_marco_freeze' ||
    sid === 'sh27_trembling_ask' ||
    sid === 'sh28_silent_echo' ||
    sid === 'sh29_marco_cry';
  const isEnding = shot.world === 'moral_outro';
  const isShockFreeze = sid === 'sh25_marco_freeze';

  return (
    <group>
      {/* Wooden Home Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshLambertMaterial map={floorTex} />
      </mesh>

      {/* Rich Painted Cream Plaster Walls + Deep Mahogany Wainscot Baseboard */}
      <mesh position={[0, 2.35, -2.35]}>
        <planeGeometry args={[14, 4.8]} />
        <meshLambertMaterial
          map={homeWallTex}
          color={isShockFreeze ? '#64748b' : '#ffffff'}
        />
      </mesh>
      <mesh position={[0, 0.48, -2.32]}>
        <planeGeometry args={[14, 0.96]} />
        <meshLambertMaterial color={isShockFreeze ? '#1e293b' : '#4a2c17'} />
      </mesh>
      {/* Trim Rail */}
      <mesh position={[0, 0.98, -2.31]}>
        <boxGeometry args={[14, 0.06, 0.05]} />
        <meshLambertMaterial color="#2e190b" />
      </mesh>
      <mesh position={[-4.2, 2.35, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[8, 4.8]} />
        <meshLambertMaterial map={homeWallTex} color={isShockFreeze ? '#475569' : '#e2d0b6'} />
      </mesh>

      {/* Capiz Window on Left Wall */}
      <group position={[-2.3, 2.15, -2.28]}>
        <mesh>
          <boxGeometry args={[1.55, 1.35, 0.08]} />
          <meshLambertMaterial color="#4a2b12" />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[1.32, 1.12]} />
          <meshBasicMaterial
            color={shot.mood.includes('cold') || isShockFreeze ? '#7dd3fc' : '#fef3c7'}
          />
        </mesh>
      </group>

      {/* Framed Family Picture / Graduation Frame on Right Wall */}
      <group position={[1.85, 2.15, -2.28]}>
        <mesh>
          <boxGeometry args={[0.78, 0.96, 0.05]} />
          <meshLambertMaterial color="#5c3317" />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.62, 0.8]} />
          <meshBasicMaterial color="#fef9c3" />
        </mesh>
      </group>

      {/* Overhead Hanging Warm Bulb Lamp */}
      <group position={[0, 3.3, -0.35]}>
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
          <meshBasicMaterial color={isShockFreeze ? '#bae6fd' : '#fef08a'} />
        </mesh>
      </group>

      {/* Cool Icy Shock Rim Aura Behind Marco on sh25_marco_freeze */}
      {isShockFreeze && (
        <mesh position={[0.82, 1.48, -1.35]}>
          <planeGeometry args={[2.1, 2.1]} />
          <meshBasicMaterial
            map={glowTex}
            color="#38bdf8"
            transparent
            opacity={0.48}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      )}

      {/* Dining Table & Feast Food (OMITTED completely in Ending Reunion so hug is clean & dramatic!) */}
      {!isEnding && (
        <group position={[0, 0, -0.15]}>
          <GroundBlobShadow position={[0, 0.018, 0]} scale={[2.6, 1.65]} opacity={0.62} />
          <mesh position={[0, 0.82, 0]}>
            <boxGeometry args={[2.15, 0.1, 1.05]} />
            <meshLambertMaterial map={tableWoodTex} />
          </mesh>
          {[-0.88, 0.88].map((lx) =>
            [-0.4, 0.4].map((lz) => (
              <mesh key={`${lx}_${lz}`} position={[lx, 0.41, lz]}>
                <cylinderGeometry args={[0.045, 0.045, 0.82, 8]} />
                <meshLambertMaterial color="#422510" />
              </mesh>
            ))
          )}

          {(shot.world === 'bahay_living' || sid === 'sh22_pull_invite') && (
            <mesh position={[-0.08, 0.88, 0.14]} rotation={[-Math.PI / 2, 0, -0.15]}>
              <planeGeometry args={[0.42, 0.52]} />
              <meshBasicMaterial map={inviteTex} />
            </mesh>
          )}

          {isFeast && (
            <>
              <group position={[-0.58, 0.9, 0.1]}>
                <mesh>
                  <cylinderGeometry args={[0.24, 0.16, 0.07, 14]} />
                  <meshLambertMaterial color="#e2e8f0" />
                </mesh>
                <mesh position={[0, 0.05, 0]}>
                  <sphereGeometry args={[0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshLambertMaterial color="#ea580c" />
                </mesh>
                <mesh position={[0, 0.11, 0]}>
                  <sphereGeometry args={[0.125, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshLambertMaterial color="#b91c1c" />
                </mesh>
              </group>

              <group position={[0.56, 0.9, 0.12]}>
                <mesh>
                  <cylinderGeometry args={[0.24, 0.18, 0.04, 14]} />
                  <meshLambertMaterial color="#e2e8f0" />
                </mesh>
                {[-0.06, 0.06].map((cx, i) => (
                  <mesh key={i} position={[cx, 0.07, i * 0.05 - 0.03]} rotation={[0.4, i * 0.7, 0.6]}>
                    <capsuleGeometry args={[0.055, 0.12, 6, 8]} />
                    <meshLambertMaterial color="#9a3412" />
                  </mesh>
                ))}
              </group>

              <group position={[0.0, 0.9, -0.14]}>
                <mesh>
                  <cylinderGeometry args={[0.22, 0.22, 0.03, 14]} />
                  <meshLambertMaterial color="#cbd5e1" />
                </mesh>
                <mesh position={[0, 0.11, 0]}>
                  <cylinderGeometry args={[0.18, 0.19, 0.18, 14]} />
                  <meshLambertMaterial color="#db2777" />
                </mesh>
                <mesh position={[0, 0.21, 0]}>
                  <cylinderGeometry args={[0.14, 0.14, 0.04, 14]} />
                  <meshLambertMaterial color="#fce7f3" />
                </mesh>
                <mesh position={[0, 0.28, 0]}>
                  <cylinderGeometry args={[0.014, 0.014, 0.12, 6]} />
                  <meshBasicMaterial color="#fde047" />
                </mesh>
                <mesh position={[0, 0.36, 0]}>
                  <sphereGeometry args={[0.025, 6, 6]} />
                  <meshBasicMaterial color="#f97316" />
                </mesh>
              </group>
            </>
          )}
        </group>
      )}

      {/* CHARACTERS */}
      {isEnding ? (
        <>
          {/* 3-Shot Emotional Finale: Warm Golden Glow Embrace + Proud Mother */}
          <MarcoStickmanRig
            role="nena"
            outfit="bestida"
            position={sid === 'sh33_moral_pride' ? [-0.36, 0, -0.22] : [-0.28, 0, -0.22]}
            camPos={camPos}
            scale={0.95}
            expression={sid === 'sh33_moral_pride' ? 'happy' : 'warm_smile'}
            leftArm="down"
            rightArm={sid === 'sh33_moral_pride' ? 'hold_paper' : 'hug_left'}
            heldProp={sid === 'sh33_moral_pride' ? 'invitation' : null}
            tears
            seed={17}
          />
          <MarcoStickmanRig
            role="marco"
            outfit="toga"
            position={sid === 'sh33_moral_pride' ? [0.46, 0, -0.24] : [0.28, 0, -0.2]}
            camPos={camPos}
            scale={0.98}
            expression={sid === 'sh34_moral_crane' ? 'warm_smile' : 'crying'}
            leftArm={sid === 'sh33_moral_pride' ? 'down' : 'hug_right'}
            rightArm="down"
            tears
            seed={5}
          />
          {[-1.5, -0.7, 0.15, 0.9, 1.55, -1.0, 1.15].map((mx, idx) => {
            const lift = ((frame - shot.startFrame + idx * 14) % 90) / 90;
            return (
              <mesh key={idx} position={[mx, 0.45 + lift * 2.9, -0.3 + (idx % 3) * 0.25]}>
                <planeGeometry args={[0.34, 0.34]} />
                <meshBasicMaterial
                  map={glowTex}
                  transparent
                  opacity={Math.sin(Math.PI * lift) * 0.72}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            );
          })}
        </>
      ) : (
        <>
          {/* Aling Nena behind table */}
          <MarcoStickmanRig
            role="nena"
            outfit="house"
            position={[-0.78, 0, -0.98]}
            camPos={camPos}
            scale={0.95}
            glasses={showGlasses}
            expression={
              sid === 'sh09_invite_excited' || sid === 'sh10_nena_asks' || sid === 'sh21_proud_mama'
                ? 'happy'
                : sid === 'sh13_nena_plead' || sid === 'sh14_marco_snaps' || sid === 'sh15_ashamed'
                ? 'plead'
                : sid === 'sh24_reading_invite' || sid === 'sh28_silent_echo'
                ? 'warm_smile'
                : 'neutral'
            }
            leftArm={sid === 'sh13_nena_plead' ? 'plead' : 'down'}
            rightArm={
              sid === 'sh24_reading_invite' || sid === 'sh22_pull_invite' || sid === 'sh23_wear_glasses'
                ? 'hold_paper'
                : sid === 'sh09_invite_excited'
                ? 'point'
                : 'down'
            }
            heldProp={
              sid === 'sh22_pull_invite' || sid === 'sh23_wear_glasses' || sid === 'sh24_reading_invite'
                ? 'invitation'
                : null
            }
            tears={sid === 'sh13_nena_plead' || sid === 'sh28_silent_echo' || sid === 'sh29_marco_cry'}
            speakingRole={shot.speaker === 'nena' ? 'nena' : undefined}
            seed={17}
          />

          {/* Marco behind table */}
          <MarcoStickmanRig
            role="marco"
            outfit={shot.world === 'dining_reveal' ? 'toga' : 'casual'}
            gradCap={shot.world === 'dining_reveal' && sid !== 'sh29_marco_cry'}
            position={[0.82, 0, -0.98]}
            camPos={camPos}
            scale={0.98}
            expression={
              sid === 'sh11_marco_silence' || sid === 'sh12_marco_lie'
                ? 'guilty'
                : sid === 'sh14_marco_snaps'
                ? 'angry'
                : sid === 'sh15_ashamed'
                ? 'shy'
                : sid === 'sh24_reading_invite' || sid === 'sh25_marco_freeze'
                ? 'shocked'
                : sid === 'sh27_trembling_ask' || sid === 'sh28_silent_echo'
                ? 'sad'
                : sid === 'sh29_marco_cry'
                ? 'crying'
                : 'neutral'
            }
            leftArm={sid === 'sh14_marco_snaps' ? 'shoo' : 'down'}
            rightArm={
              sid === 'sh12_marco_lie'
                ? 'hold_paper'
                : sid === 'sh14_marco_snaps'
                ? 'shoo'
                : 'down'
            }
            heldProp={sid === 'sh12_marco_lie' ? 'invitation' : null}
            sweatDrop={sid === 'sh11_marco_silence' || sid === 'sh12_marco_lie'}
            tears={sid === 'sh27_trembling_ask' || sid === 'sh29_marco_cry'}
            speakingRole={shot.speaker === 'marco' ? 'marco' : undefined}
            seed={5}
          />
        </>
      )}
    </group>
  );
};
