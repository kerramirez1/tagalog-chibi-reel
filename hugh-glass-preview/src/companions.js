'use strict';
/* Companions — the two trappers who leave Hugh (hook T1, rescue T3,
   payoff T8). Painted-canvas lock, same construction as Cast.makeHugh:
   canvas-painted head/coat/boot panels (Paint.sheet/artist/panel,
   alphaTest) inside the real 3D set, Cast.faceLayer for the living
   face, Paint.bend/limb IK stick limbs, BLACK CIRCLE HANDS.
   Layer stack matches cast.js: coat renderOrder 1, limbs 1.5,
   hands/boots 2, head 3, face 4; depthWrite off on cards.
   Face front/three-quarter every frame: head slerps partway toward
   the camera and yaw is clamped — no back view, ever.
   Role 0: taller, broad, grey beard, wide-brim felt hat, russet coat.
   Role 1: shorter, stocky, moustache only, striped knit cap + red
   scarf, green coat. Distinct at reel size by silhouette alone.
   pose(p, camera) mirrors Hugh's params {x, hipY, lean, hands, feet,
   fear, gaze, blink, mouth, plant, t, yaw, headTilt, torsoTilt, down}
   plus optional {z, headX, bootTilt}; pure function of its inputs.
   Returns {headWorld, handWorld, contactError}. */
const Companions = (() => {
  const { clamp, mix, sheet, artist, panel, bundle, pigment,
          furStrokes, bend, limb, blobShadow, INK, V } = Paint;
  const ground = Wilderness.ground;

  const ROLES = [
    { // 0 — older, tall + broad, grey beard, felt hat, russet coat
      h: 1.07, w: 1.09, head: 0.97, faceRx: 326, faceRy: 330,
      skin: ['#fff6e8', '#f7e3c8', '#e8c9a4'],
      beard: ['#9a938a', '#7d766c', '#5d574f'], beardFull: true,
      hat: 'felt', hatCols: ['#4a4038', '#38302a', '#241e18'],
      coat: ['#9c4a2e', '#7e3a22', '#5d2a16'], trim: '#e8c98f',
      collar: 'fur', buttons: 2, boot: ['#4a3220', '#33220f', '#201405'],
      seed: 3101,
    },
    { // 1 — younger, short + stocky, moustache, knit cap, green coat
      h: 0.89, w: 1.14, head: 1.03, faceRx: 356, faceRy: 302,
      skin: ['#fffaf0', '#fdeed6', '#f0d2ac'],
      beard: ['#4a2d14', '#38220e', '#241505'], beardFull: false,
      hat: 'knit', hatCols: ['#7a2e2e', '#5d2222', '#421616'],
      coat: ['#4e6b3a', '#3d562c', '#2b3f1e'], trim: '#d9c9a0',
      collar: 'scarf', buttons: 1, boot: ['#3a2a1a', '#281a0c', '#170e04'],
      seed: 3202,
    },
  ];

  function layer(parent, map, w, h, x, y, z, order, shadow = true) {
    const part = panel(map, w, h, parent, x, y, z, shadow);
    part.renderOrder = order;
    part.material.depthWrite = false;
    return part;
  }

  function headTexture(R) {
    const { ctx: c, map } = sheet(1024, 1024, 1000);
    const { oval, path, line, radial, linear, within } = artist(c);
    // face: big oval wider than the torso, soft side shade
    const face = oval(500, 552, R.faceRx, R.faceRy,
      radial(455, 478, 560, ...R.skin), INK, 20);
    within(face, () => {
      oval(500 + R.faceRx * 0.82, 565, 140, 285, 'rgba(217,180,140,.42)');
      oval(500 - R.faceRx * 0.82, 565, 86, 250, 'rgba(255,255,255,.5)');
    });
    if (R.beardFull) {
      // grey beard: scalloped ring along the jaw, mouth clear above it
      const beardPath = new Path2D();
      beardPath.ellipse(500, 592, R.faceRx - 8, R.faceRy - 34,
                        0, Math.PI * 0.08, Math.PI * 0.92);
      beardPath.ellipse(500, 552, R.faceRx - 56, R.faceRy - 92,
                        0, Math.PI * 0.92, Math.PI * 0.08, true);
      beardPath.closePath();
      path(beardPath, linear(180, 510, 820, 905, ...R.beard));
      furStrokes(c, beardPath, 165, 525, 670, 375, 620, R.seed,
        ['rgba(40,36,32,.55)', 'rgba(225,220,210,.5)',
         'rgba(130,122,112,.6)'], 34, 1.5);
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (0.14 + i * 0.072);
        oval(500 + Math.cos(a) * (R.faceRx - 24),
             582 + Math.sin(a) * (R.faceRy - 52), 52, 60,
             i % 2 ? R.beard[1] : R.beard[0]);
      }
    } else {
      // moustache only: two swept wings under the nose, chin bare;
      // short sideburns down the cheeks
      for (const s of [-1, 1]) {
        const wing = path(
          `M500 712 Q${500 + s * 90} 682 ${500 + s * 185} 706 ` +
          `Q${500 + s * 150} 748 500 736 Z`, R.beard[1], INK, 10);
        furStrokes(c, wing, Math.min(500, 500 + s * 185), 680, 185, 68,
          130, R.seed + s, ['rgba(20,12,4,.6)', 'rgba(150,104,60,.45)'],
          26, s > 0 ? 0.25 : Math.PI - 0.25);
        const burn = oval(500 + s * (R.faceRx - 26), 600, 42, 128,
          linear(500 + s * 280, 480, 500 + s * 390, 720, ...R.beard),
          INK, 12);
        furStrokes(c, burn, 500 + s * (R.faceRx - 26) - 42, 480, 84, 245,
          150, R.seed + 9 + s,
          ['rgba(20,12,4,.55)', 'rgba(150,104,60,.4)'], 30, 1.5);
      }
    }
    if (R.hat === 'felt') {
      // wide-brim felt hat: dome, band, broad flat brim over the brow
      const dome = path(
        'M268 372 Q262 168 420 112 Q500 84 584 112 Q742 168 736 372 ' +
        'Q500 318 268 372 Z',
        linear(270, 90, 740, 380, ...R.hatCols), INK, 20);
      furStrokes(c, dome, 265, 85, 475, 290, 520, R.seed + 3,
        ['rgba(16,12,8,.5)', 'rgba(190,170,140,.35)'], 38, 1.45);
      path('M262 330 Q500 278 742 330 L740 384 Q500 332 264 384 Z',
           '#6e4520', INK, 12);                       // leather band
      oval(660, 348, 20, 20, '#d9a441', INK, 8);      // brass buckle stud
      const brim = oval(500, 398, 468, 74,
        linear(40, 330, 960, 470, R.hatCols[0], R.hatCols[1],
               R.hatCols[2]), INK, 20);
      furStrokes(c, brim, 40, 330, 920, 140, 420, R.seed + 5,
        ['rgba(16,12,8,.45)', 'rgba(190,170,140,.3)'], 34, 0.12);
      line('M96 392 Q500 330 904 392', '#241e18', 10);
    } else {
      // striped knit cap: ribbed dome, folded cuff, pompom, ear flaps
      const dome = path(
        'M170 420 Q158 196 348 122 Q500 66 654 122 Q844 196 832 420 ' +
        'Q500 356 170 420 Z',
        linear(170, 80, 840, 430, ...R.hatCols), INK, 20);
      within(dome, () => {
        for (let i = 0; i < 5; i++) {                 // knit stripes
          const y = 168 + i * 52;
          path(`M140 ${y} Q500 ${y - 56} 862 ${y} L862 ${y + 24} ` +
               `Q500 ${y - 32} 140 ${y + 24} Z`,
               i % 2 ? 'rgba(232,220,192,.85)' : 'rgba(46,58,38,.8)');
        }
        for (let i = 0; i < 15; i++) {                // rib stitches
          const x = 215 + i * 41;
          line(`M${x} 150 Q${x + 8} 290 ${x - 4} 408`,
               'rgba(30,10,10,.35)', 7);
        }
      });
      oval(500, 84, 58, 52, '#e8dcc0', INK, 14);      // pompom
      furStrokes(c, oval(500, 84, 58, 52), 445, 35, 110, 100, 130,
        R.seed + 7, ['rgba(150,130,95,.6)', 'rgba(255,250,235,.7)'],
        22, 1.2);
      const cuff = path(
        'M158 408 Q500 344 844 408 L838 478 Q500 414 164 478 Z',
        linear(160, 350, 845, 485, '#5d2222', '#421616'), INK, 18);
      for (let i = 0; i < 16; i++) {
        const x = 205 + i * 40;
        line(`M${x} 402 Q${x + 4} 440 ${x} 472`, 'rgba(20,6,6,.5)', 8);
      }
      for (const s of [-1, 1]) {                      // short ear flaps
        const flap = oval(500 + s * (R.faceRx - 4), 548, 58, 104,
          linear(500 + s * 300, 450, 500 + s * 415, 650, ...R.hatCols),
          INK, 15);
        furStrokes(c, flap, 500 + s * (R.faceRx - 4) - 56, 450, 112, 200,
          140, R.seed + 11 + s,
          ['rgba(30,10,10,.5)', 'rgba(232,220,192,.3)'], 28, 1.5);
      }
      void cuff;
    }
    return map;
  }

  function coatTexture(R) {
    const { ctx: c, map } = sheet(768, 960, 700);
    const { oval, path, line, seam, linear, within } = artist(c);
    const hemY = R.collar === 'fur' ? 668 : 620;      // long vs short coat
    let d = `M162 152 Q350 110 538 152 L574 ${hemY} `;
    for (let i = 0; i < 8; i++) {                     // hem fringe
      const x = 574 - i * 56;
      d += `L${x - 28} ${hemY + 92} L${x - 56} ${hemY} `;
    }
    d += `L126 ${hemY} Z`;
    const coat = path(d, linear(135, 140, 585, 770, ...R.coat), INK, 22);
    within(coat, () => {
      path(`M126 ${hemY} L574 ${hemY} L592 775 L108 775 Z`,
           'rgba(30,18,8,.32)');
      path('M472 132 L584 152 L604 775 L502 775 Z',
           'rgba(255,225,170,.22)');
    });
    pigment(c, coat, 125, 120, 460, 650, 5200, R.seed + 13,
      'rgba(28,16,8,.16)', 'rgba(255,232,190,.15)');
    // shirt V + centre seam
    path('M284 140 L416 140 L384 404 L316 404 Z', '#e2d4b4', INK, 13);
    line('M350 404 L350 640', 'rgba(24,14,6,.65)', 11);
    // buttons: double row (role 0) or single row (role 1)
    const cols = R.buttons === 2 ? [252, 448] : [448];
    for (const bx of cols) {
      for (let i = 0; i < 3; i++) {
        const by = 452 + i * 74;
        oval(bx, by, 25, 25, '#d9a441', INK, 8);
        oval(bx - 7, by - 7, 8, 8, '#ffe9b0');
      }
    }
    if (R.buttons === 1) {                            // patch pocket + flap
      path('M196 470 L308 470 L300 590 L204 590 Z',
           'rgba(24,36,16,.45)', INK, 10);
      path('M192 446 L312 446 L308 492 L196 492 Z', R.coat[1], INK, 10);
      seam('M206 482 L298 482 M214 500 L290 500', 5, R.trim, 12);
    } else {                                          // chest strap + horn
      c.save();
      c.translate(350, 396); c.rotate(-0.58);
      path('M-300 -32 L300 -32 L300 32 L-300 32 Z', '#4e3421', INK, 13);
      seam('M-290 -17 L290 -17 M-290 17 L290 17', 5, R.trim, 13);
      c.restore();
      const horn = path(
        'M508 512 Q566 560 552 646 Q540 700 492 706 Q462 660 474 596 ' +
        'Q484 542 508 512 Z',
        linear(470, 510, 565, 710, '#e8dcc0', '#c9b183', '#a68d5c'),
        INK, 12);
      furStrokes(c, horn, 465, 510, 105, 200, 90, R.seed + 17,
        ['rgba(110,84,44,.5)', 'rgba(255,246,220,.55)'], 34, 1.3);
      oval(512, 522, 24, 18, '#6e4520', INK, 8);      // horn cap
    }
    // belt + buckle
    path(`M134 ${hemY - 66} L566 ${hemY - 66} L572 ${hemY + 4} ` +
         `L128 ${hemY + 4} Z`, '#3c2812', INK, 15);
    path(`M306 ${hemY - 72} L394 ${hemY - 72} L394 ${hemY + 10} ` +
         `L306 ${hemY + 10} Z`, '#d9a441', INK, 12);
    path(`M326 ${hemY - 54} L374 ${hemY - 54} L374 ${hemY - 8} ` +
         `L326 ${hemY - 8} Z`, '#6e4a18', INK, 8);
    if (R.collar === 'fur') {
      const collar = oval(350, 130, 202, 76,
        linear(150, 58, 550, 205, '#6e5a44', '#4a3a28', '#33261a'),
        INK, 18);
      furStrokes(c, collar, 150, 55, 400, 152, 440, R.seed + 19,
        ['rgba(28,20,12,.55)', 'rgba(214,196,160,.45)'], 34, 1.5);
    } else {
      // red scarf: wrap ring + hanging tail with fringe
      const wrap = oval(350, 138, 196, 70,
        linear(155, 70, 545, 210, '#a83a32', '#7e2a24', '#5d1e18'),
        INK, 18);
      for (let i = 0; i < 9; i++) {
        const x = 205 + i * 37;
        line(`M${x} 96 Q${x + 14} 140 ${x + 2} 186`,
             'rgba(60,14,10,.45)', 8);
      }
      void wrap;
      let tail = 'M420 178 L506 196 L492 392 ';
      for (let i = 0; i < 3; i++) {
        const x = 492 - i * 30;
        tail += `L${x - 15} 448 L${x - 30} 392 `;
      }
      tail += 'L408 392 Z';
      path(tail, linear(405, 180, 510, 450, '#a83a32', '#6e241e'),
           INK, 13);
      seam('M428 230 L494 246 M424 300 L490 316', 5, '#e8dcc0', 12);
    }
    return map;
  }

  function bootTexture(R) {
    const { ctx: c, map } = sheet(384, 256, 340);
    const { path, line, linear, seam } = artist(c);
    const boot = path(
      'M96 22 L196 22 L200 118 Q262 132 292 168 Q306 196 288 214 ' +
      'L84 214 Q64 196 78 150 L88 60 Z',
      linear(80, 20, 300, 220, ...R.boot), INK, 16);
    pigment(c, boot, 70, 20, 240, 200, 1500, R.seed + 23,
      'rgba(12,6,2,.25)', 'rgba(214,180,130,.18)');
    path('M84 22 L204 22 L206 62 L82 62 Z', R.boot[0], INK, 12);
    seam('M92 44 L198 44', 5, R.trim, 11);
    path('M70 196 L298 196 L300 228 L68 228 Z', '#1c1206', INK, 12);
    line('M120 84 L188 96 M118 118 L192 130', R.trim, 7);
    return map;
  }

  function makeCompanion(role) {
    const R = ROLES[role === 1 ? 1 : 0];
    const root = bundle(new THREE.Group(), 0, 0, 0,
                        `companion-${role === 1 ? 1 : 0}`);
    const body = bundle(root, 0, 0, 0, 'body');
    const headRoot = bundle(root, 0, 0, 0.04, 'head');
    const face = Cast.faceLayer();
    const coat = layer(body, coatTexture(R), 0.57 * R.w, 0.82 * R.h,
                       0, 0.30 * R.h, 0, 1);
    // Head card enlarged vs the first pass (0.80): at reel size the
    // felt-hat companion's face read small under his brim and narrower
    // than his coat. Face layer scales with the card so features stay
    // registered; head still wider than the torso, front/three-quarter.
    const headCard = layer(headRoot, headTexture(R),
                           0.87 * R.head, 0.87 * R.head, 0, 0, 0, 3);
    void headCard;
    layer(headRoot, face.map, 0.715 * R.head, 0.51 * R.head,
          0, -0.05 * R.h, 0.016, 4, false);
    const bootMap = bootTexture(R);
    const handR = 0.06;
    const sides = [-1, 1].map(s => {
      const hand = new THREE.Mesh(
        new THREE.CircleGeometry(handR, 28),
        new THREE.MeshBasicMaterial({ color: INK,
                                      side: THREE.DoubleSide }));
      hand.renderOrder = 2;
      hand.castShadow = true;
      root.add(hand);
      const boot = layer(root, bootMap, 0.25, 0.165, 0, 0, 0.03, 2);
      return { s, arm: limb(root, 0.031), leg: limb(root, 0.036),
               hand, boot };
    });
    const seatShadow = blobShadow(root, ground, 1.15 * R.w, 0.62, 0.75);
    const headWorld = V();
    const handWorld = [V(), V()];
    let contactError = 0;

    /* Same contract as Hugh.pose: hands/feet are [x, y] in root space,
       root sits on analytic ground(x, z). Planted hands derive y from
       ground() and the contact error is measured, not eyeballed. */
    function pose(p = {}, camera) {
      const hipY = p.hipY ?? 0.78 * R.h;
      const lean = p.lean ?? 0;
      const breath = 0.008 * Math.sin(3.1 * (p.t ?? 0) + role * 1.7);
      const rx = p.x ?? 0, rz = p.z ?? 0;
      root.position.set(rx, ground(rx, rz), rz);
      const hipNorm = hipY / R.h;
      const seatedRaw = clamp((0.55 - hipNorm) / 0.35);
      const seatedAmt = seatedRaw * seatedRaw * (3 - 2 * seatedRaw);
      const rise = clamp((hipNorm - 0.24) / 0.20) *
                   clamp((0.79 - hipNorm) / 0.20);
      const stretch = clamp((hipNorm - 0.79) / 0.04);
      body.position.set(lean * 0.5, hipY - 0.07 * seatedAmt * R.h,
                        0.05 * rise);
      body.rotation.z = -clamp(p.torsoTilt ?? 0, -0.28, 0.28);
      body.scale.set(1 + 0.10 * seatedAmt - 0.03 * stretch,
                     1 - 0.30 * seatedAmt - 0.06 * rise + 0.05 * stretch,
                     1);
      const headTilt = clamp(p.headTilt ?? 0, -0.22, 0.22);
      const headPos = V(lean + clamp(p.headX ?? 0, -0.10, 0.10),
        hipY + mix(0.845, 0.64, seatedAmt) * R.h - 0.04 * rise +
          0.03 * stretch + breath - 0.05 * clamp(p.down ?? 0, 0, 1),
        0.04 + 0.03 * rise);
      headRoot.position.copy(headPos);
      if (camera) {
        const base = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(0, clamp(p.yaw ?? 0, -0.4, 0.4), -headTilt));
        headRoot.quaternion.copy(base).slerp(camera.quaternion, 0.55);
        headRoot.rotateZ(-headTilt * 0.5);
      } else {
        headRoot.rotation.z = -headTilt;
      }
      coat.rotation.z = lean * 0.35;
      const fear = clamp(p.fear ?? 0.3);
      face.draw({
        open: 1 - clamp(p.blink ?? 0),
        shock: 0.18 + 0.72 * fear,
        look: clamp(p.gaze ?? 0, -1, 1),
        down: clamp(p.down ?? 0, 0, 1),
        frown: clamp(p.frown ?? fear * 0.8),
        mouth: clamp(p.mouth ?? fear * 0.6),
        yaw: clamp(p.gaze ?? 0, -1, 1) * 0.55,
      });
      const plant = clamp(p.plant ?? 0);
      const hands = p.hands ||
        [[-0.42 * R.w, hipY + 0.12], [0.42 * R.w, hipY + 0.12]];
      const feet = p.feet || [[-0.20, 0.05], [0.22, 0.05]];
      contactError = 0;
      root.updateMatrixWorld(true);
      sides.forEach(({ s, arm, leg, hand, boot }, i) => {
        const handSeatX = s * (i === 0 ? 0.36 : 0.39) * R.w;
        const handX = s * Math.min(Math.abs(hands[i][0]),
          mix(Math.abs(hands[i][0]), Math.abs(handSeatX), seatedAmt));
        const shoulder = V(
          s * mix(0.215, 0.20, seatedAmt) * R.w + lean * 0.7,
          hipY + mix(0.44, 0.40, seatedAmt) * R.h - 0.03 * rise, 0.01);
        const handTarget = V(handX, hands[i][1],
          mix(0.085, 0.06, seatedAmt));
        if (plant > 0) {
          const plantedY = ground(rx + handX, rz + handTarget.z)
            - root.position.y + handR;
          handTarget.y = mix(handTarget.y, plantedY, plant);
          if (plant > 0.98) {
            handTarget.y = plantedY;
            contactError = Math.max(contactError,
              Math.abs(handTarget.y - plantedY));
          }
        }
        const elbowPole = V(s * mix(0.58, 0.5, seatedAmt),
                            mix(-1.0, -0.2, seatedAmt),
                            mix(-0.3, -0.85, seatedAmt));
        const elbow = bend(shoulder, handTarget,
          (0.335 + 0.02 * seatedAmt + 0.015 * rise) * R.h, elbowPole);
        arm(shoulder, elbow, handTarget);
        hand.position.copy(handTarget);
        if (camera) hand.quaternion.copy(camera.quaternion);
        handWorld[i].copy(handTarget).add(root.position);
        const hip = V(s * 0.11 * R.w + lean * 0.5, hipY + 0.02, 0);
        const footSeatX = s * (i === 0 ? 0.24 : 0.18);
        const footX = s * Math.min(Math.abs(feet[i][0]),
          mix(Math.abs(feet[i][0]), Math.abs(footSeatX), seatedAmt));
        const footTarget = V(footX, Math.max(feet[i][1], 0.045),
          mix(0.03, i === 0 ? 0.47 : 0.41, seatedAmt));
        const kneePole = V(s * mix(0.34, 0.2, seatedAmt),
                           mix(0.35, 0.65, seatedAmt), 0.9);
        const knee = bend(hip, footTarget,
                          mix(0.43, 0.31, seatedAmt) * R.h, kneePole);
        leg(hip, knee, footTarget.clone().add(V(0, 0.035, 0)));
        boot.position.set(footX + 0.035, footTarget.y + 0.028,
                          footTarget.z);
        boot.rotation.z = (p.bootTilt?.[i] ?? 0) + s * 0.15 * seatedAmt;
        const bootScale = 1 + 0.18 * seatedAmt;
        boot.scale.set((s < 0 ? -1 : 1) * bootScale, bootScale, 1);
      });
      seatShadow(0, 0.05,
        0.55 + 0.45 * clamp((0.8 * R.h - hipY) / 0.45));
      headWorld.copy(headPos).add(root.position);
      return { headWorld, handWorld, contactError, headY: headPos.y };
    }
    pose({});
    return { root, pose, head: headRoot, role: role === 1 ? 1 : 0,
             standHipY: 0.78 * R.h };
  }

  return { makeCompanion };
})();
