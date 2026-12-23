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
      seed: 3101, breathRate: 2.6, stance: 0.225, shoulderDrop: 0.018,
      reachHand: 0, breathSide: -1, pack: 'bedroll',
    },
    { // 1 — younger, short + stocky, moustache, knit cap, green coat
      h: 0.89, w: 1.14, head: 1.03, faceRx: 356, faceRy: 302,
      skin: ['#fffaf0', '#fdeed6', '#f0d2ac'],
      beard: ['#4a2d14', '#38220e', '#241505'], beardFull: false,
      hat: 'knit', hatCols: ['#7a2e2e', '#5d2222', '#421616'],
      coat: ['#4e6b3a', '#3d562c', '#2b3f1e'], trim: '#d9c9a0',
      collar: 'scarf', buttons: 1, boot: ['#3a2a1a', '#281a0c', '#170e04'],
      seed: 3202, breathRate: 3.6, stance: 0.185, shoulderDrop: -0.012,
      reachHand: 1, breathSide: 1, pack: 'pack',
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
    distinctFaceMarks(c, { oval, path, line, linear, within }, R);
    return map;
  }

  /* Role-distinct face marks painted over the shared face oval:
     role 0 gets ears, weather lines, a brow scar and a hat feather;
     role 1 gets freckles, a chipped-tooth grin shadow and rosier
     cheeks. Same card, unmistakably different men at reel size. */
  function distinctFaceMarks(c, A, R) {
    const { oval, path, line, linear, within } = A;
    for (const s of [-1, 1]) {
      const ear = oval(500 + s * (R.faceRx - 6), 590, 44, 66,
        linear(500 + s * 280, 530, 500 + s * 390, 655, ...R.skin),
        INK, 13);
      within(ear, () => {
        oval(500 + s * (R.faceRx - 2), 592, 20, 36,
             'rgba(190,130,95,.55)');
        line(`M${500 + s * (R.faceRx - 22)} 560 ` +
             `Q${500 + s * (R.faceRx + 2)} 592 ` +
             `${500 + s * (R.faceRx - 20)} 626`,
             'rgba(120,78,50,.7)', 7);
      });
    }
    if (R.beardFull) {
      for (const s of [-1, 1]) {
        line(`M${500 + s * 128} 648 Q${500 + s * 196} 690 ` +
             `${500 + s * 188} 752`, 'rgba(150,104,72,.65)', 9);
        line(`M${500 + s * 96} 470 Q${500 + s * 168} 452 ` +
             `${500 + s * 224} 472`, 'rgba(120,110,98,.8)', 13);
      }
      line('M612 492 L668 548', 'rgba(214,150,120,.95)', 11);
      line('M618 488 L672 542', 'rgba(120,70,48,.8)', 5);
      const feather = path(
        'M700 330 Q806 196 884 188 Q852 300 742 372 ' +
        'Q712 360 700 330 Z',
        linear(700, 190, 890, 375, '#7a8a99', '#4c5a66', '#2e3942'),
        INK, 13);
      furStrokes(c, feather, 700, 185, 190, 190, 150, R.seed + 29,
        ['rgba(18,24,30,.55)', 'rgba(220,232,240,.45)'], 40, -0.7);
      line('M712 352 Q800 262 872 200', '#1d242c', 7);
      for (let i = 0; i < 5; i++) {
        const fx = 748 + i * 26;
        line(`M${fx} ${318 - i * 24} L${fx + 34} ${300 - i * 24}`,
             'rgba(220,232,240,.5)', 5);
      }
    } else {
      const r = Paint.random(R.seed + 31);
      for (let i = 0; i < 46; i++) {
        const side = i % 2 ? 1 : -1;
        const fx = 500 + side * (92 + r() * 190);
        const fy = 612 + r() * 88;
        oval(fx, fy, 5 + r() * 6, 4 + r() * 5, 'rgba(150,88,48,.75)');
      }
      for (const s of [-1, 1]) {
        oval(500 + s * 218, 668, 74, 46, 'rgba(232,130,105,.34)');
        line(`M${500 + s * 92} 462 Q${500 + s * 176} 440 ` +
             `${500 + s * 238} 466`, 'rgba(74,45,20,.9)', 16);
      }
      oval(500, 664, 34, 22, 'rgba(214,150,110,.5)');
      line('M472 646 Q500 660 528 646', 'rgba(150,96,64,.7)', 7);
    }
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
    distinctCoatMarks(c, { oval, path, line, seam, linear, within },
                      R, hemY);
    return map;
  }

  /* Role-distinct coat dressing: role 0 carries a knife sheath and a
     patched elbow panel; role 1 wears mittens on a neck string and a
     stitched repair cross. Painted inside the coat card. */
  function distinctCoatMarks(c, A, R, hemY) {
    const { oval, path, line, seam, linear, within } = A;
    if (R.collar === 'fur') {
      const sheath = path(
        `M470 ${hemY - 58} L528 ${hemY - 44} L512 ${hemY + 128} ` +
        `Q492 ${hemY + 158} 474 ${hemY + 126} Z`,
        linear(465, hemY - 60, 530, hemY + 155,
               '#5d3d22', '#3f2812', '#281806'), INK, 12);
      seam(`M484 ${hemY - 30} L502 ${hemY + 118}`, 5, R.trim, 11);
      path(`M462 ${hemY - 84} L536 ${hemY - 68} L532 ${hemY - 34} ` +
           `L466 ${hemY - 50} Z`, '#2c1c0c', INK, 10);
      oval(499, hemY - 58, 15, 15, '#d9a441', INK, 7);
      void sheath;
      const patch = path('M176 356 L262 342 L272 430 L186 444 Z',
        'rgba(214,186,138,.85)', INK, 9);
      within(patch, () => {
        for (let i = 0; i < 4; i++) {
          line(`M182 ${368 + i * 20} L268 ${356 + i * 20}`,
               'rgba(120,88,48,.55)', 5);
        }
      });
      seam('M180 360 L266 348 M184 438 L270 426', 5, '#5d2a16', 10);
    } else {
      line('M300 196 Q350 330 402 200', 'rgba(40,26,12,.85)', 9);
      for (const s of [-1, 1]) {
        const mx = 350 + s * 58;
        const mitten = path(
          `M${mx - 34} 330 Q${mx - 38} 268 ${mx} 262 ` +
          `Q${mx + 40} 268 ${mx + 34} 330 Q${mx} 352 ${mx - 34} 330 Z`,
          linear(mx - 36, 260, mx + 36, 352,
                 '#8a4a3a', '#6e3527', '#4c2318'), INK, 11);
        furStrokes(c, mitten, mx - 36, 262, 74, 90, 80,
          R.seed + 37 + s, ['rgba(30,14,8,.5)',
                             'rgba(240,205,170,.4)'], 24, 1.5);
        path(`M${mx - 36} 322 L${mx + 36} 322 L${mx + 33} 346 ` +
             `L${mx - 33} 346 Z`, '#e2d4b4', INK, 8);
      }
      line('M222 540 L262 580 M262 540 L222 580', '#e8dcc0', 10);
      line('M222 540 L262 580 M262 540 L222 580',
           'rgba(60,40,18,.6)', 4);
      oval(242, 560, 34, 34, 'rgba(24,36,16,.28)');
    }
  }
  /* Back dressing behind the coat (renderOrder below it): role 0 a
     horizontal bedroll with straps, role 1 a square pack with a flap
     and tin cup. Kept inside the coat width so framing never grows. */
  function packTexture(R) {
    const { ctx: c, map } = sheet(640, 640, 600);
    const { oval, path, line, seam, linear, within } = artist(c);
    if (R.pack === 'bedroll') {
      const roll = path(
        'M92 210 Q92 128 190 122 L420 122 Q516 128 516 210 ' +
        'Q516 292 420 298 L190 298 Q92 292 92 210 Z',
        linear(95, 120, 515, 300, '#7d6a4e', '#5d4c34', '#3f3220'),
        INK, 20);
      furStrokes(c, roll, 95, 125, 420, 170, 520, R.seed + 41,
        ['rgba(28,20,10,.5)', 'rgba(226,204,164,.4)'], 36, 0.1);
      within(roll, () => {
        for (let i = 0; i < 5; i++) {
          line(`M110 ${152 + i * 30} Q305 ${138 + i * 30} ` +
               `500 ${152 + i * 30}`, 'rgba(34,24,12,.4)', 7);
        }
      });
      for (const bx of [196, 404]) {
        path(`M${bx} 116 L${bx + 42} 116 L${bx + 42} 304 ` +
             `L${bx} 304 Z`, '#3c2812', INK, 12);
        path(`M${bx + 6} 196 L${bx + 36} 196 L${bx + 36} 228 ` +
             `L${bx + 6} 228 Z`, '#d9a441', INK, 8);
      }
      oval(112, 210, 34, 74, '#6e5a40', INK, 14);
      oval(112, 210, 18, 46, '#4c3c28', INK, 9);
      oval(112, 210, 8, 22, '#2e2314');
    } else {
      const pack = path(
        'M150 150 L462 150 L486 470 Q488 522 434 524 L178 524 ' +
        'Q124 522 126 470 Z',
        linear(130, 145, 490, 525, '#6b5a3e', '#4e4028', '#332818'),
        INK, 20);
      pigment(c, pack, 130, 150, 355, 375, 2600, R.seed + 43,
        'rgba(24,16,6,.2)', 'rgba(232,210,170,.16)');
      path('M142 150 L470 150 L478 272 Q306 316 134 272 Z',
           '#7d6a4a', INK, 16);
      seam('M158 262 Q306 302 454 262', 6, R.trim, 12);
      for (const bx of [216, 372]) {
        path(`M${bx} 258 L${bx + 34} 258 L${bx + 34} 392 ` +
             `L${bx} 392 Z`, '#3c2812', INK, 11);
        oval(bx + 17, 398, 17, 17, '#d9a441', INK, 8);
      }
      const cup = path(
        'M438 356 L506 356 L496 438 Q494 462 470 462 ' +
        'Q446 462 444 438 Z',
        linear(440, 355, 508, 465, '#b9c2c9', '#7e8a93', '#525e66'),
        INK, 12);
      line('M444 382 L502 382 M447 414 L499 414',
           'rgba(30,38,44,.55)', 6);
      void cup;
      oval(306, 452, 62, 34, 'rgba(28,18,8,.35)');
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

  const smooth01 = u => { u = clamp(u); return u * u * (3 - 2 * u); };
  const blendPt = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
  /* Acting layer: single-param beats a caller can drive without
     hand-authoring hand tracks. Every amount defaults to 0, so
     existing poses are bit-identical; amounts compose by blending
     hand targets in a fixed order (grief, point, checkBreath,
     takeRifle, shock last so a startle always reads on top).
     takeRifle is a PROGRESS 0..1 (reach, grip, lift arc), the rest
     are amounts. Pure function of (role, params, hipY, hands). */
  function actingTransform(role, p, hipY, hands) {
    const R = ROLES[role === 1 ? 1 : 0];
    const t = p.t ?? 0;
    const shock = clamp(p.shock ?? 0);
    const check = clamp(p.checkBreath ?? 0);
    const grief = clamp(p.grief ?? 0);
    const point = clamp(p.point ?? 0);
    const rifle = clamp(p.takeRifle ?? 0);
    const side = (p.breathSide ?? R.breathSide) < 0 ? -1 : 1;
    let out = [hands[0].slice(), hands[1].slice()];
    let fearBoost = 0, mouthBoost = 0, downBoost = 0;
    let leanAdd = 0, headTiltAdd = 0, headXAdd = 0, xAdd = 0;
    let gazeOverride = null, blinkScale = 1;
    if (grief > 0) {
      const clasp = [[-0.085, hipY + 0.04], [0.085, hipY + 0.04]];
      out = out.map((h, i) => blendPt(h, clasp[i], grief));
      downBoost += 0.62 * grief;
      fearBoost += 0.25 * grief;
      mouthBoost -= 0.18 * grief;
      headTiltAdd += Math.sin(t * 6.4 + role * 2.2) * 0.05 * grief;
      blinkScale *= 1 - 0.4 * grief;
    }
    if (point > 0) {
      const arm = role === 1 ? 0 : 1;
      const reach = [side * 0.63, hipY + 0.56];
      out[arm] = blendPt(out[arm], reach, point);
      out[1 - arm] = blendPt(out[1 - arm],
                             [-side * 0.4, hipY + 0.1], point * 0.7);
      leanAdd += side * 0.045 * point;
      headXAdd += side * 0.05 * point;
      gazeOverride = side * 0.95;
      mouthBoost += 0.3 * point;
    }
    if (check > 0) {
      const reachHand = R.reachHand;
      const braceHand = 1 - reachHand;
      const hover = [side * 0.56, Math.max(hipY * 0.42, 0.3)];
      const brace = [-side * 0.44, 0.14];
      out[reachHand] = blendPt(out[reachHand], hover, check);
      out[braceHand] = blendPt(out[braceHand], brace, check * 0.85);
      downBoost += 0.58 * check;
      leanAdd += side * 0.085 * check;
      headXAdd += side * 0.07 * check;
      fearBoost += 0.3 * check;
      mouthBoost -= 0.25 * check;
      gazeOverride = side * 0.8;
      blinkScale *= 1 - 0.55 * check;
    }
    if (rifle > 0) {
      const reachAmt = smooth01(rifle / 0.35);
      const lift = smooth01((rifle - 0.35) / 0.65);
      const carry = [
        mix(side * 0.34, side * 0.5, lift),
        mix(0.34, hipY + 0.14, lift) +
          Math.sin(lift * Math.PI) * 0.13,
      ];
      const counter = [-side * 0.46, hipY + 0.2 - 0.1 * lift];
      out[R.reachHand] = blendPt(out[R.reachHand], carry, reachAmt);
      out[1 - R.reachHand] = blendPt(out[1 - R.reachHand], counter,
                                     reachAmt * 0.6);
      downBoost += 0.4 * reachAmt * (1 - lift);
      leanAdd += side * 0.05 * reachAmt * (1 - lift * 0.6);
      gazeOverride = side * (0.85 - 0.4 * lift);
      mouthBoost -= 0.15 * lift;
    }
    if (shock > 0) {
      const raised = role === 1
        ? [[-0.2, hipY + 0.4], [0.52 * R.w, hipY + 0.64]]
        : [[-0.54 * R.w, hipY + 0.66], [0.54 * R.w, hipY + 0.62]];
      out = out.map((h, i) => blendPt(h, raised[i], shock));
      fearBoost += 0.75 * shock;
      mouthBoost += 0.7 * shock;
      downBoost -= 0.5 * shock;
      leanAdd -= 0.06 * shock;
      headXAdd -= 0.035 * shock;
      xAdd += Math.sin(t * 23 + role * 2.1) * 0.006 * shock;
      blinkScale *= 1 - 0.85 * shock;
    }
    return { hands: out, fearBoost, mouthBoost, downBoost, leanAdd,
             headTiltAdd, headXAdd, xAdd, gazeOverride, blinkScale };
  }
  /* Pose-fragment helper for beats: Companions.acting(role, kind, u)
     returns params to spread into pose(), with face values matched
     to the verb so a caller cannot pair shock hands with a calm face. */
  function acting(role, kind, u, t = 0) {
    const a = clamp(u);
    const base = { t, shock: 0, checkBreath: 0, takeRifle: 0,
                   grief: 0, point: 0 };
    if (kind === 'shock') {
      return { ...base, shock: a, fear: mix(0.2, 1, a),
               mouth: mix(0.15, 0.98, a), down: 0,
               blink: 0 };
    }
    if (kind === 'checkBreath') {
      return { ...base, checkBreath: a, fear: mix(0.5, 0.8, a),
               mouth: mix(0.3, 0.08, a), down: 0.85 * a };
    }
    if (kind === 'takeRifle') {
      return { ...base, takeRifle: a, fear: mix(0.65, 0.4, a),
               mouth: 0.12, down: 0.7 * Math.sin(a * Math.PI) };
    }
    if (kind === 'grief') {
      return { ...base, grief: a, fear: mix(0.4, 0.62, a),
               mouth: 0.1, down: 0.8 * a };
    }
    if (kind === 'point') {
      return { ...base, point: a, fear: mix(0.3, 0.85, a),
               mouth: mix(0.2, 0.6, a), down: 0 };
    }
    return base;
  }
  function profile(role) {
    const R = ROLES[role === 1 ? 1 : 0];
    return { role: role === 1 ? 1 : 0, height: R.h, width: R.w,
             hat: R.hat, collar: R.collar, pack: R.pack,
             beardFull: R.beardFull, breathRate: R.breathRate,
             stance: R.stance, reachHand: R.reachHand,
             standHipY: 0.78 * R.h };
  }

  function makeCompanion(role) {
    const R = ROLES[role === 1 ? 1 : 0];
    const root = bundle(new THREE.Group(), 0, 0, 0,
                        `companion-${role === 1 ? 1 : 0}`);
    const body = bundle(root, 0, 0, 0, 'body');
    const headRoot = bundle(root, 0, 0, 0.04, 'head');
    const face = Cast.faceLayer();
    const pack = layer(body, packTexture(R), 0.52 * R.w, 0.52 * R.h,
                       0, 0.52 * R.h, -0.035, 0.5);
    void pack;
    const coat = layer(body, coatTexture(R), 0.57 * R.w, 0.82 * R.h,
                       0, 0.30 * R.h, 0, 1);
    // Head card 0.82 (polish pass 2, was 0.87): still wider than the
    // coat and readable under the brim, but the arrival/exit staging
    // no longer crops a hat edge or overlaps Hugh's head. Face layer
    // scales with the card so features stay registered.
    const headCard = layer(headRoot, headTexture(R),
                           0.82 * R.head, 0.82 * R.head, 0, 0, 0, 3);
    void headCard;
    layer(headRoot, face.map, 0.674 * R.head, 0.481 * R.head,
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
      let lean = p.lean ?? 0;
      const actHandsIn = p.hands ||
        [[-0.42 * R.w, hipY + 0.12], [0.42 * R.w, hipY + 0.12]];
      const act = actingTransform(role, p, hipY, actHandsIn);
      lean += act.leanAdd;
      const breath = 0.008 * Math.sin(R.breathRate * (p.t ?? 0) +
                                      role * 1.7);
      const rx = (p.x ?? 0) + act.xAdd, rz = p.z ?? 0;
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
      const headTilt = clamp((p.headTilt ?? 0) + act.headTiltAdd,
                             -0.22, 0.22);
      const headPos = V(lean + clamp((p.headX ?? 0) + act.headXAdd,
                                     -0.12, 0.12),
        hipY + mix(0.845, 0.64, seatedAmt) * R.h - 0.04 * rise +
          0.03 * stretch + breath -
          0.05 * clamp((p.down ?? 0) + act.downBoost, 0, 1),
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
      const fear = clamp((p.fear ?? 0.3) + act.fearBoost);
      const gaze = p.gaze !== undefined ? clamp(p.gaze, -1, 1)
        : (act.gazeOverride !== null ? act.gazeOverride : 0);
      face.draw({
        open: 1 - clamp((p.blink ?? 0) * act.blinkScale),
        shock: 0.18 + 0.72 * fear,
        look: clamp(gaze, -1, 1),
        down: clamp((p.down ?? 0) + act.downBoost, 0, 1),
        frown: clamp(p.frown ?? fear * 0.8),
        mouth: clamp((p.mouth ?? fear * 0.6) + act.mouthBoost),
        yaw: clamp(gaze, -1, 1) * 0.55,
      });
      const plant = clamp(p.plant ?? 0);
      const hands = act.hands;
      const feet = p.feet ||
        [[-R.stance, 0.05], [R.stance + 0.02, 0.05]];
      contactError = 0;
      root.updateMatrixWorld(true);
      sides.forEach(({ s, arm, leg, hand, boot }, i) => {
        const handSeatX = s * (i === 0 ? 0.36 : 0.39) * R.w;
        const handX = s * Math.min(Math.abs(hands[i][0]),
          mix(Math.abs(hands[i][0]), Math.abs(handSeatX), seatedAmt));
        const shoulder = V(
          s * mix(0.215, 0.20, seatedAmt) * R.w + lean * 0.7,
          hipY + mix(0.44, 0.40, seatedAmt) * R.h - 0.03 * rise +
            (i === 0 ? R.shoulderDrop : -R.shoulderDrop * 0.6), 0.01);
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

  return { makeCompanion, acting, actingTransform, profile };
})();
