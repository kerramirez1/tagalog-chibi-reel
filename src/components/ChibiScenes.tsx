import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

const OUTLINE = '#2B1D1A';

export const BottomVignette: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background:
        'linear-gradient(to top, rgba(22, 12, 10, 0.92) 0%, rgba(22, 12, 10, 0.56) 24%, rgba(22, 12, 10, 0) 45%)',
      pointerEvents: 'none',
      zIndex: 20,
    }}
  />
);

export const SparkleParticles: React.FC<{ color?: string; count?: number }> = ({
  color = '#FDE047',
  count = 14,
}) => {
  const frame = useCurrentFrame();
  return (
    <g pointerEvents="none">
      {Array.from({ length: count }).map((_, idx) => {
        const seedX = ((idx * 173) % 960) + 60;
        const baseY = ((idx * 241) % 1300) + 120;
        const driftY = (baseY - frame * (0.6 + (idx % 3) * 0.25)) % 1400;
        const y = driftY < 0 ? driftY + 1400 : driftY;
        const opacity = 0.25 + 0.5 * Math.abs(Math.sin(frame * 0.08 + idx));
        const r = 4 + (idx % 3) * 2.5;
        return <circle key={idx} cx={seedX} cy={y} r={r} fill={color} opacity={opacity} />;
      })}
    </g>
  );
};

export const BahayKuboMorningBg: React.FC<{ sunset?: boolean }> = ({ sunset = false }) => {
  const skyTop = sunset ? '#EA580C' : '#6DB9CA';
  const skyBottom = sunset ? '#FDE047' : '#FBE4B4';
  const roofColor = sunset ? '#B91C1C' : '#D95D39';

  return (
    <g>
      <defs>
        <linearGradient id={sunset ? 'skySunset' : 'skyMorning'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill={`url(#${sunset ? 'skySunset' : 'skyMorning'})`} />
      {/* Sun */}
      <circle cx={sunset ? 540 : 280} cy={sunset ? 400 : 250} r={145} fill="#FEF08A" opacity={0.85} />
      {/* Clouds */}
      <ellipse cx={210} cy={220} rx={130} ry={42} fill="rgba(255,255,255,0.55)" />
      <ellipse cx={830} cy={300} rx={150} ry={46} fill="rgba(255,255,255,0.45)" />

      {/* Palm Leaves */}
      <path d="M -30 420 Q 120 260 280 310 Q 140 340 20 460 Z" fill="#2E6B5E" stroke={OUTLINE} strokeWidth={4} />
      <path d="M 1110 380 Q 940 220 770 280 Q 920 310 1060 430 Z" fill="#2E6B5E" stroke={OUTLINE} strokeWidth={4} />

      {/* Bahay Kubo House */}
      <rect x={120} y={670} width={840} height={570} fill="#C68B59" stroke={OUTLINE} strokeWidth={6} />
      {[220, 320, 420, 520, 620, 720, 820].map((lx) => (
        <line key={lx} x1={lx} y1={670} x2={lx} y2={1240} stroke="#A36E41" strokeWidth={4} />
      ))}
      {/* Roof */}
      <polygon points="60,680 170,440 910,440 1020,680" fill={roofColor} stroke={OUTLINE} strokeWidth={7} strokeLinejoin="round" />
      {[230, 340, 440, 540, 640, 740, 850].map((rx) => (
        <line key={rx} x1={rx} y1={440} x2={rx + (rx - 540) * 0.14} y2={680} stroke={OUTLINE} strokeWidth={4} opacity={0.45} />
      ))}
      {/* Doorway & Windows */}
      <rect x={445} y={820} width={190} height={420} fill="#FCD34D" stroke={OUTLINE} strokeWidth={6} />
      <rect x={190} y={820} width={165} height={150} fill="#FEF3C7" stroke={OUTLINE} strokeWidth={5} />
      <rect x={725} y={820} width={165} height={150} fill="#FEF3C7" stroke={OUTLINE} strokeWidth={5} />

      {/* White Picket Fence & Flower Bushes */}
      <rect x={0} y={1080} width={1080} height={24} fill="#F8FAFC" stroke={OUTLINE} strokeWidth={4} />
      {Array.from({ length: 14 }).map((_, i) => (
        <rect key={i} x={20 + i * 78} y={995} width={44} height={220} rx={10} fill="#FEF9C3" stroke={OUTLINE} strokeWidth={4} />
      ))}
      <ellipse cx={140} cy={1210} rx={190} ry={72} fill="#3F7D58" stroke={OUTLINE} strokeWidth={5} />
      <ellipse cx={940} cy={1210} rx={190} ry={72} fill="#3F7D58" stroke={OUTLINE} strokeWidth={5} />
      {[75, 135, 195, 885, 945, 1005].map((fx, i) => (
        <g key={fx} transform={`translate(${fx}, ${1185 + (i % 2) * 18})`}>
          <circle cx={0} cy={0} r={14} fill="#FB7185" stroke={OUTLINE} strokeWidth={3} />
          <circle cx={0} cy={0} r={5} fill="#FDE047" />
        </g>
      ))}

      {/* Ground */}
      <rect x={0} y={1215} width={1080} height={705} fill="#8C6249" stroke={OUTLINE} strokeWidth={5} />
      <SparkleParticles />
    </g>
  );
};

export const SchoolGateMorningBg: React.FC = () => (
  <g>
    <defs>
      <linearGradient id="skyGate" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#5BA4CF" />
        <stop offset="100%" stopColor="#FDE68A" />
      </linearGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#skyGate)" />
    <circle cx={820} cy={260} r={115} fill="#FEF08A" opacity={0.85} />
    <ellipse cx={260} cy={230} rx={145} ry={45} fill="rgba(255,255,255,0.55)" />
    <ellipse cx={640} cy={320} rx={120} ry={38} fill="rgba(255,255,255,0.4)" />

    {/* Distant school building */}
    <rect x={160} y={580} width={760} height={460} fill="#FDE68A" stroke={OUTLINE} strokeWidth={6} />
    <polygon points="120,590 540,420 960,590" fill="#B45309" stroke={OUTLINE} strokeWidth={7} strokeLinejoin="round" />
    <circle cx={540} cy={520} r={42} fill="#FFFBEB" stroke={OUTLINE} strokeWidth={5} />
    <line x1={540} y1={520} x2={540} y2={495} stroke={OUTLINE} strokeWidth={5} strokeLinecap="round" />
    <line x1={540} y1={520} x2={560} y2={528} stroke={OUTLINE} strokeWidth={5} strokeLinecap="round" />
    {[240, 380, 620, 760].map((wx) => (
      <rect key={wx} x={wx} y={660} width={96} height={120} rx={8} fill="#BAE6FD" stroke={OUTLINE} strokeWidth={5} />
    ))}
    <rect x={465} y={760} width={150} height={280} fill="#92400E" stroke={OUTLINE} strokeWidth={6} />

    {/* Trees & School Gate Pillars */}
    <circle cx={100} cy={820} r={140} fill="#4D7C0F" stroke={OUTLINE} strokeWidth={6} />
    <circle cx={980} cy={820} r={140} fill="#4D7C0F" stroke={OUTLINE} strokeWidth={6} />
    <rect x={70} y={880} width={90} height={360} fill="#D6D3D1" stroke={OUTLINE} strokeWidth={6} />
    <rect x={920} y={880} width={90} height={360} fill="#D6D3D1" stroke={OUTLINE} strokeWidth={6} />
    <rect x={0} y={1215} width={1080} height={705} fill="#78716C" stroke={OUTLINE} strokeWidth={5} />
    <rect x={0} y={1215} width={1080} height={36} fill="#A8A29E" stroke={OUTLINE} strokeWidth={4} />
    <SparkleParticles />
  </g>
);

export const WoodenKitchenBg: React.FC = () => (
  <g>
    <rect width={1080} height={1920} fill="#D89A63" />
    {Array.from({ length: 12 }).map((_, i) => (
      <line key={i} x1={i * 95} y1={0} x2={i * 95} y2={1400} stroke="#BD7F4B" strokeWidth={4} />
    ))}

    {/* Sunlit Kitchen Window */}
    <rect x={540} y={230} width={430} height={470} fill="#FEF08A" stroke={OUTLINE} strokeWidth={7} />
    <circle cx={780} cy={400} r={92} fill="#FFFFFF" opacity={0.7} />
    <path d="M 540 550 Q 720 480 970 560 L 970 700 L 540 700 Z" fill="#6BBF8E" />
    <line x1={755} y1={230} x2={755} y2={700} stroke={OUTLINE} strokeWidth={6} />
    <line x1={540} y1={465} x2={970} y2={465} stroke={OUTLINE} strokeWidth={6} />
    {/* Curtains */}
    <path d="M 530 210 L 660 210 Q 620 450 530 670 Z" fill="#F97316" stroke={OUTLINE} strokeWidth={5} />
    <path d="M 980 210 L 850 210 Q 890 450 980 670 Z" fill="#F97316" stroke={OUTLINE} strokeWidth={5} />

    {/* Shelves & Jars */}
    <rect x={70} y={310} width={370} height={24} rx={8} fill="#78350F" stroke={OUTLINE} strokeWidth={5} />
    <rect x={100} y={220} width={78} height={90} rx={10} fill="#FEF3C7" stroke={OUTLINE} strokeWidth={4} />
    <rect x={205} y={238} width={78} height={72} rx={10} fill="#5EEAD4" stroke={OUTLINE} strokeWidth={4} />
    <rect x={315} y={225} width={78} height={85} rx={10} fill="#FDE68A" stroke={OUTLINE} strokeWidth={4} />

    <rect x={70} y={530} width={370} height={24} rx={8} fill="#78350F" stroke={OUTLINE} strokeWidth={5} />
    {[135, 245, 355].map((lx) => (
      <g key={lx}>
        <line x1={lx} y1={554} x2={lx} y2={680} stroke={OUTLINE} strokeWidth={6} />
        <ellipse cx={lx} cy={704} rx={24} ry={34} fill="#92400E" stroke={OUTLINE} strokeWidth={4} />
      </g>
    ))}

    {/* Wooden Floor/Table Foreground */}
    <rect x={0} y={1200} width={1080} height={110} fill="#E0A96D" stroke={OUTLINE} strokeWidth={6} />
    <rect x={0} y={1310} width={1080} height={610} fill="#5C3A28" />
    <SparkleParticles color="#FEF08A" count={10} />
  </g>
);

export const RainyNightBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <g>
      <defs>
        <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(251, 191, 36, 0.36)" />
          <stop offset="65%" stopColor="rgba(251, 191, 36, 0.12)" />
          <stop offset="100%" stopColor="rgba(251, 191, 36, 0)" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="#1B2538" />
      {/* Doorway frame on the right */}
      <rect x={735} y={420} width={290} height={900} fill="#0F172A" stroke={OUTLINE} strokeWidth={8} />
      {/* Night Rain Window */}
      <rect x={140} y={170} width={540} height={630} fill="#0F172A" stroke={OUTLINE} strokeWidth={8} />
      <circle cx={560} cy={290} r={48} fill="#FEF9C3" opacity={0.85} />
      {Array.from({ length: 18 }).map((_, i) => {
        const rx = 170 + ((i * 73) % 480);
        const ry = 190 + ((frame * 16 + i * 95) % 570);
        return (
          <line
            key={i}
            x1={rx}
            y1={ry}
            x2={rx - 14}
            y2={ry + 44}
            stroke="rgba(147, 197, 253, 0.45)"
            strokeWidth={4}
            strokeLinecap="round"
          />
        );
      })}
      <line x1={410} y1={170} x2={410} y2={800} stroke={OUTLINE} strokeWidth={8} />
      <line x1={140} y1={485} x2={680} y2={485} stroke={OUTLINE} strokeWidth={8} />

      {/* Warm Dim Table Lamp */}
      <circle cx={145} cy={920} r={270} fill="url(#lampGlow)" />
      <rect x={125} y={960} width={40} height={170} fill="#78350F" stroke={OUTLINE} strokeWidth={5} />
      <polygon points="80,970 105,860 185,860 210,970" fill="#F59E0B" stroke={OUTLINE} strokeWidth={5} />
    </g>
  );
};

export const RainyNightTableForeground: React.FC = () => (
  <g>
    <rect x={0} y={1130} width={1080} height={115} fill="#8B5A3C" stroke={OUTLINE} strokeWidth={6} />
    <rect x={0} y={1245} width={1080} height={675} fill="#2A1D1B" />
  </g>
);

export const SceneCamera: React.FC<{
  children: React.ReactNode;
  zoomFrom?: number;
  zoomTo?: number;
  durationFrames: number;
}> = ({ children, zoomFrom = 1.0, zoomTo = 1.06, durationFrames }) => {
  const frame = useCurrentFrame();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationFrames)));
  const scale = zoomFrom + (zoomTo - zoomFrom) * progress;

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <svg
        viewBox="0 0 1080 1920"
        width="100%"
        height="100%"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: '50% 45%',
        }}
      >
        {children}
      </svg>
      <BottomVignette />
    </AbsoluteFill>
  );
};
