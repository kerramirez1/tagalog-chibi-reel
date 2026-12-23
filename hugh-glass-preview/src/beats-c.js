'use strict';
/* BeatsC — Agent C: river/raft (T7, 54.93-62.58) + fort finale
   (T8, 62.58-69.329). PAINTED-CANVAS LOCK: every character/background
   detail is a canvas-painted texture/panel (Paint.sheet/artist/panel,
   CanvasTexture, alphaTest) inside a real 3D set — water/bank/yard
   terrain, log raft, palisade/gate/cabins are plain geometry wearing
   painted textures; no modelled detail, no GPT assets/story.
   Hugh (Cast.makeHugh) and companions (Companions.makeCompanion,
   Agent A) keep the cast layer stack (coat 1, limbs 1.5, hands/boots
   2, head 3, face 4); black circle hands stay tangent to crutch/pole
   shafts, never clipping them. Face front/three-quarter every frame.
   pose(beat, camera) is a pure function of beat.t (global seconds):
   per-shot visibility reset first, then only what the beat needs.
   Structures (src/structures.js, loaded before this file) supplies
   additive dressing + the shared lashing-stage/buoyancy helpers;
   every use is guarded so the beats still run without it, and the
   helper formulas match the choreography below exactly.
   Analytic ground: Wilderness.ground is flat (~0) at Hugh's z=0 lane,
   so the gravel bar / raft deck / fort yard are all built at y=0 and
   share bankH()/yardH() with terrain displacement and prop planting. */
const BeatsC = (() => {
  const { clamp, mix, ease, keys, blink, random, sheet, artist, panel,
          bundle, pigment, furStrokes, blobShadow, frameCamera,
          INK, V } = Paint;
  const ground = Wilderness.ground;
  const TAU = Math.PI * 2;
  const pulse = (t, a, peak, b) =>
    t < peak ? ease(a, peak, t) : 1 - ease(peak, b, t);
  // Wrap x into [-range/2, range/2) for parallax scatter recycling.
  const wrapX = (x, range) =>
    ((x + range / 2) % range + range) % range - range / 2;
  // [x,y] hand/foot target track, smoothstepped between keys.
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
  const lerp2 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u)];

  /* ---------- shared painted-card helpers ---------- */
  // Opaque alphaTest card for set dressing (depth-writing, fogged, so
  // depth sorting against terrain/trees is honest).
  function card(map, w, h, parent, x = 0, y = 0, z = 0, shadow = false) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map, side: THREE.DoubleSide, alphaTest: 0.32, fog: true,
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
  // Transparent overlay panel hugging Hugh (splint, dirt, crutch):
  // painter's-algorithm layering like the cast stack.
  function overlay(map, w, h, parent, order) {
    const m = panel(map, w, h, parent, 0, 0, 0, true);
    m.renderOrder = order;
    m.material.depthWrite = false;
    m.material.fog = false;
    return m;
  }
  function skyDome(parent, stops, sunX, sunY, treeline) {
    const { ctx: c, map } = sheet(2048, 1024);
    const { oval, linear, radial, path } = artist(c);
    const r = random(1823);
    c.fillStyle = linear(0, 0, 0, 1024, ...stops);
    c.fillRect(0, 0, 2048, 1024);
    oval(sunX, sunY, 210, 210, radial(sunX, sunY, 210,
      'rgba(255,244,190,.6)', 'rgba(255,240,180,.18)',
      'rgba(255,240,180,0)'));
    oval(sunX, sunY, 46, 46,
      linear(sunX, sunY - 46, sunX, sunY + 46, '#fffbe8', '#ffedb0'));
    for (const [yBase, n, alpha] of [[540, 6, 0.3], [650, 5, 0.24]]) {
      for (let i = 0; i < n; i++) {
        const x = r() * 2048, y = yBase + (r() - 0.5) * 70;
        const w = 80 + r() * 130;
        for (let k = 0; k < 5; k++) {
          oval(x + (k - 2) * w * 0.32, y + (r() - 0.5) * 22,
               w * (0.34 - Math.abs(k - 2) * 0.05), 28 + r() * 20,
               `rgba(255,255,255,${alpha})`);
        }
        oval(x, y + 24, w * 0.62, 18, 'rgba(190,220,240,.5)');
      }
    }
    if (treeline) {
      const bands = [['#74b28c', 850, 40], ['#4f9668', 895, 50],
                     ['#33764e', 942, 56]];
      for (const [color, yBase, amp] of bands) {
        let d = `M0 1024 L0 ${yBase}`;
        for (let x = 0; x <= 2048; x += 32) {
          const spike = (x / 32) % 2 === 0 ? amp * 0.55 : 0;
          const y = yBase - spike -
            amp * 0.45 * Math.abs(Math.sin(x * 0.004 + yBase));
          d += ` L${x} ${y.toFixed(1)}`;
        }
        path(d + ' L2048 1024 Z', color);
      }
    }
    map.wrapS = THREE.RepeatWrapping;
    map.flipY = false;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(64, 40, 20),
      new THREE.MeshBasicMaterial({
        map, side: THREE.BackSide, fog: false, depthWrite: false,
      }));
    dome.renderOrder = -10;
    dome.rotation.y = Math.PI * 0.94;
    parent.add(dome);
    return dome;
  }
  // Lights live under the world root: world isolation (root.visible)
  // switches them with the set, so worlds never stack duplicate suns.
  function lights(parent, sunColor, sunPos, hemiSky, hemiGround) {
    parent.add(new THREE.HemisphereLight(hemiSky, hemiGround, 1.05));
    const sun = new THREE.DirectionalLight(sunColor, 2.25);
    sun.position.copy(sunPos);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera,
      { left: -6, right: 6, top: 7, bottom: -2, near: 1, far: 26 });
    sun.shadow.bias = -0.0004;
    sun.target.position.set(0, 0.8, 0);
    parent.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0xbfe3ff, 0.45);
    fill.position.set(5, 3, 6);
    parent.add(fill);
    return sun;
  }
  // Displaced painted terrain plane; heightFn(x,z) is the analytic
  // ground shared with prop planting. Optional vertex tint fn.
  function terrain(parent, w, d, segX, segZ, cx, cz, heightFn, map,
                   tintFn) {
    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = tintFn ? [] : null;
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + cx, z = pos.getZ(i) + cz;
      pos.setXYZ(i, x, heightFn(x, z), z);
      if (tintFn) {
        tintFn(col, x, z);
        colors.push(col.r, col.g, col.b);
      }
    }
    if (colors) {
      geo.setAttribute('color',
        new THREE.Float32BufferAttribute(colors, 3));
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
      map, shininess: 0, vertexColors: !!colors,
    }));
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function softDotTexture() {
    const { ctx: c, map } = sheet(128);
    const { oval, radial } = artist(c);
    oval(64, 64, 63, 63, radial(64, 64, 63,
      'rgba(255,255,255,.95)', 'rgba(255,255,255,.45)',
      'rgba(255,255,255,0)'));
    return map;
  }

  /* ---------- painted textures (own art, era 1823) ---------- */
  function waterTexture() {
    const { ctx: c, map } = sheet(512);
    const { oval, linear } = artist(c);
    const r = random(2601);
    c.fillStyle = linear(0, 0, 0, 512,
      '#1d6f8e', '#2a8aa8', '#35a3b8', '#2a8aa8');
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) {           // deep tone patches
      oval(r() * 512, r() * 512, 40 + r() * 110, 12 + r() * 30,
        r() < 0.5 ? 'rgba(16,80,104,.35)' : 'rgba(90,200,205,.22)');
    }
    c.lineCap = 'round';
    for (let i = 0; i < 240; i++) {          // current streak strokes
      const x = r() * 512, y = r() * 512, l = 26 + r() * 90;
      c.strokeStyle = r() < 0.62
        ? 'rgba(220,248,250,.5)' : 'rgba(20,90,115,.45)';
      c.lineWidth = 1.4 + r() * 2.6;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + l * 0.5, y + (r() - 0.5) * 7, x + l, y);
      c.stroke();
    }
    for (let i = 0; i < 260; i++) {          // sun sparkle
      c.fillStyle = `rgba(255,252,220,${0.25 + r() * 0.55})`;
      c.fillRect(r() * 512, r() * 512, 2 + r() * 6, 1.4);
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(9, 5);
    return map;
  }
  function streakTexture() {
    const { ctx: c, map } = sheet(256, 64, 256);
    const { oval, linear } = artist(c);
    oval(128, 32, 126, 13, linear(0, 0, 256, 0,
      'rgba(235,252,252,0)', 'rgba(235,252,252,.85)',
      'rgba(235,252,252,0)'));
    oval(128, 32, 80, 6, 'rgba(255,255,255,.8)');
    return map;
  }
  function groundTexture(seed, base, patches, flecks, blades) {
    const { ctx: c, map } = sheet(512);
    const { oval } = artist(c);
    const r = random(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      oval(r() * 512, r() * 512, 34 + r() * 96, 20 + r() * 54,
           patches[(r() * patches.length) | 0]);
    }
    c.lineCap = 'round';
    if (blades) {
      const greens = ['#357f20', '#4da832', '#63bd3e', '#2a6d1a',
                      '#7fce52'];
      for (let i = 0; i < 2200; i++) {
        const x = r() * 512, y = r() * 512;
        c.strokeStyle = greens[(r() * greens.length) | 0];
        c.lineWidth = 1.3 + r() * 1.7;
        const l = 6 + r() * 12;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + (r() - 0.5) * 6, y - l * 0.6,
                           x + (r() - 0.5) * 10, y - l);
        c.stroke();
      }
    }
    for (let i = 0; i < 1500; i++) {         // stones / earth flecks
      c.fillStyle = flecks[(r() * flecks.length) | 0];
      c.beginPath();
      c.ellipse(r() * 512, r() * 512, 1 + r() * 3.4, 0.8 + r() * 2,
                r() * 3, 0, TAU);
      c.fill();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  function barkTexture(seed, base, dark, light) {
    const { ctx: c, map } = sheet(512, 256, 512);
    const { path, linear } = artist(c);
    const r = random(seed);
    const body = path('M0 0 L512 0 L512 256 L0 256 Z',
      linear(0, 0, 0, 256, light, base, dark));
    furStrokes(c, body, 0, 0, 512, 256, 1500, seed + 7,
      [dark + 'aa', light + '88', 'rgba(40,24,10,.4)'], 90, 0.06);
    c.lineCap = 'round';
    for (let i = 0; i < 46; i++) {           // long grain cracks
      const y = r() * 256, x = r() * 380, l = 60 + r() * 130;
      c.strokeStyle = 'rgba(36,20,8,.55)';
      c.lineWidth = 1.6 + r() * 2.4;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + l * 0.5, y + (r() - 0.5) * 10, x + l, y);
      c.stroke();
    }
    for (let i = 0; i < 9; i++) {            // knots
      const x = 30 + r() * 452, y = 24 + r() * 208;
      for (let k = 3; k > 0; k--) {
        c.strokeStyle = k % 2 ? dark : light;
        c.lineWidth = 2.4;
        c.beginPath();
        c.ellipse(x, y, k * 5.5, k * 3.6, 0.2, 0, TAU);
        c.stroke();
      }
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  function logEndTexture(seed) {
    const { ctx: c, map } = sheet(256);
    const { oval, radial } = artist(c);
    const r = random(seed);
    oval(128, 128, 124, 124, '#4e2f12', INK, 10);        // bark rim
    oval(128, 128, 108, 108,
      radial(118, 118, 120, '#e8c98f', '#d9b06e', '#b98a48'));
    for (let k = 8; k > 0; k--) {                        // growth rings
      c.strokeStyle = k % 2 ? 'rgba(122,82,40,.75)'
                             : 'rgba(232,201,143,.8)';
      c.lineWidth = 3 + r() * 3;
      c.beginPath();
      c.ellipse(128 + (r() - 0.5) * 8, 128 + (r() - 0.5) * 8,
                k * 12.5, k * 12, 0.1, 0, TAU);
      c.stroke();
    }
    for (let i = 0; i < 5; i++) {                        // checks/cracks
      const a = r() * TAU;
      c.strokeStyle = 'rgba(80,50,20,.7)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(128, 128);
      c.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
      c.stroke();
    }
    oval(128, 128, 9, 9, '#8a5f34', INK, 4);
    return map;
  }
  function ropeTexture() {
    const { ctx: c, map } = sheet(128, 64, 128);
    const r = random(2707);
    c.fillStyle = '#a8843f';
    c.fillRect(0, 0, 128, 64);
    c.lineCap = 'round';
    for (let i = -4; i < 14; i++) {          // twisted strands
      c.strokeStyle = i % 2 ? '#7d5c24' : '#c9a45c';
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(i * 12, 70);
      c.lineTo(i * 12 + 30, -6);
      c.stroke();
    }
    for (let i = 0; i < 300; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(60,40,12,.3)'
                              : 'rgba(240,220,170,.3)';
      c.fillRect(r() * 128, r() * 64, 2, 1.4);
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 1);
    return map;
  }
  /* Forked stick crutch, painted panel; origin centre, fork at top.
     Length 1.25 world units at scale 1. */
  function crutchTexture() {
    const { ctx: c, map } = sheet(256, 1024, 256);
    const { path, line, linear } = artist(c);
    const shaft = path(
      'M112 240 Q122 560 118 990 L146 990 Q142 560 150 250 Z',
      linear(108, 0, 156, 0, '#8a5a2c', '#6e4520', '#4e2f12'), INK, 9);
    furStrokes(c, shaft, 108, 240, 48, 750, 260, 2811,
      ['rgba(46,28,10,.5)', 'rgba(214,164,104,.42)'], 80, Math.PI / 2);
    // fork arms cradling where the hand rests
    for (const s of [-1, 1]) {
      const arm = path(
        `M128 268 Q${128 + s * 62} 190 ${128 + s * 78} 84 ` +
        `L${128 + s * 104} 92 Q${128 + s * 84} 205 142 282 Z`,
        linear(60, 0, 196, 0, '#8a5a2c', '#5a3a1e'), INK, 9);
      furStrokes(c, arm, 40, 70, 176, 220, 120, 2821 + s,
        ['rgba(46,28,10,.5)', 'rgba(214,164,104,.4)'], 56, 1.1);
    }
    // worn leather wrap at the grip + cloth binding below the fork
    path('M104 238 L158 238 L156 318 L106 318 Z', '#7d3b22', INK, 8);
    for (let i = 0; i < 4; i++) {
      line(`M106 ${258 + i * 18} L157 ${250 + i * 18}`, '#4e2413', 6);
    }
    path('M108 940 L154 940 L152 996 L110 996 Z', '#3a2817', INK, 7);
    return map;
  }
  /* Splint: two sticks + cloth bands, worn over the broken leg. */
  function splintTexture() {
    const { ctx: c, map } = sheet(256, 640, 256);
    const { path, line, linear } = artist(c);
    for (const x of [86, 142]) {
      const stick = path(
        `M${x} 30 Q${x + 8} 320 ${x} 606 L${x + 30} 606 ` +
        `Q${x + 24} 320 ${x + 30} 30 Z`,
        linear(x, 0, x + 32, 0, '#9a6c38', '#6e4520'), INK, 8);
      furStrokes(c, stick, x, 30, 32, 576, 130, 2901 + x,
        ['rgba(46,28,10,.5)', 'rgba(224,180,116,.42)'], 64, Math.PI / 2);
    }
    for (const y of [110, 300, 486]) {       // torn cloth bands + knots
      path(`M52 ${y} L206 ${y - 8} L208 ${y + 52} L54 ${y + 60} Z`,
        linear(52, y, 208, y + 60, '#c9b489', '#b39b6e'), INK, 8);
      line(`M44 ${y + 22} L216 ${y + 14}`, '#a68d5e', 5);
      path(`M196 ${y + 8} Q238 ${y - 16} 244 ${y + 22} ` +
           `Q224 ${y + 44} 200 ${y + 34} Z`, '#c9b489', INK, 7);
    }
    return map;
  }
  /* Dirt/mud wear smudges over the coat hem (accumulated T5-T7,
     never resets). Translucent, edges only — torso read stays. */
  function dirtWearTexture() {
    const { ctx: c, map } = sheet(512, 512, 512);
    const { oval } = artist(c);
    const r = random(3001);
    for (let i = 0; i < 46; i++) {
      const edge = r();
      const x = edge < 0.4 ? 30 + r() * 90
        : edge < 0.8 ? 392 + r() * 90 : 90 + r() * 332;
      const y = 300 + r() * 196;
      oval(x, y, 22 + r() * 58, 13 + r() * 34,
        `rgba(74,52,26,${0.16 + r() * 0.3})`);
    }
    for (let i = 0; i < 26; i++) {           // mud splatter flecks
      oval(60 + r() * 392, 330 + r() * 166, 3 + r() * 8, 2 + r() * 5,
        `rgba(52,36,16,${0.35 + r() * 0.4})`);
    }
    return map;
  }
  function coniferTexture(seed, tint) {
    const { ctx: c, map } = sheet(512, 1024, 512);
    const { path, oval, linear } = artist(c);
    const r = random(seed);
    path('M238 1024 L248 760 L268 760 L278 1024 Z', '#4e2f12', INK, 8);
    const tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const u = i / (tiers - 1);
      const yTop = 40 + u * 640, yBot = yTop + 250 - u * 40;
      const half = 52 + u * 196;
      let d = `M256 ${yTop}`;
      const steps = 7;
      for (let k = 1; k <= steps; k++) {     // jagged drooping skirt
        const x = 256 + (half * k) / steps;
        const y = yTop + ((yBot - yTop) * k) / steps +
          (k % 2 ? 26 : -8) * (0.5 + u);
        d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
      }
      d += ` L256 ${yBot - 46}`;
      for (let k = steps; k >= 1; k--) {
        const x = 256 - (half * k) / steps;
        const y = yTop + ((yBot - yTop) * k) / steps +
          (k % 2 ? 26 : -8) * (0.5 + u);
        d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
      }
      const tier = path(d + ' Z',
        linear(256 - half, yTop, 256 + half, yBot,
          tint[0], tint[1], tint[2]), INK, 7);
      furStrokes(c, tier, 256 - half, yTop, half * 2, yBot - yTop,
        340, seed + i * 13,
        ['rgba(10,40,18,.5)', 'rgba(150,220,140,.35)'], 34, 1.25);
    }
    for (let i = 0; i < 14; i++) {           // sunlit needle flecks
      oval(120 + r() * 200, 140 + r() * 700, 8 + r() * 20, 5 + r() * 10,
        'rgba(190,240,160,.28)');
    }
    return map;
  }
  function bushTexture(seed) {
    const { ctx: c, map } = sheet(512, 384, 512);
    const { oval, radial } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 26; i++) {
      const x = 70 + r() * 372, y = 110 + r() * 200;
      const rad = 42 + r() * 66;
      oval(x, y, rad, rad * 0.72,
        radial(x - rad * 0.3, y - rad * 0.3, rad * 1.5,
          '#5da244', '#35702a', '#1f4d1e'));
    }
    for (let i = 0; i < 500; i++) {          // leaf flecks
      c.fillStyle = ['rgba(140,220,110,.5)', 'rgba(20,60,20,.5)',
                     'rgba(90,180,70,.55)'][(r() * 3) | 0];
      c.beginPath();
      c.ellipse(40 + r() * 432, 60 + r() * 280, 3 + r() * 7,
                2 + r() * 4, r() * 3, 0, TAU);
      c.fill();
    }
    for (let i = 0; i < 16; i++) {           // sparse berries-free blooms
      oval(70 + r() * 372, 90 + r() * 220, 4.5, 4.5,
        'rgba(255,246,200,.85)');
    }
    return map;
  }
  function reedTexture(seed) {
    const { ctx: c, map } = sheet(384, 512, 384);
    const { path, oval } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 30; i++) {
      const x = 30 + r() * 324, bendX = (r() - 0.5) * 90;
      const h = 300 + r() * 190;
      const blade = path(
        `M${x} 512 Q${x + bendX * 0.4} ${512 - h * 0.6} ` +
        `${x + bendX} ${512 - h} L${x + bendX + 9} ${512 - h} ` +
        `Q${x + bendX * 0.4 + 12} ${512 - h * 0.6} ${x + 11} 512 Z`,
        i % 3 ? '#3f8a34' : '#5da244');
      furStrokes(c, blade, x - 8, 512 - h, 30, h, 22, seed + i,
        ['rgba(16,60,20,.45)', 'rgba(170,235,140,.4)'], 40, 1.5);
      if (i % 5 === 0) {                     // cattail head
        oval(x + bendX + 4, 512 - h + 34, 10, 40, '#6e4520', INK, 5);
      }
    }
    return map;
  }
  function tuftTexture(seed) {
    const { ctx: c, map } = sheet(384, 256, 384);
    const { path } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 64; i++) {
      const x = 26 + r() * 332, bendX = (r() - 0.5) * 130;
      const h = 90 + r() * 140;
      path(`M${x} 256 Q${x + bendX * 0.35} ${256 - h * 0.62} ` +
           `${x + bendX} ${256 - h} L${x + bendX + 8} ${256 - h} ` +
           `Q${x + bendX * 0.35 + 10} ${256 - h * 0.62} ${x + 10} 256 Z`,
        ['#357f20', '#4da832', '#63bd3e', '#2a6d1a'][(r() * 4) | 0]);
    }
    return map;
  }
  function rockTexture(seed) {
    const { ctx: c, map } = sheet(384, 256, 384);
    const { path, oval, linear } = artist(c);
    const r = random(seed);
    const rock = path(
      'M36 226 Q22 140 96 96 Q150 40 236 52 Q330 66 352 148 ' +
      'Q362 210 330 226 Z',
      linear(40, 40, 350, 230, '#a8a294', '#7d786c', '#57534a'),
      INK, 11);
    pigment(c, rock, 30, 40, 330, 190, 2600, seed + 3,
      'rgba(30,28,22,.22)', 'rgba(240,238,224,.2)');
    path('M96 96 Q170 130 236 52 Q210 140 150 168 Q110 140 96 96 Z',
      'rgba(255,252,240,.34)');
    path('M236 52 Q330 66 352 148 Q300 168 262 140 Q240 96 236 52 Z',
      'rgba(40,38,30,.3)');
    for (let i = 0; i < 12; i++) {           // moss at the base
      oval(50 + r() * 290, 196 + r() * 30, 14 + r() * 26, 7 + r() * 10,
        'rgba(70,140,60,.55)');
    }
    return map;
  }
  /* Palisade wall: vertical pointed logs, two horizontal rails,
     painted grain + weathering. Alpha above the points. */
  function palisadeTexture(seed, w = 1536, h = 512) {
    const { ctx: c, map } = sheet(w, h, w);
    const { path, line, linear } = artist(c);
    const r = random(seed);
    const logW = 64;
    for (let x = -logW; x < w + logW; x += logW) {
      const tone = 0.86 + r() * 0.28;
      const base = `rgb(${(138 * tone) | 0},${(96 * tone) | 0},` +
                   `${(54 * tone) | 0})`;
      const dark = `rgb(${(94 * tone) | 0},${(62 * tone) | 0},` +
                   `${(32 * tone) | 0})`;
      const topY = 26 + r() * 30;
      const log = path(
        `M${x} ${h} L${x} ${topY + 54} L${x + logW / 2} ${topY} ` +
        `L${x + logW} ${topY + 54} L${x + logW} ${h} Z`,
        linear(x, 0, x + logW, 0, dark, base, dark), INK, 6);
      furStrokes(c, log, x, topY, logW, h - topY, 130,
        seed + ((x / logW) | 0) * 7,
        ['rgba(46,28,10,.45)', 'rgba(224,180,116,.36)'], 70,
        Math.PI / 2);
      line(`M${x + logW * 0.32} ${topY + 80} L${x + logW * 0.3} ${h}`,
        'rgba(52,32,14,.5)', 4);
    }
    for (const y of [h * 0.3, h * 0.8]) {  // rails + pegs
      const rail = path(`M0 ${y} L${w} ${y - 4} L${w} ${y + 24} ` +
                        `L0 ${y + 28} Z`,
        linear(0, y, 0, y + 40, '#7d5026', '#54330f'), INK, 7);
      furStrokes(c, rail, 0, y - 6, w, 46, 500, seed + y,
        ['rgba(30,18,8,.5)', 'rgba(214,164,104,.36)'], 80, 0.05);
      for (let x = 48; x < w; x += 128) {
        c.fillStyle = '#2e1c0c';
        c.beginPath(); c.arc(x, y + 16, 7, 0, TAU); c.fill();
        c.fillStyle = 'rgba(240,210,150,.7)';
        c.beginPath(); c.arc(x - 2, y + 13, 2.6, 0, TAU); c.fill();
      }
    }
    map.wrapS = THREE.RepeatWrapping;
    for (let i = 0; i < 60; i++) {           // weather streaks
      const x = r() * w;
      c.strokeStyle = `rgba(60,44,26,${0.12 + r() * 0.2})`;
      c.lineWidth = 3 + r() * 7;
      c.beginPath();
      c.moveTo(x, 60 + r() * 120);
      c.lineTo(x + (r() - 0.5) * 14, h);
      c.stroke();
    }
    return map;
  }
  function gateDoorTexture(seed) {
    const { ctx: c, map } = sheet(384, 768, 384);
    const { path, line, linear } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 5; i++) {            // vertical planks
      const x = i * 77, tone = 0.88 + r() * 0.24;
      const plank = path(`M${x} 0 L${x + 77} 0 L${x + 77} 768 ` +
                         `L${x} 768 Z`,
        linear(x, 0, x + 77, 0,
          `rgb(${(96 * tone) | 0},${(64 * tone) | 0},34)`,
          `rgb(${(142 * tone) | 0},${(98 * tone) | 0},54)`,
          `rgb(${(96 * tone) | 0},${(64 * tone) | 0},34)`), INK, 6);
      furStrokes(c, plank, x, 0, 77, 768, 220, seed + i * 11,
        ['rgba(46,28,10,.45)', 'rgba(224,180,116,.34)'], 80,
        Math.PI / 2);
    }
    for (const y of [96, 384, 656]) {        // cross battens + studs
      path(`M0 ${y} L384 ${y} L384 ${y + 62} L0 ${y + 62} Z`,
        linear(0, y, 0, y + 62, '#6e4520', '#452a10'), INK, 7);
      for (let x = 40; x < 384; x += 76) {
        c.fillStyle = '#241608';
        c.beginPath(); c.arc(x, y + 31, 8, 0, TAU); c.fill();
      }
    }
    // diagonal brace + iron ring handle
    c.save();
    c.translate(192, 384); c.rotate(0.98);
    path('M-330 -30 L330 -30 L330 30 L-330 30 Z', '#5a3a1e', INK, 7);
    c.restore();
    c.strokeStyle = '#2c3138';
    c.lineWidth = 13;
    c.beginPath(); c.arc(316, 412, 34, 0, TAU); c.stroke();
    c.fillStyle = '#3c4148';
    c.beginPath(); c.arc(316, 372, 15, 0, TAU); c.fill();
    line('M20 730 L364 730', 'rgba(40,24,10,.55)', 10);
    return map;
  }
  function gateOpeningTexture() {
    const { ctx: c, map } = sheet(512, 768, 512);
    const { path, linear, oval } = artist(c);
    // dark passage with a breath of daylight + dirt floor at the end
    path('M0 768 L0 60 Q256 -30 512 60 L512 768 Z',
      linear(0, 0, 0, 768, '#241a10', '#171008', '#0d0906'));
    oval(256, 700, 210, 90, 'rgba(214,178,120,.34)');
    oval(256, 640, 130, 60, 'rgba(240,214,160,.3)');
    for (const s of [-1, 1]) {               // heavy frame posts
      const x = s < 0 ? 0 : 452;
      const post = path(`M${x} 768 L${x} 30 L${x + 60} 30 ` +
                        `L${x + 60} 768 Z`,
        linear(x, 0, x + 60, 0, '#54330f', '#7d5026', '#3a2410'),
        INK, 8);
      furStrokes(c, post, x, 30, 60, 738, 200, 3301 + s,
        ['rgba(30,18,8,.5)', 'rgba(214,164,104,.36)'], 80,
        Math.PI / 2);
    }
    const lintel = path('M0 96 L512 96 L512 8 L0 8 Z',
      linear(0, 8, 0, 96, '#7d5026', '#452a10'), INK, 8);
    furStrokes(c, lintel, 0, 8, 512, 88, 320, 3311,
      ['rgba(30,18,8,.5)', 'rgba(214,164,104,.36)'], 80, 0.05);
    return map;
  }
  /* Log cabin / storehouse front: horizontal logs, shingle roof,
     door, warm window. Variant shifts roof/door placement. */
  function cabinTexture(seed, variant) {
    const { ctx: c, map } = sheet(1024, 768, 1024);
    const { path, line, oval, linear, rect } = artist(c);
    const r = random(seed);
    // roof: shingled gable with overhang
    const roof = path('M28 300 L512 66 L996 300 L920 336 L512 140 ' +
                      'L104 336 Z',
      linear(60, 80, 960, 330, '#6e4a2a', '#54371c', '#3c2712'),
      INK, 12);
    for (let row = 0; row < 5; row++) {      // shingle rows
      const y = 150 + row * 38, inset = 330 - row * 62;
      line(`M${512 - inset} ${y + row * 6} L${512 + inset} ` +
           `${y + row * 6}`, 'rgba(30,18,8,.55)', 7);
      for (let x = 512 - inset + 26; x < 512 + inset; x += 52) {
        line(`M${x} ${y + row * 6} L${x - 8} ${y + row * 6 + 34}`,
          'rgba(30,18,8,.4)', 5);
      }
    }
    pigment(c, roof, 60, 70, 900, 260, 3200, seed + 5,
      'rgba(24,14,6,.25)', 'rgba(230,190,130,.16)');
    // gable triangle (vertical boards)
    path('M150 330 L512 150 L874 330 Z', '#8a6238', INK, 10);
    for (let x = 240; x < 800; x += 56) {
      line(`M${x} ${330 - Math.abs(x - 512) * 0.42} L${x} 330`,
        'rgba(52,32,14,.55)', 6);
    }
    // log walls
    for (let i = 0; i < 8; i++) {
      const y = 330 + i * 54, tone = 0.88 + r() * 0.24;
      const log = path(`M96 ${y} L928 ${y} L928 ${y + 54} L96 ${y + 54} Z`,
        linear(96, y, 96, y + 54,
          `rgb(${(150 * tone) | 0},${(104 * tone) | 0},58)`,
          `rgb(${(116 * tone) | 0},${(78 * tone) | 0},42)`,
          `rgb(${(84 * tone) | 0},${(54 * tone) | 0},28)`), INK, 7);
      furStrokes(c, log, 96, y, 832, 54, 260, seed + i * 17,
        ['rgba(46,28,10,.4)', 'rgba(230,190,130,.3)'], 90, 0.05);
      for (const x of [96, 928]) {           // corner log ends
        oval(x, y + 27, 27, 25, '#d9b06e', INK, 7);
        oval(x, y + 27, 15, 13, 'none', '#8a5f34', 5);
      }
    }
    // door + step
    const doorX = variant ? 620 : 250;
    path(`M${doorX} 762 L${doorX} 452 L${doorX + 168} 452 ` +
         `L${doorX + 168} 762 Z`,
      linear(doorX, 452, doorX + 168, 762, '#5a3a1e', '#3c2712'),
      INK, 10);
    for (let i = 1; i < 4; i++) {
      line(`M${doorX + i * 42} 458 L${doorX + i * 42} 756`,
        'rgba(24,14,6,.6)', 6);
    }
    for (const y of [512, 690]) {
      path(`M${doorX} ${y} L${doorX + 168} ${y} L${doorX + 168} ` +
           `${y + 34} L${doorX} ${y + 34} Z`, '#452a10', INK, 6);
    }
    oval(doorX + 138, 612, 13, 13, '#2c3138', INK, 5);
    path(`M${doorX - 26} 768 L${doorX + 194} 768 L${doorX + 172} 730 ` +
         `L${doorX - 4} 730 Z`, '#8d8574', INK, 7);
    // window with warm lamplight + cross frame
    const winX = variant ? 250 : 620;
    rect(winX, 452, 168, 168, 8,
      linear(winX, 452, winX, 620, '#ffd98a', '#e8a94e'), INK, 11);
    line(`M${winX + 84} 452 L${winX + 84} 620 M${winX} 536 ` +
         `L${winX + 168} 536`, '#452a10', 13);
    oval(winX + 52, 500, 30, 20, 'rgba(255,252,230,.75)');
    path(`M${winX - 18} 452 L${winX + 186} 452 L${winX + 168} 418 ` +
         `L${winX} 418 Z`, '#54371c', INK, 8);
    return map;
  }
  function towerTexture(seed) {
    const { ctx: c, map } = sheet(512, 1024, 512);
    const { path, line, oval, linear, rect } = artist(c);
    // splayed legs + cross braces
    for (const s of [-1, 1]) {
      const topX = 256 + s * 108, botX = 256 + s * 196;
      const leg = path(
        `M${topX - 26} 470 L${topX + 26} 470 L${botX + 30} 1024 ` +
        `L${botX - 30} 1024 Z`,
        linear(topX - 30, 0, topX + 30, 0, '#7d5026', '#452a10'),
        INK, 9);
      furStrokes(c, leg, Math.min(topX, botX) - 30, 470, 120, 554,
        300, seed + s, ['rgba(30,18,8,.5)', 'rgba(214,164,104,.34)'],
        80, 1.45);
    }
    for (const [y1, y2] of [[560, 760], [760, 560], [800, 980],
                            [980, 800]]) {
      line(`M${256 - 130 - (y1 - 470) * 0.16} ${y1} ` +
           `L${256 + 130 + (y2 - 470) * 0.16} ${y2}`, '#54330f', 26);
    }
    // cabin with lookout opening
    for (let i = 0; i < 5; i++) {
      const y = 210 + i * 52;
      path(`M84 ${y} L428 ${y} L428 ${y + 52} L84 ${y + 52} Z`,
        linear(84, y, 84, y + 52, '#96683a', '#6e4520', '#54330f'),
        INK, 7);
    }
    rect(176, 252, 160, 150, 8,
      linear(176, 252, 176, 402, '#2e2012', '#171008'), INK, 11);
    oval(256, 330, 52, 40, 'rgba(255,214,140,.28)');
    line('M256 252 L256 402', '#452a10', 12);
    // pyramidal shingle roof + finial
    const roof = path('M36 226 L256 30 L476 226 L412 252 L256 104 ' +
                      'L100 252 Z',
      linear(50, 40, 460, 240, '#6e4a2a', '#3c2712'), INK, 11);
    pigment(c, roof, 50, 40, 412, 200, 1800, seed + 9,
      'rgba(24,14,6,.25)', 'rgba(230,190,130,.16)');
    line('M256 30 L256 -6', '#452a10', 10);
    oval(256, 4, 12, 12, '#d9a441', INK, 5);
    return map;
  }
  function barrelTexture(seed) {
    const { ctx: c, map } = sheet(320, 448, 320);
    const { path, oval, linear } = artist(c);
    const body = path(
      'M64 26 Q30 224 64 422 L256 422 Q290 224 256 26 Z',
      linear(40, 0, 280, 0, '#6e4520', '#a9763e', '#54330f'), INK, 11);
    furStrokes(c, body, 36, 26, 248, 396, 700, seed,
      ['rgba(46,28,10,.45)', 'rgba(230,190,130,.34)'], 70, Math.PI / 2);
    for (let i = 1; i < 6; i++) {            // stave seams
      const x = 52 + i * 36;
      c.strokeStyle = 'rgba(40,24,10,.55)';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x, 30);
      c.quadraticCurveTo(x + (i < 3 ? -14 : 14), 224, x, 418);
      c.stroke();
    }
    oval(160, 28, 98, 24, '#c9a45c', INK, 9);          // lid
    oval(160, 28, 62, 14, 'none', '#8a5f34', 6);
    for (const y of [92, 224, 356]) {                  // iron hoops
      path(`M40 ${y} Q160 ${y + 26} 280 ${y} L280 ${y + 30} ` +
           `Q160 ${y + 56} 40 ${y + 30} Z`, '#33383f', INK, 7);
      for (let x = 76; x < 280; x += 52) {
        oval(x, y + 24, 6, 6, '#8a8f96');
      }
    }
    return map;
  }
  function crateTexture(seed) {
    const { ctx: c, map } = sheet(384, 384, 384);
    const { path, line, linear } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 4; i++) {
      const y = i * 96, tone = 0.9 + r() * 0.2;
      const plank = path(`M8 ${y + 6} L376 ${y + 6} L376 ${y + 90} ` +
                         `L8 ${y + 90} Z`,
        linear(8, y, 8, y + 96,
          `rgb(${(158 * tone) | 0},${(112 * tone) | 0},62)`,
          `rgb(${(118 * tone) | 0},${(80 * tone) | 0},42)`), INK, 8);
      furStrokes(c, plank, 8, y, 368, 96, 240, seed + i * 13,
        ['rgba(46,28,10,.4)', 'rgba(230,190,130,.3)'], 80, 0.05);
    }
    for (const x of [8, 316]) {              // corner battens
      path(`M${x} 4 L${x + 60} 4 L${x + 60} 380 L${x} 380 Z`,
        linear(x, 0, x + 60, 0, '#7d5026', '#54330f'), INK, 8);
    }
    line('M68 356 L316 28', '#6e4520', 34);  // diagonal brace
    line('M68 356 L316 28', INK, 4);
    for (const [x, y] of [[38, 38], [346, 38], [38, 346], [346, 346]]) {
      c.fillStyle = '#241608';
      c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill();
    }
    return map;
  }
  function woodpileTexture(seed) {
    const { ctx: c, map } = sheet(640, 384, 640);
    const { oval } = artist(c);
    const r = random(seed);
    const rows = [6, 5, 4];
    rows.forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        const x = 70 + i * 100 + row * 50 + (r() - 0.5) * 10;
        const y = 316 - row * 92 + (r() - 0.5) * 8;
        oval(x, y, 52, 50, '#4e2f12', INK, 8);
        oval(x, y, 42, 40, '#d9b06e');
        for (let k = 3; k > 0; k--) {
          oval(x, y, k * 12, k * 11, 'none',
            k % 2 ? '#a9763e' : '#e8c98f', 5);
        }
        oval(x, y, 5, 5, '#8a5f34');
      }
    });
    return map;
  }
  function pennantTexture() {
    const { ctx: c, map } = sheet(384, 128, 384);
    const { path, line, linear } = artist(c);
    const flag = path('M8 14 L368 52 Q300 72 368 92 L8 118 Z',
      linear(8, 14, 8, 118, '#b84a32', '#8e3423', '#6e281a'), INK, 8);
    pigment(c, flag, 8, 14, 360, 104, 900, 3401,
      'rgba(40,10,6,.25)', 'rgba(255,200,160,.18)');
    line('M30 30 L330 60 M30 102 L330 80', 'rgba(255,220,180,.4)', 5);
    return map;
  }

  /* Hugh continuity overlays: splint on the broken (right) leg +
     dirt wear on the coat. Positioned from the same hip/foot targets
     handed to Cast.pose, so they track every beat exactly. */
  function makeHughOverlays(root) {
    const splint = overlay(splintTexture(), 0.135, 0.46, root, 1.6);
    const dirt = overlay(dirtWearTexture(), 0.56, 0.5, root, 1.1);
    return {
      update(hx, hipY, lean, feet, seatedAmt) {
        const hip = [hx + 0.11 + lean * 0.5, hipY + 0.02];
        const foot = [hx + feet[1][0] * (1 - 0.25 * seatedAmt),
                      Math.max(feet[1][1], 0.045)];
        const mx = mix(hip[0], foot[0], 0.58) + 0.05;
        const my = mix(hip[1], foot[1], 0.58);
        splint.position.set(mx, my, 0.055 + 0.3 * seatedAmt);
        splint.rotation.z = Math.atan2(foot[0] - hip[0],
                                       hip[1] - foot[1]) * 0.85;
        const squash = 1 - 0.3 * seatedAmt;
        dirt.position.set(hx + lean * 0.5, hipY + 0.1, 0.028);
        dirt.scale.set(1 + 0.08 * seatedAmt, squash, 1);
      },
      setVisible(v) { splint.visible = v; dirt.visible = v; },
    };
  }
  const seatedOf = hipY => {
    const raw = clamp((0.55 - hipY) / 0.35);
    return raw * raw * (3 - 2 * raw);
  };
  /* Crutch placement: fork grip tangent to the black circle hand
     (shaft centre offset by hand radius + shaft half-width, like the
     rifle grip in worlds.js), tip planted at tipXY. */
  function placeCrutch(crutch, handXY, tipXY, z = 0.1) {
    // Grip wrap sits at texture y~278/1024, i.e. 0.286 above panel
    // centre at scale 1; grip->tip spans 0.877. Solve centre/scale so
    // the wrap lands exactly on the hand and the tip exactly planted.
    const dx = tipXY[0] - handXY[0], dy = tipXY[1] - handXY[1];
    const len = Math.max(Math.hypot(dx, dy), 0.2);
    const scale = len / 0.877;
    const ax = dx / len, ay = dy / len;      // down-shaft axis
    const px = -ay, py = ax;                 // screen-plane perp
    const side = px >= 0 ? 1 : -1;
    const off = 0.075 * side;                // tangent to hand circle
    crutch.position.set(
      handXY[0] + ax * 0.286 * scale + px * off,
      handXY[1] + ay * 0.286 * scale + py * off, z);
    crutch.rotation.set(0, 0, Math.atan2(dx, -dy));
    crutch.scale.set(1, scale, 1);
  }
  function makeChecks(getLast) {
    return camera => {
      const last = getLast();
      const face = last.face.clone().project(camera);
      const hands = last.hands.map(h => h.clone().project(camera));
      const out = {
        face: { x: face.x, y: face.y, z: face.z },
        hands: hands.map(h => ({ x: h.x, y: h.y, z: h.z })),
        contactError: last.contactError,
        plant: last.plant,
      };
      if (last.extra) {
        out.extra = {};
        for (const [k, v] of Object.entries(last.extra)) {
          if (v && v.isVector3) {
            const p = v.clone().project(camera);
            out.extra[k] = { x: p.x, y: p.y, z: p.z };
          } else out.extra[k] = v;
        }
      }
      return out;
    };
  }

  /* ================================================================
     RIVER — reached a river, built a raft (54.93-56.93), climbed
     aboard + floated downstream to Fort Kiowa (57.30-61.06),
     "Alive." (61.47-62.10), tail hold to 62.58.
     ================================================================ */
  function buildRiver(scene) {
    const root = bundle(scene, 0, 0, 0, 'world-river');
    skyDome(root, ['#1f7fd0', [0.35, '#2b9be0'], [0.62, '#4db8f0'],
                   [0.8, '#8fd4f7'], [0.92, '#cdeeda'], '#eaf7df'],
            1520, 600, true);
    lights(root, 0xfff2d8, V(-4.5, 7.5, 5), 0xcfeaff, 0x3a7a6a);

    /* Analytic riverbank: far bank rises behind the channel; the
       gravel bar Hugh builds on is flat y=0 at his z=0 lane (matching
       Wilderness.ground there) and slopes into the shallows. */
    const bankH = (x, z) =>
      -0.2 + 1.25 * ease(-1.7, -5.2, z) +
      0.14 * Math.sin(x * 0.5 + 1.2) * ease(-2.4, -6, z) +
      0.3 * ease(-7, -13, z);
    const barH = (x, z) => {
      const r = Math.hypot((x + 0.15) / 2.5, (z + 0.5) / 1.45);
      return -0.24 + 0.24 * (1 - ease(0.45, 1.0, r));
    };

    // Water: painted texture plane, offset scrolled by current flow.
    const waterMap = waterTexture();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(64, 30),
      new THREE.MeshPhongMaterial({
        map: waterMap, shininess: 70, specular: 0x9fd8e8,
      }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.17, 1.5);
    water.receiveShadow = true;
    root.add(water);

    // Far bank terrain + gravel bar (bar leaves with the parallax).
    const bankMap = groundTexture(4101, '#3f8f2a',
      ['rgba(38,110,28,.22)', 'rgba(96,178,58,.2)',
       'rgba(52,132,36,.22)', 'rgba(112,96,44,.14)'],
      ['rgba(96,72,36,.3)', 'rgba(210,190,120,.22)'], true);
    bankMap.repeat.set(16, 5);
    terrain(root, 64, 13, 96, 36, 0, -8.2, bankH, bankMap, (col, x, z) => {
      col.set('#ffffff').lerp(new THREE.Color('#b9d9a8'),
        clamp(Math.hypot(x, z + 2) / 26));
      if (z > -2.6) col.lerp(new THREE.Color('#c9b489'),
        ease(-1.7, -2.6, z) * 0.55);        // sandy waterline
    });
    const barGroup = bundle(root, 0, 0, 0, 'gravel-bar');
    const gravelMap = groundTexture(4201, '#b3a37e',
      ['rgba(140,124,88,.4)', 'rgba(196,178,138,.4)',
       'rgba(112,96,64,.35)', 'rgba(90,120,60,.22)'],
      ['rgba(80,68,44,.5)', 'rgba(230,220,190,.5)',
       'rgba(120,110,90,.5)'], false);
    gravelMap.repeat.set(5, 3);
    {
      const geo = new THREE.CircleGeometry(1, 56);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = [];
      const col = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i) * 2.9 - 0.15;
        const z = pos.getZ(i) * 1.65 - 0.5;
        pos.setXYZ(i, x, barH(x, z), z);
        col.set('#ffffff');
        if (barH(x, z) < -0.13) col.lerp(new THREE.Color('#7d8a72'), 0.55);
        colors.push(col.r, col.g, col.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const bar = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
        map: gravelMap, shininess: 0, vertexColors: true,
      }));
      bar.receiveShadow = true;
      barGroup.add(bar);
    }

    /* Parallax scatter: far-bank trees/bushes/reeds recycle past as
       the raft floats; sparse low foreground reeds at the corners
       only — the bottom of frame stays water, not grass. */
    const treeMats = [0, 1].map(k =>
      new THREE.MeshBasicMaterial({
        map: coniferTexture(4301 + k * 137,
          k ? ['#2e6b3e', '#1f522e', '#143a20']
            : ['#35784a', '#265c36', '#183f24']),
        alphaTest: 0.32, side: THREE.DoubleSide, fog: true,
      }));
    const bushMap = bushTexture(4401);
    const reedMap = reedTexture(4501);
    const tuftMap = tuftTexture(4601);
    const rockMap = rockTexture(4701);
    const scatter = [];
    function addScatter(map, mat, baseX, z, w, h, yBase, speed, range) {
      const m = mat
        ? new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
        : card(map, w, h, root);
      m.position.set(baseX, yBase + h / 2, z);
      if (mat) root.add(m);
      scatter.push({ m, baseX, z, yBase, h, speed, range });
      return m;
    }
    const sr = random(4801);
    for (let i = 0; i < 30; i++) {           // far-bank pines
      const z = -4.2 - sr() * 5.0, h = 1.9 + sr() * 1.9;
      addScatter(null, treeMats[i % 2], -15 + sr() * 30, z,
                 h * 0.52, h, bankH(0, z) - 0.08, 0.82, 30);
    }
    for (let i = 0; i < 16; i++) {           // bank bushes
      const z = -2.3 - sr() * 1.6, h = 0.55 + sr() * 0.5;
      addScatter(bushMap, null, -14 + sr() * 28, z, h * 1.35, h,
                 bankH(0, z) - 0.04, 0.93, 28);
    }
    for (let i = 0; i < 15; i++) {           // waterline reeds
      const h = 0.42 + sr() * 0.34;
      addScatter(reedMap, null, -13 + sr() * 26, -1.78 - sr() * 0.25,
                 h * 0.75, h, -0.2, 1.0, 26);
    }
    for (let i = 0; i < 4; i++) {            // foreground corner reeds
      const side = i % 2 ? 1 : -1;
      const h = 0.34 + sr() * 0.22;
      addScatter(reedMap, null, side * (5.5 + sr() * 2.0),
                 2.6 + sr() * 0.6, h * 0.75, h, -0.2, 1.25, 16);
    }
    // Bar dressing: rocks + sparse tufts ride away with the bar.
    for (let i = 0; i < 5; i++) {
      const x = (i % 2 ? 1 : -1) * (1.5 + sr() * 0.9);
      const z = -1.5 + sr() * 0.9;
      const s = 0.2 + sr() * 0.24;
      card(rockMap, s * 1.5, s, barGroup, x, barH(x, z) + s * 0.42, z,
           true);
    }
    for (let i = 0; i < 9; i++) {
      const x = -2.3 + sr() * 4.6, z = -1.7 + sr() * 1.1;
      const s = 0.26 + sr() * 0.22;
      card(tuftMap, s * 1.5, s, barGroup, x, barH(x, z) + s * 0.44, z);
    }

    /* Current streaks: painted alpha streaks lying on the water,
       recycled by flow distance (frame-pure). */
    const streakMap = streakTexture();
    const streaks = [];
    for (let i = 0; i < 38; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.09),
        new THREE.MeshBasicMaterial({
          map: streakMap, transparent: true, depthWrite: false,
          opacity: 0.32 + sr() * 0.3, fog: true,
        }));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = -1;
      const z = -1.55 + sr() * 4.4;
      m.position.set(0, -0.152, z);
      m.scale.set(0.55 + sr() * 0.95, 1, 1);
      root.add(m);
      streaks.push({ m, baseX: -8 + sr() * 16, speed: 0.9 + sr() * 0.5 });
    }

    /* Distant Fort Kiowa on the far bank: palisade + watchtower +
       cabin roofs, grows as the raft approaches downstream. */
    const fortFar = bundle(root, 9.5, 0, -8.6, 'fort-kiowa-distant');
    {
      const baseY = bankH(0, -8.6);
      const farPal = palisadeTexture(4901);
      farPal.repeat.set(1.35, 1);
      card(farPal, 7.4, 2.3, fortFar, 0, baseY + 1.12, 0);
      card(towerTexture(4951), 1.7, 3.4, fortFar, 2.2, baseY + 2.6, -0.7);
      card(cabinTexture(4971, 0), 3.0, 2.25, fortFar, -1.9,
           baseY + 2.0, -1.1);
      card(cabinTexture(4981, 1), 2.5, 1.9, fortFar, 0.6,
           baseY + 1.85, -1.4);
    }

    /* ---- raft: six painted logs, cross poles, rope lashings ---- */
    const raft = bundle(root, 0.35, 0, -0.05, 'raft');
    const logTopMap = (() => {
      // Cylindrical read: dark flanks, lit crown, grain along length.
      const { ctx: c, map } = sheet(256, 512, 256);
      const { path, linear } = artist(c);
      const body = path('M0 0 L256 0 L256 512 L0 512 Z',
        linear(0, 0, 256, 0, '#452a10', '#7d5026', '#a9763e',
               '#7d5026', '#452a10'));
      furStrokes(c, body, 0, 0, 256, 512, 1100, 5001,
        ['rgba(46,28,10,.5)', 'rgba(232,201,143,.4)'], 90, Math.PI / 2);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(1, 2);
      return map;
    })();
    const logEndMap = logEndTexture(5051);
    const ropeMap = ropeTexture();
    const LOG_N = 6, LOG_W = 0.25, RAFT_D = 1.52;
    const logs = [];
    // Scattered driftwood starts on the bar (raft-local offsets).
    // Driftwood gathered in slot order along the bar (x monotonic),
    // so Hugh's hauling rope sweeps left-to-right log by log.
    const scatterStart = [
      [-1.15, 0.02, -0.7, 0.38], [-0.85, 0.05, -0.18, -0.28],
      [-0.45, 0.02, -0.85, 0.2], [0.05, 0.04, -0.3, -0.4],
      [0.45, 0.08, -0.75, 0.1], [0.8, 0.09, -0.25, 0.28],
    ];
    for (let i = 0; i < LOG_N; i++) {
      const g = bundle(raft, 0, 0, 0, `raft-log-${i}`);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(LOG_W, RAFT_D),
        new THREE.MeshPhongMaterial({ map: logTopMap, shininess: 4 }));
      top.rotation.x = -Math.PI / 2;
      top.position.y = 0.0;
      top.receiveShadow = true;
      g.add(top);
      const sideMat = new THREE.MeshPhongMaterial({
        map: logTopMap, shininess: 4,
      });
      for (const s of [-1, 1]) {             // log flanks down to water
        const flank = new THREE.Mesh(
          new THREE.PlaneGeometry(RAFT_D, 0.24), sideMat);
        flank.rotation.y = s * Math.PI / 2;
        flank.position.set(s * LOG_W / 2, -0.12, 0);
        g.add(flank);
      }
      const endF = card(logEndMap, LOG_W + 0.02, 0.26, g, 0, -0.12,
                        RAFT_D / 2);
      const endB = card(logEndMap, LOG_W + 0.02, 0.26, g, 0, -0.12,
                        -RAFT_D / 2);
      endB.rotation.y = Math.PI;
      logs.push({ g, slotX: -0.625 + i * LOG_W, start: scatterStart[i],
                  bindT: 55.82 + i * 0.11 });
    }
    const crossPoles = [], lashings = [];
    for (const z of [-0.52, 0.52]) {
      const poleGeo = new THREE.CylinderGeometry(0.042, 0.042, 1.66, 12);
      const pole = new THREE.Mesh(poleGeo, new THREE.MeshPhongMaterial({
        map: barkTexture(5101, '#7d5026', '#452a10', '#a9763e'),
        shininess: 4,
      }));
      pole.rotation.z = Math.PI / 2;
      pole.position.set(0, 0.038, z);
      pole.castShadow = true;
      raft.add(pole);
      crossPoles.push(pole);
      for (let i = 0; i < LOG_N; i++) {
        const wrap = new THREE.Mesh(
          new THREE.TorusGeometry(0.062, 0.02, 8, 18),
          new THREE.MeshPhongMaterial({ map: ropeMap, shininess: 2 }));
        wrap.rotation.y = Math.PI / 2;
        wrap.position.set(-0.625 + i * LOG_W, 0.01, z);
        wrap.castShadow = true;
        raft.add(wrap);
        lashings.push({ wrap, t0: 56.52 + i * 0.05 + (z > 0 ? 0.03 : 0),
                        slotX: -0.625 + i * LOG_W, z });
      }
    }
    const raftShadow = blobShadow(root, () => -0.155, 2.0, 1.7, 0.5);

    /* ---- Hugh + crutch + pole ---- */
    const hugh = Cast.makeHugh();
    root.add(hugh.root);
    const overlays = makeHughOverlays(root);
    const crutch = overlay(crutchTexture(), 0.34, 1.25, root, 1.75);
    const paddle = bundle(root, 0, 0, 0, 'paddle');
    {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.034, 1.24, 12),
        new THREE.MeshPhongMaterial({
          map: barkTexture(5201, '#8a6238', '#54330f', '#c9a45c'),
          shininess: 6,
        }));
      shaft.castShadow = true;
      shaft.renderOrder = 1.75;
      paddle.add(shaft);
      // Painted leaf blade at the lower end (local y -0.78).
      const { ctx: c, map } = sheet(192, 448, 192);
      const { path, line, linear } = artist(c);
      const blade = path(
        'M96 8 Q168 120 160 300 Q152 410 96 440 Q40 410 32 300 ' +
        'Q24 120 96 8 Z',
        linear(30, 0, 162, 0, '#6e4520', '#a9763e', '#c9a45c',
               '#6e4520'), INK, 9);
      furStrokes(c, blade, 30, 10, 132, 424, 420, 5251,
        ['rgba(46,28,10,.45)', 'rgba(232,201,143,.4)'], 70, Math.PI / 2);
      line('M96 30 L96 420', 'rgba(52,32,14,.6)', 8);
      const bladeCard = overlay(map, 0.21, 0.49, paddle, 1.75);
      bladeCard.position.set(0, -0.78, 0.01);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10),
        new THREE.MeshPhongMaterial({ color: 0x6e4520, shininess: 8 }));
      knob.position.y = 0.64;
      knob.renderOrder = 1.75;
      paddle.add(knob);
    }
    const pole = paddle;   // placement code below drives the group
    // Rope coil left on the bar (era prop, leaves with the bar).
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 24),
      new THREE.MeshPhongMaterial({ map: ropeMap, shininess: 2 }));
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-0.82, 0.03, 0.55);
    coil.castShadow = true;
    barGroup.add(coil);

    /* Hauling/lashing rope: two painted-rope segments, log-or-wrap
       -> right hand -> left hand, so every log and lashing moves
       only while Hugh's black circle hands grip the rope to it. */
    const pullRope = [0, 1].map(() => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.017, 1, 8),
        new THREE.MeshPhongMaterial({
          map: ropeMap, shininess: 2, transparent: true, opacity: 0,
        }));
      m.renderOrder = 1.8;
      m.visible = false;
      root.add(m);
      return m;
    });
    function layRope(seg, a, b, opacity) {
      const d = b.clone().sub(a);
      const len = Math.max(d.length(), 0.001);
      seg.visible = opacity > 0.02;
      seg.material.opacity = opacity;
      seg.position.copy(a).addScaledVector(d, 0.5);
      seg.scale.set(1, len, 1);
      seg.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    }

    /* Splash sprites: analytic arcs at pole tip + raft bow corners. */
    const dotMap = softDotTexture();
    const splashes = [];
    for (let i = 0; i < 30; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: dotMap, color: 0xeafcff, transparent: true, opacity: 0,
        depthWrite: false,
      }));
      m.renderOrder = 20;
      m.visible = false;
      root.add(m);
      splashes.push({ m, ph: sr(), a: sr() * TAU, v: 0.4 + sr() * 0.9,
                      up: 0.7 + sr() * 1.1, sz: 0.05 + sr() * 0.09,
                      kind: i % 3 });
    }

    /* Structures dressing: rapids rocks + foam collars, far-bank
       snags, wake/bow foam trailing the raft. Edge-of-frame only;
       this world keeps its own water, banks, raft, and pose. */
    const structRiver = typeof Structures !== 'undefined'
      ? Structures.build(root, 'river', { dressingOnly: true }) : null;

    let last = { face: V(), hands: [V(), V()], contactError: 0, plant: 0 };

    function pose(beat, camera) {
      const t = clamp(beat.t, 54.93, 62.58);
      /* Per-shot visibility reset. */
      crutch.visible = true;
      pole.visible = false;  // paddle
      for (const seg of pullRope) seg.visible = false;
      overlays.setVisible(true);
      for (const s of splashes) s.m.visible = false;

      /* Downstream travel: world slides past once aboard. */
      const travel = keys(t, 54.93, 0, 57.3, 0, 58.45, 0.35,
                          61.06, 7.6, 62.58, 9.2);
      const flow = travel + Math.max(0, t - 54.93) * 0.55;
      waterMap.offset.x = -flow * 0.045;
      barGroup.position.x = -travel;
      barGroup.visible = travel < 6.5;
      for (const s of scatter) {
        s.m.position.x = wrapX(s.baseX - travel * s.speed, s.range);
        s.m.position.y = s.yBase + s.h / 2;
        s.m.visible = true;
      }
      for (const s of streaks) {
        s.m.position.x = wrapX(s.baseX - flow * s.speed, 16);
        s.m.visible = true;
      }
      // Fort Kiowa grows on the far bank as he floats toward it.
      fortFar.position.x = keys(t, 54.93, 11.5, 58.45, 6.6,
                                59.3, 4.35, 60.21, 3.45, 61.06, 2.85,
                                62.58, 2.6);
      const fortScale = keys(t, 58.45, 0.82, 61.06, 1.12, 62.58, 1.2);
      fortFar.scale.setScalar(fortScale);
      fortFar.visible = true;

      /* Raft: builds at the bar edge, nudges into the current,
         bobs/rolls gently once afloat. Deck top stays y≈0 so Hugh's
         feet/seat contact is exact against the log tops. */
      const raftX = keys(t, 54.93, 0.35, 58.21, 0.35, 61.06, 0.17,
                         62.58, 0.15);
      const raftZ = keys(t, 54.93, -0.08, 56.93, -0.08, 57.3, 0.02,
                         58.21, 0.1, 62.58, 0.1);
      const afloat = ease(57.3, 58.45, t);
      const motion = typeof Structures !== 'undefined'
        ? Structures.raftMotion(t, afloat)
        : { bob: afloat * Math.sin(t * 2.1) * 0.014,
            roll: afloat * Math.sin(t * 1.7 + 0.6) * 0.022,
            pitch: afloat * Math.sin(t * 1.35) * 0.018 };
      const bob = motion.bob;
      raft.position.set(raftX, bob, raftZ);
      raft.rotation.z = motion.roll;
      raft.rotation.x = motion.pitch;
      raftShadow(raftX, raftZ, 0.35 + 0.65 * afloat);
      if (structRiver) {
        structRiver.update(t, { travel, afloat, raftX, raftZ });
      }
      // Logs slide/bind into slots during "built a raft".
      for (const log of logs) {
        const u = ease(log.bindT, log.bindT + 0.36, t);
        const [sx, sy, sz, srot] = log.start;
        log.g.position.set(
          mix(sx, log.slotX, u),
          mix(sy, 0, u) + Math.sin(u * Math.PI) * 0.04,
          mix(sz, 0, u));
        log.g.rotation.y = srot * (1 - u);
        log.g.visible = true;
        log.curX = raftX + log.g.position.x;
        log.curY = log.g.position.y;
      }
      // Cross poles are laid on, not grown: they slide in from
      // Hugh's side, tilted, and settle onto the logs.
      const bindAll = ease(56.42, 56.68, t);
      for (const p of crossPoles) {
        p.visible = bindAll > 0.02;
        p.position.set(-(1 - bindAll) * 0.45,
                       0.038 + (1 - bindAll) * 0.2, p.position.z);
        p.rotation.z = Math.PI / 2 + (1 - bindAll) * 0.3;
        p.scale.set(1, 1, 1);
      }
      for (const l of lashings) {
        const u = ease(l.t0, l.t0 + 0.18, t);
        l.wrap.visible = u > 0.02;
        l.wrap.scale.setScalar(Math.max(u, 0.001));
        // Wrap slides along the pole into its slot as he pulls.
        l.wrap.position.set(l.slotX - (1 - u) * 0.14, 0.01, l.z);
      }

      /* ---- Hugh choreography ---- */
      const limpIn = ease(54.93, 55.78, t);
      const kneel = ease(55.72, 56.05, t) * (1 - ease(56.93, 57.3, t));
      const climb = ease(57.3, 58.21, t);
      const aboard = ease(57.85, 58.21, t);
      const alive = ease(61.47, 62.1, t);
      const hx = keys(t, 54.93, -0.92, 55.78, -0.28, 56.93, -0.28,
                      57.3, -0.24, 57.85, 0.02, 58.21, raftX - 0.05,
                      61.06, 0.12, 62.58, 0.1);
      // Limp gait while approaching (bad right leg drags, crutch bears
      // weight); pole-stroke sway once afloat; breathing on "Alive."
      const gait = (t - 54.93) * 5.6;
      const limping = (1 - kneel) * (1 - climb) *
        pulse(t, 54.93, 55.1, 55.85);
      const strokePh = (t - 58.35) * (TAU / 1.18);
      const poling = ease(58.3, 58.6, t) * (1 - ease(60.75, 61.1, t));
      const breath = Math.sin(t * 2.4) * 0.012 * (0.4 + alive);
      let hipY = keys(t, 54.93, 0.74, 55.78, 0.74, 56.05, 0.42,
                      56.75, 0.42, 56.93, 0.52, 57.3, 0.73, 57.8, 0.56,
                      58.21, 0.33, 61.06, 0.34, 61.47, 0.36, 62.1, 0.45,
                      62.58, 0.45);
      hipY += limping * (Math.abs(Math.sin(gait)) * 0.03 - 0.02)
        + poling * Math.sin(strokePh) * 0.016
        + aboard * bob + breath * aboard;
      const pull = pulse(t, 56.62, 56.85, 57.05);   // rope pulled taut
      const lean = keys(t, 54.93, 0.05, 55.78, 0.04, 56.05, -0.03,
                        56.93, -0.02, 57.3, 0.03, 58.21, -0.01,
                        62.58, 0)
        + limping * Math.sin(gait) * 0.02 - pull * 0.05
        + poling * Math.cos(strokePh) * 0.025;

      /* Hands: crutch grip -> hauling rope log by log -> laying
         cross poles -> lashing wraps (hands on rope/log throughout)
         -> deck press climbing aboard -> paddle -> lap, "Alive."
         Cast forces left hand x<0<right hand x, so grip points are
         sign-clamped and the rope is laid through the clamped
         points: contact is exact by construction. */
      const tug = Math.sin((t - 55.82) * (TAU / 0.33));
      let ropePts = null;   // [target, rightHand, leftHand] world xy
      const gripHands = pt => {
        const dist = Math.hypot(pt[0] - hx, pt[1] - 0.3);
        const lift = mix(0.1, 0.36, clamp(dist / 0.95));
        let r = lerp2(pt, [hx + 0.2, lift], 0.52);
        let l = lerp2(pt, [hx - 0.24, lift + 0.08], 0.8);
        r = [hx + Math.max(0.09, r[0] - hx + tug * 0.035),
             Math.max(0.085, r[1] + Math.abs(tug) * 0.02)];
        l = [hx - Math.max(0.05, hx - l[0] - tug * 0.045),
             Math.max(0.085, l[1])];
        ropePts = [pt, r, l];
        return [[l[0] - hx, l[1]], [r[0] - hx, r[1]]];
      };
      // Active log = latest started; rope target blends across the
      // switch so hands sweep instead of snapping between logs.
      let ai = 0;
      logs.forEach((log, i) => { if (t >= log.bindT) ai = i; });
      const logPt = i => [logs[i].curX,
                          Math.max(0.07, logs[i].curY + 0.07)];
      let haulPt = logPt(ai);
      if (ai > 0) {
        const sw = ease(logs[ai].bindT, logs[ai].bindT + 0.07, t);
        haulPt = lerp2(logPt(ai - 1), haulPt, sw);
      }
      const haulHands = gripHands(haulPt);
      // Lashing: right hand works the front wrap (circling it when
      // in reach, hauling its rope tail when far), left hand presses
      // the logs steady / holds the tail. Wrap target blends too.
      let wi = 0;
      for (let i = 0; i < LOG_N; i++) {
        if (t >= 56.55 + i * 0.05) wi = i;
      }
      const wrapPt = i => [raftX - 0.625 + i * LOG_W, 0.1];
      let lashPt = wrapPt(wi);
      if (wi > 0) {
        const sw = ease(56.55 + wi * 0.05, 56.59 + wi * 0.05, t);
        lashPt = lerp2(wrapPt(wi - 1), lashPt, sw);
      }
      const lashPh = (t - 56.5) * (TAU / 0.35);
      let lashHands;
      if (lashPt[0] - hx < 0.72) {
        const r = [hx + Math.max(0.09, lashPt[0] - hx +
                     Math.cos(lashPh) * 0.04),
                   Math.max(0.075, lashPt[1] + Math.sin(lashPh) * 0.035)];
        const l = [hx - Math.max(0.04, hx - (lashPt[0] - 0.27) +
                     Math.cos(lashPh + Math.PI) * 0.03),
                   0.085 + Math.abs(Math.sin(lashPh)) * 0.015];
        ropePts = [lashPt, r, l];
        lashHands = [[l[0] - hx, l[1]], [r[0] - hx, r[1]]];
      } else {
        lashHands = gripHands(lashPt);
      }
      // Laying the front cross pole: right hand on the pole shaft,
      // left hand pressing the leftmost log, blending into lashing.
      const poleLayHands = [
        [-Math.max(0.04, hx - (raftX - 0.62)), 0.085],
        [Math.max(0.09, raftX - 0.55 + bindAll * 0.3 - hx),
         0.12 + (1 - bindAll) * 0.18],
      ];
      const layAmt = ease(56.42, 56.55, t) *
        (1 - ease(56.58, 56.72, t));
      const workHands = t < 56.5 ? haulHands
        : lashHands.map((h, k) => lerp2(h, poleLayHands[k], layAmt));
      if (t >= 56.5 && layAmt > 0.5) {
        ropePts = [[raftX - 0.55 + bindAll * 0.3,
                    0.1 + (1 - bindAll) * 0.18],
                   [hx + workHands[1][0], workHands[1][1]],
                   [hx + workHands[0][0], workHands[0][1]]];
      }
      const buildAmt = typeof Structures !== 'undefined'
        ? Structures.lashingStage(t).buildAmt
        : ease(55.78, 55.9, t) * (1 - ease(56.88, 57.02, t));
      const poleHands = [
        [-0.36, 0.5],                        // left hand rests on knee
        [0.52 + Math.cos(strokePh) * 0.11,   // right hand paddles
         0.9 + Math.sin(strokePh) * 0.14],
      ];
      let hands = trackPts(t, [
        [54.93, [[-0.42, 0.8], [0.44, 0.94]]],
        [55.78, [[-0.42, 0.78], [0.44, 0.94]]],
        [56.05, [[-0.3, 0.2], [0.4, 0.24]]],   // reach to the logs
        [56.9, [[-0.3, 0.18], [0.42, 0.3]]],   // push off the deck
        [57.3, [[-0.4, 0.72], [0.45, 0.9]]],
        [57.8, [[-0.2, 0.1], [0.55, 0.1]]],    // deck press
        [58.21, poleHands],
        [61.06, poleHands],
        [61.47, [[-0.26, 0.37], [0.28, 0.39]]],
        [62.58, [[-0.26, 0.39], [0.28, 0.41]]],
      ]);
      if (buildAmt > 0) {
        hands = hands.map((h, k) => lerp2(h, workHands[k], buildAmt));
      }
      // Climb aboard: both hands press the log deck (world-fixed
      // points on the raft) while his weight shifts over it.
      const pressAmt = ease(57.45, 57.75, t) *
        (1 - ease(58.0, 58.25, t));
      if (pressAmt > 0) {
        const deck = [
          [-Math.max(0.04, hx - (raftX - 0.48)), 0.075 + bob],
          [Math.max(0.09, raftX + 0.3 - hx), 0.075 + bob],
        ];
        hands = hands.map((h, k) => lerp2(h, deck[k], pressAmt));
      }
      if (poling > 0.5) hands = poleHands;
      hands = hands.map(h => [h[0], h[1] + aboard * bob]);
      const feet = trackPts(t, [
        [54.93, [[-0.24, 0.05], [0.2, 0.05]]],
        [55.78, [[-0.26, 0.05], [0.24, 0.05]]],
        [56.05, [[-0.3, 0.05], [0.34, 0.05]]],   // kneel: one knee down
        [56.93, [[-0.3, 0.05], [0.34, 0.05]]],
        [57.3, [[-0.26, 0.05], [0.26, 0.05]]],
        [57.8, [[-0.3, 0.05], [0.32, 0.06]]],    // step onto the deck
        [58.21, [[-0.24, 0.06], [0.22, 0.06]]],  // seated on logs
        [62.58, [[-0.24, 0.06], [0.22, 0.06]]],
      ]).map(f => [f[0], f[1] + aboard * bob]);
      const stepAmt = ease(57.45, 57.75, t);
      if (stepAmt > 0) {                     // right foot plants deck
        feet[1] = lerp2(feet[1],
          [Math.max(0.08, raftX + 0.3 - hx), 0.06 + bob], stepAmt);
      }
      const swingAmt = ease(57.85, 58.15, t);
      if (swingAmt > 0) {                    // left foot swings aboard
        feet[0] = lerp2(feet[0],
          [-Math.max(0.05, hx - (raftX - 0.32)), 0.06 + bob], swingAmt);
        feet[0][1] += Math.sin(swingAmt * Math.PI) * 0.12;
      }
      if (limping > 0.03) {                  // gait foot lifts
        feet[0][1] += Math.max(0, Math.sin(gait)) * 0.13 * limping;
        feet[1][1] += Math.max(0, Math.sin(gait + Math.PI)) *
          0.045 * limping;                   // splinted leg drags low
        hands[0][1] += Math.sin(gait) * 0.07 * limping;
        hands[1][0] += Math.cos(gait) * 0.07 * limping;
      }
      const plant = Math.max(
        ease(57.55, 57.85, t) * (1 - ease(58.0, 58.3, t)),  // deck press
        kneel * 0.0);
      const fear = keys(t, 54.93, 0.38, 55.94, 0.3, 56.93, 0.32,
                        57.79, 0.48, 58.45, 0.24, 61.06, 0.18,
                        61.47, 0.1, 62.1, 0.05, 62.58, 0.05);
      const state = hugh.pose({
        t, x: hx, hipY, lean,
        torsoTilt: limping * Math.sin(gait) * 0.045 + kneel * 0.03,
        headTilt: Math.sin(t * 1.9) * 0.02 - alive * 0.015,
        headX: keys(t, 54.93, 0.03, 56.05, 0, 58.21, 0.02, 62.58, 0.01),
        hands, feet, fear, plant,
        gaze: keys(t, 54.93, 0.35, 55.94, 0.3, 56.05, 0.15,
                   57.3, 0.3, 58.45, 0.55, 61.06, 0.65, 61.47, 0.4,
                   62.58, 0.3),
        down: kneel * 0.85 + climb * (1 - aboard) * 0.4,
        mouth: clamp(0.16 + limping * 0.22 + kneel * 0.14 +
                     poling * 0.12 + alive * 0.1),
        blink: blink(t, 55.6, 57.05, 59.4, 61.8) * (1 - fear * 0.5),
        yaw: keys(t, 54.93, 0.18, 56.05, 0.05, 58.45, 0.22, 62.58, 0.1),
      }, camera);
      overlays.update(hx, hipY, lean, feet, seatedOf(hipY));
      if (ropePts && buildAmt > 0.02) {
        const [pt, r, l] = ropePts;
        layRope(pullRope[0], V(pt[0], pt[1], raftZ + 0.52),
                V(r[0], r[1], 0.14), buildAmt);
        layRope(pullRope[1], V(r[0], r[1], 0.14),
                V(l[0], l[1], 0.14), buildAmt);
      }

      /* Crutch: in right hand while limping/standing, leaned on the
         logs while lashing, laid on the raft once aboard (front-left
         corner, clear of his legs). */
      const handR = [hx + hands[1][0], hands[1][1]];
      const gaitTip = [hx + 0.62 + Math.cos(gait) * 0.16 * limping,
                       0.02 + Math.max(0, Math.sin(gait + 0.9)) *
                         0.1 * limping];
      if (t < 55.85) {
        placeCrutch(crutch, handR, gaitTip);
      } else if (t < 56.95) {                // leaned on the bar, clear
        const u = ease(55.85, 56.1, t);
        placeCrutch(crutch,
          lerp2(handR, [-0.88, 0.74], u),
          lerp2(gaitTip, [-1.08, 0.02], u), 0.16);
      } else if (t < 57.45) {                // back in hand, stands
        const u = ease(56.95, 57.25, t);
        placeCrutch(crutch,
          lerp2([-0.88, 0.74], handR, u),
          lerp2([-1.08, 0.02], [hx + 0.6, 0.02], u), 0.14);
      } else {                               // laid on raft, hands free
        const u = ease(57.45, 57.85, t);
        const layHand = [raftX - 0.58, 0.1 + bob];
        const layTip = [raftX - 0.18, 0.07 + bob];
        placeCrutch(crutch, lerp2([0.27, 0.88], layHand, u),
          lerp2([0.36, 0.02], layTip, u), mix(0.14, 0.52, u));
      }

      /* Paddle: shaft tangent to the right black circle hand, blade
         dipping into the current right of the raft on each stroke;
         rests across the raft front for "Alive." Grip x mirrors the
         cast seated hand remap so the shaft truly meets the hand. */
      let poleTip = null, gripErr = 0;
      if (t > 58.05) {
        pole.visible = true;
        const seated = seatedOf(hipY);
        const gripX = Math.min(Math.abs(hands[1][0]),
          mix(Math.abs(hands[1][0]), 0.37, seated));
        const grip = V(hx + gripX, hands[1][1], 0.14);
        const tip = V(
          raftX + 0.72 + Math.sin(strokePh + 0.6) * 0.14,
          -0.24 + Math.max(0, Math.cos(strokePh)) * 0.17, 0.44);
        const rest = ease(61.06, 61.5, t);
        if (rest > 0) {
          grip.lerp(V(raftX - 0.62, 0.2 + bob, 0.6), rest);
          tip.lerp(V(raftX + 0.74, 0.1 + bob, 0.64), rest);
        }
        const axis = tip.clone().sub(grip).normalize();  // down-shaft
        const perp = V(axis.y, -axis.x, 0).normalize();
        if (perp.x < 0) perp.multiplyScalar(-1);
        // Grip local y +0.42; centre sits down-shaft of the hand,
        // offset tangent so the shaft edge touches the hand circle.
        pole.position.copy(grip)
          .addScaledVector(axis, 0.42)
          .addScaledVector(perp, 0.066 * (1 - rest));
        pole.quaternion.setFromUnitVectors(V(0, 1, 0),
          axis.clone().multiplyScalar(-1));
        pole.scale.setScalar(1);
        poleTip = tip;
        if (poling > 0.5) {
          const rel = grip.clone().sub(pole.position);
          const along = rel.dot(axis);
          const dist = rel.addScaledVector(axis, -along).length();
          gripErr = Math.abs(dist - 0.066);
        }
      }

      /* Splashes at the pole tip (stroke power) and raft bow. */
      const splashAmt = Math.max(poling *
        Math.max(0, Math.sin(strokePh - 0.6)), afloat * 0.35);
      if (splashAmt > 0.04 && poleTip) {
        for (const s of splashes) {
          const u = (t * 1.7 + s.ph) % 1;
          const origin = s.kind === 0
            ? poleTip
            : V(raftX + (s.kind === 1 ? -0.72 : 0.72), -0.14,
                raftZ + 0.72);
          s.m.visible = true;
          s.m.position.set(
            origin.x + Math.cos(s.a) * s.v * u * 0.35,
            Math.max(origin.y, -0.15) + s.up * u * 0.32 -
              0.55 * u * u,
            origin.z + Math.sin(s.a) * s.v * u * 0.2);
          const sc = s.sz * (0.6 + u * 1.6);
          s.m.scale.set(sc, sc, 1);
          s.m.material.opacity = 0.8 * splashAmt * (1 - u);
        }
      }

      /* Camera: smooth reframing dolly, fov 45. Build two-shot ->
         aboard follow -> gentle push-in on "Alive." */
      const camPos = V(
        keys(t, 54.93, -0.05, 56.05, 0.05, 56.93, 0.07, 58.21, 0.12,
             61.06, 0.1, 62.58, 0.08),
        keys(t, 54.93, 1.32, 56.05, 1.36, 56.93, 1.34, 58.21, 1.32,
             61.47, 1.28, 62.58, 1.26),
        keys(t, 54.93, 6.15, 56.05, 5.58, 56.93, 5.62, 58.21, 5.72,
             61.06, 5.62, 61.47, 5.42, 62.58, 5.35));
      const camAt = V(
        keys(t, 54.93, -0.12, 56.05, 0.03, 56.93, 0.05, 58.21, 0.08,
             62.58, 0.06),
        keys(t, 54.93, 0.98, 56.05, 0.96, 56.93, 0.95, 58.21, 0.94,
             61.47, 0.96, 62.58, 0.97),
        0);
      frameCamera(camera, camAt, camPos, 45);

      /* Contact audit: feet/seat vs deck or bar, crutch tip vs
         ground, pole grip tangent error, Hugh inside raft bounds. */
      let contactError = Math.max(state.contactError, gripErr);
      if (aboard > 0.98) {
        contactError = Math.max(contactError,
          Math.abs(feet[0][1] - bob - 0.06),
          Math.abs(hx - raftX) > 0.62 ? Math.abs(hx - raftX) - 0.62 : 0);
      }
      if (limping > 0.5) {
        contactError = Math.max(contactError,
          Math.abs(gaitTip[1] - 0.02) * (1 - limping));
      }
      last = {
        face: state.headWorld.clone(),
        hands: state.handWorld.map(h => h.clone()),
        contactError, plant,
        extra: {
          raft: V(raftX, 0, raftZ),
          poleTip: poleTip ? poleTip.clone() : V(0, -9, 0),
          fort: fortFar.position.clone(),
          travel, aboard, alive,
        },
      };
      if (scene) {
        scene.background = new THREE.Color(0x63c3f2);
        scene.fog = new THREE.Fog(0xa9d2e8, 9.5, 31);
      }
      return 0.82;   // caption sits on the water, clear of the raft
    }
    pose({ t: 54.93 }, new THREE.PerspectiveCamera(45, 9 / 16, 0.05, 160));
    return {
      name: 'river', root,
      props: ['raft', 'river', 'crutch', 'paddle', 'fort-kiowa-distant',
              'structures-rapids', 'structures-wake-foam'],
      captionY: 0.82, pose, checks: makeChecks(() => last),
    };
  }

  /* ================================================================
     FORT — companions shocked (62.58-65.65), the man left for dead
     crawled back to life (66.02-69.16), final hero hold to 69.329.
     ================================================================ */
  function buildFort(scene) {
    const root = bundle(scene, 0, 0, 0, 'world-fort');
    skyDome(root, ['#2b7fc4', [0.35, '#4aa3dc'], [0.62, '#7cc0ec'],
                   [0.8, '#b8dcf2'], [0.92, '#f2e3c2'], '#f7ecd2'],
            1400, 640, false);
    const sun = lights(root, 0xffe3b0, V(-5, 6.5, 5.5),
                       0xd8ecff, 0x8a6a42);

    /* Analytic yard: flat dirt at Hugh's lane (y=0, matching
       Wilderness.ground), gentle rise to the palisade base. */
    const yardH = (x, z) =>
      0.1 * ease(-2.2, -3.4, z) +
      0.05 * Math.sin(x * 0.8) * ease(2.2, 5, Math.abs(x)) +
      0.04 * Math.sin(z * 1.3 + x) * ease(2.5, 6, Math.abs(x));
    const yardMap = groundTexture(6101, '#a8845c',
      ['rgba(140,108,66,.2)', 'rgba(196,160,108,.18)',
       'rgba(112,84,50,.18)', 'rgba(90,110,60,.1)'],
      ['rgba(80,60,36,.5)', 'rgba(230,205,160,.45)',
       'rgba(120,104,80,.5)'], false);
    yardMap.repeat.set(22, 13);
    terrain(root, 44, 26, 88, 44, 0, -5, yardH, yardMap, (col, x, z) => {
      col.set('#ffffff');
      const worn = Math.hypot(x * 0.7, (z + 0.4) * 1.4);
      col.lerp(new THREE.Color('#e8d4ae'), (1 - ease(0.8, 3.2, worn)) * 0.5);
      col.lerp(new THREE.Color('#c9b489'), ease(1.5, 5, z) * 0.35);
    });

    /* Palisade: back wall + angled side walls, gate opening left of
       centre with both plank doors swung open (Hugh limps in past
       it), watchtower and cabins behind/inside. */
    const palMap = palisadeTexture(6201);
    palMap.repeat.set(2.4, 1);               // ~0.23m logs, not beams
    const backWall = card(palMap, 13.5, 3.15, root, 0, 1.58, -3.45, true);
    backWall.material = backWall.material.clone();
    const sideMap = palisadeTexture(6251, 1024, 512);
    sideMap.repeat.set(1.7, 1);
    const wallL = card(sideMap, 6.4, 3.0, root, -5.1, 1.5, -1.7, true);
    wallL.rotation.y = 0.72;
    const wallR = card(sideMap, 6.4, 3.0, root, 5.1, 1.5, -1.7, true);
    wallR.rotation.y = -0.72;
    card(gateOpeningTexture(), 1.85, 2.6, root, -1.62, 1.3, -3.4);
    const doorMap = gateDoorTexture(6301);
    const doorL = bundle(root, -2.52, 0, -3.36, 'gate-door-l');
    card(doorMap, 0.92, 2.45, doorL, 0.46, 1.23, 0, true);
    const doorR = bundle(root, -0.72, 0, -3.36, 'gate-door-r');
    card(doorMap, 0.92, 2.45, doorR, -0.46, 1.23, 0, true);
    card(towerTexture(6351), 1.85, 3.7, root, 2.4, 2.55, -3.85, true);
    card(cabinTexture(6401, 0), 3.1, 2.3, root, -3.0, 1.15, -2.75, true);
    card(cabinTexture(6451, 1), 2.7, 2.05, root, 3.15, 1.03, -2.55, true);

    /* Sparse era dressing at the edges — nothing crosses the actors'
       silhouettes, no bottom-foreground grass (yard dirt + stones). */
    const barrelMap = barrelTexture(6501);
    card(barrelMap, 0.5, 0.7, root, 2.32, 0.35, -1.8, true);
    card(barrelMap, 0.46, 0.64, root, 2.76, 0.32, -1.95, true);
    card(barrelMap, 0.44, 0.62, root, -2.35, 0.31, -1.8, true);
    const crateMap = crateTexture(6551);
    card(crateMap, 0.62, 0.62, root, -2.15, 0.31, -1.35, true);
    card(crateMap, 0.5, 0.5, root, -2.08, 0.87, -1.42, true);
    card(woodpileTexture(6601), 1.35, 0.8, root, 3.05, 0.4, -2.2, true);
    const tuftMap = tuftTexture(6651);
    const rockMap = rockTexture(6701);
    const sr = random(6801);
    for (let i = 0; i < 12; i++) {           // tufts only at wall base
      const x = -4.4 + sr() * 8.8, s = 0.24 + sr() * 0.2;
      if (Math.abs(x + 1.62) < 1.1) continue;  // keep gate clear
      card(tuftMap, s * 1.5, s, root, x, s * 0.44, -3.15 + sr() * 0.3);
    }
    for (const [x, z, s] of [[-1.85, 2.3, 0.34], [2.0, 2.45, 0.4],
                             [-2.5, 1.7, 0.26], [2.65, 1.8, 0.3]]) {
      card(rockMap, s * 1.5, s, root, x, s * 0.4, z, true);
    }
    // Flag pole + plain pennant (no emblem/text), waves in pose.
    const flagPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 4.4, 10),
      new THREE.MeshPhongMaterial({
        map: barkTexture(6851, '#7d5026', '#452a10', '#a9763e'),
        shininess: 4,
      }));
    flagPole.position.set(0.95, 2.2, -3.15);
    flagPole.castShadow = true;
    root.add(flagPole);
    const pennant = card(pennantTexture(), 0.95, 0.32, root,
                         1.45, 4.18, -3.15);
    /* Structures dressing: wagon, cart, well, hitching post,
       barrels/crates and a vertex-waved cloth flag at the yard
       edges (|x| >= 2.4, clear of Hugh and the companions). */
    const structFort = typeof Structures !== 'undefined'
      ? Structures.build(root, 'fort', { dressingOnly: true }) : null;

    /* ---- Hugh + companions ---- */
    const hugh = Cast.makeHugh();
    root.add(hugh.root);
    const overlays = makeHughOverlays(root);
    const crutch = overlay(crutchTexture(), 0.34, 1.25, root, 1.75);
    /* Companions (Agent A): root wrapped for depth offset; pose
       params mirror Hugh's exactly. Distinct by role art + staging:
       role 0 nearer/centre, role 1 farther/right. */
    const companions = [0, 1].map(role => {
      const c = Companions.makeCompanion(role);
      const wrap = bundle(root, 0, 0, role === 0 ? -0.55 : -1.05,
                          `companion-${role}-wrap`);
      wrap.scale.setScalar(role === 0 ? 0.95 : 0.88);
      wrap.add(c.root);
      return { ...c, wrap, role };
    });

    /* Warm dust motes + foot/crutch dust puffs (analytic). */
    const dotMap = softDotTexture();
    const motes = [];
    for (let i = 0; i < 26; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: dotMap, color: 0xffe8bc, transparent: true, opacity: 0,
        depthWrite: false,
      }));
      m.renderOrder = 20;
      m.visible = false;
      root.add(m);
      motes.push({ m, x: -2.4 + sr() * 4.8, y: 0.3 + sr() * 2.2,
                   z: -2.2 + sr() * 2.6, ph: sr() * TAU,
                   sz: 0.035 + sr() * 0.06 });
    }
    const puffs = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({
        map: dotMap, color: 0xd8b57e, transparent: true, opacity: 0,
        depthWrite: false,
      }));
      m.renderOrder = 20;
      m.visible = false;
      root.add(m);
      puffs.push({ m, ph: sr(), a: sr() * TAU, v: 0.3 + sr() * 0.7,
                   sz: 0.1 + sr() * 0.14 });
    }

    let last = { face: V(), hands: [V(), V()], contactError: 0, plant: 0 };

    function pose(beat, camera) {
      const t = clamp(beat.t, 62.58, 69.329);
      /* Per-shot visibility reset. */
      crutch.visible = true;
      overlays.setVisible(true);
      for (const c of companions) c.wrap.visible = true;
      for (const s of [...motes, ...puffs]) s.m.visible = false;
      // Gate doors rest open, breathing a fraction in the breeze.
      doorL.rotation.y = -0.58 + Math.sin(t * 0.7) * 0.02;
      doorR.rotation.y = 0.54 + Math.sin(t * 0.7 + 1.3) * 0.02;
      const wave = typeof Structures !== 'undefined'
        ? Structures.flagWave(t)
        : { yaw: Math.sin(t * 2.2) * 0.28,
            roll: Math.sin(t * 3.1) * 0.05 };
      pennant.rotation.y = wave.yaw;
      pennant.rotation.z = wave.roll;
      if (structFort) structFort.update(t);
      // Warm light deepens a touch for the final hold.
      sun.intensity = 2.25 + ease(66.02, 69.16, t) * 0.35;

      const shock = ease(63.95, 64.38, t);   // recognition -> freeze
      const stand = ease(66.02, 67.5, t);    // Hugh rises upright
      const settle = ease(68.1, 69.16, t);   // hands lower, still shocked

      /* ---- Hugh: limps in face-front, stops, stands tall ---- */
      const hx = keys(t, 62.58, -0.88, 64.3, -0.7, 65.65, -0.44,
                      69.329, -0.42);
      const gait = (t - 62.58) * 5.4;
      const limping = pulse(t, 62.58, 62.85, 65.55);
      const breath = Math.sin(t * 2.6) * 0.011 *
        (0.5 + pulse(t, 65.3, 66.0, 67.2));
      let hipY = keys(t, 62.58, 0.74, 65.65, 0.73, 66.02, 0.75,
                      67.5, 0.83, 69.329, 0.83);
      hipY += limping * (Math.abs(Math.sin(gait)) * 0.03 - 0.02) + breath;
      const lean = keys(t, 62.58, 0.05, 65.65, 0.04, 67.5, 0, 69.329, 0)
        + limping * Math.sin(gait) * 0.02;
      const hands = trackPts(t, [
        [62.58, [[-0.42, 0.8], [0.44, 0.94]]],
        [65.65, [[-0.42, 0.78], [0.44, 0.94]]],
        [66.6, [[-0.4, 0.82], [0.42, 0.96]]],
        [67.5, [[-0.38, 0.86], [0.4, 0.98]]],   // hand rests on crutch
        [69.329, [[-0.38, 0.86], [0.4, 0.98]]],
      ]);
      const feet = trackPts(t, [
        [62.58, [[-0.24, 0.05], [0.22, 0.05]]],
        [65.65, [[-0.25, 0.05], [0.25, 0.05]]],
        [67.5, [[-0.23, 0.05], [0.25, 0.05]]],  // planted stance
        [69.329, [[-0.23, 0.05], [0.25, 0.05]]],
      ]);
      if (limping > 0.03) {
        feet[0][1] += Math.max(0, Math.sin(gait)) * 0.13 * limping;
        feet[1][1] += Math.max(0, Math.sin(gait + Math.PI)) *
          0.045 * limping;
        hands[0][1] += Math.sin(gait) * 0.07 * limping;
        hands[1][0] += Math.cos(gait) * 0.07 * limping;
      }
      const fear = keys(t, 62.58, 0.34, 65.65, 0.3, 66.02, 0.2,
                        68.53, 0.13, 69.329, 0.12);
      const state = hugh.pose({
        t, x: hx, hipY, lean,
        torsoTilt: limping * Math.sin(gait) * 0.045 * (1 - stand),
        headTilt: Math.sin(t * 1.8) * 0.018 * (1 - stand * 0.7),
        headX: keys(t, 62.58, 0.02, 66.02, 0.03, 69.329, 0.03),
        hands, feet, fear, plant: 0,
        gaze: keys(t, 62.58, 0.45, 64.3, 0.7, 66.02, 0.8, 69.329, 0.8),
        down: limping * 0.25 * (1 - stand),
        mouth: clamp(0.3 * limping + 0.22 * pulse(t, 65.3, 65.9, 66.6) +
                     0.08 + stand * 0.02),
        blink: blink(t, 63.4, 65.9, 68.2) * (1 - fear * 0.4),
        yaw: keys(t, 62.58, 0.16, 66.02, 0.24, 69.329, 0.24),
      }, camera);
      overlays.update(hx, hipY, lean, feet, seatedOf(hipY));
      // Crutch: planted ahead while limping, then upright beside him
      // with his hand resting on the fork — weight off it, standing.
      const handR = [hx + hands[1][0], hands[1][1]];
      const tip = [
        hx + mix(0.62 + Math.cos(gait) * 0.16 * limping, 0.52, stand),
        0.02 + Math.max(0, Math.sin(gait + 0.9)) * 0.1 * limping *
          (1 - stand),
      ];
      placeCrutch(crutch, handR, tip, 0.1);

      /* ---- Companions: casual talk -> freeze, jaws drop, step
              back, hands up -> still shocked through the finale ---- */
      const compStates = companions.map((c, i) => {
        const baseX = i === 0 ? 0.4 : 1.18;
        const tremble = Math.sin(t * 23 + i * 2.1) * 0.006 * shock;
        const cx = baseX + shock * (i === 0 ? 0.1 : 0.11) + tremble;
        const talk = (1 - shock) * Math.sin(t * 3.4 + i * 2.4);
        const cHands = i === 0
          ? [[mix(-0.36, -0.47, shock),
              mix(0.86 + talk * 0.09, mix(1.44, 1.2, settle), shock)],
             [mix(0.35, 0.47, shock),
              mix(0.8 - talk * 0.07, mix(1.44, 1.2, settle), shock)]]
          : [[mix(-0.34, -0.28, shock),
              mix(0.82 - talk * 0.08, 1.06, shock)],   // hand to chest
             [mix(0.36, 0.48, shock),
              mix(0.88 + talk * 0.1, mix(1.4, 1.18, settle), shock)]];
        const cFeet = [
          [mix(-0.2, -0.27, shock), 0.05],
          [mix(0.22, 0.32, shock),
           0.05 + pulse(t, 64.3, 64.55, 64.9) * 0.09],  // step back
        ];
        return c.pose({
          t, x: cx,
          hipY: 0.78 - shock * 0.035 + settle * 0.02 +
            Math.sin(t * 2.2 + i) * 0.006,
          lean: -shock * 0.07 + (1 - shock) * talk * 0.015,
          torsoTilt: shock * (i === 0 ? 0.045 : -0.04),
          headTilt: shock * (i === 0 ? -0.04 : 0.035),
          headX: -shock * 0.04,
          hands: cHands, feet: cFeet,
          fear: mix(0.06, mix(1, 0.85, settle), shock),
          gaze: mix(i === 0 ? 0.65 : -0.65, -0.95, shock),
          down: 0,
          mouth: mix(0.32 + talk * 0.14, mix(0.98, 0.72, settle), shock),
          blink: blink(t, 63.1 + i * 0.7, 67.9 + i * 0.5) *
            (1 - shock * 0.85),
          plant: 0,
          yaw: mix(i === 0 ? 0.22 : -0.22, -0.3, shock),
        }, camera);
      });

      /* Dust: warm motes drift; puffs at Hugh's crutch/foot plants
         while limping, settling for the hold. */
      for (const s of motes) {
        s.m.visible = true;
        s.m.position.set(
          s.x + Math.sin(t * 0.35 + s.ph) * 0.22,
          s.y + Math.sin(t * 0.5 + s.ph * 1.7) * 0.12, s.z);
        s.m.scale.set(s.sz, s.sz, 1);
        s.m.material.opacity = 0.32 + 0.2 * Math.sin(t * 0.8 + s.ph);
      }
      if (limping > 0.05) {
        for (const s of puffs) {
          const u = (t * 1.9 + s.ph) % 1;
          s.m.visible = true;
          s.m.position.set(
            hx + 0.3 + Math.cos(s.a) * s.v * u * 0.4,
            0.06 + u * 0.22,
            0.18 + Math.sin(s.a) * s.v * u * 0.25);
          const sc = s.sz * (0.6 + u * 1.8);
          s.m.scale.set(sc, sc, 1);
          s.m.material.opacity = 0.5 * limping * (1 - u);
        }
      }

      /* Camera: push-in on the shock, reframe to Hugh upright for
         the last line, hold. fov 45 throughout. */
      const camPos = V(
        keys(t, 62.58, 0.2, 64.38, 0.18, 66.02, 0.15, 69.329, 0.12),
        keys(t, 62.58, 1.2, 65.65, 1.16, 69.329, 1.14),
        keys(t, 62.58, 6.8, 64.38, 6.55, 66.02, 6.38, 69.329, 6.28));
      const camAt = V(
        keys(t, 62.58, 0.2, 64.38, 0.18, 66.02, 0.13, 69.329, 0.11),
        keys(t, 62.58, 1.1, 66.02, 1.12, 69.329, 1.13), 0);
      frameCamera(camera, camAt, camPos, 45);

      let contactError = state.contactError;
      for (const cs of compStates) {
        contactError = Math.max(contactError, cs.contactError || 0);
      }
      if (limping < 0.05) {                  // crutch tip planted exact
        contactError = Math.max(contactError, Math.abs(tip[1] - 0.02));
      }
      last = {
        face: state.headWorld.clone(),
        hands: state.handWorld.map(h => h.clone()),
        contactError, plant: 0,
        extra: {
          companion0: compStates[0].headWorld.clone()
            .add(V(0, 0, -0.55)),
          companion1: compStates[1].headWorld.clone()
            .add(V(0, 0, -1.05)),
          shock, stand,
        },
      };
      if (scene) {
        scene.background = new THREE.Color(0x7cc0ec);
        scene.fog = new THREE.Fog(0xb8d4e4, 10.5, 32);
      }
      return 0.72;
    }
    pose({ t: 62.58 },
         new THREE.PerspectiveCamera(45, 9 / 16, 0.05, 160));
    return {
      name: 'fort', root,
      props: ['fort-gate', 'companions', 'crutch', 'palisade',
              'structures-wagon', 'structures-well',
              'structures-hitching-post', 'structures-flag'],
      captionY: 0.72, pose, checks: makeChecks(() => last),
    };
  }

  return { buildRiver, buildFort };
})();
