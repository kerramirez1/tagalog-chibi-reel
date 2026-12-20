// SahodWorld: textured layered 3D sets + hero props for "Ang Sahod na
// Dumadaan Lang" (emotional Filipino breadwinner short). Salary is visualised
// as glowing coins / light passing through the hero's hands into the people
// and things it keeps alive. Conventions matched to PringlesWorld: toon
// materials, ink outlines on hero props, cached procedural CanvasTextures,
// deterministic frame-driven motion only (no wall clock, no Math.random).
//
// Scale/framing: ground y=0, BG wall z~-1.55, characters z 0.5..0.95,
// camera z 3.9..5.2 fov ~47 (9:16). Keep faces/hero props |x| < 0.78.

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getToonMat, getToonGradientMap3 } from '../engine/ToonEnvironment';
import { clamp01, lerp, seededRandom } from '../engine/motionMath';

export type V3 = [number, number, number];
const INK = '#181527';
const sr = (seed: number): number => seededRandom(seed);
/** Gradual light transitions: interpolate scene background colours. */
const mixCol = (a: string, b: string, t: number): string =>
  `#${new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t)).getHexString()}`;

// ---------------------------------------------------------------------------
// Procedural canvas textures (cached module-wide)
// ---------------------------------------------------------------------------
const texCache = new Map<string, THREE.CanvasTexture>();
const matCache = new Map<string, THREE.MeshToonMaterial>();

function makeTex(
  key: string, w: number, h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat?: [number, number],
): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  texCache.set(key, t);
  return t;
}

function texMat(key: string, map: THREE.Texture, opts?: { side?: THREE.Side; emissive?: string; emissiveIntensity?: number }): THREE.MeshToonMaterial {
  const k = `${key}|${opts?.side ?? 0}|${opts?.emissive ?? ''}`;
  const hit = matCache.get(k);
  if (hit) return hit;
  const m = new THREE.MeshToonMaterial({
    color: '#ffffff', map, gradientMap: getToonGradientMap3(),
    side: opts?.side ?? THREE.FrontSide,
    ...(opts?.emissive ? { emissive: new THREE.Color(opts.emissive), emissiveIntensity: opts.emissiveIntensity ?? 0.55 } : {}),
  });
  matCache.set(k, m);
  return m;
}

function speckle(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number, cols: string[], maxR = 3): void {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = cols[i % cols.length];
    const x = sr(seed + i * 1.37) * w;
    const y = sr(seed + i * 2.91 + 40) * h;
    ctx.beginPath();
    ctx.ellipse(x, y, 1 + sr(seed + i * 0.71) * maxR, 1 + sr(seed + i * 1.13) * maxR * 0.6, sr(seed + i) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Warm home wallpaper: cream ground, tone stripes, tiny sampaguita dots. */
const getWallpaperTex = (): THREE.CanvasTexture => makeTex('sahodWallpaper', 512, 512, (ctx) => {
  ctx.fillStyle = '#e8d9b8'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(178,120,64,0.10)' : 'rgba(255,250,235,0.16)';
    ctx.fillRect(i * 64, 0, 32, 512);
    ctx.fillStyle = 'rgba(150,100,55,0.16)'; ctx.fillRect(i * 64 + 32, 0, 2, 512);
  }
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const x = c * 86 + (r % 2 ? 43 : 0); const y = r * 86 + 24;
    ctx.fillStyle = 'rgba(255,252,240,0.75)';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 8, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(214,150,60,0.8)';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  const g = ctx.createLinearGradient(0, 360, 0, 512);
  g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(1, 'rgba(60,40,20,0.22)');
  ctx.fillStyle = g; ctx.fillRect(0, 360, 512, 152);
  speckle(ctx, 512, 512, 200, 7, ['rgba(120,85,45,0.08)', 'rgba(255,255,255,0.08)'], 2);
}, [2.6, 1.7]);

/** Wood plank floor with grain + gloss streaks. */
const getWoodFloorTex = (): THREE.CanvasTexture => makeTex('sahodWoodFloor', 512, 512, (ctx) => {
  const rows = 6; const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const base = ['#9a6a3e', '#a57445', '#8f6136', '#a06c3c'][r % 4];
    ctx.fillStyle = base; ctx.fillRect(0, r * rh, 512, rh);
    for (let i = 0; i < 26; i++) { // grain
      ctx.strokeStyle = `rgba(70,42,18,${0.10 + sr(r * 31 + i) * 0.16})`;
      ctx.lineWidth = 1 + sr(i * 3 + r) * 1.6;
      ctx.beginPath();
      const y = r * rh + sr(r * 57 + i * 1.3) * rh;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + (sr(i + r) - 0.5) * 9, 340, y + (sr(i * 2 + r) - 0.5) * 9, 512, y);
      ctx.stroke();
    }
    // plank joints + knots
    const jx = sr(r * 13.7) * 512;
    ctx.fillStyle = 'rgba(50,30,12,0.55)'; ctx.fillRect(jx, r * rh, 3, rh);
    ctx.fillStyle = 'rgba(50,30,12,0.7)'; ctx.fillRect(0, r * rh, 512, 3);
    ctx.fillStyle = 'rgba(255,230,190,0.20)'; ctx.fillRect(0, r * rh + 3, 512, 2);
    for (let k = 0; k < 2; k++) {
      const kx = sr(r * 91 + k * 17) * 512; const ky = r * rh + rh * (0.3 + sr(k + r) * 0.4);
      ctx.strokeStyle = 'rgba(70,42,18,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(kx, ky, 9, 5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(kx, ky, 4, 2.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const dg = ctx.createLinearGradient(0, 0, 512, 512);
  dg.addColorStop(0.32, 'rgba(255,240,210,0)'); dg.addColorStop(0.5, 'rgba(255,240,210,0.13)');
  dg.addColorStop(0.66, 'rgba(255,240,210,0)');
  ctx.fillStyle = dg; ctx.fillRect(0, 0, 512, 512);
}, [3, 3]);

const getConcreteTex = (): THREE.CanvasTexture => makeTex('sahodConcrete', 512, 512, (ctx) => {
  ctx.fillStyle = '#9aa0a4'; ctx.fillRect(0, 0, 512, 512);
  speckle(ctx, 512, 512, 1500, 21, ['rgba(60,66,72,0.16)', 'rgba(255,255,255,0.14)', 'rgba(120,128,134,0.2)'], 2.2);
  ctx.strokeStyle = 'rgba(55,60,66,0.5)'; ctx.lineWidth = 4;
  for (let i = 0; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * 256, 0); ctx.lineTo(i * 256, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * 256); ctx.lineTo(512, i * 256); ctx.stroke();
  }
  for (let i = 0; i < 6; i++) { // cracks / stains
    ctx.strokeStyle = 'rgba(60,64,70,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    let x = sr(i * 41) * 512; let y = sr(i * 53) * 512;
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += (sr(i * 7 + k) - 0.5) * 90; y += (sr(i * 11 + k) - 0.5) * 90; ctx.lineTo(x, y); }
    ctx.stroke();
  }
}, [3.4, 3.4]);

const getGrassTex = (): THREE.CanvasTexture => makeTex('sahodGrass', 512, 512, (ctx) => {
  ctx.fillStyle = '#5d8a48'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = sr(i * 1.71) * 512; const y = sr(i * 2.33 + 9) * 512;
    ctx.strokeStyle = ['rgba(46,94,40,0.55)', 'rgba(122,168,84,0.55)', 'rgba(84,134,60,0.6)'][i % 3];
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (sr(i) - 0.5) * 8, y - 9, x + (sr(i * 3) - 0.5) * 14, y - 15 - sr(i * 5) * 8);
    ctx.stroke();
  }
  speckle(ctx, 512, 512, 120, 33, ['rgba(90,70,40,0.18)', 'rgba(255,240,180,0.12)'], 3);
}, [3, 3]);

const getRoofTex = (): THREE.CanvasTexture => makeTex('sahodRoof', 512, 256, (ctx) => {
  ctx.fillStyle = '#8a4a38'; ctx.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    const x = c * 64 + (r % 2 ? 32 : 0); const y = r * 64;
    ctx.fillStyle = ['#9a5540', '#7e4232', '#a25c44'][((r + c) % 3)];
    ctx.beginPath(); ctx.roundRect(x - 30, y, 60, 66, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,190,0.16)'; ctx.fillRect(x - 30, y, 60, 6);
    ctx.fillStyle = 'rgba(40,18,10,0.3)'; ctx.fillRect(x - 30, y + 58, 60, 8);
  }
  speckle(ctx, 512, 256, 160, 47, ['rgba(40,20,12,0.16)', 'rgba(255,230,200,0.1)'], 2);
}, [2.4, 1]);

const getDoorTex = (): THREE.CanvasTexture => makeTex('sahodDoor', 256, 512, (ctx) => {
  ctx.fillStyle = '#7a4e2c'; ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(48,28,12,${0.12 + sr(i * 2.7) * 0.18})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const x = sr(i * 5.1) * 256;
    ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 6, 170, x - 6, 340, x + 3, 512); ctx.stroke();
  }
  for (const [x, y, w, h] of [[28, 34, 200, 180], [28, 252, 200, 220]] as const) {
    ctx.fillStyle = 'rgba(40,22,10,0.4)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#86582f'; ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
    ctx.fillStyle = 'rgba(255,225,180,0.18)'; ctx.fillRect(x + 8, y + 8, w - 16, 5); ctx.fillRect(x + 8, y + 8, 5, h - 16);
    ctx.fillStyle = 'rgba(40,22,10,0.35)'; ctx.fillRect(x + 8, y + h - 14, w - 16, 6);
  }
});

/** Family photo: warm silhouette group (no faces — memory, not portrait). */
const getPhotoTex = (seed: number): THREE.CanvasTexture => makeTex(`sahodPhoto${seed}`, 256, 320, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, '#f7cf8e'); g.addColorStop(0.65, '#e89a5e'); g.addColorStop(1, '#b96a44');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 320);
  ctx.fillStyle = 'rgba(255,246,220,0.9)';
  ctx.beginPath(); ctx.arc(196, 62, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(90,50,40,0.85)';
  ctx.beginPath(); ctx.moveTo(0, 320); ctx.quadraticCurveTo(90, 238, 256, 292); ctx.lineTo(256, 320); ctx.closePath(); ctx.fill();
  const people: Array<[number, number, number]> = seed % 2
    ? [[70, 218, 34], [128, 196, 42], [184, 226, 30]]
    : [[88, 204, 40], [158, 222, 32]];
  ctx.fillStyle = '#3a2430';
  for (const [x, y, r] of people) {
    ctx.beginPath(); ctx.arc(x, y - r * 1.25, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - r * 0.72, y - r * 0.72, r * 1.44, r * 2.1, r * 0.5); ctx.fill();
  }
  speckle(ctx, 256, 320, 90, seed * 13, ['rgba(255,255,255,0.1)'], 2);
});

const getRugTex = (): THREE.CanvasTexture => makeTex('sahodRug', 384, 256, (ctx) => {
  ctx.fillStyle = '#a83e3e'; ctx.fillRect(0, 0, 384, 256);
  ctx.strokeStyle = '#e8c98a'; ctx.lineWidth = 6; ctx.strokeRect(16, 16, 352, 224);
  ctx.strokeStyle = 'rgba(232,201,138,0.6)'; ctx.lineWidth = 3; ctx.strokeRect(36, 36, 312, 184);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const x = 70 + c * 62; const y = 66 + r * 62;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = (r + c) % 2 ? 'rgba(232,201,138,0.75)' : 'rgba(90,140,130,0.75)';
    ctx.fillRect(-15, -15, 30, 30);
    ctx.restore();
  }
  speckle(ctx, 384, 256, 500, 59, ['rgba(60,20,20,0.14)', 'rgba(255,230,200,0.1)'], 2);
});

const getBlackboardTex = (): THREE.CanvasTexture => makeTex('sahodBoard', 640, 400, (ctx) => {
  ctx.fillStyle = '#2e4a42'; ctx.fillRect(0, 0, 640, 400);
  speckle(ctx, 640, 400, 500, 61, ['rgba(255,255,255,0.05)', 'rgba(20,40,34,0.2)'], 3);
  ctx.fillStyle = 'rgba(245,250,245,0.95)';
  ctx.font = '800 58px Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Pangarap', 44, 92);
  ctx.font = '700 42px Arial, sans-serif';
  ctx.fillText('sipag + tiyaga', 44, 176);
  ctx.fillText('= bukas', 44, 240);
  ctx.font = '700 40px Arial, sans-serif';
  ctx.fillText('1 + 1 = 2', 44, 330);
  ctx.strokeStyle = 'rgba(245,250,245,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(520, 120, 44, 0, Math.PI * 2); ctx.stroke(); // chalk sun
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(520 + Math.cos(a) * 54, 120 + Math.sin(a) * 54);
    ctx.lineTo(520 + Math.cos(a) * 74, 120 + Math.sin(a) * 74);
    ctx.stroke();
  }
  ctx.beginPath(); // chalk house
  ctx.moveTo(440, 330); ctx.lineTo(440, 262); ctx.lineTo(510, 216); ctx.lineTo(580, 262); ctx.lineTo(580, 330);
  ctx.closePath(); ctx.stroke();
  ctx.strokeRect(492, 282, 38, 48);
});

const getSignTex = (): THREE.CanvasTexture => makeTex('sahodSariSign', 640, 160, (ctx) => {
  ctx.fillStyle = '#f4e3bc'; ctx.fillRect(0, 0, 640, 160);
  ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 624, 144);
  ctx.fillStyle = '#b03a2e'; ctx.textAlign = 'center';
  ctx.font = '900 74px Arial, sans-serif';
  ctx.fillText('SARI-SARI STORE', 320, 92);
  ctx.fillStyle = '#2e6f6a'; ctx.font = '700 34px Arial, sans-serif';
  ctx.fillText('bukas araw-araw', 320, 138);
  speckle(ctx, 640, 160, 120, 71, ['rgba(120,80,40,0.12)'], 2.4);
});

const getAwningTex = (): THREE.CanvasTexture => makeTex('sahodAwning', 384, 128, (ctx) => {
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#f2e6cc' : '#c0392b';
    ctx.fillRect(i * 48, 0, 48, 128);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(i * 48, 96, 48, 32);
  }
  speckle(ctx, 384, 128, 140, 73, ['rgba(90,60,30,0.12)'], 2);
}, [2, 1]);

/** Phone screen: generic balance UI (no brand). Bucketed so textures cache. */
const getPhoneTex = (balance: number, bar: number): THREE.CanvasTexture => {
  const amt = Math.max(0, Math.round(balance));
  return makeTex(`sahodPhone_${amt}_${Math.round(bar * 20)}`, 256, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#123a44'); g.addColorStop(1, '#0c2733');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.arc(226, 40, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd8d2'; ctx.textAlign = 'center';
    ctx.font = '700 25px Arial, sans-serif';
    ctx.fillText('BALANCE', 128, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${amt >= 10000 ? 47 : 56}px Arial, sans-serif`;
    ctx.fillText(`₱${amt.toLocaleString('en-US')}`, 128, 168);
    // balance bar
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.roundRect(34, 206, 188, 26, 13); ctx.fill();
    ctx.fillStyle = bar > 0.35 ? '#ffd34d' : '#ff8a5c';
    if (bar > 0.01) {
      ctx.beginPath(); ctx.roundRect(34, 206, Math.max(26, 188 * clamp01(bar)), 26, 13); ctx.fill();
    }
    // generic rows
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.beginPath(); ctx.roundRect(30, 272 + i * 62, 196, 46, 14); ctx.fill();
      ctx.fillStyle = ['#ffd34d', '#7fd8c8', '#ffb3a0'][i];
      ctx.beginPath(); ctx.arc(58, 295 + i * 62, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(84, 286 + i * 62, 92 - i * 18, 9);
      ctx.fillRect(84, 302 + i * 62, 58, 8);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.roundRect(88, 478, 80, 7, 4); ctx.fill();
  });
};

const getEnvelopeTex = (label: string): THREE.CanvasTexture => makeTex(`sahodEnv_${label}`, 384, 240, (ctx) => {
  ctx.fillStyle = '#f6ead0'; ctx.fillRect(0, 0, 384, 240);
  speckle(ctx, 384, 240, 160, 83, ['rgba(160,120,70,0.1)'], 2);
  ctx.strokeStyle = 'rgba(150,110,65,0.65)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(192, 128); ctx.lineTo(384, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 240); ctx.lineTo(150, 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(384, 240); ctx.lineTo(234, 118); ctx.stroke();
  // stamp
  ctx.fillStyle = '#c0392b'; ctx.fillRect(312, 18, 52, 62);
  ctx.fillStyle = '#f7d06b';
  ctx.beginPath(); ctx.arc(338, 49, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a2b'; ctx.textAlign = 'center';
  ctx.font = '900 40px Arial, sans-serif';
  ctx.fillText(label, 178, 196);
});

const getCoinFaceTex = (): THREE.CanvasTexture => makeTex('sahodCoinFace', 192, 192, (ctx) => {
  const g = ctx.createRadialGradient(70, 64, 10, 96, 96, 96);
  g.addColorStop(0, '#ffe89a'); g.addColorStop(0.62, '#f7c948'); g.addColorStop(1, '#d99a26');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 192, 192);
  ctx.strokeStyle = 'rgba(146,96,18,0.8)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(96, 96, 80, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,200,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(96, 96, 70, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8a5a10'; ctx.textAlign = 'center';
  ctx.font = '900 92px Arial, sans-serif';
  ctx.fillText('₱', 96, 132);
});

const getAtmScreenTex = (): THREE.CanvasTexture => makeTex('sahodAtmScreen', 256, 256, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#274b63'); g.addColorStop(1, '#16283a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#cfe8f5'; ctx.textAlign = 'center';
  ctx.font = '900 64px Arial, sans-serif';
  ctx.fillText('ATM', 128, 104);
  ctx.font = '700 26px Arial, sans-serif'; ctx.fillStyle = '#8fc3dd';
  ctx.fillText('24 ORAS', 128, 150);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.roundRect(48, 182, 160, 34, 8); ctx.fill();
});

const getSkyTex = (mood: 'dusk' | 'sunrise' | 'day' | 'night'): THREE.CanvasTexture =>
  makeTex(`sahodSky_${mood}`, 512, 512, (ctx) => {
    const stops: Record<string, string[]> = {
      dusk: ['#2c3558', '#6a4a6e', '#c96a52', '#f2a65e'],
      sunrise: ['#7fb2d9', '#c9d9e8', '#f7cf8e', '#ffb36b'],
      day: ['#6fb7e8', '#a8d4f0', '#dff0f7', '#f7ecd2'],
      night: ['#141a33', '#1f2748', '#2c3558', '#3a4066'],
    };
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    stops[mood].forEach((c, i) => g.addColorStop(i / 3, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
    if (mood === 'night' || mood === 'dusk') {
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(255,250,230,${0.35 + sr(i * 3.3) * 0.6})`;
        ctx.beginPath(); ctx.arc(sr(i * 1.9) * 512, sr(i * 2.7) * 300, 1 + sr(i) * 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f7ecd2';
      ctx.beginPath(); ctx.arc(418, 84, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = stops[mood][0];
      ctx.beginPath(); ctx.arc(436, 74, 26, 0, Math.PI * 2); ctx.fill();
    }
    // soft clouds
    for (let i = 0; i < 7; i++) {
      const x = sr(i * 17.3) * 512; const y = 50 + sr(i * 23.1) * 200;
      ctx.fillStyle = mood === 'night' ? 'rgba(200,210,240,0.10)' : 'rgba(255,252,245,0.5)';
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(x + k * 34 - 50, y + (k % 2) * 8, 42, 15, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

const getMirrorTex = (): THREE.CanvasTexture => makeTex('sahodMirror', 256, 384, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 256, 384);
  g.addColorStop(0, '#cfe4e2'); g.addColorStop(0.45, '#9fc4c6'); g.addColorStop(0.55, '#e8f2ec'); g.addColorStop(1, '#7fa8ad');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(30, 384); ctx.lineTo(150, 0); ctx.lineTo(205, 0); ctx.lineTo(95, 384);
  ctx.closePath(); ctx.fill();
  // faint warm room reflection blob (light, not a doubled character)
  const rg = ctx.createRadialGradient(128, 150, 8, 128, 150, 110);
  rg.addColorStop(0, 'rgba(255,214,140,0.55)'); rg.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, 256, 384);
});

// ---------------------------------------------------------------------------
// Small shared primitives
// ---------------------------------------------------------------------------
const Box: React.FC<{
  pos: V3; size: V3; color?: string; map?: THREE.Texture; matKey?: string;
  rot?: V3; outline?: boolean; edges?: boolean; emissive?: string;
}> = ({ pos, size, color = '#ffffff', map, matKey, rot, outline, edges = true, emissive }) => {
  const geo = useMemo(() => new THREE.BoxGeometry(...size), [size[0], size[1], size[2]]);
  const mat = map
    ? texMat(matKey ?? `box_${color}`, map, emissive ? { emissive } : undefined)
    : getToonMat(color, emissive ? { emissive, emissiveIntensity: 0.7 } : undefined);
  return (
    <group position={pos} rotation={rot}>
      {outline && (
        <mesh geometry={geo} scale={[1.05, 1.05, 1.05]}>
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
      <mesh geometry={geo} material={mat} />
      {edges && (
        <lineSegments>
          <edgesGeometry args={[geo]} />
          <lineBasicMaterial color={INK} transparent opacity={0.3} />
        </lineSegments>
      )}
    </group>
  );
};

const Cyl: React.FC<{
  pos: V3; r: number; h: number; color?: string; map?: THREE.Texture; matKey?: string;
  rot?: V3; r2?: number; outline?: boolean; seg?: number; open?: boolean; emissive?: string;
}> = ({ pos, r, h, color = '#ffffff', map, matKey, rot, r2, outline, seg = 22, open, emissive }) => {
  const mat = map ? texMat(matKey ?? `cyl_${color}`, map) : getToonMat(color, emissive ? { emissive, emissiveIntensity: 0.7 } : undefined);
  return (
    <group position={pos} rotation={rot}>
      {outline && (
        <mesh scale={[1.09, 1.03, 1.09]}>
          <cylinderGeometry args={[r2 ?? r, r, h, seg, 1, open]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
      <mesh material={mat}>
        <cylinderGeometry args={[r2 ?? r, r, h, seg, 1, open]} />
      </mesh>
    </group>
  );
};

const Sph: React.FC<{ pos: V3; r: number; color: string; scale?: V3; outline?: boolean; emissive?: string }> =
  ({ pos, r, color, scale, outline, emissive }) => (
    <group position={pos} scale={scale}>
      {outline && (
        <mesh scale={1.08}>
          <sphereGeometry args={[r, 18, 14]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
      <mesh material={getToonMat(color, emissive ? { emissive, emissiveIntensity: 0.8 } : undefined)}>
        <sphereGeometry args={[r, 18, 14]} />
      </mesh>
    </group>
  );

const Shadow: React.FC<{ pos: V3; size: [number, number]; opacity?: number }> = ({ pos, size, opacity = 0.34 }) => (
  <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]} scale={[size[0] * 2, size[1] * 2, 1]} renderOrder={1}>
    <circleGeometry args={[0.5, 24]} />
    <meshBasicMaterial color="#1c1a26" transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/** Soft translucent light shaft / glow card. */
const Glow: React.FC<{ pos: V3; size: [number, number]; color?: string; opacity?: number; rotZ?: number }> =
  ({ pos, size, color = '#ffd98a', opacity = 0.35, rotZ = 0 }) => (
    <mesh position={pos} rotation={[0, 0, rotZ]} renderOrder={3}>
      <planeGeometry args={size} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );

// Dust/bokeh motes removed in fix pass 3 (critic: bubbles read as defects).
const Dust: React.FC<{ frame: number; count?: number; center?: V3; opacity?: number }> = () => null;

/** Glowing peso coin. Origin at centre; face toward camera, spins on Y. */
export const Coin: React.FC<{
  position?: V3; rotation?: V3; scale?: number; glow?: number; spin?: number;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, glow: _glow = 0.6, spin = 0 }) => {
  void _glow; // halo disc removed pass 4 (bokeh)
  const mats = useMemo(() => {
    const side = getToonMat('#d99a26', { emissive: '#8a5a10', emissiveIntensity: 0.35 });
    const face = texMat('coinFace', getCoinFaceTex(), { emissive: '#a8741a', emissiveIntensity: 0.32 });
    return [side, face, face];
  }, []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group rotation={[0, spin, 0]}>
        <mesh material={mats} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.028, 28]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.07, 1.07, 0.8]}>
          <cylinderGeometry args={[0.1, 0.1, 0.028, 28]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} transparent opacity={0.55} />
        </mesh>
      </group>
    </group>
  );
};

/** Stack/pile of coins on a surface; count 0..14, deterministic jitter. */
export const CoinPile: React.FC<{ position?: V3; count?: number; scale?: number; glow?: number }> =
  ({ position = [0, 0, 0], count = 8, scale = 1, glow = 0.5 }) => (
    <group position={position} scale={scale}>
      <Shadow pos={[0, 0.004, 0.02]} size={[0.3, 0.16]} opacity={0.3} />
      {Array.from({ length: Math.max(0, Math.min(14, Math.round(count))) }, (_, i) => {
        const col = i % 3; const row = Math.floor(i / 3);
        return (
          <Coin key={i}
            position={[(col - 1) * 0.13 + (sr(i * 7.3) - 0.5) * 0.03, 0.02 + row * 0.032, (sr(i * 3.9) - 0.5) * 0.08]}
            rotation={[-Math.PI / 2 + (sr(i * 5.1) - 0.5) * 0.35, 0, sr(i * 9.7) * 3]}
            scale={0.82} glow={glow} />
        );
      })}
    </group>
  );

/** Phone with generic balance screen. Origin at centre (grip point). */
export const PhoneProp: React.FC<{
  position?: V3; rotation?: V3; scale?: number; balance?: number; bar?: number; glow?: number;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, balance = 0, bar = 0, glow = 0.7 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <Box pos={[0, 0, 0]} size={[0.25, 0.5, 0.04]} color="#22222e" outline edges={false} />
    <mesh position={[0, 0, 0.022]}>
      <planeGeometry args={[0.225, 0.465]} />
      <meshBasicMaterial map={getPhoneTex(balance, bar)} />
    </mesh>
    <mesh position={[0, 0.245, 0.012]}>
      <circleGeometry args={[0.012, 10]} />
      <meshBasicMaterial color="#3a3a4a" />
    </mesh>
  </group>
);

/** Pay envelope. Origin at centre (grip point). */
export const EnvelopeProp: React.FC<{
  position?: V3; rotation?: V3; scale?: number; label?: string; glow?: number;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, label = 'SAHOD', glow = 0.35 }) => {
  const mats = useMemo(() => {
    const side = getToonMat('#e8d9b8');
    const front = texMat(`env_${label}`, getEnvelopeTex(label));
    return [side, side, side, side, front, side];
  }, [label]);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={mats}>
        <boxGeometry args={[0.44, 0.275, 0.025]} />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(0.44, 0.275, 0.025)]} />
        <lineBasicMaterial color={INK} transparent opacity={0.4} />
      </lineSegments>
    </group>
  );
};

/** Glass savings jar with coins inside. Origin at base centre. */
export const JarProp: React.FC<{ position?: V3; scale?: number; fill?: number; glow?: number }> =
  ({ position = [0, 0, 0], scale = 1, fill = 0.3, glow = 0.5 }) => (
    <group position={position} scale={scale}>
      <Shadow pos={[0, 0.004, 0.02]} size={[0.2, 0.12]} opacity={0.3} />
      {Array.from({ length: Math.round(clamp01(fill) * 7) }, (_, i) => (
        <Coin key={i}
          position={[(sr(i * 6.3) - 0.5) * 0.13, 0.035 + i * 0.03, (sr(i * 4.1) - 0.5) * 0.06]}
          rotation={[-Math.PI / 2 + (sr(i * 8.9) - 0.5) * 0.5, 0, sr(i * 3.3) * 3]}
          scale={0.62} glow={glow} />
      ))}
      <mesh position={[0, 0.17, 0]}>
        <cylinderGeometry args={[0.135, 0.145, 0.34, 24, 1, true]} />
        <meshBasicMaterial color="#cfe8e4" transparent opacity={0.32} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <cylinderGeometry args={[0.145, 0.15, 0.025, 24]} />
        <meshBasicMaterial color="#a8c8c4" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.345, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.135, 0.014, 8, 28]} />
        <meshBasicMaterial color="#8fb5b0" />
      </mesh>
      <Glow pos={[-0.07, 0.2, 0.14]} size={[0.045, 0.24]} color="#ffffff" opacity={0.4} rotZ={0.12} />
    </group>
  );

/** Coffee cup with steam. Origin at centre (grip point). */
export const CupProp: React.FC<{ position?: V3; rotation?: V3; scale?: number; frame?: number; steam?: number }> =
  ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, frame = 0, steam = 1 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Cyl pos={[0, 0, 0]} r={0.085} r2={0.105} h={0.2} color="#f2ead8" outline seg={22} />
      <Cyl pos={[0, 0.02, 0]} r={0.107} h={0.07} color="#c0392b" seg={22} />
      <mesh position={[0, 0.102, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.098, 22]} />
        <meshBasicMaterial color="#4a2c18" />
      </mesh>
      <mesh position={[0.115, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.055, 0.014, 8, 20, Math.PI]} />
        <meshBasicMaterial color={INK} />
      </mesh>
      {steam > 0.02 && [0, 1].map((i) => {
        const ph = ((frame * 0.014 + i * 0.5) % 1);
        return (
          <mesh key={i} position={[Math.sin(frame * 0.06 + i * 2.4) * 0.03, 0.17 + ph * 0.2, 0]}
            scale={[0.55, 1.9, 1]} renderOrder={4}>
            <circleGeometry args={[0.02 + ph * 0.016, 10]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.32 * steam * (1 - ph)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );

/** Wallet, optionally open and empty. Origin at centre (grip point). */
export const WalletProp: React.FC<{ position?: V3; rotation?: V3; scale?: number; open?: number }> =
  ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, open = 0 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Box pos={[0, 0, 0]} size={[0.26, 0.18, 0.035]} color="#6b4226" outline edges={false} />
      <group position={[-0.13, 0, 0.01]} rotation={[0, -open * 1.9, 0]}>
        <Box pos={[0.13, 0, 0.012]} size={[0.26, 0.18, 0.02]} color="#7d4f2e" edges={false} />
        <Box pos={[0.13, 0.01, 0.026]} size={[0.2, 0.12, 0.006]} color="#e8dcc4" edges={false} />
      </group>
      <Box pos={[0, 0.055, 0.02]} size={[0.22, 0.045, 0.008]} color="#8a5a34" edges={false} />
    </group>
  );

/** Bank card. Origin at centre (grip point). */
export const CardProp: React.FC<{ position?: V3; rotation?: V3; scale?: number }> =
  ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Box pos={[0, 0, 0]} size={[0.3, 0.19, 0.014]} color="#2e6f6a" outline edges={false} />
      <Box pos={[0, 0.055, 0.009]} size={[0.3, 0.04, 0.004]} color="#1c242e" edges={false} />
      <Box pos={[-0.085, -0.03, 0.009]} size={[0.07, 0.055, 0.004]} color="#f7c948" edges={false} />
      {[0, 1, 2].map((i) => (
        <Box key={i} pos={[-0.06 + i * 0.075, -0.075, 0.009]} size={[0.055, 0.014, 0.004]} color="#dff0ec" edges={false} />
      ))}
    </group>
  );

/** Stack of school books. Origin at base centre. */
export const BookStack: React.FC<{ position?: V3; scale?: number; count?: number }> =
  ({ position = [0, 0, 0], scale = 1, count = 3 }) => {
    const cols = ['#c0392b', '#2e6f6a', '#e8a33d', '#3a5a8c'];
    return (
      <group position={position} scale={scale}>
        <Shadow pos={[0, 0.004, 0.02]} size={[0.24, 0.14]} opacity={0.3} />
        {Array.from({ length: count }, (_, i) => (
          <group key={i} position={[(sr(i * 7.7) - 0.5) * 0.03, 0.032 + i * 0.064, 0]} rotation={[0, (sr(i * 3.1) - 0.5) * 0.22, 0]}>
            <Box pos={[0, 0, 0]} size={[0.34, 0.062, 0.25]} color={cols[i % 4]} outline />
            <Box pos={[0.012, 0, 0]} size={[0.32, 0.046, 0.232]} color="#f6efdc" edges={false} />
            <Box pos={[-0.155, 0, 0]} size={[0.03, 0.064, 0.25]} color={cols[i % 4]} edges={false} />
          </group>
        ))}
      </group>
    );
  };

/** Glowing parcel / gift box (what others receive). Origin at centre. */
export const ParcelProp: React.FC<{ position?: V3; rotation?: V3; scale?: number; color?: string; glow?: number }> =
  ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, color = '#e8a33d', glow = 0.6 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Box pos={[0, 0, 0]} size={[0.34, 0.28, 0.26]} color={color} outline />
      <Box pos={[0, 0, 0]} size={[0.355, 0.285, 0.07]} color="#c0392b" edges={false} />
      <Box pos={[0, 0.145, 0]} size={[0.36, 0.03, 0.28]} color="#c0392b" edges={false} />
      <Sph pos={[-0.06, 0.19, 0]} r={0.055} color="#e2543e" scale={[1.3, 0.6, 0.8]} />
      <Sph pos={[0.06, 0.19, 0]} r={0.055} color="#e2543e" scale={[1.3, 0.6, 0.8]} />
    </group>
  );


/** Readable backpack (pass 4: was a grey blob): teal body, orange front
 *  pocket + flap, top handle, zipper, side bottle, shoulder straps.
 *  Origin at centre. */
export const BagProp: React.FC<{ position?: V3; rotation?: V3; scale?: number }> =
  ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) => (
    <group position={position} rotation={rotation} scale={scale}>
      <Shadow pos={[0, -0.24, 0.03]} size={[0.26, 0.15]} opacity={0.32} />
      <Box pos={[0, 0, 0]} size={[0.36, 0.46, 0.24]} color="#2e6f6a" outline />
      <Box pos={[0, 0.16, 0.125]} size={[0.37, 0.13, 0.03]} color="#245a56" outline />
      <Box pos={[0, -0.08, 0.145]} size={[0.25, 0.26, 0.07]} color="#e8a33d" outline />
      <Box pos={[0, 0.045, 0.185]} size={[0.25, 0.045, 0.02]} color="#c0392b" edges={false} />
      <Box pos={[0, 0.1, 0.135]} size={[0.3, 0.022, 0.015]} color="#f2ead8" edges={false} />
      <mesh position={[0, 0.27, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.075, 0.02, 8, 20, Math.PI]} />
        <meshToonMaterial color="#33333e" gradientMap={getToonGradientMap3()} />
      </mesh>
      {[-0.11, 0.11].map((x, i) => (
        <Box key={i} pos={[x, 0.02, -0.145]} size={[0.09, 0.4, 0.035]} color="#e8a33d" outline />
      ))}
      <Cyl pos={[0.215, -0.1, 0.02]} r={0.045} h={0.2} color="#7fd4f0" outline seg={14} />
      <Cyl pos={[0.215, 0.025, 0.02]} r={0.028} h={0.05} color="#2c3644" seg={12} />
      <Box pos={[-0.19, -0.14, 0.02]} size={[0.05, 0.18, 0.16]} color="#245a56" outline />
    </group>
  );

// ---------------------------------------------------------------------------
// Scene: Filipino home interior (living/dining room)
// ---------------------------------------------------------------------------
export interface SahodWorldState {
  light?: number;      // 0 dark night .. 1 warm bright
  bulb?: number;       // hanging bulb on 0..1
  fan?: boolean;       // electric fan spinning
  food?: number;       // family table set with food 0..1
  faucet?: number;     // water flowing 0..1
  clockH?: number;     // wall clock hour-hand angle (radians)
  mirror?: boolean;    // wall mirror visible
  emptyChair?: boolean; // foreground empty chair + untouched plate (nakalimutan)
  bed?: boolean;       // bed edge + pillow (night shots)
  windowsLit?: number; // house exterior lit windows 0..3
  sun?: number;        // sunrise amount 0..1 (street/house)
  jeepX?: number;      // jeepney x position (street/work window)
  atmCrack?: number;   // ATM silhouette crack/fade 0..1
  sky?: 'dusk' | 'sunrise' | 'day' | 'night';
}

const ElectricFan: React.FC<{ frame: number; pos: V3; on: boolean; scale?: number }> =
  ({ frame, pos, on, scale = 1 }) => {
    const spin = on ? frame * 1.15 : Math.sin(frame * 0.02) * 0.15;
    const headYaw = on ? Math.sin(frame * 0.045) * 0.5 : 0.15;
    return (
      <group position={pos} scale={scale}>
        <Shadow pos={[0, 0.005, 0.03]} size={[0.3, 0.18]} />
        <Cyl pos={[0, 0.03, 0]} r={0.19} h={0.06} color="#3a4a5c" outline />
        <Cyl pos={[0, 0.42, 0]} r={0.035} h={0.78} color="#5a6a7c" />
        <group position={[0, 0.92, 0]} rotation={[0, headYaw, 0]}>
          <Cyl pos={[0, 0, -0.09]} r={0.09} h={0.18} color="#3a4a5c" rot={[Math.PI / 2, 0, 0]} />
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, spin + (i * Math.PI * 2) / 3]}>
              <mesh position={[0.17, 0, 0]} rotation={[0, 0.5, 0.35]}>
                <circleGeometry args={[0.16, 14]} />
                <meshBasicMaterial color="#a8c4d4" transparent opacity={0.75} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
          {[0.34, 0.27, 0.19, 0.11].map((r, i) => (
            <mesh key={i} position={[0, 0, 0.045]} rotation={[0, 0, 0]}>
              <torusGeometry args={[r, 0.006, 6, 36]} />
              <meshBasicMaterial color="#2c3644" />
            </mesh>
          ))}
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <Box key={i} pos={[Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.045]}
                size={[0.34, 0.008, 0.008]} color="#2c3644" rot={[0, 0, a]} edges={false} />
            );
          })}
          <Sph pos={[0, 0, 0.06]} r={0.055} color="#e8a33d" outline />
        </group>
      </group>
    );
  };

const RiceCooker: React.FC<{ pos: V3; frame: number; steam?: number }> = ({ pos, frame, steam = 1 }) => (
  <group position={pos}>
    <Shadow pos={[0, 0.004, 0.02]} size={[0.24, 0.14]} opacity={0.3} />
    <Cyl pos={[0, 0.13, 0]} r={0.17} r2={0.15} h={0.26} color="#e8e2d4" outline seg={26} />
    <Cyl pos={[0, 0.13, 0]} r={0.172} h={0.07} color="#c0392b" seg={26} />
    <Sph pos={[0, 0.27, 0]} r={0.155} color="#f2ecdc" scale={[1, 0.42, 1]} outline />
    <Sph pos={[0, 0.335, 0]} r={0.035} color="#3a3a44" />
    <Box pos={[0, 0.1, 0.165]} size={[0.07, 0.045, 0.02]} color="#f7c948" emissive="#a8741a" edges={false} />
    {steam > 0.02 && [0, 1, 2].map((i) => {
      const ph = ((frame * 0.012 + i / 3) % 1);
      return (
        <mesh key={i} position={[Math.sin(frame * 0.05 + i * 2.2) * 0.05, 0.4 + ph * 0.3, 0]} renderOrder={4}>
          <circleGeometry args={[0.035 + ph * 0.05, 10]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.38 * steam * (1 - ph)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

const Chair: React.FC<{ pos: V3; rotY?: number; color?: string }> = ({ pos, rotY = 0, color = '#8a5a34' }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <Shadow pos={[0, 0.004, 0.02]} size={[0.26, 0.18]} opacity={0.3} />
    <Box pos={[0, 0.44, 0]} size={[0.44, 0.05, 0.42]} color={color} outline />
    {[[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].map(([x, z], i) => (
      <Box key={i} pos={[x, 0.22, z]} size={[0.045, 0.44, 0.045]} color={color} edges={false} />
    ))}
    <Box pos={[-0.19, 0.72, -0.19]} size={[0.045, 0.6, 0.045]} color={color} edges={false} />
    <Box pos={[0.19, 0.72, -0.19]} size={[0.045, 0.6, 0.045]} color={color} edges={false} />
    <Box pos={[0, 0.92, -0.19]} size={[0.43, 0.11, 0.04]} color={color} outline />
    <Box pos={[0, 0.7, -0.19]} size={[0.43, 0.08, 0.035]} color={color} edges={false} />
  </group>
);

const RoomScene: React.FC<{ frame: number; state: SahodWorldState; children?: React.ReactNode }> =
  ({ frame, state, children }) => {
    const light = clamp01(state.light ?? 0.8);
    const bulb = clamp01(state.bulb ?? light);
    const food = clamp01(state.food ?? 0);
    const faucet = clamp01(state.faucet ?? 0);
    const bulbSway = Math.sin(frame * 0.04) * 0.03;
    const curtainSway = Math.sin(frame * 0.05) * 0.04;
    return (
      <>
        <color attach="background" args={[mixCol('#232742', '#e8d3ac', light)]} />
        <ambientLight intensity={0.1 + light * 0.58} color={light > 0.45 ? '#ffe9c9' : '#93a7cc'} />
        <directionalLight position={[2.4, 4.2, 3.4]} intensity={0.06 + light * 1.3} color="#ffd9a0" />
        <directionalLight position={[-3, 2.4, 2.6]} intensity={0.05 + light * 0.28} color="#bcd4e8" />
        <hemisphereLight args={['#fff2dd', '#5a4a3a', 0.08 + light * 0.34]} />
        {bulb > 0.03 && <pointLight position={[-0.74, 2.0, -0.2]} intensity={bulb * 14} distance={6} color="#ffcf8a" />}

        {/* floor + rug */}
        <mesh position={[0, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7, 5.4]} />
          <meshStandardMaterial map={getWoodFloorTex()} roughness={0.42} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.012, 0.55]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[2.5, 1.6]} />
          <meshBasicMaterial map={getRugTex()} />
        </mesh>

        {/* back + side walls */}
        <Box pos={[0, 1.9, -1.62]} size={[7, 3.8, 0.12]} map={getWallpaperTex()} matKey="roomWall" edges={false} />
        <Box pos={[-2.15, 1.9, -0.4]} size={[0.12, 3.8, 2.6]} color="#dcc49c" edges={false} />
        <Box pos={[2.15, 1.9, -0.4]} size={[0.12, 3.8, 2.6]} color="#d4ba90" edges={false} />
        <Box pos={[0, 0.09, -1.53]} size={[7, 0.18, 0.06]} color="#8a5a34" edges={false} />

        {/* window left with curtains + light shaft */}
        <group position={[-1.0, 1.78, -1.5]}>
          <Box pos={[0, 0, 0]} size={[0.98, 1.3, 0.08]} color="#7a4e2c" outline />
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[0.84, 1.16]} />
            <meshBasicMaterial map={getSkyTex('night')} />
          </mesh>
          <mesh position={[0, 0, 0.047]}>
            <planeGeometry args={[0.84, 1.16]} />
            <meshBasicMaterial map={getSkyTex('day')} transparent opacity={clamp01((light - 0.3) / 0.45)} />
          </mesh>
          <Box pos={[0, 0, 0.06]} size={[0.045, 1.16, 0.03]} color="#7a4e2c" edges={false} />
          <Box pos={[0, 0, 0.06]} size={[0.84, 0.045, 0.03]} color="#7a4e2c" edges={false} />
          <group position={[-0.52, 0.68, 0.1]} rotation={[0, 0, curtainSway]}>
            <Box pos={[0.09, -0.62, 0]} size={[0.2, 1.3, 0.04]} color="#c96a52" edges={false} />
            <Box pos={[0.09, -0.62, 0.025]} size={[0.2, 0.16, 0.02]} color="#e8a33d" edges={false} />
          </group>
          <group position={[0.52, 0.68, 0.1]} rotation={[0, 0, -curtainSway]}>
            <Box pos={[-0.09, -0.62, 0]} size={[0.2, 1.3, 0.04]} color="#c96a52" edges={false} />
            <Box pos={[-0.09, -0.62, 0.025]} size={[0.2, 0.16, 0.02]} color="#e8a33d" edges={false} />
          </group>
          <Cyl pos={[0, 0.72, 0.1]} r={0.022} h={1.3} color="#8a5a34" rot={[0, 0, Math.PI / 2]} />
        </group>
        {light > 0.25 && (
          <Glow pos={[-0.72, 1.45, -0.9]} size={[1.5, 2.3]} opacity={0.13 * light} rotZ={0.42} />
        )}

        {/* door right (landlord door / home door) */}
        <group position={[1.04, 0, -1.5]}>
          <Box pos={[0, 1.06, 0]} size={[0.86, 2.12, 0.1]} color="#6b4226" outline />
          <mesh position={[0, 1.06, 0.055]}>
            <planeGeometry args={[0.72, 1.98]} />
            <meshBasicMaterial map={getDoorTex()} />
          </mesh>
          <Sph pos={[-0.29, 1.02, 0.1]} r={0.045} color="#f7c948" outline />
          <Box pos={[0, 2.18, 0.02]} size={[0.98, 0.1, 0.14]} color="#8a5a34" edges={false} />
        </group>

        {/* family photos + clock on back wall */}
        {[[-0.3, 1.86, 1], [0.12, 1.94, 2], [0.52, 1.84, 3]].map(([x, y, s], i) => (
          <group key={i} position={[x, y, -1.52]} rotation={[0, 0, (i - 1) * 0.03]}>
            <Box pos={[0, 0, 0]} size={[0.34, 0.42, 0.04]} color="#6b4226" outline />
            <mesh position={[0, 0, 0.025]}>
              <planeGeometry args={[0.28, 0.36]} />
              <meshBasicMaterial map={getPhotoTex(s)} />
            </mesh>
          </group>
        ))}
        <group position={[0.94, 1.98, -1.52]}>
          <Cyl pos={[0, 0, 0]} r={0.21} h={0.045} color="#f2ead8" rot={[Math.PI / 2, 0, 0]} outline />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <Box key={i} pos={[Math.sin(a) * 0.165, Math.cos(a) * 0.165, 0.028]}
              size={[0.014, i % 3 === 0 ? 0.045 : 0.026, 0.008]} color={INK} rot={[0, 0, -a]} edges={false} />;
          })}
          <group position={[0, 0, 0.035]} rotation={[0, 0, -(state.clockH ?? 0.6)]}>
            <Box pos={[0, 0.055, 0]} size={[0.022, 0.13, 0.008]} color={INK} edges={false} />
          </group>
          <group position={[0, 0, 0.04]} rotation={[0, 0, -((state.clockH ?? 0.6) * 12 % (Math.PI * 2))]}>
            <Box pos={[0, 0.08, 0]} size={[0.014, 0.18, 0.008]} color="#c0392b" edges={false} />
          </group>
          <Sph pos={[0, 0, 0.045]} r={0.02} color={INK} />
        </group>

        {/* hanging bulb */}
        <group position={[-0.74, 2.62, -0.35]} rotation={[0, 0, bulbSway]}>
          <Cyl pos={[0, -0.24, 0]} r={0.012} h={0.48} color="#2c2c38" />
          <Cyl pos={[0, -0.51, 0]} r={0.045} h={0.07} color="#3a3a44" />
          <Sph pos={[0, -0.64, 0]} r={0.075} color={mixCol('#b8bcc4', '#ffe6a8', bulb)}
            emissive="#ffb84d" outline />
          {bulb > 0.03 && (
            <mesh position={[0, -0.64, -0.04]} renderOrder={3}>
              <circleGeometry args={[0.13, 24]} />
              <meshBasicMaterial color="#ffcf8a" transparent opacity={0.16 * bulb} depthWrite={false} />
            </mesh>
          )}
        </group>

        {/* sink + faucet left (tubig beat) */}
        <group position={[-1.06, 0, -0.95]}>
          <Box pos={[0, 0.42, 0]} size={[0.72, 0.84, 0.55]} color="#7fa8a0" outline />
          <Box pos={[0, 0.87, 0]} size={[0.8, 0.06, 0.62]} color="#e8e2d4" outline />
          <Cyl pos={[0, 0.9, 0.02]} r={0.24} h={0.05} color="#b8c4c8" seg={24} />
          <Cyl pos={[0, 1.06, -0.18]} r={0.028} h={0.34} color="#9aa8b0" />
          <Cyl pos={[0, 1.22, -0.06]} r={0.026} h={0.28} color="#9aa8b0" rot={[Math.PI / 2, 0, 0]} />
          <Cyl pos={[0, 1.16, 0.07]} r={0.032} h={0.1} color="#7c8a92" />
          <Sph pos={[0.14, 1.1, -0.18]} r={0.04} color="#c0392b" outline />
          {faucet > 0.03 && (
            <>
              <mesh position={[0, 0.99, 0.07]} scale={[1, faucet, 1]}>
                <cylinderGeometry args={[0.02, 0.026, 0.26, 10]} />
                <meshBasicMaterial color="#7fd4f0" transparent opacity={0.75} />
              </mesh>
              {[0, 1, 2].map((i) => {
                const ph = ((frame * 0.03 + i / 3) % 1);
                return (
                  <mesh key={i} position={[0, 0.925, 0.07]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
                    <torusGeometry args={[0.05 + ph * 0.15, 0.008, 6, 24]} />
                    <meshBasicMaterial color="#bfeaf7" transparent opacity={0.7 * faucet * (1 - ph)} depthWrite={false} />
                  </mesh>
                );
              })}
            </>
          )}
        </group>

        {/* electric fan FG-left, plant FG-right (dressing, clear of subjects) */}
        <ElectricFan frame={frame} pos={[-1.14, 0, -0.42]} on={!!state.fan} scale={0.88} />
        <group position={[1.3, 0, -0.28]}>
          <Shadow pos={[0, 0.005, 0.03]} size={[0.3, 0.18]} />
          <Cyl pos={[0, 0.2, 0]} r={0.2} r2={0.26} h={0.4} color="#b0563a" outline seg={20} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2 + Math.sin(frame * 0.03 + i) * 0.05;
            return (
              <group key={i} position={[0, 0.42, 0]} rotation={[Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55]}>
                <mesh position={[0, 0.3, 0]}>
                  <coneGeometry args={[0.09, 0.62, 8]} />
                  <meshToonMaterial color={i % 2 ? '#4e7d3a' : '#5d8a48'} gradientMap={getToonGradientMap3()} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* dining table + chairs + rice cooker / food */}
        <group position={[0, 0, -0.28]}>
          <Shadow pos={[0, 0.006, 0.1]} size={[1.05, 0.42]} opacity={0.3} />
          <Box pos={[0, 0.66, 0]} size={[1.7, 0.07, 0.85]} map={getWoodFloorTex()} matKey="tableWood" outline />
          {[[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]].map(([x, z], i) => (
            <Box key={i} pos={[x, 0.32, z]} size={[0.07, 0.64, 0.07]} color="#6b4226" edges={false} />
          ))}
          <Box pos={[0, 0.705, 0]} size={[1.5, 0.015, 0.62]} color="#f2e6cc" edges={false} />
          {food > 0.03 && <Box pos={[0, 0.615, 0.44]} size={[1.66, 0.07, 0.03]} color="#d98a6a" edges={false} />}
          <RiceCooker pos={[0.52, 0.7, -0.12]} frame={frame} steam={food} />
          {food > 0.03 && (
            <group scale={food}>
              {[[-0.55, 0.12], [-0.12, -0.16], [0.08, 0.18]].map(([x, z], i) => (
                <group key={i} position={[x, 0.715, z]}>
                  <Cyl pos={[0, 0.015, 0]} r={0.16} h={0.03} color="#f6efdc" outline seg={22} />
                  <Sph pos={[0, 0.045, 0]} r={0.11} color={['#e8a33d', '#c96a52', '#7fae5e'][i]} scale={[1, 0.45, 1]} />
                  <Sph pos={[0.05, 0.07, 0.03]} r={0.045} color="#f7e8c8" scale={[1, 0.6, 1]} />
                </group>
              ))}
              <Cyl pos={[-0.32, 0.78, -0.2]} r={0.09} h={0.16} color="#9fc4c6" outline seg={18} />
              {[[-0.55, 0.12], [-0.12, -0.16], [0.08, 0.18]].map(([x, z], pi) => [0, 1].map((wi) => {
                const ph = ((frame * 0.016 + pi * 0.37 + wi * 0.5) % 1);
                return (
                  <mesh key={`${pi}-${wi}`} position={[x + Math.sin(frame * 0.07 + pi * 2 + wi * 3) * 0.035, 0.86 + ph * 0.3, z]}
                    scale={[0.55, 2.0, 1]} renderOrder={4}>
                    <circleGeometry args={[0.03 + ph * 0.022, 10]} />
                    <meshBasicMaterial color="#ffffff" transparent opacity={0.42 * (1 - ph)} depthWrite={false} />
                  </mesh>
                );
              }))}
            </group>
          )}
        </group>
        <Chair pos={[-0.56, 0, -0.82]} rotY={0} />
        <Chair pos={[0, 0, -0.86]} rotY={0} />
        <Chair pos={[0.56, 0, -0.82]} rotY={0} />
        <Chair pos={[1.08, 0, 0.06]} rotY={Math.PI} />

        {/* mirror (nakalimutan) */}
        {state.mirror && (
          <group position={[0.46, 1.52, -1.4]}>
            <Box pos={[0, 0, 0]} size={[0.58, 1.16, 0.05]} color="#2e6f6a" outline />
            <mesh position={[0, 0, 0.03]}>
              <planeGeometry args={[0.47, 1.05]} />
              <meshBasicMaterial map={getMirrorTex()} />
            </mesh>
            <Box pos={[0, 0.62, 0.02]} size={[0.64, 0.06, 0.07]} color="#e8a33d" edges={false} />
            <Box pos={[-0.22, -0.82, 0]} size={[0.05, 0.52, 0.05]} color="#2e6f6a" edges={false} />
            <Box pos={[0.22, -0.82, 0]} size={[0.05, 0.52, 0.05]} color="#2e6f6a" edges={false} />
          </group>
        )}
        {state.emptyChair && (
          <>
            <Chair pos={[0.46, 0, 0.42]} rotY={Math.PI + 0.28} color="#7a5a3a" />
            {/* untouched plate + glass at the empty place */}
            <group position={[0.42, 0.715, -0.02]}>
              <Cyl pos={[0, 0.015, 0]} r={0.15} h={0.03} color="#f6efdc" outline seg={22} />
              <Cyl pos={[0.2, 0.07, 0.05]} r={0.045} h={0.14} color="#cfe4e2" outline seg={14} />
            </group>
          </>
        )}

        {/* bed edge (gabing pagod) */}
        {state.bed && (
          <group position={[0.95, 0, 0.15]} rotation={[0, -0.12, 0]}>
            <Shadow pos={[0, 0.006, 0.05]} size={[0.75, 0.4]} opacity={0.3} />
            <Box pos={[0, 0.24, 0]} size={[1.35, 0.34, 0.85]} color="#5a6a8c" outline />
            <Box pos={[0, 0.44, 0]} size={[1.3, 0.09, 0.8]} color="#8fa8c8" edges={false} />
            <Box pos={[-0.42, 0.53, 0]} size={[0.42, 0.13, 0.55]} color="#f2ead8" outline />
            <Box pos={[0.28, 0.47, 0]} size={[0.72, 0.07, 0.82]} color="#c96a52" edges={false} />
            <Box pos={[-0.72, 0.55, 0]} size={[0.08, 0.95, 0.85]} color="#6b4226" outline />
          </group>
        )}

        <Dust frame={frame} opacity={0.16 + light * 0.3} />
        {children}
      </>
    );
  };

// ---------------------------------------------------------------------------
// Jeepney (hint vehicle, background) + tricycle silhouette
// ---------------------------------------------------------------------------
const Jeepney: React.FC<{ pos: V3; frame: number; scale?: number; color?: string }> =
  ({ pos, frame, scale = 1, color = '#e8a33d' }) => {
    const bob = Math.abs(Math.sin(frame * 0.32)) * 0.018;
    return (
      <group position={[pos[0], pos[1] + bob, pos[2]]} scale={scale}>
        <Shadow pos={[0, 0.01, 0.05]} size={[1.15, 0.3]} opacity={0.32} />
        <Box pos={[0, 0.52, 0]} size={[2.1, 0.72, 0.72]} color={color} outline />
        <Box pos={[0, 0.98, 0]} size={[2.2, 0.16, 0.8]} color="#c0392b" outline />
        <Box pos={[0.95, 0.42, 0]} size={[0.42, 0.5, 0.68]} color="#d98a2e" outline />
        {[-0.78, -0.42, -0.06, 0.3, 0.66].map((x, i) => (
          <Box key={i} pos={[x, 0.68, 0.37]} size={[0.28, 0.34, 0.03]} color="#bfe3ee" edges={false} />
        ))}
        <Box pos={[1.17, 0.58, 0.2]} size={[0.03, 0.3, 0.3]} color="#bfe3ee" edges={false} />
        <Box pos={[0, 0.3, 0.37]} size={[2.05, 0.12, 0.03]} color="#2e6f6a" edges={false} />
        {[-0.72, 0.72].map((x, i) => (
          <group key={i} position={[x, 0.2, 0.34]} rotation={[0, 0, -frame * 0.14]}>
            <Cyl pos={[0, 0, 0]} r={0.2} h={0.1} color="#22222e" rot={[Math.PI / 2, 0, 0]} outline seg={20} />
            <Cyl pos={[0, 0, 0.055]} r={0.09} h={0.03} color="#d8dde2" rot={[Math.PI / 2, 0, 0]} seg={16} />
          </group>
        ))}
        <Sph pos={[1.18, 0.36, 0.26]} r={0.055} color="#ffe6a8" emissive="#ffb84d" />
        <Sph pos={[1.18, 0.36, -0.26]} r={0.055} color="#ffe6a8" emissive="#ffb84d" />
      </group>
    );
  };

// ---------------------------------------------------------------------------
// Scene: street with sari-sari store (night / sunrise)
// ---------------------------------------------------------------------------
const StreetScene: React.FC<{ frame: number; state: SahodWorldState; children?: React.ReactNode }> =
  ({ frame, state, children }) => {
    const sun = clamp01(state.sun ?? 0);
    const light = clamp01(state.light ?? (0.25 + sun * 0.75));
    const sky = state.sky ?? (sun > 0.4 ? 'sunrise' : 'night');
    const lampFlicker = 0.94 + Math.sin(frame * 0.11) * 0.05 + Math.sin(frame * 0.031) * 0.03;
    return (
      <>
        <color attach="background" args={[mixCol('#1d2340', '#f2cf9e', sun)]} />
        <ambientLight intensity={0.34 + light * 0.45} color={sun > 0.4 ? '#ffe4bc' : '#aebfe0'} />
        <directionalLight position={[3, 4.4, 3.2]} intensity={0.3 + light * 1.2} color={sun > 0.4 ? '#ffcf8a' : '#8fa8d8'} />
        <hemisphereLight args={['#dfeaf5', '#4a4438', 0.3 + light * 0.25]} />
        <pointLight position={[0.62, 1.9, -0.55]} intensity={10 * (1 - sun * 0.55)} distance={5} color="#ffcf8a" />

        {/* sky + sun disc + distant houses */}
        <mesh position={[0, 2.6, -3.4]}>
          <planeGeometry args={[11, 5.6]} />
          <meshBasicMaterial map={getSkyTex('night')} />
        </mesh>
        <mesh position={[0, 2.6, -3.38]}>
          <planeGeometry args={[11, 5.6]} />
          <meshBasicMaterial map={getSkyTex(sky === 'night' ? 'sunrise' : sky)} transparent opacity={clamp01(sun * 1.15)} />
        </mesh>
        {sun > 0.03 && (
          <group position={[1.35, 0.7 + sun * 1.5, -3.2]}>
            <mesh renderOrder={1}>
              <circleGeometry args={[0.5, 28]} />
              <meshBasicMaterial color="#ffcf5c" transparent opacity={0.22 * sun} depthWrite={false} />
            </mesh>
            <mesh>
              <circleGeometry args={[0.4, 28]} />
              <meshBasicMaterial color="#ffe6a8" />
            </mesh>
          </group>
        )}
        {[[-2.3, 0.75, '#3a4066'], [-1.45, 0.6, '#454a72'], [2.15, 0.8, '#3a4066']].map(([x, h, c], i) => (
          <group key={i} position={[x as number, 0, -2.5]}>
            <Box pos={[0, (h as number) / 2 + 0.35, 0]} size={[0.95, (h as number) + 0.7, 0.5]} color={c as string} edges={false} />
            <Box pos={[0, (h as number) + 0.85, 0]} size={[1.1, 0.12, 0.62]} color="#2c3049" rot={[0, 0, 0.06]} edges={false} />
            <Box pos={[-0.2, 0.75, 0.26]} size={[0.2, 0.26, 0.03]} color="#ffcf8a" emissive="#a8741a" edges={false} />
            <Box pos={[0.22, 0.55, 0.26]} size={[0.18, 0.22, 0.03]} color="#ffe6a8" emissive="#a8741a" edges={false} />
          </group>
        ))}

        {/* ground: sidewalk + road */}
        <mesh position={[0, 0, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 3.4]} />
          <meshStandardMaterial map={getConcreteTex()} roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.015, -1.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 1.5]} />
          <meshStandardMaterial map={getGrassTex()} roughness={0.9} />
        </mesh>
        <Box pos={[0, 0.035, -0.32]} size={[8, 0.07, 0.14]} color="#c8cdd2" edges={false} />

        {/* jeepney passing behind */}
        <Jeepney pos={[state.jeepX ?? -2.6, 0.02, -1.75]} frame={frame} scale={0.82} />

        {/* sari-sari store right-of-centre */}
        <group position={[0.34, 0, -1.28]}>
          <Shadow pos={[0, 0.01, 0.45]} size={[1.05, 0.4]} opacity={0.3} />
          <Box pos={[0, 1.12, 0]} size={[1.85, 2.24, 0.7]} color="#e0cfa8" outline />
          <Box pos={[0, 2.34, 0.08]} size={[2.05, 0.16, 0.95]} map={getRoofTex()} matKey="storeRoof" outline />
          <mesh position={[0, 2.02, 0.37]}>
            <planeGeometry args={[1.34, 0.34]} />
            <meshBasicMaterial map={getSignTex()} />
          </mesh>
          {/* shop window with packets */}
          <Box pos={[-0.28, 1.18, 0.36]} size={[1.06, 1.1, 0.05]} color="#3a2c20" outline />
          <mesh position={[-0.28, 1.18, 0.39]}>
            <planeGeometry args={[0.96, 1.0]} />
            <meshBasicMaterial color={mixCol('#ffe2ae', '#fff3d8', sun)} />
          </mesh>
          <mesh position={[-0.28, 1.18, 0.395]} renderOrder={2}>
            <planeGeometry args={[1.1, 1.14]} />
            <meshBasicMaterial color="#ffcf8a" transparent opacity={0.14 * (1 - sun * 0.75)} depthWrite={false} />
          </mesh>
          {[0, 1, 2].map((row) => (
            <group key={row}>
              <Box pos={[-0.28, 0.82 + row * 0.34, 0.41]} size={[0.96, 0.03, 0.03]} color="#8a5a34" edges={false} />
              {Array.from({ length: 7 }, (_, i) => (
                <Box key={i}
                  pos={[-0.68 + i * 0.135, 0.94 + row * 0.34 + Math.sin(frame * 0.05 + i + row * 3) * 0.004, 0.415]}
                  size={[0.105, 0.2, 0.02]}
                  color={['#c0392b', '#e8a33d', '#2e6f6a', '#e66c84', '#3a5a8c', '#7fae5e', '#f2d06b'][(i + row * 2) % 7]}
                  edges={false} />
              ))}
            </group>
          ))}
          {/* window bars */}
          {Array.from({ length: 6 }, (_, i) => (
            <Box key={i} pos={[-0.72 + i * 0.176, 1.18, 0.44]} size={[0.018, 1.08, 0.018]} color="#2c3644" edges={false} />
          ))}
          <Box pos={[-0.28, 1.18, 0.44]} size={[1.04, 0.02, 0.018]} color="#2c3644" edges={false} />
          {/* door + counter */}
          <Box pos={[0.58, 0.92, 0.36]} size={[0.52, 1.84, 0.06]} color="#2e6f6a" outline />
          <Box pos={[0.58, 1.42, 0.4]} size={[0.36, 0.62, 0.03]} color="#bfe3ee" edges={false} />
          <Sph pos={[0.4, 0.92, 0.42]} r={0.035} color="#f7c948" />
          <Box pos={[-0.28, 0.58, 0.52]} size={[1.15, 0.07, 0.34]} map={getWoodFloorTex()} matKey="counterWood" outline />
          {/* crates + bottles beside store */}
          <Box pos={[-1.08, 0.2, 0.35]} size={[0.44, 0.4, 0.4]} color="#c96a52" outline />
          <Box pos={[-1.05, 0.58, 0.33]} size={[0.4, 0.36, 0.38]} color="#2e6f6a" outline rot={[0, 0.16, 0]} />
          {[0, 1, 2].map((i) => (
            <Cyl key={i} pos={[-0.72 + i * 0.14, 0.72, 0.55]} r={0.045} h={0.2}
              color={['#c0392b', '#e8a33d', '#7fae5e'][i]} outline seg={14} />
          ))}
          {/* awning */}
          <Box pos={[0, 1.78, 0.62]} size={[1.95, 0.045, 0.62]} map={getAwningTex()} matKey="awning" rot={[0.34, 0, 0]} outline />
        </group>

        {/* street lamp left */}
        <group position={[-1.28, 0, -0.55]}>
          <Shadow pos={[0, 0.01, 0.05]} size={[0.28, 0.16]} />
          <Cyl pos={[0, 1.15, 0]} r={0.04} h={2.3} color="#2c3644" />
          <Cyl pos={[0.22, 2.32, 0]} r={0.03} h={0.5} color="#2c3644" rot={[0, 0, Math.PI / 2.3]} />
          <Sph pos={[0.42, 2.42, 0]} r={0.09} color="#ffe6a8" emissive="#ffb84d" outline />
          <mesh position={[0.42, 2.42, -0.04]} renderOrder={3}>
            <circleGeometry args={[0.14, 24]} />
            <meshBasicMaterial color="#ffcf8a" transparent opacity={0.15 * lampFlicker * (1 - sun * 0.7)} depthWrite={false} />
          </mesh>
          <Glow pos={[0.42, 1.5, 0.05]} size={[0.85, 2.0]} opacity={0.1 * lampFlicker * (1 - sun * 0.7)} />
        </group>

        {/* power pole + wires */}
        <group position={[-1.85, 0, -1.9]}>
          <Cyl pos={[0, 1.7, 0]} r={0.055} h={3.4} color="#4a3a2c" />
          <Box pos={[0, 3.05, 0]} size={[0.85, 0.07, 0.07]} color="#4a3a2c" edges={false} />
        </group>
        {[3.05, 2.88].map((y, i) => (
          <mesh key={i} position={[0.4, y, -1.95]} rotation={[0, 0, 0.035]}>
            <planeGeometry args={[5.4, 0.016]} />
            <meshBasicMaterial color="#1c1a26" transparent opacity={0.65} />
          </mesh>
        ))}

        <Dust frame={frame} opacity={0.14 + sun * 0.25} center={[0, 1.6, -0.4]} />
        {children}
      </>
    );
  };

// ---------------------------------------------------------------------------
// Scene: house exterior at dusk (windows light one by one)
// ---------------------------------------------------------------------------
const HouseScene: React.FC<{ frame: number; state: SahodWorldState; children?: React.ReactNode }> =
  ({ frame, state, children }) => {
    const lit = state.windowsLit ?? 0;
    const sun = clamp01(state.sun ?? 0);
    return (
      <>
        <color attach="background" args={[mixCol('#2c3558', '#f2cf9e', sun)]} />
        <ambientLight intensity={0.42 + sun * 0.35} color="#ffe4bc" />
        <directionalLight position={[2.6, 4.2, 3.2]} intensity={0.55 + sun * 0.8} color="#ffcf8a" />
        <hemisphereLight args={['#dfeaf5', '#4a4438', 0.4]} />
        <mesh position={[0, 2.6, -3.4]}>
          <planeGeometry args={[11, 5.6]} />
          <meshBasicMaterial map={getSkyTex('dusk')} />
        </mesh>
        <mesh position={[0, 2.6, -3.38]}>
          <planeGeometry args={[11, 5.6]} />
          <meshBasicMaterial map={getSkyTex('sunrise')} transparent opacity={clamp01(sun * 1.2)} />
        </mesh>
        {sun > 0.03 && (
          <group position={[-1.5, 0.8 + sun * 1.4, -3.2]}>
            <mesh><circleGeometry args={[0.42, 28]} /><meshBasicMaterial color="#ffe6a8" /></mesh>
            <mesh renderOrder={1}><circleGeometry args={[0.54, 28]} />
              <meshBasicMaterial color="#ffcf5c" transparent opacity={0.2 * sun} depthWrite={false} /></mesh>
          </group>
        )}
        <mesh position={[0, 0, 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 4.6]} />
          <meshStandardMaterial map={getGrassTex()} roughness={0.9} />
        </mesh>
        {/* path */}
        <mesh position={[0.1, 0.012, 0.7]} rotation={[-Math.PI / 2, 0, 0.04]} renderOrder={1}>
          <planeGeometry args={[0.85, 2.6]} />
          <meshStandardMaterial map={getConcreteTex()} roughness={0.6} />
        </mesh>

        {/* house */}
        <group position={[0.05, 0, -1.55]}>
          <Shadow pos={[0, 0.01, 0.55]} size={[1.5, 0.45]} opacity={0.3} />
          <Box pos={[0, 1.05, 0]} size={[2.5, 2.1, 0.8]} color="#e8dcc0" outline />
          <Box pos={[0, 0.28, 0.41]} size={[2.5, 0.56, 0.03]} color="#c9a87a" edges={false} />
          {/* roof */}
          <Box pos={[-0.72, 2.28, 0]} size={[1.6, 0.1, 1.15]} map={getRoofTex()} matKey="houseRoof" rot={[0, 0, 0.44]} outline />
          <Box pos={[0.72, 2.28, 0]} size={[1.6, 0.1, 1.15]} map={getRoofTex()} matKey="houseRoof" rot={[0, 0, -0.44]} outline />
          <Box pos={[0, 2.63, 0]} size={[0.34, 0.11, 1.18]} color="#7e4232" outline />
          {/* door centre */}
          <Box pos={[0.05, 0.82, 0.42]} size={[0.62, 1.64, 0.07]} color="#2e6f6a" outline />
          <Box pos={[0.05, 1.28, 0.46]} size={[0.4, 0.55, 0.03]} color={mixCol('#9fc4c6', '#ffe2ae', clamp01(lit - 2))} emissive="#a8741a" edges={false} />
          <Sph pos={[0.28, 0.82, 0.48]} r={0.04} color="#f7c948" />
          {/* windows light up one by one */}
          {[[-0.82, 1.32], [0.88, 1.32], [-0.82, 0.62]].map(([x, y], i) => {
            const on = clamp01(lit - i);
            return (
              <group key={i} position={[x, y, 0.42]}>
                <Box pos={[0, 0, 0]} size={[0.58, 0.68, 0.06]} color="#7a4e2c" outline />
                <mesh position={[0, 0, 0.035]}>
                  <planeGeometry args={[0.48, 0.58]} />
                  <meshBasicMaterial color={mixCol('#46506e', '#ffd98a', on)} />
                </mesh>
                {on > 0.03 && (
                  <mesh position={[0, 0, 0.02]} renderOrder={3}>
                    <circleGeometry args={[0.26, 24]} />
                    <meshBasicMaterial color="#ffcf8a" transparent opacity={0.13 * on} depthWrite={false} />
                  </mesh>
                )}
                <Box pos={[0, 0, 0.045]} size={[0.035, 0.58, 0.02]} color="#7a4e2c" edges={false} />
                <Box pos={[0, 0, 0.045]} size={[0.48, 0.035, 0.02]} color="#7a4e2c" edges={false} />
                {/* curtain silhouettes when lit */}
                {on > 0.5 && (
                  <>
                    <Box pos={[-0.17, 0, 0.042]} size={[0.13, 0.58, 0.01]} color="#c96a52" edges={false} />
                    <Box pos={[0.17, 0, 0.042]} size={[0.13, 0.58, 0.01]} color="#c96a52" edges={false} />
                  </>
                )}
              </group>
            );
          })}
          {/* porch bulb */}
          <Sph pos={[0.05, 1.92, 0.55]} r={0.06} color={mixCol('#b8bcc4', '#ffe6a8', clamp01(lit))} emissive="#ffb84d" outline />
          {lit > 0.03 && (
            <mesh position={[0.05, 1.92, 0.5]} renderOrder={3}>
              <circleGeometry args={[0.19, 24]} />
              <meshBasicMaterial color="#ffcf8a" transparent opacity={0.2 * clamp01(lit)} depthWrite={false} />
            </mesh>
          )}
          {/* plants + fence */}
          {[-1.05, -0.55, 0.75, 1.15].map((x, i) => (
            <group key={i} position={[x, 0, 0.62]}>
              <Cyl pos={[0, 0.13, 0]} r={0.13} r2={0.17} h={0.26} color="#b0563a" outline seg={16} />
              {[0, 1, 2, 3].map((k) => (
                <mesh key={k} position={[Math.sin(k * 1.7 + i) * 0.07, 0.42, 0]}
                  rotation={[Math.sin(k * 2.1) * 0.4, 0, Math.cos(k * 1.7) * 0.4]}>
                  <coneGeometry args={[0.07, 0.42, 8]} />
                  <meshToonMaterial color={k % 2 ? '#4e7d3a' : '#5d8a48'} gradientMap={getToonGradientMap3()} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
        {[-1.55, -1.15, 1.35, 1.75].map((x, i) => (
          <Box key={i} pos={[x, 0.34, -0.55]} size={[0.09, 0.68, 0.06]} color="#a8835c" outline rot={[0, 0, (i % 2 ? 1 : -1) * 0.02]} />
        ))}
        <Box pos={[-1.35, 0.5, -0.55]} size={[0.85, 0.07, 0.05]} color="#a8835c" edges={false} />
        <Box pos={[1.55, 0.5, -0.55]} size={[0.85, 0.07, 0.05]} color="#a8835c" edges={false} />
        <Dust frame={frame} opacity={0.2} center={[0, 1.5, -0.3]} />
        {children}
      </>
    );
  };

// ---------------------------------------------------------------------------
// Scene: classroom (kapatid studying)
// ---------------------------------------------------------------------------
const SchoolScene: React.FC<{ frame: number; state: SahodWorldState; children?: React.ReactNode }> =
  ({ frame, state, children }) => {
    const light = clamp01(state.light ?? 0.85);
    return (
      <>
        <color attach="background" args={['#e8e0c4']} />
        <ambientLight intensity={0.4 + light * 0.45} color="#fff2dd" />
        <directionalLight position={[2.6, 4.2, 3.2]} intensity={0.4 + light * 1.05} color="#ffd9a0" />
        <hemisphereLight args={['#fff2dd', '#5a6a5e', 0.4]} />
        <pointLight position={[0.55, 1.35, 0.1]} intensity={7} distance={4} color="#ffcf8a" />
        <mesh position={[0, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7, 5.2]} />
          <meshStandardMaterial map={getWoodFloorTex()} roughness={0.5} />
        </mesh>
        <Box pos={[0, 1.9, -1.62]} size={[7, 3.8, 0.12]} color="#efe3c2" edges={false} />
        <Box pos={[0, 0.62, -1.55]} size={[7, 1.24, 0.06]} color="#5d8a6e" edges={false} />
        <Box pos={[0, 1.26, -1.54]} size={[7, 0.05, 0.06]} color="#8a5a34" edges={false} />
        {/* blackboard */}
        <group position={[-0.28, 1.86, -1.5]}>
          <Box pos={[0, 0, 0]} size={[1.72, 1.22, 0.07]} color="#7a4e2c" outline />
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[1.6, 1.1]} />
            <meshBasicMaterial map={getBlackboardTex()} />
          </mesh>
          <Box pos={[0, -0.66, 0.06]} size={[1.68, 0.05, 0.12]} color="#8a5a34" edges={false} />
          <Box pos={[-0.6, -0.62, 0.1]} size={[0.16, 0.03, 0.04]} color="#ffffff" edges={false} />
          <Box pos={[0.45, -0.62, 0.1]} size={[0.2, 0.05, 0.06]} color="#5a4632" edges={false} />
        </group>
        {/* window right */}
        <group position={[1.18, 1.9, -1.52]}>
          <Box pos={[0, 0, 0]} size={[0.82, 1.25, 0.08]} color="#7a4e2c" outline />
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[0.7, 1.13]} />
            <meshBasicMaterial map={getSkyTex('day')} />
          </mesh>
          <Box pos={[0, 0, 0.06]} size={[0.04, 1.13, 0.03]} color="#7a4e2c" edges={false} />
          <Box pos={[0, 0.1, 0.06]} size={[0.7, 0.04, 0.03]} color="#7a4e2c" edges={false} />
        </group>
        {/* bunting */}
        {Array.from({ length: 9 }, (_, i) => {
          const x = -1.5 + i * 0.375;
          const y = 2.72 - Math.sin((i / 8) * Math.PI) * 0.16 + Math.sin(frame * 0.05 + i) * 0.012;
          return (
            <mesh key={i} position={[x, y, -1.42]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.11, 0.24, 3]} />
              <meshToonMaterial color={['#c0392b', '#e8a33d', '#2e6f6a', '#3a5a8c'][i % 4]} gradientMap={getToonGradientMap3()} />
            </mesh>
          );
        })}
        {/* alphabet poster */}
        <group position={[-1.5, 1.92, -1.52]} rotation={[0, 0, -0.03]}>
          <Box pos={[0, 0, 0]} size={[0.62, 0.8, 0.03]} color="#f6efdc" outline />
          {['#c0392b', '#e8a33d', '#2e6f6a', '#3a5a8c'].map((c, r) => (
            <group key={r}>
              {[0, 1, 2].map((col) => (
                <Box key={col} pos={[-0.18 + col * 0.18, 0.26 - r * 0.17, 0.02]} size={[0.13, 0.13, 0.01]} color={c} edges={false} />
              ))}
            </group>
          ))}
        </group>
        {/* school desk + lamp + books (kapatid sits/stands behind) */}
        <group position={[0.18, 0, -0.18]}>
          <Shadow pos={[0, 0.006, 0.08]} size={[0.85, 0.36]} opacity={0.3} />
          <Box pos={[0, 0.68, 0]} size={[1.45, 0.07, 0.72]} map={getWoodFloorTex()} matKey="deskWood" outline />
          {[[-0.66, -0.3], [0.66, -0.3], [-0.66, 0.3], [0.66, 0.3]].map(([x, z], i) => (
            <Box key={i} pos={[x, 0.33, z]} size={[0.06, 0.66, 0.06]} color="#5a4632" edges={false} />
          ))}
          {/* open notebook */}
          <group position={[-0.08, 0.725, 0.05]} rotation={[0, 0.14, 0]}>
            <Box pos={[-0.14, 0, 0]} size={[0.28, 0.018, 0.36]} color="#ffffff" outline rot={[0, 0, 0.05]} />
            <Box pos={[0.14, 0, 0]} size={[0.28, 0.018, 0.36]} color="#fdf8ec" outline rot={[0, 0, -0.05]} />
            {[0, 1, 2, 3].map((i) => (
              <Box key={i} pos={[-0.14, 0.014, -0.11 + i * 0.07]} size={[0.2, 0.004, 0.016]} color="#9fc4d4" edges={false} />
            ))}
            {[0, 1, 2].map((i) => (
              <Box key={i} pos={[0.14, 0.014, -0.08 + i * 0.07]} size={[0.18, 0.004, 0.016]} color="#9fc4d4" edges={false} />
            ))}
          </group>
          <BookStack position={[-0.52, 0.715, -0.14]} count={3} scale={0.92} />
          {/* desk lamp */}
          <group position={[0.55, 0.715, -0.16]}>
            <Cyl pos={[0, 0.025, 0]} r={0.11} h={0.05} color="#2e6f6a" outline seg={18} />
            <Cyl pos={[-0.05, 0.24, 0]} r={0.02} h={0.48} color="#2e6f6a" rot={[0, 0, 0.32]} />
            <group position={[-0.14, 0.5, 0]} rotation={[0, 0, 0.7]}>
              <Cyl pos={[0, 0, 0]} r={0.07} r2={0.13} h={0.18} color="#e8a33d" outline seg={20} open />
              <Sph pos={[0, -0.07, 0]} r={0.05} color="#ffe6a8" emissive="#ffb84d" />
            </group>
            <mesh position={[-0.2, 0.42, 0.03]} renderOrder={3}>
              <circleGeometry args={[0.13, 24]} />
              <meshBasicMaterial color="#ffcf8a" transparent opacity={0.14} depthWrite={false} />
            </mesh>
          </group>
          {/* pencil cup + backpack */}
          <Cyl pos={[0.34, 0.78, 0.16]} r={0.06} h={0.13} color="#c0392b" outline seg={16} />
          {[0, 1, 2].map((i) => (
            <Cyl key={i} pos={[0.32 + i * 0.025, 0.9, 0.16]} r={0.009} h={0.2}
              color={['#f7c948', '#2e6f6a', '#e66c84'][i]} rot={[0, 0, (i - 1) * 0.18]} seg={8} />
          ))}
        </group>
        <group position={[1.02, 0, 0.28]} rotation={[0, -0.3, 0]}>
          <Shadow pos={[0, 0.005, 0.03]} size={[0.3, 0.2]} />
          <Box pos={[0, 0.3, 0]} size={[0.44, 0.58, 0.3]} color="#3a5a8c" outline />
          <Box pos={[0, 0.24, 0.17]} size={[0.32, 0.34, 0.07]} color="#e8a33d" outline />
          <Box pos={[0, 0.64, 0]} size={[0.2, 0.07, 0.08]} color="#2c4470" edges={false} />
        </group>
        <Chair pos={[0.98, 0, 0.42]} rotY={Math.PI} color="#7a5a3a" />
        <Dust frame={frame} opacity={0.22} />
        {children}
      </>
    );
  };

// ---------------------------------------------------------------------------
// Scene: workplace (desk, monitor, blinds, jeepney outside)
// ---------------------------------------------------------------------------
const WorkScene: React.FC<{ frame: number; state: SahodWorldState; children?: React.ReactNode }> =
  ({ frame, state, children }) => {
    const light = clamp01(state.light ?? 0.7);
    return (
      <>
        <color attach="background" args={['#d8dde2']} />
        <ambientLight intensity={0.38 + light * 0.42} color="#eef2f5" />
        <directionalLight position={[2.6, 4.2, 3.2]} intensity={0.35 + light * 1.0} color="#ffe9c9" />
        <hemisphereLight args={['#eef2f5', '#5a6068', 0.4]} />
        <mesh position={[0, 0, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7, 5.2]} />
          <meshStandardMaterial map={getConcreteTex()} roughness={0.45} />
        </mesh>
        <Box pos={[0, 1.9, -1.62]} size={[7, 3.8, 0.12]} color="#cfd8dc" edges={false} />
        {/* blinds window with jeepney outside */}
        <group position={[-0.78, 1.88, -1.52]}>
          <Box pos={[0, 0, 0]} size={[1.35, 1.5, 0.08]} color="#5a6a7c" outline />
          <mesh position={[0, 0, 0.045]}>
            <planeGeometry args={[1.22, 1.37]} />
            <meshBasicMaterial map={getSkyTex('day')} />
          </mesh>
          <Jeepney pos={[(state.jeepX ?? -0.2) * 0.5, -0.8, 0.07]} frame={frame} scale={0.44} />
          {Array.from({ length: 7 }, (_, i) => (
            <Box key={i} pos={[0, 0.62 - i * 0.17, 0.09]} size={[1.22, 0.075, 0.015]}
              color="#eef2f5" rot={[0.5 + Math.sin(frame * 0.03 + i) * 0.04, 0, 0]} edges={false} />
          ))}
        </group>
        {/* wall clock + shelf + poster */}
        <group position={[0.78, 2.08, -1.52]}>
          <Cyl pos={[0, 0, 0]} r={0.2} h={0.045} color="#f2ead8" rot={[Math.PI / 2, 0, 0]} outline />
          <group position={[0, 0, 0.035]} rotation={[0, 0, -((frame * 0.004) % (Math.PI * 2))]}>
            <Box pos={[0, 0.07, 0]} size={[0.016, 0.16, 0.008]} color="#c0392b" edges={false} />
          </group>
          <group rotation={[0, 0, -2.4]} position={[0, 0, 0.03]}>
            <Box pos={[0, 0.05, 0]} size={[0.024, 0.12, 0.008]} color={INK} edges={false} />
          </group>
        </group>
        <Box pos={[1.05, 1.78, -1.48]} size={[0.95, 0.05, 0.28]} color="#8a5a34" outline />
        <BookStack position={[0.82, 1.81, -1.48]} count={2} scale={0.8} />
        <Cyl pos={[1.32, 1.92, -1.48]} r={0.09} h={0.2} color="#b0563a" outline seg={16} />
        <Sph pos={[1.32, 2.12, -1.48]} r={0.13} color="#5d8a48" scale={[1, 0.85, 1]} outline />
        {/* desk + monitor */}
        <group position={[0.28, 0, -0.35]}>
          <Shadow pos={[0, 0.006, 0.08]} size={[0.95, 0.4]} opacity={0.3} />
          <Box pos={[0, 0.68, 0]} size={[1.65, 0.07, 0.8]} map={getWoodFloorTex()} matKey="workDesk" outline />
          {[[-0.76, -0.34], [0.76, -0.34], [-0.76, 0.34], [0.76, 0.34]].map(([x, z], i) => (
            <Box key={i} pos={[x, 0.33, z]} size={[0.06, 0.66, 0.06]} color="#4a4a55" edges={false} />
          ))}
          <group position={[-0.18, 0.715, -0.18]}>
            <Box pos={[0, 0.03, 0]} size={[0.34, 0.05, 0.24]} color="#2c2c38" outline />
            <Box pos={[0, 0.2, -0.04]} size={[0.07, 0.32, 0.05]} color="#2c2c38" edges={false} />
            <Box pos={[0, 0.52, 0]} size={[0.78, 0.5, 0.045]} color="#22222e" outline />
            <mesh position={[0, 0.52, 0.026]}>
              <planeGeometry args={[0.7, 0.42]} />
              <meshBasicMaterial color="#bfe3ee" />
            </mesh>
            {[0, 1, 2, 3].map((i) => (
              <Box key={i} pos={[-0.12, 0.64 - i * 0.09, 0.03]} size={[0.42 - i * 0.06, 0.035, 0.006]}
                color={['#2e6f6a', '#8fc3dd', '#8fc3dd', '#e8a33d'][i]} edges={false} />
            ))}
            <Box pos={[0.24, 0.45, 0.03]} size={[0.16, 0.22, 0.006]} color="#f7c948" edges={false} />
          </group>
          {/* keyboard, papers, mug, bag */}
          <Box pos={[-0.18, 0.73, 0.16]} size={[0.62, 0.03, 0.22]} color="#3a3a44" outline rot={[0, 0.04, 0]} />
          {[0, 1].map((i) => (
            <Box key={i} pos={[0.48 + i * 0.05, 0.722 + i * 0.008, 0.08 - i * 0.04]} size={[0.34, 0.012, 0.46]}
              color="#ffffff" outline rot={[0, 0.18 - i * 0.3, 0]} />
          ))}
          <CupProp position={[0.62, 0.82, -0.22]} scale={0.8} frame={frame} steam={0.7} />
        </group>
        <BagProp position={[-0.95, 0.27, 0.35]} rotation={[0, 0.35, 0]} scale={1.15} />
        <Dust frame={frame} opacity={0.16} />
        {children}
      </>
    );
  };

// ---------------------------------------------------------------------------
// Scene: ATM wall (hindi ka ATM)
// ---------------------------------------------------------------------------
const AtmScene: React.FC<{ frame: number; state: SahodWorldState; children?: React.ReactNode }> =
  ({ frame, state, children }) => {
    const crack = clamp01(state.atmCrack ?? 0);
    const sun = clamp01(state.sun ?? 0.35);
    return (
      <>
        <color attach="background" args={['#e8cf9e']} />
        <ambientLight intensity={0.5 + sun * 0.3} color="#ffe4bc" />
        <directionalLight position={[3, 4.4, 3.2]} intensity={0.7 + sun * 0.7} color="#ffcf8a" />
        <hemisphereLight args={['#dfeaf5', '#4a4438', 0.45]} />
        <mesh position={[0, 2.6, -3.4]}>
          <planeGeometry args={[11, 5.6]} />
          <meshBasicMaterial map={getSkyTex('sunrise')} />
        </mesh>
        <mesh position={[0, 0, 0.7]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 4.2]} />
          <meshStandardMaterial map={getConcreteTex()} roughness={0.55} />
        </mesh>
        {/* wall */}
        <Box pos={[0.35, 1.7, -1.45]} size={[3.6, 3.4, 0.25]} map={getConcreteTex()} matKey="atmWall" edges={false} />
        <Box pos={[0.35, 3.32, -1.4]} size={[3.8, 0.18, 0.4]} color="#8a5a34" outline />
        {/* ATM machine silhouette — cracks/fades as he steps away */}
        <group position={[0.52, 0, -1.05]}>
          <Shadow pos={[0, 0.01, 0.3]} size={[0.62, 0.34]} opacity={0.34} />
          <group scale={[1, 1 - crack * 0.04, 1]} rotation={[0, 0, crack * 0.015]}>
            <Box pos={[0, 1.02, 0]} size={[0.92, 2.04, 0.62]} color="#5a6a7c" outline />
            <Box pos={[0, 1.86, 0.32]} size={[0.92, 0.3, 0.03]} color="#2e6f6a" edges={false} />
            <mesh position={[-0.14, 1.42, 0.325]}>
              <planeGeometry args={[0.52, 0.52]} />
              <meshBasicMaterial map={getAtmScreenTex()} transparent opacity={1 - crack * 0.55} />
            </mesh>
            <Box pos={[-0.14, 1.42, 0.315]} size={[0.6, 0.6, 0.02]} color="#22222e" edges={false} />
            {/* card slot + keypad + cash slot */}
            <Box pos={[0.3, 1.58, 0.325]} size={[0.16, 0.025, 0.02]} color="#1c242e" edges={false} />
            <Sph pos={[0.3, 1.66, 0.33]} r={0.022} color={crack > 0.5 ? '#8a8a92' : '#7fd86e'} emissive={crack > 0.5 ? undefined : '#2e7d32'} />
            {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
              <Box key={`${r}-${c}`} pos={[0.22 + c * 0.09, 1.32 - r * 0.09, 0.325]} size={[0.065, 0.06, 0.015]} color="#d8dde2" edges={false} />
            )))}
            <Box pos={[0, 0.82, 0.325]} size={[0.66, 0.14, 0.02]} color="#1c242e" edges={false} />
            <Box pos={[0, 0.82, 0.335]} size={[0.5, 0.03, 0.01]} color="#3a4a5c" edges={false} />
            <Box pos={[0, 0.42, 0.32]} size={[0.7, 0.3, 0.02]} color="#4a5a6c" edges={false} />
            {/* crack lines */}
            {crack > 0.03 && (
              <group position={[0, 1.35, 0.345]}>
                {[[0.5, 0.9], [-0.65, 0.5], [0.15, -0.8], [-0.3, -1.1], [0.85, -0.25]].map(([a, b], i) => (
                  <Box key={i} pos={[Math.sin(a) * 0.22 * crack, Math.cos(a) * 0.3 * crack, 0]}
                    size={[0.028, 0.72 * crack, 0.006]} color="#14141e" rot={[0, 0, a + b * 0.3]} edges={false} />
                ))}
              </group>
            )}
          </group>
        </group>
        {/* plant right (store sliver removed per critic pass 1) */}
        <group position={[1.5, 0, -0.5]}>
          <Cyl pos={[0, 0.2, 0]} r={0.2} r2={0.26} h={0.4} color="#b0563a" outline seg={18} />
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.sin(i * 1.7) * 0.09, 0.68, 0]}
              rotation={[Math.sin(i * 2.3) * 0.45, 0, Math.cos(i * 1.7) * 0.45]}>
              <coneGeometry args={[0.09, 0.66, 8]} />
              <meshToonMaterial color={i % 2 ? '#4e7d3a' : '#5d8a48'} gradientMap={getToonGradientMap3()} />
            </mesh>
          ))}
        </group>
        <Dust frame={frame} opacity={0.22} center={[0, 1.6, -0.3]} />
        {children}
      </>
    );
  };

// ---------------------------------------------------------------------------
// World switch
// ---------------------------------------------------------------------------
export type SahodSceneId = 'room' | 'street' | 'house' | 'school' | 'work' | 'atm';

export const SahodWorld: React.FC<{
  scene: SahodSceneId; frame: number; state?: SahodWorldState; children?: React.ReactNode;
}> = ({ scene, frame, state = {}, children }) => {
  switch (scene) {
    case 'street': return <StreetScene frame={frame} state={state}>{children}</StreetScene>;
    case 'house': return <HouseScene frame={frame} state={state}>{children}</HouseScene>;
    case 'school': return <SchoolScene frame={frame} state={state}>{children}</SchoolScene>;
    case 'work': return <WorkScene frame={frame} state={state}>{children}</WorkScene>;
    case 'atm': return <AtmScene frame={frame} state={state}>{children}</AtmScene>;
    default: return <RoomScene frame={frame} state={state}>{children}</RoomScene>;
  }
};
