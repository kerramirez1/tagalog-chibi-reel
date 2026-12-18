import React, { useMemo } from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { getWoodPlankTexture } from '../../pedro/textures';
import { GroundBlobShadow } from '../../pedro/worlds/CommonProps';
import { getKusinaTileTexture } from '../rosaTextures';
import { RosaShot } from '../rosaTimeline';
import { RosaStickmanRig } from '../RosaStickmanRig';
import { PaintedHomeBackdrop } from './RosaProps';

interface WorldProps {
  shot: RosaShot;
  camPos: [number, number, number];
}

export const KusinaCookWorld: React.FC<WorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const floorTex = useMemo(() => getWoodPlankTexture('kusina_flr', '#5c3c22', '#2e1c0e', 4, 4), []);
  const tileTex = useMemo(() => getKusinaTileTexture(5, 2), []);

  const sid = shot.id;
  const isArguing = sid === 'r13_cooking_argue' || sid === 'r14_rosa_smiles_cook';
  const isRicardoStep = sid === 'r29_panganay_kitchen' || sid === 'r30_ilang_takal' || sid === 'r31_rosa_happy_tears';

  const walkT =
    sid === 'r29_panganay_kitchen'
      ? interpolate(frame, [shot.startFrame, shot.endFrame], [1.95, 0.72], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.quad),
        })
      : 0.72;

  return (
    <group>
      <PaintedHomeBackdrop
        wallTex={tileTex}
        floorTex={floorTex}
        wainscotColor="#422613"
        windowColor={isArguing ? '#fef3c7' : '#fde68a'}
      />

      {/* Kitchen Stove Counter & Steaming Kaldero Rice/Adobo Pot */}
      <group position={[-0.72, 0, -0.85]}>
        <GroundBlobShadow position={[0, 0.018, 0]} scale={[2.1, 1.2]} opacity={0.62} />
        <mesh position={[0, 0.44, 0]}>
          <boxGeometry args={[1.85, 0.88, 0.92]} />
          <meshLambertMaterial color="#78350f" />
        </mesh>
        <mesh position={[0, 0.89, 0]}>
          <boxGeometry args={[1.92, 0.06, 0.98]} />
          <meshLambertMaterial color="#cbd5e1" />
        </mesh>
        {/* Aluminum Kaldero Pot */}
        <mesh position={[0.2, 1.06, 0]}>
          <cylinderGeometry args={[0.26, 0.24, 0.28, 16]} />
          <meshLambertMaterial color="#94a3b8" />
        </mesh>
        <mesh position={[0.2, 1.22, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.04, 16]} />
          <meshLambertMaterial color="#cbd5e1" />
        </mesh>
        {/* Gentle Rising Steam Puffs */}
        {[0, 1, 2].map((i) => {
          const lift = ((frame + i * 18) % 54) / 54;
          return (
            <mesh key={i} position={[0.2 + Math.sin(lift * 5) * 0.05, 1.3 + lift * 0.65, 0]}>
              <sphereGeometry args={[0.08 + lift * 0.06, 8, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={(1 - lift) * 0.42} depthWrite={false} />
            </mesh>
          );
        })}
      </group>

      {/* Rice Sack Beside Counter during Reunion */}
      {isRicardoStep && (
        <mesh position={[1.45, 0.38, -0.75]}>
          <cylinderGeometry args={[0.32, 0.35, 0.76, 12]} />
          <meshLambertMaterial color="#c49a62" />
        </mesh>
      )}

      {/* Aling Rosa at the Stove */}
      <RosaStickmanRig
        role="rosa"
        position={[-0.78, 0, -0.22]}
        camPos={camPos}
        scale={0.94}
        glasses
        expression={
          sid === 'r31_rosa_happy_tears'
            ? 'happy'
            : sid === 'r14_rosa_smiles_cook'
            ? 'warm_smile'
            : 'sad'
        }
        leftArm={isArguing ? 'stir' : 'down'}
        rightArm={sid === 'r31_rosa_happy_tears' ? 'wipe_tears' : 'down'}
        tears={sid === 'r31_rosa_happy_tears'}
        speakingRole={shot.speaker === 'rosa' ? 'rosa' : undefined}
        seed={7}
      />

      {/* Siblings Arguing on Right during r13 / r14 */}
      {isArguing && (
        <>
          <RosaStickmanRig
            role="ricardo"
            position={[0.72, 0, -0.35]}
            camPos={camPos}
            scale={0.95}
            glasses
            expression="angry"
            leftArm="point"
            rightArm="point"
            speakingRole={shot.speaker === 'ricardo' ? 'ricardo' : undefined}
            seed={15}
          />
          <RosaStickmanRig
            role="lorna"
            position={[1.5, 0, -0.42]}
            camPos={camPos}
            scale={0.92}
            expression="greedy"
            leftArm="plead"
            rightArm="point"
            speakingRole={shot.speaker === 'lorna' ? 'lorna' : undefined}
            seed={22}
          />
        </>
      )}

      {/* Humbly Walking Panganay Ricardo Offering to Cook Rice (r29-r31) */}
      {isRicardoStep && (
        <RosaStickmanRig
          role="ricardo"
          position={[walkT, 0, -0.2]}
          camPos={camPos}
          scale={0.96}
          glasses
          expression={sid === 'r31_rosa_happy_tears' ? 'warm_smile' : 'crying'}
          tears
          leftArm="down"
          rightArm="hold_paper"
          heldProp="pot"
          speakingRole={shot.speaker === 'ricardo' ? 'ricardo' : undefined}
          seed={15}
        />
      )}
    </group>
  );
};
