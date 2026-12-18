import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { getContactShadowTexture } from './textures';
import { PEDRO_TIMELINE } from './pedroTimeline';

export type StickmanRole = 'pedro' | 'rosa' | 'gobernador' | 'townsman' | 'townsman2';

export type StickmanExpr =
  | 'neutral'
  | 'smug'
  | 'plead'
  | 'raised_brow'
  | 'angry'
  | 'shocked'
  | 'happy'
  | 'peaceful'
  | 'menacing';

export type StickmanArmPose =
  | 'down'
  | 'wave'
  | 'point'
  | 'plead'
  | 'crossed'
  | 'carry_sack'
  | 'hold_paper'
  | 'slam'
  | 'stir'
  | 'panic';

export interface StickmanRigProps {
  role: StickmanRole;
  position: [number, number, number];
  camPos: [number, number, number];
  scale?: number;
  expression?: StickmanExpr;
  leftArm?: StickmanArmPose;
  rightArm?: StickmanArmPose;
  hat?: boolean;
  sitting?: boolean;
  sleeping?: boolean;
  sweatDrop?: boolean;
  steamEars?: boolean;
  popSymbol?: '!' | '?' | 'zzz' | null;
  speakingRole?: 'pedro' | 'rosa';
  seed?: number;
  tiltZ?: number;
  flipX?: boolean;
}

const INK = '#231814';
const faceTexCache = new Map<string, THREE.CanvasTexture>();
const bodyTexCache = new Map<string, THREE.CanvasTexture>();

function getBodyTexture(role: StickmanRole): THREE.CanvasTexture {
  const existing = bodyTexCache.get(role);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 320);

  // Rounded capsule torso
  const x = 44;
  const y = 26;
  const w = 168;
  const h = 252;
  const r = 72;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();

  // Base fill + 2-tone cel gradient
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (role === 'pedro') {
    grad.addColorStop(0, '#f5e6c4');
    grad.addColorStop(0.55, '#dfc18e');
    grad.addColorStop(1, '#ba935a');
  } else if (role === 'rosa') {
    grad.addColorStop(0, '#ef8167');
    grad.addColorStop(0.55, '#d65a42');
    grad.addColorStop(1, '#a63a27');
  } else if (role === 'gobernador') {
    grad.addColorStop(0, '#364d73');
    grad.addColorStop(0.55, '#243552');
    grad.addColorStop(1, '#141f33');
  } else if (role === 'townsman') {
    grad.addColorStop(0, '#96b59a');
    grad.addColorStop(1, '#58785d');
  } else {
    grad.addColorStop(0, '#9bb0c4');
    grad.addColorStop(1, '#576c80');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Role-specific outfit linework
  if (role === 'pedro' || role === 'townsman' || role === 'townsman2') {
    // Camisa de chino collar + buttons + dark belt + trousers bottom
    ctx.fillStyle = role === 'pedro' ? '#5c3c24' : '#334155';
    ctx.fillRect(x, y + 178, w, 80); // trousers lower part

    ctx.fillStyle = '#3b2416';
    ctx.fillRect(x, y + 162, w, 20); // belt
    ctx.strokeStyle = '#d4a348';
    ctx.lineWidth = 4;
    ctx.strokeRect(114, y + 160, 28, 24); // buckle

    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(128, y + 110);
    ctx.stroke();
    for (const by of [y + 38, y + 66, y + 94]) {
      ctx.fillStyle = '#fff5dc';
      ctx.beginPath();
      ctx.arc(128, by, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (role === 'rosa') {
    // Cream panuelo shawl triangle
    ctx.fillStyle = '#fff7e6';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + 12);
    ctx.lineTo(128, y + 112);
    ctx.lineTo(x + w, y + 12);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Woven indigo/white checkered tapis apron skirt
    ctx.fillStyle = '#2c3d63';
    ctx.fillRect(x, y + 146, w, 120);
    ctx.strokeStyle = 'rgba(255,245,230,0.45)';
    ctx.lineWidth = 3;
    for (let gx = x + 16; gx < x + w; gx += 28) {
      ctx.beginPath();
      ctx.moveTo(gx, y + 146);
      ctx.lineTo(gx, y + 266);
      ctx.stroke();
    }
    for (let gy = y + 166; gy < y + 266; gy += 28) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + w, gy);
      ctx.stroke();
    }
  } else if (role === 'gobernador') {
    // Crimson collar & sash + double-breasted gold buttons + epaulets
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.moveTo(78, y);
    ctx.lineTo(128, y + 58);
    ctx.lineTo(178, y);
    ctx.closePath();
    ctx.fill();

    // Red diagonal sash
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 26);
    ctx.lineTo(x + w - 14, y + 190);
    ctx.stroke();

    // Gold buttons
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (const bx of [96, 160]) {
      for (const by of [y + 80, y + 120, y + 160]) {
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    // Gold belt
    ctx.fillStyle = '#18181b';
    ctx.fillRect(x, y + 190, w, 18);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(114, y + 187, 28, 24);
  }
  ctx.restore();

  // Outer thick ink outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  bodyTexCache.set(role, tex);
  return tex;
}

function getHeadTexture(
  role: StickmanRole,
  expr: StickmanExpr,
  blink: boolean,
  mouthLevel: 0 | 1 | 2,
  hat: boolean,
  sweatDrop: boolean
): THREE.CanvasTexture {
  const key = `${role}_${expr}_${blink ? 1 : 0}_${mouthLevel}_${hat ? 1 : 0}_${sweatDrop ? 1 : 0}`;
  const existing = faceTexCache.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 320, 320);

  const cx = 160;
  const cy = 178;
  const R = 104;

  // Rosa's hair bun behind head
  if (role === 'rosa') {
    ctx.fillStyle = '#241b18';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx + 28, cy - R + 6, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head circle gradient (cream-white with warm lower shading)
  const hGrad = ctx.createRadialGradient(cx - 22, cy - 28, 18, cx, cy, R);
  hGrad.addColorStop(0, '#ffffff');
  hGrad.addColorStop(0.7, '#fff9f2');
  hGrad.addColorStop(1, '#ecd7c5');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();

  // Head outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  // Hair tuft (when not covered by hat)
  if (!hat && role !== 'gobernador') {
    ctx.fillStyle = '#231916';
    if (role === 'rosa') {
      ctx.beginPath();
      ctx.arc(cx, cy - 12, R - 4, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(cx, cy - 58, cx - R + 6, cy - 12);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 42, cy - R + 16);
      ctx.quadraticCurveTo(cx - 12, cy - R - 22, cx + 10, cy - R + 8);
      ctx.quadraticCurveTo(cx + 35, cy - R - 18, cx + 48, cy - R + 18);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Eyes & Brows
  const eyeY = cy - 10;
  const lx = cx - 34;
  const rx = cx + 34;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (blink || expr === 'peaceful') {
    ctx.lineWidth = 8;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      if (expr === 'peaceful') {
        ctx.arc(ex, eyeY + 4, 15, Math.PI * 0.1, Math.PI * 0.9);
      } else {
        ctx.moveTo(ex - 16, eyeY);
        ctx.lineTo(ex + 16, eyeY);
      }
      ctx.stroke();
    }
  } else if (expr === 'happy') {
    ctx.lineWidth = 8;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 8, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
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
      ctx.arc(ex, eyeY, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'menacing') {
    // Sharp eyes + cyan star glint on right eye
    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 2, 16, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(rx, eyeY + 2, 8, 0, Math.PI * 2);
    ctx.fill();
    // 4-point white star gleam
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(rx, eyeY - 22);
    ctx.lineTo(rx + 6, eyeY - 4);
    ctx.lineTo(rx + 24, eyeY + 2);
    ctx.lineTo(rx + 6, eyeY + 8);
    ctx.lineTo(rx, eyeY + 26);
    ctx.lineTo(rx - 6, eyeY + 8);
    ctx.lineTo(rx - 24, eyeY + 2);
    ctx.lineTo(rx - 6, eyeY - 4);
    ctx.closePath();
    ctx.fill();
  } else {
    // Standard / smug / plead / angry / raised_brow eyes
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      const ry = expr === 'plead' ? 16 : expr === 'smug' ? 9 : 13;
      ctx.ellipse(ex, eyeY, 13, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (expr === 'plead') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 4, eyeY - 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
      }
      if (expr === 'smug') {
        // Half-lidded cut
        ctx.fillStyle = '#fff9f2';
        ctx.fillRect(ex - 16, eyeY - 16, 32, 11);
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
  if (expr === 'angry' || expr === 'menacing') {
    ctx.beginPath();
    ctx.moveTo(lx - 18, eyeY - 30);
    ctx.lineTo(lx + 16, eyeY - 18);
    ctx.moveTo(rx + 18, eyeY - 30);
    ctx.lineTo(rx - 16, eyeY - 18);
    ctx.stroke();
  } else if (expr === 'raised_brow') {
    ctx.beginPath();
    ctx.moveTo(lx - 18, eyeY - 22);
    ctx.lineTo(lx + 14, eyeY - 22);
    ctx.moveTo(rx - 14, eyeY - 38);
    ctx.quadraticCurveTo(rx, eyeY - 50, rx + 18, eyeY - 34);
    ctx.stroke();
  } else if (expr === 'smug') {
    ctx.beginPath();
    ctx.moveTo(lx - 16, eyeY - 26);
    ctx.lineTo(lx + 14, eyeY - 22);
    ctx.moveTo(rx - 14, eyeY - 34);
    ctx.lineTo(rx + 16, eyeY - 28);
    ctx.stroke();
  } else if (expr === 'shocked' || expr === 'plead') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 22, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 22, 18, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(lx - 14, eyeY - 24);
    ctx.lineTo(lx + 14, eyeY - 24);
    ctx.moveTo(rx - 14, eyeY - 24);
    ctx.lineTo(rx + 14, eyeY - 24);
    ctx.stroke();
  }

  // Gobernador silver handlebar mustache
  if (role === 'gobernador') {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.quadraticCurveTo(cx - 46, cy + 6, cx - 54, cy + 40);
    ctx.quadraticCurveTo(cx - 26, cy + 28, cx, cy + 28);
    ctx.quadraticCurveTo(cx + 26, cy + 28, cx + 54, cy + 40);
    ctx.quadraticCurveTo(cx + 46, cy + 6, cx, cy + 16);
    ctx.fill();
    ctx.stroke();
  }

  // Mouth (animated with mouthLevel when speaking)
  const my = cy + 42;
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#7f1d1d';
  ctx.lineWidth = 7;

  if (mouthLevel > 0) {
    const h = mouthLevel === 2 ? 26 : 14;
    const w = mouthLevel === 2 ? 28 : 22;
    ctx.beginPath();
    ctx.ellipse(cx, my, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (mouthLevel === 2) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 16, my - 18, 32, 9);
    }
  } else if (expr === 'happy' || expr === 'smug' || expr === 'menacing') {
    ctx.beginPath();
    if (expr === 'happy') {
      ctx.arc(cx, my - 10, 26, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.moveTo(cx - 18, my - 2);
      ctx.quadraticCurveTo(cx + 4, my + 12, cx + 22, my - 8);
      ctx.stroke();
    }
  } else if (expr === 'shocked') {
    ctx.beginPath();
    ctx.ellipse(cx, my + 4, 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'angry') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(cx - 24, my - 10, 48, 22, 8);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 24, my + 1);
    ctx.lineTo(cx + 24, my + 1);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 14, my);
    ctx.lineTo(cx + 14, my - (expr === 'raised_brow' ? 4 : 0));
    ctx.stroke();
  }

  // Headgear overlays
  if (role === 'gobernador') {
    // Spanish Bicorne Hat
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 122, cy - 42);
    ctx.quadraticCurveTo(cx, cy - 165, cx + 122, cy - 42);
    ctx.quadraticCurveTo(cx, cy - 68, cx - 122, cy - 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold trim & red cockade
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 100, cy - 52);
    ctx.quadraticCurveTo(cx, cy - 72, cx + 100, cy - 52);
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, cy - 88, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat && (role === 'pedro' || role === 'townsman' || role === 'townsman2')) {
    // Filipino Straw Hat / Salakot
    ctx.fillStyle = role === 'pedro' ? '#d9a455' : '#b89566';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    // Crown
    ctx.beginPath();
    ctx.ellipse(cx, cy - 84, 58, 36, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Wide brim
    ctx.beginPath();
    ctx.ellipse(cx, cy - 68, 128, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Hat band
    ctx.fillStyle = role === 'pedro' ? '#991b1b' : '#334155';
    ctx.fillRect(cx - 56, cy - 86, 112, 12);
  }

  // Sweat drop
  if (sweatDrop) {
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx + 76, cy - 42);
    ctx.quadraticCurveTo(cx + 96, cy - 12, cx + 76, cy - 4);
    ctx.quadraticCurveTo(cx + 56, cy - 12, cx + 76, cy - 42);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceTexCache.set(key, tex);
  return tex;
}

const popTexCache = new Map<string, THREE.CanvasTexture>();
function getPopSymbolTexture(sym: '!' | '?' | 'zzz'): THREE.CanvasTexture {
  const existing = popTexCache.get(sym);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.font = '900 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.fillStyle = sym === '!' ? '#facc15' : sym === '?' ? '#fb923c' : '#e0f2fe';
  const label = sym === 'zzz' ? 'Zzz' : sym;
  if (sym === 'zzz') ctx.font = '900 52px sans-serif';
  ctx.strokeText(label, 64, 64);
  ctx.fillText(label, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  popTexCache.set(sym, tex);
  return tex;
}

function armAngles(pose: StickmanArmPose, side: -1 | 1, frame: number): { shoulderZ: number; elbowZ: number } {
  const waveOsc = Math.sin(frame * 0.25) * 0.25;
  switch (pose) {
    case 'wave':
      return { shoulderZ: side * (2.3 + waveOsc), elbowZ: side * 0.5 };
    case 'point':
      return { shoulderZ: side * 1.45, elbowZ: side * 0.1 };
    case 'plead':
      return { shoulderZ: side * 0.95, elbowZ: -side * 0.85 };
    case 'crossed':
      return { shoulderZ: side * 0.55, elbowZ: -side * 1.1 };
    case 'carry_sack':
      return { shoulderZ: side * 2.1, elbowZ: -side * 0.9 };
    case 'hold_paper':
      return { shoulderZ: side * 0.9, elbowZ: -side * 0.4 };
    case 'slam':
      return { shoulderZ: side * (1.2 + Math.sin(frame * 0.5) * 0.15), elbowZ: side * 0.2 };
    case 'stir':
      return { shoulderZ: side * (0.95 + Math.sin(frame * 0.28) * 0.2), elbowZ: -side * 0.55 };
    case 'panic':
      return { shoulderZ: side * (2.4 + Math.sin(frame * 0.6) * 0.2), elbowZ: side * 0.3 };
    case 'down':
    default:
      return { shoulderZ: side * 0.25, elbowZ: -side * 0.12 };
  }
}

export const StickmanRig: React.FC<StickmanRigProps> = ({
  role,
  position,
  camPos,
  scale = 1,
  expression = 'neutral',
  leftArm = 'down',
  rightArm = 'down',
  hat = true,
  sitting = false,
  sleeping = false,
  sweatDrop = false,
  popSymbol = null,
  speakingRole,
  seed = 1,
  tiltZ = 0,
  flipX = false,
}) => {
  const frame = useCurrentFrame();
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const bodyTex = useMemo(() => getBodyTexture(role), [role]);

  // Deterministic blink every ~3.5s
  const blinkCycle = (frame + seed * 37) % 105;
  const isBlinking = blinkCycle >= 101;

  // Deterministic lip-sync from wordTimecodes
  const isSpeaking = useMemo(() => {
    if (!speakingRole) return false;
    return PEDRO_TIMELINE.wordTimecodes.some(
      (w) => w.speaker === speakingRole && frame >= w.startFrame && frame <= w.endFrame
    );
  }, [speakingRole, frame]);

  const mouthLevel: 0 | 1 | 2 = isSpeaking ? (Math.floor(frame / 3) % 2 === 0 ? 2 : 1) : 0;

  const headTex = useMemo(
    () => getHeadTexture(role, expression, isBlinking, mouthLevel, hat, sweatDrop),
    [role, expression, isBlinking, mouthLevel, hat, sweatDrop]
  );

  const popTex = useMemo(() => (popSymbol ? getPopSymbolTexture(popSymbol) : null), [popSymbol]);

  // Y-axis cylindrical billboard toward camera
  const yaw = Math.atan2(camPos[0] - position[0], camPos[2] - position[2]);
  const idleBob = sleeping ? 0 : Math.sin((frame + seed * 11) * 0.12) * 0.02;

  const lArm = armAngles(leftArm, -1, frame);
  const rArm = armAngles(rightArm, 1, frame);

  const legSpread = sitting ? 0.25 : 0.18;
  const legHeight = sitting ? 0.38 : 0.68;

  return (
    <group position={position} scale={[scale * (flipX ? -1 : 1), scale, scale]}>
      {/* Grounded fake contact shadow */}
      {!sleeping && (
        <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.15, 0.85]} />
          <meshBasicMaterial map={shadowTex} transparent opacity={0.62} depthWrite={false} />
        </mesh>
      )}

      {/* Y-Billboard Character Group */}
      <group
        rotation={[0, yaw, sleeping ? 1.36 : tiltZ]}
        position={[0, sleeping ? 0.14 : 0, 0]}
      >
        {/* Legs (tucked under blanket when sleeping) */}
        {!sleeping && [-1, 1].map((side) => (
          <group
            key={`leg_${side}`}
            position={[side * legSpread, 0.68, 0]}
            rotation={[sitting ? -Math.PI / 2.2 : 0, 0, side * 0.12]}
          >
            <mesh position={[0, -legHeight / 2, 0]}>
              <cylinderGeometry args={[0.028, 0.028, legHeight, 8]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
            {/* Foot */}
            <mesh position={[side * 0.05, -legHeight, 0.03]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.026, 0.08, 4, 6]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* Torso Plane */}
        <mesh position={[0, 1.06 + idleBob, 0]}>
          <planeGeometry args={[0.74, 0.92]} />
          <meshBasicMaterial map={bodyTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

        {/* Left & Right Articulated Arms */}
        {[
          { side: -1 as const, ang: lArm },
          { side: 1 as const, ang: rArm },
        ].map(({ side, ang }) => (
          <group
            key={`arm_${side}`}
            position={[side * 0.25, 1.24 + idleBob, 0.02]}
            rotation={[0, 0, ang.shoulderZ]}
          >
            <mesh position={[0, -0.22, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.44, 8]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
            <group position={[0, -0.44, 0]} rotation={[0, 0, ang.elbowZ]}>
              <mesh position={[0, -0.14, 0]}>
                <cylinderGeometry args={[0.022, 0.022, 0.28, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.28, 0]}>
                <sphereGeometry args={[0.052, 8, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Head Plane */}
        <mesh position={[0, 1.76 + idleBob * 1.4, 0.03]}>
          <planeGeometry args={[0.98, 0.98]} />
          <meshBasicMaterial map={headTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>

      {/* Upright Pop Icon (!, ?, Zzz) independent of body tilt */}
      {popTex && (
        <group rotation={[0, yaw, 0]}>
          <mesh
            position={[
              sleeping ? -1.32 : 0.45,
              (sleeping ? 1.15 : 2.26) +
                Math.sin(frame * 0.2) * 0.06 +
                (popSymbol === 'zzz' ? ((frame % 45) / 45) * 0.35 : 0),
              0.14,
            ]}
          >
            <planeGeometry args={[0.46, 0.46]} />
            <meshBasicMaterial map={popTex} transparent depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};
