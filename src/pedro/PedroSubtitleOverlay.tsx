import React, { useMemo } from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PEDRO_TIMELINE } from './pedroTimeline';

interface SubtitleBeat {
  startFrame: number;
  endFrame: number;
  words: SubtitleWordLike[];
}

export interface SubtitleShotLike {
  id: string;
}

export interface SubtitleWordLike {
  word: string;
  startTimeInSeconds: number;
  endTimeInSeconds: number;
  startFrame: number;
  endFrame: number;
  speaker: string;
  sceneId: string;
}

export interface PedroSubtitleOverlayProps {
  positionBottom?: number;
  shots?: SubtitleShotLike[];
  wordTimecodes?: SubtitleWordLike[];
}

export const PedroSubtitleOverlay: React.FC<PedroSubtitleOverlayProps> = ({
  positionBottom = 576, // 30% from bottom of 1920px -> clear of Reels/TikTok UI
  shots = PEDRO_TIMELINE.shots,
  wordTimecodes = PEDRO_TIMELINE.wordTimecodes,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Build strict 1-3 word beats synced word-for-word per shot
  const beats = useMemo<SubtitleBeat[]>(() => {
    const out: SubtitleBeat[] = [];
    for (const shot of shots) {
      const sw = wordTimecodes.filter((w) => w.sceneId === shot.id);
      let chunk: SubtitleWordLike[] = [];

      for (let i = 0; i < sw.length; i++) {
        const w = sw[i];
        const next = sw[i + 1];
        chunk.push(w);

        const endsPunct = /[.,?!…"']$/.test(w.word);
        const totalChars = chunk.reduce((acc, item) => acc + item.word.length, 0);
        const bigGapNext = next ? next.startTimeInSeconds - w.endTimeInSeconds > 0.35 : false;

        // Keep 1-2 words for long words/punctuation, max 3 short words per beat
        const flush =
          chunk.length >= 3 ||
          (chunk.length >= 2 && (endsPunct || totalChars >= 12 || bigGapNext)) ||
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
  }, [shots, wordTimecodes]);

  const activeBeat = beats.find((b, idx) => {
    const nextStart = beats[idx + 1]?.startFrame ?? Number.MAX_SAFE_INTEGER;
    const holdUntil = Math.min(b.endFrame + 8, nextStart - 1);
    return frame >= b.startFrame && frame <= holdUntil;
  });

  if (!activeBeat) {
    return null;
  }

  const localFrame = Math.max(0, frame - activeBeat.startFrame);
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 15, mass: 0.32, stiffness: 280 },
  });
  const scale = interpolate(pop, [0, 1], [0.92, 1.0]);
  const translateY = interpolate(pop, [0, 1], [8, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: positionBottom,
        left: 0,
        right: 0,
        padding: '0 72px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 80,
        pointerEvents: 'none',
        transform: `translateY(${translateY}px) scale(${scale})`,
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
          gap: '10px 26px',
          maxWidth: '920px',
          textAlign: 'center',
          lineHeight: 1.18,
        }}
      >
        {activeBeat.words.map((wt, idx) => {
          const isCurrent = frame >= wt.startFrame && frame <= wt.endFrame;
          const wordSpring = spring({
            frame: Math.max(0, frame - wt.startFrame),
            fps,
            config: { damping: 14, mass: 0.3, stiffness: 260 },
          });
          const wordScale = isCurrent ? interpolate(wordSpring, [0, 1], [1.0, 1.07]) : 1.0;

          return (
            <span
              key={`${wt.word}-${wt.startFrame}-${idx}`}
              style={{
                fontFamily: "'Montserrat', 'Arial Black', 'Segoe UI', sans-serif",
                fontSize: 66,
                fontWeight: 900,
                letterSpacing: '-0.3px',
                color: '#FFFFFF',
                WebkitTextStroke: '12px #140E14',
                paintOrder: 'stroke fill',
                textShadow: '0 5px 14px rgba(0, 0, 0, 0.9)',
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
