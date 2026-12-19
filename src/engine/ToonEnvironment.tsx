// ToonEnvironment: Cel-shaded Three.js material system, custom nearest-filtered gradientMap,
// deep indigo-plum ink (#181527), inverted-hull outlines for hero props ONLY,
// ContactShadow, VolumetricBeam god-rays, FloatingMotes, IllustratedSkyDome, and cached CanvasTextures.

import React, { useMemo } from 'react';
import * as THREE from 'three';

/** Deep indigo-plum ink measured from reference video benchmark (never harsh #000000). */
export const INK_HEX = '#181527';
export const INK_COLOR = new THREE.Color(INK_HEX);

let grad3Cache: THREE.DataTexture | null = null;
export function getToonGradientMap3(): THREE.DataTexture {
  if (grad3Cache) return grad3Cache;
  // Crisp 3-step cel gradient (rich slate shadow -> midtone -> lit highlight, never muddy black!)
  const data = new Uint8Array([146, 204, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  grad3Cache = tex;
  return tex;
}

let grad4Cache: THREE.DataTexture | null = null;
export function getToonGradientMap4(): THREE.DataTexture {
  if (grad4Cache) return grad4Cache;
  const data = new Uint8Array([84, 148, 210, 255]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  grad4Cache = tex;
  return tex;
}

const matCache = new Map<string, THREE.MeshToonMaterial>();
export function getToonMat(color: string, opts?: { map?: THREE.Texture; emissive?: string; emissiveIntensity?: number; steps?: 3 | 4; side?: THREE.Side }): THREE.MeshToonMaterial {
  if (opts?.map) {
    const params: THREE.MeshToonMaterialParameters = {
      color,
      map: opts.map,
      gradientMap: opts.steps === 4 ? getToonGradientMap4() : getToonGradientMap3(),
      side: opts.side ?? THREE.FrontSide,
    };
    if (opts.emissive) {
      params.emissive = new THREE.Color(opts.emissive);
      params.emissiveIntensity = opts.emissiveIntensity ?? 1;
    }
    return new THREE.MeshToonMaterial(params);
  }
  const key = `${color}_${opts?.emissive ?? ''}_${opts?.emissiveIntensity ?? 0}_${opts?.steps ?? 3}_${opts?.side ?? 0}`;
  const hit = matCache.get(key);
  if (hit) return hit;
  const params: THREE.MeshToonMaterialParameters = {
    color,
    gradientMap: opts?.steps === 4 ? getToonGradientMap4() : getToonGradientMap3(),
    side: opts?.side ?? THREE.FrontSide,
  };
  if (opts?.emissive) {
    params.emissive = new THREE.Color(opts.emissive);
    params.emissiveIntensity = opts.emissiveIntensity ?? 1;
  }
  const mat = new THREE.MeshToonMaterial(params);
  matCache.set(key, mat);
  return mat;
}

let outlineMatCache: THREE.MeshBasicMaterial | null = null;
export function getOutlineMat(): THREE.MeshBasicMaterial {
  if (outlineMatCache) return outlineMatCache;
  outlineMatCache = new THREE.MeshBasicMaterial({
    color: INK_HEX,
    side: THREE.BackSide,
  });
  return outlineMatCache;
}

/** Inverted-hull outline mesh strictly for foreground hero props (never distant background). */
export const OutlineMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  outlineScale?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
}> = ({ geometry, material, outlineScale = 1.045, position, rotation, scale, castShadow, receiveShadow }) => {
  const outMat = useMemo(() => getOutlineMat(), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geometry} material={material} castShadow={castShadow} receiveShadow={receiveShadow} />
      <mesh geometry={geometry} material={outMat} scale={[outlineScale, outlineScale, outlineScale]} />
    </group>
  );
};

// --- Procedural Illustrated Canvas Textures (cached once, sRGB) ---
const texCache = new Map<string, THREE.CanvasTexture>();

export function getContactShadowTex(): THREE.CanvasTexture {
  const hit = texCache.get('contact_shadow');
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(20, 18, 38, 0.56)');
  g.addColorStop(0.5, 'rgba(20, 18, 38, 0.24)');
  g.addColorStop(1, 'rgba(20, 18, 38, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set('contact_shadow', t);
  return t;
}

export const ContactShadow: React.FC<{
  position: [number, number, number];
  size?: [number, number];
  opacity?: number;
  heightAboveGround?: number;
}> = ({ position, size = [1.25, 0.9], opacity = 0.72, heightAboveGround = 0 }) => {
  const tex = useMemo(() => getContactShadowTex(), []);
  const s = 1 + Math.max(0, heightAboveGround) * 0.45;
  const op = opacity * Math.max(0.18, 1 - Math.max(0, heightAboveGround) * 0.35);
  return (
    <mesh position={[position[0], position[1] + 0.015, position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[size[0] * s, size[1] * s]} />
      <meshBasicMaterial map={tex} transparent opacity={op} depthWrite={false} />
    </mesh>
  );
};

export function getWoodPlanksTex(base = '#9a6b43', line = '#54351e', plankCount = 8): THREE.CanvasTexture {
  const key = `wood_${base}_${line}_${plankCount}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const ph = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const shade = (i % 3 === 0 ? 12 : i % 3 === 1 ? -10 : 4);
    ctx.fillStyle = shade > 0 ? `rgba(255,235,205,${shade / 255})` : `rgba(24,20,38,${-shade / 255})`;
    ctx.fillRect(0, i * ph, 512, ph);
    // Subtle grain streaks
    ctx.strokeStyle = 'rgba(40,22,12,0.16)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      const gy = i * ph + 10 + g * (ph / 3.4);
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (i % 2 ? 4 : -4), 340, gy + (g % 2 ? -3 : 3), 512, gy);
      ctx.stroke();
    }
    ctx.strokeStyle = line;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, i * ph);
    ctx.lineTo(512, i * ph);
    ctx.stroke();
    // Staggered vertical seam + tiny nail dots
    const seamX = ((i * 173 + 90) % 440) + 36;
    ctx.beginPath();
    ctx.moveTo(seamX, i * ph);
    ctx.lineTo(seamX, (i + 1) * ph);
    ctx.stroke();
    ctx.fillStyle = line;
    ctx.beginPath(); ctx.arc(seamX - 10, i * ph + ph * 0.3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(seamX + 10, i * ph + ph * 0.7, 3, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  texCache.set(key, t);
  return t;
}

export function getAsphaltRoadTex(): THREE.CanvasTexture {
  const hit = texCache.get('asphalt_road');
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b4250';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle aggregate speckles (seeded!)
  for (let i = 0; i < 600; i++) {
    const x = (i * 197 + 13) % 512;
    const y = (i * 313 + 7) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(15,15,28,0.12)';
    ctx.fillRect(x, y, 4, 4);
  }
  // Shoulder edge lines
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(28, 0, 12, 512);
  ctx.fillRect(472, 0, 12, 512);
  // Center dashed yellow line
  ctx.fillStyle = '#facc15';
  for (let y = 0; y < 512; y += 128) {
    ctx.fillRect(249, y + 18, 14, 72);
  }
  // Soft AO darkening near shoulders
  const gL = ctx.createLinearGradient(0, 0, 90, 0);
  gL.addColorStop(0, 'rgba(20,24,36,0.32)');
  gL.addColorStop(1, 'rgba(20,24,36,0)');
  ctx.fillStyle = gL; ctx.fillRect(0, 0, 90, 512);
  const gR = ctx.createLinearGradient(512, 0, 422, 0);
  gR.addColorStop(0, 'rgba(20,24,36,0.32)');
  gR.addColorStop(1, 'rgba(20,24,36,0)');
  ctx.fillStyle = gR; ctx.fillRect(422, 0, 90, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 5);
  texCache.set('asphalt_road', t);
  return t;
}

export function getParkingLotTex(): THREE.CanvasTexture {
  const hit = texCache.get('parking_lot');
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#474f5e';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 450; i++) {
    const x = (i * 151 + 29) % 512;
    const y = (i * 277 + 19) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(18,20,34,0.09)';
    ctx.fillRect(x, y, 5, 5);
  }
  ctx.fillStyle = '#e2e8f0';
  for (let x = 64; x <= 448; x += 128) {
    ctx.fillRect(x - 4, 40, 8, 220);
  }
  ctx.fillRect(60, 260, 392, 10);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set('parking_lot', t);
  return t;
}

export function getGrassGroundTex(tone: 'sunny' | 'forest' | 'storm' = 'sunny'): THREE.CanvasTexture {
  const key = `grass_${tone}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = tone === 'sunny' ? '#5c9455' : tone === 'forest' ? '#427049' : '#324d42';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const x = (i * 173 + 41) % 512;
    const y = (i * 257 + 17) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(160,215,110,0.22)' : 'rgba(24,42,32,0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, 16 + (i % 18), 8 + (i % 8), (i % 5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Painted grass tufts
  ctx.strokeStyle = tone === 'storm' ? '#253932' : '#3b6a38';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 48; i++) {
    const x = (i * 97 + 23) % 480 + 16;
    const y = (i * 181 + 31) % 480 + 16;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 6, y - 14);
    ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 17);
    ctx.moveTo(x, y); ctx.lineTo(x + 8, y - 12);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  texCache.set(key, t);
  return t;
}

export function getWaterPondTex(): THREE.CanvasTexture {
  const hit = texCache.get('water_pond');
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 300);
  g.addColorStop(0, '#58b7cb');
  g.addColorStop(0.6, '#3b8da5');
  g.addColorStop(1, '#22596e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(220,248,255,0.34)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const y = 32 + i * 30;
    const x = (i * 89) % 340 + 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 48, y - 8, x + 96, y);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set('water_pond', t);
  return t;
}

export function getDirtTrailTex(): THREE.CanvasTexture {
  const hit = texCache.get('dirt_trail');
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#9c7850';
  ctx.fillRect(0, 0, 512, 512);
  // Soft grassy AO border blending into forest floor
  const gL = ctx.createLinearGradient(0, 0, 74, 0);
  gL.addColorStop(0, '#3e623f'); gL.addColorStop(1, 'rgba(156,120,80,0)');
  ctx.fillStyle = gL; ctx.fillRect(0, 0, 74, 512);
  const gR = ctx.createLinearGradient(512, 0, 438, 0);
  gR.addColorStop(0, '#3e623f'); gR.addColorStop(1, 'rgba(156,120,80,0)');
  ctx.fillStyle = gR; ctx.fillRect(438, 0, 74, 512);
  // Seeded pebbles & soil swirls
  for (let i = 0; i < 240; i++) {
    const x = 44 + ((i * 173 + 23) % 424);
    const y = (i * 257 + 19) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(225,200,165,0.28)' : 'rgba(65,45,28,0.24)';
    ctx.beginPath(); ctx.ellipse(x, y, 5 + (i % 9), 3 + (i % 5), (i % 4) * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 3);
  texCache.set('dirt_trail', t);
  return t;
}

export function getWindowGoboTex(): THREE.CanvasTexture {
  const hit = texCache.get('window_gobo');
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(255, 240, 200, 0.24)';
  const gap = 24;
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillRect(36 + col * 152, 48 + r * 206, 152 - gap, 206 - gap);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set('window_gobo', t);
  return t;
}

export function getBeamTex(colorHex = '255, 236, 185'): THREE.CanvasTexture {
  const key = `beam_${colorHex}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, `rgba(${colorHex}, 0.30)`);
  g.addColorStop(0.55, `rgba(${colorHex}, 0.14)`);
  g.addColorStop(1, `rgba(${colorHex}, 0.0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(76, 0); ctx.lineTo(180, 0);
  ctx.lineTo(256, 512); ctx.lineTo(0, 512);
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

/** Volumetric sun/storm light beam matching STYLE_BIBLE god-ray aesthetic. */
export const VolumetricBeam: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  opacity?: number;
  colorRgb?: string;
}> = ({ position, rotation = [0, 0, -0.45], size = [4.5, 11], opacity = 0.55, colorRgb = '255, 236, 185' }) => {
  const tex = useMemo(() => getBeamTex(colorRgb), [colorRgb]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Deterministic floating dust motes / bokeh / storm rain streaks. */
export const FloatingMotes: React.FC<{
  frame: number;
  mode: 'dust' | 'rain' | 'embers';
  count?: number;
  bounds?: [number, number, number];
  center?: [number, number, number];
}> = ({ frame, mode, count = 34, bounds = [10, 6.5, 6], center = [0, 2.5, 0] }) => {
  const items = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        ox: ((i * 73.17) % 100) / 100 - 0.5,
        oy: ((i * 41.89) % 100) / 100,
        oz: ((i * 59.23) % 100) / 100 - 0.5,
        spd: 0.7 + ((i * 19) % 10) * 0.08,
        sz: mode === 'rain' ? 0.025 : mode === 'embers' ? 0.055 : 0.045,
      });
    }
    return arr;
  }, [count, mode]);

  const color = mode === 'rain' ? '#b8d8f0' : mode === 'embers' ? '#fb923c' : '#fff3c4';

  return (
    <group>
      {items.map((it, idx) => {
        let px = center[0] + it.ox * bounds[0];
        let py = center[1] - bounds[1] * 0.35 + it.oy * bounds[1];
        const pz = center[2] + it.oz * bounds[2];
        if (mode === 'rain') {
          const drop = ((frame * 0.24 * it.spd + it.oy * bounds[1]) % bounds[1]);
          py = center[1] + bounds[1] * 0.65 - drop;
          px -= drop * 0.14;
        } else if (mode === 'embers') {
          const rise = ((frame * 0.055 * it.spd + it.oy * bounds[1]) % bounds[1]);
          py = center[1] - bounds[1] * 0.35 + rise;
          px += Math.sin(frame * 0.12 + idx) * 0.22;
        } else {
          px += Math.sin(frame * 0.025 * it.spd + idx) * 0.25;
          py += Math.cos(frame * 0.02 * it.spd + idx * 1.4) * 0.18;
        }
        return (
          <mesh key={idx} position={[px, py, pz]} rotation={mode === 'rain' ? [0, 0, -0.14] : [0, 0, 0]}>
            {mode === 'rain' ? (
              <planeGeometry args={[0.015, 0.58]} />
            ) : (
              <circleGeometry args={[it.sz, 8]} />
            )}
            <meshBasicMaterial color={color} transparent opacity={mode === 'rain' ? 0.34 : mode === 'embers' ? 0.85 : 0.42} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export type SkyMood = 'sunny' | 'storm' | 'sunset' | 'interior_warm' | 'interior_cool';

/** Smooth cel-illustrated sky dome supporting Sunny -> Storm -> Sunset + lightning sky flash! */
export const IllustratedSkyDome: React.FC<{ mood: SkyMood; flash?: number }> = ({ mood, flash = 0 }) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    if (mood === 'sunny') {
      g.addColorStop(0, '#3a86c8');
      g.addColorStop(0.45, '#72b6e6');
      g.addColorStop(0.75, '#b6dff6');
      g.addColorStop(1, '#dceef9');
    } else if (mood === 'storm') {
      g.addColorStop(0, '#2a3f5c');
      g.addColorStop(0.42, '#415a78');
      g.addColorStop(0.74, '#607a96');
      g.addColorStop(1, '#849cb5');
    } else if (mood === 'sunset') {
      g.addColorStop(0, '#2b2d54');
      g.addColorStop(0.32, '#694068');
      g.addColorStop(0.6, '#d97852');
      g.addColorStop(0.84, '#f6b86b');
      g.addColorStop(1, '#fae39e');
    } else if (mood === 'interior_warm') {
      g.addColorStop(0, '#4f3a2e');
      g.addColorStop(1, '#7a5a42');
    } else {
      g.addColorStop(0, '#233140');
      g.addColorStop(1, '#44586a');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle crisp stylized clouds for exterior skies
    if (mood === 'sunny' || mood === 'storm' || mood === 'sunset') {
      const cloudCol = mood === 'sunny' ? 'rgba(255,255,255,0.68)' : mood === 'storm' ? 'rgba(30,40,58,0.58)' : 'rgba(255,190,130,0.45)';
      ctx.fillStyle = cloudCol;
      const puffs = [
        [95, 165, 58, 22], [140, 155, 42, 26], [360, 185, 72, 24],
        [415, 175, 48, 28], [240, 130, 52, 20], [180, 235, 84, 22],
      ];
      for (const [cx, cy, rx, ry] of puffs) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (mood === 'sunny') {
        const sg = ctx.createRadialGradient(385, 110, 8, 385, 110, 62);
        sg.addColorStop(0, 'rgba(255,248,200,0.95)');
        sg.addColorStop(0.5, 'rgba(255,232,140,0.42)');
        sg.addColorStop(1, 'rgba(255,232,140,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(310, 35, 150, 150);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [mood]);

  const bgColor = flash > 0.15 ? '#d8ecff' : undefined;
  return (
    <mesh>
      <sphereGeometry args={[62, 24, 16]} />
      <meshBasicMaterial map={flash > 0.55 ? undefined : tex} color={bgColor ?? '#ffffff'} side={THREE.BackSide} fog={false} />
    </mesh>
  );
};
