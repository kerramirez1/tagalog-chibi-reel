import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { BaleteTreeHero, CandleFlame, CoffinProp } from './HorrorProps';

const OUTLINE = '#1B141A';

export const HorrorVignette: React.FC<{ intensity?: number }> = ({ intensity = 0.92 }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: `radial-gradient(circle at 50% 44%, rgba(6, 7, 14, 0) 32%, rgba(6, 7, 14, ${intensity * 0.65}) 76%, rgba(4, 5, 10, ${intensity}) 100%)`,
      pointerEvents: 'none',
      zIndex: 20,
    }}
  />
);

export const BottomSubtitleScrim: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background:
        'linear-gradient(to top, rgba(6, 7, 12, 0.94) 0%, rgba(6, 7, 12, 0.58) 25%, rgba(6, 7, 12, 0) 46%)',
      pointerEvents: 'none',
      zIndex: 22,
    }}
  />
);

export const DriftingEmbers: React.FC<{ color?: string; count?: number; rise?: boolean }> = ({
  color = '#FBBF24',
  count = 16,
  rise = true,
}) => {
  const frame = useCurrentFrame();
  return (
    <g pointerEvents="none">
      {Array.from({ length: count }).map((_, idx) => {
        const xBase = ((idx * 173) % 980) + 50;
        const x = xBase + Math.sin(frame * 0.04 + idx) * 24;
        const yBase = ((idx * 239) % 1500) + 120;
        const dir = rise ? -1 : 1;
        const driftY = (yBase + dir * frame * (0.65 + (idx % 3) * 0.3)) % 1520;
        const y = driftY < 0 ? driftY + 1520 : driftY;
        const opacity = 0.2 + 0.55 * Math.abs(Math.sin(frame * 0.07 + idx));
        const r = 3.5 + (idx % 3) * 2.5;
        return <circle key={idx} cx={x} cy={y} r={r} fill={color} opacity={opacity} />;
      })}
    </g>
  );
};

export const CreepingMist: React.FC<{ opacity?: number }> = ({ opacity = 0.28 }) => {
  const frame = useCurrentFrame();
  const dx1 = Math.sin(frame * 0.022) * 85;
  const dx2 = Math.cos(frame * 0.018) * 95;
  return (
    <g pointerEvents="none" opacity={opacity}>
      <ellipse cx={300 + dx1} cy={1210} rx={440} ry={95} fill="#CBD5E1" />
      <ellipse cx={780 + dx2} cy={1265} rx={460} ry={105} fill="#94A3B8" />
    </g>
  );
};

export const SceneCamera: React.FC<{
  children: React.ReactNode;
  zoomFrom?: number;
  zoomTo?: number;
  panX?: number;
  panY?: number;
  durationFrames: number;
  shake?: number;
  lightningFrame?: number;
  coldTint?: boolean;
}> = ({
  children,
  zoomFrom = 1.0,
  zoomTo = 1.07,
  panX = 0,
  panY = 0,
  durationFrames,
  shake = 0,
  lightningFrame,
  coldTint = false,
}) => {
  const frame = useCurrentFrame();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationFrames)));
  const scale = zoomFrom + (zoomTo - zoomFrom) * progress;
  const tx = panX * progress + (shake > 0 ? Math.sin(frame * 2.3) * shake : 0);
  const ty = panY * progress + (shake > 0 ? Math.cos(frame * 2.9) * shake : 0);

  let flashOpacity = 0;
  if (lightningFrame !== undefined && frame >= lightningFrame && frame <= lightningFrame + 14) {
    const lf = frame - lightningFrame;
    flashOpacity = lf < 3 ? 0.78 : lf < 6 ? 0.15 : lf < 9 ? 0.52 : interpolate(lf, [9, 14], [0.4, 0]);
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#05060B' }}>
      <svg
        viewBox="0 0 1080 1920"
        width="100%"
        height="100%"
        style={{
          transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
          transformOrigin: '50% 44%',
        }}
      >
        {children}
      </svg>
      {coldTint && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(30, 58, 138, 0.22)',
            mixBlendMode: 'multiply',
            pointerEvents: 'none',
            zIndex: 18,
          }}
        />
      )}
      {flashOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: `rgba(226, 232, 240, ${flashOpacity})`,
            pointerEvents: 'none',
            zIndex: 25,
          }}
        />
      )}
      <HorrorVignette />
      <BottomSubtitleScrim />
    </AbsoluteFill>
  );
};

export const BurolLamayBg: React.FC<{ withCoffin?: boolean }> = ({ withCoffin = true }) => (
  <g>
    <defs>
      <radialGradient id="wakeGlow" cx="50%" cy="38%" r="58%">
        <stop offset="0%" stopColor="#3B251E" />
        <stop offset="65%" stopColor="#1A1216" />
        <stop offset="100%" stopColor="#09080E" />
      </radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#wakeGlow)" />
    {/* Wood panels */}
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={i * 95} y1={0} x2={i * 95} y2={1300} stroke="#140D10" strokeWidth={4} />
    ))}
    {/* Draped mourning curtains */}
    <path d="M 0 0 L 240 0 Q 190 480 0 920 Z" fill="#1E1B2E" stroke={OUTLINE} strokeWidth={5} />
    <path d="M 1080 0 L 840 0 Q 890 480 1080 920 Z" fill="#1E1B2E" stroke={OUTLINE} strokeWidth={5} />
    {/* Funeral Photo on easel */}
    <rect x={445} y={240} width={190} height={240} rx={10} fill="#1E1B24" stroke="#94A3B8" strokeWidth={5} />
    <circle cx={540} cy={340} r={42} fill="#CBD5E1" />
    <path d="M 480 440 Q 540 385 600 440 Z" fill="#64748B" />
    <line x1={430} y1={225} x2={520} y2={290} stroke="#09090B" strokeWidth={12} />

    {withCoffin && <CoffinProp x={540} y={650} scale={0.95} />}

    {/* Floor */}
    <rect x={0} y={1195} width={1080} height={725} fill="#261A18" stroke={OUTLINE} strokeWidth={5} />
    <DriftingEmbers color="#FCD34D" count={12} />
  </g>
);

export const UnderTablePovBg: React.FC = () => (
  <g>
    <rect width={1080} height={1920} fill="#0D0B12" />
    {/* Upper room hint above tablecloth */}
    <rect x={0} y={0} width={1080} height={480} fill="#23191A" />
    <CandleFlame x={180} y={320} scale={1.2} seed={1} />
    <CandleFlame x={900} y={320} scale={1.2} seed={2} />
    {/* Long white wake tablecloth hanging down */}
    <path
      d="M 0 360 L 1080 360 L 1080 560 Q 820 620 540 570 Q 260 620 0 560 Z"
      fill="#CBD5E1"
      stroke={OUTLINE}
      strokeWidth={7}
    />
    {/* Deep shadow beneath the table */}
    <rect x={0} y={560} width={1080} height={680} fill="#07060B" opacity={0.85} />
    {/* Wooden Floor */}
    <rect x={0} y={1200} width={1080} height={720} fill="#2B1C19" stroke={OUTLINE} strokeWidth={5} />
  </g>
);

export const QuezonBarrioBg: React.FC<{ twilight?: boolean }> = ({ twilight = false }) => {
  const skyTop = twilight ? '#1E1B4B' : '#335C75';
  const skyBottom = twilight ? '#9A3412' : '#E7B98A';

  return (
    <g>
      <defs>
        <linearGradient id={twilight ? 'quezonDusk' : 'quezonDay'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill={`url(#${twilight ? 'quezonDusk' : 'quezonDay'})`} />
      {/* Distant Quezon hills */}
      <path d="M 0 880 Q 260 720 540 840 Q 820 710 1080 860 L 1080 1240 L 0 1240 Z" fill={twilight ? '#1E293B' : '#2D5A4C'} />
      {/* Massive Balete looming behind the house */}
      <BaleteTreeHero x={760} y={760} scale={0.78} eerieEyes={twilight} />

      {/* Rural Quezon house */}
      <rect x={90} y={760} width={520} height={460} fill="#9C6B49" stroke={OUTLINE} strokeWidth={6} />
      <polygon points="50,770 150,590 560,590 650,770" fill="#7C2D12" stroke={OUTLINE} strokeWidth={7} strokeLinejoin="round" />
      <rect x={285} y={910} width={130} height={310} fill="#451A03" stroke={OUTLINE} strokeWidth={5} />
      <rect x={140} y={880} width={110} height={115} fill={twilight ? '#FDE047' : '#FEF3C7'} stroke={OUTLINE} strokeWidth={5} />

      {/* Ground */}
      <rect x={0} y={1205} width={1080} height={715} fill={twilight ? '#1E2922' : '#4D6B44'} stroke={OUTLINE} strokeWidth={5} />
      {twilight && <CreepingMist opacity={0.22} />}
      <DriftingEmbers color={twilight ? '#FDE047' : '#FEF9C3'} count={14} />
    </g>
  );
};

export const BaleteNightBg: React.FC<{ eerieEyes?: boolean; mist?: number }> = ({
  eerieEyes = false,
  mist = 0.3,
}) => (
  <g>
    <defs>
      <linearGradient id="baleteMidnight" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#050814" />
        <stop offset="65%" stopColor="#0F172A" />
        <stop offset="100%" stopColor="#1E293B" />
      </linearGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#baleteMidnight)" />
    {/* Eerie Pale Moon */}
    <circle cx={210} cy={250} r={108} fill="#E2E8F0" opacity={0.88} />
    <circle cx={210} cy={250} r={165} fill="rgba(226, 232, 240, 0.14)" />
    {/* Distant silhouettes */}
    <path d="M 0 1050 Q 280 940 540 1030 Q 820 930 1080 1050 L 1080 1250 L 0 1250 Z" fill="#0B131E" />

    <BaleteTreeHero x={540} y={770} scale={1.08} eerieEyes={eerieEyes} />

    {/* Ground */}
    <rect x={0} y={1205} width={1080} height={715} fill="#141E1B" stroke={OUTLINE} strokeWidth={5} />
    <CreepingMist opacity={mist} />
    <DriftingEmbers color="#A3E635" count={14} />
  </g>
);

export const KitchenWindowNightBg: React.FC<{ lightsOff?: boolean; showBaleteOutside?: boolean }> = ({
  lightsOff = false,
  showBaleteOutside = true,
}) => (
  <g>
    {/* Exterior view through kitchen window */}
    <rect width={1080} height={1920} fill="#070B16" />
    {showBaleteOutside && <BaleteTreeHero x={540} y={640} scale={0.62} eerieEyes={lightsOff} />}

    {/* Wooden kitchen wall framing the window */}
    <path
      d="M 0 0 L 1080 0 L 1080 1920 L 0 1920 Z M 190 210 L 190 890 L 890 890 L 890 210 Z"
      fill={lightsOff ? '#131622' : '#4E3426'}
      fillRule="evenodd"
      stroke={OUTLINE}
      strokeWidth={7}
    />
    {/* Window Mullions */}
    <rect x={190} y={210} width={700} height={680} fill="none" stroke={OUTLINE} strokeWidth={10} />
    <line x1={540} y1={210} x2={540} y2={890} stroke={OUTLINE} strokeWidth={8} />
    <line x1={190} y1={550} x2={890} y2={550} stroke={OUTLINE} strokeWidth={8} />

    {/* Ceiling light bulb */}
    <line x1={540} y1={0} x2={540} y2={120} stroke={OUTLINE} strokeWidth={6} />
    <circle cx={540} cy={135} r={24} fill={lightsOff ? '#334155' : '#FEF08A'} stroke={OUTLINE} strokeWidth={5} />
    {!lightsOff && <circle cx={540} cy={135} r={190} fill="rgba(253, 224, 71, 0.16)" />}

    {/* Kitchen Counter Foreground */}
    <rect x={0} y={1200} width={1080} height={720} fill={lightsOff ? '#10121B' : '#3B261C'} stroke={OUTLINE} strokeWidth={6} />
    {lightsOff && <CreepingMist opacity={0.22} />}
  </g>
);

export const BedroomNightBg: React.FC<{ windowLocked?: boolean; eerieShadowOutside?: boolean }> = ({
  windowLocked = true,
  eerieShadowOutside = false,
}) => (
  <g>
    <rect width={1080} height={1920} fill="#141926" />
    {/* Bedroom Window */}
    <rect x={540} y={220} width={420} height={520} fill="#070B16" stroke={OUTLINE} strokeWidth={8} />
    <circle cx={850} cy={320} r={54} fill="#CBD5E1" opacity={0.7} />
    {eerieShadowOutside && (
      <g>
        <ellipse cx={720} cy={540} rx={88} ry={130} fill="#020306" />
        <circle cx={692} cy={495} r={8} fill="#EF4444" />
        <circle cx={748} cy={495} r={8} fill="#EF4444" />
      </g>
    )}
    <line x1={750} y1={220} x2={750} y2={740} stroke={OUTLINE} strokeWidth={8} />
    <line x1={540} y1={480} x2={960} y2={480} stroke={OUTLINE} strokeWidth={8} />
    {windowLocked && (
      <rect x={715} y={468} width={70} height={24} rx={5} fill="#94A3B8" stroke={OUTLINE} strokeWidth={4} />
    )}

    {/* Bed Frame on left */}
    <rect x={40} y={960} width={520} height={250} rx={18} fill="#451A03" stroke={OUTLINE} strokeWidth={6} />
    <rect x={60} y={990} width={480} height={90} rx={14} fill="#334155" stroke={OUTLINE} strokeWidth={5} />
    <rect x={75} y={945} width={125} height={54} rx={14} fill="#E2E8F0" stroke={OUTLINE} strokeWidth={4} />
    {/* Dark gap under bed */}
    <rect x={65} y={1135} width={470} height={75} fill="#020305" />

    {/* Floor */}
    <rect x={0} y={1210} width={1080} height={710} fill="#1E1820" stroke={OUTLINE} strokeWidth={5} />
    <DriftingEmbers color="#94A3B8" count={10} />
  </g>
);
