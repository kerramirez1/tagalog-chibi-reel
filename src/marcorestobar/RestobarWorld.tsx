// RestobarWorld: one persistent textured 3D Filipino restobar set (RicksClips-style:
// flat illustrated stickmen inside a detailed cel-shaded 3D world, camera always travelling).
// Neon signage, karaoke stage, string lights, bar counter, sizzling sisig, birthday cake,
// beer bucket, door + window, spotlight cone, confetti bursts, contact shadows. No watermark.

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { ContactShadow, FloatingMotes, getToonMat, getWoodPlanksTex } from '../engine/ToonEnvironment';
import { seededRandom } from '../engine/motionMath';

const INK = '#181527';

function canvasTex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function neonSignTex(): THREE.CanvasTexture {
  return canvasTex(1024, 300, (ctx) => {
    ctx.fillStyle = '#1d1428';
    ctx.fillRect(0, 0, 1024, 300);
    ctx.strokeStyle = '#ff5d8f';
    ctx.lineWidth = 10;
    ctx.shadowColor = '#ff5d8f';
    ctx.shadowBlur = 34;
    ctx.beginPath(); ctx.roundRect(26, 26, 972, 248, 42); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9e8';
    ctx.shadowColor = '#ff2e7e';
    ctx.shadowBlur = 42;
    ctx.font = '900 118px "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText('RESTO BAR', 512, 152);
    ctx.fillStyle = '#c9f4ff';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 30;
    ctx.font = '900 58px "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText('★ KARAOKE ★', 512, 238);
  });
}

function karaokeScreenTex(): THREE.CanvasTexture {
  return canvasTex(512, 640, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#123a6e'); g.addColorStop(1, '#3b1d5e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 640);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 42; i++) {
      ctx.beginPath();
      ctx.arc(seededRandom(i * 3 + 1) * 512, seededRandom(i * 7 + 2) * 640, 2 + seededRandom(i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe135';
    ctx.font = '900 74px "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText('MY WAY', 256, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 40px Arial, sans-serif';
    ctx.fillText('♪ ♪ ♪', 256, 340);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 34px Arial, sans-serif';
    ctx.fillText('NOW SINGING', 256, 440);
  });
}

function wallTex(): THREE.CanvasTexture {
  return canvasTex(512, 512, (ctx) => {
    ctx.fillStyle = '#4a2c33';
    ctx.fillRect(0, 0, 512, 512);
    // brick courses
    for (let row = 0; row < 12; row++) {
      const y = row * 44;
      ctx.fillStyle = row % 2 ? '#55353c' : '#4f3038';
      ctx.fillRect(0, y, 512, 40);
      ctx.fillStyle = 'rgba(20,12,16,0.55)';
      ctx.fillRect(0, y + 40, 512, 4);
      for (let col = 0; col < 4; col++) {
        const x = ((col + (row % 2) * 0.5) * 128) % 512;
        ctx.fillRect(x, y, 4, 40);
      }
    }
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, 'rgba(255,190,120,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  });
}

function floorTex(): THREE.CanvasTexture {
  return canvasTex(512, 512, (ctx) => {
    ctx.fillStyle = '#2c1e24';
    ctx.fillRect(0, 0, 512, 512);
    const tile = 128;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#36262e' : '#2e2029';
      ctx.fillRect(x * tile + 3, y * tile + 3, tile - 6, tile - 6);
      ctx.fillStyle = 'rgba(255,205,150,0.07)';
      ctx.beginPath(); ctx.ellipse(x * tile + 64, y * tile + 46, 44, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function menuBoardTex(): THREE.CanvasTexture {
  return canvasTex(384, 512, (ctx) => {
    ctx.fillStyle = '#20242c'; ctx.fillRect(0, 0, 384, 512);
    ctx.strokeStyle = '#c9a25e'; ctx.lineWidth = 10; ctx.strokeRect(12, 12, 360, 488);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = '900 52px "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText('PULUTAN', 192, 86);
    ctx.font = '700 38px Arial, sans-serif';
    ctx.fillStyle = '#f5f0e6';
    const items = ['SISIG ★', 'CRISPY PATA', 'CHICHARON', 'TOKWA\'T BABOY', 'INIHAW', 'BEER BUCKET'];
    items.forEach((s, i) => ctx.fillText(s, 192, 168 + i * 56));
  });
}

const Box: React.FC<{
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
  rot?: [number, number, number];
  emissive?: string;
  emissiveIntensity?: number;
  map?: THREE.Texture;
}> = ({ pos, size, color, rot, emissive, emissiveIntensity, map }) => (
  <mesh position={pos} rotation={rot} material={getToonMat(color, { emissive, emissiveIntensity, map })}>
    <boxGeometry args={size} />
  </mesh>
);

const Cyl: React.FC<{
  pos: [number, number, number];
  r: [number, number, number];
  color: string;
  rot?: [number, number, number];
  emissive?: string;
  emissiveIntensity?: number;
}> = ({ pos, r, color, rot, emissive, emissiveIntensity }) => (
  <mesh position={pos} rotation={rot} material={getToonMat(color, { emissive, emissiveIntensity })}>
    <cylinderGeometry args={[r[0], r[1], r[2], 20]} />
  </mesh>
);

export const BeerBottle: React.FC<{ pos: [number, number, number]; scale?: number; rotZ?: number }> = ({ pos, scale = 1, rotZ = 0 }) => (
  <group position={pos} scale={[scale, scale, scale]} rotation={[0, 0, rotZ]}>
    <Cyl pos={[0, 0.16, 0]} r={[0.055, 0.06, 0.32]} color="#7a4a16" emissive="#3a2005" emissiveIntensity={0.5} />
    <Cyl pos={[0, 0.38, 0]} r={[0.02, 0.045, 0.14]} color="#7a4a16" />
    <Cyl pos={[0, 0.46, 0]} r={[0.024, 0.024, 0.03]} color="#f4c542" emissive="#f4c542" emissiveIntensity={0.35} />
    <Box pos={[0, 0.16, 0.058]} size={[0.075, 0.13, 0.008]} color="#f6ead2" />
    <Box pos={[0, 0.19, 0.064]} size={[0.075, 0.035, 0.006]} color="#c63d3d" />
  </group>
);

export const BeerBucket: React.FC<{ pos: [number, number, number]; scale?: number }> = ({ pos, scale = 1 }) => (
  <group position={pos} scale={[scale, scale, scale]}>
    <Cyl pos={[0, 0.22, 0]} r={[0.34, 0.27, 0.44]} color="#9fb4c4" emissive="#33424f" emissiveIntensity={0.35} />
    <Cyl pos={[0, 0.45, 0]} r={[0.35, 0.35, 0.05]} color="#d7e6f2" />
    {/* ice */}
    {[[-0.14, 0.5, 0.05], [0.1, 0.52, -0.08], [0.02, 0.5, 0.14], [-0.05, 0.53, -0.14]].map((p, i) => (
      <Box key={i} pos={p as [number, number, number]} size={[0.11, 0.07, 0.11]} color="#eaf6ff" rot={[0.3 * i, 0.5 * i, 0.2]} emissive="#bfe3ff" emissiveIntensity={0.4} />
    ))}
    <BeerBottle pos={[-0.16, 0.42, 0.02]} rotZ={0.16} />
    <BeerBottle pos={[0.02, 0.46, -0.1]} rotZ={-0.06} />
    <BeerBottle pos={[0.18, 0.42, 0.08]} rotZ={-0.2} />
    <BeerBottle pos={[-0.02, 0.44, 0.16]} rotZ={0.08} />
    <Box pos={[0, 0.22, 0.31]} size={[0.34, 0.16, 0.01]} color="#c63d3d" />
  </group>
);

export const SisigPlate: React.FC<{ pos: [number, number, number]; frame: number; scale?: number }> = ({ pos, frame, scale = 1 }) => (
  <group position={pos} scale={[scale, scale, scale]}>
    <Cyl pos={[0, 0.035, 0]} r={[0.34, 0.28, 0.07]} color="#2b2b30" />
    <Cyl pos={[0, 0.075, 0]} r={[0.3, 0.3, 0.025]} color="#8a5a2e" />
    {/* sisig bits + egg + calamansi + chili */}
    {Array.from({ length: 16 }).map((_, i) => {
      const a = seededRandom(i * 3.1) * Math.PI * 2;
      const r = seededRandom(i * 7.7) * 0.22;
      return (
        <Box key={i} pos={[Math.cos(a) * r, 0.1, Math.sin(a) * r]} size={[0.055, 0.03, 0.045]}
          color={i % 3 === 0 ? '#a86a34' : i % 3 === 1 ? '#7c4a20' : '#c98d4b'} rot={[0, a, 0]} />
      );
    })}
    <mesh position={[0.05, 0.105, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={getToonMat('#fff6e0')}>
      <circleGeometry args={[0.11, 20]} />
    </mesh>
    <mesh position={[0.05, 0.115, 0.02]} material={getToonMat('#f59e0b', { emissive: '#b45309', emissiveIntensity: 0.4 })}>
      <sphereGeometry args={[0.045, 14, 10]} />
    </mesh>
    <mesh position={[-0.2, 0.1, 0.14]} material={getToonMat('#84cc16')}>
      <sphereGeometry args={[0.04, 12, 10]} />
    </mesh>
    <Box pos={[0.18, 0.1, -0.12]} size={[0.1, 0.025, 0.03]} color="#dc2626" rot={[0, 0.6, 0]} />
    {/* rising steam wisps */}
    {Array.from({ length: 6 }).map((_, i) => {
      const p = ((frame * 0.012 + i / 6) % 1);
      return (
        <mesh key={`s${i}`} position={[Math.sin(frame * 0.06 + i * 2.1) * 0.09, 0.16 + p * 0.55, Math.cos(i * 2.4) * 0.07]}>
          <sphereGeometry args={[0.045 + p * 0.075, 10, 8]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.34 * (1 - p)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

export const BirthdayCake: React.FC<{ pos: [number, number, number]; frame: number; scale?: number }> = ({ pos, frame, scale = 1 }) => (
  <group position={pos} scale={[scale, scale, scale]}>
    <Cyl pos={[0, 0.03, 0]} r={[0.4, 0.42, 0.06]} color="#e8eef4" />
    <Cyl pos={[0, 0.17, 0]} r={[0.34, 0.36, 0.24]} color="#7c4a2d" />
    <Cyl pos={[0, 0.3, 0]} r={[0.35, 0.35, 0.05]} color="#f9a8c9" emissive="#9d3a63" emissiveIntensity={0.25} />
    {Array.from({ length: 9 }).map((_, i) => {
      const a = (i / 9) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.27, 0.345, Math.sin(a) * 0.27]}
          material={getToonMat(['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'][i % 4])}>
          <sphereGeometry args={[0.032, 10, 8]} />
        </mesh>
      );
    })}
    {[-0.14, 0, 0.14].map((x, i) => (
      <group key={i} position={[x, 0.33, i === 1 ? -0.05 : 0.08]}>
        <Cyl pos={[0, 0.09, 0]} r={[0.018, 0.018, 0.18]} color={['#38bdf8', '#f472b6', '#facc15'][i]} />
        <mesh position={[Math.sin(frame * 0.5 + i * 2) * 0.008, 0.225, 0]}>
          <sphereGeometry args={[0.026, 10, 8]} />
          <meshBasicMaterial color="#ffd97a" transparent opacity={0.95} />
        </mesh>
        <pointLight position={[0, 0.26, 0.05]} intensity={0.55} distance={1.6} color="#ffb35c" />
      </group>
    ))}
  </group>
);

export const MicProp: React.FC<{ pos: [number, number, number]; rot?: [number, number, number]; scale?: number }> = ({ pos, rot = [0, 0, 0], scale = 1 }) => (
  <group position={pos} rotation={rot} scale={[scale, scale, scale]}>
    <Cyl pos={[0, -0.14, 0]} r={[0.032, 0.038, 0.3]} color="#23232b" />
    <Cyl pos={[0, 0.0, 0]} r={[0.045, 0.045, 0.035]} color="#f4c542" emissive="#f4c542" emissiveIntensity={0.3} />
    <mesh position={[0, 0.11, 0]} material={getToonMat('#3d4452')}>
      <sphereGeometry args={[0.085, 16, 12]} />
    </mesh>
    <mesh position={[0, 0.11, 0]}>
      <sphereGeometry args={[0.088, 10, 7]} />
      <meshBasicMaterial color="#12121a" wireframe transparent opacity={0.55} />
    </mesh>
  </group>
);

export const ChairProp: React.FC<{ pos: [number, number, number]; rotY?: number; tipped?: number }> = ({ pos, rotY = 0, tipped = 0 }) => (
  <group position={pos} rotation={[tipped, rotY, 0]}>
    <Box pos={[0, 0.55, 0]} size={[0.62, 0.08, 0.58]} color="#8a5a34" />
    <Box pos={[0, 1.02, -0.27]} size={[0.62, 0.86, 0.07]} color="#7c4f2c" />
    <Box pos={[0, 1.18, -0.23]} size={[0.5, 0.3, 0.04]} color="#a06a3c" />
    {[[-0.26, -0.24], [0.26, -0.24], [-0.26, 0.24], [0.26, 0.24]].map(([x, z], i) => (
      <Cyl key={i} pos={[x, 0.27, z]} r={[0.035, 0.035, 0.55]} color="#5e3d20" />
    ))}
  </group>
);

const TableSet: React.FC<{ pos: [number, number, number]; frame: number; main?: boolean }> = ({ pos, frame, main }) => (
  <group position={pos}>
    <Box pos={[0, 0.92, 0]} size={[main ? 3.5 : 1.7, 0.1, main ? 1.35 : 1.1]} color="#6e4525" />
    <Box pos={[0, 0.985, 0]} size={[main ? 3.56 : 1.76, 0.035, main ? 1.41 : 1.16]} color="#8a5a34" />
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
      <Box key={i} pos={[sx * (main ? 1.58 : 0.72), 0.45, sz * (main ? 0.55 : 0.42)]} size={[0.11, 0.9, 0.11]} color="#4e3018" />
    ))}
    <ContactShadow position={[0, 0.01, 0]} size={[main ? 4.1 : 2.2, 1.9]} opacity={0.55} />
    {main ? (
      <>
        <SisigPlate pos={[-0.55, 1.0, 0.05]} frame={frame} scale={1.0} />
        <BirthdayCake pos={[0.82, 1.0, -0.2]} frame={frame} scale={0.74} />
        <BeerBottle pos={[-1.45, 1.0, -0.3]} />
        <BeerBottle pos={[-1.25, 1.0, 0.32]} />
        <BeerBottle pos={[1.35, 1.0, 0.25]} />
        <BeerBottle pos={[1.55, 1.0, -0.28]} />
        <BeerBottle pos={[0.05, 1.0, 0.42]} />
        {/* pulutan plates + glasses */}
        {[[-1.05, 0.38], [1.0, 0.4], [-0.1, -0.42]].map(([x, z], i) => (
          <group key={i} position={[x, 1.0, z]}>
            <Cyl pos={[0, 0.025, 0]} r={[0.19, 0.15, 0.05]} color="#e8eef4" />
            <Cyl pos={[0, 0.055, 0]} r={[0.15, 0.15, 0.02]} color={i === 1 ? '#c98d4b' : '#9a6a34'} />
          </group>
        ))}
        {[[-0.95, -0.38], [1.15, -0.05]].map(([x, z], i) => (
          <group key={`g${i}`} position={[x, 1.0, z]}>
            <Cyl pos={[0, 0.09, 0]} r={[0.055, 0.045, 0.18]} color="#f2b63c" emissive="#92600a" emissiveIntensity={0.45} />
            <Cyl pos={[0, 0.185, 0]} r={[0.057, 0.057, 0.025]} color="#fff3d6" />
          </group>
        ))}
      </>
    ) : (
      <>
        <BeerBottle pos={[-0.45, 1.0, 0.1]} />
        <BeerBottle pos={[0.3, 1.0, -0.2]} />
        <Cyl pos={[0.05, 1.03, 0.28]} r={[0.17, 0.14, 0.05]} color="#e8eef4" />
      </>
    )}
  </group>
);

const StringLights: React.FC<{ frame: number; z: number; y: number; dim: number }> = ({ frame, z, y, dim }) => {
  const bulbs = useMemo(() => Array.from({ length: 13 }).map((_, i) => {
    const x = -4.8 + i * 0.8;
    const sag = Math.sin((i / 12) * Math.PI) * -0.42;
    return { x, y: y + sag, c: ['#ffd97a', '#ff9ec4', '#8be9ff', '#b6ff9e'][i % 4] };
  }), [y]);
  return (
    <group>
      {bulbs.map((b, i) => {
        const tw = 0.75 + 0.25 * Math.sin(frame * 0.14 + i * 1.7);
        return (
          <group key={i} position={[b.x, b.y, z]}>
            <Cyl pos={[0, 0.09, 0]} r={[0.012, 0.012, 0.18]} color={INK} />
            <mesh>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshBasicMaterial color={b.c} transparent opacity={(0.55 + 0.45 * tw) * (1 - dim * 0.55)} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.13, 10, 8]} />
              <meshBasicMaterial color={b.c} transparent opacity={0.13 * tw * (1 - dim * 0.6)} depthWrite={false} blending={THREE.AdditiveBlending} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const Confetti: React.FC<{ frame: number; bursts: number[] }> = ({ frame, bursts }) => {
  const pieces = useMemo(() => Array.from({ length: 90 }).map((_, i) => ({
    ox: (seededRandom(i * 3.3) - 0.5) * 5.4,
    oz: (seededRandom(i * 5.1) - 0.5) * 2.6,
    delay: seededRandom(i * 7.9) * 22,
    spin: 0.12 + seededRandom(i * 9.4) * 0.3,
    c: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#facc15'][i % 6],
  })), []);
  return (
    <group>
      {bursts.map((start) =>
        pieces.map((p, i) => {
          const age = frame - start - p.delay;
          if (age < 0 || age > 115) return null;
          const t = age / 30;
          const y = 4.6 - t * t * 1.15 - t * 0.55;
          if (y < 0.05) return null;
          return (
            <mesh key={`${start}-${i}`}
              position={[p.ox + Math.sin(age * 0.16 + i) * 0.22, y, 0.4 + p.oz]}
              rotation={[age * p.spin, age * p.spin * 0.7, i]}>
              <planeGeometry args={[0.09, 0.055]} />
              <meshBasicMaterial color={p.c} side={THREE.DoubleSide} transparent opacity={Math.min(1, (115 - age) / 25)} />
            </mesh>
          );
        })
      )}
    </group>
  );
};

export interface RestobarWorldProps {
  frame: number;
  /** 0 = full party lighting, 1 = frozen silence dim */
  dim: number;
  /** door swing 0 closed .. 1 open */
  doorOpen: number;
  /** spotlight strength 0..1 + target */
  spotlight: number;
  spotlightTarget: [number, number, number];
  confettiBursts: number[];
  /** karaoke screen glow pulse on/off */
  karaokeOn: boolean;
}

export const RestobarWorld: React.FC<RestobarWorldProps> = ({
  frame, dim, doorOpen, spotlight, spotlightTarget, confettiBursts, karaokeOn,
}) => {
  const neon = useMemo(neonSignTex, []);
  const screen = useMemo(karaokeScreenTex, []);
  const wall = useMemo(wallTex, []);
  const floor = useMemo(floorTex, []);
  const menu = useMemo(menuBoardTex, []);
  const wood = useMemo(() => getWoodPlanksTex('#7c5230', '#4a2f18', 9), []);
  wall.wrapS = wall.wrapT = THREE.RepeatWrapping; wall.repeat.set(3, 1.4);
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(3, 3);
  const neonFlicker = dim > 0.5 ? 0.75 : 0.92 + 0.08 * Math.sin(frame * 0.9) * (Math.sin(frame * 0.13) > 0.92 ? -1 : 1);

  return (
    <group>
      <fog attach="fog" args={['#241118', 11, 26]} />
      {/* lighting rig */}
      <ambientLight intensity={0.85 - dim * 0.38} color="#ffd9b0" />
      <directionalLight position={[4, 7, 6]} intensity={1.5 - dim * 0.7} color="#ffe3c0" />
      <pointLight position={[-3.2, 3.4, -1.6]} intensity={(karaokeOn ? 14 : 5) * (1 - dim * 0.5)} distance={9} color="#7dd3fc" />
      <pointLight position={[0, 3.6, 1.6]} intensity={16 * (1 - dim * 0.45)} distance={10} color="#ffb35c" />
      <pointLight position={[3.6, 2.8, -2.4]} intensity={9 * (1 - dim * 0.4)} distance={7} color="#ff9ec4" />
      {spotlight > 0.02 && (
        <>
          <spotLight position={[spotlightTarget[0] + 0.6, 5.6, spotlightTarget[2] + 2.6]}
            angle={0.42} penumbra={0.55} intensity={spotlight * 160} distance={14} color="#fff2cf"
            target-position={spotlightTarget} />
          <mesh position={[(spotlightTarget[0] + 0.3), 3.1, spotlightTarget[2] + 1.15]} rotation={[0.42, 0, -0.1]}>
            <coneGeometry args={[1.25, 5.2, 24, 1, true]} />
            <meshBasicMaterial color="#ffe9b8" transparent opacity={spotlight * 0.13} depthWrite={false}
              blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[spotlightTarget[0], 0.03, spotlightTarget[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.15, 28]} />
            <meshBasicMaterial color="#ffe9b8" transparent opacity={spotlight * 0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </>
      )}

      {/* floor + walls */}
      <mesh position={[0, -0.02, 0.6]} rotation={[-Math.PI / 2, 0, 0]} material={getToonMat('#ffffff', { map: floor })}>
        <planeGeometry args={[13, 11]} />
      </mesh>
      <mesh position={[0, 2.9, -4.35]} material={getToonMat('#ffffff', { map: wall })}>
        <planeGeometry args={[13, 5.9]} />
      </mesh>
      <mesh position={[-5.6, 2.9, 0.4]} rotation={[0, Math.PI / 2, 0]} material={getToonMat('#e8d8d8', { map: wall })}>
        <planeGeometry args={[10, 5.9]} />
      </mesh>
      <mesh position={[5.6, 2.9, 0.4]} rotation={[0, -Math.PI / 2, 0]} material={getToonMat('#e8d8d8', { map: wall })}>
        <planeGeometry args={[10, 5.9]} />
      </mesh>
      {/* wainscot + ceiling beams */}
      <Box pos={[0, 0.55, -4.28]} size={[13, 1.1, 0.08]} color="#3a2229" />
      {[-3.4, -1.2, 1.2, 3.4].map((x, i) => (
        <Box key={i} pos={[x, 5.35, -0.6]} size={[0.24, 0.3, 8.6]} color="#33202a" />
      ))}

      {/* neon sign */}
      <group position={[0.35, 4.15, -4.22]}>
        <mesh>
          <planeGeometry args={[4.6, 1.35]} />
          <meshBasicMaterial map={neon} transparent opacity={neonFlicker} />
        </mesh>
        <mesh position={[0, 0, -0.06]}>
          <planeGeometry args={[5.3, 1.9]} />
          <meshBasicMaterial color="#ff2e7e" transparent opacity={0.1 * neonFlicker} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>

      {/* karaoke stage left */}
      <group position={[-3.55, 0, -2.5]}>
        <Box pos={[0, 0.14, 0.35]} size={[2.9, 0.28, 2.0]} color="#4a2c3d" />
        <Box pos={[0, 0.3, 0.35]} size={[3.0, 0.06, 2.1]} color="#6e3a54" />
        <mesh position={[-0.55, 1.95, -0.62]} rotation={[0, 0.22, 0]}>
          <planeGeometry args={[1.35, 1.7]} />
          <meshBasicMaterial map={screen} transparent opacity={karaokeOn ? 1 : 0.45} />
        </mesh>
        <Box pos={[-0.55, 1.95, -0.7]} size={[1.5, 1.85, 0.09]} color="#17121f" rot={[0, 0.22, 0]} />
        {/* speakers */}
        {[-1.35, 1.15].map((x, i) => (
          <group key={i} position={[x, 0.28, -0.35]}>
            <Box pos={[0, 0.55, 0]} size={[0.55, 1.1, 0.5]} color="#211a2b" />
            <mesh position={[0, 0.72, 0.26]} material={getToonMat('#3d3352')}>
              <circleGeometry args={[0.19, 20]} />
            </mesh>
            <mesh position={[0, 0.3, 0.26]} material={getToonMat('#3d3352')}>
              <circleGeometry args={[0.13, 18]} />
            </mesh>
          </group>
        ))}
        {/* mic stand */}
        <Cyl pos={[0.75, 0.85, 0.55]} r={[0.022, 0.022, 1.15]} color="#2c2c34" />
        <Cyl pos={[0.75, 0.3, 0.55]} r={[0.2, 0.24, 0.05]} color="#2c2c34" />
      </group>

      {/* bar counter right-back with bottle shelves */}
      <group position={[3.75, 0, -3.35]}>
        <Box pos={[0, 0.62, 0]} size={[2.9, 1.24, 0.85]} color="#4e3018" map={wood} />
        <Box pos={[0, 1.28, 0.05]} size={[3.05, 0.09, 1.0]} color="#8a5a34" />
        {[-0.9, 0, 0.9].map((x, i) => (
          <group key={i} position={[x, 0, 0.95]}>
            <Cyl pos={[0, 0.78, 0]} r={[0.3, 0.3, 0.09]} color="#7c3a3a" />
            <Cyl pos={[0, 0.38, 0]} r={[0.045, 0.045, 0.76]} color="#3a3a42" />
            <Cyl pos={[0, 0.03, 0]} r={[0.24, 0.27, 0.06]} color="#3a3a42" />
          </group>
        ))}
        {[2.15, 2.85].map((y, shelf) => (
          <group key={shelf}>
            <Box pos={[0, y, -0.62]} size={[2.9, 0.07, 0.34]} color="#5e3d20" />
            {Array.from({ length: 9 }).map((_, i) => (
              <group key={i} position={[-1.25 + i * 0.31, y + 0.04, -0.62]}>
                <Cyl pos={[0, 0.17, 0]} r={[0.055, 0.06, 0.34]}
                  color={['#7a4a16', '#2e6e4e', '#8a2e3e', '#2e4e8a', '#b8860b'][i % 5]}
                  emissive={['#7a4a16', '#2e6e4e', '#8a2e3e', '#2e4e8a', '#b8860b'][i % 5]} emissiveIntensity={0.35} />
                <Cyl pos={[0, 0.4, 0]} r={[0.018, 0.04, 0.13]} color="#3a2c1c" />
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* menu board */}
      <mesh position={[1.68, 2.75, -4.26]}>
        <planeGeometry args={[1.05, 1.4]} />
        <meshBasicMaterial map={menu} />
      </mesh>

      {/* door right (tatay entrance) */}
      <group position={[4.85, 0, -4.28]}>
        <Box pos={[0, 1.55, -0.03]} size={[1.24, 3.15, 0.1]} color="#24161d" />
        <group position={[-0.55, 0, 0.06]} rotation={[0, -doorOpen * 1.85, 0]}>
          <Box pos={[0.55, 1.5, 0]} size={[1.1, 3.0, 0.09]} color="#6e4525" map={wood} />
          <Box pos={[0.55, 2.15, 0.06]} size={[0.72, 1.05, 0.03]} color="#bfe3f2" emissive="#5e93ad" emissiveIntensity={0.5} />
          <mesh position={[0.98, 1.45, 0.09]} material={getToonMat('#f4c542', { emissive: '#f4c542', emissiveIntensity: 0.4 })}>
            <sphereGeometry args={[0.055, 12, 10]} />
          </mesh>
        </group>
        <Box pos={[0, 3.26, 0.04]} size={[0.92, 0.26, 0.06]} color="#123524" emissive="#22c55e" emissiveIntensity={0.35} />
      </group>

      {/* window left wall (flashback gag anchor) */}
      <group position={[-5.52, 2.5, -0.9]} rotation={[0, Math.PI / 2, 0]}>
        <Box pos={[0, 0, -0.04]} size={[1.7, 2.0, 0.08]} color="#33202a" />
        <Box pos={[0, 0, 0.01]} size={[1.45, 1.75, 0.04]} color="#16283e" emissive="#2c4a6e" emissiveIntensity={0.65} />
        <Box pos={[0, 0, 0.05]} size={[0.07, 1.75, 0.04]} color="#4a2f1c" />
        <Box pos={[0, 0, 0.05]} size={[1.45, 0.07, 0.04]} color="#4a2f1c" />
        <mesh position={[0.42, 0.55, 0.04]}>
          <circleGeometry args={[0.17, 20]} />
          <meshBasicMaterial color="#f6ead2" transparent opacity={0.92} />
        </mesh>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh key={i} position={[(seededRandom(i * 3) - 0.5) * 1.3, (seededRandom(i * 7) - 0.5) * 1.6, 0.035]}>
            <circleGeometry args={[0.016, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
          </mesh>
        ))}
      </group>

      {/* hanging pendant bulbs */}
      {[[-2.4, -0.8], [0, 0.4], [2.4, -0.8], [-1.2, 2.2], [1.6, 2.4]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Cyl pos={[0, 4.75, 0]} r={[0.014, 0.014, 1.1]} color={INK} />
          <mesh position={[0, 4.12, 0]} material={getToonMat('#2c2c34')}>
            <coneGeometry args={[0.3, 0.26, 18, 1, true]} />
          </mesh>
          <mesh position={[0, 3.98, 0]}>
            <sphereGeometry args={[0.085, 14, 12]} />
            <meshBasicMaterial color="#ffd97a" transparent opacity={0.95 - dim * 0.4} />
          </mesh>
          <mesh position={[0, 3.98, 0]}>
            <sphereGeometry args={[0.24, 12, 10]} />
            <meshBasicMaterial color="#ffb35c" transparent opacity={0.14 * (1 - dim * 0.6)} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      ))}
      <StringLights frame={frame} z={-2.2} y={4.85} dim={dim} />
      <StringLights frame={frame} z={1.9} y={4.95} dim={dim} />

      {/* tables: main birthday table + side tables */}
      <TableSet pos={[0, 0, 0.25]} frame={frame} main />
      <TableSet pos={[-3.1, 0, 1.15]} frame={frame} />
      <TableSet pos={[3.25, 0, 1.3]} frame={frame} />
      <ChairProp pos={[-3.1, 0, 0.25]} rotY={0.2} />
      <ChairProp pos={[-2.25, 0, 1.3]} rotY={-1.2} />
      <ChairProp pos={[3.25, 0, 0.45]} rotY={-0.15} />
      <ChairProp pos={[4.05, 0, 1.45]} rotY={1.25} />

      <FloatingMotes frame={frame} mode="dust" count={30} bounds={[9, 4.5, 6]} center={[0, 2.4, -0.6]} />
      <Confetti frame={frame} bursts={confettiBursts} />
    </group>
  );
};
