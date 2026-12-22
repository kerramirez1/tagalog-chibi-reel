'use strict';
/* Core utilities: deterministic math, seeded RNG, materials, procedural textures.
   Everything in this project is a pure function of global time t (seconds) or
   global frame index. No Date.now / performance.now / Math.random in capture. */
const V7 = (() => {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = u => { u = clamp(u); return u * u * (3 - 2 * u); };
  const win = (t, a, b) => smooth(seg(t, a, b));
  const easeIO = u => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const easeOut = u => 1 - Math.pow(1 - clamp(u), 3);
  const easeIn = u => Math.pow(clamp(u), 3);
  const backOut = u => { u = clamp(u); const c = 1.70158; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  const pulse = (t, a, peak, b) => t < peak ? win(t, a, peak) : 1 - win(t, peak, b);
  // Deterministic hash RNG: rng(seed) -> function returning [0,1)
  function rng(seed) {
    let s = (seed * 2654435761) >>> 0 || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  const hash1 = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // Keyframe track: keys = [[t, v], ...] scalar, smooth interpolation
  function track(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
        return lerp(v0, v1, smooth(seg(t, t0, t1)));
      }
    }
    return keys[keys.length - 1][1];
  }
  // Vector keyframe track: keys = [[t, x, y, z], ...] writes into out (THREE.Vector3)
  function trackV(t, keys, out) {
    if (t <= keys[0][0]) return out.set(keys[0][1], keys[0][2], keys[0][3]);
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i], u = smooth(seg(t, a[0], b[0]));
        return out.set(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u));
      }
    }
    const l = keys[keys.length - 1];
    return out.set(l[1], l[2], l[3]);
  }
  const INK = 0x14121c;
  // Phong (not Standard) keeps SwiftShader fragment cost low for capture;
  // roughness/metalness opts are accepted and ignored.
  const MAT = (color, opts = {}) => {
    const { roughness, metalness, ...rest } = opts;
    return new THREE.MeshPhongMaterial(
      Object.assign({ color, shininess: 9, specular: 0x2a2a30 }, rest));
  };
  const BASIC = (color, opts = {}) => new THREE.MeshBasicMaterial(
    Object.assign({ color }, opts));
  const TOON = (color, opts = {}) => new THREE.MeshToonMaterial(
    Object.assign({ color }, opts));

  function grp(parent, x = 0, y = 0, z = 0, name = '') {
    const g = new THREE.Group(); g.position.set(x, y, z); g.name = name;
    parent.add(g); return g;
  }
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
    if (o.sx || o.sy || o.sz) m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false;
    if (o.name) m.name = o.name;
    parent.add(m);
    if (o.ink) addInk(m, o.inkScale || 1.035);
    return m;
  }
  // Inverted-hull ink outline (stable silhouette, matches reference line weight)
  function addInk(m, scale = 1.035) {
    const ink = new THREE.Mesh(m.geometry,
      new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
    ink.scale.setScalar(scale); ink.name = 'ink';
    m.add(ink); return ink;
  }
  const box = (p, w, h, d, x, y, z, mat, o) =>
    mesh(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
  const cyl = (p, rt, rb, h, segN, x, y, z, mat, o) =>
    mesh(p, new THREE.CylinderGeometry(rt, rb, h, segN), mat, x, y, z, o);
  const sph = (p, r, x, y, z, mat, o) =>
    mesh(p, new THREE.SphereGeometry(r, (o && o.seg) || 24, (o && o.seg) || 18), mat, x, y, z, o);
  const cone = (p, r, h, segN, x, y, z, mat, o) =>
    mesh(p, new THREE.ConeGeometry(r, h, segN), mat, x, y, z, o);
  const tor = (p, r, tube, x, y, z, mat, o) =>
    mesh(p, new THREE.TorusGeometry(r, tube, 10, 32), mat, x, y, z, o);
  const pln = (p, w, h, x, y, z, mat, o) =>
    mesh(p, new THREE.PlaneGeometry(w, h), mat, x, y, z, o);

  // Procedural canvas texture; draw(ctx,w,h) paints it. Repeat wrapping.
  function canvasTex(w, h, draw, rx = 1, ry = 1) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }
  // Riveted, scorched airframe metal. base = panel colour, scorch 0..1
  function metalTex(base, scorch = 0, seed = 7) {
    return canvasTex(512, 512, (ctx, w, h) => {
      const r = rng(seed);
      ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { // grain + grime
        ctx.fillStyle = `rgba(${20 + r() * 40},${18 + r() * 34},${14 + r() * 26},${.05 + r() * .12})`;
        ctx.fillRect(r() * w, r() * h, 2 + r() * 26, 1 + r() * 5);
      }
      for (let i = 0; i < 46; i++) { // scratches / wear streaks
        ctx.strokeStyle = `rgba(210,205,190,${.05 + r() * .16})`;
        ctx.lineWidth = 1; ctx.beginPath();
        const x = r() * w, y = r() * h;
        ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 130, y + (r() - .5) * 30); ctx.stroke();
      }
      const panel = 128;
      ctx.strokeStyle = 'rgba(8,8,10,.55)'; ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += panel) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y <= h; y += panel) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(235,230,215,.20)'; ctx.lineWidth = 1;
      for (let x = 2; x <= w; x += panel) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let x = 10; x < w; x += 21) for (let y = 10; y < h; y += panel) { // rivet rows
        ctx.fillStyle = 'rgba(12,12,14,.8)'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(240,236,220,.5)'; ctx.beginPath(); ctx.arc(x - .8, y - .8, 1.1, 0, 7); ctx.fill();
      }
      for (let y = 10; y < h; y += 21) for (let x = 10; x < w; x += panel) {
        ctx.fillStyle = 'rgba(12,12,14,.8)'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(240,236,220,.5)'; ctx.beginPath(); ctx.arc(x - .8, y - .8, 1.1, 0, 7); ctx.fill();
      }
      if (scorch > 0) for (let i = 0; i < 90 * scorch; i++) {
        const x = r() * w, y = r() * h, rad = 26 + r() * 120;
        const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
        g.addColorStop(0, `rgba(5,4,3,${.5 * scorch})`); g.addColorStop(1, 'rgba(5,4,3,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
      }
    });
  }
  function fabricTex(base, seed = 3) {
    return canvasTex(256, 256, (ctx, w, h) => {
      const r = rng(seed);
      ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 3) {
        ctx.fillStyle = `rgba(0,0,0,${.04 + r() * .07})`; ctx.fillRect(0, y, w, 1);
      }
      for (let x = 0; x < w; x += 3) {
        ctx.fillStyle = `rgba(255,255,255,${.02 + r() * .05})`; ctx.fillRect(x, 0, 1, h);
      }
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = `rgba(30,24,16,${.06 + r() * .14})`;
        ctx.beginPath(); ctx.ellipse(r() * w, r() * h, 8 + r() * 34, 5 + r() * 16, r() * 3, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(20,16,10,.5)'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(w, 64); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 192); ctx.lineTo(w, 192); ctx.stroke();
    });
  }
  // Soft radial sprite textures for particles
  function radialTex(stops, size = 128) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    for (const [o, col] of stops) g.addColorStop(o, col);
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  const softDot = () => radialTex([[0, 'rgba(255,255,255,1)'], [.4, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
  function flameTex() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 192;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 140, 4, 64, 110, 105);
    g.addColorStop(0, 'rgba(255,246,200,1)');
    g.addColorStop(.32, 'rgba(255,190,70,.92)');
    g.addColorStop(.62, 'rgba(240,96,24,.62)');
    g.addColorStop(1, 'rgba(160,30,6,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 2);
    ctx.bezierCurveTo(104, 66, 118, 118, 96, 158);
    ctx.bezierCurveTo(82, 184, 46, 184, 32, 158);
    ctx.bezierCurveTo(10, 118, 24, 66, 64, 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function smokeTex() {
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const ctx = c.getContext('2d'); const r = rng(41);
    for (let i = 0; i < 26; i++) {
      const x = 80 + (r() - .5) * 74, y = 80 + (r() - .5) * 74, rad = 20 + r() * 42;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  // Points system with caller-filled positions (deterministic per frame)
  function pointsSys(parent, count, o = {}) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial(Object.assign({
      size: .06, color: 0xffffff, transparent: true, opacity: .9,
      map: softDot(), depthWrite: false, blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    }, o));
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    parent.add(pts);
    return { pts, geo, pos, attr: geo.attributes.position, mat, count };
  }
  // Orient a unit cylinder (height 1, centred) between two points
  const _dir = new THREE.Vector3(), _mid = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function limbBetween(m, a, b) {
    _dir.subVectors(b, a);
    const len = Math.max(_dir.length(), 1e-5);
    _mid.addVectors(a, b).multiplyScalar(.5);
    m.position.copy(_mid);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(_up, _dir.normalize());
    return len;
  }
  // Two-bone IK in a plane: returns elbow/knee point for shoulder a, target b,
  // lengths l1/l2, bend direction hint (unit-ish vector)
  function solveJoint(a, b, l1, l2, bendDir, out) {
    _dir.subVectors(b, a);
    let d = _dir.length();
    const maxD = (l1 + l2) * .999;
    if (d > maxD) { _dir.multiplyScalar(maxD / d); d = maxD; }
    if (d < 1e-5) { _dir.set(0, -1, 0); d = 1e-5; }
    const axis = _dir.clone().normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    const perp = bendDir.clone().addScaledVector(axis, -bendDir.dot(axis));
    if (perp.lengthSq() < 1e-6) perp.set(0, 0, 1).addScaledVector(axis, -axis.z);
    perp.normalize();
    return out.copy(a).addScaledVector(axis, x).addScaledVector(perp, h);
  }
  return {
    clamp, lerp, seg, smooth, win, easeIO, easeOut, easeIn, backOut, pulse,
    rng, hash1, track, trackV, INK, MAT, BASIC, TOON, grp, mesh, addInk,
    box, cyl, sph, cone, tor, pln, canvasTex, metalTex, fabricTex,
    radialTex, softDot, flameTex, smokeTex, pointsSys, limbBetween, solveJoint,
  };
})();
