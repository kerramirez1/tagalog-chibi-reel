import React from 'react';
import { useCurrentFrame } from 'remotion';

export type HorrorChibiRole =
  | 'kuya'
  | 'youngKuya'
  | 'nico'
  | 'nico8'
  | 'nanay'
  | 'nanayBurial'
  | 'albularyo'
  | 'elena'
  | 'lolaSister'
  | 'oldWoman'
  | 'tanod'
  | 'ghostKid';

export type HorrorExpression =
  | 'neutral'
  | 'smile'
  | 'worried'
  | 'sad'
  | 'shocked'
  | 'terrified'
  | 'crying'
  | 'closedEyes'
  | 'eerieSmile';

export type HorrorArmPose =
  | 'down'
  | 'raised'
  | 'reach'
  | 'chest'
  | 'coverEyes'
  | 'point'
  | 'tremble';

export interface HorrorChibiProps {
  role: HorrorChibiRole;
  expression?: HorrorExpression;
  isSpeaking?: boolean;
  leftArm?: HorrorArmPose;
  rightArm?: HorrorArmPose;
  x?: number;
  y?: number;
  scale?: number;
  seed?: number;
  facing?: 'left' | 'right' | 'front' | 'back';
  tremble?: boolean;
  coldChill?: boolean;
  hasBothShoes?: boolean;
  opacity?: number;
  ghostly?: boolean;
}

const OUTLINE = '#1B141A';

interface RoleVisualConfig {
  skin: string;
  hair: string;
  shirt: string;
  shirtAccent: string;
  pants: string;
  blush: string;
  hairStyle: 'shortPart' | 'messyBoy' | 'bun' | 'elderGray' | 'girlRibbon' | 'longCreepy' | 'cap';
  isSkirt?: boolean;
  hasMustache?: boolean;
  hasScar?: boolean;
  hasGlasses?: boolean;
  hasShawl?: boolean;
  isBarefoot?: boolean;
  oneRedShoe?: boolean;
  isChild?: boolean;
}

const ROLE_CONFIG: Record<HorrorChibiRole, RoleVisualConfig> = {
  kuya: {
    skin: '#F6CFB2',
    hair: '#191825',
    shirt: '#2E3A4D',
    shirtAccent: '#94A3B8',
    pants: '#171C26',
    blush: '#E58F80',
    hairStyle: 'shortPart',
  },
  youngKuya: {
    skin: '#F6CFB2',
    hair: '#1B1926',
    shirt: '#D97706',
    shirtAccent: '#FEF3C7',
    pants: '#1E293B',
    blush: '#E89282',
    hairStyle: 'shortPart',
    isChild: true,
  },
  nico: {
    skin: '#F2C9AE',
    hair: '#1A1826',
    shirt: '#EAB308',
    shirtAccent: '#FEF9C3',
    pants: '#28354D',
    blush: '#E58F80',
    hairStyle: 'messyBoy',
    hasScar: true,
    isBarefoot: true,
    isChild: true,
  },
  nico8: {
    skin: '#F6CFB2',
    hair: '#1A1826',
    shirt: '#F8FAFC',
    shirtAccent: '#1D4ED8',
    pants: '#1E3A8A',
    blush: '#E58F80',
    hairStyle: 'messyBoy',
    hasScar: true,
    isChild: true,
  },
  nanay: {
    skin: '#F4CCB0',
    hair: '#221E2D',
    shirt: '#9D4E63',
    shirtAccent: '#F3D4DC',
    pants: '#2D243B',
    blush: '#E28A80',
    hairStyle: 'bun',
    isSkirt: true,
    hasShawl: true,
  },
  nanayBurial: {
    skin: '#DCE2EC',
    hair: '#1E1B29',
    shirt: '#F1F5F9',
    shirtAccent: '#CBD5E1',
    pants: '#E2E8F0',
    blush: '#B8C0D0',
    hairStyle: 'bun',
    isSkirt: true,
  },
  albularyo: {
    skin: '#E2B89B',
    hair: '#CBD5E1',
    shirt: '#4A3728',
    shirtAccent: '#D6B68B',
    pants: '#29211B',
    blush: '#C98474',
    hairStyle: 'elderGray',
    hasMustache: true,
    hasShawl: true,
  },
  elena: {
    skin: '#E8D6CE',
    hair: '#1F1A29',
    shirt: '#B91C1C',
    shirtAccent: '#FCA5A5',
    pants: '#991B1B',
    blush: '#D88B8B',
    hairStyle: 'girlRibbon',
    isSkirt: true,
    oneRedShoe: true,
    isChild: true,
  },
  lolaSister: {
    skin: '#EAC1A6',
    hair: '#CBD5E1',
    shirt: '#5B4B6B',
    shirtAccent: '#E9D5FF',
    pants: '#2B2336',
    blush: '#CE8C80',
    hairStyle: 'bun',
    isSkirt: true,
    hasGlasses: true,
    hasShawl: true,
  },
  oldWoman: {
    skin: '#B4BEBE',
    hair: '#0C0D12',
    shirt: '#23272F',
    shirtAccent: '#475569',
    pants: '#111419',
    blush: '#7F8C8D',
    hairStyle: 'longCreepy',
    isSkirt: true,
  },
  tanod: {
    skin: '#E7BC9D',
    hair: '#1E293B',
    shirt: '#1E40AF',
    shirtAccent: '#FACC15',
    pants: '#1F2937',
    blush: '#C98474',
    hairStyle: 'cap',
    hasMustache: true,
  },
  ghostKid: {
    skin: '#D6DFE8',
    hair: '#1E2430',
    shirt: '#64748B',
    shirtAccent: '#CBD5E1',
    pants: '#334155',
    blush: '#94A3B8',
    hairStyle: 'messyBoy',
    isBarefoot: true,
    isChild: true,
  },
};

const getArmGeom = (
  side: 'left' | 'right',
  pose: HorrorArmPose,
  frame: number,
  seed: number
): { d: string; handX: number; handY: number } => {
  const dir = side === 'left' ? -1 : 1;
  const sx = dir * 68;
  const sy = 18;
  const jitter = pose === 'tremble' ? Math.sin((frame + seed * 5) * 1.4) * 5 : 0;

  switch (pose) {
    case 'raised':
      return {
        d: `M ${sx} ${sy} Q ${dir * 108} ${-4 + jitter} ${dir * 116} ${-38 + jitter}`,
        handX: dir * 116,
        handY: -38 + jitter,
      };
    case 'reach':
      return {
        d: `M ${sx} ${sy} Q ${dir * 102} ${32 + jitter} ${dir * 124} ${22 + jitter}`,
        handX: dir * 124,
        handY: 22 + jitter,
      };
    case 'chest':
      return {
        d: `M ${sx} ${sy} Q ${dir * 66} 62 ${dir * 18} 44`,
        handX: dir * 18,
        handY: 44,
      };
    case 'coverEyes':
      return {
        d: `M ${sx} ${sy} Q ${dir * 106} -52 ${dir * 42} -96`,
        handX: dir * 42,
        handY: -96,
      };
    case 'point':
      return {
        d: `M ${sx} ${sy} L ${dir * 136} ${-8 + jitter}`,
        handX: dir * 136,
        handY: -8 + jitter,
      };
    case 'tremble':
      return {
        d: `M ${sx} ${sy} Q ${dir * 86} ${52 + jitter} ${dir * 72} ${74 + jitter}`,
        handX: dir * 72,
        handY: 74 + jitter,
      };
    default:
      return {
        d: `M ${sx} ${sy} Q ${dir * 86} 58 ${dir * 86} 92`,
        handX: dir * 86,
        handY: 92,
      };
  }
};

const renderHairBack = (cfg: RoleVisualConfig, frame: number) => {
  if (cfg.hairStyle === 'bun') {
    return <circle cx={40} cy={-108} r={34} fill={cfg.hair} stroke={OUTLINE} strokeWidth={6} />;
  }
  if (cfg.hairStyle === 'longCreepy') {
    const sway = Math.sin(frame * 0.08) * 10;
    return (
      <path
        d={`M -126 -30 Q -156 110 ${-134 + sway} 265 L ${134 + sway} 265 Q 156 110 126 -30 Z`}
        fill={cfg.hair}
        stroke={OUTLINE}
        strokeWidth={6}
      />
    );
  }
  if (cfg.hairStyle === 'girlRibbon') {
    return (
      <>
        <path
          d="M -112 -20 Q -134 55 -102 108 L 102 108 Q 134 55 112 -20 Z"
          fill={cfg.hair}
          stroke={OUTLINE}
          strokeWidth={6}
        />
        <circle cx={-66} cy={-96} r={16} fill="#EF4444" stroke={OUTLINE} strokeWidth={4} />
        <circle cx={66} cy={-96} r={16} fill="#EF4444" stroke={OUTLINE} strokeWidth={4} />
      </>
    );
  }
  return null;
};

const renderHairFront = (cfg: RoleVisualConfig) => {
  switch (cfg.hairStyle) {
    case 'messyBoy':
      return (
        <path
          d="M -126 -8 C -128 -88 -66 -126 4 -122 C 76 -120 126 -82 124 -8 C 106 -38 82 -44 58 -28 C 36 -54 8 -50 -10 -24 C -36 -52 -78 -44 -126 -8 Z"
          fill={cfg.hair}
          stroke={OUTLINE}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      );
    case 'elderGray':
      return (
        <>
          <path
            d="M -122 -14 C -122 -84 -68 -116 0 -116 C 70 -116 122 -84 122 -14 C 98 -42 60 -52 0 -46 C -60 -52 -98 -42 -122 -14 Z"
            fill={cfg.hair}
            stroke={OUTLINE}
            strokeWidth={6}
          />
          <path d="M -30 -54 Q 0 -76 30 -54" fill="none" stroke="#94A3B8" strokeWidth={5} />
        </>
      );
    case 'longCreepy':
      return (
        <path
          d="M -126 -10 C -126 -90 -68 -124 0 -124 C 72 -124 126 -88 126 -10 C 104 -40 74 -44 56 -16 C 32 -52 10 -46 -4 -8 C -22 -48 -56 -44 -76 -14 C -96 -42 -112 -32 -126 -10 Z"
          fill={cfg.hair}
          stroke={OUTLINE}
          strokeWidth={6}
        />
      );
    case 'cap':
      return (
        <>
          <path
            d="M -122 -14 C -122 -86 -64 -122 0 -122 C 66 -122 122 -86 122 -14 Z"
            fill="#1E3A8A"
            stroke={OUTLINE}
            strokeWidth={6}
          />
          <path d="M -128 -16 Q 0 -36 138 -12 Q 70 4 -128 -16 Z" fill="#172554" stroke={OUTLINE} strokeWidth={5} />
        </>
      );
    case 'girlRibbon':
      return (
        <path
          d="M -122 -8 C -124 -86 -64 -122 0 -120 C 70 -120 124 -84 122 -8 C 94 -34 52 -42 12 -24 C -24 -42 -84 -36 -122 -8 Z"
          fill={cfg.hair}
          stroke={OUTLINE}
          strokeWidth={6}
        />
      );
    default:
      return (
        <path
          d="M -124 -10 C -126 -88 -66 -124 2 -122 C 74 -120 126 -82 124 -10 C 104 -38 74 -44 46 -34 C 22 -52 -16 -52 -46 -34 C -82 -46 -106 -32 -124 -10 Z"
          fill={cfg.hair}
          stroke={OUTLINE}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      );
  }
};

export const HorrorChibi: React.FC<HorrorChibiProps> = ({
  role,
  expression = 'neutral',
  isSpeaking = false,
  leftArm = 'down',
  rightArm = 'down',
  x = 540,
  y = 1080,
  scale = 1,
  seed = 0,
  facing = 'front',
  tremble = false,
  coldChill = false,
  hasBothShoes = false,
  opacity = 1,
  ghostly = false,
}) => {
  const frame = useCurrentFrame();
  const cfg = ROLE_CONFIG[role];

  const bobY = Math.sin((frame + seed * 17) * 0.08) * (ghostly ? 9 : 4.5);
  const shakeX = tremble ? Math.sin(frame * 1.9 + seed) * 4.5 : 0;
  const headTilt = isSpeaking
    ? Math.sin(frame * 0.28) * 2.2
    : Math.sin((frame + seed * 13) * 0.05) * 1.3;

  const blinkPhase = (frame + seed * 31) % 110;
  const isBlinking = blinkPhase >= 105;
  const eyesClosed = isBlinking || expression === 'closedEyes' || expression === 'crying';
  const talkingOpen = isSpeaking && Math.sin(frame * 0.85) > -0.15;

  const leftGeom = getArmGeom('left', leftArm, frame, seed);
  const rightGeom = getArmGeom('right', rightArm, frame, seed + 3);

  const flipX = facing === 'left' ? -1 : 1;
  const skinColor = coldChill ? '#CBD5E1' : cfg.skin;

  return (
    <g
      opacity={opacity * (ghostly ? 0.86 : 1)}
      transform={`translate(${x + shakeX}, ${y + bobY}) scale(${scale * flipX}, ${scale})`}
    >
      {/* Ground Shadow */}
      {!ghostly && <ellipse cx={0} cy={176} rx={86} ry={17} fill="rgba(8, 10, 18, 0.42)" />}

      {/* Cold chill / ghost aura */}
      {(coldChill || ghostly) && (
        <ellipse
          cx={0}
          cy={18}
          rx={135}
          ry={190}
          fill={ghostly ? 'rgba(148, 163, 184, 0.12)' : 'rgba(96, 165, 250, 0.16)'}
        />
      )}

      {/* Legs & Shoes */}
      <line x1={-32} y1={108} x2={-32} y2={166} stroke={OUTLINE} strokeWidth={15} strokeLinecap="round" />
      <line x1={32} y1={108} x2={32} y2={166} stroke={OUTLINE} strokeWidth={15} strokeLinecap="round" />

      {/* Left foot */}
      {cfg.isBarefoot ? (
        <ellipse cx={-38} cy={170} rx={19} ry={9} fill={skinColor} stroke={OUTLINE} strokeWidth={4} />
      ) : cfg.oneRedShoe ? (
        <ellipse cx={-38} cy={170} rx={22} ry={10} fill="#DC2626" stroke={OUTLINE} strokeWidth={4} />
      ) : (
        <ellipse cx={-38} cy={170} rx={22} ry={10} fill="#18181B" stroke={OUTLINE} strokeWidth={4} />
      )}

      {/* Right foot */}
      {cfg.isBarefoot ? (
        <ellipse cx={38} cy={170} rx={19} ry={9} fill={skinColor} stroke={OUTLINE} strokeWidth={4} />
      ) : cfg.oneRedShoe && !hasBothShoes ? (
        <ellipse cx={38} cy={170} rx={19} ry={9} fill={skinColor} stroke={OUTLINE} strokeWidth={4} />
      ) : cfg.oneRedShoe && hasBothShoes ? (
        <ellipse cx={38} cy={170} rx={22} ry={10} fill="#DC2626" stroke={OUTLINE} strokeWidth={4} />
      ) : (
        <ellipse cx={38} cy={170} rx={22} ry={10} fill="#18181B" stroke={OUTLINE} strokeWidth={4} />
      )}

      {/* Arms */}
      <path d={leftGeom.d} fill="none" stroke={OUTLINE} strokeWidth={13} strokeLinecap="round" />
      <circle cx={leftGeom.handX} cy={leftGeom.handY} r={15} fill={skinColor} stroke={OUTLINE} strokeWidth={4.5} />

      <path d={rightGeom.d} fill="none" stroke={OUTLINE} strokeWidth={13} strokeLinecap="round" />
      <circle cx={rightGeom.handX} cy={rightGeom.handY} r={15} fill={skinColor} stroke={OUTLINE} strokeWidth={4.5} />

      {/* Torso */}
      <path
        d="M -64 6 C -68 58 -68 96 -56 116 L 56 116 C 68 96 68 58 64 6 Z"
        fill={cfg.shirt}
        stroke={OUTLINE}
        strokeWidth={6}
        strokeLinejoin="round"
      />

      {/* Skirt or Shorts/Pants */}
      {cfg.isSkirt ? (
        <path
          d="M -58 84 L 58 84 L 72 138 L -72 138 Z"
          fill={cfg.pants}
          stroke={OUTLINE}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M -58 92 L 58 92 L 58 124 L -58 124 Z"
          fill={cfg.pants}
          stroke={OUTLINE}
          strokeWidth={6}
          strokeLinejoin="round"
        />
      )}

      {/* Collar / Shawl / Dress details */}
      {cfg.hasShawl && (
        <path
          d="M -64 8 Q 0 46 64 8 L 48 54 Q 0 72 -48 54 Z"
          fill={cfg.shirtAccent}
          opacity={0.85}
          stroke={OUTLINE}
          strokeWidth={4}
        />
      )}
      {!cfg.isSkirt && (
        <polygon points="-22,6 0,34 22,6" fill={cfg.shirtAccent} stroke={OUTLINE} strokeWidth={4.5} strokeLinejoin="round" />
      )}
      {role === 'nanayBurial' && (
        <path d="M -26 6 Q 0 28 26 6" fill="none" stroke="#94A3B8" strokeWidth={5} />
      )}

      {/* Sleeves */}
      <ellipse cx={-66} cy={22} rx={17} ry={23} transform="rotate(18 -66 22)" fill={cfg.shirt} stroke={OUTLINE} strokeWidth={5.5} />
      <ellipse cx={66} cy={22} rx={17} ry={23} transform="rotate(-18 66 22)" fill={cfg.shirt} stroke={OUTLINE} strokeWidth={5.5} />

      {/* Head */}
      <g transform={`translate(0, -108) rotate(${headTilt})`}>
        {renderHairBack(cfg, frame)}

        {facing === 'back' ? (
          <>
            <circle cx={-120} cy={14} r={18} fill={skinColor} stroke={OUTLINE} strokeWidth={6} />
            <circle cx={120} cy={14} r={18} fill={skinColor} stroke={OUTLINE} strokeWidth={6} />
            <ellipse cx={0} cy={0} rx={122} ry={108} fill={cfg.hair} stroke={OUTLINE} strokeWidth={6.5} />
            {cfg.hairStyle === 'bun' && (
              <circle cx={0} cy={-16} r={34} fill={cfg.hair} stroke={OUTLINE} strokeWidth={6} />
            )}
          </>
        ) : (
          <>
            <circle cx={-122} cy={14} r={19} fill={skinColor} stroke={OUTLINE} strokeWidth={6} />
            <circle cx={122} cy={14} r={19} fill={skinColor} stroke={OUTLINE} strokeWidth={6} />
            <ellipse cx={0} cy={0} rx={122} ry={108} fill={skinColor} stroke={OUTLINE} strokeWidth={6.5} />

            {/* Subtle chill shadow over top of face when cold/scared */}
            {(coldChill || expression === 'terrified') && (
              <path
                d="M -116 -24 C -106 -96 106 -96 116 -24 Q 0 -10 -116 -24 Z"
                fill="rgba(30, 58, 138, 0.28)"
              />
            )}

            {/* Blush */}
            <ellipse cx={-74} cy={34} rx={19} ry={9} fill={cfg.blush} opacity={0.55} />
            <ellipse cx={74} cy={34} rx={19} ry={9} fill={cfg.blush} opacity={0.55} />

            {/* Hair */}
            {renderHairFront(cfg)}

            {/* Small scar on Nico's left eyebrow (viewer right) */}
            {cfg.hasScar && (
              <path
                d="M 46 -44 L 62 -18"
                stroke="#B91C1C"
                strokeWidth={5}
                strokeLinecap="round"
                opacity={0.78}
              />
            )}

            {/* Eyebrows */}
            {expression === 'shocked' || expression === 'terrified' ? (
              <>
                <path d="M -68 -42 Q -50 -56 -34 -40" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
                <path d="M 34 -40 Q 50 -56 68 -42" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
              </>
            ) : expression === 'sad' || expression === 'worried' || expression === 'crying' ? (
              <>
                <path d="M -68 -24 Q -52 -30 -36 -38" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
                <path d="M 36 -38 Q 52 -30 68 -24" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M -68 -32 Q -52 -40 -36 -32" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
                <path d="M 36 -32 Q 52 -40 68 -32" fill="none" stroke={OUTLINE} strokeWidth={6} strokeLinecap="round" />
              </>
            )}

            {/* Eyes */}
            {eyesClosed ? (
              expression === 'smile' ? (
                <>
                  <path d="M -66 10 Q -50 -6 -34 10" fill="none" stroke={OUTLINE} strokeWidth={6.5} strokeLinecap="round" />
                  <path d="M 34 10 Q 50 -6 66 10" fill="none" stroke={OUTLINE} strokeWidth={6.5} strokeLinecap="round" />
                </>
              ) : (
                <>
                  <path d="M -66 4 Q -50 18 -34 4" fill="none" stroke={OUTLINE} strokeWidth={6.5} strokeLinecap="round" />
                  <path d="M 34 4 Q 50 18 66 4" fill="none" stroke={OUTLINE} strokeWidth={6.5} strokeLinecap="round" />
                </>
              )
            ) : expression === 'shocked' || expression === 'terrified' ? (
              <>
                <circle cx={-50} cy={4} r={22} fill="#FFFFFF" stroke={OUTLINE} strokeWidth={5} />
                <circle cx={-50} cy={6} r={7} fill={OUTLINE} />
                <circle cx={50} cy={4} r={22} fill="#FFFFFF" stroke={OUTLINE} strokeWidth={5} />
                <circle cx={50} cy={6} r={7} fill={OUTLINE} />
              </>
            ) : role === 'oldWoman' ? (
              <>
                <ellipse cx={-50} cy={4} rx={15} ry={16} fill="#09090B" />
                <circle cx={-50} cy={4} r={5} fill="#FCA5A5" />
                <ellipse cx={50} cy={4} rx={15} ry={16} fill="#09090B" />
                <circle cx={50} cy={4} r={5} fill="#FCA5A5" />
              </>
            ) : (
              <>
                <ellipse cx={-50} cy={4} rx={12} ry={16} fill={OUTLINE} />
                <circle cx={-54} cy={-2} r={4.5} fill="#FFFFFF" />
                <ellipse cx={50} cy={4} rx={12} ry={16} fill={OUTLINE} />
                <circle cx={46} cy={-2} r={4.5} fill="#FFFFFF" />
              </>
            )}

            {/* Glasses for Lola's sister */}
            {cfg.hasGlasses && (
              <g>
                <circle cx={-50} cy={4} r={25} fill="rgba(226,232,240,0.18)" stroke={OUTLINE} strokeWidth={4.5} />
                <circle cx={50} cy={4} r={25} fill="rgba(226,232,240,0.18)" stroke={OUTLINE} strokeWidth={4.5} />
                <line x1={-25} y1={4} x2={25} y2={4} stroke={OUTLINE} strokeWidth={4.5} />
              </g>
            )}

            {/* Cold sweat drop when shocked/terrified */}
            {(expression === 'shocked' || expression === 'terrified') && (
              <path
                d="M 92 -34 Q 106 -10 92 2 Q 78 -10 92 -34 Z"
                fill="#7DD3FC"
                stroke={OUTLINE}
                strokeWidth={3.5}
              />
            )}

            {/* Tears */}
            {expression === 'crying' && (
              <>
                <path d="M -56 16 Q -64 46 -56 76" fill="none" stroke="#60A5FA" strokeWidth={9} strokeLinecap="round" opacity={0.85} />
                <path d="M 56 16 Q 64 46 56 76" fill="none" stroke="#60A5FA" strokeWidth={9} strokeLinecap="round" opacity={0.85} />
              </>
            )}

            {/* Mustache */}
            {cfg.hasMustache && (
              <path
                d="M -28 40 Q -12 28 0 36 Q 12 28 28 40 Q 12 46 0 42 Q -12 46 -28 40 Z"
                fill={cfg.hair === '#CBD5E1' ? '#94A3B8' : OUTLINE}
              />
            )}

            {/* Mouth */}
            {talkingOpen ? (
              <ellipse cx={0} cy={cfg.hasMustache ? 60 : 54} rx={14} ry={12} fill="#7F1D1D" stroke={OUTLINE} strokeWidth={4.5} />
            ) : expression === 'shocked' || expression === 'terrified' ? (
              <ellipse cx={0} cy={56} rx={13} ry={16} fill="#450A0A" stroke={OUTLINE} strokeWidth={4.5} />
            ) : expression === 'eerieSmile' ? (
              <path
                d="M -28 44 Q 0 74 28 44"
                fill="#450A0A"
                stroke={OUTLINE}
                strokeWidth={5}
                strokeLinejoin="round"
              />
            ) : expression === 'sad' || expression === 'crying' || expression === 'worried' ? (
              <path
                d={`M -16 ${cfg.hasMustache ? 64 : 58} Q 0 ${cfg.hasMustache ? 50 : 44} 16 ${cfg.hasMustache ? 64 : 58}`}
                fill="none"
                stroke={OUTLINE}
                strokeWidth={5.5}
                strokeLinecap="round"
              />
            ) : expression === 'smile' ? (
              <path
                d={`M -20 ${cfg.hasMustache ? 54 : 48} Q 0 ${cfg.hasMustache ? 72 : 68} 20 ${cfg.hasMustache ? 54 : 48}`}
                fill="none"
                stroke={OUTLINE}
                strokeWidth={5.5}
                strokeLinecap="round"
              />
            ) : (
              <line x1={-15} y1={cfg.hasMustache ? 58 : 54} x2={15} y2={cfg.hasMustache ? 58 : 54} stroke={OUTLINE} strokeWidth={5.5} strokeLinecap="round" />
            )}
          </>
        )}
      </g>
    </g>
  );
};
