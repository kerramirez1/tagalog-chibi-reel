'use strict';
/* BeatsB — Agent B worlds: `alone` (31.52-38.09, T4) and `crawl`
   (38.09-54.93, T5/T6a/T6b). PAINTED-CANVAS LOCK: every character /
   background detail here is a canvas-painted texture on a panel
   (Paint.sheet/artist/panel, CanvasTexture, alphaTest, renderOrder
   coat 1 / limbs 1.5 / props 1.75 / hands-boots 2 / head 3 / face 4)
   inside the real 3D Wilderness set; no modelled detail, no style or
   engine switch, no borrowed assets or story. Hugh keeps black circle
   hands and a front/three-quarter face in every frame — crawling is
   a true hands-and-knees / prone drag (torso near-horizontal, hips
   low, hands planting alternately ahead, knee down, broken leg
   trailing) with the face lifted front/three-quarter and readable,
   never a back view, never cropped. Era 1823 only: no rifle or
   gear after the abandonment (only the empty spot where it lay),
   splint from the splint beat on, crutch only for the limp.
   pose(beat, camera) is a pure function of beat.t (global seconds):
   visibility resets every call, then only that beat's props enable.
   Contact is analytic against Wilderness.ground (or the rock/mud
   surface the hand is planted on) and reported in checks(). */
const BeatsB = (() => {
  const { clamp, mix, ease, keys, blink, random, sheet, artist, panel,
          bundle, pigment, furStrokes, blobShadow, frameCamera,
          INK, V } = Paint;
  const ground = Wilderness.ground;
  const pulse = (t, a, peak, b) =>
    t < peak ? ease(a, peak, t) : 1 - ease(peak, b, t);
  // Visibility window with soft painted fade at both edges.
  const win = (t, a, b, fade = 0.18) =>
    ease(a, a + fade, t) * (1 - ease(b - fade, b, t));

  /* ============ painted prop textures (own art, seeded) ============ */
  function mountainsTexture() {
    const { ctx: c, map } = sheet(2048, 640, 2048);
    const { path, line } = artist(c);
    const r = random(3101);
    const ridge = (base, amp, color, seed, snow) => {
      const rr = random(seed);
      let d = `M-40 640 L-40 ${base}`;
      const peaks = [];
      for (let x = -40; x <= 2088; x += 118) {
        const y = base - amp * (0.35 + rr() * 0.85);
        peaks.push([x + 59, y]);
        d += ` L${x + 59} ${y.toFixed(0)} L${x + 118} ${(base - amp * rr() * 0.3).toFixed(0)}`;
      }
      path(d + ' L2088 640 Z', color);
      if (snow) for (const [x, y] of peaks) {
        if (y > base - amp * 0.72) continue;
        path(`M${x - 34} ${y + 44} L${x} ${y} L${x + 34} ${y + 44} ` +
             `L${x + 14} ${y + 30} L${x} ${y + 46} L${x - 16} ${y + 28} Z`,
             'rgba(244,250,255,.92)');
      }
    };
    ridge(430, 300, '#7ba0bf', 3102, true);    // far range, hazed blue
    ridge(500, 240, '#51789a', 3103, true);    // mid range
    ridge(575, 150, '#375c7e', 3104, false);   // near foothills
    // conifer-spike foothill band along the bottom
    let d = 'M-40 640 L-40 596';
    for (let x = -40; x <= 2088; x += 26) {
      d += ` L${x + 13} ${(596 - 22 - r() * 30).toFixed(0)} L${x + 26} 600`;
    }
    path(d + ' L2088 640 Z', '#33543f');
    for (let i = 0; i < 260; i++) {            // painted haze grain
      c.fillStyle = `rgba(230,242,250,${0.04 + r() * 0.07})`;
      c.fillRect(r() * 2048, 120 + r() * 460, 30 + r() * 90, 2 + r() * 4);
    }
    line('M0 604 L2048 604', 'rgba(240,248,252,.35)', 5);
    return map;
  }
  function fortTexture() {
    // Tiny distant 1823 palisade fort silhouette: log wall, two
    // blockhouses with pitched roofs, gate, plain pennant.
    const { ctx: c, map } = sheet(1024, 576, 1024);
    const { path, rect, line, oval } = artist(c);
    const wall = '#3d4f66', dark = '#2a3850', roof = '#503619';
    path('M60 520 L964 520 L900 452 L124 452 Z', '#4d6350'); // ridge
    for (let x = 190; x < 840; x += 26) {      // palisade logs
      rect(x, 356 + (x % 52 ? 0 : 7), 21, 104, 8, x % 52 ? wall : dark,
           'rgba(29,24,37,.55)', 4);
    }
    rect(178, 344, 668, 18, 6, dark);          // wall walk
    for (const bx of [128, 792]) {             // blockhouses
      rect(bx, 262, 104, 198, 8, wall, INK, 9);
      path(`M${bx - 18} 268 L${bx + 52} 196 L${bx + 122} 268 Z`,
           roof, INK, 9);
      rect(bx + 34, 306, 34, 44, 5, '#2c3646', INK, 6);   // loophole
      line(`M${bx + 8} 402 L${bx + 96} 402`, 'rgba(29,24,37,.5)', 6);
    }
    rect(462, 372, 100, 88, 6, '#3a2c1c', INK, 8);        // gate
    line('M512 372 L512 460', INK, 7);
    line('M512 344 L512 238', INK, 8);                    // pennant pole
    path('M512 238 L592 254 L512 272 Z', '#a83a32', INK, 6);
    oval(512, 522, 430, 26, 'rgba(20,34,24,.35)');
    const r = random(3201);
    for (let i = 0; i < 42; i++) {             // distance haze, thin
      c.fillStyle = `rgba(225,240,248,${0.02 + r() * 0.045})`;
      c.fillRect(r() * 1024, 180 + r() * 340, 24 + r() * 70, 2 + r() * 4);
    }
    return map;
  }
  function berryBushTexture(seed) {
    const { ctx: c, map } = sheet(768, 768, 768);
    const { oval, path, line, radial } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 9; i++) {              // woody branches
      const x = 384 + (r() - 0.5) * 130;
      line(`M${x} 760 Q${x + (r() - 0.5) * 260} 520 ` +
           `${384 + (r() - 0.5) * 560} ${210 + r() * 220}`,
           '#4a3018', 13 + r() * 9);
    }
    const greens = ['#2e6b26', '#3c8430', '#4c9a3a', '#5cab46', '#27601f'];
    for (let i = 0; i < 150; i++) {            // leaf clusters
      const a = r() * Math.PI * 2, rad = Math.pow(r(), 0.6);
      const x = 384 + Math.cos(a) * rad * 320;
      const y = 400 + Math.sin(a) * rad * 285;
      oval(x, y, 42 + r() * 62, 30 + r() * 44,
           greens[(r() * greens.length) | 0], 'rgba(18,44,16,.45)', 4,
           r() * 3);
    }
    for (let i = 0; i < 70; i++) {             // sunlit leaf tips
      const a = r() * Math.PI * 2, rad = Math.pow(r(), 0.7);
      oval(384 + Math.cos(a) * rad * 315, 385 + Math.sin(a) * rad * 275,
           16 + r() * 22, 10 + r() * 14, 'rgba(150,220,105,.75)');
    }
    for (let i = 0; i < 84; i++) {             // ripe berries, big enough to read
      const a = r() * Math.PI * 2, rad = Math.pow(r(), 0.65);
      const x = 384 + Math.cos(a) * rad * 305;
      const y = 405 + Math.sin(a) * rad * 265;
      const ripe = r() < 0.78;
      oval(x, y, 22 + r() * 9, 22 + r() * 9,
           radial(x - 7, y - 8, 32, ripe ? '#f0606e' : '#8a5aae',
                  ripe ? '#a81f30' : '#4c2a6e'),
           INK, 5);
      oval(x - 7, y - 8, 6.5, 6.5, 'rgba(255,255,255,.95)');
    }
    path('M90 742 Q384 690 678 742 L678 768 L90 768 Z',
         'rgba(24,48,20,.55)');                // rooted shadow
    return map;
  }
  function wolfTexture(seed) {
    // Distant wolf silhouette in profile, trotting right, away.
    const { ctx: c, map } = sheet(1024, 576, 1024);
    const { path, oval, line } = artist(c);
    const body = '#4a5f82', dark = '#2e3e5c', rim = 'rgba(215,232,250,.95)';
    const leg = (x, swing, col) => path(
      `M${x} 330 L${x + 34} 330 L${x + 26 + swing} 470 ` +
      `L${x + 52 + swing} 512 L${x + 8 + swing} 514 L${x + 2 + swing} 462 Z`,
      col, INK, 9);
    leg(238, -34, dark); leg(668, 40, dark);   // far legs
    path('M196 268 Q120 300 84 428 Q76 478 118 486 Q168 442 214 356 Z',
         dark, INK, 10);                       // tail, low
    const torso = path(
      'M210 250 Q300 196 520 200 Q720 204 800 252 Q846 282 830 330 ' +
      'Q800 392 640 398 L330 398 Q226 392 202 330 Q192 282 210 250 Z',
      body, INK, 12);
    furStrokes(c, torso, 210, 200, 620, 200, 380, seed,
      ['rgba(24,32,48,.5)', 'rgba(150,170,200,.4)'], 34, 1.35);
    leg(292, 44, body); leg(612, -42, body);   // near legs
    path('M786 214 Q852 168 906 196 L986 252 Q1002 268 984 282 ' +
         'L918 292 Q946 330 902 356 Q846 384 792 344 Q748 292 786 214 Z',
         body, INK, 12);                       // head + muzzle
    path('M812 196 L796 118 L862 162 Z', dark, INK, 9);   // ears
    path('M866 182 L876 104 L922 168 Z', body, INK, 9);
    oval(884, 238, 15, 17, '#eef6fc');         // pale eye glint
    oval(978, 266, 15, 12, INK);               // nose
    line('M226 238 Q470 188 792 240', rim, 13); // moonlit back rim
    line('M800 206 Q860 172 908 198', rim, 7);
    return map;
  }
  function meatTexture() {
    // Leftover haunch the wolves left: bone, torn red meat, fat.
    const { ctx: c, map } = sheet(640, 512, 640);
    const { path, oval, line, radial, within } = artist(c);
    line('M120 420 L300 300', '#e9dfc8', 44);
    oval(104, 436, 44, 36, '#f2e8d2', INK, 10);
    oval(142, 398, 36, 42, '#e9dfc8', INK, 10);
    const meat = path(
      'M250 190 Q360 84 500 128 Q612 168 596 300 Q584 424 446 462 ' +
      'Q316 496 248 402 Q196 300 250 190 Z',
      radial(400, 240, 330, '#b84a3a', '#8e2f28', '#66201e'), INK, 14);
    within(meat, () => {
      const r = random(3401);
      for (let i = 0; i < 26; i++) {
        oval(260 + r() * 310, 130 + r() * 320, 22 + r() * 52,
             10 + r() * 20, i % 3 ? 'rgba(240,205,170,.5)'
                                   : 'rgba(70,16,16,.45)', null, 0, r() * 3);
      }
    });
    c.globalCompositeOperation = 'destination-out';  // torn bite notch
    oval(596, 236, 62, 74, '#000');
    oval(566, 330, 46, 54, '#000');
    c.globalCompositeOperation = 'source-over';
    line('M300 210 Q420 150 540 210', 'rgba(255,190,160,.75)', 12);
    return map;
  }
  function splintSticksTexture() {
    const { ctx: c, map } = sheet(448, 768, 448);
    const { path, line, linear } = artist(c);
    for (const x of [118, 300]) {              // two straight sticks
      const stick = path(
        `M${x} 36 Q${x + 16} 380 ${x + 4} 732 L${x + 52} 732 ` +
        `Q${x + 62} 380 ${x + 50} 36 Q${x + 24} 16 ${x} 36 Z`,
        linear(x, 0, x + 60, 0, '#8a6136', '#6b4520', '#4e2f12'),
        INK, 11);
      pigment(c, stick, x, 30, 62, 700, 900, x,
              'rgba(40,22,6,.3)', 'rgba(230,190,130,.28)');
      line(`M${x + 26} 70 Q${x + 34} 380 ${x + 28} 700`,
           'rgba(46,28,10,.65)', 6);
      ovalTop(c, x + 26, 34);
    }
    function ovalTop(cc, x, y) {
      cc.fillStyle = '#d9b77e'; cc.strokeStyle = INK; cc.lineWidth = 8;
      cc.beginPath(); cc.ellipse(x, y, 27, 15, 0, 0, Math.PI * 2);
      cc.fill(); cc.stroke();
    }
    return map;
  }
  function splintWrapsTexture() {
    // Cloth strips binding the sticks: wraps + frayed knot.
    const { ctx: c, map } = sheet(448, 768, 448);
    const { path, rect, line, oval } = artist(c);
    const r = random(3501);
    for (const y of [128, 300, 472, 628]) {
      rect(44, y - 7, 360, 90, 28, y % 2 ? '#f0e6ca' : '#e2d2ac', INK, 12);
      for (let i = 0; i < 7; i++) {
        line(`M${76 + i * 46} ${y + 8} L${70 + i * 46} ${y + 66}`,
             'rgba(120,96,58,.55)', 5);
      }
      for (let i = 0; i < 8; i++) {            // frayed strip ends
        const x = 66 + r() * 316;
        line(`M${x} ${y + 72} L${x + (r() - 0.5) * 22} ${y + 96 + r() * 18}`,
             '#cbb98e', 6);
      }
    }
    oval(392, 338, 42, 37, '#f0e6ca', INK, 11); // knot
    line('M404 362 Q446 420 428 486', '#dccdaa', 17);
    line('M386 364 Q352 428 372 492', '#e6dcc2', 15);
    return map;
  }
  function crutchTexture() {
    const { ctx: c, map } = sheet(256, 1024, 256);
    const { path, line, linear, rect } = artist(c);
    path('M104 210 L62 44 Q58 14 88 16 Q116 20 124 84 L128 150 ' +
         'L140 74 Q150 14 182 22 Q208 30 196 76 L152 214 Z',
         '#6b4520', INK, 10);                  // forked top
    const shaft = path(
      'M104 200 Q118 560 110 986 Q126 1008 146 986 Q150 560 154 200 ' +
      'Q128 182 104 200 Z',
      linear(100, 0, 160, 0, '#8a6136', '#6b4520', '#4e2f12'), INK, 10);
    pigment(c, shaft, 100, 190, 60, 800, 1100, 3601,
            'rgba(40,22,6,.3)', 'rgba(230,190,130,.28)');
    line('M128 250 Q136 600 128 950', 'rgba(46,28,10,.6)', 6);
    rect(96, 196, 66, 58, 14, '#e6dcc2', INK, 8);   // cloth grip wrap
    line('M100 224 L158 224', 'rgba(120,96,58,.7)', 6);
    return map;
  }
  function rockClusterTexture(seed) {
    const { ctx: c, map } = sheet(1024, 640, 1024);
    const { path, oval, line, linear } = artist(c);
    const r = random(seed);
    const boulder = (x, y, w, h, tone) => {
      const p = path(
        `M${x} ${y} L${x + w * 0.22} ${y - h * 0.72} ` +
        `L${x + w * 0.58} ${y - h} L${x + w * 0.9} ${y - h * 0.62} ` +
        `L${x + w} ${y} Z`,
        linear(x, y - h, x + w, y, tone, '#6d7278', '#494e55'),
        INK, 13);
      pigment(c, p, x, y - h, w, h, 1500, (x | 0) + seed,
              'rgba(20,24,28,.28)', 'rgba(225,232,238,.3)');
      line(`M${x + w * 0.3} ${y - h * 0.66} L${x + w * 0.46} ${y - h * 0.3}` +
           ` L${x + w * 0.4} ${y - 8}`, 'rgba(28,32,38,.7)', 7);
      line(`M${x + w * 0.58} ${y - h + 8} L${x + w * 0.66} ${y - h * 0.42}`,
           'rgba(240,246,250,.65)', 8);
      for (let i = 0; i < 6; i++) {            // moss in the seams
        oval(x + w * (0.15 + r() * 0.7), y - h * r() * 0.4,
             18 + r() * 34, 9 + r() * 14, 'rgba(74,128,52,.75)');
      }
    };
    boulder(40, 618, 420, 330, '#9aa1a8');
    boulder(330, 624, 470, 470, '#aab1b8');
    boulder(690, 620, 310, 280, '#8d959d');
    for (let i = 0; i < 12; i++) {             // satellite stones
      oval(60 + r() * 900, 596 + r() * 30, 22 + r() * 40, 13 + r() * 16,
           '#7c848c', INK, 7);
    }
    return map;
  }
  function groundPatchTexture(kind, seed) {
    // Flat painted ground patch: dirt / mud / empty worn spot.
    const { ctx: c, map } = sheet(768, 512, 768);
    const { path, oval, line, radial } = artist(c);
    const r = random(seed);
    let d = '';
    for (let i = 0; i <= 24; i++) {
      const a = i / 24 * Math.PI * 2;
      const wob = 1 + 0.09 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 9);
      const x = 384 + Math.cos(a) * 356 * wob;
      const y = 256 + Math.sin(a) * 222 * wob;
      d += `${i ? 'L' : 'M'}${x.toFixed(0)} ${y.toFixed(0)} `;
    }
    const base = kind === 'mud' ? ['#6b4a2c', '#4e3319', '#38240f']
      : kind === 'empty' ? ['#a8895a', '#8a6c40', '#6e542e']
      : ['#9c7a48', '#7d5c30', '#5f431f'];
    const blob = path(d + 'Z',
      radial(384, 256, 380, base[0], base[1], base[2]));
    pigment(c, blob, 30, 40, 710, 440, 4200, seed,
            'rgba(30,18,6,.3)', 'rgba(240,214,160,.26)');
    if (kind === 'mud') {
      for (let i = 0; i < 9; i++) {            // standing puddles
        oval(120 + r() * 530, 90 + r() * 330, 42 + r() * 80,
             15 + r() * 24, 'rgba(150,190,215,.72)',
             'rgba(40,26,12,.6)', 5);
        oval(150 + r() * 470, 110 + r() * 290, 20 + r() * 34, 6,
             'rgba(255,255,255,.65)');
      }
      line('M90 300 Q384 240 678 310', 'rgba(28,16,6,.65)', 20);
      line('M110 352 Q384 300 660 356', 'rgba(28,16,6,.5)', 14);
    } else if (kind === 'empty') {
      // long shallow depression where the rifle lay, flattened grass
      line('M96 282 Q384 246 672 272', 'rgba(52,36,14,.72)', 26);
      line('M110 268 Q384 234 656 258', 'rgba(246,226,176,.55)', 9);
      for (let i = 0; i < 90; i++) {
        const x = 80 + r() * 610, y = 120 + r() * 270;
        line(`M${x} ${y} L${x + 26 + r() * 30} ${y + (r() - 0.5) * 14}`,
             i % 3 ? 'rgba(96,140,58,.8)' : 'rgba(150,180,90,.8)', 6);
      }
    } else {
      line('M70 310 Q384 252 700 318', 'rgba(52,34,12,.6)', 18);
      for (let i = 0; i < 26; i++) {           // small stones
        oval(90 + r() * 590, 90 + r() * 340, 9 + r() * 18, 6 + r() * 10,
             '#8d8578', 'rgba(29,24,37,.6)', 4);
      }
    }
    return map;
  }
  function trailTexture() {
    const { ctx: c, map } = sheet(1024, 384, 1024);
    const { oval, line, path } = artist(c);
    const r = random(3701);
    path('M0 58 Q512 26 1024 58 L1024 330 Q512 362 0 330 Z',
         'rgba(140,108,64,.88)');
    path('M0 96 Q512 66 1024 96 L1024 296 Q512 326 0 296 Z',
         'rgba(112,84,44,.9)');
    line('M0 196 Q512 172 1024 196', 'rgba(62,42,16,.75)', 30);
    line('M0 236 Q512 214 1024 236', 'rgba(62,42,16,.45)', 16);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(40,26,8,.3)'
                              : 'rgba(240,214,160,.26)';
      c.fillRect(r() * 1024, 60 + r() * 270, 3 + r() * 6, 2 + r() * 4);
    }
    for (let x = 60; x < 1024; x += 128) {     // hand / knee prints
      oval(x, 150, 24, 15, 'rgba(48,32,12,.65)');
      oval(x + 64, 258, 28, 17, 'rgba(48,32,12,.55)');
      for (let f = -1; f <= 1; f++) {
        oval(x + f * 15, 128, 6, 10, 'rgba(48,32,12,.6)');
      }
    }
    map.wrapS = THREE.RepeatWrapping;
    map.repeat.x = 3;
    return map;
  }
  function dirtOverlayTexture() {
    // Translucent wear painted over the coat: smudges, scratches,
    // mud splatter thickening toward the hem.
    const { ctx: c, map } = sheet(640, 768, 640);
    const { oval, line } = artist(c);
    const r = random(3801);
    for (let i = 0; i < 46; i++) {
      oval(70 + r() * 500, 90 + r() * 620, 26 + r() * 84, 16 + r() * 52,
           `rgba(${86 + r() * 30 | 0},${58 + r() * 22 | 0},26,${
             0.16 + r() * 0.3})`, null, 0, r() * 3);
    }
    for (let i = 0; i < 130; i++) {            // splatter, denser low
      const y = 768 - Math.pow(r(), 1.6) * 660;
      oval(40 + r() * 560, y, 3 + r() * 11, 3 + r() * 9,
           `rgba(56,38,16,${0.35 + r() * 0.45})`);
    }
    for (let i = 0; i < 16; i++) {             // thorn scratches
      const x = 80 + r() * 480, y = 120 + r() * 520;
      line(`M${x} ${y} L${x + 30 + r() * 70} ${y + 18 + r() * 40}`,
           'rgba(240,220,180,.5)', 5);
    }
    return map;
  }
  function berryClusterTexture() {
    const { ctx: c, map } = sheet(256);
    const { oval, line, radial } = artist(c);
    const r = random(3921);
    line('M128 250 Q120 160 128 84', '#4a3018', 13);
    for (let i = 0; i < 12; i++) {
      oval(128 + (r() - 0.5) * 130, 70 + r() * 90, 30 + r() * 22,
           18 + r() * 14, i % 2 ? '#3c8430' : '#4c9a3a',
           'rgba(18,44,16,.5)', 4, r() * 3);
    }
    for (let i = 0; i < 9; i++) {
      const x = 128 + (r() - 0.5) * 140, y = 96 + r() * 110;
      oval(x, y, 35, 35, radial(x - 10, y - 11, 48, '#f0606e', '#a81f30'),
           INK, 6);
      oval(x - 10, y - 11, 9, 9, 'rgba(255,255,255,.95)');
    }
    return map;
  }
  function stainTexture() {
    const { ctx: c, map } = sheet(256);
    const { oval } = artist(c);
    const r = random(3901);
    for (let i = 0; i < 26; i++) {
      oval(128 + (r() - 0.5) * 150, 128 + (r() - 0.5) * 150,
           8 + r() * 30, 7 + r() * 24,
           `rgba(${110 + r() * 40 | 0},30,${90 + r() * 40 | 0},${
             0.3 + r() * 0.45})`);
    }
    return map;
  }
  function splashTexture() {
    const { ctx: c, map } = sheet(512, 320, 512);
    const { oval, line } = artist(c);
    const r = random(3951);
    for (let i = 0; i < 60; i++) {
      const a = -Math.PI * (0.15 + r() * 0.7);
      const d = 60 + r() * 190;
      const x = 256 + Math.cos(a) * d, y = 300 + Math.sin(a) * d * 0.72;
      oval(x, y, 5 + r() * 13, 7 + r() * 16,
           `rgba(84,56,26,${0.55 + r() * 0.4})`);
      line(`M256 306 Q${(256 + x) / 2} ${y - 40} ${x} ${y}`,
           'rgba(96,64,30,.4)', 5);
    }
    return map;
  }
  function rainTexture() {
    const { ctx: c, map } = sheet(1024, 1024, 1024);
    const { line } = artist(c);
    const r = random(3981);
    for (let i = 0; i < 240; i++) {
      const x = r() * 1060, y = r() * 1024, l = 34 + r() * 56;
      line(`M${x} ${y} L${x - l * 0.28} ${y + l}`,
           `rgba(215,235,250,${0.16 + r() * 0.3})`, 3.4);
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  function softDotTexture() {
    const { ctx: c, map } = sheet(128);
    const { oval, radial } = artist(c);
    oval(64, 64, 63, 63, radial(64, 64, 63,
      'rgba(255,255,255,.95)', 'rgba(255,255,255,.45)',
      'rgba(255,255,255,0)'));
    return map;
  }

  /* ============ shared build helpers ============ */
  function mkPanel(map, w, h, parent, x, y, z, order, opts = {}) {
    const p = panel(map, w, h, parent, x, y, z, !!opts.shadow);
    p.renderOrder = order;
    p.material.depthWrite = false;
    if (opts.opacity !== undefined) p.material.opacity = opts.opacity;
    if (opts.tint) p.material.color.set(opts.tint);
    if (opts.flat) p.rotation.x = -Math.PI / 2;
    if (opts.ry) p.rotation.y = opts.ry;
    if (opts.rz) p.rotation.z = opts.rz;
    return p;
  }
  function setOpacity(obj, o) {
    obj.traverse(n => {
      if (n.material && n.material.transparent) n.material.opacity = o;
    });
  }
  /* Light cycle: painted cards are unlit MeshBasicMaterial, so the
     cycle tints every material from its stored base colour (frame-
     pure, seek-safe) and drives scene fog/background + real lights. */
  const PRESETS = {
    day:   { tint: [1, 1, 1],       fog: 0xa9d2e8, bg: 0x63c3f2, sun: 1 },
    dawn:  { tint: [1, 0.84, 0.68], fog: 0xe9c39a, bg: 0xf2c184, sun: 0.8 },
    dusk:  { tint: [1, 0.66, 0.5],  fog: 0xe29a68, bg: 0xef9f66, sun: 0.72 },
    night: { tint: [0.42, 0.5, 0.74], fog: 0x2c3a5e, bg: 0x232f4e, sun: 0.34 },
    grey:  { tint: [0.8, 0.85, 0.9], fog: 0x9fb4bc, bg: 0x8fa8b4, sun: 0.58 },
  };
  function lightRig(scene, root, setRoot) {
    const mats = new Map(), lights = [];
    root.traverse(n => {
      if (n.isLight) lights.push({ n, col: n.color.clone(), i: n.intensity });
      if (n.material && n.material.color && !mats.has(n.material)) {
        mats.set(n.material, n.material.color.clone());
      }
    });
    // Treeline/bush/tuft cards that can haze out for the vast reveal.
    const hazeMats = [];
    setRoot.traverse(n => {
      if (n.material && n.material.alphaTest >= 0.28 && n.material.map) {
        n.material.transparent = true;
        hazeMats.push(n.material);
      }
    });
    const fogCol = new THREE.Color(), bgCol = new THREE.Color();
    const tmpCol = new THREE.Color();
    function apply(a, b, u, haze = 0) {
      const A = PRESETS[a], B = PRESETS[b];
      const tr = mix(A.tint[0], B.tint[0], u);
      const tg = mix(A.tint[1], B.tint[1], u);
      const tb = mix(A.tint[2], B.tint[2], u);
      for (const [m, base] of mats) {
        m.color.setRGB(base.r * tr, base.g * tg, base.b * tb);
      }
      const sunK = mix(A.sun, B.sun, u);
      for (const L of lights) {
        L.n.intensity = L.i * sunK;
        L.n.color.setRGB(L.col.r * tr, L.col.g * tg, L.col.b * tb);
      }
      if (scene && scene.isScene) {
        fogCol.setHex(A.fog).lerp(bgCol.setHex(B.fog), u);
        if (!scene.fog) scene.fog = new THREE.Fog(0xa9d2e8, 9.5, 34);
        scene.fog.color.copy(fogCol);
        if (!scene.background || !scene.background.isColor) {
          scene.background = new THREE.Color();
        }
        scene.background.copy(bgCol.setHex(A.bg)
          .lerp(tmpCol.setHex(B.bg), u));
      }
      for (const m of hazeMats) m.opacity = 1 - 0.78 * clamp(haze);
    }
    return { apply };
  }
  /* Analytic dust / splash sprite bursts (seeded pool, exp decay). */
  function dustPool(root, bursts, dotMap) {
    const sprites = [];
    const sr = random(4243);
    for (const b of bursts) {
      for (let i = 0; i < b.n; i++) {
        const m = new THREE.Sprite(new THREE.SpriteMaterial({
          map: dotMap, color: b.col, transparent: true, opacity: 0,
          depthWrite: false,
        }));
        m.renderOrder = 20;
        m.visible = false;
        root.add(m);
        sprites.push({ m, b, a: sr() * Math.PI * 2,
                       v: 0.35 + sr() * 0.85, up: 0.4 + sr() * 0.9,
                       sz: 0.6 + sr() * 0.8 });
      }
    }
    return {
      reset() { for (const s of sprites) s.m.visible = false; },
      update(t) {
        for (const s of sprites) {
          const dt = t - s.b.t0;
          if (dt < 0 || dt > s.b.life) continue;
          const u = dt / s.b.life;
          s.m.visible = true;
          const d = dt * s.b.sp * s.v;
          s.m.position.set(
            s.b.x + Math.cos(s.a) * d,
            ground(s.b.x, s.b.z) + 0.08 + s.b.up * s.up * dt
              - 2.4 * dt * dt,
            s.b.z + Math.sin(s.a) * d * 0.4);
          const sc = s.b.size * s.sz * (0.5 + u * 1.5);
          s.m.scale.set(sc, sc, 1);
          s.m.material.opacity = 0.72 * Math.exp(-2.2 * u) * ease(0, 0.12, u);
        }
      },
    };
  }
  function checksOf(getLast) {
    return camera => {
      const last = getLast();
      const face = last.face.clone().project(camera);
      const hands = last.hands.map(h => h.clone().project(camera));
      const knees = (last.knees || []).map(k => k.clone().project(camera));
      return {
        face: { x: face.x, y: face.y, z: face.z },
        hands: hands.map(h => ({ x: h.x, y: h.y, z: h.z })),
        knees: knees.map(k => ({ x: k.x, y: k.y, z: k.z })),
        contactError: last.contactError,
        plant: last.plant,
      };
    };
  }
  // Analytic contact: planted hand centre sits one hand radius
  // (0.062) above the surface it presses.
  function contactOf(handWorld, planted, surfaceY) {
    let err = 0;
    handWorld.forEach((h, i) => {
      if (!planted[i]) return;
      err = Math.max(err, Math.abs(h.y - (surfaceY(h, i) + 0.062)));
    });
    return err;
  }

  /* ================= alone world (T4, 31.52-38.09) =================
     Woke alone / no food / no weapon / fort two hundred miles.
     One continuous take: push-in on waking, hold for the pats,
     pull-back to the vast painted landscape for the distance line.
     Hugh seated, face front, fully in frame the whole take; in the
     wide he is small but readable, left of centre, fort far right. */
  function buildAlone(scene) {
    const root = bundle(scene, 0, 0, 0, 'world-alone');
    const set = Wilderness.build(root);
    set.fgLeft.visible = false;      // less bottom foreground grass
    set.fgRight.visible = false;
    const hugh = Cast.makeHugh();
    root.add(hugh.root);
    const dot = softDotTexture();

    // Empty spot where the rifle lay (the rifle itself is gone).
    const emptySpot = bundle(root, 0.92, 0, 0.30, 'empty-rifle-spot');
    emptySpot.rotation.y = -0.32;
    mkPanel(groundPatchTexture('empty', 4101), 1.3, 0.62, emptySpot,
            0, ground(0.92, 0.30) + 0.016, 0, -1.5, { flat: true });
    blobShadow(root, ground, 1.35, 0.6, 0.32)(0.92, 0.34);
    // Vast-landscape backdrop: painted ranges + tiny fort, faded in
    // as the treeline hazes out on the pull-back.
    const mountains = mkPanel(mountainsTexture(), 36, 11.4, root,
                              0, 3.4, -18.5, -6, { opacity: 0 });
    // Fort base sits ON the far ground (centre = ground + half
    // height), its painted ridge and lower palisade sinking behind
    // the treeline cards — grounded, not floating over the trees.
    const fort = mkPanel(fortTexture(), 3.8, 2.13, root,
                         2.35, ground(2.35, -12.5) + 0.92, -12.5, -1,
                         { opacity: 0 });
    // Costume wear carried over from the attack (dirt, torn days).
    const dirt = mkPanel(dirtOverlayTexture(), 0.58, 0.74, root,
                         0, 0.5, 0.075, 1.25, { opacity: 0.34 });
    const dust = dustPool(root, [
      { t0: 32.28, x: -0.05, z: 0.15, n: 16, col: 0xd8b57e, sp: 0.8,
        up: 1.2, life: 0.8, size: 0.26 },
      { t0: 33.18, x: 0.42, z: 0.18, n: 10, col: 0xd8b57e, sp: 0.6,
        up: 1.0, life: 0.6, size: 0.2 },
      { t0: 33.48, x: 0.42, z: 0.18, n: 10, col: 0xd8b57e, sp: 0.6,
        up: 1.0, life: 0.6, size: 0.2 },
    ], dot);
    // Wind-blown leaves for the distance hold.
    const leaves = [];
    const lr = random(4201);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: dot, color: i % 3 ? 0x7fae4a : 0xc9a24e, transparent: true,
        opacity: 0, depthWrite: false,
      }));
      m.renderOrder = 19;
      m.visible = false;
      root.add(m);
      leaves.push({ m, ph: lr(), y: 0.35 + lr() * 1.5, sp: 0.5 + lr() * 0.5 });
    }
    const light = lightRig(scene, root, set.root);
    let last = { face: V(), hands: [V(), V()], contactError: 0, plant: 1 };

    function pose(beat, camera) {
      const t = clamp(beat.t, 31.52, 38.09);
      /* Per-shot visibility reset, then enable this beat's props. */
      set.fgLeft.visible = false;
      set.fgRight.visible = false;
      dust.reset();
      for (const l of leaves) l.m.visible = false;
      const vast = ease(35.07, 36.15, t);       // pull-back amount
      mountains.visible = vast > 0.01;
      fort.visible = vast > 0.01;
      mountains.material.opacity = vast;
      fort.material.opacity = vast;
      emptySpot.visible = true;
      dirt.visible = true;
      set.update(t, camera);
      light.apply('day', 'dusk', 0.18 + 0.5 * ease(34.6, 37.6, t), vast);

      /* ---- Hugh: slumped asleep -> eyes open -> sit up, look
              around -> pat for food -> pat for weapon, stare at the
              empty spot -> slump, stare at the far horizon ---- */
      const hx = keys(t, 31.52, -0.08, 33.0, -0.10, 34.61, -0.12,
                      35.6, -0.30, 38.09, -0.36);
      const breathe = Math.sin(t * 2.1) * 0.006 * (0.4 + vast);
      // Seated hip height is butt-on-dirt height (~0.14): with the
      // cast seated sink + seat skirt the coat fringe and skirt hem
      // rest on the ground around the hips, legs extended on the
      // dirt, planted hands bracing beside the seat (no hovering
      // squat). Sitting up lifts the hips only a touch; the slump
      // settles back down onto the seat.
      const hipY = keys(t, 31.52, 0.115, 32.05, 0.125, 32.65, 0.15,
                        33.73, 0.155, 34.61, 0.15, 35.4, 0.135,
                        37.53, 0.13, 38.09, 0.13) + breathe;
      // Left hand braces on the ground almost throughout.
      const handL = [
        keys(t, 31.52, -0.38, 33.7, -0.38, 33.95, -0.44, 34.3, -0.44,
             34.61, -0.40, 35.07, -0.39, 38.09, -0.39),
        keys(t, 31.52, 0.062, 33.7, 0.062, 33.95, 0.62, 34.25, 0.62,
             34.61, 0.10, 35.07, 0.062, 38.09, 0.062),
      ];
      // Right hand does the searching: ground pats, belt pat, empty
      // hand shown, belt pat again, reach to the empty spot, shown
      // empty again, then planted for the long stare.
      const handR = [
        keys(t, 31.52, 0.38, 33.04, 0.38, 33.2, 0.47, 33.55, 0.47,
             33.73, 0.20, 33.95, 0.44, 34.25, 0.44, 34.45, 0.21,
             34.61, 0.52, 34.85, 0.44, 35.07, 0.39, 38.09, 0.39),
        keys(t, 31.52, 0.062, 33.04, 0.062, 33.14, 0.20, 33.28, 0.07,
             33.42, 0.20, 33.56, 0.07, 33.73, 0.20, 33.95, 0.62,
             34.25, 0.62, 34.45, 0.20, 34.61, 0.16, 34.85, 0.56,
             35.07, 0.062, 38.09, 0.062),
      ];
      const plant = keys(t, 31.52, 1, 32.95, 1, 33.08, 0, 34.95, 0,
                         35.12, 1, 38.09, 1);
      const gaze = keys(t, 31.52, 0, 32.3, -0.75, 32.65, 0.75,
                        33.04, 0.25, 33.4, 0.45, 33.8, 0, 34.1, 0.35,
                        34.61, 0.9, 35.07, 0.85, 36.4, 0.8, 38.09, 0.72);
      const fear = keys(t, 31.52, 0.12, 32.2, 0.4, 32.65, 0.55,
                        33.73, 0.62, 34.61, 0.66, 35.6, 0.5, 38.09, 0.44);
      const wakeBlink = keys(t, 31.52, 1, 31.9, 0.88, 32.12, 0.25,
                             32.3, 0.7, 32.5, 0, 38.09, 0);
      const st = hugh.pose({
        t, x: hx, hipY,
        lean: keys(t, 31.52, -0.05, 32.65, 0.02, 34.61, 0.04,
                   35.6, -0.04, 38.09, -0.05),
        headTilt: Math.sin(t * 1.7) * 0.02 - 0.03 * vast,
        headX: keys(t, 31.52, 0, 32.65, 0.03, 34.61, 0.05, 38.09, 0.02),
        yaw: clamp(gaze, -1, 1) * 0.34,
        hands: [handL, handR],
        feet: [[-0.24, 0.05],
               [keys(t, 31.52, 0.30, 32.65, 0.27, 38.09, 0.28), 0.05]],
        bootTilt: [0, 0.28],            // broken leg turned out
        fear, plant, gaze,
        down: keys(t, 31.52, 0.5, 32.65, 0.1, 33.4, 0.85, 33.95, 0.45,
                   34.61, 0.8, 35.07, 0.1, 38.09, -0.05),
        mouth: clamp(0.12 + 0.4 * pulse(t, 32.1, 32.5, 33.0)
                     + 0.3 * pulse(t, 34.5, 34.85, 35.3)
                     + 0.22 * vast),
        blink: Math.max(wakeBlink,
                        blink(t, 33.6, 34.9, 36.6, 37.8) * 0.85),
      }, camera);
      dirt.position.set(hx, hipY + 0.19, 0.075);
      dirt.scale.set(1.05, 0.78, 1);
      dirt.rotation.z = keys(t, 31.52, -0.02, 38.09, -0.02);
      dust.update(t);
      if (vast > 0.05) {
        for (const l of leaves) {
          const u = (t * 0.07 * l.sp + l.ph) % 1;
          l.m.visible = true;
          l.m.position.set(-2.6 + u * 5.6,
                           l.y + Math.sin(t * 2 + l.ph * 9) * 0.16,
                           -0.8 + l.ph * 1.6);
          const sc = 0.05 + l.ph * 0.045;
          l.m.scale.set(sc, sc * 0.7, 1);
          l.m.material.opacity = 0.75 * vast * Math.sin(u * Math.PI);
        }
      }

      /* ---- camera: low and close for the waking/pats so the
              foreground grass band falls out of the bottom of frame
              (feet ~3/4 down, caption below them on the dirt), then
              pull-back to the vast landscape; fov stays 44-46 ---- */
      const camPos = V(
        keys(t, 31.52, 0.0, 33.0, 0.04, 34.61, 0.08, 36.2, 0.30,
             38.09, 0.32),
        keys(t, 31.52, 1.02, 34.61, 1.00, 36.2, 1.84, 38.09, 1.88),
        keys(t, 31.52, 4.55, 32.65, 4.35, 34.61, 4.50, 36.2, 7.50,
             38.09, 7.70));
      const camAt = V(
        keys(t, 31.52, -0.02, 34.61, 0.02, 36.2, 0.22, 38.09, 0.24),
        keys(t, 31.52, 0.84, 34.61, 0.84, 36.2, 1.28, 38.09, 1.30),
        0);
      frameCamera(camera, camAt, camPos, mix(44, 46, vast));

      const planted = [handL[1] < 0.085, handR[1] < 0.085];
      last = {
        face: st.headWorld.clone(),
        hands: st.handWorld.map(h => h.clone()),
        knees: st.kneeWorld.map(k => k.clone()),
        contactError: contactOf(st.handWorld, planted,
                                h => ground(h.x, h.z)),
        plant: plant > 0.02 ? plant : (planted.some(Boolean) ? 0.5 : 0),
      };
      return 0.80;
    }
    return {
      name: 'alone', root,
      props: ['empty-rifle-spot', 'mountains', 'distant-fort'],
      captionY: 0.80, pose, checks: checksOf(() => last),
    };
  }

  /* ================= crawl world (T5/T6a/T6b, 38.09-54.93) =================
     Crawled / day after day (light cycle) / berries / wolf meat /
     splint / drag over dirt, rocks, mud / six weeks crawl + limp.
     Hands-and-knees or seated drag, face up/front every frame; the
     broken (right) leg trails until the splint, then drags splinted,
     then limps with the stick crutch. Props exist only in their
     beat windows; wolves stay distant at the frame edge. */
  function buildCrawl(scene) {
    const root = bundle(scene, 0, 0, 0, 'world-crawl');
    const set = Wilderness.build(root);
    set.fgLeft.visible = false;      // less bottom foreground grass
    set.fgRight.visible = false;
    const hugh = Cast.makeHugh();
    root.add(hugh.root);
    const dot = softDotTexture();

    // Drag trail under him for the whole journey; texture scrolls
    // with travel so the ground passes while he stays framed.
    const trailMap = trailTexture();
    const trail = bundle(root, 0, 0, 0.20, 'trail');
    mkPanel(trailMap, 8.5, 1.9, trail, 0, 0.014, 0, -1.6, { flat: true });

    // Berry bush (crossed painted cards) big and close at his right
    // hand, fully inside the frame: the picking hand lands inside its
    // silhouette instead of reaching toward a cropped edge bush.
    const bush = bundle(root, 0.46, ground(0.46, -0.22), -0.22, 'berry-bush');
    const bushMap = berryBushTexture(4301);
    mkPanel(bushMap, 1.15, 1.04, bush, 0, 0.52, 0, 0, { shadow: true });
    mkPanel(bushMap, 1.15, 1.04, bush, 0, 0.52, 0, 0,
            { ry: Math.PI / 2.6, tint: 0xdfe8d8 });
    blobShadow(root, ground, 1.45, 0.7, 0.45)(0.46, -0.14);
    // Cluster rides ABOVE the black circle hand (order 2.6) and is
    // big enough that pick -> mouth -> chew reads at reel size.
    const berryInHand = mkPanel(berryClusterTexture(), 0.34, 0.34,
                                root, 0, -2, 0.12, 2.6);
    const stain = mkPanel(stainTexture(), 0.21, 0.21, root, 0, -2, 0.12, 2.5);
    const mouthStain = mkPanel(stainTexture(), 0.16, 0.16, root,
                               0, -2, 0.12, 4.5);

    // Wolves: painted silhouettes departing across the clearing
    // behind the meat. They used to sit at z -4.6/-5.5 where the
    // pine cards' depth hid them entirely; now they cross at
    // z -2.35/-3.0, large, with depthTest off and renderOrder 0.35
    // so they read over the treeline cards but stay behind Hugh's
    // coat (1) and never cover him.
    const wolves = bundle(root, 0, 0, 0, 'wolves');
    const wolfA = mkPanel(wolfTexture(4401), 1.65, 0.93, wolves,
                          0.45, 0.38, -2.35, 0.35);
    const wolfB = mkPanel(wolfTexture(4402), 1.30, 0.73, wolves,
                          1.05, 0.32, -3.0, 0.35, { tint: 0xb4c4d8 });
    wolfA.material.depthTest = false;
    wolfB.material.depthTest = false;
    // Leftover meat on the ground + the piece he tears off.
    // Meat within arm's reach of the seated Hugh, clear of the
    // foreground band, so the tearing hand actually lands on it.
    const meat = mkPanel(meatTexture(), 0.64, 0.51, root,
                         0.28, 0.20, 0.30, 0.5, { rz: -0.12, shadow: true });
    blobShadow(root, ground, 0.85, 0.45, 0.45)(0.28, 0.34);
    const meatInHand = mkPanel(meatTexture(), 0.44, 0.35, root,
                               0, -2, 0.12, 2.6);

    // Splint, acted piece by piece: the two sticks are separate
    // panels (UV halves of the sticks sheet) lying on the dirt
    // either side of the broken leg; he picks each up, bends over
    // the shin and positions it, then four cloth wrap bands (UV
    // quarters of the wraps sheet) are tied on one at a time,
    // bottom to top. Bound, it stays on the leg through the drag
    // and the limp.
    const splint = bundle(root, 0, -2, 0.2, 'splint');
    const sticksMap = splintSticksTexture();
    const stickPanels = [0, 1].map(i => {
      const m = sticksMap.clone();
      m.needsUpdate = true;
      m.repeat.set(0.5, 1);
      m.offset.set(i * 0.5, 0);
      return mkPanel(m, 0.175, 0.60, splint, 0, 0, 0, 1.7);
    });
    const wrapsMap = splintWrapsTexture();
    const wrapBands = [0, 1, 2, 3].map(i => {
      const m = wrapsMap.clone();
      m.needsUpdate = true;
      m.repeat.set(1, 0.25);
      m.offset.set(0, 1 - (i + 1) * 0.25);
      return mkPanel(m, 0.35, 0.15, splint, 0, 0, 0.012, 1.78);
    });
    // Stick crutch, only for the six-weeks limp.
    const crutch = mkPanel(crutchTexture(), 0.15, 0.86, root,
                           0, -2, 0.06, 1.75);

    // Drag surfaces: dirt patch, rock cluster, mud patch + splash.
    const dirtPatch = bundle(root, -0.02, 0, 0.30, 'dirt-patch');
    mkPanel(groundPatchTexture('dirt', 4501), 2.7, 1.35, dirtPatch,
            0, 0.016, 0, -1.45, { flat: true });
    // Rock cluster off to his right and behind the crawl line,
    // under the reaching hand's plant — shrunk and shifted right/
    // back so the painted mass no longer fills the frame behind
    // his torso (49.2-50.4) or swallows his silhouette.
    const rocks = bundle(root, 0.85, ground(0.85, -0.30), -0.30, 'rocks');
    const rockMap = rockClusterTexture(4601);
    mkPanel(rockMap, 1.35, 0.84, rocks, 0, 0.34, 0, 0, { shadow: true });
    const fgRock = mkPanel(rockMap, 0.50, 0.31, root, 1.35, 0.10, 0.78,
                           0.4, { tint: 0xcfd6da });
    blobShadow(root, ground, 1.6, 0.7, 0.45)(0.85, -0.22);
    const mudPatch = bundle(root, 0.12, 0, 0.32, 'mud-patch');
    mkPanel(groundPatchTexture('mud', 4701), 2.9, 1.45, mudPatch,
            0, 0.016, 0, -1.45, { flat: true });
    const splash = mkPanel(splashTexture(), 1.08, 0.67, root,
                           0.3, 0.34, 0.42, 6, { opacity: 0 });

    const dirt = mkPanel(dirtOverlayTexture(), 0.58, 0.74, root,
                         0, 0.5, 0.075, 1.25, { opacity: 0.4 });
    const rainMap = rainTexture();
    const rain = mkPanel(rainMap, 7, 5, root, 0, 1.9, 1.6, 15,
                         { opacity: 0 });
    rain.material.alphaTest = 0.01;
    const dust = dustPool(root, [
      { t0: 38.85, x: -0.55, z: 0.15, n: 12, col: 0xd8b57e, sp: 0.7,
        up: 1.1, life: 0.7, size: 0.24 },
      { t0: 39.65, x: -0.35, z: 0.15, n: 12, col: 0xd8b57e, sp: 0.7,
        up: 1.1, life: 0.7, size: 0.24 },
      { t0: 40.45, x: -0.1, z: 0.15, n: 12, col: 0xd8b57e, sp: 0.7,
        up: 1.1, life: 0.7, size: 0.24 },
      { t0: 41.25, x: 0.15, z: 0.15, n: 12, col: 0xd8b57e, sp: 0.7,
        up: 1.1, life: 0.7, size: 0.24 },
      { t0: 48.55, x: -0.3, z: 0.18, n: 16, col: 0xc9a05e, sp: 0.9,
        up: 1.3, life: 0.8, size: 0.28 },
      { t0: 49.75, x: 0.35, z: 0.1, n: 14, col: 0xb9b3a4, sp: 0.8,
        up: 1.2, life: 0.7, size: 0.24 },
      { t0: 50.7, x: 0.05, z: 0.35, n: 18, col: 0x6b4a2c, sp: 0.9,
        up: 1.9, life: 0.7, size: 0.2 },
      { t0: 51.05, x: 0.4, z: 0.35, n: 18, col: 0x6b4a2c, sp: 0.9,
        up: 1.9, life: 0.7, size: 0.2 },
      { t0: 52.7, x: -0.15, z: 0.15, n: 10, col: 0xd8b57e, sp: 0.6,
        up: 0.9, life: 0.6, size: 0.2 },
      { t0: 53.6, x: 0.1, z: 0.15, n: 10, col: 0xd8b57e, sp: 0.6,
        up: 0.9, life: 0.6, size: 0.2 },
    ], dot);
    const light = lightRig(scene, root, set.root);
    let last = { face: V(), hands: [V(), V()], contactError: 0, plant: 0 };

    function pose(beat, camera) {
      const t = clamp(beat.t, 38.09, 54.93);
      /* Per-shot visibility reset: everything off, then enable only
         what this beat needs. Nothing leaks between beats. */
      set.fgLeft.visible = false;
      set.fgRight.visible = false;
      dust.reset();
      bush.visible = false; wolves.visible = false; meat.visible = false;
      berryInHand.visible = false; stain.visible = false;
      mouthStain.visible = false; meatInHand.visible = false;
      splint.visible = false; crutch.visible = false;
      dirtPatch.visible = false; rocks.visible = false;
      mudPatch.visible = false; splash.visible = false;
      fgRock.visible = false;
      rain.visible = false; trail.visible = true; dirt.visible = true;

      const crawlAmt = keys(t, 38.09, 0, 38.5, 1, 41.72, 1, 42.05, 0.1,
                            42.16, 0, 47.64, 0, 48.05, 1, 51.95, 1,
                            52.4, 0, 54.93, 0);
      const limpAmt = ease(52.0, 52.6, t);
      const berryWin = win(t, 41.95, 43.25);
      const wolfWin = win(t, 43.15, 45.45);
      // Sticks are already lying on the dirt beside the leg before
      // he reaches for them — no pop-in at the shin.
      const splintWin = ease(45.25, 45.50, t);
      const dirtWin = win(t, 47.9, 49.35);
      const rockWin = win(t, 49.0, 50.55);
      const mudWin = win(t, 50.05, 51.5);
      if (berryWin > 0.01) { bush.visible = true; setOpacity(bush, berryWin); }
      if (wolfWin > 0.01) {
        wolves.visible = false; // Wildlife.build('wolves') replaces silhouettes
        // Shown departing, in frame, for the whole meat beat: they
        // hesitate over the kill (43.3-43.95, trot bob + rock),
        // then trot right and shrink away through 45.35 while he
        // tears and bites the meat they left (43.50-45.00).
        const depart = ease(43.95, 45.35, t);
        const trot = Math.abs(Math.sin(t * 7.5)) * 0.04;
        const wax = mix(0.45 + 0.10 * ease(43.32, 43.95, t), 2.15, depart);
        const wbx = mix(1.05 + 0.10 * ease(43.32, 43.95, t), 2.70, depart);
        wolfA.position.set(wax, ground(wax, -2.35) + 0.38 + trot, -2.35);
        wolfB.position.set(wbx, ground(wbx, -3.0) + 0.32
                             + Math.abs(Math.cos(t * 7.5)) * 0.035, -3.0);
        wolfA.rotation.z = Math.sin(t * 7.5) * 0.03;
        wolfB.rotation.z = Math.cos(t * 7.5) * 0.03;
        const wolfScale = 1 - 0.26 * depart;
        wolfA.scale.setScalar(wolfScale);
        wolfB.scale.setScalar(wolfScale);
        setOpacity(wolves, wolfWin * (1 - ease(44.95, 45.40, t)));
        meat.visible = true;
        meat.material.opacity = wolfWin;
        const torn = ease(43.95, 44.20, t);
        meat.scale.setScalar(1 - 0.24 * torn);
        meat.position.y = 0.20 - 0.03 * torn;
      }
      if (splintWin > 0.01) splint.visible = true;
      if (dirtWin > 0.01) { dirtPatch.visible = true; setOpacity(dirtPatch, dirtWin); }
      if (rockWin > 0.01) {
        rocks.visible = true; setOpacity(rocks, rockWin);
        fgRock.visible = true; fgRock.material.opacity = rockWin;
      }
      if (mudWin > 0.01) { mudPatch.visible = true; setOpacity(mudPatch, mudWin); }
      const splashAmt = Math.max(pulse(t, 50.45, 50.72, 51.0),
                                 pulse(t, 50.85, 51.08, 51.35));
      if (splashAmt > 0.02) {
        splash.visible = true;
        splash.material.opacity = splashAmt * 0.95;
        splash.position.x = keys(t, 50.45, -0.05, 51.1, 0.42, 51.35, 0.42);
      }
      // Cane lies on the trail ahead of him before the limp; he
      // crawls up to it, grips it and hauls himself up on it
      // (pickup acted in the props-ride section below).
      const caneWin = ease(50.90, 51.20, t);
      crutch.visible = caneWin > 0.02;
      if (crutch.visible) crutch.material.opacity = caneWin;
      // Six-weeks weather: grey rain band inside the light cycles.
      const rainAmt = pulse(t, 52.95, 53.35, 53.85) * limpAmt;
      if (rainAmt > 0.02) {
        rain.visible = true;
        rain.material.opacity = rainAmt * 0.5;
        rainMap.offset.set((t * 0.11) % 1, (-t * 0.55) % 1);
      }
      // Trail scroll = travel: fast crawling, still at the stops,
      // steady limping. Pure function of t via its integral keys.
      trailMap.offset.x = keys(t, 38.09, 0, 41.72, 1.55, 42.16, 1.62,
                               47.64, 1.62, 51.22, 3.3, 51.67, 3.38,
                               54.93, 4.9) % 1;
      set.update(t, camera);
      /* Light: day -> dusk -> day over "day after day"; warm day for
         food/splint; grey mud; fast day/dusk/grey/dawn cycles and a
         warm settle across the six weeks. */
      if (t < 39.83) light.apply('dawn', 'day', ease(38.09, 39.4, t));
      else if (t < 40.85) light.apply('day', 'dusk', ease(39.83, 40.85, t));
      else if (t < 41.72) light.apply('dusk', 'day', ease(40.85, 41.72, t));
      else if (t < 50.05) light.apply('day', 'dawn', 0.25);
      else if (t < 51.67) light.apply('day', 'grey', ease(50.05, 51.0, t) * 0.8);
      else if (t < 52.5) light.apply('grey', 'day', ease(51.67, 52.5, t));
      else if (t < 53.1) light.apply('day', 'dusk', ease(52.5, 53.1, t));
      else if (t < 53.8) light.apply('dusk', 'grey', ease(53.1, 53.8, t));
      else if (t < 54.44) light.apply('grey', 'dawn', ease(53.8, 54.44, t));
      else light.apply('dawn', 'day', ease(54.44, 54.93, t),
                       0.35 * ease(53.8, 54.93, t));

      /* ---- Hugh ---- */
      const hx = keys(t, 38.09, -0.34, 39.41, -0.16, 41.72, 0.16,
                      42.16, -0.18, 43.32, -0.22, 45.6, -0.12,
                      47.64, -0.10, 48.09, -0.30, 49.6, -0.02,
                      50.4, 0.02, 51.22, 0.14, 51.67, -0.22,
                      52.6, -0.05, 54.44, 0.18, 54.93, 0.20);
      const crawlPh = t * 4.6;               // hands/knees cycle
      // Sharper lift curve = long planted dwell each side, so the
      // alternating hand plants read instead of a constant hover.
      const liftL = Math.pow(Math.max(0, Math.sin(crawlPh)), 2.6);
      const liftR = Math.pow(Math.max(0, -Math.sin(crawlPh)), 2.6);
      const bob = (Math.abs(Math.sin(crawlPh)) - 0.5) * 0.022 * crawlAmt;
      const limpPh = t * 5.2;
      // Clear weight dip onto the crutch on the bad-leg step: hips
      // drop ~0.065 while the crutch grip stays put, arm bending.
      const limpBob = Math.abs(Math.sin(limpPh)) * 0.02 * limpAmt
        - Math.pow(Math.max(0, Math.sin(limpPh)), 1.5) * 0.085 * limpAmt;
      // Crawl hips ride at hands-and-knees height (0.235: belly
      // clear of the dirt, weight on the planting hands and the
      // good knee under the hip, torso pitched near-horizontal by
      // cast crawl mode — not a belly-drag); seated stops drop to
      // butt-on-dirt height (~0.145, seat skirt on the ground);
      // the rock scramble crests at 0.36 and the splint test
      // push-up at 0.44.
      const hipY = keys(t, 38.09, 0.16, 38.6, 0.235, 41.72, 0.235,
                        42.16, 0.145, 43.32, 0.145, 45.6, 0.14,
                        47.3, 0.16, 47.64, 0.44, 48.09, 0.235,
                        49.35, 0.25, 49.85, 0.36, 50.4, 0.24,
                        51.22, 0.23, 51.67, 0.24, 52.1, 0.50,
                        52.55, 0.72, 54.93, 0.735) + bob + limpBob;
      // Action hands (stops): berries pick/eat, meat tear/eat,
      // splint tying loops, test push-up. Left braces or helps.
      // Tying loops: both hands circle the shin at each wrap band's
      // height in turn (band heights step up 46.55 -> 47.15).
      const tieAmt = pulse(t, 46.45, 46.80, 47.20);
      const tieL = [Math.sin(t * 9) * 0.030 * tieAmt,
                    Math.cos(t * 9) * 0.035 * tieAmt];
      const tieR = [Math.cos(t * 9 + 1.2) * 0.035 * tieAmt,
                    Math.sin(t * 9 + 1.2) * 0.035 * tieAmt];
      const actL = [
        // brace; hold meat while right tears; pick stick A off the
        // dirt, position it on the shin; tie wraps; plant push-up
        keys(t, 38.09, -0.39, 42.16, -0.38, 43.32, -0.38, 43.72, 0.02,
             44.05, 0.08, 44.35, 0.04, 44.60, -0.30, 45.26, -0.38,
             45.60, -0.34, 46.12, -0.30, 46.30, -0.08, 46.45, 0.10,
             46.55, 0.06, 46.75, 0.12, 46.95, 0.06, 47.15, 0.10,
             47.35, -0.36, 47.64, -0.40, 48.09, -0.39, 54.93, -0.39)
          + tieL[0],
        keys(t, 38.09, 0.062, 43.32, 0.062, 43.72, 0.24, 44.05, 0.34,
             44.35, 0.36, 44.60, 0.18, 45.26, 0.062, 45.60, 0.062,
             46.12, 0.14, 46.30, 0.36, 46.45, 0.24, 46.55, 0.10,
             46.75, 0.24, 46.95, 0.36, 47.15, 0.44, 47.35, 0.062,
             47.64, 0.062, 54.93, 0.062) + tieL[1],
      ];
      const actR = [
        // pick berries in the bush, hand to mouth (0.12, 0.58 is
        // the mouth at seated hip height), chew; reach meat, tear
        // a piece with the left hand holding, lift, bite, chew;
        // pick stick B, position, hold, tie; grip the cane
        keys(t, 38.09, 0.39, 42.16, 0.30, 42.42, 0.37, 42.60, 0.34,
             42.78, 0.14, 43.02, 0.12, 43.20, 0.30, 43.50, 0.36,
             43.72, 0.37, 43.95, 0.34, 44.20, 0.30, 44.48, 0.22,
             44.72, 0.13, 45.02, 0.12, 45.26, 0.34, 45.60, 0.34,
             45.85, 0.34, 46.08, 0.28, 46.45, 0.30, 46.55, 0.34,
             46.75, 0.28, 46.95, 0.34, 47.15, 0.30, 47.35, 0.38,
             47.64, 0.40, 48.09, 0.39, 51.67, 0.32, 52.02, 0.29,
             52.35, 0.40, 54.93, 0.39) + tieR[0],
        keys(t, 38.09, 0.062, 42.16, 0.30, 42.42, 0.52, 42.60, 0.50,
             42.78, 0.58, 43.02, 0.58, 43.20, 0.38, 43.50, 0.24,
             43.72, 0.20, 43.95, 0.30, 44.20, 0.38, 44.48, 0.52,
             44.72, 0.58, 45.02, 0.58, 45.26, 0.18, 45.45, 0.062,
             45.60, 0.14, 45.85, 0.34, 46.08, 0.24, 46.45, 0.24,
             46.55, 0.12, 46.75, 0.26, 46.95, 0.38, 47.15, 0.46,
             47.35, 0.062, 47.64, 0.062, 48.09, 0.062, 51.67, 0.20,
             52.02, 0.16, 52.35, 0.48, 54.93, 0.062) + tieR[1],
      ];
      // Crawl hands: each hand reaches FORWARD (travel direction,
      // +x) while it lifts, plants ahead of the hip, then pushes
      // back along the ground — alternating plants, low lift so the
      // reaching hand stays near the dirt. Over the rocks the
      // planted hand rises onto the rock shoulder.
      const rockLift = 0.34 * pulse(t, 49.35, 49.85, 50.4);
      const reach = Math.cos(crawlPh);
      // True hands-and-knees cycle: each hand swings FORWARD while
      // lifted (x rises exactly while its lift is up), plants on
      // the dirt ahead of the hips (x 0.72 / 0.80), then pushes
      // back along the ground while the other hand reaches — long
      // planted dwell, alternating plants, both hands ahead of the
      // low hips under the near-horizontal torso.
      const crawlL = [0.50 - 0.22 * reach,
                      0.062 + liftL * 0.12 + rockLift * (1 - liftL)];
      const crawlR = [0.58 + 0.22 * reach,
                      0.062 + liftR * 0.12 + rockLift * (1 - liftR)];
      // Limp hands: left swings, right grips the cane at wrap
      // height so the cane tip stays planted on the ground.
      const limpL = [-0.40, 0.58 + Math.sin(limpPh) * 0.09];
      const limpR = [0.43, 0.66 + Math.max(0, -Math.sin(limpPh)) * 0.04];
      const blendHand = (act, crawl, limp) => [
        mix(mix(act[0], crawl[0], crawlAmt), limp[0], limpAmt),
        mix(mix(act[1], crawl[1], crawlAmt), limp[1], limpAmt),
      ];
      const handL = blendHand(actL, crawlL, limpL);
      let handR = blendHand(actR, crawlR, limpR);
      // Cane grip takes over the right hand as he reaches for the
      // lying cane and hauls up on it, landing exactly on the limp
      // grip so there is no snap into the six-weeks walk.
      const caneGrip = ease(51.85, 52.02, t);
      if (caneGrip > 0) {
        const grip = [keys(t, 51.85, 0.34, 52.02, 0.29, 52.35, 0.40,
                           52.60, 0.43, 54.93, 0.43),
                      keys(t, 51.85, 0.22, 52.02, 0.16, 52.35, 0.48,
                           52.60, 0.66, 54.93, 0.66)];
        handR = [mix(handR[0], grip[0], caneGrip),
                 mix(handR[1], grip[1], caneGrip)];
      }
      // Feet: seated extended at stops; left knee drives the crawl
      // while the broken right leg trails; limp steps drag the right.
      const actFL = [-0.24, 0.05];
      const actFR = [keys(t, 38.09, 0.29, 45.6, 0.26, 47.64, 0.24,
                          54.93, 0.24), 0.05];
      // Knees (explicit cast targets): the good left knee plants
      // on the dirt UNDER the hip (x -0.15..0.11 around hip x
      // -0.04), drives back while planted, then lifts and swings
      // forward again — contralateral with the hands (knee swings
      // while the right hand reaches). The broken right knee
      // drags low behind the hip, shin trailing along the ground
      // to the turned-out boot: bent and trailing, never a
      // straight belly-drag leg.
      const crawlKnees = [
        [-0.02 + 0.13 * reach, 0.05 + liftR * 0.08, 0.02],
        [-0.30 + 0.04 * Math.sin(crawlPh), 0.05, 0.20],
      ];
      // Left boot trails behind its ground knee, toe scraping as
      // the knee drives; the broken right boot drags behind its
      // low knee on the near side.
      const crawlFL = [-0.48 + 0.10 * reach, 0.05 + liftR * 0.04];
      const crawlFR = [-0.64 + 0.03 * Math.sin(crawlPh), 0.045];
      const limpFL = [-0.22 + Math.sin(limpPh) * 0.13,
                      0.05 + Math.max(0, Math.cos(limpPh)) * 0.11];
      const limpFR = [0.24 - Math.sin(limpPh) * 0.05,
                      0.05 + Math.max(0, -Math.cos(limpPh)) * 0.02];
      const blendFoot = (act, crawl, limp) => [
        mix(mix(act[0], crawl[0], crawlAmt), limp[0], limpAmt),
        mix(mix(act[1], crawl[1], crawlAmt), limp[1], limpAmt),
      ];
      const plant = keys(t, 38.09, 0, 47.35, 0, 47.55, 1, 47.85, 1,
                         48.05, 0, 54.93, 0);
      const gaze = keys(t, 38.09, 0.55, 41.72, 0.6, 42.42, 0.85,
                        42.82, 0.1, 43.32, 0.8, 44.35, 0.3, 44.95, 0.1,
                        45.6, 0.45, 47.25, 0.4, 47.64, 0.55,
                        51.22, 0.6, 54.93, 0.65);
      const chew = Math.max(pulse(t, 42.72, 42.92, 43.18),
                            pulse(t, 44.65, 44.88, 45.18));
      const fear = keys(t, 38.09, 0.5, 41.72, 0.55, 42.82, 0.34,
                        43.32, 0.5, 44.95, 0.36, 45.6, 0.48,
                        47.64, 0.42, 51.22, 0.55, 52.25, 0.4, 54.93, 0.36);
      // Bend over the shin while splinting; limp sway onto the
      // cane. (Crawl torso pitch itself is cast crawl mode.)
      const leanAmt = keys(t, 38.09, 0.03, 41.72, 0.05, 42.16, 0.02,
                   45.6, 0.03, 47.64, 0.0, 51.22, 0.05, 52.25, -0.02,
                   54.93, -0.01)
          + 0.10 * pulse(t, 45.6, 46.3, 47.25)
          + Math.sin(limpPh) * 0.045 * limpAmt;
      const st = hugh.pose({
        t, x: hx, hipY, crawl: crawlAmt,
        lean: leanAmt,
        torsoTilt: Math.sin(limpPh) * 0.03 * limpAmt,
        headTilt: Math.sin(t * 1.9) * 0.02
          + Math.sin(crawlPh) * 0.015 * crawlAmt
          + Math.sin(limpPh) * 0.03 * limpAmt,
        headX: keys(t, 38.09, 0.02, 42.42, 0.05, 45.6, 0.03, 54.93, 0.02),
        yaw: clamp(gaze, -1, 1) * 0.3 - 0.05 * crawlAmt,
        hands: [handL, handR],
        feet: [blendFoot(actFL, crawlFL, limpFL),
               blendFoot(actFR, crawlFR, limpFR)],
        knees: crawlKnees,
        bootTilt: [0.45 * crawlAmt,
                   keys(t, 38.09, 0.3, 47.64, 0.22, 52.25, 0.12,
                        54.93, 0.12) + 0.55 * crawlAmt],
        fear, plant, gaze,
        // Eyes lift while crawling: face up/front and readable,
        // never buried toward the dirt.
        down: keys(t, 38.09, 0.35, 41.72, 0.3, 42.42, 0.45, 42.82, 0.15,
                   43.7, 0.8, 44.35, 0.5, 45.6, 0.9, 47.25, 0.85,
                   47.64, 0.3, 51.22, 0.4, 54.93, 0.12)
          - 0.35 * crawlAmt,
        mouth: clamp(0.16 + chew * (0.3 + 0.22 * Math.sin(t * 15))
                     + 0.3 * pulse(t, 47.3, 47.64, 48.0)
                     + 0.2 * crawlAmt * (0.5 + 0.5 * Math.sin(crawlPh))),
        blink: blink(t, 39.2, 40.6, 42.9, 44.6, 46.8, 49.4, 51.9, 53.7)
          * 0.85,
      }, camera);

      /* ---- props that ride Hugh ---- */
      // Dirt wear follows the coat: upright seated, laid along the
      // near-horizontal torso while crawling.
      dirt.position.set(hx + mix(leanAmt * 0.5, 0.26, crawlAmt),
                        mix(hipY + 0.19, hipY + 0.04, crawlAmt), 0.075);
      dirt.rotation.z = -1.25 * crawlAmt;
      dirt.scale.set(mix(1.05, 0.80, crawlAmt),
                     mix(0.78, 0.92, crawlAmt), 1);
      dirt.material.opacity = keys(t, 38.09, 0.42, 41.72, 0.5,
                                   48.6, 0.62, 49.85, 0.74, 50.9, 0.95,
                                   51.67, 0.92, 54.93, 0.88);
      const handRW = st.handWorld[1];
      // Berries: cluster in the picking hand all the way to the
      // mouth, shrinking as he eats it during the chew hold.
      const berryHeld = pulse(t, 42.45, 42.62, 43.05);
      if (berryHeld > 0.02 && berryWin > 0.01) {
        berryInHand.visible = true;
        berryInHand.material.opacity = berryHeld;
        berryInHand.position.set(handRW.x + 0.02, handRW.y + 0.03, 0.12);
        berryInHand.scale.setScalar(1 - 0.45 * ease(42.78, 43.02, t));
      }
      // Berry stain appears with the eating, then FADES after it:
      // mouth stain gone by ~44.15, hand stain by ~44.7 — it does
      // not ride his face through the splint and limp beats.
      const stained = ease(42.78, 43.0, t);
      const mouthStainAmt = stained * (1 - ease(43.35, 44.15, t));
      const handStainAmt = stained * (1 - ease(43.80, 44.70, t));
      if (handStainAmt > 0.02) {
        stain.visible = true;
        stain.material.opacity = handStainAmt * 0.9;
        stain.position.set(handRW.x + 0.03, handRW.y + 0.03, 0.13);
      }
      if (mouthStainAmt > 0.02) {
        mouthStain.visible = true;
        mouthStain.material.opacity = mouthStainAmt * 0.85;
        mouthStain.position.set(st.headWorld.x + 0.07,
                                st.headWorld.y - 0.20, 0.12);
      }
      // Meat: torn piece in the right hand from the tear (43.95)
      // through the bite hold at the mouth (44.72-45.02), shrinking
      // as he bites it.
      const meatHeld = pulse(t, 43.90, 44.10, 45.08);
      if (meatHeld > 0.02 && wolfWin > 0.01) {
        meatInHand.visible = true;
        meatInHand.material.opacity = meatHeld;
        meatInHand.position.set(handRW.x + 0.05, handRW.y + 0.02, 0.12);
        meatInHand.rotation.z = -0.4 + 0.3 * ease(44.48, 44.72, t);
        meatInHand.scale.setScalar(1 - 0.30 * ease(44.72, 45.02, t));
      }
      if (splint.visible) {
        /* Acted application, then bound for the journey. Bound
           transform: on the seated shin while tying, swung round
           with the dragging leg as he turns prone (47.64-48.09),
           along the trailing shin through dirt/rocks/mud, upright
           on the shin for the limp. Sticks start lying on the dirt
           either side of the leg and are picked up one at a time
           (right stick 45.72-46.08, left stick 46.12-46.45, hands
           riding them); wrap bands tie on bottom-to-top
           (46.52/46.68/46.84/47.00) as the hands loop the shin. */
        const bound = V(
          hx + keys(t, 45.6, 0.23, 47.64, 0.23, 48.09, -0.42,
                    51.22, -0.42, 51.67, 0.23, 52.55, 0.19, 54.93, 0.19),
          keys(t, 45.6, 0.20, 47.64, 0.20, 48.09, 0.10, 49.85, 0.17,
               50.4, 0.10, 51.22, 0.10, 51.67, 0.20, 52.55, 0.30,
               54.93, 0.30),
          keys(t, 45.6, 0.40, 47.64, 0.40, 48.09, 0.26, 51.22, 0.26,
               51.67, 0.40, 52.55, 0.10, 54.93, 0.10));
        const boundRot = keys(t, 45.6, 0.18, 47.64, 0.18, 48.09, 1.30,
                              51.22, 1.30, 51.67, 0.18, 52.55, 0.10,
                              54.93, 0.10)
          + Math.sin(limpPh) * 0.05 * limpAmt;
        const cosR = Math.cos(boundRot), sinR = Math.sin(boundRot);
        const boundLocal = (lx, ly, lz = 0) => V(
          bound.x + lx * cosR - ly * sinR,
          bound.y + lx * sinR + ly * cosR, bound.z + lz);
        splint.position.set(0, 0, 0);
        splint.rotation.z = 0;
        const pickups = [
          { u: ease(46.12, 46.45, t), ground: [hx - 0.30, 0.10, 0.46],
            lx: -0.0875, lying: 1.25 },
          { u: ease(45.72, 46.08, t), ground: [hx + 0.34, 0.10, 0.50],
            lx: 0.0875, lying: 1.35 },
        ];
        stickPanels.forEach((panel, i) => {
          const pk = pickups[i];
          const target = boundLocal(pk.lx, 0);
          panel.position.set(
            mix(pk.ground[0], target.x, pk.u),
            mix(pk.ground[1], target.y, pk.u)
              + Math.sin(pk.u * Math.PI) * 0.16,
            mix(pk.ground[2], target.z, pk.u));
          panel.rotation.z = mix(pk.lying, boundRot, pk.u);
          panel.material.opacity = splintWin;
        });
        const tieTimes = [47.00, 46.84, 46.68, 46.52];  // bottom first
        wrapBands.forEach((band, i) => {
          const tied = ease(tieTimes[i], tieTimes[i] + 0.14, t);
          band.visible = tied > 0.02;
          if (!band.visible) return;
          band.position.copy(boundLocal(0, 0.225 - i * 0.15, 0.012));
          band.rotation.z = boundRot;
          band.scale.set(0.55 + 0.45 * tied, 1, 1);
          band.material.opacity = tied;
        });
      }
      if (crutch.visible) {
        // Lying on the trail (fork toward him) until his hand grips
        // the wrap at 52.02, then lifted with the rising hand,
        // rotating from lying to planted as he hauls himself up;
        // tip stays on the ground through the limp.
        const liftU = ease(52.02, 52.55, t);
        const ang = mix(1.28,
                        Math.sin(limpPh) * 0.13 * limpAmt
                          + 0.05 * (1 - limpAmt), liftU);
        const grip = V(hx + handR[0], handR[1], 0.10);
        const up = V(-Math.sin(ang), Math.cos(ang), 0);
        const held = grip.clone().addScaledVector(up, -0.20);
        // Before the grip the cane rests fixed on the trail; it
        // only starts moving when his hand closes on it.
        crutch.position.set(
          mix(hx + 0.48, held.x, caneGrip),
          mix(0.10, held.y, caneGrip),
          mix(0.30, held.z, caneGrip));
        crutch.rotation.z = ang;
      }
      dust.update(t);

      /* ---- camera: low and close, tracking the prone crawl so
              the foreground grass band drops out of the bottom of
              frame (ground contact ~3/4 down, caption below it);
              reframes at the stops (splint closest, wolves/meat
              wide enough to read), pull-back for the limp ---- */
      const camPos = V(
        keys(t, 38.09, -0.18, 41.72, 0.32, 42.16, 0.0, 43.32, 0.06,
             45.6, 0.02, 47.64, 0.02, 48.09, -0.14, 51.22, 0.30,
             52.25, 0.16, 54.93, 0.34),
        keys(t, 38.09, 0.96, 41.72, 0.96, 42.16, 1.00, 43.32, 1.02,
             45.6, 0.98, 47.64, 1.02, 48.09, 0.96, 51.22, 0.96,
             52.25, 1.40, 54.93, 1.48),
        keys(t, 38.09, 4.45, 41.72, 4.45, 42.16, 4.55, 43.32, 4.70,
             45.6, 4.35, 47.64, 4.50, 48.09, 4.45, 51.22, 4.45,
             52.25, 5.90, 54.93, 6.10));
      const camAt = V(
        keys(t, 38.09, -0.20, 41.72, 0.30, 42.16, -0.02, 43.32, 0.04,
             45.6, 0.0, 48.09, -0.16, 51.22, 0.28, 54.93, 0.32),
        keys(t, 38.09, 0.92, 41.72, 0.92, 42.16, 0.94, 43.32, 0.94,
             45.6, 0.92, 47.64, 0.96, 48.09, 0.92, 51.22, 0.92,
             52.25, 1.14, 54.93, 1.18),
        0);
      frameCamera(camera, camAt, camPos,
                  keys(t, 38.09, 44, 45.6, 43, 47.64, 44, 54.93, 46));

      // A hand counts as planted only when its final blended target
      // actually sits on its surface (ground, or the rock shoulder).
      const surfL = 0.062 + (crawlAmt > 0.5 ? rockLift * (1 - liftL) : 0);
      const surfR = 0.062 + (crawlAmt > 0.5 ? rockLift * (1 - liftR) : 0);
      const planted = [
        Math.abs(handL[1] - surfL) < 0.025,
        Math.abs(handR[1] - surfR) < 0.025,
      ];
      if (limpAmt > 0.5) { planted[0] = false; planted[1] = false; }
      last = {
        face: st.headWorld.clone(),
        hands: st.handWorld.map(h => h.clone()),
        knees: st.kneeWorld.map(k => k.clone()),
        contactError: contactOf(st.handWorld, planted, (h, i) =>
          ground(h.x, h.z) + (rockWin > 0.5 && crawlAmt > 0.5
            ? rockLift : 0)),
        plant: plant > 0.02 ? plant : (planted.some(Boolean) ? 0.5 : 0),
      };
      return 0.81;
    }
    return {
      name: 'crawl', root,
      props: ['trail', 'berry-bush', 'wolves', 'leftover-meat',
              'splint', 'dirt-patch', 'rocks', 'mud-patch', 'crutch'],
      captionY: 0.81, pose, checks: checksOf(() => last),
    };
  }

  return { buildAlone, buildCrawl };
})();
