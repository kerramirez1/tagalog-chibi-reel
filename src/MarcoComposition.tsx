import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { MARCO_TIMELINE } from './marco/marcoTimeline';
import { MarcoSceneDirector } from './marco/MarcoSceneDirector';
import { PedroSubtitleOverlay } from './pedro/PedroSubtitleOverlay';

// Smooth 8-frame dip transitions aligned to exact contiguous act boundaries
const ACT_TRANSITION_FRAMES = [262, 626, 1588, 1952, 2919, 3544, 4027] as const;

export const MarcoComposition: React.FC = () => {
  const frame = useCurrentFrame();

  let transitionDipOpacity = 0;
  for (const t of ACT_TRANSITION_FRAMES) {
    if (frame >= t - 4 && frame <= t + 4) {
      transitionDipOpacity = Math.max(
        transitionDipOpacity,
        interpolate(frame, [t - 4, t, t + 4], [0, 0.72, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
      );
    }
  }

  // Opening 10-frame fade-in & closing 30-frame gentle fade-to-black on chimes tail
  const fadeOutEnd = interpolate(
    frame,
    [MARCO_TIMELINE.totalFrames - 32, MARCO_TIMELINE.totalFrames],
    [0, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );
  const fadeInStart = interpolate(frame, [0, 12], [0.7, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const blackFadeOpacity = Math.max(transitionDipOpacity, fadeOutEnd, fadeInStart);

  // Brief bright camera flash during graduation photo moment (~60.15s = f1805)
  const cameraFlashOpacity =
    frame >= 1802 && frame <= 1811
      ? interpolate(frame, [1802, 1805, 1811], [0, 0.82, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0E0A08', overflow: 'hidden' }}>
      {/* 3D World + Camera + 2D Expressive Stickman Characters */}
      <AbsoluteFill>
        <MarcoSceneDirector />
      </AbsoluteFill>

      {/* Subtle cinematic vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(8,5,4,0.44) 100%)',
          zIndex: 40,
        }}
      />

      {/* Camera Flash Burst */}
      {cameraFlashOpacity > 0.001 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#FFFFFF',
            opacity: cameraFlashOpacity,
            zIndex: 52,
          }}
        />
      )}

      {/* Smooth Act Transitions + Fade to Black */}
      {blackFadeOpacity > 0.001 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#0A0706',
            opacity: blackFadeOpacity,
            zIndex: 55,
          }}
        />
      )}

      {/* Persistent @synthstoriesPH Watermark (Top-Left Safe Zone, clear of Shorts/Reels UI) */}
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
          padding: '10px 20px',
          borderRadius: 999,
          backgroundColor: 'rgba(12, 10, 14, 0.48)',
          border: '2px solid rgba(255, 255, 255, 0.28)',
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.45)',
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: '#fbbf24',
            boxShadow: '0 0 8px #fbbf24',
            display: 'inline-block',
          }}
        />
        <span
          style={{
            fontFamily: "'Montserrat', 'Segoe UI', sans-serif",
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: '0.4px',
            color: 'rgba(255, 255, 255, 0.92)',
            textShadow: '0 2px 6px rgba(0, 0, 0, 0.85)',
          }}
        >
          {MARCO_TIMELINE.watermark}
        </span>
      </div>

      {/* Mastered Pepe Narration + Looped Chimes Intro + Timed Foley SFX */}
      <Audio src={staticFile(MARCO_TIMELINE.audioFile)} />

      {/* Word-synced 1-3 word bold white/black-stroke captions */}
      <PedroSubtitleOverlay
        positionBottom={576}
        shots={MARCO_TIMELINE.shots}
        wordTimecodes={MARCO_TIMELINE.wordTimecodes}
      />
    </AbsoluteFill>
  );
};
