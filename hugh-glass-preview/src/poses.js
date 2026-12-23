'use strict';
/* Poses — verb-by-verb pose-track library for Hugh Glass.
   PAINTED-CANVAS LOCK context: these tracks only produce numbers.
   The painted canvas panels, black circle hands, coat/head cards
   and the 3D set stay in cast.js / set.js; a track never draws,
   never touches THREE, and never reads a clock. Every function is
   frame-pure and seeded: same (t or phase, options) in, same pose
   out, so seeks, proof frames at 0.30s steps, and parallel chunk
   renders all agree frame for frame. No Math.random, no Date, no
   accumulated state anywhere in this file.

   Pose shape returned by every verb track:
     { rootY, lean, torsoTilt, headYaw, headPitch, headTilt, headX,
       armL: {x, y}, armR: {x, y}, legL: {x, y}, legR: {x, y},
       kneeL: {x, y, z}, kneeR: {x, y, z},
       squash, crawl, plant, bootTiltL, bootTiltR,
       face: { fear, gaze, mouth, blink, down, frown } }
   Coordinates are root space, matching cast.js: root sits on the
   ground at the actor's x, +x is screen right / direction of
   travel, y is height above the dirt, hand/foot targets are the
   black-circle hand centres and boot centres cast.js solves IK to.

   Mapping onto the Cast pose API (cast.js makeHugh().pose(p) and
   companions.js makeCompanion().pose(p)), applied by toCast():
     rootY        -> p.hipY (minus a squash dip, see toCast)
     lean         -> p.lean          torsoTilt -> p.torsoTilt
     headYaw      -> p.yaw, clamped to +-0.40 rad so the face is
                     front / three-quarter every frame, never a
                     back view, even crawling or knocked down
     headPitch    -> folded into p.down (0 level, 1 looking down)
     headTilt     -> p.headTilt, clamped to +-0.06 for Hugh so the
                     hero stays upright, no sideways tilt; the
                     companion clamp in companions.js is +-0.22
     headX        -> p.headX         armL/armR -> p.hands[0]/[1]
     legL/legR    -> p.feet[0]/[1]   kneeL/R   -> p.knees[0]/[1]
     crawl        -> p.crawl (0 upright .. 1 hands-and-knees)
     plant        -> p.plant (1 = hands snapped to analytic ground)
     bootTiltL/R  -> p.bootTilt[0]/[1]
     face.fear    -> p.fear    face.gaze  -> p.gaze (clamped +-1)
     face.mouth   -> p.mouth   face.blink -> p.blink
     face.down    -> p.down    face.frown -> p.frown (companions;
                     Hugh's face layer derives frown from fear)
     squash       -> no direct Cast field: toCast folds it into a
                     small hipY dip and torsoTilt so anticipation
                     compression and overshoot stretch still read
                     through the existing coat-squash shaping that
                     cast.js derives from hipY alone.
   Callers may also read fields directly and merge them into a
   hand-authored pose object; blendPose/addOffset/clampPose exist
   for exactly that layering (base verb + breathing + flinch). */
const Poses = (() => {
  /* ---------- scalar foundations (seeded, frame-pure) ---------- */
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const sign = x => (x < 0 ? -1 : 1);
  const fract = x => x - Math.floor(x);
  const wrapPhase = p => fract(p);
  const TAU = Math.PI * 2;
  function hash1(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function hashRange(n, a, b) {
    return a + hash1(n) * (b - a);
  }
  function smooth(u) {
    const c = clamp(u);
    return c * c * (3 - 2 * c);
  }
  function smoother(u) {
    const c = clamp(u);
    return c * c * c * (c * (c * 6 - 15) + 10);
  }
  /* ---------- easing library (per-segment, named) ---------- */
  const EASE = {
    linear: u => clamp(u),
    inQuad: u => clamp(u) * clamp(u),
    outQuad: u => 1 - (1 - clamp(u)) * (1 - clamp(u)),
    inOutQuad: u => (clamp(u) < 0.5
      ? 2 * clamp(u) * clamp(u)
      : 1 - Math.pow(-2 * clamp(u) + 2, 2) / 2),
    inCubic: u => Math.pow(clamp(u), 3),
    outCubic: u => 1 - Math.pow(1 - clamp(u), 3),
    inOutCubic: u => (clamp(u) < 0.5
      ? 4 * Math.pow(clamp(u), 3)
      : 1 - Math.pow(-2 * clamp(u) + 2, 3) / 2),
    inQuart: u => Math.pow(clamp(u), 4),
    outQuart: u => 1 - Math.pow(1 - clamp(u), 4),
    inSine: u => 1 - Math.cos(clamp(u) * Math.PI / 2),
    outSine: u => Math.sin(clamp(u) * Math.PI / 2),
    inOutSine: u => -(Math.cos(Math.PI * clamp(u)) - 1) / 2,
    smooth: u => smooth(u),
    smoother: u => smoother(u),
    outBack: u => {
      const c = clamp(u) - 1;
      const k = 1.70158;
      return 1 + (k + 1) * c * c * c + k * c * c;
    },
    inBack: u => {
      const c = clamp(u);
      const k = 1.70158;
      return (k + 1) * c * c * c - k * c * c;
    },
    outElastic: u => {
      const c = clamp(u);
      if (c === 0 || c === 1) return c;
      return Math.pow(2, -10 * c) *
        Math.sin((c * 10 - 0.75) * (TAU / 3)) + 1;
    },
    outBounce: u => {
      let c = clamp(u);
      const n1 = 7.5625;
      const d1 = 2.75;
      if (c < 1 / d1) return n1 * c * c;
      if (c < 2 / d1) return n1 * (c -= 1.5 / d1) * c + 0.75;
      if (c < 2.5 / d1) return n1 * (c -= 2.25 / d1) * c + 0.9375;
      return n1 * (c -= 2.625 / d1) * c + 0.984375;
    },
    snap: u => (clamp(u) < 0.72
      ? 0.12 * smooth(clamp(u) / 0.72)
      : 0.12 + 0.88 * (1 - Math.pow(1 - seg(u, 0.72, 1), 3))),
  };
  function easeNamed(name, u) {
    const fn = EASE[name] || EASE.smooth;
    return fn(u);
  }
  /* ---------- shaping helpers: anticipation / overshoot / settle.
     Each returns a multiplier or offset envelope over a normalised
     segment u in [0,1] or seconds since an event, so a verb track
     can shape any channel (rootY, lean, a hand) with the same
     acting grammar instead of re-deriving it per beat. ---------- */
  function anticipation(u, amp = 0.12, at = 0.22) {
    const c = clamp(u);
    if (c >= at) return 0;
    return -amp * Math.sin(Math.PI * c / at);
  }
  function overshoot(u, amp = 0.08, at = 0.82) {
    const c = clamp(u);
    if (c <= at) return 0;
    const v = (c - at) / (1 - at);
    return amp * Math.sin(Math.PI * v) * (1 - v * 0.55);
  }
  function shaped(u, antiAmp = 0.12, overAmp = 0.08) {
    const c = clamp(u);
    const base = smoother(c);
    const dip = anticipation(c, antiAmp) * (1 - c);
    const pop = overshoot(c, overAmp);
    return base + dip + pop;
  }
  function settleSpring(dt, freq = 9, decay = 4.2) {
    if (dt <= 0) return 0;
    return Math.sin(freq * dt) * Math.exp(-decay * dt);
  }
  function dampedStep(dt, freq = 8, decay = 3.6) {
    if (dt <= 0) return 0;
    const env = Math.exp(-decay * dt);
    return 1 - env * (Math.cos(freq * dt) +
      (decay / freq) * Math.sin(freq * dt));
  }
  function recoilImpulse(dt, amp = 1, freq = 17, decay = 5.2) {
    if (dt < 0) return 0;
    return amp * Math.sin(freq * dt) * Math.exp(-decay * dt);
  }
  function pulseWin(t, a, peak, b) {
    if (t < a || t > b) return 0;
    return t < peak ? smooth(seg(t, a, peak))
                    : 1 - smooth(seg(t, peak, b));
  }
  function holdWin(t, a, b, c, d) {
    return smooth(seg(t, a, b)) * (1 - smooth(seg(t, c, d)));
  }
  function trapezoid(u, rise = 0.25, fall = 0.75) {
    return smooth(seg(u, 0, rise)) * (1 - smooth(seg(u, fall, 1)));
  }
  function bell(u, centre = 0.5, width = 0.22) {
    const d = (clamp(u) - centre) / width;
    return Math.exp(-d * d);
  }
  function attackDecay(dt, attack = 0.06, decay = 2.8) {
    if (dt < 0) return 0;
    return smooth(seg(dt, 0, attack)) * Math.exp(-decay * dt);
  }
  /* ---------- pose factory / algebra ---------- */
  function basePose(over = {}) {
    const p = {
      rootY: 0.78, lean: 0, torsoTilt: 0,
      headYaw: 0, headPitch: 0, headTilt: 0, headX: 0,
      armL: { x: -0.44, y: 0.88 }, armR: { x: 0.44, y: 0.88 },
      legL: { x: -0.20, y: 0.05 }, legR: { x: 0.22, y: 0.05 },
      kneeL: { x: -0.22, y: 0.42, z: 0.10 },
      kneeR: { x: 0.24, y: 0.42, z: 0.10 },
      squash: 0, crawl: 0, plant: 0,
      bootTiltL: 0, bootTiltR: 0,
      face: { fear: 0.25, gaze: 0, mouth: 0.08,
              blink: 0, down: 0, frown: 0.2 },
    };
    return mergePose(p, over);
  }
  function mergePose(p, over) {
    for (const k of Object.keys(over)) {
      const v = over[k];
      if (v && typeof v === 'object' && p[k] &&
          typeof p[k] === 'object') {
        Object.assign(p[k], v);
      } else if (v !== undefined) {
        p[k] = v;
      }
    }
    return p;
  }
  function clonePose(p) {
    return {
      ...p,
      armL: { ...p.armL }, armR: { ...p.armR },
      legL: { ...p.legL }, legR: { ...p.legR },
      kneeL: { ...p.kneeL }, kneeR: { ...p.kneeR },
      face: { ...p.face },
    };
  }
  const SCALARS = ['rootY', 'lean', 'torsoTilt', 'headYaw',
    'headPitch', 'headTilt', 'headX', 'squash', 'crawl', 'plant',
    'bootTiltL', 'bootTiltR'];
  const POINTS = ['armL', 'armR', 'legL', 'legR', 'kneeL', 'kneeR'];
  const FACE_KEYS = ['fear', 'gaze', 'mouth', 'blink', 'down',
    'frown'];
  function blendPose(a, b, u) {
    const c = clamp(u);
    const out = clonePose(a);
    for (const k of SCALARS) out[k] = mix(a[k], b[k], c);
    for (const k of POINTS) {
      out[k].x = mix(a[k].x, b[k].x, c);
      out[k].y = mix(a[k].y, b[k].y, c);
      if (a[k].z !== undefined && b[k].z !== undefined) {
        out[k].z = mix(a[k].z, b[k].z, c);
      }
    }
    for (const k of FACE_KEYS) {
      out.face[k] = mix(a.face[k], b.face[k], c);
    }
    return out;
  }
  function addOffset(p, off, gain = 1) {
    const out = clonePose(p);
    for (const k of SCALARS) {
      if (off[k] !== undefined) out[k] += off[k] * gain;
    }
    for (const k of POINTS) {
      if (!off[k]) continue;
      out[k].x += (off[k].x || 0) * gain;
      out[k].y += (off[k].y || 0) * gain;
      if (off[k].z !== undefined && out[k].z !== undefined) {
        out[k].z += off[k].z * gain;
      }
    }
    if (off.face) {
      for (const k of FACE_KEYS) {
        if (off.face[k] !== undefined) {
          out.face[k] += off.face[k] * gain;
        }
      }
    }
    return out;
  }
  /* Hard acting locks, applied last by every verb track: face
     front/three-quarter (headYaw +-0.40), hero upright (headTilt
     and torsoTilt tiny), hands/feet never under the dirt, fear /
     mouth / blink inside [0,1], gaze inside [-1,1]. A track may
     ask for more; clampPose is where the lock wins. */
  function clampPose(p, opts = {}) {
    const out = clonePose(p);
    const tiltMax = opts.companion ? 0.22 : 0.06;
    out.rootY = clamp(out.rootY, 0.10, 0.92);
    out.lean = clamp(out.lean, -0.34, 0.34);
    out.torsoTilt = clamp(out.torsoTilt, -tiltMax, tiltMax);
    out.headYaw = clamp(out.headYaw, -0.40, 0.40);
    out.headPitch = clamp(out.headPitch, -0.25, 1);
    out.headTilt = clamp(out.headTilt, -tiltMax, tiltMax);
    out.headX = clamp(out.headX, -0.08, 0.08);
    out.squash = clamp(out.squash, -0.6, 1);
    out.crawl = clamp(out.crawl);
    out.plant = clamp(out.plant);
    for (const k of ['armL', 'armR']) {
      out[k].x = clamp(out[k].x, -0.72, 0.78);
      out[k].y = clamp(out[k].y, 0.045, 1.62);
    }
    for (const k of ['legL', 'legR']) {
      out[k].x = clamp(out[k].x, -0.62, 0.62);
      out[k].y = clamp(out[k].y, 0.045, 0.72);
    }
    for (const k of ['kneeL', 'kneeR']) {
      out[k].y = Math.max(out[k].y, 0.045);
    }
    out.face.fear = clamp(out.face.fear);
    out.face.gaze = clamp(out.face.gaze, -1, 1);
    out.face.mouth = clamp(out.face.mouth);
    out.face.blink = clamp(out.face.blink);
    out.face.down = clamp(out.face.down);
    out.face.frown = clamp(out.face.frown);
    return out;
  }
  function toCast(p, opts = {}) {
    const c = clampPose(p, opts);
    const dip = Math.max(0, c.squash) * 0.045 -
                Math.max(0, -c.squash) * 0.030;
    return {
      t: opts.t ?? 0,
      x: opts.x ?? 0,
      z: opts.z ?? 0,
      hipY: c.rootY - dip,
      lean: c.lean,
      torsoTilt: c.torsoTilt + clamp(c.squash, -1, 1) * 0.012,
      yaw: c.headYaw,
      headTilt: c.headTilt,
      headX: c.headX,
      hands: [[c.armL.x, c.armL.y], [c.armR.x, c.armR.y]],
      feet: [[c.legL.x, c.legL.y], [c.legR.x, c.legR.y]],
      knees: [[c.kneeL.x, c.kneeL.y, c.kneeL.z],
              [c.kneeR.x, c.kneeR.y, c.kneeR.z]],
      crawl: c.crawl,
      plant: c.plant,
      bootTilt: [c.bootTiltL, c.bootTiltR],
      fear: c.face.fear,
      gaze: c.face.gaze,
      mouth: c.face.mouth,
      blink: c.face.blink,
      down: clamp(c.face.down + Math.max(0, c.headPitch) * 0.65),
      frown: c.face.frown,
    };
  }
  /* ---------- keyframe track evaluator ----------
     A track is built with K(time, partialPose, easeName): the ease
     named on a key shapes the segment ARRIVING at that key, so a
     fall can ease-in (gravity), its seated settle ease-out-back,
     and a held pose stay linear, all inside one track. Partial
     poses inherit unspecified channels from the previous key, so
     a key only states what the verb changes at that moment. */
  function K(t, pose, ease = 'smooth') {
    return { t, pose, ease };
  }
  function makeTrack(keys, base = {}) {
    const sorted = keys.slice().sort((a, b) => a.t - b.t);
    let carry = basePose(base);
    const baked = sorted.map(k => {
      carry = mergePose(clonePose(carry), k.pose);
      return { t: k.t, ease: k.ease, pose: clonePose(carry) };
    });
    return { keys: baked,
             start: baked[0].t, end: baked[baked.length - 1].t };
  }
  function evalTrack(track, t) {
    const ks = track.keys;
    if (t <= ks[0].t) return clonePose(ks[0].pose);
    for (let i = 1; i < ks.length; i++) {
      if (t <= ks[i].t) {
        const span = ks[i].t - ks[i - 1].t;
        const raw = span > 0 ? (t - ks[i - 1].t) / span : 1;
        const u = easeNamed(ks[i].ease, raw);
        return blendPose(ks[i - 1].pose, ks[i].pose, u);
      }
    }
    return clonePose(ks[ks.length - 1].pose);
  }
  function evalTrackU(track, u) {
    return evalTrack(track, mix(track.start, track.end, clamp(u)));
  }
  function trackChannel(track, t, read) {
    return read(evalTrack(track, t));
  }
  /* Scalar keyframe helper for prop channels (rifle angle, crutch
     tip) that live beside a pose rather than inside it. */
  function scalarTrack(pairs) {
    const pts = [];
    for (let i = 0; i < pairs.length; i += 3) {
      pts.push({ t: pairs[i], v: pairs[i + 1],
                 ease: pairs[i + 2] || 'smooth' });
    }
    return t => {
      if (t <= pts[0].t) return pts[0].v;
      for (let i = 1; i < pts.length; i++) {
        if (t <= pts[i].t) {
          const raw = seg(t, pts[i - 1].t, pts[i].t);
          return mix(pts[i - 1].v, pts[i].v,
                     easeNamed(pts[i].ease, raw));
        }
      }
      return pts[pts.length - 1].v;
    };
  }

  /* ---------- micro-acting overlays ---------- */
  /* Breathing: chest rise reads through rootY/lean/squash because
     the coat card itself is rigid; shallow-and-fast when hurt or
     afraid, slow-and-deep at rest. Returns an offset for
     addOffset, never a whole pose, so it layers on any verb. */
  function breathing(t, opts = {}) {
    const rate = opts.rate ?? 1.7;
    const depth = opts.depth ?? 1;
    const phase = t * rate * TAU / 3.4 + (opts.phase ?? 0);
    const inhale = Math.sin(phase);
    const hold = Math.max(0, Math.sin(phase - 0.7)) ** 3;
    const exhale = Math.max(0, -Math.sin(phase + 0.4)) ** 2;
    return {
      rootY: (0.008 * inhale + 0.004 * hold) * depth,
      lean: 0.006 * inhale * depth,
      squash: (-0.10 * inhale + 0.06 * exhale) * depth,
      headPitch: 0.02 * exhale * depth,
      armL: { x: -0.004 * inhale * depth, y: 0.006 * inhale * depth },
      armR: { x: 0.004 * inhale * depth, y: 0.006 * inhale * depth },
      face: { mouth: 0.03 * exhale * depth },
    };
  }
  function applyBreathing(p, t, opts = {}) {
    return addOffset(p, breathing(t, opts));
  }
  /* Blink from explicit marks, matching Paint.blink's profile so
     tracks and hand-authored beats close the eyes identically. */
  function blinkAt(t, marks) {
    let b = 0;
    for (const m of marks) {
      const d = Math.abs(t - m);
      b = Math.max(b, 1 - smooth(seg(d, 0.008, 0.076)));
    }
    return clamp(b);
  }
  /* Seeded blink cycle: interval and occasional double-blink vary
     per cycle from the hash, so a long hold never blinks like a
     metronome, yet every render blinks on the same frames. Fear
     stretches the interval (staring) via opts.stare. */
  function blinkCycle(t, opts = {}) {
    const seed = opts.seed ?? 7;
    const base = opts.period ?? 3.1;
    const stare = 1 + clamp(opts.stare ?? 0) * 1.6;
    let cursor = hashRange(seed, 0.4, 1.4);
    for (let i = 0; i < 400; i++) {
      const interval = base * stare *
        hashRange(seed * 31 + i, 0.72, 1.38);
      const at = cursor + interval;
      if (t < at - 0.12) return 0;
      if (t <= at + 0.42) {
        let b = blinkAt(t, [at]);
        if (hash1(seed * 57 + i) > 0.78) {
          b = Math.max(b, blinkAt(t, [at + 0.30]));
        }
        return b;
      }
      cursor = at;
    }
    return 0;
  }
  /* Pain flinch: one impulse, whole body answers. The struck side
     guards (hand flies toward the wound, shoulder drops into the
     lean), head snaps away then creeps back, eyes squeeze, mouth
     opens on the gasp and closes into a grimace. dt = t - t0. */
  function painFlinch(dt, opts = {}) {
    const side = opts.side ?? 1;
    const amp = opts.amp ?? 1;
    if (dt < 0) return { offset: {}, face: null, amount: 0 };
    const snap = attackDecay(dt, 0.045, 3.4) * amp;
    const ring = recoilImpulse(dt, 0.55 * amp, 15, 4.6);
    const guard = holdWin(dt, 0.02, 0.16, 0.85, 1.7) * amp;
    const gasp = pulseWin(dt, 0.0, 0.14, 0.62) * amp;
    const offset = {
      rootY: -0.055 * snap + 0.018 * ring,
      lean: -side * (0.10 * snap + 0.05 * guard),
      torsoTilt: side * 0.035 * snap,
      headYaw: -side * 0.20 * snap,
      headPitch: 0.30 * snap + 0.12 * guard,
      headTilt: side * 0.04 * snap,
      squash: 0.55 * snap,
      face: {
        fear: 0.35 * snap,
        mouth: 0.55 * gasp,
        blink: 0.85 * pulseWin(dt, 0, 0.07, 0.30),
        down: 0.30 * guard,
        frown: 0.40 * guard,
      },
    };
    if (side > 0) {
      offset.armR = { x: -0.20 * guard, y: 0.34 * guard };
      offset.armL = { x: -0.10 * snap, y: -0.16 * snap };
    } else {
      offset.armL = { x: 0.20 * guard, y: 0.34 * guard };
      offset.armR = { x: 0.10 * snap, y: -0.16 * snap };
    }
    return { offset, amount: snap };
  }
  function applyFlinch(p, t, t0, opts = {}) {
    const f = painFlinch(t - t0, opts);
    return f.amount > 0 ? addOffset(p, f.offset) : p;
  }
  /* Fear tremble: incommensurate seeded sines so the shake never
     loops visibly; hands tremble more than the root, head least,
     which keeps the face readable while the body betrays him. */
  function fearTremble(t, opts = {}) {
    const amp = clamp(opts.amp ?? 1);
    const seed = opts.seed ?? 13;
    const p1 = hashRange(seed, 0, TAU);
    const p2 = hashRange(seed + 5, 0, TAU);
    const p3 = hashRange(seed + 11, 0, TAU);
    const body = Math.sin(t * 27.3 + p1) * 0.55 +
                 Math.sin(t * 41.7 + p2) * 0.30 +
                 Math.sin(t * 13.9 + p3) * 0.35;
    const hand = Math.sin(t * 33.1 + p2) * 0.6 +
                 Math.sin(t * 47.3 + p1) * 0.4;
    const a = 0.006 * amp;
    return {
      rootY: body * a * 0.5,
      lean: body * a * 0.9,
      headTilt: Math.sin(t * 19.7 + p3) * a * 1.4,
      headX: body * a * 0.6,
      armL: { x: hand * a * 1.6, y: body * a * 1.2 },
      armR: { x: -hand * a * 1.6, y: -body * a * 1.2 },
      face: { mouth: 0.05 * amp * (0.5 + 0.5 * body) },
    };
  }
  /* Head tracking with a hard clamp: the eyes lead (gaze reaches
     the target first), the head follows partway and stops at the
     three-quarter limit, pitch folds into down. A deadzone keeps
     tiny target wobble from making the head swim; lag is an
     analytic critically-damped step from opts.since, so it is
     still a pure function of t. */
  function headTracking(t, targetYaw, targetPitch, opts = {}) {
    const yawLimit = Math.min(opts.yawLimit ?? 0.40, 0.40);
    const dead = opts.deadzone ?? 0.035;
    const since = opts.since ?? 0;
    const lag = dampedStep(Math.max(0, t - since),
                           opts.freq ?? 7.5, opts.decay ?? 4.4);
    const rawYaw = Math.abs(targetYaw) < dead ? 0 : targetYaw;
    const headYaw = clamp(rawYaw * 0.62, -yawLimit, yawLimit) * lag;
    const eyeYaw = clamp(rawYaw * 1.25, -1, 1) *
      dampedStep(Math.max(0, t - since), 16, 9);
    const pitch = clamp(targetPitch, -0.25, 1);
    const headPitch = pitch * 0.72 * lag;
    const overshootYaw = recoilImpulse(t - since, 0.03, 11, 5) *
      sign(rawYaw || 1);
    return {
      headYaw: clamp(headYaw + overshootYaw, -0.40, 0.40),
      headPitch,
      headX: clamp(headYaw * 0.14, -0.08, 0.08),
      face: {
        gaze: eyeYaw,
        down: clamp(Math.max(0, pitch) * 0.8 * lag),
      },
    };
  }
  /* Seeded gaze saccades: the eyes jump between anchor points and
     dwell, instead of gliding. Anchors are derived from the seed
     and the dwell index; opts.anchors overrides with story beats
     ([time, gaze, down] rows read through easing logic, not data
     dumped into the pose). */
  function gazeSaccade(t, opts = {}) {
    const seed = opts.seed ?? 23;
    if (opts.anchors) {
      const rows = opts.anchors;
      let gaze = rows[0][1];
      let down = rows[0][2] || 0;
      for (let i = 1; i < rows.length; i++) {
        const jump = smooth(seg(t, rows[i][0], rows[i][0] + 0.09));
        gaze = mix(gaze, rows[i][1], jump);
        down = mix(down, rows[i][2] || 0, jump);
      }
      return { face: { gaze: clamp(gaze, -1, 1), down: clamp(down) } };
    }
    const dwell = opts.dwell ?? 0.85;
    const idx = Math.floor(t / dwell);
    const local = fract(t / dwell);
    const from = hashRange(seed + idx * 3, -0.85, 0.85);
    const to = hashRange(seed + (idx + 1) * 3, -0.85, 0.85);
    const jump = smooth(seg(local, 0.82, 0.94));
    const micro = Math.sin(t * 9.1 + seed) * 0.018;
    return {
      face: {
        gaze: clamp(mix(from, to, jump) + micro, -1, 1),
        down: clamp(hashRange(seed + idx * 7, 0, 0.45) *
          (1 - jump) + hashRange(seed + (idx + 1) * 7, 0, 0.45) * jump),
      },
    };
  }

  /* ---------- locomotion: walk ---------- */
  /* Sideways walk, face front: feet stride along x with lift arcs,
     arms counter-swing, root bobs twice per cycle, a small lean
     into travel. phase is in cycles; opts.amp scales the stride
     for creeping (amp 0.4) versus hurrying (amp 1.25). */
  function walkCycle(phase, opts = {}) {
    const amp = opts.amp ?? 1;
    const dir = opts.dir ?? 1;
    const a = wrapPhase(phase) * TAU;
    const s = Math.sin(a);
    const c = Math.cos(a);
    const liftL = Math.max(0, c) ** 1.4;
    const liftR = Math.max(0, -c) ** 1.4;
    const bob = Math.abs(Math.sin(a)) * 0.035 * amp;
    const sway = Math.sin(a * 2) * 0.008 * amp;
    return clampPose(basePose({
      rootY: (opts.rootY ?? 0.78) + bob - 0.012 * amp,
      lean: dir * 0.045 * amp + sway,
      torsoTilt: Math.sin(a) * 0.018 * amp,
      headYaw: dir * 0.10,
      headTilt: Math.sin(a + 0.6) * 0.016,
      armL: { x: -0.44 + dir * 0.17 * s * amp,
              y: 0.88 + 0.05 * Math.abs(c) * amp },
      armR: { x: 0.44 - dir * 0.17 * s * amp,
              y: 0.88 + 0.05 * Math.abs(s) * amp },
      legL: { x: -0.18 + dir * 0.27 * s * amp,
              y: 0.05 + 0.16 * liftL * amp },
      legR: { x: 0.18 - dir * 0.27 * s * amp,
              y: 0.05 + 0.16 * liftR * amp },
      kneeL: { x: -0.20 + dir * 0.30 * s * amp,
               y: 0.40 + 0.10 * liftL * amp, z: 0.12 },
      kneeR: { x: 0.22 - dir * 0.30 * s * amp,
               y: 0.40 + 0.10 * liftR * amp, z: 0.12 },
      squash: -0.12 * Math.abs(Math.sin(a)) * amp,
      bootTiltL: -0.25 * liftL * amp,
      bootTiltR: -0.25 * liftR * amp,
      face: { fear: opts.fear ?? 0.18, gaze: dir * 0.45,
              mouth: 0.05, blink: 0, down: 0.08, frown: 0.15 },
    }));
  }

  /* ---------- struggle up: seated -> standing ----------
     The verb the attack and alone beats repeat. Anticipation:
     he rocks back, plants both hands, dips. Push: hips drive up
     through the crouch with arms pressing down beside him, head
     down with effort. Overshoot: hips pop a touch high, arms
     fling wide for balance. Settle: spring wobble into standing,
     fear still on the face. u is normalised 0..1. */
  const STRUGGLE_TRACK = makeTrack([
    K(0.00, { rootY: 0.20, lean: -0.05, plant: 1, crawl: 0,
      armL: { x: -0.50, y: 0.10 }, armR: { x: 0.50, y: 0.10 },
      legL: { x: -0.40, y: 0.06 }, legR: { x: 0.37, y: 0.15 },
      headPitch: 0.35,
      face: { fear: 0.85, gaze: 0.55, mouth: 0.55, down: 0.4,
              frown: 0.7 } }, 'linear'),
    K(0.14, { rootY: 0.175, lean: -0.10, squash: 0.5,
      armL: { x: -0.52, y: 0.10 }, armR: { x: 0.52, y: 0.10 },
      headPitch: 0.5,
      face: { mouth: 0.7, down: 0.55 } }, 'inOutQuad'),
    K(0.30, { rootY: 0.34, lean: 0.06, squash: 0.25,
      armL: { x: -0.50, y: 0.10 }, armR: { x: 0.50, y: 0.10 },
      legL: { x: -0.34, y: 0.05 }, legR: { x: 0.30, y: 0.10 },
      headPitch: 0.55,
      face: { mouth: 0.8, down: 0.6 } }, 'outQuad'),
    K(0.48, { rootY: 0.52, lean: 0.10, squash: 0.1, plant: 0.55,
      armL: { x: -0.52, y: 0.34 }, armR: { x: 0.52, y: 0.34 },
      legL: { x: -0.28, y: 0.05 }, legR: { x: 0.26, y: 0.08 },
      headPitch: 0.45,
      face: { mouth: 0.75, down: 0.5 } }, 'inOutCubic'),
    K(0.66, { rootY: 0.72, lean: 0.04, squash: -0.15, plant: 0,
      armL: { x: -0.56, y: 0.78 }, armR: { x: 0.56, y: 0.78 },
      legL: { x: -0.24, y: 0.05 }, legR: { x: 0.24, y: 0.05 },
      headPitch: 0.2,
      face: { mouth: 0.6, down: 0.25 } }, 'outCubic'),
    K(0.78, { rootY: 0.825, lean: -0.02, squash: -0.35,
      armL: { x: -0.58, y: 1.02 }, armR: { x: 0.58, y: 1.02 },
      headPitch: -0.05,
      face: { mouth: 0.5, down: 0.05 } }, 'outBack'),
    K(0.90, { rootY: 0.775, lean: 0.015, squash: 0.12,
      armL: { x: -0.50, y: 0.92 }, armR: { x: 0.50, y: 0.92 },
      headPitch: 0.08,
      face: { mouth: 0.42, down: 0.12 } }, 'inOutSine'),
    K(1.00, { rootY: 0.78, lean: 0, squash: 0,
      armL: { x: -0.46, y: 0.90 }, armR: { x: 0.46, y: 0.90 },
      headPitch: 0.05,
      face: { fear: 0.8, mouth: 0.38, down: 0.1 } }, 'outSine'),
  ]);
  function struggleUp(u, opts = {}) {
    const c = clamp(u);
    let p = evalTrackU(STRUGGLE_TRACK, c);
    const effort = bell(c, 0.42, 0.24);
    const wobble = settleSpring((c - 0.78) * 2.4, 13, 3.2) *
      clamp(seg(c, 0.78, 0.86));
    p = addOffset(p, {
      lean: wobble * 0.035,
      rootY: wobble * 0.012,
      armL: { x: -Math.abs(wobble) * 0.05, y: wobble * 0.04 },
      armR: { x: Math.abs(wobble) * 0.05, y: -wobble * 0.04 },
      face: { mouth: 0.12 * effort },
    });
    if (opts.t !== undefined) {
      p = applyBreathing(p, opts.t,
        { rate: 2.6, depth: 0.7 + effort });
      p.face.blink = Math.max(p.face.blink,
        blinkCycle(opts.t, { seed: 41, stare: 0.5 }));
    }
    return clampPose(p, opts);
  }

  /* ---------- knockdown: hit, fall, seated recovery ----------
     t0 is the contact frame (bite/claw). Before it he braces with
     hands thrown up; the fall itself eases IN (gravity, no float),
     hips land seated with a squash bounce, hands plant beside the
     hips, one boot kicks up and drops, then shallow-breathing
     recovery with fear pinned high. opts.fromRootY lets a second
     knockdown start from the half-risen crouch. */
  function knockdown(t, t0, opts = {}) {
    const dt = t - t0;
    const fromY = opts.fromRootY ?? 0.80;
    const dir = opts.dir ?? -1;
    const track = makeTrack([
      K(-0.30, { rootY: fromY, lean: -dir * 0.03,
        armL: { x: -0.42, y: 1.05 }, armR: { x: 0.42, y: 1.05 },
        legL: { x: -0.26, y: 0.05 }, legR: { x: 0.24, y: 0.05 },
        face: { fear: 0.9, gaze: -dir * 0.9, mouth: 0.6,
                down: 0.05, frown: 0.8 } }, 'linear'),
      K(-0.06, { rootY: fromY + 0.03, lean: dir * 0.05,
        squash: -0.2,
        armL: { x: -0.50, y: 1.42 }, armR: { x: 0.48, y: 1.38 },
        face: { fear: 1, mouth: 0.9 } }, 'outQuad'),
      K(0.00, { rootY: fromY + 0.02, lean: dir * 0.09,
        armL: { x: -0.52, y: 1.46 }, armR: { x: 0.50, y: 1.42 },
        face: { mouth: 1 } }, 'linear'),
      K(0.16, { rootY: mix(fromY, 0.20, 0.55), lean: dir * 0.13,
        squash: 0.2,
        armL: { x: -0.56, y: 0.95 }, armR: { x: 0.56, y: 0.92 },
        legL: { x: -0.34, y: 0.14 }, legR: { x: 0.34, y: 0.06 },
        face: { mouth: 0.95 } }, 'inQuad'),
      K(0.30, { rootY: 0.185, lean: dir * 0.06, squash: 0.85,
        plant: 1,
        armL: { x: -0.52, y: 0.10 }, armR: { x: 0.52, y: 0.10 },
        legL: { x: -0.42, y: 0.06 }, legR: { x: 0.38, y: 0.30 },
        bootTiltR: 0.8,
        face: { mouth: 0.85, down: 0.2 } }, 'inCubic'),
      K(0.46, { rootY: 0.235, lean: dir * 0.03, squash: 0.3,
        legR: { x: 0.37, y: 0.20 }, bootTiltR: 0.55,
        face: { mouth: 0.7 } }, 'outQuad'),
      K(0.66, { rootY: 0.20, lean: dir * 0.04, squash: 0.45,
        legR: { x: 0.37, y: 0.15 }, bootTiltR: 0.45,
        face: { mouth: 0.62, down: 0.3 } }, 'inOutSine'),
      K(1.40, { rootY: 0.20, lean: dir * 0.035, squash: 0.4,
        headPitch: 0.18,
        face: { fear: 0.95, mouth: 0.5, down: 0.35 } }, 'smooth'),
    ]);
    let p = evalTrack(track, dt);
    const ring = recoilImpulse(dt - 0.30, 1, 14, 4.8);
    p = addOffset(p, {
      rootY: ring * 0.014,
      lean: dir * ring * 0.03,
      headTilt: ring * 0.025,
    });
    if (dt > 0.66) {
      p = applyBreathing(p, t, { rate: 3.0, depth: 0.55 });
      p = addOffset(p, fearTremble(t, { amp: 0.8, seed: 19 }));
    }
    p.face.blink = Math.max(p.face.blink,
      blinkAt(t, [t0 + 0.04]) * 0.9,
      blinkCycle(t, { seed: 53, stare: 0.8 }));
    return clampPose(p, opts);
  }

  /* ---------- crawl cycle: hands-and-knees, drag leg ----------
     Face front/three-quarter even prone: cast.js crawl mode
     pitches the coat near-horizontal and carries the head forward
     over the planting hands, and this track keeps headYaw inside
     the clamp while the gaze stays up toward travel. The good
     (left) knee plants under the hip and drives; the broken
     (right) leg drags straight behind on the near side, boot
     toe-down, with a small catch-and-release hitch each cycle.
     Hands alternate reach -> plant (plant=1 snaps to analytic
     ground in cast.js) -> push-back; rootY surges on each push.
     phase is in cycles; opts.speed only scales tremble/breath. */
  function crawlCycle(phase, opts = {}) {
    const a = wrapPhase(phase) * TAU;
    const reachL = Math.sin(a);
    const reachR = Math.sin(a + Math.PI);
    const plantL = Math.max(0, Math.cos(a + 0.5));
    const plantR = Math.max(0, Math.cos(a + Math.PI + 0.5));
    const liftL = Math.max(0, Math.sin(a - 1.1)) ** 1.5;
    const liftR = Math.max(0, Math.sin(a + Math.PI - 1.1)) ** 1.5;
    const drive = Math.max(0, Math.sin(a + 2.2)) ** 2;
    const hitch = Math.max(0, Math.sin(a * 2 + 0.8)) ** 6;
    const surge = 0.018 * drive - 0.010 * hitch;
    const roll = Math.sin(a) * 0.030;
    const p = basePose({
      rootY: 0.30 + surge + 0.012 * Math.abs(Math.cos(a)),
      lean: 0.16 + 0.03 * drive,
      torsoTilt: roll * 0.5,
      headYaw: 0.22 + Math.sin(a * 0.5) * 0.08,
      headPitch: 0.10 + 0.10 * hitch,
      headTilt: roll,
      headX: 0.04,
      crawl: 1,
      plant: clamp(Math.max(plantL, plantR) * 1.15),
      armL: { x: 0.34 + 0.30 * reachL,
              y: 0.10 + 0.20 * liftL },
      armR: { x: 0.40 + 0.30 * reachR,
              y: 0.10 + 0.20 * liftR },
      legL: { x: -0.42 + 0.16 * Math.sin(a + Math.PI),
              y: 0.06 + 0.05 * Math.max(0, Math.cos(a)) },
      legR: { x: -0.58 - 0.05 * hitch,
              y: 0.055 + 0.02 * Math.max(0, Math.sin(a + 1.4)) },
      kneeL: { x: -0.02 + 0.20 * Math.sin(a + Math.PI * 0.85),
               y: 0.075 + 0.09 * Math.max(0, Math.cos(a + 2.4)),
               z: 0.02 },
      kneeR: { x: -0.30 - 0.06 * hitch,
               y: 0.06 + 0.015 * Math.sin(a * 2),
               z: 0.20 },
      squash: 0.18 + 0.20 * drive,
      bootTiltL: 0.35,
      bootTiltR: 0.85 + 0.20 * hitch,
      face: { fear: opts.fear ?? 0.62, gaze: 0.75,
              mouth: 0.34 + 0.22 * drive + 0.18 * hitch,
              blink: 0, down: 0.22 + 0.18 * hitch, frown: 0.55 },
    });
    let out = p;
    if (opts.t !== undefined) {
      out = applyBreathing(out, opts.t, { rate: 3.2, depth: 0.8 });
      out.face.blink = blinkCycle(opts.t, { seed: 61, stare: 0.3 });
    }
    return clampPose(out, opts);
  }
  /* Seated-to-crawl transition helper: blendPose alone would drag
     the hands through the torso, so the hands arc up and forward
     on a sine lift while crawl amount and rootY cross over. */
  function crawlEnter(u, opts = {}) {
    const c = clamp(u);
    const seated = basePose({
      rootY: 0.20, plant: 1,
      armL: { x: -0.50, y: 0.10 }, armR: { x: 0.50, y: 0.10 },
      legL: { x: -0.40, y: 0.06 }, legR: { x: 0.37, y: 0.15 },
      face: { fear: 0.7, gaze: 0.6, mouth: 0.45, down: 0.3,
              frown: 0.6 },
    });
    const prone = crawlCycle(opts.phase ?? 0.12, opts);
    const arc = Math.sin(Math.PI * c);
    let p = blendPose(seated, prone, smoother(c));
    p = addOffset(p, {
      rootY: arc * 0.05,
      armL: { x: arc * 0.10, y: arc * 0.22 },
      armR: { x: arc * 0.10, y: arc * 0.22 },
      headPitch: -arc * 0.12,
    });
    p.crawl = smooth(seg(c, 0.25, 0.9));
    return clampPose(p, opts);
  }

  /* ---------- limp cycle with crutch ----------
     Crutch under the left arm (opts.crutchSide flips it): the
     crutch and the broken right leg swing together, weight dumps
     onto the crutch with a deep rootY dip and lean toward it,
     then the good left leg steps through tall. The broken leg
     stays near-straight (splinted), toe dragging at swing start.
     Returns the pose plus a crutch channel {topX, topY, tipX,
     tipY, angle} in root space so the prop panel can be placed
     grip-to-ground with contact, never floating. */
  function limpCycle(phase, opts = {}) {
    const side = opts.crutchSide ?? -1;
    const a = wrapPhase(phase) * TAU;
    const swing = Math.sin(a);
    const support = Math.max(0, Math.cos(a - 0.4)) ** 1.6;
    const goodStep = Math.max(0, Math.cos(a + Math.PI)) ** 1.4;
    const dip = 0.055 * support;
    const rise = 0.030 * goodStep;
    const dragToe = Math.max(0, Math.sin(a + 2.6)) ** 3;
    const rootY = 0.76 - dip + rise;
    const crutchHand = {
      x: side * 0.46 + 0.10 * swing,
      y: rootY + 0.06 - 0.03 * support,
    };
    const crutchTip = {
      x: side * 0.52 + 0.34 * swing,
      y: 0.045 + 0.10 * Math.max(0, -Math.cos(a)) ** 1.5,
    };
    const goodHand = {
      x: -side * (0.44 - 0.13 * swing),
      y: rootY + 0.12 + 0.04 * goodStep,
    };
    const p = basePose({
      rootY,
      lean: side * (0.05 + 0.075 * support) + 0.02 * swing,
      torsoTilt: side * 0.03 * support,
      headYaw: 0.16,
      headPitch: 0.16 + 0.14 * support,
      headTilt: side * 0.03 * support,
      armL: side < 0 ? crutchHand : goodHand,
      armR: side < 0 ? goodHand : crutchHand,
      legL: side < 0
        ? { x: -0.18 - 0.26 * swing, y: 0.05 + 0.15 * goodStep }
        : { x: -0.20 + 0.30 * swing, y: 0.05 + 0.03 * dragToe },
      legR: side < 0
        ? { x: 0.20 + 0.30 * swing, y: 0.05 + 0.03 * dragToe }
        : { x: 0.18 - 0.26 * swing, y: 0.05 + 0.15 * goodStep },
      kneeL: { x: -0.20 - 0.24 * swing * (side < 0 ? 1 : -1),
               y: 0.40 + 0.08 * goodStep, z: 0.12 },
      kneeR: { x: 0.22 + 0.26 * swing * (side < 0 ? 1 : -1),
               y: 0.38 + 0.02 * dragToe, z: 0.12 },
      squash: 0.35 * support - 0.15 * goodStep,
      bootTiltL: side < 0 ? -0.2 * goodStep : 0.5 * dragToe,
      bootTiltR: side < 0 ? 0.5 * dragToe : -0.2 * goodStep,
      face: { fear: opts.fear ?? 0.42, gaze: 0.55,
              mouth: 0.22 + 0.30 * support, blink: 0,
              down: 0.28 + 0.25 * support, frown: 0.5 },
    });
    let out = clampPose(p, opts);
    if (opts.t !== undefined) {
      out = applyBreathing(out, opts.t, { rate: 2.8, depth: 0.9 });
      out.face.blink = blinkCycle(opts.t, { seed: 67 });
      out = clampPose(out, opts);
    }
    out.crutch = {
      topX: crutchHand.x - side * 0.03,
      topY: crutchHand.y + 0.16,
      gripX: crutchHand.x,
      gripY: crutchHand.y,
      tipX: crutchTip.x,
      tipY: crutchTip.y,
      angle: Math.atan2(crutchTip.x - crutchHand.x,
                        crutchHand.y - crutchTip.y),
      planted: support,
    };
    return out;
  }

  /* ---------- splint tying: hands loop the shin ----------
     Seated, broken right leg extended toward camera-right. Both
     black-circle hands circle the shin in opposite phase (wrap
     over, pass under), each loop ends with a pull-tight tug that
     rocks the torso; the final segment ties off with two short
     opposed tugs and a pat. Hand paths are true ellipses around
     the leg line so the wrap reads at reel size, and the hands
     never cross the face. u covers opts.loops wraps + tie-off. */
  function splintTying(u, opts = {}) {
    const c = clamp(u);
    const loops = opts.loops ?? 3;
    const wrapU = clamp(c / 0.82);
    const tieU = seg(c, 0.82, 1);
    const angle = wrapU * loops * TAU;
    const shinX = 0.34;
    const shinY = 0.20;
    const orbitX = 0.17;
    const orbitY = 0.15;
    const tug = Math.max(0, Math.sin(angle - 0.6)) ** 8;
    const tieTug = Math.sin(tieU * Math.PI * 4) *
      (1 - tieU) * clamp(seg(tieU, 0, 0.15));
    const reach = holdWin(c, 0.0, 0.10, 0.90, 1.0);
    const handR = {
      x: mix(0.50, shinX + Math.cos(angle) * orbitX, reach) +
         tug * 0.05 + tieTug * 0.07,
      y: mix(0.10, shinY + Math.sin(angle) * orbitY + 0.10, reach) +
         tug * 0.03,
    };
    const handL = {
      x: mix(-0.50, shinX + Math.cos(angle + Math.PI) * orbitX,
             reach) - tug * 0.04 - tieTug * 0.07,
      y: mix(0.10, shinY + Math.sin(angle + Math.PI) * orbitY + 0.10,
             reach) + tug * 0.02,
    };
    const pat = bell(c, 0.97, 0.025);
    const p = basePose({
      rootY: 0.20 + 0.012 * tug,
      lean: 0.10 * reach + 0.03 * tug,
      headYaw: 0.28,
      headPitch: 0.62 * reach,
      headTilt: 0.02 * Math.sin(angle),
      plant: 1 - reach,
      armL: handL,
      armR: { x: handR.x, y: handR.y - pat * 0.05 },
      legL: { x: -0.40, y: 0.06 },
      legR: { x: 0.42, y: 0.10 },
      kneeL: { x: -0.28, y: 0.08, z: 0.30 },
      kneeR: { x: 0.26, y: 0.09, z: 0.28 },
      squash: 0.4 + 0.15 * tug,
      bootTiltR: 0.45,
      face: { fear: 0.45, gaze: 0.65,
              mouth: 0.30 + 0.25 * tug + 0.15 * Math.abs(tieTug),
              blink: 0, down: 0.72 * reach, frown: 0.55 },
    });
    let out = p;
    if (opts.t !== undefined) {
      out.face.blink = blinkCycle(opts.t, { seed: 71 });
    }
    return clampPose(out, opts);
  }

  /* ---------- berry pick and eat ----------
     One full verb: spot (gaze locks, anticipation crouch), reach
     to the bush at opts.bush, pinch with a small wrist roll,
     carry to the mouth without the hand ever covering the eyes,
     bite, chew with jaw/head bob, swallow dip, hand drops ready
     for the next pick. The left hand braces on the ground while
     seated/crawling (opts.seated) or hangs while standing. */
  const BERRY_TRACK = makeTrack([
    K(0.00, { rootY: 0.34, lean: 0.05, crawl: 0.55, plant: 0.7,
      armL: { x: 0.10, y: 0.10 }, armR: { x: 0.42, y: 0.30 },
      legL: { x: -0.42, y: 0.06 }, legR: { x: -0.56, y: 0.06 },
      headYaw: 0.30, headPitch: 0.15,
      face: { fear: 0.4, gaze: 0.85, mouth: 0.25, down: 0.2,
              frown: 0.4 } }, 'linear'),
    K(0.16, { rootY: 0.315, lean: 0.10, squash: 0.3,
      armR: { x: 0.50, y: 0.42 },
      face: { gaze: 0.95, mouth: 0.18 } }, 'inOutQuad'),
    K(0.34, { rootY: 0.36, lean: 0.16, squash: -0.1,
      armR: { x: 0.66, y: 0.58 }, headPitch: 0.05,
      face: { mouth: 0.22, down: 0.1 } }, 'outCubic'),
    K(0.44, { armR: { x: 0.64, y: 0.54 }, lean: 0.14,
      face: { mouth: 0.3 } }, 'inOutSine'),
    K(0.58, { rootY: 0.35, lean: 0.08,
      armR: { x: 0.44, y: 0.72 }, headPitch: 0.12,
      face: { gaze: 0.5, mouth: 0.45, down: 0.25 } }, 'inOutCubic'),
    K(0.68, { armR: { x: 0.24, y: 0.78 }, lean: 0.04,
      headPitch: 0.22,
      face: { gaze: 0.25, mouth: 0.72, down: 0.35 } }, 'outQuad'),
    K(0.76, { armR: { x: 0.30, y: 0.62 },
      face: { mouth: 0.35 } }, 'inOutSine'),
    K(0.90, { armR: { x: 0.42, y: 0.38 }, lean: 0.06,
      face: { gaze: 0.7, mouth: 0.28, down: 0.2 } }, 'smooth'),
    K(1.00, { rootY: 0.34, lean: 0.05,
      armR: { x: 0.44, y: 0.32 },
      face: { mouth: 0.22, down: 0.2 } }, 'outSine'),
  ]);
  function berryPickEat(u, opts = {}) {
    const c = clamp(u);
    let p = evalTrackU(BERRY_TRACK, c);
    const pinch = bell(c, 0.44, 0.045);
    const chewWin = holdWin(c, 0.70, 0.78, 0.90, 1.0);
    const chew = Math.sin(c * TAU * 7) * chewWin;
    const swallow = bell(c, 0.93, 0.03);
    p = addOffset(p, {
      rootY: chew * 0.006 - swallow * 0.010,
      headPitch: chew * 0.05 + swallow * 0.08,
      headTilt: chew * 0.02,
      armR: { x: pinch * 0.02, y: pinch * -0.025 },
      face: { mouth: Math.abs(chew) * 0.30 - swallow * 0.10 },
    });
    if (opts.bush) {
      const reachWin = bell(c, 0.39, 0.13);
      p.armR.x = mix(p.armR.x, opts.bush.x, reachWin * 0.85);
      p.armR.y = mix(p.armR.y, opts.bush.y, reachWin * 0.85);
    }
    if (opts.seated) {
      p.crawl = 0;
      p.rootY = 0.22 + (p.rootY - 0.34) * 0.6;
      p.armL = { x: -0.50, y: 0.10 };
      p.legL = { x: -0.40, y: 0.06 };
      p.legR = { x: 0.37, y: 0.12 };
      p.armR.y = Math.max(0.30, p.armR.y - 0.14);
    }
    if (opts.t !== undefined) {
      p.face.blink = Math.max(blinkCycle(opts.t, { seed: 73 }),
        bell(c, 0.72, 0.03) * 0.7);
    }
    return clampPose(p, opts);
  }

  /* ---------- meat tear and eat ----------
     Both hands grip the haunch at chest height, elbows out; the
     tear is a counter-lean with arms splitting apart in two
     heaves (the second breaks it free with overshoot), then the
     right hand carries the strip to the mouth, head shakes the
     bite loose, hard chewing, left hand keeps the rest of the
     meat low and clear of the face. */
  const MEAT_TRACK = makeTrack([
    K(0.00, { rootY: 0.22, lean: 0.04, plant: 0,
      armL: { x: -0.16, y: 0.52 }, armR: { x: 0.20, y: 0.54 },
      legL: { x: -0.40, y: 0.06 }, legR: { x: 0.37, y: 0.12 },
      headYaw: 0.18, headPitch: 0.35,
      face: { fear: 0.38, gaze: 0.4, mouth: 0.3, down: 0.5,
              frown: 0.45 } }, 'linear'),
    K(0.18, { lean: 0.10, squash: 0.3,
      armL: { x: -0.22, y: 0.50 }, armR: { x: 0.26, y: 0.52 },
      face: { mouth: 0.42, frown: 0.6 } }, 'inOutQuad'),
    K(0.34, { lean: -0.06, rootY: 0.24, squash: -0.1,
      armL: { x: -0.44, y: 0.58 }, armR: { x: 0.48, y: 0.60 },
      headPitch: 0.25,
      face: { mouth: 0.6 } }, 'outCubic'),
    K(0.46, { lean: 0.08, squash: 0.35,
      armL: { x: -0.24, y: 0.50 }, armR: { x: 0.28, y: 0.52 },
      face: { mouth: 0.5 } }, 'inOutSine'),
    K(0.60, { lean: -0.10, rootY: 0.255, squash: -0.25,
      armL: { x: -0.52, y: 0.62 }, armR: { x: 0.56, y: 0.66 },
      headPitch: 0.12,
      face: { mouth: 0.78, down: 0.25 } }, 'outBack'),
    K(0.74, { lean: 0.02,
      armL: { x: -0.38, y: 0.40 }, armR: { x: 0.26, y: 0.80 },
      headPitch: 0.28,
      face: { gaze: 0.2, mouth: 0.85, down: 0.4 } }, 'inOutCubic'),
    K(0.84, { armR: { x: 0.34, y: 0.66 },
      face: { mouth: 0.45 } }, 'inOutSine'),
    K(1.00, { lean: 0.04,
      armL: { x: -0.34, y: 0.38 }, armR: { x: 0.40, y: 0.48 },
      face: { gaze: 0.45, mouth: 0.32, down: 0.35 } }, 'smooth'),
  ]);
  function meatTearEat(u, opts = {}) {
    const c = clamp(u);
    let p = evalTrackU(MEAT_TRACK, c);
    const heave = bell(c, 0.34, 0.07) + bell(c, 0.60, 0.07);
    const shakeWin = holdWin(c, 0.72, 0.78, 0.84, 0.90);
    const shake = Math.sin(c * TAU * 16) * shakeWin;
    const chewWin = holdWin(c, 0.82, 0.88, 0.96, 1.0);
    const chew = Math.sin(c * TAU * 9 + 1.2) * chewWin;
    p = addOffset(p, {
      rootY: heave * 0.010 + chew * 0.007,
      headYaw: shake * 0.10,
      headTilt: shake * 0.03 + chew * 0.02,
      headPitch: chew * 0.06,
      armL: { x: -heave * 0.02, y: heave * 0.015 },
      armR: { x: heave * 0.02 + shake * 0.03, y: heave * 0.015 },
      face: { mouth: Math.abs(chew) * 0.34 },
    });
    if (opts.t !== undefined) {
      p.face.blink = Math.max(blinkCycle(opts.t, { seed: 79 }),
        bell(c, 0.60, 0.025) * 0.8);
    }
    return clampPose(p, opts);
  }

  /* ---------- raft lashing / knot hands ----------
     Kneeling beside the logs (rootY mid, one knee down in the
     knee channels), hands wrap the rope around the log pair:
     right hand carries over the top, left hand meets it under
     the far side, both pull through with a torso rock, then a
     knot segment of two opposed tugs and a test shake. The hand
     orbit is an ellipse centred on the lashing point so the
     wrap circle reads; opts.lash moves that centre to the prop. */
  function raftLash(u, opts = {}) {
    const c = clamp(u);
    const wraps = opts.wraps ?? 3;
    const wrapU = clamp(c / 0.78);
    const knotU = seg(c, 0.78, 1);
    const angle = wrapU * wraps * TAU + 0.6;
    const cx = opts.lash?.x ?? 0.30;
    const cy = opts.lash?.y ?? 0.34;
    const pull = Math.max(0, Math.sin(angle - 1.9)) ** 6;
    const knotTug = Math.sin(knotU * Math.PI * 4) *
      (1 - knotU) * clamp(seg(knotU, 0, 0.18));
    const testShake = bell(c, 0.965, 0.02) *
      Math.sin(c * TAU * 22);
    const handR = {
      x: cx + Math.cos(angle) * 0.20 + pull * 0.07 +
         knotTug * 0.08 + testShake * 0.02,
      y: cy + Math.sin(angle) * 0.17 + 0.06 + pull * 0.02,
    };
    const handL = {
      x: cx + Math.cos(angle + Math.PI * 0.92) * 0.19 -
         pull * 0.05 - knotTug * 0.08,
      y: cy + Math.sin(angle + Math.PI * 0.92) * 0.16 + 0.06,
    };
    const p = basePose({
      rootY: 0.46 + 0.018 * pull - 0.010 * Math.abs(knotTug),
      lean: 0.14 + 0.05 * pull,
      torsoTilt: 0.02 * Math.sin(angle),
      headYaw: 0.30,
      headPitch: 0.48,
      headTilt: 0.015 * Math.sin(angle + 1),
      armL: handL,
      armR: handR,
      legL: { x: -0.34, y: 0.05 },
      legR: { x: 0.30, y: 0.05 },
      kneeL: { x: -0.16, y: 0.07, z: 0.24 },
      kneeR: { x: 0.18, y: 0.30, z: 0.14 },
      squash: 0.25 + 0.25 * pull,
      bootTiltL: 0.55,
      face: { fear: 0.30, gaze: 0.62,
              mouth: 0.24 + 0.22 * pull +
                0.18 * Math.abs(knotTug),
              blink: 0, down: 0.62, frown: 0.42 },
    });
    let out = p;
    if (opts.t !== undefined) {
      out = applyBreathing(out, opts.t, { rate: 2.2, depth: 0.8 });
      out.face.blink = blinkCycle(opts.t, { seed: 83 });
    }
    return clampPose(out, opts);
  }

  /* ---------- paddle stroke ----------
     Seated on the raft, stroke on opts.side: catch (blade plants
     forward, torso wound toward the stroke side), pull (arms
     sweep back, lean unwinds, rootY dips with the effort),
     exit (blade lifts with a drip shake), recovery (hands swing
     forward low). The far hand stays near the chest as the
     pivot. Returns a paddle channel {gripX, gripY, bladeX,
     bladeY, angle, inWater} so the prop stays hand-locked and
     the blade only counts as planted during the pull. */
  function paddleStroke(phase, opts = {}) {
    const side = opts.side ?? 1;
    const a = wrapPhase(phase) * TAU;
    const catchWin = Math.max(0, Math.sin(a - 0.5)) ** 2;
    const pullWin = Math.max(0, Math.sin(a + 0.9)) ** 1.6;
    const recovery = Math.max(0, Math.sin(a + 2.8)) ** 2;
    const sweep = Math.sin(a + 0.2);
    const blade = {
      x: side * (0.52 + 0.30 * sweep),
      y: 0.10 + 0.34 * recovery + 0.10 * catchWin,
    };
    const grip = {
      x: side * (0.30 + 0.16 * sweep),
      y: 0.78 - 0.10 * pullWin + 0.06 * recovery,
    };
    const pivot = {
      x: -side * 0.10 + side * 0.08 * sweep,
      y: 0.82 - 0.05 * pullWin,
    };
    const p = basePose({
      rootY: 0.30 - 0.022 * pullWin + 0.010 * recovery,
      lean: side * (0.10 * catchWin - 0.05 * pullWin) + 0.03,
      torsoTilt: side * 0.035 * sweep,
      headYaw: side * 0.24,
      headPitch: 0.18 + 0.14 * pullWin,
      headTilt: side * 0.02 * sweep,
      armL: side < 0 ? grip : pivot,
      armR: side < 0 ? pivot : grip,
      legL: { x: -0.36, y: 0.06 },
      legR: { x: 0.34, y: 0.06 },
      kneeL: { x: -0.24, y: 0.16, z: 0.30 },
      kneeR: { x: 0.22, y: 0.16, z: 0.30 },
      squash: 0.30 + 0.30 * pullWin,
      bootTiltL: 0.3,
      bootTiltR: 0.3,
      face: { fear: opts.fear ?? 0.34, gaze: side * 0.6,
              mouth: 0.20 + 0.26 * pullWin, blink: 0,
              down: 0.30 + 0.18 * pullWin, frown: 0.4 },
    });
    let out = clampPose(p, opts);
    if (opts.t !== undefined) {
      out.face.blink = blinkCycle(opts.t, { seed: 89 });
      out = clampPose(out, opts);
    }
    out.paddle = {
      gripX: grip.x, gripY: grip.y,
      bladeX: blade.x, bladeY: blade.y,
      angle: Math.atan2(blade.x - grip.x, grip.y - blade.y),
      inWater: clamp(pullWin * 1.3),
      phase: wrapPhase(phase),
    };
    return out;
  }

  /* ---------- companions: shock recoil ----------
     The look-at-him verb: startle (hands fly up, step back,
     head snaps toward the horror), recoil settle with a head
     shake of disbelief, then the hand-to-own-mouth beat and a
     lean-in to look closer. dir is the side the companion stands
     on; the recoil steps away from Hugh while the gaze stays on
     him. Companion tilt limits apply (opts.companion forced). */
  function companionShock(t, t0, opts = {}) {
    const dt = t - t0;
    const dir = opts.dir ?? 1;
    const standY = opts.standY ?? 0.83;
    const track = makeTrack([
      K(-0.25, { rootY: standY, lean: -dir * 0.02,
        armL: { x: -0.42, y: 0.92 }, armR: { x: 0.42, y: 0.92 },
        legL: { x: -0.16, y: 0.05 }, legR: { x: 0.18, y: 0.05 },
        headYaw: -dir * 0.25,
        face: { fear: 0.35, gaze: -dir * 0.7, mouth: 0.18,
                down: 0.15, frown: 0.3 } }, 'linear'),
      K(0.00, { rootY: standY + 0.015, lean: dir * 0.04,
        squash: -0.15,
        armL: { x: -0.52, y: 1.24 }, armR: { x: 0.52, y: 1.28 },
        face: { fear: 0.85, mouth: 0.75 } }, 'outQuad'),
      K(0.22, { rootY: standY - 0.02, lean: dir * 0.09,
        squash: 0.25,
        armL: { x: -0.54, y: 1.30 }, armR: { x: 0.50, y: 1.20 },
        legL: { x: -0.20, y: 0.05 },
        legR: { x: 0.26, y: 0.12 },
        face: { fear: 0.9, mouth: 0.85, down: 0.3 } }, 'outCubic'),
      K(0.70, { rootY: standY, lean: dir * 0.05,
        armL: { x: -0.50, y: 1.12 }, armR: { x: 0.48, y: 1.08 },
        legR: { x: 0.24, y: 0.05 },
        face: { mouth: 0.6, down: 0.45 } }, 'inOutSine'),
      K(1.35, { lean: -dir * 0.03,
        armL: dir > 0 ? { x: -0.46, y: 0.95 }
                      : { x: -0.20, y: 1.48 },
        armR: dir > 0 ? { x: 0.20, y: 1.50 }
                      : { x: 0.46, y: 0.95 },
        headPitch: 0.28,
        face: { fear: 0.75, mouth: 0.35, down: 0.55,
                frown: 0.65 } }, 'inOutCubic'),
      K(2.10, { lean: -dir * 0.06, rootY: standY - 0.05,
        armL: { x: -0.44, y: 0.78 }, armR: { x: 0.44, y: 0.78 },
        headPitch: 0.42,
        face: { mouth: 0.4, down: 0.7 } }, 'smooth'),
    ]);
    let p = evalTrack(track, dt);
    const shakeWin = holdWin(dt, 0.55, 0.85, 1.45, 1.9);
    const shake = Math.sin((dt - 0.55) * 9.5) * shakeWin;
    const ring = recoilImpulse(dt, 1, 13, 4.4);
    p = addOffset(p, {
      rootY: ring * 0.012,
      headYaw: shake * 0.16,
      headTilt: shake * 0.03,
      lean: dir * ring * 0.025,
    });
    p = applyBreathing(p, t, { rate: 2.9, depth: 0.8 });
    p.face.blink = Math.max(p.face.blink,
      blinkAt(t, [t0 + 0.05]) * 0.85,
      blinkCycle(t, { seed: opts.seed ?? 97, stare: 0.4 }));
    return clampPose(p, { ...opts, companion: true });
  }

  /* ---------- rifle: held contact, aim, drop with bounce ----------
     The rifle panel origin sits at the grip, muzzle along local
     +y (cast.js makeRifle). Held: the black-circle hand (r 0.062)
     sits tangent to the stock edge, so the rifle centre line is
     offset perpendicular to the aim by hand radius + stock
     half-width (0.088) — contact, never clipping the hand and
     never floating off it. Dropped: analytic ballistic fall from
     the release state, two ground bounces with restitution and
     friction, rotation settling muzzle-away with a damped rock,
     ending flat in the dirt at the rest pose. Pure in dt. */
  const RIFLE_TANGENT = 0.088;
  const RIFLE_REST = { x: -0.12, y: 0.075, z: 0.42, rot: 1.50 };
  function rifleHeld(hand, aim, z = 0.055) {
    return {
      x: hand.x + Math.cos(aim) * RIFLE_TANGENT,
      y: hand.y + Math.sin(aim) * RIFLE_TANGENT,
      z,
      rot: aim,
      held: true,
      contact: RIFLE_TANGENT,
    };
  }
  function rifleMuzzle(r) {
    return {
      x: r.x - Math.sin(r.rot) * 0.84,
      y: r.y + Math.cos(r.rot) * 0.84,
      z: r.z,
    };
  }
  function rifleButt(r) {
    return {
      x: r.x + Math.sin(r.rot) * 0.52,
      y: r.y - Math.cos(r.rot) * 0.52,
      z: r.z,
    };
  }
  function rifleDrop(dt, release, opts = {}) {
    const rest = { ...RIFLE_REST, ...(opts.rest || {}) };
    if (dt <= 0) return { ...release, held: true, bounces: 0 };
    const g = opts.gravity ?? 7.0;
    const groundY = rest.y;
    const vx0 = opts.vx ?? -0.55;
    const vy0 = opts.vy ?? 0.30;
    const fall = release.y - groundY;
    const tHit = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * fall)) / g;
    let x;
    let y;
    let bounces = 0;
    if (dt < tHit) {
      x = release.x + vx0 * dt;
      y = release.y + vy0 * dt - 0.5 * g * dt * dt;
    } else {
      const vHit = Math.sqrt(vy0 * vy0 + 2 * g * fall);
      const xHit = release.x + vx0 * tHit;
      let remain = dt - tHit;
      let vx = vx0 * 0.45;
      let vy = vHit * 0.34;
      x = xHit;
      y = groundY;
      while (remain > 0 && vy > 0.18 && bounces < 3) {
        const arcT = 2 * vy / g;
        if (remain < arcT) {
          x += vx * remain;
          y = groundY + vy * remain - 0.5 * g * remain * remain;
          remain = 0;
        } else {
          x += vx * arcT;
          remain -= arcT;
          vx *= 0.45;
          vy *= 0.42;
          bounces += 1;
          y = groundY;
        }
      }
      if (remain > 0) {
        const slide = 1 - Math.exp(-3.2 * remain);
        x = mix(x, rest.x, slide * 0.85);
        y = groundY;
      }
    }
    const settleU = smooth(seg(dt, tHit, tHit + 0.55));
    const rock = settleSpring(dt - tHit, 16, 5.5) * 0.10;
    const rot = mix(release.rot, rest.rot,
      smooth(seg(dt, 0, tHit + 0.30))) + rock * settleU;
    const z = mix(release.z ?? 0.055, rest.z,
      smooth(seg(dt, 0, tHit + 0.45)));
    return {
      x: dt > tHit + 1.2 ? rest.x : x,
      y: Math.max(y, groundY),
      z,
      rot: dt > tHit + 1.2 ? rest.rot : rot,
      held: false,
      bounces,
      tHit,
      settled: dt > tHit + 1.2,
    };
  }
  /* Raise-and-aim verb: rifle comes up from the lowered carry,
     cheek welds toward the stock, breath holds (breathing depth
     collapses), aim tremble grows the longer he holds. Returns
     pose plus rifle channel locked to the right hand. */
  function aimRifle(u, opts = {}) {
    const c = clamp(u);
    const raise = shaped(c, 0.06, 0.03);
    const holdTremble = clamp(seg(c, 0.55, 1)) *
      (opts.t !== undefined
        ? Math.sin(opts.t * 23.7) * 0.006 : 0);
    const aim = mix(-0.42, -1.08, raise) + holdTremble;
    const handR = {
      x: mix(0.30, 0.34, raise),
      y: mix(0.96, 1.10, raise),
    };
    const handL = {
      x: mix(-0.34, 0.02, raise),
      y: mix(0.92, 1.16, raise),
    };
    const p = basePose({
      rootY: mix(0.78, 0.755, raise),
      lean: mix(0.0, 0.07, raise),
      headYaw: mix(0.10, 0.34, raise),
      headPitch: mix(0.05, 0.16, raise),
      headX: 0.05 * raise,
      armL: handL,
      armR: handR,
      legL: { x: -0.26, y: 0.05 },
      legR: { x: 0.22, y: 0.05 },
      squash: 0.18 * raise,
      face: { fear: mix(0.22, 0.62, raise), gaze: 0.9,
              mouth: mix(0.08, 0.3, raise), blink: 0,
              down: 0.12, frown: mix(0.2, 0.55, raise) },
    });
    let out = clampPose(p, opts);
    if (opts.t !== undefined) {
      out = applyBreathing(out, opts.t,
        { rate: 1.7, depth: 1 - 0.85 * raise });
      out.face.blink = blinkCycle(opts.t,
        { seed: 101, stare: raise });
      out = clampPose(out, opts);
    }
    const hx = opts.x ?? 0;
    out.rifle = rifleHeld(
      { x: hx + handR.x, y: handR.y }, aim, opts.z ?? 0.055);
    out.aim = aim;
    return out;
  }
  function shotRecoil(t, t0, opts = {}) {
    const dt = t - t0;
    const kick = attackDecay(dt, 0.03, 4.2);
    const ring = recoilImpulse(dt, 1, 15, 4.8);
    const p = basePose({
      rootY: 0.755 + ring * 0.014,
      lean: 0.07 - 0.09 * kick,
      headYaw: 0.34 - 0.08 * kick,
      headPitch: 0.16 + 0.10 * kick,
      armL: { x: 0.02 - 0.05 * kick, y: 1.16 + 0.07 * kick },
      armR: { x: 0.34 - 0.04 * kick, y: 1.10 + 0.09 * kick },
      legL: { x: -0.26, y: 0.05 },
      legR: { x: 0.24, y: 0.05 },
      squash: 0.18 + 0.3 * kick,
      face: { fear: 0.66, gaze: 0.9,
              mouth: 0.3 + 0.35 * kick,
              blink: blinkAt(t, [t0 + 0.03]) * 0.9,
              down: 0.14, frown: 0.6 },
    });
    const out = clampPose(p, opts);
    const aim = -1.08 + 0.38 * kick + ring * 0.05;
    out.rifle = rifleHeld(
      { x: (opts.x ?? 0) + out.armR.x, y: out.armR.y }, aim);
    out.aim = aim;
    return out;
  }

  /* ---------- seated rest / alone hold ---------- */
  function seatedRest(t, opts = {}) {
    const slump = clamp(opts.slump ?? 0.4);
    let p = basePose({
      rootY: 0.20 - 0.015 * slump,
      lean: -0.03 - 0.04 * slump,
      headYaw: 0.12,
      headPitch: 0.18 + 0.30 * slump,
      headTilt: 0.03 * slump,
      plant: 1,
      armL: { x: -0.50, y: 0.10 },
      armR: { x: 0.50, y: 0.10 },
      legL: { x: -0.40, y: 0.06 },
      legR: { x: 0.37, y: 0.13 },
      kneeL: { x: -0.28, y: 0.08, z: 0.30 },
      kneeR: { x: 0.24, y: 0.08, z: 0.26 },
      squash: 0.42 + 0.15 * slump,
      bootTiltR: 0.45,
      face: { fear: opts.fear ?? 0.5, gaze: 0.35,
              mouth: 0.22, blink: 0,
              down: 0.3 + 0.35 * slump, frown: 0.45 },
    });
    p = applyBreathing(p, t, { rate: 1.45, depth: 0.75 });
    p = addOffset(p, gazeSaccade(t, { seed: opts.seed ?? 31 }));
    p.face.blink = blinkCycle(t, { seed: 107 });
    return clampPose(p, opts);
  }

  return {
    clamp, mix, seg, smooth, smoother, hash1, hashRange,
    EASE, easeNamed,
    anticipation, overshoot, shaped, settleSpring, dampedStep,
    recoilImpulse, pulseWin, holdWin, trapezoid, bell,
    attackDecay,
    basePose, mergePose, clonePose, blendPose, addOffset,
    clampPose, toCast,
    K, makeTrack, evalTrack, evalTrackU, trackChannel,
    scalarTrack,
    breathing, applyBreathing, blinkAt, blinkCycle,
    painFlinch, applyFlinch, fearTremble,
    headTracking, gazeSaccade,
    walkCycle, struggleUp, knockdown,
    crawlCycle, crawlEnter, limpCycle,
    splintTying, berryPickEat, meatTearEat,
    raftLash, paddleStroke, companionShock,
    rifleHeld, rifleMuzzle, rifleButt, rifleDrop,
    RIFLE_TANGENT, RIFLE_REST, aimRifle, shotRecoil,
    seatedRest,
  };
})();
