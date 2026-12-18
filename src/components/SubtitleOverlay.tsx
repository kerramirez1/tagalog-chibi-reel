import React, { useMemo } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { SceneBeat, WordTimecode } from '../timelineData';

export interface SubtitleOverlayProps {
  wordTimecodes: WordTimecode[];
  scenes: SceneBeat[];
  positionBottom?: number;
}

interface PhraseChunk {
  startFrame: number;
  endFrame: number;
  words: WordTimecode[];
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  wordTimecodes,
  scenes,
  positionBottom = 310,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phrases = useMemo<PhraseChunk[]>(() => {
    const result: PhraseChunk[] = [];
    for (const scene of scenes) {
      const sceneWords = wordTimecodes.filter(
        (w) => w.startFrame >= scene.startFrame && w.startFrame < scene.endFrame
      );
      let current: WordTimecode[] = [];
      for (const w of sceneWords) {
        current.push(w);
        const endsClause = /[.,?!…]$/.test(w.word);
        if (current.length >= 4 || (endsClause && current.length >= 2)) {
          result.push({
            startFrame: current[0].startFrame,
            endFrame: current[current.length - 1].endFrame,
            words: current,
          });
          current = [];
        }
      }
      if (current.length > 0) {
        result.push({
          startFrame: current[0].startFrame,
          endFrame: current[current.length - 1].endFrame,
          words: current,
        });
      }
    }
    return result;
  }, [wordTimecodes, scenes]);

  const activePhrase = phrases.find((p, idx) => {
    const nextStart = phrases[idx + 1]?.startFrame ?? Number.MAX_SAFE_INTEGER;
    const holdUntil = Math.min(p.endFrame + 12, nextStart - 1);
    return frame >= p.startFrame && frame <= holdUntil;
  });

  if (!activePhrase) {
    return null;
  }

  const localFrame = Math.max(0, frame - activePhrase.startFrame);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, mass: 0.35, stiffness: 260 },
  });
  const translateY = interpolate(pop, [0, 1], [8, 0]);
  const opacity = interpolate(localFrame, [0, 2], [0.85, 1], { extrapolateRight: 'clamp' });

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
        zIndex: 60,
        pointerEvents: 'none',
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <style>
        {`@import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@800;900&display=swap');`}
      </style>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '10px 24px',
          maxWidth: '940px',
          textAlign: 'center',
          lineHeight: 1.24,
        }}
      >
        {activePhrase.words.map((wt, idx) => {
          const isCurrent = frame >= wt.startFrame && frame <= wt.endFrame;
          const wordSpring = spring({
            frame: Math.max(0, frame - wt.startFrame),
            fps,
            config: { damping: 14, mass: 0.35, stiffness: 200 },
          });
          const scale = isCurrent ? interpolate(wordSpring, [0, 1], [1.0, 1.06]) : 1.0;

          return (
            <span
              key={`${wt.word}-${wt.startFrame}-${idx}`}
              style={{
                fontFamily: "'Montserrat', 'Arial Black', 'Segoe UI', sans-serif",
                fontSize: 58,
                fontWeight: 900,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                color: isCurrent ? '#FFE135' : '#FFFFFF',
                WebkitTextStroke: '11px #140E14',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 16px rgba(0, 0, 0, 0.92)',
                transform: `scale(${scale})`,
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
