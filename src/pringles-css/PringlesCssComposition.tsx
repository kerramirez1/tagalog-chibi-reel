// PringlesCssTest — 15s CSS/SVG 2.5D proof scene (hook only).
// One connected wide diorama (3240x1920), near-constant continuous camera
// travel with layered parallax, hand-posed SVG characters. No Three.js.
import React from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { AnimatedCaption } from '../engine/AnimatedCaption';
import { clamp01, easeInOutCubic, easeOutBack, lerp } from '../engine/motionMath';
import { Bystander, Fredric, FredricGripOverlay, type FredricPose } from './character';
import { Chip, ChipBag, SnackCan } from './props';
import { WorldBackground, WorldForeground } from './background';
import { BEATS, CAPTIONS } from './timing';

type Key = { t: number; v: number };
const track = (keys: Key[], t: number): number => {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const p = (t - keys[i - 1].t) / (keys[i].t - keys[i - 1].t);
      return lerp(keys[i - 1].v, keys[i].v, easeInOutCubic(clamp01(p)));
    }
  }
  return keys[keys.length - 1].v;
};
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

// Camera: continuous travel, reframing through movement (no hard cuts).
const CAM_X: Key[] = [
  { t: 0, v: -70 }, { t: 1.18, v: 0 }, { t: 2.6, v: 130 }, { t: 3.58, v: 270 },
  { t: 5.0, v: 540 }, { t: 5.9, v: 765 }, { t: 7.0, v: 1080 }, { t: 7.9, v: 1400 },
  { t: 8.8, v: 1880 }, { t: 9.6, v: 2160 }, { t: 10.4, v: 2220 }, { t: 11.4, v: 2150 },
  { t: 12.4, v: 2090 }, { t: 13.4, v: 2145 }, { t: 15, v: 2165 },
];
const CAM_S: Key[] = [
  { t: 0, v: 1.22 }, { t: 1.6, v: 1.38 }, { t: 2.8, v: 1.14 }, { t: 4.2, v: 1.28 },
  { t: 5.2, v: 1.1 }, { t: 6.2, v: 1.42 }, { t: 7.4, v: 1.16 }, { t: 8.6, v: 1.12 },
  { t: 9.6, v: 1.3 }, { t: 10.5, v: 1.52 }, { t: 11.5, v: 1.34 }, { t: 12.6, v: 1.18 },
  { t: 13.6, v: 1.34 }, { t: 15, v: 1.4 },
];
const CAM_Y: Key[] = [
  { t: 0, v: 70 }, { t: 2.6, v: 30 }, { t: 4.2, v: 90 }, { t: 6.2, v: -60 },
  { t: 8.6, v: 0 }, { t: 10.5, v: 60 }, { t: 12.6, v: 10 }, { t: 15, v: 40 },
];
// Fredric walks with the camera through the diorama (character continuity).
const FRED_X: Key[] = [
  { t: 0, v: 430 }, { t: 5.0, v: 430 }, { t: 6.0, v: 1150 }, { t: 7.2, v: 1520 },
  { t: 8.4, v: 2240 }, { t: 9.4, v: 2700 }, { t: 15, v: 2700 },
];

const poseAt = (t: number): { pose: FredricPose; poseT: number; expr: 'proud'|'shocked'|'curious'|'disgusted'|'annoyed' } => {
  if (t < 2.6) return { pose: 'hugCan', poseT: seg(t, 0, 2.2), expr: 'proud' };
  if (t < 5.0) return { pose: 'pointPlaque', poseT: seg(t, 2.6, 4.4), expr: 'shocked' };
  if (t < 7.2) return { pose: 'pointPlaque', poseT: seg(t, 5.0, 6.6), expr: 'proud' };
  if (t < 9.9) return { pose: 'presentBag', poseT: seg(t, 7.2, 9.4), expr: 'curious' };
  if (t < 11.22) return { pose: 'crushBag', poseT: seg(t, 9.9, 11.0), expr: 'annoyed' };
  if (t < 12.26) return { pose: 'staleReact', poseT: seg(t, 11.22, 12.1), expr: 'disgusted' };
  return { pose: 'squeezeBag', poseT: seg(t, 12.26, 14.4), expr: 'annoyed' };
};

export const PringlesCssComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const sway = Math.sin(frame * 0.045) * 7 + Math.sin(frame * 0.013) * 5;
  const camX = track(CAM_X, t) + sway;
  const camS = track(CAM_S, t);
  const camY = track(CAM_Y, t) + Math.sin(frame * 0.03) * 4;
  const fredX = track(FRED_X, t);
  const walking = t > 5.0 && t < 9.4 ? 1 : 0;
  const bob = walking ? Math.abs(Math.sin(frame * 0.42)) * 16 : 0;
  const fredY = (t < 7.2 ? 1505 : 1605) - bob;
  const FS = 1.15;
  const { pose, poseT, expr } = poseAt(t);
  const gripY = fredY - 300 * FS;

  const crush = seg(t, BEATS.broke - 0.15, BEATS.broke + 0.45) * 0.85;
  const droop = seg(t, BEATS.stale, BEATS.stale + 0.6);
  const inflate = t < 13.3
    ? seg(t, BEATS.halfAir, 13.25)
    : 1 - seg(t, 13.3, 14.1) * 0.92;
  const puff = seg(t, 13.3, 14.3);

  return (
    <AbsoluteFill style={{ backgroundColor: '#1b1830' }}>
      <Audio src={staticFile('audio/pringles_css_test_master.mp3')} />
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <g transform={`translate(540 ${960 + camY}) scale(${camS}) translate(-540 -960)`}>
          <WorldBackground frame={frame} camX={camX} camScale={camS} />
          <g transform={`translate(${-camX} 0)`}>
            {/* cemetery beat: bystanders + half-buried can */}
            <Bystander frame={frame} x={150} y={1505} scale={1.02} expression={t > 2.6 ? 'shocked' : 'happy'} seed={3} />
            <Bystander frame={frame} x={905} y={1515} scale={0.98} flip expression={t > 2.6 ? 'shocked' : 'happy'} seed={11} />
            <ellipse cx={720} cy={1498} rx={190} ry={42} fill="#3a2c22" stroke="#181527" strokeWidth={7} />
            <SnackCan x={720} y={1330} scale={1.25} rotate={10} label="CRISPS" />
            {/* Fredric + held prop + grip fingers over prop */}
            <Fredric frame={frame} pose={pose} poseT={poseT} x={fredX} y={fredY} scale={FS} expression={expr} />
            {t < 2.6 && <SnackCan x={fredX} y={gripY + 42} scale={0.88} rotate={Math.sin(frame * 0.05) * 2.5} label="CRISPS" />}
            {t >= 7.2 && (
              <ChipBag
                x={fredX}
                y={gripY + (pose === 'presentBag' ? 140 : pose === 'staleReact' ? 205 : 128)}
                scale={0.8}
                rotate={pose === 'staleReact' ? 9 : Math.sin(frame * 0.06) * 2}
                crush={pose === 'crushBag' || t >= 11.22 ? crush : 0}
                droop={t >= BEATS.stale && t < BEATS.halfAir ? droop : 0}
                inflate={t >= BEATS.halfAir ? inflate : 0}
                label="CHIPS"
              />
            )}
            <FredricGripOverlay frame={frame} pose={pose} poseT={poseT} x={fredX} y={fredY} scale={FS} />
            {/* broke: broken chips burst out */}
            {t >= BEATS.broke && t < 12.4 && [0, 1, 2, 3, 4].map((i) => {
              const p = seg(t, BEATS.broke + i * 0.07, BEATS.broke + 0.75 + i * 0.07);
              const dx = [-230, -120, 30, 150, 240][i] * easeOutBack(p, 1.4);
              const dy = -Math.sin(p * Math.PI) * (90 + i * 18) + p * 330;
              return (
                <Chip key={i} x={fredX + dx} y={gripY - 130 + dy} scale={0.85}
                  rotate={i * 57 + p * 160} broken={i % 2 === 0} />
              );
            })}
            {/* stale: stink wisps */}
            {t >= BEATS.stale && t < BEATS.halfAir && [0, 1, 2].map((i) => (
              <path key={i}
                d={`M ${fredX - 70 + i * 70} ${gripY - 190} q ${Math.sin(frame * 0.16 + i * 2.1) * 26} -60 0 -120 q ${Math.cos(frame * 0.14 + i) * 22} -55 6 -105`}
                fill="none" stroke="#7fae4c" strokeWidth={11} strokeLinecap="round"
                opacity={0.75 - i * 0.16} />
            ))}
            {/* half air: squeeze puffs */}
            {puff > 0 && puff < 1 && [0, 1, 2].map((i) => (
              <circle key={i}
                cx={fredX + [-190, 0, 195][i] * (0.5 + puff)}
                cy={gripY - 210 - puff * 130 - i * 34}
                r={26 + puff * 74} fill="#eaf4ff" opacity={(1 - puff) * 0.55}
                stroke="#181527" strokeWidth={5} />
            ))}
          </g>
          <WorldForeground frame={frame} camX={camX} />
        </g>
      </svg>
      <AnimatedCaption chunks={CAPTIONS} bottomPx={345} />
    </AbsoluteFill>
  );
};
