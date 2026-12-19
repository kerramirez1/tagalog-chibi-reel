// PropInteraction: Crisp high-contrast SVG/Canvas vector illustrations for hero story props:
// Size-8 expensive slippers vs Size-6 smaller slippers, handbags shelf, shiny car, motorcycle,
// house + faceless silhouette, bedroom bed + silhouette, wedding photo, and 18-year calendar.

import React from 'react';

const INK = '#181527';

export const SlipperPairGraphic: React.FC<{
  sizeLabel: 'SIZE 6' | 'SIZE 8';
  color?: string;
  accent?: string;
  scale?: number;
  spotlight?: boolean;
}> = ({ sizeLabel, color, accent, scale = 1, spotlight = false }) => {
  const isSix = sizeLabel === 'SIZE 6';
  const fill = color ?? (isSix ? '#fb7185' : '#eab308');
  const strap = accent ?? (isSix ? '#be123c' : '#92400e');
  const s = (isSix ? 0.78 : 1.0) * scale;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, transform: `scale(${s})` }}>
      {spotlight && (
        <div
          style={{
            position: 'absolute',
            width: 220,
            height: 220,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255,245,160,0.68) 0%, rgba(255,225,53,0) 70%)',
            zIndex: -1,
          }}
        />
      )}
      <svg width={190} height={116} viewBox="0 0 190 116">
        {/* Left slipper */}
        <g transform="translate(22,12) rotate(-8 34 46)">
          <ellipse cx="36" cy="48" rx="31" ry="44" fill={fill} stroke={INK} strokeWidth="7" />
          <ellipse cx="36" cy="48" rx="22" ry="34" fill="rgba(255,255,255,0.22)" />
          <path d="M9,38 Q36,12 63,38 L61,56 Q36,36 11,56 Z" fill={strap} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          {!isSix && <circle cx="36" cy="36" r="6" fill="#fef08a" stroke={INK} strokeWidth="3.5" />}
          {isSix && <path d="M26,38 Q36,24 46,38 Q36,46 26,38 Z" fill="#ffe4e6" stroke={INK} strokeWidth="3" />}
        </g>
        {/* Right slipper */}
        <g transform="translate(94,16) rotate(9 34 46)">
          <ellipse cx="36" cy="48" rx="31" ry="44" fill={fill} stroke={INK} strokeWidth="7" />
          <ellipse cx="36" cy="48" rx="22" ry="34" fill="rgba(255,255,255,0.22)" />
          <path d="M9,38 Q36,12 63,38 L61,56 Q36,36 11,56 Z" fill={strap} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
          {!isSix && <circle cx="36" cy="36" r="6" fill="#fef08a" stroke={INK} strokeWidth="3.5" />}
          {isSix && <path d="M26,38 Q36,24 46,38 Q36,46 26,38 Z" fill="#ffe4e6" stroke={INK} strokeWidth="3" />}
        </g>
      </svg>
      <div
        style={{
          background: isSix ? '#ef4444' : '#0f766e',
          color: '#ffffff',
          border: `5px solid ${INK}`,
          borderRadius: 14,
          padding: '4px 16px',
          fontFamily: '"Arial Rounded MT Bold", sans-serif',
          fontWeight: 900,
          fontSize: isSix ? 28 : 26,
          letterSpacing: '0.05em',
          boxShadow: '0 4px 0 #181527',
        }}
      >
        {sizeLabel}
      </div>
    </div>
  );
};

export const SilhouetteFigureSVG: React.FC<{ variant: 'woman' | 'man'; height?: number }> = ({ variant, height = 175 }) => (
  <svg width={height * 0.62} height={height} viewBox="0 0 110 180">
    {variant === 'woman' ? (
      <>
        <path d="M32,48 Q26,88 18,108 L92,108 Q84,88 78,48 Z" fill="#2c2938" stroke={INK} strokeWidth="5" />
        <circle cx="55" cy="40" r="24" fill="#2c2938" stroke={INK} strokeWidth="5" />
        <path d="M34,68 Q55,62 76,68 L88,152 L22,152 Z" fill="#3a354b" stroke={INK} strokeWidth="5" />
        <rect x="34" y="150" width="12" height="24" rx="5" fill="#2c2938" />
        <rect x="64" y="150" width="12" height="24" rx="5" fill="#2c2938" />
        <text x="55" y="48" textAnchor="middle" fill="#f4d27a" fontSize="26" fontWeight="900">?</text>
      </>
    ) : (
      <>
        <circle cx="55" cy="36" r="23" fill="#262c3a" stroke={INK} strokeWidth="5" />
        <rect x="30" y="62" width="50" height="72" rx="18" fill="#343d52" stroke={INK} strokeWidth="5" />
        <rect x="36" y="130" width="14" height="40" rx="6" fill="#262c3a" />
        <rect x="60" y="130" width="14" height="40" rx="6" fill="#262c3a" />
        <text x="55" y="44" textAnchor="middle" fill="#7dd3fc" fontSize="26" fontWeight="900">?</text>
      </>
    )}
  </svg>
);

export const MotorcycleSVG: React.FC = () => (
  <svg width={240} height={150} viewBox="0 0 240 150">
    {/* Wheels */}
    <circle cx="52" cy="108" r="28" fill="#27272a" stroke={INK} strokeWidth="7" />
    <circle cx="52" cy="108" r="12" fill="#cbd5e1" stroke={INK} strokeWidth="4" />
    <circle cx="188" cy="108" r="28" fill="#27272a" stroke={INK} strokeWidth="7" />
    <circle cx="188" cy="108" r="12" fill="#cbd5e1" stroke={INK} strokeWidth="4" />
    {/* Frame & tank */}
    <path d="M52,108 L102,72 L162,72 L188,108" fill="none" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="122" cy="64" rx="34" ry="18" fill="#2563eb" stroke={INK} strokeWidth="6" />
    <path d="M62,72 L96,72 L92,86 L58,86 Z" fill="#1e293b" stroke={INK} strokeWidth="5" />
    {/* Handlebars & headlight */}
    <path d="M162,72 L148,38 L132,38" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
    <circle cx="174" cy="62" r="11" fill="#fef08a" stroke={INK} strokeWidth="5" />
    {/* Exhaust */}
    <rect x="44" y="96" width="58" height="10" rx="5" fill="#94a3b8" stroke={INK} strokeWidth="4" />
  </svg>
);

export const ShinyCarSVG: React.FC = () => (
  <svg width={310} height={155} viewBox="0 0 310 155">
    {/* Sparkles */}
    <text x="26" y="34" fontSize="28" fill="#facc15" stroke={INK} strokeWidth="1">✦</text>
    <text x="264" y="38" fontSize="24" fill="#facc15" stroke={INK} strokeWidth="1">✦</text>
    {/* Car body */}
    <path d="M22,102 L48,64 Q60,52 96,50 L204,50 Q232,52 252,74 L288,84 Q298,88 298,108 L292,116 L22,116 Z" fill="#ef4444" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
    {/* Windows */}
    <path d="M68,62 L146,62 L146,84 L54,84 Z" fill="#bae6fd" stroke={INK} strokeWidth="5" />
    <path d="M156,62 L212,62 L232,84 L156,84 Z" fill="#bae6fd" stroke={INK} strokeWidth="5" />
    {/* Highlight glare */}
    <rect x="42" y="94" width="120" height="8" rx="4" fill="rgba(255,255,255,0.45)" />
    {/* Headlight */}
    <ellipse cx="288" cy="96" rx="10" ry="7" fill="#fef08a" stroke={INK} strokeWidth="4" />
    {/* Wheels */}
    <circle cx="80" cy="116" r="24" fill="#27272a" stroke={INK} strokeWidth="6" />
    <circle cx="80" cy="116" r="10" fill="#e2e8f0" stroke={INK} strokeWidth="3.5" />
    <circle cx="232" cy="116" r="24" fill="#27272a" stroke={INK} strokeWidth="6" />
    <circle cx="232" cy="116" r="10" fill="#e2e8f0" stroke={INK} strokeWidth="3.5" />
  </svg>
);

export const HandbagsShelfSVG: React.FC = () => (
  <svg width={340} height={150} viewBox="0 0 340 150">
    {/* Shelf */}
    <rect x="16" y="122" width="308" height="16" rx="6" fill="#9a6840" stroke={INK} strokeWidth="5" />
    {[
      { x: 42, col: '#ec4899', strap: '#be185d' },
      { x: 138, col: '#f59e0b', strap: '#92400e' },
      { x: 234, col: '#8b5cf6', strap: '#5b21b6' },
    ].map((b, i) => (
      <g key={i} transform={`translate(${b.x}, 42)`}>
        <path d="M16,20 Q34,-12 52,20" fill="none" stroke={b.strap} strokeWidth="7" strokeLinecap="round" />
        <rect x="0" y="20" width="68" height="60" rx="12" fill={b.col} stroke={INK} strokeWidth="6" />
        <rect x="26" y="38" width="16" height="14" rx="4" fill="#fef08a" stroke={INK} strokeWidth="3" />
      </g>
    ))}
  </svg>
);

export const CalendarFlipSVG: React.FC<{ year: number }> = ({ year }) => (
  <div
    style={{
      width: 240,
      height: 240,
      borderRadius: 26,
      background: '#fffef9',
      border: `8px solid ${INK}`,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      boxShadow: '0 10px 0 rgba(24,21,39,0.5)',
    }}
  >
    <div style={{ width: '100%', height: 62, background: '#ef4444', borderBottom: `6px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
      <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#181527' }} />
      <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#181527' }} />
    </div>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontFamily: '"Arial Rounded MT Bold", sans-serif', fontWeight: 900, fontSize: 82, color: INK, lineHeight: 1 }}>{year}</div>
      <div style={{ fontFamily: 'sans-serif', fontWeight: 900, fontSize: 22, color: '#ef4444', marginTop: 6 }}>TAONG KASAL</div>
    </div>
  </div>
);

export const HouseMiniSVG: React.FC = () => (
  <svg width={240} height={190} viewBox="0 0 240 190">
    <polygon points="120,18 22,88 218,88" fill="#b45309" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
    <rect x="44" y="88" width="152" height="86" fill="#fef3c7" stroke={INK} strokeWidth="7" />
    <rect x="98" y="114" width="44" height="60" rx="6" fill="#7c4a24" stroke={INK} strokeWidth="5" />
    <circle cx="132" cy="144" r="4" fill="#facc15" />
    <rect x="58" y="108" width="28" height="28" rx="4" fill="#93c5fd" stroke={INK} strokeWidth="4" />
    <rect x="154" y="108" width="28" height="28" rx="4" fill="#93c5fd" stroke={INK} strokeWidth="4" />
  </svg>
);
