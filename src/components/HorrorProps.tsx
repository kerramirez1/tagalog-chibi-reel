import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

const OUTLINE = '#1B141A';

export const CandleFlame: React.FC<{ x: number; y: number; scale?: number; seed?: number }> = ({
  x,
  y,
  scale = 1,
  seed = 0,
}) => {
  const frame = useCurrentFrame();
  const sway = Math.sin((frame + seed * 11) * 0.25) * 3;
  const pulse = 1 + Math.sin((frame + seed * 7) * 0.35) * 0.08;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <circle cx={0} cy={-16} r={54 * pulse} fill="rgba(251, 191, 36, 0.24)" />
      <path
        d={`M 0 0 C -14 -8 -16 -28 ${sway} -46 C 16 -28 14 -8 0 0 Z`}
        fill="#F97316"
        stroke={OUTLINE}
        strokeWidth={2.5}
      />
      <path
        d={`M 0 -4 C -7 -10 -8 -22 ${sway * 0.6} -34 C 8 -22 7 -10 0 -4 Z`}
        fill="#FEF08A"
      />
    </g>
  );
};

export const CoffinProp: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Stand */}
    <rect x={-190} y={70} width={36} height={110} fill="#3F271E" stroke={OUTLINE} strokeWidth={5} />
    <rect x={154} y={70} width={36} height={110} fill="#3F271E" stroke={OUTLINE} strokeWidth={5} />
    {/* White Funeral Cloth Drape */}
    <path
      d="M -220 74 Q -110 124 0 92 Q 110 124 220 74 L 220 148 Q 110 176 0 148 Q -110 176 -220 148 Z"
      fill="#F1F5F9"
      stroke={OUTLINE}
      strokeWidth={5}
    />
    {/* Wooden Coffin Body */}
    <polygon
      points="-235,0 -195,-68 195,-68 235,0 215,74 -215,74"
      fill="#7C4A33"
      stroke={OUTLINE}
      strokeWidth={6}
      strokeLinejoin="round"
    />
    <polygon
      points="-195,-68 195,-68 175,-98 -175,-98"
      fill="#9A5F43"
      stroke={OUTLINE}
      strokeWidth={5}
    />
    {/* Viewing Glass & White Flowers */}
    <rect x={-125} y={-52} width={150} height={42} rx={8} fill="#CBD5E1" stroke={OUTLINE} strokeWidth={4} />
    {/* Cross */}
    <rect x={84} y={-48} width={12} height={38} fill="#FACC15" stroke={OUTLINE} strokeWidth={2.5} />
    <rect x={73} y={-37} width={34} height={11} fill="#FACC15" stroke={OUTLINE} strokeWidth={2.5} />
    {/* Candles Flanking */}
    <rect x={-262} y={-20} width={22} height={115} rx={4} fill="#FEF3C7" stroke={OUTLINE} strokeWidth={4} />
    <CandleFlame x={-251} y={-22} scale={0.95} seed={1} />
    <rect x={240} y={-20} width={22} height={115} rx={4} fill="#FEF3C7" stroke={OUTLINE} strokeWidth={4} />
    <CandleFlame x={251} y={-22} scale={0.95} seed={2} />
  </g>
);

export const BaleteTreeHero: React.FC<{
  x?: number;
  y?: number;
  scale?: number;
  eerieEyes?: boolean;
}> = ({ x = 540, y = 780, scale = 1, eerieEyes = false }) => {
  const frame = useCurrentFrame();
  const sway1 = Math.sin(frame * 0.045) * 14;
  const sway2 = Math.cos(frame * 0.038) * 12;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Massive gnarled roots & trunk */}
      <path
        d="M -220 420 Q -150 240 -140 -40 L -190 -240 L -95 -200 L 0 -300 L 95 -200 L 190 -240 L 140 -40 Q 150 240 230 420 Q 100 390 0 415 Q -110 390 -220 420 Z"
        fill="#2A1F24"
        stroke={OUTLINE}
        strokeWidth={7}
        strokeLinejoin="round"
      />
      {/* Hollow dark cavity in trunk */}
      <path
        d="M -52 380 Q -60 210 0 185 Q 60 210 52 380 Z"
        fill="#09070B"
        stroke={OUTLINE}
        strokeWidth={5}
      />
      {eerieEyes && (
        <g opacity={0.6 + 0.4 * Math.sin(frame * 0.16)}>
          <circle cx={-16} cy={272} r={6} fill="#EF4444" />
          <circle cx={16} cy={272} r={6} fill="#EF4444" />
        </g>
      )}

      {/* Thick gnarled branches */}
      <path d="M -115 -60 Q -290 -130 -390 -80" fill="none" stroke="#2A1F24" strokeWidth={34} strokeLinecap="round" />
      <path d="M 115 -60 Q 290 -130 390 -80" fill="none" stroke="#2A1F24" strokeWidth={34} strokeLinecap="round" />

      {/* Hanging aerial Balete vines swaying */}
      {[-340, -260, -185, 185, 265, 340].map((vx, i) => {
        const s = i % 2 === 0 ? sway1 : sway2;
        const len = 260 + (i % 3) * 75;
        return (
          <path
            key={vx}
            d={`M ${vx} -90 Q ${vx + s} ${len * 0.45} ${vx + s * 1.3} ${len}`}
            fill="none"
            stroke="#1C1917"
            strokeWidth={8 + (i % 2) * 3}
            strokeLinecap="round"
          />
        );
      })}

      {/* Dense dark canopy */}
      <ellipse cx={-230} cy={-210} rx={210} ry={135} fill="#142B24" stroke={OUTLINE} strokeWidth={6} />
      <ellipse cx={230} cy={-210} rx={210} ry={135} fill="#142B24" stroke={OUTLINE} strokeWidth={6} />
      <ellipse cx={0} cy={-280} rx={280} ry={165} fill="#1B3A30" stroke={OUTLINE} strokeWidth={7} />
      <ellipse cx={-120} cy={-160} rx={165} ry={100} fill="#1E4337" />
      <ellipse cx={120} cy={-160} rx={165} ry={100} fill="#1E4337" />
    </g>
  );
};

export const RedShoeProp: React.FC<{ x: number; y: number; scale?: number; glow?: boolean }> = ({
  x,
  y,
  scale = 1,
  glow = false,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {glow && <circle cx={0} cy={0} r={85} fill="rgba(239, 68, 68, 0.25)" />}
    {/* Cute single red Mary Jane shoe */}
    <path
      d="M -68 22 C -74 -14 -46 -32 -14 -24 L 6 -6 L 44 -4 C 76 -4 88 22 72 38 L -58 38 C -66 38 -68 30 -68 22 Z"
      fill="#DC2626"
      stroke={OUTLINE}
      strokeWidth={6}
      strokeLinejoin="round"
    />
    {/* Strap */}
    <path d="M -20 -22 Q 4 -6 14 22" fill="none" stroke="#991B1B" strokeWidth={10} strokeLinecap="round" />
    <circle cx={10} cy={8} r={6} fill="#FACC15" stroke={OUTLINE} strokeWidth={2.5} />
    {/* Sole & Shine */}
    <rect x={-64} y={34} width={142} height={14} rx={6} fill="#1E1B18" stroke={OUTLINE} strokeWidth={4} />
    <ellipse cx={40} cy={12} rx={18} ry={7} transform="rotate(-14 40 12)" fill="rgba(255,255,255,0.45)" />
  </g>
);

export const CandleAndRedShoeCloseUp: React.FC = () => {
  const frame = useCurrentFrame();
  const hover = Math.sin(frame * 0.08) * 6;
  return (
    <g transform={`translate(540, ${880 + hover})`}>
      {/* Dark warm aura */}
      <circle cx={0} cy={-20} r={340} fill="rgba(249, 115, 22, 0.16)" />
      {/* Cupped chibi hands */}
      <ellipse cx={-130} cy={150} rx={105} ry={46} transform="rotate(-18 -130 150)" fill="#E7BFA3" stroke={OUTLINE} strokeWidth={7} />
      <ellipse cx={130} cy={150} rx={105} ry={46} transform="rotate(18 130 150)" fill="#E7BFA3" stroke={OUTLINE} strokeWidth={7} />
      {/* Candle on left */}
      <rect x={-165} y={-70} width={54} height={205} rx={10} fill="#FEF3C7" stroke={OUTLINE} strokeWidth={6} />
      <CandleFlame x={-138} y={-76} scale={1.9} seed={4} />
      {/* Single small red shoe on right */}
      <RedShoeProp x={115} y={76} scale={2.1} glow />
    </g>
  );
};

export const FlashlightDirtCloseUp: React.FC = () => {
  const frame = useCurrentFrame();
  const sweepX = Math.sin(frame * 0.09) * 140;
  return (
    <g>
      <rect width={1080} height={1920} fill="#080B12" />
      {/* Soil & twisted tree roots */}
      <ellipse cx={540} cy={1180} rx={620} ry={420} fill="#1A1412" />
      <path d="M 80 860 Q 340 940 480 1200" fill="none" stroke="#2D221D" strokeWidth={34} strokeLinecap="round" />
      <path d="M 980 840 Q 740 980 620 1220" fill="none" stroke="#2D221D" strokeWidth={28} strokeLinecap="round" />
      {/* Sweeping Flashlight Cone */}
      <polygon
        points={`540,260 ${320 + sweepX},1380 ${760 + sweepX},1380`}
        fill="rgba(254, 240, 138, 0.14)"
      />
      <ellipse cx={540 + sweepX} cy={1040} rx={240} ry={125} fill="rgba(254, 240, 138, 0.22)" />
      {/* Empty footprint/leaf marks - NO slippers */}
      <ellipse cx={510 + sweepX * 0.3} cy={1030} rx={24} ry={10} transform="rotate(24 510 1030)" fill="#3F6212" stroke={OUTLINE} strokeWidth={3} />
      <ellipse cx={620} cy={1080} rx={18} ry={8} transform="rotate(-18 620 1080)" fill="#365314" stroke={OUTLINE} strokeWidth={3} />
    </g>
  );
};

export const WristPulseCloseUp: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = (frame % 26) / 26;
  const ringR = interpolate(beat, [0, 1], [35, 190]);
  const ringOp = interpolate(beat, [0, 0.2, 1], [0, 0.75, 0]);

  return (
    <g transform="translate(540, 860)">
      <circle cx={0} cy={0} r={ringR} fill="none" stroke="#F59E0B" strokeWidth={8} opacity={ringOp} />
      <circle cx={0} cy={0} r={ringR * 0.65} fill="none" stroke="#FBBF24" strokeWidth={5} opacity={ringOp} />
      {/* Small boy arm & adult hand reaching gently */}
      <rect x={-340} y={-55} width={440} height={110} rx={52} fill="#F2C9AE" stroke={OUTLINE} strokeWidth={7} />
      <path d="M 40 -75 C 120 -95 190 -40 180 20 C 175 75 95 95 30 65 Z" fill="#F6CFB2" stroke={OUTLINE} strokeWidth={7} />
      {/* Warm heartbeat icon */}
      <path
        d="M -60 0 L -25 0 L -10 -34 L 10 38 L 26 -14 L 40 0 L 70 0"
        fill="none"
        stroke="#DC2626"
        strokeWidth={8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
};

export const EyebrowScarCloseUp: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = 0.6 + 0.4 * Math.sin(frame * 0.14);
  return (
    <g transform="translate(540, 840)">
      {/* Zoomed forehead & eyes of Nico */}
      <rect x={-380} y={-280} width={760} height={560} rx={64} fill="#F2C9AE" stroke={OUTLINE} strokeWidth={10} />
      {/* Messy bangs across top */}
      <path
        d="M -380 -120 L -380 -280 L 380 -280 L 380 -120 Q 250 -20 120 -130 Q 0 -20 -140 -125 Q -260 -40 -380 -120 Z"
        fill="#1A1826"
        stroke={OUTLINE}
        strokeWidth={8}
      />
      {/* Eyes */}
      <ellipse cx={-150} cy={40} rx={44} ry={58} fill={OUTLINE} />
      <circle cx={-166} cy={18} r={16} fill="#FFFFFF" />
      <ellipse cx={150} cy={40} rx={44} ry={58} fill={OUTLINE} />
      <circle cx={134} cy={18} r={16} fill="#FFFFFF" />
      {/* Brows */}
      <path d="M -220 -68 Q -150 -92 -90 -68" fill="none" stroke={OUTLINE} strokeWidth={14} strokeLinecap="round" />
      <path d="M 90 -68 Q 150 -92 220 -68" fill="none" stroke={OUTLINE} strokeWidth={14} strokeLinecap="round" />
      {/* Highlighted small scar on left eyebrow */}
      <circle cx={172} cy={-62} r={76} fill="rgba(239, 68, 68, 0.18)" opacity={glow} />
      <path d="M 142 -104 L 198 -22" stroke="#B91C1C" strokeWidth={14} strokeLinecap="round" />
      <path d="M 148 -100 L 194 -26" stroke="#FCA5A5" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

export const RustyToyCarProp: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <path
      d="M -68 10 L -56 -22 L 22 -22 L 46 8 L 72 14 L 72 34 L -72 34 L -72 16 Z"
      fill="#9A3412"
      stroke={OUTLINE}
      strokeWidth={5}
      strokeLinejoin="round"
    />
    <rect x={-40} y={-14} width={48} height={18} rx={4} fill="#CBD5E1" stroke={OUTLINE} strokeWidth={3} />
    {/* Rust patches */}
    <circle cx={-12} cy={20} r={10} fill="#78350F" opacity={0.7} />
    <circle cx={38} cy={22} r={8} fill="#78350F" opacity={0.7} />
    {/* Wheels */}
    <circle cx={-42} cy={36} r={18} fill="#1E293B" stroke={OUTLINE} strokeWidth={4} />
    <circle cx={42} cy={36} r={18} fill="#1E293B" stroke={OUTLINE} strokeWidth={4} />
  </g>
);

export const AparadorShoeCloseUp: React.FC = () => {
  const frame = useCurrentFrame();
  const doorOpen = interpolate(frame, [0, 26], [0, 1], { extrapolateRight: 'clamp' });
  const doorW = 190 * (1 - doorOpen * 0.72);
  return (
    <g transform="translate(540, 860)">
      {/* Wooden Aparador */}
      <rect x={-250} y={-320} width={500} height={640} rx={18} fill="#4A2C1D" stroke={OUTLINE} strokeWidth={8} />
      <rect x={-205} y={-250} width={410} height={500} fill="#1E110B" stroke={OUTLINE} strokeWidth={6} />
      {/* Shelves */}
      <rect x={-205} y={-30} width={410} height={24} fill="#6D412A" stroke={OUTLINE} strokeWidth={4} />
      <rect x={-205} y={145} width={410} height={24} fill="#6D412A" stroke={OUTLINE} strokeWidth={4} />
      {/* The saved single Red Shoe glowing softly */}
      <RedShoeProp x={0} y={-94} scale={1.9} glow />
      {/* Swinging Doors */}
      <rect x={-205} y={-250} width={doorW} height={500} fill="#78472E" stroke={OUTLINE} strokeWidth={6} />
      <rect x={205 - doorW} y={-250} width={doorW} height={500} fill="#78472E" stroke={OUTLINE} strokeWidth={6} />
    </g>
  );
};

export const VintagePhotoAlbumProp: React.FC = () => {
  const frame = useCurrentFrame();
  const tremble = Math.sin(frame * 0.65) * 3;
  return (
    <g transform={`translate(540, ${840 + tremble})`}>
      {/* Album leather cover */}
      <rect x={-370} y={-250} width={740} height={500} rx={22} fill="#3F271E" stroke={OUTLINE} strokeWidth={8} />
      {/* Left & Right aged cream pages */}
      <rect x={-340} y={-220} width={332} height={440} rx={8} fill="#E7D8BE" stroke={OUTLINE} strokeWidth={4} />
      <rect x={8} y={-220} width={332} height={440} rx={8} fill="#EFE2CA" stroke={OUTLINE} strokeWidth={4} />
      {/* Left page notes/lines */}
      <line x1={-290} y1={-120} x2={-60} y2={-120} stroke="#A8967A" strokeWidth={6} strokeLinecap="round" />
      <line x1={-290} y1={-60} x2={-90} y2={-60} stroke="#A8967A" strokeWidth={6} strokeLinecap="round" />
      <text x={-175} y={80} textAnchor="middle" fontSize={38} fontWeight={800} fill="#574332" fontFamily="Georgia, serif">
        1974
      </text>
      {/* Right page Polaroid showing young Nanay + Elena in red dress */}
      <rect x={44} y={-170} width={260} height={330} rx={8} fill="#F8F4EC" stroke={OUTLINE} strokeWidth={5} />
      <rect x={64} y={-148} width={220} height={220} fill="#B8A286" stroke={OUTLINE} strokeWidth={4} />
      {/* Young Nanay (left in photo) */}
      <circle cx={128} cy={-54} r={34} fill="#D8B394" stroke={OUTLINE} strokeWidth={4} />
      <path d="M 94 -60 C 96 -104 160 -104 162 -60 Z" fill="#2B211E" stroke={OUTLINE} strokeWidth={4} />
      <circle cx={116} cy={-52} r={4.5} fill={OUTLINE} />
      <circle cx={140} cy={-52} r={4.5} fill={OUTLINE} />
      <path d="M 120 -36 Q 128 -28 136 -36" fill="none" stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />
      <rect x={104} y={-18} width={48} height={64} rx={8} fill="#64748B" stroke={OUTLINE} strokeWidth={4} />
      {/* Young Elena in RED dress (right in photo) */}
      <circle cx={222} cy={-38} r={30} fill="#D8B394" stroke={OUTLINE} strokeWidth={4} />
      <path d="M 192 -44 C 194 -82 250 -82 252 -44 Z" fill="#2B211E" stroke={OUTLINE} strokeWidth={4} />
      <circle cx={212} cy={-36} r={4} fill={OUTLINE} />
      <circle cx={232} cy={-36} r={4} fill={OUTLINE} />
      <path d="M 215 -22 Q 222 -15 229 -22" fill="none" stroke={OUTLINE} strokeWidth={3.5} strokeLinecap="round" />
      <polygon points="196,-6 248,-6 258,56 186,56" fill="#B91C1C" stroke={OUTLINE} strokeWidth={4} />
      <text x={174} y={122} textAnchor="middle" fontSize={28} fontWeight={800} fill="#3F271E" fontFamily="Georgia, serif">
        Elena &amp; Ate
      </text>
      {/* Trembling hands holding lower corners */}
      <ellipse cx={-285} cy={235} rx={75} ry={38} transform="rotate(-14 -285 235)" fill="#EAC1A6" stroke={OUTLINE} strokeWidth={6} />
      <ellipse cx={285} cy={235} rx={75} ry={38} transform="rotate(14 285 235)" fill="#EAC1A6" stroke={OUTLINE} strokeWidth={6} />
    </g>
  );
};

export const SixPMClockAndLatchProp: React.FC = () => {
  const frame = useCurrentFrame();
  const latchSlide = interpolate(frame, [20, 50], [-45, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <g transform="translate(540, 560)">
      <circle cx={0} cy={0} r={120} fill="#F5E6CA" stroke={OUTLINE} strokeWidth={8} />
      <circle cx={0} cy={0} r={100} fill="#FFFBF0" stroke="#78350F" strokeWidth={4} />
      <text x={0} y={-62} textAnchor="middle" fontSize={28} fontWeight={900} fill={OUTLINE}>12</text>
      <text x={0} y={84} textAnchor="middle" fontSize={28} fontWeight={900} fill="#B91C1C">6</text>
      {/* 6:00 PM hands */}
      <line x1={0} y1={0} x2={0} y2={-72} stroke={OUTLINE} strokeWidth={8} strokeLinecap="round" />
      <line x1={0} y1={0} x2={0} y2={58} stroke="#B91C1C" strokeWidth={10} strokeLinecap="round" />
      <circle cx={0} cy={0} r={9} fill={OUTLINE} />
      {/* Sliding wooden window lock below */}
      <g transform="translate(0, 230)">
        <rect x={-160} y={-26} width={320} height={52} rx={10} fill="#451A03" stroke={OUTLINE} strokeWidth={6} />
        <rect x={-30 + latchSlide} y={-14} width={115} height={28} rx={6} fill="#94A3B8" stroke={OUTLINE} strokeWidth={4} />
      </g>
    </g>
  );
};

export const LaundryBasinProp: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const frame = useCurrentFrame();
  const bubble1 = Math.sin(frame * 0.14) * 8;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <ellipse cx={0} cy={0} rx={135} ry={46} fill="#3B82F6" stroke={OUTLINE} strokeWidth={6} />
      <path d="M -135 0 L -105 95 Q 0 120 105 95 L 135 0 Z" fill="#2563EB" stroke={OUTLINE} strokeWidth={6} />
      <circle cx={-45} cy={-16 + bubble1 * 0.4} r={22} fill="#E0F2FE" stroke={OUTLINE} strokeWidth={3} />
      <circle cx={15} cy={-22 - bubble1 * 0.4} r={28} fill="#FFFFFF" stroke={OUTLINE} strokeWidth={3} />
      <circle cx={65} cy={-12 + bubble1 * 0.3} r={20} fill="#E0F2FE" stroke={OUTLINE} strokeWidth={3} />
    </g>
  );
};

export const UnderBedShadowFinale: React.FC = () => {
  const frame = useCurrentFrame();
  const creep = interpolate(frame, [0, 35], [140, 0], { extrapolateRight: 'clamp' });
  const eyesPulse = 0.75 + 0.25 * Math.sin(frame * 0.35);

  return (
    <g>
      <rect width={1080} height={1920} fill="#040508" />
      {/* Creepy shadow silhouette rising behind */}
      <g transform={`translate(540, ${760 + creep})`}>
        <circle cx={0} cy={-80} r={360} fill="rgba(185, 28, 28, 0.14)" />
        <ellipse cx={0} cy={0} rx={290} ry={390} fill="#0D0F18" stroke="rgba(148, 163, 184, 0.28)" strokeWidth={6} />
        {/* Long tangled hair tendrils */}
        {[-180, -110, -40, 40, 110, 180].map((hx) => (
          <path
            key={hx}
            d={`M ${hx} -240 Q ${hx * 1.25} 80 ${hx * 0.9} 480`}
            fill="none"
            stroke="#020204"
            strokeWidth={36}
            strokeLinecap="round"
          />
        ))}
        {/* Glowing pinpoint pale-red eyes */}
        <g opacity={eyesPulse}>
          <ellipse cx={-75} cy={-130} rx={26} ry={16} fill="#EF4444" />
          <ellipse cx={75} cy={-130} rx={26} ry={16} fill="#EF4444" />
          <circle cx={-75} cy={-130} r={8} fill="#FEF2F2" />
          <circle cx={75} cy={-130} r={8} fill="#FEF2F2" />
        </g>
        {/* Wide eerie grin */}
        <path
          d="M -92 -28 Q 0 56 92 -28"
          fill="none"
          stroke="#CBD5E1"
          strokeWidth={8}
          strokeLinecap="round"
          opacity={0.75}
        />
      </g>
      {/* Bed edge above casting dark vignette */}
      <rect x={0} y={0} width={1080} height={240} fill="#0B0D14" stroke={OUTLINE} strokeWidth={8} />
    </g>
  );
};
