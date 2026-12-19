// HarborWorld: ONE persistent cel-shaded 1628 Stockholm harbor set.
// Sparse by design (Marco correction): sky, calm water, one dock, distant shore,
// and the hero warship. MeshToonMaterial + inverted-hull ink outlines (#181527)
// on hero props, EdgesGeometry lines on flat surfaces. No clutter, no overflow.

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getToonMat } from '../engine/ToonEnvironment';
import { clamp01, lerp } from '../engine/motionMath';

type V3 = [number, number, number];
const INK = '#181527';

const Box: React.FC<{ pos: V3; size: V3; color: string; rot?: V3; outline?: boolean }> = ({ pos, size, color, rot, outline }) => (
  <group position={pos} rotation={rot}>
    {outline && (
      <mesh scale={[1.045, 1.045, 1.045]}>
        <boxGeometry args={size} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
    )}
    <mesh material={getToonMat(color)}>
      <boxGeometry args={size} />
    </mesh>
    <lineSegments>
      <edgesGeometry args={[new THREE.BoxGeometry(...size)]} />
      <lineBasicMaterial color={INK} transparent opacity={0.35} />
    </lineSegments>
  </group>
);

const Cyl: React.FC<{
  pos: V3; r: number; h: number; color: string; rot?: V3; r2?: number; outline?: boolean;
}> = ({ pos, r, h, color, rot, r2, outline }) => (
  <group position={pos} rotation={rot}>
    {outline && (
      <mesh scale={[1.09, 1.03, 1.09]}>
        <cylinderGeometry args={[r2 ?? r, r, h, 18]} />
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
    )}
    <mesh material={getToonMat(color)}>
      <cylinderGeometry args={[r2 ?? r, r, h, 18]} />
    </mesh>
  </group>
);

function hullGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // side profile: bow left, tall stern castle right, deck at y=0, keel y=-0.78
  s.moveTo(-1.42, -0.08);
  s.quadraticCurveTo(-1.5, -0.42, -1.18, -0.66);
  s.quadraticCurveTo(-0.6, -0.84, 0.1, -0.8);
  s.quadraticCurveTo(0.85, -0.76, 1.12, -0.5);
  s.lineTo(1.24, 0.34);          // stern castle rises
  s.lineTo(0.86, 0.4);
  s.lineTo(0.78, 0.06);
  s.lineTo(-1.05, 0.02);
  s.quadraticCurveTo(-1.34, 0.02, -1.42, -0.08);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.52, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  g.translate(0, 0, -0.26);
  return g;
}

const Cannon: React.FC<{ pos: V3; scale?: number; recoil?: number }> = ({ pos, scale = 1, recoil = 0 }) => (
  <group position={[pos[0], pos[1], pos[2] - recoil * 0.16]} scale={scale}>
    <Cyl pos={[0, 0, 0.1]} r={0.052} r2={0.04} h={0.34} color="#8a6a34" rot={[Math.PI / 2, 0, 0]} outline />
    <mesh position={[0, 0, 0.28]} material={getToonMat('#6e5527')}>
      <torusGeometry args={[0.045, 0.016, 8, 16]} />
    </mesh>
    <mesh position={[0, 0, 0.29]}>
      <circleGeometry args={[0.034, 14]} />
      <meshBasicMaterial color="#14101f" />
    </mesh>
  </group>
);

export interface ShipState {
  roll: number;          // radians, + tips toward viewer's right/down
  sinkY: number;         // extra downward offset
  extraCannons: number;  // 0..1 top-deck cannons added
  sailOpen: number;      // 0 furled .. 1 unfurled
  supports: number;      // 1 dry-dock supports visible .. 0 launched
  flagFlutter: number;   // 0..1 breeze strength
  smoke: number;         // 0..1 salute smoke
  muzzle: number;        // 0..1 muzzle flash
  streams: number;       // 0..1 water pouring into gun ports
  cannonFill: number;    // 0..1 how many gun-port cannons packed in
  goldGlow: number;      // 0..1 sparkle emphasis
}

export const Ship: React.FC<{
  frame: number; state: ShipState; children?: React.ReactNode;
}> = ({ frame, state, children }) => {
  const hull = useMemo(hullGeometry, []);
  const st = state;
  const flagWave = Math.sin(frame * (0.14 + st.flagFlutter * 0.35)) * (0.08 + st.flagFlutter * 0.3);
  const portXs = [-1.02, -0.62, -0.22, 0.18, 0.58, 0.94];
  const rows = [-0.3, -0.56];
  return (
    <group position={[0, 1.02 + st.sinkY, 0]} rotation={[0, 0, st.roll]} scale={0.84}>
      {/* dry-dock supports (fade out at launch by scaling down) */}
      {st.supports > 0.02 && (
        <>
          <Box pos={[0, -1.24, 0]} size={[2.9, 0.12, 0.85]} color="#6d5136" outline />
          {[-0.9, -0.3, 0.35, 0.95].map((x, i) => (
            <Box key={i} pos={[x, -0.98, 0]} size={[0.15, 0.55 * st.supports, 0.45]} color="#5a4230" rot={[0, 0, (i % 2 ? 1 : -1) * 0.14]} />
          ))}
        </>
      )}
      {/* water contact shadow under hull */}
      <mesh position={[0, -1.18, 0.25]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.32, 1]}>
        <circleGeometry args={[1.45, 28]} />
        <meshBasicMaterial color="#1d4257" transparent opacity={0.4} />
      </mesh>

      {/* hull with inverted-hull ink outline */}
      <mesh geometry={hull} scale={[1.025, 1.035, 1.06]}>
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
      <mesh geometry={hull} material={getToonMat('#6e4a2f')} />
      {/* hull stripes */}
      <Box pos={[-0.08, -0.16, 0.315]} size={[2.3, 0.09, 0.02]} color="#31517d" />
      <Box pos={[-0.08, -0.44, 0.315]} size={[2.15, 0.07, 0.02]} color="#a33b2e" />
      {/* deck + rail */}
      <Box pos={[-0.12, 0.045, 0]} size={[2.15, 0.07, 0.56]} color="#8a6844" outline />
      <Box pos={[-0.12, 0.24, 0.3]} size={[2.15, 0.045, 0.045]} color="#5a4230" />
      {[-1.1, -0.6, -0.1, 0.4, 0.85].map((x, i) => (
        <Box key={i} pos={[x, 0.14, 0.3]} size={[0.045, 0.2, 0.045]} color="#5a4230" />
      ))}
      {/* stern castle windows + gold carvings */}
      {[0.92, 1.08].map((x, i) => (
        <Box key={i} pos={[x, 0.18, 0.32]} size={[0.11, 0.16, 0.02]} color="#ffe9a8" />
      ))}
      {[[1.18, 0.42], [1.02, 0.5], [0.86, 0.44], [1.26, 0.2]].map(([x, y], i) => (
        <group key={i} position={[x, y, 0.3]}>
          <mesh scale={1 + st.goldGlow * 0.12 * Math.sin(frame * 0.3 + i * 1.7)} material={getToonMat('#e8b93e', { emissive: '#8a6a10', emissiveIntensity: 0.35 + st.goldGlow * 0.8 })}>
            <sphereGeometry args={[0.075, 14, 12]} />
          </mesh>
          <mesh scale={1.16}>
            <sphereGeometry args={[0.075, 14, 12]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
        </group>
      ))}
      {/* gold sparkles while polishing / reveal */}
      {st.goldGlow > 0.05 && [0, 1, 2, 3, 4].map((i) => {
        const p = ((frame * 0.03 + i / 5) % 1);
        return (
          <mesh key={i} position={[0.8 + (i % 3) * 0.24, 0.35 + p * 0.55, 0.42]} rotation={[0, 0, frame * 0.08 + i]}>
            <planeGeometry args={[0.05 + p * 0.05, 0.05 + p * 0.05]} />
            <meshBasicMaterial color="#ffe9a8" transparent opacity={st.goldGlow * (1 - p)} />
          </mesh>
        );
      })}

      {/* gun ports + bronze cannons (packed in over time) */}
      {rows.map((y, r) => portXs.map((x, i) => {
        const idx = r * portXs.length + i;
        const filled = clamp01(st.cannonFill * 12 - idx);
        return (
          <group key={`${r}-${i}`}>
            <Box pos={[x, y, 0.315]} size={[0.17, 0.17, 0.02]} color="#241a12" />
            {filled > 0.02 && (
              <Cannon pos={[x, y, 0.3]} scale={0.4 + filled * 0.6} recoil={r === 0 && i === 2 ? st.muzzle : 0} />
            )}
          </group>
        );
      }))}

      {/* extra top-deck cannons demanded by the king */}
      {[-0.85, -0.35, 0.15, 0.62].map((x, i) => {
        const p = clamp01(st.extraCannons * 4 - i);
        if (p <= 0.02) return null;
        const drop = (1 - p) * 0.85;
        return (
          <group key={i}>
            <Cannon pos={[x, 0.16 + drop, 0.18]} scale={0.9} />
            {p < 1 && <Cyl pos={[x, 0.75 + drop / 2, 0.18]} r={0.012} h={1.1} color="#3a2c1c" />}
          </group>
        );
      })}

      {/* masts, yards, sails, rigging */}
      {[[-0.62, 1.95], [0.08, 2.35], [0.72, 1.7]].map(([x, h], i) => (
        <group key={i} position={[x, 0, -0.05]}>
          <Cyl pos={[0, h / 2, 0]} r={0.035} r2={0.022} h={h} color="#5a4230" outline />
          {[0.62, 0.85].map((f, j) => (
            <group key={j} position={[0, h * f, 0]}>
              <Cyl pos={[0, 0, 0]} r={0.02} h={0.78 - j * 0.16} color="#5a4230" rot={[0, 0, Math.PI / 2]} />
              {/* sail: furled roll -> unfurled cloth with breeze belly */}
              <mesh position={[0, -0.03 - st.sailOpen * (0.2 - j * 0.04), 0.015 + st.flagFlutter * 0.05]} scale={[1.04, 1.1, 1]}>
                <planeGeometry args={[0.7 - j * 0.14, 0.07 + st.sailOpen * (0.42 - j * 0.08)]} />
                <meshBasicMaterial color={INK} side={THREE.DoubleSide} />
              </mesh>
              <mesh
                position={[0, -0.03 - st.sailOpen * (0.2 - j * 0.04), 0.03 + st.flagFlutter * 0.05]}
                rotation={[st.flagFlutter * 0.12 * Math.sin(frame * 0.2 + i + j), 0, Math.sin(frame * 0.05 + i) * 0.02]}
                material={getToonMat('#f2ead8', { side: THREE.DoubleSide })}
              >
                <planeGeometry args={[0.7 - j * 0.14, 0.07 + st.sailOpen * (0.42 - j * 0.08), 6, 1]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* rigging lines */}
      {[[-1.3, 0.05, -0.62, 1.9], [1.15, 0.4, 0.72, 1.65], [-0.62, 1.9, 0.08, 2.3]].map(([x1, y1, x2, y2], i) => {
        const len = Math.hypot(x2 - x1, y2 - y1);
        const ang = Math.atan2(y2 - y1, x2 - x1);
        return <Cyl key={i} pos={[(x1 + x2) / 2, (y1 + y2) / 2, -0.05]} r={0.008} h={len} color="#2c2218" rot={[0, 0, ang - Math.PI / 2]} />;
      })}
      {/* Swedish flag on main mast */}
      <group position={[0.08, 2.38, -0.05]} rotation={[0, flagWave, flagWave * 0.4]}>
        <mesh position={[0.17, -0.09, 0]} material={getToonMat('#2e5aa8', { side: THREE.DoubleSide })}>
          <planeGeometry args={[0.34, 0.2]} />
        </mesh>
        <mesh position={[0.11, -0.09, 0.005]}>
          <planeGeometry args={[0.06, 0.2]} />
          <meshBasicMaterial color="#f4c542" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.17, -0.09, 0.005]}>
          <planeGeometry args={[0.34, 0.055]} />
          <meshBasicMaterial color="#f4c542" side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* muzzle flash + salute smoke */}
      {st.muzzle > 0.03 && (
        <mesh position={[-0.22, -0.3, 0.95]} scale={0.45 + st.muzzle * 0.7}>
          <sphereGeometry args={[0.16, 12, 10]} />
          <meshBasicMaterial color="#ffd94d" transparent opacity={st.muzzle * 0.95} />
        </mesh>
      )}
      {st.smoke > 0.03 && [0, 1, 2, 3, 4, 5].map((i) => {
        const p = clamp01(st.smoke * 1.4 - i * 0.14);
        if (p <= 0) return null;
        return (
          <mesh key={i} position={[-0.22 + Math.sin(i * 2.1 + frame * 0.02) * 0.16 * p, -0.28 + p * (0.35 + i * 0.1), 0.75 + p * 0.5]} scale={0.8 + p * 2.3}>
            <sphereGeometry args={[0.14, 12, 10]} />
            <meshBasicMaterial color="#e8e4da" transparent opacity={0.7 * (1 - p * 0.65)} />
          </mesh>
        );
      })}

      {/* water streams pouring INTO lower gun ports */}
      {st.streams > 0.03 && portXs.map((x, i) => {
        const p = clamp01(st.streams * 6 - i * 0.7);
        if (p <= 0) return null;
        const wob = Math.sin(frame * 0.5 + i * 1.9) * 0.02;
        return (
          <group key={i}>
            <mesh position={[x + wob, -0.56, 0.72]} rotation={[Math.PI / 2.25, 0, 0]}>
              <cylinderGeometry args={[0.07 * p, 0.11 * p, 0.95, 10]} />
              <meshBasicMaterial color="#7fc4e8" transparent opacity={0.8} />
            </mesh>
            <mesh position={[x, -0.56, 0.36]} scale={0.7 + p * 0.6 + Math.sin(frame * 0.4 + i) * 0.08}>
              <sphereGeometry args={[0.09, 10, 8]} />
              <meshBasicMaterial color="#eaf6ff" transparent opacity={0.85} />
            </mesh>
          </group>
        );
      })}

      {children}
    </group>
  );
};

export const HarborWorld: React.FC<{ frame: number; dusk: number }> = ({ frame, dusk }) => {
  const skyTex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#7fb2dd'); g.addColorStop(0.55, '#bcd9ef'); g.addColorStop(1, '#f2e3c2');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const waveOff = (frame * 0.006) % 0.55;
  return (
    <>
      <ambientLight intensity={0.75 - dusk * 0.2} color="#cfe0f2" />
      <directionalLight position={[-3.5, 5, 4]} intensity={1.15 - dusk * 0.35} color="#ffe3b0" />
      <hemisphereLight args={['#bcd9ef', '#3d5a66', 0.5]} />

      {/* sky + sun + two clouds (sparse) */}
      <mesh position={[0, 2.4, -4.5]}>
        <planeGeometry args={[14, 9]} />
        <meshBasicMaterial map={skyTex} />
      </mesh>
      <mesh position={[-1.55, 3.55, -4.2]}>
        <circleGeometry args={[0.34, 24]} />
        <meshBasicMaterial color="#ffd94d" />
      </mesh>
      {[[-0.9, 3.7, 1], [1.25, 3.95, 0.8]].map(([x, y, s], i) => (
        <group key={i} position={[x + Math.sin(frame * 0.004 + i * 2) * 0.12, y, -4.1]} scale={s}>
          {[[0, 0, 0.34], [0.34, -0.05, 0.26], [-0.34, -0.06, 0.24]].map(([cx, cy, r], j) => (
            <mesh key={j} position={[cx, cy, 0]}>
              <sphereGeometry args={[r, 14, 10]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.92} />
            </mesh>
          ))}
        </group>
      ))}

      {/* distant shore hills + tiny castle silhouette */}
      <mesh position={[-2.2, 0.32, -3.4]} material={getToonMat('#6d8a6a')}>
        <sphereGeometry args={[1.5, 18, 12]} />
      </mesh>
      <mesh position={[2.4, 0.2, -3.6]} material={getToonMat('#7d9a76')}>
        <sphereGeometry args={[1.7, 18, 12]} />
      </mesh>
      <group position={[1.72, 0.78, -3.3]}>
        <Box pos={[0, 0, 0]} size={[0.34, 0.42, 0.2]} color="#c9b8a0" />
        <Cyl pos={[-0.22, 0.08, 0]} r={0.09} h={0.58} color="#b8a488" />
        <Cyl pos={[0.22, 0.08, 0]} r={0.09} h={0.58} color="#b8a488" />
        <mesh position={[0, 0.34, 0]} material={getToonMat('#8a4a3a')}>
          <coneGeometry args={[0.3, 0.24, 4]} />
        </mesh>
      </group>

      {/* calm harbor water */}
      <mesh position={[0, -0.02, 0.6]} rotation={[-Math.PI / 2, 0, 0]} material={getToonMat('#3f7d9c')}>
        <planeGeometry args={[14, 7]} />
      </mesh>
      <mesh position={[0, 0.16, -1.6]}>
        <planeGeometry args={[14, 0.36]} />
        <meshBasicMaterial color="#4d8dab" />
      </mesh>
      {/* gentle wave lines */}
      {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((i) => {
        const x = -1.9 + i * 0.95 + ((r % 2) * 0.4) + waveOff * (r % 2 ? 1 : -1);
        return (
          <mesh key={`${r}-${i}`} position={[x, 0.02 + r * 0.012, 0.55 + r * 0.42]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.42, 0.035]} />
            <meshBasicMaterial color="#bfe0f0" transparent opacity={0.5} />
          </mesh>
        );
      }))}

      {/* foreground dock (crowd stage) */}
      <group position={[0, 0.04, 1.55]}>
        <Box pos={[0, 0, 0]} size={[3.4, 0.14, 0.85]} color="#7a5a3c" outline />
        {[-1.4, -0.5, 0.5, 1.4].map((x, i) => (
          <Box key={i} pos={[x, -0.32, 0.25]} size={[0.13, 0.55, 0.13]} color="#5a4230" />
        ))}
        {/* two barrels + rope coil, purposeful props only */}
        <Cyl pos={[-1.42, 0.26, -0.12]} r={0.17} h={0.4} color="#8a6844" outline />
        <Cyl pos={[1.45, 0.26, -0.1]} r={0.17} h={0.4} color="#7a5a3c" outline />
        <mesh position={[1.12, 0.1, 0.18]} rotation={[Math.PI / 2, 0, 0]} material={getToonMat('#c9b083')}>
          <torusGeometry args={[0.15, 0.045, 8, 20]} />
        </mesh>
      </group>
    </>
  );
};

/** Floating hat + barrel for the final still-water beat. */
export const FloatingDebris: React.FC<{ frame: number; amount: number }> = ({ frame, amount }) => {
  if (amount <= 0.02) return null;
  const bob = Math.sin(frame * 0.06) * 0.03;
  return (
    <group>
      <group position={[-0.55, 0.06 + bob, 0.85]} rotation={[0.2, 0, Math.sin(frame * 0.05) * 0.14]} scale={amount}>
        <mesh material={getToonMat('#f2ead8')}>
          <sphereGeometry args={[0.14, 14, 10]} />
        </mesh>
        <mesh position={[0, -0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.15, 0.035, 8, 20]} />
          <meshBasicMaterial color="#f2ead8" />
        </mesh>
      </group>
      <group position={[0.72, 0.02 - bob, 0.95]} rotation={[Math.PI / 2.2, 0, 0.4]} scale={amount}>
        <Cyl pos={[0, 0, 0]} r={0.16} h={0.38} color="#8a6844" outline />
      </group>
      {[0, 1, 2].map((i) => {
        const p = ((frame * 0.012 + i / 3) % 1);
        return (
          <mesh key={i} position={[0, 0.03, 0.8]} rotation={[-Math.PI / 2, 0, 0]} scale={0.5 + p * 2.4}>
            <ringGeometry args={[0.42, 0.47, 32]} />
            <meshBasicMaterial color="#d8eef8" transparent opacity={amount * 0.55 * (1 - p)} />
          </mesh>
        );
      })}
      {/* rising bubbles near sinking hull */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const p = ((frame * 0.02 + i / 6) % 1);
        return (
          <mesh key={`b${i}`} position={[-0.7 + (i % 3) * 0.55 + Math.sin(frame * 0.2 + i) * 0.04, -0.15 + p * 0.3, 0.6]}>
            <sphereGeometry args={[0.025 + p * 0.03, 8, 8]} />
            <meshBasicMaterial color="#eaf6ff" transparent opacity={amount * 0.8 * (1 - p)} />
          </mesh>
        );
      })}
    </group>
  );
};

export { lerp as _lerp };
