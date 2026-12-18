import React from 'react';
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { PEDRO_TIMELINE } from './pedro/pedroTimeline';
import { PedroSceneDirector } from './pedro/PedroSceneDirector';
import { PedroSubtitleOverlay } from './pedro/PedroSubtitleOverlay';

const ACT_TRANSITION_FRAMES = [1065, 1180, 1608, 2270] as const;

export const Pedro1844Composition: React.FC = () => {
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

  return (
    <AbsoluteFill style={{ backgroundColor: '#120E0B', overflow: 'hidden' }}>
      {/* Persistent 3D World + Camera + 2D Stickman Layer */}
      <AbsoluteFill>
        <PedroSceneDirector />
      </AbsoluteFill>

      {/* Subtle cinematic edge vignette */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0) 56%, rgba(10,6,4,0.42) 100%)',
          zIndex: 40,
        }}
      />

      {/* Smooth 8-frame act-transition fade dips */}
      {transitionDipOpacity > 0.001 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            backgroundColor: '#0E0A08',
            opacity: transitionDipOpacity,
            zIndex: 55,
          }}
        />
      )}

      {/* Mixed Voiceover + Playful/Colonial BGM + Timed SFX */}
      <Audio src={staticFile(PEDRO_TIMELINE.audioFile)} />

      {/* Word-synced 1-3 word captions in lower-middle third (30% from bottom) */}
      <PedroSubtitleOverlay positionBottom={576} />
    </AbsoluteFill>
  );
};
