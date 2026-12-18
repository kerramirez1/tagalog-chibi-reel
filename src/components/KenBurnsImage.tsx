import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Img, staticFile } from 'remotion';

export type PanDirection =
  | 'top-left-to-bottom-right'
  | 'bottom-right-to-top-left'
  | 'top-right-to-bottom-left'
  | 'bottom-left-to-top-right'
  | 'center-zoom-in'
  | 'center-zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'pan-up'
  | 'pan-down'
  | 'in'
  | 'out';

export interface KenBurnsProps {
  src?: string;
  imageSrc?: string;
  durationInFrames: number;
  direction?: PanDirection;
  startScale?: number;
  endScale?: number;
  panDistance?: number;
  overlayOpacity?: number;
  overlayColor?: string;
  alt?: string;
}

export const KenBurnsImage: React.FC<KenBurnsProps> = ({
  src,
  imageSrc,
  durationInFrames,
  direction = 'in',
  startScale = 1.0,
  endScale = 1.18,
  panDistance = 30,
  overlayOpacity = 0.35,
  overlayColor,
  alt = 'Ken Burns Background',
}) => {
  const frame = useCurrentFrame();

  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames)));

  let scale = 1;
  let translateX = 0;
  let translateY = 0;

  if (direction === 'in' || direction === 'center-zoom-in') {
    scale = interpolate(progress, [0, 1], [startScale, endScale]);
  } else if (direction === 'out' || direction === 'center-zoom-out') {
    scale = interpolate(progress, [0, 1], [endScale, startScale]);
  } else if (direction === 'pan-left') {
    scale = endScale;
    translateX = interpolate(progress, [0, 1], [panDistance, -panDistance]);
  } else if (direction === 'pan-right') {
    scale = endScale;
    translateX = interpolate(progress, [0, 1], [-panDistance, panDistance]);
  } else if (direction === 'top-left-to-bottom-right') {
    scale = interpolate(progress, [0, 1], [startScale, endScale]);
    translateX = interpolate(progress, [0, 1], [-panDistance, panDistance]);
    translateY = interpolate(progress, [0, 1], [-panDistance, panDistance]);
  } else {
    scale = interpolate(progress, [0, 1], [startScale, endScale]);
  }

  const effectiveSrc = src || imageSrc;
  const resolvedSrc = effectiveSrc
    ? effectiveSrc.startsWith('http')
      ? effectiveSrc
      : staticFile(effectiveSrc)
    : null;

  const bgOverlay = overlayColor || `rgba(0, 0, 0, ${overlayOpacity})`;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#090d16' }}>
      {resolvedSrc ? (
        <Img
          src={resolvedSrc}
          alt={alt}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translate3d(${translateX}px, ${translateY}px, 0px) scale(${scale})`,
          }}
        />
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            background: 'radial-gradient(circle at 50% 40%, #1e293b 0%, #0f172a 70%, #020617 100%)',
            transform: `translate3d(${translateX}px, ${translateY}px, 0px) scale(${scale})`,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: bgOverlay,
        }}
      />
    </AbsoluteFill>
  );
};
