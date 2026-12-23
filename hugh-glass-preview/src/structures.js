'use strict';
/* Structures — painted-canvas structure library for Hugh Glass
   (era 1823 frontier only). PAINTED-CANVAS LOCK: every surface is a
   canvas-painted texture (Paint.sheet/artist, CanvasTexture) worn by
   real 3D geometry — cylinders, boxes, lathes, displaced planes —
   so detail lives in the paint, volume lives in the geometry.
   Frame-pure and seeded: update(t, beat) is a pure function of t
   (plus explicit beat fields such as travel/raftX); no clocks, no
   accumulated state, seek-safe in any chunk order.
   API: Structures.build(root, kind, opts) with kind river / fort /
   crawl / alone returns { root, update(t, beat), ...parts }.
   opts.dressingOnly builds only the additive dressing layer (wake
   foam, rapids, snags / wagon, well, hitching post, flag) so a beat
   that already owns its set (beats-c river/fort) can adopt the
   detail without duplicating water, palisade, or cabins.
   Painters and staging helpers are exported for reuse: the raft
   lashing stage table is the single source for the 54.93-57s build
   timing beats-c choreographs Hugh's hands against. */
const Structures = (() => {
  const { clamp, mix, ease, keys, random, sheet, artist, bundle,
          pigment, furStrokes, INK, V } = Paint;
  const TAU = Math.PI * 2;
  const wrapX = (x, range) =>
    ((x + range / 2) % range + range) % range - range / 2;
  const pulse = (t, a, peak, b) =>
    t < peak ? ease(a, peak, t) : 1 - ease(peak, b, t);

  /* ---------- small geometry helpers (painted materials only) ---- */
  function card(map, w, h, parent, x = 0, y = 0, z = 0, shadow = false) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map, side: THREE.DoubleSide, alphaTest: 0.3, fog: true,
      }));
    m.position.set(x, y, z);
    m.castShadow = shadow;
    if (shadow) {
      m.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, map,
        alphaTest: 0.55, side: THREE.DoubleSide,
      });
    }
    parent.add(m);
    return m;
  }
  function phong(map, shininess = 3) {
    return new THREE.MeshPhongMaterial({ map, shininess });
  }
  function box(parent, map, w, h, d, x, y, z, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), phong(map));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function cyl(parent, map, rTop, rBot, len, x, y, z, seg = 12) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, len, seg), phong(map, 4));
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  // Cylinder stretched between two points (rails, braces, rope tails,
  // snag limbs, wagon spokes): the workhorse for lashed frontier kit.
  function strut(parent, map, a, b, r) {
    const d = b.clone().sub(a);
    const len = Math.max(d.length(), 0.001);
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, len, 10), phong(map, 4));
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function ball(parent, map, r, x, y, z, sy = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10),
      phong(map, 5));
    m.position.set(x, y, z);
    m.scale.y = sy;
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function torus(parent, map, radius, tube, x, y, z) {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube, 9, 22), phong(map, 2));
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function glowSprite(parent, color, scale, x, y, z, opacity) {
    const { ctx: c, map } = sheet(128);
    const { oval, radial } = artist(c);
    oval(64, 64, 63, 63, radial(64, 64, 63,
      'rgba(255,255,255,.95)', 'rgba(255,255,255,.4)',
      'rgba(255,255,255,0)'));
    const m = new THREE.Sprite(new THREE.SpriteMaterial({
      map, color, transparent: true, opacity, depthWrite: false,
    }));
    m.position.set(x, y, z);
    m.scale.set(scale, scale, 1);
    m.renderOrder = 6;
    parent.add(m);
    return m;
  }

  /* ================= painted textures =================
     One painter per material family. Seeds are fixed so every render
     chunk paints identical wood, water, and cloth. */
  // Long-grain wood. wet>0 darkens both ends of the v axis (log ends
  // sitting in the river) and adds a green-black waterline stain.
  function woodTexture(seed, tone = 1, wet = 0) {
    const { ctx: c, map } = sheet(256, 512, 256);
    const { path, linear } = artist(c);
    const r = random(seed);
    const rgb = (rr, gg, bb) =>
      `rgb(${(rr * tone) | 0},${(gg * tone) | 0},${(bb * tone) | 0})`;
    const body = path('M0 0 L256 0 L256 512 L0 512 Z',
      linear(0, 0, 256, 0, rgb(84, 52, 26), rgb(150, 104, 58),
             rgb(190, 142, 86), rgb(146, 100, 56), rgb(78, 48, 24)));
    furStrokes(c, body, 0, 0, 256, 512, 1250, seed + 3,
      ['rgba(52,32,14,.5)', 'rgba(238,206,150,.38)'], 96, Math.PI / 2);
    c.lineCap = 'round';
    for (let i = 0; i < 34; i++) {           // grain cracks along length
      const x = 8 + r() * 240, y = r() * 400, l = 50 + r() * 110;
      c.strokeStyle = `rgba(44,26,10,${0.3 + r() * 0.3})`;
      c.lineWidth = 1.4 + r() * 2.2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + (r() - 0.5) * 9, y + l * 0.5, x, y + l);
      c.stroke();
    }
    for (let i = 0; i < 6; i++) {            // knots with ring halo
      const x = 26 + r() * 204, y = 30 + r() * 452;
      for (let k = 3; k > 0; k--) {
        c.strokeStyle = k % 2 ? 'rgba(74,44,18,.85)'
                               : 'rgba(222,182,120,.8)';
        c.lineWidth = 2.6;
        c.beginPath();
        c.ellipse(x, y, k * 5, k * 7.5, 0.12, 0, TAU);
        c.stroke();
      }
      c.fillStyle = '#4e2f12';
      c.beginPath();
      c.ellipse(x, y, 3.4, 5, 0.12, 0, TAU);
      c.fill();
    }
    if (wet > 0) {
      const grad = linear(0, 0, 0, 512,
        `rgba(24,34,22,${0.62 * wet})`, 'rgba(24,34,22,0)',
        'rgba(24,34,22,0)', `rgba(24,34,22,${0.62 * wet})`);
      c.fillStyle = grad;
      c.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 260; i++) {        // algae flecks at the ends
        const endY = r() < 0.5 ? r() * 92 : 420 + r() * 92;
        c.fillStyle = `rgba(64,110,58,${0.2 + r() * 0.35 * wet})`;
        c.fillRect(r() * 256, endY, 2 + r() * 7, 1.6 + r() * 3);
      }
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  function logEndTexture(seed) {
    const { ctx: c, map } = sheet(256);
    const { oval, radial } = artist(c);
    const r = random(seed);
    oval(128, 128, 126, 126, '#503214', INK, 9);
    oval(128, 128, 110, 110,
      radial(116, 112, 124, '#eccf97', '#dbb473', '#b98a48'));
    for (let k = 9; k > 0; k--) {
      c.strokeStyle = k % 2 ? 'rgba(128,86,42,.78)'
                             : 'rgba(240,214,156,.85)';
      c.lineWidth = 2.6 + r() * 3;
      c.beginPath();
      c.ellipse(128 + (r() - 0.5) * 10, 128 + (r() - 0.5) * 10,
                k * 11.5, k * 11, 0.08, 0, TAU);
      c.stroke();
    }
    for (let i = 0; i < 6; i++) {            // radial seasoning checks
      const a = r() * TAU;
      c.strokeStyle = 'rgba(84,52,20,.72)';
      c.lineWidth = 2.6 + r() * 1.6;
      c.beginPath();
      c.moveTo(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 14);
      c.lineTo(128 + Math.cos(a) * (88 + r() * 20),
               128 + Math.sin(a) * (88 + r() * 20));
      c.stroke();
    }
    oval(128, 128, 8, 8, '#8a5f34', INK, 4);
    return map;
  }
  function ropeTexture(seed = 2707) {
    const { ctx: c, map } = sheet(128, 64, 128);
    const r = random(seed);
    c.fillStyle = '#a8843f';
    c.fillRect(0, 0, 128, 64);
    c.lineCap = 'round';
    for (let i = -4; i < 15; i++) {          // twisted hemp strands
      c.strokeStyle = i % 2 ? '#7d5c24' : '#cfa95e';
      c.lineWidth = 7.5;
      c.beginPath();
      c.moveTo(i * 11, 72);
      c.lineTo(i * 11 + 32, -8);
      c.stroke();
      c.strokeStyle = 'rgba(58,38,12,.55)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(i * 11 + 5, 72);
      c.lineTo(i * 11 + 37, -8);
      c.stroke();
    }
    for (let i = 0; i < 340; i++) {          // fibre fuzz
      c.fillStyle = r() < 0.5 ? 'rgba(60,40,12,.32)'
                              : 'rgba(244,224,172,.32)';
      c.fillRect(r() * 128, r() * 64, 2.2, 1.4);
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 1);
    return map;
  }
  // River surface: deep channel tone, current streaks running with
  // the flow (u axis), sun sparkle. Scrolled by offset, no shader.
  function waterTexture(seed = 2601) {
    const { ctx: c, map } = sheet(512);
    const { oval, linear } = artist(c);
    const r = random(seed);
    c.fillStyle = linear(0, 0, 0, 512,
      '#1b6a8a', '#2a8aa8', '#38a6ba', '#27839f');
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 80; i++) {
      oval(r() * 512, r() * 512, 42 + r() * 118, 11 + r() * 28,
        r() < 0.5 ? 'rgba(14,76,100,.36)' : 'rgba(96,206,210,.2)');
    }
    c.lineCap = 'round';
    for (let i = 0; i < 300; i++) {          // current streak strokes
      const x = r() * 512, y = r() * 512, l = 30 + r() * 104;
      c.strokeStyle = r() < 0.6
        ? `rgba(224,250,250,${0.28 + r() * 0.34})`
        : `rgba(18,86,112,${0.3 + r() * 0.3})`;
      c.lineWidth = 1.3 + r() * 2.8;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + l * 0.5, y + (r() - 0.5) * 8, x + l, y);
      c.stroke();
    }
    for (let i = 0; i < 46; i++) {           // foam fleck clusters
      const x = r() * 512, y = r() * 512;
      for (let k = 0; k < 7; k++) {
        oval(x + (r() - 0.5) * 44, y + (r() - 0.5) * 12,
             2.5 + r() * 5, 1.4 + r() * 2.4,
             `rgba(244,253,253,${0.35 + r() * 0.45})`);
      }
    }
    for (let i = 0; i < 300; i++) {          // sun sparkle
      c.fillStyle = `rgba(255,252,220,${0.22 + r() * 0.55})`;
      c.fillRect(r() * 512, r() * 512, 2 + r() * 7, 1.4);
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(9, 5);
    return map;
  }
  // Foam collar / wake streak card texture (alpha edges).
  function foamTexture(seed = 2611) {
    const { ctx: c, map } = sheet(256, 128, 256);
    const { oval } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 130; i++) {
      const x = 18 + r() * 220, y = 20 + r() * 88;
      const edge = Math.hypot((x - 128) / 118, (y - 64) / 52);
      if (edge > 1) continue;
      oval(x, y, 4 + r() * 13, 2 + r() * 5,
        `rgba(246,253,253,${(1 - edge) * (0.4 + r() * 0.55)})`);
    }
    for (let i = 0; i < 60; i++) {
      oval(30 + r() * 196, 30 + r() * 68, 1.6 + r() * 3.4,
           1 + r() * 2, 'rgba(255,255,255,.9)');
    }
    return map;
  }
  function rockTexture(seed = 31337) {
    const { ctx: c, map } = sheet(384, 256, 384);
    const { oval, linear, path } = artist(c);
    const r = random(seed);
    c.fillStyle = linear(0, 0, 384, 256, '#9aa0a4', '#7d838a', '#5d646c');
    c.fillRect(0, 0, 384, 256);
    for (let i = 0; i < 70; i++) {           // facet tone patches
      const x = r() * 384, y = r() * 256, s = 22 + r() * 66;
      path(`M${x} ${y} L${x + s} ${y + s * 0.3} L${x + s * 0.4} ` +
           `${y + s * 0.8} Z`,
        r() < 0.5 ? 'rgba(52,58,66,.26)' : 'rgba(222,228,234,.24)');
    }
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(48,54,62,.3)'
                              : 'rgba(220,226,232,.3)';
      c.fillRect(r() * 384, r() * 256, 2 + r() * 6, 1 + r() * 3.6);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {           // cracks
      c.strokeStyle = `rgba(44,50,58,${0.4 + r() * 0.3})`;
      c.lineWidth = 1.2 + r() * 1.8;
      let x = r() * 384, y = r() * 180;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (r() - 0.5) * 54;
        y += 14 + r() * 34;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 42; i++) {           // wet moss low on the rock
      oval(r() * 384, 196 + r() * 56, 12 + r() * 30, 5 + r() * 9,
        `rgba(66,128,58,${0.25 + r() * 0.35})`);
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Bank / yard ground: grass or packed dirt by palette.
  function groundTexture(seed, base, patches, flecks, blades) {
    const { ctx: c, map } = sheet(512);
    const { oval } = artist(c);
    const r = random(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 96; i++) {
      oval(r() * 512, r() * 512, 32 + r() * 100, 18 + r() * 56,
           patches[(r() * patches.length) | 0]);
    }
    c.lineCap = 'round';
    if (blades) {
      const greens = ['#357f20', '#4da832', '#63bd3e', '#2a6d1a',
                      '#7fce52', '#57a838'];
      for (let i = 0; i < 2400; i++) {
        const x = r() * 512, y = r() * 512;
        c.strokeStyle = greens[(r() * greens.length) | 0];
        c.lineWidth = 1.3 + r() * 1.8;
        const l = 6 + r() * 13;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + (r() - 0.5) * 6, y - l * 0.6,
                           x + (r() - 0.5) * 11, y - l);
        c.stroke();
      }
    }
    for (let i = 0; i < 1700; i++) {
      c.fillStyle = flecks[(r() * flecks.length) | 0];
      c.beginPath();
      c.ellipse(r() * 512, r() * 512, 1 + r() * 3.6, 0.8 + r() * 2.2,
                r() * 3, 0, TAU);
      c.fill();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // One palisade log skin: weathered vertical grain, grey sun side.
  function palisadeLogTexture(seed) {
    const { ctx: c, map } = sheet(128, 512, 128);
    const { path, linear } = artist(c);
    const r = random(seed);
    const tone = 0.86 + r() * 0.3;
    const body = path('M0 0 L128 0 L128 512 L0 512 Z',
      linear(0, 0, 128, 0,
        `rgb(${(92 * tone) | 0},${(62 * tone) | 0},34)`,
        `rgb(${(156 * tone) | 0},${(112 * tone) | 0},64)`,
        `rgb(${(122 * tone) | 0},${(88 * tone) | 0},52)`,
        `rgb(${(84 * tone) | 0},${(56 * tone) | 0},30)`));
    furStrokes(c, body, 0, 0, 128, 512, 760, seed + 5,
      ['rgba(46,28,10,.48)', 'rgba(232,196,140,.34)'], 84, Math.PI / 2);
    for (let i = 0; i < 22; i++) {           // rain weather streaks
      const x = r() * 128;
      c.strokeStyle = `rgba(70,58,44,${0.14 + r() * 0.24})`;
      c.lineWidth = 2.4 + r() * 5;
      c.beginPath();
      c.moveTo(x, r() * 130);
      c.lineTo(x + (r() - 0.5) * 10, 512);
      c.stroke();
    }
    for (let i = 0; i < 16; i++) {           // moss at the buried foot
      c.fillStyle = `rgba(70,130,56,${0.2 + r() * 0.3})`;
      c.beginPath();
      c.ellipse(r() * 128, 452 + r() * 58, 8 + r() * 18, 5 + r() * 8,
                0, 0, TAU);
      c.fill();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Gate / door planks with battens painted in (geometry adds the
  // diagonal brace and iron hinges on top).
  function plankTexture(seed, planks = 5, vertical = true) {
    const { ctx: c, map } = sheet(384, 640, 384);
    const { path, linear } = artist(c);
    const r = random(seed);
    const pw = 384 / planks;
    for (let i = 0; i < planks; i++) {
      const tone = 0.86 + r() * 0.28;
      const x = i * pw;
      const plank = path(`M${x} 0 L${x + pw} 0 L${x + pw} 640 ` +
                         `L${x} 640 Z`,
        linear(x, 0, x + pw, 0,
          `rgb(${(96 * tone) | 0},${(64 * tone) | 0},34)`,
          `rgb(${(148 * tone) | 0},${(104 * tone) | 0},58)`,
          `rgb(${(92 * tone) | 0},${(60 * tone) | 0},32)`), INK, 6);
      furStrokes(c, plank, x, 0, pw, 640, 420, seed + i * 11,
        ['rgba(46,28,10,.45)', 'rgba(230,190,130,.32)'], 84,
        vertical ? Math.PI / 2 : 0.06);
      for (let k = 0; k < 3; k++) {          // nail heads
        c.fillStyle = '#241608';
        c.beginPath();
        c.arc(x + pw / 2, 70 + k * 250 + r() * 22, 6, 0, TAU);
        c.fill();
      }
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Horizontal cabin logs with pale chinking between courses.
  function cabinWallTexture(seed) {
    const { ctx: c, map } = sheet(640, 512, 640);
    const { path, oval, linear } = artist(c);
    const r = random(seed);
    c.fillStyle = '#c9b489';                 // clay chinking
    c.fillRect(0, 0, 640, 512);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(140,116,76,.4)'
                              : 'rgba(238,222,182,.4)';
      c.fillRect(r() * 640, r() * 512, 2 + r() * 6, 1.6 + r() * 3);
    }
    const rows = 7, rh = 512 / rows;
    for (let i = 0; i < rows; i++) {
      const y = i * rh, tone = 0.88 + r() * 0.24;
      const log = path(
        `M0 ${y + 7} L640 ${y + 7} L640 ${y + rh - 7} L0 ${y + rh - 7} Z`,
        linear(0, y, 0, y + rh,
          `rgb(${(164 * tone) | 0},${(116 * tone) | 0},66)`,
          `rgb(${(126 * tone) | 0},${(86 * tone) | 0},46)`,
          `rgb(${(88 * tone) | 0},${(58 * tone) | 0},30)`), INK, 6);
      furStrokes(c, log, 0, y, 640, rh, 520, seed + i * 17,
        ['rgba(46,28,10,.4)', 'rgba(236,200,142,.3)'], 92, 0.05);
      oval(20 + r() * 600, y + rh / 2, 9, 7, 'rgba(74,44,18,.8)');
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  function shingleTexture(seed) {
    const { ctx: c, map } = sheet(512, 384, 512);
    const { path, linear } = artist(c);
    const r = random(seed);
    c.fillStyle = '#4a3016';
    c.fillRect(0, 0, 512, 384);
    const rows = 6, rh = 384 / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * rh, off = (row % 2) * 36;
      for (let x = -72; x < 512; x += 72) {
        const tone = 0.82 + r() * 0.4;
        const sh = path(
          `M${x + off} ${y} L${x + off + 68} ${y} ` +
          `L${x + off + 64} ${y + rh + 12} L${x + off + 4} ${y + rh + 12} Z`,
          linear(x + off, y, x + off, y + rh,
            `rgb(${(128 * tone) | 0},${(90 * tone) | 0},50)`,
            `rgb(${(92 * tone) | 0},${(62 * tone) | 0},34)`), INK, 5);
        furStrokes(c, sh, x + off, y, 68, rh, 60, seed + row * 31 + x,
          ['rgba(40,24,10,.45)', 'rgba(228,190,130,.3)'], 40,
          Math.PI / 2);
      }
      c.fillStyle = 'rgba(24,14,6,.5)';      // shadow under each course
      c.fillRect(0, y + rh - 3, 512, 7);
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Warm lamplit window: amber panes, muntin cross, curtain edge.
  function windowTexture(seed = 6411) {
    const { ctx: c, map } = sheet(256, 320, 256);
    const { path, oval, linear, rect } = artist(c);
    const r = random(seed);
    rect(6, 6, 244, 308, 10, '#452a10', INK, 10);
    rect(26, 26, 204, 268, 6,
      linear(26, 26, 230, 294, '#ffe2a0', '#f2b95e', '#d98e38'));
    oval(96, 110, 52, 38, 'rgba(255,252,232,.8)');   // lamp bloom
    oval(170, 230, 40, 30, 'rgba(255,214,140,.55)');
    for (let i = 0; i < 130; i++) {          // wavy old glass flecks
      c.fillStyle = `rgba(255,246,210,${0.12 + r() * 0.3})`;
      c.fillRect(30 + r() * 196, 30 + r() * 260, 2 + r() * 8, 1.6);
    }
    path('M26 26 L86 26 Q64 160 84 294 L26 294 Z',
      'rgba(146,64,44,.88)', INK, 6);        // curtain, left
    path('M230 26 L196 26 Q210 150 198 294 L230 294 Z',
      'rgba(146,64,44,.8)', INK, 6);
    c.fillStyle = '#3c2712';                 // muntins
    c.fillRect(120, 26, 16, 268);
    c.fillRect(26, 152, 204, 16);
    rect(6, 6, 244, 308, 10, null, INK, 10);
    return map;
  }
  function barrelTexture(seed) {
    const { ctx: c, map } = sheet(384, 448, 384);
    const { path, linear } = artist(c);
    const r = random(seed);
    const staves = 9, sw = 384 / staves;
    for (let i = 0; i < staves; i++) {
      const tone = 0.86 + r() * 0.28, x = i * sw;
      const stave = path(`M${x} 0 L${x + sw} 0 L${x + sw} 448 ` +
                         `L${x} 448 Z`,
        linear(x, 0, x + sw, 0,
          `rgb(${(104 * tone) | 0},${(70 * tone) | 0},38)`,
          `rgb(${(158 * tone) | 0},${(112 * tone) | 0},62)`,
          `rgb(${(100 * tone) | 0},${(66 * tone) | 0},36)`), INK, 5);
      furStrokes(c, stave, x, 0, sw, 448, 300, seed + i * 7,
        ['rgba(46,28,10,.45)', 'rgba(234,196,138,.32)'], 76,
        Math.PI / 2);
    }
    for (const y of [52, 208, 372]) {        // iron hoops + rivets
      path(`M0 ${y} L384 ${y} L384 ${y + 34} L0 ${y + 34} Z`,
        linear(0, y, 0, y + 34, '#454b52', '#262b30'), INK, 6);
      for (let x = 26; x < 384; x += 54) {
        c.fillStyle = '#9aa1a8';
        c.beginPath();
        c.arc(x, y + 17, 5.5, 0, TAU);
        c.fill();
      }
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  function crateTexture(seed) {
    const { ctx: c, map } = sheet(384);
    const { path, line, linear } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 4; i++) {
      const y = i * 96, tone = 0.9 + r() * 0.2;
      const plank = path(`M6 ${y + 6} L378 ${y + 6} L378 ${y + 90} ` +
                         `L6 ${y + 90} Z`,
        linear(6, y, 6, y + 96,
          `rgb(${(162 * tone) | 0},${(116 * tone) | 0},64)`,
          `rgb(${(120 * tone) | 0},${(82 * tone) | 0},44)`), INK, 8);
      furStrokes(c, plank, 6, y, 372, 96, 280, seed + i * 13,
        ['rgba(46,28,10,.4)', 'rgba(234,196,138,.3)'], 82, 0.05);
    }
    for (const x of [6, 318]) {
      path(`M${x} 4 L${x + 60} 4 L${x + 60} 380 L${x} 380 Z`,
        linear(x, 0, x + 60, 0, '#7d5026', '#54330f'), INK, 8);
    }
    line('M66 356 L318 28', '#6e4520', 36);
    line('M66 356 L318 28', 'rgba(29,24,37,.65)', 5);
    for (const [x, y] of [[36, 36], [348, 36], [36, 348], [348, 348]]) {
      c.fillStyle = '#241608';
      c.beginPath();
      c.arc(x, y, 8, 0, TAU);
      c.fill();
    }
    return map;
  }
  // Plain frontier pennant cloth (no emblem, no text): faded red
  // wool, stitched hem, sun-bleached streaks. Geometry waves it.
  function flagTexture(seed = 6861) {
    const { ctx: c, map } = sheet(512, 192, 512);
    const { path, line, linear } = artist(c);
    const cloth = path('M4 8 L508 52 Q430 96 508 140 L4 184 Z',
      linear(4, 8, 4, 184, '#c2543a', '#9c3a26', '#7c2c1c'), INK, 9);
    pigment(c, cloth, 4, 8, 504, 176, 2400, seed,
      'rgba(46,12,6,.26)', 'rgba(255,206,168,.18)');
    const r = random(seed + 4);
    for (let i = 0; i < 26; i++) {           // bleach streaks
      const x = 30 + r() * 440;
      c.strokeStyle = `rgba(255,220,190,${0.1 + r() * 0.2})`;
      c.lineWidth = 3 + r() * 8;
      c.beginPath();
      c.moveTo(x, 16 + r() * 40);
      c.lineTo(x + 60 + r() * 90, 60 + r() * 80);
      c.stroke();
    }
    c.setLineDash([13, 9]);                  // stitched hem
    line('M22 30 L470 64 M22 162 L470 128', 'rgba(255,226,190,.75)', 5);
    c.setLineDash([]);
    return map;
  }
  function ironTexture(seed = 6901) {
    const { ctx: c, map } = sheet(256, 128, 256);
    const { linear } = artist(c);
    const r = random(seed);
    c.fillStyle = linear(0, 0, 0, 128, '#4c5258', '#2e3338', '#1e2226');
    c.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < 0.6 ? 'rgba(16,18,20,.4)'
                              : 'rgba(178,188,196,.34)';
      c.fillRect(r() * 256, r() * 128, 1.6 + r() * 4, 1.2 + r() * 2);
    }
    for (let i = 0; i < 46; i++) {           // rust bloom
      c.fillStyle = `rgba(150,84,40,${0.16 + r() * 0.3})`;
      c.beginPath();
      c.ellipse(r() * 256, r() * 128, 3 + r() * 11, 2 + r() * 6,
                r() * 3, 0, TAU);
      c.fill();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  function clothTexture(seed, base, dark, light) {
    const { ctx: c, map } = sheet(256);
    const { path } = artist(c);
    const r = random(seed);
    const body = path('M0 0 L256 0 L256 256 L0 256 Z', base);
    pigment(c, body, 0, 0, 256, 256, 3200, seed + 2,
      dark, light);
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {           // weave + frayed threads
      const y = r() * 256;
      c.strokeStyle = r() < 0.5 ? dark : light;
      c.lineWidth = 1.2 + r() * 1.6;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(256, y + (r() - 0.5) * 12);
      c.stroke();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Berry bush card: layered leaf masses, ripe chokecherries.
  function berryTexture(seed = 4411) {
    const { ctx: c, map } = sheet(512, 448, 512);
    const { oval, radial } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 34; i++) {
      const x = 62 + r() * 388, y = 92 + r() * 272;
      const rad = 38 + r() * 62;
      oval(x, y, rad, rad * 0.74,
        radial(x - rad * 0.3, y - rad * 0.34, rad * 1.5,
          '#5da244', '#35702a', '#1e4c1d'));
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['rgba(150,226,118,.5)', 'rgba(18,58,20,.5)',
                     'rgba(96,186,76,.55)'][(r() * 3) | 0];
      c.beginPath();
      c.ellipse(36 + r() * 440, 56 + r() * 340, 3 + r() * 7,
                2 + r() * 4, r() * 3, 0, TAU);
      c.fill();
    }
    for (let i = 0; i < 26; i++) {           // berry clusters on stems
      const x = 70 + r() * 372, y = 110 + r() * 250;
      c.strokeStyle = '#4e3418';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x, y - 26);
      c.lineTo(x, y);
      c.stroke();
      for (let k = 0; k < 6; k++) {
        const bx = x + (r() - 0.5) * 30, by = y + r() * 30;
        oval(bx, by, 7.5, 7.5,
          radial(bx - 2.5, by - 2.5, 11, '#e85a6a', '#a81e30', '#6e1220'),
          INK, 2.4);
        oval(bx - 2.4, by - 2.6, 2, 2, 'rgba(255,240,240,.9)');
      }
    }
    oval(256, 424, 210, 30, 'rgba(12,46,18,.5)');
    return map;
  }
  // Picked-over wolf carcass card: hide, exposed ribs, dark meat.
  function carcassTexture(seed = 4421) {
    const { ctx: c, map } = sheet(640, 384, 640);
    const { path, oval, line, linear } = artist(c);
    const r = random(seed);
    const hide = path(
      'M52 300 Q60 190 190 158 Q330 118 470 150 Q580 176 596 262 ' +
      'Q600 318 520 330 L120 332 Q56 330 52 300 Z',
      linear(52, 130, 596, 340, '#8a7a68', '#6e5c4a', '#4c3e30'),
      INK, 10);
    furStrokes(c, hide, 52, 130, 544, 204, 1500, seed + 3,
      ['rgba(40,32,24,.5)', 'rgba(216,200,176,.4)'], 52, 0.5);
    const meat = path(
      'M210 300 Q224 200 330 182 Q440 168 478 238 Q492 300 420 312 ' +
      'L262 314 Q214 312 210 300 Z',
      linear(210, 180, 478, 314, '#8e3a34', '#6e2826', '#4c1a1c'),
      INK, 8);
    pigment(c, meat, 210, 180, 268, 132, 1600, seed + 6,
      'rgba(40,10,10,.3)', 'rgba(240,170,150,.22)');
    for (let i = 0; i < 7; i++) {            // exposed rib arcs
      const x = 252 + i * 34;
      c.strokeStyle = '#e8dcc2';
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(x, 306);
      c.quadraticCurveTo(x + 26, 218, x + 6, 188);
      c.stroke();
      c.strokeStyle = 'rgba(120,100,74,.8)';
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(x + 6, 306);
      c.quadraticCurveTo(x + 32, 220, x + 12, 190);
      c.stroke();
    }
    path('M84 318 Q40 300 26 252 L64 240 Q84 282 116 300 Z',
      '#6e5c4a', INK, 8);                    // hind leg, paw up
    oval(44, 244, 22, 16, '#54463a', INK, 7);
    path('M540 316 Q596 300 618 256 L582 242 Q562 286 522 300 Z',
      '#6e5c4a', INK, 8);
    oval(602, 250, 21, 15, '#54463a', INK, 7);
    line('M120 336 L540 336', 'rgba(30,22,16,.55)', 12);
    for (let i = 0; i < 30; i++) {           // scattered tufts of fur
      oval(60 + r() * 520, 322 + r() * 34, 8 + r() * 18, 4 + r() * 7,
        'rgba(110,92,74,.7)');
    }
    return map;
  }
  // Bone skin for crawl-route remains (ribs, leg bones, skull).
  function boneTexture(seed = 4431) {
    const { ctx: c, map } = sheet(256, 128, 256);
    const { linear } = artist(c);
    const r = random(seed);
    c.fillStyle = linear(0, 0, 0, 128, '#f0e6cc', '#dcc9a2', '#bfa87e');
    c.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(140,116,78,.3)'
                              : 'rgba(255,250,236,.4)';
      c.fillRect(r() * 256, r() * 128, 2 + r() * 6, 1.4 + r() * 3);
    }
    for (let i = 0; i < 18; i++) {
      c.strokeStyle = `rgba(120,96,60,${0.3 + r() * 0.3})`;
      c.lineWidth = 1.4 + r() * 1.6;
      const x = r() * 220, y = r() * 128;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 18 + r() * 40, y + (r() - 0.5) * 16);
      c.stroke();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Distant mountain ridge card: layered blue ranges, snow flecks,
  // pine-dark foothill band. Alpha above the ridge line.
  function mountainTexture(seed, near) {
    const { ctx: c, map } = sheet(1536, 512, 1536);
    const { path, linear } = artist(c);
    const r = random(seed);
    const peaks = [];
    let d = 'M0 512 L0 330';
    for (let x = 0; x <= 1536; x += 96) {
      const peak = 90 + Math.abs(Math.sin(x * 0.004 + seed)) * 190
        + r() * 60;
      peaks.push([x + 48, peak]);
      d += ` L${x + 48} ${peak.toFixed(0)} L${x + 96} ` +
           `${(peak + 90 + r() * 70).toFixed(0)}`;
    }
    d += ' L1536 512 Z';
    const range = path(d, near
      ? linear(0, 80, 0, 512, '#5d7d96', '#3e5c74', '#2c465c')
      : linear(0, 80, 0, 512, '#93aec4', '#6e8fae', '#54748f'), INK, 6);
    pigment(c, range, 0, 80, 1536, 432, 5200, seed + 8,
      'rgba(24,40,56,.24)', 'rgba(226,240,250,.2)');
    for (const [x, y] of peaks) {            // snow caps + gullies
      path(`M${x - 40} ${y + 52} L${x} ${y} L${x + 42} ${y + 54} ` +
           `L${x + 14} ${y + 40} L${x} ${y + 58} L${x - 16} ${y + 38} Z`,
        near ? 'rgba(240,248,252,.92)' : 'rgba(246,250,252,.96)');
      c.strokeStyle = 'rgba(30,48,64,.45)';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x, y + 56);
      c.quadraticCurveTo(x + 18, y + 150, x - 8, y + 240);
      c.stroke();
    }
    let foot = 'M0 512 L0 438';
    for (let x = 0; x <= 1536; x += 48) {
      foot += ` L${x + 24} ${398 + r() * 34} L${x + 48} 446`;
    }
    path(foot + ' L1536 512 Z',
      near ? '#274d3a' : '#3d6a52');
    return map;
  }
  // Far fort silhouette for the alone beat: palisade, tower, cabin
  // roofs and a tiny pennant, all in one hazed painted card.
  function fortSilhouetteTexture(seed = 4441) {
    const { ctx: c, map } = sheet(1024, 448, 1024);
    const { path, line, rect } = artist(c);
    const r = random(seed);
    const wall = '#5d4c3a', dark = '#463828', roof = '#3c2e20';
    for (let x = 60; x < 964; x += 26) {     // palisade points
      const top = 268 + r() * 16;
      path(`M${x} 448 L${x} ${top + 26} L${x + 13} ${top} ` +
           `L${x + 26} ${top + 26} L${x + 26} 448 Z`,
        x % 52 ? wall : dark);
    }
    path('M60 348 L964 348 L964 372 L60 372 Z', dark);   // rail
    path('M150 300 L330 196 L510 300 L470 318 L330 238 L190 318 Z',
      roof);                                  // cabin roof L
    rect(196, 300, 268, 148, 4, wall);
    path('M560 312 L700 226 L840 312 L806 328 L700 262 L594 328 Z',
      roof);                                  // cabin roof R
    rect(600, 312, 200, 136, 4, dark);
    rect(452, 128, 96, 320, 4, wall);         // watchtower shaft
    path('M428 142 L500 52 L572 142 L536 158 L500 104 L464 158 Z', roof);
    rect(474, 158, 52, 62, 4, '#2c2116');     // lookout opening
    line('M500 52 L500 8', dark, 7);          // flag pole + pennant
    path('M500 10 L566 24 L500 40 Z', '#9c3a26');
    for (const [x, y] of [[262, 352], [648, 360], [380, 366]]) {
      rect(x, y, 34, 42, 3, '#f2b95e');       // lamplit windows
    }
    for (let i = 0; i < 1600; i++) {          // haze grain
      c.fillStyle = `rgba(214,228,238,${0.05 + r() * 0.12})`;
      c.fillRect(r() * 1024, r() * 448, 3 + r() * 12, 2 + r() * 5);
    }
    return map;
  }
  // Dead snag card: bleached trunk, bare limbs, woodpecker holes.
  function snagTexture(seed = 4451) {
    const { ctx: c, map } = sheet(512, 1024, 512);
    const { path, oval, linear } = artist(c);
    const r = random(seed);
    const trunk = path(
      'M232 1024 L244 300 Q248 160 262 60 L282 66 Q272 220 276 420 ' +
      'L288 1024 Z',
      linear(232, 0, 288, 0, '#8d8474', '#c9bfa8', '#7a7060'), INK, 8);
    furStrokes(c, trunk, 232, 60, 56, 964, 520, seed + 3,
      ['rgba(70,60,46,.5)', 'rgba(244,238,222,.42)'], 76, Math.PI / 2);
    for (let i = 0; i < 9; i++) {            // bare limbs
      const y = 150 + i * 88 + r() * 40, side = i % 2 ? 1 : -1;
      const len = 90 + r() * 130;
      const limb = path(
        `M258 ${y} Q${258 + side * len * 0.6} ${y - 34} ` +
        `${258 + side * len} ${y - 78 - r() * 40} ` +
        `L${258 + side * (len - 14)} ${y - 60} ` +
        `Q${258 + side * len * 0.5} ${y - 6} 262 ${y + 22} Z`,
        linear(258, y, 258 + side * len, y, '#a89c86', '#7a7060'),
        INK, 6);
      furStrokes(c, limb, Math.min(258, 258 + side * len), y - 110,
        len, 130, 90, seed + i * 7,
        ['rgba(70,60,46,.45)', 'rgba(244,238,222,.36)'], 40, 0.7);
    }
    for (let i = 0; i < 6; i++) {            // woodpecker holes
      oval(248 + r() * 26, 220 + r() * 620, 7, 10, '#3a3226', INK, 3.4);
    }
    path('M196 1024 Q232 962 258 956 L262 1024 Z', '#7a7060', INK, 6);
    path('M322 1024 Q292 966 268 958 L266 1024 Z', '#847a68', INK, 6);
    return map;
  }

  /* ================= staging helpers =================
     The 54.93-57s raft build, as data-free pure functions. beats-c
     choreographs Hugh's hands against these same marks, so rope,
     logs, wraps, and hands can never drift apart. */
  const LOG_N = 6, LOG_W = 0.25, RAFT_D = 1.52;
  const logBindT = i => 55.82 + i * 0.11;    // log i hauled into slot
  const wrapBindT = (i, front) =>
    56.52 + i * 0.05 + (front ? 0.03 : 0);   // lashing wrap i appears
  function lashingStage(t) {
    const haul = ease(55.78, 55.9, t) * (1 - ease(56.42, 56.55, t));
    const layPoles = ease(56.42, 56.68, t);
    const lash = ease(56.5, 56.6, t) * (1 - ease(56.88, 57.02, t));
    let activeLog = 0;
    for (let i = 0; i < LOG_N; i++) if (t >= logBindT(i)) activeLog = i;
    let activeWrap = 0;
    for (let i = 0; i < LOG_N; i++) {
      if (t >= 56.55 + i * 0.05) activeWrap = i;
    }
    return {
      // Rope is in Hugh's hands from the first haul to the last
      // lashing pull; it fades only as he lets go to stand (57s).
      ropeOpacity: ease(55.78, 55.9, t) * (1 - ease(56.88, 57.02, t)),
      buildAmt: ease(55.78, 55.9, t) * (1 - ease(56.88, 57.02, t)),
      haul, layPoles, lash, activeLog, activeWrap,
      taut: pulse(t, 56.62, 56.85, 57.05),
      logProgress: i => ease(logBindT(i), logBindT(i) + 0.36, t),
      wrapProgress: (i, front) =>
        ease(wrapBindT(i, front), wrapBindT(i, front) + 0.18, t),
    };
  }
  // Buoyancy: deck bob/roll/pitch once afloat. beats-c adds bob to
  // Hugh's feet/seat, so contact against the log tops stays exact.
  function raftMotion(t, afloat) {
    return {
      bob: afloat * Math.sin(t * 2.1) * 0.014,
      roll: afloat * Math.sin(t * 1.7 + 0.6) * 0.022,
      pitch: afloat * Math.sin(t * 1.35) * 0.018,
      yaw: afloat * Math.sin(t * 0.9 + 1.4) * 0.012,
    };
  }
  // Suggested hand targets (world xy) for the lashing work, sign-
  // clamped around hx the way Cast requires (left x<0<right x rel).
  // beats-c refines these with its own tug/circle detail.
  function lashingHands(t, hx, raftX) {
    const stage = lashingStage(t);
    const targetX = t < 56.5
      ? raftX - 0.625 + stage.activeLog * LOG_W
      : raftX - 0.625 + stage.activeWrap * LOG_W;
    const dist = Math.hypot(targetX - hx, 0.2);
    const lift = mix(0.12, 0.36, clamp(dist / 0.95));
    const right = [hx + Math.max(0.09, (targetX - hx) * 0.48 + 0.1),
                   Math.max(0.085, lift)];
    const left = [hx - Math.max(0.05, (hx - targetX) * 0.2 + 0.16),
                  Math.max(0.085, lift + 0.08)];
    return { target: [targetX, 0.1], right, left, stage };
  }
  // Two-segment hauling rope: target -> right hand -> left hand.
  // Lay it through the exact hand points so grip contact is exact.
  function makePullRope(parent) {
    const ropeMap = ropeTexture(2713);
    const segs = [0, 1].map(() => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.017, 1, 8),
        new THREE.MeshPhongMaterial({
          map: ropeMap, shininess: 2, transparent: true, opacity: 0,
        }));
      m.renderOrder = 1.8;
      m.visible = false;
      parent.add(m);
      return m;
    });
    function lay(seg, a, b, opacity) {
      const d = b.clone().sub(a);
      const len = Math.max(d.length(), 0.001);
      seg.visible = opacity > 0.02;
      seg.material.opacity = opacity;
      seg.position.copy(a).addScaledVector(d, 0.5);
      seg.scale.set(1, len, 1);
      seg.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    }
    return {
      segs,
      update(target, right, left, opacity) {
        lay(segs[0], target, right, opacity);
        lay(segs[1], right, left, opacity);
      },
      hide() { for (const s of segs) s.visible = false; },
    };
  }
  // Pennant wave rotations (beats-c fort) — cloth geometry below
  // does the richer per-vertex version of the same breeze.
  function flagWave(t) {
    return {
      yaw: Math.sin(t * 2.2) * 0.28,
      roll: Math.sin(t * 3.1) * 0.05,
      gust: 0.72 + 0.28 * Math.sin(t * 0.83 + 1.2),
    };
  }

  /* ================= raft =================
     Six lashed logs (real cylinders, painted wet/dry skins, ringed
     end caps), two cross poles, rope wraps with knots and tails.
     update(t) runs the whole 54.93-57s build: driftwood slides into
     slots, poles are laid on, wraps appear progressively — then
     buoyancy takes over once afloat. Deck top is y=0 local. */
  function buildRaft(parent, opts = {}) {
    const root = bundle(parent, opts.x || 0, 0, opts.z || 0, 'raft');
    const ropeMap = ropeTexture(2707);
    const endMap = logEndTexture(5051);
    const logs = [];
    const scatterStart = [
      [-1.15, 0.02, -0.7, 0.38], [-0.85, 0.05, -0.18, -0.28],
      [-0.45, 0.02, -0.85, 0.2], [0.05, 0.04, -0.3, -0.4],
      [0.45, 0.08, -0.75, 0.1], [0.8, 0.09, -0.25, 0.28],
    ];
    for (let i = 0; i < LOG_N; i++) {
      const g = bundle(root, 0, 0, 0, `raft-log-${i}`);
      const skin = woodTexture(5001 + i * 37, 0.92 + i * 0.03, 0.85);
      const side = phong(skin, 6);
      const cap = phong(endMap, 3);
      const geo = new THREE.CylinderGeometry(
        LOG_W / 2, LOG_W / 2 * 0.94, RAFT_D, 16);
      const log = new THREE.Mesh(geo, [side, cap, cap]);
      log.rotation.x = Math.PI / 2;
      log.position.y = -LOG_W / 2 + 0.005;
      log.castShadow = true;
      log.receiveShadow = true;
      g.add(log);
      // Bark stub / broken branch nub so no two logs read identical.
      const nub = cyl(g, skin, 0.02, 0.032, 0.12,
                      (i % 2 ? 1 : -1) * 0.07, 0.01,
                      -0.42 + (i % 3) * 0.34, 8);
      nub.rotation.z = (i % 2 ? -1 : 1) * 0.7;
      logs.push({ g, slotX: -0.625 + i * LOG_W, start: scatterStart[i] });
    }
    const crossPoles = [], lashings = [];
    const poleMap = woodTexture(5101, 0.95, 0.25);
    for (const z of [-0.52, 0.52]) {
      const pole = cyl(root, poleMap, 0.042, 0.046, 1.66, 0, 0.038, z, 12);
      pole.rotation.z = Math.PI / 2;
      crossPoles.push({ pole, z });
      for (let i = 0; i < LOG_N; i++) {
        const wrapG = bundle(root, -0.625 + i * LOG_W, 0.005, z,
                             `lashing-${i}-${z > 0 ? 'f' : 'b'}`);
        for (let k = 0; k < 3; k++) {        // three rope turns
          const turn = torus(wrapG, ropeMap, 0.066, 0.017,
                             (k - 1) * 0.034, 0, 0);
          turn.rotation.y = Math.PI / 2;
          turn.scale.y = 1.32;               // hug log + pole together
        }
        const knot = ball(wrapG, ropeMap, 0.034, 0.02, 0.085, 0.03, 0.8);
        knot.scale.x = 1.35;
        strut(wrapG, ropeMap, V(0.03, 0.08, 0.04),
              V(0.13, 0.015, 0.11), 0.013);  // loose rope tail
        lashings.push({ g: wrapG, i, front: z > 0, z,
                        slotX: -0.625 + i * LOG_W });
      }
    }
    // Spare rope coil + a lashed bundle of kindling on the deck.
    const coil = torus(root, ropeMap, 0.13, 0.04, -0.52, 0.035, -0.62);
    coil.rotation.x = Math.PI / 2;
    const coil2 = torus(root, ropeMap, 0.09, 0.034, -0.52, 0.085, -0.62);
    coil2.rotation.x = Math.PI / 2;
    function update(t, beat = {}) {
      const stage = lashingStage(t);
      const afloat = beat.afloat !== undefined
        ? beat.afloat : ease(57.3, 58.45, t);
      const motion = raftMotion(t, afloat);
      root.position.y = motion.bob;
      root.rotation.z = motion.roll;
      root.rotation.x = motion.pitch;
      root.rotation.y = motion.yaw;
      for (let i = 0; i < LOG_N; i++) {
        const u = stage.logProgress(i);
        const [sx, sy, sz, srot] = logs[i].start;
        logs[i].g.position.set(
          mix(sx, logs[i].slotX, u),
          mix(sy, 0, u) + Math.sin(u * Math.PI) * 0.04,
          mix(sz, 0, u));
        logs[i].g.rotation.y = srot * (1 - u);
      }
      for (const { pole, z } of crossPoles) {
        const u = stage.layPoles;
        pole.visible = u > 0.02;
        pole.position.set(-(1 - u) * 0.45, 0.038 + (1 - u) * 0.2, z);
        pole.rotation.z = Math.PI / 2 + (1 - u) * 0.3;
      }
      for (const l of lashings) {
        const u = stage.wrapProgress(l.i, l.front);
        l.g.visible = u > 0.02;
        l.g.scale.setScalar(Math.max(u, 0.001));
        l.g.position.set(l.slotX - (1 - u) * 0.14, 0.005, l.z);
      }
      coil.visible = coil2.visible = stage.layPoles > 0.5;
      return { stage, motion, afloat };
    }
    update(54.93);
    return { root, logs, crossPoles, lashings, update, deckY: 0 };
  }

  /* ================= river =================
     Painted water plane scrolled by flow offset, rapids rocks with
     foam collars, displaced banks, dead snags, wake foam that
     trails the raft. dressingOnly skips water/banks (beats-c owns
     them) and keeps rapids/snags/wake at the frame edges. */
  function buildRiver(parent, opts = {}) {
    const root = bundle(parent, 0, 0, 0, 'structures-river');
    const sr = random(4801);
    const rockMap = rockTexture(4701);
    const foamMap = foamTexture(2611);
    let waterMap = null;
    if (!opts.dressingOnly) {
      waterMap = waterTexture(2601);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(64, 30),
        new THREE.MeshPhongMaterial({
          map: waterMap, shininess: 70, specular: 0x9fd8e8,
        }));
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, -0.17, 1.5);
      water.receiveShadow = true;
      root.add(water);
      const bankMap = groundTexture(4101, '#3f8f2a',
        ['rgba(38,110,28,.22)', 'rgba(96,178,58,.2)',
         'rgba(52,132,36,.22)', 'rgba(112,96,44,.14)'],
        ['rgba(96,72,36,.3)', 'rgba(210,190,120,.22)'], true);
      bankMap.repeat.set(16, 5);
      const bankH = (x, z) =>
        -0.2 + 1.25 * ease(-1.7, -5.2, z) +
        0.14 * Math.sin(x * 0.5 + 1.2) * ease(-2.4, -6, z) +
        0.3 * ease(-7, -13, z);
      const geo = new THREE.PlaneGeometry(64, 13, 96, 36);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = [];
      const col = new THREE.Color();
      const far = new THREE.Color('#b9d9a8');
      const sand = new THREE.Color('#c9b489');
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i) - 8.2;
        pos.setXYZ(i, x, bankH(x, z), z);
        col.set('#ffffff').lerp(far, clamp(Math.hypot(x, z + 2) / 26));
        if (z > -2.6) col.lerp(sand, ease(-1.7, -2.6, z) * 0.55);
        colors.push(col.r, col.g, col.b);
      }
      geo.setAttribute('color',
        new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const bank = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
        map: bankMap, shininess: 0, vertexColors: true,
      }));
      bank.receiveShadow = true;
      root.add(bank);
    }
    // Rapids rocks: faceted geometry in the current, foam collar
    // card at the waterline, satellite stones against each boulder.
    const rapids = [];
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshPhongMaterial({
      map: rockMap, flatShading: true, shininess: 6,
    });
    const rockSpots = [
      [-3.1, -1.55, 0.34], [3.3, -1.7, 0.4], [-4.6, -0.9, 0.28],
      [4.8, -1.0, 0.3], [-2.5, 2.5, 0.26], [2.7, 2.65, 0.3],
      [-5.8, -2.0, 0.46], [6.1, -2.15, 0.5],
    ];
    const spots = opts.dressingOnly
      ? rockSpots.filter(([, z]) => z < 0) : rockSpots;
    for (const [x, z, s] of spots) {
      const g = bundle(root, x, -0.17, z, 'rapids-rock');
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.y = s * 0.52;
      rock.rotation.set(sr() * 0.7, sr() * 3, sr() * 0.5);
      rock.scale.set(s * (0.95 + sr() * 0.4), s * 0.78, s * 0.9);
      rock.castShadow = true;
      rock.receiveShadow = true;
      g.add(rock);
      for (let k = 0; k < 3; k++) {
        const sat = new THREE.Mesh(rockGeo, rockMat);
        const ss = s * (0.3 + sr() * 0.3);
        sat.position.set((sr() - 0.5) * s * 2.6, ss * 0.4,
                         (sr() - 0.5) * s * 1.8);
        sat.rotation.set(sr(), sr() * 3, sr());
        sat.scale.set(ss, ss * 0.7, ss * 0.85);
        sat.castShadow = true;
        g.add(sat);
      }
      const collar = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5),
        new THREE.MeshBasicMaterial({
          map: foamMap, transparent: true, depthWrite: false,
          opacity: 0.75, fog: true,
        }));
      collar.rotation.x = -Math.PI / 2;
      collar.position.y = 0.012;
      collar.scale.set(s * 4.4, s * 3.4, 1);
      collar.renderOrder = -1;
      g.add(collar);
      rapids.push({ g, collar, baseX: x, z, phase: sr() * TAU,
                    collarW: s * 4.4 });
    }
    // Dead snags leaning over the far bank + one drowned snag whose
    // limbs break the surface mid-channel (edge of frame only).
    const snagMap = snagTexture(4451);
    const snags = [];
    for (const [x, z, h, lean] of [[-3.6, -2.5, 1.7, 0.1],
                                   [3.9, -2.7, 1.9, -0.08],
                                   [-5.4, -3.1, 2.2, 0.05]]) {
      const s = card(snagMap, h * 0.5, h, root, x, h / 2 - 0.25, z, true);
      s.rotation.z = lean;
      snags.push({ m: s, baseX: x, lean, phase: sr() * TAU });
    }
    const drowned = bundle(root, -3.4, -0.17, 0.9, 'drowned-snag');
    drowned.visible = !opts.dressingOnly;
    const snagWood = woodTexture(4461, 1.18, 0.9);
    strut(drowned, snagWood, V(0, -0.1, 0), V(0.34, 0.52, 0.06), 0.045);
    strut(drowned, snagWood, V(0.16, 0.2, 0.03), V(0.52, 0.42, -0.1), 0.028);
    strut(drowned, snagWood, V(0.24, 0.34, 0.04), V(0.1, 0.66, 0.14), 0.022);
    // Wake foam: bow collars + V-wake streaks trailing downstream
    // (-x, opposite the travel the world slides past). Pure t drift.
    const wake = [];
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.42),
        new THREE.MeshBasicMaterial({
          map: foamMap, transparent: true, depthWrite: false,
          opacity: 0, fog: true,
        }));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = -1;
      root.add(m);
      wake.push({ m, lane: (i % 2 ? 1 : -1), rank: (i / 2) | 0,
                  phase: sr() * TAU, size: 0.5 + sr() * 0.55 });
    }
    const bowFoam = [-1, 1].map(side => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.5),
        new THREE.MeshBasicMaterial({
          map: foamMap, transparent: true, depthWrite: false,
          opacity: 0, fog: true,
        }));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = -1;
      root.add(m);
      return { m, side };
    });
    function update(t, beat = {}) {
      const travel = beat.travel || 0;
      const flow = travel + Math.max(0, t - 54.93) * 0.55;
      if (waterMap) waterMap.offset.x = -flow * 0.045;
      for (const r of rapids) {
        r.g.position.x = wrapX(r.baseX - travel * 0.96, 15);
        const churn = 0.62 + 0.26 * Math.sin(t * 3.1 + r.phase);
        r.collar.material.opacity = churn;
        const spread = 1 + 0.08 * Math.sin(t * 2.3 + r.phase * 1.7);
        r.collar.scale.x = r.collarW * spread;
      }
      for (const s of snags) {
        s.m.position.x = wrapX(s.baseX - travel * 0.9, 14);
        s.m.rotation.z = s.lean + Math.sin(t * 0.8 + s.phase) * 0.006;
      }
      drowned.position.x = wrapX(-3.4 - travel * 1.02, 13);
      const afloat = beat.afloat !== undefined
        ? beat.afloat : ease(57.3, 58.45, t);
      const raftX = beat.raftX !== undefined ? beat.raftX : 0.2;
      const raftZ = beat.raftZ !== undefined ? beat.raftZ : 0.1;
      const bob = raftMotion(t, afloat).bob;
      for (const w of wake) {
        const drift = ((t * 0.55 + w.rank * 0.16) % 1.76);
        const back = 0.55 + drift * 1.55;
        w.m.visible = afloat > 0.03;
        w.m.position.set(raftX - back,
          -0.148 + Math.sin(t * 2.6 + w.phase) * 0.004,
          raftZ + w.lane * (0.34 + drift * 0.42));
        w.m.rotation.z = w.lane * 0.32;
        const fade = 1 - drift / 1.76;
        w.m.scale.set(w.size * (0.7 + drift * 0.8), 1, 1);
        w.m.material.opacity = 0.55 * afloat * fade *
          (0.7 + 0.3 * Math.sin(t * 3.4 + w.phase));
      }
      for (const b of bowFoam) {
        b.m.visible = afloat > 0.03;
        b.m.position.set(raftX + b.side * 0.74, -0.146 + bob * 0.4,
                         raftZ + 0.62);
        b.m.material.opacity = 0.6 * afloat *
          (0.72 + 0.28 * Math.sin(t * 3.8 + b.side * 2));
      }
      return { flow, afloat };
    }
    update(54.93);
    return { root, rapids, snags, wake, bowFoam, update };
  }

  /* ================= fort pieces ================= */
  // Segmented cloth pennant: vertices wave as a pure function of t,
  // amplitude growing toward the fly end, gust envelope on top.
  function buildFlag(parent, x, y, z, scale = 1) {
    const g = bundle(parent, x, y, z, 'flag');
    const poleMap = woodTexture(6851, 0.95, 0);
    cyl(g, poleMap, 0.03, 0.045, 4.4 * scale, 0, -1.88 * scale, 0, 10);
    ball(g, ironTexture(6903), 0.055 * scale, 0, 0.38 * scale, 0);
    const W = 0.98 * scale, H = 0.34 * scale;
    const geo = new THREE.PlaneGeometry(W, H, 18, 6);
    geo.translate(W / 2 + 0.03, 0, 0);
    const base = geo.attributes.position.array.slice();
    const cloth = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: flagTexture(6861), side: THREE.DoubleSide,
      alphaTest: 0.3, fog: true,
    }));
    cloth.castShadow = true;
    cloth.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: cloth.material.map, alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    g.add(cloth);
    function update(t) {
      const wave = flagWave(t);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3], by = base[i * 3 + 1];
        const u = clamp(bx / W);
        const ripple = Math.sin(u * 7.5 - t * 6.4) * 0.075 * u
          + Math.sin(u * 13 - t * 9.1 + by * 4) * 0.028 * u;
        pos.setXYZ(i, bx - u * u * 0.05 * (1 - wave.gust),
          by + Math.sin(u * 4.2 - t * 4.6) * 0.035 * u * wave.gust
             - u * u * 0.07 * (1.15 - wave.gust),
          ripple * wave.gust);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      g.rotation.y = wave.yaw * 0.55;
      return wave;
    }
    update(62.58);
    return { root: g, cloth, update };
  }
  // Barrel: lathed bulge profile wearing stave/hoop paint, lid disc.
  function buildBarrel(parent, x, z, s = 1, ry = 0) {
    const g = bundle(parent, x, 0, z, 'barrel');
    g.rotation.y = ry;
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const v = i / 10;
      pts.push(new THREE.Vector2(
        (0.21 + Math.sin(v * Math.PI) * 0.045) * s, v * 0.68 * s));
    }
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18),
      phong(barrelTexture(6501 + ((x * 37) | 0)), 4));
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    cyl(g, woodTexture(6511, 1.05, 0), 0.2 * s, 0.2 * s,
        0.03 * s, 0, 0.69 * s, 0, 18);
    return g;
  }
  function buildCrate(parent, x, y, z, s = 0.6, ry = 0) {
    const crate = box(parent, crateTexture(6551 + ((x * 53) | 0)),
                      s, s, s, x, y, z, ry);
    return crate;
  }
  // Spoked wheel: iron tyre torus, wooden rim, hub, twelve spokes.
  function buildWheel(parent, x, y, z, r) {
    const g = bundle(parent, x, y, z, 'wagon-wheel');
    const wood = woodTexture(6611, 0.92, 0);
    const tyre = torus(g, ironTexture(6901), r, r * 0.055, 0, 0, 0);
    tyre.scale.z = 0.7;
    torus(g, wood, r * 0.93, r * 0.07, 0, 0, 0);
    const hub = cyl(g, wood, r * 0.17, r * 0.17, r * 0.34, 0, 0, 0, 12);
    hub.rotation.x = Math.PI / 2;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      strut(g, wood, V(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14, 0),
            V(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, 0),
            r * 0.045);
    }
    return g;
  }
  // Freight wagon: plank bed, side rails, canvas-less hoop bows,
  // big rear / small front wheels, tongue resting on a prop stick,
  // barrels and a crate loaded aboard. Parked, era 1823.
  function buildWagon(parent, x, z, ry) {
    const g = bundle(parent, x, 0, z, 'wagon');
    g.rotation.y = ry;
    const bedMap = plankTexture(6621, 6);
    const railMap = woodTexture(6631, 0.9, 0);
    box(g, bedMap, 1.9, 0.09, 0.92, 0, 0.78, 0);
    for (const s of [-1, 1]) {
      box(g, bedMap, 1.9, 0.34, 0.05, 0, 1.0, s * 0.44);
      for (let i = 0; i < 5; i++) {
        cyl(g, railMap, 0.026, 0.026, 0.52,
            -0.85 + i * 0.425, 1.06, s * 0.46, 8);
      }
      strut(g, railMap, V(-0.92, 1.3, s * 0.46), V(0.92, 1.3, s * 0.46),
            0.028);
    }
    for (const hx of [-0.7, 0, 0.7]) {       // bent hoop bows (no canvas)
      const hoop = torus(g, railMap, 0.52, 0.022, hx, 1.18, 0);
      hoop.rotation.y = Math.PI / 2;
      hoop.scale.set(1, 1, 1);
    }
    buildWheel(g, -0.68, 0.52, 0.52, 0.52);
    buildWheel(g, -0.68, 0.52, -0.52, 0.52);
    buildWheel(g, 0.72, 0.36, 0.5, 0.36);
    buildWheel(g, 0.72, 0.36, -0.5, 0.36);
    strut(g, railMap, V(-0.68, 0.52, -0.55), V(-0.68, 0.52, 0.55), 0.045);
    strut(g, railMap, V(0.72, 0.36, -0.53), V(0.72, 0.36, 0.53), 0.04);
    strut(g, railMap, V(0.9, 0.72, 0), V(1.75, 0.34, 0), 0.04);  // tongue
    strut(g, railMap, V(1.68, 0.36, 0), V(1.8, 0.02, 0.08), 0.026);
    const load = bundle(g, -0.35, 0.83, 0, 'wagon-load');
    buildBarrel(load, -0.32, -0.16, 0.82, 0.4);
    buildBarrel(load, 0.24, 0.18, 0.78, 1.2);
    buildCrate(load, 0.62, 0.26, -0.14, 0.52, 0.16);
    const sack = ball(load, clothTexture(6641, '#b39b6e',
      'rgba(96,76,44,.4)', 'rgba(240,224,182,.36)'),
      0.27, -0.62, 0.22, 0.24, 0.82);
    sack.scale.x = 1.18;
    return g;
  }
  // Two-wheel hand cart with handles down, firewood load.
  function buildCart(parent, x, z, ry) {
    const g = bundle(parent, x, 0, z, 'cart');
    g.rotation.y = ry;
    const bedMap = plankTexture(6651, 5);
    const railMap = woodTexture(6661, 0.94, 0);
    const bed = box(g, bedMap, 1.25, 0.07, 0.8, 0, 0.62, 0);
    bed.rotation.z = -0.06;
    for (const s of [-1, 1]) {
      box(g, bedMap, 1.25, 0.26, 0.045, 0, 0.78, s * 0.39);
      strut(g, railMap, V(0.55, 0.62, s * 0.3), V(1.35, 0.16, s * 0.34),
            0.032);
      strut(g, railMap, V(-0.55, 0.6, s * 0.3), V(-0.72, 0.04, s * 0.36),
            0.03);
    }
    buildWheel(g, -0.08, 0.44, 0.46, 0.44);
    buildWheel(g, -0.08, 0.44, -0.46, 0.44);
    strut(g, railMap, V(-0.08, 0.44, -0.48), V(-0.08, 0.44, 0.48), 0.04);
    const logMap = woodTexture(6671, 0.96, 0);
    const endMap = logEndTexture(6673);
    for (let i = 0; i < 7; i++) {
      const lx = -0.42 + (i % 4) * 0.27;
      const ly = 0.78 + ((i / 4) | 0) * 0.2;
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.72, 12),
        [phong(logMap, 3), phong(endMap, 3), phong(endMap, 3)]);
      log.rotation.x = Math.PI / 2;
      log.position.set(lx, ly, 0);
      log.castShadow = true;
      g.add(log);
    }
    return g;
  }
  // Stone-lined well: ring wall, posts, windlass with rope + bucket.
  function buildWell(parent, x, z) {
    const g = bundle(parent, x, 0, z, 'well');
    const stoneMap = rockTexture(6681);
    const woodMap = woodTexture(6691, 0.92, 0);
    const ring = cyl(g, stoneMap, 0.42, 0.48, 0.62, 0, 0.31, 0, 18);
    ring.material = phong(stoneMap, 2);
    const mouth = cyl(g, clothTexture(6693, '#14100c',
      'rgba(0,0,0,.5)', 'rgba(90,110,120,.3)'),
      0.35, 0.35, 0.04, 0, 0.6, 0, 18);
    mouth.castShadow = false;
    for (const s of [-1, 1]) {
      cyl(g, woodMap, 0.045, 0.055, 1.5, s * 0.5, 0.75, 0, 10);
      strut(g, woodMap, V(s * 0.5, 1.44, 0), V(0, 1.72, 0), 0.034);
    }
    const drum = cyl(g, woodMap, 0.07, 0.07, 1.06, 0, 1.34, 0, 12);
    drum.rotation.z = Math.PI / 2;
    const crank = strut(g, ironTexture(6901), V(0.56, 1.34, 0),
                        V(0.56, 1.12, 0.16), 0.02);
    crank.castShadow = true;
    const ropeMap = ropeTexture(2719);
    strut(g, ropeMap, V(0, 1.32, 0), V(0, 0.86, 0), 0.014);
    const bucket = bundle(g, 0, 0.62, 0, 'well-bucket');
    const pail = cyl(bucket, barrelTexture(6695), 0.13, 0.105, 0.24,
                     0, 0.12, 0, 14);
    pail.castShadow = true;
    const bail = torus(bucket, ironTexture(6901), 0.13, 0.012, 0, 0.26, 0);
    bail.scale.y = 1.25;
    const roofMap = shingleTexture(6697);
    for (const s of [-1, 1]) {
      const slab = box(g, roofMap, 1.3, 0.05, 0.62, 0, 1.68, s * 0.26);
      slab.rotation.x = s * 0.62;
    }
    return { root: g, bucket };
  }
  // Hitching rail: two posts, worn top rail, rope loop + saddle
  // blanket draped over it (no horse — the yard is quiet).
  function buildHitchingPost(parent, x, z, ry) {
    const g = bundle(parent, x, 0, z, 'hitching-post');
    g.rotation.y = ry;
    const woodMap = woodTexture(6711, 0.9, 0);
    for (const s of [-1, 1]) {
      cyl(g, woodMap, 0.055, 0.07, 1.12, s * 0.85, 0.56, 0, 10);
      ball(g, woodMap, 0.07, s * 0.85, 1.14, 0, 0.8);
    }
    strut(g, woodMap, V(-0.95, 1.02, 0), V(0.95, 1.02, 0), 0.045);
    strut(g, woodMap, V(-0.85, 0.55, 0), V(0.85, 0.55, 0), 0.032);
    const ropeMap = ropeTexture(2723);
    const loop = torus(g, ropeMap, 0.17, 0.024, 0.42, 0.82, 0.05);
    loop.rotation.x = 0.24;
    strut(g, ropeMap, V(0.42, 0.98, 0.03), V(0.42, 1.04, 0), 0.02);
    const blanketMap = clothTexture(6721, '#8e4a34',
      'rgba(60,26,16,.42)', 'rgba(246,204,160,.34)');
    const drape = box(g, blanketMap, 0.62, 0.05, 0.56, -0.4, 1.05, 0);
    drape.rotation.z = 0.04;
    for (const s of [-1, 1]) {
      const flap = box(g, blanketMap, 0.62, 0.44, 0.035,
                       -0.4, 0.82, s * 0.27);
      flap.rotation.x = s * 0.1;
    }
    return g;
  }
  // Log cabin: box walls in cabin paint, gable roof slabs in
  // shingle, stone chimney with smoke wisp, warm window + glow,
  // plank door on iron hinges, porch step, firewood stack.
  function buildCabin(parent, x, z, w, h, d, variant) {
    const g = bundle(parent, x, 0, z, 'cabin');
    const wallMap = cabinWallTexture(6401 + variant * 50);
    box(g, wallMap, w, h, d, 0, h / 2, 0);
    const roofMap = shingleTexture(6421 + variant * 30);
    const roofH = h * 0.52;
    for (const s of [-1, 1]) {
      const slab = box(g, roofMap, w * 1.14, 0.07, d * 0.72,
                       0, h + roofH / 2, s * d * 0.24);
      slab.rotation.x = s * Math.atan2(roofH, d / 2);
    }
    const gableMap = plankTexture(6431 + variant * 20, 7);
    for (const s of [-1, 1]) {
      const tri = new THREE.Shape();
      tri.moveTo(-d / 2, 0);
      tri.lineTo(d / 2, 0);
      tri.lineTo(0, roofH);
      tri.closePath();
      const gable = new THREE.Mesh(
        new THREE.ExtrudeGeometry(tri, { depth: 0.06, bevelEnabled: false }),
        phong(gableMap, 2));
      gable.rotation.y = Math.PI / 2;
      gable.position.set(s * w / 2 - 0.03, h, 0);
      gable.castShadow = true;
      g.add(gable);
    }
    const chimney = box(g, rockTexture(6441), 0.34, 1.1, 0.34,
                        w * 0.3, h + roofH * 0.72, 0);
    chimney.castShadow = true;
    box(g, rockTexture(6443), 0.44, 0.1, 0.44,
        w * 0.3, h + roofH * 0.72 + 0.58, 0);
    const smoke = glowSprite(g, 0xe8ecec, 0.7,
                             w * 0.3, h + roofH * 0.72 + 0.95, 0, 0.32);
    const doorX = variant ? w * 0.24 : -w * 0.24;
    const door = box(g, plankTexture(6451 + variant * 10, 4),
                     0.62, 1.5, 0.06, doorX, 0.75, d / 2 + 0.02);
    door.castShadow = true;
    for (const hy of [0.35, 1.15]) {         // strap hinges + ring
      box(g, ironTexture(6901), 0.34, 0.07, 0.025,
          doorX - 0.16, hy, d / 2 + 0.06);
    }
    const ring = torus(g, ironTexture(6901), 0.07, 0.014,
                       doorX + 0.2, 0.82, d / 2 + 0.08);
    ring.rotation.x = 0.3;
    box(g, rockTexture(6461), 0.86, 0.12, 0.4, doorX, 0.06, d / 2 + 0.24);
    const winX = variant ? -w * 0.26 : w * 0.26;
    const win = card(windowTexture(6411 + variant), 0.58, 0.72, g,
                     winX, h * 0.58, d / 2 + 0.035);
    win.material.alphaTest = 0.02;
    const glow = glowSprite(g, 0xffc978, 1.15,
                            winX, h * 0.58, d / 2 + 0.22, 0.4);
    const logMap = woodTexture(6471, 0.95, 0);
    const endMap = logEndTexture(6473);
    for (let i = 0; i < 6; i++) {            // firewood against the wall
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.62, 10),
        [phong(logMap, 3), phong(endMap, 3), phong(endMap, 3)]);
      log.rotation.x = Math.PI / 2;
      log.position.set(-w / 2 + 0.24 + (i % 3) * 0.19,
                       0.1 + ((i / 3) | 0) * 0.17, d / 2 + 0.2);
      log.castShadow = true;
      g.add(log);
    }
    return { root: g, smoke, glow, chimneyTop: h + roofH * 0.72 + 0.95,
             chimneyX: w * 0.3 };
  }
  // Watchtower: splayed legs, cross braces, log cabin, lookout
  // opening with warm lamp glow, pyramidal shingle roof, ladder.
  function buildTower(parent, x, z, s = 1) {
    const g = bundle(parent, x, 0, z, 'watchtower');
    g.scale.setScalar(s);
    const woodMap = woodTexture(6351, 0.92, 0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        strut(g, woodMap, V(sx * 0.78, 0, sz * 0.62),
              V(sx * 0.5, 2.1, sz * 0.42), 0.07);
      }
    }
    for (const sz of [-1, 1]) {
      strut(g, woodMap, V(-0.72, 0.5, sz * 0.58), V(0.6, 1.7, sz * 0.46),
            0.04);
      strut(g, woodMap, V(0.72, 0.5, sz * 0.58), V(-0.6, 1.7, sz * 0.46),
            0.04);
      strut(g, woodMap, V(-0.68, 1.05, sz * 0.52), V(0.68, 1.05, sz * 0.52),
            0.038);
    }
    box(g, plankTexture(6361, 6), 1.5, 0.1, 1.24, 0, 2.14, 0);
    box(g, cabinWallTexture(6371), 1.34, 1.05, 1.1, 0, 2.72, 0);
    const look = card(windowTexture(6373), 0.62, 0.66, g, 0, 2.82, 0.57);
    look.material.alphaTest = 0.02;
    const glow = glowSprite(g, 0xffc978, 0.95, 0, 2.82, 0.78, 0.36);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.18, 0.85, 4), phong(shingleTexture(6381), 2));
    roof.position.y = 3.68;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    g.add(roof);
    ball(g, ironTexture(6901), 0.06, 0, 4.16, 0);
    for (let i = 0; i < 7; i++) {            // ladder rungs up the front
      strut(g, woodMap, V(-0.2, 0.3 + i * 0.28, 0.66 - i * 0.03),
            V(0.2, 0.3 + i * 0.28, 0.66 - i * 0.03), 0.024);
    }
    for (const sx of [-1, 1]) {
      strut(g, woodMap, V(sx * 0.2, 0.1, 0.7), V(sx * 0.2, 2.2, 0.5),
            0.03);
    }
    return { root: g, glow };
  }
  // Palisade run: individual pointed logs, varied height/radius/
  // lean/tone, two rails pegged across. Gap left for the gate.
  function buildPalisade(parent, x0, x1, z, gateAt, gateW) {
    const g = bundle(parent, 0, 0, z, 'palisade');
    const r = random(6201 + ((z * 100) | 0));
    const skins = [0, 1, 2].map(k => palisadeLogTexture(6201 + k * 41));
    const endMap = logEndTexture(6211);
    let x = x0;
    while (x < x1) {
      const rad = 0.105 + r() * 0.035;
      const inGate = gateAt !== null &&
        Math.abs(x - gateAt) < gateW / 2 + rad;
      if (!inGate) {
        const h = 2.85 + r() * 0.42;
        const log = new THREE.Mesh(
          new THREE.CylinderGeometry(rad * 0.92, rad, h, 11),
          [phong(skins[(r() * 3) | 0], 3), phong(endMap, 3),
           phong(endMap, 3)]);
        log.position.set(x, h / 2 - 0.06, (r() - 0.5) * 0.05);
        log.rotation.z = (r() - 0.5) * 0.022;
        log.rotation.y = r() * TAU;
        log.castShadow = true;
        log.receiveShadow = true;
        g.add(log);
        const point = new THREE.Mesh(
          new THREE.ConeGeometry(rad * 0.92, 0.3, 11),
          phong(skins[(r() * 3) | 0], 3));
        point.position.set(x, h + 0.08, log.position.z);
        point.rotation.z = log.rotation.z;
        point.castShadow = true;
        g.add(point);
      }
      x += rad * 2 * 0.94;
    }
    const railMap = woodTexture(6221, 0.88, 0);
    for (const ry of [0.85, 2.15]) {
      const spans = gateAt === null
        ? [[x0, x1]]
        : [[x0, gateAt - gateW / 2], [gateAt + gateW / 2, x1]];
      for (const [a, b] of spans) {
        if (b - a < 0.2) continue;
        const rail = cyl(g, railMap, 0.05, 0.05, b - a,
                         (a + b) / 2, ry, 0.16, 10);
        rail.rotation.z = Math.PI / 2;
        for (let px = a + 0.4; px < b; px += 0.85) {
          ball(g, railMap, 0.032, px, ry, 0.22, 0.8);
        }
      }
    }
    return g;
  }
  // Gate: heavy frame posts + lintel, two plank doors on iron strap
  // hinges with diagonal braces and ring handles, swung open.
  function buildGate(parent, x, z) {
    const g = bundle(parent, x, 0, z, 'fort-gate');
    const postMap = woodTexture(6301, 0.9, 0);
    for (const s of [-1, 1]) {
      cyl(g, postMap, 0.13, 0.15, 3.1, s * 0.98, 1.55, 0, 12);
      ball(g, postMap, 0.14, s * 0.98, 3.14, 0, 0.75);
    }
    const lintel = cyl(g, postMap, 0.11, 0.11, 2.5, 0, 2.92, 0, 12);
    lintel.rotation.z = Math.PI / 2;
    const doorMap = plankTexture(6311, 5);
    const ironMap = ironTexture(6901);
    const doors = [-1, 1].map(s => {
      const hinge = bundle(g, s * 0.92, 0, 0.04, `gate-door-${s}`);
      const door = box(hinge, doorMap, 0.9, 2.45, 0.07,
                       -s * 0.45, 1.26, 0);
      door.castShadow = true;
      for (const hy of [0.45, 1.26, 2.05]) {
        box(hinge, ironMap, 0.52, 0.09, 0.03, -s * 0.28, hy, 0.055);
        cyl(hinge, ironMap, 0.035, 0.035, 0.2, -s * 0.02, hy, 0.055, 8);
      }
      const brace = box(hinge, postMap, 1.55, 0.16, 0.045,
                        -s * 0.45, 1.26, 0.06);
      brace.rotation.z = s * 0.98;
      const ring = torus(hinge, ironMap, 0.085, 0.016,
                         -s * 0.78, 1.18, 0.09);
      ring.rotation.x = 0.35;
      return hinge;
    });
    return { root: g, doors };
  }

  /* Fort Kiowa. Full build: palisade + gate + tower + cabins +
     flag + yard props. dressingOnly: wagon/cart/well/hitching
     post/barrels/crates/flag at the yard edges only, clear of the
     actors' silhouettes (beats-c owns walls and cabins). */
  function buildFort(parent, opts = {}) {
    const root = bundle(parent, 0, 0, 0, 'structures-fort');
    let gate = null, cabins = [], tower = null;
    if (!opts.dressingOnly) {
      buildPalisade(root, -6.8, 6.8, -3.45, -1.62, 1.85);
      const sideL = buildPalisade(root, -3.2, 3.2, 0, null, 0);
      sideL.position.set(-5.6, 0, -1.6);
      sideL.rotation.y = 0.72;
      const sideR = buildPalisade(root, -3.2, 3.2, 0, null, 0);
      sideR.position.set(5.6, 0, -1.6);
      sideR.rotation.y = -0.72;
      gate = buildGate(root, -1.62, -3.4);
      tower = buildTower(root, 2.4, -3.9, 0.92);
      cabins = [buildCabin(root, -3.4, -2.9, 2.9, 1.9, 1.7, 0),
                buildCabin(root, 3.6, -2.75, 2.6, 1.75, 1.6, 1)];
    }
    const flag = buildFlag(root, opts.dressingOnly ? 2.62 : 0.95,
                           4.18, opts.dressingOnly ? -2.95 : -3.15, 1);
    const wagon = buildWagon(root, -3.55, -1.55, 0.5);
    const cart = buildCart(root, 3.35, -1.35, -0.65);
    const well = buildWell(root, 2.85, -0.55);
    const hitch = buildHitchingPost(root, -2.7, -0.75, 0.22);
    if (opts.dressingOnly) {
      buildBarrel(root, -3.05, -2.35, 1, 0.3);
      buildBarrel(root, -2.66, -2.5, 0.92, 1.1);
      buildCrate(root, 2.42, 0.31, -0.18, 0.62, 0.12);
      buildCrate(root, 2.48, 0.87, -0.24, 0.5, -0.08);
      buildCrate(root, -3.35, 0.27, -0.3, 0.54, 0.3);
    } else {
      buildBarrel(root, 2.3, -2.0, 1, 0.3);
      buildBarrel(root, 2.72, -2.18, 0.92, 1.1);
      buildBarrel(root, -2.42, -2.05, 0.95, 0.7);
      buildCrate(root, -2.2, 0.31, -1.5, 0.62, 0.12);
      buildCrate(root, -2.14, 0.87, -1.56, 0.5, -0.08);
      buildCrate(root, 3.05, 0.27, -2.3, 0.54, 0.3);
    }
    const smokes = cabins.map(c => ({
      m: c.smoke, x: c.root.position.x + c.chimneyX,
      y: c.chimneyTop, z: c.root.position.z,
    }));
    function update(t, beat = {}) {
      flag.update(t);
      if (gate) {
        gate.doors[0].rotation.y = -0.58 + Math.sin(t * 0.7) * 0.02;
        gate.doors[1].rotation.y = 0.54 + Math.sin(t * 0.7 + 1.3) * 0.02;
      }
      const flicker = 0.92 + 0.08 * Math.sin(t * 11.3) *
        Math.sin(t * 5.7 + 1.4);
      for (const c of cabins) c.glow.material.opacity = 0.4 * flicker;
      if (tower) tower.glow.material.opacity = 0.36 * flicker;
      for (const s of smokes) {
        const rise = (t * 0.14) % 1;
        s.m.position.set(s.x + rise * 0.55, s.y + rise * 0.8, s.z);
        const sc = 0.55 + rise * 0.9;
        s.m.scale.set(sc, sc * 0.8, 1);
        s.m.material.opacity = 0.3 * (1 - rise);
      }
      well.bucket.position.y = 0.62 + Math.sin(t * 0.9) * 0.012;
      well.bucket.rotation.z = Math.sin(t * 1.3) * 0.03;
      return { flicker };
    }
    update(62.58);
    return { root, gate, cabins, tower, flag, wagon, cart, well,
             hitch, update };
  }

  /* ================= crawl-route props =================
     Splint sticks + cloth, forked crutch, berry patch, picked-over
     wolf carcass with rib cage. Geometry wearing painted skins;
     placed at the route edges so the crawl lane stays clear. */
  function buildSplint(parent, x, y, z, ry = 0) {
    const g = bundle(parent, x, y, z, 'splint');
    g.rotation.y = ry;
    const stickMap = woodTexture(2901, 1.02, 0);
    for (const s of [-1, 1]) {
      const stick = cyl(g, stickMap, 0.021, 0.026, 0.52,
                        s * 0.055, 0, 0, 9);
      stick.rotation.z = s * 0.03;
      ball(g, stickMap, 0.026, s * 0.055, 0.27, 0, 0.85);
    }
    const clothMap = clothTexture(2911, '#c9b489',
      'rgba(120,96,58,.42)', 'rgba(244,230,196,.38)');
    for (const by of [-0.17, 0.02, 0.19]) {  // torn cloth bands + knots
      const band = torus(g, clothMap, 0.075, 0.028, 0, by, 0);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1.25, 1, 0.72);
      const knot = ball(g, clothMap, 0.032, 0.1, by + 0.01, 0.02, 0.8);
      knot.scale.x = 1.4;
      strut(g, clothMap, V(0.11, by, 0.02), V(0.17, by - 0.09, 0.05),
            0.012);
    }
    return g;
  }
  function buildCrutch(parent, x, y, z, ry = 0) {
    const g = bundle(parent, x, y, z, 'crutch');
    g.rotation.y = ry;
    const woodMap = woodTexture(2811, 0.96, 0);
    strut(g, woodMap, V(0, -0.62, 0), V(0.015, 0.34, 0), 0.026);
    for (const s of [-1, 1]) {               // fork arms cradling hand
      strut(g, woodMap, V(0.01, 0.3, 0), V(s * 0.11, 0.62, 0), 0.021);
      ball(g, woodMap, 0.026, s * 0.11, 0.63, 0, 0.9);
    }
    const gripMap = clothTexture(2821, '#7d3b22',
      'rgba(52,24,12,.45)', 'rgba(232,180,140,.34)');
    const grip = cyl(g, gripMap, 0.037, 0.037, 0.13, 0.012, 0.27, 0, 11);
    grip.rotation.z = -0.016;
    for (let i = 0; i < 4; i++) {
      const wrap = torus(g, gripMap, 0.038, 0.009, 0.012,
                         0.22 + i * 0.034, 0);
      wrap.rotation.x = Math.PI / 2;
    }
    cyl(g, clothTexture(2831, '#3a2817',
      'rgba(16,10,4,.5)', 'rgba(160,128,88,.3)'),
      0.032, 0.036, 0.09, 0, -0.6, 0, 10);
    return g;
  }
  function buildBerryPatch(parent, x, z, s = 1) {
    const g = bundle(parent, x, 0, z, 'berry-patch');
    const bushMap = berryTexture(4411);
    const sr = random(4417);
    for (let i = 0; i < 5; i++) {
      const bx = (i - 2) * 0.42 * s + (sr() - 0.5) * 0.2;
      const bz = (sr() - 0.5) * 0.5;
      const h = (0.62 + sr() * 0.4) * s;
      const cardA = card(bushMap, h * 1.18, h, g, bx, h * 0.46, bz, true);
      cardA.rotation.y = (sr() - 0.5) * 0.7;
      const cardB = card(bushMap, h * 1.05, h * 0.9, g,
                         bx + 0.08, h * 0.42, bz - 0.06);
      cardB.rotation.y = Math.PI / 2.5 + (sr() - 0.5) * 0.5;
    }
    // Loose ripe berries at reachable height: small glossy spheres
    // on stems at the patch edge Hugh crawls past.
    const berryMat = new THREE.MeshPhongMaterial({
      color: 0xa81e30, shininess: 46, specular: 0xffd9d9,
    });
    const stemMap = woodTexture(4423, 0.8, 0);
    const berries = [];
    for (let i = 0; i < 26; i++) {
      const bx = (sr() - 0.5) * 1.9 * s;
      const by = 0.24 + sr() * 0.5 * s;
      const bz = 0.3 + sr() * 0.22;
      strut(g, stemMap, V(bx, by + 0.14, bz - 0.1), V(bx, by, bz), 0.006);
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.026 + sr() * 0.01, 10, 8), berryMat);
      berry.position.set(bx, by, bz);
      berry.castShadow = true;
      g.add(berry);
      berries.push({ m: berry, baseY: by, phase: sr() * TAU });
    }
    return { root: g, berries };
  }
  function buildCarcass(parent, x, z, ry) {
    const g = bundle(parent, x, 0, z, 'wolf-carcass');
    g.rotation.y = ry;
    const cardM = card(carcassTexture(4421), 1.7, 1.02, g, 0, 0.42, -0.12,
                       true);
    cardM.rotation.y = 0.06;
    const boneMap = boneTexture(4431);
    // Rib cage standing proud of the hide card: torus arcs along a
    // spine strut, sternum rail below, shoulder blade, leg bones.
    strut(g, boneMap, V(-0.42, 0.52, 0.1), V(0.46, 0.56, 0.1), 0.03);
    const ribs = [];
    for (let i = 0; i < 8; i++) {
      const rx = -0.34 + i * 0.105;
      const rib = torus(g, boneMap, 0.3 - Math.abs(i - 3.5) * 0.028,
                        0.016, rx, 0.3, 0.1);
      rib.rotation.y = Math.PI / 2;
      rib.scale.y = 1.18;
      ribs.push(rib);
    }
    strut(g, boneMap, V(-0.36, 0.06, 0.1), V(0.42, 0.08, 0.1), 0.02);
    const blade = ball(g, boneMap, 0.16, -0.48, 0.42, 0.12, 1.25);
    blade.scale.z = 0.32;
    blade.rotation.z = 0.4;
    for (const [lx, lz, ang] of [[-0.62, 0.3, 0.5], [0.58, 0.34, -0.42],
                                 [0.72, -0.05, 1.1]]) {
      const a = V(lx, 0.05, lz);
      const b = V(lx + Math.cos(ang) * 0.44, 0.05,
                  lz + Math.sin(ang) * 0.3);
      strut(g, boneMap, a, b, 0.024);
      ball(g, boneMap, 0.042, a.x, 0.055, a.z, 0.85);
      ball(g, boneMap, 0.04, b.x, 0.055, b.z, 0.85);
    }
    const skull = ball(g, boneMap, 0.13, 0.78, 0.12, 0.22, 0.88);
    skull.scale.x = 1.45;
    box(g, boneMap, 0.2, 0.07, 0.11, 0.98, 0.07, 0.22, 0.2);
    for (const s of [-1, 1]) {
      ball(g, clothTexture(4433, '#241a12',
        'rgba(0,0,0,.5)', 'rgba(120,100,80,.3)'),
        0.032, 0.82, 0.15, 0.22 + s * 0.075, 1);
    }
    return { root: g, ribs };
  }
  function buildCrawl(parent, opts = {}) {
    const root = bundle(parent, 0, 0, 0, 'structures-crawl');
    const berry = buildBerryPatch(root, opts.berryX || 2.5,
                                  opts.berryZ || -1.5, 1);
    const carcass = buildCarcass(root, opts.carcassX || -2.45,
                                 opts.carcassZ || -1.35, 0.35);
    const spareSplint = buildSplint(root, -1.9, 0.3, 0.9, 0.5);
    spareSplint.rotation.z = 1.25;           // discarded, lying in dirt
    const spareCrutch = buildCrutch(root, 2.05, 0.68, 0.75, -0.4);
    spareCrutch.rotation.z = 0.32;           // leaned, waiting
    const rockMap = rockTexture(4701);
    const sr = random(4481);
    for (let i = 0; i < 7; i++) {            // route-edge stones
      const side = i % 2 ? 1 : -1;
      const s = 0.16 + sr() * 0.22;
      card(rockMap, s * 1.5, s, root, side * (1.9 + sr() * 1.1),
           s * 0.4, -0.6 + sr() * 1.7, true);
    }
    function update(t, beat = {}) {
      const sway = Math.sin(t * 1.15) * 0.01;
      berry.root.rotation.z = sway;
      for (const b of berry.berries) {
        b.m.position.y = b.baseY + Math.sin(t * 1.6 + b.phase) * 0.006;
      }
      carcass.root.rotation.z = 0;           // remains do not move
      return { sway };
    }
    update(38.09);
    return { root, berry, carcass, spareSplint, spareCrutch, update };
  }

  /* ================= alone backdrop =================
     Two hazed mountain ridges and the distant fort silhouette on
     the horizon — 200 miles away, small against the ranges. Slow
     parallax drift is a pure function of t. */
  function buildAlone(parent, opts = {}) {
    const root = bundle(parent, 0, 0, 0, 'structures-alone');
    const far = card(mountainTexture(4501, false), 46, 15.3, root,
                     0, 4.6, -30);
    far.material.fog = false;
    far.material.alphaTest = 0.05;
    const near = card(mountainTexture(4521, true), 34, 11.3, root,
                      -3, 3.1, -21);
    near.material.fog = false;
    near.material.alphaTest = 0.05;
    const fort = card(fortSilhouetteTexture(4441), 6.4, 2.8, root,
                      opts.fortX || 4.6, 1.32, -15.5);
    fort.material.alphaTest = 0.05;
    const hazeMap = (() => {
      const { ctx: c, map } = sheet(512, 128, 512);
      const { oval, linear } = artist(c);
      oval(256, 64, 254, 62, linear(0, 0, 0, 128,
        'rgba(214,230,240,0)', 'rgba(214,230,240,.5)',
        'rgba(214,230,240,0)'));
      return map;
    })();
    const hazes = [-24, -17.5].map((z, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.6),
        new THREE.MeshBasicMaterial({
          map: hazeMap, transparent: true, depthWrite: false,
          opacity: 0.5 - i * 0.14, fog: false,
        }));
      m.position.set(0, 1.5 + i * 0.7, z);
      m.renderOrder = -2;
      root.add(m);
      return m;
    });
    function update(t, beat = {}) {
      const drift = beat.travel || 0;
      far.position.x = wrapX(-drift * 0.05, 12);
      near.position.x = -3 + wrapX(-drift * 0.12, 10);
      fort.position.x = (opts.fortX || 4.6) - drift * 0.2;
      hazes[0].position.x = Math.sin(t * 0.07) * 1.6;
      hazes[1].position.x = Math.sin(t * 0.05 + 2) * 2.1;
      return { drift };
    }
    update(31.52);
    return { root, far, near, fort, hazes, update };
  }

  /* ================= dispatch ================= */
  function build(root, kind, opts = {}) {
    if (kind === 'river') {
      const set = buildRiver(root, opts);
      const raft = opts.withRaft ? buildRaft(root, opts) : null;
      return {
        root: set.root, kind, set, raft,
        update(t, beat = {}) {
          const out = set.update(t, beat);
          if (raft) raft.update(t, beat);
          return out;
        },
      };
    }
    if (kind === 'fort') {
      const set = buildFort(root, opts);
      return { root: set.root, kind, set,
               update: (t, beat = {}) => set.update(t, beat) };
    }
    if (kind === 'crawl') {
      const set = buildCrawl(root, opts);
      return { root: set.root, kind, set,
               update: (t, beat = {}) => set.update(t, beat) };
    }
    if (kind === 'alone') {
      const set = buildAlone(root, opts);
      return { root: set.root, kind, set,
               update: (t, beat = {}) => set.update(t, beat) };
    }
    throw new Error(`Structures.build: unknown kind "${kind}"`);
  }

  return {
    build, buildRaft, buildRiver, buildFort, buildCrawl, buildAlone,
    buildFlag, buildBarrel, buildCrate, buildWagon, buildCart,
    buildWell, buildHitchingPost, buildCabin, buildTower,
    buildPalisade, buildGate, buildSplint, buildCrutch,
    buildBerryPatch, buildCarcass,
    lashingStage, lashingHands, raftMotion, flagWave, makePullRope,
    logBindT, wrapBindT, LOG_N, LOG_W, RAFT_D,
    painters: {
      woodTexture, logEndTexture, ropeTexture, waterTexture,
      foamTexture, rockTexture, groundTexture, palisadeLogTexture,
      plankTexture, cabinWallTexture, shingleTexture, windowTexture,
      barrelTexture, crateTexture, flagTexture, ironTexture,
      clothTexture, berryTexture, carcassTexture, boneTexture,
      mountainTexture, fortSilhouetteTexture, snagTexture,
    },
  };
})();
