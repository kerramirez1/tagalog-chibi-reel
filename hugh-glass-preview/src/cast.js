'use strict';
/* Cast — painted flat/2.5D character cards in a real 3D world.
   Technique adapted from the GPT study (flat.mjs outfit painter,
   airman.mjs faceLayer, actor.mjs performer layer stack, rig.mjs
   bend/limb + head slerp). Art is Hugh Glass's own: big separate oval
   white head wider than the torso, fur cap with ear flaps, beard,
   collar, smaller fringe-jacket coat, thin black IK stick limbs,
   BLACK CIRCLE HANDS (user rule — not painted gloves), painted boots.
   Layer stack: coat renderOrder 1, limbs 1.5, rifle 1.75, hands/boots 2,
   head 3, face 4; depthWrite off on cards so layers never z-fight.
   Face is front/three-quarter every frame: the head group slerps only
   partway toward the camera and pose yaw is clamped — no back view.
   Bear/cubs: dimensional volume (ellipsoid body/head, cylinder legs,
   cone claws) wearing fur-grain textures, plus a feathered painted
   flank wash curved onto the body volume — no ink outline, no hard
   oval silhouette; the wash only adds grizzle/shading and its alpha
   dies out before the body's own edge, so it can never read as a
   patch stuck on the side. */
const Cast = (() => {
  const { clamp, mix, random, sheet, artist, panel, bundle, pigment,
          furStrokes, bend, limb, blobShadow, INK, V } = Paint;
  const ground = Wilderness.ground;

  function layer(parent, map, w, h, x, y, z, order, shadow = true) {
    const part = panel(map, w, h, parent, x, y, z, shadow);
    part.renderOrder = order;
    part.material.depthWrite = false;
    return part;
  }

  /* ================= Hugh painted art ================= */
  function hughHeadTexture() {
    const { ctx: c, map } = sheet(1024, 1024, 1000);
    const { oval, path, line, radial, linear, within } = artist(c);
    // raccoon tail behind the right ear flap
    const tail = path('M800 300 Q920 330 905 520 Q890 640 800 600 ' +
                      'Q845 470 790 380 Z', '#5a3a1e', INK, 16);
    furStrokes(c, tail, 790, 300, 130, 330, 90, 41,
      ['rgba(30,18,8,.6)', 'rgba(190,140,90,.55)'], 40, 1.35);
    for (let i = 0; i < 3; i++) {
      line(`M${812 + i * 8} ${400 + i * 62} Q870 ${420 + i * 62} 898 ${400 + i * 62}`,
           '#2e1c0c', 17);
    }
    // face: big oval, wider than the torso, soft side shade
    const face = oval(500, 545, 345, 325,
      radial(455, 470, 560, '#fffaf0', '#fff3e2', '#f3ddc2'), INK, 20);
    within(face, () => {
      oval(790, 560, 150, 300, 'rgba(217,180,140,.45)');
      oval(215, 560, 90, 260, 'rgba(255,255,255,.5)');
    });
    // beard: scalloped fur ring along the jaw, mouth stays clear above it
    const beardPath = new Path2D();
    beardPath.ellipse(500, 585, 338, 292, 0, Math.PI * 0.08, Math.PI * 0.92);
    beardPath.ellipse(500, 545, 292, 238, 0, Math.PI * 0.92, Math.PI * 0.08, true);
    beardPath.closePath();
    path(beardPath, linear(180, 500, 820, 900, '#8a5f34', '#6e4520', '#54330f'));
    furStrokes(c, beardPath, 160, 520, 680, 380, 620, 43,
      ['rgba(46,28,10,.55)', 'rgba(196,146,92,.5)', 'rgba(122,82,48,.6)'],
      34, 1.5);
    for (let i = 0; i < 11; i++) {           // scalloped jaw edge
      const a = Math.PI * (0.14 + i * 0.072);
      oval(500 + Math.cos(a) * 322, 575 + Math.sin(a) * 278, 52, 60,
           i % 2 ? '#75501f' : '#86602f');
    }
    // fur cap: dome + band + ear flaps, fur grain throughout
    const capPath = path(
      'M158 408 Q150 190 330 118 Q500 52 672 118 Q852 190 844 408 ' +
      'Q700 348 500 352 Q300 348 158 408 Z',
      linear(160, 90, 840, 420, '#8a5a2c', '#6b4423', '#4e2f12'), INK, 20);
    furStrokes(c, capPath, 150, 60, 700, 360, 900, 47,
      ['rgba(40,24,8,.5)', 'rgba(214,164,104,.45)', 'rgba(122,82,48,.55)'],
      42, 1.45);
    for (const s of [-1, 1]) {               // ear flaps
      const flap = oval(500 + s * 338, 478, 74, 138,
        linear(500 + s * 270, 350, 500 + s * 410, 610,
               '#7d5026', '#54330f'), INK, 17);
      furStrokes(c, flap, 500 + s * 338 - 70, 345, 140, 270, 200, 53 + s,
        ['rgba(40,24,8,.55)', 'rgba(214,164,104,.45)'], 36, 1.5);
      oval(500 + s * 338, 622, 17, 17, '#d9a441', INK, 7);  // brass stud
    }
    // cap band stitching + front tuft
    line('M196 372 Q500 306 806 372', '#3a2410', 13);
    line('M210 392 Q500 330 792 392', '#c99a5e', 6);
    path('M452 96 Q500 30 552 92 Q524 128 500 118 Q476 128 452 96 Z',
         '#54330f', INK, 12);
    return map;
  }
  function hughCoatTexture() {
    const { ctx: c, map } = sheet(768, 960, 700);
    const { oval, path, line, seam, linear, within } = artist(c);
    // fringe jacket body: tapered, hem fringe cut into the silhouette
    let d = 'M168 150 Q350 108 532 150 L566 640 ';
    for (let i = 0; i < 8; i++) {            // hem fringe triangles
      const x = 566 - i * 50;
      d += `L${x - 25} 742 L${x - 50} 640 `;
    }
    d += 'L134 640 Z';
    const coat = path(d, linear(140, 140, 580, 760,
      '#c98a3e', '#b5772e', '#8a5518'), INK, 22);
    within(coat, () => {
      path('M134 640 L566 640 L580 760 L120 760 Z', 'rgba(90,52,14,.35)');
      path('M470 130 L580 150 L600 760 L500 760 Z', 'rgba(255,205,130,.28)');
    });
    pigment(c, coat, 130, 120, 450, 640, 5200, 61,
      'rgba(80,44,10,.16)', 'rgba(255,224,170,.16)');
    // shirt V + collar shadow
    path('M282 138 L418 138 L382 420 L318 420 Z', '#e8dcc0', INK, 13);
    line('M350 420 L350 640', '#6e4210', 11);
    // chest fringe rows (frontier jacket)
    for (const s of [-1, 1]) {
      for (let row = 0; row < 2; row++) {
        const y = 300 + row * 86;
        for (let i = 0; i < 4; i++) {
          const x = 350 + s * (86 + i * 44);
          path(`M${x} ${y} L${x + s * 34} ${y} L${x + s * 17} ${y + 62} Z`,
               '#8a5518', INK, 6);
        }
      }
    }
    // powder horn strap across the chest + brass buttons
    c.save();
    c.translate(350, 400); c.rotate(0.62);
    const strap = path('M-300 -34 L300 -34 L300 34 L-300 34 Z',
      '#6e4520', INK, 13);
    seam('M-290 -18 L290 -18 M-290 18 L290 18', 5, '#e8c98f', 13);
    c.restore();
    oval(196, 560, 30, 30, '#d9a441', INK, 9);       // brass button
    oval(188, 552, 9, 9, '#ffe9b0');
    // belt + buckle
    path('M140 596 L560 596 L566 668 L134 668 Z', '#4e2f12', INK, 15);
    const buckle = path('M306 590 L394 590 L394 674 L306 674 Z',
      '#d9a441', INK, 12);
    path('M326 608 L374 608 L374 656 L326 656 Z', '#8a5518', INK, 8);
    // fur collar separating head from torso
    const collar = oval(350, 128, 196, 74,
      linear(160, 60, 540, 200, '#7d5026', '#4e2f12'), INK, 18);
    furStrokes(c, collar, 155, 55, 390, 150, 420, 67,
      ['rgba(40,24,8,.55)', 'rgba(214,164,104,.45)'], 34, 1.5);
    return map;
  }
  function bootTexture() {
    const { ctx: c, map } = sheet(384, 256, 340);
    const { path, line, linear, seam } = artist(c);
    const boot = path(
      'M96 22 L196 22 L200 118 Q262 132 292 168 Q306 196 288 214 ' +
      'L84 214 Q64 196 78 150 L88 60 Z',
      linear(80, 20, 300, 220, '#5a3a1e', '#3a2817', '#2a1a0c'), INK, 16);
    pigment(c, boot, 70, 20, 240, 200, 1600, 71,
      'rgba(16,8,2,.25)', 'rgba(214,164,104,.2)');
    path('M84 22 L204 22 L206 62 L82 62 Z', '#8a5f34', INK, 12); // cuff
    seam('M92 44 L198 44', 5, '#e8c98f', 11);
    path('M70 196 L298 196 L300 228 L68 228 Z', '#241608', INK, 12); // sole
    line('M120 84 L188 96 M118 118 L192 130', '#c99a5e', 7);   // laces
    return map;
  }
  /* Parameterized face layer (airman.mjs faceLayer()): redrawn per frame
     from {open, shock, look, down, frown, mouth, yaw}. Fear = wide white
     eyes, raised inner brows, open mouth with teeth + tongue. */
  function faceLayer() {
    const { ctx: c, map } = sheet(896, 640, 700);
    const { oval, line, path, within, linear } = artist(c);
    map.generateMipmaps = false;
    function draw(p = {}) {
      const { open = 1, shock = 1, look = 0, down = 0, frown = 0,
              mouth = 0, yaw = 0 } = p;
      c.clearRect(0, 0, 700, 500);
      c.save();
      c.translate(350 + 40 * yaw, 168 + 14 * down);
      for (const s of [-1, 1]) {             // cheeks
        oval(s * 196, 118, 52, 34, 'rgba(242,160,130,.5)');
      }
      for (const s of [-1, 1]) {
        c.save();
        c.translate(s * 104, 0);
        c.scale(1 - s * yaw * 0.1, 1);
        const eyeH = open * (40 + 52 * shock);
        const eyeW = 46 + 34 * shock;
        if (eyeH > 9) {
          const eye = oval(0, 0, eyeW, eyeH, '#fffdf8', INK, 12 + shock * 5);
          within(eye, () => {
            const px = look * (16 + 26 * shock);
            const py = down * 14 - shock * 6;
            oval(px, py, 30 - shock * 7, 42 - shock * 13, INK);
            oval(px + 9, py - 13, 7, 7, '#ffffff');
          });
        } else {
          line('M-56 2 Q0 20 56 2', INK, 15);   // squeezed shut
        }
        // brow: inner end raised high with shock/frown (fear), angled down-out
        c.translate(0, -78 - shock * 46);
        c.rotate(s * (0.16 * shock + 0.3 * frown));
        path('M-72 16 Q-16 -22 52 -8 Q84 0 72 14 Q40 26 -62 26 Z', '#4a2d14');
        c.restore();
      }
      // nose
      line('M8 44 Q-16 96 4 112 Q22 122 38 108', '#c99a72', 13);
      // mouth: open oval with teeth/tongue, or a fear grimace line
      c.translate(6 * yaw, 176);
      if (mouth > 0.07) {
        const mw = 34 + 30 * mouth, mh = 16 + 52 * mouth;
        const m = oval(0, 0, mw, mh,
          linear(0, -mh, 0, mh, '#3d100c', '#6e2018'), INK, 11);
        within(m, () => {
          path(`M${-mw} ${-mh * 0.55} L${mw} ${-mh * 0.55} ` +
               `L${mw * 0.8} ${-mh * 0.08} L${-mw * 0.8} ${-mh * 0.08} Z`,
               '#ffffff');
          oval(4, mh * 0.72, mw * 0.62, mh * 0.42, '#c65a5a');
        });
      } else {
        line('M-44 6 Q0 -14 44 6', INK, 13);
      }
      c.restore();
      map.needsUpdate = true;
    }
    draw({});
    return { draw, map };
  }

  function makeHugh() {
    const root = bundle(new THREE.Group(), 0, 0, 0, 'hugh');
    const body = bundle(root, 0, 0, 0, 'body');
    const headRoot = bundle(root, 0, 0, 0.04, 'head');
    const face = faceLayer();
    const coatMap = hughCoatTexture();
    const coat = layer(body, coatMap, 0.60, 0.82, 0, 0.30, 0, 1);
    // Seat skirt: the same painted coat, squashed wide and short
    // behind the legs, faded in only while seated. Its fringe hem
    // rests ON the dirt (centre y 0.165, hem fringe at y ~0.02), so
    // the seat visibly contacts the ground around the hips instead
    // of the torso hovering in a squat over bent legs.
    const seatSkirt = layer(root, coatMap, 0.94, 0.44, 0, 0.165, -0.035, 0.9);
    seatSkirt.visible = false;
    const headCard = layer(headRoot, hughHeadTexture(), 0.80, 0.80, 0, 0, 0, 3);
    layer(headRoot, face.map, 0.66, 0.47, 0, -0.045, 0.016, 4, false);
    const bootMap = bootTexture();
    const sides = [-1, 1].map(s => {
      const hand = new THREE.Mesh(
        new THREE.CircleGeometry(0.062, 28),
        new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide }));
      hand.renderOrder = 2;
      hand.castShadow = true;
      root.add(hand);
      const boot = layer(root, bootMap, 0.23, 0.155, 0, 0, 0.03, 2);
      return { s, arm: limb(root, 0.031), leg: limb(root, 0.036), hand, boot };
    });
    const seatShadow = blobShadow(root, ground, 1.15, 0.62, 0.75);
    const headWorld = V();
    const handWorld = [V(), V()];
    const kneeWorld = [V(), V()];
    let contactError = 0;

    /* Pose from targets: hands/feet are [x, y] in root space (root sits
       on the ground at Hugh's x). Planted hands/feet derive y from
       ground() when `plant` is 1, and the contact error is measured,
       not eyeballed (rig.mjs asserted contact). */
    function pose(p = {}, camera) {
      const hipY = p.hipY ?? 0.78;
      const lean = p.lean ?? 0;
      const breath = 0.008 * Math.sin(3.4 * (p.t ?? 0));
      root.position.set(p.x ?? 0, ground(p.x ?? 0, 0), 0);
      // Smoothstepped so the fall/settle eases at both ends instead of
      // snapping linearly into the seated squash.
      const seatedRaw = clamp((0.55 - hipY) / 0.35);
      const seatedAmt = seatedRaw * seatedRaw * (3 - 2 * seatedRaw);
      /* Crawl mode (p.crawl 0..1, default 0 = every other beat
         untouched): hands-and-knees / prone drag toward +x. The
         seated remap is what made the crawl read as an upright
         crouch-shuffle — vertical coat, head stacked over the hips,
         hands sign-clamped wide beside the hips, boots pushed toward
         camera — so crawl fades that remap out (seatAmt) and pitches
         the whole torso near-horizontal instead: hips low at the
         back, shoulders/head carried forward over the planting
         hands, face still front/three-quarter and readable. */
      const crawl = clamp(p.crawl ?? 0);
      const seatAmt = seatedAmt * (1 - crawl);
      // Struggle-up shaping from hip height alone (pose stays a pure
      // function of its inputs, so seeks stay deterministic): `rise`
      // bells through the mid-height crouch — anticipation dip while
      // pushing up, and the same crouch reads as impact absorption on
      // the way down; `stretch` is the overshoot when the hips pop
      // above standing height at the top of the rise.
      const rise = clamp((hipY - 0.24) / 0.20) *
                   clamp((0.79 - hipY) / 0.20);
      const stretch = clamp((hipY - 0.79) / 0.04);
      // Coat squash: seated, the jacket compresses, spreads at the hem
      // and sinks so the hem rests on the ground instead of floating
      // above splayed legs; mid-rise it dips, at overshoot it stretches.
      // At the seated hip heights choreographed in beats-b (~0.14)
      // the sink puts the coat fringe at the dirt (fringe ~=
      // hipY - 0.15) and the seat skirt (below) spreads on the
      // ground around the hips — butt visibly down, not a hovering
      // squat; crawl lays the coat along the hip->shoulder line
      // (centre ~(0.26, hipY + 0.04), pitched -1.25 rad (18 deg
      // above horizontal) so the collar end leads).
      body.position.set(
        mix(lean * 0.5, 0.0, crawl),
        mix(hipY - 0.165 * seatAmt, hipY - 0.045, crawl),
        mix(0.05 * rise, 0.02, crawl));
      seatSkirt.visible = seatAmt > 0.03;
      seatSkirt.position.set(lean * 0.5, mix(0.10, 0.165, seatAmt),
                             -0.035);
      seatSkirt.scale.set(mix(0.55, 1, seatAmt),
                          mix(0.6, 1, seatAmt), 1);
      seatSkirt.rotation.z = lean * 0.2;
      body.rotation.z = mix(-clamp(p.torsoTilt ?? 0, -0.06, 0.06),
                            -1.25, crawl);
      body.scale.set(
        mix(1 + 0.10 * seatAmt - 0.03 * stretch, 0.78, crawl),
        mix(1 - 0.30 * seatAmt - 0.06 * rise + 0.05 * stretch,
            0.92, crawl),
        1);
      // Head stays above the (squashed) torso line, dips with effort
      // mid-rise, lifts on the overshoot; sideways tilt is clamped so
      // the face can never tip over or slide off the torso.
      const headTilt = clamp(p.headTilt ?? 0, -0.06, 0.06);
      const headPos = V(
        mix(lean + clamp(p.headX ?? 0, -0.08, 0.08),
            0.66 + clamp(p.headX ?? 0, -0.08, 0.08), crawl),
        mix(hipY + mix(0.88, 0.625, seatAmt) - 0.04 * rise +
              0.03 * stretch,
            Math.max(hipY + 0.42, 0.56), crawl) + breath,
        mix(0.04 + 0.03 * rise, 0.07, crawl));
      headRoot.position.copy(headPos);
      // Limited turn: slerp partway toward camera so the face stays
      // front/three-quarter and never shows a back view.
      if (camera) {
        const base = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(0, clamp(p.yaw ?? 0, -0.4, 0.4), -headTilt));
        headRoot.quaternion.copy(base).slerp(camera.quaternion, 0.55);
        headRoot.rotateZ(-headTilt * 0.5);
      } else {
        headRoot.rotation.z = -headTilt;
      }
      coat.rotation.z = lean * 0.35 * (1 - crawl);
      const fear = clamp(p.fear ?? 1);
      face.draw({
        open: 1 - clamp(p.blink ?? 0),
        shock: 0.25 + 0.75 * fear,
        look: clamp(p.gaze ?? 0.6, -1, 1),
        down: p.down ?? 0,
        frown: fear * 0.85,
        mouth: clamp(p.mouth ?? fear),
        yaw: clamp(p.gaze ?? 0.6, -1, 1) * 0.55,
      });
      const plant = clamp(p.plant ?? 0);
      const hands = p.hands || [[-0.4, hipY + 0.15], [0.4, hipY + 0.15]];
      const feet = p.feet || [[-0.2, 0.05], [0.22, 0.05]];
      contactError = 0;
      root.updateMatrixWorld(true);
      sides.forEach(({ s, arm, leg, hand, boot }, i) => {
        /* Seated target remap (pose-side, so choreography tracks keep
           their wide defensive targets standing): planted hands land
           beside the hips, not at full arm extension, and feet settle
           to legs extended forward on the dirt with a slight
           left/right asymmetry. The remap only acts as seatedAmt
           rises, so standing, rifle-grip and bite-contact beats are
           untouched. */
        const handSeatX = s * (i === 0 ? 0.38 : 0.40);
        const seatHandX = s * Math.min(Math.abs(hands[i][0]),
          mix(Math.abs(hands[i][0]), Math.abs(handSeatX), seatAmt));
        // Crawl hands are NOT sign-clamped: both plant ahead of the
        // hips on the ground (near hand z 0.24, far hand z -0.03),
        // alternating reach/plant/push-back as choreographed.
        const handX = mix(seatHandX, hands[i][0], crawl);
        const shoulder = V(
          mix(s * mix(0.215, 0.20, seatAmt) + lean * 0.7,
              i === 0 ? 0.42 : 0.58, crawl),
          mix(hipY + mix(0.44, 0.365, seatAmt) - 0.03 * rise,
              hipY + (i === 0 ? 0.17 : 0.15), crawl),
          mix(0.01, i === 0 ? -0.03 : 0.20, crawl));
        const handTarget = V(handX, hands[i][1],
          mix(mix(0.085, 0.06, seatAmt), i === 0 ? -0.03 : 0.24,
              crawl));
        if (plant > 0) {
          const plantedY = ground(root.position.x + handX, handTarget.z)
            - root.position.y + 0.062;
          handTarget.y = mix(handTarget.y, plantedY, plant);
          if (plant > 0.98) {
            handTarget.y = plantedY;   // snap: contact exact, not eyeballed
            contactError = Math.max(contactError,
              Math.abs(handTarget.y - plantedY));
          }
        }
        // Nearer targets + a touch more segment length = a real elbow
        // bend seated and mid-rise (pushing up), instead of one long
        // straight stick; the pole swings the elbow back-out when
        // planted so the forearm braces near-vertical beside the hip.
        // Crawl elbows point back and slightly up/out, so the upper
        // arm runs shoulder->back-down and the forearm plants near
        // vertical into the dirt.
        const elbowPole = V(
          mix(s * mix(0.9, 0.55, seatAmt), -0.85, crawl),
          mix(mix(-0.75, -0.15, seatAmt), 0.45, crawl),
          mix(mix(-0.3, -0.85, seatAmt), s * 0.35, crawl));
        const elbow = bend(shoulder, handTarget,
                           0.335 + 0.02 * seatAmt + 0.015 * rise,
                           elbowPole);
        arm(shoulder, elbow, handTarget);
        hand.position.copy(handTarget);
        if (camera) hand.quaternion.copy(camera.quaternion);
        handWorld[i].copy(handTarget).add(root.position);
        const hip = V(
          mix(s * 0.11 + lean * 0.5, i === 0 ? -0.04 : 0.06, crawl),
          hipY + 0.02,
          mix(0, i === 0 ? 0.0 : 0.16, crawl));
        const footSeatX = s * (i === 0 ? 0.30 : 0.26);
        // Seated feet move OUT to the seat targets (not only inward):
        // legs extended forward on the dirt, spread either side of
        // the seat skirt, broken right leg a touch closer in.
        const seatFootX = s * mix(Math.abs(feet[i][0]),
          Math.abs(footSeatX), seatAmt);
        // Crawl feet trail BEHIND the hips (never toward camera):
        // left boot behind its ground knee, broken right boot
        // dragging straight behind on the near side.
        const footX = mix(seatFootX, feet[i][0], crawl);
        const footTarget = V(footX, Math.max(feet[i][1], 0.045),
          mix(mix(0.03, i === 0 ? 0.50 : 0.44, seatAmt),
              i === 0 ? 0.02 : 0.22, crawl));
        const kneePole = V(
          mix(s * mix(0.55, 0.22, seatAmt), 0.25, crawl),
          mix(mix(0.35, 0.65, seatAmt), -1, crawl),
          mix(0.9, i === 0 ? 0.15 : 0.3, crawl));
        const knee = bend(hip, footTarget,
          mix(mix(0.43, 0.31, seatAmt), i === 0 ? 0.26 : 0.37, crawl),
          kneePole);
        // Seated knees sit LOW on the dirt, halfway out to the boots:
        // thigh slopes down-forward from the grounded seat, shin
        // lies along the ground — legs extended/bent on the dirt,
        // never knees-up in a squat. A raised boot (seated kick)
        // lifts its knee partway with it.
        if (seatAmt > 0.01) {
          knee.lerp(V(s * (i === 0 ? 0.28 : 0.24) + lean * 0.5,
                      Math.max(0.075, footTarget.y * 0.5),
                      i === 0 ? 0.30 : 0.26), seatAmt);
        }
        // Crawl knees are explicit targets from the choreography
        // (p.knees = [[x, y, z], [x, y, z]]): the good knee plants
        // on the dirt UNDER the hip and drives/swings alternately
        // with the hands, the broken knee drags low behind — a
        // hands-and-knees crawl, not a belly-drag with straight
        // legs solved by the IK pole.
        if (crawl > 0.01 && p.knees && p.knees[i]) {
          knee.lerp(V(p.knees[i][0], p.knees[i][1],
                      p.knees[i][2] ?? knee.z), crawl);
        }
        if (crawl > 0.5) knee.y = Math.max(knee.y, 0.045);
        kneeWorld[i].copy(knee).add(root.position);
        leg(hip, knee, footTarget.clone().add(V(0, 0.035, 0)));
        boot.position.set(footX + 0.035, footTarget.y + 0.028,
          footTarget.z);
        // Toes tip up when seated (s factor: the left boot panel is
        // x-mirrored, so its rotation sign flips with it).
        boot.rotation.z = (p.bootTilt?.[i] ?? 0) + s * 0.15 * seatAmt;
        const bootScale = mix(1 + 0.18 * seatAmt, 0.95, crawl);
        boot.scale.set((s < 0 ? -1 : 1) * bootScale, bootScale, 1);
      });
      // Contact shadow elongates under the prone body while crawling
      // and sits full-strength under the seated hips/hem.
      seatShadow(0.16 * crawl, 0.05 + 0.05 * crawl,
                 Math.max(0.55 + 0.45 * clamp((0.8 - hipY) / 0.45),
                          seatAmt, crawl));
      headWorld.copy(headPos).add(root.position);
      return { headWorld, handWorld, kneeWorld, contactError,
               headY: headPos.y };
    }
    pose({});
    return { root, pose, head: headRoot };
  }

  /* ================= bear / cubs ================= */
  function furTexture(base, dark, light, seed) {
    const { ctx: c, map } = sheet(512);
    const r = random(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    c.lineCap = 'round';
    for (let i = 0; i < 5200; i++) {
      const x = r() * 512, y = r() * 512, l = 14 + r() * 30;
      c.strokeStyle = [dark, light, base][(r() * 3) | 0];
      c.globalAlpha = 0.32 + r() * 0.4;
      c.lineWidth = 1.6 + r() * 2.6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l * 0.35, y + l);
      c.stroke();
    }
    c.globalAlpha = 1;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // '#7a4a26' + 0.5 -> 'rgba(122,74,38,0.5)' for translucent washes.
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  /* Feathered alpha mask: destination-in with an elliptical radial
     gradient that is solid through the core and dies to zero at the
     rim. Anything painted before this call keeps full strength in
     the middle and dissolves at the edge — no silhouette line. */
  function featherMask(c, cx, cy, rx, ry, core = 0.62) {
    c.save();
    c.globalCompositeOperation = 'destination-in';
    c.translate(cx, cy);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, rx * core, 0, 0, rx);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.82)');
    g.addColorStop(0.85, 'rgba(0,0,0,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  }
  /* Fur strokes that follow the body's flow field instead of one
     fixed angle: swept back along the spine, turning down the flank,
     hanging near-vertical at the belly, with a swirl at the
     shoulder. Base direction matches furTexture's grain
     (dx = 0.35L, dy = L, angle ~1.23 rad) so panel and volume
     grain run the same way and the seam between them disappears. */
  function flowFur(c, x, y, w, h, n, seed, colors, len = 42) {
    const r = random(seed);
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = x + r() * w, py = y + r() * h;
      const v = clamp((py - y) / h);            // 0 spine .. 1 belly
      let ang = mix(0.62, 1.42, Math.pow(v, 0.8));
      const swirl = Math.exp(-((px - 300) ** 2 + (py - 300) ** 2) / 42000);
      ang += swirl * 0.55;                       // shoulder whorl
      ang += (r() - 0.5) * 0.34;
      const l = len * (0.45 + r() * 0.95);
      const bendA = ang + 0.16;                  // tips curl downward
      c.strokeStyle = colors[(r() * colors.length) | 0];
      c.lineWidth = 1.8 + r() * 3.4;
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px + Math.cos(ang) * l * 0.55,
                         py + Math.sin(ang) * l * 0.55,
                         px + Math.cos(bendA) * l,
                         py + Math.sin(bendA) * l);
      c.stroke();
    }
  }
  /* Painted flank wash: grizzle, hump shade and creases only. The
     fill is translucent (the dimensional fur volume shows through),
     there is NO ink outline, and featherMask dissolves every edge
     well inside the panel, so nothing oval-shaped can read against
     the body. Back tufts are drawn as loose stroke fans, not solid
     triangles, and they feather out with everything else. */
  function flankTexture(o) {
    const { ctx: c, map } = sheet(1024, 640, 1000);
    const { oval, path, linear, within } = artist(c);
    const bodyPath = new Path2D(
      'M96 330 Q84 168 292 118 Q418 48 566 84 Q836 78 922 214 ' +
      'Q976 322 916 428 Q806 522 556 528 Q292 536 168 458 ' +
      'Q88 408 96 330 Z');
    path(bodyPath, linear(110, 60, 920, 580,
      hexA(o.dark, 0.52), hexA(o.body, 0.34), hexA(o.dark, 0.46)));
    within(bodyPath, () => {
      oval(428, 198, 238, 124, 'rgba(52,30,12,.30)');       // hump shade
      oval(452, 168, 150, 66, 'rgba(240,214,168,.20)');     // grizzle crest
      oval(566, 452, 310, 84, 'rgba(255,220,170,.10)');     // belly light
      oval(282, 336, 92, 156, 'rgba(40,22,8,.26)');         // shoulder crease
      oval(768, 340, 102, 150, 'rgba(40,22,8,.24)');        // hip crease
      oval(520, 300, 300, 170, 'rgba(255,226,180,.07)');    // flank sheen
    });
    c.save();
    c.clip(bodyPath);
    flowFur(c, 80, 40, 880, 520, 4200, o.seed,
      [hexA(o.dark, 0.55), hexA(o.body, 0.5), hexA(o.light, 0.42),
       'rgba(238,214,172,.30)'], 44);
    flowFur(c, 150, 70, 720, 200, 1300, o.seed + 7,
      ['rgba(242,220,182,.34)', hexA(o.light, 0.4)], 38);
    c.restore();
    // Loose back-fur fans poking past the spine line; the feather
    // mask below fades their roots into the wash.
    const r = random(o.seed + 11);
    c.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const x = 210 + r() * 640;
      const y = 118 - Math.abs(x - 470) * 0.055 + r() * 26;
      const l = 26 + r() * 40;
      c.strokeStyle = i % 3 ? hexA(o.dark, 0.6) : hexA(o.light, 0.45);
      c.lineWidth = 2.4 + r() * 3;
      c.beginPath();
      c.moveTo(x, y + 22);
      c.quadraticCurveTo(x + l * 0.3, y - l * 0.5, x + l * 0.72, y - l);
      c.stroke();
    }
    featherMask(c, 508, 306, 512, 322, 0.58);
    return map;
  }
  /* Painted muzzle leather: wrapped around the snout ellipsoid, so
     the mouth line, chin shadow and whisker pores are canvas work,
     not modelled detail. u runs around the snout, v top-to-chin. */
  function muzzleTexture(o) {
    const { ctx: c, map } = sheet(512, 320, 500);
    const { oval, line, linear } = artist(c);
    c.fillStyle = linear(0, 0, 0, 312,
      o.muzzle, hexA(o.muzzle, 0.92), o.dark);
    c.fillRect(0, 0, 512, 320);
    const r = random(o.seed + 21);
    c.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {          // short muzzle bristles
      const x = r() * 500, y = 30 + r() * 250, l = 8 + r() * 16;
      c.strokeStyle = r() < 0.5 ? hexA(o.dark, 0.35)
                                : 'rgba(255,238,205,.30)';
      c.lineWidth = 1.4 + r() * 1.8;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l * 0.35, y + l);
      c.stroke();
    }
    oval(250, 74, 128, 46, 'rgba(70,42,18,.30)');   // nose bridge shade
    line('M52 218 Q250 252 448 218', 'rgba(46,24,8,.75)', 10);
    line('M250 218 Q248 258 250 292', 'rgba(46,24,8,.55)', 8);
    for (let i = 0; i < 26; i++) {            // whisker pores
      const side = i % 2 ? 1 : -1;
      const x = 250 + side * (34 + (i >> 1) * 15 + r() * 8);
      const y = 158 + ((i >> 1) % 4) * 17 + r() * 7;
      oval(x, y, 3.4, 3.4, 'rgba(52,30,12,.65)');
    }
    oval(250, 300, 150, 26, 'rgba(40,22,8,.35)');   // chin shadow
    map.wrapS = THREE.RepeatWrapping;
    return map;
  }
  /* Painted ear: fur outside, warm inner-ear hollow with a pale rim,
     wrapped on the ear ellipsoid. */
  function earTexture(o) {
    const { ctx: c, map } = sheet(384);
    const { oval, linear } = artist(c);
    c.fillStyle = linear(0, 0, 384, 384, o.body, o.dark);
    c.fillRect(0, 0, 384, 384);
    const r = random(o.seed + 31);
    c.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const x = r() * 384, y = r() * 384, l = 12 + r() * 24;
      c.strokeStyle = r() < 0.55 ? hexA(o.dark, 0.5)
                                 : hexA(o.light, 0.45);
      c.lineWidth = 1.8 + r() * 2.4;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l * 0.3, y + l);
      c.stroke();
    }
    oval(192, 205, 104, 122, 'rgba(146,92,62,.92)');       // inner ear
    oval(192, 218, 74, 92, 'rgba(94,52,34,.92)');          // hollow
    oval(192, 238, 42, 54, 'rgba(58,30,18,.9)');
    const rim = new Path2D();
    rim.ellipse(192, 205, 104, 122, 0, 0, Math.PI * 2);
    c.strokeStyle = hexA(o.light, 0.75);
    c.lineWidth = 13;
    c.stroke(rim);
    for (let i = 0; i < 60; i++) {            // inner-ear fuzz
      const a = r() * Math.PI * 2;
      const x = 192 + Math.cos(a) * 88, y = 205 + Math.sin(a) * 104;
      c.strokeStyle = 'rgba(240,214,180,.5)';
      c.lineWidth = 2 + r() * 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
      c.stroke();
    }
    return map;
  }
  /* Painted amber iris wrapped on the eye ball: dark rim, amber
     ring, black pupil, one hard glint. Reads at reel size where a
     flat black bead did not. */
  function irisTexture(seed) {
    const { ctx: c, map } = sheet(256);
    const { oval, radial } = artist(c);
    c.fillStyle = '#241207';
    c.fillRect(0, 0, 256, 256);
    oval(128, 128, 104, 104,
      radial(128, 128, 104, '#0e0703', '#3a1e08', '#8a5a1e', '#c98f3a'));
    const r = random(seed);
    c.lineCap = 'round';
    for (let i = 0; i < 130; i++) {           // iris fibres
      const a = r() * Math.PI * 2;
      const r0 = 40 + r() * 22, r1 = 78 + r() * 24;
      c.strokeStyle = r() < 0.5 ? 'rgba(52,30,8,.8)'
                                : 'rgba(232,178,96,.75)';
      c.lineWidth = 1.6 + r() * 2;
      c.beginPath();
      c.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
      c.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
      c.stroke();
    }
    oval(128, 128, 44, 50, '#070302');        // pupil
    oval(102, 92, 15, 19, 'rgba(255,255,255,.95)');
    oval(150, 158, 7, 9, 'rgba(255,240,210,.55)');
    return map;
  }
  /* Painted claw horn: pale tip grading to a dark root with length
     streaks, wrapped on each claw cone. */
  function clawTexture(seed) {
    const { ctx: c, map } = sheet(192, 384, 192);
    const { linear } = artist(c);
    c.fillStyle = linear(0, 0, 0, 384,
      '#f6ecd4', '#e2d0a8', '#b49a6e', '#6e5636');
    c.fillRect(0, 0, 192, 384);
    const r = random(seed);
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = r() * 192, y = r() * 300, l = 40 + r() * 90;
      c.strokeStyle = r() < 0.5 ? 'rgba(110,86,54,.4)'
                                : 'rgba(255,250,232,.5)';
      c.lineWidth = 1.4 + r() * 2.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + (r() - 0.5) * 10, y + l);
      c.stroke();
    }
    return map;
  }
  /* Feathered cheek-ruff tuft panel beside the jaw: loose stroke
     fan only, alpha-feathered, so the head gains a grizzly ruff
     silhouette without a hard card edge. */
  function cheekTuftTexture(o) {
    const { ctx: c, map } = sheet(384, 512, 384);
    const r = random(o.seed + 41);
    c.lineCap = 'round';
    for (let i = 0; i < 520; i++) {
      const x = 40 + r() * 300, y = 30 + r() * 330;
      const l = 46 + r() * 90;
      const ang = 1.15 + (x - 192) / 420 + (r() - 0.5) * 0.4;
      c.strokeStyle = [hexA(o.dark, 0.65), hexA(o.body, 0.6),
                       hexA(o.light, 0.5)][(r() * 3) | 0];
      c.lineWidth = 2.4 + r() * 3.6;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + Math.cos(ang) * l * 0.5,
                         y + Math.sin(ang) * l * 0.5,
                         x + Math.cos(ang + 0.14) * l,
                         y + Math.sin(ang + 0.14) * l);
      c.stroke();
    }
    featherMask(c, 192, 256, 196, 262, 0.5);
    return map;
  }
  /* Painted X eye for the carcass pose (polish pass 3): cream halo
     under an ink X so it reads on brown fur at reel size. Laid over
     the dimensional eye as a canvas panel — painted-canvas lock. */
  function deadEyeTexture() {
    const { ctx: c, map } = sheet(256);
    const { line } = artist(c);
    line('M54 54 L202 202 M202 54 L54 202', '#f3ead2', 40);
    line('M54 54 L202 202 M202 54 L54 202', INK, 22);
    return map;
  }
  function makeBear(o = {}) {
    const s = o.scale ?? 1;
    const colors = {
      body: o.body ?? '#7a4a26', dark: o.dark ?? '#59331a',
      light: o.light ?? '#a9743f', muzzle: o.muzzle ?? '#c9a06b',
      seed: o.seed ?? 1823,
    };
    const root = bundle(new THREE.Group(), 0, 0, 0, o.name || 'bear');
    const shadow = blobShadow(root, ground, 2.1 * s, 0.85 * s, 0.8);
    const rig = bundle(root, 0.44 * s, 0, 0, 'rear-pivot');
    const b = bundle(rig, -0.44 * s, 0, 0);
    b.scale.set(s * (o.facing ?? 1), s, s);   // facing -1 flips to face right
    /* Build variants so the cast never reads as clones: the adult
       mother is long, humped and heavy-pawed; cubs are rounder with
       almost no hump, bigger ears and shorter muzzles, and the two
       cubs differ from each other — 'cub-round' (short legs, big
       head, blunt muzzle) vs 'cub-lean' (longer legs, narrower
       body, longer muzzle). Callers may pass o.build; otherwise it
       derives from scale/seed so existing staging (mother 0.84,
       cubs 0.44 seeds 2101/2202) gets distinct cubs for free. */
    const build = o.build ||
      (s > 0.6 ? 'adult' : (colors.seed % 2 ? 'cub-round' : 'cub-lean'));
    const P = {
      adult:     { bodyRx: 0.76, bodyRy: 0.51, hump: 1.0, head: 1.0,
                   muzzleL: 1.0, ear: 1.0, legR: 1.0, paw: 1.0,
                   clawL: 1.0, cheek: 1.0 },
      'cub-round': { bodyRx: 0.66, bodyRy: 0.52, hump: 0.32, head: 1.14,
                   muzzleL: 0.78, ear: 1.34, legR: 1.18, paw: 1.16,
                   clawL: 0.55, cheek: 0.8 },
      'cub-lean':  { bodyRx: 0.72, bodyRy: 0.45, hump: 0.45, head: 1.04,
                   muzzleL: 0.94, ear: 1.16, legR: 0.86, paw: 0.92,
                   clawL: 0.68, cheek: 0.9 },
    }[build] || { bodyRx: 0.76, bodyRy: 0.51, hump: 1.0, head: 1.0,
                   muzzleL: 1.0, ear: 1.0, legR: 1.0, paw: 1.0,
                   clawL: 1.0, cheek: 1.0 };
    const furMat = new THREE.MeshPhongMaterial({
      map: furTexture(colors.body, colors.dark, colors.light, colors.seed),
      shininess: 6, specular: 0x332211,
    });
    const darkMat = new THREE.MeshPhongMaterial({
      map: furTexture(colors.dark, '#3a2110', colors.body, colors.seed + 3),
      shininess: 6,
    });
    const muzzleMat = new THREE.MeshPhongMaterial({
      map: muzzleTexture(colors), shininess: 10, specular: 0x443322,
    });
    const earMat = new THREE.MeshPhongMaterial({
      map: earTexture(colors), shininess: 5,
    });
    const clawMat = new THREE.MeshPhongMaterial({
      map: clawTexture(colors.seed + 51), shininess: 22,
      specular: 0x776644,
    });
    function ball(parent, mat, x, y, z, rx, ry, rz) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat);
      m.position.set(x, y, z);
      m.scale.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    const unitCone = new THREE.ConeGeometry(1, 1, 9);
    function cone(parent, mat, radius, len) {
      const m = new THREE.Mesh(unitCone, mat);
      m.scale.set(radius, len, radius);
      parent.add(m);
      return m;
    }
    function legCyl(parent, mat, radius) {
      const m = new THREE.Mesh(
        new THREE.CapsuleGeometry(radius, 1, 4, 14), mat);
      m.castShadow = true;
      parent.add(m);
      m.userData.set = (ax, ay, bx, by) => {
        const dx = bx - ax, dy = by - ay;
        m.position.set((ax + bx) / 2, (ay + by) / 2, m.position.z);
        m.scale.set(1, Math.max(Math.hypot(dx, dy) - radius, 0.05), 1);
        m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      };
      return m;
    }
    // far legs (darker, behind body volume)
    const legFarF = legCyl(b, darkMat, 0.105 * P.legR);
    legFarF.position.z = -0.17;
    const legFarH = legCyl(b, darkMat, 0.12 * P.legR);
    legFarH.position.z = -0.17;
    const pawFarF = ball(b, darkMat, 0, 0, -0.17,
                         0.14 * P.paw, 0.08, 0.11);
    const pawFarH = ball(b, darkMat, 0, 0, -0.17,
                         0.15 * P.paw, 0.08, 0.11);
    // dimensional body volume + feathered flank wash curved onto it
    const bodyG = bundle(b, 0, 0, 0, 'body');
    ball(bodyG, furMat, 0.02, 0.82, 0, P.bodyRx, P.bodyRy, 0.36);
    ball(bodyG, furMat, -0.34, 0.82 + 0.24 * P.hump, 0,
         0.42 * (0.55 + 0.45 * P.hump), 0.34 * P.hump + 0.06, 0.3);
    ball(bodyG, furMat, 0.58, 0.86, 0, 0.38, 0.46 * (0.8 + 0.2 * P.hump),
         0.34);                                              // rear mass
    /* Flank wash: wider than the old panel so its feathered rim
       dissolves over the body's own curve instead of ending on it,
       geometry bent to hug the ellipsoid (z falls off toward the
       shoulder/hip ends), seated slightly INTO the volume
       (z 0.345 < surface 0.36) so no flat card edge floats proud,
       and alphaTest dropped so the feather gradient survives.
       Bottom stays at local y ~0.48 so legs/paws read under it. */
    const flank = layer(bodyG, flankTexture(colors), 1.62, 0.86,
                        -0.02, 0.90, 0.345, 0.6);
    flank.material.fog = true;
    flank.material.alphaTest = 0.015;
    flank.material.opacity = 0.92;
    flank.geometry = new THREE.PlaneGeometry(1.62, 0.86, 28, 14);
    {
      const pos = flank.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i) / 0.81, py = pos.getY(i) / 0.43;
        pos.setZ(i, -0.16 * px * px - 0.07 * py * py);
      }
      flank.geometry.computeVertexNormals();
    }
    ball(bodyG, furMat, -0.60, 1.0, 0, 0.36, 0.34, 0.28);    // neck bridge
    ball(bodyG, darkMat, 0.82, 0.92, 0, 0.11, 0.13, 0.1);   // tail stub
    // near hind leg
    const legH = legCyl(b, furMat, 0.13 * P.legR);
    legH.position.z = 0.16;
    // Group (not the scaled ball itself) so hind claws can parent
    // to it without inheriting the ellipsoid squash.
    const pawH = bundle(b, 0, 0, 0.16, 'hind-paw');
    ball(pawH, darkMat, 0, 0, 0, 0.16 * P.paw, 0.085, 0.12);
    // head: dimensional skull/snout/ears/jaw, faces left toward Hugh
    const head = bundle(b, -0.84, 1.06, 0.02, 'bear-head');
    const hs = (o.headScale ?? 1) * P.head;
    head.scale.setScalar(hs);
    // Ears wear the painted ear texture (inner hollow + pale rim);
    // cubs get proportionally bigger, rounder ears set wider.
    const earR = 0.115 * P.ear;
    ball(head, earMat, 0.14, 0.26, -0.13, earR * 0.92, earR * 0.92, 0.065);
    ball(head, furMat, 0.03, 0.05, 0, 0.33, 0.31, 0.26);        // skull+crown
    const nearEar = ball(head, earMat, -0.03, 0.285, 0.11,
                         earR, earR, 0.075);
    nearEar.rotation.x = -0.35;            // inner ear tips to camera
    nearEar.rotation.z = 0.18;
    // Feathered cheek ruff behind the jaw (painted stroke fan).
    const cheek = layer(head, cheekTuftTexture(colors),
                        0.34 * P.cheek, 0.46 * P.cheek,
                        0.16, -0.10, 0.20, 0.55, false);
    cheek.material.alphaTest = 0.015;
    cheek.rotation.z = -0.22;
    const jaw = bundle(head, -0.08, -0.17, 0.02, 'jaw');
    ball(jaw, muzzleMat, -0.15 * P.muzzleL, -0.045, 0,
         0.2 * P.muzzleL, 0.09, 0.13);                          // lower jaw
    const mouthIn = ball(head, new THREE.MeshBasicMaterial(
      { color: 0x57150f }), -0.26 * P.muzzleL, -0.17, 0.03,
      0.14 * P.muzzleL, 0.075, 0.1);
    // Snout: painted muzzle leather over a dished bridge + forehead
    // stop, so the profile steps skull -> stop -> muzzle like a
    // grizzly instead of one smooth egg.
    ball(head, furMat, -0.17, 0.07, 0.02, 0.17, 0.15, 0.17);    // stop
    ball(head, muzzleMat, -0.25 * P.muzzleL, -0.055, 0.02,
         0.225 * P.muzzleL, 0.15, 0.16);                        // snout
    ball(head, muzzleMat, -0.36 * P.muzzleL, -0.10, 0.02,
         0.13 * P.muzzleL, 0.105, 0.125);                       // muzzle tip
    const nose = ball(head, new THREE.MeshPhongMaterial(
      { color: 0x241207, shininess: 42, specular: 0x998866 }),
      -0.445 * P.muzzleL, -0.015, 0.03, 0.078, 0.06, 0.07);
    nose.rotation.z = 0.25;                // nose leather tilts up
    const toothMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 3; i++) {                               // upper fangs
      const fangLen = (i === 0 ? 0.13 : 0.09) * (0.6 + 0.4 * P.clawL);
      const fang = cone(head, toothMat, 0.026, fangLen);
      fang.position.set((-0.38 + i * 0.09) * P.muzzleL, -0.21, 0.1);
      fang.rotation.x = Math.PI;
      fang.rotation.z = 0.12 - i * 0.07;   // fangs rake slightly back
    }
    for (let i = 0; i < 4; i++) {                               // lower teeth
      const tooth = cone(jaw, toothMat, 0.02, 0.075);
      tooth.position.set((-0.3 + i * 0.075) * P.muzzleL, 0.03, 0.08);
    }
    // Amber painted iris; rotated so the pupil faces camera-left.
    const eye = ball(head, new THREE.MeshBasicMaterial(
      { map: irisTexture(colors.seed + 61) }),
      -0.16, 0.08, 0.235, 0.042, 0.049, 0.032);
    eye.rotation.y = -0.5;
    // X eye panel, faded in by pose({dead}) as the open eye closes.
    const deadEye = layer(head, deadEyeTexture(), 0.18, 0.18,
                          -0.16, 0.08, 0.275, 4, false);
    deadEye.visible = false;
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.13, 3, 8),
      darkMat);
    brow.position.set(-0.16, 0.17, 0.24);
    brow.rotation.z = 1.15;
    head.add(brow);
    // near front leg pivoted at the shoulder for the claw swipe
    const armF = bundle(b, -0.46, 0.74, 0.17, 'front-leg');
    const legF = legCyl(armF, furMat, 0.12 * P.legR);
    const pawF = bundle(armF, 0, 0, 0.01, 'front-paw');
    ball(pawF, darkMat, 0, 0, 0, 0.155 * P.paw, 0.1, 0.12);
    /* Claws: painted horn texture, each a two-segment curve (root
       cone + hooked tip cone) splayed across the paw, middle pair
       longest — grizzly digging claws, not four identical spikes.
       Cub claws are short nubs by P.clawL. */
    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) / 1.5;               // -1 .. 1
      const clawLen = (0.16 - Math.abs(spread) * 0.035) * P.clawL;
      const clawG = bundle(pawF, -0.115 + i * 0.07, -0.07, 0.085,
                           `claw-${i}`);
      const root = cone(clawG, clawMat, 0.024, clawLen * 0.72);
      root.position.y = -clawLen * 0.3;
      root.rotation.x = Math.PI;
      root.castShadow = true;
      const tip = cone(clawG, clawMat, 0.015, clawLen * 0.55);
      tip.position.set(-clawLen * 0.16, -clawLen * 0.78, 0);
      tip.rotation.x = Math.PI;
      tip.rotation.z = 0.62;                // hook curls toward paw
      tip.castShadow = true;
      clawG.rotation.z = 0.30 + spread * 0.16;
      clawG.rotation.y = -spread * 0.38;    // fan out across the paw
    }
    // Hind claws: shorter, blunter, on the near hind paw.
    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) / 1.5;
      const claw = cone(pawH, clawMat, 0.02, 0.09 * P.clawL + 0.02);
      claw.position.set(-0.10 + i * 0.065, -0.085, 0.07);
      claw.rotation.x = Math.PI;
      claw.rotation.z = 0.45 + spread * 0.12;
      claw.castShadow = true;
    }

    function pose(p = {}) {
      /* Polish pass 3 carcass pose: dead 0..1 collapses the bear in
         place — body squashes to a low mound (top ~0.63 local vs
         ~1.40 alive), head drops cheek-to-ground with the snout
         down, legs fold flat along the dirt, open eye closes and
         the painted X eye fades in. No standing legs, no head-up
         profile, nothing moves once dead reaches 1. Callers drive
         it with the shot's drop ease (rescue) or hold it at 1 for
         the whole beat (hook); the bear never translates. */
      const dead = clamp(p.dead ?? 0);
      const rear = clamp(p.rear ?? 0) * (1 - dead);
      const run = clamp(p.run ?? 0) * (1 - dead);
      const g = p.gallop ?? 0;
      rig.rotation.z = -rear * 0.60;
      b.position.y = ((p.bob ?? 0) +
        Math.abs(Math.sin(g)) * 0.07 * run) * (1 - dead) - 0.015 * dead;
      bodyG.scale.set(1 + 0.07 * dead, 1 - 0.48 * dead, 1 + 0.18 * dead);
      bodyG.position.y = -0.10 * dead;
      bodyG.rotation.z = Math.sin(g) * 0.045 * run - rear * 0.08 +
                         0.05 * dead;
      head.position.set(
        mix(-0.84 + (p.headX ?? 0), -0.96, dead),
        mix(1.06 + (p.headY ?? 0) + Math.sin(g + 0.6) * 0.03 * run,
            0.30, dead),
        mix(0.02, 0.10, dead));
      head.scale.set(hs, hs * (1 - 0.12 * dead), hs);
      head.rotation.set(0.30 * dead, -0.12 * dead,
        mix((p.headTilt ?? 0) + rear * 0.30, 0.42, dead));
      eye.scale.y = 0.049 * (1 - 0.88 * dead);
      eye.visible = dead < 0.85;
      eyeGlint.visible = dead < 0.35;
      deadEye.visible = dead > 0.25;
      deadEye.material.opacity = clamp((dead - 0.25) / 0.5);
      const jawOpen = mix(clamp(p.jaw ?? 0.35), 0.16, dead);
      jaw.rotation.z = jawOpen * 0.38;
      jaw.position.y = -0.17 - jawOpen * 0.025;
      mouthIn.scale.y = 0.03 + jawOpen * 0.075;
      brow.rotation.z = mix(1.15, 1.45, dead);   // brow droops shut
      brow.position.y = mix(0.17, 0.13, dead);
      const plant = (leg, paw, hx, hy, fx, fy) => {
        leg.userData.set(hx, hy, fx, fy + 0.05);
        paw.position.set(fx - 0.03, Math.max(fy, 0.075), paw.position.z);
      };
      /* Folded carcass legs: hips drop to mound height and paws
         splay flat along the ground (front pair toward the head,
         hind pair toward the tail) — no vertical standing leg
         remains. Near legs come in front of the painted flank
         (z 0.42 > flank 0.36) so the fold reads instead of hiding
         behind the mound panel. */
      const fold = (leg, paw, hx, hy, fx, fy, dhx, dhy, dfx, dfy) =>
        plant(leg, paw, mix(hx, dhx, dead), mix(hy, dhy, dead),
              mix(fx, dfx, dead), mix(fy, dfy, dead));
      fold(legFarF, pawFarF, -0.38, 0.66,
        -0.44 + Math.sin(g + 2.6) * 0.3 * run,
        0.075 + Math.max(0, Math.cos(g + 2.6)) * 0.16 * run,
        -0.36, 0.30, -0.72, 0.09);
      fold(legFarH, pawFarH, 0.52, 0.68,
        0.5 + Math.sin(g + 0.8) * 0.3 * run,
        0.075 + Math.max(0, Math.cos(g + 0.8)) * 0.16 * run,
        0.50, 0.30, 0.88, 0.09);
      legH.position.z = mix(0.16, 0.42, dead);
      pawH.position.z = mix(0.16, 0.42, dead);
      fold(legH, pawH, 0.46, 0.7,
        0.44 + Math.sin(g) * 0.32 * run,
        0.075 + Math.max(0, Math.cos(g)) * 0.18 * run,
        0.44, 0.27, 0.80, 0.10);
      const swipe = clamp(p.swipe ?? 0) * (1 - dead);
      const pawRaise = Math.max(rear, swipe);
      // Swipe endpoint raised/extended (polish pass 2): the paw now
      // lands at shoulder height, reaching Hugh, instead of dropping
      // to belly height short of him (claw-contact gap).
      // Near front leg folds flat toward the head when dead: the
      // shoulder itself drops to mound height and comes in front of
      // the flank, so the leg lies along the dirt, never propping
      // the body up. Alive endpoints are unchanged.
      armF.position.set(mix(-0.46, -0.40, dead),
                        mix(0.74, 0.30, dead),
                        mix(0.17, 0.44, dead));
      const px = mix(mix(-0.52 + Math.sin(g + 3.4) * 0.3 * run,
                         -0.72 - swipe * 0.62, pawRaise),
                     -0.88, dead);
      const py = mix(mix(0.075 + Math.max(0, Math.cos(g + 3.4)) * 0.18 * run,
                         1.16 - swipe * 0.48, pawRaise),
                     0.10, dead);
      legF.userData.set(0, 0, px - armF.position.x, py - armF.position.y);
      pawF.position.set(px - armF.position.x, py - armF.position.y, 0.01);
      pawF.rotation.z = mix(-swipe * 0.7 - rear * 0.2, 0.55, dead);
      shadow(0.05, 0, 1);
      return {};
    }
    pose({});
    return { root, pose, head };
  }

  /* ================= flintlock rifle (1823) =================
     Painted panel: long octagonal barrel + ramrod, curved wooden stock
     with butt, lock plate, trigger guard — reads as a rifle, not a blade.
     Origin at the grip; +y toward the muzzle. */
  function rifleTexture() {
    const { ctx: c, map } = sheet(256, 1024, 256);
    const { oval, path, line, linear, seam } = artist(c);
    // barrel: dark steel with a bright top flat, muzzle at top
    path('M118 18 L140 18 L138 560 L120 560 Z',
      linear(116, 0, 142, 0, '#22262c', '#565e68', '#2c3138'), INK, 7);
    line('M129 24 L129 548', '#aeb8c2', 5);
    path('M122 18 L136 18 L129 2 Z', '#22262c', INK, 5);      // front sight
    // ramrod under the barrel with brass tip
    line('M150 120 L148 540', '#8a6a42', 9);
    oval(150, 112, 8, 12, '#d9a441', INK, 4);
    // forestock wood under barrel
    const fore = path('M104 300 L152 300 L150 600 L106 600 Z',
      linear(104, 0, 152, 0, '#6e4520', '#8a5a2c', '#5a3a1e'), INK, 8);
    furStrokes(c, fore, 104, 300, 48, 300, 90, 83,
      ['rgba(46,28,10,.5)', 'rgba(214,164,104,.4)'], 60, Math.PI / 2);
    for (const y of [360, 470]) {             // barrel bands
      path(`M102 ${y} L154 ${y} L154 ${y + 20} L102 ${y + 20} Z`,
           '#3c4148', INK, 6);
    }
    // lock plate + hammer (flintlock)
    oval(128, 622, 34, 46, '#8a8f96', INK, 8);
    oval(128, 622, 16, 24, '#565e68', INK, 6);
    path('M142 586 Q176 560 182 606 Q168 624 148 616 Z', '#3c4148', INK, 7);
    oval(178, 598, 11, 14, '#2c3138', INK, 5);                // flint jaw
    // curved stock + butt
    const stock = path(
      'M104 596 L154 596 L162 720 Q196 800 210 920 Q214 986 168 1002 ' +
      'Q104 1010 84 950 Q70 850 88 740 Q96 660 104 596 Z',
      linear(80, 600, 215, 1000, '#8a5a2c', '#6e4520', '#4e2f12'), INK, 10);
    furStrokes(c, stock, 80, 600, 140, 400, 220, 89,
      ['rgba(46,28,10,.5)', 'rgba(214,164,104,.42)'], 70, 1.25);
    seam('M96 700 Q140 760 150 900', 5, '#e8c98f', 12);
    // trigger guard + trigger
    path('M96 700 Q58 742 92 792 Q112 800 118 776 Q92 748 110 716 Z',
         '#3c4148', INK, 7);
    line('M104 726 Q96 750 108 766', '#22262c', 8);
    return map;
  }
  function makeRifle() {
    const g = bundle(new THREE.Group(), 0, 0, 0, 'rifle');
    // panel centre offset so the group origin sits at the grip (lock)
    const card = layer(g, rifleTexture(), 0.34, 1.36, 0, 0.16, 0, 1.75);
    card.name = 'rifle-card';
    return g;
  }

  return { makeHugh, makeBear, makeRifle, faceLayer };
})();
