import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { PedroShot } from '../pedroTimeline';
import { StickmanRig } from '../StickmanRig';
import { getSawaliTexture, getWoodPlankTexture } from '../textures';
import { GroundBlobShadow, RiceSackMesh, SkyDome } from './CommonProps';

interface NightBedroomWorldProps {
  shot: PedroShot;
  camPos: [number, number, number];
}

export const NightBedroomWorld: React.FC<NightBedroomWorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const localF = Math.max(0, frame - shot.startFrame);

  const sawaliTex = useMemo(() => getSawaliTexture(4, 2), []);
  const woodFloorTex = useMemo(() => getWoodPlankTexture('bed_floor', '#5c3c22', '#2e1c0e', 4, 4), []);
  const woodBedTex = useMemo(() => getWoodPlankTexture('papag', '#7d4d27', '#422510', 2, 1), []);

  const flamePulse = 1 + Math.sin(localF * 0.35) * 0.14;

  return (
    <group>
      <SkyDome variant="night" />

      {/* Wooden Bedroom Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshLambertMaterial map={woodFloorTex} color="#8ba6d9" />
      </mesh>

      {/* Sawali Back Wall with Window Cutout */}
      <group position={[0, 0, -2.5]}>
        <mesh position={[-3.3, 2.3, 0]}>
          <boxGeometry args={[3.4, 4.6, 0.25]} />
          <meshLambertMaterial map={sawaliTex} color="#8ea8d8" />
        </mesh>
        <mesh position={[3.3, 2.3, 0]}>
          <boxGeometry args={[3.4, 4.6, 0.25]} />
          <meshLambertMaterial map={sawaliTex} color="#8ea8d8" />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[3.2, 1.7, 0.25]} />
          <meshLambertMaterial map={sawaliTex} color="#8ea8d8" />
        </mesh>
        <mesh position={[0, 4.05, 0]}>
          <boxGeometry args={[3.2, 1.1, 0.25]} />
          <meshLambertMaterial map={sawaliTex} color="#8ea8d8" />
        </mesh>
        {/* Window Frame & Capiz Grid */}
        <mesh position={[0, 2.6, 0]}>
          <boxGeometry args={[3.3, 0.12, 0.32]} />
          <meshLambertMaterial color="#3b2314" />
        </mesh>
        <mesh position={[0, 2.6, 0.02]}>
          <boxGeometry args={[0.08, 1.8, 0.3]} />
          <meshLambertMaterial color="#3b2314" />
        </mesh>
        {/* Glowing Moon Disc visible through window */}
        <mesh position={[0.75, 3.0, -4.5]}>
          <circleGeometry args={[0.62, 20]} />
          <meshBasicMaterial color="#fef9c3" fog={false} />
        </mesh>
      </group>

      {/* Left Side Wall */}
      <mesh position={[-4.5, 2.3, 0.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[8, 4.6]} />
        <meshLambertMaterial map={sawaliTex} color="#8ea8d8" />
      </mesh>

      {/* Wooden Papag Bed */}
      <group position={[-0.25, 0, -0.6]}>
        <GroundBlobShadow position={[0, 0.02, 0]} scale={[3.4, 2.1]} opacity={0.62} />
        <mesh position={[0, 0.42, 0]}>
          <boxGeometry args={[2.9, 0.22, 1.55]} />
          <meshLambertMaterial map={woodBedTex} />
        </mesh>
        {/* Banig Mat */}
        <mesh position={[0, 0.55, 0]}>
          <boxGeometry args={[2.7, 0.06, 1.38]} />
          <meshLambertMaterial color="#d9b97e" />
        </mesh>
        {/* Blanket */}
        <mesh position={[0.32, 0.62, 0]}>
          <boxGeometry args={[1.65, 0.14, 1.24]} />
          <meshLambertMaterial color="#3b5e8c" />
        </mesh>
        {/* Pillow */}
        <mesh position={[-0.9, 0.66, 0]}>
          <boxGeometry args={[0.52, 0.18, 0.85]} />
          <meshLambertMaterial color="#f8fafc" />
        </mesh>
      </group>

      {/* Bedside Crate + Warm Oil Lamp */}
      <group position={[-2.15, 0, -0.7]}>
        <GroundBlobShadow position={[0, 0.02, 0]} scale={[1.1, 1.1]} opacity={0.55} />
        <mesh position={[0, 0.35, 0]}>
          <boxGeometry args={[0.72, 0.7, 0.72]} />
          <meshLambertMaterial map={woodBedTex} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 0.16, 12]} />
          <meshPhongMaterial color="#b45309" shininess={40} />
        </mesh>
        <mesh position={[0, 0.96, 0]} scale={[flamePulse, flamePulse, flamePulse]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      </group>

      {/* Stolen/Borrowed Rice Sack right beside the bed */}
      <RiceSackMesh position={[1.75, 0, -0.25]} scale={1.12} rotation={[0, -0.4, 0]} />

      {/* Pedro Sleeping Peacefully on Papag */}
      <StickmanRig
        role="pedro"
        position={[0.42, 0.64, -0.46]}
        camPos={camPos}
        scale={0.86}
        expression="peaceful"
        leftArm="crossed"
        rightArm="down"
        hat={false}
        sleeping={true}
        popSymbol="zzz"
        seed={9}
      />
    </group>
  );
};
