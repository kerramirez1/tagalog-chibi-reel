import React, { useMemo } from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { RIZAL_TIMELINE, RizalWordTimecode } from './rizalTimeline';
import { dampedSpring, easeOutCubic } from './motion';

interface PhraseBeat {
  startFrame: number;
  endFrame: number;
  words: RizalWordTimecode[];
}

export interface RizalSubtitleOverlayProps {
  positionBottom?: number;
}

const EMPHASIS_WORDS = new Set([
  '9736.',
  '9736',
  '6,000',
  'piso!',
  'piso',
  'nanalo',
  'milyon',
  '1892,',
  '1896,',
  'dapitan,',
  'dapitan.',
  'bagumbayan.',
  'bagumbayan',
  'dambana.',
  'panalo',
  'ibahagi',
  'francisco',
  'equilor',
]);

export const RizalSubtitleOverlay: React.FC<RizalSubtitleOverlayProps> = ({
  positionBottom = 460,
}) => {
  const frame = useCurrentFrame();

  const beats = useMemo<PhraseBeat[]>(() => {
    const out: PhraseBeat[] = [];
    for (const shot of RIZAL_TIMELINE.shots) {
      const sw = RIZAL_TIMELINE.wordTimecodes.filter((w) => w.sceneId === shot.id);
      let chunk: RizalWordTimecode[] = [];

      for (let i = 0; i < sw.length; i++) {
        const w = sw[i];
        const next = sw[i + 1];
        chunk.push(w);

        const endsPunct = /[.,?!…—:]$/.test(w.word);
        const chars = chunk.reduce((a, b) => a + b.word.length, 0);
        const bigGap = next ? next.startTimeInSeconds - w.endTimeInSeconds > 0.34 : false;

        const flush =
          chunk.length >= 3 ||
          (chunk.length >= 2 && (endsPunct || chars >= 13 || bigGap)) ||
          (chunk.length === 1 && w.word.length >= 13);

        if (flush) {
          out.push({
            startFrame: chunk[0].startFrame,
            endFrame: chunk[chunk.length - 1].endFrame,
            words: chunk,
          });
          chunk = [];
        }
      }
      if (chunk.length > 0) {
        out.push({
          startFrame: chunk[0].startFrame,
          endFrame: chunk[chunk.length - 1].endFrame,
          words: chunk,
        });
      }
    }
    return out;
  }, []);

  const active = beats.find((b, idx) => {
    const nextStart = beats[idx + 1]?.startFrame ?? Number.MAX_SAFE_INTEGER;
    const holdUntil = Math.min(b.endFrame + 9, nextStart - 1);
    return frame >= b.startFrame && frame <= holdUntil;
  });

  if (!active) return null;

  const localF = Math.max(0, frame - active.startFrame);
  const pop = dampedSpring(localF, { stiffness: 310, damping: 16 });
  const containerY = interpolate(pop, [0, 1.15], [14, -2]);
  const containerOp = easeOutCubic(Math.min(1, localF / 3));

  return (
    <div
      style={{
        position: 'absolute',
        bottom: positionBottom,
        left: 0,
        right: 0,
        padding: '0 64px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 82,
        pointerEvents: 'none',
        opacity: containerOp,
        transform: `translateY(${containerY}px)`,
      }}
    >
      <style>
        {`@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@800;900&display=swap');`}
      </style>
      <div
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '8px 20px',
          maxWidth: '930px',
          padding: '12px 26px',
          borderRadius: 24,
          backgroundColor: 'rgba(18, 12, 9, 0.42)',
          backdropFilter: 'blur(4px)',
          border: '1.5px solid rgba(255, 240, 200, 0.16)',
          textAlign: 'center',
          lineHeight: 1.16,
        }}
      >
        {active.words.map((wt, idx) => {
          const isCurrent = frame >= wt.startFrame && frame <= wt.endFrame + 2;
          const isSpoken = frame > wt.endFrame + 2;
          const isKey = EMPHASIS_WORDS.has(wt.word.toLowerCase());
          const ws = dampedSpring(Math.max(0, frame - wt.startFrame), {
            stiffness: isKey ? 360 : 290,
            damping: isKey ? 13 : 16,
          });
          const wordScale = isCurrent
            ? interpolate(ws, [0, 1.18], [0.96, isKey ? 1.14 : 1.07])
            : 1.0;

          return (
            <span
              key={`${wt.word}-${wt.startFrame}-${idx}`}
              style={{
                fontFamily: "'Montserrat', 'Arial Black', 'Segoe UI', sans-serif",
                fontSize: isKey ? 62 : 56,
                fontWeight: 900,
                letterSpacing: '-0.2px',
                color: isCurrent ? '#FFE24A' : isSpoken ? '#FFFFFF' : 'rgba(255, 250, 240, 0.88)',
                WebkitTextStroke: '10px #16100C',
                paintOrder: 'stroke fill',
                textShadow: isCurrent
                  ? '0 4px 16px rgba(255, 206, 52, 0.42), 0 4px 12px rgba(0, 0, 0, 0.9)'
                  : '0 4px 12px rgba(0, 0, 0, 0.88)',
                transform: `scale(${wordScale})`,
                display: 'inline-block',
              }}
            >
              {wt.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
