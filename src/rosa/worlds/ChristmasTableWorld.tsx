import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getSparkleGlowTexture, getWarmHomePlasterTexture } from '../../marco/marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import { getManaChatCardTexture } from '../rosaTextures';
import { RosaShot } from '../rosaTimeline';
import { RosaRole, RosaStickmanRig } from '../RosaStickmanRig';
import { PaintedHomeBackdrop, ParolLantern, RosaDiningTable, RosaWoodenChair } from './RosaProps';

interface WorldProps {
  shot: RosaShot;
  camPos: [number, number, number];
}

export const ChristmasTableWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const floorTex = useMemo(() => getWoodPlankTexture('xmas_floor', '#6e4526', '#382010', 4, 4), []);
  const wallTex = useMemo(() => getWarmHomePlasterTexture(), []);
  const chatTex = useMemo(() => getManaChatCardTexture('invite'), []);
  const glowTex = useMemo(() => getSparkleGlowTexture(), []);

  const showCrowd = shot.id === 'r03_all_seven' || shot.id === 'r04_five_words';
  const showChatCard = shot.id === 'r02_chat_sent' || shot.id === 'r04_five_words';

  const crowdPositions: Array<{ role: RosaRole; x: number; z: number; expr: 'greedy' | 'happy' }> = [
    { role: 'ricardo', x: -1.45, z: -1.1, expr: 'greedy' },
    { role: 'lorna', x: -0.9, z: -1.25, expr: 'happy' },
    { role: 'mario', x: 0.92, z: -1.2, expr: 'happy' },
    { role: 'sib_blue', x: 1.48, z: -1.05, expr: 'greedy' },
    { role: 'sib_green', x: -2.0, z: -0.8, expr: 'happy' },
    { role: 'sib_amber', x: 2.02, z: -0.78, expr: 'greedy' },
    { role: 'sib_purple', x: 0.52, z: -1.35, expr: 'happy' },
  ];

  return (
    <group>
      <PaintedHomeBackdrop wallTex={wallTex} floorTex={floorTex} windowColor="#1e293b" />

      {/* Festive Parol Christmas Lanterns */}
      <ParolLantern position={[-1.4, 2.35, -2.4]} scale={0.78} />
      <ParolLantern position={[1.45, 2.4, -2.4]} scale={0.85} />
      <mesh position={[1.45, 2.4, -2.36]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshBasicMaterial map={glowTex} transparent opacity={0.38} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      {/* Empty Christmas Plates on Long Ancestral Table */}
      <RosaDiningTable position={[0, 0, -0.15]} width={3.1} depth={1.15} />
      {[-1.1, -0.55, 0.0, 0.55, 1.1].map((px) => (
        <mesh key={px} position={[px, 0.88, 0.05]}>
          <cylinderGeometry args={[0.18, 0.14, 0.03, 12]} />
          <meshLambertMaterial color="#f1f5f9" />
        </mesh>
      ))}

      {/* Center Dining Chair + Aling Rosa */}
      <RosaWoodenChair position={[-0.25, 0, -1.0]} />
      <RosaStickmanRig
        role="rosa"
        position={[-0.25, 0, -0.96]}
        camPos={camPos}
        scale={0.94}
        sitting
        glasses
        expression={shot.id === 'r01_xmas_empty' ? 'sad' : 'warm_smile'}
        leftArm="down"
        rightArm={shot.id === 'r02_chat_sent' ? 'hold_phone' : 'hold_paper'}
        heldProp="phone"
        speakingRole={shot.speaker === 'rosa' ? 'rosa' : undefined}
        seed={7}
      />

      {/* All 7 Children Suddenly Showing Up on r03 / r04 */}
      {showCrowd &&
        crowdPositions.map((c, idx) => (
          <RosaStickmanRig
            key={c.role}
            role={c.role}
            position={[c.x, 0, c.z]}
            camPos={camPos}
            scale={0.86}
            expression={c.expr}
            leftArm="wave"
            rightArm={idx % 2 === 0 ? 'point' : 'wave'}
            seed={20 + idx}
          />
        ))}

      {/* Floating 3D Group Chat Highlight Card */}
      {showChatCard && (
        <mesh position={[0.78, 1.72, -0.45]}>
          <planeGeometry args={[1.1, 1.38]} />
          <meshBasicMaterial map={chatTex} />
        </mesh>
      )}
    </group>
  );
};
