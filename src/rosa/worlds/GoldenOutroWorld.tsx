import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { getSparkleGlowTexture, getWarmHomePlasterTexture } from '../../marco/marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import { RosaShot } from '../rosaTimeline';
import { RosaRole, RosaStickmanRig } from '../RosaStickmanRig';
import { PaintedHomeBackdrop, ParolLantern, RosaDiningTable, RosaWoodenChair } from './RosaProps';

interface WorldProps {
  shot: RosaShot;
  camPos: [number, number, number];
}

export const GoldenOutroWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const floorTex = useMemo(() => getWoodPlankTexture('outro_floor', '#6e4526', '#382010', 4, 4), []);
  const wallTex = useMemo(() => getWarmHomePlasterTexture(), []);
  const glowTex = useMemo(() => getSparkleGlowTexture(), []);

  const isCloseMoralRosa = shot.id === 'r34_moral_uwi_ka';

  const crowd: Array<{ role: RosaRole; x: number; z: number }> = [
    { role: 'mario', x: -1.65, z: -0.9 },
    { role: 'lorna', x: -1.05, z: -1.05 },
    { role: 'sib_blue', x: 1.05, z: -1.05 },
    { role: 'ricardo', x: 1.65, z: -0.9 },
  ];

  return (
    <group>
      <PaintedHomeBackdrop
        wallTex={wallTex}
        floorTex={floorTex}
        wallColor="#fef08a"
        wainscotColor="#5c3317"
        windowColor="#fef08a"
      />

      {/* Warm Glowing Parols */}
      <ParolLantern position={[-1.4, 2.35, -2.4]} scale={0.8} />
      <ParolLantern position={[1.4, 2.35, -2.4]} scale={0.8} />

      {!isCloseMoralRosa && (
        <>
          <RosaDiningTable position={[0, 0, -0.05]} width={3.0} depth={1.1} />
          <RosaWoodenChair position={[0, 0, -1.02]} />
          {crowd.map((c) => (
            <RosaWoodenChair key={`ch_${c.role}`} position={[c.x, 0, c.z - 0.04]} />
          ))}

          {/* Full table of food together */}
          {[-0.65, 0, 0.65].map((fx) => (
            <mesh key={fx} position={[fx, 0.89, 0.04]}>
              <cylinderGeometry args={[0.22, 0.16, 0.05, 14]} />
              <meshLambertMaterial color="#f59e0b" />
            </mesh>
          ))}

          <RosaStickmanRig
            role="rosa"
            position={[0, 0, -0.98]}
            camPos={camPos}
            scale={0.96}
            sitting
            glasses
            expression="happy"
            leftArm="wave"
            rightArm="wave"
            tears
            speakingRole={shot.speaker === 'rosa' ? 'rosa' : undefined}
            seed={7}
          />
          {crowd.map((c, idx) => (
            <RosaStickmanRig
              key={c.role}
              role={c.role}
              position={[c.x, 0, c.z]}
              camPos={camPos}
              scale={0.88}
              sitting
              glasses={c.role === 'ricardo'}
              expression="happy"
              leftArm="wave"
              rightArm="wave"
              seed={10 + idx}
            />
          ))}
        </>
      )}

      {/* Final Heartfelt Intimate Close-up of Aling Rosa smiling warmly ("Anak, miss na miss na kita. Uwi ka naman.") */}
      {isCloseMoralRosa && (
        <>
          <RosaWoodenChair position={[0, 0, -0.35]} />
          <RosaStickmanRig
            role="rosa"
            position={[0, 0, -0.3]}
            camPos={camPos}
            scale={0.98}
            sitting
            glasses
            expression="warm_smile"
            leftArm="plead"
            rightArm="plead"
            tears
            speakingRole="rosa"
            seed={7}
          />
        </>
      )}

      {/* Floating Golden Sparkle Motes */}
      {[-1.4, -0.7, 0.1, 0.85, 1.45, -1.0, 1.15].map((mx, idx) => {
        const lift = ((frame + idx * 16) % 90) / 90;
        return (
          <mesh key={idx} position={[mx, 0.45 + lift * 2.8, -0.3 + (idx % 3) * 0.25]}>
            <planeGeometry args={[0.32, 0.32]} />
            <meshBasicMaterial
              map={glowTex}
              transparent
              opacity={Math.sin(Math.PI * lift) * 0.65}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        );
      })}
    </group>
  );
};
