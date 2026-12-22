'use strict';
/* Worlds — one world per place (GPT study worlds.mjs / story.mjs board
   discipline). Each world owns its scene group and prop list, so a prop
   cannot leak into another place: the rifle exists only in `attack`,
   the raft will exist only in `river`, and so on. Only `attack` is
   built for this sample; the rest are declared stubs with their own
   empty groups, caption Y, and planned props.
   pose(beat, camera) is a pure function of global time: it starts by
   resetting visibility, then enables only what the beat needs. */
const Worlds = (() => {
  const { clamp, mix, ease, keys, blink, random, bundle, frameCamera,
          blobShadow, V } = Paint;
  const ground = Wilderness.ground;
  const SAMPLE_START = 15.50;

  const registry = {
    hook:       { captionY: 0.72, built: true,
                  props: ['companions', 'departing-bear', 'injury-panels'] },
    hunt:       { captionY: 0.70, built: true, props: ['rifle'] },
    attack:     { captionY: 0.835, built: true,   // aligned with beats-a
                  props: ['rifle', 'mother-grizzly', 'cub-light', 'cub-dark'] },
    rescue:     { captionY: 0.72, built: true,
                  props: ['companions', 'dead-bear', 'rifle', 'gear-bundle'] },
    alone:      { captionY: 0.72, built: true,
                  props: ['distant-fort', 'mountains'] },
    crawl:      { captionY: 0.74, built: true,
                  props: ['splint', 'berries', 'wolves-meat', 'crutch'] },
    river:      { captionY: 0.70, built: true,
                  props: ['raft', 'river', 'crutch', 'paddle'] },
    fort:       { captionY: 0.72, built: true,
                  props: ['fort-gate', 'companions', 'crutch', 'palisade'] },
  };
  // Declared stubs: own scene group + prop list, nothing built yet.
  function stubWorld(name) {
    return {
      name,
      root: bundle(new THREE.Group(), 0, 0, 0, `world-${name}`),
      props: registry[name].props.slice(),
      captionY: registry[name].captionY,
      pose() { throw new Error(`world "${name}" is a stub, not built yet`); },
    };
  }

  /* ================= attack world (the sample) ================= */
  function buildAttack(scene) {
    const root = bundle(scene, 0, 0, 0, 'world-attack');
    const set = Wilderness.build(root);
    const hugh = Cast.makeHugh();
    // Volume lock: mother/cubs slightly smaller so the whole mother
    // (incl. rearing tail swing) fits the frame with margin and both
    // cub heads fit left of Hugh; painted fur/flank detail is cast.js.
    const bear = Cast.makeBear({ scale: 0.84, name: 'mother-grizzly' });
    const cubLight = Cast.makeBear({
      scale: 0.44, name: 'cub-light', headScale: 1.18, seed: 2101,
      body: '#a9763e', dark: '#7d5527', light: '#cfa15f', muzzle: '#e6c48c',
    });
    const cubDark = Cast.makeBear({
      scale: 0.40, name: 'cub-dark', headScale: 1.18, seed: 2202,
      // lifted a step so the dark cub reads against rock/grass shade,
      // still clearly darker than the light cub
      body: '#7d5026', dark: '#54341a', light: '#b0824c', muzzle: '#d3ab76',
    });
    const rifle = Cast.makeRifle();
    root.add(hugh.root, bear.root, cubLight.root, cubDark.root, rifle);
    const bearShadow = blobShadow(root, ground, 2.0, 0.85, 0.55);

    /* Dust / grass bursts: analytic gravity arcs + exp-decay opacity
       (woods.mjs powder), sprite pool seeded once. */
    const dustSheet = Paint.sheet(128);
    {
      const { oval, radial } = Paint.artist(dustSheet.ctx);
      oval(64, 64, 63, 63, radial(64, 64, 63,
        'rgba(255,255,255,.95)', 'rgba(255,255,255,.45)',
        'rgba(255,255,255,0)'));
    }
    const bursts = [
      { t0: 2.52, x: -0.60, z: 0.18, n: 26, col: 0xd8b57e, sp: 1.15, up: 2.0, life: 0.85, size: 0.30 },
      { t0: 4.68, x: -0.64, z: 0.18, n: 30, col: 0xd8b57e, sp: 1.3, up: 2.2, life: 0.9, size: 0.34 },
      { t0: 4.52, x: -0.28, z: 0.05, n: 14, col: 0x63d84a, sp: 0.8, up: 3.0, life: 0.7, size: 0.13 },
      { t0: 2.38, x: -0.30, z: 0.05, n: 12, col: 0x63d84a, sp: 0.7, up: 2.6, life: 0.65, size: 0.12 },
      { t0: 1.70, x: 1.00, z: -1.35, n: 12, col: 0xcbb083, sp: 0.8, up: 1.5, life: 0.6, size: 0.24 },
      { t0: 2.05, x: 0.75, z: -1.15, n: 12, col: 0xcbb083, sp: 0.8, up: 1.5, life: 0.6, size: 0.24 },
      { t0: 5.05, x: 0.15, z: -0.9, n: 14, col: 0xd8b57e, sp: 0.9, up: 1.7, life: 0.7, size: 0.26 },
      { t0: 6.02, x: -0.64, z: 0.18, n: 26, col: 0xd8b57e, sp: 1.2, up: 2.1, life: 0.85, size: 0.32 },
    ];
    const sprites = [];
    const sr = random(4242);
    for (const b of bursts) {
      for (let i = 0; i < b.n; i++) {
        const m = new THREE.Sprite(new THREE.SpriteMaterial({
          map: dustSheet.map, color: b.col, transparent: true, opacity: 0,
          depthWrite: false,
        }));
        m.renderOrder = 20;
        m.visible = false;
        root.add(m);
        sprites.push({ m, b, a: sr() * Math.PI * 2, v: 0.35 + sr() * 0.85,
                       up: 0.4 + sr() * 0.9, sz: 0.6 + sr() * 0.8 });
      }
    }
    /* Claw slash arcs beside Hugh's right shoulder/arm — never over his
       face/torso. Start high at the raised paw, sweep down-left with it. */
    const slash = bundle(root, -0.34, 0.88, 0.20, 'claw-slash');
    const slashMats = [];
    for (let i = 0; i < 3; i++) {
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const u = k / 8, a = mix(2.25, 0.55, u);
        pts.push(new THREE.Vector3(
          Math.cos(a) * (0.20 + i * 0.06) - i * 0.015,
          Math.sin(a) * (0.24 + i * 0.06), 0));
      }
      const geo = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts), 16, 0.016, 6);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
      });
      const tube = new THREE.Mesh(geo, mat);
      tube.renderOrder = 21;
      slash.add(tube);
      slashMats.push(mat);
    }
    slash.visible = false;
    /* Sweat drops off Hugh's head during the danger beats. */
    const sweat = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: dustSheet.map, color: 0x9fdcff, transparent: true, opacity: 0,
        depthWrite: false,
      }));
      m.scale.setScalar(0.065);
      m.renderOrder = 21;
      m.visible = false;
      root.add(m);
      sweat.push({ m, ph: i / 6, side: i % 2 ? 1 : -1 });
    }

    // Hand/foot target tracks (root space). Anticipation dips and
    // overshoot settles are baked into the values.
    const HANDS = [
      [0.0, [[-0.34, 0.92], [0.30, 0.96]]], [0.55, [[-0.32, 1.0], [0.30, 0.98]]],
      [1.15, [[-0.40, 1.18], [0.32, 1.04]]], [1.75, [[-0.44, 1.30], [0.34, 1.08]]],
      [2.22, [[-0.48, 1.46], [0.40, 1.38]]], [2.58, [[-0.50, 0.10], [0.50, 0.10]]],
      [3.05, [[-0.50, 0.09], [0.50, 0.09]]], [3.55, [[-0.40, 0.5], [0.38, 0.46]]],
      [3.95, [[-0.44, 1.28], [0.40, 1.24]]], [4.38, [[-0.46, 1.42], [0.42, 1.36]]],
      [4.72, [[-0.50, 0.10], [0.50, 0.10]]], [5.30, [[-0.52, 0.09], [0.52, 0.09]]],
      // repeated knockdown acted: push up off planted hands, throw
      // them up as the second swipe lands, plant again on the fall
      [5.72, [[-0.44, 0.42], [0.42, 0.38]]], [5.95, [[-0.48, 1.18], [0.44, 1.12]]],
      [6.18, [[-0.50, 0.10], [0.50, 0.10]]], [7.0, [[-0.50, 0.10], [0.50, 0.10]]],
    ];
    const FEET = [
      [0.0, [[-0.24, 0.05], [0.16, 0.05]]], [0.55, [[-0.10, 0.05], [0.26, 0.10]]],
      [1.15, [[-0.27, 0.05], [0.25, 0.05]]], [1.90, [[-0.30, 0.05], [0.27, 0.05]]],
      [2.30, [[-0.26, 0.16], [0.24, 0.05]]], [2.60, [[-0.40, 0.06], [0.38, 0.06]]],
      [3.10, [[-0.42, 0.06], [0.40, 0.06]]], [3.60, [[-0.28, 0.05], [0.24, 0.05]]],
      [3.95, [[-0.28, 0.05], [0.26, 0.05]]], [4.45, [[-0.26, 0.12], [0.24, 0.05]]],
      [4.75, [[-0.42, 0.06], [0.40, 0.06]]], [5.25, [[-0.44, 0.30], [0.38, 0.08]]],
      [5.65, [[-0.30, 0.05], [0.28, 0.05]]], [5.95, [[-0.26, 0.14], [0.30, 0.05]]],
      [6.18, [[-0.44, 0.32], [0.40, 0.08]]], [6.50, [[-0.42, 0.06], [0.42, 0.30]]],
      [6.85, [[-0.42, 0.06], [0.40, 0.06]]],
      [7.0, [[-0.42, 0.06], [0.40, 0.06]]],
    ];
    function trackPts(t, track) {
      if (t <= track[0][0]) return track[0][1];
      for (let i = 1; i < track.length; i++) {
        if (t <= track[i][0]) {
          const u = ease(track[i - 1][0], track[i][0], t);
          return track[i][1].map((p, k) => [
            mix(track[i - 1][1][k][0], p[0], u),
            mix(track[i - 1][1][k][1], p[1], u)]);
        }
      }
      return track[track.length - 1][1];
    }
    const pulse = (t, a, peak, b) =>
      t < peak ? ease(a, peak, t) : 1 - ease(peak, b, t);
    // Exp-decay recoil after a hit (analytic, seek-safe).
    const recoil = (t, t0, amp) => {
      const dt = t - t0;
      return dt < 0 ? 0 : Math.sin(17 * dt) * Math.exp(-5.2 * dt) * amp;
    };

    let lastCheck = { face: V(), hands: [V(), V()], contactError: 0 };

    function pose(beat, camera) {
      const rawT = clamp(beat.t - SAMPLE_START, 0, 7.7);
      // Warp choreography onto narration verbs: suddenly 1.60, charged
      // 2.13, bit 3.14, clawed 4.06, knocked down again 5.24-7.42.
      const t = keys(rawT, 0, 0, 1.60, 1.15, 2.30, 2.05, 3.20, 2.42,
                     3.90, 3.30, 4.35, 4.05, 4.75, 4.58, 5.60, 5.05, 7.70, 7.00);
      /* Per-shot visibility reset: everything off, then enable only
         what this beat needs. Nothing leaks between beats. */
      slash.visible = false;
      for (const s of sweat) s.m.visible = false;
      for (const s of sprites) s.m.visible = false;
      bear.root.visible = true;
      cubLight.root.visible = true;
      cubDark.root.visible = true;
      rifle.visible = true;
      set.fgLeft.visible = true;
      set.fgRight.visible = true;

      set.update(t, camera);

      /* ---- Hugh ---- */
      const hx = keys(t, 0, -0.44, 1.15, -0.44, 2.2, -0.50, 2.58, -0.62,
                      3.6, -0.58, 4.4, -0.56, 4.75, -0.66, 5.6, -0.64, 7, -0.66);
      // Two clear falls to the ground (bite ~2.55, claw ~4.7), struggle
      // up between them; seated facing camera, head above torso line.
      const hipY = keys(t, 0, 0.78, 1.15, 0.76, 2.25, 0.82, 2.58, 0.20,
                        2.78, 0.30, 2.95, 0.21, 3.55, 0.48, 3.95, 0.77,
                        4.42, 0.81, 4.75, 0.19, 4.95, 0.29, 5.15, 0.20,
                        5.72, 0.46, 5.95, 0.52, 6.18, 0.19, 6.38, 0.27,
                        6.60, 0.20, 7, 0.20);
      const walkBob = t < 1.15 ? Math.abs(Math.sin(t * 7.5)) * 0.035 : 0;
      const tremble = t > 1.3 ? Math.sin(t * 31) * 0.006 : 0;
      const hands = trackPts(t, HANDS);
      const feet = trackPts(t, FEET);
      const fear = keys(t, 0, 0.22, 0.8, 0.45, 1.3, 0.85, 1.7, 1, 7, 1);
      const plant = Math.max(ease(2.45, 2.62, t) * (1 - ease(3.3, 3.6, t)),
                             ease(4.6, 4.78, t) * (1 - ease(5.35, 5.62, t))
                             + ease(5.98, 6.18, t));
      const hughState = hugh.pose({
        t, x: hx + tremble, hipY: hipY + walkBob,
        lean: keys(t, 0, 0, 1.9, -0.04, 2.3, -0.10, 2.7, -0.05,
                   3.95, -0.03, 4.5, -0.09, 5, -0.05, 7, -0.04)
              - 0.13 * pulse(t, 2.42, 2.58, 2.95)
              - 0.13 * pulse(t, 4.55, 4.72, 5.1)
              - 0.13 * pulse(t, 5.82, 6.02, 6.45)
              + recoil(t, 2.55, 0.035) + recoil(t, 4.7, 0.035)
              + recoil(t, 6.05, 0.035),
        headTilt: Math.sin(t * 2.2) * 0.03
          + (t > 1.3 ? Math.sin(t * 17) * 0.018 : 0),
        headX: keys(t, 0, 0.02, 1.2, 0.05, 2.4, -0.03, 7, -0.02),
        hands, feet, fear, plant,
        gaze: keys(t, 0, 0.25, 0.9, 0.8, 1.4, 1, 7, 0.9),
        mouth: clamp(fear * (0.82 + 0.3 * pulse(t, 2.25, 2.5, 2.9)
                             + 0.3 * pulse(t, 4.4, 4.65, 5.05)
                             + 0.3 * pulse(t, 5.75, 5.98, 6.4))),
        blink: blink(t, 0.92, 3.08, 5.95) * (1 - fear * 0.55),
      }, camera);

      /* ---- rifle: gripped tangent to the black circle hand, dropped
              at the first knockdown ---- */
      const drop = ease(2.34, 2.60, t);
      const aim = keys(t, 0, -0.40, 1.15, -0.98, 1.9, -1.08, 2.3, -0.52,
                       2.5, 0.3);
      const grip = V(hx + hands[1][0], hands[1][1] + walkBob, 0.055);
      // Hand circle (r .062) sits tangent to the stock edge: rifle centre
      // line offset perpendicular by hand radius + stock half-width.
      const perp = V(Math.cos(aim), Math.sin(aim), 0);
      const held = grip.clone().addScaledVector(perp, 0.088);
      rifle.position.set(
        mix(held.x, 0.48, Math.sqrt(drop)),
        mix(held.y, 0.09, drop * drop) + Math.sin(drop * Math.PI) * 0.06,
        0.055 + drop * 0.38);
      rifle.rotation.z = mix(aim, -1.52, drop);

      /* ---- mother grizzly: emerge, charge, bite, rear, claw, advance.
              Staged right and behind Hugh (bz -2.5 -> -1.0 at the bite,
              back to -1.5 rearing so the tail swing stays in frame);
              snout/paw contact Hugh's shoulder/arm space only, never
              covering his face/torso/legs. Projected rear/tail stays
              inside ~0.90 NDC at every beat under the current camera,
              setup included; bite nose lands at his torso's right edge. */
      // Polish pass 2 contact staging: bite closes to bz -0.70 /
      // bx 0.72 so the snout reaches Hugh's shoulder (was a visible
      // gap at bz -1.02); claw rears at bz -1.08 so the raised paw
      // lands on him; a second lunge (5.95) acts the repeated
      // knockdown instead of a static seated hold.
      const bx = keys(t, 0, 1.12, 1.15, 1.00, 1.75, 0.88, 2.28, 0.76,
                      2.52, 0.72, 2.95, 0.82, 3.9, 0.56, 4.45, 0.58,
                      5.05, 0.72, 5.72, 0.68, 5.95, 0.56, 6.40, 0.74,
                      7, 0.76);
      const bz = keys(t, 0, -2.35, 1.15, -1.90, 1.75, -1.28, 2.28, -0.78,
                      2.95, -0.92, 3.9, -1.18, 4.45, -1.08, 5.05, -1.16,
                      5.72, -1.10, 5.95, -0.98, 6.40, -1.18, 7, -1.14);
      const running = pulse(t, 1.15, 1.45, 2.35);
      bear.root.position.set(bx, ground(bx, bz), bz);
      bear.pose({
        run: running, gallop: t * 11.5,
        // recoil kicks sync with Hugh's falls (bite 2.55, claw 4.70)
        bob: Math.sin(t * 2.6) * 0.012 + recoil(t, 2.54, 0.03)
             + recoil(t, 4.68, 0.025) + recoil(t, 6.0, 0.025),
        rear: keys(t, 0, 0, 3.15, 0, 3.85, 0.92, 4.30, 1, 4.72, 0.18,
                   5.1, 0, 5.55, 0, 5.85, 0.55, 6.08, 0.12, 6.4, 0, 7, 0),
        // swipes peak 4.64 and again 5.98 (repeated knockdown), as
        // the rear collapses and Hugh goes down each time
        swipe: keys(t, 0, 0, 4.36, 0, 4.64, 1, 4.98, 0.25, 5.3, 0,
                    5.72, 0, 5.98, 1, 6.28, 0.2, 6.55, 0, 7, 0),
        headX: -0.24 * pulse(t, 2.28, 2.48, 2.9)
               - 0.07 * pulse(t, 4.85, 5.15, 5.7) - 0.07 * running,
        headY: -0.26 * pulse(t, 2.28, 2.48, 2.9)
               + 0.06 * pulse(t, 5.6, 6.0, 6.6),
        headTilt: 0.18 * pulse(t, 2.28, 2.46, 2.85),
        // jaw gapes on approach, snaps shut across the bite contact
        // (gape peak 2.44 -> closed 2.56, recoil/fall at 2.55)
        jaw: 0.25 + 0.75 * Math.max(pulse(t, 2.22, 2.44, 2.56),
               pulse(t, 3.72, 4.08, 4.42), pulse(t, 4.85, 5.2, 5.8),
               pulse(t, 6.1, 6.45, 7.0)) + 0.25 * running,
      });
      bearShadow(bx + 0.05, bz, 0.75);

      /* ---- cubs: ON THE GROUND left-behind Hugh, in front of the
              left-back rock (z > -2.25) so neither is rock-occluded,
              heads left of Hugh's torso/head at every beat incl. seated.
              Light cub quadruped in front (z ~-1.3); dark cub behind
              (z ~-2.15) rearing startled, head stacked above the light
              cub's — the two read distinct light/dark throughout, never
              on the mother's back, never occluding Hugh/mother (both
              behind Hugh's plane). They retreat a step left as Hugh
              falls toward them. ---- */
      // Polish pass 2: both cubs grounded and separated in depth and
      // height, heads clear left of Hugh (never behind him), noses
      // inside the closer camera. Light cub front (z -0.82) rears a
      // little; dark cub back-left (z -1.95) rears higher so its head
      // stacks above/behind the light cub's — two readable cubs.
      const cubRun = 0.45 * pulse(t, 1.3, 1.7, 2.6);
      const cubAX = keys(t, 0, -0.88, 1.3, -0.90, 2.6, -0.93, 4.45, -0.94,
                         7, -0.95);
      const cubAZ = keys(t, 0, -0.86, 2.6, -0.82, 7, -0.80);
      cubLight.root.position.set(cubAX,
        ground(cubAX, cubAZ)
          + Math.abs(Math.sin(t * 6.2)) * 0.03 * cubRun, cubAZ);
      cubLight.pose({ run: cubRun, gallop: t * 9 + 2,
        jaw: 0.45 + 0.3 * Math.sin(t * 5),
        headY: 0.05 * Math.sin(t * 6.2),
        rear: keys(t, 0, 0.22, 1.3, 0.34, 2.6, 0.40, 4.45, 0.36,
                   5.6, 0.44, 7, 0.40) });
      const cubBX = keys(t, 0, -1.08, 1.3, -1.10, 2.6, -1.13, 4.45, -1.14,
                         7, -1.15);
      const cubBZ = keys(t, 0, -2.00, 2.6, -1.95, 7, -1.92);
      cubDark.root.position.set(cubBX,
        ground(cubBX, cubBZ)
          + Math.abs(Math.sin(t * 7.1 + 1.4)) * 0.03 * cubRun, cubBZ);
      cubDark.pose({ run: cubRun, gallop: t * 10 + 5,
        jaw: 0.4 + 0.3 * Math.cos(t * 4.4),
        headY: 0.05 * Math.cos(t * 7.1),
        rear: keys(t, 0, 0.42, 1.3, 0.56, 2.6, 0.64, 3.9, 0.58,
                   5.05, 0.62, 7, 0.60) });

      /* ---- fx: analytic dust arcs, slash, sweat ---- */
      for (const s of sprites) {
        const dt = t - s.b.t0;
        if (dt < 0 || dt > s.b.life) continue;
        const u = dt / s.b.life;
        s.m.visible = true;
        const d = dt * s.b.sp * s.v;
        s.m.position.set(
          s.b.x + Math.cos(s.a) * d,
          ground(s.b.x, s.b.z) + 0.1 + s.b.up * s.up * dt - 2.4 * dt * dt,
          s.b.z + Math.sin(s.a) * d * 0.4);
        const sc = s.b.size * s.sz * (0.5 + u * 1.5);
        s.m.scale.set(sc, sc, 1);
        s.m.material.opacity = 0.75 * Math.exp(-2.2 * u)
          * ease(0, 0.12, u);
      }
      // Slash peaks with the paw contact (swipe peak 4.64), holds
      // through the knockdown, arcs near-full opacity so they read
      // against the grass; sweep follows the paw down-left.
      const slashU = Math.max(pulse(t, 4.38, 4.62, 4.94),
                              pulse(t, 5.72, 5.96, 6.26));
      if (slashU > 0.01) {
        slash.visible = true;
        slashMats.forEach((mat, i) => {
          mat.opacity = slashU * (1.0 - i * 0.08);
        });
        const sweep = t < 5.3 ? ease(4.38, 4.66, t)
                              : ease(5.72, 6.0, t);
        slash.rotation.z = -0.55 * sweep;
        slash.position.x = -0.34 - 0.18 * sweep;
        slash.position.y = 0.88 - 0.20 * sweep;
      }
      if (t > 1.35) {
        for (const s of sweat) {
          const u = (t * 0.55 + s.ph) % 1;
          s.m.visible = true;
          s.m.position.set(hx + s.side * (0.30 + u * 0.30),
            hipY + 1.10 - u * 0.38, 0.16);
          s.m.material.opacity = 0.85 * (1 - u) * ease(0, 0.15, u);
        }
      }

      /* ---- camera: one continuous smooth dolly (slow start, soft
              stop), target derived from Hugh's head, gentle contact
              push-ins + exp-decay shake at the knockdowns ---- */
      // Polish pass 2: closer and much lower with the target raised
      // (pitch up) so the foreground grass band drops out of the
      // lower third, the action reads bigger, and feet land near
      // 80% of frame height; cub noses and bear tail stay in frame.
      const cu = ease(0, 7.7, rawT);
      const push = pulse(t, 2.30, 2.55, 3.10) * 0.10
                 + pulse(t, 4.45, 4.70, 5.30) * 0.10
                 + pulse(t, 5.80, 6.02, 6.45) * 0.08;
      const shake = recoil(t, 2.55, 0.012) + recoil(t, 4.72, 0.012)
                  + recoil(t, 6.05, 0.012);
      const camPos = V(mix(0.12, 0.08, cu),
                       mix(0.70, 0.66, cu) + shake,
                       mix(6.18, 5.92, cu) - push);
      const head = hughState.headWorld;
      const camAt = V(head.x * 0.25 + 0.02, mix(1.46, 1.42, cu), 0);
      frameCamera(camera, camAt, camPos, 46);

      lastCheck = {
        face: head.clone(),
        hands: hughState.handWorld.map(h => h.clone()),
        contactError: hughState.contactError,
        plant,
      };
      return registry.attack.captionY;
    }

    return {
      name: 'attack', root, props: registry.attack.props.slice(),
      captionY: registry.attack.captionY, pose,
      checks(camera) {
        const face = lastCheck.face.clone().project(camera);
        const hands = lastCheck.hands.map(h => h.clone().project(camera));
        return {
          face: { x: face.x, y: face.y, z: face.z },
          hands: hands.map(h => ({ x: h.x, y: h.y, z: h.z })),
          contactError: lastCheck.contactError,
          plant: lastCheck.plant,
        };
      },
    };
  }

  const builders = {
    attack: buildAttack,
    hook: scene => BeatsA.buildHook(scene),
    hunt: scene => BeatsA.buildHunt(scene),
    rescue: scene => BeatsA.buildRescue(scene),
    alone: scene => BeatsB.buildAlone(scene),
    crawl: scene => BeatsB.buildCrawl(scene),
    river: scene => BeatsC.buildRiver(scene),
    fort: scene => BeatsC.buildFort(scene),
  };
  function build(name, scene) {
    if (!registry[name]) throw new Error(`unknown world "${name}"`);
    return builders[name] ? builders[name](scene) : stubWorld(name);
  }
  return { registry, build, SAMPLE_START };
})();
