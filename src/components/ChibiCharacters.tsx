import React from 'react';
import { useCurrentFrame } from 'remotion';

export type ChibiRole = 'anak' | 'tatay' | 'mama' | 'grownAnak';
export type ChibiExpression = 'smile' | 'sad' | 'worried' | 'crying' | 'proud';
export type ArmPose = 'down' | 'raised' | 'reach' | 'chest';

export interface ChibiCharacterProps {
  role: ChibiRole;
  expression?: ChibiExpression;
  isSpeaking?: boolean;
  leftArm?: ArmPose;
  rightArm?: ArmPose;
  x?: number;
  y?: number;
  scale?: number;
  seed?: number;
}

const OUTLINE = '#2B1D1A';
const SKIN = '#FAD7B8';
const BLUSH = '#F09784';

const ROLE_STYLES: Record<
  ChibiRole,
  {
    hair: string;
    shirt: string;
    shirtAccent: string;
    pants: string;
    hasMustache?: boolean;
    hasBun?: boolean;
    hasApron?: boolean;
    hasEarrings?: boolean;
    isAdult?: boolean;
  }
> = {
  anak: {
    hair: '#1E1B2E',
    shirt: '#F4B942',
    shirtAccent: '#FFF5D6',
    pants: '#283655',
  },
  tatay: {
    hair: '#222436',
    shirt: '#2C9E99',
    shirtAccent: '#1E7874',
    pants: '#2B3040',
    hasMustache: true,
    isAdult: true,
  },
  mama: {
    hair: '#1E1B2E',
    shirt: '#EE6C7A',
    shirtAccent: '#D95362',
    pants: '#322942',
    hasBun: true,
    hasApron: true,
    hasEarrings: true,
    isAdult: true,
  },
  grownAnak: {
    hair: '#1E1B2E',
    shirt: '#3B6EA5',
    shirtAccent: '#F8FAFC',
    pants: '#1F2937',
    isAdult: true,
  },
};

const renderArmPath = (side: 'left' | 'right', pose: ArmPose): { d: string; handX: number; handY: number } => {
  const dir = side === 'left' ? -1 : 1;
  const shoulderX = dir * 70;
  const shoulderY = 18;

  if (pose === 'raised') {
    const handX = dir * 118;
    const handY = -36;
    return { d: `M ${shoulderX} ${shoulderY} Q ${dir * 108} 0 ${handX} ${handY}`, handX, handY };
  }
  if (pose === 'reach') {
    const handX = dir * 124;
    const handY = 26;
    return { d: `M ${shoulderX} ${shoulderY} Q ${dir * 100} 36 ${handX} ${handY}`, handX, handY };
  }
  if (pose === 'chest') {
    const handX = dir * 16;
    const handY = 46;
    return { d: `M ${shoulderX} ${shoulderY} Q ${dir * 66} 62 ${handX} ${handY}`, handX, handY };
  }
  const handX = dir * 88;
  const handY = 92;
  return { d: `M ${shoulderX} ${shoulderY} Q ${dir * 86} 58 ${handX} ${handY}`, handX, handY };
};

export const ChibiCharacter: React.FC<ChibiCharacterProps> = ({
  role,
  expression = 'smile',
  isSpeaking = false,
  leftArm = 'down',
  rightArm = 'down',
  x = 540,
  y = 1040,
  scale = 1,
  seed = 0,
}) => {
  const frame = useCurrentFrame();
  const cfg = ROLE_STYLES[role];

  const bobY = Math.sin((frame + seed * 17) * 0.08) * 5;
  const headTilt = isSpeaking ? Math.sin(frame * 0.24) * 1.8 : Math.sin((frame + seed * 11) * 0.05) * 1.2;

  const blinkPhase = (frame + seed * 29) % 105;
  const isBlinking = blinkPhase >= 100;
  const eyesClosed = isBlinking || expression === 'crying';

  const talkingOpen = isSpeaking && Math.sin(frame * 0.85) > -0.15;

  const leftArmGeom = renderArmPath('left', leftArm);
  const rightArmGeom = renderArmPath('right', rightArm);

  return (
    <g transform={`translate(${x}, ${y + bobY}) scale(${scale})`}>
      {/* Ground Shadow */}
      <ellipse cx={0} cy={176} rx={88} ry={18} fill="rgba(25, 16, 14, 0.26)" />

      {/* Legs */}
      <line x1={-32} y1={108} x2={-32} y2={166} stroke={OUTLINE} strokeWidth={15} strokeLinecap="round" />
      <line x1={32} y1={108} x2={32} y2={166} stroke={OUTLINE} strokeWidth={15} strokeLinecap="round" />
      <ellipse cx={-38} cy={170} rx={22} ry={10} fill="#1F1921" stroke={OUTLINE} strokeWidth={4} />
      <ellipse cx={38} cy={170} rx={22} ry={10} fill="#1F1921" stroke={OUTLINE} strokeWidth={4} />

      {/* Stick Arms */}
      <path d={leftArmGeom.d} fill="none" stroke={OUTLINE} strokeWidth={13} strokeLinecap="round" />
      <circle cx={leftArmGeom.handX} cy={leftArmGeom.handY} r={16} fill={SKIN} stroke={OUTLINE} strokeWidth={5} />

      <path d={rightArmGeom.d} fill="none" stroke={OUTLINE} strokeWidth={13} strokeLinecap="round" />
      <circle cx={rightArmGeom.handX} cy={rightArmGeom.handY} r={16} fill={SKIN} stroke={OUTLINE} strokeWidth={5} />

      {/* Torso */}
      <path
        d="M -64 6 C -68 58 -68 96 -56 116 L 56 116 C 68 96 68 58 64 6 Z"
        fill={cfg.shirt}
        stroke={OUTLINE}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      {/* Shorts / Skirt */}
      {cfg.hasApron ? (
        <>
          <path d="M -58 90 L 58 90 L 66 132 L -66 132 Z" fill={cfg.pants} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />
          <path d="M -42 26 L 42 26 L 48 112 L -48 112 Z" fill="#FDE6C4" stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
          <rect x={-22} y={66} width={44} height={24} rx={6} fill="#F7CFA0" stroke={OUTLINE} strokeWidth={4} />
        </>
      ) : (
        <path d="M -58 92 L 58 92 L 58 124 L -58 124 Z" fill={cfg.pants} stroke={OUTLINE} strokeWidth={6} strokeLinejoin="round" />
      )}

      {/* Collar & Pocket */}
      {!cfg.hasApron && (
        <>
          <polygon points="-24,6 0,34 24,6" fill={cfg.shirtAccent} stroke={OUTLINE} strokeWidth={5} strokeLinejoin="round" />
          <rect x={16} y={42} width={26} height={24} rx={5} fill="none" stroke={OUTLINE} strokeWidth={4} />
        </>
      )}

      {/* Sleeves */}
      <ellipse cx={-66} cy={22} rx={18} ry={24} transform="rotate(18 -66 22)" fill={cfg.shirt} stroke={OUTLINE} strokeWidth={6} />
      <ellipse cx={66} cy={22} rx={18} ry={24} transform="rotate(-18 66 22)" fill={cfg.shirt} stroke={OUTLINE} strokeWidth={6} />

      {/* Head Group */}
      <g transform={`translate(0, -108) rotate(${headTilt})`}>
        {/* Back Hair Bun for Mama */}
        {cfg.hasBun && <circle cx={42} cy={-108} r={34} fill={cfg.hair} stroke={OUTLINE} strokeWidth={6} />}

        {/* Ears */}
        <circle cx={-122} cy={14} r={20} fill={SKIN} stroke={OUTLINE} strokeWidth={6} />
        <circle cx={122} cy={14} r={20} fill={SKIN} stroke={OUTLINE} strokeWidth={6} />
        {cfg.hasEarrings && (
          <>
            <circle cx={-124} cy={34} r={7} fill="#FACC15" stroke={OUTLINE} strokeWidth={3} />
            <circle cx={124} cy={34} r={7} fill="#FACC15" stroke={OUTLINE} strokeWidth={3} />
          </>
        )}

        {/* Head Base */}
        <ellipse cx={0} cy={0} rx={122} ry={108} fill={SKIN} stroke={OUTLINE} strokeWidth={6.5} />

        {/* Blush Cheeks */}
        <ellipse cx={-74} cy={34} rx={20} ry={10} fill={BLUSH} opacity={0.65} />
        <ellipse cx={74} cy={34} rx={20} ry={10} fill={BLUSH} opacity={0.65} />

        {/* Hair */}
        {role === 'anak' && (
          <path
            d="M -124 -8 C -126 -86 -68 -124 0 -122 C 74 -122 126 -82 124 -8 C 110 -34 86 -42 58 -34 C 38 -52 10 -50 -10 -32 C -38 -48 -78 -44 -124 -8 Z"
            fill={cfg.hair}
            stroke={OUTLINE}
            strokeWidth={6}
            strokeLinejoin="round"
          />
        )}
        {role === 'tatay' && (
          <>
            <path
              d="M -122 -10 C -122 -86 -68 -120 0 -118 C 72 -118 122 -84 122 -10 C 102 -36 72 -44 40 -36 C 14 -52 -24 -52 -56 -36 C -84 -42 -108 -30 -122 -10 Z"
              fill={cfg.hair}
              stroke={OUTLINE}
              strokeWidth={6}
              strokeLinejoin="round"
            />
            <path d="M -116 -12 C -114 -34 -102 -46 -88 -48" fill="none" stroke="#9CA3AF" strokeWidth={7} strokeLinecap="round" />
            <path d="M 116 -12 C 114 -34 102 -46 88 -48" fill="none" stroke="#9CA3AF" strokeWidth={7} strokeLinecap="round" />
          </>
        )}
        {role === 'mama' && (
          <path
            d="M -122 -6 C -124 -86 -66 -122 0 -120 C 70 -120 124 -84 122 -6 C 98 -32 54 -44 10 -34 C -40 -46 -94 -32 -122 -6 Z"
            fill={cfg.hair}
            stroke={OUTLINE}
            strokeWidth={6}
            strokeLinejoin="round"
          />
        )}
        {role === 'grownAnak' && (
          <path
            d="M -124 -12 C -126 -92 -64 -128 6 -124 C 80 -120 126 -80 124 -10 C 102 -40 74 -48 42 -36 C 18 -56 -18 -56 -48 -36 C -82 -48 -108 -34 -124 -12 Z"
            fill={cfg.hair}
            stroke={OUTLINE}
            strokeWidth={6}
            strokeLinejoin="round"
          />
        )}

        {/* Eyebrows */}
        {expression === 'sad' || expression === 'worried' || expression === 'crying' ? (
          <>
            <path d="M -68 -24 Q -52 -30 -36 -38" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
            <path d="M 36 -38 Q 52 -30 68 -24" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M -68 -32 Q -52 -42 -36 -32" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
            <path d="M 36 -32 Q 52 -42 68 -32" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        {eyesClosed ? (
          <>
            <path d="M -66 4 Q -50 18 -34 4" fill="none" stroke={OUTLINE} strokeWidth={6.5} strokeLinecap="round" />
            <path d="M 34 4 Q 50 18 66 4" fill="none" stroke={OUTLINE} strokeWidth={6.5} strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx={-50} cy={4} rx={12} ry={16} fill={OUTLINE} />
            <circle cx={-54} cy={-2} r={4.5} fill="#FFFFFF" />
            <ellipse cx={50} cy={4} rx={12} ry={16} fill={OUTLINE} />
            <circle cx={46} cy={-2} r={4.5} fill="#FFFFFF" />
          </>
        )}

        {/* Tears */}
        {expression === 'crying' && (
          <>
            <path d="M -56 16 Q -64 46 -56 76" fill="none" stroke="#60A5FA" strokeWidth={10} strokeLinecap="round" opacity={0.85} />
            <path d="M 56 16 Q 64 46 56 76" fill="none" stroke="#60A5FA" strokeWidth={10} strokeLinecap="round" opacity={0.85} />
          </>
        )}

        {/* Mustache for Tatay */}
        {cfg.hasMustache && (
          <path
            d="M -26 42 Q -12 30 0 38 Q 12 30 26 42 Q 12 46 0 42 Q -12 46 -26 42 Z"
            fill={OUTLINE}
          />
        )}

        {/* Mouth (Lip-sync or expression) */}
        {talkingOpen ? (
          <ellipse cx={0} cy={cfg.hasMustache ? 60 : 54} rx={14} ry={12} fill="#7F1D1D" stroke={OUTLINE} strokeWidth={4.5} />
        ) : expression === 'sad' || expression === 'crying' || expression === 'worried' ? (
          <path
            d={`M -16 ${cfg.hasMustache ? 64 : 58} Q 0 ${cfg.hasMustache ? 50 : 44} 16 ${cfg.hasMustache ? 64 : 58}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth={5.5}
            strokeLinecap="round"
          />
        ) : (
          <path
            d={`M -18 ${cfg.hasMustache ? 54 : 48} Q 0 ${cfg.hasMustache ? 70 : 66} 18 ${cfg.hasMustache ? 54 : 48}`}
            fill="none"
            stroke={OUTLINE}
            strokeWidth={5.5}
            strokeLinecap="round"
          />
        )}
      </g>
    </g>
  );
};

export const PesoCoinProp: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => {
  const frame = useCurrentFrame();
  const pulse = 1 + Math.sin(frame * 0.16) * 0.05;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale * pulse})`}>
      <circle cx={0} cy={0} r={42} fill="#FACC15" stroke={OUTLINE} strokeWidth={6} />
      <circle cx={0} cy={0} r={32} fill="#FDE047" stroke="#D97706" strokeWidth={3} />
      <text
        x={0}
        y={13}
        textAnchor="middle"
        fontSize={36}
        fontWeight={900}
        fill={OUTLINE}
        fontFamily="Arial, sans-serif"
      >
        ₱20
      </text>
    </g>
  );
};

export const TuyoMealProp: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const frame = useCurrentFrame();
  const steamOffset = Math.sin(frame * 0.12) * 6;
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Plate */}
      <ellipse cx={0} cy={18} rx={125} ry={34} fill="#E2E8F0" stroke={OUTLINE} strokeWidth={5.5} />
      <ellipse cx={0} cy={12} rx={96} ry={22} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={3} />
      {/* Rice Mound */}
      <path d="M -64 14 Q -40 -34 10 -28 Q 48 -24 52 14 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth={4.5} />
      {/* Small Tuyo Fish */}
      <ellipse cx={30} cy={14} rx={42} ry={12} transform="rotate(-8 30 14)" fill="#B45309" stroke={OUTLINE} strokeWidth={4} />
      <polygon points="66,8 86,-2 82,20" fill="#92400E" stroke={OUTLINE} strokeWidth={3.5} />
      {/* Steam */}
      <path d={`M -20 -42 Q ${-30 + steamOffset} -72 -14 -102`} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={6} strokeLinecap="round" />
      <path d={`M 16 -46 Q ${26 - steamOffset} -76 12 -106`} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};

export const GiftBagProp: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y})`}>
    <path d="M -28 -44 Q 0 -86 28 -44" fill="none" stroke={OUTLINE} strokeWidth={7} strokeLinecap="round" />
    <rect x={-52} y={-44} width={104} height={110} rx={14} fill="#D97706" stroke={OUTLINE} strokeWidth={6} />
    <rect x={-52} y={-44} width={104} height={24} rx={8} fill="#F59E0B" stroke={OUTLINE} strokeWidth={5} />
    <path d="M 0 18 C -14 0 -30 16 0 40 C 30 16 14 0 0 18 Z" fill="#EF4444" stroke={OUTLINE} strokeWidth={4} />
  </g>
);
