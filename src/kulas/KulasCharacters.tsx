import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';
import { getContactShadowTexture } from './kulasTextures';
import { isNaturalBlink, naturalBreath, squashStretch } from '../rizal/motion';

const INK = '#1a1210';

export type KulasExpr =
  | 'arrogant_smirk'
  | 'arrogant_laugh'
  | 'shocked_bite'
  | 'straining'
  | 'vein_red'
  | 'frozen_embarrassed'
  | 'tulala_shock';

export type PedroExpr =
  | 'calm'
  | 'smirk'
  | 'cover_laugh'
  | 'cracking_up'
  | 'rofl';

export type ArmPose =
  | 'down'
  | 'flex'
  | 'point'
  | 'hold_rod'
  | 'cast_high'
  | 'yank_hard'
  | 'spin_hold'
  | 'cover_mouth'
  | 'laugh_belly'
  | 'frozen_up';

const torsoCache = new Map<string, THREE.CanvasTexture>();
function getTorsoTex(kind: 'pedro' | 'kulas_pants' | 'kulas_boxers' | 'kulas_pulled_up'): THREE.CanvasTexture {
  const hit = torsoCache.get(kind);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  const cx = 128;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const drawBody = () => {
    ctx.beginPath();
    ctx.roundRect(cx - 58, 30, 116, 232, [48, 48, 44, 44]);
  };

  if (kind === 'pedro') {
    drawBody();
    ctx.fillStyle = '#22a559'; // bright green shirt
    ctx.fill();
    ctx.save();
    drawBody();
    ctx.clip();
    ctx.fillStyle = '#334155'; // simple slate pants
    ctx.fillRect(cx - 64, 186, 128, 86);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 64, 180, 128, 12);
    ctx.restore();
    drawBody();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  } else {
    drawBody();
    ctx.fillStyle = '#2563eb'; // bright blue shirt
    ctx.fill();
    ctx.save();
    drawBody();
    ctx.clip();

    // Colorful boxer shorts with bright RED HEARTS (revealed under pants or when flying off!)
    ctx.fillStyle = '#f0f9ff';
    ctx.fillRect(cx - 64, 174, 128, 98);
    const drawHeart = (hx: number, hy: number, s: number) => {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(hx, hy + s * 0.65);
      ctx.bezierCurveTo(hx - s, hy, hx - s, hy - s * 0.9, hx, hy - s * 0.25);
      ctx.bezierCurveTo(hx + s, hy - s * 0.9, hx + s, hy, hx, hy + s * 0.65);
      ctx.fill();
    };
    drawHeart(cx - 32, 210, 12);
    drawHeart(cx + 8, 224, 11);
    drawHeart(cx + 38, 200, 10);
    drawHeart(cx - 12, 244, 10);
    drawHeart(cx + 28, 248, 9);

    if (kind === 'kulas_pants' || kind === 'kulas_pulled_up') {
      const py = kind === 'kulas_pulled_up' ? 148 : 176;
      ctx.fillStyle = '#7c4a24'; // brown pants!
      ctx.fillRect(cx - 64, py, 128, 96);
      // Belt + gold buckle
      ctx.fillStyle = '#3b2010';
      ctx.fillRect(cx - 64, py - 6, 128, 16);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.strokeRect(cx - 14, py - 6, 28, 16);
      if (kind === 'kulas_pulled_up') {
        // Show cheeky little peek of red-heart boxers underneath when pulled high!
        ctx.fillStyle = '#f0f9ff';
        ctx.fillRect(cx - 64, 232, 128, 40);
        drawHeart(cx - 24, 248, 9);
        drawHeart(cx + 22, 248, 9);
      }
    } else {
      // Boxer waistband stripe!
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 64, 172, 128, 14);
    }

    ctx.restore();
    drawBody();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  torsoCache.set(kind, tex);
  return tex;
}

const headCache = new Map<string, THREE.CanvasTexture>();
function getKulasHeadTex(expr: KulasExpr, blink: boolean, tremblePhase: number): THREE.CanvasTexture {
  const key = `kh_${expr}_${blink}_${tremblePhase}`;
  const hit = headCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  const cx = 160;
  const cy = 178;
  const R = 104;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Head color shifts crimson red when straining hard!
  const g = ctx.createRadialGradient(cx - 22, cy - 26, 16, cx, cy, R);
  if (expr === 'vein_red') {
    g.addColorStop(0, '#ff8f8f');
    g.addColorStop(0.65, '#ef4444');
    g.addColorStop(1, '#b91c1c');
  } else if (expr === 'straining') {
    g.addColorStop(0, '#ffd6d6');
    g.addColorStop(0.75, '#fca5a5');
    g.addColorStop(1, '#e17070');
  } else if (expr === 'frozen_embarrassed') {
    g.addColorStop(0, '#fff5f5');
    g.addColorStop(0.7, '#fee2e2');
    g.addColorStop(1, '#fca5a5');
  } else {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.75, '#fff8f0');
    g.addColorStop(1, '#e6d3c1');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.stroke();

  // Goofy spiky cocky hair tuft
  ctx.fillStyle = '#1f1816';
  ctx.beginPath();
  ctx.moveTo(cx - 56, cy - R + 16);
  ctx.lineTo(cx - 32, cy - R - 30);
  ctx.lineTo(cx - 4, cy - R + 4);
  ctx.lineTo(cx + 22, cy - R - 38);
  ctx.lineTo(cx + 46, cy - R + 6);
  ctx.lineTo(cx + 66, cy - R - 18);
  ctx.lineTo(cx + 58, cy - R + 22);
  ctx.closePath();
  ctx.fill();

  const eyeY = cy - 10;
  const lx = cx - 35;
  const rx = cx + 35;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;

  if (expr === 'arrogant_smirk') {
    // Half-lidded smug cocky eyes + asymmetrical eyebrow!
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 4, 14, 0, Math.PI);
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(ex - 20, eyeY + 2);
      ctx.lineTo(ex + 20, eyeY + 2);
      ctx.stroke();
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(lx - 22, eyeY - 18);
    ctx.lineTo(lx + 16, eyeY - 12);
    ctx.moveTo(rx - 14, eyeY - 26);
    ctx.lineTo(rx + 24, eyeY - 38); // cocky raised brow!
    ctx.stroke();
    // Big asymmetrical smug smirk
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy + 44);
    ctx.quadraticCurveTo(cx + 12, cy + 60, cx + 44, cy + 28);
    ctx.stroke();
  } else if (expr === 'arrogant_laugh') {
    // Squinting happy laughing eyes + giant open HAHA mouth!
    ctx.lineWidth = 9;
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.moveTo(ex - 20, eyeY - 4);
      ctx.lineTo(ex + (ex < cx ? 14 : -14), eyeY + 4);
      ctx.lineTo(ex - 16, eyeY + 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 44, 46, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 34, cy + 16, 68, 16);
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 64, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'shocked_bite' || expr === 'tulala_shock') {
    const bigR = expr === 'tulala_shock' ? 30 : 24;
    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(ex, eyeY - 4, bigR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + (tremblePhase ? 3 : -2), eyeY - 4, expr === 'tulala_shock' ? 5 : 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(lx, eyeY - 40, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 44, 22, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // MASSIVE jaw-drop mouth (gigantic for final tulala!)
    ctx.fillStyle = '#5c1111';
    ctx.beginPath();
    ctx.ellipse(cx, cy + (expr === 'tulala_shock' ? 56 : 46), expr === 'tulala_shock' ? 38 : 26, expr === 'tulala_shock' ? 46 : 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - (expr === 'tulala_shock' ? 24 : 16), cy + 16, expr === 'tulala_shock' ? 48 : 32, 12);
  } else if (expr === 'straining' || expr === 'vein_red') {
    // Tightly squeezed grimace eyes + clenching teeth grin!
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(lx - 20, eyeY - 14);
    ctx.lineTo(lx + 16, eyeY + 2);
    ctx.lineTo(lx - 20, eyeY + 18);
    ctx.moveTo(rx + 20, eyeY - 14);
    ctx.lineTo(rx - 16, eyeY + 2);
    ctx.lineTo(rx + 20, eyeY + 18);
    ctx.stroke();
    // Gritted teeth rectangle!
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(cx - 46, cy + 24, 92, 42, 10);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;
    for (let tx = -24; tx <= 24; tx += 16) {
      ctx.beginPath();
      ctx.moveTo(cx + tx, cy + 24);
      ctx.lineTo(cx + tx, cy + 66);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 46, cy + 45);
    ctx.lineTo(cx + 46, cy + 45);
    ctx.stroke();

    // Popping ANIME ANGER VEIN (💢) on forehead!
    if (expr === 'vein_red') {
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 8;
      const vx = cx + 52;
      const vy = cy - 58;
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        ctx.beginPath();
        ctx.arc(vx + dx * 12, vy + dy * 12, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#fef2f2';
      ctx.beginPath();
      ctx.arc(vx, vy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // frozen_embarrassed: tiny trembling dots, heavy blush lines, wavy cringe mouth, huge sweat drop!
    if (blink) {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 18, eyeY);
      ctx.lineTo(lx + 18, eyeY);
      ctx.moveTo(rx - 18, eyeY);
      ctx.lineTo(rx + 18, eyeY);
      ctx.stroke();
    } else {
      for (const ex of [lx, rx]) {
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(ex, eyeY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(ex + (tremblePhase ? 3 : -3), eyeY + 8, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Embarrassed blush marks
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 5;
    for (const bx of [cx - 58, cx + 42]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(bx + i * 8, cy + 14);
        ctx.lineTo(bx + i * 8 - 4, cy + 32);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 48);
    ctx.quadraticCurveTo(cx - 12, cy + 38, cx, cy + 50);
    ctx.quadraticCurveTo(cx + 12, cy + 62, cx + 28, cy + 44);
    ctx.stroke();

    // Giant cartoon sweat drop on side of head!
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + 80, cy - 58);
    ctx.quadraticCurveTo(cx + 108, cy - 12, cx + 80, cy + 4);
    ctx.quadraticCurveTo(cx + 52, cy - 12, cx + 80, cy - 58);
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  headCache.set(key, tex);
  return tex;
}

function getPedroHeadTex(expr: PedroExpr, blink: boolean): THREE.CanvasTexture {
  const key = `ph_${expr}_${blink}`;
  const hit = headCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  const cx = 160;
  const cy = 178;
  const R = 102;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const g = ctx.createRadialGradient(cx - 20, cy - 26, 16, cx, cy, R);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.75, '#fff9f2');
  g.addColorStop(1, '#e8d4c0');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.stroke();

  // Neat casual hair
  ctx.fillStyle = '#1f1916';
  ctx.beginPath();
  ctx.arc(cx, cy - 10, R - 4, Math.PI * 1.05, Math.PI * 1.95);
  ctx.quadraticCurveTo(cx, cy - 52, cx - R + 6, cy - 10);
  ctx.fill();

  const eyeY = cy - 6;
  const lx = cx - 34;
  const rx = cx + 34;
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 8;

  if (expr === 'cracking_up' || expr === 'rofl') {
    // Tight laughing arcs + cartoon tears of joy!
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 8, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    // Cartoon tears spraying from eyes!
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(lx - 32, eyeY + 12, 16, 8, -0.45, 0, Math.PI * 2);
    ctx.ellipse(rx + 32, eyeY + 12, 16, 8, 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 46, 44, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 30, cy + 20, 60, 14);
  } else if (expr === 'smirk' || expr === 'cover_laugh') {
    // Side-eye mischievous grin!
    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(ex + 6, eyeY, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 44);
    ctx.quadraticCurveTo(cx + 16, cy + 56, cx + 38, cy + 28);
    ctx.stroke();
  } else {
    if (blink) {
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.moveTo(ex - 14, eyeY);
        ctx.lineTo(ex + 14, eyeY);
        ctx.stroke();
      }
    } else {
      for (const ex of [lx, rx]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.arc(cx, cy + 36, 20, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  headCache.set(key, tex);
  return tex;
}

function armAngles(pose: ArmPose, side: -1 | 1, frame: number, seed: number): { s: number; e: number } {
  const w = Math.sin(frame * 0.35 + seed) * 0.16;
  switch (pose) {
    case 'flex':
      return { s: side * 1.95, e: side * 1.15 };
    case 'point':
      return { s: side * 1.38, e: side * 0.08 };
    case 'hold_rod':
      return { s: side * 1.05, e: -side * 0.35 };
    case 'cast_high':
      return { s: side * 2.55, e: side * 0.2 };
    case 'yank_hard':
      return { s: side * (1.75 + Math.sin(frame * 0.9) * 0.22), e: -side * 0.55 };
    case 'spin_hold':
      return { s: side * (1.6 + Math.sin(frame * 0.8) * 0.4), e: side * 0.3 };
    case 'cover_mouth':
      return { s: side * 1.65, e: side * 1.4 };
    case 'laugh_belly':
      return { s: side * 0.72 + w, e: -side * 1.12 };
    case 'frozen_up':
      return { s: side * 2.25, e: side * 0.12 };
    case 'down':
    default:
      return { s: side * 0.26, e: -side * 0.12 };
  }
}

export const SlapstickPerson: React.FC<{
  who: 'pedro' | 'kulas';
  kulasOutfit?: 'kulas_pants' | 'kulas_pulled_up' | 'kulas_boxers';
  kulasExpr?: KulasExpr;
  pedroExpr?: PedroExpr;
  position: [number, number, number];
  camPos: [number, number, number];
  scale?: number;
  leftArm?: ArmPose;
  rightArm?: ArmPose;
  squash?: number;
  tiltZ?: number;
  spinY?: number;
  sitting?: boolean;
  rofl?: boolean;
  seed?: number;
}> = ({
  who,
  kulasOutfit = 'kulas_pants',
  kulasExpr = 'arrogant_smirk',
  pedroExpr = 'calm',
  position,
  camPos,
  scale = 1,
  leftArm = 'down',
  rightArm = 'down',
  squash = 0,
  tiltZ = 0,
  spinY = 0,
  sitting = false,
  rofl = false,
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  const torsoTex = useMemo(() => getTorsoTex(who === 'pedro' ? 'pedro' : kulasOutfit), [who, kulasOutfit]);
  const blink = isNaturalBlink(frame, seed);
  const tremble = Math.floor(frame / 2) % 2;

  const headTex = useMemo(
    () => (who === 'pedro' ? getPedroHeadTex(pedroExpr, blink) : getKulasHeadTex(kulasExpr, blink, tremble)),
    [who, pedroExpr, kulasExpr, blink, tremble]
  );

  const yaw = Math.atan2(camPos[0] - position[0], camPos[2] - position[2]) + spinY;
  const breath = naturalBreath(frame, seed) * 0.022;
  const { sx, sy } = squashStretch(squash + breath * 0.5);

  const lA = armAngles(leftArm, -1, frame, seed);
  const rA = armAngles(rightArm, 1, frame, seed);

  const roflRotZ = rofl ? 1.35 + Math.sin(frame * 0.7) * 0.25 : 0;
  const baseY = rofl ? 0.35 : sitting ? -0.32 : 0;

  return (
    <group position={[position[0], position[1] + baseY, position[2]]} scale={[scale * sx, scale * sy, scale]}>
      <mesh position={[0, 0.018 - baseY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.25, 0.9]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0.55} depthWrite={false} />
      </mesh>

      <group rotation={[0, yaw, tiltZ + roflRotZ]}>
        {/* Legs attached cleanly inside torso bottom */}
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 0.115, 0.84, -0.01]}
            rotation={[sitting ? -1.15 : rofl ? side * 0.65 * Math.sin(frame * 0.7) : 0, 0, side * 0.08]}
          >
            <mesh position={[0, -0.42, 0]}>
              <cylinderGeometry args={[0.028, 0.028, 0.84, 8]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
            <mesh position={[side * 0.05, -0.84, 0.03]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.026, 0.08, 4, 6]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* Torso */}
        <mesh position={[0, 1.06 + breath, 0]}>
          <planeGeometry args={[0.74, 0.92]} />
          <meshBasicMaterial map={torsoTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

        {/* Arms cleanly attached to torso shoulders */}
        {[
          { side: -1 as const, ang: lA },
          { side: 1 as const, ang: rA },
        ].map(({ side, ang }) => (
          <group key={side} position={[side * 0.165, 1.24 + breath, 0.01]} rotation={[0, 0, ang.s]}>
            <mesh position={[0, -0.21, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.42, 8]} />
              <meshBasicMaterial color={INK} toneMapped={false} />
            </mesh>
            <group position={[0, -0.42, 0]} rotation={[0, 0, ang.e]}>
              <mesh position={[0, -0.14, 0]}>
                <cylinderGeometry args={[0.022, 0.022, 0.28, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
              <mesh position={[0, -0.28, 0]}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color={INK} toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Oversized Expressive Head */}
        <mesh position={[0, 1.78 + breath * 1.3, 0.03]}>
          <planeGeometry args={[1.04, 1.04]} />
          <meshBasicMaterial map={headTex} alphaTest={0.35} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

// Giant Cheeky Orange Cartoon Fish wearing Kulas's Brown Pants & giving THUMBS-UP!
const fishTexCache: { tex?: THREE.CanvasTexture } = {};
function getFishWithPantsTex(): THREE.CanvasTexture {
  if (fishTexCache.tex) return fishTexCache.tex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Orange tail fin peeking below pants
  ctx.fillStyle = '#fb923c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(216, 404);
  ctx.lineTo(148, 488);
  ctx.lineTo(256, 456);
  ctx.lineTo(364, 488);
  ctx.lineTo(296, 404);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plump bright orange fish body!
  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.ellipse(256, 200, 142, 136, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dorsal fin
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(196, 76);
  ctx.quadraticCurveTo(256, 12, 316, 78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // KULAS'S BROWN PANTS worn comically on lower half of fish!
  ctx.fillStyle = '#7c4a24';
  ctx.beginPath();
  ctx.moveTo(126, 250);
  ctx.lineTo(386, 250);
  ctx.lineTo(364, 434);
  ctx.lineTo(286, 434);
  ctx.lineTo(256, 336);
  ctx.lineTo(226, 434);
  ctx.lineTo(148, 434);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Leather belt + bright gold buckle!
  ctx.fillStyle = '#3b2010';
  ctx.fillRect(126, 248, 260, 26);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.strokeRect(228, 250, 56, 22);

  // Huge cheeky cartoon eyes
  for (const ex of [200, 304]) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(ex, 142, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(ex - 8, 142, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 12, 136, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Smug raised eyebrow + giant taunting grin!
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(164, 96);
  ctx.lineTo(228, 108);
  ctx.moveTo(272, 96);
  ctx.lineTo(338, 82);
  ctx.stroke();

  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.moveTo(188, 198);
  ctx.quadraticCurveTo(256, 252, 336, 186);
  ctx.quadraticCurveTo(260, 210, 188, 198);
  ctx.fill();
  ctx.stroke();

  // Giant cheeky THUMBS-UP fin on left side!
  ctx.fillStyle = '#fdba74';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(42, 152, 68, 56, 18);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(62, 104, 34, 62, 14); // Big thumb pointing straight UP!
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  fishTexCache.tex = tex;
  return tex;
}

export const CheekyFishWithPants: React.FC<{
  position: [number, number, number];
  camPos: [number, number, number];
  scale?: number;
  wobble?: number;
}> = ({ position, camPos, scale = 1, wobble = 0 }) => {
  const tex = useMemo(() => getFishWithPantsTex(), []);
  const yaw = Math.atan2(camPos[0] - position[0], camPos[2] - position[2]);
  return (
    <group position={position} rotation={[0, yaw, wobble]} scale={[scale, scale, scale]}>
      <mesh>
        <planeGeometry args={[2.1, 2.1]} />
        <meshBasicMaterial map={tex} alphaTest={0.3} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
};
