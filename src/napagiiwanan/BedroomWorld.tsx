// BedroomWorld: ONE sparse, quiet bedroom at night. Few, large, purposeful props only
// (bed, lamp, window+moon, small desk, clock, calendar, peeling paint patch).
// Warm lamp vs cool moonlight; dawn hint grows at the window near the end. No clutter,
// nothing near frame edges. Flat stickmen live inside this dimensional set.

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ContactShadow, getToonMat, getWoodPlanksTex } from '../engine/ToonEnvironment';

type V3 = [number, number, number];

function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const Box: React.FC<{
  pos: V3; size: V3; color: string; rot?: V3; emissive?: string; emissiveIntensity?: number; map?: THREE.Texture;
}> = ({ pos, size, color, rot, emissive, emissiveIntensity, map }) => (
  <mesh position={pos} rotation={rot} material={getToonMat(color, { emissive, emissiveIntensity, map })}>
    <boxGeometry args={size} />
  </mesh>
);

const Cyl: React.FC<{
  pos: V3; r: number; h: number; color: string; rot?: V3; emissive?: string; emissiveIntensity?: number;
}> = ({ pos, r, h, color, rot, emissive, emissiveIntensity }) => (
  <mesh position={pos} rotation={rot} material={getToonMat(color, { emissive, emissiveIntensity })}>
    <cylinderGeometry args={[r, r, h, 20]} />
  </mesh>
);

export const BedroomWorld: React.FC<{
  frame: number;
  /** 0 = deep night, 1 = dawn hint */
  dawn: number;
  /** lamp warmth 0..1 */
  lamp: number;
  /** phone glow intensity 0..1, positioned at hero hands */
  phoneGlow: number;
  phoneGlowPos: V3;
}> = ({ frame, dawn, lamp, phoneGlow, phoneGlowPos }) => {
  const floorTex = useMemo(() => getWoodPlanksTex('#4a3428', '#2c1e16', 7), []);
  const blanketTex = useMemo(() => canvasTex(256, 256, (ctx) => {
    ctx.fillStyle = '#33506e'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 5; i++) ctx.fillRect(0, i * 56 + 8, 256, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 5; i++) ctx.fillRect(0, i * 56 + 34, 256, 6);
  }), []);
  const calendarTex = useMemo(() => canvasTex(200, 260, (ctx) => {
    ctx.fillStyle = '#e8e2d4'; ctx.fillRect(0, 0, 200, 260);
    ctx.fillStyle = '#b3402f'; ctx.fillRect(0, 0, 200, 52);
    ctx.fillStyle = '#5a5348';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      ctx.beginPath(); ctx.arc(24 + c * 26, 86 + r * 34, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#b3402f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(24 + 3 * 26, 86 + 2 * 34, 13, 0, Math.PI * 2); ctx.stroke();
  }), []);

  const moonY = 3.05 - dawn * 0.55;
  const flicker = 1 + Math.sin(frame * 0.11) * 0.015;

  return (
    <>
      {/* ---- lighting: cool moon key + warm lamp practical + phone glow ---- */}
      <ambientLight intensity={0.32 + dawn * 0.22} color="#8fa3c8" />
      <directionalLight position={[-3.5, 4.5, 3]} intensity={0.55 + dawn * 0.7} color={dawn > 0.5 ? '#ffd9a8' : '#a9c2e8'} />
      <pointLight position={[1.06, 1.72, -0.55]} intensity={7.5 * lamp * flicker} distance={6.5} color="#ffb35c" />
      {phoneGlow > 0.02 && (
        <pointLight position={phoneGlowPos} intensity={2.6 * phoneGlow} distance={2.6} color="#bcd8ff" />
      )}

      {/* ---- room shell (kept well inside frame) ---- */}
      <mesh position={[0, -0.02, 0.4]} rotation={[-Math.PI / 2, 0, 0]} material={getToonMat('#8a6a52', { map: floorTex })}>
        <planeGeometry args={[7.5, 6]} />
      </mesh>
      <Box pos={[0, 2.15, -1.85]} size={[7.5, 4.4, 0.18]} color="#3d4457" />
      <Box pos={[0, 0.09, -1.72]} size={[7.5, 0.18, 0.06]} color="#2b3040" />

      {/* ---- window with moon + dawn (left) ---- */}
      <group position={[-1.28, 2.62, -1.72]}>
        <Box pos={[0, 0, -0.03]} size={[1.06, 1.5, 0.06]} color={dawn > 0.4 ? '#5d6f96' : '#16233d'} emissive={dawn > 0.4 ? '#8a6a4a' : '#0d1830'} emissiveIntensity={0.55 + dawn * 0.8} />
        <mesh position={[0.22, moonY - 2.62, 0.02]}>
          <circleGeometry args={[0.17, 24]} />
          <meshBasicMaterial color="#f2ead2" transparent opacity={1 - dawn * 0.75} />
        </mesh>
        {[[ -0.32, 0.5], [-0.12, 0.18], [0.38, -0.34], [-0.38, -0.5]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 0.02]}>
            <circleGeometry args={[0.022, 8]} />
            <meshBasicMaterial color="#dfe9ff" transparent opacity={(0.65 + Math.sin(frame * 0.07 + i * 2.1) * 0.3) * (1 - dawn)} />
          </mesh>
        ))}
        <Box pos={[0, 0.78, 0.03]} size={[1.18, 0.09, 0.1]} color="#5a4230" />
        <Box pos={[0, -0.78, 0.03]} size={[1.18, 0.09, 0.1]} color="#5a4230" />
        <Box pos={[-0.56, 0, 0.03]} size={[0.09, 1.62, 0.1]} color="#5a4230" />
        <Box pos={[0.56, 0, 0.03]} size={[0.09, 1.62, 0.1]} color="#5a4230" />
        <Box pos={[0, 0, 0.03]} size={[0.055, 1.5, 0.07]} color="#5a4230" />
        <Box pos={[0, 0, 0.03]} size={[1.06, 0.055, 0.07]} color="#5a4230" />
        {/* curtain, gently swaying */}
        <Box pos={[-0.44, 0.18, 0.1]} size={[0.3, 1.32, 0.04]} color="#6e4a5a" rot={[0, 0, Math.sin(frame * 0.02) * 0.02]} />
      </group>

      {/* ---- wall clock (right, ticking second hand) ---- */}
      <group position={[0.84, 3.06, -1.7]}>
        <Cyl pos={[0, 0, 0]} r={0.27} h={0.06} color="#e8e2d4" rot={[Math.PI / 2, 0, 0]} />
        <Cyl pos={[0, 0, -0.02]} r={0.3} h={0.045} color="#2b3040" rot={[Math.PI / 2, 0, 0]} />
        <Box pos={[0.05, 0.07, 0.045]} size={[0.035, 0.17, 0.02]} color="#2b3040" rot={[0, 0, -0.6]} />
        <Box pos={[-0.06, 0.03, 0.045]} size={[0.03, 0.13, 0.02]} color="#2b3040" rot={[0, 0, 1.15]} />
        <Box
          pos={[Math.sin(frame * (Math.PI * 2 / 1800)) * 0.09, Math.cos(frame * (Math.PI * 2 / 1800)) * 0.09, 0.05]}
          size={[0.016, 0.2, 0.015]} color="#b3402f"
          rot={[0, 0, -frame * (Math.PI * 2 / 1800)]}
        />
      </group>

      {/* calendar + peeling paint patch (the "same room" details) */}
      <mesh position={[0.3, 2.95, -1.74]} material={getToonMat('#ffffff', { map: calendarTex })}>
        <planeGeometry args={[0.42, 0.55]} />
      </mesh>
      <mesh position={[-0.28, 3.32, -1.74]} rotation={[0, 0, 0.4]}>
        <circleGeometry args={[0.13, 9]} />
        <meshBasicMaterial color="#4c5468" />
      </mesh>
      <mesh position={[-0.16, 3.2, -1.73]} rotation={[0, 0, -0.3]}>
        <circleGeometry args={[0.07, 8]} />
        <meshBasicMaterial color="#454e62" />
      </mesh>

      {/* ---- bed (center-left, hero sits on its edge) ---- */}
      <group position={[-0.42, 0, -0.55]}>
        <ContactShadow position={[0, 0.012, 0.25]} size={[2.7, 1.5]} opacity={0.5} />
        <Box pos={[0, 0.34, 0]} size={[2.35, 0.34, 1.25]} color="#5a4230" />
        <Box pos={[0, 0.58, 0]} size={[2.28, 0.2, 1.18]} color="#cfc8ba" />
        <mesh position={[0.18, 0.7, 0.02]} material={getToonMat('#ffffff', { map: blanketTex })}>
          <boxGeometry args={[1.85, 0.09, 1.2]} />
        </mesh>
        <Box pos={[-0.92, 0.76, 0]} size={[0.52, 0.16, 0.78]} color="#e8e2d4" rot={[0, 0, 0.05]} />
        <Box pos={[-1.22, 0.72, 0]} size={[0.12, 1.45, 1.25]} color="#4a3428" />
        <Box pos={[1.22, 0.42, 0]} size={[0.12, 0.85, 1.25]} color="#4a3428" />
      </group>

      {/* ---- small desk + lamp (right) ---- */}
      <group position={[0.98, 0, -0.6]}>
        <ContactShadow position={[0, 0.012, 0.1]} size={[1.1, 0.8]} opacity={0.45} />
        <Box pos={[0, 0.82, 0]} size={[0.92, 0.08, 0.62]} color="#5a4230" />
        <Box pos={[-0.4, 0.4, 0.24]} size={[0.08, 0.8, 0.08]} color="#4a3428" />
        <Box pos={[0.4, 0.4, 0.24]} size={[0.08, 0.8, 0.08]} color="#4a3428" />
        <Box pos={[-0.4, 0.4, -0.24]} size={[0.08, 0.8, 0.08]} color="#4a3428" />
        <Box pos={[0.4, 0.4, -0.24]} size={[0.08, 0.8, 0.08]} color="#4a3428" />
        {/* lamp */}
        <Cyl pos={[0.08, 0.9, -0.05]} r={0.13} h={0.05} color="#2b3040" />
        <Cyl pos={[0.08, 1.22, -0.05]} r={0.028} h={0.62} color="#2b3040" />
        <mesh position={[0.08, 1.62, -0.05]} material={getToonMat('#f2c078', { emissive: '#ff9d45', emissiveIntensity: 0.85 * lamp })}>
          <coneGeometry args={[0.27, 0.34, 22, 1, true]} />
        </mesh>
        <mesh position={[0.08, 1.52, -0.05]}>
          <sphereGeometry args={[0.075, 14, 10]} />
          <meshBasicMaterial color="#ffe3b0" transparent opacity={0.35 + lamp * 0.65} />
        </mesh>
        {/* one mug on the desk, nothing else */}
        <Cyl pos={[-0.28, 0.93, 0.12]} r={0.07} h={0.14} color="#7d8aa5" />
      </group>
    </>
  );
};

/** Phone prop with glowing screen; screenColor changes per post. */
export const PhoneProp: React.FC<{
  pos: V3; rot?: V3; scale?: number; screen: string; glow?: number;
}> = ({ pos, rot = [-0.35, 0, 0], scale = 1, screen, glow = 1 }) => (
  <group position={pos} rotation={rot} scale={scale}>
    <Box pos={[0, 0, 0]} size={[0.3, 0.58, 0.045]} color="#14141c" />
    <mesh position={[0, 0, 0.026]}>
      <planeGeometry args={[0.26, 0.52]} />
      <meshBasicMaterial color={screen} transparent opacity={0.35 + glow * 0.65} />
    </mesh>
    <mesh position={[0, 0.2, 0.03]}>
      <circleGeometry args={[0.028, 10]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85 * glow} />
    </mesh>
  </group>
);

/** Floating like-heart. */
export const HeartProp: React.FC<{ pos: V3; scale?: number; opacity?: number }> = ({ pos, scale = 1, opacity = 1 }) => (
  <group position={pos} scale={scale}>
    <mesh position={[-0.055, 0.045, 0]}>
      <sphereGeometry args={[0.075, 14, 10]} />
      <meshBasicMaterial color="#ff4d6d" transparent opacity={opacity} />
    </mesh>
    <mesh position={[0.055, 0.045, 0]}>
      <sphereGeometry args={[0.075, 14, 10]} />
      <meshBasicMaterial color="#ff4d6d" transparent opacity={opacity} />
    </mesh>
    <mesh position={[0, -0.05, 0]} rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[0.13, 0.13, 0.05]} />
      <meshBasicMaterial color="#ff4d6d" transparent opacity={opacity} />
    </mesh>
  </group>
);

/** Coin / bill / wallet props for the counting beat. */
export const CoinProp: React.FC<{ pos: V3; rot?: V3 }> = ({ pos, rot }) => (
  <Cyl pos={pos} r={0.055} h={0.018} color="#e8b84b" rot={rot} emissive="#a87b1e" emissiveIntensity={0.25} />
);

export const WalletProp: React.FC<{ pos: V3; rot?: V3; open?: number }> = ({ pos, rot, open = 0 }) => (
  <group position={pos} rotation={rot}>
    <Box pos={[0, 0, 0]} size={[0.32, 0.23, 0.06]} color="#6e4a2f" />
    <Box pos={[0, 0.02 + open * 0.08, 0.04]} size={[0.27, 0.18, 0.03]} color="#8a5f3a" rot={[-open * 0.7, 0, 0]} />
    <Box pos={[0.02, 0.08 + open * 0.11, 0.03]} size={[0.23, 0.13, 0.015]} color="#a8c8a0" rot={[0, 0, 0.06]} />
  </group>
);

/** Mini props for vignette panels. */
export const DiplomaProp: React.FC<{ pos: V3; rot?: V3 }> = ({ pos, rot }) => (
  <group position={pos} rotation={rot}>
    <Cyl pos={[0, 0, 0]} r={0.045} h={0.38} color="#f2ead2" rot={[0, 0, Math.PI / 2.4]} />
    <Cyl pos={[0, 0, 0.01]} r={0.052} h={0.07} color="#b3402f" rot={[0, 0, Math.PI / 2.4]} />
  </group>
);

export const GradCapProp: React.FC<{ pos: V3; rot?: V3 }> = ({ pos, rot }) => (
  <group position={pos} rotation={rot}>
    <Box pos={[0, 0, 0]} size={[0.52, 0.045, 0.52]} color="#22242e" rot={[0, Math.PI / 4, 0]} />
    <Cyl pos={[0, -0.07, 0]} r={0.16} h={0.12} color="#2e3140" />
    <Cyl pos={[0.24, -0.1, 0.24]} r={0.02} h={0.24} color="#e8b84b" />
  </group>
);

export const MotorProp: React.FC<{ pos: V3; lean?: number; wheelSpin?: number }> = ({ pos, lean = 0, wheelSpin = 0 }) => (
  <group position={pos} rotation={[0, 0, lean]}>
    <mesh position={[-0.42, 0.24, 0]} rotation={[0, 0, wheelSpin]}>
      <torusGeometry args={[0.24, 0.07, 10, 22]} />
      <meshBasicMaterial color="#22242e" />
    </mesh>
    <mesh position={[0.46, 0.24, 0]} rotation={[0, 0, wheelSpin]}>
      <torusGeometry args={[0.24, 0.07, 10, 22]} />
      <meshBasicMaterial color="#22242e" />
    </mesh>
    <Box pos={[0.02, 0.52, 0]} size={[0.85, 0.2, 0.16]} color="#c63d3d" rot={[0, 0, 0.1]} />
    <Box pos={[-0.18, 0.68, 0]} size={[0.5, 0.1, 0.18]} color="#22242e" />
    <Box pos={[0.44, 0.72, 0]} size={[0.09, 0.5, 0.09]} color="#8a8f9c" rot={[0, 0, -0.35]} />
    <Box pos={[0.56, 0.94, 0]} size={[0.34, 0.06, 0.06]} color="#22242e" />
    <mesh position={[0.52, 0.66, 0.1]}>
      <circleGeometry args={[0.09, 14]} />
      <meshBasicMaterial color="#ffe9a8" />
    </mesh>
  </group>
);

export const HouseProp: React.FC<{ pos: V3; scale?: number }> = ({ pos, scale = 1 }) => (
  <group position={pos} scale={scale}>
    <Box pos={[0, 0.42, 0]} size={[0.95, 0.85, 0.5]} color="#e8dcc4" />
    <mesh position={[0, 1.08, 0]} rotation={[0, Math.PI / 4, 0]} material={getToonMat('#a63d3d')}>
      <coneGeometry args={[0.82, 0.55, 4]} />
    </mesh>
    <Box pos={[0, 0.3, 0.27]} size={[0.26, 0.6, 0.05]} color="#6e4a2f" />
    <Box pos={[-0.28, 0.58, 0.27]} size={[0.24, 0.24, 0.05]} color="#ffe9a8" emissive="#e8b84b" emissiveIntensity={0.5} />
    <Box pos={[0.28, 0.58, 0.27]} size={[0.24, 0.24, 0.05]} color="#ffe9a8" emissive="#e8b84b" emissiveIntensity={0.5} />
  </group>
);

export const BillsProp: React.FC<{ pos: V3; flutter?: number }> = ({ pos, flutter = 0 }) => (
  <group position={pos}>
    {[0, 1, 2].map((i) => (
      <Box
        key={i}
        pos={[(i - 1) * 0.16, i * 0.05 + Math.sin(flutter + i * 2) * 0.02, i * 0.03]}
        size={[0.44, 0.58, 0.015]}
        color={i === 1 ? '#e8e2d4' : '#ddd5c2'}
        rot={[0, 0, (i - 1) * 0.22 + Math.sin(flutter * 1.3 + i) * 0.05]}
      />
    ))}
    <Box pos={[0, 0.12, 0.09]} size={[0.3, 0.07, 0.02]} color="#b3402f" rot={[0, 0, -0.1]} />
  </group>
);
