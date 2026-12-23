'use strict';
/* Flora — painted vegetation / terrain dressing for every Hugh Glass
   world (hook, hunt, attack, rescue, alone, crawl, river, fort).
   PAINTED-CANVAS LOCK: every leaf, needle, stone face, moss cap and
   cloud below is painted on a canvas (Paint.sheet / Paint.artist /
   CanvasTexture) and carried into the real 3D set on alphaTest cards
   (Paint.panel or an instanced plane). No modelled-geometry detail,
   no copied assets, no style switch: one painted language, stepped
   through fog-friendly palette tiers so near / mid / far rows read as
   separate depth planes. Era is 1823 frontier wilderness only.
   Frame-pure: placement is seeded scatter (Paint.random) sampled once
   at build; update(t, beat) is a pure function of t — wind sway and
   cloud drift are analytic sines / wrapped offsets from stored base
   transforms, never accumulated, so any seek lands on the same pose.
   No Date, no Math.random anywhere in the render path. Visibility by
   beat/world is the caller's job; Flora only builds and sways. */
const Flora = (() => {
  const { clamp, mix, ease, random, sheet, artist, panel, bundle,
          blobShadow, furStrokes, pigment, INK } = Paint;

  /* Analytic terrain height, shared with set.js so flora roots sit on
     exactly the surface feet and blob shadows use. The fallback keeps
     Flora usable in a world that has not built Wilderness yet. */
  function groundAt(x, z) {
    if (typeof Wilderness !== 'undefined' && Wilderness.ground) {
      return Wilderness.ground(x, z);
    }
    const r = Math.hypot(x, z * 1.25);
    const mask = ease(1.9, 4.2, r);
    return mask * 0.14 * Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.7)
         + 0.55 * ease(-3.5, -11, z);
  }

  /* Fog-friendly palette tiers. Tier 0 is the sunlit foreground,
     tier 1 the midground, tier 2 the treeline: each step drops
     saturation, cools toward blue-green and lifts value, which is
     what scene fog would do to a real object at that depth, so the
     painted rows separate even before fog is applied. Mood shifts
     the whole ramp: dry worlds yellow it, river cools it, the fort
     yard dusts it toward tan. */
  function palette(tier, mood) {
    const base = [
      { dark: '#14532a', mid: '#1e7a38', light: '#35a34c',
        hi: '#63c96a', trunk: '#5a3d22', barkHi: '#8a653c' },
      { dark: '#17452e', mid: '#226644', light: '#33855a',
        hi: '#57a878', trunk: '#4e3a28', barkHi: '#75604a' },
      { dark: '#1b3d36', mid: '#28584c', light: '#3a7563',
        hi: '#5f9784', trunk: '#443c34', barkHi: '#655c50' },
    ][clamp(tier | 0, 0, 2)];
    if (mood === 'dry') {
      return { dark: '#4a4a1e', mid: '#6d6e2c', light: '#8f8f3e',
               hi: '#b5ad5e', trunk: '#5f4630', barkHi: '#93755a' };
    }
    if (mood === 'river') {
      return { dark: base.dark, mid: '#1d7a52', light: '#2f9e6b',
               hi: '#5cc48c', trunk: base.trunk, barkHi: base.barkHi };
    }
    if (mood === 'dusty') {
      return { dark: '#3d5226', mid: '#5a7038', light: '#7d9450',
               hi: '#a3b36e', trunk: '#66503a', barkHi: '#99805f' };
    }
    return base;
  }
  function tierTint(tier, r, mood) {
    const stops = mood === 'dry'
      ? ['#f2ead2', '#e2d9bc', '#cfc9a8']
      : ['#ffffff', '#dde9de', '#b9cdc0'];
    const col = new THREE.Color(stops[clamp(tier | 0, 0, 2)]);
    col.offsetHSL((r() - 0.5) * 0.022, (r() - 0.5) * 0.06,
                  (r() - 0.5) * 0.08);
    return col;
  }
  /* Card material: alphaTest edge, fog ON (unlike Paint.panel's
     default) so distant flora melts into the same haze as the set. */
  function cardMaterial(map, tint, alpha = 0.3) {
    return new THREE.MeshBasicMaterial({
      map, alphaTest: alpha, side: THREE.DoubleSide,
      color: tint || 0xffffff, fog: true,
    });
  }
  const unitCard = new THREE.PlaneGeometry(1, 1);
  unitCard.translate(0, 0.5, 0);          // origin at the root line
  function placeCard(parent, map, w, h, x, z, opts = {}) {
    const mesh = new THREE.Mesh(unitCard,
      cardMaterial(map, opts.tint, opts.alpha));
    mesh.position.set(x, groundAt(x, z) + (opts.lift || -0.03), z);
    mesh.scale.set(w, h, 1);
    mesh.rotation.y = opts.ry || 0;
    mesh.rotation.z = opts.lean || 0;
    if (opts.shadow) {
      mesh.castShadow = true;
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, map,
        alphaTest: 0.5, side: THREE.DoubleSide,
      });
    }
    if (opts.order !== undefined) mesh.renderOrder = opts.order;
    parent.add(mesh);
    return mesh;
  }
  /* Crossed pair of the same painted card: cheap parallax volume for
     hero plants the camera drifts past, still flat painted detail. */
  function crossedCard(ctx, map, w, h, x, z, opts = {}) {
    const g = bundle(ctx.root, x, groundAt(x, z) - 0.03, z, opts.name || 'flora');
    const first = new THREE.Mesh(unitCard, cardMaterial(map, opts.tint));
    first.scale.set(w, h, 1);
    first.rotation.y = opts.ry || 0;
    g.add(first);
    const second = new THREE.Mesh(unitCard,
      cardMaterial(map, opts.tint2 || opts.tint));
    second.scale.set(w * 0.92, h * 0.97, 1);
    second.rotation.y = (opts.ry || 0) + Math.PI / 2.5;
    g.add(second);
    if (opts.shadow) {
      first.castShadow = true;
      second.castShadow = true;
      const depth = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking, map,
        alphaTest: 0.5, side: THREE.DoubleSide,
      });
      first.customDepthMaterial = depth;
      second.customDepthMaterial = depth;
    }
    if (opts.blob) {
      blobShadow(ctx.root, groundAt, w * 1.05, w * 0.45,
                 opts.blob)(x, z + 0.07);
    }
    registerSway(ctx, g, opts.swayAmp || 0.01, opts.phase || x * 1.31 + z);
    return g;
  }
  function registerSway(ctx, obj, amp, phase) {
    ctx.swayers.push({ obj, amp, phase,
                       baseZ: obj.rotation.z, baseX: obj.rotation.x });
    return obj;
  }
  /* Flat painted terrain detail (litter, mud, gravel): a ground-hugging
     panel whose texture alpha feathers out, so it reads as surface
     variation, never as a floating decal with a hard rim. */
  function groundPatch(ctx, map, w, d, x, z, ry, opacity = 0.92) {
    const geo = new THREE.PlaneGeometry(w, d, 6, 6);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = x + pos.getX(i), pz = z + pos.getZ(i);
      pos.setY(i, groundAt(px, pz) - groundAt(x, z) + 0.014);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false, opacity, fog: true,
      polygonOffset: true, polygonOffsetFactor: -2,
    }));
    mesh.position.set(x, groundAt(x, z), z);
    mesh.rotation.y = ry;
    mesh.renderOrder = -1;
    ctx.root.add(mesh);
    return mesh;
  }

  /* ---- small canvas stroke vocabulary shared by the painters ---- */
  function stroke(c, x1, y1, x2, y2, color, w) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
  function quadStroke(c, x1, y1, cx, cy, x2, y2, color, w) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x1, y1);
    c.quadraticCurveTo(cx, cy, x2, y2);
    c.stroke();
  }
  function blob(c, x, y, rx, ry, color, rot = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    c.fill();
  }
  function speckle(c, r, x, y, w, h, n, colors, sMax = 4) {
    for (let i = 0; i < n; i++) {
      c.fillStyle = colors[(r() * colors.length) | 0];
      c.fillRect(x + r() * w, y + r() * h,
                 1 + r() * sMax, 1 + r() * sMax * 0.7);
    }
  }
  function leafShape(c, x, y, len, wid, angle, color) {
    const tipX = x + Math.cos(angle) * len;
    const tipY = y + Math.sin(angle) * len;
    const midX = x + Math.cos(angle) * len * 0.5;
    const midY = y + Math.sin(angle) * len * 0.5;
    const px = Math.cos(angle + Math.PI / 2) * wid;
    const py = Math.sin(angle + Math.PI / 2) * wid;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(midX + px, midY + py, tipX, tipY);
    c.quadraticCurveTo(midX - px, midY - py, x, y);
    c.fill();
    stroke(c, x, y, tipX, tipY, 'rgba(20,50,24,.45)', 1.6);
  }
  function needleFan(c, r, x, y, side, len, pal, sunChance) {
    const n = 7 + ((r() * 6) | 0);
    for (let k = 0; k < n; k++) {
      const spread = (k / Math.max(n - 1, 1) - 0.5) * 1.15;
      const nl = len * (0.55 + r() * 0.65);
      const col = r() < sunChance ? pal.hi
        : r() < 0.5 ? pal.mid : pal.light;
      stroke(c, x, y,
             x + side * Math.cos(spread) * nl,
             y + Math.sin(spread) * nl + nl * 0.42,
             col, 2.4 + r() * 2.2);
    }
  }
  function rootShadow(c, cx, baseY, w, alpha = 0.42) {
    blob(c, cx, baseY, w, w * 0.16, `rgba(14,38,16,${alpha})`);
  }

  /* ---- seeded scatter point generators (build-time only) ---- */
  function ringPoints(r, n, rMin, rMax, zSquash, zCentre, accept) {
    const pts = [];
    let guard = n * 14;
    while (pts.length < n && guard-- > 0) {
      const a = r() * Math.PI * 2;
      const rad = rMin + Math.pow(r(), 0.8) * (rMax - rMin);
      const x = Math.cos(a) * rad;
      const z = zCentre + Math.sin(a) * rad * zSquash;
      if (!accept || accept(x, z)) pts.push([x, z]);
    }
    return pts;
  }
  function bandPoints(r, n, xMin, xMax, zMin, zMax, accept) {
    const pts = [];
    let guard = n * 14;
    while (pts.length < n && guard-- > 0) {
      const x = mix(xMin, xMax, r());
      const z = mix(zMin, zMax, Math.pow(r(), 0.9));
      if (!accept || accept(x, z)) pts.push([x, z]);
    }
    return pts;
  }
  function rowPoints(r, n, zBase, depth, xHalf) {
    const pts = [];
    const spacing = (xHalf * 2) / n;
    for (let i = 0; i < n; i++) {
      const x = -xHalf + (i + 0.5) * spacing + (r() - 0.5) * spacing * 0.9;
      pts.push([x, zBase - r() * depth]);
    }
    return pts;
  }
  function clusterPoints(r, cx, cz, n, radius, accept) {
    const pts = [];
    let guard = n * 12;
    while (pts.length < n && guard-- > 0) {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * radius;
      const x = cx + Math.cos(a) * rad;
      const z = cz + Math.sin(a) * rad * 0.62;
      if (!accept || accept(x, z)) pts.push([x, z]);
    }
    return pts;
  }
  /* Centre-lane guard: actors own |x| < halfW in front of zFront;
     flora may only frame the sides or fill behind them. */
  function laneGuard(halfW, zFront) {
    return (x, z) => !(Math.abs(x) < halfW && z > zFront);
  }
  function sideBiasPoints(r, n, zMin, zMax, xHalf, laneHalf) {
    const pts = [];
    let guard = n * 16;
    while (pts.length < n && guard-- > 0) {
      const side = r() < 0.5 ? -1 : 1;
      const x = side * (laneHalf + Math.pow(r(), 1.4) * (xHalf - laneHalf));
      const z = mix(zMin, zMax, r());
      pts.push([x, z]);
    }
    return pts;
  }

  /* Instanced painted cards: one draw call per variant, per-instance
     tint jitter, crossed second card per spot for volume. When
     swayAmp > 0 the spots are kept so update() can rewrite matrices
     as a pure function of t (lean about the root, bases planted). */
  function instancedCards(ctx, map, spots, sizeOf, opts = {}) {
    const r = random(opts.seed || 991);
    const cross = opts.cross === false ? 1 : 2;
    const mesh = new THREE.InstancedMesh(unitCard,
      cardMaterial(map, 0xffffff, opts.alpha), spots.length * cross);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    const kept = [];
    spots.forEach(([x, z], i) => {
      const [w, h] = sizeOf(x, z, r);
      const baseRy = (r() - 0.5) * (opts.rySpread || 1.1);
      const phase = r() * Math.PI * 2;
      for (let k = 0; k < cross; k++) {
        const idx = i * cross + k;
        const ry = baseRy + k * Math.PI / 2.4;
        dummy.position.set(x, groundAt(x, z) - 0.025, z);
        dummy.rotation.set(0, ry, 0);
        dummy.scale.set(w * (k ? 0.9 : 1), h, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);
        tint.copy(tierTint(opts.tier || 0, r, opts.mood));
        mesh.setColorAt(idx, tint);
        if (opts.swayAmp) {
          kept.push({ idx, x, z, w: dummy.scale.x, h, ry, phase });
        }
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (opts.shadow) mesh.castShadow = true;
    ctx.root.add(mesh);
    if (opts.swayAmp && kept.length) {
      ctx.instSway.push({ mesh, spots: kept, amp: opts.swayAmp,
                          speed: opts.swaySpeed || 1.15 });
    }
    return mesh;
  }

  /* ================= painters: trees and shrubs ================= */
  /* Young pine: slim straight trunk, regular whorls of short bright
     branches, candle tips at the leader. Reads as regrowth at the
     clearing edge, clearly younger than the old pines behind it. */
  function pineYoungTexture(seed, tier, mood) {
    const { ctx: c, map } = sheet(512, 1024, 512);
    const { path, linear } = artist(c);
    const r = random(seed);
    const pal = palette(tier, mood);
    const lean = (r() - 0.5) * 30;
    const trunk = path('M246 1024 L252 300 L262 300 L268 1024 Z',
      linear(246, 0, 268, 0, pal.trunk, pal.barkHi, pal.trunk));
    furStrokes(c, trunk, 244, 320, 28, 690, 90, seed + 11,
      ['rgba(40,24,10,.5)', 'rgba(190,150,100,.4)'], 38, Math.PI / 2);
    c.lineCap = 'round';
    const whorls = 13 + ((r() * 3) | 0);
    for (let j = whorls - 1; j >= 0; j--) {
      const v = j / (whorls - 1);
      const y = 210 + v * 720 + (r() - 0.5) * 18;
      const cx = 256 + lean * (1 - v);
      const len = 44 + 168 * Math.pow(v, 0.85);
      for (const side of [-1, 1]) {
        const tipX = cx + side * len * (0.8 + r() * 0.35);
        const tipY = y + len * (0.2 + r() * 0.16);
        quadStroke(c, cx, y, cx + side * len * 0.5, y - len * 0.1,
                   tipX, tipY, pal.dark, 13 + v * 13);
        stroke(c, cx, y, cx + side * len * 0.52, y + len * 0.08,
               'rgba(90,60,32,.85)', 3 + v * 2.5);
        for (let k = 0; k < 5; k++) {
          const u = 0.3 + k * 0.17 + r() * 0.06;
          const bx = mix(cx, tipX, u);
          const by = mix(y, tipY, u) - Math.sin(u * Math.PI) * len * 0.08;
          needleFan(c, r, bx, by, side, 30 + v * 26, pal, 0.3);
        }
        if (v > 0.55 && r() < 0.4) {       // small young cone
          const coneX = mix(cx, tipX, 0.72);
          blob(c, coneX, tipY - 4, 6, 11, '#7a5230');
          blob(c, coneX - 2, tipY - 8, 3, 5, '#a87c48');
        }
      }
    }
    const topX = 256 + lean;
    path(`M${topX} 44 L${topX + 15} 224 L${topX - 15} 224 Z`, pal.mid);
    for (let k = 0; k < 46; k++) {
      const u = r();
      needleFan(c, r, topX + (r() - 0.5) * (6 + u * 22), 60 + u * 150,
                r() < 0.5 ? -1 : 1, 20 + u * 16, pal, 0.42);
    }
    for (const dx of [-9, 0, 9]) {          // spring candle tips
      blob(c, topX + dx, 52 + Math.abs(dx) * 1.6, 4.5, 13, '#c9e29a');
    }
    rootShadow(c, 256, 1014, 120, 0.3);
    return map;
  }
  /* Old pine: massive fissured trunk, dead lower stubs, broad layered
     crown with gaps, hanging moss strands and fat cones. The veteran
     tree Hugh would shelter under; silhouette is wide, not spire. */
  function pineOldTexture(seed, tier, mood) {
    const { ctx: c, map } = sheet(768, 1152, 768);
    const { path, linear, oval } = artist(c);
    const r = random(seed);
    const pal = palette(tier, mood);
    const sway = (r() - 0.5) * 56;
    const trunk = path(
      'M330 1152 L356 430 Q384 400 412 430 L442 1152 ' +
      'Q386 1122 330 1152 Z',
      linear(330, 0, 442, 0, '#46301c', pal.barkHi, '#3a2816'));
    furStrokes(c, trunk, 332, 440, 108, 700, 340, seed + 23,
      ['rgba(26,16,8,.6)', 'rgba(205,165,110,.42)'], 64, Math.PI / 2);
    for (let i = 0; i < 9; i++) {           // deep bark plates
      const x = 348 + r() * 76, y = 520 + r() * 560;
      oval(x, y, 9 + r() * 8, 34 + r() * 44, 'rgba(30,19,10,.55)');
      oval(x - 4, y - 8, 4 + r() * 4, 22 + r() * 26,
           'rgba(220,180,125,.35)');
    }
    c.lineCap = 'round';
    for (const [y, side, len] of [[860, -1, 150], [790, 1, 128],
                                  [700, -1, 104]]) {   // dead stubs
      quadStroke(c, 386, y, 386 + side * len * 0.6, y - 16,
                 386 + side * len, y + 26 + r() * 20,
                 '#8a7a68', 13);
      stroke(c, 386 + side * len * 0.55, y - 4,
             386 + side * len * 0.8, y - 38, '#97856f', 6);
    }
    const layers = 9 + ((r() * 3) | 0);
    for (let j = layers - 1; j >= 0; j--) {
      const v = j / (layers - 1);
      const y = 150 + v * 520 + (r() - 0.5) * 30;
      const cx = 384 + sway * (1 - v) + Math.sin(v * 5) * 14;
      const spread = 120 + 238 * Math.pow(v, 0.7);
      for (const side of [-1, 1]) {
        if (r() < 0.12) continue;           // storm-torn gap
        const len = spread * (0.66 + r() * 0.44);
        const tipX = cx + side * len;
        const tipY = y + len * (0.3 + r() * 0.18);
        quadStroke(c, cx, y, cx + side * len * 0.42, y - len * 0.14,
                   tipX, tipY, pal.dark, 30 + v * 26);
        quadStroke(c, cx, y - 8, cx + side * len * 0.4, y - len * 0.2,
                   tipX - side * 14, tipY - 16, pal.mid, 17 + v * 13);
        for (let k = 0; k < 7; k++) {
          const u = 0.24 + k * 0.12 + r() * 0.05;
          const bx = mix(cx, tipX, u);
          const by = mix(y, tipY, u) - Math.sin(u * Math.PI) * len * 0.1;
          needleFan(c, r, bx, by, side, 44 + v * 34, pal, 0.26);
        }
        if (r() < 0.75) {                   // hanging moss strands
          for (let m = 0; m < 4; m++) {
            const mx = mix(cx, tipX, 0.45 + r() * 0.5);
            const my = mix(y, tipY, 0.5 + r() * 0.4);
            quadStroke(c, mx, my, mx + (r() - 0.5) * 16, my + 34,
                       mx + (r() - 0.5) * 26, my + 58 + r() * 44,
                       'rgba(122,148,96,.75)', 4.5);
          }
        }
        if (v > 0.35 && r() < 0.6) {        // fat old cone
          const coneX = mix(cx, tipX, 0.8);
          blob(c, coneX, tipY + 8, 10, 19, '#6b4526');
          for (let s = 0; s < 4; s++) {
            blob(c, coneX - 5 + s * 3.4, tipY + 1 + s * 5, 3.4, 4.6,
                 '#9c7040');
          }
        }
      }
    }
    blob(c, 384 + sway, 118, 74, 58, pal.mid);       // flattened top
    blob(c, 356 + sway, 96, 48, 40, pal.light);
    blob(c, 420 + sway, 104, 42, 34, pal.dark);
    for (let k = 0; k < 60; k++) {
      needleFan(c, r, 384 + sway + (r() - 0.5) * 150,
                74 + r() * 96, r() < 0.5 ? -1 : 1, 34, pal, 0.34);
    }
    rootShadow(c, 386, 1140, 190, 0.36);
    return map;
  }
  /* Dead snag: silvered bare trunk, snapped crown, naked branches,
     peeling bark ribbons and woodpecker holes. Alone/crawl worlds
     lean on these; no green at all, so the eye reads 'dead'. */
  function pineSnagTexture(seed, tier) {
    const { ctx: c, map } = sheet(512, 1024, 512);
    const { path, linear, oval } = artist(c);
    const r = random(seed);
    const grey = tier === 2 ? '#7d857f' : '#9a938a';
    const greyHi = tier === 2 ? '#a8b0a6' : '#c4bcb0';
    const greyLo = tier === 2 ? '#565e58' : '#6e665c';
    const bendX = (r() - 0.5) * 70;
    const trunk = path(
      `M232 1024 L246 380 Q${256 + bendX} 210 ${252 + bendX} 92 ` +
      `L${268 + bendX} 84 Q${276 + bendX} 230 272 400 L284 1024 Z`,
      linear(232, 0, 284, 0, greyLo, greyHi, grey));
    furStrokes(c, trunk, 234, 120, 48, 890, 260, seed + 31,
      ['rgba(52,48,42,.55)', 'rgba(232,226,214,.5)'], 58, Math.PI / 2);
    c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {           // peeling bark ribbons
      const y = 300 + r() * 600;
      const x = 248 + r() * 22 + bendX * (1 - y / 1024);
      quadStroke(c, x, y, x + 20 + r() * 18, y + 46,
                 x + 8 + r() * 14, y + 96 + r() * 50,
                 'rgba(122,88,58,.85)', 8 + r() * 5);
    }
    const branches = 11 + ((r() * 4) | 0);
    for (let j = 0; j < branches; j++) {
      const v = j / branches;
      const y = 170 + v * 640 + (r() - 0.5) * 36;
      const cx = 258 + bendX * (1 - y / 1024);
      const side = j % 2 === 0 ? -1 : 1;
      if (r() < 0.18) continue;
      const len = (52 + v * 150) * (0.7 + r() * 0.55);
      const tipY = y - len * (0.12 + r() * 0.3);
      quadStroke(c, cx, y, cx + side * len * 0.55, y - len * 0.22,
                 cx + side * len, tipY, grey, 11 - v * 3);
      quadStroke(c, cx, y - 4, cx + side * len * 0.5, y - len * 0.28,
                 cx + side * len * 0.94, tipY - 5, greyHi, 4.5);
      for (let k = 0; k < 3; k++) {         // bare twig forks
        const u = 0.45 + k * 0.2;
        const bx = cx + side * len * u;
        const by = mix(y, tipY, u);
        stroke(c, bx, by, bx + side * (16 + r() * 22),
               by - 22 - r() * 26, greyLo, 3.6);
      }
    }
    for (let i = 0; i < 5; i++) {           // woodpecker holes
      const y = 280 + r() * 480;
      const x = 252 + (r() - 0.5) * 16 + bendX * (1 - y / 1024);
      oval(x, y, 7 + r() * 4, 10 + r() * 6, '#241c14');
      oval(x, y - 9, 8 + r() * 4, 4, 'rgba(230,222,205,.6)');
    }
    for (const dx of [-16, -4, 10, 20]) {   // splintered snapped top
      stroke(c, 260 + bendX, 96, 260 + bendX + dx,
             40 + Math.abs(dx) * 1.4 + r() * 18, greyHi, 6);
    }
    blob(c, 258, 1012, 96, 15, 'rgba(60,52,40,.4)');
    return map;
  }
  /* Bush: layered leaf masses, sunlit crown top-left, shaded base,
     optional berry dots. Far tier cools like the pines. */
  function bushTexture(seed, tier, mood, berries) {
    const { ctx: c, map } = sheet(512, 384, 512);
    const { oval } = artist(c);
    const r = random(seed);
    const pal = palette(tier, mood);
    const masses = 46 + ((r() * 14) | 0);
    for (let i = 0; i < masses; i++) {
      const a = r() * Math.PI * 2;
      const rad = Math.sqrt(r());
      const x = 256 + Math.cos(a) * rad * 196;
      const y = 218 + Math.sin(a) * rad * 118;
      const col = y > 268 ? pal.dark : r() < 0.55 ? pal.mid : pal.light;
      oval(x, y, 38 + r() * 58, 30 + r() * 42, col);
    }
    for (let i = 0; i < 18; i++) {          // sunlit top-left crown
      oval(120 + r() * 210, 92 + r() * 104, 28 + r() * 42,
           20 + r() * 30, pal.hi);
    }
    oval(256, 350, 214, 38, 'rgba(10,44,18,.52)');
    for (let i = 0; i < 240; i++) {         // individual leaf flecks
      const x = 44 + r() * 424, y = 66 + r() * 282;
      leafShape(c, x, y, 13 + r() * 15, 5 + r() * 4,
                r() * Math.PI * 2, r() < 0.4 ? pal.hi : pal.light);
    }
    speckle(c, r, 36, 58, 440, 300, 900,
            ['rgba(8,46,20,.32)', 'rgba(170,240,170,.24)'], 5);
    if (berries) {
      for (let i = 0; i < 26; i++) {
        const x = 76 + r() * 360, y = 118 + r() * 208;
        blob(c, x, y, 7.5, 7.5, '#c22e35');
        blob(c, x - 2.4, y - 2.6, 2.6, 2.6, '#ffb3ab');
        stroke(c, x, y - 7, x + 3, y - 16, pal.dark, 2.4);
      }
    }
    for (let i = 0; i < 16; i++) {          // twiggy shoots on top
      const x = 90 + r() * 332;
      quadStroke(c, x, 128 + r() * 60, x + (r() - 0.5) * 30, 84,
                 x + (r() - 0.5) * 64, 48 + r() * 34, pal.mid, 5);
    }
    return map;
  }
  /* Berry cane thicket: arching thorny canes, compound leaves and
     clustered red berries — the hook world's food-and-danger plant. */
  function berryCaneTexture(seed, tier, mood) {
    const { ctx: c, map } = sheet(640, 512, 640);
    const r = random(seed);
    const pal = palette(tier, mood);
    c.lineCap = 'round';
    const canes = 11 + ((r() * 4) | 0);
    const caneTops = [];
    for (let i = 0; i < canes; i++) {
      const baseX = 70 + (i / canes) * 500 + (r() - 0.5) * 44;
      const peakX = baseX + (r() - 0.5) * 260;
      const peakY = 60 + r() * 130;
      const endX = peakX + (r() - 0.5) * 220;
      const endY = 300 + r() * 150;
      quadStroke(c, baseX, 512, peakX, peakY, endX, endY,
                 i % 3 === 0 ? '#6e4a34' : '#7d5a3a', 7 + r() * 3);
      quadStroke(c, baseX, 512, peakX, peakY - 5, endX, endY - 5,
                 'rgba(214,178,132,.55)', 2.6);
      caneTops.push([peakX, peakY + 40]);
      for (let k = 0; k < 9; k++) {         // thorns along the cane
        const u = 0.14 + k * 0.1;
        const bx = (1 - u) * (1 - u) * baseX + 2 * (1 - u) * u * peakX
                 + u * u * endX;
        const by = (1 - u) * (1 - u) * 512 + 2 * (1 - u) * u * peakY
                 + u * u * endY;
        stroke(c, bx, by, bx + (r() < 0.5 ? -11 : 11), by - 8,
               '#d8c9a8', 3);
      }
    }
    for (const [cx, cy] of caneTops) {
      for (let i = 0; i < 13; i++) {        // compound leaf sprays
        const x = cx + (r() - 0.5) * 190;
        const y = cy + (r() - 0.5) * 150 + 40;
        const ang = r() * Math.PI * 2;
        for (let leaflet = -1; leaflet <= 1; leaflet++) {
          leafShape(c, x, y, 30 + r() * 22, 11 + r() * 6,
                    ang + leaflet * 0.55,
                    r() < 0.42 ? pal.hi : pal.light);
        }
      }
      for (let i = 0; i < 4; i++) {         // berry clusters
        const x = cx + (r() - 0.5) * 220;
        const y = cy + 30 + (r() - 0.5) * 150;
        stroke(c, x, y - 22, x, y - 4, pal.dark, 3);
        for (let b = 0; b < 8; b++) {
          const bx = x + (r() - 0.5) * 26;
          const by = y + (r() - 0.5) * 30;
          blob(c, bx, by, 7 + r() * 3, 7 + r() * 3,
               r() < 0.78 ? '#c22e35' : '#e88a7a');
          blob(c, bx - 2.4, by - 2.8, 2.4, 2.4, '#ffd9d2');
        }
      }
    }
    blob(c, 320, 500, 270, 20, 'rgba(12,42,18,.45)');
    return map;
  }
  /* Fern: arching fronds, each a stem with paired pinnae shrinking
     toward the tip, plus one unfurling fiddlehead. */
  function fernTexture(seed, tier, mood) {
    const { ctx: c, map } = sheet(512, 384, 512);
    const r = random(seed);
    const pal = palette(tier, mood);
    c.lineCap = 'round';
    const fronds = 9 + ((r() * 4) | 0);
    for (let i = 0; i < fronds; i++) {
      const spread = (i / (fronds - 1) - 0.5) * 2;
      const baseX = 256 + (r() - 0.5) * 60;
      const tipX = 256 + spread * (168 + r() * 62);
      const tipY = 96 + Math.abs(spread) * 118 + r() * 42;
      const ctlX = 256 + spread * 74;
      const ctlY = 128 + r() * 36;
      quadStroke(c, baseX, 384, ctlX, ctlY, tipX, tipY, pal.dark, 6);
      const pinnae = 17;
      for (let k = 2; k < pinnae; k++) {
        const u = k / pinnae;
        const bx = (1 - u) * (1 - u) * baseX + 2 * (1 - u) * u * ctlX
                 + u * u * tipX;
        const by = (1 - u) * (1 - u) * 384 + 2 * (1 - u) * u * ctlY
                 + u * u * tipY;
        const plen = (1 - u * 0.82) * (54 - Math.abs(spread) * 12);
        for (const side of [-1, 1]) {
          const ang = Math.atan2(tipY - by, tipX - bx)
                    + side * (0.92 - u * 0.24);
          leafShape(c, bx, by, plen, plen * 0.17, ang,
                    r() < 0.36 ? pal.hi : pal.light);
        }
      }
    }
    const fhX = 256 + (r() - 0.5) * 90;     // fiddlehead curl
    quadStroke(c, fhX, 384, fhX + 6, 250, fhX + 22, 196, pal.mid, 7);
    c.strokeStyle = pal.light;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(fhX + 38, 188, 17, Math.PI * 0.9, Math.PI * 2.75);
    c.stroke();
    blob(c, fhX + 38, 188, 7, 7, pal.hi);
    blob(c, 256, 376, 150, 15, 'rgba(10,44,18,.48)');
    return map;
  }
  /* Flower patch, four species by index: 0 white daisy, 1 purple
     lupine spike, 2 red paintbrush, 3 yellow aster. Stems and
     basal leaves are painted per species, not recoloured clones. */
  function flowerTexture(seed, species, mood) {
    const { ctx: c, map } = sheet(384, 384, 384);
    const r = random(seed);
    const pal = palette(0, mood);
    c.lineCap = 'round';
    for (let i = 0; i < 30; i++) {          // basal grass first
      const x = 40 + r() * 304;
      quadStroke(c, x, 384, x + (r() - 0.5) * 26, 300,
                 x + (r() - 0.5) * 74, 238 + r() * 70,
                 r() < 0.5 ? pal.mid : pal.light, 5);
    }
    const heads = species === 1 ? 7 : 13;
    for (let i = 0; i < heads; i++) {
      const x = 48 + r() * 288;
      const topY = 74 + r() * 150;
      quadStroke(c, x, 384, x + (r() - 0.5) * 20, (384 + topY) / 2,
                 x, topY, '#2c7d36', 4.5);
      leafShape(c, x, topY + 74, 34, 10, -2.6 + r() * 0.5, pal.light);
      leafShape(c, x, topY + 104, 30, 9, -0.5 + r() * 0.5, pal.mid);
      if (species === 0) {                  // daisy
        for (let p = 0; p < 11; p++) {
          const a = p / 11 * Math.PI * 2;
          blob(c, x + Math.cos(a) * 15, topY + Math.sin(a) * 15,
               11, 6, '#ffffff', a);
        }
        blob(c, x, topY, 10, 10, '#f2a71b');
        speckle(c, r, x - 7, topY - 7, 14, 14, 16,
                ['#c47d12', '#ffd94d'], 2.4);
      } else if (species === 1) {           // lupine spike
        for (let s = 0; s < 15; s++) {
          const u = s / 14;
          const wdt = 17 * (1 - u * 0.78);
          const y = topY + 86 - u * 86;
          blob(c, x - wdt * 0.55, y, wdt * 0.62, 9,
               s % 2 ? '#6a4fb5' : '#8668cc');
          blob(c, x + wdt * 0.55, y - 5, wdt * 0.62, 9,
               s % 2 ? '#7d5fc4' : '#5d439f');
        }
        blob(c, x, topY - 8, 7, 13, '#a58ad8');
      } else if (species === 2) {           // paintbrush bracts
        for (let s = 0; s < 12; s++) {
          const u = s / 11;
          const y = topY + 62 - u * 62;
          const wdt = 20 * Math.sin(Math.PI * (0.18 + u * 0.72));
          leafShape(c, x, y, wdt + 12, 8,
                    -Math.PI / 2 - 0.62 + r() * 0.3, '#d63a2e');
          leafShape(c, x, y - 4, wdt + 12, 8,
                    -Math.PI / 2 + 0.62 - r() * 0.3, '#e85a3a');
        }
        blob(c, x, topY - 4, 6, 12, '#f0784a');
      } else {                              // aster
        for (let p = 0; p < 14; p++) {
          const a = p / 14 * Math.PI * 2 + r() * 0.2;
          leafShape(c, x, topY, 24 + r() * 7, 5.5, a, '#ffd94d');
        }
        blob(c, x, topY, 9, 9, '#b5761a');
        blob(c, x - 3, topY - 3, 3.4, 3.4, '#e8a83a');
      }
    }
    blob(c, 192, 378, 150, 14, 'rgba(14,48,18,.42)');
    return map;
  }
  /* Grass tuft variants: 0 green blades, 1 dry straw, 2 seed-head
     meadow grass, 3 broad sedge for wet ground. */
  function grassTexture(seed, variant, mood) {
    const { ctx: c, map } = sheet(320, 256, 320);
    const r = random(seed);
    const pal = palette(0, mood);
    const greens = [pal.dark, pal.mid, pal.light, pal.hi];
    const straw = ['#a98f4e', '#c4ab66', '#8f773c', '#d8c284'];
    c.lineCap = 'round';
    const blades = variant === 3 ? 34 : 64;
    for (let i = 0; i < blades; i++) {
      const x = 160 + (r() - 0.5) * 236;
      const lean = (x - 160) * 0.62 + (r() - 0.5) * 56;
      const hgt = (variant === 1 ? 118 : 96) + r() * 122;
      const col = variant === 1 ? straw[(r() * 4) | 0]
        : greens[(r() * 4) | 0];
      if (variant === 3) {
        leafShape(c, x, 256, hgt, 13 + r() * 8,
                  -Math.PI / 2 + lean / 190, col);
      } else {
        quadStroke(c, x, 256, x + lean * 0.28, 256 - hgt * 0.62,
                   x + lean, 256 - hgt, col, 4 + r() * 4.4);
      }
      if (variant === 2 && r() < 0.34) {    // nodding seed head
        const hx = x + lean, hy = 252 - hgt;
        blob(c, hx, hy, 5.5, 14, '#d9bc72', lean / 130);
        for (let awn = 0; awn < 4; awn++) {
          stroke(c, hx, hy - 8, hx + (awn - 1.5) * 8, hy - 26 - r() * 10,
                 'rgba(226,204,150,.85)', 2);
        }
      }
      if (variant === 0 && r() < 0.1) {
        blob(c, x + lean, 250 - hgt, 4, 9, '#e4d29a');
      }
    }
    for (let i = 0; i < 24; i++) {          // shadowed root thatch
      const x = 160 + (r() - 0.5) * 220;
      stroke(c, x, 256, x + (r() - 0.5) * 34, 256 - 20 - r() * 34,
             variant === 1 ? 'rgba(96,78,36,.7)' : 'rgba(16,64,20,.66)',
             4 + r() * 3);
    }
    if (variant === 3) {                    // wet sheen at the base
      blob(c, 160, 248, 128, 13, 'rgba(120,180,190,.4)');
    }
    return map;
  }
  /* Riverbank willow shrub: drooping strand curtains from a gnarled
     short trunk, narrow leaves along each strand. */
  function willowTexture(seed, tier, mood) {
    const { ctx: c, map } = sheet(640, 640, 640);
    const { path, linear } = artist(c);
    const r = random(seed);
    const pal = palette(tier, mood);
    const trunk = path('M292 640 L306 430 Q320 402 336 430 L352 640 Z',
      linear(292, 0, 352, 0, '#4a3420', '#7d5a3a', '#3e2c1a'));
    furStrokes(c, trunk, 294, 440, 56, 196, 120, seed + 41,
      ['rgba(30,20,10,.55)', 'rgba(196,156,104,.45)'], 40, Math.PI / 2);
    c.lineCap = 'round';
    for (const side of [-1, 1]) {           // main limbs
      quadStroke(c, 322, 448, 322 + side * 96, 356,
                 322 + side * 178, 300 + r() * 40, '#5a4028', 17);
    }
    blob(c, 320, 272, 196, 96, pal.dark);   // crown mass behind strands
    blob(c, 252, 222, 128, 72, pal.mid);
    blob(c, 398, 232, 116, 66, pal.mid);
    const strands = 42;
    for (let i = 0; i < strands; i++) {
      const x = 92 + (i / strands) * 456 + (r() - 0.5) * 26;
      const topY = 196 + Math.abs(x - 320) * 0.34 + r() * 40;
      const len = 250 + r() * 190 - Math.abs(x - 320) * 0.4;
      const swayX = (r() - 0.5) * 54;
      quadStroke(c, x, topY, x + swayX * 0.4, topY + len * 0.55,
                 x + swayX, topY + len,
                 r() < 0.5 ? pal.mid : pal.light, 5.5);
      for (let k = 0; k < 7; k++) {         // narrow leaves on strand
        const u = 0.16 + k * 0.13;
        const lx = x + swayX * u * u;
        const ly = topY + len * u;
        leafShape(c, lx, ly, 26 + r() * 14, 5.5,
                  Math.PI / 2 + (r() - 0.5) * 0.9,
                  r() < 0.4 ? pal.hi : pal.light);
      }
    }
    for (let i = 0; i < 26; i++) {          // sunlit crown flecks
      leafShape(c, 130 + r() * 380, 150 + r() * 130, 30, 8,
                r() * Math.PI * 2, pal.hi);
    }
    blob(c, 320, 630, 170, 17, 'rgba(16,52,30,.45)');
    return map;
  }

  /* ============ painters: stone, wood, ground detail ============ */
  /* Mossy rock: faceted painted stone — lit top facet, shadow flank,
     crack lines, moss cap and lichen spots. A card, not a mesh. */
  function rockTexture(seed, tier) {
    const { ctx: c, map } = sheet(384, 320, 384);
    const { path, linear, oval } = artist(c);
    const r = random(seed);
    const cool = tier === 2;
    const body = path(
      'M42 292 L66 168 L138 84 L244 58 L330 128 L350 292 ' +
      'Q196 316 42 292 Z',
      linear(60, 60, 340, 300, cool ? '#8d9a9c' : '#9aa0a4',
             cool ? '#67757a' : '#767c82'));
    const topFacet = path('M66 168 L138 84 L244 58 L268 150 ' +
                          'L168 196 L92 206 Z',
      linear(90, 70, 260, 200, '#c3c9cc', '#9fa8ab'));
    path('M268 150 L330 128 L350 292 Q292 306 252 298 Z',
         'rgba(52,58,64,.5)');
    pigment(c, body, 48, 62, 300, 238, 1500, seed + 7,
            'rgba(44,50,56,.34)', 'rgba(226,232,234,.3)');
    pigment(c, topFacet, 80, 66, 190, 132, 500, seed + 9,
            'rgba(70,80,84,.3)', 'rgba(245,248,248,.4)');
    c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {           // cracks with branches
      let x = 90 + r() * 210, y = 92 + r() * 70;
      for (let k = 0; k < 4; k++) {
        const nx = x + (r() - 0.5) * 54, ny = y + 26 + r() * 40;
        stroke(c, x, y, nx, ny, 'rgba(40,46,52,.62)', 3 - k * 0.5);
        if (r() < 0.6) {
          stroke(c, nx, ny, nx + (r() - 0.5) * 64, ny + 16 + r() * 20,
                 'rgba(40,46,52,.45)', 2);
        }
        x = nx; y = ny;
      }
    }
    for (let i = 0; i < 20; i++) {          // moss cap, thicker left
      const x = 84 + Math.pow(r(), 1.4) * 220;
      const y = 84 + r() * 66 + (x - 84) * 0.16;
      oval(x, y, 20 + r() * 34, 10 + r() * 14,
           ['#3d9a44', '#2c7d36', '#57b53a'][(r() * 3) | 0]);
    }
    for (let i = 0; i < 26; i++) {          // lichen colonies
      const x = 76 + r() * 238, y = 120 + r() * 150;
      oval(x, y, 5 + r() * 9, 4 + r() * 7,
           r() < 0.5 ? 'rgba(196,208,170,.8)' : 'rgba(214,176,120,.75)');
    }
    for (let i = 0; i < 18; i++) {          // grass at the foot
      const x = 52 + r() * 284;
      quadStroke(c, x, 312, x + (r() - 0.5) * 18, 282,
                 x + (r() - 0.5) * 48, 252 + r() * 34,
                 r() < 0.5 ? '#2c9440' : '#46c236', 4.5);
    }
    blob(c, 196, 306, 168, 16, 'rgba(30,40,30,.42)');
    return map;
  }
  /* Boulder: bigger than the rock, sedimentary strata bands, a
     shadowed undercut and satellite stones painted at its base. */
  function boulderTexture(seed, tier) {
    const { ctx: c, map } = sheet(640, 512, 640);
    const { path, linear, oval } = artist(c);
    const r = random(seed);
    const body = path(
      'M58 452 L84 258 L196 118 L368 66 L520 148 L584 330 ' +
      'L568 452 Q320 488 58 452 Z',
      linear(80, 80, 580, 470, '#a8adb0', '#6f767c'));
    pigment(c, body, 64, 72, 516, 398, 2600, seed + 13,
            'rgba(46,52,58,.32)', 'rgba(230,236,238,.28)');
    c.save();
    c.clip(body);
    for (let band = 0; band < 6; band++) {  // strata, wavy not ruled
      const yBase = 168 + band * 52 + (r() - 0.5) * 14;
      let d = `M40 ${yBase}`;
      for (let x = 40; x <= 600; x += 56) {
        d += ` Q${x + 28} ${yBase + Math.sin(x * 0.02 + band) * 13} ` +
             `${x + 56} ${yBase + (r() - 0.5) * 10}`;
      }
      c.strokeStyle = band % 2 ? 'rgba(58,64,70,.5)'
                               : 'rgba(210,216,218,.42)';
      c.lineWidth = 7 + r() * 7;
      c.stroke(new Path2D(d));
    }
    oval(512, 392, 120, 92, 'rgba(38,44,50,.46)');   // undercut shade
    oval(238, 138, 168, 66, 'rgba(246,250,250,.34)'); // sky-lit crown
    c.restore();
    for (let i = 0; i < 26; i++) {          // moss in the strata seams
      const x = 110 + r() * 420;
      const y = 150 + ((r() * 5) | 0) * 54 + r() * 22;
      oval(x, y, 22 + r() * 40, 9 + r() * 12,
           ['#357f3a', '#2c7d36', '#4da34e'][(r() * 3) | 0]);
    }
    for (const [x, s] of [[86, 1], [150, 0.62], [528, 0.8],
                          [584, 0.5]]) {    // satellite stones
      path(`M${x - 44 * s} 470 L${x - 26 * s} ${470 - 52 * s} ` +
           `L${x + 18 * s} ${470 - 66 * s} L${x + 46 * s} 470 Z`,
           '#8d949a');
      oval(x - 8 * s, 470 - 52 * s, 20 * s, 9 * s, '#3d9a44');
    }
    for (let i = 0; i < 30; i++) {
      const x = 70 + r() * 500;
      quadStroke(c, x, 500, x + (r() - 0.5) * 22, 466,
                 x + (r() - 0.5) * 60, 428 + r() * 38,
                 r() < 0.5 ? '#2c9440' : '#57b53a', 5);
    }
    blob(c, 320, 486, 272, 22, 'rgba(30,40,30,.44)');
    return map;
  }
  /* Fallen log: bark furrows along the grain, moss cap, shelf fungi,
     cut-end rings and a root plate at the far end. */
  function logTexture(seed, tier, mood) {
    const { ctx: c, map } = sheet(768, 320, 768);
    const { path, linear, oval } = artist(c);
    const r = random(seed);
    const pal = palette(tier, mood);
    const body = path('M64 118 Q384 74 688 108 L700 224 ' +
                      'Q384 272 72 232 Z',
      linear(0, 80, 0, 260, '#7d5a36', '#5f4126', '#43301c'));
    furStrokes(c, body, 70, 86, 624, 168, 620, seed + 17,
      ['rgba(38,24,10,.52)', 'rgba(186,142,90,.44)'], 62, 0.1);
    c.save();
    c.clip(body);
    for (let i = 0; i < 12; i++) {          // long split cracks
      const y = 112 + r() * 118;
      const x = 90 + r() * 420;
      quadStroke(c, x, y, x + 90, y + (r() - 0.5) * 16,
                 x + 170 + r() * 120, y + (r() - 0.5) * 22,
                 'rgba(28,18,8,.66)', 3.4);
    }
    oval(384, 252, 320, 30, 'rgba(24,16,8,.5)');     // damp underside
    c.restore();
    for (let i = 0; i < 30; i++) {          // moss along the top
      oval(96 + r() * 560, 92 + r() * 40, 26 + r() * 48, 11 + r() * 15,
           ['#3d9a44', '#2c7d36', '#57b53a'][(r() * 3) | 0]);
    }
    for (let i = 0; i < 9; i++) {           // shelf fungi brackets
      const x = 130 + r() * 470, y = 196 + r() * 44;
      const w = 22 + r() * 26;
      path(`M${x - w} ${y} Q${x} ${y - w * 0.72} ${x + w} ${y} ` +
           `Q${x} ${y + w * 0.3} ${x - w} ${y} Z`, '#c9b18a');
      path(`M${x - w * 0.7} ${y - 2} Q${x} ${y - w * 0.52} ` +
           `${x + w * 0.7} ${y - 2}`, null, '#8a6c46', 3.4);
    }
    oval(694, 166, 42, 60, '#cfa96e', '#5f4126', 6);  // cut end
    for (const rad of [46, 34, 22, 11]) {
      oval(694, 166, rad * 0.7, rad, null, 'rgba(122,86,44,.85)', 3.6);
    }
    blob(c, 694, 166, 5, 7, '#8a653c');
    for (const flip of [-1, 0, 1]) {        // root plate spikes
      quadStroke(c, 72, 176, 40, 176 + flip * 52, 14 + r() * 20,
                 176 + flip * 92, '#5a4028', 15);
    }
    c.lineCap = 'round';
    for (let i = 0; i < 40; i++) {          // fern + grass at base
      const x = 70 + r() * 620;
      quadStroke(c, x, 314, x + (r() - 0.5) * 34, 272,
                 x + (r() - 0.5) * 88, 232 - r() * 40,
                 r() < 0.5 ? pal.light : pal.mid, 5);
    }
    blob(c, 384, 306, 330, 18, 'rgba(24,38,20,.44)');
    return map;
  }
  /* Stump: flared roots, sawn top with rings and a wedge crack,
     moss, sprouting shoots and toadstools on the shaded side. */
  function stumpTexture(seed, tier, mood) {
    const { ctx: c, map } = sheet(448, 448, 448);
    const { path, linear, oval } = artist(c);
    const r = random(seed);
    const pal = palette(tier, mood);
    for (const [x, flip] of [[150, -1], [298, 1], [196, -0.5],
                             [258, 0.55]]) {
      path(`M${x} 356 Q${x + flip * 78} 388 ${x + flip * 112} 420 ` +
           `Q${x + flip * 36} 414 ${x} 398 Z`, '#4e3620');
    }
    const body = path('M140 150 L132 392 Q224 424 316 392 L308 150 ' +
                      'Q224 122 140 150 Z',
      linear(132, 0, 316, 0, '#6b4a2a', '#966f42', '#4e3620'));
    furStrokes(c, body, 136, 156, 176, 248, 330, seed + 19,
      ['rgba(38,24,10,.52)', 'rgba(198,154,98,.42)'], 48, Math.PI / 2);
    oval(224, 142, 92, 31, '#d8b078', '#5f4126', 6);
    for (const rad of [70, 52, 34, 17]) {
      oval(224, 142, rad, rad * 0.34, null, 'rgba(132,94,48,.88)', 4);
    }
    stroke(c, 224, 142, 292, 126, 'rgba(90,60,30,.9)', 4.5);
    stroke(c, 224, 142, 168, 158, 'rgba(90,60,30,.75)', 3.6);
    for (let i = 0; i < 18; i++) {          // moss creeping up
      oval(146 + r() * 156, 152 + r() * 92, 18 + r() * 34, 9 + r() * 13,
           ['#3d9a44', '#2c7d36'][(r() * 2) | 0]);
    }
    for (let i = 0; i < 6; i++) {           // sprouting shoots
      const x = 156 + r() * 136;
      quadStroke(c, x, 150, x + (r() - 0.5) * 22, 108,
                 x + (r() - 0.5) * 52, 72 - r() * 26, pal.mid, 5);
      leafShape(c, x, 92 - r() * 24, 30, 10,
                -1.9 + r() * 1.2, pal.hi);
    }
    for (const [x, y, s] of [[112, 392, 1.15], [336, 400, 0.9],
                             [306, 418, 0.66], [138, 420, 0.6]]) {
      oval(x, y, 8 * s, 16 * s, '#f2e4c8');
      path(`M${x - 23 * s} ${y - 10 * s} Q${x} ${y - 40 * s} ` +
           `${x + 23 * s} ${y - 10 * s} Z`, '#c9402e', INK, 2.6);
      oval(x - 7 * s, y - 21 * s, 3.8 * s, 3.8 * s, '#ffffff');
      oval(x + 8 * s, y - 15 * s, 2.8 * s, 2.8 * s, '#ffffff');
    }
    c.lineCap = 'round';
    for (let i = 0; i < 32; i++) {
      const x = 48 + r() * 352;
      quadStroke(c, x, 444, x + (r() - 0.5) * 28, 404,
                 x + (r() - 0.5) * 66, 372 - r() * 36,
                 r() < 0.5 ? pal.light : pal.mid, 4.6);
    }
    return map;
  }
  /* Mushroom cluster: mixed caps (red fly agaric, brown bolete,
     pale russula) with gill shading over painted leaf litter. */
  function mushroomTexture(seed) {
    const { ctx: c, map } = sheet(448, 320, 448);
    const { path, oval } = artist(c);
    const r = random(seed);
    for (let i = 0; i < 60; i++) {          // litter bed
      leafShape(c, 30 + r() * 388, 252 + r() * 58, 34 + r() * 30,
                12 + r() * 8, r() * Math.PI,
                ['#8a653c', '#a87c48', '#6e4f2c', '#b58a52'][(r() * 4) | 0]);
    }
    const caps = [
      { cap: '#c9402e', spot: '#ffffff', gill: '#f2e4c8' },
      { cap: '#8a5a34', spot: '#c9a068', gill: '#e8d9b8' },
      { cap: '#d8c9a8', spot: '#b59a72', gill: '#f6ecd6' },
      { cap: '#a85a4a', spot: '#e8c9b8', gill: '#f2e0cc' },
    ];
    const shrooms = 8 + ((r() * 4) | 0);
    for (let i = 0; i < shrooms; i++) {
      const x = 52 + (i / shrooms) * 348 + (r() - 0.5) * 40;
      const s = 0.55 + r() * 0.95;
      const baseY = 292 + (r() - 0.5) * 26;
      const stemH = 62 * s;
      const kind = caps[(r() * caps.length) | 0];
      path(`M${x - 11 * s} ${baseY} L${x - 7 * s} ${baseY - stemH} ` +
           `L${x + 7 * s} ${baseY - stemH} L${x + 12 * s} ${baseY} Z`,
           '#efe3c8');
      oval(x, baseY - stemH + 4, 34 * s, 10 * s, kind.gill);
      path(`M${x - 42 * s} ${baseY - stemH} ` +
           `Q${x} ${baseY - stemH - 58 * s} ${x + 42 * s} ` +
           `${baseY - stemH} Q${x} ${baseY - stemH + 13 * s} ` +
           `${x - 42 * s} ${baseY - stemH} Z`, kind.cap, INK, 2.4);
      for (let spot = 0; spot < 6; spot++) {
        oval(x + (r() - 0.5) * 58 * s,
             baseY - stemH - 8 * s - r() * 26 * s,
             4.4 * s, 3.4 * s, kind.spot);
      }
      blob(c, x - 14 * s, baseY - stemH - 30 * s, 9 * s, 5 * s,
           'rgba(255,255,255,.4)', -0.5);
    }
    for (let i = 0; i < 20; i++) {          // moss tufts between
      oval(36 + r() * 376, 282 + r() * 30, 16 + r() * 24, 7 + r() * 8,
           ['#3d9a44', '#2c7d36'][(r() * 2) | 0]);
    }
    return map;
  }
  /* Riverbank reeds and cattails: tall stems, brown sausage heads,
     strap leaves and a few seed-fluff heads catching light. */
  function reedTexture(seed, mood) {
    const { ctx: c, map } = sheet(512, 640, 512);
    const r = random(seed);
    const pal = palette(0, mood);
    c.lineCap = 'round';
    const stems = 26 + ((r() * 8) | 0);
    for (let i = 0; i < stems; i++) {
      const x = 36 + (i / stems) * 440 + (r() - 0.5) * 30;
      const hgt = 380 + r() * 220;
      const lean = (r() - 0.5) * 74;
      quadStroke(c, x, 640, x + lean * 0.3, 640 - hgt * 0.6,
                 x + lean, 640 - hgt,
                 r() < 0.5 ? '#3d8a4a' : '#2c7d46', 5.5);
      if (r() < 0.52) {                     // cattail head + spike
        const hx = x + lean * 0.92, hy = 640 - hgt + 66;
        blob(c, hx, hy, 11, 52, '#6e4526');
        blob(c, hx - 4, hy - 12, 4.5, 36, '#96683c');
        stroke(c, hx, hy - 50, hx + lean * 0.08, hy - 104,
               '#c9b18a', 4);
      } else if (r() < 0.4) {               // seed fluff
        const hx = x + lean, hy = 640 - hgt;
        for (let f = 0; f < 9; f++) {
          stroke(c, hx, hy + 16, hx + (r() - 0.5) * 44,
                 hy - 14 - r() * 26, 'rgba(246,240,222,.9)', 2.6);
        }
        blob(c, hx, hy + 8, 9, 20, 'rgba(232,220,192,.85)');
      }
    }
    for (let i = 0; i < 34; i++) {          // strap leaves
      const x = 30 + r() * 452;
      const hgt = 220 + r() * 300;
      leafShape(c, x, 640, hgt, 12 + r() * 7,
                -Math.PI / 2 + (r() - 0.5) * 0.72,
                r() < 0.42 ? pal.hi : pal.light);
    }
    blob(c, 256, 626, 238, 20, 'rgba(70,120,110,.42)');  // wet base
    for (let i = 0; i < 16; i++) {          // foam flecks at waterline
      blob(c, 40 + r() * 432, 618 + r() * 18, 10 + r() * 18, 3.4,
           'rgba(240,250,248,.65)');
    }
    return map;
  }
  /* Fort-yard weeds: dusty rosettes, dandelion clocks, cracked dry
     dirt and grit — trampled ground, not meadow. */
  function fortWeedTexture(seed) {
    const { ctx: c, map } = sheet(448, 320, 448);
    const { oval } = artist(c);
    const r = random(seed);
    oval(224, 292, 216, 34, 'rgba(150,118,78,.55)');
    speckle(c, r, 20, 240, 408, 72, 700,
            ['rgba(96,72,44,.5)', 'rgba(214,188,140,.5)',
             'rgba(120,120,118,.45)'], 4.5);
    c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {           // dry cracks
      let x = 50 + r() * 348, y = 276 + r() * 30;
      for (let k = 0; k < 3; k++) {
        const nx = x + 26 + r() * 44, ny = y + (r() - 0.5) * 16;
        stroke(c, x, y, nx, ny, 'rgba(84,62,38,.7)', 2.6);
        x = nx; y = ny;
      }
    }
    const rosettes = 9 + ((r() * 4) | 0);
    for (let i = 0; i < rosettes; i++) {
      const x = 44 + (i / rosettes) * 364 + (r() - 0.5) * 34;
      const baseY = 298 + (r() - 0.5) * 18;
      const s = 0.7 + r() * 0.7;
      for (let leaf = 0; leaf < 9; leaf++) {   // flat rosette leaves
        const a = -Math.PI / 2 + (leaf / 8 - 0.5) * 2.3;
        leafShape(c, x, baseY, (52 + r() * 30) * s, 11 * s, a,
                  r() < 0.5 ? '#5a7038' : '#7d9450');
      }
      if (r() < 0.55) {                     // dandelion clock
        const topY = baseY - (92 + r() * 60) * s;
        quadStroke(c, x, baseY, x + 8, (baseY + topY) / 2, x + 4, topY,
                   '#7d9450', 4);
        for (let f = 0; f < 16; f++) {
          const a = f / 16 * Math.PI * 2;
          stroke(c, x + 4, topY, x + 4 + Math.cos(a) * 21 * s,
                 topY + Math.sin(a) * 21 * s,
                 'rgba(250,248,238,.92)', 2.2);
        }
        blob(c, x + 4, topY, 6 * s, 6 * s, '#e8e2cc');
      } else if (r() < 0.6) {               // yellow dandelion flower
        const topY = baseY - (70 + r() * 44) * s;
        stroke(c, x, baseY, x - 3, topY, '#6d8444', 4);
        for (let p = 0; p < 13; p++) {
          const a = p / 13 * Math.PI * 2;
          leafShape(c, x - 3, topY, 19 * s, 4.6 * s, a, '#ffd94d');
        }
        blob(c, x - 3, topY, 6.5 * s, 6.5 * s, '#e8a83a');
      }
    }
    for (let i = 0; i < 22; i++) {          // grit stones
      oval(30 + r() * 388, 272 + r() * 40, 4 + r() * 8, 3 + r() * 5,
           r() < 0.5 ? '#9a938a' : '#b8b0a2', 'rgba(70,60,48,.5)', 1.4);
    }
    return map;
  }
  /* Distant mountain ridge panel: layered blue-grey silhouette,
     snow patches on the high shoulder, conifer speckle on the
     lower slope and a haze band melting the base into fog. */
  function mountainTexture(seed, tier) {
    const { ctx: c, map } = sheet(1536, 640, 1536);
    const { path, linear, oval } = artist(c);
    const r = random(seed);
    const far = tier === 2;
    const rockHi = far ? '#8fa8bc' : '#7d99b0';
    const rockLo = far ? '#5f7d94' : '#4e6d84';
    const peaks = [];
    let d = 'M0 640 L0 470';
    for (let i = 0; i <= 10; i++) {
      const x = i * 153.6;
      const peakY = 120 + Math.abs(Math.sin(i * 1.7 + seed)) * 190
                  + r() * 60;
      peaks.push([x, peakY]);
      d += ` L${x.toFixed(0)} ${peakY.toFixed(0)}`;
      if (i < 10) {
        d += ` L${(x + 76).toFixed(0)} ${(peakY + 96 + r() * 70).toFixed(0)}`;
      }
    }
    const ridge = path(d + ' L1536 640 Z',
      linear(0, 90, 0, 640, rockHi, rockLo));
    c.save();
    c.clip(ridge);
    for (const [x, y] of peaks) {           // shaded east faces
      path(`M${x} ${y} L${x + 150} ${y + 190} L${x + 40} ${y + 260} Z`,
           'rgba(40,60,78,.34)');
      path(`M${x} ${y} L${x - 130} ${y + 170} L${x - 30} ${y + 240} Z`,
           'rgba(226,240,248,.26)');
    }
    for (const [x, y] of peaks) {           // snow on high shoulders
      if (y > 250) continue;
      path(`M${x - 58} ${y + 74} L${x} ${y + 6} L${x + 62} ${y + 80} ` +
           `L${x + 26} ${y + 62} L${x + 4} ${y + 92} L${x - 24} ` +
           `${y + 60} Z`, 'rgba(248,252,252,.94)');
    }
    for (let i = 0; i < 900; i++) {         // conifer speckle, low slope
      const x = r() * 1536;
      const y = 400 + Math.pow(r(), 0.7) * 232;
      const s = 5 + (y - 400) / 232 * 13;
      path(`M${x} ${y - s} L${x + s * 0.42} ${y} L${x - s * 0.42} ${y} Z`,
           far ? 'rgba(52,88,84,.75)' : 'rgba(34,78,62,.85)');
    }
    oval(768, 618, 820, 66, far ? 'rgba(196,220,232,.5)'
                                : 'rgba(178,210,226,.42)');
    c.restore();
    return map;
  }
  /* Painted cloud card: clustered puffs, shaded belly, wispy tail.
     Alpha feathers at the edges so drift never shows a rectangle. */
  function cloudTexture(seed, warm) {
    const { ctx: c, map } = sheet(768, 384, 768);
    const { oval, radial } = artist(c);
    const r = random(seed);
    const puffs = 15 + ((r() * 6) | 0);
    for (let i = 0; i < puffs; i++) {
      const u = i / (puffs - 1);
      const x = 110 + u * 548 + (r() - 0.5) * 60;
      const arch = Math.sin(u * Math.PI);
      const y = 216 - arch * 86 + (r() - 0.5) * 34;
      const rad = 52 + arch * 66 + r() * 30;
      oval(x, y, rad, rad * 0.66,
           radial(x, y - rad * 0.3, rad,
                  warm ? 'rgba(255,244,226,.96)' : 'rgba(255,255,255,.96)',
                  'rgba(238,246,252,.78)', 'rgba(226,238,248,0)'));
    }
    for (let i = 0; i < 9; i++) {           // shaded belly
      const x = 150 + r() * 468;
      oval(x, 248 + r() * 30, 62 + r() * 70, 26 + r() * 20,
           warm ? 'rgba(216,190,178,.5)' : 'rgba(178,204,226,.52)');
    }
    for (let i = 0; i < 7; i++) {           // wispy tail strokes
      const y = 262 + i * 13 + r() * 8;
      quadStroke(c, 120 + r() * 120, y, 384, y + 16,
                 560 + r() * 130, y + (r() - 0.5) * 22,
                 'rgba(244,250,252,.5)', 9 - i);
    }
    for (let i = 0; i < 10; i++) {          // bright crowns
      const x = 170 + r() * 428;
      oval(x, 128 + r() * 56, 34 + r() * 44, 20 + r() * 22,
           'rgba(255,255,255,.85)');
    }
    return map;
  }
  /* Flat ground-detail patch textures, alpha-feathered at the rim:
     leaf litter, pine-needle mat, cracked mud, river gravel. */
  function groundPatchTexture(seed, kind) {
    const { ctx: c, map } = sheet(512);
    const { oval, radial } = artist(c);
    const r = random(seed);
    const bases = {
      litter: ['rgba(122,88,50,.92)', 'rgba(122,88,50,0)'],
      needle: ['rgba(96,66,38,.92)', 'rgba(96,66,38,0)'],
      mud: ['rgba(110,84,56,.94)', 'rgba(110,84,56,0)'],
      gravel: ['rgba(148,146,138,.92)', 'rgba(148,146,138,0)'],
      moss: ['rgba(52,116,54,.9)', 'rgba(52,116,54,0)'],
    };
    const base = bases[kind] || bases.litter;
    oval(256, 256, 252, 252, radial(256, 256, 252,
         base[0], [0.72, base[0]], base[1]));
    c.save();
    c.beginPath();
    c.arc(256, 256, 238, 0, Math.PI * 2);
    c.clip();
    if (kind === 'litter') {
      for (let i = 0; i < 340; i++) {
        const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 228;
        leafShape(c, 256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad,
                  26 + r() * 30, 11 + r() * 9, r() * Math.PI * 2,
                  ['#a87c48', '#8a653c', '#c49a5a', '#7d5a34',
                   '#b58a52'][(r() * 5) | 0]);
      }
    } else if (kind === 'needle') {
      c.lineCap = 'round';
      for (let i = 0; i < 1500; i++) {
        const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 232;
        const x = 256 + Math.cos(a) * rad, y = 256 + Math.sin(a) * rad;
        const th = r() * Math.PI;
        stroke(c, x, y, x + Math.cos(th) * (16 + r() * 22),
               y + Math.sin(th) * (16 + r() * 22),
               r() < 0.5 ? '#7d5230' : '#a87c48', 2.2);
      }
      for (let i = 0; i < 26; i++) {        // fallen cones in the mat
        const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 210;
        const x = 256 + Math.cos(a) * rad, y = 256 + Math.sin(a) * rad;
        oval(x, y, 9, 15, '#6b4526', r() * Math.PI);
        oval(x - 3, y - 4, 4, 7, '#9c7040', r() * Math.PI);
      }
    } else if (kind === 'mud') {
      for (let i = 0; i < 40; i++) {        // polygonal dry cracks
        let x = 60 + r() * 392, y = 60 + r() * 392;
        for (let k = 0; k < 4; k++) {
          const nx = x + (r() - 0.5) * 110, ny = y + (r() - 0.5) * 110;
          stroke(c, x, y, nx, ny, 'rgba(66,48,30,.75)', 3.4);
          x = nx; y = ny;
        }
      }
      for (let i = 0; i < 30; i++) {        // damp dark pools
        oval(70 + r() * 372, 70 + r() * 372, 20 + r() * 44,
             12 + r() * 24, 'rgba(74,58,40,.55)');
      }
      speckle(c, r, 40, 40, 432, 432, 800,
              ['rgba(60,44,28,.4)', 'rgba(206,178,132,.4)'], 4);
    } else if (kind === 'gravel') {
      for (let i = 0; i < 620; i++) {
        const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 232;
        const x = 256 + Math.cos(a) * rad, y = 256 + Math.sin(a) * rad;
        oval(x, y, 5 + r() * 13, 4 + r() * 9,
             ['#a8a29a', '#8d949c', '#c0b8aa', '#7d848c'][(r() * 4) | 0],
             'rgba(66,62,56,.55)', 1.6);
        oval(x - 3, y - 3, 3.4, 2.4, 'rgba(240,242,240,.6)');
      }
    } else {
      for (let i = 0; i < 260; i++) {       // moss cushions
        const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * 226;
        oval(256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad,
             16 + r() * 34, 10 + r() * 20,
             ['#3d9a44', '#2c7d36', '#57b53a', '#357f3a'][(r() * 4) | 0]);
      }
      speckle(c, r, 40, 40, 432, 432, 1100,
              ['rgba(18,70,26,.4)', 'rgba(170,240,160,.32)'], 3.4);
    }
    c.restore();
    return map;
  }

  /* ================= composition helpers ================= */
  function makeCtx(parent, kind, mood, seed) {
    const root = bundle(parent, 0, 0, 0, `flora-${kind}`);
    return { root, kind, mood, seed, swayers: [], clouds: [],
             instSway: [], r: random(seed) };
  }
  function variants(make, count) {
    const maps = [];
    for (let i = 0; i < count; i++) maps.push(make(i));
    return maps;
  }
  function pick(r, maps) {
    return maps[(r() * maps.length) | 0];
  }
  /* Sky-distance card (mountains, clouds): absolute height, fog off
     because the painter already baked the haze into its palette;
     scene fog would erase it past the fog far plane. */
  function skyCard(ctx, map, w, h, x, y, z, order, opacity = 1) {
    const mesh = new THREE.Mesh(unitCard, new THREE.MeshBasicMaterial({
      map, transparent: true, alphaTest: 0.03, depthWrite: false,
      side: THREE.DoubleSide, fog: false, opacity,
    }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, 1);
    mesh.renderOrder = order;
    ctx.root.add(mesh);
    return mesh;
  }
  function addBackdrop(ctx, opts = {}) {
    const seed = ctx.seed + 7000;
    const farRidge = mountainTexture(seed + 1, 2);
    const nearRidge = mountainTexture(seed + 2, 1);
    skyCard(ctx, farRidge, 62, 13.5, -4, 1.1, -34, -9, 0.92);
    skyCard(ctx, nearRidge, 48, 9.5, 5, 0.7, -26, -8, 0.96);
    if (opts.ridge !== false) {
      const sideRidge = mountainTexture(seed + 3, 2);
      const side = skyCard(ctx, sideRidge, 40, 8, -19, 0.9, -21, -8, 0.8);
      side.rotation.y = 0.42;
    }
    const cloudMaps = variants(i => cloudTexture(seed + 20 + i * 7,
                                                  opts.warmClouds), 3);
    const n = opts.clouds === undefined ? 5 : opts.clouds;
    for (let i = 0; i < n; i++) {
      const w = 9 + ctx.r() * 9;
      const x = -20 + ctx.r() * 40;
      const y = 8.5 + ctx.r() * 5.5;
      const z = -27 - ctx.r() * 8;
      const cloud = skyCard(ctx, pick(ctx.r, cloudMaps), w, w * 0.42,
                            x, y, z, -7, 0.82 + ctx.r() * 0.18);
      ctx.clouds.push({ obj: cloud, baseX: x, span: 52,
                        speed: 0.14 + ctx.r() * 0.2,
                        phase: ctx.r() * 52 });
    }
  }
  /* Depth rows of pines: each row farther, taller in world units,
     cooler in palette tier, so projected size stays layered. Young
     and old variants mix; snags punctuate when the world is bleak. */
  function addPineRows(ctx, rows) {
    for (const row of rows) {
      const young = variants(i => pineYoungTexture(
        ctx.seed + row.tier * 131 + i * 37, row.tier, ctx.mood), 2);
      const old = variants(i => pineOldTexture(
        ctx.seed + 900 + row.tier * 149 + i * 41, row.tier, ctx.mood), 2);
      const snag = pineSnagTexture(ctx.seed + 1800 + row.tier * 53,
                                   row.tier);
      const pts = rowPoints(ctx.r, row.n, row.z, row.depth, row.xHalf || 14);
      for (const [x, z] of pts) {
        const roll = ctx.r();
        const isSnag = roll < (row.snagChance || 0);
        const isOld = !isSnag && roll < (row.snagChance || 0)
                    + (row.oldChance === undefined ? 0.45 : row.oldChance);
        const map = isSnag ? snag : pick(ctx.r, isOld ? old : young);
        const h = mix(row.h[0], row.h[1], Math.pow(ctx.r(), 0.85));
        const w = h * (isOld ? 0.62 : isSnag ? 0.42 : 0.5)
                * (0.88 + ctx.r() * 0.28);
        const tree = placeCard(ctx.root, map, w, h, x, z, {
          tint: tierTint(row.tier, ctx.r, ctx.mood),
          ry: (ctx.r() - 0.5) * 0.5,
          lean: (ctx.r() - 0.5) * 0.03,
          shadow: row.tier === 0,
        });
        registerSway(ctx, tree, 0.006 + row.tier * 0.002,
                     ctx.r() * 9);
      }
    }
  }
  function heroTree(ctx, kindName, x, z, h, tier = 0) {
    const seed = ctx.seed + Math.round((x + 20) * 97 + (z + 20) * 57);
    const painters = {
      young: () => pineYoungTexture(seed, tier, ctx.mood),
      old: () => pineOldTexture(seed, tier, ctx.mood),
      snag: () => pineSnagTexture(seed, tier),
      willow: () => willowTexture(seed, tier, ctx.mood),
    };
    const map = (painters[kindName] || painters.young)();
    const widthRatio = kindName === 'old' ? 0.66
      : kindName === 'willow' ? 0.98 : kindName === 'snag' ? 0.46 : 0.52;
    return crossedCard(ctx, map, h * widthRatio, h, x, z, {
      name: `hero-${kindName}`,
      tint: tierTint(tier, ctx.r, ctx.mood),
      shadow: true, blob: 0.38, swayAmp: 0.008,
      phase: x * 1.7 + z * 0.9,
    });
  }
  function shrubScatter(ctx, spots, opts = {}) {
    const maps = variants(i => bushTexture(
      ctx.seed + 2400 + i * 61, opts.tier || 0, ctx.mood,
      opts.berries && i % 2 === 0), 3);
    instancedCards(ctx, maps[0], spots.filter((_, i) => i % 3 === 0),
      (x, z, r) => { const s = mix(opts.sMin || 0.7, opts.sMax || 1.25, r());
                     return [s * 1.5, s * 1.12]; },
      { seed: ctx.seed + 2401, tier: opts.tier || 0, mood: ctx.mood,
        swayAmp: 0.012, swaySpeed: 0.9 });
    instancedCards(ctx, maps[1], spots.filter((_, i) => i % 3 === 1),
      (x, z, r) => { const s = mix(opts.sMin || 0.7, opts.sMax || 1.25, r());
                     return [s * 1.44, s * 1.08]; },
      { seed: ctx.seed + 2402, tier: opts.tier || 0, mood: ctx.mood,
        swayAmp: 0.012, swaySpeed: 0.95 });
    instancedCards(ctx, maps[2], spots.filter((_, i) => i % 3 === 2),
      (x, z, r) => { const s = mix(opts.sMin || 0.7, opts.sMax || 1.25, r());
                     return [s * 1.56, s * 1.16]; },
      { seed: ctx.seed + 2403, tier: opts.tier || 0, mood: ctx.mood,
        swayAmp: 0.012, swaySpeed: 1.0 });
  }
  function groundCover(ctx, spots, opts = {}) {
    const grassMaps = variants(i => grassTexture(
      ctx.seed + 3100 + i * 29, opts.grassVariant === undefined
        ? i % 3 : opts.grassVariant, ctx.mood), 3);
    const fernMap = fernTexture(ctx.seed + 3300, opts.tier || 0, ctx.mood);
    const flowerMaps = variants(i => flowerTexture(
      ctx.seed + 3500 + i * 43, i % 4, ctx.mood), 2);
    const fernShare = opts.fernShare === undefined ? 0.18 : opts.fernShare;
    const flowerShare = opts.flowerShare || 0;
    const grassSpots = [];
    const fernSpots = [];
    const flowerSpots = [];
    for (const pt of spots) {
      const roll = ctx.r();
      if (roll < fernShare) fernSpots.push(pt);
      else if (roll < fernShare + flowerShare) flowerSpots.push(pt);
      else grassSpots.push(pt);
    }
    grassMaps.forEach((map, i) => {
      instancedCards(ctx, map,
        grassSpots.filter((_, k) => k % 3 === i),
        (x, z, r) => { const s = mix(opts.sMin || 0.5, opts.sMax || 0.95, r());
                       return [s * 0.86, s * 0.62]; },
        { seed: ctx.seed + 3110 + i, tier: opts.tier || 0,
          mood: ctx.mood, swayAmp: 0.03, swaySpeed: 1.5 });
    });
    instancedCards(ctx, fernMap, fernSpots,
      (x, z, r) => { const s = mix(0.62, 1.05, r());
                     return [s * 1.25, s * 0.9]; },
      { seed: ctx.seed + 3310, tier: opts.tier || 0, mood: ctx.mood,
        swayAmp: 0.018, swaySpeed: 1.05 });
    flowerMaps.forEach((map, i) => {
      instancedCards(ctx, map,
        flowerSpots.filter((_, k) => k % 2 === i),
        (x, z, r) => { const s = mix(0.5, 0.82, r());
                       return [s, s]; },
        { seed: ctx.seed + 3510 + i, tier: 0, mood: ctx.mood,
          swayAmp: 0.035, swaySpeed: 1.7 });
    });
  }
  function stoneScatter(ctx, spots, opts = {}) {
    const rockMaps = variants(i => rockTexture(
      ctx.seed + 4100 + i * 71, opts.tier || 0), 2);
    const boulderMap = boulderTexture(ctx.seed + 4300, opts.tier || 0);
    const bigSpots = spots.filter((_, i) => i % 5 === 0);
    const smallSpots = spots.filter((_, i) => i % 5 !== 0);
    rockMaps.forEach((map, i) => {
      instancedCards(ctx, map,
        smallSpots.filter((_, k) => k % 2 === i),
        (x, z, r) => { const s = mix(opts.sMin || 0.34,
                                     opts.sMax || 0.72, r());
                       return [s * 1.2, s]; },
        { seed: ctx.seed + 4110 + i, tier: opts.tier || 0,
          cross: false, rySpread: 0.7 });
    });
    for (const [x, z] of bigSpots) {
      const s = mix(0.95, 1.5, ctx.r()) * (opts.bigScale || 1);
      const boulder = placeCard(ctx.root, boulderMap, s * 1.28, s, x, z, {
        tint: tierTint(opts.tier || 0, ctx.r, ctx.mood),
        ry: (ctx.r() - 0.5) * 0.6, shadow: true, lift: -0.06,
      });
      blobShadow(ctx.root, groundAt, s * 1.5, s * 0.62, 0.42)(x, z + 0.08);
      boulder.name = 'boulder';
    }
  }
  function woodDressing(ctx, spots, opts = {}) {
    const logMaps = variants(i => logTexture(
      ctx.seed + 5100 + i * 83, opts.tier || 0, ctx.mood), 2);
    const stumpMap = stumpTexture(ctx.seed + 5300, opts.tier || 0,
                                  ctx.mood);
    const shroomMap = mushroomTexture(ctx.seed + 5500);
    spots.forEach(([x, z], i) => {
      const roll = ctx.r();
      if (roll < 0.42) {
        const w = mix(1.5, 2.3, ctx.r());
        const log = panel(pick(ctx.r, logMaps), w, w * 0.42, ctx.root,
                          x, groundAt(x, z) + w * 0.17, z, true);
        log.material = cardMaterial(log.material.map,
                                    tierTint(0, ctx.r, ctx.mood), 0.3);
        log.rotation.y = (ctx.r() - 0.5) * 0.9;
        blobShadow(ctx.root, groundAt, w * 1.1, w * 0.44, 0.44)(x, z + 0.06);
      } else if (roll < 0.78) {
        const s = mix(0.68, 1.02, ctx.r());
        crossedCard(ctx, stumpMap, s, s, x, z, {
          name: 'stump', tint: tierTint(0, ctx.r, ctx.mood),
          shadow: true, blob: 0.42, swayAmp: 0.002, phase: i * 1.3,
        });
      } else {
        const s = mix(0.62, 0.95, ctx.r());
        crossedCard(ctx, shroomMap, s * 1.35, s, x, z, {
          name: 'mushrooms', tint: tierTint(0, ctx.r, ctx.mood),
          blob: 0.3, swayAmp: 0.004, phase: i * 2.1,
        });
      }
    });
  }
  function patchScatter(ctx, kindName, spots, opts = {}) {
    const maps = variants(i => groundPatchTexture(
      ctx.seed + 6100 + i * 97, kindName), 2);
    for (const [x, z] of spots) {
      const w = mix(opts.wMin || 1.1, opts.wMax || 2.2, ctx.r());
      groundPatch(ctx, pick(ctx.r, maps), w, w * (0.62 + ctx.r() * 0.3),
                  x, z, ctx.r() * Math.PI, opts.opacity || 0.9);
    }
  }
  /* Low sparse foreground framing ONLY: side-biased, short, set back
     from the camera so the bottom of frame stays mostly clear ground
     (the set.js foreground-band defect must not return via Flora). */
  function foregroundCorners(ctx, opts = {}) {
    const spots = sideBiasPoints(ctx.r, opts.n || 26, 1.55, 2.35,
                                 2.9, 1.15);
    const map = grassTexture(ctx.seed + 6600, opts.variant || 0, ctx.mood);
    instancedCards(ctx, map, spots,
      (x, z, r) => { const s = mix(0.34, 0.52, r());
                     return [s * 0.9, s * 0.5]; },
      { seed: ctx.seed + 6610, mood: ctx.mood,
        swayAmp: 0.04, swaySpeed: 1.6 });
    if (opts.flowers) {
      const fSpots = sideBiasPoints(ctx.r, 10, 1.5, 2.2, 2.7, 1.3);
      instancedCards(ctx, flowerTexture(ctx.seed + 6700, 3, ctx.mood),
        fSpots, (x, z, r) => { const s = mix(0.34, 0.5, r());
                               return [s, s]; },
        { seed: ctx.seed + 6710, mood: ctx.mood,
          swayAmp: 0.045, swaySpeed: 1.8 });
    }
  }
  function berryThicket(ctx, cx, cz, scale = 1) {
    const maps = variants(i => berryCaneTexture(
      ctx.seed + 7100 + i * 59, 0, ctx.mood), 2);
    const offsets = [[0, 0, 1], [-0.85, -0.35, 0.82], [0.85, -0.3, 0.88],
                     [-0.4, 0.32, 0.66], [0.5, 0.36, 0.7]];
    offsets.forEach(([dx, dz, s], i) => {
      crossedCard(ctx, maps[i % 2], 1.85 * s * scale, 1.48 * s * scale,
                  cx + dx * scale, cz + dz * scale, {
        name: 'berry-cane', tint: tierTint(0, ctx.r, ctx.mood),
        shadow: true, blob: 0.4, swayAmp: 0.016, phase: i * 1.9 + cx,
      });
    });
  }

  /* ================= per-world composition ================= */
  function buildHook(parent) {
    const ctx = makeCtx(parent, 'hook', 'lush', 18231);
    addBackdrop(ctx, { clouds: 5 });
    addPineRows(ctx, [
      { n: 11, z: -6.4, depth: 1.6, h: [3.1, 5.0], tier: 0 },
      { n: 15, z: -9.2, depth: 2.0, h: [4.2, 6.8], tier: 1 },
      { n: 19, z: -12.4, depth: 2.4, h: [5.2, 8.4], tier: 2 },
    ]);
    heroTree(ctx, 'old', -3.1, -3.4, 4.9);
    heroTree(ctx, 'young', 3.3, -3.8, 4.4);
    berryThicket(ctx, -2.05, -1.55, 1.05);
    berryThicket(ctx, 2.3, -2.1, 0.92);
    berryThicket(ctx, -3.2, -3.1, 1.2);
    shrubScatter(ctx, ringPoints(ctx.r, 26, 2.7, 5.6, 0.6, -1.2,
                 laneGuard(2.2, -0.9)), { berries: true });
    groundCover(ctx, ringPoints(ctx.r, 300, 1.8, 6.2, 0.62, -0.8,
                laneGuard(2.25, -0.85)),
                { fernShare: 0.2, flowerShare: 0.1 });
    stoneScatter(ctx, ringPoints(ctx.r, 22, 2.5, 5.8, 0.58, -1.4,
                 laneGuard(2.1, -0.7)));
    woodDressing(ctx, [[-2.7, -2.6], [2.9, -1.4], [-1.9, -3.9],
                       [2.1, -4.2]]);
    patchScatter(ctx, 'litter',
      ringPoints(ctx.r, 16, 2.0, 5.4, 0.6, -1.0, laneGuard(1.9, -0.6)));
    patchScatter(ctx, 'moss',
      bandPoints(ctx.r, 10, -4.6, 4.6, -4.8, -2.6, null),
      { wMin: 1.4, wMax: 2.6 });
    foregroundCorners(ctx, { n: 22, flowers: true });
    return ctx;
  }
  function buildHunt(parent) {
    const ctx = makeCtx(parent, 'hunt', 'lush', 27417);
    addBackdrop(ctx, { clouds: 6, warmClouds: true });
    addPineRows(ctx, [
      { n: 9, z: -7.2, depth: 1.8, h: [3.4, 5.4], tier: 0,
        oldChance: 0.3 },
      { n: 14, z: -10.2, depth: 2.2, h: [4.6, 7.2], tier: 1 },
      { n: 20, z: -13.6, depth: 2.6, h: [5.6, 9.0], tier: 2 },
    ]);
    heroTree(ctx, 'snag', 3.6, -4.4, 4.6);
    heroTree(ctx, 'young', -3.8, -4.8, 4.2);
    heroTree(ctx, 'old', -4.6, -2.6, 4.4);
    groundCover(ctx, bandPoints(ctx.r, 420, -5.6, 5.6, -5.4, 1.7,
                laneGuard(2.0, -0.4)),
                { fernShare: 0.08, flowerShare: 0.24,
                  grassVariant: 2, sMin: 0.46, sMax: 0.86 });
    shrubScatter(ctx, sideBiasPoints(ctx.r, 18, -4.6, 0.6, 5.2, 2.7),
                 { berries: false, sMin: 0.6, sMax: 1.05 });
    stoneScatter(ctx, ringPoints(ctx.r, 18, 2.8, 6.4, 0.55, -1.6,
                 laneGuard(2.2, -0.6)), { sMin: 0.3, sMax: 0.6 });
    woodDressing(ctx, [[3.1, -2.2], [-3.4, -1.2], [2.4, -4.8]]);
    patchScatter(ctx, 'moss',
      bandPoints(ctx.r, 12, -5.0, 5.0, -4.4, 0.8, laneGuard(1.8, -0.2)),
      { opacity: 0.72 });
    foregroundCorners(ctx, { n: 18, flowers: true });
    return ctx;
  }
  function buildAttack(parent) {
    const ctx = makeCtx(parent, 'attack', 'lush', 39113);
    addBackdrop(ctx, { clouds: 4 });
    addPineRows(ctx, [
      { n: 12, z: -6.8, depth: 1.5, h: [3.0, 5.2], tier: 0 },
      { n: 16, z: -9.6, depth: 1.9, h: [4.0, 6.6], tier: 1 },
      { n: 20, z: -12.8, depth: 2.3, h: [5.0, 8.2], tier: 2 },
      { n: 24, z: -16.2, depth: 2.7, h: [6.0, 9.8], tier: 2 },
    ]);
    heroTree(ctx, 'old', -3.4, -3.2, 4.7);
    heroTree(ctx, 'young', 3.55, -3.5, 4.5);
    shrubScatter(ctx, ringPoints(ctx.r, 24, 3.0, 6.0, 0.58, -1.5,
                 laneGuard(2.45, -1.0)), { berries: true });
    groundCover(ctx, ringPoints(ctx.r, 330, 2.1, 6.6, 0.6, -0.9,
                laneGuard(2.4, -0.95)),
                { fernShare: 0.22, flowerShare: 0.05 });
    stoneScatter(ctx, ringPoints(ctx.r, 26, 2.6, 6.2, 0.56, -1.3,
                 laneGuard(2.3, -0.7)));
    woodDressing(ctx, [[-2.85, -2.3], [3.0, -2.7], [-2.3, -4.1],
                       [2.5, -4.4], [-3.7, -0.9]]);
    patchScatter(ctx, 'needle',
      bandPoints(ctx.r, 14, -5.2, 5.2, -5.2, -2.4, laneGuard(1.6, -9)),
      { wMin: 1.6, wMax: 3.0 });
    patchScatter(ctx, 'litter',
      ringPoints(ctx.r, 12, 2.4, 5.6, 0.58, -1.2, laneGuard(2.1, -0.7)));
    foregroundCorners(ctx, { n: 20 });
    return ctx;
  }
  function buildRescue(parent) {
    const ctx = makeCtx(parent, 'rescue', 'lush', 45197);
    addBackdrop(ctx, { clouds: 5, warmClouds: true });
    addPineRows(ctx, [
      { n: 10, z: -7.0, depth: 1.7, h: [3.2, 5.2], tier: 0,
        oldChance: 0.55 },
      { n: 15, z: -10.0, depth: 2.1, h: [4.4, 7.0], tier: 1 },
      { n: 19, z: -13.2, depth: 2.5, h: [5.4, 8.8], tier: 2 },
    ]);
    heroTree(ctx, 'old', 3.4, -3.6, 4.8);
    heroTree(ctx, 'young', -3.5, -4.0, 4.3);
    shrubScatter(ctx, ringPoints(ctx.r, 20, 2.9, 5.8, 0.58, -1.4,
                 laneGuard(2.3, -0.9)), { berries: false });
    groundCover(ctx, ringPoints(ctx.r, 280, 1.9, 6.0, 0.6, -0.8,
                laneGuard(2.3, -0.85)),
                { fernShare: 0.16, flowerShare: 0.08 });
    stoneScatter(ctx, ringPoints(ctx.r, 20, 2.6, 5.9, 0.56, -1.3,
                 laneGuard(2.2, -0.7)));
    woodDressing(ctx, [[-2.6, -1.8], [2.75, -2.0], [-2.2, -3.8],
                       [2.3, -4.1], [-3.5, -3.0], [3.6, -1.1]]);
    patchScatter(ctx, 'litter',
      bandPoints(ctx.r, 13, -4.8, 4.8, -4.6, 0.4, laneGuard(1.9, -0.4)));
    patchScatter(ctx, 'moss',
      clusterPoints(ctx.r, -2.9, -3.4, 6, 1.5, null),
      { wMin: 1.2, wMax: 2.2, opacity: 0.8 });
    foregroundCorners(ctx, { n: 18, flowers: true });
    return ctx;
  }
  function buildAlone(parent) {
    const ctx = makeCtx(parent, 'alone', 'dry', 51263);
    addBackdrop(ctx, { clouds: 3, warmClouds: true });
    addPineRows(ctx, [
      { n: 8, z: -7.4, depth: 1.9, h: [3.2, 5.0], tier: 0,
        snagChance: 0.42, oldChance: 0.2 },
      { n: 13, z: -10.6, depth: 2.3, h: [4.4, 7.0], tier: 1,
        snagChance: 0.3 },
      { n: 18, z: -14.0, depth: 2.7, h: [5.4, 8.8], tier: 2,
        snagChance: 0.22 },
    ]);
    heroTree(ctx, 'snag', -3.3, -3.6, 4.8);
    heroTree(ctx, 'snag', 3.7, -4.6, 4.3, 1);
    heroTree(ctx, 'old', 4.4, -2.4, 4.1);
    shrubScatter(ctx, sideBiasPoints(ctx.r, 13, -4.8, 0.4, 5.4, 2.8),
                 { sMin: 0.5, sMax: 0.92 });
    groundCover(ctx, bandPoints(ctx.r, 300, -5.8, 5.8, -5.2, 1.8,
                laneGuard(2.0, -0.4)),
                { fernShare: 0.03, flowerShare: 0.02,
                  grassVariant: 1, sMin: 0.42, sMax: 0.8 });
    stoneScatter(ctx, ringPoints(ctx.r, 30, 2.4, 6.6, 0.56, -1.2,
                 laneGuard(2.1, -0.6)), { sMin: 0.36, sMax: 0.85 });
    woodDressing(ctx, [[-2.8, -2.1], [3.0, -3.2], [-2.2, -4.4]]);
    patchScatter(ctx, 'mud',
      bandPoints(ctx.r, 15, -5.0, 5.0, -4.4, 1.2, laneGuard(1.7, -0.1)),
      { wMin: 1.3, wMax: 2.7, opacity: 0.82 });
    patchScatter(ctx, 'needle',
      clusterPoints(ctx.r, 3.4, -3.2, 7, 1.8, null));
    foregroundCorners(ctx, { n: 14, variant: 1 });
    return ctx;
  }
  function buildCrawl(parent) {
    const ctx = makeCtx(parent, 'crawl', 'dry', 60821);
    addBackdrop(ctx, { clouds: 3 });
    addPineRows(ctx, [
      { n: 9, z: -6.6, depth: 1.6, h: [3.0, 4.8], tier: 0,
        snagChance: 0.25, oldChance: 0.3 },
      { n: 14, z: -9.8, depth: 2.1, h: [4.2, 6.8], tier: 1,
        snagChance: 0.16 },
      { n: 18, z: -13.0, depth: 2.5, h: [5.2, 8.6], tier: 2 },
    ]);
    heroTree(ctx, 'snag', 3.2, -3.3, 4.4);
    heroTree(ctx, 'young', -3.6, -3.9, 4.1);
    groundCover(ctx, bandPoints(ctx.r, 380, -5.4, 5.4, -5.0, 2.0,
                laneGuard(1.55, -0.2)),
                { fernShare: 0.3, flowerShare: 0.03,
                  sMin: 0.4, sMax: 0.78 });
    shrubScatter(ctx, sideBiasPoints(ctx.r, 15, -4.4, 0.8, 5.0, 2.4),
                 { sMin: 0.52, sMax: 0.98 });
    stoneScatter(ctx, ringPoints(ctx.r, 24, 2.2, 6.0, 0.56, -1.1,
                 laneGuard(1.8, -0.4)), { sMin: 0.3, sMax: 0.66 });
    woodDressing(ctx, [[-2.5, -1.6], [2.7, -2.4], [-2.1, -3.7],
                       [2.3, -4.2], [-3.4, -2.9]]);
    patchScatter(ctx, 'litter',
      bandPoints(ctx.r, 20, -4.9, 4.9, -4.2, 1.4, laneGuard(1.35, 0.1)),
      { wMin: 1.2, wMax: 2.5 });
    patchScatter(ctx, 'mud',
      clusterPoints(ctx.r, 0.4, -2.8, 8, 2.4, laneGuard(1.2, -9)),
      { opacity: 0.78 });
    const shroomSpots = clusterPoints(ctx.r, -2.6, -2.2, 7, 1.1, null);
    const shroomMap = mushroomTexture(ctx.seed + 8100);
    instancedCards(ctx, shroomMap, shroomSpots,
      (x, z, r) => { const s = mix(0.5, 0.85, r());
                     return [s * 1.35, s]; },
      { seed: ctx.seed + 8110, mood: ctx.mood, swayAmp: 0.005 });
    foregroundCorners(ctx, { n: 16, variant: 1 });
    return ctx;
  }
  function buildRiver(parent) {
    const ctx = makeCtx(parent, 'river', 'river', 71993);
    addBackdrop(ctx, { clouds: 6 });
    addPineRows(ctx, [
      { n: 9, z: -8.0, depth: 1.8, h: [3.4, 5.4], tier: 0 },
      { n: 14, z: -11.0, depth: 2.2, h: [4.6, 7.4], tier: 1 },
      { n: 19, z: -14.4, depth: 2.6, h: [5.6, 9.2], tier: 2 },
    ]);
    heroTree(ctx, 'willow', -3.7, -3.8, 4.2);
    heroTree(ctx, 'willow', 4.0, -4.4, 3.8, 1);
    heroTree(ctx, 'young', -4.5, -2.2, 4.0);
    const reedMaps = variants(i => reedTexture(
      ctx.seed + 9100 + i * 67, ctx.mood), 2);
    const bankSpots = bandPoints(ctx.r, 150, -5.8, 5.8, -4.9, -3.1,
                                 laneGuard(1.7, -9));
    const sideSpots = sideBiasPoints(ctx.r, 70, -3.2, 1.4, 4.6, 2.5);
    reedMaps.forEach((map, i) => {
      const spots = bankSpots.concat(sideSpots)
        .filter((_, k) => k % 2 === i);
      instancedCards(ctx, map, spots,
        (x, z, r) => { const s = mix(0.85, 1.45, r());
                       return [s * 0.82, s * 1.18]; },
        { seed: ctx.seed + 9110 + i, mood: ctx.mood,
          swayAmp: 0.045, swaySpeed: 1.25 });
    });
    groundCover(ctx, bandPoints(ctx.r, 260, -5.6, 5.6, -5.2, 1.6,
                laneGuard(2.1, -0.5)),
                { fernShare: 0.24, flowerShare: 0.06,
                  grassVariant: 3 });
    shrubScatter(ctx, sideBiasPoints(ctx.r, 16, -4.8, 0.2, 5.4, 2.9),
                 { sMin: 0.62, sMax: 1.1 });
    stoneScatter(ctx, bandPoints(ctx.r, 34, -5.6, 5.6, -4.6, 1.2,
                 laneGuard(2.0, -0.4)),
                 { sMin: 0.32, sMax: 0.8, bigScale: 1.15 });
    woodDressing(ctx, [[-3.0, -2.6], [3.2, -3.0], [-2.4, -4.5]]);
    patchScatter(ctx, 'gravel',
      bandPoints(ctx.r, 18, -5.4, 5.4, -4.7, 0.9, laneGuard(1.8, -0.2)),
      { wMin: 1.4, wMax: 2.9 });
    patchScatter(ctx, 'moss',
      clusterPoints(ctx.r, -3.5, -3.6, 7, 1.7, null),
      { opacity: 0.85 });
    foregroundCorners(ctx, { n: 12 });
    return ctx;
  }
  function buildFort(parent) {
    const ctx = makeCtx(parent, 'fort', 'dusty', 83107);
    addBackdrop(ctx, { clouds: 4, warmClouds: true });
    addPineRows(ctx, [
      { n: 11, z: -11.5, depth: 2.0, h: [4.4, 6.8], tier: 1,
        oldChance: 0.35 },
      { n: 17, z: -14.8, depth: 2.5, h: [5.6, 9.0], tier: 2 },
      { n: 21, z: -18.4, depth: 2.9, h: [6.6, 10.6], tier: 2 },
    ]);
    heroTree(ctx, 'old', -4.8, -5.6, 4.6, 1);
    heroTree(ctx, 'young', 5.0, -6.0, 4.3, 1);
    const weedMaps = variants(i => fortWeedTexture(
      ctx.seed + 10100 + i * 73), 3);
    const yardSpots = bandPoints(ctx.r, 190, -5.2, 5.2, -4.6, 2.0,
                                 laneGuard(1.9, -0.3));
    weedMaps.forEach((map, i) => {
      instancedCards(ctx, map, yardSpots.filter((_, k) => k % 3 === i),
        (x, z, r) => { const s = mix(0.42, 0.78, r());
                       return [s * 1.3, s * 0.92]; },
        { seed: ctx.seed + 10110 + i, mood: ctx.mood,
          swayAmp: 0.028, swaySpeed: 1.45 });
    });
    groundCover(ctx, sideBiasPoints(ctx.r, 130, -4.8, 1.6, 5.6, 2.6),
                { fernShare: 0.02, flowerShare: 0.04,
                  grassVariant: 1, sMin: 0.4, sMax: 0.72 });
    shrubScatter(ctx, sideBiasPoints(ctx.r, 10, -5.2, -1.2, 5.8, 3.6),
                 { sMin: 0.55, sMax: 0.95 });
    stoneScatter(ctx, bandPoints(ctx.r, 26, -5.2, 5.2, -4.4, 1.4,
                 laneGuard(2.0, -0.4)), { sMin: 0.26, sMax: 0.54 });
    woodDressing(ctx, [[-3.8, -3.4], [4.0, -2.8], [-4.4, -1.4]]);
    patchScatter(ctx, 'mud',
      bandPoints(ctx.r, 17, -5.0, 5.0, -4.4, 1.6, laneGuard(1.6, -0.1)),
      { wMin: 1.5, wMax: 3.1, opacity: 0.8 });
    patchScatter(ctx, 'gravel',
      clusterPoints(ctx.r, 2.8, -2.6, 8, 1.9, null),
      { wMin: 1.1, wMax: 2.1, opacity: 0.85 });
    foregroundCorners(ctx, { n: 10, variant: 1 });
    return ctx;
  }

  /* Wind strength from the beat: explicit beat.wind / beat.gust wins,
     stormy beat ids blow harder, otherwise a gentle frontier breeze.
     Pure lookup — no state is kept between calls. */
  function windOf(beat) {
    if (beat && typeof beat === 'object') {
      if (typeof beat.wind === 'number') return clamp(beat.wind, 0, 2.4);
      if (typeof beat.gust === 'number') return clamp(beat.gust, 0, 2.4);
      const id = String(beat.id || beat.name || '');
      if (/storm|attack|charge|fight/i.test(id)) return 1.45;
      if (/crawl|alone|night/i.test(id)) return 0.62;
      return 1;
    }
    if (typeof beat === 'string' && /storm|attack/i.test(beat)) return 1.4;
    return 1;
  }
  function makeUpdate(ctx) {
    const dummy = new THREE.Object3D();
    return function update(t, beat) {
      const wind = windOf(beat);
      const gust = 0.72 + 0.28 * Math.sin(t * 0.37 + 1.2)
                 + 0.14 * Math.sin(t * 0.91);
      const strength = wind * gust;
      for (const s of ctx.swayers) {
        s.obj.rotation.z = s.baseZ
          + Math.sin(t * 0.94 + s.phase) * s.amp * strength
          + Math.sin(t * 2.17 + s.phase * 1.7) * s.amp * 0.32 * strength;
        s.obj.rotation.x = s.baseX
          + Math.cos(t * 0.71 + s.phase * 0.8) * s.amp * 0.45 * strength;
      }
      for (const set of ctx.instSway) {
        for (const spot of set.spots) {
          const lean = Math.sin(t * set.speed + spot.phase
                                + spot.x * 0.55 + spot.z * 0.3)
                     * set.amp * strength;
          dummy.position.set(spot.x, groundAt(spot.x, spot.z) - 0.025,
                             spot.z);
          dummy.rotation.set(lean * 0.4, spot.ry, lean);
          dummy.scale.set(spot.w, spot.h, 1);
          dummy.updateMatrix();
          set.mesh.setMatrixAt(spot.idx, dummy.matrix);
        }
        set.mesh.instanceMatrix.needsUpdate = true;
      }
      for (const cloud of ctx.clouds) {
        const drift = (cloud.phase + t * cloud.speed * wind)
                    % cloud.span;
        cloud.obj.position.x = cloud.baseX - cloud.span / 2 + drift;
      }
    };
  }
  const builders = {
    hook: buildHook, hunt: buildHunt, attack: buildAttack,
    rescue: buildRescue, alone: buildAlone, crawl: buildCrawl,
    river: buildRiver, fort: buildFort,
  };
  function build(root, kind) {
    const builder = builders[kind] || buildAttack;
    const ctx = builder(root);
    const update = makeUpdate(ctx);
    update(0, null);
    return { root: ctx.root, update };
  }
  return {
    build,
    painters: {
      pineYoungTexture, pineOldTexture, pineSnagTexture, bushTexture,
      berryCaneTexture, fernTexture, flowerTexture, grassTexture,
      willowTexture, rockTexture, boulderTexture, logTexture,
      stumpTexture, mushroomTexture, reedTexture, fortWeedTexture,
      mountainTexture, cloudTexture, groundPatchTexture,
    },
    palette, groundAt, windOf,
  };
})();
