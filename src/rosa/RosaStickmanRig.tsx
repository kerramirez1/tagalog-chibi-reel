import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { getContactShadowTexture } from '../pedro/textures';
import { ROSA_TIMELINE, RosaSpeaker } from './rosaTimeline';

export type RosaRole =
  | 'rosa'
  | 'ricardo'
  | 'lorna'
  | 'mario'
  | 'sib_blue'
  | 'sib_green'
  | 'sib_amber'
  | 'sib_purple';

export type RosaExpr =
  | 'neutral'
  | 'warm_smile'
  | 'happy'
  | 'sad'
  | 'plead'
  | 'greedy'
  | 'angry'
  | 'shocked'
  | 'crying'
  | 'guilty'
  | 'smug';

export type RosaArmPose =
  | 'down'
  | 'wave'
  | 'point'
  | 'plead'
  | 'crossed'
  | 'hold_paper'
  | 'hold_phone'
  | 'write'
  | 'wipe_tears'
  | 'stir'
  | 'hug_left'
  | 'hug_right';

export type RosaPropKind = 'phone' | 'envelope' | 'calendar' | 'pen' | 'tape' | 'pot' | 'briefcase' | null;

export interface RosaStickmanRigProps {
  role: RosaRole;
  position: [number, number, number];
  camPos: [number, number, number];
  scale?: number;
  expression?: RosaExpr;
  leftArm?: RosaArmPose;
  rightArm?: RosaArmPose;
  glasses?: boolean;
  shades?: boolean;
  sitting?: boolean;
  tears?: boolean;
  sweatDrop?: boolean;
  speakingRole?: RosaSpeaker;
  heldProp?: RosaPropKind;
  seed?: number;
  tiltZ?: number;
}

const INK = '#211613';
const bodyTexCache = new Map<string, THREE.CanvasTexture>();
const headTexCache = new Map<string, THREE.CanvasTexture>();
const propTexCache = new Map<string, THREE.CanvasTexture>();

function getRosaBodyTexture(role: RosaRole): THREE.CanvasTexture {
  const existing = bodyTexCache.get(role);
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
  if (role === 'rosa') {
    grad.addColorStop(0, '#f3e8ff');
    grad.addColorStop(0.55, '#d8b4fe');
    grad.addColorStop(1, '#a855f7');
  } else if (role === 'ricardo') {
    grad.addColorStop(0, '#3b82f6');
    grad.addColorStop(0.55, '#1d4ed8');
    grad.addColorStop(1, '#1e3a8a');
  } else if (role === 'lorna') {
    grad.addColorStop(0, '#f472b6');
    grad.addColorStop(0.55, '#db2777');
    grad.addColorStop(1, '#9d174d');
  } else if (role === 'mario') {
    grad.addColorStop(0, '#fb923c');
    grad.addColorStop(0.55, '#ea580c');
    grad.addColorStop(1, '#9a3412');
  } else if (role === 'sib_blue') {
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(1, '#0369a1');
  } else if (role === 'sib_green') {
    grad.addColorStop(0, '#34d399');
    grad.addColorStop(1, '#047857');
  } else if (role === 'sib_amber') {
    grad.addColorStop(0, '#fcd34d');
    grad.addColorStop(1, '#b45309');
  } else {
    grad.addColorStop(0, '#a78bfa');
    grad.addColorStop(1, '#6d28d9');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  if (role === 'rosa') {
    // Cozy embroidered grandmother shawl + flower daster motif
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.lineTo(128, y + 92);
    ctx.lineTo(x + w, y + 8);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
    for (const [fx, fy] of [
      [88, 152],
      [162, 174],
      [112, 224],
    ]) {
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (role === 'ricardo') {
    // Dark trousers + crisp necktie
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y + 165, w, 92);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(118, y + 12);
    ctx.lineTo(138, y + 12);
    ctx.lineTo(142, y + 108);
    ctx.lineTo(128, y + 126);
    ctx.lineTo(114, y + 108);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, y + 166, w, 92);
    if (role === 'mario') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(x, y + 72, w, 16);
      ctx.fillRect(x, y + 106, w, 16);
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
  bodyTexCache.set(role, tex);
  return tex;
}

function getRosaHeadTexture(
  role: RosaRole,
  expr: RosaExpr,
  blink: boolean,
  mouthLevel: 0 | 1 | 2,
  glasses: boolean,
  shades: boolean,
  sweatDrop: boolean,
  tears: boolean,
  tearPhase: number
): THREE.CanvasTexture {
  const key = `${role}_${expr}_${blink ? 1 : 0}_${mouthLevel}_${glasses ? 1 : 0}_${shades ? 1 : 0}_${sweatDrop ? 1 : 0}_${tears ? tearPhase : 0}`;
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

  // Back hair bun (Aling Rosa silver-white hair!)
  if (role === 'rosa') {
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx + 30, cy - R + 6, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'lorna' || role === 'sib_purple') {
    ctx.fillStyle = '#291c18';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx + 36, cy - R + 12, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const hGrad = ctx.createRadialGradient(cx - 22, cy - 28, 20, cx, cy, R);
  hGrad.addColorStop(0, '#ffffff');
  hGrad.addColorStop(0.75, '#fbf8f5');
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

  // Front Hair
  if (role === 'rosa') {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(cx, cy - 10, R - 4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(cx, cy - 58, cx - R + 6, cy - 10);
    ctx.fill();
  } else if (role === 'lorna' || role === 'sib_purple') {
    ctx.fillStyle = '#231916';
    ctx.beginPath();
    ctx.arc(cx, cy - 10, R - 4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.quadraticCurveTo(cx, cy - 56, cx - R + 6, cy - 10);
    ctx.fill();
  } else {
    ctx.fillStyle = '#231916';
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
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 13, expr === 'plead' || expr === 'sad' ? 15 : 13, 0, 0, Math.PI * 2);
      ctx.fill();
      if (expr === 'warm_smile' || expr === 'sad' || expr === 'plead' || tears) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex - 4, eyeY - 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
      }
      if (expr === 'greedy' || expr === 'smug') {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(ex + 3, eyeY - 3, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = INK;
      }
    }
  }

  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  if (expr === 'angry') {
    ctx.beginPath();
    ctx.moveTo(lx - 18, eyeY - 30);
    ctx.lineTo(lx + 16, eyeY - 18);
    ctx.moveTo(rx + 18, eyeY - 30);
    ctx.lineTo(rx - 16, eyeY - 18);
    ctx.stroke();
  } else if (expr === 'sad' || expr === 'plead' || expr === 'crying' || expr === 'guilty') {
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

  if (glasses) {
    ctx.strokeStyle = role === 'rosa' ? '#92400e' : '#334155';
    ctx.lineWidth = 6;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.25)';
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.roundRect(ex - 25, eyeY - 19, 50, 36, 10);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(lx + 25, eyeY - 2);
    ctx.lineTo(rx - 25, eyeY - 2);
    ctx.stroke();
  }

  if (shades) {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.roundRect(ex - 26, eyeY - 18, 52, 34, 10);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(lx + 26, eyeY - 2);
    ctx.lineTo(rx - 26, eyeY - 2);
    ctx.stroke();
  }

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
  } else if (expr === 'happy' || expr === 'warm_smile' || expr === 'smug' || expr === 'greedy') {
    ctx.beginPath();
    ctx.moveTo(cx - 18, my - 4);
    ctx.quadraticCurveTo(cx, my + 12, cx + 18, my - 4);
    ctx.stroke();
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

function getRosaHeldPropTex(prop: Exclude<RosaPropKind, null>): THREE.CanvasTexture {
  const existing = propTexCache.get(prop);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  if (prop === 'phone') {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(38, 18, 52, 92, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(44, 28, 40, 68);
  } else if (prop === 'pen') {
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(32, 96);
    ctx.lineTo(96, 32);
    ctx.stroke();
  } else if (prop === 'tape') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(26, 34, 76, 60, 14);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'briefcase') {
    ctx.fillStyle = '#451a03';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.fillRect(18, 36, 92, 66);
    ctx.strokeRect(18, 36, 92, 66);
  } else if (prop === 'pot') {
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 5;
    ctx.fillRect(24, 44, 80, 56);
    ctx.strokeRect(24, 44, 80, 56);
  } else {
    ctx.fillStyle = '#c4955a';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 5;
    ctx.fillRect(24, 18, 80, 92);
    ctx.strokeRect(24, 18, 80, 92);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  propTexCache.set(prop, tex);
  return tex;
}

function getArmAngles(pose: RosaArmPose, side: -1 | 1, frame: number): { shoulderZ: number; elbowZ: number } {
  switch (pose) {
    case 'wave':
      return { shoulderZ: side * (2.2 + Math.sin(frame * 0.25) * 0.26), elbowZ: side * 0.45 };
    case 'point':
      return { shoulderZ: side * 1.42, elbowZ: side * 0.1 };
    case 'plead':
      return { shoulderZ: side * 0.56, elbowZ: -side * 1.15 };
    case 'crossed':
      return { shoulderZ: side * 0.5, elbowZ: -side * 1.1 };
    case 'hold_paper':
      return { shoulderZ: -side * 0.42, elbowZ: -side * 1.38 };
    case 'hold_phone':
      return { shoulderZ: side * 1.12, elbowZ: side * 1.1 };
    case 'write':
      return { shoulderZ: -side * (0.48 + Math.sin(frame * 0.35) * 0.12), elbowZ: -side * 1.3 };
    case 'wipe_tears':
      return { shoulderZ: -side * 0.82, elbowZ: -side * 1.6 };
    case 'stir':
      return { shoulderZ: side * (0.85 + Math.sin(frame * 0.24) * 0.16), elbowZ: -side * 0.65 };
    case 'hug_left':
    case 'hug_right':
      return { shoulderZ: side * 0.9, elbowZ: side * 0.46 };
    case 'down':
    default:
      return { shoulderZ: side * 0.2, elbowZ: -side * 0.12 };
  }
}

export const RosaStickmanRig: React.FC<RosaStickmanRigProps> = ({
  role,
  position,
  camPos,
  scale = 1,
  expression = 'neutral',
  leftArm = 'down',
  rightArm = 'down',
  glasses = false,
  shades = false,
  sitting = false,
  sweatDrop = false,
  tears = false,
  speakingRole,
  heldProp = null,
  seed = 1,
  tiltZ = 0,
}) => {
  const frame = useCurrentFrame();
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const bodyTex = useMemo(() => getRosaBodyTexture(role), [role]);

  const blinkCycle = (frame + seed * 39) % 108;
  const isBlinking = blinkCycle >= 104;

  const isSpeaking = useMemo(() => {
    if (!speakingRole) return false;
    return ROSA_TIMELINE.wordTimecodes.some(
      (w) => w.speaker === speakingRole && frame >= w.startFrame && frame <= w.endFrame
    );
  }, [speakingRole, frame]);

  const mouthLevel: 0 | 1 | 2 = isSpeaking ? (Math.floor(frame / 3) % 2 === 0 ? 2 : 1) : 0;
  const tearPhase = Math.floor(frame / 6) % 4;

  const headTex = useMemo(
    () =>
      getRosaHeadTexture(
        role,
        expression,
        isBlinking,
        mouthLevel,
        glasses,
        shades,
        sweatDrop,
        tears,
        tearPhase
      ),
    [role, expression, isBlinking, mouthLevel, glasses, shades, sweatDrop, tears, tearPhase]
  );

  const propTex = useMemo(() => (heldProp ? getRosaHeldPropTex(heldProp) : null), [heldProp]);

  const yaw = Math.atan2(camPos[0] - position[0], camPos[2] - position[2]);
  const idleBob = Math.sin((frame + seed * 13) * 0.11) * 0.016;
  const lArm = getArmAngles(leftArm, -1, frame);
  const rArm = getArmAngles(rightArm, 1, frame);

  const isPhone = heldProp === 'phone';
  const bodyYOffset = sitting ? -0.22 : 0;

  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.05, 0.78]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.6} depthWrite={false} />
      </mesh>

      <group rotation={[0, yaw, tiltZ]}>
        {[-1, 1].map((side) =>
          sitting ? (
            <group key={`leg_sit_${side}`} position={[side * 0.2, 0.46, 0.04]}>
              <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.027, 0.027, 0.32, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.21, 0.32]}>
                <cylinderGeometry args={[0.026, 0.026, 0.42, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.43, 0.37]} rotation={[Math.PI / 2, 0, 0]}>
                <capsuleGeometry args={[0.025, 0.07, 4, 6]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
            </group>
          ) : (
            <group key={`leg_${side}`} position={[side * 0.17, 0.68, 0]} rotation={[0, 0, side * 0.11]}>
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

        <mesh position={[0, 1.06 + bodyYOffset + idleBob, 0]}>
          <planeGeometry args={[0.74, 0.92]} />
          <meshBasicMaterial map={bodyTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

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
                <mesh position={[isPhone ? 0.02 : 0.05, -0.32, isPhone ? 0.04 : 0.12]}>
                  <planeGeometry args={isPhone ? [0.22, 0.22] : [0.34, 0.34]} />
                  <meshBasicMaterial map={propTex} alphaTest={0.2} side={THREE.DoubleSide} toneMapped={false} />
                </mesh>
              )}
            </group>
          </group>
        ))}

        <mesh position={[0, 1.76 + bodyYOffset + idleBob * 1.3, 0.03]}>
          <planeGeometry args={[0.98, 0.98]} />
          <meshBasicMaterial map={headTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};
