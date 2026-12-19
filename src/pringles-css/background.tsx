/**
 * background.tsx — illustrated 2.5D diorama for the 15s Pringles hook test.
 *
 * One connected world, 3240x1920 world units, three stage zones:
 *   x 0-1080    dusk cemetery hill          (ground line ~y1500)
 *   x 1080-2160 memorial wall -> 1960s grocery storefront
 *   x 2160-3240 1960s kitchen interior      (counter/action ~y1450-1550)
 *
 * PARALLAX SIGN CONVENTION (read this before wiring the coordinator):
 *   camX is the camera's world-space x offset. camX = 0 frames the cemetery,
 *   camX = 1080 frames the grocery, camX = 2160 frames the kitchen.
 *   Positive camX = camera travels RIGHT through the world, so every layer
 *   is translated LEFT by translate(-camX * factor):
 *       far layer        factor 0.35  (sky, moon, distant hills/town)
 *       mid layer        factor 0.65  (near hills, back fence/tombstones,
 *                                      distant rooftops, power poles)
 *       set plane        factor 1.00  (architecture that must stay registered
 *                                      with the characters: front tombstones,
 *                                      memorial wall, storefront, kitchen)
 *       foreground       factor 1.25  (near silhouettes, sweep past fastest)
 *   The set plane is an addition to the far/mid contract: a kitchen wall on
 *   the 0.65 layer would sit ~750px right of the character standing in it
 *   by the time the camera arrives, so architecture rides at 1.00 and only
 *   the scenery behind/above it parallaxes.
 *
 *   IMPORTANT: because these components already apply -camX*factor
 *   themselves, the coordinator's wrapping <g> must apply ONLY the zoom
 *   (scale about the frame centre, e.g.
 *   translate(540 960) scale(camScale) translate(-540 -960)) and must NOT
 *   add its own translate(-camX). Characters/props get translate(-camX)
 *   on their own layer. Double-applying -camX to the background breaks
 *   registration with the action.
 *
 *   Foreground clusters are pre-offset by 1.25 * camX-at-their-beat, so a
 *   cluster drawn at local x = screenX + 2700 lands at screenX when the
 *   kitchen is framed (camX = 2160). Same idea for the grocery (+1350).
 *   The vignette/grain overlay is screen-space (no parallax) and oversized
 *   so zooming out never reveals its edge.
 *
 * Everything is deterministic from `frame` (assumed 30fps): firefly drift,
 * lamp/sign/curtain sway, dust in the window shaft. No Math.random, no CSS
 * animation, no external assets. Ink outline colour throughout: #181527.
 */

import type { FC } from 'react';

const INK = '#181527';
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Arial Narrow', Arial, Helvetica, sans-serif";

/** Deterministic pseudo-random in [0,1) from an integer seed. */
const rand = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const range = (seed: number, lo: number, hi: number): number =>
  lo + rand(seed) * (hi - lo);

/* ------------------------------------------------------------------ */
/* Small reusable props                                                */
/* ------------------------------------------------------------------ */

const GrassTuft: FC<{ x: number; y: number; s?: number; tone?: string; seed?: number }> = ({
  x, y, s = 1, tone = '#3d6b4a', seed = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth={3.2} strokeLinecap="round">
    {[-26, -13, 0, 13, 26].map((dx, i) => {
      const lean = dx * 1.15 + range(seed * 7 + i, -7, 7);
      const h = range(seed * 13 + i, 42, 78);
      return (
        <path
          key={i}
          d={`M ${dx} 0 Q ${dx + lean * 0.4} ${-h * 0.6} ${dx + lean} ${-h}`}
          fill="none"
          stroke={tone}
          strokeWidth={6.5}
        />
      );
    })}
  </g>
);

const Tombstone: FC<{
  x: number; y: number; w: number; h: number; rot?: number;
  kind?: 'round' | 'cross' | 'obelisk' | 'slab'; tone?: string; seed?: number;
}> = ({ x, y, w, h, rot = 0, kind = 'round', tone = '#8d97a5', seed = 3 }) => {
  const dark = '#5d6775';
  const light = '#c3ccd6';
  const body =
    kind === 'round'
      ? `M ${-w / 2} 0 L ${-w / 2} ${-h + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${w / 2} ${-h + w / 2} L ${w / 2} 0 Z`
      : kind === 'obelisk'
        ? `M ${-w / 2} 0 L ${-w * 0.3} ${-h * 0.78} L 0 ${-h} L ${w * 0.3} ${-h * 0.78} L ${w / 2} 0 Z`
        : `M ${-w / 2} 0 L ${-w / 2} ${-h} L ${w / 2} ${-h} L ${w / 2} 0 Z`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse cx={6} cy={4} rx={w * 0.72} ry={13} fill="#101a14" opacity={0.45} />
      {kind === 'cross' ? (
        <g fill={tone} stroke={INK} strokeWidth={5} strokeLinejoin="round">
          <path d={`M ${-w * 0.16} 0 L ${-w * 0.16} ${-h * 0.62} L ${-w / 2} ${-h * 0.62} L ${-w / 2} ${-h * 0.8} L ${-w * 0.16} ${-h * 0.8} L ${-w * 0.16} ${-h} L ${w * 0.16} ${-h} L ${w * 0.16} ${-h * 0.8} L ${w / 2} ${-h * 0.8} L ${w / 2} ${-h * 0.62} L ${w * 0.16} ${-h * 0.62} L ${w * 0.16} 0 Z`} />
          <path d={`M ${-w * 0.16} ${-h} L ${-w * 0.02} ${-h} L ${-w * 0.02} 0 L ${-w * 0.16} 0 Z`} fill={light} stroke="none" opacity={0.55} />
        </g>
      ) : (
        <g>
          <path d={body} fill={tone} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          {/* lit left edge + shaded right edge: chiselled, not flat */}
          <path d={`M ${-w / 2 + 7} -6 L ${-w / 2 + 7} ${-h + w * 0.42}`} stroke={light} strokeWidth={7} strokeLinecap="round" opacity={0.7} />
          <path d={`M ${w / 2 - 8} -6 L ${w / 2 - 8} ${-h + w * 0.42}`} stroke={dark} strokeWidth={9} strokeLinecap="round" opacity={0.55} />
          {/* engraved inscription lines */}
          {kind !== 'obelisk' && (
            <g stroke={dark} strokeWidth={4.5} strokeLinecap="round" opacity={0.85}>
              <line x1={-w * 0.28} y1={-h * 0.66} x2={w * 0.28} y2={-h * 0.66} />
              <line x1={-w * 0.34} y1={-h * 0.52} x2={w * 0.34} y2={-h * 0.52} />
              <line x1={-w * 0.24} y1={-h * 0.38} x2={w * 0.24} y2={-h * 0.38} />
            </g>
          )}
          {/* crack + moss */}
          <path
            d={`M ${range(seed, -w * 0.2, w * 0.2)} ${-h * 0.9} l 9 26 l -13 20 l 8 24`}
            fill="none" stroke={dark} strokeWidth={3.4} opacity={0.8}
          />
          <ellipse cx={-w * 0.3} cy={-14} rx={w * 0.26} ry={13} fill="#4a7a52" opacity={0.75} />
          <ellipse cx={w * 0.34} cy={-8} rx={w * 0.18} ry={9} fill="#3d6b4a" opacity={0.8} />
        </g>
      )}
      {/* plinth */}
      <rect x={-w * 0.62} y={-12} width={w * 1.24} height={16} rx={4} fill={dark} stroke={INK} strokeWidth={4} />
    </g>
  );
};

/** Iron fence run: rails + spear pickets between x0..x1, base at y. */
const FenceRun: FC<{ x0: number; x1: number; y: number; h?: number; tone?: string; postEvery?: number }> = ({
  x0, x1, y, h = 190, tone = '#232038', postEvery = 300,
}) => {
  const pickets: number[] = [];
  for (let x = x0 + 26; x < x1 - 10; x += 52) pickets.push(x);
  const posts: number[] = [];
  for (let x = x0; x <= x1 + 1; x += postEvery) posts.push(Math.min(x, x1));
  return (
    <g stroke={INK} strokeLinejoin="round">
      <rect x={x0 - 6} y={y - h + 34} width={x1 - x0 + 12} height={11} fill={tone} strokeWidth={3.5} />
      <rect x={x0 - 6} y={y - h * 0.42} width={x1 - x0 + 12} height={10} fill={tone} strokeWidth={3.5} />
      {pickets.map((x) => (
        <g key={x}>
          <rect x={x - 4.5} y={y - h + 16} width={9} height={h - 16} fill={tone} strokeWidth={3} />
          <path d={`M ${x - 10} ${y - h + 20} L ${x} ${y - h - 16} L ${x + 10} ${y - h + 20} Z`} fill={tone} strokeWidth={3} />
        </g>
      ))}
      {posts.map((x) => (
        <g key={x}>
          <rect x={x - 13} y={y - h - 8} width={26} height={h + 8} rx={5} fill={tone} strokeWidth={4} />
          <circle cx={x} cy={y - h - 22} r={15} fill={tone} strokeWidth={4} />
          <circle cx={x - 5} cy={y - h - 27} r={4.5} fill="#8f96b8" stroke="none" />
        </g>
      ))}
    </g>
  );
};

/** Bare gnarled tree, trunk base at (x,y), roughly h tall. */
const BareTree: FC<{ x: number; y: number; h: number; tone?: string; flip?: boolean }> = ({
  x, y, h, tone = '#2a2138', flip = false,
}) => {
  const u = h / 900;
  const branch = (d: string, w: number) => (
    <path d={d} fill="none" stroke={tone} strokeWidth={w * u} strokeLinecap="round" />
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -u : u} ${u})`}>
      <ellipse cx={10} cy={8} rx={150} ry={20} fill="#101a14" opacity={0.5} />
      {/* roots */}
      <path d="M-70 6 Q-30 -26 0 -30 Q40 -24 84 8 L40 10 Q0 -8 -34 12 Z" fill={tone} stroke={INK} strokeWidth={5} />
      {/* trunk, tapered and leaning */}
      <path
        d="M-46 0 Q-38 -300 -16 -520 Q-6 -640 26 -760 L64 -748 Q34 -620 30 -500 Q28 -280 52 0 Q0 18 -46 0 Z"
        fill={tone} stroke={INK} strokeWidth={6} strokeLinejoin="round"
      />
      <path d="M-20 -60 Q-14 -320 2 -540" fill="none" stroke="#57496e" strokeWidth={9} strokeLinecap="round" opacity={0.8} />
      {/* knot hole */}
      <ellipse cx={6} cy={-330} rx={17} ry={26} fill="#171126" stroke={INK} strokeWidth={4} />
      {/* main limbs */}
      {branch('M20 -560 Q-150 -640 -300 -620 Q-420 -606 -520 -680', 34)}
      {branch('M34 -640 Q170 -730 330 -720 Q450 -712 540 -790', 30)}
      {branch('M40 -730 Q60 -840 20 -920', 24)}
      {branch('M-6 -470 Q-170 -500 -290 -440', 22)}
      {branch('M30 -500 Q190 -540 310 -480', 20)}
      {/* twigs */}
      {branch('M-300 -620 Q-360 -720 -470 -760', 13)}
      {branch('M-420 -616 Q-470 -700 -560 -720', 11)}
      {branch('M330 -720 Q400 -810 520 -830', 13)}
      {branch('M450 -714 Q520 -780 620 -770', 11)}
      {branch('M20 -920 Q-40 -990 -130 -1000', 11)}
      {branch('M24 -900 Q90 -970 190 -960', 11)}
      {branch('M-290 -440 Q-380 -470 -450 -420', 10)}
      {branch('M310 -480 Q400 -510 480 -460', 10)}
    </g>
  );
};

const Jar: FC<{ x: number; y: number; w: number; h: number; fill: string; lid?: string; label?: string }> = ({
  x, y, w, h, fill, lid = '#c8433c', label = '#f3e5c3',
}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-h} width={w} height={h} rx={w * 0.22} fill={fill} stroke={INK} strokeWidth={4.5} />
    <rect x={-w / 2 - 3} y={-h - 13} width={w + 6} height={17} rx={5} fill={lid} stroke={INK} strokeWidth={4} />
    <rect x={-w * 0.34} y={-h * 0.66} width={w * 0.68} height={h * 0.4} rx={5} fill={label} stroke={INK} strokeWidth={3.2} />
    <line x1={-w * 0.22} y1={-h * 0.52} x2={w * 0.22} y2={-h * 0.52} stroke="#8a7a5c" strokeWidth={4} strokeLinecap="round" />
    <line x1={-w * 0.22} y1={-h * 0.4} x2={w * 0.14} y2={-h * 0.4} stroke="#8a7a5c" strokeWidth={4} strokeLinecap="round" />
    <path d={`M ${-w * 0.34} ${-h + 14} L ${-w * 0.34} ${-16}`} stroke="#ffffff" strokeWidth={7} strokeLinecap="round" opacity={0.4} />
  </g>
);

const Tin: FC<{ x: number; y: number; w: number; h: number; fill: string; band?: string }> = ({
  x, y, w, h, fill, band = '#f3e5c3',
}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-h} width={w} height={h} rx={7} fill={fill} stroke={INK} strokeWidth={4.5} />
    <ellipse cx={0} cy={-h} rx={w / 2} ry={9} fill="#d8dde2" stroke={INK} strokeWidth={4} />
    <rect x={-w / 2} y={-h * 0.72} width={w} height={h * 0.34} fill={band} stroke={INK} strokeWidth={3.2} />
    <circle cx={0} cy={-h * 0.55} r={Math.min(w, h) * 0.17} fill="#c8433c" stroke={INK} strokeWidth={3} />
    <path d={`M ${-w * 0.32} ${-h + 16} L ${-w * 0.32} ${-14}`} stroke="#ffffff" strokeWidth={6} strokeLinecap="round" opacity={0.35} />
  </g>
);

const PaperBag: FC<{ x: number; y: number; w: number; h: number; tone?: string; rot?: number }> = ({
  x, y, w, h, tone = '#c99e67', rot = 0,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path
      d={`M ${-w / 2} 0 L ${-w * 0.42} ${-h} L ${w * 0.42} ${-h} L ${w / 2} 0 Z`}
      fill={tone} stroke={INK} strokeWidth={4.5} strokeLinejoin="round"
    />
    <rect x={-w * 0.42} y={-h} width={w * 0.84} height={h * 0.16} fill="#a87f4e" stroke={INK} strokeWidth={3.5} />
    <path d={`M ${-w * 0.2} ${-h * 0.7} Q 0 ${-h * 0.45} ${w * 0.2} ${-h * 0.7}`} fill="none" stroke="#8a6538" strokeWidth={4} />
    <circle cx={0} cy={-h * 0.38} r={w * 0.17} fill="none" stroke="#8a6538" strokeWidth={4} />
  </g>
);

const Bottle: FC<{ x: number; y: number; h: number; fill: string }> = ({ x, y, h, fill }) => (
  <g transform={`translate(${x} ${y})`}>
    <path
      d={`M -17 0 L -17 ${-h * 0.62} Q -17 ${-h * 0.8} -7 ${-h * 0.88} L -7 ${-h} L 7 ${-h} L 7 ${-h * 0.88} Q 17 ${-h * 0.8} 17 ${-h * 0.62} L 17 0 Z`}
      fill={fill} stroke={INK} strokeWidth={4} strokeLinejoin="round"
    />
    <rect x={-9} y={-h - 9} width={18} height={12} rx={3} fill="#c8433c" stroke={INK} strokeWidth={3.5} />
    <rect x={-17} y={-h * 0.5} width={34} height={h * 0.26} fill="#f3e5c3" stroke={INK} strokeWidth={3} />
    <path d={`M -9 ${-h * 0.68} L -9 ${-14}`} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.45} />
  </g>
);

const Crate: FC<{ x: number; y: number; w: number; h: number; tone?: string }> = ({
  x, y, w, h, tone = '#a87f4e',
}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-h} width={w} height={h} rx={6} fill={tone} stroke={INK} strokeWidth={5} />
    {[0.3, 0.58, 0.84].map((f) => (
      <line key={f} x1={-w / 2} y1={-h * f} x2={w / 2} y2={-h * f} stroke="#7d5a33" strokeWidth={5} />
    ))}
    <rect x={-w / 2} y={-h} width={16} height={h} fill="#8a6538" stroke={INK} strokeWidth={3.5} />
    <rect x={w / 2 - 16} y={-h} width={16} height={h} fill="#8a6538" stroke={INK} strokeWidth={3.5} />
    <path d={`M ${-w / 2 + 16} ${-h} L ${w / 2 - 16} 0 M ${w / 2 - 16} ${-h} L ${-w / 2 + 16} 0`} stroke="#7d5a33" strokeWidth={5} opacity={0.7} />
  </g>
);

const Fireflies: FC<{ frame: number; ox: number; oy: number; count?: number; spreadX?: number; spreadY?: number; seed?: number }> = ({
  frame, ox, oy, count = 16, spreadX = 980, spreadY = 520, seed = 40,
}) => {
  const t = frame / 30;
  return (
    <g>
      {Array.from({ length: count }, (_, i) => {
        const bx = ox + rand(seed + i * 3) * spreadX;
        const by = oy + rand(seed + i * 3 + 1) * spreadY;
        const ph = rand(seed + i * 3 + 2) * Math.PI * 2;
        const cx = bx + Math.sin(t * range(seed + i, 0.35, 0.8) + ph) * 34;
        const cy = by + Math.cos(t * range(seed + i + 90, 0.3, 0.65) + ph) * 24;
        const glow = 0.3 + 0.7 * Math.abs(Math.sin(t * 1.15 + ph * 2));
        return (
          <g key={i} opacity={glow}>
            <circle cx={cx} cy={cy} r={13} fill="#ffe9a3" opacity={0.22} />
            <circle cx={cx} cy={cy} r={4.6} fill="#fff3c4" stroke={INK} strokeWidth={1.6} />
          </g>
        );
      })}
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* Shared defs (patterns / gradients / filters), ids prefixed pcbg-    */
/* ------------------------------------------------------------------ */

const BgDefs: FC = () => (
  <defs>
    <linearGradient id="pcbg-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#241d47" />
      <stop offset="34%" stopColor="#4a2c5e" />
      <stop offset="58%" stopColor="#8a4066" />
      <stop offset="78%" stopColor="#cf644e" />
      <stop offset="100%" stopColor="#f2a65a" />
    </linearGradient>
    <linearGradient id="pcbg-warmwash" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stopColor="#f2a65a" stopOpacity="0" />
      <stop offset="62%" stopColor="#e88a4e" stopOpacity="0.10" />
      <stop offset="100%" stopColor="#ffcf8a" stopOpacity="0.34" />
    </linearGradient>
    <radialGradient id="pcbg-moonglow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.85" />
      <stop offset="45%" stopColor="#ffe9a3" stopOpacity="0.30" />
      <stop offset="100%" stopColor="#ffe9a3" stopOpacity="0" />
    </radialGradient>
    <radialGradient id="pcbg-lampglow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stopColor="#ffedb8" stopOpacity="0.9" />
      <stop offset="55%" stopColor="#ffd98a" stopOpacity="0.32" />
      <stop offset="100%" stopColor="#ffd98a" stopOpacity="0" />
    </radialGradient>
    <linearGradient id="pcbg-hillfar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5a4076" />
      <stop offset="100%" stopColor="#3c2a56" />
    </linearGradient>
    <linearGradient id="pcbg-hillmid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3d3358" />
      <stop offset="100%" stopColor="#2a2144" />
    </linearGradient>
    <linearGradient id="pcbg-ground" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#3a5c42" />
      <stop offset="30%" stopColor="#2c4a36" />
      <stop offset="100%" stopColor="#16261c" />
    </linearGradient>
    <linearGradient id="pcbg-stone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#aeb8c2" />
      <stop offset="55%" stopColor="#8d97a5" />
      <stop offset="100%" stopColor="#6e7887" />
    </linearGradient>
    <linearGradient id="pcbg-windowwarm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ffe3a1" />
      <stop offset="60%" stopColor="#ffca72" />
      <stop offset="100%" stopColor="#e89a4e" />
    </linearGradient>
    <linearGradient id="pcbg-kwall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#f6e8c8" />
      <stop offset="52%" stopColor="#eedcae" />
      <stop offset="100%" stopColor="#e2c893" />
    </linearGradient>
    <linearGradient id="pcbg-wood" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#b07f4e" />
      <stop offset="100%" stopColor="#7d5a33" />
    </linearGradient>
    <linearGradient id="pcbg-shaft" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fff0bc" stopOpacity="0.55" />
      <stop offset="100%" stopColor="#fff0bc" stopOpacity="0.02" />
    </linearGradient>
    <linearGradient id="pcbg-bottomshade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#0d0b1c" stopOpacity="0" />
      <stop offset="100%" stopColor="#0d0b1c" stopOpacity="0.42" />
    </linearGradient>
    <linearGradient id="pcbg-duskglass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#5a4a86" />
      <stop offset="62%" stopColor="#c46a5e" />
      <stop offset="100%" stopColor="#f2b06a" />
    </linearGradient>

    {/* halftone dots for the sky */}
    <pattern id="pcbg-halftone" width="30" height="30" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="8" r="3.4" fill="#ffe9c9" />
      <circle cx="23" cy="23" r="2.4" fill="#ffe9c9" />
    </pattern>
    {/* brick courses with mortar */}
    <pattern id="pcbg-brick" width="132" height="56" patternUnits="userSpaceOnUse">
      <rect width="132" height="56" fill="#cbb59a" />
      <rect x="3" y="3" width="60" height="22" rx="3" fill="#a65a44" />
      <rect x="69" y="3" width="60" height="22" rx="3" fill="#9c5140" />
      <rect x="-30" y="31" width="60" height="22" rx="3" fill="#9c5140" />
      <rect x="36" y="31" width="60" height="22" rx="3" fill="#b06248" />
      <rect x="102" y="31" width="60" height="22" rx="3" fill="#a65a44" />
    </pattern>
    {/* ashlar stone blocks for the memorial wall */}
    <pattern id="pcbg-ashlar" width="190" height="92" patternUnits="userSpaceOnUse">
      <rect width="190" height="92" fill="#5d6775" />
      <rect x="4" y="4" width="88" height="40" rx="5" fill="#97a1ad" />
      <rect x="98" y="4" width="88" height="40" rx="5" fill="#8d97a5" />
      <rect x="-44" y="50" width="88" height="40" rx="5" fill="#8d97a5" />
      <rect x="50" y="50" width="88" height="40" rx="5" fill="#a2abb7" />
      <rect x="144" y="50" width="88" height="40" rx="5" fill="#97a1ad" />
    </pattern>
    {/* kitchen wall tiles */}
    <pattern id="pcbg-tile" width="76" height="76" patternUnits="userSpaceOnUse">
      <rect width="76" height="76" fill="#a8c4ae" />
      <rect x="3" y="3" width="70" height="70" rx="7" fill="#cfe3d0" />
      <rect x="3" y="3" width="70" height="20" rx="7" fill="#e6f2e4" opacity="0.75" />
    </pattern>
    {/* wallpaper sprigs, upper kitchen wall */}
    <pattern id="pcbg-wallpaper" width="92" height="92" patternUnits="userSpaceOnUse">
      <circle cx="24" cy="26" r="6" fill="#d9a05a" opacity="0.55" />
      <circle cx="24" cy="26" r="2.6" fill="#b06248" opacity="0.7" />
      <circle cx="68" cy="68" r="6" fill="#d9a05a" opacity="0.55" />
      <circle cx="68" cy="68" r="2.6" fill="#b06248" opacity="0.7" />
      <path d="M24 34 Q20 48 12 54 M68 76 Q64 88 56 92" stroke="#8aa87e" strokeWidth="3.4" fill="none" opacity="0.6" />
    </pattern>
    {/* red gingham curtain cloth */}
    <pattern id="pcbg-gingham" width="44" height="44" patternUnits="userSpaceOnUse">
      <rect width="44" height="44" fill="#fdf4e3" />
      <rect width="22" height="44" fill="#c8433c" opacity="0.42" />
      <rect width="44" height="22" fill="#c8433c" opacity="0.42" />
    </pattern>
    {/* awning canvas stripes */}
    <pattern id="pcbg-awning" width="92" height="40" patternUnits="userSpaceOnUse">
      <rect width="46" height="40" fill="#2e7f7a" />
      <rect x="46" width="46" height="40" fill="#f3e5c3" />
    </pattern>

    <filter id="pcbg-soft" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="7" />
    </filter>
    <filter id="pcbg-softer" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="16" />
    </filter>
  </defs>
);

/* ------------------------------------------------------------------ */
/* Plaque — stone memorial plaque. (x,y) is its CENTRE.                */
/* Base size 480x320 at scale 1. Self-contained (own defs), so the     */
/* coordinator can also drop it in as a close-up insert. One instance  */
/* is already embedded in the memorial wall at (1305, 965) scale 0.95  */
/* inside WorldBackground — do not place a second one there.           */
/* ------------------------------------------------------------------ */

export const Plaque: FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <defs>
      <linearGradient id="pcplaque-stone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#b6bfc9" />
        <stop offset="52%" stopColor="#939dab" />
        <stop offset="100%" stopColor="#707a89" />
      </linearGradient>
      <linearGradient id="pcplaque-face" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#a7b1bd" />
        <stop offset="100%" stopColor="#828d9c" />
      </linearGradient>
    </defs>
    {/* drop shadow on the wall */}
    <rect x={-232} y={-142} width={480} height={320} rx={26} fill="#141021" opacity={0.42} />
    {/* slab */}
    <rect x={-240} y={-160} width={480} height={320} rx={26} fill="url(#pcplaque-stone)" stroke={INK} strokeWidth={7} />
    {/* bevelled inner face */}
    <rect x={-212} y={-132} width={424} height={264} rx={18} fill="url(#pcplaque-face)" stroke="#5d6775" strokeWidth={4} />
    <rect x={-212} y={-132} width={424} height={264} rx={18} fill="none" stroke="#d3dae2" strokeWidth={2.4} opacity={0.65} transform="translate(0 3)" />
    {/* corner bolts */}
    {[[-196, -116], [196, -116], [-196, 116], [196, 116]].map(([cx, cy]) => (
      <g key={`${cx}-${cy}`}>
        <circle cx={cx} cy={cy} r={11} fill="#5d6775" stroke={INK} strokeWidth={3.6} />
        <line x1={cx - 6} y1={cy} x2={cx + 6} y2={cy} stroke="#39414d" strokeWidth={3.6} strokeLinecap="round" />
        <circle cx={cx - 3.5} cy={cy - 3.5} r={3} fill="#d3dae2" />
      </g>
    ))}
    {/* engraved can motif above the name */}
    <g stroke="#4c5563" strokeWidth={4.4} fill="none" strokeLinejoin="round" opacity={0.9}>
      <path d="M -30 -108 L 30 -108 L 26 -52 L -26 -52 Z" />
      <ellipse cx={0} cy={-108} rx={30} ry={8} />
      <path d="M -27 -84 Q 0 -74 27 -84" />
    </g>
    <g stroke="#d3dae2" strokeWidth={2} fill="none" opacity={0.55} transform="translate(0 2.6)">
      <path d="M -30 -108 L 30 -108 L 26 -52 L -26 -52 Z" />
    </g>
    {/* chiselled lettering: pale offset copy under the dark cut */}
    <g textAnchor="middle" fontFamily={SERIF}>
      <text x={0} y={24} fontSize={57} fontWeight={700} letterSpacing={3} fill="#d3dae2" opacity={0.75}>FREDRIC BAUR</text>
      <text x={0} y={21} fontSize={57} fontWeight={700} letterSpacing={3} fill="#39414d">FREDRIC BAUR</text>
      <g stroke="#4c5563" strokeWidth={3.6} strokeLinecap="round">
        <line x1={-128} y1={52} x2={-26} y2={52} />
        <line x1={26} y1={52} x2={128} y2={52} />
      </g>
      <path d="M 0 40 L 11 52 L 0 64 L -11 52 Z" fill="#4c5563" />
      <text x={0} y={118} fontSize={46} letterSpacing={6} fill="#d3dae2" opacity={0.75}>1930–2008</text>
      <text x={0} y={115} fontSize={46} letterSpacing={6} fill="#39414d">1930–2008</text>
    </g>
    {/* weathering: streaks + moss in the lower corners */}
    <path d="M -150 -132 Q -144 -40 -152 60" stroke="#6e7887" strokeWidth={9} fill="none" opacity={0.35} strokeLinecap="round" />
    <path d="M 168 -132 Q 174 -20 166 84" stroke="#6e7887" strokeWidth={7} fill="none" opacity={0.3} strokeLinecap="round" />
    <ellipse cx={-188} cy={124} rx={42} ry={14} fill="#4a7a52" opacity={0.55} />
    <ellipse cx={196} cy={128} rx={34} ry={11} fill="#3d6b4a" opacity={0.5} />
  </g>
);

/* ------------------------------------------------------------------ */
/* FAR layer (0.35): sky, stars, moon, clouds, distant hills + town.   */
/* Overscanned x -1100..4700 so the shifted layer always covers the    */
/* frame at both ends of the travel (and when zoomed out).             */
/* ------------------------------------------------------------------ */

const FarLayer: FC<{ frame: number }> = ({ frame }) => {
  const t = frame / 30;
  const cloudDrift = Math.sin(t * 0.07) * 26;
  const stars = Array.from({ length: 90 }, (_, i) => ({
    x: -300 + rand(500 + i * 3) * 3300,
    y: -60 + rand(501 + i * 3) * 760,
    r: range(502 + i * 3, 2, 4.6),
    tw: 0.35 + 0.65 * Math.abs(Math.sin(t * range(503 + i, 0.6, 1.6) + i)),
  }));
  // distant town: rooftops, church steeple, lit windows along y~1300
  const houses = Array.from({ length: 23 }, (_, i) => {
    const x = -260 + i * 152 + range(700 + i, -20, 20);
    const w = range(710 + i, 118, 168);
    const h = range(720 + i, 66, 152);
    return { x, w, h, seed: 730 + i };
  });
  return (
    <g>
      <rect x={-1100} y={-460} width={5800} height={1980} fill="url(#pcbg-sky)" />
      <rect x={-1100} y={-460} width={5800} height={1980} fill="url(#pcbg-warmwash)" />
      {/* halftone print texture over the sky, stronger up top */}
      <rect x={-1100} y={-460} width={5800} height={1250} fill="url(#pcbg-halftone)" opacity={0.16} />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff6da" opacity={s.tw * 0.9} />
      ))}
      {/* moon, high over the cemetery */}
      <circle cx={806} cy={338} r={330} fill="url(#pcbg-moonglow)" opacity={0.85 + Math.sin(t * 0.5) * 0.08} />
      <circle cx={806} cy={338} r={118} fill="#f7ead0" stroke={INK} strokeWidth={6} />
      <circle cx={762} cy={300} r={24} fill="#e3d2ac" opacity={0.8} />
      <circle cx={842} cy={378} r={17} fill="#e3d2ac" opacity={0.8} />
      <circle cx={822} cy={282} r={11} fill="#e3d2ac" opacity={0.7} />
      <path d="M 700 262 A 118 118 0 0 1 806 220" fill="none" stroke="#fffaf0" strokeWidth={9} strokeLinecap="round" opacity={0.8} />
      {/* halftone halo ring around the moon */}
      <circle cx={806} cy={338} r={162} fill="none" stroke="#ffe9c9" strokeWidth={13} strokeDasharray="0.1 24" strokeLinecap="round" opacity={0.30} />
      {/* dusk clouds: flat ink-rimmed bands */}
      <g transform={`translate(${cloudDrift} 0)`} fill="#3d2a58" stroke={INK} strokeWidth={5} strokeLinejoin="round" opacity={0.92}>
        <path d="M -80 520 Q 120 462 330 506 Q 520 470 640 522 Q 420 566 180 556 Q 20 560 -80 520 Z" />
        <path d="M 1050 430 Q 1250 380 1450 418 Q 1620 388 1740 436 Q 1520 476 1290 466 Q 1130 470 1050 430 Z" />
        <path d="M 2300 360 Q 2480 316 2660 350 Q 2810 324 2910 366 Q 2720 400 2510 392 Q 2370 396 2300 360 Z" opacity={0.75} />
      </g>
      <g transform={`translate(${-cloudDrift * 0.7} 0)`} fill="#6e3a63" opacity={0.85}>
        <path d="M 240 700 Q 430 656 620 692 Q 760 668 850 706 Q 660 740 450 732 Q 320 736 240 700 Z" />
        <path d="M 1560 640 Q 1730 600 1900 632 Q 2020 612 2100 646 Q 1940 676 1760 670 Q 1640 672 1560 640 Z" />
      </g>
      {/* birds heading home */}
      <g stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.8}>
        {[[430, 470], [520, 430], [606, 478], [1480, 520], [1570, 486]].map(([bx, by], i) => {
          const flap = Math.sin(t * 6 + i * 1.7) * 9;
          return <path key={i} d={`M ${bx - 26} ${by + flap} Q ${bx} ${by - 14} ${bx + 2} ${by} Q ${bx + 6} ${by - 14} ${bx + 30} ${by + flap}`} />;
        })}
      </g>
      {/* far hills */}
      <path
        d="M -1100 1420 Q -500 1180 60 1288 Q 520 1170 980 1270 Q 1450 1160 1980 1264 Q 2520 1176 3060 1272 Q 3600 1180 4700 1300 L 4700 1960 L -1100 1960 Z"
        fill="url(#pcbg-hillfar)"
      />
      {/* distant town silhouette on the far hill */}
      <g fill="#33254e">
        {houses.map((hs, i) => (
          <g key={i}>
            <rect x={hs.x} y={1318 - hs.h} width={hs.w} height={hs.h} />
            <path d={`M ${hs.x - 8} ${1318 - hs.h} L ${hs.x + hs.w / 2} ${1318 - hs.h - hs.w * 0.42} L ${hs.x + hs.w + 8} ${1318 - hs.h} Z`} />
            {rand(hs.seed) > 0.25 && (
              <rect x={hs.x + hs.w * 0.22} y={1318 - hs.h * 0.62} width={15} height={21} fill="#ffd98a" opacity={0.9} />
            )}
            {rand(hs.seed + 40) > 0.35 && (
              <rect x={hs.x + hs.w * 0.58} y={1318 - hs.h * 0.4} width={15} height={21} fill="#ffca72" opacity={0.85} />
            )}
            {rand(hs.seed + 80) > 0.5 && (
              <rect x={hs.x + hs.w * 0.4} y={1318 - hs.h - hs.w * 0.34} width={17} height={44} />
            )}
          </g>
        ))}
        {/* church steeple */}
        <g>
          <rect x={1236} y={1030} width={74} height={288} />
          <path d="M 1224 1032 L 1273 902 L 1322 1032 Z" />
          <rect x={1268} y={856} width={9} height={52} />
          <rect x={1252} y={872} width={42} height={9} />
          <rect x={1258} y={1096} width={30} height={58} rx={15} fill="#ffd98a" opacity={0.95} />
        </g>
        {/* water tower, small-town America */}
        <g stroke="#33254e" strokeWidth={13}>
          <line x1={2760} y1={1318} x2={2796} y2={1120} />
          <line x1={2900} y1={1318} x2={2864} y2={1120} />
          <line x1={2772} y1={1240} x2={2888} y2={1240} />
        </g>
        <path d="M 2740 1124 Q 2830 1044 2920 1124 L 2904 1178 L 2756 1178 Z" fill="#33254e" />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* MID layer (0.65): nearer hill, back fence + tombstone row, distant  */
/* rooftops behind the street, power poles + sagging wires.            */
/* ------------------------------------------------------------------ */

const MidLayer: FC<{ frame: number }> = ({ frame }) => {
  const t = frame / 30;
  const backStones = Array.from({ length: 15 }, (_, i) => ({
    x: -160 + i * 118 + range(900 + i, -26, 26),
    y: 1452 + range(910 + i, -16, 20),
    w: range(920 + i, 58, 92),
    h: range(930 + i, 96, 168),
    rot: range(940 + i, -6, 6),
    kind: (['round', 'slab', 'cross', 'round'] as const)[i % 4],
  }));
  return (
    <g>
      {/* nearer hill shoulder */}
      <path
        d="M -900 1560 Q -300 1330 320 1418 Q 860 1338 1420 1426 Q 2050 1346 2680 1430 Q 3350 1352 4400 1460 L 4400 2000 L -900 2000 Z"
        fill="url(#pcbg-hillmid)"
      />
      {/* pine silhouettes on the shoulder */}
      <g fill="#241a3d">
        {[[-420, 1420, 300], [-250, 1396, 380], [1180, 1406, 330], [1350, 1388, 410], [3050, 1410, 340], [3560, 1396, 400]].map(([x, y, h], i) => (
          <path
            key={i}
            d={`M ${x} ${y - h} L ${x + h * 0.2} ${y - h * 0.55} L ${x + h * 0.1} ${y - h * 0.55} L ${x + h * 0.26} ${y - h * 0.22} L ${x + h * 0.12} ${y - h * 0.22} L ${x + h * 0.12} ${y} L ${x - h * 0.12} ${y} L ${x - h * 0.12} ${y - h * 0.22} L ${x - h * 0.26} ${y - h * 0.22} L ${x - h * 0.1} ${y - h * 0.55} L ${x - h * 0.2} ${y - h * 0.55} Z`}
          />
        ))}
      </g>
      {/* back row of the cemetery: fence + smaller crooked stones */}
      <FenceRun x0={-320} x1={1720} y={1466} h={168} tone="#1d1832" postEvery={340} />
      {backStones.map((s, i) => (
        <Tombstone key={i} {...s} tone="#6e7688" seed={950 + i} />
      ))}
      <BareTree x={-330} y={1478} h={760} tone="#241a3d" />
      {/* rooftops behind the grocery street */}
      <g fill="#2e2349" stroke={INK} strokeWidth={4.5} strokeLinejoin="round">
        <path d="M 1760 1460 L 1760 1080 L 1990 1080 L 1990 1460 Z" />
        <path d="M 1742 1084 L 1875 972 L 2008 1084 Z" />
        <rect x={1928} y={930} width={44} height={96} />
        <path d="M 2050 1460 L 2050 1140 L 2330 1140 L 2330 1460 Z" />
        <path d="M 2032 1144 L 2190 1036 L 2348 1144 Z" />
        <path d="M 2400 1460 L 2400 1180 L 2620 1180 L 2620 1460 Z" />
        <path d="M 2384 1184 L 2510 1092 L 2636 1184 Z" />
      </g>
      <g fill="#ffd98a">
        {[[1820, 1160], [1906, 1240], [2130, 1226], [2236, 1310], [2470, 1260], [2546, 1340]].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width={34} height={48} rx={4} opacity={0.88} stroke={INK} strokeWidth={3.5} />
        ))}
      </g>
      {/* power poles + sagging wires across the street sky */}
      <g stroke="#1d1832" strokeLinecap="round">
        {[1620, 2260, 2900].map((x) => (
          <g key={x}>
            <line x1={x} y1={1470} x2={x} y2={760} strokeWidth={17} />
            <line x1={x - 86} y1={806} x2={x + 86} y2={806} strokeWidth={13} />
            <line x1={x - 64} y1={872} x2={x + 64} y2={872} strokeWidth={11} />
          </g>
        ))}
        <g fill="none" strokeWidth={5.5} opacity={0.9}>
          <path d="M 1534 806 Q 1940 920 2174 806" />
          <path d="M 1706 806 Q 1940 906 2346 806" />
          <path d="M 2174 806 Q 2580 920 2814 806" />
          <path d="M 2346 806 Q 2580 906 2986 806" />
          <path d="M 1556 872 Q 1940 966 2196 872" />
          <path d="M 2196 872 Q 2580 966 2836 872" />
        </g>
      </g>
      {/* a couple of fireflies already drifting at mid depth */}
      <Fireflies frame={frame} ox={-60} oy={980} count={9} spreadX={1250} spreadY={400} seed={120} />
      {/* haze band where mid meets ground */}
      <rect x={-900} y={1380} width={5300} height={170} fill="#f2a65a" opacity={0.07 + Math.sin(t * 0.4) * 0.015} filter="url(#pcbg-softer)" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* SET PLANE (1.00): architecture + front scenery, registered with     */
/* the characters. Cemetery -> memorial wall -> grocery -> kitchen.    */
/* ------------------------------------------------------------------ */

const CemeterySet: FC<{ frame: number }> = ({ frame }) => {
  const tufts = Array.from({ length: 34 }, (_, i) => ({
    x: -420 + rand(1100 + i * 3) * 1750,
    y: 1510 + rand(1101 + i * 3) * 360,
    s: range(1102 + i * 3, 0.7, 1.5),
    seed: 1150 + i,
  }));
  const leaves = Array.from({ length: 26 }, (_, i) => ({
    x: -200 + rand(1200 + i * 3) * 1500,
    y: 1540 + rand(1201 + i * 3) * 330,
    r: range(1202 + i * 3, 7, 15),
    fill: ['#c46a3c', '#d9a05a', '#a6533a'][i % 3],
  }));
  return (
    <g>
      {/* front hill / ground, crest at ~y1500 on the left third */}
      <path
        d="M -700 1568 Q -240 1452 260 1492 Q 700 1440 1120 1506 Q 1330 1536 1500 1548 L 1500 2140 L -700 2140 Z"
        fill="url(#pcbg-ground)" stroke={INK} strokeWidth={6} strokeLinejoin="round"
      />
      {/* mown stripes + texture flecks on the grass */}
      <g opacity={0.16} fill="#7fae7e">
        <path d="M -700 1620 Q 200 1540 1120 1600 L 1120 1664 Q 200 1604 -700 1690 Z" />
        <path d="M -700 1780 Q 200 1706 1120 1766 L 1120 1846 Q 200 1786 -700 1872 Z" />
      </g>
      {leaves.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx={l.r} ry={l.r * 0.45} fill={l.fill} opacity={0.75} transform={`rotate(${i * 37} ${l.x} ${l.y})`} />
      ))}
      {/* winding path from the gate down toward camera */}
      <path
        d="M 588 1508 Q 540 1660 470 1790 Q 410 1900 380 2140 L 760 2140 Q 700 1880 664 1740 Q 634 1610 660 1512 Q 624 1496 588 1508 Z"
        fill="#c9b18a" stroke={INK} strokeWidth={5.5} strokeLinejoin="round"
      />
      <g fill="#bfa87e" stroke="#a68d5f" strokeWidth={2.6}>
        {[[612, 1572, 52], [586, 1668, 66], [548, 1776, 80], [520, 1906, 96], [512, 2040, 110]].map(([x, y, w], i) => (
          <ellipse key={i} cx={x} cy={y} rx={w} ry={w * 0.3} />
        ))}
      </g>
      {/* front fence segments flanking the gate (centre kept open) */}
      <FenceRun x0={-520} x1={520} y={1534} h={226} postEvery={346} />
      <FenceRun x0={716} x1={1160} y={1544} h={226} postEvery={296} />
      {/* gate posts with stone caps + lanterns */}
      {[560, 688].map((x) => (
        <g key={x}>
          <rect x={x - 30} y={1252} width={60} height={288} rx={9} fill="url(#pcbg-stone)" stroke={INK} strokeWidth={5.5} />
          <path d={`M ${x - 42} 1256 L ${x} 1206 L ${x + 42} 1256 Z`} fill="#5d6775" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <circle cx={x} cy={1318} r={44} fill="url(#pcbg-lampglow)" opacity={0.85} />
          <rect x={x - 19} y={1292} width={38} height={52} rx={8} fill="#ffca72" stroke={INK} strokeWidth={4.5} />
          <path d={`M ${x - 25} 1294 L ${x} 1272 L ${x + 25} 1294 Z`} fill="#232038" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
          <line x1={x} y1={1292} x2={x} y2={1344} stroke={INK} strokeWidth={3.4} />
        </g>
      ))}
      {/* hero tree framing the right of the cemetery frame */}
      <BareTree x={946} y={1536} h={1010} />
      {/* owl silhouette on a limb */}
      <g transform="translate(772 822)" fill="#1d1832" stroke={INK} strokeWidth={4}>
        <ellipse cx={0} cy={0} rx={30} ry={42} />
        <path d="M -26 -30 L -34 -56 L -8 -40 M 26 -30 L 34 -56 L 8 -40" fill="none" strokeLinecap="round" />
        <circle cx={-11} cy={-16} r={6.5} fill="#ffe9a3" stroke="none" />
        <circle cx={11} cy={-16} r={6.5} fill="#ffe9a3" stroke="none" />
      </g>
      {/* front tombstones: big at the edges, low in the centre */}
      <Tombstone x={118} y={1562} w={176} h={330} rot={-4} kind="round" tone="#98a2b0" seed={11} />
      <Tombstone x={322} y={1546} w={128} h={252} rot={3.5} kind="cross" tone="#8d97a5" seed={12} />
      <Tombstone x={452} y={1588} w={104} h={158} rot={-2} kind="slab" tone="#7e8896" seed={13} />
      <Tombstone x={852} y={1576} w={118} h={268} rot={2.5} kind="obelisk" tone="#939dab" seed={14} />
      <Tombstone x={1032} y={1606} w={150} h={286} rot={-3} kind="round" tone="#8d97a5" seed={15} />
      <Tombstone x={-160} y={1580} w={150} h={292} rot={4} kind="round" tone="#8d97a5" seed={16} />
      {/* flowers left at a grave, small vase + blooms */}
      <g transform="translate(196 1578)">
        <path d="M -17 0 L -11 -44 L 11 -44 L 17 0 Z" fill="#7a8a99" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        {[-20, -7, 7, 20].map((dx, i) => (
          <g key={i}>
            <line x1={0} y1={-42} x2={dx} y2={-84 - (i % 2) * 14} stroke="#3d6b4a" strokeWidth={4.5} strokeLinecap="round" />
            <circle cx={dx} cy={-90 - (i % 2) * 14} r={12} fill={i % 2 ? '#e8e3f2' : '#d96a7a'} stroke={INK} strokeWidth={3.6} />
            <circle cx={dx} cy={-90 - (i % 2) * 14} r={4.4} fill="#f2c14e" />
          </g>
        ))}
      </g>
      {/* rocks + mushrooms */}
      <g fill="#6e7887" stroke={INK} strokeWidth={4}>
        <path d="M 700 1620 Q 736 1578 786 1604 Q 806 1632 780 1650 L 716 1650 Q 692 1640 700 1620 Z" />
        <path d="M 60 1706 Q 92 1672 134 1692 Q 150 1716 128 1730 L 76 1730 Q 54 1722 60 1706 Z" />
      </g>
      {[[812, 1662], [846, 1676], [240, 1660]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <rect x={-7} y={-26} width={14} height={26} rx={6} fill="#f3e5c3" stroke={INK} strokeWidth={3.6} />
          <path d="M -26 -24 A 26 20 0 0 1 26 -24 Z" fill="#c8433c" stroke={INK} strokeWidth={4} />
          <circle cx={-9} cy={-34} r={4.6} fill="#fdf4e3" />
          <circle cx={9} cy={-30} r={3.6} fill="#fdf4e3" />
        </g>
      ))}
      {tufts.map((g, i) => (
        <GrassTuft key={i} {...g} tone={i % 3 ? '#3d6b4a' : '#54855c'} />
      ))}
      <Fireflies frame={frame} ox={30} oy={1080} count={15} spreadX={1020} spreadY={430} seed={200} />
    </g>
  );
};

const MemorialSet: FC<{ frame: number }> = ({ frame }) => {
  const t = frame / 30;
  return (
    <g>
      {/* stone memorial wall, plaque embedded centre */}
      <rect x={1076} y={742} width={452} height={806} fill="url(#pcbg-ashlar)" stroke={INK} strokeWidth={6.5} />
      <rect x={1076} y={742} width={452} height={806} fill="#2a2144" opacity={0.14} />
      {/* cap stones + pillars */}
      <rect x={1058} y={700} width={488} height={52} rx={12} fill="url(#pcbg-stone)" stroke={INK} strokeWidth={6} />
      {[1076, 1528].map((x) => (
        <g key={x}>
          <rect x={x - 34} y={742} width={68} height={806} fill="url(#pcbg-stone)" stroke={INK} strokeWidth={6} />
          <path d={`M ${x - 48} 706 L ${x} 648 L ${x + 48} 706 Z`} fill="#5d6775" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
          <circle cx={x} cy={632} r={17} fill="#8d97a5" stroke={INK} strokeWidth={5} />
        </g>
      ))}
      {/* ivy creeping over the wall corners */}
      <g fill="#3d6b4a" stroke={INK} strokeWidth={3.4}>
        {Array.from({ length: 22 }, (_, i) => {
          const side = i % 2 === 0;
          const cx = side ? 1104 + rand(1300 + i) * 120 : 1400 + rand(1300 + i) * 104;
          const cy = 756 + rand(1320 + i) * (side ? 420 : 300);
          return <ellipse key={i} cx={cx} cy={cy} rx={range(1340 + i, 15, 27)} ry={range(1360 + i, 11, 19)} opacity={0.92} transform={`rotate(${i * 29} ${cx} ${cy})`} />;
        })}
      </g>
      <Plaque x={1305} y={965} scale={0.95} />
      {/* plinth, wreath, candles, flowers at the base */}
      <rect x={1120} y={1478} width={372} height={70} rx={10} fill="url(#pcbg-stone)" stroke={INK} strokeWidth={5.5} />
      <g transform="translate(1305 1396)">
        <circle r={64} fill="none" stroke="#3d6b4a" strokeWidth={30} />
        <circle r={64} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="4 14" opacity={0.5} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * 64} cy={Math.sin(a) * 64} r={13} fill={i % 2 ? '#e8e3f2' : '#d96a7a'} stroke={INK} strokeWidth={3.4} />;
        })}
        <path d="M -8 66 L -34 116 L -6 104 L 4 128 L 16 102 L 40 112 L 14 64 Z" fill="#c8433c" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      </g>
      {[1168, 1214, 1396, 1442].map((x, i) => (
        <g key={x} transform={`translate(${x} 1478)`}>
          <rect x={-15} y={-58 - (i % 2) * 22} width={30} height={58 + (i % 2) * 22} rx={6} fill="#f6ecd7" stroke={INK} strokeWidth={4} />
          <circle cx={0} cy={-76 - (i % 2) * 22} r={26} fill="url(#pcbg-lampglow)" opacity={0.8 + Math.sin(t * 9 + i * 2.1) * 0.16} />
          <path d={`M 0 ${-92 - (i % 2) * 22} Q 9 ${-74 - (i % 2) * 22} 0 ${-62 - (i % 2) * 22} Q -9 ${-74 - (i % 2) * 22} 0 ${-92 - (i % 2) * 22} Z`} fill="#ffb84e" stroke={INK} strokeWidth={3} />
        </g>
      ))}
      {/* hedge + path continuing right toward the street */}
      <path d="M 1040 1548 Q 1300 1508 1560 1544 L 1560 1620 Q 1300 1584 1040 1624 Z" fill="#2c4a36" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 12 }, (_, i) => (
        <GrassTuft key={i} x={1080 + i * 42 + range(1400 + i, -10, 10)} y={1596 + range(1420 + i, -8, 26)} s={0.95} seed={1450 + i} />
      ))}
      <Fireflies frame={frame} ox={1090} oy={900} count={7} spreadX={420} spreadY={480} seed={300} />
    </g>
  );
};

const GrocerySet: FC<{ frame: number }> = ({ frame }) => {
  const t = frame / 30;
  const signSway = Math.sin(t * 1.25) * 3.2;
  const shelfRows = [1078, 1218, 1358];
  return (
    <g>
      {/* sidewalk + curb + street in front of the store */}
      <path d="M 1500 1544 L 2200 1544 L 2260 2140 L 1440 2140 Z" fill="#8d8a96" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <g stroke="#5f5c6e" strokeWidth={5}>
        <line x1={1488} y1={1680} x2={2216} y2={1680} />
        <line x1={1472} y1={1846} x2={2236} y2={1846} />
        <line x1={1700} y1={1544} x2={1672} y2={2140} />
        <line x1={1960} y1={1544} x2={1976} y2={2140} />
      </g>
      <path d="M 1440 1960 L 2260 1960 L 2260 2140 L 1440 2140 Z" fill="#3c3a4a" opacity={0.55} />
      {/* brick facade */}
      <rect x={1546} y={512} width={618} height={1040} fill="url(#pcbg-brick)" stroke={INK} strokeWidth={7} />
      <rect x={1546} y={512} width={618} height={1040} fill="#3d2a58" opacity={0.13} />
      {/* parapet + cornice */}
      <rect x={1528} y={462} width={654} height={58} rx={10} fill="#7a4636" stroke={INK} strokeWidth={6.5} />
      <rect x={1546} y={520} width={618} height={26} fill="#5d6775" stroke={INK} strokeWidth={4.5} />
      {/* painted fascia sign */}
      <rect x={1576} y={566} width={558} height={132} rx={14} fill="#f3e5c3" stroke={INK} strokeWidth={6.5} />
      <rect x={1592} y={582} width={526} height={100} rx={9} fill="none" stroke="#c8433c" strokeWidth={4.5} />
      <text x={1855} y={652} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={72} letterSpacing={10} fill="#7a2e2a">GROCERY</text>
      <text x={1855} y={688} textAnchor="middle" fontFamily={SANS} fontSize={27} letterSpacing={7} fill="#5d4a33">DRY GOODS · EST. 1960</text>
      {/* striped awning with scalloped valance over the window */}
      <g stroke={INK} strokeLinejoin="round">
        <path d="M 1588 838 L 1972 838 L 2012 958 L 1552 958 Z" fill="url(#pcbg-awning)" strokeWidth={6} />
        <path d="M 1552 958 L 2012 958 L 2012 992 Q 1974 1028 1936 992 Q 1898 1028 1860 992 Q 1822 1028 1784 992 Q 1746 1028 1708 992 Q 1670 1028 1632 992 Q 1594 1028 1556 992 Z" fill="url(#pcbg-awning)" strokeWidth={5.5} />
        <path d="M 1588 838 L 1972 838 L 1984 874 L 1578 874 Z" fill="#ffffff" opacity={0.22} stroke="none" />
      </g>
      {/* big shop window: warm interior, stocked shelves */}
      <g>
        <rect x={1596} y={1006} width={368} height={446} rx={10} fill="url(#pcbg-windowwarm)" stroke={INK} strokeWidth={8} />
        <rect x={1596} y={1006} width={368} height={446} rx={10} fill="#ffedb8" opacity={0.10 + Math.sin(t * 2.2) * 0.025} />
        {shelfRows.map((y, r) => (
          <g key={y}>
            <rect x={1612} y={y + 66} width={336} height={15} fill="#7d5a33" stroke={INK} strokeWidth={4} />
            {Array.from({ length: 6 }, (_, i) => {
              const x = 1652 + i * 56;
              const kind = (i + r) % 3;
              return kind === 0 ? (
                <Jar key={i} x={x} y={y + 66} w={42} h={74} fill={['#d96a4e', '#7fae7e', '#e8b84e'][r]} lid="#7a2e2a" />
              ) : kind === 1 ? (
                <Tin key={i} x={x} y={y + 66} w={40} h={68} fill={['#2e7f7a', '#c8433c', '#e8a13c'][r]} />
              ) : (
                <Bottle key={i} x={x} y={y + 66} h={86} fill={['#5a7a4a', '#8a5a8e', '#b06248'][r]} />
              );
            })}
          </g>
        ))}
        {/* mullions + glass reflection */}
        <g stroke={INK} strokeWidth={9}>
          <line x1={1780} y1={1006} x2={1780} y2={1452} />
          <line x1={1596} y1={1150} x2={1964} y2={1150} strokeWidth={7} />
        </g>
        <path d="M 1640 1452 L 1830 1006 L 1922 1006 L 1732 1452 Z" fill="#ffffff" opacity={0.16} />
        <path d="M 1860 1452 L 1964 1210 L 1964 1452 Z" fill="#ffffff" opacity={0.12} />
        {/* hand-lettered window card */}
        <g transform="translate(1886 1366) rotate(-4)">
          <rect x={-72} y={-46} width={144} height={92} rx={7} fill="#fdf4e3" stroke={INK} strokeWidth={4.5} />
          <text x={0} y={-8} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={31} fill="#7a2e2a">FRESH</text>
          <text x={0} y={30} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={31} fill="#7a2e2a">EGGS 49¢</text>
        </g>
      </g>
      {/* door with glass, OPEN sign, step */}
      <g>
        <rect x={2006} y={884} width={132} height={668} rx={10} fill="#2e6b66" stroke={INK} strokeWidth={7} />
        <rect x={2026} y={912} width={92} height={330} rx={8} fill="url(#pcbg-windowwarm)" stroke={INK} strokeWidth={5.5} />
        <path d="M 2040 1242 L 2096 912 L 2118 912 L 2062 1242 Z" fill="#ffffff" opacity={0.18} />
        <rect x={2026} y={1282} width={92} height={236} rx={8} fill="none" stroke="#1f4a46" strokeWidth={6} />
        <circle cx={2106} cy={1270} r={13} fill="#e8c96a" stroke={INK} strokeWidth={4.5} />
        <g transform="translate(2072 1062) rotate(3)">
          <rect x={-52} y={-30} width={104} height={60} rx={8} fill="#fdf4e3" stroke={INK} strokeWidth={4.5} />
          <text x={0} y={13} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={36} letterSpacing={3} fill="#2e6b66">OPEN</text>
        </g>
        <rect x={1988} y={1552} width={168} height={34} rx={7} fill="#8d97a5" stroke={INK} strokeWidth={5} />
      </g>
      {/* hanging sign on an iron bracket, swaying */}
      <g>
        <path d="M 1562 548 L 1562 676 M 1562 564 Q 1430 530 1378 578" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
        <circle cx={1562} cy={548} r={15} fill="#232038" stroke={INK} strokeWidth={4.5} />
        <g transform={`rotate(${signSway} 1364 586)`}>
          <line x1={1324} y1={582} x2={1324} y2={626} stroke={INK} strokeWidth={6} />
          <line x1={1404} y1={582} x2={1404} y2={626} stroke={INK} strokeWidth={6} />
          <rect x={1268} y={626} width={192} height={184} rx={16} fill="#2e6b66" stroke={INK} strokeWidth={6.5} />
          <rect x={1283} y={641} width={162} height={154} rx={11} fill="none" stroke="#f3e5c3" strokeWidth={4} />
          <Tin x={1364} y={730} w={54} h={70} fill="#c8433c" band="#f3e5c3" />
          <text x={1364} y={782} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={29} letterSpacing={2} fill="#f3e5c3">GROCERY</text>
        </g>
      </g>
      {/* poster pasted on the brick */}
      <g transform="translate(1656 762) rotate(-3)">
        <rect x={-44} y={-58} width={88} height={116} rx={5} fill="#e8dcc0" stroke={INK} strokeWidth={4} />
        <text x={0} y={-22} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={30} fill="#c8433c">SALE</text>
        <circle cx={0} cy={16} r={21} fill="#e8a13c" stroke={INK} strokeWidth={3.6} />
        <line x1={-28} y1={48} x2={28} y2={48} stroke="#8a7a5c" strokeWidth={5} strokeLinecap="round" />
      </g>
      {/* street lamp between memorial and store */}
      <g>
        <circle cx={1546} cy={716} r={150} fill="url(#pcbg-lampglow)" opacity={0.8} />
        <path d="M 1546 1552 L 1546 780" stroke="#232038" strokeWidth={19} strokeLinecap="round" />
        <path d="M 1510 1552 L 1582 1552 L 1568 1470 L 1524 1470 Z" fill="#232038" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <path d="M 1504 782 L 1588 782 L 1566 692 L 1526 692 Z" fill="#ffca72" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        <path d="M 1492 696 L 1546 648 L 1600 696 Z" fill="#232038" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <line x1={1546} y1={692} x2={1546} y2={782} stroke={INK} strokeWidth={4.5} />
      </g>
      {/* crates, sacks, milk bottles by the window */}
      <Crate x={1664} y={1556} w={168} h={118} />
      <Crate x={1676} y={1440} w={146} h={104} tone="#b98d58" />
      <g fill="#e8a13c" stroke={INK} strokeWidth={4}>
        {[[1630, 1330], [1676, 1318], [1720, 1332], [1654, 1298], [1698, 1296]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={25} />
        ))}
      </g>
      <PaperBag x={1826} y={1558} w={104} h={150} rot={-3} />
      <PaperBag x={1922} y={1558} w={92} h={128} tone="#bd9258" rot={3} />
      {[1992, 2032].map((x) => (
        <g key={x} transform={`translate(${x} 1558)`}>
          <path d="M -19 0 L -19 -78 Q -19 -98 -8 -106 L -8 -124 L 8 -124 L 8 -106 Q 19 -98 19 -78 L 19 0 Z" fill="#fdf4e3" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
          <rect x={-10} y={-134} width={20} height={13} rx={4} fill="#c8433c" stroke={INK} strokeWidth={3.6} />
        </g>
      ))}
      {/* chalkboard A-frame */}
      <g transform="translate(1568 1558)">
        <path d="M -62 0 L -44 -168 L 44 -168 L 62 0 Z" fill="#2c3a36" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M -62 0 L -44 -168 L 44 -168 L 62 0" fill="none" stroke="#a87f4e" strokeWidth={10} />
        <text x={0} y={-118} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={29} fill="#f3e5c3">TODAY</text>
        <line x1={-32} y1={-92} x2={32} y2={-92} stroke="#f3e5c3" strokeWidth={4.5} strokeLinecap="round" opacity={0.8} />
        <line x1={-26} y1={-64} x2={26} y2={-64} stroke="#f3e5c3" strokeWidth={4.5} strokeLinecap="round" opacity={0.65} />
        <text x={0} y={-26} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={27} fill="#ffd98a">10¢ OFF</text>
      </g>
    </g>
  );
};

const KitchenSet: FC<{ frame: number }> = ({ frame }) => {
  const t = frame / 30;
  const lampSway = Math.sin(t * 1.05) * 2.4;
  const curtainSway = Math.sin(t * 0.85) * 1.6;
  // checkerboard floor in perspective: rows compress toward the cabinets
  const floorRows = [1692, 1752, 1826, 1920, 2050];
  const floorCols = 9;
  const floorX = (col: number, row: number): number => {
    const f = col / floorCols;
    const spread = 1 + row * 0.055;
    return 2700 + (2160 + f * 1080 - 2700) * spread;
  };
  return (
    <g>
      {/* dollhouse divider: brick side wall of the house, cut away */}
      <rect x={2140} y={-460} width={56} height={2600} fill="url(#pcbg-brick)" stroke={INK} strokeWidth={6.5} />
      <rect x={2140} y={-460} width={18} height={2600} fill="#3d2a58" opacity={0.35} />
      {/* interior wall: wallpaper above, mint tile below (overscanned right) */}
      <rect x={2196} y={-460} width={1620} height={1960} fill="url(#pcbg-kwall)" />
      <rect x={2196} y={-460} width={1620} height={1180} fill="url(#pcbg-wallpaper)" />
      <rect x={2196} y={1160} width={1620} height={340} fill="url(#pcbg-tile)" />
      <rect x={2196} y={1146} width={1620} height={22} fill="#2e6b66" stroke={INK} strokeWidth={4.5} />
      <rect x={2196} y={-460} width={1620} height={1960} fill="none" stroke={INK} strokeWidth={6} />
      {/* warm interior light wash */}
      <ellipse cx={2720} cy={760} rx={760} ry={820} fill="url(#pcbg-lampglow)" opacity={0.5} />

      {/* fridge at the left edge, magnets + note */}
      <g>
        <rect x={2224} y={742} width={196} height={950} rx={30} fill="#e9e2d0" stroke={INK} strokeWidth={7} />
        <rect x={2224} y={742} width={196} height={300} rx={30} fill="#f4ecd9" stroke={INK} strokeWidth={5.5} />
        <rect x={2384} y={806} width={17} height={150} rx={8} fill="#9aa3ad" stroke={INK} strokeWidth={4} />
        <rect x={2384} y={1106} width={17} height={220} rx={8} fill="#9aa3ad" stroke={INK} strokeWidth={4} />
        <path d="M 2260 790 L 2260 1620" stroke="#ffffff" strokeWidth={15} strokeLinecap="round" opacity={0.55} />
        <g transform="translate(2306 908) rotate(-4)">
          <rect x={-46} y={-58} width={92} height={116} rx={5} fill="#fdf4e3" stroke={INK} strokeWidth={4} />
          <line x1={-30} y1={-30} x2={30} y2={-30} stroke="#8a7a5c" strokeWidth={5} strokeLinecap="round" />
          <line x1={-30} y1={-6} x2={22} y2={-6} stroke="#8a7a5c" strokeWidth={5} strokeLinecap="round" />
          <line x1={-30} y1={18} x2={28} y2={18} stroke="#8a7a5c" strokeWidth={5} strokeLinecap="round" />
        </g>
        {[[2268, 824, '#c8433c'], [2344, 800, '#2e7f7a'], [2288, 1010, '#e8a13c'], [2360, 1044, '#c8433c']].map(([x, y, c], i) => (
          <circle key={i} cx={x as number} cy={y as number} r={13} fill={c as string} stroke={INK} strokeWidth={3.8} />
        ))}
        <text x={2322} y={1608} textAnchor="middle" fontFamily={SANS} fontSize={25} letterSpacing={4} fill="#8a7a5c">FRIGIDAIRE</text>
      </g>
      {/* wall clock above the fridge */}
      <g transform="translate(2322 500)">
        <circle r={96} fill="#fdf4e3" stroke={INK} strokeWidth={8} />
        <circle r={78} fill="none" stroke="#c8433c" strokeWidth={5} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <line key={i} x1={Math.cos(a) * 62} y1={Math.sin(a) * 62} x2={Math.cos(a) * 74} y2={Math.sin(a) * 74} stroke={INK} strokeWidth={5} strokeLinecap="round" />;
        })}
        <line x1={0} y1={0} x2={-34} y2={-30} stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <line x1={0} y1={0} x2={16} y2={-58} stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <circle r={9} fill="#c8433c" stroke={INK} strokeWidth={3.6} />
      </g>

      {/* window with dusk outside, gingham curtains, sill herbs */}
      <g>
        <rect x={2472} y={404} width={392} height={576} rx={14} fill="url(#pcbg-duskglass)" stroke={INK} strokeWidth={9} />
        {/* rooftops + moon seen through the glass */}
        <circle cx={2786} cy={492} r={40} fill="#f7ead0" stroke={INK} strokeWidth={4.5} />
        <path d="M 2472 980 L 2472 896 L 2560 896 L 2560 856 L 2652 856 L 2652 916 L 2752 916 L 2752 868 L 2864 868 L 2864 980 Z" fill="#3c2a56" opacity={0.92} />
        <g fill="#ffd98a">
          {[[2508, 922], [2596, 884], [2696, 934], [2786, 896], [2830, 934]].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width={22} height={30} rx={3} opacity={0.92} />
          ))}
        </g>
        <g stroke={INK} strokeWidth={10}>
          <line x1={2668} y1={404} x2={2668} y2={980} />
          <line x1={2472} y1={692} x2={2864} y2={692} strokeWidth={8} />
        </g>
        <path d="M 2520 980 L 2660 404 L 2724 404 L 2584 980 Z" fill="#ffffff" opacity={0.13} />
        {/* curtain rod + swaying gingham curtains */}
        <line x1={2436} y1={376} x2={2900} y2={376} stroke={INK} strokeWidth={11} strokeLinecap="round" />
        <circle cx={2436} cy={376} r={17} fill="#c8433c" stroke={INK} strokeWidth={4.5} />
        <circle cx={2900} cy={376} r={17} fill="#c8433c" stroke={INK} strokeWidth={4.5} />
        <g transform={`rotate(${curtainSway} 2472 384)`}>
          <path d="M 2448 384 L 2606 384 Q 2578 560 2596 720 Q 2562 760 2546 700 Q 2528 850 2566 1006 Q 2496 1036 2448 1000 Z" fill="url(#pcbg-gingham)" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
          <path d="M 2496 400 Q 2488 700 2504 980 M 2548 400 Q 2540 640 2552 760" fill="none" stroke="#a63a36" strokeWidth={4.5} opacity={0.55} />
        </g>
        <g transform={`rotate(${-curtainSway} 2864 384)`}>
          <path d="M 2888 384 L 2730 384 Q 2758 560 2740 720 Q 2774 760 2790 700 Q 2808 850 2770 1006 Q 2840 1036 2888 1000 Z" fill="url(#pcbg-gingham)" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
          <path d="M 2840 400 Q 2848 700 2832 980 M 2788 400 Q 2796 640 2784 760" fill="none" stroke="#a63a36" strokeWidth={4.5} opacity={0.55} />
        </g>
        {/* valance */}
        <path d="M 2448 384 L 2888 384 L 2888 452 Q 2832 496 2776 452 Q 2720 496 2664 452 Q 2608 496 2552 452 Q 2496 496 2448 452 Z" fill="url(#pcbg-gingham)" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        {/* sill + herb pots */}
        <rect x={2448} y={980} width={440} height={34} rx={9} fill="url(#pcbg-wood)" stroke={INK} strokeWidth={5.5} />
        {[2564, 2772].map((x, i) => (
          <g key={x} transform={`translate(${x} 980)`}>
            <path d="M -34 0 L -27 -52 L 27 -52 L 34 0 Z" fill="#b06248" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
            <rect x={-31} y={-64} width={62} height={16} rx={5} fill="#9c5140" stroke={INK} strokeWidth={4} />
            <GrassTuft x={0} y={-58} s={0.85} tone={i ? '#54855c' : '#3d6b4a'} seed={1500 + i} />
          </g>
        ))}
      </g>
      {/* light shaft falling from the window to the counter/floor */}
      <path d="M 2500 980 L 2840 980 L 3160 1692 L 2620 1692 Z" fill="url(#pcbg-shaft)" opacity={0.75 + Math.sin(t * 0.6) * 0.08} />
      {/* dust motes drifting in the shaft */}
      <g fill="#fff3c4">
        {Array.from({ length: 14 }, (_, i) => {
          const bx = 2560 + rand(1600 + i * 3) * 420;
          const by = 1040 + rand(1601 + i * 3) * 560;
          const cx = bx + Math.sin(t * 0.4 + i * 1.9) * 22 + (by - 1040) * 0.18;
          const cy = by + Math.cos(t * 0.3 + i * 2.3) * 16;
          return <circle key={i} cx={cx} cy={cy} r={range(1602 + i, 2.6, 5)} opacity={0.35 + 0.4 * Math.abs(Math.sin(t * 0.9 + i))} />;
        })}
      </g>

      {/* open shelves right: jars, tins, bags, stacked plates */}
      {[540, 806].map((y, r) => (
        <g key={y}>
          <rect x={2946} y={y} width={330} height={24} rx={7} fill="url(#pcbg-wood)" stroke={INK} strokeWidth={5.5} />
          <path d={`M 2986 ${y + 24} L 2986 ${y + 78} L 3032 ${y + 24} Z M 3190 ${y + 24} L 3190 ${y + 78} L 3236 ${y + 24} Z`} fill="#7d5a33" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
          {r === 0 ? (
            <g>
              <Jar x={3006} y={y} w={58} h={104} fill="#e8b84e" />
              <Jar x={3082} y={y} w={52} h={90} fill="#d96a4e" lid="#2e7f7a" />
              <Tin x={3152} y={y} w={54} h={96} fill="#2e7f7a" />
              <Tin x={3222} y={y} w={48} h={82} fill="#c8433c" band="#fdf4e3" />
            </g>
          ) : (
            <g>
              <PaperBag x={3008} y={y} w={84} h={122} rot={-2} />
              <Jar x={3096} y={y} w={50} h={86} fill="#7fae7e" lid="#c8433c" />
              <g transform={`translate(3178 ${y})`}>
                {[0, 1, 2, 3].map((i) => (
                  <ellipse key={i} cx={0} cy={-12 - i * 17} rx={52 - i * 3} ry={13} fill="#fdf4e3" stroke={INK} strokeWidth={4} />
                ))}
                <ellipse cx={0} cy={-68} rx={34} ry={9} fill="#e8dcc0" />
              </g>
            </g>
          )}
        </g>
      ))}
      {/* extra shelf in the right overscan (zoom-out cover) */}
      <rect x={3320} y={620} width={300} height={24} rx={7} fill="url(#pcbg-wood)" stroke={INK} strokeWidth={5.5} />
      <Jar x={3396} y={620} w={56} h={100} fill="#d96a4e" />
      <Tin x={3478} y={620} w={54} h={94} fill="#e8a13c" />
      <PaperBag x={3558} y={620} w={80} h={116} />

      {/* calendar page: 1960 */}
      <g transform="translate(3024 1066) rotate(1.6)">
        <rect x={-104} y={-140} width={208} height={280} rx={10} fill="#fdf4e3" stroke={INK} strokeWidth={6} />
        <rect x={-104} y={-140} width={208} height={86} rx={10} fill="#c8433c" stroke={INK} strokeWidth={5} />
        <text x={0} y={-76} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={58} letterSpacing={4} fill="#fdf4e3">1960</text>
        <text x={0} y={-6} textAnchor="middle" fontFamily={SANS} fontSize={27} letterSpacing={6} fill="#7a2e2a">JUNE</text>
        <g fill="#8a7a5c">
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 7 }, (_, c) => (
              <circle key={`${r}-${c}`} cx={-72 + c * 24} cy={28 + r * 24} r={5.2} opacity={0.75} />
            )),
          )}
        </g>
        <circle cx={24} cy={76} r={14} fill="none" stroke="#c8433c" strokeWidth={4.5} />
        <circle cx={0} cy={-152} r={11} fill="#9aa3ad" stroke={INK} strokeWidth={4} />
        <path d="M -104 118 Q 0 140 104 118 L 104 140 L -104 140 Z" fill="#e8dcc0" opacity={0.8} />
      </g>
      {/* framed picture + hanging utensils on the tile */}
      <g transform="translate(2408 1130) rotate(-2)">
        <rect x={-74} y={-92} width={148} height={184} rx={8} fill="#7d5a33" stroke={INK} strokeWidth={6} />
        <rect x={-56} y={-74} width={112} height={148} fill="#cfe3d0" stroke={INK} strokeWidth={4} />
        <circle cx={24} cy={-38} r={19} fill="#e8a13c" stroke={INK} strokeWidth={3.6} />
        <path d="M -56 74 L -16 6 L 14 44 L 34 14 L 56 74 Z" fill="#54855c" stroke={INK} strokeWidth={3.6} strokeLinejoin="round" />
      </g>
      <g stroke={INK} strokeLinecap="round">
        <line x1={2906} y1={1218} x2={3246} y2={1218} strokeWidth={8} />
        {[2952, 3036, 3120, 3204].map((x, i) => (
          <g key={x}>
            <line x1={x} y1={1218} x2={x} y2={1306} strokeWidth={7} />
            {i % 2 === 0 ? (
              <ellipse cx={x} cy={1340} rx={24} ry={36} fill="#9aa3ad" strokeWidth={4.5} />
            ) : (
              <path d={`M ${x - 26} 1306 L ${x + 26} 1306 L ${x + 17} 1376 L ${x - 17} 1376 Z`} fill="#c8cfd6" strokeWidth={4.5} strokeLinejoin="round" />
            )}
          </g>
        ))}
      </g>

      {/* hanging enamel lamp over the counter, swaying */}
      <g transform={`rotate(${lampSway} 2700 -40)`}>
        <line x1={2700} y1={-460} x2={2700} y2={268} stroke={INK} strokeWidth={9} />
        <circle cx={2700} cy={428} r={330} fill="url(#pcbg-lampglow)" opacity={0.85} />
        <path d="M 2568 420 Q 2700 238 2832 420 Q 2700 462 2568 420 Z" fill="#2e7f7a" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <path d="M 2606 392 Q 2700 286 2794 392" fill="none" stroke="#7fc4bc" strokeWidth={13} strokeLinecap="round" opacity={0.8} />
        <rect x={2678} y={238} width={44} height={40} rx={9} fill="#232038" stroke={INK} strokeWidth={5} />
        <circle cx={2700} cy={446} r={34} fill="#fff0bc" stroke={INK} strokeWidth={5} />
        <path d="M 2626 486 L 2774 486 L 2904 1480 L 2496 1480 Z" fill="url(#pcbg-shaft)" opacity={0.17} />
      </g>

      {/* counter run: cabinets, doors, knobs, wood top at y1480 */}
      <rect x={2196} y={1500} width={1620} height={196} fill="#2e6b66" stroke={INK} strokeWidth={6.5} />
      {[2290, 2560, 2830, 3100, 3370].map((x) => (
        <g key={x}>
          <rect x={x} y={1532} width={216} height={132} rx={12} fill="#35807a" stroke={INK} strokeWidth={5.5} />
          <rect x={x + 18} y={1550} width={180} height={96} rx={9} fill="none" stroke="#1f4a46" strokeWidth={5} />
          <circle cx={x + 108} cy={1598} r={12} fill="#e8c96a" stroke={INK} strokeWidth={4.2} />
        </g>
      ))}
      {/* oven front + towel */}
      <g>
        <rect x={2830} y={1532} width={216} height={132} rx={12} fill="#3c3a4a" stroke={INK} strokeWidth={5.5} />
        <rect x={2856} y={1556} width={164} height={66} rx={9} fill="#1d1832" stroke={INK} strokeWidth={4.5} />
        <rect x={2846} y={1540} width={184} height={13} rx={6} fill="#9aa3ad" stroke={INK} strokeWidth={3.8} />
        <path d="M 3010 1550 L 3052 1550 L 3046 1664 Q 3028 1680 3014 1662 Z" fill="url(#pcbg-gingham)" stroke={INK} strokeWidth={4.2} strokeLinejoin="round" />
      </g>
      <rect x={2172} y={1458} width={1668} height={48} rx={12} fill="url(#pcbg-wood)" stroke={INK} strokeWidth={6.5} />
      <g stroke="#7d5a33" strokeWidth={4} opacity={0.75}>
        <line x1={2220} y1={1474} x2={3780} y2={1474} />
        <line x1={2220} y1={1492} x2={3780} y2={1492} />
      </g>
      {/* on the counter: canisters left, radio + fruit + kettle right,
          centre kept clear for the action / can prop */}
      <g>
        <Tin x={2328} y={1458} w={74} h={118} fill="#e8b84e" band="#fdf4e3" />
        <Tin x={2422} y={1458} w={64} h={100} fill="#c8433c" band="#fdf4e3" />
        <Jar x={2506} y={1458} w={56} h={96} fill="#7fae7e" />
      </g>
      <g transform="translate(3064 1458)">
        <rect x={-104} y={-128} width={208} height={128} rx={20} fill="#b06248" stroke={INK} strokeWidth={6.5} />
        <rect x={-84} y={-108} width={96} height={88} rx={12} fill="#7d4630" stroke={INK} strokeWidth={4.5} />
        <g stroke="#e8c96a" strokeWidth={5} strokeLinecap="round">
          <line x1={-72} y1={-92} x2={0} y2={-92} />
          <line x1={-72} y1={-68} x2={0} y2={-68} />
          <line x1={-72} y1={-44} x2={0} y2={-44} />
        </g>
        <circle cx={52} cy={-84} r={27} fill="#f3e5c3" stroke={INK} strokeWidth={4.5} />
        <line x1={52} y1={-84} x2={68} y2={-98} stroke="#c8433c" strokeWidth={5} strokeLinecap="round" />
        <circle cx={52} cy={-32} r={15} fill="#e8c96a" stroke={INK} strokeWidth={4.2} />
        <line x1={78} y1={-124} x2={176} y2={-262} stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <circle cx={178} cy={-264} r={8} fill="#9aa3ad" stroke={INK} strokeWidth={3.6} />
      </g>
      <g transform="translate(3226 1458)">
        <path d="M -84 -34 Q 0 22 84 -34 L 66 0 L -66 0 Z" fill="#2e7f7a" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        {([[-48, -52, '#c8433c'], [0, -66, '#e8a13c'], [48, -52, '#d96a4e'], [-24, -80, '#e8b84e'], [26, -82, '#c8433c']] as const).map(([x, y, c], i) => (
          <circle key={i} cx={x} cy={y} r={27} fill={c} stroke={INK} strokeWidth={4.5} />
        ))}
      </g>
      <g transform="translate(2922 1458)">
        <path d="M -56 0 Q -62 -84 0 -92 Q 62 -84 56 0 Z" fill="#c8cfd6" stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
        <path d="M -54 -62 Q -104 -84 -116 -34 Q -88 -30 -58 -40" fill="#9aa3ad" stroke={INK} strokeWidth={4.8} strokeLinejoin="round" />
        <path d="M 40 -84 Q 92 -110 88 -44" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <circle cx={0} cy={-98} r={13} fill="#232038" stroke={INK} strokeWidth={4} />
        <path d="M -34 -76 Q -38 -34 -30 -8" stroke="#ffffff" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.6} />
      </g>
      <PaperBag x={3352} y={1458} w={96} h={140} rot={2} />
      {/* spice shelf on the backsplash, left of centre */}
      <rect x={2560} y={1330} width={300} height={19} rx={6} fill="url(#pcbg-wood)" stroke={INK} strokeWidth={5} />
      {[2612, 2684, 2756, 2818].map((x, i) => (
        <Jar key={x} x={x} y={1330} w={46} h={72} fill={['#d96a4e', '#e8b84e', '#7fae7e', '#c8433c'][i]} lid="#7d5a33" />
      ))}

      {/* checkerboard floor, perspective rows below the cabinets */}
      <g stroke={INK} strokeWidth={4.5} strokeLinejoin="round">
        {floorRows.slice(0, -1).map((y0, r) =>
          Array.from({ length: floorCols }, (_, c) => {
            const y1 = floorRows[r + 1];
            const pts = `${floorX(c, r)},${y0} ${floorX(c + 1, r)},${y0} ${floorX(c + 1, r + 1)},${y1} ${floorX(c, r + 1)},${y1}`;
            return (
              <polygon
                key={`${r}-${c}`}
                points={pts}
                fill={(r + c) % 2 === 0 ? '#f6ecd7' : '#23424a'}
              />
            );
          }),
        )}
      </g>
      <rect x={2196} y={1692} width={1620} height={20} fill="#1f4a46" stroke={INK} strokeWidth={4} />
      {/* worn rug in front of the counter, centre */}
      <g transform="translate(2700 1812)">
        <ellipse rx={330} ry={66} fill="#a6533a" stroke={INK} strokeWidth={5.5} />
        <ellipse rx={272} ry={48} fill="none" stroke="#e8c96a" strokeWidth={6} strokeDasharray="16 12" />
        <ellipse rx={196} ry={32} fill="#8a4632" stroke={INK} strokeWidth={4} />
      </g>
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* WorldBackground — FAR (0.35) + MID (0.65) + SET PLANE (1.00).      */
/* camScale is owned by the coordinator's wrapping <g> (see header);   */
/* here it only deepens the atmospheric haze slightly on push-ins.     */
/* ------------------------------------------------------------------ */

export const WorldBackground: FC<{ frame: number; camX: number; camScale: number }> = ({
  frame, camX, camScale,
}) => {
  const haze = Math.min(0.16, Math.max(0.04, 0.07 + (camScale - 1) * 0.12));
  return (
    <g>
      <BgDefs />
      <g transform={`translate(${-camX * 0.35} 0)`}>
        <FarLayer frame={frame} />
      </g>
      <g transform={`translate(${-camX * 0.65} 0)`}>
        <MidLayer frame={frame} />
      </g>
      <g transform={`translate(${-camX} 0)`}>
        <CemeterySet frame={frame} />
        <MemorialSet frame={frame} />
        <GrocerySet frame={frame} />
        <KitchenSet frame={frame} />
        {/* soft shade into the caption zone (bottom ~350px stays quiet) */}
        <rect x={-700} y={1520} width={4520} height={620} fill="url(#pcbg-bottomshade)" />
      </g>
      {/* atmospheric haze, screen-space, over the whole diorama */}
      <rect x={-500} y={-460} width={2080} height={2900} fill="#f2c99a" opacity={haze} filter="url(#pcbg-softer)" />
    </g>
  );
};

/* ------------------------------------------------------------------ */
/* WorldForeground — near silhouettes at factor 1.25 + screen-space    */
/* vignette/grain. Clusters are pre-offset (see header): cemetery at   */
/* local 0-1080, grocery at +1350, kitchen at +2700. Detail hugs the   */
/* frame edges; centre action and the bottom 350px stay sparse.        */
/* ------------------------------------------------------------------ */

export const WorldForeground: FC<{ frame: number; camX: number }> = ({ frame, camX }) => {
  const t = frame / 30;
  const sway = Math.sin(t * 0.9) * 1.4;
  const bladeCluster = (ox: number, seed: number, tone: string) => (
    <g transform={`translate(${ox} 1960)`} fill={tone}>
      {Array.from({ length: 9 }, (_, i) => {
        const x = i * 34 + range(seed + i, -9, 9);
        const h = range(seed + 40 + i, 210, 390);
        const lean = range(seed + 80 + i, -46, 46);
        return (
          <path
            key={i}
            d={`M ${x - 13} 0 Q ${x - 4} ${-h * 0.62} ${x + lean} ${-h} Q ${x + 12} ${-h * 0.55} ${x + 15} 0 Z`}
          />
        );
      })}
    </g>
  );
  return (
    <g>
      <defs>
        <radialGradient id="pcfg-vignette" cx="0.5" cy="0.44" r="0.78">
          <stop offset="58%" stopColor="#0d0b1c" stopOpacity="0" />
          <stop offset="86%" stopColor="#0d0b1c" stopOpacity="0.20" />
          <stop offset="100%" stopColor="#0d0b1c" stopOpacity="0.46" />
        </radialGradient>
        <filter id="pcfg-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={7} stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.04  0 0 0 0 0.10  0 0 0 0.55 0" />
        </filter>
        <filter id="pcfg-nearblur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      <g transform={`translate(${-camX * 1.25} 0)`} filter="url(#pcfg-nearblur)">
        {/* --- cemetery beat (camX 0): fence posts, grass, branch --- */}
        <g fill="#141021">
          <rect x={-58} y={1010} width={86} height={950} rx={14} />
          <circle cx={-15} cy={972} r={52} />
          <path d="M 1018 1960 L 1018 1240 L 1064 1170 L 1110 1240 L 1110 1960 Z" />
        </g>
        <g transform={`rotate(${sway} -40 -60)`} fill="#141021">
          <path d="M -90 -70 Q 190 30 420 6 Q 250 84 60 92 Q -40 92 -90 40 Z" />
          <path d="M 150 44 Q 210 130 330 150 Q 220 168 150 110 Z" />
          <path d="M 330 18 Q 420 66 520 58 Q 430 104 340 74 Z" />
        </g>
        {bladeCluster(-70, 2100, '#101a14')}
        {bladeCluster(880, 2200, '#101a14')}

        {/* --- grocery beat (camX 1080, pre-offset +1350): awning lip,
                lamp post edge, crate corner --- */}
        <g fill="#173f3c">
          <path d="M 1270 -80 L 1586 -80 L 1564 78 Q 1522 126 1480 78 Q 1438 126 1396 78 Q 1354 126 1312 78 Q 1284 118 1270 74 Z" />
          <rect x={2396} y={620} width={44} height={1340} rx={14} />
          <circle cx={2418} cy={592} r={42} />
          <path d="M 1300 1960 L 1300 1768 L 1536 1768 L 1536 1960 Z" fill="#2e2118" />
          <rect x={1300} y={1836} width={236} height={22} fill="#171021" />
          <rect x={1300} y={1904} width={236} height={22} fill="#171021" />
        </g>

        {/* --- kitchen beat (camX 2160, pre-offset +2700): shelf edge
                with jar silhouettes top-right, curtain edge left --- */}
        <g fill="#241a2e">
          <path d="M 3476 106 L 3476 -90 L 3552 -90 L 3552 106 Z" fill="#3a2430" />
          <rect x={3476} y={28} width={76} height={44} fill="#5e2a28" opacity={0.85} />
          <path d="M 3634 106 L 3634 -90 L 3702 -90 L 3702 106 Z" fill="#22383a" />
          <rect x={3634} y={42} width={68} height={38} fill="#173f3c" opacity={0.9} />
          <rect x={3380} y={104} width={470} height={42} rx={12} fill="#2e2118" />
          <path d="M 2676 -80 L 2744 -80 Q 2730 280 2752 600 Q 2708 642 2686 578 Q 2680 280 2676 -80 Z" fill="#4a2430" opacity={0.92} />
          <path d="M 3620 1960 L 3620 1824 Q 3710 1784 3800 1824 L 3800 1960 Z" />
        </g>
      </g>

      {/* screen-space vignette + film grain (never parallaxes away) */}
      <rect x={-520} y={-520} width={2120} height={2960} fill="url(#pcfg-vignette)" />
      <rect x={-520} y={-520} width={2120} height={2960} filter="url(#pcfg-grain)" opacity={0.10} />
    </g>
  );
};
