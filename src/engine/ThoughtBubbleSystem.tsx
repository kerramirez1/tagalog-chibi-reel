// ThoughtBubbleSystem: Crisp scalloped comic thought bubble overlay & 2D/3D hybrid panel
// with spring pop-in, animated trailing dots, bright flat comedy interior, and burst-pop exit.

import React from 'react';
import { clamp01, easeOutBack } from './motionMath';

export interface ThoughtBubbleProps {
  frame: number;
  appearFrame: number;
  exitFrame?: number;
  top?: number;
  left?: number;
  right?: number;
  width?: number;
  height?: number;
  tailSide?: 'left' | 'right' | 'bottom';
  accentColor?: string;
  children: React.ReactNode;
}

export const ThoughtBubble: React.FC<ThoughtBubbleProps> = ({
  frame,
  appearFrame,
  exitFrame,
  top = 180,
  left,
  right,
  width = 460,
  height = 360,
  tailSide = 'bottom',
  accentColor = '#ffe135',
  children,
}) => {
  if (frame < appearFrame) return null;
  if (exitFrame !== undefined && frame >= exitFrame + 6) return null;

  const enterP = easeOutBack(clamp01((frame - appearFrame) / 8), 1.9);
  const exitT = exitFrame !== undefined && frame >= exitFrame ? clamp01((frame - exitFrame) / 6) : 0;
  const scale = enterP * (1 - exitT * 0.92 + Math.sin(exitT * Math.PI) * 0.14);
  const opacity = 1 - exitT;
  const bob = Math.sin(frame * 0.08) * 5;

  const tailOffset = tailSide === 'left' ? '26%' : tailSide === 'right' ? '74%' : '50%';

  return (
    <div
      style={{
        position: 'absolute',
        top: top + bob,
        left,
        right,
        width,
        height,
        transform: `scale(${scale.toFixed(4)})`,
        transformOrigin: 'center bottom',
        opacity,
        pointerEvents: 'none',
        zIndex: 24,
      }}
    >
      {/* Cloud bubble frame */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: 56,
          background: 'linear-gradient(180deg, #fffef9 0%, #f1f6fc 100%)',
          border: '9px solid #181527',
          boxShadow: `0 12px 0 rgba(24,21,39,0.52), 0 0 0 5px ${accentColor} inset`,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </div>
      {/* Trailing comic thought circles */}
      <div
        style={{
          position: 'absolute',
          left: tailOffset,
          bottom: -26,
          width: 34,
          height: 34,
          borderRadius: '50%',
          background: '#fffef9',
          border: '7px solid #181527',
          transform: 'translateX(-50%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: `calc(${tailOffset} ${tailSide === 'left' ? '- 22px' : tailSide === 'right' ? '+ 22px' : '+ 16px'})`,
          bottom: -52,
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: '#fffef9',
          border: '5px solid #181527',
          transform: 'translateX(-50%)',
        }}
      />
    </div>
  );
};
