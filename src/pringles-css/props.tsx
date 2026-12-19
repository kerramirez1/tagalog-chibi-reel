// Flat illustrated SVG props for the Pringles CSS/SVG test scene.
// All props are pure <g> elements anchored at their visual centre (x, y),
// sized to pair with character.tsx: the can/bag centre sits at Fredric's
// grip line (local y ~ -300) and their edges land under his grip fingers
// at local x ~ +/-70. Ink outline #181527, one shadow tone, one highlight.

import React from 'react';
import { clamp01, lerp } from '../engine/motionMath';

const INK = '#181527';
const CREAM = '#f6ecd7';

// ---------------------------------------------------------------------------
// SnackCan: tall tube can, red body, silver lid, cream label band with a
// generic mustache-face logo (original generic art, not trademark artwork).
// ~150 wide x ~330 tall at scale 1, centred on (x, y).
// ---------------------------------------------------------------------------

export const SnackCan: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  label?: string;
}> = ({ x, y, scale = 1, rotate = 0, label = 'CRISPS' }) => {
  const w = 75; // half width
  const top = -158;
  const bottom = 158;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* soft contact shadow */}
      <ellipse cx={6} cy={bottom + 12} rx={86} ry={15} fill="#000" opacity={0.16} />
      {/* body */}
      <path
        d={`M ${-w} ${top + 14} L ${-w} ${bottom - 12} Q ${-w} ${bottom + 6} 0 ${bottom + 6} Q ${w} ${bottom + 6} ${w} ${bottom - 12} L ${w} ${top + 14} Q 0 ${top + 34} ${-w} ${top + 14} Z`}
        fill="#c62f24" stroke={INK} strokeWidth={7} strokeLinejoin="round"
      />
      {/* shadow tone, right third */}
      <path
        d={`M 34 ${top + 24} Q 56 ${top + 20} ${w} ${top + 14} L ${w} ${bottom - 12} Q ${w} ${bottom + 6} 34 ${bottom + 6} Q 44 0 34 ${top + 24} Z`}
        fill="#9c2118" opacity={0.75}
      />
      {/* highlight stripe */}
      <rect x={-w + 14} y={top + 34} width={17} height={bottom - top - 62} rx={8} fill="#fff" opacity={0.34} />
      {/* cream label band */}
      <path
        d={`M ${-w} -88 Q 0 -70 ${w} -88 L ${w} 74 Q 0 92 ${-w} 74 Z`}
        fill={CREAM} stroke={INK} strokeWidth={6} strokeLinejoin="round"
      />
      <path d={`M 40 -82 Q 58 -86 ${w} -88 L ${w} 74 Q 58 80 40 82 Q 48 0 40 -82 Z`} fill="#e2d3b4" opacity={0.8} />
      {/* generic mustache-face logo */}
      <g>
        <circle cx={0} cy={-34} r={40} fill="#f2c49b" stroke={INK} strokeWidth={6} />
        <path d="M -40 -44 Q -38 -78 0 -80 Q 38 -78 40 -44 Q 20 -62 0 -60 Q -20 -62 -40 -44 Z" fill="#4a2c1e" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <circle cx={-15} cy={-40} r={4.6} fill={INK} />
        <circle cx={15} cy={-40} r={4.6} fill={INK} />
        <path d="M -4 -32 Q 3 -26 -2 -22" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        {/* big generic mustache */}
        <path
          d="M 0 -18 Q -14 -30 -34 -24 Q -48 -19 -44 -8 Q -30 2 -12 -4 Q -4 -7 0 -12 Q 4 -7 12 -4 Q 30 2 44 -8 Q 48 -19 34 -24 Q 14 -30 0 -18 Z"
          fill="#4a2c1e" stroke={INK} strokeWidth={5} strokeLinejoin="round"
        />
        {/* bow tie */}
        <path d="M -4 12 L -30 2 L -30 24 Z M 4 12 L 30 2 L 30 24 Z" fill="#b23a2e" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
        <circle cx={0} cy={13} r={6} fill="#8e2a20" stroke={INK} strokeWidth={4} />
      </g>
      <text
        x={0} y={62} textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={27} letterSpacing={3}
        fill="#9c2118"
      >
        {label}
      </text>
      {/* silver lid */}
      <ellipse cx={0} cy={top + 12} rx={w} ry={21} fill="#cfd6dd" stroke={INK} strokeWidth={7} />
      <ellipse cx={0} cy={top + 10} rx={w - 15} ry={14.5} fill="#e8edf1" stroke={INK} strokeWidth={4} />
      <ellipse cx={-22} cy={top + 5} rx={26} ry={6} fill="#fff" opacity={0.75} />
      {/* bottom rim */}
      <path d={`M ${-w} ${bottom - 14} Q 0 ${bottom + 4} ${w} ${bottom - 14}`} fill="none" stroke={INK} strokeWidth={5} opacity={0.55} />
    </g>
  );
};

// ---------------------------------------------------------------------------
// ChipBag: crimped-seal bag, ~215 wide x ~300 tall at scale 1, centred.
//   crush   0..1 squashes it shorter/wider with crease lines + side dents
//   droop   0..1 flops the top seal over to one side
//   inflate 0..1 balloons it round and glossy (the "half air" beat)
// Crumb particles are the coordinator's job; this only deforms the bag.
// ---------------------------------------------------------------------------

export const ChipBag: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  crush?: number;
  droop?: number;
  inflate?: number;
  label?: string;
  color?: string;
}> = ({
  x, y, scale = 1, rotate = 0,
  crush = 0, droop = 0, inflate = 0,
  label = 'CHIPS', color = '#1f7a8c',
}) => {
  const c = clamp01(crush);
  const d = clamp01(droop);
  const inf = clamp01(inflate);

  const halfW = 104 * (1 + c * 0.22 + inf * 0.3);
  const halfH = 148 * (1 - c * 0.42 + inf * 0.06);
  const sealH = 30;
  const bulge = 10 + inf * 34 - c * 8; // side bow
  const topY = -halfH;
  const botY = halfH;
  const droopDrop = d * 74; // how far the flopped seal corner falls
  const droopSag = d * 26;

  // Crimp teeth along a seal edge.
  const teeth = (y0: number, dir: 1 | -1, sag: number): string => {
    const n = 11;
    let path = '';
    for (let i = 0; i <= n; i++) {
      const tx = -halfW + (2 * halfW * i) / n;
      const ty = y0 + dir * (i % 2 === 0 ? 7 : 0) + sag * Math.sin((i / n) * Math.PI);
      path += `${i === 0 ? 'M' : 'L'} ${tx.toFixed(1)} ${ty.toFixed(1)} `;
    }
    return path;
  };

  // Body outline: top edge sags with droop, right top corner flops down.
  const body = [
    `M ${-halfW} ${topY + sealH}`,
    `Q ${-halfW * 0.3} ${topY + sealH + droopSag} ${halfW * 0.45} ${topY + sealH + droopSag * 0.7}`,
    `Q ${halfW} ${topY + sealH + droopDrop * 0.55} ${halfW - d * 16} ${topY + sealH + droopDrop}`,
    `Q ${halfW + bulge} 0 ${halfW - c * 14} ${botY - sealH}`,
    `Q 0 ${botY - sealH + 12 + c * 8} ${-halfW + c * 14} ${botY - sealH}`,
    `Q ${-halfW - bulge} 0 ${-halfW} ${topY + sealH}`,
    'Z',
  ].join(' ');

  const creases = c > 0.04
    ? [
        `M ${-halfW * 0.72} ${-halfH * 0.34} L ${-halfW * 0.1} ${-halfH * 0.05} L ${halfW * 0.55} ${-halfH * 0.3}`,
        `M ${-halfW * 0.6} ${halfH * 0.3} L ${halfW * 0.05} ${halfH * 0.02} L ${halfW * 0.72} ${halfH * 0.34}`,
        `M ${-halfW * 0.85} ${halfH * 0.02} L ${-halfW * 0.25} ${-halfH * 0.22}`,
        `M ${halfW * 0.85} ${-halfH * 0.05} L ${halfW * 0.3} ${halfH * 0.2}`,
      ]
    : [];

  const shineO = 0.2 + inf * 0.34;
  const labelR = lerp(52, 60, inf) * (1 - c * 0.18);

  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <ellipse cx={6} cy={botY + 14} rx={halfW * 0.92} ry={15} fill="#000" opacity={0.15} />
      {/* body */}
      <path d={body} fill={color} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      {/* shadow tone, right side */}
      <path
        d={`M ${halfW * 0.42} ${topY + sealH + droopSag * 0.6} Q ${halfW} ${topY + sealH + droopDrop * 0.5} ${halfW - d * 16} ${topY + sealH + droopDrop} Q ${halfW + bulge} 0 ${halfW - c * 14} ${botY - sealH} Q ${halfW * 0.6} ${botY - sealH + 8} ${halfW * 0.42} ${botY - sealH} Q ${halfW * 0.58} 0 ${halfW * 0.42} ${topY + sealH + droopSag * 0.6} Z`}
        fill="#000" opacity={0.18}
      />
      {/* glossy highlight (grows with inflate) */}
      <ellipse
        cx={-halfW * 0.52} cy={-halfH * 0.28}
        rx={16 + inf * 22} ry={halfH * (0.34 + inf * 0.2)}
        fill="#fff" opacity={shineO} transform={`rotate(-9 ${-halfW * 0.52} ${-halfH * 0.28})`}
      />
      {/* top crimped seal (flops with droop) */}
      <path
        d={`${teeth(topY, -1, droopSag * 0.4)} L ${halfW - d * 10} ${topY + sealH + droopDrop} Q ${halfW * 0.4} ${topY + sealH + droopSag * 0.7} ${-halfW} ${topY + sealH} Z`}
        fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round"
      />
      <path d={`M ${-halfW + 6} ${topY + 13 + droopSag * 0.3} Q 0 ${topY + 13 + droopSag} ${halfW - 8 - d * 14} ${topY + 13 + droopDrop * 0.8}`} fill="none" stroke={INK} strokeWidth={4} opacity={0.5} />
      {/* bottom crimped seal */}
      <path
        d={`${teeth(botY, 1, 0)} L ${halfW - c * 14} ${botY - sealH} Q 0 ${botY - sealH + 12 + c * 8} ${-halfW + c * 14} ${botY - sealH} Z`}
        fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round"
      />
      <path d={`M ${-halfW + 8} ${botY - 13} Q 0 ${botY - 4} ${halfW - 8} ${botY - 13}`} fill="none" stroke={INK} strokeWidth={4} opacity={0.5} />
      {/* crush creases */}
      {creases.map((dPath, i) => (
        <path
          key={i} d={dPath} fill="none" stroke={INK}
          strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round"
          opacity={0.25 + c * 0.55}
        />
      ))}
      {/* label medallion */}
      <g transform={`translate(0 ${lerp(0, 6, c)}) scale(1 ${1 - c * 0.22})`}>
        <circle cx={0} cy={-8} r={labelR} fill={CREAM} stroke={INK} strokeWidth={6} />
        <circle cx={0} cy={-8} r={labelR - 10} fill="none" stroke={color} strokeWidth={4} strokeDasharray="7 6" />
        {/* little chip icon */}
        <path
          d="M -26 -34 Q 0 -50 26 -34 Q 34 -14 14 -6 Q -14 2 -28 -12 Q -34 -24 -26 -34 Z"
          fill="#eec25e" stroke={INK} strokeWidth={5} strokeLinejoin="round"
        />
        <path d="M -18 -30 Q 0 -40 18 -30" fill="none" stroke="#c9972f" strokeWidth={4.5} strokeLinecap="round" />
        <text
          x={0} y={30} textAnchor="middle"
          fontFamily="Arial, Helvetica, sans-serif" fontWeight={900} fontSize={25} letterSpacing={2.5}
          fill={INK}
        >
          {label}
        </text>
      </g>
      {/* inflate stress lines */}
      {inf > 0.35 && (
        <g stroke="#fff" strokeWidth={4.5} strokeLinecap="round" opacity={(inf - 0.35) * 0.9}>
          <path d={`M ${-halfW * 0.78} ${halfH * 0.42} Q ${-halfW * 0.6} ${halfH * 0.55} ${-halfW * 0.4} ${halfH * 0.58}`} fill="none" />
          <path d={`M ${halfW * 0.8} ${halfH * 0.3} Q ${halfW * 0.64} ${halfH * 0.46} ${halfW * 0.46} ${halfH * 0.5}`} fill="none" />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Chip: saddle-shaped potato chip, or two broken halves with crumbs.
// ~96 wide at scale 1, centred on (x, y).
// ---------------------------------------------------------------------------

export const Chip: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  broken?: boolean;
}> = ({ x, y, scale = 1, rotate = 0, broken = false }) => {
  const chipPath = (jag: boolean): string =>
    jag
      ? 'M -48 -6 Q -44 -34 -12 -40 L -4 -22 L 8 -34 L 14 -16 Q 40 -12 46 8 Q 30 30 -4 32 Q -38 30 -48 -6 Z'
      : 'M -48 -8 Q -40 -38 0 -42 Q 42 -38 48 -6 Q 44 26 6 34 Q -36 36 -48 -8 Z';
  const detail = (
    <>
      <path d="M -34 -22 Q 0 -36 34 -20" fill="none" stroke="#c9972f" strokeWidth={5} strokeLinecap="round" />
      <path d="M -30 14 Q 2 26 32 10" fill="none" stroke="#c9972f" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
      {([[-20, -8], [6, -18], [20, 2], [-8, 12]] as const).map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={3.2} fill="#c9972f" opacity={0.8} />
      ))}
      <ellipse cx={-18} cy={-24} rx={17} ry={7} fill="#fff" opacity={0.4} transform="rotate(-14 -18 -24)" />
    </>
  );
  if (!broken) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
        <path d={chipPath(false)} fill="#eec25e" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M 18 -38 Q 46 -30 48 -6 Q 44 26 6 34 Q 26 2 18 -38 Z" fill="#d9a83e" opacity={0.65} />
        {detail}
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <g transform="translate(-30 8) rotate(-24) scale(0.78)">
        <path d={chipPath(true)} fill="#eec25e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {detail}
      </g>
      <g transform="translate(34 -12) rotate(31) scale(-0.7 0.7)">
        <path d={chipPath(true)} fill="#e6b84e" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        {detail}
      </g>
      {/* crumbs */}
      {([[-4, 30, 5], [16, 22, 3.6], [-22, -26, 3.2], [4, -34, 2.8]] as const).map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#eec25e" stroke={INK} strokeWidth={3.5} />
      ))}
    </g>
  );
};
