import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { getContactShadowTexture } from './rizalTextures';
import {
  eyeDartOffset,
  isNaturalBlink,
  naturalBreath,
  squashStretch,
} from './motion';

export type RizalRole =
  | 'rizal_suit'
  | 'rizal_dapitan'
  | 'equilor'
  | 'guard'
  | 'villager'
  | 'villager_b'
  | 'kid'
  | 'bagumbayan_silhouette';

export type RizalExpression =
  | 'calm'
  | 'gentle_smile'
  | 'proud'
  | 'thoughtful'
  | 'happy'
  | 'surprised'
  | 'grateful'
  | 'serious';

export type RizalArmPose =
  | 'down'
  | 'wave'
  | 'point'
  | 'hold_ticket'
  | 'write'
  | 'check_patient'
  | 'teach'
  | 'give'
  | 'raise_hand'
  | 'rifle'
  | 'behind_back'
  | 'heart';

export interface RizalStickmanRigProps {
  role: RizalRole;
  position: [number, number, number];
  camPos: [number, number, number];
  scale?: number;
  expression?: RizalExpression;
  leftArm?: RizalArmPose;
  rightArm?: RizalArmPose;
  walkCycle?: number; // 0 = idle, >0 = continuous walk cycle speed phase
  squash?: number; // extra squash/stretch amount
  tiltZ?: number;
  eyeBiasX?: number;
  eyeBiasY?: number;
  popSymbol?: '!' | '?' | null;
  seed?: number;
  flipX?: boolean;
  withShadow?: boolean;
}

const INK = '#1d1614';

const bodyCache = new Map<string, THREE.CanvasTexture>();
function getBodyTex(role: RizalRole): THREE.CanvasTexture {
  const hit = bodyCache.get(role);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 320);

  const cx = 128;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawTorsoShape = () => {
    ctx.beginPath();
    ctx.roundRect(cx - 58, 30, 116, 232, [48, 48, 44, 44]);
  };

  if (role === 'bagumbayan_silhouette') {
    ctx.fillStyle = '#1f1918';
    ctx.beginPath();
    ctx.roundRect(cx - 54, 30, 108, 240, [42, 42, 32, 32]);
    ctx.fill();
  } else if (role === 'rizal_suit') {
    // Classic European frock coat / dark vintage suit
    drawTorsoShape();
    ctx.fillStyle = '#252936';
    ctx.fill();
    // Subtle vest + crisp white collar & tie
    ctx.fillStyle = '#f8f5ee';
    ctx.beginPath();
    ctx.moveTo(cx - 24, 32);
    ctx.lineTo(cx, 126);
    ctx.lineTo(cx + 24, 32);
    ctx.closePath();
    ctx.fill();
    // Black cravat / bow-tie
    ctx.fillStyle = '#18181f';
    ctx.beginPath();
    ctx.ellipse(cx, 54, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lapel highlights
    ctx.strokeStyle = '#3d4357';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 28, 38);
    ctx.lineTo(cx - 8, 134);
    ctx.moveTo(cx + 28, 38);
    ctx.lineTo(cx + 8, 134);
    ctx.stroke();
    // Brass pocket watch chain
    ctx.strokeStyle = '#d4a34c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 4, 178);
    ctx.quadraticCurveTo(cx + 22, 198, cx + 44, 178);
    ctx.stroke();
    drawTorsoShape();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else if (role === 'rizal_dapitan') {
    // Clean Dapitan white camisa + dark trousers
    drawTorsoShape();
    ctx.fillStyle = '#f6efe0';
    ctx.fill();
    // Dark trousers lower third
    ctx.save();
    drawTorsoShape();
    ctx.clip();
    ctx.fillStyle = '#332e2c';
    ctx.fillRect(cx - 64, 194, 128, 86);
    // Thin leather belt
    ctx.fillStyle = '#5c3b20';
    ctx.fillRect(cx - 64, 186, 128, 14);
    ctx.strokeStyle = '#d4a34c';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 12, 185, 24, 16);
    ctx.restore();
    // Subtle collar & buttons
    ctx.strokeStyle = '#4f463d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, 38);
    ctx.lineTo(cx, 108);
    ctx.stroke();
    for (const by of [58, 78, 98]) {
      ctx.fillStyle = '#d9ccb2';
      ctx.beginPath();
      ctx.arc(cx, by, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawTorsoShape();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else if (role === 'equilor') {
    // Colonial waistcoat (warm burgundy/brown)
    drawTorsoShape();
    ctx.fillStyle = '#f3ebd8';
    ctx.fill();
    ctx.save();
    drawTorsoShape();
    ctx.clip();
    ctx.fillStyle = '#6f2e2b';
    ctx.fillRect(cx - 64, 58, 128, 134);
    ctx.fillStyle = '#f3ebd8';
    ctx.beginPath();
    ctx.moveTo(cx - 22, 52);
    ctx.lineTo(cx, 106);
    ctx.lineTo(cx + 22, 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#332825';
    ctx.fillRect(cx - 64, 192, 128, 86);
    ctx.fillStyle = '#eab308';
    for (const by of [118, 142, 166]) {
      ctx.beginPath();
      ctx.arc(cx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    drawTorsoShape();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else if (role === 'guard') {
    // Spanish colonial guard tunic (slate blue-grey + red cross strap)
    drawTorsoShape();
    ctx.fillStyle = '#536270';
    ctx.fill();
    ctx.save();
    drawTorsoShape();
    ctx.clip();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(cx - 58, 40);
    ctx.lineTo(cx + 58, 220);
    ctx.stroke();
    ctx.fillStyle = '#2d333b';
    ctx.fillRect(cx - 64, 198, 128, 80);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx - 14, 190, 28, 18);
    ctx.restore();
    drawTorsoShape();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else if (role === 'villager') {
    drawTorsoShape();
    ctx.fillStyle = '#c88c55';
    ctx.fill();
    ctx.save();
    drawTorsoShape();
    ctx.clip();
    ctx.fillStyle = '#4a3d33';
    ctx.fillRect(cx - 64, 194, 128, 82);
    // Woven neck shawl accent
    ctx.fillStyle = '#7f3527';
    ctx.beginPath();
    ctx.moveTo(cx - 52, 34);
    ctx.quadraticCurveTo(cx, 92, cx + 52, 34);
    ctx.lineTo(cx + 52, 56);
    ctx.quadraticCurveTo(cx, 114, cx - 52, 56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawTorsoShape();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else if (role === 'villager_b') {
    drawTorsoShape();
    ctx.fillStyle = '#5c7c68';
    ctx.fill();
    ctx.save();
    drawTorsoShape();
    ctx.clip();
    ctx.fillStyle = '#3b332d';
    ctx.fillRect(cx - 64, 192, 128, 82);
    ctx.restore();
    drawTorsoShape();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else {
    // Kid tunic
    drawTorsoShape();
    ctx.fillStyle = '#e5be76';
    ctx.fill();
    ctx.save();
    drawTorsoShape();
    ctx.clip();
    ctx.fillStyle = '#3e5469';
    ctx.fillRect(cx - 64, 186, 128, 88);
    ctx.restore();
    drawTorsoShape();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  bodyCache.set(role, tex);
  return tex;
}

const headCache = new Map<string, THREE.CanvasTexture>();
function getHeadTex(
  role: RizalRole,
  expr: RizalExpression,
  blink: boolean,
  eyeBucketX: number,
  eyeBucketY: number
): THREE.CanvasTexture {
  const key = `${role}_${expr}_${blink}_${eyeBucketX}_${eyeBucketY}`;
  const hit = headCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 320, 320);

  const cx = 160;
  const cy = 178;
  const R = 102;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (role === 'bagumbayan_silhouette') {
    ctx.fillStyle = '#1f1918';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    // Hair contour
    ctx.beginPath();
    ctx.arc(cx + 4, cy - 22, R * 0.9, Math.PI, Math.PI * 2);
    ctx.fill();
    // Iconic derby/bowler brim silhouette optionally omitted for bare-headed dignity
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    headCache.set(key, tex);
    return tex;
  }

  // Head radial shading (warm cream-white paper cutout look)
  const hGrad = ctx.createRadialGradient(cx - 24, cy - 28, 16, cx, cy, R);
  hGrad.addColorStop(0, '#fffdf9');
  hGrad.addColorStop(0.72, '#faf0e3');
  hGrad.addColorStop(1, '#e3ccb4');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.stroke();

  // Iconic Hair / Hat silhouettes
  if (role === 'rizal_suit' || role === 'rizal_dapitan') {
    // Neat iconic Rizal side-parted wavy hair
    ctx.fillStyle = '#1e1816';
    ctx.beginPath();
    ctx.arc(cx, cy - 10, R - 2, Math.PI * 0.98, Math.PI * 2.02);
    ctx.quadraticCurveTo(cx + 68, cy - 68, cx + 12, cy - 58);
    ctx.quadraticCurveTo(cx - 32, cy - 62, cx - 76, cy - 36);
    ctx.quadraticCurveTo(cx - R + 6, cy - 26, cx - R + 2, cy - 10);
    ctx.fill();
    // Side part subtle sheen line
    ctx.strokeStyle = '#3d332f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 36, cy - 78);
    ctx.quadraticCurveTo(cx + 8, cy - 92, cx + 52, cy - 68);
    ctx.stroke();
  } else if (role === 'equilor') {
    // Colonial bowler hat
    ctx.fillStyle = '#2d2522';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 78, 118, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 82, 72, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8b2f2b';
    ctx.fillRect(cx - 68, cy - 96, 136, 14);
  } else if (role === 'guard') {
    // Peaked colonial cap
    ctx.fillStyle = '#3d4c59';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 98, cy - 70);
    ctx.lineTo(cx - 68, cy - 128);
    ctx.lineTo(cx + 68, cy - 128);
    ctx.lineTo(cx + 98, cy - 70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b1d24';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 68, 108, 16, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(cx, cy - 102, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === 'villager') {
    // Woven salakot-style straw brim hat
    ctx.fillStyle = '#caa059';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 120, cy - 58);
    ctx.quadraticCurveTo(cx, cy - 148, cx + 120, cy - 58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (role === 'villager_b') {
    // Dark tied hair bun
    ctx.fillStyle = '#241b18';
    ctx.beginPath();
    ctx.arc(cx + 30, cy - R + 4, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy - 12, R - 4, Math.PI * 1.04, Math.PI * 1.96);
    ctx.quadraticCurveTo(cx, cy - 54, cx - R + 6, cy - 12);
    ctx.fill();
  } else {
    // Lively kid tuft
    ctx.fillStyle = '#231916';
    ctx.beginPath();
    ctx.arc(cx, cy - 10, R - 6, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(cx, cy - 64, cx - R + 8, cy - 10);
    ctx.fill();
  }

  // Facial expressions (eyes + brows + mouth)
  const eyeY = cy - 4;
  const lx = cx - 34;
  const rx = cx + 34;
  const ox = eyeBucketX * 2.5;
  const oy = eyeBucketY * 2;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;

  if (blink) {
    ctx.lineWidth = 8;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(ex - 15, eyeY + 2);
      ctx.lineTo(ex + 15, eyeY + 2);
      ctx.stroke();
    }
  } else if (expr === 'happy' || expr === 'grateful') {
    ctx.lineWidth = 8;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 6, 14, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (expr === 'surprised') {
    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(ex, eyeY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + ox, eyeY + oy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex + ox, eyeY + oy, 11, 0, Math.PI * 2);
      ctx.fill();
      // Subtle life catchlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + ox - 3, eyeY + oy - 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
    }
  }

  // Eyebrows
  ctx.lineWidth = 7;
  if (expr === 'thoughtful') {
    ctx.beginPath();
    ctx.moveTo(lx - 16, eyeY - 28);
    ctx.lineTo(lx + 16, eyeY - 22);
    ctx.moveTo(rx - 14, eyeY - 32);
    ctx.lineTo(rx + 18, eyeY - 36);
    ctx.stroke();
  } else if (expr === 'surprised') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 32, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 32, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (expr === 'serious') {
    ctx.beginPath();
    ctx.moveTo(lx - 16, eyeY - 28);
    ctx.lineTo(lx + 16, eyeY - 20);
    ctx.moveTo(rx - 16, eyeY - 20);
    ctx.lineTo(rx + 16, eyeY - 28);
    ctx.stroke();
  } else if (expr === 'proud') {
    ctx.beginPath();
    ctx.moveTo(lx - 16, eyeY - 30);
    ctx.lineTo(lx + 16, eyeY - 28);
    ctx.moveTo(rx - 16, eyeY - 34);
    ctx.lineTo(rx + 16, eyeY - 24);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(lx - 15, eyeY - 26);
    ctx.quadraticCurveTo(lx, eyeY - 33, lx + 15, eyeY - 26);
    ctx.moveTo(rx - 15, eyeY - 26);
    ctx.quadraticCurveTo(rx, eyeY - 33, rx + 15, eyeY - 26);
    ctx.stroke();
  }

  // Equilor mustache accent
  if (role === 'equilor') {
    ctx.fillStyle = '#2e2420';
    ctx.beginPath();
    ctx.ellipse(cx - 18, cy + 28, 22, 9, -0.18, 0, Math.PI * 2);
    ctx.ellipse(cx + 18, cy + 28, 22, 9, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth
  ctx.lineWidth = 7;
  const my = cy + 44;
  if (expr === 'happy' || expr === 'grateful') {
    ctx.beginPath();
    ctx.arc(cx, my - 4, 24, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
  } else if (expr === 'gentle_smile' || expr === 'calm' || expr === 'proud') {
    ctx.beginPath();
    ctx.moveTo(cx - 20, my);
    ctx.quadraticCurveTo(cx + (expr === 'proud' ? 6 : 0), my + 16, cx + 22, my - (expr === 'proud' ? 6 : 0));
    ctx.stroke();
  } else if (expr === 'surprised') {
    ctx.fillStyle = '#6c1f1f';
    ctx.beginPath();
    ctx.ellipse(cx, my + 2, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'thoughtful' || expr === 'serious') {
    ctx.beginPath();
    ctx.moveTo(cx - 18, my + 4);
    ctx.lineTo(cx + 18, my + 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  headCache.set(key, tex);
  return tex;
}

const popCache = new Map<string, THREE.CanvasTexture>();
function getPopTex(sym: '!' | '?'): THREE.CanvasTexture {
  const hit = popCache.get(sym);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.font = '900 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.fillStyle = sym === '!' ? '#facc15' : '#fbbf24';
  ctx.strokeText(sym, 64, 64);
  ctx.fillText(sym, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  popCache.set(sym, tex);
  return tex;
}

function getArmAngles(
  pose: RizalArmPose,
  side: -1 | 1,
  frame: number,
  seed: number
): { shoulderZ: number; elbowZ: number } {
  const gentleWave = Math.sin(frame * 0.2 + seed) * 0.24;
  const sway = Math.sin(frame * 0.08 + seed * 1.4) * 0.04;
  switch (pose) {
    case 'wave':
      return { shoulderZ: side * (2.25 + gentleWave), elbowZ: side * 0.48 };
    case 'raise_hand':
      return { shoulderZ: side * (2.45 + sway * 1.5), elbowZ: side * 0.22 };
    case 'point':
      return { shoulderZ: side * 1.38 + sway, elbowZ: side * 0.08 };
    case 'hold_ticket':
      return { shoulderZ: side * 0.92 + sway, elbowZ: -side * 0.42 };
    case 'write':
      return { shoulderZ: side * (1.02 + Math.sin(frame * 0.45) * 0.06), elbowZ: -side * 0.6 };
    case 'check_patient':
      return { shoulderZ: side * 1.18 + sway, elbowZ: -side * 0.34 };
    case 'teach':
      return { shoulderZ: side * (1.42 + Math.sin(frame * 0.14 + seed) * 0.16), elbowZ: side * 0.18 };
    case 'give':
      return { shoulderZ: side * 1.08 + sway, elbowZ: -side * 0.18 };
    case 'rifle':
      return { shoulderZ: side * 0.55, elbowZ: -side * 0.72 };
    case 'behind_back':
      return { shoulderZ: side * 0.18, elbowZ: -side * 0.38 };
    case 'heart':
      return { shoulderZ: side * 0.72, elbowZ: -side * 1.18 };
    case 'down':
    default:
      return { shoulderZ: side * (0.24 + sway), elbowZ: -side * 0.12 };
  }
}

export const RizalStickmanRig: React.FC<RizalStickmanRigProps> = ({
  role,
  position,
  camPos,
  scale = 1,
  expression = 'calm',
  leftArm = 'down',
  rightArm = 'down',
  walkCycle = 0,
  squash = 0,
  tiltZ = 0,
  eyeBiasX = 0,
  eyeBiasY = 0,
  popSymbol = null,
  seed = 1,
  flipX = false,
  withShadow = true,
}) => {
  const frame = useCurrentFrame();
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const bodyTex = useMemo(() => getBodyTex(role), [role]);

  const blink = role === 'bagumbayan_silhouette' ? false : isNaturalBlink(frame, seed);
  const [ex, ey] = eyeDartOffset(frame, seed, eyeBiasX, eyeBiasY);
  const bx = Math.round(ex * 0.4);
  const by = Math.round(ey * 0.4);

  const headTex = useMemo(
    () => getHeadTex(role, expression, blink, bx, by),
    [role, expression, blink, bx, by]
  );
  const popTex = useMemo(() => (popSymbol ? getPopTex(popSymbol) : null), [popSymbol]);

  const yaw = Math.atan2(camPos[0] - position[0], camPos[2] - position[2]);
  const breath = role === 'bagumbayan_silhouette' ? naturalBreath(frame, seed, 0.04) * 0.01 : naturalBreath(frame, seed) * 0.02;
  const walkSin = walkCycle > 0 ? Math.sin(walkCycle) : 0;
  const walkBounce = walkCycle > 0 ? Math.abs(Math.sin(walkCycle)) * 0.065 : 0;

  // Delayed head follow-through (lags 3 frames behind breath & walk bounce)
  const headBreathLag = naturalBreath(Math.max(0, frame - 3), seed) * 0.024;
  const { sx, sy } = squashStretch(squash + breath * 0.7);

  const lArmBase = getArmAngles(leftArm, -1, frame, seed);
  const rArmBase = getArmAngles(rightArm, 1, frame, seed);
  const armWalkSwing = walkCycle > 0 ? walkSin * 0.34 : 0;

  const legSpread = 0.11;
  const legHeight = 0.84;

  return (
    <group
      position={[position[0], position[1] + walkBounce * scale, position[2]]}
      scale={[scale * sx * (flipX ? -1 : 1), scale * sy, scale]}
    >
      {withShadow && (
        <mesh position={[0, 0.016 - walkBounce, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.18, 0.86]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.56} depthWrite={false} />
        </mesh>
      )}

      <group rotation={[0, yaw, tiltZ + walkSin * 0.035]}>
        {/* Articulated legs cleanly joined inside torso bottom */}
        {[-1, 1].map((side) => {
          const swing = walkCycle > 0 ? side * walkSin * 0.42 : 0;
          return (
            <group
              key={`leg_${side}`}
              position={[side * legSpread, 0.84, -0.01]}
              rotation={[swing * 0.45, 0, side * 0.08 + swing * 0.25]}
            >
              <mesh position={[0, -legHeight / 2, 0]}>
                <cylinderGeometry args={[0.028, 0.028, legHeight, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[side * 0.048, -legHeight, 0.032]} rotation={[0, 0, Math.PI / 2]}>
                <capsuleGeometry args={[0.026, 0.08, 4, 6]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
            </group>
          );
        })}

        {/* Torso plane */}
        <mesh position={[0, 1.06 + breath, 0]}>
          <planeGeometry args={[0.74, 0.92]} />
          <meshBasicMaterial
            map={bodyTex}
            alphaTest={0.35}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>

        {/* Left & Right Articulated Arms cleanly joined to torso shoulders */}
        {[
          { side: -1 as const, ang: lArmBase, swing: armWalkSwing },
          { side: 1 as const, ang: rArmBase, swing: -armWalkSwing },
        ].map(({ side, ang, swing }) => (
          <group
            key={`arm_${side}`}
            position={[side * 0.165, 1.24 + breath, 0.01]}
            rotation={[0, 0, ang.shoulderZ + swing]}
          >
            <mesh position={[0, -0.21, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.42, 8]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
            <group position={[0, -0.42, 0]} rotation={[0, 0, ang.elbowZ]}>
              <mesh position={[0, -0.14, 0]}>
                <cylinderGeometry args={[0.022, 0.022, 0.28, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.28, 0]}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              {/* Guard rifle silhouette on right arm */}
              {role === 'guard' && side === 1 && rightArm === 'rifle' && (
                <group position={[0.04, -0.02, 0.02]} rotation={[0, 0, -0.65]}>
                  <mesh position={[0, 0.35, 0]}>
                    <cylinderGeometry args={[0.018, 0.022, 1.15, 6]} />
                    <meshBasicMaterial color="#2a221c" />
                  </mesh>
                </group>
              )}
            </group>
          </group>
        ))}

        {/* Head plane with subtle delayed follow-through */}
        <mesh position={[0, 1.76 + headBreathLag, 0.03]}>
          <planeGeometry args={[0.98, 0.98]} />
          <meshBasicMaterial
            map={headTex}
            alphaTest={0.35}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {popTex && (
        <group rotation={[0, yaw, 0]}>
          <mesh position={[0.48, 2.28 + Math.sin(frame * 0.2) * 0.06, 0.14]}>
            <planeGeometry args={[0.42, 0.42]} />
            <meshBasicMaterial map={popTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};
