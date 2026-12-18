import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { MarcoShot } from '../marcoTimeline';
import { MarcoStickmanRig } from '../MarcoStickmanRig';
import {
  getAbakadaTexture,
  getBestidaFloralTexture,
  getClock5AMTexture,
  getInvitationTexture,
  getSparkleGlowTexture,
} from '../marcoTextures';
import { getSawaliTexture, getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow } from '../../pedro/worlds/CommonProps';

interface WorldProps {
  shot: MarcoShot;
  camPos: [number, number, number];
}

export const BahayLivingWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();

  const floorTex = useMemo(() => getWoodPlankTexture('bahay_floor', '#6e4526', '#382010', 4, 4), []);
  const sawaliTex = useMemo(() => getSawaliTexture(4, 2), []);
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
          <meshLambertMaterial map={floorTex} color="#3b4d6e" />
        </mesh>
        <mesh position={[0, 2.2, -2.2]}>
          <planeGeometry args={[12, 4.8]} />
          <meshLambertMaterial map={sawaliTex} color="#28354f" />
        </mesh>

        {/* Study Desk + Open Abakada Notebook + Focused Tungsten Lamp Cone */}
        <group position={[-0.1, 0, -0.25]}>
          <GroundBlobShadow position={[0, 0.016, 0]} scale={[2.4, 1.4]} opacity={0.62} />
          <mesh position={[0, 0.78, 0]}>
            <boxGeometry args={[1.95, 0.1, 1.05]} />
            <meshLambertMaterial map={tableWoodTex} />
          </mesh>
          {[-0.82, 0.82].map((lx) =>
            [-0.4, 0.4].map((lz) => (
              <mesh key={`${lx}_${lz}`} position={[lx, 0.39, lz]}>
                <cylinderGeometry args={[0.04, 0.04, 0.78, 8]} />
                <meshLambertMaterial color="#3b2010" />
              </mesh>
            ))
          )}

          {/* Open Abakada Study Notebook */}
          <mesh position={[0.12, 0.85, 0.06]} rotation={[-Math.PI / 2, 0, 0.08]}>
            <planeGeometry args={[0.74, 0.56]} />
            <meshBasicMaterial map={abakadaTex} />
          </mesh>

          {/* Desk Lamp + Compact Cone Terminating Cleanly on the Notebook Surface */}
          <group position={[-0.58, 0.83, -0.22]}>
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
            <mesh position={[0.38, 0.26, 0.12]} rotation={[0, 0, -0.24]}>
              <coneGeometry args={[0.42, 0.52, 14, 1, true]} />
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

        {/* Aling Nena seated cleanly behind desk studying Abakada */}
        <MarcoStickmanRig
          role="nena"
          outfit="house"
          position={[0.25, 0.22, -0.95]}
          camPos={camPos}
          scale={0.94}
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

  // --- SUB-SCENE 2: Aparador Reveal & 5:00 AM Dawn (sh30_aparador_open, sh31_five_am) ---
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

        {/* Warm muted sawali upper wall + deep wood wainscot so white characters & aparador pop */}
        <mesh position={[0, 2.5, -2.1]}>
          <planeGeometry args={[14, 4.8]} />
          <meshLambertMaterial map={sawaliTex} color="#8f6b47" />
        </mesh>
        <mesh position={[0, 0.55, -2.07]}>
          <planeGeometry args={[14, 1.1]} />
          <meshLambertMaterial color="#422613" />
        </mesh>

        {/* Dawn Blue Window Beam */}
        <group position={[-2.25, 2.1, -2.02]}>
          <mesh>
            <boxGeometry args={[1.45, 1.45, 0.08]} />
            <meshLambertMaterial color="#3b2010" />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[1.22, 1.22]} />
            <meshBasicMaterial color={sid === 'sh31_five_am' ? '#7dd3fc' : '#93c5fd'} />
          </mesh>
        </group>

        {/* Vintage 5:00 AM Wall Clock */}
        <group position={[-1.25, 2.25, -2.02]}>
          <mesh>
            <circleGeometry args={[0.38, 24]} />
            <meshBasicMaterial map={clock5Tex} />
          </mesh>
        </group>

        {/* Tall Hinged Vintage Wooden Aparador (Center Hero) */}
        <group position={[0.02, 0, -1.25]}>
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

          {/* Hanging Rail inside */}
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

          {/* Animated Hinged Left & Right Aparador Doors */}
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

        {/* Both Aling Nena & Marco framed cleanly uncropped beside open aparador */}
        {sid === 'sh30_aparador_open' ? (
          <MarcoStickmanRig
            role="nena"
            outfit="house"
            position={[-0.96, 0, 0.05]}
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
            position={[-0.55, 0.14, -0.15]}
            camPos={camPos}
            scale={0.94}
            sitting
            glasses={false}
            expression="plead"
            leftArm="plead"
            rightArm="plead"
            tears
            speakingRole="nena"
            seed={17}
          />
        )}

        <MarcoStickmanRig
          role="marco"
          outfit="toga"
          position={[0.96, 0, 0.05]}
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

  // --- SUB-SCENE 3: Living / Dining / Celebration / Confession / Moral Ending ---
  const isFeast = shot.world === 'dining_reveal';
  const showGlasses =
    (sid === 'sh23_wear_glasses' && frame >= shot.startFrame + 38) ||
    sid === 'sh24_reading_invite' ||
    sid === 'sh25_marco_freeze' ||
    sid === 'sh27_trembling_ask' ||
    sid === 'sh28_silent_echo' ||
    sid === 'sh29_marco_cry';
  const isSecretPhone = sid === 'sh16_secret_tiyahin';
  const isEndingEmbrace = sid === 'sh32_moral_outro';

  return (
    <group>
      {/* Wooden Home Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshLambertMaterial map={floorTex} />
      </mesh>

      {/* Softer Muted Warm Sawali Walls + Lower Wood Wainscoting */}
      <mesh position={[0, 2.35, -2.35]}>
        <planeGeometry args={[14, 4.8]} />
        <meshLambertMaterial map={sawaliTex} color="#9c734b" />
      </mesh>
      <mesh position={[0, 0.52, -2.32]}>
        <planeGeometry args={[14, 1.04]} />
        <meshLambertMaterial color="#4a2c17" />
      </mesh>
      <mesh position={[-4.2, 2.35, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[8, 4.8]} />
        <meshLambertMaterial map={sawaliTex} color="#8f6843" />
      </mesh>

      {/* Capiz Window on Left Wall */}
      <group position={[-2.4, 2.15, -2.28]}>
        <mesh>
          <boxGeometry args={[1.55, 1.35, 0.08]} />
          <meshLambertMaterial color="#4a2b12" />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[1.32, 1.12]} />
          <meshBasicMaterial
            color={shot.mood.includes('cold') || shot.mood.includes('shock') ? '#7dd3fc' : '#fef3c7'}
          />
        </mesh>
      </group>

      {/* Overhead Hanging Warm Bulb Lamp */}
      <group position={[0, 3.28, -0.35]}>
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
          <meshBasicMaterial color={sid === 'sh25_marco_freeze' ? '#bae6fd' : '#fef08a'} />
        </mesh>
      </group>

      {/* Wooden Dining Table (placed in FRONT of characters when talking/eating; tucked aside in Ending Embrace!) */}
      <group position={isEndingEmbrace ? [0, 0, -1.65] : [0, 0, -0.15]}>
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

        {/* HOME FEAST FOOD PROPS (Richer saturated Pinoy Spaghetti + Fried Chicken + Berry-Frosted Cake) */}
        {(isFeast || isEndingEmbrace) && (
          <>
            {/* Bowl of Pinoy Spaghetti */}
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

            {/* Plate of Crispy Fried Chicken */}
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

            {/* Frosted Mini Celebration Cake */}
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

      {/* CHARACTERS */}
      {isEndingEmbrace ? (
        <>
          {/* Open center-stage heartfelt embrace in warm golden glow! */}
          <MarcoStickmanRig
            role="nena"
            outfit="bestida"
            position={[-0.28, 0, -0.22]}
            camPos={camPos}
            scale={0.95}
            expression="warm_smile"
            leftArm="down"
            rightArm="hug_left"
            tears
            seed={17}
          />
          <MarcoStickmanRig
            role="marco"
            outfit="toga"
            position={[0.28, 0, -0.2]}
            camPos={camPos}
            scale={0.98}
            expression="crying"
            leftArm="hug_right"
            rightArm="down"
            tears
            seed={5}
          />
          {[-1.4, -0.6, 0.2, 0.9, 1.5, -0.9, 1.1].map((mx, idx) => {
            const lift = ((frame - shot.startFrame + idx * 14) % 90) / 90;
            return (
              <mesh key={idx} position={[mx, 0.5 + lift * 2.8, -0.3 + (idx % 3) * 0.25]}>
                <planeGeometry args={[0.32, 0.32]} />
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
          {/* Aling Nena positioned cleanly BEHIND the dining table (z = -0.98) */}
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
                : sid === 'sh13_nena_plead' || sid === 'sh14_marco_snaps' || sid === 'sh15_ashamed' || sid === 'sh16_secret_tiyahin'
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

          {/* Marco positioned cleanly BEHIND the dining table (z = -0.98) or corner phone */}
          <MarcoStickmanRig
            role="marco"
            outfit={shot.world === 'dining_reveal' ? 'toga' : 'casual'}
            gradCap={shot.world === 'dining_reveal' && sid !== 'sh29_marco_cry'}
            position={isSecretPhone ? [1.75, 0, -0.75] : [0.82, 0, -0.98]}
            camPos={camPos}
            scale={0.98}
            expression={
              sid === 'sh11_marco_silence' || sid === 'sh12_marco_lie'
                ? 'guilty'
                : sid === 'sh14_marco_snaps'
                ? 'angry'
                : sid === 'sh15_ashamed' || sid === 'sh16_secret_tiyahin'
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
              isSecretPhone
                ? 'hold_phone'
                : sid === 'sh12_marco_lie'
                ? 'hold_paper'
                : sid === 'sh14_marco_snaps'
                ? 'shoo'
                : 'down'
            }
            heldProp={isSecretPhone ? 'phone' : sid === 'sh12_marco_lie' ? 'invitation' : null}
            sweatDrop={sid === 'sh11_marco_silence' || sid === 'sh12_marco_lie'}
            tears={sid === 'sh27_trembling_ask' || sid === 'sh29_marco_cry'}
            speakingRole={shot.speaker === 'marco' ? 'marco' : undefined}
            seed={5}
          />

          {/* Tiyahin cameo bubble during sh16_secret_tiyahin */}
          {isSecretPhone && (
            <group position={[2.65, 0.25, -1.35]}>
              <mesh position={[0, 1.32, -0.25]}>
                <circleGeometry args={[0.92, 24]} />
                <meshBasicMaterial color="#1e1b4b" />
              </mesh>
              <MarcoStickmanRig
                role="tiyahin"
                position={[0, 0.1, 0]}
                camPos={camPos}
                scale={0.72}
                expression="smug"
                shades
                rightArm="hold_phone"
                heldProp="phone"
                seed={77}
              />
            </group>
          )}
        </>
      )}
    </group>
  );
};
