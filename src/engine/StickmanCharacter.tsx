// StickmanCharacter: High-DPI (512x768) deterministic vector-ink 2D character system
// integrated into cel-shaded 3D Three.js worlds via Y-billboarded plane with multi-view pose switching.
// Features: deep indigo-plum ink (#181527), 2.8-3.2 head heights, 4 views (never paper-thin!),
// analytic TwoBoneIK curved limbs, 23 expressions, 5-finger hands, sculpted hair & aging,
// X-ray cartoon skeleton flash, flames, smoke curls, ranger uniform, coworkers, and cartoon Bear!

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { ExpressionName, FaceParams, resolveFacialParams } from './FacialExpressionController';
import { CharacterPoseState, CharacterView, HandStyle, POSE_PRESETS, PoseName } from './CharacterPoseController';
import { solveTwoBoneIK2D, Vec2 } from './TwoBoneIK';
import { ContactShadow } from './ToonEnvironment';
import { isNaturalBlink, lerp, naturalBreath, squashStretch } from './motionMath';

export const CHAR_INK = '#181527';

export type CharacterArchetype = 'roy_ranger' | 'coworker_a' | 'coworker_b' | 'coworker_c' | 'bear' | 'marites' | 'nestor' | 'marco' | 'bert' | 'tatay' | 'guard' | 'sailor' | 'admiral' | 'king' | 'townsfolk' | 'inventor';

export type HandPropKind =
  | 'none'
  | 'bucket'
  | 'binoculars'
  | 'branch'
  | 'wet_towel'
  | 'fishing_rod'
  | 'trout'
  | 'coffee_mug'
  | 'lantern'
  | 'slipper_8'
  | 'glass_water'
  | 'pillow'
  | 'paper_fan';

/** Which hand(s) grip a held prop. See StickmanCharacterProps.heldProp. */
export type GripHand = 'left' | 'right' | 'both';

export interface DrawCharacterOptions {
  frame: number;
  seed?: number;
  /**
   * Per-character phase offset (any number; use the character's index in a
   * crowd, e.g. phase={i}). Shifts blink period/offset, breathing and facial
   * micro-motion so characters sharing a seed/archetype do not move in sync.
   * Additive with seed; omit for legacy behaviour.
   */
  phase?: number;
  /**
   * Hand(s) gripping a held prop: the flat cartoon hand is suppressed on that
   * side and StickmanCharacter draws 3D wrap-around grip fingers over the
   * prop instead. The pose's hand target for that side IS the grip point.
   */
  gripHand?: GripHand;
  archetype: CharacterArchetype;
  view?: CharacterView;
  flip?: 1 | -1;
  pose?: PoseName | CharacterPoseState;
  expression?: ExpressionName | FaceParams;
  pupilTarget?: [number, number];
  talkAmount?: number;
  hairGrey?: number; // 0 dark brown -> 1 grey
  hairElectrified?: number; // 0 normal -> 1 spiky static shock
  hatOn?: boolean;
  hatSmoke?: number; // 0..1 curling smoke puffs
  hatTilt?: number;
  eyebrowsMissing?: boolean;
  sootAmount?: number; // 0..1 smudge on face/shirt
  cartoonFlame?: number; // 0..1 flickering cartoon flame on hair
  missingRightShoe?: boolean;
  skeletonFlash?: number; // 0..1 classic X-ray skeleton flash
  squash?: number; // volume-preserving stretch/squash
  leftHandProp?: HandPropKind;
  rightHandProp?: HandPropKind;
  breathAmp?: number;
  halo?: boolean;
  angerVein?: number;
  hideLegs?: boolean; // clean in-bed framing behind blanket!
  headwear?: 'none' | 'party' | 'cap' | 'crown' | 'sailor_cap'; // birthday cone / guard cap drawn on canvas head
  mustache?: boolean; // grey mustache (tatay) drawn over mouth line
}

function mixHex(a: string, b: string, t: number): string {
  const x = Math.max(0, Math.min(1, t));
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp((pa >> 16) & 255, (pb >> 16) & 255, x));
  const g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, x));
  const bl = Math.round(lerp(pa & 255, pb & 255, x));
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

/**
 * THE hand fill for every pose (flat open/point/fist/grip + 3D grip
 * fingers): skinShade warmed toward tan. Face skin is near-white on most
 * archetypes, so hands filled with it read as white slabs on a label and
 * white-vs-black against the ink-outlined fist; this tone is unmistakably
 * skin at proof size while staying in the character's palette family.
 */
function handSkinColor(pal: { skinShade: string }): string {
  // 0.55 toward a saturated tan: at 0.38 the pale archetypes (marites,
  // inventor) rendered cream/WHITE finger stacks against the tube label,
  // while darker archetypes read tan — same rig, two colours. This mix
  // lands every archetype in the same unmistakable tan family.
  return mixHex(pal.skinShade, '#cd854e', 0.55);
}

function getArchetypePalette(a: CharacterArchetype, hairGrey = 0) {
  if (a === 'coworker_a') {
    return { skin: '#fff9f2', skinShade: '#dfd0c2', hair: '#5b3924', shirt: '#bfa074', pants: '#365840', hat: '#7d6c4d', shoe: '#2c221d', badge: '#f4c542' };
  }
  if (a === 'coworker_b') {
    return { skin: '#f5ddc4', skinShade: '#cfa987', hair: '#251f22', shirt: '#b6976c', pants: '#32503a', hat: '#736347', shoe: '#29201c', badge: '#f4c542' };
  }
  if (a === 'coworker_c') {
    return { skin: '#fff7ee', skinShade: '#dbc6b3', hair: '#9e532b', shirt: '#c9aa7c', pants: '#3e6246', hat: '#8a7652', shoe: '#30241e', badge: '#f4c542' };
  }
  if (a === 'bear') {
    return { skin: '#744b30', skinShade: '#52321e', hair: '#643d24', shirt: '#85583a', pants: '#684128', hat: '#744b30', shoe: '#382215', badge: '#d8a878' };
  }
  if (a === 'marites') {
    return { skin: '#fff7f0', skinShade: '#e5d0c0', hair: '#201822', shirt: '#e66c84', pants: '#663858', hat: '#e66c84', shoe: '#eab308', badge: '#fde047' };
  }
  if (a === 'nestor') {
    return { skin: '#fff5ec', skinShade: '#dfcab8', hair: '#221c22', shirt: '#4990aa', pants: '#2c3d59', hat: '#4990aa', shoe: '#334155', badge: '#bae6fd' };
  }
  if (a === 'marco') {
    return { skin: '#fff7ee', skinShade: '#e3cdb4', hair: '#241a20', shirt: '#f2a93b', pants: '#2f4b7c', hat: '#e2543e', shoe: '#33241c', badge: '#ffe135' };
  }
  if (a === 'bert') {
    return { skin: '#f7e3c8', skinShade: '#d9b48c', hair: '#171216', shirt: '#c63d3d', pants: '#33393f', hat: '#c63d3d', shoe: '#241d1a', badge: '#ffd9d9' };
  }
  if (a === 'tatay') {
    return { skin: '#f3d9bd', skinShade: '#d3ab84', hair: mixHex('#4a4038', '#c9ccd1', Math.max(0.75, hairGrey)), shirt: '#f4efe4', pants: '#6b5138', hat: '#8d7850', shoe: '#4a3826', badge: '#d8c9a3' };
  }
  if (a === 'guard') {
    return { skin: '#f5ddc4', skinShade: '#cfa987', hair: '#1c171b', shirt: '#27436e', pants: '#1d2c47', hat: '#1d2c47', shoe: '#17130f', badge: '#f4c542' };
  }
  if (a === 'sailor') {
    return { skin: '#fff7ee', skinShade: '#e3cdb4', hair: '#3a2a1c', shirt: '#31517d', pants: '#24344d', hat: '#f2ead8', shoe: '#2a201b', badge: '#f4c542' };
  }
  if (a === 'admiral') {
    return { skin: '#f7e3c8', skinShade: '#d9b48c', hair: '#4a4038', shirt: '#1e3a5f', pants: '#16283f', hat: '#16283f', shoe: '#17130f', badge: '#f4c542' };
  }
  if (a === 'king') {
    return { skin: '#fff5ec', skinShade: '#dfcab8', hair: '#6b4a26', shirt: '#7a1f2b', pants: '#4a1420', hat: '#f4c542', shoe: '#33241c', badge: '#ffe135' };
  }
  if (a === 'inventor') {
    return { skin: '#fff7ee', skinShade: '#e3cdb4', hair: mixHex('#3a2a1c', '#c9ccd1', hairGrey), shirt: '#f6f1e3', pants: '#3c4a63', hat: '#8d7850', shoe: '#2a201b', badge: '#c0392b' };
  }
  if (a === 'townsfolk') {
    return { skin: '#fff9f2', skinShade: '#dfd0c2', hair: '#54382a', shirt: '#8a6d4b', pants: '#4c4238', hat: '#6d5a40', shoe: '#2c221d', badge: '#d8c9a3' };
  }
  // roy_ranger
  return {
    skin: '#fffaf4',
    skinShade: '#dfd3c7',
    hair: mixHex('#38231b', '#8d9299', hairGrey),
    shirt: '#ccb082',
    pants: '#345e3f',
    hat: '#8d7850',
    shoe: '#2a201b',
    badge: '#facc15',
  };
}

function drawCurvedLimb(
  ctx: CanvasRenderingContext2D,
  root: Vec2,
  mid: Vec2,
  end: Vec2,
  width: number,
  color = CHAR_INK,
  highlight?: string
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.quadraticCurveTo(mid.x, mid.y, end.x, end.y);
  ctx.stroke();
  if (highlight) {
    ctx.strokeStyle = highlight;
    ctx.lineWidth = width * 0.28;
    ctx.beginPath();
    ctx.moveTo(root.x - 1.5, root.y - 1.5);
    ctx.quadraticCurveTo(mid.x - 1.5, mid.y - 1.5, end.x - 1.5, end.y - 1.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCartoonHand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  style: HandStyle,
  side: 1 | -1,
  skinColor: string,
  inkColor = CHAR_INK,
  angle = 0
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Hands render ~30px wide in proof stills: draw them oversized/chunky so
  // fingers survive downscaling instead of collapsing into a target blob.
  ctx.scale(1.24, 1.24);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.fillStyle = skinColor;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 5.5;

  if (style === 'thumbs_up') {
    // Fist palm
    ctx.beginPath();
    ctx.roundRect(-16, -12, 32, 28, 12);
    ctx.fill();
    ctx.stroke();
    // Prominent comic thumb pointing up!
    ctx.beginPath();
    ctx.roundRect(-7 * side - 8, -38, 16, 30, 8);
    ctx.fill();
    ctx.stroke();
    // Finger curl lines
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-8, -2); ctx.lineTo(8, -2);
    ctx.moveTo(-8, 6); ctx.lineTo(8, 6);
    ctx.stroke();
  } else if (style === 'open' || style === 'wave') {
    // Open hand: chunky mitten — four fat finger capsules merged into one
    // silhouette, separated by ink grooves drawn ON TOP (gaps between skin
    // capsules vanish at proof size; grooves do not). Prominent side thumb.
    // (Concentric ink/skin circles read as a target/eye — do not regress.)
    const fingers: Array<[number, number, number]> = [
      // [baseX, length, fanAngle]
      [-15, 24, -0.30], [-5, 30, -0.10], [5, 28, 0.11], [14.5, 21, 0.33],
    ];
    const drawFinger = (fx: number, len: number, fan: number, w: number, col: string) => {
      ctx.save();
      ctx.translate(fx, -6);
      ctx.rotate(fan);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(-w / 2, -len, w, len + 10, w / 2); ctx.fill();
      ctx.restore();
    };
    // Thumb, angled out on the inner side, fat enough to read at 30px
    const drawThumb = (w: number, col: string) => {
      ctx.save();
      ctx.translate(-15 * side, 5);
      ctx.rotate(0.82 * side);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.roundRect(-w / 2, -22, w, 28, w / 2); ctx.fill();
      ctx.restore();
    };
    // First pass: ink silhouettes (fingers + thumb + palm), fat outline
    for (const [fx, len, fan] of fingers) drawFinger(fx, len + 4, fan, 16, inkColor);
    drawThumb(16.5, inkColor);
    ctx.fillStyle = inkColor;
    ctx.beginPath(); ctx.roundRect(-18, -11, 36, 31, 13); ctx.fill();
    // Second pass: skin fill, leaving a thick ink rim
    for (const [fx, len, fan] of fingers) drawFinger(fx, len, fan, 12, skinColor);
    drawThumb(12.5, skinColor);
    ctx.fillStyle = skinColor;
    ctx.beginPath(); ctx.roundRect(-15.5, -8.5, 31, 27, 11); ctx.fill();
    // Ink grooves between fingers, from the fingertip valleys down the palm
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3.0;
    for (const gx of [-10, 0, 9.8]) {
      ctx.beginPath();
      ctx.moveTo(gx, -24);
      ctx.quadraticCurveTo(gx * 0.92, -14, gx * 0.85, -4);
      ctx.stroke();
    }
    // Thumb separation groove
    ctx.beginPath();
    ctx.moveTo(-11 * side, -2);
    ctx.quadraticCurveTo(-14 * side, 5, -12 * side, 12);
    ctx.stroke();
  } else if (style === 'point') {
    // Knuckle block (never a circle) + one fat pointing finger
    ctx.beginPath();
    ctx.roundRect(-16, -8, 32, 26, 12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-7, -38, 14, 34, 7);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-9, 2); ctx.lineTo(-9, 12);
    ctx.moveTo(9, 2); ctx.lineTo(9, 12);
    ctx.stroke();
  } else {
    // Curled fist / grip / clutch: wide knuckle block, four fat curled
    // finger bumps along the top, thick segment grooves, thumb across the
    // front. Reads as a fist at 30px; no circles/arcs anywhere.
    ctx.beginPath();
    ctx.roundRect(-18, -13, 36, 31, 13);
    ctx.fill();
    ctx.stroke();
    // Curled finger bumps
    for (const fx of [-13.5, -4.5, 4.5, 13.5]) {
      ctx.beginPath();
      ctx.roundRect(fx - 5.5, -19, 11, 15, 5.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (const fx of [-9, 0, 9]) {
      ctx.moveTo(fx, -16); ctx.quadraticCurveTo(fx + 1.5 * side, -6, fx, 2);
    }
    ctx.stroke();
    // Thumb capsule across the front, fat with its own ink outline
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(side > 0 ? -19 : 2, 3, 17, 12, 6);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHandProp(ctx: CanvasRenderingContext2D, kind: HandPropKind, x: number, y: number, side: 1 | -1, frame: number) {
  if (kind === 'none') return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 7;

  if (kind === 'bucket') {
    // Sloshing galvanized metal water bucket suspended directly from hand!
    const swing = Math.sin(frame * 0.16) * 0.08;
    ctx.rotate(swing);
    // Bail handle
    ctx.beginPath();
    ctx.arc(0, 26, 26, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    // Bucket body (trapezoid)
    const g = ctx.createLinearGradient(-28, 30, 28, 30);
    g.addColorStop(0, '#94a3b8');
    g.addColorStop(0.35, '#e2e8f0');
    g.addColorStop(1, '#64748b');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-29, 26); ctx.lineTo(29, 26);
    ctx.lineTo(22, 84); ctx.lineTo(-22, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Water top meniscus sloshing!
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(0, 27, 25, 7, swing * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rim highlight + rivet bands
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-24, 52); ctx.lineTo(24, 52); ctx.stroke();
    // Tiny water splash drop
    ctx.fillStyle = '#7dd3fc';
    const dy = (frame * 1.8) % 18;
    ctx.beginPath(); ctx.arc(14, 22 - dy * 0.5, 4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'binoculars') {
    ctx.fillStyle = '#262938';
    ctx.beginPath();
    ctx.roundRect(-24, -14, 20, 28, 6);
    ctx.roundRect(4, -14, 20, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-14, 0, 6.5, 0, Math.PI * 2);
    ctx.arc(14, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'branch') {
    ctx.rotate(side * -0.45);
    ctx.fillStyle = '#6b4226';
    ctx.beginPath();
    ctx.roundRect(-10, -135, 18, 165, 8);
    ctx.fill();
    ctx.stroke();
    // Fork twig
    ctx.beginPath();
    ctx.roundRect(2, -92, 46, 12, 6);
    ctx.fill();
    ctx.stroke();
    // Green leaves
    ctx.fillStyle = '#4d9b47';
    ctx.beginPath(); ctx.ellipse(48, -94, 18, 11, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-10, -135, 16, 10, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (kind === 'wet_towel') {
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.roundRect(-26, -10, 52, 26, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(-12, 24, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10, 32, 4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'fishing_rod') {
    ctx.rotate(-0.62);
    ctx.strokeStyle = '#5b3a22';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-12, 20); ctx.lineTo(14, -220); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(14, -6, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Curved fishing line drooping down
    ctx.strokeStyle = 'rgba(240,249,255,0.92)';
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(14, -220); ctx.quadraticCurveTo(95, -135, 128, 70); ctx.stroke();
  } else if (kind === 'trout') {
    ctx.rotate(Math.sin(frame * 0.25) * 0.22);
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.ellipse(0, 26, 17, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath(); ctx.ellipse(0, 26, 6, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(0, -10); ctx.lineTo(-16, -24); ctx.lineTo(16, -24); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-6, 48, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CHAR_INK; ctx.beginPath(); ctx.arc(-6, 49, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'coffee_mug') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.roundRect(-14, -18, 28, 30, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.ellipse(0, -14, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'slipper_8') {
    // Expensive golden designer size-8 tsinelas held straight up!
    ctx.rotate(side * -0.18);
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.ellipse(-18, -32, 22, 34, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.beginPath(); ctx.moveTo(-36, -34); ctx.quadraticCurveTo(-18, -54, 0, -34); ctx.lineTo(-4, -22); ctx.quadraticCurveTo(-18, -36, -32, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.ellipse(18, -28, 22, 34, 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(18, -50, 36, -30); ctx.lineTo(32, -18); ctx.quadraticCurveTo(18, -32, 4, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f766e';
    ctx.beginPath(); ctx.roundRect(-24, -4, 48, 22, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SZ 8', 0, 12);
  } else if (kind === 'glass_water') {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.88)';
    ctx.beginPath(); ctx.moveTo(-16, -24); ctx.lineTo(16, -24); ctx.lineTo(12, 22); ctx.lineTo(-12, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(14, -4); ctx.lineTo(11, 20); ctx.lineTo(-11, 20); ctx.closePath(); ctx.fill();
  } else if (kind === 'pillow') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.roundRect(-72, -46, 144, 92, 34); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-42, -16); ctx.quadraticCurveTo(0, -4, 42, -16); ctx.stroke();
  } else if (kind === 'paper_fan') {
    ctx.rotate(Math.sin(frame * 0.65) * 0.42);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.arc(0, 12, 46, Math.PI * 1.15, Math.PI * 1.85); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#92400e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(-22, -26); ctx.moveTo(0, 12); ctx.lineTo(0, -32); ctx.moveTo(0, 12); ctx.lineTo(22, -26); ctx.stroke();
  }
  ctx.restore();
}

function drawShoe(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, side: 1 | -1, toeLift = 0, bare = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-toeLift * 0.25 * side);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 7;
  if (bare) {
    ctx.fillStyle = '#f8d7c4';
    ctx.beginPath();
    ctx.ellipse(side * 12, -2, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Bandaged funny stubby big toe area!
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(side * 14 - 8, -10, 16, 15);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(side * 14 - 4, -2); ctx.lineTo(side * 14 + 4, -2); ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(side > 0 ? -14 : -34, -15, 48, 22, [10, 14, 6, 6]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4b3b34';
    ctx.fillRect(side > 0 ? -8 : -28, -9, 14, 6);
  }
  ctx.restore();
}

function drawFlame(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, frame: number) {
  if (scale <= 0.02) return;
  const w1 = Math.sin(frame * 0.55) * 8;
  const w2 = Math.cos(frame * 0.7) * 6;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Outer orange flame
  ctx.fillStyle = '#f97316';
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.bezierCurveTo(-48, -32, -22 + w1, -68, w2, -96);
  ctx.bezierCurveTo(28 + w2, -62, 46, -28, 36, 0);
  ctx.quadraticCurveTo(0, 14, -36, 0);
  ctx.fill();
  ctx.stroke();
  // Inner yellow core
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(-18, -2);
  ctx.bezierCurveTo(-24, -26, -8 + w2 * 0.5, -46, w1 * 0.4, -64);
  ctx.bezierCurveTo(14, -44, 24, -24, 18, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSmokePuffs(ctx: CanvasRenderingContext2D, cx: number, cy: number, amount: number, frame: number) {
  if (amount <= 0.02) return;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const p = ((frame * 0.028 + i * 0.25) % 1);
    const sx = cx + Math.sin(p * 7 + i * 2.1) * 28;
    const sy = cy - p * 125;
    const r = (14 + p * 28) * amount;
    ctx.fillStyle = `rgba(180, 186, 198, ${(1 - p) * 0.68 * amount})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHairBack(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, hairCol: string, electrified: number, archetype: CharacterArchetype) {
  if (archetype === 'bear') return;
  ctx.save();
  ctx.fillStyle = hairCol;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  if (archetype === 'marites') {
    // Clean shoulder-length flowing bob (stays above coral floral top & arms so props/hands stay 100% visible!)
    const puff = electrified > 0.2 ? 22 * electrified : 0;
    ctx.beginPath();
    // Bottom edge stays just below the chin (head bottom = cy + 0.96R): a
    // deeper bob merged with the dark open mouth into one trapezoid blob.
    ctx.moveTo(cx - R * 1.02 - puff * 0.2, cy - R * 0.25);
    ctx.bezierCurveTo(cx - R * 1.32 - puff, cy + R * 0.3, cx - R * 1.28 - puff, cy + R * 0.82, cx - R * 1.04, cy + R * 1.07);
    ctx.quadraticCurveTo(cx, cy + R * 0.97, cx + R * 1.04, cy + R * 1.07);
    ctx.bezierCurveTo(cx + R * 1.28 + puff, cy + R * 0.82, cx + R * 1.32 + puff, cy + R * 0.3, cx + R * 1.02 + puff * 0.2, cy - R * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (electrified > 0.15) {
    // Classic spiky electrocuted hair standing straight up!
    ctx.beginPath();
    const spikes = 9;
    ctx.moveTo(cx - R * 0.92, cy - R * 0.1);
    for (let i = 0; i < spikes; i++) {
      const a = Math.PI * 1.05 + (i / (spikes - 1)) * Math.PI * 0.9;
      const tip = R + 28 + (i % 2 === 0 ? 34 : 16) * electrified;
      ctx.lineTo(cx + Math.cos(a) * tip, cy + Math.sin(a) * tip - 12 * electrified);
      if (i < spikes - 1) {
        const aMid = Math.PI * 1.05 + ((i + 0.5) / (spikes - 1)) * Math.PI * 0.9;
        ctx.lineTo(cx + Math.cos(aMid) * (R * 0.95), cy + Math.sin(aMid) * (R * 0.95));
      }
    }
    ctx.lineTo(cx + R * 0.92, cy - R * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawHairFront(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  hairCol: string,
  view: CharacterView,
  archetype: CharacterArchetype,
  electrified: number
) {
  if (archetype === 'bear' || electrified > 0.55) return;
  ctx.save();
  ctx.fillStyle = hairCol;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 10.5;
  ctx.lineJoin = 'round';

  if (view === 'rear') {
    ctx.beginPath();
    ctx.arc(cx, cy - 8, R + 4, Math.PI * 0.92, Math.PI * 2.08);
    ctx.quadraticCurveTo(cx, cy + R * 0.35, cx - R * 0.92, cy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Multi-lock sculpted swoop inspired directly by STYLE_BIBLE.md!
  ctx.beginPath();
  if (view === 'side') {
    ctx.moveTo(cx - R * 0.96, cy + 10);
    ctx.quadraticCurveTo(cx - R * 1.05, cy - R * 0.85, cx, cy - R * 1.02);
    ctx.quadraticCurveTo(cx + R * 0.88, cy - R * 0.96, cx + R * 0.86, cy - R * 0.38);
    ctx.quadraticCurveTo(cx + R * 0.25, cy - R * 0.58, cx - R * 0.25, cy - R * 0.3);
    ctx.quadraticCurveTo(cx - R * 0.65, cy - R * 0.15, cx - R * 0.96, cy + 10);
  } else {
    const ox = view === 'three_quarter' ? 14 : 0;
    ctx.moveTo(cx - R * 0.97, cy - 8);
    ctx.bezierCurveTo(cx - R * 1.02, cy - R * 0.95, cx - R * 0.35 + ox, cy - R * 1.16, cx + ox, cy - R * 1.05);
    ctx.bezierCurveTo(cx + R * 0.65 + ox, cy - R * 1.08, cx + R * 1.04, cy - R * 0.72, cx + R * 0.97, cy - 6);
    ctx.quadraticCurveTo(cx + R * 0.68, cy - R * 0.45, cx + R * 0.3 + ox, cy - R * 0.54);
    // Cute bang swoop across forehead
    ctx.quadraticCurveTo(cx - R * 0.15 + ox, cy - R * 0.26, cx - R * 0.35, cy - R * 0.56);
    ctx.quadraticCurveTo(cx - R * 0.72, cy - R * 0.42, cx - R * 0.97, cy - 8);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle top highlight sheen arc
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx - 8, cy - 12, R * 0.76, Math.PI * 1.18, Math.PI * 1.65);
  ctx.stroke();
  ctx.restore();
}

function drawRangerHat(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, hatCol: string, tilt = 0) {
  ctx.save();
  ctx.translate(cx, cy - R * 0.76);
  ctx.rotate(tilt);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  // Brim
  ctx.fillStyle = hatCol;
  ctx.beginPath();
  ctx.ellipse(0, 12, R * 1.38, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Classic campaign crown (tapered dome with center pinch crease)
  ctx.beginPath();
  ctx.moveTo(-R * 0.72, 10);
  ctx.quadraticCurveTo(-R * 0.62, -62, -16, -68);
  ctx.quadraticCurveTo(0, -56, 16, -68);
  ctx.quadraticCurveTo(R * 0.62, -62, R * 0.72, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Dark ranger hatband ribbon
  ctx.fillStyle = '#254a32';
  ctx.beginPath();
  ctx.roundRect(-R * 0.7, -4, R * 1.4, 18, 6);
  ctx.fill();
  ctx.stroke();
  // Subtle brim shade
  ctx.strokeStyle = 'rgba(255,245,215,0.34)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-R * 0.9, 6); ctx.quadraticCurveTo(0, -2, R * 0.5, 5);
  ctx.stroke();
  ctx.restore();
}

function drawSkeletonCharacter(
  ctx: CanvasRenderingContext2D,
  hipCenter: Vec2,
  shoulderCenter: Vec2,
  headCenter: Vec2,
  R: number,
  armL: { root: Vec2; mid: Vec2; end: Vec2 },
  armR: { root: Vec2; mid: Vec2; end: Vec2 },
  legL: { root: Vec2; mid: Vec2; end: Vec2 },
  legR: { root: Vec2; mid: Vec2; end: Vec2 },
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  // Electric cobalt outer glow silhouette
  ctx.fillStyle = '#0c1328';
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(headCenter.x, headCenter.y, R + 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(shoulderCenter.x - 56, shoulderCenter.y - 12, 112, 178, 42); ctx.fill(); ctx.stroke();

  // Pure white cartoon X-ray bones with dark silhouette backing so they POP on bright flashes!
  const drawBone = (a: Vec2, b: Vec2, w: number) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0c1328';
    ctx.lineWidth = w + 10;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  drawBone(armL.root, armL.mid, 10); drawBone(armL.mid, armL.end, 9);
  drawBone(armR.root, armR.mid, 10); drawBone(armR.mid, armR.end, 9);
  drawBone(legL.root, legL.mid, 11); drawBone(legL.mid, legL.end, 10);
  drawBone(legR.root, legR.mid, 11); drawBone(legR.mid, legR.end, 10);

  // Spine + Ribcage!
  drawBone(shoulderCenter, hipCenter, 12);
  for (let i = 0; i < 4; i++) {
    const ry = shoulderCenter.y + 24 + i * 24;
    const rw = 38 - i * 4;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(shoulderCenter.x, ry, rw, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Pelvis
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.ellipse(hipCenter.x, hipCenter.y, 32, 14, 0, 0, Math.PI * 2); ctx.fill();

  // Glowing cartoon skull!
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(headCenter.x, headCenter.y - 6, R * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(headCenter.x - 28, headCenter.y + 24, 56, 36, 12); ctx.fill();
  ctx.fillStyle = '#0c1328';
  ctx.beginPath(); ctx.ellipse(headCenter.x - 22, headCenter.y - 4, 17, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(headCenter.x + 22, headCenter.y - 4, 17, 20, 0, 0, Math.PI * 2); ctx.fill();
  // Teeth zig
  ctx.strokeStyle = '#0c1328'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(headCenter.x - 16, headCenter.y + 42); ctx.lineTo(headCenter.x + 16, headCenter.y + 42);
  ctx.moveTo(headCenter.x - 8, headCenter.y + 34); ctx.lineTo(headCenter.x - 8, headCenter.y + 52);
  ctx.moveTo(headCenter.x + 8, headCenter.y + 34); ctx.lineTo(headCenter.x + 8, headCenter.y + 52);
  ctx.stroke();
  ctx.restore();
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  f: FaceParams,
  view: CharacterView,
  archetype: CharacterArchetype,
  frame: number,
  soot: number
) {
  if (view === 'rear') return;
  const shiftX = view === 'three_quarter' ? 20 : view === 'side' ? 46 : 0;
  const fx = cx + shiftX;
  const fy = cy + 6;
  const isBear = archetype === 'bear';

  // Soft cheek blushes
  if (f.blush > 0.05 && !isBear) {
    ctx.fillStyle = `rgba(244, 114, 132, ${0.42 * f.blush})`;
    if (view !== 'side') {
      ctx.beginPath(); ctx.ellipse(fx - 46, fy + 24, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(fx + 46 * (view === 'side' ? 0.5 : 1), fy + 24, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Cute soot smudge on face after lightning strike
  if (soot > 0.05) {
    ctx.fillStyle = `rgba(38, 34, 48, ${0.46 * soot})`;
    ctx.beginPath(); ctx.ellipse(fx - 38, fy + 38, 20, 9, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(fx + 42, fy + 16, 14, 8, 0.35, 0, Math.PI * 2); ctx.fill();
  }

  // Bear lighter snout oval behind nose & mouth
  if (isBear) {
    ctx.fillStyle = '#c49870';
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(fx + (view === 'side' ? 14 : 0), fy + 26, 38, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Eyes helper
  const drawSingleEye = (ex: number, ey: number, open: number, scaleW: number) => {
    const ew = (isBear ? 15 : 22) * scaleW;
    const eh = Math.max(4, (isBear ? 17 : 25) * open);
    ctx.save();
    ctx.translate(ex, ey);
    if (f.eyeSpiral > 0.55) {
      // Dazed spirals!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.arc(0, 0, ew, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 4.5; t += 0.28) {
        const rr = t * 1.45;
        const px = Math.cos(t + frame * 0.22) * rr;
        const py = Math.sin(t + frame * 0.22) * rr;
        if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (f.eyeArcStyle > 0.5) {
      // Laughing happy ^ ^ arc
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 6, ew * 0.85, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (f.eyeArcStyle < -0.5) {
      // Wincing > <
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      const s = ex < fx ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(-14 * s, -12); ctx.lineTo(12 * s, 0); ctx.lineTo(-14 * s, 12);
      ctx.stroke();
    } else if (open < 0.16) {
      // Closed blink
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-ew * 0.8, 0); ctx.quadraticCurveTo(0, 8, ew * 0.8, 0);
      ctx.stroke();
    } else {
      // Crisp reference-style white sclera + thick #181527 ring + tracked pupil + specular highlight!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, ew, eh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      const pr = (isBear ? 8.5 : 11.5) * f.pupilScale;
      const px = f.pupilX * (ew * 0.42);
      const py = f.pupilY * (eh * 0.35);
      ctx.fillStyle = CHAR_INK;
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(px - pr * 0.34, py - pr * 0.34, Math.max(2.6, pr * 0.32), 0, Math.PI * 2); ctx.fill();
      // Cheek compression lower eyelid
      if (f.cheekSquash > 0.1) {
        ctx.fillStyle = isBear ? '#744b30' : '#fffaf4';
        ctx.fillRect(-ew - 2, eh * (1 - f.cheekSquash * 0.7), ew * 2 + 4, eh + 4);
      }
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 0, ew, eh, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  };

  const eyeY = fy - 10;
  if (view === 'side') {
    drawSingleEye(fx + 10, eyeY, f.eyeOpenR, 0.82);
  } else {
    drawSingleEye(fx - 31, eyeY, f.eyeOpenL, view === 'three_quarter' ? 0.88 : 1);
    drawSingleEye(fx + 31, eyeY, f.eyeOpenR, 1);
  }

  // Eyebrows (with missing-eyebrow singe gag!)
  const drawBrow = (bx: number, by: number, rot: number, len: number) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    if ((f.eyebrowFade ?? 0) > 0.6) {
      // Faint cute black soot mark where brow got burned off!
      if ((f.browSoot ?? 0) > 0.1) {
        ctx.strokeStyle = `rgba(38, 34, 48, ${0.42 * (f.browSoot ?? 0)})`;
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(-len * 0.65, 0); ctx.lineTo(len * 0.65, 0); ctx.stroke();
      }
    } else {
      ctx.strokeStyle = CHAR_INK;
      ctx.lineWidth = isBear ? 7 : 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-len, 0); ctx.quadraticCurveTo(0, -4, len, 0);
      ctx.stroke();
    }
    ctx.restore();
  };
  if (view === 'side') {
    drawBrow(fx + 10, eyeY - 30 + f.browYR * 10, f.browRotR, 16);
  } else {
    drawBrow(fx - 31, eyeY - 32 + f.browYL * 10, f.browRotL, 19);
    drawBrow(fx + 31, eyeY - 32 + f.browYR * 10, f.browRotR, 19);
  }

  // Bear nose button
  if (isBear) {
    ctx.fillStyle = CHAR_INK;
    ctx.beginPath(); ctx.ellipse(fx + (view === 'side' ? 30 : 0), fy + 16, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(fx + (view === 'side' ? 27 : -4), fy + 13, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  // Mouth (detailed teeth + tongue + wave + skew!)
  const mx = fx + (view === 'side' ? 16 : 0) + f.mouthSkew * 7;
  const my = fy + (isBear ? 36 : 38);
  // Clamp so interpolated/custom FaceParams can never blow the mouth up
  // into a face-wide trapezoid (laugh presets sit at 1.05-1.24).
  const mw = (isBear ? 24 : 34) * Math.max(0.3, Math.min(1.12, f.mouthWidth));
  ctx.save();
  ctx.translate(mx, my);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (f.mouthOpen > 0.14) {
    const mh = 12 + Math.min(1, f.mouthOpen) * 30;
    ctx.fillStyle = '#4a1728';
    ctx.beginPath();
    if (f.mouthSmile >= -0.1) {
      // Rounded D-mouth: lifted corners, bulging cheeks, round bottom.
      // (The old flat top + straight slanted sides to a bottom point read
      // as a dark trapezoid at laugh scale — do not regress.)
      const lift = mh * 0.16 + f.mouthSmile * 5;
      ctx.moveTo(-mw, -lift);
      ctx.quadraticCurveTo(0, -mh * 0.34 - f.mouthSmile * 4, mw, -lift);
      ctx.bezierCurveTo(mw * 1.04, mh * 0.34, mw * 0.66, mh * 0.94, 0, mh * 0.94);
      ctx.bezierCurveTo(-mw * 0.66, mh * 0.94, -mw * 1.04, mh * 0.34, -mw, -lift);
    } else {
      ctx.ellipse(0, mh * 0.2, mw * 0.82, mh * 0.65, 0, 0, Math.PI * 2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (f.showTeeth > 0.2) {
      // Thick teeth band following the top edge, always readable
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-mw - 2, -mh * 0.42);
      ctx.lineTo(mw + 2, -mh * 0.42);
      ctx.lineTo(mw + 2, mh * 0.02);
      ctx.quadraticCurveTo(0, mh * 0.14, -mw - 2, mh * 0.02);
      ctx.closePath();
      ctx.fill();
    }
    if (f.showTongue > 0.2) {
      ctx.fillStyle = '#f47285';
      ctx.beginPath(); ctx.ellipse(0, mh * 0.86, mw * 0.58, mh * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.stroke();
  } else if (f.mouthWavy > 0.35) {
    ctx.beginPath();
    ctx.moveTo(-mw, 0);
    ctx.bezierCurveTo(-mw * 0.45, -9, -mw * 0.1, 10, 0, 0);
    ctx.bezierCurveTo(mw * 0.15, -10, mw * 0.5, 9, mw, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-mw, -f.mouthSmile * 5);
    ctx.quadraticCurveTo(0, f.mouthSmile * 22, mw, -f.mouthSmile * 5);
    ctx.stroke();
  }
  ctx.restore();

  // Cartoon tears (laughing / panic)
  if (f.tears > 0.25 && view !== 'side') {
    const ty = (frame * 2.1) % 20;
    ctx.fillStyle = '#7dd3fc';
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(fx - 54, eyeY + 8 + ty * 0.4, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(fx + 54, eyeY + 8 + ((ty + 8) % 20) * 0.4, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Sweat drop
  if (f.sweatDrop > 0.25) {
    const sy = (frame * 1.4) % 16;
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    const sx = fx + (view === 'side' ? -22 : 66);
    const dy = eyeY - 26 + sy;
    ctx.moveTo(sx, dy - 16);
    ctx.quadraticCurveTo(sx + 12, dy + 2, sx, dy + 10);
    ctx.quadraticCurveTo(sx - 12, dy + 2, sx, dy - 16);
    ctx.fill();
    ctx.stroke();
  }
}

/** Main deterministic renderer: draws one complete character into a 512x768 canvas context. */
export function drawCharacterToCanvas(ctx: CanvasRenderingContext2D, opts: DrawCharacterOptions): {
  leftHandCanvas: Vec2;
  rightHandCanvas: Vec2;
} {
  const W = 512;
  const H = 768;
  ctx.clearRect(0, 0, W, H);

  const frame = opts.frame;
  // phase unsyncs blink/breath/face micro-motion between same-seed characters
  const seed = (opts.seed ?? 1) + (opts.phase ?? 0) * 17.31;
  const gripL = opts.gripHand === 'left' || opts.gripHand === 'both';
  const gripR = opts.gripHand === 'right' || opts.gripHand === 'both';
  const view = opts.view ?? 'front';
  const flip = opts.flip ?? 1;
  const pose: CharacterPoseState = typeof opts.pose === 'string'
    ? POSE_PRESETS[opts.pose]
    : opts.pose ?? POSE_PRESETS.idle;
  const isBear = opts.archetype === 'bear';
  const pal = getArchetypePalette(opts.archetype, opts.hairGrey ?? 0);

  const breath = naturalBreath(frame, seed) * (opts.breathAmp ?? 1);
  const { sx, sy } = squashStretch(opts.squash ?? 0);
  const blink = isNaturalBlink(frame, seed);
  const face = resolveFacialParams(frame, seed, opts.expression ?? 'neutral', {
    blink,
    pupilTarget: opts.pupilTarget,
    eyebrowsMissing: opts.eyebrowsMissing,
    browSoot: opts.sootAmount ? Math.max(0.55, opts.sootAmount) : undefined,
    talkAmount: opts.talkAmount,
  });

  // Ground anchor at (256, 720) for squash/stretch preservation!
  ctx.save();
  ctx.translate(256, 720);
  ctx.scale(flip * sx, sy);
  ctx.translate(-256, -720);

  const shoulderY = 398 + pose.hipOffsetY + breath * 4;
  const hipY = 548 + pose.hipOffsetY + breath * 2;
  const hipCenter: Vec2 = { x: 256, y: hipY };
  const shoulderCenter: Vec2 = {
    x: 256 + Math.sin(pose.torsoLean) * 76,
    y: shoulderY,
  };
  const headR = isBear ? 88 : 96;
  const headCenter: Vec2 = {
    x: shoulderCenter.x + Math.sin(pose.torsoLean) * 58,
    y: shoulderCenter.y - 122 + pose.headOffsetY + breath * 3,
  };

  // --- TwoBoneIK Legs ---
  const hipSpread = view === 'side' ? 6 : view === 'three_quarter' ? 18 : 26;
  const hipL: Vec2 = { x: hipCenter.x - hipSpread, y: hipCenter.y };
  const hipR: Vec2 = { x: hipCenter.x + hipSpread, y: hipCenter.y };
  const footTargetL: Vec2 = { x: hipCenter.x + pose.leftFootTarget.x, y: hipCenter.y + pose.leftFootTarget.y };
  const footTargetR: Vec2 = { x: hipCenter.x + pose.rightFootTarget.x, y: hipCenter.y + pose.rightFootTarget.y };
  const legLen = isBear ? 84 : 88;
  const legIKL = solveTwoBoneIK2D(hipL, footTargetL, legLen, legLen, pose.legBendL);
  const legIKR = solveTwoBoneIK2D(hipR, footTargetR, legLen, legLen, pose.legBendR);

  // --- TwoBoneIK Arms ---
  const shSpread = view === 'side' ? 8 : isBear ? 58 : 48;
  const shL: Vec2 = { x: shoulderCenter.x - shSpread, y: shoulderCenter.y + 18 };
  const shR: Vec2 = { x: shoulderCenter.x + shSpread, y: shoulderCenter.y + 18 };
  const handTargetL: Vec2 = { x: shoulderCenter.x + pose.leftHandTarget.x, y: shoulderCenter.y + pose.leftHandTarget.y };
  const handTargetR: Vec2 = { x: shoulderCenter.x + pose.rightHandTarget.x, y: shoulderCenter.y + pose.rightHandTarget.y };
  const armLen = isBear ? 72 : 76;
  const armIKL = solveTwoBoneIK2D(shL, handTargetL, armLen, armLen, pose.armBendL);
  const armIKR = solveTwoBoneIK2D(shR, handTargetR, armLen, armLen, pose.armBendR);

  // Classic Cartoon X-Ray Skeleton Flash Override (2-3 frames per strike!)
  if ((opts.skeletonFlash ?? 0) > 0.25) {
    drawSkeletonCharacter(ctx, hipCenter, shoulderCenter, headCenter, headR, armIKL, armIKR, legIKL, legIKR, Math.min(1, opts.skeletonFlash ?? 0));
    ctx.restore();
    return { leftHandCanvas: armIKL.end, rightHandCanvas: armIKR.end };
  }

  // Back arm behind torso on side view
  if (view === 'side') {
    if (isBear) {
      drawCurvedLimb(ctx, armIKL.root, armIKL.mid, armIKL.end, 50, CHAR_INK);
      drawCurvedLimb(ctx, armIKL.root, armIKL.mid, armIKL.end, 34, pal.skinShade);
    } else {
      drawCurvedLimb(ctx, armIKL.root, armIKL.mid, armIKL.end, 16, CHAR_INK);
    }
    // Gripping hand: flat hand suppressed; 3D grip fingers wrap the prop.
    if (!gripL) {
      drawHandProp(ctx, opts.leftHandProp ?? 'none', armIKL.end.x, armIKL.end.y, -1, frame);
      drawCartoonHand(ctx, armIKL.end.x, armIKL.end.y, pose.leftHandStyle, -1, handSkinColor(pal));
    }
  }

  // Legs + Grounded Shoes (bear limbs get crisp #181527 outer ink!)
  if (!opts.hideLegs) {
    if (isBear) {
      drawCurvedLimb(ctx, legIKL.root, legIKL.mid, legIKL.end, 56, CHAR_INK);
      drawCurvedLimb(ctx, legIKL.root, legIKL.mid, legIKL.end, 38, pal.skinShade);
      drawShoe(ctx, legIKL.end.x, legIKL.end.y, pal.shoe, view === 'side' ? 1 : -1, 0, false);
      drawCurvedLimb(ctx, legIKR.root, legIKR.mid, legIKR.end, 56, CHAR_INK);
      drawCurvedLimb(ctx, legIKR.root, legIKR.mid, legIKR.end, 38, pal.skin);
      drawShoe(ctx, legIKR.end.x, legIKR.end.y, pal.shoe, 1, 0, false);
    } else {
      drawCurvedLimb(ctx, legIKL.root, legIKL.mid, legIKL.end, 17, CHAR_INK);
      drawShoe(ctx, legIKL.end.x, legIKL.end.y, pal.shoe, view === 'side' ? 1 : -1, 0, false);
      drawCurvedLimb(ctx, legIKR.root, legIKR.mid, legIKR.end, 17, CHAR_INK);
      drawShoe(ctx, legIKR.end.x, legIKR.end.y, pal.shoe, 1, 0, opts.missingRightShoe ?? false);
    }
  }

  // --- Rounded Tailored Torso (2.8–3.2 head heights, zero boxy rectangles!) ---
  ctx.save();
  ctx.translate(hipCenter.x, hipCenter.y);
  ctx.rotate(pose.torsoLean);
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 10.5;
  ctx.lineJoin = 'round';
  const tw = view === 'side' ? (isBear ? 68 : 42) : isBear ? 88 : 58;
  const th = isBear ? 190 : 176;

  const drawTorsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(-tw * 0.85, -th + 10);
    ctx.quadraticCurveTo(0, -th - 18, tw * 0.85, -th + 10);
    ctx.bezierCurveTo(tw * 1.15, -th * 0.55, tw * 1.12, -16, tw * 0.86, 12);
    ctx.quadraticCurveTo(0, 26, -tw * 0.86, 12);
    ctx.bezierCurveTo(-tw * 1.12, -16, -tw * 1.15, -th * 0.55, -tw * 0.85, -th + 10);
    ctx.closePath();
  };

  drawTorsoPath();
  ctx.fillStyle = pal.shirt;
  ctx.fill();
  ctx.save();
  drawTorsoPath();
  ctx.clip();

  if (isBear) {
    // Bear belly oval
    ctx.fillStyle = '#a87852';
    ctx.beginPath(); ctx.ellipse(view === 'side' ? 16 : 0, -th * 0.36, tw * 0.62, th * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  } else if (opts.archetype === 'marites') {
    // Floral coral-rose sleepwear / duster + cream lace collar!
    ctx.fillStyle = pal.pants;
    ctx.fillRect(-tw - 14, -44, (tw + 14) * 2, 82);
    // Tiny cute white-yellow polka floral dots on nightgown
    ctx.fillStyle = 'rgba(255, 240, 210, 0.72)';
    for (const [fx, fy] of [[-26, -124], [24, -108], [-12, -82], [32, -68], [-32, -64]]) {
      ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();
    }
    if (view !== 'rear') {
      const ox = view === 'three_quarter' ? 10 : 0;
      ctx.fillStyle = '#fff1f2';
      ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(ox, -th - 4, 28, 0, Math.PI); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(24, 21, 39, 0.14)';
    ctx.fillRect(tw * 0.25, -th - 10, tw, th + 40);
  } else if (opts.archetype === 'nestor') {
    // Plain teal home tee + plaid navy pajama pants!
    ctx.fillStyle = pal.pants;
    ctx.fillRect(-tw - 14, -48, (tw + 14) * 2, 86);
    ctx.strokeStyle = 'rgba(148, 197, 232, 0.26)'; ctx.lineWidth = 4;
    for (let px = -tw; px <= tw; px += 22) {
      ctx.beginPath(); ctx.moveTo(px, -48); ctx.lineTo(px, 38); ctx.stroke();
    }
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-tw - 14, -54, (tw + 14) * 2, 10);
    if (view !== 'rear') {
      const ox = view === 'three_quarter' ? 10 : 0;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath(); ctx.arc(ox, -th - 4, 22, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = 'rgba(24, 21, 39, 0.35)'; ctx.lineWidth = 4;
      ctx.strokeRect(14 + ox, -th + 54, 26, 22);
    }
    ctx.fillStyle = 'rgba(24, 21, 39, 0.15)';
    ctx.fillRect(tw * 0.25, -th - 10, tw, th + 40);
  } else if (opts.archetype === 'marco' || opts.archetype === 'bert' || opts.archetype === 'tatay') {
    // Plain restobar tee / white sando + trousers band
    ctx.fillStyle = pal.pants;
    ctx.fillRect(-tw - 14, -44, (tw + 14) * 2, 82);
    ctx.fillStyle = 'rgba(24,21,39,0.55)';
    ctx.fillRect(-tw - 14, -50, (tw + 14) * 2, 9);
    if (view !== 'rear') {
      const ox = view === 'three_quarter' ? 10 : 0;
      if (opts.archetype === 'tatay') {
        // Sando straps + neckline
        ctx.strokeStyle = 'rgba(120,100,70,0.6)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(ox, -th - 2, 30, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-tw * 0.72, -th + 6); ctx.lineTo(-tw * 0.72, -th + 44); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(tw * 0.72, -th + 6); ctx.lineTo(tw * 0.72, -th + 44); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(ox, -th - 4, 21, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = 'rgba(24,21,39,0.35)'; ctx.lineWidth = 4;
        ctx.strokeRect(12 + ox, -th + 52, 27, 24);
        if (opts.archetype === 'marco') {
          ctx.fillStyle = '#e2543e';
          ctx.beginPath(); ctx.arc(-24 + ox, -th + 64, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('B', -24 + ox, -th + 69);
        }
      }
    }
    ctx.fillStyle = 'rgba(24, 21, 39, 0.14)';
    ctx.fillRect(tw * 0.25, -th - 10, tw, th + 40);
  } else if (opts.archetype === 'inventor') {
    // Inventor: cream shirt, trousers band, red tie, pocket protector with pens
    ctx.fillStyle = pal.pants;
    ctx.fillRect(-tw - 14, -44, (tw + 14) * 2, 82);
    ctx.fillStyle = 'rgba(24,21,39,0.55)';
    ctx.fillRect(-tw - 14, -50, (tw + 14) * 2, 9);
    if (view !== 'rear') {
      const ox = view === 'three_quarter' ? 10 : 0;
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.moveTo(ox - 9, -th - 6); ctx.lineTo(ox + 9, -th - 6); ctx.lineTo(ox + 5, -th + 66); ctx.lineTo(ox, -th + 82); ctx.lineTo(ox - 5, -th + 66);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(24,21,39,0.35)'; ctx.lineWidth = 4;
      ctx.strokeRect(16 + ox, -th + 40, 30, 34);
      ctx.strokeStyle = '#27436e'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(24 + ox, -th + 40); ctx.lineTo(24 + ox, -th + 24); ctx.stroke();
      ctx.strokeStyle = '#c0392b';
      ctx.beginPath(); ctx.moveTo(36 + ox, -th + 40); ctx.lineTo(36 + ox, -th + 22); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(24, 21, 39, 0.14)';
    ctx.fillRect(tw * 0.25, -th - 10, tw, th + 40);
  } else {
    // Green ranger trousers lower band
    ctx.fillStyle = pal.pants;
    ctx.fillRect(-tw - 14, -44, (tw + 14) * 2, 82);
    // Dark leather belt + gold buckle
    ctx.fillStyle = '#263026';
    ctx.fillRect(-tw - 14, -52, (tw + 14) * 2, 18);
    if (view !== 'rear') {
      ctx.fillStyle = pal.badge;
      ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 4;
      ctx.fillRect(-13 + (view === 'three_quarter' ? 10 : 0), -52, 26, 18);
      ctx.strokeRect(-13 + (view === 'three_quarter' ? 10 : 0), -52, 26, 18);
    }
    if (view !== 'rear') {
      const ox = view === 'three_quarter' ? 10 : view === 'side' ? 18 : 0;
      // White V-collar undershirt + crisp collar flaps!
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(-22 + ox, -th - 8); ctx.lineTo(ox, -th + 36); ctx.lineTo(22 + ox, -th - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 6; ctx.stroke();
      // Ranger brass shield badge + chest pockets + center buttons!
      ctx.strokeStyle = 'rgba(72, 52, 30, 0.55)'; ctx.lineWidth = 4.5;
      ctx.strokeRect(-42 + ox, -th + 58, 28, 24);
      ctx.strokeRect(14 + ox, -th + 58, 28, 24);
      // Gold badge star
      ctx.fillStyle = pal.badge; ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(28 + ox, -th + 46, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Buttons
      for (let b = 0; b < 3; b++) {
        ctx.fillStyle = '#785a32';
        ctx.beginPath(); ctx.arc(ox, -th + 66 + b * 28, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Rear coat seam + belt loops
      ctx.strokeStyle = 'rgba(40,30,20,0.35)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, -th + 10); ctx.lineTo(0, -52); ctx.stroke();
    }
    // Lower-right soft cel shadow
    ctx.fillStyle = 'rgba(24, 21, 39, 0.16)';
    ctx.fillRect(tw * 0.25, -th - 10, tw, th + 40);
    // Soot patch on shirt
    if ((opts.sootAmount ?? 0) > 0.1) {
      ctx.fillStyle = `rgba(38, 34, 48, ${0.42 * (opts.sootAmount ?? 0)})`;
      ctx.beginPath(); ctx.ellipse(-18, -th + 96, 26, 18, 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  drawTorsoPath();
  ctx.stroke();
  ctx.restore();

  // Foreground Arm(s) (bear arms get crisp #181527 outer ink!)
  if (view !== 'side') {
    if (isBear) {
      drawCurvedLimb(ctx, armIKL.root, armIKL.mid, armIKL.end, 52, CHAR_INK);
      drawCurvedLimb(ctx, armIKL.root, armIKL.mid, armIKL.end, 34, pal.skin);
    } else {
      drawCurvedLimb(ctx, armIKL.root, armIKL.mid, armIKL.end, 16, CHAR_INK);
    }
    // Gripping hand: flat hand suppressed; 3D grip fingers wrap the prop.
    if (!gripL) {
      drawHandProp(ctx, opts.leftHandProp ?? 'none', armIKL.end.x, armIKL.end.y, -1, frame);
      drawCartoonHand(ctx, armIKL.end.x, armIKL.end.y, pose.leftHandStyle, -1, handSkinColor(pal));
    }
  }
  if (isBear) {
    drawCurvedLimb(ctx, armIKR.root, armIKR.mid, armIKR.end, 52, CHAR_INK);
    drawCurvedLimb(ctx, armIKR.root, armIKR.mid, armIKR.end, 34, pal.skin);
  } else {
    drawCurvedLimb(ctx, armIKR.root, armIKR.mid, armIKR.end, 16, CHAR_INK);
  }
  if (!gripR) {
    drawHandProp(ctx, opts.rightHandProp ?? 'none', armIKR.end.x, armIKR.end.y, 1, frame);
    drawCartoonHand(ctx, armIKR.end.x, armIKR.end.y, pose.rightHandStyle, 1, handSkinColor(pal));
  }

  // --- Head + Hair + Hat + Face + Smoke/Flame ---
  ctx.save();
  ctx.translate(headCenter.x, headCenter.y);
  ctx.rotate(pose.headRot + face.headTilt);

  // Bear ears behind head
  if (isBear) {
    ctx.fillStyle = pal.skin;
    ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(-62, -62, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(62, -62, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c49870';
    ctx.beginPath(); ctx.arc(-62, -62, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(62, -62, 12, 0, Math.PI * 2); ctx.fill();
  }

  // Electrified spiky hair behind head
  drawHairBack(ctx, 0, 0, headR, pal.hair, opts.hairElectrified ?? 0, opts.archetype);

  // Crisp head circle / side profile with strictly clipped lower-right cel shading (NO chin leak!)
  const drawHeadPath = () => {
    ctx.beginPath();
    if (view === 'side' && !isBear) {
      ctx.arc(0, 0, headR, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, 0, headR * 1.03, headR * 0.96, 0, 0, Math.PI * 2);
    }
  };
  ctx.fillStyle = pal.skin;
  ctx.strokeStyle = CHAR_INK;
  ctx.lineWidth = 11.5;
  drawHeadPath();
  ctx.fill();
  ctx.save();
  drawHeadPath();
  ctx.clip();
  ctx.strokeStyle = pal.skinShade;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(16, 18, headR * 0.96, Math.PI * 0.08, Math.PI * 0.88);
  ctx.stroke();
  ctx.restore();
  drawHeadPath();
  ctx.stroke();

  // Front hair sculpt
  drawHairFront(ctx, 0, 0, headR, pal.hair, view, opts.archetype, opts.hairElectrified ?? 0);

  // Expressive Face!
  drawFace(ctx, 0, 0, headR, face, view, opts.archetype, frame, opts.sootAmount ?? 0);

  // Grey mustache (tatay) over the mouth line
  if (opts.mustache && view !== 'rear') {
    const mx2 = view === 'three_quarter' ? 20 : view === 'side' ? 62 : 0;
    ctx.save();
    ctx.translate(mx2, 30);
    ctx.fillStyle = '#b9bcc2';
    ctx.strokeStyle = CHAR_INK;
    ctx.lineWidth = 5;
    for (const dir of view === 'side' ? [1] : [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 26, -8, dir * 44, 6);
      ctx.quadraticCurveTo(dir * 26, 14, 0, 9);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Party cone / guard cap headwear
  if (opts.headwear === 'party' && view !== 'rear') {
    ctx.save();
    ctx.translate(view === 'three_quarter' ? 12 : 0, -headR * 0.92);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#e2543e';
    ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-34, 8); ctx.lineTo(0, -78); ctx.lineTo(34, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#ffe135';
    for (const [dx, dy] of [[-14, -18], [12, -34], [-4, -52]]) { ctx.beginPath(); ctx.arc(dx, dy, 7, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#ffe135';
    ctx.beginPath(); ctx.arc(0, -82, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (opts.headwear === 'cap' && view !== 'rear') {
    ctx.save();
    ctx.translate(view === 'three_quarter' ? 12 : 0, -headR * 0.78);
    ctx.fillStyle = '#1d2c47';
    ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(0, 6, headR * 0.86, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4c542';
    ctx.beginPath(); ctx.arc(0, -headR * 0.42, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#16233a';
    ctx.beginPath(); ctx.ellipse(view === 'side' ? 52 : 0, 10, headR * 0.95, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  if (opts.headwear === 'crown' && view !== 'rear') {
    ctx.save();
    ctx.translate(view === 'three_quarter' ? 12 : 0, -headR * 0.88);
    ctx.fillStyle = '#f4c542'; ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-52, 14); ctx.lineTo(-58, -34); ctx.lineTo(-26, -8); ctx.lineTo(0, -52); ctx.lineTo(26, -8); ctx.lineTo(58, -34); ctx.lineTo(52, 14);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (opts.headwear === 'sailor_cap' && view !== 'rear') {
    ctx.save();
    ctx.translate(view === 'three_quarter' ? 12 : 0, -headR * 0.8);
    ctx.fillStyle = '#f2ead8'; ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.ellipse(0, 2, headR * 0.82, 26, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 8, headR * 0.9, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Popping cartoon anger vein (╬) on forehead!
  const veinAmt = Math.max(opts.angerVein ?? 0, face.angerVein ?? 0);
  if (veinAmt > 0.2 && view !== 'rear') {
    const pulse = 0.85 + 0.28 * Math.sin(frame * 0.55);
    ctx.save();
    ctx.translate(headR * 0.62, -headR * 0.58);
    ctx.scale(pulse * veinAmt, pulse * veinAmt);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-11, -11, 10, 0.1, Math.PI * 0.55);
    ctx.moveTo(11, -11); ctx.arc(11, -11, 10, Math.PI * 0.45, Math.PI * 0.9);
    ctx.moveTo(-11, 11); ctx.arc(-11, 11, 10, -Math.PI * 0.55, -Math.PI * 0.1);
    ctx.moveTo(11, 11); ctx.arc(11, 11, 10, -Math.PI * 0.9, -Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  // Angelic golden halo & floating pink hearts (Shot 04 safe answer!)
  if (opts.halo) {
    const hb = Math.sin(frame * 0.18) * 6;
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.ellipse(0, -headR - 26 + hb, 58, 16, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = CHAR_INK; ctx.lineWidth = 4;
    for (const [hx, hy] of [[-78, -54 - hb], [82, -72 + hb]]) {
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10);
      ctx.bezierCurveTo(hx - 16, hy, hx - 14, hy - 18, hx, hy - 6);
      ctx.bezierCurveTo(hx + 14, hy - 18, hx + 16, hy, hx, hy + 10);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Wide-brim ranger hat (only for park rangers!)
  const isHomeChar = opts.archetype === 'marites' || opts.archetype === 'nestor' || opts.archetype === 'marco' || opts.archetype === 'bert' || opts.archetype === 'tatay' || opts.archetype === 'guard' || opts.archetype === 'sailor' || opts.archetype === 'admiral' || opts.archetype === 'king' || opts.archetype === 'townsfolk' || opts.archetype === 'inventor' || isBear;
  if ((opts.hatOn ?? !isHomeChar) && !isHomeChar) {
    drawRangerHat(ctx, 0, 0, headR, pal.hat, opts.hatTilt ?? 0);
  }

  // Cartoon hair flame (Shot 06!)
  if ((opts.cartoonFlame ?? 0) > 0.05) {
    drawFlame(ctx, 0, -headR * 0.85, opts.cartoonFlame ?? 0, frame);
  }
  ctx.restore();

  // Rising smoke curls from hat/hair (drawn in non-rotated world space so smoke rises straight UP!)
  if ((opts.hatSmoke ?? 0) > 0.05) {
    drawSmokePuffs(ctx, headCenter.x, headCenter.y - headR * 1.15, opts.hatSmoke ?? 0, frame);
  }

  ctx.restore(); // undo squash/stretch
  return { leftHandCanvas: armIKL.end, rightHandCanvas: armIKR.end };
}

export interface StickmanCharacterProps extends DrawCharacterOptions {
  position: [number, number, number];
  height?: number; // world meters (~2.2m Roy tall ranger)
  cameraYaw?: number;
  charYaw?: number;
  shadow?: boolean;
  shadowScale?: number;
  heightAboveGround?: number;
  renderOrder?: number;
  /**
   * GRIP SOCKET: a 3D prop (e.g. <SnackTube scale={0.48} />) rendered in a
   * group anchored at the gripping hand, so it moves with the hand every
   * frame. Wrap-around grip fingers are drawn over the prop's front surface.
   * The prop's local origin sits AT the hand centre; use gripOffset to shift
   * it (e.g. a base-origin tube: gripOffset={[0, -0.25, 0]} grips mid-tube).
   * The pose's hand target on the grip side is the grip point — animate the
   * pose and the prop + fingers follow. With no pose supplied, a hold pose
   * reaching to the prop is used. Assumes a roughly vertical cylinder.
   *
   * Example:
   *   <StickmanCharacter {...chr} pose={debatePose} gripHand="right"
   *     gripRadius={0.1} gripOffset={[0, -0.22, 0]}
   *     heldProp={<SnackTube frame={frame} scale={0.48} />} />
   */
  heldProp?: React.ReactNode;
  /** Radius (world units) of the held cylinder; fingers wrap this surface. Default 0.11. */
  gripRadius?: number;
  /** Prop offset from the hand centre, character-local [x, y, z]. Default [0,0,0]. */
  gripOffset?: [number, number, number];
  /** Prop rotation [x, y, z] radians about the hand centre. Z tilt also tilts the fingers. */
  gripRotation?: [number, number, number];
}

interface GripSegment {
  pos: [number, number, number];
  quat: THREE.Quaternion;
  len: number;
  r: number;
}

/**
 * Wrap-around grip hand for a vertical cylinder of radius `radius` centred
 * on the local origin. Four SEPARATED finger capsules (ink/label gaps
 * between them, never a merged slab) wrap only the front ~60% of the tube
 * width from the palm side, fingertips varied in length and ending just
 * past centre so the label stays mostly readable. A thumb crosses low on
 * the OPPOSITE side, and a wrist bridge runs from the palm heel outward
 * toward the arm so the hand visibly connects to the body. Fill is the
 * character's skinShade (warm tan, same as every flat cartoon hand) —
 * ink appears only as the thin halo outline/grooves.
 */
const GripFingers: React.FC<{
  radius: number; palmSide: 1 | -1; skin: string; reachScale?: number;
  /** Two-hand carry: thumbs root at the palm heel on the SAME side (the
   *  single-grip opposite-side thumb becomes a floating stub crossing the
   *  other hand), and the wrist bridge runs longer/thicker down-out to
   *  where the forearm emerges beside the prop — in a carry both canvas
   *  arm endpoints sit INSIDE the prop silhouette, so a short bridge
   *  reads as a detached stub. */
  bothHands?: boolean;
}> =
  ({ radius, palmSide, skin, reachScale = 1, bothHands = false }) => {
  const segments = useMemo<GripSegment[]>(() => {
    const segs: GripSegment[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    const pushSeg = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
      const dir = b.clone().sub(a);
      const len = dir.length();
      segs.push({
        pos: a.clone().add(b).multiplyScalar(0.5).toArray() as [number, number, number],
        quat: new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()),
        len: Math.max(0.001, len - r * 0.55),
        r,
      });
    };
    // Arc across the cylinder front. Angle 0 = front centre (+z),
    // +/-PI/2 = silhouette edges. Radius tapers toward the fingertip.
    const addArc = (y0: number, y1: number, a0: number, a1: number, fr: number, steps: number) => {
      let prev: THREE.Vector3 | null = null;
      let prevR = fr;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = a0 + (a1 - a0) * t;
        const rr = fr * (t < 0.55 ? 1 + t * 0.1 : 1.055 - (t - 0.55) * 0.55);
        const R = radius + rr * 0.42;
        const p = new THREE.Vector3(Math.sin(a) * R, y0 + (y1 - y0) * t, Math.cos(a) * R);
        if (prev) pushSeg(prev, p, (prevR + rr) / 2);
        prev = p; prevR = rr;
      }
    };
    // Finger radius 0.125r, pitch 0.38r: at the composition size
    // (gripRadius 0.147, tube ~70px wide in a 540px proof) each finger is
    // ~9px of skin with a ~2-3px gap — distinct fingers, not a slab, and
    // not so thin they vanish. Wrap: palm-side edge (1.28 rad, x~0.96r)
    // to just past centre (x~-0.1..-0.33r) = front ~60% of the width.
    const fr = radius * 0.14;
    const fingers: Array<[number, number]> = [
      // [y in radii, fingertip reach past centre in radians] index..pinky
      [0.60, 0.14 * reachScale], [0.20, 0.25 * reachScale],
      [-0.20, 0.19 * reachScale], [-0.60, 0.05 * reachScale],
    ];
    for (const [fy, reach] of fingers) {
      addArc(fy * radius, fy * radius - radius * 0.10,
        palmSide * 1.28, -palmSide * reach, fr, 5);
    }
    if (bothHands) {
      // Thumb: rooted in the palm heel on the palm side, sweeping across
      // the front below the pinky toward centre — merged with the heel,
      // never a stub floating over the other hand's fingers.
      addArc(-radius * 0.94, -radius * 0.70,
        palmSide * 1.18, palmSide * 0.30, fr * 1.25, 4);
      // Wrist/forearm bridge: two tapering segments from the heel
      // down-out past the prop silhouette to elbow space beside the
      // torso, so the hand visibly connects to the arm line that
      // emerges above/behind the prop.
      pushSeg(
        new THREE.Vector3(palmSide * radius * 0.92, -radius * 0.08, radius * 0.30),
        new THREE.Vector3(palmSide * radius * 1.52, -radius * 0.40, radius * 0.10),
        radius * 0.20,
      );
      pushSeg(
        new THREE.Vector3(palmSide * radius * 1.52, -radius * 0.40, radius * 0.10),
        new THREE.Vector3(palmSide * radius * 2.02, -radius * 0.74, -radius * 0.06),
        radius * 0.14,
      );
    } else {
      // Thumb: low on the opposite side, sweeping diagonally up toward
      // centre below the pinky, slightly fatter than the fingers.
      addArc(-radius * 0.98, -radius * 0.66,
        -palmSide * 1.05, -palmSide * (0.38 - 0.2 * reachScale), fr * 1.3, 4);
      // Wrist bridge: palm heel -> outward toward the arm (the arm line
      // crosses the tube silhouette on the palm side), angled down-out so
      // raised and low holds both read as connected, never detached.
      pushSeg(
        new THREE.Vector3(palmSide * radius * 0.88, -radius * 0.10, radius * 0.30),
        new THREE.Vector3(palmSide * radius * 1.64, -radius * 0.62, radius * 0.02),
        radius * 0.15,
      );
    }
    return segs;
  }, [radius, palmSide, reachScale, bothHands]);

  return (
    <group>
      {/* Palm heel at the palm-side edge, smaller than the old slab heel.
          Carry mode: bigger and further out so all four finger roots, the
          thumb root and the wrist bridge merge into one palm mass. */}
      <mesh position={[palmSide * radius * (bothHands ? 1.00 : 0.94), -radius * 0.06, radius * (bothHands ? 0.20 : 0.16)]}
        scale={bothHands
          ? [radius * 0.40, radius * 0.80, radius * 0.38]
          : [radius * 0.36, radius * 0.66, radius * 0.36]}>
        <sphereGeometry args={[1, 18, 14]} />
        <meshBasicMaterial color={CHAR_INK} />
      </mesh>
      <mesh position={[palmSide * radius * (bothHands ? 1.03 : 0.97), -radius * 0.06, radius * (bothHands ? 0.30 : 0.26)]}
        scale={bothHands
          ? [radius * 0.33, radius * 0.71, radius * 0.33]
          : [radius * 0.29, radius * 0.58, radius * 0.29]}>
        <sphereGeometry args={[1, 18, 14]} />
        <meshBasicMaterial color={skin} />
      </mesh>
      {segments.map((s, i) => (
        <group key={i}>
          {/* Thin ink halo behind each capsule: outline + the dark groove
              that separates one finger from the next against the label */}
          <mesh
            position={[s.pos[0] * 0.97, s.pos[1], s.pos[2] - s.r * 0.6]}
            quaternion={s.quat}
          >
            <capsuleGeometry args={[s.r + radius * 0.032, s.len, 4, 12]} />
            <meshBasicMaterial color={CHAR_INK} />
          </mesh>
          <mesh position={s.pos} quaternion={s.quat}>
            <capsuleGeometry args={[s.r, s.len, 4, 12]} />
            <meshBasicMaterial color={skin} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Reusable Three.js StickmanCharacter component.
 * Reuses one single canvas + CanvasTexture per mounted instance (zero RAM leak over 2,200+ frames!)
 * and Y-billboards toward the camera while selecting front/3q/side/rear illustrated pose.
 */
export const StickmanCharacter: React.FC<StickmanCharacterProps> = ({
  position,
  height = 2.35,
  cameraYaw = 0,
  charYaw = 0,
  shadow = true,
  shadowScale = 1,
  heightAboveGround = 0,
  renderOrder = 5,
  view: forcedView,
  flip: forcedFlip,
  heldProp,
  gripRadius = 0.11,
  gripOffset = [0, 0, 0],
  gripRotation = [0, 0, 0],
  ...drawOpts
}) => {
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 768;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return { canvas: c, tex: t };
  }, []);

  useEffect(() => {
    return () => {
      tex.dispose();
    };
  }, [tex]);

  let view = forcedView;
  let flip = forcedFlip;
  if (!view) {
    let diff = (charYaw - cameraYaw) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const abs = Math.abs(diff);
    flip = flip ?? (diff < 0 ? -1 : 1);
    view = abs < 0.36 ? 'front' : abs < 1.05 ? 'three_quarter' : abs < 2.08 ? 'side' : 'rear';
  }
  const flipSign = flip ?? 1;

  // Grip: default to the right hand when a prop is held; with no pose
  // supplied, reach to a hold pose so the arm visibly connects to the prop.
  const gripHand: GripHand | undefined = drawOpts.gripHand ?? (heldProp ? 'right' : undefined);
  let pose = drawOpts.pose;
  if (heldProp && !pose) {
    const base = POSE_PRESETS.idle;
    pose = gripHand === 'both'
      ? { ...base, leftHandTarget: { x: -36, y: 46 }, rightHandTarget: { x: 36, y: 46 }, leftHandStyle: 'grip', rightHandStyle: 'grip' }
      : gripHand === 'left'
        ? { ...base, leftHandTarget: { x: -82, y: 8 }, leftHandStyle: 'grip' }
        : { ...base, rightHandTarget: { x: 82, y: 8 }, rightHandStyle: 'grip' };
  }

  const ctx = canvas.getContext('2d')!;
  const hands = drawCharacterToCanvas(ctx, { ...drawOpts, pose, gripHand, view, flip: flipSign });
  tex.needsUpdate = true;

  const width = height * (512 / 768);
  const footAnchorY = height * (48 / 768); // canvas y=720 sits flush at position[1]!

  // Hand canvas px -> character-local world (undo flip/squash about the
  // ground anchor exactly as drawCharacterToCanvas applied them).
  const { sx, sy } = squashStretch(drawOpts.squash ?? 0);
  const handLocal = (h: Vec2): [number, number] => {
    const effX = 256 + flipSign * sx * (h.x - 256);
    const effY = 720 + sy * (h.y - 720);
    return [((effX - 256) / 512) * width, ((720 - effY) / 768) * height];
  };
  const gripSides: Array<{ hand: Vec2; palmSide: 1 | -1 }> = [];
  if (gripHand === 'left' || gripHand === 'both') gripSides.push({ hand: hands.leftHandCanvas, palmSide: -1 });
  if (gripHand === 'right' || gripHand === 'both') gripSides.push({ hand: hands.rightHandCanvas, palmSide: 1 });
  // Palm approaches from the body side for a single grip, from outside for a two-hand carry.
  for (const g of gripSides) {
    const [hx] = handLocal(g.hand);
    g.palmSide = (gripHand === 'both' ? Math.sign(hx) || 1 : -Math.sign(hx) || 1) as 1 | -1;
  }
  const anchor: [number, number] = gripSides.length
    ? [
        gripSides.reduce((a, g) => a + handLocal(g.hand)[0], 0) / gripSides.length,
        gripSides.reduce((a, g) => a + handLocal(g.hand)[1], 0) / gripSides.length,
      ]
    : [0, 0];
  const propZ = gripRadius * 0.62 + gripOffset[2];
  const pal = getArchetypePalette(drawOpts.archetype, drawOpts.hairGrey ?? 0);
  const skin = handSkinColor(pal);

  return (
    <group position={position}>
      {shadow && (
        <ContactShadow
          position={[0, -heightAboveGround, 0]}
          size={[width * 0.85 * shadowScale, width * 0.56 * shadowScale]}
          heightAboveGround={heightAboveGround}
        />
      )}
      <mesh
        position={[0, height / 2 - footAnchorY, 0]}
        rotation={[0, cameraYaw, 0]}
        renderOrder={renderOrder}
      >
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.04} side={THREE.DoubleSide} />
      </mesh>
      {heldProp && (
        <group rotation={[0, cameraYaw, 0]}>
          <group
            position={[anchor[0] + gripOffset[0], anchor[1] + gripOffset[1], propZ]}
            rotation={gripRotation}
          >
            {heldProp}
          </group>
          {gripSides.map((g, i) => {
            // Fingers wrap the prop axis: at the hand for a single grip, at
            // the shared anchor for a two-hand carry (pose hand targets
            // should flank the prop, ~±40 canvas px from centre).
            const [hx, hy] = gripHand === 'both' ? anchor : handLocal(g.hand);
            return (
              <group
                key={i}
                // Carry: hands stacked a full finger-span apart (±0.55r)
                // so the two stacks read as two hands, not one interleaved
                // 8-row slab; fingertips meet at centre (reachScale 0.25).
                position={[hx + gripOffset[0], hy + (gripHand === 'both' ? (i === 0 ? gripRadius * 0.55 : -gripRadius * 0.55) : 0), propZ]}
                rotation={[0, 0, gripRotation[2]]}
              >
                <GripFingers radius={gripRadius} palmSide={g.palmSide} skin={skin}
                  reachScale={gripHand === 'both' ? 0.25 : 1}
                  bothHands={gripHand === 'both'} />
              </group>
            );
          })}
        </group>
      )}
    </group>
  );
};
