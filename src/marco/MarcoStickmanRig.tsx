import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { getContactShadowTexture } from '../pedro/textures';
import { MARCO_TIMELINE, MarcoSpeaker } from './marcoTimeline';

export type MarcoRole = 'nena' | 'young_nena' | 'marco' | 'tiyahin' | 'kaklase';
export type NenaOutfit = 'apron' | 'house' | 'bestida';
export type MarcoOutfit = 'casual' | 'uniform' | 'toga';

export type MarcoExpr =
  | 'neutral'
  | 'warm_smile'
  | 'happy'
  | 'plead'
  | 'sad'
  | 'shy'
  | 'guilty'
  | 'angry'
  | 'shocked'
  | 'crying'
  | 'tired'
  | 'smug';

export type MarcoArmPose =
  | 'down'
  | 'wave'
  | 'point'
  | 'plead'
  | 'crossed'
  | 'hold_paper'
  | 'hold_phone'
  | 'hold_plate'
  | 'shoo'
  | 'clap'
  | 'hug_left'
  | 'hug_right';

export type HeldPropKind = 'invitation' | 'phone' | 'coins' | 'basket' | null;

export interface MarcoStickmanRigProps {
  role: MarcoRole;
  position: [number, number, number];
  camPos: [number, number, number];
  scale?: number;
  outfit?: NenaOutfit | MarcoOutfit;
  expression?: MarcoExpr;
  leftArm?: MarcoArmPose;
  rightArm?: MarcoArmPose;
  glasses?: boolean;
  gradCap?: boolean;
  shades?: boolean;
  sitting?: boolean;
  sweatDrop?: boolean;
  tears?: boolean;
  popSymbol?: '!' | '?' | null;
  speakingRole?: MarcoSpeaker;
  heldProp?: HeldPropKind;
  seed?: number;
  tiltZ?: number;
  flipX?: boolean;
}

const INK = '#211613';
const bodyTexCache = new Map<string, THREE.CanvasTexture>();
const headTexCache = new Map<string, THREE.CanvasTexture>();
const propTexCache = new Map<string, THREE.CanvasTexture>();

function getMarcoBodyTexture(role: MarcoRole, outfit?: string): THREE.CanvasTexture {
  const key = `${role}_${outfit ?? 'default'}`;
  const existing = bodyTexCache.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 320);

  const x = 44;
  const y = 26;
  const w = 168;
  const h = 252;
  const r = 72;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (role === 'nena' && outfit === 'bestida') {
    grad.addColorStop(0, '#fbbf24');
    grad.addColorStop(0.55, '#f59e0b');
    grad.addColorStop(1, '#d97706');
  } else if (role === 'nena' && outfit === 'apron') {
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(0.55, '#3b82f6');
    grad.addColorStop(1, '#1d4ed8');
  } else if (role === 'nena') {
    grad.addColorStop(0, '#e7c3a6');
    grad.addColorStop(0.6, '#c89b78');
    grad.addColorStop(1, '#9c6e4e');
  } else if (role === 'young_nena') {
    grad.addColorStop(0, '#d6b296');
    grad.addColorStop(1, '#8c664a');
  } else if (role === 'marco' && outfit === 'toga') {
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.55, '#172554');
    grad.addColorStop(1, '#0f172a');
  } else if (role === 'marco' && outfit === 'uniform') {
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#e2e8f0');
    grad.addColorStop(1, '#cbd5e1');
  } else if (role === 'marco') {
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.55, '#cbd5e1');
    grad.addColorStop(1, '#64748b');
  } else if (role === 'tiyahin') {
    grad.addColorStop(0, '#f472b6');
    grad.addColorStop(0.5, '#be185d');
    grad.addColorStop(1, '#831843');
  } else {
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(1, '#1e1b4b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Role/Outfit specific details
  if (role === 'nena' && outfit === 'apron') {
    // Striped palengke rubber/cloth apron
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + 24, y + 66, w - 48, 175);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 24, y + 66, w - 48, 175);
    // Straps
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x + 34, y, 16, 70);
    ctx.fillRect(x + w - 50, y, 16, 70);
    // Pocket
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 48, y + 146, w - 96, 42);
  } else if (role === 'nena' && outfit === 'bestida') {
    // Festive floral motifs + lace collar
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 8);
    ctx.quadraticCurveTo(128, y + 64, x + w - 14, y + 8);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    for (const [fx, fy, col] of [
      [88, 128, '#fb7185'],
      [154, 152, '#f43f5e'],
      [104, 210, '#fb923c'],
      [166, 224, '#e11d48'],
    ] as const) {
      ctx.fillStyle = col;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (role === 'nena' || role === 'young_nena') {
    // Modest round-neck collar + patched apron seam
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, y + 6, 36, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#6b4c35';
    ctx.fillRect(x, y + 172, w, 90);
  } else if ((role === 'marco' && outfit === 'toga') || role === 'kaklase') {
    // Gold graduation stole / V-sash
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 28, y);
    ctx.lineTo(x + 62, y);
    ctx.lineTo(128, y + 130);
    ctx.lineTo(x + w - 62, y);
    ctx.lineTo(x + w - 28, y);
    ctx.lineTo(148, y + 178);
    ctx.lineTo(108, y + 178);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (role === 'marco' && outfit === 'uniform') {
    // Crisp collar + dark slacks + tie
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y + 168, w, 92);
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(118, y + 14);
    ctx.lineTo(138, y + 14);
    ctx.lineTo(142, y + 98);
    ctx.lineTo(128, y + 114);
    ctx.lineTo(114, y + 98);
    ctx.closePath();
    ctx.fill();
  } else if (role === 'marco') {
    // Casual clean polo/tee + dark trousers
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y + 166, w, 92);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, y + 154, w, 16);
  } else if (role === 'tiyahin') {
    // White pearl necklace + gold belt
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x, y + 156, w, 16);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      const px = 128 + i * 16;
      const py = y + 48 - i * i * 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  bodyTexCache.set(key, tex);
  return tex;
}

function getMarcoHeadTexture(
  role: MarcoRole,
  expr: MarcoExpr,
  blink: boolean,
  mouthLevel: 0 | 1 | 2,
  glasses: boolean,
  gradCap: boolean,
  shades: boolean,
  sweatDrop: boolean,
  tears: boolean,
  tearPhase: number
): THREE.CanvasTexture {
  const key = `${role}_${expr}_${blink ? 1 : 0}_${mouthLevel}_${glasses ? 1 : 0}_${gradCap ? 1 : 0}_${shades ? 1 : 0}_${sweatDrop ? 1 : 0}_${tears ? tearPhase : 0}`;
  const existing = headTexCache.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 320, 320);

  const cx = 160;
  const cy = 180;
  const R = 102;

  // Back hair bun (Aling Nena / Tiyahin / Young Nena pigtails)
  if (role === 'nena' || role === 'tiyahin') {
    ctx.fillStyle = role === 'nena' ? '#2c2523' : '#3b1d2e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx + 34, cy - R + 8, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'young_nena') {
    ctx.fillStyle = '#291e1a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 9;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + sx * 92, cy - 36, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // White round head (WW1 stickman signature + soft cel shade)
  const hGrad = ctx.createRadialGradient(cx - 22, cy - 28, 20, cx, cy, R);
  hGrad.addColorStop(0, '#ffffff');
  hGrad.addColorStop(0.72, '#fbf8f5');
  hGrad.addColorStop(1, '#e6dcd5');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Front hair bangs
  ctx.fillStyle = role === 'tiyahin' ? '#3b1d2e' : '#231916';
  if (role === 'nena' || role === 'tiyahin' || role === 'young_nena') {
    ctx.beginPath();
    ctx.arc(cx, cy - 10, R - 4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(cx, cy - 56, cx - R + 6, cy - 10);
    ctx.fill();
    if (role === 'nena') {
      // Subtle silver gray streak showing hard years
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx - 26, cy - 66, 36, Math.PI * 1.15, Math.PI * 1.55);
      ctx.stroke();
    }
  } else if (!gradCap) {
    ctx.beginPath();
    ctx.moveTo(cx - 46, cy - R + 16);
    ctx.quadraticCurveTo(cx - 12, cy - R - 20, cx + 10, cy - R + 8);
    ctx.quadraticCurveTo(cx + 38, cy - R - 18, cx + 52, cy - R + 18);
    ctx.closePath();
    ctx.fill();
  }

  // Eyes & Brows
  const eyeY = cy - 8;
  const lx = cx - 34;
  const rx = cx + 34;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (blink && expr !== 'shocked') {
    ctx.lineWidth = 8;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(ex - 16, eyeY);
      ctx.lineTo(ex + 16, eyeY);
      ctx.stroke();
    }
  } else if (expr === 'happy' || expr === 'warm_smile') {
    if (expr === 'happy') {
      ctx.lineWidth = 8;
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY + 8, 16, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else {
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 13, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 4, eyeY - 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
      }
    }
  } else if (expr === 'shocked') {
    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(ex, eyeY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex, eyeY, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'crying') {
    ctx.lineWidth = 8;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 4, 15, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  } else {
    // Standard / plead / sad / guilty / shy / tired / angry / smug
    const pupilOffsetX = expr === 'shy' || expr === 'guilty' ? 7 : 0;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      const ry = expr === 'plead' || expr === 'sad' ? 15 : expr === 'tired' || expr === 'smug' ? 9 : 13;
      ctx.ellipse(ex + pupilOffsetX * 0.4, eyeY, 13, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (expr === 'plead' || expr === 'sad' || tears) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 4, eyeY - 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
      }
      if (expr === 'tired' || expr === 'smug') {
        ctx.fillStyle = '#fbf8f5';
        ctx.fillRect(ex - 16, eyeY - 16, 32, 10);
        ctx.fillStyle = INK;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(ex - 15, eyeY - 5);
        ctx.lineTo(ex + 15, eyeY - 5);
        ctx.stroke();
      }
    }
  }

  // Eyebrows
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  if (expr === 'angry') {
    ctx.beginPath();
    ctx.moveTo(lx - 18, eyeY - 30);
    ctx.lineTo(lx + 16, eyeY - 18);
    ctx.moveTo(rx + 18, eyeY - 30);
    ctx.lineTo(rx - 16, eyeY - 18);
    ctx.stroke();
  } else if (expr === 'plead' || expr === 'sad' || expr === 'crying' || expr === 'guilty') {
    ctx.beginPath();
    ctx.moveTo(lx - 18, eyeY - 20);
    ctx.lineTo(lx + 14, eyeY - 32);
    ctx.moveTo(rx + 18, eyeY - 20);
    ctx.lineTo(rx - 14, eyeY - 32);
    ctx.stroke();
  } else if (expr === 'shocked') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 24, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 24, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(lx - 14, eyeY - 24);
    ctx.lineTo(lx + 14, eyeY - 24);
    ctx.moveTo(rx - 14, eyeY - 24);
    ctx.lineTo(rx + 14, eyeY - 24);
    ctx.stroke();
  }

  // Animated Tears / Teardrops
  if (tears || expr === 'crying') {
    const dy = (tearPhase % 4) * 10;
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 4;
    for (const ex of [lx - 4, rx + 4]) {
      ctx.beginPath();
      ctx.moveTo(ex, eyeY + 12 + dy * 0.4);
      ctx.quadraticCurveTo(ex + 10, eyeY + 34 + dy, ex, eyeY + 42 + dy);
      ctx.quadraticCurveTo(ex - 10, eyeY + 34 + dy, ex, eyeY + 12 + dy * 0.4);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Reading Glasses (Aling Nena hero glasses!)
  if (glasses) {
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.roundRect(ex - 25, eyeY - 19, 50, 36, 10);
      ctx.fill();
      ctx.stroke();
      // Subtle lens gleam
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - 14, eyeY - 12);
      ctx.lineTo(ex - 4, eyeY + 4);
      ctx.stroke();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 6;
    }
    ctx.beginPath();
    ctx.moveTo(lx + 25, eyeY - 2);
    ctx.lineTo(rx - 25, eyeY - 2);
    ctx.stroke();
  }

  // Designer Shades (Tiyahin)
  if (shades) {
    ctx.fillStyle = '#1e1b4b';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.roundRect(ex - 26, eyeY - 18, 52, 34, 12);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(lx + 26, eyeY - 2);
    ctx.lineTo(rx - 26, eyeY - 2);
    ctx.stroke();
  }

  // Mouth (driven by speaker audio word timings + expression)
  const my = cy + 44;
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#7f1d1d';
  ctx.lineWidth = 7;

  if (mouthLevel > 0) {
    const mh = mouthLevel === 2 ? 22 : 12;
    const mw = mouthLevel === 2 ? 24 : 18;
    ctx.beginPath();
    ctx.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (mouthLevel === 2) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 13, my - 15, 26, 7);
    }
  } else if (expr === 'happy' || expr === 'warm_smile' || expr === 'smug') {
    ctx.beginPath();
    if (expr === 'happy') {
      ctx.arc(cx, my - 10, 24, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.moveTo(cx - 18, my - 4);
      ctx.quadraticCurveTo(cx, my + 12, cx + 18, my - 4);
      ctx.stroke();
    }
  } else if (expr === 'crying' || expr === 'sad' || expr === 'plead') {
    ctx.beginPath();
    ctx.moveTo(cx - 18, my + 10);
    ctx.quadraticCurveTo(cx, my - 8, cx + 18, my + 10);
    ctx.stroke();
  } else if (expr === 'shocked') {
    ctx.beginPath();
    ctx.ellipse(cx, my + 4, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'angry') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - 22, my - 8, 44, 20, 7);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 14, my);
    ctx.lineTo(cx + 14, my);
    ctx.stroke();
  }

  // Graduation Mortarboard Cap
  if (gradCap) {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    // Cap base
    ctx.fillRect(cx - 56, cy - R - 4, 112, 26);
    ctx.strokeRect(cx - 56, cy - R - 4, 112, 26);
    // Diamond board on top
    ctx.beginPath();
    ctx.moveTo(cx, cy - R - 34);
    ctx.lineTo(cx + 108, cy - R - 10);
    ctx.lineTo(cx, cy - R + 12);
    ctx.lineTo(cx - 108, cy - R - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Golden tassel
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + 10, cy - R - 10);
    ctx.lineTo(cx + 88, cy - R - 4);
    ctx.lineTo(cx + 88, cy - R + 42);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx + 88, cy - R + 46, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cold Sweat Drop
  if (sweatDrop) {
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx + 78, cy - 42);
    ctx.quadraticCurveTo(cx + 98, cy - 12, cx + 78, cy - 4);
    ctx.quadraticCurveTo(cx + 58, cy - 12, cx + 78, cy - 42);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  headTexCache.set(key, tex);
  return tex;
}

function getHeldPropTexture(prop: Exclude<HeldPropKind, null>): THREE.CanvasTexture {
  const existing = propTexCache.get(prop);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  if (prop === 'invitation') {
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 6;
    ctx.fillRect(18, 12, 92, 104);
    ctx.strokeRect(18, 12, 92, 104);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(32, 28, 64, 14);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    for (const ly of [56, 72, 88]) {
      ctx.beginPath();
      ctx.moveTo(32, ly);
      ctx.lineTo(96, ly);
      ctx.stroke();
    }
  } else if (prop === 'phone') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(38, 18, 52, 92, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(44, 28, 40, 68);
  } else if (prop === 'coins') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 5;
    for (const [cx, cy] of [
      [52, 72],
      [76, 62],
      [62, 46],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#a16207';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.fillRect(20, 44, 88, 64);
    ctx.strokeRect(20, 44, 88, 64);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  propTexCache.set(prop, tex);
  return tex;
}

function getArmAngles(pose: MarcoArmPose, side: -1 | 1, frame: number): { shoulderZ: number; elbowZ: number } {
  switch (pose) {
    case 'wave':
      return { shoulderZ: side * (2.25 + Math.sin(frame * 0.28) * 0.28), elbowZ: side * 0.45 };
    case 'point':
      return { shoulderZ: side * 1.45, elbowZ: side * 0.1 };
    case 'plead':
      return { shoulderZ: side * 0.92, elbowZ: -side * 0.85 };
    case 'crossed':
      return { shoulderZ: side * 0.52, elbowZ: -side * 1.1 };
    case 'hold_paper':
      return { shoulderZ: -side * 0.44, elbowZ: -side * 1.48 };
    case 'hold_phone':
      return { shoulderZ: side * 1.18, elbowZ: side * 1.15 };
    case 'hold_plate':
      return { shoulderZ: -side * 0.3, elbowZ: -side * 0.9 };
    case 'shoo':
      return { shoulderZ: side * (1.55 + Math.sin(frame * 0.45) * 0.28), elbowZ: side * 0.35 };
    case 'clap':
      return { shoulderZ: side * (0.45 + Math.sin(frame * 0.65) * 0.18), elbowZ: -side * 1.15 };
    case 'hug_left':
    case 'hug_right':
      return { shoulderZ: side * 0.92, elbowZ: side * 0.45 };
    case 'down':
    default:
      return { shoulderZ: side * 0.22, elbowZ: -side * 0.12 };
  }
}

export const MarcoStickmanRig: React.FC<MarcoStickmanRigProps> = ({
  role,
  position,
  camPos,
  scale = 1,
  outfit,
  expression = 'neutral',
  leftArm = 'down',
  rightArm = 'down',
  glasses = false,
  gradCap = false,
  shades = false,
  sitting = false,
  sweatDrop = false,
  tears = false,
  speakingRole,
  heldProp = null,
  seed = 1,
  tiltZ = 0,
  flipX = false,
}) => {
  const frame = useCurrentFrame();
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const bodyTex = useMemo(() => getMarcoBodyTexture(role, outfit), [role, outfit]);

  const blinkCycle = (frame + seed * 41) % 108;
  const isBlinking = blinkCycle >= 104;

  const isSpeaking = useMemo(() => {
    if (!speakingRole) return false;
    return MARCO_TIMELINE.wordTimecodes.some(
      (w) => w.speaker === speakingRole && frame >= w.startFrame && frame <= w.endFrame
    );
  }, [speakingRole, frame]);

  const mouthLevel: 0 | 1 | 2 = isSpeaking ? (Math.floor(frame / 3) % 2 === 0 ? 2 : 1) : 0;
  const tearPhase = Math.floor(frame / 6) % 4;

  const headTex = useMemo(
    () =>
      getMarcoHeadTexture(
        role,
        expression,
        isBlinking,
        mouthLevel,
        glasses,
        gradCap,
        shades,
        sweatDrop,
        tears,
        tearPhase
      ),
    [role, expression, isBlinking, mouthLevel, glasses, gradCap, shades, sweatDrop, tears, tearPhase]
  );

  const propTex = useMemo(() => (heldProp ? getHeldPropTexture(heldProp) : null), [heldProp]);

  const yaw = Math.atan2(camPos[0] - position[0], camPos[2] - position[2]);
  const idleBob = Math.sin((frame + seed * 13) * 0.11) * 0.018;
  const lArm = getArmAngles(leftArm, -1, frame);
  const rArm = getArmAngles(rightArm, 1, frame);

  const isPhone = heldProp === 'phone';
  const bodyYOffset = sitting ? -0.22 : 0;

  return (
    <group position={position} scale={[scale * (flipX ? -1 : 1), scale, scale]}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.1, 0.82]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
      </mesh>

      <group rotation={[0, yaw, tiltZ]}>
        {/* Legs: natural standing OR seated thighs forward + shins down to floor */}
        {[-1, 1].map((side) =>
          sitting ? (
            <group key={`leg_sit_${side}`} position={[side * 0.2, 0.46, 0.04]}>
              {/* Thigh forward toward +Z */}
              <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.027, 0.027, 0.32, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              {/* Shin straight down from knee to floor */}
              <mesh position={[0, -0.21, 0.32]}>
                <cylinderGeometry args={[0.026, 0.026, 0.42, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              {/* Foot planted flat on floor */}
              <mesh position={[0, -0.43, 0.37]} rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[0.025, 0.07, 4, 6]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
            </group>
          ) : (
            <group
              key={`leg_${side}`}
              position={[side * 0.17, 0.68, 0]}
              rotation={[0, 0, side * 0.11]}
            >
              <mesh position={[0, -0.34, 0]}>
                <cylinderGeometry args={[0.027, 0.027, 0.68, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[side * 0.04, -0.68, 0.03]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.025, 0.07, 4, 6]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
            </group>
          )
        )}

        {/* Torso */}
        <mesh position={[0, 1.06 + bodyYOffset + idleBob, 0]}>
          <planeGeometry args={[0.74, 0.92]} />
          <meshBasicMaterial map={bodyTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

        {/* Arms + optional right-hand held prop */}
        {[
          { side: -1 as const, ang: lArm },
          { side: 1 as const, ang: rArm },
        ].map(({ side, ang }) => (
          <group
            key={`arm_${side}`}
            position={[side * 0.25, 1.24 + bodyYOffset + idleBob, 0.02]}
            rotation={[0, 0, ang.shoulderZ]}
          >
            <mesh position={[0, -0.22, 0]}>
              <cylinderGeometry args={[0.023, 0.023, 0.44, 8]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
            <group position={[0, -0.44, 0]} rotation={[0, 0, ang.elbowZ]}>
              <mesh position={[0, -0.14, 0]}>
                <cylinderGeometry args={[0.021, 0.021, 0.28, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.28, 0]}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              {side === 1 && propTex && (
                <mesh position={[isPhone ? 0.02 : 0.04, -0.32, isPhone ? 0.04 : 0.14]}>
                  <planeGeometry args={isPhone ? [0.22, 0.22] : [0.38, 0.38]} />
                  <meshBasicMaterial map={propTex} alphaTest={0.2} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
              )}
            </group>
          </group>
        ))}

        {/* Round 2D White Ink-Outlined Head */}
        <mesh position={[0, 1.76 + bodyYOffset + idleBob * 1.3, 0.03]}>
          <planeGeometry args={[0.98, 0.98]} />
          <meshBasicMaterial map={headTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
