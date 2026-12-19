import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { RizalShot } from '../rizalTimeline';
import {
  getAgedWoodTexture,
  getCoastalSandTexture,
  getGrassHillTexture,
  getLotteryTicketTexture,
  getOceanWaveTexture,
  getPalmFrondTexture,
  getShrinePlaqueTexture,
} from '../rizalTextures';
import { clamp01, dampedSpring, easeOutCubic } from '../motion';
import { RizalStickmanRig } from '../RizalStickmanRig';
import {
  ColonialBuilding,
  ContactBlob,
  DustMotes,
  PalmTree,
  RizalSkyDome,
  SunbeamShaft,
} from './RizalCommonProps';

export const DapitanCoastWorld: React.FC<{
  shot: RizalShot;
  camPos: [number, number, number];
}> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const localF = Math.max(0, frame - shot.startFrame);

  const grassTex = useMemo(() => getGrassHillTexture(6, 5), []);
  const sandTex = useMemo(() => getCoastalSandTexture(4, 2), []);
  const oceanTex = useMemo(() => {
    const t = getOceanWaveTexture(6, 2).clone();
    t.needsUpdate = true;
    return t;
  }, []);
  const woodTex = useMemo(() => getAgedWoodTexture('bamboo', '#8c6936', '#4f3718', 2, 1), []);
  const frondTex = useMemo(() => getPalmFrondTexture(), []);
  const shrinePlaque = useMemo(() => getShrinePlaqueTexture(), []);
  const ticketGold = useMemo(() => getLotteryTicketTexture({ digitsShown: 4, glowGold: true }), []);

  oceanTex.offset.x = (frame * 0.005) % 1;

  const isShrine = shot.world === 'shrine';
  const skyVariant =
    shot.mood === 'golden'
      ? 'golden'
      : shot.mood === 'shrine'
      ? 'shrine'
      : shot.mood === 'noon'
      ? 'noon'
      : 'morning';

  // Pop-in build progression for Shot 4 (school + water) and Shot 10 (bahay -> paaralan -> ospital)
  const schoolPop =
    shot.id === 'rs04_school_water'
      ? dampedSpring(localF, { stiffness: 210, damping: 14 })
      : shot.id === 'rs10_build_trio'
      ? dampedSpring(Math.max(0, frame - 2087), { stiffness: 220, damping: 13 })
      : 1;
  const bahayPop =
    shot.id === 'rs10_build_trio'
      ? dampedSpring(Math.max(0, frame - 2059), { stiffness: 220, damping: 13 })
      : 1;
  const hospPop =
    shot.id === 'rs10_build_trio'
      ? dampedSpring(Math.max(0, frame - 2125), { stiffness: 220, damping: 13 })
      : 1;

  const showEstateBuildings =
    shot.id === 'rs10_build_trio' ||
    shot.id === 'rs11_give_father_town' ||
    shot.id === 'rs12_mid_reflection' ||
    shot.world === 'shrine';

  const bahayDust = shot.id === 'rs10_build_trio' && frame >= 2059 && frame < 2082 ? 1 - (frame - 2059) / 23 : 0;
  const schoolDust =
    shot.id === 'rs10_build_trio' && frame >= 2087 && frame < 2110
      ? 1 - (frame - 2087) / 23
      : shot.id === 'rs04_school_water' && localF < 24
      ? 1 - localF / 24
      : 0;
  const hospDust = shot.id === 'rs10_build_trio' && frame >= 2125 && frame < 2148 ? 1 - (frame - 2125) / 23 : 0;

  return (
    <group>
      <RizalSkyDome variant={skyVariant} />

      {/* Lush Painterly Dapitan Hillside Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[80, 50]} />
        <meshLambertMaterial map={grassTex} />
      </mesh>

      {/* Coastal Sand Strip & Distant Painted Sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -13.5]}>
        <planeGeometry args={[80, 7]} />
        <meshLambertMaterial map={sandTex} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -28]}>
        <planeGeometry args={[90, 24]} />
        <meshLambertMaterial map={oceanTex} />
      </mesh>

      {/* Distant gentle hills backdrop */}
      {[-14, 14].map((hx, i) => (
        <mesh key={i} position={[hx, -0.5, -18]} scale={[12, 4.2, 5.5]}>
          <sphereGeometry args={[1, 14, 10]} />
          <meshLambertMaterial map={grassTex} color="#7ea372" />
        </mesh>
      ))}

      {/* Tropical swaying Palm Trees framing Dapitan */}
      <PalmTree position={[-4.2, 0, -4.6]} scale={1.15} seed={11} />
      <PalmTree position={[4.1, 0, -4.2]} scale={1.08} seed={12} />
      <PalmTree position={[-2.6, 0, -8.5]} scale={0.92} seed={13} />
      <PalmTree position={[3.2, 0, -9.0]} scale={0.95} seed={14} />

      {/* Subtle foreground parallax palm frond overhang */}
      <mesh
        position={[-2.95, 3.65, 3.5]}
        rotation={[0.45, 0.35, -0.82 + Math.sin(frame * 0.04) * 0.05]}
      >
        <planeGeometry args={[1.15, 2.5]} />
        <meshLambertMaterial map={frondTex} alphaTest={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* Golden Sunbeams for golden / shrine moods */}
      {(shot.mood === 'golden' || shot.mood === 'shrine') && (
        <>
          <SunbeamShaft position={[-1.5, 3.9, -2.2]} rotationZ={0.34} width={2.8} height={8.5} opacity={0.34} />
          <SunbeamShaft position={[1.4, 3.8, -1.8]} rotationZ={0.28} width={2.6} height={8.5} opacity={0.3} />
          <DustMotes count={20} spread={[6.2, 3.4, 4.5]} origin={[0, 1.9, -0.5]} color="#fff0ba" seed={isShrine ? 99 : 44} />
        </>
      )}

      {/* Shot 2: 1892 Exile Arrival — mail boat horizon, Rizal stepping ashore, distant guards */}
      {shot.id === 'rs02_exile_arrival' && (
        <group>
          {/* Distant Mail Boat offshore */}
          <group position={[1.2, 0.35 + Math.sin(frame * 0.08) * 0.08, -18.5]} scale={[0.9, 0.9, 0.9]}>
            <mesh>
              <boxGeometry args={[2.6, 0.65, 1.0]} />
              <meshLambertMaterial color="#5d3318" />
            </mesh>
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[1.4, 0.55, 0.65]} />
              <meshLambertMaterial color="#f4e9d3" />
            </mesh>
          </group>

          {/* Dr. Jose Rizal stepping into Dapitan */}
          <RizalStickmanRig
            role="rizal_suit"
            position={[-0.15, 0, Math.min(0.6, -2.2 + easeOutCubic(Math.min(1, localF / 120)) * 2.8)]}
            camPos={camPos}
            scale={1.04}
            expression="thoughtful"
            leftArm="behind_back"
            rightArm="down"
            walkCycle={localF < 120 ? localF * 0.24 : 0}
            seed={21}
          />

          {/* Spanish Guards watching from upper terrace distance */}
          <RizalStickmanRig
            role="guard"
            position={[-1.45, 0, -2.8]}
            camPos={camPos}
            scale={0.82}
            expression="serious"
            rightArm="rifle"
            seed={22}
          />
          <RizalStickmanRig
            role="guard"
            position={[1.45, 0, -3.1]}
            camPos={camPos}
            scale={0.82}
            expression="serious"
            rightArm="rifle"
            seed={23}
          />
        </group>
      )}

      {/* Shot 3: Doctor tending villager & teaching kids */}
      {shot.id === 'rs03_doctor_teacher' && (
        <group>
          <RizalStickmanRig
            role="rizal_dapitan"
            position={[-0.45, 0, 0.3]}
            camPos={camPos}
            scale={1.02}
            expression="gentle_smile"
            leftArm="teach"
            rightArm="check_patient"
            seed={31}
          />
          <RizalStickmanRig
            role="villager"
            position={[0.55, 0, 0.25]}
            camPos={camPos}
            scale={0.94}
            expression="grateful"
            leftArm="down"
            rightArm="heart"
            seed={32}
          />
          <RizalStickmanRig
            role="kid"
            position={[-1.25, 0, 0.65]}
            camPos={camPos}
            scale={0.72}
            expression="happy"
            rightArm="raise_hand"
            seed={33}
          />
          <RizalStickmanRig
            role="kid"
            position={[1.22, 0, 0.55]}
            camPos={camPos}
            scale={0.7}
            expression="happy"
            leftArm="raise_hand"
            seed={34}
          />
        </group>
      )}

      {/* Shot 4: Schoolhouse pop-up + Bamboo/Stone Water System */}
      {shot.id === 'rs04_school_water' && (
        <group>
          <ColonialBuilding
            kind="school"
            position={[-0.48, 0, -1.65]}
            scale={0.85}
            popProgress={schoolPop}
            impactDust={schoolDust}
          />
          {/* Bamboo & Stone Aqueduct Water Channel (horizontal sloped trough) */}
          <group position={[0.92, 0, -0.3]}>
            <ContactBlob position={[0, 0.02, 0]} scale={[1.8, 0.7]} opacity={0.45} />
            <mesh position={[0, 0.48, 0]} rotation={[0, 0, Math.PI / 2 - 0.22]}>
              <cylinderGeometry args={[0.11, 0.12, 2.15, 8]} />
              <meshLambertMaterial map={woodTex} />
            </mesh>
            {/* Bamboo support stilts */}
            {[-0.6, 0.55].map((sx, idx) => (
              <mesh key={idx} position={[sx, 0.24 - sx * 0.12, 0]}>
                <cylinderGeometry args={[0.05, 0.06, 0.65, 6]} />
                <meshLambertMaterial color="#6e5028" />
              </mesh>
            ))}
            {/* Animated sparkling flowing water droplets */}
            {[0, 1, 2, 3, 4].map((i) => {
              const prog = ((frame * 0.036 + i * 0.2) % 1);
              return (
                <mesh key={i} position={[-0.95 + prog * 1.9, 0.74 - prog * 0.44, 0.16]}>
                  <sphereGeometry args={[0.085, 8, 8]} />
                  <meshBasicMaterial color="#67e8f9" />
                </mesh>
              );
            })}
            {/* Stone catch basin */}
            <mesh position={[0.98, 0.18, 0]}>
              <cylinderGeometry args={[0.38, 0.32, 0.36, 12]} />
              <meshLambertMaterial color="#9e9689" />
            </mesh>
            <mesh position={[0.98, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.31, 12]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          </group>
        </group>
      )}

      {/* Shot 9: Buying the Land — golden boundary lines unfolding over lush Dapitan hillside */}
      {shot.id === 'rs09_buy_land' && (
        <group>
          <RizalStickmanRig
            role="rizal_dapitan"
            position={[0, 0, 0.9]}
            camPos={camPos}
            scale={0.96}
            expression="proud"
            rightArm="point"
            seed={91}
          />
          {(() => {
            const p = easeOutCubic(Math.min(1, localF / 110));
            const len = 4.6 * p;
            return (
              <group position={[0, 0.08, -2.0]}>
                <mesh position={[0, 0, -1.8]}>
                  <boxGeometry args={[len, 0.08, 0.12]} />
                  <meshBasicMaterial color="#facc15" />
                </mesh>
                <mesh position={[0, 0, 1.8]}>
                  <boxGeometry args={[len, 0.08, 0.12]} />
                  <meshBasicMaterial color="#facc15" />
                </mesh>
                <mesh position={[-2.3, 0, 0]}>
                  <boxGeometry args={[0.12, 0.08, 3.6 * p]} />
                  <meshBasicMaterial color="#facc15" />
                </mesh>
                <mesh position={[2.3, 0, 0]}>
                  <boxGeometry args={[0.12, 0.08, 3.6 * p]} />
                  <meshBasicMaterial color="#facc15" />
                </mesh>
                {/* Wooden corner posts */}
                {p > 0.7 &&
                  [
                    [-2.3, -1.8],
                    [2.3, -1.8],
                    [-2.3, 1.8],
                    [2.3, 1.8],
                  ].map(([px, pz], idx) => (
                    <mesh key={idx} position={[px, 0.32, pz]}>
                      <cylinderGeometry args={[0.07, 0.08, 0.65, 6]} />
                      <meshLambertMaterial color="#6e4423" />
                    </mesh>
                  ))}
              </group>
            );
          })()}
        </group>
      )}

      {/* Estate Trio: Bahay, School, Hospital */}
      {showEstateBuildings && (
        <group>
          <ColonialBuilding
            kind="bahay"
            position={[-2.05, 0, -3.15]}
            rotationY={0.22}
            scale={0.78}
            popProgress={bahayPop}
            impactDust={bahayDust}
          />
          <ColonialBuilding
            kind="school"
            position={[0, 0, -3.9]}
            scale={0.82}
            popProgress={schoolPop}
            impactDust={schoolDust}
          />
          <ColonialBuilding
            kind="hospital"
            position={[2.05, 0, -3.15]}
            rotationY={-0.22}
            scale={0.78}
            popProgress={hospPop}
            impactDust={hospDust}
          />
        </group>
      )}

      {/* Shot 11b: Giving to townsfolk */}
      {shot.id === 'rs11_give_father_town' && (
        <group>
          <RizalStickmanRig
            role="rizal_dapitan"
            position={[-0.48, 0, 0.65]}
            camPos={camPos}
            scale={1.0}
            expression="gentle_smile"
            rightArm="give"
            seed={111}
          />
          <RizalStickmanRig
            role="villager"
            position={[0.52, 0, 0.58]}
            camPos={camPos}
            scale={0.94}
            expression="grateful"
            leftArm="heart"
            rightArm="wave"
            seed={112}
          />
        </group>
      )}

      {/* Shot 12: Mid-Story Reflection */}
      {shot.id === 'rs12_mid_reflection' && (
        <group>
          <RizalStickmanRig
            role="rizal_dapitan"
            position={[0, 0, 0.65]}
            camPos={camPos}
            scale={1.06}
            expression="proud"
            leftArm="behind_back"
            rightArm="heart"
            seed={121}
          />
          <RizalStickmanRig
            role="kid"
            position={[-1.08, 0, -0.35]}
            camPos={camPos}
            scale={0.7}
            expression="happy"
            rightArm="wave"
            seed={122}
          />
          <RizalStickmanRig
            role="villager_b"
            position={[1.08, 0, -0.35]}
            camPos={camPos}
            scale={0.86}
            expression="grateful"
            leftArm="wave"
            seed={123}
          />
        </group>
      )}

      {/* Shrine Arch Plaque elevated cleanly above Rizal's head for Shot 14, 15, 16 */}
      {isShrine && (
        <group position={[0, 0, -1.65]}>
          <ContactBlob position={[0, 0.02, 0]} scale={[2.6, 0.9]} opacity={0.5} />
          <mesh position={[-1.08, 1.32, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 2.65, 8]} />
            <meshLambertMaterial color="#59361c" />
          </mesh>
          <mesh position={[1.08, 1.32, 0]}>
            <cylinderGeometry args={[0.07, 0.09, 2.65, 8]} />
            <meshLambertMaterial color="#59361c" />
          </mesh>
          <mesh position={[0, 2.42, 0.06]}>
            <planeGeometry args={[2.32, 0.86]} />
            <meshBasicMaterial map={shrinePlaque} toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* Shot 15: Moral — Sharing Luck */}
      {shot.id === 'rs15_moral_sharing' && (
        <group>
          <RizalStickmanRig
            role="rizal_dapitan"
            position={[0, 0, 0.55]}
            camPos={camPos}
            scale={1.06}
            expression="gentle_smile"
            leftArm="heart"
            rightArm="wave"
            seed={151}
          />
          <RizalStickmanRig
            role="villager"
            position={[-1.02, 0, 0.2]}
            camPos={camPos}
            scale={0.9}
            expression="grateful"
            rightArm="wave"
            seed={152}
          />
          <RizalStickmanRig
            role="kid"
            position={[0.98, 0, 0.35]}
            camPos={camPos}
            scale={0.72}
            expression="happy"
            leftArm="raise_hand"
            seed={153}
          />
        </group>
      )}

      {/* Shot 16: Finale — Translucent ticket 9736 rising peacefully into golden light rays */}
      {shot.id === 'rs16_finale_tag' && (
        <group>
          <RizalStickmanRig
            role="rizal_dapitan"
            position={[0, 0, 0.55]}
            camPos={camPos}
            scale={1.0}
            expression="gentle_smile"
            leftArm="behind_back"
            rightArm="wave"
            seed={161}
          />
          {(() => {
            const floatT = clamp01(localF / 340);
            const fadeOut = 1 - clamp01((localF - 250) / 110);
            return (
              <mesh
                position={[0, 3.35 + floatT * 1.1, -0.35]}
                rotation={[0, Math.sin(localF * 0.03) * 0.14, -0.04]}
                scale={[0.82 + floatT * 0.12, 0.82 + floatT * 0.12, 1]}
              >
                <planeGeometry args={[1.45, 0.85]} />
                <meshBasicMaterial
                  map={ticketGold}
                  transparent
                  opacity={fadeOut * 0.78}
                  toneMapped={false}
                />
              </mesh>
            );
          })()}
        </group>
      )}
    </group>
  );
};
