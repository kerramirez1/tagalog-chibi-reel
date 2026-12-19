import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { useCurrentFrame } from 'remotion';
import { KULAS_TIMELINE, KulasScene } from './kulasTimeline';
import {
  getBambooWallTexture,
  getBananaLeafTexture,
  getCartoonWoodTexture,
  getComicPopTexture,
  getContactShadowTexture,
  getDustCloudTexture,
  getNipaTexture,
  getPantsPropTexture,
  getPondWaterTexture,
  getSmearBurstTexture,
  getSplashTexture,
  getTropicalGrassTexture,
  getTropicalSkyTexture,
} from './kulasTextures';
import {
  anticipateOvershoot,
  arcVec3,
  clamp01,
  dampedSpring,
  directionalShake,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  impactPulse,
} from '../rizal/motion';
import {
  ArmPose,
  CheekyFishWithPants,
  KulasExpr,
  PedroExpr,
  SlapstickPerson,
} from './KulasCharacters';

interface CamState {
  pos: [number, number, number];
  lookAt: [number, number, number];
}

function lv(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function getKulasCamera(frame: number): CamState {
  // 3-frame hit-stop freeze on camera at exact pop frame f300..f302!
  const f = frame >= 300 && frame < 303 ? 300 : frame;
  const [shX, shY] = directionalShake(frame, 300, [0.5, 1.0, 0], 0.16, 12);
  const [spX, spY] = directionalShake(frame, 390, [0.3, 1.0, 0], 0.14, 12);

  if (f < 90) {
    // Scene 1: Medium wide -> snap zoom confident close-up on Kulas
    if (f < 36) {
      const t = easeOutCubic(f / 36);
      return { pos: lv([-0.1, 2.25, 8.6], [0.1, 2.0, 6.8], t), lookAt: lv([-0.1, 1.25, 0], [0.22, 1.4, 0.2], t) };
    }
    if (f < 62) {
      const t = easeOutBack(Math.min(1, (f - 36) / 14), 1.3);
      return { pos: lv([0.1, 2.0, 6.8], [0.38, 1.92, 4.4], clamp01(t)), lookAt: lv([0.22, 1.4, 0.2], [0.42, 1.56, 0.35], clamp01(t)) };
    }
    const t = easeInOutCubic((f - 62) / 28);
    return { pos: lv([0.38, 1.92, 4.4], [0.05, 2.08, 6.9], t), lookAt: lv([0.42, 1.56, 0.35], [0.28, 1.42, 0.3], t) };
  }

  if (f < 180) {
    // Scene 2: Dramatic Kulas struggle CU -> suspicious side-eye whip-pan to Pedro!
    if (f < 146) {
      const t = easeOutCubic((f - 90) / 56);
      return { pos: lv([0.15, 2.05, 5.2], [0.4, 1.98, 4.35], t), lookAt: lv([0.35, 1.42, 0.3], [0.42, 1.36, 0.32], t) };
    }
    const wt = easeOutBack(Math.min(1, (f - 146) / 10), 1.4);
    return { pos: lv([0.4, 1.98, 4.35], [-0.95, 1.88, 3.85], clamp01(wt)), lookAt: lv([0.42, 1.36, 0.32], [-0.95, 1.62, 0.1], clamp01(wt)) };
  }

  if (f < 300) {
    // Scene 3: Fast circular tracking orbit around spinning Kulas -> slow-mo dramatic CU!
    if (f < 254) {
      const p = (f - 180) / 74;
      const ang = p * Math.PI * 1.45 - 0.5;
      const r = 6.2 - Math.sin(p * Math.PI) * 0.85;
      return {
        pos: [0.25 + Math.sin(ang) * r * 0.55, 2.15 + Math.sin(p * Math.PI * 2) * 0.25, Math.cos(ang) * r * 0.45 + 4.8],
        lookAt: [0.2, 1.38, 0.25],
      };
    }
    const t = easeInOutCubic((f - 254) / 46);
    return {
      pos: lv([0.5, 2.15, 6.2], [0.38, 1.92, 4.05], t),
      lookAt: lv([0.3, 1.4, 0.25], [0.38, 1.56, 0.3], t),
    };
  }

  if (f < 390) {
    // Scene 4: Hit-stop wide pop -> slow comedic tilt down to red-heart boxers -> extreme CU embarrassed face!
    if (f < 328) {
      return {
        pos: [0.15 + shX, 2.2 + shY, 7.6],
        lookAt: [0.18 + shX * 0.4, 1.25 + shY * 0.4, 0.1],
      };
    }
    if (f < 358) {
      const t = easeInOutCubic((f - 328) / 30);
      return {
        pos: lv([0.35, 1.95, 5.2], [0.4, 1.28, 3.7], t),
        lookAt: lv([0.4, 1.55, 0.3], [0.4, 0.92, 0.32], t),
      };
    }
    const t = easeOutBack(Math.min(1, (f - 358) / 10), 1.3);
    return {
      pos: lv([0.4, 1.28, 3.7], [0.4, 1.84, 3.05], clamp01(t)),
      lookAt: lv([0.4, 0.92, 0.32], [0.4, 1.72, 0.3], clamp01(t)),
    };
  }

  // Scene 5: Giant fish reveal wearing pants -> Pedro ROFL -> Extreme CU Kulas tulala shock!
  if (f < 424) {
    const t = easeOutCubic((f - 390) / 34);
    return {
      pos: lv([-0.15 + spX, 2.08 + spY, 9.2], [-0.08 + spX * 0.3, 1.98 + spY * 0.3, 8.2], t),
      lookAt: [-0.08, 1.38, -0.45],
    };
  }
  const t = easeOutBack(Math.min(1, (f - 424) / 8), 1.35);
  return {
    pos: lv([-0.08, 1.98, 8.2], [0.42, 1.84, 3.05], clamp01(t)),
    lookAt: lv([-0.08, 1.38, -0.45], [0.42, 1.72, 0.3], clamp01(t)),
  };
}

const CameraSync: React.FC<{ cam: CamState }> = ({ cam }) => {
  const camera = useThree((s) => s.camera);
  React.useLayoutEffect(() => {
    camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);
    camera.updateMatrixWorld();
  }, [camera, cam.pos, cam.lookAt]);
  return null;
};

const BananaTree: React.FC<{ position: [number, number, number]; scale?: number; seed?: number }> = ({
  position,
  scale = 1,
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const leafTex = useMemo(() => getBananaLeafTexture(), []);
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const sway = Math.sin(frame * 0.08 + seed * 1.6) * 0.06;

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.6, 1.3]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.13, 0.22, 2.3, 8]} />
        <meshLambertMaterial color="#609638" />
      </mesh>
      <group position={[0, 2.25, 0]} rotation={[0, seed * 0.7, sway]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
            <mesh position={[0, 0.32, 0.82]} rotation={[1.18 + Math.sin(frame * 0.07 + i) * 0.06, 0, 0]}>
              <planeGeometry args={[0.9, 1.95]} />
              <meshLambertMaterial map={leafTex} alphaTest={0.35} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

const PalaisdaanContents: React.FC<{ scene: KulasScene; frame: number }> = ({ scene, frame }) => {
  const cam = getKulasCamera(frame);

  const skyTex = useMemo(() => getTropicalSkyTexture(), []);
  const pondTex = useMemo(() => {
    const t = getPondWaterTexture(6, 4).clone();
    t.needsUpdate = true;
    return t;
  }, []);
  const grassTex = useMemo(() => getTropicalGrassTexture(6, 4), []);
  const bridgeTex = useMemo(() => getCartoonWoodTexture('bridge', '#b07240', '#633818', 2, 2), []);
  const bambooTex = useMemo(() => getBambooWallTexture(), []);
  const nipaTex = useMemo(() => getNipaTexture(), []);
  const dustTex = useMemo(() => getDustCloudTexture(), []);
  const splashTex = useMemo(() => getSplashTexture(), []);
  const smearTex = useMemo(() => getSmearBurstTexture(), []);
  const pantsTex = useMemo(() => getPantsPropTexture(), []);
  const popTex = useMemo(() => getComicPopTexture('POP!', '#facc15'), []);

  pondTex.offset.x = (frame * 0.012) % 1;
  pondTex.offset.y = Math.sin(frame * 0.05) * 0.04;

  // Deterministic character states across all 5 slapstick scenes!
  let kulasPos: [number, number, number] = [0.42, 0, 0.3];
  let kulasOutfit: 'kulas_pants' | 'kulas_pulled_up' | 'kulas_boxers' = 'kulas_pants';
  let kulasExpr: KulasExpr = 'arrogant_smirk';
  let kulasLArm: ArmPose = 'hold_rod';
  let kulasRArm: ArmPose = 'flex';
  let kulasSquash = 0;
  let kulasSpinY = 0;
  let kulasTiltZ = 0;
  let rodBend = 0;
  let rodAngleZ = -0.35;

  let pedroPos: [number, number, number] = [-0.95, 0, 0.1];
  let pedroExpr: PedroExpr = 'calm';
  let pedroLArm: ArmPose = 'hold_rod';
  let pedroRArm: ArmPose = 'down';
  let pedroSitting = false;
  let pedroRofl = false;

  if (scene.id === 's1_arrogant') {
    const enterT = anticipateOvershoot(frame, { anticipationFrames: 4, actionFrames: 14, overshootAmt: 0.12 });
    kulasPos = [1.8 - Math.min(1.12, Math.max(0, enterT)) * 1.38, 0, 0.3];
    if (frame < 34) {
      kulasExpr = 'arrogant_smirk';
      kulasLArm = 'flex';
      kulasRArm = 'point';
      kulasSquash = Math.sin(Math.min(1, frame / 22) * Math.PI) * -0.06;
    } else if (frame < 60) {
      kulasExpr = 'arrogant_laugh';
      kulasLArm = 'hold_rod';
      kulasRArm = 'point';
      kulasSquash = Math.sin(frame * 0.6) * 0.08;
    } else {
      kulasExpr = 'arrogant_smirk';
      kulasLArm = 'cast_high';
      kulasRArm = 'cast_high';
      rodAngleZ = frame < 70 ? -0.95 + easeOutCubic((frame - 60) / 10) * 1.65 : 0.7 - easeOutCubic((frame - 70) / 12) * 1.2;
      kulasTiltZ = frame < 70 ? -0.15 : 0.16;
    }
    pedroExpr = frame > 25 ? 'smirk' : 'calm';
  } else if (scene.id === 's2_big_catch') {
    if (frame < 108) {
      kulasExpr = 'shocked_bite';
      kulasSquash = impactPulse(frame, 94, 0.16, 0.25);
      kulasPos = [0.42, Math.max(0, Math.sin(((frame - 92) / 16) * Math.PI) * 0.38), 0.3];
      kulasLArm = 'hold_rod';
      kulasRArm = 'hold_rod';
      rodBend = 0.22;
    } else {
      kulasExpr = 'straining';
      kulasOutfit = frame > 122 ? 'kulas_pulled_up' : 'kulas_pants';
      kulasLArm = 'yank_hard';
      kulasRArm = 'yank_hard';
      kulasTiltZ = -0.22 + Math.sin(frame * 0.9) * 0.08;
      rodBend = 0.55;
      rodAngleZ = -0.58;
    }
    pedroExpr = frame > 140 ? 'cover_laugh' : 'smirk';
    pedroRArm = frame > 142 ? 'cover_mouth' : 'down';
  } else if (scene.id === 's3_epic_battle') {
    kulasOutfit = 'kulas_pulled_up';
    kulasExpr = 'vein_red';
    if (frame < 255) {
      const sp = (frame - 180) / 75;
      kulasSpinY = sp * Math.PI * 10; // crazy cartoon dog-chasing-tail spin!
      kulasLArm = 'spin_hold';
      kulasRArm = 'spin_hold';
      kulasTiltZ = Math.sin(frame * 0.9) * 0.2;
      kulasSquash = Math.sin(frame * 0.85) * 0.08;
      rodBend = 0.85;
      rodAngleZ = -0.35;
    } else {
      // Dramatic slow-mo wind-up pullback!
      const wt = easeInOutCubic((frame - 255) / 44);
      kulasSpinY = 0;
      kulasTiltZ = -0.15 - wt * 0.28;
      kulasLArm = 'yank_hard';
      kulasRArm = 'yank_hard';
      kulasSquash = -0.08 * wt;
      rodBend = 1.05;
      rodAngleZ = -0.78;
    }
    pedroSitting = frame > 218;
    pedroExpr = frame > 218 ? 'cracking_up' : 'cover_laugh';
    pedroLArm = 'laugh_belly';
    pedroRArm = 'laugh_belly';
  } else if (scene.id === 's4_pants_off') {
    kulasOutfit = 'kulas_boxers'; // RED HEART BOXERS REVEALED!!
    kulasExpr = 'frozen_embarrassed';
    kulasLArm = 'frozen_up';
    kulasRArm = 'frozen_up';
    rodAngleZ = 0.08;
    rodBend = 0.08;
    kulasSquash = impactPulse(frame, 300, 0.22, 0.28);
    pedroSitting = true;
    pedroExpr = 'cracking_up';
    pedroLArm = 'laugh_belly';
    pedroRArm = 'point';
  } else {
    kulasOutfit = 'kulas_boxers';
    kulasExpr = frame < 418 ? 'frozen_embarrassed' : 'tulala_shock';
    kulasLArm = 'frozen_up';
    kulasRArm = 'frozen_up';
    kulasSquash = frame >= 420 && frame < 432 ? impactPulse(frame, 420, 0.18, 0.28) : 0;
    pedroRofl = true;
    pedroPos = [-0.82, 0, 0.45];
    pedroExpr = 'rofl';
    pedroLArm = 'laugh_belly';
    pedroRArm = 'laugh_belly';
  }

  // Flying brown pants arc from Kulas -> pond (f300..f326)
  const pantsFlying = frame >= 300 && frame < 328;
  const pantsT = clamp01((frame - 300) / 26);
  const pantsPos = arcVec3([0.42, 1.05, 0.3], [0.2, 0.05, -2.5], pantsT, 2.75, 0);

  // Fish breaching wearing Kulas's brown pants! (f390..f438)
  const fishVisible = frame >= 390 && frame < 444;
  const fishPop = dampedSpring(Math.max(0, frame - 390), { stiffness: 260, damping: 12 });
  const fishDive = frame >= 426 ? easeInOutCubic((frame - 426) / 18) * 2.5 : 0;
  const fishY = -0.7 + fishPop * 2.25 - fishDive;

  // Splash triggers: pants hitting water (f324..f344) & giant fish breach (f390..f412)
  const showPantsSplash = frame >= 324 && frame < 344;
  const showFishSplash = frame >= 390 && frame < 412;

  return (
    <>
      <color attach="background" args={['#5ccbff']} />
      <fog attach="fog" args={['#b8f0ff', 22, 85]} />
      <CameraSync cam={cam} />

      {/* Bright cheerful tropical lighting (lightweight, shadows=false on ThreeCanvas for SwiftShader speed) */}
      <hemisphereLight args={['#e0f7ff', '#3a7a30', 1.12]} />
      <directionalLight color="#fff6d4" intensity={2.25} position={[8, 14, 10]} />
      <pointLight color="#ffffff" intensity={8} distance={14} decay={2} position={[0, 3, 2]} />

      {/* Sky Dome */}
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[90, 18, 12]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} />
      </mesh>

      {/* Lush Grassy Bank Foreground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.8]}>
        <planeGeometry args={[55, 11]} />
        <meshLambertMaterial map={grassTex} />
      </mesh>

      {/* Shimmering Turquoise Palaisdaan Fishpond */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, -9.5]}>
        <planeGeometry args={[65, 16]} />
        <meshLambertMaterial map={pondTex} />
      </mesh>

      {/* Far Bank Hill */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -20]}>
        <planeGeometry args={[65, 10]} />
        <meshLambertMaterial map={grassTex} />
      </mesh>

      {/* Small Arched Wooden Bridge (kahoy na tulay) over edge of pond */}
      <group position={[0.0, 0.14, -2.0]}>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[4.4, 0.16, 1.4]} />
          <meshLambertMaterial map={bridgeTex} />
        </mesh>
        {[-2.0, 2.0].map((bx, i) => (
          <group key={i} position={[bx, 0, 0]}>
            <mesh position={[0, 0.55, -0.62]}>
              <cylinderGeometry args={[0.06, 0.07, 1.1, 6]} />
              <meshLambertMaterial color="#6e4423" />
            </mesh>
            <mesh position={[0, 0.55, 0.62]}>
              <cylinderGeometry args={[0.06, 0.07, 1.1, 6]} />
              <meshLambertMaterial color="#6e4423" />
            </mesh>
          </group>
        ))}
        {/* Bamboo handrail */}
        <mesh position={[0, 0.92, -0.62]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 4.1, 6]} />
          <meshLambertMaterial color="#c4af66" />
        </mesh>
      </group>

      {/* Cozy Bahay Kubo on Left Far Bank */}
      <group position={[-3.4, 0, -5.8]} rotation={[0, 0.35, 0]}>
        <mesh position={[0, 1.0, 0]}>
          <boxGeometry args={[2.3, 1.45, 1.9]} />
          <meshLambertMaterial map={bambooTex} />
        </mesh>
        <mesh position={[0, 0.72, 0.96]}>
          <planeGeometry args={[0.56, 0.85]} />
          <meshBasicMaterial color="#362010" />
        </mesh>
        <mesh position={[0, 2.22, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[1.95, 1.25, 4]} />
          <meshLambertMaterial map={nipaTex} />
        </mesh>
      </group>

      {/* Tropical Banana Trees (puno ng saging) & Kawayan Fence */}
      <BananaTree position={[-2.9, 0, -1.6]} scale={1.08} seed={1} />
      <BananaTree position={[2.8, 0, -1.4]} scale={1.12} seed={2} />
      <BananaTree position={[3.6, 0, -4.8]} scale={0.95} seed={3} />
      {[-4.2, -3.5, 3.2, 3.9].map((kx, i) => (
        <mesh key={i} position={[kx, 1.0, -3.0]}>
          <cylinderGeometry args={[0.06, 0.07, 2.1, 6]} />
          <meshLambertMaterial color="#b3a054" />
        </mesh>
      ))}

      {/* PEDRO (green shirt, mischievous smile, tiny rod!) */}
      <SlapstickPerson
        who="pedro"
        pedroExpr={pedroExpr}
        position={pedroPos}
        camPos={cam.pos}
        scale={0.96}
        leftArm={pedroLArm}
        rightArm={pedroRArm}
        sitting={pedroSitting}
        rofl={pedroRofl}
        seed={7}
      />
      {/* Pedro's Tiny Cute Fishing Rod */}
      {!pedroSitting && !pedroRofl && (
        <mesh position={[pedroPos[0] - 0.35, 1.22, pedroPos[2] + 0.1]} rotation={[0, 0, 0.85]}>
          <cylinderGeometry args={[0.015, 0.025, 1.15, 6]} />
          <meshLambertMaterial color="#8c5a2b" />
        </mesh>
      )}

      {/* KULAS (blue shirt, brown pants -> red-heart boxers!) */}
      <SlapstickPerson
        who="kulas"
        kulasOutfit={kulasOutfit}
        kulasExpr={kulasExpr}
        position={kulasPos}
        camPos={cam.pos}
        scale={1.02}
        leftArm={kulasLArm}
        rightArm={kulasRArm}
        squash={kulasSquash}
        tiltZ={kulasTiltZ}
        spinY={kulasSpinY}
        seed={12}
      />

      {/* KULAS'S ABSURDLY GIANT FISHING ROD (shifted cleanly right so face is 100% unobstructed!) */}
      <group position={[kulasPos[0] + 0.46, kulasPos[1] + 1.02, kulasPos[2] + 0.08]} rotation={[0, 0, rodAngleZ - 0.14]}>
        <mesh position={[0, 1.55, 0]}>
          <cylinderGeometry args={[0.025, 0.055, 3.15, 8]} />
          <meshLambertMaterial color="#d4a34c" />
        </mesh>
        {/* Oversized golden reel */}
        <mesh position={[-0.08, 0.38, 0.06]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.08, 12]} />
          <meshPhongMaterial color="#facc15" shininess={80} />
        </mesh>
        {/* Curved flexing rod tip extension */}
        <mesh position={[rodBend * 0.45, 3.25 - rodBend * 0.25, 0]} rotation={[0, 0, -rodBend * 0.9]}>
          <cylinderGeometry args={[0.015, 0.025, 1.05, 6]} />
          <meshLambertMaterial color="#eab308" />
        </mesh>
        {/* Crisp visible white fishing line running taut right back into Kulas's OWN belt loop! */}
        {frame >= 74 && frame < 304 && (
          <mesh position={[-0.22 + rodBend * 0.32, 1.65, 0.04]} rotation={[0, 0, -0.14 - rodBend * 0.22]}>
            <cylinderGeometry args={[0.016, 0.016, 3.2, 6]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        )}
      </group>

      {/* Spinning Dust Cloud & Motion Smear Rings during Scene 3 battle! */}
      {scene.id === 's3_epic_battle' && frame < 255 && (
        <group position={[kulasPos[0], 1.1, kulasPos[2] + 0.2]}>
          <mesh rotation={[0, 0, frame * 0.65]} scale={[2.3, 2.3, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={smearTex} transparent opacity={0.78} depthWrite={false} />
          </mesh>
          <mesh position={[0, -0.78, 0.1]} scale={[2.1 + Math.sin(frame * 0.5) * 0.2, 0.9, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={dustTex} transparent opacity={0.7} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* Flying Blue Sweat Drops spraying off Kulas during strain/spin! */}
      {(kulasExpr === 'vein_red' || kulasExpr === 'straining') &&
        [0, 1, 2, 3].map((i) => {
          const cyc = ((frame * 0.14 + i * 0.25) % 1);
          const side = i % 2 === 0 ? -1 : 1;
          return (
            <mesh
              key={i}
              position={[kulasPos[0] + side * (0.35 + cyc * 0.85), kulasPos[1] + 1.95 + Math.sin(cyc * Math.PI) * 0.45, kulasPos[2] + 0.25]}
            >
              <sphereGeometry args={[0.065, 8, 8]} />
              <meshBasicMaterial color="#38bdf8" />
            </mesh>
          );
        })}

      {/* Big "POP!" comic burst cleanly ABOVE Kulas's head right on f300..f318 */}
      {frame >= 300 && frame < 320 && (
        <mesh position={[kulasPos[0], 2.52, 0.85]} scale={[1.45 * dampedSpring(frame - 300, { stiffness: 380, damping: 12 }), 0.92 * dampedSpring(frame - 300, { stiffness: 380, damping: 12 }), 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={popTex} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      )}

      {/* FLYING BROWN PANTS flying into palaisdaan! */}
      {pantsFlying && (
        <mesh position={pantsPos} rotation={[0, 0, frame * 0.55]} scale={[0.92, 0.92, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={pantsTex} alphaTest={0.3} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}

      {/* Water Splash Plumes */}
      {(showPantsSplash || showFishSplash) && (
        <mesh
          position={[0.15, 0.72, -2.35]}
          scale={[
            showFishSplash ? 2.8 * dampedSpring(frame - 390, { stiffness: 280, damping: 13 }) : 1.9 * dampedSpring(frame - 324, { stiffness: 280, damping: 13 }),
            showFishSplash ? 2.3 * dampedSpring(frame - 390, { stiffness: 280, damping: 13 }) : 1.5 * dampedSpring(frame - 324, { stiffness: 280, damping: 13 }),
            1,
          ]}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={splashTex}
            transparent
            opacity={showFishSplash ? 1 - (frame - 390) / 22 : 1 - (frame - 324) / 20}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* FINAL TWIST: GIANT CHEEKY ORANGE FISH WEARING KULAS'S BROWN PANTS + THUMBS-UP!! */}
      {fishVisible && (
        <CheekyFishWithPants
          position={[-0.48, fishY + 0.15, -1.85]}
          camPos={cam.pos}
          scale={1.08}
          wobble={Math.sin(frame * 0.45) * 0.08}
        />
      )}
    </>
  );
};

export const KulasSceneDirector: React.FC = () => {
  const frame = useCurrentFrame();
  const scene =
    KULAS_TIMELINE.scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    KULAS_TIMELINE.scenes[KULAS_TIMELINE.scenes.length - 1];

  return (
    <ThreeCanvas
      width={1080}
      height={1920}
      dpr={1}
      shadows={false}
      camera={{ fov: 46, near: 0.1, far: 200, position: [0, 2.2, 8.6] }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
      }}
    >
      <PalaisdaanContents scene={scene} frame={frame} />
    </ThreeCanvas>
  );
};
