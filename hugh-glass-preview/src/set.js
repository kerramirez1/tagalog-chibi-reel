'use strict';
/* Set — 1823 wilderness clearing for the attack world.
   Technique adapted from the GPT study (forest.mjs / woods.mjs):
   analytic ground(x,z) shared by terrain displacement, feet, hands,
   blob shadows, trees and rocks; painted sky dome + fog + depth bands;
   texture-rich painted surfaces (bark, needle clusters, grass blades,
   dirt, fallen log, stump) over sparse geometry; InstancedMesh scatter
   with seeded RNG. ALL background detail is painted canvas
   (paint.js sheet/artist/panel + CanvasTexture, alphaTest cards) —
   no modelled-geometry detail. Depth is painted in: four pine rows
   step darker/cooler with fog, per-tree tint/scale/lean jitter breaks
   the repetition, and the foreground band is a sparse, low instanced
   tuft scatter set back from the camera over patch-toned terrain, so
   the bottom frame is a thin grass fringe (~15-18% of frame height)
   over readable ground, not a tall grass wall filling the lower
   third. The clearing centre is kept flat so contact
   grounding is exact; ground rises gently toward the treeline.
   Foreground occluders are two named low grass clumps at the bottom
   corners — they never cross Hugh's face, torso, or legs. */
const Wilderness = (() => {
  const { clamp, mix, ease, random, sheet, artist, panel, bundle,
          blobShadow, furStrokes, INK } = Paint;

  /* Analytic terrain height. Flat (|h| < 2mm) inside the fight clearing
     r < 1.9, gentle swells outside, rising toward the back treeline. */
  function ground(x, z) {
    const r = Math.hypot(x, z * 1.25);
    const mask = ease(1.9, 4.2, r);
    const swell = 0.16 * Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.7)
                + 0.09 * Math.sin(x * 1.35 - z * 0.9)
                + 0.05 * Math.sin(x * 3.1 + z * 2.2);
    const backRise = 0.55 * ease(-3.5, -11, z);
    const sideRise = 0.22 * ease(4.5, 11, Math.abs(x));
    return mask * swell + backRise + sideRise;
  }

  /* ---- painted textures ---- */
  function skyTexture() {
    const { ctx: c, map } = sheet(2048, 1024);
    const { oval, linear, radial, path } = artist(c);
    const r = random(1823);
    c.fillStyle = linear(0, 0, 0, 1024,
      '#1f7fd0', [0.35, '#2b9be0'], [0.62, '#4db8f0'], [0.8, '#8fd4f7'],
      [0.92, '#cdeeda'], '#eaf7df');
    c.fillRect(0, 0, 2048, 1024);
    oval(1520, 600, 170, 170, radial(1520, 600, 170,
      'rgba(255,244,190,.55)', 'rgba(255,240,180,.18)', 'rgba(255,240,180,0)'));
    oval(1520, 600, 42, 42, linear(1520, 560, 1520, 640, '#fffbe8', '#ffedb0'));
    for (const [yBase, n, alpha] of [[565, 6, 0.32], [665, 5, 0.26]]) {
      for (let i = 0; i < n; i++) {
        const x = r() * 2048, y = yBase + (r() - 0.5) * 70;
        const w = 80 + r() * 120;
        for (let k = 0; k < 5; k++) {
          oval(x + (k - 2) * w * 0.32, y + (r() - 0.5) * 22,
               w * (0.34 - Math.abs(k - 2) * 0.05), 30 + r() * 20,
               `rgba(255,255,255,${alpha})`);
        }
        oval(x, y + 26, w * 0.62, 20, 'rgba(190,220,240,.55)');
      }
    }
    // Distant painted treeline bands, stepped cooler/darker so the far
    // pine row separates from the dome instead of merging into it.
    const bands = [['#74b28c', 845, 42], ['#4f9668', 892, 52],
                   ['#33764e', 940, 58]];
    for (const [color, yBase, amp] of bands) {
      let d = `M0 1024 L0 ${yBase}`;
      for (let x = 0; x <= 2048; x += 32) {
        // Jagged conifer-spike silhouette, not a smooth hill line.
        const spike = (x / 32) % 2 === 0 ? amp * 0.55 : 0;
        const y = yBase - spike - amp * 0.45 *
          Math.abs(Math.sin(x * 0.004 + yBase));
        d += ` L${x} ${y.toFixed(1)}`;
      }
      path(d + ' L2048 1024 Z', color);
    }
    map.wrapS = THREE.RepeatWrapping;
    map.flipY = false;   // sphere UVs run opposite to plane UVs
    return map;
  }
  function grassGroundTexture() {
    const { ctx: c, map } = sheet(512);
    const { oval } = artist(c);
    const r = random(4242);
    c.fillStyle = '#459c2b';
    c.fillRect(0, 0, 512, 512);
    // Large soft tone patches first: the foreground must read as uneven
    // ground at glancing angle, not one flat lime fill with noise.
    const patches = ['rgba(38,110,28,.34)', 'rgba(96,178,58,.30)',
                     'rgba(52,132,36,.32)', 'rgba(126,196,74,.24)',
                     'rgba(112,96,44,.16)'];
    for (let i = 0; i < 90; i++) {
      oval(r() * 512, r() * 512, 34 + r() * 96, 20 + r() * 54,
           patches[(r() * patches.length) | 0]);
    }
    // Blade clusters (shared root, fanned tips) over the patches.
    const greens = ['#357f20', '#4da832', '#63bd3e', '#2a6d1a',
                    '#7fce52', '#57a838'];
    c.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      const x = r() * 512, y = r() * 512;
      const tone = greens[(r() * greens.length) | 0];
      for (let k = 0; k < 4; k++) {
        const l = 6 + r() * 12;
        c.strokeStyle = k === 0 ? tone
          : greens[(r() * greens.length) | 0];
        c.lineWidth = 1.3 + r() * 1.7;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + (k - 1.5) * 2.2, y - l * 0.6,
                           x + (k - 1.5) * 4 + (r() - 0.5) * 3, y - l);
        c.stroke();
      }
    }
    // Worn earth flecks + sparse tiny flowers (kept small: at repeat
    // scale they are texture, not confetti).
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(96,72,36,.28)'
                              : 'rgba(210,190,120,.22)';
      c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 2);
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = ['#ffd94d', '#ffffff', '#ff9ecb'][(r() * 3) | 0];
      c.beginPath();
      c.arc(r() * 512, r() * 512, 1.2 + r() * 1.2, 0, 7);
      c.fill();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(20, 20);
    return map;
  }
  function dirtTexture() {
    const { ctx: c, map } = sheet(512);
    const { oval, radial } = artist(c);
    const r = random(777);
    oval(256, 256, 254, 254, radial(256, 256, 254,
      '#b0824e', '#a87c48', [0.78, 'rgba(168,124,72,.92)'],
      'rgba(168,124,72,0)'));
    c.save();
    c.beginPath(); c.arc(256, 256, 240, 0, 7); c.clip();
    for (let i = 0; i < 5200; i++) {
      const x = r() * 512, y = r() * 512;
      c.fillStyle = r() < 0.5 ? 'rgba(90,60,30,.35)' : 'rgba(232,196,140,.4)';
      c.fillRect(x, y, 1 + r() * 4, 1 + r() * 3);
    }
    for (let i = 0; i < 90; i++) {
      oval(r() * 512, r() * 512, 3 + r() * 8, 2 + r() * 5,
           r() < 0.5 ? '#8d949c' : '#a8a29a', 'rgba(60,50,40,.5)', 1.5);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 512, a = r() * Math.PI;
      c.strokeStyle = r() < 0.5 ? '#7a5a34' : '#c9a95e';
      c.lineWidth = 2 + r() * 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * (18 + r() * 42),
               y + Math.sin(a) * (18 + r() * 42));
      c.stroke();
    }
    for (let i = 0; i < 500; i++) {
      const x = r() * 512, y = r() * 512;
      c.strokeStyle = r() < 0.5 ? '#4c9a2e' : '#6fbf45';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y);
      c.lineTo(x + (r() - 0.5) * 6, y - 8 - r() * 10);
      c.stroke();
    }
    // Scuffed darker patches (trampled centre) so the dirt band is not
    // one even tan ellipse.
    for (let i = 0; i < 46; i++) {
      const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 190;
      oval(256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad,
           18 + r() * 52, 10 + r() * 30,
           r() < 0.6 ? 'rgba(110,76,40,.20)' : 'rgba(226,192,138,.18)');
    }
    // Grass encroaching over the rim: blades rooted near r=240 leaning
    // inward break the hard ellipse edge against the terrain.
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2, rad = 222 + r() * 22;
      const x = 256 + Math.cos(a) * rad, y = 256 + Math.sin(a) * rad;
      const inward = 14 + r() * 26;
      c.strokeStyle = ['#3d9423', '#57b53a', '#2f7d1c'][(r() * 3) | 0];
      c.lineWidth = 2 + r() * 2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x - Math.cos(a) * inward * 0.5,
                         y - Math.sin(a) * inward * 0.5 - 6,
                         x - Math.cos(a) * inward,
                         y - Math.sin(a) * inward - 10 - r() * 8);
      c.stroke();
    }
    c.restore();
    return map;
  }
  /* Painted conifer card (paint.js sheet/artist CanvasTexture).
     tier 0 near / 1 mid / 2 far: each step is darker and cooler
     (blue-green), and scene fog lifts the far rows further, so the
     rows read as separate depth planes. Branches are painted as a
     dark under-mass stroke plus clustered needle strokes with gaps,
     asymmetric lengths and a seeded crown width/lean — no chevron
     zigzag, and no two variants share a silhouette. */
  function coniferTexture(seed, tier) {
    const { ctx: c, map } = sheet(640, 1280, 640);
    const { path, linear } = artist(c);
    const r = random(seed);
    const palettes = [
      { dark: '#0e4a24', mid: ['#176b34', '#1f7d3c', '#268a44'],
        hi: '#54b45e', trunk: ['#4a2f18', '#7a5230'] },
      { dark: '#113d2a', mid: ['#1a5c38', '#216843', '#2a7550'],
        hi: '#4a9166', trunk: ['#42301f', '#6b4e33'] },
      { dark: '#163b32', mid: ['#1f5142', '#275e4c', '#2f6a55'],
        hi: '#52876d', trunk: ['#3c332a', '#5d5040'] },
    ];
    const pal = palettes[tier];
    const crownW = 0.84 + r() * 0.28;      // narrow spire .. broad pine
    const lean = (r() - 0.5) * 44;         // crown centre drift at top
    const rows = 24 + ((r() * 5) | 0);
    const trunk = path('M304 1280 L313 340 L327 340 L336 1280 Z',
      linear(304, 0, 336, 0, pal.trunk[0], pal.trunk[1], pal.trunk[0]));
    furStrokes(c, trunk, 302, 360, 36, 900, 120, seed + 5,
      ['rgba(36,22,10,.55)', 'rgba(160,110,64,.45)'], 44, Math.PI / 2);
    c.lineCap = 'round';
    // Bottom row first so upper branches overlap lower ones.
    for (let j = rows - 1; j >= 0; j--) {
      const v = j / (rows - 1);            // 0 top .. 1 bottom
      const y = 120 + v * 1020 + (r() - 0.5) * 26;
      const cx = 320 + lean * (1 - v);
      const spread = (34 + 258 * Math.pow(v, 0.78)) * crownW;
      const thick = 17 + v * 36;
      for (const side of [-1, 1]) {
        if (r() < 0.07) continue;          // occasional missing branch
        const len = spread * (0.62 + r() * 0.5);
        const droop = len * (0.16 + r() * 0.24);
        const rise = len * (0.04 + r() * 0.1);
        const tipX = cx + side * len, tipY = y + droop;
        const ctlX = cx + side * len * 0.45, ctlY = y - rise;
        // Dark under-mass: solid silhouette the needles sit on.
        c.strokeStyle = pal.dark;
        c.lineWidth = thick;
        c.beginPath();
        c.moveTo(cx, y);
        c.quadraticCurveTo(ctlX, ctlY, tipX, tipY);
        c.stroke();
        // Branch wood showing through near the trunk.
        c.strokeStyle = 'rgba(62,40,20,.8)';
        c.lineWidth = 3.5 + v * 3;
        c.beginPath();
        c.moveTo(cx, y);
        c.quadraticCurveTo(ctlX, ctlY, cx + side * len * 0.55,
                           y + droop * 0.35);
        c.stroke();
        // Needle clusters: short strokes angled down-and-out from the
        // branch curve, denser near the tip, sun-side highlights.
        const n = Math.round(len / 4.5);
        for (let k = 0; k < n; k++) {
          const u = Math.pow(r(), 0.72);
          const bx = (1 - u) * (1 - u) * cx + 2 * (1 - u) * u * ctlX
                   + u * u * tipX;
          const by = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * ctlY
                   + u * u * tipY + (r() - 0.5) * thick * 0.72;
          const nl = (9 + r() * 17) * (0.7 + v * 0.5);
          const sun = side < 0 && r() < 0.34;
          c.strokeStyle = sun ? pal.hi
            : pal.mid[(r() * pal.mid.length) | 0];
          c.lineWidth = 2.6 + r() * 2.6;
          c.beginPath();
          c.moveTo(bx, by);
          c.lineTo(bx + side * nl * (0.35 + r() * 0.5),
                   by + nl * (0.55 + r() * 0.6));
          c.stroke();
        }
      }
    }
    // Leader spike with needle strokes, offset by the crown lean.
    const topX = 320 + lean;
    path(`M${topX} 6 L${topX + 17} 132 L${topX - 17} 132 Z`, pal.mid[1]);
    for (let k = 0; k < 60; k++) {
      const u = r(), y = 16 + u * 112;
      const wdt = 4 + u * 15;
      c.strokeStyle = r() < 0.3 ? pal.hi : pal.mid[(r() * 3) | 0];
      c.lineWidth = 2.6 + r() * 2;
      c.beginPath();
      c.moveTo(topX + (r() - 0.5) * wdt, y);
      c.lineTo(topX + (r() - 0.5) * wdt * 2.2, y + 12 + r() * 14);
      c.stroke();
    }
    map.anisotropy = 2;
    return map;
  }
  /* Painted grass tuft card. kind 0 plain blades, 1 flowering,
     2 broad fern-like leaves (darker, for treeline bases). Dark
     root strokes ground the card so it does not float. */
  function grassTuftTexture(seed, kind) {
    const { ctx: c, map } = sheet(256);
    const { oval } = artist(c);
    const r = random(seed);
    const greens = kind === 2
      ? ['#1f7d2e', '#2c9440', '#3cab52', '#176324']
      : ['#2f9e2c', '#46c236', '#63d84a', '#1f7d24', '#7ede5a'];
    c.lineCap = 'round';
    const blades = kind === 2 ? 30 : 58;
    for (let i = 0; i < blades; i++) {
      const x = 128 + (r() - 0.5) * 158;
      const lean = (x - 128) * 0.55 + (r() - 0.5) * 48;
      const hgt = (kind === 2 ? 92 : 112) + r() * 118;
      c.strokeStyle = greens[(r() * greens.length) | 0];
      c.lineWidth = (kind === 2 ? 8 : 4.5) + r() * 5;
      c.beginPath();
      c.moveTo(x, 256);
      c.quadraticCurveTo(x + lean * 0.3, 256 - hgt * 0.6,
                         x + lean, 256 - hgt);
      c.stroke();
      if (kind === 0 && r() < 0.14) {      // dry seed head
        oval(x + lean, 252 - hgt, 4, 9, '#d9bc72');
      }
    }
    for (let i = 0; i < 22; i++) {         // shadowed roots
      const x = 128 + (r() - 0.5) * 150;
      c.strokeStyle = 'rgba(18,72,20,.65)';
      c.lineWidth = 4 + r() * 3;
      c.beginPath();
      c.moveTo(x, 256);
      c.lineTo(x + (r() - 0.5) * 26, 256 - 22 - r() * 30);
      c.stroke();
    }
    if (kind === 1) {
      for (let i = 0; i < 15; i++) {
        const x = 52 + r() * 152, y = 66 + r() * 130;
        c.strokeStyle = '#2c8a34';
        c.lineWidth = 3;
        c.beginPath(); c.moveTo(x, 256); c.lineTo(x, y); c.stroke();
        const col = ['#ffd94d', '#ffffff', '#ff9ecb'][(r() * 3) | 0];
        for (let k = 0; k < 5; k++) {
          const a = k / 5 * Math.PI * 2;
          oval(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, 6, col);
        }
        oval(x, y, 4.5, 4.5, '#f2a71b');
      }
    }
    return map;
  }
  /* Painted bush card; far tier is darker/cooler like the pines.
     Highlight mass sits top-left (sun side), base falls to shadow. */
  function bushTexture(seed, far) {
    const { ctx: c, map } = sheet(512, 384, 512);
    const { oval } = artist(c);
    const r = random(seed);
    const greens = far
      ? ['#1c5c36', '#256b40', '#2f7d4c', '#174e2e']
      : ['#1f8a3a', '#2aa34a', '#37b857', '#176b2e'];
    for (let i = 0; i < 52; i++) {
      const x = 66 + r() * 380, y = 104 + r() * 228;
      oval(x, y, 40 + r() * 64, 32 + r() * 48,
           greens[(r() * greens.length) | 0]);
    }
    for (let i = 0; i < 20; i++) {         // sunlit top-left crown
      oval(96 + r() * 220, 84 + r() * 110, 30 + r() * 44,
           22 + r() * 32, far ? '#3d8a58' : '#4cc464');
    }
    oval(256, 352, 216, 40, 'rgba(12,52,20,.5)');   // shaded base
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(10,60,24,.35)'
                              : 'rgba(140,230,150,.28)';
      c.fillRect(30 + r() * 452, 56 + r() * 304, 3 + r() * 5,
                 2 + r() * 4);
    }
    if (!far) {
      for (let i = 0; i < 14; i++) {
        oval(70 + r() * 372, 130 + r() * 200, 7, 7, '#d63a3a', INK, 2);
      }
    }
    return map;
  }
  /* Painted fallen-log card: bark strokes, moss cap, cut end rings,
     fern sprigs at the base. Midground dressing only — a panel,
     not modelled geometry. */
  function logTexture(seed) {
    const { ctx: c, map } = sheet(640, 256, 640);
    const { oval, path, linear } = artist(c);
    const r = random(seed);
    const body = path('M36 96 Q320 58 592 92 L600 176 Q320 214 44 182 Z',
      linear(0, 60, 0, 210, '#7d5a36', '#5f4126', '#46301c'));
    furStrokes(c, body, 40, 70, 556, 130, 420, seed + 3,
      ['rgba(40,24,10,.5)', 'rgba(178,134,84,.45)'], 52, 0.12);
    for (let i = 0; i < 26; i++) {         // moss along the top
      oval(70 + r() * 500, 74 + r() * 34, 22 + r() * 44, 10 + r() * 14,
           ['#3d9a44', '#2c7d36', '#57b53a'][(r() * 3) | 0]);
    }
    oval(594, 134, 34, 46, '#c9a068', '#5f4126', 5);   // cut end
    for (const rad of [26, 18, 10]) {
      oval(594, 134, rad * 0.72, rad, null, 'rgba(120,84,44,.8)', 3);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 34; i++) {         // fern sprigs at the base
      const x = 60 + r() * 520;
      c.strokeStyle = ['#2c9440', '#3cab52', '#1f7d2e'][(r() * 3) | 0];
      c.lineWidth = 4 + r() * 3;
      c.beginPath();
      c.moveTo(x, 252);
      c.quadraticCurveTo(x + (r() - 0.5) * 30, 214,
                         x + (r() - 0.5) * 76, 188 - r() * 34);
      c.stroke();
    }
    return map;
  }
  /* Painted stump card with roots, moss and toadstools. */
  function stumpTexture(seed) {
    const { ctx: c, map } = sheet(384, 384, 384);
    const { oval, path, linear } = artist(c);
    const r = random(seed);
    const body = path('M118 128 L112 330 Q192 356 272 330 L266 128 ' +
                      'Q192 104 118 128 Z',
      linear(112, 0, 272, 0, '#6b4a2a', '#8a653c', '#54381e'));
    furStrokes(c, body, 116, 130, 152, 210, 240, seed + 7,
      ['rgba(40,24,10,.5)', 'rgba(190,146,92,.4)'], 40, Math.PI / 2);
    oval(192, 122, 78, 26, '#d3ab72', '#5f4126', 5);   // sawn top
    for (const rad of [58, 40, 22]) {
      oval(192, 122, rad, rad * 0.33, null, 'rgba(130,92,48,.85)', 3.5);
    }
    for (const [x, flip] of [[118, -1], [266, 1]]) {   // roots
      path(`M${x} 306 Q${x + flip * 62} 330 ${x + flip * 88} 356 ` +
           `Q${x + flip * 30} 352 ${x} 340 Z`, '#54381e');
    }
    for (let i = 0; i < 16; i++) {
      oval(126 + r() * 132, 128 + r() * 60, 16 + r() * 30, 8 + r() * 12,
           ['#3d9a44', '#2c7d36'][(r() * 2) | 0]);
    }
    for (const [x, y, s] of [[96, 330, 1], [288, 338, 0.8],
                             [262, 352, 0.62]]) {     // toadstools
      oval(x, y, 7 * s, 14 * s, '#f2e4c8');
      path(`M${x - 20 * s} ${y - 8 * s} Q${x} ${y - 34 * s} ` +
           `${x + 20 * s} ${y - 8 * s} Z`, '#c9402e', INK, 2.5);
      oval(x - 6 * s, y - 18 * s, 3.4 * s, 3.4 * s, '#ffffff');
      oval(x + 7 * s, y - 13 * s, 2.6 * s, 2.6 * s, '#ffffff');
    }
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 44 + r() * 296;
      c.strokeStyle = ['#2c9440', '#46c236'][(r() * 2) | 0];
      c.lineWidth = 4 + r() * 3;
      c.beginPath();
      c.moveTo(x, 382);
      c.quadraticCurveTo(x + (r() - 0.5) * 24, 348,
                         x + (r() - 0.5) * 56, 322 - r() * 30);
      c.stroke();
    }
    return map;
  }
  function rockTexture() {
    const { ctx: c, map } = sheet(256);
    const r = random(31337);
    c.fillStyle = '#8d949c';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(52,58,66,.3)' : 'rgba(214,220,226,.32)';
      c.fillRect(r() * 256, r() * 256, 2 + r() * 7, 1 + r() * 4);
    }
    c.strokeStyle = 'rgba(50,56,64,.5)';
    for (let i = 0; i < 22; i++) {
      c.lineWidth = 1 + r() * 1.6;
      c.beginPath();
      let x = r() * 256, y = r() * 256;
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (r() - 0.5) * 60; y += r() * 44;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }

  function build(scene) {
    const root = bundle(scene, 0, 0, 0, 'attack-set');
    scene.background = new THREE.Color(0x63c3f2);
    // Fog starts just behind the actors (camera z~6.2, bear z~-0.3):
    // hero pines catch a breath of it, each back row more, so aerial
    // perspective separates the painted depth planes.
    scene.fog = new THREE.Fog(0xa9d2e8, 9.5, 31);
    scene.add(new THREE.HemisphereLight(0xcfeaff, 0x4a8a34, 1.1));
    const sun = new THREE.DirectionalLight(0xfff2d8, 2.3);
    sun.position.set(-4.5, 7.5, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera,
      { left: -6, right: 6, top: 7, bottom: -2, near: 1, far: 24 });
    sun.shadow.bias = -0.0004;
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xbfe3ff, 0.5);
    fill.position.set(5, 3, 6);
    scene.add(fill);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(70, 40, 20),
      new THREE.MeshBasicMaterial({
        map: skyTexture(), side: THREE.BackSide, fog: false,
        depthWrite: false,
      }));
    dome.renderOrder = -10;
    dome.rotation.y = Math.PI * 0.94;
    root.add(dome);

    const terrainGeo = new THREE.PlaneGeometry(76, 52, 150, 100);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    const colors = [];
    const tint = new THREE.Color();
    const nearCol = new THREE.Color('#ffffff');
    const patchCol = new THREE.Color('#a9c98e');
    const farCol = new THREE.Color('#b9d9a8');
    const fgCol = new THREE.Color('#b4cc96');
    for (let i = 0; i < tPos.count; i++) {
      const x = tPos.getX(i), z = tPos.getZ(i) - 10;
      tPos.setXYZ(i, x, ground(x, z), z);
      // Analytic patch tone (deterministic, ~2m blotches) breaks the
      // flat foreground; distance pales it; the near band (z>1) deepens
      // slightly so the bottom frame anchors instead of glowing.
      const patch = 0.5 + 0.5 * Math.sin(x * 0.85 + Math.sin(z * 1.25) * 2.1)
                          * Math.sin(z * 0.75 + Math.sin(x * 0.6) * 1.7);
      tint.copy(patchCol).lerp(nearCol, 0.35 + patch * 0.65);
      tint.lerp(farCol, clamp(Math.hypot(x, z + 2) / 26));
      tint.lerp(fgCol, ease(1.0, 3.8, z) * 0.55);
      colors.push(tint.r, tint.g, tint.b);
    }
    terrainGeo.setAttribute('color',
      new THREE.Float32BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(terrainGeo, new THREE.MeshPhongMaterial({
      map: grassGroundTexture(), vertexColors: true, shininess: 0,
    }));
    terrain.receiveShadow = true;
    root.add(terrain);

    // Dirt clearing: seeded irregular rim (analytic in angle, so the
    // edge wobbles like worn earth, not a stamped ellipse) over a
    // larger faint worn halo that feathers it into the grass.
    const dirtMap = dirtTexture();
    function dirtDisc(scale, yOff, opacity, order) {
      const geo = new THREE.CircleGeometry(1.85, 56);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i), pz = pos.getZ(i);
        const a = Math.atan2(pz, px);
        const wobble = 1 + 0.055 * Math.sin(a * 5 + 1.7)
                         + 0.04 * Math.sin(a * 9 + 0.4)
                         + 0.025 * Math.sin(a * 14 + 3.1);
        const x = px * wobble * 1.28 * scale + 0.12;
        const z = pz * wobble * 0.66 * scale + 0.14;
        pos.setXYZ(i, x, ground(x, z) + yOff, z);
      }
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        map: dirtMap, transparent: true, depthWrite: false, opacity,
      }));
      mesh.renderOrder = order;
      mesh.receiveShadow = true;
      root.add(mesh);
      return mesh;
    }
    dirtDisc(1.22, 0.006, 0.38, -3);   // worn halo
    dirtDisc(1.0, 0.012, 1, -2);       // clearing proper

    /* Pine rows: two painted variants per depth tier, per-tree cloned
       material tint (seeded hue/lightness jitter) over the row tint,
       so no two trees share silhouette, colour, width or lean.
       Row tints step darker/cooler with depth; fog does the rest. */
    const pineMats = [0, 1, 2].map(tier => [0, 1].map(k =>
      new THREE.MeshBasicMaterial({
        map: coniferTexture(600 + tier * 271 + k * 137, tier),
        alphaTest: 0.34, side: THREE.DoubleSide,
      })));
    const pineGeo = new THREE.PlaneGeometry(1, 1);
    pineGeo.translate(0, 0.5, 0);
    const swayers = [];
    const tr = random(501);
    function tinted(base, r, hueAmt, lightAmt) {
      const col = new THREE.Color(base);
      col.offsetHSL((r() - 0.5) * hueAmt, (r() - 0.5) * 0.07,
                    (r() - 0.5) * lightAmt);
      return col;
    }
    const rows = [
      { n: 12, z: -6.2, depth: 1.5, h: [3.0, 5.2], tier: 0,
        tint: '#ffffff', shadow: true },
      { n: 16, z: -8.8, depth: 1.9, h: [4.0, 6.6], tier: 1,
        tint: '#d9e6dc', shadow: false },
      { n: 20, z: -11.8, depth: 2.2, h: [5.0, 8.0], tier: 2,
        tint: '#b7ccbe', shadow: false },
      { n: 24, z: -15.5, depth: 2.6, h: [6.0, 9.6], tier: 2,
        tint: '#93b09e', shadow: false },
    ];
    for (const row of rows) {
      const spacing = 27 / row.n;
      for (let i = 0; i < row.n; i++) {
        const x = -13.5 + (i + 0.5) * spacing
                + (tr() - 0.5) * spacing * 0.95;
        const z = row.z - tr() * row.depth;
        const hgt = mix(row.h[0], row.h[1], Math.pow(tr(), 0.85));
        const mat = pineMats[row.tier][(tr() * 2) | 0].clone();
        mat.color = tinted(row.tint, tr, 0.025, 0.09);
        const tree = new THREE.Mesh(pineGeo, mat);
        tree.position.set(x, ground(x, z) - 0.06, z);
        tree.scale.set(hgt * (0.43 + tr() * 0.17), hgt, 1);
        tree.rotation.y = (tr() - 0.5) * 0.55;
        tree.userData.phase = tr() * 9;
        tree.userData.lean = (tr() - 0.5) * 0.035;
        if (row.shadow) {
          tree.castShadow = true;
          tree.customDepthMaterial = new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            map: mat.map, alphaTest: 0.5, side: THREE.DoubleSide,
          });
        }
        root.add(tree);
        swayers.push(tree);
      }
    }
    /* Hero pines framing the frame edges (crossed painted cards for
       parallax volume). All behind the actors (z<=-1.9) and pushed to
       |x|>=2.45, so foliage intrudes at the edges only and never
       covers Hugh, the bear, or the cubs (x -1.05..1.7). */
    const heroPines = [[-2.7, -3.5, 4.6], [3.05, -3.7, 4.8],
                       [-2.3, -5.0, 5.4], [2.6, -5.3, 5.6],
                       [-3.9, -2.0, 3.9], [4.0, -1.9, 4.1]];
    heroPines.forEach(([x, z, hgt], i) => {
      const g = bundle(root, x, ground(x, z) - 0.05, z, 'hero-pine');
      const base = pineMats[i < 2 ? 0 : 1][i % 2];
      for (const ry of [0, Math.PI / 2.6]) {
        const mat = base.clone();
        mat.color = tinted(i < 2 ? '#f4fbf2' : '#dfeae0', tr, 0.02, 0.06);
        const p = new THREE.Mesh(pineGeo, mat);
        p.scale.set(hgt * (0.48 + (i % 3) * 0.035), hgt, 1);
        p.rotation.y = ry;
        p.castShadow = true;
        p.customDepthMaterial = new THREE.MeshDepthMaterial({
          depthPacking: THREE.RGBADepthPacking,
          map: mat.map, alphaTest: 0.5, side: THREE.DoubleSide,
        });
        g.add(p);
      }
      blobShadow(root, ground, hgt * 0.62, hgt * 0.3, 0.4)(x, z + 0.15);
      g.userData.phase = i * 1.7;
      g.userData.lean = (i % 2 ? -1 : 1) * 0.012;
      swayers.push(g);
    });
    /* Bushes: crossed painted cards with tint jitter + painted blob
       shadow. Side/back placement only; the two centre-back bushes
       stay low (h<=0.62) and behind the cubs (z<=-3.7). */
    const bushMaps = [bushTexture(801, false), bushTexture(802, false),
                      bushTexture(803, true)];
    const bushSpots = [
      [-2.65, -1.7, 1.1, 0], [2.95, -2.15, 1.25, 1],
      [-3.15, -0.35, 0.9, 1], [3.2, -0.2, 0.95, 0],
      [-2.1, -3.2, 1.05, 0], [2.35, -3.45, 1.1, 1],
      [-1.35, -3.9, 0.62, 2], [1.55, -4.05, 0.58, 2],
      [-3.6, -3.0, 1.3, 2], [3.75, -3.2, 1.35, 2],
    ];
    bushSpots.forEach(([x, z, s, variant], i) => {
      const g = bundle(root, x, ground(x, z), z, 'bush');
      for (const ry of [0, Math.PI / 2.4]) {
        const b = panel(bushMaps[variant], s * 1.55, s * 1.16, g,
                        0, s * 0.44, 0, true);
        b.material = new THREE.MeshBasicMaterial({
          map: bushMaps[variant], alphaTest: 0.3,
          side: THREE.DoubleSide,
          color: tinted(variant === 2 ? '#c3d4c6' : '#ffffff',
                        tr, 0.02, 0.07),
        });
        b.rotation.y = ry + (i % 3) * 0.22;
      }
      blobShadow(root, ground, s * 1.7, s * 0.72, 0.42)(x, z + 0.08);
      g.userData.phase = i * 2.3;
      g.userData.lean = 0;
      swayers.push(g);
    });
    /* Painted midground dressing at the clearing edges: fallen logs
       and a stump (alphaTest panels via paint.js panel()). Kept at
       |x|>=2.1 so the charge lane and cub ground stay clear. */
    const logMap = logTexture(1401);
    const logMap2 = logTexture(1402);
    [[-2.2, -2.05, 1.75, logMap, 0.32], [2.6, -2.75, 1.45, logMap2, -0.28],
     [-2.85, -3.6, 1.3, logMap2, 0.5]].forEach(([x, z, w, map, ry]) => {
      const log = panel(map, w, w * 0.4, root, x,
                        ground(x, z) + w * 0.17, z, true);
      log.material = new THREE.MeshBasicMaterial({
        map, alphaTest: 0.32, side: THREE.DoubleSide,
      });
      log.rotation.y = ry;
      blobShadow(root, ground, w * 1.05, w * 0.42, 0.45)(x, z + 0.06);
    });
    const stumpMap = stumpTexture(1501);
    [[2.35, -1.3, 0.85], [-2.45, -0.95, 0.7]].forEach(([x, z, s]) => {
      const stump = panel(stumpMap, s, s, root, x,
                          ground(x, z) + s * 0.47, z, true);
      stump.material = new THREE.MeshBasicMaterial({
        map: stumpMap, alphaTest: 0.32, side: THREE.DoubleSide,
      });
      blobShadow(root, ground, s * 1.25, s * 0.55, 0.45)(x, z + 0.05);
    });

    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshPhongMaterial({
      map: rockTexture(), flatShading: true, shininess: 4,
    });
    const rockSpots = [
      [-1.95, 0.55, 0.34], [2.2, 0.8, 0.42], [-2.6, -1.1, 0.5],
      [2.9, -1.3, 0.55], [1.8, -2.3, 0.3], [-1.75, -2.5, 0.28],
      [-1.9, 1.75, 0.3], [2.0, 1.8, 0.34],
      [-1.7, -2.7, 0.55], [1.95, -2.6, 0.7],
    ];
    const rr = random(909);
    for (let i = 0; i < 34; i++) {
      const a = rr() * Math.PI * 2, rad = 2.6 + rr() * 4.6;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.6 - 1.6;
      if (Math.abs(x) < 2.1 && z > -1.2) continue;
      rockSpots.push([x, z, 0.14 + rr() * 0.4]);
    }
    // Satellite stones clustered against the larger rocks so they sit
    // in the ground instead of floating as single boulders.
    const satellites = [];
    for (const [x, z, s] of rockSpots.slice(0, 10)) {
      const n = 2 + ((rr() * 2) | 0);
      for (let k = 0; k < n; k++) {
        satellites.push([x + (rr() - 0.5) * s * 2.4,
                         z + (rr() - 0.5) * s * 1.4,
                         s * (0.32 + rr() * 0.3)]);
      }
    }
    rockSpots.push(...satellites);
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockSpots.length);
    const dummy = new THREE.Object3D();
    const rockTint = new THREE.Color();
    rockSpots.forEach(([x, z, s], i) => {
      dummy.position.set(x, ground(x, z) + s * 0.42, z);
      dummy.rotation.set(rr() * 0.7, rr() * 3, rr() * 0.5);
      dummy.scale.set(s * (0.85 + rr() * 0.4), s * 0.66, s * 0.85);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
      // Grey variation with a mossy cast on some stones.
      rockTint.setHSL(0.32 + rr() * 0.06, rr() < 0.35 ? 0.22 : 0.05,
                      0.62 + rr() * 0.3);
      rocks.setColorAt(i, rockTint);
    });
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    root.add(rocks);

    /* Instanced painted tuft cards, three variants (plain / flowering
       / fern). Scatter bands: midground ring, dirt rim, treeline
       bases, and a sparse LOW foreground fringe (z 1.35..2.55, set
       well back from the camera at z~6.2) whose scale shrinks toward
       camera, so the bottom frame keeps texture and parallax in a
       thin band instead of the old dense z-to-3.7 wall that filled
       the lower ~35% with empty grass. Centre lane (|x|<2.3, z>-1)
       stays clear of the actors. */
    const tuftGeo = new THREE.PlaneGeometry(0.62, 0.34);
    tuftGeo.translate(0, 0.17, 0);
    const tuftMats = [0, 1, 2].map(kind => new THREE.MeshBasicMaterial({
      map: grassTuftTexture(1000 + kind * 17, kind),
      alphaTest: 0.28, side: THREE.DoubleSide,
    }));
    const tuftSpots = [[], [], []];        // per variant [x, z, scale]
    const gr = random(1001);
    function addTuft(x, z, s, fernBias = 0) {
      const roll = gr();
      const kind = roll < fernBias ? 2 : roll < fernBias + 0.16 ? 1 : 0;
      tuftSpots[kind].push([x, z, s]);
    }
    for (let i = 0; i < 560; i++) {        // midground ring
      const a = gr() * Math.PI * 2, rad = 1.7 + gr() * 4.8;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.62 - 0.7;
      if (Math.abs(x) < 2.3 && z > -1.0) continue;
      addTuft(x, z, 0.55 + gr() * 0.55, z < -2.4 ? 0.3 : 0.06);
    }
    for (let i = 0; i < 130; i++) {        // dirt rim, sides/back fuller
      const a = gr() * Math.PI * 2;
      const x = Math.cos(a) * 2.42 + 0.12 + (gr() - 0.5) * 0.3;
      const z = Math.sin(a) * 1.28 + 0.14 + (gr() - 0.5) * 0.22;
      const frontCentre = z > 0.9 && Math.abs(x) < 1.1;
      addTuft(x, z, frontCentre ? 0.3 + gr() * 0.14 : 0.42 + gr() * 0.3);
    }
    for (let i = 0; i < 170; i++) {        // treeline bases / cub ground edge
      const x = -5.2 + gr() * 10.4, z = -3.1 - gr() * 2.6;
      if (Math.abs(x) < 1.5 && z > -3.6) continue;
      addTuft(x, z, 0.7 + gr() * 0.6, 0.42);
    }
    for (let i = 0; i < 140; i++) {        // foreground fringe, sparse+low
      const z = 1.35 + Math.pow(gr(), 1.5) * 1.2;
      const x = -2.5 + gr() * 5.4;
      // Keep the near-centre bottom mostly clear ground: tufts that
      // land close and central are the ones that read as a grass wall.
      if (z > 2.0 && Math.abs(x) < 0.85 && gr() < 0.78) continue;
      const s = mix(0.58, 0.27, ease(1.35, 2.55, z)) * (0.55 + gr() * 0.45);
      addTuft(x, z, s, 0.04);
    }
    const tintC = new THREE.Color();
    tuftMats.forEach((mat, kind) => {
      const spots = tuftSpots[kind];
      const tufts = new THREE.InstancedMesh(tuftGeo, mat, spots.length * 2);
      spots.forEach(([x, z, s], i) => {
        for (let k = 0; k < 2; k++) {
          dummy.position.set(x, ground(x, z) - 0.02, z);
          dummy.rotation.set(0, gr() * Math.PI + k * Math.PI / 2, 0);
          dummy.scale.set(s * (0.85 + gr() * 0.4), s, s);
          dummy.updateMatrix();
          tufts.setMatrixAt(i * 2 + k, dummy.matrix);
          tintC.setHSL(0.27 + gr() * 0.055, 0.55 + gr() * 0.2,
                       0.4 + gr() * 0.24);
          tufts.setColorAt(i * 2 + k, tintC);
        }
      });
      tufts.instanceMatrix.needsUpdate = true;
      if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
      root.add(tufts);
    });

    /* Named foreground corner clumps (worlds.js toggles visibility).
       Set back to z~2.05 and kept low/sparse (tops ~y0.17, five
       cards): a thin bottom-corner fringe below the caption line,
       never over legs, instead of the old near-camera clumps that
       anchored the oversized bottom grass band. */
    const fgLeft = bundle(root, -0.86, ground(-0.86, 2.05) - 0.03, 2.05,
                          'fg-grass-left');
    const fgRight = bundle(root, 1.3, ground(1.3, 2.1) - 0.03, 2.1,
                           'fg-grass-right');
    for (const [g, seed] of [[fgLeft, 1201], [fgRight, 1202]]) {
      const r = random(seed);
      for (let i = 0; i < 5; i++) {
        const kind = r() < 0.22 ? 1 : 0;
        const w = 0.36 + r() * 0.24, h = 0.14 + r() * 0.08;
        const p = panel(tuftMats[kind].map, w, h, g,
                        (r() - 0.5) * 0.4, h * 0.46, (r() - 0.5) * 0.26);
        p.material = new THREE.MeshBasicMaterial({
          map: tuftMats[kind].map, alphaTest: 0.28,
          side: THREE.DoubleSide,
          color: tinted('#eef7e4', r, 0.03, 0.1),
        });
        p.rotation.y = (r() - 0.5) * 0.9;
      }
    }

    function update(t, camera) {
      dome.position.x = camera.position.x * 0.55;
      for (const g of swayers) {
        const ph = g.userData.phase || 0;
        g.rotation.z = (g.userData.lean || 0)
                     + Math.sin(t * 0.9 + ph) * 0.008;
      }
      fgLeft.rotation.z = Math.sin(t * 1.1) * 0.02;
      fgRight.rotation.z = Math.sin(t * 1.1 + 2) * 0.02;
    }
    return { root, update, fgLeft, fgRight };
  }
  return { build, ground };
})();
