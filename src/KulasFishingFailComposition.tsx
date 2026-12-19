import React from 'react';
import { AbsoluteFill, Audio, staticFile } from 'remotion';
import { KULAS_TIMELINE } from './kulas/kulasTimeline';
import { KulasSceneDirector } from './kulas/PalaisdaanWorld';

export const KulasFishingFailComposition: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#12a4d9', overflow: 'hidden' }}>
      {/* Vibrant cel-shaded 3D palaisdaan + expressive 2D slapstick characters */}
      <AbsoluteFill>
        <KulasSceneDirector />
      </AbsoluteFill>

      {/* Subtle bright vignette framing the vertical comedy action */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(12,24,18,0.28) 100%)',
          zIndex: 40,
        }}
      />

      {/* Persistent @synthstoriesPH Watermark (upper safe zone, zero obstruction) */}
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 44,
          zIndex: 90,
          pointerEvents: 'none',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '9px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(14, 10, 8, 0.44)',
          border: '1.5px solid rgba(255, 255, 255, 0.32)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.35)',
        }}
      >
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: '50%',
            backgroundColor: '#fbbf24',
            boxShadow: '0 0 8px #fbbf24',
            display: 'inline-block',
          }}
        />
        <span
          style={{
            fontFamily: "'Montserrat', 'Segoe UI', sans-serif",
            fontSize: 27,
            fontWeight: 800,
            letterSpacing: '0.4px',
            color: 'rgba(255, 255, 255, 0.94)',
            textShadow: '0 2px 6px rgba(0, 0, 0, 0.85)',
          }}
        >
          {KULAS_TIMELINE.watermark}
        </span>
      </div>

      {/* Zero narration, zero dialogue, zero subtitles — pure slapstick SFX & cartoon score! */}
      <Audio src={staticFile(KULAS_TIMELINE.audioFile)} />
    </AbsoluteFill>
  );
};
