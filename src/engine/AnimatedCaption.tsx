// AnimatedCaption: 1–2 word kinetic English captions matching STYLE_BIBLE & prompt spec.
// Extra-bold rounded sans, white fill, thick #181527 outline, subtle drop shadow, yellow highlights.
// Strictly never shows future words before their startSec!

import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { easeOutBack } from './motionMath';

export interface CaptionChunk {
  text: string;
  startSec: number;
  endSec: number;
  highlight?: boolean;
}

export const AnimatedCaption: React.FC<{ chunks: CaptionChunk[]; bottomPx?: number }> = ({
  chunks,
  bottomPx = 330,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowSec = frame / fps;

  let active: CaptionChunk | null = null;
  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    if (nowSec >= c.startSec && nowSec < c.endSec) {
      active = c;
      break;
    }
  }
  if (!active) return null;

  const elapsedFrames = Math.max(0, (nowSec - active.startSec) * fps);
  const pop = easeOutBack(Math.min(1, elapsedFrames / 4.5), 1.8);
  const scale = 0.78 + 0.22 * pop;
  const opacity = Math.min(1, elapsedFrames / 2.2);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: bottomPx,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        paddingLeft: 64,
        paddingRight: 64,
        pointerEvents: 'none',
        zIndex: 30,
      }}
    >
      <div
        style={{
          fontFamily: '"Arial Rounded MT Bold", "Nunito", "Montserrat", "Segoe UI", sans-serif',
          fontWeight: 900,
          fontSize: active.text.length > 14 ? 66 : 78,
          lineHeight: 1.05,
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          textAlign: 'center',
          color: active.highlight ? '#ffe135' : '#ffffff',
          WebkitTextStroke: '14px #181527',
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0px 7px 0px rgba(24,21,39,0.72))',
          transform: `scale(${scale.toFixed(4)})`,
          opacity,
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
