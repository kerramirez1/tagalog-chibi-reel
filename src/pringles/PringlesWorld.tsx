// PringlesWorld: rich textured 3D sets + hero props for the chip-tube burial short.
// Conventions matched to src/vasa/HarborWorld.tsx + src/engine/ToonEnvironment.tsx:
//   MeshToonMaterial (getToonMat), ink #181527 inverted-hull outlines on hero props,
//   EdgesGeometry lines on flat furniture, uniform BlobShadow grounding (one
//   opacity everywhere), gloss MeshStandardMaterial floors/desks for specular
//   sheen, FG/MG/BG layering per set, cached procedural
//   CanvasTextures (same headless-safe route the engine/Vasa already render with),
//   and DETERMINISTIC frame-driven motion only — every animated value is a pure
//   function of the `frame` (or `time` seconds) prop. No wall clock, no Math.random.
//
// Scale / framing: ground plane is y=0, sets span roughly x -1.7..1.7, y 0..3.4,
// BG wall near z=-1.6, FG dressing near z=+1.1. Tuned for camera z 3.5..5.5, fov ~48
// (vertical 9:16): keep characters/hero props inside |x| < 1.15 for safe margins.
// The snack tube label is an ORIGINAL generic design ("CRISPS", chip-stack icon) —
// no real brand logo, mascot, or trade dress.

import React, { useMemo } from 'react';
import * as THREE from 'three';
import {
  getToonMat, getToonGradientMap3, ContactShadow,
} from '../engine/ToonEnvironment';
import { clamp01, lerp, seededRandom } from '../engine/motionMath';

export type V3 = [number, number, number];
const INK = '#181527';
const FPS = 30;

/** Resolve the deterministic clock: explicit frame wins, else time(seconds)*30. */
const fr = (frame?: number, time?: number): number => frame ?? (time ?? 0) * FPS;
const sr = (seed: number): number => seededRandom(seed);
const easeOut = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutBack = (t: number): number => {
  const u = clamp01(t) - 1;
  return 1 + 2.2 * u * u * u + 1.2 * u * u;
};

// ---------------------------------------------------------------------------
// Procedural canvas textures (cached module-wide; created once, reused every
// frame — same pattern as ToonEnvironment's texCache, proven in headless render)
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

/** Cached toon material for a textured surface (getToonMat does not cache maps). */
function texMat(key: string, map: THREE.Texture, opts?: { side?: THREE.Side; flat?: boolean; emissive?: string; emissiveIntensity?: number }): THREE.MeshToonMaterial {
  const k = `${key}|${opts?.side ?? 0}|${opts?.flat ? 1 : 0}|${opts?.emissive ?? ''}`;
  const hit = matCache.get(k);
  if (hit) return hit;
  const m = new THREE.MeshToonMaterial({
    color: '#ffffff', map, gradientMap: getToonGradientMap3(),
    side: opts?.side ?? THREE.FrontSide,
    ...(opts?.emissive ? { emissive: new THREE.Color(opts.emissive), emissiveIntensity: opts.emissiveIntensity ?? 0.6 } : {}),
  });
  // MeshToonMaterial types omit flatShading; the runtime Material supports it.
  (m as THREE.Material & { flatShading?: boolean }).flatShading = !!opts?.flat;
  matCache.set(k, m);
  return m;
}

/** Speckle/grain pass shared by several surfaces (seeded, never Math.random). */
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

/** Draw a little stack of saddle chips (the generic icon used on labels/bags). */
function drawChipStackIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  for (let i = 0; i < 5; i++) {
    const y = cy + (2 - i) * s * 0.34;
    ctx.fillStyle = i % 2 ? '#f2c14e' : '#f7d06b';
    ctx.strokeStyle = '#b97e22';
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    // saddle curve: ellipse pinched up at the sides
    ctx.moveTo(cx - s, y - s * 0.18);
    ctx.quadraticCurveTo(cx, y + s * 0.42, cx + s, y - s * 0.18);
    ctx.quadraticCurveTo(cx, y - s * 0.02, cx - s, y - s * 0.18);
    ctx.fill(); ctx.stroke();
  }
}

const getCheckerFloorTex = (): THREE.CanvasTexture => makeTex('checker', 512, 512, (ctx) => {
  const n = 4; const s = 512 / n;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#2e6f6a' : '#f3e9d2';
    ctx.fillRect(c * s, r * s, s, s);
    ctx.fillStyle = (r + c) % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(120,90,40,0.08)';
    ctx.fillRect(c * s, r * s, s, s * 0.16);
    // bevel: lit top-left edge, shaded bottom-right edge = glazed tile depth
    ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.fillRect(c * s, r * s, s, 5); ctx.fillRect(c * s, r * s, 5, s);
    ctx.fillStyle = 'rgba(24,21,39,0.22)'; ctx.fillRect(c * s, (r + 1) * s - 6, s, 6); ctx.fillRect((c + 1) * s - 6, r * s, 6, s);
    const rg = ctx.createRadialGradient(c * s + s * 0.3, r * s + s * 0.25, 6, c * s + s * 0.5, r * s + s * 0.5, s * 0.75);
    rg.addColorStop(0, 'rgba(255,255,255,0.20)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(c * s, r * s, s, s);
  }
  // long diagonal gloss streak across the whole floor tile field
  const dg = ctx.createLinearGradient(0, 0, 512, 512);
  dg.addColorStop(0.30, 'rgba(255,255,255,0)'); dg.addColorStop(0.46, 'rgba(255,255,255,0.16)');
  dg.addColorStop(0.58, 'rgba(255,255,255,0)'); dg.addColorStop(0.80, 'rgba(255,255,255,0.08)');
  dg.addColorStop(0.92, 'rgba(255,255,255,0)');
  ctx.fillStyle = dg; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(24,21,39,0.35)'; ctx.lineWidth = 3;
  for (let i = 0; i <= n; i++) {
    ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(512, i * s); ctx.stroke();
  }
  speckle(ctx, 512, 512, 260, 11, ['rgba(24,21,39,0.10)', 'rgba(255,255,255,0.10)'], 2.4);
}, [3, 3]);

const getWallpaperTex = (): THREE.CanvasTexture => makeTex('wallpaper60s', 512, 512, (ctx) => {
  ctx.fillStyle = '#cfe3d4'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { // tone-on-tone vertical stripes (period paper)
    ctx.fillStyle = i % 2 ? 'rgba(46,111,106,0.10)' : 'rgba(255,255,255,0.14)';
    ctx.fillRect(i * 64, 0, 32, 512);
    ctx.fillStyle = 'rgba(46,111,106,0.18)'; ctx.fillRect(i * 64 + 32, 0, 2, 512);
  }
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const x = c * 86 + (r % 2 ? 43 : 0); const y = r * 86 + 20;
    // offset shadow copy first, then lit motif = printed relief depth
    ctx.strokeStyle = 'rgba(24,60,55,0.28)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 19); ctx.lineTo(x + 25, y + 3); ctx.lineTo(x + 3, y + 25); ctx.lineTo(x - 19, y + 3);
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(46,111,106,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 22); ctx.lineTo(x + 22, y); ctx.lineTo(x, y + 22); ctx.lineTo(x - 22, y);
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y - 15); ctx.lineTo(x + 15, y); ctx.lineTo(x, y + 15); ctx.lineTo(x - 15, y);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(214,120,80,0.55)';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
  }
  const g = ctx.createLinearGradient(0, 380, 0, 512);
  g.addColorStop(0, 'rgba(24,21,39,0)'); g.addColorStop(1, 'rgba(24,21,39,0.20)');
  ctx.fillStyle = g; ctx.fillRect(0, 380, 512, 132);
}, [2.4, 1.6]);

const getTileFloorTex = (): THREE.CanvasTexture => makeTex('aisleTile', 512, 512, (ctx) => {
  ctx.fillStyle = '#d8dde2'; ctx.fillRect(0, 0, 512, 512);
  const n = 4; const s = 512 / n;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    ctx.fillStyle = (r + c) % 2 ? 'rgba(90,120,150,0.10)' : 'rgba(255,255,255,0.35)';
    ctx.fillRect(c * s, r * s, s, s);
    // glossy diagonal sheen baked into each tile
    const g = ctx.createLinearGradient(c * s, r * s, (c + 1) * s, (r + 1) * s);
    g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(c * s, r * s, s, s);
  }
  ctx.strokeStyle = 'rgba(70,85,105,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i <= n; i++) {
    ctx.beginPath(); ctx.moveTo(i * s, 0); ctx.lineTo(i * s, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * s); ctx.lineTo(512, i * s); ctx.stroke();
  }
  speckle(ctx, 512, 512, 900, 23, ['rgba(70,85,105,0.16)', 'rgba(255,255,255,0.5)', 'rgba(150,170,190,0.25)'], 1.8);
  const sg = ctx.createLinearGradient(0, 512, 512, 0);
  sg.addColorStop(0.25, 'rgba(255,255,255,0)'); sg.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  sg.addColorStop(0.62, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 512);
}, [4, 4]);

/** Original generic tube label. Front design centred at u=0.5 (thetaStart=PI). */
const getTubeLabelTex = (band: string, flavor: string): THREE.CanvasTexture =>
  makeTex(`tube_${band}_${flavor}`, 512, 512, (ctx) => {
    ctx.fillStyle = '#f6ead2'; ctx.fillRect(0, 0, 512, 512);
    // faint vertical paper grain
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = `rgba(160,120,70,${0.04 + sr(i * 3.1) * 0.05})`;
      ctx.fillRect(sr(i * 7.7) * 512, 0, 2, 512);
    }
    ctx.fillStyle = band; ctx.fillRect(0, 0, 512, 86); ctx.fillRect(0, 428, 512, 84);
    ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(0, 86, 512, 8); ctx.fillRect(0, 420, 512, 8);
    // scattered dot pattern on the cream field
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = i % 3 ? 'rgba(214,120,80,0.30)' : 'rgba(46,111,106,0.30)';
      ctx.beginPath(); ctx.arc(sr(90 + i * 1.9) * 512, 110 + sr(90 + i * 3.3) * 300, 4, 0, Math.PI * 2); ctx.fill();
    }
    // ---- front (centre) ----
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e6';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText('GOLDEN STACK', 256, 56);
    ctx.fillStyle = '#8a2f23';
    // 34px: whole word fits the visible front arc instead of wrapping
    // around the curve and truncating to "CRI" at the silhouette/wedge.
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText('CRISPS', 256, 196);
    ctx.fillStyle = '#5a4632';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText('STACKED POTATO SNACK', 256, 232);
    drawChipStackIcon(ctx, 256, 318, 62);
    // flavour pill
    ctx.fillStyle = band;
    ctx.beginPath(); ctx.roundRect(176, 382, 160, 40, 20); ctx.fill();
    ctx.fillStyle = '#fff7e6'; ctx.font = '800 19px Arial, sans-serif';
    ctx.fillText(flavor.toUpperCase(), 256, 410);
    // ---- back panel (near seam, u~0) : fake nutrition lines + barcode ----
    ctx.fillStyle = 'rgba(90,70,50,0.75)';
    for (let i = 0; i < 9; i++) ctx.fillRect(18, 150 + i * 22, 74 - (i % 3) * 16, 7);
    ctx.fillStyle = '#2b2b33';
    for (let i = 0; i < 22; i++) ctx.fillRect(18 + i * 4, 372, sr(300 + i) > 0.5 ? 3 : 1.5, 44);
    ctx.fillStyle = 'rgba(90,70,50,0.75)';
    for (let i = 0; i < 6; i++) ctx.fillRect(424, 170 + i * 24, 66 - (i % 2) * 20, 7);
  });

/** Hand-sketched prototype wrap: kraft paper, pencil lines, taped seam. */
const getPrototypeTex = (): THREE.CanvasTexture => makeTex('tube_prototype', 512, 512, (ctx) => {
  ctx.fillStyle = '#e4d3ae'; ctx.fillRect(0, 0, 512, 512);
  speckle(ctx, 512, 512, 320, 41, ['rgba(140,110,70,0.16)', 'rgba(255,250,235,0.20)'], 2.6);
  ctx.strokeStyle = 'rgba(70,60,80,0.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 92); ctx.lineTo(512, 88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 430); ctx.lineTo(512, 436); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(70,60,80,0.9)';
  ctx.font = '700 38px "Comic Sans MS", cursive';
  ctx.fillText('CRISPS?', 256, 210);
  ctx.font = '400 27px "Comic Sans MS", cursive';
  ctx.fillText('tube no. 1 — do not crush', 256, 262);
  drawChipStackIcon(ctx, 256, 348, 46);
  ctx.fillStyle = 'rgba(240,230,200,0.85)'; ctx.fillRect(492, 0, 20, 512); // tape strip at seam
  ctx.strokeStyle = 'rgba(150,130,90,0.6)'; ctx.strokeRect(492, 2, 20, 508);
});

const getBagTex = (color: string, label: string): THREE.CanvasTexture =>
  makeTex(`bag_${color}_${label}`, 384, 448, (ctx) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, 384, 448);
    // crinkle shading: seeded diagonal facets
    for (let i = 0; i < 42; i++) {
      const x = sr(60 + i * 2.3) * 384; const y = sr(60 + i * 4.1) * 448;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.13)' : 'rgba(24,21,39,0.13)';
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + 40 + sr(i) * 70, y + 14); ctx.lineTo(x + 18, y + 44 + sr(i * 2) * 40);
      ctx.closePath(); ctx.fill();
    }
    for (const bx of [40, 150, 232, 342]) { // foil sheen bands wrapping the pillow
      const bg2 = ctx.createLinearGradient(bx - 26, 0, bx + 26, 0);
      bg2.addColorStop(0, 'rgba(255,255,255,0)'); bg2.addColorStop(0.5, 'rgba(255,255,255,0.20)');
      bg2.addColorStop(1, 'rgba(24,21,39,0.10)');
      ctx.fillStyle = bg2; ctx.fillRect(bx - 26, 0, 52, 448);
    }
    // SphereGeometry front (+z) sits at u=0.25, back at u=0.75: print both faces.
    for (const cx of [96, 288]) {
      ctx.fillStyle = '#f6ead2';
      ctx.beginPath(); ctx.ellipse(cx, 218, 84, 148, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(24,21,39,0.25)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.textAlign = 'center'; ctx.fillStyle = '#8a2f23';
      ctx.font = '900 33px Georgia, serif';
      ctx.fillText('CRISPS', cx, 172);
      drawChipStackIcon(ctx, cx, 250, 40);
      ctx.fillStyle = '#5a4632'; ctx.font = '800 19px Arial, sans-serif';
      ctx.fillText(label.toUpperCase(), cx, 336);
    }
    ctx.fillStyle = 'rgba(255,247,230,0.9)'; ctx.font = '700 20px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('NET WT 150g', 96, 416);
  });

const getBlueprintTex = (): THREE.CanvasTexture => makeTex('blueprint', 640, 480, (ctx) => {
  ctx.fillStyle = '#24507e'; ctx.fillRect(0, 0, 640, 480);
  ctx.strokeStyle = 'rgba(200,228,255,0.16)'; ctx.lineWidth = 1;
  for (let x = 0; x <= 640; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 480); ctx.stroke(); }
  for (let y = 0; y <= 480; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke(); }
  ctx.strokeStyle = '#eaf4ff'; ctx.fillStyle = '#eaf4ff'; ctx.lineWidth = 3;
  // tube elevation sketch (left)
  ctx.strokeRect(96, 92, 118, 292);
  ctx.beginPath(); ctx.ellipse(155, 92, 59, 15, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(155, 384, 59, 15, 0, 0, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(96, 140); ctx.lineTo(214, 140); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(96, 336); ctx.lineTo(214, 336); ctx.stroke();
  // stacked saddle chips inside the sketch
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    const y = 168 + i * 24;
    ctx.beginPath();
    ctx.moveTo(112, y - 7); ctx.quadraticCurveTo(155, y + 12, 198, y - 7);
    ctx.quadraticCurveTo(155, y + 2, 112, y - 7); ctx.stroke();
  }
  // dimension lines + arrows
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(248, 92); ctx.lineTo(248, 384); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(240, 104); ctx.lineTo(248, 90); ctx.lineTo(256, 104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(240, 372); ctx.lineTo(248, 386); ctx.lineTo(256, 372); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(96, 424); ctx.lineTo(214, 424); ctx.stroke();
  ctx.font = '700 22px Arial, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('9 in', 262, 246);
  ctx.fillText('Ø 3 in', 118, 452);
  // saddle chip study (right) + notes
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(452, 150, 104, 40, -0.18, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(452, 150, 104, 40, 0.5, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(452, 150); ctx.lineTo(548, 96); ctx.stroke();
  ctx.font = '400 21px "Comic Sans MS", cursive';
  ctx.fillText('saddle curve —', 420, 262);
  ctx.fillText('stacks, never crushes!', 420, 292);
  ctx.fillText('lid pops. seal keeps fresh.', 330, 356);
  // title block
  ctx.lineWidth = 2.4; ctx.strokeRect(404, 392, 212, 64);
  ctx.beginPath(); ctx.moveTo(404, 424); ctx.lineTo(616, 424); ctx.stroke();
  ctx.font = '800 20px Arial, sans-serif';
  ctx.fillText('TUBE No. 1', 418, 416);
  ctx.font = '400 17px Arial, sans-serif';
  ctx.fillText('SCALE 1:1   SHEET 01', 418, 446);
  speckle(ctx, 640, 480, 120, 77, ['rgba(255,255,255,0.06)'], 2);
});

const getStoneTex = (): THREE.CanvasTexture => makeTex('stone', 384, 512, (ctx) => {
  ctx.fillStyle = '#b9bcc0'; ctx.fillRect(0, 0, 384, 512);
  for (let i = 0; i < 26; i++) { // marble veins
    ctx.strokeStyle = `rgba(110,116,128,${0.12 + sr(i * 1.7) * 0.16})`;
    ctx.lineWidth = 1 + sr(i * 2.9) * 2.4;
    ctx.beginPath();
    let x = sr(i * 5.3) * 384; let y = 0;
    ctx.moveTo(x, y);
    while (y < 512) { y += 42; x += (sr(i * 9 + y) - 0.5) * 56; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  speckle(ctx, 384, 512, 420, 31, ['rgba(90,96,108,0.16)', 'rgba(255,255,255,0.20)'], 2.2);
  for (let i = 0; i < 7; i++) { // hairline cracks
    ctx.strokeStyle = 'rgba(80,86,98,0.45)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    let cx = sr(200 + i * 13) * 384; let cy = sr(210 + i * 17) * 200;
    ctx.moveTo(cx, cy);
    for (let k = 0; k < 5; k++) { cx += (sr(i * 31 + k) - 0.5) * 44; cy += 26 + sr(i * 7 + k) * 22; ctx.lineTo(cx, cy); }
    ctx.stroke();
  }
  speckle(ctx, 384, 140, 160, 97, ['rgba(90,130,70,0.35)', 'rgba(60,95,50,0.4)'], 4); // moss (top of canvas = base in extrude UV)
  const g = ctx.createLinearGradient(0, 400, 0, 512);
  g.addColorStop(0, 'rgba(70,90,60,0)'); g.addColorStop(1, 'rgba(70,90,60,0.35)');
  ctx.fillStyle = g; ctx.fillRect(0, 400, 384, 112);
  const eg = ctx.createLinearGradient(0, 0, 384, 0); // side falloff shading
  eg.addColorStop(0, 'rgba(40,44,56,0.30)'); eg.addColorStop(0.18, 'rgba(40,44,56,0)');
  eg.addColorStop(0.82, 'rgba(255,255,255,0.10)'); eg.addColorStop(1, 'rgba(40,44,56,0.22)');
  ctx.fillStyle = eg; ctx.fillRect(0, 0, 384, 512);
});

const getDirtTex = (): THREE.CanvasTexture => makeTex('dirt', 512, 512, (ctx) => {
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(52,34,20,0.35)' : 'rgba(150,112,74,0.35)';
    ctx.beginPath();
    ctx.ellipse(sr(50 + i * 2.1) * 512, sr(50 + i * 3.7) * 512, 12 + sr(i) * 34, 8 + sr(i * 2) * 18, sr(i * 3) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, 512, 512, 700, 53, ['rgba(40,26,16,0.4)', 'rgba(190,150,105,0.4)', 'rgba(120,120,125,0.5)'], 3.2);
}, [2, 2]);

const getChipTex = (): THREE.CanvasTexture => makeTex('chip', 256, 256, (ctx) => {
  const g = ctx.createRadialGradient(128, 118, 16, 128, 128, 128);
  g.addColorStop(0, '#f8d878'); g.addColorStop(0.72, '#f0bd4c'); g.addColorStop(1, '#d99a2e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  speckle(ctx, 256, 256, 380, 67, ['rgba(170,110,30,0.35)', 'rgba(255,240,190,0.5)', 'rgba(120,72,20,0.30)'], 2.2);
});

const getSignTex = (text: string, bg: string, fg: string): THREE.CanvasTexture =>
  makeTex(`sign_${text}_${bg}`, 512, 128, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = fg; ctx.lineWidth = 6; ctx.strokeRect(10, 10, 492, 108);
    ctx.fillStyle = fg; ctx.textAlign = 'center';
    ctx.font = '900 58px Georgia, serif';
    ctx.fillText(text, 256, 86);
  });

const getPriceTagTex = (): THREE.CanvasTexture => makeTex('priceTag', 128, 80, (ctx) => {
  ctx.fillStyle = '#ffe14d'; ctx.fillRect(0, 0, 128, 80);
  ctx.fillStyle = '#c22f22'; ctx.textAlign = 'center';
  ctx.font = '900 40px Arial, sans-serif';
  ctx.fillText('$1.99', 64, 48);
  ctx.fillStyle = '#5a4632'; ctx.font = '700 16px Arial, sans-serif';
  ctx.fillText('CRISPS', 64, 70);
});

const getRulerTex = (): THREE.CanvasTexture => makeTex('ruler', 512, 48, (ctx) => {
  ctx.fillStyle = '#e8cf9a'; ctx.fillRect(0, 0, 512, 48);
  ctx.fillStyle = '#4a3826';
  for (let i = 0; i <= 48; i++) {
    const h = i % 8 === 0 ? 26 : i % 4 === 0 ? 18 : 11;
    ctx.fillRect(8 + i * 10.2, 0, 2, h);
  }
  ctx.font = '700 17px Arial, sans-serif'; ctx.textAlign = 'center';
  for (let i = 1; i <= 6; i++) ctx.fillText(String(i), 8 + i * 81.6, 42);
});

const getSkyTex = (top: string, mid: string, bot: string): THREE.CanvasTexture =>
  makeTex(`sky_${top}_${bot}`, 64, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 256);
  });

const getGlobeTex = (): THREE.CanvasTexture => makeTex('globe', 1024, 512, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#3d7cae'); g.addColorStop(0.5, '#4d92c4'); g.addColorStop(1, '#3d7cae');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.4;
  for (let i = 1; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i * 85, 0); ctx.lineTo(i * 85, 512); ctx.stroke(); }
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, i * 85); ctx.lineTo(1024, i * 85); ctx.stroke(); }
  // stylised continents: blobby seeded polygons at roughly real places
  const lands: Array<[number, number, number, number, string]> = [
    [185, 140, 150, 92, '#7fae5c'], [268, 318, 74, 108, '#8fba63'], // Americas
    [528, 128, 92, 58, '#a9bd6a'], [548, 262, 96, 112, '#d9b96a'], // Europe / Africa
    [742, 142, 196, 104, '#93b464'], [806, 356, 92, 62, '#c9a86a'], // Asia / Australia
    [676, 262, 54, 66, '#7fae5c'], // SE Asia
    [420, 96, 70, 44, '#a9bd6a'], [905, 250, 56, 74, '#8fba63'], [120, 250, 58, 62, '#93b464'],
  ];
  lands.forEach(([cx, cy, rx, ry, col], li) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const wob = 0.72 + sr(li * 40 + i * 3.7) * 0.5;
      const x = cx + Math.cos(a) * rx * wob;
      const y = cy + Math.sin(a) * ry * wob;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(24,60,40,0.35)'; ctx.lineWidth = 3; ctx.stroke();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(0, 0, 1024, 26); ctx.fillRect(0, 488, 1024, 24);
});


// ---------------------------------------------------------------------------
// Richer surfaces (v8 texture pass): grain/knots, brick, concrete, outdoor
// window scenes, blade grass, varied shelf packaging, gloss floor material,
// uniform blob shadows and a subtle gradient light shaft (no fake cone).
// ---------------------------------------------------------------------------

const glossCache = new Map<string, THREE.MeshStandardMaterial>();
/** Polished floor/desk material: real specular sheen from the scene lights
 *  (low roughness), diffuse tamed so it sits with the toon shading. */
function glossMat(key: string, map: THREE.Texture, roughness = 0.28): THREE.MeshStandardMaterial {
  const hit = glossCache.get(key);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({
    map, color: '#d9d9d9', roughness, metalness: 0.05,
  });
  glossCache.set(key, m);
  return m;
}

/** THE contact shadow for every prop/set piece: one opacity, footprint-sized,
 *  so grounding reads consistently across scenes (characters get theirs in
 *  the composition; everything world-owned goes through here). */
const BlobShadow: React.FC<{ pos: V3; size: [number, number] }> = ({ pos, size }) => (
  <ContactShadow position={pos} size={size} opacity={0.42} />
);

const getShaftTex = (): THREE.CanvasTexture => makeTex('softShaft', 128, 256, (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 128, 0);
  g.addColorStop(0, 'rgba(255,233,176,0)');
  g.addColorStop(0.5, 'rgba(255,233,176,0.55)');
  g.addColorStop(1, 'rgba(255,233,176,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 256);
  ctx.globalCompositeOperation = 'destination-in';
  const v = ctx.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 128, 256);
});

/** Subtle volumetric gradient (replaces the hard-edged fake light cone). */
const SoftShaft: React.FC<{ pos: V3; rotZ: number; size: [number, number]; opacity?: number }> =
  ({ pos, rotZ, size, opacity = 0.16 }) => (
    <mesh position={pos} rotation={[0, 0, rotZ]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={getShaftTex()} transparent opacity={opacity}
        depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
    </mesh>
  );

/** Wood with per-plank tone, wavy grain lines, knots and seam highlights. */
const getRichWoodTex = (key: string, base: string, dark: string, planks: number, repeat: [number, number] = [1, 1]): THREE.CanvasTexture =>
  makeTex(key, 512, 512, (ctx) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
    const ph = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const tone = (sr(i * 17.3) - 0.5) * 0.22;
      ctx.fillStyle = tone > 0 ? `rgba(255,230,190,${tone})` : `rgba(30,18,8,${-tone})`;
      ctx.fillRect(0, i * ph, 512, ph);
      for (let gLine = 0; gLine < 9; gLine++) { // grain
        const gy = i * ph + 4 + (gLine / 9) * (ph - 8) + (sr(i * 31 + gLine * 7) - 0.5) * 5;
        ctx.strokeStyle = `rgba(46,26,12,${0.10 + sr(i * 13 + gLine) * 0.16})`;
        ctx.lineWidth = 1 + sr(i * 7 + gLine * 3) * 1.6;
        ctx.beginPath(); ctx.moveTo(0, gy);
        for (let x = 64; x <= 512; x += 64) {
          ctx.lineTo(x, gy + Math.sin(x * 0.02 + i * 2 + gLine) * 2.6);
        }
        ctx.stroke();
      }
      if (sr(i * 23.7) > 0.45) { // knot with rings
        const kx = 60 + sr(i * 41) * 390; const ky = i * ph + ph * (0.3 + sr(i * 3) * 0.4);
        for (let r = 9; r > 1; r -= 2.4) {
          ctx.strokeStyle = `rgba(46,26,12,${0.16 + (9 - r) * 0.05})`; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.ellipse(kx, ky, r * 1.7, r, 0.2, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(kx, ky, 3.4, 2.2, 0.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = dark; ctx.fillRect(0, i * ph, 512, 3);            // seam shadow
      ctx.fillStyle = 'rgba(255,235,200,0.20)'; ctx.fillRect(0, i * ph + 3, 512, 2); // seam highlight
      const seamX = ((i * 197 + 80) % 430) + 40;                          // butt joint
      ctx.fillStyle = dark; ctx.fillRect(seamX, i * ph, 3, ph);
      ctx.beginPath(); ctx.arc(seamX - 12, i * ph + ph * 0.5, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(seamX + 12, i * ph + ph * 0.5, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    speckle(ctx, 512, 512, 240, 61, ['rgba(30,18,8,0.10)', 'rgba(255,235,200,0.08)'], 2);
  }, repeat);

const getBrickTex = (): THREE.CanvasTexture => makeTex('factoryBrick', 512, 512, (ctx) => {
  ctx.fillStyle = '#9a8d7c'; ctx.fillRect(0, 0, 512, 512); // mortar
  const bh = 42; const bw = 118;
  for (let r = 0; r * bh < 512; r++) {
    const off = r % 2 ? -bw / 2 : 0;
    for (let c = -1; c < 6; c++) {
      const x = off + c * bw; const y = r * bh;
      const t = sr(r * 37 + c * 11);
      ctx.fillStyle = ['#a85a44', '#9c5040', '#b4664c', '#8f4a3c'][Math.floor(t * 4) % 4];
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      ctx.fillStyle = 'rgba(255,220,190,0.16)'; ctx.fillRect(x + 3, y + 3, bw - 6, 4);
      ctx.fillStyle = 'rgba(30,16,12,0.20)'; ctx.fillRect(x + 3, y + bh - 8, bw - 6, 5);
    }
  }
  speckle(ctx, 512, 512, 700, 71, ['rgba(40,22,16,0.16)', 'rgba(255,230,205,0.12)'], 2.4);
  const g = ctx.createLinearGradient(0, 360, 0, 512);
  g.addColorStop(0, 'rgba(30,24,20,0)'); g.addColorStop(1, 'rgba(30,24,20,0.30)');
  ctx.fillStyle = g; ctx.fillRect(0, 360, 512, 152);
}, [2.6, 1.7]);

const getConcreteTex = (): THREE.CanvasTexture => makeTex('factoryConcrete', 512, 512, (ctx) => {
  ctx.fillStyle = '#8d9299'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { // stains / wear patches
    ctx.fillStyle = i % 2 ? 'rgba(60,64,72,0.16)' : 'rgba(210,214,218,0.14)';
    ctx.beginPath();
    ctx.ellipse(sr(80 + i * 3.1) * 512, sr(80 + i * 5.3) * 512, 30 + sr(i) * 90, 18 + sr(i * 2) * 50, sr(i * 3) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  speckle(ctx, 512, 512, 1100, 83, ['rgba(50,54,62,0.20)', 'rgba(230,234,238,0.20)'], 1.8);
  ctx.strokeStyle = 'rgba(52,56,64,0.65)'; ctx.lineWidth = 4; // expansion joints
  ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(256, 512); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(512, 256); ctx.stroke();
  const sg = ctx.createLinearGradient(0, 0, 512, 512); // polished sheen
  sg.addColorStop(0.35, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.13)');
  sg.addColorStop(0.65, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, 512, 512);
}, [3, 3]);

/** Painted view through a window: sky, sun/moon, hills, trees, a house. */
const getOutdoorTex = (mode: 'day' | 'night'): THREE.CanvasTexture =>
  makeTex(`outdoor_${mode}`, 384, 512, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    if (mode === 'day') { sky.addColorStop(0, '#8fc3e8'); sky.addColorStop(0.55, '#cfe6f2'); sky.addColorStop(1, '#f6dfba'); }
    else { sky.addColorStop(0, '#1d2a4a'); sky.addColorStop(0.6, '#33507a'); sky.addColorStop(1, '#7a6a8a'); }
    ctx.fillStyle = sky; ctx.fillRect(0, 0, 384, 512);
    if (mode === 'night') {
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = `rgba(255,246,220,${0.35 + sr(i * 3.7) * 0.6})`;
        ctx.beginPath(); ctx.arc(sr(i * 7.1) * 384, sr(i * 11.3) * 260, 1 + sr(i) * 1.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f6ead2'; ctx.beginPath(); ctx.arc(300, 86, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d2a4a'; ctx.beginPath(); ctx.arc(316, 76, 26, 0, Math.PI * 2); ctx.fill();
    } else {
      const sun = ctx.createRadialGradient(292, 92, 8, 292, 92, 90);
      sun.addColorStop(0, 'rgba(255,240,190,0.95)'); sun.addColorStop(0.35, 'rgba(255,224,150,0.55)');
      sun.addColorStop(1, 'rgba(255,224,150,0)');
      ctx.fillStyle = sun; ctx.fillRect(190, 0, 194, 200);
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(292, 92, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [cx, cy, s] of [[90, 80, 1], [210, 140, 0.7], [60, 180, 0.55]] as const) {
        for (const [dx, dy, r] of [[0, 0, 30], [30, 6, 22], [-30, 8, 20]] as const) {
          ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.55 * s, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(60,70,90,0.7)'; ctx.lineWidth = 2.4; // birds
      for (const [bx, by] of [[120, 130], [160, 108], [88, 158]] as const) {
        ctx.beginPath(); ctx.moveTo(bx - 11, by); ctx.quadraticCurveTo(bx - 4, by - 7, bx, by);
        ctx.quadraticCurveTo(bx + 4, by - 7, bx + 11, by); ctx.stroke();
      }
    }
    const hill = (base: number, amp: number, col: string, seed: number) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 512);
      for (let x = 0; x <= 384; x += 24) ctx.lineTo(x, base + Math.sin(x * 0.016 + seed) * amp);
      ctx.lineTo(384, 512); ctx.closePath(); ctx.fill();
    };
    hill(330, 26, mode === 'day' ? '#7fae7a' : '#2e4a52', 1.2);
    hill(396, 20, mode === 'day' ? '#5d9455' : '#223c3a', 4.0);
    // distant house with lit windows
    ctx.fillStyle = mode === 'day' ? '#e8ddc8' : '#2b3448'; ctx.fillRect(52, 372, 74, 54);
    ctx.fillStyle = mode === 'day' ? '#8a4a3c' : '#1c2436';
    ctx.beginPath(); ctx.moveTo(44, 374); ctx.lineTo(89, 340); ctx.lineTo(134, 374); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d'; ctx.fillRect(66, 390, 14, 16); ctx.fillRect(98, 390, 14, 16);
    // trees
    for (const [tx, ty, ts] of [[196, 430, 1], [262, 452, 1.25], [330, 428, 0.85], [150, 462, 0.8]] as const) {
      ctx.fillStyle = mode === 'day' ? '#5a4230' : '#18222e';
      ctx.fillRect(tx - 4 * ts, ty - 34 * ts, 8 * ts, 40 * ts);
      ctx.fillStyle = mode === 'day' ? '#427049' : '#1e3830';
      for (const [dx, dy, r] of [[0, -58, 34], [24, -40, 24], [-24, -42, 25]] as const) {
        ctx.beginPath(); ctx.arc(tx + dx * ts, ty + dy * ts, r * ts, 0, Math.PI * 2); ctx.fill();
      }
    }
    hill(478, 10, mode === 'day' ? '#4e7d46' : '#16281f', 7.7);
  });

/** Cemetery lawn: mown patches, hundreds of blade strokes, clover, dry spots. */
const getRichGrassTex = (): THREE.CanvasTexture => makeTex('cemGrassRich', 512, 512, (ctx) => {
  ctx.fillStyle = '#57854e'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) { // mowing stripes
    ctx.fillStyle = i % 2 ? 'rgba(255,255,230,0.05)' : 'rgba(20,50,26,0.06)';
    ctx.fillRect(i * 64, 0, 64, 512);
  }
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = ['rgba(130,180,95,0.20)', 'rgba(36,74,40,0.20)', 'rgba(190,175,105,0.14)'][i % 3];
    ctx.beginPath();
    ctx.ellipse(sr(30 + i * 2.9) * 512, sr(30 + i * 4.7) * 512, 18 + sr(i) * 52, 10 + sr(i * 2) * 26, sr(i * 3) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 850; i++) { // individual blades
    const x = sr(500 + i * 1.71) * 512; const y = sr(500 + i * 2.93) * 512;
    const h = 7 + sr(i * 1.3) * 11; const lean = (sr(i * 2.1) - 0.5) * 7;
    ctx.strokeStyle = ['#3b6a38', '#6aa85c', '#86c06e', '#2e5630'][i % 4];
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.4, y - h * 0.6, x + lean, y - h); ctx.stroke();
  }
  for (let i = 0; i < 46; i++) { // clover / tiny flowers
    ctx.fillStyle = i % 3 ? 'rgba(240,246,220,0.85)' : 'rgba(240,205,90,0.9)';
    ctx.beginPath(); ctx.arc(sr(900 + i * 3.3) * 512, sr(900 + i * 5.1) * 512, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}, [5, 5]);

/** Cereal-style product box front (varied shelf stock, not just tubes). */
const getProductBoxTex = (color: string, label: string): THREE.CanvasTexture =>
  makeTex(`pbox_${color}_${label}`, 256, 384, (ctx) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, 0, 256, 46);
    ctx.fillStyle = 'rgba(24,21,39,0.18)'; ctx.fillRect(0, 344, 256, 40);
    ctx.fillStyle = '#f6ead2';
    ctx.beginPath(); ctx.roundRect(22, 66, 212, 240, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(24,21,39,0.25)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#8a2f23';
    ctx.font = '900 40px Georgia, serif'; ctx.fillText('CRISPS', 128, 128);
    drawChipStackIcon(ctx, 128, 205, 52);
    ctx.fillStyle = '#5a4632'; ctx.font = '800 21px Arial, sans-serif';
    ctx.fillText(label.toUpperCase(), 128, 282);
    ctx.fillStyle = '#fff7e6'; ctx.font = '800 19px Arial, sans-serif';
    ctx.fillText('FAMILY SIZE', 128, 32);
  });

/** Short tin can label. */
const getTinTex = (color: string, label: string): THREE.CanvasTexture =>
  makeTex(`tin_${color}_${label}`, 384, 256, (ctx) => {
    ctx.fillStyle = '#f2e6cc'; ctx.fillRect(0, 0, 384, 256);
    ctx.fillStyle = color; ctx.fillRect(0, 0, 384, 52); ctx.fillRect(0, 204, 384, 52);
    for (const cx of [96, 288]) {
      ctx.textAlign = 'center'; ctx.fillStyle = '#8a2f23';
      ctx.font = '900 34px Georgia, serif'; ctx.fillText('CRISPS', cx, 108);
      drawChipStackIcon(ctx, cx, 152, 34);
      ctx.fillStyle = '#5a4632'; ctx.font = '800 16px Arial, sans-serif';
      ctx.fillText(label.toUpperCase(), cx, 196);
    }
    for (let i = 0; i < 30; i++) { // metal sheen streaks
      ctx.fillStyle = `rgba(255,255,255,${0.05 + sr(i * 2.7) * 0.10})`;
      ctx.fillRect(sr(i * 9.3) * 384, 0, 3, 256);
    }
  });

// ---------------------------------------------------------------------------
// Small shared primitives (HarborWorld Box/Cyl conventions, + textured variant)
// ---------------------------------------------------------------------------

const Box: React.FC<{
  pos: V3; size: V3; color?: string; map?: THREE.Texture; matKey?: string;
  rot?: V3; outline?: boolean; edges?: boolean; emissive?: string; gloss?: boolean;
}> = ({ pos, size, color = '#ffffff', map, matKey, rot, outline, edges = true, emissive, gloss }) => {
  const geo = useMemo(() => new THREE.BoxGeometry(...size), [size[0], size[1], size[2]]);
  const mat = map && gloss
    ? glossMat(matKey ?? `box_${color}`, map, 0.34)
    : map
      ? texMat(matKey ?? `box_${color}`, map, emissive ? { emissive } : undefined)
      : getToonMat(color, emissive ? { emissive, emissiveIntensity: 0.7 } : undefined);
  return (
    <group position={pos} rotation={rot}>
      {outline && (
        <mesh geometry={geo} scale={[1.045, 1.045, 1.045]}>
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
      <mesh geometry={geo} material={mat} />
      {edges && (
        <lineSegments>
          <edgesGeometry args={[geo]} />
          <lineBasicMaterial color={INK} transparent opacity={0.32} />
        </lineSegments>
      )}
    </group>
  );
};

const Cyl: React.FC<{
  pos: V3; r: number; h: number; color?: string; map?: THREE.Texture; matKey?: string;
  rot?: V3; r2?: number; outline?: boolean; seg?: number; open?: boolean;
}> = ({ pos, r, h, color = '#ffffff', map, matKey, rot, r2, outline, seg = 22, open }) => {
  const mat = map ? texMat(matKey ?? `cyl_${color}`, map) : getToonMat(color);
  return (
    <group position={pos} rotation={rot}>
      {outline && (
        <mesh scale={[1.08, 1.025, 1.08]}>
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

const Sph: React.FC<{ pos: V3; r: number; color: string; scale?: V3; outline?: boolean; map?: THREE.Texture; matKey?: string }> =
  ({ pos, r, color, scale, outline, map, matKey }) => (
    <group position={pos} scale={scale}>
      {outline && (
        <mesh scale={1.07}>
          <sphereGeometry args={[r, 18, 14]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
      <mesh material={map ? texMat(matKey ?? `sph_${color}`, map) : getToonMat(color)}>
        <sphereGeometry args={[r, 18, 14]} />
      </mesh>
    </group>
  );

// ---------------------------------------------------------------------------
// Saddle chips
// ---------------------------------------------------------------------------

/** Hyperbolic-paraboloid disc: the famous saddle. Cached geometry per radius. */
const saddleCache = new Map<number, THREE.BufferGeometry>();
function saddleGeometry(r: number): THREE.BufferGeometry {
  const hit = saddleCache.get(r);
  if (hit) return hit;
  const rings = 6; const sectors = 30;
  const pos: number[] = []; const uv: number[] = []; const idx: number[] = [];
  for (let ring = 0; ring <= rings; ring++) {
    const rr = (ring / rings) * r;
    for (let s = 0; s <= sectors; s++) {
      const a = (s / sectors) * Math.PI * 2;
      const x = Math.cos(a) * rr; const y = Math.sin(a) * rr;
      const z = 0.42 * ((x * x - y * y) / r); // saddle lift, ~±0.42r at rim
      pos.push(x, y, z);
      uv.push(0.5 + x / (2 * r), 0.5 + y / (2 * r));
    }
  }
  for (let ring = 0; ring < rings; ring++) {
    for (let s = 0; s < sectors; s++) {
      const a = ring * (sectors + 1) + s; const b = a + sectors + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  saddleCache.set(r, g);
  return g;
}

export interface SaddleChipProps {
  position?: V3; rotation?: V3; scale?: number; radius?: number;
}

/** One curved saddle chip. Lies flat (saddle up) by default. */
export const SaddleChip: React.FC<SaddleChipProps> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, radius = 0.16 }) => {
  const geo = useMemo(() => saddleGeometry(radius), [radius]);
  const mat = texMat('chip', getChipTex(), { side: THREE.DoubleSide });
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo} material={mat} rotation={[-Math.PI / 2, 0, 0]} />
      {/* rim ink: a slightly larger dark copy under the chip reads as outline */}
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.006, 0]} scale={[1.05, 1.05, 1]}>
        <meshBasicMaterial color="#9a6414" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

export interface ChipStackProps {
  frame?: number; time?: number;
  position?: V3; rotation?: V3; scale?: number;
  count?: number;          // chips in the stack (default 9)
  radius?: number;         // chip radius (default 0.16)
  spread?: number;         // 0 neat stack .. 1 exploded fan (animated by caller)
  wobble?: number;         // 0..1 idle sway amount
  seed?: number;
  build?: number;          // 0 empty .. 1 full: chips descend into place one
                           // by one, bottom first (default 1 = already built)
}

/** Neat nested stack of saddle chips; `spread` fans them apart for reveals,
 *  `build` drops each chip sequentially into its slot from above. */
export const ChipStack: React.FC<ChipStackProps> = ({
  frame, time, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1,
  count = 9, radius = 0.16, spread = 0, wobble = 0, seed = 7, build = 1,
}) => {
  const f = fr(frame, time);
  const sp = clamp01(spread);
  const bd = clamp01(build);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {Array.from({ length: count }, (_, i) => {
        const t = count <= 1 ? 0 : i / (count - 1);
        const sway = wobble * Math.sin(f * 0.14 + i * 0.7 + seed) * 0.03 * t;
        const fanA = (t - 0.5) * sp * 1.5;
        // Per-chip descent: chip i owns slice [i/count, (i+1)/count] of the
        // build; it falls from above the stack into its slot, tilting
        // straight as it lands, with a tiny settle bounce. Not yet dropped
        // chips are not rendered (stack visibly grows, never pre-full).
        const drop = clamp01(bd * count - i);
        if (drop <= 0) return null;
        const fall = 1 - drop;
        const descendY = fall * fall * (0.85 + radius * 2.2);
        const settle = drop > 0.82 ? Math.sin((drop - 0.82) / 0.18 * Math.PI) * radius * 0.10 : 0;
        // Descent path (cutaway tube): the chip spawns above the rim and
        // must enter through the top opening LEVEL and CENTRED. Tilt is
        // quadratic in fall (gone by mid-descent, long before the rim
        // crossing reads) and the settled-stack jitter fades in only as
        // it lands — a tilted, off-centre saddle rim (lift ±0.42r) at
        // full radius intersected the tube wall on the way down.
        const tiltK = fall * fall;
        const jitterK = 1 - fall;
        return (
          <SaddleChip
            key={i}
            radius={radius}
            position={[
              Math.sin(fanA) * sp * 0.55 + sway + (sr(seed + i * 3.1) - 0.5) * 0.012 * jitterK,
              i * radius * (0.30 + sp * 0.85) + descendY + settle,
              (sr(seed + i * 5.7) - 0.5) * 0.012 * jitterK + Math.cos(fanA) * sp * 0.1,
            ]}
            rotation={[
              sp * (t - 0.5) * 0.9 + tiltK * 0.22,
              sr(seed + i * 1.3) * 0.5 * jitterK + sp * t * 2.2 + tiltK * 0.35,
              fanA * 0.8 + tiltK * 0.14,
            ]}
          />
        );
      })}
    </group>
      );
};

// ---------------------------------------------------------------------------
// Hero prop: the snack tube
// ---------------------------------------------------------------------------

export interface SnackTubeProps {
  frame?: number; time?: number;
  position?: V3; rotation?: V3;
  scale?: number;                    // overall scale (tube is 1.05 tall, r 0.21 at scale 1)
  lidOpen?: number;                  // 0 sealed .. 1 lid popped off to the side
  cutaway?: boolean;                 // wedge cut open showing the stacked chips inside
  labelColor?: string;               // band colour of the generic label
  flavor?: string;                   // flavour pill text
  variant?: 'label' | 'prototype';   // printed label vs hand-sketched kraft wrap
  chipsVisible?: boolean;            // chips peeking from the top when lid is open
  wobble?: number;                   // 0..1 jelly wobble (e.g. after landing)
  outline?: boolean;
  stackBuild?: number;               // cutaway only: 0 empty tube .. 1 full stack,
                                     // chips descend in one by one (default 1)
}

/**
 * Tall chip tube with original generic "CRISPS" label, metal rim, pop-off
 * plastic lid, and an optional cutaway wedge revealing the saddle-chip stack.
 * Origin at the base centre so it can stand on tables/floors directly.
 */
export const SnackTube: React.FC<SnackTubeProps> = ({
  frame, time, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1,
  lidOpen = 0, cutaway = false, labelColor = '#c22f22', flavor = 'Original',
  variant = 'label', chipsVisible = true, wobble = 0, outline = true, stackBuild = 1,
}) => {
  const f = fr(frame, time);
  const open = clamp01(lidOpen);
  const H = 1.05; const R = 0.21;
  const baseTex = variant === 'prototype' ? getPrototypeTex() : getTubeLabelTex(labelColor, flavor);
  // Full tube: seam at back, design (u=0.5) faces +z. Cutaway: 80deg wedge
  // missing on the RIGHT FLANK (45deg..125deg from front) so the front
  // label stays whole and readable while the stack shows through the side;
  // chips sit behind the front label plane, never clipping through it.
  // (The old wedge spanned the front itself and ate the label to "CRI".)
  // Label texture is re-registered (repeat/offset) so the design stays put.
  const thetaLength = cutaway ? Math.PI * 2 - 1.396 : Math.PI * 2;
  const thetaStart = cutaway ? 2.182 : Math.PI;
  const labelTex = useMemo(() => {
    if (!cutaway) return baseTex;
    const t = baseTex.clone();
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = thetaLength / (Math.PI * 2);
    t.offset.x = 0.5 - ((Math.PI * 2 - thetaStart) / thetaLength) * t.repeat.x;
    t.needsUpdate = true;
    return t;
  }, [baseTex, cutaway, thetaStart, thetaLength]);
  const labelMat = texMat(`tubeMat_${variant}_${labelColor}_${flavor}_${cutaway ? 'cut' : 'full'}`, labelTex, { side: THREE.DoubleSide });
  const jelly = wobble * Math.sin(f * 0.55) * 0.05;
  // Tight, low arc: lid stays beside the rim (fully in frame even at the
  // 1.32x hero scale / push-in), instead of flying up-and-out and clipping.
  const lidPos: V3 = [
    open * 0.33,
    H + 0.035 + open * 0.13 + Math.sin(open * Math.PI) * 0.17,
    open * 0.13,
  ];
  return (
    <group position={position}
      rotation={[rotation[0], rotation[1] + (cutaway ? -0.45 : 0), rotation[2]]}
      scale={[scale * (1 + jelly), scale * (1 - jelly * 0.7), scale * (1 + jelly)]}>
      <BlobShadow pos={[0, 0.002, 0]} size={[0.62, 0.5]} />
      {/* body */}
      {outline && (
        <mesh position={[0, H / 2, 0]} scale={[1.07, 1.012, 1.07]}>
          <cylinderGeometry args={[R, R, H, 36, 1, true, thetaStart, thetaLength]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
      <mesh position={[0, H / 2, 0]} material={labelMat}>
        <cylinderGeometry args={[R, R, H, 36, 1, true, thetaStart, thetaLength]} />
      </mesh>
      {/* foil inner wall (visible in cutaway / from above) */}
      <mesh position={[0, H / 2, 0]}>
        <cylinderGeometry args={[R - 0.012, R - 0.012, H - 0.02, 36, 1, true, thetaStart, thetaLength]} />
        <meshBasicMaterial color="#d8cfc0" side={THREE.BackSide} />
      </mesh>
      {/* cut edges: pale cardboard strips along the wedge */}
      {cutaway && [thetaStart, thetaStart + thetaLength].map((a, i) => (
        <Box
          key={i}
          pos={[Math.sin(a) * (R - 0.006), H / 2, Math.cos(a) * (R - 0.006)]}
          size={[0.016, H, 0.03]} color="#e9dcc2" rot={[0, a, 0]} edges={false}
        />
      ))}
      {/* chips inside (building stack for cutaway, peek stack when lid pops).
          Chip radius 0.155 (+5% rim ink = 0.163, saddle lift ±0.065):
          worst-case tilted rim extent sqrt(0.163^2+0.065^2)=0.175 clears
          the 0.198 inner wall by 0.023 all the way down the descent, so
          the chip enters the top opening without clipping the wall.
          (Was 0.168/0.175 — rim grazed the wall, read as a wall clip
          through the cutaway wedge.) */}
      {cutaway ? (
        <ChipStack frame={f} position={[0, 0.06, 0]} count={17} radius={0.155} seed={13}
          build={stackBuild} />
      ) : chipsVisible && open > 0.04 ? (
        <group position={[0, H - 0.24 + open * 0.07, 0]} scale={Math.min(1, open * 2.2)}>
          <ChipStack frame={f} count={4} radius={0.16} wobble={0.4} seed={21} />
        </group>
      ) : null}
      {/* sealed foil membrane under the lid (fades as lid opens) */}
      {!cutaway && open < 0.6 && (
        <mesh position={[0, H - 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[R - 0.015, 32]} />
          <meshBasicMaterial color="#cfd4d9" transparent opacity={1 - open / 0.6} />
        </mesh>
      )}
      {/* metal top rim + bottom rim */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={getToonMat('#b9c1c9', { emissive: '#5a646e', emissiveIntensity: 0.25 })}>
        <torusGeometry args={[R - 0.004, 0.018, 10, 40]} />
      </mesh>
      <Cyl pos={[0, 0.022, 0]} r={R + 0.004} h={0.045} color="#aeb7c0" seg={36} />
      <mesh position={[0, 0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R, 32]} />
        <meshBasicMaterial color="#8d97a1" />
      </mesh>
      {/* plastic lid: cap + grip ridges, pops up-and-over with lidOpen */}
      <group position={lidPos} rotation={[open * 0.45, 0, open * 0.8]}>
        <Cyl pos={[0, 0, 0]} r={R + 0.022} h={0.07} color="#f2ede2" seg={36} outline={outline} />
        <mesh position={[0, 0.038, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[R + 0.01, 36]} />
          <meshBasicMaterial color="#e6dfd0" />
        </mesh>
        <mesh position={[0, 0.042, 0]} rotation={[Math.PI / 2, 0, 0]} material={getToonMat(labelColor)}>
          <torusGeometry args={[R * 0.55, 0.012, 8, 32]} />
        </mesh>
        {Array.from({ length: 18 }, (_, i) => {
          const a = (i / 18) * Math.PI * 2;
          return (
            <Box
              key={i}
              pos={[Math.sin(a) * (R + 0.024), 0, Math.cos(a) * (R + 0.024)]}
              size={[0.014, 0.062, 0.014]} color="#ddd5c4" rot={[0, a, 0]} edges={false}
            />
          );
        })}
      </group>
    </group>
  );
};

/** Cheap shelf tube (3 meshes) for aisle rows — same generic label. */
const MiniTube: React.FC<{ pos: V3; color: string; flavor: string; s?: number; rotY?: number }> =
  ({ pos, color, flavor, s = 1, rotY = 0 }) => (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.26, 0]} material={texMat(`mini_${color}_${flavor}`, getTubeLabelTex(color, flavor))}>
        <cylinderGeometry args={[0.105, 0.105, 0.52, 20, 1, false, Math.PI, Math.PI * 2]} />
      </mesh>
      <Cyl pos={[0, 0.535, 0]} r={0.112} h={0.035} color="#f2ede2" seg={20} />
      <Cyl pos={[0, 0.012, 0]} r={0.108} h={0.024} color="#aeb7c0" seg={20} />
    </group>
  );

/** Boxed product with a printed front (sides stay plain colour). */
const ProductBox: React.FC<{ pos: V3; color: string; label: string; s?: number; rotY?: number }> =
  ({ pos, color, label, s = 1, rotY = 0 }) => {
    const mats = useMemo(() => {
      const side = getToonMat(color);
      const front = texMat(`pboxMat_${color}_${label}`, getProductBoxTex(color, label));
      return [side, side, side, side, front, side];
    }, [color, label]);
    return (
      <group position={pos} rotation={[0, rotY, 0]} scale={s}>
        <mesh position={[0, 0.30, 0]} material={mats}>
          <boxGeometry args={[0.40, 0.60, 0.16]} />
        </mesh>
      </group>
    );
  };

/** Short tin + a dip jar: shelf variety so rows are not one repeated can. */
const TinCan: React.FC<{ pos: V3; color: string; label: string; s?: number; rotY?: number }> =
  ({ pos, color, label, s = 1, rotY = 0 }) => (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.17, 0]} material={texMat(`tinMat_${color}_${label}`, getTinTex(color, label))}>
        <cylinderGeometry args={[0.14, 0.14, 0.34, 22, 1, false, Math.PI, Math.PI * 2]} />
      </mesh>
      <Cyl pos={[0, 0.35, 0]} r={0.145} h={0.025} color="#c3ccd4" seg={22} />
      <Cyl pos={[0, 0.012, 0]} r={0.145} h={0.025} color="#aeb7c0" seg={22} />
    </group>
  );

const DipJar: React.FC<{ pos: V3; color: string; s?: number }> = ({ pos, color, s = 1 }) => (
  <group position={pos} scale={s}>
    <Cyl pos={[0, 0.13, 0]} r={0.115} h={0.26} color="#f0e2c4" seg={20} />
    <Cyl pos={[0, 0.13, 0]} r={0.12} h={0.13} color={color} seg={20} />
    <Cyl pos={[0, 0.285, 0]} r={0.12} h={0.05} color="#c22f22" seg={20} />
  </group>
);

// ---------------------------------------------------------------------------
// Chip bag (the crushable rival)
// ---------------------------------------------------------------------------

export interface ChipBagProps {
  frame?: number; time?: number;
  position?: V3; rotation?: V3; scale?: number;
  color?: string; label?: string;
  crush?: number;   // 0 puffy .. 1 flattened
  droop?: number;   // 0 fresh & upright .. 1 stale, slumped over
  seed?: number;
}

/** Crinkled foil bag: noise-displaced pillow, sealed crimped ends, flat shading. */
export const ChipBag: React.FC<ChipBagProps> = ({
  frame, time, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1,
  color = '#2e6f6a', label = 'Sour Cream', crush = 0, droop = 0, seed = 5,
}) => {
  const f = fr(frame, time);
  const cr = clamp01(crush); const dr = clamp01(droop);
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.5, 22, 18);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i);
      const n = 1 + (sr(seed * 91 + Math.round((x + 1) * 40) * 3 + Math.round((y + 1) * 40) * 7 + Math.round((z + 1) * 40)) - 0.5) * 0.16;
      // Rectangular pillow, not a disc: superellipse shaping squares off the
      // x/z cross-section, sides stay flatter, belly bulges front/back.
      const sq = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.72);
      const pinch = 1 - Math.pow(Math.abs(y) * 2, 3) * 0.55;
      p.setXYZ(i, sq(x) * 0.60 * n, y * 0.94, sq(z) * 0.30 * pinch * n);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);
  const breathe = (1 - cr) * Math.sin(f * 0.09 + seed) * 0.012;
  return (
    <group
      position={position}
      rotation={[rotation[0] + dr * 0.22, rotation[1], rotation[2] + dr * 0.18 + cr * 0.10]}
      scale={[scale * 0.82 * (1 + cr * 0.30), scale * 0.82 * (1 - cr * 0.42 - dr * 0.10), scale * 0.82 * (1 - cr * 0.45 + breathe)]}
    >
      <BlobShadow pos={[0, -0.44, 0]} size={[0.66, 0.38]} />
      <mesh geometry={geo} material={texMat(`bagMat_${color}_${label}`, getBagTex(color, label), { flat: true })} />
      {/* crimped seals; the top one flops over as the bag goes stale */}
      <group position={[0, 0.47, 0]} rotation={[dr * 0.55, 0, dr * 0.22]}>
        <Box pos={[0, 0.035, 0]} size={[0.54, 0.075, 0.045]} color={color} outline />
        {[-0.20, -0.10, 0, 0.10, 0.20].map((x, i) => (
          <Box key={i} pos={[x, 0.035, 0.026]} size={[0.018, 0.07, 0.006]} color="#181527" edges={false} />
        ))}
      </group>
      <Box pos={[0, -0.475, 0]} size={[0.52, 0.07, 0.05]} color={color} outline />
      {/* escaping crumbs when crushed */}
      {cr > 0.25 && [0, 1, 2, 3, 4].map((i) => {
        const p = clamp01(cr * 1.6 - i * 0.16);
        return (
          <SaddleChip
            key={i} radius={0.055}
            position={[(sr(seed + i * 7) - 0.5) * 0.9 * p, -0.42 + Math.sin(p * Math.PI) * 0.22, 0.28 + p * 0.22]}
            rotation={[i * 1.3 + p * 2, i * 2.1, p * 3]}
            scale={p}
          />
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Particles: dust motes + falling leaves (deterministic loops)
// ---------------------------------------------------------------------------

export interface DustParticlesProps {
  frame?: number; time?: number;
  count?: number; center?: V3; bounds?: V3; opacity?: number; color?: string;
}

export const DustParticles: React.FC<DustParticlesProps> = ({
  frame, time, count = 30, center = [0, 1.7, 0.2], bounds = [3.0, 2.6, 1.6], opacity = 0.5, color = '#fff3c4',
}) => {
  const f = fr(frame, time);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const ox = sr(i * 3.71 + 1) - 0.5; const oy = sr(i * 5.13 + 2); const oz = sr(i * 7.77 + 3) - 0.5;
        const px = center[0] + ox * bounds[0] + Math.sin(f * 0.021 + i * 1.7) * 0.16;
        const py = center[1] + (oy - 0.5) * bounds[1] + Math.cos(f * 0.017 + i * 2.3) * 0.13;
        const pz = center[2] + oz * bounds[2];
        const tw = 0.55 + 0.45 * Math.sin(f * 0.11 + i * 2.9);
        return (
          <mesh key={i} position={[px, py, pz]}>
            <circleGeometry args={[0.012 + sr(i * 9.1) * 0.02, 8]} />
            <meshBasicMaterial color={color} transparent opacity={opacity * tw} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export interface FallingLeavesProps {
  frame?: number; time?: number;
  count?: number; center?: V3; bounds?: V3; speed?: number;
}

const LEAF_COLORS = ['#d98a3d', '#c96a2e', '#e3b34e', '#a85a34', '#8fae4e'];

export const FallingLeaves: React.FC<FallingLeavesProps> = ({
  frame, time, count = 22, center = [0, 1.8, 0.3], bounds = [3.4, 3.6, 1.8], speed = 1,
}) => {
  const f = fr(frame, time);
  const leafGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.07);
    s.quadraticCurveTo(0.055, -0.01, 0, 0.08);
    s.quadraticCurveTo(-0.055, -0.01, 0, -0.07);
    return new THREE.ShapeGeometry(s);
  }, []);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const fall = ((f * 0.0038 * speed * (0.7 + sr(i * 4.3) * 0.7) + sr(i * 6.1)) % 1);
        const px = center[0] + (sr(i * 3.3) - 0.5) * bounds[0] + Math.sin(f * 0.05 + i * 2.2) * 0.28;
        const py = center[1] + bounds[1] / 2 - fall * bounds[1];
        const pz = center[2] + (sr(i * 8.9) - 0.5) * bounds[2];
        return (
          <mesh
            key={i} geometry={leafGeo} position={[px, py, pz]}
            rotation={[f * 0.045 * (1 + sr(i)) + i, f * 0.06 + i * 2, Math.sin(f * 0.08 + i) * 0.8]}
            scale={0.8 + sr(i * 2.2) * 0.7}
          >
            <meshBasicMaterial color={LEAF_COLORS[i % LEAF_COLORS.length]} side={THREE.DoubleSide} transparent opacity={0.95} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Alias matching the brief's naming. */
export const Leaves = FallingLeaves;

// ---------------------------------------------------------------------------
// Scene: 1960s kitchen / factory floor
// ---------------------------------------------------------------------------

export interface Kitchen1960sProps {
  frame?: number; time?: number;
  variant?: 'kitchen' | 'factory';
  bagCrush?: number;   // crush amount for the bag on the table / conveyor
  children?: React.ReactNode;
}

/** Checkered floor, mint cabinets, window light; factory variant swaps in a
 *  moving conveyor + shelves of tubes. Tabletop surface at y=0.70, front
 *  edge z≈-0.31 — props standing on the table seat at y=0.70. */
export const Kitchen1960s: React.FC<Kitchen1960sProps> = ({ frame, time, variant = 'kitchen', bagCrush = 0, children }) => {
  const f = fr(frame, time);
  const woodTex = getRichWoodTex('kitchenTableWood', '#a9743f', '#5d3c20', 5);
  const beltTex = useMemo(() => {
    const t = makeTex('beltBase', 256, 128, (ctx) => {
      ctx.fillStyle = '#33383f'; ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 10, 128);
      speckle(ctx, 256, 128, 120, 19, ['rgba(255,255,255,0.08)', 'rgba(0,0,0,0.25)'], 2);
    }, [4, 1]);
    const clone = t.clone();
    clone.needsUpdate = true;
    return clone;
  }, []);
  beltTex.offset.x = -((f * 0.012) % 1); // deterministic belt scroll
  const lampSway = Math.sin(f * 0.045) * 0.035;
  const clockA = -(f / FPS) * (Math.PI * 2 / 60) * 6; // stylised fast second hand
  return (
    <>
      <ambientLight intensity={0.66} color="#ffe9c9" />
      <directionalLight position={[2.6, 4.2, 3.2]} intensity={1.45} color="#ffd9a0" />
      <directionalLight position={[-3.2, 2.4, 2.6]} intensity={0.35} color="#bcd4e8" />
      <hemisphereLight args={['#fff2dd', '#5a6a5e', 0.42]} />

      {/* back wall + floor: kitchen wallpaper/gloss checker vs factory
          brick/polished concrete, so the two beats no longer share one set */}
      <mesh position={[0, 2.3, -1.7]}
        material={variant === 'kitchen' ? texMat('wallpaper', getWallpaperTex()) : texMat('factoryBrick', getBrickTex())}>
        <planeGeometry args={[7.5, 4.8]} />
      </mesh>
      <mesh position={[0, 0, 0.7]} rotation={[-Math.PI / 2, 0, 0]}
        material={variant === 'kitchen'
          ? glossMat('checkerFloor', getCheckerFloorTex(), 0.24)
          : glossMat('factoryFloor', getConcreteTex(), 0.38)}>
        <planeGeometry args={[7.5, 5.2]} />
      </mesh>
      {variant === 'factory' && ( /* painted safety line on the concrete */
        <mesh position={[0, 0.006, 1.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[7.5, 0.09]} />
          <meshBasicMaterial color="#e8b93e" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      )}
      <Box pos={[0, 0.09, -1.66]} size={[7.5, 0.18, 0.06]} color="#8a6844" edges={false} />

      {/* window (right) with warm panes + light shaft + floor gobo patch */}
      <group position={[1.28, 2.25, -1.62]}>
        <Box pos={[0, 0, -0.02]} size={[1.06, 1.42, 0.07]} color="#f3e9d2" outline />
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[0.94, 1.30]} />
          <meshBasicMaterial map={getOutdoorTex('day')} />
        </mesh>
        {/* gingham curtains, tied back */}
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.44, 0.18, 0.06]} rotation={[0, 0, side * 0.10]}>
            <Box pos={[0, 0, 0]} size={[0.20, 1.05, 0.03]} color="#c9552e" />
            {[-0.36, -0.12, 0.12, 0.36].map((y, i) => (
              <Box key={i} pos={[0, y, 0.02]} size={[0.20, 0.07, 0.012]} color="#f3e9d2" edges={false} />
            ))}
            <Box pos={[-side * 0.04, -0.18, 0.03]} size={[0.24, 0.06, 0.03]} color="#d9b96a" edges={false} />
          </group>
        ))}
        <Cyl pos={[0, 0.78, 0.07]} r={0.022} h={1.24} color="#8a6844" rot={[0, 0, Math.PI / 2]} />
        <Box pos={[0, 0, 0.04]} size={[0.06, 1.42, 0.03]} color="#f3e9d2" edges={false} />
        <Box pos={[0, 0, 0.04]} size={[1.06, 0.06, 0.03]} color="#f3e9d2" edges={false} />
        {/* little plant on the sill */}
        <Cyl pos={[-0.34, -0.78, 0.10]} r={0.075} h={0.13} color="#b45a38" r2={0.09} outline />
        {[0, 1, 2].map((i) => (
          <Sph key={i} pos={[-0.34 + (i - 1) * 0.07, -0.62 + (i % 2) * 0.05, 0.10]} r={0.065} color="#4e7d46" />
        ))}
      </group>
      <SoftShaft pos={[0.78, 1.72, -1.02]} rotZ={0.60} size={[1.15, 2.9]} opacity={0.15} />
      <mesh position={[0.35, 0.012, -0.35]} rotation={[-Math.PI / 2, 0, 0.5]}>
        <planeGeometry args={[1.7, 1.15]} />
        <meshBasicMaterial color="#ffe9b0" transparent opacity={0.13} depthWrite={false} />
      </mesh>

      {variant === 'kitchen' ? (
        <>
          {/* BG plate shelf + framed picture on the wallpaper */}
          <group position={[0.28, 3.02, -1.62]}>
            <Box pos={[0, -0.16, 0.05]} size={[0.95, 0.05, 0.16]} color="#8a6844" outline />
            {[-0.32, -0.11, 0.11, 0.32].map((x, i) => (
              <Cyl key={i} pos={[x, 0, 0.05]} r={0.095} h={0.025} rot={[Math.PI / 2 - 0.18, 0, 0]}
                color={['#f3e9d2', '#bfe0da', '#f3e9d2', '#e8b9a5'][i]} outline />
            ))}
          </group>
          <group position={[-0.18, 2.18, -1.64]} rotation={[0, 0, 0.03]}>
            <Box pos={[0, 0, 0]} size={[0.52, 0.66, 0.04]} color="#6d4525" outline />
            <mesh position={[0, 0, 0.025]}>
              <planeGeometry args={[0.42, 0.56]} />
              <meshBasicMaterial map={getOutdoorTex('day')} />
            </mesh>
          </group>
          {/* mint cabinets + counter (left/back) */}
          <BlobShadow pos={[-1.05, 0.004, -1.05]} size={[1.9, 0.85]} />
          <group position={[-1.05, 0, -1.28]}>
            <Box pos={[0, 0.48, 0]} size={[1.55, 0.96, 0.62]} color="#4e8a80" outline />
            <Box pos={[0, 1.0, 0.02]} size={[1.66, 0.08, 0.70]} color="#f3e9d2" outline />
            {[-0.52, 0, 0.52].map((x, i) => (
              <group key={i}>
                <Box pos={[x, 0.50, 0.325]} size={[0.44, 0.78, 0.03]} color="#5da295" />
                <Sph pos={[x + 0.15, 0.50, 0.37]} r={0.028} color="#d9b96a" />
              </group>
            ))}
            {/* wall cabinet + jars */}
            <Box pos={[-0.18, 2.28, -0.12]} size={[1.25, 0.95, 0.4]} color="#4e8a80" outline />
            {[-0.48, -0.18, 0.12].map((x, i) => (
              <group key={i}>
                <Box pos={[x, 2.28, 0.10]} size={[0.26, 0.82, 0.03]} color="#bfe0da" />
                <Sph pos={[x + 0.08, 2.28, 0.14]} r={0.024} color="#d9b96a" />
              </group>
            ))}
            {[0.52, 0.72].map((x, i) => (
              <group key={i} position={[x, 1.04, 0.05]}>
                <Cyl pos={[0, 0.13, 0]} r={0.085} h={0.26} color={i ? '#e8b93e' : '#d96a4e'} outline />
                <Cyl pos={[0, 0.285, 0]} r={0.09} h={0.04} color="#8a6844" />
              </group>
            ))}
          </group>
          {/* wall clock, ticking */}
          <group position={[-1.42, 2.95, -1.60]}>
            <Cyl pos={[0, 0, 0]} r={0.21} h={0.05} color="#c22f22" rot={[Math.PI / 2, 0, 0]} outline />
            <mesh position={[0, 0, 0.028]}>
              <circleGeometry args={[0.175, 28]} />
              <meshBasicMaterial color="#fff7e6" />
            </mesh>
            <group position={[0, 0, 0.04]} rotation={[0, 0, clockA]}>
              <Box pos={[0, 0.07, 0]} size={[0.014, 0.15, 0.006]} color={INK} edges={false} />
            </group>
            <Box pos={[0.045, 0.02, 0.04]} size={[0.11, 0.018, 0.006]} color={INK} rot={[0, 0, -0.5]} edges={false} />
          </group>
        </>
      ) : (
        <>
          {/* factory: shelf wall of varied stock + moving conveyor */}
          <BlobShadow pos={[-1.02, 0.004, -1.22]} size={[2.0, 0.8]} />
          <group position={[-1.02, 0, -1.38]}>
            {[0.55, 1.25, 1.95].map((y, r) => (
              <group key={r}>
                <Box pos={[0, y, 0]} size={[1.7, 0.06, 0.42]} color="#7a828c" outline />
                {r === 1 ? (
                  <>
                    <ProductBox pos={[-0.58, y + 0.03, 0.02]} s={0.92} color="#31517d" label="BBQ" rotY={0.06} />
                    <TinCan pos={[-0.08, y + 0.03, 0.05]} s={1.05} color="#e08a1e" label="Cheddar" />
                    <DipJar pos={[0.34, y + 0.03, 0.05]} s={1.1} color="#7a4a8a" />
                    <MiniTube pos={[0.68, y + 0.03, 0]} s={1.0} color="#c22f22" flavor="Original" rotY={-0.12} />
                  </>
                ) : [-0.62, -0.21, 0.21, 0.62].map((x, i) => (
                  <MiniTube
                    key={i} pos={[x, y + 0.03, (i % 2) * 0.07 - 0.02]} s={1.02}
                    color={['#c22f22', '#2e6f6a', '#e08a1e', '#31517d'][(i + r) % 4]}
                    flavor={['Original', 'Sour Cream', 'Cheddar', 'BBQ'][(i + r) % 4]}
                    rotY={(sr(i * 7 + r * 3) - 0.5) * 0.3}
                  />
                ))}
              </group>
            ))}
            {[-0.82, 0.82].map((x, i) => (
              <Box key={i} pos={[x, 1.25, 0]} size={[0.07, 2.5, 0.42]} color="#5d646e" />
            ))}
          </group>
          {/* stacked crates, BG right */}
          <group position={[1.55, 0, -1.30]} rotation={[0, -0.18, 0]}>
            <BlobShadow pos={[0, 0.004, 0.1]} size={[0.95, 0.7]} />
            <Box pos={[0, 0.28, 0]} size={[0.72, 0.56, 0.56]} map={getRichWoodTex('crateWood', '#b98a56', '#6d4a26', 4)} matKey="crate" outline />
            <Box pos={[0.05, 0.80, 0]} size={[0.60, 0.48, 0.48]} map={getRichWoodTex('crateWood', '#b98a56', '#6d4a26', 4)} matKey="crate" rot={[0, 0.22, 0]} outline />
            <MiniTube pos={[-0.14, 1.04, 0.05]} s={0.95} color="#2e6f6a" flavor="Sour Cream" />
            <MiniTube pos={[0.16, 1.04, -0.04]} s={0.95} color="#c22f22" flavor="Original" rotY={0.3} />
          </group>
          <BlobShadow pos={[0.55, 0.004, -0.45]} size={[2.7, 0.95]} />
          <group position={[0.55, 0, -0.55]}>
            <Box pos={[0, 0.78, 0]} size={[2.5, 0.14, 0.72]} color="#5d646e" outline />
            <mesh position={[0, 0.858, 0]} rotation={[-Math.PI / 2, 0, 0]} material={texMat('belt', beltTex)}>
              <planeGeometry args={[2.44, 0.62]} />
            </mesh>
            {[-1.05, -0.55, 0, 0.55, 1.05].map((x, i) => (
              <Cyl key={i} pos={[x, 0.70, 0.38]} r={0.075} h={0.05} color="#aeb7c0"
                rot={[Math.PI / 2, 0, 0]} />
            ))}
            {[-1.1, 1.1].map((x, i) => (
              <Box key={i} pos={[x, 0.36, 0]} size={[0.12, 0.72, 0.6]} color="#4a5058" />
            ))}
            {/* tubes riding the belt, looping deterministically */}
            {[0, 1, 2].map((i) => {
              const p = ((f * 0.0045 + i / 3) % 1);
              const x = lerp(-1.15, 1.15, p);
              return (
                <MiniTube key={i} pos={[x, 0.86, 0]} s={1.05}
                  color={['#c22f22', '#e08a1e', '#2e6f6a'][i]}
                  flavor={['Original', 'Cheddar', 'Sour Cream'][i]} />
              );
            })}
          </group>
        </>
      )}

      {/* Wood table (kitchen only) with the rival bag + bowl of chips.
          Lowered (surface y=0.70, was 0.845) and pushed BACK (front edge
          z≈-0.31, was -0.01; characters stand z≥0.67): the old top edge
          projected across faces at mouth height. Nothing crosses a face.
          Factory crowd shots (worked/laugh) get NO table/bowl at all —
          the conveyor + shelf wall already stage those beats. */}
      {variant === 'kitchen' && (
      <group position={[0.18, 0, -0.25]}>
        <BlobShadow pos={[0, 0.004, -0.42]} size={[2.15, 1.05]} />
        <Box pos={[0, 0.655, -0.42]} size={[1.9, 0.09, 0.72]} map={woodTex} matKey="kitchenTable" outline gloss />
        {[[-0.82, -0.70], [0.82, -0.70], [-0.82, -0.14], [0.82, -0.14]].map(([x, z], i) => (
          <Box key={i} pos={[x, 0.305, z]} size={[0.09, 0.61, 0.09]} color="#7a5230" />
        ))}
        {/* Rival bag grounded on the FLOOR beside the table's left leg,
            below hip height with its contact shadow, clear of every head.
            Centre drops with crush so the seal stays seated as it squashes.
            (Was scale 0.60 on the table's back edge, centre y=1.10 — a
            head-height bag floating behind the shopper, held by nobody;
            every tabletop slot sits behind a character in these shots.) */}
        <BlobShadow pos={[-0.88, 0.004, 0.80]} size={[0.50, 0.36]} />
        <ChipBag frame={f} position={[-0.88, 0.201 - bagCrush * 0.08, 0.80]} rotation={[0, 0.12, 0]} scale={0.48}
          crush={bagCrush} droop={bagCrush * 0.7} color="#c9552e" label="Original" seed={9} />
        {/* bowl of loose chips on the lowered top, back-right corner */}
        <BlobShadow pos={[0.58, 0.703, -0.52]} size={[0.55, 0.45]} />
        <group position={[0.58, 0.70, -0.52]}>
          <Cyl pos={[0, 0.06, 0]} r={0.17} r2={0.23} h={0.13} color="#31517d" outline seg={26} />
          <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]} material={getToonMat('#f3e9d2')}>
            <torusGeometry args={[0.225, 0.018, 8, 30]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <SaddleChip key={i} radius={0.11}
              position={[(sr(i * 7.3) - 0.5) * 0.20, 0.135 + (i % 3) * 0.03, (sr(i * 3.9) - 0.5) * 0.17]}
              rotation={[(sr(i * 2) - 0.5) * 0.7, i * 1.26, (sr(i * 5) - 0.5) * 0.7]} />
          ))}
        </group>
      </group>
      )}

      {/* hanging enamel lamp, gentle sway */}
      <group position={[-0.15, 3.85, 0.35]} rotation={[0, 0, lampSway]}>
        <Cyl pos={[0, -0.35, 0]} r={0.014} h={0.7} color={INK} />
        <mesh position={[0, -0.78, 0]} material={getToonMat('#2e6f6a', { side: THREE.DoubleSide })}>
          <coneGeometry args={[0.30, 0.24, 26, 1, true]} />
        </mesh>
        <Sph pos={[0, -0.88, 0]} r={0.065} color="#ffe9b0" />
        <pointLight position={[0, -0.95, 0.1]} intensity={6} distance={5} color="#ffd9a0" />
      </group>

      {/* FG door-frame edges: cropped jambs frame the shot, clear of faces */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.04, 0, 1.25]}>
          <Box pos={[0, 1.9, 0]} size={[0.13, 3.9, 0.14]} map={getRichWoodTex('doorWood', '#7a5230', '#46301a', 6)} matKey="doorFrame" edges={false} />
          <Box pos={[-side * 0.09, 1.9, 0.02]} size={[0.05, 3.9, 0.18]} color="#5d3c20" edges={false} />
        </group>
      ))}
      <Box pos={[0, 3.60, 1.25]} size={[2.25, 0.15, 0.14]} map={getRichWoodTex('doorWood', '#7a5230', '#46301a', 6)} matKey="doorFrame" edges={false} />
      <DustParticles frame={f} count={22} center={[0.55, 1.9, -0.5]} bounds={[2.2, 2.2, 1.2]} opacity={0.45} />
      {children}
    </>
  );
};

// ---------------------------------------------------------------------------
// Scene: design desk with blueprint
// ---------------------------------------------------------------------------

export interface BlueprintDeskProps {
  frame?: number; time?: number;
  lidOpen?: number;      // prototype tube lid
  drawProgress?: number; // 0..1 pencil line being drawn across the blueprint
  children?: React.ReactNode;
}

/** Drafting desk: blueprint with tube sketch, pencil, ruler, lamp, prototype. */
export const BlueprintDesk: React.FC<BlueprintDeskProps> = ({ frame, time, lidOpen = 0, drawProgress = 0, children }) => {
  const f = fr(frame, time);
  const woodTex = getRichWoodTex('deskWood', '#8a5a34', '#4c3018', 6);
  const flicker = 0.94 + 0.06 * Math.sin(f * 0.9) * Math.sin(f * 0.23 + 1.7);
  const pencilX = lerp(-0.55, 0.35, easeOut(drawProgress));
  const pencilLift = drawProgress > 0 && drawProgress < 1 ? Math.abs(Math.sin(f * 0.35)) * 0.02 : 0.10 * clamp01(drawProgress);
  return (
    <>
      <ambientLight intensity={0.52} color="#c9d8e8" />
      <directionalLight position={[-2.5, 4, 3.5]} intensity={0.85} color="#ffe0b8" />
      <directionalLight position={[3, 2.2, 2.8]} intensity={0.30} color="#9fc4e4" />
      <hemisphereLight args={['#bcd0e4', '#3c3428', 0.4]} />

      {/* moody teal panelled wall: wainscot + trim gives it architecture */}
      <mesh position={[0, 2.3, -1.7]} material={getToonMat('#33555e')}>
        <planeGeometry args={[7.5, 4.8]} />
      </mesh>
      <Box pos={[0, 0.55, -1.67]} size={[7.5, 1.1, 0.05]} color="#27434c" edges={false} />
      <Box pos={[0, 0.98, -1.65]} size={[7.5, 0.07, 0.07]} color="#8a6844" edges={false} />
      {[-1.5, -0.5, 0.5, 1.5].map((x, i) => (
        <Box key={i} pos={[x, 0.55, -1.64]} size={[0.78, 0.82, 0.03]} color="#2e4e58" />
      ))}
      {/* BG window (night outside) + bookshelf silhouettes at both edges */}
      <group position={[-1.28, 2.85, -1.64]}>
        <Box pos={[0, 0, -0.02]} size={[0.92, 1.30, 0.07]} color="#4a3428" outline />
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[0.78, 1.16]} />
          <meshBasicMaterial map={getOutdoorTex('night')} />
        </mesh>
        <Box pos={[0, 0, 0.04]} size={[0.05, 1.30, 0.03]} color="#4a3428" edges={false} />
        <Box pos={[0, 0.12, 0.04]} size={[0.92, 0.05, 0.03]} color="#4a3428" edges={false} />
      </group>
      {[1.48].map((bx) => (
        <group key={bx} position={[bx, 0, -1.52]}>
          <Box pos={[0, 1.55, 0]} size={[0.62, 3.1, 0.30]} color="#4a3428" outline />
          {[0.62, 1.32, 2.02, 2.72].map((y, r) => (
            <group key={r}>
              <Box pos={[0, y - 0.28, 0.10]} size={[0.54, 0.045, 0.24]} color="#6d4525" edges={false} />
              {[-0.20, -0.12, -0.04, 0.05, 0.14, 0.21].map((x, i) => (
                <Box key={i} pos={[x, y, 0.10]} size={[0.055, 0.42 + ((i + r) % 3) * 0.06, 0.18]}
                  color={['#8a4a3c', '#33555e', '#7a6a3a', '#4e5d3a', '#6a4a6e', '#94502e'][(i + r * 2) % 6]} edges={false} />
              ))}
            </group>
          ))}
        </group>
      ))}
      {[[-1.35, 2.75, 0.06], [1.42, 2.9, -0.05], [1.25, 2.05, 0.09]].map(([x, y, rz], i) => (
        <group key={i} position={[x, y, -1.64]} rotation={[0, 0, rz]}>
          <mesh material={texMat('blueprintPin', getBlueprintTex())}>
            <planeGeometry args={[0.62, 0.47]} />
          </mesh>
          <Sph pos={[0, 0.22, 0.02]} r={0.022} color="#c22f22" />
        </group>
      ))}

      {/* desk: top surface y=0.645 (below chin ~0.75), front edge z=-0.145,
          wholly behind the character plane (z>=0.8) — no desk plane,
          blueprint, ruler or drawer can cross a face. Composition props
          that stand on this desk should seat at y=0.645. */}
      <BlobShadow pos={[0, 0.006, -0.72]} size={[3.3, 1.5]} />
      <Box pos={[0, 0.60, -0.72]} size={[3.1, 0.09, 1.15]} map={woodTex} matKey="deskTop" outline gloss />
      {[[-1.4, -1.15], [1.4, -1.15], [-1.4, -0.28], [1.4, -0.28]].map(([x, z], i) => (
        <Box key={i} pos={[x, 0.28, z]} size={[0.11, 0.56, 0.11]} color="#5d3c20" />
      ))}
      <Box pos={[0.95, 0.40, -0.17]} size={[0.95, 0.36, 0.05]} color="#6d4525" />
      <Sph pos={[0.95, 0.40, -0.12]} r={0.035} color="#d9b96a" />
      <mesh position={[0, 0.005, 0.9]} rotation={[-Math.PI / 2, 0, 0]} material={glossMat('deskFloor', getRichWoodTex('deskFloorWood', '#7a5230', '#46301a', 8, [2.2, 1.6]), 0.42)}>
        <planeGeometry args={[7.5, 4.6]} />
      </mesh>

      {/* the blueprint sheet, slightly askew, corners curling */}
      <group position={[-0.28, 0.652, -0.55]} rotation={[-Math.PI / 2, 0, 0.10]}>
        <mesh material={texMat('blueprint', getBlueprintTex())}>
          <planeGeometry args={[1.72, 1.29]} />
        </mesh>
        <mesh position={[0.80, -0.58, 0.035]} rotation={[0.5, -0.4, 0]} material={texMat('blueprint', getBlueprintTex())}>
          <planeGeometry args={[0.22, 0.18]} />
        </mesh>
      </group>
      {/* second sheet + rolled blueprint */}
      <group position={[0.78, 0.648, -0.30]} rotation={[-Math.PI / 2, 0, -0.22]}>
        <mesh material={texMat('blueprint', getBlueprintTex())}>
          <planeGeometry args={[0.95, 0.71]} />
        </mesh>
      </group>
      <group position={[-1.02, 0.72, -0.95]} rotation={[0, 0.35, Math.PI / 2]}>
        <Cyl pos={[0, 0, 0]} r={0.075} h={1.05} color="#eaf4ff" outline seg={22} />
        <Cyl pos={[0, 0.18, 0]} r={0.082} h={0.07} color="#c22f22" seg={22} />
        <mesh position={[0, 0.53, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.028, 0.072, 22]} />
          <meshBasicMaterial color="#9fc4e4" side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* ruler + pencil (pencil draws when drawProgress animates) */}
      <Box pos={[0.28, 0.668, -0.16]} size={[0.95, 0.018, 0.11]} map={getRulerTex()} matKey="ruler" rot={[0, -0.16, 0]} />
      <group position={[pencilX, 0.688 + pencilLift, -0.38]} rotation={[0, -0.5, Math.PI / 2.25]}>
        <Cyl pos={[0, 0.16, 0]} r={0.026} h={0.52} color="#e8b93e" seg={6} outline />
        <mesh position={[0, -0.145, 0]} rotation={[Math.PI, 0, 0]} material={getToonMat('#e8cf9a')}>
          <coneGeometry args={[0.026, 0.09, 12]} />
        </mesh>
        <mesh position={[0, -0.20, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.010, 0.035, 8]} />
          <meshBasicMaterial color="#2b2b33" />
        </mesh>
        <Cyl pos={[0, 0.445, 0]} r={0.027} h={0.05} color="#e58aa5" seg={12} />
        <Cyl pos={[0, 0.415, 0]} r={0.028} h={0.02} color="#b9c1c9" seg={12} />
      </group>

      {/* prototype tube standing on the blueprint's right edge */}
      <SnackTube frame={f} position={[0.72, 0.645, -0.92]} rotation={[0, -0.15, 0]} scale={0.62}
        variant="prototype" lidOpen={lidOpen} />
      {/* a few loose saddle chips + coffee mug */}
      {[0, 1, 2].map((i) => (
        <SaddleChip key={i} radius={0.115}
          position={[0.30 + i * 0.17, 0.662 + i * 0.012, -0.98 + (i % 2) * 0.14]}
          rotation={[0, i * 1.1, 0]} />
      ))}
      <group position={[-0.95, 0.645, -0.22]}>
        <Cyl pos={[0, 0.11, 0]} r={0.11} h={0.22} color="#c22f22" outline seg={24} />
        <mesh position={[0.13, 0.11, 0]} rotation={[0, 0, -Math.PI / 2]} material={getToonMat('#c22f22')}>
          <torusGeometry args={[0.07, 0.018, 8, 20, Math.PI]} />
        </mesh>
        <mesh position={[0, 0.215, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.095, 24]} />
          <meshBasicMaterial color="#4a2c18" />
        </mesh>
        {[0, 1].map((i) => {
          const p = ((f * 0.016 + i * 0.5) % 1);
          return (
            <mesh key={i} position={[Math.sin(f * 0.14 + i * 3) * 0.03, 0.26 + p * 0.3, 0]} scale={0.6 + p * 1.3}>
              <sphereGeometry args={[0.035, 10, 8]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.35 * (1 - p)} depthWrite={false} />
            </mesh>
          );
        })}
      </group>

      {/* articulated desk lamp (left), warm pool of light. Base pushed to
          the desk's back-left corner and the first arm lengthened/near-
          vertical: elbow lands at ≈(-1.03, 1.57), head at ≈(-1.18, 2.05)
          — left of and above character head space in both desk shots.
          (Was base -1.08 with a 0.62 rad lean: the elbow joint terminated
          INTO the head silhouette.) */}
      <group position={[-1.22, 0.645, -1.12]}>
        <Cyl pos={[0, 0.035, 0]} r={0.15} h={0.07} color="#2b3a42" outline seg={24} />
        <group position={[0, 0.07, 0]} rotation={[0, 0, -0.22]}>
          <Cyl pos={[0, 0.44, 0]} r={0.028} h={0.88} color="#2b3a42" />
          <Sph pos={[0, 0.88, 0]} r={0.05} color="#d9b96a" />
          <group position={[0, 0.88, 0]} rotation={[0, 0, 0.64]}>
            <Cyl pos={[0, 0.25, 0]} r={0.028} h={0.50} color="#2b3a42" />
            <group position={[0, 0.50, 0]} rotation={[0, 0, 0.93]}>
              <mesh material={getToonMat('#2e6f6a', { side: THREE.DoubleSide })}>
                <coneGeometry args={[0.18, 0.26, 26, 1, true]} />
              </mesh>
              <Sph pos={[0, -0.10, 0]} r={0.055} color="#ffe9b0" />
            </group>
          </group>
        </group>
        <pointLight position={[0.75, 1.30, 0.35]} intensity={9 * flicker} distance={5.5} color="#ffd9a0" />
      </group>
      <SoftShaft pos={[-0.72, 1.58, -0.62]} rotZ={-0.60} size={[0.9, 2.0]} opacity={0.13 * flicker} />
      {/* FG: book stack bottom-left, loose sheets bottom-right (edge framing) */}
      <group position={[-1.02, 0, 1.18]} rotation={[0, 0.35, 0]}>
        <Box pos={[0, 0.09, 0]} size={[0.52, 0.18, 0.38]} color="#33555e" outline />
        <Box pos={[0.03, 0.26, 0]} size={[0.46, 0.16, 0.34]} color="#8a4a3c" rot={[0, 0.18, 0]} outline />
        <Box pos={[-0.02, 0.41, 0]} size={[0.40, 0.14, 0.30]} color="#7a6a3a" rot={[0, -0.12, 0]} outline />
      </group>
      <group position={[1.04, 0.02, 1.22]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <mesh material={texMat('blueprint', getBlueprintTex())}>
          <planeGeometry args={[0.72, 0.54]} />
        </mesh>
      </group>

      <DustParticles frame={f} count={20} center={[-0.2, 1.7, 0.1]} bounds={[2.4, 1.8, 1.2]} opacity={0.5} />
      {children}
    </>
  );
};

// ---------------------------------------------------------------------------
// Scene: supermarket snack aisle
// ---------------------------------------------------------------------------

export interface SnackAisleProps {
  frame?: number; time?: number;
  highlight?: number;  // 0..1 glow ring + spotlight feel on the centre hero tube
  children?: React.ReactNode;
}

const AISLE_FLAVORS: Array<[string, string]> = [
  ['#c22f22', 'Original'], ['#2e6f6a', 'Sour Cream'], ['#e08a1e', 'Cheddar'],
  ['#31517d', 'BBQ'], ['#7a4a8a', 'Paprika'], ['#4e7d46', 'Herb'],
];

/** Tall shelves of generic tubes/bags, glossy tile, fluorescent strips. */
export const SnackAisle: React.FC<SnackAisleProps> = ({ frame, time, highlight = 0, children }) => {
  const f = fr(frame, time);
  // one faulty fluorescent tube: mostly steady, occasional deterministic dip
  const dip = Math.sin(f * 0.31) * Math.sin(f * 0.047 + 2) > 0.93 ? 0.45 : 1;
  const glow = clamp01(highlight) * (0.75 + 0.25 * Math.sin(f * 0.18));
  const shelfRows = [0.42, 1.08, 1.74, 2.40];
  return (
    <>
      <ambientLight intensity={0.80} color="#fdf3e2" />
      <directionalLight position={[0.5, 5, 4]} intensity={1.05} color="#fff0d8" />
      <directionalLight position={[-3, 2.5, 3]} intensity={0.30} color="#cfe0f2" />
      <hemisphereLight args={['#ffffff', '#8a97a5', 0.45]} />

      {/* back wall + glossy tile floor with baked sheen + fake reflections */}
      <mesh position={[0, 2.4, -1.85]} material={getToonMat('#cfd9e2')}>
        <planeGeometry args={[8, 5.0]} />
      </mesh>
      <mesh position={[0, 0, 0.8]} rotation={[-Math.PI / 2, 0, 0]} material={glossMat('aisleFloor', getTileFloorTex(), 0.20)}>
        <planeGeometry args={[8, 5.6]} />
      </mesh>
      {/* smeared colour reflections of shelf/sign/fluorescents on polished tile */}
      {([[-0.9, '#c22f22', 0.10], [0.1, '#ffffff', 0.15], [0.95, '#2e6f6a', 0.09], [-0.25, '#e08a1e', 0.07]] as const)
        .map(([x, col, op], i) => (
          <mesh key={i} position={[x, 0.008 + i * 0.0015, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.42, 2.7]} />
            <meshBasicMaterial map={getShaftTex()} color={col} transparent opacity={op} depthWrite={false} />
          </mesh>
        ))}
      {/* ceiling with light panels = BG depth above the shelf line */}
      <mesh position={[0, 4.05, -0.4]} rotation={[Math.PI / 2, 0, 0]} material={getToonMat('#dfe5ea')}>
        <planeGeometry args={[8, 4.4]} />
      </mesh>
      {[-1.2, 0, 1.2].map((x, i) => (
        <mesh key={i} position={[x, 4.03, -0.9]}>
          <boxGeometry args={[0.9, 0.03, 0.5]} />
          <meshBasicMaterial color="#f4fbff" />
        </mesh>
      ))}

      <BlobShadow pos={[0, 0.004, -1.18]} size={[3.5, 0.9]} />
      {/* main shelf unit */}
      <group position={[0, 0, -1.42]}>
        {[-1.42, 1.42].map((x, i) => (
          <Box key={i} pos={[x, 1.55, 0]} size={[0.09, 3.1, 0.55]} color="#5d6a78" outline />
        ))}
        <Box pos={[0, 3.12, 0]} size={[2.95, 0.10, 0.58]} color="#5d6a78" outline />
        <Box pos={[0, 0.10, 0.02]} size={[2.95, 0.20, 0.58]} color="#46525f" outline />
        {shelfRows.map((y, r) => (
          <group key={r}>
            <Box pos={[0, y, 0]} size={[2.85, 0.055, 0.55]} color="#8a97a5" outline />
            {/* price-tag strip along the shelf edge */}
            {[-1.0, -0.34, 0.34, 1.0].map((x, i) => (
              <mesh key={i} position={[x, y - 0.045, 0.30]} rotation={[-0.18, 0, 0]}
                material={texMat('priceTag', getPriceTagTex())}>
                <planeGeometry args={[0.23, 0.145]} />
              </mesh>
            ))}
            {/* one soft shadow strip grounds the whole row (uniform, cheap) */}
            <BlobShadow pos={[0, y + 0.032, 0.06]} size={[2.7, 0.42]} />
            {/* stock: FEWER, LARGER, varied — tubes, boxes, tins, jars, bags,
                staggered in depth with breathing gaps (no identical-can wall) */}
            {r === 0 && (<>
              <ProductBox pos={[-1.02, y + 0.03, 0.0]} s={1.02} color="#c22f22" label="Original" rotY={0.05} />
              <MiniTube pos={[-0.62, y + 0.03, 0.08]} s={1.22} color="#2e6f6a" flavor="Sour Cream" rotY={-0.14} />
              <TinCan pos={[-0.18, y + 0.03, 0.06]} s={1.18} color="#e08a1e" label="Cheddar" />
              <DipJar pos={[0.28, y + 0.03, 0.07]} s={1.25} color="#31517d" />
              <MiniTube pos={[0.72, y + 0.03, -0.02]} s={1.22} color="#7a4a8a" flavor="Paprika" rotY={0.18} />
              <ProductBox pos={[1.02, y + 0.03, 0.0]} s={1.02} color="#4e7d46" label="Herb" rotY={-0.06} />
            </>)}
            {r === 1 && [-0.92, -0.32, 0.34, 0.94].map((x, i) => (
              <ChipBag key={i} frame={f} position={[x, y + 0.30, 0.04]} scale={0.72}
                rotation={[0, (sr(i * 3 + r) - 0.5) * 0.35, 0]}
                color={AISLE_FLAVORS[(i + 2) % 6][0]} label={AISLE_FLAVORS[(i + 2) % 6][1]} seed={i + 3} />
            ))}
            {r === 2 && (<>
              <MiniTube pos={[-1.05, y + 0.03, -0.03]} s={1.22} color="#31517d" flavor="BBQ" rotY={0.12} />
              <ProductBox pos={[-0.72, y + 0.03, 0.02]} s={1.0} color="#e08a1e" label="Cheddar" rotY={-0.05} />
              {/* gap at x=-0.15: hero tube stands proud here */}
              <TinCan pos={[0.38, y + 0.03, 0.06]} s={1.18} color="#2e6f6a" label="Sour Cream" />
              <MiniTube pos={[0.82, y + 0.03, 0.05]} s={1.22} color="#c22f22" flavor="Original" rotY={-0.16} />
              <DipJar pos={[1.08, y + 0.03, 0.04]} s={1.2} color="#c9552e" />
            </>)}
            {r === 3 && (<>
              <DipJar pos={[-1.02, y + 0.03, 0.04]} s={1.2} color="#e08a1e" />
              <MiniTube pos={[-0.76, y + 0.03, 0.02]} s={1.2} color="#4e7d46" flavor="Herb" rotY={0.2} />
              <ProductBox pos={[-0.24, y + 0.03, -0.01]} s={1.0} color="#7a4a8a" label="Paprika" rotY={0.04} />
              <MiniTube pos={[0.34, y + 0.03, 0.07]} s={1.2} color="#e08a1e" flavor="Cheddar" rotY={-0.1} />
              <TinCan pos={[0.84, y + 0.03, 0.05]} s={1.15} color="#c22f22" label="Original" />
              <MiniTube pos={[1.08, y + 0.03, -0.02]} s={1.2} color="#2e6f6a" flavor="Sour Cream" rotY={0.14} />
            </>)}
          </group>
        ))}
        {/* hero tube pulled forward on its shelf, optional glow ring */}
        <SnackTube frame={f} position={[-0.15, 1.77, 0.30]} scale={0.62} wobble={glow * 0.35} />
        {glow > 0.03 && (
          <mesh position={[-0.15, 2.10, 0.28]} rotation={[0, 0, f * 0.02]} scale={1 + glow * 0.08}>
            <ringGeometry args={[0.30, 0.345, 40]} />
            <meshBasicMaterial color="#ffe14d" transparent opacity={glow * 0.85} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        )}
      </group>

      {/* FG side shelf edge (left, cropped by frame = depth cue) */}
      <group position={[-1.58, 0, 0.55]} rotation={[0, 0.55, 0]}>
        <Box pos={[0, 1.5, 0]} size={[0.09, 3.0, 0.6]} color="#5d6a78" />
        {[0.6, 1.3, 2.0].map((y, r) => (
          <group key={r}>
            <Box pos={[0.28, y, 0]} size={[0.62, 0.055, 0.6]} color="#8a97a5" />
            <MiniTube pos={[0.30, y + 0.03, 0.02]} s={1.05} color={AISLE_FLAVORS[r][0]} flavor={AISLE_FLAVORS[r][1]} rotY={0.4} />
          </group>
        ))}
      </group>

      {/* FG right shelf edge, mirrored cropped sliver */}
      <group position={[1.62, 0, 0.55]} rotation={[0, -0.55, 0]}>
        <Box pos={[0, 1.5, 0]} size={[0.09, 3.0, 0.6]} color="#5d6a78" />
        {[0.6, 1.3, 2.0].map((y, r) => (
          <group key={r}>
            <Box pos={[-0.28, y, 0]} size={[0.62, 0.055, 0.6]} color="#8a97a5" />
            <ProductBox pos={[-0.32, y + 0.03, 0.02]} s={0.85} color={AISLE_FLAVORS[r + 1][0]} label={AISLE_FLAVORS[r + 1][1]} rotY={-0.35} />
          </group>
        ))}
      </group>

      {/* hanging aisle sign, gentle sway */}
      <group position={[0.62, 3.62, -0.9]} rotation={[0, -0.12, Math.sin(f * 0.04) * 0.02]}>
        {[-0.55, 0.55].map((x, i) => (
          <Cyl key={i} pos={[x, 0.32, 0]} r={0.012} h={0.55} color="#5d6a78" />
        ))}
        <Box pos={[0, 0, 0]} size={[1.35, 0.40, 0.05]} map={getSignTex('SNACKS', '#c22f22', '#fff7e6')} matKey="aisleSign" outline />
      </group>

      {/* fluorescent fixtures */}
      {[-1.05, 1.05].map((x, i) => {
        const on = i === 1 ? dip : 1;
        return (
          <group key={i} position={[x, 3.78, -0.55]}>
            <Box pos={[0, 0.05, 0]} size={[1.5, 0.07, 0.30]} color="#aeb7c0" />
            <mesh position={[0, -0.01, 0]}>
              <boxGeometry args={[1.38, 0.045, 0.20]} />
              <meshBasicMaterial color={on > 0.6 ? '#f4fbff' : '#9fb4c4'} />
            </mesh>
            <pointLight position={[0, -0.25, 0.2]} intensity={5 * on} distance={6} color="#eaf4ff" />
          </group>
        );
      })}

      <DustParticles frame={f} count={14} center={[0, 2.2, -0.4]} bounds={[3, 2.4, 1.4]} opacity={0.28} color="#ffffff" />
      {children}
    </>
  );
};

// ---------------------------------------------------------------------------
// Scene: cemetery + funeral home exterior
// ---------------------------------------------------------------------------

export interface CemeteryProps {
  frame?: number; time?: number;
  graveOpen?: number;      // 0 fresh lawn .. 1 open grave + dirt mound
  epitaph?: string[];      // headstone lines (default generic)
  dusk?: number;           // 0 bright day .. 1 soft dusk
  children?: React.ReactNode;
}

const Tree: React.FC<{ pos: V3; s?: number; frame: number; seed: number }> = ({ pos, s = 1, frame, seed }) => {
  const sway = Math.sin(frame * 0.03 + seed * 2.1) * 0.02;
  return (
    <group position={pos} scale={s} rotation={[0, 0, sway]}>
      <BlobShadow pos={[0.08, 0.004, 0.05]} size={[1.15, 0.8]} />
      <Cyl pos={[0, 0.55, 0]} r={0.09} r2={0.06} h={1.1} color="#5a4230" outline />
      <Cyl pos={[0.22, 1.05, 0]} r={0.04} h={0.55} color="#5a4230" rot={[0, 0, -0.7]} />
      <Cyl pos={[-0.2, 1.12, 0]} r={0.035} h={0.5} color="#5a4230" rot={[0, 0, 0.75]} />
      {[[0, 1.55, 0, 0.52], [0.38, 1.32, 0.08, 0.38], [-0.36, 1.38, -0.05, 0.4], [0.05, 1.88, -0.08, 0.4], [-0.12, 1.25, 0.22, 0.32]]
        .map(([x, y, z, r], i) => (
          <Sph key={i} pos={[x, y, z]} r={r} color={['#4e7d46', '#5d8f52', '#427049', '#6a9a58', '#557f4a'][i]} outline={i === 0} />
        ))}
      {/* a few autumn leaves caught in the canopy */}
      {[0, 1, 2, 3].map((i) => (
        <Sph key={`a${i}`} pos={[(sr(seed + i * 3) - 0.5) * 0.8, 1.35 + sr(seed + i * 7) * 0.6, 0.34]} r={0.07}
          color={LEAF_COLORS[(i + seed) % LEAF_COLORS.length]} />
      ))}
    </group>
  );
};

const Headstone: React.FC<{ pos: V3; s?: number; epitaph?: string[]; tilt?: number }> = ({ pos, s = 1, epitaph, tilt = 0 }) => {
  const shape = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.30, 0); sh.lineTo(-0.30, 0.62);
    sh.quadraticCurveTo(-0.30, 0.92, 0, 0.92);
    sh.quadraticCurveTo(0.30, 0.92, 0.30, 0.62);
    sh.lineTo(0.30, 0); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    g.translate(0, 0, -0.055);
    return g;
  }, []);
  const faceTex = useMemo(() => {
    if (!epitaph || epitaph.length === 0) return null;
    return makeTex(`epitaph_${epitaph.join('|')}`, 384, 512, (ctx) => {
      ctx.clearRect(0, 0, 384, 512);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(70,76,88,0.92)';
      ctx.font = '400 44px Georgia, serif';
      ctx.fillText('✦', 192, 92);
      epitaph.forEach((line, i) => {
        ctx.font = i === 0 ? '700 34px Georgia, serif' : '400 30px Georgia, serif';
        ctx.fillText(line, 192, 168 + i * 52);
      });
      ctx.strokeStyle = 'rgba(70,76,88,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(92, 128); ctx.lineTo(292, 128); ctx.stroke();
    });
  }, [epitaph]);
  return (
    <group position={pos} scale={s} rotation={[0, 0, tilt]}>
      <BlobShadow pos={[0.04, 0.004, 0.06]} size={[0.95, 0.6]} />
      <Box pos={[0, 0.05, 0]} size={[0.78, 0.10, 0.30]} map={getStoneTex()} matKey="stoneBase" outline />
      <mesh geometry={shape} position={[0, 0.09, 0]} scale={[1.05, 1.03, 1.25]}>
        <meshBasicMaterial color={INK} side={THREE.BackSide} />
      </mesh>
      {/* extrude groups: [face, side] — darker shaded sides read as carved stone */}
      <mesh geometry={shape} position={[0, 0.09, 0]}
        material={[texMat('stone', getStoneTex()), getToonMat('#8d9299')]} />
      {faceTex && (
        <mesh position={[0, 0.52, 0.085]}>
          <planeGeometry args={[0.52, 0.70]} />
          <meshBasicMaterial map={faceTex} transparent />
        </mesh>
      )}
    </group>
  );
};

/** Grass, headstone, open grave + mound, fence, trees, funeral home, leaves. */
export const Cemetery: React.FC<CemeteryProps> = ({
  frame, time, graveOpen = 1,
  epitaph = ['IN LOVING MEMORY', 'THE CRISP MAKER', 'HE STACKED,', 'HE NEVER CRUSHED'],
  dusk = 0.25, children,
}) => {
  const f = fr(frame, time);
  const open = clamp01(graveOpen);
  const moundGeo = useMemo(() => {
    const g = new THREE.SphereGeometry(0.55, 20, 14);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i);
      const n = 1 + (sr(400 + Math.round((x + 1) * 30) * 3 + Math.round((z + 1) * 30) * 7) - 0.5) * 0.22;
      p.setXYZ(i, x * n, Math.max(y, -0.05) * 0.52 * n, z * 0.78 * n);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <ambientLight intensity={0.72 - dusk * 0.18} color="#ffe4c4" />
      <directionalLight position={[-3.5, 4.5, 3.5]} intensity={1.45 - dusk * 0.4} color="#ffcf96" />
      <directionalLight position={[3.2, 2.0, 3.0]} intensity={0.28} color="#a8c4e0" />
      <hemisphereLight args={['#bcd9ef', '#4a6a4a', 0.45]} />

      {/* soft sky + low sun + clouds */}
      <mesh position={[0, 2.6, -4.6]}>
        <planeGeometry args={[15, 9]} />
        <meshBasicMaterial map={getSkyTex(dusk > 0.5 ? '#5a5a8a' : '#7fb2dd', dusk > 0.5 ? '#c97a5e' : '#bcd9ef', '#f6dfba')} />
      </mesh>
      <mesh position={[-1.7, 3.3 - dusk * 0.7, -4.3]}>
        <circleGeometry args={[0.36, 26]} />
        <meshBasicMaterial color="#ffd94d" />
      </mesh>
      {[[-0.6, 3.75, 1], [1.5, 4.0, 0.8]].map(([x, y, s], i) => (
        <group key={i} position={[x + Math.sin(f * 0.005 + i * 2.4) * 0.14, y, -4.2]} scale={s}>
          {[[0, 0, 0.34], [0.34, -0.05, 0.25], [-0.33, -0.06, 0.23]].map(([cx, cy, r], j) => (
            <mesh key={j} position={[cx, cy, 0]}>
              <sphereGeometry args={[r, 14, 10]} />
              <meshBasicMaterial color="#fff4e2" transparent opacity={0.94} />
            </mesh>
          ))}
        </group>
      ))}

      {/* BG depth: rolling hills, distant rooftops, far tree line */}
      {[[-2.6, -3.9, 2.6, '#6a9a68'], [0.4, -4.2, 3.4, '#7fae7a'], [2.9, -3.9, 2.4, '#5d8f5e']].map(([x, z, r, col], i) => (
        <mesh key={i} position={[x as number, -0.55, z as number]} scale={[1, 0.42, 0.5]} material={getToonMat(col as string)}>
          <sphereGeometry args={[r as number, 20, 14]} />
        </mesh>
      ))}
      {[[-1.9, 0.55], [2.05, 0.42], [1.35, 0.34]].map(([x, h], i) => (
        <group key={i} position={[x, 0.55, -3.55]}>
          <Box pos={[0, h / 2, 0]} size={[0.55, h, 0.4]} color="#cbbfa8" edges={false} />
          <mesh position={[0, h + 0.14, 0]} rotation={[0, Math.PI / 4, 0]} material={getToonMat('#6a565e')}>
            <coneGeometry args={[0.48, 0.30, 4]} />
          </mesh>
        </group>
      ))}
      {[-2.4, -1.55, 1.7, 2.5].map((x, i) => (
        <Tree key={i} pos={[x, 0.35, -3.3]} s={0.62} frame={f} seed={20 + i} />
      ))}

      {/* grass ground + dirt path */}
      <mesh position={[0, 0, 0.6]} rotation={[-Math.PI / 2, 0, 0]}
        material={texMat('cemGrass', getRichGrassTex())}>
        <planeGeometry args={[11, 7]} />
      </mesh>
      <mesh position={[0.02, 0.008, 1.15]} rotation={[-Math.PI / 2, 0, 0.06]}
        material={texMat('cemPath', getDirtTex())}>
        <planeGeometry args={[0.60, 3.4]} />
      </mesh>

      {/* funeral home exterior (BG left) */}
      <group position={[-1.28, 0, -2.35]} scale={0.84}>
        <Box pos={[0, 0.75, 0]} size={[1.7, 1.5, 0.9]} color="#e8ddc8" outline />
        <mesh position={[0, 1.78, 0]} rotation={[0, Math.PI / 4, 0]} material={getToonMat('#5a4a52')}>
          <coneGeometry args={[1.35, 0.62, 4]} />
        </mesh>
        <Box pos={[0.35, 0.48, 0.47]} size={[0.42, 0.96, 0.05]} color="#4a3428" outline />
        <Sph pos={[0.20, 0.48, 0.52]} r={0.03} color="#d9b96a" />
        {[-0.48, 0.72].map((x, i) => (
          <group key={i}>
            <Box pos={[x, 0.95, 0.47]} size={[0.40, 0.55, 0.04]} color="#ffe9b0" outline />
            <Box pos={[x, 0.95, 0.50]} size={[0.045, 0.55, 0.02]} color="#f3e9d2" edges={false} />
          </group>
        ))}
        <Box pos={[0, 1.42, 0.48]} size={[1.25, 0.30, 0.05]}
          map={getSignTex('FUNERAL HOME', '#33555e', '#f6ead2')} matKey="funeralSign" outline />
        {/* porch columns + steps */}
        {[-0.62, 0.72].map((x, i) => (
          <Cyl key={i} pos={[x, 0.62, 0.72]} r={0.05} h={1.24} color="#f3e9d2" outline />
        ))}
        <Box pos={[0.05, 1.28, 0.62]} size={[1.7, 0.08, 0.55]} color="#5a4a52" outline />
        <Box pos={[0.35, 0.05, 0.78]} size={[0.8, 0.10, 0.5]} color="#b9bcc0" />
      </group>

      {/* picket fence across the back */}
      <group position={[0.55, 0, -1.95]}>
        <Box pos={[0, 0.42, 0]} size={[4.6, 0.06, 0.04]} color="#e8e2d2" edges={false} />
        <Box pos={[0, 0.18, 0]} size={[4.6, 0.06, 0.04]} color="#e8e2d2" edges={false} />
        {Array.from({ length: 17 }, (_, i) => (
          <group key={i} position={[-2.2 + i * 0.275, 0, 0]}>
            <Box pos={[0, 0.30, 0]} size={[0.09, 0.60, 0.035]} color="#f0ead8" edges={false} />
            <mesh position={[0, 0.645, 0]} material={getToonMat('#f0ead8')}>
              <coneGeometry args={[0.065, 0.10, 4]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* trees + background headstones */}
      <Tree pos={[1.62, 0, -1.55]} s={1.18} frame={f} seed={3} />
      <Tree pos={[-1.88, 0, -1.70]} s={0.78} frame={f} seed={8} />
      <Headstone pos={[1.25, 0, -1.25]} s={0.72} tilt={0.04} />
      <Headstone pos={[0.72, 0, -1.45]} s={0.58} tilt={-0.05} />
      <Headstone pos={[-1.15, 0, -1.05]} s={0.66} tilt={0.03} />

      {/* hero headstone + open grave + dirt mound + shovel + flowers */}
      <Headstone pos={[-0.42, 0, -0.55]} s={1.12} epitaph={epitaph} />
      <group position={[0.42, 0, 0.05]}>
        {open > 0.02 && (
          <>
            {/* hole: dark pit with dirt walls, scaled in by graveOpen */}
            <group scale={[open, 1, open]}>
              <Box pos={[0, -0.30, 0]} size={[0.78, 0.62, 1.55]} map={getDirtTex()} matKey="graveWalls" edges={false} />
              <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.70, 1.46]} />
                <meshBasicMaterial color="#1d140d" />
              </mesh>
              <mesh position={[0, -0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.62, 1.36]} />
                <meshBasicMaterial color="#2e2015" />
              </mesh>
              {/* rim of loose soil */}
              {[[-0.44, 0], [0.44, 0]].map(([x, z], i) => (
                <mesh key={i} geometry={moundGeo} position={[x, 0.01, z]} scale={[0.42, 0.35, 1.55]}
                  material={texMat('dirtMound', getDirtTex(), { flat: true })} />
              ))}
            </group>
            {/* big dirt mound beside the grave */}
            <mesh geometry={moundGeo} position={[0.95, 0.02, -0.25]} scale={[1.15 * open, open, 1.3 * open]}
              material={texMat('dirtMound', getDirtTex(), { flat: true })} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Sph key={i} r={0.035 + sr(i * 3) * 0.03} color={i % 2 ? '#8a8f96' : '#7a5a3c'}
                pos={[0.95 + (sr(i * 7.1) - 0.5) * 0.8, 0.30 * open + sr(i * 2.3) * 0.12, -0.25 + (sr(i * 5.3) - 0.5) * 0.9]} />
            ))}
            {/* shovel stuck in the mound */}
            <group position={[1.08, 0.34 * open, -0.42]} rotation={[0.15, 0.4, -0.5]}>
              <Cyl pos={[0, 0.34, 0]} r={0.026} h={0.72} color="#a9743f" outline />
              <mesh position={[0, 0.74, 0]} rotation={[0, 0, Math.PI / 2]} material={getToonMat('#7a5230')}>
                <torusGeometry args={[0.07, 0.02, 8, 18, Math.PI]} />
              </mesh>
              <Box pos={[0, -0.10, 0]} size={[0.19, 0.26, 0.035]} color="#8a97a5" outline />
            </group>
          </>
        )}
        {/* flower wreath at the headstone base */}
        <group position={[-0.85, 0.10, 0.42]} rotation={[0.5, 0.2, 0]}>
          <mesh material={getToonMat('#4e7d46')}>
            <torusGeometry args={[0.17, 0.045, 8, 24]} />
          </mesh>
          {Array.from({ length: 9 }, (_, i) => {
            const a = (i / 9) * Math.PI * 2;
            return (
              <Sph key={i} r={0.042} color={['#e58aa5', '#f3e9d2', '#c9552e'][i % 3]}
                pos={[Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.045]} />
            );
          })}
        </group>
      </group>

      {/* grass tufts (FG) */}
      {Array.from({ length: 16 }, (_, i) => {
        const x = (sr(i * 6.7) - 0.5) * 3.6;
        const z = 0.75 + sr(i * 4.9) * 0.85;
        return (
          <group key={i} position={[x, 0, z]} rotation={[0, sr(i) * 3, Math.sin(f * 0.05 + i) * 0.06]}>
            {[-0.05, 0, 0.05].map((dx, j) => (
              <mesh key={j} position={[dx, 0.09, 0]} rotation={[0, 0, dx * 3.2]} material={getToonMat(j === 1 ? '#5d8f52' : '#4e7d46')}>
                <coneGeometry args={[0.028, 0.20, 6]} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* FG: picket corners bottom-edge + overhanging branch top-right,
          both cropped by the frame and clear of faces */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.06, 0, 1.30]} rotation={[0, -side * 0.35, 0]}>
          {[0, 0.24, 0.48].map((dx, i) => (
            <group key={i} position={[side * dx, 0, 0]}>
              <Box pos={[0, 0.24, 0]} size={[0.10, 0.48, 0.04]} color="#e8e2d2" edges={false} />
              <mesh position={[0, 0.52, 0]} material={getToonMat('#e8e2d2')}>
                <coneGeometry args={[0.07, 0.11, 4]} />
              </mesh>
            </group>
          ))}
          <Box pos={[side * 0.24, 0.34, -0.03]} size={[0.72, 0.06, 0.04]} color="#ddd5c0" edges={false} />
        </group>
      ))}
      <group position={[1.08, 3.42, 1.15]} rotation={[0, 0, Math.sin(f * 0.03) * 0.02]}>
        <Cyl pos={[0.18, 0.10, 0]} r={0.045} h={0.85} color="#5a4230" rot={[0, 0, 1.15]} />
        {[[0.42, 0.28, 0.30], [0.08, 0.34, 0.36], [-0.24, 0.22, 0.27], [0.30, 0.02, 0.24]].map(([x, y, r], i) => (
          <Sph key={i} pos={[x, y, 0]} r={r} color={['#4e7d46', '#5d8f52', '#d98a3d', '#427049'][i]} />
        ))}
      </group>
      <FallingLeaves frame={f} count={20} center={[0.2, 1.9, 0.2]} bounds={[3.6, 3.8, 1.9]} />
      {children}
    </>
  );
};

// ---------------------------------------------------------------------------
// Scene: worldwide montage globe
// ---------------------------------------------------------------------------

export interface GlobeMontageProps {
  frame?: number; time?: number;
  pop?: number;        // 0..1 tubes popping up around the globe (staggered)
  spin?: number;       // globe rotation speed multiplier (frame-driven)
  children?: React.ReactNode;
}

const GLOBE_PINS: Array<{ lat: number; lon: number; color: string; flavor: string }> = [
  { lat: 0.62, lon: -1.9, color: '#c22f22', flavor: 'Original' },
  { lat: -0.35, lon: -1.15, color: '#e08a1e', flavor: 'Cheddar' },
  { lat: 0.78, lon: 0.15, color: '#2e6f6a', flavor: 'Sour Cream' },
  { lat: -0.15, lon: 0.45, color: '#7a4a8a', flavor: 'Paprika' },
  { lat: 0.55, lon: 1.55, color: '#31517d', flavor: 'BBQ' },
  { lat: -0.62, lon: 2.45, color: '#4e7d46', flavor: 'Herb' },
  { lat: 0.18, lon: 2.2, color: '#c9552e', flavor: 'Spicy' },
];

/** Spinning stylised globe on a stand; mini tubes pop up at pin locations. */
export const GlobeMontage: React.FC<GlobeMontageProps> = ({ frame, time, pop = 1, spin = 1, children }) => {
  const f = fr(frame, time);
  const R = 0.92;
  const rotY = f * 0.006 * spin;
  return (
    <>
      <ambientLight intensity={0.74} color="#dfeaf5" />
      <directionalLight position={[3, 4.5, 4]} intensity={1.4} color="#ffe3b0" />
      <directionalLight position={[-3, 2, 3]} intensity={0.30} color="#9fc4e4" />
      <hemisphereLight args={['#bcd9ef', '#33555e', 0.45]} />
      <mesh position={[0, 2.4, -3.4]}>
        <planeGeometry args={[12, 8]} />
        <meshBasicMaterial map={getSkyTex('#2b4a6e', '#4d7ca8', '#a8c8e0')} />
      </mesh>
      {/* BG arched window glow + shelf silhouettes flanking the globe */}
      <mesh position={[0, 2.15, -2.15]}>
        <circleGeometry args={[1.55, 36]} />
        <meshBasicMaterial color="#f6dfba" transparent opacity={0.30} depthWrite={false} />
      </mesh>
      {[-1.62, 1.62].map((bx, side) => (
        <group key={side} position={[bx, 0, -1.65]}>
          <Box pos={[0, 1.6, 0]} size={[0.66, 3.2, 0.32]} color="#3c2c20" outline />
          {[0.7, 1.45, 2.2, 2.95].map((y, r) => (
            <group key={r}>
              <Box pos={[0, y - 0.30, 0.11]} size={[0.56, 0.045, 0.26]} color="#5d4030" edges={false} />
              {[-0.18, -0.09, 0.01, 0.11, 0.20].map((x, i) => (
                <Box key={i} pos={[x, y, 0.11]} size={[0.06, 0.44 + ((i + r) % 3) * 0.05, 0.20]}
                  color={['#7a4a3a', '#2e4e58', '#6a5d34', '#44543a', '#5d4262'][(i + r + side) % 5]} edges={false} />
              ))}
            </group>
          ))}
        </group>
      ))}
      {/* backdrop rings */}
      {[1.55, 1.95].map((r, i) => (
        <mesh key={i} position={[0, 1.85, -1.5 - i * 0.3]} rotation={[0, 0, f * 0.004 * (i ? -1 : 1)]}>
          <ringGeometry args={[r, r + 0.035, 64]} />
          <meshBasicMaterial color="#ffe9b0" transparent opacity={0.35 - i * 0.12} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}

      <group position={[0, 1.72, -0.35]} rotation={[0, 0, 0.41]}>
        <group rotation={[0, rotY, 0]}>
          <mesh scale={1.035}>
            <sphereGeometry args={[R, 36, 26]} />
            <meshBasicMaterial color={INK} side={THREE.BackSide} />
          </mesh>
          <mesh material={texMat('globe', getGlobeTex())}>
            <sphereGeometry args={[R, 36, 26]} />
          </mesh>
          {/* pins + popping tubes (parented to globe so they travel with it) */}
          {GLOBE_PINS.map((pin, i) => {
            const p = easeOutBack(clamp01(pop * 1.5 - i * 0.09));
            if (p <= 0.01) return null;
            const x = Math.cos(pin.lat) * Math.sin(pin.lon) * R;
            const y = Math.sin(pin.lat) * R;
            const z = Math.cos(pin.lat) * Math.cos(pin.lon) * R;
            const normal = new THREE.Vector3(x, y, z).normalize();
            const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
            const bob = Math.sin(f * 0.12 + i * 1.9) * 0.03;
            return (
              <group key={i} position={[x, y, z]} quaternion={quat} scale={Math.max(0.001, p)}>
                <Sph pos={[0, 0.02, 0]} r={0.045} color="#ffe14d" />
                <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.07, 0.095, 24]} />
                  <meshBasicMaterial color="#ffe14d" transparent opacity={0.8} side={THREE.DoubleSide} />
                </mesh>
                <MiniTube pos={[0, 0.05 + bob, 0]} s={0.72} color={pin.color} flavor={pin.flavor} />
              </group>
            );
          })}
        </group>
        {/* axis rod + meridian arc */}
        <Cyl pos={[0, 0, 0]} r={0.022} h={2.55} color="#d9b96a" />
        <mesh rotation={[0, 0.5, 0]} material={getToonMat('#d9b96a')}>
          <torusGeometry args={[R + 0.09, 0.02, 8, 48, Math.PI]} />
        </mesh>
      </group>

      {/* stand */}
      <group position={[0, 0, -0.35]}>
        <Cyl pos={[0, 0.44, 0]} r={0.07} h={0.88} color="#5d3c20" outline />
        <Cyl pos={[0, 0.05, 0]} r={0.52} r2={0.62} h={0.10} color="#6d4525" outline seg={30} />
        <BlobShadow pos={[0, 0.01, 0]} size={[1.7, 1.1]} />
      </group>
      <mesh position={[0, -0.01, 0.9]} rotation={[-Math.PI / 2, 0, 0]}
        material={glossMat('globeFloor', getRichWoodTex('globeFloorWood', '#6d4525', '#3c2612', 7, [2.4, 1.5]), 0.36)}>
        <planeGeometry args={[9, 5]} />
      </mesh>

      {/* FG book stacks in the bottom corners */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.04, 0, 1.20]} rotation={[0, -side * 0.3, 0]}>
          <Box pos={[0, 0.08, 0]} size={[0.50, 0.16, 0.36]} color={side < 0 ? '#8a4a3c' : '#33555e'} outline />
          <Box pos={[0.02, 0.23, 0]} size={[0.44, 0.14, 0.32]} color={side < 0 ? '#33555e' : '#7a6a3a'} rot={[0, 0.16, 0]} outline />
        </group>
      ))}
      {/* confetti-ish sparkle stars */}
      {Array.from({ length: 16 }, (_, i) => {
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(f * 0.07 + i * 2.4));
        return (
          <mesh key={i} position={[(sr(i * 6.3) - 0.5) * 3.6, 0.8 + sr(i * 4.1) * 3.0, -1.1 + sr(i * 8.7) * 0.7]}
            rotation={[0, 0, f * 0.03 + i]} scale={tw}>
            <planeGeometry args={[0.07, 0.07]} />
            <meshBasicMaterial color="#ffe9b0" transparent opacity={0.75 * tw} depthWrite={false} />
          </mesh>
        );
      })}
      {children}
    </>
  );
};

// ---------------------------------------------------------------------------
// Scene switcher
// ---------------------------------------------------------------------------

export type PringlesSceneId =
  | 'kitchen' | 'factory' | 'desk' | 'aisle' | 'cemetery' | 'globe' | 'tube-hero' | 'cutaway';

export interface PringlesWorldState {
  lidOpen?: number;
  cutaway?: boolean;
  bagCrush?: number;
  graveOpen?: number;
  highlight?: number;
  pop?: number;
  drawProgress?: number;
  dusk?: number;
  epitaph?: string[];
  labelColor?: string;
  flavor?: string;
  tubeWobble?: number;
  stackBuild?: number;   // cutaway: 0 empty .. 1 full (chips descend in).
                         // Omit for the built-in build-and-hold loop.
}

export interface PringlesWorldProps {
  scene: PringlesSceneId;
  frame?: number;
  time?: number;   // seconds; used when frame is not supplied (30fps)
  state?: PringlesWorldState;
  children?: React.ReactNode; // characters / extra props, rendered inside the set
}

/**
 * One-call scene switcher. Each scene includes its own lights, ground, BG/MG/FG
 * dressing and environmental motion; drop characters in as children.
 * 'tube-hero' / 'cutaway' are clean pedestal backdrops for mechanism close-ups.
 */
export const PringlesWorld: React.FC<PringlesWorldProps> = ({ scene, frame, time, state = {}, children }) => {
  const f = fr(frame, time);
  switch (scene) {
    case 'kitchen':
      return <Kitchen1960s frame={f} variant="kitchen" bagCrush={state.bagCrush}>{children}</Kitchen1960s>;
    case 'factory':
      return <Kitchen1960s frame={f} variant="factory" bagCrush={state.bagCrush}>{children}</Kitchen1960s>;
    case 'desk':
      return <BlueprintDesk frame={f} lidOpen={state.lidOpen} drawProgress={state.drawProgress}>{children}</BlueprintDesk>;
    case 'aisle':
      return <SnackAisle frame={f} highlight={state.highlight}>{children}</SnackAisle>;
    case 'cemetery':
      return (
        <Cemetery frame={f} graveOpen={state.graveOpen} epitaph={state.epitaph} dusk={state.dusk}>
          {children}
        </Cemetery>
      );
    case 'globe':
      return <GlobeMontage frame={f} pop={state.pop}>{children}</GlobeMontage>;
    case 'tube-hero':
    case 'cutaway': {
      const cut = scene === 'cutaway' || !!state.cutaway;
      return (
        <>
          <ambientLight intensity={0.74} color="#fff2dd" />
          <directionalLight position={[2.5, 4.5, 4]} intensity={1.5} color="#ffd9a0" />
          <directionalLight position={[-3, 2.2, 3]} intensity={0.32} color="#bcd4e8" />
          <hemisphereLight args={['#f6e8d2', '#8a5a4a', 0.5]} />
          <mesh position={[0, 2.2, -2.6]}>
            <planeGeometry args={[11, 7.5]} />
            <meshBasicMaterial map={getSkyTex('#c9552e', '#e08a4e', '#f6dfba')} />
          </mesh>
          {/* sunburst rays behind the hero, slow deterministic rotation */}
          <group position={[0, 1.75, -2.3]} rotation={[0, 0, f * 0.0035]}>
            {Array.from({ length: 12 }, (_, i) => (
              <group key={i} rotation={[0, 0, (i / 12) * Math.PI * 2]}>
                <mesh position={[0, 1.55, 0]}>
                  <planeGeometry args={[0.34, 3.1]} />
                  <meshBasicMaterial color="#ffe9b0" transparent opacity={0.20} depthWrite={false} />
                </mesh>
              </group>
            ))}
          </group>
          {/* BG arch framing the hero */}
          <mesh position={[0, 1.72, -2.05]}>
            <ringGeometry args={[1.28, 1.44, 48]} />
            <meshBasicMaterial color="#f6ead2" transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, 0.8]} rotation={[-Math.PI / 2, 0, 0]}
            material={glossMat('heroFloor', getCheckerFloorTex(), 0.22)}>
            <planeGeometry args={[9, 5.4]} />
          </mesh>
          {/* pedestal */}
          <BlobShadow pos={[0, 0.004, 0.05]} size={[1.75, 1.2]} />
          <Cyl pos={[0, 0.30, 0]} r={0.58} r2={0.68} h={0.60} color="#33555e" outline seg={30} />
          <Cyl pos={[0, 0.63, 0]} r={0.66} h={0.07} color="#d9b96a" outline seg={30} />
          <SnackTube
            frame={f} position={[0, 0.665, 0]} scale={1.32}
            lidOpen={state.lidOpen ?? (cut ? 1 : 0)} cutaway={cut}
            labelColor={state.labelColor} flavor={state.flavor} wobble={state.tubeWobble ?? 0.25}
            stackBuild={state.stackBuild ?? (cut
              // Built-in mechanism loop when the caller does not drive it:
              // chips build up over ~3.5s, hold full, then repeat.
              ? clamp01(((f % 210) / 210) / 0.5)
              : 1)}
          />
          {/* Orbiting loose chips (tube-hero only): in cutaway they crossed
              in front of the label and read as chips clipping the tube. */}
          {!cut && [0, 1, 2, 3].map((i) => {
            const a = f * 0.02 + (i / 4) * Math.PI * 2;
            return (
              <SaddleChip key={i} radius={0.13}
                position={[Math.cos(a) * 0.72, 1.48 + Math.sin(f * 0.06 + i * 1.7) * 0.14, Math.sin(a) * 0.40]}
                rotation={[f * 0.03 + i, a, 0.4]} />
            );
          })}
          {/* FG loose chips in the bottom corners */}
          <SaddleChip radius={0.17} position={[-0.98, 0.16, 1.15]} rotation={[0.5, 0.4, -0.7]} />
          <SaddleChip radius={0.14} position={[1.0, 0.12, 1.22]} rotation={[-0.4, -0.6, 0.8]} />
          <DustParticles frame={f} count={18} center={[0, 1.8, 0.3]} bounds={[2.6, 2.4, 1.4]} opacity={0.5} />
          {children}
        </>
      );
    }
    default:
      return <>{children}</>;
  }
};
