import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { RIZAL_TIMELINE } from './rizal/rizalTimeline';
import { RizalSceneDirector } from './rizal/RizalSceneDirector';
import { RizalSubtitleOverlay } from './rizal/RizalSubtitleOverlay';

// Gentle atmospheric dip transitions aligned to major act boundaries
const DARK_DIPS = [194, 800, 1057, 1771, 2615] as const;

export const RizalLotto1892Composition: React.FC = () => {
  const frame = useCurrentFrame();

  let darkDip = 0;
  for (const t of DARK_DIPS) {
    if (frame >= t - 5 && frame <= t + 5) {
      darkDip = Math.max(
        darkDip,
        interpolate(frame, [t - 5, t, t + 5], [0, 0.58, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      );
    }
  }

  // Soft parchment wipe inside Shot 11 ("Para kay Ama" -> villagers in Dapitan)
  const parchmentWipe =
    frame >= 2258 && frame <= 2272
      ? interpolate(frame, [2258, 2265, 2272], [0, 0.88, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  // Radiant golden light-sweep transition: 1896 Bagumbayan -> sunlit Dapitan National Shrine (f2931)
  const shrineSweep =
    frame >= 2920 && frame <= 2948
      ? interpolate(frame, [2920, 2931, 2948], [0, 0.92, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  // Subtle fade-in & clean tail fade-out on final ~1.0s
  const fadeIn = interpolate(frame, [0, 10], [0.45, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(
    frame,
    [RIZAL_TIMELINE.totalFrames - 28, RIZAL_TIMELINE.totalFrames],
    [0, 0.92],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  // Subtle dignified sepia vignette during Bagumbayan tribute
  const isBagumbayan = frame >= 2615 && frame < 2931;

  return (
    <AbsoluteFill style={{ backgroundColor: '#120D0A', overflow: 'hidden' }}>
      {/* Persistent 3D World + 2D Expressive Stickman Layer */}
      <AbsoluteFill>
        <RizalSceneDirector />
      </AbsoluteFill>

      {/* Subtle warm cinematic vignette (slightly richer during 1896 tribute) */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background: isBagumbayan
            ? 'radial-gradient(ellipse at center, rgba(60,40,26,0.06) 44%, rgba(20,12,8,0.58) 100%)'
            : 'radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(12,8,5,0.4) 100%)',
          zIndex: 40,
        }}
      />

      {/* Smooth dark act dips & opening/closing fades */}
      {Math.max(darkDip, fadeIn, fadeOut) > 0.002 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#0E0A07',
            opacity: Math.max(darkDip, fadeIn, fadeOut),
            zIndex: 55,
          }}
        />
      )}

      {/* Soft parchment wipe transition inside Shot 11 */}
      {parchmentWipe > 0.002 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#F1DFBA',
            opacity: parchmentWipe,
            zIndex: 56,
          }}
        />
      )}

      {/* Golden sunlight sweep from 1896 Bagumbayan -> National Shrine */}
      {shrineSweep > 0.002 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            background:
              'radial-gradient(circle at 50% 42%, #FFF4CC 0%, #F5C976 58%, #B88043 100%)',
            opacity: shrineSweep,
            zIndex: 57,
          }}
        />
      )}

      {/* Persistent subtle @synthstoriesPH Watermark in upper safe zone */}
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 44,
          zIndex: 92,
          pointerEvents: 'none',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '9px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(14, 10, 8, 0.44)',
          border: '1.5px solid rgba(255, 244, 214, 0.28)',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.36)',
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
            color: 'rgba(255, 251, 242, 0.92)',
            textShadow: '0 2px 6px rgba(0, 0, 0, 0.85)',
          }}
        >
          {RIZAL_TIMELINE.watermark}
        </span>
      </div>

      {/* Single continuous mastered Kundiman score + Foley + VO mix */}
      <Audio src={staticFile(RIZAL_TIMELINE.audioFile)} />

      {/* Word-synced animated subtitles with golden active highlight */}
      <RizalSubtitleOverlay positionBottom={460} />
    </AbsoluteFill>
  );
};
