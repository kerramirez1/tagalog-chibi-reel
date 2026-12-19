// RoyEnvironments: Richly modeled cel-shaded 3D cartoon environments for StruckSevenTimes
// Uses MeshToonMaterial + custom nearest-filtered gradient maps, deep indigo-plum ink (#181527)
// on foreground hero props ONLY (outline-free hazy backgrounds for figure-ground pop!),
// volumetric sun/storm shafts, window gobo shadows, layered Appalachian ridges, and instanced pines.

import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  ContactShadow,
  FloatingMotes,
  INK_HEX,
  IllustratedSkyDome,
  OutlineMesh,
  SkyMood,
  VolumetricBeam,
  getAsphaltRoadTex,
  getDirtTrailTex,
  getGrassGroundTex,
  getParkingLotTex,
  getToonMat,
  getWaterPondTex,
  getWindowGoboTex,
  getWoodPlanksTex,
} from '../engine/ToonEnvironment';
import { seededRandom } from '../engine/motionMath';

/** Shared lighting rig alternating warm sunny mountain light, moody storm light, and lightning flash! */
export const StoryLighting: React.FC<{ mood: SkyMood; flash?: number }> = ({ mood, flash = 0 }) => {
  const isStorm = mood === 'storm';
  const isSunset = mood === 'sunset';
  const isInteriorWarm = mood === 'interior_warm';

  const hemiSky = isStorm ? '#b4d0ee' : isSunset ? '#f7b186' : isInteriorWarm ? '#ffeed4' : '#b8e0ff';
  const hemiGround = isStorm ? '#5b6d88' : isSunset ? '#543554' : isInteriorWarm ? '#7d5b42' : '#586a4e';
  const sunCol = isStorm ? '#dcebff' : isSunset ? '#ffad66' : isInteriorWarm ? '#ffe8bf' : '#fff3cf';
  const sunInt = isStorm ? 1.85 : isSunset ? 1.95 : isInteriorWarm ? 1.95 : 2.15;
  const flashBoost = flash * 3.8;

  const fogColor = isStorm ? '#748da8' : isSunset ? '#9e6268' : isInteriorWarm ? '#785d47' : mood === 'interior_cool' ? '#496075' : '#a7d2ed';
  const fogNear = mood.startsWith('interior') ? 16 : isStorm ? 20 : 22;
  const fogFar = mood.startsWith('interior') ? 40 : isStorm ? 58 : 66;

  return (
    <>
      <IllustratedSkyDome mood={mood} flash={flash} />
      <fog attach="fog" args={[fogColor, fogNear, fogFar]} />
      <hemisphereLight args={[hemiSky, hemiGround, (isStorm ? 1.25 : 1.08) + flash * 1.4]} />
      <directionalLight
        position={[8, 13, 9]}
        color={flash > 0.25 ? '#e0f2fe' : sunCol}
        intensity={sunInt + flashBoost}
      />
      {/* Cool blue-purple back rim light separating foreground silhouettes cleanly */}
      <directionalLight position={[-7, 6, -8]} color={isStorm ? '#60a5fa' : '#93c5fd'} intensity={isStorm ? 1.05 : 0.6} />
    </>
  );
};

/** Layered distant blue mountain ridge range with atmospheric perspective (NO ink outlines!). */
export const MountainRidges: React.FC<{ mood: SkyMood }> = ({ mood }) => {
  const c1 = mood === 'storm' ? '#587596' : mood === 'sunset' ? '#6b4768' : '#5b8fb8';
  const c2 = mood === 'storm' ? '#476282' : mood === 'sunset' ? '#4a355c' : '#7eaad0';
  const c3 = mood === 'storm' ? '#3a506e' : mood === 'sunset' ? '#352748' : '#a2c6e2';

  const makePeak = (r: number, h: number) => new THREE.ConeGeometry(r, h, 7);
  const g1 = useMemo(() => makePeak(14, 15), []);
  const g2 = useMemo(() => makePeak(18, 21), []);
  const g3 = useMemo(() => makePeak(22, 26), []);

  return (
    <group>
      {/* Mid ridge */}
      <mesh geometry={g1} position={[-12, 3.8, -22]} scale={[1.4, 1, 0.7]} material={getToonMat(c1)} />
      <mesh geometry={g1} position={[10, 4.5, -24]} scale={[1.6, 1.15, 0.7]} material={getToonMat(c1)} />
      <mesh geometry={g1} position={[-1, 2.2, -26]} scale={[1.2, 0.85, 0.6]} material={getToonMat(c1)} />
      {/* Far ridge */}
      <mesh geometry={g2} position={[-18, 6.2, -34]} scale={[1.5, 1.0, 0.6]} material={getToonMat(c2)} />
      <mesh geometry={g2} position={[3, 7.6, -36]} scale={[1.8, 1.1, 0.65]} material={getToonMat(c2)} />
      <mesh geometry={g2} position={[20, 5.2, -33]} scale={[1.3, 0.9, 0.6]} material={getToonMat(c2)} />
      {/* Horizon haze peaks */}
      <mesh geometry={g3} position={[-8, 9.0, -48]} scale={[2.2, 1.05, 0.5]} material={getToonMat(c3)} />
      <mesh geometry={g3} position={[16, 8.2, -49]} scale={[1.9, 0.95, 0.5]} material={getToonMat(c3)} />
    </group>
  );
};

/** Multi-tier stylized pine forest rendered efficiently with InstancedMesh! */
export const PineForest: React.FC<{
  positions: Array<[number, number, number, number]>; // [x, y, z, scale]
  mood: SkyMood;
  frame?: number;
  wind?: number;
}> = ({ positions, mood, frame = 0, wind = 0.04 }) => {
  const leafCol1 = mood === 'storm' ? '#3c6352' : mood === 'sunset' ? '#364d3e' : '#2e6b40';
  const leafCol2 = mood === 'storm' ? '#2d4e42' : mood === 'sunset' ? '#283b32' : '#235432';
  const trunkMat = useMemo(() => getToonMat('#5c3d28'), []);
  const m1 = useMemo(() => getToonMat(leafCol1), [leafCol1]);
  const m2 = useMemo(() => getToonMat(leafCol2), [leafCol2]);

  return (
    <group>
      {positions.map(([x, y, z, s], i) => {
        const sway = Math.sin(frame * 0.14 + i * 1.37) * wind;
        return (
          <group key={i} position={[x, y, z]} scale={[s, s, s]}>
            <mesh position={[0, 0.9, 0]} material={trunkMat}>
              <cylinderGeometry args={[0.14, 0.22, 1.8, 7]} />
            </mesh>
            <group position={[0, 1.5, 0]} rotation={[0, seededRandom(i) * 6, sway]}>
              <mesh position={[0, 0.85, 0]} material={m2}>
                <coneGeometry args={[1.15, 2.0, 8]} />
              </mesh>
              <mesh position={[0, 1.95, 0]} material={m1}>
                <coneGeometry args={[0.9, 1.8, 8]} />
              </mesh>
              <mesh position={[0, 2.9, 0]} material={m1}>
                <coneGeometry args={[0.58, 1.4, 8]} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};

/** Thick multi-branch cartoon lightning bolt slamming from storm clouds to exact target point! */
export const LightningBoltFX: React.FC<{
  target: [number, number, number];
  topY?: number;
  visible: number; // 0..1
  seed?: number;
}> = ({ target, topY = 12, visible, seed = 1 }) => {
  if (visible <= 0.05) return null;
  const segments = 9;
  const pts: Array<[number, number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const p = i / segments;
    const y = topY + (target[1] - topY) * p;
    const jitter = i === 0 || i === segments ? 0 : (seededRandom(seed * 17 + i * 31) - 0.5) * 1.75;
    pts.push([target[0] + jitter, y, target[2] + (i === segments ? 0.1 : 0.15)]);
  }

  return (
    <group>
      {pts.slice(0, -1).map((a, i) => {
        const b = pts[i + 1];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dx, dy);
        const midX = (a[0] + b[0]) / 2;
        const midY = (a[1] + b[1]) / 2;
        const ang = Math.atan2(dx, -dy);
        const w = (0.34 - i * 0.018) * (0.65 + visible * 0.65);
        return (
          <group key={i} position={[midX, midY, a[2]]} rotation={[0, 0, ang]}>
            {/* Outer cyan electric glow */}
            <mesh>
              <planeGeometry args={[w * 2.5, len + 0.18]} />
              <meshBasicMaterial color="#7dd3fc" transparent opacity={0.55 * visible} side={THREE.DoubleSide} />
            </mesh>
            {/* Bright white core */}
            <mesh position={[0, 0, 0.02]}>
              <planeGeometry args={[w, len + 0.14]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.98 * visible} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}
      {/* Small side fork branch */}
      <mesh position={[pts[3][0] + 0.72, pts[3][1] - 0.75, pts[3][2]]} rotation={[0, 0, 0.65]}>
        <planeGeometry args={[0.14, 1.85]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.85 * visible} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[pts[5][0] - 0.65, pts[5][1] - 0.55, pts[5][2]]} rotation={[0, 0, -0.72]}>
        <planeGeometry args={[0.12, 1.45]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.8 * visible} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/** Classic rolling cartoon storm clouds high overhead. */
export const StormCloudBank: React.FC<{ position?: [number, number, number]; scale?: number; dark?: number; frame?: number }> = ({
  position = [0, 7.6, -4],
  scale = 1,
  dark = 1,
  frame = 0,
}) => {
  const cTop = dark > 0.5 ? '#263347' : '#cbd5e1';
  const cBot = dark > 0.5 ? '#182130' : '#94a3b8';
  const drift = Math.sin(frame * 0.015) * 0.45;
  const puffs: Array<[number, number, number, number]> = [
    [-3.4, -0.1, 0, 1.65], [-1.7, 0.65, 0.2, 2.05], [0.2, 0.4, 0.4, 2.2],
    [2.1, 0.7, 0.1, 1.9], [3.6, -0.1, -0.1, 1.6], [-0.8, -0.5, 0.1, 1.7], [1.4, -0.45, 0.2, 1.65],
  ];
  return (
    <group position={[position[0] + drift, position[1], position[2]]} scale={[scale, scale * 0.72, scale]}>
      {puffs.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} material={getToonMat(y < 0 ? cBot : cTop)}>
          <sphereGeometry args={[r, 12, 10]} />
        </mesh>
      ))}
    </group>
  );
};

/** Detailed Fire Lookout Tower: 4 angled timber legs, X-bracing, winding stairs, catwalk, windowed cabin, pyramid roof, lightning rod! */
export const FireLookoutTower: React.FC<{
  position?: [number, number, number];
  scale?: number;
  onFire?: number;
  frame?: number;
}> = ({ position = [0, 0, 0], scale = 1, onFire = 0, frame = 0 }) => {
  const wood = useMemo(() => getWoodPlanksTex('#8c5d37', '#4a2e1a', 6), []);
  const timberMat = useMemo(() => getToonMat('#744b2d'), []);
  const braceMat = useMemo(() => getToonMat('#5d3c23'), []);
  const cabinMat = useMemo(() => getToonMat('#f3ede2', { map: wood }), [wood]);
  const roofMat = useMemo(() => getToonMat('#3c5244'), []);
  const glassMat = useMemo(() => new THREE.MeshBasicMaterial({ color: onFire > 0.2 ? '#fb923c' : '#4f86a8' }), [onFire]);
  const legGeo = useMemo(() => new THREE.BoxGeometry(0.24, 5.2, 0.24), []);
  const railGeo = useMemo(() => new THREE.BoxGeometry(3.2, 0.1, 0.1), []);

  const corners: Array<[number, number]> = [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]];

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <ContactShadow position={[0, 0, 0]} size={[4.2, 3.6]} opacity={0.55} />
      {/* 4 angled wooden support legs */}
      {corners.map(([cx, cz], idx) => (
        <mesh
          key={idx}
          geometry={legGeo}
          material={timberMat}
          position={[cx * 1.15, 2.5, cz * 1.15]}
          rotation={[cz > 0 ? -0.09 : 0.09, 0, cx > 0 ? 0.09 : -0.09]}
        />
      ))}
      {/* Horizontal platforms & X-bracing */}
      {[1.5, 3.2].map((yy) => (
        <group key={yy}>
          <mesh position={[0, yy, 1.1]} material={braceMat}><boxGeometry args={[2.5, 0.12, 0.12]} /></mesh>
          <mesh position={[0, yy, -1.1]} material={braceMat}><boxGeometry args={[2.5, 0.12, 0.12]} /></mesh>
          <mesh position={[0, yy - 0.75, 1.1]} rotation={[0, 0, 0.56]} material={braceMat}><boxGeometry args={[2.9, 0.09, 0.09]} /></mesh>
          <mesh position={[0, yy - 0.75, 1.1]} rotation={[0, 0, -0.56]} material={braceMat}><boxGeometry args={[2.9, 0.09, 0.09]} /></mesh>
        </group>
      ))}
      {/* Catwalk deck + railings */}
      <mesh position={[0, 4.95, 0]} material={timberMat}><boxGeometry args={[3.4, 0.22, 3.4]} /></mesh>
      <mesh geometry={railGeo} position={[0, 5.75, 1.62]} material={braceMat} />
      <mesh geometry={railGeo} position={[0, 5.75, -1.62]} material={braceMat} />
      <mesh position={[1.62, 5.75, 0]} rotation={[0, Math.PI / 2, 0]} geometry={railGeo} material={braceMat} />
      <mesh position={[-1.62, 5.75, 0]} rotation={[0, Math.PI / 2, 0]} geometry={railGeo} material={braceMat} />
      {[-1.55, -0.52, 0.52, 1.55].map((px) => (
        <React.Fragment key={px}>
          <mesh position={[px, 5.38, 1.62]} material={braceMat}><boxGeometry args={[0.1, 0.85, 0.1]} /></mesh>
          <mesh position={[px, 5.38, -1.62]} material={braceMat}><boxGeometry args={[0.1, 0.85, 0.1]} /></mesh>
        </React.Fragment>
      ))}
      {/* Cabin walls + windows on all 4 sides */}
      <OutlineMesh
        geometry={useMemo(() => new THREE.BoxGeometry(2.3, 2.0, 2.3), [])}
        material={cabinMat}
        position={[0, 6.02, 0]}
        outlineScale={1.032}
      />
      {/* Glass wrap band + sky glare stripes + crisp mullions */}
      <mesh position={[0, 6.26, 0]} material={glassMat}><boxGeometry args={[2.36, 0.82, 2.36]} /></mesh>
      <mesh position={[-0.45, 6.32, 1.195]} rotation={[0, 0, -0.45]}><planeGeometry args={[0.16, 0.72]} /><meshBasicMaterial color="#cdeafe" transparent opacity={0.55} /></mesh>
      <mesh position={[0.45, 6.24, 1.195]} rotation={[0, 0, -0.45]}><planeGeometry args={[0.12, 0.62]} /><meshBasicMaterial color="#cdeafe" transparent opacity={0.45} /></mesh>
      {/* Window mullions */}
      {[-0.65, 0.65].map((mx) => (
        <mesh key={mx} position={[mx, 6.26, 1.19]} material={braceMat}><boxGeometry args={[0.08, 0.9, 0.06]} /></mesh>
      ))}
      {/* Map table silhouette inside cabin */}
      <mesh position={[0, 5.55, 0.2]} material={timberMat}><boxGeometry args={[1.1, 0.6, 0.65]} /></mesh>
      {/* Pyramid shingled roof + lightning rod finial! */}
      <mesh position={[0, 7.62, 0]} rotation={[0, Math.PI / 4, 0]} material={roofMat}>
        <coneGeometry args={[2.28, 1.45, 4]} />
      </mesh>
      <mesh position={[0, 8.65, 0]} material={getToonMat('#cbd5e1')}>
        <cylinderGeometry args={[0.035, 0.06, 1.15, 8]} />
      </mesh>
      <mesh position={[0, 9.25, 0]} material={getToonMat('#facc15')}>
        <sphereGeometry args={[0.09, 8, 8]} />
      </mesh>
      {/* Winding staircase hint along side */}
      {[0, 1, 2, 3, 4, 5, 6].map((st) => (
        <mesh key={st} position={[1.55, 0.65 + st * 0.68, -1.0 + st * 0.34]} material={braceMat}>
          <boxGeometry args={[0.72, 0.1, 0.34]} />
        </mesh>
      ))}
      {/* Cartoon fire burst when struck */}
      {onFire > 0.1 && (
        <group position={[0.45, 7.35, 0.85]}>
          {[0, 1, 2].map((fi) => {
            const p = Math.sin(frame * 0.4 + fi * 1.9) * 0.14;
            return (
              <mesh key={fi} position={[fi * 0.45 - 0.45, p, 0]} scale={[onFire, onFire * (1.1 + p * 0.8), onFire]}>
                <coneGeometry args={[0.42 - fi * 0.06, 1.25, 7]} />
                <meshBasicMaterial color={fi === 1 ? '#fde047' : '#f97316'} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};

/** Detailed Vintage 1969 Green Park Ranger Pickup Truck with modeled wheels, chrome bumper, headlights, mirrors, open window! */
export const VintageRangerTruck: React.FC<{
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  wheelSpin?: number;
  hitFlash?: number;
}> = ({ position = [0, 0, 0], rotationY = 0, scale = 1, wheelSpin = 0, hitFlash = 0 }) => {
  const bodyMat = useMemo(() => getToonMat(hitFlash > 0.3 ? '#e0f2fe' : '#3d724e'), [hitFlash]);
  const cabRoofMat = useMemo(() => getToonMat('#dce4dc'), []);
  const chromeMat = useMemo(() => getToonMat('#d6dce3'), []);
  const tireMat = useMemo(() => getToonMat('#1f222d'), []);
  const rimMat = useMemo(() => getToonMat('#cbd5e1'), []);
  const glassMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#9bd2ea', transparent: true, opacity: 0.58 }), []);
  const headMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fef08a' }), []);
  const bodyGeo = useMemo(() => new THREE.BoxGeometry(2.15, 0.85, 4.6), []);
  const cabGeo = useMemo(() => new THREE.BoxGeometry(1.98, 1.05, 1.75), []);

  const wheels: Array<[number, number]> = [[-1.08, 1.38], [1.08, 1.38], [-1.08, -1.32], [1.08, -1.32]];

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <ContactShadow position={[0, 0, 0]} size={[2.9, 5.4]} opacity={0.68} />
      {/* Main lower chassis / hood / truck bed */}
      <OutlineMesh geometry={bodyGeo} material={bodyMat} position={[0, 0.96, 0]} outlineScale={1.03} />
      {/* Hollow bed floor + tailgate rim */}
      <mesh position={[0, 1.39, -1.15]} material={getToonMat('#29382e')}><boxGeometry args={[1.85, 0.08, 2.15]} /></mesh>
      {/* Cab + cream vintage roof */}
      <OutlineMesh geometry={cabGeo} material={bodyMat} position={[0, 1.82, 0.52]} outlineScale={1.032} />
      <mesh position={[0, 2.38, 0.52]} material={cabRoofMat}><boxGeometry args={[2.06, 0.14, 1.85]} /></mesh>
      {/* Windshield + wipers + glare stripe + side window frames */}
      <mesh position={[0, 1.88, 1.42]} material={glassMat}><boxGeometry args={[1.76, 0.72, 0.06]} /></mesh>
      <mesh position={[-0.35, 1.88, 1.46]} rotation={[0, 0, -0.38]}><planeGeometry args={[0.18, 0.64]} /><meshBasicMaterial color="#e0f2fe" transparent opacity={0.5} /></mesh>
      <mesh position={[-0.42, 1.62, 1.47]} rotation={[0, 0, 0.45]} material={tireMat}><boxGeometry args={[0.55, 0.04, 0.03]} /></mesh>
      <mesh position={[0.32, 1.62, 1.47]} rotation={[0, 0, 0.45]} material={tireMat}><boxGeometry args={[0.55, 0.04, 0.03]} /></mesh>
      <mesh position={[1.0, 1.88, 0.52]} material={glassMat}><boxGeometry args={[0.04, 0.62, 1.25]} /></mesh>
      {/* Horizontal vintage grille slats + amber turn signals */}
      <mesh position={[0, 1.09, 2.37]} material={tireMat}><boxGeometry args={[1.12, 0.05, 0.04]} /></mesh>
      <mesh position={[0, 0.99, 2.37]} material={tireMat}><boxGeometry args={[1.12, 0.05, 0.04]} /></mesh>
      <mesh position={[0, 0.89, 2.37]} material={tireMat}><boxGeometry args={[1.12, 0.05, 0.04]} /></mesh>
      <mesh position={[-0.78, 0.76, 2.34]} material={getToonMat('#fb923c')}><boxGeometry args={[0.24, 0.1, 0.06]} /></mesh>
      <mesh position={[0.78, 0.76, 2.34]} material={getToonMat('#fb923c')}><boxGeometry args={[0.24, 0.1, 0.06]} /></mesh>
      {/* Side mirrors */}
      <mesh position={[1.18, 1.78, 1.1]} material={chromeMat}><boxGeometry args={[0.28, 0.22, 0.08]} /></mesh>
      <mesh position={[-1.18, 1.78, 1.1]} material={chromeMat}><boxGeometry args={[0.28, 0.22, 0.08]} /></mesh>
      {/* Chrome front & rear bumpers + grille + headlights */}
      <mesh position={[0, 0.56, 2.36]} material={chromeMat}><boxGeometry args={[2.28, 0.24, 0.2]} /></mesh>
      <mesh position={[0, 0.56, -2.36]} material={chromeMat}><boxGeometry args={[2.28, 0.24, 0.2]} /></mesh>
      <mesh position={[0, 1.0, 2.32]} material={chromeMat}><boxGeometry args={[1.28, 0.36, 0.08]} /></mesh>
      <mesh position={[-0.78, 1.02, 2.33]} material={headMat} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.17, 0.08, 12]} /></mesh>
      <mesh position={[0.78, 1.02, 2.33]} material={headMat} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.17, 0.17, 0.08, 12]} /></mesh>
      {/* Yellow ranger door emblem + roof beacon */}
      <mesh position={[1.09, 1.06, 0.52]} material={getToonMat('#facc15')} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.24, 12]} /></mesh>
      <mesh position={[0, 2.55, 0.52]} material={getToonMat('#fbbf24')}><cylinderGeometry args={[0.13, 0.17, 0.2, 10]} /></mesh>
      {/* Water bucket riding in truck bed */}
      <mesh position={[-0.45, 1.68, -1.25]} material={getToonMat('#cbd5e1')}><cylinderGeometry args={[0.24, 0.18, 0.48, 12]} /></mesh>
      <mesh position={[-0.45, 1.91, -1.25]} material={getToonMat('#38bdf8')}><cylinderGeometry args={[0.21, 0.21, 0.04, 12]} /></mesh>
      {/* 4 Modeled Wheels */}
      {wheels.map(([wx, wz], i) => (
        <group key={i} position={[wx, 0.5, wz]} rotation={[wheelSpin, 0, Math.PI / 2]}>
          <mesh material={tireMat}><cylinderGeometry args={[0.5, 0.5, 0.34, 16]} /></mesh>
          <mesh material={rimMat} position={[0, wx > 0 ? 0.18 : -0.18, 0]}><cylinderGeometry args={[0.26, 0.26, 0.05, 12]} /></mesh>
        </group>
      ))}
    </group>
  );
};

// Shared pine forest layouts (seeded, deterministic)
const RIDGE_PINES: Array<[number, number, number, number]> = [
  [-6.2, 0, -5.5, 1.15], [-4.5, 0, -7.2, 1.35], [-2.2, 0, -9.0, 1.0], [2.4, 0, -8.5, 1.25],
  [5.2, 0, -6.2, 1.3], [7.2, 0, -4.5, 1.0], [-7.8, 0, -2.5, 0.95], [6.8, 0, -1.2, 1.05],
];

/** ENV 1: Mountain Ridge + Lookout Tower (Shots 01, 02, 14) */
export const LookoutRidgeEnv: React.FC<{ mood: SkyMood; frame: number; flash?: number; showTower?: boolean; towerOnFire?: number; towerPos?: [number, number, number] }> = ({
  mood, frame, flash = 0, showTower = true, towerOnFire = 0, towerPos = [0, 0, -4.2],
}) => {
  const groundTex = useMemo(() => getGrassGroundTex(mood === 'storm' ? 'storm' : 'sunny'), [mood]);
  return (
    <group>
      <StoryLighting mood={mood} flash={flash} />
      <MountainRidges mood={mood} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} material={getToonMat('#ffffff', { map: groundTex })}>
        <circleGeometry args={[32, 32]} />
      </mesh>
      {/* Rocky cliff lip near foreground ridge */}
      <mesh position={[-3.2, -0.3, 1.6]} material={getToonMat(mood === 'storm' ? '#4a5568' : '#7a756d')} rotation={[0.1, 0.4, 0]}>
        <dodecahedronGeometry args={[1.1, 0]} />
      </mesh>
      <mesh position={[3.6, -0.25, 1.2]} material={getToonMat(mood === 'storm' ? '#424d5e' : '#726c64')} rotation={[0.2, 1.1, 0]}>
        <dodecahedronGeometry args={[0.95, 0]} />
      </mesh>
      <PineForest positions={RIDGE_PINES} mood={mood} frame={frame} wind={mood === 'storm' ? 0.14 : 0.03} />
      {showTower && <FireLookoutTower position={towerPos} scale={0.78} onFire={towerOnFire} frame={frame} />}
      {mood === 'storm' && <StormCloudBank position={[0, 8.2, -3]} scale={1.15} dark={1} frame={frame} />}
      <FloatingMotes frame={frame} mode={mood === 'storm' ? 'rain' : 'dust'} count={mood === 'storm' ? 54 : 26} />
    </group>
  );
};

/** ENV 2: Mountain Road with Guardrails, Road Sign & Vintage Ranger Truck (Shot 04) */
export const MountainRoadEnv: React.FC<{ mood: SkyMood; frame: number; flash?: number; truckPos?: [number, number, number]; truckWheelSpin?: number; truckHit?: number }> = ({
  mood, frame, flash = 0, truckPos = [0, 0, -0.6], truckWheelSpin = 0, truckHit = 0,
}) => {
  const roadTex = useMemo(() => getAsphaltRoadTex(), []);
  const grassTex = useMemo(() => getGrassGroundTex(mood === 'storm' ? 'storm' : 'sunny'), [mood]);
  return (
    <group>
      <StoryLighting mood={mood} flash={flash} />
      <MountainRidges mood={mood} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -4]} material={getToonMat('#ffffff', { map: grassTex })}>
        <planeGeometry args={[52, 56]} />
      </mesh>
      {/* Asphalt road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -6]} material={getToonMat('#ffffff', { map: roadTex })}>
        <planeGeometry args={[6.4, 48]} />
      </mesh>
      {/* Guardrails along right shoulder */}
      {[-12, -8, -4, 0, 4, 8].map((gz) => (
        <mesh key={gz} position={[3.45, 0.45, gz]} material={getToonMat('#6b7280')}>
          <boxGeometry args={[0.16, 0.9, 0.16]} />
        </mesh>
      ))}
      <mesh position={[3.45, 0.68, -2]} material={getToonMat('#cbd5e1')}><boxGeometry args={[0.12, 0.24, 24]} /></mesh>
      {/* Rocky cliff face left */}
      <mesh position={[-6.8, 2.2, -5]} material={getToonMat(mood === 'storm' ? '#475569' : '#85776b')} scale={[1.8, 2.4, 5]}>
        <dodecahedronGeometry args={[1.8, 0]} />
      </mesh>
      {/* Yellow diamond warning sign */}
      <mesh position={[3.9, 1.15, -3.5]} material={getToonMat('#475569')}><cylinderGeometry args={[0.06, 0.06, 2.3, 6]} /></mesh>
      <mesh position={[3.9, 2.35, -3.45]} rotation={[0, 0, Math.PI / 4]} material={getToonMat('#facc15')}>
        <boxGeometry args={[0.78, 0.78, 0.08]} />
      </mesh>
      <PineForest positions={[[-4.8, 0, -10, 1.2], [5.4, 0, -11, 1.15], [6.2, 0, -5, 1.0], [-5.2, 0, 2, 0.9]]} mood={mood} frame={frame} wind={mood === 'storm' ? 0.12 : 0.04} />
      <VintageRangerTruck position={truckPos} rotationY={0.28} scale={0.95} wheelSpin={truckWheelSpin} hitFlash={truckHit} />
      {mood === 'storm' && <StormCloudBank position={[0, 8.0, -3]} scale={1.1} dark={1} frame={frame} />}
      <FloatingMotes frame={frame} mode={mood === 'storm' ? 'rain' : 'dust'} count={mood === 'storm' ? 50 : 20} />
    </group>
  );
};

/** ENV 3: Ranger Station Interior (STYLE_BIBLE depth corridor + window gobo shadows + volumetric god-rays!) */
export const RangerStationEnv: React.FC<{ mood: SkyMood; frame: number; flash?: number }> = ({ mood, frame, flash = 0 }) => {
  const floorTex = useMemo(() => getWoodPlanksTex('#8c613c', '#4a2e1a', 8), []);
  const wallTex = useMemo(() => getWoodPlanksTex('#6e5540', '#3d2c20', 6), []);
  const goboTex = useMemo(() => getWindowGoboTex(), []);
  const mapTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#e6ebd4'; ctx.fillRect(0, 0, 256, 192);
    // Contour ridge bands
    ctx.strokeStyle = 'rgba(85,120,72,0.55)'; ctx.lineWidth = 3;
    for (let r = 24; r <= 78; r += 18) {
      ctx.beginPath(); ctx.ellipse(98, 96, r * 1.15, r * 0.65, -0.25, 0, Math.PI * 2); ctx.stroke();
    }
    // Winding Shenandoah blue river
    ctx.strokeStyle = '#3b8db8'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(220, 14); ctx.bezierCurveTo(155, 62, 185, 118, 128, 178); ctx.stroke();
    // Dashed trail + red lookout X
    ctx.setLineDash([7, 7]); ctx.strokeStyle = '#b45309'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(32, 152); ctx.quadraticCurveTo(85, 120, 108, 86); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(108, 86, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#181527'; ctx.lineWidth = 2.5; ctx.stroke();
    // Tiny compass rose top-left
    ctx.fillStyle = '#181527'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('N', 20, 28);
    ctx.beginPath(); ctx.moveTo(26, 34); ctx.lineTo(20, 52); ctx.lineTo(32, 52); ctx.closePath(); ctx.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <group>
      <StoryLighting mood={mood} flash={flash} />
      {/* Plank floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={getToonMat('#ffffff', { map: floorTex })}>
        <planeGeometry args={[18, 22]} />
      </mesh>
      {/* Window-mullion gobo sunlight shadow cast diagonally across floorboards! */}
      <mesh rotation={[-Math.PI / 2, 0, 0.28]} position={[0.4, 0.015, 0.8]}>
        <planeGeometry args={[7.5, 6.2]} />
        <meshBasicMaterial map={goboTex} transparent opacity={mood === 'storm' ? 0.28 : 0.62} depthWrite={false} />
      </mesh>
      {/* Back wall (warm illustrated wood paneling — bright & legible!) */}
      <mesh position={[0, 3.6, -6.2]} material={getToonMat('#ab8e70', { map: wallTex })}>
        <planeGeometry args={[18, 8]} />
      </mesh>
      {/* Wainscot dado rail */}
      <mesh position={[0, 1.65, -6.12]} material={getToonMat('#6b4d36')}><boxGeometry args={[18, 0.16, 0.14]} /></mesh>
      {/* Side walls */}
      <mesh position={[-6.8, 3.6, 0]} rotation={[0, Math.PI / 2, 0]} material={getToonMat('#8d7258')}>
        <planeGeometry args={[18, 8]} />
      </mesh>
      <mesh position={[6.8, 3.6, 0]} rotation={[0, -Math.PI / 2, 0]} material={getToonMat('#8d7258')}>
        <planeGeometry args={[18, 8]} />
      </mesh>
      {/* Twin tall arched windows on back wall */}
      {[-2.5, 2.5].map((wx) => (
        <group key={wx} position={[wx, 3.3, -6.08]}>
          <mesh><planeGeometry args={[2.2, 3.4]} /><meshBasicMaterial color={mood === 'storm' ? (flash > 0.3 ? '#e0f2fe' : '#6c89aa') : '#d4edfc'} /></mesh>
          <mesh position={[0, 0, 0.04]} material={getToonMat('#593f2b')}><boxGeometry args={[0.1, 3.45, 0.08]} /></mesh>
          <mesh position={[0, 0.3, 0.04]} material={getToonMat('#593f2b')}><boxGeometry args={[2.25, 0.1, 0.08]} /></mesh>
          <mesh position={[0, -0.7, 0.04]} material={getToonMat('#593f2b')}><boxGeometry args={[2.25, 0.1, 0.08]} /></mesh>
        </group>
      ))}
      {/* Framed Shenandoah Park Map with illustrated contour & river CanvasTexture */}
      <mesh position={[0, 3.4, -6.04]} material={getToonMat('#46301f')}><boxGeometry args={[1.95, 1.55, 0.1]} /></mesh>
      <mesh position={[0, 3.4, -5.97]}><planeGeometry args={[1.72, 1.32]} /><meshBasicMaterial map={mapTex} /></mesh>
      {/* Overhead warm hanging pendant lamp + soft glow halo */}
      <mesh position={[0, 5.7, -1.8]} material={getToonMat('#262233')}><cylinderGeometry args={[0.04, 0.04, 1.6, 8]} /></mesh>
      <mesh position={[0, 4.85, -1.8]} material={getToonMat('#465249')}><coneGeometry args={[0.7, 0.36, 12]} /></mesh>
      <mesh position={[0, 4.65, -1.8]}><sphereGeometry args={[0.24, 10, 10]} /><meshBasicMaterial color="#fef08a" /></mesh>
      {/* Ranger oak desk foreground/midground */}
      <OutlineMesh
        geometry={useMemo(() => new THREE.BoxGeometry(3.6, 0.16, 1.25), [])}
        material={getToonMat('#9a6840')}
        position={[0, 1.15, -2.55]}
        outlineScale={1.03}
      />
      <mesh position={[-1.55, 0.56, -2.55]} material={getToonMat('#6b4426')}><boxGeometry args={[0.22, 1.12, 1.05]} /></mesh>
      <mesh position={[1.55, 0.56, -2.55]} material={getToonMat('#6b4426')}><boxGeometry args={[0.22, 1.12, 1.05]} /></mesh>
      {/* Diagonal volumetric light shafts matching STYLE_BIBLE */}
      <VolumetricBeam position={[-1.4, 3.2, -3.2]} rotation={[0, 0, -0.38]} size={[4.2, 9.5]} opacity={mood === 'storm' ? 0.22 : 0.48} colorRgb={mood === 'storm' ? '180,210,255' : '255,232,180'} />
      <FloatingMotes frame={frame} mode="dust" count={28} bounds={[8, 5.5, 6]} center={[0, 2.2, -2]} />
    </group>
  );
};

/** ENV 4: Mountain Overlook Parking Lot (Shot 09 — matches uploaded WAV "The fifth hit him in a parking lot") */
export const ParkingLotEnv: React.FC<{ mood: SkyMood; frame: number; flash?: number }> = ({ mood, frame, flash = 0 }) => {
  const lotTex = useMemo(() => getParkingLotTex(), []);
  return (
    <group>
      <StoryLighting mood={mood} flash={flash} />
      <MountainRidges mood={mood} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} material={getToonMat('#ffffff', { map: lotTex })}>
        <planeGeometry args={[22, 18]} />
      </mesh>
      {/* Concrete wheel stops */}
      {[-3.2, 0, 3.2].map((wx) => (
        <mesh key={wx} position={[wx, 0.12, -3.8]} material={getToonMat('#cbd5e1')}>
          <boxGeometry args={[1.6, 0.24, 0.35]} />
        </mesh>
      ))}
      {/* Wooden overlook fence & kiosk */}
      <mesh position={[0, 0.85, -5.8]} material={getToonMat('#735133')}><boxGeometry args={[18, 0.14, 0.14]} /></mesh>
      {[-6, -3, 0, 3, 6].map((fx) => (
        <mesh key={fx} position={[fx, 0.5, -5.8]} material={getToonMat('#5c3e26')}><boxGeometry args={[0.18, 1.0, 0.18]} /></mesh>
      ))}
      <VintageRangerTruck position={[-2.1, 0, -1.8]} rotationY={0.42} scale={0.86} />
      <PineForest positions={[[-6.4, 0, -7.8, 1.2], [5.8, 0, -7.2, 1.25], [7.5, 0, -4.5, 1.0]]} mood={mood} frame={frame} wind={0.14} />
      <StormCloudBank position={[0, 8.0, -3]} scale={1.15} dark={1} frame={frame} />
      <FloatingMotes frame={frame} mode="rain" count={52} />
    </group>
  );
};

/** ENV 5: Freshwater Mountain Fishing Pool (Shots 10 & 12) */
export const FishingPoolEnv: React.FC<{ mood: SkyMood; frame: number; flash?: number }> = ({ mood, frame, flash = 0 }) => {
  const grassTex = useMemo(() => getGrassGroundTex(mood === 'storm' ? 'storm' : 'sunny'), [mood]);
  const waterTex = useMemo(() => getWaterPondTex(), []);
  return (
    <group>
      <StoryLighting mood={mood} flash={flash} />
      <MountainRidges mood={mood} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} material={getToonMat('#ffffff', { map: grassTex })}>
        <planeGeometry args={[48, 48]} />
      </mesh>
      {/* Pond oval */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.03, -2.5]} material={getToonMat('#ffffff', { map: waterTex })}>
        <circleGeometry args={[5.2, 28]} />
      </mesh>
      {/* Animated ripple ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.2, 0.05, -2.1]}>
        <ringGeometry args={[0.3 + ((frame * 0.03) % 1.4), 0.38 + ((frame * 0.03) % 1.4), 24]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.65 * (1 - ((frame * 0.03) % 1.4) / 1.4)} />
      </mesh>
      {/* Wooden pier plank bank + mossy boulders */}
      <OutlineMesh
        geometry={useMemo(() => new THREE.BoxGeometry(2.6, 0.24, 3.2), [])}
        material={getToonMat('#8d5f39')}
        position={[-1.9, 0.14, 0.85]}
        outlineScale={1.03}
      />
      <mesh position={[3.8, 0.42, -1.8]} material={getToonMat('#6b7280')} scale={[1.3, 0.75, 1.0]}>
        <dodecahedronGeometry args={[0.9, 0]} />
      </mesh>
      <mesh position={[-4.2, 0.35, -3.6]} material={getToonMat('#5d6573')} scale={[1.1, 0.65, 1.2]}>
        <dodecahedronGeometry args={[0.85, 0]} />
      </mesh>
      {/* Reeds */}
      {[-3.4, -3.0, 3.2, 3.5].map((rx, i) => (
        <mesh key={i} position={[rx, 0.55, -0.5 + i * 0.3]} material={getToonMat('#3f6212')}>
          <cylinderGeometry args={[0.04, 0.06, 1.15, 6]} />
        </mesh>
      ))}
      <PineForest positions={[[-6.2, 0, -9.2, 1.3], [-2.5, 0, -10.5, 1.2], [2.8, 0, -9.8, 1.25], [6.4, 0, -8.2, 1.15]]} mood={mood} frame={frame} wind={mood === 'storm' ? 0.12 : 0.03} />
      {mood === 'storm' && <StormCloudBank position={[0, 8.0, -3]} scale={1.1} dark={1} frame={frame} />}
      <FloatingMotes frame={frame} mode={mood === 'storm' ? 'rain' : 'dust'} count={mood === 'storm' ? 46 : 22} />
    </group>
  );
};

/** ENV 6: Dirt Forest Trail + Bear Clearing (Shot 11) */
export const ForestTrailEnv: React.FC<{ mood: SkyMood; frame: number; flash?: number }> = ({ mood, frame, flash = 0 }) => {
  const grassTex = useMemo(() => getGrassGroundTex('forest'), []);
  const trailTex = useMemo(() => getDirtTrailTex(), []);
  return (
    <group>
      <StoryLighting mood={mood} flash={flash} />
      <MountainRidges mood={mood} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} material={getToonMat('#ffffff', { map: grassTex })}>
        <planeGeometry args={[48, 48]} />
      </mesh>
      {/* Textured winding dirt path */}
      <mesh rotation={[-Math.PI / 2, 0, 0.08]} position={[0, 0.02, -1]} material={getToonMat('#ffffff', { map: trailTex })}>
        <planeGeometry args={[3.9, 24]} />
      </mesh>
      {/* Fallen mossy log */}
      <mesh position={[3.2, 0.34, -2.5]} rotation={[0, 0.35, Math.PI / 2]} material={getToonMat('#6b4426')}>
        <cylinderGeometry args={[0.32, 0.36, 2.8, 10]} />
      </mesh>
      {/* Wooden trail marker sign */}
      <mesh position={[-2.4, 0.9, -2.6]} material={getToonMat('#5c3c22')}><boxGeometry args={[0.16, 1.85, 0.16]} /></mesh>
      <mesh position={[-2.2, 1.55, -2.52]} material={getToonMat('#b38754')}><boxGeometry args={[1.25, 0.38, 0.08]} /></mesh>
      <PineForest
        positions={[[-4.4, 0, -4.5, 1.25], [-5.2, 0, -0.5, 1.15], [4.6, 0, -5.2, 1.3], [5.4, 0, -1.2, 1.1], [-2.5, 0, -8.5, 1.35], [2.4, 0, -9.2, 1.2]]}
        mood={mood}
        frame={frame}
        wind={mood === 'storm' ? 0.12 : 0.03}
      />
      <VolumetricBeam position={[-1.6, 3.6, -2.4]} rotation={[0, 0, -0.35]} size={[3.8, 9.5]} opacity={0.34} colorRgb={mood === 'storm' ? '160,200,255' : '255,238,185'} />
      <FloatingMotes frame={frame} mode={mood === 'storm' ? 'rain' : 'dust'} count={36} />
    </group>
  );
};

/** ENV 7: Educational Storm-Country Diagram Cutaway (Shot 08 — deep teal STYLE_BIBLE insert void!) */
export const StormDiagramEnv: React.FC<{ frame: number }> = ({ frame }) => {
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.22);
  return (
    <group>
      <color attach="background" args={['#132e3d']} />
      <hemisphereLight args={['#a5f3fc', '#0f2936', 1.15]} />
      <directionalLight position={[4, 8, 8]} color="#e0f2fe" intensity={1.6} />
      {/* Layered mountain cross-section diagram */}
      <mesh position={[0, -0.8, -1.5]} scale={[1.8, 0.95, 1]}>
        <coneGeometry args={[4.6, 4.4, 5]} />
        <meshToonMaterial color="#275366" />
      </mesh>
      <mesh position={[-3.2, -1.3, -1.8]} scale={[1.2, 0.75, 1]}>
        <coneGeometry args={[3.4, 3.4, 5]} />
        <meshToonMaterial color="#1f4454" />
      </mesh>
      <mesh position={[3.3, -1.2, -1.7]} scale={[1.25, 0.78, 1]}>
        <coneGeometry args={[3.3, 3.5, 5]} />
        <meshToonMaterial color="#1f4454" />
      </mesh>
      {/* Metal lookout tower silhouette on peak + glowing electric attraction rings */}
      <FireLookoutTower position={[0, 1.0, -1.2]} scale={0.34} />
      <mesh position={[0, 4.2, -1.0]}>
        <ringGeometry args={[0.45 + pulse * 0.4, 0.55 + pulse * 0.4, 24]} />
        <meshBasicMaterial color="#fde047" transparent opacity={0.78 - pulse * 0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* Animated step-leader electric bolt tracing straight to tallest ridge point! */}
      <LightningBoltFX target={[0, 3.9, -1.0]} topY={7.2} visible={0.45 + 0.55 * pulse} seed={Math.floor(frame / 4)} />
      {/* Storm cloud icon top */}
      <StormCloudBank position={[0, 7.2, -1.4]} scale={0.85} dark={1} frame={frame} />
      <FloatingMotes frame={frame} mode="dust" count={24} bounds={[9, 7, 3]} center={[0, 2.5, -1]} />
    </group>
  );
};
