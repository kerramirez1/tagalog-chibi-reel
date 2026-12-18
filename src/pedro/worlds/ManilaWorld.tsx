import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PedroShot } from '../pedroTimeline';
import { StickmanRig, StickmanExpr, StickmanArmPose } from '../StickmanRig';
import {
  getCalendarPageTexture,
  getCobbleTexture,
  getLedgerTexture,
  getPlasterWallTexture,
  getWoodPlankTexture,
  mulberry32,
} from '../textures';
import { GroundBlobShadow, RiceSackMesh, SkyDome } from './CommonProps';

interface ManilaWorldProps {
  shot: PedroShot;
  camPos: [number, number, number];
}

export const ManilaWorld: React.FC<ManilaWorldProps> = ({ shot, camPos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const localF = Math.max(0, frame - shot.startFrame);

  const cobbleTex = useMemo(() => getCobbleTexture(8, 8), []);
  const plasterCream = useMemo(() => getPlasterWallTexture('cream', '#e8d7b9', '#c2a174'), []);
  const plasterOchre = useMemo(() => getPlasterWallTexture('ochre', '#deb878', '#b08046'), []);
  const woodWarm = useMemo(() => getWoodPlankTexture('tindahan', '#945d34', '#4d2c15', 2, 2), []);
  const woodDark = useMemo(() => getWoodPlankTexture('roof', '#693c20', '#381e0d', 3, 2), []);
  const ledgerTex = useMemo(() => getLedgerTexture(false), []);

  // Calendar textures for Plaza shots (sh14..sh17)
  const calDec30Tex = useMemo(() => getCalendarPageTexture('LUNES', 'DISYEMBRE', '30', '1844'), []);
  const calDec31CrossTex = useMemo(
    () => getCalendarPageTexture('MARTES', 'DISYEMBRE', '31', '1844', { crossedRed: true, burado: true }),
    []
  );
  const calJan1Tex = useMemo(
    () => getCalendarPageTexture('MIYERKULES', 'ENERO', '1', '1845', { festive: true }),
    []
  );

  // Thought bubble "Disyembre 31" canvas for sh02
  const thoughtCalTex = useMemo(
    () => getCalendarPageTexture('BAYARAN?', 'DISYEMBRE', '31', '1844', { crossedRed: false }),
    []
  );

  // Confetti instanced mesh for sh16 (Bagong Taon na agad!)
  const confettiRef = useRef<THREE.InstancedMesh>(null);
  const confettiSeeds = useMemo(() => {
    const rng = mulberry32(1845);
    return Array.from({ length: 48 }, () => ({
      x: (rng() - 0.5) * 9,
      y0: 2.0 + rng() * 4.5,
      z: -1.5 + rng() * 4.5,
      vx: (rng() - 0.5) * 0.03,
      vy: 0.025 + rng() * 0.03,
      rotSpd: 0.08 + rng() * 0.14,
      color: new THREE.Color(['#facc15', '#ef4444', '#38bdf8', '#22c55e', '#f472b6'][Math.floor(rng() * 5)]),
    }));
  }, []);

  useLayoutEffect(() => {
    if (!confettiRef.current || shot.id !== 'sh16_bagong_taon') return;
    const dummy = new THREE.Object3D();
    confettiSeeds.forEach((c, i) => {
      const f = localF;
      const y = ((c.y0 - f * c.vy) % 5.5 + 5.5) % 5.5 + 0.3;
      dummy.position.set(c.x + Math.sin(f * 0.08 + i) * 0.25, y, c.z);
      dummy.rotation.set(f * c.rotSpd, f * c.rotSpd * 0.7, i);
      dummy.scale.set(0.14, 0.09, 0.02);
      dummy.updateMatrix();
      confettiRef.current!.setMatrixAt(i, dummy.matrix);
      confettiRef.current!.setColorAt(i, c.color);
    });
    confettiRef.current.instanceMatrix.needsUpdate = true;
    if (confettiRef.current.instanceColor) confettiRef.current.instanceColor.needsUpdate = true;
  }, [confettiSeeds, localF, shot.id]);

  const isPlaza = shot.world === 'plaza_calendar';
  const skyVariant = shot.id === 'sh16_bagong_taon' ? 'festive' : 'morning';

  // Pedro position & pose per shot
  let pedroPos: [number, number, number] = [-0.5, 0, 1.4];
  let pedroExpr: StickmanExpr = 'smug';
  let pedroLArm: StickmanArmPose = 'down';
  let pedroRArm: StickmanArmPose = 'down';
  let pedroVisible = true;

  let rosaPos: [number, number, number] = [0.2, 0, -2.0];
  let rosaExpr: StickmanExpr = 'neutral';
  let rosaLArm: StickmanArmPose = 'down';
  let rosaRArm: StickmanArmPose = 'down';
  let rosaVisible = true;
  let rosaPop: '!' | '?' | null = null;

  if (shot.id === 'sh01_hook_sack') {
    pedroPos = [-0.42, 0, 1.85];
    pedroExpr = 'smug';
    pedroLArm = 'carry_sack';
    pedroRArm = 'wave';
    rosaVisible = false;
  } else if (shot.id === 'sh02_hook_trick') {
    pedroPos = [-0.42, 0, 1.85];
    pedroExpr = 'smug';
    pedroRArm = 'point';
    pedroLArm = 'crossed';
    rosaVisible = false;
  } else if (shot.id === 'sh03_manila_wide') {
    const walkX = interpolate(localF, [0, 77], [-4.8, -1.6], { extrapolateRight: 'clamp' });
    pedroPos = [walkX, 0, 1.2];
    pedroExpr = 'happy';
    pedroLArm = 'wave';
    rosaPos = [0.3, 0, -2.1];
  } else if (shot.id === 'sh04_tindahan_arrive') {
    const walkX = interpolate(localF, [0, 45], [-1.6, -0.58], { extrapolateRight: 'clamp' });
    pedroPos = [walkX, 0, -0.45];
    pedroExpr = 'happy';
    pedroRArm = 'wave';
    rosaPos = [0.55, 0, -2.15];
  } else if (shot.id === 'sh05_pedro_ask_rice') {
    pedroPos = [-0.55, 0, -0.5];
    pedroExpr = 'plead';
    pedroLArm = 'plead';
    pedroRArm = 'plead';
    rosaPos = [0.55, 0, -2.15];
  } else if (shot.id === 'sh06_pedro_dec31') {
    pedroPos = [-0.55, 0, -0.5];
    pedroExpr = 'smug';
    pedroRArm = 'point';
    rosaPos = [0.55, 0, -2.15];
    rosaExpr = 'raised_brow';
  } else if (shot.id === 'sh07_rosa_brow') {
    pedroPos = [-0.65, 0, -0.5];
    rosaPos = [0.45, 0, -2.15];
    rosaExpr = 'raised_brow';
    rosaLArm = 'crossed';
    rosaPop = '!';
  } else if (shot.id === 'sh08_rosa_bukas') {
    pedroPos = [-0.7, 0, -0.5];
    pedroExpr = 'smug';
    rosaPos = [0.45, 0, -2.15];
    rosaExpr = 'angry';
    rosaRArm = 'point';
  } else if (shot.id === 'sh09_rosa_pasko') {
    pedroPos = [-0.7, 0, -0.5];
    rosaPos = [0.45, 0, -2.15];
    rosaExpr = 'angry';
    rosaLArm = 'wave';
    rosaRArm = 'point';
  } else if (shot.id === 'sh10_pedro_smug') {
    pedroPos = [-0.45, 0, -0.45];
    pedroExpr = 'smug';
    pedroLArm = 'crossed';
    pedroRArm = 'crossed';
    rosaPos = [0.55, 0, -2.15];
    rosaExpr = 'raised_brow';
  } else if (shot.id === 'sh11_pedro_paper') {
    pedroPos = [-0.45, 0, -0.45];
    pedroExpr = 'smug';
    pedroRArm = 'slam';
    rosaPos = [0.55, 0, -2.15];
  } else if (shot.id === 'sh12_rice_handover') {
    const walkAway = interpolate(localF, [20, 106], [-0.4, 3.6], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    pedroPos = [walkAway, 0, 0.25];
    pedroExpr = 'happy';
    pedroLArm = 'carry_sack';
    pedroRArm = 'carry_sack';
    rosaPos = [0.45, 0, -2.15];
    rosaExpr = 'raised_brow';
  } else if (shot.id === 'sh14_wake_town_shock') {
    pedroPos = [-1.4, 0, 0.8];
    pedroExpr = 'shocked';
    pedroLArm = 'panic';
    pedroRArm = 'panic';
    rosaVisible = false;
  } else if (shot.id === 'sh15_lunes_miyerkules') {
    pedroPos = [-1.5, 0, 1.0];
    pedroExpr = 'shocked';
    pedroRArm = 'point';
    rosaVisible = false;
  } else if (shot.id === 'sh16_bagong_taon') {
    pedroPos = [-1.35, 0, 0.9];
    pedroExpr = localF > 35 ? 'smug' : 'shocked';
    pedroLArm = 'wave';
    pedroRArm = 'wave';
    rosaVisible = false;
  } else if (shot.id === 'sh17_paano_question') {
    pedroPos = [-0.95, 0, 0.8];
    pedroExpr = 'raised_brow';
    pedroRArm = 'plead';
    rosaVisible = false;
  }

  // Calendar page flip animation in sh15 & sh16
  const tearSpring = spring({
    frame: shot.id === 'sh15_lunes_miyerkules' ? Math.max(0, localF - 36) : 0,
    fps,
    config: { damping: 14, stiffness: 110 },
  });
  const dec30Drop = shot.id === 'sh15_lunes_miyerkules' ? interpolate(tearSpring, [0, 1], [0, -2.4]) : 0;
  const dec30Rot = shot.id === 'sh15_lunes_miyerkules' ? interpolate(tearSpring, [0, 1], [0, 0.65]) : 0;

  return (
    <group>
      <SkyDome variant={skyVariant} />

      {/* Cobblestone Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[64, 64]} />
        <meshLambertMaterial map={cobbleTex} />
      </mesh>

      {/* Distant Spanish-Colonial Manila Skyline Silhouettes */}
      <group position={[0, 0, -18]}>
        {/* Church Belfry */}
        <mesh position={[-6, 4.5, 0]}>
          <boxGeometry args={[3.2, 9, 3.2]} />
          <meshLambertMaterial map={plasterCream} />
        </mesh>
        <mesh position={[-6, 10.2, 0]}>
          <coneGeometry args={[2.2, 2.8, 4]} />
          <meshLambertMaterial color="#8f3b2b" />
        </mesh>
        {/* Cross */}
        <mesh position={[-6, 12.1, 0]}>
          <boxGeometry args={[0.16, 1.1, 0.16]} />
          <meshLambertMaterial color="#d4a348" />
        </mesh>
        <mesh position={[-6, 12.35, 0]}>
          <boxGeometry args={[0.6, 0.16, 0.16]} />
          <meshLambertMaterial color="#d4a348" />
        </mesh>
        {/* Bahay-na-bato block */}
        <mesh position={[5.5, 3, -1]}>
          <boxGeometry args={[10, 6, 4]} />
          <meshLambertMaterial map={plasterOchre} />
        </mesh>
        <mesh position={[5.5, 6.9, -1]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[6.8, 2.2, 4]} />
          <meshLambertMaterial map={woodDark} />
        </mesh>
      </group>

      {!isPlaza && (
        /* Tindahan ni Aling Rosa Set */
        <group position={[0, 0, -2.8]}>
          {/* Back Store Wall */}
          <mesh position={[0, 2.3, -1.6]}>
            <boxGeometry args={[8.4, 4.6, 0.4]} />
            <meshLambertMaterial map={plasterCream} />
          </mesh>
          {/* Side Wall */}
          <mesh position={[-4.0, 2.3, 0.2]}>
            <boxGeometry args={[0.4, 4.6, 3.8]} />
            <meshLambertMaterial map={plasterOchre} />
          </mesh>
          {/* Slanted Tindahan Awning Roof */}
          <mesh position={[0, 4.2, 0.6]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[9.2, 0.22, 4.2]} />
            <meshLambertMaterial map={woodDark} />
          </mesh>
          {/* Awning Posts */}
          {[-3.6, 3.6].map((px) => (
            <mesh key={px} position={[px, 2.0, 2.2]}>
              <cylinderGeometry args={[0.11, 0.12, 4.0, 8]} />
              <meshLambertMaterial map={woodWarm} />
            </mesh>
          ))}

          {/* Wooden Store Counter */}
          <group position={[0.2, 0, 1.35]}>
            <GroundBlobShadow position={[0, 0.02, 0]} scale={[4.4, 1.4]} opacity={0.45} />
            <mesh position={[0, 0.56, 0]}>
              <boxGeometry args={[3.8, 1.12, 0.85]} />
              <meshLambertMaterial map={woodWarm} />
            </mesh>
            {/* Countertop */}
            <mesh position={[0, 1.16, 0]}>
              <boxGeometry args={[4.0, 0.1, 1.0]} />
              <meshLambertMaterial color="#6e3f1d" />
            </mesh>
            {/* Open Ledger + Inkwell */}
            <mesh position={[-0.4, 1.23, 0.1]} rotation={[-Math.PI / 2, 0, 0.08]}>
              <planeGeometry args={[0.75, 0.92]} />
              <meshBasicMaterial map={ledgerTex} />
            </mesh>
            <mesh position={[0.25, 1.28, 0.05]}>
              <cylinderGeometry args={[0.07, 0.09, 0.16, 10]} />
              <meshPhongMaterial color="#1e293b" shininess={50} />
            </mesh>
          </group>

          {/* Stacked Rice Sacks in Tindahan */}
          <RiceSackMesh position={[-2.2, 0, 0.6]} scale={1.0} />
          <RiceSackMesh position={[-2.8, 0, -0.3]} scale={0.95} withLabel={false} />
          <RiceSackMesh position={[2.6, 0, 0.3]} scale={0.92} />

          {/* Signboard */}
          <mesh position={[0, 3.3, 2.3]}>
            <boxGeometry args={[3.6, 0.62, 0.12]} />
            <meshLambertMaterial color="#593216" />
          </mesh>
        </group>
      )}

      {/* Hero Sack in Hook (sh01, sh02) */}
      {(shot.id === 'sh01_hook_sack' || shot.id === 'sh02_hook_trick') && (
        <RiceSackMesh
          position={[0.42, 0, 1.92]}
          scale={1.28}
          rotation={[0, -Math.PI * 0.5, 0]}
        />
      )}

      {/* Carried Sack in sh12 */}
      {shot.id === 'sh12_rice_handover' && (
        <RiceSackMesh
          position={[pedroPos[0] + 0.38, 1.15, pedroPos[2] + 0.15]}
          scale={0.78}
          rotation={[0, 0, -0.3]}
          withShadow={false}
        />
      )}

      {/* Floating Thought Bubble Calendar in sh02 */}
      {shot.id === 'sh02_hook_trick' && (
        <group position={[0.42, 2.52 + Math.sin(localF * 0.1) * 0.08, 1.45]}>
          <mesh>
            <planeGeometry args={[0.96, 1.18]} />
            <meshBasicMaterial
              map={thoughtCalTex}
              transparent
              opacity={interpolate(localF, [20, 60, 120, 155], [0, 0.95, 0.95, 0.25], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })}
            />
          </mesh>
        </group>
      )}

      {/* Parol Christmas Props for sh09 ("dalawang Pasko!") */}
      {shot.id === 'sh09_rosa_pasko' && (
        <group position={[1.45, 2.35, -1.8]}>
          {[-0.45, 0.45].map((px, i) => (
            <mesh key={px} position={[px, Math.sin(localF * 0.18 + i) * 0.08, 0]} rotation={[0, 0, frame * 0.04]}>
              <octahedronGeometry args={[0.32, 0]} />
              <meshLambertMaterial color={i === 0 ? '#facc15' : '#ef4444'} emissive={i === 0 ? '#ca8a04' : '#991b1b'} emissiveIntensity={0.45} />
            </mesh>
          ))}
        </group>
      )}

      {/* Plaza Giant 1844 Calendar Pedestal (sh14..sh17) */}
      {isPlaza && (
        <group position={[0.7, 0, -0.6]}>
          <GroundBlobShadow position={[0, 0.02, 0]} scale={[2.6, 1.5]} opacity={0.55} />
          {/* Wooden Easel Stand */}
          <mesh position={[-0.85, 1.4, -0.1]} rotation={[0, 0, -0.12]}>
            <boxGeometry args={[0.16, 2.9, 0.16]} />
            <meshLambertMaterial map={woodDark} />
          </mesh>
          <mesh position={[0.85, 1.4, -0.1]} rotation={[0, 0, 0.12]}>
            <boxGeometry args={[0.16, 2.9, 0.16]} />
            <meshLambertMaterial map={woodDark} />
          </mesh>
          <mesh position={[0, 1.85, 0]}>
            <boxGeometry args={[2.1, 2.55, 0.18]} />
            <meshLambertMaterial color="#3b2313" />
          </mesh>

          {/* Back active calendar page */}
          <mesh position={[0, 1.85, 0.11]}>
            <planeGeometry args={[1.9, 2.38]} />
            <meshBasicMaterial
              map={
                shot.id === 'sh14_wake_town_shock'
                  ? calDec30Tex
                  : shot.id === 'sh15_lunes_miyerkules' && localF < 36
                  ? calDec30Tex
                  : shot.id === 'sh15_lunes_miyerkules'
                  ? calDec31CrossTex
                  : calJan1Tex
              }
            />
          </mesh>

          {/* Tearing sheet overlay during sh15 */}
          {shot.id === 'sh15_lunes_miyerkules' && localF >= 34 && localF < 78 && (
            <mesh position={[0.25 * tearSpring, 1.85 + dec30Drop, 0.18]} rotation={[dec30Rot * 0.6, 0, -dec30Rot]}>
              <planeGeometry args={[1.9, 2.38]} />
              <meshBasicMaterial map={calDec30Tex} transparent opacity={1 - tearSpring * 0.85} />
            </mesh>
          )}

          {/* Plaza Townspeople */}
          <StickmanRig
            role="townsman"
            position={[-2.6, 0, -1.6]}
            camPos={camPos}
            scale={0.92}
            expression={shot.id === 'sh17_paano_question' ? 'raised_brow' : 'shocked'}
            leftArm={shot.id === 'sh16_bagong_taon' ? 'wave' : 'panic'}
            rightArm="point"
            popSymbol={shot.id === 'sh17_paano_question' ? '?' : shot.id === 'sh14_wake_town_shock' ? '!' : null}
            seed={3}
          />
          <StickmanRig
            role="townsman2"
            position={[2.7, 0, -1.8]}
            camPos={camPos}
            scale={0.88}
            expression={shot.id === 'sh16_bagong_taon' ? 'happy' : 'shocked'}
            leftArm="panic"
            rightArm="wave"
            seed={7}
          />
        </group>
      )}

      {/* Confetti in sh16 */}
      {shot.id === 'sh16_bagong_taon' && (
        <instancedMesh ref={confettiRef} args={[undefined, undefined, 48]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial />
        </instancedMesh>
      )}

      {/* Pedro */}
      {pedroVisible && (
        <StickmanRig
          role="pedro"
          position={pedroPos}
          camPos={camPos}
          expression={pedroExpr}
          leftArm={pedroLArm}
          rightArm={pedroRArm}
          speakingRole={shot.speaker === 'pedro' ? 'pedro' : undefined}
          popSymbol={shot.id === 'sh17_paano_question' ? '?' : null}
          seed={1}
        />
      )}

      {/* Aling Rosa */}
      {rosaVisible && (
        <StickmanRig
          role="rosa"
          position={rosaPos}
          camPos={camPos}
          expression={rosaExpr}
          leftArm={rosaLArm}
          rightArm={rosaRArm}
          hat={false}
          popSymbol={rosaPop}
          speakingRole={shot.speaker === 'rosa' ? 'rosa' : undefined}
          seed={2}
        />
      )}
    </group>
  );
};
