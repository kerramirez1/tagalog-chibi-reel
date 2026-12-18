import React from 'react';
import { useCurrentFrame, spring, useVideoConfig, Img, staticFile } from 'remotion';

export interface LowerThirdProps {
  title: string;
  subtitle?: string;
  handle?: string;
  avatarUrl?: string;
  accentColor?: string;
  brandColor?: string;
  startFrame?: number;
  durationInFrames?: number;
}

export const LowerThird: React.FC<LowerThirdProps> = ({
  title,
  subtitle,
  handle,
  avatarUrl,
  accentColor = '#ffffff',
  brandColor,
  startFrame = 0,
  durationInFrames = 150,
}) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();

  const localFrame = frame - startFrame;
  if (localFrame < 0) return null;

  const slideSpring = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, mass: 0.6 },
  });

  const translateY = (1 - slideSpring) * 20;

  const resolvePath = (src?: string) => {
    if (!src) return null;
    return src.startsWith('http') ? src : staticFile(src);
  };
  const avatarSrc = resolvePath(avatarUrl);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: '10%',
        left: '6%',
        zIndex: 45,
        transform: `translateY(${translateY}px)`,
        opacity: Math.min(1, slideSpring * 1.5),
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '12px 20px',
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        backdropFilter: 'blur(12px)',
        borderRadius: 12,
        pointerEvents: 'none',
      }}
    >
      {avatarSrc && (
        <Img
          src={avatarSrc}
          alt={title}
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            objectFit: 'cover',
            border: '1px solid rgba(255, 255, 255, 0.3)',
          }}
        />
      )}
      <div>
        <div
          style={{
            color: '#ffffff',
            fontSize: Math.max(18, Math.round(width * 0.02)),
            fontWeight: 700,
            fontFamily: "'Outfit', 'Montserrat', 'system-ui', -apple-system, sans-serif",
            letterSpacing: '-0.01em',
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.8)',
          }}
        >
          {title}
        </div>
        {(subtitle || handle) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              color: 'rgba(255, 255, 255, 0.85)',
              fontSize: Math.max(13, Math.round(width * 0.013)),
              fontWeight: 400,
              marginTop: 2,
              fontFamily: "'Outfit', 'Montserrat', 'system-ui', -apple-system, sans-serif",
              textShadow: '0 1px 4px rgba(0, 0, 0, 0.8)',
            }}
          >
            {subtitle && <span>{subtitle}</span>}
            {handle && (
              <span style={{ color: 'rgba(255, 255, 255, 0.7)', fontWeight: 500 }}>
                {handle}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
