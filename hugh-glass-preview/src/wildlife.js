'use strict';
/* Wildlife — wolves, birds, deer/elk, fish, beaver, horse.
   Painted-canvas lock, same construction as cast.js/companions.js:
   canvas-painted flank/head/tail/wing panels (Paint.sheet/artist/
   panel, alphaTest) layered over dimensional ellipsoid body volume
   where contact or occlusion needs it, two-bone IK-ish legs solved
   with Paint.bend, analytic Wilderness.ground contact, conforming
   blob shadows. No 3D-modelled detail: every marking, feather,
   scale, antler and mane strand is canvas paint.
   API: Wildlife.build(root, kind) -> { root, update(t, beat) }.
   kind: 'wolves' | 'birds' | 'deer' | 'fish' | 'beaver' | 'horse'
   | 'all' (aliases wolf/crows/ravens/elk accepted). update() takes
   GLOBAL film time and owns its visibility window, so a world only
   has to build the kind once and call update every frame:
     wolves 44.0-48.0   wary circle round the meat, then retreat
     deer   11.0-15.3   distant graze, alert, bound away (hunt)
     birds  sparse      ravens circle 31.8-37.6 + 49.0-53.2,
                        crows perch 11.4-15.4 (snag) + 62.7-69.3
                        (fort palisade top)
     fish   58.0-62.0   trout jumping in the river
     beaver 55.3-61.9   bank gnaw, waddle, swim, tail-slap dive
     horse  62.58-69.33 saddled horse idling at the fort
   Everything is a pure function of t: seeded RNG only, no state
   carried between frames, seek/chunk safe. Quadrupeds are painted
   head-at--x (bear convention); facing flips/turns via scale.x. */
const Wildlife = (() => {
  const { clamp, mix, ease, keys, blink, random, sheet, artist, panel,
          bundle, pigment, furStrokes, bend, blobShadow, INK, V } = Paint;
  const ground = Wilderness.ground;
  const TAU = Math.PI * 2;
  const WATER_Y = -0.17;              // river surface (beats-c water)

  /* Visibility window with feathered ends: 0 outside [a,b], 1 in
     the middle, smoothstep ramps of width f at both ends. */
  function win(t, a, b, f = 0.35) {
    return ease(a, a + f, t) * (1 - ease(b - f, b, t));
  }
  // Bump: rises a->peak, falls peak->b (sniff, alert, ear flick).
  function pulse(t, a, peak, b) {
    return t < peak ? ease(a, peak, t) : 1 - ease(peak, b, t);
  }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  /* Feathered alpha mask (same technique as the bear flank fix):
     solid core, alpha dies to zero at the rim, so a painted wash
     laid over body volume never shows a hard oval edge. */
  function featherMask(c, cx, cy, rx, ry, core = 0.6) {
    c.save();
    c.globalCompositeOperation = 'destination-in';
    c.translate(cx, cy);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, rx * core, 0, 0, rx);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.84)');
    g.addColorStop(0.86, 'rgba(0,0,0,0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(-rx, -rx, rx * 2, rx * 2);
    c.restore();
  }
  /* Directional fur flow: swept back at the spine, turning down
     the flank, near-vertical at the belly. Base grain matches the
     volume coat texture so panel and body grain run together. */
  function flowFur(c, x, y, w, h, n, seed, colors, len = 40) {
    const r = random(seed);
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = x + r() * w, py = y + r() * h;
      const v = clamp((py - y) / h);
      const ang = mix(0.55, 1.42, Math.pow(v, 0.8)) + (r() - 0.5) * 0.32;
      const l = len * (0.45 + r() * 0.95);
      c.strokeStyle = colors[(r() * colors.length) | 0];
      c.lineWidth = 1.7 + r() * 3.2;
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px + Math.cos(ang) * l * 0.55,
                         py + Math.sin(ang) * l * 0.55,
                         px + Math.cos(ang + 0.15) * l,
                         py + Math.sin(ang + 0.15) * l);
      c.stroke();
    }
  }
  function layer(parent, map, w, h, x, y, z, order, shadow = false) {
    const part = panel(map, w, h, parent, x, y, z, shadow);
    part.renderOrder = order;
    part.material.depthWrite = false;
    part.material.alphaTest = 0.03;
    return part;
  }
  /* Painted panel bent to hug an ellipsoid body: z falls off
     toward every edge so the card wraps the volume instead of
     floating flat and proud of it. */
  function curvedPanel(parent, map, w, h, x, y, z, order, wrap = 0.15) {
    const part = layer(parent, map, w, h, x, y, z, order);
    part.geometry = new THREE.PlaneGeometry(w, h, 24, 12);
    const pos = part.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i) / (w / 2), py = pos.getY(i) / (h / 2);
      pos.setZ(i, -wrap * px * px - wrap * 0.45 * py * py);
    }
    part.geometry.computeVertexNormals();
    return part;
  }
  // Ellipsoid body volume wearing a painted coat texture.
  function volume(parent, mat, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 18), mat);
    m.position.set(x, y, z);
    m.scale.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  /* Tapered limb rod repositioned between two points per frame
     (upper/lower leg segments, bird legs, beaver arms). */
  function rod(parent, mat, radius) {
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(radius, 1, 4, 12), mat);
    m.castShadow = true;
    parent.add(m);
    const up = V(0, 1, 0);
    m.userData.join = (a, b) => {
      m.position.copy(a).lerp(b, 0.5);
      m.scale.set(1, Math.max(a.distanceTo(b) - radius * 0.6, 0.04), 1);
      m.quaternion.setFromUnitVectors(
        up, b.clone().sub(a).normalize());
    };
    return m;
  }
  /* Fade registry: every material under a root, base opacity kept,
     so a whole animal can feather in/out at its window edges. */
  function collectMats(root) {
    const mats = [];
    root.traverse(obj => {
      if (obj.material && !mats.includes(obj.material)) {
        obj.material.transparent = true;
        obj.material.userData.baseOpacity =
          obj.material.opacity ?? 1;
        mats.push(obj.material);
      }
    });
    return mats;
  }
  function setFade(mats, amt) {
    for (const m of mats) {
      m.opacity = (m.userData.baseOpacity ?? 1) * amt;
    }
  }

  /* ================= painted surface textures ================= */
  // Directional coat grain for body volume (wolves/deer/beaver).
  function coatTexture(o) {
    const { ctx: c, map } = sheet(512);
    const r = random(o.seed);
    c.fillStyle = o.body;
    c.fillRect(0, 0, 512, 512);
    c.lineCap = 'round';
    for (let i = 0; i < 5600; i++) {
      const x = r() * 512, y = r() * 512, l = 13 + r() * 30;
      c.strokeStyle = [o.dark, o.light, o.body][(r() * 3) | 0];
      c.globalAlpha = 0.3 + r() * 0.42;
      c.lineWidth = 1.5 + r() * 2.6;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l * 0.35, y + l);
      c.stroke();
    }
    c.globalAlpha = 1;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Short sleek hide with dapples (horse).
  function hideTexture(o) {
    const { ctx: c, map } = sheet(512);
    const { oval } = artist(c);
    const r = random(o.seed);
    c.fillStyle = o.body;
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) {            // dapple rings
      const x = r() * 512, y = r() * 512, rad = 16 + r() * 34;
      oval(x, y, rad, rad * 0.82, hexA(o.light, 0.16));
      oval(x, y, rad * 0.62, rad * 0.5, hexA(o.dark, 0.13));
    }
    c.lineCap = 'round';
    for (let i = 0; i < 4200; i++) {          // short sleek grain
      const x = r() * 512, y = r() * 512, l = 7 + r() * 14;
      c.strokeStyle = r() < 0.5 ? hexA(o.dark, 0.4)
                                : hexA(o.light, 0.36);
      c.lineWidth = 1.2 + r() * 1.8;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l * 0.4, y + l);
      c.stroke();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Overlapping feather scallops with iridescent sheen (crow/raven).
  function featherTexture(o) {
    const { ctx: c, map } = sheet(512);
    const { oval } = artist(c);
    const r = random(o.seed);
    c.fillStyle = o.body;
    c.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 8; col++) {
        const x = col * 68 + (row % 2) * 34 - 20;
        const y = row * 62 - 16;
        oval(x + 34, y + 30, 40, 36, hexA(o.dark, 0.55));
        oval(x + 34, y + 24, 36, 32, o.body);
        oval(x + 26, y + 14, 20, 13, hexA(o.sheen, 0.4));
      }
    }
    c.lineCap = 'round';
    for (let i = 0; i < 700; i++) {           // barb streaks
      const x = r() * 512, y = r() * 512, l = 12 + r() * 26;
      c.strokeStyle = r() < 0.5 ? hexA(o.sheen, 0.35)
                                : 'rgba(0,0,0,.4)';
      c.lineWidth = 1.3 + r() * 1.8;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + l * 0.25, y + l);
      c.stroke();
    }
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    return map;
  }
  // Trout scale rows with a lateral sheen band (fish volume/fins).
  function scaleTexture(o) {
    const { ctx: c, map } = sheet(512, 320, 500);
    const { oval, linear } = artist(c);
    c.fillStyle = linear(0, 0, 0, 312, o.back, o.side, o.belly);
    c.fillRect(0, 0, 512, 320);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 13; col++) {
        const x = col * 42 + (row % 2) * 21 - 12;
        const y = row * 42 - 10;
        const arc = new Path2D();
        arc.ellipse(x + 21, y + 21, 23, 21, 0, 0.15, Math.PI - 0.15);
        c.strokeStyle = 'rgba(24,44,40,.45)';
        c.lineWidth = 3;
        c.stroke(arc);
        oval(x + 15, y + 12, 9, 6, 'rgba(255,255,255,.28)');
      }
    }
    const r = random(o.seed);
    for (let i = 0; i < 130; i++) {           // trout spots
      const x = r() * 500, y = 16 + r() * 190;
      oval(x, y, 3 + r() * 6, 3 + r() * 5,
           r() < 0.72 ? 'rgba(26,38,30,.75)' : 'rgba(196,84,52,.8)');
    }
    map.wrapS = THREE.RepeatWrapping;
    return map;
  }

  /* ================= quadruped flank washes =================
     Feathered grizzle/shading washes over the body volume, exactly
     like the fixed bear flank: translucent, no ink outline, alpha
     dissolved at the rim, grain flowing spine-to-belly. */
  function wolfFlank(o) {
    const { ctx: c, map } = sheet(1024, 640, 1000);
    const { oval, path, linear, within } = artist(c);
    const body = new Path2D(
      'M104 318 Q96 176 300 128 Q470 84 640 104 Q862 104 922 226 ' +
      'Q962 330 896 424 Q790 512 540 516 Q292 520 176 448 ' +
      'Q104 402 104 318 Z');
    path(body, linear(110, 70, 920, 560,
      hexA(o.dark, 0.5), hexA(o.body, 0.32), hexA(o.pale, 0.3)));
    within(body, () => {
      oval(520, 168, 330, 92, hexA(o.dark, 0.42));     // dark saddle
      oval(300, 212, 150, 96, hexA(o.dark, 0.3));      // shoulder cape
      oval(560, 448, 320, 80, hexA(o.pale, 0.4));      // pale belly
      oval(292, 344, 78, 146, 'rgba(20,18,22,.24)');   // foreleg crease
      oval(772, 342, 92, 142, 'rgba(20,18,22,.24)');   // hind crease
      oval(520, 300, 300, 160, 'rgba(255,255,255,.06)');
    });
    c.save();
    c.clip(body);
    flowFur(c, 90, 50, 870, 500, 4300, o.seed,
      [hexA(o.dark, 0.55), hexA(o.body, 0.5), hexA(o.pale, 0.42),
       'rgba(240,238,230,.26)'], 46);
    c.restore();
    const r = random(o.seed + 5);             // hackle fans on spine
    c.lineCap = 'round';
    for (let i = 0; i < 110; i++) {
      const x = 230 + r() * 560;
      const y = 126 - Math.abs(x - 500) * 0.04 + r() * 22;
      const l = 24 + r() * 38;
      c.strokeStyle = hexA(o.dark, 0.6);
      c.lineWidth = 2.2 + r() * 3;
      c.beginPath();
      c.moveTo(x, y + 20);
      c.quadraticCurveTo(x + l * 0.3, y - l * 0.5, x + l * 0.75, y - l);
      c.stroke();
    }
    featherMask(c, 512, 308, 516, 324, 0.58);
    return map;
  }
  function deerFlank(o) {
    const { ctx: c, map } = sheet(1024, 640, 1000);
    const { oval, path, linear, within } = artist(c);
    const body = new Path2D(
      'M118 306 Q116 182 316 140 Q500 104 676 122 Q866 132 918 240 ' +
      'Q950 344 872 428 Q760 504 528 506 Q300 508 190 440 ' +
      'Q116 394 118 306 Z');
    path(body, linear(120, 90, 920, 550,
      hexA(o.dark, 0.44), hexA(o.body, 0.3), hexA(o.pale, 0.34)));
    within(body, () => {
      if (o.elk) oval(330, 250, 190, 150, hexA(o.dark, 0.5));
      oval(560, 150, 320, 66, hexA(o.dark, 0.3));      // back shade
      oval(548, 448, 310, 78, hexA(o.pale, 0.46));     // pale belly
      oval(856, 320, 74, 128, hexA(o.pale, 0.55));     // rump patch
      oval(306, 340, 72, 140, 'rgba(52,32,14,.22)');
      oval(764, 338, 88, 138, 'rgba(52,32,14,.22)');
    });
    c.save();
    c.clip(body);
    flowFur(c, 100, 60, 850, 480, 3600, o.seed,
      [hexA(o.dark, 0.45), hexA(o.body, 0.45), hexA(o.pale, 0.36)],
      34);
    if (o.spots) {                            // yearling dapples
      const r = random(o.seed + 9);
      for (let i = 0; i < 90; i++) {
        oval(240 + r() * 560, 180 + r() * 220, 9 + r() * 13,
             7 + r() * 10, 'rgba(250,240,220,.4)');
      }
    }
    c.restore();
    featherMask(c, 516, 310, 514, 320, 0.6);
    return map;
  }
  function horseFlank(o) {
    const { ctx: c, map } = sheet(1024, 640, 1000);
    const { oval, path, line, linear, within } = artist(c);
    const body = new Path2D(
      'M108 300 Q110 168 330 126 Q520 96 700 118 Q878 136 924 248 ' +
      'Q952 356 862 440 Q736 514 512 514 Q288 514 186 438 ' +
      'Q108 390 108 300 Z');
    path(body, linear(120, 80, 920, 560,
      hexA(o.dark, 0.4), hexA(o.body, 0.26), hexA(o.dark, 0.38)));
    within(body, () => {
      oval(300, 300, 130, 168, 'rgba(40,20,8,.2)');    // shoulder muscle
      oval(776, 306, 138, 172, 'rgba(40,20,8,.22)');   // hip muscle
      oval(540, 452, 320, 76, 'rgba(30,16,6,.24)');    // belly shade
      oval(520, 158, 330, 58, 'rgba(255,224,180,.14)');
      line('M238 190 Q300 320 268 452', 'rgba(40,20,8,.3)', 9);
      line('M706 196 Q800 320 764 458', 'rgba(40,20,8,.3)', 9);
    });
    c.save();
    c.clip(body);
    flowFur(c, 100, 60, 850, 480, 3000, o.seed,
      [hexA(o.dark, 0.4), hexA(o.light, 0.34)], 26);
    c.restore();
    featherMask(c, 516, 312, 514, 322, 0.6);
    return map;
  }
  /* Saddled blanket + girth over the horse flank: solid painted
     cloth with fringe and a worn leather saddle, feathered only
     where cloth meets hide so it sits ON the body, not floating. */
  function saddleTexture(o) {
    const { ctx: c, map } = sheet(640, 640, 620);
    const { oval, path, line, seam, linear } = artist(c);
    let d = 'M96 150 L524 150 L548 470 ';
    for (let i = 0; i < 9; i++) {             // blanket fringe
      const x = 548 - i * 50;
      d += `L${x - 25} 540 L${x - 50} 470 `;
    }
    d += 'L72 470 Z';
    const blanket = path(d, linear(80, 140, 560, 540,
      '#8a3430', '#722a26', '#571e1a'), INK, 13);
    c.save();
    c.clip(blanket);
    for (let i = 0; i < 5; i++) {             // woven stripes
      const y = 196 + i * 58;
      path(`M60 ${y} L560 ${y} L560 ${y + 20} L60 ${y + 20} Z`,
           i % 2 ? 'rgba(232,220,192,.8)' : 'rgba(46,58,38,.75)');
    }
    pigment(c, blanket, 70, 150, 480, 390, 2600, o.seed + 3,
      'rgba(30,10,8,.2)', 'rgba(255,230,200,.16)');
    c.restore();
    path('M286 470 L344 470 L352 610 L278 610 Z', '#4e3421', INK, 10);
    oval(315, 548, 27, 34, '#8a8f96', INK, 8);        // girth buckle
    const seat = path(                        // leather saddle seat
      'M168 168 Q200 84 310 78 Q424 84 452 168 Q380 206 310 206 ' +
      'Q238 206 168 168 Z',
      linear(170, 70, 455, 210, '#7d5026', '#5d3a1a', '#452a10'),
      INK, 13);
    furStrokes(c, seat, 175, 80, 275, 125, 240, o.seed + 6,
      ['rgba(40,22,8,.5)', 'rgba(224,180,120,.4)'], 44, 0.2);
    oval(310, 84, 30, 24, '#8a5a2c', INK, 10);        // pommel
    path('M452 150 Q512 190 500 300 L452 300 Q470 210 452 150 Z',
         '#5d3a1a', INK, 10);                         // stirrup leather
    oval(476, 336, 30, 42, null, '#8a8f96', 11);      // stirrup iron
    seam('M120 176 L500 176', 5, '#e8c98f', 13);
    featherMask(c, 310, 330, 330, 345, 0.78);
    return map;
  }
  function beaverFlank(o) {
    const { ctx: c, map } = sheet(1024, 640, 1000);
    const { oval, path, linear, within } = artist(c);
    const body = new Path2D(
      'M130 350 Q120 190 360 128 Q620 76 830 168 Q950 240 928 380 ' +
      'Q896 510 640 540 Q360 562 210 486 Q124 442 130 350 Z');
    path(body, linear(130, 80, 930, 570,
      hexA(o.dark, 0.52), hexA(o.body, 0.36), hexA(o.dark, 0.5)));
    within(body, () => {
      oval(520, 190, 320, 110, 'rgba(255,220,175,.13)'); // wet sheen
      oval(540, 470, 330, 80, 'rgba(24,14,6,.3)');
      oval(300, 360, 90, 140, 'rgba(24,14,6,.26)');
    });
    c.save();
    c.clip(body);
    flowFur(c, 110, 60, 840, 510, 5200, o.seed,
      [hexA(o.dark, 0.6), hexA(o.body, 0.55), hexA(o.light, 0.44),
       'rgba(246,226,192,.3)'], 52);
    c.restore();
    featherMask(c, 528, 322, 516, 330, 0.56);
    return map;
  }

  /* ================= heads (painted profile cards) ================= */
  function wolfHead(o) {
    const { ctx: c, map } = sheet(640, 560, 620);
    const { oval, path, line, linear, within } = artist(c);
    // cheek ruff spikes behind the jaw
    let ruff = 'M430 150 ';
    for (let i = 0; i < 6; i++) {
      const y = 180 + i * 52;
      ruff += `L${560 + (i % 2) * 34} ${y} L452 ${y + 34} `;
    }
    ruff += 'L430 480 Q380 320 430 150 Z';
    path(ruff, linear(420, 140, 600, 500, o.body, o.dark), INK, 11);
    for (const [ex, ey, s] of [[392, 128, 0.86], [452, 108, 1]]) {
      const ear = path(
        `M${ex - 44 * s} ${ey + 66 * s} L${ex - 8 * s} ${ey - 84 * s} ` +
        `L${ex + 52 * s} ${ey + 52 * s} Q${ex} ${ey + 84 * s} ` +
        `${ex - 44 * s} ${ey + 66 * s} Z`,
        linear(ex - 40, ey - 80, ex + 50, ey + 80, o.body, o.dark),
        INK, 11);
      path(`M${ex - 18 * s} ${ey + 48 * s} L${ex - 4 * s} ${ey - 44 * s} ` +
           `L${ex + 28 * s} ${ey + 40 * s} Q${ex} ${ey + 58 * s} ` +
           `${ex - 18 * s} ${ey + 48 * s} Z`, hexA(o.pale, 0.85));
      furStrokes(c, ear, ex - 44, ey - 80, 96, 160, 110, o.seed + ex,
        [hexA(o.dark, 0.55), hexA(o.pale, 0.4)], 30, 1.4);
    }
    const skull = path(
      'M470 150 Q350 108 268 168 Q196 214 150 262 L58 318 ' +
      'Q34 336 52 358 Q120 392 210 398 Q300 428 392 452 ' +
      'Q486 452 506 340 Q516 220 470 150 Z',
      linear(60, 110, 510, 460, o.pale, o.body, o.dark), INK, 13);
    within(skull, () => {
      oval(410, 190, 120, 84, hexA(o.dark, 0.4));      // cap marking
      oval(150, 330, 96, 52, hexA(o.pale, 0.55));      // pale muzzle
      oval(330, 408, 130, 52, hexA(o.pale, 0.4));      // throat
    });
    furStrokes(c, skull, 50, 110, 460, 350, 1500, o.seed + 13,
      [hexA(o.dark, 0.5), hexA(o.pale, 0.42)], 36, 1.25);
    oval(66, 330, 34, 27, '#1c1a20', INK, 8);          // nose
    oval(56, 320, 11, 8, 'rgba(255,255,255,.7)');
    line('M84 362 Q170 386 252 380', INK, 9);          // mouth line
    for (let i = 0; i < 4; i++) {                      // whisker pores
      oval(118 + i * 26, 338 + (i % 2) * 14, 3.6, 3.6,
           'rgba(30,28,32,.6)');
    }
    oval(300, 252, 27, 31, '#c98a2e', INK, 9);         // amber eye
    oval(300, 252, 13, 19, '#14100a');
    oval(291, 240, 6, 7, '#ffffff');
    line('M258 208 Q302 190 344 206', hexA(o.dark, 0.8), 13);
    return map;
  }
  function wolfJaw(o) {
    const { ctx: c, map } = sheet(420, 220, 400);
    const { oval, path, line, linear } = artist(c);
    const jaw = path(
      'M392 30 Q300 92 190 104 Q96 112 44 92 Q30 118 66 140 ' +
      'Q190 182 320 150 Q392 118 392 30 Z',
      linear(40, 30, 400, 180, o.pale, o.body), INK, 10);
    furStrokes(c, jaw, 40, 30, 360, 150, 500, o.seed + 17,
      [hexA(o.dark, 0.45), hexA(o.pale, 0.5)], 30, 1.3);
    path('M84 96 L108 96 L96 138 Z', '#fffdf4', INK, 5);  // lower fang
    oval(150, 128, 62, 22, 'rgba(198,90,90,.75)');        // tongue hint
    line('M60 104 Q190 126 330 84', 'rgba(90,40,36,.55)', 7);
    return map;
  }
  function deerHead(o) {
    const { ctx: c, map } = sheet(640, 720, 620);
    const { oval, path, line, linear, within } = artist(c);
    if (o.antlers > 0) {                      // branching antlers
      c.lineCap = 'round';
      for (const [bx, tone, wdt] of [[408, o.dark, 17],
                                     [452, '#6e5636', 20]]) {
        const spread = o.antlers;
        c.strokeStyle = tone;
        const beam = [[bx, 196], [bx + 44 * spread, 96],
                      [bx + 116 * spread, 34], [bx + 178 * spread, 44]];
        for (let i = 1; i < beam.length; i++) {
          c.lineWidth = wdt - i * 4;
          c.beginPath();
          c.moveTo(beam[i - 1][0], beam[i - 1][1]);
          c.quadraticCurveTo(
            (beam[i - 1][0] + beam[i][0]) / 2 + 12,
            (beam[i - 1][1] + beam[i][1]) / 2 - 16,
            beam[i][0], beam[i][1]);
          c.stroke();
        }
        const tines = [[0.16, -64, -26], [0.42, -84, 6],
                       [0.66, -76, 34], [0.86, -58, 52]];
        for (const [u, dy, dx] of tines) {
          const x = bx + (44 + u * 134) * spread;
          const y = 150 - u * 104;
          c.lineWidth = 11 - u * 4;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(x + dx * 0.4, y + dy * 0.6,
                             x + dx, y + dy);
          c.stroke();
        }
      }
    }
    const ear = oval(486, 252, 88, 40,
      linear(410, 220, 570, 290, o.body, o.dark), INK, 11, -0.5);
    oval(492, 254, 56, 23, hexA(o.pale, 0.9), null, 0, -0.5);
    furStrokes(c, ear, 405, 205, 170, 95, 160, o.seed + 21,
      [hexA(o.dark, 0.5), hexA(o.pale, 0.45)], 26, 0.6);
    const skull = path(
      'M486 210 Q392 168 318 224 Q238 286 196 372 L118 486 ' +
      'Q102 522 140 540 Q226 562 316 540 Q420 574 478 500 ' +
      'Q524 380 486 210 Z',
      linear(120, 180, 520, 570, o.body, o.dark), INK, 13);
    within(skull, () => {
      oval(428, 232, 84, 60, hexA(o.dark, 0.45));      // forehead cap
      oval(176, 486, 74, 58, hexA(o.pale, 0.5));       // pale muzzle
      oval(392, 500, 96, 66, hexA(o.pale, 0.42));      // throat patch
      if (o.elk) oval(452, 400, 86, 150, hexA(o.dark, 0.55));
    });
    furStrokes(c, skull, 110, 180, 420, 390, 1300, o.seed + 23,
      [hexA(o.dark, 0.48), hexA(o.pale, 0.4)], 34, 1.3);
    oval(138, 508, 30, 24, '#2a1a10', INK, 8);         // nose
    oval(129, 498, 9, 7, 'rgba(255,255,255,.65)');
    line('M158 534 Q220 548 282 538', INK, 8);
    oval(322, 340, 26, 32, '#241207', INK, 9);         // dark eye
    oval(313, 327, 8, 10, '#ffffff');
    line('M282 296 Q322 282 360 294', hexA(o.dark, 0.75), 12);
    for (let i = 0; i < 5; i++) {                      // eyelashes
      const x = 300 + i * 12;
      line(`M${x} 314 L${x - 6} 296`, INK, 5);
    }
    return map;
  }
  function horseHead(o) {
    const { ctx: c, map } = sheet(720, 640, 700);
    const { oval, path, line, linear, within } = artist(c);
    const skull = path(
      'M560 92 Q452 60 378 128 Q286 214 220 330 L112 500 ' +
      'Q92 548 142 570 Q252 596 372 556 Q512 596 584 486 ' +
      'Q634 300 560 92 Z',
      linear(110, 70, 630, 590, o.light, o.body, o.dark), INK, 14);
    within(skull, () => {
      // white blaze running down the face
      path('M398 128 Q330 240 268 372 L196 512 Q226 548 282 540 ' +
           'Q330 420 386 292 Q424 196 442 140 Q420 118 398 128 Z',
           'rgba(250,244,230,.92)');
      oval(520, 470, 110, 120, 'rgba(40,20,8,.22)');   // jaw shade
      oval(190, 520, 84, 52, hexA(o.dark, 0.4));       // muzzle shade
    });
    furStrokes(c, skull, 100, 70, 540, 520, 1700, o.seed + 27,
      [hexA(o.dark, 0.42), hexA(o.light, 0.36)], 30, 1.35);
    oval(168, 512, 40, 30, '#33200f', INK, 9, 0.5);    // flared nostril
    oval(156, 500, 15, 10, 'rgba(255,230,200,.55)', null, 0, 0.5);
    line('M150 556 Q240 578 336 556', INK, 10);        // mouth
    oval(408, 252, 29, 35, '#201106', INK, 10);        // eye
    oval(397, 237, 9, 12, '#ffffff');
    line('M362 204 Q408 186 452 200', hexA(o.dark, 0.8), 14);
    for (let i = 0; i < 5; i++) {
      const x = 386 + i * 13;
      line(`M${x} 222 L${x - 7} 202`, INK, 5);
    }
    // bridle: cheek strap + bit ring, era tack painted on
    line('M470 150 Q420 320 330 500', '#4e3421', 17);
    line('M470 150 Q420 320 330 500', '#6e4a26', 7);
    oval(322, 512, 27, 27, null, '#9aa0a8', 10);
    line('M300 540 Q420 610 560 560', '#4e3421', 13);
    return map;
  }
  function horseEar(o) {
    const { ctx: c, map } = sheet(220, 340, 210);
    const { path, linear } = artist(c);
    const ear = path(
      'M46 320 Q30 170 92 34 Q112 6 132 40 Q176 170 168 320 ' +
      'Q106 348 46 320 Z',
      linear(40, 20, 180, 340, o.body, o.dark), INK, 11);
    path('M78 300 Q70 180 104 76 Q132 180 138 300 Q108 318 78 300 Z',
         'rgba(150,96,66,.9)');
    furStrokes(c, ear, 34, 30, 140, 310, 220, o.seed + 29,
      [hexA(o.dark, 0.5), hexA(o.light, 0.4)], 30, 1.45);
    return map;
  }
  /* Neck + mane panel: the mane is a strand fan along the crest,
     feathered where it meets the neck so it reads as hair. */
  function horseNeck(o) {
    const { ctx: c, map } = sheet(640, 760, 620);
    const { path, linear, within } = artist(c);
    const neck = path(
      'M470 30 Q330 90 240 260 Q150 440 130 730 L470 730 ' +
      'Q520 430 540 220 Q540 90 470 30 Z',
      linear(130, 40, 550, 740, o.light, o.body, o.dark), INK, 13);
    within(neck, () => {
      path('M470 30 Q540 90 540 220 Q520 430 470 730 L400 730 ' +
           'Q470 400 478 180 Q478 70 470 30 Z', 'rgba(40,20,8,.26)');
    });
    furStrokes(c, neck, 130, 40, 420, 690, 1500, o.seed + 31,
      [hexA(o.dark, 0.42), hexA(o.light, 0.36)], 34, 1.4);
    const r = random(o.seed + 33);            // mane strand fan
    c.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const u = r();
      const x = 468 - u * 150 + (r() - 0.5) * 36;
      const y = 46 + u * 430;
      const l = 120 + r() * 190;
      c.strokeStyle = [hexA(o.mane, 0.85), hexA(o.dark, 0.8),
                       hexA(o.light, 0.4)][(r() * 3) | 0];
      c.lineWidth = 3 + r() * 5;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 58 + r() * 40, y + l * 0.5,
                         x + 34 + (r() - 0.5) * 60, y + l);
      c.stroke();
    }
    return map;
  }
  function beaverHead(o) {
    const { ctx: c, map } = sheet(560, 520, 540);
    const { oval, path, line, linear, within } = artist(c);
    oval(402, 128, 52, 52, o.dark, INK, 11);           // small round ear
    oval(402, 132, 30, 30, 'rgba(150,96,66,.9)');
    const skull = path(
      'M452 150 Q340 84 232 128 Q128 176 92 286 Q70 392 158 448 ' +
      'Q300 508 420 448 Q508 380 492 262 Q486 196 452 150 Z',
      linear(80, 90, 500, 500, o.light, o.body, o.dark), INK, 13);
    within(skull, () => {
      oval(190, 392, 110, 74, hexA(o.light, 0.55));    // pale muzzle
      oval(400, 190, 110, 90, hexA(o.dark, 0.35));
    });
    furStrokes(c, skull, 80, 90, 420, 420, 1900, o.seed + 37,
      [hexA(o.dark, 0.55), hexA(o.light, 0.45)], 40, 1.3);
    oval(118, 330, 36, 28, '#241207', INK, 9);         // nose
    oval(107, 319, 11, 8, 'rgba(255,255,255,.6)');
    // orange incisors — the beaver read at reel size
    path('M128 392 L168 392 L164 452 Q146 464 132 450 Z',
         '#d97c2e', INK, 8);
    line('M148 394 L146 452', '#8a4a14', 6);
    line('M104 384 Q170 404 238 396', INK, 9);
    oval(300, 252, 25, 29, '#180c04', INK, 9);         // eye
    oval(291, 240, 7, 9, '#ffffff');
    const r = random(o.seed + 39);                     // whiskers
    c.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const y = 330 + (i % 7) * 16;
      c.strokeStyle = 'rgba(250,244,230,.75)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(150, y);
      c.quadraticCurveTo(70, y - 18 + (i % 3) * 16,
                         8 + r() * 30, y - 34 + (i % 5) * 18);
      c.stroke();
    }
    return map;
  }

  /* ================= tails ================= */
  function wolfTail(o) {
    const { ctx: c, map } = sheet(560, 420, 540);
    const { oval, path, linear, within } = artist(c);
    const tail = path(
      'M40 90 Q220 20 400 84 Q520 140 506 250 Q470 368 320 392 ' +
      'Q150 404 66 300 Q10 190 40 90 Z',
      linear(30, 30, 520, 400, o.body, o.dark), INK, 12);
    within(tail, () => {
      oval(440, 240, 96, 110, hexA(o.dark, 0.65));     // dark tip
      oval(220, 330, 190, 60, hexA(o.pale, 0.35));
    });
    furStrokes(c, tail, 30, 30, 490, 370, 1700, o.seed + 41,
      [hexA(o.dark, 0.55), hexA(o.pale, 0.4)], 52, 0.55);
    featherMask(c, 272, 212, 282, 216, 0.72);
    return map;
  }
  function deerTail(o) {
    const { ctx: c, map } = sheet(300, 460, 290);
    const { path, linear, within } = artist(c);
    const tail = path(
      'M110 26 Q196 40 206 170 Q210 320 158 428 Q138 452 116 424 ' +
      'Q66 300 74 150 Q80 52 110 26 Z',
      linear(70, 30, 215, 440, o.body, o.dark), INK, 11);
    within(tail, () => {                     // white flag underside
      path('M118 60 Q160 180 148 410 Q104 300 104 140 Q106 84 118 60 Z',
           'rgba(250,244,228,.92)');
    });
    furStrokes(c, tail, 70, 30, 145, 420, 650, o.seed + 43,
      [hexA(o.dark, 0.5), hexA(o.pale, 0.45)], 40, 1.5);
    return map;
  }
  function horseTail(o) {
    const { ctx: c, map } = sheet(420, 820, 400);
    const r = random(o.seed + 47);
    c.lineCap = 'round';
    for (let i = 0; i < 560; i++) {           // long strand curtain
      const x = 90 + r() * 220;
      const y = 16 + r() * 90;
      const l = 520 + r() * 260;
      const sway = (r() - 0.5) * 130;
      c.strokeStyle = [hexA(o.mane, 0.9), hexA(o.dark, 0.85),
                       hexA(o.light, 0.38)][(r() * 3) | 0];
      c.lineWidth = 3.4 + r() * 5.4;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + sway * 0.4, y + l * 0.55,
                         x + sway, y + l);
      c.stroke();
    }
    featherMask(c, 200, 410, 212, 420, 0.66);
    return map;
  }
  function beaverTail(o) {
    const { ctx: c, map } = sheet(640, 460, 620);
    const { oval, path, linear, within } = artist(c);
    const tail = path(
      'M60 230 Q90 84 300 44 Q520 20 586 150 Q620 300 500 396 ' +
      'Q330 466 160 410 Q52 360 60 230 Z',
      linear(60, 40, 610, 440, '#5d4630', '#453222', '#2e2014'),
      INK, 13);
    within(tail, () => {                     // crosshatch scales
      c.strokeStyle = 'rgba(20,12,6,.5)';
      c.lineWidth = 5;
      for (let i = -8; i < 14; i++) {
        c.beginPath();
        c.moveTo(i * 56, 20);
        c.lineTo(i * 56 + 260, 450);
        c.stroke();
        c.beginPath();
        c.moveTo(i * 56 + 260, 20);
        c.lineTo(i * 56, 450);
        c.stroke();
      }
      oval(300, 150, 220, 80, 'rgba(255,226,190,.16)');
    });
    pigment(c, tail, 60, 30, 550, 410, 2200, o.seed + 53,
      'rgba(16,10,4,.3)', 'rgba(230,205,170,.18)');
    return map;
  }

  /* ================= birds (painted panels) ================= */
  // Flying raven/crow body: head, heavy beak, wedge or fan tail.
  function birdBody(o) {
    const { ctx: c, map } = sheet(760, 440, 740);
    const { oval, path, line, linear, within } = artist(c);
    if (o.wedge) {                            // raven wedge tail
      path('M470 196 L724 128 L742 208 L724 300 L470 252 Z',
           linear(470, 120, 745, 310, o.body, o.dark), INK, 11);
      for (let i = 0; i < 5; i++) {
        line(`M500 ${210 + i * 12} L716 ${150 + i * 34}`,
             'rgba(0,0,0,.45)', 6);
      }
    } else {                                  // crow fan tail
      path('M470 200 L700 138 Q742 214 700 302 L470 252 Z',
           linear(470, 130, 745, 310, o.body, o.dark), INK, 11);
      for (let i = 0; i < 6; i++) {
        line(`M500 ${212 + i * 9} L706 ${156 + i * 27}`,
             'rgba(0,0,0,.45)', 6);
      }
    }
    const body = path(
      'M520 150 Q400 92 280 128 Q168 164 128 240 Q150 336 300 362 ' +
      'Q452 372 520 286 Q552 210 520 150 Z',
      linear(130, 100, 550, 370, o.sheen, o.body, o.dark), INK, 12);
    within(body, () => {
      oval(300, 170, 170, 62, hexA(o.sheen, 0.4));     // back sheen
      oval(330, 322, 160, 48, 'rgba(0,0,0,.4)');
      for (let i = 0; i < 4; i++) {                    // throat hackles
        path(`M${196 + i * 22} 268 L${216 + i * 22} 268 ` +
             `L${206 + i * 22} 316 Z`, hexA(o.dark, 0.85));
      }
    });
    furStrokes(c, body, 130, 100, 420, 270, 1100, o.seed,
      [hexA(o.sheen, 0.4), 'rgba(0,0,0,.45)'], 38, 0.35);
    const head = oval(168, 196, 86, 80,
      linear(90, 120, 255, 280, o.sheen, o.body, o.dark), INK, 12);
    furStrokes(c, head, 86, 120, 168, 160, 420, o.seed + 3,
      [hexA(o.sheen, 0.45), 'rgba(0,0,0,.4)'], 30, 1.1);
    const beak = path(                        // heavy curved beak
      'M104 168 Q34 182 14 224 Q58 236 108 228 Q84 252 104 268 ' +
      'Q150 256 158 216 Q152 178 104 168 Z',
      linear(14, 170, 160, 270, '#3a3f4a', '#14161c'), INK, 10);
    line('M26 222 Q84 226 132 214', 'rgba(220,228,240,.5)', 6);
    furStrokes(c, beak, 16, 170, 140, 95, 90, o.seed + 5,
      ['rgba(200,212,232,.35)'], 26, 0.15);
    oval(172, 188, 17, 19, '#0a0a0e', INK, 6);         // eye
    oval(166, 180, 5, 6, '#ffffff');
    line('M140 158 Q174 146 206 156', 'rgba(0,0,0,.7)', 10);
    return map;
  }
  /* Wing panel, pivot at the shoulder (left-centre of the sheet):
     covert rows over long primary feathers with fingered tips. */
  function birdWing(o) {
    const { ctx: c, map } = sheet(820, 520, 800);
    const { oval, path, line, linear, within } = artist(c);
    let d = 'M30 250 Q180 92 420 66 Q640 52 792 130 ';
    for (let i = 0; i < 6; i++) {             // primary feather fingers
      const x = 792 - i * 74;
      d += `L${x - 30} ${196 + i * 34} L${x - 74} ${150 + i * 30} `;
    }
    d += 'Q300 400 120 356 Q36 330 30 250 Z';
    const wing = path(d, linear(30, 60, 800, 430,
      o.sheen, o.body, o.dark), INK, 12);
    within(wing, () => {
      for (let row = 0; row < 3; row++) {     // covert scallop rows
        for (let i = 0; i < 9; i++) {
          const x = 90 + i * 72 + row * 30;
          const y = 150 + row * 62 - i * 4;
          oval(x, y, 44, 30, hexA(o.dark, 0.4));
          oval(x - 6, y - 8, 34, 22, hexA(o.sheen, 0.34));
        }
      }
      for (let i = 0; i < 7; i++) {           // primary shafts
        line(`M${330 + i * 40} ${210 + i * 8} ` +
             `L${756 - i * 66} ${168 + i * 36}`,
             'rgba(0,0,0,.5)', 7);
      }
      oval(240, 150, 190, 70, hexA(o.sheen, 0.32));
    });
    furStrokes(c, wing, 40, 60, 750, 380, 1300, o.seed + 7,
      [hexA(o.sheen, 0.36), 'rgba(0,0,0,.42)'], 54, 0.3);
    return map;
  }
  // Perched crow body, upright, head painted separately for cocking.
  function crowPerched(o) {
    const { ctx: c, map } = sheet(520, 700, 500);
    const { oval, path, line, linear, within } = artist(c);
    path('M250 430 L392 668 Q402 692 366 690 L196 560 Z',
         linear(200, 430, 400, 690, o.body, o.dark), INK, 11);
    for (let i = 0; i < 4; i++) {
      line(`M${258 + i * 18} 452 L${372 - i * 8} 664`,
           'rgba(0,0,0,.45)', 6);
    }
    const body = path(
      'M300 84 Q196 104 156 240 Q124 392 210 500 Q300 576 396 500 ' +
      'Q462 380 420 220 Q388 104 300 84 Z',
      linear(130, 90, 460, 570, o.sheen, o.body, o.dark), INK, 12);
    within(body, () => {
      oval(258, 210, 104, 150, hexA(o.sheen, 0.36));
      oval(300, 470, 120, 70, 'rgba(0,0,0,.42)');
    });
    furStrokes(c, body, 130, 90, 330, 480, 1200, o.seed + 11,
      [hexA(o.sheen, 0.4), 'rgba(0,0,0,.45)'], 42, 1.35);
    const folded = path(                      // folded wing on flank
      'M318 170 Q420 230 414 380 Q392 500 300 540 Q268 400 282 270 ' +
      'Q292 196 318 170 Z',
      linear(280, 170, 420, 545, o.body, o.dark), INK, 10);
    within(folded, () => {
      for (let i = 0; i < 5; i++) {
        line(`M${306 + i * 8} ${220 + i * 30} ` +
             `L${356 - i * 6} ${470 - i * 8}`, 'rgba(0,0,0,.5)', 7);
      }
      oval(344, 250, 52, 96, hexA(o.sheen, 0.3));
    });
    return map;
  }
  function crowHead(o) {
    const { ctx: c, map } = sheet(420, 380, 400);
    const { oval, path, line, linear } = artist(c);
    const head = oval(252, 178, 118, 112,
      linear(140, 70, 370, 290, o.sheen, o.body, o.dark), INK, 12);
    furStrokes(c, head, 140, 70, 228, 220, 650, o.seed + 13,
      [hexA(o.sheen, 0.45), 'rgba(0,0,0,.42)'], 34, 1.2);
    for (let i = 0; i < 5; i++) {             // throat hackles
      path(`M${196 + i * 26} 262 L${220 + i * 26} 262 ` +
           `L${208 + i * 26} 322 Z`, hexA(o.dark, 0.9));
    }
    path('M162 138 Q66 148 22 196 Q76 214 142 204 Q112 232 138 252 ' +
         'Q196 236 202 190 Q198 150 162 138 Z',
         linear(22, 140, 205, 255, '#3a3f4a', '#12141a'), INK, 10);
    line('M38 194 Q104 202 162 190', 'rgba(220,228,240,.5)', 6);
    oval(240, 162, 20, 23, '#08080c', INK, 7);
    oval(232, 152, 6, 8, '#ffffff');
    line('M202 124 Q242 110 282 122', 'rgba(0,0,0,.7)', 11);
    return map;
  }
  // Dead snag the crows perch on in the hunt world.
  function snagTexture(seed) {
    const { ctx: c, map } = sheet(640, 900, 620);
    const { path, line, linear } = artist(c);
    const trunk = path(
      'M282 900 L306 430 Q312 300 296 150 L322 40 Q340 18 356 52 ' +
      'L372 300 Q392 560 404 900 Z',
      linear(280, 40, 410, 900, '#8a7a66', '#66563f', '#463a2a'),
      INK, 13);
    furStrokes(c, trunk, 282, 40, 126, 860, 800, seed,
      ['rgba(40,30,18,.55)', 'rgba(226,212,190,.4)'], 90, 1.52);
    const limbs = [[316, 300, 96, 168], [340, 380, 548, 262],
                   [326, 210, 150, 74], [352, 520, 520, 452]];
    for (const [x0, y0, x1, y1] of limbs) {
      line(`M${x0} ${y0} Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - 26} ` +
           `${x1} ${y1}`, '#55452f', 30);
      line(`M${x0} ${y0} Q${(x0 + x1) / 2} ${(y0 + y1) / 2 - 26} ` +
           `${x1} ${y1}`, '#7d6a4e', 15);
      line(`M${x1} ${y1} L${x1 + (x1 < 320 ? -52 : 52)} ${y1 - 44}`,
           '#55452f', 13);
    }
    for (let i = 0; i < 7; i++) {             // bark cracks + knots
      const y = 180 + i * 104;
      line(`M${308 + (i % 3) * 22} ${y} Q${322 + (i % 3) * 22} ` +
           `${y + 54} ${312 + (i % 3) * 22} ${y + 96}`,
           'rgba(34,24,14,.65)', 7);
    }
    return map;
  }

  /* ================= fish (painted panels) ================= */
  function fishBody(o) {
    const { ctx: c, map } = sheet(820, 420, 800);
    const { oval, path, line, linear, within } = artist(c);
    const body = path(
      'M92 210 Q150 96 340 66 Q560 44 700 128 Q758 168 758 210 ' +
      'Q758 258 692 300 Q540 378 330 356 Q150 330 92 210 Z',
      linear(90, 50, 760, 380, o.back, o.side, o.belly), INK, 12);
    c.save();
    c.clip(body);
    c.drawImage(scaleTexture(o).image, 0, 0, 800, 410);
    oval(430, 196, 330, 44, hexA(o.stripe, 0.5));      // lateral stripe
    oval(430, 322, 300, 52, 'rgba(255,250,238,.55)');
    c.restore();
    path('M360 74 Q470 8 580 58 Q500 96 420 96 Q372 92 360 74 Z',
         hexA(o.fin, 0.92), INK, 9);                   // dorsal fin
    for (let i = 0; i < 6; i++) {
      line(`M${392 + i * 34} 82 L${430 + i * 30} 34`,
           'rgba(30,40,36,.5)', 6);
    }
    path('M640 300 Q700 356 676 396 Q612 372 596 322 Z',
         hexA(o.fin, 0.9), INK, 8);                    // anal fin
    const gill = new Path2D();
    gill.ellipse(268, 212, 96, 128, 0, -1.15, 1.15);
    c.strokeStyle = 'rgba(24,40,36,.75)';
    c.lineWidth = 11;
    c.stroke(gill);
    oval(186, 176, 27, 27, '#f4ead2', INK, 8);         // eye
    oval(186, 176, 15, 15, '#10181a');
    oval(178, 167, 6, 6, '#ffffff');
    line('M96 238 Q150 258 214 250', INK, 9);          // mouth
    oval(120, 214, 9, 9, 'rgba(24,40,36,.7)');         // nostril
    within(body, () => {
      oval(420, 110, 280, 52, 'rgba(255,255,255,.2)');
    });
    return map;
  }
  function fishTail(o) {
    const { ctx: c, map } = sheet(360, 460, 350);
    const { path, line, linear } = artist(c);
    const tail = path(
      'M26 230 Q120 150 210 52 Q300 6 330 40 Q306 150 268 230 ' +
      'Q306 312 330 420 Q298 454 208 406 Q118 310 26 230 Z',
      linear(26, 30, 335, 430, o.fin, o.side), INK, 11);
    for (let i = 0; i < 7; i++) {
      const y = 66 + i * 54;
      line(`M52 230 Q190 ${230 + (y - 230) * 0.7} 306 ${y}`,
           'rgba(30,40,36,.5)', 6);
    }
    const r = random(o.seed + 17);
    for (let i = 0; i < 46; i++) {
      const x = 90 + r() * 220, y = 50 + r() * 360;
      c.fillStyle = 'rgba(26,38,30,.65)';
      c.beginPath();
      c.ellipse(x, y, 4 + r() * 6, 4 + r() * 5, 0, 0, TAU);
      c.fill();
    }
    return map;
  }
  function fishFin(o) {
    const { ctx: c, map } = sheet(300, 260, 290);
    const { path, line, linear } = artist(c);
    path('M30 40 Q170 10 262 96 Q250 196 140 232 Q52 190 30 40 Z',
         linear(30, 20, 265, 235, hexA(o.fin, 0.95), hexA(o.stripe, 0.8)),
         INK, 9);
    for (let i = 0; i < 6; i++) {
      line(`M48 52 Q160 ${60 + i * 26} ${238 - i * 14} ${104 + i * 18}`,
           'rgba(30,40,36,.5)', 6);
    }
    return map;
  }
  // Expanding splash/ripple ring, laid flat on the water.
  function ringTexture(seed) {
    const { ctx: c, map } = sheet(384);
    const r = random(seed);
    for (let i = 0; i < 4; i++) {
      const rad = 52 + i * 42;
      c.strokeStyle = `rgba(240,250,252,${0.85 - i * 0.18})`;
      c.lineWidth = 13 - i * 2.4;
      c.beginPath();
      c.ellipse(192, 192, rad, rad * 0.94, 0, 0, TAU);
      c.stroke();
    }
    for (let i = 0; i < 70; i++) {            // foam flecks
      const a = r() * TAU, rad = 40 + r() * 140;
      c.fillStyle = 'rgba(255,255,255,.8)';
      c.beginPath();
      c.ellipse(192 + Math.cos(a) * rad, 192 + Math.sin(a) * rad * 0.94,
                3 + r() * 7, 2.4 + r() * 5, 0, 0, TAU);
      c.fill();
    }
    return map;
  }
  function dropletTexture() {
    const { ctx: c, map } = sheet(128);
    const { oval, radial } = artist(c);
    oval(64, 70, 34, 44,
      radial(52, 52, 58, 'rgba(255,255,255,.98)',
             'rgba(190,230,248,.75)', 'rgba(150,205,240,.12)'));
    oval(50, 48, 10, 14, 'rgba(255,255,255,.95)');
    return map;
  }
  // Gnawed stick the beaver holds (painted, tooth marks + chips).
  function stickTexture(seed) {
    const { ctx: c, map } = sheet(520, 180, 500);
    const { path, line, linear } = artist(c);
    const stick = path(
      'M28 92 Q160 52 330 62 Q452 68 492 88 Q452 122 320 128 ' +
      'Q150 132 28 92 Z',
      linear(28, 52, 495, 132, '#a87e4e', '#7d5a30', '#5d4020'),
      INK, 10);
    furStrokes(c, stick, 30, 52, 460, 80, 420, seed,
      ['rgba(52,34,14,.55)', 'rgba(232,204,160,.45)'], 66, 0.08);
    for (let i = 0; i < 9; i++) {             // gnaw scallops
      const x = 392 + (i % 3) * 30, y = 66 + ((i / 3) | 0) * 24;
      path(`M${x} ${y} L${x + 26} ${y + 6} L${x + 8} ${y + 20} Z`,
           '#e8d2a4', 'rgba(52,34,14,.6)', 4);
    }
    line('M60 84 Q240 70 420 82', 'rgba(52,34,14,.5)', 6);
    return map;
  }

  /* ================= quadruped rig =================
     Body volume + feathered flank wash + painted head/tail cards +
     four two-bone legs. pose() is pure: position, facing (signed,
     animates through 0 for a turn squash), gait phase/amplitude,
     head pitch/yaw, tail wag, crouch, breath. Feet plant on local
     y=0, which pose() puts on Wilderness.ground(x,z). */
  function makeQuad(parent, o) {
    const root = bundle(parent, 0, 0, 0, o.name);
    const coatMat = new THREE.MeshPhongMaterial({
      map: o.hide ? hideTexture(o.coat) : coatTexture(o.coat),
      shininess: o.hide ? 18 : 6, specular: 0x332211,
    });
    const darkMat = new THREE.MeshPhongMaterial({
      map: coatTexture({ ...o.coat, body: o.coat.dark,
                         seed: o.coat.seed + 3 }),
      shininess: 6,
    });
    const bodyG = bundle(root, 0, 0, 0, 'body');
    const bl = o.bodyLen, bh = o.bodyH, by = o.bodyY;
    volume(bodyG, coatMat, 0, by, 0, bl / 2, bh / 2, o.bodyZ);
    volume(bodyG, coatMat, -bl * 0.34, by + bh * 0.06, 0,
           bl * 0.27, bh * 0.46, o.bodyZ * 0.9);          // chest
    volume(bodyG, coatMat, bl * 0.36, by + bh * 0.05, 0,
           bl * 0.26, bh * 0.47, o.bodyZ * 0.92);         // hips
    if (o.shoulderHump) {
      volume(bodyG, coatMat, -bl * 0.3, by + bh * 0.34, 0,
             bl * 0.24, bh * 0.3, o.bodyZ * 0.82);
    }
    const flank = curvedPanel(bodyG, o.flankMap, bl * 1.14, bh * 1.34,
                              0, by + bh * 0.02, o.bodyZ * 0.94,
                              0.6, o.bodyZ * 0.55);
    flank.material.alphaTest = 0.015;
    flank.material.fog = true;
    if (o.saddleMap) {
      const saddle = curvedPanel(bodyG, o.saddleMap, bl * 0.52,
                                 bh * 1.18, -bl * 0.04, by + bh * 0.1,
                                 o.bodyZ * 1.0, 0.66, o.bodyZ * 0.4);
      saddle.material.alphaTest = 0.02;
    }
    const neck = bundle(bodyG, -bl * 0.44, by + bh * 0.3, 0.02, 'neck');
    if (o.neckMap) {
      layer(neck, o.neckMap, o.neckW, o.neckH,
            -o.neckW * 0.3, o.neckH * 0.28, 0.015, 0.62);
    }
    const headG = bundle(neck, o.headX ?? -bl * 0.16,
                         o.headY ?? bh * 0.34, 0.03, 'head');
    layer(headG, o.headMap, o.headW, o.headH,
          -o.headW * 0.3, o.headH * 0.16, 0.02, 0.7);
    let jawG = null;
    if (o.jawMap) {
      jawG = bundle(headG, -o.headW * 0.34, -o.headH * 0.2, 0.025,
                    'jaw');
      layer(jawG, o.jawMap, o.headW * 0.72, o.headH * 0.34,
            -o.headW * 0.24, -o.headH * 0.1, 0, 0.68);
    }
    let earG = null;
    if (o.earMap) {
      earG = bundle(headG, o.headW * 0.06, o.headH * 0.52, 0.01, 'ear');
      layer(earG, o.earMap, o.headW * 0.24, o.headH * 0.42,
            0, o.headH * 0.16, 0, 0.72);
      const farEar = layer(headG, o.earMap, o.headW * 0.21,
                           o.headH * 0.37, o.headW * 0.17,
                           o.headH * 0.62, -0.06, 0.64);
      farEar.material.color.set(0xb9a894);
    }
    const tailG = bundle(bodyG, bl * 0.47, by + bh * 0.3, 0, 'tail');
    layer(tailG, o.tailMap, o.tailW, o.tailH,
          o.tailW * 0.34, -o.tailH * 0.34, 0.01, 0.58);
    const hipY = by - bh * 0.3;
    const legDefs = [
      { hip: V(-bl * 0.36, hipY, o.bodyZ * 0.6), front: true },
      { hip: V(-bl * 0.36, hipY, -o.bodyZ * 0.6), front: true },
      { hip: V(bl * 0.37, hipY, o.bodyZ * 0.6), front: false },
      { hip: V(bl * 0.37, hipY, -o.bodyZ * 0.6), front: false },
    ];
    const legs = legDefs.map((def, i) => {
      const near = def.hip.z > 0;
      const upper = rod(root, near ? coatMat : darkMat,
                        o.legR * (def.front ? 1 : 1.22));
      const lower = rod(root, near ? coatMat : darkMat, o.legR * 0.7);
      const paw = volume(root, o.hoof
        ? new THREE.MeshPhongMaterial({ color: 0x2c2016,
                                        shininess: 24 })
        : darkMat, 0, 0, 0,
        o.legR * (o.hoof ? 1.15 : 1.7), o.legR * 0.85,
        o.legR * 1.25);
      upper.renderOrder = near ? 0.62 : 0.4;
      lower.renderOrder = near ? 0.62 : 0.4;
      paw.renderOrder = near ? 0.64 : 0.42;
      return { ...def, upper, lower, paw, index: i };
    });
    const shadow = blobShadow(parent, ground, bl * 1.5 * o.scale,
                              o.bodyZ * 3.4 * o.scale, 0.72);
    const q = { root, bodyG, neck, headG, jawG, earG, tailG, legs,
                shadow, o, mats: null };
    q.mats = collectMats(root);
    return q;
  }
  function poseQuad(q, p) {
    const o = q.o;
    const facing = p.facing ?? 1;
    const gy = p.y ?? ground(p.x, p.z);
    q.root.position.set(p.x, gy, p.z);
    q.root.scale.set(facing * o.scale, o.scale, o.scale);
    q.root.rotation.y = p.yaw ?? 0;
    const crouch = p.crouch ?? 0;
    const bob = (p.bob ?? 0) + 0.006 * Math.sin((p.t ?? 0) * 2.1 +
                                                o.coat.seed);
    q.bodyG.position.y = bob - crouch * 0.14;
    q.bodyG.rotation.z = p.pitch ?? 0;
    q.bodyG.rotation.x = p.roll ?? 0;
    q.bodyG.scale.set(1 + crouch * 0.04, 1 - crouch * 0.07, 1);
    q.neck.rotation.z = p.neckPitch ?? 0;
    q.headG.rotation.z = p.headPitch ?? 0;
    q.headG.rotation.y = p.headYaw ?? 0;
    if (q.jawG) q.jawG.rotation.z = (p.jaw ?? 0) * 0.42;
    if (q.earG) q.earG.rotation.z = p.earFlick ?? 0;
    q.tailG.rotation.z = p.tailLift ?? 0;
    q.tailG.rotation.y = p.tailWag ?? 0;
    const amp = p.gaitAmp ?? 0;
    const ph = p.gaitPhase ?? 0;
    const stride = (p.stride ?? 0.3) * amp;
    const lift = (p.lift ?? 0.13) * amp;
    const offsets = p.gait === 'bound' ? [0, 0.35, Math.PI, Math.PI + 0.35]
      : p.gait === 'walk' ? [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5]
      : [0, Math.PI, Math.PI, 0];           // trot: diagonal pairs
    for (const leg of q.legs) {
      const a = ph + offsets[leg.index];
      const swing = Math.sin(a) * stride;
      const raise = Math.max(0, Math.cos(a)) * lift;
      const rest = (p.restFoot === leg.index) ? 1 : 0;
      const foot = V(
        leg.hip.x + swing + rest * 0.09 + (p.footX?.[leg.index] ?? 0),
        Math.max(raise + (p.footLift?.[leg.index] ?? 0) +
                 rest * 0.012, 0.012) - (p.yOff ?? 0),
        leg.hip.z + (p.footZ?.[leg.index] ?? 0));
      if (p.tuck) foot.y += p.tuck * (leg.front ? 0.16 : 0.1);
      const hip = leg.hip.clone();
      hip.y += q.bodyG.position.y;
      const pole = leg.front ? V(0.95, 0.12, Math.sign(leg.hip.z) * 0.3)
                             : V(-0.72, 0.4, Math.sign(leg.hip.z) * 0.3);
      const knee = bend(hip, foot, o.legLen * 1.1, pole);
      leg.upper.userData.join(hip, knee);
      leg.lower.userData.join(knee, foot.clone().add(V(0, 0.03, 0)));
      leg.paw.position.set(foot.x - o.legR * 0.5, foot.y, foot.z);
      leg.paw.rotation.z = raise > 0.02 ? -0.5 * amp : 0;
    }
    q.shadow(p.x, p.z, (p.shadowAmt ?? 1) *
             clamp(1 - Math.abs(gy - ground(p.x, p.z)) * 0.8, 0.25, 1));
  }

  /* ================= wolves: wary circle, then retreat =================
     Three distinct animals — big grey alpha, dark yearling, pale
     lean female — circle the meat Hugh is about to claim, heads
     low and turned toward it, tails down. At 46.3 something spooks
     them: crouch, then trot away right and back, shrinking into
     the treeline as the window closes at 48. */
  function buildWolves(parent) {
    const root = bundle(parent, 0, 0, 0, 'wildlife-wolves');
    const specs = [
      { name: 'wolf-alpha', scale: 0.92, radius: 1.02, phase: 0.4,
        speed: 0.62, coat: { body: '#6d6a66', dark: '#3f3d3a',
          light: '#9a968e', pale: '#cfccc2', seed: 7101 } },
      { name: 'wolf-dark', scale: 0.78, radius: 1.28, phase: 2.5,
        speed: 0.74, coat: { body: '#4a423c', dark: '#2b2521',
          light: '#77685c', pale: '#a89888', seed: 7202 } },
      { name: 'wolf-pale', scale: 0.84, radius: 0.88, phase: 4.4,
        speed: 0.56, coat: { body: '#8d8478', dark: '#5d554a',
          light: '#b8ae9e', pale: '#e2dccc', seed: 7303 } },
    ];
    const wolves = specs.map(spec => {
      const o = {
        name: spec.name, scale: spec.scale, coat: spec.coat,
        bodyLen: 1.06, bodyH: 0.52, bodyY: 0.66, bodyZ: 0.21,
        legLen: 0.52, legR: 0.052, shoulderHump: true,
        flankMap: wolfFlank(spec.coat),
        headMap: wolfHead(spec.coat), headW: 0.52, headH: 0.46,
        jawMap: wolfJaw(spec.coat),
        tailMap: wolfTail(spec.coat), tailW: 0.52, tailH: 0.4,
      };
      return { q: makeQuad(root, o), spec };
    });
    function update(t) {
      const fade = win(t, 44.0, 48.0, 0.45);
      root.visible = fade > 0.01;
      if (!root.visible) return;
      const retreat = ease(46.3, 47.9, t);
      const spook = pulse(t, 46.05, 46.32, 46.7);
      const centre = { x: 0.3, z: -1.45 };   // behind the meat
      for (const { q, spec } of wolves) {
        const ang = spec.phase + (t - 44.0) * spec.speed *
                    (1 - retreat * 0.85);
        const cx = centre.x + Math.cos(ang) * spec.radius;
        const cz = centre.z + Math.sin(ang) * spec.radius * 0.62;
        const vx = -Math.sin(ang) * spec.speed;
        const exitX = cx + 2.6 + spec.radius;
        const exitZ = cz - 1.7;
        const x = mix(cx, exitX, retreat);
        const z = mix(cz, exitZ, retreat);
        // facing +1 = head toward -x; retreat runs toward +x.
        const facing = retreat > 0.02 ? -1
          : -(Math.sign(vx) || 1) *
            clamp(Math.abs(vx) * 2.4, 0.34, 1);
        const sniff = pulse(t, 45.0 + spec.phase * 0.12,
                            45.45 + spec.phase * 0.12,
                            46.0 + spec.phase * 0.12);
        const trotAmp = mix(0.55, 1, retreat) * (1 - sniff * 0.7);
        poseQuad(q, {
          t, x, z, facing,
          gait: 'trot',
          gaitPhase: t * mix(5.2, 8.6, retreat) + spec.phase * 3,
          gaitAmp: trotAmp * (1 - spook * 0.8),
          stride: mix(0.2, 0.34, retreat), lift: 0.11,
          crouch: 0.35 + sniff * 0.45 + spook * 0.7 - retreat * 0.3,
          headPitch: -0.34 - sniff * 0.3 + retreat * 0.22,
          headYaw: (1 - retreat) * 0.5 *
                   Math.sign(Math.cos(ang)) * -1,
          jaw: 0.25 + 0.3 * Math.max(0, Math.sin(t * 3.1 +
                                                 spec.phase)),
          tailLift: 0.5 + retreat * 0.35,
          tailWag: Math.sin(t * 1.7 + spec.phase) * 0.14,
          pitch: Math.sin(t * 5.2 + spec.phase * 3) * 0.02 *
                 trotAmp - spook * 0.05,
          shadowAmt: fade,
        });
        setFade(q.mats, fade * (1 - retreat * 0.25));
      }
    }
    update(44.0);
    return { root, update };
  }

  /* ================= deer / elk: distant hunt beat =================
     Elk stag back-left with a full rack, doe right, spotted
     yearling behind her. They graze through Hugh's approach,
     snap alert as he creeps (13.6), then bound away into the
     treeline before the attack world takes over at 15.5. */
  function buildDeer(parent) {
    const root = bundle(parent, 0, 0, 0, 'wildlife-deer');
    const specs = [
      { name: 'elk-stag', scale: 1.12, x: -1.95, z: -3.5, exitX: -4.6,
        antlers: 1, elk: true, phase: 0.7,
        coat: { body: '#8a6a48', dark: '#4e3820', light: '#b08c5e',
                pale: '#dcc49c', seed: 8101 } },
      { name: 'deer-doe', scale: 0.86, x: 1.72, z: -3.0, exitX: 4.4,
        antlers: 0, phase: 2.9,
        coat: { body: '#9c7648', dark: '#66451f', light: '#c49c66',
                pale: '#ecd9b4', seed: 8202 } },
      { name: 'deer-yearling', scale: 0.66, x: 2.42, z: -3.7,
        exitX: 5.2, antlers: 0.32, spots: true, phase: 4.6,
        coat: { body: '#a87e4e', dark: '#6e4c26', light: '#cda76e',
                pale: '#f0dfba', seed: 8303 } },
    ];
    const herd = specs.map(spec => {
      const o = {
        name: spec.name, scale: spec.scale, coat: spec.coat,
        bodyLen: 1.02, bodyH: 0.5, bodyY: 0.78, bodyZ: 0.19,
        legLen: 0.62, legR: 0.04, hoof: true,
        flankMap: deerFlank({ ...spec.coat, elk: spec.elk,
                              spots: spec.spots }),
        headMap: deerHead({ ...spec.coat, antlers: spec.antlers,
                            elk: spec.elk }),
        headW: 0.46, headH: 0.54, headX: -0.2, headY: 0.3,
        tailMap: deerTail(spec.coat), tailW: 0.2, tailH: 0.34,
      };
      return { q: makeQuad(root, o), spec };
    });
    function update(t) {
      const fade = win(t, 11.0, 15.3, 0.5);
      root.visible = fade > 0.01;
      if (!root.visible) return;
      const alert = ease(13.55, 13.95, t);
      const flee = ease(14.15, 15.25, t);
      for (const { q, spec } of herd) {
        const graze = (1 - alert) *
          (0.72 + 0.28 * Math.sin(t * 0.9 + spec.phase * 2.4));
        const boundPh = (t - 14.15) * 9.5 + spec.phase;
        const air = flee > 0 && flee < 1
          ? Math.abs(Math.sin(boundPh)) * 0.16 * flee : 0;
        const x = mix(spec.x, spec.exitX, flee);
        const z = spec.z - flee * 1.15;
        const turn = ease(13.95, 14.3, t);
        const facing = mix(spec.x < 0 ? -1 : 1,
                           -Math.sign(spec.exitX), turn);
        poseQuad(q, {
          t, x, z, facing,
          y: ground(x, z) + air,
          gait: flee > 0.02 ? 'bound' : 'walk',
          gaitPhase: flee > 0.02 ? boundPh : t * 2.2 + spec.phase,
          gaitAmp: flee > 0.02 ? 1 : 0.1 * (1 - alert),
          stride: 0.34, lift: 0.17,
          tuck: air * 2.4,
          crouch: alert * (1 - flee) * 0.4,
          neckPitch: graze * -0.85 + alert * 0.18,
          headPitch: graze * -0.5 - alert * 0.12 +
                     Math.sin(t * 1.3 + spec.phase) * 0.05 *
                     (1 - alert),
          headYaw: alert * 0.45 * (spec.x < 0 ? -1 : 1) *
                   (1 - flee),
          tailLift: -0.25 - alert * 0.75,
          tailWag: Math.sin(t * 2.6 + spec.phase) * 0.2 *
                   (1 - flee),
          pitch: flee > 0.02
            ? Math.sin(boundPh) * 0.13 * flee : 0,
          shadowAmt: fade * (1 - air * 1.6),
        });
        setFade(q.mats, fade);
      }
    }
    update(11.0);
    return { root, update };
  }

  /* ================= birds: circling ravens, perched crows ====== */
  function makeRaven(parent, o) {
    const root = bundle(parent, 0, 0, 0, o.name);
    const bankG = bundle(root, 0, 0, 0, 'bank');
    const bodyMat = new THREE.MeshPhongMaterial({
      map: featherTexture(o.coat), shininess: 26, specular: 0x445577,
    });
    volume(bankG, bodyMat, 0.02, 0, 0, 0.3, 0.17, 0.14);
    const bodyCard = layer(bankG, birdBody(o.coat), 0.92, 0.54,
                           0, 0.02, 0.1, 0.62);
    bodyCard.material.fog = true;
    const wingMap = birdWing(o.coat);
    const wingNear = bundle(bankG, -0.02, 0.1, 0.12, 'wing-near');
    layer(wingNear, wingMap, 0.98, 0.62, 0.36, 0.1, 0, 0.64);
    const wingFar = bundle(bankG, 0.02, 0.12, -0.1, 'wing-far');
    const farCard = layer(wingFar, wingMap, 0.9, 0.57, 0.34, 0.1, 0,
                          0.56);
    farCard.material.color.set(0x8d99b5);
    const legs = [-1, 1].map(s => {
      const leg = rod(bankG, new THREE.MeshBasicMaterial(
        { color: 0x1c1a20 }), 0.016);
      leg.userData.join(V(0.08, -0.12, s * 0.05),
                        V(0.2, -0.24, s * 0.06));
      return leg;
    });
    root.scale.setScalar(o.scale);
    return { root, bankG, wingNear, wingFar, legs, o,
             mats: collectMats(root) };
  }
  function makeCrow(parent, o) {
    const root = bundle(parent, 0, 0, 0, o.name);
    const bodyG = bundle(root, 0, 0.3, 0, 'body');
    const coatMat = new THREE.MeshPhongMaterial({
      map: featherTexture(o.coat), shininess: 24, specular: 0x3d4c66,
    });
    volume(bodyG, coatMat, 0.02, 0.02, 0, 0.17, 0.24, 0.13);
    layer(bodyG, crowPerched(o.coat), 0.46, 0.62, 0, 0.02, 0.09, 0.62);
    const headG = bundle(bodyG, -0.05, 0.3, 0.04, 'head');
    layer(headG, crowHead(o.coat), 0.36, 0.32, -0.07, 0.05, 0.03, 0.7);
    const legMat = new THREE.MeshBasicMaterial({ color: 0x1c1a20 });
    const feet = [-1, 1].map(s => {
      const leg = rod(root, legMat, 0.014);
      leg.userData.join(V(s * 0.045, 0.16, 0.02),
                        V(s * 0.055, 0.01, 0.03));
      const toes = [-0.5, 0, 0.5].map(a => {
        const toe = rod(root, legMat, 0.008);
        toe.userData.join(V(s * 0.055, 0.012, 0.03),
          V(s * 0.055 - 0.075, 0.004, 0.03 + a * 0.07));
        return toe;
      });
      return { leg, toes };
    });
    const shadow = blobShadow(parent, ground, 0.55 * o.scale,
                              0.34 * o.scale, 0.5);
    root.scale.setScalar(o.scale);
    return { root, bodyG, headG, feet, shadow, o,
             mats: collectMats(root) };
  }
  function buildBirds(parent) {
    const root = bundle(parent, 0, 0, 0, 'wildlife-birds');
    const ravenSpecs = [
      { name: 'raven-1', scale: 1.0, radius: 3.4, height: 3.6,
        phase: 0.5, speed: 0.34,
        coat: { body: '#23242e', dark: '#101116', sheen: '#46548c',
                seed: 9101, wedge: true } },
      { name: 'raven-2', scale: 0.86, radius: 4.3, height: 4.3,
        phase: 2.8, speed: 0.29,
        coat: { body: '#2a2c38', dark: '#14151c', sheen: '#54649c',
                seed: 9202, wedge: true } },
      { name: 'raven-3', scale: 0.74, radius: 2.7, height: 3.05,
        phase: 5.1, speed: 0.41,
        coat: { body: '#1e2028', dark: '#0c0d12', sheen: '#3d4a7d',
                seed: 9303, wedge: true } },
    ];
    const ravens = ravenSpecs.map(spec =>
      ({ bird: makeRaven(root, spec), spec }));
    const snag = layer(root, snagTexture(9401), 1.5, 2.1,
                       -2.05, ground(-2.05, -2.8) + 1.02, -2.8, 0.3);
    snag.material.fog = true;
    const crowSpecs = [
      { name: 'crow-1', scale: 0.92, perch: 0, phase: 1.3,
        coat: { body: '#26272f', dark: '#121318', sheen: '#4a587f',
                seed: 9501 } },
      { name: 'crow-2', scale: 0.8, perch: 1, phase: 3.9,
        coat: { body: '#2e2f38', dark: '#17181f', sheen: '#5a6a96',
                seed: 9602 } },
    ];
    const crows = crowSpecs.map(spec =>
      ({ bird: makeCrow(root, spec), spec }));
    const snagPerches = [
      { x: -2.32, y: ground(-2.05, -2.8) + 1.86, z: -2.78 },
      { x: -1.72, y: ground(-2.05, -2.8) + 1.66, z: -2.86 },
    ];
    const fortPerches = [
      { x: 1.62, y: 3.18, z: -3.38 },
      { x: 2.08, y: 3.18, z: -3.42 },
    ];
    function update(t) {
      const circleFade = Math.max(win(t, 31.8, 37.6, 0.8),
                                  win(t, 49.0, 53.2, 0.8));
      const huntFade = win(t, 11.4, 15.4, 0.5);
      const fortFade = win(t, 62.7, 69.33, 0.6);
      const perchFade = Math.max(huntFade, fortFade);
      root.visible = Math.max(circleFade, perchFade) > 0.01;
      if (!root.visible) return;
      for (const { bird, spec } of ravens) {
        bird.root.visible = circleFade > 0.01;
        if (!bird.root.visible) continue;
        const ang = spec.phase + t * spec.speed;
        const cx = Math.cos(ang) * spec.radius;
        const cz = -2.6 + Math.sin(ang) * spec.radius * 0.55;
        const cy = spec.height +
          Math.sin(t * 0.5 + spec.phase) * 0.32;
        const vx = -Math.sin(ang);
        const vz = Math.cos(ang) * 0.55;
        bird.root.position.set(cx, cy, cz);
        bird.root.rotation.y = Math.atan2(vz, -vx);
        bird.bankG.rotation.x = 0.42 +
          Math.sin(t * 0.7 + spec.phase) * 0.1;
        // Flap in bursts, then glide: burst envelope is a slow
        // square-ish wave of t, phase-shifted per bird.
        const burst = clamp(Math.sin(t * 0.55 + spec.phase * 2.2) *
                            1.6 + 0.35);
        const flap = Math.sin(t * 9.5 + spec.phase * 4) * burst;
        bird.wingNear.rotation.z = 0.12 + flap * 0.78;
        bird.wingFar.rotation.z = 0.2 +
          Math.sin(t * 9.5 + spec.phase * 4 - 0.55) * burst * 0.7;
        bird.bankG.rotation.z = Math.sin(t * 9.5 +
          spec.phase * 4 + 0.8) * 0.05 * burst - 0.04;
        setFade(bird.mats, circleFade);
      }
      snag.visible = huntFade > 0.01;
      snag.material.opacity = huntFade;
      for (const { bird, spec } of crows) {
        bird.root.visible = perchFade > 0.01;
        if (!bird.root.visible) continue;
        const perch = fortFade > huntFade
          ? fortPerches[spec.perch] : snagPerches[spec.perch];
        const hop = Math.max(0, Math.sin(t * 1.9 + spec.phase)) *
          pulse(t, 13.2, 13.45, 13.8) * 0.07;
        bird.root.position.set(perch.x, perch.y + hop, perch.z);
        bird.root.rotation.y = 0.35 +
          Math.sin(t * 0.4 + spec.phase) * 0.3;
        // Head cocks, pecks, and throws back for a silent caw.
        const cock = Math.sin(t * 1.7 + spec.phase * 3) > 0.55
          ? 0.5 : 0;
        const caw = pulse(t, 12.6 + spec.perch * 1.7,
                          12.95 + spec.perch * 1.7,
                          13.5 + spec.perch * 1.7) +
                    pulse(t, 65.4 + spec.perch * 1.9,
                          65.75 + spec.perch * 1.9,
                          66.3 + spec.perch * 1.9);
        bird.headG.rotation.z = cock * 0.55 - caw * 0.62 +
          Math.sin(t * 2.3 + spec.phase) * 0.07;
        bird.headG.rotation.y = cock * 0.7 +
          Math.sin(t * 0.9 + spec.phase) * 0.24;
        bird.bodyG.rotation.z = -0.06 + caw * 0.16 +
          Math.sin(t * 2.1 + spec.phase) * 0.03;
        bird.bodyG.position.y = 0.3 +
          Math.abs(Math.sin(t * 3.4 + spec.phase)) * 0.012;
        bird.shadow(perch.x, perch.z,
                    perchFade * (fortFade > huntFade ? 0.25 : 0.7));
        setFade(bird.mats, perchFade);
      }
    }
    update(11.4);
    return { root, update };
  }

  /* ================= fish: trout jumping in the river ========== */
  function makeFish(parent, o) {
    const root = bundle(parent, 0, 0, 0, o.name);
    const bodyG = bundle(root, 0, 0, 0, 'body');
    const scaleMat = new THREE.MeshPhongMaterial({
      map: scaleTexture(o.coat), shininess: 42, specular: 0xaacccc,
    });
    volume(bodyG, scaleMat, 0.02, 0, 0, 0.34, 0.13, 0.085);
    layer(bodyG, fishBody(o.coat), 0.82, 0.43, 0, 0, 0.07, 0.62);
    const tailG = bundle(bodyG, 0.36, 0, 0.02, 'tail');
    layer(tailG, fishTail(o.coat), 0.36, 0.47, 0.15, 0, 0, 0.6);
    const finG = bundle(bodyG, -0.16, -0.08, 0.09, 'fin');
    layer(finG, fishFin(o.coat), 0.26, 0.23, 0.08, -0.05, 0, 0.66);
    root.scale.setScalar(o.scale);
    return { root, bodyG, tailG, finG, o, mats: collectMats(root) };
  }
  function buildFish(parent) {
    const root = bundle(parent, 0, 0, 0, 'wildlife-fish');
    const ringMap = ringTexture(10101);
    const dropMap = dropletTexture();
    const specs = [
      { name: 'trout-1', scale: 0.95, x0: -1.55, x1: -0.72, z: 0.95,
        height: 0.62, period: 1.9, offset: 0.2,
        coat: { back: '#3d5a4a', side: '#8aa88e', belly: '#eef0da',
                stripe: '#c45a3a', fin: '#7d9a72', seed: 10201 } },
      { name: 'trout-2', scale: 0.78, x0: 1.28, x1: 0.58, z: 1.25,
        height: 0.5, period: 2.3, offset: 1.15,
        coat: { back: '#46604e', side: '#9ab294', belly: '#f2f0dc',
                stripe: '#d97c4a', fin: '#8aa87e', seed: 10302 } },
      { name: 'trout-3', scale: 1.08, x0: 0.85, x1: 1.72, z: -1.05,
        height: 0.72, period: 2.7, offset: 0.75,
        coat: { back: '#36503f', side: '#7d9c84', belly: '#e8ecd2',
                stripe: '#b84e34', fin: '#6e8c66', seed: 10403 } },
    ];
    const fishes = specs.map(spec => {
      const fish = makeFish(root, spec);
      const rings = [0, 1].map(k => {
        const ring = layer(root, ringMap, 0.7, 0.7, 0, 0, 0, 0.3);
        ring.rotation.x = -Math.PI / 2;
        ring.material.depthWrite = false;
        return ring;
      });
      const drops = [];
      const r = random(spec.coat.seed + 7);
      for (let i = 0; i < 14; i++) {
        const drop = layer(root, dropMap, 0.07, 0.07, 0, -9, 0, 0.68);
        drops.push({ drop, a: r() * TAU, v: 0.25 + r() * 0.75,
                     up: 0.5 + r() * 0.9, sz: 0.6 + r() * 0.9,
                     exit: i % 2 });
      }
      return { fish, spec, rings, drops };
    });
    function update(t) {
      const fade = win(t, 58.0, 62.0, 0.5);
      root.visible = fade > 0.01;
      if (!root.visible) return;
      for (const { fish, spec, rings, drops } of fishes) {
        const cycle = ((t - 58.0 + spec.offset) % spec.period) /
                      spec.period;
        const jump = clamp(cycle / 0.42);     // airborne first 42%
        const airborne = cycle < 0.42;
        const x = mix(spec.x0, spec.x1, jump);
        const arc = Math.sin(jump * Math.PI);
        const y = WATER_Y - 0.06 + arc * spec.height;
        fish.root.visible = airborne;
        if (airborne) {
          fish.root.position.set(x, y, spec.z);
          const slope = Math.cos(jump * Math.PI) * spec.height *
                        Math.PI / Math.abs(spec.x1 - spec.x0);
          const dir = Math.sign(spec.x1 - spec.x0);
          fish.root.scale.set(-dir * spec.scale, spec.scale,
                              spec.scale);
          fish.bodyG.rotation.z = Math.atan(slope) * 0.82 * dir;
          fish.tailG.rotation.z =
            Math.sin(t * 26 + spec.offset * 9) * 0.34 *
            (0.4 + arc * 0.6);
          fish.finG.rotation.z = -0.4 +
            Math.sin(t * 18 + spec.offset * 7) * 0.4;
          setFade(fish.mats, fade);
        }
        // Splash rings bloom at entry and exit points, then spread.
        rings.forEach((ring, k) => {
          const born = k === 0 ? 0 : 0.42;
          const age = cycle - born;
          const live = age >= 0 && age < 0.34;
          ring.visible = live;
          if (!live) return;
          const u = age / 0.34;
          ring.position.set(k === 0 ? spec.x0 : spec.x1,
                            WATER_Y + 0.015, spec.z);
          const s = 0.35 + u * 1.5;
          ring.scale.set(s, s, 1);
          ring.material.opacity = fade * (1 - u) * 0.9;
        });
        for (const d of drops) {
          const born = d.exit ? 0.42 : 0;
          const age = (cycle - born) * spec.period;
          const live = age >= 0 && age < 0.55;
          d.drop.visible = live;
          if (!live) continue;
          const ox = d.exit ? spec.x1 : spec.x0;
          d.drop.position.set(
            ox + Math.cos(d.a) * d.v * age * 0.4,
            WATER_Y + 0.05 + d.up * age * 0.55 - age * age * 1.5,
            spec.z + Math.sin(d.a) * d.v * age * 0.22);
          d.drop.scale.setScalar(d.sz * (1 - age * 0.7));
          d.drop.material.opacity = fade * (1 - age / 0.55);
        }
      }
    }
    update(58.0);
    return { root, update };
  }

  /* ================= beaver: bank, swim, tail-slap ============= */
  function buildBeaver(parent) {
    const root = bundle(parent, 0, 0, 0, 'wildlife-beaver');
    const coat = { body: '#6e4c2c', dark: '#45301a', light: '#9c7648',
                   pale: '#c9a876', seed: 11101 };
    const q = makeQuad(root, {
      name: 'beaver', scale: 0.92, coat,
      bodyLen: 0.74, bodyH: 0.44, bodyY: 0.36, bodyZ: 0.24,
      legLen: 0.27, legR: 0.05,
      flankMap: beaverFlank(coat),
      headMap: beaverHead(coat), headW: 0.42, headH: 0.4,
      headX: -0.13, headY: 0.2,
      tailMap: beaverTail(coat), tailW: 0.64, tailH: 0.48,
    });
    const stick = layer(q.bodyG, stickTexture(11202), 0.52, 0.18,
                        -0.46, 0.3, 0.17, 0.72);
    stick.rotation.z = 0.5;
    const ringMap = ringTexture(11303);
    const wake = [0, 1, 2].map(k => {
      const ring = layer(root, ringMap, 0.8, 0.8, 0, 0, 0, 0.3);
      ring.rotation.x = -Math.PI / 2;
      return ring;
    });
    const splashDrops = [];
    const r = random(11404);
    for (let i = 0; i < 16; i++) {
      const drop = layer(root, dropletTexture(), 0.08, 0.08,
                         0, -9, 0, 0.68);
      splashDrops.push({ drop, a: r() * TAU, v: 0.3 + r() * 0.8,
                         up: 0.7 + r() * 1.1, sz: 0.7 + r() });
    }
    function update(t) {
      const fade = win(t, 55.3, 61.9, 0.5);
      root.visible = fade > 0.01;
      if (!root.visible) return;
      const waddle = ease(57.6, 58.7, t);
      const swim = ease(58.7, 59.3, t);
      const slap = pulse(t, 61.05, 61.28, 61.55);
      const dive = ease(61.3, 61.85, t);
      const sitX = 1.68, sitZ = -1.42;
      const swimX = mix(1.3, -0.55, ease(58.7, 61.3, t));
      const x = mix(mix(sitX, 1.34, waddle), swimX, swim);
      const z = mix(sitZ, -1.3, waddle) + Math.sin(t * 0.8) * 0.05 *
                swim;
      const y = mix(mix(-0.045, -0.09, waddle), WATER_Y + 0.015,
                    swim) - dive * 0.3;
      const gnaw = (1 - waddle) *
        Math.max(0, Math.sin(t * 11)) * 0.09;
      poseQuad(q, {
        t, x, z, y, facing: 1,
        gait: 'walk',
        gaitPhase: t * mix(7.5, 5.5, swim),
        gaitAmp: waddle * (1 - swim) * 0.8 + swim * 0.35,
        stride: 0.13, lift: 0.05,
        crouch: 0.55 - swim * 0.25 + dive * 0.4,
        pitch: -0.12 * (1 - waddle) + swim * 0.05 - dive * 0.5,
        roll: Math.sin(t * 7.5) * 0.09 * waddle * (1 - swim),
        headPitch: -0.22 - gnaw + swim * 0.3,
        headYaw: Math.sin(t * 0.7) * 0.16 * (1 - swim),
        tailLift: -0.32 + slap * 1.25 - swim * 0.18,
        tailWag: Math.sin(t * 2.2) * 0.1 * (1 - slap),
        footLift: [gnaw * 0.5, gnaw * 0.5, 0, 0],
        shadowAmt: fade * (1 - swim * 0.55) * (1 - dive),
      });
      stick.visible = waddle < 0.6;
      stick.rotation.z = 0.5 + gnaw * 1.6;
      stick.material.opacity = fade * (1 - waddle);
      setFade(q.mats, fade * (1 - dive * 0.85));
      wake.forEach((ring, k) => {
        const u = ((t * 0.55 + k / 3) % 1);
        ring.visible = swim > 0.05 && dive < 0.7;
        if (!ring.visible) return;
        ring.position.set(x + 0.34 + u * 0.5, WATER_Y + 0.014, z);
        const s = 0.4 + u * 1.15;
        ring.scale.set(s * 1.25, s, 1);
        ring.material.opacity = fade * swim * (1 - u) * 0.55;
      });
      for (const d of splashDrops) {
        const age = t - 61.28;
        const live = age >= 0 && age < 0.6;
        d.drop.visible = live;
        if (!live) continue;
        d.drop.position.set(
          x + 0.42 + Math.cos(d.a) * d.v * age * 0.45,
          WATER_Y + 0.06 + d.up * age * 0.6 - age * age * 1.7,
          z + Math.sin(d.a) * d.v * age * 0.25);
        d.drop.scale.setScalar(d.sz * (1 - age * 0.6));
        d.drop.material.opacity = fade * (1 - age / 0.6);
      }
    }
    update(55.3);
    return { root, update };
  }

  /* ================= horse at the fort =========================
     Saddled bay gelding hitched right of the gate, head toward
     Hugh's entrance. Idle life only: graze dips, ear flicks, tail
     swishes, a resting hind hoof, one paw at the dirt, and a head
     toss when the shouting starts around 65.6. */
  function buildHorse(parent) {
    const root = bundle(parent, 0, 0, 0, 'wildlife-horse');
    const coat = { body: '#7d4a26', dark: '#4a2a12', light: '#a9743f',
                   pale: '#d9b98a', mane: '#2e1c0c', seed: 12101 };
    const q = makeQuad(root, {
      name: 'fort-horse', scale: 0.98, coat, hide: true,
      bodyLen: 1.28, bodyH: 0.62, bodyY: 0.94, bodyZ: 0.27,
      legLen: 0.8, legR: 0.062, hoof: true,
      flankMap: horseFlank(coat), saddleMap: saddleTexture(coat),
      neckMap: horseNeck(coat), neckW: 0.56, neckH: 0.72,
      headMap: horseHead(coat), headW: 0.64, headH: 0.58,
      headX: -0.36, headY: 0.46, earMap: horseEar(coat),
      tailMap: horseTail(coat), tailW: 0.42, tailH: 0.86,
    });
    function update(t) {
      const fade = win(t, 62.58, 69.33, 0.55);
      root.visible = fade > 0.01;
      if (!root.visible) return;
      const graze = pulse(t, 63.1, 63.9, 65.0) * 0.85 +
                    pulse(t, 67.2, 68.0, 69.1) * 0.7;
      const toss = pulse(t, 65.45, 65.75, 66.25);
      const paw = pulse(t, 66.5, 66.85, 67.15);
      const earFlick = pulse(t, 64.2, 64.32, 64.55) * 0.7 -
                       pulse(t, 68.3, 68.42, 68.65) * 0.6;
      const shift = Math.sin(t * 0.45) * 0.5 + 0.5;
      poseQuad(q, {
        t, x: 1.74, z: -2.18, facing: 1,
        gaitAmp: 0, stride: 0, lift: 0,
        crouch: graze * 0.12,
        pitch: graze * 0.03 - toss * 0.04,
        roll: (shift - 0.5) * 0.035,
        neckPitch: -graze * 0.78 + toss * 0.34,
        headPitch: -graze * 0.42 - toss * 0.3 +
                   Math.sin(t * 0.8) * 0.035,
        headYaw: Math.sin(t * 0.33) * 0.18 + toss * 0.3,
        earFlick,
        tailLift: 0.08 + toss * 0.22,
        tailWag: Math.sin(t * 2.4) * 0.34 +
                  Math.sin(t * 5.1) * 0.1 * paw,
        restFoot: 3,
        footX: [paw * -0.16, 0, 0, 0],
        footLift: [paw * Math.abs(Math.sin(t * 9)) * 0.09,
                   0, 0, 0],
        shadowAmt: fade,
      });
      setFade(q.mats, fade);
    }
    update(62.58);
    return { root, update };
  }

  /* ================= dispatch ================= */
  const BUILDERS = {
    wolves: buildWolves, wolf: buildWolves,
    birds: buildBirds, bird: buildBirds,
    crows: buildBirds, ravens: buildBirds,
    deer: buildDeer, elk: buildDeer,
    fish: buildFish, beaver: buildBeaver, horse: buildHorse,
  };
  function build(root, kind) {
    if (!root) throw new Error('Wildlife.build: root is required');
    if (kind === 'all') {
      const group = bundle(root, 0, 0, 0, 'wildlife-all');
      const parts = ['wolves', 'birds', 'deer', 'fish', 'beaver',
                     'horse'].map(k => BUILDERS[k](group));
      return {
        root: group,
        update(t, beat) {
          const time = t ?? beat?.t ?? 0;
          for (const part of parts) part.update(time, beat);
        },
      };
    }
    const builder = BUILDERS[kind];
    if (!builder) {
      throw new Error(`Wildlife.build: unknown kind "${kind}" ` +
        '(wolves|birds|deer|fish|beaver|horse|all)');
    }
    const built = builder(root);
    return {
      root: built.root,
      update(t, beat) {
        built.update(t ?? beat?.t ?? 0, beat);
      },
    };
  }
  return { build };
})();
