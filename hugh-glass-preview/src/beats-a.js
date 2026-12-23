'use strict';
/* BeatsA — Agent A worlds: hook (T1, 0.00-11.35), hunt (T2a,
   11.35-15.50), rescue/abandon (T3, 23.20-31.52).
   PAINTED-CANVAS LOCK: all character/prop detail is canvas-painted
   panels (Paint.sheet/artist/panel, alphaTest, renderOrder coat 1 /
   limbs 1.5 / hands-boots 2 / head 3 / face 4) inside real 3D
   Wilderness sets; no 3D-modeled detail, no style switch.
   Black circle hands, face front/three-quarter every frame, hero
   fully in frame upright-readable, era 1823 only, pose is a pure
   function of beat.t (global seconds), per-shot visibility reset,
   analytic Wilderness.ground contact, smooth camera fov 44.
   Each build(scene) returns {name, root, props, captionY,
   pose(beat, camera) -> captionY, checks(camera)} mirroring
   worlds.js attack. Coordinator wires timeline/worlds/index. */
const BeatsA = (() => {
  const { clamp, mix, ease, keys, blink, random, bundle, frameCamera,
          blobShadow, V } = Paint;
  const ground = Wilderness.ground;
  const pulse = (t, a, peak, b) =>
    t < peak ? ease(a, peak, t) : 1 - ease(peak, b, t);

  /* ---------- shared choreography helpers ---------- */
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
  const blendPts = (a, b, u) => a.map((p, k) => [
    mix(p[0], b[k][0], u), mix(p[1], b[k][1], u)]);
  /* Sideways walk cycle, face stays front: feet stride along x with
     alternating lifts, arms swing opposite. Pure function of phase. */
  function walkPose(phase, hipY, amp = 1) {
    const s = Math.sin(phase), c = Math.cos(phase);
    return {
      hands: [[-0.44 + 0.17 * s * amp, hipY + 0.10 + 0.05 * Math.abs(c) * amp],
              [0.44 - 0.17 * s * amp, hipY + 0.10 + 0.05 * Math.abs(s) * amp]],
      feet: [[-0.18 + 0.27 * s * amp, 0.05 + 0.16 * Math.max(0, c) * amp],
             [0.18 - 0.27 * s * amp, 0.05 + 0.16 * Math.max(0, -c) * amp]],
      bob: Math.abs(Math.sin(phase)) * 0.035 * amp,
    };
  }
  function layer(parent, map, w, h, x, y, z, order) {
    const part = Paint.panel(map, w, h, parent, x, y, z, false);
    part.renderOrder = order;
    part.material.depthWrite = false;
    return part;
  }

  /* ---------- attack staging fix: rifle + cubs ----------
     The attack world itself lives in worlds.js (buildAttack), but
     its rifle/cub staging is owned here so the hunt carry, the
     attack drop, and the rescue pickup all agree on one rest
     pose. Coordinator wiring in worlds.js buildAttack pose():
       const rp = BeatsA.attackRiflePose(t, hx, hands[1], walkBob);
       rifle.position.set(rp.x, rp.y, rp.z);
       rifle.rotation.z = rp.rot;
       const cubs = BeatsA.attackCubStage(t);
       cubLight.root.position.set(cubs[0].x, cubs[0].y, cubs[0].z);
       cubLight.pose(cubs[0].pose);
       cubDark.root.position.set(cubs[1].x, cubs[1].y, cubs[1].z);
       cubDark.pose(cubs[1].pose);
     replacing the old drop mix (which flew the rifle right into
     the bear's legs, muzzle under her belly, rotation -1.52) and
     the old cub tracks (left-behind Hugh, one cub hidden behind
     him/rock with only a snout showing). t is attack-local
     choreography time (0..7), same clock worlds.js already uses.
     Poses.rifleDrop/rifleHeld in poses.js are the same math for
     other beats; this copy stays loader-order independent. */
  const RIFLE_REST = { x: -0.12, z: 0.42, rot: 1.50 };
  const rifleRestY = () => ground(RIFLE_REST.x, RIFLE_REST.z) + 0.075;
  /* Held rifle: black-circle hand (r 0.062) tangent to the stock
     edge — centre line offset perpendicular to aim by 0.088, so
     the hand visibly grips the stock, never clips, never floats. */
  function rifleHeldPose(handX, handY, aim, z = 0.055) {
    return {
      x: handX + Math.cos(aim) * 0.088,
      y: handY + Math.sin(aim) * 0.088,
      z, rot: aim, held: true,
    };
  }
  /* Attack rifle: gripped with hand contact through the brace
     (aim clamped so the muzzle never swings up toward the bear),
     released at the bite (t 2.42) as Hugh's hand plunges, then a
     ballistic drop knocked LEFT, away from the mother: gravity
     fall, two dirt bounces with friction, rotation settling to
     rest rot 1.50 (muzzle pointing left, butt at x ~0.40, whole
     rifle in the foreground lane z 0.42 while the bear works at
     z -0.78..-1.18 — it can never intersect or lean on her body).
     Ends exactly on RIFLE_REST, the pose rescue picks it up from. */
  function attackRiflePose(t, hx, handR, walkBob = 0) {
    const releaseT = 2.42;
    const aim = keys(t, 0, -0.40, 1.15, -0.98, 1.90, -1.08,
                     2.30, -0.62, releaseT, -0.55);
    const held = rifleHeldPose(hx + handR[0], handR[1] + walkBob, aim);
    if (t < releaseT) return held;
    const dt = t - releaseT;
    const rel = { x: -0.035, y: 0.62, z: 0.055, rot: -0.55 };
    const restY = rifleRestY();
    const grav = 7.0;
    const vx0 = -0.45;
    const vy0 = 0.25;
    const dropH = rel.y - restY;
    const tHit = (vy0 + Math.sqrt(vy0 * vy0 + 2 * grav * dropH)) / grav;
    let x;
    let y;
    let bounces = 0;
    if (dt < tHit) {
      x = rel.x + vx0 * dt;
      y = rel.y + vy0 * dt - 0.5 * grav * dt * dt;
    } else {
      let remain = dt - tHit;
      let vx = vx0 * 0.45;
      let vy = Math.sqrt(vy0 * vy0 + 2 * grav * dropH) * 0.34;
      x = rel.x + vx0 * tHit;
      y = restY;
      while (remain > 0 && vy > 0.20 && bounces < 3) {
        const arc = 2 * vy / grav;
        if (remain < arc) {
          x += vx * remain;
          y = restY + vy * remain - 0.5 * grav * remain * remain;
          remain = 0;
        } else {
          x += vx * arc;
          remain -= arc;
          vx *= 0.45;
          vy *= 0.42;
          bounces += 1;
        }
      }
      if (remain > 0) {
        x = mix(x, RIFLE_REST.x, (1 - Math.exp(-3.2 * remain)) * 0.85);
        y = restY;
      }
    }
    const settled = dt > tHit + 1.1;
    const rock = dt > tHit
      ? Math.sin(16 * (dt - tHit)) *
        Math.exp(-5.5 * (dt - tHit)) * 0.10
      : 0;
    const rot = settled ? RIFLE_REST.rot
      : mix(rel.rot, RIFLE_REST.rot, ease(0, tHit + 0.30, dt)) + rock;
    const z = mix(rel.z, RIFLE_REST.z, ease(0, tHit + 0.45, dt));
    /* Blend the first 0.06s from the live held pose so the
       release has no pop if the hand track is retimed. */
    const blend = ease(releaseT, releaseT + 0.06, t);
    return {
      x: settled ? RIFLE_REST.x : mix(held.x, x, blend),
      y: settled ? restY : Math.max(mix(held.y, y, blend), restY),
      z: mix(held.z, z, blend),
      rot: mix(held.rot, rot, blend),
      held: false, bounces, settled,
    };
  }
  /* Attack cubs restaged BEHIND/SIDE of the mother, on the
     ground, fully visible at setup: pale cub low and quadruped
     at her right flank in a nearer lane (x 1.30, z -1.65, in
     front of her tail silhouette so nothing hides it), dark cub
     behind-right (x 1.78, z -2.45, on the higher
     ground there rather than the -0.18 dip at z -3.00) rearing so its head/chest
     stack above the pale cub's back — two distinct animals by
     colour, depth, and height. Both startle a step right/back
     as she charges left toward Hugh and stay in the right
     background for the whole attack: x >= 1.30 against Hugh at
     x -0.44..-0.66, so they never occlude him, and their lane
     stays clear of the mother's charge path (bx 1.12 -> 0.56,
     bz -2.35 -> -0.78). Feet stay on analytic ground; only a
     small startle hop lifts them, scaled by the run amount. */
  function attackCubStage(t) {
    const startle = pulse(t, 1.30, 1.70, 2.60);
    const lightX = keys(t, 0, 1.30, 1.30, 1.32, 2.60, 1.38, 7, 1.42);
    const lightZ = keys(t, 0, -1.65, 2.60, -1.76, 7, -1.80);
    const darkX = keys(t, 0, 1.78, 1.30, 1.80, 2.60, 1.84, 7, 1.86);
    const darkZ = keys(t, 0, -2.45, 2.60, -2.52, 7, -2.55);
    const hopL = Math.abs(Math.sin(t * 6.2)) * 0.03 * startle;
    const hopD = Math.abs(Math.sin(t * 7.1 + 1.4)) * 0.03 * startle;
    return [
      { x: lightX, y: ground(lightX, lightZ) + hopL, z: lightZ,
        pose: { run: 0.45 * startle, gallop: t * 9 + 2,
          jaw: 0.45 + 0.3 * Math.sin(t * 5),
          headY: 0.05 * Math.sin(t * 6.2),
          rear: keys(t, 0, 0.10, 1.30, 0.16, 2.60, 0.20, 7, 0.16) } },
      { x: darkX, y: ground(darkX, darkZ) + hopD, z: darkZ,
        pose: { run: 0.45 * startle, gallop: t * 10 + 5,
          jaw: 0.40 + 0.3 * Math.cos(t * 4.4),
          headY: 0.06 + 0.05 * Math.cos(t * 7.1),
          rear: keys(t, 0, 0.55, 1.30, 0.64, 2.60, 0.68, 7, 0.64) } },
    ];
  }

  /* World shell: own root + Wilderness set + projected checks.
     Foreground corner grass clumps stay hidden in these worlds.
     Polish pass 2 (0.30s proofs): cameras closer and lower with the
     target raised (pitch up), so feet land near 80% of frame height,
     the near grass band (z>2) drops to the bottom edge instead of
     filling the lower third, and captions at captionY 0.835 clear
     the boots instead of sitting on them.
     Framing rule (correction pass): every named actor fully inside
     |NDC x| <= ~0.88 with margin while they are meant to be read;
     only entrances/exits cross an edge, and only while leaving. */
  function shell(scene, name, captionY, props) {
    const root = bundle(scene, 0, 0, 0, `world-${name}`);
    const set = Wilderness.build(root);
    let last = { face: V(), hands: [V(), V()], contactError: 0, plant: 0 };
    return {
      root, set, captionY,
      reset() { set.fgLeft.visible = false; set.fgRight.visible = false; },
      finish(state, plant) {
        last = { face: state.headWorld.clone(),
                 hands: state.handWorld.map(h => h.clone()),
                 contactError: state.contactError, plant };
      },
      result(pose) {
        return {
          name, root, props: props.slice(), captionY, pose,
          checks(camera) {
            const face = last.face.clone().project(camera);
            const hands = last.hands.map(h => h.clone().project(camera));
            return {
              face: { x: face.x, y: face.y, z: face.z },
              hands: hands.map(h => ({ x: h.x, y: h.y, z: h.z })),
              contactError: last.contactError,
              plant: last.plant,
            };
          },
        };
      },
    };
  }
  const frame = (camera, atX, atY, px, py, pz) =>
    frameCamera(camera, V(atX, atY, 0), V(px, py, pz), 44);

  /* ---------- painted injury / gear / fx panels ---------- */
  // Torn collar flap: jagged buckskin + dark tear, readable, not gore.
  function tornCollarTexture() {
    const { ctx: c, map } = Paint.sheet(512);
    const { path, line, linear, furStrokes } = { ...Paint.artist(c),
      furStrokes: Paint.furStrokes };
    const flap = path(
      'M120 90 L330 60 L420 150 L350 210 L430 300 L300 330 L340 440 ' +
      'L190 400 L150 470 L110 320 L60 380 L95 210 L45 260 Z',
      linear(60, 60, 440, 470, '#b5772e', '#8a5518', '#5d3a10'),
      Paint.INK, 16);
    furStrokes(c, flap, 50, 60, 390, 410, 320, 4101,
      ['rgba(46,28,10,.55)', 'rgba(255,224,170,.4)'], 34, 1.4);
    path('M150 150 L320 190 L240 300 L330 390 L190 360 L230 250 Z',
         '#6e2a1e', Paint.INK, 12);                  // torn-open shadow
    line('M150 150 L240 300 L190 360', '#e8dcc0', 13); // pale torn edge
    line('M320 190 L240 300 L330 390', '#e8dcc0', 11);
    for (let i = 0; i < 4; i++) {                     // claw slashes
      const x = 140 + i * 72;
      line(`M${x} 110 Q${x + 46} 250 ${x + 8} 420`, '#3a2410', 15);
    }
    return map;
  }
  // Torn back panel shown BESIDE the torso: jagged costume piece with
  // three pale curved rib arcs — stylized cue, never over the face.
  function tornBackTexture() {
    const { ctx: c, map } = Paint.sheet(512, 640, 512);
    const { path, line, linear } = Paint.artist(c);
    const panelPath = path(
      'M110 60 L360 40 L450 140 L380 220 L460 340 L350 400 L410 540 ' +
      'L240 580 L270 470 L130 540 L95 380 L45 440 L80 250 L40 300 Z',
      linear(50, 40, 460, 580, '#c98a3e', '#96601f', '#66400f'),
      Paint.INK, 18);
    Paint.furStrokes(c, panelPath, 45, 40, 420, 540, 460, 4202,
      ['rgba(46,28,10,.55)', 'rgba(255,224,170,.38)'], 38, 1.4);
    path('M140 150 L370 130 L400 430 L180 470 L120 300 Z',
         '#5d2a16', Paint.INK, 14);                  // torn opening
    for (let i = 0; i < 3; i++) {                     // rib arcs
      const y = 205 + i * 88;
      line(`M168 ${y} Q262 ${y + 58} 372 ${y - 6}`, '#f3ead2', 30);
      line(`M168 ${y} Q262 ${y + 58} 372 ${y - 6}`, Paint.INK, 6);
    }
    line('M140 150 L180 470 M370 130 L400 430', '#e8dcc0', 12);
    return map;
  }
  function injuryPanels(hugh) {
    const collar = layer(hugh.root, tornCollarTexture(),
                         0.34, 0.34, 0.24, 0.60, 0.10, 2.6);
    collar.rotation.z = -0.35;
    const back = layer(hugh.root, tornBackTexture(),
                       0.40, 0.50, 0.56, 0.40, -0.05, 0.9);
    back.rotation.z = 0.10;
    return { collar, back };
  }
  // Gear bundle: rolled blanket, pack, powder horn, pouch, rope coil.
  function gearBundle(parent) {
    const { ctx: c, map } = Paint.sheet(640, 512, 640);
    const { oval, path, line, rect, linear, seam } = Paint.artist(c);
    const pack = path(
      'M150 190 Q320 130 490 190 L520 430 Q320 480 120 430 Z',
      linear(130, 150, 520, 460, '#7a5a34', '#5d4222', '#402c12'),
      Paint.INK, 18);
    Paint.furStrokes(c, pack, 125, 140, 400, 335, 420, 4303,
      ['rgba(36,22,8,.5)', 'rgba(232,205,160,.35)'], 36, 1.35);
    path('M150 280 L495 280 L505 360 L140 360 Z', '#4e3421',
         Paint.INK, 12);                              // pack strap band
    seam('M160 300 L490 300 M155 340 L495 340', 6, '#e8c98f', 14);
    oval(320, 320, 34, 34, '#d9a441', Paint.INK, 10); // buckle
    const roll = rect(105, 78, 430, 118, 58,
      linear(105, 78, 535, 196, '#a83a32', '#7e2a24', '#5d1e18'),
      Paint.INK, 18);                                // rolled blanket
    for (let i = 0; i < 5; i++) {
      const x = 175 + i * 76;
      line(`M${x} 84 L${x} 190`, 'rgba(232,220,192,.8)', 17);
    }
    oval(140, 137, 42, 56, '#e8dcc0', Paint.INK, 13); // roll end spiral
    oval(140, 137, 24, 34, '#a83a32', Paint.INK, 9);
    oval(140, 137, 10, 15, '#e8dcc0');
    void roll;
    for (const x of [215, 430]) {                     // lashing ropes
      line(`M${x} 66 L${x} 452`, '#c9a86a', 15);
      line(`M${x} 66 L${x} 452`, Paint.INK, 4);
    }
    const horn = path(
      'M512 250 Q580 310 562 410 Q548 466 498 468 Q472 408 486 338 ' +
      'Q496 282 512 250 Z',
      linear(480, 250, 580, 470, '#e8dcc0', '#c9b183', '#a68d5c'),
      Paint.INK, 13);                                // powder horn
    Paint.furStrokes(c, horn, 475, 250, 110, 220, 110, 4305,
      ['rgba(110,84,44,.5)', 'rgba(255,246,220,.5)'], 32, 1.3);
    oval(516, 258, 26, 19, '#6e4520', Paint.INK, 9);
    path('M86 300 Q150 282 168 340 Q176 420 112 438 Q58 420 62 356 ' +
         'Q66 314 86 300 Z', '#6e4520', Paint.INK, 13); // pouch
    line('M70 348 Q116 368 164 348', '#e8c98f', 8);
    for (let i = 0; i < 3; i++) {                     // rope coil
      oval(118, 452 - i * 4, 62 - i * 13, 30 - i * 5, null,
           '#c9a86a', 13);
    }
    const g = bundle(parent, 0, 0, 0, 'gear-bundle');
    layer(g, map, 0.62, 0.50, 0, 0, 0, 1.8);
    return g;
  }
  function flashTexture() {
    const { ctx: c, map } = Paint.sheet(512);
    const { path, oval, radial } = Paint.artist(c);
    let d = '';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 ? 92 : 238;
      d += `${i ? 'L' : 'M'}${256 + Math.cos(a) * r} ` +
           `${256 + Math.sin(a) * r * 0.72} `;
    }
    path(d + 'Z', radial(256, 256, 245, '#ffffff', '#ffd94a',
                         'rgba(255,120,30,.85)', 'rgba(255,80,20,0)'));
    oval(256, 256, 74, 56, '#ffffff');
    return map;
  }
  function smokePool(root, n, seed) {
    const sh = Paint.sheet(128);
    const { oval, radial } = Paint.artist(sh.ctx);
    oval(64, 64, 63, 63, radial(64, 64, 63,
      'rgba(255,255,255,.95)', 'rgba(255,255,255,.45)',
      'rgba(255,255,255,0)'));
    const r = random(seed);
    const sprites = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: sh.map, color: 0xd8d4cc, transparent: true, opacity: 0,
        depthWrite: false,
      }));
      m.renderOrder = 20;
      m.visible = false;
      root.add(m);
      sprites.push({ m, a: r() * Math.PI * 2, v: 0.3 + r() * 0.8,
                     up: 0.5 + r() * 0.9, sz: 0.6 + r() * 0.9 });
    }
    return sprites;
  }

  /* ================= hook: T1 injuries, 0.00-11.35 ================= */
  function buildHook(scene) {
    const W = shell(scene, 'hook', 0.835,
      ['hugh-injured', 'dead-bear', 'companion-0', 'companion-1',
       'torn-collar', 'torn-back-panel']);
    const hugh = Cast.makeHugh();
    const inj = injuryPanels(hugh);
    // Polish pass 3: the hook bear is the same carcass as the rescue
    // end (same spot, head toward Hugh), collapsed dead for the
    // whole beat. It no longer gallops off at 1.80-2.70 like a
    // corpse disappearing.
    const bear = Cast.makeBear({ scale: 0.84, name: 'dead-bear',
                                 headScale: 1.12 });
    const c0 = Companions.makeCompanion(0);
    const c1 = Companions.makeCompanion(1);
    W.root.add(hugh.root, bear.root, c0.root, c1.root);
    const bearShadow = blobShadow(W.root, ground, 2.0, 0.85, 0.5);

    const HUGH_HANDS = [
      [0, [[-0.50, 0.10], [0.50, 0.10]]],
      [4.05, [[-0.50, 0.10], [0.50, 0.10]]],
      [4.55, [[-0.50, 0.10], [0.30, 0.70]]],   // hand to torn throat
      [5.45, [[-0.50, 0.10], [0.32, 0.66]]],
      [5.95, [[-0.50, 0.10], [0.50, 0.10]]],
      [8.45, [[-0.50, 0.10], [0.50, 0.10]]],
      [9.15, [[-0.50, 0.10], [0.58, 0.82]]],   // reaches after them
      [9.85, [[-0.50, 0.10], [0.52, 0.55]]],
      [10.45, [[-0.50, 0.10], [0.50, 0.10]]],
      [11.35, [[-0.50, 0.10], [0.50, 0.10]]],
    ];
    const C0_HANDS = [
      [0, [[-0.52, 1.28], [0.46, 1.16]]],      // flinch, palms up
      [2.45, [[-0.50, 1.05], [0.44, 0.98]]],
      [3.15, [[-0.46, 0.72], [0.40, 0.68]]],   // lean in, look at leg
      [4.30, [[-0.48, 0.95], [0.24, 1.52]]],   // hand to own mouth
      [5.80, [[-0.52, 1.18], [0.52, 1.18]]],   // recoil at ribs
      [8.30, [[-0.46, 0.98], [0.46, 0.98]]],
      [11.35, [[-0.46, 0.98], [0.46, 0.98]]],
    ];
    const C1_HANDS = [
      [0, [[-0.48, 1.08], [0.50, 1.22]]],
      [2.45, [[-0.44, 0.88], [0.42, 0.82]]],
      [3.15, [[-0.42, 0.60], [0.38, 0.56]]],
      [4.30, [[-0.20, 1.30], [0.46, 0.82]]],   // hand to own mouth
      [5.80, [[-0.50, 1.00], [0.50, 1.00]]],
      [8.30, [[-0.44, 0.82], [0.44, 0.82]]],
      [11.35, [[-0.44, 0.82], [0.44, 0.82]]],
    ];

    function pose(beat, camera) {
      const t = clamp(beat.t, 0, 11.35);
      W.reset();
      hugh.root.visible = true;
      c0.root.visible = t < 10.75;
      c1.root.visible = t < 10.75;
      bear.root.visible = true;   // carcass stays the whole hook
      inj.collar.visible = true;
      inj.back.visible = true;
      W.set.update(t, camera);

      /* Hugh seated battered, face front, sentence by sentence. */
      const legPulse = pulse(t, 2.60, 3.25, 3.95);
      const throatPulse = pulse(t, 4.05, 4.80, 5.70);
      const ribPulse = pulse(t, 5.97, 6.85, 8.05);
      const plant = 1 - 0.95 * Math.max(throatPulse,
                        pulse(t, 8.55, 9.20, 10.30));
      const tremble = Math.sin(t * 27) * 0.005 * (1 - ease(8.4, 10.6, t));
      const state = hugh.pose({
        t, x: -0.30 + tremble, hipY: 0.20,
        lean: -0.03 - 0.05 * ribPulse,
        torsoTilt: 0.05 * ribPulse,
        headTilt: 0.05 * throatPulse + Math.sin(t * 1.7) * 0.02,
        headX: 0.04 * throatPulse,
        hands: trackPts(t, HUGH_HANDS),
        feet: [[-0.40, 0.06],
               [0.37, 0.15 + 0.17 * legPulse +
                      Math.sin(t * 19) * 0.02 * legPulse]],
        bootTilt: [0, 0.45 + 0.45 * legPulse],
        fear: keys(t, 0, 0.92, 5.9, 0.85, 8.4, 0.72, 10.6, 0.42,
                   11.35, 0.36),
        gaze: keys(t, 0, 0.85, 2.4, 0.55, 2.9, 0.15, 4.3, 0.3,
                   6.2, 0.45, 8.8, 0.75, 10.2, 0.25, 11.35, 0.05),
        down: Math.max(0.85 * legPulse, 0.35 * ribPulse,
                       0.75 * ease(9.9, 11.1, t)),
        mouth: clamp(0.55 + 0.4 * throatPulse + 0.25 * legPulse
                     - 0.45 * ease(9.6, 11.2, t)),
        blink: clamp(blink(t, 1.9, 5.75, 8.15)
                     + 0.5 * ease(10.35, 11.05, t)),
        plant,
      }, camera);
      // Injury-cue emphasis per line (scale/turn, never covering face).
      const cs = 1 + 0.38 * throatPulse;
      inj.collar.scale.set(cs, cs, 1);
      inj.collar.rotation.z = -0.35 - 0.22 * throatPulse;
      const bs = 1 + 0.30 * ribPulse;
      inj.back.scale.set(bs, bs, 1);
      inj.back.rotation.z = 0.10 + 0.10 * ribPulse;

      /* Dead bear collapsed in place behind/right of Hugh for the
         entire hook (polish pass 3): low mound, head down on the
         ground toward Hugh, legs folded, X eye — every term
         constant, no exit, no bob. Same bx/bz as the rescue
         carcass so the flash-forward and the kill agree. The tall
         companion stands left of its head in a foreground lane
         (x ~0.50, z -0.58 vs bear z -2.30) and exits toward the
         camera-right, so he is never astride the body. */
      const bx = 0.98, bz = -2.30;
      bear.root.position.set(bx, ground(bx, bz), bz);
      bear.root.rotation.z = 0;
      bear.pose({ dead: 1, run: 0, gallop: 0, jaw: 0.16, bob: 0 });
      bearShadow(bx + 0.05, bz, 0.85);

      /* Companions look, recoil, shake heads, walk out opposite.
         Polish pass 3 staging vs the carcass: tall c0 shifted left
         and into a foreground lane (x ~0.50, z -0.58; bear head at
         x ~0.19, z -2.30) so his legs never straddle the mound,
         and his exit steps toward camera (z 0.45 by 9.70) before
         crossing the body's x-span — he passes in front of the low
         carcass with his feet well below its base line. c1 nudged
         right to balance the wider camera. Hands stay inside
         |NDC x| <= ~0.83 through sentence 4; only the exit walks
         cross an edge. */
      const walkAmp = ease(8.85, 9.20, t) * (1 - ease(10.35, 10.70, t));
      const shake = Math.sin((t - 8.15) * 7.2) * 0.30 *
                    pulse(t, 8.15, 8.65, 9.35);
      const comp = [
        { c: c0, hands: C0_HANDS, stand: 0.83, dir: 1,
          x: keys(t, 0, 0.50, 2.35, 0.54, 3.80, 0.46, 5.85, 0.52,
                  7.95, 0.56, 8.90, 0.56, 10.60, 2.35, 11.35, 2.35),
          z: keys(t, 0, -0.58, 8.90, -0.58, 9.70, 0.45, 11.35, 0.45),
          gazeIn: -0.85 },
        { c: c1, hands: C1_HANDS, stand: 0.69, dir: -1,
          x: keys(t, 0, -0.74, 2.35, -0.79, 3.80, -0.69, 5.85, -0.76,
                  7.95, -0.80, 8.90, -0.80, 10.60, -2.35, 11.35, -2.35),
          z: -0.98, gazeIn: 0.85 },
      ];
      for (const k of comp) {
        if (!k.c.root.visible) continue;
        const wp = walkPose((t - 8.90) * 7.0 + (k.dir > 0 ? 0 : 2.1),
                            k.stand);
        k.c.pose({
          t, x: k.x, z: k.z, hipY: k.stand + wp.bob * walkAmp,
          lean: k.dir * -0.05 * pulse(t, 2.9, 3.4, 4.1)
                + k.dir * 0.04 * walkAmp,
          hands: blendPts(trackPts(t, k.hands), wp.hands, walkAmp),
          feet: blendPts([[-0.155, 0.05], [0.175, 0.05]], wp.feet,
                         walkAmp),
          fear: keys(t, 0, 0.78, 4.3, 0.72, 6.2, 0.62, 8.6, 0.42,
                     11.35, 0.30),
          gaze: mix(k.gazeIn, k.dir * 0.65, walkAmp),
          yaw: shake + k.dir * 0.30 * walkAmp,
          down: Math.max(0.8 * legPulse, 0.45 * throatPulse,
                         0.4 * pulse(t, 8.15, 8.7, 9.4)) *
                (1 - walkAmp),
          mouth: clamp(0.35 + 0.45 * throatPulse + 0.3 * ribPulse
                       - 0.3 * walkAmp),
          blink: blink(t, 2.15, 5.85, 8.05),
          headTilt: Math.sin(t * 2.1 + k.dir) * 0.025,
        }, camera);
      }

      /* Wider, lower, pitched up: the push-in stays gentle while
         the companions are on screen so nobody drifts to an edge,
         then closes on Hugh alone after they leave. Polish pass 3:
         target/cam shifted right and the end push softened
         (z 6.40 -> 6.15, was 6.25 -> 5.35) so the carcass tail
         stays in frame beside Hugh to 11.35 instead of cropping
         away during the close-in. Small reframes still land on
         each injury line. */
      frame(camera,
        keys(t, 0, 0.08, 8.30, 0.06, 11.35, 0.04) + 0.06 * ribPulse,
        keys(t, 0, 1.42, 8.30, 1.38, 11.35, 1.22)
          - 0.06 * legPulse + 0.04 * throatPulse,
        keys(t, 0, 0.08, 8.30, 0.06, 11.35, 0.02),
        keys(t, 0, 0.72, 8.30, 0.70, 11.35, 0.72),
        keys(t, 0, 6.40, 4.00, 6.32, 8.30, 6.25, 11.35, 6.15)
          - 0.10 * throatPulse - 0.06 * legPulse);
      W.finish(state, plant);
      return W.captionY;
    }
    return W.result(pose);
  }

  /* ================= hunt: T2a, 11.35-15.50 ================= */
  function buildHunt(scene) {
    const W = shell(scene, 'hunt', 0.835, ['rifle']);
    const hugh = Cast.makeHugh();
    const rifle = Cast.makeRifle();
    W.root.add(hugh.root, rifle);

    function pose(beat, camera) {
      const t = clamp(beat.t, 11.35, 15.50);
      W.reset();
      hugh.root.visible = true;
      rifle.visible = true;
      W.set.update(t, camera);

      /* Undamaged Hugh walks in, creeps, scans; ends on the sample
         start pose (x -0.44, rifle lowered, hands [[-.34,.92],
         [.30,.96]], fear .22, gaze .25). */
      const hx = keys(t, 11.35, -1.06, 13.25, -0.79, 14.55, -0.56,
                      15.50, -0.44);
      const creep = pulse(t, 13.55, 14.25, 15.15);
      const walkAmp = (1 - 0.55 * creep) * (1 - ease(14.95, 15.45, t));
      const wp = walkPose((t - 11.35) * 6.1, 0.78);
      const hipY = keys(t, 11.35, 0.78, 13.55, 0.78, 14.25, 0.665,
                        15.15, 0.76, 15.50, 0.78) + wp.bob * walkAmp;
      const hands = blendPts(
        [[-0.37, 0.86 - 0.10 * creep], [0.30, 0.93 - 0.08 * creep]],
        wp.hands.map((p, i) => [p[0] * 0.82,
                                i === 0 ? 0.88 : 0.94]), walkAmp * 0.55);
      const endHands = [[-0.34, 0.92], [0.30, 0.96]];
      const finalHands = blendPts(hands, endHands, ease(15.05, 15.50, t));
      const feet = blendPts(wp.feet, [[-0.24, 0.05], [0.16, 0.05]],
                            ease(14.95, 15.50, t));
      const scan = Math.sin((t - 11.35) * 1.45) *
                   (1 - ease(14.7, 15.5, t));
      const state = hugh.pose({
        t, x: hx, hipY,
        lean: 0.07 * creep,
        torsoTilt: 0.04 * creep,
        headTilt: Math.sin(t * 1.9) * 0.025,
        headX: 0.05 * scan,
        hands: finalHands, feet,
        fear: keys(t, 11.35, 0.10, 13.7, 0.14, 14.9, 0.18, 15.50, 0.22),
        gaze: keys(t, 11.35, -0.35, 12.4, 0.45, 13.4, -0.30,
                   14.4, 0.55, 15.50, 0.25),
        yaw: 0.32 * scan + 0.10 * ease(14.9, 15.5, t),
        down: 0.30 * creep * (0.5 + 0.5 * Math.sin(t * 2.3)),
        mouth: 0.06,
        blink: blink(t, 12.55, 14.15),
        plant: 0,
      }, camera);

      /* Rifle gripped tangent to the right black-circle hand,
         lowered; end aim -0.40 matches the sample start. */
      const aim = keys(t, 11.35, -0.48, 14.25, -0.62, 15.50, -0.40);
      const heldRifle = rifleHeldPose(hx + finalHands[1][0],
                                      finalHands[1][1], aim);
      rifle.position.set(heldRifle.x, heldRifle.y, heldRifle.z);
      rifle.rotation.z = heldRifle.rot;

      /* Tracking reframe alongside, low and pitched up (polish
         pass) so the foreground grass band shrinks; by 15.50 the
         camera eases partway back toward the attack world's
         opening height so the cut does not jump — the attack
         agent must match this pitch or the cut will still step. */
      frame(camera,
        keys(t, 11.35, -0.58, 13.25, -0.30, 15.50, 0.14),
        keys(t, 11.35, 1.36, 14.25, 1.36, 15.50, 1.42),
        keys(t, 11.35, -0.52, 13.25, -0.16, 15.50, 0.14),
        keys(t, 11.35, 0.70, 14.25, 0.68, 15.50, 0.72),
        keys(t, 11.35, 5.90, 15.50, 6.10));
      W.finish(state, 0);
      return W.captionY;
    }
    return W.result(pose);
  }

  /* ================= rescue: T3, 23.20-31.52 ================= */
  function buildRescue(scene) {
    const W = shell(scene, 'rescue', 0.835,
      ['hugh-injured', 'dead-bear', 'companion-0', 'companion-1',
       'shooter-rifle', 'hugh-rifle', 'gear-bundle', 'muzzle-flash',
       'smoke', 'torn-collar', 'torn-back-panel']);
    const hugh = Cast.makeHugh();
    const inj = injuryPanels(hugh);
    const bear = Cast.makeBear({ scale: 0.84, name: 'dead-bear',
                                 headScale: 1.12 });
    const c0 = Companions.makeCompanion(0);
    const c1 = Companions.makeCompanion(1);
    const shooterRifle = Cast.makeRifle();
    const hughRifle = Cast.makeRifle();
    const gear = gearBundle(W.root);
    const flash = layer(W.root, flashTexture(), 0.85, 0.62,
                        0.30, 1.28, 0.02, 22);
    const smoke = smokePool(W.root, 22, 5150);
    W.root.add(hugh.root, bear.root, c0.root, c1.root,
               shooterRifle, hughRifle);
    const bearShadow = blobShadow(W.root, ground, 2.0, 0.85, 0.55);
    const gearShadow = blobShadow(W.root, ground, 0.85, 0.45, 0.6);

    const C0_HANDS = [
      [23.20, [[-0.40, 0.96], [0.40, 0.96]]],
      [24.05, [[-0.40, 0.96], [0.40, 0.96]]],
      [24.38, [[-0.44, 1.20], [-0.20, 1.31]]],  // aim at the bear
      [24.95, [[-0.44, 1.14], [-0.18, 1.24]]],  // recoil settle
      [25.55, [[-0.46, 0.95], [0.42, 0.92]]],   // lower rifle
      [26.05, [[-0.34, 0.50], [0.28, 0.42]]],   // kneel: hand on own
      [27.35, [[-0.34, 0.50], [0.28, 0.42]]],   // knee, never on Hugh's face
      [28.05, [[-0.40, 0.96], [0.40, 0.96]]],   // stand, step back
      [29.15, [[-0.40, 0.96], [0.40, 0.96]]],
      [29.60, [[-0.48, 0.85], [-0.12, 0.20]]],  // bend, take rifle
      [30.05, [[-0.48, 0.85], [0.40, 0.90]]],
      [31.52, [[-0.48, 0.85], [0.40, 0.90]]],
    ];
    const C1_HANDS = [
      [23.20, [[-0.39, 0.80], [0.39, 0.80]]],
      [25.55, [[-0.39, 0.80], [0.39, 0.80]]],
      [26.05, [[-0.42, 0.58], [0.48, 0.62]]],   // crouch, reach in
      [27.35, [[-0.42, 0.58], [0.48, 0.62]]],
      [28.05, [[-0.39, 0.80], [0.39, 0.80]]],
      [29.25, [[-0.39, 0.80], [0.39, 0.80]]],
      [29.75, [[-0.40, 0.70], [0.24, 0.26]]],   // bend, take gear
      [30.20, [[-0.38, 0.98], [0.42, 0.80]]],   // gear on shoulder
      [31.52, [[-0.38, 0.98], [0.42, 0.80]]],
    ];

    function pose(beat, camera) {
      const t = clamp(beat.t, 23.20, 31.52);
      W.reset();
      hugh.root.visible = true;
      bear.root.visible = true;
      // Polish pass 2: companions (and what they carry) stay visible
      // until the exit has carried them fully off-frame (~31.35);
      // hiding at 31.45 with a body sliver still in frame truncated.
      c0.root.visible = t < 31.40;
      c1.root.visible = t < 31.40;
      shooterRifle.visible = c0.root.visible;
      hughRifle.visible = t < 31.40;
      gear.visible = t < 31.40;
      inj.collar.visible = true;
      inj.back.visible = true;
      flash.visible = false;
      for (const s of smoke) s.m.visible = false;
      W.set.update(t, camera);

      const shot = 24.62;                        // on "killed"
      const drop = ease(shot, shot + 0.55, t);   // bear drops beside
      const flinch = pulse(t, shot - 0.04, shot + 0.10, shot + 0.55);

      /* Hugh seated, barely breathing, then alone shallow breath. */
      const plant = 1 - 0.95 * flinch;
      const state = hugh.pose({
        t, x: -0.44, hipY: 0.20 - 0.02 * ease(25.4, 26.4, t),
        lean: -0.04 + 0.02 * Math.sin(t * 1.15), // shallow breath sway
        torsoTilt: 0.012 * Math.sin(t * 1.15 + 0.6),
        headTilt: 0.10 * ease(25.4, 26.6, t) + 0.06 * flinch,
        hands: blendPts([[-0.50, 0.10], [0.50, 0.10]],
                        [[-0.46, 0.62], [0.44, 0.58]], flinch),
        feet: [[-0.40, 0.06], [0.37, 0.15]],
        bootTilt: [0, 0.45],
        fear: keys(t, 23.20, 1.0, 24.62, 0.95, 25.71, 0.62,
                   27.76, 0.50, 31.52, 0.40),
        gaze: keys(t, 23.20, 0.85, 24.4, 0.4, 26.2, 0.15, 31.52, 0.0),
        down: 0.55 * ease(25.5, 26.8, t),
        mouth: clamp(keys(t, 23.20, 0.85, 25.4, 0.45, 26.6, 0.16,
                          31.52, 0.12) + 0.35 * flinch),
        blink: clamp(blink(t, 23.95)
                     + 0.55 * ease(25.5, 26.5, t)
                     + 0.12 * Math.sin(t * 1.15)),
        plant,
      }, camera);

      /* Bear: looming, shot, collapses beside Hugh (never on him),
         then dead still. Polish pass 3 (blocking defect: the dead
         bear stood alive in profile, head up, eye open, worst at
         30.90-31.50 beside Hugh): the shot's drop ease now drives
         Cast's carcass pose — body squashes to a low mound, head
         drops cheek-to-ground toward Hugh, legs fold flat, eye
         closes to a painted X. The bear never translates: same
         bx/bz alive, collapsing, and dead, and the same spot as
         the hook carcass. Pushed back to z -2.30 so nose-to-tail
         stays in frame and the tall companion's foreground lane
         (z >= -0.15) is clearly apart from the body — he is never
         astride it, at the shot, kneeling, or exiting. After the
         drop settles (~25.17) every term is constant. Cubs are
         gone (T2b only). */
      const bx = 0.98, bz = -2.30;
      bear.root.position.set(bx, ground(bx, bz), bz);
      bear.root.rotation.z = 0;
      bear.pose({
        dead: drop,
        run: 0, gallop: 0,
        rear: 0.28 * (1 - drop),
        jaw: mix(0.72, 0.16, drop),
        headY: -0.05 * (1 - drop),
        headX: -0.10 * (1 - drop),
        bob: Math.sin(t * 2.4) * 0.012 * (1 - drop),
      });
      bearShadow(bx + 0.05, bz, 0.85);

      /* Companions rush in, kneel/check, step back, take rifle+gear,
         walk out opposite sides. At the shot/kill and through the
         breath-check every actor — Hugh, dead bear, both companions
         — projects inside |NDC x| <= ~0.87. Only the rush-in entry
         and the final exit cross an edge.
         Polish pass 3: tall c0 shifted left and into a foreground
         lane (shot x 0.92 z -0.15, kneel x 0.34 z 0.05; carcass
         head x ~0.19, body z -2.30) so he never stands astride the
         mound, and his exit steps toward camera (z 0.50 by 30.85)
         before crossing the body's x-span — at 30.90-31.50 he
         passes in front of the low carcass, feet below its base
         line, while the mound + X-eye head stay readable beside
         Hugh. Both arrive fully in frame by ~24.05, kneel clear of
         Hugh's head, and exit to |x| 2.60 so they are fully out
         before the 31.40 hide. */
      const rushAmp = ease(23.20, 23.50, t) * (1 - ease(24.00, 24.35, t));
      const exitAmp = ease(30.15, 30.50, t);
      const walkAmp = Math.max(rushAmp, exitAmp);
      const c0x = keys(t, 23.20, 1.62, 24.05, 0.92, 25.55, 0.72,
                       26.05, 0.34, 27.35, 0.34, 28.05, 0.56,
                       29.60, 0.52, 30.20, 0.66, 31.52, 2.60);
      const c0z = keys(t, 23.20, -0.35, 24.05, -0.15, 25.55, -0.10,
                       26.05, 0.05, 30.20, 0.05, 30.85, 0.50,
                       31.52, 0.50);
      const c0hip = keys(t, 23.20, 0.83, 25.75, 0.83, 26.15, 0.46,
                         27.35, 0.46, 28.05, 0.83, 29.30, 0.83,
                         29.70, 0.62, 30.15, 0.83, 31.52, 0.83);
      const c1x = keys(t, 23.20, -1.62, 24.05, -1.10, 26.05, -1.04,
                       27.35, -1.04, 28.05, -1.06, 29.75, -0.96,
                       30.20, -1.06, 31.52, -2.60);
      const c1hip = keys(t, 23.20, 0.69, 25.75, 0.69, 26.15, 0.52,
                         27.35, 0.52, 28.05, 0.69, 29.40, 0.69,
                         29.85, 0.50, 30.25, 0.69, 31.52, 0.69);
      const shake = Math.sin((t - 27.8) * 6.8) * 0.26 *
                    pulse(t, 27.80, 28.25, 28.95);
      const comp = [
        { c: c0, hands: C0_HANDS, x: c0x, z: c0z, hip: c0hip, dir: 1,
          gazeIn: -0.7, phase: (t - 23.20) * 8.2 },
        { c: c1, hands: C1_HANDS, x: c1x, z: -0.55, hip: c1hip,
          dir: -1, gazeIn: 0.7, phase: (t - 23.20) * 8.2 + 2.4 },
      ];
      const compHands = [];
      for (const k of comp) {
        const wp = walkPose(k.phase, k.hip);
        // Carry hands (rifle / gear) stay fixed while walking out.
        const carry = ease(30.05, 30.45, t);
        let hands = blendPts(trackPts(t, k.hands), wp.hands, walkAmp);
        if (carry > 0) {
          hands = blendPts(hands,
            k.dir > 0 ? [[-0.48, 0.85], wp.hands[1]]
                      : [[-0.38, 0.98], wp.hands[1]], carry);
        }
        compHands.push(hands);
        if (!k.c.root.visible) continue;
        k.c.pose({
          t, x: k.x, z: k.z, hipY: k.hip + wp.bob * walkAmp,
          lean: k.dir * -0.06 * pulse(t, 25.8, 26.4, 27.6)
                + k.dir * 0.04 * walkAmp,
          hands,
          feet: blendPts([[-0.155, 0.05], [0.175, 0.05]], wp.feet,
                         walkAmp),
          fear: keys(t, 23.20, 0.85, 24.62, 0.80, 26.2, 0.55,
                     28.4, 0.38, 31.52, 0.28),
          gaze: mix(k.gazeIn, k.dir * 0.65, exitAmp),
          yaw: shake + k.dir * 0.30 * exitAmp,
          down: 0.85 * pulse(t, 25.80, 26.40, 27.70) * (1 - exitAmp),
          mouth: clamp(0.55 * pulse(t, 24.35, 24.70, 25.40)
                       + 0.30 * pulse(t, 26.10, 26.70, 27.40)),
          blink: blink(t, 25.15, 28.60),
          headTilt: Math.sin(t * 2.0 + k.dir * 2) * 0.025,
        }, camera);
      }

      /* Shooter rifle: aimed at the shot, lowered, then slung behind
         the torso once Hugh's rifle is taken in the left hand. */
      const aimU = pulse(t, 24.05, 24.42, 25.55);
      const slingU = ease(29.55, 30.05, t);
      const grip0 = V(c0x + compHands[0][1][0], compHands[0][1][1],
                      c0z + 0.09);
      // Aim angled down at the bear's head (was 1.62, near-level,
      // passing over the head now that the bear sits further back).
      const aim = mix(-0.42, 1.85, aimU) + 0.10 * flinch;
      const perp0 = V(Math.cos(aim), Math.sin(aim), 0);
      const held0 = grip0.clone().addScaledVector(perp0, 0.088);
      shooterRifle.position.set(
        mix(held0.x, c0x - 0.30, slingU),
        mix(held0.y, 1.02, slingU),
        mix(held0.z, c0z - 0.14, slingU));
      shooterRifle.rotation.z = mix(aim, 0.68, slingU);

      /* Muzzle flash + smoke at the shot; smoke drifts and thins.
         Origin derived from the rifle itself (grip + 0.84 along the
         barrel, the card's muzzle offset) so the flash stays on the
         muzzle wherever the shooter stands. */
      const muzzleX = shooterRifle.position.x - Math.sin(aim) * 0.84;
      const muzzleY = shooterRifle.position.y + Math.cos(aim) * 0.84;
      if (t >= shot - 0.02 && t <= shot + 0.16) {
        flash.visible = true;
        flash.position.set(muzzleX, muzzleY, 0.10);
        const fu = 1 - Math.abs(t - shot - 0.04) / 0.14;
        const fs = 0.75 + 0.55 * clamp(fu);
        flash.scale.set(fs, fs, 1);
        flash.rotation.z = 0.4 * clamp(fu);
        flash.material.opacity = clamp(fu + 0.25);
      }
      const smokeDt = t - shot;
      if (smokeDt >= 0 && smokeDt < 1.7) {
        // Frozen at the shot-time muzzle (-0.12, 0.98): the smoke
        // hangs where the shot was fired while the rifle lowers.
        for (const s of smoke) {
          const u = smokeDt / 1.7;
          s.m.visible = true;
          const d = smokeDt * 0.55 * s.v;
          s.m.position.set(-0.12 + Math.cos(s.a) * d - 0.22 * u,
            0.98 + s.up * smokeDt * 0.42 - 0.10 * smokeDt * smokeDt,
            0.10 + Math.sin(s.a) * d * 0.35);
          const sc = 0.20 * s.sz * (0.6 + u * 2.6);
          s.m.scale.set(sc, sc, 1);
          s.m.material.opacity = 0.55 * Math.exp(-2.4 * u) *
                                 ease(0, 0.08, u);
        }
      }

      /* Hugh's rifle: dropped in the dirt, picked up, carried out. */
      const takeRifle = ease(29.45, 29.95, t);
      const carryGrip = V(c0x + compHands[0][0][0],
                          compHands[0][0][1], c0z + 0.09);
      const perpR = V(Math.cos(-0.52), Math.sin(-0.52), 0);
      const heldR = carryGrip.clone().addScaledVector(perpR, 0.088);
      /* Rest pose is the attack drop's landing spot (RIFLE_REST:
         muzzle left in the dirt at x ~-0.96, butt at x ~0.40
         where c0's bending hand lands), not the old -1.52 pose
         with the muzzle pointing right under the bear. */
      hughRifle.position.set(
        mix(RIFLE_REST.x, heldR.x, takeRifle),
        mix(rifleRestY(), heldR.y, takeRifle) +
          Math.sin(takeRifle * Math.PI) * 0.10,
        mix(RIFLE_REST.z, heldR.z, takeRifle));
      hughRifle.rotation.z = mix(RIFLE_REST.rot, -0.52, takeRifle);

      /* Gear bundle: grounded beside Hugh (panel bottom on the dirt,
         blob shadow under it — polish pass 2, was floating at z 0.34
         with no shadow), picked up, shouldered, carried fully out
         with c1 and hidden with her at 31.40. */
      const takeGear = ease(29.65, 30.15, t);
      gear.position.set(
        mix(-0.94, c1x - 0.30, takeGear),
        mix(0.24, 0.98, takeGear) +
          Math.sin(takeGear * Math.PI) * 0.08,
        mix(0.16, -0.10, takeGear));
      gear.rotation.z = mix(0.02, -0.14, takeGear);
      gearShadow(gear.position.x, gear.position.z + 0.05,
                 1 - takeGear * 0.85);

      /* Reframe per beat: wide enough at the shot and breath-check
         for Hugh + bear + both companions with margin, low and
         pitched up against the grass band. Polish pass 3 end: the
         camera eases back/right as the companions leave (target
         x -0.02, z 7.05 at 31.52, was -0.28 / 6.70) so the whole
         carcass — head, mound, tail — stays in frame beside Hugh
         through 30.90-31.50 instead of cropping at the right. */
      frame(camera,
        keys(t, 23.20, -0.02, 24.62, 0.00, 26.40, -0.12, 28.40, -0.08,
             31.52, -0.02),
        keys(t, 23.20, 1.46, 26.40, 1.38, 31.52, 1.32),
        keys(t, 23.20, 0.02, 24.62, 0.04, 26.40, -0.06, 31.52, 0.00),
        keys(t, 23.20, 0.94, 26.40, 0.88, 31.52, 0.94),
        keys(t, 23.20, 7.20, 24.62, 7.05, 26.40, 6.70, 28.40, 6.75,
             31.52, 7.05));
      W.finish(state, plant);
      return W.captionY;
    }
    return W.result(pose);
  }

  return { buildHook, buildHunt, buildRescue,
           rifleHeldPose, attackRiflePose, attackCubStage,
           RIFLE_REST };
})();
