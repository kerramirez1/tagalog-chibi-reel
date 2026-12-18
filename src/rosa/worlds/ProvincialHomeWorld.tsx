import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getBedroomPlasterTexture, getWarmHomePlasterTexture } from '../../marco/marcoTextures';
import { getWoodPlankTexture } from '../../pedro/textures';
import { getManaChatCardTexture, getSardinasTinTexture } from '../rosaTextures';
import { RosaShot } from '../rosaTimeline';
import { RosaRole, RosaStickmanRig } from '../RosaStickmanRig';
import { PaintedHomeBackdrop, RosaDiningTable, RosaWoodenChair } from './RosaProps';

interface WorldProps {
  shot: RosaShot;
  camPos: [number, number, number];
}

export const ProvincialHomeWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const floorTex = useMemo(() => getWoodPlankTexture('prov_floor', '#6e4526', '#382010', 4, 4), []);
  const wallTex = useMemo(() => getWarmHomePlasterTexture(), []);
  const bedroomTex = useMemo(() => getBedroomPlasterTexture(), []);
  const seenCardTex = useMemo(() => getManaChatCardTexture('seen_list'), []);
  const sardinasTex = useMemo(() => getSardinasTinTexture(), []);

  const sid = shot.id;

  // Busy 3 excuses split lineup (r10_excuses_kids)
  if (sid === 'r10_excuses_kids') {
    const busyKids: Array<{ role: RosaRole; x: number; prop: 'briefcase' | 'phone' | null }> = [
      { role: 'ricardo', x: -1.15, prop: 'briefcase' },
      { role: 'lorna', x: 0.0, prop: null },
      { role: 'mario', x: 1.15, prop: 'phone' },
    ];
    return (
      <group>
        <PaintedHomeBackdrop
          wallTex={bedroomTex}
          floorTex={floorTex}
          wallColor="#94a3b8"
          wainscotColor="#1e293b"
          windowColor="#334155"
        />
        {busyKids.map((k, idx) => (
          <RosaStickmanRig
            key={k.role}
            role={k.role}
            position={[k.x, 0, -0.45]}
            camPos={camPos}
            scale={0.94}
            expression={idx === 0 ? 'smug' : idx === 1 ? 'plead' : 'neutral'}
            shades={idx === 1}
            leftArm="down"
            rightArm={k.prop === 'phone' ? 'hold_phone' : k.prop === 'briefcase' ? 'hold_paper' : 'plead'}
            heldProp={k.prop}
            seed={50 + idx}
          />
        ))}
      </group>
    );
  }

  // Sepia Past Crowd (r06_past_crowd)
  const isSepiaPast = sid === 'r06_past_crowd';
  const showSardinas = sid === 'r07_one_sardines';
  const showSeenChat = sid === 'r08_afternoon_msg' || sid === 'r09_seen_only';

  return (
    <group>
      <PaintedHomeBackdrop
        wallTex={wallTex}
        floorTex={floorTex}
        wallColor={isSepiaPast ? '#fde68a' : '#e2e8f0'}
        wainscotColor={isSepiaPast ? '#5c3317' : '#334155'}
        windowColor={isSepiaPast ? '#fde047' : '#94a3b8'}
      />

      <RosaDiningTable position={[0, 0, -0.15]} width={2.85} depth={1.1} />

      {/* Sardine Can & Single Rice Plate (r07_one_sardines) */}
      {showSardinas && (
        <group position={[-0.1, 0.88, 0.08]}>
          <mesh position={[-0.22, 0.08, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.14, 14]} />
            <meshLambertMaterial map={sardinasTex} />
          </mesh>
          <mesh position={[0.16, 0.03, 0]}>
            <cylinderGeometry args={[0.2, 0.14, 0.04, 14]} />
            <meshLambertMaterial color="#e2e8f0" />
          </mesh>
          <mesh position={[0.16, 0.06, 0]}>
            <sphereGeometry args={[0.11, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshLambertMaterial color="#fffbeb" />
          </mesh>
        </group>
      )}

      {/* Happy Sepia Feast (r06_past_crowd) */}
      {isSepiaPast && (
        <>
          {[-0.95, -0.35, 0.35, 0.95].map((px, i) => (
            <mesh key={px} position={[px, 0.88, i % 2 === 0 ? 0.1 : -0.1]}>
              <cylinderGeometry args={[0.2, 0.14, 0.05, 12]} />
              <meshLambertMaterial color="#f59e0b" />
            </mesh>
          ))}
          {(['ricardo', 'lorna', 'mario', 'sib_blue', 'sib_green'] as RosaRole[]).map((r, i) => (
            <RosaStickmanRig
              key={r}
              role={r}
              position={[-1.55 + i * 0.78, 0, -1.08]}
              camPos={camPos}
              scale={0.84}
              expression="happy"
              leftArm="wave"
              rightArm="wave"
              seed={10 + i}
            />
          ))}
        </>
      )}

      {/* Aling Rosa Seated on Real Wooden Chair */}
      {!isSepiaPast && (
        <>
          <RosaWoodenChair position={[-0.25, 0, -1.0]} />
          <RosaStickmanRig
            role="rosa"
            position={[-0.25, 0, -0.96]}
            camPos={camPos}
            scale={0.94}
            sitting
            glasses
            expression={showSeenChat ? 'plead' : 'sad'}
            leftArm="down"
            rightArm={showSeenChat ? 'hold_phone' : 'down'}
            heldProp={showSeenChat ? 'phone' : null}
            speakingRole={shot.speaker === 'rosa' ? 'rosa' : undefined}
            seed={9}
          />
        </>
      )}

      {showSeenChat && (
        <mesh position={[0.72, 1.56, -0.42]}>
          <planeGeometry args={[1.05, 1.32]} />
          <meshBasicMaterial map={seenCardTex} />
        </mesh>
      )}
    </group>
  );
};
