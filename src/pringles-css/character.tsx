// Hand-posed flat illustrated SVG characters for the Pringles CSS/SVG test.
//
// Local coordinate space (before the x/y/scale/flip transform):
//   - origin = ground point between the feet, up is negative y
//   - Fredric stands ~520px tall at scale 1, head radius 75 (~29% of height)
//   - grip poses land both hands at approx (+/-70, -300), in front of the
//     torso, fingers wrapping inward over where a can/bag edge would sit
//
// Acting model (zero linear easing):
//   poseT 0.00-0.25  anticipation: easeInOutCubic into a crouch / windup key
//   poseT 0.25-0.60  fast action: easeOutBack overshoots past the end key
//   poseT 0.60-1.00  settle: decaying damped wobble on lean/head/hands
// Every pose is three hand-placed keys (start / windup / end) covering hand
// targets, elbow placement, crouch, lean, head tilt, squash-stretch and
// stance, interpolated as one body so the whole figure acts, not just arms.
// On top of that an always-on alive layer: naturalBreath bob, isNaturalBlink,
// head micro-tilt, arm micro-sway (near-zero on grip hands so they stay
// locked to the prop), and hair lagging a few frames behind head motion.
// Deterministic from `frame` only.

import React from 'react';
import {
  clamp01,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  isNaturalBlink,
  lerp,
  naturalBreath,
  squashStretch,
} from '../engine/motionMath';

export type FredricPose =
  | 'hugCan'
  | 'pointPlaque'
  | 'presentBag'
  | 'crushBag'
  | 'staleReact'
  | 'squeezeBag'
  | 'shocked';

export type FredricExpression =
  | 'proud'
  | 'happy'
  | 'shocked'
  | 'disgusted'
  | 'annoyed'
  | 'curious';

const INK = '#181527';
const SKIN = '#f2c49b';
const SKIN_SHADE = '#dfa878';
const HAIR = '#4a2c1e';
const HAIR_LIGHT = '#6b4630';
const SHIRT = '#f6ecd7';
const SHIRT_SHADE = '#e2d3b4';
const VEST = '#2e6f6a';
const VEST_SHADE = '#235650';
const TIE = '#b23a2e';
const TROUSERS = '#5d4a36';
const TROUSERS_SHADE = '#483827';
const SHOE = '#33241c';

type Vec = { x: number; y: number };
type HandType = 'grip' | 'open' | 'point' | 'palmUp' | 'fist';

interface Key {
  handL: Vec;
  handR: Vec;
  elbL: Vec;
  elbR: Vec;
  crouch: number; // px the whole body sinks (knees bend to absorb it)
  lean: number; // degrees, + = toward character's right / forward
  head: number; // extra head tilt degrees
  stretch: number; // squashStretch amount, + tall, - squashed
  jump: number; // px airborne (negative = up)
  spread: number; // foot half-spread px
  stepBack: number; // left foot steps back/out (stale recoil)
}

const K = (partial: Partial<Key>): Key => ({
  handL: { x: -98, y: -232 },
  handR: { x: 98, y: -232 },
  elbL: { x: -108, y: -298 },
  elbR: { x: 108, y: -298 },
  crouch: 0,
  lean: 0,
  head: 0,
  stretch: 0,
  jump: 0,
  spread: 40,
  stepBack: 0,
  ...partial,
});

const lerpVec = (a: Vec, b: Vec, t: number): Vec => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});

const lerpKey = (a: Key, b: Key, t: number): Key => ({
  handL: lerpVec(a.handL, b.handL, t),
  handR: lerpVec(a.handR, b.handR, t),
  elbL: lerpVec(a.elbL, b.elbL, t),
  elbR: lerpVec(a.elbR, b.elbR, t),
  crouch: lerp(a.crouch, b.crouch, t),
  lean: lerp(a.lean, b.lean, t),
  head: lerp(a.head, b.head, t),
  stretch: lerp(a.stretch, b.stretch, t),
  jump: lerp(a.jump, b.jump, t),
  spread: lerp(a.spread, b.spread, t),
  stepBack: lerp(a.stepBack, b.stepBack, t),
});

interface PoseDef {
  start: Key;
  wind: Key;
  end: Key;
  handL: HandType;
  handR: HandType;
  expr: FredricExpression;
  grip: boolean; // hands locked to a prop: kill micro-sway
}

const POSES: Record<FredricPose, PoseDef> = {
  // Affectionate hug around the can: elbows wing out-down, body leans in,
  // head tilts against it. Hands end gripping at (+/-70, -300).
  hugCan: {
    start: K({
      handL: { x: -92, y: -262 }, handR: { x: 92, y: -262 },
      elbL: { x: -116, y: -292 }, elbR: { x: 116, y: -292 },
    }),
    wind: K({
      handL: { x: -108, y: -248 }, handR: { x: 108, y: -248 },
      elbL: { x: -128, y: -282 }, elbR: { x: 128, y: -282 },
      crouch: 10, lean: -3, head: -4, stretch: -0.05, spread: 44,
    }),
    end: K({
      handL: { x: -70, y: -300 }, handR: { x: 70, y: -300 },
      elbL: { x: -130, y: -252 }, elbR: { x: 130, y: -252 },
      crouch: 4, lean: 4, head: 7, stretch: 0.02, spread: 42,
    }),
    handL: 'grip', handR: 'grip', expr: 'proud', grip: true,
  },
  // Presenting a plaque / the can: right arm thrown up pointing, chest out,
  // left hand open low in a showman's sweep.
  pointPlaque: {
    start: K({}),
    wind: K({
      handL: { x: -104, y: -246 }, handR: { x: 88, y: -218 },
      elbL: { x: -112, y: -300 }, elbR: { x: 118, y: -286 },
      crouch: 12, lean: -5, head: -5, stretch: -0.06, spread: 46,
    }),
    end: K({
      handL: { x: -118, y: -282 }, handR: { x: 152, y: -414 },
      elbL: { x: -124, y: -318 }, elbR: { x: 112, y: -356 },
      crouch: -2, lean: 5, head: -6, stretch: 0.07, spread: 48,
    }),
    handL: 'open', handR: 'point', expr: 'proud', grip: false,
  },
  // Both palms up under the bag, offering it to camera, slight bow.
  presentBag: {
    start: K({
      handL: { x: -88, y: -258 }, handR: { x: 88, y: -258 },
      elbL: { x: -112, y: -296 }, elbR: { x: 112, y: -296 },
    }),
    wind: K({
      handL: { x: -96, y: -240 }, handR: { x: 96, y: -240 },
      elbL: { x: -118, y: -284 }, elbR: { x: 118, y: -284 },
      crouch: 12, lean: -2, head: 3, stretch: -0.05, spread: 44,
    }),
    end: K({
      handL: { x: -76, y: -318 }, handR: { x: 76, y: -318 },
      elbL: { x: -126, y: -268 }, elbR: { x: 126, y: -268 },
      crouch: 2, lean: 6, head: -4, stretch: 0.04, spread: 44,
    }),
    handL: 'palmUp', handR: 'palmUp', expr: 'happy', grip: false,
  },
  // Arms wind wide and high, then slam in and down crushing the bag.
  // Hands finish inside the grip line at (+/-54, -288), body driven down.
  crushBag: {
    start: K({
      handL: { x: -96, y: -286 }, handR: { x: 96, y: -286 },
      elbL: { x: -124, y: -300 }, elbR: { x: 124, y: -300 },
    }),
    wind: K({
      handL: { x: -148, y: -392 }, handR: { x: 148, y: -392 },
      elbL: { x: -140, y: -322 }, elbR: { x: 140, y: -322 },
      crouch: -4, lean: -4, head: -6, stretch: 0.1, spread: 52,
    }),
    end: K({
      handL: { x: -54, y: -288 }, handR: { x: 54, y: -288 },
      elbL: { x: -134, y: -238 }, elbR: { x: 134, y: -238 },
      crouch: 26, lean: 9, head: 5, stretch: -0.14, spread: 54,
    }),
    handL: 'grip', handR: 'grip', expr: 'annoyed', grip: true,
  },
  // Recoil from the stale chip: lean back, palms warding it off, one foot
  // stepped back, head turned away.
  staleReact: {
    start: K({
      handL: { x: -70, y: -300 }, handR: { x: 70, y: -300 },
      elbL: { x: -128, y: -258 }, elbR: { x: 128, y: -258 },
      lean: 3,
    }),
    wind: K({
      handL: { x: -78, y: -306 }, handR: { x: 78, y: -306 },
      elbL: { x: -124, y: -262 }, elbR: { x: 124, y: -262 },
      crouch: 8, lean: 6, head: 6, stretch: -0.04,
    }),
    end: K({
      handL: { x: -104, y: -366 }, handR: { x: 96, y: -352 },
      elbL: { x: -128, y: -306 }, elbR: { x: 122, y: -298 },
      crouch: 14, lean: -13, head: -14, stretch: -0.02, spread: 46,
      stepBack: 1,
    }),
    handL: 'open', handR: 'open', expr: 'disgusted', grip: false,
  },
  // Rhythmic squeeze on the inflated bag: hands pump inward after contact.
  squeezeBag: {
    start: K({
      handL: { x: -92, y: -278 }, handR: { x: 92, y: -278 },
      elbL: { x: -120, y: -288 }, elbR: { x: 120, y: -288 },
    }),
    wind: K({
      handL: { x: -112, y: -272 }, handR: { x: 112, y: -272 },
      elbL: { x: -132, y: -278 }, elbR: { x: 132, y: -278 },
      crouch: 10, lean: -3, head: 4, stretch: -0.05, spread: 46,
    }),
    end: K({
      handL: { x: -62, y: -302 }, handR: { x: 62, y: -302 },
      elbL: { x: -132, y: -250 }, elbR: { x: 132, y: -250 },
      crouch: 12, lean: 7, head: -5, stretch: -0.06, spread: 48,
    }),
    handL: 'grip', handR: 'grip', expr: 'curious', grip: true,
  },
  // Full shock: airborne, arms flung up, legs splayed, stretch tall,
  // then lands into a squash late in the beat.
  shocked: {
    start: K({}),
    wind: K({
      handL: { x: -100, y: -240 }, handR: { x: 100, y: -240 },
      elbL: { x: -110, y: -300 }, elbR: { x: 110, y: -300 },
      crouch: 16, lean: 2, head: 5, stretch: -0.09, spread: 44,
    }),
    end: K({
      handL: { x: -138, y: -472 }, handR: { x: 138, y: -472 },
      elbL: { x: -128, y: -404 }, elbR: { x: 128, y: -404 },
      crouch: 0, lean: -4, head: -7, stretch: 0.16, jump: -52, spread: 58,
    }),
    handL: 'open', handR: 'open', expr: 'shocked', grip: false,
  },
};

/** Sample the acting key for a pose at poseT, with settle/effort post-motion. */
function samplePose(pose: FredricPose, poseT: number, frame: number): Key {
  const def = POSES[pose];
  const t = clamp01(poseT);
  let key: Key;
  if (t < 0.25) {
    key = lerpKey(def.start, def.wind, easeInOutCubic(t / 0.25));
  } else {
    const p = easeOutBack((t - 0.25) / 0.35, 1.85);
    key = lerpKey(def.wind, def.end, p);
  }
  if (t > 0.6) {
    // Damped settle wobble (overshoot already landed; this is the ring-down).
    const s = t - 0.6;
    const w = Math.sin(s * 34) * Math.exp(-s * 7);
    key = {
      ...key,
      lean: key.lean + w * 2.4,
      head: key.head - w * 3.2,
      handL: { x: key.handL.x, y: key.handL.y + w * 5 },
      handR: { x: key.handR.x, y: key.handR.y + w * 5 },
      stretch: key.stretch + w * 0.03,
    };
  }
  if (pose === 'crushBag' && t > 0.55) {
    // Impact squash ring + effort tremble while holding the crush.
    const s = t - 0.55;
    const tremble = Math.sin(frame * 2.3) * 1.8 * Math.min(1, s * 6);
    key = {
      ...key,
      stretch: key.stretch - 0.07 * Math.exp(-s * 9) * Math.cos(s * 42),
      handL: { x: key.handL.x + tremble, y: key.handL.y + Math.cos(frame * 2.7) * 1.4 },
      handR: { x: key.handR.x - tremble, y: key.handR.y + Math.sin(frame * 2.5) * 1.4 },
    };
  }
  if (pose === 'squeezeBag' && t > 0.6) {
    // Two decaying squeeze pumps after first contact.
    const s = t - 0.6;
    const pump = Math.max(0, Math.sin(s * 26)) * Math.exp(-s * 3.2) * 11;
    key = {
      ...key,
      handL: { x: key.handL.x + pump, y: key.handL.y },
      handR: { x: key.handR.x - pump, y: key.handR.y },
      crouch: key.crouch + pump * 0.35,
    };
  }
  if (pose === 'shocked' && t > 0.74) {
    // Gravity wins: fall back and land in a squash.
    const p = easeInCubic((t - 0.74) / 0.26);
    key = {
      ...key,
      jump: lerp(key.jump, 0, p),
      crouch: key.crouch + Math.sin(p * Math.PI) * 18,
      stretch: lerp(key.stretch, -0.08, Math.sin(p * Math.PI)),
      handL: { x: key.handL.x, y: key.handL.y + p * 46 },
      handR: { x: key.handR.x, y: key.handR.y + p * 46 },
    };
  }
  return key;
}

// ---------------------------------------------------------------------------
// Hands. side: -1 = character's left (screen left unflipped), +1 = right.
// Grip fingers wrap toward the body centre (-side) over the prop edge:
// three finger capsules stacked vertically plus a thumb low in front.
// ---------------------------------------------------------------------------

const Finger: React.FC<{ d: string; w?: number; skin?: string }> = ({ d, w = 15, skin = SKIN }) => (
  <>
    <path d={d} fill="none" stroke={INK} strokeWidth={w + 7} strokeLinecap="round" />
    <path d={d} fill="none" stroke={skin} strokeWidth={w} strokeLinecap="round" />
  </>
);

const Hand: React.FC<{ at: Vec; side: -1 | 1; type: HandType; skin?: string }> = ({ at, side, type, skin = SKIN }) => {
  const s = side;
  if (type === 'grip') {
    return (
      <g transform={`translate(${at.x} ${at.y})`}>
        {/* palm behind the prop edge */}
        <circle cx={s * 6} cy={2} r={21} fill={SKIN_SHADE} stroke={INK} strokeWidth={6} />
        {/* three fingers wrapping inward over the front face */}
        {[-17, 0, 17].map((dy, i) => (
          <Finger skin={skin}
            key={dy}
            d={`M ${s * 14} ${dy - 4} Q ${-s * 8} ${dy - 9} ${-s * (26 - i * 3)} ${dy + 3}`}
          />
        ))}
        {/* thumb low, crossing the front */}
        <Finger skin={skin} d={`M ${s * 16} 24 Q ${-s * 2} 34 ${-s * 20} 27`} w={14} />
      </g>
    );
  }
  if (type === 'point') {
    return (
      <g transform={`translate(${at.x} ${at.y})`}>
        <circle cx={0} cy={4} r={20} fill={skin} stroke={INK} strokeWidth={6} />
        <Finger skin={skin} d={`M ${s * 6} -8 Q ${s * 26} -30 ${s * 40} -52`} w={14} />
        <path
          d={`M ${-s * 12} 12 Q ${s * 2} 20 ${s * 12} 10`}
          fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round"
        />
      </g>
    );
  }
  if (type === 'palmUp') {
    return (
      <g transform={`translate(${at.x} ${at.y})`}>
        <ellipse cx={0} cy={6} rx={24} ry={15} fill={skin} stroke={INK} strokeWidth={6} />
        {[-14, 0, 14].map((dx) => (
          <Finger skin={skin} key={dx} d={`M ${dx} -2 Q ${dx + s * 3} -16 ${dx + s * 8} -20`} w={12} />
        ))}
        <Finger skin={skin} d={`M ${-s * 18} 8 Q ${-s * 30} 0 ${-s * 28} -12`} w={12} />
      </g>
    );
  }
  if (type === 'fist') {
    return (
      <g transform={`translate(${at.x} ${at.y})`}>
        <circle cx={0} cy={0} r={21} fill={skin} stroke={INK} strokeWidth={6} />
        {[-11, 0, 11].map((dx) => (
          <path
            key={dx}
            d={`M ${dx} -14 Q ${dx + 4} -4 ${dx} 4`}
            fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round"
          />
        ))}
      </g>
    );
  }
  // open palm, fingers fanned up/out
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <circle cx={0} cy={6} r={19} fill={skin} stroke={INK} strokeWidth={6} />
      {[-16, -6, 5, 15].map((dx, i) => (
        <Finger skin={skin}
          key={dx}
          d={`M ${dx} -6 Q ${dx * 1.5} ${-26 - (i === 1 || i === 2 ? 7 : 0)} ${dx * 1.9} ${-36 - (i === 1 || i === 2 ? 8 : 0)}`}
          w={12}
        />
      ))}
      <Finger skin={skin} d={`M ${-s * 15} 12 Q ${-s * 30} 4 ${-s * 33} -10`} w={12} />
    </g>
  );
};

/** Thick ink-underlay limb: shoulder/hip -> joint -> end, slim capsule. */
const Limb: React.FC<{
  a: Vec; b: Vec; c: Vec; color: string; shade: string; w: number;
}> = ({ a, b, c, color, shade, w }) => {
  const d = `M ${a.x} ${a.y} L ${b.x} ${b.y} L ${c.x} ${c.y}`;
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={w + 11} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
      {/* one shadow tone along the lower edge */}
      <path
        d={`M ${a.x + 3} ${a.y + w * 0.28} L ${b.x + 3} ${b.y + w * 0.28} L ${c.x + 2} ${c.y + w * 0.24}`}
        fill="none" stroke={shade} strokeWidth={w * 0.34} strokeLinecap="round" strokeLinejoin="round" opacity={0.55}
      />
    </>
  );
};

// ---------------------------------------------------------------------------
// Face. Drawn inside the head group; head centre is (0, -445), r = 75.
// ---------------------------------------------------------------------------

interface FaceProps {
  expr: FredricExpression;
  blink: boolean;
  glasses: boolean;
  lookX: number; // pupil offset
}

const Face: React.FC<FaceProps> = ({ expr, blink, glasses, lookX }) => {
  const eyeY = -452;
  const eyeDX = 27;
  const browY = -482;
  const brow: Record<FredricExpression, [number, number, number]> = {
    // [innerDy, outerDy, lift] per brow (mirrored)
    proud: [2, -3, -2],
    happy: [-4, -6, -5],
    shocked: [-8, -10, -12],
    disgusted: [7, -2, 3],
    annoyed: [9, -5, 1],
    curious: [-9, -3, -6],
  };
  const [bIn, bOut, bLift] = brow[expr];
  const lidDy =
    expr === 'proud' ? 5 : expr === 'annoyed' ? 6 : expr === 'disgusted' ? 8 : expr === 'happy' ? 3 : -3;

  const eye = (side: -1 | 1) => {
    const cx = side * eyeDX;
    if (blink || expr === 'happy') {
      return (
        <path
          d={expr === 'happy' && !blink
            ? `M ${cx - 11} ${eyeY + 3} Q ${cx} ${eyeY - 11} ${cx + 11} ${eyeY + 3}`
            : `M ${cx - 11} ${eyeY} Q ${cx} ${eyeY + 6} ${cx + 11} ${eyeY}`}
          fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round"
        />
      );
    }
    const r = expr === 'shocked' ? 13 : expr === 'curious' ? 11.5 : 10.5;
    const pupilR = expr === 'shocked' ? 3.6 : 4.6;
    return (
      <g>
        <ellipse cx={cx} cy={eyeY} rx={r} ry={r * 1.12} fill="#fffdf6" stroke={INK} strokeWidth={4.5} />
        <circle cx={cx + lookX} cy={eyeY + (expr === 'disgusted' ? 3 : 1)} r={pupilR} fill={INK} />
        <circle cx={cx + lookX + 2} cy={eyeY - 3} r={1.7} fill="#fff" />
        {lidDy > 0 && (
          <path
            d={`M ${cx - r - 1} ${eyeY - r + lidDy} Q ${cx} ${eyeY - r - 3 + lidDy} ${cx + r + 1} ${eyeY - r + lidDy}`}
            fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  const mouth = () => {
    const my = -408;
    switch (expr) {
      case 'proud':
        return (
          <path d={`M -17 ${my} Q 4 ${my + 13} 24 ${my - 5}`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        );
      case 'happy':
        return (
          <g>
            <path d={`M -22 ${my - 4} Q 0 ${my + 30} 22 ${my - 4} Q 0 ${my + 6} -22 ${my - 4} Z`} fill="#7c3327" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
            <path d={`M -18 ${my - 2} Q 0 ${my + 7} 18 ${my - 2} L 15 ${my + 5} Q 0 ${my + 12} -15 ${my + 5} Z`} fill="#fffdf6" />
          </g>
        );
      case 'shocked':
        return <ellipse cx={0} cy={my + 6} rx={13} ry={17} fill="#7c3327" stroke={INK} strokeWidth={5.5} />;
      case 'disgusted':
        return (
          <g>
            <path
              d={`M -20 ${my + 6} Q -12 ${my - 4} -4 ${my + 5} Q 4 ${my + 14} 12 ${my + 4} Q 17 ${my - 2} 21 ${my + 3}`}
              fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round"
            />
            <path d={`M 6 ${my + 12} Q 16 ${my + 26} 26 ${my + 16} Q 18 ${my + 8} 8 ${my + 8} Z`} fill="#e58a8a" stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
          </g>
        );
      case 'annoyed':
        return (
          <g>
            <rect x={-19} y={my - 2} width={38} height={15} rx={6} fill="#fffdf6" stroke={INK} strokeWidth={5} />
            <path d={`M -19 ${my + 5.5} L 19 ${my + 5.5} M -6 ${my - 2} L -6 ${my + 13} M 7 ${my - 2} L 7 ${my + 13}`} stroke={INK} strokeWidth={3.5} />
          </g>
        );
      case 'curious':
        return <ellipse cx={9} cy={my + 4} rx={8} ry={10} fill="#7c3327" stroke={INK} strokeWidth={5} />;
    }
  };

  const glassesSlip = expr === 'shocked' ? 9 : expr === 'disgusted' ? 4 : 0;
  return (
    <g>
      {/* cheeks */}
      {(expr === 'proud' || expr === 'happy') && (
        <>
          <ellipse cx={-46} cy={-420} rx={13} ry={8} fill="#e89a7a" opacity={0.55} />
          <ellipse cx={46} cy={-420} rx={13} ry={8} fill="#e89a7a" opacity={0.55} />
        </>
      )}
      {eye(-1)}
      {eye(1)}
      {/* brows */}
      {([-1, 1] as const).map((s) => (
        <path
          key={s}
          d={`M ${s * 13} ${browY + bLift + bIn} Q ${s * 27} ${browY + bLift - 5} ${s * 42} ${browY + bLift + bOut}`}
          fill="none" stroke={INK} strokeWidth={6.5} strokeLinecap="round"
        />
      ))}
      {/* nose */}
      <path d="M 2 -438 Q 10 -426 1 -420" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      {mouth()}
      {glasses && (
        <g transform={`translate(0 ${glassesSlip}) rotate(${expr === 'shocked' ? -4 : 0} 0 ${eyeY})`}>
          {([-1, 1] as const).map((s) => (
            <g key={s}>
              <rect
                x={s * eyeDX - 24} y={eyeY - 23} width={48} height={44} rx={15}
                fill="#cfe6ef" opacity={0.28} stroke={INK} strokeWidth={6}
              />
              <path d={`M ${s * (eyeDX + 24)} ${eyeY - 12} L ${s * 72} ${eyeY - 18}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />
            </g>
          ))}
          <path d={`M -3 ${eyeY - 14} Q 0 ${eyeY - 20} 3 ${eyeY - 14}`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        </g>
      )}
      {expr === 'shocked' && (
        <path
          d="M 62 -492 Q 74 -468 62 -458 Q 50 -468 62 -492 Z"
          fill="#9fd4e8" stroke={INK} strokeWidth={4.5} strokeLinejoin="round"
        />
      )}
    </g>
  );
};

// ---------------------------------------------------------------------------
// Fredric
// ---------------------------------------------------------------------------

export const Fredric: React.FC<{
  frame: number;
  pose: FredricPose;
  poseT: number;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  expression?: FredricExpression;
}> = ({ frame, pose, poseT, x, y, scale = 1, flip = false, expression }) => {
  const def = POSES[pose];
  const expr = expression ?? def.expr;
  const key = samplePose(pose, poseT, frame);

  // Alive layer.
  const breath = naturalBreath(frame, 7);
  const breathLag = naturalBreath(frame - 3, 7);
  const bob = breath * 3.2;
  const blink = isNaturalBlink(frame, 7) && expr !== 'shocked';
  const sway = def.grip ? 0.7 : 3.2;
  const swayL = Math.sin(frame * 0.11) * sway;
  const swayR = Math.sin(frame * 0.11 + 1.9) * sway;
  const headTilt = key.head + breathLag * 1.6 + Math.sin(frame * 0.045) * 1.4;
  const hairLagX = (breath - breathLag) * 7;
  const hairLagY = Math.sin(frame * 0.13 + 0.8) * 1.6;

  // Hug rock: gentle side-to-side while holding the can.
  const rock = pose === 'hugCan' && poseT > 0.6 ? Math.sin(frame * 0.09) * 2.2 : 0;

  const { sx, sy } = squashStretch(key.stretch + breath * 0.008);
  const sink = key.crouch + key.jump;
  const shoulderY = -350 + bob;
  const hipY = -212;
  const handL = { x: key.handL.x + swayL, y: key.handL.y + bob * 0.5 };
  const handR = { x: key.handR.x + swayR, y: key.handR.y + bob * 0.5 };
  const elbL = { x: key.elbL.x + swayL * 0.4, y: key.elbL.y + bob * 0.6 };
  const elbR = { x: key.elbR.x + swayR * 0.4, y: key.elbR.y + bob * 0.6 };

  // Legs: hips ride the crouch, feet stay planted, knees bow forward.
  const footL = { x: -key.spread - key.stepBack * 26, y: -6 };
  const footR = { x: key.spread, y: -6 };
  const kneeL = { x: (footL.x - 28) / 2 - 4, y: -112 + key.crouch * 0.35 };
  const kneeR = { x: (footR.x + 28) / 2 + 4, y: -112 + key.crouch * 0.35 };

  const lookX = pose === 'pointPlaque' ? 4 : pose === 'staleReact' ? -4 : expr === 'curious' ? 4 : 0;
  const shadowW = 118 - Math.min(44, Math.max(0, -key.jump) * 0.8);
  const shadowO = 0.2 - Math.min(0.11, Math.max(0, -key.jump) * 0.002);

  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <ellipse cx={0} cy={4} rx={shadowW} ry={17} fill="#000" opacity={shadowO} />
      <g transform={`scale(${sx} ${sy})`}>
        {/* legs + shoes (feet planted; hips sink with crouch) */}
        <Limb a={{ x: -28, y: hipY + sink }} b={kneeL} c={{ x: footL.x, y: -22 }} color={TROUSERS} shade={TROUSERS_SHADE} w={31} />
        <Limb a={{ x: 28, y: hipY + sink }} b={kneeR} c={{ x: footR.x, y: -22 }} color={TROUSERS} shade={TROUSERS_SHADE} w={31} />
        {([footL, footR] as const).map((f, i) => {
          const s = i === 0 ? -1 : 1;
          return (
            <g key={i}>
              <path
                d={`M ${f.x - 17} -20 L ${f.x + 17} -20 Q ${f.x + s * 40} -16 ${f.x + s * 42} -4 Q ${f.x + s * 42} 2 ${f.x + s * 30} 2 L ${f.x - 18} 2 Q ${f.x - 22} -8 ${f.x - 17} -20 Z`}
                fill={SHOE} stroke={INK} strokeWidth={6} strokeLinejoin="round"
              />
              <path d={`M ${f.x - 10} -14 Q ${f.x + s * 14} -17 ${f.x + s * 28} -10`} fill="none" stroke="#6b4c38" strokeWidth={5} strokeLinecap="round" />
            </g>
          );
        })}

        {/* upper body leans around the hips */}
        <g transform={`translate(0 ${sink}) rotate(${key.lean + rock} 0 ${hipY})`}>
          {/* far arm behind torso only when it is not gripping in front */}
          {!def.grip && (
            <>
              <Limb a={{ x: -54, y: shoulderY }} b={elbL} c={handL} color={SHIRT} shade={SHIRT_SHADE} w={23} />
              <Hand at={handL} side={-1} type={def.handL} />
            </>
          )}

          {/* torso: sweater vest capsule over shirt */}
          <path
            d={`M -62 ${shoulderY + 6} Q -66 -268 -56 -222 Q -52 ${hipY + 8} 0 ${hipY + 10} Q 52 ${hipY + 8} 56 -222 Q 66 -268 62 ${shoulderY + 6} Q 34 ${shoulderY - 16} 0 ${shoulderY - 16} Q -34 ${shoulderY - 16} -62 ${shoulderY + 6} Z`}
            fill={VEST} stroke={INK} strokeWidth={7} strokeLinejoin="round"
          />
          {/* vest shadow tone, right side */}
          <path
            d={`M 34 ${shoulderY - 12} Q 62 ${shoulderY} 60 -262 Q 58 -224 50 ${hipY + 4} Q 34 ${hipY + 8} 26 ${hipY + 6} Q 36 -268 34 ${shoulderY - 12} Z`}
            fill={VEST_SHADE} opacity={0.65}
          />
          {/* shirt V + tie */}
          <path
            d={`M -30 ${shoulderY - 12} L 0 ${-282 + bob} L 30 ${shoulderY - 12} Q 0 ${shoulderY - 24} -30 ${shoulderY - 12} Z`}
            fill={SHIRT} stroke={INK} strokeWidth={5.5} strokeLinejoin="round"
          />
          <path d={`M -9 ${shoulderY - 16} L 9 ${shoulderY - 16} L 6 ${shoulderY + 2} L -6 ${shoulderY + 2} Z`} fill={TIE} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" />
          <path
            d={`M -6 ${shoulderY + 2} L 6 ${shoulderY + 2} L 10 ${-252 + bob} L 0 ${-236 + bob} L -10 ${-252 + bob} Z`}
            fill={TIE} stroke={INK} strokeWidth={4.5} strokeLinejoin="round"
          />
          {/* vest buttons + belt */}
          {[-262, -240].map((by) => (
            <circle key={by} cx={20} cy={by + bob * 0.4} r={4.5} fill={INK} />
          ))}
          <path d={`M -54 ${hipY - 4} Q 0 ${hipY + 6} 54 ${hipY - 4} L 54 ${hipY + 12} Q 0 ${hipY + 20} -54 ${hipY + 12} Z`} fill="#3c2b1e" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <rect x={-13} y={hipY - 1} width={26} height={15} rx={3} fill="#d9a441" stroke={INK} strokeWidth={4} />

          {/* near arms in front of torso (grip hands wrap the prop) */}
          {def.grip && (
            <>
              <Limb a={{ x: -54, y: shoulderY }} b={elbL} c={handL} color={SHIRT} shade={SHIRT_SHADE} w={23} />
              <Hand at={handL} side={-1} type={def.handL} />
            </>
          )}
          <Limb a={{ x: 54, y: shoulderY }} b={elbR} c={handR} color={SHIRT} shade={SHIRT_SHADE} w={23} />
          <Hand at={handR} side={1} type={def.handR} />
          {/* cuffs */}
          <circle cx={handL.x - (handL.x - elbL.x) * 0.14} cy={handL.y - (handL.y - elbL.y) * 0.14} r={14} fill={SHIRT} stroke={INK} strokeWidth={5} opacity={def.grip ? 0 : 1} />
          <circle cx={handR.x - (handR.x - elbR.x) * 0.14} cy={handR.y - (handR.y - elbR.y) * 0.14} r={14} fill={SHIRT} stroke={INK} strokeWidth={5} opacity={def.grip ? 0 : 1} />

          {/* neck + collar */}
          <rect x={-17} y={-392 + bob} width={34} height={42} rx={10} fill={SKIN_SHADE} stroke={INK} strokeWidth={6} />
          <path d={`M -34 ${shoulderY - 8} L -6 ${shoulderY + 12} L -2 ${shoulderY - 14} Z`} fill={SHIRT} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M 34 ${shoulderY - 8} L 6 ${shoulderY + 12} L 2 ${shoulderY - 14} Z`} fill={SHIRT} stroke={INK} strokeWidth={5} strokeLinejoin="round" />

          {/* head */}
          <g transform={`translate(0 ${bob * 0.7}) rotate(${headTilt} 0 -382)`}>
            <circle cx={-73} cy={-440} r={15} fill={SKIN} stroke={INK} strokeWidth={6} />
            <circle cx={73} cy={-440} r={15} fill={SKIN} stroke={INK} strokeWidth={6} />
            <circle cx={0} cy={-445} r={75} fill={SKIN} stroke={INK} strokeWidth={7} />
            {/* head shadow tone, right crescent */}
            <path d="M 38 -512 Q 78 -486 74 -430 Q 70 -384 34 -376 Q 58 -444 38 -512 Z" fill={SKIN_SHADE} opacity={0.5} />
            <Face expr={expr} blink={blink} glasses lookX={lookX} />
            {/* 1960s side-part hair, lagging behind head motion */}
            <g transform={`translate(${hairLagX} ${hairLagY})`}>
              <path
                d="M -76 -452 Q -80 -522 -18 -536 Q 46 -548 72 -502 Q 82 -478 74 -450 Q 70 -486 40 -498 Q -6 -514 -44 -496 Q -70 -484 -76 -452 Z"
                fill={HAIR} stroke={INK} strokeWidth={6.5} strokeLinejoin="round"
              />
              <path d="M -52 -512 Q -6 -532 44 -512" fill="none" stroke={HAIR_LIGHT} strokeWidth={8} strokeLinecap="round" />
              <path d="M -44 -498 Q -30 -516 -12 -522" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.6} />
              {/* sideburns */}
              <path d="M -76 -456 L -66 -456 L -67 -424 L -75 -428 Z" fill={HAIR} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M 76 -456 L 66 -456 L 67 -424 L 75 -428 Z" fill={HAIR} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
};

/**
 * Grip-hand positions in Fredric local coords (before x/y/scale/flip), so the
 * coordinator can draw a prop between the torso and a finger overlay, or
 * parent the prop to the hands. Extra helper; Fredric alone also renders
 * complete grip hands in front of the torso.
 */
export function fredricGripPoints(
  pose: FredricPose,
  poseT: number,
  frame: number
): { left: Vec; right: Vec } {
  const key = samplePose(pose, poseT, frame);
  return { left: key.handL, right: key.handR };
}

/**
 * Grip fingers only, in the same transform stack as Fredric. Draw order for
 * a held prop: <Fredric/> then the prop then <FredricGripOverlay/>, so the
 * fingers wrap over the prop's front face while the torso stays behind it.
 * Renders nothing for non-grip poses.
 */
export const FredricGripOverlay: React.FC<{
  frame: number;
  pose: FredricPose;
  poseT: number;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
}> = ({ frame, pose, poseT, x, y, scale = 1, flip = false }) => {
  const def = POSES[pose];
  if (!def.grip) return null;
  const key = samplePose(pose, poseT, frame);
  const breath = naturalBreath(frame, 7);
  const bob = breath * 3.2;
  const rock = pose === 'hugCan' && poseT > 0.6 ? Math.sin(frame * 0.09) * 2.2 : 0;
  const { sx, sy } = squashStretch(key.stretch + breath * 0.008);
  const handL = { x: key.handL.x + Math.sin(frame * 0.11) * 0.7, y: key.handL.y + bob * 0.5 };
  const handR = { x: key.handR.x + Math.sin(frame * 0.11 + 1.9) * 0.7, y: key.handR.y + bob * 0.5 };
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <g transform={`scale(${sx} ${sy})`}>
        <g transform={`translate(0 ${key.crouch + key.jump}) rotate(${key.lean + rock} 0 -212)`}>
          <Hand at={handL} side={-1} type="grip" />
          <Hand at={handR} side={1} type="grip" />
        </g>
      </g>
    </g>
  );
};

// ---------------------------------------------------------------------------
// Bystander: simpler variant, different hair/palette per seed, alive layer.
// expression: 'shocked' | 'happy' | 'cheer' raise the arms ('happy' waves),
// 'disgusted' | 'sad' slump, anything else idles with a sway.
// ---------------------------------------------------------------------------

const BYSTANDER_PALETTES = [
  { sweater: '#d9a441', shade: '#b9832f', trousers: '#33415e', hair: '#241d2e', skin: '#c98d5f' },
  { sweater: '#a44a5e', shade: '#86394b', trousers: '#4a3b2c', hair: '#17120e', skin: '#8a5a3b' },
  { sweater: '#7a9e43', shade: '#5f7d33', trousers: '#5d4a36', hair: '#6b4630', skin: '#f2c49b' },
];

export const Bystander: React.FC<{
  frame: number;
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  expression?: string;
  seed?: number;
}> = ({ frame, x, y, scale = 1, flip = false, expression = 'idle', seed = 1 }) => {
  const pal = BYSTANDER_PALETTES[Math.abs(Math.floor(seed)) % BYSTANDER_PALETTES.length];
  const expr: FredricExpression =
    expression === 'shocked' ? 'shocked'
    : expression === 'happy' || expression === 'cheer' ? 'happy'
    : expression === 'disgusted' ? 'disgusted'
    : expression === 'sad' ? 'annoyed'
    : 'curious';
  const raised = expression === 'shocked' || expression === 'happy' || expression === 'cheer';
  const slump = expression === 'disgusted' || expression === 'sad';

  const breath = naturalBreath(frame, seed * 3.1 + 2);
  const bob = breath * 3 + (raised ? Math.abs(Math.sin(frame * 0.16 + seed)) * -7 : 0);
  const blink = isNaturalBlink(frame, seed * 5.7 + 11) && expr !== 'shocked';
  const wave = expression === 'happy' || expression === 'cheer'
    ? Math.sin(frame * 0.34 + seed * 2) * 20
    : Math.sin(frame * 0.1 + seed) * 4;
  const headTilt = (slump ? 9 : raised ? -5 : 0) + naturalBreath(frame - 3, seed * 3.1 + 2) * 1.8;

  const shoulderY = -338 + bob;
  const handL: Vec = raised
    ? { x: -126 + wave * 0.4, y: -452 + bob }
    : slump
      ? { x: -88, y: -222 + bob * 0.5 }
      : { x: -96 + Math.sin(frame * 0.1 + seed) * 4, y: -232 + bob * 0.5 };
  const handR: Vec = raised
    ? { x: 126 + wave, y: -458 + bob }
    : slump
      ? { x: 88, y: -222 + bob * 0.5 }
      : { x: 96 + Math.cos(frame * 0.09 + seed) * 4, y: -232 + bob * 0.5 };
  const elbL: Vec = raised ? { x: -118, y: -386 + bob } : { x: -106, y: -292 + bob * 0.6 };
  const elbR: Vec = raised ? { x: 118 + wave * 0.5, y: -390 + bob } : { x: 106, y: -292 + bob * 0.6 };
  const crouch = slump ? 12 : 0;

  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <ellipse cx={0} cy={4} rx={104} ry={15} fill="#000" opacity={0.18} />
      <Limb a={{ x: -26, y: -206 + crouch }} b={{ x: -32, y: -108 }} c={{ x: -38, y: -22 }} color={pal.trousers} shade={INK} w={30} />
      <Limb a={{ x: 26, y: -206 + crouch }} b={{ x: 32, y: -108 }} c={{ x: 38, y: -22 }} color={pal.trousers} shade={INK} w={30} />
      {([-38, 38] as const).map((fx) => (
        <path
          key={fx}
          d={`M ${fx - 16} -20 L ${fx + 16} -20 Q ${fx + Math.sign(fx) * 38} -14 ${fx + Math.sign(fx) * 40} -4 Q ${fx + Math.sign(fx) * 40} 2 ${fx + Math.sign(fx) * 28} 2 L ${fx - 17} 2 Q ${fx - 21} -8 ${fx - 16} -20 Z`}
          fill={SHOE} stroke={INK} strokeWidth={6} strokeLinejoin="round"
        />
      ))}
      <g transform={`translate(0 ${crouch}) rotate(${slump ? 6 : raised ? -2 : Math.sin(frame * 0.05 + seed) * 1.6} 0 -206)`}>
        <Limb a={{ x: -52, y: shoulderY }} b={elbL} c={handL} color={pal.sweater} shade={pal.shade} w={23} />
        <Hand at={handL} side={-1} type={raised ? 'open' : 'fist'} skin={pal.skin} />
        {/* sweater torso */}
        <path
          d={`M -60 ${shoulderY + 6} Q -64 -260 -54 -218 Q -50 -198 0 -196 Q 50 -198 54 -218 Q 64 -260 60 ${shoulderY + 6} Q 32 ${shoulderY - 15} 0 ${shoulderY - 15} Q -32 ${shoulderY - 15} -60 ${shoulderY + 6} Z`}
          fill={pal.sweater} stroke={INK} strokeWidth={7} strokeLinejoin="round"
        />
        <path
          d={`M 32 ${shoulderY - 10} Q 60 ${shoulderY + 2} 58 -256 Q 56 -220 48 -202 Q 32 -198 24 -200 Q 34 -262 32 ${shoulderY - 10} Z`}
          fill={pal.shade} opacity={0.6}
        />
        {/* ribbed collar + hem stripes */}
        <path d={`M -26 ${shoulderY - 12} Q 0 ${shoulderY + 8} 26 ${shoulderY - 12} L 20 ${shoulderY - 22} Q 0 ${shoulderY - 6} -20 ${shoulderY - 22} Z`} fill={pal.shade} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M -52 -222 Q 0 -212 52 -222" fill="none" stroke={pal.shade} strokeWidth={7} />
        <Limb a={{ x: 52, y: shoulderY }} b={elbR} c={handR} color={pal.sweater} shade={pal.shade} w={23} />
        <Hand at={handR} side={1} type={raised ? 'open' : 'fist'} skin={pal.skin} />
        {/* neck + head (slightly smaller than Fredric, ~500px tall total) */}
        <rect x={-16} y={-378 + bob} width={32} height={40} rx={10} fill={pal.skin} stroke={INK} strokeWidth={6} />
        <g transform={`translate(0 ${bob * 0.7}) rotate(${headTilt} 0 -368)`}>
          <circle cx={-70} cy={-426} r={14} fill={pal.skin} stroke={INK} strokeWidth={6} />
          <circle cx={70} cy={-426} r={14} fill={pal.skin} stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={-430} r={72} fill={pal.skin} stroke={INK} strokeWidth={7} />
          <g transform="translate(0 15)">
            <Face expr={expr} blink={blink} glasses={false} lookX={0} />
          </g>
          {/* hair variant by seed: curly / flat cap / bun */}
          {Math.abs(Math.floor(seed)) % 3 === 0 && (
            <g fill={pal.hair} stroke={INK} strokeWidth={5.5}>
              {[-52, -30, -6, 18, 42, 60].map((cx, i) => (
                <circle key={cx} cx={cx} cy={-486 + (i % 2) * 8 - Math.abs(cx) * 0.22} r={24 - Math.abs(cx) * 0.08} />
              ))}
              <circle cx={-66} cy={-452} r={17} />
              <circle cx={66} cy={-452} r={17} />
            </g>
          )}
          {Math.abs(Math.floor(seed)) % 3 === 1 && (
            <g>
              <path d="M -70 -448 Q -72 -502 0 -508 Q 72 -502 70 -448 Q 36 -472 0 -470 Q -38 -472 -70 -448 Z" fill={pal.hair} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
              <path d="M -70 -448 Q 0 -424 88 -440 Q 92 -428 78 -422 Q 0 -408 -62 -434 Z" fill={pal.hair} stroke={INK} strokeWidth={5.5} strokeLinejoin="round" />
            </g>
          )}
          {Math.abs(Math.floor(seed)) % 3 === 2 && (
            <g>
              <circle cx={0} cy={-508} r={21} fill={pal.hair} stroke={INK} strokeWidth={5.5} />
              <path d="M -72 -440 Q -76 -504 0 -510 Q 76 -504 72 -440 Q 66 -482 30 -490 Q -34 -500 -58 -478 Q -70 -466 -72 -440 Z" fill={pal.hair} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};
