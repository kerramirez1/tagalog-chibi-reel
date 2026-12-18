import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { MarcoShot } from '../marcoTimeline';
import { MarcoStickmanRig } from '../MarcoStickmanRig';
import { getGradBannerTexture, getSparkleGlowTexture } from '../marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow } from '../../pedro/worlds/CommonProps';

interface WorldProps {
  shot: MarcoShot;
  camPos: [number, number, number];
}

export const EntabladoWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const stageWoodTex = useMemo(() => getWoodPlankTexture('stage', '#854d27', '#42230f', 4, 2), []);
  const bannerTex = useMemo(() => getGradBannerTexture(), []);
  const glowTex = useMemo(() => getSparkleGlowTexture(), []);

  const showLonelyNena = shot.id === 'sh19_hug_photos' && frame > shot.endFrame - 40;
  const climbProgress =
    shot.id === 'sh18_climb_tiyahin'
      ? Math.min(1, Math.max(0, (frame - shot.startFrame) / Math.max(1, shot.endFrame - shot.startFrame)))
      : 1;

  const marcoStagePos: [number, number, number] =
    shot.id === 'sh18_climb_tiyahin'
      ? [-1.6 + climbProgress * 1.15, 0.35 + climbProgress * 0.48, -1.0]
      : [-0.42, 0.83, -1.0];
  const tiyahinStagePos: [number, number, number] =
    shot.id === 'sh18_climb_tiyahin'
      ? [-0.65 + climbProgress * 1.15, 0.35 + climbProgress * 0.48, -1.05]
      : [0.42, 0.83, -1.05];

  return (
    <group>
      {/* Auditorum Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[32, 32]} />
        <meshLambertMaterial color="#27191f" />
      </mesh>

      {/* Raised Graduation Stage Platform + Wooden Steps */}
      <group position={[0, 0, -1.4]}>
        <GroundBlobShadow position={[0, 0.02, 0.4]} scale={[7.2, 3.6]} opacity={0.62} />
        <mesh position={[0, 0.4, 0]}>
          <boxGeometry args={[6.8, 0.8, 2.8]} />
          <meshLambertMaterial map={stageWoodTex} />
        </mesh>
        {/* Front golden stage trim */}
        <mesh position={[0, 0.78, 1.42]}>
          <boxGeometry args={[6.85, 0.08, 0.08]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
        {/* Steps on left side */}
        <mesh position={[-2.2, 0.14, 1.65]}>
          <boxGeometry args={[1.4, 0.28, 0.65]} />
          <meshLambertMaterial map={stageWoodTex} />
        </mesh>
        <mesh position={[-2.2, 0.42, 1.38]}>
          <boxGeometry args={[1.4, 0.28, 0.55]} />
          <meshLambertMaterial map={stageWoodTex} />
        </mesh>

        {/* Pleated Crimson Velvet Curtains Left & Right */}
        {[-3.05, -2.55, 2.55, 3.05].map((cx) => (
          <mesh key={cx} position={[cx, 2.6, -1.15]}>
            <cylinderGeometry args={[0.26, 0.3, 3.8, 10]} />
            <meshLambertMaterial color="#7f1d1d" />
          </mesh>
        ))}

        {/* Backdrop + Graduation Banner (raised clear above stage heads) */}
        <mesh position={[0, 2.75, -1.3]}>
          <planeGeometry args={[5.4, 4.1]} />
          <meshLambertMaterial color="#450a0a" />
        </mesh>
        <mesh position={[0, 3.42, -1.24]}>
          <planeGeometry args={[4.4, 1.32]} />
          <meshBasicMaterial map={bannerTex} />
        </mesh>

        {/* Wooden Podium */}
        <mesh position={[1.55, 1.32, 0.35]}>
          <boxGeometry args={[0.68, 1.05, 0.52]} />
          <meshLambertMaterial color="#78350f" />
        </mesh>
      </group>

      {/* Dual Golden Stage Spotlights */}
      {[-1.1, 1.1].map((sx) => (
        <mesh key={sx} position={[sx, 2.8, -0.7]}>
          <coneGeometry args={[1.35, 4.4, 16, 1, true]} />
          <meshBasicMaterial
            color="#fde68a"
            transparent
            opacity={0.1}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}

      {/* Celebratory Bokeh Light Particles */}
      {[
        [-1.8, 2.9, -0.6],
        [1.9, 3.1, -0.4],
        [-0.7, 3.5, -1.2],
        [0.85, 2.4, -0.2],
      ].map(([px, py, pz], idx) => (
        <mesh
          key={idx}
          position={[px, py + Math.sin(frame * 0.08 + idx) * 0.14, pz]}
        >
          <planeGeometry args={[0.55, 0.55]} />
          <meshBasicMaterial map={glowTex} transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}

      {/* Stage Characters: Marco + Mayamang Tiyahin */}
      {shot.id !== 'sh17_grad_stage' && (
        <>
          <MarcoStickmanRig
            role="marco"
            outfit="toga"
            gradCap
            position={marcoStagePos}
            camPos={camPos}
            scale={0.95}
            expression="happy"
            leftArm={shot.id === 'sh19_hug_photos' ? 'hug_right' : 'wave'}
            rightArm="hold_paper"
            heldProp={shot.id === 'sh19_hug_photos' ? null : 'invitation'}
            seed={14}
          />
          <MarcoStickmanRig
            role="tiyahin"
            position={tiyahinStagePos}
            camPos={camPos}
            scale={0.96}
            expression="happy"
            shades
            leftArm={shot.id === 'sh19_hug_photos' ? 'hug_left' : 'wave'}
            rightArm="wave"
            seed={22}
          />
        </>
      )}

      {/* Audience / Classmates flanking left & right leaving stage center crystal clear */}
      {[
        [-1.85, 0, 1.2],
        [-1.25, 0, 1.7],
        [1.25, 0, 1.65],
        [1.85, 0, 1.15],
      ].map(([kx, ky, kz], idx) => (
        <MarcoStickmanRig
          key={idx}
          role="kaklase"
          position={[kx, ky, kz]}
          camPos={camPos}
          scale={0.72}
          gradCap
          expression="happy"
          leftArm="clap"
          rightArm="clap"
          seed={60 + idx}
        />
      ))}

      {/* Stark Emotional Cutaway Area on far left: Aling Nena left alone outside fence shadow */}
      {showLonelyNena && (
        <group position={[-4.6, 0, -1.2]}>
          <mesh position={[0, 1.8, -0.7]}>
            <planeGeometry args={[3.4, 3.8]} />
            <meshBasicMaterial color="#0b1220" />
          </mesh>
          <MarcoStickmanRig
            role="nena"
            outfit="apron"
            position={[0, 0, 0]}
            camPos={camPos}
            scale={0.92}
            expression="sad"
            leftArm="down"
            rightArm="plead"
            tears
            seed={91}
          />
        </group>
      )}
    </group>
  );
};
