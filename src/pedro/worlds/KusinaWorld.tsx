import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PedroShot } from '../pedroTimeline';
import { StickmanRig, StickmanExpr, StickmanArmPose } from '../StickmanRig';
import {
  getCalendarPageTexture,
  getLedgerTexture,
  getSawaliTexture,
  getWoodPlankTexture,
} from '../textures';
import { GroundBlobShadow, RiceSackMesh, SkyDome } from './CommonProps';

interface KusinaWorldProps {
  shot: PedroShot;
  camPos: [number, number, number];
}

export const KusinaWorld: React.FC<KusinaWorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localF = Math.max(0, frame - shot.startFrame);

  const sawaliTex = useMemo(() => getSawaliTexture(4, 2), []);
  const woodFloorTex = useMemo(() => getWoodPlankTexture('kusina_floor', '#784e2c', '#3d2412', 4, 4), []);
  const woodDoorTex = useMemo(() => getWoodPlankTexture('door', '#59341b', '#2b160a', 1, 2), []);
  const calDec31Cross = useMemo(
    () => getCalendarPageTexture('WALANG', 'DISYEMBRE', '31', '1844', { crossedRed: true, burado: true }),
    []
  );
  const ledgerPlain = useMemo(() => getLedgerTexture(false), []);
  const ledgerHighlight = useMemo(() => getLedgerTexture(true), []);

  // Door knock & swing mechanics
  const knockJitter =
    shot.id === 'sh25_knock_on_door' && localF >= 50
      ? Math.sin((localF - 50) * 1.9) * 0.06
      : 0;

  const doorOpenProgress =
    shot.id === 'sh26_rosa_listahan'
      ? spring({ frame: localF, fps, config: { damping: 14, stiffness: 90 } })
      : shot.id === 'sh27_rosa_petsa' || shot.id === 'sh28_rosa_punchline'
      ? 1
      : 0;
  const doorAngle = interpolate(doorOpenProgress, [0, 1], [0, -Math.PI * 0.52]);

  // Knock shockwave ring in sh25
  const showKnockRing = shot.id === 'sh25_knock_on_door' && localF >= 52 && localF < 92;
  const ringScale = showKnockRing ? interpolate(localF, [52, 92], [0.25, 2.2]) : 0.1;
  const ringOpacity = showKnockRing ? interpolate(localF, [52, 92], [0.95, 0]) : 0;

  // Pedro & Rosa state across sh23..sh28
  let pedroPos: [number, number, number] = [-0.65, 0, 0.35];
  let pedroExpr: StickmanExpr = 'happy';
  let pedroLArm: StickmanArmPose = 'wave';
  let pedroRArm: StickmanArmPose = 'wave';
  let pedroSweat = false;
  let pedroTilt = 0;

  let rosaVisible = false;
  let rosaPos: [number, number, number] = [1.45, 0, -1.8];
  let rosaExpr: StickmanExpr = 'menacing';
  let rosaLArm: StickmanArmPose = 'hold_paper';
  let rosaRArm: StickmanArmPose = 'point';

  if (shot.id === 'sh23_never_came_celebr') {
    pedroPos = [-0.55, Math.abs(Math.sin(localF * 0.25)) * 0.16, 0.6];
    pedroExpr = 'happy';
    pedroLArm = 'wave';
    pedroRArm = 'point';
  } else if (shot.id === 'sh24_cooking_rice') {
    pedroPos = [-0.95, 0, -0.35];
    pedroExpr = 'happy';
    pedroLArm = 'down';
    pedroRArm = 'stir';
  } else if (shot.id === 'sh25_knock_on_door') {
    pedroPos = [-0.75, 0, 0.35];
    if (localF < 50) {
      pedroExpr = 'happy';
      pedroRArm = 'plead';
    } else {
      pedroExpr = 'shocked';
      pedroLArm = 'panic';
      pedroRArm = 'panic';
    }
  } else if (shot.id === 'sh26_rosa_listahan') {
    pedroPos = [-1.05, 0, 0.4];
    pedroExpr = 'shocked';
    pedroLArm = 'panic';
    pedroRArm = 'down';
    pedroSweat = true;
    rosaVisible = true;
    rosaPos = [1.35, 0, -1.75];
    rosaExpr = 'angry';
    rosaLArm = 'hold_paper';
    rosaRArm = 'down';
  } else if (shot.id === 'sh27_rosa_petsa') {
    pedroPos = [-1.05, 0, 0.45];
    pedroExpr = 'shocked';
    pedroSweat = true;
    pedroTilt = 0.08;
    rosaVisible = true;
    rosaPos = [0.65, 0, -0.2];
    rosaExpr = 'smug';
    rosaLArm = 'hold_paper';
    rosaRArm = 'point';
  } else if (shot.id === 'sh28_rosa_punchline') {
    pedroPos = [-1.2, 0, 0.65];
    pedroExpr = 'shocked';
    pedroLArm = 'panic';
    pedroRArm = 'panic';
    pedroSweat = true;
    pedroTilt = 0.14;
    rosaVisible = true;
    rosaPos = [0.55, 0, 0.15];
    rosaExpr = 'menacing';
    rosaLArm = 'hold_paper';
    rosaRArm = 'point';
  }

  return (
    <group>
      <SkyDome variant="morning" />

      {/* Kusina Wooden Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshLambertMaterial map={woodFloorTex} />
      </mesh>

      {/* Kusina Back Wall with Doorway on Right */}
      <group position={[0, 0, -2.5]}>
        <mesh position={[-1.9, 2.3, 0]}>
          <boxGeometry args={[5.4, 4.6, 0.25]} />
          <meshLambertMaterial map={sawaliTex} />
        </mesh>
        <mesh position={[2.8, 2.3, 0]}>
          <boxGeometry args={[1.4, 4.6, 0.25]} />
          <meshLambertMaterial map={sawaliTex} />
        </mesh>
        <mesh position={[1.45, 3.85, 0]}>
          <boxGeometry args={[1.3, 1.5, 0.25]} />
          <meshLambertMaterial map={sawaliTex} />
        </mesh>

        {/* Hinged Wooden Front Door */}
        <group position={[0.8 + knockJitter, 1.55, 0]} rotation={[0, doorAngle, 0]}>
          <mesh position={[0.65, 0, 0]}>
            <boxGeometry args={[1.3, 3.1, 0.14]} />
            <meshLambertMaterial map={woodDoorTex} />
          </mesh>
          {/* Brass Doorknob */}
          <mesh position={[1.15, -0.05, 0.1]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshPhongMaterial color="#eab308" shininess={60} />
          </mesh>
        </group>

        {/* Knock Comic Shockwave Ring */}
        {showKnockRing && (
          <mesh position={[1.45, 1.65, 0.18]} scale={[ringScale, ringScale, 1]}>
            <ringGeometry args={[0.42, 0.56, 20]} />
            <meshBasicMaterial color="#fef08a" transparent opacity={ringOpacity} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>

      {/* Left Wall */}
      <mesh position={[-4.5, 2.3, 0.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[8, 4.6]} />
        <meshLambertMaterial map={sawaliTex} />
      </mesh>

      {/* Celebration Floating Crossed Calendar for sh23 */}
      {shot.id === 'sh23_never_came_celebr' && (
        <mesh position={[0.85, 2.0 + Math.sin(localF * 0.14) * 0.1, -0.4]}>
          <planeGeometry args={[1.35, 1.65]} />
          <meshBasicMaterial map={calDec31Cross} />
        </mesh>
      )}

      {/* Clay Kalan Stove + Steaming Kaldero Pot (left side) */}
      <group position={[-2.1, 0, -0.9]}>
        <GroundBlobShadow position={[0, 0.02, 0]} scale={[1.5, 1.3]} opacity={0.58} />
        <mesh position={[0, 0.42, 0]}>
          <cylinderGeometry args={[0.52, 0.58, 0.84, 14]} />
          <meshLambertMaterial color="#8c4427" />
        </mesh>
        {/* Glowing Charcoal Embers */}
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.08, 12]} />
          <meshBasicMaterial color="#f97316" />
        </mesh>
        {/* Iron Kaldero Pot */}
        <mesh position={[0, 1.05, 0]}>
          <cylinderGeometry args={[0.42, 0.36, 0.42, 14]} />
          <meshPhongMaterial color="#334155" shininess={35} />
        </mesh>
        {/* Soft Rising Steam Puffs */}
        {[0, 1, 2].map((sIdx) => {
          const cycle = ((localF + sIdx * 16) % 48) / 48;
          return (
            <mesh
              key={sIdx}
              position={[Math.sin(cycle * 5 + sIdx) * 0.14, 1.35 + cycle * 1.1, 0]}
              scale={[0.18 + cycle * 0.2, 0.18 + cycle * 0.2, 0.18 + cycle * 0.2]}
            >
              <sphereGeometry args={[0.5, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={(1 - cycle) * 0.6} depthWrite={false} />
            </mesh>
          );
        })}
      </group>

      {/* Rice Sack nearby */}
      <RiceSackMesh position={[-2.9, 0, 0.35]} scale={0.9} />

      {/* Dining Table with Steaming Bowl of Rice */}
      <group position={[-0.25, 0, 1.05]}>
        <GroundBlobShadow position={[0, 0.02, 0]} scale={[1.8, 1.3]} opacity={0.5} />
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[1.45, 0.08, 0.95]} />
          <meshLambertMaterial color="#78421d" />
        </mesh>
        {[-0.58, 0.58].map((lx) =>
          [-0.36, 0.36].map((lz) => (
            <mesh key={`${lx}_${lz}`} position={[lx, 0.35, lz]}>
              <cylinderGeometry args={[0.045, 0.045, 0.7, 6]} />
              <meshLambertMaterial color="#572e12" />
            </mesh>
          ))
        )}
        {/* Rice Bowl */}
        <mesh position={[-0.2, 0.84, 0]}>
          <cylinderGeometry args={[0.24, 0.14, 0.16, 12]} />
          <meshLambertMaterial color="#f1f5f9" />
        </mesh>
        <mesh position={[-0.2, 0.92, 0]}>
          <sphereGeometry args={[0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshLambertMaterial color="#ffffff" />
        </mesh>
      </group>

      {/* Pedro */}
      <StickmanRig
        role="pedro"
        position={pedroPos}
        camPos={camPos}
        expression={pedroExpr}
        leftArm={pedroLArm}
        rightArm={pedroRArm}
        hat={false}
        sweatDrop={pedroSweat}
        tiltZ={pedroTilt}
        seed={22}
      />

      {/* Aling Rosa + Hero Listahan Ledger */}
      {rosaVisible && (
        <group>
          <StickmanRig
            role="rosa"
            position={rosaPos}
            camPos={camPos}
            expression={rosaExpr}
            leftArm={rosaLArm}
            rightArm={rosaRArm}
            hat={false}
            speakingRole={shot.speaker === 'rosa' ? 'rosa' : undefined}
            seed={24}
          />
          {/* Floating / Held Listahan Ledger facing Camera */}
          <group
            position={[
              rosaPos[0] - 0.34,
              shot.id === 'sh28_rosa_punchline' ? 1.15 : 0.9,
              rosaPos[2] + 0.42,
            ]}
            rotation={[0, Math.atan2(camPos[0] - rosaPos[0], camPos[2] - rosaPos[2]), -0.04]}
          >
            <mesh>
              <planeGeometry args={[shot.id === 'sh28_rosa_punchline' ? 0.92 : 0.62, shot.id === 'sh28_rosa_punchline' ? 1.14 : 0.78]} />
              <meshBasicMaterial
                map={shot.id === 'sh28_rosa_punchline' ? ledgerHighlight : ledgerPlain}
                toneMapped={false}
              />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
};
