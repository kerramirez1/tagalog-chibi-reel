'use strict';
/* Rigs — camera / light / caption parameter library (painted-canvas
   lock). Every export is a PURE function of its arguments: no clock,
   no Math.random, no retained state, so any frame can be sought,
   chunked on GitHub, and re-rendered bit-identically. Seeded hash
   noise supplies handheld tremor, storm gusts and window flicker.
   Nothing here touches the scene by itself: cameraAt / lightAt /
   captionStyle return plain parameter objects for main.js (or a beat)
   to apply, and the apply* helpers are thin adapters over those
   params. Camera stays secondary to acting: moves are slow ease-in-
   out drifts, the lookAt target is soft-clamped around a shot anchor
   so head jitter never whips the frame, orbit angles stay inside the
   front hemisphere (painted cards never show a back view), and a
   margin clamp projects the hero bounds and pulls the camera back
   until face and hands sit inside the safe frame. Captions are 1-3
   words, outlined, and clamped clear of face/hand NDC when supplied.
   No watermark, no HUD: caption params describe text only. */
const Rigs = (() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const seg = (t, a, b) => clamp((t - a) / Math.max(b - a, 1e-6));
  const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
  const easeIO = u => {
    u = clamp(u);
    return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  };
  const easeOut = u => 1 - Math.pow(1 - clamp(u), 3);
  const easeIn = u => Math.pow(clamp(u), 3);
  const backOut = u => {
    u = clamp(u);
    const c = 1.35;
    return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
  };
  const pulse = (t, a, peak, b) =>
    t < peak ? smooth(seg(t, a, peak)) : 1 - smooth(seg(t, peak, b));
  const hash1 = n => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  // Seeded 1-D value noise in [-1, 1], smooth between lattice points.
  function noise1(t, seed = 0, freq = 1) {
    const x = t * freq + seed * 17.31;
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return mix(hash1(i + seed * 101), hash1(i + 1 + seed * 101), u) * 2 - 1;
  }
  // Two-octave variant for gusts / flicker (still pure in t).
  function noise2(t, seed = 0, freq = 1) {
    return 0.68 * noise1(t, seed, freq) +
           0.32 * noise1(t, seed + 7, freq * 2.63);
  }
  const expDecay = (dt, rate) => dt < 0 ? 0 : Math.exp(-rate * dt);

  /* ---- tiny vec3 helpers over plain {x,y,z} (Vector3-compatible) ---- */
  const vec = (x = 0, y = 0, z = 0) => ({ x, y, z });
  const asVec = p => !p ? vec()
    : vec(p.x || 0, p.y || 0, p.z || 0);
  const vAdd = (a, b) => vec(a.x + b.x, a.y + b.y, a.z + b.z);
  const vSub = (a, b) => vec(a.x - b.x, a.y - b.y, a.z - b.z);
  const vScale = (a, s) => vec(a.x * s, a.y * s, a.z * s);
  const vMix = (a, b, u) => vec(mix(a.x, b.x, u), mix(a.y, b.y, u),
                                 mix(a.z, b.z, u));
  const vLen = a => Math.hypot(a.x, a.y, a.z);
  const vNorm = a => {
    const l = Math.max(vLen(a), 1e-9);
    return vec(a.x / l, a.y / l, a.z / l);
  };
  const vDot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const vCross = (a, b) => vec(a.y * b.z - a.z * b.y,
                               a.z * b.x - a.x * b.z,
                               a.x * b.y - a.y * b.x);

  /* ============================ CAMERA ============================ */
  // Shot table keyed by Timeline beat id. dist/height/lateral/fov are
  // [start, end] pairs eased over the shot; anchorX/targetY frame the
  // acting area, heroWeight is how far the lookAt follows Hugh's head
  // (the rest stays on the anchor, so the camera never chases him).
  const SHOTS = {
    hook:      { move: 'pushIn',   dist: [6.5, 6.05], height: [0.74, 0.72],
                 lateral: [0.10, 0.04], fov: [45, 44], anchorX: 0.05,
                 targetY: [1.40, 1.26], heroWeight: 0.30, bank: 0 },
    hunt:      { move: 'tracking', dist: [6.1, 5.9], height: [0.86, 0.82],
                 lateral: [-0.35, 0.30], fov: [45, 44], anchorX: -0.1,
                 targetY: [1.34, 1.32], heroWeight: 0.45, bank: 0 },
    charge:    { move: 'dolly',    dist: [6.2, 5.9], height: [0.72, 0.68],
                 lateral: [0.14, 0.08], fov: [46, 45], anchorX: 0.02,
                 targetY: [1.46, 1.44], heroWeight: 0.28, bank: 0 },
    bite:      { move: 'pushIn',   dist: [5.95, 5.75], height: [0.68, 0.66],
                 lateral: [0.08, 0.06], fov: [46, 45], anchorX: 0.0,
                 targetY: [1.44, 1.42], heroWeight: 0.30, bank: 0.004 },
    claw:      { move: 'crane',    dist: [5.85, 5.7], height: [0.66, 0.92],
                 lateral: [0.06, 0.02], fov: [46, 45], anchorX: 0.0,
                 targetY: [1.42, 1.52], heroWeight: 0.30, bank: 0.006 },
    knockdown: { move: 'dolly',    dist: [5.8, 5.95], height: [0.66, 0.64],
                 lateral: [0.05, 0.08], fov: [46, 46], anchorX: 0.02,
                 targetY: [1.42, 1.40], heroWeight: 0.26, bank: 0 },
    rescue:    { move: 'orbit',    dist: [6.6, 6.3], height: [0.95, 0.80],
                 lateral: [0.0, 0.0], fov: [45, 44], anchorX: 0.05,
                 targetY: [1.30, 1.24], heroWeight: 0.34, bank: 0 },
    alone:     { move: 'pullBack', dist: [5.6, 8.6], height: [0.8, 1.9],
                 lateral: [0.0, 0.35], fov: [44, 47], anchorX: 0.0,
                 targetY: [1.15, 1.05], heroWeight: 0.38, bank: 0 },
    crawl:     { move: 'tracking', dist: [6.0, 5.8], height: [0.58, 0.66],
                 lateral: [-0.4, 0.4], fov: [45, 44], anchorX: 0.0,
                 targetY: [1.02, 1.12], heroWeight: 0.5, bank: 0 },
    river:     { move: 'crane',    dist: [7.4, 6.6], height: [1.7, 1.05],
                 lateral: [0.5, 0.1], fov: [46, 45], anchorX: 0.1,
                 targetY: [1.05, 1.12], heroWeight: 0.4, bank: 0 },
    fort:      { move: 'pushIn',   dist: [6.9, 6.25], height: [1.2, 1.14],
                 lateral: [0.2, 0.12], fov: [45, 45], anchorX: 0.15,
                 targetY: [1.10, 1.13], heroWeight: 0.32, bank: 0 },
    default:   { move: 'dolly',    dist: [6.3, 6.0], height: [0.85, 0.8],
                 lateral: [0.05, 0.0], fov: [45, 44], anchorX: 0.0,
                 targetY: [1.3, 1.28], heroWeight: 0.35, bank: 0 },
  };
  // World name -> shot used when a beat id is unknown to the table.
  const WORLD_SHOT = {
    hook: 'hook', hunt: 'hunt', attack: 'charge', rescue: 'rescue',
    alone: 'alone', crawl: 'crawl', river: 'river', fort: 'fort',
  };
  // Global impact times (s): bear contacts, the rescue shot, raft and
  // crutch plants. Handheld shake is an exp-decay ring after each.
  const IMPACTS = [
    { t: 18.55, amp: 1.0 }, { t: 20.05, amp: 1.0 },
    { t: 21.65, amp: 0.85 }, { t: 24.42, amp: 0.7 },
    { t: 55.4, amp: 0.35 }, { t: 64.55, amp: 0.3 },
  ];

  function shotFor(beat) {
    if (!beat) return SHOTS.default;
    if (SHOTS[beat.id]) return SHOTS[beat.id];
    if (WORLD_SHOT[beat.world]) return SHOTS[WORLD_SHOT[beat.world]];
    return SHOTS.default;
  }
  function beatU(beat, t) {
    if (beat && Number.isFinite(beat.u)) return clamp(beat.u);
    if (beat && Number.isFinite(beat.start) &&
        Number.isFinite(beat.end) && beat.end > beat.start) {
      return clamp((t - beat.start) / (beat.end - beat.start));
    }
    return 0;
  }
  // Soft clamp: offsets inside the dead zone pass through, larger ones
  // saturate smoothly (tanh) instead of hitting a hard wall.
  function softClamp(x, dead, maxOff) {
    const ax = Math.abs(x);
    if (ax <= dead) return x;
    const over = ax - dead;
    const room = Math.max(maxOff - dead, 1e-6);
    return Math.sign(x) * (dead + room * Math.tanh(over / room));
  }
  /* LookAt head-target smoothing, frame-pure: the target blends the
     shot anchor with Hugh's head, then the head's offset from the
     anchor is dead-zoned and soft-clamped, so a trembling or lunging
     head moves the frame gently and never drags it off the acting. */
  function smoothTarget(anchor, heroHead, weight, opts = {}) {
    const dead = opts.dead ?? 0.06;
    const maxOffX = opts.maxOffX ?? 0.55;
    const maxOffY = opts.maxOffY ?? 0.42;
    const off = vSub(heroHead, anchor);
    const damped = vec(softClamp(off.x, dead, maxOffX),
                       softClamp(off.y, dead * 0.8, maxOffY),
                       softClamp(off.z, dead, 0.8));
    return vAdd(anchor, vScale(damped, clamp(weight)));
  }
  // Analytic critically-damped follow for callers that DO keep a
  // previous target (preview scrubbing); capture code should prefer
  // smoothTarget, which needs no history and stays seek-safe.
  function dampTarget(prev, goal, dt, tau = 0.45) {
    const k = 1 - Math.exp(-Math.max(dt, 0) / Math.max(tau, 1e-6));
    return vMix(asVec(prev), asVec(goal), k);
  }
  // FOV breathing: a barely-there ±0.35deg swell on a slow seeded
  // cycle, so a held shot feels alive without zooming on the acting.
  function fovBreathing(t, baseFov, amt = 0.35, seed = 3) {
    return baseFov + amt * noise1(t, seed, 0.11) +
           amt * 0.4 * Math.sin(t * 0.53 + seed);
  }
  /* Handheld micro-shake: continuous seeded tremor (tiny) plus an
     exp-decay ring after each impact. Amplitude is in world units at
     the camera; roll is radians. Pure in t, zero before an impact. */
  function handheld(t, opts = {}) {
    const tremor = opts.tremor ?? 0.0045;
    const impacts = opts.impacts || IMPACTS;
    let x = tremor * noise2(t, 11, 1.7);
    let y = tremor * 0.8 * noise2(t, 23, 1.45);
    let roll = tremor * 0.22 * noise1(t, 37, 1.2);
    let amp = 0;
    for (let i = 0; i < impacts.length; i++) {
      const hit = impacts[i];
      const dt = t - hit.t;
      if (dt < 0 || dt > 1.6) continue;
      const decay = expDecay(dt, 5.4) * (hit.amp ?? 1);
      const freq = 15 + hash1(i * 7 + 1) * 6;
      const phase = hash1(i * 13 + 5) * Math.PI * 2;
      x += 0.016 * decay * Math.sin(freq * dt + phase);
      y += 0.013 * decay * Math.cos(freq * 0.87 * dt + phase * 1.3);
      roll += 0.0045 * decay * Math.sin(freq * 0.71 * dt + phase);
      amp = Math.max(amp, decay);
    }
    return { x, y, roll, amp };
  }

  /* Move library. Each move takes the shot row, eased progress and
     the hero head, and returns {pos, target, fov, bank} before shake
     and margin clamping. All zoom is ease-in-out over the whole shot:
     slow start, soft stop, no linear push that fights the acting. */
  function baseFrame(shot, u, hero) {
    const e = easeIO(u);
    const anchor = vec(shot.anchorX, mix(shot.targetY[0],
                                         shot.targetY[1], e), 0);
    return {
      e,
      anchor,
      target: smoothTarget(anchor, hero, shot.heroWeight),
      dist: mix(shot.dist[0], shot.dist[1], e),
      height: mix(shot.height[0], shot.height[1], e),
      lateral: mix(shot.lateral[0], shot.lateral[1], e),
      fov: mix(shot.fov[0], shot.fov[1], e),
    };
  }
  const MOVES = {
    // Straight dolly along the view axis with a slight lateral drift.
    dolly(shot, u, hero) {
      const b = baseFrame(shot, u, hero);
      const pos = vec(b.target.x + b.lateral, b.height, b.dist);
      return { pos, target: b.target, fov: b.fov, bank: shot.bank };
    },
    // Push-in: distance closes on an exponential ease and the fov
    // narrows a touch, so the close-up feels like leaning in.
    pushIn(shot, u, hero) {
      const b = baseFrame(shot, u, hero);
      const close = 1 - Math.pow(1 - easeIO(u), 2.2);
      const dist = mix(shot.dist[0], shot.dist[1], close);
      const pos = vec(b.target.x + b.lateral,
                      b.height - 0.03 * close, dist);
      return { pos, target: b.target,
               fov: b.fov - 0.8 * close, bank: shot.bank };
    },
    // Pull-back reveal: widen and rise, target sinks toward the
    // landscape so Hugh shrinks inside the place (alone beat).
    pullBack(shot, u, hero) {
      const b = baseFrame(shot, u, hero);
      const reveal = easeIO(u);
      const pos = vec(b.target.x + b.lateral,
                      b.height + 0.35 * reveal * reveal, b.dist);
      const target = vMix(b.target,
        vec(shot.anchorX, shot.targetY[1] - 0.12, -1.2), reveal * 0.45);
      return { pos, target, fov: b.fov, bank: shot.bank };
    },
    // Crane: height arcs up (or down) on a sine bow while the target
    // tilts to keep the head placed; distance barely changes.
    crane(shot, u, hero) {
      const b = baseFrame(shot, u, hero);
      const bow = Math.sin(easeIO(u) * Math.PI);
      const pos = vec(b.target.x + b.lateral,
                      b.height + 0.16 * bow, b.dist - 0.12 * bow);
      const target = vec(b.target.x,
                         b.target.y + 0.05 * bow, b.target.z);
      return { pos, target, fov: b.fov, bank: shot.bank };
    },
    /* Orbit: a shallow arc around the hero, hard-clamped to the
       front hemisphere (|angle| <= 0.42 rad) so painted cards stay
       front / three-quarter and never present a back view. */
    orbit(shot, u, hero) {
      const b = baseFrame(shot, u, hero);
      const sweep = mix(-0.30, 0.30, easeIO(u));
      const angle = clamp(sweep, -0.42, 0.42);
      const pos = vec(b.target.x + Math.sin(angle) * b.dist,
                      b.height,
                      Math.cos(angle) * b.dist);
      return { pos, target: b.target, fov: b.fov,
               bank: shot.bank + angle * 0.012 };
    },
    /* Tracking: the camera slides with Hugh, leading him by a damped
       fraction of his offset from the anchor; the lead soft-clamps
       so a lunge cannot throw him out of the opposite edge. */
    tracking(shot, u, hero) {
      const b = baseFrame(shot, u, hero);
      const lead = softClamp(hero.x - shot.anchorX, 0.05, 0.85);
      const slide = mix(shot.lateral[0], shot.lateral[1], easeIO(u));
      const pos = vec(shot.anchorX + lead * 0.72 + slide * 0.35,
                      b.height, b.dist);
      const target = vec(shot.anchorX + lead * 0.88,
                         b.target.y, 0);
      return { pos, target, fov: b.fov, bank: shot.bank };
    },
    // Held shot: only breathing drift, for dialogue-style beats.
    hold(shot, u, hero, t) {
      const b = baseFrame(shot, u, hero);
      const driftX = 0.02 * noise1(t, 41, 0.09);
      const driftY = 0.014 * noise1(t, 43, 0.07);
      const pos = vec(b.target.x + b.lateral + driftX,
                      b.height + driftY, b.dist);
      return { pos, target: b.target, fov: b.fov, bank: shot.bank };
    },
  };

  /* ---- margin-safe framing: project hero bounds, pull back ---- */
  function cameraBasis(pos, target) {
    const forward = vNorm(vSub(target, pos));
    let right = vCross(forward, vec(0, 1, 0));
    if (vLen(right) < 1e-6) right = vec(1, 0, 0);
    right = vNorm(right);
    const up = vCross(right, forward);
    return { forward, right, up };
  }
  // Perspective-project one world point to NDC (aspect = w/h).
  function projectPoint(point, pos, target, fovDeg, aspect = 9 / 16) {
    const basis = cameraBasis(pos, target);
    const rel = vSub(asVec(point), pos);
    const depth = Math.max(vDot(rel, basis.forward), 1e-6);
    const tanHalf = Math.tan(fovDeg * Math.PI / 360);
    return {
      x: vDot(rel, basis.right) / (depth * tanHalf * aspect),
      y: vDot(rel, basis.up) / (depth * tanHalf),
      depth,
    };
  }
  /* Hero bounds to keep in frame: head card corners (big white head,
     wider than the torso) plus both black-circle hands when given. */
  function heroBounds(heroPos, opts = {}) {
    const head = asVec(heroPos && heroPos.head ? heroPos.head : heroPos);
    const rx = opts.headRx ?? 0.46;
    const ry = opts.headRy ?? 0.46;
    const pts = [
      vec(head.x - rx, head.y + ry, head.z),
      vec(head.x + rx, head.y + ry, head.z),
      vec(head.x - rx, head.y - ry, head.z),
      vec(head.x + rx, head.y - ry, head.z),
      vec(head.x, head.y, head.z),
    ];
    const hands = (heroPos && heroPos.hands) || opts.hands || [];
    for (const hand of hands) {
      const h = asVec(hand);
      pts.push(vec(h.x - 0.07, h.y + 0.07, h.z));
      pts.push(vec(h.x + 0.07, h.y - 0.07, h.z));
    }
    return pts;
  }
  function boundsNdc(pts, pos, target, fov, aspect) {
    let maxX = 0, maxY = 0, minY = 1, worst = null;
    for (const p of pts) {
      const n = projectPoint(p, pos, target, fov, aspect);
      if (Math.abs(n.x) > maxX) { maxX = Math.abs(n.x); worst = n; }
      maxY = Math.max(maxY, Math.abs(n.y));
      minY = Math.min(minY, n.y);
    }
    return { maxX, maxY, minY, worst };
  }
  /* If any hero bound crosses the margin, first shift the target
     toward the offending side, then pull the camera straight back
     along its view axis. Bounded iterations, deterministic, and it
     only ever widens — a safe frame is returned untouched. */
  function marginClamp(frame, heroPos, opts = {}) {
    const aspect = opts.aspect ?? 9 / 16;
    const marginX = opts.marginX ?? 0.87;
    const marginY = opts.marginY ?? 0.90;
    const pts = heroBounds(heroPos, opts);
    let pos = asVec(frame.pos);
    let target = asVec(frame.target);
    const fov = frame.fov;
    let report = boundsNdc(pts, pos, target, fov, aspect);
    let pulled = 0, shifted = 0, iterations = 0;
    while ((report.maxX > marginX || report.maxY > marginY) &&
           iterations < 24) {
      iterations++;
      const overX = report.maxX - marginX;
      const overY = report.maxY - marginY;
      if (overX > 0.02 && shifted < 0.35) {
        const basis = cameraBasis(pos, target);
        const dir = report.worst && report.worst.x < 0 ? -1 : 1;
        const step = Math.min(overX * 0.55, 0.09);
        target = vAdd(target, vScale(basis.right, dir * step));
        pos = vAdd(pos, vScale(basis.right, dir * step * 0.6));
        shifted += step;
      } else {
        const back = vNorm(vSub(pos, target));
        const step = 0.10 + Math.max(overX, overY) * 0.8;
        pos = vAdd(pos, vScale(back, step));
        pulled += step;
      }
      report = boundsNdc(pts, pos, target, fov, aspect);
    }
    return {
      pos, target, fov, bank: frame.bank || 0,
      margin: { maxX: report.maxX, maxY: report.maxY,
                inside: report.maxX <= marginX &&
                        report.maxY <= marginY,
                pulled, shifted, iterations },
    };
  }

  /* Main entry: Rigs.cameraAt(beat, t, heroPos[, opts]).
     beat: Timeline beat ({id, world, start, end, u}) or null.
     heroPos: head world {x,y,z} (or {head, hands:[..]}).
     Returns plain params; apply with applyCamera or Paint.frameCamera
     via new THREE.Vector3(p.target...) at the call site. */
  function cameraAt(beat, t, heroPos, opts = {}) {
    if (!Number.isFinite(t)) t = 0;
    const shot = opts.shot || shotFor(beat);
    const moveName = opts.move || shot.move;
    const move = MOVES[moveName] || MOVES.dolly;
    const hero = asVec(heroPos && heroPos.head ? heroPos.head : heroPos);
    const u = opts.u !== undefined ? clamp(opts.u) : beatU(beat, t);
    let frame = move(shot, u, hero, t);
    const shake = handheld(t, opts);
    frame = {
      pos: vec(frame.pos.x + shake.x, frame.pos.y + shake.y,
               frame.pos.z),
      target: vec(frame.target.x + shake.x * 0.45,
                  frame.target.y + shake.y * 0.45, frame.target.z),
      fov: fovBreathing(t, frame.fov, opts.breathe ?? 0.35),
      bank: (frame.bank || 0) + shake.roll,
    };
    const clamped = marginClamp(frame, heroPos, opts);
    return {
      position: clamped.pos,
      target: clamped.target,
      fov: clamped.fov,
      bank: clamped.bank,
      near: 0.05,
      far: 160,
      move: moveName,
      u,
      shakeAmp: shake.amp,
      margin: clamped.margin,
    };
  }
  // Adapter: write cameraAt params onto a THREE.PerspectiveCamera.
  function applyCamera(camera, params) {
    camera.position.set(params.position.x, params.position.y,
                        params.position.z);
    camera.up.set(0, 1, 0);
    camera.fov = params.fov;
    camera.near = params.near;
    camera.far = params.far;
    camera.lookAt(params.target.x, params.target.y, params.target.z);
    if (params.bank) camera.rotateZ(params.bank);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return camera;
  }

  /* ============================= LIGHT ============================ */
  // Colour helpers: params carry both a hex int (THREE-ready) and an
  // [r,g,b] 0..1 triple, so beats can lerp or tint without THREE.
  function hexRgb(hex) {
    return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255,
            (hex & 255) / 255];
  }
  function rgbHex(rgb) {
    const c = v => Math.round(clamp(v) * 255);
    return (c(rgb[0]) << 16) | (c(rgb[1]) << 8) | c(rgb[2]);
  }
  const mixRgb = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u),
                                mix(a[2], b[2], u)];
  const mixHex = (a, b, u) => rgbHex(mixRgb(hexRgb(a), hexRgb(b), u));
  const scaleRgb = (rgb, s) => rgb.map(v => clamp(v * s));
  // Piecewise colour ramp over day phase 0..1 (dawn..dusk..night).
  function rampColor(stops, phase) {
    if (phase <= stops[0][0]) return hexRgb(stops[0][1]);
    for (let i = 1; i < stops.length; i++) {
      if (phase <= stops[i][0]) {
        const u = seg(phase, stops[i - 1][0], stops[i][0]);
        return mixRgb(hexRgb(stops[i - 1][1]), hexRgb(stops[i][1]),
                      smooth(u));
      }
    }
    return hexRgb(stops[stops.length - 1][1]);
  }
  const SUN_RAMP = [
    [0.0, 0xffb37a], [0.22, 0xffe3b8], [0.5, 0xfff2d8],
    [0.78, 0xffd9a0], [1.0, 0xff9a5c],
  ];
  const SKY_RAMP = [
    [0.0, 0xf2b98a], [0.25, 0x9fd4f2], [0.5, 0x63c3f2],
    [0.8, 0x7fb6dd], [1.0, 0xe08a5e],
  ];
  const FOG_RAMP = [
    [0.0, 0xe8c39a], [0.5, 0xa9d2e8], [1.0, 0xd99a72],
  ];
  /* Per-world light rig. daySpan maps global t to a day phase for the
     long beats (crawl crosses days; alone sinks toward dusk), storm
     marks the alone mood, windows marks the fort's warm interiors. */
  const LIGHT_WORLDS = {
    hook:   { sun: 2.05, hemi: 1.0, fill: 0.42, exposure: 1.08,
              phase: [0.34, 0.40], span: [0, 11.35], storm: 0.12,
              windows: 0, shadowMap: 2048, fog: [9.5, 31] },
    hunt:   { sun: 2.35, hemi: 1.12, fill: 0.5, exposure: 1.13,
              phase: [0.42, 0.5], span: [11.35, 15.5], storm: 0,
              windows: 0, shadowMap: 2048, fog: [10, 33] },
    attack: { sun: 2.3, hemi: 1.1, fill: 0.5, exposure: 1.12,
              phase: [0.5, 0.56], span: [15.5, 23.2], storm: 0.08,
              windows: 0, shadowMap: 2048, fog: [9.5, 31] },
    rescue: { sun: 2.1, hemi: 1.02, fill: 0.44, exposure: 1.09,
              phase: [0.58, 0.66], span: [23.2, 31.52], storm: 0.18,
              windows: 0, shadowMap: 2048, fog: [9, 29] },
    alone:  { sun: 1.55, hemi: 0.82, fill: 0.3, exposure: 1.02,
              phase: [0.66, 0.92], span: [31.52, 38.09], storm: 0.85,
              windows: 0, shadowMap: 2048, fog: [7.5, 24] },
    crawl:  { sun: 2.2, hemi: 1.05, fill: 0.46, exposure: 1.1,
              phase: [0.08, 0.95], span: [38.09, 54.93], storm: 0.3,
              windows: 0, shadowMap: 2048, fog: [9, 30] },
    river:  { sun: 2.25, hemi: 1.08, fill: 0.55, exposure: 1.12,
              phase: [0.3, 0.62], span: [54.93, 62.58], storm: 0.05,
              windows: 0, shadowMap: 2048, fog: [10.5, 34] },
    fort:   { sun: 1.9, hemi: 0.95, fill: 0.4, exposure: 1.07,
              phase: [0.74, 0.88], span: [62.58, 69.329], storm: 0,
              windows: 1, shadowMap: 2048, fog: [10.5, 32] },
  };
  // Day phase for a world at global t; crawl wraps through several
  // days (phase cycles) while one-shot worlds just drift dawn->dusk.
  function dayPhase(world, t) {
    const w = LIGHT_WORLDS[world] || LIGHT_WORLDS.attack;
    const u = seg(t, w.span[0], w.span[1]);
    if (world === 'crawl') {
      const days = 3.0;
      return (w.phase[0] + u * days * (w.phase[1] - w.phase[0] + 0.35)) % 1;
    }
    return mix(w.phase[0], w.phase[1], easeIO(u));
  }
  // Sun position on its arc: azimuth sweeps east->west, elevation
  // peaks at phase 0.5 and never drops below a readable floor, so
  // painted faces keep modelling even at dusk.
  function sunPosition(phase, storm) {
    const azimuth = mix(-0.95, 0.95, phase);
    const elevation = 0.22 + 0.95 * Math.sin(clamp(phase) * Math.PI);
    const radius = 9;
    return vec(Math.sin(azimuth) * radius * (1 - storm * 0.15),
               elevation * 7.5,
               4.6 + Math.cos(azimuth) * 2.2);
  }
  // Storm/alone mood: seeded gusts dim the sun and pull fog in, in
  // slow swells a viewer reads as weather, not flicker.
  function stormAt(world, t) {
    const w = LIGHT_WORLDS[world] || LIGHT_WORLDS.attack;
    if (!w.storm) return { amount: 0, gust: 0, dim: 1 };
    const swell = 0.5 + 0.5 * noise2(t, 61, 0.16);
    const amount = clamp(w.storm * (0.45 + 0.75 * swell));
    return { amount, gust: swell, dim: 1 - 0.42 * amount };
  }
  // Warm fort windows: steady lamplight with a small seeded flicker
  // per window index; intensity rises as the day phase darkens.
  function windowGlow(t, phase, count = 6) {
    const dusk = smooth(seg(phase, 0.62, 0.95));
    const windows = [];
    for (let i = 0; i < count; i++) {
      const flicker = 0.86 + 0.14 * noise2(t, 71 + i * 3, 2.1);
      windows.push({
        index: i,
        intensity: (0.25 + 1.15 * dusk) * flicker,
        color: mixHex(0xffc46b, 0xff9a3c, dusk * 0.7),
        flicker,
      });
    }
    return { dusk, windows,
             mean: windows.reduce((s, w) => s + w.intensity, 0) /
                   Math.max(count, 1) };
  }
  /* Shadow tuning from sun elevation + world: low sun gets a wider
     shadow camera and softer radius, bias tracks texel size so
     painted cards do not acne or peter-pan at any phase. */
  function shadowTuning(world, phase, stormAmount) {
    const w = LIGHT_WORLDS[world] || LIGHT_WORLDS.attack;
    const elevation = Math.sin(clamp(phase) * Math.PI);
    const extent = mix(7.5, 5.2, elevation);
    const texel = (extent * 2) / w.shadowMap;
    return {
      mapSize: w.shadowMap,
      camera: { left: -extent, right: extent, top: extent,
                bottom: -extent, near: 0.5, far: 26 },
      bias: -Math.max(texel * 0.9, 0.0003),
      normalBias: 0.02 + 0.03 * (1 - elevation),
      radius: 2 + Math.round(3 * (1 - elevation) + stormAmount * 2),
      darkness: clamp(0.82 - stormAmount * 0.3, 0.4, 0.9),
    };
  }
  /* Main entry: Rigs.lightAt(world, t[, opts]) -> params for the
     world's sun / hemisphere / fill, scene background + fog, renderer
     exposure, shadow setup, fort window glow and mood grades. */
  function lightAt(world, t, opts = {}) {
    if (!Number.isFinite(t)) t = 0;
    const w = LIGHT_WORLDS[world] || LIGHT_WORLDS.attack;
    const phase = opts.phase !== undefined ? clamp(opts.phase)
                                          : dayPhase(world, t);
    const storm = stormAt(world, t);
    const sunRgb = scaleRgb(rampColor(SUN_RAMP, phase), storm.dim);
    const skyRgb = mixRgb(rampColor(SKY_RAMP, phase),
                          hexRgb(0x5d6b7a), storm.amount * 0.55);
    const groundRgb = mixRgb(hexRgb(0x4a8a34), hexRgb(0x3a4a34),
                             storm.amount * 0.6 + phase * 0.18);
    const fogRgb = mixRgb(rampColor(FOG_RAMP, phase),
                          hexRgb(0x6b7684), storm.amount * 0.6);
    const elevation = Math.sin(clamp(phase) * Math.PI);
    const sunIntensity = w.sun * (0.55 + 0.5 * elevation) * storm.dim;
    const glow = w.windows ? windowGlow(t, phase, opts.windowCount)
                           : { dusk: 0, windows: [], mean: 0 };
    return {
      world: LIGHT_WORLDS[world] ? world : 'attack',
      phase,
      sun: {
        color: rgbHex(sunRgb), rgb: sunRgb, intensity: sunIntensity,
        position: sunPosition(phase, storm.amount),
        castShadow: true,
      },
      hemi: {
        sky: rgbHex(skyRgb), skyRgb, ground: rgbHex(groundRgb),
        groundRgb, intensity: w.hemi * (0.8 + 0.25 * elevation),
      },
      fill: {
        color: mixHex(0xbfe3ff, 0xffd9b0, phase * 0.65),
        intensity: w.fill * (1 - storm.amount * 0.35),
        position: vec(4.5, 3.2, 6),
      },
      background: rgbHex(skyRgb),
      fog: {
        color: rgbHex(fogRgb), rgb: fogRgb,
        near: mix(w.fog[0], w.fog[0] * 0.62, storm.amount),
        far: mix(w.fog[1], w.fog[1] * 0.66, storm.amount),
      },
      exposure: w.exposure * (1 - storm.amount * 0.05),
      shadow: shadowTuning(world, phase, storm.amount),
      windows: glow,
      mood: {
        storm: storm.amount,
        gust: storm.gust,
        warmth: clamp(phase * 0.8 + glow.dusk * 0.35),
        saturation: clamp(1 - storm.amount * 0.38, 0.55, 1),
        vignette: clamp(0.12 + storm.amount * 0.3 + glow.dusk * 0.1),
      },
    };
  }
  /* Adapter: apply lightAt params to existing lights. rig may carry
     {sun, hemi, fill, scene, renderer}; missing pieces are skipped,
     so a world can adopt the rig one light at a time. */
  function applyLight(rig, params) {
    if (!rig || !params) return params;
    if (rig.sun) {
      rig.sun.color.setHex(params.sun.color);
      rig.sun.intensity = params.sun.intensity;
      rig.sun.position.set(params.sun.position.x,
                           params.sun.position.y,
                           params.sun.position.z);
      rig.sun.castShadow = params.sun.castShadow;
      const sh = rig.sun.shadow;
      if (sh) {
        if (sh.mapSize.x !== params.shadow.mapSize) {
          sh.mapSize.set(params.shadow.mapSize,
                         params.shadow.mapSize);
          if (sh.map) { sh.map.dispose(); sh.map = null; }
        }
        Object.assign(sh.camera, params.shadow.camera);
        sh.camera.updateProjectionMatrix();
        sh.bias = params.shadow.bias;
        sh.normalBias = params.shadow.normalBias;
        sh.radius = params.shadow.radius;
      }
    }
    if (rig.hemi) {
      rig.hemi.color.setHex(params.hemi.sky);
      rig.hemi.groundColor.setHex(params.hemi.ground);
      rig.hemi.intensity = params.hemi.intensity;
    }
    if (rig.fill) {
      rig.fill.color.setHex(params.fill.color);
      rig.fill.intensity = params.fill.intensity;
      rig.fill.position.set(params.fill.position.x,
                            params.fill.position.y,
                            params.fill.position.z);
    }
    if (rig.scene && typeof THREE !== 'undefined') {
      rig.scene.background = new THREE.Color(params.background);
      rig.scene.fog = new THREE.Fog(params.fog.color, params.fog.near,
                                    params.fog.far);
    }
    if (rig.renderer) {
      rig.renderer.toneMappingExposure = params.exposure;
    }
    return params;
  }

  /* ============================ CAPTION =========================== */
  // Per-world caption baseline (fraction of frame height from top),
  // matching the world registry; captionStyle clamps around it.
  const WORLD_CAPTION_Y = {
    hook: 0.72, hunt: 0.70, attack: 0.835, rescue: 0.72,
    alone: 0.72, crawl: 0.74, river: 0.70, fort: 0.72,
  };
  // Words that carry the story beat and earn the emphasis pop.
  const EMPHASIS_WORDS = new Set([
    'bear', 'grizzly', 'dead', 'death', 'alone', 'crawled', 'crawl',
    'miles', '200', 'broken', 'torn', 'blood', 'river', 'fort',
    'alive', 'left', 'die', 'attacked', 'clawed', 'bit', 'knocked',
    'woke', 'no', 'never', 'back', 'life', '1823', 'august',
  ]);
  const FRAME_W = 1080;
  const FRAME_H = 1920;
  const SAFE = { left: 54, right: 54, top: 0.055, bottom: 0.925 };
  // Rough Arial-800 advance estimate so fit decisions need no canvas;
  // drawCaption re-measures exactly when a context is available.
  function estimateWordWidth(word, fontPx) {
    let units = 0;
    for (const ch of word) {
      if ('ilj.,!|\''.includes(ch)) units += 0.30;
      else if ('mwMW'.includes(ch)) units += 0.92;
      else if (ch >= 'A' && ch <= 'Z') units += 0.74;
      else if (ch >= '0' && ch <= '9') units += 0.60;
      else units += 0.56;
    }
    return units * fontPx;
  }
  function estimateTextWidth(words, fontPx, spacePx) {
    return words.reduce((sum, w) => sum + estimateWordWidth(w, fontPx),
                        0) + spacePx * Math.max(words.length - 1, 0);
  }
  // Largest font (<= base) whose estimated width fits the safe area.
  function fitFontSize(words, basePx = 66) {
    const maxWidth = FRAME_W - SAFE.left - SAFE.right;
    let size = basePx;
    while (size > 34 &&
           estimateTextWidth(words, size, size * 0.32) > maxWidth) {
      size -= 2;
    }
    return size;
  }
  function emphasisIndex(words) {
    let best = -1, bestScore = -1;
    words.forEach((word, i) => {
      const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
      let score = clean.length * 0.1;
      if (EMPHASIS_WORDS.has(clean)) score += 3 + i * 0.2;
      if (/[0-9]/.test(clean)) score += 1.5;
      if (word === word.toUpperCase() && clean.length > 2) score += 1;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    return best;
  }
  /* Word pop, pure in caption age: each word scales in with a small
     back-out overshoot, staggered left to right; the emphasis word
     pops a little larger and settles, never pulsing on a loop. */
  function wordPop(age, index, isEmphasis) {
    if (age === null || age === undefined) return 1;
    const local = clamp((age - index * 0.055) / 0.22);
    const base = 0.82 + 0.18 * backOut(local);
    const extra = isEmphasis ? 0.10 * Math.sin(clamp(age / 0.5) *
                                                Math.PI) : 0;
    return base + extra;
  }
  function captionAlpha(t, opts) {
    if (opts.start === undefined) return 1;
    const fadeIn = smooth(seg(t, opts.start, opts.start + 0.09));
    if (opts.end === undefined) return fadeIn;
    const fadeOut = 1 - smooth(seg(t, opts.end - 0.07, opts.end));
    return clamp(Math.min(fadeIn, fadeOut));
  }
  /* Keep the caption band clear of the face and hands. Inputs are
     NDC points (y up); the caption Y is a fraction from the top.
     If the band would cover a point, slide to the nearer clear side
     inside the safe area; face clearance wins over hand clearance. */
  function clearOfPoints(yFrac, bandHalf, points, priority) {
    let y = yFrac;
    for (const p of points) {
      if (!p) continue;
      const pointY = (1 - clamp(p.y, -1, 1)) / 2;
      const clear = bandHalf + (priority === 'face' ? 0.085 : 0.045);
      if (Math.abs(y - pointY) >= clear) continue;
      const below = pointY + clear;
      const above = pointY - clear;
      const fitsBelow = below <= SAFE.bottom;
      const fitsAbove = above >= SAFE.top;
      if (fitsBelow && (!fitsAbove || y >= pointY)) y = below;
      else if (fitsAbove) y = above;
      else y = clamp(y, SAFE.top, SAFE.bottom);
    }
    return y;
  }
  /* Main entry: Rigs.captionStyle(text, t, captionY[, opts]).
     captionY: per-world fraction from top (or pass opts.world).
     opts may carry {start, end, world, faceNdc, handsNdc, basePx}.
     Returns draw params only — white bold, black outline, per-word
     scale/emphasis, safe-area clamped centre in 1080x1920 px. */
  function captionStyle(text, t, captionY, opts = {}) {
    if (!Number.isFinite(t)) t = 0;
    const allWords = String(text || '').trim().split(/\s+/)
      .filter(Boolean);
    const words = allWords.slice(0, 3);
    const overflow = allWords.slice(3);
    const worldY = WORLD_CAPTION_Y[opts.world];
    const baseY = captionY !== undefined && captionY !== null
      ? captionY : (worldY !== undefined ? worldY : 0.72);
    const fontPx = fitFontSize(words.length ? words : [''],
                               opts.basePx ?? 66);
    const emph = emphasisIndex(words);
    const age = opts.start === undefined ? null : t - opts.start;
    const styled = words.map((word, i) => ({
      word,
      emphasis: i === emph,
      scale: wordPop(age, i, i === emph),
      fill: i === emph ? '#ffd98a' : '#ffffff',
      widthPx: estimateWordWidth(word, fontPx),
    }));
    const spacePx = fontPx * 0.32;
    const widthPx = estimateTextWidth(words, fontPx, spacePx);
    const bandHalf = (fontPx * 0.72) / FRAME_H;
    let y = clamp(baseY, SAFE.top + bandHalf, SAFE.bottom - bandHalf);
    y = clearOfPoints(y, bandHalf,
                      opts.faceNdc ? [opts.faceNdc] : [], 'face');
    y = clearOfPoints(y, bandHalf, opts.handsNdc || [], 'hand');
    y = clamp(y, SAFE.top + bandHalf, SAFE.bottom - bandHalf);
    return {
      text: words.join(' '),
      words: styled,
      overflow,
      visible: words.length > 0,
      alpha: captionAlpha(t, opts),
      fontPx,
      font: `800 ${fontPx}px Arial, Helvetica, sans-serif`,
      weight: 800,
      fill: '#ffffff',
      emphasisFill: '#ffd98a',
      outline: '#0b0e1a',
      outlinePx: Math.max(9, Math.round(fontPx * 0.23)),
      shadow: { color: 'rgba(0,0,0,.55)', blur: 10, offsetY: 4 },
      letterSpacingPx: 0.5,
      spacePx,
      widthPx,
      x: FRAME_W / 2,
      yFrac: y,
      y: y * FRAME_H,
      safe: { ...SAFE },
      frame: { width: FRAME_W, height: FRAME_H },
    };
  }
  /* Adapter: draw captionStyle params onto a 2-D context centred at
     (cx, cy) in that canvas's pixels, re-measuring each word so the
     per-word pop scales stay registered. Text only, no watermark. */
  function drawCaption(ctx, style, cx, cy) {
    if (!style || !style.visible || style.alpha <= 0) return style;
    ctx.save();
    ctx.globalAlpha = style.alpha;
    ctx.font = style.font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const widths = style.words.map(w =>
      ctx.measureText(w.word).width * w.scale);
    const total = widths.reduce((s, w) => s + w, 0) +
      style.spacePx * Math.max(style.words.length - 1, 0);
    let x = cx - total / 2;
    style.words.forEach((w, i) => {
      ctx.save();
      ctx.translate(x + widths[i] / 2, cy);
      ctx.scale(w.scale, w.scale);
      ctx.shadowColor = style.shadow.color;
      ctx.shadowBlur = style.shadow.blur;
      ctx.shadowOffsetY = style.shadow.offsetY;
      ctx.lineWidth = style.outlinePx;
      ctx.strokeStyle = style.outline;
      ctx.strokeText(w.word, -widths[i] / (2 * w.scale), 0);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = w.fill;
      ctx.fillText(w.word, -widths[i] / (2 * w.scale), 0);
      ctx.restore();
      x += widths[i] + style.spacePx;
    });
    ctx.restore();
    return style;
  }

  return {
    cameraAt, lightAt, captionStyle,
    applyCamera, applyLight, drawCaption,
    moves: MOVES, shots: SHOTS, impacts: IMPACTS,
    handheld, fovBreathing, smoothTarget, dampTarget,
    marginClamp, projectPoint, heroBounds,
    dayPhase, stormAt, windowGlow, shadowTuning,
    worldCaptionY: WORLD_CAPTION_Y, lightWorlds: LIGHT_WORLDS,
    fitFontSize, emphasisIndex, wordPop,
    noise1, noise2, easeIO, softClamp,
  };
})();
