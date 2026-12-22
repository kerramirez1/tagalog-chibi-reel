// Nicholas Alkemade — Marso 1944. Vertical 1080x1920, 60fps, deterministic drawAt(t).
function createStory(THREE, canvas, width, height) {
const W = width || 1080;
const H = height || 1920;
const DUR = 85.32;
const INK = 0x181527;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const mix = lerp;
const seg = (t, a, b) => clamp((t - a) / Math.max(1e-4, b - a));
const sstep = (u) => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const win = (t, a, b) => sstep(seg(t, a, b));
const pulse = (t, a, peak, b) => (t <= a || t >= b ? 0 : t < peak ? win(t, a, peak) : 1 - win(t, peak, b));
const easeIO = (u) => (u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const easeOut = (u) => 1 - Math.pow(1 - clamp(u), 3);
const easeIn = (u) => Math.pow(clamp(u), 3);
const backOut = (u, s = 1.70158) => { const k = clamp(u) - 1; return 1 + (s + 1) * k * k * k + s * k * k; };
const osc = (t, f, p = 0) => Math.sin(t * f + p);
const TAU = Math.PI * 2;
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = (r, a, b) => a + r() * (b - a);
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.autoClear = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1026);
scene.fog = new THREE.FogExp2(0x141c38, 0.011);
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 400);
camera.position.set(0, 6, 14);
const kit = stickmanKit(THREE);
if (kit.patchStableShadows) kit.patchStableShadows();
const hemi = new THREE.HemisphereLight(0x8fa8d8, 0x1c2233, 0.85);
scene.add(hemi);
const moonKey = new THREE.DirectionalLight(0xcfe0ff, 1.9);
moonKey.position.set(-14, 26, 12);
moonKey.castShadow = true;
moonKey.shadow.mapSize.set(2048, 2048);
moonKey.shadow.camera.left = -26; moonKey.shadow.camera.right = 26;
moonKey.shadow.camera.top = 26; moonKey.shadow.camera.bottom = -26;
moonKey.shadow.camera.near = 2; moonKey.shadow.camera.far = 90;
moonKey.shadow.bias = -0.0006;
scene.add(moonKey); scene.add(moonKey.target);
const fireLight = new THREE.PointLight(0xff7a26, 0, 30, 1.6);
scene.add(fireLight);
const dawnLight = new THREE.DirectionalLight(0xffd9a8, 0);
dawnLight.position.set(30, 10, 18);
scene.add(dawnLight); scene.add(dawnLight.target);
const fillLight = new THREE.DirectionalLight(0x9db8e8, 0.35);
fillLight.position.set(18, 8, 24);
scene.add(fillLight);
const MAT = (color, opts = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.82, metalness: 0.06 }, opts));
const BASIC = (color, opts = {}) => new THREE.MeshBasicMaterial(Object.assign({ color }, opts));
const updaters = [];
function onFrame(fn) { updaters.push(fn); }
function vis(obj, t, a, b) { const v = t >= a && t < b; obj.visible = v; return v; }
function setVis(obj, v) { obj.visible = !!v; }
function grp(parent, x = 0, y = 0, z = 0, name = '') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (name) g.name = name;
  parent.add(g);
  return g;
}
function finishMesh(parent, mesh, x, y, z, o) {
  mesh.position.set(x, y, z);
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rz) mesh.rotation.z = o.rz;
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) mesh.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  mesh.castShadow = o.cast !== false;
  mesh.receiveShadow = o.recv !== false;
  if (o.name) mesh.name = o.name;
  if (o.ink) kit.inked(mesh, o.inkAngle || 24);
  parent.add(mesh);
  return mesh;
}
function box(parent, w, h, d, x, y, z, mat, o = {}) {
  return finishMesh(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, o);
}
function cyl(parent, rt, rb, h, segN, x, y, z, mat, o = {}) {
  return finishMesh(parent, new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segN), mat), x, y, z, o);
}
function sph(parent, r, x, y, z, mat, o = {}) {
  return finishMesh(parent, new THREE.Mesh(new THREE.SphereGeometry(r, o.seg || 20, o.seg || 14), mat), x, y, z, o);
}
function cone(parent, r, h, segN, x, y, z, mat, o = {}) {
  return finishMesh(parent, new THREE.Mesh(new THREE.ConeGeometry(r, h, segN), mat), x, y, z, o);
}
function tor(parent, r, tube, x, y, z, mat, o = {}) {
  return finishMesh(parent, new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 28), mat), x, y, z, o);
}
function pln(parent, w, h, x, y, z, mat, o = {}) {
  const m = finishMesh(parent, new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat), x, y, z, o);
  if (o.cast === undefined) m.castShadow = false;
  return m;
}
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(rx, ry);
  tx.anisotropy = 4;
  return tx;
}
function label(parent, text, x, y, z, scale = 1, o = {}) {
  const fs = o.fontSize || 64;
  const pad = 26;
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = `900 ${fs}px Arial, sans-serif`;
  const tw = Math.ceil(meas.measureText(text).width) + pad * 2;
  const th = fs + pad * 1.5;
  const tex = canvasTex(tw, th, (ctx) => {
    if (o.bg !== 'none') {
      ctx.fillStyle = o.bg || 'rgba(10,14,30,0.82)';
      ctx.beginPath();
      ctx.roundRect(3, 3, tw - 6, th - 6, 22);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = o.border || '#f4c95d';
      ctx.stroke();
    }
    ctx.font = `900 ${fs}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#10131f';
    ctx.strokeText(text, tw / 2, th / 2 + 2);
    ctx.fillStyle = o.fg || '#ffffff';
    ctx.fillText(text, tw / 2, th / 2 + 2);
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const hgt = 0.62 * scale;
  const m = pln(parent, hgt * tw / th, hgt, x, y, z,
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), { cast: false, recv: false });
  m.renderOrder = 20;
  return m;
}
let _softDot = null;
function softDotTex() {
  if (_softDot) return _softDot;
  _softDot = canvasTex(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
  _softDot.wrapS = _softDot.wrapT = THREE.ClampToEdgeWrapping;
  return _softDot;
}
let _flameTex = null;
function flameTex() {
  if (_flameTex) return _flameTex;
  _flameTex = canvasTex(128, 192, (ctx) => {
    const g = ctx.createRadialGradient(64, 150, 6, 64, 110, 105);
    g.addColorStop(0, 'rgba(255,246,190,1)');
    g.addColorStop(0.35, 'rgba(255,176,66,0.95)');
    g.addColorStop(0.7, 'rgba(240,90,26,0.75)');
    g.addColorStop(1, 'rgba(160,30,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 2);
    ctx.bezierCurveTo(96, 60, 112, 105, 104, 150);
    ctx.bezierCurveTo(96, 184, 32, 184, 24, 150);
    ctx.bezierCurveTo(16, 105, 34, 58, 64, 2);
    ctx.fill();
  });
  _flameTex.wrapS = _flameTex.wrapT = THREE.ClampToEdgeWrapping;
  return _flameTex;
}
let _smokeTex = null;
function smokeTex() {
  if (_smokeTex) return _smokeTex;
  const r = rng(777);
  _smokeTex = canvasTex(160, 160, (ctx) => {
    for (let i = 0; i < 26; i++) {
      const x = 34 + r() * 92, y = 34 + r() * 92, rad = 16 + r() * 34;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.30)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    }
  });
  _smokeTex.wrapS = _smokeTex.wrapT = THREE.ClampToEdgeWrapping;
  return _smokeTex;
}
function pointsSys(parent, count, o = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  const mat = new THREE.PointsMaterial({
    size: o.size || 0.22,
    map: o.map || softDotTex(),
    color: o.color ?? 0xffffff,
    transparent: true,
    opacity: o.opacity ?? 0.9,
    depthWrite: o.depthWrite ?? false,
    blending: o.blending || THREE.NormalBlending,
    sizeAttenuation: true,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = o.renderOrder ?? 10;
  parent.add(pts);
  return { pts, geo, pos, attr, mat, count };
}
function sprite(parent, tex, x, y, z, sx, sy, o = {}) {
  const m = pln(parent, sx, sy, x, y, z, new THREE.MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: false,
    opacity: o.opacity ?? 1, blending: o.blending || THREE.NormalBlending,
    color: o.color ?? 0xffffff, side: THREE.DoubleSide,
  }), { cast: false, recv: false, rz: o.rz || 0 });
  m.renderOrder = o.renderOrder ?? 12;
  return m;
}
const ACTORS = {};
const STAGE = { SKY: 0, INT: 60, GND: 120, WRK: 180, OFF: 240, MAP: 300 };
const PAL = {
  ink: INK, night: 0x0b1026, night2: 0x16204a, cloud: 0x2a3766, cloudLit: 0x4a5f96,
  snow: 0xe9f1fb, snowShadow: 0xb9cde8, pine: 0x1d4038, pineDark: 0x122b28, trunk: 0x4a3220,
  olive: 0x4c5537, oliveDark: 0x333b26, camoBrown: 0x5c4a33, metal: 0x6d7683, metalDark: 0x3c434e,
  rafBlue: 0x2e4a73, rafRed: 0xb03a30, cream: 0xf2e7cf, brass: 0xb08a3e, leather: 0x6b4426,
  fire: 0xff7a26, fireCore: 0xffd98a, smoke: 0x2b2f38, german: 0x4a4f42, germanDark: 0x34382e,
  paper: 0xf6efdc, wood: 0x7a5636, woodDark: 0x523a24, brick: 0x7d4a3a, roof: 0x3a3f4d,
};
function blinkAt(t, seed) {
  const cyc = 2.6 + (seed % 5) * 0.37;
  const ph = ((t + seed * 1.37) % cyc) / cyc;
  return ph > 0.955 ? Math.sin((ph - 0.955) / 0.045 * Math.PI) : 0;
}
function breathe(t, seed) { return Math.sin(t * 1.7 + seed * 2.1) * 0.012; }
function shakeAt(t, start, dur = 0.5, amp = 0.09) {
  if (t < start || t > start + dur) return [0, 0];
  const u = (t - start) / dur;
  const d = (1 - u) * (1 - u);
  return [Math.sin(t * 61) * amp * d, Math.cos(t * 53) * amp * d];
}
// 10-env: night sky, clouds, searchlights, flak, far ground, dawn, map/calendar, lighting state.
const envR = rng(19440324);
const envTmpC1 = new THREE.Color();
const envTmpC2 = new THREE.Color();
const envTmpV = new THREE.Vector3();
function envFadeWin(t, a, b, f) { return win(t, a, a + f) * (1 - win(t, b - f, b)); }
function envSway(base, t, spd, ph, amp) { return base + Math.sin(t * spd + ph) * amp; }
function envFlick(t, seed, amt) { return 1 - amt + amt * (0.5 + 0.5 * Math.sin(t * 23.7 + seed) * Math.sin(t * 9.1 + seed * 2.3)); }
function envCircle(parent, r, x, y, z, mat, o = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, o.seg || 40), mat);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  if (o.sx !== undefined || o.sy !== undefined) m.scale.set(o.sx ?? 1, o.sy ?? 1, 1);
  m.castShadow = false;
  m.receiveShadow = !!o.recv;
  if (o.name) m.name = o.name;
  if (o.renderOrder !== undefined) m.renderOrder = o.renderOrder;
  parent.add(m);
  return m;
}
function envLine(parent, pts, color, opacity, o = {}) {
  const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, fog: false, depthWrite: false, blending: o.blending || THREE.NormalBlending });
  const ln = new THREE.Line(geo, mat);
  ln.renderOrder = o.renderOrder ?? 6;
  ln.frustumCulled = false;
  parent.add(ln);
  return ln;
}
function envTube(parent, pts, radius, mat, segN = 64) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, segN, radius, 7, false), mat);
  m.castShadow = false;
  m.receiveShadow = false;
  parent.add(m);
  return { mesh: m, curve };
}
function envGlow(parent, x, y, z, s, color, opacity, o = {}) {
  const m = sprite(parent, softDotTex(), x, y, z, s, s * (o.sy || 1), { color, opacity, blending: THREE.AdditiveBlending, renderOrder: o.renderOrder ?? 8 });
  return m;
}
function cGrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function cBlob(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, Math.max(2, r));
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}
function cEllipse(ctx, x, y, rx, ry, rot, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();
}
function cPoly(ctx, pts, fill, stroke, lw) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
}
function cSpeck(ctx, r, w, h, n, cols, a0, a1, s0, s1) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = rand(r, a0, a1);
    ctx.fillStyle = pick(r, cols);
    const s = rand(r, s0, s1);
    ctx.beginPath();
    ctx.arc(r() * w, r() * h, s, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function cStreaks(ctx, r, w, h, n, cols, len0, len1, ang, spread, lw0, lw1, alpha) {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, a = ang + rand(r, -spread, spread), len = rand(r, len0, len1);
    ctx.globalAlpha = alpha * rand(r, 0.4, 1);
    ctx.strokeStyle = pick(r, cols);
    ctx.lineWidth = rand(r, lw0, lw1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function cWavyLine(ctx, r, x0, y0, x1, y1, wob, steps, stroke, lw, alpha) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const px = lerp(x0, x1, u) + (i < steps ? rand(r, -wob, wob) : 0);
    const py = lerp(y0, y1, u) + (i < steps ? rand(r, -wob, wob) : 0);
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}
function cRing(ctx, x, y, r, stroke, lw, alpha, a0 = 0, a1 = TAU) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a1);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
function paintNightSky(ctx, w, h) {
  const r = rng(101);
  ctx.fillStyle = cGrad(ctx, 0, 0, 0, h, [[0, '#04061a'], [0.34, '#0a1233'], [0.62, '#16245a'], [0.84, '#24356e'], [1, '#31457f']]);
  ctx.fillRect(0, 0, w, h);
  cBlob(ctx, w * 0.78, h * 0.16, w * 0.42, [[0, 'rgba(90,120,210,0.20)'], [1, 'rgba(90,120,210,0)']]);
  cBlob(ctx, w * 0.16, h * 0.30, w * 0.36, [[0, 'rgba(70,60,150,0.16)'], [1, 'rgba(70,60,150,0)']]);
  cBlob(ctx, w * 0.52, h * 0.96, w * 0.55, [[0, 'rgba(120,140,200,0.20)'], [1, 'rgba(120,140,200,0)']]);
  for (let i = 0; i < 150; i++) {
    const u = i / 149;
    const bx = lerp(-w * 0.08, w * 1.02, u);
    const by = lerp(h * 0.86, -h * 0.06, u) + Math.sin(u * 5.2) * h * 0.045;
    const off = (r() + r() - 1) * w * 0.085;
    const rad = rand(r, w * 0.035, w * 0.11) * (1 - Math.abs(u - 0.45) * 0.55);
    const warm = r() < 0.3;
    cBlob(ctx, bx - off * 0.55, by + off, rad, [[0, warm ? 'rgba(226,214,190,0.10)' : 'rgba(190,205,240,0.11)'], [0.6, 'rgba(150,170,225,0.045)'], [1, 'rgba(150,170,225,0)']]);
  }
  for (let i = 0; i < 46; i++) {
    const u = r();
    const bx = lerp(0, w, u) + rand(r, -30, 30);
    const by = lerp(h * 0.82, 0, u) + rand(r, -26, 26);
    cBlob(ctx, bx, by, rand(r, 18, 64), [[0, 'rgba(5,8,24,0.20)'], [1, 'rgba(5,8,24,0)']]);
  }
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = Math.pow(r(), 0.82) * h;
    const s = r() < 0.92 ? rand(r, 0.5, 1.4) : rand(r, 1.5, 2.6);
    ctx.globalAlpha = rand(r, 0.25, 1) * (1 - y / h * 0.45);
    ctx.fillStyle = pick(r, ['#ffffff', '#dbe7ff', '#fff3d6', '#bcd2ff', '#ffe9c4']);
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 90; i++) {
    const x = r() * w, y = r() * h * 0.78, s = rand(r, 5, 15);
    ctx.strokeStyle = 'rgba(230,240,255,0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
    ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
    ctx.stroke();
    cBlob(ctx, x, y, s * 0.8, [[0, 'rgba(255,255,255,0.5)'], [1, 'rgba(255,255,255,0)']]);
  }
  for (let i = 0; i < 26; i++) {
    const y = h * rand(r, 0.72, 0.99);
    ctx.globalAlpha = rand(r, 0.04, 0.12);
    ctx.fillStyle = '#8fa8dc';
    ctx.fillRect(0, y, w, rand(r, 3, 14));
  }
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(w / 2, h / 2, w * 0.34, w / 2, h / 2, w * 0.78);
  vg.addColorStop(0, 'rgba(0,0,10,0)');
  vg.addColorStop(1, 'rgba(0,0,12,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}
function paintCloudPuff(ctx, w, h) {
  const r = rng(202);
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, d = Math.pow(r(), 0.6);
    const x = w / 2 + Math.cos(a) * d * w * 0.34;
    const y = h * 0.56 + Math.sin(a) * d * h * 0.26;
    const rad = rand(r, w * 0.08, w * 0.24) * (1 - d * 0.35);
    const shade = y > h * 0.62 ? 'rgba(52,66,110,0.16)' : 'rgba(120,140,195,0.15)';
    cBlob(ctx, x, y, rad, [[0, shade], [0.65, 'rgba(90,108,160,0.07)'], [1, 'rgba(90,108,160,0)']]);
  }
  for (let i = 0; i < 52; i++) {
    const x = w / 2 + (r() + r() - 1) * w * 0.32;
    const y = h * 0.44 + (r() + r() - 1) * h * 0.20;
    const rad = rand(r, w * 0.05, w * 0.16);
    cBlob(ctx, x, y, rad, [[0, 'rgba(215,226,250,0.20)'], [0.55, 'rgba(170,188,230,0.09)'], [1, 'rgba(170,188,230,0)']]);
  }
  for (let i = 0; i < 30; i++) {
    const x = w / 2 + (r() + r() - 1) * w * 0.26;
    const y = h * 0.36 + (r() + r() - 1) * h * 0.13;
    cBlob(ctx, x, y, rand(r, 12, 44), [[0, 'rgba(245,249,255,0.26)'], [1, 'rgba(245,249,255,0)']]);
  }
  for (let i = 0; i < 34; i++) {
    const y = h * rand(r, 0.66, 0.86);
    const x = w / 2 + (r() + r() - 1) * w * 0.30;
    cEllipse(ctx, x, y, rand(r, 30, 110), rand(r, 5, 13), rand(r, -0.06, 0.06), 'rgba(38,50,92,0.13)');
  }
  cStreaks(ctx, r, w, h, 60, ['#c9d7f5', '#93a9d8', '#e8efff'], 24, 110, 0, 0.16, 1, 3, 0.10);
  for (let i = 0; i < 18; i++) {
    const x = rand(r, w * 0.08, w * 0.92);
    const y = rand(r, h * 0.30, h * 0.72);
    cEllipse(ctx, x, y, rand(r, 18, 58), rand(r, 4, 9), rand(r, -0.2, 0.2), 'rgba(240,246,255,0.10)');
  }
  const fade = ctx.createRadialGradient(w / 2, h / 2, w * 0.20, w / 2, h / 2, w * 0.52);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}
function paintMoon(ctx, w, h) {
  const r = rng(303);
  ctx.fillStyle = cGrad(ctx, 0, 0, w, h, [[0, '#f4f6fb'], [0.45, '#d9deea'], [0.78, '#b7bfd2'], [1, '#98a2ba']]);
  ctx.fillRect(0, 0, w, h);
  const maria = [[0.34, 0.30, 0.17], [0.55, 0.24, 0.13], [0.68, 0.42, 0.15], [0.42, 0.52, 0.19], [0.62, 0.66, 0.12], [0.30, 0.70, 0.10], [0.78, 0.62, 0.08], [0.24, 0.46, 0.09]];
  for (const [mx, my, mr] of maria) {
    for (let i = 0; i < 16; i++) {
      const x = (mx + rand(r, -mr, mr) * 0.8) * w;
      const y = (my + rand(r, -mr, mr) * 0.8) * h;
      cBlob(ctx, x, y, rand(r, mr * w * 0.3, mr * w * 0.75), [[0, 'rgba(105,116,140,0.34)'], [1, 'rgba(105,116,140,0)']]);
    }
  }
  cSpeck(ctx, r, w, h, 1500, ['#ffffff', '#c3cadc', '#8f99b2', '#e6eaf4'], 0.08, 0.4, 0.6, 2.4);
  for (let i = 0; i < 130; i++) {
    const x = r() * w, y = r() * h, rad = rand(r, 3, i < 14 ? 34 : 15);
    cBlob(ctx, x, y, rad, [[0, 'rgba(120,130,155,0.30)'], [0.75, 'rgba(150,160,185,0.12)'], [1, 'rgba(150,160,185,0)']]);
    cRing(ctx, x, y, rad * 0.82, '#f8faff', Math.max(1, rad * 0.10), 0.5, Math.PI * 0.75, Math.PI * 1.85);
    cRing(ctx, x, y, rad * 0.82, '#6d7794', Math.max(1, rad * 0.10), 0.55, Math.PI * 1.85, Math.PI * 2.7);
    if (rad > 16) cBlob(ctx, x, y, rad * 0.22, [[0, 'rgba(240,244,252,0.65)'], [1, 'rgba(240,244,252,0)']]);
  }
  for (let i = 0; i < 22; i++) {
    const x = r() * w, y = r() * h;
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * TAU + r() * 0.4;
      cWavyLine(ctx, r, x, y, x + Math.cos(a) * rand(r, 30, 95), y + Math.sin(a) * rand(r, 30, 95), 4, 5, '#eef2fb', 1.4, 0.16);
    }
  }
  const term = ctx.createLinearGradient(w * 0.55, 0, w, 0);
  term.addColorStop(0, 'rgba(20,26,52,0)');
  term.addColorStop(0.72, 'rgba(20,26,52,0.18)');
  term.addColorStop(1, 'rgba(14,18,42,0.52)');
  ctx.fillStyle = term;
  ctx.fillRect(0, 0, w, h);
  const rim = ctx.createRadialGradient(w / 2, h / 2, w * 0.40, w / 2, h / 2, w * 0.52);
  rim.addColorStop(0, 'rgba(10,14,34,0)');
  rim.addColorStop(0.88, 'rgba(10,14,34,0.10)');
  rim.addColorStop(1, 'rgba(8,10,30,0.55)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, w, h);
  cBlob(ctx, w * 0.30, h * 0.24, w * 0.34, [[0, 'rgba(255,255,255,0.28)'], [1, 'rgba(255,255,255,0)']]);
}
function paintGroundPatchwork(ctx, w, h) {
  const r = rng(404);
  ctx.fillStyle = '#101a2c';
  ctx.fillRect(0, 0, w, h);
  const fieldCols = ['#1d2c33', '#24382e', '#2c3a2a', '#1a2a3d', '#33351f', '#26331f', '#1f3040', '#2e2f26', '#223528', '#18263a'];
  const cols = 11, rows = 11;
  const gx = [], gy = [];
  for (let i = 0; i <= cols; i++) gx.push(i / cols * w + (i > 0 && i < cols ? rand(r, -26, 26) : 0));
  for (let i = 0; i <= rows; i++) gy.push(i / rows * h + (i > 0 && i < rows ? rand(r, -26, 26) : 0));
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x0 = gx[i], x1 = gx[i + 1], y0 = gy[j], y1 = gy[j + 1];
      const jx = () => rand(r, -7, 7), jy = () => rand(r, -7, 7);
      cPoly(ctx, [[x0 + jx(), y0 + jy()], [x1 + jx(), y0 + jy()], [x1 + jx(), y1 + jy()], [x0 + jx(), y1 + jy()]], pick(r, fieldCols), 'rgba(6,10,18,0.85)', 3);
      if (r() < 0.55) {
        ctx.globalAlpha = rand(r, 0.10, 0.24);
        ctx.strokeStyle = pick(r, ['#4d6a58', '#5d7350', '#3d5a70', '#6a6a44']);
        ctx.lineWidth = 2;
        const horiz = r() < 0.5, lines = 4 + Math.floor(r() * 6);
        for (let k = 1; k < lines; k++) {
          ctx.beginPath();
          if (horiz) { const yy = lerp(y0, y1, k / lines); ctx.moveTo(x0 + 4, yy); ctx.lineTo(x1 - 4, yy + rand(r, -5, 5)); }
          else { const xx = lerp(x0, x1, k / lines); ctx.moveTo(xx, y0 + 4); ctx.lineTo(xx + rand(r, -5, 5), y1 - 4); }
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (r() < 0.20) cSpeck(ctx, r, w, h, 0, ['#fff'], 0, 0, 1, 1);
    }
  }
  for (let i = 0; i < 30; i++) {
    const x = r() * w, y = r() * h;
    for (let k = 0; k < 22; k++) cBlob(ctx, x + rand(r, -52, 52), y + rand(r, -36, 36), rand(r, 12, 34), [[0, 'rgba(16,42,34,0.55)'], [1, 'rgba(16,42,34,0)']]);
  }
  ctx.lineCap = 'round';
  const riverPts = [];
  for (let i = 0; i <= 24; i++) riverPts.push([i / 24 * w, h * 0.62 + Math.sin(i * 0.85) * h * 0.075 + Math.sin(i * 0.31) * h * 0.05]);
  for (const [lw, col, al] of [[26, 'rgba(24,52,86,0.9)', 1], [17, 'rgba(38,80,128,0.95)', 1], [6, 'rgba(150,195,240,0.55)', 1], [2.5, 'rgba(230,244,255,0.8)', 0.8]]) {
    ctx.globalAlpha = al;
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(riverPts[0][0], riverPts[0][1]);
    for (let i = 1; i < riverPts.length - 1; i++) ctx.quadraticCurveTo(riverPts[i][0], riverPts[i][1], (riverPts[i][0] + riverPts[i + 1][0]) / 2, (riverPts[i][1] + riverPts[i + 1][1]) / 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const roads = [[0, 0.22, 1, 0.36], [0.14, 1, 0.44, 0], [0, 0.82, 1, 0.70], [0.72, 1, 0.86, 0], [0.30, 0, 0.58, 1]];
  for (const [ax, ay, bx, by] of roads) {
    cWavyLine(ctx, r, ax * w, ay * h, bx * w, by * h, 16, 18, 'rgba(8,10,16,0.9)', 9, 1);
    cWavyLine(ctx, r, ax * w, ay * h, bx * w, by * h, 16, 18, 'rgba(150,150,140,0.42)', 4, 1);
    cWavyLine(ctx, r, ax * w, ay * h, bx * w, by * h, 16, 18, 'rgba(230,225,200,0.30)', 1.4, 1);
  }
  ctx.setLineDash([16, 12]);
  cWavyLine(ctx, r, w * 0.02, h * 0.48, w * 0.98, h * 0.30, 12, 20, 'rgba(190,195,205,0.5)', 3, 1);
  ctx.setLineDash([]);
  const villages = [[0.22, 0.30], [0.48, 0.18], [0.70, 0.44], [0.36, 0.72], [0.82, 0.78], [0.58, 0.88], [0.12, 0.62]];
  for (const [vx, vy] of villages) {
    cBlob(ctx, vx * w, vy * h, 74, [[0, 'rgba(255,190,110,0.20)'], [1, 'rgba(255,190,110,0)']]);
    for (let i = 0; i < 90; i++) {
      const x = vx * w + (r() + r() - 1) * 62, y = vy * h + (r() + r() - 1) * 44;
      ctx.globalAlpha = rand(r, 0.35, 1);
      ctx.fillStyle = pick(r, ['#ffd9a0', '#ffb46a', '#fff3d0', '#ff9a4d']);
      ctx.fillRect(x, y, rand(r, 1.6, 3.6), rand(r, 1.6, 3.2));
    }
    ctx.globalAlpha = 1;
  }
  cSpeck(ctx, r, w, h, 700, ['#ffd9a0', '#cfe0ff', '#ffffff'], 0.12, 0.7, 0.7, 1.9);
  for (let i = 0; i < 40; i++) cBlob(ctx, r() * w, r() * h, rand(r, 40, 130), [[0, 'rgba(160,185,230,0.06)'], [1, 'rgba(160,185,230,0)']]);
  const vg2 = ctx.createRadialGradient(w / 2, h / 2, w * 0.30, w / 2, h / 2, w * 0.72);
  vg2.addColorStop(0, 'rgba(4,6,16,0)');
  vg2.addColorStop(1, 'rgba(4,6,16,0.55)');
  ctx.fillStyle = vg2;
  ctx.fillRect(0, 0, w, h);
}
function paintSnow(ctx, w, h) {
  const r = rng(505);
  ctx.fillStyle = cGrad(ctx, 0, 0, 0, h, [[0, '#eef4fd'], [0.5, '#dde9f8'], [1, '#c3d5ef']]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 64; i++) {
    const x = r() * w, y = r() * h;
    cEllipse(ctx, x, y + 8, rand(r, 40, 130), rand(r, 8, 24), rand(r, -0.25, 0.25), 'rgba(140,168,214,0.20)');
    cEllipse(ctx, x, y, rand(r, 36, 118), rand(r, 7, 20), rand(r, -0.25, 0.25), 'rgba(255,255,255,0.42)');
  }
  for (let i = 0; i < 36; i++) cWavyLine(ctx, r, r() * w, r() * h, r() * w, r() * h, 9, 7, '#a9c2e4', rand(r, 1.5, 4), 0.28);
  cSpeck(ctx, r, w, h, 2400, ['#ffffff', '#f4f9ff', '#dbe9fb'], 0.35, 1, 0.6, 2.0);
  cSpeck(ctx, r, w, h, 500, ['#9db9dd', '#b7cdea'], 0.15, 0.45, 0.8, 2.6);
  for (let i = 0; i < 120; i++) {
    const x = r() * w, y = r() * h, a = r() * TAU;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(a) * 5, y - Math.sin(a) * 5);
    ctx.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
    ctx.stroke();
  }
  cStreaks(ctx, r, w, h, 90, ['#5a4630', '#2e4a3a', '#7a5c38'], 5, 16, 0.6, 1.4, 1, 2.2, 0.5);
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h;
    cEllipse(ctx, x, y, rand(r, 9, 17), rand(r, 5, 9), rand(r, 0, 3), 'rgba(150,178,222,0.35)');
    cEllipse(ctx, x - 2, y - 3, rand(r, 7, 13), rand(r, 3, 6), rand(r, 0, 3), 'rgba(255,255,255,0.55)');
  }
  for (let i = 0; i < 20; i++) cBlob(ctx, r() * w, r() * h, rand(r, 30, 90), [[0, 'rgba(255,214,170,0.10)'], [1, 'rgba(255,214,170,0)']]);
}
function paintPineNeedle(ctx, w, h) {
  const r = rng(606);
  ctx.fillStyle = cGrad(ctx, 0, 0, 0, h, [[0, '#16382f'], [0.55, '#102a26'], [1, '#0a1e20']]);
  ctx.fillRect(0, 0, w, h);
  for (let c = 0; c < 42; c++) {
    const cx = r() * w, cy = r() * h, baseA = r() * TAU;
    cWavyLine(ctx, r, cx, cy, cx + Math.cos(baseA) * 58, cy + Math.sin(baseA) * 58, 5, 5, '#3d2c1c', 4, 0.9);
    for (let i = 0; i < 46; i++) {
      const u = r();
      const x = cx + Math.cos(baseA) * u * 58, y = cy + Math.sin(baseA) * u * 58;
      const a = baseA + rand(r, -1.15, 1.15), len = rand(r, 18, 44);
      ctx.globalAlpha = rand(r, 0.55, 1);
      ctx.strokeStyle = pick(r, ['#1f5a44', '#2a7050', '#173f34', '#35805c', '#0f2f2c', '#7fae8e']);
      ctx.lineWidth = rand(r, 1.2, 2.8);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.55 + 4, x + Math.cos(a) * len, y + Math.sin(a) * len + 9);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 15; i++) {
    const x = r() * w, y = r() * h, s = rand(r, 13, 24), rot = r() * TAU;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (let row = 0; row < 7; row++) {
      const yy = -s + row * s * 0.3, ww = s * (0.35 + row * 0.11);
      for (let k = -2; k <= 2; k++) cEllipse(ctx, k * ww * 0.36, yy, ww * 0.22, s * 0.17, k * 0.35, pick(r, ['#5c4026', '#73522f', '#46301e', '#86643a']));
    }
    ctx.restore();
  }
  cSpeck(ctx, r, w, h, 650, ['#eaf3ff', '#ffffff', '#bcd4f2'], 0.18, 0.75, 0.7, 2.4);
  for (let i = 0; i < 30; i++) cEllipse(ctx, r() * w, r() * h, rand(r, 16, 52), rand(r, 4, 10), rand(r, -0.5, 0.5), 'rgba(240,248,255,0.20)');
  cStreaks(ctx, r, w, h, 70, ['#0a1c1a', '#2c5c48'], 20, 80, 1.2, 0.8, 1, 3, 0.35);
}
function paintBark(ctx, w, h) {
  const r = rng(707);
  ctx.fillStyle = cGrad(ctx, 0, 0, w, 0, [[0, '#3d2a1a'], [0.5, '#543a24'], [1, '#33241a']]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) {
    const x = i / 33 * w + rand(r, -7, 7);
    const ww = rand(r, 9, 24);
    const tone = pick(r, ['#5f4228', '#4a3320', '#6b4c2e', '#3a2818', '#755636']);
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.moveTo(x - ww / 2, -10);
    for (let y = 0; y <= h; y += 42) ctx.lineTo(x - ww / 2 + Math.sin(y * 0.02 + i) * 7 + rand(r, -4, 4), y);
    for (let y = h; y >= 0; y -= 42) ctx.lineTo(x + ww / 2 + Math.sin(y * 0.02 + i + 2) * 7 + rand(r, -4, 4), y);
    ctx.closePath();
    ctx.fill();
    cWavyLine(ctx, r, x - ww / 2, 0, x - ww / 2 + rand(r, -10, 10), h, 6, 16, 'rgba(12,8,5,0.85)', rand(r, 3, 7), 0.9);
    cWavyLine(ctx, r, x + ww * 0.18, 0, x + ww * 0.18 + rand(r, -8, 8), h, 5, 16, 'rgba(214,178,132,0.28)', rand(r, 1.5, 3.5), 0.8);
  }
  for (let i = 0; i < 90; i++) {
    const x = r() * w, y = r() * h;
    cWavyLine(ctx, r, x, y, x + rand(r, -14, 14), y + rand(r, 26, 110), 4, 6, pick(r, ['rgba(10,6,4,0.8)', 'rgba(230,200,155,0.22)', 'rgba(90,60,36,0.8)']), rand(r, 1.5, 5), 0.85);
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * w, y = r() * h;
    for (let k = 5; k > 0; k--) cEllipse(ctx, x, y, k * rand(r, 3.4, 5), k * rand(r, 5, 7.5), 0.12, k % 2 ? '#2e1f13' : '#6a4a2c');
    cBlob(ctx, x, y, 7, [[0, 'rgba(16,10,6,0.9)'], [1, 'rgba(16,10,6,0)']]);
  }
  for (let i = 0; i < 44; i++) cBlob(ctx, r() * w, r() * h, rand(r, 10, 42), [[0, 'rgba(74,104,62,0.30)'], [1, 'rgba(74,104,62,0)']]);
  cSpeck(ctx, r, w, h, 900, ['#2a1c10', '#8a683f', '#c9a876', '#4c623e'], 0.15, 0.6, 0.7, 2.6);
  for (let i = 0; i < 26; i++) cEllipse(ctx, r() * w, rand(r, 0, h * 0.4), rand(r, 12, 40), rand(r, 3, 8), rand(r, -0.3, 0.3), 'rgba(238,246,255,0.22)');
}
function paintMetalPanel(ctx, w, h) {
  const r = rng(808);
  ctx.fillStyle = cGrad(ctx, 0, 0, w, h, [[0, '#79828f'], [0.42, '#5d6673'], [0.75, '#4c545f'], [1, '#3e454f']]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h;
    cBlob(ctx, x, y, rand(r, 30, 110), [[0, pick(r, ['rgba(52,60,50,0.20)', 'rgba(120,130,142,0.16)', 'rgba(30,34,40,0.22)'])], [1, 'rgba(30,34,40,0)']]);
  }
  const panelXs = [0, 0.24, 0.51, 0.76, 1], panelYs = [0, 0.33, 0.66, 1];
  for (const px of panelXs) {
    ctx.fillStyle = 'rgba(14,17,22,0.85)';
    ctx.fillRect(px * w - 2, 0, 4, h);
    ctx.fillStyle = 'rgba(220,228,238,0.20)';
    ctx.fillRect(px * w + 2, 0, 2, h);
  }
  for (const py of panelYs) {
    ctx.fillStyle = 'rgba(14,17,22,0.85)';
    ctx.fillRect(0, py * h - 2, w, 4);
    ctx.fillStyle = 'rgba(220,228,238,0.18)';
    ctx.fillRect(0, py * h + 2, w, 2);
  }
  function rivet(x, y, s) {
    cBlob(ctx, x + s * 0.35, y + s * 0.45, s * 1.25, [[0, 'rgba(10,12,16,0.55)'], [1, 'rgba(10,12,16,0)']]);
    const g = ctx.createRadialGradient(x - s * 0.35, y - s * 0.4, 0.5, x, y, s);
    g.addColorStop(0, '#e8eef6');
    g.addColorStop(0.55, '#9aa5b4');
    g.addColorStop(1, '#454e5a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.fill();
  }
  for (const px of panelXs.slice(1, -1)) for (let y = 16; y < h; y += 30) { rivet(px * w - 14, y, 4.2); rivet(px * w + 14, y + 15, 4.2); }
  for (const py of panelYs.slice(1, -1)) for (let x = 16; x < w; x += 30) { rivet(x, py * h - 14, 4.2); rivet(x + 15, py * h + 14, 4.2); }
  for (let x = 18; x < w; x += 34) { rivet(x, 16, 4.6); rivet(x, h - 16, 4.6); }
  for (let y = 18; y < h; y += 34) { rivet(16, y, 4.6); rivet(w - 16, y, 4.6); }
  cStreaks(ctx, r, w, h, 130, ['#c7d0dc', '#2c323b', '#8b96a5'], 12, 130, 0.12, 0.5, 0.7, 2.2, 0.30);
  for (let i = 0; i < 30; i++) cWavyLine(ctx, r, r() * w, r() * h, r() * w, r() * h, 3, 5, 'rgba(20,22,26,0.35)', rand(r, 2, 7), 0.5);
  for (let i = 0; i < 18; i++) cBlob(ctx, r() * w, r() * h, rand(r, 14, 58), [[0, 'rgba(24,20,16,0.34)'], [1, 'rgba(24,20,16,0)']]);
  ctx.font = '900 30px Arial, sans-serif';
  ctx.fillStyle = 'rgba(238,232,210,0.5)';
  ctx.fillText('NO STEP', w * 0.56, h * 0.24);
  ctx.font = '700 21px Arial, sans-serif';
  ctx.fillStyle = 'rgba(238,232,210,0.38)';
  ctx.fillText('RESCUE', w * 0.08, h * 0.56);
  ctx.fillText('OIL 100', w * 0.78, h * 0.86);
  cSpeck(ctx, r, w, h, 800, ['#39414c', '#aeb9c8', '#6d4a30'], 0.10, 0.5, 0.6, 2.4);
}
function paintCamo(ctx, w, h) {
  const r = rng(909);
  ctx.fillStyle = '#4c5537';
  ctx.fillRect(0, 0, w, h);
  const blobCols = ['#333b26', '#5c4a33', '#26301f', '#66704a', '#41351f', '#57603e'];
  for (let i = 0; i < 92; i++) {
    const cx = r() * w, cy = r() * h, rad = rand(r, 34, 118);
    const pts = [];
    const n = 9 + Math.floor(r() * 6);
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU;
      const d = rad * rand(r, 0.45, 1.15);
      pts.push([cx + Math.cos(a) * d * rand(r, 0.8, 1.5), cy + Math.sin(a) * d * 0.62]);
    }
    ctx.globalAlpha = rand(r, 0.75, 1);
    cPoly(ctx, pts, pick(r, blobCols), null, 0);
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 40; i++) cBlob(ctx, r() * w, r() * h, rand(r, 24, 80), [[0, 'rgba(20,24,16,0.20)'], [1, 'rgba(20,24,16,0)']]);
  cSpeck(ctx, r, w, h, 1600, ['#2c331f', '#77815a', '#6b583a', '#1e2618'], 0.12, 0.5, 0.7, 2.8);
  cStreaks(ctx, r, w, h, 80, ['#39412b', '#7d8763'], 20, 120, 0.3, 0.7, 1, 3, 0.22);
  ctx.strokeStyle = 'rgba(16,18,12,0.4)';
  ctx.lineWidth = 3;
  for (const px of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.moveTo(px * w, 0); ctx.lineTo(px * w, h); ctx.stroke(); }
  for (const py of [0.34, 0.67]) { ctx.beginPath(); ctx.moveTo(0, py * h); ctx.lineTo(w, py * h); ctx.stroke(); }
  for (let i = 0; i < 22; i++) cBlob(ctx, r() * w, r() * h, rand(r, 12, 46), [[0, 'rgba(18,16,12,0.30)'], [1, 'rgba(18,16,12,0)']]);
}
function paintPaperMap(ctx, w, h) {
  const r = rng(1111);
  ctx.fillStyle = cGrad(ctx, 0, 0, w, h, [[0, '#f2e7cb'], [0.55, '#e9dcbc'], [1, '#dcc9a2']]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 50; i++) cBlob(ctx, r() * w, r() * h, rand(r, 30, 120), [[0, 'rgba(180,150,95,0.13)'], [1, 'rgba(180,150,95,0)']]);
  cSpeck(ctx, r, w, h, 1100, ['#c9b183', '#a98f5f', '#fff8e2'], 0.10, 0.4, 0.6, 2.2);
  ctx.strokeStyle = 'rgba(120,105,70,0.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  const germany = [[0.40, 0.16], [0.47, 0.11], [0.55, 0.13], [0.63, 0.10], [0.72, 0.15], [0.80, 0.13], [0.86, 0.20], [0.84, 0.30], [0.88, 0.40], [0.82, 0.50], [0.84, 0.62], [0.77, 0.72], [0.70, 0.68], [0.66, 0.78], [0.58, 0.84], [0.52, 0.76], [0.46, 0.82], [0.40, 0.72], [0.34, 0.74], [0.31, 0.62], [0.35, 0.52], [0.30, 0.42], [0.34, 0.32], [0.32, 0.22]];
  const gPts = germany.map(([x, y]) => [x * w, y * h]);
  cPoly(ctx, gPts, 'rgba(196,178,128,0.55)', '#6d5a34', 5);
  cPoly(ctx, gPts.map(([x, y]) => [x + 7, y + 7]), null, 'rgba(109,90,52,0.30)', 2);
  ctx.fillStyle = 'rgba(120,160,190,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(w * 0.46, 0); ctx.lineTo(w * 0.40, h * 0.16); ctx.lineTo(w * 0.32, h * 0.22); ctx.lineTo(w * 0.20, h * 0.14); ctx.lineTo(0, h * 0.20);
  ctx.closePath(); ctx.fill();
  ctx.font = 'italic 700 30px Georgia, serif';
  ctx.fillStyle = 'rgba(70,100,140,0.75)';
  ctx.fillText('North Sea', w * 0.06, h * 0.11);
  ctx.fillText('Baltic Sea', w * 0.72, h * 0.07);
  ctx.font = '900 54px Georgia, serif';
  ctx.fillStyle = 'rgba(84,66,36,0.88)';
  ctx.fillText('GERMANY', w * 0.44, h * 0.47);
  ctx.font = '700 24px Georgia, serif';
  ctx.fillStyle = 'rgba(96,80,50,0.7)';
  ctx.fillText('ENGLAND', w * 0.035, h * 0.40);
  ctx.fillText('FRANCE', w * 0.10, h * 0.86);
  ctx.fillText('POLAND', w * 0.88, h * 0.52);
  ctx.fillText('DENMARK', w * 0.42, h * 0.06);
  const rivers = [[[0.36, 0.30], [0.40, 0.48], [0.37, 0.68], [0.42, 0.86]], [[0.58, 0.16], [0.56, 0.38], [0.60, 0.58], [0.55, 0.80]], [[0.80, 0.20], [0.76, 0.42], [0.80, 0.64], [0.74, 0.82]], [[0.44, 0.74], [0.60, 0.70], [0.76, 0.74]]];
  for (const river of rivers) {
    ctx.strokeStyle = 'rgba(80,125,175,0.8)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(river[0][0] * w, river[0][1] * h);
    for (let i = 1; i < river.length; i++) ctx.lineTo(river[i][0] * w, river[i][1] * h);
    ctx.stroke();
  }
  const cities = [['Berlin', 0.735, 0.30, 1], ['Hamburg', 0.52, 0.20, 0], ['Hanover', 0.50, 0.34, 0], ['Cologne', 0.36, 0.46, 0], ['Frankfurt', 0.42, 0.60, 0], ['Leipzig', 0.66, 0.44, 0], ['Dresden', 0.76, 0.50, 0], ['Munich', 0.58, 0.76, 0], ['Nuremberg', 0.56, 0.62, 0], ['Stuttgart', 0.44, 0.72, 0], ['Bremen', 0.46, 0.24, 0], ['Kassel', 0.48, 0.46, 0]];
  for (const [name, cx, cy, major] of cities) {
    ctx.fillStyle = major ? '#a83226' : '#4a3c22';
    ctx.beginPath();
    ctx.arc(cx * w, cy * h, major ? 11 : 7, 0, TAU);
    ctx.fill();
    cRing(ctx, cx * w, cy * h, major ? 17 : 12, major ? '#a83226' : 'rgba(74,60,34,0.7)', 2.5, 0.9);
    ctx.font = (major ? '900 34px' : '700 25px') + ' Georgia, serif';
    ctx.fillStyle = '#3f331e';
    ctx.fillText(name, cx * w + 16, cy * h + 8);
  }
  ctx.strokeStyle = 'rgba(168,50,38,0.92)';
  ctx.lineWidth = 6;
  ctx.setLineDash([18, 13]);
  ctx.beginPath();
  ctx.moveTo(w * 0.10, h * 0.36);
  ctx.quadraticCurveTo(w * 0.34, h * 0.20, w * 0.52, h * 0.26);
  ctx.quadraticCurveTo(w * 0.64, h * 0.30, w * 0.735, h * 0.30);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(46,74,115,0.85)';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 11]);
  ctx.beginPath();
  ctx.moveTo(w * 0.735, h * 0.335);
  ctx.quadraticCurveTo(w * 0.56, h * 0.46, w * 0.40, h * 0.50);
  ctx.quadraticCurveTo(w * 0.24, h * 0.52, w * 0.10, h * 0.44);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 0; i < 8; i++) cRing(ctx, w * 0.735, h * 0.30, 26 + i * 17, '#a83226', 2, 0.30 - i * 0.03);
  ctx.save();
  ctx.translate(w * 0.905, h * 0.84);
  for (let k = 0; k < 8; k++) {
    ctx.rotate(TAU / 8);
    cPoly(ctx, [[0, -52], [9, 0], [0, 14], [-9, 0]], k % 2 ? '#8a744a' : '#57462a', null, 0);
  }
  ctx.restore();
  ctx.font = '900 30px Georgia, serif';
  ctx.fillStyle = '#57462a';
  ctx.fillText('N', w * 0.895, h * 0.745);
  ctx.strokeStyle = '#57462a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(w * 0.06, h * 0.93); ctx.lineTo(w * 0.30, h * 0.93); ctx.stroke();
  for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(w * (0.06 + i * 0.06), h * 0.915); ctx.lineTo(w * (0.06 + i * 0.06), h * 0.945); ctx.stroke(); }
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('0        100        200 km', w * 0.055, h * 0.975);
  ctx.strokeStyle = 'rgba(87,70,42,0.85)';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.lineWidth = 2.5;
  ctx.strokeRect(26, 26, w - 52, h - 52);
}
function paintBrick(ctx, w, h) {
  const r = rng(1212);
  ctx.fillStyle = '#9a8d7c';
  ctx.fillRect(0, 0, w, h);
  cSpeck(ctx, r, w, h, 1400, ['#7d7160', '#b3a58f', '#665c4e'], 0.2, 0.7, 0.7, 2.6);
  const bh = h / 12, bw = w / 4.2;
  const brickCols = ['#8a4f3a', '#7d4634', '#96563f', '#71402f', '#a05f45', '#83503c', '#6b3a2c'];
  for (let row = 0; row < 12; row++) {
    const off = row % 2 ? -bw / 2 : 0;
    for (let col = -1; col < 6; col++) {
      const x = off + col * bw + rand(r, -2, 2), y = row * bh + rand(r, -1.5, 1.5);
      ctx.fillStyle = pick(r, brickCols);
      ctx.fillRect(x + 4, y + 4, bw - 8, bh - 8);
      ctx.fillStyle = 'rgba(255,220,190,0.16)';
      ctx.fillRect(x + 4, y + 4, bw - 8, 5);
      ctx.fillStyle = 'rgba(30,16,10,0.30)';
      ctx.fillRect(x + 4, y + bh - 11, bw - 8, 7);
      for (let s = 0; s < 26; s++) {
        ctx.globalAlpha = rand(r, 0.12, 0.5);
        ctx.fillStyle = pick(r, ['#5c3325', '#b57a5c', '#3f241a', '#c99a7a']);
        ctx.fillRect(x + 8 + r() * (bw - 18), y + 7 + r() * (bh - 15), rand(r, 1.5, 5), rand(r, 1, 3));
      }
      ctx.globalAlpha = 1;
      if (r() < 0.16) cWavyLine(ctx, r, x + r() * bw, y + 5, x + r() * bw, y + bh - 6, 3, 4, 'rgba(35,20,14,0.65)', 1.8, 0.8);
      if (r() < 0.10) cBlob(ctx, x + bw / 2, y + bh / 2, rand(r, 16, 42), [[0, 'rgba(22,18,16,0.42)'], [1, 'rgba(22,18,16,0)']]);
    }
  }
  for (let i = 0; i < 26; i++) cBlob(ctx, r() * w, r() * h, rand(r, 24, 84), [[0, 'rgba(40,34,28,0.20)'], [1, 'rgba(40,34,28,0)']]);
  for (let i = 0; i < 18; i++) cBlob(ctx, r() * w, h * rand(r, 0.72, 1), rand(r, 18, 56), [[0, 'rgba(70,96,62,0.26)'], [1, 'rgba(70,96,62,0)']]);
  const soot = ctx.createLinearGradient(0, 0, 0, h);
  soot.addColorStop(0, 'rgba(18,16,18,0.34)');
  soot.addColorStop(0.4, 'rgba(18,16,18,0)');
  soot.addColorStop(1, 'rgba(18,16,18,0.26)');
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, w, h);
}
function paintWoodPlanks(ctx, w, h) {
  const r = rng(1313);
  ctx.fillStyle = '#6d4c2e';
  ctx.fillRect(0, 0, w, h);
  const planks = 6, pw = w / planks;
  const tones = ['#7a5636', '#6b4a2c', '#86603c', '#5f4026', '#7d5a38', '#714f30'];
  for (let p = 0; p < planks; p++) {
    const x = p * pw;
    ctx.fillStyle = tones[p % tones.length];
    ctx.fillRect(x, 0, pw, h);
    ctx.fillStyle = cGrad(ctx, x, 0, x + pw, 0, [[0, 'rgba(24,14,6,0.42)'], [0.16, 'rgba(24,14,6,0)'], [0.82, 'rgba(255,226,180,0.10)'], [1, 'rgba(24,14,6,0.5)']]);
    ctx.fillRect(x, 0, pw, h);
    for (let i = 0; i < 30; i++) {
      const gx = x + rand(r, 5, pw - 5);
      cWavyLine(ctx, r, gx, -8, gx + rand(r, -9, 9), h + 8, 3.5, 14, pick(r, ['rgba(46,29,14,0.5)', 'rgba(214,172,120,0.30)', 'rgba(90,60,32,0.55)']), rand(r, 1, 3.2), 0.8);
    }
    for (let k = 0; k < 3; k++) {
      if (r() < 0.35) continue;
      const kx = x + rand(r, pw * 0.25, pw * 0.75), ky = r() * h;
      for (let ring = 5; ring > 0; ring--) cEllipse(ctx, kx, ky, ring * 3.2, ring * 5.2, 0.08, ring % 2 ? '#4a3018' : '#8a653c');
      cBlob(ctx, kx, ky, 6, [[0, 'rgba(24,14,6,0.95)'], [1, 'rgba(24,14,6,0)']]);
    }
    ctx.fillStyle = 'rgba(16,9,4,0.9)';
    ctx.fillRect(x - 2, 0, 4, h);
    for (const ny of [26, h - 26]) {
      for (const nx of [x + 14, x + pw - 14]) {
        const g = ctx.createRadialGradient(nx - 2, ny - 2, 0.5, nx, ny, 6);
        g.addColorStop(0, '#d8dde4'); g.addColorStop(0.6, '#7c848f'); g.addColorStop(1, '#33383f');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(nx, ny, 5.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(20,22,26,0.8)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(nx - 3.5, ny); ctx.lineTo(nx + 3.5, ny); ctx.stroke();
      }
    }
    if (r() < 0.7) cBlob(ctx, x + pw / 2, r() * h, rand(r, 24, 66), [[0, 'rgba(30,20,12,0.26)'], [1, 'rgba(30,20,12,0)']]);
  }
  cSpeck(ctx, r, w, h, 900, ['#3c2814', '#a87f52', '#5c3f22'], 0.12, 0.5, 0.7, 2.6);
  cStreaks(ctx, r, w, h, 60, ['#2e1e0e', '#c9a06c'], 16, 90, Math.PI / 2, 0.24, 0.8, 2.4, 0.28);
}
function paintCalendar(ctx, w, h) {
  const r = rng(1414);
  ctx.fillStyle = cGrad(ctx, 0, 0, 0, h, [[0, '#fbf6e8'], [0.6, '#f4ecd6'], [1, '#e8dcbe']]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) cBlob(ctx, r() * w, r() * h, rand(r, 22, 80), [[0, 'rgba(190,160,105,0.12)'], [1, 'rgba(190,160,105,0)']]);
  ctx.fillStyle = '#8e2f26';
  ctx.fillRect(0, 0, w, h * 0.165);
  ctx.fillStyle = 'rgba(255,230,200,0.18)';
  ctx.fillRect(0, h * 0.145, w, 7);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e2';
  ctx.font = '900 74px Georgia, serif';
  ctx.fillText('MARSO', w / 2, h * 0.088);
  ctx.font = '900 52px Georgia, serif';
  ctx.fillStyle = '#f4c95d';
  ctx.fillText('1 9 4 4', w / 2, h * 0.148);
  ctx.textAlign = 'left';
  const days = ['LUN', 'MAR', 'MIY', 'HUW', 'BIY', 'SAB', 'LIN'];
  const gx0 = w * 0.07, gy0 = h * 0.205, cw = w * 0.86 / 7, ch = h * 0.095;
  ctx.font = '900 27px Arial, sans-serif';
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i >= 5 ? '#a83226' : '#4a4234';
    ctx.textAlign = 'center';
    ctx.fillText(days[i], gx0 + cw * (i + 0.5), gy0 + 30);
  }
  ctx.strokeStyle = 'rgba(96,82,58,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(gx0, gy0 + 44); ctx.lineTo(gx0 + cw * 7, gy0 + 44); ctx.stroke();
  const firstCol = 2;
  let cell24 = null;
  for (let d = 1; d <= 31; d++) {
    const idx = firstCol + d - 1;
    const col = idx % 7, row = Math.floor(idx / 7);
    const cx = gx0 + col * cw, cy = gy0 + 52 + row * ch;
    ctx.strokeStyle = 'rgba(140,122,88,0.4)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx + 3, cy + 3, cw - 6, ch - 6);
    ctx.font = d === 24 ? '900 46px Arial, sans-serif' : '700 36px Arial, sans-serif';
    ctx.fillStyle = d === 24 ? '#a81f16' : (col >= 5 ? '#8e4a3a' : '#33302a');
    ctx.textAlign = 'center';
    ctx.fillText(String(d), cx + cw / 2, cy + ch * 0.68);
    if (d < 24) {
      ctx.strokeStyle = 'rgba(70,90,140,0.62)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 13, cy + 12); ctx.lineTo(cx + cw - 13, cy + ch - 12);
      ctx.moveTo(cx + cw - 13, cy + 12); ctx.lineTo(cx + 13, cy + ch - 12);
      ctx.stroke();
    }
    if (d === 24) cell24 = [cx + cw / 2, cy + ch / 2, cw, ch];
  }
  if (cell24) {
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = 'rgba(190,32,22,' + (0.92 - k * 0.2) + ')';
      ctx.lineWidth = 6 - k;
      ctx.beginPath();
      ctx.ellipse(cell24[0] + k * 2 - 2, cell24[1] + k - 1, cell24[2] * (0.52 + k * 0.045), cell24[3] * (0.50 + k * 0.05), -0.07, 0, TAU);
      ctx.stroke();
    }
    ctx.font = 'italic 900 30px Georgia, serif';
    ctx.fillStyle = '#a81f16';
    ctx.fillText('Berlin!', cell24[0] + 4, cell24[1] + cell24[3] * 0.92);
  }
  const noteY = gy0 + 52 + 5 * ch + 34;
  ctx.strokeStyle = 'rgba(120,104,72,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(w * 0.09, noteY + i * 40); ctx.lineTo(w * 0.91, noteY + i * 40); ctx.stroke(); }
  ctx.font = 'italic 700 31px Georgia, serif';
  ctx.fillStyle = 'rgba(52,64,110,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('Ika-24: lipad sa gabi.', w * 0.11, noteY - 10);
  ctx.fillText('Walang takot. Uuwi rin.', w * 0.11, noteY + 30);
  ctx.save();
  ctx.translate(w * 0.86, h * 0.925);
  ctx.rotate(-0.2);
  cBlob(ctx, 0, 0, 30, [[0, 'rgba(244,220,150,0.95)'], [1, 'rgba(244,220,150,0)']]);
  ctx.fillStyle = '#e9d194';
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f4ecd6';
  ctx.beginPath(); ctx.arc(8, -4, 15, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(87,70,42,0.8)';
  ctx.lineWidth = 7;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  for (let x = 34; x < w - 20; x += 44) {
    ctx.fillStyle = '#57462a';
    ctx.beginPath(); ctx.arc(x, 16, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fbf6e8';
    ctx.beginPath(); ctx.arc(x, 16, 3.6, 0, TAU); ctx.fill();
  }
  cSpeck(ctx, r, w, h, 420, ['#c9b183', '#a98f5f'], 0.08, 0.3, 0.6, 1.8);
}
function paintDawnSky(ctx, w, h) {
  const r = rng(1515);
  ctx.fillStyle = cGrad(ctx, 0, 0, 0, h, [[0, '#141c44'], [0.30, '#2c3568'], [0.52, '#5c4a78'], [0.68, '#a35f6e'], [0.82, '#e08a5c'], [0.93, '#f7bd7e'], [1, '#ffdca6']]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const x = r() * w, y = Math.pow(r(), 1.7) * h * 0.52;
    ctx.globalAlpha = rand(r, 0.15, 0.9) * (1 - y / (h * 0.55));
    ctx.fillStyle = pick(r, ['#ffffff', '#dbe7ff', '#fff3d6']);
    ctx.beginPath(); ctx.arc(x, y, rand(r, 0.6, 1.9), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  cBlob(ctx, w * 0.66, h * 0.90, w * 0.34, [[0, 'rgba(255,226,170,0.85)'], [0.35, 'rgba(255,180,110,0.42)'], [1, 'rgba(255,180,110,0)']]);
  cBlob(ctx, w * 0.66, h * 0.92, w * 0.13, [[0, 'rgba(255,248,220,0.95)'], [1, 'rgba(255,248,220,0)']]);
  for (let band = 0; band < 9; band++) {
    const by = h * (0.34 + band * 0.072) + rand(r, -8, 8);
    const lit = band / 8;
    for (let i = 0; i < 34; i++) {
      const x = r() * w;
      const y = by + (r() + r() - 1) * 13;
      cEllipse(ctx, x, y + 7, rand(r, 42, 130), rand(r, 6, 15), rand(r, -0.05, 0.05), 'rgba(38,36,74,' + (0.34 - lit * 0.14) + ')');
      cEllipse(ctx, x, y, rand(r, 38, 118), rand(r, 5, 13), rand(r, -0.05, 0.05), lit > 0.55 ? 'rgba(255,176,128,0.34)' : 'rgba(150,140,190,0.28)');
      cEllipse(ctx, x, y - 6, rand(r, 26, 80), rand(r, 3, 8), 0, 'rgba(255,224,190,' + (0.10 + lit * 0.26) + ')');
    }
  }
  const hillLayers = [[0.86, 'rgba(52,52,92,0.75)', 26], [0.905, 'rgba(38,44,74,0.88)', 34], [0.95, 'rgba(24,34,54,0.97)', 44]];
  for (const [baseY, col, amp] of hillLayers) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, baseY * h + Math.sin(x * 0.008 + baseY * 40) * amp * 0.5 + rand(r, -amp * 0.3, amp * 0.3));
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(24,26,48,0.8)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = rand(r, w * 0.08, w * 0.92), y = rand(r, h * 0.16, h * 0.46), s = rand(r, 7, 15);
    ctx.beginPath();
    ctx.moveTo(x - s, y + s * 0.4);
    ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.4, x, y);
    ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s, y + s * 0.4);
    ctx.stroke();
  }
  for (let i = 0; i < 20; i++) cBlob(ctx, r() * w, h * rand(r, 0.78, 1), rand(r, 40, 120), [[0, 'rgba(255,240,220,0.13)'], [1, 'rgba(255,240,220,0)']]);
}
function paintMist(ctx, w, h) {
  const r = rng(1616);
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const x = r() * w, y = h / 2 + (r() + r() - 1) * h * 0.30;
    cEllipse(ctx, x, y, rand(r, 46, 150), rand(r, 7, 24), rand(r, -0.04, 0.04), 'rgba(232,240,252,' + rand(r, 0.05, 0.16) + ')');
  }
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = h / 2 + (r() + r() - 1) * h * 0.22;
    cBlob(ctx, x, y, rand(r, 22, 70), [[0, 'rgba(246,250,255,0.14)'], [1, 'rgba(246,250,255,0)']]);
  }
  cStreaks(ctx, r, w, h, 70, ['#ffffff', '#dbe8fa', '#f4e8dc'], 60, 220, 0, 0.05, 1, 4, 0.10);
  const fadeX = ctx.createLinearGradient(0, 0, w, 0);
  fadeX.addColorStop(0, 'rgba(0,0,0,1)');
  fadeX.addColorStop(0.18, 'rgba(0,0,0,0)');
  fadeX.addColorStop(0.82, 'rgba(0,0,0,0)');
  fadeX.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = fadeX;
  ctx.fillRect(0, 0, w, h);
  const fadeY = ctx.createLinearGradient(0, 0, 0, h);
  fadeY.addColorStop(0, 'rgba(0,0,0,1)');
  fadeY.addColorStop(0.30, 'rgba(0,0,0,0)');
  fadeY.addColorStop(0.70, 'rgba(0,0,0,0)');
  fadeY.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = fadeY;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}
const TEX = {
  nightSky: canvasTex(1024, 1024, paintNightSky),
  cloudPuff: canvasTex(512, 384, paintCloudPuff),
  moon: canvasTex(512, 512, paintMoon),
  groundPatchwork: canvasTex(1024, 1024, paintGroundPatchwork),
  snow: canvasTex(512, 512, paintSnow, 6, 6),
  pineNeedle: canvasTex(512, 512, paintPineNeedle, 2, 2),
  bark: canvasTex(384, 640, paintBark, 2, 1),
  metalPanel: canvasTex(640, 640, paintMetalPanel),
  camo: canvasTex(640, 640, paintCamo, 2, 2),
  paperMap: canvasTex(1280, 800, paintPaperMap),
  brick: canvasTex(640, 640, paintBrick, 3, 2),
  woodPlanks: canvasTex(640, 640, paintWoodPlanks, 2, 2),
  calendar: canvasTex(640, 800, paintCalendar),
  dawnSky: canvasTex(1280, 800, paintDawnSky),
  mist: canvasTex(768, 256, paintMist),
};
for (const key of ['moon', 'paperMap', 'calendar', 'dawnSky', 'cloudPuff', 'mist', 'groundPatchwork']) {
  TEX[key].wrapS = THREE.ClampToEdgeWrapping;
  TEX[key].wrapT = THREE.ClampToEdgeWrapping;
}
const MATS = {
  nightSky: BASIC(0xffffff, { map: TEX.nightSky, fog: false, depthWrite: false }),
  nightSkySide: BASIC(0xbcccf2, { map: TEX.nightSky, fog: false, depthWrite: false }),
  cloudSolid: MAT(0x46598c, { map: TEX.cloudPuff, transparent: true, opacity: 0.92, roughness: 1, metalness: 0 }),
  cloudDark: MAT(0x2c3a66, { map: TEX.cloudPuff, transparent: true, opacity: 0.94, roughness: 1, metalness: 0 }),
  cloudLit: MAT(0x6d84b8, { map: TEX.cloudPuff, transparent: true, opacity: 0.9, roughness: 1, metalness: 0 }),
  cloudSprite: BASIC(0x93a9d8, { map: TEX.cloudPuff, transparent: true, opacity: 0.72, depthWrite: false }),
  cloudSea: BASIC(0x7e96c8, { map: TEX.cloudPuff, transparent: true, opacity: 0.66, depthWrite: false }),
  moon: BASIC(0xffffff, { map: TEX.moon, fog: false }),
  moonHalo: BASIC(0xdfeaff, { map: softDotTex(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  groundFar: BASIC(0xffffff, { map: TEX.groundPatchwork, fog: false }),
  snow: MAT(0xffffff, { map: TEX.snow, roughness: 0.96, metalness: 0 }),
  snowFlat: MAT(0xe6effc, { map: TEX.snow, roughness: 1, metalness: 0 }),
  pineNeedle: MAT(0xffffff, { map: TEX.pineNeedle, roughness: 0.95, metalness: 0 }),
  pineDark: MAT(PAL.pineDark, { map: TEX.pineNeedle, roughness: 0.98, metalness: 0 }),
  bark: MAT(0xffffff, { map: TEX.bark, roughness: 0.98, metalness: 0 }),
  trunk: MAT(PAL.trunk, { map: TEX.bark, roughness: 0.98, metalness: 0 }),
  metalPanel: MAT(0xffffff, { map: TEX.metalPanel, roughness: 0.46, metalness: 0.58 }),
  metalDark: MAT(PAL.metalDark, { map: TEX.metalPanel, roughness: 0.52, metalness: 0.62 }),
  camo: MAT(0xffffff, { map: TEX.camo, roughness: 0.78, metalness: 0.18 }),
  camoDark: MAT(0xb9bda8, { map: TEX.camo, roughness: 0.84, metalness: 0.12 }),
  paperMap: BASIC(0xffffff, { map: TEX.paperMap, fog: false }),
  calendar: BASIC(0xffffff, { map: TEX.calendar, fog: false }),
  paper: MAT(PAL.paper, { roughness: 0.94, metalness: 0 }),
  brick: MAT(0xffffff, { map: TEX.brick, roughness: 0.96, metalness: 0 }),
  brickDark: MAT(0xa89890, { map: TEX.brick, roughness: 0.98, metalness: 0 }),
  woodPlanks: MAT(0xffffff, { map: TEX.woodPlanks, roughness: 0.9, metalness: 0 }),
  woodDark: MAT(0x9a7c5c, { map: TEX.woodPlanks, roughness: 0.94, metalness: 0 }),
  dawnSky: BASIC(0xffffff, { map: TEX.dawnSky, fog: false, depthWrite: false }),
  mist: BASIC(0xeaf2fc, { map: TEX.mist, transparent: true, opacity: 0.5, depthWrite: false }),
  mistWarm: BASIC(0xf7e3cc, { map: TEX.mist, transparent: true, opacity: 0.42, depthWrite: false }),
  searchBeam: BASIC(0xcfe2ff, { transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
  searchCore: BASIC(0xf2f8ff, { transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }),
  flakFlash: BASIC(0xffc46a, { map: softDotTex(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  flakSmoke: BASIC(0x59606e, { map: smokeTex(), transparent: true, opacity: 0.55, depthWrite: false, fog: false }),
  tracerGlow: BASIC(0xffe2a8, { map: softDotTex(), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  riverGlint: BASIC(0xaed4ff, { transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  villageGlow: BASIC(0xffc98a, { map: softDotTex(), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  hillFar: MAT(0x2c3860, { roughness: 1, metalness: 0 }),
  hillNear: MAT(0x1e2c44, { roughness: 1, metalness: 0 }),
  routeRed: BASIC(0xc23a2a, { fog: false }),
  pinRed: MAT(0xb03a30, { roughness: 0.35, metalness: 0.1 }),
  pinBlue: MAT(0x2e4a73, { roughness: 0.35, metalness: 0.1 }),
  brass: MAT(PAL.brass, { roughness: 0.34, metalness: 0.75 }),
};
const BRIGHT_STARS = [
{ x: 30.54, y: 4.97, z: -35.35, s: 0.49, ph: 1.93, spd: 3.20, col: 0xbcd2ff },
{ x: -29.11, y: 19.26, z: -36.58, s: 0.52, ph: 3.08, spd: 3.71, col: 0xdbe7ff },
{ x: 11.05, y: 19.21, z: -37.79, s: 0.44, ph: 3.94, spd: 2.98, col: 0xffffff },
{ x: -13.37, y: 6.87, z: -36.32, s: 0.38, ph: 0.04, spd: 2.31, col: 0xdbe7ff },
{ x: -0.12, y: 17.20, z: -36.88, s: 0.86, ph: 3.11, spd: 2.59, col: 0xdbe7ff },
{ x: 0.79, y: 30.23, z: -39.98, s: 0.46, ph: 4.03, spd: 3.53, col: 0xffffff },
{ x: 9.85, y: 27.29, z: -37.27, s: 0.77, ph: 4.68, spd: 2.38, col: 0xbcd2ff },
{ x: 23.74, y: 9.11, z: -37.22, s: 0.76, ph: 3.76, spd: 2.87, col: 0xfff3d6 },
{ x: 11.06, y: -1.80, z: -34.36, s: 0.76, ph: 6.13, spd: 1.90, col: 0xffffff },
{ x: 7.96, y: 24.69, z: -39.29, s: 0.54, ph: 2.74, spd: 3.93, col: 0xffe9c4 },
{ x: 35.15, y: 22.12, z: -39.92, s: 0.59, ph: 2.91, spd: 3.05, col: 0xffe9c4 },
{ x: 28.02, y: 21.41, z: -37.16, s: 0.93, ph: 4.69, spd: 3.41, col: 0xffe9c4 },
{ x: 28.24, y: 0.64, z: -35.54, s: 1.08, ph: 3.01, spd: 2.21, col: 0xffffff },
{ x: 24.30, y: 12.94, z: -34.22, s: 0.74, ph: 3.30, spd: 4.10, col: 0xbcd2ff },
{ x: 12.20, y: 21.08, z: -38.44, s: 0.83, ph: 0.67, spd: 3.07, col: 0xbcd2ff },
{ x: 35.20, y: 28.91, z: -38.36, s: 0.53, ph: 4.30, spd: 2.86, col: 0xdbe7ff },
{ x: -37.46, y: 21.10, z: -37.97, s: 0.90, ph: 6.21, spd: 2.15, col: 0xdbe7ff },
{ x: 13.48, y: 15.15, z: -38.72, s: 1.05, ph: 1.88, spd: 3.00, col: 0xfff3d6 },
{ x: -21.47, y: 27.37, z: -38.47, s: 0.58, ph: 5.69, spd: 2.91, col: 0xffffff },
{ x: 16.49, y: 26.71, z: -37.55, s: 0.37, ph: 2.77, spd: 1.71, col: 0xffe9c4 },
{ x: -19.63, y: 25.23, z: -39.50, s: 0.59, ph: 4.34, spd: 4.01, col: 0xffe9c4 },
{ x: -28.72, y: 6.66, z: -34.78, s: 1.10, ph: 1.42, spd: 1.37, col: 0xfff3d6 },
{ x: -40.11, y: 30.90, z: -36.68, s: 1.03, ph: 4.14, spd: 2.94, col: 0xfff3d6 },
{ x: -31.78, y: 28.16, z: -39.82, s: 1.06, ph: 0.27, spd: 2.53, col: 0xfff3d6 },
{ x: 29.72, y: 3.59, z: -36.90, s: 0.92, ph: 0.36, spd: 4.14, col: 0xffffff },
{ x: -39.71, y: 14.38, z: -38.99, s: 0.78, ph: 4.23, spd: 2.77, col: 0xdbe7ff },
{ x: 7.43, y: 10.93, z: -36.97, s: 0.72, ph: 5.95, spd: 3.18, col: 0xdbe7ff },
{ x: 28.94, y: 2.71, z: -35.44, s: 0.83, ph: 1.75, spd: 1.35, col: 0xffffff },
{ x: -28.96, y: 16.33, z: -35.09, s: 0.71, ph: 5.65, spd: 2.91, col: 0xffe9c4 },
{ x: 25.78, y: 11.25, z: -36.44, s: 0.52, ph: 1.25, spd: 3.26, col: 0xdbe7ff },
{ x: 15.32, y: -1.08, z: -35.74, s: 0.70, ph: 6.09, spd: 3.78, col: 0xbcd2ff },
{ x: -39.26, y: 2.70, z: -36.85, s: 0.81, ph: 2.14, spd: 2.05, col: 0xfff3d6 },
{ x: 15.27, y: 18.08, z: -37.84, s: 0.46, ph: 2.00, spd: 3.02, col: 0xffe9c4 },
{ x: 8.78, y: 27.53, z: -39.85, s: 0.51, ph: 3.70, spd: 3.25, col: 0xdbe7ff },
{ x: 28.89, y: -2.07, z: -35.87, s: 1.15, ph: 3.45, spd: 2.96, col: 0xffe9c4 },
{ x: -10.84, y: 9.76, z: -37.10, s: 0.78, ph: 1.09, spd: 4.16, col: 0xffe9c4 },
{ x: 10.00, y: 20.98, z: -36.25, s: 0.86, ph: 2.81, spd: 3.68, col: 0xbcd2ff },
{ x: 11.73, y: 14.03, z: -39.86, s: 1.04, ph: 4.41, spd: 3.62, col: 0xffe9c4 },
{ x: -10.25, y: 0.33, z: -34.14, s: 1.08, ph: 4.28, spd: 2.72, col: 0xffe9c4 },
{ x: -26.05, y: 23.75, z: -35.20, s: 0.75, ph: 4.62, spd: 2.34, col: 0xfff3d6 },
{ x: -35.19, y: 30.70, z: -38.62, s: 0.44, ph: 2.99, spd: 2.57, col: 0xffe9c4 },
{ x: -28.27, y: 4.51, z: -35.26, s: 0.99, ph: 2.60, spd: 3.63, col: 0xffffff },
{ x: 25.60, y: 5.63, z: -38.45, s: 0.95, ph: 5.16, spd: 1.60, col: 0xdbe7ff },
{ x: 9.08, y: 17.46, z: -34.81, s: 0.46, ph: 0.46, spd: 1.22, col: 0xdbe7ff },
{ x: 30.76, y: 3.88, z: -39.52, s: 0.64, ph: 0.97, spd: 3.53, col: 0xbcd2ff },
{ x: 32.90, y: 1.90, z: -35.97, s: 0.45, ph: 1.14, spd: 1.52, col: 0xffffff },
{ x: 8.60, y: 8.83, z: -37.37, s: 0.37, ph: 0.68, spd: 3.06, col: 0xffe9c4 },
{ x: -2.47, y: 2.32, z: -39.68, s: 0.52, ph: 6.09, spd: 3.51, col: 0xbcd2ff },
{ x: 8.27, y: 14.75, z: -34.34, s: 0.91, ph: 4.98, spd: 3.42, col: 0xbcd2ff },
{ x: -28.46, y: 27.18, z: -36.74, s: 0.90, ph: 3.37, spd: 1.83, col: 0xdbe7ff },
{ x: -2.81, y: 14.23, z: -38.93, s: 0.41, ph: 4.26, spd: 3.10, col: 0xffe9c4 },
{ x: 36.81, y: 24.68, z: -37.82, s: 0.48, ph: 1.22, spd: 4.14, col: 0xfff3d6 },
{ x: 21.49, y: 0.10, z: -38.20, s: 1.04, ph: 2.53, spd: 2.69, col: 0xffe9c4 },
{ x: 32.20, y: 19.43, z: -39.42, s: 0.76, ph: 1.35, spd: 2.50, col: 0xffffff },
{ x: -21.81, y: -0.58, z: -35.29, s: 0.95, ph: 4.69, spd: 1.54, col: 0xfff3d6 },
{ x: -23.85, y: 1.56, z: -38.32, s: 0.89, ph: 0.87, spd: 2.01, col: 0xdbe7ff },
{ x: -38.66, y: 17.74, z: -39.43, s: 1.11, ph: 3.08, spd: 2.46, col: 0xfff3d6 },
{ x: 18.07, y: 17.69, z: -37.02, s: 1.11, ph: 4.36, spd: 2.64, col: 0xfff3d6 },
{ x: -30.01, y: 24.45, z: -34.84, s: 0.94, ph: 4.01, spd: 2.08, col: 0xfff3d6 },
{ x: -6.53, y: 0.72, z: -36.09, s: 1.02, ph: 2.36, spd: 1.21, col: 0xbcd2ff },
{ x: -23.43, y: 27.42, z: -34.49, s: 1.01, ph: 0.79, spd: 1.60, col: 0xffe9c4 },
{ x: 13.59, y: 22.86, z: -36.11, s: 1.13, ph: 0.33, spd: 3.46, col: 0xdbe7ff },
{ x: 10.64, y: 14.30, z: -38.13, s: 0.88, ph: 1.88, spd: 1.31, col: 0xfff3d6 },
{ x: 35.03, y: -2.10, z: -34.90, s: 0.46, ph: 0.86, spd: 2.95, col: 0xffe9c4 },
];
const MOON_CRATERS = [
{ x: -0.07, y: 2.73, r: 0.43, a: 0.28 },
{ x: -2.46, y: -0.33, r: 0.52, a: 0.39 },
{ x: -1.51, y: 0.80, r: 0.34, a: 0.29 },
{ x: -0.40, y: 2.39, r: 0.17, a: 0.49 },
{ x: 0.58, y: -0.02, r: 0.41, a: 0.48 },
{ x: 1.78, y: -0.55, r: 0.50, a: 0.44 },
{ x: -1.69, y: 1.15, r: 0.47, a: 0.51 },
{ x: 0.34, y: -1.00, r: 0.17, a: 0.34 },
{ x: 0.10, y: -2.35, r: 0.21, a: 0.26 },
{ x: -1.49, y: -1.98, r: 0.30, a: 0.38 },
{ x: 1.01, y: 1.61, r: 0.40, a: 0.47 },
{ x: -0.69, y: -0.89, r: 0.42, a: 0.35 },
{ x: -0.27, y: 1.36, r: 0.44, a: 0.32 },
{ x: -1.42, y: -1.22, r: 0.34, a: 0.48 },
{ x: -0.49, y: -1.28, r: 0.37, a: 0.35 },
{ x: 0.56, y: 0.42, r: 0.34, a: 0.55 },
{ x: -2.14, y: -0.30, r: 0.37, a: 0.40 },
{ x: 1.74, y: -0.59, r: 0.49, a: 0.34 },
{ x: 2.50, y: 0.66, r: 0.16, a: 0.36 },
{ x: 1.36, y: -1.19, r: 0.33, a: 0.27 },
{ x: 0.19, y: 1.06, r: 0.25, a: 0.60 },
{ x: -0.19, y: -0.35, r: 0.28, a: 0.60 },
{ x: 2.10, y: -0.51, r: 0.38, a: 0.42 },
{ x: 0.90, y: -2.30, r: 0.41, a: 0.33 },
{ x: 1.95, y: -0.17, r: 0.46, a: 0.42 },
{ x: -1.11, y: -0.27, r: 0.28, a: 0.41 },
{ x: -0.22, y: -0.78, r: 0.44, a: 0.29 },
{ x: 1.62, y: 1.38, r: 0.51, a: 0.54 },
];
const CLOUD_BANKS = [
{ x: 31.88, y: 18.40, z: -30.13, sx: 8.08, sy: 2.96, sz: 4.03, spd: 0.064, ph: 2.85, amp: 1.03, shade: 0, spr: 1 },
{ x: -33.48, y: 6.77, z: -24.63, sx: 5.86, sy: 2.42, sz: 3.12, spd: 0.111, ph: 1.42, amp: 0.86, shade: 1, spr: 0 },
{ x: -24.78, y: -1.02, z: -13.08, sx: 3.73, sy: 1.02, sz: 1.51, spd: 0.102, ph: 2.12, amp: 0.38, shade: 2, spr: 1 },
{ x: -45.68, y: 18.06, z: -35.74, sx: 6.42, sy: 2.12, sz: 2.66, spd: 0.180, ph: 0.87, amp: 0.91, shade: 0, spr: 0 },
{ x: 29.43, y: 10.48, z: -24.93, sx: 4.10, sy: 1.13, sz: 2.57, spd: 0.074, ph: 4.99, amp: 1.01, shade: 1, spr: 1 },
{ x: 13.73, y: 8.23, z: -10.83, sx: 2.61, sy: 0.71, sz: 1.14, spd: 0.108, ph: 3.18, amp: 0.86, shade: 2, spr: 0 },
{ x: -27.98, y: 24.56, z: -30.21, sx: 7.86, sy: 2.21, sz: 4.73, spd: 0.213, ph: 3.34, amp: 0.59, shade: 0, spr: 1 },
{ x: -1.22, y: 6.47, z: -21.33, sx: 5.16, sy: 1.93, sz: 2.98, spd: 0.077, ph: 4.30, amp: 1.05, shade: 1, spr: 0 },
{ x: -21.20, y: 12.12, z: -10.28, sx: 2.20, sy: 0.58, sz: 1.25, spd: 0.129, ph: 1.35, amp: 0.76, shade: 2, spr: 1 },
{ x: -17.52, y: 24.04, z: -32.61, sx: 7.14, sy: 2.80, sz: 4.34, spd: 0.167, ph: 4.11, amp: 0.81, shade: 0, spr: 0 },
{ x: 34.88, y: 16.83, z: -24.86, sx: 3.50, sy: 1.15, sz: 1.89, spd: 0.090, ph: 3.64, amp: 0.70, shade: 1, spr: 1 },
{ x: -28.04, y: 1.18, z: -13.24, sx: 3.09, sy: 1.18, sz: 1.96, spd: 0.140, ph: 0.32, amp: 0.71, shade: 2, spr: 0 },
{ x: -30.72, y: 14.22, z: -34.42, sx: 4.72, sy: 1.38, sz: 2.09, spd: 0.152, ph: 2.35, amp: 1.12, shade: 0, spr: 1 },
{ x: 14.14, y: 16.96, z: -21.81, sx: 3.50, sy: 1.03, sz: 2.13, spd: 0.066, ph: 3.70, amp: 0.75, shade: 1, spr: 0 },
{ x: -6.63, y: -0.18, z: -12.49, sx: 3.22, sy: 0.87, sz: 2.02, spd: 0.210, ph: 0.62, amp: 0.50, shade: 2, spr: 1 },
{ x: -1.55, y: 15.64, z: -28.55, sx: 7.67, sy: 2.00, sz: 4.95, spd: 0.200, ph: 0.24, amp: 0.56, shade: 0, spr: 0 },
{ x: -15.81, y: 10.81, z: -21.21, sx: 4.50, sy: 1.61, sz: 1.81, spd: 0.110, ph: 5.76, amp: 0.77, shade: 1, spr: 1 },
{ x: -3.05, y: -0.34, z: -8.05, sx: 3.50, sy: 1.00, sz: 1.51, spd: 0.115, ph: 6.22, amp: 0.44, shade: 2, spr: 0 },
{ x: -24.65, y: 14.45, z: -29.87, sx: 8.35, sy: 3.24, sz: 4.43, spd: 0.146, ph: 0.95, amp: 1.12, shade: 0, spr: 1 },
{ x: 23.74, y: 15.43, z: -23.03, sx: 3.32, sy: 1.22, sz: 1.70, spd: 0.197, ph: 2.67, amp: 1.03, shade: 1, spr: 0 },
{ x: -21.77, y: 12.58, z: -11.48, sx: 3.92, sy: 1.48, sz: 1.65, spd: 0.150, ph: 4.91, amp: 0.81, shade: 2, spr: 1 },
{ x: 20.35, y: 17.02, z: -33.63, sx: 7.96, sy: 3.01, sz: 3.93, spd: 0.093, ph: 2.62, amp: 0.48, shade: 0, spr: 0 },
{ x: 27.92, y: 14.57, z: -21.62, sx: 5.16, sy: 1.46, sz: 2.26, spd: 0.122, ph: 1.38, amp: 0.95, shade: 1, spr: 1 },
{ x: -20.67, y: 8.34, z: -9.96, sx: 2.87, sy: 0.75, sz: 1.25, spd: 0.186, ph: 4.65, amp: 0.84, shade: 2, spr: 0 },
{ x: -28.86, y: 23.86, z: -34.55, sx: 8.42, sy: 2.83, sz: 5.02, spd: 0.204, ph: 1.08, amp: 0.95, shade: 0, spr: 1 },
{ x: 3.65, y: 9.69, z: -18.94, sx: 5.24, sy: 1.58, sz: 2.82, spd: 0.191, ph: 3.11, amp: 0.91, shade: 1, spr: 0 },
{ x: 16.52, y: 3.53, z: -12.66, sx: 2.38, sy: 0.75, sz: 1.03, spd: 0.077, ph: 2.48, amp: 0.93, shade: 2, spr: 1 },
{ x: 12.91, y: 16.50, z: -33.38, sx: 4.84, sy: 1.35, sz: 2.28, spd: 0.143, ph: 5.10, amp: 0.75, shade: 0, spr: 0 },
{ x: -2.43, y: 7.00, z: -17.35, sx: 5.91, sy: 2.14, sz: 3.03, spd: 0.181, ph: 3.67, amp: 0.38, shade: 1, spr: 1 },
{ x: -4.81, y: -1.02, z: -8.96, sx: 2.95, sy: 1.14, sz: 1.87, spd: 0.054, ph: 4.66, amp: 1.05, shade: 2, spr: 0 },
{ x: -3.34, y: 16.07, z: -31.16, sx: 4.46, sy: 1.84, sz: 2.04, spd: 0.211, ph: 0.87, amp: 0.80, shade: 0, spr: 1 },
{ x: -12.29, y: 9.65, z: -23.25, sx: 3.22, sy: 1.17, sz: 1.34, spd: 0.214, ph: 0.03, amp: 0.38, shade: 1, spr: 0 },
{ x: -24.66, y: 10.82, z: -8.03, sx: 2.03, sy: 0.62, sz: 1.14, spd: 0.190, ph: 3.94, amp: 1.03, shade: 2, spr: 1 },
{ x: -36.36, y: 21.04, z: -32.26, sx: 6.45, sy: 1.69, sz: 3.84, spd: 0.117, ph: 2.70, amp: 0.37, shade: 0, spr: 0 },
{ x: 35.92, y: 5.53, z: -25.50, sx: 5.80, sy: 2.24, sz: 3.03, spd: 0.056, ph: 0.96, amp: 0.47, shade: 1, spr: 1 },
{ x: 33.29, y: 1.00, z: -14.36, sx: 2.69, sy: 0.84, sz: 1.18, spd: 0.094, ph: 5.41, amp: 0.69, shade: 2, spr: 0 },
{ x: 3.20, y: 20.38, z: -30.51, sx: 6.88, sy: 2.74, sz: 4.30, spd: 0.080, ph: 1.16, amp: 0.80, shade: 0, spr: 1 },
{ x: -0.39, y: 6.21, z: -19.74, sx: 4.64, sy: 1.38, sz: 2.15, spd: 0.186, ph: 1.36, amp: 0.88, shade: 1, spr: 0 },
{ x: -28.63, y: 1.94, z: -12.61, sx: 3.30, sy: 0.94, sz: 1.34, spd: 0.164, ph: 4.81, amp: 0.38, shade: 2, spr: 1 },
{ x: 31.77, y: 16.95, z: -30.86, sx: 8.36, sy: 2.63, sz: 3.85, spd: 0.117, ph: 5.42, amp: 0.38, shade: 0, spr: 0 },
{ x: -33.53, y: 14.45, z: -19.85, sx: 5.60, sy: 1.93, sz: 3.38, spd: 0.093, ph: 6.27, amp: 0.58, shade: 1, spr: 1 },
{ x: 1.89, y: 4.58, z: -14.04, sx: 3.04, sy: 1.01, sz: 1.95, spd: 0.149, ph: 2.21, amp: 1.13, shade: 2, spr: 0 },
{ x: -32.14, y: 23.57, z: -32.81, sx: 5.67, sy: 2.33, sz: 2.63, spd: 0.073, ph: 3.49, amp: 0.29, shade: 0, spr: 1 },
{ x: -14.97, y: 17.34, z: -22.95, sx: 3.97, sy: 1.38, sz: 2.21, spd: 0.075, ph: 5.74, amp: 0.55, shade: 1, spr: 0 },
{ x: 9.80, y: 9.68, z: -11.31, sx: 2.14, sy: 0.68, sz: 1.27, spd: 0.092, ph: 1.35, amp: 1.11, shade: 2, spr: 1 },
{ x: -1.42, y: 24.87, z: -31.31, sx: 4.79, sy: 1.71, sz: 3.01, spd: 0.189, ph: 0.57, amp: 0.55, shade: 0, spr: 0 },
{ x: 1.24, y: 10.85, z: -19.72, sx: 4.14, sy: 1.58, sz: 1.75, spd: 0.060, ph: 3.47, amp: 1.09, shade: 1, spr: 1 },
{ x: -18.68, y: 10.23, z: -10.90, sx: 2.99, sy: 0.90, sz: 1.28, spd: 0.133, ph: 1.89, amp: 0.73, shade: 2, spr: 0 },
{ x: 13.21, y: 21.97, z: -32.11, sx: 6.40, sy: 2.22, sz: 3.75, spd: 0.137, ph: 3.70, amp: 1.06, shade: 0, spr: 1 },
{ x: 25.31, y: 4.60, z: -22.32, sx: 5.45, sy: 2.05, sz: 2.24, spd: 0.167, ph: 0.38, amp: 0.40, shade: 1, spr: 0 },
{ x: -22.41, y: -0.15, z: -11.52, sx: 2.44, sy: 0.75, sz: 1.37, spd: 0.060, ph: 1.15, amp: 0.55, shade: 2, spr: 1 },
{ x: -42.83, y: 19.03, z: -28.50, sx: 5.63, sy: 2.36, sz: 2.90, spd: 0.211, ph: 2.88, amp: 0.63, shade: 0, spr: 0 },
{ x: -18.94, y: 9.82, z: -23.63, sx: 5.59, sy: 1.94, sz: 3.01, spd: 0.151, ph: 4.95, amp: 0.82, shade: 1, spr: 1 },
{ x: -25.58, y: -1.11, z: -14.18, sx: 2.01, sy: 0.54, sz: 0.89, spd: 0.111, ph: 2.51, amp: 0.93, shade: 2, spr: 0 },
{ x: 14.94, y: 22.85, z: -28.89, sx: 6.97, sy: 2.81, sz: 3.22, spd: 0.216, ph: 0.85, amp: 1.00, shade: 0, spr: 1 },
{ x: 31.92, y: 13.12, z: -19.49, sx: 5.98, sy: 1.56, sz: 3.20, spd: 0.102, ph: 0.39, amp: 0.99, shade: 1, spr: 0 },
{ x: -22.59, y: -1.06, z: -12.01, sx: 2.89, sy: 1.06, sz: 1.60, spd: 0.186, ph: 3.70, amp: 0.60, shade: 2, spr: 1 },
{ x: 40.18, y: 21.79, z: -32.04, sx: 6.79, sy: 2.33, sz: 4.13, spd: 0.076, ph: 0.11, amp: 0.97, shade: 0, spr: 0 },
{ x: -4.97, y: 12.57, z: -25.00, sx: 3.12, sy: 1.06, sz: 1.28, spd: 0.064, ph: 2.95, amp: 1.11, shade: 1, spr: 1 },
{ x: -18.42, y: 4.05, z: -12.96, sx: 3.55, sy: 1.41, sz: 1.92, spd: 0.090, ph: 1.89, amp: 0.80, shade: 2, spr: 0 },
{ x: -39.83, y: 17.64, z: -29.44, sx: 8.02, sy: 2.15, sz: 5.03, spd: 0.064, ph: 2.55, amp: 0.45, shade: 0, spr: 1 },
{ x: -12.81, y: 11.15, z: -21.44, sx: 3.67, sy: 1.35, sz: 1.70, spd: 0.107, ph: 1.58, amp: 0.95, shade: 1, spr: 0 },
{ x: -12.94, y: 5.38, z: -14.50, sx: 2.58, sy: 1.03, sz: 1.66, spd: 0.062, ph: 1.37, amp: 0.26, shade: 2, spr: 1 },
{ x: -21.47, y: 21.18, z: -35.88, sx: 6.63, sy: 1.91, sz: 3.39, spd: 0.114, ph: 4.07, amp: 0.81, shade: 0, spr: 0 },
{ x: 36.17, y: 4.67, z: -21.13, sx: 5.25, sy: 2.00, sz: 2.72, spd: 0.058, ph: 4.71, amp: 0.57, shade: 1, spr: 1 },
{ x: 20.31, y: 7.35, z: -13.03, sx: 2.38, sy: 0.64, sz: 1.22, spd: 0.060, ph: 1.73, amp: 0.81, shade: 2, spr: 0 },
{ x: -33.13, y: 21.70, z: -35.56, sx: 7.78, sy: 2.73, sz: 4.21, spd: 0.171, ph: 1.26, amp: 0.44, shade: 0, spr: 1 },
{ x: 24.03, y: 12.73, z: -23.59, sx: 5.60, sy: 1.94, sz: 3.24, spd: 0.060, ph: 2.31, amp: 0.38, shade: 1, spr: 0 },
{ x: -32.91, y: 9.87, z: -8.60, sx: 3.84, sy: 1.01, sz: 1.78, spd: 0.071, ph: 4.82, amp: 1.00, shade: 2, spr: 1 },
{ x: 3.42, y: 15.88, z: -34.81, sx: 8.03, sy: 3.25, sz: 3.85, spd: 0.112, ph: 3.46, amp: 0.53, shade: 0, spr: 0 },
{ x: 2.32, y: 5.57, z: -17.93, sx: 6.12, sy: 2.09, sz: 3.79, spd: 0.076, ph: 4.47, amp: 0.71, shade: 1, spr: 1 },
{ x: -10.28, y: 10.33, z: -11.94, sx: 3.15, sy: 1.32, sz: 1.70, spd: 0.113, ph: 3.78, amp: 0.69, shade: 2, spr: 0 },
{ x: -20.44, y: 14.77, z: -28.78, sx: 6.40, sy: 1.69, sz: 3.21, spd: 0.144, ph: 3.76, amp: 0.97, shade: 0, spr: 1 },
{ x: -8.49, y: 13.39, z: -20.54, sx: 6.09, sy: 1.64, sz: 2.58, spd: 0.135, ph: 1.75, amp: 0.89, shade: 1, spr: 0 },
{ x: 4.71, y: 12.77, z: -13.50, sx: 1.91, sy: 0.78, sz: 1.09, spd: 0.135, ph: 4.31, amp: 1.03, shade: 2, spr: 1 },
{ x: -31.34, y: 22.77, z: -34.77, sx: 5.91, sy: 2.29, sz: 2.86, spd: 0.193, ph: 4.42, amp: 0.73, shade: 0, spr: 0 },
{ x: 0.79, y: 6.47, z: -17.11, sx: 3.01, sy: 1.07, sz: 1.90, spd: 0.199, ph: 3.61, amp: 0.87, shade: 1, spr: 1 },
{ x: -18.89, y: 1.25, z: -13.66, sx: 2.83, sy: 0.99, sz: 1.61, spd: 0.119, ph: 5.77, amp: 1.14, shade: 2, spr: 0 },
{ x: -12.34, y: 22.88, z: -31.44, sx: 4.95, sy: 2.06, sz: 2.69, spd: 0.139, ph: 1.01, amp: 0.65, shade: 0, spr: 1 },
{ x: -38.50, y: 10.57, z: -24.11, sx: 5.79, sy: 2.35, sz: 2.94, spd: 0.139, ph: 4.86, amp: 0.84, shade: 1, spr: 0 },
{ x: -6.59, y: -0.60, z: -10.66, sx: 2.18, sy: 0.78, sz: 1.27, spd: 0.143, ph: 0.96, amp: 0.63, shade: 2, spr: 1 },
{ x: 9.85, y: 13.44, z: -34.08, sx: 5.02, sy: 1.54, sz: 2.18, spd: 0.193, ph: 4.21, amp: 0.44, shade: 0, spr: 0 },
{ x: -32.55, y: 16.36, z: -23.32, sx: 3.19, sy: 0.93, sz: 1.50, spd: 0.062, ph: 5.30, amp: 0.92, shade: 1, spr: 1 },
{ x: 17.34, y: 5.30, z: -10.01, sx: 2.26, sy: 0.67, sz: 1.32, spd: 0.101, ph: 0.89, amp: 0.90, shade: 2, spr: 0 },
{ x: -10.67, y: 18.85, z: -35.53, sx: 5.28, sy: 1.40, sz: 2.68, spd: 0.181, ph: 0.33, amp: 1.00, shade: 0, spr: 1 },
{ x: -17.46, y: 7.20, z: -18.19, sx: 5.67, sy: 2.09, sz: 3.47, spd: 0.057, ph: 4.94, amp: 0.62, shade: 1, spr: 0 },
{ x: -0.12, y: 0.11, z: -12.46, sx: 2.22, sy: 0.93, sz: 1.08, spd: 0.158, ph: 3.33, amp: 0.38, shade: 2, spr: 1 },
{ x: -8.42, y: 13.03, z: -32.15, sx: 6.57, sy: 2.66, sz: 3.89, spd: 0.157, ph: 1.92, amp: 1.07, shade: 0, spr: 0 },
{ x: 24.01, y: 9.65, z: -21.32, sx: 4.61, sy: 1.28, sz: 2.47, spd: 0.186, ph: 5.94, amp: 0.86, shade: 1, spr: 1 },
{ x: -22.90, y: 2.59, z: -12.05, sx: 2.04, sy: 0.78, sz: 0.84, spd: 0.220, ph: 1.88, amp: 1.03, shade: 2, spr: 0 },
{ x: 40.94, y: 17.28, z: -35.48, sx: 6.26, sy: 2.32, sz: 4.02, spd: 0.104, ph: 3.98, amp: 0.99, shade: 0, spr: 1 },
{ x: -0.83, y: 13.96, z: -19.01, sx: 4.96, sy: 1.35, sz: 2.22, spd: 0.213, ph: 0.03, amp: 0.29, shade: 1, spr: 0 },
{ x: -20.59, y: 7.87, z: -14.61, sx: 2.04, sy: 0.56, sz: 1.28, spd: 0.111, ph: 5.56, amp: 0.42, shade: 2, spr: 1 },
{ x: -20.33, y: 16.80, z: -35.52, sx: 6.77, sy: 1.98, sz: 4.24, spd: 0.194, ph: 1.45, amp: 0.68, shade: 0, spr: 0 },
{ x: -19.79, y: 11.85, z: -18.68, sx: 3.57, sy: 1.07, sz: 2.18, spd: 0.075, ph: 0.21, amp: 0.70, shade: 1, spr: 1 },
{ x: -11.10, y: 5.52, z: -9.85, sx: 3.22, sy: 0.85, sz: 1.55, spd: 0.208, ph: 0.46, amp: 1.08, shade: 2, spr: 0 },
{ x: -23.37, y: 24.56, z: -33.85, sx: 5.13, sy: 1.99, sz: 2.99, spd: 0.192, ph: 0.12, amp: 0.39, shade: 0, spr: 1 },
{ x: 30.72, y: 5.38, z: -21.96, sx: 5.14, sy: 2.15, sz: 2.82, spd: 0.145, ph: 5.87, amp: 0.30, shade: 1, spr: 0 },
{ x: -33.99, y: 6.95, z: -11.04, sx: 3.41, sy: 1.23, sz: 1.42, spd: 0.072, ph: 2.55, amp: 0.69, shade: 2, spr: 1 },
{ x: 24.19, y: 22.66, z: -31.77, sx: 8.45, sy: 3.28, sz: 5.30, spd: 0.118, ph: 3.56, amp: 0.34, shade: 0, spr: 0 },
{ x: 22.97, y: 7.63, z: -19.14, sx: 5.57, sy: 1.95, sz: 3.08, spd: 0.110, ph: 6.24, amp: 0.96, shade: 1, spr: 1 },
{ x: 4.60, y: 1.04, z: -9.29, sx: 3.37, sy: 1.11, sz: 2.04, spd: 0.194, ph: 4.55, amp: 1.01, shade: 2, spr: 0 },
{ x: 31.75, y: 24.21, z: -34.24, sx: 7.48, sy: 2.32, sz: 3.92, spd: 0.145, ph: 4.69, amp: 0.99, shade: 0, spr: 1 },
{ x: 17.12, y: 4.23, z: -18.98, sx: 5.54, sy: 1.89, sz: 2.38, spd: 0.086, ph: 5.28, amp: 0.70, shade: 1, spr: 0 },
{ x: 18.57, y: 9.84, z: -13.53, sx: 2.43, sy: 0.70, sz: 1.49, spd: 0.129, ph: 4.67, amp: 0.92, shade: 2, spr: 1 },
{ x: -30.95, y: 22.98, z: -34.82, sx: 4.55, sy: 1.61, sz: 2.39, spd: 0.115, ph: 2.38, amp: 0.82, shade: 0, spr: 0 },
{ x: -0.11, y: 8.36, z: -20.94, sx: 5.89, sy: 2.10, sz: 3.31, spd: 0.083, ph: 0.98, amp: 0.45, shade: 1, spr: 1 },
{ x: -31.36, y: 8.05, z: -11.43, sx: 1.93, sy: 0.74, sz: 0.79, spd: 0.193, ph: 5.76, amp: 0.55, shade: 2, spr: 0 },
{ x: -22.74, y: 16.55, z: -34.80, sx: 4.67, sy: 1.30, sz: 2.16, spd: 0.194, ph: 4.01, amp: 1.14, shade: 0, spr: 1 },
{ x: 36.98, y: 6.51, z: -20.56, sx: 4.02, sy: 1.42, sz: 2.08, spd: 0.074, ph: 4.63, amp: 0.27, shade: 1, spr: 0 },
{ x: -20.11, y: 0.03, z: -8.49, sx: 2.88, sy: 1.06, sz: 1.68, spd: 0.076, ph: 1.72, amp: 1.13, shade: 2, spr: 1 },
{ x: -39.36, y: 19.28, z: -29.03, sx: 5.42, sy: 1.82, sz: 2.93, spd: 0.061, ph: 1.10, amp: 0.48, shade: 0, spr: 0 },
{ x: 31.82, y: 4.96, z: -19.12, sx: 3.84, sy: 1.55, sz: 2.06, spd: 0.086, ph: 4.28, amp: 0.58, shade: 1, spr: 1 },
{ x: -28.72, y: 3.38, z: -11.17, sx: 2.50, sy: 0.79, sz: 1.58, spd: 0.217, ph: 0.22, amp: 0.68, shade: 2, spr: 0 },
{ x: -41.50, y: 23.19, z: -30.87, sx: 7.94, sy: 2.84, sz: 3.90, spd: 0.129, ph: 0.56, amp: 0.45, shade: 0, spr: 1 },
{ x: -29.60, y: 9.89, z: -21.33, sx: 3.49, sy: 0.97, sz: 2.01, spd: 0.059, ph: 2.67, amp: 1.08, shade: 1, spr: 0 },
{ x: 0.68, y: 5.09, z: -13.11, sx: 3.81, sy: 1.30, sz: 2.45, spd: 0.197, ph: 1.57, amp: 0.50, shade: 2, spr: 1 },
{ x: -16.77, y: 23.55, z: -31.14, sx: 5.37, sy: 1.62, sz: 2.38, spd: 0.151, ph: 4.73, amp: 0.80, shade: 0, spr: 0 },
];
const CLOUD_SEA = [
{ x: 13.00, y: -6.67, z: -3.00, sx: 5.16, sy: 1.25, spd: 0.041, ph: 1.24, amp: 0.56, op: 0.84, solid: 1 },
{ x: 12.38, y: -5.82, z: -1.74, sx: 3.01, sy: 0.77, spd: 0.109, ph: 5.59, amp: 0.90, op: 0.77, solid: 0 },
{ x: 10.87, y: -6.87, z: -0.72, sx: 4.09, sy: 1.14, spd: 0.065, ph: 5.57, amp: 0.59, op: 0.83, solid: 0 },
{ x: 12.78, y: -5.76, z: 1.25, sx: 5.45, sy: 1.79, spd: 0.072, ph: 4.05, amp: 0.26, op: 0.49, solid: 1 },
{ x: 11.54, y: -5.94, z: 2.58, sx: 6.49, sy: 1.56, spd: 0.041, ph: 0.33, amp: 0.59, op: 0.48, solid: 0 },
{ x: 6.90, y: -5.83, z: 1.74, sx: 6.67, sy: 2.19, spd: 0.126, ph: 1.50, amp: 0.55, op: 0.73, solid: 0 },
{ x: 6.21, y: -6.72, z: 3.20, sx: 4.48, sy: 1.39, spd: 0.064, ph: 5.06, amp: 0.26, op: 0.64, solid: 1 },
{ x: 4.87, y: -7.10, z: 4.71, sx: 2.83, sy: 0.75, spd: 0.152, ph: 2.23, amp: 0.76, op: 0.45, solid: 0 },
{ x: 2.29, y: -5.67, z: 4.49, sx: 5.48, sy: 1.75, spd: 0.065, ph: 0.15, amp: 0.53, op: 0.79, solid: 0 },
{ x: 0.00, y: -6.76, z: 4.20, sx: 3.07, sy: 0.71, spd: 0.063, ph: 1.53, amp: 0.29, op: 0.71, solid: 1 },
{ x: -2.17, y: -7.05, z: 4.10, sx: 2.94, sy: 0.67, spd: 0.113, ph: 1.41, amp: 0.75, op: 0.74, solid: 0 },
{ x: -4.95, y: -6.98, z: 4.83, sx: 4.43, sy: 1.21, spd: 0.088, ph: 5.12, amp: 0.36, op: 0.48, solid: 0 },
{ x: -5.64, y: -6.75, z: 2.62, sx: 6.69, sy: 1.97, spd: 0.047, ph: 0.85, amp: 0.61, op: 0.48, solid: 1 },
{ x: -7.86, y: -6.18, z: 2.39, sx: 3.22, sy: 0.78, spd: 0.081, ph: 2.48, amp: 0.36, op: 0.81, solid: 0 },
{ x: -11.50, y: -5.46, z: 2.56, sx: 5.91, sy: 1.37, spd: 0.126, ph: 5.36, amp: 0.31, op: 0.77, solid: 0 },
{ x: -12.52, y: -7.04, z: 1.16, sx: 4.27, sy: 1.22, spd: 0.102, ph: 0.84, amp: 0.57, op: 0.45, solid: 1 },
{ x: -13.64, y: -6.33, z: -0.14, sx: 5.85, sy: 1.75, spd: 0.051, ph: 2.06, amp: 0.75, op: 0.50, solid: 0 },
{ x: -12.80, y: -6.58, z: -1.70, sx: 4.40, sy: 1.15, spd: 0.158, ph: 2.36, amp: 0.72, op: 0.75, solid: 0 },
{ x: -13.45, y: -5.46, z: -3.00, sx: 6.46, sy: 1.34, spd: 0.150, ph: 0.37, amp: 0.82, op: 0.75, solid: 1 },
{ x: -12.72, y: -6.39, z: -4.29, sx: 5.95, sy: 1.34, spd: 0.071, ph: 5.05, amp: 0.89, op: 0.61, solid: 0 },
{ x: -10.97, y: -5.78, z: -5.30, sx: 6.57, sy: 2.14, spd: 0.122, ph: 1.60, amp: 0.31, op: 0.82, solid: 0 },
{ x: -9.67, y: -6.60, z: -6.22, sx: 6.46, sy: 1.99, spd: 0.141, ph: 4.80, amp: 0.27, op: 0.72, solid: 1 },
{ x: -10.21, y: -5.75, z: -7.93, sx: 3.25, sy: 1.03, spd: 0.042, ph: 3.94, amp: 0.24, op: 0.80, solid: 0 },
{ x: -9.49, y: -6.11, z: -9.51, sx: 6.11, sy: 1.58, spd: 0.134, ph: 5.44, amp: 0.74, op: 0.72, solid: 0 },
{ x: -6.75, y: -5.89, z: -9.73, sx: 5.52, sy: 1.33, spd: 0.041, ph: 1.93, amp: 0.48, op: 0.45, solid: 1 },
{ x: -4.37, y: -6.53, z: -9.91, sx: 5.58, sy: 1.61, spd: 0.086, ph: 3.70, amp: 0.86, op: 0.64, solid: 0 },
{ x: -2.33, y: -6.39, z: -10.59, sx: 2.81, sy: 0.70, spd: 0.081, ph: 5.46, amp: 0.30, op: 0.70, solid: 0 },
{ x: -0.00, y: -5.92, z: -10.17, sx: 4.83, sy: 1.07, spd: 0.095, ph: 1.16, amp: 0.48, op: 0.70, solid: 1 },
{ x: 2.28, y: -5.62, z: -10.46, sx: 6.48, sy: 1.32, spd: 0.107, ph: 4.80, amp: 0.89, op: 0.63, solid: 0 },
{ x: 4.00, y: -6.73, z: -9.34, sx: 5.82, sy: 1.85, spd: 0.066, ph: 5.33, amp: 0.32, op: 0.71, solid: 0 },
{ x: 6.34, y: -6.03, z: -9.33, sx: 4.83, sy: 1.18, spd: 0.066, ph: 2.67, amp: 0.28, op: 0.76, solid: 1 },
{ x: 8.73, y: -5.67, z: -8.99, sx: 2.64, sy: 0.57, spd: 0.145, ph: 2.42, amp: 0.73, op: 0.75, solid: 0 },
{ x: 11.49, y: -6.01, z: -8.56, sx: 3.19, sy: 0.68, spd: 0.139, ph: 5.70, amp: 0.86, op: 0.50, solid: 0 },
{ x: 13.41, y: -6.67, z: -7.46, sx: 3.93, sy: 1.14, spd: 0.113, ph: 3.47, amp: 0.30, op: 0.68, solid: 1 },
{ x: 13.05, y: -6.19, z: -5.74, sx: 4.80, sy: 1.26, spd: 0.127, ph: 6.10, amp: 0.29, op: 0.69, solid: 0 },
{ x: 13.41, y: -5.60, z: -4.36, sx: 3.28, sy: 1.06, spd: 0.067, ph: 0.27, amp: 0.27, op: 0.82, solid: 0 },
{ x: -27.72, y: -6.47, z: -5.48, sx: 3.87, sy: 0.93, spd: 0.070, ph: 1.04, amp: 0.49, op: 0.60, solid: 1 },
{ x: 41.42, y: -6.43, z: -31.64, sx: 4.73, sy: 1.18, spd: 0.136, ph: 2.30, amp: 0.62, op: 0.53, solid: 0 },
{ x: 24.51, y: -5.74, z: 1.65, sx: 4.38, sy: 1.33, spd: 0.128, ph: 3.55, amp: 0.34, op: 0.67, solid: 0 },
{ x: 11.91, y: -6.76, z: -32.91, sx: 5.81, sy: 1.78, spd: 0.152, ph: 5.05, amp: 0.20, op: 0.57, solid: 1 },
{ x: 2.14, y: -5.67, z: -34.77, sx: 3.50, sy: 0.81, spd: 0.112, ph: 2.45, amp: 0.26, op: 0.60, solid: 0 },
{ x: -40.28, y: -5.62, z: -5.31, sx: 4.81, sy: 1.58, spd: 0.101, ph: 1.66, amp: 0.66, op: 0.43, solid: 0 },
{ x: 6.62, y: -5.84, z: -30.71, sx: 5.10, sy: 1.56, spd: 0.098, ph: 6.20, amp: 0.71, op: 0.45, solid: 1 },
{ x: 23.72, y: -5.66, z: -35.19, sx: 3.06, sy: 0.79, spd: 0.096, ph: 3.85, amp: 0.39, op: 0.62, solid: 0 },
{ x: 25.65, y: -6.90, z: -26.11, sx: 5.81, sy: 1.42, spd: 0.089, ph: 2.16, amp: 0.28, op: 0.47, solid: 0 },
{ x: -21.45, y: -5.82, z: -25.87, sx: 6.80, sy: 1.41, spd: 0.115, ph: 3.01, amp: 0.22, op: 0.83, solid: 1 },
{ x: -26.85, y: -5.51, z: -32.94, sx: 6.34, sy: 1.56, spd: 0.148, ph: 5.95, amp: 0.27, op: 0.41, solid: 0 },
{ x: -11.25, y: -5.79, z: -24.56, sx: 3.36, sy: 0.95, spd: 0.155, ph: 4.81, amp: 0.47, op: 0.61, solid: 0 },
{ x: 36.29, y: -5.31, z: 1.96, sx: 6.36, sy: 1.94, spd: 0.054, ph: 1.34, amp: 0.71, op: 0.78, solid: 1 },
{ x: 15.60, y: -5.73, z: -17.22, sx: 4.53, sy: 1.14, spd: 0.067, ph: 5.04, amp: 0.21, op: 0.77, solid: 0 },
{ x: 0.34, y: -5.56, z: -29.55, sx: 6.71, sy: 1.40, spd: 0.152, ph: 2.94, amp: 0.79, op: 0.83, solid: 0 },
{ x: 38.94, y: -6.68, z: 0.32, sx: 4.00, sy: 1.34, spd: 0.104, ph: 2.16, amp: 0.47, op: 0.80, solid: 1 },
{ x: 19.90, y: -6.32, z: -11.73, sx: 6.22, sy: 1.79, spd: 0.057, ph: 4.39, amp: 0.44, op: 0.58, solid: 0 },
{ x: -25.30, y: -7.08, z: 14.90, sx: 3.35, sy: 1.13, spd: 0.114, ph: 4.97, amp: 0.67, op: 0.49, solid: 0 },
{ x: 22.60, y: -6.02, z: -3.20, sx: 4.76, sy: 1.39, spd: 0.106, ph: 0.36, amp: 0.31, op: 0.59, solid: 1 },
{ x: -0.83, y: -7.00, z: -29.10, sx: 3.49, sy: 0.95, spd: 0.110, ph: 2.43, amp: 0.42, op: 0.45, solid: 0 },
{ x: 41.35, y: -6.74, z: -16.46, sx: 2.77, sy: 0.58, spd: 0.124, ph: 5.50, amp: 0.63, op: 0.45, solid: 0 },
{ x: -42.07, y: -6.84, z: 7.60, sx: 2.67, sy: 0.74, spd: 0.133, ph: 5.16, amp: 0.53, op: 0.51, solid: 1 },
{ x: -29.83, y: -6.87, z: -20.73, sx: 5.22, sy: 1.11, spd: 0.105, ph: 0.98, amp: 0.50, op: 0.63, solid: 0 },
{ x: -30.62, y: -6.64, z: 8.76, sx: 5.90, sy: 1.58, spd: 0.141, ph: 5.09, amp: 0.26, op: 0.83, solid: 0 },
{ x: 28.45, y: -5.99, z: 12.70, sx: 2.96, sy: 0.87, spd: 0.069, ph: 3.74, amp: 0.50, op: 0.68, solid: 1 },
{ x: 8.72, y: -6.51, z: -36.58, sx: 4.88, sy: 1.25, spd: 0.146, ph: 2.23, amp: 0.83, op: 0.61, solid: 0 },
{ x: -26.27, y: -5.36, z: -32.94, sx: 4.74, sy: 1.17, spd: 0.054, ph: 1.05, amp: 0.50, op: 0.80, solid: 0 },
{ x: 41.18, y: -6.98, z: -9.76, sx: 3.62, sy: 1.21, spd: 0.093, ph: 1.27, amp: 0.62, op: 0.45, solid: 1 },
{ x: 34.07, y: -5.58, z: -13.10, sx: 6.08, sy: 1.25, spd: 0.153, ph: 2.46, amp: 0.63, op: 0.69, solid: 0 },
{ x: -32.23, y: -5.36, z: -11.61, sx: 5.02, sy: 1.37, spd: 0.129, ph: 4.97, amp: 0.54, op: 0.40, solid: 0 },
{ x: -0.27, y: -6.61, z: -32.81, sx: 6.17, sy: 1.50, spd: 0.155, ph: 1.38, amp: 0.20, op: 0.47, solid: 1 },
{ x: 33.56, y: -5.88, z: -13.29, sx: 4.59, sy: 1.07, spd: 0.063, ph: 5.97, amp: 0.76, op: 0.75, solid: 0 },
{ x: 21.27, y: -5.64, z: -27.35, sx: 6.37, sy: 1.73, spd: 0.130, ph: 5.63, amp: 0.57, op: 0.79, solid: 0 },
{ x: -41.26, y: -5.54, z: -35.87, sx: 5.14, sy: 1.61, spd: 0.151, ph: 5.06, amp: 0.76, op: 0.63, solid: 1 },
{ x: -2.59, y: -6.94, z: 10.74, sx: 6.36, sy: 1.60, spd: 0.105, ph: 0.27, amp: 0.45, op: 0.58, solid: 0 },
{ x: 19.34, y: -5.36, z: 7.97, sx: 4.78, sy: 0.99, spd: 0.088, ph: 1.64, amp: 0.29, op: 0.55, solid: 0 },
{ x: 13.31, y: -6.40, z: -29.66, sx: 6.20, sy: 1.83, spd: 0.160, ph: 3.13, amp: 0.30, op: 0.54, solid: 1 },
{ x: 1.06, y: -5.65, z: 9.37, sx: 2.78, sy: 0.72, spd: 0.124, ph: 5.03, amp: 0.88, op: 0.48, solid: 0 },
{ x: -33.13, y: -5.39, z: -13.83, sx: 4.47, sy: 1.43, spd: 0.106, ph: 1.76, amp: 0.69, op: 0.43, solid: 0 },
{ x: 7.38, y: -6.84, z: -14.64, sx: 6.33, sy: 1.88, spd: 0.086, ph: 0.59, amp: 0.48, op: 0.67, solid: 1 },
{ x: -30.09, y: -6.30, z: 10.26, sx: 5.34, sy: 1.25, spd: 0.137, ph: 2.43, amp: 0.47, op: 0.57, solid: 0 },
{ x: 9.54, y: -5.59, z: -28.13, sx: 5.74, sy: 1.47, spd: 0.129, ph: 5.51, amp: 0.47, op: 0.49, solid: 0 },
{ x: -33.64, y: -6.48, z: 4.00, sx: 6.58, sy: 2.13, spd: 0.128, ph: 3.60, amp: 0.59, op: 0.66, solid: 1 },
{ x: -8.50, y: -6.88, z: -11.80, sx: 4.26, sy: 0.95, spd: 0.048, ph: 0.51, amp: 0.43, op: 0.65, solid: 0 },
{ x: 39.42, y: -6.03, z: -20.43, sx: 3.08, sy: 0.75, spd: 0.088, ph: 0.86, amp: 0.50, op: 0.76, solid: 0 },
{ x: 21.81, y: -6.77, z: 13.77, sx: 3.95, sy: 1.02, spd: 0.046, ph: 5.09, amp: 0.46, op: 0.72, solid: 1 },
{ x: -27.47, y: -6.98, z: -5.34, sx: 4.11, sy: 1.36, spd: 0.159, ph: 3.24, amp: 0.65, op: 0.64, solid: 0 },
{ x: -30.93, y: -6.74, z: -21.03, sx: 5.58, sy: 1.77, spd: 0.050, ph: 0.49, amp: 0.24, op: 0.67, solid: 0 },
{ x: 18.47, y: -5.99, z: -36.50, sx: 3.59, sy: 0.86, spd: 0.116, ph: 6.06, amp: 0.23, op: 0.67, solid: 1 },
{ x: 30.37, y: -6.04, z: -29.71, sx: 4.65, sy: 0.95, spd: 0.131, ph: 5.82, amp: 0.26, op: 0.59, solid: 0 },
{ x: -24.25, y: -6.91, z: -4.42, sx: 6.31, sy: 1.40, spd: 0.155, ph: 4.33, amp: 0.58, op: 0.42, solid: 0 },
{ x: -0.17, y: -6.96, z: -21.29, sx: 6.35, sy: 1.62, spd: 0.153, ph: 5.30, amp: 0.38, op: 0.58, solid: 1 },
{ x: 42.42, y: -6.51, z: -8.36, sx: 3.52, sy: 1.14, spd: 0.094, ph: 2.92, amp: 0.65, op: 0.77, solid: 0 },
{ x: -7.00, y: -6.03, z: -19.62, sx: 5.74, sy: 1.87, spd: 0.084, ph: 0.21, amp: 0.72, op: 0.71, solid: 0 },
{ x: -40.95, y: -7.05, z: -27.00, sx: 5.79, sy: 1.87, spd: 0.067, ph: 5.09, amp: 0.31, op: 0.49, solid: 1 },
{ x: 43.30, y: -6.46, z: -23.49, sx: 6.18, sy: 1.31, spd: 0.115, ph: 4.30, amp: 0.68, op: 0.79, solid: 0 },
{ x: -34.68, y: -5.38, z: -35.07, sx: 3.37, sy: 0.88, spd: 0.151, ph: 5.94, amp: 0.40, op: 0.53, solid: 0 },
{ x: -36.57, y: -6.45, z: 1.88, sx: 2.80, sy: 0.88, spd: 0.126, ph: 1.59, amp: 0.78, op: 0.80, solid: 1 },
{ x: -31.38, y: -6.08, z: -37.86, sx: 3.62, sy: 1.19, spd: 0.069, ph: 3.43, amp: 0.66, op: 0.83, solid: 0 },
{ x: -17.95, y: -6.55, z: -20.00, sx: 4.70, sy: 1.19, spd: 0.147, ph: 2.06, amp: 0.38, op: 0.66, solid: 0 },
{ x: 39.83, y: -5.46, z: -23.70, sx: 4.14, sy: 1.08, spd: 0.067, ph: 5.11, amp: 0.27, op: 0.58, solid: 1 },
{ x: 39.59, y: -5.65, z: -30.50, sx: 4.95, sy: 1.51, spd: 0.051, ph: 3.06, amp: 0.47, op: 0.55, solid: 0 },
{ x: 41.10, y: -5.53, z: -10.97, sx: 4.50, sy: 1.40, spd: 0.066, ph: 1.57, amp: 0.73, op: 0.75, solid: 0 },
{ x: -24.68, y: -6.94, z: -3.11, sx: 3.43, sy: 1.11, spd: 0.106, ph: 4.55, amp: 0.56, op: 0.53, solid: 1 },
{ x: 35.10, y: -6.87, z: -4.68, sx: 4.72, sy: 1.18, spd: 0.128, ph: 3.01, amp: 0.54, op: 0.58, solid: 0 },
{ x: -31.40, y: -5.34, z: -10.59, sx: 6.18, sy: 1.31, spd: 0.099, ph: 0.04, amp: 0.63, op: 0.82, solid: 0 },
{ x: -24.41, y: -6.42, z: 2.72, sx: 5.06, sy: 1.19, spd: 0.099, ph: 4.84, amp: 0.27, op: 0.68, solid: 1 },
{ x: 4.42, y: -6.58, z: -32.39, sx: 6.63, sy: 1.84, spd: 0.053, ph: 0.34, amp: 0.34, op: 0.68, solid: 0 },
{ x: -42.63, y: -6.51, z: 9.13, sx: 4.00, sy: 0.97, spd: 0.046, ph: 5.36, amp: 0.60, op: 0.54, solid: 0 },
{ x: 40.32, y: -6.06, z: -15.35, sx: 5.64, sy: 1.21, spd: 0.060, ph: 1.10, amp: 0.39, op: 0.63, solid: 1 },
{ x: 18.98, y: -6.17, z: -26.72, sx: 4.66, sy: 1.00, spd: 0.158, ph: 3.87, amp: 0.80, op: 0.43, solid: 0 },
{ x: -10.66, y: -5.44, z: -23.73, sx: 5.77, sy: 1.78, spd: 0.043, ph: 5.38, amp: 0.77, op: 0.77, solid: 0 },
{ x: -11.26, y: -5.53, z: -19.09, sx: 4.98, sy: 1.02, spd: 0.107, ph: 5.41, amp: 0.76, op: 0.55, solid: 1 },
{ x: 26.62, y: -5.73, z: -34.48, sx: 5.07, sy: 1.14, spd: 0.129, ph: 4.28, amp: 0.65, op: 0.75, solid: 0 },
{ x: 24.36, y: -6.01, z: -10.90, sx: 3.48, sy: 0.86, spd: 0.090, ph: 0.57, amp: 0.86, op: 0.49, solid: 0 },
{ x: -18.46, y: -6.42, z: -29.93, sx: 4.86, sy: 1.02, spd: 0.112, ph: 0.08, amp: 0.28, op: 0.63, solid: 1 },
{ x: 30.42, y: -6.42, z: -19.71, sx: 4.40, sy: 1.02, spd: 0.135, ph: 1.98, amp: 0.77, op: 0.77, solid: 0 },
{ x: -43.17, y: -6.14, z: -12.01, sx: 6.24, sy: 1.32, spd: 0.133, ph: 2.69, amp: 0.79, op: 0.40, solid: 0 },
{ x: 17.55, y: -5.38, z: 3.09, sx: 6.80, sy: 1.50, spd: 0.116, ph: 1.31, amp: 0.47, op: 0.52, solid: 1 },
{ x: -5.22, y: -6.60, z: 13.28, sx: 3.87, sy: 1.12, spd: 0.059, ph: 0.86, amp: 0.34, op: 0.83, solid: 0 },
{ x: -23.30, y: -5.65, z: -0.87, sx: 6.13, sy: 1.51, spd: 0.134, ph: 6.18, amp: 0.64, op: 0.68, solid: 0 },
{ x: -23.64, y: -5.74, z: -8.35, sx: 3.72, sy: 1.08, spd: 0.129, ph: 2.60, amp: 0.70, op: 0.42, solid: 1 },
{ x: 3.14, y: -7.09, z: -37.25, sx: 5.05, sy: 1.07, spd: 0.069, ph: 0.98, amp: 0.79, op: 0.67, solid: 0 },
{ x: -12.82, y: -6.83, z: -13.31, sx: 2.67, sy: 0.59, spd: 0.142, ph: 2.15, amp: 0.51, op: 0.46, solid: 0 },
{ x: 31.12, y: -5.73, z: -20.15, sx: 5.24, sy: 1.26, spd: 0.049, ph: 2.18, amp: 0.32, op: 0.71, solid: 1 },
{ x: -21.88, y: -7.05, z: -8.28, sx: 3.00, sy: 0.67, spd: 0.114, ph: 3.41, amp: 0.71, op: 0.51, solid: 0 },
{ x: -2.67, y: -6.46, z: -18.33, sx: 5.03, sy: 1.56, spd: 0.158, ph: 6.12, amp: 0.88, op: 0.44, solid: 0 },
{ x: 26.15, y: -5.71, z: -14.40, sx: 6.57, sy: 1.61, spd: 0.080, ph: 0.34, amp: 0.54, op: 0.61, solid: 1 },
{ x: -6.69, y: -7.04, z: -21.09, sx: 4.34, sy: 1.42, spd: 0.053, ph: 4.61, amp: 0.38, op: 0.55, solid: 0 },
{ x: 27.60, y: -5.88, z: -20.51, sx: 5.35, sy: 1.60, spd: 0.089, ph: 2.29, amp: 0.86, op: 0.41, solid: 0 },
{ x: -0.25, y: -6.64, z: -34.22, sx: 3.18, sy: 0.84, spd: 0.133, ph: 1.73, amp: 0.75, op: 0.44, solid: 1 },
{ x: 20.47, y: -6.34, z: -0.18, sx: 4.32, sy: 1.41, spd: 0.142, ph: 2.32, amp: 0.44, op: 0.51, solid: 0 },
{ x: -42.88, y: -5.75, z: -18.50, sx: 2.72, sy: 0.80, spd: 0.137, ph: 1.17, amp: 0.36, op: 0.67, solid: 0 },
{ x: 9.61, y: -5.54, z: -26.61, sx: 6.04, sy: 1.61, spd: 0.100, ph: 6.22, amp: 0.30, op: 0.53, solid: 1 },
{ x: 27.85, y: -7.04, z: 0.14, sx: 6.42, sy: 1.56, spd: 0.148, ph: 1.98, amp: 0.54, op: 0.79, solid: 0 },
{ x: -26.94, y: -5.85, z: -32.42, sx: 3.98, sy: 1.12, spd: 0.125, ph: 1.12, amp: 0.27, op: 0.47, solid: 0 },
{ x: -41.64, y: -6.06, z: 3.87, sx: 5.64, sy: 1.13, spd: 0.114, ph: 5.77, amp: 0.77, op: 0.75, solid: 1 },
{ x: -16.32, y: -5.74, z: -9.15, sx: 6.03, sy: 1.51, spd: 0.106, ph: 0.27, amp: 0.70, op: 0.64, solid: 0 },
{ x: 11.81, y: -5.33, z: -15.19, sx: 5.15, sy: 1.57, spd: 0.056, ph: 3.61, amp: 0.89, op: 0.41, solid: 0 },
{ x: -28.04, y: -5.48, z: -24.82, sx: 4.18, sy: 1.31, spd: 0.063, ph: 2.49, amp: 0.45, op: 0.50, solid: 1 },
{ x: 16.26, y: -6.08, z: -17.56, sx: 3.64, sy: 0.89, spd: 0.076, ph: 4.77, amp: 0.25, op: 0.67, solid: 0 },
{ x: -21.92, y: -6.74, z: -3.29, sx: 5.15, sy: 1.37, spd: 0.084, ph: 1.92, amp: 0.43, op: 0.77, solid: 0 },
{ x: -11.92, y: -5.63, z: -36.40, sx: 6.58, sy: 1.64, spd: 0.083, ph: 1.57, amp: 0.32, op: 0.61, solid: 1 },
{ x: -22.69, y: -6.62, z: -0.07, sx: 5.90, sy: 1.45, spd: 0.072, ph: 2.51, amp: 0.61, op: 0.53, solid: 0 },
{ x: 7.10, y: -5.51, z: 9.04, sx: 3.25, sy: 0.96, spd: 0.157, ph: 1.23, amp: 0.77, op: 0.69, solid: 0 },
{ x: 36.43, y: -6.30, z: -33.41, sx: 6.46, sy: 1.70, spd: 0.116, ph: 5.82, amp: 0.25, op: 0.85, solid: 1 },
{ x: 23.26, y: -6.47, z: -18.75, sx: 6.55, sy: 2.05, spd: 0.102, ph: 2.57, amp: 0.61, op: 0.82, solid: 0 },
{ x: 35.29, y: -5.88, z: 10.25, sx: 5.62, sy: 1.36, spd: 0.066, ph: 3.13, amp: 0.61, op: 0.77, solid: 0 },
{ x: 22.28, y: -6.27, z: -10.07, sx: 6.35, sy: 2.00, spd: 0.051, ph: 1.02, amp: 0.65, op: 0.58, solid: 1 },
{ x: 2.25, y: -5.86, z: -16.63, sx: 4.22, sy: 1.39, spd: 0.075, ph: 0.01, amp: 0.41, op: 0.62, solid: 0 },
{ x: 23.67, y: -6.32, z: 3.97, sx: 4.63, sy: 1.36, spd: 0.077, ph: 2.63, amp: 0.72, op: 0.69, solid: 0 },
{ x: -2.10, y: -6.01, z: -27.60, sx: 3.59, sy: 0.85, spd: 0.149, ph: 5.12, amp: 0.70, op: 0.44, solid: 1 },
];
const SEARCHLIGHTS = [
{ x: -32.51, z: -11.02, len: 28.71, rad: 2.39, tilt: 0.360, sweep: 0.331, spd: 0.252, ph: 2.22, op: 0.129 },
{ x: -29.18, z: -22.83, len: 27.36, rad: 2.58, tilt: 0.353, sweep: 0.241, spd: 0.287, ph: 1.23, op: 0.127 },
{ x: -23.01, z: -20.81, len: 24.41, rad: 2.43, tilt: 0.229, sweep: 0.145, spd: 0.406, ph: 4.48, op: 0.148 },
{ x: -20.39, z: -19.12, len: 26.11, rad: 2.46, tilt: 0.263, sweep: 0.299, spd: 0.344, ph: 0.69, op: 0.140 },
{ x: -15.84, z: -11.22, len: 26.44, rad: 1.67, tilt: 0.127, sweep: 0.338, spd: 0.267, ph: 5.42, op: 0.113 },
{ x: -10.38, z: -25.51, len: 24.70, rad: 2.14, tilt: 0.125, sweep: 0.211, spd: 0.214, ph: 4.53, op: 0.187 },
{ x: -6.15, z: -16.52, len: 30.34, rad: 2.44, tilt: 0.012, sweep: 0.314, spd: 0.404, ph: 2.24, op: 0.172 },
{ x: -1.93, z: -12.56, len: 25.07, rad: 2.36, tilt: 0.004, sweep: 0.237, spd: 0.345, ph: 6.26, op: 0.104 },
{ x: 2.64, z: -14.07, len: 25.45, rad: 1.87, tilt: -0.073, sweep: 0.319, spd: 0.227, ph: 2.73, op: 0.125 },
{ x: 6.81, z: -19.64, len: 28.29, rad: 2.57, tilt: -0.054, sweep: 0.166, spd: 0.238, ph: 0.54, op: 0.131 },
{ x: 10.24, z: -25.37, len: 28.88, rad: 2.18, tilt: -0.162, sweep: 0.308, spd: 0.238, ph: 1.86, op: 0.101 },
{ x: 14.69, z: -19.34, len: 30.45, rad: 2.48, tilt: -0.123, sweep: 0.338, spd: 0.226, ph: 0.66, op: 0.153 },
{ x: 18.82, z: -24.43, len: 28.97, rad: 1.67, tilt: -0.170, sweep: 0.181, spd: 0.233, ph: 0.67, op: 0.184 },
{ x: 25.15, z: -10.38, len: 27.58, rad: 1.60, tilt: -0.316, sweep: 0.276, spd: 0.271, ph: 2.92, op: 0.139 },
{ x: 28.70, z: -22.69, len: 28.37, rad: 2.11, tilt: -0.341, sweep: 0.325, spd: 0.374, ph: 1.94, op: 0.169 },
{ x: 34.12, z: -17.97, len: 29.78, rad: 2.39, tilt: -0.395, sweep: 0.153, spd: 0.358, ph: 3.30, op: 0.130 },
];
const FLAK_BURSTS = [
{ t0: 20.63, x: -5.43, y: 7.44, z: -10.16, s: 1.05, seed: 1.89, life: 1.62 },
{ t0: 20.55, x: 11.20, y: 13.86, z: -11.92, s: 1.69, seed: 4.19, life: 1.70 },
{ t0: 20.59, x: 15.03, y: 11.44, z: -9.71, s: 0.84, seed: 3.85, life: 1.21 },
{ t0: 20.66, x: -6.17, y: 11.67, z: -13.86, s: 1.12, seed: 5.50, life: 1.55 },
{ t0: 20.72, x: -3.89, y: 8.13, z: -18.45, s: 2.07, seed: 4.18, life: 1.54 },
{ t0: 20.78, x: -6.42, y: 10.10, z: -18.73, s: 2.22, seed: 5.28, life: 1.28 },
{ t0: 20.75, x: -8.38, y: 4.17, z: -16.16, s: 0.94, seed: 2.15, life: 1.47 },
{ t0: 20.78, x: 9.04, y: 4.50, z: -19.56, s: 1.20, seed: 4.74, life: 1.85 },
{ t0: 20.91, x: 2.44, y: 14.10, z: -17.72, s: 1.41, seed: 5.46, life: 1.88 },
{ t0: 20.93, x: -16.27, y: 14.35, z: -19.98, s: 1.42, seed: 1.68, life: 1.68 },
{ t0: 20.93, x: 11.41, y: 12.56, z: -15.66, s: 0.96, seed: 0.92, life: 1.61 },
{ t0: 20.95, x: -1.00, y: 7.90, z: -13.45, s: 1.12, seed: 0.92, life: 1.81 },
{ t0: 21.04, x: -5.28, y: 14.28, z: -7.64, s: 2.03, seed: 2.94, life: 1.87 },
{ t0: 21.04, x: 15.91, y: 5.85, z: -7.60, s: 0.80, seed: 4.77, life: 1.71 },
{ t0: 21.18, x: -9.10, y: 13.79, z: -9.85, s: 1.32, seed: 3.41, life: 1.61 },
{ t0: 21.12, x: 9.42, y: 5.27, z: -14.08, s: 1.12, seed: 6.21, life: 1.71 },
{ t0: 21.16, x: -5.40, y: 7.82, z: -17.35, s: 1.74, seed: 2.61, life: 1.59 },
{ t0: 21.26, x: 13.66, y: 4.95, z: -10.91, s: 1.35, seed: 4.89, life: 1.19 },
{ t0: 21.23, x: 1.09, y: 3.65, z: -10.38, s: 1.38, seed: 0.21, life: 1.32 },
{ t0: 21.30, x: 7.74, y: 6.38, z: -19.87, s: 2.08, seed: 5.80, life: 1.53 },
{ t0: 21.37, x: 7.48, y: 8.91, z: -16.14, s: 1.64, seed: 0.69, life: 1.32 },
{ t0: 21.41, x: -4.42, y: 13.29, z: -9.05, s: 1.45, seed: 2.75, life: 1.32 },
{ t0: 21.41, x: -9.44, y: 6.72, z: -9.50, s: 1.99, seed: 0.91, life: 1.84 },
{ t0: 21.52, x: 9.12, y: 10.16, z: -9.57, s: 1.09, seed: 6.06, life: 1.37 },
{ t0: 21.46, x: -13.71, y: 8.80, z: -16.56, s: 1.84, seed: 0.97, life: 1.55 },
{ t0: 21.51, x: 2.02, y: 8.81, z: -13.38, s: 1.22, seed: 1.34, life: 1.61 },
{ t0: 21.60, x: 11.68, y: 10.55, z: -17.00, s: 1.79, seed: 0.70, life: 1.39 },
{ t0: 21.59, x: 5.48, y: 13.39, z: -12.25, s: 0.90, seed: 1.70, life: 1.70 },
{ t0: 21.70, x: 1.68, y: 12.68, z: -10.52, s: 0.88, seed: 2.07, life: 1.27 },
{ t0: 21.66, x: -13.09, y: 12.45, z: -19.06, s: 1.41, seed: 4.43, life: 1.22 },
{ t0: 21.71, x: -8.88, y: 3.88, z: -11.85, s: 1.21, seed: 4.12, life: 1.80 },
{ t0: 21.84, x: -1.56, y: 13.99, z: -16.22, s: 2.12, seed: 1.66, life: 1.43 },
{ t0: 21.84, x: -2.84, y: 5.96, z: -11.28, s: 1.05, seed: 2.53, life: 1.29 },
{ t0: 21.90, x: 9.06, y: 14.12, z: -8.67, s: 0.99, seed: 3.62, life: 1.66 },
{ t0: 21.97, x: 3.21, y: 9.37, z: -17.61, s: 2.01, seed: 1.84, life: 1.60 },
{ t0: 21.97, x: -4.84, y: 4.15, z: -7.12, s: 1.63, seed: 4.18, life: 1.42 },
{ t0: 22.05, x: -6.27, y: 12.67, z: -18.88, s: 1.42, seed: 3.30, life: 1.81 },
{ t0: 22.04, x: -6.33, y: 11.98, z: -11.05, s: 0.95, seed: 3.98, life: 1.26 },
{ t0: 22.03, x: -7.82, y: 5.49, z: -19.09, s: 1.06, seed: 4.29, life: 1.43 },
{ t0: 22.04, x: -2.39, y: 5.05, z: -7.90, s: 1.47, seed: 1.23, life: 1.61 },
{ t0: 22.20, x: 6.21, y: 15.39, z: -10.38, s: 1.05, seed: 1.42, life: 1.23 },
{ t0: 22.16, x: -0.62, y: 3.56, z: -18.48, s: 1.21, seed: 1.85, life: 1.35 },
{ t0: 22.19, x: -10.75, y: 12.68, z: -9.55, s: 1.84, seed: 4.77, life: 1.75 },
{ t0: 22.28, x: 16.61, y: 9.18, z: -8.16, s: 1.02, seed: 4.97, life: 1.83 },
{ t0: 22.28, x: 7.92, y: 11.31, z: -9.66, s: 1.34, seed: 2.19, life: 1.74 },
{ t0: 22.30, x: 0.67, y: 8.37, z: -9.00, s: 2.28, seed: 1.05, life: 1.16 },
{ t0: 22.34, x: -10.00, y: 5.52, z: -17.58, s: 0.80, seed: 4.39, life: 1.27 },
{ t0: 22.36, x: 13.82, y: 13.57, z: -18.85, s: 0.89, seed: 1.21, life: 1.82 },
{ t0: 22.42, x: 7.98, y: 7.12, z: -19.99, s: 1.56, seed: 4.77, life: 1.42 },
{ t0: 22.56, x: 6.87, y: 5.15, z: -12.98, s: 0.95, seed: 1.40, life: 1.35 },
{ t0: 22.47, x: 5.05, y: 4.44, z: -13.58, s: 1.40, seed: 3.60, life: 1.65 },
{ t0: 22.54, x: -5.81, y: 10.06, z: -17.83, s: 1.96, seed: 5.97, life: 1.87 },
{ t0: 22.54, x: -6.50, y: 4.08, z: -17.12, s: 1.64, seed: 3.01, life: 1.51 },
{ t0: 22.72, x: -15.67, y: 9.82, z: -8.05, s: 1.25, seed: 0.46, life: 1.30 },
{ t0: 22.67, x: -6.60, y: 13.76, z: -14.50, s: 0.92, seed: 3.32, life: 1.74 },
{ t0: 22.79, x: 2.67, y: 14.58, z: -7.42, s: 0.93, seed: 1.06, life: 1.57 },
{ t0: 22.70, x: 10.17, y: 15.34, z: -12.82, s: 0.95, seed: 3.14, life: 1.34 },
{ t0: 22.78, x: 5.93, y: 13.11, z: -14.13, s: 0.91, seed: 3.87, life: 1.80 },
{ t0: 22.90, x: 10.12, y: 13.57, z: -9.78, s: 1.74, seed: 4.71, life: 1.40 },
{ t0: 22.92, x: 4.05, y: 3.72, z: -18.79, s: 1.12, seed: 1.81, life: 1.69 },
{ t0: 22.91, x: -16.32, y: 11.43, z: -10.17, s: 1.19, seed: 2.02, life: 1.47 },
{ t0: 22.97, x: 0.76, y: 4.63, z: -8.63, s: 1.56, seed: 1.13, life: 1.25 },
{ t0: 22.99, x: 3.35, y: 6.97, z: -16.63, s: 1.57, seed: 5.86, life: 1.67 },
{ t0: 23.10, x: -8.67, y: 10.05, z: -19.01, s: 2.19, seed: 0.16, life: 1.60 },
{ t0: 23.12, x: -0.94, y: 5.34, z: -12.18, s: 2.30, seed: 0.75, life: 1.82 },
{ t0: 23.18, x: 5.22, y: 6.02, z: -11.64, s: 1.65, seed: 4.25, life: 1.70 },
{ t0: 23.14, x: -10.71, y: 9.26, z: -9.26, s: 1.43, seed: 3.47, life: 1.21 },
{ t0: 23.22, x: -12.05, y: 10.76, z: -15.76, s: 1.21, seed: 3.01, life: 1.53 },
{ t0: 23.21, x: -13.43, y: 7.18, z: -17.08, s: 1.48, seed: 3.25, life: 1.65 },
{ t0: 23.26, x: -16.98, y: 9.15, z: -12.44, s: 2.15, seed: 2.81, life: 1.78 },
{ t0: 23.38, x: 6.69, y: 10.46, z: -19.43, s: 1.83, seed: 4.55, life: 1.69 },
{ t0: 23.37, x: -6.02, y: 3.83, z: -8.92, s: 2.13, seed: 6.13, life: 1.18 },
{ t0: 23.42, x: 8.31, y: 10.96, z: -8.85, s: 1.70, seed: 4.48, life: 1.34 },
{ t0: 23.48, x: 8.75, y: 11.25, z: -11.22, s: 2.11, seed: 5.23, life: 1.63 },
{ t0: 23.43, x: 5.08, y: 12.65, z: -7.09, s: 0.89, seed: 1.83, life: 1.24 },
{ t0: 23.58, x: -15.12, y: 15.36, z: -7.17, s: 1.37, seed: 4.47, life: 1.70 },
{ t0: 23.60, x: -15.98, y: 10.79, z: -11.00, s: 0.95, seed: 0.65, life: 1.63 },
{ t0: 23.60, x: -11.27, y: 8.25, z: -12.47, s: 1.94, seed: 5.33, life: 1.86 },
{ t0: 23.64, x: -13.89, y: 10.76, z: -13.04, s: 0.97, seed: 3.17, life: 1.47 },
{ t0: 23.62, x: 1.45, y: 11.10, z: -14.39, s: 2.06, seed: 1.40, life: 1.67 },
{ t0: 23.64, x: -3.92, y: 6.06, z: -8.67, s: 0.93, seed: 2.99, life: 1.28 },
{ t0: 23.70, x: 0.88, y: 15.42, z: -11.71, s: 1.70, seed: 1.59, life: 1.44 },
{ t0: 23.76, x: 13.53, y: 5.14, z: -15.61, s: 1.21, seed: 0.84, life: 1.75 },
{ t0: 23.88, x: 0.52, y: 6.20, z: -15.32, s: 1.59, seed: 1.48, life: 1.36 },
];
const TRACERS = [
{ t0: 20.42, x: -16.66, y: -2.01, z: -17.84, dx: 15.05, dy: 14.15, dz: 1.46, len: 1.64, dur: 0.91, col: 0xfff6d8 },
{ t0: 20.45, x: 23.65, y: -3.44, z: -18.34, dx: -12.42, dy: 14.38, dz: -1.06, len: 1.26, dur: 1.15, col: 0xff9a5c },
{ t0: 20.45, x: -23.46, y: -1.15, z: -14.65, dx: 12.88, dy: 18.21, dz: -1.03, len: 1.29, dur: 1.00, col: 0xb8ffb0 },
{ t0: 20.50, x: 22.71, y: -3.61, z: -15.49, dx: -9.45, dy: 16.88, dz: -0.27, len: 1.38, dur: 0.80, col: 0xb8ffb0 },
{ t0: 20.57, x: -16.46, y: -2.34, z: -17.52, dx: 12.34, dy: 13.06, dz: 0.50, len: 1.46, dur: 0.99, col: 0xff6a5c },
{ t0: 20.60, x: 21.56, y: -1.86, z: -16.31, dx: -9.46, dy: 14.84, dz: -0.22, len: 2.03, dur: 0.77, col: 0xb8ffb0 },
{ t0: 20.74, x: -20.78, y: -2.88, z: -12.11, dx: 12.90, dy: 11.56, dz: 0.44, len: 1.13, dur: 1.07, col: 0xff6a5c },
{ t0: 20.74, x: 21.31, y: -0.09, z: -14.61, dx: -11.00, dy: 12.24, dz: 0.40, len: 2.05, dur: 1.24, col: 0xff6a5c },
{ t0: 20.87, x: -18.26, y: -1.32, z: -12.39, dx: 14.56, dy: 14.67, dz: 0.80, len: 1.44, dur: 1.12, col: 0xffe2a8 },
{ t0: 20.85, x: 17.49, y: 1.23, z: -18.35, dx: -13.76, dy: 11.19, dz: -0.48, len: 1.11, dur: 0.76, col: 0xfff6d8 },
{ t0: 20.92, x: -13.03, y: -2.28, z: -17.05, dx: 12.90, dy: 16.54, dz: -1.41, len: 1.57, dur: 1.23, col: 0xb8ffb0 },
{ t0: 20.99, x: 13.51, y: -2.03, z: -10.63, dx: -15.30, dy: 15.62, dz: 0.52, len: 1.49, dur: 0.83, col: 0xff6a5c },
{ t0: 21.01, x: -20.96, y: 1.81, z: -16.96, dx: 11.52, dy: 17.83, dz: 0.46, len: 1.40, dur: 0.98, col: 0xfff6d8 },
{ t0: 21.09, x: 23.72, y: -2.56, z: -15.14, dx: -13.80, dy: 16.20, dz: 1.37, len: 2.39, dur: 1.22, col: 0xfff6d8 },
{ t0: 21.11, x: -22.69, y: -1.56, z: -18.06, dx: 11.14, dy: 11.82, dz: 0.70, len: 1.68, dur: 1.09, col: 0xffe2a8 },
{ t0: 21.22, x: 17.33, y: -3.94, z: -8.80, dx: -15.75, dy: 17.77, dz: 1.34, len: 1.89, dur: 1.10, col: 0xff9a5c },
{ t0: 21.25, x: -19.41, y: -1.64, z: -17.39, dx: 14.03, dy: 15.44, dz: 1.21, len: 2.21, dur: 1.09, col: 0xffe2a8 },
{ t0: 21.28, x: 14.66, y: -2.65, z: -17.88, dx: -13.54, dy: 15.00, dz: -1.05, len: 1.79, dur: 0.96, col: 0xfff6d8 },
{ t0: 21.41, x: -20.50, y: -1.38, z: -13.06, dx: 13.05, dy: 14.68, dz: -1.11, len: 2.09, dur: 0.79, col: 0xb8ffb0 },
{ t0: 21.43, x: 14.17, y: -2.79, z: -18.85, dx: -16.77, dy: 17.36, dz: 0.05, len: 1.22, dur: 0.98, col: 0xffe2a8 },
{ t0: 21.45, x: -14.85, y: 1.37, z: -12.15, dx: 10.54, dy: 17.96, dz: 0.74, len: 2.38, dur: 0.87, col: 0xffe2a8 },
{ t0: 21.61, x: 18.87, y: -2.57, z: -13.27, dx: -14.55, dy: 12.25, dz: 0.48, len: 2.35, dur: 1.06, col: 0xfff6d8 },
{ t0: 21.65, x: -15.97, y: -1.54, z: -10.53, dx: 13.50, dy: 11.98, dz: 0.87, len: 1.92, dur: 1.10, col: 0xffe2a8 },
{ t0: 21.71, x: 23.34, y: -0.95, z: -17.77, dx: -12.16, dy: 15.04, dz: -0.88, len: 1.75, dur: 1.10, col: 0xfff6d8 },
{ t0: 21.71, x: -15.56, y: -1.66, z: -18.24, dx: 14.81, dy: 15.26, dz: -0.79, len: 1.46, dur: 1.16, col: 0xffe2a8 },
{ t0: 21.81, x: 14.28, y: -2.08, z: -9.00, dx: -11.44, dy: 15.87, dz: -0.32, len: 2.16, dur: 1.18, col: 0xfff6d8 },
{ t0: 21.85, x: -19.76, y: 1.92, z: -18.24, dx: 15.30, dy: 17.75, dz: -0.39, len: 1.32, dur: 1.04, col: 0xffe2a8 },
{ t0: 21.91, x: 20.62, y: 0.13, z: -9.27, dx: -11.34, dy: 11.64, dz: 1.46, len: 1.36, dur: 1.08, col: 0xb8ffb0 },
{ t0: 21.97, x: -21.31, y: 0.76, z: -13.41, dx: 14.96, dy: 15.09, dz: 0.96, len: 1.47, dur: 0.95, col: 0xff9a5c },
{ t0: 22.02, x: 15.87, y: -3.67, z: -18.91, dx: -15.05, dy: 15.55, dz: 0.06, len: 2.30, dur: 1.14, col: 0xff6a5c },
{ t0: 22.12, x: -16.96, y: -0.88, z: -9.40, dx: 14.76, dy: 18.22, dz: -0.03, len: 2.04, dur: 0.91, col: 0xfff6d8 },
{ t0: 22.14, x: 21.25, y: -2.20, z: -16.37, dx: -14.00, dy: 14.69, dz: -0.82, len: 2.36, dur: 1.04, col: 0xff6a5c },
{ t0: 22.15, x: -17.78, y: -1.56, z: -16.18, dx: 16.17, dy: 17.27, dz: 1.02, len: 1.86, dur: 0.92, col: 0xff9a5c },
{ t0: 22.25, x: 14.68, y: -3.21, z: -13.32, dx: -10.71, dy: 17.15, dz: -0.84, len: 1.29, dur: 1.02, col: 0xb8ffb0 },
{ t0: 22.36, x: -13.73, y: -2.77, z: -17.27, dx: 9.17, dy: 13.75, dz: 0.47, len: 1.87, dur: 0.87, col: 0xff6a5c },
{ t0: 22.34, x: 23.66, y: -1.50, z: -10.19, dx: -16.82, dy: 18.70, dz: 0.55, len: 1.55, dur: 0.93, col: 0xb8ffb0 },
{ t0: 22.42, x: -23.42, y: 1.35, z: -18.85, dx: 12.10, dy: 18.26, dz: -0.93, len: 2.15, dur: 1.18, col: 0xffe2a8 },
{ t0: 22.49, x: 16.15, y: -1.23, z: -15.52, dx: -15.38, dy: 16.81, dz: 1.05, len: 1.81, dur: 0.90, col: 0xb8ffb0 },
{ t0: 22.57, x: -22.94, y: 0.50, z: -8.54, dx: 10.50, dy: 13.10, dz: 0.70, len: 1.81, dur: 1.22, col: 0xfff6d8 },
{ t0: 22.62, x: 17.63, y: 0.80, z: -8.24, dx: -15.53, dy: 13.51, dz: 0.97, len: 1.19, dur: 1.18, col: 0xfff6d8 },
{ t0: 22.62, x: -23.71, y: -1.80, z: -16.58, dx: 14.72, dy: 18.49, dz: -0.78, len: 1.84, dur: 1.23, col: 0xffe2a8 },
{ t0: 22.71, x: 23.97, y: -0.20, z: -13.29, dx: -10.46, dy: 16.15, dz: 1.45, len: 1.96, dur: 1.11, col: 0xffe2a8 },
{ t0: 22.78, x: -21.72, y: 0.02, z: -12.91, dx: 12.54, dy: 15.81, dz: -0.84, len: 1.92, dur: 1.15, col: 0xffe2a8 },
{ t0: 22.80, x: 15.43, y: -0.70, z: -18.73, dx: -13.50, dy: 16.01, dz: 1.39, len: 1.42, dur: 0.85, col: 0xff6a5c },
{ t0: 22.91, x: -20.98, y: -0.79, z: -13.26, dx: 16.46, dy: 14.67, dz: 1.44, len: 1.68, dur: 0.84, col: 0xb8ffb0 },
{ t0: 22.94, x: 19.44, y: -2.67, z: -17.93, dx: -13.32, dy: 11.26, dz: 0.30, len: 2.23, dur: 1.17, col: 0xffe2a8 },
{ t0: 23.00, x: -21.71, y: 1.98, z: -12.31, dx: 14.46, dy: 17.88, dz: -1.26, len: 1.80, dur: 1.11, col: 0xff9a5c },
{ t0: 23.08, x: 19.52, y: 1.96, z: -17.73, dx: -16.57, dy: 12.75, dz: 0.01, len: 1.16, dur: 0.97, col: 0xb8ffb0 },
{ t0: 23.05, x: -13.48, y: -1.03, z: -8.66, dx: 10.67, dy: 12.27, dz: -0.57, len: 1.68, dur: 0.95, col: 0xfff6d8 },
{ t0: 23.14, x: 14.10, y: -0.88, z: -16.34, dx: -15.05, dy: 14.30, dz: -1.19, len: 1.76, dur: 1.10, col: 0xff9a5c },
{ t0: 23.26, x: -19.59, y: -2.82, z: -16.83, dx: 11.93, dy: 15.58, dz: -0.55, len: 2.23, dur: 0.84, col: 0xfff6d8 },
{ t0: 23.32, x: 14.09, y: 1.95, z: -16.05, dx: -11.31, dy: 11.36, dz: -0.44, len: 1.70, dur: 1.08, col: 0xffe2a8 },
{ t0: 23.37, x: -17.58, y: 1.42, z: -12.93, dx: 9.70, dy: 13.38, dz: 0.62, len: 2.32, dur: 0.84, col: 0xfff6d8 },
{ t0: 23.38, x: 16.93, y: -0.89, z: -13.16, dx: -12.54, dy: 15.93, dz: 0.09, len: 2.38, dur: 0.96, col: 0xb8ffb0 },
{ t0: 23.48, x: -19.41, y: 1.97, z: -17.24, dx: 15.43, dy: 13.14, dz: 0.35, len: 2.15, dur: 0.85, col: 0xfff6d8 },
{ t0: 23.45, x: 17.34, y: -3.40, z: -11.65, dx: -9.61, dy: 12.72, dz: -1.08, len: 1.91, dur: 1.24, col: 0xff9a5c },
{ t0: 23.52, x: -16.23, y: 0.86, z: -8.58, dx: 10.91, dy: 17.39, dz: -0.98, len: 1.45, dur: 1.21, col: 0xff9a5c },
{ t0: 23.61, x: 15.48, y: 0.42, z: -15.99, dx: -11.42, dy: 18.51, dz: -1.49, len: 2.30, dur: 0.94, col: 0xff6a5c },
{ t0: 23.62, x: -13.18, y: -3.69, z: -11.34, dx: 14.75, dy: 18.74, dz: 1.07, len: 1.55, dur: 1.08, col: 0xb8ffb0 },
{ t0: 23.70, x: 23.70, y: 0.67, z: -8.94, dx: -12.42, dy: 17.57, dz: 1.38, len: 1.86, dur: 0.94, col: 0xff9a5c },
{ t0: 23.81, x: -17.20, y: 1.69, z: -16.76, dx: 10.17, dy: 18.00, dz: -1.39, len: 1.71, dur: 0.88, col: 0xfff6d8 },
{ t0: 23.87, x: 23.34, y: -3.05, z: -14.08, dx: -14.26, dy: 14.30, dz: -0.72, len: 1.63, dur: 1.24, col: 0xff9a5c },
{ t0: 23.86, x: -18.47, y: -2.47, z: -18.79, dx: 9.22, dy: 15.15, dz: 0.55, len: 2.34, dur: 1.07, col: 0xff6a5c },
{ t0: 23.90, x: 23.59, y: -3.71, z: -9.23, dx: -16.67, dy: 12.71, dz: -0.14, len: 1.53, dur: 1.18, col: 0xfff6d8 },
{ t0: 23.97, x: -19.82, y: -0.33, z: -18.67, dx: 11.44, dy: 17.67, dz: 0.67, len: 1.32, dur: 1.13, col: 0xffe2a8 },
{ t0: 24.06, x: 21.86, y: -1.43, z: -8.33, dx: -9.05, dy: 11.87, dz: 0.52, len: 1.43, dur: 1.18, col: 0xff6a5c },
{ t0: 24.08, x: -23.04, y: -1.00, z: -17.77, dx: 11.14, dy: 13.55, dz: 0.44, len: 2.06, dur: 1.17, col: 0xffe2a8 },
{ t0: 24.16, x: 19.72, y: -2.76, z: -15.23, dx: -11.64, dy: 14.81, dz: 0.76, len: 1.34, dur: 0.94, col: 0xb8ffb0 },
{ t0: 24.28, x: -15.69, y: -0.47, z: -17.23, dx: 9.83, dy: 13.93, dz: -0.70, len: 1.19, dur: 1.24, col: 0xff9a5c },
{ t0: 24.33, x: 23.88, y: 1.48, z: -14.09, dx: -14.21, dy: 11.81, dz: 0.05, len: 1.19, dur: 0.96, col: 0xb8ffb0 },
{ t0: 24.37, x: -15.00, y: -0.95, z: -13.08, dx: 11.98, dy: 15.22, dz: -0.53, len: 1.78, dur: 0.78, col: 0xff6a5c },
{ t0: 24.37, x: 15.94, y: -1.01, z: -15.93, dx: -14.30, dy: 16.87, dz: 0.61, len: 1.79, dur: 0.95, col: 0xffe2a8 },
];
const VILLAGES_FAR = [
{ name: 'Schmallenberg', x: 8.54, z: 2.27, rad: 3.48, lights: 29, warm: 0.85, spire: 1.56 },
{ name: 'Winterberg', x: -2.89, z: -22.00, rad: 4.55, lights: 22, warm: 0.56, spire: 1.20 },
{ name: 'Meschede', x: 22.70, z: 7.82, rad: 2.37, lights: 22, warm: 0.99, spire: 0.90 },
{ name: 'Arnsberg', x: 7.39, z: -29.64, rad: 5.09, lights: 27, warm: 0.63, spire: 0.98 },
{ name: 'Brilon', x: 15.31, z: 4.40, rad: 3.43, lights: 31, warm: 0.99, spire: 1.45 },
{ name: 'Olsberg', x: -3.78, z: -15.22, rad: 2.37, lights: 29, warm: 0.58, spire: 0.72 },
{ name: 'Bestwig', x: 32.74, z: 9.30, rad: 2.25, lights: 27, warm: 0.85, spire: 0.93 },
{ name: 'Eslohe', x: -32.40, z: 2.12, rad: 4.53, lights: 33, warm: 0.60, spire: 1.26 },
{ name: 'Finnentrop', x: 32.52, z: 6.29, rad: 4.72, lights: 18, warm: 0.88, spire: 1.20 },
{ name: 'Attendorn', x: -33.09, z: -11.28, rad: 4.20, lights: 16, warm: 0.81, spire: 1.14 },
{ name: 'Lennestadt', x: 3.74, z: -4.12, rad: 4.52, lights: 26, warm: 0.63, spire: 0.84 },
{ name: 'Kirchhundem', x: -12.20, z: -14.46, rad: 4.71, lights: 22, warm: 0.75, spire: 1.39 },
{ name: 'Hilchenbach', x: -20.81, z: -13.10, rad: 4.13, lights: 15, warm: 0.96, spire: 0.71 },
{ name: 'Erndtebruck', x: 25.64, z: -6.54, rad: 4.76, lights: 22, warm: 0.81, spire: 0.93 },
{ name: 'Bad Berleburg', x: -6.12, z: -10.87, rad: 3.98, lights: 20, warm: 0.58, spire: 1.16 },
{ name: 'Hallernberg', x: -1.04, z: 5.96, rad: 4.02, lights: 32, warm: 0.69, spire: 1.29 },
{ name: 'Medebach', x: -32.20, z: -14.27, rad: 2.77, lights: 25, warm: 0.71, spire: 1.24 },
{ name: 'Marsberg', x: 12.31, z: 8.80, rad: 2.34, lights: 22, warm: 0.95, spire: 1.40 },
];
const MIST_LAYERS = [
{ x: -26.70, y: 1.13, z: -17.13, w: 14.66, h: 2.38, spd: 0.106, ph: 2.32, amp: 0.63, op: 0.51, warm: 1 },
{ x: -0.94, y: 0.28, z: -6.80, w: 14.04, h: 2.66, spd: 0.126, ph: 2.06, amp: 1.24, op: 0.28, warm: 0 },
{ x: -15.63, y: 0.41, z: 3.98, w: 9.90, h: 2.62, spd: 0.072, ph: 4.13, amp: 1.02, op: 0.42, warm: 0 },
{ x: 10.19, y: 3.19, z: -12.87, w: 9.05, h: 2.40, spd: 0.096, ph: 3.29, amp: 1.02, op: 0.59, warm: 1 },
{ x: 14.06, y: 2.07, z: 5.84, w: 10.66, h: 1.33, spd: 0.155, ph: 1.45, amp: 1.26, op: 0.26, warm: 0 },
{ x: 4.44, y: 2.05, z: -3.87, w: 14.77, h: 1.25, spd: 0.169, ph: 4.70, amp: 1.42, op: 0.50, warm: 0 },
{ x: 4.72, y: 0.42, z: -2.63, w: 15.13, h: 1.25, spd: 0.175, ph: 0.96, amp: 0.62, op: 0.61, warm: 1 },
{ x: 4.41, y: 0.69, z: -19.19, w: 15.34, h: 2.24, spd: 0.084, ph: 5.63, amp: 0.59, op: 0.55, warm: 0 },
{ x: -9.11, y: 0.77, z: -0.39, w: 23.22, h: 1.69, spd: 0.088, ph: 0.10, amp: 0.75, op: 0.61, warm: 0 },
{ x: -2.94, y: 2.83, z: -24.78, w: 23.17, h: 2.46, spd: 0.164, ph: 4.89, amp: 1.02, op: 0.56, warm: 1 },
{ x: 23.76, y: 3.08, z: -12.73, w: 12.94, h: 1.94, spd: 0.097, ph: 3.54, amp: 1.37, op: 0.47, warm: 0 },
{ x: 22.33, y: 1.86, z: 0.46, w: 21.95, h: 2.10, spd: 0.163, ph: 4.38, amp: 1.19, op: 0.59, warm: 0 },
{ x: -1.20, y: 3.28, z: -13.41, w: 11.56, h: 2.68, spd: 0.113, ph: 3.45, amp: 1.49, op: 0.30, warm: 1 },
{ x: -17.49, y: 3.08, z: -13.41, w: 9.44, h: 2.30, spd: 0.148, ph: 2.62, amp: 0.81, op: 0.34, warm: 0 },
{ x: -9.60, y: 1.65, z: 5.42, w: 18.64, h: 2.69, spd: 0.061, ph: 2.52, amp: 1.61, op: 0.61, warm: 0 },
{ x: -7.55, y: 2.03, z: 0.57, w: 10.95, h: 2.96, spd: 0.071, ph: 3.98, amp: 0.81, op: 0.28, warm: 1 },
{ x: 25.21, y: 2.16, z: -9.22, w: 13.91, h: 2.08, spd: 0.074, ph: 4.82, amp: 1.57, op: 0.53, warm: 0 },
{ x: -24.22, y: 1.16, z: -1.65, w: 15.71, h: 2.04, spd: 0.177, ph: 5.09, amp: 1.68, op: 0.53, warm: 0 },
{ x: 19.68, y: 0.31, z: 0.36, w: 17.68, h: 1.57, spd: 0.196, ph: 0.39, amp: 0.65, op: 0.27, warm: 1 },
{ x: -22.08, y: 0.78, z: -10.00, w: 19.72, h: 2.45, spd: 0.136, ph: 0.07, amp: 0.96, op: 0.42, warm: 0 },
{ x: -9.22, y: 1.37, z: -18.48, w: 20.99, h: 2.48, spd: 0.179, ph: 2.20, amp: 1.74, op: 0.24, warm: 0 },
{ x: 2.89, y: 2.39, z: 4.12, w: 16.85, h: 2.49, spd: 0.125, ph: 2.50, amp: 1.24, op: 0.41, warm: 1 },
{ x: -1.33, y: 2.47, z: -11.45, w: 18.42, h: 1.43, spd: 0.111, ph: 3.92, amp: 0.95, op: 0.35, warm: 0 },
{ x: -11.09, y: 0.60, z: -13.02, w: 13.13, h: 2.03, spd: 0.183, ph: 0.15, amp: 0.55, op: 0.40, warm: 0 },
{ x: 16.75, y: 2.56, z: -21.89, w: 15.35, h: 1.69, spd: 0.104, ph: 5.71, amp: 1.13, op: 0.43, warm: 1 },
{ x: -12.10, y: 1.68, z: 2.56, w: 16.16, h: 1.25, spd: 0.161, ph: 1.33, amp: 1.47, op: 0.27, warm: 0 },
{ x: 19.61, y: 1.00, z: -15.38, w: 20.97, h: 2.86, spd: 0.114, ph: 5.26, amp: 1.38, op: 0.43, warm: 0 },
{ x: -5.18, y: 2.84, z: -15.01, w: 16.59, h: 2.72, spd: 0.156, ph: 5.79, amp: 0.93, op: 0.51, warm: 1 },
{ x: 4.53, y: 2.92, z: -23.10, w: 19.65, h: 1.86, spd: 0.087, ph: 6.07, amp: 0.57, op: 0.46, warm: 0 },
{ x: 12.96, y: 3.26, z: -0.15, w: 11.75, h: 2.00, spd: 0.150, ph: 1.42, amp: 1.09, op: 0.26, warm: 0 },
{ x: 24.48, y: 0.54, z: -17.78, w: 10.40, h: 1.78, spd: 0.069, ph: 3.30, amp: 0.73, op: 0.44, warm: 1 },
{ x: -21.75, y: 1.41, z: -14.62, w: 14.07, h: 2.76, spd: 0.150, ph: 0.14, amp: 1.43, op: 0.47, warm: 0 },
{ x: -10.02, y: 2.19, z: 2.41, w: 20.89, h: 2.77, spd: 0.172, ph: 5.81, amp: 0.76, op: 0.26, warm: 0 },
{ x: 4.16, y: 2.90, z: 1.54, w: 17.00, h: 2.14, spd: 0.164, ph: 3.35, amp: 0.56, op: 0.54, warm: 1 },
{ x: 5.10, y: 2.74, z: 4.18, w: 13.86, h: 2.72, spd: 0.075, ph: 4.31, amp: 1.26, op: 0.28, warm: 0 },
{ x: -26.27, y: 2.10, z: -0.87, w: 13.50, h: 1.52, spd: 0.180, ph: 5.18, amp: 1.00, op: 0.40, warm: 0 },
{ x: 23.56, y: 3.09, z: -4.81, w: 12.40, h: 1.17, spd: 0.100, ph: 0.32, amp: 1.23, op: 0.27, warm: 1 },
{ x: 4.41, y: 2.66, z: -23.48, w: 14.41, h: 2.10, spd: 0.195, ph: 2.31, amp: 1.36, op: 0.31, warm: 0 },
{ x: -24.06, y: 1.43, z: -12.43, w: 14.52, h: 2.65, spd: 0.144, ph: 1.68, amp: 0.69, op: 0.45, warm: 0 },
{ x: -26.38, y: 1.39, z: -16.40, w: 20.91, h: 2.84, spd: 0.144, ph: 1.88, amp: 1.58, op: 0.38, warm: 1 },
{ x: -0.25, y: 1.81, z: -5.25, w: 20.34, h: 2.69, spd: 0.157, ph: 4.68, amp: 1.75, op: 0.31, warm: 0 },
{ x: -28.40, y: 1.56, z: -15.12, w: 23.27, h: 2.14, spd: 0.188, ph: 0.56, amp: 1.43, op: 0.28, warm: 0 },
{ x: -29.08, y: 2.88, z: -5.73, w: 21.16, h: 2.88, spd: 0.109, ph: 4.91, amp: 1.24, op: 0.43, warm: 1 },
{ x: -12.98, y: 2.69, z: -10.32, w: 16.82, h: 1.58, spd: 0.098, ph: 3.74, amp: 1.06, op: 0.46, warm: 0 },
{ x: 14.28, y: 2.30, z: -3.98, w: 20.45, h: 2.77, spd: 0.129, ph: 5.65, amp: 1.45, op: 0.40, warm: 0 },
{ x: -2.03, y: 2.61, z: -14.21, w: 22.31, h: 2.19, spd: 0.191, ph: 1.20, amp: 1.15, op: 0.35, warm: 1 },
{ x: -10.20, y: 2.12, z: -7.01, w: 20.36, h: 2.14, spd: 0.143, ph: 1.05, amp: 1.37, op: 0.45, warm: 0 },
{ x: -20.70, y: 3.18, z: -8.48, w: 9.29, h: 1.23, spd: 0.159, ph: 2.59, amp: 0.98, op: 0.44, warm: 0 },
];
const HORIZON_PINES = [
{ x: -31.66, z: -25.64, h: 7.25, w: 0.98, shade: 0, snow: 1, lean: -0.013 },
{ x: 18.82, z: -14.71, h: 3.37, w: 1.67, shade: 1, snow: 0, lean: 0.008 },
{ x: -40.43, z: -22.32, h: 5.19, w: 1.25, shade: 2, snow: 1, lean: -0.017 },
{ x: 37.13, z: -25.03, h: 3.88, w: 1.70, shade: 0, snow: 0, lean: 0.018 },
{ x: 4.44, z: -14.72, h: 3.65, w: 1.18, shade: 1, snow: 1, lean: 0.002 },
{ x: 31.64, z: -15.53, h: 6.29, w: 1.45, shade: 2, snow: 0, lean: -0.022 },
{ x: 14.19, z: -26.44, h: 6.65, w: 1.58, shade: 0, snow: 1, lean: -0.015 },
{ x: -13.26, z: -18.67, h: 3.44, w: 0.98, shade: 1, snow: 0, lean: -0.006 },
{ x: -30.77, z: -24.20, h: 5.38, w: 1.44, shade: 2, snow: 1, lean: 0.012 },
{ x: 4.30, z: -22.73, h: 3.58, w: 0.86, shade: 0, snow: 0, lean: 0.017 },
{ x: 27.00, z: -19.18, h: 5.63, w: 0.87, shade: 1, snow: 1, lean: 0.017 },
{ x: -11.79, z: -13.98, h: 4.16, w: 1.38, shade: 2, snow: 0, lean: -0.006 },
{ x: 26.29, z: -28.05, h: 7.31, w: 1.30, shade: 0, snow: 1, lean: -0.013 },
{ x: -28.19, z: -14.22, h: 6.22, w: 1.05, shade: 1, snow: 0, lean: -0.020 },
{ x: -40.15, z: -15.16, h: 3.56, w: 1.08, shade: 2, snow: 1, lean: -0.012 },
{ x: 4.81, z: -23.74, h: 4.20, w: 1.59, shade: 0, snow: 0, lean: -0.034 },
{ x: -41.58, z: -22.79, h: 4.12, w: 1.39, shade: 1, snow: 1, lean: 0.021 },
{ x: 12.23, z: -25.20, h: 3.01, w: 1.45, shade: 2, snow: 0, lean: -0.015 },
{ x: 18.87, z: -18.93, h: 4.75, w: 1.37, shade: 0, snow: 1, lean: -0.029 },
{ x: -3.68, z: -19.76, h: 6.57, w: 1.32, shade: 1, snow: 0, lean: 0.026 },
{ x: 3.66, z: -24.74, h: 5.02, w: 1.13, shade: 2, snow: 1, lean: 0.011 },
{ x: -40.52, z: -29.75, h: 7.40, w: 0.92, shade: 0, snow: 0, lean: -0.019 },
{ x: -15.03, z: -20.49, h: 6.66, w: 0.92, shade: 1, snow: 1, lean: 0.022 },
{ x: -12.30, z: -25.10, h: 3.00, w: 1.04, shade: 2, snow: 0, lean: 0.016 },
{ x: 4.94, z: -28.52, h: 3.75, w: 1.09, shade: 0, snow: 1, lean: -0.017 },
{ x: 24.14, z: -24.13, h: 3.38, w: 1.05, shade: 1, snow: 0, lean: -0.006 },
{ x: 20.05, z: -18.82, h: 5.38, w: 1.06, shade: 2, snow: 1, lean: -0.028 },
{ x: 8.31, z: -13.10, h: 5.61, w: 1.02, shade: 0, snow: 0, lean: -0.002 },
{ x: -31.06, z: -13.34, h: 4.33, w: 1.40, shade: 1, snow: 1, lean: 0.022 },
{ x: -41.38, z: -29.19, h: 5.80, w: 1.03, shade: 2, snow: 0, lean: 0.008 },
{ x: -32.92, z: -20.13, h: 5.88, w: 1.11, shade: 0, snow: 1, lean: 0.026 },
{ x: -2.01, z: -26.56, h: 3.70, w: 1.05, shade: 1, snow: 0, lean: -0.004 },
{ x: -39.49, z: -24.91, h: 5.26, w: 1.22, shade: 2, snow: 1, lean: 0.020 },
{ x: 36.78, z: -26.58, h: 3.60, w: 1.29, shade: 0, snow: 0, lean: -0.029 },
{ x: -1.86, z: -14.30, h: 2.74, w: 1.11, shade: 1, snow: 1, lean: 0.019 },
{ x: 27.51, z: -22.68, h: 3.55, w: 1.64, shade: 2, snow: 0, lean: -0.003 },
{ x: -35.75, z: -17.41, h: 4.40, w: 1.35, shade: 0, snow: 1, lean: 0.006 },
{ x: -29.22, z: -17.30, h: 4.04, w: 1.59, shade: 1, snow: 0, lean: 0.030 },
{ x: -39.93, z: -13.71, h: 3.36, w: 1.52, shade: 2, snow: 1, lean: -0.017 },
{ x: -34.19, z: -20.10, h: 4.31, w: 1.60, shade: 0, snow: 0, lean: -0.030 },
{ x: 16.30, z: -29.73, h: 6.90, w: 1.00, shade: 1, snow: 1, lean: -0.006 },
{ x: -14.33, z: -16.38, h: 6.42, w: 1.29, shade: 2, snow: 0, lean: 0.018 },
{ x: 1.76, z: -24.14, h: 6.50, w: 1.39, shade: 0, snow: 1, lean: -0.023 },
{ x: 38.30, z: -25.42, h: 5.69, w: 1.05, shade: 1, snow: 0, lean: 0.024 },
{ x: -39.36, z: -21.02, h: 4.61, w: 1.46, shade: 2, snow: 1, lean: 0.007 },
{ x: 33.69, z: -22.70, h: 4.42, w: 1.23, shade: 0, snow: 0, lean: -0.035 },
{ x: -28.32, z: -19.80, h: 3.49, w: 1.34, shade: 1, snow: 1, lean: 0.023 },
{ x: 24.29, z: -21.86, h: 5.72, w: 1.41, shade: 2, snow: 0, lean: 0.020 },
{ x: -2.24, z: -20.99, h: 6.82, w: 0.87, shade: 0, snow: 1, lean: -0.015 },
{ x: -35.60, z: -19.93, h: 4.41, w: 1.28, shade: 1, snow: 0, lean: -0.005 },
{ x: -38.04, z: -28.55, h: 7.09, w: 1.09, shade: 2, snow: 1, lean: -0.013 },
{ x: 34.08, z: -18.11, h: 6.72, w: 1.09, shade: 0, snow: 0, lean: 0.025 },
{ x: 36.35, z: -27.01, h: 6.02, w: 1.58, shade: 1, snow: 1, lean: -0.019 },
{ x: 20.63, z: -26.27, h: 5.02, w: 1.62, shade: 2, snow: 0, lean: -0.004 },
{ x: -21.22, z: -19.51, h: 6.26, w: 1.06, shade: 0, snow: 1, lean: -0.021 },
{ x: 31.81, z: -23.16, h: 4.55, w: 1.15, shade: 1, snow: 0, lean: 0.015 },
{ x: -9.80, z: -16.18, h: 4.36, w: 1.56, shade: 2, snow: 1, lean: -0.027 },
{ x: -23.40, z: -22.94, h: 3.80, w: 1.37, shade: 0, snow: 0, lean: -0.031 },
{ x: -7.88, z: -23.34, h: 4.73, w: 1.67, shade: 1, snow: 1, lean: -0.026 },
{ x: -17.05, z: -26.76, h: 3.35, w: 1.06, shade: 2, snow: 0, lean: -0.020 },
{ x: 27.09, z: -24.49, h: 5.95, w: 1.24, shade: 0, snow: 1, lean: 0.014 },
{ x: 24.20, z: -22.10, h: 4.45, w: 1.00, shade: 1, snow: 0, lean: -0.019 },
{ x: 40.47, z: -23.34, h: 3.05, w: 1.67, shade: 2, snow: 1, lean: 0.030 },
{ x: 24.45, z: -29.51, h: 7.56, w: 1.28, shade: 0, snow: 0, lean: 0.002 },
{ x: -8.46, z: -18.49, h: 3.93, w: 1.57, shade: 1, snow: 1, lean: 0.017 },
{ x: 35.38, z: -14.56, h: 3.08, w: 1.49, shade: 2, snow: 0, lean: -0.003 },
{ x: 26.21, z: -21.37, h: 6.31, w: 0.89, shade: 0, snow: 1, lean: 0.015 },
{ x: 35.94, z: -27.92, h: 3.50, w: 0.83, shade: 1, snow: 0, lean: -0.008 },
{ x: 4.56, z: -14.40, h: 5.58, w: 1.62, shade: 2, snow: 1, lean: -0.016 },
{ x: 1.33, z: -16.72, h: 3.15, w: 1.53, shade: 0, snow: 0, lean: -0.029 },
{ x: 25.63, z: -14.11, h: 5.85, w: 0.82, shade: 1, snow: 1, lean: 0.035 },
{ x: 19.52, z: -13.07, h: 6.20, w: 1.45, shade: 2, snow: 0, lean: 0.029 },
];
const DAWN_HILLS = [
{ x: -46.62, y: -1.24, z: -37.63, sx: 6.76, sy: 4.20, near: 0 },
{ x: -40.52, y: -0.79, z: -37.37, sx: 9.09, sy: 1.95, near: 1 },
{ x: -32.49, y: 0.13, z: -36.61, sx: 9.94, sy: 2.49, near: 0 },
{ x: -26.66, y: -0.73, z: -29.71, sx: 12.49, sy: 3.86, near: 1 },
{ x: -21.61, y: -1.27, z: -29.63, sx: 9.49, sy: 3.23, near: 0 },
{ x: -16.75, y: 0.25, z: -28.28, sx: 9.12, sy: 3.47, near: 1 },
{ x: -10.82, y: -0.92, z: -28.70, sx: 8.05, sy: 3.06, near: 0 },
{ x: -4.30, y: 0.13, z: -33.50, sx: 9.89, sy: 3.97, near: 1 },
{ x: 1.52, y: -0.27, z: -28.50, sx: 7.93, sy: 3.93, near: 0 },
{ x: 9.78, y: -0.72, z: -30.47, sx: 6.45, sy: 2.43, near: 1 },
{ x: 13.57, y: -0.51, z: -28.16, sx: 8.56, sy: 4.16, near: 0 },
{ x: 22.09, y: 0.22, z: -35.96, sx: 11.54, sy: 2.17, near: 1 },
{ x: 28.22, y: -0.22, z: -29.52, sx: 11.07, sy: 1.87, near: 0 },
{ x: 33.75, y: 0.03, z: -29.38, sx: 11.46, sy: 3.36, near: 1 },
{ x: 38.30, y: -0.89, z: -33.09, sx: 6.84, sy: 2.12, near: 0 },
{ x: 45.43, y: -0.61, z: -32.97, sx: 8.72, sy: 3.21, near: 1 },
];
const DAWN_RAYS = [
{ ang: -0.948, len: 13.72, w: 0.59, op: 0.146, ph: 4.84 },
{ ang: -0.821, len: 24.78, w: 0.64, op: 0.109, ph: 1.85 },
{ ang: -0.741, len: 16.84, w: 1.11, op: 0.120, ph: 4.14 },
{ ang: -0.669, len: 19.59, w: 1.10, op: 0.085, ph: 3.02 },
{ ang: -0.561, len: 15.35, w: 0.83, op: 0.058, ph: 2.89 },
{ ang: -0.461, len: 16.53, w: 0.79, op: 0.126, ph: 2.44 },
{ ang: -0.358, len: 18.59, w: 1.35, op: 0.127, ph: 5.24 },
{ ang: -0.273, len: 13.19, w: 0.52, op: 0.059, ph: 6.08 },
{ ang: -0.161, len: 13.63, w: 0.69, op: 0.152, ph: 6.01 },
{ ang: -0.034, len: 15.33, w: 1.10, op: 0.140, ph: 1.37 },
{ ang: 0.055, len: 24.75, w: 0.62, op: 0.116, ph: 0.20 },
{ ang: 0.134, len: 15.09, w: 1.65, op: 0.055, ph: 1.37 },
{ ang: 0.229, len: 24.05, w: 1.10, op: 0.156, ph: 5.05 },
{ ang: 0.369, len: 25.79, w: 0.96, op: 0.079, ph: 2.97 },
{ ang: 0.433, len: 24.81, w: 1.53, op: 0.118, ph: 5.44 },
{ ang: 0.555, len: 22.92, w: 1.05, op: 0.135, ph: 1.90 },
{ ang: 0.675, len: 24.53, w: 0.74, op: 0.116, ph: 4.36 },
{ ang: 0.761, len: 20.28, w: 0.78, op: 0.119, ph: 5.06 },
{ ang: 0.827, len: 16.77, w: 0.73, op: 0.067, ph: 6.22 },
{ ang: 0.942, len: 16.29, w: 1.59, op: 0.050, ph: 2.26 },
];
const MAP_PINS = [
{ name: 'Berlin', x: 3.55, y: 2.05, major: 1, col: 1 },
{ name: 'Hamburg', x: 0.25, y: 3.05, major: 0, col: 1 },
{ name: 'Hanover', x: -0.05, y: 1.65, major: 0, col: 0 },
{ name: 'Cologne', x: -2.15, y: 0.45, major: 0, col: 0 },
{ name: 'Frankfurt', x: -1.25, y: -0.95, major: 0, col: 0 },
{ name: 'Leipzig', x: 2.45, y: 0.55, major: 0, col: 0 },
{ name: 'Dresden', x: 3.95, y: -0.05, major: 0, col: 1 },
{ name: 'Munich', x: 1.25, y: -2.65, major: 0, col: 0 },
{ name: 'Nuremberg', x: 0.95, y: -1.25, major: 0, col: 1 },
{ name: 'Stuttgart', x: -0.85, y: -2.25, major: 0, col: 0 },
{ name: 'Bremen', x: -0.65, y: 2.65, major: 0, col: 0 },
{ name: 'Kassel', x: -0.35, y: 0.45, major: 0, col: 1 },
{ name: 'Dortmund', x: -1.95, y: 1.05, major: 0, col: 0 },
{ name: 'Essen', x: -2.35, y: 0.95, major: 0, col: 0 },
{ name: 'Magdeburg', x: 1.85, y: 1.85, major: 0, col: 1 },
{ name: 'Potsdam', x: 3.05, y: 1.75, major: 0, col: 0 },
{ name: 'Bielefeld', x: -1.05, y: 1.85, major: 0, col: 1 },
{ name: 'Wurzburg', x: 0.15, y: -1.45, major: 0, col: 0 },
{ name: 'Regensburg', x: 2.15, y: -2.05, major: 0, col: 0 },
{ name: 'Chemnitz', x: 3.15, y: 0.15, major: 0, col: 1 },
];
const skyGroup = grp(scene, STAGE.SKY, 0, 0, 'skyGroup');
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(88, 36, 20), BASIC(0x9fb4e2, { map: TEX.nightSky, side: THREE.BackSide, fog: false, depthWrite: false }));
skyDome.position.set(0, 10, -16);
skyDome.renderOrder = -12;
skyGroup.add(skyDome);
const skyBackdrop = pln(skyGroup, 128, 74, 0, 13, -42, MATS.nightSky, { cast: false, recv: false });
skyBackdrop.renderOrder = -11;
const skyLeft = pln(skyGroup, 84, 66, -40, 12, -24, MATS.nightSkySide, { cast: false, recv: false, ry: 0.62 });
skyLeft.renderOrder = -11;
const skyRight = pln(skyGroup, 84, 66, 40, 12, -24, MATS.nightSkySide, { cast: false, recv: false, ry: -0.62 });
skyRight.renderOrder = -11;
const skyTop = pln(skyGroup, 110, 60, 0, 38, -18, MATS.nightSkySide, { cast: false, recv: false, rx: 1.05 });
skyTop.renderOrder = -11;
const skyHorizonGlow = envGlow(skyGroup, 0, -3.5, -40, 86, 0x4a639e, 0.34, { sy: 0.30, renderOrder: -9 });
const starLayerA = pointsSys(skyGroup, 1500, { size: 0.16, color: 0xe8efff, opacity: 0.9, blending: THREE.AdditiveBlending, renderOrder: -8 });
const starLayerB = pointsSys(skyGroup, 800, { size: 0.30, color: 0xfff0d0, opacity: 0.75, blending: THREE.AdditiveBlending, renderOrder: -8 });
starLayerA.mat.fog = false;
starLayerB.mat.fog = false;
{
  const rA = rng(2201);
  for (let i = 0; i < starLayerA.count; i++) {
    const a = rand(rA, -1.25, 1.25), e = Math.pow(rA(), 0.75) * 1.25 - 0.18, rad = rand(rA, 52, 76);
    starLayerA.pos[i * 3] = Math.sin(a) * Math.cos(e) * rad;
    starLayerA.pos[i * 3 + 1] = 9 + Math.sin(e) * rad * 0.72;
    starLayerA.pos[i * 3 + 2] = -Math.cos(a) * Math.cos(e) * rad - 6;
  }
  starLayerA.attr.needsUpdate = true;
  const rB = rng(2202);
  for (let i = 0; i < starLayerB.count; i++) {
    const a = rand(rB, -1.1, 1.1), e = Math.pow(rB(), 0.8) * 1.15 - 0.12, rad = rand(rB, 46, 68);
    starLayerB.pos[i * 3] = Math.sin(a) * Math.cos(e) * rad;
    starLayerB.pos[i * 3 + 1] = 9 + Math.sin(e) * rad * 0.72;
    starLayerB.pos[i * 3 + 2] = -Math.cos(a) * Math.cos(e) * rad - 6;
  }
  starLayerB.attr.needsUpdate = true;
}
const brightStarMeshes = BRIGHT_STARS.map((s) => {
  const m = envGlow(skyGroup, s.x, s.y, s.z, s.s, s.col, 0.85, { renderOrder: -7 });
  return { mesh: m, base: s.s, ph: s.ph, spd: s.spd };
});
const CONSTELLATIONS = [
  { name: 'Ursa Major', x: -24, y: 23.5, pts: [[0, 0], [1.8, 0.7], [3.6, 0.9], [5.2, 0.4], [6.4, 1.6], [8.2, 1.9], [9.6, 2.9]] },
  { name: 'Cassiopeia', x: 15, y: 26.5, pts: [[0, 0], [1.7, 1.5], [3.5, 0.4], [5.3, 1.9], [7.1, 0.8]] },
  { name: 'Orion', x: 19, y: 13.5, pts: [[0, 4.6], [3.4, 4.9], [1.2, 2.4], [1.8, 2.2], [2.4, 2.0], [0.4, -0.4], [3.2, -0.1]] },
  { name: 'Cygnus', x: -8, y: 27.5, pts: [[0, 3.6], [0.4, 1.8], [0.7, 0], [-2.6, 1.4], [3.6, 1.7], [0.9, -2.2]] },
  { name: 'Lyra', x: 6, y: 24.5, pts: [[0, 2.2], [1.5, 0.8], [2.6, -0.8], [1.1, -1.5], [0.1, -0.2], [0, 2.2]] },
  { name: 'Perseus', x: -31, y: 17.5, pts: [[0, 3.4], [1.6, 2.2], [3.0, 1.1], [4.6, 0.5], [2.2, -0.9], [3.8, -1.9]] },
  { name: 'Andromeda', x: 24, y: 21.5, pts: [[0, 0], [2.0, 0.8], [4.1, 1.5], [6.0, 2.6], [4.4, 0.1], [6.4, -0.6]] },
  { name: 'Gemini', x: -18, y: 10.5, pts: [[0, 4.4], [2.2, 4.7], [0.3, 2.2], [2.4, 2.5], [-0.4, -0.2], [2.0, 0.1]] },
];
const constellationLines = CONSTELLATIONS.map((c) => {
  const pts = c.pts.map(([px, py]) => [c.x + px, c.y + py, -38.5]);
  const ln = envLine(skyGroup, pts, 0x8fb0e8, 0.30, { renderOrder: -7 });
  for (const [px, py] of c.pts) envGlow(skyGroup, c.x + px, c.y + py, -38.4, 0.55, 0xdceaff, 0.8, { renderOrder: -7 });
  return ln;
});
const moonGroup = grp(skyGroup, -13.5, 17.5, -35, 'moon');
const moonHaloOuter = envGlow(moonGroup, 0, 0, -0.6, 27, 0x9dbcf2, 0.30, { renderOrder: -6 });
const moonHaloInner = envGlow(moonGroup, 0, 0, -0.4, 15, 0xdfeaff, 0.48, { renderOrder: -6 });
const moonDisc = envCircle(moonGroup, 3.45, 0, 0, 0, MATS.moon, { seg: 56, renderOrder: -5 });
const moonRim = tor(moonGroup, 3.45, 0.045, 0, 0, 0.03, BASIC(0xeaf2ff, { transparent: true, opacity: 0.65, fog: false }), { cast: false, recv: false });
moonRim.renderOrder = -4;
const moonCraterMeshes = MOON_CRATERS.map((c) => {
  const disc = envCircle(moonGroup, c.r, c.x, c.y, 0.035, BASIC(0x8b96b0, { transparent: true, opacity: c.a * 0.55, fog: false, depthWrite: false }), { seg: 24, renderOrder: -4 });
  const ring = tor(moonGroup, c.r, Math.max(0.018, c.r * 0.10), c.x, c.y, 0.05, BASIC(0xf2f6ff, { transparent: true, opacity: c.a, fog: false, depthWrite: false }), { cast: false, recv: false });
  ring.renderOrder = -4;
  return { disc, ring };
});
const moonShadow = envCircle(moonGroup, 3.30, 1.55, 0.42, 0.07, BASIC(0x101a3e, { transparent: true, opacity: 0.20, fog: false, depthWrite: false }), { seg: 48, renderOrder: -3 });
const moonRayA = pln(moonGroup, 17, 0.55, 0, 0, -0.5, BASIC(0xcfe0ff, { map: softDotTex(), transparent: true, opacity: 0.20, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), { cast: false, recv: false, rz: 0.42 });
const moonRayB = pln(moonGroup, 14, 0.45, 0, 0, -0.5, BASIC(0xcfe0ff, { map: softDotTex(), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), { cast: false, recv: false, rz: -0.85 });
moonRayA.renderOrder = -6;
moonRayB.renderOrder = -6;
const shootingStar = grp(skyGroup, 0, 0, -36, 'shootingStar');
const shootingHead = envGlow(shootingStar, 0, 0, 0, 1.5, 0xffffff, 0.95, { renderOrder: -6 });
const shootingTail = pln(shootingStar, 6.5, 0.30, -3.1, 0.85, 0, BASIC(0xdceaff, { map: softDotTex(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), { cast: false, recv: false, rz: -0.27 });
shootingTail.renderOrder = -6;
shootingStar.visible = false;
const cloudBankGroup = grp(skyGroup, 0, 0, 0, 'cloudBanks');
const cloudBankMeshes = CLOUD_BANKS.map((c, i) => {
  const mat = c.shade === 0 ? MATS.cloudLit : c.shade === 1 ? MATS.cloudSolid : MATS.cloudDark;
  const m = sph(cloudBankGroup, 1, c.x, c.y, c.z, mat, { sx: c.sx, sy: c.sy, sz: c.sz, seg: 14, cast: false, recv: false });
  m.renderOrder = -2 + c.shade;
  let spr = null;
  if (c.spr) {
    spr = sprite(cloudBankGroup, TEX.cloudPuff, c.x, c.y + c.sy * 0.35, c.z + c.sz * 0.55, c.sx * 2.15, c.sy * 2.5, { color: c.shade === 2 ? 0x5d72a8 : 0xa9bde0, opacity: 0.52, renderOrder: 1 });
  }
  return { spec: c, mesh: m, spr, i };
});
const cloudSea = grp(skyGroup, 0, 0, 0, 'cloudSea');
const cloudSeaFloor = pln(cloudSea, 104, 72, 0, -7.35, -11, BASIC(0x5d72a8, { map: TEX.cloudPuff, transparent: true, opacity: 0.40, depthWrite: false }), { cast: false, recv: false, rx: -Math.PI / 2 });
cloudSeaFloor.material.map = TEX.cloudPuff;
cloudSeaFloor.renderOrder = 0;
const cloudSeaMeshes = CLOUD_SEA.map((c, i) => {
  let solid = null;
  if (c.solid) {
    solid = sph(cloudSea, 1, c.x, c.y, c.z, MATS.cloudSolid, { sx: c.sx, sy: c.sy, sz: c.sx * 0.55, seg: 12, cast: false, recv: false });
    solid.renderOrder = 0;
  }
  const spr = sprite(cloudSea, TEX.cloudPuff, c.x, c.y + 0.28, c.z + 0.7, c.sx * 2.3, c.sy * 3.1, { color: 0x8fa5d4, opacity: c.op, renderOrder: 2 });
  return { spec: c, solid, spr, i };
});
const cloudGapGlow = envGlow(cloudSea, 0, -5.6, -4, 17, 0xffc98a, 0.16, { sy: 0.42, renderOrder: 1 });
function updateSkyEnv(t) {
  const on = vis(skyGroup, t, 0, 52);
  if (!on) return;
  starLayerA.mat.opacity = 0.78 + 0.20 * Math.sin(t * 2.3) * Math.sin(t * 0.71 + 1.3);
  starLayerB.mat.opacity = 0.62 + 0.28 * Math.sin(t * 3.7 + 2.1) * Math.sin(t * 0.53);
  starLayerA.mat.size = 0.15 + 0.025 * Math.sin(t * 1.9);
  starLayerB.mat.size = 0.28 + 0.045 * Math.sin(t * 2.6 + 1.0);
  for (const s of brightStarMeshes) {
    const tw = 0.62 + 0.38 * Math.sin(t * s.spd + s.ph);
    s.mesh.material.opacity = 0.38 + 0.52 * tw;
    const sc = s.base * (0.82 + 0.34 * tw);
    s.mesh.scale.set(sc / (s.base * 2.3) * 2.3, sc / (s.base * 2.3) * 2.3, 1);
  }
  for (let i = 0; i < constellationLines.length; i++) constellationLines[i].material.opacity = 0.20 + 0.13 * (0.5 + 0.5 * Math.sin(t * 0.8 + i * 1.7));
  const moonPulse = 0.5 + 0.5 * Math.sin(t * 0.62);
  moonHaloOuter.material.opacity = 0.24 + 0.10 * moonPulse;
  moonHaloInner.material.opacity = 0.42 + 0.12 * moonPulse;
  moonGroup.position.x = -13.5 + Math.sin(t * 0.045) * 0.8;
  moonGroup.position.y = 17.5 + Math.sin(t * 0.031 + 1.2) * 0.45;
  moonShadow.material.opacity = 0.16 + 0.07 * win(t, 36, 51);
  skyHorizonGlow.material.opacity = 0.26 + 0.12 * pulse(t, 20, 24, 30) + 0.10 * pulse(t, 44, 46, 51);
  const shootU = t >= 8.2 && t < 9.4 ? (t - 8.2) / 1.2 : t >= 47.4 && t < 48.5 ? (t - 47.4) / 1.1 : -1;
  shootingStar.visible = shootU >= 0;
  if (shootU >= 0) {
    const baseX = t < 20 ? 18 : -20;
    shootingStar.position.set(baseX - shootU * 17, 25.5 - shootU * 5.2, -36);
    shootingHead.material.opacity = Math.sin(shootU * Math.PI) * 0.95;
    shootingTail.material.opacity = Math.sin(shootU * Math.PI) * 0.55;
  }
  const rush = pulse(t, 39, 44, 51.3);
  for (const c of cloudBankMeshes) {
    const s = c.spec;
    const drift = Math.sin(t * s.spd + s.ph) * s.amp + rush * (s.shade === 2 ? -2.6 : -1.1);
    c.mesh.position.x = s.x + drift;
    c.mesh.position.y = s.y + Math.sin(t * s.spd * 0.7 + s.ph * 1.9) * 0.22 + rush * 1.4;
    if (c.spr) {
      c.spr.position.x = s.x + drift * 1.06;
      c.spr.position.y = s.y + s.sy * 0.35 + Math.sin(t * s.spd * 0.7 + s.ph * 1.9) * 0.22 + rush * 1.4;
      c.spr.material.opacity = 0.40 + 0.16 * (0.5 + 0.5 * Math.sin(t * 0.5 + s.ph));
    }
  }
  for (const c of cloudSeaMeshes) {
    const s = c.spec;
    const drift = Math.sin(t * s.spd + s.ph) * s.amp;
    if (c.solid) {
      c.solid.position.x = s.x + drift;
      c.solid.position.y = s.y + Math.sin(t * s.spd * 1.3 + s.ph) * 0.14 + rush * 2.2;
    }
    c.spr.position.x = s.x + drift * 1.08;
    c.spr.position.y = s.y + 0.28 + Math.sin(t * s.spd * 1.3 + s.ph) * 0.14 + rush * 2.2;
    c.spr.material.opacity = s.op * (0.82 + 0.18 * Math.sin(t * 0.42 + s.ph * 2.0));
  }
  cloudGapGlow.material.opacity = 0.10 + 0.16 * pulse(t, 20, 23.5, 30) + 0.08 * Math.sin(t * 1.7);
  cloudSeaFloor.material.opacity = 0.34 + 0.10 * rush;
}
onFrame(updateSkyEnv);
const searchlights = grp(scene, STAGE.SKY, 0, 0, 'searchlights');
const searchlightUnits = SEARCHLIGHTS.map((s, i) => {
  const pivot = grp(searchlights, s.x, -13.6, s.z, 'searchlight' + i);
  const beamMat = MATS.searchBeam.clone();
  beamMat.opacity = s.op;
  const coreMat = MATS.searchCore.clone();
  coreMat.opacity = s.op * 1.5;
  const beam = cone(pivot, s.rad, s.len, 20, 0, s.len / 2, 0, beamMat, { cast: false, recv: false, rz: Math.PI });
  beam.renderOrder = 7;
  const core = cone(pivot, s.rad * 0.42, s.len * 0.97, 16, 0, s.len * 0.485, 0, coreMat, { cast: false, recv: false, rz: Math.PI });
  core.renderOrder = 8;
  const mouth = envGlow(pivot, 0, 0.35, 0.4, 2.6, 0xeaf4ff, 0.85, { renderOrder: 9 });
  const pool = envGlow(pivot, 0, s.len * 0.92, 0.3, s.rad * 2.5, 0xcfe2ff, 0.20, { sy: 0.62, renderOrder: 7 });
  const base = cyl(pivot, 0.55, 0.78, 0.85, 12, 0, -0.25, 0, MATS.metalDark, { cast: false, recv: false });
  const drum = cyl(pivot, 0.62, 0.62, 0.55, 16, 0, 0.42, 0, MATS.metalPanel, { cast: false, recv: false, rx: Math.PI / 2.6 });
  const lens = envCircle(pivot, 0.50, 0, 0.62, 0.30, BASIC(0xf6fbff, { fog: false }), { seg: 24, rx: -0.55, renderOrder: 9 });
  const crewGlow = envGlow(pivot, 0.9, 0.15, 0.5, 1.1, 0xffc98a, 0.35, { renderOrder: 9 });
  return { spec: s, pivot, beam, core, beamMat, coreMat, mouth, pool, base, drum, lens, crewGlow, i };
});
const flakGroup = grp(scene, STAGE.SKY, 0, 0, 'flakGroup');
const flakBursts = FLAK_BURSTS.map((f, i) => {
  const g = grp(flakGroup, f.x, f.y, f.z, 'flak' + i);
  const flash = sprite(g, softDotTex(), 0, 0, 0.3, f.s * 2.6, f.s * 2.6, { color: 0xffc46a, opacity: 0, blending: THREE.AdditiveBlending, renderOrder: 14 });
  const core = sph(g, f.s * 0.30, 0, 0, 0.25, BASIC(0xffe9b0, { transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }), { seg: 12, cast: false, recv: false });
  core.renderOrder = 14;
  const ring = tor(g, f.s * 0.8, 0.045, 0, 0, 0.2, BASIC(0xffd9a0, { transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }), { cast: false, recv: false });
  ring.renderOrder = 14;
  const puffs = [];
  for (let k = 0; k < 4; k++) {
    const a = f.seed + k * 1.71;
    const puff = sprite(g, smokeTex(), Math.cos(a) * f.s * 0.55, Math.sin(a) * f.s * 0.42, k * 0.08, f.s * 1.7, f.s * 1.45, { color: k % 2 ? 0x454c5a : 0x626b7a, opacity: 0, rz: a, renderOrder: 13 });
    puffs.push({ mesh: puff, dx: Math.cos(a), dy: Math.sin(a) * 0.7 + 0.35, spin: (k % 2 ? -1 : 1) * (0.25 + k * 0.08) });
  }
  const sparks = pointsSys(g, 14, { size: 0.14, color: 0xffd9a0, opacity: 0, blending: THREE.AdditiveBlending, renderOrder: 15 });
  sparks.mat.fog = false;
  const sparkDirs = [];
  const sr = rng(3300 + i * 17);
  for (let k = 0; k < 14; k++) {
    const a = sr() * TAU, sp = rand(sr, 0.8, 2.6);
    sparkDirs.push([Math.cos(a) * sp, Math.sin(a) * sp, rand(sr, -0.3, 0.5)]);
  }
  g.visible = false;
  return { spec: f, group: g, flash, core, ring, puffs, sparks, sparkDirs };
});
const tracerGroup = grp(scene, STAGE.SKY, 0, 0, 'tracerGroup');
const tracerUnits = TRACERS.map((tr, i) => {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(6);
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  const mat = new THREE.LineBasicMaterial({ color: tr.col, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  line.renderOrder = 15;
  tracerGroup.add(line);
  const head = envGlow(tracerGroup, tr.x, tr.y, tr.z, 0.85, tr.col, 0, { renderOrder: 15 });
  const tailGlow = envGlow(tracerGroup, tr.x, tr.y, tr.z, 1.7, tr.col, 0, { renderOrder: 14 });
  return { spec: tr, line, geo, pos, attr, mat, head, tailGlow, i };
});
function updateSearchFlak(t) {
  const searchOn = (t >= 12 && t < 24) || (t >= 20 && t < 30);
  searchlights.visible = searchOn;
  if (searchOn) {
    const fade = envFadeWin(t, 12, 30, 1.1);
    for (const u of searchlightUnits) {
      const s = u.spec;
      const hunt = Math.sin(t * s.spd + s.ph) + 0.45 * Math.sin(t * s.spd * 2.37 + s.ph * 1.9);
      u.pivot.rotation.z = s.tilt + hunt * s.sweep * 0.62;
      u.pivot.rotation.x = Math.sin(t * s.spd * 0.73 + s.ph * 2.4) * 0.10;
      const lock = pulse(t, 20.9, 22.4, 24.2);
      u.pivot.rotation.z = lerp(u.pivot.rotation.z, -s.x * 0.020, lock * 0.55);
      const flick = envFlick(t, s.ph * 7.1, 0.16);
      u.beamMat.opacity = s.op * fade * flick * (1 + lock * 0.55);
      u.coreMat.opacity = s.op * 1.5 * fade * flick * (1 + lock * 0.7);
      u.mouth.material.opacity = 0.85 * fade * flick;
      u.pool.material.opacity = (0.13 + 0.12 * lock) * fade;
      u.crewGlow.material.opacity = 0.30 * fade * envFlick(t, s.ph * 3.3, 0.3);
      u.lens.material.color.setHex(lock > 0.6 ? 0xffffff : 0xdcecfc);
    }
  }
  const flakOn = vis(flakGroup, t, 20.5, 24.6);
  if (flakOn) {
    for (const b of flakBursts) {
      const f = b.spec;
      const age = t - f.t0;
      const alive = age >= 0 && age < f.life;
      b.group.visible = alive;
      if (!alive) continue;
      const u = age / f.life;
      const burst = easeOut(clamp(age / 0.16));
      const flashA = age < 0.22 ? Math.sin(clamp(age / 0.22) * Math.PI) : 0;
      b.flash.material.opacity = flashA * 0.95;
      const fs = f.s * (1.4 + burst * 2.4);
      b.flash.scale.set(fs / (f.s * 2.6), fs / (f.s * 2.6), 1);
      b.core.material.opacity = flashA;
      b.core.scale.setScalar(0.5 + burst * 1.5);
      b.ring.material.opacity = (1 - u) * 0.55 * burst;
      b.ring.scale.setScalar(0.35 + easeOut(u) * 2.3);
      b.group.position.y = f.y + age * 0.55;
      b.group.position.x = f.x + Math.sin(f.seed) * age * 0.4;
      for (const p of b.puffs) {
        p.mesh.position.x = p.dx * f.s * (0.4 + u * 1.15);
        p.mesh.position.y = p.dy * f.s * (0.35 + u * 1.0);
        p.mesh.rotation.z = f.seed + age * p.spin;
        const ps = 0.55 + easeOut(u) * 1.55;
        p.mesh.scale.set(ps, ps, 1);
        p.mesh.material.opacity = Math.sin(clamp(u * 1.12) * Math.PI) * 0.58;
      }
      b.sparks.mat.opacity = (1 - u) * 0.95;
      for (let k = 0; k < 14; k++) {
        const d = b.sparkDirs[k];
        b.sparks.pos[k * 3] = d[0] * age * 1.6;
        b.sparks.pos[k * 3 + 1] = d[1] * age * 1.6 - age * age * 0.85;
        b.sparks.pos[k * 3 + 2] = d[2] * age;
      }
      b.sparks.attr.needsUpdate = true;
    }
  }
  const tracerOn = vis(tracerGroup, t, 20.3, 25.2);
  if (tracerOn) {
    for (const u of tracerUnits) {
      const tr = u.spec;
      const age = t - tr.t0;
      const alive = age >= 0 && age < tr.dur;
      u.line.visible = alive;
      u.head.visible = alive;
      u.tailGlow.visible = alive;
      if (!alive) continue;
      const p = age / tr.dur;
      const hx = tr.x + tr.dx * p, hy = tr.y + tr.dy * p, hz = tr.z + tr.dz * p;
      const inv = tr.len / Math.max(1, Math.hypot(tr.dx, tr.dy));
      const tx = hx - tr.dx * inv * 0.16, ty = hy - tr.dy * inv * 0.16;
      u.pos[0] = tx; u.pos[1] = ty; u.pos[2] = hz;
      u.pos[3] = hx; u.pos[4] = hy; u.pos[5] = hz;
      u.attr.needsUpdate = true;
      const a = Math.sin(clamp(p) * Math.PI);
      u.mat.opacity = a * 0.95;
      u.head.position.set(hx, hy, hz);
      u.head.material.opacity = a * 0.95;
      u.tailGlow.position.set((hx + tx) / 2, (hy + ty) / 2, hz);
      u.tailGlow.material.opacity = a * 0.38;
    }
  }
}
onFrame(updateSearchFlak);
const groundFarGroup = grp(scene, STAGE.SKY, 0, 0, 'groundFarGroup');
const groundDisc = envCircle(groundFarGroup, 47, 0, -14, -11, MATS.groundFar, { seg: 64, rx: -Math.PI / 2, renderOrder: -3 });
const groundDiscRim = tor(groundFarGroup, 47, 0.55, 0, -14.1, -11, BASIC(0x2a3a5e, { transparent: true, opacity: 0.55, fog: false, depthWrite: false }), { cast: false, recv: false, rx: Math.PI / 2 });
groundDiscRim.renderOrder = -3;
const groundHaze = pln(groundFarGroup, 96, 66, 0, -13.55, -11, BASIC(0x8fa8d8, { map: TEX.mist, transparent: true, opacity: 0.30, depthWrite: false, fog: false }), { cast: false, recv: false, rx: -Math.PI / 2 });
groundHaze.renderOrder = 1;
const villageLightSys = pointsSys(groundFarGroup, 520, { size: 0.34, color: 0xffd9a0, opacity: 0.9, blending: THREE.AdditiveBlending, renderOrder: 3 });
villageLightSys.mat.fog = false;
const villageGlows = [];
{
  const vr = rng(4401);
  let idx = 0;
  for (const v of VILLAGES_FAR) {
    const glow = envGlow(groundFarGroup, v.x, -13.45, v.z, v.rad * 2.6, 0xffbe78, 0.16 * v.warm, { sy: 0.30, renderOrder: 2 });
    villageGlows.push({ mesh: glow, warm: v.warm, ph: vr() * TAU });
    const spire = cone(groundFarGroup, 0.34, v.spire, 8, v.x + rand(vr, -0.8, 0.8), -13.9 + v.spire / 2, v.z + rand(vr, -0.8, 0.8), MAT(0x1c2638, { roughness: 1 }), { cast: false, recv: false });
    spire.renderOrder = 2;
    const church = box(groundFarGroup, 0.9, 0.55, 0.7, spire.position.x, -13.72, spire.position.z, MAT(0x27324a, { roughness: 1 }), { cast: false, recv: false });
    church.renderOrder = 2;
    for (let k = 0; k < v.lights && idx < 520; k++, idx++) {
      villageLightSys.pos[idx * 3] = v.x + (vr() + vr() - 1) * v.rad;
      villageLightSys.pos[idx * 3 + 1] = -13.72 + vr() * 0.16;
      villageLightSys.pos[idx * 3 + 2] = v.z + (vr() + vr() - 1) * v.rad * 0.72;
    }
  }
  while (idx < 520) {
    villageLightSys.pos[idx * 3] = rand(vr, -40, 40);
    villageLightSys.pos[idx * 3 + 1] = -13.74;
    villageLightSys.pos[idx * 3 + 2] = rand(vr, -38, 14);
    idx++;
  }
  villageLightSys.attr.needsUpdate = true;
}
const riverGlints = [];
for (let i = 0; i < 42; i++) {
  const u = i / 41;
  const x = lerp(-42, 42, u);
  const z = -11 + (Math.sin(u * 19.6) * 3.4 + Math.sin(u * 7.1) * 2.3) - 5.5;
  const mat = MATS.riverGlint.clone();
  const m = pln(groundFarGroup, rand(envR, 1.4, 3.2), 0.34, x, -13.78, z, mat, { cast: false, recv: false, rx: -Math.PI / 2, rz: rand(envR, -0.4, 0.4) });
  m.renderOrder = 3;
  riverGlints.push({ mesh: m, mat, ph: envR() * TAU, spd: rand(envR, 0.8, 2.4) });
}
const roadLights = [];
for (let i = 0; i < 26; i++) {
  const lane = i % 3;
  const m = envGlow(groundFarGroup, 0, -13.55, 0, 0.85, i % 4 === 0 ? 0xff9a6a : 0xffe0b0, 0.8, { renderOrder: 4 });
  roadLights.push({ mesh: m, lane, off: envR(), spd: rand(envR, 0.008, 0.02), dir: i % 2 ? 1 : -1 });
}
const farForestPatches = [];
for (let i = 0; i < 34; i++) {
  const x = rand(envR, -40, 40), z = rand(envR, -40, 12);
  const m = sph(groundFarGroup, 1, x, -13.95, z, MAT(0x16281f, { roughness: 1 }), { sx: rand(envR, 2.4, 6.5), sy: rand(envR, 0.22, 0.5), sz: rand(envR, 1.6, 4.2), seg: 10, cast: false, recv: false });
  m.renderOrder = -2;
  farForestPatches.push(m);
}
function updateGroundFar(t) {
  const on = vis(groundFarGroup, t, 0, 52);
  if (!on) return;
  const reveal = 0.55 + 0.45 * pulse(t, 5.6, 8.4, 12.4) + 0.35 * pulse(t, 36.8, 40, 51.3);
  villageLightSys.mat.opacity = clamp(0.62 + 0.30 * Math.sin(t * 3.1) * Math.sin(t * 0.83 + 2.0), 0.3, 1) * clamp(reveal, 0, 1);
  villageLightSys.mat.size = 0.30 + 0.07 * Math.sin(t * 2.2 + 1.1);
  for (const g of villageGlows) g.mesh.material.opacity = (0.11 + 0.07 * Math.sin(t * 1.4 + g.ph)) * g.warm * clamp(reveal, 0, 1);
  for (const g of riverGlints) g.mat.opacity = (0.22 + 0.42 * Math.pow(0.5 + 0.5 * Math.sin(t * g.spd + g.ph), 2)) * clamp(reveal, 0, 1);
  groundHaze.material.opacity = 0.22 + 0.12 * Math.sin(t * 0.36 + 1.4) + 0.10 * pulse(t, 39, 45, 51.3);
  groundHaze.position.x = Math.sin(t * 0.07) * 2.4;
  for (const rl of roadLights) {
    const u = ((rl.off + t * rl.spd * rl.dir) % 1 + 1) % 1;
    if (rl.lane === 0) rl.mesh.position.set(lerp(-40, 40, u), -13.55, -19 + Math.sin(u * 9) * 2.2);
    else if (rl.lane === 1) rl.mesh.position.set(lerp(-30, 18, u), -13.55, lerp(8, -36, u));
    else rl.mesh.position.set(lerp(-40, 40, u), -13.55, 2 + Math.cos(u * 7) * 2.6);
    rl.mesh.material.opacity = 0.55 + 0.35 * Math.sin(t * 5 + rl.off * 40);
  }
}
onFrame(updateGroundFar);
const dawnGroup = grp(scene, STAGE.GND, 0, 0, 'dawnGroup');
const dawnBackdrop = pln(dawnGroup, 138, 76, 0, 16, -46, MATS.dawnSky, { cast: false, recv: false });
dawnBackdrop.renderOrder = -11;
const dawnLeft = pln(dawnGroup, 86, 64, -42, 14, -26, BASIC(0xd8c2c8, { map: TEX.dawnSky, fog: false, depthWrite: false }), { cast: false, recv: false, ry: 0.60 });
dawnLeft.renderOrder = -11;
const dawnRight = pln(dawnGroup, 86, 64, 42, 14, -26, BASIC(0xc8c8de, { map: TEX.dawnSky, fog: false, depthWrite: false }), { cast: false, recv: false, ry: -0.60 });
dawnRight.renderOrder = -11;
const dawnSunGroup = grp(dawnGroup, 13.5, 2.2, -43, 'dawnSun');
const dawnSunHalo = envGlow(dawnSunGroup, 0, 0, -0.5, 34, 0xffbe78, 0.55, { renderOrder: -9 });
const dawnSunCore = envCircle(dawnSunGroup, 2.65, 0, 0, 0, BASIC(0xfff0c8, { fog: false, transparent: true, opacity: 0.96 }), { seg: 48, renderOrder: -8 });
const dawnSunInner = envCircle(dawnSunGroup, 1.85, 0, 0, 0.05, BASIC(0xfffaf0, { fog: false, transparent: true, opacity: 0.98 }), { seg: 48, renderOrder: -8 });
const dawnRayMeshes = DAWN_RAYS.map((ray) => {
  const mat = BASIC(0xffd9a8, { map: softDotTex(), transparent: true, opacity: ray.op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const m = pln(dawnSunGroup, ray.len, ray.w, Math.cos(ray.ang) * ray.len * 0.42, Math.sin(ray.ang) * ray.len * 0.42, -0.8, mat, { cast: false, recv: false, rz: ray.ang });
  m.renderOrder = -9;
  return { spec: ray, mesh: m, mat };
});
const dawnHills = DAWN_HILLS.map((hill) => {
  const m = sph(dawnGroup, 1, hill.x, hill.y, hill.z, hill.near ? MATS.hillNear : MATS.hillFar, { sx: hill.sx, sy: hill.sy, sz: 3.2, seg: 16, cast: false, recv: false });
  m.renderOrder = -7;
  const cap = sph(dawnGroup, 1, hill.x - hill.sx * 0.18, hill.y + hill.sy * 0.72, hill.z + 0.4, MATS.snowFlat, { sx: hill.sx * 0.52, sy: hill.sy * 0.30, sz: 2.0, seg: 14, cast: false, recv: false });
  cap.renderOrder = -6;
  return { hill: m, cap };
});
const horizonPineMeshes = HORIZON_PINES.map((p) => {
  const g = grp(dawnGroup, p.x, 0, p.z);
  const trunk = cyl(g, 0.09, 0.14, p.h * 0.34, 7, 0, p.h * 0.17, 0, MATS.trunk, { cast: false, recv: false });
  const mat = p.shade === 0 ? MATS.pineDark : p.shade === 1 ? MATS.pineNeedle : MAT(0x24443c, { map: TEX.pineNeedle, roughness: 1 });
  const lower = cone(g, p.w, p.h * 0.62, 10, 0, p.h * 0.52, 0, mat, { cast: false, recv: false });
  const upper = cone(g, p.w * 0.68, p.h * 0.52, 10, 0, p.h * 0.82, 0, mat, { cast: false, recv: false });
  let snowCap = null;
  if (p.snow) snowCap = cone(g, p.w * 0.40, p.h * 0.26, 10, 0.05, p.h * 0.96, 0.05, MATS.snowFlat, { cast: false, recv: false });
  g.rotation.z = p.lean;
  return { group: g, trunk, lower, upper, snowCap, spec: p };
});
const dawnSnowField = pln(dawnGroup, 120, 64, 0, -0.09, -20, MATS.snow, { cast: false, recv: true, rx: -Math.PI / 2 });
dawnSnowField.renderOrder = -5;
const dawnSnowGlints = pointsSys(dawnGroup, 420, { size: 0.13, color: 0xfff0d8, opacity: 0.75, blending: THREE.AdditiveBlending, renderOrder: 4 });
dawnSnowGlints.mat.fog = false;
{
  const gr = rng(5501);
  for (let i = 0; i < dawnSnowGlints.count; i++) {
    dawnSnowGlints.pos[i * 3] = rand(gr, -34, 34);
    dawnSnowGlints.pos[i * 3 + 1] = rand(gr, 0.02, 0.30);
    dawnSnowGlints.pos[i * 3 + 2] = rand(gr, -30, 8);
  }
  dawnSnowGlints.attr.needsUpdate = true;
}
const mistMeshes = MIST_LAYERS.map((ml) => {
  const mat = (ml.warm ? MATS.mistWarm : MATS.mist).clone();
  mat.opacity = ml.op;
  const m = pln(dawnGroup, ml.w, ml.h, ml.x, ml.y, ml.z, mat, { cast: false, recv: false });
  m.renderOrder = 6;
  return { spec: ml, mesh: m, mat };
});
const dawnBirds = [];
for (let i = 0; i < 18; i++) {
  const g = grp(dawnGroup, 0, 0, -34 + (i % 4) * 2.2);
  const wingMat = BASIC(0x232842, { fog: false, transparent: true, opacity: 0.85 });
  const wl = box(g, 0.85, 0.07, 0.05, -0.42, 0, 0, wingMat, { cast: false, recv: false });
  const wr = box(g, 0.85, 0.07, 0.05, 0.42, 0, 0, wingMat, { cast: false, recv: false });
  const body = sph(g, 0.16, 0, 0, 0, wingMat, { sx: 1.7, sy: 0.62, sz: 0.62, seg: 10, cast: false, recv: false });
  dawnBirds.push({ group: g, wl, wr, body, off: envR(), lane: rand(envR, 11, 21), spd: rand(envR, 0.010, 0.018), ph: envR() * TAU });
}
const dawnChimneySmoke = [];
for (let i = 0; i < 7; i++) {
  const hx = -26 + i * 8.5 + rand(envR, -2, 2), hz = -29 + rand(envR, -2, 2);
  const house = box(dawnGroup, 2.6, 1.7, 2.0, hx, 0.85, hz, MAT(0x3a4054, { map: TEX.brick, roughness: 1 }), { cast: false, recv: false });
  house.renderOrder = -5;
  const roof = cone(dawnGroup, 2.15, 1.25, 4, hx, 2.3, hz, MAT(0x2c3044, { roughness: 1 }), { cast: false, recv: false, ry: Math.PI / 4 });
  roof.scale.set(1.15, 1, 0.85);
  roof.renderOrder = -5;
  const winGlow = envGlow(dawnGroup, hx + rand(envR, -0.7, 0.7), 0.95, hz + 1.15, 1.15, 0xffc98a, 0.75, { renderOrder: 3 });
  for (let k = 0; k < 5; k++) {
    const puff = sprite(dawnGroup, smokeTex(), hx + 0.8, 3.1 + k * 0.75, hz, 1.1 + k * 0.55, 1.0 + k * 0.5, { color: 0xd8deea, opacity: 0.30 - k * 0.045, renderOrder: 5 });
    dawnChimneySmoke.push({ mesh: puff, x: hx + 0.8, y: 3.1 + k * 0.75, ph: envR() * TAU, k });
  }
  dawnChimneySmoke.push({ mesh: winGlow, x: winGlow.position.x, y: 0.95, ph: envR() * TAU, k: -1 });
}
function updateDawnEnv(t) {
  const on = vis(dawnGroup, t, 52, DUR + 1);
  if (!on) return;
  const rise = win(t, 52, 72);
  dawnSunGroup.position.y = 1.4 + rise * 6.4;
  dawnSunGroup.position.x = 13.5 - rise * 2.2;
  dawnSunHalo.material.opacity = 0.38 + 0.34 * rise + 0.05 * Math.sin(t * 0.8);
  dawnSunCore.material.opacity = 0.72 + 0.26 * rise;
  for (const ray of dawnRayMeshes) ray.mat.opacity = ray.spec.op * (0.35 + 0.85 * rise) * (0.8 + 0.2 * Math.sin(t * 0.9 + ray.spec.ph));
  dawnSnowGlints.mat.opacity = 0.30 + 0.55 * rise * (0.7 + 0.3 * Math.sin(t * 3.4));
  dawnSnowGlints.mat.size = 0.11 + 0.05 * rise;
  const mistFade = 1 - 0.55 * win(t, 58, 80);
  for (const ml of mistMeshes) {
    const s = ml.spec;
    ml.mesh.position.x = s.x + Math.sin(t * s.spd + s.ph) * s.amp + (t - 52) * s.spd * 0.55;
    ml.mesh.position.y = s.y + Math.sin(t * s.spd * 0.8 + s.ph * 1.7) * 0.16;
    ml.mat.opacity = s.op * mistFade * (0.78 + 0.22 * Math.sin(t * 0.45 + s.ph * 2.1));
  }
  for (const b of dawnBirds) {
    const u = ((b.off + Math.max(0, t - 56) * b.spd) % 1 + 1) % 1;
    b.group.position.x = lerp(-38, 38, u);
    b.group.position.y = b.lane + Math.sin(t * 1.3 + b.ph) * 0.7 + u * 2.4;
    const flap = Math.sin(t * 9.5 + b.ph) * 0.55;
    b.wl.rotation.z = flap;
    b.wr.rotation.z = -flap;
    b.group.visible = t > 56.5;
  }
  for (const s of dawnChimneySmoke) {
    if (s.k < 0) {
      s.mesh.material.opacity = 0.55 + 0.25 * Math.sin(t * 2.1 + s.ph);
      continue;
    }
    const cyc = ((t * 0.14 + s.ph / TAU + s.k * 0.18) % 1 + 1) % 1;
    s.mesh.position.x = s.x + cyc * 2.6 + Math.sin(t * 0.7 + s.ph) * 0.3;
    s.mesh.position.y = s.y + cyc * 1.8;
    s.mesh.material.opacity = (1 - cyc) * 0.34;
    const sc = 0.8 + cyc * 1.5;
    s.mesh.scale.set(sc, sc, 1);
  }
}
onFrame(updateDawnEnv);
const mapGroup = grp(scene, STAGE.MAP, 0, 0, 'mapGroup');
const mapBackdrop = pln(mapGroup, 92, 58, 0, 9, -24, BASIC(0x141c38, { map: TEX.nightSky, fog: false, depthWrite: false }), { cast: false, recv: false });
mapBackdrop.renderOrder = -10;
const mapBoard = box(mapGroup, 18.4, 11.6, 0.42, -1.6, 6.1, -9.4, MATS.woodDark, { cast: false, recv: true, ink: true });
const mapFace = pln(mapGroup, 17.4, 10.7, -1.6, 6.1, -9.16, MATS.paperMap, { cast: false, recv: false });
mapFace.renderOrder = 1;
const mapFrameTop = box(mapGroup, 18.9, 0.55, 0.62, -1.6, 12.05, -9.35, MATS.woodPlanks, { cast: false, recv: false, ink: true });
const mapFrameBottom = box(mapGroup, 18.9, 0.55, 0.62, -1.6, 0.15, -9.35, MATS.woodPlanks, { cast: false, recv: false, ink: true });
const mapFrameLeft = box(mapGroup, 0.55, 12.4, 0.62, -10.95, 6.1, -9.35, MATS.woodPlanks, { cast: false, recv: false, ink: true });
const mapFrameRight = box(mapGroup, 0.55, 12.4, 0.62, 7.75, 6.1, -9.35, MATS.woodPlanks, { cast: false, recv: false, ink: true });
const mapStuds = [];
for (let i = 0; i < 22; i++) {
  const x = -10.2 + i * 0.82;
  mapStuds.push(sph(mapGroup, 0.11, x, 12.05, -8.98, MATS.brass, { seg: 10, cast: false, recv: false }));
  mapStuds.push(sph(mapGroup, 0.11, x, 0.15, -8.98, MATS.brass, { seg: 10, cast: false, recv: false }));
}
const mapRoutePts = [[-8.6, 7.6, -8.92], [-6.2, 9.0, -8.92], [-3.4, 9.7, -8.92], [-0.6, 9.5, -8.92], [0.9, 8.7, -8.92], [1.95, 8.2, -8.92]];
const mapRoute = envTube(mapGroup, mapRoutePts, 0.075, MATS.routeRed, 72);
mapRoute.mesh.renderOrder = 3;
const mapReturnPts = [[1.95, 7.95, -8.92], [1.2, 6.6, -8.92], [-1.8, 5.9, -8.92], [-4.8, 5.7, -8.92], [-8.6, 6.4, -8.92]];
const mapReturn = envTube(mapGroup, mapReturnPts, 0.055, BASIC(0x2e4a73, { fog: false }), 64);
mapReturn.mesh.renderOrder = 3;
const mapTargetRings = [];
for (let i = 0; i < 4; i++) {
  const ring = tor(mapGroup, 0.42 + i * 0.34, 0.035, 1.95, 8.35, -8.88, BASIC(0xc23a2a, { transparent: true, opacity: 0.75 - i * 0.16, fog: false, depthWrite: false }), { cast: false, recv: false });
  ring.renderOrder = 4;
  mapTargetRings.push(ring);
}
const mapPinMeshes = MAP_PINS.map((pin) => {
  const x = pin.x - 1.6, y = pin.y + 6.1;
  const stem = cyl(mapGroup, 0.022, 0.022, 0.42, 6, x, y, -8.82, MATS.brass, { cast: false, recv: false, rx: Math.PI / 2 });
  const head = sph(mapGroup, pin.major ? 0.20 : 0.13, x, y, -8.58, pin.col ? MATS.pinRed : MATS.pinBlue, { seg: 14, cast: false, recv: false });
  head.renderOrder = 5;
  let lab = null;
  if (pin.major || pin.name === 'Hamburg' || pin.name === 'Cologne' || pin.name === 'Munich') {
    lab = label(mapGroup, pin.name, x + 0.95, y + 0.34, -8.45, 0.52, { fg: '#ffffff', bg: 'rgba(20,24,44,0.85)', border: pin.major ? '#e05a4a' : '#f4c95d' });
  }
  return { spec: pin, stem, head, lab, x, y };
});
const mapPlaneMarker = grp(mapGroup, -8.6, 7.6, -8.55, 'mapPlaneMarker');
const markerBody = cyl(mapPlaneMarker, 0.09, 0.13, 0.95, 10, 0, 0, 0, MAT(0x232a38, { roughness: 0.5, metalness: 0.4 }), { cast: false, recv: false, rz: Math.PI / 2 });
const markerWing = box(mapPlaneMarker, 0.30, 1.15, 0.05, 0.02, 0, 0, MAT(0x2e3a4e, { roughness: 0.55, metalness: 0.35 }), { cast: false, recv: false });
const markerTail = box(mapPlaneMarker, 0.22, 0.55, 0.05, -0.46, 0, 0, MAT(0x2e3a4e, { roughness: 0.55, metalness: 0.35 }), { cast: false, recv: false });
const markerGlow = envGlow(mapPlaneMarker, 0, 0, 0.15, 1.5, 0xffc98a, 0.55, { renderOrder: 6 });
const mapCompass = grp(mapGroup, 5.9, 1.55, -8.85, 'mapCompass'); mapCompass.visible = false; // removed: collage clutter
const compassRing = tor(mapCompass, 0.72, 0.05, 0, 0, 0, MATS.brass, { cast: false, recv: false });
for (let k = 0; k < 8; k++) {
  const a = k / 8 * TAU;
  const spike = cone(mapCompass, 0.11, k % 2 ? 0.55 : 0.85, 6, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0, k % 2 ? MATS.woodDark : MATS.pinRed, { cast: false, recv: false, rz: a - Math.PI / 2 });
  spike.renderOrder = 4;
}
const compassN = label(mapGroup, 'N', 5.9, 2.75, -8.6, 0.55, { fg: '#f4c95d', bg: 'rgba(20,24,44,0.85)' });
const mapTitle = label(mapGroup, 'GERMANY — MARSO 1944', -1.6, 13.15, -8.8, 1.05, { fg: '#ffffff', bg: 'rgba(16,20,40,0.88)', border: '#f4c95d' }); compassN.visible = false;
const calendarGroup = grp(mapGroup, 10.9, 5.2, -8.55, 'calendar'); // beside board, no overlap
calendarGroup.rotation.z = -0.045;
const calendarBack = box(calendarGroup, 4.85, 6.05, 0.16, 0, 0, -0.12, MATS.paper, { cast: false, recv: false, ink: true });
const calendarFace = pln(calendarGroup, 4.65, 5.85, 0, 0, 0.02, MATS.calendar, { cast: false, recv: false });
calendarFace.renderOrder = 3;
const calendarFold = pln(calendarGroup, 0.85, 0.85, 1.98, -2.58, 0.10, BASIC(0xe2d4b2, { side: THREE.DoubleSide, fog: false }), { cast: false, recv: false, rz: Math.PI / 4 });
calendarFold.renderOrder = 4;
const calendarRings = [];
for (let i = 0; i < 9; i++) {
  const ring = tor(calendarGroup, 0.17, 0.035, -2.0 + i * 0.5, 3.12, 0.02, MATS.brass, { cast: false, recv: false, rx: 0.5 });
  calendarRings.push(ring);
}
const calendarPin = sph(calendarGroup, 0.19, 0, 3.42, 0.16, MATS.pinRed, { seg: 14, cast: false, recv: false });
const calendarCircle24 = tor(calendarGroup, 0.42, 0.045, 0.57, -0.60, 0.12, BASIC(0xc22016, { transparent: true, opacity: 0.92, fog: false, depthWrite: false }), { cast: false, recv: false });
calendarCircle24.scale.set(1.12, 0.92, 1);
calendarCircle24.renderOrder = 5;
const calendarPencil = grp(calendarGroup, -1.15, -3.35, 0.28, 'calendarPencil');
const pencilBody = cyl(calendarPencil, 0.09, 0.09, 2.5, 8, 0, 0, 0, MAT(0xc23a2a, { roughness: 0.55 }), { cast: false, recv: false, rz: Math.PI / 2 - 0.18 });
const pencilTip = cone(calendarPencil, 0.09, 0.42, 8, 1.38, 0.23, 0, MAT(0xe8d4ae, { roughness: 0.8 }), { cast: false, recv: false, rz: -Math.PI / 2 - 0.18 });
const pencilLead = cone(calendarPencil, 0.035, 0.18, 8, 1.58, 0.27, 0, MAT(0x8e2f26, { roughness: 0.6 }), { cast: false, recv: false, rz: -Math.PI / 2 - 0.18 });
const mapLampLight = new THREE.PointLight(0xffd9a8, 0, 34, 1.7);
mapLampLight.position.set(STAGE.MAP + 2, 13.5, -2);
scene.add(mapLampLight);
const mapLampGroup = grp(mapGroup, 2.5, 13.6, -6.5, 'mapLamp');
const lampCord = cyl(mapLampGroup, 0.03, 0.03, 3.4, 6, 0, 1.9, 0, MAT(0x1c1f28, { roughness: 0.8 }), { cast: false, recv: false });
const lampShade = cone(mapLampGroup, 1.15, 0.95, 20, 0, 0.15, 0, MAT(0x2e4a3e, { roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide }), { cast: false, recv: false });
const lampBulb = sph(mapLampGroup, 0.30, 0, -0.28, 0, BASIC(0xffe6b8, { fog: false }), { seg: 16, cast: false, recv: false });
const lampGlow = envGlow(mapLampGroup, 0, -0.3, 0.3, 4.6, 0xffd9a8, 0.5, { renderOrder: 8 });
const mapStringA = envLine(mapGroup, [[-8.6, 7.6, -8.7], [-1.6, 12.0, -8.7], [6.9, 8.4, -8.7]], 0xc23a2a, 0.55, { renderOrder: 4 });
const mapStringB = envLine(mapGroup, [[1.95, 8.35, -8.7], [6.9, 8.4, -8.7]], 0xc23a2a, 0.45, { renderOrder: 4 });
const calendar = calendarGroup;
function updateMapEnv(t) {
  const on = vis(mapGroup, t, 12.4, 16.2);
  mapLampLight.intensity = on ? 55 * envFadeWin(t, 12.4, 16.2, 0.45) * envFlick(t, 4.2, 0.06) : 0;
  if (!on) return;
  const routeU = easeIO(seg(t, 12.7, 15.5));
  const pos = mapRoute.curve.getPointAt(clamp(routeU, 0, 1));
  const ahead = mapRoute.curve.getPointAt(clamp(routeU + 0.02, 0, 1));
  mapPlaneMarker.position.set(pos.x, pos.y + Math.sin(t * 7) * 0.05, -8.55);
  mapPlaneMarker.rotation.z = Math.atan2(ahead.y - pos.y, ahead.x - pos.x);
  markerGlow.material.opacity = 0.40 + 0.30 * Math.sin(t * 9.2);
  for (let i = 0; i < mapTargetRings.length; i++) {
    const pulseU = ((t * 0.55 + i * 0.25) % 1 + 1) % 1;
    mapTargetRings[i].scale.setScalar(0.75 + pulseU * 0.85);
    mapTargetRings[i].material.opacity = (1 - pulseU) * 0.72;
  }
  for (const pin of mapPinMeshes) {
    const s = pin.spec.major ? 1 + 0.22 * Math.sin(t * 5.2) : 1 + 0.07 * Math.sin(t * 3.1 + pin.x);
    pin.head.scale.setScalar(s);
  }
  const calPulse = 1 + 0.10 * Math.sin(t * 4.6) * win(t, 13.2, 14.0);
  calendarCircle24.scale.set(1.12 * calPulse, 0.92 * calPulse, 1);
  calendarCircle24.material.opacity = 0.72 + 0.28 * Math.sin(t * 4.6);
  calendarGroup.rotation.z = -0.045 + Math.sin(t * 1.15) * 0.006;
  calendarGroup.position.y = 5.0 + Math.sin(t * 0.9 + 1.0) * 0.05;
  lampGlow.material.opacity = 0.42 + 0.12 * envFlick(t, 4.2, 0.25);
  mapLampGroup.rotation.z = Math.sin(t * 0.85) * 0.035;
  mapStringA.material.opacity = 0.38 + 0.22 * Math.sin(t * 2.4);
  mapStringB.material.opacity = 0.32 + 0.20 * Math.sin(t * 2.4 + 1.3);
  mapTitle.position.y = 13.15 + Math.sin(t * 1.3) * 0.04;
}
onFrame(updateMapEnv);
const LIGHT_KEYS = [
  { t: 0, hemi: 0.62, hemiSky: 0x7d94c8, hemiGround: 0x141a2c, moon: 1.55, moonCol: 0xcfe0ff, dawn: 0, dawnCol: 0xffd9a8, fire: 70, fireCol: 0xff7a26, fog: 0x141c38, fogD: 0.011, bg: 0x0b1026, exposure: 1.16, fill: 0.30 },
  { t: 3.5, hemi: 0.58, hemiSky: 0x748cc0, hemiGround: 0x121828, moon: 1.65, moonCol: 0xcfe0ff, dawn: 0, dawnCol: 0xffd9a8, fire: 51, fireCol: 0xff8436, fog: 0x121a34, fogD: 0.011, bg: 0x0a0f24, exposure: 1.14, fill: 0.28 },
  { t: 5.6, hemi: 0.66, hemiSky: 0x86a2d4, hemiGround: 0x16203a, moon: 1.85, moonCol: 0xd6e6ff, dawn: 0, dawnCol: 0xffd9a8, fire: 24, fireCol: 0xff8a3d, fog: 0x16224a, fogD: 0.009, bg: 0x0c1330, exposure: 1.18, fill: 0.34 },
  { t: 8.4, hemi: 0.60, hemiSky: 0x7d94c8, hemiGround: 0x141a2c, moon: 1.70, moonCol: 0xcfe0ff, dawn: 0, dawnCol: 0xffd9a8, fire: 57, fireCol: 0xff7222, fog: 0x141c38, fogD: 0.010, bg: 0x0b1026, exposure: 1.16, fill: 0.30 },
  { t: 12.4, hemi: 0.78, hemiSky: 0xb8a888, hemiGround: 0x2c2418, moon: 0.55, moonCol: 0xcfe0ff, dawn: 0.35, dawnCol: 0xffd9a8, fire: 7, fireCol: 0xffc98a, fog: 0x1c1c30, fogD: 0.006, bg: 0x10142c, exposure: 1.12, fill: 0.42 },
  { t: 16.4, hemi: 0.52, hemiSky: 0x6d84b4, hemiGround: 0x10141f, moon: 0.85, moonCol: 0xbdd2f8, dawn: 0, dawnCol: 0xffd9a8, fire: 9, fireCol: 0xffa04d, fog: 0x10162c, fogD: 0.008, bg: 0x090e20, exposure: 1.10, fill: 0.24 },
  { t: 20.9, hemi: 0.58, hemiSky: 0x7d94c8, hemiGround: 0x141a2c, moon: 1.35, moonCol: 0xcfe0ff, dawn: 0, dawnCol: 0xffd9a8, fire: 32, fireCol: 0xff8a3d, fog: 0x141c38, fogD: 0.010, bg: 0x0b1026, exposure: 1.15, fill: 0.30 },
  { t: 24.2, hemi: 0.46, hemiSky: 0x8a7a68, hemiGround: 0x1c120c, moon: 0.55, moonCol: 0xbdd2f8, dawn: 0, dawnCol: 0xffd9a8, fire: 89, fireCol: 0xff6a1e, fog: 0x1c1414, fogD: 0.012, bg: 0x120c14, exposure: 1.18, fill: 0.20 },
  { t: 28.9, hemi: 0.44, hemiSky: 0x8a7264, hemiGround: 0x1e110a, moon: 0.45, moonCol: 0xbdd2f8, dawn: 0, dawnCol: 0xffd9a8, fire: 105, fireCol: 0xff5f18, fog: 0x201214, fogD: 0.013, bg: 0x140a10, exposure: 1.20, fill: 0.18 },
  { t: 33.4, hemi: 0.48, hemiSky: 0x7d7a74, hemiGround: 0x1a1210, moon: 0.70, moonCol: 0xc4d6f8, dawn: 0, dawnCol: 0xffd9a8, fire: 92, fireCol: 0xff6a1e, fog: 0x1a1418, fogD: 0.012, bg: 0x100c18, exposure: 1.18, fill: 0.22 },
  { t: 36.8, hemi: 0.64, hemiSky: 0x86a2d4, hemiGround: 0x16203a, moon: 1.90, moonCol: 0xd6e6ff, dawn: 0, dawnCol: 0xffd9a8, fire: 40, fireCol: 0xff7a26, fog: 0x16224a, fogD: 0.009, bg: 0x0c1330, exposure: 1.18, fill: 0.34 },
  { t: 39.3, hemi: 0.60, hemiSky: 0x7d94c8, hemiGround: 0x141a2c, moon: 1.75, moonCol: 0xcfe0ff, dawn: 0, dawnCol: 0xffd9a8, fire: 62, fireCol: 0xff7222, fog: 0x141c38, fogD: 0.010, bg: 0x0b1026, exposure: 1.16, fill: 0.30 },
  { t: 44.6, hemi: 0.72, hemiSky: 0xa88a78, hemiGround: 0x241612, moon: 1.30, moonCol: 0xd6e6ff, dawn: 0, dawnCol: 0xffd9a8, fire: 167, fireCol: 0xff8a2e, fog: 0x241a20, fogD: 0.011, bg: 0x160e1c, exposure: 1.24, fill: 0.36 },
  { t: 47.0, hemi: 0.55, hemiSky: 0x748cc0, hemiGround: 0x121828, moon: 1.55, moonCol: 0xc4d6f8, dawn: 0.06, dawnCol: 0xffc9a0, fire: 19, fireCol: 0xff8436, fog: 0x121a34, fogD: 0.010, bg: 0x0a0f24, exposure: 1.12, fill: 0.27 },
  { t: 52.0, hemi: 0.86, hemiSky: 0xb8b4cc, hemiGround: 0x4a4250, moon: 0.45, moonCol: 0xbdd2f8, dawn: 1.15, dawnCol: 0xffbe8a, fire: 0, fireCol: 0xff7a26, fog: 0x6a6480, fogD: 0.008, bg: 0x3c3c5c, exposure: 1.14, fill: 0.44 },
  { t: 58.2, hemi: 1.02, hemiSky: 0xc8cfe4, hemiGround: 0x5c5a66, moon: 0.22, moonCol: 0xbdd2f8, dawn: 1.85, dawnCol: 0xffc98f, fire: 0, fireCol: 0xff7a26, fog: 0x8a8aa4, fogD: 0.007, bg: 0x565a7c, exposure: 1.16, fill: 0.52 },
  { t: 65.5, hemi: 1.08, hemiSky: 0xd2d8ea, hemiGround: 0x66626c, moon: 0.12, moonCol: 0xbdd2f8, dawn: 2.10, dawnCol: 0xffd2a0, fire: 0, fireCol: 0xff7a26, fog: 0x9698b0, fogD: 0.006, bg: 0x64688a, exposure: 1.17, fill: 0.56 },
  { t: 69.4, hemi: 0.96, hemiSky: 0xc2c8dc, hemiGround: 0x54504e, moon: 0.14, moonCol: 0xbdd2f8, dawn: 1.80, dawnCol: 0xffc98f, fire: 11, fireCol: 0xff8a3d, fog: 0x84849c, fogD: 0.007, bg: 0x585c7c, exposure: 1.15, fill: 0.50 },
  { t: 76.2, hemi: 0.94, hemiSky: 0xd8c8a8, hemiGround: 0x4e4234, moon: 0.18, moonCol: 0xd6e6ff, dawn: 1.25, dawnCol: 0xffe0b4, fire: 8, fireCol: 0xffc98a, fog: 0x6e6254, fogD: 0.004, bg: 0x3e3644, exposure: 1.14, fill: 0.54 },
  { t: 80.1, hemi: 1.00, hemiSky: 0xe2d2b2, hemiGround: 0x554836, moon: 0.15, moonCol: 0xd6e6ff, dawn: 1.45, dawnCol: 0xffe6bc, fire: 10, fireCol: 0xffd2a0, fog: 0x786a58, fogD: 0.004, bg: 0x463c48, exposure: 1.16, fill: 0.58 },
  { t: 85.32, hemi: 1.02, hemiSky: 0xe6d8ba, hemiGround: 0x584c3a, moon: 0.14, moonCol: 0xd6e6ff, dawn: 1.55, dawnCol: 0xffeac4, fire: 10, fireCol: 0xffd9a8, fog: 0x7e7060, fogD: 0.004, bg: 0x4a4050, exposure: 1.17, fill: 0.60 },
];
for (const key of LIGHT_KEYS) {
  key.hemiSkyC = new THREE.Color(key.hemiSky);
  key.hemiGroundC = new THREE.Color(key.hemiGround);
  key.moonColC = new THREE.Color(key.moonCol);
  key.dawnColC = new THREE.Color(key.dawnCol);
  key.fireColC = new THREE.Color(key.fireCol);
  key.fogC = new THREE.Color(key.fog);
  key.bgC = new THREE.Color(key.bg);
}
function envStageX(t) {
  if (t < 12.4) return STAGE.SKY;
  if (t < 16.4) return STAGE.MAP;
  if (t < 36.8) return STAGE.INT;
  if (t < 52) return STAGE.SKY;
  if (t < 69.4) return STAGE.GND;
  if (t < 76.2) return STAGE.WRK;
  return STAGE.OFF;
}
function envFirePos(t, out) {
  if (t < 12.4) out.set(2.6 + Math.sin(t * 0.8) * 0.5, 9.6, -1.2);
  else if (t < 16.4) out.set(STAGE.MAP + 2.5, 13.2, -5.5);
  else if (t < 24.2) out.set(STAGE.INT + 4.5, 2.4, 1.2);
  else if (t < 36.8) out.set(STAGE.INT + lerp(5.2, 2.2, seg(t, 24.2, 36.8)), 2.1 + Math.sin(t * 3.1) * 0.25, 1.5);
  else if (t < 44.6) out.set(-3.2, 10.4, -2.2);
  else if (t < 47) out.set(0.4, 13.2, -3.0);
  else if (t < 52) out.set(-1.5, 16.5, -6.0);
  else if (t < 69.4) out.set(STAGE.GND + 6, 3.2, 4.0);
  else if (t < 76.2) out.set(STAGE.WRK + 1.2, 1.6, 0.6);
  else out.set(STAGE.OFF + 3.2, 4.4, 3.0);
  return out;
}
function updateEnvLighting(t) {
  let a = LIGHT_KEYS[0], b = LIGHT_KEYS[LIGHT_KEYS.length - 1];
  for (let i = 0; i < LIGHT_KEYS.length - 1; i++) {
    if (t >= LIGHT_KEYS[i].t && t < LIGHT_KEYS[i + 1].t) { a = LIGHT_KEYS[i]; b = LIGHT_KEYS[i + 1]; break; }
  }
  if (t >= b.t) { a = b; }
  const u = a === b ? 0 : easeIO(seg(t, a.t, b.t));
  hemi.intensity = lerp(a.hemi, b.hemi, u);
  hemi.color.copy(a.hemiSkyC).lerp(b.hemiSkyC, u);
  hemi.groundColor.copy(a.hemiGroundC).lerp(b.hemiGroundC, u);
  moonKey.intensity = lerp(a.moon, b.moon, u);
  moonKey.color.copy(a.moonColC).lerp(b.moonColC, u);
  dawnLight.intensity = lerp(a.dawn, b.dawn, u);
  dawnLight.color.copy(a.dawnColC).lerp(b.dawnColC, u);
  fillLight.intensity = lerp(a.fill, b.fill, u);
  const fireBase = lerp(a.fire, b.fire, u);
  const explosion = pulse(t, 44.6, 45.15, 46.8);
  const flakFlash = t >= 20.9 && t < 24.2 ? Math.max(0, Math.sin(t * 17.3)) * Math.max(0, Math.sin(t * 6.7 + 1.2)) * 18 : 0;
  fireLight.intensity = fireBase * envFlick(t, 8.8, 0.34) + explosion * 150 + flakFlash;
  fireLight.color.copy(a.fireColC).lerp(b.fireColC, u);
  if (explosion > 0.25) fireLight.color.lerp(envTmpC1.setHex(0xfff0c8), explosion * 0.55);
  envFirePos(t, envTmpV);
  fireLight.position.copy(envTmpV);
  fireLight.distance = t >= 44.6 && t < 47 ? 46 : 30;
  scene.fog.color.copy(a.fogC).lerp(b.fogC, u);
  scene.fog.density = lerp(a.fogD, b.fogD, u);
  if (scene.background && scene.background.isColor) scene.background.copy(a.bgC).lerp(b.bgC, u);
  renderer.toneMappingExposure = lerp(a.exposure, b.exposure, u) + explosion * 0.10;
  const sx = envStageX(t);
  const dawnRise = win(t, 52, 74);
  moonKey.position.set(sx - 14 + dawnRise * 6, 26 - dawnRise * 8, 12);
  moonKey.target.position.set(sx, 4, 0);
  dawnLight.position.set(sx + 26, 5 + dawnRise * 11, 16);
  dawnLight.target.position.set(sx - 2, 1.5, -4);
  fillLight.position.set(sx + 18, 8 + dawnRise * 4, 24);
}
onFrame(updateEnvLighting);
const ENV = {
  skyGroup,
  moon: moonGroup,
  cloudSea,
  searchlights,
  flakGroup,
  dawnGroup,
  mapGroup,
  calendar,
  cloudBankGroup,
  groundFarGroup,
  tracerGroup,
  moonDisc,
  dawnSunGroup,
  mapRoute,
  calendarCircle24,
  updateSkyEnv,
  updateSearchFlak,
  updateGroundFar,
  updateDawnEnv,
  updateMapEnv,
  updateEnvLighting,
};
// Avro Lancaster hero plane (SKY), damage/fire/explosion states, MAP formation.
const L_camoTex = canvasTex(1024, 512, (c, w, h) => {
c.fillStyle = '#4c5537'; c.fillRect(0, 0, w, h);
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(884.255, 120.01, 160.815, 35.308, -0.27, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(681.361, 250.596, 154.159, 68.717, -0.092, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(355.943, 260.957, 154.86, 60.104, 0.214, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(377.514, 59.287, 141.605, 57.994, 0.691, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(348.958, 148.677, 139.641, 27.723, -0.691, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(378.624, 84.341, 104.18, 46.998, -0.151, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(781.915, 156.706, 145.633, 38.843, 0.529, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(126.506, 231.433, 119.535, 26.497, -0.643, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(632.11, 456.203, 119.231, 54.439, 0.343, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(401.574, 341.503, 120.789, 46.889, -0.315, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(718.602, 210.066, 181.761, 68.567, -0.22, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(184.386, 75.658, 66.868, 58.633, 0.607, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(1023.554, 304.536, 165.872, 32.386, -0.372, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(447.44, 465.34, 131.886, 33.874, 0.544, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(553.043, 353.028, 142.208, 74.917, 0.139, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(21.61, 131.483, 110.564, 45.585, -0.573, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(189.206, 278.743, 124.922, 43.369, -0.437, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(760.187, 89.129, 87.643, 68.621, -0.044, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(986.25, 247.634, 128.329, 78.157, -0.028, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(738.167, 152.004, 179.824, 37.107, -0.616, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(1014.974, 351.551, 121.014, 34.301, -0.032, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(866.182, 413.46, 92.238, 56.666, -0.624, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(725.731, 173.364, 148.596, 79.426, -0.256, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(151.329, 306.918, 85.784, 70.648, -0.306, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(720.51, 424.054, 91.77, 74.24, -0.343, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(295.484, 464.014, 134.056, 29.047, -0.065, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(214.822, 62.64, 158.549, 61.908, -0.043, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(272.666, 425.175, 70.738, 41.962, 0.267, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(959.621, 298.125, 124.201, 56.94, 0.483, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(674.122, 511.66, 135.512, 65.075, 0.499, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(812.337, 148.706, 178.654, 78.541, 0.335, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(441.07, 209.797, 146.6, 41.596, -0.586, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(529.695, 37.916, 168.392, 72.531, -0.339, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(874.281, 99.22, 127.237, 64.301, -0.619, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(1004.618, 45.654, 133.01, 29.968, 0.39, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(156.151, 427.401, 95.538, 57.777, -0.126, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(516.78, 239.922, 183.216, 61.712, -0.419, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(406.366, 441.504, 79.765, 73.079, 0.44, 0, 6.283); c.fill();
c.strokeStyle = 'rgba(18,20,14,0.55)'; c.lineWidth = 2;
for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); }
for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); }
c.fillStyle = 'rgba(20,22,16,0.7)';
for (let i = 0; i < 16; i++) for (let j = 0; j < 64; j++) { c.beginPath(); c.arc(i * 64 + 4, j * 8 + 4, 1.6, 0, 6.283); c.fill(); }
for (let i = 0; i < 8; i++) for (let j = 0; j < 128; j++) { c.beginPath(); c.arc(j * 8 + 4, i * 64 + 4, 1.6, 0, 6.283); c.fill(); }
c.fillStyle = 'rgba(12,12,10,0.35)';
for (let i = 0; i < 7; i++) c.fillRect(120 + i * 130, 300 + (i % 3) * 40, 90, 10 + i * 2);
c.fillStyle = 'rgba(240,230,200,0.75)'; c.font = '700 17px Arial';
c.fillText('NO STEP', 210, 120); c.fillText('RESCUE', 640, 150); c.fillText('FUEL 100 OCTANE', 420, 430);
c.fillText('DINGHY STOWAGE', 800, 330); c.fillText('CAMERA', 90, 400); c.fillText('OIL', 560, 90);
});
const L_wingTex = canvasTex(1024, 512, (c, w, h) => {
c.fillStyle = '#46502f'; c.fillRect(0, 0, w, h);
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(414.278, 79.456, 143.89, 79.1, -0.049, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(921.6, 291.421, 135.044, 39.624, -0.083, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(502.42, 427.794, 133.799, 34.838, 0.182, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(57.873, 363.343, 126.234, 88.189, 0.36, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(433.116, 368.63, 99.321, 87.728, 0.188, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(352.8, 496.438, 110.639, 40.505, -0.357, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(107.379, 478.479, 164.889, 88.175, 0.053, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(802.505, 196.626, 167.671, 35.723, -0.49, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(340.688, 472.607, 179.714, 31.647, 0.188, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(1023.953, 281.041, 146.087, 77.454, -0.129, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(384.279, 247.231, 139.933, 40.4, 0.486, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(727.301, 278.164, 83.026, 53.69, -0.044, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(68.156, 209.738, 165.689, 68.382, 0.001, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(24.371, 442.808, 161.282, 78.396, 0.032, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(100.912, 224.032, 147.204, 69.609, -0.379, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(222.945, 319.77, 106.132, 44.085, 0.145, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(278.526, 488.445, 74.677, 34.862, 0.491, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(234.843, 59.307, 131.842, 57.46, 0.031, 0, 6.283); c.fill();
c.fillStyle = '#66543a'; c.beginPath(); c.ellipse(412.536, 26.675, 148.627, 38.063, -0.485, 0, 6.283); c.fill();
c.fillStyle = '#424e30'; c.beginPath(); c.ellipse(636.571, 412.013, 102.984, 45.527, 0.245, 0, 6.283); c.fill();
c.fillStyle = '#574631'; c.beginPath(); c.ellipse(840.656, 67.962, 181.233, 73.599, -0.279, 0, 6.283); c.fill();
c.fillStyle = '#39422a'; c.beginPath(); c.ellipse(996.115, 367.306, 133.923, 47.5, 0.266, 0, 6.283); c.fill();
c.fillStyle = '#5c4a33'; c.beginPath(); c.ellipse(719.678, 443.501, 96.314, 34.824, -0.132, 0, 6.283); c.fill();
c.fillStyle = '#3c452c'; c.beginPath(); c.ellipse(157.502, 397.96, 133.138, 46.756, 0.003, 0, 6.283); c.fill();
c.strokeStyle = 'rgba(16,18,12,0.6)'; c.lineWidth = 2;
for (let i = 0; i <= 24; i++) { c.beginPath(); c.moveTo(i * 42.7, 0); c.lineTo(i * 42.7, h); c.stroke(); }
for (let i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(0, i * 85.3); c.lineTo(w, i * 85.3); c.stroke(); }
c.fillStyle = 'rgba(18,20,14,0.75)';
for (let i = 0; i < 24; i++) for (let j = 0; j < 42; j++) { c.beginPath(); c.arc(i * 42.7 + 4, j * 12 + 5, 1.7, 0, 6.283); c.fill(); }
c.fillStyle = 'rgba(10,10,10,0.55)'; c.fillRect(30, 200, 300, 90);
c.strokeStyle = 'rgba(240,230,200,0.8)'; c.lineWidth = 4; c.strokeRect(30, 200, 300, 90);
c.fillStyle = 'rgba(240,230,200,0.85)'; c.font = '700 24px Arial';
c.fillText('WALKWAY', 90, 252); c.fillText('NO STEP', 700, 130); c.fillText('TRESTLE HERE', 640, 420);
c.fillText('FUEL TANK No.1', 120, 80); c.fillText('FUEL TANK No.2', 480, 80); c.fillText('FUEL TANK No.3', 820, 80);
});
const L_grilleTex = canvasTex(256, 256, (c, w, h) => {
c.fillStyle = '#14161a'; c.fillRect(0, 0, w, h);
c.fillStyle = '#3c434e';
for (let i = 0; i < 16; i++) c.fillRect(i * 16 + 3, 0, 5, h);
for (let i = 0; i < 16; i++) c.fillRect(0, i * 16 + 3, w, 5);
c.fillStyle = 'rgba(120,130,145,0.5)';
for (let i = 0; i < 16; i++) c.fillRect(i * 16 + 3, 0, 2, h);
});
const L_roundelTex = canvasTex(256, 256, (c) => {
c.clearRect(0, 0, 256, 256);
c.fillStyle = '#c8a83c'; c.beginPath(); c.arc(128, 128, 124, 0, 6.283); c.fill();
c.fillStyle = '#2e4a73'; c.beginPath(); c.arc(128, 128, 104, 0, 6.283); c.fill();
c.fillStyle = '#e8e4da'; c.beginPath(); c.arc(128, 128, 62, 0, 6.283); c.fill();
c.fillStyle = '#b03a30'; c.beginPath(); c.arc(128, 128, 34, 0, 6.283); c.fill();
c.strokeStyle = 'rgba(10,12,18,0.65)'; c.lineWidth = 5;
c.beginPath(); c.arc(128, 128, 122, 0, 6.283); c.stroke();
});
L_roundelTex.wrapS = L_roundelTex.wrapT = THREE.ClampToEdgeWrapping;
const L_finTex = canvasTex(192, 256, (c, w, h) => {
c.fillStyle = '#b03a30'; c.fillRect(0, 0, 64, h);
c.fillStyle = '#e8e4da'; c.fillRect(64, 0, 64, h);
c.fillStyle = '#2e4a73'; c.fillRect(128, 0, 64, h);
c.strokeStyle = 'rgba(10,12,18,0.7)'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
c.fillStyle = 'rgba(10,12,18,0.35)';
for (let i = 0; i < 24; i++) c.fillRect(6, i * 11, w - 12, 2);
});
L_finTex.wrapS = L_finTex.wrapT = THREE.ClampToEdgeWrapping;
const L_serialTex = canvasTex(512, 128, (c, w, h) => {
c.clearRect(0, 0, w, h);
c.font = '900 92px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
c.lineWidth = 10; c.strokeStyle = 'rgba(8,10,14,0.85)'; c.strokeText('DS664', 256, 68);
c.fillStyle = '#e8dfc8'; c.fillText('DS664', 256, 68);
});
L_serialTex.wrapS = L_serialTex.wrapT = THREE.ClampToEdgeWrapping;
const L_codeTex = canvasTex(512, 160, (c, w, h) => {
c.clearRect(0, 0, w, h);
c.font = '900 118px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
c.lineWidth = 12; c.strokeStyle = 'rgba(8,10,14,0.85)';
c.strokeText('KO', 130, 84); c.strokeText('D', 410, 84);
c.fillStyle = '#c8452e'; c.fillText('KO', 130, 84); c.fillText('D', 410, 84);
});
L_codeTex.wrapS = L_codeTex.wrapT = THREE.ClampToEdgeWrapping;
const L_holeTex = canvasTex(192, 192, (c) => {
c.clearRect(0, 0, 192, 192);
const hr = rng(4177);
c.fillStyle = '#060708'; c.beginPath();
for (let i = 0; i <= 18; i++) {
const a = i / 18 * 6.283, rr = 52 + hr() * 34;
const px = 96 + Math.cos(a) * rr, py = 96 + Math.sin(a) * rr;
if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
}
c.closePath(); c.fill();
c.strokeStyle = 'rgba(190,198,208,0.9)'; c.lineWidth = 5; c.stroke();
c.fillStyle = 'rgba(0,0,0,0.55)';
for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(30 + hr() * 132, 30 + hr() * 132, 3 + hr() * 9, 0, 6.283); c.fill(); }
});
L_holeTex.wrapS = L_holeTex.wrapT = THREE.ClampToEdgeWrapping;
const L_scorchTex = canvasTex(256, 256, (c) => {
c.clearRect(0, 0, 256, 256);
const sr = rng(9021);
for (let i = 0; i < 30; i++) {
const x = 50 + sr() * 156, y = 50 + sr() * 156, rr = 24 + sr() * 62;
const g = c.createRadialGradient(x, y, 2, x, y, rr);
g.addColorStop(0, 'rgba(8,8,10,0.62)'); g.addColorStop(1, 'rgba(8,8,10,0)');
c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 6.283); c.fill();
}
});
L_scorchTex.wrapS = L_scorchTex.wrapT = THREE.ClampToEdgeWrapping;
const L_camoMat = MAT(0xffffff, { map: L_camoTex, roughness: 0.78, metalness: 0.12 });
const L_wingMat = MAT(0xffffff, { map: L_wingTex, roughness: 0.8, metalness: 0.1 });
const L_oliveMat = MAT(PAL.olive, { roughness: 0.82, metalness: 0.1 });
const L_oliveDarkMat = MAT(PAL.oliveDark, { roughness: 0.86, metalness: 0.08 });
const L_brownMat = MAT(PAL.camoBrown, { roughness: 0.84, metalness: 0.08 });
const L_nightBlackMat = MAT(0x15171c, { roughness: 0.9, metalness: 0.06 });
const L_metalMat = MAT(PAL.metal, { roughness: 0.45, metalness: 0.55 });
const L_metalDarkMat = MAT(PAL.metalDark, { roughness: 0.52, metalness: 0.5 });
const L_gunmetalMat = MAT(0x22262e, { roughness: 0.38, metalness: 0.72 });
const L_tornMat = MAT(0xaeb8c4, { roughness: 0.34, metalness: 0.8, side: THREE.DoubleSide });
const L_rivetMat = MAT(0x59614a, { roughness: 0.55, metalness: 0.4 });
const L_frameMat = MAT(0x2c3324, { roughness: 0.6, metalness: 0.35 });
const L_glassMat = MAT(0x8fc4e8, { transparent: true, opacity: 0.42, roughness: 0.12, metalness: 0.25, emissive: 0x1c3a55, emissiveIntensity: 0.55, side: THREE.DoubleSide, depthWrite: false });
const L_glassDarkMat = MAT(0x39506b, { transparent: true, opacity: 0.68, roughness: 0.16, metalness: 0.3, emissive: 0x0e2238, emissiveIntensity: 0.5, side: THREE.DoubleSide, depthWrite: false });
const L_interiorMat = MAT(0x232b22, { roughness: 0.95, metalness: 0.02 });
const L_panelMat = MAT(0x14171c, { roughness: 0.7, metalness: 0.3 });
const L_gaugeMat = MAT(0xd8e2cc, { roughness: 0.4, metalness: 0.1, emissive: 0x39442e, emissiveIntensity: 0.7 });
const L_leatherMat = MAT(PAL.leather, { roughness: 0.92, metalness: 0.0 });
const L_rustMat = MAT(0x6e4a34, { roughness: 0.8, metalness: 0.35 });
const L_brassMat = MAT(PAL.brass, { roughness: 0.35, metalness: 0.75 });
const L_copperMat = MAT(0x9a5f3c, { roughness: 0.42, metalness: 0.7 });
const L_tireMat = MAT(0x101114, { roughness: 0.96, metalness: 0.0 });
const L_propMat = MAT(0x1d2026, { roughness: 0.42, metalness: 0.45 });
const L_propTipMat = MAT(0xd8b83c, { roughness: 0.55, metalness: 0.15 });
const L_blurMat = BASIC(0x9fb4c8, { transparent: true, opacity: 0.15, side: THREE.DoubleSide, depthWrite: false });
const L_grilleMat = MAT(0xffffff, { map: L_grilleTex, roughness: 0.7, metalness: 0.4 });
const L_roundelMat = BASIC(0xffffff, { map: L_roundelTex, transparent: true, depthWrite: false });
const L_finMat = BASIC(0xffffff, { map: L_finTex, transparent: true, depthWrite: false });
const L_serialMat = BASIC(0xffffff, { map: L_serialTex, transparent: true, depthWrite: false });
const L_codeMat = BASIC(0xffffff, { map: L_codeTex, transparent: true, depthWrite: false });
const L_holeMat = BASIC(0xffffff, { map: L_holeTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
const L_scorchMat = BASIC(0xffffff, { map: L_scorchTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
const L_bombMat = MAT(0x3f4a2e, { roughness: 0.6, metalness: 0.35 });
const L_bombBandMat = MAT(0xc8a83c, { roughness: 0.55, metalness: 0.3 });
const L_navRedMat = MAT(0x550f0c, { emissive: 0xff2214, emissiveIntensity: 2.4, roughness: 0.3 });
const L_navGreenMat = MAT(0x0c3a1a, { emissive: 0x22ff66, emissiveIntensity: 2.4, roughness: 0.3 });
const L_navWhiteMat = MAT(0x555550, { emissive: 0xffffff, emissiveIntensity: 2.0, roughness: 0.3 });
const L_landingMat = MAT(0x777763, { emissive: 0xffe9b0, emissiveIntensity: 2.6, roughness: 0.25 });
const L_formationMat = MAT(0x3a4030, { emissive: 0x8fae6a, emissiveIntensity: 0.8, roughness: 0.6 });
const L_miniMat = MAT(0x424c31, { roughness: 0.85, metalness: 0.08 });
const L_miniDarkMat = MAT(0x1a1d22, { roughness: 0.9, metalness: 0.05 });
function L_key(t, keys) {
if (t <= keys[0][0]) return keys[0][1];
for (let i = 1; i < keys.length; i++) {
if (t <= keys[i][0]) {
const u = sstep(seg(t, keys[i - 1][0], keys[i][0]));
return lerp(keys[i - 1][1], keys[i][1], u);
}
}
return keys[keys.length - 1][1];
}
function L_bar(parent, x1, y1, z1, x2, y2, z2, r, mat) {
const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
const len = Math.max(0.001, Math.sqrt(dx * dx + dy * dy + dz * dz));
const m = cyl(parent, r, r, len, 7, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, mat, { cast: false, recv: false });
m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
return m;
}
function L_rivet(parent, x, y, z, s) {
return sph(parent, s || 0.021, x, y, z, L_rivetMat, { seg: 6, cast: false, recv: false });
}
function L_disc(parent, r, x, y, z, mat, o) {
return cyl(parent, r, r, 0.03, 18, x, y, z, mat, o || {});
}
const L_plane = grp(scene, 0, 9, 0, 'lancaster');
const L_fuse = grp(L_plane, 0, 0, 0, 'fuselage');
const L_tailSection = grp(L_plane, 3.35, 0.08, 0, 'tailSection');
const L_damage = grp(L_plane, 0, 0, 0, 'damage');
const L_holes = [];
const L_tornFlaps = [];
const L_props = [];
const L_propData = [];
const L_engines = [];
const L_exhaustFlames = [];
const L_ailerons = [];
const L_flaps = [];
const L_elevators = [];
const L_rudders = [];
const L_navLights = [];
const L_bombs = [];
const L_bombDoors = [];
const L_flak = [];
const L_mapFlak = [];
const L_breakables = [];
const L_fireAnchors = [];
const L_flames = [];

// Fuselage: tapered segments, night-black belly, frame rings.
const L_fuseSegs = [
[-5.85, 0.52, 0.398, 0.36, -0.08],
[-5.38, 0.52, 0.617, 0.558, -0.08],
[-4.91, 0.52, 0.768, 0.694, 0.02],
[-4.44, 0.52, 0.865, 0.782, 0.02],
[-3.97, 0.52, 0.939, 0.849, 0.02],
[-3.5, 0.52, 0.988, 0.893, 0.02],
[-3.03, 0.52, 1.007, 0.91, 0.02],
[-2.56, 0.52, 1.017, 0.919, 0.02],
[-2.09, 0.52, 1.028, 0.929, 0.02],
[-1.62, 0.52, 1.032, 0.932, 0.02],
[-1.15, 0.52, 1.034, 0.935, 0.02],
[-0.68, 0.52, 1.036, 0.937, 0.02],
[-0.21, 0.52, 1.039, 0.939, 0.02],
[0.26, 0.52, 1.036, 0.936, 0.02],
[0.73, 0.52, 1.029, 0.93, 0.02],
[1.2, 0.52, 1.021, 0.923, 0.02],
[1.67, 0.52, 1.014, 0.916, 0.02],
[2.14, 0.52, 0.999, 0.903, 0.02],
[2.61, 0.52, 0.967, 0.874, 0.022],
[3.08, 0.52, 0.934, 0.844, 0.028],
[3.55, 0.52, 0.884, 0.799, 0.035],
[4.02, 0.52, 0.809, 0.731, 0.042],
[4.49, 0.52, 0.73, 0.66, 0.048],
[4.96, 0.52, 0.632, 0.572, 0.055],
[5.43, 0.52, 0.527, 0.476, 0.062],
[5.9, 0.52, 0.401, 0.363, 0.069],
];
for (const s of L_fuseSegs) {
const inTail = s[0] >= 3.35;
const parent = inTail ? L_tailSection : L_fuse;
const lx = inTail ? s[0] - 3.35 : s[0];
const ly = inTail ? s[4] - 0.08 : s[4];
cyl(parent, s[2], s[2], s[1], 22, lx, ly, 0, L_camoMat, { rz: Math.PI / 2, sx: 1, sy: 1, sz: s[3] / s[2], ink: false });
sph(parent, s[2] * 0.62, lx, ly - s[2] * 0.62, 0, L_nightBlackMat, { sx: 0.85, sy: 0.62, sz: s[3] / s[2] * 1.42, seg: 14 });
tor(parent, s[2] * 1.005, 0.016, lx + s[1] / 2, ly, 0, L_oliveDarkMat, { ry: Math.PI / 2, sx: 1, sy: 1, sz: 1, cast: false, recv: false });
box(parent, s[1] * 0.9, 0.035, 0.05, lx, ly + s[2] * 0.99, 0, L_oliveDarkMat, { cast: false, recv: false });
}
sph(L_fuse, 0.34, -6.02, -0.08, 0, L_camoMat, { sx: 1.25, sy: 0.95, sz: 0.9, seg: 16 });
sph(L_tailSection, 0.37, 2.68, 0.02, 0, L_camoMat, { sx: 1.3, sy: 0.95, sz: 0.88, seg: 16 });
const L_bulkhead = L_disc(L_fuse, 0.86, 3.36, 0.1, 0, L_tornMat, { rz: Math.PI / 2, cast: false });
L_bulkhead.visible = false;
const L_bulkheadTail = L_disc(L_tailSection, 0.84, 0.0, 0.02, 0, L_interiorMat, { rz: Math.PI / 2, cast: false });
L_bulkheadTail.visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.96, 0, L_tornMat, { rx: 0, rz: 0.18, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.895, 0.306, L_tornMat, { rx: -0.393, rz: 0.012, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.708, 0.566, L_tornMat, { rx: -0.785, rz: -0.31, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.429, 0.739, L_tornMat, { rx: -1.178, rz: 0.447, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.1, 0.8, L_tornMat, { rx: -1.571, rz: -0.469, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, -0.229, 0.739, L_tornMat, { rx: -1.963, rz: 0.023, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, -0.508, 0.566, L_tornMat, { rx: -2.356, rz: -0.211, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, -0.695, 0.306, L_tornMat, { rx: -2.749, rz: -0.243, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, -0.76, 0, L_tornMat, { rx: -3.142, rz: 0.219, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, -0.695, -0.306, L_tornMat, { rx: -3.534, rz: 0.483, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, -0.508, -0.566, L_tornMat, { rx: -3.927, rz: 0.459, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, -0.229, -0.739, L_tornMat, { rx: -4.32, rz: -0.029, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.1, -0.8, L_tornMat, { rx: -4.712, rz: -0.344, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.429, -0.739, L_tornMat, { rx: -5.105, rz: -0.447, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.708, -0.566, L_tornMat, { rx: -5.498, rz: -0.285, cast: false, recv: false }).visible = false;
box(L_fuse, 0.34, 0.07, 0.1, 3.48, 0.895, -0.306, L_tornMat, { rx: -5.89, rz: 0.469, cast: false, recv: false }).visible = false;
const L_breakTeeth = L_fuse.children.slice(-16);
// Longitudinal stringers following the fuselage taper.
box(L_fuse, 1.75, 0.028, 0.045, -4.48, 0.852, 0.17, L_oliveDarkMat, { rx: -0.22, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, 1.005, 0.201, L_oliveDarkMat, { rx: -0.22, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, 1.026, 0.205, L_oliveDarkMat, { rx: -0.22, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, 1.016, 0.203, L_oliveDarkMat, { rx: -0.22, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, 0.955, 0.19, L_oliveDarkMat, { rx: -0.22, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, 0.672, 0.143, L_oliveDarkMat, { rx: -0.22, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, 0.648, 0.527, L_oliveDarkMat, { rx: -0.744, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, 0.763, 0.624, L_oliveDarkMat, { rx: -0.744, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, 0.779, 0.637, L_oliveDarkMat, { rx: -0.744, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, 0.771, 0.631, L_oliveDarkMat, { rx: -0.744, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, 0.726, 0.59, L_oliveDarkMat, { rx: -0.744, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, 0.499, 0.445, L_oliveDarkMat, { rx: -0.744, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, 0.275, 0.743, L_oliveDarkMat, { rx: -1.267, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, 0.322, 0.879, L_oliveDarkMat, { rx: -1.267, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, 0.328, 0.898, L_oliveDarkMat, { rx: -1.267, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, 0.325, 0.889, L_oliveDarkMat, { rx: -1.267, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, 0.308, 0.831, L_oliveDarkMat, { rx: -1.267, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, 0.184, 0.627, L_oliveDarkMat, { rx: -1.267, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, -0.166, 0.76, L_oliveDarkMat, { rx: -1.791, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, -0.2, 0.899, L_oliveDarkMat, { rx: -1.791, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, -0.205, 0.918, L_oliveDarkMat, { rx: -1.791, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, -0.203, 0.909, L_oliveDarkMat, { rx: -1.791, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, -0.185, 0.85, L_oliveDarkMat, { rx: -1.791, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, -0.188, 0.642, L_oliveDarkMat, { rx: -1.791, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, -0.557, 0.573, L_oliveDarkMat, { rx: -2.314, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, -0.664, 0.678, L_oliveDarkMat, { rx: -2.314, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, -0.678, 0.692, L_oliveDarkMat, { rx: -2.314, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, -0.671, 0.686, L_oliveDarkMat, { rx: -2.314, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, -0.623, 0.641, L_oliveDarkMat, { rx: -2.314, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, -0.519, 0.484, L_oliveDarkMat, { rx: -2.314, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, -0.794, 0.233, L_oliveDarkMat, { rx: -2.838, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, -0.944, 0.275, L_oliveDarkMat, { rx: -2.838, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, -0.963, 0.281, L_oliveDarkMat, { rx: -2.838, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, -0.954, 0.279, L_oliveDarkMat, { rx: -2.838, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, -0.888, 0.26, L_oliveDarkMat, { rx: -2.838, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, -0.719, 0.197, L_oliveDarkMat, { rx: -2.838, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, -0.812, -0.17, L_oliveDarkMat, { rx: -3.362, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, -0.965, -0.201, L_oliveDarkMat, { rx: -3.362, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, -0.986, -0.205, L_oliveDarkMat, { rx: -3.362, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, -0.976, -0.203, L_oliveDarkMat, { rx: -3.362, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, -0.908, -0.19, L_oliveDarkMat, { rx: -3.362, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, -0.734, -0.143, L_oliveDarkMat, { rx: -3.362, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, -0.608, -0.527, L_oliveDarkMat, { rx: -3.885, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, -0.723, -0.624, L_oliveDarkMat, { rx: -3.885, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, -0.739, -0.637, L_oliveDarkMat, { rx: -3.885, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, -0.731, -0.631, L_oliveDarkMat, { rx: -3.885, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, -0.679, -0.59, L_oliveDarkMat, { rx: -3.885, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, -0.561, -0.445, L_oliveDarkMat, { rx: -3.885, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, -0.235, -0.743, L_oliveDarkMat, { rx: -4.409, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, -0.282, -0.879, L_oliveDarkMat, { rx: -4.409, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, -0.288, -0.898, L_oliveDarkMat, { rx: -4.409, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, -0.285, -0.889, L_oliveDarkMat, { rx: -4.409, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, -0.262, -0.831, L_oliveDarkMat, { rx: -4.409, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, -0.247, -0.627, L_oliveDarkMat, { rx: -4.409, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, 0.206, -0.76, L_oliveDarkMat, { rx: -4.932, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, 0.24, -0.899, L_oliveDarkMat, { rx: -4.932, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, 0.245, -0.918, L_oliveDarkMat, { rx: -4.932, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, 0.243, -0.909, L_oliveDarkMat, { rx: -4.932, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, 0.231, -0.85, L_oliveDarkMat, { rx: -4.932, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, 0.126, -0.642, L_oliveDarkMat, { rx: -4.932, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, 0.597, -0.573, L_oliveDarkMat, { rx: -5.456, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, 0.704, -0.678, L_oliveDarkMat, { rx: -5.456, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, 0.718, -0.692, L_oliveDarkMat, { rx: -5.456, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, 0.711, -0.686, L_oliveDarkMat, { rx: -5.456, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, 0.669, -0.641, L_oliveDarkMat, { rx: -5.456, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, 0.457, -0.484, L_oliveDarkMat, { rx: -5.456, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -4.48, 0.834, -0.233, L_oliveDarkMat, { rx: -5.98, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -2.68, 0.984, -0.275, L_oliveDarkMat, { rx: -5.98, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, -0.88, 1.003, -0.281, L_oliveDarkMat, { rx: -5.98, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 0.92, 0.994, -0.279, L_oliveDarkMat, { rx: -5.98, cast: false, recv: false });
box(L_fuse, 1.75, 0.028, 0.045, 2.72, 0.934, -0.26, L_oliveDarkMat, { rx: -5.98, cast: false, recv: false });
box(L_tailSection, 1.75, 0.028, 0.045, 1.17, 0.656, -0.197, L_oliveDarkMat, { rx: -5.98, cast: false, recv: false });
// Rivet rows along fuselage seams.
L_rivet(L_fuse, -5.45, 0.459, 0.238, 0.02);
L_rivet(L_fuse, -5.01, 0.598, 0.299, 0.02);
L_rivet(L_fuse, -4.57, 0.782, 0.336, 0.02);
L_rivet(L_fuse, -4.13, 0.859, 0.37, 0.02);
L_rivet(L_fuse, -3.69, 0.901, 0.389, 0.02);
L_rivet(L_fuse, -3.25, 0.931, 0.402, 0.02);
L_rivet(L_fuse, -2.81, 0.94, 0.406, 0.02);
L_rivet(L_fuse, -2.37, 0.949, 0.41, 0.02);
L_rivet(L_fuse, -1.93, 0.957, 0.413, 0.02);
L_rivet(L_fuse, -1.49, 0.959, 0.414, 0.02);
L_rivet(L_fuse, -1.05, 0.961, 0.415, 0.02);
L_rivet(L_fuse, -0.61, 0.963, 0.416, 0.02);
L_rivet(L_fuse, -0.17, 0.965, 0.417, 0.02);
L_rivet(L_fuse, 0.27, 0.962, 0.416, 0.02);
L_rivet(L_fuse, 0.71, 0.956, 0.413, 0.02);
L_rivet(L_fuse, 1.15, 0.95, 0.41, 0.02);
L_rivet(L_fuse, 1.59, 0.943, 0.407, 0.02);
L_rivet(L_fuse, 2.03, 0.936, 0.404, 0.02);
L_rivet(L_fuse, 2.47, 0.908, 0.392, 0.02);
L_rivet(L_fuse, 2.91, 0.886, 0.38, 0.02);
L_rivet(L_tailSection, 0, 0.784, 0.367, 0.02);
L_rivet(L_tailSection, 0.44, 0.727, 0.339, 0.02);
L_rivet(L_tailSection, 0.88, 0.67, 0.311, 0.02);
L_rivet(L_tailSection, 1.32, 0.601, 0.278, 0.02);
L_rivet(L_tailSection, 1.76, 0.524, 0.241, 0.02);
L_rivet(L_tailSection, 2.2, 0.434, 0.199, 0.02);
L_rivet(L_fuse, -5.45, 0.218, 0.474, 0.02);
L_rivet(L_fuse, -5.01, 0.295, 0.596, 0.02);
L_rivet(L_fuse, -4.57, 0.441, 0.671, 0.02);
L_rivet(L_fuse, -4.13, 0.484, 0.738, 0.02);
L_rivet(L_fuse, -3.69, 0.507, 0.775, 0.02);
L_rivet(L_fuse, -3.25, 0.523, 0.802, 0.02);
L_rivet(L_fuse, -2.81, 0.528, 0.81, 0.02);
L_rivet(L_fuse, -2.37, 0.533, 0.817, 0.02);
L_rivet(L_fuse, -1.93, 0.538, 0.824, 0.02);
L_rivet(L_fuse, -1.49, 0.539, 0.826, 0.02);
L_rivet(L_fuse, -1.05, 0.54, 0.828, 0.02);
L_rivet(L_fuse, -0.61, 0.541, 0.83, 0.02);
L_rivet(L_fuse, -0.17, 0.542, 0.832, 0.02);
L_rivet(L_fuse, 0.27, 0.541, 0.829, 0.02);
L_rivet(L_fuse, 0.71, 0.537, 0.823, 0.02);
L_rivet(L_fuse, 1.15, 0.534, 0.818, 0.02);
L_rivet(L_fuse, 1.59, 0.53, 0.812, 0.02);
L_rivet(L_fuse, 2.03, 0.526, 0.806, 0.02);
L_rivet(L_fuse, 2.47, 0.511, 0.781, 0.02);
L_rivet(L_fuse, 2.91, 0.501, 0.757, 0.02);
L_rivet(L_tailSection, 0, 0.412, 0.732, 0.02);
L_rivet(L_tailSection, 0.44, 0.383, 0.677, 0.02);
L_rivet(L_tailSection, 0.88, 0.355, 0.621, 0.02);
L_rivet(L_tailSection, 1.32, 0.319, 0.554, 0.02);
L_rivet(L_tailSection, 1.76, 0.279, 0.481, 0.02);
L_rivet(L_tailSection, 2.2, 0.232, 0.396, 0.02);
L_rivet(L_fuse, -5.45, -0.08, 0.547, 0.02);
L_rivet(L_fuse, -5.01, -0.079, 0.688, 0.02);
L_rivet(L_fuse, -4.57, 0.021, 0.773, 0.02);
L_rivet(L_fuse, -4.13, 0.021, 0.851, 0.02);
L_rivet(L_fuse, -3.69, 0.021, 0.893, 0.02);
L_rivet(L_fuse, -3.25, 0.021, 0.924, 0.02);
L_rivet(L_fuse, -2.81, 0.021, 0.933, 0.02);
L_rivet(L_fuse, -2.37, 0.021, 0.942, 0.02);
L_rivet(L_fuse, -1.93, 0.021, 0.95, 0.02);
L_rivet(L_fuse, -1.49, 0.021, 0.952, 0.02);
L_rivet(L_fuse, -1.05, 0.021, 0.954, 0.02);
L_rivet(L_fuse, -0.61, 0.021, 0.957, 0.02);
L_rivet(L_fuse, -0.17, 0.021, 0.959, 0.02);
L_rivet(L_fuse, 0.27, 0.021, 0.956, 0.02);
L_rivet(L_fuse, 0.71, 0.021, 0.949, 0.02);
L_rivet(L_fuse, 1.15, 0.021, 0.943, 0.02);
L_rivet(L_fuse, 1.59, 0.021, 0.937, 0.02);
L_rivet(L_fuse, 2.03, 0.021, 0.929, 0.02);
L_rivet(L_fuse, 2.47, 0.021, 0.901, 0.02);
L_rivet(L_fuse, 2.91, 0.027, 0.873, 0.02);
L_rivet(L_tailSection, 0, -0.047, 0.844, 0.02);
L_rivet(L_tailSection, 0.44, -0.041, 0.78, 0.02);
L_rivet(L_tailSection, 0.88, -0.035, 0.716, 0.02);
L_rivet(L_tailSection, 1.32, -0.028, 0.639, 0.02);
L_rivet(L_tailSection, 1.76, -0.022, 0.555, 0.02);
L_rivet(L_tailSection, 2.2, -0.016, 0.456, 0.02);
L_rivet(L_fuse, -5.45, -0.377, 0.475, 0.02);
L_rivet(L_fuse, -5.01, -0.454, 0.597, 0.02);
L_rivet(L_fuse, -4.57, -0.4, 0.671, 0.02);
L_rivet(L_fuse, -4.13, -0.442, 0.739, 0.02);
L_rivet(L_fuse, -3.69, -0.465, 0.776, 0.02);
L_rivet(L_fuse, -3.25, -0.482, 0.802, 0.02);
L_rivet(L_fuse, -2.81, -0.487, 0.81, 0.02);
L_rivet(L_fuse, -2.37, -0.492, 0.818, 0.02);
L_rivet(L_fuse, -1.93, -0.496, 0.825, 0.02);
L_rivet(L_fuse, -1.49, -0.497, 0.827, 0.02);
L_rivet(L_fuse, -1.05, -0.498, 0.829, 0.02);
L_rivet(L_fuse, -0.61, -0.5, 0.831, 0.02);
L_rivet(L_fuse, -0.17, -0.501, 0.832, 0.02);
L_rivet(L_fuse, 0.27, -0.499, 0.83, 0.02);
L_rivet(L_fuse, 0.71, -0.496, 0.824, 0.02);
L_rivet(L_fuse, 1.15, -0.492, 0.819, 0.02);
L_rivet(L_fuse, 1.59, -0.489, 0.813, 0.02);
L_rivet(L_fuse, 2.03, -0.485, 0.806, 0.02);
L_rivet(L_fuse, 2.47, -0.469, 0.782, 0.02);
L_rivet(L_fuse, 2.91, -0.448, 0.758, 0.02);
L_rivet(L_tailSection, 0, -0.507, 0.733, 0.02);
L_rivet(L_tailSection, 0.44, -0.465, 0.677, 0.02);
L_rivet(L_tailSection, 0.88, -0.424, 0.621, 0.02);
L_rivet(L_tailSection, 1.32, -0.376, 0.555, 0.02);
L_rivet(L_tailSection, 1.76, -0.324, 0.482, 0.02);
L_rivet(L_tailSection, 2.2, -0.264, 0.396, 0.02);
L_rivet(L_fuse, -5.45, -0.62, -0.237, 0.02);
L_rivet(L_fuse, -5.01, -0.758, -0.298, 0.02);
L_rivet(L_fuse, -4.57, -0.743, -0.335, 0.02);
L_rivet(L_fuse, -4.13, -0.82, -0.369, 0.02);
L_rivet(L_fuse, -3.69, -0.861, -0.387, 0.02);
L_rivet(L_fuse, -3.25, -0.892, -0.401, 0.02);
L_rivet(L_fuse, -2.81, -0.901, -0.405, 0.02);
L_rivet(L_fuse, -2.37, -0.91, -0.409, 0.02);
L_rivet(L_fuse, -1.93, -0.917, -0.412, 0.02);
L_rivet(L_fuse, -1.49, -0.92, -0.413, 0.02);
L_rivet(L_fuse, -1.05, -0.922, -0.414, 0.02);
L_rivet(L_fuse, -0.61, -0.924, -0.415, 0.02);
L_rivet(L_fuse, -0.17, -0.926, -0.416, 0.02);
L_rivet(L_fuse, 0.27, -0.923, -0.414, 0.02);
L_rivet(L_fuse, 0.71, -0.916, -0.412, 0.02);
L_rivet(L_fuse, 1.15, -0.91, -0.409, 0.02);
L_rivet(L_fuse, 1.59, -0.904, -0.406, 0.02);
L_rivet(L_fuse, 2.03, -0.896, -0.403, 0.02);
L_rivet(L_fuse, 2.47, -0.869, -0.39, 0.02);
L_rivet(L_fuse, 2.91, -0.835, -0.378, 0.02);
L_rivet(L_tailSection, 0, -0.881, -0.366, 0.02);
L_rivet(L_tailSection, 0.44, -0.811, -0.338, 0.02);
L_rivet(L_tailSection, 0.88, -0.741, -0.31, 0.02);
L_rivet(L_tailSection, 1.32, -0.659, -0.277, 0.02);
L_rivet(L_tailSection, 1.76, -0.57, -0.24, 0.02);
L_rivet(L_tailSection, 2.2, -0.467, -0.198, 0.02);
L_rivet(L_fuse, -5.45, -0.379, -0.474, 0.02);
L_rivet(L_fuse, -5.01, -0.456, -0.596, 0.02);
L_rivet(L_fuse, -4.57, -0.402, -0.67, 0.02);
L_rivet(L_fuse, -4.13, -0.445, -0.738, 0.02);
L_rivet(L_fuse, -3.69, -0.468, -0.774, 0.02);
L_rivet(L_fuse, -3.25, -0.485, -0.801, 0.02);
L_rivet(L_fuse, -2.81, -0.49, -0.809, 0.02);
L_rivet(L_fuse, -2.37, -0.495, -0.817, 0.02);
L_rivet(L_fuse, -1.93, -0.499, -0.824, 0.02);
L_rivet(L_fuse, -1.49, -0.5, -0.825, 0.02);
L_rivet(L_fuse, -1.05, -0.501, -0.827, 0.02);
L_rivet(L_fuse, -0.61, -0.503, -0.829, 0.02);
L_rivet(L_fuse, -0.17, -0.504, -0.831, 0.02);
L_rivet(L_fuse, 0.27, -0.502, -0.828, 0.02);
L_rivet(L_fuse, 0.71, -0.499, -0.823, 0.02);
L_rivet(L_fuse, 1.15, -0.495, -0.817, 0.02);
L_rivet(L_fuse, 1.59, -0.492, -0.812, 0.02);
L_rivet(L_fuse, 2.03, -0.487, -0.805, 0.02);
L_rivet(L_fuse, 2.47, -0.472, -0.781, 0.02);
L_rivet(L_fuse, 2.91, -0.451, -0.756, 0.02);
L_rivet(L_tailSection, 0, -0.509, -0.732, 0.02);
L_rivet(L_tailSection, 0.44, -0.468, -0.676, 0.02);
L_rivet(L_tailSection, 0.88, -0.426, -0.62, 0.02);
L_rivet(L_tailSection, 1.32, -0.378, -0.554, 0.02);
L_rivet(L_tailSection, 1.76, -0.326, -0.481, 0.02);
L_rivet(L_tailSection, 2.2, -0.266, -0.396, 0.02);
L_rivet(L_fuse, -5.45, -0.081, -0.547, 0.02);
L_rivet(L_fuse, -5.01, -0.082, -0.688, 0.02);
L_rivet(L_fuse, -4.57, 0.018, -0.773, 0.02);
L_rivet(L_fuse, -4.13, 0.018, -0.851, 0.02);
L_rivet(L_fuse, -3.69, 0.018, -0.893, 0.02);
L_rivet(L_fuse, -3.25, 0.018, -0.924, 0.02);
L_rivet(L_fuse, -2.81, 0.018, -0.933, 0.02);
L_rivet(L_fuse, -2.37, 0.018, -0.942, 0.02);
L_rivet(L_fuse, -1.93, 0.018, -0.95, 0.02);
L_rivet(L_fuse, -1.49, 0.018, -0.952, 0.02);
L_rivet(L_fuse, -1.05, 0.018, -0.954, 0.02);
L_rivet(L_fuse, -0.61, 0.017, -0.957, 0.02);
L_rivet(L_fuse, -0.17, 0.017, -0.959, 0.02);
L_rivet(L_fuse, 0.27, 0.018, -0.956, 0.02);
L_rivet(L_fuse, 0.71, 0.018, -0.949, 0.02);
L_rivet(L_fuse, 1.15, 0.018, -0.943, 0.02);
L_rivet(L_fuse, 1.59, 0.018, -0.937, 0.02);
L_rivet(L_fuse, 2.03, 0.018, -0.929, 0.02);
L_rivet(L_fuse, 2.47, 0.018, -0.901, 0.02);
L_rivet(L_fuse, 2.91, 0.024, -0.873, 0.02);
L_rivet(L_tailSection, 0, -0.05, -0.844, 0.02);
L_rivet(L_tailSection, 0.44, -0.044, -0.78, 0.02);
L_rivet(L_tailSection, 0.88, -0.037, -0.716, 0.02);
L_rivet(L_tailSection, 1.32, -0.031, -0.639, 0.02);
L_rivet(L_tailSection, 1.76, -0.024, -0.555, 0.02);
L_rivet(L_tailSection, 2.2, -0.018, -0.456, 0.02);
L_rivet(L_fuse, -5.45, 0.458, -0.239, 0.02);
L_rivet(L_fuse, -5.01, 0.597, -0.301, 0.02);
L_rivet(L_fuse, -4.57, 0.781, -0.339, 0.02);
L_rivet(L_fuse, -4.13, 0.858, -0.373, 0.02);
L_rivet(L_fuse, -3.69, 0.899, -0.391, 0.02);
L_rivet(L_fuse, -3.25, 0.93, -0.405, 0.02);
L_rivet(L_fuse, -2.81, 0.939, -0.409, 0.02);
L_rivet(L_fuse, -2.37, 0.947, -0.413, 0.02);
L_rivet(L_fuse, -1.93, 0.955, -0.416, 0.02);
L_rivet(L_fuse, -1.49, 0.957, -0.417, 0.02);
L_rivet(L_fuse, -1.05, 0.959, -0.418, 0.02);
L_rivet(L_fuse, -0.61, 0.961, -0.419, 0.02);
L_rivet(L_fuse, -0.17, 0.964, -0.42, 0.02);
L_rivet(L_fuse, 0.27, 0.961, -0.418, 0.02);
L_rivet(L_fuse, 0.71, 0.954, -0.416, 0.02);
L_rivet(L_fuse, 1.15, 0.948, -0.413, 0.02);
L_rivet(L_fuse, 1.59, 0.942, -0.41, 0.02);
L_rivet(L_fuse, 2.03, 0.934, -0.407, 0.02);
L_rivet(L_fuse, 2.47, 0.906, -0.394, 0.02);
L_rivet(L_fuse, 2.91, 0.885, -0.382, 0.02);
L_rivet(L_tailSection, 0, 0.783, -0.37, 0.02);
L_rivet(L_tailSection, 0.44, 0.726, -0.342, 0.02);
L_rivet(L_tailSection, 0.88, 0.669, -0.313, 0.02);
L_rivet(L_tailSection, 1.32, 0.6, -0.28, 0.02);
L_rivet(L_tailSection, 1.76, 0.523, -0.243, 0.02);
L_rivet(L_tailSection, 2.2, 0.433, -0.2, 0.02);
// Cabin windows, frames, hatches and doors.
box(L_fuse, 0.34, 0.3, 0.035, -2.35, 0.36, 0.914, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -2.35, 0.36, 0.939, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, -1.75, 0.36, 0.922, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -1.75, 0.36, 0.947, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, -1.15, 0.36, 0.925, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -1.15, 0.36, 0.95, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, -0.55, 0.36, 0.927, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -0.55, 0.36, 0.952, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 0.05, 0.36, 0.929, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 0.05, 0.36, 0.954, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 0.65, 0.36, 0.921, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 0.65, 0.36, 0.946, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 1.25, 0.36, 0.913, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 1.25, 0.36, 0.938, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 1.85, 0.36, 0.904, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 1.85, 0.36, 0.929, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 2.45, 0.36, 0.874, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 2.45, 0.36, 0.899, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 3, 0.367, 0.84, L_frameMat, { ry: 0, rx: -0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 3, 0.367, 0.865, L_glassDarkMat, { ry: 0, rx: -0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, -2.35, 0.36, -0.914, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -2.35, 0.36, -0.939, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, -1.75, 0.36, -0.922, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -1.75, 0.36, -0.947, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, -1.15, 0.36, -0.925, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -1.15, 0.36, -0.95, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, -0.55, 0.36, -0.927, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, -0.55, 0.36, -0.952, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 0.05, 0.36, -0.929, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 0.05, 0.36, -0.954, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 0.65, 0.36, -0.921, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 0.65, 0.36, -0.946, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 1.25, 0.36, -0.913, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 1.25, 0.36, -0.938, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 1.85, 0.36, -0.904, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 1.85, 0.36, -0.929, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 2.45, 0.36, -0.874, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 2.45, 0.36, -0.899, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.34, 0.3, 0.035, 3, 0.367, -0.84, L_frameMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
pln(L_fuse, 0.26, 0.22, 3, 0.367, -0.865, L_glassDarkMat, { ry: 3.142, rx: 0.32, cast: false, recv: false });
box(L_fuse, 0.62, 1.05, 0.04, 2.95, -0.05, 0.82, L_oliveDarkMat, { ry: 0, rx: -0.1 });
pln(L_fuse, 0.3, 0.3, 2.95, 0.28, 0.85, L_glassDarkMat, { ry: 0, cast: false, recv: false });
L_bar(L_fuse, 3.18, -0.05, 0.86, 3.18, -0.3, 0.86, 0.022, L_metalMat);
box(L_fuse, 0.8, 0.05, 0.5, -1.7, 0.98, 0.3, L_oliveDarkMat, { rz: 0.03, rx: 0.3, cast: false });
box(L_fuse, 0.95, 0.55, 0.04, 0.55, 0.62, 0.86, L_brownMat, { ry: 0, rx: -0.55, cast: false });
L_disc(L_fuse, 0.17, 2.35, -0.52, 0.8, L_glassDarkMat, { rx: 1.571, cast: false });
box(L_fuse, 0.3, 0.035, 0.16, 2.75, -0.72, 0.72, L_metalDarkMat, { cast: false });
box(L_fuse, 0.3, 0.035, 0.16, 2.97, -0.88, 0.77, L_metalDarkMat, { cast: false });
box(L_fuse, 0.3, 0.035, 0.16, 3.19, -1.04, 0.82, L_metalDarkMat, { cast: false });
box(L_fuse, 0.62, 1.05, 0.04, 2.95, -0.05, -0.82, L_oliveDarkMat, { ry: 3.142, rx: 0.1 });
pln(L_fuse, 0.3, 0.3, 2.95, 0.28, -0.85, L_glassDarkMat, { ry: 3.142, cast: false, recv: false });
L_bar(L_fuse, 3.18, -0.05, -0.86, 3.18, -0.3, -0.86, 0.022, L_metalMat);
box(L_fuse, 0.8, 0.05, 0.5, -1.7, 0.98, -0.3, L_oliveDarkMat, { rz: 0.03, rx: -0.3, cast: false });
box(L_fuse, 0.95, 0.55, 0.04, 0.55, 0.62, -0.86, L_brownMat, { ry: 3.142, rx: 0.55, cast: false });
L_disc(L_fuse, 0.17, 2.35, -0.52, -0.8, L_glassDarkMat, { rx: -1.571, cast: false });
box(L_fuse, 0.3, 0.035, 0.16, 2.75, -0.72, -0.72, L_metalDarkMat, { cast: false });
box(L_fuse, 0.3, 0.035, 0.16, 2.97, -0.88, -0.77, L_metalDarkMat, { cast: false });
box(L_fuse, 0.3, 0.035, 0.16, 3.19, -1.04, -0.82, L_metalDarkMat, { cast: false });
// RAF markings, squadron codes, serial, mission tally.
pln(L_fuse, 1.25, 1.25, 1.95, 0.12, 0.955, L_roundelMat, { ry: 0, cast: false, recv: false });
pln(L_fuse, 1.7, 0.53, 0.55, 0.1, 0.985, L_codeMat, { ry: 0, cast: false, recv: false });
pln(L_tailSection, 1.15, 0.29, 1.25, 0.18, 0.68, L_serialMat, { ry: 0, cast: false, recv: false });
pln(L_fuse, 0.85, 0.85, -4.55, 0.05, 0.8, L_roundelMat, { ry: 0, cast: false, recv: false });
pln(L_fuse, 1.25, 1.25, 1.95, 0.12, -0.955, L_roundelMat, { ry: 3.142, cast: false, recv: false });
pln(L_fuse, 1.7, 0.53, 0.55, 0.1, -0.985, L_codeMat, { ry: 3.142, cast: false, recv: false });
pln(L_tailSection, 1.15, 0.29, 1.25, 0.18, -0.68, L_serialMat, { ry: 3.142, cast: false, recv: false });
pln(L_fuse, 0.85, 0.85, -4.55, 0.05, -0.8, L_roundelMat, { ry: 3.142, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.95, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.84, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.73, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.62, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.51, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.4, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.29, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.18, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -4.07, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -3.96, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -3.85, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -3.74, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -3.63, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
box(L_fuse, 0.05, 0.16, 0.02, -3.52, -0.42, 0.78, L_bombBandMat, { rz: 0.5, cast: false, recv: false });
const L_noseArt = label(L_fuse, 'DS664', -4.35, 0.52, 0.86, 0.55, { fg: '#f2e7cf', bg: 'none' });
const L_rescueLabel = label(L_fuse, 'RESCUE', 2.95, 0.62, 0.88, 0.34, { fg: '#f2e7cf', bg: 'none' });
const L_noStepLabel = label(L_fuse, 'NO STEP', -0.4, 1.02, 0.55, 0.3, { fg: '#f2e7cf', bg: 'none' });
L_noStepLabel.rotation.x = -0.7;
// Cockpit glazing, frames, seats, instrument panel, astrodome.
const L_cockpit = grp(L_fuse, -3.35, 0.72, 0, 'cockpit');
box(L_cockpit, 1.9, 0.5, 1.15, 0, -0.28, 0, L_camoMat, {});
box(L_cockpit, 0.16, 0.72, 1.05, -0.78, 0.05, 0, L_interiorMat, { rz: 0.28 });
for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++)
L_disc(L_cockpit, 0.075, -0.68, 0.24 - j * 0.2, -0.36 + i * 0.24, L_gaugeMat, { rz: Math.PI / 2 - 0.28, cast: false, recv: false });
box(L_cockpit, 0.34, 0.1, 0.42, 0.05, -0.32, 0.3, L_leatherMat, {});
box(L_cockpit, 0.12, 0.62, 0.42, 0.24, -0.02, 0.3, L_leatherMat, { rz: -0.16 });
box(L_cockpit, 0.2, 0.2, 0.3, 0.3, 0.38, 0.3, L_leatherMat, {});
box(L_cockpit, 0.34, 0.1, 0.42, 0.05, -0.32, -0.3, L_leatherMat, {});
box(L_cockpit, 0.12, 0.62, 0.42, 0.24, -0.02, -0.3, L_leatherMat, { rz: -0.16 });
box(L_cockpit, 0.2, 0.2, 0.3, 0.3, 0.38, -0.3, L_leatherMat, {});
L_bar(L_cockpit, -0.35, -0.42, 0.3, -0.5, -0.02, 0.3, 0.03, L_gunmetalMat);
tor(L_cockpit, 0.14, 0.028, -0.52, 0.02, 0.3, L_gunmetalMat, { ry: Math.PI / 2 });
box(L_cockpit, 0.3, 0.08, 0.2, -0.62, 0.42, 0.3, L_panelMat, {});
L_disc(L_cockpit, 0.07, -0.72, 0.48, 0.3, L_glassMat, { rz: Math.PI / 2, cast: false });
box(L_cockpit, 0.7, 0.16, 0.3, 0.1, -0.4, 0, L_panelMat, {});
for (let i = 0; i < 6; i++) box(L_cockpit, 0.07, 0.14, 0.05, -0.15 + i * 0.1, -0.28, 0, i % 2 ? L_rustMat : L_brassMat, { rz: -0.4, cast: false });
pln(L_cockpit, 0.55, 0.52, -0.92, 0.28, 0.28, L_glassMat, { rx: 0, ry: 0.35, rz: 0.42, cast: false, recv: false });
pln(L_cockpit, 0.55, 0.52, -0.92, 0.28, -0.28, L_glassMat, { rx: 0, ry: -0.35, rz: 0.42, cast: false, recv: false });
pln(L_cockpit, 0.5, 0.4, -0.95, 0.05, 0, L_glassMat, { rx: 0, ry: 0, rz: 0.5, cast: false, recv: false });
pln(L_cockpit, 0.6, 0.42, -0.55, 0.55, 0.3, L_glassMat, { rx: -0.5, ry: 0.2, rz: 0.15, cast: false, recv: false });
pln(L_cockpit, 0.6, 0.42, -0.55, 0.55, -0.3, L_glassMat, { rx: 0.5, ry: -0.2, rz: 0.15, cast: false, recv: false });
pln(L_cockpit, 0.65, 0.4, -0.05, 0.62, 0.32, L_glassMat, { rx: -0.65, ry: 0, rz: 0, cast: false, recv: false });
pln(L_cockpit, 0.65, 0.4, -0.05, 0.62, -0.32, L_glassMat, { rx: 0.65, ry: 0, rz: 0, cast: false, recv: false });
pln(L_cockpit, 0.55, 0.38, 0.45, 0.58, 0.3, L_glassMat, { rx: -0.6, ry: 0, rz: -0.1, cast: false, recv: false });
pln(L_cockpit, 0.55, 0.38, 0.45, 0.58, -0.3, L_glassMat, { rx: 0.6, ry: 0, rz: -0.1, cast: false, recv: false });
pln(L_cockpit, 0.75, 0.5, -0.35, 0.22, 0.58, L_glassMat, { rx: 0, ry: 0, rz: 0, cast: false, recv: false });
pln(L_cockpit, 0.75, 0.5, -0.35, 0.22, -0.58, L_glassMat, { rx: 0, ry: 3.142, rz: 0, cast: false, recv: false });
pln(L_cockpit, 0.7, 0.5, 0.35, 0.22, 0.58, L_glassMat, { rx: 0, ry: 0, rz: 0, cast: false, recv: false });
pln(L_cockpit, 0.7, 0.5, 0.35, 0.22, -0.58, L_glassMat, { rx: 0, ry: 3.142, rz: 0, cast: false, recv: false });
pln(L_cockpit, 0.45, 0.45, 0.82, 0.3, 0.4, L_glassMat, { rx: 0, ry: 0.6, rz: -0.3, cast: false, recv: false });
pln(L_cockpit, 0.45, 0.45, 0.82, 0.3, -0.4, L_glassMat, { rx: 0, ry: -0.6, rz: -0.3, cast: false, recv: false });
pln(L_cockpit, 0.55, 0.45, 0.85, 0.05, 0, L_glassMat, { rx: 0, ry: 0, rz: -0.45, cast: false, recv: false });
pln(L_cockpit, 0.5, 0.36, -0.7, 0.52, 0, L_glassMat, { rx: 0, ry: 0, rz: 0.35, cast: false, recv: false });
pln(L_cockpit, 0.6, 0.5, 0.15, 0.7, 0, L_glassMat, { rx: -1.35, ry: 0, rz: 0, cast: false, recv: false });
L_bar(L_cockpit, -1.05, -0.05, 0.55, -0.75, 0.55, 0.45, 0.032, L_frameMat);
L_bar(L_cockpit, -1.05, -0.05, -0.55, -0.75, 0.55, -0.45, 0.032, L_frameMat);
L_bar(L_cockpit, -0.75, 0.55, 0.45, 0.75, 0.62, 0.42, 0.032, L_frameMat);
L_bar(L_cockpit, -0.75, 0.55, -0.45, 0.75, 0.62, -0.42, 0.032, L_frameMat);
L_bar(L_cockpit, -0.75, 0.55, 0.45, -0.75, 0.55, -0.45, 0.032, L_frameMat);
L_bar(L_cockpit, 0.75, 0.62, 0.42, 0.75, 0.62, -0.42, 0.032, L_frameMat);
L_bar(L_cockpit, -0.1, 0.72, 0.44, -0.1, 0.72, -0.44, 0.032, L_frameMat);
L_bar(L_cockpit, -0.1, -0.05, 0.6, -0.1, 0.72, 0.44, 0.032, L_frameMat);
L_bar(L_cockpit, -0.1, -0.05, -0.6, -0.1, 0.72, -0.44, 0.032, L_frameMat);
L_bar(L_cockpit, 0.45, -0.05, 0.6, 0.45, 0.66, 0.43, 0.032, L_frameMat);
L_bar(L_cockpit, 0.45, -0.05, -0.6, 0.45, 0.66, -0.43, 0.032, L_frameMat);
L_bar(L_cockpit, -1.08, 0.25, 0, -0.8, 0.58, 0, 0.032, L_frameMat);
L_bar(L_cockpit, 0.95, -0.05, 0.5, 0.78, 0.55, 0.4, 0.032, L_frameMat);
L_bar(L_cockpit, 0.95, -0.05, -0.5, 0.78, 0.55, -0.4, 0.032, L_frameMat);
L_bar(L_cockpit, -1.05, -0.08, 0.58, 0.95, -0.08, 0.58, 0.032, L_frameMat);
L_bar(L_cockpit, -1.05, -0.08, -0.58, 0.95, -0.08, -0.58, 0.032, L_frameMat);
sph(L_fuse, 0.34, -2.05, 1.02, 0, L_glassMat, { sx: 1.15, sy: 0.72, sz: 1, seg: 18, cast: false });
tor(L_fuse, 0.34, 0.035, -2.05, 0.94, 0, L_frameMat, { rx: Math.PI / 2, cast: false });
L_bar(L_fuse, -2.38, 1.08, 0, -1.72, 1.08, 0, 0.025, L_frameMat);
L_bar(L_fuse, -2.05, 1.08, -0.32, -2.05, 1.08, 0.32, 0.025, L_frameMat);
// Bomb-aimer glazed nose below the front turret.
const L_noseGlaze = grp(L_fuse, -5.55, -0.32, 0, 'noseGlaze');
pln(L_noseGlaze, 0.5, 0.42, -0.35, 0.12, 0.22, L_glassMat, { rx: 0, ry: 0.5, rz: 0.5, cast: false, recv: false });
pln(L_noseGlaze, 0.5, 0.42, -0.35, 0.12, -0.22, L_glassMat, { rx: 0, ry: -0.5, rz: 0.5, cast: false, recv: false });
pln(L_noseGlaze, 0.45, 0.4, -0.42, -0.12, 0, L_glassMat, { rx: 0, ry: 0, rz: 0.7, cast: false, recv: false });
pln(L_noseGlaze, 0.55, 0.38, -0.1, -0.3, 0.25, L_glassMat, { rx: -0.7, ry: 0.3, rz: 0.2, cast: false, recv: false });
pln(L_noseGlaze, 0.55, 0.38, -0.1, -0.3, -0.25, L_glassMat, { rx: 0.7, ry: -0.3, rz: 0.2, cast: false, recv: false });
pln(L_noseGlaze, 0.6, 0.5, 0.25, 0.05, 0.42, L_glassMat, { rx: 0, ry: 0.25, rz: 0, cast: false, recv: false });
pln(L_noseGlaze, 0.6, 0.5, 0.25, 0.05, -0.42, L_glassMat, { rx: 0, ry: -0.25, rz: 0, cast: false, recv: false });
pln(L_noseGlaze, 0.6, 0.45, 0.05, -0.42, 0, L_glassMat, { rx: -1.2, ry: 0, rz: 0, cast: false, recv: false });
pln(L_noseGlaze, 0.45, 0.35, -0.28, 0.34, 0, L_glassMat, { rx: 0, ry: 0, rz: 0.45, cast: false, recv: false });
pln(L_noseGlaze, 0.45, 0.4, 0.55, -0.15, 0.3, L_glassMat, { rx: -0.4, ry: 0.4, rz: 0, cast: false, recv: false });
pln(L_noseGlaze, 0.45, 0.4, 0.55, -0.15, -0.3, L_glassMat, { rx: 0.4, ry: -0.4, rz: 0, cast: false, recv: false });
L_bar(L_noseGlaze, -0.55, 0.3, 0.35, -0.15, -0.45, 0.3, 0.03, L_frameMat);
L_bar(L_noseGlaze, -0.55, 0.3, -0.35, -0.15, -0.45, -0.3, 0.03, L_frameMat);
L_bar(L_noseGlaze, -0.55, 0.32, 0, -0.5, -0.35, 0, 0.03, L_frameMat);
L_bar(L_noseGlaze, -0.15, -0.48, 0.35, 0.7, -0.3, 0.4, 0.03, L_frameMat);
L_bar(L_noseGlaze, -0.15, -0.48, -0.35, 0.7, -0.3, -0.4, 0.03, L_frameMat);
L_bar(L_noseGlaze, 0.7, 0.3, 0.45, 0.7, -0.3, 0.4, 0.03, L_frameMat);
L_bar(L_noseGlaze, 0.7, 0.3, -0.45, 0.7, -0.3, -0.4, 0.03, L_frameMat);
L_bar(L_noseGlaze, -0.5, 0.35, 0.38, 0.7, 0.32, 0.45, 0.03, L_frameMat);
L_bar(L_noseGlaze, -0.5, 0.35, -0.38, 0.7, 0.32, -0.45, 0.03, L_frameMat);
box(L_noseGlaze, 0.5, 0.12, 0.4, 0.15, -0.35, 0, L_interiorMat, {});
box(L_noseGlaze, 0.22, 0.3, 0.18, -0.25, -0.05, 0, L_panelMat, { rz: 0.4 });
L_disc(L_noseGlaze, 0.09, -0.36, 0.08, 0, L_gaugeMat, { rz: Math.PI / 2, cast: false });
// Aerial mast, DF loop, wire aerials, pitot, vents, formation lights.
L_bar(L_fuse, -1.55, 0.95, 0, -1.62, 1.72, 0, 0.03, L_metalDarkMat);
cone(L_fuse, 0.07, 0.22, 8, -1.63, 1.8, 0, L_metalDarkMat, { rz: 0.09 });
tor(L_fuse, 0.21, 0.035, -0.85, 1.12, 0, L_frameMat, { ry: Math.PI / 2, cast: false });
box(L_fuse, 0.3, 0.12, 0.24, -0.85, 0.92, 0, L_oliveDarkMat, {});
const L_aerialWire = L_bar(L_fuse, -1.62, 1.74, 0, 4.9, 1.95, 2.55, 0.008, L_gunmetalMat);
const L_aerialWire2 = L_bar(L_fuse, -1.62, 1.74, 0, 4.9, 1.95, -2.55, 0.008, L_gunmetalMat);
L_breakables.push(L_aerialWire, L_aerialWire2);
L_bar(L_fuse, 0.9, 0.95, 0.55, 0.75, 1.45, 0.62, 0.022, L_metalDarkMat);
L_bar(L_fuse, 2.2, 0.88, -0.4, 2.05, 1.3, -0.48, 0.02, L_metalDarkMat);
for (let i = 0; i < 5; i++) box(L_fuse, 0.16, 0.05, 0.3, -2.7 + i * 0.24, 0.88, 0.55, L_metalDarkMat, { rx: 0.6, cast: false });
for (let i = 0; i < 5; i++) box(L_fuse, 0.16, 0.05, 0.3, -2.7 + i * 0.24, 0.88, -0.55, L_metalDarkMat, { rx: -0.6, cast: false });
for (let i = 0; i < 4; i++) L_disc(L_fuse, 0.09, -1.2 + i * 0.7, 1.0, 0.35, L_formationMat, { rx: -0.5, cast: false, recv: false });
// Turrets: glass dome, framing, four Browning guns each, seats, ammo.
function L_gun(parent, x, y, z, len) {
const g = grp(parent, x, y, z, 'gun');
box(g, 0.42, 0.16, 0.13, 0.08, 0, 0, L_gunmetalMat, {});
box(g, 0.3, 0.07, 0.09, 0.02, 0.12, 0, L_metalDarkMat, {});
cyl(g, 0.045, 0.045, len * 0.55, 10, -len * 0.3, 0.02, 0, L_metalDarkMat, { rz: Math.PI / 2 });
cyl(g, 0.028, 0.028, len * 0.6, 8, -len * 0.72, 0.02, 0, L_gunmetalMat, { rz: Math.PI / 2 });
cyl(g, 0.055, 0.055, 0.16, 10, -len * 0.98, 0.02, 0, L_gunmetalMat, { rz: Math.PI / 2 });
for (let i = 0; i < 4; i++) tor(g, 0.052, 0.012, -len * (0.18 + i * 0.13), 0.02, 0, L_gunmetalMat, { ry: Math.PI / 2, cast: false, recv: false });
box(g, 0.2, 0.2, 0.16, 0.32, -0.14, 0.1, L_oliveDarkMat, {});
for (let i = 0; i < 5; i++) box(g, 0.05, 0.05, 0.16, 0.2 - i * 0.02, -0.06 - i * 0.045, 0.07, L_brassMat, { rz: i * 0.18, cast: false, recv: false });
L_bar(g, 0.28, 0.05, -0.09, 0.42, 0.05, -0.09, 0.02, L_gunmetalMat);
L_bar(g, 0.28, -0.05, 0.09, 0.42, -0.05, 0.09, 0.02, L_gunmetalMat);
box(g, 0.06, 0.12, 0.04, -0.12, 0.16, 0, L_panelMat, { cast: false });
L_disc(g, 0.035, -0.16, 0.2, 0, L_glassMat, { rz: Math.PI / 2, cast: false });
return g;
}
function L_turret(parent, x, y, z, s, yaw, name) {
const g = grp(parent, x, y, z, name);
g.rotation.y = yaw;
g.scale.set(s, s, s);
cyl(g, 0.62, 0.7, 0.34, 20, 0, -0.12, 0, L_camoMat, {});
tor(g, 0.63, 0.045, 0, 0.06, 0, L_frameMat, { rx: Math.PI / 2 });
sph(g, 0.6, 0.04, 0.24, 0, L_glassMat, { sx: 1.08, sy: 0.88, sz: 0.98, seg: 20, cast: false });
tor(g, 0.58, 0.032, 0.04, 0.3, 0, L_frameMat, { rx: Math.PI / 2, cast: false });
tor(g, 0.5, 0.03, 0.04, 0.52, 0, L_frameMat, { rx: Math.PI / 2, cast: false });
tor(g, 0.6, 0.03, 0.04, 0.24, 0, L_frameMat, { ry: Math.PI / 2, cast: false });
for (let i = 0; i < 8; i++) {
const a = i / 8 * Math.PI * 2;
L_bar(g, 0.04 + Math.cos(a) * 0.6, 0.02, Math.sin(a) * 0.57, 0.04 + Math.cos(a) * 0.2, 0.74, Math.sin(a) * 0.19, 0.026, L_frameMat);
}
box(g, 0.24, 0.44, 0.72, -0.52, 0.28, 0, L_frameMat, {});
box(g, 0.1, 0.3, 0.6, -0.64, 0.3, 0, L_metalDarkMat, {});
const guns = [];
guns.push(L_gun(g, -0.55, 0.42, -0.26, 1.25));
guns.push(L_gun(g, -0.58, 0.36, -0.09, 1.35));
guns.push(L_gun(g, -0.58, 0.36, 0.09, 1.35));
guns.push(L_gun(g, -0.55, 0.42, 0.26, 1.25));
box(g, 0.4, 0.1, 0.44, 0.22, -0.05, 0, L_leatherMat, {});
box(g, 0.12, 0.55, 0.44, 0.42, 0.22, 0, L_leatherMat, { rz: -0.14 });
box(g, 0.3, 0.34, 0.2, 0.1, -0.18, 0.42, L_oliveDarkMat, {});
box(g, 0.3, 0.34, 0.2, 0.1, -0.18, -0.42, L_oliveDarkMat, {});
for (let i = 0; i < 6; i++) box(g, 0.05, 0.05, 0.05, -0.2 + i * 0.09, -0.3, 0.5, L_brassMat, { cast: false, recv: false });
L_bar(g, -0.1, -0.25, 0.3, -0.35, 0.05, 0.3, 0.025, L_gunmetalMat);
L_bar(g, -0.1, -0.25, -0.3, -0.35, 0.05, -0.3, 0.025, L_gunmetalMat);
box(g, 0.16, 0.22, 0.1, -0.38, 0.62, 0, L_panelMat, { cast: false });
L_disc(g, 0.06, -0.47, 0.66, 0, L_glassMat, { rz: Math.PI / 2, cast: false });
cyl(g, 0.09, 0.09, 0.5, 10, 0.45, -0.3, 0.35, L_metalMat, { cast: false });
cyl(g, 0.09, 0.09, 0.5, 10, 0.45, -0.3, -0.35, L_metalMat, { cast: false });
return { group: g, guns, baseYaw: yaw };
}
const L_turretNose = L_turret(L_fuse, -5.15, 0.52, 0, 0.82, 0, 'noseTurret');
const L_turretMid = L_turret(L_fuse, 0.95, 1.02, 0, 0.95, 0, 'midTurret');
const L_turretTail = L_turret(L_tailSection, 2.45, 0.22, 0, 0.92, Math.PI, 'tailTurret');
cyl(L_fuse, 0.72, 0.85, 0.4, 18, 0.95, 0.78, 0, L_camoMat, {});
cyl(L_tailSection, 0.55, 0.68, 0.5, 16, 2.2, 0.12, 0, L_camoMat, { rz: Math.PI / 2 });
// Wings: tapered panels, dihedral, de-icing boots, flaps, ailerons.
function L_wing(side) {
const g = grp(L_plane, 0, -0.18, 0, side > 0 ? 'wingPort' : 'wingStarboard');
g.rotation.x = -side * 0.065;
const panels = [
[0.55, 2.9, 0.3, -0.25], [1.65, 2.78, 0.28, -0.2], [2.75, 2.62, 0.26, -0.14],
[3.85, 2.44, 0.23, -0.07], [4.95, 2.24, 0.2, 0.0], [6.0, 2.0, 0.17, 0.08],
[6.95, 1.72, 0.14, 0.16], [7.7, 1.4, 0.11, 0.24],
];
for (const p of panels) {
box(g, p[1], p[2], 1.18, p[3], 0, side * p[0], L_wingMat, { ink: false });
box(g, p[1] * 0.94, p[2] * 0.55, 1.2, p[3] + 0.05, -p[2] * 0.42, side * p[0], L_nightBlackMat, {});
box(g, 0.34, p[2] * 1.04, 1.2, p[3] - p[1] / 2 + 0.14, 0, side * p[0], L_tireMat, {});
box(g, p[1] * 0.8, 0.03, 0.09, p[3] - 0.35, p[2] / 2 + 0.015, side * p[0], L_oliveDarkMat, { cast: false, recv: false });
box(g, p[1] * 0.8, 0.03, 0.09, p[3] + 0.55, p[2] / 2 + 0.015, side * p[0], L_oliveDarkMat, { cast: false, recv: false });
}
sph(g, 0.62, 0.28, 0, side * 8.22, L_wingMat, { sx: 1.15, sy: 0.16, sz: 0.55, seg: 16 });
box(g, 1.15, 0.09, 0.5, 0.3, 0.02, side * 8.05, L_oliveDarkMat, {});
const flapIn = grp(g, 1.08, -0.02, side * 1.55, 'flapInner');
box(flapIn, 0.62, 0.09, 2.5, 0.3, 0, 0, L_wingMat, {});
box(flapIn, 0.62, 0.05, 2.5, 0.3, -0.06, 0, L_nightBlackMat, {});
const flapOut = grp(g, 1.02, -0.01, side * 3.95, 'flapOuter');
box(flapOut, 0.56, 0.08, 2.3, 0.27, 0, 0, L_wingMat, {});
box(flapOut, 0.56, 0.045, 2.3, 0.27, -0.055, 0, L_nightBlackMat, {});
const ail = grp(g, 0.92, 0.01, side * 6.45, 'aileron');
box(ail, 0.5, 0.07, 2.9, 0.24, 0, 0, L_wingMat, {});
box(ail, 0.5, 0.04, 2.9, 0.24, -0.05, 0, L_nightBlackMat, {});
box(ail, 0.34, 0.035, 0.7, 0.3, 0.05, side * 0.8, L_oliveDarkMat, { cast: false });
L_flaps.push({ pivot: flapIn, side }, { pivot: flapOut, side });
L_ailerons.push({ pivot: ail, side });
for (let i = 0; i < 7; i++) {
const hz = side * (0.7 + i * 0.42);
box(g, 0.16, 0.12, 0.09, 1.1, -0.05, hz, L_metalDarkMat, { cast: false });
box(g, 0.16, 0.12, 0.09, 0.98, -0.05, side * (5.25 + i * 0.42), L_metalDarkMat, { cast: false });
}
L_disc(g, 0.21, -0.75, 0.17, side * 3.3, L_metalDarkMat, { cast: false });
L_disc(g, 0.21, -0.68, 0.155, side * 5.6, L_metalDarkMat, { cast: false });
L_disc(g, 0.16, -0.6, 0.14, side * 7.0, L_metalDarkMat, { cast: false });
box(g, 1.5, 0.035, 0.85, -0.1, 0.165, side * 1.35, L_nightBlackMat, { cast: false, recv: false });
if (side > 0) pln(g, 1.55, 1.55, -0.05, 0.13, side * 6.1, L_roundelMat, { rx: -Math.PI / 2, cast: false, recv: false });
if (side < 0) pln(g, 1.55, 1.55, -0.05, -0.13, side * 6.1, L_roundelMat, { rx: Math.PI / 2, cast: false, recv: false });
const navMat = side > 0 ? L_navRedMat : L_navGreenMat;
const nav = sph(g, 0.11, -0.25, 0.05, side * 8.32, navMat, { seg: 12, cast: false, recv: false });
const navGlow = sprite(g, softDotTex(), -0.25, 0.05, side * 8.42, 0.85, 0.85, { color: side > 0 ? 0xff3322 : 0x33ff77, opacity: 0.55, blending: THREE.AdditiveBlending });
L_navLights.push({ mat: navMat, glow: navGlow, kind: side > 0 ? 'red' : 'green', mesh: nav });
const land = L_disc(g, 0.24, -1.32, 0.02, side * 3.35, L_landingMat, { rz: Math.PI / 2, cast: false, recv: false });
tor(g, 0.26, 0.035, -1.34, 0.02, side * 3.35, L_frameMat, { ry: Math.PI / 2, cast: false });
L_navLights.push({ mat: L_landingMat, glow: null, kind: 'landing', mesh: land });
if (side > 0) {
L_bar(g, -1.15, -0.22, side * 5.9, -1.75, -0.3, side * 5.9, 0.028, L_metalMat);
cone(g, 0.06, 0.24, 8, -1.82, -0.3, side * 5.9, L_metalMat, { rz: Math.PI / 2, cast: false });
L_bar(g, -0.4, -0.18, side * 7.4, -0.4, -0.62, side * 7.4, 0.02, L_metalDarkMat);
}
return g;
}
const L_wingPort = L_wing(1);
const L_wingStar = L_wing(-1);
// Wing rib strips and spar rivet rows.
box(L_wingPort, 2.572, 0.022, 0.035, -0.216, 0.155, 0.55, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.512, 0.022, 0.035, -0.195, 0.151, 0.89, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.453, 0.022, 0.035, -0.174, 0.147, 1.23, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.394, 0.022, 0.035, -0.153, 0.143, 1.57, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.334, 0.022, 0.035, -0.132, 0.139, 1.91, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.275, 0.022, 0.035, -0.11, 0.135, 2.25, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.215, 0.022, 0.035, -0.089, 0.131, 2.59, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.156, 0.022, 0.035, -0.068, 0.127, 2.93, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.096, 0.022, 0.035, -0.047, 0.123, 3.27, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 2.037, 0.022, 0.035, -0.026, 0.119, 3.61, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.978, 0.022, 0.035, -0.005, 0.115, 3.95, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.918, 0.022, 0.035, 0.016, 0.111, 4.29, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.859, 0.022, 0.035, 0.037, 0.106, 4.63, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.799, 0.022, 0.035, 0.058, 0.102, 4.97, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.74, 0.022, 0.035, 0.079, 0.098, 5.31, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.68, 0.022, 0.035, 0.1, 0.094, 5.65, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.621, 0.022, 0.035, 0.121, 0.09, 5.99, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.562, 0.022, 0.035, 0.142, 0.086, 6.33, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.502, 0.022, 0.035, 0.164, 0.082, 6.67, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.443, 0.022, 0.035, 0.185, 0.078, 7.01, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.383, 0.022, 0.035, 0.206, 0.074, 7.35, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.324, 0.022, 0.035, 0.227, 0.07, 7.69, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingPort, 1.264, 0.022, 0.035, 0.248, 0.066, 8.03, L_oliveDarkMat, { cast: false, recv: false });
L_rivet(L_wingPort, -0.925, 0.164, 0.5, 0.018);
L_rivet(L_wingPort, -0.909, 0.16, 0.82, 0.018);
L_rivet(L_wingPort, -0.893, 0.156, 1.14, 0.018);
L_rivet(L_wingPort, -0.877, 0.152, 1.46, 0.018);
L_rivet(L_wingPort, -0.861, 0.149, 1.78, 0.018);
L_rivet(L_wingPort, -0.845, 0.145, 2.1, 0.018);
L_rivet(L_wingPort, -0.829, 0.141, 2.42, 0.018);
L_rivet(L_wingPort, -0.813, 0.137, 2.74, 0.018);
L_rivet(L_wingPort, -0.797, 0.133, 3.06, 0.018);
L_rivet(L_wingPort, -0.781, 0.129, 3.38, 0.018);
L_rivet(L_wingPort, -0.765, 0.126, 3.7, 0.018);
L_rivet(L_wingPort, -0.749, 0.122, 4.02, 0.018);
L_rivet(L_wingPort, -0.733, 0.118, 4.34, 0.018);
L_rivet(L_wingPort, -0.717, 0.114, 4.66, 0.018);
L_rivet(L_wingPort, -0.701, 0.11, 4.98, 0.018);
L_rivet(L_wingPort, -0.685, 0.106, 5.3, 0.018);
L_rivet(L_wingPort, -0.669, 0.103, 5.62, 0.018);
L_rivet(L_wingPort, -0.653, 0.099, 5.94, 0.018);
L_rivet(L_wingPort, -0.637, 0.095, 6.26, 0.018);
L_rivet(L_wingPort, -0.621, 0.091, 6.58, 0.018);
L_rivet(L_wingPort, -0.605, 0.087, 6.9, 0.018);
L_rivet(L_wingPort, -0.589, 0.083, 7.22, 0.018);
L_rivet(L_wingPort, -0.573, 0.08, 7.54, 0.018);
L_rivet(L_wingPort, -0.557, 0.076, 7.86, 0.018);
L_rivet(L_wingPort, 0.475, 0.164, 0.5, 0.018);
L_rivet(L_wingPort, 0.491, 0.16, 0.82, 0.018);
L_rivet(L_wingPort, 0.507, 0.156, 1.14, 0.018);
L_rivet(L_wingPort, 0.523, 0.152, 1.46, 0.018);
L_rivet(L_wingPort, 0.539, 0.149, 1.78, 0.018);
L_rivet(L_wingPort, 0.555, 0.145, 2.1, 0.018);
L_rivet(L_wingPort, 0.571, 0.141, 2.42, 0.018);
L_rivet(L_wingPort, 0.587, 0.137, 2.74, 0.018);
L_rivet(L_wingPort, 0.603, 0.133, 3.06, 0.018);
L_rivet(L_wingPort, 0.619, 0.129, 3.38, 0.018);
L_rivet(L_wingPort, 0.635, 0.126, 3.7, 0.018);
L_rivet(L_wingPort, 0.651, 0.122, 4.02, 0.018);
L_rivet(L_wingPort, 0.667, 0.118, 4.34, 0.018);
L_rivet(L_wingPort, 0.683, 0.114, 4.66, 0.018);
L_rivet(L_wingPort, 0.699, 0.11, 4.98, 0.018);
L_rivet(L_wingPort, 0.715, 0.106, 5.3, 0.018);
L_rivet(L_wingPort, 0.731, 0.103, 5.62, 0.018);
L_rivet(L_wingPort, 0.747, 0.099, 5.94, 0.018);
L_rivet(L_wingPort, 0.763, 0.095, 6.26, 0.018);
L_rivet(L_wingPort, 0.779, 0.091, 6.58, 0.018);
L_rivet(L_wingPort, 0.795, 0.087, 6.9, 0.018);
L_rivet(L_wingPort, 0.811, 0.083, 7.22, 0.018);
L_rivet(L_wingPort, 0.827, 0.08, 7.54, 0.018);
L_rivet(L_wingPort, 0.843, 0.076, 7.86, 0.018);
box(L_wingPort, 0.5, 0.03, 0.3, 0.771, -0.154, 0.7, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.788, -0.15, 1.28, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.806, -0.145, 1.86, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.823, -0.14, 2.44, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.841, -0.136, 3.02, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.858, -0.131, 3.6, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.875, -0.127, 4.18, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.893, -0.122, 4.76, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.91, -0.117, 5.34, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.928, -0.113, 5.92, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.945, -0.108, 6.5, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.962, -0.103, 7.08, L_metalDarkMat, { cast: false, recv: false });
box(L_wingPort, 0.5, 0.03, 0.3, 0.98, -0.099, 7.66, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.572, 0.022, 0.035, -0.216, 0.155, -0.55, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.512, 0.022, 0.035, -0.195, 0.151, -0.89, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.453, 0.022, 0.035, -0.174, 0.147, -1.23, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.394, 0.022, 0.035, -0.153, 0.143, -1.57, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.334, 0.022, 0.035, -0.132, 0.139, -1.91, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.275, 0.022, 0.035, -0.11, 0.135, -2.25, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.215, 0.022, 0.035, -0.089, 0.131, -2.59, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.156, 0.022, 0.035, -0.068, 0.127, -2.93, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.096, 0.022, 0.035, -0.047, 0.123, -3.27, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 2.037, 0.022, 0.035, -0.026, 0.119, -3.61, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.978, 0.022, 0.035, -0.005, 0.115, -3.95, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.918, 0.022, 0.035, 0.016, 0.111, -4.29, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.859, 0.022, 0.035, 0.037, 0.106, -4.63, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.799, 0.022, 0.035, 0.058, 0.102, -4.97, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.74, 0.022, 0.035, 0.079, 0.098, -5.31, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.68, 0.022, 0.035, 0.1, 0.094, -5.65, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.621, 0.022, 0.035, 0.121, 0.09, -5.99, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.562, 0.022, 0.035, 0.142, 0.086, -6.33, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.502, 0.022, 0.035, 0.164, 0.082, -6.67, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.443, 0.022, 0.035, 0.185, 0.078, -7.01, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.383, 0.022, 0.035, 0.206, 0.074, -7.35, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.324, 0.022, 0.035, 0.227, 0.07, -7.69, L_oliveDarkMat, { cast: false, recv: false });
box(L_wingStar, 1.264, 0.022, 0.035, 0.248, 0.066, -8.03, L_oliveDarkMat, { cast: false, recv: false });
L_rivet(L_wingStar, -0.925, 0.164, -0.5, 0.018);
L_rivet(L_wingStar, -0.909, 0.16, -0.82, 0.018);
L_rivet(L_wingStar, -0.893, 0.156, -1.14, 0.018);
L_rivet(L_wingStar, -0.877, 0.152, -1.46, 0.018);
L_rivet(L_wingStar, -0.861, 0.149, -1.78, 0.018);
L_rivet(L_wingStar, -0.845, 0.145, -2.1, 0.018);
L_rivet(L_wingStar, -0.829, 0.141, -2.42, 0.018);
L_rivet(L_wingStar, -0.813, 0.137, -2.74, 0.018);
L_rivet(L_wingStar, -0.797, 0.133, -3.06, 0.018);
L_rivet(L_wingStar, -0.781, 0.129, -3.38, 0.018);
L_rivet(L_wingStar, -0.765, 0.126, -3.7, 0.018);
L_rivet(L_wingStar, -0.749, 0.122, -4.02, 0.018);
L_rivet(L_wingStar, -0.733, 0.118, -4.34, 0.018);
L_rivet(L_wingStar, -0.717, 0.114, -4.66, 0.018);
L_rivet(L_wingStar, -0.701, 0.11, -4.98, 0.018);
L_rivet(L_wingStar, -0.685, 0.106, -5.3, 0.018);
L_rivet(L_wingStar, -0.669, 0.103, -5.62, 0.018);
L_rivet(L_wingStar, -0.653, 0.099, -5.94, 0.018);
L_rivet(L_wingStar, -0.637, 0.095, -6.26, 0.018);
L_rivet(L_wingStar, -0.621, 0.091, -6.58, 0.018);
L_rivet(L_wingStar, -0.605, 0.087, -6.9, 0.018);
L_rivet(L_wingStar, -0.589, 0.083, -7.22, 0.018);
L_rivet(L_wingStar, -0.573, 0.08, -7.54, 0.018);
L_rivet(L_wingStar, -0.557, 0.076, -7.86, 0.018);
L_rivet(L_wingStar, 0.475, 0.164, -0.5, 0.018);
L_rivet(L_wingStar, 0.491, 0.16, -0.82, 0.018);
L_rivet(L_wingStar, 0.507, 0.156, -1.14, 0.018);
L_rivet(L_wingStar, 0.523, 0.152, -1.46, 0.018);
L_rivet(L_wingStar, 0.539, 0.149, -1.78, 0.018);
L_rivet(L_wingStar, 0.555, 0.145, -2.1, 0.018);
L_rivet(L_wingStar, 0.571, 0.141, -2.42, 0.018);
L_rivet(L_wingStar, 0.587, 0.137, -2.74, 0.018);
L_rivet(L_wingStar, 0.603, 0.133, -3.06, 0.018);
L_rivet(L_wingStar, 0.619, 0.129, -3.38, 0.018);
L_rivet(L_wingStar, 0.635, 0.126, -3.7, 0.018);
L_rivet(L_wingStar, 0.651, 0.122, -4.02, 0.018);
L_rivet(L_wingStar, 0.667, 0.118, -4.34, 0.018);
L_rivet(L_wingStar, 0.683, 0.114, -4.66, 0.018);
L_rivet(L_wingStar, 0.699, 0.11, -4.98, 0.018);
L_rivet(L_wingStar, 0.715, 0.106, -5.3, 0.018);
L_rivet(L_wingStar, 0.731, 0.103, -5.62, 0.018);
L_rivet(L_wingStar, 0.747, 0.099, -5.94, 0.018);
L_rivet(L_wingStar, 0.763, 0.095, -6.26, 0.018);
L_rivet(L_wingStar, 0.779, 0.091, -6.58, 0.018);
L_rivet(L_wingStar, 0.795, 0.087, -6.9, 0.018);
L_rivet(L_wingStar, 0.811, 0.083, -7.22, 0.018);
L_rivet(L_wingStar, 0.827, 0.08, -7.54, 0.018);
L_rivet(L_wingStar, 0.843, 0.076, -7.86, 0.018);
box(L_wingStar, 0.5, 0.03, 0.3, 0.771, -0.154, -0.7, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.788, -0.15, -1.28, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.806, -0.145, -1.86, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.823, -0.14, -2.44, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.841, -0.136, -3.02, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.858, -0.131, -3.6, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.875, -0.127, -4.18, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.893, -0.122, -4.76, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.91, -0.117, -5.34, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.928, -0.113, -5.92, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.945, -0.108, -6.5, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.962, -0.103, -7.08, L_metalDarkMat, { cast: false, recv: false });
box(L_wingStar, 0.5, 0.03, 0.3, 0.98, -0.099, -7.66, L_metalDarkMat, { cast: false, recv: false });
// Merlin nacelles, cowlings, intakes, exhausts, three-blade props.
function L_prop(parent, x, y, z, phase) {
const g = grp(parent, x, y, z, 'propeller');
cone(g, 0.24, 0.62, 16, -0.3, 0, 0, L_oliveDarkMat, { rz: Math.PI / 2 });
sph(g, 0.2, 0.02, 0, 0, L_metalDarkMat, { sx: 1.2, sy: 1, sz: 1, seg: 14 });
cyl(g, 0.13, 0.13, 0.34, 12, 0.12, 0, 0, L_gunmetalMat, { rz: Math.PI / 2 });
for (let b = 0; b < 3; b++) {
const blade = grp(g, 0, 0, 0, 'blade');
blade.rotation.x = b * Math.PI * 2 / 3;
box(blade, 0.055, 0.82, 0.21, -0.04, 0.55, 0, L_propMat, { ry: 0.42 });
box(blade, 0.05, 0.2, 0.2, -0.1, 0.9, 0.035, L_propTipMat, { ry: 0.42 });
cyl(blade, 0.09, 0.11, 0.3, 10, 0, 0.2, 0, L_metalDarkMat, {});
box(blade, 0.04, 0.5, 0.05, 0.03, 0.58, -0.09, L_metalMat, { ry: 0.42, cast: false });
}
const blur = L_disc(g, 1.02, -0.02, 0, 0, L_blurMat, { rz: Math.PI / 2, cast: false, recv: false });
blur.material = L_blurMat.clone();
tor(g, 1.02, 0.02, -0.02, 0, 0, L_blurMat, { ry: Math.PI / 2, cast: false, recv: false });
const data = { group: g, blur, phase, speed: 1 };
L_props.push(g);
L_propData.push(data);
return data;
}
function L_engine(z, idx) {
const side = z > 0 ? 1 : -1;
const y = -0.18 + Math.abs(z) * 0.065;
const g = grp(L_plane, 0, y, z, 'engine' + idx);
cyl(g, 0.52, 0.56, 2.5, 20, -1.55, 0, 0, L_camoMat, { rz: Math.PI / 2 });
cyl(g, 0.56, 0.47, 1.5, 18, 0.35, -0.02, 0, L_camoMat, { rz: Math.PI / 2 });
cyl(g, 0.46, 0.2, 1.7, 16, 1.85, -0.04, 0, L_oliveMat, { rz: Math.PI / 2 });
sph(g, 0.2, 2.72, -0.04, 0, L_oliveMat, { sx: 1.6, sy: 0.9, sz: 0.9, seg: 12 });
tor(g, 0.53, 0.07, -2.78, 0, 0, L_oliveDarkMat, { ry: Math.PI / 2 });
L_disc(g, 0.46, -2.82, 0, 0, L_panelMat, { rz: Math.PI / 2 });
for (let i = 0; i < 9; i++) {
const a = i / 9 * Math.PI * 2;
box(g, 0.14, 0.3, 0.09, -2.8, Math.cos(a) * 0.34, Math.sin(a) * 0.34, L_metalDarkMat, { rx: -a, cast: false });
}
box(g, 0.85, 0.34, 0.62, -2.35, -0.52, 0, L_oliveDarkMat, {});
pln(g, 0.58, 0.3, -2.79, -0.52, 0, L_grilleMat, { ry: -Math.PI / 2, cast: false, recv: false });
box(g, 0.7, 0.22, 0.4, -2.1, 0.55, 0, L_oliveDarkMat, {});
pln(g, 0.36, 0.18, -2.46, 0.55, 0, L_grilleMat, { ry: -Math.PI / 2, cast: false, recv: false });
box(g, 1.1, 0.16, 0.3, -1.2, 0.52, side * 0.28, L_brownMat, { rx: side * 0.35 });
box(g, 1.6, 0.05, 0.72, -0.5, -0.56, 0, L_nightBlackMat, {});
box(g, 1.15, 0.06, 0.58, 0.65, -0.5, 0, L_metalDarkMat, { cast: false });
box(g, 0.05, 0.4, 0.5, 0.1, -0.3, side * 0.5, L_oliveDarkMat, { rx: side * 0.2 });
L_disc(g, 0.15, -1.9, 0.3, side * 0.5, L_metalDarkMat, { rx: side * Math.PI / 2, cast: false });
L_disc(g, 0.11, -0.9, 0.42, side * 0.44, L_brassMat, { rx: side * Math.PI / 2, cast: false });
for (let i = 0; i < 6; i++)
cyl(g, 0.045, 0.055, 0.42, 8, -2.25 + i * 0.24, 0.18, side * 0.56, L_rustMat, { rz: 1.15, rx: side * 0.5, cast: false });
for (let i = 0; i < 6; i++)
cyl(g, 0.04, 0.05, 0.36, 8, -2.25 + i * 0.24, 0.18, -side * 0.56, L_rustMat, { rz: 1.15, rx: -side * 0.5, cast: false });
const flameA = sprite(g, flameTex(), -0.75, 0.16, side * 0.72, 0.85, 0.4, { opacity: 0.8, blending: THREE.AdditiveBlending, rz: -Math.PI / 2 });
const flameB = sprite(g, flameTex(), -0.75, 0.16, -side * 0.72, 0.85, 0.4, { opacity: 0.8, blending: THREE.AdditiveBlending, rz: -Math.PI / 2 });
L_exhaustFlames.push({ mesh: flameA, idx, phase: idx * 1.7 }, { mesh: flameB, idx, phase: idx * 2.3 + 1 });
const prop = L_prop(g, -3.05, 0, 0, idx * 2.1);
const eng = { group: g, z, side, idx, prop };
L_engines.push(eng);
return eng;
}
L_engine(4.6, 0);
L_engine(2.2, 1);
L_engine(-2.2, 2);
L_engine(-4.6, 3);
// Cowl flaps, nacelle panel strips and rivets per engine.
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, 0.56, 0, L_oliveDarkMat, { rx: 0, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, 0.453, 0.329, L_oliveDarkMat, { rx: -0.628, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, 0.173, 0.533, L_oliveDarkMat, { rx: -1.257, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, -0.173, 0.533, L_oliveDarkMat, { rx: -1.885, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, -0.453, 0.329, L_oliveDarkMat, { rx: -2.513, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, -0.56, 0, L_oliveDarkMat, { rx: -3.142, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, -0.453, -0.329, L_oliveDarkMat, { rx: -3.77, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, -0.173, -0.533, L_oliveDarkMat, { rx: -4.398, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, 0.173, -0.533, L_oliveDarkMat, { rx: -5.027, rz: 0.22, cast: false, recv: false });
box(L_engines[0].group, 0.34, 0.05, 0.26, -0.28, 0.453, -0.329, L_oliveDarkMat, { rx: -5.655, rz: 0.22, cast: false, recv: false });
L_rivet(L_engines[0].group, -2.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[0].group, -2.6, 0.36, 0.36, 0.017);
L_rivet(L_engines[0].group, -2.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[0].group, -2.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[0].group, -1.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[0].group, -1.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[0].group, -1.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[0].group, -1.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[0].group, -0.92, 0.548, 0.12, 0.017);
L_rivet(L_engines[0].group, -0.92, 0.395, 0.395, 0.017);
L_rivet(L_engines[0].group, -0.5, 0.56, 0.12, 0.017);
L_rivet(L_engines[0].group, -0.5, 0.403, 0.403, 0.017);
L_rivet(L_engines[0].group, -0.08, 0.548, 0.12, 0.017);
L_rivet(L_engines[0].group, -0.08, 0.395, 0.395, 0.017);
L_rivet(L_engines[0].group, 0.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[0].group, 0.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[0].group, 0.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[0].group, 0.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[0].group, 1.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[0].group, 1.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[0].group, 1.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[0].group, 1.6, 0.36, 0.36, 0.017);
box(L_engines[0].group, 0.05, 0.5, 0.04, -2.4, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, -2.4, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, -1.65, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, -1.78, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, -0.9, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, -1.16, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, -0.15, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, -0.54, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, 0.6, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[0].group, 0.05, 0.5, 0.04, 0.08, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, 0.56, 0, L_oliveDarkMat, { rx: 0, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, 0.453, 0.329, L_oliveDarkMat, { rx: -0.628, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, 0.173, 0.533, L_oliveDarkMat, { rx: -1.257, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, -0.173, 0.533, L_oliveDarkMat, { rx: -1.885, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, -0.453, 0.329, L_oliveDarkMat, { rx: -2.513, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, -0.56, 0, L_oliveDarkMat, { rx: -3.142, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, -0.453, -0.329, L_oliveDarkMat, { rx: -3.77, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, -0.173, -0.533, L_oliveDarkMat, { rx: -4.398, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, 0.173, -0.533, L_oliveDarkMat, { rx: -5.027, rz: 0.22, cast: false, recv: false });
box(L_engines[1].group, 0.34, 0.05, 0.26, -0.28, 0.453, -0.329, L_oliveDarkMat, { rx: -5.655, rz: 0.22, cast: false, recv: false });
L_rivet(L_engines[1].group, -2.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[1].group, -2.6, 0.36, 0.36, 0.017);
L_rivet(L_engines[1].group, -2.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[1].group, -2.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[1].group, -1.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[1].group, -1.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[1].group, -1.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[1].group, -1.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[1].group, -0.92, 0.548, 0.12, 0.017);
L_rivet(L_engines[1].group, -0.92, 0.395, 0.395, 0.017);
L_rivet(L_engines[1].group, -0.5, 0.56, 0.12, 0.017);
L_rivet(L_engines[1].group, -0.5, 0.403, 0.403, 0.017);
L_rivet(L_engines[1].group, -0.08, 0.548, 0.12, 0.017);
L_rivet(L_engines[1].group, -0.08, 0.395, 0.395, 0.017);
L_rivet(L_engines[1].group, 0.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[1].group, 0.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[1].group, 0.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[1].group, 0.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[1].group, 1.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[1].group, 1.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[1].group, 1.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[1].group, 1.6, 0.36, 0.36, 0.017);
box(L_engines[1].group, 0.05, 0.5, 0.04, -2.4, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, -2.4, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, -1.65, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, -1.78, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, -0.9, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, -1.16, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, -0.15, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, -0.54, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, 0.6, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[1].group, 0.05, 0.5, 0.04, 0.08, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, 0.56, 0, L_oliveDarkMat, { rx: 0, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, 0.453, 0.329, L_oliveDarkMat, { rx: -0.628, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, 0.173, 0.533, L_oliveDarkMat, { rx: -1.257, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, -0.173, 0.533, L_oliveDarkMat, { rx: -1.885, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, -0.453, 0.329, L_oliveDarkMat, { rx: -2.513, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, -0.56, 0, L_oliveDarkMat, { rx: -3.142, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, -0.453, -0.329, L_oliveDarkMat, { rx: -3.77, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, -0.173, -0.533, L_oliveDarkMat, { rx: -4.398, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, 0.173, -0.533, L_oliveDarkMat, { rx: -5.027, rz: 0.22, cast: false, recv: false });
box(L_engines[2].group, 0.34, 0.05, 0.26, -0.28, 0.453, -0.329, L_oliveDarkMat, { rx: -5.655, rz: 0.22, cast: false, recv: false });
L_rivet(L_engines[2].group, -2.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[2].group, -2.6, 0.36, 0.36, 0.017);
L_rivet(L_engines[2].group, -2.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[2].group, -2.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[2].group, -1.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[2].group, -1.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[2].group, -1.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[2].group, -1.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[2].group, -0.92, 0.548, 0.12, 0.017);
L_rivet(L_engines[2].group, -0.92, 0.395, 0.395, 0.017);
L_rivet(L_engines[2].group, -0.5, 0.56, 0.12, 0.017);
L_rivet(L_engines[2].group, -0.5, 0.403, 0.403, 0.017);
L_rivet(L_engines[2].group, -0.08, 0.548, 0.12, 0.017);
L_rivet(L_engines[2].group, -0.08, 0.395, 0.395, 0.017);
L_rivet(L_engines[2].group, 0.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[2].group, 0.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[2].group, 0.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[2].group, 0.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[2].group, 1.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[2].group, 1.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[2].group, 1.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[2].group, 1.6, 0.36, 0.36, 0.017);
box(L_engines[2].group, 0.05, 0.5, 0.04, -2.4, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, -2.4, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, -1.65, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, -1.78, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, -0.9, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, -1.16, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, -0.15, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, -0.54, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, 0.6, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[2].group, 0.05, 0.5, 0.04, 0.08, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, 0.56, 0, L_oliveDarkMat, { rx: 0, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, 0.453, 0.329, L_oliveDarkMat, { rx: -0.628, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, 0.173, 0.533, L_oliveDarkMat, { rx: -1.257, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, -0.173, 0.533, L_oliveDarkMat, { rx: -1.885, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, -0.453, 0.329, L_oliveDarkMat, { rx: -2.513, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, -0.56, 0, L_oliveDarkMat, { rx: -3.142, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, -0.453, -0.329, L_oliveDarkMat, { rx: -3.77, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, -0.173, -0.533, L_oliveDarkMat, { rx: -4.398, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, 0.173, -0.533, L_oliveDarkMat, { rx: -5.027, rz: 0.22, cast: false, recv: false });
box(L_engines[3].group, 0.34, 0.05, 0.26, -0.28, 0.453, -0.329, L_oliveDarkMat, { rx: -5.655, rz: 0.22, cast: false, recv: false });
L_rivet(L_engines[3].group, -2.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[3].group, -2.6, 0.36, 0.36, 0.017);
L_rivet(L_engines[3].group, -2.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[3].group, -2.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[3].group, -1.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[3].group, -1.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[3].group, -1.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[3].group, -1.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[3].group, -0.92, 0.548, 0.12, 0.017);
L_rivet(L_engines[3].group, -0.92, 0.395, 0.395, 0.017);
L_rivet(L_engines[3].group, -0.5, 0.56, 0.12, 0.017);
L_rivet(L_engines[3].group, -0.5, 0.403, 0.403, 0.017);
L_rivet(L_engines[3].group, -0.08, 0.548, 0.12, 0.017);
L_rivet(L_engines[3].group, -0.08, 0.395, 0.395, 0.017);
L_rivet(L_engines[3].group, 0.34, 0.536, 0.12, 0.017);
L_rivet(L_engines[3].group, 0.34, 0.386, 0.386, 0.017);
L_rivet(L_engines[3].group, 0.76, 0.524, 0.12, 0.017);
L_rivet(L_engines[3].group, 0.76, 0.377, 0.377, 0.017);
L_rivet(L_engines[3].group, 1.18, 0.512, 0.12, 0.017);
L_rivet(L_engines[3].group, 1.18, 0.369, 0.369, 0.017);
L_rivet(L_engines[3].group, 1.6, 0.5, 0.12, 0.017);
L_rivet(L_engines[3].group, 1.6, 0.36, 0.36, 0.017);
box(L_engines[3].group, 0.05, 0.5, 0.04, -2.4, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, -2.4, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, -1.65, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, -1.78, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, -0.9, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, -1.16, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, -0.15, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, -0.54, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, 0.6, 0.28, 0.5, L_oliveDarkMat, { rx: 0.5, cast: false, recv: false });
box(L_engines[3].group, 0.05, 0.5, 0.04, 0.08, 0.28, -0.5, L_oliveDarkMat, { rx: -0.5, cast: false, recv: false });
// Bomb bay: cavity, racks, bombs, hinged doors.
box(L_fuse, 4.3, 0.5, 1.14, 0.15, -0.78, 0, L_interiorMat, {});
box(L_fuse, 4.3, 0.08, 0.16, 0.15, -0.55, 0, L_metalDarkMat, { cast: false });
for (let i = 0; i < 8; i++) box(L_fuse, 0.09, 0.34, 1.1, -1.85 + i * 0.57, -0.72, 0, L_metalDarkMat, { cast: false });
function L_bomb(x, z, s, delay) {
const g = grp(L_fuse, x, -0.86, z, 'bomb');
cyl(g, 0.21 * s, 0.21 * s, 1.15 * s, 14, 0, 0, 0, L_bombMat, { rz: Math.PI / 2 });
cone(g, 0.21 * s, 0.42 * s, 14, -0.78 * s, 0, 0, L_bombMat, { rz: Math.PI / 2 });
cyl(g, 0.225 * s, 0.225 * s, 0.12 * s, 14, -0.42 * s, 0, 0, L_bombBandMat, { rz: Math.PI / 2, cast: false });
cyl(g, 0.225 * s, 0.225 * s, 0.1 * s, 14, 0.3 * s, 0, 0, L_rustMat, { rz: Math.PI / 2, cast: false });
box(g, 0.42 * s, 0.05, 0.52 * s, 0.72 * s, 0, 0, L_metalDarkMat, {});
box(g, 0.42 * s, 0.52 * s, 0.05, 0.72 * s, 0, 0, L_metalDarkMat, {});
tor(g, 0.24 * s, 0.03, 0.88 * s, 0, 0, L_metalDarkMat, { ry: Math.PI / 2, cast: false });
box(g, 0.16, 0.16, 0.08, 0, 0.28 * s, 0, L_metalDarkMat, { cast: false });
L_bombs.push({ group: g, base: [x, -0.86, z], delay });
return g;
}
L_bomb(-1.35, 0, 1.25, 0);
L_bomb(-0.15, 0.3, 0.95, 0.18);
L_bomb(-0.15, -0.3, 0.95, 0.3);
L_bomb(0.95, 0.3, 0.95, 0.45);
L_bomb(0.95, -0.3, 0.95, 0.58);
L_bomb(1.95, 0, 1.1, 0.72);
const L_bombDoorPort = grp(L_fuse, 0.15, -0.92, 0.6, 'bombDoor');
box(L_bombDoorPort, 4.25, 0.045, 0.24, 0, -0.02, -0.14, L_nightBlackMat, { rx: 0.12 });
box(L_bombDoorPort, 4.25, 0.045, 0.24, 0, -0.075, -0.34, L_nightBlackMat, { rx: 0.34 });
box(L_bombDoorPort, 4.25, 0.045, 0.24, 0, -0.13, -0.52, L_nightBlackMat, { rx: 0.56 });
box(L_bombDoorPort, 0.06, 0.05, 0.58, -1.95, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorPort, 0.06, 0.05, 0.58, -1.52, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorPort, 0.06, 0.05, 0.58, -1.09, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorPort, 0.06, 0.05, 0.58, -0.66, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorPort, 0.06, 0.05, 0.58, -0.23, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorPort, 0.06, 0.05, 0.58, 0.2, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorPort, 0.06, 0.05, 0.58, 0.63, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorPort, 0.06, 0.05, 0.58, 1.06, -0.03, -0.3, L_metalDarkMat, { cast: false, recv: false });
L_rivet(L_bombDoorPort, -2, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, -1.69, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, -1.38, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, -1.07, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, -0.76, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, -0.45, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, -0.14, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, 0.17, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, 0.48, 0.01, -0.08, 0.016);
L_rivet(L_bombDoorPort, 0.79, 0.01, -0.08, 0.016);
L_bombDoors.push({ pivot: L_bombDoorPort, side: 1 });
const L_bombDoorStar = grp(L_fuse, 0.15, -0.92, -0.6, 'bombDoor');
box(L_bombDoorStar, 4.25, 0.045, 0.24, 0, -0.02, 0.14, L_nightBlackMat, { rx: -0.12 });
box(L_bombDoorStar, 4.25, 0.045, 0.24, 0, -0.075, 0.34, L_nightBlackMat, { rx: -0.34 });
box(L_bombDoorStar, 4.25, 0.045, 0.24, 0, -0.13, 0.52, L_nightBlackMat, { rx: -0.56 });
box(L_bombDoorStar, 0.06, 0.05, 0.58, -1.95, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorStar, 0.06, 0.05, 0.58, -1.52, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorStar, 0.06, 0.05, 0.58, -1.09, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorStar, 0.06, 0.05, 0.58, -0.66, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorStar, 0.06, 0.05, 0.58, -0.23, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorStar, 0.06, 0.05, 0.58, 0.2, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorStar, 0.06, 0.05, 0.58, 0.63, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
box(L_bombDoorStar, 0.06, 0.05, 0.58, 1.06, -0.03, 0.3, L_metalDarkMat, { cast: false, recv: false });
L_rivet(L_bombDoorStar, -2, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, -1.69, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, -1.38, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, -1.07, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, -0.76, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, -0.45, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, -0.14, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, 0.17, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, 0.48, 0.01, 0.08, 0.016);
L_rivet(L_bombDoorStar, 0.79, 0.01, 0.08, 0.016);
L_bombDoors.push({ pivot: L_bombDoorStar, side: -1 });
// Retracted undercarriage doors and tail wheel.
box(L_fuse, 0.85, 0.06, 0.5, 4.35, -0.62, 0, L_nightBlackMat, { rz: -0.18 });
sph(L_fuse, 0.19, 4.5, -0.72, 0, L_tireMat, { sx: 1, sy: 1, sz: 0.55, seg: 12 });
L_disc(L_fuse, 0.1, 4.5, -0.72, 0.11, L_metalMat, { cast: false });
L_disc(L_fuse, 0.1, 4.5, -0.72, -0.11, L_metalMat, { cast: false });
box(L_engines[1].group, 1.7, 0.05, 0.66, -0.7, -0.62, 0, L_nightBlackMat, { cast: false });
box(L_engines[1].group, 0.05, 0.05, 0.66, -0.7, -0.66, 0, L_metalDarkMat, { cast: false });
box(L_engines[2].group, 1.7, 0.05, 0.66, -0.7, -0.62, 0, L_nightBlackMat, { cast: false });
box(L_engines[2].group, 0.05, 0.05, 0.66, -0.7, -0.66, 0, L_metalDarkMat, { cast: false });
// Tailplane, elevators, twin oval fins and rudders (separable section).
const L_tailplane = grp(L_tailSection, 1.72, 0.12, 0, 'tailplane');
box(L_tailplane, 1.55, 0.16, 3.1, 0, 0, 1.55, L_wingMat, {});
box(L_tailplane, 1.55, 0.16, 3.1, 0, 0, -1.55, L_wingMat, {});
box(L_tailplane, 1.3, 0.08, 6.0, 0.08, -0.1, 0, L_nightBlackMat, {});
box(L_tailplane, 0.3, 0.17, 6.05, -0.68, 0, 0, L_tireMat, {});
sph(L_tailplane, 0.5, 0.05, 0, 3.05, L_wingMat, { sx: 1.5, sy: 0.18, sz: 0.5, seg: 14 });
sph(L_tailplane, 0.5, 0.05, 0, -3.05, L_wingMat, { sx: 1.5, sy: 0.18, sz: 0.5, seg: 14 });
for (const side of [1, -1]) {
const elev = grp(L_tailplane, 0.78, 0, side * 1.6, 'elevator');
box(elev, 0.55, 0.09, 2.95, 0.27, 0, 0, L_wingMat, {});
box(elev, 0.55, 0.045, 2.95, 0.27, -0.06, 0, L_nightBlackMat, {});
box(elev, 0.36, 0.035, 0.8, 0.32, 0.06, side * 0.7, L_oliveDarkMat, { cast: false });
L_elevators.push({ pivot: elev, side });
const fin = grp(L_tailSection, 1.62, 0.75, side * 2.62, 'fin');
sph(fin, 0.85, 0, 0.25, 0, L_camoMat, { sx: 1.05, sy: 1.25, sz: 0.14, seg: 18 });
box(fin, 1.15, 1.5, 0.13, -0.05, 0.1, 0, L_camoMat, {});
box(fin, 0.28, 1.35, 0.15, -0.62, 0.05, 0, L_tireMat, { rz: 0.12 });
pln(fin, 0.72, 0.95, -0.18, 0.42, side * 0.1, L_finMat, { ry: side > 0 ? 0 : Math.PI, cast: false, recv: false });
pln(fin, 0.72, 0.95, -0.18, 0.42, -side * 0.1, L_finMat, { ry: side > 0 ? Math.PI : 0, cast: false, recv: false });
const rud = grp(fin, 0.52, 0.15, 0, 'rudder');
box(rud, 0.55, 1.55, 0.11, 0.27, 0, 0, L_wingMat, {});
box(rud, 0.4, 0.7, 0.13, 0.3, -0.35, 0, L_oliveDarkMat, { cast: false });
sph(rud, 0.16, 0.18, 0.85, 0, L_metalDarkMat, { sx: 1.4, sy: 0.7, sz: 0.5, seg: 10 });
L_rudders.push({ pivot: rud, side });
const tailNav = sph(L_tailSection, 0.09, 2.78, 0.1, side * 0.18, L_navWhiteMat, { seg: 10, cast: false, recv: false });
if (side > 0) L_navLights.push({ mat: L_navWhiteMat, glow: sprite(L_tailSection, softDotTex(), 2.9, 0.1, 0, 0.8, 0.8, { color: 0xffffff, opacity: 0.5, blending: THREE.AdditiveBlending }), kind: 'white', mesh: tailNav });
}
// Tailplane ribs, fin rivets and hinge brackets.
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 0.35, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 0.57, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 0.79, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 1.01, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 1.23, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 1.45, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 1.67, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 1.89, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 2.11, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 2.33, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 2.55, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 2.77, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, 2.99, L_oliveDarkMat, { cast: false, recv: false });
L_rivet(L_tailplane, -0.45, 0.1, 0.3, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 0.48, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 0.66, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 0.84, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 1.02, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 1.2, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 1.38, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 1.56, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 1.74, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 1.92, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 2.1, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 2.28, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 2.46, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 2.64, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 2.82, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, 3, 0.015);
L_rivet(L_tailSection, 1.15, 0.3, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.3, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 0.5, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.5, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 0.7, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.7, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 0.9, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.9, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.1, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.1, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.3, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.3, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.5, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.5, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.7, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.7, 2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.9, 2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.9, 2.72, 0.016);
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, 0.5, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, 1, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, 1.5, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, 2, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, 2.5, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, 3, L_metalDarkMat, { cast: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -0.35, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -0.57, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -0.79, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -1.01, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -1.23, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -1.45, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -1.67, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -1.89, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -2.11, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -2.33, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -2.55, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -2.77, L_oliveDarkMat, { cast: false, recv: false });
box(L_tailplane, 1.42, 0.02, 0.03, 0, 0.09, -2.99, L_oliveDarkMat, { cast: false, recv: false });
L_rivet(L_tailplane, -0.45, 0.1, -0.3, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -0.48, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -0.66, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -0.84, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -1.02, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -1.2, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -1.38, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -1.56, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -1.74, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -1.92, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -2.1, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -2.28, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -2.46, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -2.64, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -2.82, 0.015);
L_rivet(L_tailplane, -0.45, 0.1, -3, 0.015);
L_rivet(L_tailSection, 1.15, 0.3, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.3, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 0.5, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.5, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 0.7, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.7, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 0.9, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 0.9, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.1, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.1, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.3, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.3, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.5, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.5, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.7, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.7, -2.72, 0.016);
L_rivet(L_tailSection, 1.15, 1.9, -2.72, 0.016);
L_rivet(L_tailSection, 2.05, 1.9, -2.72, 0.016);
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, -0.5, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, -1, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, -1.5, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, -2, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, -2.5, L_metalDarkMat, { cast: false });
box(L_tailplane, 0.14, 0.1, 0.08, 0.8, -0.04, -3, L_metalDarkMat, { cast: false });
// Battle damage: shell holes, scorch, torn skin flaps, oil streaks.
L_holes.push(pln(L_damage, 0.426, 0.395, 1.66, 0.003, -0.926, L_holeMat, { rx: -0.278, ry: 3.142, rz: 0.318, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.388, 0.299, -1.88, 0.237, 0.941, L_holeMat, { rx: -0.203, ry: 0, rz: 2.663, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.434, 0.36, 0.14, 0.257, 0.948, L_holeMat, { rx: -0.174, ry: 0, rz: 0.534, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.612, 0.492, -2.734, -0.224, -0.926, L_holeMat, { rx: 0.269, ry: 3.142, rz: 1.999, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.546, 0.462, 1.221, 0.508, 0.933, L_holeMat, { rx: -0.082, ry: 0, rz: 0.5, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.368, 0.404, -2.2, 0.551, 0.936, L_holeMat, { rx: -0.114, ry: 0, rz: 0.863, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.568, 0.559, 0.299, -0.224, -0.946, L_holeMat, { rx: -0.022, ry: 3.142, rz: 1.551, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.23, 0.174, -1.609, -0.187, 0.942, L_holeMat, { rx: -0.007, ry: 0, rz: 0.9, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.249, 0.218, -1.158, -0.19, 0.945, L_holeMat, { rx: 0.171, ry: 0, rz: 2.234, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.337, 0.371, 1.505, -0.315, -0.929, L_holeMat, { rx: 0.044, ry: 3.142, rz: 1.71, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.222, 0.241, 1.237, 0.531, 0.932, L_holeMat, { rx: -0.226, ry: 0, rz: 0.119, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.601, 0.58, 0.586, -0.335, 0.942, L_holeMat, { rx: -0.006, ry: 0, rz: 1.257, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.329, 0.319, -1.776, -0.169, -0.942, L_holeMat, { rx: -0.159, ry: 3.142, rz: 1.522, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.277, 0.254, 3.121, -0.077, 0.85, L_holeMat, { rx: 0.184, ry: 0, rz: 2.581, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.46, 0.476, 0.141, 0.346, -5.626, L_holeMat, { rx: -1.571, ry: 0, rz: 0.861, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.81, 0.837, 0.632, 0.234, -3.907, L_holeMat, { rx: -1.571, ry: 0, rz: 0.049, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.422, 0.423, 0.629, 0.228, -3.812, L_holeMat, { rx: -1.571, ry: 0, rz: 2.684, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.369, 0.307, 0.535, 0.416, -6.714, L_holeMat, { rx: -1.571, ry: 0, rz: 0.397, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.83, 0.909, 0, 0.431, -6.934, L_holeMat, { rx: -1.571, ry: 0, rz: 1.033, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.508, 0.471, 0.859, 0.278, -4.58, L_holeMat, { rx: -1.571, ry: 0, rz: 2.926, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.532, 0.556, 0.795, 0.132, -2.342, L_holeMat, { rx: -1.571, ry: 0, rz: 2.552, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.562, 0.515, -1.128, 0.29, 4.766, L_holeMat, { rx: -1.571, ry: 0, rz: 2.751, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.375, 0.352, 0.584, 0.068, 1.359, L_holeMat, { rx: -1.571, ry: 0, rz: 0.411, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.44, 0.356, 0.582, 0.286, 4.703, L_holeMat, { rx: -1.571, ry: 0, rz: 2.969, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.495, 0.435, -0.1, -0.047, -2.177, L_holeMat, { rx: 0.4, ry: 0, rz: 1.17, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.284, 0.26, -1.133, 0.111, -2.178, L_holeMat, { rx: -0.179, ry: 0, rz: 2.328, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.263, 0.263, -2.135, 0.27, -4.057, L_holeMat, { rx: 0.169, ry: 0, rz: 1.973, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.41, 0.32, 0.457, 0.154, 2.699, L_holeMat, { rx: -0.076, ry: 0, rz: 1.658, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.294, 0.303, 0.187, 0.304, -1.868, L_holeMat, { rx: -0.332, ry: 0, rz: 0.801, cast: false, recv: false }));
L_holes.push(pln(L_damage, 0.261, 0.206, -0.13, 0.302, -4.958, L_holeMat, { rx: 0.118, ry: 0, rz: 2.438, cast: false, recv: false }));
L_holes.push(pln(L_tailSection, 0.208, 0.164, 1.017, 0.217, 2.223, L_holeMat, { rx: -0.383, ry: 0, rz: 1.988, cast: false, recv: false }));
L_holes.push(pln(L_tailSection, 0.284, 0.273, 1.394, 0.542, 1.036, L_holeMat, { rx: -0.246, ry: 0, rz: 2.342, cast: false, recv: false }));
L_holes.push(pln(L_tailSection, 0.275, 0.3, 0.623, 0.475, -1.623, L_holeMat, { rx: 0.09, ry: 0, rz: 2.215, cast: false, recv: false }));
L_holes.push(pln(L_tailSection, 0.201, 0.209, 0.832, -0.037, 0.966, L_holeMat, { rx: 0.427, ry: 0, rz: 0.909, cast: false, recv: false }));
L_holes.push(pln(L_tailSection, 0.372, 0.389, 0.487, -0.128, -1.559, L_holeMat, { rx: 0.489, ry: 0, rz: 0.764, cast: false, recv: false }));
L_holes.push(pln(L_tailSection, 0.294, 0.267, 1.037, 0.474, -0.489, L_holeMat, { rx: 0.386, ry: 0, rz: 1.292, cast: false, recv: false }));
for (const h of L_holes) { h.userData.sx = h.scale.x; h.userData.sy = h.scale.y; h.visible = false; }
L_holes.push(pln(L_damage, 2.6, 2.08, 0.4, 0.3, -1, L_scorchMat, { ry: 3.142, rz: 2.201, cast: false, recv: false }));
L_holes.push(pln(L_damage, 2.2, 1.76, -1.4, 0.2, -2.2, L_scorchMat, { ry: 3.142, rz: 2.704, cast: false, recv: false }));
L_holes.push(pln(L_damage, 2, 1.6, 1.6, 0.5, -0.85, L_scorchMat, { ry: 3.142, rz: 2, cast: false, recv: false }));
L_holes.push(pln(L_damage, 2.8, 2.24, -0.4, 0.35, -3.6, L_scorchMat, { ry: 3.142, rz: 1.189, cast: false, recv: false }));
L_holes.push(pln(L_damage, 2.2, 1.76, 0.9, -0.5, -0.6, L_scorchMat, { ry: 3.142, rz: 0.242, cast: false, recv: false }));
L_holes.push(pln(L_damage, 1.9, 1.52, -2.2, 0.1, -4.6, L_scorchMat, { ry: 3.142, rz: 1.36, cast: false, recv: false }));
L_holes.push(pln(L_damage, 1.7, 1.36, 2.4, 0.4, 0.8, L_scorchMat, { ry: 0, rz: 2.617, cast: false, recv: false }));
L_holes.push(pln(L_damage, 1.8, 1.44, -0.8, 0.45, 1.4, L_scorchMat, { ry: 0, rz: 0.244, cast: false, recv: false }));
L_holes.push(pln(L_damage, 2, 1.6, 0.2, 0.15, -5.4, L_scorchMat, { ry: 3.142, rz: 0.594, cast: false, recv: false }));
L_holes.push(pln(L_damage, 1.5, 1.2, 1.1, 0.9, -0.35, L_scorchMat, { ry: 3.142, rz: 0.457, cast: false, recv: false }));
L_holes.push(pln(L_damage, 1.6, 1.28, -3.2, 0.3, -0.8, L_scorchMat, { ry: 3.142, rz: 2.682, cast: false, recv: false }));
L_holes.push(pln(L_damage, 2.4, 1.92, 0.6, -0.85, 0, L_scorchMat, { ry: 3.142, rz: 2.874, cast: false, recv: false }));
for (const h of L_holes) { if (!h.userData.sx) { h.userData.sx = 1; h.userData.sy = 1; } h.visible = false; }
const L_torn0 = grp(L_damage, 0.399, -0.022, 0.954, 'tornFlap');
box(L_torn0, 0.391, 0.025, 0.376, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn0, phase: 0.852, amp: 0.279 });
const L_torn1 = grp(L_damage, -0.993, 0.493, -0.955, 'tornFlap');
box(L_torn1, 0.334, 0.025, 0.225, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn1, phase: 1.905, amp: 0.402 });
const L_torn2 = grp(L_damage, -1.683, -0.377, -0.952, 'tornFlap');
box(L_torn2, 0.469, 0.025, 0.228, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn2, phase: 3.248, amp: 0.448 });
const L_torn3 = grp(L_damage, -2.177, 0.384, 0.947, 'tornFlap');
box(L_torn3, 0.355, 0.025, 0.388, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn3, phase: 5.45, amp: 0.458 });
const L_torn4 = grp(L_damage, -1.848, -0.037, -0.951, 'tornFlap');
box(L_torn4, 0.337, 0.025, 0.429, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn4, phase: 0.893, amp: 0.608 });
const L_torn5 = grp(L_damage, 2.125, 0.322, -0.923, 'tornFlap');
box(L_torn5, 0.573, 0.025, 0.357, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn5, phase: 2.128, amp: 0.285 });
const L_torn6 = grp(L_damage, -1.691, -0.041, 0.952, 'tornFlap');
box(L_torn6, 0.502, 0.025, 0.375, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn6, phase: 1.23, amp: 0.684 });
const L_torn7 = grp(L_damage, 1.479, 0.47, -0.939, 'tornFlap');
box(L_torn7, 0.353, 0.025, 0.405, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn7, phase: 6.018, amp: 0.489 });
const L_torn8 = grp(L_damage, -0.405, 0.105, -0.958, 'tornFlap');
box(L_torn8, 0.371, 0.025, 0.339, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn8, phase: 4.233, amp: 0.573 });
const L_torn9 = grp(L_damage, 1.4, -0.219, 0.94, 'tornFlap');
box(L_torn9, 0.574, 0.025, 0.425, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn9, phase: 2.752, amp: 0.674 });
const L_torn10 = grp(L_damage, 1.208, -0.237, -0.943, 'tornFlap');
box(L_torn10, 0.307, 0.025, 0.376, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn10, phase: 2.923, amp: 0.347 });
const L_torn11 = grp(L_damage, 0.604, -0.07, -0.951, 'tornFlap');
box(L_torn11, 0.668, 0.025, 0.318, 0.18, 0.05, 0, L_tornMat, { rz: 0.5, cast: false });
L_tornFlaps.push({ pivot: L_torn11, phase: 4.288, amp: 0.623 });
const L_torn12 = grp(L_damage, 0.244, 0.362, 5.882, 'tornFlap');
box(L_torn12, 0.644, 0.025, 0.486, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: 0.349, cast: false });
L_tornFlaps.push({ pivot: L_torn12, phase: 5.754, amp: 0.363 });
const L_torn13 = grp(L_damage, -0.234, 0.126, -2.248, 'tornFlap');
box(L_torn13, 0.604, 0.025, 0.37, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: 0.064, cast: false });
L_tornFlaps.push({ pivot: L_torn13, phase: 3.169, amp: 0.344 });
const L_torn14 = grp(L_damage, -0.547, 0.145, -2.544, 'tornFlap');
box(L_torn14, 0.604, 0.025, 0.533, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: 0.357, cast: false });
L_tornFlaps.push({ pivot: L_torn14, phase: 3.33, amp: 0.325 });
const L_torn15 = grp(L_damage, -0.701, 0.252, -4.185, 'tornFlap');
box(L_torn15, 0.396, 0.025, 0.359, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: -0.304, cast: false });
L_tornFlaps.push({ pivot: L_torn15, phase: 1.251, amp: 0.386 });
const L_torn16 = grp(L_damage, -0.327, 0.281, 4.635, 'tornFlap');
box(L_torn16, 0.785, 0.025, 0.503, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: 0.341, cast: false });
L_tornFlaps.push({ pivot: L_torn16, phase: 2.925, amp: 0.379 });
const L_torn17 = grp(L_damage, 0.501, 0.145, -2.534, 'tornFlap');
box(L_torn17, 0.393, 0.025, 0.477, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: 0.042, cast: false });
L_tornFlaps.push({ pivot: L_torn17, phase: 2.528, amp: 0.361 });
const L_torn18 = grp(L_damage, 0.132, 0.197, -3.338, 'tornFlap');
box(L_torn18, 0.383, 0.025, 0.571, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: 0.355, cast: false });
L_tornFlaps.push({ pivot: L_torn18, phase: 0.615, amp: 0.441 });
const L_torn19 = grp(L_damage, -0.604, 0.241, -4.009, 'tornFlap');
box(L_torn19, 0.769, 0.025, 0.542, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: -0.399, cast: false });
L_tornFlaps.push({ pivot: L_torn19, phase: 6.163, amp: 0.741 });
const L_torn20 = grp(L_damage, -0.383, 0.084, 1.607, 'tornFlap');
box(L_torn20, 0.486, 0.025, 0.446, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: 0.026, cast: false });
L_tornFlaps.push({ pivot: L_torn20, phase: 2.947, amp: 0.607 });
const L_torn21 = grp(L_damage, -0.369, 0.074, -1.439, 'tornFlap');
box(L_torn21, 0.763, 0.025, 0.472, 0.2, 0.08, 0, L_tornMat, { rz: 0.65, rx: -0.036, cast: false });
L_tornFlaps.push({ pivot: L_torn21, phase: 0.696, amp: 0.796 });
const L_torn22 = grp(L_tailSection, 1.597, 0.127, 0.57, 'tornFlap');
box(L_torn22, 0.34, 0.025, 0.251, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn22, phase: 4.573, amp: 0.418 });
const L_torn23 = grp(L_tailSection, 0.541, 0.087, 0.804, 'tornFlap');
box(L_torn23, 0.591, 0.025, 0.449, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn23, phase: 5.128, amp: 0.382 });
const L_torn24 = grp(L_tailSection, 0.471, 0.536, -1.207, 'tornFlap');
box(L_torn24, 0.489, 0.025, 0.338, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn24, phase: 2.615, amp: 0.495 });
const L_torn25 = grp(L_tailSection, 0.646, 0.567, 1.909, 'tornFlap');
box(L_torn25, 0.427, 0.025, 0.458, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn25, phase: 5.053, amp: 0.336 });
const L_torn26 = grp(L_tailSection, 0.441, 0.328, -2.314, 'tornFlap');
box(L_torn26, 0.498, 0.025, 0.425, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn26, phase: 2.494, amp: 0.593 });
const L_torn27 = grp(L_tailSection, 0.693, 0.29, 1.844, 'tornFlap');
box(L_torn27, 0.333, 0.025, 0.338, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn27, phase: 2.057, amp: 0.362 });
const L_torn28 = grp(L_tailSection, 1.266, 0.302, -1.428, 'tornFlap');
box(L_torn28, 0.3, 0.025, 0.283, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn28, phase: 5.016, amp: 0.546 });
const L_torn29 = grp(L_tailSection, 1.417, 0.149, -0.864, 'tornFlap');
box(L_torn29, 0.595, 0.025, 0.368, 0.16, 0.06, 0, L_tornMat, { rz: 0.55, cast: false });
L_tornFlaps.push({ pivot: L_torn29, phase: 4.918, amp: 0.613 });
for (const tf of L_tornFlaps) tf.pivot.visible = false;
pln(L_damage, 2.273, 0.221, 2.064, 0.164, -2.219, L_scorchMat, { rx: -1.571, rz: 0.068, cast: false, recv: false }).visible = false;
pln(L_damage, 2.283, 0.306, 1.021, 0.288, -4.121, L_scorchMat, { rx: -1.571, rz: -0.001, cast: false, recv: false }).visible = false;
pln(L_damage, 1.99, 0.207, 1.986, 0.295, -4.235, L_scorchMat, { rx: -1.571, rz: -0.066, cast: false, recv: false }).visible = false;
pln(L_damage, 1.652, 0.219, 0.764, 0.204, -2.838, L_scorchMat, { rx: -1.571, rz: 0.062, cast: false, recv: false }).visible = false;
pln(L_damage, 1.924, 0.17, 1.084, 0.274, -3.905, L_scorchMat, { rx: -1.571, rz: -0.092, cast: false, recv: false }).visible = false;
pln(L_damage, 2.699, 0.252, 1.599, 0.192, -2.639, L_scorchMat, { rx: -1.571, rz: -0.007, cast: false, recv: false }).visible = false;
pln(L_damage, 2.857, 0.267, 2.423, 0.174, -2.372, L_scorchMat, { rx: -1.571, rz: -0.013, cast: false, recv: false }).visible = false;
pln(L_damage, 1.638, 0.226, 1.669, 0.305, -4.384, L_scorchMat, { rx: -1.571, rz: -0.104, cast: false, recv: false }).visible = false;
pln(L_damage, 2.661, 0.327, 1.503, 0.326, 4.704, L_scorchMat, { rx: -1.571, rz: -0.115, cast: false, recv: false }).visible = false;
pln(L_damage, 2.142, 0.191, 2.274, 0.298, 4.273, L_scorchMat, { rx: -1.571, rz: 0.025, cast: false, recv: false }).visible = false;
pln(L_damage, 1.764, 0.33, 2.415, 0.138, 1.815, L_scorchMat, { rx: -1.571, rz: -0.087, cast: false, recv: false }).visible = false;
pln(L_damage, 2.046, 0.201, 1.193, 0.266, 3.786, L_scorchMat, { rx: -1.571, rz: -0.104, cast: false, recv: false }).visible = false;
const L_oilStreaks = L_damage.children.slice(-12);
// Fire anchors: crossed flame sprites, cores, glow, practical light.
const L_fireLightLocal = new THREE.PointLight(0xff7a26, 0, 26, 1.7);
L_fireLightLocal.position.set(0.2, 0.8, -2.6);
L_plane.add(L_fireLightLocal);
L_fireAnchors.push([-1.7, 0.25, -2.2]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.7, 0.88, -2.2, 1.5, 2.325, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.5, 2.325], anchor: 0, ignite: 21.8, phase: 4.028, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.7, 0.88, -2.2, 1.23, 1.907, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [1.23, 1.907], anchor: 0, ignite: 21.8, phase: 0.42, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.7, 0.88, -2.2, 1.05, 1.627, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [1.05, 1.627], anchor: 0, ignite: 21.8, phase: 6.053, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -1.7, 0.7, -2.2, 2.85, 2.85, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.85, 2.85], anchor: 0, ignite: 21.8, phase: 0.03, ry: 0, glow: true });
L_fireAnchors.push([-0.5, 0.3, -2.9]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.5, 1.014, -2.9, 1.7, 2.635, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.7, 2.635], anchor: 1, ignite: 22.6, phase: 0.905, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.5, 1.014, -2.9, 1.394, 2.161, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [1.394, 2.161], anchor: 1, ignite: 22.6, phase: 2.433, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.5, 1.014, -2.9, 1.19, 1.844, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [1.19, 1.844], anchor: 1, ignite: 22.6, phase: 5.366, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -0.5, 0.81, -2.9, 3.23, 3.23, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [3.23, 3.23], anchor: 1, ignite: 22.6, phase: 6.256, ry: 0, glow: true });
L_fireAnchors.push([0.5, 0.35, -3.8]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.5, 0.98, -3.8, 1.5, 2.325, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.5, 2.325], anchor: 2, ignite: 24.5, phase: 0.403, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.5, 0.98, -3.8, 1.23, 1.907, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [1.23, 1.907], anchor: 2, ignite: 24.5, phase: 1.759, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.5, 0.98, -3.8, 1.05, 1.627, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [1.05, 1.627], anchor: 2, ignite: 24.5, phase: 4.077, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 0.5, 0.8, -3.8, 2.85, 2.85, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.85, 2.85], anchor: 2, ignite: 24.5, phase: 5.16, ry: 0, glow: true });
L_fireAnchors.push([-2.3, 0.2, -4.6]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -2.3, 0.725, -4.6, 1.25, 1.938, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.25, 1.938], anchor: 3, ignite: 27, phase: 3.94, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -2.3, 0.725, -4.6, 1.025, 1.589, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [1.025, 1.589], anchor: 3, ignite: 27, phase: 5.416, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -2.3, 0.725, -4.6, 0.875, 1.356, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.875, 1.356], anchor: 3, ignite: 27, phase: 0.658, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -2.3, 0.575, -4.6, 2.375, 2.375, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.375, 2.375], anchor: 3, ignite: 27, phase: 4.21, ry: 0, glow: true });
L_fireAnchors.push([1.3, 0.55, -0.85]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1.3, 1.117, -0.85, 1.35, 2.093, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.35, 2.093], anchor: 4, ignite: 24, phase: 2.938, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1.3, 1.117, -0.85, 1.107, 1.716, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [1.107, 1.716], anchor: 4, ignite: 24, phase: 3.286, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1.3, 1.117, -0.85, 0.945, 1.465, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.945, 1.465], anchor: 4, ignite: 24, phase: 0.056, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 1.3, 0.955, -0.85, 2.565, 2.565, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.565, 2.565], anchor: 4, ignite: 24, phase: 4.899, ry: 0, glow: true });
L_fireAnchors.push([0.35, -0.75, -0.35]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.35, -0.141, -0.35, 1.45, 2.248, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.45, 2.248], anchor: 5, ignite: 25.5, phase: 2.482, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.35, -0.141, -0.35, 1.189, 1.843, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [1.189, 1.843], anchor: 5, ignite: 25.5, phase: 2.701, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.35, -0.141, -0.35, 1.015, 1.573, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [1.015, 1.573], anchor: 5, ignite: 25.5, phase: 0.82, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 0.35, -0.315, -0.35, 2.755, 2.755, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.755, 2.755], anchor: 5, ignite: 25.5, phase: 5.96, ry: 0, glow: true });
L_fireAnchors.push([1, 1.05, -0.4]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1, 1.47, -0.4, 1, 1.55, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1, 1.55], anchor: 6, ignite: 29, phase: 0.688, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1, 1.47, -0.4, 0.82, 1.271, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.82, 1.271], anchor: 6, ignite: 29, phase: 0.35, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1, 1.47, -0.4, 0.7, 1.085, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.7, 1.085], anchor: 6, ignite: 29, phase: 5.502, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 1, 1.35, -0.4, 1.9, 1.9, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [1.9, 1.9], anchor: 6, ignite: 29, phase: 4.961, ry: 0, glow: true });
L_fireAnchors.push([-0.9, 0.15, -1.55]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.9, 0.654, -1.55, 1.2, 1.86, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.2, 1.86], anchor: 7, ignite: 26, phase: 3.069, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.9, 0.654, -1.55, 0.984, 1.525, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.984, 1.525], anchor: 7, ignite: 26, phase: 0.231, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.9, 0.654, -1.55, 0.84, 1.302, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.84, 1.302], anchor: 7, ignite: 26, phase: 0.956, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -0.9, 0.51, -1.55, 2.28, 2.28, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.28, 2.28], anchor: 7, ignite: 26, phase: 1.509, ry: 0, glow: true });
L_fireAnchors.push([2.1, 0.45, -0.7]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 2.1, 0.933, -0.7, 1.15, 1.782, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.15, 1.782], anchor: 8, ignite: 31, phase: 6.215, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 2.1, 0.933, -0.7, 0.943, 1.462, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.943, 1.462], anchor: 8, ignite: 31, phase: 1.254, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 2.1, 0.933, -0.7, 0.805, 1.248, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.805, 1.248], anchor: 8, ignite: 31, phase: 0.575, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 2.1, 0.795, -0.7, 2.185, 2.185, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.185, 2.185], anchor: 8, ignite: 31, phase: 2.355, ry: 0, glow: true });
L_fireAnchors.push([-1.9, 0.3, 2.2]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.9, 0.741, 2.2, 1.05, 1.628, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.05, 1.628], anchor: 9, ignite: 34, phase: 2.093, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.9, 0.741, 2.2, 0.861, 1.335, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.861, 1.335], anchor: 9, ignite: 34, phase: 0.977, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.9, 0.741, 2.2, 0.735, 1.139, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.735, 1.139], anchor: 9, ignite: 34, phase: 1.637, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -1.9, 0.615, 2.2, 1.995, 1.995, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [1.995, 1.995], anchor: 9, ignite: 34, phase: 5.405, ry: 0, glow: true });
L_fireAnchors.push([0.2, 0.3, 2.7]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.2, 0.804, 2.7, 1.2, 1.86, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.2, 1.86], anchor: 10, ignite: 36, phase: 3.049, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.2, 0.804, 2.7, 0.984, 1.525, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.984, 1.525], anchor: 10, ignite: 36, phase: 3.359, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.2, 0.804, 2.7, 0.84, 1.302, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.84, 1.302], anchor: 10, ignite: 36, phase: 3.863, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 0.2, 0.66, 2.7, 2.28, 2.28, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.28, 2.28], anchor: 10, ignite: 36, phase: 4.309, ry: 0, glow: true });
L_fireAnchors.push([-0.4, 0.75, 0.75]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.4, 1.17, 0.75, 1, 1.55, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1, 1.55], anchor: 11, ignite: 33, phase: 3.908, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.4, 1.17, 0.75, 0.82, 1.271, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.82, 1.271], anchor: 11, ignite: 33, phase: 5.429, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -0.4, 1.17, 0.75, 0.7, 1.085, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.7, 1.085], anchor: 11, ignite: 33, phase: 5.655, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -0.4, 1.05, 0.75, 1.9, 1.9, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [1.9, 1.9], anchor: 11, ignite: 33, phase: 1.098, ry: 0, glow: true });
L_fireAnchors.push([-3.6, 0.35, -0.6]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -3.6, 0.749, -0.6, 0.95, 1.472, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [0.95, 1.472], anchor: 12, ignite: 30, phase: 1.16, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -3.6, 0.749, -0.6, 0.779, 1.207, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.779, 1.207], anchor: 12, ignite: 30, phase: 3.845, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -3.6, 0.749, -0.6, 0.665, 1.031, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.665, 1.031], anchor: 12, ignite: 30, phase: 3.109, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -3.6, 0.635, -0.6, 1.805, 1.805, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [1.805, 1.805], anchor: 12, ignite: 30, phase: 0.992, ry: 0, glow: true });
L_fireAnchors.push([0.9, 0.2, -5.5]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.9, 0.662, -5.5, 1.1, 1.705, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.1, 1.705], anchor: 13, ignite: 32, phase: 4.369, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.9, 0.662, -5.5, 0.902, 1.398, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.902, 1.398], anchor: 13, ignite: 32, phase: 3.225, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0.9, 0.662, -5.5, 0.77, 1.194, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.77, 1.194], anchor: 13, ignite: 32, phase: 1.494, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 0.9, 0.53, -5.5, 2.09, 2.09, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.09, 2.09], anchor: 13, ignite: 32, phase: 1.603, ry: 0, glow: true });
L_fireAnchors.push([-1.2, -0.6, 0.5]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.2, -0.096, 0.5, 1.2, 1.86, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.2, 1.86], anchor: 14, ignite: 35, phase: 5.011, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.2, -0.096, 0.5, 0.984, 1.525, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.984, 1.525], anchor: 14, ignite: 35, phase: 1.361, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -1.2, -0.096, 0.5, 0.84, 1.302, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.84, 1.302], anchor: 14, ignite: 35, phase: 4.396, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -1.2, -0.24, 0.5, 2.28, 2.28, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.28, 2.28], anchor: 14, ignite: 35, phase: 0.496, ry: 0, glow: true });
L_fireAnchors.push([1.8, -0.3, 0.8]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1.8, 0.141, 0.8, 1.05, 1.628, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.05, 1.628], anchor: 15, ignite: 38, phase: 1.65, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1.8, 0.141, 0.8, 0.861, 1.335, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.861, 1.335], anchor: 15, ignite: 38, phase: 2.147, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 1.8, 0.141, 0.8, 0.735, 1.139, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.735, 1.139], anchor: 15, ignite: 38, phase: 4.183, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 1.8, 0.015, 0.8, 1.995, 1.995, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [1.995, 1.995], anchor: 15, ignite: 38, phase: 1.032, ry: 0, glow: true });
L_fireAnchors.push([-2.8, 0.5, 0.7]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), -2.8, 0.878, 0.7, 0.9, 1.395, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [0.9, 1.395], anchor: 16, ignite: 37, phase: 0.136, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -2.8, 0.878, 0.7, 0.738, 1.144, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [0.738, 1.144], anchor: 16, ignite: 37, phase: 4.223, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), -2.8, 0.878, 0.7, 0.63, 0.976, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.63, 0.976], anchor: 16, ignite: 37, phase: 4.811, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), -2.8, 0.77, 0.7, 1.71, 1.71, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [1.71, 1.71], anchor: 16, ignite: 37, phase: 0.941, ry: 0, glow: true });
L_fireAnchors.push([0, 0.95, 0]);
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0, 1.475, 0, 1.25, 1.938, { opacity: 0.92, blending: THREE.AdditiveBlending }), base: [1.25, 1.938], anchor: 17, ignite: 40, phase: 5.309, ry: 0 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0, 1.475, 0, 1.025, 1.589, { opacity: 0.75, blending: THREE.AdditiveBlending }), base: [1.025, 1.589], anchor: 17, ignite: 40, phase: 2.068, ry: 1.05 });
L_flames.push({ mesh: sprite(L_plane, flameTex(), 0, 1.475, 0, 0.875, 1.356, { opacity: 0.62, blending: THREE.AdditiveBlending }), base: [0.875, 1.356], anchor: 17, ignite: 40, phase: 4.034, ry: 2.1 });
L_flames.push({ mesh: sprite(L_plane, softDotTex(), 0, 1.325, 0, 2.375, 2.375, { color: 0xff8a30, opacity: 0.34, blending: THREE.AdditiveBlending }), base: [2.375, 2.375], anchor: 17, ignite: 40, phase: 6.074, ry: 0, glow: true });
for (const fl of L_flames) { fl.mesh.visible = false; fl.mesh.rotation.y = fl.ry; }
L_flames.push({ mesh: sprite(L_tailSection, flameTex(), 0.7, 0.8, 0.5, 1, 1.55, { opacity: 0.9, blending: THREE.AdditiveBlending }), base: [1, 1.55], anchor: 0, ignite: 30, phase: 2.16, ry: 0, tail: true });
L_flames.push({ mesh: sprite(L_tailSection, flameTex(), 1.7, 0.66, -0.6, 0.9, 1.395, { opacity: 0.9, blending: THREE.AdditiveBlending }), base: [0.9, 1.395], anchor: 0, ignite: 33, phase: 1.513, ry: 0.9, tail: true });
L_flames.push({ mesh: sprite(L_tailSection, flameTex(), 1.2, 0.82, 2.6, 0.8, 1.24, { opacity: 0.9, blending: THREE.AdditiveBlending }), base: [0.8, 1.24], anchor: 0, ignite: 36, phase: 2.477, ry: 1.8, tail: true });
L_flames.push({ mesh: sprite(L_tailSection, flameTex(), 2.3, 0.69, 0, 0.85, 1.317, { opacity: 0.9, blending: THREE.AdditiveBlending }), base: [0.85, 1.317], anchor: 0, ignite: 39, phase: 5.42, ry: 2.7, tail: true });
for (const fl of L_flames) fl.mesh.visible = false;
// Smoke trail, embers, tail-gun tracers, flak bursts.
const L_smoke = pointsSys(scene, 280, { size: 2.3, color: 0x23262e, opacity: 0.34, map: smokeTex(), renderOrder: 11 });
const L_smokeSeed = [];
const L_smokeRng = rng(5150);
for (let i = 0; i < 280; i++) L_smokeSeed.push([L_smokeRng(), L_smokeRng(), L_smokeRng(), L_smokeRng()]);
const L_embers = pointsSys(scene, 200, { size: 0.14, color: 0xffa640, opacity: 0.95, blending: THREE.AdditiveBlending, renderOrder: 13 });
const L_emberSeed = [];
const L_emberRng = rng(7331);
for (let i = 0; i < 200; i++) L_emberSeed.push([L_emberRng(), L_emberRng(), L_emberRng(), L_emberRng()]);
const L_tracers = pointsSys(L_plane, 110, { size: 0.11, color: 0xffd76a, opacity: 0.95, blending: THREE.AdditiveBlending, renderOrder: 13 });
const L_tracerSeed = [];
const L_tracerRng = rng(2468);
for (let i = 0; i < 110; i++) L_tracerSeed.push([L_tracerRng(), L_tracerRng(), L_tracerRng()]);
const L_leak = pointsSys(L_plane, 90, { size: 0.09, color: 0xd8c98a, opacity: 0.8, blending: THREE.AdditiveBlending, renderOrder: 12 });
const L_leakSeed = [];
const L_leakRng = rng(1357);
for (let i = 0; i < 90; i++) L_leakSeed.push([L_leakRng(), L_leakRng(), L_leakRng()]);
L_flak.push({ mesh: sprite(scene, smokeTex(), -5.683, 6.147, 1.706, 1.651, 1.651, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -5.683, 6.147, 1.706, 0.908, 0.908, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 20.5, base: 1.651 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 5, 9.737, 2.62, 1.177, 1.177, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 5, 9.737, 2.62, 0.647, 0.647, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 20.63, base: 1.177 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 7.968, 8.4, -1.138, 1.383, 1.383, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 7.968, 8.4, -1.138, 0.761, 0.761, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 20.76, base: 1.383 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -5.817, 9.837, -2.037, 1.96, 1.96, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -5.817, 9.837, -2.037, 1.078, 1.078, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 20.89, base: 1.96 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 1.315, 8.31, 4.772, 1.066, 1.066, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 1.315, 8.31, 4.772, 0.586, 0.586, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.02, base: 1.066 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 6.093, 8.692, -3.565, 1.941, 1.941, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 6.093, 8.692, -3.565, 1.068, 1.068, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.15, base: 1.941 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -3.865, 6.595, -0.786, 0.948, 0.948, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -3.865, 6.595, -0.786, 0.521, 0.521, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.28, base: 0.948 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -2.995, 13.123, -3.588, 1.235, 1.235, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -2.995, 13.123, -3.588, 0.679, 0.679, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.41, base: 1.235 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 0.809, 10.519, -6.106, 1.905, 1.905, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 0.809, 10.519, -6.106, 1.048, 1.048, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.54, base: 1.905 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -2.649, 10.653, 2.126, 1.479, 1.479, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -2.649, 10.653, 2.126, 0.814, 0.814, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.67, base: 1.479 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -6.184, 8.348, 2.189, 1.17, 1.17, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -6.184, 8.348, 2.189, 0.643, 0.643, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.8, base: 1.17 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -4.572, 13.164, -1.7, 1.988, 1.988, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -4.572, 13.164, -1.7, 1.093, 1.093, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 21.93, base: 1.988 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 1.371, 6.604, -0.122, 1.901, 1.901, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 1.371, 6.604, -0.122, 1.046, 1.046, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 22.06, base: 1.901 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 5.108, 6.221, -3.621, 1.467, 1.467, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 5.108, 6.221, -3.621, 0.807, 0.807, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 22.19, base: 1.467 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -0.167, 11.086, -3.349, 1.729, 1.729, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -0.167, 11.086, -3.349, 0.951, 0.951, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 22.32, base: 1.729 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -6.655, 5.97, -0.811, 1.931, 1.931, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -6.655, 5.97, -0.811, 1.062, 1.062, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 22.45, base: 1.931 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -0.395, 12.025, -0.392, 1.473, 1.473, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -0.395, 12.025, -0.392, 0.81, 0.81, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 22.58, base: 1.473 });
L_flak.push({ mesh: sprite(scene, smokeTex(), -4.015, 6.416, -1.682, 1.232, 1.232, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), -4.015, 6.416, -1.682, 0.678, 0.678, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 22.71, base: 1.232 });
L_flak.push({ mesh: sprite(scene, smokeTex(), 0.568, 10.648, 1.723, 1.435, 1.435, { color: 0x14161c, opacity: 0.85 }), core: sprite(scene, softDotTex(), 0.568, 10.648, 1.723, 0.789, 0.789, { color: 0xffc060, opacity: 0.9, blending: THREE.AdditiveBlending }), at: 22.84, base: 1.435 });
for (const fk of L_flak) { fk.mesh.visible = false; fk.core.visible = false; }
// Explosion flash, shock ring and seeded debris at the 44.8s burst.
const L_boomPos = [3.2, 3.6, 0.4];
const L_boomFlash = sph(scene, 1, L_boomPos[0], L_boomPos[1], L_boomPos[2], BASIC(0xffd98a, { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), { seg: 20, cast: false, recv: false });
const L_boomCore = sprite(scene, softDotTex(), L_boomPos[0], L_boomPos[1], L_boomPos[2], 6, 6, { color: 0xfff2c0, opacity: 0, blending: THREE.AdditiveBlending });
const L_boomRing = tor(scene, 1, 0.09, L_boomPos[0], L_boomPos[1], L_boomPos[2], BASIC(0xffb060, { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), { rx: 1.1, ry: 0.4, cast: false, recv: false });
const L_boomLight = new THREE.PointLight(0xffa040, 0, 42, 1.5);
L_boomLight.position.set(L_boomPos[0], L_boomPos[1], L_boomPos[2]);
scene.add(L_boomLight);
const L_debris = [];
const L_debrisGroup = grp(scene, 0, 0, 0, 'debris');
L_debris.push({ mesh: box(L_debrisGroup, 0.694, 0.092, 0.385, 0, 0, 0, L_tornMat, { cast: false }), vel: [1.918, 4.559, 0.164], spin: [0.718, 3.227, 2.531], off: [-2.287, -0.146, 1.852], delay: 0.255 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.08, 0.068, 0.274, 9, 0, 0, 0, L_oliveDarkMat, { cast: false }), vel: [3.404, -0.542, -3.956], spin: [-2.637, -3.013, -0.024], off: [-1.205, -0.346, 1.03], delay: 0.022 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.125, 0.365, 9, 0, 0, 0, L_metalDarkMat, { cast: false }), vel: [-0.187, -0.741, 0.032], spin: [3.498, -1.335, 3.962], off: [-0.209, 0.719, -0.29], delay: 0.147 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.213, 0.043, 0, 0, 0, L_brownMat, { cast: false }), vel: [0.66, 0.973, 3.727], spin: [0.358, 0.426, 0.74], off: [1.44, 0.209, -2.633], delay: 0.021 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.118, 0, 0, 0, L_nightBlackMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [-2.988, -0.672, -3.949], spin: [-1.129, -0.806, 2.044], off: [0.812, 0.514, 2.721], delay: 0.226 });
L_debris.push({ mesh: box(L_debrisGroup, 1.027, 0.137, 0.571, 0, 0, 0, L_rustMat, { cast: false }), vel: [-1.057, 6.316, -4.371], spin: [2.624, 3.192, 1.214], off: [1.115, 0.691, -3.46], delay: 0.19 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.144, 0.121, 0.489, 9, 0, 0, 0, L_tornMat, { cast: false }), vel: [-2.879, 5.145, -3.987], spin: [-3.497, -0.586, -0.211], off: [0.8, 0.167, 2.086], delay: 0.206 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.179, 0.52, 9, 0, 0, 0, L_oliveDarkMat, { cast: false }), vel: [5.867, 4.492, -0.059], spin: [0.82, 0.176, 2.651], off: [-1.743, -0.772, 2.082], delay: 0.153 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.347, 0.069, 0, 0, 0, L_metalDarkMat, { cast: false }), vel: [-2.389, -0.723, -0.121], spin: [-3.709, -3.323, -0.243], off: [2.304, -0.433, -0.678], delay: 0.102 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.31, 0, 0, 0, L_brownMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [5.073, 3.218, -3.19], spin: [-1.596, 0.861, -3.463], off: [-0.566, 0.511, 2.721], delay: 0.017 });
L_debris.push({ mesh: box(L_debrisGroup, 1.038, 0.138, 0.577, 0, 0, 0, L_nightBlackMat, { cast: false }), vel: [-2.667, 2.041, -3.292], spin: [-1.281, 0.083, 0.056], off: [-1.446, 0.281, -1.775], delay: 0.118 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.131, 0.11, 0.444, 9, 0, 0, 0, L_rustMat, { cast: false }), vel: [4.271, 1.323, -0.096], spin: [-3.43, -1.395, 3.025], off: [2.381, -0.689, -1.969], delay: 0.003 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.147, 0.429, 9, 0, 0, 0, L_tornMat, { cast: false }), vel: [3.313, -0.887, 0.793], spin: [-2.63, -0.434, -0.969], off: [0.738, 0.199, 3.165], delay: 0.017 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.32, 0.064, 0, 0, 0, L_oliveDarkMat, { cast: false }), vel: [3.546, 4.623, -0.323], spin: [-3.611, 2.005, -1.161], off: [1.493, 0.197, -1.529], delay: 0.079 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.101, 0, 0, 0, L_metalDarkMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [1.091, -0.566, -2.692], spin: [0.988, -2.881, 1.799], off: [-2.228, 0.533, 0.46], delay: 0.197 });
L_debris.push({ mesh: box(L_debrisGroup, 0.865, 0.115, 0.48, 0, 0, 0, L_brownMat, { cast: false }), vel: [-1.491, 0.56, 3.605], spin: [0.989, -1.854, 2.5], off: [0.213, 0.341, -3.094], delay: 0.129 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.105, 0.088, 0.358, 9, 0, 0, 0, L_nightBlackMat, { cast: false }), vel: [-3.339, 4.936, 4.979], spin: [3.389, -3.808, -1.943], off: [-1.889, 0.428, 2.308], delay: 0.188 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.14, 0.408, 9, 0, 0, 0, L_rustMat, { cast: false }), vel: [-2.014, 5.682, 4.884], spin: [-1.468, -1.064, 0.413], off: [-0.939, 0.046, -2.717], delay: 0.314 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.487, 0.097, 0, 0, 0, L_tornMat, { cast: false }), vel: [1.561, 5.575, -4.163], spin: [1.697, 0.076, -1.209], off: [1.61, -0.101, 0.67], delay: 0.347 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.244, 0, 0, 0, L_oliveDarkMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [0.183, 3.515, -0.164], spin: [-1.777, -2.821, 3.217], off: [0.053, -0.764, -0.633], delay: 0.193 });
L_debris.push({ mesh: box(L_debrisGroup, 0.77, 0.103, 0.428, 0, 0, 0, L_metalDarkMat, { cast: false }), vel: [4.47, 1.954, 2.047], spin: [0.857, 3.734, -3.506], off: [-2.045, -0.003, -1.546], delay: 0.25 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.207, 0.174, 0.703, 9, 0, 0, 0, L_brownMat, { cast: false }), vel: [6.348, 0.608, -5.916], spin: [3.365, 1.353, 0.012], off: [0.932, 0.586, -2.385], delay: 0.285 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.118, 0.342, 9, 0, 0, 0, L_nightBlackMat, { cast: false }), vel: [0.479, 4.938, -2.001], spin: [2.744, 1.626, 0.31], off: [0.049, -0.518, 3.416], delay: 0.001 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.341, 0.068, 0, 0, 0, L_rustMat, { cast: false }), vel: [5.758, 5.554, 0.902], spin: [1.516, -2.222, -2.265], off: [-1.544, -0.092, 0.412], delay: 0.239 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.202, 0, 0, 0, L_tornMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [5.69, 6.428, -1.61], spin: [2.59, 0.559, -2.599], off: [2.39, 0.121, 0.177], delay: 0.056 });
L_debris.push({ mesh: box(L_debrisGroup, 0.638, 0.085, 0.355, 0, 0, 0, L_oliveDarkMat, { cast: false }), vel: [-3.312, 2.519, -3.477], spin: [2.984, 3.285, -0.574], off: [0.115, 0.437, 1.066], delay: 0.141 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.092, 0.078, 0.314, 9, 0, 0, 0, L_metalDarkMat, { cast: false }), vel: [2.706, -0.008, 1.459], spin: [1.803, 0.368, -2.776], off: [-0.4, 0.171, -3.241], delay: 0.084 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.127, 0.37, 9, 0, 0, 0, L_brownMat, { cast: false }), vel: [-0.581, 0.058, 4.105], spin: [1.36, -2.314, -3.255], off: [1.916, -0.323, -3.086], delay: 0.071 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.221, 0.044, 0, 0, 0, L_nightBlackMat, { cast: false }), vel: [-2.804, 5.327, 2.911], spin: [2.04, -0.109, 1.707], off: [-1.648, -0.421, 1.693], delay: 0.104 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.125, 0, 0, 0, L_rustMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [3.717, 1.88, -0.151], spin: [-3.529, -1.991, -3.737], off: [-0.348, 0.435, -3.13], delay: 0.291 });
L_debris.push({ mesh: box(L_debrisGroup, 0.495, 0.066, 0.275, 0, 0, 0, L_tornMat, { cast: false }), vel: [-1.214, 5.506, 4.001], spin: [1.479, 2.771, -3.676], off: [1.431, -0.14, -0.012], delay: 0.049 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.157, 0.132, 0.534, 9, 0, 0, 0, L_oliveDarkMat, { cast: false }), vel: [-1.99, 6.395, -1.74], spin: [1.072, 0.245, -2.87], off: [-0.457, -0.796, -0.128], delay: 0.193 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.315, 0.917, 9, 0, 0, 0, L_metalDarkMat, { cast: false }), vel: [4.202, 3.736, -2.33], spin: [3.264, 2.401, -0.774], off: [0.1, 0.003, -2.734], delay: 0.191 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.418, 0.084, 0, 0, 0, L_brownMat, { cast: false }), vel: [5.963, 4.055, -4.042], spin: [-1.55, -0.629, -3.483], off: [1.336, -0.709, 3.499], delay: 0.105 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.333, 0, 0, 0, L_nightBlackMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [5.95, 1.677, -5.217], spin: [-0.163, 1.529, 3.757], off: [-0.898, 0.213, 2.24], delay: 0.171 });
L_debris.push({ mesh: box(L_debrisGroup, 0.867, 0.116, 0.481, 0, 0, 0, L_rustMat, { cast: false }), vel: [4.271, 3.598, -5.084], spin: [-2.483, 3.692, -3.962], off: [-2.277, -0.484, 1.106], delay: 0.019 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.086, 0.072, 0.292, 9, 0, 0, 0, L_tornMat, { cast: false }), vel: [-2.617, 5.817, -1.714], spin: [3.087, -2.517, -1.768], off: [-0.916, -0.703, 0.691], delay: 0.072 });
L_debris.push({ mesh: cone(L_debrisGroup, 0.315, 0.916, 9, 0, 0, 0, L_oliveDarkMat, { cast: false }), vel: [4.998, 0.726, -0.213], spin: [-1.979, 0.487, 2.503], off: [-1.615, -0.395, 2.377], delay: 0.051 });
L_debris.push({ mesh: tor(L_debrisGroup, 0.125, 0.025, 0, 0, 0, L_metalDarkMat, { cast: false }), vel: [1.545, 1.525, 0.014], spin: [1.884, 1.022, -3.721], off: [-0.89, 0.683, -2.988], delay: 0.322 });
L_debris.push({ mesh: sph(L_debrisGroup, 0.155, 0, 0, 0, L_brownMat, { sx: 1.5, sy: 0.55, sz: 1, seg: 9, cast: false }), vel: [6.137, 1.019, -3.398], spin: [2.424, 1.852, 2.684], off: [-2.402, -0.543, 2.688], delay: 0.034 });
L_debris.push({ mesh: box(L_debrisGroup, 0.639, 0.085, 0.355, 0, 0, 0, L_nightBlackMat, { cast: false }), vel: [3.203, 6.422, 1.075], spin: [0.462, 3.474, -3.528], off: [-2.499, 0.155, 0.458], delay: 0.251 });
L_debris.push({ mesh: cyl(L_debrisGroup, 0.221, 0.186, 0.751, 9, 0, 0, 0, L_rustMat, { cast: false }), vel: [-2.883, -0.008, -1.124], spin: [-0.055, 2.104, 2.441], off: [0.145, 0.783, 2.091], delay: 0.318 });
for (const d of L_debris) d.mesh.visible = false;
const L_debrisFire = pointsSys(scene, 160, { size: 0.34, color: 0xff8a30, opacity: 0.9, map: flameTex(), blending: THREE.AdditiveBlending, renderOrder: 13 });
const L_debrisFireSeed = [];
const L_debrisFireRng = rng(8642);
for (let i = 0; i < 160; i++) L_debrisFireSeed.push([L_debrisFireRng(), L_debrisFireRng(), L_debrisFireRng(), L_debrisFireRng()]);
// Distant formation at MAP stage: five simpler Lancasters in a V.
const L_formation = grp(scene, STAGE.MAP, 0, 0, 'formation'); L_formation.visible = false; // removed: planes overlapped map/calendar
const L_minis = [];
function L_mini(x, y, z, s, phase) {
const g = grp(L_formation, x, y, z, 'miniLancaster');
g.scale.set(s, s, s);
cyl(g, 0.62, 0.62, 6.4, 14, 0.2, 0, 0, L_miniMat, { rz: Math.PI / 2 });
cyl(g, 0.62, 0.3, 2.2, 12, -3.9, -0.05, 0, L_miniMat, { rz: Math.PI / 2 });
cyl(g, 0.3, 0.62, 2.4, 12, 4.4, 0.1, 0, L_miniMat, { rz: Math.PI / 2 });
sph(g, 0.32, -5.0, -0.05, 0, L_miniMat, { sx: 1.3, sy: 0.95, sz: 0.9, seg: 12 });
sph(g, 0.3, 5.6, 0.14, 0, L_miniMat, { sx: 1.3, sy: 0.9, sz: 0.85, seg: 12 });
box(g, 5.6, 0.34, 0.8, 0.2, -0.5, 0, L_miniDarkMat, {});
box(g, 1.5, 0.55, 0.95, -3.2, 0.62, 0, L_glassDarkMat, { rz: 0.12, cast: false });
sph(g, 0.42, -4.55, 0.42, 0, L_glassDarkMat, { sx: 1.1, sy: 0.85, sz: 0.95, seg: 12, cast: false });
sph(g, 0.46, 0.9, 0.78, 0, L_glassDarkMat, { sx: 1.1, sy: 0.85, sz: 0.95, seg: 12, cast: false });
sph(g, 0.44, 5.35, 0.2, 0, L_glassDarkMat, { sx: 1.1, sy: 0.85, sz: 0.95, seg: 12, cast: false });
for (let i = 0; i < 4; i++) L_bar(g, 5.7, 0.3, -0.18 + i * 0.12, 6.7, 0.34, -0.18 + i * 0.12, 0.025, L_gunmetalMat);
for (let i = 0; i < 2; i++) L_bar(g, -4.9, 0.5, -0.12 + i * 0.24, -5.8, 0.54, -0.12 + i * 0.24, 0.025, L_gunmetalMat);
box(g, 2.5, 0.2, 7.6, -0.15, -0.12, 3.8, L_miniMat, { rx: -0.06 });
box(g, 2.5, 0.2, 7.6, -0.15, -0.12, -3.8, L_miniMat, { rx: 0.06 });
box(g, 2.2, 0.1, 7.4, -0.05, -0.26, 3.8, L_miniDarkMat, { rx: -0.06 });
box(g, 2.2, 0.1, 7.4, -0.05, -0.26, -3.8, L_miniDarkMat, { rx: 0.06 });
sph(g, 0.55, 0.15, 0.28, 7.55, L_miniMat, { sx: 1.9, sy: 0.22, sz: 0.6, seg: 10 });
sph(g, 0.55, 0.15, 0.28, -7.55, L_miniMat, { sx: 1.9, sy: 0.22, sz: 0.6, seg: 10 });
box(g, 0.5, 0.1, 13.5, 1.15, -0.05, 0, L_miniDarkMat, {});
pln(g, 1.3, 1.3, 1.9, 0.05, 0.64, L_roundelMat, { cast: false, recv: false });
pln(g, 1.3, 1.3, 1.9, 0.05, -0.64, L_roundelMat, { ry: Math.PI, cast: false, recv: false });
const props = [];
for (const ez of [4.3, 2.05, -2.05, -4.3]) {
const ey = -0.12 + Math.abs(ez) * 0.06;
cyl(g, 0.44, 0.48, 3.4, 12, -1.1, ey, ez, L_miniMat, { rz: Math.PI / 2 });
cyl(g, 0.42, 0.16, 1.8, 10, 1.5, ey, ez, L_miniMat, { rz: Math.PI / 2 });
tor(g, 0.45, 0.06, -2.78, ey, ez, L_miniDarkMat, { ry: Math.PI / 2, cast: false });
box(g, 0.8, 0.3, 0.55, -2.2, ey - 0.45, ez, L_miniDarkMat, {});
const pg = grp(g, -3.05, ey, ez, 'miniProp');
cone(pg, 0.2, 0.55, 10, -0.25, 0, 0, L_miniDarkMat, { rz: Math.PI / 2 });
for (let b = 0; b < 3; b++) {
const bl = grp(pg, 0, 0, 0, 'miniBlade');
bl.rotation.x = b * Math.PI * 2 / 3;
box(bl, 0.05, 0.85, 0.19, -0.03, 0.52, 0, L_propMat, { ry: 0.4 });
box(bl, 0.045, 0.18, 0.18, -0.08, 0.88, 0.03, L_propTipMat, { ry: 0.4, cast: false });
}
const blur = L_disc(pg, 0.98, -0.02, 0, 0, L_blurMat, { rz: Math.PI / 2, cast: false, recv: false });
blur.material = L_blurMat.clone();
blur.material.opacity = 0.13;
sprite(g, flameTex(), -0.55, ey + 0.14, ez + 0.58, 0.7, 0.32, { opacity: 0.65, blending: THREE.AdditiveBlending, rz: -Math.PI / 2 });
props.push(pg);
}
box(g, 1.4, 0.14, 5.6, 4.75, 0.22, 0, L_miniMat, {});
box(g, 0.5, 0.08, 5.4, 5.65, 0.22, 0, L_miniDarkMat, {});
for (const side of [1, -1]) {
sph(g, 0.78, 4.65, 0.95, side * 2.45, L_miniMat, { sx: 1.05, sy: 1.25, sz: 0.15, seg: 12 });
box(g, 0.55, 1.4, 0.1, 5.45, 0.85, side * 2.45, L_miniMat, {});
pln(g, 0.62, 0.85, 4.5, 1.05, side * 2.58, L_finMat, { ry: side > 0 ? 0 : Math.PI, cast: false, recv: false });
sph(g, 0.09, -0.3, 0.3, side * 7.8, side > 0 ? L_navRedMat : L_navGreenMat, { seg: 8, cast: false, recv: false });
}
L_bar(g, -1.6, 0.6, 0, -1.68, 1.5, 0, 0.028, L_metalDarkMat);
L_bar(g, -1.68, 1.5, 0, 4.5, 1.75, 2.45, 0.008, L_gunmetalMat);
L_bar(g, -1.68, 1.5, 0, 4.5, 1.75, -2.45, 0.008, L_gunmetalMat);
box(g, 3.6, 0.08, 1.0, 0.15, -0.72, 0, L_miniDarkMat, {});
const mini = { group: g, props, base: [x, y, z], phase };
L_minis.push(mini);
return mini;
}
L_mini(-4.5, 10.2, 0, 0.86, 0);
L_mini(-0.5, 10.9, 4.6, 0.8, 1.7);
L_mini(-0.5, 9.6, -4.6, 0.8, 3.1);
L_mini(3.8, 11.6, 8.8, 0.72, 4.4);
L_mini(3.8, 8.9, -8.8, 0.72, 5.9);
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), -2.629, 10.749, -8.737, 1.587, 1.587, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), -2.629, 10.749, -8.737, 0.794, 0.794, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 12.9, base: 1.587 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), -4.853, 12.219, 6.677, 1.364, 1.364, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), -4.853, 12.219, 6.677, 0.682, 0.682, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 13.09, base: 1.364 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 0.782, 9.144, 10.868, 1.594, 1.594, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 0.782, 9.144, 10.868, 0.797, 0.797, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 13.28, base: 1.594 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 0.081, 8.021, 6.948, 1.499, 1.499, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 0.081, 8.021, 6.948, 0.75, 0.75, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 13.47, base: 1.499 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), -2.049, 12.638, 7.68, 1.524, 1.524, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), -2.049, 12.638, 7.68, 0.762, 0.762, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 13.66, base: 1.524 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 4.465, 12.839, 9.558, 1.02, 1.02, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 4.465, 12.839, 9.558, 0.51, 0.51, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 13.85, base: 1.02 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 3.2, 8.852, -0.016, 1.359, 1.359, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 3.2, 8.852, -0.016, 0.68, 0.68, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 14.04, base: 1.359 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 2.951, 12.682, 4.708, 0.817, 0.817, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 2.951, 12.682, 4.708, 0.408, 0.408, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 14.23, base: 0.817 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 3.477, 12.453, 0.079, 0.916, 0.916, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 3.477, 12.453, 0.079, 0.458, 0.458, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 14.42, base: 0.916 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), -5.576, 12.811, -0.054, 1.323, 1.323, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), -5.576, 12.811, -0.054, 0.662, 0.662, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 14.61, base: 1.323 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 3.625, 8.07, -5.49, 0.971, 0.971, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 3.625, 8.07, -5.49, 0.485, 0.485, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 14.8, base: 0.971 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), 4.785, 10.004, 5.358, 1.544, 1.544, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), 4.785, 10.004, 5.358, 0.772, 0.772, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 14.99, base: 1.544 });
L_mapFlak.push({ mesh: sprite(L_formation, smokeTex(), -6.383, 12.737, -7.743, 0.882, 0.882, { color: 0x14161c, opacity: 0.8 }), core: sprite(L_formation, softDotTex(), -6.383, 12.737, -7.743, 0.441, 0.441, { color: 0xffc060, opacity: 0.85, blending: THREE.AdditiveBlending }), at: 15.18, base: 0.882 });
for (const fk of L_mapFlak) { fk.mesh.visible = false; fk.core.visible = false; }
const PLANE = { group: L_plane, props: L_props, fireAnchors: L_fireAnchors, turretTail: L_turretTail, bombDoors: L_bombDoors };
// Flight-path keyframes: hook, cruise, hit, burning bank, spiral dive, wreck fall.
const L_kPx = [
[0, 2.4],
[6, 1.2],
[12, 0.2],
[12.6, 0],
[16.4, 0],
[20.9, 0],
[21.5, 0.1],
[24, 0.4],
[30, 1],
[36, 1.6],
[40, 2],
[42.5, 2.6],
[44.8, 3.2],
[46, 3.8],
[48, 5],
[50, 6.5],
[51, 7.5],
];
const L_kPy = [
[0, 12.6],
[6, 12.2],
[12, 11.8],
[12.6, 9],
[16.4, 9],
[20.9, 9],
[21.5, 8.9],
[24, 8.6],
[30, 8],
[36, 7],
[40, 5.8],
[42.5, 4.6],
[44.8, 3.6],
[46, 2.8],
[48, 0.5],
[50, -4.5],
[51, -7],
];
const L_kPz = [
[0, -5],
[6, -4.6],
[12, -4.2],
[12.6, 0],
[16.4, 0],
[20.9, 0],
[21.5, -0.2],
[24, -0.5],
[30, -1],
[36, -1.4],
[40, -1.2],
[42.5, -0.4],
[44.8, 0.4],
[46, 0.8],
[48, 1.2],
[50, 1.6],
[51, 2],
];
const L_kRx = [
[0, 0.38],
[6, 0.42],
[12, 0.45],
[12.6, 0.02],
[16.4, 0],
[20.9, 0.01],
[21.5, 0.16],
[24, 0.3],
[30, 0.42],
[36, 0.55],
[40, 0.78],
[42.5, 0.95],
[44.8, 1.12],
[46, 1.3],
[48, 1.85],
[50, 2.45],
[51, 2.8],
];
const L_kRy = [
[0, -0.18],
[6, -0.15],
[12, -0.12],
[12.6, 0],
[16.4, 0],
[20.9, 0],
[21.5, 0.03],
[24, 0.06],
[30, 0.1],
[36, 0.16],
[40, 0.28],
[42.5, 0.42],
[44.8, 0.55],
[46, 0.68],
[48, 0.95],
[50, 1.25],
[51, 1.4],
];
const L_kRz = [
[0, 0.16],
[6, 0.19],
[12, 0.22],
[12.6, 0],
[16.4, 0],
[20.9, 0],
[21.5, 0.04],
[24, 0.08],
[30, 0.13],
[36, 0.2],
[40, 0.34],
[42.5, 0.5],
[44.8, 0.66],
[46, 0.82],
[48, 1.05],
[50, 1.3],
[51, 1.45],
];
const L_kScale = [
[0, 0.58],
[6, 0.58],
[12, 0.58],
[12.6, 1],
[16.4, 1],
[20.9, 1],
[24, 1],
[36, 1],
[44.8, 1],
[46, 1],
[48, 0.98],
[50, 0.95],
[51, 0.92],
];
const L_kShudder = [
[0, 0.05],
[12, 0.06],
[12.6, 0.008],
[20.9, 0.008],
[21.5, 0.09],
[24, 0.05],
[30, 0.045],
[36, 0.06],
[40, 0.085],
[44.8, 0.11],
[46, 0.07],
[51, 0.04],
];
const L_kThrottle = [
[0, 0.75],
[12, 0.75],
[12.6, 0.82],
[20.9, 0.82],
[21.5, 0.95],
[24, 1],
[36, 1],
[40, 1.1],
[44.8, 1.15],
[46, 0.6],
[51, 0.3],
];
function L_fireLevel(t, ignite) {
if (t < 12) return 0.85;
if (t < 21.5) return 0;
if (t >= 46) return 0.95;
const grow = seg(t, ignite, ignite + 5);
const spread = 0.5 + 0.5 * seg(t, 28, 44);
const burst = pulse(t, 44.8, 45.15, 46.4) * 0.85;
return clamp(grow * spread + burst);
}
function L_smokeLevel(t) {
if (t < 12) return 0.9;
if (t < 21.5) return 0;
return clamp(0.35 + 0.65 * seg(t, 22, 40) + pulse(t, 44.8, 45.2, 47) * 0.5);
}
const L_tmpV = new THREE.Vector3();
const L_tmpV2 = new THREE.Vector3();
onFrame((t) => {
const hookPhase = t < 12;
const mainPhase = t >= 12.6 && t < 51;
L_plane.visible = hookPhase || mainPhase;
L_formation.visible = false; // planes removed from map scene
const shudder = L_key(t, L_kShudder);
const hitShake = shakeAt(t, 21.5, 0.7, 0.14);
const boomShake = shakeAt(t, 44.8, 0.8, 0.18);
L_plane.position.set(
L_key(t, L_kPx) + osc(t, 0.5) * 0.06 + hitShake[0] + boomShake[0],
L_key(t, L_kPy) + osc(t, 0.9, 1.2) * 0.07 + osc(t, 23) * shudder + hitShake[1],
L_key(t, L_kPz) + osc(t, 0.42, 2.1) * 0.08 + boomShake[1]);
L_plane.rotation.set(
L_key(t, L_kRx) + osc(t, 0.8, 0.5) * 0.018 + osc(t, 19, 1) * shudder * 0.7,
L_key(t, L_kRy) + osc(t, 0.55, 2.4) * 0.014 + osc(t, 17, 3) * shudder * 0.5,
L_key(t, L_kRz) + osc(t, 0.7, 4.0) * 0.012 + osc(t, 21, 2) * shudder * 0.6);
const planeScale = L_key(t, L_kScale);
L_plane.scale.set(planeScale, planeScale, planeScale);
const throttle = L_key(t, L_kThrottle);
const hitU = hookPhase ? 1 : seg(t, 21.5, 22.3);
const damageU = hookPhase ? 0.85 : seg(t, 21.5, 40);
for (const h of L_holes) {
h.visible = hitU > 0.02 && L_plane.visible;
const hs = 0.25 + 0.75 * hitU;
h.scale.set(h.userData.sx * hs, h.userData.sy * hs, 1);
}
for (const s of L_oilStreaks) s.visible = damageU > 0.08 && L_plane.visible;
for (const tf of L_tornFlaps) {
tf.pivot.visible = hitU > 0.05 && L_plane.visible;
tf.pivot.rotation.z = hitU * (0.35 + osc(t, 13, tf.phase) * tf.amp * (0.3 + damageU));
tf.pivot.rotation.x = osc(t, 11, tf.phase * 1.7) * 0.3 * hitU;
}
const broken = seg(t, 45, 45.6);
L_bulkhead.visible = broken > 0.02;
L_bulkheadTail.visible = broken > 0.02;
for (const tooth of L_breakTeeth) tooth.visible = broken > 0.02;
for (const wire of L_breakables) wire.visible = t < 45;
const tailU = clamp((t - 45) / 6);
L_tailSection.position.set(
3.35 + tailU * 3.1,
0.08 + seg(t, 45, 46.2) * 1.15 - tailU * tailU * 7.5,
-tailU * 2.3);
L_tailSection.rotation.set(tailU * 1.9, tailU * 0.85, -tailU * 1.15);
const propW = 24 + throttle * 11;
for (let i = 0; i < L_propData.length; i++) {
const pd = L_propData[i];
const dead = i === 2;
let angle;
let speedF = throttle;
if (dead && hookPhase) {
angle = 2.4 * t + pd.phase;
speedF = 0.07;
} else if (dead && t >= 24) {
angle = propW * 24 + propW * 1.35 * (1 - Math.exp(-(t - 24) / 1.35)) + pd.phase + osc(t, 2.2) * 0.05 * seg(t, 28, 34);
speedF = Math.exp(-(t - 24) / 1.35) * throttle;
} else {
angle = propW * t + pd.phase;
}
if (t >= 46) speedF *= 1 - seg(t, 46, 49) * 0.75;
pd.group.rotation.x = angle;
pd.blur.material.opacity = 0.17 * clamp(speedF);
pd.blur.visible = speedF > 0.04;
pd.speed = speedF;
}
for (const ef of L_exhaustFlames) {
const dead = ef.idx === 2 && (hookPhase || t >= 24);
const flick = 0.75 + 0.35 * osc(t, 31, ef.phase) + 0.18 * osc(t, 47, ef.phase * 2);
const on = !dead && L_plane.visible && t < 46.5;
ef.mesh.visible = on;
ef.mesh.scale.set(0.85 * throttle * flick, 0.4 * flick, 1);
ef.mesh.material.opacity = on ? 0.55 + 0.3 * throttle : 0;
}
const scanFade = 1 - seg(t, 36, 42);
L_turretNose.group.rotation.y = osc(t, 0.5, 0.4) * 0.55 * scanFade;
L_turretMid.group.rotation.y = osc(t, 0.37, 2.2) * 0.8 * scanFade;
L_turretTail.group.rotation.y = Math.PI + osc(t, 0.85, 1.1) * 0.38 * (1 - seg(t, 39, 44));
const gunPitch = osc(t, 0.65, 1.4) * 0.14 - seg(t, 39, 44) * 0.3;
for (const gun of L_turretNose.guns) gun.rotation.z = -gunPitch;
for (const gun of L_turretMid.guns) gun.rotation.z = -osc(t, 0.5, 3.1) * 0.16;
for (const gun of L_turretTail.guns) gun.rotation.z = -gunPitch * 1.2;
const bankNow = L_key(t, L_kRx);
for (const a of L_ailerons) a.pivot.rotation.z = a.side * (osc(t, 0.9, 1) * 0.1 + bankNow * 0.16) * (1 + damageU * osc(t, 15, a.side) * 0.35);
const flapDrop = 0.12 + seg(t, 40, 44.5) * 0.4 + damageU * 0.12;
for (const fl of L_flaps) fl.pivot.rotation.z = -flapDrop + osc(t, 12, fl.side * 2) * 0.03 * damageU;
for (const e of L_elevators) e.pivot.rotation.z = -0.08 - seg(t, 40, 45) * 0.42 + osc(t, 0.8, e.side) * 0.05;
for (const r of L_rudders) r.pivot.rotation.y = osc(t, 0.6, r.side * 1.8) * 0.16 + seg(t, 40, 45) * 0.3;
const doorOpen = 0.9 * win(t, 17, 18.2) * (1 - win(t, 19.7, 20.7));
const doorTorn = seg(t, 24, 31) * 0.55 + osc(t, 9, 1.3) * 0.16 * damageU;
const doorAngle = hookPhase ? 0.45 : clamp(doorOpen + doorTorn, 0, 1.15);
for (const door of L_bombDoors) door.pivot.rotation.x = -door.side * doorAngle;
for (const bomb of L_bombs) {
const dropU = seg(t, 18.3 + bomb.delay, 19.6 + bomb.delay);
bomb.group.visible = !hookPhase && dropU < 1 && t < 21;
bomb.group.position.set(
bomb.base[0] + dropU * dropU * 2.6,
bomb.base[1] - dropU * dropU * 7.5,
bomb.base[2] + dropU * 0.3);
bomb.group.rotation.z = dropU * 0.55;
}
const strobe = (t % 1.15) < 0.07 || ((t + 0.16) % 1.15) < 0.05 ? 1 : 0.12;
L_navRedMat.emissiveIntensity = 1.7 + osc(t, 2.4) * 0.5;
L_navGreenMat.emissiveIntensity = 1.7 + osc(t, 2.4, 2) * 0.5;
L_navWhiteMat.emissiveIntensity = 0.4 + strobe * 3.2;
const landingOn = mainPhase && t < 30 ? (t > 21.5 ? (osc(t, 23) > -0.55 ? 1 : 0.15) : 1) : 0;
L_landingMat.emissiveIntensity = landingOn * 2.8;
for (const nav of L_navLights) {
if (!nav.glow) continue;
const glowBase = nav.kind === 'white' ? strobe : 0.65 + osc(t, 2.4, nav.kind === 'red' ? 0 : 2) * 0.2;
nav.glow.material.opacity = 0.55 * glowBase;
const gs = 0.7 + glowBase * 0.45;
nav.glow.scale.set(gs, gs, 1);
}
let fireMax = 0;
for (const fl of L_flames) {
const level = L_fireLevel(t, fl.ignite);
fireMax = Math.max(fireMax, level);
const flick = 0.82 + 0.24 * osc(t, 17, fl.phase) + 0.13 * osc(t, 29, fl.phase * 1.9);
const grow = level * flick;
fl.mesh.visible = level > 0.03 && L_plane.visible;
fl.mesh.scale.set(Math.max(0.001, fl.base[0] * grow), Math.max(0.001, fl.base[1] * (0.55 + 0.65 * grow)), 1);
fl.mesh.material.opacity = (fl.glow ? 0.34 : 0.92) * clamp(level * 1.25);
fl.mesh.rotation.z = osc(t, 7, fl.phase) * 0.14 + bankNow * 0.25;
}
L_fireLightLocal.intensity = fireMax * (55 + osc(t, 19) * 14) * (L_plane.visible ? 1 : 0);
L_plane.updateMatrixWorld();
const smokeLevel = L_smokeLevel(t);
L_smoke.pts.visible = smokeLevel > 0.03 && L_plane.visible;
L_smoke.mat.opacity = 0.36 * smokeLevel;
L_tmpV.set(1, 0, 0).applyQuaternion(L_plane.quaternion).normalize();
const backX = L_tmpV.x, backY = L_tmpV.y, backZ = L_tmpV.z;
for (let i = 0; i < L_smoke.count; i++) {
const sd = L_smokeSeed[i];
const age = (t * (0.16 + sd[3] * 0.1) + sd[0]) % 1;
const anchor = L_fireAnchors[Math.floor(sd[1] * 8) % L_fireAnchors.length];
L_tmpV2.set(anchor[0], anchor[1] + 0.5, anchor[2]);
L_plane.localToWorld(L_tmpV2);
const trail = age * (9 + sd[2] * 8) * planeScale;
const spread = age * age * 2.6;
L_smoke.pos[i * 3] = L_tmpV2.x + backX * trail + (sd[1] - 0.5) * spread;
L_smoke.pos[i * 3 + 1] = L_tmpV2.y + backY * trail + age * 2.1 + (sd[2] - 0.5) * spread;
L_smoke.pos[i * 3 + 2] = L_tmpV2.z + backZ * trail + (sd[3] - 0.5) * spread;
}
L_smoke.attr.needsUpdate = true;
L_embers.pts.visible = fireMax > 0.04 && L_plane.visible;
L_embers.mat.opacity = 0.95 * clamp(fireMax * 1.3);
for (let i = 0; i < L_embers.count; i++) {
const sd = L_emberSeed[i];
const age = (t * (0.55 + sd[3] * 0.7) + sd[0]) % 1;
const anchor = L_fireAnchors[Math.floor(sd[1] * 12) % L_fireAnchors.length];
L_tmpV2.set(anchor[0], anchor[1] + 0.4, anchor[2]);
L_plane.localToWorld(L_tmpV2);
const trail = age * (4.5 + sd[2] * 5) * planeScale;
L_embers.pos[i * 3] = L_tmpV2.x + backX * trail + (sd[1] - 0.5) * age * 1.7;
L_embers.pos[i * 3 + 1] = L_tmpV2.y + backY * trail + age * (1.6 - age * 2.4) + (sd[2] - 0.5) * age;
L_embers.pos[i * 3 + 2] = L_tmpV2.z + backZ * trail + (sd[3] - 0.5) * age * 1.7;
}
L_embers.attr.needsUpdate = true;
const tracerOn = mainPhase && t > 20.9 && t < 24.6 && (t * 1.6) % 1 < 0.58;
L_tracers.pts.visible = tracerOn;
for (let i = 0; i < L_tracers.count; i++) {
const sd = L_tracerSeed[i];
const age = (t * 1.9 + sd[0]) % 1;
const fromTail = sd[2] < 0.62;
const ox = fromTail ? 5.9 : 1.15;
const oy = fromTail ? 0.62 : 1.55;
const dir = fromTail ? 1 : -1;
L_tracers.pos[i * 3] = ox + dir * age * 11;
L_tracers.pos[i * 3 + 1] = oy + age * (fromTail ? 2.6 : 1.4) + (sd[1] - 0.5) * age * 1.5;
L_tracers.pos[i * 3 + 2] = (sd[1] - 0.5) * 0.4 + (sd[2] - 0.5) * age * 2.2;
}
L_tracers.attr.needsUpdate = true;
const leakOn = damageU > 0.1 && L_plane.visible && t < 46;
L_leak.pts.visible = leakOn;
L_leak.mat.opacity = 0.75 * damageU;
for (let i = 0; i < L_leak.count; i++) {
const sd = L_leakSeed[i];
const age = (t * (0.8 + sd[2] * 0.6) + sd[0]) % 1;
L_leak.pos[i * 3] = -0.9 + age * 7.5;
L_leak.pos[i * 3 + 1] = 0.05 - age * age * 2.4 + (sd[1] - 0.5) * age * 0.7;
L_leak.pos[i * 3 + 2] = -2.2 + (sd[2] - 0.5) * (0.25 + age * 1.1);
}
L_leak.attr.needsUpdate = true;
for (const fk of L_flak) {
const u = pulse(t, fk.at, fk.at + 0.22, fk.at + 1.7);
fk.mesh.visible = u > 0.02;
fk.core.visible = u > 0.02;
const fs = fk.base * (0.35 + u * 1.25);
fk.mesh.scale.set(fs, fs, 1);
fk.core.scale.set(fs * 0.55, fs * 0.55, 1);
fk.mesh.material.opacity = 0.85 * u;
fk.core.material.opacity = 0.9 * pulse(t, fk.at, fk.at + 0.1, fk.at + 0.45);
}
const boomU = pulse(t, 44.8, 45.05, 45.9);
const boom2U = pulse(t, 45.35, 45.55, 46.3);
L_boomFlash.visible = boomU > 0.01 || boom2U > 0.01;
const flashScale = 0.6 + boomU * 5.2 + boom2U * 3.1;
L_boomFlash.scale.set(flashScale, flashScale * 0.82, flashScale);
L_boomFlash.material.opacity = clamp(boomU * 0.85 + boom2U * 0.55);
L_boomCore.visible = L_boomFlash.visible;
const coreScale = 2 + boomU * 11 + boom2U * 6;
L_boomCore.scale.set(coreScale, coreScale, 1);
L_boomCore.material.opacity = clamp(boomU + boom2U * 0.7);
const ringU = seg(t, 44.8, 46.6);
L_boomRing.visible = t >= 44.8 && t < 46.6;
const ringScale = 0.5 + ringU * 9.5;
L_boomRing.scale.set(ringScale, ringScale, ringScale);
L_boomRing.material.opacity = 0.75 * (1 - ringU);
L_boomLight.intensity = boomU * 320 + boom2U * 170 + fireMax * 18 * seg(t, 44.8, 45.4) * (1 - seg(t, 48, 51));
const debrisOn = t >= 44.8 && t < 51.5;
L_debrisGroup.visible = debrisOn;
for (const d of L_debris) {
const dt = Math.max(0, t - 44.8 - d.delay);
d.mesh.visible = debrisOn && dt > 0;
d.mesh.position.set(
L_boomPos[0] + d.off[0] + d.vel[0] * dt,
L_boomPos[1] + d.off[1] + d.vel[1] * dt - 2.6 * dt * dt,
L_boomPos[2] + d.off[2] + d.vel[2] * dt);
d.mesh.rotation.set(d.spin[0] * dt, d.spin[1] * dt, d.spin[2] * dt);
}
L_debrisFire.pts.visible = debrisOn;
L_debrisFire.mat.opacity = 0.9 * (1 - seg(t, 49.5, 51.5));
for (let i = 0; i < L_debrisFire.count; i++) {
const sd = L_debrisFireSeed[i];
const dt = Math.max(0, t - 44.8 - sd[3] * 0.4);
const fall = dt * dt * 2.4;
L_debrisFire.pos[i * 3] = L_boomPos[0] + (sd[0] - 0.5) * 5 + (sd[1] - 0.5) * dt * 7;
L_debrisFire.pos[i * 3 + 1] = L_boomPos[1] + (sd[1] - 0.5) * 2 + sd[2] * dt * 3.2 - fall;
L_debrisFire.pos[i * 3 + 2] = L_boomPos[2] + (sd[2] - 0.5) * 7 + (sd[0] - 0.5) * dt * 7;
}
L_debrisFire.attr.needsUpdate = true;
for (const mini of L_minis) {
mini.group.position.set(
mini.base[0] + osc(t, 0.32, mini.phase) * 0.35,
mini.base[1] + osc(t, 0.85, mini.phase * 1.7) * 0.22,
mini.base[2] + osc(t, 0.27, mini.phase * 2.3) * 0.3);
mini.group.rotation.set(
osc(t, 0.7, mini.phase) * 0.045,
osc(t, 0.4, mini.phase * 1.3) * 0.03,
osc(t, 0.62, mini.phase * 2.1) * 0.02);
for (let i = 0; i < mini.props.length; i++) mini.props[i].rotation.x = t * 27 + mini.phase + i * 1.9;
}
for (const fk of L_mapFlak) {
const u = pulse(t, fk.at, fk.at + 0.2, fk.at + 1.5);
fk.mesh.visible = u > 0.02 && L_formation.visible;
fk.core.visible = u > 0.02 && L_formation.visible;
const fs = fk.base * (0.35 + u * 1.2);
fk.mesh.scale.set(fs, fs, 1);
fk.core.scale.set(fs * 0.5, fs * 0.5, 1);
fk.mesh.material.opacity = 0.8 * u;
fk.core.material.opacity = 0.85 * pulse(t, fk.at, fk.at + 0.09, fk.at + 0.4);
}
});
// 30-interior: Lancaster cutaway, INT stage. Tunnel x54..68, floor y0, camera +z.
const INT_GRP = grp(scene, 61, 1.02, 0, 'interior');
const inRoot = grp(INT_GRP, -61, -1.02, 0, 'interiorRoot');
const inRng = rng(19440330);
const inTexPaint = canvasTex(512, 512, (c, w, h) => {
  const r = rng(41);
  c.fillStyle = '#59604c'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = `rgba(${40 + r() * 50},${48 + r() * 48},${34 + r() * 36},${0.10 + r() * 0.16})`;
    c.fillRect(r() * w, r() * h, 2 + r() * 26, 1 + r() * 5);
  }
  c.strokeStyle = 'rgba(24,28,20,0.55)'; c.lineWidth = 3;
  for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y <= h; y += 128) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = 'rgba(210,214,190,0.5)';
  for (let x = 16; x < w; x += 32) for (let y = 16; y < h; y += 128) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); }
  for (let i = 0; i < 46; i++) {
    c.strokeStyle = `rgba(190,196,170,${0.12 + r() * 0.2})`; c.lineWidth = 1;
    const x = r() * w, y = r() * h;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + r() * 60, y + (r() - 0.5) * 18); c.stroke();
  }
  for (let i = 0; i < 30; i++) {
    const g = c.createRadialGradient(r() * w, r() * h, 2, r() * w, r() * h, 30 + r() * 70);
    g.addColorStop(0, 'rgba(18,20,16,0.20)'); g.addColorStop(1, 'rgba(18,20,16,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
}, 3, 1);
const inTexMetal = canvasTex(384, 384, (c, w, h) => {
  const r = rng(97);
  c.fillStyle = '#6a7076'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) {
    const v = 84 + r() * 70;
    c.fillStyle = `rgba(${v},${v + 4},${v + 9},${0.12 + r() * 0.2})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 18, 1);
  }
  c.strokeStyle = 'rgba(30,34,40,0.6)'; c.lineWidth = 2;
  for (let x = 0; x <= w; x += 96) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y <= h; y += 96) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.fillStyle = 'rgba(225,230,235,0.65)';
  for (let x = 12; x < w; x += 24) for (let y = 12; y < h; y += 96) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
}, 2, 2);
const inTexFloor = canvasTex(512, 256, (c, w, h) => {
  const r = rng(123);
  c.fillStyle = '#4d4638'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 36) {
    c.fillStyle = `rgb(${72 + r() * 22},${62 + r() * 18},${44 + r() * 14})`;
    c.fillRect(0, y, w, 34);
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = `rgba(30,24,16,${0.12 + r() * 0.22})`; c.lineWidth = 1;
      const yy = y + 3 + r() * 30;
      c.beginPath(); c.moveTo(r() * w * 0.5, yy); c.lineTo(w * 0.5 + r() * w * 0.5, yy + (r() - 0.5) * 3); c.stroke();
    }
    c.fillStyle = 'rgba(12,10,8,0.85)'; c.fillRect(0, y + 34, w, 2);
  }
  for (let x = 20; x < w; x += 64) for (let y = 16; y < h; y += 36) {
    c.fillStyle = '#22252a'; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill();
    c.fillStyle = '#9aa2ac'; c.beginPath(); c.arc(x - 1, y - 1, 1.6, 0, TAU); c.fill();
  }
  for (let i = 0; i < 80; i++) {
    c.fillStyle = `rgba(16,14,10,${0.08 + r() * 0.18})`;
    c.beginPath(); c.ellipse(r() * w, r() * h, 8 + r() * 42, 3 + r() * 10, r() * 3, 0, TAU); c.fill();
  }
}, 4, 1);
const inTexCanvas = canvasTex(256, 256, (c, w, h) => {
  const r = rng(55);
  c.fillStyle = '#7a7355'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) {
    c.fillStyle = y % 6 ? 'rgba(52,48,34,0.20)' : 'rgba(214,206,170,0.16)';
    c.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 3) {
    c.fillStyle = x % 6 ? 'rgba(52,48,34,0.14)' : 'rgba(214,206,170,0.10)';
    c.fillRect(x, 0, 1, h);
  }
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(${70 + r() * 70},${64 + r() * 60},${40 + r() * 40},${0.10 + r() * 0.16})`;
    c.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 4);
  }
  c.strokeStyle = 'rgba(44,40,28,0.75)'; c.lineWidth = 3; c.setLineDash([9, 6]);
  c.strokeRect(14, 14, w - 28, h - 28);
  c.strokeRect(30, 30, w - 60, h - 60);
  c.setLineDash([]);
}, 1, 1);
const inTexMap = canvasTex(640, 448, (c, w, h) => {
  const r = rng(3003);
  c.fillStyle = '#e8dfc4'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#b9c9bd';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(250, 0);
  c.bezierCurveTo(300, 90, 210, 150, 268, 230);
  c.bezierCurveTo(320, 300, 250, 370, 300, h);
  c.lineTo(0, h); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(90,110,140,0.35)'; c.lineWidth = 1;
  for (let x = 0; x < w; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y < h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = '#7d8b6a'; c.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    c.beginPath();
    c.ellipse(80 + r() * 500, 40 + r() * 370, 24 + r() * 80, 14 + r() * 44, r() * 3, 0, TAU);
    c.stroke();
  }
  c.strokeStyle = '#5d7ea6'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(330, 30);
  c.bezierCurveTo(380, 130, 330, 210, 420, 290);
  c.bezierCurveTo(480, 345, 470, 400, 540, h); c.stroke();
  c.strokeStyle = '#8a6f4d'; c.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    c.beginPath(); c.moveTo(r() * w, r() * h);
    c.bezierCurveTo(r() * w, r() * h, r() * w, r() * h, r() * w, r() * h); c.stroke();
  }
  c.fillStyle = '#4c4436'; c.font = '700 17px Arial';
  const towns = ['LINCOLN', 'HULL', 'GRIMSBY', 'BREMEN', 'HAMBURG', 'BERLIN', 'KIEL', 'MUNSTER'];
  for (let i = 0; i < towns.length; i++) {
    const x = 50 + r() * 500, y = 36 + r() * 390;
    c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill();
    c.fillText(towns[i], x + 9, y + 5);
  }
  c.strokeStyle = '#b03a30'; c.lineWidth = 5; c.setLineDash([16, 10]);
  c.beginPath(); c.moveTo(70, 380); c.lineTo(250, 300); c.lineTo(410, 238); c.lineTo(565, 120); c.stroke();
  c.setLineDash([]);
  c.strokeStyle = '#b03a30'; c.lineWidth = 4;
  c.beginPath(); c.arc(565, 120, 30, 0, TAU); c.stroke();
  c.beginPath(); c.moveTo(535, 120); c.lineTo(595, 120); c.moveTo(565, 90); c.lineTo(565, 150); c.stroke();
  c.fillStyle = '#31435c'; c.font = '900 30px Arial'; c.fillText('N', 596, 44);
  c.beginPath(); c.moveTo(606, 52); c.lineTo(598, 84); c.lineTo(614, 84); c.closePath(); c.fill();
});
const inTexChart = canvasTex(384, 512, (c, w, h) => {
  const r = rng(808);
  c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#31435c'; c.fillRect(0, 0, w, 54);
  c.fillStyle = '#f4ecd8'; c.font = '900 25px Arial'; c.fillText('NAV LOG', 22, 37);
  c.font = '700 16px Arial'; c.fillText('30 MAR 1944', 238, 37);
  c.strokeStyle = 'rgba(70,80,100,0.5)'; c.lineWidth = 1;
  for (let y = 84; y < h - 24; y += 34) { c.beginPath(); c.moveTo(18, y); c.lineTo(w - 18, y); c.stroke(); }
  for (const x of [18, 92, 168, 244, 310, w - 18]) { c.beginPath(); c.moveTo(x, 70); c.lineTo(x, h - 24); c.stroke(); }
  c.fillStyle = '#3c3a34'; c.font = '700 17px Arial';
  const heads = ['TIME', 'COURSE', 'ALT', 'WIND', 'ETA'];
  heads.forEach((s, i) => c.fillText(s, 26 + i * 72, 92));
  c.font = '16px Courier New, monospace';
  for (let row = 0; row < 11; row++) {
    const y = 126 + row * 34;
    c.fillText(`2${row % 4}:${10 + row * 4}`, 26, y);
    c.fillText(`${String(72 + row * 9).padStart(3, '0')}°`, 102, y);
    c.fillText(`${17 + (row % 3)},${row % 2 ? '500' : '000'}`, 176, y);
    c.fillText(`${240 + row * 4}/${18 + row}`, 250, y);
    c.fillText(row > 7 ? '—' : `2${row}:${44 + row}`, 316, y);
  }
  c.strokeStyle = 'rgba(150,60,48,0.75)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(24, 402); c.lineTo(330, 372); c.stroke();
  for (let i = 0; i < 40; i++) {
    c.fillStyle = `rgba(120,100,70,${0.05 + r() * 0.1})`;
    c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 30, 3 + r() * 9, r() * 3, 0, TAU); c.fill();
  }
});
const inTexDial = canvasTex(192, 192, (c, w, h) => {
  c.fillStyle = '#14171c'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#e8e2d0'; c.lineWidth = 4;
  c.beginPath(); c.arc(96, 96, 84, 0, TAU); c.stroke();
  for (let i = 0; i < 36; i++) {
    const a = i / 36 * TAU, big = i % 3 === 0;
    c.strokeStyle = big ? '#f2ead2' : 'rgba(232,226,208,0.55)';
    c.lineWidth = big ? 5 : 2;
    c.beginPath();
    c.moveTo(96 + Math.cos(a) * (big ? 62 : 70), 96 + Math.sin(a) * (big ? 62 : 70));
    c.lineTo(96 + Math.cos(a) * 80, 96 + Math.sin(a) * 80);
    c.stroke();
  }
  c.fillStyle = '#f2ead2'; c.font = '900 25px Arial'; c.textAlign = 'center';
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU - Math.PI / 2;
    c.fillText(String(i * 2), 96 + Math.cos(a) * 46, 96 + Math.sin(a) * 46 + 9);
  }
  c.fillStyle = '#b03a30';
  c.beginPath(); c.arc(96, 96, 80, -0.5, 0.25); c.lineTo(96, 96); c.closePath();
  c.globalAlpha = 0.35; c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#c8b98a'; c.font = '700 15px Arial'; c.fillText('R.A.F.', 96, 142);
});
const inTexHazard = canvasTex(256, 64, (c, w, h) => {
  c.fillStyle = '#d8a928'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#1c1e24';
  for (let x = -h; x < w + h; x += 56) {
    c.beginPath(); c.moveTo(x, h); c.lineTo(x + 28, h); c.lineTo(x + 28 + h, 0); c.lineTo(x + h, 0);
    c.closePath(); c.fill();
  }
  const r = rng(19);
  for (let i = 0; i < 180; i++) {
    c.fillStyle = `rgba(40,34,24,${0.1 + r() * 0.25})`;
    c.fillRect(r() * w, r() * h, 2 + r() * 9, 1 + r() * 3);
  }
}, 3, 1);
const inTexLeather = canvasTex(256, 256, (c, w, h) => {
  const r = rng(64);
  c.fillStyle = '#5d4128'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) {
    c.fillStyle = `rgba(${52 + r() * 70},${34 + r() * 46},${18 + r() * 28},${0.14 + r() * 0.2})`;
    c.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3);
  }
  c.strokeStyle = 'rgba(226,204,160,0.8)'; c.lineWidth = 2; c.setLineDash([8, 6]);
  c.strokeRect(16, 16, w - 32, h - 32); c.setLineDash([]);
}, 1, 1);
const inTexPaper = canvasTex(256, 256, (c, w, h) => {
  const r = rng(31);
  c.fillStyle = '#f0e7d0'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(110,130,170,0.4)'; c.lineWidth = 1;
  for (let y = 34; y < h; y += 24) { c.beginPath(); c.moveTo(18, y); c.lineTo(w - 18, y); c.stroke(); }
  c.strokeStyle = 'rgba(50,52,66,0.75)'; c.lineWidth = 2;
  for (let y = 30; y < h - 20; y += 24) {
    c.beginPath(); c.moveTo(24, y);
    for (let x = 24; x < 150 + r() * 80; x += 12) c.lineTo(x, y + (r() - 0.5) * 7);
    c.stroke();
  }
});
const inTexStencil = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#6f6a4e'; c.fillRect(0, 0, w, h);
  const r = rng(77);
  for (let i = 0; i < 700; i++) {
    c.fillStyle = `rgba(46,44,32,${0.08 + r() * 0.16})`;
    c.fillRect(r() * w, r() * h, 2 + r() * 16, 1 + r() * 3);
  }
  c.fillStyle = '#ece2c4'; c.textAlign = 'center';
  c.font = '900 54px Arial'; c.fillText('PARACHUTE', w / 2, 82);
  c.font = '900 34px Arial'; c.fillText('OBSERVER TYPE', w / 2, 136);
  c.font = '700 28px Arial'; c.fillText('No 48291   30-3-44', w / 2, 186);
  c.strokeStyle = '#ece2c4'; c.lineWidth = 5; c.strokeRect(18, 18, w - 36, h - 36);
  c.fillStyle = '#b03a30'; c.beginPath(); c.arc(w / 2, 222, 13, 0, TAU); c.fill();
});
const inMatShell = MAT(0xffffff, { map: inTexPaint, roughness: 0.86, metalness: 0.12, side: THREE.DoubleSide });
const inMatShellB = MAT(0xd8dcc8, { map: inTexPaint, roughness: 0.9, metalness: 0.1, side: THREE.DoubleSide });
const inMatShellC = MAT(0xb9bfa4, { map: inTexPaint, roughness: 0.92, metalness: 0.08, side: THREE.DoubleSide });
const inMatRib = MAT(0x4c5540, { roughness: 0.72, metalness: 0.34 });
const inMatRibDark = MAT(0x39412f, { roughness: 0.78, metalness: 0.3 });
const inMatStringer = MAT(0x646e52, { roughness: 0.68, metalness: 0.38 });
const inMatMetal = MAT(0xffffff, { map: inTexMetal, roughness: 0.52, metalness: 0.55 });
const inMatSteel = MAT(0x8b939e, { roughness: 0.38, metalness: 0.72 });
const inMatSteelDark = MAT(0x3d434c, { roughness: 0.46, metalness: 0.68 });
const inMatGun = MAT(0x24282e, { roughness: 0.42, metalness: 0.74 });
const inMatGunBlue = MAT(0x30363f, { roughness: 0.36, metalness: 0.78 });
const inMatBrass = MAT(0xb08a3e, { roughness: 0.34, metalness: 0.8 });
const inMatCopper = MAT(0x9a5f3a, { roughness: 0.4, metalness: 0.76 });
const inMatFloor = MAT(0xffffff, { map: inTexFloor, roughness: 0.94, metalness: 0.04 });
const inMatFloorB = MAT(0xcfc4ae, { map: inTexFloor, roughness: 0.96, metalness: 0.03 });
const inMatWood = MAT(0x7a5636, { roughness: 0.88, metalness: 0.02 });
const inMatWoodDark = MAT(0x4e3822, { roughness: 0.92, metalness: 0.02 });
const inMatCanvas = MAT(0xffffff, { map: inTexCanvas, roughness: 0.98, metalness: 0 });
const inMatCanvasDark = MAT(0x9a9276, { map: inTexCanvas, roughness: 0.98, metalness: 0 });
const inMatWebbing = MAT(0x5c5a42, { roughness: 0.96, metalness: 0 });
const inMatWebbingTan = MAT(0x8a7c58, { roughness: 0.96, metalness: 0 });
const inMatLeather = MAT(0xffffff, { map: inTexLeather, roughness: 0.82, metalness: 0.02 });
const inMatRubber = MAT(0x23262a, { roughness: 0.94, metalness: 0.02 });
const inMatMaskRubber = MAT(0x2e3830, { roughness: 0.9, metalness: 0.02 });
const inMatBlack = MAT(0x171a1f, { roughness: 0.8, metalness: 0.18 });
const inMatBakelite = MAT(0x2a211c, { roughness: 0.55, metalness: 0.08 });
const inMatRed = MAT(0xa8322a, { roughness: 0.5, metalness: 0.28 });
const inMatRedDark = MAT(0x7e2620, { roughness: 0.58, metalness: 0.24 });
const inMatOxyGreen = MAT(0x2f5d43, { roughness: 0.44, metalness: 0.42 });
const inMatOxyPipe = MAT(0x3e7a56, { roughness: 0.42, metalness: 0.5 });
const inMatYellow = MAT(0xd8a928, { roughness: 0.6, metalness: 0.2 });
const inMatCream = MAT(0xf0e7d0, { roughness: 0.9, metalness: 0 });
const inMatPaper = MAT(0xffffff, { map: inTexPaper, roughness: 0.94, metalness: 0, side: THREE.DoubleSide });
const inMatMap = MAT(0xffffff, { map: inTexMap, roughness: 0.92, metalness: 0 });
const inMatChart = MAT(0xffffff, { map: inTexChart, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
const inMatDial = MAT(0xffffff, { map: inTexDial, roughness: 0.5, metalness: 0.1 });
const inMatHazard = MAT(0xffffff, { map: inTexHazard, roughness: 0.8, metalness: 0.08 });
const inMatGlass = MAT(0x9fc4de, { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
const inMatGlassDark = MAT(0x1c2c48, { roughness: 0.16, metalness: 0.2, transparent: true, opacity: 0.72, side: THREE.DoubleSide, emissive: 0x0e1a34, emissiveIntensity: 0.7 });
const inMatChar = MAT(0x1a1512, { roughness: 1, metalness: 0 });
const inMatAsh = MAT(0x8a857c, { roughness: 1, metalness: 0 });
const inMatEmber = MAT(0xff5a18, { roughness: 0.7, metalness: 0, emissive: 0xff4400, emissiveIntensity: 2.4 });
const inMatCableBlack = MAT(0x1e2126, { roughness: 0.85, metalness: 0.05 });
const inMatCableRed = MAT(0x8e332c, { roughness: 0.85, metalness: 0.05 });
const inMatCableYellow = MAT(0xc9a437, { roughness: 0.85, metalness: 0.05 });
const inMatCableGrey = MAT(0x6d7278, { roughness: 0.7, metalness: 0.3 });
const inMatCableBlue = MAT(0x33506e, { roughness: 0.85, metalness: 0.05 });
const inLampMats = [];
const inFlames = [];
const inPackFlames = [];
const inNeedles = [];
const inRivetSets = [];
function inRivetSet(parent) {
  const s = { parent, list: [] };
  inRivetSets.push(s);
  return s;
}
const inRivets = inRivetSet(inRoot);
function inRiv(set, x, y, z, s = 1) { set.list.push([x, y, z, s]); }
function inRivRow(set, x0, y0, z0, x1, y1, z1, n, s = 1) {
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0 : i / (n - 1);
    inRiv(set, lerp(x0, x1, u), lerp(y0, y1, u), lerp(z0, z1, u), s);
  }
}
function inFinishRivets() {
  for (const set of inRivetSets) {
    if (!set.list.length) continue;
    const geo = new THREE.SphereGeometry(0.016, 8, 6);
    const inst = new THREE.InstancedMesh(geo, inMatSteel, set.list.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    set.list.forEach((p, i) => {
      v.set(p[0], p[1], p[2]);
      sc.set(p[3], p[3] * 0.62, p[3]);
      m4.compose(v, q, sc);
      inst.setMatrixAt(i, m4);
    });
    inst.castShadow = false;
    inst.receiveShadow = true;
    set.parent.add(inst);
  }
}
const inClipList = [];
function inClip(x, y, z, rx) { inClipList.push([x, y, z, rx]); }
function inFinishClips() {
  const geo = new THREE.BoxGeometry(0.09, 0.075, 0.075);
  const inst = new THREE.InstancedMesh(geo, inMatRibDark, inClipList.length);
  const m4 = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);
  inClipList.forEach((p, i) => {
    e.set(p[3], 0, 0); q.setFromEuler(e);
    v.set(p[0], p[1], p[2]);
    m4.compose(v, q, sc);
    inst.setMatrixAt(i, m4);
  });
  inst.castShadow = false;
  inst.receiveShadow = true;
  inRoot.add(inst);
}
function inSeg(parent, a, b, r, mat, segN = 8) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const d = vb.clone().sub(va);
  const len = Math.max(0.001, d.length());
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, segN), mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function inCable(parent, pts, r, mat, clampMat) {
  for (let i = 0; i < pts.length - 1; i++) inSeg(parent, pts[i], pts[i + 1], r, mat, 7);
  if (clampMat) {
    for (let i = 1; i < pts.length - 1; i += 2) {
      sph(parent, r * 1.55, pts[i][0], pts[i][1], pts[i][2], clampMat, { seg: 10 });
    }
  }
}
function inCoil(parent, cx, cy, cz, rad, turns, drop, r, mat) {
  let prev = null;
  const steps = turns * 10;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * turns * TAU;
    const p = [cx + Math.cos(a) * rad, cy - u * drop, cz + Math.sin(a) * rad * 0.55];
    if (prev) inSeg(parent, prev, p, r, mat, 6);
    prev = p;
  }
}
function inPlacard(text, x, y, z, scale = 0.16, bg = '#20242c', fg = '#f0e7d0') {
  box(inRoot, text.length * 0.052 * scale * 6.2, 0.62 * scale + 0.03, 0.018, x, y, z - 0.016, inMatSteelDark, { cast: false });
  const m = label(inRoot, text, x, y, z, scale, { bg, fg, border: '#8a7c58' });
  inRiv(inRivets, x - text.length * 0.16 * scale, y + 0.28 * scale, z + 0.004, 0.7);
  inRiv(inRivets, x + text.length * 0.16 * scale, y + 0.28 * scale, z + 0.004, 0.7);
  inRiv(inRivets, x - text.length * 0.16 * scale, y - 0.28 * scale, z + 0.004, 0.7);
  inRiv(inRivets, x + text.length * 0.16 * scale, y - 0.28 * scale, z + 0.004, 0.7);
  return m;
}
function inArrowPlacard(x, y, z, dir) {
  box(inRoot, 0.34, 0.15, 0.018, x, y, z - 0.014, inMatYellow, { cast: false });
  box(inRoot, 0.2, 0.045, 0.012, x - dir * 0.03, y, z, inMatBlack, { cast: false });
  cone(inRoot, 0.055, 0.13, 4, x + dir * 0.11, y, z, inMatBlack, { rz: dir > 0 ? -Math.PI / 2 : Math.PI / 2, cast: false });
}
function inDial(parent, x, y, z, r, faceRy, needleA, speed) {
  const g = grp(parent, x, y, z);
  g.rotation.y = faceRy;
  cyl(g, r * 1.12, r * 1.12, 0.045, 24, 0, 0, -0.012, inMatBakelite, { rx: Math.PI / 2 });
  const face = pln(g, r * 2, r * 2, 0, 0, 0.014, inMatDial, { cast: false });
  face.geometry = new THREE.CircleGeometry(r, 28);
  tor(g, r * 1.02, r * 0.1, 0, 0, 0.02, inMatBrass, {});
  const needle = box(g, 0.012, r * 0.82, 0.008, 0, r * 0.3, 0.028, inMatCream, { cast: false });
  const pivot = grp(g, 0, 0, 0.028);
  needle.position.set(0, r * 0.3, 0);
  pivot.add(needle);
  pivot.rotation.z = needleA;
  sph(g, r * 0.16, 0, 0, 0.034, inMatRed, { seg: 12 });
  cyl(g, r * 0.2, r * 0.2, 0.05, 12, r * 0.72, -r * 0.95, 0.03, inMatBakelite, { rx: Math.PI / 2 });
  inNeedles.push({ pivot, base: needleA, speed, ph: inRng() * TAU });
  return g;
}
function inKnob(parent, x, y, z, r, mat, rx = Math.PI / 2) {
  cyl(parent, r, r * 1.18, r * 1.1, 14, x, y, z, mat || inMatBakelite, { rx });
  box(parent, r * 0.28, r * 1.3, 0.012, x, y + r * 0.35, z + r * 0.62, inMatCream, { cast: false });
}
function inSwitch(parent, x, y, z, tilt) {
  cyl(parent, 0.02, 0.024, 0.03, 10, x, y, z, inMatBrass, { rx: Math.PI / 2 });
  inSeg(parent, [x, y, z + 0.01], [x, y + tilt * 0.055, z + 0.075], 0.009, inMatSteel, 8);
  sph(parent, 0.017, x, y + tilt * 0.055, z + 0.078, inMatBakelite, { seg: 10 });
}
function inStrap(parent, x, y, z, w, len, rz, mat) {
  box(parent, w, len, 0.016, x, y, z, mat || inMatWebbing, { rz });
  box(parent, w * 1.15, 0.05, 0.03, x - Math.sin(rz) * len * 0.32, y + Math.cos(rz) * len * 0.32, z + 0.012, inMatSteel, { rz });
  box(parent, w * 0.7, 0.018, 0.034, x - Math.sin(rz) * len * 0.32, y + Math.cos(rz) * len * 0.32, z + 0.014, inMatSteelDark, { rz });
}
function inHandleBar(parent, x, y, z, len, mat) {
  cyl(parent, 0.02, 0.02, 0.09, 10, x - len / 2, y, z + 0.035, mat || inMatSteel, { rx: Math.PI / 2 });
  cyl(parent, 0.02, 0.02, 0.09, 10, x + len / 2, y, z + 0.035, mat || inMatSteel, { rx: Math.PI / 2 });
  cyl(parent, 0.021, 0.021, len, 10, x, y, z + 0.08, mat || inMatSteel, { rz: Math.PI / 2 });
  sph(parent, 0.032, x - len / 2, y, z + 0.005, inMatSteelDark, { seg: 10 });
  sph(parent, 0.032, x + len / 2, y, z + 0.005, inMatSteelDark, { seg: 10 });
}
function inRadiusAt(x) {
  if (x < 56) return lerp(0.84, 1.04, seg(x, 54, 56));
  if (x < 58) return lerp(1.04, 1.13, seg(x, 56, 58));
  if (x < 66) return 1.13;
  return lerp(1.13, 1.02, seg(x, 66, 68.2));
}
function inCenterY(x) {
  if (x < 56) return lerp(0.98, 1.05, seg(x, 54, 56));
  if (x > 66) return lerp(1.05, 1.1, seg(x, 66, 68.2));
  return 1.05;
}
function inShellPoint(x, aDeg, rOff = 0) {
  const a = aDeg * Math.PI / 180;
  const R = inRadiusAt(x) + rOff;
  return [x, inCenterY(x) + Math.sin(a) * R, Math.cos(a) * R];
}
const inShellMats = [inMatShell, inMatShellB, inMatShellC, inMatShellB];
for (let xi = 0; xi < 14; xi++) {
  const x0 = 54 + xi;
  const xm = x0 + 0.5;
  const R = inRadiusAt(xm);
  for (let ai = 0; ai < 17; ai++) {
    const aDeg = 63 + ai * 14.75;
    const a = aDeg * Math.PI / 180;
    const chord = R * 0.2575 * 1.04;
    const p = inShellPoint(xm, aDeg, 0);
    box(inRoot, 1.03, 0.035, chord, p[0], p[1], p[2], inShellMats[(xi + ai) % 4], { rx: Math.PI / 2 - a, cast: false });
  }
  for (let ai = 0; ai < 3; ai++) {
    const aDeg = -57 + ai * 13;
    const a = aDeg * Math.PI / 180;
    const chord = R * 0.227 * 1.04;
    const p = inShellPoint(xm, aDeg, 0);
    box(inRoot, 1.03, 0.035, chord, p[0], p[1], p[2], inShellMats[(xi + ai + 1) % 4], { rx: Math.PI / 2 - a, cast: false });
  }
  const topP = inShellPoint(xm, 90, 0.012);
  box(inRoot, 1.02, 0.02, 0.16, xm, topP[1], topP[2], inMatRibDark, { cast: false });
  if (xi % 2 === 0) {
    const sideP = inShellPoint(xm, 168, 0.01);
    box(inRoot, 0.9, 0.3, 0.02, xm, sideP[1], sideP[2] - 0.01, inMatRibDark, { rx: Math.PI / 2 - 168 * Math.PI / 180, cast: false });
  }
}
for (const edgeA of [61.5, -30.5]) {
  for (let xi = 0; xi < 28; xi++) {
    const x0 = 54 + xi * 0.5;
    const p0 = inShellPoint(x0, edgeA, 0.015);
    const p1 = inShellPoint(x0 + 0.52, edgeA, 0.015);
    inSeg(inRoot, p0, p1, 0.032, edgeA > 0 ? inMatRib : inMatSteelDark, 8);
    if (xi % 2 === 0) inRiv(inRivets, p0[0], p0[1], p0[2] + 0.03, 0.9);
  }
}
for (let xi = 0; xi < 14; xi++) {
  const xm = 54.5 + xi;
  const p = inShellPoint(xm, -31, -0.05);
  box(inRoot, 0.96, 0.07, 0.05, xm, p[1] + 0.03, p[2], inMatWoodDark, { cast: false });
}
const inRibXs = [];
for (let i = 0; i < 18; i++) inRibXs.push(54.4 + i * 0.8);
for (const rxPos of inRibXs) {
  const R = inRadiusAt(rxPos);
  for (let ai = 0; ai < 13; ai++) {
    const aDeg = 66 + ai * 19.25;
    const a = aDeg * Math.PI / 180;
    const p = inShellPoint(rxPos, aDeg, -0.055);
    box(inRoot, 0.075, 0.1, R * 0.336 * 1.02, p[0], p[1], p[2], ai % 2 ? inMatRib : inMatRibDark, { rx: Math.PI / 2 - a, cast: false });
    if (ai % 2 === 0) inRiv(inRivets, p[0] + 0.045, p[1], p[2] + (p[2] < -0.4 ? 0.055 : 0.01), 0.8);
  }
  for (let ai = 0; ai < 2; ai++) {
    const aDeg = -52 + ai * 16;
    const a = aDeg * Math.PI / 180;
    const p = inShellPoint(rxPos, aDeg, -0.055);
    box(inRoot, 0.075, 0.1, R * 0.28, p[0], p[1], p[2], inMatRib, { rx: Math.PI / 2 - a, cast: false });
  }
  const footB = inShellPoint(rxPos, 238, -0.08);
  box(inRoot, 0.09, Math.max(0.1, footB[1]), 0.09, rxPos, footB[1] / 2, footB[2], inMatRibDark, { cast: false });
  const footF = inShellPoint(rxPos, -44, -0.08);
  box(inRoot, 0.09, Math.max(0.1, footF[1]), 0.09, rxPos, footF[1] / 2, footF[2], inMatRibDark, { cast: false });
  box(inRoot, 0.1, 0.14, 1.86, rxPos, -0.1, 0, inMatRibDark, { cast: false });
  inRiv(inRivets, rxPos, 0.06, -0.88, 1);
  inRiv(inRivets, rxPos, 0.06, 0.88, 1);
}
const inStringerAngles = [74, 88, 102, 116, 130, 144, 158, 172, 186, 200, 214, 228, 242, 256, 270, 284];
for (const aDeg of inStringerAngles) {
  const a = aDeg * Math.PI / 180;
  for (let xi = 0; xi < 7; xi++) {
    const xm = 55 + xi * 2;
    const p = inShellPoint(xm, aDeg, -0.075);
    box(inRoot, 2.04, 0.055, 0.042, p[0], p[1], p[2], inMatStringer, { rx: Math.PI / 2 - a, cast: false });
  }
  for (const rxPos of inRibXs) {
    const p = inShellPoint(rxPos, aDeg, -0.085);
    inClip(p[0], p[1], p[2], Math.PI / 2 - a);
  }
}
for (const aDeg of [-50, -38]) {
  const a = aDeg * Math.PI / 180;
  for (let xi = 0; xi < 7; xi++) {
    const xm = 55 + xi * 2;
    const p = inShellPoint(xm, aDeg, -0.075);
    box(inRoot, 2.04, 0.055, 0.042, p[0], p[1], p[2], inMatStringer, { rx: Math.PI / 2 - a, cast: false });
  }
}
function inBulkhead(x, doorW, doorH, mat) {
  const R = inRadiusAt(x);
  for (let ai = 0; ai < 13; ai++) {
    const aDeg = 66 + ai * 19.25;
    const a = aDeg * Math.PI / 180;
    const p = inShellPoint(x, aDeg, -0.1);
    box(inRoot, 0.09, 0.16, R * 0.336, p[0], p[1], p[2], mat, { rx: Math.PI / 2 - a, cast: false });
  }
  box(inRoot, 0.07, doorH, 0.09, x, doorH / 2, -doorW / 2, mat, {});
  box(inRoot, 0.07, doorH, 0.09, x, doorH / 2, doorW / 2, mat, {});
  box(inRoot, 0.07, 0.1, doorW + 0.18, x, doorH + 0.05, 0, mat, {});
  box(inRoot, 0.05, doorH, 0.42, x, doorH / 2, -doorW / 2 - 0.26, inMatShellC, { cast: false });
  box(inRoot, 0.05, 0.5, doorW, x, doorH + 0.35, 0, inMatShellC, { cast: false });
  for (let i = 0; i < 5; i++) {
    const hole = pln(inRoot, 0.17, 0.17, x + 0.055, 0.35 + i * 0.34, -doorW / 2 - 0.26, inMatBlack, { ry: Math.PI / 2, cast: false });
    hole.geometry = new THREE.CircleGeometry(0.085, 20);
    tor(inRoot, 0.09, 0.014, x + 0.055, 0.35 + i * 0.34, -doorW / 2 - 0.26, inMatRibDark, { ry: Math.PI / 2 });
  }
  inRivRow(inRivets, x + 0.05, 0.12, -doorW / 2, x + 0.05, doorH - 0.1, -doorW / 2, 7, 0.85);
  inRivRow(inRivets, x + 0.05, 0.12, doorW / 2, x + 0.05, doorH - 0.1, doorW / 2, 7, 0.85);
}
inBulkhead(56.9, 0.78, 1.62, inMatRib);
inBulkhead(64.7, 0.86, 1.7, inMatRibDark);
inBulkhead(54.25, 0.7, 1.5, inMatRibDark);
for (const wx of [57.6, 59.9, 61.9, 63.8, 66.1]) {
  const wy = 1.52;
  const wz = -Math.sqrt(Math.max(0.05, inRadiusAt(wx) ** 2 - (wy - inCenterY(wx)) ** 2)) + 0.045;
  box(inRoot, 0.46, 0.34, 0.045, wx, wy, wz, inMatRibDark, { rx: 0.42 });
  pln(inRoot, 0.38, 0.27, wx, wy + 0.012, wz + 0.028, inMatGlassDark, { rx: 0.42, cast: false });
  box(inRoot, 0.04, 0.3, 0.02, wx, wy + 0.012, wz + 0.04, inMatSteelDark, { rx: 0.42, cast: false });
  box(inRoot, 0.42, 0.035, 0.02, wx, wy + 0.012, wz + 0.04, inMatSteelDark, { rx: 0.42, cast: false });
  inRivRow(inRivets, wx - 0.2, wy + 0.15, wz + 0.035, wx + 0.2, wy + 0.15, wz + 0.035, 5, 0.7);
  inRivRow(inRivets, wx - 0.2, wy - 0.15, wz + 0.06, wx + 0.2, wy - 0.15, wz + 0.06, 5, 0.7);
  box(inRoot, 0.5, 0.04, 0.1, wx, wy - 0.22, wz + 0.07, inMatWoodDark, {});
}
{
  const domeX = 65.4;
  tor(inRoot, 0.3, 0.04, domeX, 2.13, -0.08, inMatRibDark, { rx: Math.PI / 2 });
  const dome = sph(inRoot, 0.3, domeX, 2.1, -0.08, inMatGlass, { sy: 0.55, seg: 24, cast: false });
  dome.material = inMatGlass;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    inRiv(inRivets, domeX + Math.cos(a) * 0.3, 2.16, -0.08 + Math.sin(a) * 0.3, 0.8);
    inSeg(inRoot, [domeX + Math.cos(a) * 0.3, 2.13, -0.08 + Math.sin(a) * 0.3], [domeX, 2.28, -0.08], 0.012, inMatSteelDark, 6);
  }
  sph(inRoot, 0.045, domeX, 2.29, -0.08, inMatBrass, { seg: 12 });
}
const inGripList = [];
function inFloorSection(x0, x1, z0, z1) {
  const rows = Math.max(1, Math.round((z1 - z0) / 0.205));
  for (let r = 0; r < rows; r++) {
    const z = z0 + (r + 0.5) * (z1 - z0) / rows;
    let x = x0 + (r % 3) * 0.37;
    let segI = r;
    while (x < x1 - 0.05) {
      const len = Math.min(1.55 + (segI % 3) * 0.42, x1 - x);
      box(inRoot, len - 0.018, 0.055, (z1 - z0) / rows - 0.014, x + len / 2, -0.028, z,
        segI % 2 ? inMatFloor : inMatFloorB, { cast: false });
      if (Math.abs(z) < 0.34) {
        for (let gx = x + 0.22; gx < x + len - 0.1; gx += 0.34) inGripList.push([gx, 0.006, z]);
      }
      x += len;
      segI++;
    }
  }
}
inFloorSection(54.15, 58.58, -0.94, 0.94);
inFloorSection(58.58, 59.42, -0.94, -0.37);
inFloorSection(58.58, 59.42, 0.37, 0.94);
inFloorSection(59.42, 68.15, -0.94, 0.94);
box(inRoot, 14.1, 0.09, 0.1, 61.15, -0.075, -0.96, inMatRibDark, { cast: false });
box(inRoot, 14.1, 0.09, 0.1, 61.15, -0.075, 0.96, inMatRibDark, { cast: false });
box(inRoot, 14.1, 0.16, 0.14, 61.15, -0.2, 0, inMatSteelDark, { cast: false });
box(inRoot, 14.1, 0.07, 0.09, 61.15, -0.16, -0.55, inMatRibDark, { cast: false });
box(inRoot, 14.1, 0.07, 0.09, 61.15, -0.16, 0.55, inMatRibDark, { cast: false });
for (let i = 0; i < inGripList.length; i++) {
  const p = inGripList[i];
  box(inRoot, 0.055, 0.014, 0.17, p[0], p[1], p[2], inMatRubber, { cast: false });
}
for (let i = 0; i < 26; i++) {
  const x = 54.7 + i * 0.52;
  inRiv(inRivets, x, 0.012, -0.86, 0.9);
  inRiv(inRivets, x, 0.012, 0.86, 0.9);
  if (i % 2 === 0) box(inRoot, 0.3, 0.02, 0.05, x, 0.008, -0.62, inMatSteelDark, { cast: false });
  if (i % 2 === 1) box(inRoot, 0.3, 0.02, 0.05, x, 0.008, 0.62, inMatSteelDark, { cast: false });
}
{
  const hx = 60.72;
  box(inRoot, 0.86, 0.3, 1.5, hx, 0.15, 0, inMatRib, {});
  cyl(inRoot, 0.24, 0.24, 1.5, 18, hx, 0.3, 0, inMatRibDark, { rx: Math.PI / 2 });
  box(inRoot, 0.9, 0.05, 1.54, hx, 0.045, 0, inMatHazard, { cast: false });
  box(inRoot, 0.34, 0.16, 0.72, hx - 0.62, 0.08, 0, inMatWoodDark, {});
  box(inRoot, 0.34, 0.16, 0.72, hx + 0.62, 0.08, 0, inMatWoodDark, {});
  box(inRoot, 0.36, 0.03, 0.74, hx - 0.62, 0.175, 0, inMatHazard, { cast: false });
  box(inRoot, 0.36, 0.03, 0.74, hx + 0.62, 0.175, 0, inMatHazard, { cast: false });
  for (let i = 0; i < 7; i++) {
    const z = -0.66 + i * 0.22;
    box(inRoot, 0.5, 0.025, 0.09, hx, 0.5 - Math.abs(z) * 0.03, z, inMatRubber, { cast: false });
    inRiv(inRivets, hx - 0.4, 0.3, z, 0.9);
    inRiv(inRivets, hx + 0.4, 0.3, z, 0.9);
  }
  inHandleBar(inRoot, hx, 0.34, -0.78, 0.5, inMatSteel);
  inPlacard('STEP OVER', hx, 0.2, 0.78, 0.15, '#d8a928', '#1c1e24');
  box(inRoot, 0.6, 0.34, 0.06, hx, 0.17, -0.8, inMatShellC, { cast: false });
  for (let i = 0; i < 4; i++) {
    const hole = pln(inRoot, 0.11, 0.11, hx - 0.21 + i * 0.14, 0.17, -0.765, inMatBlack, { cast: false });
    hole.geometry = new THREE.CircleGeometry(0.055, 16);
  }
}
const inHatchHole = grp(inRoot, 59, 0, 0, 'hatchHole');
box(inHatchHole, 0.92, 0.07, 0.08, 0, 0.015, -0.4, inMatSteelDark, {});
box(inHatchHole, 0.92, 0.07, 0.08, 0, 0.015, 0.4, inMatSteelDark, {});
box(inHatchHole, 0.08, 0.07, 0.72, -0.44, 0.015, 0, inMatSteelDark, {});
box(inHatchHole, 0.08, 0.07, 0.72, 0.44, 0.015, 0, inMatSteelDark, {});
box(inHatchHole, 0.98, 0.025, 0.86, 0, -0.035, 0, inMatHazard, { cast: false });
box(inHatchHole, 0.8, 0.5, 0.66, 0, -0.32, 0, BASIC(0x05070f), { cast: false, recv: false });
for (let i = 0; i < 6; i++) {
  inRiv(inRivets, 58.62 + i * 0.152, 0.055, -0.4, 0.95);
  inRiv(inRivets, 58.62 + i * 0.152, 0.055, 0.4, 0.95);
}
cyl(inHatchHole, 0.035, 0.035, 0.78, 12, -0.44, 0.045, 0, inMatSteel, { rx: Math.PI / 2 });
for (const hz of [-0.28, 0, 0.28]) {
  cyl(inHatchHole, 0.055, 0.055, 0.16, 12, -0.44, 0.045, hz, inMatSteelDark, { rx: Math.PI / 2 });
  box(inHatchHole, 0.14, 0.03, 0.13, -0.37, 0.03, hz, inMatSteelDark, {});
}
const inHatchDoor = grp(inRoot, 58.56, 0.045, 0, 'hatchDoor');
box(inHatchDoor, 0.84, 0.05, 0.72, 0.44, 0, 0, inMatMetal, {});
box(inHatchDoor, 0.76, 0.025, 0.64, 0.44, 0.038, 0, inMatFloor, { cast: false });
box(inHatchDoor, 0.84, 0.035, 0.08, 0.44, -0.04, -0.3, inMatRibDark, {});
box(inHatchDoor, 0.84, 0.035, 0.08, 0.44, -0.04, 0.3, inMatRibDark, {});
box(inHatchDoor, 0.08, 0.035, 0.64, 0.12, -0.04, 0, inMatRibDark, {});
box(inHatchDoor, 0.08, 0.035, 0.64, 0.76, -0.04, 0, inMatRibDark, {});
for (let i = 0; i < 5; i++) {
  box(inHatchDoor, 0.06, 0.018, 0.56, 0.16 + i * 0.15, 0.058, 0, inMatRubber, { cast: false });
}
tor(inHatchDoor, 0.14, 0.022, 0.68, 0.1, 0, inMatRed, { rx: Math.PI / 2 });
cyl(inHatchDoor, 0.035, 0.045, 0.09, 12, 0.68, 0.055, 0, inMatSteelDark, {});
for (let i = 0; i < 3; i++) {
  const a = i / 3 * TAU + 0.4;
  inSeg(inHatchDoor, [0.68, 0.1, 0], [0.68 + Math.cos(a) * 0.13, 0.1, Math.sin(a) * 0.13], 0.014, inMatRedDark, 8);
  sph(inHatchDoor, 0.028, 0.68 + Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14, inMatRed, { seg: 10 });
}
box(inHatchDoor, 0.2, 0.03, 0.12, 0.3, 0.062, 0.2, inMatYellow, { cast: false });
label(inHatchDoor, 'ESCAPE', 0.3, 0.085, 0.2, 0.13, { bg: '#d8a928', fg: '#1c1e24', border: '#1c1e24' })
  .rotation.x = -Math.PI / 2;
box(inHatchDoor, 0.16, 0.05, 0.1, 0.82, -0.02, -0.22, inMatSteelDark, {});
box(inHatchDoor, 0.16, 0.05, 0.1, 0.82, -0.02, 0.22, inMatSteelDark, {});
const inCloudTex = canvasTex(512, 256, (c, w, h) => {
  const r = rng(606);
  c.fillStyle = '#16224a'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const x = r() * w, y = r() * h, rad = 24 + r() * 80;
    const g = c.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, `rgba(190,205,235,${0.16 + r() * 0.3})`);
    g.addColorStop(1, 'rgba(190,205,235,0)');
    c.fillStyle = g;
    c.beginPath(); c.ellipse(x, y, rad * 1.7, rad * 0.55, 0, 0, TAU); c.fill();
  }
  c.fillStyle = 'rgba(240,246,255,0.9)';
  for (let i = 0; i < 120; i++) c.fillRect(r() * w, r() * h, 1.6, 1.6);
}, 2, 1);
const inCloudBelow = pln(inRoot, 9, 5, 59, -5.6, 0,
  new THREE.MeshBasicMaterial({ map: inCloudTex, transparent: true, opacity: 0.96 }),
  { rx: -Math.PI / 2, cast: false, recv: false });
inCloudBelow.renderOrder = 1;
const inHatchGlow = pln(inRoot, 0.82, 0.7, 59, -0.06, 0,
  new THREE.MeshBasicMaterial({ color: 0x8fb4e8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  { rx: -Math.PI / 2, cast: false, recv: false });
inHatchGlow.renderOrder = 9;
const inWind = pointsSys(inRoot, 130, { size: 0.05, color: 0xdceaff, opacity: 0, blending: THREE.AdditiveBlending });
const inWindSeed = [];
for (let i = 0; i < 130; i++) inWindSeed.push([inRng(), inRng(), inRng(), 0.6 + inRng()]);
function inWallZ(x, y, off = 0.06) {
  const R = inRadiusAt(x) - off;
  const dy = y - inCenterY(x);
  return -Math.sqrt(Math.max(0.04, R * R - dy * dy));
}
function inLongRun(y, r, mat, sag, zOff = 0.1, x0 = 54.6, x1 = 67.9) {
  const pts = [];
  for (let x = x0; x <= x1 + 0.01; x += 0.8) {
    const dip = (Math.round((x - x0) / 0.8) % 2) ? -sag : 0;
    pts.push([x, y + dip, inWallZ(x, y, zOff)]);
  }
  inCable(inRoot, pts, r, mat, inMatSteelDark);
  return pts;
}
inLongRun(1.86, 0.034, inMatOxyPipe, 0.004, 0.13);
inLongRun(1.78, 0.026, inMatCopper, 0.006, 0.11);
inLongRun(1.7, 0.03, inMatCableBlack, 0.035, 0.1);
inLongRun(1.62, 0.024, inMatCableRed, 0.04, 0.09);
inLongRun(1.55, 0.022, inMatCableYellow, 0.045, 0.1);
inLongRun(0.34, 0.032, inMatSteel, 0.003, 0.12);
inLongRun(0.26, 0.026, inMatCableBlue, 0.03, 0.1);
inLongRun(0.18, 0.024, inMatCableBlack, 0.035, 0.09);
for (let i = 0; i < 9; i++) {
  const x = 55.4 + i * 1.5;
  tor(inRoot, 0.045, 0.014, x, 1.86, inWallZ(x, 1.86, 0.13), inMatBrass, { ry: Math.PI / 2 });
  tor(inRoot, 0.042, 0.013, x + 0.7, 0.34, inWallZ(x + 0.7, 0.34, 0.12), inMatSteelDark, { ry: Math.PI / 2 });
  box(inRoot, 0.07, 0.16, 0.05, x, 1.68, inWallZ(x, 1.68, 0.07), inMatRibDark, { cast: false });
  box(inRoot, 0.07, 0.14, 0.05, x + 0.4, 0.26, inWallZ(x + 0.4, 0.26, 0.07), inMatRibDark, { cast: false });
}
for (const dropX of [56.2, 58.4, 60.1, 62.5, 64.2, 66.3, 67.6]) {
  const z = inWallZ(dropX, 1.2, 0.1);
  inCable(inRoot, [
    [dropX, 1.7, inWallZ(dropX, 1.7, 0.1)],
    [dropX + 0.05, 1.42, z + 0.02],
    [dropX - 0.03, 1.16, z + 0.04],
    [dropX + 0.04, 0.92, inWallZ(dropX, 0.92, 0.1)],
  ], 0.02, inMatCableBlack, inMatSteelDark);
  inCable(inRoot, [
    [dropX + 0.14, 1.86, inWallZ(dropX, 1.86, 0.13)],
    [dropX + 0.17, 1.5, inWallZ(dropX, 1.5, 0.12)],
    [dropX + 0.13, 1.22, inWallZ(dropX, 1.22, 0.11)],
  ], 0.018, inMatOxyPipe, null);
  cyl(inRoot, 0.032, 0.032, 0.09, 10, dropX + 0.13, 1.18, inWallZ(dropX, 1.18, 0.1), inMatBrass, {});
}
function inJunction(x, y, w, h, text, mat) {
  const z = inWallZ(x, y, 0.14);
  const g = grp(inRoot, x, y, z);
  box(g, w, h, 0.13, 0, 0, 0, mat || inMatSteelDark, { ink: true });
  box(g, w * 0.88, h * 0.84, 0.025, 0, 0, 0.075, inMatMetal, { cast: false });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    cyl(g, 0.018, 0.018, 0.03, 8, sx * w * 0.4, sy * h * 0.36, 0.095, inMatSteel, { rx: Math.PI / 2 });
    box(g, 0.024, 0.005, 0.006, sx * w * 0.4, sy * h * 0.36, 0.112, inMatBlack, { rz: sx * sy * 0.7, cast: false });
  }
  for (let i = 0; i < 3; i++) {
    cyl(g, 0.026, 0.032, 0.07, 10, -w * 0.28 + i * w * 0.28, -h / 2 - 0.03, 0.01, inMatBakelite, {});
    inCable(g, [[-w * 0.28 + i * w * 0.28, -h / 2 - 0.06, 0.01],
      [-w * 0.3 + i * w * 0.3, -h / 2 - 0.24, -0.03]], 0.014, i === 1 ? inMatCableRed : inMatCableBlack, null);
  }
  cyl(g, 0.03, 0.036, 0.08, 10, w * 0.3, h / 2 + 0.035, 0.01, inMatBrass, {});
  label(g, text, 0, h * 0.18, 0.095, 0.11, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  sph(g, 0.02, -w * 0.32, -h * 0.22, 0.095, inMatRed, { seg: 10 });
  sph(g, 0.02, w * 0.32, -h * 0.22, 0.095, MAT(0x3fae5a, { emissive: 0x1d7a38, emissiveIntensity: 1.2 }), { seg: 10 });
  return g;
}
inJunction(57.1, 1.28, 0.44, 0.56, 'ELECTRICS');
inJunction(59.4, 1.34, 0.38, 0.48, 'INTERCOM');
inJunction(61.6, 1.3, 0.48, 0.6, 'BOMB GEAR');
inJunction(64.1, 1.36, 0.4, 0.5, 'OXYGEN');
inJunction(66.8, 1.42, 0.46, 0.58, 'RADIO');
inJunction(55.9, 0.72, 0.34, 0.42, 'TURRET');
const inPlacards = [
  ['OXYGEN', 57.9, 1.98, 0.17, '#2f5d43', '#ffffff'],
  ['NO SMOKING', 58.9, 1.9, 0.15, '#7e2620', '#ffffff'],
  ['ESCAPE HATCH', 59.0, 1.86, 0.15, '#d8a928', '#1c1e24'],
  ['PARACHUTES', 62.5, 1.94, 0.17, '#20242c', '#f0e7d0'],
  ['FIRE EXTINGUISHER', 58.35, 1.02, 0.12, '#7e2620', '#ffffff'],
  ['FIRST AID', 59.85, 1.52, 0.15, '#f0e7d0', '#a8322a'],
  ['TAIL TURRET', 55.6, 1.94, 0.15, '#20242c', '#f0e7d0'],
  ['AMMUNITION', 56.3, 0.42, 0.14, '#4c5537', '#f0e7d0'],
  ['DINGHY RELEASE', 63.9, 1.88, 0.13, '#20242c', '#f0e7d0'],
  ['NAVIGATOR', 66.0, 1.96, 0.15, '#20242c', '#f0e7d0'],
  ['WIRELESS', 66.85, 1.96, 0.15, '#20242c', '#f0e7d0'],
  ['PILOT', 67.45, 2.0, 0.14, '#20242c', '#f0e7d0'],
  ['MIND YOUR HEAD', 60.72, 1.92, 0.13, '#d8a928', '#1c1e24'],
  ['KEEP CLEAR', 61.6, 0.52, 0.14, '#d8a928', '#1c1e24'],
  ['HYDRAULICS', 65.6, 0.55, 0.13, '#33506e', '#ffffff'],
  ['FUEL COCKS', 67.0, 0.62, 0.13, '#7e2620', '#ffffff'],
  ['FLARE PISTOL', 64.9, 1.78, 0.12, '#20242c', '#f0e7d0'],
  ['AXE', 58.15, 1.58, 0.14, '#7e2620', '#ffffff'],
  ['OXYGEN MASKS', 56.15, 1.86, 0.13, '#2f5d43', '#ffffff'],
  ['BOMB BAY', 60.72, 0.72, 0.14, '#20242c', '#f0e7d0'],
];
for (const p of inPlacards) inPlacard(p[0], p[1], p[2], inWallZ(p[1], p[2], 0.07) + 0.03, p[3], p[4], p[5]);
inArrowPlacard(58.2, 0.68, inWallZ(58.2, 0.68, 0.07) + 0.03, 1);
inArrowPlacard(59.85, 0.68, inWallZ(59.85, 0.68, 0.07) + 0.03, -1);
inArrowPlacard(62.0, 0.68, inWallZ(62.0, 0.68, 0.07) + 0.03, 1);
inArrowPlacard(63.2, 0.68, inWallZ(63.2, 0.68, 0.07) + 0.03, -1);
inArrowPlacard(65.2, 1.7, inWallZ(65.2, 1.7, 0.07) + 0.03, 1);
function inOxyBottle(x, z, hgt, withHose) {
  const g = grp(inRoot, x, 0, z);
  cyl(g, 0.105, 0.11, hgt, 18, 0, hgt / 2 + 0.04, 0, inMatOxyGreen, { ink: true });
  sph(g, 0.105, 0, hgt + 0.04, 0, inMatOxyGreen, { sy: 0.62, seg: 18 });
  cyl(g, 0.045, 0.07, 0.1, 12, 0, hgt + 0.13, 0, inMatBrass, {});
  tor(g, 0.07, 0.016, 0, hgt + 0.22, 0, inMatRedDark, { rx: Math.PI / 2 });
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU;
    inSeg(g, [0, hgt + 0.22, 0], [Math.cos(a) * 0.07, hgt + 0.22, Math.sin(a) * 0.07], 0.011, inMatRedDark, 6);
  }
  cyl(g, 0.028, 0.028, 0.12, 10, 0.09, hgt + 0.1, 0.03, inMatBrass, { rz: 0.7 });
  inDial(g, 0.14, hgt + 0.02, 0.09, 0.052, 0, -0.8 + x * 0.1, 2.2);
  box(g, 0.16, 0.2, 0.02, 0, hgt * 0.58, 0.108, inMatCream, { cast: false });
  label(g, 'O2', 0, hgt * 0.58, 0.122, 0.13, { bg: '#2f5d43', fg: '#ffffff', border: '#f0e7d0' });
  tor(g, 0.115, 0.02, 0, hgt * 0.8, 0, inMatWebbing, { rx: Math.PI / 2 });
  tor(g, 0.115, 0.02, 0, hgt * 0.24, 0, inMatWebbing, { rx: Math.PI / 2 });
  box(g, 0.07, 0.09, 0.035, 0, hgt * 0.8, 0.12, inMatSteel, {});
  cyl(g, 0.12, 0.13, 0.06, 18, 0, 0.03, 0, inMatSteelDark, {});
  if (withHose) {
    inCoil(g, 0.17, hgt + 0.05, 0.1, 0.09, 3, 0.34, 0.016, inMatRubber);
    inCable(g, [[0.05, hgt + 0.12, 0.04], [0.15, hgt + 0.08, 0.1], [0.2, hgt - 0.02, 0.12]], 0.016, inMatRubber, null);
  }
  return g;
}
box(inRoot, 1.5, 0.07, 0.34, 57.85, 0.035, -0.78, inMatWoodDark, {});
box(inRoot, 1.5, 0.06, 0.05, 57.85, 0.78, -0.9, inMatRibDark, {});
inOxyBottle(57.3, -0.78, 0.82, true);
inOxyBottle(57.62, -0.8, 0.9, false);
inOxyBottle(57.94, -0.78, 0.82, true);
inOxyBottle(58.26, -0.8, 0.9, false);
inOxyBottle(58.54, -0.76, 0.76, false);
inOxyBottle(65.15, -0.8, 0.86, true);
inOxyBottle(67.95, -0.72, 0.8, false);
{
  const g = grp(inRoot, 58.35, 0, 0.72);
  box(g, 0.3, 0.06, 0.3, 0, 0.03, 0, inMatSteelDark, {});
  cyl(g, 0.105, 0.115, 0.52, 18, 0, 0.32, 0, inMatRed, { ink: true });
  sph(g, 0.105, 0, 0.58, 0, inMatRed, { sy: 0.55, seg: 18 });
  cyl(g, 0.035, 0.05, 0.09, 12, 0, 0.66, 0, inMatBrass, {});
  box(g, 0.2, 0.03, 0.045, 0, 0.73, 0, inMatSteelDark, { rz: 0.12 });
  box(g, 0.17, 0.025, 0.04, 0.01, 0.695, 0, inMatSteel, { rz: -0.06 });
  tor(g, 0.045, 0.01, 0.13, 0.68, 0, inMatSteel, {});
  inDial(g, -0.1, 0.6, 0.09, 0.048, 0.5, 1.9, 0.4);
  box(g, 0.15, 0.22, 0.018, 0, 0.36, 0.112, inMatCream, { cast: false });
  label(g, 'FIRE', 0, 0.42, 0.125, 0.13, { bg: '#a8322a', fg: '#ffffff', border: '#f0e7d0' });
  label(g, 'FOAM', 0, 0.28, 0.125, 0.1, { bg: '#f0e7d0', fg: '#7e2620', border: '#7e2620' });
  inCable(g, [[0.04, 0.66, 0.03], [0.17, 0.58, 0.1], [0.19, 0.4, 0.13], [0.16, 0.24, 0.12]], 0.02, inMatRubber, null);
  cone(g, 0.045, 0.14, 12, 0.15, 0.16, 0.12, inMatBrass, { rx: 0.5, rz: 0.35 });
  tor(g, 0.12, 0.018, 0, 0.46, 0, inMatWebbing, { rx: Math.PI / 2 });
  box(g, 0.05, 0.7, 0.05, -0.16, 0.35, -0.1, inMatRibDark, {});
  box(g, 0.05, 0.7, 0.05, 0.16, 0.35, -0.1, inMatRibDark, {});
}
{
  const g = grp(inRoot, 59.85, 1.18, inWallZ(59.85, 1.18, 0.16));
  box(g, 0.52, 0.42, 0.16, 0, 0, 0, inMatCream, { ink: true });
  box(g, 0.46, 0.36, 0.025, 0, 0, 0.09, MAT(0xe2d8c2, { roughness: 0.85 }), { cast: false });
  box(g, 0.11, 0.32, 0.02, 0, 0.01, 0.108, inMatRed, { cast: false });
  box(g, 0.32, 0.11, 0.02, 0, 0.01, 0.108, inMatRed, { cast: false });
  box(g, 0.52, 0.045, 0.17, 0, 0.22, 0, inMatSteelDark, {});
  for (const sx of [-0.18, 0.18]) {
    cyl(g, 0.022, 0.022, 0.1, 10, sx, 0.23, 0.02, inMatSteel, { rz: Math.PI / 2 });
    box(g, 0.07, 0.11, 0.035, sx, -0.16, 0.1, inMatBrass, {});
    box(g, 0.045, 0.05, 0.02, sx, -0.19, 0.12, inMatSteelDark, { cast: false });
  }
  inHandleBar(g, 0, 0.27, -0.02, 0.24, inMatSteelDark);
  label(g, 'FIRST AID', 0, -0.31, 0.06, 0.11, { bg: '#f0e7d0', fg: '#a8322a', border: '#a8322a' });
}
function inIntercom(x, y) {
  const z = inWallZ(x, y, 0.15);
  const g = grp(inRoot, x, y, z);
  box(g, 0.3, 0.4, 0.14, 0, 0, 0, inMatBakelite, { ink: true });
  box(g, 0.25, 0.34, 0.02, 0, 0, 0.08, inMatSteelDark, { cast: false });
  inDial(g, -0.055, 0.09, 0.1, 0.062, 0, x * 0.23, 1.4);
  inKnob(g, 0.075, 0.1, 0.11, 0.04);
  inKnob(g, 0.075, -0.02, 0.11, 0.032, inMatRedDark);
  inSwitch(g, -0.08, -0.08, 0.09, 1);
  inSwitch(g, -0.01, -0.08, 0.09, -1);
  for (let i = 0; i < 3; i++) {
    cyl(g, 0.02, 0.02, 0.035, 10, -0.08 + i * 0.08, -0.16, 0.095, inMatBrass, { rx: Math.PI / 2 });
    cyl(g, 0.011, 0.011, 0.04, 8, -0.08 + i * 0.08, -0.16, 0.1, inMatBlack, { rx: Math.PI / 2 });
  }
  label(g, 'INTERCOM', 0, 0.25, 0.05, 0.09, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  inCoil(g, 0.2, -0.05, 0.1, 0.065, 4, 0.3, 0.011, inMatCableBlack);
  cyl(g, 0.022, 0.028, 0.11, 10, 0.2, -0.42, 0.1, inMatBakelite, { rz: 0.25 });
  return g;
}
inIntercom(56.15, 1.02);
inIntercom(58.95, 1.05);
inIntercom(61.15, 1.08);
inIntercom(63.55, 1.05);
inIntercom(65.55, 1.1);
inIntercom(67.7, 1.12);
function inLamp(x, z, warm, red) {
  const g = grp(inRoot, x, 2.02, z);
  cyl(g, 0.018, 0.018, 0.2, 8, 0, 0.08, 0, inMatSteelDark, {});
  sph(g, 0.04, 0, 0.17, 0, inMatBrass, { seg: 10 });
  cone(g, 0.13, 0.13, 18, 0, -0.03, 0, red ? inMatRedDark : inMatOxyGreen, { rx: Math.PI });
  tor(g, 0.13, 0.014, 0, -0.095, 0, inMatBrass, { rx: Math.PI / 2 });
  const bulbMat = MAT(red ? 0xff6a55 : 0xffd9a0, {
    emissive: red ? 0xff2a18 : 0xffb45e, emissiveIntensity: warm, roughness: 0.4,
  });
  inLampMats.push({ mat: bulbMat, base: warm, ph: inRng() * TAU });
  sph(g, 0.052, 0, -0.1, 0, bulbMat, { sy: 1.25, seg: 14, cast: false });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * TAU + 0.4;
    inSeg(g, [Math.cos(a) * 0.12, -0.09, Math.sin(a) * 0.12], [Math.cos(a) * 0.05, -0.2, Math.sin(a) * 0.05], 0.006, inMatSteelDark, 5);
  }
  tor(g, 0.055, 0.008, 0, -0.2, 0, inMatSteelDark, { rx: Math.PI / 2 });
  inCable(g, [[0, 0.18, 0], [0.22, 0.24, -0.18], [0.5, 0.2, -0.42]], 0.012, inMatCableBlack, null);
  return g;
}
inLamp(55.6, -0.12, 1.5, false);
inLamp(58.0, -0.1, 1.7, false);
inLamp(60.4, -0.12, 1.6, false);
inLamp(62.8, -0.1, 1.5, false);
inLamp(65.2, -0.35, 1.9, true);
inLamp(66.2, -0.05, 1.7, false);
inLamp(67.6, -0.05, 1.8, false);
const inPractical = new THREE.PointLight(0xffc98a, 14, 13, 1.7);
inPractical.position.set(61.5, 1.75, 0.35);
inRoot.add(inPractical);
const inFirePractical = new THREE.PointLight(0xff6a22, 0, 11, 1.6);
inFirePractical.position.set(65.2, 1.25, 0.1);
inRoot.add(inFirePractical);
{
  const axe = grp(inRoot, 58.15, 1.12, inWallZ(58.15, 1.12, 0.12) + 0.05);
  cyl(axe, 0.024, 0.028, 0.78, 10, 0, 0, 0, inMatWood, { rz: 0.1 });
  box(axe, 0.2, 0.13, 0.035, 0.1, 0.36, 0, inMatSteel, { rz: -0.15 });
  cone(axe, 0.07, 0.18, 4, 0.24, 0.36, 0, inMatSteelDark, { rz: -Math.PI / 2 });
  box(axe, 0.09, 0.16, 0.05, -0.04, 0.36, 0, inMatSteelDark, {});
  tor(axe, 0.045, 0.012, 0, 0.18, 0.035, inMatWebbing, {});
  tor(axe, 0.045, 0.012, 0.03, -0.28, 0.035, inMatWebbing, {});
  const crow = grp(inRoot, 63.95, 0.62, inWallZ(63.95, 0.62, 0.1) + 0.06);
  inSeg(crow, [0, -0.42, 0], [0.03, 0.34, 0], 0.02, inMatSteel, 8);
  inSeg(crow, [0.03, 0.34, 0], [0.16, 0.46, 0], 0.018, inMatSteel, 8);
  cone(crow, 0.035, 0.14, 8, -0.02, -0.48, 0, inMatSteelDark, { rx: Math.PI });
  tor(crow, 0.04, 0.011, 0.01, 0.05, 0.03, inMatWebbing, {});
}
const inTurret = grp(inRoot, 54.5, 0, 0, 'tailTurret');
const inTurretRivets = inRivetSet(inTurret);
{
  cyl(inTurret, 0.78, 0.84, 0.16, 28, 0.12, 0.08, 0, inMatSteelDark, {});
  cyl(inTurret, 0.7, 0.74, 0.12, 28, 0.12, 0.2, 0, inMatRibDark, {});
  tor(inTurret, 0.72, 0.045, 0.12, 0.27, 0, inMatSteel, { rx: Math.PI / 2 });
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU;
    box(inTurret, 0.07, 0.07, 0.05, 0.12 + Math.cos(a) * 0.74, 0.17, Math.sin(a) * 0.74, inMatGun, { ry: -a, cast: false });
    if (i % 2 === 0) inRiv(inTurretRivets, 0.12 + Math.cos(a) * 0.66, 0.27, Math.sin(a) * 0.66, 0.9);
  }
  box(inTurret, 0.62, 0.08, 0.72, 0.34, 0.3, 0, inMatMetal, {});
  for (let i = 0; i < 5; i++) box(inTurret, 0.5, 0.018, 0.07, 0.34, 0.35, -0.28 + i * 0.14, inMatRubber, { cast: false });
  const frameMat = inMatSteelDark;
  for (const sz of [-0.58, -0.3, 0, 0.3, 0.58]) {
    inSeg(inTurret, [0.42, 0.3, sz * 0.92], [-0.18, 1.02, sz], 0.028, frameMat, 8);
    inSeg(inTurret, [-0.18, 1.02, sz], [-0.42, 1.62, sz * 0.82], 0.028, frameMat, 8);
    inSeg(inTurret, [-0.42, 1.62, sz * 0.82], [0.05, 1.98, sz * 0.55], 0.026, frameMat, 8);
    inSeg(inTurret, [0.05, 1.98, sz * 0.55], [0.55, 1.86, sz * 0.72], 0.026, frameMat, 8);
  }
  for (const ring of [[-0.3, 1.3, 0.6], [-0.42, 1.62, 0.52], [0.02, 1.96, 0.36], [-0.05, 0.68, 0.64]]) {
    for (let i = 0; i < 7; i++) {
      const z0 = -ring[2] + i * ring[2] * 2 / 7;
      const z1 = -ring[2] + (i + 1) * ring[2] * 2 / 7;
      const bow0 = -0.1 * (1 - (z0 / ring[2]) ** 2);
      const bow1 = -0.1 * (1 - (z1 / ring[2]) ** 2);
      inSeg(inTurret, [ring[0] + bow0, ring[1], z0], [ring[0] + bow1, ring[1], z1], 0.024, frameMat, 7);
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = -0.44 + i * 0.295;
    pln(inTurret, 0.27, 0.56, -0.36, 1.34, z, inMatGlass, { ry: -Math.PI / 2, rz: 0.1, cast: false });
    pln(inTurret, 0.27, 0.62, -0.24, 0.72, z, inMatGlass, { ry: -Math.PI / 2, rz: -0.18, cast: false });
    pln(inTurret, 0.27, 0.4, -0.22, 1.8, z * 0.9, inMatGlass, { ry: -Math.PI / 2, rz: 0.62, cast: false });
  }
  pln(inTurret, 0.62, 0.72, 0.1, 1.28, -0.62, inMatGlass, { ry: 0.18, cast: false });
  pln(inTurret, 0.62, 0.72, 0.1, 1.28, 0.62, inMatGlass, { ry: Math.PI - 0.18, cast: false });
  box(inTurret, 0.06, 1.1, 0.72, 0.58, 1.05, -0.52, inMatShellC, { ry: 0.5, cast: false });
  box(inTurret, 0.06, 1.1, 0.72, 0.58, 1.05, 0.52, inMatShellC, { ry: -0.5, cast: false });
  box(inTurret, 0.7, 0.07, 0.86, 0.28, 2.0, 0, inMatRibDark, { rz: -0.12 });
  cyl(inTurret, 0.16, 0.18, 0.1, 18, 0.22, 2.06, 0, inMatSteelDark, {});
  sph(inTurret, 0.13, 0.22, 2.1, 0, inMatGlass, { sy: 0.55, seg: 18, cast: false });
}
const inAmmoLinks = [];
function inBrowning(zOff, yOff, pair) {
  const g = grp(inTurret, 0, yOff, zOff);
  box(g, 0.52, 0.17, 0.13, 0.02, 0, 0, inMatGun, { ink: true });
  box(g, 0.44, 0.05, 0.15, 0.0, 0.11, 0, inMatGunBlue, {});
  box(g, 0.3, 0.12, 0.1, 0.34, -0.01, 0, inMatGunBlue, {});
  box(g, 0.16, 0.2, 0.16, -0.3, 0.01, 0, inMatGun, {});
  cyl(g, 0.055, 0.065, 0.2, 14, -0.42, 0, 0, inMatGunBlue, { rz: Math.PI / 2 });
  cyl(g, 0.026, 0.03, 0.78, 12, -0.88, 0, 0, inMatGun, { rz: Math.PI / 2 });
  cyl(g, 0.04, 0.04, 0.16, 12, -1.24, 0, 0, inMatGunBlue, { rz: Math.PI / 2 });
  for (let i = 0; i < 5; i++) {
    tor(g, 0.042, 0.009, -1.3 + i * 0.035, 0, 0, inMatBlack, { ry: Math.PI / 2 });
  }
  cyl(g, 0.016, 0.016, 0.1, 8, -1.36, 0, 0, inMatBlack, { rz: Math.PI / 2 });
  for (let i = 0; i < 6; i++) {
    tor(g, 0.034, 0.008, -0.62 - i * 0.09, 0, 0, inMatSteelDark, { ry: Math.PI / 2 });
  }
  box(g, 0.2, 0.035, 0.05, 0.08, 0.16, 0, inMatSteelDark, {});
  cyl(g, 0.014, 0.014, 0.16, 8, 0.2, 0.17, 0, inMatSteel, { rz: Math.PI / 2 });
  sph(g, 0.028, 0.29, 0.17, 0, inMatBakelite, { seg: 10 });
  box(g, 0.14, 0.06, 0.03, 0.16, -0.13, pair * 0.07, inMatGunBlue, { rz: 0.3 });
  cyl(g, 0.018, 0.018, 0.13, 8, 0.24, -0.18, pair * 0.09, inMatSteel, { rx: Math.PI / 2 });
  sph(g, 0.032, 0.24, -0.18, pair * 0.16, inMatBakelite, { seg: 10 });
  box(g, 0.18, 0.1, 0.2, -0.05, 0.05, pair * 0.15, inMatGunBlue, {});
  box(g, 0.12, 0.05, 0.14, -0.05, 0.12, pair * 0.15, inMatSteelDark, {});
  for (let i = 0; i < 4; i++) {
    inRiv(inTurretRivets, -0.18 + i * 0.14, yOff + 0.06, zOff + pair * 0.072, 0.75);
    inRiv(inTurretRivets, -0.18 + i * 0.14, yOff - 0.06, zOff + pair * 0.072, 0.75);
  }
  const feedX = -0.05, feedY = yOff + 0.08, feedZ = zOff + pair * 0.22;
  const boxX = 0.48, boxY = 0.52, boxZ = zOff + pair * 0.34;
  for (let i = 0; i < 22; i++) {
    const u = i / 21;
    const sag = Math.sin(u * Math.PI) * 0.16;
    inAmmoLinks.push([
      lerp(feedX, boxX, u),
      lerp(feedY, boxY, u) - sag,
      lerp(feedZ, boxZ, u) + Math.sin(u * 9 + zOff * 8) * 0.008,
      u,
    ]);
  }
  box(inTurret, 0.42, 0.3, 0.26, boxX, 0.42, boxZ, inMatOxyGreen, { ink: true });
  box(inTurret, 0.44, 0.05, 0.28, boxX, 0.59, boxZ, inMatRibDark, {});
  box(inTurret, 0.3, 0.16, 0.02, boxX, 0.43, boxZ + pair * 0.14, inMatYellow, { cast: false });
  label(inTurret, '.303', boxX, 0.43, boxZ + pair * 0.155, 0.12,
    { bg: '#4c5537', fg: '#f0e7d0', border: '#d8a928' }).rotation.y = pair > 0 ? 0 : Math.PI;
  inHandleBar(inTurret, boxX, 0.64, boxZ - 0.05, 0.22, inMatSteelDark);
  inCable(inTurret, [[0.3, yOff - 0.08, zOff], [0.55, yOff - 0.3, zOff + pair * 0.1],
    [0.62, 0.42, zOff + pair * 0.2]], 0.016, inMatCableBlack, null);
  return g;
}
inBrowning(-0.4, 1.08, -1);
inBrowning(-0.15, 1.14, -1);
inBrowning(0.15, 1.14, 1);
inBrowning(0.4, 1.08, 1);
{
  const geo = new THREE.BoxGeometry(0.055, 0.028, 0.075);
  const inst = new THREE.InstancedMesh(geo, inMatBrass, inAmmoLinks.length);
  const m4 = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);
  inAmmoLinks.forEach((p, i) => {
    e.set(0, p[3] * 0.7, Math.sin(p[3] * Math.PI) * 0.55);
    q.setFromEuler(e);
    v.set(p[0], p[1], p[2]);
    m4.compose(v, q, sc);
    inst.setMatrixAt(i, m4);
  });
  inst.castShadow = false;
  inTurret.add(inst);
  const tipGeo = new THREE.ConeGeometry(0.013, 0.05, 7);
  const tips = new THREE.InstancedMesh(tipGeo, inMatCopper, inAmmoLinks.length);
  inAmmoLinks.forEach((p, i) => {
    e.set(0, 0, -Math.PI / 2 + Math.sin(p[3] * Math.PI) * 0.4);
    q.setFromEuler(e);
    v.set(p[0] - 0.045, p[1], p[2]);
    m4.compose(v, q, sc);
    tips.setMatrixAt(i, m4);
  });
  tips.castShadow = false;
  inTurret.add(tips);
}
{
  const sight = grp(inTurret, -0.08, 1.34, 0);
  cyl(sight, 0.028, 0.034, 0.24, 10, 0.12, -0.16, 0, inMatSteelDark, { rz: 0.35 });
  box(sight, 0.2, 0.15, 0.16, 0, 0, 0, inMatBakelite, { ink: true });
  cyl(sight, 0.052, 0.058, 0.12, 16, -0.14, 0.01, 0, inMatGun, { rz: Math.PI / 2 });
  const lens = pln(sight, 0.085, 0.085, -0.205, 0.01, 0,
    MAT(0xffc46a, { emissive: 0xff9a30, emissiveIntensity: 0.9, roughness: 0.3 }),
    { ry: -Math.PI / 2, cast: false });
  lens.geometry = new THREE.CircleGeometry(0.042, 20);
  tor(sight, 0.055, 0.012, -0.2, 0.01, 0, inMatBrass, { ry: Math.PI / 2 });
  box(sight, 0.012, 0.09, 0.008, -0.21, 0.01, 0, inMatRed, { cast: false });
  box(sight, 0.012, 0.008, 0.09, -0.21, 0.01, 0, inMatRed, { cast: false });
  inKnob(sight, 0.02, -0.12, 0.09, 0.035);
  inKnob(sight, 0.02, -0.12, -0.09, 0.035);
  inCable(sight, [[0.08, -0.06, 0.05], [0.24, -0.3, 0.12], [0.34, -0.62, 0.16]], 0.014, inMatCableBlack, null);
  label(sight, 'Mk III', 0, 0.13, 0.085, 0.09, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  const gripL = grp(inTurret, 0.28, 0.92, -0.3);
  const gripR = grp(inTurret, 0.28, 0.92, 0.3);
  for (const [grip, s] of [[gripL, -1], [gripR, 1]]) {
    inSeg(grip, [0.14, -0.3, s * 0.08], [0, 0, 0], 0.026, inMatSteelDark, 8);
    cyl(grip, 0.032, 0.036, 0.2, 12, 0, 0.02, 0, inMatBakelite, { rz: 0.5, rx: s * 0.25 });
    sph(grip, 0.045, -0.05, 0.11, s * 0.02, inMatBakelite, { seg: 12 });
    sph(grip, 0.024, -0.09, 0.14, s * 0.03, inMatRed, { seg: 10 });
    box(grip, 0.05, 0.1, 0.03, 0.05, -0.02, s * 0.05, inMatGunBlue, { rz: 0.4 });
  }
  cyl(inTurret, 0.16, 0.19, 0.09, 20, 0.42, 0.48, -0.42, inMatSteelDark, {});
  inKnob(inTurret, 0.42, 0.56, -0.42, 0.055);
  label(inTurret, 'ROTATE', 0.42, 0.38, -0.28, 0.09, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
}
{
  box(inTurret, 0.07, 0.92, 0.78, 0.82, 1.02, 0, inMatSteelDark, { ink: true });
  box(inTurret, 0.04, 0.8, 0.66, 0.77, 1.02, 0, inMatGunBlue, { cast: false });
  for (let i = 0; i < 6; i++) {
    inRiv(inTurretRivets, 0.75, 0.66 + i * 0.145, -0.32, 1.1);
    inRiv(inTurretRivets, 0.75, 0.66 + i * 0.145, 0.32, 1.1);
  }
  pln(inTurret, 0.3, 0.12, 0.745, 1.38, 0, inMatBlack, { ry: -Math.PI / 2, cast: false });
  box(inTurret, 0.52, 0.09, 0.56, 0.5, 0.52, 0, inMatLeather, { ink: true });
  sph(inTurret, 0.3, 0.5, 0.55, 0, inMatLeather, { sx: 0.9, sy: 0.22, sz: 0.95, seg: 18 });
  box(inTurret, 0.1, 0.62, 0.54, 0.76, 0.88, 0, inMatLeather, { rz: -0.1, ink: true });
  sph(inTurret, 0.28, 0.73, 0.92, 0, inMatLeather, { sx: 0.3, sy: 1.05, sz: 0.95, seg: 18 });
  box(inTurret, 0.12, 0.2, 0.3, 0.8, 1.32, 0, inMatLeather, { rz: -0.08 });
  cyl(inTurret, 0.05, 0.07, 0.34, 12, 0.52, 0.3, 0, inMatSteelDark, {});
  cyl(inTurret, 0.2, 0.24, 0.07, 18, 0.52, 0.14, 0, inMatSteelDark, {});
  for (const sz of [-0.3, 0.3]) {
    box(inTurret, 0.42, 0.05, 0.09, 0.52, 0.78, sz, inMatWoodDark, {});
    box(inTurret, 0.06, 0.24, 0.06, 0.7, 0.64, sz, inMatSteelDark, {});
    inStrap(inTurret, 0.68, 0.92, sz * 0.55, 0.07, 0.62, 0.32, inMatWebbingTan);
  }
  inStrap(inTurret, 0.46, 0.62, -0.14, 0.08, 0.4, 1.25, inMatWebbingTan);
  inStrap(inTurret, 0.46, 0.62, 0.14, 0.08, 0.4, 1.9, inMatWebbingTan);
  box(inTurret, 0.3, 0.06, 0.4, 0.08, 0.42, -0.42, inMatSteelDark, { rz: 0.18 });
  box(inTurret, 0.3, 0.06, 0.4, 0.08, 0.42, 0.42, inMatSteelDark, { rz: 0.18 });
  for (let i = 0; i < 4; i++) {
    box(inTurret, 0.24, 0.02, 0.05, 0.08, 0.46 + i * 0.008, -0.56 + i * 0.1, inMatRubber, { cast: false });
    box(inTurret, 0.24, 0.02, 0.05, 0.08, 0.46 + i * 0.008, 0.28 + i * 0.1, inMatRubber, { cast: false });
  }
  cyl(inTurret, 0.09, 0.1, 0.3, 14, 0.68, 0.32, -0.55, inMatOxyGreen, {});
  inDial(inTurret, 0.68, 0.52, -0.46, 0.05, 0, -1.2, 1.8);
  inCoil(inTurret, 0.6, 0.72, -0.52, 0.075, 3, 0.3, 0.014, inMatRubber);
  box(inTurret, 0.34, 0.24, 0.2, 0.62, 0.34, 0.56, inMatCanvasDark, { ry: -0.2 });
  label(inTurret, 'SPARE', 0.62, 0.38, 0.67, 0.1, { bg: '#4c5537', fg: '#f0e7d0', border: '#d8a928' });
}
for (let i = 0; i < 26; i++) {
  const sx = 54.75 + inRng() * 1.1;
  const sz = (inRng() - 0.5) * 1.1;
  cyl(inRoot, 0.011, 0.011, 0.055, 7, sx, 0.018, sz, inMatBrass, { rz: Math.PI / 2, ry: inRng() * TAU, cast: false });
}
const inPackMats = [];
function inPackMat(base) {
  const m = MAT(base, { map: inTexCanvas, roughness: 0.98, metalness: 0 });
  inPackMats.push({ mat: m, base: new THREE.Color(base) });
  return m;
}
function inParachutePack(parent, x, y, z, hero, tone) {
  const g = grp(parent, x, y, z);
  const bodyMat = hero ? inPackMat(0xffffff) : MAT(tone, { map: inTexCanvas, roughness: 0.98 });
  const flapMat = hero ? inPackMat(0xe8e2cc) : MAT(tone, { map: inTexCanvas, roughness: 0.98 });
  const strapMat = hero ? inPackMat(0x8a8468) : inMatWebbing;
  box(g, 0.52, 0.62, 0.24, 0, 0, 0, bodyMat, { ink: true });
  sph(g, 0.27, 0, 0.3, 0, bodyMat, { sx: 0.98, sy: 0.34, sz: 0.46, seg: 18 });
  sph(g, 0.27, 0, -0.3, 0, bodyMat, { sx: 0.98, sy: 0.34, sz: 0.46, seg: 18 });
  for (const sx of [-0.25, 0.25]) {
    cyl(g, 0.055, 0.055, 0.56, 12, sx, 0, 0, bodyMat, {});
    sph(g, 0.055, sx, 0.28, 0, bodyMat, { seg: 12 });
    sph(g, 0.055, sx, -0.28, 0, bodyMat, { seg: 12 });
  }
  box(g, 0.46, 0.24, 0.035, 0, 0.17, 0.13, flapMat, { rx: -0.06 });
  box(g, 0.46, 0.2, 0.035, 0, -0.19, 0.13, flapMat, { rx: 0.05 });
  box(g, 0.2, 0.56, 0.03, -0.14, 0, 0.135, flapMat, { cast: false });
  box(g, 0.2, 0.56, 0.03, 0.14, 0, 0.135, flapMat, { cast: false });
  pln(g, 0.4, 0.2, 0, 0.02, 0.155, MAT(0xffffff, { map: inTexStencil, roughness: 0.95 }), { cast: false });
  for (const sx of [-0.17, 0.17]) {
    box(g, 0.075, 0.68, 0.025, sx, 0, 0.15, strapMat, {});
    box(g, 0.075, 0.68, 0.025, sx, 0, -0.13, strapMat, { cast: false });
    box(g, 0.075, 0.025, 0.28, sx, 0.34, 0, strapMat, {});
    box(g, 0.075, 0.025, 0.28, sx, -0.34, 0, strapMat, {});
    box(g, 0.11, 0.13, 0.04, sx, 0.12, 0.165, inMatSteel, {});
    box(g, 0.07, 0.08, 0.045, sx, 0.12, 0.168, inMatSteelDark, { cast: false });
    box(g, 0.1, 0.07, 0.04, sx, -0.22, 0.165, inMatBrass, {});
  }
  box(g, 0.56, 0.07, 0.025, 0, 0.24, 0.15, strapMat, {});
  box(g, 0.56, 0.07, 0.025, 0, -0.26, 0.15, strapMat, {});
  tor(g, 0.075, 0.016, 0.31, 0.18, 0.1, inMatSteel, { ry: 0.5 });
  box(g, 0.05, 0.12, 0.03, 0.28, 0.05, 0.13, strapMat, { rz: -0.3 });
  cyl(g, 0.012, 0.012, 0.16, 8, 0.24, 0.12, 0.14, inMatSteel, { rz: 0.8 });
  sph(g, 0.026, 0.18, 0.17, 0.14, inMatBrass, { seg: 10 });
  tor(g, 0.055, 0.014, -0.3, -0.08, 0.12, inMatSteel, { ry: -0.4, rz: 0.3 });
  box(g, 0.16, 0.05, 0.04, 0, 0.4, 0, strapMat, {});
  cyl(g, 0.02, 0.02, 0.2, 8, 0, 0.43, 0, inMatWebbingTan, { rz: Math.PI / 2 });
  for (let i = 0; i < 6; i++) {
    box(g, 0.035, 0.012, 0.012, -0.2 + i * 0.08, 0.3, 0.152, inMatCream, { cast: false });
    box(g, 0.035, 0.012, 0.012, -0.2 + i * 0.08, -0.31, 0.152, inMatCream, { cast: false });
  }
  box(g, 0.14, 0.18, 0.05, -0.31, 0.22, 0.02, flapMat, { rz: 0.12 });
  label(g, hero ? 'ALKEMADE' : 'CREW', -0.31, 0.22, 0.055, 0.09,
    { bg: '#ece2c4', fg: '#3c3a2c', border: '#8a7c58' }).rotation.z = 0.12;
  if (hero) {
    box(g, 0.3, 0.08, 0.03, 0, -0.38, 0.08, strapMat, { rx: 0.4 });
    tor(g, 0.06, 0.014, 0.12, -0.42, 0.1, inMatSteel, { rx: 0.7 });
    tor(g, 0.06, 0.014, -0.12, -0.42, 0.1, inMatSteel, { rx: 0.7 });
  }
  return g;
}
{
  const rackZ = -0.72;
  box(inRoot, 2.5, 0.07, 0.42, 62.5, 0.58, rackZ, inMatWoodDark, {});
  box(inRoot, 2.5, 0.06, 0.08, 62.5, 1.52, rackZ - 0.16, inMatRibDark, {});
  box(inRoot, 2.5, 0.06, 0.08, 62.5, 0.66, rackZ - 0.16, inMatRibDark, {});
  for (const rxPos of [61.35, 61.95, 62.5, 63.05, 63.65]) {
    box(inRoot, 0.06, 1.0, 0.06, rxPos, 1.08, rackZ - 0.16, inMatRibDark, {});
    box(inRoot, 0.06, 0.58, 0.06, rxPos, 0.29, rackZ + 0.14, inMatRibDark, {});
    inSeg(inRoot, [rxPos, 0.58, rackZ + 0.18], [rxPos, 0.95, rackZ - 0.16], 0.02, inMatSteelDark, 7);
    tor(inRoot, 0.045, 0.013, rxPos, 1.44, rackZ - 0.08, inMatSteel, { rx: 0.4 });
    inRiv(inRivets, rxPos, 1.52, rackZ - 0.11, 0.9);
    inRiv(inRivets, rxPos, 0.66, rackZ - 0.11, 0.9);
  }
  for (let i = 0; i < 9; i++) {
    box(inRoot, 0.16, 0.025, 0.36, 61.45 + i * 0.26, 0.625, rackZ, inMatWood, { cast: false });
  }
  label(inRoot, 'PARACHUTE STOWAGE', 62.5, 1.63, rackZ - 0.1, 0.13,
    { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
}
const inPackSideA = inParachutePack(inRoot, 61.72, 1.02, -0.72, false, 0xcac2a4);
const inPack = inParachutePack(inRoot, 62.5, 1.02, -0.68, true, 0xffffff);
const inPackSideB = inParachutePack(inRoot, 63.28, 1.02, -0.72, false, 0xbdb294);
inPackSideA.rotation.z = 0.03;
inPackSideB.rotation.z = -0.04;
{
  const vest = grp(inRoot, 61.15, 1.05, -0.8);
  box(vest, 0.4, 0.52, 0.14, 0, 0, 0, MAT(0xd8b13a, { map: inTexCanvas, roughness: 0.95 }), { ink: true });
  sph(vest, 0.21, 0, 0.27, 0, MAT(0xd8b13a, { map: inTexCanvas, roughness: 0.95 }), { sx: 0.95, sy: 0.4, sz: 0.4, seg: 16 });
  box(vest, 0.05, 0.5, 0.03, 0, 0, 0.085, inMatWebbingTan, {});
  box(vest, 0.42, 0.07, 0.03, 0, -0.16, 0.085, inMatWebbingTan, {});
  cyl(vest, 0.025, 0.03, 0.14, 10, 0.12, 0.18, 0.1, inMatRubber, { rz: 0.5 });
  label(vest, 'MAE WEST', 0, 0.08, 0.095, 0.1, { bg: '#d8b13a', fg: '#3c3418', border: '#3c3418' });
  tor(vest, 0.05, 0.012, 0, 0.42, 0, inMatSteel, {});
  const harness = grp(inRoot, 63.85, 1.08, -0.82);
  inStrap(harness, -0.1, 0, 0.04, 0.08, 0.72, 0.18, inMatWebbingTan);
  inStrap(harness, 0.1, 0, 0.04, 0.08, 0.72, -0.18, inMatWebbingTan);
  box(harness, 0.34, 0.08, 0.03, 0, -0.2, 0.05, inMatWebbingTan, {});
  tor(harness, 0.06, 0.015, 0, -0.05, 0.08, inMatSteel, {});
  box(harness, 0.12, 0.12, 0.04, 0, -0.05, 0.06, inMatBrass, {});
  label(harness, 'HARNESS', 0, 0.44, 0.04, 0.1, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
}
const inMask = grp(inRoot, 56.15, 1.42, -0.76, 'oxygenMask');
const inMaskHose = grp(inMask, 0.05, -0.16, 0.02);
{
  cyl(inRoot, 0.02, 0.02, 0.16, 8, 56.15, 1.68, -0.84, inMatSteel, { rx: Math.PI / 2 });
  tor(inRoot, 0.05, 0.013, 56.15, 1.64, -0.76, inMatSteel, { rx: 0.5 });
  box(inRoot, 0.3, 0.06, 0.06, 56.15, 1.72, -0.88, inMatWoodDark, {});
  const maskBody = sph(inMask, 0.17, 0, 0, 0, inMatMaskRubber, { sx: 0.92, sy: 1.12, sz: 0.78, seg: 22, ink: true });
  maskBody.name = 'maskBody';
  tor(inMask, 0.145, 0.032, 0, 0.01, 0.1, inMatRubber, { sx: 0.9, sy: 1.12 });
  sph(inMask, 0.11, 0, -0.03, 0.09, MAT(0x232b26, { roughness: 0.92 }), { sx: 0.95, sy: 1.05, sz: 0.6, seg: 18 });
  cone(inMask, 0.07, 0.16, 14, 0, 0.13, 0.1, inMatMaskRubber, { rx: 1.15 });
  cyl(inMask, 0.055, 0.065, 0.09, 16, 0, -0.1, 0.16, inMatBakelite, { rx: Math.PI / 2 });
  tor(inMask, 0.052, 0.013, 0, -0.1, 0.2, inMatBrass, {});
  for (let i = 0; i < 5; i++) {
    box(inMask, 0.07, 0.012, 0.012, 0, -0.13 + i * 0.016, 0.205, inMatBlack, { cast: false });
  }
  cyl(inMask, 0.04, 0.045, 0.05, 14, 0.11, -0.02, 0.11, inMatSteelDark, { rx: Math.PI / 2, rz: 0.4 });
  sph(inMask, 0.032, 0.11, -0.02, 0.145, inMatBlack, { seg: 12 });
  inStrap(inMask, -0.19, 0.1, -0.02, 0.055, 0.34, 0.85, inMatWebbing);
  inStrap(inMask, 0.19, 0.1, -0.02, 0.055, 0.34, -0.85, inMatWebbing);
  inStrap(inMask, -0.17, -0.12, -0.02, 0.05, 0.3, 1.15, inMatWebbing);
  inStrap(inMask, 0.17, -0.12, -0.02, 0.05, 0.3, -1.15, inMatWebbing);
  box(inMask, 0.2, 0.06, 0.025, 0, 0.24, -0.05, inMatWebbing, { rx: -0.3 });
  label(inMask, 'O2 MASK', 0, 0.3, 0.02, 0.09, { bg: '#2f5d43', fg: '#ffffff', border: '#f0e7d0' });
  let prev = [0, 0, 0.06];
  for (let i = 1; i <= 14; i++) {
    const u = i / 14;
    const p = [Math.sin(u * 4.2) * 0.09 + u * 0.16, -u * 0.62, 0.06 + Math.sin(u * Math.PI) * 0.1];
    inSeg(inMaskHose, prev, p, 0.032, inMatRubber, 10);
    tor(inMaskHose, 0.037, 0.009, p[0], p[1], p[2], inMatBlack, { rx: Math.PI / 2 - 0.25, cast: false });
    prev = p;
  }
  cyl(inMaskHose, 0.045, 0.05, 0.11, 12, prev[0] + 0.03, prev[1] - 0.04, prev[2], inMatBrass, { rz: 0.4 });
  const reg = grp(inRoot, 56.48, 0.72, -0.8);
  box(reg, 0.24, 0.3, 0.14, 0, 0, 0, inMatOxyGreen, { ink: true });
  inDial(reg, -0.05, 0.06, 0.09, 0.055, 0, -0.6, 2.6);
  inKnob(reg, 0.07, -0.07, 0.09, 0.038, inMatRedDark);
  label(reg, 'REGULATOR', 0, -0.22, 0.05, 0.09, { bg: '#2f5d43', fg: '#ffffff', border: '#f0e7d0' });
  inCable(inRoot, [[56.48, 0.88, -0.8], [56.42, 1.2, -0.86], [56.3, 1.62, inWallZ(56.3, 1.62, 0.12)]],
    0.02, inMatOxyPipe, null);
}
function inGlove(parent, x, y, z, rz, flip) {
  const g = grp(parent, x, y, z);
  g.rotation.z = rz;
  box(g, 0.15, 0.2, 0.055, 0, 0, 0, inMatLeather, { ink: true });
  sph(g, 0.085, 0, 0.09, 0, inMatLeather, { sx: 0.9, sy: 0.75, sz: 0.42, seg: 14 });
  for (let i = 0; i < 4; i++) {
    const fx = -0.055 + i * 0.037;
    const fl = 0.11 - Math.abs(i - 1.5) * 0.016;
    cyl(g, 0.016, 0.018, fl, 9, fx, 0.14 + fl / 2, 0, inMatLeather, { rz: (i - 1.5) * 0.09 });
    sph(g, 0.017, fx + (i - 1.5) * 0.008, 0.15 + fl, 0, inMatLeather, { seg: 9 });
  }
  cyl(g, 0.018, 0.02, 0.1, 9, flip * 0.1, 0.03, 0.01, inMatLeather, { rz: flip * 0.85 });
  sph(g, 0.019, flip * 0.145, 0.07, 0.01, inMatLeather, { seg: 9 });
  box(g, 0.17, 0.11, 0.07, 0, -0.15, 0, MAT(0x8a6a44, { map: inTexCanvas, roughness: 0.95 }), {});
  tor(g, 0.075, 0.014, 0, -0.1, 0.035, inMatWebbingTan, { sx: 1.05, sy: 0.5 });
  box(g, 0.06, 0.045, 0.025, 0, -0.1, 0.055, inMatBrass, {});
  return g;
}
function inBoot(parent, x, y, z, ry) {
  const g = grp(parent, x, y, z);
  g.rotation.y = ry;
  box(g, 0.34, 0.045, 0.14, 0.02, 0.025, 0, inMatRubber, {});
  box(g, 0.3, 0.09, 0.125, 0.03, 0.09, 0, inMatLeather, { ink: true });
  sph(g, 0.085, 0.18, 0.085, 0, inMatLeather, { sx: 1.15, sy: 0.72, sz: 0.78, seg: 16 });
  cyl(g, 0.085, 0.095, 0.34, 16, -0.09, 0.28, 0, inMatLeather, {});
  tor(g, 0.088, 0.02, -0.09, 0.45, 0, MAT(0xd8cdb4, { roughness: 1 }), { rx: Math.PI / 2 });
  cyl(g, 0.078, 0.078, 0.03, 16, -0.09, 0.44, 0, inMatBlack, {});
  for (let i = 0; i < 4; i++) {
    box(g, 0.025, 0.018, 0.1, 0.1 - i * 0.045, 0.145 + i * 0.035, 0, inMatWebbingTan, { rz: 0.5, cast: false });
    sph(g, 0.013, 0.1 - i * 0.045, 0.15 + i * 0.035, 0.055, inMatBrass, { seg: 8 });
    sph(g, 0.013, 0.1 - i * 0.045, 0.15 + i * 0.035, -0.055, inMatBrass, { seg: 8 });
  }
  box(g, 0.08, 0.1, 0.13, -0.14, 0.05, 0, inMatWoodDark, {});
  tor(g, 0.1, 0.016, -0.09, 0.34, 0, inMatWebbing, { rx: Math.PI / 2 });
  box(g, 0.06, 0.06, 0.03, -0.09, 0.34, 0.1, inMatSteel, {});
  return g;
}
{
  box(inRoot, 0.85, 0.05, 0.34, 56.3, 0.52, -0.72, inMatWoodDark, {});
  box(inRoot, 0.06, 0.52, 0.06, 55.95, 0.26, -0.82, inMatRibDark, {});
  box(inRoot, 0.06, 0.52, 0.06, 56.65, 0.26, -0.82, inMatRibDark, {});
  inGlove(inRoot, 56.05, 0.72, -0.66, 0.16, 1);
  inGlove(inRoot, 56.38, 0.72, -0.7, -0.22, -1);
  const helmet = grp(inRoot, 56.68, 0.68, -0.7);
  sph(helmet, 0.17, 0, 0, 0, inMatLeather, { sy: 0.92, seg: 20, ink: true });
  sph(helmet, 0.145, 0.03, -0.02, 0.07, inMatBlack, { sx: 0.85, sy: 0.95, sz: 0.7, seg: 18 });
  for (const sz of [-0.15, 0.15]) {
    cyl(helmet, 0.065, 0.07, 0.05, 14, 0, -0.03, sz, inMatBakelite, { rx: Math.PI / 2 });
    tor(helmet, 0.05, 0.014, 0, -0.03, sz * 1.12, inMatRubber, {});
  }
  tor(helmet, 0.15, 0.018, 0.02, 0.1, 0.06, inMatWebbing, { rx: 0.5, ry: 0.3 });
  for (const sz of [-0.07, 0.07]) {
    tor(helmet, 0.052, 0.014, 0.13, 0.1, sz, inMatBrass, { ry: Math.PI / 2 });
    const lens = pln(helmet, 0.09, 0.09, 0.135, 0.1, sz, inMatGlassDark, { ry: Math.PI / 2, cast: false });
    lens.geometry = new THREE.CircleGeometry(0.046, 18);
  }
  inBoot(inRoot, 56.15, 0.0, 0.68, -0.35);
  inBoot(inRoot, 56.52, 0.0, 0.74, 0.22);
  inBoot(inRoot, 64.35, 0.0, 0.72, 2.7);
  const bag = grp(inRoot, 57.0, 0.24, 0.66);
  cyl(bag, 0.21, 0.23, 0.62, 16, 0, 0, 0, inMatCanvasDark, { rz: Math.PI / 2, ink: true });
  sph(bag, 0.21, -0.31, 0, 0, inMatCanvasDark, { sx: 0.4, seg: 16 });
  sph(bag, 0.21, 0.31, 0, 0, inMatCanvasDark, { sx: 0.4, seg: 16 });
  for (const bx of [-0.18, 0.16]) tor(bag, 0.225, 0.022, bx, 0, 0, inMatWebbing, { ry: Math.PI / 2 });
  inHandleBar(bag, 0, 0.24, -0.04, 0.24, inMatWebbingTan);
  label(bag, 'KIT', 0, 0.02, 0.225, 0.12, { bg: '#4c5537', fg: '#f0e7d0', border: '#d8a928' });
  const flask = grp(inRoot, 57.62, 0.16, 0.72);
  cyl(flask, 0.085, 0.09, 0.3, 16, 0, 0, 0, inMatSteel, { ink: true });
  cyl(flask, 0.045, 0.06, 0.07, 12, 0, 0.18, 0, inMatBakelite, {});
  tor(flask, 0.088, 0.014, 0, 0.05, 0, inMatWebbing, { rx: Math.PI / 2 });
  label(flask, 'TEA', 0, -0.04, 0.092, 0.1, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  for (let i = 0; i < 4; i++) {
    const tin = grp(inRoot, 59.55 + i * 0.19, 0.09, 0.78);
    cyl(tin, 0.075, 0.075, 0.16, 16, 0, 0, 0, i % 2 ? inMatOxyGreen : inMatSteel, {});
    cyl(tin, 0.078, 0.078, 0.025, 16, 0, 0.09, 0, inMatSteelDark, {});
    label(tin, ['RATION', 'BISCUIT', 'CHOC', 'SOUP'][i], 0, 0, 0.078, 0.08,
      { bg: '#ece2c4', fg: '#3c3a2c', border: '#8a7c58' });
  }
}
{
  const nav = grp(inRoot, 66.0, 0, -0.52);
  box(nav, 1.15, 0.06, 0.78, 0, 0.94, 0, inMatWood, { ink: true });
  box(nav, 1.05, 0.03, 0.68, 0, 0.985, 0, inMatWoodDark, { cast: false });
  for (const sx of [-0.5, 0.5]) for (const sz of [-0.32, 0.32]) {
    box(nav, 0.06, 0.92, 0.06, sx, 0.46, sz, inMatSteelDark, {});
    sph(nav, 0.045, sx, 0.03, sz, inMatSteelDark, { seg: 10 });
  }
  box(nav, 1.0, 0.05, 0.05, 0, 0.22, -0.32, inMatSteelDark, {});
  box(nav, 1.0, 0.05, 0.05, 0, 0.22, 0.32, inMatSteelDark, {});
  box(nav, 0.9, 0.16, 0.6, 0, 0.82, 0, inMatWoodDark, {});
  for (let i = 0; i < 3; i++) {
    box(nav, 0.24, 0.11, 0.025, -0.3 + i * 0.3, 0.82, 0.315, inMatWood, { cast: false });
    inHandleBar(nav, -0.3 + i * 0.3, 0.82, 0.31, 0.12, inMatBrass);
  }
  const mapM = pln(nav, 0.92, 0.64, -0.04, 1.005, 0, inMatMap, { rx: -Math.PI / 2, rz: 0.04, cast: false });
  mapM.receiveShadow = true;
  box(nav, 0.94, 0.012, 0.66, -0.04, 0.995, 0, inMatCream, { cast: false });
  const chartM = pln(nav, 0.34, 0.46, 0.42, 1.012, 0.12, inMatChart, { rx: -Math.PI / 2, rz: -0.22, cast: false });
  chartM.receiveShadow = true;
  pln(nav, 0.3, 0.42, -0.46, 1.01, 0.18, inMatPaper, { rx: -Math.PI / 2, rz: 0.3, cast: false });
  pln(nav, 0.28, 0.38, 0.18, 1.008, -0.24, inMatPaper, { rx: -Math.PI / 2, rz: -0.12, cast: false });
  for (const pin of [[-0.34, -0.18, 0xb03a30], [-0.1, -0.05, 0xd8a928], [0.16, 0.08, 0xb03a30], [0.3, 0.18, 0x33506e]]) {
    cyl(nav, 0.006, 0.006, 0.07, 6, pin[0], 1.04, pin[1], inMatSteel, { rz: 0.25 });
    sph(nav, 0.02, pin[0] - 0.009, 1.078, pin[1], MAT(pin[2], { roughness: 0.4 }), { seg: 10 });
  }
  box(nav, 0.52, 0.012, 0.045, 0.02, 1.02, 0.24, inMatBrass, { ry: -0.35, cast: false });
  for (let i = 0; i < 10; i++) {
    box(nav, 0.008, 0.014, 0.03, -0.2 + i * 0.045, 1.022, 0.24 + (i - 4.5) * 0.016, inMatBlack, { ry: -0.35, cast: false });
  }
  inSeg(nav, [0.3, 1.06, -0.18], [0.16, 1.015, -0.02], 0.008, inMatSteel, 7);
  inSeg(nav, [0.3, 1.06, -0.18], [0.42, 1.015, -0.04], 0.008, inMatSteel, 7);
  sph(nav, 0.024, 0.3, 1.065, -0.18, inMatBrass, { seg: 10 });
  cone(nav, 0.009, 0.05, 7, 0.15, 1.01, -0.01, inMatSteelDark, { rx: Math.PI });
  cone(nav, 0.009, 0.05, 7, 0.43, 1.01, -0.03, inMatSteelDark, { rx: Math.PI });
  cyl(nav, 0.011, 0.011, 0.24, 8, -0.28, 1.02, 0.26, inMatYellow, { rz: Math.PI / 2, ry: 0.4 });
  cone(nav, 0.012, 0.045, 8, -0.4, 1.02, 0.21, inMatWood, { rz: Math.PI / 2, ry: 0.4 });
  cyl(nav, 0.035, 0.04, 0.16, 12, 0.48, 1.08, -0.26, inMatBrass, {});
  tor(nav, 0.04, 0.01, 0.48, 1.16, -0.26, inMatBrass, { rx: Math.PI / 2 });
  const navLampMat = MAT(0xffd9a0, { emissive: 0xffa050, emissiveIntensity: 1.9, roughness: 0.4 });
  inLampMats.push({ mat: navLampMat, base: 1.9, ph: 1.7 });
  inSeg(nav, [-0.52, 0.98, -0.3], [-0.48, 1.34, -0.28], 0.018, inMatSteelDark, 8);
  inSeg(nav, [-0.48, 1.34, -0.28], [-0.2, 1.46, -0.16], 0.016, inMatSteelDark, 8);
  sph(nav, 0.035, -0.48, 1.34, -0.28, inMatBrass, { seg: 10 });
  cone(nav, 0.11, 0.13, 16, -0.16, 1.44, -0.14, inMatOxyGreen, { rz: 0.7, rx: -0.3 });
  sph(nav, 0.042, -0.13, 1.4, -0.12, navLampMat, { seg: 12, cast: false });
  box(nav, 0.36, 0.1, 0.26, -0.34, 0.62, 0.1, inMatLeather, { ry: 0.15 });
  label(nav, 'SEXTANT', -0.34, 0.64, 0.24, 0.1, { bg: '#5d4128', fg: '#f0e7d0', border: '#b08a3e' });
  cyl(nav, 0.05, 0.05, 0.72, 14, 0.36, 0.62, 0.14, inMatCanvasDark, { rz: Math.PI / 2 });
  tor(nav, 0.052, 0.012, 0.14, 0.62, 0.14, inMatWebbing, { ry: Math.PI / 2 });
  tor(nav, 0.052, 0.012, 0.58, 0.62, 0.14, inMatWebbing, { ry: Math.PI / 2 });
  box(nav, 0.44, 0.07, 0.44, 0.05, 0.52, 0.62, inMatLeather, { ink: true });
  cyl(nav, 0.045, 0.06, 0.48, 12, 0.05, 0.26, 0.62, inMatSteelDark, {});
  cyl(nav, 0.2, 0.23, 0.05, 18, 0.05, 0.03, 0.62, inMatSteelDark, {});
  box(nav, 0.46, 0.5, 0.07, 0.05, 0.86, 0.82, inMatLeather, { rx: 0.12 });
}
{
  const radio = grp(inRoot, 66.85, 0.92, -0.78);
  for (let unit = 0; unit < 3; unit++) {
    const uy = unit * 0.42;
    box(radio, 0.62, 0.38, 0.3, 0, uy, 0, unit === 1 ? inMatSteelDark : inMatBakelite, { ink: true });
    box(radio, 0.56, 0.32, 0.025, 0, uy, 0.16, inMatMetal, { cast: false });
    inDial(radio, -0.16, uy + 0.05, 0.185, 0.085, 0, -1.4 + unit * 0.9, 0.7 + unit * 0.5);
    inKnob(radio, 0.13, uy + 0.08, 0.19, 0.05);
    inKnob(radio, 0.13, uy - 0.09, 0.19, 0.04, inMatRedDark);
    inSwitch(radio, -0.02, uy - 0.11, 0.18, unit % 2 ? 1 : -1);
    inSwitch(radio, 0.05, uy - 0.11, 0.18, unit % 2 ? -1 : 1);
    sph(radio, 0.02, -0.24, uy - 0.11, 0.185,
      MAT(0xffb45e, { emissive: 0xff8a30, emissiveIntensity: 1.6 }), { seg: 10, cast: false });
    label(radio, ['RECEIVER', 'TRANSMITTER', 'INTERCOM AMP'][unit], 0, uy + 0.24, 0.1, 0.09,
      { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
    for (let v = 0; v < 5; v++) {
      box(radio, 0.16, 0.014, 0.012, 0.16, uy + 0.14 - v * 0.035, 0.178, inMatBlack, { cast: false });
    }
  }
  box(radio, 0.7, 0.06, 0.38, 0, -0.24, 0, inMatWoodDark, {});
  box(radio, 0.16, 0.05, 0.24, -0.48, -0.18, 0.16, inMatWoodDark, {});
  box(radio, 0.2, 0.025, 0.05, -0.48, -0.13, 0.16, inMatBrass, { rz: 0.06 });
  cyl(radio, 0.032, 0.038, 0.05, 12, -0.58, -0.1, 0.16, inMatBakelite, {});
  sph(radio, 0.028, -0.4, -0.14, 0.16, inMatSteel, { seg: 10 });
  tor(radio, 0.14, 0.018, 0.48, 0.34, 0.12, inMatSteelDark, { rx: 0.3 });
  for (const sx of [-0.13, 0.13]) {
    cyl(radio, 0.065, 0.07, 0.055, 14, 0.48 + sx, 0.24, 0.12, inMatBakelite, { rz: Math.PI / 2 });
    tor(radio, 0.055, 0.016, 0.48 + sx * 1.25, 0.24, 0.12, inMatRubber, { ry: Math.PI / 2 });
  }
  inCoil(radio, 0.48, 0.18, 0.14, 0.06, 4, 0.34, 0.01, inMatCableBlack);
  pln(radio, 0.3, 0.4, -0.5, 0.42, 0.18, inMatChart, { rz: 0.08, cast: false });
  box(radio, 0.34, 0.44, 0.03, -0.5, 0.42, 0.15, inMatWoodDark, { cast: false });
}
function inPilotSeat(z, labelText) {
  const g = grp(inRoot, 67.45, 0, z);
  box(g, 0.52, 0.1, 0.52, 0, 0.52, 0, inMatLeather, { ink: true });
  sph(g, 0.28, 0, 0.56, 0, inMatLeather, { sx: 0.95, sy: 0.24, sz: 0.95, seg: 18 });
  box(g, 0.11, 0.78, 0.5, -0.28, 0.95, 0, inMatLeather, { rz: 0.1, ink: true });
  sph(g, 0.27, -0.24, 0.98, 0, inMatLeather, { sx: 0.32, sy: 1.35, sz: 0.92, seg: 18 });
  box(g, 0.13, 0.24, 0.3, -0.34, 1.48, 0, inMatLeather, { rz: 0.08 });
  box(g, 0.05, 0.16, 0.2, -0.3, 1.3, 0, inMatSteelDark, {});
  for (const sz of [-0.3, 0.3]) {
    box(g, 0.46, 0.055, 0.09, 0.02, 0.82, sz, inMatWoodDark, {});
    box(g, 0.06, 0.28, 0.06, -0.16, 0.66, sz, inMatSteelDark, {});
    box(g, 0.06, 0.28, 0.06, 0.2, 0.66, sz, inMatSteelDark, {});
    inStrap(g, -0.18, 1.02, sz * 0.52, 0.075, 0.72, 0.28, inMatWebbingTan);
  }
  inStrap(g, 0.02, 0.62, -0.14, 0.08, 0.42, 1.3, inMatWebbingTan);
  inStrap(g, 0.02, 0.62, 0.14, 0.08, 0.42, 1.85, inMatWebbingTan);
  box(g, 0.13, 0.13, 0.045, 0.05, 0.66, 0, inMatBrass, {});
  tor(g, 0.055, 0.014, 0.05, 0.66, 0.035, inMatSteel, {});
  cyl(g, 0.055, 0.07, 0.42, 12, -0.02, 0.26, 0, inMatSteelDark, {});
  box(g, 0.5, 0.07, 0.5, -0.02, 0.05, 0, inMatSteelDark, {});
  for (const sx of [-0.2, 0.16]) for (const sz of [-0.2, 0.2]) {
    cyl(g, 0.045, 0.045, 0.05, 12, sx, 0.025, sz, inMatBlack, { rz: Math.PI / 2 });
  }
  label(g, labelText, -0.36, 1.62, 0, 0.1, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' })
    .rotation.y = -Math.PI / 2;
  const col = grp(g, 0.46, 0.42, 0);
  cyl(col, 0.09, 0.12, 0.18, 14, 0, 0, 0, inMatSteelDark, {});
  inSeg(col, [0, 0.05, 0], [-0.1, 0.52, 0], 0.032, inMatSteelDark, 10);
  tor(col, 0.17, 0.026, -0.13, 0.6, 0, inMatBakelite, { ry: Math.PI / 2, rz: 0.18 });
  box(col, 0.045, 0.05, 0.36, -0.13, 0.6, 0, inMatBakelite, { rz: 0.18 });
  box(col, 0.045, 0.3, 0.05, -0.13, 0.52, 0, inMatBakelite, { rz: 0.18 });
  sph(col, 0.05, -0.16, 0.6, 0, inMatBrass, { seg: 12 });
  sph(col, 0.026, -0.18, 0.72, -0.14, inMatRed, { seg: 10 });
  sph(col, 0.026, -0.18, 0.72, 0.14, inMatRed, { seg: 10 });
  inCable(col, [[-0.08, 0.48, 0.05], [0.04, 0.2, 0.1], [0.1, -0.05, 0.12]], 0.014, inMatCableBlack, null);
  for (const sz of [-0.14, 0.14]) {
    box(g, 0.2, 0.05, 0.13, 0.58, 0.16, sz, inMatSteelDark, { rz: -0.5 });
    for (let i = 0; i < 3; i++) {
      box(g, 0.16, 0.018, 0.025, 0.58, 0.19 + i * 0.012, sz - 0.04 + i * 0.04, inMatRubber, { rz: -0.5, cast: false });
    }
    inSeg(g, [0.5, 0.08, sz], [0.58, 0.16, sz], 0.018, inMatSteel, 7);
  }
  return g;
}
inPilotSeat(-0.38, 'PILOT');
inPilotSeat(0.38, 'ENGINEER');
{
  const quad = grp(inRoot, 67.72, 0.62, 0);
  box(quad, 0.42, 0.3, 0.24, 0, 0, 0, inMatSteelDark, { ink: true });
  box(quad, 0.46, 0.05, 0.28, 0, 0.17, 0, inMatMetal, {});
  const knobMats = [inMatBlack, inMatRed, inMatYellow, inMatBlack];
  for (let i = 0; i < 4; i++) {
    const lz = -0.085 + i * 0.057;
    box(quad, 0.3, 0.02, 0.028, 0, 0.2, lz, inMatBlack, { cast: false });
    inSeg(quad, [-0.08 + i * 0.035, 0.19, lz], [-0.13 + i * 0.035, 0.42, lz], 0.013, inMatSteel, 8);
    sph(quad, 0.032, -0.135 + i * 0.035, 0.44, lz, knobMats[i], { seg: 12 });
  }
  label(quad, 'THROTTLES', 0, -0.02, 0.135, 0.09, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  for (let i = 0; i < 4; i++) inSwitch(quad, -0.14 + i * 0.09, -0.12, 0.12, i % 2 ? 1 : -1);
  cyl(quad, 0.04, 0.05, 0.5, 12, 0, -0.38, 0, inMatSteelDark, {});
}
{
  const panel = grp(inRoot, 68.12, 1.28, 0);
  box(panel, 0.09, 0.92, 1.56, 0, 0, 0, inMatBlack, { ink: true });
  box(panel, 0.03, 0.84, 1.48, -0.055, 0, 0, MAT(0x23272e, { roughness: 0.7, metalness: 0.3 }), { cast: false });
  box(panel, 0.16, 0.07, 1.62, -0.05, 0.5, 0, inMatSteelDark, { rz: 0.12 });
  const dialRows = [
    [0.3, [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6], 0.095],
    [0.06, [-0.62, -0.4, -0.18, 0.04, 0.26, 0.48, 0.66], 0.075],
    [-0.16, [-0.58, -0.36, -0.14, 0.08, 0.3, 0.52], 0.082],
  ];
  let dialI = 0;
  for (const row of dialRows) {
    for (const dz of row[1]) {
      inDial(panel, -0.085, row[0], dz, row[2], -Math.PI / 2, -2.2 + (dialI % 7) * 0.62, 0.8 + (dialI % 5) * 0.55);
      dialI++;
    }
  }
  for (let i = 0; i < 12; i++) {
    const sz = -0.66 + i * 0.12;
    const sw = grp(panel, -0.08, -0.36, sz);
    sw.rotation.y = -Math.PI / 2;
    inSwitch(sw, 0, 0, 0, i % 3 === 0 ? -1 : 1);
    if (i % 4 === 0) {
      sph(panel, 0.02, -0.085, -0.27, sz,
        MAT(0xffb45e, { emissive: 0xff8a30, emissiveIntensity: 1.4 }), { seg: 9, cast: false });
    }
  }
  label(panel, 'MERLIN x4', -0.09, 0.44, 0, 0.11, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' })
    .rotation.y = -Math.PI / 2;
  const compass = grp(panel, -0.18, -0.48, 0);
  cyl(compass, 0.09, 0.1, 0.09, 16, 0, 0, 0, inMatBrass, { rz: Math.PI / 2 });
  sph(compass, 0.072, -0.045, 0, 0, inMatGlassDark, { seg: 16, cast: false });
  box(compass, 0.012, 0.1, 0.016, -0.11, 0, 0, inMatRed, { cast: false });
  box(compass, 0.012, 0.016, 0.1, -0.11, 0, 0, inMatCream, { cast: false });
  inSeg(panel, [-0.05, -0.42, -0.5], [-0.2, -0.62, -0.55], 0.02, inMatSteelDark, 8);
  inSeg(panel, [-0.05, -0.42, 0.5], [-0.2, -0.62, 0.55], 0.02, inMatSteelDark, 8);
  for (const wz of [-0.52, -0.18, 0.18, 0.52]) {
    pln(inRoot, 0.32, 0.46, 68.28, 1.98, wz, inMatGlassDark, { ry: -Math.PI / 2, rz: 0.38, cast: false });
    box(inRoot, 0.04, 0.52, 0.045, 68.26, 1.98, wz - 0.17, inMatSteelDark, { rz: 0.38 });
  }
  box(inRoot, 0.05, 0.06, 1.45, 68.38, 2.2, 0, inMatSteelDark, { rz: 0.38 });
  box(inRoot, 0.05, 0.06, 1.45, 68.14, 1.76, 0, inMatSteelDark, { rz: 0.38 });
  const eng = grp(inRoot, 67.15, 1.18, inWallZ(67.15, 1.18, 0.14));
  box(eng, 0.66, 0.78, 0.12, 0, 0, 0, inMatBlack, { ink: true });
  for (let r = 0; r < 3; r++) {
    for (let cix = 0; cix < 3; cix++) {
      inDial(eng, -0.2 + cix * 0.2, 0.24 - r * 0.22, 0.08, 0.07, 0, -1.8 + r * 0.9 + cix * 0.5, 1 + r * 0.4);
    }
  }
  for (let i = 0; i < 6; i++) inSwitch(eng, -0.24 + i * 0.095, -0.34, 0.07, i % 2 ? 1 : -1);
  label(eng, 'ENGINEER', 0, 0.46, 0.04, 0.1, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
}
function inFlame(x, y, z, sx, sy, start, grow, list) {
  const outer = sprite(inRoot, flameTex(), x, y, z, sx, sy,
    { opacity: 0, blending: THREE.AdditiveBlending, renderOrder: 14 });
  const inner = sprite(inRoot, flameTex(), x, y - sy * 0.14, z + 0.03, sx * 0.55, sy * 0.62,
    { opacity: 0, blending: THREE.AdditiveBlending, renderOrder: 15, color: 0xffe9a8 });
  const rec = { outer, inner, x, y, z, sx, sy, start, grow, ph: inRng() * TAU, fr: 7 + inRng() * 6 };
  inFlames.push(rec);
  if (list) list.push(outer, inner);
  return rec;
}
const inFireSpots = [
  [63.25, 0.55, -0.55, 0.75, 1.25, 24.2, 4.5],
  [63.6, 0.8, -0.2, 0.9, 1.55, 24.5, 4.2],
  [63.95, 0.5, 0.25, 0.8, 1.3, 24.8, 4.6],
  [64.3, 1.0, -0.62, 1.0, 1.8, 25.1, 4.0],
  [64.65, 0.65, -0.1, 0.95, 1.6, 25.4, 4.4],
  [65.0, 1.15, -0.5, 1.1, 1.95, 25.8, 3.8],
  [65.35, 0.55, 0.3, 0.85, 1.4, 26.2, 4.2],
  [65.7, 1.0, -0.25, 1.05, 1.85, 26.6, 3.9],
  [66.05, 0.7, -0.68, 0.9, 1.55, 27.0, 4.1],
  [66.4, 1.25, -0.05, 1.15, 2.0, 27.5, 3.7],
  [66.75, 0.6, 0.35, 0.85, 1.45, 28.0, 4.0],
  [67.1, 1.05, -0.45, 1.0, 1.8, 28.5, 3.8],
  [67.45, 0.75, 0.05, 0.9, 1.55, 29.0, 3.9],
  [67.8, 1.3, -0.3, 0.95, 1.7, 29.6, 3.6],
  [64.05, 1.55, -0.72, 0.7, 1.1, 26.0, 4.8],
  [65.5, 1.62, -0.7, 0.8, 1.2, 27.2, 4.5],
  [66.9, 1.6, -0.66, 0.75, 1.15, 28.4, 4.3],
  [63.45, 0.32, 0.55, 0.6, 0.9, 25.6, 5.0],
  [65.15, 0.3, 0.62, 0.65, 0.95, 27.4, 4.7],
  [66.6, 0.32, 0.6, 0.6, 0.9, 28.8, 4.5],
];
for (const s of inFireSpots) inFlame(s[0], s[1], s[2], s[3], s[4], s[5], s[6], null);
const inPackFlameSpots = [
  [62.5, 1.05, -0.38, 0.85, 1.35, 29.5, 2.6],
  [62.28, 0.9, -0.42, 0.6, 1.0, 29.9, 2.4],
  [62.74, 0.92, -0.42, 0.62, 1.05, 30.3, 2.3],
  [62.5, 1.42, -0.5, 0.7, 1.15, 30.8, 2.6],
  [62.34, 1.3, -0.36, 0.5, 0.85, 31.4, 2.5],
  [62.68, 1.32, -0.36, 0.52, 0.9, 32.0, 2.4],
  [62.5, 0.68, -0.4, 0.66, 0.95, 32.6, 2.8],
  [61.95, 1.0, -0.48, 0.5, 0.85, 33.2, 3.2],
  [63.08, 1.0, -0.48, 0.52, 0.9, 33.8, 3.2],
];
for (const s of inPackFlameSpots) inFlame(s[0], s[1], s[2], s[3], s[4], s[5], s[6], inPackFlames);
const inHeatGlow = sprite(inRoot, softDotTex(), 65.4, 1.05, -0.3, 5.6, 2.6,
  { opacity: 0, blending: THREE.AdditiveBlending, color: 0xff5a18, renderOrder: 11 });
const inPackGlow = sprite(inRoot, softDotTex(), 62.5, 1.05, -0.3, 1.9, 1.9,
  { opacity: 0, blending: THREE.AdditiveBlending, color: 0xff7a26, renderOrder: 11 });
const inSmoke = pointsSys(inRoot, 300, { size: 0.62, color: 0x23262e, opacity: 0, map: smokeTex(), renderOrder: 13 });
const inSmokeSeed = [];
for (let i = 0; i < 300; i++) {
  inSmokeSeed.push([inRng(), inRng(), inRng(), 0.5 + inRng(), inRng() * TAU]);
}
const inEmbers = pointsSys(inRoot, 220, {
  size: 0.045, color: 0xffa040, opacity: 0, blending: THREE.AdditiveBlending, renderOrder: 16,
});
const inEmberSeed = [];
for (let i = 0; i < 220; i++) {
  inEmberSeed.push([inRng(), inRng(), inRng(), 0.6 + inRng() * 1.3, inRng() * TAU]);
}
const inDust = pointsSys(inRoot, 140, { size: 0.028, color: 0xc8d4ea, opacity: 0.35, renderOrder: 8 });
const inDustSeed = [];
for (let i = 0; i < 140; i++) inDustSeed.push([inRng(), inRng(), inRng(), inRng() * TAU]);
for (let i = 0; i < 34; i++) {
  const dx = 63.1 + inRng() * 4.6;
  const dz = -0.75 + inRng() * 1.35;
  const len = 0.22 + inRng() * 0.55;
  box(inRoot, len, 0.045, 0.09 + inRng() * 0.12, dx, 0.035 + inRng() * 0.05, dz,
    i % 3 ? inMatChar : inMatWoodDark, { ry: inRng() * TAU, rz: (inRng() - 0.5) * 0.24 });
  if (i % 2 === 0) {
    sph(inRoot, 0.028 + inRng() * 0.03, dx + (inRng() - 0.5) * 0.3, 0.07, dz + (inRng() - 0.5) * 0.2,
      inMatEmber, { seg: 9, cast: false });
  }
  if (i % 4 === 0) {
    pln(inRoot, 0.3, 0.4, dx, 0.03 + inRng() * 0.04, dz, i % 8 ? inMatPaper : inMatChart,
      { rx: -Math.PI / 2 + (inRng() - 0.5) * 0.5, rz: inRng() * TAU, cast: false });
  }
  if (i % 5 === 0) {
    cyl(inRoot, 0.03, 0.035, 0.3 + inRng() * 0.3, 9, dx, 0.05, dz, inMatSteelDark,
      { rz: Math.PI / 2, ry: inRng() * TAU });
  }
}
for (let i = 0; i < 12; i++) {
  const cx = 63.6 + i * 0.36;
  inCable(inRoot, [
    [cx, 1.7, inWallZ(cx, 1.7, 0.1)],
    [cx + 0.08, 1.38, -0.78],
    [cx - 0.05, 1.12 + (i % 3) * 0.06, -0.7],
  ], 0.016, inMatChar, null);
  sph(inRoot, 0.026, cx - 0.05, 1.1 + (i % 3) * 0.06, -0.7, inMatEmber, { seg: 9, cast: false });
}
{
  const flare = grp(inRoot, 64.9, 1.52, inWallZ(64.9, 1.52, 0.16) + 0.05);
  box(flare, 0.34, 0.3, 0.14, 0, 0, 0, inMatOxyGreen, { ink: true });
  cyl(flare, 0.035, 0.042, 0.3, 12, -0.07, 0.02, 0.1, inMatSteelDark, { rz: 0.5 });
  cyl(flare, 0.05, 0.055, 0.12, 12, -0.16, 0.13, 0.1, inMatGun, { rz: 0.5 });
  box(flare, 0.05, 0.14, 0.045, 0.03, -0.08, 0.1, inMatBakelite, { rz: 0.35 });
  for (let i = 0; i < 4; i++) {
    cyl(flare, 0.026, 0.026, 0.17, 10, 0.08 + (i % 2) * 0.07, -0.05 + Math.floor(i / 2) * 0.15, 0.09,
      i % 2 ? inMatRed : inMatYellow, { rz: 0.25 });
    cyl(flare, 0.028, 0.028, 0.03, 10, 0.06 + (i % 2) * 0.07, 0.03 + Math.floor(i / 2) * 0.15, 0.09,
      inMatBrass, { rz: 0.25 });
  }
  label(flare, 'VERY PISTOL', 0, -0.22, 0.05, 0.09, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  const dinghy = grp(inRoot, 63.9, 1.62, inWallZ(63.9, 1.62, 0.14) + 0.04);
  box(dinghy, 0.3, 0.22, 0.1, 0, 0, 0, inMatYellow, { ink: true });
  tor(dinghy, 0.085, 0.018, 0, 0, 0.09, inMatRed, {});
  cyl(dinghy, 0.03, 0.035, 0.08, 10, 0, 0, 0.05, inMatSteelDark, { rx: Math.PI / 2 });
  label(dinghy, 'DINGHY', 0, -0.18, 0.04, 0.1, { bg: '#d8a928', fg: '#1c1e24', border: '#1c1e24' });
  const tools = grp(inRoot, 60.15, 0.34, 0.78);
  box(tools, 0.56, 0.26, 0.3, 0, 0, 0, inMatSteelDark, { ink: true });
  box(tools, 0.58, 0.05, 0.32, 0, 0.15, 0, inMatGunBlue, {});
  inHandleBar(tools, 0, 0.2, -0.03, 0.26, inMatSteel);
  label(tools, 'TOOLS', 0, 0.02, 0.16, 0.11, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  for (let i = 0; i < 3; i++) {
    cyl(tools, 0.013, 0.013, 0.34, 8, -0.42, -0.16, -0.08 + i * 0.08, inMatSteel, { rz: Math.PI / 2, ry: i * 0.2 });
    box(tools, 0.09, 0.035, 0.035, -0.62, -0.16, -0.08 + i * 0.08, inMatWood, { ry: i * 0.2 });
  }
  const oil = grp(inRoot, 60.62, 0.14, 0.8);
  cyl(oil, 0.07, 0.085, 0.24, 14, 0, 0, 0, inMatBrass, {});
  cone(oil, 0.035, 0.16, 12, 0.05, 0.18, 0, inMatBrass, { rz: -0.5 });
  tor(oil, 0.055, 0.012, -0.09, 0.04, 0, inMatBrass, { rz: 0.4 });
  label(oil, 'OIL', 0, -0.02, 0.082, 0.09, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  const rope = grp(inRoot, 61.05, 0.14, 0.76);
  for (let i = 0; i < 4; i++) {
    tor(rope, 0.17 - i * 0.012, 0.032, 0, i * 0.055, 0, inMatWebbingTan, { rx: Math.PI / 2 });
  }
  inCable(rope, [[0.16, 0.18, 0.05], [0.34, 0.08, 0.14], [0.5, 0.02, 0.05]], 0.028, inMatWebbingTan, null);
  const bucket = grp(inRoot, 59.55, 0.17, -0.72);
  cyl(bucket, 0.17, 0.13, 0.34, 18, 0, 0, 0, inMatSteel, { ink: true });
  cyl(bucket, 0.155, 0.155, 0.02, 18, 0, 0.16, 0, MAT(0x2c4a6e, { roughness: 0.25, metalness: 0.1 }), { cast: false });
  tor(bucket, 0.16, 0.013, 0, 0.24, 0, inMatSteelDark, { rz: 0.25 });
  label(bucket, 'SAND', 0, 0, 0.16, 0.1, { bg: '#d8a928', fg: '#1c1e24', border: '#1c1e24' });
  const blanket = grp(inRoot, 64.55, 0.18, 0.68);
  box(blanket, 0.62, 0.3, 0.4, 0, 0, 0, MAT(0x6e5a44, { map: inTexCanvas, roughness: 1 }), { ink: true, ry: 0.18 });
  box(blanket, 0.64, 0.07, 0.42, 0, 0.1, 0, MAT(0x7e6a50, { map: inTexCanvas, roughness: 1 }), { ry: 0.18 });
  for (const bx of [-0.18, 0.18]) box(blanket, 0.07, 0.34, 0.43, bx, 0, 0, inMatWebbing, { ry: 0.18 });
  label(blanket, 'BLANKETS', 0, 0.02, 0.22, 0.1, { bg: '#4c5537', fg: '#f0e7d0', border: '#d8a928' });
  for (let i = 0; i < 5; i++) {
    const manual = grp(inRoot, 65.55, 0.32 + i * 0.055, 0.74);
    box(manual, 0.34, 0.045, 0.26, 0, 0, 0, i % 2 ? inMatLeather : inMatCanvasDark, { ry: (i - 2) * 0.09 });
    box(manual, 0.3, 0.036, 0.23, 0.012, 0.002, 0, inMatCream, { ry: (i - 2) * 0.09, cast: false });
  }
  label(inRoot, 'MANUALS', 65.55, 0.68, 0.8, 0.1, { bg: '#20242c', fg: '#f0e7d0', border: '#8a7c58' });
  box(inRoot, 0.5, 0.05, 0.4, 65.55, 0.27, 0.74, inMatWoodDark, {});
  box(inRoot, 0.06, 0.27, 0.06, 65.35, 0.13, 0.6, inMatRibDark, {});
  box(inRoot, 0.06, 0.27, 0.06, 65.75, 0.13, 0.88, inMatRibDark, {});
}
inFinishRivets();
inFinishClips();
const inCharColor = new THREE.Color(0x17120e);
const inMaskBaseColor = new THREE.Color(0x2e3830);
const inMaskCharColor = new THREE.Color(0x120e0c);
const inAllFlameMeshes = [];
for (const f of inFlames) inAllFlameMeshes.push(f.outer, f.inner);
onFrame((t) => {
  const shown = vis(INT_GRP, t, 16.2, 44.4);
  if (!shown) return;
  const hitU = seg(t, 21.5, 22.5);
  const hitAmp = t >= 21.5 && t <= 22.5 ? (1 - hitU) * (1 - hitU) : 0;
  const hit2U = seg(t, 24.2, 24.9);
  const hit2Amp = t >= 24.2 && t <= 24.9 ? (1 - hit2U) * 0.45 : 0;
  const vib = 0.005 + win(t, 24, 36) * 0.006;
  const jx = osc(t, 61, 0.4) * 0.1 * hitAmp
    + osc(t, 53, 2.1) * 0.06 * hit2Amp
    + osc(t, 47, 1.3) * vib;
  const jy = osc(t, 57, 1.7) * 0.085 * hitAmp
    + osc(t, 49, 0.2) * 0.05 * hit2Amp
    + osc(t, 43, 2.9) * vib * 0.8;
  INT_GRP.position.set(61 + jx, 1.02 + jy, osc(t, 39, 0.8) * vib * 0.6);
  const bank = win(t, 24, 44);
  INT_GRP.rotation.x = -bank * 0.21
    + osc(t, 0.9, 0.5) * 0.012
    + osc(t, 37, 1.1) * 0.03 * hitAmp;
  INT_GRP.rotation.z = -win(t, 26, 44) * 0.06
    + osc(t, 0.7, 2.2) * 0.008
    + osc(t, 41, 0.3) * 0.022 * hitAmp;
  INT_GRP.rotation.y = bank * 0.045 + osc(t, 0.55, 1.4) * 0.006;
  const sweep = seg(t, 16.4, 20.9);
  const searching = t < 20.9 ? Math.sin(sweep * TAU * 1.6) * 0.34 * win(t, 16.4, 17.4) : 0;
  const settled = win(t, 20.9, 21.5) * 0.14;
  inTurret.rotation.y = searching + settled + osc(t, 44, 0.9) * 0.05 * hitAmp;
  inTurret.rotation.z = osc(t, 1.3, 0.4) * 0.008 + osc(t, 51, 2.4) * 0.02 * hitAmp;
  const hatchOpen = easeIO(win(t, 40.8, 41.6));
  inHatchDoor.rotation.z = hatchOpen * 1.88 + osc(t, 29, 1.2) * 0.012 * hatchOpen;
  inHatchGlow.material.opacity = hatchOpen * (0.42 + osc(t, 7.3, 0.6) * 0.1);
  inCloudBelow.visible = hatchOpen > 0.02;
  inCloudTex.offset.x = (t * 0.035) % 1;
  inCloudTex.offset.y = (t * 0.011) % 1;
  inWind.mat.opacity = hatchOpen * 0.85;
  if (hatchOpen > 0.01) {
    for (let i = 0; i < inWindSeed.length; i++) {
      const s = inWindSeed[i];
      const ph = (s[1] + t * 0.55 * s[3]) % 1;
      inWind.pos[i * 3] = 59 + (s[0] - 0.5) * 0.72 + Math.sin(t * 9 + s[2] * TAU) * 0.05 * ph;
      inWind.pos[i * 3 + 1] = -0.55 + ph * 1.9;
      inWind.pos[i * 3 + 2] = (s[2] - 0.5) * 0.62 + Math.cos(t * 7 + s[0] * TAU) * 0.04 * ph;
    }
    inWind.attr.needsUpdate = true;
  }
  const charU = win(t, 29.5, 36);
  for (const pm of inPackMats) {
    pm.mat.color.copy(pm.base).lerp(inCharColor, charU * 0.94);
    pm.mat.roughness = 0.98;
  }
  inPack.scale.set(1 - charU * 0.05, 1 - charU * 0.09, 1 - charU * 0.04);
  inPack.position.y = 1.02 - charU * 0.045;
  inPack.rotation.z = -charU * 0.055 + osc(t, 23, 0.7) * 0.004 * charU;
  inPackSideA.rotation.z = 0.03 - win(t, 33.2, 38) * 0.05;
  inPackSideB.rotation.z = -0.04 - win(t, 33.8, 38.5) * 0.06;
  const meltU = win(t, 26, 29);
  inMask.scale.set(1 + meltU * 0.3, 1 - meltU * 0.4, 1 + meltU * 0.12);
  inMask.position.set(56.15 + meltU * 0.035, 1.42 - meltU * 0.21, -0.76 + meltU * 0.03);
  inMask.rotation.z = -meltU * 0.42;
  inMask.rotation.x = meltU * 0.18;
  inMaskHose.rotation.z = meltU * 0.5;
  inMaskHose.scale.set(1, 1 + meltU * 0.18, 1);
  inMatMaskRubber.color.copy(inMaskBaseColor).lerp(inMaskCharColor, meltU);
  inMatMaskRubber.roughness = 0.9 - meltU * 0.35;
  for (const f of inFlames) {
    const g = win(t, f.start, f.start + f.grow);
    const on = g > 0.003;
    f.outer.visible = on;
    f.inner.visible = on;
    if (!on) continue;
    const flick = 0.86 + osc(t, f.fr, f.ph) * 0.17 + osc(t, f.fr * 2.63, f.ph * 2.1) * 0.09;
    const sway = osc(t, f.fr * 0.42, f.ph) * 0.07 - bank * 0.16;
    const hgt = g * (0.92 + osc(t, f.fr * 1.31, f.ph * 1.7) * 0.14);
    f.outer.scale.set(g * flick, hgt, 1);
    f.outer.position.set(
      f.x + sway * f.sy * 0.24,
      f.y - f.sy / 2 + f.sy * hgt / 2,
      f.z,
    );
    f.outer.rotation.z = sway;
    f.outer.material.opacity = 0.9 * Math.min(1, g * 1.6);
    const ig = win(t, f.start + 0.35, f.start + f.grow);
    const ih = ig * (0.9 + osc(t, f.fr * 1.73, f.ph * 3.1) * 0.16);
    f.inner.scale.set(ig * flick, ih, 1);
    f.inner.position.set(
      f.x + sway * f.sy * 0.16,
      f.y - f.sy * 0.45 + f.sy * 0.62 * ih / 2,
      f.z + 0.03,
    );
    f.inner.rotation.z = sway * 0.8;
    f.inner.material.opacity = 0.95 * Math.min(1, ig * 1.7);
  }
  const fireU = win(t, 24.2, 31);
  inHeatGlow.material.opacity = fireU * (0.3 + osc(t, 6.1, 0.4) * 0.07 + osc(t, 13.7, 2.2) * 0.04);
  const glowS = 1 + fireU * 0.25 + osc(t, 5.3, 1.1) * 0.05;
  inHeatGlow.scale.set(glowS, glowS, 1);
  inPackGlow.material.opacity = win(t, 29.5, 33) * (0.42 + osc(t, 8.9, 0.8) * 0.1);
  const packGlowS = 0.7 + win(t, 29.5, 36) * 0.55 + osc(t, 7.7, 2.6) * 0.06;
  inPackGlow.scale.set(packGlowS, packGlowS, 1);
  inMatEmber.emissiveIntensity = 1.8 + fireU * 1.1 + osc(t, 11.3, 0.5) * 0.55;
  const smokeU = win(t, 24.2, 29.5);
  inSmoke.mat.opacity = smokeU * 0.52;
  inSmoke.mat.size = 0.5 + smokeU * 0.34;
  if (smokeU > 0.01) {
    for (let i = 0; i < inSmokeSeed.length; i++) {
      const s = inSmokeSeed[i];
      const drift = (s[0] + t * 0.0075 * s[3]) % 1;
      inSmoke.pos[i * 3] = 68.1 - drift * 13.6;
      inSmoke.pos[i * 3 + 1] = 1.66 + s[1] * 0.4 + Math.sin(t * 0.9 + s[4]) * 0.045 - smokeU * s[2] * 0.22;
      inSmoke.pos[i * 3 + 2] = -0.78 + s[2] * 1.25 + Math.cos(t * 0.7 + s[4] * 1.7) * 0.05;
    }
    inSmoke.attr.needsUpdate = true;
  }
  const emberU = win(t, 24.2, 26.2);
  inEmbers.mat.opacity = emberU * 0.95;
  if (emberU > 0.01) {
    for (let i = 0; i < inEmberSeed.length; i++) {
      const s = inEmberSeed[i];
      const ph = (s[1] + t * 0.13 * s[3]) % 1;
      const fromPack = s[0] > 0.82 && t > 29.5;
      const baseX = fromPack ? 62.5 : 63.1 + (s[0] / 0.82) * 4.7;
      inEmbers.pos[i * 3] = baseX - ph * (0.5 + bank * 0.9)
        + Math.sin(t * 6.3 + s[4]) * 0.09 * ph;
      inEmbers.pos[i * 3 + 1] = 0.22 + ph * 1.78;
      inEmbers.pos[i * 3 + 2] = -0.72 + s[2] * 1.3
        + Math.cos(t * 5.1 + s[4] * 1.9) * 0.07 * ph;
    }
    inEmbers.attr.needsUpdate = true;
  }
  inDust.mat.opacity = 0.16 + hitAmp * 0.4 + smokeU * 0.12;
  for (let i = 0; i < inDustSeed.length; i++) {
    const s = inDustSeed[i];
    inDust.pos[i * 3] = 54.6 + ((s[0] + t * 0.006) % 1) * 13.2;
    inDust.pos[i * 3 + 1] = 0.25 + s[1] * 1.65 + Math.sin(t * 1.4 + s[3]) * 0.05;
    inDust.pos[i * 3 + 2] = -0.85 + s[2] * 1.55;
  }
  inDust.attr.needsUpdate = true;
  const lampHit = pulse(t, 21.5, 21.78, 22.5);
  const lampDie = win(t, 33, 39);
  inLampMats.forEach((lamp, i) => {
    const flicker = 0.88 + osc(t, 31, lamp.ph) * 0.07 + osc(t, 47, lamp.ph * 2.3) * 0.05;
    const hitDrop = 1 - lampHit * (0.45 + 0.45 * (0.5 + 0.5 * osc(t, 43, lamp.ph)));
    const dieDrop = i % 3 === 0 ? 1 - lampDie * 0.82 : 1 - lampDie * 0.35;
    lamp.mat.emissiveIntensity = lamp.base * flicker * hitDrop * dieDrop
      + fireU * 0.25;
  });
  inPractical.intensity = 14 * (1 - lampHit * 0.55) * (1 - lampDie * 0.4)
    + osc(t, 29, 0.6) * 0.7;
  inFirePractical.intensity = fireU * (24 + osc(t, 9.7, 0.3) * 6 + osc(t, 17.9, 2.8) * 4)
    + win(t, 29.5, 33) * 9;
  inFirePractical.position.x = 65.2 - bank * 0.7;
  inFirePractical.position.y = 1.25 + osc(t, 7.1, 1.9) * 0.09;
  const needleShake = 0.025 + hitAmp * 0.16 + fireU * 0.05;
  for (const n of inNeedles) {
    n.pivot.rotation.z = n.base
      + osc(t, n.speed * 2.7, n.ph) * needleShake
      + osc(t, n.speed * 6.1, n.ph * 2.2) * needleShake * 0.45
      - bank * 0.12 * Math.min(1, n.speed);
  }
});
const INT_SET = {
  group: INT_GRP,
  root: inRoot,
  turret: inTurret,
  pack: inPack,
  hatchDoor: inHatchDoor,
  hatchHole: inHatchHole,
  flames: inAllFlameMeshes,
  packFlames: inPackFlames,
  mask: inMask,
  lampMats: inLampMats.map((l) => l.mat),
};
// 40-sets: GND forest (x120), WRK wreck (x180), OFF office (x240)
const setR = rng(19440324);
const snowTex = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#e8eff9'; c.fillRect(0, 0, w, h);
  const r = rng(101);
  for (let i = 0; i < 90; i++) { const g = c.createRadialGradient(r() * w, r() * h, 2, r() * w, r() * h, 30 + r() * 90); g.addColorStop(0, r() > .5 ? 'rgba(255,255,255,.5)' : 'rgba(168,190,222,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  for (let i = 0; i < 2600; i++) { c.fillStyle = r() > .6 ? 'rgba(255,255,255,.9)' : 'rgba(150,175,210,.5)'; c.fillRect(r() * w, r() * h, 1.6, 1.6); }
  for (let i = 0; i < 46; i++) { c.strokeStyle = 'rgba(170,195,228,.4)'; c.lineWidth = 1 + r() * 2; c.beginPath(); const y = r() * h; c.moveTo(0, y); c.bezierCurveTo(w * .3, y + r() * 26 - 13, w * .7, y + r() * 26 - 13, w, y + r() * 18 - 9); c.stroke(); }
}, 6, 6);
const barkTex = canvasTex(256, 512, (c, w, h) => {
  c.fillStyle = '#4a3220'; c.fillRect(0, 0, w, h);
  const r = rng(202);
  for (let i = 0; i < 150; i++) { const x = r() * w; c.strokeStyle = r() > .5 ? 'rgba(28,17,9,.75)' : 'rgba(112,78,46,.7)'; c.lineWidth = 2 + r() * 7; c.beginPath(); c.moveTo(x, -10); c.bezierCurveTo(x + r() * 22 - 11, h * .33, x + r() * 22 - 11, h * .66, x + r() * 16 - 8, h + 10); c.stroke(); }
  for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(20,12,6,.8)'; c.fillRect(r() * w, r() * h, 3 + r() * 5, 12 + r() * 42); }
  for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(140,102,62,.55)'; c.fillRect(r() * w, r() * h, 2 + r() * 4, 8 + r() * 26); }
}, 2, 3);
const needleTex = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#1c3d34'; c.fillRect(0, 0, w, h);
  const r = rng(303);
  for (let i = 0; i < 3200; i++) { const x = r() * w, y = r() * h, a = r() * TAU, l = 5 + r() * 11; c.strokeStyle = ['rgba(46,96,74,.9)', 'rgba(24,54,44,.9)', 'rgba(70,124,92,.75)', 'rgba(14,34,30,.95)'][i % 4]; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
}, 3, 2);
const ashTex = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#33302c'; c.fillRect(0, 0, w, h);
  const r = rng(404);
  for (let i = 0; i < 130; i++) { const x = r() * w, y = r() * h, rad = 14 + r() * 80; const g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, ['rgba(12,11,10,.85)', 'rgba(96,92,84,.7)', 'rgba(58,50,42,.8)', 'rgba(140,136,126,.45)'][i % 4]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }
  for (let i = 0; i < 1800; i++) { c.fillStyle = r() > .5 ? 'rgba(165,160,148,.55)' : 'rgba(8,8,8,.7)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
  for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(10,10,10,.8)'; c.lineWidth = 1 + r() * 2.4; c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += r() * 60 - 30; y += r() * 60 - 30; c.lineTo(x, y); } c.stroke(); }
}, 4, 4);
const charTex = canvasTex(256, 256, (c, w, h) => {
  c.fillStyle = '#211d1a'; c.fillRect(0, 0, w, h);
  const r = rng(505);
  for (let i = 0; i < 700; i++) { c.fillStyle = ['rgba(0,0,0,.85)', 'rgba(74,66,58,.7)', 'rgba(112,104,92,.45)', 'rgba(46,36,28,.8)'][i % 4]; c.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 5); }
  for (let i = 0; i < 90; i++) { c.strokeStyle = 'rgba(0,0,0,.9)'; c.lineWidth = .8 + r() * 1.6; c.beginPath(); const x = r() * w, y = r() * h; c.moveTo(x, y); c.lineTo(x + r() * 50 - 25, y + r() * 50 - 25); c.stroke(); }
}, 2, 2);
const plasterTex = canvasTex(512, 512, (c, w, h) => {
  c.fillStyle = '#cbbfa4'; c.fillRect(0, 0, w, h);
  const r = rng(606);
  for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, rad = 20 + r() * 110; const g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, r() > .5 ? 'rgba(160,142,108,.30)' : 'rgba(232,220,192,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }
  for (let i = 0; i < 2400; i++) { c.fillStyle = r() > .5 ? 'rgba(120,104,76,.22)' : 'rgba(240,232,208,.3)'; c.fillRect(r() * w, r() * h, 1.5, 1.5); }
  c.strokeStyle = 'rgba(110,94,66,.35)'; for (let i = 0; i < 7; i++) { c.lineWidth = .8; c.beginPath(); let x = r() * w, y = 0; c.moveTo(x, y); while (y < h) { x += r() * 24 - 12; y += 30 + r() * 50; c.lineTo(x, y); } c.stroke(); }
}, 3, 2);
const woodTex = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#7a5636'; c.fillRect(0, 0, w, h);
  const r = rng(707);
  for (let p = 0; p < 6; p++) { c.fillStyle = ['rgba(96,64,36,.55)', 'rgba(140,102,60,.45)', 'rgba(70,46,26,.5)'][p % 3]; c.fillRect(0, p * h / 6, w, h / 6); c.fillStyle = 'rgba(38,24,12,.9)'; c.fillRect(0, p * h / 6, w, 2.4); }
  for (let i = 0; i < 260; i++) { const y = r() * h; c.strokeStyle = r() > .5 ? 'rgba(52,34,18,.5)' : 'rgba(168,128,80,.45)'; c.lineWidth = .7 + r() * 1.6; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + r() * 8 - 4, w * .7, y + r() * 8 - 4, w, y + r() * 6 - 3); c.stroke(); }
  for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h; c.strokeStyle = 'rgba(44,28,14,.8)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 4 + r() * 7, 2.4 + r() * 4, 0, 0, TAU); c.stroke(); }
}, 2, 1);
const darkWoodTex = canvasTex(512, 256, (c, w, h) => {
  c.fillStyle = '#4e3620'; c.fillRect(0, 0, w, h);
  const r = rng(708);
  for (let i = 0; i < 320; i++) { const y = r() * h; c.strokeStyle = r() > .5 ? 'rgba(30,19,10,.55)' : 'rgba(122,88,50,.45)'; c.lineWidth = .7 + r() * 1.8; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + r() * 7 - 3.5, w * .7, y + r() * 7 - 3.5, w, y + r() * 5 - 2.5); c.stroke(); }
  for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h; c.strokeStyle = 'rgba(24,15,8,.85)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 3 + r() * 6, 2 + r() * 3.4, 0, 0, TAU); c.stroke(); }
}, 1, 1);
const rugTex = canvasTex(512, 384, (c, w, h) => {
  c.fillStyle = '#6e2f2c'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#c9a45c'; c.lineWidth = 10; c.strokeRect(18, 18, w - 36, h - 36);
  c.strokeStyle = '#2e3d5c'; c.lineWidth = 22; c.strokeRect(46, 46, w - 92, h - 92);
  c.strokeStyle = '#c9a45c'; c.lineWidth = 4; c.strokeRect(70, 70, w - 140, h - 140);
  const dia = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y); c.closePath(); c.fill(); };
  for (let i = 0; i < 9; i++) { dia(46 + i * (w - 92) / 8, 46, 13, '#c9a45c'); dia(46 + i * (w - 92) / 8, h - 46, 13, '#c9a45c'); }
  for (let i = 0; i < 6; i++) { dia(46, 46 + i * (h - 92) / 5, 13, '#c9a45c'); dia(w - 46, 46 + i * (h - 92) / 5, 13, '#c9a45c'); }
  for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 3; gy++) { const x = 120 + gx * 68, y = 110 + gy * 82; dia(x, y, 30, '#2e3d5c'); dia(x, y, 19, '#8a4a3a'); dia(x, y, 9, '#e4cf9e'); }
  const r = rng(808);
  for (let i = 0; i < 5200; i++) { c.fillStyle = r() > .5 ? 'rgba(0,0,0,.14)' : 'rgba(255,235,200,.10)'; c.fillRect(r() * w, r() * h, 1.6, 1.6); }
});
const frostTex = canvasTex(256, 384, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d9e6f4'); g.addColorStop(.55, '#b9cde4'); g.addColorStop(1, '#e9d9bc'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = rng(909);
  for (let i = 0; i < 240; i++) { const edge = r(); const x = edge < .5 ? r() * w * .24 : w - r() * w * .24; const y = r() * h; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); const a = r() * TAU; c.lineTo(x + Math.cos(a) * (8 + r() * 26), y + Math.sin(a) * (8 + r() * 26)); c.stroke(); }
  for (let i = 0; i < 90; i++) { const x = r() * w, y = h - r() * h * .3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 30 - 15, y - 10 - r() * 34); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, h - 26, w, 26);
});
function germanyPath(c, ox, oy, s) {
  const pts = [[.30,.06],[.44,.02],[.58,.08],[.70,.04],[.84,.12],[.92,.24],[.88,.38],[.94,.50],[.86,.62],[.90,.74],[.78,.84],[.80,.96],[.64,.92],[.55,1.0],[.42,.93],[.34,.97],[.26,.86],[.14,.88],[.16,.74],[.06,.64],[.14,.52],[.05,.40],[.16,.30],[.12,.17],[.22,.12]];
  c.beginPath(); pts.forEach((p, i) => { const x = ox + p[0] * s, y = oy + p[1] * s * 1.18; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }); c.closePath();
}
const mapTex = canvasTex(640, 512, (c, w, h) => {
  c.fillStyle = '#e6dcc0'; c.fillRect(0, 0, w, h);
  const r = rng(1111);
  for (let i = 0; i < 1600; i++) { c.fillStyle = r() > .5 ? 'rgba(150,128,86,.16)' : 'rgba(255,250,232,.25)'; c.fillRect(r() * w, r() * h, 2, 2); }
  c.strokeStyle = 'rgba(120,140,160,.45)'; c.lineWidth = 1;
  for (let x = 0; x <= w; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 0; y <= h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  germanyPath(c, 130, 36, 380); c.fillStyle = '#cdbd94'; c.fill(); c.strokeStyle = '#5c4a2c'; c.lineWidth = 4; c.stroke();
  c.strokeStyle = 'rgba(92,74,44,.55)'; c.lineWidth = 1.6;
  [[210,120,330,90],[330,90,420,180],[210,120,260,260],[260,260,420,300],[420,180,420,300],[260,260,330,420],[420,300,330,420],[180,330,260,260],[180,330,330,420]].forEach(l => { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
  c.strokeStyle = 'rgba(70,110,150,.8)'; c.lineWidth = 3;
  [[250,470,300,340,270,220,330,110],[470,470,430,330,470,210,420,90]].forEach(p => { c.beginPath(); c.moveTo(p[0], p[1]); c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); c.stroke(); });
  c.fillStyle = '#3a2e1c'; c.font = '700 34px Georgia, serif'; c.textAlign = 'center'; c.fillText('DEUTSCHLAND', w / 2, 486);
  c.font = '600 17px Georgia, serif';
  [['BERLIN', 452, 168], ['HAMBURG', 330, 104], ['MÜNCHEN', 372, 428], ['KÖLN', 196, 268], ['DRESDEN', 486, 268], ['STUTTGART', 262, 392]].forEach(t => { c.beginPath(); c.arc(t[1] - 8, t[2] - 5, 4, 0, TAU); c.fill(); c.textAlign = 'left'; c.fillText(t[0], t[1], t[2]); });
  c.strokeStyle = '#5c4a2c'; c.lineWidth = 3; c.beginPath(); c.arc(574, 74, 30, 0, TAU); c.stroke();
  c.fillStyle = '#5c4a2c'; c.beginPath(); c.moveTo(574, 48); c.lineTo(582, 74); c.lineTo(566, 74); c.closePath(); c.fill();
  c.font = '700 20px Georgia, serif'; c.textAlign = 'center'; c.fillText('N', 574, 40);
});
const certTex = canvasTex(512, 384, (c, w, h) => {
  c.fillStyle = '#f6efdc'; c.fillRect(0, 0, w, h);
  const r = rng(1212);
  for (let i = 0; i < 900; i++) { c.fillStyle = r() > .5 ? 'rgba(170,148,104,.14)' : 'rgba(255,255,248,.3)'; c.fillRect(r() * w, r() * h, 2, 2); }
  c.strokeStyle = '#7a6438'; c.lineWidth = 5; c.strokeRect(16, 16, w - 32, h - 32);
  c.lineWidth = 1.6; c.strokeRect(28, 28, w - 56, h - 56);
  c.fillStyle = '#33302a'; c.textAlign = 'center';
  c.font = '700 25px Georgia, serif'; c.fillText('BESCHEINIGUNG', w / 2, 72);
  c.font = 'italic 16px Georgia, serif'; c.fillText('Certificate', w / 2, 98);
  c.strokeStyle = '#7a6438'; c.lineWidth = 2; c.beginPath(); c.moveTo(150, 114); c.lineTo(w - 150, 114); c.stroke();
  c.fillStyle = '#3c382f'; c.font = '17px Georgia, serif';
  c.fillText('Hiermit wird bestätigt, dass der', w / 2, 146);
  c.font = '700 22px Georgia, serif'; c.fillText('Sgt. Nicholas Alkemade', w / 2, 180);
  c.font = '17px Georgia, serif';
  c.fillText('am 24. März 1944 aus etwa 5.500 m Höhe', w / 2, 212);
  c.fillText('ohne Fallschirm abgesprungen ist', w / 2, 238);
  c.fillText('und den Absturz überlebt hat.', w / 2, 264);
  c.textAlign = 'left'; c.font = '15px Georgia, serif'; c.fillText('24. März 1944', 52, 332);
  c.strokeStyle = '#2c3448'; c.lineWidth = 2.2; c.beginPath();
  c.moveTo(330, 330); c.bezierCurveTo(356, 306, 372, 342, 392, 322); c.bezierCurveTo(408, 306, 420, 336, 448, 324); c.stroke();
  c.beginPath(); c.moveTo(338, 344); c.lineTo(446, 344); c.stroke();
  const sx = 104, sy = 302;
  c.fillStyle = '#8e2f28'; c.beginPath();
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, rad = i % 2 ? 30 : 36; const x = sx + Math.cos(a) * rad, y = sy + Math.sin(a) * rad; if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); }
  c.closePath(); c.fill();
  c.strokeStyle = '#e8c9a0'; c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, 23, 0, TAU); c.stroke();
  c.fillStyle = '#f0dcb8'; c.font = '700 15px Georgia, serif'; c.textAlign = 'center'; c.fillText('1944', sx, sy + 5);
});
certTex.wrapS = certTex.wrapT = THREE.ClampToEdgeWrapping;
const roundelTex = canvasTex(256, 256, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  const ring = (rad, col) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, rad, 0, TAU); c.fill(); };
  ring(122, '#c8a83c'); ring(112, '#2e4a73'); ring(74, '#e8e2d2'); ring(38, '#b03a30');
  const r = rng(1313);
  for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(20,18,16,.5)'; c.fillRect(r() * w, r() * h, 2 + r() * 6, 1 + r() * 3); }
});
roundelTex.wrapS = roundelTex.wrapT = THREE.ClampToEdgeWrapping;
const packLabelTex = canvasTex(256, 160, (c, w, h) => {
  c.fillStyle = '#cbbfa0'; c.fillRect(0, 0, w, h);
  const r = rng(1414);
  for (let i = 0; i < 260; i++) { c.fillStyle = ['rgba(20,16,12,.75)', 'rgba(90,70,44,.6)', 'rgba(0,0,0,.9)'][i % 3]; c.fillRect(r() * w, r() * h, 2 + r() * 16, 1 + r() * 6); }
  c.fillStyle = '#2c261c'; c.textAlign = 'center'; c.font = '700 30px Arial, sans-serif';
  c.fillText('ALKEMADE', w / 2, 62);
  c.font = '700 19px Arial, sans-serif'; c.fillText('R.A.F.  •  1944', w / 2, 96);
  c.strokeStyle = '#4a3c26'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16);
  c.fillStyle = 'rgba(8,6,5,.88)'; c.beginPath(); c.arc(228, 138, 44, 0, TAU); c.fill();
  c.beginPath(); c.arc(18, 20, 30, 0, TAU); c.fill();
});
packLabelTex.wrapS = packLabelTex.wrapT = THREE.ClampToEdgeWrapping;
const pictureTex = canvasTex(384, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a8bdd2'); g.addColorStop(.6, '#d8c9a4'); g.addColorStop(1, '#7a7a52'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#f2dfae'; c.beginPath(); c.arc(306, 56, 26, 0, TAU); c.fill();
  c.fillStyle = '#5c6e7e'; c.beginPath(); c.moveTo(0, 168); c.lineTo(90, 84); c.lineTo(168, 150); c.lineTo(248, 70); c.lineTo(384, 172); c.lineTo(384, 256); c.lineTo(0, 256); c.closePath(); c.fill();
  c.fillStyle = '#eef2f6'; c.beginPath(); c.moveTo(226, 92); c.lineTo(248, 70); c.lineTo(272, 94); c.lineTo(258, 88); c.lineTo(246, 98); c.lineTo(236, 86); c.closePath(); c.fill();
  c.fillStyle = '#43543c'; for (let i = 0; i < 26; i++) { const x = 8 + i * 15, y = 196 + (i % 4) * 12; c.beginPath(); c.moveTo(x, y - 34); c.lineTo(x + 9, y); c.lineTo(x - 9, y); c.closePath(); c.fill(); }
  c.fillStyle = 'rgba(70,60,40,.35)'; c.fillRect(0, 226, w, 30);
});
pictureTex.wrapS = pictureTex.wrapT = THREE.ClampToEdgeWrapping;
const paperTex = canvasTex(256, 320, (c, w, h) => {
  c.fillStyle = '#f2ead2'; c.fillRect(0, 0, w, h);
  const r = rng(1515);
  c.fillStyle = '#8e2f28'; c.fillRect(24, 22, 74, 7);
  for (let y = 56; y < h - 30; y += 17) { c.fillStyle = 'rgba(52,50,46,.75)'; c.fillRect(24, y, w - 48 - r() * 70, 3.4); }
  c.strokeStyle = 'rgba(120,100,64,.6)'; c.strokeRect(10, 10, w - 20, h - 20);
});
paperTex.wrapS = paperTex.wrapT = THREE.ClampToEdgeWrapping;
const snowMat = MAT(0xffffff, { map: snowTex, roughness: .94, metalness: 0 });
const snowFlatMat = MAT(0xe9f1fb, { roughness: .95, metalness: 0 });
const snowShadowMat = MAT(0xb9cde8, { roughness: .96, metalness: 0 });
const snowDeepMat = MAT(0x93aed2, { roughness: .97, metalness: 0 });
const barkMat = MAT(0xffffff, { map: barkTex, roughness: .98, metalness: 0 });
const trunkDarkMat = MAT(0x3a2818, { roughness: .98, metalness: 0 });
const needleMats = [0xffffff, 0xd8e4da, 0xb9cdc0, 0xe6efe6].map(tint => MAT(tint, { map: needleTex, roughness: .95, metalness: 0, flatShading: true }));
const pineSolidMats = [MAT(0x1d4038, { roughness: .95, flatShading: true }), MAT(0x26503f, { roughness: .95, flatShading: true }), MAT(0x16332e, { roughness: .95, flatShading: true }), MAT(0x2c5a44, { roughness: .95, flatShading: true })];
const rockMat = MAT(0x6a7078, { roughness: .97, flatShading: true });
const rockDarkMat = MAT(0x4c5158, { roughness: .97, flatShading: true });
const ashMat = MAT(0xffffff, { map: ashTex, roughness: .99, metalness: 0 });
const charMat = MAT(0xffffff, { map: charTex, roughness: .92, metalness: .18 });
const charFlatMat = MAT(0x1c1917, { roughness: .94, metalness: .12, flatShading: true });
const burntOliveMat = MAT(0x3d3a2c, { map: charTex, roughness: .9, metalness: .2 });
const burntMetalMat = MAT(0x4a4440, { map: charTex, roughness: .62, metalness: .55 });
const rustMat = MAT(0x6e4630, { map: charTex, roughness: .9, metalness: .25 });
const oliveMat = MAT(0x4c5537, { roughness: .85, metalness: .15 });
const metalMat = MAT(0x6d7683, { roughness: .45, metalness: .7 });
const metalDarkMat = MAT(0x3c434e, { roughness: .5, metalness: .65 });
const brassMat = MAT(0xb08a3e, { roughness: .35, metalness: .8 });
const plasterMat = MAT(0xffffff, { map: plasterTex, roughness: .96, metalness: 0 });
const wainscotMat = MAT(0x5c4630, { map: darkWoodTex, roughness: .85, metalness: 0 });
const woodMat = MAT(0xffffff, { map: woodTex, roughness: .82, metalness: 0 });
const darkWoodMat = MAT(0xffffff, { map: darkWoodTex, roughness: .8, metalness: 0 });
const deskWoodMat = MAT(0x8a6a48, { map: darkWoodTex, roughness: .68, metalness: .04 });
const paperMat = MAT(0xf6efdc, { roughness: .92, metalness: 0 });
const paperPrintMat = MAT(0xffffff, { map: paperTex, roughness: .92, metalness: 0 });
const leatherMat = MAT(0x6b4426, { roughness: .78, metalness: .02 });
const germanMat = MAT(0x4a4f42, { roughness: .88, metalness: .08 });
function tubeBetween(parent, ax, ay, az, bx, by, bz, rad, mat) {
  const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz);
  const len = a.distanceTo(b);
  const m = cyl(parent, rad, rad, len, 7, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, mat, { cast: false });
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return m;
}
function makePine(parent, x, z, height, lean, snowAmt, seed, matIdx) {
  const r = rng(seed);
  const g = grp(parent, x, 0, z);
  g.rotation.z = lean;
  g.rotation.y = r() * TAU;
  const trunkH = height * .34;
  cyl(g, .07 + height * .008, .13 + height * .014, trunkH + .8, 8, 0, (trunkH + .8) / 2 - .2, 0, barkMat);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + r() * .7; cone(g, .16, .62, 6, Math.cos(a) * .2, .1, Math.sin(a) * .2, trunkDarkMat, { rx: Math.sin(a) * .8, rz: -Math.cos(a) * .8 }); }
  const tiers = 5 + Math.floor(r() * 3);
  const baseR = height * .30;
  for (let i = 0; i < tiers; i++) {
    const u = i / Math.max(1, tiers - 1);
    const y = trunkH + u * (height - trunkH) * .88;
    const rad = baseR * (1 - u * .78) * (0.9 + r() * .2);
    const th = height * .30 * (1 - u * .35);
    cone(g, rad, th, 9, (r() - .5) * .12, y + th * .32, (r() - .5) * .12, needleMats[(matIdx + i) % needleMats.length], { ry: r() * TAU });
    if (snowAmt > .12) cone(g, rad * .82, th * .52, 9, (r() - .5) * .1, y + th * .52, (r() - .5) * .1, snowFlatMat, { ry: r() * TAU, sx: 1, sy: .55 + snowAmt * .4, sz: 1 });
    const skirt = 4 + Math.floor(r() * 3);
    for (let k = 0; k < skirt; k++) {
      const a = k / skirt * TAU + r() * .8;
      const bx = Math.cos(a) * rad * .78, bz = Math.sin(a) * rad * .78;
      cone(g, rad * .34, rad * .95, 7, bx, y + th * .1, bz, pineSolidMats[(matIdx + k) % 4], { rx: Math.sin(a) * 1.25, rz: -Math.cos(a) * 1.25 });
      if (r() < snowAmt) sph(g, rad * .3, bx * 1.04, y + th * .22, bz * 1.04, snowFlatMat, { sx: 1.25, sy: .32, sz: .8, ry: a, seg: 10 });
    }
  }
  cone(g, baseR * .22, height * .2, 8, 0, height + height * .05, 0, needleMats[matIdx % needleMats.length]);
  if (snowAmt > .2) sph(g, baseR * .2, .04, height + height * .1, 0, snowFlatMat, { sx: 1, sy: .5, sz: 1, seg: 10 });
  sph(g, baseR * .95, 0, -.06, 0, snowFlatMat, { sx: 1.3, sy: .16, sz: 1.3, seg: 14, cast: false });
  return g;
}
function makeBush(parent, x, z, s, seed) {
  const r = rng(seed);
  const g = grp(parent, x, 0, z);
  g.rotation.y = r() * TAU;
  const blobs = 5 + Math.floor(r() * 4);
  for (let i = 0; i < blobs; i++) {
    const a = i / blobs * TAU + r() * .9, d = (i === 0 ? 0 : .3 + r() * .4) * s;
    const bx = Math.cos(a) * d, bz = Math.sin(a) * d, by = (.3 + r() * .34) * s, br = (.34 + r() * .3) * s;
    sph(g, br, bx, by, bz, pineSolidMats[i % 4], { sx: 1.15, sy: .78, sz: 1, seg: 10 });
    sph(g, br * .82, bx + .05 * s, by + br * .52, bz, snowFlatMat, { sx: 1.1, sy: .34, sz: .95, seg: 10 });
    for (let k = 0; k < 3; k++) { const ta = r() * TAU; tubeBetween(g, bx, by, bz, bx + Math.cos(ta) * br * 1.25, by + br * (.5 + r() * .6), bz + Math.sin(ta) * br * 1.25, .016 * s, trunkDarkMat); }
  }
  sph(g, .62 * s, 0, -.04, 0, snowFlatMat, { sx: 1.35, sy: .15, sz: 1.2, seg: 12, cast: false });
  return g;
}
function makeRock(parent, x, z, s, seed, snowy) {
  const r = rng(seed);
  const g = grp(parent, x, 0, z);
  g.rotation.y = r() * TAU;
  const main = sph(g, s, 0, s * .42, 0, r() > .5 ? rockMat : rockDarkMat, { sx: 1.25, sy: .72, sz: .95, seg: 9 });
  main.rotation.set(r() * .4 - .2, r() * TAU, r() * .4 - .2);
  sph(g, s * .58, s * .8, s * .26, s * .3, rockDarkMat, { sx: 1.1, sy: .7, sz: .9, seg: 8 });
  sph(g, s * .42, -s * .75, s * .2, -s * .35, rockMat, { sx: 1, sy: .68, sz: 1.1, seg: 8 });
  if (snowy) {
    sph(g, s * .86, .02, s * .86, 0, snowFlatMat, { sx: 1.2, sy: .3, sz: .9, seg: 10 });
    sph(g, s * .44, s * .8, s * .56, s * .3, snowFlatMat, { sx: 1.05, sy: .3, sz: .85, seg: 9 });
  }
  sph(g, s * 1.15, 0, -.05, 0, snowFlatMat, { sx: 1.4, sy: .14, sz: 1.2, seg: 12, cast: false });
  return g;
}
const gndForest = grp(scene, STAGE.GND, 0, 0, 'forest');
gndForest.visible = false;
cyl(gndForest, 19, 19.6, .22, 56, 0, -.11, -2, snowMat, { cast: false });
cyl(gndForest, 13.5, 14, .1, 48, 0, -.03, -1, MAT(0xf2f6fc, { map: snowTex, roughness: .95 }), { cast: false });
const gndApron = pln(gndForest, 46, 30, 0, -.16, -6, snowShadowMat, { rx: -Math.PI / 2, cast: false });
gndApron.receiveShadow = true;
const gndDrifts = [
  [10.18, -7.37, 2.17, 0.13, 0.96],
  [4.63, -3.41, 2.08, 0.26, 1.36],
  [-4.27, -3.10, 2.09, 0.23, 2.05],
  [-3.68, -9.21, 1.89, 0.22, 3.12],
  [-4.46, -6.50, 1.86, 0.11, 0.02],
  [-3.65, -8.45, 1.35, 0.18, 1.23],
  [7.38, -6.26, 1.95, 0.15, 2.76],
  [-10.54, -3.99, 1.57, 0.10, 0.13],
  [3.28, 2.81, 1.57, 0.21, 2.34],
  [-3.02, -0.66, 1.59, 0.18, 0.86],
  [5.65, -4.64, 2.48, 0.26, 1.08],
  [-8.96, -8.71, 0.80, 0.22, 2.93],
  [13.99, -1.78, 2.25, 0.12, 0.74],
  [-1.77, 3.09, 1.75, 0.13, 2.79],
  [1.12, -0.31, 1.90, 0.28, 1.88],
  [-13.41, -7.02, 1.44, 0.17, 0.28],
  [-8.83, -2.56, 1.65, 0.16, 0.59],
  [6.79, -8.30, 1.10, 0.26, 1.47],
  [12.97, -3.50, 1.70, 0.29, 1.51],
  [6.18, -6.40, 2.45, 0.14, 0.19],
  [13.75, -0.36, 1.59, 0.13, 1.50],
  [9.68, 1.52, 1.17, 0.21, 0.17],
  [5.84, -5.75, 1.99, 0.30, 1.00],
  [-9.86, -1.71, 1.08, 0.27, 0.88],
  [5.70, 1.84, 1.16, 0.28, 0.80],
  [-5.92, 3.05, 1.78, 0.11, 1.42],
  [-8.13, -9.10, 2.14, 0.23, 1.47],
  [-6.54, 1.87, 0.86, 0.16, 2.17],
  [12.24, -1.97, 1.64, 0.21, 2.65],
  [4.43, 4.49, 1.80, 0.24, 2.69],
  [8.21, -6.50, 2.43, 0.29, 2.32],
  [-1.94, -4.65, 1.97, 0.16, 0.25],
  [0.48, -9.85, 2.28, 0.27, 0.81],
  [9.91, -8.00, 1.68, 0.24, 0.18],
  [13.47, -9.62, 1.77, 0.11, 2.44],
  [-9.73, 1.94, 1.22, 0.22, 1.29],
  [0.13, -3.74, 2.50, 0.23, 0.63],
  [-2.89, 2.37, 0.99, 0.27, 2.56],
  [-2.67, -8.59, 1.78, 0.26, 1.42],
  [11.20, -2.18, 1.65, 0.13, 1.31],
  [-0.26, 1.95, 1.63, 0.12, 2.14],
  [-12.42, -0.00, 1.52, 0.29, 2.70],
  [-2.16, 0.16, 1.13, 0.29, 2.16],
  [-4.35, 4.03, 1.29, 0.14, 0.45],
  [-11.06, 3.49, 2.09, 0.29, 1.74],
  [7.94, -5.05, 2.13, 0.12, 0.03],
  [-4.68, 3.31, 2.30, 0.11, 2.16],
  [14.00, -2.49, 1.81, 0.26, 1.16],
  [-3.49, -3.52, 1.72, 0.13, 3.10],
  [5.89, -2.58, 0.89, 0.18, 1.43],
  [-12.14, -4.65, 2.10, 0.23, 1.57],
  [-13.33, 2.41, 2.03, 0.26, 1.67],
];
gndDrifts.forEach((d, i) => {
  sph(gndForest, d[2], d[0], -d[2] * d[3] * .55, d[1], i % 5 === 0 ? snowShadowMat : snowFlatMat, { sx: 1.45, sy: d[3], sz: .95, ry: d[4], seg: 16, cast: false });
  if (i % 3 === 0) sph(gndForest, d[2] * .55, d[0] + d[2] * .7, -d[2] * d[3] * .4, d[1] + .3, snowFlatMat, { sx: 1.3, sy: d[3] * .8, sz: .9, ry: d[4] + .6, seg: 12, cast: false });
});
for (let i = 0; i < 26; i++) {
  const a = i / 26 * TAU, rr = 15.5 + (i % 4) * 1.1;
  sph(gndForest, 2.2 + (i % 5) * .5, Math.cos(a) * rr, -.5, -2 + Math.sin(a) * rr * .62, snowShadowMat, { sx: 1.6, sy: .34, sz: 1, ry: a, seg: 14, cast: false });
}
const heroPine = grp(gndForest, -2, 0, -1.2, 'heroPine');
const heroBranches = [];
const heroFallPieces = [];
const heroSnowClumps = [];
for (let i = 0; i < 9; i++) {
  const u = i / 8, y0 = i * 1.18, segH = 1.34;
  const rb = .52 - u * .36, rt = .52 - (i + 1) / 8 * .36;
  const leanX = Math.sin(i * .9) * .05 * u;
  cyl(heroPine, rt, rb, segH, 11, leanX, y0 + segH / 2 - .12, Math.cos(i * .7) * .03 * u, barkMat, { rz: Math.sin(i * 1.3) * .018 });
  tor(heroPine, rb * .98, .035, leanX, y0 + .1, 0, trunkDarkMat, { rx: Math.PI / 2, sx: 1, sy: 1, sz: .7 });
}
cone(heroPine, .1, 1.5, 9, .03, 10.9, 0, barkMat);
for (let i = 0; i < 7; i++) {
  const a = i / 7 * TAU + .4;
  cone(heroPine, .3, 1.5, 7, Math.cos(a) * .55, .18, Math.sin(a) * .55, barkMat, { rx: Math.sin(a) * 1.05, rz: -Math.cos(a) * 1.05 });
  sph(heroPine, .34, Math.cos(a) * .95, .1, Math.sin(a) * .95, snowFlatMat, { sx: 1.3, sy: .4, sz: .9, ry: a, seg: 10 });
}
sph(heroPine, 1.5, 0, -.08, 0, snowFlatMat, { sx: 1.4, sy: .18, sz: 1.25, seg: 16, cast: false });
for (let i = 0; i < 16; i++) {
  const a = i / 16 * TAU, rr = 1.15 + (i % 3) * .3;
  cone(heroPine, .09, .5 + (i % 4) * .1, 6, Math.cos(a) * rr, .14, Math.sin(a) * rr, pineSolidMats[i % 4], { rx: Math.sin(a) * 1.3, rz: -Math.cos(a) * 1.3 });
}
function heroBranch(tier, idx, count, y, len, angle) {
  const bg = grp(heroPine, Math.sin(tier * .9) * .05 * tier / 13, y, 0);
  bg.rotation.order = 'YXZ';
  bg.rotation.y = angle;
  const droop = .16 + tier * .012;
  const arm = cyl(bg, .028, .085 - tier * .0035, len, 7, len / 2, -droop * len * .4, 0, barkMat, { rz: -Math.PI / 2 - droop });
  arm.castShadow = true;
  const twigs = 4 + (tier % 3);
  for (let k = 0; k < twigs; k++) {
    const u = .34 + k / twigs * .62, tx = len * u, ty = -droop * len * u * .8;
    const side = k % 2 === 0 ? 1 : -1;
    tubeBetween(bg, tx, ty, 0, tx + len * .2, ty + .06, side * len * .24, .018, trunkDarkMat);
    cone(bg, .3 - tier * .011, len * .52, 8, tx + len * .13, ty + .02, side * len * .13, needleMats[(tier + k) % 4], { rz: -1.72, ry: side * .5 });
    cone(bg, .24 - tier * .009, len * .44, 8, tx + len * .1, ty - .1, side * len * .05, pineSolidMats[(tier + k + 1) % 4], { rz: -1.95, ry: side * .3 });
    if ((tier + k) % 2 === 0) sph(bg, .3 - tier * .01, tx + len * .12, ty + .17, side * len * .12, snowFlatMat, { sx: 1.5, sy: .34, sz: .85, ry: side * .4, seg: 10 });
  }
  cone(bg, .34 - tier * .013, len * .62, 9, len * .78, -droop * len * .62, 0, needleMats[tier % 4], { rz: -1.68 });
  cone(bg, .26 - tier * .01, len * .5, 8, len * .66, -droop * len * .5 - .16, .1, pineSolidMats[(tier + 2) % 4], { rz: -1.9 });
  sph(bg, .36 - tier * .012, len * .74, -droop * len * .55 + .2, 0, snowFlatMat, { sx: 1.6, sy: .36, sz: .95, seg: 11 });
  sph(bg, .24 - tier * .008, len * .45, -droop * len * .36 + .15, -.12, snowFlatMat, { sx: 1.4, sy: .32, sz: .8, seg: 10 });
  for (let k = 0; k < 3; k++) cone(bg, .045, .3, 6, len * (.5 + k * .18), -droop * len * (.4 + k * .15) - .24, (k - 1) * .16, MAT(0x5c4026, { roughness: .9 }), { rx: Math.PI });
  const facing = Math.cos(angle) * .6 - Math.sin(angle) * .8;
  const entry = { grp: bg, tier, idx, angle, len, y, baseRz: 0, bendAmp: .1 + Math.max(0, facing) * .22 + (tier > 3 && tier < 11 ? .08 : 0), phase: tier * 1.7 + idx * 2.3 };
  heroBranches.push(entry);
  return entry;
}
for (let tier = 0; tier < 14; tier++) {
  const u = tier / 13;
  const y = 1.75 + tier * .64;
  const len = 3.1 - u * 2.15;
  const count = tier < 4 ? 7 : tier < 10 ? 6 : 5;
  for (let i = 0; i < count; i++) heroBranch(tier, i, count, y, len * (0.88 + ((tier * 7 + i * 13) % 5) * .06), i / count * TAU + tier * .47);
  cone(heroPine, len * .42, 1.05 - u * .4, 10, 0, y + .34, 0, needleMats[tier % 4], { ry: tier * .8 });
  if (tier % 2 === 0) cone(heroPine, len * .33, .5, 10, 0, y + .52, 0, snowFlatMat, { ry: tier * .8 + .3, sy: .6 });
}
cone(heroPine, .42, 1.7, 9, .04, 11.15, 0, needleMats[1]);
sph(heroPine, .3, .08, 11.5, 0, snowFlatMat, { sx: 1, sy: .55, sz: 1, seg: 10 });
cone(heroPine, .2, 1.0, 8, .05, 11.95, 0, pineSolidMats[0]);
sph(heroPine, .16, .07, 12.28, 0, snowFlatMat, { sx: 1, sy: .6, sz: 1, seg: 9 });
const snapSpecs = [[9, .5], [8, .9], [7, .3], [6, 1.15], [5, .65], [4, 1.4], [3, .8]];
snapSpecs.forEach((sp, i) => {
  const tier = sp[0], angle = sp[1];
  const y = 1.75 + tier * .64, len = (3.1 - tier / 13 * 2.15) * .62;
  const px = Math.cos(angle) * len * .8, pz = -Math.sin(angle) * len * .8;
  const piece = grp(heroPine, px, y - .2, pz);
  piece.rotation.order = 'YXZ';
  cyl(piece, .02, .05, len, 7, len / 2 - len * .3, 0, 0, barkMat, { rz: -Math.PI / 2 - .12 });
  cone(piece, .3, len * .8, 8, len * .28, -.05, .08, needleMats[i % 4], { rz: -1.7 });
  cone(piece, .22, len * .62, 8, len * .1, -.16, -.12, pineSolidMats[(i + 1) % 4], { rz: -1.92 });
  sph(piece, .3, len * .26, .16, .05, snowFlatMat, { sx: 1.5, sy: .34, sz: .9, seg: 10 });
  sph(piece, .2, -len * .12, .1, -.08, snowFlatMat, { sx: 1.3, sy: .3, sz: .8, seg: 9 });
  cone(piece, .07, .34, 6, len * .44, -.3, .14, trunkDarkMat, { rx: Math.PI });
  piece.visible = false;
  heroFallPieces.push({ grp: piece, x: px, y: y - .2, z: pz, angle, start: 58.72 + i * .2, restRz: -.16 - i * .05, drift: .5 + i * .14 });
});
for (let i = 0; i < 30; i++) {
  const tier = 3 + (i % 9), angle = i * 2.39996;
  const y = 1.9 + tier * .62, rr = .8 + (i % 5) * .34;
  const clump = sph(heroPine, .13 + (i % 4) * .035, Math.cos(angle) * rr, y, -Math.sin(angle) * rr, snowFlatMat, { sx: 1.25, sy: .72, sz: 1, seg: 9 });
  clump.visible = false;
  heroSnowClumps.push({ mesh: clump, x: Math.cos(angle) * rr, y, z: -Math.sin(angle) * rr, start: 58.55 + (i % 10) * .16, drift: .24 + (i % 4) * .1, angle });
}
const gndPineRows = [
  [-10.44, -4.49, 6.63, 0.014, 0.43, 1000, 0],
  [-8.47, -7.31, 7.18, -0.024, 0.77, 1017, 1],
  [-7.75, -10.16, 7.52, -0.038, 0.99, 1034, 2],
  [-7.04, -5.23, 6.34, -0.004, 0.70, 1051, 3],
  [-2.91, -9.32, 8.09, -0.033, 0.36, 1068, 0],
  [4.14, -10.68, 8.21, -0.022, 0.83, 1085, 1],
  [8.34, -5.19, 7.25, 0.020, 0.49, 1102, 2],
  [14.18, -6.99, 7.78, -0.019, 0.85, 1119, 3],
  [6.90, -10.47, 8.05, -0.038, 0.59, 1136, 0],
  [-9.00, -3.71, 6.37, -0.020, 0.68, 1153, 1],
  [5.41, -7.71, 6.93, 0.040, 0.37, 1170, 2],
  [0.78, -12.49, 8.22, 0.020, 0.99, 1187, 3],
  [11.94, -4.42, 5.58, -0.040, 0.49, 1204, 0],
  [14.08, -6.80, 7.61, 0.001, 0.37, 1221, 1],
  [-13.40, -12.65, 9.53, -0.007, 0.45, 1238, 2],
  [10.08, -4.25, 6.85, 0.003, 0.49, 1255, 3],
  [-9.66, -9.10, 6.98, 0.043, 0.97, 1272, 0],
  [5.66, -11.03, 10.40, 0.028, 0.59, 1289, 1],
  [-8.67, -5.05, 7.55, -0.012, 0.55, 1306, 2],
  [-6.37, -7.52, 6.98, 0.033, 0.65, 1323, 3],
  [0.57, -12.51, 8.18, -0.043, 0.67, 1340, 0],
  [-5.20, -4.70, 5.78, -0.039, 0.86, 1357, 1],
  [7.34, -6.89, 6.72, -0.019, 0.72, 1374, 2],
  [2.38, -11.03, 10.48, -0.045, 0.43, 1391, 3],
  [-11.97, -4.10, 5.43, 0.041, 0.67, 1408, 0],
  [-2.43, -8.60, 7.13, -0.020, 0.50, 1425, 1],
  [0.25, -10.04, 8.50, -0.032, 0.87, 1442, 2],
  [9.37, -3.80, 6.73, -0.019, 0.54, 1459, 3],
  [-1.46, -6.45, 9.00, -0.044, 0.63, 1476, 0],
  [12.62, -12.73, 10.26, 0.038, 0.89, 1493, 1],
  [-9.75, -5.20, 7.49, 0.006, 0.98, 1510, 2],
  [-4.67, -7.53, 9.15, -0.011, 0.98, 1527, 3],
  [-10.53, -10.18, 8.75, 0.032, 0.74, 1544, 0],
  [-12.11, -4.41, 7.40, -0.043, 0.90, 1561, 1],
  [-10.92, -9.02, 8.03, 0.031, 0.52, 1578, 2],
  [16.64, -10.82, 7.71, 0.002, 0.88, 1595, 3],
  [12.99, -4.60, 6.21, -0.010, 0.69, 1612, 0],
  [-11.56, -8.53, 8.57, -0.037, 0.79, 1629, 1],
  [16.78, -13.35, 9.67, 0.014, 0.97, 1646, 2],
  [3.48, -3.31, 6.48, -0.009, 0.71, 1663, 3],
  [10.87, -6.93, 8.65, -0.032, 0.41, 1680, 0],
  [-7.92, -10.85, 9.74, -0.029, 0.37, 1697, 1],
  [3.84, -3.63, 6.18, -0.011, 0.45, 1714, 2],
  [-0.75, -7.07, 8.16, 0.013, 0.46, 1731, 3],
  [8.48, -12.49, 8.30, -0.022, 0.86, 1748, 0],
  [-7.51, -4.09, 6.31, 0.003, 0.77, 1765, 1],
  [5.75, -8.63, 8.11, -0.020, 0.42, 1782, 2],
  [-14.81, -11.61, 10.12, 0.002, 0.75, 1799, 3],
  [2.57, -4.53, 7.47, -0.005, 0.95, 1816, 0],
  [-6.98, -9.36, 8.87, -0.041, 0.55, 1833, 1],
  [13.11, -11.99, 9.03, -0.039, 0.49, 1850, 2],
  [-9.01, -4.86, 7.58, 0.015, 0.36, 1867, 3],
];
gndPineRows.forEach(p => makePine(gndForest, p[0], p[1], p[2], p[3], p[4], p[5], p[6]));
makePine(gndForest, -6.4, -2.2, 7.8, .03, .9, 7771, 1);
makePine(gndForest, 6.8, -2.8, 8.6, -.025, .85, 7772, 2);
makePine(gndForest, -9.6, -.6, 6.2, .05, .7, 7773, 0);
makePine(gndForest, 10.2, -.4, 6.8, -.04, .75, 7774, 3);
makePine(gndForest, 4.6, -4.6, 9.4, .015, .95, 7775, 1);
makePine(gndForest, -5.2, -5.4, 9.0, -.02, .9, 7776, 2);
const gndBushRows = [
  [-3.20, 3.37, 1.66, 2000],
  [2.76, -0.52, 1.18, 2023],
  [7.43, 1.39, 1.42, 2046],
  [-6.38, 3.25, 1.21, 2069],
  [8.16, -2.05, 1.24, 2092],
  [-7.84, -3.15, 1.17, 2115],
  [4.97, -6.09, 1.50, 2138],
  [-9.49, -5.83, 1.30, 2161],
  [11.39, 1.59, 1.55, 2184],
  [-1.20, 0.63, 1.60, 2207],
  [4.00, -2.88, 0.78, 2230],
  [-1.12, 2.07, 0.78, 2253],
  [-7.25, -5.42, 1.59, 2276],
  [10.99, -1.52, 1.06, 2299],
  [-6.56, 0.07, 0.84, 2322],
  [-10.43, -4.15, 1.57, 2345],
  [-9.95, -6.76, 1.00, 2368],
  [-3.89, -5.46, 0.70, 2391],
  [-1.87, -6.66, 1.22, 2414],
  [-1.42, -6.39, 1.46, 2437],
  [-8.68, 0.60, 1.57, 2460],
  [-0.90, -5.77, 1.04, 2483],
];
const gndRockRows = [
  [-10.19, 2.77, 0.31, 3000],
  [7.36, 2.00, 0.66, 3029],
  [4.55, -0.77, 0.43, 3058],
  [-10.56, -5.84, 0.43, 3087],
  [0.15, 0.14, 0.34, 3116],
  [11.59, 0.67, 0.76, 3145],
  [-9.18, 1.61, 0.82, 3174],
  [0.79, -3.20, 0.53, 3203],
  [-8.09, -1.64, 0.64, 3232],
  [5.47, 0.51, 0.32, 3261],
  [4.62, 2.57, 0.50, 3290],
  [11.04, 0.12, 0.31, 3319],
  [-12.09, 0.15, 0.51, 3348],
  [-7.11, -1.12, 0.42, 3377],
  [10.49, -2.71, 0.65, 3406],
  [8.23, 1.88, 0.66, 3435],
  [3.86, -0.51, 0.81, 3464],
  [10.40, -6.07, 0.32, 3493],
  [-1.86, -1.13, 0.37, 3522],
  [1.98, -1.80, 0.28, 3551],
  [-7.20, -4.65, 0.58, 3580],
  [6.88, 3.20, 0.55, 3609],
  [-11.23, -1.67, 0.32, 3638],
  [-9.96, -5.27, 0.30, 3667],
];
gndBushRows.forEach(b => makeBush(gndForest, b[0], b[1], b[2], b[3]));
gndRockRows.forEach(rk => makeRock(gndForest, rk[0], rk[1], rk[2], rk[3], true));
const fallenLog = grp(gndForest, -5.6, 0, 1.9);
fallenLog.rotation.y = .62;
cyl(fallenLog, .3, .38, 4.6, 11, 0, .34, 0, barkMat, { rz: Math.PI / 2 });
cyl(fallenLog, .3, .3, .07, 14, 2.33, .34, 0, MAT(0xc9a876, { map: woodTex, roughness: .9 }), { rz: Math.PI / 2 });
cyl(fallenLog, .38, .38, .07, 14, -2.33, .34, 0, MAT(0xb89468, { map: woodTex, roughness: .9 }), { rz: Math.PI / 2 });
tor(fallenLog, .17, .022, 2.37, .34, 0, trunkDarkMat, { ry: Math.PI / 2 });
tor(fallenLog, .09, .018, 2.37, .34, 0, trunkDarkMat, { ry: Math.PI / 2 });
sph(fallenLog, .5, -.9, .62, 0, snowFlatMat, { sx: 2.6, sy: .34, sz: .95, seg: 12 });
sph(fallenLog, .42, 1.15, .6, .06, snowFlatMat, { sx: 2.1, sy: .3, sz: .9, seg: 12 });
for (let i = 0; i < 5; i++) tubeBetween(fallenLog, -1.7 + i * .85, .5, 0, -1.5 + i * .85, 1.05 + (i % 2) * .2, (i % 2 ? .34 : -.3), .035, trunkDarkMat);
for (let i = 0; i < 6; i++) cone(fallenLog, .16, .55, 7, -1.8 + i * .72, .72, (i % 2 ? .2 : -.18), pineSolidMats[i % 4], { rz: .7, rx: i % 2 ? .5 : -.5 });
sph(fallenLog, 1.1, 0, -.06, 0, snowFlatMat, { sx: 2.5, sy: .15, sz: 1.1, seg: 14, cast: false });
const stump = grp(gndForest, 5.9, 0, 2.4);
cyl(stump, .42, .52, .72, 12, 0, .36, 0, barkMat);
cyl(stump, .42, .42, .06, 16, 0, .74, 0, MAT(0xc9a876, { map: woodTex, roughness: .9 }));
tor(stump, .26, .02, 0, .78, 0, trunkDarkMat, { rx: Math.PI / 2 });
tor(stump, .14, .016, 0, .78, 0, trunkDarkMat, { rx: Math.PI / 2 });
sph(stump, .4, .08, .82, 0, snowFlatMat, { sx: 1.05, sy: .3, sz: .95, seg: 11 });
for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .5; cone(stump, .13, .8, 6, Math.cos(a) * .5, .12, Math.sin(a) * .5, barkMat, { rx: Math.sin(a) * 1.1, rz: -Math.cos(a) * 1.1 }); }
const gndFootprints = [
  [2.10, 0.24, -0.38, 0.90],
  [2.48, 0.46, -0.14, 0.89],
  [2.86, 0.03, -0.38, 1.00],
  [3.24, 0.25, -0.14, 0.94],
  [3.62, -0.18, -0.38, 1.09],
  [4.00, 0.04, -0.14, 1.02],
  [4.38, -0.38, -0.38, 1.08],
  [4.76, -0.17, -0.14, 0.97],
  [5.14, -0.59, -0.38, 0.89],
  [5.52, -0.38, -0.14, 0.90],
  [5.90, -0.80, -0.38, 1.06],
  [6.28, -0.58, -0.14, 0.87],
  [6.66, -1.01, -0.38, 1.00],
  [7.04, -0.79, -0.14, 0.99],
  [7.42, -1.22, -0.38, 0.95],
  [7.80, -1.00, -0.14, 0.88],
  [8.18, -1.42, -0.38, 0.94],
  [8.56, -1.21, -0.14, 1.01],
  [8.94, -1.63, -0.38, 0.87],
  [9.32, -1.42, -0.14, 1.08],
  [9.70, -1.84, -0.38, 1.09],
  [10.08, -1.62, -0.14, 0.87],
  [10.46, -2.05, -0.38, 0.92],
  [10.84, -1.83, -0.14, 0.97],
  [11.22, -2.26, -0.38, 0.91],
  [11.60, -2.04, -0.14, 1.08],
];
gndFootprints.forEach((p, i) => {
  sph(gndForest, .17 * p[3], p[0], .012, p[1], snowDeepMat, { sx: 1.7, sy: .1, sz: .82, ry: p[2], seg: 12, cast: false });
  sph(gndForest, .11 * p[3], p[0] + .2, .03, p[1] + .1, snowFlatMat, { sx: 1.4, sy: .22, sz: .8, ry: p[2], seg: 10, cast: false });
  if (i % 4 === 0) sph(gndForest, .07, p[0] - .24, .02, p[1] - .12, snowShadowMat, { sx: 1.3, sy: .18, sz: .8, seg: 8, cast: false });
});
for (let i = 0; i < 11; i++) {
  const fx = 7.6 + i * .92, fz = -4.9 - i * .34;
  const post = grp(gndForest, fx, 0, fz);
  post.rotation.z = (i % 3 - 1) * .045;
  post.rotation.y = -.35;
  box(post, .13, 1.24, .13, 0, .56, 0, darkWoodMat, { ink: true });
  cone(post, .13, .2, 4, 0, 1.26, 0, darkWoodMat, { ry: Math.PI / 4 });
  sph(post, .13, 0, 1.38, 0, snowFlatMat, { sx: 1.1, sy: .45, sz: 1.1, seg: 9 });
  sph(post, .3, 0, -.03, 0, snowFlatMat, { sx: 1.25, sy: .2, sz: 1.1, seg: 10, cast: false });
  if (i < 10) {
    tubeBetween(gndForest, fx, .98, fz, fx + .92, .95 - (i % 2) * .05, fz - .34, .045, woodMat);
    tubeBetween(gndForest, fx, .58, fz, fx + .92, .55 + (i % 2) * .04, fz - .34, .04, darkWoodMat);
    sph(gndForest, .16, fx + .46, 1.04, fz - .17, snowFlatMat, { sx: 2.6, sy: .3, sz: .8, ry: -.35, seg: 9 });
  }
}
for (let i = 0; i < 8; i++) {
  const fx = -12.4 + i * .95, fz = -5.6 + i * .22;
  box(gndForest, .12, 1.1, .12, fx, .5, fz, darkWoodMat, { rz: (i % 2 ? .05 : -.04), ry: .24, ink: true });
  sph(gndForest, .12, fx, 1.08, fz, snowFlatMat, { sx: 1.1, sy: .45, sz: 1.1, seg: 9 });
  if (i < 7) { tubeBetween(gndForest, fx, .86, fz, fx + .95, .83, fz + .22, .04, woodMat); tubeBetween(gndForest, fx, .5, fz, fx + .95, .52, fz + .22, .036, darkWoodMat); }
}
const gndHills = grp(gndForest, 0, 0, -17);
[[-15, 1.2, 9, 3.4], [-6, 1.8, 11, 4.4], [3.5, 1.5, 10, 3.9], [12.5, 1.1, 9, 3.2], [20, 1.6, 12, 4.6], [-22, 1.4, 11, 4.0]].forEach((hh, i) => {
  sph(gndHills, hh[2], hh[0], -hh[2] + hh[3], -i * 1.3, i % 2 ? snowShadowMat : MAT(0xa9c0de, { roughness: .97 }), { sx: 1.35, sy: .42, sz: .8, seg: 22, cast: false });
  sph(gndHills, hh[2] * .62, hh[0] - hh[2] * .3, -hh[2] * .62 + hh[3] * 1.24, -i * 1.3 + .6, snowFlatMat, { sx: 1.3, sy: .4, sz: .75, seg: 18, cast: false });
});
for (let i = 0; i < 30; i++) {
  const hx = -19 + i * 1.34 + (i % 3) * .3, hy = 1.5 + Math.sin(i * .62) * .9;
  cone(gndHills, .5, 1.9, 7, hx, hy, 1.6 - (i % 4) * .8, MAT(0x24443c, { roughness: .97, flatShading: true }), { cast: false });
  cone(gndHills, .34, .8, 7, hx, hy + .62, 1.6 - (i % 4) * .8, snowFlatMat, { cast: false, sy: .7 });
}
const villageWinMats = [];
function villageHouse(parent, x, z, w, hgt, d, wallCol, roofCol, seed) {
  const r = rng(seed);
  const g = grp(parent, x, 0, z);
  g.rotation.y = (r() - .5) * .3;
  box(g, w, hgt, d, 0, hgt / 2, 0, MAT(wallCol, { roughness: .95 }), { cast: false });
  const roof = cone(g, Math.max(w, d) * .78, hgt * .72, 4, 0, hgt + hgt * .34, 0, MAT(roofCol, { roughness: .95, flatShading: true }), { cast: false });
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d) * 1.06, 1, d / Math.max(w, d) * 1.06);
  cone(g, Math.max(w, d) * .6, hgt * .4, 4, 0, hgt + hgt * .52, 0, snowFlatMat, { ry: Math.PI / 4, cast: false, sx: w / Math.max(w, d), sz: d / Math.max(w, d) });
  box(g, .24, .8, .24, w * .28, hgt + hgt * .62, 0, MAT(0x6e4a3a, { roughness: .95 }), { cast: false });
  sph(g, .2, w * .28, hgt + hgt * .62 + .44, 0, snowFlatMat, { sx: 1.15, sy: .4, sz: 1.15, seg: 8, cast: false });
  const wins = 2 + Math.floor(r() * 3);
  for (let i = 0; i < wins; i++) {
    const wm = MAT(0xffc46a, { emissive: 0xff9a2e, emissiveIntensity: 1.5, roughness: .4 });
    villageWinMats.push({ mat: wm, phase: seed + i * 2.7 });
    pln(g, .3, .42, -w / 2 + (i + .7) * w / (wins + .4), hgt * (.38 + (i % 2) * .3), d / 2 + .02, wm, { cast: false, recv: false });
    box(g, .36, .05, .04, -w / 2 + (i + .7) * w / (wins + .4), hgt * (.38 + (i % 2) * .3) + .24, d / 2 + .02, trunkDarkMat, { cast: false });
  }
  box(g, .44, .86, .05, w * .22, .43, d / 2 + .02, trunkDarkMat, { cast: false });
  sph(g, w * .62, 0, -.06, d * .3, snowFlatMat, { sx: 1.25, sy: .16, sz: 1, seg: 12, cast: false });
  return g;
}
const village = grp(gndForest, 6.5, 0, -15.5);
villageHouse(village, -7.6, .6, 2.4, 1.9, 2.0, 0x8a7a64, 0x3a3f4d, 5101);
villageHouse(village, -4.7, -.4, 2.9, 2.3, 2.3, 0x9a8870, 0x5c3a30, 5102);
villageHouse(village, -1.6, .9, 2.2, 1.7, 1.9, 0x7d6c58, 0x3a3f4d, 5103);
villageHouse(village, 2.9, .2, 3.1, 2.5, 2.4, 0xa08a6c, 0x4a3a34, 5104);
villageHouse(village, 6.1, 1.0, 2.3, 1.8, 2.0, 0x8a7a64, 0x5c3a30, 5105);
villageHouse(village, 8.8, -.3, 2.7, 2.2, 2.2, 0x94826a, 0x3a3f4d, 5106);
villageHouse(village, -10.3, -.8, 2.1, 1.6, 1.8, 0x7d6c58, 0x4a3a34, 5107);
villageHouse(village, 11.6, .7, 2.4, 1.9, 2.0, 0x9a8870, 0x3a3f4d, 5108);
const church = grp(village, .6, 0, -1.4);
box(church, 2.6, 2.2, 4.4, 0, 1.1, 0, MAT(0xb0a08a, { roughness: .95 }), { cast: false });
const churchRoof = cone(church, 2.5, 1.7, 4, 0, 3.0, 0, MAT(0x3a3f4d, { roughness: .95, flatShading: true }), { cast: false });
churchRoof.rotation.y = Math.PI / 4;
churchRoof.scale.set(.62, 1, 1.02);
box(church, 1.15, 4.6, 1.15, 0, 2.3, 2.5, MAT(0xbaa888, { roughness: .95 }), { cast: false });
cone(church, 1.0, 2.3, 4, 0, 5.75, 2.5, MAT(0x2e3442, { roughness: .9, flatShading: true }), { ry: Math.PI / 4, cast: false });
cone(church, .62, 1.1, 4, 0, 6.35, 2.5, snowFlatMat, { ry: Math.PI / 4, cast: false, sy: .8 });
box(church, .09, .85, .09, 0, 7.25, 2.5, brassMat, { cast: false });
box(church, .52, .09, .09, 0, 7.32, 2.5, brassMat, { cast: false });
for (let i = 0; i < 3; i++) {
  const wm = MAT(0xffc46a, { emissive: 0xff9a2e, emissiveIntensity: 1.7, roughness: .4 });
  villageWinMats.push({ mat: wm, phase: 99 + i * 3.1 });
  pln(church, .42, 1.05, 1.32, 1.35, -1.3 + i * 1.3, wm, { ry: Math.PI / 2, cast: false, recv: false });
}
pln(church, .5, .8, 0, 3.6, 3.09, MAT(0xffd98a, { emissive: 0xffaa3a, emissiveIntensity: 1.6 }), { cast: false, recv: false });
cyl(church, .34, .34, .06, 18, 0, 2.55, 3.09, MAT(0xe8e0c8, { roughness: .8 }), { rx: Math.PI / 2, cast: false });
box(church, .05, .3, .03, 0, 2.62, 3.13, trunkDarkMat, { cast: false });
box(church, .22, .05, .03, .07, 2.55, 3.13, trunkDarkMat, { cast: false });
const crater = grp(gndForest, 1.5, 0, .35, 'crater');
cyl(crater, 1.55, 1.75, .1, 36, 0, .015, 0, snowDeepMat, { cast: false });
cyl(crater, 1.18, 1.35, .09, 32, 0, .045, 0, MAT(0x7e9cc4, { roughness: .97 }), { cast: false });
sph(crater, 1.05, 0, -.16, 0, MAT(0xa9c2e0, { roughness: .97 }), { sx: 1.25, sy: .3, sz: .95, seg: 20, cast: false });
const craterRim = tor(crater, 1.42, .34, 0, .1, 0, snowFlatMat, { rx: Math.PI / 2 });
craterRim.scale.set(1.22, .94, .52);
const craterRim2 = tor(crater, 1.7, .2, .1, .05, -.08, snowShadowMat, { rx: Math.PI / 2 });
craterRim2.scale.set(1.25, .96, .42);
for (let i = 0; i < 18; i++) {
  const a = i / 18 * TAU + (i % 3) * .12;
  sph(crater, .2 + (i % 4) * .06, Math.cos(a) * 1.72, .14 + (i % 3) * .05, Math.sin(a) * 1.32, i % 3 ? snowFlatMat : snowShadowMat, { sx: 1.5, sy: .62, sz: .95, ry: a, seg: 10 });
}
for (let i = 0; i < 10; i++) {
  const a = i / 10 * TAU + .3;
  const streak = pln(crater, 1.5 + (i % 3) * .4, .3, Math.cos(a) * 2.3, .035, Math.sin(a) * 1.75, snowShadowMat, { rx: -Math.PI / 2, cast: false });
  streak.rotation.z = -a;
}
sph(crater, .62, -.25, .02, .1, MAT(0x8fb0d6, { roughness: .97 }), { sx: 1.5, sy: .16, sz: .8, ry: .4, seg: 14, cast: false });
sph(crater, .4, .42, .03, -.28, snowDeepMat, { sx: 1.3, sy: .14, sz: .75, ry: -.5, seg: 12, cast: false });
const gndSprayRows = [
  [2.06, -0.80, 0.30, 2.77],
  [3.67, 0.75, 0.15, 1.53],
  [-0.91, -0.03, 0.22, 0.02],
  [-0.43, 2.35, 0.21, 1.43],
  [4.11, 2.01, 0.25, 0.50],
  [3.13, 1.59, 0.30, 0.68],
  [1.71, 1.73, 0.25, 3.03],
  [2.27, -1.50, 0.20, 0.48],
  [4.50, -0.06, 0.26, 1.03],
  [3.78, 1.61, 0.18, 2.72],
  [-1.34, 1.44, 0.12, 3.05],
  [-1.85, 0.31, 0.24, 0.28],
  [-1.04, -0.89, 0.22, 2.26],
  [0.40, 1.75, 0.27, 2.31],
  [0.01, 1.44, 0.17, 0.82],
  [3.24, -1.48, 0.19, 2.12],
  [2.72, 1.44, 0.17, 0.69],
  [1.99, -1.45, 0.23, 2.26],
  [-0.08, 0.62, 0.11, 2.51],
  [1.33, -1.77, 0.12, 2.84],
  [2.91, 2.69, 0.18, 2.46],
  [3.11, -0.45, 0.25, 1.71],
  [-1.02, 1.62, 0.23, 0.82],
  [-1.45, -0.40, 0.19, 2.30],
  [1.40, -1.38, 0.15, 0.71],
  [0.47, 1.52, 0.11, 1.24],
  [1.65, -1.75, 0.14, 1.03],
  [2.59, 1.46, 0.14, 1.72],
  [2.49, -1.49, 0.18, 0.67],
  [4.66, -0.24, 0.22, 1.40],
  [1.89, -1.65, 0.11, 1.35],
  [4.41, 1.31, 0.19, 2.48],
  [3.01, -0.15, 0.24, 2.78],
  [-0.52, 0.71, 0.21, 0.19],
  [3.45, -0.06, 0.29, 0.44],
  [-0.25, -0.71, 0.17, 0.96],
  [4.02, 1.23, 0.09, 3.03],
  [3.37, 0.39, 0.17, 2.68],
  [3.23, 0.32, 0.14, 2.04],
  [2.70, -1.52, 0.27, 0.33],
];
gndSprayRows.forEach((s, i) => sph(gndForest, s[2], s[0], s[2] * .32, s[1], i % 4 ? snowFlatMat : snowShadowMat, { sx: 1.35, sy: .66, sz: .95, ry: s[3], seg: 9 }));
const gndSnowfall = pointsSys(gndForest, 150, { size: .09, color: 0xffffff, opacity: .75 });
const gndSnowSeeds = [];
for (let i = 0; i < 150; i++) gndSnowSeeds.push([rand(setR, -13, 13), rand(setR, 0, 9), rand(setR, -8, 4), .25 + setR() * .5, setR() * TAU]);
const wrkSite = grp(scene, STAGE.WRK, 0, 0, 'wreckSite');
wrkSite.visible = false;
cyl(wrkSite, 17, 17.6, .22, 52, 0, -.11, -2, MAT(0xdde6f2, { map: snowTex, roughness: .96 }), { cast: false });
pln(wrkSite, 44, 30, 0, -.17, -6, MAT(0x9fb2cc, { roughness: .97 }), { rx: -Math.PI / 2, cast: false });
cyl(wrkSite, 7.6, 8.1, .12, 44, -.6, -.02, -.8, ashMat, { cast: false });
cyl(wrkSite, 5.2, 5.6, .1, 40, -1.2, .03, -.6, MAT(0x2c2a26, { map: ashTex, roughness: .99 }), { cast: false });
const wrkCraterRim = tor(wrkSite, 4.6, .55, -1.4, .02, -.7, MAT(0x4a4238, { map: ashTex, roughness: .99 }), { rx: Math.PI / 2 });
wrkCraterRim.scale.set(1.3, .92, .38);
for (let i = 0; i < 22; i++) {
  const a = i / 22 * TAU + (i % 4) * .1;
  sph(wrkSite, .3 + (i % 5) * .09, -1.4 + Math.cos(a) * 5.9, .1, -.7 + Math.sin(a) * 4.2, i % 3 ? ashMat : snowShadowMat, { sx: 1.6, sy: .5, sz: 1, ry: a, seg: 10 });
}
for (let i = 0; i < 12; i++) {
  const a = i / 12 * TAU + .22;
  const scorch = pln(wrkSite, 2.6 + (i % 3) * .8, .55, -1.2 + Math.cos(a) * 6.4, .045, -.6 + Math.sin(a) * 4.6, MAT(0x35312b, { map: ashTex, roughness: .99, transparent: true, opacity: .82 }), { rx: -Math.PI / 2, cast: false });
  scorch.rotation.z = -a;
}
const wrkSnowRows = [
  [4.77, -2.45, 1.85, 0.03],
  [7.84, -3.47, 1.66, 0.41],
  [12.57, -7.47, 0.91, 2.75],
  [8.12, -2.16, 0.87, 0.48],
  [-7.27, 4.85, 1.20, 0.29],
  [-3.50, -4.33, 1.11, 0.82],
  [10.10, -2.20, 1.87, 1.93],
  [5.21, -0.29, 2.53, 2.83],
  [-9.10, -6.42, 2.02, 1.55],
  [-9.58, 0.74, 1.83, 0.75],
  [-6.85, 2.17, 1.23, 2.20],
  [-11.79, -5.32, 1.48, 2.09],
  [-9.40, -8.70, 2.14, 2.41],
  [-9.80, 2.83, 1.46, 2.02],
  [13.08, -4.18, 1.28, 1.24],
  [10.17, -6.97, 0.96, 2.34],
  [5.13, 2.38, 1.86, 2.57],
  [-6.95, 4.97, 1.53, 1.66],
  [-1.71, -7.09, 1.88, 1.44],
  [12.98, -0.85, 1.50, 3.09],
  [-9.78, 3.33, 1.60, 1.07],
  [12.51, -5.38, 1.07, 1.74],
  [-12.78, -4.62, 2.71, 1.07],
  [-5.48, -1.29, 2.05, 0.46],
  [11.59, -4.32, 2.09, 2.45],
  [0.75, -7.41, 1.51, 2.46],
  [-7.13, -6.00, 2.72, 1.52],
  [13.69, -0.80, 1.08, 1.90],
  [11.49, 2.47, 0.98, 1.06],
  [0.44, -2.15, 2.20, 1.12],
  [7.11, -7.82, 0.92, 1.74],
  [12.25, -2.35, 2.43, 1.84],
  [0.59, -5.51, 1.03, 1.53],
  [-5.55, -1.50, 2.09, 2.35],
];
wrkSnowRows.forEach((s, i) => {
  const d = Math.hypot(s[0] + 1, s[1] + .7);
  if (d < 5.4) return;
  sph(wrkSite, s[2], s[0], -s[2] * .1, s[1], i % 4 ? snowFlatMat : snowShadowMat, { sx: 1.5, sy: .17, sz: .95, ry: s[3], seg: 14, cast: false });
});
const wreck = grp(wrkSite, -1.1, 0, -1.1, 'wreck');
wreck.rotation.y = .34;
const fuselage = grp(wreck, -.6, .78, 0);
fuselage.rotation.z = .1;
fuselage.rotation.x = .16;
cyl(fuselage, .86, 1.02, 6.4, 20, 0, 0, 0, burntOliveMat, { rz: Math.PI / 2, ink: true });
cyl(fuselage, .6, .86, 1.7, 18, -4.0, .1, 0, charMat, { rz: Math.PI / 2 - .14 });
sph(fuselage, .62, -4.82, .22, 0, charFlatMat, { sx: .8, sy: .95, sz: .95, seg: 14 });
cyl(fuselage, .98, .9, .5, 20, 3.35, -.06, 0, burntMetalMat, { rz: Math.PI / 2 });
const breakRim = tor(fuselage, .92, .13, 3.62, -.08, 0, rustMat, { ry: Math.PI / 2 });
breakRim.scale.set(1, 1, .8);
cyl(fuselage, .84, .84, .08, 20, 3.58, -.08, 0, MAT(0x0d0c0b, { roughness: 1 }), { rz: Math.PI / 2 });
for (let i = 0; i < 16; i++) {
  const a = i / 16 * TAU;
  const tooth = cone(fuselage, .1 + (i % 3) * .035, .42 + (i % 4) * .13, 5, 3.78 + (i % 3) * .08, -.08 + Math.cos(a) * .9, Math.sin(a) * .9, i % 2 ? burntMetalMat : rustMat, { rz: -Math.PI / 2 + (i % 3 - 1) * .3, rx: Math.sin(a) * .4 });
  tooth.rotation.y = Math.cos(a) * .3;
}
for (let i = 0; i < 7; i++) {
  const ringX = -2.7 + i * .95;
  const ring = tor(fuselage, .99 - Math.abs(i - 3) * .018, .028, ringX, 0, 0, charFlatMat, { ry: Math.PI / 2 });
  ring.scale.set(1, 1, .96);
}
for (let i = 0; i < 9; i++) {
  const wx = -2.9 + i * .72;
  box(fuselage, .34, .3, .06, wx, .34, .9, MAT(0x11141a, { roughness: .35, metalness: .4 }), { rx: -.3, ink: true });
  box(fuselage, .4, .06, .05, wx, .52, .88, burntMetalMat, { rx: -.3 });
}
for (let i = 0; i < 5; i++) box(fuselage, .5, .36, .05, -2.2 + i * 1.15, -.42, .88, charFlatMat, { rx: .42, rz: (i % 2 ? .06 : -.05) });
const roundelSide = pln(fuselage, 1.35, 1.35, 1.7, .05, .99, new THREE.MeshStandardMaterial({ map: roundelTex, transparent: true, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2 }), { cast: false });
roundelSide.rotation.x = -.06;
box(fuselage, .09, .62, .05, 2.62, .1, .94, MAT(0xd8d2c0, { map: charTex, roughness: .9 }), { rx: -.12 });
box(fuselage, .09, .62, .05, 2.82, .1, .92, MAT(0xd8d2c0, { map: charTex, roughness: .9 }), { rx: -.12 });
const cockpit = grp(fuselage, -3.1, .72, 0);
box(cockpit, 1.5, .62, 1.15, 0, 0, 0, burntOliveMat, { rz: .1, ink: true });
box(cockpit, .62, .44, .04, -.5, .12, .58, MAT(0x141a22, { roughness: .25, metalness: .5 }), { ry: .1 });
box(cockpit, .5, .4, .04, .16, .14, .58, MAT(0x0e1218, { roughness: .3, metalness: .45 }), { ry: -.06 });
box(cockpit, .04, .4, .62, -.78, .1, .2, MAT(0x141a22, { roughness: .25, metalness: .5 }), { rz: .12 });
box(cockpit, 1.56, .1, 1.2, 0, .36, 0, charMat, { rz: .1 });
cyl(cockpit, .05, .05, .8, 7, .55, .68, -.3, metalDarkMat, { rz: .5 });
sph(cockpit, .12, .78, .98, -.3, charFlatMat, { seg: 9 });
tubeBetween(cockpit, -.6, .4, .45, -1.15, .85, .7, .03, metalDarkMat);
const dorsalTurret = grp(fuselage, .4, .95, 0);
cyl(dorsalTurret, .42, .5, .42, 14, 0, 0, 0, burntMetalMat);
sph(dorsalTurret, .4, 0, .24, 0, charMat, { sy: .72, seg: 14 });
box(dorsalTurret, .3, .22, .04, -.18, .2, .38, MAT(0x11141a, { roughness: .3, metalness: .4 }));
tubeBetween(dorsalTurret, .1, .3, .14, .95, .62, .3, .032, metalDarkMat);
tubeBetween(dorsalTurret, .1, .3, -.14, .9, .5, -.32, .032, metalDarkMat);
const tailSection = grp(wreck, 4.6, .42, 1.7);
tailSection.rotation.set(.2, -.7, -.28);
cyl(tailSection, .42, .66, 2.9, 16, 0, 0, 0, burntOliveMat, { rz: Math.PI / 2, ink: true });
cyl(tailSection, .4, .4, .07, 16, -1.47, 0, 0, MAT(0x0d0c0b, { roughness: 1 }), { rz: Math.PI / 2 });
for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; cone(tailSection, .07, .3 + (i % 3) * .1, 5, -1.6, Math.cos(a) * .42, Math.sin(a) * .42, rustMat, { rz: Math.PI / 2 + (i % 2 ? .25 : -.2) }); }
const tailFin = grp(tailSection, 1.25, .55, 0);
box(tailFin, 1.05, 1.65, .13, 0, .72, 0, burntOliveMat, { rz: -.18, ink: true });
box(tailFin, .62, 1.3, .11, .52, .6, 0, charMat, { rz: -.1 });
box(tailFin, .95, .3, .15, -.05, 1.5, 0, burntMetalMat, { rz: -.3 });
pln(tailFin, .58, .58, -.08, .95, .085, new THREE.MeshStandardMaterial({ map: roundelTex, transparent: true, roughness: .85 }), { cast: false });
box(tailFin, .14, .8, .16, .34, .75, 0, MAT(0xb03a30, { map: charTex, roughness: .9 }), { rz: -.12 });
box(tailSection, .85, .1, 2.1, 1.15, .12, 0, burntOliveMat, { rz: .06, ink: true });
box(tailSection, .6, .08, .8, 1.3, .02, 1.25, charMat, { rx: .5, rz: .2 });
box(tailSection, .55, .08, .7, 1.05, .3, -1.2, charMat, { rx: -.35, rz: -.15 });
const wingMain = grp(wreck, -.4, .34, 2.5);
wingMain.rotation.set(.1, .5, -.07);
box(wingMain, 1.9, .17, 6.8, 0, 0, 0, burntOliveMat, { ink: true });
box(wingMain, 1.55, .13, 2.2, -.06, .1, -4.2, charMat, { rx: .22, rz: .1, ink: true });
for (let i = 0; i < 9; i++) box(wingMain, 1.86, .045, .07, 0, .1, -3 + i * .75, charFlatMat);
for (let i = 0; i < 6; i++) box(wingMain, .07, .045, 6.7, -.75 + i * .3, .1, 0, burntMetalMat);
const wingRoundel = pln(wingMain, 1.5, 1.5, 0, .13, 2.2, new THREE.MeshStandardMaterial({ map: roundelTex, transparent: true, roughness: .85 }), { rx: -Math.PI / 2, cast: false });
box(wingMain, .7, .09, 2.6, -.78, .06, 1.6, charMat, { rz: .14, rx: -.08 });
sph(wingMain, .8, .4, .12, -1.4, ashMat, { sx: 1.3, sy: .22, sz: 1.8, seg: 12 });
sph(wingMain, .6, -.3, .1, 2.9, snowFlatMat, { sx: 1.2, sy: .2, sz: 1.5, seg: 11 });
for (let i = 0; i < 8; i++) cone(wingMain, .07, .4 + (i % 3) * .14, 5, -.9 + (i % 4) * .55, .12, -3.45, rustMat, { rx: Math.PI / 2 + (i % 2 ? .3 : -.25) });
const wingStub = grp(wreck, -1.3, .5, -2.2);
wingStub.rotation.set(-.24, -.42, .34);
box(wingStub, 1.8, .16, 2.7, 0, 0, 0, burntOliveMat, { ink: true });
box(wingStub, 1.4, .12, 1.1, .1, .22, -1.75, charMat, { rx: -.55, rz: .2 });
for (let i = 0; i < 5; i++) box(wingStub, 1.76, .04, .07, 0, .1, -1.1 + i * .55, charFlatMat);
sph(wingStub, .55, -.2, .14, .6, ashMat, { sx: 1.4, sy: .2, sz: 1.6, seg: 11 });
function makeEngine(parent, x, y, z, ry, torn) {
  const g = grp(parent, x, y, z);
  g.rotation.y = ry;
  g.rotation.z = torn ? .22 : -.06;
  cyl(g, .52, .58, 1.9, 16, 0, 0, 0, burntMetalMat, { rz: Math.PI / 2, ink: true });
  cyl(g, .58, .52, .42, 16, -.95, 0, 0, charMat, { rz: Math.PI / 2 });
  tor(g, .5, .09, -1.16, 0, 0, rustMat, { ry: Math.PI / 2 });
  cyl(g, .42, .42, .1, 16, -1.14, 0, 0, MAT(0x0c0b0a, { roughness: 1 }), { rz: Math.PI / 2 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; box(g, .3, .16, .05, -.72, Math.cos(a) * .56, Math.sin(a) * .56, charFlatMat, { rx: a }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .4; tubeBetween(g, .55, Math.cos(a) * .4, Math.sin(a) * .4, .95, Math.cos(a) * .58, Math.sin(a) * .58, .045, rustMat); }
  cyl(g, .3, .42, .7, 12, .95, .06, 0, charMat, { rz: Math.PI / 2 - .2 });
  sph(g, .34, -.3, .5, .18, ashMat, { sx: 1.5, sy: .35, sz: 1, seg: 10 });
  if (torn) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; cone(g, .08, .44 + (i % 3) * .12, 5, 1.32, Math.cos(a) * .34, Math.sin(a) * .34, rustMat, { rz: -Math.PI / 2 + (i % 2 ? .35 : -.3) }); }
  return g;
}
makeEngine(wreck, -2.5, .52, 2.35, .18, false);
makeEngine(wreck, -3.9, .34, -1.9, -.85, true);
makeEngine(wrkSite, 3.4, .4, -3.6, 1.9, true);
function makePropeller(parent, x, y, z, ry, rz, blades) {
  const g = grp(parent, x, y, z);
  g.rotation.set(0, ry, rz);
  sph(g, .24, 0, 0, 0, burntMetalMat, { sx: 1.25, seg: 12 });
  cyl(g, .13, .17, .4, 10, -.24, 0, 0, charMat, { rz: Math.PI / 2 });
  for (let i = 0; i < blades; i++) {
    const bg = grp(g, 0, 0, 0);
    bg.rotation.x = i / blades * TAU + .5;
    const bend = (i % 2 ? .62 : -.38) + i * .14;
    box(bg, .07, .95, .3, 0, .62, 0, charMat, { rx: .34, ink: true });
    const tip = grp(bg, 0, 1.08, .1);
    tip.rotation.x = bend;
    box(tip, .06, .85, .26, 0, .4, 0, i % 2 ? rustMat : charMat, { rx: .3, ink: true });
    box(tip, .065, .2, .27, 0, .78, .02, MAT(0xc8a83c, { map: charTex, roughness: .85 }), { rx: .3 });
    sph(bg, .16, 0, .95, .16, ashMat, { sx: .5, sy: 1.4, sz: 1, seg: 8 });
  }
  return g;
}
makePropeller(wreck, -3.85, .62, 2.62, .18, .1, 3);
makePropeller(wrkSite, 2.2, .3, 3.1, .4, 1.25, 3);
makePropeller(wrkSite, -6.3, .26, 2.6, -1.1, 1.42, 2);
const looseWheel = grp(wrkSite, 4.9, .42, 1.4);
looseWheel.rotation.set(.3, .7, .2);
tor(looseWheel, .4, .17, 0, 0, 0, charFlatMat);
cyl(looseWheel, .3, .3, .2, 14, 0, 0, 0, burntMetalMat, { rx: Math.PI / 2 });
for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; box(looseWheel, .07, .56, .06, Math.cos(a) * .2, Math.sin(a) * .2, .11, metalDarkMat, { rz: a + Math.PI / 2 }); }
sph(looseWheel, .3, .1, .42, 0, snowFlatMat, { sx: 1.2, sy: .4, sz: .9, seg: 10 });
const gearLeg = grp(wrkSite, -5.4, 0, -3.2);
tubeBetween(gearLeg, 0, .1, 0, .9, 1.15, .3, .09, burntMetalMat);
tubeBetween(gearLeg, .9, 1.15, .3, 1.5, .25, .75, .06, rustMat);
tor(gearLeg, .36, .15, 1.58, .38, .82, charFlatMat, { ry: .6 });
cyl(gearLeg, .26, .26, .18, 12, 1.58, .38, .82, metalDarkMat, { rx: Math.PI / 2, ry: .6 });
const wrkDebrisRows = [
  [-8.89, -0.24, 0.69, 0.23, 0.46, 1.85, 0.40, 0, 0],
  [0.15, -2.47, 0.55, 0.24, 0.61, 0.14, 0.19, 1, 1],
  [3.41, 0.51, 0.31, 0.07, 0.45, 0.81, -0.22, 2, 2],
  [-2.93, -2.44, 0.33, 0.13, 0.12, 1.58, 0.44, 3, 0],
  [-6.55, 5.84, 0.60, 0.29, 0.42, 1.32, -0.24, 4, 1],
  [-5.98, 1.27, 0.96, 0.18, 0.49, 1.86, 0.29, 5, 2],
  [-3.84, -2.77, 0.20, 0.07, 0.14, 0.14, -0.33, 0, 0],
  [-5.43, 2.99, 0.90, 0.21, 0.67, 2.79, 0.15, 1, 1],
  [3.45, -2.98, 1.13, 0.08, 0.68, 2.82, 0.15, 2, 2],
  [-2.82, -7.89, 0.15, 0.18, 0.32, 0.19, 0.32, 3, 0],
  [0.60, 1.21, 0.57, 0.16, 0.56, 1.90, 0.30, 4, 1],
  [-6.85, -3.19, 1.09, 0.23, 0.45, 1.89, 0.02, 5, 2],
  [1.22, -3.38, 0.16, 0.25, 0.41, 1.92, -0.39, 0, 0],
  [6.54, 0.51, 0.18, 0.06, 0.43, 3.02, -0.27, 1, 1],
  [-5.96, 1.64, 0.93, 0.26, 0.49, 0.74, -0.20, 2, 2],
  [-3.58, -2.11, 0.53, 0.25, 0.72, 0.15, 0.41, 3, 0],
  [5.12, 1.70, 0.37, 0.13, 0.46, 1.59, -0.29, 4, 1],
  [-3.52, -4.09, 0.48, 0.11, 0.64, 0.97, -0.01, 5, 2],
  [4.74, 1.17, 1.03, 0.29, 0.15, 0.69, -0.49, 0, 0],
  [-1.95, 5.47, 0.16, 0.19, 0.22, 1.40, -0.12, 1, 1],
  [-6.25, -5.45, 1.10, 0.05, 0.48, 2.21, 0.25, 2, 2],
  [-3.93, -0.36, 0.90, 0.13, 0.66, 1.96, -0.22, 3, 0],
  [-0.53, 1.43, 0.60, 0.06, 0.29, 1.96, -0.36, 4, 1],
  [-1.49, -2.77, 0.98, 0.19, 0.49, 2.23, -0.30, 5, 2],
  [1.59, 5.80, 0.77, 0.11, 0.67, 1.70, 0.21, 0, 0],
  [5.30, 0.93, 0.29, 0.04, 0.65, 2.87, 0.42, 1, 1],
  [4.64, -0.12, 0.26, 0.24, 0.68, 1.69, -0.26, 2, 2],
  [5.24, 5.03, 1.06, 0.12, 0.36, 1.73, -0.19, 3, 0],
  [-4.94, -1.19, 1.05, 0.29, 0.45, 2.75, -0.35, 4, 1],
  [-2.86, -5.91, 0.49, 0.25, 0.41, 1.87, 0.49, 5, 2],
  [-7.34, -2.26, 0.75, 0.17, 0.29, 0.46, 0.40, 0, 0],
  [-3.38, -0.81, 0.55, 0.18, 0.52, 2.50, -0.11, 1, 1],
  [-5.13, -5.84, 1.12, 0.06, 0.16, 1.56, -0.22, 2, 2],
  [-2.81, -6.23, 1.13, 0.10, 0.10, 2.89, 0.17, 3, 0],
  [-10.18, -0.76, 1.02, 0.08, 0.67, 0.48, -0.10, 4, 1],
  [0.67, -4.92, 0.99, 0.22, 0.48, 1.60, -0.32, 5, 2],
  [0.60, -0.78, 0.74, 0.28, 0.71, 1.81, 0.19, 0, 0],
  [-0.08, 2.83, 0.33, 0.16, 0.49, 2.14, -0.09, 1, 1],
  [8.69, -4.37, 0.51, 0.25, 0.50, 0.55, 0.48, 2, 2],
  [-8.14, -3.18, 0.30, 0.16, 0.11, 1.47, -0.29, 3, 0],
  [6.42, -5.86, 0.57, 0.18, 0.64, 2.05, -0.10, 4, 1],
  [6.27, 2.57, 0.27, 0.20, 0.61, 1.71, -0.35, 5, 2],
  [-8.56, 2.12, 0.18, 0.10, 0.23, 0.92, -0.36, 0, 0],
  [3.96, -5.85, 0.35, 0.06, 0.72, 0.94, -0.44, 1, 1],
  [0.76, 3.17, 0.21, 0.26, 0.62, 2.37, -0.01, 2, 2],
  [-2.09, -3.84, 0.38, 0.23, 0.31, 0.44, 0.22, 3, 0],
  [-6.77, 2.79, 0.20, 0.11, 0.12, 1.35, 0.27, 4, 1],
  [8.57, 1.54, 0.42, 0.10, 0.71, 2.62, 0.18, 5, 2],
  [0.60, -2.27, 0.93, 0.15, 0.45, 0.44, -0.14, 0, 0],
  [5.45, 5.40, 0.50, 0.20, 0.47, 0.44, -0.09, 1, 1],
  [6.69, -0.61, 0.70, 0.27, 0.64, 1.98, -0.19, 2, 2],
  [7.32, -4.38, 0.55, 0.18, 0.45, 0.34, 0.05, 3, 0],
  [2.21, -7.72, 0.82, 0.08, 0.31, 1.32, -0.44, 4, 1],
  [-0.66, -2.81, 1.15, 0.12, 0.70, 2.97, -0.14, 5, 2],
  [6.03, 1.37, 0.84, 0.29, 0.32, 1.99, 0.32, 0, 0],
  [-10.33, -0.29, 0.92, 0.20, 0.15, 0.60, 0.46, 1, 1],
  [1.89, -0.64, 0.34, 0.21, 0.14, 0.21, -0.41, 2, 2],
  [4.59, -3.14, 1.03, 0.09, 0.30, 0.99, -0.44, 3, 0],
  [-5.19, -2.73, 1.05, 0.26, 0.26, 1.51, -0.25, 4, 1],
  [-10.29, -3.23, 0.32, 0.11, 0.69, 0.46, -0.47, 5, 2],
  [-7.46, -0.82, 0.65, 0.23, 0.54, 0.11, -0.18, 0, 0],
  [2.06, -1.73, 1.07, 0.10, 0.77, 0.85, -0.28, 1, 1],
  [2.10, -6.78, 0.98, 0.05, 0.21, 2.78, -0.40, 2, 2],
  [-9.60, 1.26, 1.14, 0.19, 0.49, 2.93, -0.44, 3, 0],
  [7.55, -0.69, 0.71, 0.23, 0.54, 0.19, -0.37, 4, 1],
  [-7.47, 2.23, 0.91, 0.25, 0.47, 3.11, 0.30, 5, 2],
  [4.88, -3.28, 0.71, 0.07, 0.65, 0.81, 0.26, 0, 0],
  [1.74, -6.02, 0.76, 0.13, 0.80, 2.49, 0.07, 1, 1],
  [1.93, 5.81, 0.85, 0.15, 0.67, 2.67, 0.22, 2, 2],
  [4.56, -6.51, 1.08, 0.10, 0.63, 0.98, -0.00, 3, 0],
  [-9.93, -3.07, 0.97, 0.23, 0.11, 2.45, 0.29, 4, 1],
  [-5.06, -0.76, 0.36, 0.26, 0.45, 1.64, 0.29, 5, 2],
  [0.42, 3.00, 0.31, 0.26, 0.43, 2.33, 0.24, 0, 0],
  [4.23, 5.18, 0.29, 0.06, 0.51, 1.57, -0.12, 1, 1],
  [-7.40, 3.44, 0.64, 0.12, 0.49, 2.83, 0.11, 2, 2],
  [-3.97, -3.47, 0.30, 0.10, 0.13, 2.10, 0.01, 3, 0],
  [8.80, -0.18, 0.17, 0.26, 0.74, 1.04, -0.25, 4, 1],
  [-2.27, 2.23, 0.25, 0.07, 0.27, 2.66, 0.14, 5, 2],
  [9.91, -1.21, 0.32, 0.20, 0.32, 1.82, -0.03, 0, 0],
  [4.96, 4.33, 0.17, 0.09, 0.19, 2.92, -0.04, 1, 1],
  [-4.78, -6.65, 0.29, 0.11, 0.78, 0.23, 0.02, 2, 2],
  [3.12, -3.64, 0.62, 0.19, 0.14, 0.55, -0.25, 3, 0],
  [1.68, -2.06, 0.91, 0.11, 0.73, 1.71, -0.29, 4, 1],
  [-3.77, -4.84, 0.22, 0.13, 0.48, 0.90, -0.16, 5, 2],
  [9.11, -3.74, 0.17, 0.17, 0.13, 2.67, 0.14, 0, 0],
  [4.90, -5.02, 0.51, 0.16, 0.16, 0.71, -0.37, 1, 1],
  [-8.00, 1.90, 0.30, 0.07, 0.59, 0.16, -0.07, 2, 2],
  [6.06, -3.11, 0.62, 0.11, 0.74, 1.60, 0.47, 3, 0],
  [2.72, -3.57, 0.42, 0.12, 0.72, 1.91, -0.23, 4, 1],
  [-1.40, 2.51, 0.74, 0.24, 0.53, 1.49, 0.11, 5, 2],
  [-0.54, 3.45, 0.15, 0.09, 0.46, 3.08, -0.11, 0, 0],
  [6.64, 2.98, 0.55, 0.19, 0.72, 3.12, 0.33, 1, 1],
  [1.47, 3.48, 0.27, 0.19, 0.25, 2.79, 0.06, 2, 2],
  [8.52, -2.99, 0.82, 0.23, 0.74, 0.83, 0.15, 3, 0],
  [3.42, 0.95, 1.04, 0.28, 0.55, 0.92, -0.49, 4, 1],
  [6.83, 1.12, 0.33, 0.05, 0.78, 2.21, 0.41, 5, 2],
  [-2.20, -4.36, 0.65, 0.23, 0.35, 1.40, -0.29, 0, 0],
  [0.00, -4.07, 0.95, 0.06, 0.48, 2.27, -0.45, 1, 1],
  [6.62, -0.69, 1.08, 0.13, 0.66, 0.37, 0.02, 2, 2],
  [-4.84, -6.87, 0.99, 0.09, 0.12, 1.48, 0.37, 3, 0],
  [-3.83, 1.22, 0.33, 0.10, 0.23, 0.76, -0.37, 4, 1],
  [-3.71, -4.95, 0.22, 0.05, 0.24, 1.92, -0.28, 5, 2],
  [0.86, -7.15, 0.92, 0.15, 0.15, 1.66, -0.10, 0, 0],
  [1.13, -4.03, 0.32, 0.07, 0.78, 0.62, 0.18, 1, 1],
  [3.04, 0.33, 0.73, 0.09, 0.32, 0.46, 0.01, 2, 2],
  [-3.19, 3.44, 0.54, 0.10, 0.74, 2.76, 0.29, 3, 0],
  [3.56, -2.66, 0.86, 0.26, 0.21, 2.56, 0.27, 4, 1],
  [-3.16, 0.41, 0.77, 0.18, 0.19, 1.66, -0.39, 5, 2],
  [0.73, -7.21, 0.57, 0.22, 0.17, 1.03, 0.29, 0, 0],
  [0.69, 4.34, 0.57, 0.11, 0.40, 3.08, -0.12, 1, 1],
  [-1.15, -7.32, 0.71, 0.28, 0.74, 0.18, 0.42, 2, 2],
  [8.74, 1.90, 0.91, 0.16, 0.66, 1.24, -0.32, 3, 0],
  [-1.77, 6.03, 1.13, 0.16, 0.25, 2.97, 0.23, 4, 1],
  [6.36, -4.38, 0.40, 0.08, 0.75, 0.34, 0.42, 5, 2],
  [-2.65, 5.83, 0.99, 0.24, 0.17, 2.22, 0.04, 0, 0],
  [4.37, 4.69, 0.97, 0.05, 0.54, 0.17, 0.38, 1, 1],
  [3.76, -6.78, 0.70, 0.15, 0.65, 2.72, 0.27, 2, 2],
  [-3.12, -6.20, 0.84, 0.22, 0.30, 0.03, -0.19, 3, 0],
];
const wrkDebrisMats = [charMat, burntOliveMat, burntMetalMat, rustMat, charFlatMat, oliveMat];
wrkDebrisRows.forEach(d => {
  if (d[8] === 0) box(wrkSite, d[2], d[3], d[4], d[0], d[3] * .42, d[1], wrkDebrisMats[d[7]], { ry: d[5], rz: d[6] * .4, ink: d[2] > .6 });
  else if (d[8] === 1) cyl(wrkSite, d[3] * .8, d[3], d[2], 8, d[0], d[3] * .6, d[1], wrkDebrisMats[d[7]], { rz: Math.PI / 2 + d[6] * .3, ry: d[5] });
  else cone(wrkSite, d[4] * .5, d[2], 6, d[0], d[3] * .8, d[1], wrkDebrisMats[d[7]], { rx: Math.PI / 2 + d[6], ry: d[5] });
});
for (let i = 0; i < 26; i++) {
  const a = i * 2.39996, rr = 2 + (i % 7) * .95;
  tubeBetween(wrkSite, -1 + Math.cos(a) * rr, .07, -.7 + Math.sin(a) * rr * .75, -1 + Math.cos(a) * rr + Math.cos(a + 1.2) * (0.7 + (i % 4) * .3), .12 + (i % 3) * .08, -.7 + Math.sin(a) * rr * .75 + Math.sin(a + 1.2) * .6, .03 + (i % 3) * .014, i % 2 ? rustMat : metalDarkMat);
}
const wrkPapers = [];
const wrkPaperRows = [
  [-1.51, -4.48, 1.35, 1.12],
  [-2.73, 0.81, 1.19, 1.06],
  [6.68, -0.23, 1.73, 0.82],
  [-1.57, -1.95, 1.08, 1.19],
  [-5.43, 1.06, 1.15, 1.04],
  [2.35, -4.00, 1.45, 0.88],
  [-1.56, 1.25, 1.59, 1.22],
  [4.87, -5.25, 1.76, 1.14],
  [7.35, -0.35, 0.68, 1.15],
  [-4.43, 2.88, 0.67, 1.18],
  [-4.94, 1.49, 1.29, 1.04],
  [1.44, -2.35, 0.68, 0.99],
  [-5.68, 2.54, 1.85, 0.80],
  [4.40, -4.30, 2.75, 0.97],
  [3.96, 2.36, 2.75, 0.86],
  [1.62, -4.56, 2.60, 1.21],
  [6.65, -3.21, 3.05, 0.94],
  [-3.90, 0.84, 1.91, 1.05],
  [-5.32, 0.77, 2.05, 1.04],
  [0.09, -0.98, 2.27, 1.24],
  [-5.59, 1.00, 1.88, 0.87],
  [5.02, 3.37, 0.70, 0.82],
  [-6.05, 3.72, 1.29, 1.07],
  [-2.97, -2.00, 0.88, 0.91],
  [-5.01, -1.35, 1.40, 1.24],
  [-5.73, -0.42, 1.16, 0.96],
  [4.45, -1.84, 1.88, 0.93],
  [4.18, 1.84, 1.33, 1.14],
  [3.75, 1.87, 1.77, 0.89],
  [1.38, 0.85, 0.30, 1.14],
];
wrkPaperRows.forEach((p, i) => {
  const sheet = pln(wrkSite, .42 * p[3], .56 * p[3], p[0], .055 + (i % 4) * .008, p[1], i % 3 ? paperPrintMat : MAT(0xd8cdb2, { map: charTex, roughness: .95 }), { rx: -Math.PI / 2, cast: false });
  sheet.rotation.z = p[2];
  wrkPapers.push({ mesh: sheet, baseRx: -Math.PI / 2, phase: i * 1.93 });
});
const wrkPuddleMats = [];
[[-4.6, 2.9, 1.15], [2.8, 2.2, .9], [5.6, -1.8, 1.3], [-6.8, -2.4, 1.0], [1.2, -4.6, .8], [-2.6, 4.4, .95]].forEach((p, i) => {
  const pm = MAT(0x8fb4d8, { roughness: .08, metalness: .85, transparent: true, opacity: .78 });
  wrkPuddleMats.push({ mat: pm, phase: i * 2.2 });
  cyl(wrkSite, p[2], p[2] * 1.04, .035, 26, p[0], .035, p[1], pm, { cast: false, sx: 1.35, sz: .8, ry: i * .7 });
  const rim = tor(wrkSite, p[2], .07, p[0], .04, p[1], i % 2 ? snowShadowMat : ashMat, { rx: Math.PI / 2, cast: false });
  rim.scale.set(1.35, .8, .4);
  pln(wrkSite, p[2] * 1.1, .16, p[0] - p[2] * .3, .06, p[1] - .12, BASIC(0xdcecf8, { transparent: true, opacity: .5 }), { rx: -Math.PI / 2, cast: false, recv: false });
});
const wrkEmberMats = [];
for (let i = 0; i < 14; i++) {
  const a = i * 2.39996, rr = .8 + (i % 5) * .85;
  const em = MAT(0xff7a26, { emissive: 0xff5a14, emissiveIntensity: 1.6, roughness: .6 });
  wrkEmberMats.push({ mat: em, phase: i * 2.61 });
  sph(wrkSite, .07 + (i % 3) * .03, -1.3 + Math.cos(a) * rr, .1, -.9 + Math.sin(a) * rr * .72, em, { sy: .65, seg: 8, cast: false });
  sph(wrkSite, .16, -1.3 + Math.cos(a) * rr + .16, .06, -.9 + Math.sin(a) * rr * .72 + .1, charFlatMat, { sx: 1.3, sy: .5, sz: 1, seg: 8 });
}
const wrkSmoke = pointsSys(wrkSite, 170, { size: .85, color: 0x3a3e46, opacity: .34, map: smokeTex() });
const wrkSmokeSeeds = [];
for (let i = 0; i < 170; i++) wrkSmokeSeeds.push([rand(setR, -3.4, 1.2), rand(setR, -2.2, .6), setR(), .5 + setR() * .8, setR() * TAU]);
const wrkSmoke2 = pointsSys(wrkSite, 90, { size: .5, color: 0x565c66, opacity: .26, map: smokeTex() });
const wrkSmokeSeeds2 = [];
for (let i = 0; i < 90; i++) wrkSmokeSeeds2.push([rand(setR, 2.6, 5.2), rand(setR, .4, 2.4), setR(), .4 + setR() * .7, setR() * TAU]);
const wrkPineRows = [
  [-14.61, -7.94, 6.50, -0.032, 0.44, 4000, 0],
  [-14.57, -8.36, 6.60, 0.033, 0.21, 4031, 1],
  [9.05, -7.38, 5.65, 0.008, 0.39, 4062, 2],
  [11.82, -8.42, 7.81, -0.035, 0.41, 4093, 3],
  [-11.85, -8.23, 7.37, -0.008, 0.35, 4124, 0],
  [-13.27, -9.31, 8.19, -0.036, 0.20, 4155, 1],
  [11.23, -7.18, 7.64, -0.018, 0.37, 4186, 2],
  [-10.87, -4.28, 8.74, -0.037, 0.32, 4217, 3],
  [-13.33, -8.59, 5.75, 0.035, 0.53, 4248, 0],
  [-11.12, -9.29, 8.59, 0.032, 0.51, 4279, 1],
  [-10.48, -7.48, 6.20, -0.029, 0.59, 4310, 2],
  [-13.12, -7.58, 8.79, -0.029, 0.59, 4341, 3],
  [12.30, -4.23, 8.18, -0.009, 0.36, 4372, 0],
  [13.35, -9.31, 6.25, 0.018, 0.53, 4403, 1],
];
wrkPineRows.forEach(p => makePine(wrkSite, p[0], p[1], p[2], p[3], p[4], p[5], p[6]));
makePine(wrkSite, -9.8, -2.6, 7.4, .05, .3, 4901, 2);
makePine(wrkSite, 10.4, -3.1, 8.0, -.04, .35, 4902, 0);
makeBush(wrkSite, -8.2, 1.8, 1.1, 4951);
makeBush(wrkSite, 8.6, 2.6, 1.3, 4952);
makeRock(wrkSite, -7.4, 3.6, .6, 4961, true);
makeRock(wrkSite, 7.8, -4.4, .75, 4962, false);
const burntPack = grp(wrkSite, 2.5, .2, 1.05, 'burntPack');
burntPack.rotation.y = -.5;
box(burntPack, .78, .34, .58, 0, 0, 0, MAT(0x4a4234, { map: charTex, roughness: .94 }), { ink: true });
sph(burntPack, .36, 0, .14, 0, MAT(0x3d362c, { map: charTex, roughness: .95 }), { sx: 1.12, sy: .52, sz: .84, seg: 13 });
box(burntPack, .82, .1, .62, 0, .2, 0, charMat, { rz: .05, ink: true });
box(burntPack, .7, .07, .5, .03, .27, 0, MAT(0x2e2a24, { map: charTex, roughness: .96 }), { rz: -.04 });
pln(burntPack, .52, .33, 0, .02, .305, new THREE.MeshStandardMaterial({ map: packLabelTex, roughness: .92 }), { cast: false });
box(burntPack, .09, .4, .64, -.24, .02, 0, MAT(0x33291c, { map: charTex, roughness: .92 }));
box(burntPack, .09, .4, .64, .24, .02, 0, MAT(0x33291c, { map: charTex, roughness: .92 }));
box(burntPack, .84, .08, .1, 0, .05, -.18, MAT(0x3a3022, { map: charTex, roughness: .92 }));
box(burntPack, .15, .17, .05, -.24, .16, .33, brassMat, { ink: true });
box(burntPack, .15, .17, .05, .24, .16, .33, brassMat, { ink: true });
box(burntPack, .07, .09, .055, -.24, .16, .335, charFlatMat);
box(burntPack, .07, .09, .055, .24, .16, .335, charFlatMat);
cyl(burntPack, .055, .055, .3, 9, -.44, .1, .12, metalDarkMat, { rz: .5 });
tor(burntPack, .13, .028, -.52, .2, .12, metalDarkMat, { ry: .5 });
const packSilk = grp(burntPack, .55, -.08, .3);
sph(packSilk, .3, 0, 0, 0, MAT(0xb9b0a0, { map: charTex, roughness: .97 }), { sx: 1.35, sy: .42, sz: 1, seg: 12 });
sph(packSilk, .22, .34, -.02, .14, MAT(0x8e8676, { map: charTex, roughness: .97 }), { sx: 1.4, sy: .36, sz: .9, seg: 11 });
sph(packSilk, .18, -.3, .02, -.16, MAT(0x6e675c, { map: charTex, roughness: .97 }), { sx: 1.2, sy: .4, sz: 1, seg: 10 });
for (let i = 0; i < 6; i++) tubeBetween(burntPack, .3, .12, .1 - i * .05, .78 + (i % 3) * .16, -.14, .34 - i * .13, .013, MAT(0x9a917e, { map: charTex, roughness: .95 }));
tubeBetween(burntPack, -.3, .24, -.2, -.72, -.1, -.5, .035, MAT(0x33291c, { map: charTex, roughness: .92 }));
box(burntPack, .34, .06, .16, -.78, -.13, -.56, charMat, { ry: .7, rz: .1 });
sph(burntPack, .3, .12, .3, -.1, ashMat, { sx: 1.4, sy: .3, sz: 1, seg: 10 });
sph(wrkSite, .75, 2.55, -.04, 1.15, snowFlatMat, { sx: 1.45, sy: .16, sz: 1.1, seg: 13, cast: false });
const packBase = { x: 2.5, y: .2, z: 1.05, ry: -.5 };
const offRoom = grp(scene, STAGE.OFF, 0, 0, 'office');
offRoom.visible = false;
box(offRoom, 11.5, .18, 8.6, 0, -.09, .4, woodMat, { cast: false });
for (let i = 0; i < 12; i++) box(offRoom, 11.5, .025, .045, 0, .012, -3.5 + i * .72, trunkDarkMat, { cast: false });
box(offRoom, 11.5, 5.6, .24, 0, 2.8, -3.7, plasterMat, { cast: false });
box(offRoom, .24, 5.6, 8.6, -5.7, 2.8, .4, plasterMat, { cast: false });
box(offRoom, .24, 5.6, 8.6, 5.7, 2.8, .4, MAT(0xbfae90, { map: plasterTex, roughness: .96 }), { cast: false });
box(offRoom, 11.5, .22, 8.6, 0, 5.65, .4, MAT(0xd8cbb0, { map: plasterTex, roughness: .97 }), { cast: false });
for (let i = 0; i < 4; i++) box(offRoom, 11.5, .24, .3, 0, 5.42, -2.8 + i * 2.1, darkWoodMat, { cast: false });
box(offRoom, 11.5, 1.42, .1, 0, .71, -3.55, wainscotMat, { cast: false });
box(offRoom, 11.5, .12, .16, 0, 1.47, -3.53, darkWoodMat, { cast: false });
box(offRoom, 11.5, .2, .14, 0, .1, -3.53, darkWoodMat, { cast: false });
for (let i = 0; i < 9; i++) {
  box(offRoom, 1.02, 1.08, .05, -4.9 + i * 1.22, .72, -3.49, MAT(0x4c3824, { map: darkWoodTex, roughness: .85 }), { cast: false });
  box(offRoom, 1.12, .07, .06, -4.9 + i * 1.22, 1.29, -3.48, darkWoodMat, { cast: false });
  box(offRoom, 1.12, .07, .06, -4.9 + i * 1.22, .16, -3.48, darkWoodMat, { cast: false });
}
box(offRoom, .1, 1.42, 8.6, -5.55, .71, .4, wainscotMat, { cast: false });
box(offRoom, .16, .12, 8.6, -5.53, 1.47, .4, darkWoodMat, { cast: false });
box(offRoom, .1, 1.42, 8.6, 5.55, .71, .4, wainscotMat, { cast: false });
box(offRoom, .16, .12, 8.6, 5.53, 1.47, .4, darkWoodMat, { cast: false });
for (let i = 0; i < 6; i++) {
  box(offRoom, .05, 1.08, 1.05, -5.49, .72, -2.9 + i * 1.32, MAT(0x4c3824, { map: darkWoodTex, roughness: .85 }), { cast: false });
  box(offRoom, .05, 1.08, 1.05, 5.49, .72, -2.9 + i * 1.32, MAT(0x4c3824, { map: darkWoodTex, roughness: .85 }), { cast: false });
}
const offWindow = grp(offRoom, -3.7, 3.05, -3.56);
box(offWindow, 2.5, 3.3, .16, 0, 0, -.02, darkWoodMat, { cast: false });
const frostMat = MAT(0xffffff, { map: frostTex, emissive: 0xcfe0f2, emissiveIntensity: .55, emissiveMap: frostTex, roughness: .4 });
pln(offWindow, 2.14, 2.94, 0, 0, .07, frostMat, { cast: false, recv: false });
box(offWindow, .11, 2.98, .09, 0, 0, .1, darkWoodMat, { cast: false });
box(offWindow, 2.18, .11, .09, 0, .5, .1, darkWoodMat, { cast: false });
box(offWindow, 2.18, .11, .09, 0, -.52, .1, darkWoodMat, { cast: false });
box(offWindow, 2.34, .14, .1, 0, 1.53, .08, darkWoodMat, { cast: false });
box(offWindow, 2.34, .14, .1, 0, -1.53, .08, darkWoodMat, { cast: false });
box(offWindow, .14, 3.16, .1, -1.13, 0, .08, darkWoodMat, { cast: false });
box(offWindow, .14, 3.16, .1, 1.13, 0, .08, darkWoodMat, { cast: false });
box(offWindow, 2.7, .13, .42, 0, -1.72, .16, woodMat, { cast: false });
sph(offWindow, .5, -.7, -1.63, .2, snowFlatMat, { sx: 1.7, sy: .26, sz: .6, seg: 11, cast: false });
sph(offWindow, .4, .75, -1.64, .18, snowFlatMat, { sx: 1.5, sy: .24, sz: .55, seg: 11, cast: false });
cyl(offWindow, .035, .035, .3, 8, .16, -.05, .18, brassMat, { rz: .7, cast: false });
sph(offWindow, .055, .27, -.16, .18, brassMat, { seg: 9, cast: false });
for (let i = 0; i < 5; i++) cone(offWindow, .035, .42 + (i % 3) * .12, 6, -1 + i * .5, -1.95, .3, MAT(0xdceaf6, { roughness: .25, metalness: .1, transparent: true, opacity: .85 }), { rx: Math.PI, cast: false });
const shaftMat = BASIC(0xffd9a0, { transparent: true, opacity: .13, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const lightShaft = pln(offRoom, 2.3, 5.4, -2.55, 1.85, -1.55, shaftMat, { cast: false, recv: false });
lightShaft.rotation.set(.62, .18, -.34);
lightShaft.renderOrder = 14;
const shaft2 = pln(offRoom, 1.15, 4.6, -3.15, 2.0, -1.8, BASIC(0xffe4b8, { transparent: true, opacity: .09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), { cast: false, recv: false });
shaft2.rotation.set(.58, .12, -.3);
shaft2.renderOrder = 14;
const offDust = pointsSys(offRoom, 70, { size: .045, color: 0xffe2b0, opacity: .55 });
const offDustSeeds = [];
for (let i = 0; i < 70; i++) offDustSeeds.push([rand(setR, -4.4, -1.2), rand(setR, .5, 4.2), rand(setR, -3.2, .2), setR() * TAU]);
const radiator = grp(offRoom, -3.7, 0, -3.28);
for (let i = 0; i < 11; i++) {
  cyl(radiator, .085, .085, .92, 10, -1.05 + i * .21, .58, 0, MAT(0x8a8d90, { roughness: .45, metalness: .6 }), { cast: false });
  sph(radiator, .085, -1.05 + i * .21, 1.04, 0, metalMat, { seg: 9, cast: false });
}
tubeBetween(radiator, -1.2, 1.0, 0, 1.2, 1.0, 0, .045, metalDarkMat);
tubeBetween(radiator, -1.2, .18, 0, 1.2, .18, 0, .045, metalDarkMat);
tubeBetween(radiator, 1.2, .18, 0, 1.2, .02, -.2, .04, metalDarkMat);
cyl(radiator, .09, .09, .07, 12, 1.32, 1.0, 0, brassMat, { rz: Math.PI / 2, cast: false });
box(radiator, .16, .3, .3, -1.05, .15, 0, metalDarkMat, { cast: false });
box(radiator, .16, .3, .3, 1.05, .15, 0, metalDarkMat, { cast: false });
const rug = pln(offRoom, 5.6, 3.9, .3, .025, .55, MAT(0xffffff, { map: rugTex, roughness: .98 }), { rx: -Math.PI / 2, cast: false });
rug.rotation.z = .02;
for (let i = 0; i < 22; i++) {
  box(offRoom, .05, .015, .3, -2.32 + i * .25, .02, 2.62, MAT(0xd8c9a4, { roughness: .98 }), { ry: (i % 3 - 1) * .08, cast: false });
  box(offRoom, .05, .015, .3, -2.32 + i * .25, .02, -1.52, MAT(0xd8c9a4, { roughness: .98 }), { ry: (i % 4 - 1.5) * .07, cast: false });
}
const desk = grp(offRoom, .45, 0, -.75, 'desk');
box(desk, 3.5, .13, 1.7, 0, 1.04, 0, deskWoodMat, { ink: true });
box(desk, 3.62, .06, 1.82, 0, .965, 0, darkWoodMat);
box(desk, 3.3, .07, 1.5, 0, 1.12, 0, MAT(0x9a7850, { map: darkWoodTex, roughness: .6 }));
[-1.28, 1.28].forEach(px => {
  box(desk, .92, .94, 1.5, px, .48, 0, deskWoodMat, { ink: true });
  for (let dI = 0; dI < 3; dI++) {
    const dy = .78 - dI * .3;
    box(desk, .76, .24, .05, px, dy, .77, MAT(0x7a5a3c, { map: darkWoodTex, roughness: .72 }), { ink: true });
    box(desk, .6, .15, .03, px, dy, .8, MAT(0x66492e, { map: darkWoodTex, roughness: .78 }));
    cyl(desk, .028, .028, .3, 8, px, dy, .85, brassMat, { rz: Math.PI / 2 });
    sph(desk, .04, px - .16, dy, .84, brassMat, { seg: 9 });
    sph(desk, .04, px + .16, dy, .84, brassMat, { seg: 9 });
    cyl(desk, .03, .03, .04, 10, px, dy + .085, .81, metalDarkMat, { rx: Math.PI / 2 });
  }
  box(desk, 1.0, .1, 1.58, px, .05, 0, darkWoodMat);
});
box(desk, 1.6, .72, .07, 0, .58, -.66, MAT(0x6e5236, { map: darkWoodTex, roughness: .8 }));
box(desk, 1.5, .16, .05, 0, .86, .76, MAT(0x7a5a3c, { map: darkWoodTex, roughness: .72 }), { ink: true });
cyl(desk, .026, .026, .34, 8, 0, .86, .83, brassMat, { rz: Math.PI / 2 });
pln(desk, 1.7, 1.05, -.15, 1.165, .08, MAT(0x2e4a3a, { roughness: .92 }), { rx: -Math.PI / 2, cast: false });
box(desk, 1.74, .018, 1.09, -.15, 1.155, .08, leatherMat);
const deskMap = pln(desk, 1.05, .84, -1.08, 1.17, -.28, MAT(0xffffff, { map: mapTex, roughness: .92 }), { rx: -Math.PI / 2, cast: false });
deskMap.rotation.z = .16;
for (let i = 0; i < 7; i++) box(desk, .62, .022, .84, 1.02 + (i % 3) * .018, 1.17 + i * .024, -.34 + (i % 2) * .02, i % 2 ? paperMat : paperPrintMat, { ry: (i % 4 - 1.5) * .05 });
box(desk, .66, .03, .88, 1.03, 1.35, -.33, MAT(0x7d3a34, { roughness: .8 }), { ry: .07 });
for (let i = 0; i < 4; i++) box(desk, .5, .018, .68, .62, 1.165 + i * .02, .48, i % 2 ? paperPrintMat : paperMat, { ry: -.22 + i * .06 });
const inkwell = grp(desk, .28, 1.16, -.52);
cyl(inkwell, .11, .13, .13, 14, 0, .065, 0, MAT(0x1c2430, { roughness: .25, metalness: .3 }), { ink: true });
cyl(inkwell, .075, .075, .025, 14, 0, .14, 0, MAT(0x0a0e16, { roughness: .15, metalness: .2 }));
cyl(inkwell, .09, .1, .045, 14, .2, .025, .1, brassMat);
sph(inkwell, .035, .2, .06, .1, brassMat, { seg: 9 });
tubeBetween(desk, .3, 1.19, -.5, .62, 1.3, -.72, .016, MAT(0x2c2016, { roughness: .6 }));
cone(desk, .028, .11, 7, .28, 1.175, -.48, brassMat, { rz: 1.9, rx: .5 });
tubeBetween(desk, -.42, 1.175, .52, .05, 1.175, .4, .014, MAT(0x24304a, { roughness: .5 }));
cone(desk, .024, .09, 7, .1, 1.175, .39, metalMat, { rz: -1.75, ry: .25 });
tubeBetween(desk, -.5, 1.175, .62, -.08, 1.175, .58, .013, MAT(0x6e2f28, { roughness: .55 }));
box(desk, .52, .025, .07, -.72, 1.17, .55, MAT(0xc9a876, { map: woodTex, roughness: .85 }), { ry: .3 });
for (let i = 0; i < 9; i++) box(desk, .012, .028, .045, -.92 + i * .055, 1.172, .49 + i * .016, trunkDarkMat, { ry: .3, cast: false });
const stampSet = grp(desk, 1.42, 1.16, .42);
box(stampSet, .34, .06, .24, 0, .03, 0, metalDarkMat, { ink: true });
box(stampSet, .3, .035, .2, 0, .075, 0, MAT(0x2c3450, { roughness: .95 }));
box(stampSet, .2, .07, .13, .02, .13, -.02, MAT(0x8e2f28, { roughness: .7 }), { ry: .2 });
cyl(stampSet, .035, .05, .16, 10, .02, .24, -.02, darkWoodMat);
sph(stampSet, .065, .02, .35, -.02, MAT(0x5c3a22, { roughness: .6 }), { seg: 11 });
const telephone = grp(desk, -1.42, 1.16, .42);
telephone.rotation.y = .42;
box(telephone, .44, .2, .36, 0, .1, 0, MAT(0x1a1a1e, { roughness: .42, metalness: .25 }), { ink: true });
box(telephone, .4, .16, .32, 0, .26, -.02, MAT(0x222228, { roughness: .42, metalness: .25 }), { rx: -.18 });
cyl(telephone, .13, .13, .04, 20, 0, .3, .15, MAT(0xd8d2c0, { roughness: .6 }), { rx: Math.PI / 2 - .35 });
for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; sph(telephone, .018, Math.cos(a) * .09, .3 + Math.sin(a) * .085, .175, metalDarkMat, { seg: 7, cast: false }); }
cyl(telephone, .035, .035, .5, 9, 0, .46, -.04, MAT(0x1a1a1e, { roughness: .42 }), { rz: Math.PI / 2 });
cyl(telephone, .085, .065, .12, 12, -.27, .44, -.04, MAT(0x222228, { roughness: .42 }), { rz: Math.PI / 2 });
cyl(telephone, .085, .065, .12, 12, .27, .44, -.04, MAT(0x222228, { roughness: .42 }), { rz: Math.PI / 2 });
box(telephone, .07, .14, .07, -.17, .36, -.04, metalDarkMat);
box(telephone, .07, .14, .07, .17, .36, -.04, metalDarkMat);
for (let i = 0; i < 6; i++) tor(telephone, .055, .013, .3 + i * .045, .3 - i * .045, .12 + Math.sin(i * 1.4) * .04, MAT(0x141416, { roughness: .6 }), { ry: .8 });
const deskLamp = grp(desk, -1.5, 1.16, -.52, 'deskLamp');
cyl(deskLamp, .21, .25, .07, 18, 0, .035, 0, brassMat, { ink: true });
cyl(deskLamp, .035, .045, .62, 10, 0, .38, 0, brassMat);
sph(deskLamp, .06, 0, .7, 0, brassMat, { seg: 10 });
tubeBetween(deskLamp, 0, .7, 0, .3, .92, .08, .03, brassMat);
const lampShadeMat = MAT(0x1e5c42, { roughness: .38, metalness: .35, emissive: 0x1a4a34, emissiveIntensity: .5, side: THREE.DoubleSide });
const officeLampShade = cone(deskLamp, .34, .34, 20, .42, .94, .1, lampShadeMat, { rz: -.5, ink: true });
officeLampShade.scale.set(1, 1, .82);
const bulbMat = MAT(0xffe2a8, { emissive: 0xffbe5a, emissiveIntensity: 2.2, roughness: .3 });
sph(deskLamp, .085, .5, .86, .11, bulbMat, { seg: 12, cast: false });
cyl(deskLamp, .2, .26, .03, 18, .47, .83, .11, MAT(0xffe8bc, { emissive: 0xffc46a, emissiveIntensity: 1.1, transparent: true, opacity: .85 }), { rz: -.5, cast: false });
const lampLight = new THREE.PointLight(0xffc98a, 14, 7.5, 1.8);
lampLight.position.set(.55, .82, .25);
deskLamp.add(lampLight);
const mug = grp(desk, 1.5, 1.16, -.62);
cyl(mug, .09, .075, .17, 14, 0, .085, 0, MAT(0xd8d2c0, { roughness: .5 }), { ink: true });
cyl(mug, .078, .078, .02, 14, 0, .16, 0, MAT(0x2c1c10, { roughness: .35 }));
tor(mug, .055, .016, .1, .09, 0, MAT(0xd8d2c0, { roughness: .5 }));
const ashtray = grp(desk, .86, 1.16, .66);
cyl(ashtray, .13, .1, .05, 16, 0, .025, 0, MAT(0x5c6068, { roughness: .35, metalness: .6 }));
sph(ashtray, .07, .02, .055, 0, ashMat, { sy: .4, seg: 10 });
tubeBetween(ashtray, -.04, .07, .02, .14, .1, -.05, .014, MAT(0xe8e2d2, { roughness: .8 }));
sph(ashtray, .02, .15, .1, -.055, MAT(0xff8a3a, { emissive: 0xff6a1a, emissiveIntensity: 1.8 }), { seg: 8, cast: false });
const certificate = grp(desk, -.85, 1.185, .1, 'certificate');
certificate.rotation.y = .18;
box(certificate, .92, .018, .68, 0, 0, 0, paperMat, { ink: true });
pln(certificate, .9, .66, 0, .012, 0, MAT(0xffffff, { map: certTex, roughness: .9 }), { rx: -Math.PI / 2, cast: false });
box(certificate, .92, .012, .05, 0, .004, .36, MAT(0xe2d6b8, { roughness: .95 }), { rx: .18 });
cyl(certificate, .075, .082, .025, 18, -.3, .02, .17, MAT(0x8e2f28, { roughness: .55 }));
tor(certificate, .05, .01, -.3, .035, .17, MAT(0xc9a45c, { roughness: .5, metalness: .5 }), { rx: Math.PI / 2 });
function makeChair(parent, x, z, ry, cushionCol) {
  const g = grp(parent, x, 0, z);
  g.rotation.y = ry;
  box(g, .62, .09, .58, 0, .52, 0, darkWoodMat, { ink: true });
  box(g, .56, .07, .52, 0, .6, 0, MAT(cushionCol, { roughness: .92 }));
  [[-.26, -.24], [.26, -.24], [-.26, .24], [.26, .24]].forEach(p => {
    cyl(g, .032, .042, .52, 9, p[0], .26, p[1], darkWoodMat);
    sph(g, .045, p[0], .03, p[1], darkWoodMat, { seg: 9 });
  });
  tubeBetween(g, -.26, .18, -.24, .26, .18, -.24, .024, darkWoodMat);
  tubeBetween(g, -.26, .18, .24, .26, .18, .24, .024, darkWoodMat);
  tubeBetween(g, -.26, .18, -.24, -.26, .18, .24, .024, darkWoodMat);
  tubeBetween(g, .26, .18, -.24, .26, .18, .24, .024, darkWoodMat);
  box(g, .07, .78, .07, -.27, .95, -.27, darkWoodMat);
  box(g, .07, .78, .07, .27, .95, -.27, darkWoodMat);
  box(g, .62, .16, .06, 0, 1.3, -.27, deskWoodMat, { ink: true });
  box(g, .56, .07, .05, 0, 1.06, -.27, darkWoodMat);
  box(g, .56, .07, .05, 0, .86, -.27, darkWoodMat);
  box(g, .4, .34, .045, 0, 1.12, -.25, MAT(cushionCol, { roughness: .92 }));
  sph(g, .05, -.27, 1.38, -.27, darkWoodMat, { seg: 9 });
  sph(g, .05, .27, 1.38, -.27, darkWoodMat, { seg: 9 });
  return g;
}
makeChair(offRoom, .45, .62, Math.PI, 0x5c3a34);
makeChair(offRoom, -1.15, -2.05, .24, 0x3d4a3a);
makeChair(offRoom, 2.15, -1.95, -.3, 0x4a3d2c);
const armchair = grp(offRoom, 4.15, 0, 1.15);
armchair.rotation.y = -.72;
box(armchair, .95, .42, .9, 0, .34, 0, MAT(0x5c4034, { map: charTex, roughness: .88 }), { ink: true });
box(armchair, .85, .18, .8, 0, .62, .04, MAT(0x6e4c3c, { roughness: .9 }));
box(armchair, .95, .95, .24, 0, .95, -.42, MAT(0x5c4034, { map: charTex, roughness: .88 }), { rx: -.12, ink: true });
box(armchair, .2, .5, .85, -.56, .72, 0, MAT(0x54382c, { roughness: .88 }), { ink: true });
box(armchair, .2, .5, .85, .56, .72, 0, MAT(0x54382c, { roughness: .88 }), { ink: true });
cyl(armchair, .11, .11, .85, 12, -.56, 1.0, 0, MAT(0x6e4c3c, { roughness: .9 }), { rx: Math.PI / 2 });
cyl(armchair, .11, .11, .85, 12, .56, 1.0, 0, MAT(0x6e4c3c, { roughness: .9 }), { rx: Math.PI / 2 });
[[-.42, -.36], [.42, -.36], [-.42, .36], [.42, .36]].forEach(p => cyl(armchair, .04, .055, .16, 9, p[0], .08, p[1], darkWoodMat));
const filingCabinet = grp(offRoom, 4.85, 0, -3.05);
box(filingCabinet, 1.05, 2.15, .78, 0, 1.08, 0, MAT(0x5c6066, { roughness: .48, metalness: .6 }), { ink: true });
for (let i = 0; i < 4; i++) {
  const dy = 1.86 - i * .5;
  box(filingCabinet, .9, .42, .05, 0, dy, .41, MAT(0x6a6e74, { roughness: .45, metalness: .62 }), { ink: true });
  box(filingCabinet, .34, .1, .03, 0, dy + .09, .45, brassMat);
  box(filingCabinet, .28, .06, .035, 0, dy + .09, .455, paperMat);
  cyl(filingCabinet, .025, .025, .36, 8, 0, dy - .1, .47, metalDarkMat, { rz: Math.PI / 2 });
  cyl(filingCabinet, .032, .032, .04, 10, .34, dy + .1, .44, metalDarkMat, { rx: Math.PI / 2 });
}
box(filingCabinet, .7, .05, .52, -.08, 2.19, 0, paperPrintMat, { ry: .14 });
box(filingCabinet, .62, .09, .46, .1, 2.25, -.05, MAT(0x7d3a34, { roughness: .82 }), { ry: -.1 });
cyl(filingCabinet, .09, .11, .24, 12, -.34, 2.28, .2, MAT(0x3d4a3a, { roughness: .6, metalness: .3 }));
const wallMap = grp(offRoom, 1.85, 3.25, -3.52);
box(wallMap, 3.1, 2.5, .09, 0, 0, -.03, darkWoodMat, { cast: false });
pln(wallMap, 2.9, 2.3, 0, 0, .03, MAT(0xffffff, { map: mapTex, roughness: .94 }), { cast: false });
box(wallMap, 3.16, .1, .12, 0, 1.28, 0, darkWoodMat, { cast: false });
box(wallMap, 3.16, .1, .12, 0, -1.28, 0, darkWoodMat, { cast: false });
cyl(wallMap, .05, .05, 3.3, 10, 0, -1.42, .05, woodMat, { rz: Math.PI / 2, cast: false });
sph(wallMap, .075, -1.68, -1.42, .05, darkWoodMat, { seg: 10, cast: false });
sph(wallMap, .075, 1.68, -1.42, .05, darkWoodMat, { seg: 10, cast: false });
const mapPins = [[-.72, .62, 0xb03a30], [-.18, .88, 0x2e4a73], [.48, .34, 0xb03a30], [.82, -.18, 0xc8a83c], [.1, -.52, 0xb03a30], [-.55, -.3, 0x2e6e4a], [.95, .72, 0x2e4a73], [-.95, .05, 0xc8a83c]];
mapPins.forEach(p => {
  sph(wallMap, .05, p[0], p[1], .09, MAT(p[2], { roughness: .35, metalness: .2 }), { seg: 11, cast: false });
  cyl(wallMap, .012, .012, .09, 6, p[0], p[1], .045, metalMat, { rx: Math.PI / 2, cast: false });
});
[[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 0], [6, 2], [7, 0]].forEach(l => {
  tubeBetween(wallMap, mapPins[l[0]][0], mapPins[l[0]][1], .1, mapPins[l[1]][0], mapPins[l[1]][1], .1, .011, MAT(0x8e2f28, { roughness: .8 }));
});
const framedPicture = grp(offRoom, -5.52, 3.3, -.6);
framedPicture.rotation.y = Math.PI / 2;
box(framedPicture, 1.9, 1.35, .09, 0, 0, -.02, MAT(0x8a6a34, { roughness: .45, metalness: .55 }), { cast: false });
pln(framedPicture, 1.68, 1.13, 0, 0, .035, MAT(0xffffff, { map: pictureTex, roughness: .85 }), { cast: false });
box(framedPicture, 1.98, .09, .12, 0, .7, 0, MAT(0x6e5226, { roughness: .5, metalness: .5 }), { cast: false });
box(framedPicture, 1.98, .09, .12, 0, -.7, 0, MAT(0x6e5226, { roughness: .5, metalness: .5 }), { cast: false });
const wallClock = grp(offRoom, 5.52, 3.9, -1.2);
wallClock.rotation.y = -Math.PI / 2;
cyl(wallClock, .46, .46, .1, 26, 0, 0, 0, darkWoodMat, { rx: Math.PI / 2, cast: false });
cyl(wallClock, .4, .4, .11, 26, 0, 0, .01, MAT(0xf0e8d2, { roughness: .8 }), { rx: Math.PI / 2, cast: false });
for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; box(wallClock, .03, i % 3 === 0 ? .11 : .07, .02, Math.sin(a) * .32, Math.cos(a) * .32, .075, trunkDarkMat, { rz: -a, cast: false }); }
box(wallClock, .04, .26, .02, .05, .1, .08, trunkDarkMat, { rz: -.5, cast: false });
box(wallClock, .03, .34, .02, -.1, .06, .085, trunkDarkMat, { rz: 1.15, cast: false });
sph(wallClock, .04, 0, 0, .09, brassMat, { seg: 9, cast: false });
box(wallClock, .3, .62, .14, 0, -.78, -.02, darkWoodMat, { cast: false });
cyl(wallClock, .09, .09, .05, 16, 0, -.72, .06, brassMat, { rx: Math.PI / 2, cast: false });
tubeBetween(wallClock, 0, -.45, .05, .06, -.98, .05, .014, brassMat);
sph(wallClock, .07, .07, -1.04, .05, brassMat, { seg: 10, cast: false });
const officeCalendar = grp(offRoom, 4.35, 3.15, -3.54);
box(officeCalendar, .78, 1.02, .04, 0, 0, 0, paperMat, { cast: false });
box(officeCalendar, .78, .24, .045, 0, .39, .005, MAT(0x8e2f28, { roughness: .85 }), { cast: false });
for (let rI = 0; rI < 5; rI++) for (let cI = 0; cI < 7; cI++) {
  const isDay = rI === 3 && cI === 5;
  box(officeCalendar, .075, .075, .05, -.3 + cI * .1, .14 - rI * .13, .005, isDay ? MAT(0xb03a30, { roughness: .7 }) : MAT(0xd8cdb2, { roughness: .95 }), { cast: false });
}
cyl(officeCalendar, .02, .02, .7, 8, 0, .55, .03, metalDarkMat, { rz: Math.PI / 2, cast: false });
const stove = grp(offRoom, -4.75, 0, -2.55);
cyl(stove, .52, .58, 1.25, 18, 0, .78, 0, MAT(0x2a2a2e, { roughness: .55, metalness: .55 }), { ink: true });
cyl(stove, .6, .6, .09, 18, 0, 1.44, 0, metalDarkMat);
cyl(stove, .62, .62, .07, 18, 0, .14, 0, metalDarkMat);
for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; cyl(stove, .04, .055, .18, 8, Math.cos(a) * .42, .09, Math.sin(a) * .42, metalDarkMat); }
box(stove, .52, .62, .07, 0, .72, .53, MAT(0x1e1e22, { roughness: .5, metalness: .55 }), { ink: true });
const emberMat = MAT(0xff8a3a, { emissive: 0xff6a1a, emissiveIntensity: 2.0, roughness: .5 });
box(stove, .36, .4, .04, 0, .72, .575, emberMat, { cast: false });
for (let i = 0; i < 3; i++) box(stove, .38, .045, .045, 0, .58 + i * .15, .6, metalDarkMat, { cast: false });
cyl(stove, .03, .03, .3, 8, .34, .72, .58, brassMat, { cast: false });
sph(stove, .045, .34, .9, .58, brassMat, { seg: 9, cast: false });
cyl(stove, .17, .17, 2.5, 14, 0, 2.7, -.12, MAT(0x333338, { roughness: .5, metalness: .6 }));
tor(stove, .42, .17, 0, 3.95, -.54, MAT(0x333338, { roughness: .5, metalness: .6 }), { ry: Math.PI / 2 });
cyl(stove, .17, .17, 1.5, 14, 0, 4.36, -1.15, MAT(0x333338, { roughness: .5, metalness: .6 }), { rx: Math.PI / 2 });
for (let i = 0; i < 3; i++) tor(stove, .185, .03, 0, 1.95 + i * .85, -.12, metalDarkMat, { rx: Math.PI / 2 });
const kettle = grp(stove, .22, 1.49, .18);
sph(kettle, .24, 0, .14, 0, MAT(0x3c4046, { roughness: .4, metalness: .65 }), { sy: .82, seg: 14 });
cyl(kettle, .09, .11, .08, 12, 0, .34, 0, metalDarkMat);
tubeBetween(kettle, .18, .14, 0, .4, .3, 0, .045, metalDarkMat);
tor(kettle, .17, .025, 0, .36, 0, metalDarkMat);
const stoveLight = new THREE.PointLight(0xff8a3a, 5, 5.5, 1.9);
stoveLight.position.set(0, .85, .95);
stove.add(stoveLight);
const logBasket = grp(offRoom, -3.85, 0, -2.9);
cyl(logBasket, .42, .34, .5, 14, 0, .25, 0, MAT(0x8a6a42, { map: woodTex, roughness: .95 }), { ink: true });
tor(logBasket, .42, .035, 0, .5, 0, darkWoodMat, { rx: Math.PI / 2 });
for (let i = 0; i < 6; i++) {
  const a = i / 6 * TAU;
  cyl(logBasket, .075, .085, .85, 9, Math.cos(a) * .18, .62, Math.sin(a) * .18, barkMat, { rx: Math.sin(a) * .5, rz: -Math.cos(a) * .5 });
  cyl(logBasket, .075, .075, .04, 10, Math.cos(a) * .38, .98, Math.sin(a) * .38, MAT(0xc9a876, { map: woodTex, roughness: .9 }), { rx: Math.sin(a) * .5, rz: -Math.cos(a) * .5 });
}
const bookshelf = grp(offRoom, -5.25, 0, 1.6);
bookshelf.rotation.y = Math.PI / 2;
box(bookshelf, 2.5, 3.3, .14, 0, 1.65, -.24, darkWoodMat, { cast: false });
box(bookshelf, .13, 3.3, .58, -1.22, 1.65, 0, darkWoodMat);
box(bookshelf, .13, 3.3, .58, 1.22, 1.65, 0, darkWoodMat);
box(bookshelf, 2.58, .16, .64, 0, 3.36, 0, darkWoodMat, { ink: true });
box(bookshelf, 2.58, .2, .64, 0, .1, 0, darkWoodMat);
for (let sI = 0; sI < 4; sI++) box(bookshelf, 2.34, .09, .56, 0, .72 + sI * .78, 0, woodMat);
const bookCols = [0x7d3a34, 0x2e4a5c, 0x3d5a3a, 0x8a6a34, 0x5c3a5e, 0x9a5a34, 0x34495e, 0x6e2f2c, 0x4a5c3a, 0xb08a4a, 0x3a3a4a, 0x7a4a5c];
const offBookRows0 = [
  [0.124, 0.50, 0.40, 0, 0.20],
  [0.099, 0.47, 0.44, 1, -0.029],
  [0.135, 0.53, 0.36, 2, 0.029],
  [0.138, 0.43, 0.45, 3, -0.002],
  [0.137, 0.63, 0.45, 4, 0.013],
  [0.097, 0.47, 0.46, 5, 0.002],
  [0.098, 0.50, 0.45, 6, 0.014],
  [0.109, 0.61, 0.39, 7, 0.008],
  [0.082, 0.57, 0.38, 8, -0.006],
  [0.087, 0.64, 0.36, 9, 0.14],
  [0.149, 0.56, 0.43, 10, 0.010],
  [0.085, 0.59, 0.42, 11, 0.001],
  [0.118, 0.57, 0.41, 0, -0.027],
  [0.082, 0.51, 0.40, 1, -0.020],
  [0.087, 0.43, 0.40, 2, 0.005],
  [0.101, 0.49, 0.35, 3, 0.028],
  [0.102, 0.43, 0.36, 4, -0.026],
  [0.126, 0.61, 0.41, 5, -0.024],
  [0.072, 0.61, 0.34, 6, 0.15],
  [0.114, 0.59, 0.44, 7, -0.002],
  [0.090, 0.46, 0.38, 8, 0.007],
];
const offBookRows1 = [
  [0.080, 0.44, 0.41, 3, 0.15],
  [0.104, 0.53, 0.36, 4, 0.022],
  [0.133, 0.48, 0.40, 5, 0.020],
  [0.135, 0.44, 0.45, 6, 0.019],
  [0.145, 0.44, 0.41, 7, 0.010],
  [0.090, 0.55, 0.39, 8, 0.008],
  [0.118, 0.43, 0.41, 9, -0.010],
  [0.102, 0.61, 0.38, 10, 0.024],
  [0.107, 0.46, 0.35, 11, 0.001],
  [0.147, 0.49, 0.35, 0, 0.15],
  [0.104, 0.62, 0.46, 1, 0.001],
  [0.089, 0.43, 0.46, 2, -0.003],
  [0.086, 0.55, 0.35, 3, 0.023],
  [0.107, 0.60, 0.44, 4, -0.028],
  [0.145, 0.51, 0.41, 5, 0.009],
  [0.081, 0.53, 0.41, 6, 0.028],
  [0.112, 0.58, 0.44, 7, -0.001],
  [0.071, 0.53, 0.35, 8, 0.021],
  [0.092, 0.49, 0.46, 9, 0.16],
  [0.071, 0.45, 0.45, 10, -0.003],
  [0.108, 0.57, 0.37, 11, -0.019],
];
const offBookRows2 = [
  [0.146, 0.60, 0.43, 6, 0.20],
  [0.086, 0.62, 0.44, 7, 0.001],
  [0.130, 0.62, 0.40, 8, 0.022],
  [0.072, 0.43, 0.41, 9, 0.022],
  [0.134, 0.62, 0.44, 10, 0.018],
  [0.112, 0.52, 0.45, 11, 0.024],
  [0.077, 0.50, 0.41, 0, -0.027],
  [0.099, 0.51, 0.43, 1, 0.021],
  [0.112, 0.63, 0.35, 2, -0.006],
  [0.091, 0.45, 0.38, 3, 0.19],
  [0.082, 0.61, 0.39, 4, 0.011],
  [0.150, 0.53, 0.36, 5, -0.011],
  [0.111, 0.61, 0.35, 6, 0.018],
  [0.104, 0.57, 0.44, 7, 0.028],
  [0.083, 0.45, 0.39, 8, -0.003],
  [0.146, 0.61, 0.41, 9, -0.013],
  [0.126, 0.43, 0.41, 10, -0.004],
  [0.141, 0.45, 0.42, 11, -0.007],
  [0.077, 0.51, 0.41, 0, 0.15],
  [0.141, 0.56, 0.39, 1, -0.015],
  [0.134, 0.51, 0.39, 2, -0.008],
];
const offBookRows3 = [
  [0.119, 0.46, 0.43, 9, 0.21],
  [0.103, 0.58, 0.45, 10, -0.007],
  [0.086, 0.45, 0.43, 11, 0.027],
  [0.098, 0.61, 0.43, 0, 0.004],
  [0.115, 0.55, 0.39, 1, -0.001],
  [0.102, 0.45, 0.36, 2, -0.026],
  [0.076, 0.49, 0.41, 3, 0.027],
  [0.096, 0.44, 0.41, 4, -0.011],
  [0.102, 0.45, 0.39, 5, 0.018],
  [0.130, 0.63, 0.38, 6, 0.15],
  [0.103, 0.43, 0.44, 7, -0.008],
  [0.127, 0.51, 0.41, 8, -0.008],
  [0.075, 0.63, 0.46, 9, 0.001],
  [0.122, 0.54, 0.36, 10, -0.011],
  [0.127, 0.46, 0.44, 11, -0.025],
  [0.076, 0.43, 0.41, 0, 0.013],
  [0.072, 0.47, 0.41, 1, -0.013],
  [0.121, 0.63, 0.34, 2, 0.006],
  [0.138, 0.45, 0.40, 3, 0.19],
  [0.073, 0.59, 0.45, 4, -0.025],
  [0.103, 0.47, 0.41, 5, 0.023],
];
[offBookRows0, offBookRows1, offBookRows2, offBookRows3].forEach((shelfRows, sI) => {
  let bx = -1.12;
  const baseY = .765 + sI * .78;
  shelfRows.forEach((b, i) => {
    if (bx + b[0] > 1.14) return;
    const book = box(bookshelf, b[0], b[1], b[2], bx + b[0] / 2, baseY + b[1] / 2, -.02 + (i % 3) * .015, MAT(bookCols[b[3]], { roughness: .88 }), { rz: b[4] });
    box(bookshelf, b[0] * .72, .035, .02, bx + b[0] / 2, baseY + b[1] * .8, b[2] / 2 - .005, MAT(0xc9a45c, { roughness: .55, metalness: .45 }), { rz: b[4], cast: false });
    box(bookshelf, b[0] * .72, .025, .02, bx + b[0] / 2, baseY + b[1] * .22, b[2] / 2 - .005, MAT(0xe4d8b8, { roughness: .9 }), { rz: b[4], cast: false });
    if (i % 6 === 3) box(bookshelf, b[0] * .8, b[1] * .3, .015, bx + b[0] / 2, baseY + b[1] * .52, b[2] / 2 - .002, MAT(0xd8cdb2, { roughness: .92 }), { rz: b[4], cast: false });
    bx += b[0] + .012 + (i % 7 === 5 ? .09 : 0);
  });
});
for (let i = 0; i < 4; i++) box(bookshelf, .58 - i * .05, .09, .42, .78, 3.5 + i * .095, 0, MAT(bookCols[(i * 3 + 1) % 12], { roughness: .88 }), { ry: (i % 2 ? .09 : -.07) });
const globeStand = grp(offRoom, 3.3, 0, -2.85);
cyl(globeStand, .3, .38, .08, 16, 0, .04, 0, darkWoodMat);
cyl(globeStand, .05, .07, .85, 10, 0, .48, 0, darkWoodMat);
const globe = grp(globeStand, 0, 1.28, 0);
globe.rotation.z = .41;
sph(globe, .42, 0, 0, 0, MAT(0x7a9ab8, { roughness: .55 }), { seg: 22 });
[[.2, .18, .34, .2], [-.26, .05, .3, .16], [.05, -.24, .36, .15], [-.12, .3, .26, .13], [.32, -.12, .24, .12]].forEach(p => {
  sph(globe, p[3], p[0], p[1], p[2], MAT(0x9a8a5c, { roughness: .8 }), { sx: 1.25, sy: .8, sz: .4, seg: 10, cast: false });
});
tor(globe, .45, .022, 0, 0, 0, brassMat, { ry: .5 });
const coatStand = grp(offRoom, 5.05, 0, .9);
cyl(coatStand, .34, .42, .09, 16, 0, .045, 0, darkWoodMat);
cyl(coatStand, .045, .06, 2.15, 10, 0, 1.1, 0, darkWoodMat);
sph(coatStand, .08, 0, 2.22, 0, darkWoodMat, { seg: 11 });
for (let i = 0; i < 6; i++) {
  const a = i / 6 * TAU + .3;
  tubeBetween(coatStand, 0, 1.98 - (i % 2) * .22, 0, Math.cos(a) * .42, 2.14 - (i % 2) * .22, Math.sin(a) * .42, .028, darkWoodMat);
  sph(coatStand, .045, Math.cos(a) * .44, 2.16 - (i % 2) * .22, Math.sin(a) * .44, brassMat, { seg: 9 });
}
function makeHelmet(parent, x, y, z, ry) {
  const g = grp(parent, x, y, z);
  g.rotation.y = ry;
  g.rotation.z = .14;
  sph(g, .21, 0, 0, 0, MAT(0x3f463c, { roughness: .42, metalness: .55 }), { sy: .78, seg: 18, ink: true });
  cyl(g, .27, .3, .07, 20, 0, -.1, 0, MAT(0x363d34, { roughness: .45, metalness: .55 }));
  tor(g, .215, .018, 0, -.05, 0, MAT(0x2c322c, { roughness: .5, metalness: .5 }), { rx: Math.PI / 2 });
  box(g, .05, .2, .02, .2, -.2, 0, leatherMat, { rz: .2 });
  return g;
}
makeHelmet(coatStand, .42, 2.02, .14, .6);
makeHelmet(coatStand, -.36, 1.82, -.26, -1.2);
const hangingCoat = grp(coatStand, -.42, 1.98, .2);
hangingCoat.rotation.y = .9;
cone(hangingCoat, .34, 1.15, 12, 0, -.62, 0, MAT(0x3d4438, { roughness: .94 }), { sx: 1, sz: .62, ink: true });
box(hangingCoat, .44, .3, .2, 0, -.22, 0, MAT(0x454e40, { roughness: .94 }));
box(hangingCoat, .09, .62, .09, -.3, -.5, .02, MAT(0x3d4438, { roughness: .94 }), { rz: .16 });
box(hangingCoat, .09, .62, .09, .3, -.5, .02, MAT(0x3d4438, { roughness: .94 }), { rz: -.16 });
for (let i = 0; i < 4; i++) sph(hangingCoat, .028, 0, -.34 - i * .2, .17, brassMat, { seg: 8, cast: false });
box(hangingCoat, .5, .09, .24, 0, -.78, 0, leatherMat);
const scarf = grp(coatStand, .3, 1.8, -.34);
box(scarf, .14, .85, .05, 0, -.42, 0, MAT(0x7d3a34, { roughness: .96 }), { rz: .08 });
box(scarf, .14, .62, .05, .13, -.3, .03, MAT(0x8e443c, { roughness: .96 }), { rz: -.12 });
for (let i = 0; i < 4; i++) box(scarf, .025, .14, .02, -.05 + i * .035, -.9, 0, MAT(0xd8c9a4, { roughness: .96 }), { cast: false });
const sideTable = grp(offRoom, 3.35, 0, 1.5);
cyl(sideTable, .52, .52, .07, 20, 0, .78, 0, deskWoodMat, { ink: true });
cyl(sideTable, .06, .09, .74, 12, 0, .38, 0, darkWoodMat);
cyl(sideTable, .34, .4, .07, 16, 0, .04, 0, darkWoodMat);
box(sideTable, .44, .07, .32, -.08, .855, .04, MAT(0x2e4a5c, { roughness: .88 }), { ry: .24 });
box(sideTable, .38, .06, .28, -.06, .92, .03, MAT(0x7d3a34, { roughness: .88 }), { ry: .05 });
cyl(sideTable, .07, .055, .13, 12, .28, .885, -.16, MAT(0xd8d2c0, { roughness: .5 }));
tor(sideTable, .042, .013, .355, .885, -.16, MAT(0xd8d2c0, { roughness: .5 }));
const doorGroup = grp(offRoom, 5.52, 0, 2.9);
doorGroup.rotation.y = -Math.PI / 2;
box(doorGroup, 1.25, 2.9, .14, 0, 1.45, -.04, darkWoodMat, { cast: false });
box(doorGroup, 1.05, 2.7, .1, 0, 1.35, .03, MAT(0x5c4630, { map: darkWoodTex, roughness: .82 }), { ink: true });
[[.72, 2.05], [.72, .85]].forEach(p => {
  box(doorGroup, .72, .95, .05, 0, p[1], .09, MAT(0x4c3824, { map: darkWoodTex, roughness: .85 }));
  box(doorGroup, .58, .8, .04, 0, p[1], .11, MAT(0x66492e, { map: darkWoodTex, roughness: .82 }));
});
sph(doorGroup, .065, -.4, 1.32, .14, brassMat, { seg: 11 });
cyl(doorGroup, .035, .035, .1, 9, -.4, 1.32, .08, brassMat, { rx: Math.PI / 2 });
box(doorGroup, .09, .22, .04, -.4, 1.12, .1, brassMat);
const gndSaplingRows = [
  [-7.04, -2.83, 1.65, -0.028, 0.67, 6000, 0],
  [6.56, 2.70, 2.47, 0.015, 0.69, 6019, 1],
  [-5.49, 3.52, 2.49, 0.023, 0.94, 6038, 2],
  [-10.31, 0.58, 2.50, -0.060, 0.82, 6057, 3],
  [-4.21, -1.22, 1.26, 0.020, 0.60, 6076, 0],
  [0.03, 1.45, 2.33, 0.010, 0.52, 6095, 1],
  [2.85, -1.31, 1.21, 0.006, 0.64, 6114, 2],
  [7.15, -2.24, 1.92, -0.040, 0.72, 6133, 3],
  [-7.33, -1.45, 1.23, -0.039, 0.98, 6152, 0],
  [6.38, -1.78, 2.43, 0.052, 0.65, 6171, 1],
  [12.65, 3.50, 1.29, 0.040, 0.52, 6190, 2],
  [12.38, -1.20, 1.50, -0.028, 0.51, 6209, 3],
  [5.16, 1.32, 2.06, -0.014, 0.83, 6228, 0],
  [-0.06, -3.29, 1.70, -0.019, 0.84, 6247, 1],
  [3.33, -3.86, 1.91, 0.001, 0.81, 6266, 2],
  [-11.61, 1.53, 1.53, 0.010, 0.97, 6285, 3],
  [5.13, -6.25, 1.53, 0.019, 0.84, 6304, 0],
  [10.56, 2.67, 1.12, -0.026, 0.68, 6323, 1],
  [3.62, -6.16, 1.59, 0.051, 0.63, 6342, 2],
  [-1.91, 2.44, 1.99, 0.008, 0.54, 6361, 3],
  [12.84, -7.17, 1.25, 0.051, 0.80, 6380, 0],
  [-7.77, -6.49, 2.40, 0.012, 0.73, 6399, 1],
  [1.67, -1.74, 2.21, -0.015, 0.51, 6418, 2],
  [10.74, -6.36, 1.35, -0.000, 0.68, 6437, 3],
  [-5.92, 1.23, 2.34, 0.019, 0.73, 6456, 0],
  [-11.34, -7.31, 1.52, 0.045, 0.51, 6475, 1],
];
gndSaplingRows.forEach(p => { if (Math.hypot(p[0] - 1.5, p[1] - .35) > 2.6) makePine(gndForest, p[0], p[1], p[2], p[3], p[4], p[5], p[6]); });
const gndFallenBranchRows = [
  [2.75, -6.24, 0.93, 1.82],
  [3.84, 2.99, 1.49, 0.60],
  [-0.06, 2.79, 1.57, 1.03],
  [-7.11, 2.42, 2.07, 2.70],
  [-6.02, 2.89, 1.34, 2.09],
  [-6.81, 2.61, 1.33, 3.11],
  [-0.60, -3.80, 1.10, 0.07],
  [-6.15, -1.16, 1.03, 1.27],
  [-2.52, -2.12, 1.29, 2.35],
  [-7.18, -2.46, 1.97, 2.43],
  [4.85, -1.98, 0.86, 1.96],
  [3.32, -3.99, 1.84, 2.94],
  [-3.88, 1.55, 1.26, 0.55],
  [-10.46, -3.42, 1.98, 1.17],
  [-7.60, -2.09, 2.00, 2.41],
  [11.42, 2.00, 0.97, 2.53],
  [-0.17, -6.34, 2.04, 1.52],
  [-4.19, 0.77, 1.74, 1.42],
  [-0.64, -3.06, 1.09, 2.90],
  [-11.76, 1.39, 1.76, 1.55],
  [9.56, -4.38, 1.81, 1.80],
  [-0.27, 0.28, 1.88, 1.84],
  [0.35, -3.96, 1.70, 2.29],
  [5.72, 0.45, 0.92, 2.08],
  [11.11, -6.82, 1.43, 1.32],
  [3.34, 2.25, 2.02, 3.04],
  [-9.23, -0.04, 1.06, 1.52],
  [-7.73, 0.40, 0.85, 2.80],
  [3.90, -5.44, 1.90, 2.40],
  [-8.53, -5.36, 1.59, 1.33],
  [-0.15, -1.14, 1.76, 1.85],
  [3.99, 2.93, 2.20, 1.97],
  [-3.87, 1.64, 0.82, 1.74],
  [1.03, -4.03, 2.05, 2.02],
];
gndFallenBranchRows.forEach((b, i) => {
  const g = grp(gndForest, b[0], .08, b[1]);
  g.rotation.y = b[3];
  cyl(g, .025, .055, b[2], 7, 0, 0, 0, barkMat, { rz: Math.PI / 2 - .06 });
  cone(g, .2, b[2] * .55, 7, b[2] * .22, .05, .08, pineSolidMats[i % 4], { rz: -1.62 });
  cone(g, .15, b[2] * .42, 7, -b[2] * .18, .02, -.1, needleMats[i % 4], { rz: -1.8 });
  sph(g, .2, b[2] * .2, .16, .05, snowFlatMat, { sx: 1.7, sy: .32, sz: .9, seg: 9 });
  tubeBetween(g, -b[2] * .3, .02, 0, -b[2] * .52, .3, .22, .018, trunkDarkMat);
  tubeBetween(g, b[2] * .1, .03, 0, b[2] * .3, .34, -.24, .016, trunkDarkMat);
});
const gndPineConeRows = [
  [0.77, -4.62, 1.28, 0.29],
  [6.90, 1.61, 1.15, 0.25],
  [3.43, 4.11, 1.18, 2.23],
  [6.41, 3.76, 0.83, 1.68],
  [10.37, -5.51, 1.24, 0.17],
  [-10.07, 1.26, 0.92, 1.67],
  [-8.06, -6.26, 1.12, 2.45],
  [8.63, -3.58, 1.29, 1.63],
  [3.46, -0.75, 1.12, 0.76],
  [3.79, -2.68, 0.84, 2.24],
  [3.88, -0.23, 0.93, 1.07],
  [3.01, -1.73, 1.25, 1.33],
  [5.92, -3.88, 1.05, 2.19],
  [9.95, 0.04, 1.09, 0.01],
  [-7.48, -3.84, 1.14, 1.13],
  [3.78, 2.98, 0.71, 2.89],
  [5.11, -4.47, 1.10, 1.35],
  [-6.62, -5.00, 1.18, 3.00],
  [4.57, -0.14, 1.07, 2.08],
  [4.45, -1.54, 0.83, 1.05],
  [-6.75, 4.13, 1.07, 2.34],
  [5.79, -2.44, 1.23, 2.55],
  [-6.94, 2.51, 0.74, 1.09],
  [1.91, 1.59, 0.84, 2.97],
  [-6.76, -4.97, 1.07, 0.07],
  [-3.66, 3.27, 1.25, 2.54],
  [4.42, -0.82, 0.84, 2.87],
  [-10.80, -6.19, 1.15, 1.97],
  [-10.27, -6.14, 1.05, 1.34],
  [8.11, -1.21, 0.93, 1.81],
];
gndPineConeRows.forEach(p => {
  const g = grp(gndForest, p[0], .05, p[1]);
  g.rotation.y = p[3];
  cone(g, .07 * p[2], .24 * p[2], 8, 0, .03, 0, MAT(0x5c4026, { roughness: .95 }), { rx: Math.PI / 2.25 });
  for (let k = 0; k < 3; k++) tor(g, .055 * p[2] - k * .012, .014, 0, .035 + k * .012, -.05 + k * .055, trunkDarkMat, { rx: Math.PI / 2.25 });
  sph(g, .08 * p[2], .03, .09, .02, snowFlatMat, { sx: 1.1, sy: .45, sz: 1.3, seg: 8 });
});
for (let i = 0; i < 14; i++) {
  const tx = -8.5 + i * .62, tz = 3.3 - Math.sin(i * .8) * .5;
  sph(gndForest, .09, tx, .015, tz + (i % 2 ? .14 : -.14), snowDeepMat, { sx: 1.5, sy: .12, sz: .75, ry: .5, seg: 9, cast: false });
  sph(gndForest, .05, tx + .13, .015, tz + (i % 2 ? .22 : -.06), snowDeepMat, { sx: 1.3, sy: .12, sz: .7, ry: .5, seg: 8, cast: false });
}
const gndSignpost = grp(gndForest, 6.2, 0, .9);
gndSignpost.rotation.y = -.4;
cyl(gndSignpost, .06, .08, 2.0, 9, 0, 1.0, 0, darkWoodMat);
box(gndSignpost, 1.15, .24, .05, .42, 1.72, 0, woodMat, { ink: true });
cone(gndSignpost, .17, .34, 4, 1.12, 1.72, 0, woodMat, { rz: -Math.PI / 2, sy: .72 });
box(gndSignpost, .95, .22, .05, -.36, 1.38, 0, MAT(0x8a6c48, { map: woodTex, roughness: .9 }), { ink: true });
cone(gndSignpost, .15, .3, 4, -.95, 1.38, 0, MAT(0x8a6c48, { map: woodTex, roughness: .9 }), { rz: Math.PI / 2, sy: .7 });
sph(gndSignpost, .3, .4, 1.88, 0, snowFlatMat, { sx: 1.9, sy: .3, sz: .7, seg: 10 });
sph(gndSignpost, .13, 0, 2.04, 0, snowFlatMat, { sx: 1.1, sy: .5, sz: 1.1, seg: 9 });
sph(gndSignpost, .42, 0, -.04, 0, snowFlatMat, { sx: 1.3, sy: .18, sz: 1.15, seg: 11, cast: false });
const wrkDebrisRows2 = [
  [7.03, -0.71, 1.26, 0.32, 0.79, 0.23, 0.26, 0, 0],
  [-9.72, 4.07, 0.38, 0.24, 0.17, 0.52, 0.36, 1, 1],
  [-4.66, 0.47, 0.59, 0.05, 0.85, 1.86, 0.21, 2, 2],
  [-5.85, -3.45, 0.64, 0.15, 0.51, 1.86, 0.43, 3, 0],
  [-0.94, 6.37, 0.81, 0.06, 0.87, 2.47, -0.02, 4, 1],
  [4.22, -2.48, 0.66, 0.18, 0.62, 1.86, 0.23, 5, 2],
  [6.40, -6.45, 0.36, 0.11, 0.37, 0.29, -0.28, 0, 0],
  [-3.47, 4.14, 0.48, 0.30, 0.48, 2.01, -0.29, 1, 1],
  [-10.37, 3.06, 1.07, 0.13, 0.76, 1.24, 0.47, 2, 2],
  [-5.87, 5.48, 0.94, 0.16, 0.43, 1.21, -0.23, 3, 0],
  [-5.14, -1.74, 0.83, 0.31, 0.89, 1.55, 0.32, 4, 1],
  [10.54, -2.87, 0.36, 0.25, 0.20, 2.77, -0.25, 5, 2],
  [9.57, 2.32, 0.43, 0.11, 0.89, 2.87, 0.23, 0, 0],
  [-8.89, -6.95, 1.17, 0.25, 0.42, 2.11, -0.35, 1, 1],
  [0.91, 3.99, 0.50, 0.33, 0.73, 1.69, 0.55, 2, 2],
  [-5.74, 3.13, 0.78, 0.18, 0.74, 1.70, -0.37, 3, 0],
  [-1.08, -6.37, 1.01, 0.27, 0.85, 0.94, 0.44, 4, 1],
  [-10.38, -0.92, 0.73, 0.23, 0.85, 1.59, -0.27, 5, 2],
  [-12.11, 0.43, 0.23, 0.11, 0.77, 1.26, -0.36, 0, 0],
  [-5.89, -3.21, 0.75, 0.20, 0.45, 2.16, 0.22, 1, 1],
  [4.33, -1.64, 1.28, 0.16, 0.76, 0.60, -0.27, 2, 2],
  [9.19, -0.79, 1.20, 0.22, 0.30, 0.24, 0.03, 3, 0],
  [-3.86, 1.27, 0.62, 0.13, 0.61, 1.68, 0.36, 4, 1],
  [5.83, -7.51, 0.78, 0.23, 0.38, 2.61, -0.11, 5, 2],
  [1.16, -5.87, 0.97, 0.18, 0.13, 0.79, -0.19, 0, 0],
  [-3.14, 1.99, 0.79, 0.27, 0.64, 1.20, -0.40, 1, 1],
  [-0.89, 6.02, 1.04, 0.07, 0.64, 1.10, 0.20, 2, 2],
  [-8.57, -2.33, 0.84, 0.09, 0.47, 1.99, 0.46, 3, 0],
  [-3.11, 1.62, 1.29, 0.23, 0.75, 0.29, 0.19, 4, 1],
  [0.00, 2.56, 1.29, 0.09, 0.55, 1.76, 0.03, 5, 2],
  [8.93, 0.00, 0.57, 0.34, 0.61, 1.11, 0.28, 0, 0],
  [4.67, -1.12, 0.14, 0.12, 0.20, 2.92, 0.09, 1, 1],
  [2.48, 5.31, 0.42, 0.32, 0.17, 2.45, 0.27, 2, 2],
  [-8.85, -1.77, 1.29, 0.17, 0.12, 0.17, -0.50, 3, 0],
  [6.02, 5.08, 0.68, 0.07, 0.59, 0.97, -0.00, 4, 1],
  [-4.96, 5.67, 1.05, 0.14, 0.85, 1.13, 0.13, 5, 2],
  [0.32, -3.47, 0.98, 0.07, 0.73, 2.62, 0.26, 0, 0],
  [-8.97, -1.02, 0.13, 0.25, 0.78, 2.91, -0.33, 1, 1],
  [9.00, 2.79, 1.16, 0.33, 0.66, 1.12, 0.55, 2, 2],
  [-7.88, 0.77, 0.84, 0.27, 0.84, 0.62, 0.37, 3, 0],
  [-9.06, -4.46, 0.34, 0.07, 0.21, 2.86, -0.18, 4, 1],
  [-6.67, 3.26, 1.22, 0.19, 0.27, 0.41, -0.36, 5, 2],
  [1.68, -2.65, 1.27, 0.12, 0.74, 1.58, 0.22, 0, 0],
  [7.69, -2.97, 1.02, 0.06, 0.12, 2.69, 0.37, 1, 1],
  [10.38, -2.11, 0.37, 0.28, 0.61, 1.85, -0.25, 2, 2],
  [-1.07, 1.27, 0.92, 0.17, 0.80, 2.64, -0.47, 3, 0],
  [-1.95, -7.33, 0.90, 0.30, 0.74, 1.73, 0.22, 4, 1],
  [6.81, -3.84, 0.82, 0.06, 0.20, 1.51, -0.45, 5, 2],
  [2.07, 0.83, 0.62, 0.18, 0.10, 2.55, 0.23, 0, 0],
  [-10.22, 3.22, 1.17, 0.23, 0.78, 1.60, 0.52, 1, 1],
  [2.91, -4.46, 0.64, 0.31, 0.33, 0.92, -0.35, 2, 2],
  [8.61, 2.62, 0.60, 0.28, 0.54, 2.79, -0.08, 3, 0],
  [-7.54, -7.21, 0.84, 0.15, 0.53, 3.00, -0.01, 4, 1],
  [-0.82, -4.96, 1.20, 0.28, 0.77, 1.57, 0.44, 5, 2],
  [-10.19, -0.83, 0.60, 0.21, 0.56, 0.96, 0.34, 0, 0],
  [2.58, 4.75, 1.29, 0.07, 0.19, 3.03, -0.48, 1, 1],
  [1.98, 6.12, 0.43, 0.28, 0.67, 2.50, -0.21, 2, 2],
  [-7.29, -3.70, 0.57, 0.08, 0.53, 0.91, -0.37, 3, 0],
  [-4.88, -7.69, 1.10, 0.11, 0.38, 1.94, -0.10, 4, 1],
  [0.40, -2.30, 0.58, 0.23, 0.58, 1.34, 0.03, 5, 2],
  [-5.72, -5.19, 0.55, 0.31, 0.47, 2.59, -0.53, 0, 0],
  [9.18, -0.70, 0.54, 0.17, 0.20, 0.78, -0.45, 1, 1],
  [0.28, 6.58, 0.92, 0.25, 0.57, 1.15, 0.28, 2, 2],
  [3.71, -2.87, 0.89, 0.16, 0.79, 0.77, -0.25, 3, 0],
];
wrkDebrisRows2.forEach(d => {
  if (d[8] === 0) box(wrkSite, d[2], d[3], d[4], d[0], d[3] * .42, d[1], wrkDebrisMats[d[7]], { ry: d[5], rz: d[6] * .35, ink: d[2] > .7 });
  else if (d[8] === 1) cyl(wrkSite, d[3] * .75, d[3], d[2], 8, d[0], d[3] * .6, d[1], wrkDebrisMats[d[7]], { rz: Math.PI / 2 + d[6] * .3, ry: d[5] });
  else cone(wrkSite, d[4] * .5, d[2], 6, d[0], d[3] * .8, d[1], wrkDebrisMats[d[7]], { rx: Math.PI / 2 + d[6], ry: d[5] });
});
const wrkSilkRows = [
  [-4.19, 1.91, 0.81, 1.50],
  [1.32, 0.75, 0.79, 1.00],
  [2.71, 4.48, 0.70, 2.55],
  [-4.43, -4.03, 0.76, 0.34],
  [-5.88, 2.48, 0.69, 2.34],
  [1.31, 1.64, 0.67, 0.07],
  [6.08, -2.96, 0.31, 1.11],
  [-0.94, -0.88, 0.81, 0.14],
  [-3.92, 3.65, 0.44, 0.40],
  [0.43, 4.18, 0.52, 2.49],
  [2.16, -3.06, 0.75, 0.32],
  [2.84, -1.54, 0.45, 1.70],
  [4.13, -1.39, 0.46, 2.69],
  [-5.78, 2.65, 0.37, 2.85],
  [4.01, -1.69, 0.37, 1.98],
  [4.53, -2.68, 0.36, 1.93],
  [2.40, -3.78, 0.40, 2.99],
  [-6.29, -2.85, 0.79, 2.69],
  [3.00, -4.78, 0.32, 1.27],
  [-4.70, -0.86, 0.37, 2.25],
  [-2.75, -0.84, 0.71, 0.53],
  [7.03, -0.99, 0.37, 0.01],
  [2.36, 3.30, 0.73, 1.03],
  [-0.18, -1.02, 0.35, 0.76],
];
wrkSilkRows.forEach((s, i) => {
  sph(wrkSite, s[2], s[0], .05, s[1], MAT(i % 3 ? 0xb9b0a0 : 0x8e8676, { map: charTex, roughness: .97 }), { sx: 1.45, sy: .2, sz: 1, ry: s[3], seg: 11 });
  tubeBetween(wrkSite, s[0], .09, s[1], s[0] + Math.cos(s[3]) * s[2] * 1.7, .05, s[1] + Math.sin(s[3]) * s[2] * 1.7, .011, MAT(0x9a917e, { map: charTex, roughness: .95 }));
});
const wrkCrates = grp(wrkSite, 6.4, 0, 2.9);
wrkCrates.rotation.y = .35;
[[0, .34, 0, .95], [1.05, .3, .25, .82], [.45, .98, .1, .8], [-.85, .27, .5, .72]].forEach((cr, i) => {
  const g = grp(wrkCrates, cr[0], cr[1], cr[2]);
  g.rotation.y = i * .28 - .3;
  box(g, cr[3], cr[3] * .72, cr[3] * .8, 0, 0, 0, MAT(0x6e5c40, { map: woodTex, roughness: .92 }), { ink: true });
  box(g, cr[3] * 1.02, .09, cr[3] * .82, 0, cr[3] * .3, 0, darkWoodMat);
  box(g, cr[3] * 1.02, .09, cr[3] * .82, 0, -cr[3] * .3, 0, darkWoodMat);
  box(g, .1, cr[3] * .74, cr[3] * .82, -cr[3] * .38, 0, 0, darkWoodMat);
  box(g, .1, cr[3] * .74, cr[3] * .82, cr[3] * .38, 0, 0, darkWoodMat);
  sph(g, cr[3] * .4, 0, cr[3] * .42, 0, snowFlatMat, { sx: 1.25, sy: .26, sz: 1, seg: 10 });
});
const wrkLanternMats = [];
function makeLantern(parent, x, z, seed) {
  const g = grp(parent, x, 0, z);
  cyl(g, .16, .19, .07, 12, 0, .035, 0, metalDarkMat);
  const lm = MAT(0xffd98a, { emissive: 0xffaa3a, emissiveIntensity: 1.7, transparent: true, opacity: .92, roughness: .3 });
  wrkLanternMats.push({ mat: lm, phase: seed });
  cyl(g, .12, .14, .3, 12, 0, .24, 0, lm, { cast: false });
  cone(g, .19, .16, 12, 0, .47, 0, metalDarkMat);
  tor(g, .11, .018, 0, .6, 0, metalDarkMat);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; tubeBetween(g, Math.cos(a) * .15, .06, Math.sin(a) * .15, Math.cos(a) * .13, .42, Math.sin(a) * .13, .014, metalDarkMat); }
  sph(g, .24, 0, -.03, 0, snowFlatMat, { sx: 1.3, sy: .18, sz: 1.2, seg: 10, cast: false });
  return g;
}
makeLantern(wrkSite, 3.6, 2.2, 11.3);
makeLantern(wrkSite, -4.9, 1.6, 23.7);
makeLantern(wrkSite, .8, -4.2, 37.1);
const wrkRopePosts = [[-6.6, 3.4], [-3.4, 4.3], [-.2, 4.7], [3.0, 4.4], [6.2, 3.6]];
wrkRopePosts.forEach((p, i) => {
  cyl(wrkSite, .045, .06, 1.05, 9, p[0], .5, p[1], darkWoodMat, { rz: (i % 2 ? .05 : -.04) });
  sph(wrkSite, .07, p[0], 1.05, p[1], snowFlatMat, { sy: .6, seg: 9 });
  if (i < wrkRopePosts.length - 1) {
    const q = wrkRopePosts[i + 1];
    for (let k = 0; k < 5; k++) {
      const u0 = k / 5, u1 = (k + 1) / 5;
      tubeBetween(wrkSite, lerp(p[0], q[0], u0), .98 - Math.sin(u0 * Math.PI) * .17, lerp(p[1], q[1], u0), lerp(p[0], q[0], u1), .98 - Math.sin(u1 * Math.PI) * .17, lerp(p[1], q[1], u1), .026, MAT(0x9a8a6c, { roughness: .96 }));
    }
  }
});
const stretcher = grp(wrkSite, 4.4, 0, -2.7);
stretcher.rotation.y = -.55;
box(stretcher, 2.15, .07, .68, 0, .34, 0, MAT(0x6e7258, { roughness: .95 }), { ink: true });
tubeBetween(stretcher, -1.3, .32, -.34, 1.3, .32, -.34, .035, woodMat);
tubeBetween(stretcher, -1.3, .32, .34, 1.3, .32, .34, .035, woodMat);
[[-.85, -.28], [.85, -.28], [-.85, .28], [.85, .28]].forEach(p => cyl(stretcher, .03, .04, .32, 8, p[0], .16, p[1], darkWoodMat));
box(stretcher, .5, .14, .55, -.68, .45, 0, MAT(0xb9b0a0, { roughness: .96 }), { ry: .06 });
box(stretcher, 1.1, .09, .6, .3, .42, 0, MAT(0x7d8470, { roughness: .96 }), { ry: -.04 });
sph(stretcher, .4, .55, .5, .1, snowFlatMat, { sx: 1.5, sy: .24, sz: .9, seg: 10 });
const ammoBoxes = grp(wrkSite, -6.1, 0, -1.4);
ammoBoxes.rotation.y = .8;
for (let i = 0; i < 3; i++) {
  const g = grp(ammoBoxes, i * .62 - .6, .17 + (i === 1 ? .34 : 0), (i % 2) * .3);
  g.rotation.y = i * .35 - .3;
  box(g, .56, .32, .34, 0, 0, 0, germanMat, { ink: true });
  box(g, .58, .07, .36, 0, .19, 0, MAT(0x3a3f34, { roughness: .85 }));
  cyl(g, .022, .022, .26, 8, 0, .27, 0, metalDarkMat, { rz: Math.PI / 2 });
  box(g, .2, .1, .02, 0, 0, .18, MAT(0xd8cdb2, { roughness: .92 }));
}
for (let i = 0; i < 16; i++) {
  const a = i * 2.39996, rr = 1.4 + (i % 5) * .7;
  cyl(wrkSite, .028, .032, .3, 7, -5.6 + Math.cos(a) * rr, .05, 1.9 + Math.sin(a) * rr * .7, brassMat, { rz: Math.PI / 2 + (i % 3) * .2, ry: a });
}
const typewriter = grp(offRoom, 3.15, .82, -.95);
typewriter.rotation.y = -.32;
box(typewriter, 1.05, .1, .85, 0, -.76, 0, deskWoodMat, { ink: true });
[[-.45, -.34], [.45, -.34], [-.45, .34], [.45, .34]].forEach(p => cyl(typewriter, .035, .05, .78, 9, p[0], -.42, p[1], darkWoodMat));
box(typewriter, .82, .16, .62, 0, .08, 0, MAT(0x22242a, { roughness: .42, metalness: .5 }), { ink: true });
box(typewriter, .78, .12, .3, 0, .2, .2, MAT(0x2a2c32, { roughness: .42, metalness: .5 }), { rx: -.28 });
for (let rI = 0; rI < 4; rI++) for (let kI = 0; kI < 10; kI++) {
  cyl(typewriter, .032, .032, .03, 10, -.34 + kI * .075 + rI * .018, .24 + rI * .055, .3 - rI * .085, MAT(0xd8d2c0, { roughness: .55 }), { rx: -.5, cast: false });
}
box(typewriter, .42, .035, .06, 0, .2, .42, MAT(0x33363e, { roughness: .45, metalness: .5 }));
cyl(typewriter, .07, .07, 1.0, 14, 0, .52, -.24, MAT(0x1c1c20, { roughness: .55, metalness: .35 }), { rz: Math.PI / 2 });
cyl(typewriter, .11, .11, .05, 14, -.56, .52, -.24, metalDarkMat, { rz: Math.PI / 2 });
cyl(typewriter, .11, .11, .05, 14, .56, .52, -.24, metalDarkMat, { rz: Math.PI / 2 });
tubeBetween(typewriter, -.5, .45, -.24, -.72, .62, -.3, .02, metalDarkMat);
const twPaper = pln(typewriter, .62, .72, 0, .86, -.3, paperPrintMat, { cast: false });
twPaper.rotation.x = -.16;
box(typewriter, .7, .05, .12, 0, .42, -.2, metalDarkMat);
const noticeBoard = grp(offRoom, 5.52, 3.05, -.9);
noticeBoard.rotation.y = -Math.PI / 2;
box(noticeBoard, 2.0, 1.5, .08, 0, 0, -.02, MAT(0x8a6c48, { map: woodTex, roughness: .95 }), { cast: false });
box(noticeBoard, 2.08, .09, .1, 0, .78, 0, darkWoodMat, { cast: false });
box(noticeBoard, 2.08, .09, .1, 0, -.78, 0, darkWoodMat, { cast: false });
const offNoteRows = [
  [0.38, -0.16, 0.29, 0.38, -0.06, 0],
  [-0.22, 0.22, 0.30, 0.40, 0.08, 1],
  [-0.32, -0.47, 0.33, 0.35, 0.06, 2],
  [-0.31, -0.36, 0.26, 0.30, -0.04, 3],
  [0.55, -0.13, 0.26, 0.35, 0.07, 0],
  [-0.69, -0.10, 0.36, 0.40, -0.14, 1],
  [-0.79, 0.37, 0.41, 0.48, 0.01, 2],
  [0.14, -0.02, 0.28, 0.48, -0.14, 3],
  [-0.45, -0.14, 0.41, 0.39, -0.11, 0],
  [-0.49, 0.06, 0.32, 0.47, -0.05, 1],
  [0.25, -0.33, 0.41, 0.35, 0.06, 2],
  [0.43, 0.41, 0.35, 0.40, -0.03, 3],
  [-0.41, 0.32, 0.27, 0.38, -0.13, 0],
  [0.45, -0.01, 0.25, 0.31, -0.10, 1],
  [-0.42, -0.57, 0.24, 0.30, -0.04, 2],
  [0.01, 0.03, 0.28, 0.34, -0.05, 3],
  [-0.46, 0.45, 0.38, 0.49, -0.11, 0],
  [0.39, 0.56, 0.26, 0.46, -0.04, 1],
  [-0.84, 0.41, 0.36, 0.47, -0.05, 2],
  [0.25, -0.42, 0.37, 0.48, -0.05, 3],
  [0.39, -0.03, 0.35, 0.38, 0.05, 0],
  [0.56, 0.13, 0.29, 0.34, 0.07, 1],
  [0.31, 0.33, 0.27, 0.40, 0.11, 2],
  [-0.85, -0.36, 0.42, 0.38, -0.07, 3],
  [0.57, -0.44, 0.29, 0.49, -0.09, 0],
  [0.60, 0.02, 0.27, 0.37, -0.07, 1],
];
offNoteRows.forEach(n => {
  pln(noticeBoard, n[2], n[3], n[0], n[1], .035, n[5] ? paperPrintMat : paperMat, { rz: n[4], cast: false });
  sph(noticeBoard, .025, n[0], n[1] + n[3] / 2 - .04, .055, MAT(0xb03a30, { roughness: .4 }), { seg: 8, cast: false });
});
const officeSafe = grp(offRoom, -4.9, 0, 3.6);
officeSafe.rotation.y = .5;
box(officeSafe, .95, 1.25, .8, 0, .64, 0, MAT(0x33383e, { roughness: .42, metalness: .65 }), { ink: true });
box(officeSafe, .82, 1.1, .07, 0, .64, .42, MAT(0x3d434a, { roughness: .4, metalness: .68 }), { ink: true });
cyl(officeSafe, .17, .17, .07, 20, -.12, .78, .48, brassMat, { rx: Math.PI / 2 });
for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; sph(officeSafe, .022, -.12 + Math.cos(a) * .12, .78 + Math.sin(a) * .12, .52, metalDarkMat, { seg: 7, cast: false }); }
tor(officeSafe, .13, .028, .26, .64, .48, brassMat);
tubeBetween(officeSafe, .26, .64, .48, .26, .64, .56, .03, brassMat);
[[-.38, -.3], [.38, -.3], [-.38, .3], [.38, .3]].forEach(p => cyl(officeSafe, .05, .065, .12, 9, p[0], .06, p[1], metalDarkMat));
box(officeSafe, .6, .08, .45, .05, 1.31, 0, paperPrintMat, { ry: .18 });
const curtains = grp(offRoom, -3.7, 3.1, -3.38);
cyl(curtains, .035, .035, 3.3, 10, 0, 1.82, 0, brassMat, { rz: Math.PI / 2, cast: false });
sph(curtains, .07, -1.68, 1.82, 0, brassMat, { seg: 10, cast: false });
sph(curtains, .07, 1.68, 1.82, 0, brassMat, { seg: 10, cast: false });
[-1.42, 1.42].forEach(cx => {
  for (let i = 0; i < 6; i++) {
    box(curtains, .11, 3.35, .07, cx + (i - 2.5) * .085, .05, Math.sin(i * 1.7) * .045, MAT(i % 2 ? 0x5c3a3a : 0x6e4440, { roughness: .97 }), { rz: (cx < 0 ? -1 : 1) * .045, cast: false });
  }
  tor(curtains, .2, .03, cx, -.55, .06, MAT(0xc9a45c, { roughness: .6, metalness: .4 }), { cast: false });
  box(curtains, .5, .16, .1, cx, 1.72, .02, MAT(0x5c3a3a, { roughness: .97 }), { cast: false });
});
box(curtains, 3.1, .34, .09, 0, 1.66, .03, MAT(0x64403c, { roughness: .97 }), { cast: false });
for (let i = 0; i < 12; i++) cone(curtains, .09, .3, 7, -1.42 + i * .26, 1.42, .05, MAT(0x5c3a3a, { roughness: .97 }), { rx: Math.PI, cast: false });
const plantStand = grp(offRoom, -5.0, 0, -1.7);
cyl(plantStand, .05, .07, .95, 10, 0, .48, 0, darkWoodMat);
cyl(plantStand, .3, .36, .07, 14, 0, .04, 0, darkWoodMat);
cyl(plantStand, .34, .34, .06, 16, 0, .98, 0, darkWoodMat);
cyl(plantStand, .3, .22, .42, 14, 0, 1.22, 0, MAT(0x8a4a34, { roughness: .9 }), { ink: true });
tor(plantStand, .31, .035, 0, 1.43, 0, MAT(0x7a3e2c, { roughness: .9 }), { rx: Math.PI / 2 });
cyl(plantStand, .27, .27, .05, 14, 0, 1.44, 0, MAT(0x2e2118, { roughness: 1 }));
for (let i = 0; i < 12; i++) {
  const a = i / 12 * TAU + .3;
  tubeBetween(plantStand, 0, 1.45, 0, Math.cos(a) * .42, 1.95 + (i % 3) * .14, Math.sin(a) * .42, .02, MAT(0x2e5238, { roughness: .9 }));
  cone(plantStand, .11, .55, 7, Math.cos(a) * .5, 2.05 + (i % 3) * .14, Math.sin(a) * .5, pineSolidMats[i % 4], { rx: Math.sin(a) * .85, rz: -Math.cos(a) * .85 });
}
const offFloorBookRows = [
  [0.47, 0.10, 0.38, 0, -0.22],
  [0.55, 0.07, 0.31, 1, 0.06],
  [0.62, 0.09, 0.37, 2, 0.19],
  [0.42, 0.07, 0.32, 3, 0.15],
  [0.40, 0.09, 0.39, 4, -0.00],
  [0.43, 0.09, 0.40, 5, -0.00],
  [0.56, 0.07, 0.32, 6, -0.25],
  [0.47, 0.06, 0.39, 7, -0.04],
  [0.61, 0.09, 0.39, 8, 0.20],
  [0.49, 0.11, 0.34, 9, -0.17],
  [0.52, 0.10, 0.42, 10, -0.27],
  [0.58, 0.06, 0.37, 11, 0.17],
  [0.46, 0.06, 0.43, 0, -0.08],
  [0.47, 0.06, 0.30, 1, 0.23],
  [0.48, 0.07, 0.33, 2, -0.23],
  [0.43, 0.09, 0.31, 3, 0.29],
  [0.49, 0.09, 0.42, 4, -0.20],
  [0.59, 0.09, 0.37, 5, 0.06],
];
let floorBookY = .04;
offFloorBookRows.forEach((b, i) => {
  const bx = i < 9 ? -4.35 : 2.55;
  const bz = i < 9 ? .55 : 2.35;
  if (i === 9) floorBookY = .04;
  box(offRoom, b[0], b[1], b[2], bx, floorBookY + b[1] / 2, bz, MAT(bookCols[b[3]], { roughness: .88 }), { ry: b[4], ink: i % 3 === 0 });
  box(offRoom, b[0] * .92, b[1] * .7, b[2] * .94, bx + .02, floorBookY + b[1] / 2, bz, paperMat, { ry: b[4], cast: false });
  floorBookY += b[1] + .012;
});
const wasteBin = grp(offRoom, 2.35, 0, .35);
cyl(wasteBin, .3, .24, .55, 14, 0, .28, 0, MAT(0x5c6066, { roughness: .45, metalness: .6 }), { ink: true });
tor(wasteBin, .3, .025, 0, .56, 0, metalDarkMat, { rx: Math.PI / 2 });
for (let i = 0; i < 5; i++) sph(wasteBin, .1, Math.cos(i * 2.4) * .13, .58, Math.sin(i * 2.4) * .13, paperMat, { seg: 9 });
sph(offRoom, .11, 2.85, .1, .75, paperMat, { seg: 9 });
sph(offRoom, .09, 1.95, .08, .95, MAT(0xe2d6b8, { roughness: .95 }), { seg: 9 });
const wallShelf = grp(offRoom, 3.9, 2.55, -3.45);
box(wallShelf, 1.9, .08, .42, 0, 0, 0, darkWoodMat, { ink: true });
[[-.8], [.8]].forEach(p => { box(wallShelf, .07, .42, .36, p[0], -.24, -.02, darkWoodMat); });
for (let i = 0; i < 7; i++) box(wallShelf, .09 + (i % 3) * .02, .44 + (i % 4) * .05, .3, -.78 + i * .14, .27 + (i % 4) * .025, 0, MAT(bookCols[(i * 2 + 3) % 12], { roughness: .88 }), { rz: i === 6 ? .18 : 0 });
cyl(wallShelf, .11, .14, .34, 12, .68, .21, 0, MAT(0x2e4a5c, { roughness: .5 }));
sph(wallShelf, .09, .68, .44, 0, MAT(0x3d5a6e, { roughness: .5 }), { seg: 11 });
const OFF_SET = { room: offRoom, desk, certificate, deskLamp, stove, wallMap };
const SETS = { forest: gndForest, heroPine, branches: heroBranches, crater, wreck: wrkSite, burntPack, office: offRoom, certificate, deskLamp };
onFrame(t => {
  gndForest.visible = (t >= 52 && t < 69.5) || (t >= 79.8 && t <= 85.32);
  vis(wrkSite, t, 69.2, 76.4);
  vis(offRoom, t, 76, 80.2);
  const bendIn = win(t, 58.5, 59.05);
  const spring = t > 59.05 && t < 61.4 ? Math.sin((t - 59.05) * 7.5) * Math.exp(-(t - 59.05) * 1.7) : 0;
  const bend = t < 58.5 ? 0 : bendIn * (t < 59.05 ? 1 : .38) + spring * .55;
  heroBranches.forEach(b => {
    b.grp.rotation.z = -bend * b.bendAmp * (1 + Math.sin(t * 2.2 + b.phase) * .06 * bendIn);
    b.grp.rotation.x = bend * .05 * Math.sin(b.phase);
  });
  heroPine.rotation.z = bend * .016 + (gndForest.visible ? Math.sin(t * .55) * .0035 : 0);
  heroPine.rotation.x = bend * .01;
  heroFallPieces.forEach(p => {
    const u = seg(t, p.start, p.start + .95);
    p.grp.visible = t >= p.start;
    if (!p.grp.visible) return;
    const fall = easeIn(u);
    p.grp.position.set(p.x + Math.cos(p.angle) * p.drift * u, lerp(p.y, .22, fall), p.z - Math.sin(p.angle) * p.drift * u);
    p.grp.rotation.y = p.angle + u * .5;
    p.grp.rotation.z = lerp(-.1, p.restRz, easeOut(u)) + Math.sin(u * 9) * .22 * (1 - u);
    p.grp.rotation.x = Math.sin(u * 7 + p.start) * .3 * (1 - u);
  });
  heroSnowClumps.forEach(c => {
    const u = seg(t, c.start, c.start + 1.05);
    c.mesh.visible = t >= c.start;
    if (!c.mesh.visible) return;
    c.mesh.position.set(c.x + Math.cos(c.angle) * c.drift * u, lerp(c.y, .14, easeIn(u)), c.z - Math.sin(c.angle) * c.drift * u);
    const flat = win(t, c.start + .95, c.start + 1.2);
    c.mesh.scale.set(1.25 + flat * .7, .72 - flat * .45, 1 + flat * .5);
  });
  if (gndForest.visible) {
    villageWinMats.forEach(wm => { wm.mat.emissiveIntensity = 1.45 + Math.sin(t * 2.4 + wm.phase) * .22; });
    const pos = gndSnowfall.pos;
    gndSnowSeeds.forEach((s, i) => {
      const yy = 9 - ((s[1] + t * s[3]) % 9);
      pos[i * 3] = s[0] + Math.sin(t * .7 + s[4]) * .45;
      pos[i * 3 + 1] = yy;
      pos[i * 3 + 2] = s[2] + Math.cos(t * .5 + s[4]) * .3;
    });
    gndSnowfall.attr.needsUpdate = true;
  }
  if (wrkSite.visible) {
    const lift = win(t, 72.6, 72.95) - win(t, 73.15, 73.45);
    burntPack.position.set(packBase.x - lift * .22, packBase.y + lift * .88, packBase.z + lift * .1);
    burntPack.rotation.set(lift * .3, packBase.ry + lift * .55, lift * -.34);
    const sp = wrkSmoke.pos;
    wrkSmokeSeeds.forEach((s, i) => {
      const cyc = (s[2] + t * .055 * s[3]) % 1;
      sp[i * 3] = s[0] + Math.sin(t * .6 + s[4] + cyc * 5) * (.25 + cyc * 1.1) + cyc * 2.2;
      sp[i * 3 + 1] = .8 + cyc * 5.2;
      sp[i * 3 + 2] = s[1] + Math.cos(t * .45 + s[4]) * (.2 + cyc * .8) - cyc * .7;
    });
    wrkSmoke.attr.needsUpdate = true;
    wrkSmoke.mat.opacity = .3 + Math.sin(t * .8) * .05;
    const sp2 = wrkSmoke2.pos;
    wrkSmokeSeeds2.forEach((s, i) => {
      const cyc = (s[2] + t * .07 * s[3]) % 1;
      sp2[i * 3] = s[0] + Math.sin(t * .7 + s[4] + cyc * 4) * (.2 + cyc * .8) + cyc * 1.6;
      sp2[i * 3 + 1] = .6 + cyc * 3.8;
      sp2[i * 3 + 2] = s[1] + Math.cos(t * .5 + s[4]) * (.15 + cyc * .6);
    });
    wrkSmoke2.attr.needsUpdate = true;
    wrkEmberMats.forEach(e => { e.mat.emissiveIntensity = 1.35 + Math.sin(t * 5.2 + e.phase) * .75 + Math.sin(t * 13.7 + e.phase * 2) * .3; });
    wrkLanternMats.forEach(l => { l.mat.emissiveIntensity = 1.6 + Math.sin(t * 9.1 + l.phase) * .35 + Math.sin(t * 23.3 + l.phase * 2) * .15; });
    wrkPuddleMats.forEach(p => { p.mat.opacity = .72 + Math.sin(t * 1.8 + p.phase) * .1; });
    wrkPapers.forEach(p => { p.mesh.rotation.x = p.baseRx + Math.sin(t * 2.6 + p.phase) * .045; });
  } else {
    burntPack.position.set(packBase.x, packBase.y, packBase.z);
    burntPack.rotation.set(0, packBase.ry, 0);
  }
  if (offRoom.visible) {
    const slide = easeIO(seg(t, 78.5, 79.4));
    certificate.position.set(lerp(-.85, .62, slide), 1.185 + Math.sin(slide * Math.PI) * .025, lerp(.1, .24, slide));
    certificate.rotation.y = lerp(.18, -.07, slide);
    const flicker = Math.sin(t * 23.7) * .04 + Math.sin(t * 7.3) * .05;
    bulbMat.emissiveIntensity = 2.15 + flicker;
    lampLight.intensity = 14 + flicker * 9;
    lampShadeMat.emissiveIntensity = .48 + flicker * .3;
    emberMat.emissiveIntensity = 1.85 + Math.sin(t * 4.6) * .45 + Math.sin(t * 11.3) * .2;
    stoveLight.intensity = 5 + Math.sin(t * 4.6) * 1.1;
    shaftMat.opacity = .125 + Math.sin(t * .9) * .022;
    frostMat.emissiveIntensity = .53 + Math.sin(t * .7) * .05;
    const dp = offDust.pos;
    offDustSeeds.forEach((s, i) => {
      dp[i * 3] = s[0] + Math.sin(t * .32 + s[3]) * .22;
      dp[i * 3 + 1] = s[1] + Math.sin(t * .22 + s[3] * 1.7) * .3;
      dp[i * 3 + 2] = s[2] + Math.cos(t * .27 + s[3]) * .18;
    });
    offDust.attr.needsUpdate = true;
    globe.rotation.y = Math.sin(t * .24) * .3;
    hangingCoat.rotation.z = Math.sin(t * .8) * .012;
  }
});
// 50-fx: deterministic particle and effect systems. All positions are pure functions of t.
const fxRoot = grp(scene, 0, 0, 0, 'fx');
const fxFrac = (x) => x - Math.floor(x);
const fxBell = (u) => Math.sin(clamp(u) * Math.PI);
const fxEdge = (u, fi, fo) => win(u, 0, fi) * (1 - win(u, 1 - fo, 1));
const fxEnv = (t, a, b, c, d) => win(t, a, b) * (1 - win(t, c, d));
const fxLife = (t, offset, period) => fxFrac((t + offset) / period);
const fxTmpA = new THREE.Color();
const fxTmpB = new THREE.Color();
function fxAddColors(sys) {
  sys.col = new Float32Array(sys.count * 3);
  sys.colAttr = new THREE.BufferAttribute(sys.col, 3);
  sys.colAttr.setUsage(THREE.DynamicDrawUsage);
  sys.geo.setAttribute('color', sys.colAttr);
  sys.mat.vertexColors = true;
  sys.mat.color.set(0xffffff);
  return sys;
}
function fxPt(sys, i, x, y, z) {
  sys.pos[i * 3] = x;
  sys.pos[i * 3 + 1] = y;
  sys.pos[i * 3 + 2] = z;
}
function fxHide(sys, i) {
  sys.pos[i * 3] = 0;
  sys.pos[i * 3 + 1] = -999;
  sys.pos[i * 3 + 2] = 0;
}
function fxCol(sys, i, r, g, b) {
  sys.col[i * 3] = r;
  sys.col[i * 3 + 1] = g;
  sys.col[i * 3 + 2] = b;
}
function fxColMix(sys, i, hexA, hexB, u, scale = 1) {
  fxTmpA.setHex(hexA);
  fxTmpB.setHex(hexB);
  const k = clamp(u);
  sys.col[i * 3] = lerp(fxTmpA.r, fxTmpB.r, k) * scale;
  sys.col[i * 3 + 1] = lerp(fxTmpA.g, fxTmpB.g, k) * scale;
  sys.col[i * 3 + 2] = lerp(fxTmpA.b, fxTmpB.b, k) * scale;
}
function fxColRamp(sys, i, hexA, hexB, hexC, u, scale = 1) {
  if (u < 0.5) fxColMix(sys, i, hexA, hexB, u * 2, scale);
  else fxColMix(sys, i, hexB, hexC, (u - 0.5) * 2, scale);
}
function fxFlush(sys) {
  sys.attr.needsUpdate = true;
  if (sys.colAttr) sys.colAttr.needsUpdate = true;
}
function fxSprite(parent, tex, x, y, z, sx, sy, o = {}) {
  const m = pln(parent, sx, sy, x, y, z, new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: o.opacity ?? 1,
    blending: o.blending || THREE.NormalBlending,
    color: o.color ?? 0xffffff,
    side: THREE.DoubleSide,
  }), { cast: false, recv: false, rz: o.rz || 0, rx: o.rx || 0, ry: o.ry || 0 });
  m.renderOrder = o.renderOrder ?? 12;
  return m;
}
function fxGlow(parent, x, y, z, s, color, opacity) {
  return fxSprite(parent, softDotTex(), x, y, z, s, s, {
    color, opacity, blending: THREE.AdditiveBlending, renderOrder: 16,
  });
}
function fxRing(parent, x, y, z, color, flat) {
  const m = tor(parent, 1, 0.035, x, y, z, BASIC(color, {
    transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  }), { cast: false, recv: false, rx: flat ? Math.PI / 2 : 0 });
  m.renderOrder = 17;
  m.visible = false;
  return m;
}
function fxSetRing(m, u, maxR, opacity) {
  if (u <= 0 || u >= 1) {
    m.visible = false;
    return;
  }
  const r = 0.15 + easeOut(u) * maxR;
  m.visible = true;
  m.scale.set(r, r, Math.max(0.35, r * 0.22));
  m.material.opacity = opacity * Math.pow(1 - u, 1.6) * win(u, 0, 0.08);
}
function fxParams(count, seed, build) {
  const r = rng(seed);
  const out = [];
  for (let i = 0; i < count; i++) out.push(build(r, i));
  return out;
}
function fxStreakField(parent, count, seed, o = {}) {
  const group = grp(parent, o.x || 0, o.y || 0, o.z || 0, o.name || 'streaks');
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mats = [];
  for (let k = 0; k < 3; k++) {
    const mat = BASIC(o.color ?? 0xdfe9ff, {
      transparent: true, opacity: 0, depthWrite: false,
      blending: o.blending || THREE.NormalBlending,
    });
    mat.userData.baseOp = (o.opacity ?? 0.5) * (0.55 + k * 0.28);
    mats.push(mat);
  }
  const meshes = [];
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mats[i % 3]);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = o.renderOrder ?? 14;
    m.frustumCulled = false;
    group.add(m);
    meshes.push(m);
  }
  const params = fxParams(count, seed + 7919, (rr) => ({
    phase: rr(),
    speed: rand(rr, o.speedMin ?? 0.7, o.speedMax ?? 1.3),
    len: rand(rr, o.lenMin ?? 0.5, o.lenMax ?? 1.1),
    thick: rand(rr, o.thickMin ?? 0.014, o.thickMax ?? 0.03),
    gate: rr(),
    sway: rand(rr, 0, TAU),
    drift: rand(rr, -1, 1),
  }));
  return { group, meshes, params, mats, count };
}
function fxStreakOpacity(field, k) {
  for (let i = 0; i < field.mats.length; i++) {
    field.mats[i].opacity = field.mats[i].userData.baseOp * clamp(k);
  }
}
function fxPlaceStreak(m, x, y, z, len, thick, rz = 0, rx = 0) {
  m.position.set(x, y, z);
  m.scale.set(thick, len, thick);
  m.rotation.set(rx, 0, rz);
}
function fxPuffField(parent, count, seed, tex, o = {}) {
  const group = grp(parent, o.x || 0, o.y || 0, o.z || 0, o.name || 'puffs');
  const sprites = [];
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const s = fxSprite(group, tex, 0, -999, 0, 1, 1, {
      color: o.color ?? 0xffffff,
      opacity: 0,
      blending: o.blending || THREE.NormalBlending,
      renderOrder: o.renderOrder ?? 11,
    });
    sprites.push(s);
  }
  const params = fxParams(count, seed + 104729, (rr) => ({
    phase: rr(),
    ox: rand(rr, -1, 1),
    oy: rand(rr, -1, 1),
    oz: rand(rr, -1, 1),
    size: rand(rr, o.sizeMin ?? 0.7, o.sizeMax ?? 1.4),
    grow: rand(rr, 1.4, 2.6),
    spin: rand(rr, -0.7, 0.7),
    drift: rand(rr, 0.6, 1.4),
    gate: rr(),
  }));
  return { group, sprites, params, count };
}
function fxHeroFallCenter(t) {
  if (t < 20) {
    return [
      -0.4 + osc(t, 0.42) * 0.55,
      5.3 + osc(t, 0.31, 1.2) * 0.5,
      0.8 + osc(t, 0.53, 2.1) * 0.25,
    ];
  }
  const u = seg(t, 44.4, 51.3);
  return [
    lerp(0.4, -1.1, u) + osc(t, 0.8) * 0.3 * (1 - u),
    lerp(6.6, 2.7, easeIn(u) * 0.85 + u * 0.15),
    0.8 + osc(t, 0.6, 0.7) * 0.2,
  ];
}
function fxFallWindow(t) {
  const hook = fxEnv(t, -0.5, 0.2, 11.4, 12.2);
  const plummet = fxEnv(t, 44.3, 44.9, 50.9, 51.5);
  return Math.max(hook, plummet);
}
function fxPlaneWindow(t) {
  const hook = fxEnv(t, -0.5, 0.2, 11.5, 12.3);
  const raid = fxEnv(t, 20.6, 21.2, 44.7, 45.1);
  return Math.max(hook, raid);
}
// Layered flame sprites, rising embers, smoke cap, core glow.
function makeFire(parent, x, y, z, scale, count, o = {}) {
  const r = rng(o.seed || 1234);
  const group = grp(parent, x, y, z, o.name || 'fire');
  const layers = o.layers || 3;
  const layerTint = [0xff5a18, 0xff8a2a, 0xffd98a];
  const layerOp = [0.62, 0.78, 0.95];
  const flames = [];
  for (let i = 0; i < count; i++) {
    const layer = i % layers;
    const ang = r() * TAU;
    const rad = Math.sqrt(r()) * 0.62 * scale * (1 - layer * 0.24);
    const baseX = Math.cos(ang) * rad;
    const baseZ = Math.sin(ang) * rad * 0.72;
    const w = scale * rand(r, 0.62, 1.05) * (1 - layer * 0.2);
    const h = scale * rand(r, 1.25, 2.05) * (1 - layer * 0.13);
    const m = fxSprite(group, flameTex(), baseX, h * 0.42, baseZ, w, h, {
      color: layerTint[layer],
      opacity: 0,
      blending: THREE.AdditiveBlending,
      renderOrder: 14 + layer,
    });
    flames.push({
      m, layer, baseX, baseZ, w, h,
      phase: r() * TAU,
      freq: rand(r, 6.5, 11.5),
      sway: rand(r, 0.05, 0.2) * scale,
      lean: rand(r, -0.16, 0.16),
      gate: r(),
    });
  }
  const glow = fxGlow(group, 0, scale * 0.62, 0, scale * 3.4, 0xff7a26, 0);
  const innerGlow = fxGlow(group, 0, scale * 0.4, 0.05, scale * 1.55, 0xffe2a0, 0);
  let groundGlow = null;
  if (o.groundGlow) {
    groundGlow = fxSprite(group, softDotTex(), 0, 0.04, 0, scale * 4.4, scale * 4.4, {
      color: 0xff6a1e, opacity: 0, blending: THREE.AdditiveBlending,
      renderOrder: 9, rx: -Math.PI / 2,
    });
  }
  const smokeCount = o.smokeCount ?? 6;
  const smokePuffs = [];
  for (let i = 0; i < smokeCount; i++) {
    const m = fxSprite(group, smokeTex(), 0, -999, 0, 1, 1, {
      color: o.smokeColor ?? 0x23262e, opacity: 0, renderOrder: 11,
    });
    smokePuffs.push({
      m,
      phase: r(),
      period: rand(r, 2.2, 3.8),
      ox: rand(r, -0.4, 0.4) * scale,
      oz: rand(r, -0.3, 0.3) * scale,
      size: rand(r, 0.9, 1.7) * scale,
      spin: rand(r, -0.5, 0.5),
      drift: rand(r, 0.5, 1.2),
    });
  }
  const emberCount = o.embers ?? 140;
  const embers = fxAddColors(pointsSys(group, emberCount, {
    size: o.emberSize ?? 0.085,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    renderOrder: 15,
  }));
  const emberSeeds = [];
  for (let i = 0; i < emberCount; i++) {
    emberSeeds.push({
      phase: r(),
      period: rand(r, 0.9, 2.4),
      ang: r() * TAU,
      rad: Math.sqrt(r()) * 0.58 * scale,
      rise: rand(r, 1.5, 3.4) * scale,
      sway: rand(r, 0.5, 2.2),
      gate: r(),
      heat: rand(r, 0.55, 1),
    });
  }
  const coals = [];
  let coalMat = null;
  if (o.coals) {
    coalMat = MAT(0x1c0f0a, { emissive: 0xff4400, emissiveIntensity: 0.55, roughness: 1 });
    const coalCount = o.coalCount ?? 14;
    for (let i = 0; i < coalCount; i++) {
      const ang = (i / coalCount) * TAU + r() * 0.5;
      const rad = rand(r, 0.12, 0.66) * scale;
      const lump = sph(group, rand(r, 0.1, 0.24) * scale,
        Math.cos(ang) * rad, rand(r, 0.02, 0.14) * scale, Math.sin(ang) * rad * 0.75,
        coalMat, { sx: rand(r, 0.8, 1.5), sy: rand(r, 0.4, 0.7), sz: rand(r, 0.8, 1.3), cast: false });
      coals.push(lump);
    }
  }
  let light = null;
  if (o.light) {
    light = new THREE.PointLight(0xff7a26, 0, o.lightDist ?? 19, 1.8);
    light.position.set(0, scale * 0.9, 0.4);
    group.add(light);
  }
  const fire = { group, flames, glow, innerGlow, groundGlow, smokePuffs, embers, emberSeeds, coals, coalMat, light, scale };
  fire.update = (t, intensity, windX = 0, windZ = 0) => {
    const inten = clamp(intensity, 0, 1.6);
    group.visible = inten > 0.015;
    if (!group.visible) return;
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i];
      const on = f.gate < clamp(inten * 1.15);
      f.m.visible = on;
      if (!on) continue;
      const flick = 0.84 + 0.24 * osc(t, f.freq, f.phase) + 0.11 * osc(t, f.freq * 2.63, f.phase * 1.7);
      const hScale = Math.max(0.12, inten * flick);
      const wScale = Math.max(0.2, (0.72 + inten * 0.4) * (1.06 - flick * 0.14));
      f.m.scale.set(wScale, hScale, 1);
      const swayX = osc(t, f.freq * 0.42, f.phase) * f.sway * hScale;
      f.m.position.x = f.baseX + swayX + windX * hScale * 0.34;
      f.m.position.y = f.h * hScale * 0.44;
      f.m.position.z = f.baseZ + windZ * hScale * 0.2;
      f.m.rotation.z = f.lean + osc(t, f.freq * 0.55, f.phase * 2.3) * 0.13 - windX * 0.24;
      f.m.material.opacity = layerOp[f.layer] * clamp(inten) * (0.72 + flick * 0.3);
    }
    const glowPulse = 0.88 + 0.16 * osc(t, 7.3, 1.1) + 0.08 * osc(t, 13.7, 4.2);
    const glowScale = glowPulse * (0.55 + inten * 0.62);
    glow.scale.set(glowScale, glowScale, 1);
    glow.material.opacity = 0.42 * clamp(inten) * glowPulse;
    glow.position.x = windX * 0.3;
    const innerScale = (0.6 + inten * 0.55) * (0.92 + 0.13 * osc(t, 9.1, 2.6));
    innerGlow.scale.set(innerScale, innerScale * 0.82, 1);
    innerGlow.material.opacity = 0.55 * clamp(inten);
    if (groundGlow) {
      const gs = 0.8 + inten * 0.45 + 0.07 * osc(t, 5.9, 0.4);
      groundGlow.scale.set(gs, gs, 1);
      groundGlow.material.opacity = 0.3 * clamp(inten) * glowPulse;
    }
    for (let i = 0; i < smokePuffs.length; i++) {
      const p = smokePuffs[i];
      const life = fxLife(t, p.phase * p.period, p.period);
      const riseY = scale * (1.35 + life * 2.5) * (0.6 + inten * 0.55);
      p.m.position.x = p.ox + windX * life * life * 2.6 + osc(t, 0.9, p.phase * 9) * 0.14 * life;
      p.m.position.y = riseY;
      p.m.position.z = p.oz + windZ * life * 1.4;
      const ps = p.size * (0.55 + life * 1.65);
      p.m.scale.set(ps, ps * 0.82, 1);
      p.m.rotation.z = p.spin * life * 2.2 + p.phase * TAU;
      p.m.material.opacity = 0.3 * clamp(inten) * fxEdge(life, 0.22, 0.42);
    }
    for (let i = 0; i < emberSeeds.length; i++) {
      const s = emberSeeds[i];
      if (s.gate > clamp(inten * 1.2)) {
        fxHide(embers, i);
        continue;
      }
      const life = fxLife(t, s.phase * s.period, s.period);
      const swirl = s.ang + life * s.sway * 2.4;
      const rad = s.rad * (1 - life * 0.45) + life * 0.16 * scale;
      const ex = Math.cos(swirl) * rad + windX * life * life * 1.9
        + osc(t, 3.1 + s.sway, s.phase * 17) * 0.07 * life;
      const ey = 0.12 * scale + life * s.rise * (0.55 + inten * 0.6);
      const ez = Math.sin(swirl) * rad * 0.75 + windZ * life * life * 1.1;
      fxPt(embers, i, ex, ey, ez);
      const heat = s.heat * (1 - life) * clamp(inten);
      fxColRamp(embers, i, 0xfff3b0, 0xff7a26, 0x571505, life, Math.max(0.04, heat));
    }
    fxFlush(embers);
    if (coalMat) {
      coalMat.emissiveIntensity = (0.35 + 0.75 * clamp(inten))
        * (0.82 + 0.24 * osc(t, 4.7, 1.9) + 0.1 * osc(t, 11.3, 0.6));
    }
    if (light) {
      light.intensity = (o.lightIntensity ?? 30) * clamp(inten)
        * (0.84 + 0.2 * osc(t, 8.9, 3.1) + 0.09 * osc(t, 17.3, 1.4));
      light.position.x = windX * 0.4;
    }
  };
  return fire;
}
function fxPlaneFireState(t) {
  if (t < 12.3) {
    return {
      x: 2.5 - t * 0.035,
      y: 10.5 + osc(t, 1.25) * 0.13,
      z: -1 + osc(t, 0.9, 1.4) * 0.1,
      intensity: fxEnv(t, -0.5, 0.25, 11.3, 12.25) * 1.05,
      scale: 1.12,
      windX: 0.55,
      spin: osc(t, 0.8) * 0.05,
    };
  }
  if (t < 21.4) {
    return { x: 1, y: 9.6, z: 1.5, intensity: 0, scale: 0.6, windX: 0.4, spin: 0 };
  }
  if (t < 44.8) {
    const grow = win(t, 21.5, 34);
    const surge = win(t, 43.4, 44.8) * 0.55;
    return {
      x: lerp(1.65, 0.9, grow) + osc(t, 1.05, 0.6) * 0.09,
      y: lerp(9.9, 9.55, grow) + osc(t, 1.4, 2.2) * 0.1 - win(t, 42.5, 44.8) * 0.22,
      z: lerp(1.15, 1.5, grow),
      intensity: (lerp(0.34, 1.22, win(t, 21.5, 38)) + surge) * fxEnv(t, 21.4, 22.1, 99, 100),
      scale: lerp(0.58, 1.28, grow) + surge * 0.3,
      windX: lerp(0.3, 0.72, grow),
      spin: osc(t, 0.7, 1.1) * 0.06 - win(t, 43.8, 44.8) * 0.18,
    };
  }
  if (t < 45.25) {
    return { x: 0.9, y: 9.42, z: 1.5, intensity: 1.55, scale: 1.75, windX: 0.5, spin: -0.22 };
  }
  const u = seg(t, 45.25, 50.1);
  return {
    x: 0.9 + u * 3.4,
    y: 9.42 - (easeIn(u) * 0.82 + u * 0.18) * 8.1,
    z: 1.5 + u * 0.85,
    intensity: 1.18 * (1 - u * 0.5) * fxEnv(t, 45.1, 45.5, 49.2, 50.15),
    scale: lerp(1.35, 0.72, u),
    windX: 0.35 + u * 0.4,
    spin: -0.22 - u * 2.5,
  };
}
const planeFire = makeFire(fxRoot, 2.5, 10.5, -1, 1.15, 18, {
  seed: 101, embers: 240, smokeCount: 5, light: true, name: 'planeFire',
});
const wingFireB = makeFire(fxRoot, 1.8, 10.1, 2.2, 0.72, 9, {
  seed: 606, embers: 110, smokeCount: 4, name: 'wingFireB',
});
const interiorFire = makeFire(fxRoot, 64, 0.15, -0.6, 1.5, 16, {
  seed: 202, embers: 190, smokeCount: 5, coals: true, groundGlow: true,
  light: true, lightIntensity: 36, name: 'interiorFire',
});
const parachuteFire = makeFire(fxRoot, 62.5, 0.75, 0.9, 0.8, 12, {
  seed: 303, embers: 130, smokeCount: 5, coals: true, coalCount: 9, name: 'parachuteFire',
});
const hatchFire = makeFire(fxRoot, 59.2, 0.2, 0.4, 0.9, 9, {
  seed: 505, embers: 110, smokeCount: 4, coals: true, coalCount: 10, name: 'hatchFire',
});
const wreckFire = makeFire(fxRoot, 183.2, 0.25, -0.4, 0.65, 9, {
  seed: 404, embers: 80, smokeCount: 4, coals: true, groundGlow: true, name: 'wreckFire',
});
onFrame((t) => {
  const s = fxPlaneFireState(t);
  planeFire.group.position.set(s.x, s.y, s.z);
  planeFire.group.rotation.z = s.spin;
  planeFire.group.scale.set(s.scale, s.scale, s.scale);
  planeFire.update(t, s.intensity, s.windX, 0.08);
});
onFrame((t) => {
  let x = 1.8;
  let y = 10.1;
  let z = 2.2;
  let inten = fxEnv(t, -0.5, 0.3, 11.3, 12.25) * 0.62;
  if (t >= 21.4 && t < 44.9) {
    const grow = win(t, 22, 36);
    x = lerp(1.2, 0.35, grow);
    y = lerp(9.7, 9.3, grow) + osc(t, 1.3, 0.8) * 0.08;
    z = lerp(2.7, 3.15, grow);
    inten = lerp(0.22, 0.85, grow) * fxEnv(t, 21.9, 22.8, 44.4, 44.9);
  } else if (t >= 12.3 && t < 21.4) {
    inten = 0;
  } else if (t >= 44.9) {
    inten = 0;
  }
  wingFireB.group.position.set(x, y, z);
  wingFireB.update(t, inten, 0.5, 0.05);
});
onFrame((t) => {
  const spread = win(t, 32.5, 43.5);
  interiorFire.group.position.set(
    lerp(64, 63.1, spread),
    0.15,
    lerp(-0.6, -0.25, spread),
  );
  const growScale = lerp(0.82, 1.22, win(t, 24.2, 36));
  interiorFire.group.scale.set(growScale, growScale, growScale);
  const inten = fxEnv(t, 24.0, 25.3, 43.1, 44.25)
    * (0.72 + 0.52 * win(t, 27.5, 36.5));
  interiorFire.update(t, inten, -0.16, 0.04);
});
onFrame((t) => {
  const smolder = fxEnv(t, 26.3, 27.4, 28.7, 29.4) * 0.3;
  const blaze = fxEnv(t, 28.7, 29.7, 35.7, 36.7)
    * (0.82 + 0.3 * win(t, 30.5, 34.5));
  const after = fxEnv(t, 36.2, 36.9, 38.4, 39.4) * 0.24;
  parachuteFire.group.position.y = 0.75 + osc(t, 2.1, 0.7) * 0.03;
  parachuteFire.update(t, Math.max(smolder, blaze, after), -0.1, 0.03);
});
onFrame((t) => {
  const inten = fxEnv(t, 38.7, 40.1, 43.7, 44.45)
    * (0.68 + 0.42 * win(t, 40.5, 43.5));
  hatchFire.update(t, inten, 0.34, 0.05);
});
onFrame((t) => {
  const search = fxEnv(t, 69.2, 70.1, 75.4, 76.5);
  const inten = search * (0.5 + 0.16 * osc(t, 0.7, 1.3));
  wreckFire.update(t, inten, 0.22, 0.04);
});
// Smoke point systems with trail, ceiling, wisp and mist flow modes.
function makeSmoke(parent, count, o = {}) {
  const r = rng(o.seed || 9001);
  const sys = fxAddColors(pointsSys(parent, count, {
    size: o.size ?? 0.52,
    map: smokeTex(),
    opacity: o.opacity ?? 0.34,
    renderOrder: o.renderOrder ?? 11,
  }));
  const seeds = [];
  for (let i = 0; i < count; i++) {
    seeds.push({
      phase: r(),
      period: rand(r, o.periodMin ?? 2.6, o.periodMax ?? 5.2),
      ang: r() * TAU,
      rad: Math.sqrt(r()),
      ox: rand(r, -1, 1),
      oy: rand(r, -1, 1),
      oz: rand(r, -1, 1),
      speed: rand(r, 0.72, 1.35),
      sway: rand(r, 0.6, 2.1),
      gate: r(),
      shade: rand(r, 0.72, 1.18),
    });
  }
  const smoke = { sys, seeds, baseSize: o.size ?? 0.52, baseOpacity: o.opacity ?? 0.34 };
  smoke.updateTrail = (t, ox, oy, oz, intensity, len, rise, spread) => {
    const inten = clamp(intensity, 0, 1.4);
    sys.pts.visible = inten > 0.02;
    if (!sys.pts.visible) return;
    sys.mat.opacity = smoke.baseOpacity * clamp(inten);
    sys.mat.size = smoke.baseSize * (0.72 + inten * 0.55);
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      if (s.gate > clamp(inten * 1.18)) {
        fxHide(sys, i);
        continue;
      }
      const life = fxLife(t, s.phase * s.period, s.period / s.speed);
      const swirl = s.ang + life * s.sway * 3.1;
      const widen = 0.14 + life * spread;
      const px = ox + life * len + osc(t, 0.8, s.phase * 13) * 0.1 * life;
      const py = oy + life * rise - life * life * rise * 0.42
        + Math.sin(swirl) * widen * s.rad;
      const pz = oz + Math.cos(swirl) * widen * s.rad * 0.82 + s.oz * 0.16 * life;
      fxPt(sys, i, px, py, pz);
      const fade = fxEdge(life, 0.1, 0.34);
      fxColRamp(sys, i, 0x171a21, 0x2c3038, 0x565d68, life, s.shade * (0.35 + fade * 0.75));
    }
    fxFlush(sys);
  };
  smoke.updateCeiling = (t, cx, cy, cz, intensity, spanX, spanZ) => {
    const inten = clamp(intensity, 0, 1.4);
    sys.pts.visible = inten > 0.02;
    if (!sys.pts.visible) return;
    sys.mat.opacity = smoke.baseOpacity * clamp(inten);
    sys.mat.size = smoke.baseSize * (0.8 + inten * 0.5);
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      if (s.gate > clamp(inten * 1.22)) {
        fxHide(sys, i);
        continue;
      }
      const drift = osc(t, 0.13 * s.speed, s.phase * TAU) * 0.85;
      const flow = fxFrac(s.phase + t * 0.016 * s.speed);
      const px = cx + (flow - 0.5) * spanX + drift * 0.35;
      const depth = (0.16 + s.rad * 0.72) * (0.45 + inten * 0.75);
      const py = cy - depth + osc(t, 0.55 * s.sway, s.phase * 19) * 0.09;
      const pz = cz + s.oz * spanZ * 0.5 + osc(t, 0.21, s.phase * 7) * 0.24;
      fxPt(sys, i, px, py, pz);
      const edgeFade = fxEdge(flow, 0.16, 0.16);
      fxColRamp(sys, i, 0x14171e, 0x272b33, 0x454c57, s.rad,
        s.shade * (0.3 + edgeFade * 0.72));
    }
    fxFlush(sys);
  };
  smoke.updateWisp = (t, ox, oy, oz, intensity, height, windX) => {
    const inten = clamp(intensity, 0, 1.4);
    sys.pts.visible = inten > 0.02;
    if (!sys.pts.visible) return;
    sys.mat.opacity = smoke.baseOpacity * clamp(inten);
    sys.mat.size = smoke.baseSize * (0.75 + inten * 0.5);
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      if (s.gate > clamp(inten * 1.2)) {
        fxHide(sys, i);
        continue;
      }
      const life = fxLife(t, s.phase * s.period, s.period / s.speed);
      const swayAmp = 0.08 + life * 0.42;
      const px = ox + s.ox * 0.34 + windX * life * life * 2.4
        + osc(t, s.sway, s.phase * 23) * swayAmp;
      const py = oy + life * height * (0.55 + inten * 0.6);
      const pz = oz + s.oz * 0.3 + osc(t, s.sway * 0.7, s.phase * 11) * swayAmp * 0.6;
      fxPt(sys, i, px, py, pz);
      const fade = fxEdge(life, 0.14, 0.4);
      fxColRamp(sys, i, 0x1b1f26, 0x363c46, 0x6a727e, life, s.shade * (0.3 + fade * 0.8));
    }
    fxFlush(sys);
  };
  smoke.updateMist = (t, cx, cy, cz, intensity, spanX, spanZ) => {
    const inten = clamp(intensity, 0, 1.2);
    sys.pts.visible = inten > 0.02;
    if (!sys.pts.visible) return;
    sys.mat.opacity = smoke.baseOpacity * clamp(inten);
    sys.mat.size = smoke.baseSize * (0.9 + inten * 0.35);
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      if (s.gate > clamp(inten * 1.25)) {
        fxHide(sys, i);
        continue;
      }
      const travel = fxFrac(s.phase + t * 0.0085 * s.speed);
      const px = cx + (travel - 0.5) * spanX;
      const py = cy + (s.oy * 0.5 + 0.5) * 0.85 + osc(t, 0.34, s.phase * 17) * 0.12;
      const pz = cz + s.oz * spanZ * 0.5 + osc(t, 0.17, s.phase * 5) * 0.5;
      fxPt(sys, i, px, py, pz);
      const edgeFade = fxEdge(travel, 0.2, 0.2);
      fxColRamp(sys, i, 0x8fa5c4, 0xc3d3e8, 0xe8eff8, s.rad,
        s.shade * (0.25 + edgeFade * 0.75));
    }
    fxFlush(sys);
  };
  return smoke;
}
const planeSmoke = makeSmoke(fxRoot, 320, { seed: 1101, size: 0.58, opacity: 0.36 });
const interiorSmoke = makeSmoke(fxRoot, 240, { seed: 1202, size: 0.52, opacity: 0.42 });
const parachuteSmoke = makeSmoke(fxRoot, 150, { seed: 1303, size: 0.4, opacity: 0.36 });
const clothesSmoke = makeSmoke(fxRoot, 130, { seed: 1404, size: 0.3, opacity: 0.34 });
const wreckSmoke = makeSmoke(fxRoot, 190, { seed: 1505, size: 0.5, opacity: 0.32 });
const explosionSmoke = makeSmoke(fxRoot, 220, { seed: 1606, size: 0.66, opacity: 0.4 });
const groundMist = makeSmoke(fxRoot, 180, { seed: 1707, size: 1.15, opacity: 0.16 });
const ashFall = makeSmoke(fxRoot, 140, { seed: 1808, size: 0.13, opacity: 0.55 });
onFrame((t) => {
  const s = fxPlaneFireState(t);
  let len = 13;
  let rise = 1.7;
  if (t >= 21.4 && t < 44.8) {
    len = lerp(7, 15, win(t, 21.5, 38));
    rise = lerp(1.1, 2.3, win(t, 21.5, 38));
  } else if (t >= 44.8) {
    len = 6.5;
    rise = 0.8;
  }
  planeSmoke.updateTrail(t, s.x + 0.35, s.y + 0.85, s.z, s.intensity, len, rise, 1.15);
});
onFrame((t) => {
  const inten = fxEnv(t, 24.1, 26.2, 43.3, 44.4)
    * (0.55 + 0.65 * win(t, 27, 37));
  interiorSmoke.updateCeiling(t, 62, 2.78, 0, inten, 11.5, 4.2);
});
onFrame((t) => {
  const early = fxEnv(t, 26.2, 27.6, 28.8, 29.6) * 0.55;
  const blaze = fxEnv(t, 28.8, 29.8, 35.8, 36.8) * 1.0;
  const after = fxEnv(t, 36.4, 37.2, 38.6, 39.6) * 0.4;
  parachuteSmoke.updateWisp(t, 62.5, 1.45, 0.9, Math.max(early, blaze, after), 1.5, -0.22);
});
onFrame((t) => {
  const inten = fxEnv(t, 26.0, 27.0, 32.4, 33.6)
    * (0.7 + 0.4 * win(t, 28, 31.5));
  clothesSmoke.updateWisp(t, 60.7, 1.18, 0.6, inten, 1.25, -0.12);
});
onFrame((t) => {
  const inten = fxEnv(t, 69.2, 70.3, 75.6, 76.7) * 0.72;
  wreckSmoke.updateWisp(t, 183.2, 0.85, -0.4, inten, 3.1, 0.55);
});
onFrame((t) => {
  const age = t - 44.8;
  const sys = explosionSmoke.sys;
  if (age < 0 || age > 6.4) {
    sys.pts.visible = false;
    return;
  }
  sys.pts.visible = true;
  const u = clamp(age / 6.4);
  sys.mat.opacity = 0.42 * fxEdge(u, 0.05, 0.45);
  sys.mat.size = 0.66 * (0.7 + u * 1.5);
  for (let i = 0; i < explosionSmoke.seeds.length; i++) {
    const s = explosionSmoke.seeds[i];
    const local = clamp(age / (2.2 + s.period * 0.55));
    const spread = 0.4 + easeOut(local) * (2.6 + s.rad * 2.2);
    const px = 0.9 + Math.cos(s.ang) * spread * s.ox
      + age * (0.55 + s.speed * 0.4) + osc(t, s.sway, s.phase * 21) * 0.2 * local;
    const py = 9.5 + Math.sin(s.ang) * spread * 0.55
      + age * 0.34 - age * age * 0.055 + s.oy * 0.7 * local;
    const pz = 1.5 + s.oz * spread * 0.72;
    fxPt(sys, i, px, py, pz);
    fxColRamp(sys, i, 0x14161c, 0x2e333c, 0x5d646f, local, s.shade * (1 - u * 0.55));
  }
  fxFlush(sys);
});
onFrame((t) => {
  const dawn = fxEnv(t, 51.8, 54.5, 84.2, 85.32);
  const inten = dawn * (0.55 + 0.45 * win(t, 60, 78));
  groundMist.updateMist(t, 120, 0.32, 0, inten, 27, 10);
});
onFrame((t) => {
  const sys = ashFall.sys;
  const inten = fxEnv(t, 25.2, 27.2, 43.4, 44.4);
  sys.pts.visible = inten > 0.02;
  if (!sys.pts.visible) return;
  sys.mat.opacity = 0.55 * inten;
  for (let i = 0; i < ashFall.seeds.length; i++) {
    const s = ashFall.seeds[i];
    if (s.gate > inten * 1.2) {
      fxHide(sys, i);
      continue;
    }
    const life = fxLife(t, s.phase * s.period, s.period * 1.7);
    const px = 62 + s.ox * 4.6 + osc(t, s.sway * 1.6, s.phase * 29) * 0.22
      - life * 0.8;
    const py = 2.72 - life * 2.62;
    const pz = s.oz * 1.9 + osc(t, s.sway, s.phase * 13) * 0.14;
    fxPt(sys, i, px, py, pz);
    const glow = Math.max(0, 1 - life * 3.2) * (0.6 + 0.4 * osc(t, 9, s.phase * 31));
    fxColRamp(sys, i, 0xff8a3a, 0x8a7f72, 0x3c3833, clamp(life * 1.6), 0.35 + glow);
  }
  fxFlush(sys);
});
const breathPuffs = fxPuffField(fxRoot, 10, 2101, smokeTex(), {
  name: 'breathPuffs', color: 0xe6eef8, sizeMin: 0.16, sizeMax: 0.3, renderOrder: 13,
});
onFrame((t) => {
  const wake = fxEnv(t, 51.9, 52.6, 57.6, 58.4);
  const capture = fxEnv(t, 65.4, 66.1, 68.7, 69.4) * 0.72;
  const inten = Math.max(wake, capture);
  breathPuffs.group.visible = inten > 0.02;
  if (!breathPuffs.group.visible) return;
  const standing = capture > wake ? 1 : 0;
  const ox = lerp(121.5, 122.3, standing);
  const oy = lerp(1.12, 1.52, standing);
  const oz = lerp(0.6, 0.45, standing);
  const period = lerp(2.9, 2.35, standing);
  const breathT = fxFrac((t - 52) / period) * period;
  for (let i = 0; i < breathPuffs.sprites.length; i++) {
    const p = breathPuffs.params[i];
    const m = breathPuffs.sprites[i];
    const local = (breathT - i * 0.055) / 1.55;
    if (local < 0 || local > 1) {
      m.visible = false;
      continue;
    }
    m.visible = true;
    const drift = easeOut(local);
    m.position.set(
      ox + 0.22 + drift * (0.55 + p.drift * 0.24) + p.ox * 0.05,
      oy + drift * 0.3 + p.oy * 0.05 + osc(t, 1.4, p.phase * 9) * 0.02,
      oz + p.oz * 0.07 + drift * 0.1,
    );
    const ps = p.size * (0.55 + drift * p.grow);
    m.scale.set(ps, ps * 0.78, 1);
    m.rotation.z = p.spin * drift;
    m.material.opacity = 0.42 * inten * fxEdge(local, 0.18, 0.5);
  }
});
const parachuteGlowHoles = fxPuffField(fxRoot, 8, 2202, softDotTex(), {
  name: 'parachuteGlowHoles', color: 0xffa03a, sizeMin: 0.14, sizeMax: 0.34,
  blending: THREE.AdditiveBlending, renderOrder: 15,
});
onFrame((t) => {
  const inten = fxEnv(t, 29.0, 30.2, 35.8, 36.8);
  parachuteGlowHoles.group.visible = inten > 0.02;
  if (!parachuteGlowHoles.group.visible) return;
  for (let i = 0; i < parachuteGlowHoles.sprites.length; i++) {
    const p = parachuteGlowHoles.params[i];
    const m = parachuteGlowHoles.sprites[i];
    const spread = win(t, 29.4 + p.phase * 2.6, 31.4 + p.phase * 2.6);
    m.visible = spread > 0.02;
    if (!m.visible) continue;
    m.position.set(
      62.5 + p.ox * 0.52,
      0.98 + (p.oy * 0.5 + 0.5) * 0.85,
      1.18 + p.oz * 0.16,
    );
    const flick = 0.78 + 0.3 * osc(t, 7.7, p.phase * 23) + 0.12 * osc(t, 15.1, p.phase * 7);
    const ps = p.size * spread * flick;
    m.scale.set(ps, ps, 1);
    m.material.opacity = 0.85 * inten * spread * clamp(flick);
  }
});
// One-shot radial bursts: sparks, debris, snow spray, gold dust.
function makeBurst(parent, count, x, y, z, o = {}) {
  const r = rng(o.seed || 3101);
  const group = grp(parent, x, y, z, o.name || 'burst');
  const sys = fxAddColors(pointsSys(group, count, {
    size: o.size ?? 0.11,
    opacity: o.opacity ?? 0.95,
    blending: o.blending || THREE.AdditiveBlending,
    renderOrder: o.renderOrder ?? 16,
  }));
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const theta = r() * TAU;
    const phi = Math.acos(rand(r, -1, 1));
    const upBias = o.upBias ?? 0;
    let dy = Math.cos(phi);
    dy = dy * (1 - Math.abs(upBias)) + upBias;
    const horiz = Math.sqrt(Math.max(0.04, 1 - dy * dy));
    seeds.push({
      dx: Math.cos(theta) * horiz * (o.spreadX ?? 1),
      dy,
      dz: Math.sin(theta) * horiz * (o.spreadZ ?? 1),
      speed: rand(r, o.speedMin ?? 1.6, o.speedMax ?? 5.2),
      drag: rand(r, o.dragMin ?? 0.55, o.dragMax ?? 1.5),
      grav: rand(r, 0.75, 1.25) * (o.gravity ?? 3.2),
      gate: r(),
      heat: rand(r, 0.5, 1),
      delay: r() * (o.delayMax ?? 0.06),
      spin: rand(r, 0, TAU),
    });
  }
  let flash = null;
  if (o.flashScale) {
    flash = fxGlow(group, 0, 0, 0.1, o.flashScale, o.flashColor ?? 0xffe9b0, 0);
  }
  let ring = null;
  if (o.ringMax) {
    ring = fxRing(group, 0, 0, 0.05, o.ringColor ?? 0xffc98a, !!o.ringFlat);
  }
  const burst = { group, sys, seeds, flash, ring };
  burst.update = (t, t0, dur, intensity = 1) => {
    const age = t - t0;
    const inten = clamp(intensity, 0, 1.4);
    group.visible = age >= 0 && age <= dur && inten > 0.02;
    if (!group.visible) return;
    const u = clamp(age / dur);
    sys.mat.opacity = (o.opacity ?? 0.95) * clamp(inten) * (1 - u * 0.35);
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const localAge = age - s.delay;
      if (localAge < 0 || s.gate > clamp(inten * 1.15)) {
        fxHide(sys, i);
        continue;
      }
      const travel = s.speed * (1 - Math.exp(-s.drag * localAge)) / s.drag;
      const px = s.dx * travel + osc(t, 6.1, s.spin) * 0.03 * localAge;
      const py = s.dy * travel - 0.5 * s.grav * localAge * localAge;
      const pz = s.dz * travel;
      fxPt(sys, i, px, py, pz);
      const lifeU = clamp(localAge / dur);
      if (o.colorMode === 'snow') {
        fxColRamp(sys, i, 0xffffff, 0xdce9f7, 0xa9c0dc, lifeU,
          s.heat * (1 - lifeU * 0.4));
      } else if (o.colorMode === 'gold') {
        const twinkle = 0.65 + 0.45 * osc(t, 11.7, s.spin * 3);
        fxColRamp(sys, i, 0xfff2c0, 0xf4c95d, 0x9a6d24, lifeU,
          s.heat * twinkle * (1 - lifeU));
      } else if (o.colorMode === 'debris') {
        fxColRamp(sys, i, 0xffedb5, 0xd96a26, 0x2a2320, clamp(lifeU * 1.25),
          s.heat * (1 - lifeU * 0.55));
      } else {
        fxColRamp(sys, i, 0xfff6c8, 0xff9a36, 0x6e1c08, lifeU,
          s.heat * (1 - lifeU * 0.72));
      }
    }
    fxFlush(sys);
    if (flash) {
      const fu = clamp(age / Math.min(dur, 0.85));
      const fs = (0.25 + easeOut(clamp(age * 5.5)) * 1.15) * (1 - fu * 0.55);
      flash.scale.set(fs, fs, 1);
      flash.material.opacity = 0.42 * clamp(inten) * Math.pow(1 - fu, 1.7);
      flash.visible = fu < 1;
    }
    if (ring) {
      fxSetRing(ring, clamp(age / (dur * 0.72)), o.ringMax, 0.75 * clamp(inten));
    }
  };
  return burst;
}
const flakHit = makeBurst(fxRoot, 220, 1, 9.6, 1.5, {
  seed: 4101, size: 0.12, speedMin: 2.2, speedMax: 7.5, gravity: 2.6,
  flashScale: 3.2, ringMax: 4.2, name: 'flakHit',
});
const flakNearA = makeBurst(fxRoot, 140, -3.2, 11.6, -3, {
  seed: 4202, size: 0.1, speedMin: 1.4, speedMax: 4.6, gravity: 2.2,
  flashScale: 1.9, name: 'flakNearA',
});
const flakNearB = makeBurst(fxRoot, 140, 4.2, 8.1, 3.6, {
  seed: 4303, size: 0.1, speedMin: 1.4, speedMax: 4.8, gravity: 2.2,
  flashScale: 2.0, name: 'flakNearB',
});
const flakNearC = makeBurst(fxRoot, 120, -1.2, 12.2, 2.1, {
  seed: 4404, size: 0.09, speedMin: 1.2, speedMax: 4.2, gravity: 2.0,
  flashScale: 1.7, name: 'flakNearC',
});
const explosionBurst = makeBurst(fxRoot, 440, 0.9, 9.5, 1.5, {
  seed: 4505, size: 0.14, speedMin: 2.4, speedMax: 10.5, gravity: 3.6,
  dragMin: 0.35, dragMax: 1.1, delayMax: 0.14, colorMode: 'debris',
  flashScale: 5.4, ringMax: 13, name: 'explosionBurst',
});
const explosionSecondary = makeBurst(fxRoot, 260, -0.7, 9.05, 2.3, {
  seed: 4606, size: 0.12, speedMin: 1.8, speedMax: 7.2, gravity: 3.3,
  delayMax: 0.1, flashScale: 3.1, ringMax: 7.5, name: 'explosionSecondary',
});
const hatchSparkBurst = makeBurst(fxRoot, 120, 59, 1.25, 0.3, {
  seed: 4707, size: 0.08, speedMin: 0.9, speedMax: 3.4, gravity: 3.8,
  flashScale: 1.15, name: 'hatchSparkBurst',
});
const certificateSparkle = makeBurst(fxRoot, 90, 240, 1.65, 0.6, {
  seed: 4808, size: 0.075, speedMin: 0.35, speedMax: 1.5, gravity: -0.12,
  dragMin: 0.8, dragMax: 1.8, colorMode: 'gold', name: 'certificateSparkle',
});
onFrame((t) => {
  const s = fxPlaneFireState(t);
  flakHit.group.position.set(s.x, s.y, s.z);
  flakHit.update(t, 21.5, 1.7, 1);
  flakNearA.update(t, 20.9, 1.25, 0.85);
  flakNearB.update(t, 22.4, 1.3, 0.9);
  flakNearC.update(t, 23.15, 1.2, 0.8);
});
onFrame((t) => {
  explosionBurst.update(t, 44.8, 3.4, 1.15);
  explosionSecondary.update(t, 45.16, 2.7, 0.95);
  hatchSparkBurst.update(t, 41.15, 1.05, 0.85);
  certificateSparkle.update(t, 78.45, 2.1, 0.9);
});
const explosionFireball = fxPuffField(fxRoot, 12, 4909, flameTex(), {
  name: 'explosionFireball', color: 0xffa03a, sizeMin: 1.6, sizeMax: 3.4,
  blending: THREE.AdditiveBlending, renderOrder: 16,
});
onFrame((t) => {
  const age = t - 44.8;
  explosionFireball.group.visible = age >= 0 && age < 1.9;
  if (!explosionFireball.group.visible) return;
  const u = clamp(age / 1.9);
  for (let i = 0; i < explosionFireball.sprites.length; i++) {
    const p = explosionFireball.params[i];
    const m = explosionFireball.sprites[i];
    const local = clamp((age - p.phase * 0.16) / 1.55);
    if (local <= 0) {
      m.visible = false;
      continue;
    }
    m.visible = true;
    const expand = easeOut(local);
    m.position.set(
      0.9 + p.ox * expand * 2.7 + age * 0.55,
      9.5 + p.oy * expand * 1.9 - age * age * 0.32,
      1.5 + p.oz * expand * 1.5,
    );
    const ps = p.size * (0.35 + expand * 1.9) * (1 - local * 0.3);
    m.scale.set(ps, ps * 1.18, 1);
    m.rotation.z = p.spin * local + p.ox * 0.7;
    m.material.opacity = 0.88 * fxEdge(local, 0.06, 0.52) * (1 - u * 0.25);
  }
});
const shockwaveRingB = fxRing(fxRoot, 0.9, 9.5, 1.35, 0xffe2b0, false);
const shockwaveRingFlat = fxRing(fxRoot, 0.9, 9.5, 1.5, 0xffb36a, true);
onFrame((t) => {
  const age = t - 44.8;
  fxSetRing(shockwaveRingB, clamp((age - 0.12) / 1.65), 10.5, 0.62);
  fxSetRing(shockwaveRingFlat, clamp((age - 0.05) / 2.05), 12.5, 0.5);
});
const debrisStreaks = fxStreakField(fxRoot, 38, 5010, {
  name: 'debrisStreaks', color: 0xffb36a, opacity: 0.72,
  lenMin: 0.5, lenMax: 1.5, thickMin: 0.03, thickMax: 0.075,
  blending: THREE.AdditiveBlending, renderOrder: 15,
});
const debrisSeeds = fxParams(38, 5111, (r) => ({
  ang: r() * TAU,
  speed: rand(r, 1.6, 5.6),
  up: rand(r, -0.7, 1.5),
  grav: rand(r, 1.7, 2.9),
  spin: rand(r, -4.5, 4.5),
  zoff: rand(r, -1.4, 1.4),
  delay: r() * 0.22,
}));
onFrame((t) => {
  const age = t - 44.8;
  debrisStreaks.group.visible = age >= 0 && age < 5.6;
  if (!debrisStreaks.group.visible) return;
  fxStreakOpacity(debrisStreaks, fxEdge(clamp(age / 5.6), 0.04, 0.3));
  for (let i = 0; i < debrisStreaks.meshes.length; i++) {
    const s = debrisSeeds[i];
    const p = debrisStreaks.params[i];
    const local = Math.max(0, age - s.delay);
    const dragK = 1 - Math.exp(-local * 0.42);
    const px = 0.9 + Math.cos(s.ang) * s.speed * dragK * 1.7 + local * 0.42;
    const py = 9.5 + s.up * local - 0.5 * s.grav * local * local;
    const pz = 1.5 + s.zoff * dragK;
    const vy = s.up - s.grav * local;
    const heading = Math.atan2(Math.cos(s.ang) * s.speed * 0.6, Math.max(0.4, -vy));
    fxPlaceStreak(debrisStreaks.meshes[i], px, py, pz,
      p.len * (0.7 + clamp(Math.abs(vy) * 0.16)), p.thick,
      heading + s.spin * local * 0.22);
  }
});
const emberRain = fxAddColors(pointsSys(fxRoot, 180, {
  size: 0.095, opacity: 0.9, blending: THREE.AdditiveBlending, renderOrder: 15,
}));
const emberRainSeeds = fxParams(180, 5212, (r) => ({
  phase: r(),
  period: rand(r, 2.6, 4.6),
  ox: rand(r, -3.4, 3.4),
  oz: rand(r, -2.2, 2.2),
  fall: rand(r, 5.5, 9.5),
  sway: rand(r, 0.7, 2.0),
  gate: r(),
}));
onFrame((t) => {
  const inten = fxEnv(t, 44.85, 45.4, 50.2, 51.2);
  emberRain.pts.visible = inten > 0.02;
  if (!emberRain.pts.visible) return;
  emberRain.mat.opacity = 0.9 * inten;
  for (let i = 0; i < emberRainSeeds.length; i++) {
    const s = emberRainSeeds[i];
    if (s.gate > inten * 1.15) {
      fxHide(emberRain, i);
      continue;
    }
    const life = fxLife(t, s.phase * s.period, s.period);
    const px = 1.1 + s.ox + life * 2.1 + osc(t, s.sway, s.phase * 19) * 0.24 * life;
    const py = 9.7 - life * s.fall;
    const pz = 1.5 + s.oz + osc(t, s.sway * 0.7, s.phase * 7) * 0.18 * life;
    fxPt(emberRain, i, px, py, pz);
    fxColRamp(emberRain, i, 0xffd98a, 0xff6a1e, 0x401204, life,
      (1 - life * 0.65) * (0.7 + 0.3 * osc(t, 12.3, s.phase * 41)));
  }
  fxFlush(emberRain);
});
const flakPuffs = fxPuffField(fxRoot, 14, 5313, smokeTex(), {
  name: 'flakPuffs', color: 0x1e222b, sizeMin: 0.75, sizeMax: 1.55, renderOrder: 11,
});
const flakPuffTimes = fxParams(14, 5414, (r, i) => ({
  t0: 20.55 + i * 0.185 + r() * 0.12,
  x: rand(r, -5.5, 5.5),
  y: rand(r, 7.6, 12.4),
  z: rand(r, -3.6, 3.6),
}));
onFrame((t) => {
  let any = false;
  for (let i = 0; i < flakPuffs.sprites.length; i++) {
    const p = flakPuffs.params[i];
    const spot = flakPuffTimes[i];
    const m = flakPuffs.sprites[i];
    const age = t - spot.t0;
    const local = clamp(age / 1.65);
    if (age < 0 || age > 1.65) {
      m.visible = false;
      continue;
    }
    any = true;
    m.visible = true;
    m.position.set(
      spot.x + age * 0.85,
      spot.y + age * 0.22,
      spot.z + p.oz * 0.3,
    );
    const ps = p.size * (0.4 + easeOut(local) * 2.1);
    m.scale.set(ps, ps * 0.84, 1);
    m.rotation.z = p.spin * local + p.phase * TAU;
    m.material.opacity = 0.52 * fxEdge(local, 0.1, 0.55);
  }
  flakPuffs.group.visible = any;
});
const flakTracers = fxStreakField(fxRoot, 26, 5515, {
  name: 'flakTracers', color: 0xffc98a, opacity: 0.66,
  lenMin: 0.55, lenMax: 1.25, thickMin: 0.018, thickMax: 0.034,
  blending: THREE.AdditiveBlending, renderOrder: 14,
});
const flakTracerSeeds = fxParams(26, 5616, (r) => ({
  ox: rand(r, -6.5, 6.5),
  oz: rand(r, -3.4, 3.4),
  lean: rand(r, -0.24, 0.24),
  period: rand(r, 0.85, 1.5),
}));
onFrame((t) => {
  const inten = fxEnv(t, 20.45, 21.0, 23.5, 24.1);
  flakTracers.group.visible = inten > 0.02;
  if (!flakTracers.group.visible) return;
  fxStreakOpacity(flakTracers, inten);
  for (let i = 0; i < flakTracers.meshes.length; i++) {
    const s = flakTracerSeeds[i];
    const p = flakTracers.params[i];
    const life = fxLife(t, p.phase * s.period, s.period);
    const py = 2.2 + life * 10.6;
    const px = s.ox + s.lean * life * 6.5;
    fxPlaceStreak(flakTracers.meshes[i], px, py, s.oz,
      p.len * (0.7 + life * 0.7), p.thick, -s.lean);
  }
});
const muzzleFlash = fxPuffField(fxRoot, 4, 5717, flameTex(), {
  name: 'muzzleFlash', color: 0xffd98a, sizeMin: 0.55, sizeMax: 0.95,
  blending: THREE.AdditiveBlending, renderOrder: 17,
});
const muzzleSparks = makeBurst(fxRoot, 90, -4.55, 9.35, 0, {
  seed: 5818, size: 0.07, speedMin: 1.2, speedMax: 4.4, gravity: 1.4,
  spreadX: 1.5, spreadZ: 0.45, name: 'muzzleSparks',
});
const tailTracers = fxStreakField(fxRoot, 18, 5919, {
  name: 'tailTracers', color: 0xffe2a0, opacity: 0.8,
  lenMin: 0.7, lenMax: 1.4, thickMin: 0.016, thickMax: 0.028,
  blending: THREE.AdditiveBlending, renderOrder: 15,
});
const tailTracerSeeds = fxParams(18, 6020, (r) => ({
  oy: rand(r, -0.3, 0.3),
  oz: rand(r, -0.42, 0.42),
  period: rand(r, 0.62, 0.95),
  drop: rand(r, 0.2, 0.75),
}));
onFrame((t) => {
  const inten = fxEnv(t, 19.15, 19.45, 20.15, 20.45);
  muzzleFlash.group.visible = inten > 0.02;
  tailTracers.group.visible = inten > 0.02;
  if (inten <= 0.02) {
    muzzleSparks.group.visible = false;
    return;
  }
  const burstLen = 0.27;
  const cycle = Math.floor((t - 19.15) / burstLen);
  const cycleStart = 19.15 + cycle * burstLen;
  const flashAge = t - cycleStart;
  const flashK = Math.max(0, 1 - flashAge / 0.13) * inten;
  for (let i = 0; i < muzzleFlash.sprites.length; i++) {
    const p = muzzleFlash.params[i];
    const m = muzzleFlash.sprites[i];
    const jitter = fxFrac(cycle * 0.618 + p.phase);
    m.visible = flashK > 0.03;
    m.position.set(-4.62 - i * 0.05, 9.35 + p.oy * 0.14, p.oz * 0.3);
    const ps = p.size * (0.55 + flashK * 1.15) * (0.8 + jitter * 0.45);
    m.scale.set(ps * 1.7, ps * 0.72, 1);
    m.rotation.z = Math.PI / 2 + (jitter - 0.5) * 0.55;
    m.material.opacity = 0.92 * flashK;
  }
  muzzleSparks.update(t, cycleStart, 0.42, inten * 0.85);
  fxStreakOpacity(tailTracers, inten);
  for (let i = 0; i < tailTracers.meshes.length; i++) {
    const s = tailTracerSeeds[i];
    const p = tailTracers.params[i];
    const life = fxLife(t, p.phase * s.period, s.period);
    const px = -4.7 - life * 10.5;
    const py = 9.35 + s.oy - life * life * s.drop;
    fxPlaceStreak(tailTracers.meshes[i], px, py, s.oz,
      p.len, p.thick, Math.PI / 2 - life * 0.1);
  }
});
const shellCasings = fxAddColors(pointsSys(fxRoot, 60, {
  size: 0.055, opacity: 0.95, renderOrder: 13,
}));
const shellSeeds = fxParams(60, 6121, (r) => ({
  phase: r(),
  period: rand(r, 0.5, 0.95),
  ox: rand(r, -0.16, 0.16),
  oz: rand(r, -0.3, 0.3),
  vx: rand(r, 0.35, 1.05),
  vz: rand(r, -0.7, 0.7),
  shine: rand(r, 0.6, 1.15),
}));
onFrame((t) => {
  const inten = fxEnv(t, 19.15, 19.45, 20.3, 20.7);
  shellCasings.pts.visible = inten > 0.02;
  if (!shellCasings.pts.visible) return;
  shellCasings.mat.opacity = 0.95 * inten;
  for (let i = 0; i < shellSeeds.length; i++) {
    const s = shellSeeds[i];
    const life = fxLife(t, s.phase * s.period, s.period);
    const age = life * s.period;
    const px = 57.6 + s.ox + s.vx * age;
    const py = 1.42 + age * 0.85 - age * age * 2.5;
    const pz = s.oz + s.vz * age;
    fxPt(shellCasings, i, px, Math.max(0.05, py), pz);
    const glint = 0.72 + 0.5 * Math.abs(osc(t, 16.7, s.phase * 43));
    fxColMix(shellCasings, i, 0x8a6428, 0xf4c95d, life, s.shine * glint);
  }
  fxFlush(shellCasings);
});
// Wind streaks, cloud wisps, frost and engine exhaust.
const hatchWind = fxStreakField(fxRoot, 44, 7101, {
  name: 'hatchWind', color: 0xcfe0f5, opacity: 0.58,
  lenMin: 0.45, lenMax: 1.15, thickMin: 0.014, thickMax: 0.03, renderOrder: 14,
});
const hatchWindSeeds = fxParams(44, 7202, (r) => ({
  ox: rand(r, -0.62, 0.62),
  oz: rand(r, -0.85, 0.85),
  period: rand(r, 0.42, 0.8),
  lean: rand(r, -0.2, 0.34),
}));
onFrame((t) => {
  const inten = fxEnv(t, 40.9, 41.7, 43.9, 44.5)
    * (0.65 + 0.5 * win(t, 42.4, 44));
  hatchWind.group.visible = inten > 0.02;
  if (!hatchWind.group.visible) return;
  fxStreakOpacity(hatchWind, clamp(inten));
  for (let i = 0; i < hatchWind.meshes.length; i++) {
    const s = hatchWindSeeds[i];
    const p = hatchWind.params[i];
    const life = fxLife(t, p.phase * s.period, s.period / p.speed);
    const py = -0.25 + life * 3.35;
    const px = 59 + s.ox + s.lean * life * 0.9
      + osc(t, 5.3, p.phase * 19) * 0.05;
    const pz = 0.3 + s.oz * (1 - life * 0.25);
    const len = p.len * (0.65 + life * 0.85) * (0.7 + inten * 0.45);
    fxPlaceStreak(hatchWind.meshes[i], px, py, pz, len, p.thick, -s.lean * 0.7);
  }
});
const fallingWind = fxStreakField(fxRoot, 66, 7303, {
  name: 'fallingWind', color: 0xdceaff, opacity: 0.62,
  lenMin: 0.65, lenMax: 1.7, thickMin: 0.013, thickMax: 0.03, renderOrder: 14,
});
const fallingWindSeeds = fxParams(66, 7404, (r) => ({
  ang: r() * TAU,
  rad: rand(r, 0.85, 3.4),
  period: rand(r, 0.5, 1.05),
  zoff: rand(r, -1.5, 1.1),
}));
onFrame((t) => {
  const inten = fxFallWindow(t);
  fallingWind.group.visible = inten > 0.02;
  if (!fallingWind.group.visible) return;
  const center = fxHeroFallCenter(t);
  const speedK = t < 20
    ? 0.82 + 0.3 * win(t, 5.6, 11.9)
    : 0.75 + 0.85 * win(t, 46.8, 50.6);
  fxStreakOpacity(fallingWind, inten * clamp(speedK));
  for (let i = 0; i < fallingWind.meshes.length; i++) {
    const s = fallingWindSeeds[i];
    const p = fallingWind.params[i];
    if (p.gate > inten * 1.2) {
      fallingWind.meshes[i].visible = false;
      continue;
    }
    fallingWind.meshes[i].visible = true;
    const life = fxLife(t, p.phase * s.period, s.period / (p.speed * speedK));
    const py = center[1] - 4.3 + life * 8.6;
    const px = center[0] + Math.cos(s.ang) * s.rad
      + osc(t, 2.2, p.phase * 17) * 0.1;
    const pz = center[2] + s.zoff + Math.sin(s.ang) * 0.45;
    const len = p.len * speedK * (0.7 + fxBell(life) * 0.65);
    fxPlaceStreak(fallingWind.meshes[i], px, py, pz, len, p.thick,
      p.drift * 0.05);
  }
});
const altitudeStreaks = fxStreakField(fxRoot, 38, 7505, {
  name: 'altitudeStreaks', color: 0xaec6e8, opacity: 0.4,
  lenMin: 1.3, lenMax: 2.9, thickMin: 0.012, thickMax: 0.024, renderOrder: 8,
});
const altitudeSeeds = fxParams(38, 7606, (r) => ({
  side: r() < 0.5 ? -1 : 1,
  ox: rand(r, 3.8, 7.4),
  oz: rand(r, -3.2, 2.4),
  period: rand(r, 0.75, 1.45),
}));
onFrame((t) => {
  const inten = fxFallWindow(t);
  altitudeStreaks.group.visible = inten > 0.02;
  if (!altitudeStreaks.group.visible) return;
  const speedK = t < 20 ? 1 : 0.8 + 0.75 * win(t, 46.8, 50.8);
  fxStreakOpacity(altitudeStreaks, inten * clamp(speedK * 0.85));
  for (let i = 0; i < altitudeStreaks.meshes.length; i++) {
    const s = altitudeSeeds[i];
    const p = altitudeStreaks.params[i];
    const life = fxLife(t, p.phase * s.period, s.period / (p.speed * speedK));
    const py = -2.4 + life * 16.5;
    const px = s.side * s.ox + osc(t, 0.9, p.phase * 11) * 0.16;
    fxPlaceStreak(altitudeStreaks.meshes[i], px, py, s.oz,
      p.len * speedK, p.thick, p.drift * 0.035);
  }
});
const radialSpeedLines = fxStreakField(fxRoot, 30, 7707, {
  name: 'radialSpeedLines', color: 0xe8f1ff, opacity: 0.5,
  lenMin: 0.7, lenMax: 1.6, thickMin: 0.014, thickMax: 0.028, renderOrder: 14,
});
const radialSeeds = fxParams(30, 7808, (r, i) => ({
  ang: (i / 30) * TAU + rand(r, -0.09, 0.09),
  period: rand(r, 0.55, 1.0),
  zoff: rand(r, -0.6, 1.6),
}));
onFrame((t) => {
  const hook = fxEnv(t, -0.5, 0.25, 3.2, 4.1);
  const plummet = fxEnv(t, 46.9, 47.7, 50.9, 51.5);
  const inten = Math.max(hook * 0.75, plummet);
  radialSpeedLines.group.visible = inten > 0.02;
  if (!radialSpeedLines.group.visible) return;
  const center = fxHeroFallCenter(t);
  fxStreakOpacity(radialSpeedLines, inten);
  for (let i = 0; i < radialSpeedLines.meshes.length; i++) {
    const s = radialSeeds[i];
    const p = radialSpeedLines.params[i];
    const life = fxLife(t, p.phase * s.period, s.period / p.speed);
    const rad = 1.65 + easeOut(life) * 4.6;
    const px = center[0] + Math.cos(s.ang) * rad * 0.72;
    const py = center[1] + Math.sin(s.ang) * rad;
    const len = p.len * (0.45 + life * 1.15) * inten;
    fxPlaceStreak(radialSpeedLines.meshes[i], px, py, center[2] + s.zoff,
      len, p.thick, s.ang - Math.PI / 2);
  }
});
const cloudWispsBack = fxPuffField(fxRoot, 18, 7909, smokeTex(), {
  name: 'cloudWispsBack', color: 0x54679c, sizeMin: 2.6, sizeMax: 5.6, renderOrder: 6,
});
const cloudWispsFront = fxPuffField(fxRoot, 8, 8010, smokeTex(), {
  name: 'cloudWispsFront', color: 0x7d92c2, sizeMin: 3.4, sizeMax: 6.4, renderOrder: 18,
});
function fxUpdateCloudWisps(field, t, inten, speedK, zBase, opacity) {
  field.group.visible = inten > 0.02;
  if (!field.group.visible) return;
  const center = fxHeroFallCenter(t);
  for (let i = 0; i < field.sprites.length; i++) {
    const p = field.params[i];
    const m = field.sprites[i];
    const period = 3.4 / (p.drift * speedK);
    const life = fxLife(t, p.phase * period, period);
    const py = center[1] - 6.5 + life * 14.5;
    const px = center[0] + p.ox * 6.4 + osc(t, 0.4, p.phase * 13) * 0.5;
    const pz = zBase + p.oz * 1.5;
    m.position.set(px, py, pz);
    const ps = p.size * (0.85 + fxBell(life) * 0.4);
    m.scale.set(ps * 1.55, ps * 0.52, 1);
    m.rotation.z = p.spin * 0.24 + p.ox * 0.12;
    m.material.opacity = opacity * inten * fxEdge(life, 0.24, 0.24);
  }
}
onFrame((t) => {
  const inten = fxFallWindow(t);
  const speedK = t < 20 ? 0.9 : 0.8 + 0.8 * win(t, 46.8, 50.8);
  fxUpdateCloudWisps(cloudWispsBack, t, inten, speedK, -3.4, 0.34);
  fxUpdateCloudWisps(cloudWispsFront, t, inten * 0.8, speedK * 1.45, 3.6, 0.16);
});
const frostCrystals = fxAddColors(pointsSys(fxRoot, 160, {
  size: 0.065, opacity: 0.85, blending: THREE.AdditiveBlending, renderOrder: 13,
}));
const frostSeeds = fxParams(160, 8111, (r) => ({
  phase: r(),
  period: rand(r, 0.8, 1.9),
  ang: r() * TAU,
  rad: rand(r, 0.5, 3.1),
  zoff: rand(r, -1.6, 1.3),
  twinkle: rand(r, 6, 15),
}));
onFrame((t) => {
  const inten = fxFallWindow(t);
  frostCrystals.pts.visible = inten > 0.02;
  if (!frostCrystals.pts.visible) return;
  const center = fxHeroFallCenter(t);
  frostCrystals.mat.opacity = 0.85 * inten;
  for (let i = 0; i < frostSeeds.length; i++) {
    const s = frostSeeds[i];
    const life = fxLife(t, s.phase * s.period, s.period);
    const swirl = s.ang + life * 2.6;
    const px = center[0] + Math.cos(swirl) * s.rad;
    const py = center[1] - 4.1 + life * 8.2;
    const pz = center[2] + s.zoff + Math.sin(swirl) * 0.5;
    fxPt(frostCrystals, i, px, py, pz);
    const sparkle = 0.35 + 0.65 * Math.abs(osc(t, s.twinkle, s.phase * 47));
    fxColMix(frostCrystals, i, 0x9fc2e8, 0xffffff, sparkle,
      sparkle * fxEdge(life, 0.16, 0.16));
  }
  fxFlush(frostCrystals);
});
const exhaustFlames = fxPuffField(fxRoot, 8, 8212, flameTex(), {
  name: 'exhaustFlames', color: 0xff9a4a, sizeMin: 0.42, sizeMax: 0.72,
  blending: THREE.AdditiveBlending, renderOrder: 13,
});
const exhaustSpots = [
  [1.55, 9.18, -3.35], [1.75, 9.3, -1.45],
  [1.75, 9.3, 1.45], [1.55, 9.18, 3.35],
  [2.35, 10.05, -3.1], [2.55, 10.18, -1.3],
  [2.55, 10.18, 1.3], [2.35, 10.05, 3.1],
];
onFrame((t) => {
  const inten = fxPlaneWindow(t);
  exhaustFlames.group.visible = inten > 0.02;
  if (!exhaustFlames.group.visible) return;
  const hook = t < 20;
  for (let i = 0; i < exhaustFlames.sprites.length; i++) {
    const p = exhaustFlames.params[i];
    const m = exhaustFlames.sprites[i];
    const spot = exhaustSpots[hook ? i : i % 4];
    const engine = i % 4;
    const sputter = t >= 21.5 && engine === 2
      ? 0.35 + 0.4 * Math.abs(osc(t, 9.7, 1.2))
      : 1;
    const flick = (0.8 + 0.28 * osc(t, 17.5, p.phase * 31)
      + 0.12 * osc(t, 29.3, p.phase * 7)) * sputter;
    const bobY = osc(t, 1.25, engine * 0.8) * 0.09;
    m.position.set(spot[0] - 0.42, spot[1] + bobY, spot[2]);
    const ps = p.size * Math.max(0.18, flick) * (0.6 + inten * 0.55);
    m.scale.set(ps * 2.15, ps * 0.62, 1);
    m.rotation.z = Math.PI / 2 + osc(t, 13.1, p.phase * 19) * 0.09;
    m.material.opacity = 0.72 * inten * clamp(flick);
  }
});
const wingTipVortices = fxAddColors(pointsSys(fxRoot, 150, {
  size: 0.17, map: smokeTex(), opacity: 0.3, renderOrder: 10,
}));
const vortexSeeds = fxParams(150, 8313, (r, i) => ({
  side: i % 2 === 0 ? -1 : 1,
  phase: r(),
  period: rand(r, 1.7, 2.9),
  rad: rand(r, 0.06, 0.42),
  spin: rand(r, 5.5, 9.5),
  shade: rand(r, 0.75, 1.15),
}));
onFrame((t) => {
  const inten = fxPlaneWindow(t);
  wingTipVortices.pts.visible = inten > 0.02;
  if (!wingTipVortices.pts.visible) return;
  const hook = t < 20;
  const baseX = hook ? 2.1 : 1.1;
  const baseY = hook ? 10.22 : 9.62;
  wingTipVortices.mat.opacity = 0.3 * inten;
  for (let i = 0; i < vortexSeeds.length; i++) {
    const s = vortexSeeds[i];
    const life = fxLife(t, s.phase * s.period, s.period);
    const swirl = s.phase * TAU + life * s.spin;
    const rad = s.rad * (0.35 + life * 1.7);
    const px = baseX + life * 8.5;
    const py = baseY + Math.sin(swirl) * rad - life * 0.55;
    const pz = s.side * 4.55 + Math.cos(swirl) * rad * 0.8;
    fxPt(wingTipVortices, i, px, py, pz);
    fxColMix(wingTipVortices, i, 0x6d82ad, 0xc9d8ee, life,
      s.shade * fxEdge(life, 0.12, 0.36));
  }
  fxFlush(wingTipVortices);
});
const interiorDraft = fxStreakField(fxRoot, 30, 8414, {
  name: 'interiorDraft', color: 0xffd9b0, opacity: 0.34,
  lenMin: 0.5, lenMax: 1.2, thickMin: 0.012, thickMax: 0.024,
  blending: THREE.AdditiveBlending, renderOrder: 12,
});
const interiorDraftSeeds = fxParams(30, 8515, (r) => ({
  oy: rand(r, 0.5, 2.45),
  oz: rand(r, -1.7, 1.7),
  period: rand(r, 1.1, 2.2),
}));
onFrame((t) => {
  const inten = fxEnv(t, 24.3, 25.6, 43.4, 44.4);
  interiorDraft.group.visible = inten > 0.02;
  if (!interiorDraft.group.visible) return;
  fxStreakOpacity(interiorDraft, inten * (0.55 + 0.45 * win(t, 33, 42)));
  for (let i = 0; i < interiorDraft.meshes.length; i++) {
    const s = interiorDraftSeeds[i];
    const p = interiorDraft.params[i];
    const life = fxLife(t, p.phase * s.period, s.period / p.speed);
    const px = 66.5 - life * 8.6;
    const py = s.oy + osc(t, 2.4, p.phase * 15) * 0.1 + life * 0.35;
    fxPlaceStreak(interiorDraft.meshes[i], px, py, s.oz,
      p.len, p.thick, Math.PI / 2 + p.drift * 0.08);
  }
});
// Snowfall, landing spray, branch snow and dawn motes.
function makeSnowfall(parent, count, seed, o = {}) {
  const sys = fxAddColors(pointsSys(parent, count, {
    size: o.size ?? 0.11,
    opacity: o.opacity ?? 0.85,
    renderOrder: o.renderOrder ?? 12,
  }));
  const r = rng(seed);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    seeds.push({
      phase: r(),
      ox: rand(r, -1, 1),
      oz: rand(r, -1, 1),
      fall: rand(r, o.fallMin ?? 0.55, o.fallMax ?? 1.15),
      sway: rand(r, 0.5, 1.6),
      swayAmp: rand(r, 0.14, 0.52),
      gate: r(),
      shade: rand(r, 0.72, 1.1),
    });
  }
  const snow = { sys, seeds };
  snow.update = (t, cx, intensity, spanX, spanZ, height) => {
    const inten = clamp(intensity, 0, 1.2);
    sys.pts.visible = inten > 0.02;
    if (!sys.pts.visible) return;
    sys.mat.opacity = (o.opacity ?? 0.85) * clamp(inten);
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      if (s.gate > clamp(inten * 1.18)) {
        fxHide(sys, i);
        continue;
      }
      const drop = fxFrac(s.phase + t * s.fall / height);
      const py = height - drop * height;
      const px = cx + s.ox * spanX * 0.5
        + osc(t, s.sway, s.phase * 31) * s.swayAmp
        + drop * 1.15;
      const pz = s.oz * spanZ * 0.5 + osc(t, s.sway * 0.63, s.phase * 17) * 0.3;
      fxPt(sys, i, px, py, pz);
      const groundFade = win(py, 0, 0.55);
      const topFade = 1 - win(py, height - 0.8, height);
      fxColMix(sys, i, 0xbdd2ec, 0xffffff, s.shade - 0.55,
        s.shade * Math.min(groundFade, topFade));
    }
    fxFlush(sys);
  };
  return snow;
}
const snowfallFar = makeSnowfall(fxRoot, 380, 9101, {
  size: 0.085, opacity: 0.72, fallMin: 0.42, fallMax: 0.82, renderOrder: 9,
});
const snowfallNear = makeSnowfall(fxRoot, 260, 9202, {
  size: 0.16, opacity: 0.9, fallMin: 0.68, fallMax: 1.3, renderOrder: 13,
});
const wreckSnowfall = makeSnowfall(fxRoot, 180, 9303, {
  size: 0.11, opacity: 0.8, fallMin: 0.5, fallMax: 1.0, renderOrder: 11,
});
onFrame((t) => {
  const inten = fxEnv(t, 51.8, 53.2, 84.4, 85.32);
  snowfallFar.update(t, 120, inten * 0.92, 30, 13, 9.5);
  snowfallNear.update(t, 120, inten, 24, 10, 8.6);
});
onFrame((t) => {
  const inten = fxEnv(t, 69.1, 70.0, 75.7, 76.7);
  wreckSnowfall.update(t, 180, inten * 0.85, 24, 11, 8.8);
});
const snowSpray = makeBurst(fxRoot, 300, 121.5, 0.22, 0.6, {
  seed: 9404, size: 0.13, opacity: 0.96, blending: THREE.NormalBlending,
  speedMin: 1.1, speedMax: 4.6, gravity: 5.6, upBias: 0.62,
  dragMin: 0.5, dragMax: 1.4, delayMax: 0.12, colorMode: 'snow',
  ringMax: 3.4, ringColor: 0xeaf2fc, ringFlat: true, name: 'snowSpray',
});
const snowSpraySecond = makeBurst(fxRoot, 170, 121.35, 0.18, 0.45, {
  seed: 9505, size: 0.11, opacity: 0.92, blending: THREE.NormalBlending,
  speedMin: 0.7, speedMax: 3.1, gravity: 5.2, upBias: 0.5,
  delayMax: 0.08, colorMode: 'snow', name: 'snowSpraySecond',
});
onFrame((t) => {
  snowSpray.update(t, 61.8, 1.65, 1);
  snowSpraySecond.update(t, 62.08, 1.35, 0.85);
});
const impactRingA = fxRing(fxRoot, 121.5, 0.06, 0.6, 0xffffff, true);
const impactRingB = fxRing(fxRoot, 121.5, 0.07, 0.6, 0xcfe0f5, true);
const branchCatchRing = fxRing(fxRoot, 121.5, 0.05, 0.6, 0xdceaff, true);
onFrame((t) => {
  fxSetRing(impactRingA, clamp((t - 61.8) / 1.7), 3.6, 0.72);
  fxSetRing(impactRingB, clamp((t - 62.12) / 1.9), 2.7, 0.55);
  fxSetRing(branchCatchRing, clamp((t - 58.9) / 1.45), 2.15, 0.42);
});
const craterDisc = fxSprite(fxRoot, softDotTex(), 121.5, 0.045, 0.6, 3.1, 3.1, {
  color: 0x93aed2, opacity: 0, renderOrder: 7, rx: -Math.PI / 2,
});
const fxCraterRim = tor(fxRoot, 1.32, 0.13, 121.5, 0.07, 0.6,
  MAT(0xe9f1fb, { roughness: 0.95 }), { cast: false, recv: true, rx: Math.PI / 2 });
fxCraterRim.scale.set(1, 0.78, 0.55);
onFrame((t) => {
  const inten = fxEnv(t, 61.75, 62.25, 64.7, 65.4);
  craterDisc.visible = inten > 0.02;
  fxCraterRim.visible = inten > 0.02;
  if (!craterDisc.visible) return;
  const settle = easeOut(seg(t, 61.8, 62.7));
  const ds = 0.55 + settle * 0.62;
  craterDisc.scale.set(ds, ds * 0.8, 1);
  craterDisc.material.opacity = 0.5 * inten;
  const rimScale = 0.5 + settle * 0.62;
  fxCraterRim.scale.set(rimScale, rimScale * 0.78, 0.55);
});
const branchSnow = fxAddColors(pointsSys(fxRoot, 180, {
  size: 0.12, opacity: 0.94, renderOrder: 13,
}));
const branchSnowSeeds = fxParams(180, 9606, (r) => ({
  release: rand(r, 58.85, 60.9),
  ox: rand(r, -1.7, 1.7),
  oz: rand(r, -1.15, 1.15),
  startY: rand(r, 2.7, 4.3),
  fall: rand(r, 1.5, 2.9),
  sway: rand(r, 0.8, 2.2),
  shade: rand(r, 0.75, 1.1),
}));
onFrame((t) => {
  const sys = branchSnow;
  sys.pts.visible = t >= 58.8 && t < 62.6;
  if (!sys.pts.visible) return;
  for (let i = 0; i < branchSnowSeeds.length; i++) {
    const s = branchSnowSeeds[i];
    const age = t - s.release;
    if (age < 0) {
      fxHide(sys, i);
      continue;
    }
    const py = Math.max(0.06, s.startY - 0.5 * s.fall * age * age);
    const settled = py <= 0.07 ? 1 : 0;
    const px = 121.5 + s.ox + osc(t, s.sway, s.release * 7) * 0.16 * (1 - settled)
      + age * 0.14;
    const pz = 0.6 + s.oz + osc(t, s.sway * 0.7, s.release * 3) * 0.1 * (1 - settled);
    fxPt(sys, i, px, py, pz);
    fxColMix(sys, i, 0xc9daf0, 0xffffff, 0.55, s.shade * (settled ? 0.55 : 1));
  }
  fxFlush(sys);
});
const branchClumps = fxPuffField(fxRoot, 10, 9707, smokeTex(), {
  name: 'branchClumps', color: 0xeef4fc, sizeMin: 0.3, sizeMax: 0.62, renderOrder: 12,
});
const branchClumpTimes = fxParams(10, 9808, (r) => ({
  release: rand(r, 58.9, 60.7),
  ox: rand(r, -1.5, 1.5),
  oz: rand(r, -0.9, 0.9),
  startY: rand(r, 2.9, 4.1),
}));
onFrame((t) => {
  let any = false;
  for (let i = 0; i < branchClumps.sprites.length; i++) {
    const p = branchClumps.params[i];
    const spot = branchClumpTimes[i];
    const m = branchClumps.sprites[i];
    const age = t - spot.release;
    if (age < 0 || age > 2.3) {
      m.visible = false;
      continue;
    }
    any = true;
    m.visible = true;
    const py = Math.max(0.16, spot.startY - 1.55 * age * age);
    const landed = py <= 0.17 ? clamp((age - 1.25) / 0.8) : 0;
    m.position.set(
      121.5 + spot.ox + age * 0.16,
      py,
      0.6 + spot.oz,
    );
    const ps = p.size * (0.8 + landed * 1.5);
    m.scale.set(ps, ps * (0.82 - landed * 0.42), 1);
    m.rotation.z = p.spin * age;
    m.material.opacity = 0.82 * fxEdge(clamp(age / 2.3), 0.08, 0.3);
  }
  branchClumps.group.visible = any;
});
const twigDebris = fxStreakField(fxRoot, 22, 9909, {
  name: 'twigDebris', color: 0x4a3220, opacity: 0.95,
  lenMin: 0.34, lenMax: 0.85, thickMin: 0.025, thickMax: 0.045, renderOrder: 12,
});
const twigSeeds = fxParams(22, 10010, (r) => ({
  release: rand(r, 58.9, 61.1),
  ox: rand(r, -1.8, 1.8),
  oz: rand(r, -1.2, 1.2),
  startY: rand(r, 2.8, 4.4),
  spin: rand(r, -5.5, 5.5),
  rest: rand(r, -1.4, 1.4),
}));
onFrame((t) => {
  twigDebris.group.visible = t >= 58.85 && t < 64.9;
  if (!twigDebris.group.visible) return;
  fxStreakOpacity(twigDebris, fxEnv(t, 58.85, 59.2, 64.1, 64.9));
  for (let i = 0; i < twigDebris.meshes.length; i++) {
    const s = twigSeeds[i];
    const p = twigDebris.params[i];
    const age = t - s.release;
    const m = twigDebris.meshes[i];
    if (age < 0) {
      m.visible = false;
      continue;
    }
    m.visible = true;
    const fallY = s.startY - 1.9 * age * age;
    const bounce = fallY < 0.12
      ? Math.abs(Math.sin(age * 7.5 + p.phase * 9)) * 0.14 * Math.exp(-age * 1.4)
      : 0;
    const py = Math.max(0.1, fallY) + bounce;
    const settled = clamp((age - 1.35) / 0.9);
    const rz = s.spin * Math.min(age, 1.35) * (1 - settled) + s.rest * settled;
    fxPlaceStreak(m, 121.5 + s.ox + age * 0.1, py, 0.6 + s.oz,
      p.len, p.thick, rz);
  }
});
const captureSnowPuffs = fxPuffField(fxRoot, 10, 10111, smokeTex(), {
  name: 'captureSnowPuffs', color: 0xe6eef8, sizeMin: 0.3, sizeMax: 0.58, renderOrder: 12,
});
onFrame((t) => {
  const inten = fxEnv(t, 65.45, 66.0, 68.8, 69.35);
  captureSnowPuffs.group.visible = inten > 0.02;
  if (!captureSnowPuffs.group.visible) return;
  for (let i = 0; i < captureSnowPuffs.sprites.length; i++) {
    const p = captureSnowPuffs.params[i];
    const m = captureSnowPuffs.sprites[i];
    const stepT = 65.6 + i * 0.29;
    const age = t - stepT;
    if (age < 0 || age > 1.05) {
      m.visible = false;
      continue;
    }
    const u = clamp(age / 1.05);
    const side = i % 2 === 0 ? -0.24 : 0.24;
    m.position.set(
      121.6 + i * 0.24 + p.ox * 0.1 + u * 0.22,
      0.16 + easeOut(u) * 0.34,
      0.6 + side + p.oz * 0.14,
    );
    const ps = p.size * (0.55 + easeOut(u) * 1.7);
    m.scale.set(ps, ps * 0.62, 1);
    m.rotation.z = p.spin * u;
    m.material.opacity = 0.55 * inten * fxEdge(u, 0.14, 0.48);
  }
});
const dawnMotes = fxAddColors(pointsSys(fxRoot, 120, {
  size: 0.07, opacity: 0.8, blending: THREE.AdditiveBlending, renderOrder: 12,
}));
const dawnMoteSeeds = fxParams(120, 10212, (r) => ({
  phase: r(),
  period: rand(r, 3.2, 6.4),
  ox: rand(r, -7.5, 7.5),
  oz: rand(r, -3.6, 3.2),
  rise: rand(r, 1.1, 3.2),
  sway: rand(r, 0.4, 1.2),
  twinkle: rand(r, 2.5, 6.5),
}));
onFrame((t) => {
  const inten = fxEnv(t, 74.6, 77.2, 84.6, 85.32);
  dawnMotes.pts.visible = inten > 0.02;
  if (!dawnMotes.pts.visible) return;
  dawnMotes.mat.opacity = 0.8 * inten;
  for (let i = 0; i < dawnMoteSeeds.length; i++) {
    const s = dawnMoteSeeds[i];
    const life = fxLife(t, s.phase * s.period, s.period);
    const px = 120 + s.ox + osc(t, s.sway, s.phase * 23) * 0.42 + life * 0.8;
    const py = 0.35 + life * s.rise;
    const pz = s.oz + osc(t, s.sway * 0.7, s.phase * 9) * 0.3;
    fxPt(dawnMotes, i, px, py, pz);
    const sparkle = 0.45 + 0.55 * Math.abs(osc(t, s.twinkle, s.phase * 37));
    fxColMix(dawnMotes, i, 0xf4c95d, 0xfff2c8, sparkle,
      sparkle * fxEdge(life, 0.2, 0.3));
  }
  fxFlush(dawnMotes);
});
const officeDust = fxAddColors(pointsSys(fxRoot, 100, {
  size: 0.055, opacity: 0.65, blending: THREE.AdditiveBlending, renderOrder: 12,
}));
const officeDustSeeds = fxParams(100, 10313, (r) => ({
  phase: r(),
  period: rand(r, 4.2, 8.2),
  ox: rand(r, -3.4, 3.4),
  oy: rand(r, 0.5, 3.1),
  oz: rand(r, -1.8, 1.8),
  sway: rand(r, 0.25, 0.8),
  twinkle: rand(r, 1.8, 4.6),
}));
onFrame((t) => {
  const inten = fxEnv(t, 76.1, 77.3, 84.7, 85.32);
  officeDust.pts.visible = inten > 0.02;
  if (!officeDust.pts.visible) return;
  officeDust.mat.opacity = 0.65 * inten;
  for (let i = 0; i < officeDustSeeds.length; i++) {
    const s = officeDustSeeds[i];
    const drift = fxLife(t, s.phase * s.period, s.period);
    const px = 240 + s.ox + (drift - 0.5) * 1.5
      + osc(t, s.sway, s.phase * 19) * 0.22;
    const py = s.oy + osc(t, s.sway * 0.8, s.phase * 11) * 0.26 - drift * 0.35;
    const pz = s.oz + osc(t, s.sway * 0.6, s.phase * 5) * 0.18;
    fxPt(officeDust, i, px, py, pz);
    const sparkle = 0.4 + 0.6 * Math.abs(osc(t, s.twinkle, s.phase * 29));
    fxColMix(officeDust, i, 0xd9c391, 0xfff6dc, sparkle,
      sparkle * fxEdge(drift, 0.18, 0.24));
  }
  fxFlush(officeDust);
});
const FX = {
  root: fxRoot,
  planeFire: planeFire.group,
  wingFireB: wingFireB.group,
  interiorFire: interiorFire.group,
  parachuteFire: parachuteFire.group,
  hatchFire: hatchFire.group,
  wreckFire: wreckFire.group,
  planeSmoke: planeSmoke.sys.pts,
  interiorSmoke: interiorSmoke.sys.pts,
  parachuteSmoke: parachuteSmoke.sys.pts,
  clothesSmoke: clothesSmoke.sys.pts,
  wreckSmoke: wreckSmoke.sys.pts,
  explosionSmoke: explosionSmoke.sys.pts,
  groundMist: groundMist.sys.pts,
  ashFall: ashFall.sys.pts,
  breathPuffs: breathPuffs.group,
  flakHit: flakHit.group,
  explosionBurst: explosionBurst.group,
  explosionFireball: explosionFireball.group,
  shockwaveRingB,
  shockwaveRingFlat,
  debrisStreaks: debrisStreaks.group,
  emberRain: emberRain.pts,
  hatchWind: hatchWind.group,
  fallingWind: fallingWind.group,
  altitudeStreaks: altitudeStreaks.group,
  radialSpeedLines: radialSpeedLines.group,
  cloudWispsBack: cloudWispsBack.group,
  cloudWispsFront: cloudWispsFront.group,
  frostCrystals: frostCrystals.pts,
  exhaustFlames: exhaustFlames.group,
  muzzleFlash: muzzleFlash.group,
  tailTracers: tailTracers.group,
  snowfallFar: snowfallFar.sys.pts,
  snowfallNear: snowfallNear.sys.pts,
  wreckSnowfall: wreckSnowfall.sys.pts,
  snowSpray: snowSpray.group,
  branchSnow: branchSnow.pts,
  branchClumps: branchClumps.group,
  impactRingA,
  impactRingB,
  dawnMotes: dawnMotes.pts,
  officeDust: officeDust.pts,
  planeFireState: fxPlaneFireState,
  heroFallCenter: fxHeroFallCenter,
};
// 60-chars: cast painters, props, pose library. Hooks read pose.burn/helmet/mask/pack/flutter.
const INKC = '#181527';
function fr(d) {
  const p = d.pose || {};
  const hip = p.hip || [0, .56];
  const lean = p.lean || 0;
  return { hx: hip[0], hy: hip[1], lean, sx: hip[0] + lean, sy: hip[1] + .49 };
}
function tp(f, u, v) {
  const y = lerp(f.hy - .135, f.sy + .01, v);
  const half = lerp(.215, .165, v);
  return [lerp(f.hx, f.sx, v) + u * half, y];
}
function trace(d, pts) {
  d.ctx.beginPath();
  pts.forEach((p, i) => i ? d.ctx.lineTo(p[0], p[1]) : d.ctx.moveTo(p[0], p[1]));
  d.ctx.closePath();
}
function poly(d, pts, fill, sw = .016, stroke = INKC) {
  trace(d, pts);
  if (fill) { d.ctx.fillStyle = fill; d.ctx.fill(); }
  if (sw) { d.ctx.lineWidth = sw; d.ctx.strokeStyle = stroke; d.ctx.stroke(); }
}
function polyQ(d, pts, fill, sw = .016) {
  const c = d.ctx, n = pts.length;
  c.beginPath();
  c.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
  }
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (sw) { c.lineWidth = sw; c.strokeStyle = INKC; c.stroke(); }
}
function rrect(d, cx, cy, w, h, r, fill, sw = .014) {
  const c = d.ctx, x = cx - w / 2, y = cy - h / 2;
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (sw) { c.lineWidth = sw; c.strokeStyle = INKC; c.stroke(); }
}
function line(d, pts, w, color = INKC) { d.path(pts, w, color, false); }
function dash(d, pts, w, color, dashLen = .022) {
  d.ctx.save();
  d.ctx.setLineDash([dashLen, dashLen * .72]);
  d.path(pts, w, color, false);
  d.ctx.restore();
}
function curve(d, a, c1, c2, b, w, color) {
  const c = d.ctx;
  c.beginPath(); c.moveTo(a[0], a[1]);
  c.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], b[0], b[1]);
  c.lineWidth = w; c.strokeStyle = color; c.stroke();
}
function arcPts(cx, cy, rx, ry, a0, a1, n = 14) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n);
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}
function blob(d, cx, cy, r, fill, seed, squash = .78) {
  const r0 = rng(seed), pts = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU, rr = r * (.68 + r0() * .55);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * squash]);
  }
  polyQ(d, pts, fill, 0);
}
function stencil(d, text, x, y, size, color, angle = 0) {
  const c = d.ctx;
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(1, -1);
  c.font = '800 ' + size + 'px Arial, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = color; c.fillText(text, 0, 0);
  c.restore();
}
function torsoPts(f, inset = 0) {
  return [
    [f.hx - .215 + inset, f.hy - .135 + inset],
    [f.sx - .165 + inset, f.sy + .01 - inset * .4],
    [f.sx, f.sy + .055 - inset],
    [f.sx + .165 - inset, f.sy + .01 - inset * .4],
    [f.hx + .215 - inset, f.hy - .135 + inset],
  ];
}
function shadeTorso(d, f, strength = 1) {
  const c = d.ctx;
  c.save(); trace(d, torsoPts(f)); c.clip();
  c.fillStyle = 'rgba(24,21,39,' + (.20 * strength) + ')';
  c.fillRect(f.sx + .055, f.hy - .17, .26, .78);
  c.fillStyle = 'rgba(255,255,255,' + (.10 * strength) + ')';
  c.fillRect(f.sx - .25, f.hy - .17, .10, .78);
  const g = c.createLinearGradient(0, f.hy - .15, 0, f.sy + .06);
  g.addColorStop(0, 'rgba(24,21,39,.30)');
  g.addColorStop(.35, 'rgba(24,21,39,0)');
  g.addColorStop(1, 'rgba(255,255,255,.07)');
  c.fillStyle = g; c.fillRect(f.hx - .3, f.hy - .17, .62, .8);
  c.restore();
}
function strap(d, a, b, w, fill, stitch = 'rgba(255,244,214,.55)') {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const px = -dy / len * w / 2, py = dx / len * w / 2;
  poly(d, [[a[0] + px, a[1] + py], [b[0] + px, b[1] + py], [b[0] - px, b[1] - py], [a[0] - px, a[1] - py]], fill, .013);
  if (stitch) {
    dash(d, [[a[0] + px * .62, a[1] + py * .62], [b[0] + px * .62, b[1] + py * .62]], .006, stitch, .016);
    dash(d, [[a[0] - px * .62, a[1] - py * .62], [b[0] - px * .62, b[1] - py * .62]], .006, stitch, .016);
  }
}
function buckle(d, cx, cy, w, h, ang = 0, metal = '#9aa1ab') {
  const c = d.ctx;
  c.save(); c.translate(cx, cy); c.rotate(ang);
  rrect(d, 0, 0, w, h, .012, metal, .012);
  rrect(d, 0, 0, w * .62, h * .52, .008, '#26222e', 0);
  line(d, [[0, -h * .26], [0, h * .26]], .011, metal);
  d.oval(w * .16, 0, .008, .008, '#d7dde6');
  c.restore();
}
function dring(d, cx, cy, r, ang = 0) {
  const c = d.ctx;
  c.save(); c.translate(cx, cy); c.rotate(ang);
  c.beginPath(); c.ellipse(0, 0, r, r * 1.18, 0, 0, TAU);
  c.lineWidth = .013; c.strokeStyle = '#aeb6c2'; c.stroke();
  c.beginPath(); c.ellipse(0, 0, r, r * 1.18, 0, 0, TAU);
  c.lineWidth = .005; c.strokeStyle = 'rgba(255,255,255,.65)'; c.stroke();
  c.restore();
}
function button(d, cx, cy, r, fill = '#c9ced6') {
  d.oval(cx, cy, r, r, fill, .010);
  d.oval(cx - r * .32, cy + r * .34, r * .30, r * .22, 'rgba(255,255,255,.75)');
  for (const [ox, oy] of [[-.34, .34], [.34, .34], [-.34, -.34], [.34, -.34]])
    d.oval(cx + ox * r, cy + oy * r, r * .13, r * .13, 'rgba(24,21,39,.65)');
}
function pocket(d, cx, cy, w, h, fill, flap = fill) {
  rrect(d, cx, cy, w, h, .014, fill, .013);
  poly(d, [[cx - w / 2, cy + h * .18], [cx + w / 2, cy + h * .18], [cx + w * .38, cy + h / 2], [cx - w * .38, cy + h / 2]], flap, .013);
  dash(d, [[cx - w * .40, cy - h * .38], [cx + w * .40, cy - h * .38]], .006, 'rgba(255,244,214,.45)', .014);
  dash(d, [[cx - w * .40, cy - h * .38], [cx - w * .40, cy + h * .10]], .006, 'rgba(255,244,214,.45)', .014);
  dash(d, [[cx + w * .40, cy - h * .38], [cx + w * .40, cy + h * .10]], .006, 'rgba(255,244,214,.45)', .014);
  button(d, cx, cy + h * .30, .014);
}
function collar(d, f, fill, open = .10) {
  poly(d, [[f.sx - .155, f.sy + .015], [f.sx - open, f.sy - .115], [f.sx - .015, f.sy + .045]], fill, .014);
  poly(d, [[f.sx + .155, f.sy + .015], [f.sx + open, f.sy - .115], [f.sx + .015, f.sy + .045]], fill, .014);
  line(d, [[f.sx - .145, f.sy + .005], [f.sx - open, f.sy - .10]], .007, 'rgba(255,255,255,.28)');
  line(d, [[f.sx + .145, f.sy + .005], [f.sx + open, f.sy - .10]], .007, 'rgba(24,21,39,.35)');
}
function epaulette(d, f, side, fill, trim, pips = 0) {
  const a = tp(f, side * .52, .985), b = tp(f, side * 1.0, .93);
  strap(d, a, b, .052, fill, null);
  line(d, [tp(f, side * .55, .955), tp(f, side * .99, .905)], .009, trim);
  button(d, a[0], a[1], .013, trim);
  for (let i = 0; i < pips; i++) {
    const p = [lerp(a[0], b[0], .38 + i * .24), lerp(a[1], b[1], .38 + i * .24)];
    d.oval(p[0], p[1], .011, .011, '#e8e2cf', .006);
  }
}
function beltBand(d, f, v, h, fill, buckleFill = '#b8bec8') {
  const y = tp(f, 0, v)[1];
  poly(d, [tp(f, -1.02, v - h), tp(f, -1.0, v + h), tp(f, 1.0, v + h), tp(f, 1.02, v - h)], fill, .015);
  line(d, [tp(f, -.98, v + h * .62), tp(f, .98, v + h * .62)], .007, 'rgba(255,255,255,.22)');
  line(d, [tp(f, -.98, v - h * .62), tp(f, .98, v - h * .62)], .007, 'rgba(24,21,39,.4)');
  for (const u of [-.72, -.45, .45, .72]) {
    const p = tp(f, u, v);
    line(d, [[p[0], y - h * .62], [p[0], y + h * .62]], .016, fill);
    line(d, [[p[0], y - h * .62], [p[0], y + h * .62]], .006, 'rgba(255,255,255,.25)');
  }
  for (let i = 0; i < 4; i++) {
    const p = tp(f, .30 + i * .13, v);
    d.oval(p[0], y, .008, .008, '#17141f');
  }
  buckle(d, tp(f, 0, v)[0], y, .105, h * 1.55, Math.atan2(f.lean, .62), buckleFill);
}
function coatSkirt(d, f, len, fill, flare = .05) {
  const topY = f.hy - .06, botY = f.hy - len;
  poly(d, [
    [f.hx - .205, topY], [f.hx + .205, topY],
    [f.hx + .205 + flare, botY], [f.hx + .035, botY + .018],
    [f.hx, botY - .012], [f.hx - .035, botY + .018],
    [f.hx - .205 - flare, botY],
  ], fill, .017);
  line(d, [[f.hx, topY - .02], [f.hx, botY + .01]], .010, 'rgba(24,21,39,.45)');
  dash(d, [[f.hx - .19 - flare * .8, botY + .035], [f.hx + .19 + flare * .8, botY + .035]], .006, 'rgba(255,244,214,.35)', .018);
  const g = d.ctx.createLinearGradient(f.hx - .25, 0, f.hx + .25, 0);
  g.addColorStop(0, 'rgba(255,255,255,.08)');
  g.addColorStop(.62, 'rgba(24,21,39,0)');
  g.addColorStop(1, 'rgba(24,21,39,.26)');
  d.ctx.save();
  trace(d, [[f.hx - .205, topY], [f.hx + .205, topY], [f.hx + .205 + flare, botY], [f.hx - .205 - flare, botY]]);
  d.ctx.clip(); d.ctx.fillStyle = g;
  d.ctx.fillRect(f.hx - .3, botY - .02, .6, len + .1);
  d.ctx.restore();
}
function roundel(d, cx, cy, r) {
  d.oval(cx, cy, r, r, '#2e4a73', .010);
  d.oval(cx, cy, r * .64, r * .64, '#f2e7cf');
  d.oval(cx, cy, r * .34, r * .34, '#b03a30');
  d.oval(cx - r * .3, cy + r * .36, r * .18, r * .12, 'rgba(255,255,255,.5)');
}
function wingBadge(d, cx, cy, s, half = false, letters = '') {
  for (const side of (half ? [1] : [-1, 1])) {
    for (let i = 0; i < 3; i++) {
      const y = cy + (.030 - i * .030) * s;
      const len = (.150 - i * .026) * s;
      poly(d, [
        [cx + side * .030 * s, y + .016 * s],
        [cx + side * (.030 * s + len), y + .030 * s],
        [cx + side * (.030 * s + len * .92), y - .008 * s],
        [cx + side * .030 * s, y - .014 * s],
      ], i === 1 ? '#d8c690' : '#c8b078', .007);
    }
    for (let i = 0; i < 4; i++)
      line(d, [[cx + side * (.055 + i * .030) * s, cy + .040 * s], [cx + side * (.055 + i * .030) * s, cy - .038 * s]], .005, 'rgba(90,70,30,.6)');
  }
  roundel(d, cx, cy, .034 * s);
  if (letters) stencil(d, letters, cx, cy - .001, .030 * s, '#f2e7cf');
}
function eagleBadge(d, cx, cy, s, color = '#cfd3d8') {
  poly(d, [[cx - .012 * s, cy + .035 * s], [cx + .012 * s, cy + .035 * s], [cx + .008 * s, cy - .045 * s], [cx, cy - .062 * s], [cx - .008 * s, cy - .045 * s]], color, .006);
  for (const side of [-1, 1]) {
    poly(d, [
      [cx + side * .010 * s, cy + .030 * s],
      [cx + side * .105 * s, cy + .058 * s],
      [cx + side * .108 * s, cy + .030 * s],
      [cx + side * .055 * s, cy + .012 * s],
      [cx + side * .100 * s, cy + .002 * s],
      [cx + side * .030 * s, cy - .012 * s],
    ], color, .006);
    for (let i = 0; i < 3; i++)
      line(d, [[cx + side * (.035 + i * .026) * s, cy + .042 * s], [cx + side * (.035 + i * .026) * s, cy + .008 * s]], .004, 'rgba(40,44,40,.55)');
  }
  d.oval(cx + .016 * s, cy + .048 * s, .013 * s, .013 * s, color, .005);
  poly(d, [[cx + .026 * s, cy + .050 * s], [cx + .042 * s, cy + .042 * s], [cx + .026 * s, cy + .036 * s]], color, .004);
  for (let i = -1; i <= 1; i++)
    line(d, [[cx + i * .010 * s, cy - .045 * s], [cx + i * .016 * s, cy - .075 * s]], .006, color);
}
function ribbonBar(d, cx, cy, w, colors) {
  const segW = w / colors.length;
  colors.forEach((col, i) => {
    rrect(d, cx - w / 2 + segW * (i + .5), cy, segW, .030, .004, col, .006);
    line(d, [[cx - w / 2 + segW * (i + .5), cy - .012], [cx - w / 2 + segW * (i + .5), cy + .012]], .004, 'rgba(255,255,255,.35)');
  });
}
function glasses(d, frame = '#2a2430', lens = 'rgba(190,220,235,.30)') {
  for (const s of [-1, 1]) {
    d.oval(s * .098, .030, .078, .070, lens);
    d.ctx.beginPath(); d.ctx.ellipse(s * .098, .030, .078, .070, 0, 0, TAU);
    d.ctx.lineWidth = .014; d.ctx.strokeStyle = frame; d.ctx.stroke();
    line(d, [[s * .170, .052], [s * .315, .075]], .011, frame);
    line(d, [[s * .055, .075], [s * .120, -.012]], .009, 'rgba(255,255,255,.55)');
    d.oval(s * .098, .104, .010, .008, frame);
  }
  curve(d, [-.022, .058], [-.008, .082], [.008, .082], [.022, .058], .012, frame);
  line(d, [[-.030, .018], [-.018, -.006]], .008, frame);
  line(d, [[.030, .018], [.018, -.006]], .008, frame);
}
function scarfWrap(d, f, fill, shade, knotSide = 1, tailLen = .20) {
  polyQ(d, [
    [f.sx - .175, f.sy + .015], [f.sx - .150, f.sy + .085], [f.sx, f.sy + .105],
    [f.sx + .150, f.sy + .085], [f.sx + .175, f.sy + .015], [f.sx + .120, f.sy - .045],
    [f.sx, f.sy - .060], [f.sx - .120, f.sy - .045],
  ], fill, .015);
  curve(d, [f.sx - .150, f.sy + .030], [f.sx - .05, f.sy - .018], [f.sx + .05, f.sy - .018], [f.sx + .150, f.sy + .030], .009, shade);
  curve(d, [f.sx - .125, f.sy + .068], [f.sx - .04, f.sy + .028], [f.sx + .04, f.sy + .028], [f.sx + .125, f.sy + .068], .007, shade);
  const kx = f.sx + knotSide * .085, ky = f.sy - .035;
  d.oval(kx, ky, .045, .038, fill, .013);
  curve(d, [kx - .03, ky + .02], [kx, ky - .01], [kx + .03, ky - .02], [kx + .038, ky + .012], .007, shade);
  poly(d, [
    [kx - .038, ky - .025], [kx + .040, ky - .030],
    [kx + .052 + knotSide * .018, ky - tailLen], [kx + .012, ky - tailLen - .030],
    [kx - .020, ky - tailLen + .012], [kx - .048, ky - tailLen - .018],
  ], fill, .013);
  for (let i = 0; i < 4; i++) {
    const fx = kx - .036 + i * .026;
    line(d, [[fx, ky - tailLen - .012], [fx - .004, ky - tailLen - .048]], .007, shade);
  }
  line(d, [[kx + .006, ky - .05], [kx + .016, ky - tailLen + .01]], .007, shade);
}
function scarfTail(d, f, fill, shade, flutter = 0, len = .52) {
  const w1 = Math.sin(flutter * 2.1) * .055, w2 = Math.sin(flutter * 2.1 + 1.4) * .085;
  const x0 = f.sx - .10, y0 = f.sy + .02;
  polyQ(d, [
    [x0, y0 + .045],
    [x0 - len * .38, y0 + .075 + w1],
    [x0 - len * .78, y0 + .045 + w2],
    [x0 - len, y0 - .015 + w2 * 1.25],
    [x0 - len * .80, y0 - .075 + w1],
    [x0 - len * .40, y0 - .055 + w2 * .5],
    [x0 - .015, y0 - .045],
  ], fill, .014);
  curve(d, [x0 - .03, y0 + .005], [x0 - len * .4, y0 + .02 + w1], [x0 - len * .75, y0 - .01 + w2], [x0 - len * .96, y0 - .03 + w2 * 1.2], .008, shade);
  for (let i = 0; i < 4; i++) {
    const fx = x0 - len + .012, fy = y0 - .055 + w2 * 1.15 + i * .026;
    line(d, [[fx, fy], [fx - .045, fy - .012 + Math.sin(flutter * 3 + i) * .012]], .007, shade);
  }
}
function cuffRings(d, fill, trim) {
  if (!d.hands) return;
  for (const h of d.hands) {
    d.ctx.beginPath(); d.ctx.ellipse(h[0], h[1], .040, .040, 0, 0, TAU);
    d.ctx.lineWidth = .020; d.ctx.strokeStyle = fill; d.ctx.stroke();
    d.ctx.beginPath(); d.ctx.ellipse(h[0], h[1], .052, .052, 0, Math.PI * .15, Math.PI * .85);
    d.ctx.lineWidth = .008; d.ctx.strokeStyle = trim; d.ctx.stroke();
  }
}
function bootTops(d, fill, trim, tall = .09) {
  if (!d.feet) return;
  d.feet.forEach((ft, i) => {
    const s = i === 0 ? -1 : 1;
    poly(d, [
      [ft[0] - .052, ft[1] + .012], [ft[0] + .058, ft[1] + .012],
      [ft[0] + .050, ft[1] + tall], [ft[0] - .044, ft[1] + tall],
    ], fill, .013);
    line(d, [[ft[0] - .046, ft[1] + tall - .018], [ft[0] + .052, ft[1] + tall - .018]], .009, trim);
    line(d, [[ft[0] + s * .018, ft[1] + .02], [ft[0] + s * .016, ft[1] + tall - .03]], .007, 'rgba(255,255,255,.22)');
    for (let k = 0; k < 3; k++)
      line(d, [[ft[0] - .020, ft[1] + .030 + k * .022], [ft[0] + .022, ft[1] + .040 + k * .022]], .006, trim);
    strap(d, [ft[0] - .05, ft[1] + tall * .55], [ft[0] + .055, ft[1] + tall * .55], .016, trim, null);
    buckle(d, ft[0] + s * .052, ft[1] + tall * .55, .026, .022, 0, '#a8894e');
  });
}
function sleeveBands(d, colors, gap = .062) {
  if (!d.hands) return;
  for (const h of d.hands) {
    colors.forEach((col, i) => {
      d.ctx.beginPath();
      d.ctx.ellipse(h[0], h[1], gap + i * .020, gap + i * .020, 0, Math.PI * .08, Math.PI * .92);
      d.ctx.lineWidth = .013; d.ctx.strokeStyle = col; d.ctx.stroke();
    });
  }
}
function fray(d, x, y, len, ang, n, color) {
  const r0 = rng(900 + Math.round(x * 977 + y * 613));
  for (let i = 0; i < n; i++) {
    const a = ang + (r0() - .5) * .9, l = len * (.55 + r0() * .8);
    curve(d, [x, y], [x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5 + .012],
      [x + Math.cos(a) * l * .8, y + Math.sin(a) * l * .8 - .008],
      [x + Math.cos(a) * l, y + Math.sin(a) * l], .005, color);
  }
}
function charPatches(d, f, burn, seed) {
  if (!burn || burn <= .02) return;
  const c = d.ctx, r0 = rng(seed);
  c.save(); trace(d, torsoPts(f, -.02)); c.clip();
  const n = Math.round(3 + burn * 11);
  for (let i = 0; i < n; i++) {
    const u = (r0() * 2 - 1) * .92, v = r0() * .96;
    const p = tp(f, u, v), r = .035 + r0() * .085 * (0.4 + burn);
    blob(d, p[0], p[1], r, 'rgba(22,17,14,' + (.45 + burn * .5) + ')', seed + i * 37);
    if (burn > .35 && i % 3 === 0)
      blob(d, p[0] + r * .25, p[1] - r * .2, r * .42, 'rgba(64,38,20,.85)', seed + i * 91);
    if (burn > .25 && burn < .9 && i % 4 === 1)
      d.oval(p[0] + r * .5, p[1] + r * .3, .009, .012, 'rgba(255,122,38,.95)');
  }
  const g = c.createLinearGradient(0, f.hy - .16, 0, f.sy);
  g.addColorStop(0, 'rgba(18,13,11,' + (.75 * burn) + ')');
  g.addColorStop(.55, 'rgba(18,13,11,' + (.28 * burn) + ')');
  g.addColorStop(1, 'rgba(18,13,11,0)');
  c.fillStyle = g; c.fillRect(f.hx - .32, f.hy - .18, .68, .82);
  c.restore();
  if (burn > .45) {
    const p = tp(f, .62, .30);
    blob(d, p[0], p[1], .055 * burn + .02, '#241a12', seed + 555);
    fray(d, p[0] - .03, p[1] + .02, .07, 2.6, 6, '#3a2a1a');
    fray(d, p[0] + .035, p[1] - .015, .06, -.5, 5, '#3a2a1a');
  }
}
function sootFace(d, burn, seed) {
  if (!burn || burn <= .05) return;
  blob(d, -.17, -.10, .085 * burn + .02, 'rgba(30,24,20,' + (.30 + burn * .45) + ')', seed + 11, .9);
  blob(d, .19, -.16, .065 * burn + .015, 'rgba(30,24,20,' + (.25 + burn * .4) + ')', seed + 23, .85);
  blob(d, .05, -.235, .07 * burn + .015, 'rgba(30,24,20,' + (.22 + burn * .38) + ')', seed + 31, .6);
  if (burn > .5) fray(d, -.10, .115, .035, 1.9, 4, '#2c2118');
}
function maeWest(d, f, o = {}) {
  const main = o.main || '#e3b93a', shade = o.shade || '#c39a26', lite = o.lite || '#f2d35e';
  const top = o.top ?? .965, bot = o.bot ?? .14, gap = o.gap ?? .13, edge = o.edge ?? .94;
  for (const s of [-1, 1]) {
    const pts = [
      tp(f, s * gap, top), tp(f, s * edge * .82, top + .015), tp(f, s * edge, top - .10),
      tp(f, s * edge * 1.01, .55), tp(f, s * edge * .97, bot + .10),
      tp(f, s * edge * .72, bot - .015), tp(f, s * gap * 1.5, bot + .01), tp(f, s * gap, bot + .16),
    ];
    polyQ(d, pts, s < 0 ? main : shade, .017);
    const c = d.ctx;
    c.save(); trace(d, pts); c.clip();
    c.fillStyle = s < 0 ? 'rgba(255,255,255,.16)' : 'rgba(120,78,10,.20)';
    c.fillRect(Math.min(tp(f, s * gap, .5)[0], tp(f, s * edge, .5)[0]), f.hy - .16, .20, .78);
    for (const v of [.78, .56, .34]) {
      const a = tp(f, s * gap * 1.15, v), b = tp(f, s * edge * .96, v);
      line(d, [a, b], .009, 'rgba(122,84,14,.55)');
      dash(d, [[a[0], a[1] - .016], [b[0], b[1] - .016]], .005, 'rgba(255,240,190,.6)', .015);
    }
    c.restore();
    line(d, [tp(f, s * (gap + .035), top - .03), tp(f, s * (gap + .035), bot + .14)], .010, lite);
    const lobe = tp(f, s * .55, bot + .07);
    d.oval(lobe[0], lobe[1], .055, .030, 'rgba(255,255,255,.20)');
  }
  polyQ(d, [
    [f.sx - .155, f.sy + .01], [f.sx - .125, f.sy + .075], [f.sx, f.sy + .095],
    [f.sx + .125, f.sy + .075], [f.sx + .155, f.sy + .01], [f.sx + .10, f.sy - .035],
    [f.sx, f.sy - .048], [f.sx - .10, f.sy - .035],
  ], shade, .014);
  if (o.straps !== false) {
    strap(d, tp(f, -.96, .30), tp(f, .96, .30), .042, o.webbing || '#5a5138');
    buckle(d, tp(f, -.16, .30)[0], tp(f, 0, .30)[1], .075, .055, 0, '#a8aeb8');
    strap(d, tp(f, -.55, .94), tp(f, -.55, .30), .034, o.webbing || '#5a5138');
    strap(d, tp(f, .55, .94), tp(f, .55, .30), .034, o.webbing || '#5a5138');
  }
  if (o.tube !== false) {
    const a = tp(f, .78, .52), b = [f.sx + .115, f.sy - .015];
    curve(d, a, [a[0] + .055, a[1] + .13], [b[0] + .075, b[1] - .10], b, .026, '#8a6d2f');
    curve(d, a, [a[0] + .055, a[1] + .13], [b[0] + .075, b[1] - .10], b, .010, '#c9a84c');
    rrect(d, b[0], b[1], .045, .030, .010, '#b03a30', .010);
    d.oval(a[0], a[1], .026, .026, '#6e5622', .010);
  }
  if (o.text) stencil(d, o.text, tp(f, -.55, .66)[0], tp(f, 0, .66)[1], .038, 'rgba(90,64,12,.8)', -.04);
}
function harness(d, f, o = {}) {
  const web = o.webbing || '#6b6248', w = o.width || .046;
  strap(d, tp(f, -.58, .99), tp(f, -.30, .34), w, web);
  strap(d, tp(f, .58, .99), tp(f, .30, .34), w, web);
  strap(d, tp(f, -.72, .72), tp(f, .72, .72), w * .82, web);
  buckle(d, tp(f, -.72, .72)[0], tp(f, 0, .72)[1], .058, .046, .1);
  buckle(d, tp(f, .72, .72)[0], tp(f, 0, .72)[1], .058, .046, -.1);
  strap(d, tp(f, -.30, .34), tp(f, -.78, .015), w, web);
  strap(d, tp(f, .30, .34), tp(f, .78, .015), w, web);
  strap(d, tp(f, -.30, .34), tp(f, .30, .34), w * .9, web);
  const cx = tp(f, 0, .34)[0], cy = tp(f, 0, .34)[1];
  d.oval(cx, cy, .052, .052, '#8f96a2', .014);
  d.oval(cx, cy, .034, .034, '#6d747f', .008);
  d.oval(cx, cy, .015, .015, '#c7ccd4', .006);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .4;
    line(d, [[cx + Math.cos(a) * .020, cy + Math.sin(a) * .020], [cx + Math.cos(a) * .046, cy + Math.sin(a) * .046]], .008, '#4c525c');
  }
  dring(d, tp(f, -.60, .90)[0], tp(f, 0, .90)[1], .030, .25);
  dring(d, tp(f, .60, .90)[0], tp(f, 0, .90)[1], .030, -.25);
  buckle(d, tp(f, -.44, .58)[0], tp(f, 0, .58)[1], .052, .042, .42);
  buckle(d, tp(f, .44, .58)[0], tp(f, 0, .58)[1], .052, .042, -.42);
}
function nicholasBehind(d) {
  const f = fr(d), p = d.pose || {};
  if (p.pack) {
    const cx = f.hx - .015, cy = f.hy + .245;
    rrect(d, cx, cy, .50, .56, .075, '#7a6f4e', .018);
    rrect(d, cx, cy + .155, .50, .20, .060, '#8a7d58', .015);
    line(d, [[cx - .25, cy + .055], [cx + .25, cy + .055]], .012, '#5d543c');
    dash(d, [[cx - .225, cy + .235], [cx + .225, cy + .235]], .007, 'rgba(255,244,214,.5)', .02);
    dash(d, [[cx - .225, cy - .235], [cx + .225, cy - .235]], .007, 'rgba(255,244,214,.4)', .02);
    strap(d, [cx - .17, cy + .27], [cx - .17, cy - .27], .045, '#5f563e');
    strap(d, [cx + .17, cy + .27], [cx + .17, cy - .27], .045, '#5f563e');
    buckle(d, cx - .17, cy - .10, .062, .05, 0);
    buckle(d, cx + .17, cy - .10, .062, .05, 0);
    dring(d, cx + .245, cy + .10, .032, .5);
    stencil(d, 'PARACHUTE', cx, cy - .185, .040, 'rgba(38,34,22,.75)');
    const g = d.ctx.createLinearGradient(cx - .25, 0, cx + .25, 0);
    g.addColorStop(0, 'rgba(255,255,255,.12)');
    g.addColorStop(1, 'rgba(24,21,39,.30)');
    d.ctx.fillStyle = g;
    d.ctx.fillRect(cx - .25, cy - .28, .50, .56);
  }
  scarfTail(d, f, '#e9dfc8', '#b8a888', p.flutter ?? p._t ?? 0, .54);
}
function nicholasOutfit(d) {
  const f = fr(d), p = d.pose || {}, burn = p.burn || 0;
  shadeTorso(d, f, .8);
  line(d, [tp(f, 0, .99), tp(f, 0, .02)], .013, '#3d372a');
  dash(d, [tp(f, -.035, .97), tp(f, -.035, .05)], .006, '#8d8271', .013);
  dash(d, [tp(f, .035, .97), tp(f, .035, .05)], .006, '#8d8271', .013);
  rrect(d, tp(f, 0, .93)[0], tp(f, 0, .93)[1], .030, .055, .008, '#9aa1ab', .009);
  for (const s of [-1, 1]) {
    line(d, [tp(f, s * .97, .86), tp(f, s * .80, .98)], .009, 'rgba(24,21,39,.4)');
    line(d, [tp(f, s * .98, .10), tp(f, s * .86, .02)], .009, 'rgba(24,21,39,.4)');
    pocket(d, tp(f, s * .58, .085)[0], tp(f, 0, .085)[1], .125, .105, '#554b36', '#4a4130');
  }
  collar(d, f, '#4c4433', .085);
  maeWest(d, f, { text: 'FRONT' });
  harness(d, f, {});
  const wp = tp(f, -.55, .845);
  wingBadge(d, wp[0], wp[1], .82, true, 'AG');
  const cord = tp(f, .34, .60);
  curve(d, [cord[0], cord[1] + .10], [cord[0] + .05, cord[1] + .02], [cord[0] + .045, cord[1] - .05], [cord[0] + .01, cord[1] - .085], .007, '#3a3428');
  poly(d, [[cord[0] - .012, cord[1] - .085], [cord[0] + .038, cord[1] - .085], [cord[0] + .030, cord[1] - .125], [cord[0] - .004, cord[1] - .125]], '#b8bec8', .009);
  d.oval(cord[0] + .013, cord[1] - .098, .009, .009, '#4c525c');
  for (const s of [-1, 1]) {
    const cp = tp(f, s * .86, .205);
    rrect(d, cp[0], cp[1], .042, .095, .016, '#7d838d', .010);
    rrect(d, cp[0], cp[1] + .058, .024, .026, .007, '#4c525c', .008);
    line(d, [[cp[0] - .012, cp[1] + .03], [cp[0] - .012, cp[1] - .035]], .007, 'rgba(255,255,255,.55)');
  }
  const dye = tp(f, -.88, .42);
  rrect(d, dye[0], dye[1], .055, .085, .012, '#3f6b4a', .010);
  stencil(d, 'DYE', dye[0], dye[1], .024, '#e9f1d8', Math.PI / 2);
  scarfWrap(d, f, '#e9dfc8', '#b8a888', 1, .17);
  if (burn > .02) {
    charPatches(d, f, burn, 4101);
    const tp1 = tp(f, .80, .16);
    blob(d, tp1[0], tp1[1], .075 * burn + .02, 'rgba(26,19,13,.9)', 7331);
    fray(d, tp1[0] + .04, tp1[1] - .03, .075, -.8, 7, '#2e2114');
    const sp = tp(f, -.55, .30);
    fray(d, sp[0], sp[1], .06 * burn + .015, 2.9, 5, '#33291a');
    if (burn > .55) {
      const hp = tp(f, -.72, .62);
      blob(d, hp[0], hp[1], .05, '#1d150e', 8123);
      fray(d, hp[0] - .035, hp[1] + .02, .055, 2.4, 6, '#453322');
    }
  }
}
function nicholasHead(d) {
  const p = d.pose || {}, burn = p.burn || 0;
  d.oval(-.205, -.075, .055, .040, 'rgba(232,150,110,.35)');
  d.oval(.205, -.075, .055, .040, 'rgba(232,150,110,.35)');
  sootFace(d, burn, 5200);
  if (p.mask === 'worn') {
    strap(d, [-.13, -.055], [-.315, .015], .026, '#4c5548', null);
    strap(d, [.13, -.055], [.315, .015], .026, '#4c5548', null);
    polyQ(d, [[-.145, -.015], [-.06, .035], [.06, .035], [.145, -.015], [.125, -.185], [.045, -.245], [-.045, -.245], [-.125, -.185]], burn > .5 ? '#3d4038' : '#5c6658', .016);
    d.oval(0, -.105, .052, .052, '#454e44', .012);
    d.oval(0, -.105, .030, .030, '#6d7768', .008);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      d.oval(Math.cos(a) * .040, -.105 + Math.sin(a) * .040, .007, .007, '#2c332c');
    }
    curve(d, [-.09, -.03], [-.05, -.07], [.05, -.07], [.09, -.03], .008, 'rgba(255,255,255,.3)');
    curve(d, [0, -.24], [.02, -.34], [-.03, -.42], [.015, -.50], .034, '#4c5548');
    for (let i = 0; i < 4; i++)
      line(d, [[-.026 + i * .004, -.285 - i * .055], [.026 - i * .004, -.285 - i * .055]], .007, '#313a31');
    if (burn > .45) blob(d, .10, -.16, .045 * burn, 'rgba(24,18,13,.85)', 6211);
  }
  if (p.helmet === false || p.helmet === 0) {
    const pts = arcPts(0, .015, .352, .318, Math.PI * 1.02, -Math.PI * .02, 18);
    pts.push([.30, .10], [.20, .155], [.10, .115], [0, .165], [-.10, .12], [-.20, .16], [-.30, .105]);
    polyQ(d, pts, burn > .5 ? '#33261a' : '#4a3520', .016);
    for (let i = 0; i < 5; i++)
      curve(d, [-.24 + i * .11, .235 - Math.abs(i - 2) * .018], [-.19 + i * .11, .17], [-.13 + i * .11, .155], [-.08 + i * .11, .19], .008, 'rgba(20,14,8,.55)');
    poly(d, [[-.345, .10], [-.30, .10], [-.305, -.10], [-.345, -.06]], '#4a3520', .010);
    poly(d, [[.345, .10], [.30, .10], [.305, -.10], [.345, -.06]], '#4a3520', .010);
    if (burn > .35) fray(d, .16, .24, .05, 1.2, 6, '#241a10');
    return;
  }
  const leather = burn > .55 ? '#4c3826' : '#6b4426';
  const leatherDk = burn > .55 ? '#38281a' : '#52331c';
  for (const s of [-1, 1]) {
    polyQ(d, [[s * .345, .16], [s * .365, -.02], [s * .335, -.20], [s * .255, -.225], [s * .265, .02], [s * .285, .17]], leatherDk, .015);
    d.oval(s * .312, -.035, .082, .108, leather, .016);
    d.oval(s * .312, -.035, .052, .076, leatherDk, .010);
    d.oval(s * .312, -.035, .026, .040, '#3a2716');
    d.oval(s * .288, .028, .020, .030, 'rgba(255,220,180,.35)');
    button(d, s * .312, -.155, .016, '#a8894e');
  }
  const shell = arcPts(0, .02, .362, .330, Math.PI * 1.04, -Math.PI * .04, 22);
  shell.push([.335, .115], [.22, .150], [.10, .128], [0, .145], [-.10, .128], [-.22, .150], [-.335, .115]);
  polyQ(d, shell, leather, .018);
  const g = d.ctx.createLinearGradient(-.36, .34, .36, .05);
  g.addColorStop(0, 'rgba(255,225,190,.28)');
  g.addColorStop(.45, 'rgba(255,225,190,0)');
  g.addColorStop(1, 'rgba(24,14,6,.34)');
  d.ctx.save(); trace(d, shell); d.ctx.clip();
  d.ctx.fillStyle = g; d.ctx.fillRect(-.4, -.05, .8, .45);
  d.ctx.restore();
  for (const off of [-.17, 0, .17]) {
    const seam = arcPts(off * .55, .02, .30 - Math.abs(off) * .35, .315, Math.PI * .92, Math.PI * .08, 12)
      .map(pt => [pt[0] + off * .55, pt[1]]);
    dash(d, seam, .006, 'rgba(255,230,195,.45)', .016);
  }
  curve(d, [-.335, .128], [-.16, .175], [.16, .175], [.335, .128], .010, leatherDk);
  roundel(d, 0, .255, .030);
  strap(d, [-.345, .205], [.345, .205], .040, '#3f2c1a', null);
  for (const s of [-1, 1]) {
    rrect(d, s * .118, .202, .196, .112, .048, '#4a3420', .016);
    rrect(d, s * .118, .202, .160, .080, .038, burn > .6 ? '#5d6a66' : '#9fc4d8', .010);
    line(d, [[s * .118 - .052, .168], [s * .118 + .018, .238]], .013, 'rgba(255,255,255,.75)');
    line(d, [[s * .118 + .030, .166], [s * .118 + .068, .205]], .008, 'rgba(255,255,255,.5)');
    buckle(d, s * .255, .205, .040, .034, 0, '#a8894e');
  }
  rrect(d, 0, .202, .052, .034, .010, '#4a3420', .010);
  curve(d, [-.30, -.205], [-.14, -.285], [.14, -.285], [.30, -.205], .020, leatherDk);
  buckle(d, -.205, -.252, .042, .034, .5, '#a8894e');
  if (burn > .2) {
    blob(d, .24, .27, .075 * burn + .015, 'rgba(24,17,11,.8)', 9102);
    blob(d, -.30, .02, .055 * burn + .01, 'rgba(24,17,11,.75)', 9107);
    fray(d, .30, .16, .05, .7, 5, '#2c1e10');
  }
}
function nicholasOverlay(d) {
  const f = fr(d), p = d.pose || {}, burn = p.burn || 0;
  if (p.mask !== false && p.mask !== 0 && p.mask !== 'worn') {
    const neck = [f.sx + .145, f.sy - .01];
    const mx = f.sx + .205, my = f.sy - .335;
    const sag = burn > .5 ? .055 : 0;
    curve(d, neck, [neck[0] + .115, neck[1] - .10], [mx + .105, my + .16], [mx + .035, my + .085], .036, '#4c5548');
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      const hx = lerp(neck[0] + .02, mx + .055, u) + Math.sin(u * Math.PI) * .055;
      const hy = lerp(neck[1] - .035, my + .10, u);
      line(d, [[hx - .020, hy + .012], [hx + .020, hy - .012]], .007, '#2f382f');
    }
    strap(d, [f.sx - .10, f.sy + .01], [mx - .045, my + .075], .020, '#454e44', null);
    const body = burn > .5 ? '#3a3e36' : '#5c6658';
    polyQ(d, [
      [mx - .085, my + .075], [mx + .075, my + .085], [mx + .095, my - .02],
      [mx + .045, my - .115 - sag], [mx - .035, my - .125 - sag], [mx - .095, my - .035],
    ], body, .015);
    d.oval(mx, my - .018, .046, .046, '#454e44', .011);
    d.oval(mx, my - .018, .026, .026, '#78826f', .007);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU;
      d.oval(mx + Math.cos(a) * .035, my - .018 + Math.sin(a) * .035, .006, .006, '#2c332c');
    }
    curve(d, [mx - .06, my + .045], [mx - .02, my + .005], [mx + .03, my + .005], [mx + .062, my + .05], .007, 'rgba(255,255,255,.32)');
    if (burn > .5) {
      blob(d, mx + .045, my - .07, .04, 'rgba(22,17,12,.85)', 7140);
      curve(d, [mx + .02, my - .12 - sag], [mx + .025, my - .17 - sag], [mx + .01, my - .20 - sag], [mx + .018, my - .235 - sag], .013, '#2c2620');
    }
  }
  cuffRings(d, burn > .5 ? '#3d2f20' : '#5d4630', '#8a6d4a');
  bootTops(d, burn > .5 ? '#33261a' : '#4a3826', '#2c2114', .115);
  if (d.feet) {
    const ft = d.feet[1];
    rrect(d, ft[0] + .075, ft[1] + .085, .030, .13, .010, '#3d3428', .010);
    poly(d, [[ft[0] + .062, ft[1] + .15], [ft[0] + .088, ft[1] + .15], [ft[0] + .075, ft[1] + .185]], '#9aa1ab', .008);
    strap(d, [ft[0] + .058, ft[1] + .045], [ft[0] + .092, ft[1] + .045], .014, '#2c2114', null);
  }
}
function crewABehind(d) {
  const f = fr(d), p = d.pose || {};
  scarfTail(d, f, '#f2e7cf', '#c4b294', (p.flutter ?? p._t ?? 0) + 2.2, .46);
}
function crewAOutfit(d) {
  const f = fr(d);
  shadeTorso(d, f, 1);
  line(d, [tp(f, 0, .99), tp(f, 0, .03)], .012, '#2c3024');
  dash(d, [tp(f, -.04, .96), tp(f, -.04, .06)], .006, '#6d7260', .013);
  for (const s of [-1, 1]) {
    pocket(d, tp(f, s * .56, .10)[0], tp(f, 0, .10)[1], .12, .10, '#383e2e', '#31372a');
    line(d, [tp(f, s * .97, .84), tp(f, s * .80, .97)], .009, 'rgba(24,21,39,.45)');
  }
  collar(d, f, '#31372a', .08);
  maeWest(d, f, { main: '#d9ae34', shade: '#b98f24', lite: '#ecc95a', top: .94, bot: .20, gap: .15, edge: .90 });
  harness(d, f, { webbing: '#5d563e', width: .042 });
  const wp = tp(f, -.52, .825);
  wingBadge(d, wp[0], wp[1], .95, false);
  const rp = tp(f, .52, .825);
  for (let i = 0; i < 2; i++)
    strap(d, [rp[0] - .055, rp[1] - .018 + i * .034], [rp[0] + .055, rp[1] - .018 + i * .034], .016, '#7d94b8', null);
  scarfWrap(d, f, '#f6efdc', '#c4b294', -1, .22);
}
function crewAHead(d) {
  d.oval(-.23, -.09, .05, .036, 'rgba(232,150,110,.30)');
  d.oval(.23, -.09, .05, .036, 'rgba(232,150,110,.30)');
  for (const s of [-1, 1])
    poly(d, [[s * .345, .12], [s * .30, .12], [s * .305, -.12], [s * .345, -.08]], '#3a2c1e', .009);
  const crown = arcPts(0, .045, .355, .300, Math.PI * 1.03, -Math.PI * .03, 20);
  crown.push([.325, .135], [.18, .165], [0, .150], [-.18, .165], [-.325, .135]);
  polyQ(d, crown, '#46586e', .017);
  const g = d.ctx.createLinearGradient(-.35, .35, .35, .1);
  g.addColorStop(0, 'rgba(255,255,255,.22)');
  g.addColorStop(1, 'rgba(10,16,30,.35)');
  d.ctx.save(); trace(d, crown); d.ctx.clip();
  d.ctx.fillStyle = g; d.ctx.fillRect(-.4, .05, .8, .4);
  d.ctx.restore();
  curve(d, [-.20, .295], [-.06, .345], [.10, .345], [.22, .285], .009, 'rgba(255,255,255,.28)');
  poly(d, [[-.335, .165], [.335, .165], [.325, .105], [-.325, .105]], '#2e3c4e', .013);
  line(d, [[-.33, .158], [.33, .158]], .008, '#7d94b8');
  d.oval(0, .108, .295, .052, '#1d222c', .014);
  d.oval(0, .122, .24, .030, 'rgba(255,255,255,.14)');
  roundel(d, 0, .215, .034);
  wingBadge(d, 0, .215, .55, false);
  button(d, -.315, .135, .014, '#a8894e');
  button(d, .315, .135, .014, '#a8894e');
  curve(d, [-.315, .125], [-.16, .075], [.16, .075], [.315, .125], .009, '#a8894e');
  for (const s of [-1, 1]) {
    d.oval(s * .332, -.045, .055, .075, '#2c2c30', .013);
    d.oval(s * .332, -.045, .030, .048, '#45454c', .008);
    d.oval(s * .332, -.045, .012, .020, '#1d1d21');
  }
  curve(d, [.335, -.10], [.30, -.20], [.16, -.245], [.055, -.235], .013, '#2c2c30');
  rrect(d, .035, -.232, .055, .034, .012, '#45454c', .010);
  d.oval(.035, -.232, .010, .010, '#1d1d21');
}
function crewAOverlay(d) {
  cuffRings(d, '#4a3a28', '#7d94b8');
  sleeveBands(d, ['#7d94b8', '#7d94b8']);
  bootTops(d, '#3d2f20', '#241a10', .105);
}
function crewBBehind(d) {
  const f = fr(d);
  strap(d, tp(f, -.72, .96), tp(f, .72, .10), .030, '#4a4030');
}
function crewBOutfit(d) {
  const f = fr(d);
  shadeTorso(d, f, .9);
  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    dash(d, [tp(f, i * .20, .93), tp(f, i * .22, .06)], .007, 'rgba(140,170,220,.35)', .018);
  }
  for (const v of [.22, .46, .70])
    curve(d, tp(f, -.95, v), tp(f, -.3, v - .035), tp(f, .3, v - .035), tp(f, .95, v), .008, 'rgba(10,16,36,.45)');
  polyQ(d, [
    [f.sx - .16, f.sy - .01], [f.sx - .135, f.sy + .075], [f.sx, f.sy + .095],
    [f.sx + .135, f.sy + .075], [f.sx + .16, f.sy - .01], [f.sx + .10, f.sy - .055],
    [f.sx, f.sy - .068], [f.sx - .10, f.sy - .055],
  ], '#1d2a48', .015);
  for (let i = -3; i <= 3; i++)
    line(d, [[f.sx + i * .038, f.sy + .062], [f.sx + i * .040, f.sy - .042]], .007, 'rgba(140,170,220,.4)');
  poly(d, [[f.sx - .055, f.sy - .02], [f.sx, f.sy - .14], [f.sx + .055, f.sy - .02]], '#e8ddc4', .011);
  maeWest(d, f, { main: '#cfa832', shade: '#a8841f', lite: '#e3c354', top: .80, bot: .16, gap: .17, edge: .88, tube: false });
  harness(d, f, { webbing: '#5a5138', width: .040 });
  const wp = tp(f, -.52, .885);
  wingBadge(d, wp[0], wp[1], .72, true, 'N');
  pocket(d, tp(f, .58, .085)[0], tp(f, 0, .085)[1], .11, .09, '#22325a', '#1d2a48');
  scarfWrap(d, f, '#c8a24a', '#96742c', 1, .13);
}
function crewBHead(d) {
  for (const s of [-1, 1]) {
    d.oval(s * .20, -.085, .048, .034, 'rgba(232,150,110,.32)');
    for (let i = 0; i < 4; i++)
      d.oval(s * (.155 + i * .032), -.055 - (i % 2) * .018, .006, .006, 'rgba(150,100,60,.7)');
  }
  glasses(d, '#33302e', 'rgba(190,220,235,.26)');
  strap(d, [.285, .10], [.345, .235], .020, '#e3b93a', null);
  poly(d, [[.332, .225], [.358, .245], [.345, .205]], '#e8ddc4', .007);
  poly(d, [[.345, .238], [.358, .245], [.348, .228]], '#2a2430', .005);
  rrect(d, .300, .125, .026, .030, .006, '#b03a30', .007);
  curve(d, [-.16, -.155], [-.07, -.185], [.07, -.185], [.16, -.155], .007, 'rgba(150,100,60,.45)');
  curve(d, [-.30, .16], [-.16, .235], [.16, .235], [.30, .16], .016, '#2c2c30');
  for (const s of [-1, 1]) {
    d.oval(s * .305, .02, .048, .066, '#2c2c30', .012);
    d.oval(s * .305, .02, .024, .040, '#45454c', .007);
  }
  curve(d, [-.305, -.04], [-.27, -.17], [-.14, -.225], [-.05, -.215], .011, '#2c2c30');
  rrect(d, -.032, -.212, .048, .030, .010, '#45454c', .009);
}
function crewBOverlay(d) {
  const f = fr(d);
  const bx = f.hx + .235, by = f.hy - .02;
  curve(d, tp(f, .72, .78), [bx + .02, by + .30], [bx + .05, by + .16], [bx + .03, by + .10], .008, '#4a4030');
  rrect(d, bx, by, .20, .26, .018, '#6d5636', .015);
  rrect(d, bx, by + .01, .165, .215, .010, '#e9e0c8', .010);
  line(d, [[bx - .06, by - .08], [bx - .015, by + .02], [bx + .035, by - .01], [bx + .065, by + .075]], .007, '#7d94b8');
  d.oval(bx + .065, by + .075, .011, .011, '#b03a30', .006);
  d.oval(bx - .06, by - .08, .009, .009, '#2e4a73', .005);
  for (let i = 0; i < 3; i++)
    line(d, [[bx - .065, by + .055 - i * .035], [bx + .02, by + .055 - i * .035]], .005, 'rgba(90,80,60,.55)');
  cuffRings(d, '#1d2a48', '#c8a24a');
  bootTops(d, '#3a2e20', '#241a10', .10);
}
function germanABehind(d) {
  const f = fr(d);
  poly(d, [[f.hx - .24, f.hy + .30], [f.hx + .24, f.hy + .30], [f.hx + .27, f.hy - .34], [f.hx - .27, f.hy - .34]], '#33382e', .015);
}
function germanAOutfit(d) {
  const f = fr(d);
  coatSkirt(d, f, .335, '#43483c', .045);
  shadeTorso(d, f, 1);
  poly(d, [[f.sx - .085, f.sy + .045], [f.sx + .085, f.sy + .045], [f.sx + .045, f.sy - .10], [f.sx - .045, f.sy - .10]], '#e6e0d0', .011);
  collar(d, f, '#2e4438', .075);
  for (const s of [-1, 1]) {
    const tab = tp(f, s * .42, .925);
    poly(d, [[tab[0] - .045, tab[1] + .038], [tab[0] + .045, tab[1] + .038], [tab[0] + .038, tab[1] - .038], [tab[0] - .038, tab[1] - .038]], '#2e4438', .010);
    for (let i = 0; i < 2; i++)
      line(d, [[tab[0] - .030, tab[1] + .018 - i * .034], [tab[0] + .030, tab[1] + .018 - i * .034]], .009, '#cfd3d8');
    epaulette(d, f, s, '#3a4034', '#cfd3d8', 2);
  }
  line(d, [tp(f, 0, .90), tp(f, 0, .04)], .011, '#2c3028');
  for (let i = 0; i < 5; i++) {
    const p = tp(f, 0, .84 - i * .145);
    button(d, p[0], p[1], .017, '#c9ced6');
  }
  pocket(d, tp(f, -.56, .665)[0], tp(f, 0, .665)[1], .135, .115, '#454a3e', '#3e4338');
  pocket(d, tp(f, .56, .665)[0], tp(f, 0, .665)[1], .135, .115, '#454a3e', '#3e4338');
  pocket(d, tp(f, -.58, .155)[0], tp(f, 0, .155)[1], .145, .125, '#454a3e', '#3e4338');
  pocket(d, tp(f, .58, .155)[0], tp(f, 0, .155)[1], .145, .125, '#454a3e', '#3e4338');
  eagleBadge(d, tp(f, .56, .795)[0], tp(f, 0, .795)[1], .95);
  ribbonBar(d, tp(f, -.56, .775)[0], tp(f, 0, .775)[1], .115, ['#b03a30', '#e6e0d0', '#2a2430', '#c8a24a']);
  const mp = tp(f, -.30, .60);
  poly(d, [[mp[0] - .022, mp[1] + .045], [mp[0] + .022, mp[1] + .045], [mp[0] + .016, mp[1] - .01], [mp[0] - .016, mp[1] - .01]], '#b03a30', .008);
  line(d, [[mp[0], mp[1] + .045], [mp[0], mp[1] - .01]], .007, '#e6e0d0');
  d.oval(mp[0], mp[1] - .038, .026, .026, '#c8ccd2', .010);
  poly(d, [[mp[0] - .007, mp[1] - .058], [mp[0] + .007, mp[1] - .058], [mp[0] + .007, mp[1] - .018], [mp[0] - .007, mp[1] - .018]], '#8f96a2', .005);
  poly(d, [[mp[0] - .020, mp[1] - .045], [mp[0] + .020, mp[1] - .045], [mp[0] + .020, mp[1] - .031], [mp[0] - .020, mp[1] - .031]], '#8f96a2', .005);
  beltBand(d, f, .335, .052, '#33291e', '#c9ced6');
  const wp = tp(f, -.80, .335);
  rrect(d, wp[0], wp[1] - .075, .085, .115, .016, '#4a3a28', .012);
  line(d, [[wp[0] - .042, wp[1] - .045], [wp[0] + .042, wp[1] - .045]], .009, '#33291e');
  button(d, wp[0], wp[1] - .062, .011, '#a8894e');
}
function germanAHead(d) {
  for (const s of [-1, 1])
    poly(d, [[s * .325, .13], [s * .285, .13], [s * .29, -.14], [s * .325, -.10]], '#2e2a24', .009);
  curve(d, [-.13, -.17], [-.05, -.20], [.05, -.20], [.13, -.17], .007, 'rgba(120,85,55,.5)');
  const crown = arcPts(0, .075, .345, .285, Math.PI * 1.04, -Math.PI * .04, 20);
  crown.push([.335, .175], [.20, .205], [0, .19], [-.20, .205], [-.335, .175]);
  polyQ(d, crown, '#4a4f42', .017);
  const g = d.ctx.createLinearGradient(-.35, .36, .35, .12);
  g.addColorStop(0, 'rgba(255,255,255,.20)');
  g.addColorStop(1, 'rgba(12,14,10,.36)');
  d.ctx.save(); trace(d, crown); d.ctx.clip();
  d.ctx.fillStyle = g; d.ctx.fillRect(-.4, .08, .8, .38);
  d.ctx.restore();
  curve(d, [-.24, .30], [-.08, .355], [.12, .355], [.25, .29], .009, 'rgba(255,255,255,.24)');
  poly(d, [[-.338, .205], [.338, .205], [.330, .125], [-.330, .125]], '#2e4438', .013);
  line(d, [[-.336, .198], [.336, .198]], .009, '#cfd3d8');
  line(d, [[-.332, .132], [.332, .132]], .007, '#cfd3d8');
  d.oval(0, .115, .30, .055, '#171a16', .014);
  d.oval(0, .130, .245, .032, 'rgba(255,255,255,.16)');
  eagleBadge(d, 0, .255, .78, '#d8dce0');
  d.oval(0, .165, .030, .030, '#2a2430', .009);
  d.oval(0, .165, .019, .019, '#e6e0d0');
  d.oval(0, .165, .009, .009, '#b03a30');
  button(d, -.322, .150, .014, '#c9ced6');
  button(d, .322, .150, .014, '#c9ced6');
  curve(d, [-.322, .140], [-.16, .085], [.16, .085], [.322, .140], .009, '#c9ced6');
  curve(d, [-.322, .128], [-.16, .072], [.16, .072], [.322, .128], .006, '#8f96a2');
}
function germanAOverlay(d) {
  cuffRings(d, '#2e4438', '#cfd3d8');
  if (d.hands) for (const h of d.hands) {
    d.oval(h[0] - .045, h[1] + .045, .009, .009, '#c9ced6', .005);
    d.oval(h[0] - .028, h[1] + .062, .009, .009, '#c9ced6', .005);
  }
  sleeveBands(d, ['#cfd3d8']);
  bootTops(d, '#241d16', '#120e0a', .16);
  const f = fr(d), dx = f.hx - .255, dy = f.hy - .02;
  strap(d, tp(f, -.85, .36), [dx + .02, dy + .10], .020, '#33291e', null);
  rrect(d, dx, dy - .045, .038, .21, .012, '#2c2c30', .011);
  poly(d, [[dx - .019, dy - .15], [dx + .019, dy - .15], [dx, dy - .195]], '#45454c', .008);
  rrect(d, dx, dy + .085, .085, .024, .008, '#a8894e', .009);
  rrect(d, dx, dy + .125, .034, .065, .010, '#e6e0d0', .009);
  d.oval(dx, dy + .168, .020, .020, '#a8894e', .008);
  eagleBadge(d, dx, dy + .125, .30, '#8a6d2f');
}
function germanBBehind(d) {
  const f = fr(d);
  poly(d, [[f.hx - .25, f.hy + .32], [f.hx + .25, f.hy + .32], [f.hx + .29, f.hy - .42], [f.hx - .29, f.hy - .42]], '#2f332b', .015);
  strap(d, tp(f, .70, .98), tp(f, -.70, .06), .034, '#4a3a28');
}
function germanBOutfit(d) {
  const f = fr(d);
  coatSkirt(d, f, .425, '#3a3f35', .06);
  shadeTorso(d, f, 1);
  for (const s of [-1, 1]) {
    polyQ(d, [
      [f.sx + s * .045, f.sy - .06], [f.sx + s * .115, f.sy + .075],
      [f.sx + s * .205, f.sy + .045], [f.sx + s * .185, f.sy - .115],
      [f.sx + s * .095, f.sy - .165],
    ], '#31362d', .015);
    line(d, [[f.sx + s * .115, f.sy + .055], [f.sx + s * .105, f.sy - .14]], .008, 'rgba(255,255,255,.18)');
    epaulette(d, f, s, '#34382e', '#8f96a2', 0);
  }
  poly(d, [[f.sx - .055, f.sy + .02], [f.sx + .055, f.sy + .02], [f.sx + .035, f.sy - .13], [f.sx - .035, f.sy - .13]], '#5a5e52', .011);
  for (let i = 0; i < 4; i++) {
    const v = .80 - i * .165;
    for (const s of [-1, 1]) {
      const p = tp(f, s * .30, v);
      button(d, p[0], p[1], .016, '#9aa1ab');
    }
  }
  line(d, [tp(f, -.06, .86), tp(f, -.06, .05)], .009, 'rgba(24,21,39,.45)');
  line(d, [tp(f, .06, .86), tp(f, .06, .05)], .009, 'rgba(24,21,39,.45)');
  pocket(d, tp(f, -.60, .17)[0], tp(f, 0, .17)[1], .135, .12, '#3d4238', '#363b32');
  pocket(d, tp(f, .60, .17)[0], tp(f, 0, .17)[1], .135, .12, '#3d4238', '#363b32');
  beltBand(d, f, .40, .048, '#2e2a22', '#9aa1ab');
  for (const s of [-1, 1]) {
    const p = tp(f, s * .52, .40);
    rrect(d, p[0], p[1] - .085, .105, .095, .014, '#4c4434', .012);
    line(d, [[p[0] - .052, p[1] - .058], [p[0] + .052, p[1] - .058]], .008, '#38301f');
    button(d, p[0] - .026, p[1] - .075, .010, '#a8894e');
    button(d, p[0] + .026, p[1] - .075, .010, '#a8894e');
  }
  const cp = tp(f, -.82, .40);
  cylCanister(d, cp[0], cp[1] - .10);
}
function cylCanister(d, cx, cy) {
  rrect(d, cx, cy, .085, .24, .030, '#565b4a', .014);
  rrect(d, cx, cy + .085, .088, .045, .014, '#454a3e', .011);
  line(d, [[cx - .042, cy + .02], [cx + .042, cy + .02]], .008, 'rgba(24,21,39,.4)');
  line(d, [[cx - .042, cy - .055], [cx + .042, cy - .055]], .008, 'rgba(24,21,39,.4)');
  d.oval(cx - .018, cy + .045, .014, .055, 'rgba(255,255,255,.18)');
  strap(d, [cx - .03, cy + .12], [cx - .055, cy + .20], .016, '#4a3a28', null);
}
function germanBHead(d) {
  d.oval(-.20, -.09, .058, .042, 'rgba(238,150,115,.45)');
  d.oval(.20, -.09, .058, .042, 'rgba(238,150,115,.45)');
  for (const s of [-1, 1])
    poly(d, [[s * .30, .05], [s * .265, .05], [s * .27, -.13], [s * .30, -.09]], '#4a3520', .008);
  const dome = arcPts(0, .055, .345, .305, Math.PI * 1.06, -Math.PI * .06, 22);
  dome.push([.425, .055], [.435, .005], [.34, -.015], [.20, .045], [0, .062], [-.20, .045], [-.34, -.015], [-.435, .005], [-.425, .055]);
  polyQ(d, dome, '#3f453c', .018);
  const g = d.ctx.createLinearGradient(-.4, .36, .42, .0);
  g.addColorStop(0, 'rgba(255,255,255,.26)');
  g.addColorStop(.4, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(8,10,8,.42)');
  d.ctx.save(); trace(d, dome); d.ctx.clip();
  d.ctx.fillStyle = g; d.ctx.fillRect(-.46, -.04, .92, .44);
  d.ctx.restore();
  curve(d, [-.30, .24], [-.12, .335], [.14, .335], [.31, .23], .011, 'rgba(255,255,255,.30)');
  curve(d, [-.425, .028], [-.20, .082], [.20, .082], [.425, .028], .010, '#262b24');
  for (const s of [-1, 1]) {
    d.oval(s * .285, .115, .020, .020, '#2c312a', .009);
    d.oval(s * .285, .115, .009, .009, '#171a16');
  }
  poly(d, [[-.365, .145], [-.295, .155], [-.300, .065], [-.335, .035], [-.362, .065]], '#e6e0d0', .009);
  poly(d, [[-.363, .143], [-.297, .153], [-.298, .118], [-.361, .110]], '#b03a30', .005);
  poly(d, [[-.361, .082], [-.300, .088], [-.301, .064], [-.335, .036], [-.359, .064]], '#2a2430', .005);
  poly(d, [[.300, .150], [.365, .142], [.360, .068], [.333, .038], [.302, .068]], '#2e4438', .009);
  eagleBadge(d, .333, .105, .42, '#cfd3d8');
  curve(d, [-.335, -.005], [-.18, -.16], [.18, -.16], [.335, -.005], .016, '#3a2e20');
  buckle(d, -.24, -.105, .038, .030, .55, '#9aa1ab');
  for (let i = 0; i < 5; i++)
    d.oval(-.20 + i * .10, -.125 + Math.sin(i / 4 * Math.PI) * -.028, .006, .006, '#a8894e');
}
function germanBOverlay(d) {
  const f = fr(d);
  strap(d, tp(f, -.78, .97), tp(f, .78, .08), .040, '#4a3a28');
  const pad = tp(f, -.28, .68);
  rrect(d, pad[0], pad[1], .085, .13, .020, '#5d4a30', .012);
  dash(d, [[pad[0] - .032, pad[1] + .05], [pad[0] + .032, pad[1] + .05]], .006, 'rgba(255,244,214,.5)', .014);
  dash(d, [[pad[0] - .032, pad[1] - .05], [pad[0] + .032, pad[1] - .05]], .006, 'rgba(255,244,214,.5)', .014);
  buckle(d, tp(f, .42, .30)[0], tp(f, 0, .30)[1], .055, .044, -.85);
  cuffRings(d, '#31362d', '#8f96a2');
  bootTops(d, '#2a2118', '#171208', .145);
  const ex = f.hx + .265, ey = f.hy - .06;
  strap(d, tp(f, .85, .40), [ex - .01, ey + .09], .018, '#4a3a28', null);
  rrect(d, ex, ey - .02, .030, .19, .010, '#6d5636', .010);
  poly(d, [[ex - .052, ey - .115], [ex + .052, ey - .115], [ex + .040, ey - .205], [ex, ey - .235], [ex - .040, ey - .205]], '#4c525c', .011);
  line(d, [[ex, ey - .12], [ex, ey - .215]], .008, 'rgba(255,255,255,.3)');
  rrect(d, ex - .085, ey + .02, .045, .15, .012, '#3d3428', .010);
  poly(d, [[ex - .085, ey - .055], [ex - .062, ey - .055], [ex - .085, ey - .095]], '#9aa1ab', .007);
}
function germanCBehind(d) {
  const f = fr(d);
  poly(d, [[f.hx - .23, f.hy + .28], [f.hx + .23, f.hy + .28], [f.hx + .26, f.hy - .30], [f.hx - .26, f.hy - .30]], '#3a3f35', .015);
  strap(d, tp(f, .68, .95), tp(f, -.68, .12), .030, '#54432e');
}
function germanCOutfit(d) {
  const f = fr(d);
  coatSkirt(d, f, .30, '#4c5144', .04);
  shadeTorso(d, f, .9);
  collar(d, f, '#3a4034', .09);
  line(d, [tp(f, 0, .88), tp(f, 0, .05)], .011, '#33382e');
  for (let i = 0; i < 4; i++) {
    const p = tp(f, 0, .80 - i * .17);
    button(d, p[0], p[1], .016, '#a8aeb8');
  }
  pocket(d, tp(f, -.56, .64)[0], tp(f, 0, .64)[1], .13, .11, '#50564a', '#484e42');
  pocket(d, tp(f, .56, .64)[0], tp(f, 0, .64)[1], .13, .11, '#50564a', '#484e42');
  pocket(d, tp(f, -.58, .16)[0], tp(f, 0, .16)[1], .14, .12, '#50564a', '#484e42');
  pocket(d, tp(f, .58, .16)[0], tp(f, 0, .16)[1], .14, .12, '#50564a', '#484e42');
  eagleBadge(d, tp(f, .56, .775)[0], tp(f, 0, .775)[1], .82);
  for (const s of [-1, 1]) epaulette(d, f, s, '#454a3e', '#9aa1ab', 0);
  beltBand(d, f, .36, .048, '#38301f', '#a8aeb8');
  scarfWrap(d, f, '#7a4a42', '#5d362f', -1, .24);
  for (let i = 0; i < 3; i++)
    curve(d, [f.sx - .13, f.sy + .045 - i * .032], [f.sx - .04, f.sy + .012 - i * .032], [f.sx + .04, f.sy + .012 - i * .032], [f.sx + .13, f.sy + .045 - i * .032], .006, 'rgba(40,20,16,.45)');
}
function germanCHead(d) {
  const r0 = rng(3311);
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (1.15 + r0() * .7);
    d.oval(Math.cos(a) * .27, -.02 + Math.sin(a) * .24, .005, .005, 'rgba(70,52,36,.55)');
  }
  d.oval(-.22, -.10, .045, .032, 'rgba(232,150,110,.28)');
  d.oval(.22, -.10, .045, .032, 'rgba(232,150,110,.28)');
  glasses(d, '#3a3428', 'rgba(190,220,235,.22)');
  const c = d.ctx;
  c.save(); c.translate(-.045, .255); c.rotate(.10);
  polyQ(d, [[-.30, -.045], [-.285, .055], [-.10, .115], [.16, .105], [.305, .035], [.29, -.055], [.10, -.028], [-.12, -.032]], '#4a4f42', .016);
  curve(d, [-.27, .045], [-.08, .085], [.12, .080], [.27, .028], .009, 'rgba(255,255,255,.22)');
  line(d, [[-.285, -.018], [.29, -.028]], .010, '#33382e');
  poly(d, [[-.02, .105], [.045, .100], [.03, .045], [-.005, .045]], '#3a4034', .008);
  d.oval(.155, .018, .027, .027, '#2a2430', .008);
  d.oval(.155, .018, .017, .017, '#e6e0d0');
  d.oval(.155, .018, .008, .008, '#b03a30');
  eagleBadge(d, -.155, .030, .52, '#cfd3d8');
  c.restore();
  for (const s of [-1, 1])
    poly(d, [[s * .34, .14], [s * .295, .14], [s * .30, -.08], [s * .34, -.04]], '#3a2c1e', .009);
}
function germanCOverlay(d) {
  const f = fr(d);
  const bx = f.hx - .245, by = f.hy - .10;
  strap(d, tp(f, -.55, .92), [bx + .03, by + .10], .028, '#54432e');
  rrect(d, bx, by, .17, .20, .035, '#6d6248', .014);
  poly(d, [[bx - .085, by + .045], [bx + .085, by + .045], [bx + .07, by + .105], [bx - .07, by + .105]], '#5d543e', .012);
  button(d, bx - .035, by + .065, .011, '#a8894e');
  button(d, bx + .035, by + .065, .011, '#a8894e');
  dash(d, [[bx - .065, by - .07], [bx + .065, by - .07]], .006, 'rgba(255,244,214,.45)', .015);
  const fx = f.hx + .25, fy = f.hy - .06;
  rrect(d, fx, fy, .075, .16, .028, '#7a6a4e', .013);
  rrect(d, fx, fy + .055, .078, .040, .012, '#5d4a30', .010);
  d.oval(fx - .016, fy - .01, .012, .045, 'rgba(255,255,255,.20)');
  cuffRings(d, '#3a4034', '#7a4a42');
  bootTops(d, '#2e251a', '#1a140d', .13);
}
// Rifle: origin at receiver/grip, muzzle +X, up +Y, length ~1.14. Pack: origin center, front +Z.
function makeRifle(parent, variant = 0) {
  const g = grp(parent, 0, -50, 0, 'rifle' + variant);
  const woodTones = [0x6e4a2c, 0x5f4028, 0x7a5636];
  const wood = MAT(woodTones[variant % 3], { roughness: .78 });
  const woodDk = MAT(0x4a3220, { roughness: .85 });
  const steel = MAT(0x3c434e, { roughness: .42, metalness: .62 });
  const steelDk = MAT(0x262b33, { roughness: .5, metalness: .55 });
  const brass = MAT(0xa8894e, { roughness: .38, metalness: .7 });
  const slingMat = MAT([0x4a3a28, 0x54432e, 0x3d3428][variant % 3], { roughness: .95 });
  box(g, .035, .185, .052, -.525, -.028, 0, steelDk, { rz: .10, ink: true });
  box(g, .20, .150, .056, -.425, -.012, 0, wood, { rz: .07, ink: true });
  box(g, .17, .108, .054, -.272, .012, 0, wood, { rz: .035, ink: true });
  box(g, .10, .085, .050, -.145, .008, 0, woodDk, { rz: -.16, ink: true });
  sph(g, .042, -.115, -.052, 0, woodDk, { sx: 1.25, sy: .9, sz: .62, ink: true });
  box(g, .34, .062, .052, .085, -.018, 0, wood, { ink: true });
  box(g, .30, .034, .046, .105, .030, 0, woodDk, { ink: true });
  box(g, .10, .048, .050, .285, -.010, 0, wood, { rz: -.03, ink: true });
  for (let i = 0; i < 5; i++)
    box(g, .012, .070, .058, -.365 + i * .038, -.004, 0, woodDk, { rz: .05 });
  box(g, .205, .072, .058, -.035, .038, 0, steel, { ink: true });
  box(g, .13, .030, .062, -.045, .082, 0, steelDk, { ink: true });
  cyl(g, .021, .021, .13, 12, -.005, .058, 0, steelDk, { rz: Math.PI / 2, ink: true });
  sph(g, .020, -.082, .058, .012, steel, { ink: true });
  cyl(g, .008, .008, .075, 8, -.055, .045, .052, steel, { rx: Math.PI / 2.35, rz: .35 });
  sph(g, .021, -.048, .018, .088, woodDk, { ink: true });
  box(g, .055, .020, .040, -.095, .096, 0, steelDk, { ink: true });
  box(g, .018, .034, .012, -.108, .112, 0, steel, {});
  box(g, .018, .034, .012, -.082, .112, 0, steel, {});
  box(g, .085, .105, .046, .018, -.082, 0, steelDk, { rz: .10, ink: true });
  box(g, .075, .030, .050, .028, -.138, 0, steel, { rz: .10, ink: true });
  for (let i = 0; i < 3; i++)
    box(g, .088, .010, .049, .012 + i * .006, -.055 - i * .032, 0, steel, { rz: .10 });
  tor(g, .040, .0075, -.075, -.082, 0, steelDk, { sx: 1.25, sy: .82, ink: true });
  box(g, .010, .052, .010, -.068, -.078, 0, steel, { rz: .28 });
  cyl(g, .0155, .0175, .47, 14, .335, .048, 0, steel, { rz: Math.PI / 2, ink: true });
  cyl(g, .019, .019, .035, 14, .548, .048, 0, steelDk, { rz: Math.PI / 2, ink: true });
  cyl(g, .011, .011, .012, 12, .570, .048, 0, MAT(0x10131a, { roughness: .6 }), { rz: Math.PI / 2 });
  cyl(g, .005, .005, .40, 8, .315, .008, 0, steelDk, { rz: Math.PI / 2 });
  sph(g, .009, .518, .008, 0, brass, {});
  for (const bx of [.155, .275]) {
    cyl(g, .040, .040, .020, 16, bx, .012, 0, steelDk, { rz: Math.PI / 2, sx: 1, sy: 1, sz: .72, ink: true });
    box(g, .016, .018, .016, bx, -.038, 0, steel, {});
  }
  box(g, .070, .016, .034, .145, .082, 0, steelDk, { rz: .06, ink: true });
  box(g, .012, .040, .010, .118, .104, 0, steel, { rz: .18 });
  box(g, .012, .030, .010, .168, .098, 0, steel, { rz: -.12 });
  box(g, .030, .014, .014, .512, .078, 0, steelDk, { ink: true });
  box(g, .008, .042, .008, .512, .104, 0, steel, {});
  box(g, .010, .034, .010, .512, .098, .020, steelDk, { rx: -.18 });
  box(g, .010, .034, .010, .512, .098, -.020, steelDk, { rx: .18 });
  box(g, .045, .016, .018, .500, .018, 0, steelDk, { ink: true });
  box(g, .012, .030, .012, .478, -.012, 0, steel, {});
  for (const sx of [-.385, .225]) {
    tor(g, .020, .0055, sx, -.085, 0, steel, { rx: .25 });
    box(g, .018, .026, .014, sx, -.062, 0, steelDk, {});
  }
  const slingPts = [
    new THREE.Vector3(-.385, -.095, .012),
    new THREE.Vector3(-.24, -.225, .030),
    new THREE.Vector3(-.02, -.275, .036),
    new THREE.Vector3(.14, -.225, .030),
    new THREE.Vector3(.225, -.095, .012),
  ];
  const sling = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(slingPts), 32, .011, 7), slingMat);
  sling.castShadow = true; sling.receiveShadow = true;
  sling.scale.z = .55;
  g.add(sling);
  const slingPts2 = slingPts.map(p => new THREE.Vector3(p.x, p.y + .018, p.z - .020));
  const sling2 = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(slingPts2), 32, .009, 7), slingMat);
  sling2.castShadow = true;
  sling2.scale.z = .55;
  g.add(sling2);
  box(g, .055, .034, .020, -.385, -.105, .014, brass, { rz: .5, ink: true });
  box(g, .055, .034, .020, .225, -.105, .014, brass, { rz: -.5, ink: true });
  sph(g, .013, -.035, .038, .034, brass, {});
  sph(g, .013, .045, .038, .034, brass, {});
  g.userData = { muzzle: [.575, .048, 0], grip: [-.115, -.05, 0], fore: [.20, -.02, 0], butt: [-.54, -.03, 0] };
  return g;
}
const RIFLES = [makeRifle(scene, 0), makeRifle(scene, 1), makeRifle(scene, 2)];
RIFLES.forEach((r, i) => { r.position.set(i * 2.2, -50, 0); r.visible = true; });
function makePack(parent, o = {}) {
  const g = grp(parent, 0, -50, 0, 'parachutePack');
  const khaki = MAT(o.color ?? 0x7a6f4e, { roughness: .92 });
  const khakiDk = MAT(0x5d543c, { roughness: .95 });
  const khakiLt = MAT(0x8a7d58, { roughness: .9 });
  const web = MAT(0x5f563e, { roughness: .95 });
  const steel = MAT(0x9aa1ab, { roughness: .4, metalness: .65 });
  const charred = o.charred || 0;
  box(g, .44, .52, .17, 0, 0, 0, khaki, { ink: true });
  sph(g, .13, -.17, .20, 0, khaki, { sx: .85, sy: .8, sz: .66 });
  sph(g, .13, .17, .20, 0, khaki, { sx: .85, sy: .8, sz: .66 });
  sph(g, .13, -.17, -.20, 0, khaki, { sx: .85, sy: .8, sz: .66 });
  sph(g, .13, .17, -.20, 0, khaki, { sx: .85, sy: .8, sz: .66 });
  box(g, .46, .20, .185, 0, .175, .004, khakiLt, { rx: -.06, ink: true });
  box(g, .46, .035, .19, 0, .068, .006, khakiDk, { ink: true });
  box(g, .035, .52, .185, -.205, 0, .004, khakiDk, {});
  box(g, .035, .52, .185, .205, 0, .004, khakiDk, {});
  box(g, .30, .20, .030, 0, -.115, .092, khakiLt, { ink: true });
  box(g, .30, .028, .034, 0, -.028, .094, khakiDk, {});
  for (const sx of [-.145, .145]) {
    box(g, .055, .545, .022, sx, 0, .092, web, { ink: true });
    box(g, .055, .545, .022, sx, 0, -.092, web, {});
    box(g, .075, .060, .030, sx, -.055, .100, steel, { ink: true });
    box(g, .045, .032, .034, sx, -.055, .102, MAT(0x26222e, { roughness: .7 }), {});
    box(g, .012, .045, .036, sx, -.055, .104, steel, {});
  }
  box(g, .455, .050, .022, 0, .015, .092, web, { ink: true });
  box(g, .080, .062, .032, 0, .015, .100, steel, { ink: true });
  tor(g, .038, .008, .245, .12, .02, steel, { ry: .5, ink: true });
  tor(g, .038, .008, -.245, .12, .02, steel, { ry: -.5, ink: true });
  const cordPts = [
    new THREE.Vector3(.10, .26, .06),
    new THREE.Vector3(.20, .20, .10),
    new THREE.Vector3(.235, .10, .11),
    new THREE.Vector3(.21, .015, .105),
  ];
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 20, .007, 6), steel);
  cord.castShadow = true;
  g.add(cord);
  box(g, .028, .095, .022, .205, -.045, .105, MAT(0xb03a30, { roughness: .55 }), { rz: .18, ink: true });
  sph(g, .017, .195, .008, .105, steel, {});
  for (const sx of [-.14, .14]) {
    const strapPts = [
      new THREE.Vector3(sx, .24, -.10),
      new THREE.Vector3(sx * 1.25, .10, -.20),
      new THREE.Vector3(sx * 1.25, -.14, -.20),
      new THREE.Vector3(sx, -.25, -.10),
    ];
    const sh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strapPts), 24, .026, 8), web);
    sh.castShadow = true; sh.scale.z = .6;
    g.add(sh);
  }
  const labelTex = canvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e9e0c8'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5d543c'; ctx.lineWidth = 7; ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = '#3a3424';
    ctx.font = '900 40px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PARACHUTE', w / 2, 54);
    ctx.font = '700 25px Arial, sans-serif';
    ctx.fillText('R.A.F.  ·  FRONT', w / 2, 92);
    ctx.beginPath();
    ctx.moveTo(w / 2 - 26, 106); ctx.lineTo(w / 2 + 26, 106);
    ctx.lineTo(w / 2 + 12, 96); ctx.lineTo(w / 2 + 12, 116);
    ctx.closePath(); ctx.fill();
  });
  labelTex.wrapS = labelTex.wrapT = THREE.ClampToEdgeWrapping;
  pln(g, .26, .13, 0, -.115, .109,
    new THREE.MeshBasicMaterial({ map: labelTex }), { cast: false, recv: false });
  for (let i = 0; i < 7; i++)
    box(g, .018, .008, .006, -.18 + i * .06, .245, .098, khakiDk, {});
  for (let i = 0; i < 7; i++)
    box(g, .018, .008, .006, -.18 + i * .06, -.245, .088, khakiDk, {});
  if (charred > 0) {
    const r0 = rng(6041);
    const n = Math.round(4 + charred * 12);
    for (let i = 0; i < n; i++) {
      const bx = (r0() * 2 - 1) * .19, by = (r0() * 2 - 1) * .23;
      sph(g, .030 + r0() * .055 * charred, bx, by, .088,
        MAT(0x211a13, { roughness: 1 }), { sx: 1.3, sy: .85, sz: .28 });
    }
    box(g, .20, .10, .03, .10, -.20, .085, MAT(0x171310, { roughness: 1 }), { rz: .3 });
    for (let i = 0; i < 6; i++)
      cyl(g, .003, .0015, .07 + r0() * .06, 5, -.16 + r0() * .32, -.27, .06,
        MAT(0x33291a, { roughness: 1 }), { rz: (r0() - .5) * .9 });
  }
  g.userData = { handle: [.205, -.045, .105], top: [0, .28, 0] };
  return g;
}
const PACK = makePack(scene);
PACK.position.set(8, -50, 0);
const BURNT_PACK = makePack(scene, { charred: .9, color: 0x5d5340 });
BURNT_PACK.position.set(10, -50, 0);
function makeHelmetProp(parent, kind = 'stahlhelm') {
  const g = grp(parent, 0, -50, 0, kind + 'Prop');
  if (kind === 'stahlhelm') {
    const steel = MAT(0x3f453c, { roughness: .55, metalness: .35 });
    sph(g, .21, 0, .02, 0, steel, { sy: .82, ink: true, seg: 24 });
    cyl(g, .225, .265, .085, 24, 0, -.055, 0, steel, { ink: true });
    tor(g, .262, .012, 0, -.098, 0, MAT(0x2c312a, { roughness: .6 }), { rx: Math.PI / 2 });
    for (const sx of [-1, 1]) {
      sph(g, .020, sx * .185, .045, .055, MAT(0x2c312a, { roughness: .6 }), {});
      box(g, .012, .16, .030, sx * .20, -.16, 0, MAT(0x3a2e20, { roughness: .9 }), { rz: sx * .12 });
    }
    box(g, .055, .075, .012, -.205, -.01, .085, MAT(0xe6e0d0, { roughness: .8 }), { ry: -.7, rz: .08 });
    box(g, .055, .026, .014, -.205, .018, .086, MAT(0xb03a30, { roughness: .8 }), { ry: -.7, rz: .08 });
    box(g, .055, .026, .014, -.205, -.036, .086, MAT(0x2a2430, { roughness: .8 }), { ry: -.7, rz: .08 });
    box(g, .30, .018, .030, 0, -.245, 0, MAT(0x3a2e20, { roughness: .9 }), {});
    buckleProp(g, -.14, -.20, .03);
  } else {
    const leather = MAT(0x6b4426, { roughness: .82 });
    const leatherDk = MAT(0x52331c, { roughness: .88 });
    sph(g, .205, 0, .01, 0, leather, { sy: .88, ink: true, seg: 24 });
    for (const sx of [-1, 1]) {
      sph(g, .075, sx * .185, -.045, 0, leatherDk, { sy: 1.25, sz: .8, ink: true });
      sph(g, .042, sx * .205, -.045, 0, MAT(0x3a2716, { roughness: .9 }), { sy: 1.2, sz: .7 });
      box(g, .014, .13, .034, sx * .17, -.17, .02, leatherDk, { rz: sx * .15 });
    }
    tor(g, .20, .020, 0, .115, 0, leatherDk, { rx: Math.PI / 2, sx: 1, sy: 1 });
    for (const sx of [-1, 1]) {
      box(g, .115, .070, .035, sx * .075, .135, .155, MAT(0x4a3420, { roughness: .7 }), { ry: sx * -.18, ink: true });
      box(g, .090, .048, .040, sx * .075, .135, .160, MAT(0x9fc4d8, { roughness: .25, metalness: .2 }), { ry: sx * -.18 });
    }
    box(g, .045, .026, .035, 0, .135, .165, MAT(0x4a3420, { roughness: .7 }), {});
    box(g, .42, .038, .030, 0, .135, -.02, leatherDk, {});
    box(g, .26, .020, .030, 0, -.235, .03, leatherDk, {});
  }
  return g;
}
function buckleProp(parent, x, y, z) {
  const steel = MAT(0x9aa1ab, { roughness: .4, metalness: .65 });
  box(parent, .055, .045, .016, x, y, z, steel, { ink: true });
  box(parent, .034, .024, .020, x, y, z, MAT(0x26222e, { roughness: .7 }), {});
  box(parent, .010, .034, .022, x, y, z, steel, {});
}
const HELMET_PROPS = [makeHelmetProp(scene, 'stahlhelm'), makeHelmetProp(scene, 'flying')];
HELMET_PROPS.forEach((h, i) => { h.position.set(14 + i * 2, -50, 0); });
const POSES = {
  stand: {
    hip: [0, .56], lean: 0, tilt: 0, gaze: 0, expression: 'deadpan', mouth: 0,
    feet: [[-.14, .018], [.14, .018]], hands: [[-.29, .60], [.29, .60]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  walkA: {
    hip: [.02, .55], lean: .07, tilt: .03, gaze: .25, expression: 'deadpan', mouth: 0,
    feet: [[-.30, .02], [.24, .10]], hands: [[-.20, .66], [.34, .56]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  walkB: {
    hip: [-.01, .57], lean: .08, tilt: -.04, gaze: .15, expression: 'deadpan', mouth: .05,
    feet: [[.28, .03], [-.22, .13]], hands: [[.22, .62], [-.36, .56]],
    elbows: [-1, 1], knees: [1, -1],
  },
  runA: {
    hip: [.04, .58], lean: .18, tilt: .05, gaze: .35, expression: 'surprised', mouth: .35,
    feet: [[-.42, .06], [.30, .22]], hands: [[-.12, .82], [.38, .70]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  runB: {
    hip: [.03, .60], lean: .20, tilt: -.03, gaze: .3, expression: 'surprised', mouth: .42,
    feet: [[.38, .10], [-.34, .26]], hands: [[.16, .88], [-.30, .74]],
    elbows: [1, -1], knees: [1, -1],
  },
  sitGunner: {
    hip: [0, .36], lean: .10, tilt: .02, gaze: .45, expression: 'deadpan', mouth: .05,
    feet: [[-.30, .05], [.30, .05]], hands: [[-.38, .62], [.38, .62]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  reachGrab: {
    hip: [.02, .58], lean: .14, tilt: -.08, gaze: .6, expression: 'surprised', mouth: .3,
    feet: [[-.20, .018], [.22, .018]], hands: [[-.30, .55], [.44, 1.18]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  recoil: {
    hip: [-.03, .54], lean: -.20, tilt: .12, gaze: -.5, expression: 'surprised', mouth: .7,
    feet: [[-.24, .02], [.16, .09]], hands: [[-.42, .92], [.36, 1.02]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  trappedBack: {
    hip: [-.02, .52], lean: -.16, tilt: .06, gaze: .7, expression: 'sad', mouth: .25,
    feet: [[-.18, .018], [.20, .018]], hands: [[-.40, .66], [-.33, .46]],
    elbows: [-1, -1], knees: [-1, 1],
  },
  turnLook: {
    hip: [0, .56], lean: -.06, tilt: -.14, gaze: -1, expression: 'surprised', mouth: .25,
    feet: [[-.16, .018], [.10, .03]], hands: [[-.32, .62], [.24, .70]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  fallBack: {
    hip: [0, .58], lean: -.30, tilt: .22, gaze: -.4, expression: 'surprised', mouth: .8,
    feet: [[-.20, .16], [.24, .28]], hands: [[-.48, 1.05], [.30, 1.22]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  fallSpread: {
    hip: [0, .56], lean: .02, tilt: -.06, gaze: 0, expression: 'surprised', mouth: .6,
    feet: [[-.42, .10], [.42, .10]], hands: [[-.52, 1.18], [.52, 1.18]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  fallLimp: {
    hip: [.02, .54], lean: .16, tilt: .38, gaze: -.2, expression: 'drowsy', mouth: .15,
    feet: [[-.16, .02], [.20, .06]], hands: [[-.30, .34], [.34, .40]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  snowSit: {
    hip: [0, .30], lean: .12, tilt: .10, gaze: -.3, expression: 'sad', mouth: .1,
    feet: [[-.34, .04], [.30, .10]], hands: [[-.20, .48], [.18, .44]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  snowStand: {
    hip: [0, .52], lean: .14, tilt: .08, gaze: -.2, expression: 'sad', mouth: .12,
    feet: [[-.15, .018], [.15, .018]], hands: [[-.06, .78], [.08, .70]],
    elbows: [1, -1], knees: [-1, 1],
  },
  checkArm: {
    hip: [0, .56], lean: .08, tilt: .30, gaze: .5, expression: 'deadpan', mouth: .05,
    feet: [[-.14, .018], [.16, .018]], hands: [[.02, .84], [.30, .66]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  checkLeg: {
    hip: [.01, .50], lean: .28, tilt: .34, gaze: .3, expression: 'sad', mouth: .1,
    feet: [[-.16, .018], [.26, .018]], hands: [[-.28, .52], [.30, .34]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  handsUp: {
    hip: [0, .57], lean: -.04, tilt: -.05, gaze: .2, expression: 'surprised', mouth: .3,
    feet: [[-.17, .018], [.17, .018]], hands: [[-.36, 1.40], [.36, 1.40]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  surrender: {
    hip: [0, .50], lean: .06, tilt: .18, gaze: -.3, expression: 'sad', mouth: .12,
    feet: [[-.20, .018], [.20, .018]], hands: [[-.33, 1.34], [.33, 1.34]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  pointSky: {
    hip: [.01, .57], lean: -.08, tilt: -.18, gaze: .8, expression: 'surprised', mouth: .45,
    feet: [[-.15, .018], [.19, .018]], hands: [[-.30, .58], [.40, 1.42]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  headShake: {
    hip: [0, .56], lean: .03, tilt: -.16, gaze: -.6, expression: 'sad', mouth: .08,
    feet: [[-.14, .018], [.14, .018]], hands: [[-.34, .72], [.34, .72]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  searchBend: {
    hip: [.02, .46], lean: .34, tilt: .30, gaze: .4, expression: 'deadpan', mouth: .08,
    feet: [[-.22, .018], [.24, .018]], hands: [[-.10, .30], [.42, .36]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  pickUp: {
    hip: [.02, .42], lean: .38, tilt: .36, gaze: .3, expression: 'deadpan', mouth: .12,
    feet: [[-.24, .018], [.26, .018]], hands: [[.18, .16], [.34, .20]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  handshake: {
    hip: [.01, .56], lean: .08, tilt: .04, gaze: .6, expression: 'happy', mouth: .15,
    feet: [[-.14, .018], [.18, .018]], hands: [[-.29, .60], [.44, .80]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  holdPaper: {
    hip: [0, .56], lean: .06, tilt: .22, gaze: .1, expression: 'deadpan', mouth: .05,
    feet: [[-.14, .018], [.14, .018]], hands: [[-.17, .74], [.17, .74]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  presentCert: {
    hip: [0, .57], lean: -.02, tilt: -.04, gaze: .3, expression: 'happy', mouth: .2,
    feet: [[-.16, .018], [.16, .018]], hands: [[-.30, .86], [.30, .86]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  shrug: {
    hip: [0, .55], lean: .02, tilt: .10, gaze: -.2, expression: 'smug', mouth: .1,
    feet: [[-.15, .018], [.15, .018]], hands: [[-.42, .86], [.42, .86]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  aimRifle: {
    hip: [.02, .54], lean: .16, tilt: .06, gaze: .9, expression: 'angry', mouth: .2,
    feet: [[-.28, .018], [.30, .018]], hands: [[.18, .92], [.46, .96]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  lowerRifle: {
    hip: [0, .55], lean: .08, tilt: .14, gaze: .5, expression: 'deadpan', mouth: .05,
    feet: [[-.18, .018], [.20, .018]], hands: [[-.05, .62], [.38, .52]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  salute: {
    hip: [0, .57], lean: -.02, tilt: -.03, gaze: .2, expression: 'deadpan', mouth: 0,
    feet: [[-.13, .018], [.13, .018]], hands: [[-.29, .60], [.23, 1.43]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  writeDesk: {
    hip: [0, .38], lean: .18, tilt: .32, gaze: .2, expression: 'deadpan', mouth: .05,
    feet: [[-.26, .04], [.26, .04]], hands: [[-.16, .58], [.24, .56]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  stampPaper: {
    hip: [0, .38], lean: .14, tilt: .24, gaze: .3, expression: 'smug', mouth: .1,
    feet: [[-.26, .04], [.26, .04]], hands: [[-.20, .56], [.34, .92]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  celebrate: {
    hip: [0, .63], lean: -.06, tilt: -.08, gaze: .2, expression: 'happy', mouth: .5,
    feet: [[-.24, .14], [.26, .10]], hands: [[-.42, 1.36], [.44, 1.40]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  kneel: {
    hip: [0, .34], lean: .10, tilt: .16, gaze: .2, expression: 'sad', mouth: .08,
    feet: [[-.24, .03], [.20, .05]], hands: [[-.16, .52], [.20, .48]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  crouchCover: {
    hip: [.01, .38], lean: .30, tilt: .20, gaze: .7, expression: 'surprised', mouth: .3,
    feet: [[-.26, .018], [.28, .018]], hands: [[-.12, .98], [.30, .72]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  climbHatch: {
    hip: [.02, .50], lean: .22, tilt: -.10, gaze: .5, expression: 'surprised', mouth: .35,
    feet: [[-.20, .10], [.24, .30]], hands: [[-.34, 1.12], [.42, .92]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  braceWall: {
    hip: [-.02, .54], lean: -.12, tilt: .04, gaze: .6, expression: 'angry', mouth: .2,
    feet: [[-.30, .018], [.22, .018]], hands: [[-.44, .88], [-.40, .58]],
    elbows: [-1, -1], knees: [-1, 1],
  },
  sitChair: {
    hip: [0, .40], lean: .05, tilt: .03, gaze: .3, expression: 'deadpan', mouth: .05,
    feet: [[-.22, .03], [.24, .03]], hands: [[-.30, .56], [.32, .58]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  standAtEase: {
    hip: [0, .55], lean: .01, tilt: 0, gaze: .1, expression: 'deadpan', mouth: 0,
    feet: [[-.24, .018], [.24, .018]], hands: [[-.10, .52], [.10, .52]],
    elbows: [1, -1], knees: [-1, 1],
  },
  guardStand: {
    hip: [0, .56], lean: .03, tilt: -.02, gaze: .55, expression: 'angry', mouth: .08,
    feet: [[-.18, .018], [.18, .018]], hands: [[-.16, .70], [.30, .60]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  inspectPack: {
    hip: [.01, .44], lean: .32, tilt: .28, gaze: .35, expression: 'surprised', mouth: .3,
    feet: [[-.24, .018], [.26, .018]], hands: [[.05, .26], [.38, .42]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  liftPack: {
    hip: [0, .50], lean: .20, tilt: .14, gaze: .3, expression: 'angry', mouth: .25,
    feet: [[-.26, .018], [.28, .018]], hands: [[-.05, .48], [.36, .52]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  lieSnow: {
    hip: [0, .24], lean: .05, tilt: .30, gaze: -.4, expression: 'drowsy', mouth: .1,
    feet: [[-.36, .05], [.34, .03]], hands: [[-.44, .34], [.42, .30]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  sitUpSnow: {
    hip: [0, .34], lean: .16, tilt: .12, gaze: -.2, expression: 'surprised', mouth: .35,
    feet: [[-.32, .04], [.30, .06]], hands: [[-.38, .30], [.36, .32]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  thumbsUp: {
    hip: [0, .57], lean: -.03, tilt: -.05, gaze: .35, expression: 'happy', mouth: .3,
    feet: [[-.15, .018], [.16, .018]], hands: [[-.29, .60], [.38, 1.02]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  bowHead: {
    hip: [0, .54], lean: .14, tilt: .34, gaze: -.3, expression: 'sad', mouth: .06,
    feet: [[-.14, .018], [.14, .018]], hands: [[-.27, .56], [.27, .56]],
    elbows: [-1, 1], knees: [-1, 1],
  },
  wave: {
    hip: [0, .57], lean: -.04, tilt: -.10, gaze: .45, expression: 'happy', mouth: .35,
    feet: [[-.15, .018], [.16, .018]], hands: [[-.29, .60], [.42, 1.30]],
    elbows: [-1, 1], knees: [-1, 1],
  },
};
const POSE_NAMES = Object.keys(POSES);
function clonePose(p) {
  const out = {};
  for (const k of Object.keys(p)) {
    const v = p[k];
    out[k] = Array.isArray(v) ? v.map(e => Array.isArray(e) ? e.slice() : e) : v;
  }
  return out;
}
function poseAt(name) {
  const p = POSES[name];
  if (!p) throw new Error('unknown pose ' + name);
  return clonePose(p);
}
function blendValue(a, b, u) {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, u);
  if (Array.isArray(a) && Array.isArray(b))
    return a.map((e, i) => blendValue(e, b[i] ?? e, u));
  return u > .5 ? b : a;
}
function poseBlend(a, b, u) {
  const pa = typeof a === 'string' ? POSES[a] : a;
  const pb = typeof b === 'string' ? POSES[b] : b;
  const k = clamp(u), out = {};
  const keys = new Set([...Object.keys(pa), ...Object.keys(pb)]);
  for (const key of keys) {
    if (!(key in pa)) out[key] = clonePose({ v: pb[key] }).v;
    else if (!(key in pb)) out[key] = clonePose({ v: pa[key] }).v;
    else out[key] = blendValue(pa[key], pb[key], k);
  }
  out.expression = k > .5 ? pb.expression : pa.expression;
  return out;
}
function applyPose(actor, camera, basePose, at, extra = {}) {
  const base = typeof basePose === 'string' ? poseAt(basePose) : clonePose(basePose || POSES.stand);
  const merged = Object.assign({}, actor.state || {}, base, extra);
  if (at) merged.at = at;
  if (extra.at) merged.at = extra.at;
  if (!merged.at) merged.at = [0, -50, 0];
  return actor.pose(camera, merged);
}
function gaitPose(t, speed = 1, run = false, style = 'normal') {
  const march = style === 'march';
  const freq = (run ? 6.9 : march ? 7.4 : 6.3) * speed;
  const ph = t * freq;
  const stride = run ? .40 : march ? .23 : .275;
  const lift = run ? .235 : march ? .30 : .105;
  const armSwing = run ? .21 : march ? .17 : .13;
  const feet = [], hands = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const p = ph + i * Math.PI;
    const swing = Math.max(0, Math.cos(p));
    feet.push([
      stride * Math.sin(p) + s * .035,
      .018 + lift * Math.pow(swing, march ? .8 : 1.3),
    ]);
    hands.push([
      s * (run ? .255 : .285) - armSwing * Math.sin(p),
      (run ? .80 : march ? .63 : .615) + (run ? .075 : .035) * Math.cos(p),
    ]);
  }
  const bobAmp = run ? .030 : march ? .016 : .013;
  return {
    hip: [Math.sin(ph) * .012, (run ? .575 : .555) + bobAmp * Math.sin(ph * 2)],
    lean: run ? .19 : march ? .035 : .075,
    tilt: Math.sin(ph) * (run ? .045 : .035),
    gaze: run ? .35 : .2,
    expression: run ? 'surprised' : 'deadpan',
    mouth: run ? .38 : .04,
    feet, hands,
    elbows: [-1, 1],
    knees: [-1, 1],
  };
}
function fallPose(t, limp = 0, spin = 1) {
  const k = clamp(limp);
  const wind = { feet: [], hands: [] };
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const ha = t * 4.3 * spin + i * Math.PI + .6;
    wind.hands.push([s * .15 + Math.cos(ha) * .40, 1.0 + Math.sin(ha) * .38]);
    const fa = t * 3.5 * spin + i * Math.PI;
    wind.feet.push([s * .09 + Math.cos(fa) * .30, .27 + Math.sin(fa) * .22]);
  }
  const windPose = {
    hip: [Math.sin(t * 1.35) * .06, .56 + Math.sin(t * 2.15) * .045],
    lean: Math.sin(t * 1.7) * .27,
    tilt: Math.sin(t * 2.3 + 1.1) * .32,
    gaze: Math.sin(t * 2.9) * .7,
    expression: 'surprised', mouth: .85, blink: 0,
    feet: wind.feet, hands: wind.hands,
    elbows: [-1, 1], knees: [-1, 1],
  };
  const sway = Math.sin(t * .85), sway2 = Math.sin(t * .62 + 1.7);
  const limpPose = {
    hip: [sway2 * .035, .545 + Math.sin(t * 1.1) * .018],
    lean: .17 + sway * .055,
    tilt: .40 + sway2 * .07,
    gaze: -.3, expression: 'drowsy', mouth: .18, blink: .9,
    feet: [[-.15 + sway * .05, .03 + Math.max(0, sway2) * .05],
           [.19 + sway2 * .05, .05 + Math.max(0, -sway) * .05]],
    hands: [[-.31 + sway * .07, .36 + sway2 * .05],
            [.34 + sway2 * .07, .42 + sway * .05]],
    elbows: [-1, 1], knees: [-1, 1],
  };
  const out = poseBlend(windPose, limpPose, k);
  out.expression = k > .5 ? 'drowsy' : 'surprised';
  return out;
}
function idlePose(t, base = 'stand', seed = 0) {
  const p = typeof base === 'string' ? poseAt(base) : clonePose(base);
  p.hip = [p.hip[0] + Math.sin(t * .9 + seed * 1.7) * .008,
           p.hip[1] + breathe(t, seed)];
  p.lean += Math.sin(t * .7 + seed * 2.3) * .012;
  p.tilt += Math.sin(t * .55 + seed * 3.1) * .018;
  p.blink = blinkAt(t, seed);
  p.hands = p.hands.map((h, i) => [h[0], h[1] + Math.sin(t * 1.7 + seed * 2.1 + i * .4) * .008]);
  return p;
}
function shiverPose(t, base = 'snowStand', amp = 1) {
  const p = typeof base === 'string' ? poseAt(base) : clonePose(base);
  const j = Math.sin(t * 31) * .008 * amp, j2 = Math.cos(t * 27) * .007 * amp;
  p.hip = [p.hip[0] + j, p.hip[1] + Math.abs(j2) * .5];
  p.tilt += j * 1.6;
  p.hands = p.hands.map(h => [h[0] + j2, h[1] + j]);
  p.blink = Math.max(p.blink || 0, .25);
  return p;
}
function limpPose(t, speed = 1, hurtSide = 1) {
  const p = gaitPose(t, speed * .62, false);
  const ph = t * 6.3 * speed * .62;
  const drag = Math.max(0, Math.sin(ph + hurtSide * Math.PI));
  p.feet[hurtSide][1] = .018 + drag * .028;
  p.feet[hurtSide][0] -= drag * .07;
  p.hip[1] -= Math.max(0, Math.cos(ph)) * .028;
  p.lean += .07;
  p.tilt += (hurtSide === 1 ? .09 : -.09);
  p.expression = 'sad';
  p.mouth = .18;
  p.hands[hurtSide][1] -= .06;
  return p;
}
function sneakPose(t, speed = 1) {
  const p = gaitPose(t, speed * .55, false);
  p.hip[1] -= .085;
  p.lean += .17;
  p.tilt += .06;
  p.gaze = .75;
  p.expression = 'surprised';
  p.mouth = .12;
  p.feet = p.feet.map(ft => [ft[0] * .72, .018 + (ft[1] - .018) * .55]);
  p.hands = p.hands.map((h, i) => [h[0] + (i === 1 ? .10 : -.04), h[1] - .10]);
  return p;
}
function poseMirror(p) {
  const src = typeof p === 'string' ? poseAt(p) : clonePose(p);
  src.hip = [-src.hip[0], src.hip[1]];
  src.lean = -src.lean;
  src.tilt = -src.tilt;
  src.gaze = -src.gaze;
  src.feet = [src.feet[1], src.feet[0]].map(ft => [-ft[0], ft[1]]);
  src.hands = [src.hands[1], src.hands[0]].map(h => [-h[0], h[1]]);
  src.elbows = [-src.elbows[1], -src.elbows[0]];
  src.knees = [-src.knees[1], -src.knees[0]];
  return src;
}
function poseChain(t, keys) {
  if (t <= keys[0][0]) return poseAt(keys[0][1]);
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i][0]) {
      const u = seg(t, keys[i - 1][0], keys[i][0]);
      return poseBlend(keys[i - 1][1], keys[i][1], easeIO(u));
    }
  }
  return poseAt(keys[keys.length - 1][1]);
}
const CHAR_META = {
  nicholas: { role: 'RAF tail gunner', age: 21, scale: 1.0, seed: 11 },
  crewA: { role: 'Lancaster pilot', scale: 1.03, seed: 23 },
  crewB: { role: 'Lancaster navigator', scale: .98, seed: 37 },
  germanA: { role: 'German officer', scale: 1.07, seed: 41 },
  germanB: { role: 'German soldier, Stahlhelm', scale: 1.0, seed: 53 },
  germanC: { role: 'German soldier, side cap', scale: .94, seed: 67 },
};
ACTORS.nicholas = kit.actor(scene, {
  ink: INKC, face: '#f6e3c8', shirt: '#5c5138', accent: '#e8c33c',
  scale: 1.0, headShape: 'bean', hair: null, mustache: null,
  limbWidth: .023, feetStyle: 'shoes',
  behind: nicholasBehind, outfit: nicholasOutfit,
  head: nicholasHead, overlay: nicholasOverlay,
});
ACTORS.crewA = kit.actor(scene, {
  ink: INKC, face: '#f2d7b8', shirt: '#3f4630', accent: '#f2e7cf',
  scale: 1.03, headShape: 'wide', hair: null, mustache: 'short',
  limbWidth: .024, feetStyle: 'shoes',
  behind: crewABehind, outfit: crewAOutfit,
  head: crewAHead, overlay: crewAOverlay,
});
ACTORS.crewB = kit.actor(scene, {
  ink: INKC, face: '#f8e8d0', shirt: '#26355c', accent: '#c8a24a',
  scale: .98, headShape: 'oval', hair: 'wavy', mustache: null,
  limbWidth: .021, feetStyle: 'shoes',
  behind: crewBBehind, outfit: crewBOutfit,
  head: crewBHead, overlay: crewBOverlay,
});
ACTORS.germanA = kit.actor(scene, {
  ink: INKC, face: '#f0d3ae', shirt: '#4a4f42', accent: '#2e4438',
  scale: 1.07, headShape: 'squircle', hair: null, mustache: 'short',
  limbWidth: .025, feetStyle: 'shoes',
  behind: germanABehind, outfit: germanAOutfit,
  head: germanAHead, overlay: germanAOverlay,
});
ACTORS.germanB = kit.actor(scene, {
  ink: INKC, face: '#f6dec0', shirt: '#3d4238', accent: '#22261f',
  scale: 1.0, headShape: 'tapered', hair: null, mustache: null,
  limbWidth: .023, feetStyle: 'shoes',
  behind: germanBBehind, outfit: germanBOutfit,
  head: germanBHead, overlay: germanBOverlay,
});
ACTORS.germanC = kit.actor(scene, {
  ink: INKC, face: '#eed2b0', shirt: '#565b4a', accent: '#7a4a42',
  scale: .94, headShape: 'wide', hair: null, mustache: null,
  limbWidth: .022, feetStyle: 'shoes',
  behind: germanCBehind, outfit: germanCOutfit,
  head: germanCHead, overlay: germanCOverlay,
});
ACTORS.nicholas.state = { burn: 0, helmet: true, mask: true, pack: false, flutter: 0 };
ACTORS.crewA.state = { flutter: 0 };
ACTORS.crewB.state = {};
ACTORS.germanA.state = {};
ACTORS.germanB.state = {};
ACTORS.germanC.state = {};
const CHAR_ORDER = ['nicholas', 'crewA', 'crewB', 'germanA', 'germanB', 'germanC'];
CHAR_ORDER.forEach((name, i) => {
  const actor = ACTORS[name];
  actor.name = name;
  actor.meta = CHAR_META[name];
  applyPose(actor, camera, 'stand', [i * 3, -50, 0], { shadow: false });
  actor.mesh.visible = true;
  if (actor.shadow) actor.shadow.visible = false;
});
function hideActorMesh(actor) {
  if (actor.mesh) actor.mesh.visible = false;
  if (actor.shadow) actor.shadow.visible = false;
}
function showActor(actor) {
  if (actor.mesh) actor.mesh.visible = true;
}
function hideAllActors() { CHAR_ORDER.forEach(n => hideActorMesh(ACTORS[n])); }
function setNicholasBurn(burn, helmet, mask) {
  ACTORS.nicholas.state.burn = clamp(burn);
  if (helmet !== undefined) ACTORS.nicholas.state.helmet = helmet;
  if (mask !== undefined) ACTORS.nicholas.state.mask = mask;
}
function placeActor(actor, at, pose, t, extra = {}) {
  let p = typeof pose === 'string' ? poseAt(pose) : clonePose(pose);
  if (extra.idle) p = idlePose(t, p, actor.meta ? actor.meta.seed : 0);
  if (extra.shiver) p = shiverPose(t, p, extra.shiver);
  if (extra.blink !== false && t !== undefined && extra.idle !== true)
    p.blink = Math.max(p.blink || 0, blinkAt(t, actor.meta ? actor.meta.seed : 0));
  const rest = Object.assign({}, extra);
  delete rest.idle; delete rest.shiver; delete rest.blink;
  showActor(actor);
  return applyPose(actor, camera, p, at, rest);
}
// 65-props: hero insert props, in-world labels, altimeter HUD-in-world.
const propR = rng(19440325);
const propTmpC = new THREE.Color();
const propTmpC2 = new THREE.Color();
const propBlack = new THREE.Color(0x0d0c0b);
function propMat(color, rough = 0.8, metal = 0.06, extra = {}) {
  return MAT(color, Object.assign({ roughness: rough, metalness: metal }, extra));
}
function propBasic(color, opacity = 1, extra = {}) {
  return BASIC(color, Object.assign({ transparent: opacity < 1, opacity }, extra));
}
function propTube(parent, pts, radius, mat, segN = 48) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segN, radius, 8, false), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function propLine(parent, pts, color, opacity = 0.9) {
  const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  line.renderOrder = 14;
  parent.add(line);
  return line;
}
function propArc(parent, r, tube, arc, x, y, z, mat, o = {}) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 40, arc), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) mesh.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  mesh.castShadow = o.cast === true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function propDisc(parent, r, x, y, z, mat, o = {}) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, o.seg || 40), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  if (o.sx !== undefined || o.sy !== undefined || o.sz !== undefined) mesh.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  mesh.castShadow = false;
  mesh.receiveShadow = o.recv !== false;
  if (o.renderOrder !== undefined) mesh.renderOrder = o.renderOrder;
  parent.add(mesh);
  return mesh;
}
function propFadeSet(root) {
  const pairs = [];
  root.traverse((node) => {
    if (node.isMesh && node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((m) => { m.transparent = true; pairs.push([m, m.opacity === undefined ? 1 : m.opacity]); });
    }
  });
  return pairs;
}
function propApplyFade(pairs, alpha) {
  for (let i = 0; i < pairs.length; i++) pairs[i][0].opacity = pairs[i][1] * alpha;
}
function propScrew(parent, x, y, z, r, mat, slotMat, rz = 0) {
  const g = grp(parent, x, y, z);
  cyl(g, r, r, r * 0.55, 14, 0, 0, 0, mat, { rx: Math.PI / 2, cast: false });
  box(g, r * 1.55, r * 0.34, r * 0.3, 0, 0, r * 0.3, slotMat, { rz, cast: false });
  tor(g, r * 0.92, r * 0.16, 0, 0, r * 0.18, mat, { cast: false });
  return g;
}
function propBolt(parent, x, y, z, r, mat) {
  const g = grp(parent, x, y, z);
  cyl(g, r, r, r * 0.8, 6, 0, 0, 0, mat, { rx: Math.PI / 2, cast: false });
  cyl(g, r * 1.35, r * 1.35, r * 0.28, 18, 0, 0, -r * 0.42, mat, { rx: Math.PI / 2, cast: false });
  sph(g, r * 0.42, 0, 0, r * 0.46, mat, { cast: false, seg: 10 });
  return g;
}
function propBuckle(parent, x, y, z, w, h, mat, rz = 0) {
  const g = grp(parent, x, y, z);
  g.rotation.z = rz;
  box(g, w, h * 0.16, 0.035, 0, h * 0.42, 0, mat, { cast: false });
  box(g, w, h * 0.16, 0.035, 0, -h * 0.42, 0, mat, { cast: false });
  box(g, w * 0.14, h, 0.035, -w * 0.43, 0, 0, mat, { cast: false });
  box(g, w * 0.14, h, 0.035, w * 0.43, 0, 0, mat, { cast: false });
  box(g, w * 0.1, h * 0.92, 0.03, 0, 0, 0.012, mat, { cast: false });
  box(g, w * 0.38, h * 0.09, 0.026, w * 0.18, 0, 0.03, mat, { rz: -0.1, cast: false });
  return g;
}
function propStitchRow(parent, x0, y0, x1, y1, z, count, mat, len = 0.055) {
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const stitches = [];
  for (let i = 0; i < count; i++) {
    const u = count === 1 ? 0.5 : i / (count - 1);
    stitches.push(box(parent, len, 0.016, 0.014, lerp(x0, x1, u), lerp(y0, y1, u), z, mat, { rz: ang, cast: false }));
  }
  return stitches;
}
function propRivetRing(parent, r, z, count, rivetR, mat, phase = 0) {
  const rivets = [];
  for (let i = 0; i < count; i++) {
    const a = phase + i / count * TAU;
    rivets.push(sph(parent, rivetR, Math.cos(a) * r, Math.sin(a) * r, z, mat, { cast: false, seg: 10, sz: 0.62 }));
  }
  return rivets;
}
function propKnurlRing(parent, r, z, count, w, h, d, mat) {
  const teeth = [];
  for (let i = 0; i < count; i++) {
    const a = i / count * TAU;
    teeth.push(box(parent, w, h, d, Math.cos(a) * r, Math.sin(a) * r, z, mat, { rz: a + Math.PI / 2, cast: false }));
  }
  return teeth;
}
const propBrass = propMat(0xb08a3e, 0.38, 0.72);
const propBrassDark = propMat(0x7d5f28, 0.46, 0.68);
const propBrassBright = propMat(0xd9b25e, 0.3, 0.8);
const propSteel = propMat(0x8a939e, 0.42, 0.72);
const propSteelDark = propMat(0x3c434e, 0.52, 0.62);
const propIron = propMat(0x2b2f36, 0.6, 0.55);
const propRubber = propMat(0x23262b, 0.92, 0.02);
const propRubberSoft = propMat(0x33373d, 0.96, 0.01);
const propKhaki = propMat(0x8a7d55, 0.94, 0.01);
const propKhakiDark = propMat(0x6d6244, 0.96, 0.01);
const propWebbing = propMat(0x5c553c, 0.97, 0.01);
const propWebbingDark = propMat(0x45402e, 0.97, 0.01);
const propThread = propBasic(0xd8c9a0);
const propCream = propMat(0xf2e7cf, 0.9, 0.01);
const propPaperEdge = propMat(0xd9cba6, 0.92, 0.01);
const propInkMat = propBasic(0x181527);
const propRedPaint = propMat(0xb03a30, 0.62, 0.08);
const propYellowPaint = propMat(0xe3b93c, 0.66, 0.06);
const propGlassMat = propMat(0xcfe4ff, 0.12, 0.1, { transparent: true, opacity: 0.22, depthWrite: false });
const propGlassWarm = propMat(0xffe2b0, 0.14, 0.1, { transparent: true, opacity: 0.2, depthWrite: false });
const propSnowShadowMat = propMat(0xa9c2e2, 0.98, 0.0, { transparent: true, opacity: 0.82 });
const propSnowDeepMat = propMat(0x8fb0d8, 0.98, 0.0, { transparent: true, opacity: 0.88 });
const propSnowLitMat = propMat(0xf4f9ff, 0.96, 0.0, { transparent: true, opacity: 0.95 });
const propGlowGold = propBasic(0xffd98a, 0.85, { map: softDotTex(), depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const propGlowHeat = propBasic(0xff7a26, 0.0, { map: softDotTex(), depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const propGlowCool = propBasic(0xcfe4ff, 0.5, { map: softDotTex(), depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
function propDialTexture() {
  return canvasTex(640, 640, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#10131d';
    ctx.fillRect(0, 0, w, h);
    const face = ctx.createRadialGradient(cx - 70, cy - 90, 40, cx, cy, 310);
    face.addColorStop(0, '#f7efda');
    face.addColorStop(0.72, '#eadfc4');
    face.addColorStop(1, '#cbbd97');
    ctx.fillStyle = face;
    ctx.beginPath(); ctx.arc(cx, cy, 302, 0, TAU); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#2a2c33';
    ctx.beginPath(); ctx.arc(cx, cy, 296, 0, TAU); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a7a52';
    ctx.beginPath(); ctx.arc(cx, cy, 278, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 196, 0, TAU); ctx.stroke();
    for (let i = 0; i < 100; i++) {
      const a = i / 100 * TAU - Math.PI / 2;
      const major = i % 10 === 0;
      const mid = i % 5 === 0;
      const r0 = major ? 232 : mid ? 246 : 258;
      ctx.lineWidth = major ? 9 : mid ? 5 : 3;
      ctx.strokeStyle = major ? '#181527' : '#4a4232';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * 276, cy + Math.sin(a) * 276);
      ctx.stroke();
    }
    ctx.fillStyle = '#181527';
    ctx.font = '900 62px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let n = 0; n < 10; n++) {
      const a = n / 10 * TAU - Math.PI / 2;
      ctx.fillText(String(n), cx + Math.cos(a) * 205, cy + Math.sin(a) * 205 + 3);
    }
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillStyle = '#5a4d33';
    ctx.fillText('ALTIMETER', cx, cy - 104);
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('1000 TALAMPAKAN', cx, cy - 68);
    ctx.fillStyle = '#b03a30';
    ctx.beginPath(); ctx.arc(cx, cy - 150, 13, 0, TAU); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#181527'; ctx.stroke();
    ctx.fillStyle = '#20242e';
    ctx.beginPath(); ctx.roundRect(cx - 104, cy + 92, 208, 58, 10); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#8a7a52'; ctx.stroke();
    ctx.fillStyle = '#f4c95d';
    ctx.font = '900 25px Arial, sans-serif';
    ctx.fillText('TALAMPAKAN', cx, cy + 122);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU;
      ctx.fillStyle = i % 6 === 0 ? '#8a7a52' : '#b8a67c';
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 288, cy + Math.sin(a) * 288, i % 6 === 0 ? 5 : 3, 0, TAU); ctx.fill();
    }
    const r = rng(4101);
    for (let i = 0; i < 130; i++) {
      ctx.fillStyle = `rgba(90,74,44,${0.04 + r() * 0.1})`;
      ctx.beginPath(); ctx.arc(r() * w, r() * h, 1 + r() * 3.2, 0, TAU); ctx.fill();
    }
  });
}
function propCertTexture() {
  return canvasTex(1024, 720, (ctx, w, h) => {
    const paper = ctx.createLinearGradient(0, 0, w, h);
    paper.addColorStop(0, '#fbf4df');
    paper.addColorStop(0.55, '#f3e8cc');
    paper.addColorStop(1, '#e6d5ae');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);
    const r = rng(7602);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = `rgba(146,118,70,${0.025 + r() * 0.07})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2);
    }
    ctx.strokeStyle = '#7d5f28'; ctx.lineWidth = 10;
    ctx.strokeRect(26, 26, w - 52, h - 52);
    ctx.strokeStyle = '#b08a3e'; ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, w - 96, h - 96);
    ctx.strokeStyle = '#2e4a73'; ctx.lineWidth = 2;
    ctx.strokeRect(62, 62, w - 124, h - 124);
    for (const [px, py] of [[26, 26], [w - 26, 26], [26, h - 26], [w - 26, h - 26]]) {
      ctx.fillStyle = '#b08a3e';
      ctx.beginPath(); ctx.arc(px, py, 17, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f6efdc';
      ctx.beginPath(); ctx.arc(px, py, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7d5f28';
      ctx.beginPath(); ctx.arc(px, py, 3.5, 0, TAU); ctx.fill();
    }
    const ex = w / 2, ey = 150;
    ctx.strokeStyle = '#7d5f28'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(ex, ey, 74, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ex, ey, 62, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#2e4a73';
    ctx.beginPath(); ctx.arc(ex, ey, 56, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f4c95d';
    ctx.beginPath();
    ctx.moveTo(ex, ey - 38); ctx.lineTo(ex + 13, ey - 8); ctx.lineTo(ex + 44, ey - 6);
    ctx.lineTo(ex + 19, ey + 12); ctx.lineTo(ex + 28, ey + 42); ctx.lineTo(ex, ey + 24);
    ctx.lineTo(ex - 28, ey + 42); ctx.lineTo(ex - 19, ey + 12); ctx.lineTo(ex - 44, ey - 6);
    ctx.lineTo(ex - 13, ey - 8); ctx.closePath(); ctx.fill();
    for (let s = -1; s <= 1; s += 2) {
      ctx.strokeStyle = '#f4c95d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let f = 0; f < 4; f++) {
        ctx.beginPath();
        ctx.moveTo(ex + s * 18, ey - 18 + f * 13);
        ctx.quadraticCurveTo(ex + s * (44 + f * 4), ey - 34 + f * 15, ex + s * (58 - f * 3), ey - 8 + f * 17);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#f6efdc';
    ctx.beginPath(); ctx.arc(ex, ey - 30, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#181527';
    ctx.beginPath(); ctx.arc(ex + 3, ey - 32, 2.4, 0, TAU); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2a2c33';
    ctx.font = '900 54px Georgia, serif';
    ctx.fillText('SERTIPIKO', ex, 282);
    ctx.font = '700 27px Georgia, serif';
    ctx.fillStyle = '#5a4d33';
    ctx.fillText('NG PAGKILALA SA KATAPANGAN', ex, 326);
    ctx.strokeStyle = '#b08a3e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(250, 356); ctx.lineTo(430, 356); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(594, 356); ctx.lineTo(774, 356); ctx.stroke();
    ctx.fillStyle = '#b03a30';
    ctx.beginPath(); ctx.arc(ex, 356, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#33302a';
    ctx.font = 'italic 700 44px Georgia, serif';
    ctx.fillText('Nicholas Alkemade', ex, 408);
    ctx.font = '400 25px Georgia, serif';
    ctx.fillStyle = '#4a4232';
    ctx.fillText('Bumagsak mula sa labingwalong libong talampakan', ex, 458);
    ctx.fillText('nang walang parachute, at nabuhay.', ex, 492);
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillStyle = '#2e4a73';
    ctx.fillText('MARSO 1944  •  GERMANY', ex, 540);
    ctx.strokeStyle = '#3a3630'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(668, 626);
    ctx.bezierCurveTo(700, 586, 724, 640, 752, 604);
    ctx.bezierCurveTo(776, 574, 792, 630, 824, 600);
    ctx.bezierCurveTo(850, 578, 866, 618, 902, 596);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(664, 640); ctx.quadraticCurveTo(790, 656, 908, 632); ctx.stroke();
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillStyle = '#5a4d33';
    ctx.fillText('LAGDA', 786, 668);
    ctx.save();
    ctx.translate(178, 596); ctx.rotate(-0.16);
    ctx.strokeStyle = 'rgba(176,58,48,0.82)'; ctx.lineWidth = 5;
    ctx.strokeRect(-118, -42, 236, 84);
    ctx.fillStyle = 'rgba(176,58,48,0.82)';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.fillText('PINATUNAYAN', 0, 2);
    ctx.restore();
    const sx = 880, sy = 150;
    ctx.fillStyle = '#b03a30';
    ctx.beginPath(); ctx.arc(sx, sy, 52, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#7d241c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(sx, sy, 44, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#f6efdc';
    ctx.font = '900 30px Georgia, serif';
    ctx.fillText('1944', sx, sy + 2);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * TAU;
      ctx.fillStyle = '#8f2f26';
      ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 52, sy + Math.sin(a) * 52, 5, 0, TAU); ctx.fill();
    }
  });
}
function propStencilTexture(text, sub) {
  return canvasTex(640, 300, (ctx, w, h) => {
    ctx.fillStyle = '#776b4b';
    ctx.fillRect(0, 0, w, h);
    const r = rng(2903);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(${40 + r() * 50},${36 + r() * 42},${20 + r() * 28},${0.08 + r() * 0.16})`;
      ctx.fillRect(r() * w, r() * h, 2 + r() * 5, 1 + r() * 2);
    }
    ctx.strokeStyle = 'rgba(28,26,20,0.72)'; ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, w - 44, h - 44);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#211f18';
    ctx.font = '900 82px Arial, sans-serif';
    ctx.fillText(text, w / 2, h / 2 - 34);
    ctx.font = '900 38px Arial, sans-serif';
    ctx.fillText(sub, w / 2, h / 2 + 58);
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = 'rgba(119,107,75,0.55)';
      ctx.fillRect(r() * w, 86 + r() * 112, 3 + r() * 16, 2 + r() * 5);
    }
  });
}
function propStripeTexture() {
  const tex = canvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#e3b93c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#181527';
    for (let x = -h; x < w + h; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, h); ctx.lineTo(x + 32, h); ctx.lineTo(x + 32 + h, 0); ctx.lineTo(x + h, 0);
      ctx.closePath(); ctx.fill();
    }
    const r = rng(551);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(30,26,20,${0.06 + r() * 0.18})`;
      ctx.fillRect(r() * w, r() * h, 2 + r() * 7, 1 + r() * 3);
    }
  }, 6, 1);
  return tex;
}
const propDialTex = propDialTexture();
const propCertTex = propCertTexture();
const propPackStencilTex = propStencilTexture('PARACHUTE', 'RAF  •  1944');
const propMaskStencilTex = propStencilTexture('OXYGEN', 'TYPE  •  RAF');
const propStripeTex = propStripeTexture();
const propStripeMat = propMat(0xffffff, 0.7, 0.05, { map: propStripeTex });
const propAltimeter = grp(scene, -2.2, 6.2, 1.2, 'propAltimeter');
const propAltCase = grp(propAltimeter, 0, 0, 0, 'propAltCase');
cyl(propAltCase, 0.86, 0.9, 0.3, 44, 0, 0, -0.1, propBrassDark, { rx: Math.PI / 2, ink: true });
cyl(propAltCase, 0.8, 0.84, 0.16, 44, 0, 0, 0.02, propBrass, { rx: Math.PI / 2 });
tor(propAltCase, 0.82, 0.075, 0, 0, 0.1, propBrassBright, { ink: true });
tor(propAltCase, 0.74, 0.032, 0, 0, 0.16, propBrassDark, { cast: false });
tor(propAltCase, 0.88, 0.045, 0, 0, -0.16, propBrassDark, { cast: false });
propDisc(propAltCase, 0.735, 0, 0, 0.115, propMat(0xffffff, 0.55, 0.02, { map: propDialTex }), { seg: 48 });
propRivetRing(propAltCase, 0.82, 0.17, 16, 0.028, propBrassBright, 0.12);
propKnurlRing(propAltCase, 0.905, -0.08, 36, 0.045, 0.11, 0.2, propBrassDark);
for (let i = 0; i < 6; i++) {
  const a = i / 6 * TAU + 0.26;
  propScrew(propAltCase, Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.185, 0.045, propSteel, propIron, a * 1.7);
}
const propAltCrown = grp(propAltCase, 0, 0.98, -0.04, 'propAltCrown');
cyl(propAltCrown, 0.09, 0.11, 0.18, 16, 0, -0.06, 0, propBrassDark, {});
cyl(propAltCrown, 0.17, 0.17, 0.13, 22, 0, 0.08, 0, propBrass, { ink: true });
propKnurlRing(propAltCrown, 0.175, 0, 14, 0.035, 0.07, 0.12, propBrassDark);
sph(propAltCrown, 0.055, 0, 0.18, 0, propBrassBright, { seg: 12 });
const propAltKnobL = grp(propAltCase, -0.94, -0.34, -0.04, 'propAltKnobL');
cyl(propAltKnobL, 0.07, 0.09, 0.16, 14, 0.05, 0, 0, propBrassDark, { rz: Math.PI / 2 });
cyl(propAltKnobL, 0.14, 0.14, 0.12, 20, -0.08, 0, 0, propBrass, { rz: Math.PI / 2, ink: true });
sph(propAltKnobL, 0.045, -0.16, 0, 0, propBrassBright, { seg: 10 });
const propAltKnobR = grp(propAltCase, 0.94, -0.34, -0.04, 'propAltKnobR');
cyl(propAltKnobR, 0.07, 0.09, 0.16, 14, -0.05, 0, 0, propBrassDark, { rz: Math.PI / 2 });
cyl(propAltKnobR, 0.14, 0.14, 0.12, 20, 0.08, 0, 0, propBrass, { rz: Math.PI / 2, ink: true });
sph(propAltKnobR, 0.045, 0.16, 0, 0, propBrassBright, { seg: 10 });
const propAltPort = grp(propAltCase, 0.62, -0.78, -0.12, 'propAltPort');
cyl(propAltPort, 0.09, 0.12, 0.24, 14, 0, 0, 0, propSteelDark, { rz: 0.7 });
cyl(propAltPort, 0.13, 0.13, 0.09, 6, 0.09, -0.1, 0, propSteel, { rz: 0.7 });
tor(propAltPort, 0.1, 0.025, 0.14, -0.16, 0, propRubber, { rx: 0.5, cast: false });
const propAltChain = grp(propAltimeter, 0.35, 1.02, -0.15, 'propAltChain');
const propAltChainLinks = [];
for (let i = 0; i < 11; i++) {
  const link = tor(propAltChain, 0.085, 0.022, i * 0.13, Math.sin(i * 0.55) * 0.05 + i * 0.035, -i * 0.012, propBrassDark, { cast: false });
  link.rotation.y = i % 2 ? Math.PI / 2 : 0.18;
  link.rotation.z = 0.32 + i * 0.03;
  propAltChainLinks.push(link);
}
const propAltNeedleLong = grp(propAltCase, 0, 0, 0.19, 'propAltNeedleLong');
box(propAltNeedleLong, 0.045, 0.58, 0.025, 0, 0.27, 0, propInkMat, { cast: false });
cone(propAltNeedleLong, 0.055, 0.17, 4, 0, 0.62, 0, propRedPaint, { cast: false, rz: 0 });
box(propAltNeedleLong, 0.07, 0.2, 0.025, 0, -0.14, 0, propInkMat, { cast: false });
sph(propAltNeedleLong, 0.055, 0, -0.27, 0, propBrassDark, { cast: false, seg: 12 });
const propAltNeedleShort = grp(propAltCase, 0, 0, 0.175, 'propAltNeedleShort');
box(propAltNeedleShort, 0.075, 0.36, 0.022, 0, 0.15, 0, propMat(0x2e4a73, 0.5, 0.3), { cast: false });
cone(propAltNeedleShort, 0.075, 0.15, 4, 0, 0.39, 0, propMat(0x2e4a73, 0.5, 0.3), { cast: false });
box(propAltNeedleShort, 0.09, 0.13, 0.022, 0, -0.09, 0, propMat(0x2e4a73, 0.5, 0.3), { cast: false });
const propAltNeedleThin = grp(propAltCase, 0, 0, 0.205, 'propAltNeedleThin');
box(propAltNeedleThin, 0.018, 0.66, 0.014, 0, 0.25, 0, propRedPaint, { cast: false });
sph(propAltNeedleThin, 0.032, 0, -0.13, 0, propRedPaint, { cast: false, seg: 10 });
cyl(propAltCase, 0.085, 0.085, 0.07, 20, 0, 0, 0.21, propBrassBright, { rx: Math.PI / 2, cast: false });
sph(propAltCase, 0.04, 0, 0, 0.26, propIron, { cast: false, seg: 12 });
propDisc(propAltCase, 0.735, 0, 0, 0.24, propGlassMat, { seg: 48, renderOrder: 16 });
const propAltGlassShine = sprite(propAltCase, softDotTex(), -0.3, 0.34, 0.27, 0.85, 0.34, { opacity: 0.32, color: 0xeaf4ff, blending: THREE.AdditiveBlending, renderOrder: 17 });
propAltGlassShine.rotation.z = -0.62;
const propAltGlassShine2 = sprite(propAltCase, softDotTex(), 0.38, -0.42, 0.27, 0.5, 0.2, { opacity: 0.18, color: 0xeaf4ff, blending: THREE.AdditiveBlending, renderOrder: 17 });
propAltGlassShine2.rotation.z = -0.62;
const propAltWindowFrame = grp(propAltimeter, 0, -1.18, 0.22, 'propAltWindowFrame');
box(propAltWindowFrame, 1.72, 0.46, 0.09, 0, 0, -0.05, propBrassDark, { ink: true });
box(propAltWindowFrame, 1.6, 0.35, 0.05, 0, 0, 0.01, propIron, { cast: false });
propScrew(propAltWindowFrame, -0.78, 0.16, 0.05, 0.035, propBrassBright, propIron, 0.4);
propScrew(propAltWindowFrame, 0.78, 0.16, 0.05, 0.035, propBrassBright, propIron, 1.2);
propScrew(propAltWindowFrame, -0.78, -0.16, 0.05, 0.035, propBrassBright, propIron, 2.1);
propScrew(propAltWindowFrame, 0.78, -0.16, 0.05, 0.035, propBrassBright, propIron, 2.9);
const propAltDigitsA = label(propAltWindowFrame, '18,000 TALAMPAKAN', 0, 0, 0.09, 0.52, { fg: '#ffd98a', bg: 'rgba(16,19,29,0.92)', border: '#b08a3e' });
const propAltDigitsB = label(propAltWindowFrame, '3 MILYA', 0, 0, 0.09, 0.62, { fg: '#ffd98a', bg: 'rgba(16,19,29,0.92)', border: '#b08a3e' });
const propAltStrutL = propTube(propAltimeter, [[-0.55, -0.72, 0.05], [-0.62, -0.98, 0.14], [-0.6, -1.16, 0.2]], 0.035, propBrassDark, 16);
const propAltStrutR = propTube(propAltimeter, [[0.55, -0.72, 0.05], [0.62, -0.98, 0.14], [0.6, -1.16, 0.2]], 0.035, propBrassDark, 16);
const propAltHalo = sprite(propAltimeter, softDotTex(), 0, 0, -0.45, 3.1, 3.1, { opacity: 0.2, color: 0x9dbcf2, blending: THREE.AdditiveBlending, renderOrder: 8 });
const propAltWindStreaks = [];
for (let i = 0; i < 9; i++) {
  const streak = box(propAltimeter, 0.022, 0.5 + (i % 3) * 0.22, 0.012, -1.25 + i * 0.31, 1.15 + (i % 4) * 0.28, -0.35, propBasic(0xcfe4ff, 0.4), { cast: false, recv: false });
  streak.renderOrder = 9;
  propAltWindStreaks.push(streak);
}
function propAltitudeAt(t) {
  if (t < 20) return lerp(18350, 16600, easeIO(seg(t, 5.4, 8.6)));
  return lerp(15840, 13900, easeIO(seg(t, 36.6, 39.4)));
}
onFrame((t) => {
  const first = t >= 5.4 && t < 8.6;
  const second = t >= 36.6 && t < 39.4;
  propAltimeter.visible = false; // removed: floating insert, out of place in sky
  if (!propAltimeter.visible) return;
  const pop = backOut(seg(t, first ? 5.4 : 36.6, (first ? 5.4 : 36.6) + 0.42));
  const exit = 1 - 0.35 * win(t, (first ? 8.6 : 39.4) - 0.32, first ? 8.6 : 39.4);
  const baseScale = (first ? 1 : 0.68) * Math.max(0.001, pop) * exit;
  propAltimeter.scale.setScalar(baseScale);
  propAltimeter.position.set(-2.2 + osc(t, 1.35, 0.4) * 0.07, 6.2 + osc(t, 1.9) * 0.11, 1.2);
  propAltimeter.rotation.set(osc(t, 1.1, 1.2) * 0.05, osc(t, 0.9) * 0.09, osc(t, 1.45, 2.0) * 0.045);
  const alt = propAltitudeAt(t);
  const wobble = osc(t, 17.0) * 0.012 + osc(t, 29.0, 1.7) * 0.007;
  propAltNeedleLong.rotation.z = -((alt % 1000) / 1000) * TAU + wobble;
  propAltNeedleShort.rotation.z = -((alt % 10000) / 10000) * TAU + wobble * 0.4;
  propAltNeedleThin.rotation.z = -((alt % 100) / 100) * TAU + wobble * 2.2;
  propAltDigitsA.visible = first;
  propAltDigitsB.visible = second;
  propAltCrown.rotation.y = osc(t, 2.2) * 0.22;
  propAltKnobL.rotation.x = t * 0.7 % TAU;
  propAltKnobR.rotation.x = -(t * 0.55 % TAU);
  propAltGlassShine.material.opacity = 0.22 + 0.16 * (0.5 + 0.5 * osc(t, 2.6, 0.8));
  propAltGlassShine.position.x = -0.3 + osc(t, 1.3) * 0.09;
  propAltHalo.material.opacity = 0.14 + 0.08 * (0.5 + 0.5 * osc(t, 2.1, 1.0));
  for (let i = 0; i < propAltChainLinks.length; i++) {
    propAltChainLinks[i].position.y = Math.sin(i * 0.55 + t * 2.4) * 0.05 + i * 0.035;
    propAltChainLinks[i].rotation.x = osc(t, 2.8, i * 0.7) * 0.24;
  }
  for (let i = 0; i < propAltWindStreaks.length; i++) {
    const phase = (t * 1.7 + i * 0.37) % 1;
    propAltWindStreaks[i].position.y = 1.65 - phase * 3.1;
    propAltWindStreaks[i].material.opacity = 0.42 * Math.sin(phase * Math.PI);
  }
});
const propMask = grp(scene, 56.2, 1.5, 1.1, 'propMask');
const propMaskBody = grp(propMask, 0, 0, 0, 'propMaskBody');
const propMaskRubber = propMat(0x2e3238, 0.94, 0.02);
const propMaskRubberHot = propMat(0x3a2f2c, 0.9, 0.02, { emissive: 0x000000, emissiveIntensity: 1 });
const propMaskSeal = propMat(0x1d2026, 0.97, 0.01);
sph(propMaskBody, 0.52, 0, 0.08, 0, propMaskRubber, { sx: 0.92, sy: 1.12, sz: 0.78, ink: true, seg: 28 });
sph(propMaskBody, 0.44, 0, -0.18, 0.12, propMaskRubberHot, { sx: 0.88, sy: 1.0, sz: 0.82, seg: 26 });
cone(propMaskBody, 0.34, 0.62, 24, 0, -0.42, 0.2, propMaskRubberHot, { rx: 0.34, sx: 0.9, sz: 0.8, ink: true });
sph(propMaskBody, 0.3, 0, 0.38, 0.1, propMaskRubber, { sx: 1.05, sy: 0.72, sz: 0.8, seg: 24 });
sph(propMaskBody, 0.24, -0.34, 0.02, 0.08, propMaskRubber, { sx: 0.72, sy: 1.05, sz: 0.8, seg: 20 });
sph(propMaskBody, 0.24, 0.34, 0.02, 0.08, propMaskRubber, { sx: 0.72, sy: 1.05, sz: 0.8, seg: 20 });
tor(propMaskBody, 0.47, 0.055, 0, 0.1, 0.3, propMaskSeal, { sx: 0.88, sy: 1.12, cast: false });
tor(propMaskBody, 0.42, 0.04, 0, 0.1, 0.36, propRubberSoft, { sx: 0.86, sy: 1.1, cast: false });
tor(propMaskBody, 0.36, 0.028, 0, 0.12, 0.4, propMaskSeal, { sx: 0.84, sy: 1.08, cast: false });
sph(propMaskBody, 0.31, 0, 0.1, 0.34, propMat(0x14161c, 0.98, 0), { sx: 0.8, sy: 1.05, sz: 0.34, seg: 22 });
sph(propMaskBody, 0.2, 0, -0.08, 0.42, propMat(0x0d0f14, 0.98, 0), { sx: 0.9, sy: 0.8, sz: 0.3, seg: 18 });
box(propMaskBody, 0.1, 0.3, 0.08, 0, 0.42, 0.34, propMaskRubber, { rx: -0.24, cast: false });
sph(propMaskBody, 0.11, 0, 0.56, 0.28, propMaskRubber, { sx: 1.15, sy: 0.62, sz: 0.8, seg: 16 });
for (let i = 0; i < 5; i++) {
  const ribY = 0.34 - i * 0.17;
  const ribR = 0.4 - Math.abs(i - 2) * 0.035;
  propArc(propMaskBody, ribR, 0.018, Math.PI * 1.18, 0, ribY, 0.38, propRubberSoft, { rz: Math.PI * 0.91, sx: 0.92, sy: 0.62 });
}
for (let i = 0; i < 7; i++) {
  const ventX = -0.24 + i * 0.08;
  box(propMaskBody, 0.035, 0.16, 0.03, ventX, -0.34, 0.48, propIron, { rz: ventX * 0.7, cast: false });
}
const propMaskValve = grp(propMaskBody, 0, -0.62, 0.34, 'propMaskValve');
cyl(propMaskValve, 0.17, 0.2, 0.16, 24, 0, 0, 0, propSteelDark, { rx: Math.PI / 2, ink: true });
cyl(propMaskValve, 0.13, 0.13, 0.08, 24, 0, 0, 0.1, propSteel, { rx: Math.PI / 2 });
tor(propMaskValve, 0.145, 0.026, 0, 0, 0.13, propBrassDark, { cast: false });
for (let i = 0; i < 6; i++) {
  const a = i / 6 * TAU;
  sph(propMaskValve, 0.028, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.15, propIron, { cast: false, seg: 8 });
}
sph(propMaskValve, 0.045, 0, 0, 0.16, propBrassBright, { cast: false, seg: 12 });
box(propMaskValve, 0.16, 0.028, 0.02, 0, 0, 0.17, propIron, { rz: 0.5, cast: false });
const propMaskMic = grp(propMaskBody, 0.3, -0.42, 0.36, 'propMaskMic');
cyl(propMaskMic, 0.09, 0.11, 0.14, 16, 0, 0, 0, propIron, { rx: Math.PI / 2, rz: 0.3 });
tor(propMaskMic, 0.085, 0.02, 0, 0, 0.08, propSteel, { cast: false });
for (let i = 0; i < 4; i++) box(propMaskMic, 0.12, 0.016, 0.014, 0, -0.045 + i * 0.03, 0.085, propSteelDark, { cast: false });
const propMaskStencil = pln(propMaskBody, 0.52, 0.24, -0.02, 0.3, 0.46, propMat(0xffffff, 0.9, 0.01, { map: propMaskStencilTex, transparent: true, opacity: 0.92 }), { rx: -0.18, cast: false, recv: false });
const propMaskStraps = [];
function propMaskStrap(pts, width) {
  const strap = propTube(propMask, pts, width, propWebbingDark, 40);
  strap.scale.z = 0.55;
  propMaskStraps.push(strap);
  return strap;
}
propMaskStrap([[-0.42, 0.42, 0.1], [-0.95, 0.72, -0.08], [-1.45, 0.55, -0.3], [-1.7, 0.05, -0.42]], 0.075);
propMaskStrap([[0.42, 0.42, 0.1], [0.95, 0.74, -0.08], [1.42, 0.58, -0.3], [1.68, 0.1, -0.42]], 0.075);
propMaskStrap([[-0.46, -0.05, 0.12], [-1.05, -0.08, -0.12], [-1.55, -0.32, -0.36], [-1.74, -0.78, -0.44]], 0.065);
propMaskStrap([[0.46, -0.05, 0.12], [1.02, -0.02, -0.12], [1.5, -0.26, -0.36], [1.7, -0.7, -0.44]], 0.065);
propMaskStrap([[0, 0.62, 0.02], [-0.1, 1.08, -0.28], [0.12, 1.42, -0.5], [0.42, 1.58, -0.62]], 0.06);
const propMaskBuckleL = propBuckle(propMask, -0.92, 0.66, 0.02, 0.24, 0.18, propSteel, 0.42);
const propMaskBuckleR = propBuckle(propMask, 0.92, 0.68, 0.02, 0.24, 0.18, propSteel, -0.42);
const propMaskBuckleLowL = propBuckle(propMask, -1.08, -0.14, -0.02, 0.2, 0.15, propBrassDark, -0.18);
const propMaskBuckleLowR = propBuckle(propMask, 1.05, -0.08, -0.02, 0.2, 0.15, propBrassDark, 0.2);
sph(propMask, 0.07, -0.46, 0.42, 0.18, propSteelDark, { cast: false, seg: 12 });
sph(propMask, 0.07, 0.46, 0.42, 0.18, propSteelDark, { cast: false, seg: 12 });
sph(propMask, 0.06, -0.48, -0.05, 0.2, propSteelDark, { cast: false, seg: 12 });
sph(propMask, 0.06, 0.48, -0.05, 0.2, propSteelDark, { cast: false, seg: 12 });
propStitchRow(propMask, -0.86, 0.6, -1.38, 0.5, 0.02, 7, propThread, 0.06);
propStitchRow(propMask, 0.86, 0.62, 1.36, 0.53, 0.02, 7, propThread, 0.06);
const propMaskHosePts = [[0, -0.74, 0.34], [-0.12, -1.12, 0.42], [-0.52, -1.34, 0.34], [-1.05, -1.3, 0.12], [-1.48, -1.05, -0.12], [-1.66, -0.62, -0.28]];
const propMaskHose = propTube(propMask, propMaskHosePts, 0.105, propRubber, 72);
const propMaskHoseRibs = [];
for (let i = 0; i < 26; i++) {
  const u = i / 25;
  const segI = Math.min(4, Math.floor(u * 5));
  const segU = u * 5 - segI;
  const p0 = propMaskHosePts[segI], p1 = propMaskHosePts[segI + 1];
  const rib = tor(propMask, 0.112, 0.024, lerp(p0[0], p1[0], segU), lerp(p0[1], p1[1], segU), lerp(p0[2], p1[2], segU), propRubberSoft, { cast: false });
  rib.rotation.set(0.9 - segU * 0.5, 0.3, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + Math.PI / 2);
  propMaskHoseRibs.push(rib);
}
const propMaskBottle = grp(propMask, -1.78, -0.18, -0.38, 'propMaskBottle');
cyl(propMaskBottle, 0.24, 0.26, 1.05, 24, 0, 0, 0, propMat(0x3d5a4c, 0.48, 0.45), { ink: true });
sph(propMaskBottle, 0.24, 0, 0.52, 0, propMat(0x3d5a4c, 0.48, 0.45), { sy: 0.62, seg: 22 });
sph(propMaskBottle, 0.26, 0, -0.52, 0, propMat(0x324c40, 0.52, 0.4), { sy: 0.5, seg: 22 });
tor(propMaskBottle, 0.255, 0.028, 0, 0.28, 0, propSteelDark, { rx: Math.PI / 2, cast: false });
tor(propMaskBottle, 0.26, 0.028, 0, -0.3, 0, propSteelDark, { rx: Math.PI / 2, cast: false });
box(propMaskBottle, 0.34, 0.42, 0.03, 0, 0.02, 0.25, propCream, { cast: false });
box(propMaskBottle, 0.26, 0.05, 0.035, 0, 0.14, 0.26, propRedPaint, { cast: false });
box(propMaskBottle, 0.22, 0.035, 0.035, 0, 0.02, 0.26, propInkMat, { cast: false });
box(propMaskBottle, 0.18, 0.035, 0.035, 0, -0.08, 0.26, propInkMat, { cast: false });
cyl(propMaskBottle, 0.07, 0.09, 0.2, 14, 0, 0.72, 0, propBrassDark, {});
const propMaskBottleWheel = grp(propMaskBottle, 0, 0.88, 0, 'propMaskBottleWheel');
tor(propMaskBottleWheel, 0.16, 0.032, 0, 0, 0, propRedPaint, { rx: Math.PI / 2 });
for (let i = 0; i < 3; i++) box(propMaskBottleWheel, 0.3, 0.035, 0.035, 0, 0, 0, propRedPaint, { ry: i * Math.PI / 3, cast: false });
sph(propMaskBottleWheel, 0.05, 0, 0, 0, propBrassBright, { seg: 10 });
const propMaskGauge = grp(propMaskBottle, 0.3, 0.58, 0.14, 'propMaskGauge');
cyl(propMaskGauge, 0.14, 0.14, 0.07, 22, 0, 0, 0, propBrass, { rx: Math.PI / 2 });
propDisc(propMaskGauge, 0.115, 0, 0, 0.04, propCream, { seg: 24 });
const propMaskGaugeNeedle = box(propMaskGauge, 0.018, 0.09, 0.012, 0, 0.035, 0.055, propRedPaint, { cast: false });
propMaskGaugeNeedle.geometry.translate(0, 0.02, 0);
for (let i = 0; i < 8; i++) {
  const a = i / 8 * TAU;
  box(propMaskGauge, 0.014, 0.032, 0.01, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.05, propInkMat, { rz: a + Math.PI / 2, cast: false });
}
const propMaskDrips = [];
for (let i = 0; i < 9; i++) {
  const drip = sph(propMask, 0.045 + (i % 3) * 0.014, -0.3 + i * 0.075, -0.72, 0.42, propMat(0x1c1a18, 0.35, 0.05, { emissive: 0xff5a14, emissiveIntensity: 0 }), { sy: 1.7, cast: false, seg: 12 });
  drip.userData.propPhase = i * 0.173;
  drip.userData.propX = -0.3 + i * 0.075;
  propMaskDrips.push(drip);
}
const propMaskSagL = sph(propMaskBody, 0.16, -0.4, -0.52, 0.28, propMaskRubberHot, { sx: 0.8, sy: 1.25, sz: 0.8, seg: 16 });
const propMaskSagR = sph(propMaskBody, 0.15, 0.38, -0.5, 0.3, propMaskRubberHot, { sx: 0.82, sy: 1.2, sz: 0.8, seg: 16 });
const propMaskSagC = sph(propMaskBody, 0.18, 0.02, -0.66, 0.36, propMaskRubberHot, { sx: 1.05, sy: 1.3, sz: 0.82, seg: 16 });
const propMaskHeatGlow = sprite(propMask, softDotTex(), 0.1, -0.25, 0.72, 2.5, 2.1, { opacity: 0, color: 0xff7a26, blending: THREE.AdditiveBlending, renderOrder: 15 });
const propMaskHeatGlow2 = sprite(propMask, softDotTex(), -0.55, 0.35, 0.6, 1.5, 1.3, { opacity: 0, color: 0xffb03a, blending: THREE.AdditiveBlending, renderOrder: 15 });
const propMaskEmbers = pointsSys(propMask, 42, { size: 0.055, color: 0xffc06a, opacity: 0, blending: THREE.AdditiveBlending, renderOrder: 16 });
const propMaskEmberSeeds = [];
for (let i = 0; i < 42; i++) propMaskEmberSeeds.push([propR(), propR(), propR()]);
onFrame((t) => {
  const shown = vis(propMask, t, -1, -0.5); // removed duplicate ECU
  if (!shown) return;
  const melt = easeIO(seg(t, 26.1, 28.9));
  const pop = backOut(seg(t, 25.8, 26.22));
  const exit = 1 - 0.3 * win(t, 28.9, 29.2);
  propMask.scale.setScalar(Math.max(0.001, pop * exit));
  propMask.position.set(56.2 + osc(t, 23.0) * 0.012 * melt, 1.5 - melt * 0.08, 1.1);
  propMask.rotation.z = osc(t, 1.6, 0.5) * 0.03 - melt * 0.07;
  propMask.rotation.y = osc(t, 1.1) * 0.06;
  propMaskBody.scale.set(1 + melt * 0.09, 1 - melt * 0.27, 1 + melt * 0.05);
  propMaskBody.position.y = -melt * 0.14;
  propMaskBody.rotation.z = melt * 0.13 + osc(t, 3.1) * 0.012 * melt;
  propMaskBody.rotation.x = melt * 0.1;
  propMaskRubberHot.emissive.setHex(0xff4d0d);
  propMaskRubberHot.emissiveIntensity = melt * (0.32 + 0.14 * osc(t, 19.0) * osc(t, 7.3));
  propTmpC.setHex(0x3a2f2c);
  propMaskRubberHot.color.copy(propTmpC).lerp(propBlack, melt * 0.72);
  propMaskSagL.scale.set(0.8, 1.25 + melt * 1.15, 0.8);
  propMaskSagL.position.y = -0.52 - melt * 0.17;
  propMaskSagR.scale.set(0.82, 1.2 + melt * 0.95, 0.8);
  propMaskSagR.position.y = -0.5 - melt * 0.14;
  propMaskSagC.scale.set(1.05, 1.3 + melt * 1.35, 0.82);
  propMaskSagC.position.y = -0.66 - melt * 0.2;
  propMaskValve.rotation.z = melt * 0.28;
  propMaskValve.position.y = -0.62 - melt * 0.12;
  propMaskStencil.material.opacity = 0.92 - melt * 0.45;
  propMaskStencil.rotation.z = melt * 0.16;
  propMaskBuckleL.rotation.z = 0.42 + melt * 0.3;
  propMaskBuckleR.rotation.z = -0.42 - melt * 0.24;
  propMaskBottleWheel.rotation.y = osc(t, 5.0) * 0.2 * melt;
  propMaskGaugeNeedle.rotation.z = lerp(-2.1, 1.9, seg(t, 26.1, 28.6)) + osc(t, 31.0) * 0.06 * melt;
  const flick = 0.72 + 0.28 * osc(t, 23.7) * osc(t, 9.1, 1.4);
  propMaskHeatGlow.material.opacity = melt * 0.5 * flick;
  propMaskHeatGlow.scale.set(2.5 + melt * 0.7, 2.1 + melt * 0.5, 1);
  propMaskHeatGlow2.material.opacity = melt * 0.36 * (1.15 - flick * 0.4);
  for (let i = 0; i < propMaskDrips.length; i++) {
    const drip = propMaskDrips[i];
    const cycle = (t * 0.55 + drip.userData.propPhase) % 1;
    const falling = melt > 0.25 && cycle > 0.32;
    drip.visible = melt > 0.18;
    drip.position.x = drip.userData.propX + osc(t, 4.0, i) * 0.012;
    drip.position.y = falling ? -0.86 - (cycle - 0.32) * 1.55 : -0.78 - cycle * 0.24;
    const stretch = falling ? 2.3 : 1.15 + cycle * 2.4;
    drip.scale.set(1 - melt * 0.18, stretch * (0.45 + melt * 0.75), 1);
    drip.material.emissiveIntensity = melt * (falling ? 0.75 : 0.38);
  }
  propMaskEmbers.mat.opacity = melt * 0.85;
  for (let i = 0; i < 42; i++) {
    const seed = propMaskEmberSeeds[i];
    const rise = (t * (0.24 + seed[2] * 0.3) + seed[1]) % 1;
    propMaskEmbers.pos[i * 3] = -0.75 + seed[0] * 1.6 + osc(t, 3.2, i * 1.7) * 0.09 * rise;
    propMaskEmbers.pos[i * 3 + 1] = -0.85 + rise * 2.1;
    propMaskEmbers.pos[i * 3 + 2] = 0.45 + seed[2] * 0.35;
  }
  propMaskEmbers.attr.needsUpdate = true;
  for (let i = 0; i < propMaskHoseRibs.length; i++) {
    const sag = melt * 0.05 * Math.sin(i / 25 * Math.PI);
    propMaskHoseRibs[i].position.y -= 0;
    propMaskHoseRibs[i].scale.setScalar(1 + sag * 0.35);
  }
});
const propPack = grp(scene, 62.5, 1.35, 0.9, 'propPack');
const propPackBody = grp(propPack, 0, 0, 0, 'propPackBody');
const propPackCharMats = [];
function propPackMat(color, rough = 0.95) {
  const m = propMat(color, rough, 0.01, { emissive: 0x000000, emissiveIntensity: 1 });
  m.userData.propBaseColor = new THREE.Color(color);
  propPackCharMats.push(m);
  return m;
}
const propPackKhaki = propPackMat(0x8a7d55);
const propPackKhakiDark = propPackMat(0x6d6244);
const propPackKhakiLight = propPackMat(0xa2946c);
const propPackWebbing = propPackMat(0x5c553c, 0.97);
const propPackWebbingDark = propPackMat(0x45402e, 0.97);
const propPackCanvasEdge = propPackMat(0x7a6e4e);
box(propPackBody, 1.34, 1.52, 0.52, 0, 0, 0, propPackKhaki, { ink: true });
box(propPackBody, 1.42, 1.6, 0.4, 0, 0, -0.08, propPackKhakiDark, { ink: true });
sph(propPackBody, 0.68, 0, 0.72, 0, propPackKhaki, { sx: 0.98, sy: 0.42, sz: 0.42, seg: 24 });
sph(propPackBody, 0.68, 0, -0.72, 0, propPackKhakiDark, { sx: 0.98, sy: 0.42, sz: 0.42, seg: 24 });
sph(propPackBody, 0.66, -0.66, 0, 0, propPackKhaki, { sx: 0.34, sy: 1.08, sz: 0.42, seg: 22 });
sph(propPackBody, 0.66, 0.66, 0, 0, propPackKhaki, { sx: 0.34, sy: 1.08, sz: 0.42, seg: 22 });
box(propPackBody, 1.18, 1.34, 0.1, 0, 0, 0.28, propPackKhakiLight, { ink: true });
const propPackFlapTop = grp(propPackBody, 0, 0.68, 0.34, 'propPackFlapTop');
box(propPackFlapTop, 1.24, 0.52, 0.09, 0, -0.2, 0, propPackKhakiDark, { ink: true });
box(propPackFlapTop, 1.1, 0.08, 0.1, 0, -0.44, 0.01, propPackCanvasEdge, { cast: false });
propStitchRow(propPackFlapTop, -0.55, -0.4, 0.55, -0.4, 0.06, 13, propThread, 0.055);
propStitchRow(propPackFlapTop, -0.55, -0.02, 0.55, -0.02, 0.06, 13, propThread, 0.055);
const propPackFlapBottom = grp(propPackBody, 0, -0.68, 0.34, 'propPackFlapBottom');
box(propPackFlapBottom, 1.24, 0.52, 0.09, 0, 0.2, 0, propPackKhaki, { ink: true });
box(propPackFlapBottom, 1.1, 0.08, 0.1, 0, 0.44, 0.01, propPackCanvasEdge, { cast: false });
propStitchRow(propPackFlapBottom, -0.55, 0.4, 0.55, 0.4, 0.06, 13, propThread, 0.055);
propStitchRow(propPackFlapBottom, -0.55, 0.02, 0.55, 0.02, 0.06, 13, propThread, 0.055);
const propPackFlapLeft = grp(propPackBody, -0.6, 0, 0.36, 'propPackFlapLeft');
box(propPackFlapLeft, 0.42, 1.28, 0.09, 0.16, 0, 0, propPackKhakiDark, { ink: true });
propStitchRow(propPackFlapLeft, 0.34, -0.56, 0.34, 0.56, 0.06, 13, propThread, 0.055);
const propPackFlapRight = grp(propPackBody, 0.6, 0, 0.36, 'propPackFlapRight');
box(propPackFlapRight, 0.42, 1.28, 0.09, -0.16, 0, 0, propPackKhakiDark, { ink: true });
propStitchRow(propPackFlapRight, -0.34, -0.56, -0.34, 0.56, 0.06, 13, propThread, 0.055);
const propPackStencil = pln(propPackBody, 0.98, 0.46, 0, 0.08, 0.42, propPackMat(0xffffff, 0.92), { cast: false, recv: false });
propPackStencil.material.map = propPackStencilTex;
propPackStencil.material.transparent = true;
propPackStencil.material.opacity = 0.96;
box(propPackBody, 1.02, 0.5, 0.025, 0, 0.08, 0.4, propPackCanvasEdge, { cast: false });
const propPackStrapV1 = grp(propPackBody, -0.38, 0, 0.44, 'propPackStrapV1');
box(propPackStrapV1, 0.17, 1.72, 0.055, 0, 0, 0, propPackWebbing, { ink: true });
propStitchRow(propPackStrapV1, -0.055, -0.78, -0.055, 0.78, 0.04, 17, propThread, 0.045);
propStitchRow(propPackStrapV1, 0.055, -0.78, 0.055, 0.78, 0.04, 17, propThread, 0.045);
const propPackStrapV2 = grp(propPackBody, 0.38, 0, 0.44, 'propPackStrapV2');
box(propPackStrapV2, 0.17, 1.72, 0.055, 0, 0, 0, propPackWebbing, { ink: true });
propStitchRow(propPackStrapV2, -0.055, -0.78, -0.055, 0.78, 0.04, 17, propThread, 0.045);
propStitchRow(propPackStrapV2, 0.055, -0.78, 0.055, 0.78, 0.04, 17, propThread, 0.045);
const propPackStrapH = grp(propPackBody, 0, -0.42, 0.46, 'propPackStrapH');
box(propPackStrapH, 1.5, 0.16, 0.055, 0, 0, 0, propPackWebbingDark, { ink: true });
propStitchRow(propPackStrapH, -0.68, 0.05, 0.68, 0.05, 0.04, 17, propThread, 0.045);
propStitchRow(propPackStrapH, -0.68, -0.05, 0.68, -0.05, 0.04, 17, propThread, 0.045);
const propPackBuckleA = propBuckle(propPackBody, -0.38, 0.52, 0.5, 0.3, 0.24, propSteel, 0.04);
const propPackBuckleB = propBuckle(propPackBody, 0.38, 0.52, 0.5, 0.3, 0.24, propSteel, -0.05);
const propPackBuckleC = propBuckle(propPackBody, -0.38, -0.42, 0.53, 0.32, 0.26, propBrassDark, 0);
const propPackBuckleD = propBuckle(propPackBody, 0.38, -0.42, 0.53, 0.32, 0.26, propBrassDark, 0);
const propPackGrommets = [];
for (let i = 0; i < 10; i++) {
  const gx = -0.54 + i * 0.12;
  const grommet = tor(propPackBody, 0.032, 0.013, gx, 0.76, 0.4, propBrass, { cast: false });
  propPackGrommets.push(grommet);
  const grommetB = tor(propPackBody, 0.032, 0.013, gx, -0.76, 0.4, propBrass, { cast: false });
  propPackGrommets.push(grommetB);
}
const propPackRipcord = grp(propPackBody, 0.72, 0.34, 0.42, 'propPackRipcord');
propTube(propPackRipcord, [[-0.18, 0.22, -0.08], [-0.02, 0.1, 0.02], [0.08, -0.12, 0.08], [0.04, -0.34, 0.12]], 0.022, propSteel, 32);
tor(propPackRipcord, 0.13, 0.032, 0.04, -0.48, 0.14, propSteel, { ink: true });
tor(propPackRipcord, 0.085, 0.02, 0.04, -0.48, 0.16, propSteelDark, { cast: false });
box(propPackRipcord, 0.05, 0.16, 0.04, 0.04, -0.32, 0.13, propSteelDark, { cast: false });
sph(propPackRipcord, 0.045, -0.18, 0.24, -0.06, propBrassBright, { cast: false, seg: 10 });
const propPackHandle = grp(propPackBody, 0, 0.94, 0.05, 'propPackHandle');
propTube(propPackHandle, [[-0.34, -0.08, 0], [-0.3, 0.18, 0.02], [0, 0.28, 0.04], [0.3, 0.18, 0.02], [0.34, -0.08, 0]], 0.055, propPackWebbingDark, 40);
box(propPackHandle, 0.2, 0.14, 0.08, -0.36, -0.1, 0, propPackWebbing, { cast: false });
box(propPackHandle, 0.2, 0.14, 0.08, 0.36, -0.1, 0, propPackWebbing, { cast: false });
propStitchRow(propPackHandle, -0.42, -0.14, -0.3, -0.14, 0.05, 3, propThread, 0.04);
propStitchRow(propPackHandle, 0.3, -0.14, 0.42, -0.14, 0.05, 3, propThread, 0.04);
const propPackShoulderL = propTube(propPack, [[-0.52, 0.78, -0.18], [-1.05, 0.95, -0.34], [-1.42, 0.55, -0.44], [-1.38, -0.05, -0.4], [-0.95, -0.42, -0.3]], 0.085, propPackWebbing, 48);
const propPackShoulderR = propTube(propPack, [[0.52, 0.78, -0.18], [1.05, 0.95, -0.34], [1.42, 0.55, -0.44], [1.38, -0.05, -0.4], [0.95, -0.42, -0.3]], 0.085, propPackWebbing, 48);
const propPackLooseStrapL = grp(propPack, -0.72, -0.72, 0.3, 'propPackLooseStrapL');
box(propPackLooseStrapL, 0.15, 0.72, 0.045, 0, -0.32, 0, propPackWebbingDark, { ink: true });
propStitchRow(propPackLooseStrapL, 0, -0.06, 0, -0.58, 0.035, 7, propThread, 0.04);
propBuckle(propPackLooseStrapL, 0, -0.66, 0.04, 0.24, 0.19, propSteel, 0.08);
const propPackLooseStrapR = grp(propPack, 0.74, -0.7, 0.3, 'propPackLooseStrapR');
box(propPackLooseStrapR, 0.15, 0.66, 0.045, 0, -0.29, 0, propPackWebbingDark, { ink: true });
propStitchRow(propPackLooseStrapR, 0, -0.04, 0, -0.52, 0.035, 7, propThread, 0.04);
propBuckle(propPackLooseStrapR, 0, -0.6, 0.04, 0.24, 0.19, propSteel, -0.06);
const propPackPatch = grp(propPackBody, -0.48, -0.58, 0.42, 'propPackPatch');
box(propPackPatch, 0.34, 0.28, 0.03, 0, 0, 0, propPackKhakiLight, { rz: 0.06, cast: false });
propStitchRow(propPackPatch, -0.15, 0.12, 0.15, 0.12, 0.025, 6, propThread, 0.04);
propStitchRow(propPackPatch, -0.15, -0.12, 0.15, -0.12, 0.025, 6, propThread, 0.04);
propStitchRow(propPackPatch, -0.15, -0.12, -0.15, 0.12, 0.025, 6, propThread, 0.04);
propStitchRow(propPackPatch, 0.15, -0.12, 0.15, 0.12, 0.025, 6, propThread, 0.04);
const propPackTag = grp(propPackBody, 0.52, -0.62, 0.44, 'propPackTag');
box(propPackTag, 0.3, 0.18, 0.025, 0, 0, 0, propCream, { rz: -0.12, cast: false });
box(propPackTag, 0.22, 0.035, 0.03, 0, 0.04, 0.01, propRedPaint, { rz: -0.12, cast: false });
box(propPackTag, 0.18, 0.028, 0.03, 0, -0.03, 0.01, propInkMat, { rz: -0.12, cast: false });
tor(propPackTag, 0.035, 0.012, -0.13, 0.07, 0.02, propBrass, { cast: false });
const propPackSeamPiping = [];
for (let i = 0; i < 4; i++) {
  const sx = i % 2 ? 0.64 : -0.64;
  const sy = i < 2 ? 0.78 : -0.78;
  propPackSeamPiping.push(sph(propPackBody, 0.055, sx, sy, 0.34, propPackCanvasEdge, { cast: false, seg: 10 }));
}
const propPackHeatGlow = sprite(propPack, softDotTex(), 0, 0.1, 0.78, 2.7, 2.7, { opacity: 0, color: 0xff7a26, blending: THREE.AdditiveBlending, renderOrder: 15 });
const propPackCharSpots = [];
for (let i = 0; i < 16; i++) {
  const spot = propDisc(propPackBody, 0.07 + (i % 4) * 0.028, -0.52 + (i % 4) * 0.34 + Math.sin(i * 2.3) * 0.05, 0.58 - Math.floor(i / 4) * 0.36, 0.475, propBasic(0x0d0c0b, 0), { seg: 18, renderOrder: 6 });
  spot.scale.set(1.25, 0.78, 1);
  spot.rotation.z = i * 0.71;
  propPackCharSpots.push(spot);
}
const propPackEmbers = pointsSys(propPack, 36, { size: 0.05, color: 0xffb03a, opacity: 0, blending: THREE.AdditiveBlending, renderOrder: 16 });
const propPackEmberSeeds = [];
for (let i = 0; i < 36; i++) propPackEmberSeeds.push([propR(), propR(), propR()]);
onFrame((t) => {
  const shown = vis(propPack, t, -1, -0.5); // removed duplicate ECU
  if (!shown) return;
  const char = easeIO(seg(t, 29.5, 34.0));
  const pop = backOut(seg(t, 28.8, 29.22));
  const exit = 1 - 0.28 * win(t, 36.45, 36.8);
  propPack.scale.setScalar(Math.max(0.001, pop * exit));
  propPack.position.set(62.5 + osc(t, 19.0) * 0.01 * char, 1.35 - char * 0.05, 0.9);
  propPack.rotation.set(osc(t, 1.3, 1.0) * 0.025, osc(t, 1.0) * 0.07 - char * 0.05, osc(t, 1.7, 0.4) * 0.03 + char * 0.04);
  propPackBody.scale.set(1 - char * 0.05, 1 - char * 0.09, 1 - char * 0.04);
  for (let i = 0; i < propPackCharMats.length; i++) {
    const m = propPackCharMats[i];
    const localChar = clamp(char * 1.18 - (i % 5) * 0.035);
    m.color.copy(m.userData.propBaseColor).lerp(propBlack, localChar * 0.94);
    m.emissive.setHex(0xff4d0d);
    m.emissiveIntensity = Math.sin(clamp(localChar) * Math.PI) * 0.16 * (0.75 + 0.25 * osc(t, 17.0, i));
    m.roughness = lerp(0.95, 1.0, localChar);
  }
  propPackStencil.material.opacity = 0.96 - char * 0.62;
  propPackFlapTop.rotation.x = -char * 0.34;
  propPackFlapTop.position.z = 0.34 + char * 0.05;
  propPackFlapBottom.rotation.x = char * 0.27;
  propPackFlapLeft.rotation.y = char * 0.3;
  propPackFlapRight.rotation.y = -char * 0.36;
  propPackStrapV1.rotation.z = char * 0.11;
  propPackStrapV1.scale.y = 1 - char * 0.06;
  propPackStrapV2.rotation.z = -char * 0.14;
  propPackStrapV2.scale.y = 1 - char * 0.08;
  propPackStrapH.rotation.z = char * 0.07;
  propPackLooseStrapL.rotation.z = 0.12 + char * 0.85 + osc(t, 2.6) * 0.05;
  propPackLooseStrapL.rotation.x = char * 0.42;
  propPackLooseStrapR.rotation.z = -0.1 - char * 1.05 + osc(t, 2.9, 1.2) * 0.05;
  propPackLooseStrapR.rotation.x = char * 0.5;
  propPackRipcord.rotation.z = osc(t, 3.4) * 0.09 - char * 0.22;
  propPackRipcord.position.y = 0.34 - char * 0.08;
  propPackHandle.rotation.z = char * 0.16;
  propPackHandle.scale.y = 1 - char * 0.24;
  propPackBuckleA.rotation.z = 0.04 + char * 0.2;
  propPackBuckleB.rotation.z = -0.05 - char * 0.26;
  propPackBuckleC.rotation.z = char * 0.13;
  propPackBuckleD.rotation.z = -char * 0.17;
  propPackTag.rotation.z = char * 0.4;
  propPackPatch.rotation.z = char * 0.18;
  const flick = 0.7 + 0.3 * osc(t, 21.0, 0.7) * osc(t, 8.3);
  propPackHeatGlow.material.opacity = Math.sin(clamp(char) * Math.PI) * 0.42 * flick + char * 0.08;
  for (let i = 0; i < propPackCharSpots.length; i++) {
    const spotChar = clamp(char * 1.35 - i * 0.028);
    propPackCharSpots[i].material.opacity = spotChar * 0.88;
    const grow = 0.55 + spotChar * 0.85;
    propPackCharSpots[i].scale.set(1.25 * grow, 0.78 * grow, 1);
  }
  propPackEmbers.mat.opacity = Math.sin(clamp(char) * Math.PI) * 0.8;
  for (let i = 0; i < 36; i++) {
    const seed = propPackEmberSeeds[i];
    const rise = (t * (0.2 + seed[2] * 0.34) + seed[1]) % 1;
    propPackEmbers.pos[i * 3] = -0.8 + seed[0] * 1.6 + osc(t, 3.6, i * 2.1) * 0.1 * rise;
    propPackEmbers.pos[i * 3 + 1] = -0.7 + rise * 2.3;
    propPackEmbers.pos[i * 3 + 2] = 0.55 + seed[2] * 0.3;
  }
  propPackEmbers.attr.needsUpdate = true;
});
function propBuildCert(parent, x, y, z, scale, name) {
  const root = grp(parent, x, y, z, name);
  root.scale.setScalar(scale);
  const sheet = grp(root, 0, 0, 0, name + 'Sheet');
  box(sheet, 1.86, 1.32, 0.035, 0, 0, -0.025, propPaperEdge, { ink: true });
  const faceMat = propMat(0xffffff, 0.88, 0.01, { map: propCertTex });
  pln(sheet, 1.8, 1.265, 0, 0, 0.005, faceMat, { cast: false, recv: true });
  box(sheet, 1.86, 0.035, 0.05, 0, 0.675, -0.01, propPaperEdge, { cast: false });
  box(sheet, 1.86, 0.035, 0.05, 0, -0.675, -0.01, propPaperEdge, { cast: false });
  box(sheet, 0.035, 1.32, 0.05, -0.945, 0, -0.01, propPaperEdge, { cast: false });
  box(sheet, 0.035, 1.32, 0.05, 0.945, 0, -0.01, propPaperEdge, { cast: false });
  const curlTL = sph(sheet, 0.13, -0.9, 0.63, 0.035, propCream, { sx: 1.0, sy: 0.62, sz: 0.34, rz: 0.5, seg: 16 });
  const curlTR = sph(sheet, 0.12, 0.9, 0.63, 0.03, propCream, { sx: 1.0, sy: 0.6, sz: 0.32, rz: -0.5, seg: 16 });
  const curlBL = sph(sheet, 0.12, -0.9, -0.63, 0.03, propCream, { sx: 1.0, sy: 0.6, sz: 0.32, rz: -0.45, seg: 16 });
  const curlBR = sph(sheet, 0.14, 0.9, -0.63, 0.04, propCream, { sx: 1.05, sy: 0.64, sz: 0.36, rz: 0.45, seg: 16 });
  const seal = grp(sheet, -0.58, -0.42, 0.045, name + 'Seal');
  cyl(seal, 0.17, 0.185, 0.045, 28, 0, 0, 0, propMat(0xc9a24a, 0.34, 0.78), { rx: Math.PI / 2, ink: true });
  cyl(seal, 0.135, 0.145, 0.055, 28, 0, 0, 0.012, propBrassBright, { rx: Math.PI / 2 });
  tor(seal, 0.115, 0.016, 0, 0, 0.045, propBrassDark, { cast: false });
  tor(seal, 0.07, 0.012, 0, 0, 0.05, propBrassDark, { cast: false });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    box(seal, 0.018, 0.055, 0.018, Math.cos(a) * 0.092, Math.sin(a) * 0.092, 0.052, propBrassDark, { rz: a + Math.PI / 2, cast: false });
  }
  sph(seal, 0.038, 0, 0, 0.06, propBrassBright, { cast: false, seg: 12, sz: 0.55 });
  const ribbonL = box(sheet, 0.11, 0.42, 0.025, -0.66, -0.72, 0.02, propRedPaint, { rz: 0.22, cast: false });
  const ribbonR = box(sheet, 0.11, 0.42, 0.025, -0.5, -0.72, 0.02, propMat(0x2e4a73, 0.7, 0.05), { rz: -0.2, cast: false });
  cone(sheet, 0.075, 0.12, 4, -0.71, -0.96, 0.02, propRedPaint, { rz: Math.PI + 0.22, cast: false });
  cone(sheet, 0.075, 0.12, 4, -0.45, -0.96, 0.02, propMat(0x2e4a73, 0.7, 0.05), { rz: Math.PI - 0.2, cast: false });
  const glint = sprite(sheet, softDotTex(), -0.58, -0.42, 0.14, 0.72, 0.72, { opacity: 0, color: 0xffe9a8, blending: THREE.AdditiveBlending, renderOrder: 18 });
  const glintCrossA = box(sheet, 0.5, 0.028, 0.012, -0.58, -0.42, 0.15, propBasic(0xfff3c4, 0), { cast: false, recv: false });
  const glintCrossB = box(sheet, 0.028, 0.5, 0.012, -0.58, -0.42, 0.15, propBasic(0xfff3c4, 0), { cast: false, recv: false });
  glintCrossA.renderOrder = 19;
  glintCrossB.renderOrder = 19;
  const frameTop = box(root, 2.02, 0.09, 0.09, 0, 0.76, -0.06, propMat(0x523a24, 0.72, 0.05), { ink: true });
  const frameBottom = box(root, 2.02, 0.09, 0.09, 0, -0.76, -0.06, propMat(0x523a24, 0.72, 0.05), { ink: true });
  const frameLeft = box(root, 0.09, 1.6, 0.09, -1.0, 0, -0.06, propMat(0x5f4429, 0.72, 0.05), { ink: true });
  const frameRight = box(root, 0.09, 1.6, 0.09, 1.0, 0, -0.06, propMat(0x5f4429, 0.72, 0.05), { ink: true });
  propScrew(root, -1.0, 0.76, 0.0, 0.035, propBrassBright, propIron, 0.3);
  propScrew(root, 1.0, 0.76, 0.0, 0.035, propBrassBright, propIron, 1.4);
  propScrew(root, -1.0, -0.76, 0.0, 0.035, propBrassBright, propIron, 2.2);
  propScrew(root, 1.0, -0.76, 0.0, 0.035, propBrassBright, propIron, 3.0);
  const easelL = box(root, 0.07, 0.85, 0.07, -0.72, -1.05, -0.3, propMat(0x523a24, 0.75, 0.05), { rx: 0.42, cast: false });
  const easelR = box(root, 0.07, 0.85, 0.07, 0.72, -1.05, -0.3, propMat(0x523a24, 0.75, 0.05), { rx: 0.42, cast: false });
  const easelBar = box(root, 1.5, 0.06, 0.06, 0, -1.28, -0.46, propMat(0x523a24, 0.75, 0.05), { cast: false });
  const ledge = box(root, 1.7, 0.07, 0.22, 0, -0.84, 0.05, propMat(0x6b4a2c, 0.72, 0.05), { ink: true });
  const pen = grp(root, 0.72, -0.8, 0.18, name + 'Pen');
  cyl(pen, 0.032, 0.038, 0.62, 12, 0, 0, 0, propIron, { rz: Math.PI / 2 - 0.18 });
  cone(pen, 0.034, 0.14, 12, -0.36, 0.065, 0, propBrassBright, { rz: Math.PI / 2 - 0.18 });
  cyl(pen, 0.04, 0.04, 0.07, 12, 0.3, -0.055, 0, propBrass, { rz: Math.PI / 2 - 0.18, cast: false });
  box(pen, 0.2, 0.018, 0.03, 0.16, 0.045, 0.02, propBrassBright, { rz: -0.18, cast: false });
  return { root, sheet, seal, glint, glintCrossA, glintCrossB, ribbonL, ribbonR, curlTL, curlTR, curlBL, curlBR, frameTop, frameBottom, frameLeft, frameRight, easelL, easelR, easelBar, ledge, pen };
}
const propCert = propBuildCert(scene, 241.6, 1.12, 0.55, 0.3, 'propCert');
const propCertPayoff = propBuildCert(scene, 120.9, 0.95, 0.7, 0.24, 'propCertPayoff');
propCertPayoff.frameTop.visible = false;
propCertPayoff.frameBottom.visible = false;
propCertPayoff.frameLeft.visible = false;
propCertPayoff.frameRight.visible = false;
propCertPayoff.easelL.visible = false;
propCertPayoff.easelR.visible = false;
propCertPayoff.easelBar.visible = false;
propCertPayoff.ledge.visible = false;
propCertPayoff.pen.visible = false;
const propCertDeskShadow = propDisc(scene, 1.15, 241.6, 0.32, 0.42, propBasic(0x10131f, 0.28), { rx: -Math.PI / 2, sx: 1.25, sy: 0.55, renderOrder: 3 });
const propCertInkPot = grp(scene, 242.85, 0.42, 0.85, 'propCertInkPot');
cyl(propCertInkPot, 0.13, 0.16, 0.2, 18, 0, 0, 0, propIron, { ink: true });
cyl(propCertInkPot, 0.1, 0.1, 0.045, 18, 0, 0.11, 0, propBrass, { cast: false });
propDisc(propCertInkPot, 0.082, 0, 0.135, 0, propBasic(0x0d1020), { rx: -Math.PI / 2, seg: 20 });
sph(propCertInkPot, 0.035, 0.15, 0.12, 0.05, propBrassBright, { cast: false, seg: 10 });
const propCertWaxStick = grp(scene, 240.45, 0.4, 0.92, 'propCertWaxStick');
cyl(propCertWaxStick, 0.05, 0.055, 0.5, 12, 0, 0, 0, propRedPaint, { rz: Math.PI / 2 - 0.24 });
cone(propCertWaxStick, 0.05, 0.12, 12, -0.29, 0.07, 0, propMat(0x8f2f26, 0.6, 0.05), { rz: Math.PI / 2 - 0.24 });
const propCertPayoffGlow = sprite(scene, softDotTex(), 122.6, 1.05, 0.35, 3.4, 2.7, { opacity: 0, color: 0xffd98a, blending: THREE.AdditiveBlending, renderOrder: 9 });
const propCertSparkles = [];
for (let i = 0; i < 10; i++) {
  const spark = sprite(scene, softDotTex(), 122.6, 1.05, 1.25, 0.22, 0.22, { opacity: 0, color: 0xfff0c8, blending: THREE.AdditiveBlending, renderOrder: 17 });
  spark.userData.propAngle = i / 10 * TAU;
  spark.userData.propRadius = 1.05 + (i % 3) * 0.22;
  propCertSparkles.push(spark);
}
onFrame((t) => {
  const deskShown = vis(propCert.root, t, 76.2, 80.1);
  propCertInkPot.visible = deskShown;
  propCertWaxStick.visible = deskShown;
  propCertDeskShadow.visible = deskShown;
  if (deskShown) {
    const pop = backOut(seg(t, 76.2, 76.68));
    const settle = easeIO(seg(t, 76.2, 77.4));
    propCert.root.scale.setScalar(Math.max(0.001, 0.52 * pop));
    propCert.root.position.set(241.6, 1.12 + (1 - settle) * 0.22, 0.55);
    propCert.root.rotation.set(-0.06 + osc(t, 1.4) * 0.008, osc(t, 0.9, 1.0) * 0.035, osc(t, 1.1, 2.0) * 0.01);
    propCert.sheet.rotation.z = osc(t, 2.2, 0.6) * 0.006;
    propCert.sheet.rotation.x = osc(t, 1.8, 1.8) * 0.01;
    const glintPulse = pulse(t, 79.15, 79.5, 79.95);
    propCert.glint.material.opacity = glintPulse * 0.95;
    propCert.glint.scale.setScalar(0.45 + glintPulse * 0.85);
    propCert.glintCrossA.material.opacity = glintPulse * 0.9;
    propCert.glintCrossB.material.opacity = glintPulse * 0.9;
    propCert.glintCrossA.scale.x = 0.4 + glintPulse * 1.15;
    propCert.glintCrossB.scale.y = 0.4 + glintPulse * 1.15;
    propCert.glintCrossA.rotation.z = glintPulse * 0.5;
    propCert.glintCrossB.rotation.z = glintPulse * 0.5;
    propCert.seal.rotation.z = osc(t, 1.6) * 0.03;
    propCert.ribbonL.rotation.z = 0.22 + osc(t, 2.4, 0.5) * 0.05;
    propCert.ribbonR.rotation.z = -0.2 + osc(t, 2.4, 2.1) * 0.05;
    propCert.pen.rotation.z = osc(t, 1.2) * 0.02;
  }
  const payoffShown = vis(propCertPayoff.root, t, -1, -0.5); // certificate only in office scene, never forest
  propCertPayoffGlow.visible = payoffShown;
  for (let i = 0; i < propCertSparkles.length; i++) propCertSparkles[i].visible = payoffShown;
  if (!payoffShown) return;
  const pop = backOut(seg(t, 80.1, 80.62));
  const hold = easeIO(seg(t, 80.1, 81.2));
  propCertPayoff.root.scale.setScalar(Math.max(0.001, 0.34 * pop));
  propCertPayoff.root.position.set(122.35 + osc(t, 1.25, 0.8) * 0.02, 0.88 + (1 - hold) * -0.1 + osc(t, 1.7) * 0.015, 0.95);
  propCertPayoff.root.rotation.set(osc(t, 1.5, 1.2) * 0.03, -0.1 + osc(t, 1.05) * 0.07, -0.045 + osc(t, 1.35, 2.2) * 0.028);
  propCertPayoff.sheet.rotation.z = osc(t, 2.7, 0.4) * 0.014;
  propCertPayoff.sheet.rotation.x = osc(t, 2.3, 1.6) * 0.02;
  propCertPayoff.sheet.rotation.y = osc(t, 1.9, 0.9) * 0.025;
  propCertPayoff.curlBR.rotation.z = 0.45 + osc(t, 3.1) * 0.08;
  propCertPayoff.curlTL.rotation.z = 0.5 + osc(t, 2.8, 1.4) * 0.06;
  const glintPulse = Math.max(pulse(t, 82.62, 83.0, 83.5), pulse(t, 84.55, 84.85, 85.2) * 0.75);
  propCertPayoff.glint.material.opacity = glintPulse * 0.95;
  propCertPayoff.glint.scale.setScalar(0.45 + glintPulse * 0.9);
  propCertPayoff.glintCrossA.material.opacity = glintPulse * 0.9;
  propCertPayoff.glintCrossB.material.opacity = glintPulse * 0.9;
  propCertPayoff.glintCrossA.scale.x = 0.4 + glintPulse * 1.2;
  propCertPayoff.glintCrossB.scale.y = 0.4 + glintPulse * 1.2;
  propCertPayoff.glintCrossA.rotation.z = -glintPulse * 0.45;
  propCertPayoff.glintCrossB.rotation.z = -glintPulse * 0.45;
  propCertPayoff.ribbonL.rotation.z = 0.22 + osc(t, 2.9, 0.3) * 0.09;
  propCertPayoff.ribbonR.rotation.z = -0.2 + osc(t, 2.9, 1.9) * 0.09;
  propCertPayoffGlow.material.opacity = 0.1 + 0.07 * (0.5 + 0.5 * osc(t, 1.8)) + glintPulse * 0.16;
  propCertPayoffGlow.position.y = propCertPayoff.root.position.y;
  for (let i = 0; i < propCertSparkles.length; i++) {
    const spark = propCertSparkles[i];
    const twinkle = Math.max(0, osc(t, 3.4, i * 1.31));
    const drift = t * 0.22 + spark.userData.propAngle;
    spark.position.set(122.6 + Math.cos(drift) * spark.userData.propRadius, 1.05 + Math.sin(drift * 1.3) * 0.72, 1.25);
    spark.material.opacity = twinkle * twinkle * 0.75 * hold;
    const sparkScale = 0.12 + twinkle * 0.2;
    spark.scale.set(sparkScale, sparkScale, 1);
  }
});
// Procedural polish layer: foreground parallax, background depth, ground scatter, camera micro-motion.
const polishRoot = grp(scene, 0, 0, 0, 'polishRoot');
function polishScatter(parent, seed, count, area, make) {
  const r = rng(seed);
  const items = [];
  for (let i = 0; i < count; i++) {
    const x = rand(r, area[0], area[1]);
    const z = rand(r, area[2], area[3]);
    const s = rand(r, 0.6, 1.5);
    const rot = r() * TAU;
    const item = make(x, z, s, rot, r, i);
    if (item) items.push(item);
  }
  return items;
}
const polishSnowMat = MAT(0xf4f8ff, { roughness: 0.95 });
const polishStoneMat = MAT(0x6a7280, { roughness: 0.9, flatShading: true });
const polishTwigMat = MAT(0x4a3421, { roughness: 0.95 });
const polishPineMat = MAT(0x17382f, { roughness: 0.92, flatShading: true });
const polishPineSnowMat = MAT(0xdfeaf8, { roughness: 0.95, flatShading: true });
function polishPine(parent, x, z, s, lean, r) {
  const g = grp(parent, x, 0, z);
  g.rotation.z = lean;
  const trunkH = 1.1 * s;
  cyl(g, 0.07 * s, 0.11 * s, trunkH, 7, 0, trunkH / 2, 0, polishTwigMat, {});
  const tiers = 5 + Math.floor(r() * 3);
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers;
    const y = trunkH + u * 2.6 * s;
    const rad = (1.05 - u * 0.72) * s;
    cone(g, rad, 0.85 * s, 9, 0, y, 0, polishPineMat, { ry: r() * TAU });
    cone(g, rad * 0.82, 0.3 * s, 9, 0.03 * s, y + 0.3 * s, 0.02 * s, polishPineSnowMat, { cast: false });
  }
  cone(g, 0.16 * s, 0.55 * s, 8, 0, trunkH + 2.85 * s, 0, polishPineMat, {});
  return g;
}
const polishForestFG = grp(polishRoot, 0, 0, 0, 'polishForestFG');
polishScatter(polishForestFG, 4101, 26, [112, 132, -9, -4.5], (x, z, s, rot, r) =>
  polishPine(polishForestFG, x, z, s * 1.25, rand(r, -0.04, 0.04), r));
polishScatter(polishForestFG, 4102, 8, [114, 130, 3.4, 4.3], (x, z, s, rot, r) =>
  (x > 118.5 && x < 126.5) ? null : polishPine(polishForestFG, x, z, s * 0.55, rand(r, -0.05, 0.05), r));
const polishGroundDetail = grp(polishRoot, 0, 0, 0, 'polishGroundDetail');
polishScatter(polishGroundDetail, 4201, 90, [113, 131, -4, 4.5], (x, z, s, rot, r) =>
  sph(polishGroundDetail, 0.09 * s, x, 0.03, z, r() > 0.45 ? polishStoneMat : polishSnowMat,
    { sy: 0.45, ry: rot, cast: false }));
polishScatter(polishGroundDetail, 4202, 70, [114, 130, -3.5, 4], (x, z, s, rot, r) =>
  cyl(polishGroundDetail, 0.016, 0.022, 0.55 * s, 5, x, 0.05, z, polishTwigMat,
    { rz: Math.PI / 2 - 0.12, ry: rot, cast: false }));
polishScatter(polishGroundDetail, 4203, 46, [115, 129, -3, 3.6], (x, z, s, rot, r) =>
  cone(polishGroundDetail, 0.16 * s, 0.5 * s, 7, x, 0.2 * s, z, polishPineMat, { ry: rot }));
const polishSparkles = pointsSys(polishRoot, 260, { size: 0.055, color: 0xffffff, opacity: 0.85 });
{
  const r = rng(4301);
  for (let i = 0; i < 260; i++) {
    polishSparkles.pos[i * 3] = rand(r, 114, 130);
    polishSparkles.pos[i * 3 + 1] = rand(r, 0.04, 0.5);
    polishSparkles.pos[i * 3 + 2] = rand(r, -4, 4.5);
  }
  polishSparkles.attr.needsUpdate = true;
}
const polishHills = grp(polishRoot, 0, 0, 0, 'polishHills');
{
  const r = rng(4401);
  for (let i = 0; i < 9; i++) {
    const x = 104 + i * 4.6 + rand(r, -1, 1);
    const h = rand(r, 3.2, 6.4);
    cone(polishHills, rand(r, 4.5, 7.5), h, 7, x, h / 2 - 0.4, -17 - r() * 6,
      MAT(0x2c4460, { roughness: 1, flatShading: true }), { ry: r() * TAU, cast: false });
    cone(polishHills, rand(r, 1.4, 2.2), h * 0.34, 7, x, h * 0.86, -17 - r() * 6,
      polishSnowMat, { cast: false });
  }
}
const polishVillage = grp(polishRoot, 0, 0, 0, 'polishVillage');
{
  const r = rng(4501);
  const wallMats = [MAT(0x5a4a3a), MAT(0x6b5a48), MAT(0x4e4238)];
  const roofMat = MAT(0x333a48, { flatShading: true });
  const winMat = BASIC(0xffc46b);
  for (let i = 0; i < 14; i++) {
    const x = 112 + i * 1.55 + rand(r, -0.4, 0.4);
    const z = -12.5 - r() * 2.5;
    const w = rand(r, 0.9, 1.4), h = rand(r, 0.7, 1.15);
    box(polishVillage, w, h, 0.9, x, h / 2, z, wallMats[i % 3], { cast: false });
    cone(polishVillage, w * 0.78, 0.55, 4, x, h + 0.27, z, roofMat, { ry: Math.PI / 4, cast: false });
    for (let k = 0; k < 3; k++) {
      if (r() > 0.35) pln(polishVillage, 0.13, 0.17, x + rand(r, -w / 3, w / 3), rand(r, 0.3, h - 0.15), z + 0.46, winMat, { cast: false, recv: false });
    }
  }
  box(polishVillage, 0.85, 2.3, 0.85, 121.5, 1.15, -13.4, wallMats[1], { cast: false });
  cone(polishVillage, 0.72, 1.5, 4, 121.5, 3.05, -13.4, roofMat, { ry: Math.PI / 4, cast: false });
  pln(polishVillage, 0.2, 0.34, 121.5, 1.85, -12.96, winMat, { cast: false, recv: false });
}
const polishWreckDetail = grp(polishRoot, 0, 0, 0, 'polishWreckDetail');
polishScatter(polishWreckDetail, 4601, 80, [174, 190, -4.5, 4.5], (x, z, s, rot, r) =>
  box(polishWreckDetail, rand(r, 0.14, 0.5), 0.05, rand(r, 0.1, 0.34), x, 0.05, z,
    MAT(r() > 0.5 ? 0x2e2a26 : 0x4c463c, { roughness: 0.85, metalness: 0.35 }),
    { ry: rot, rz: rand(r, -0.25, 0.25), cast: false }));
polishScatter(polishWreckDetail, 4602, 18, [175, 189, -7, -4.6], (x, z, s, rot, r) =>
  polishPine(polishWreckDetail, x, z, s, rand(r, -0.05, 0.05), r));
const polishSkyFG = grp(polishRoot, 0, 0, 0, 'polishSkyFG');
const polishCloudWisps = [];
{
  const r = rng(4701);
  for (let i = 0; i < 34; i++) {
    const m = sprite(polishSkyFG, smokeTex(), rand(r, -9, 9), rand(r, 1.5, 11), rand(r, 2.5, 6),
      rand(r, 2.4, 5.2), rand(r, 1.1, 2.2), { opacity: rand(r, 0.1, 0.3), color: 0x8fa8d8 });
    polishCloudWisps.push({ m, speed: rand(r, 0.7, 1.9), x0: m.position.x, y0: m.position.y, ph: r() * TAU });
  }
}
const polishInteriorFG = grp(polishRoot, 0, 0, 0, 'polishInteriorFG');
{
  const pipeMat = MAT(0x39424e, { roughness: 0.55, metalness: 0.55 });
  const cableMat = MAT(0x1e222b, { roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    cyl(polishInteriorFG, 0.022, 0.022, 13.5, 8, 61.1, 2.62 - i * 0.09, 1.35, pipeMat, { rz: Math.PI / 2, cast: false });
  }
  const r = rng(4801);
  for (let i = 0; i < 22; i++) {
    const x = 54.8 + i * 0.62;
    tor(polishInteriorFG, 0.06, 0.013, x, 2.42, 1.35, cableMat, { ry: Math.PI / 2, cast: false });
    if (r() > 0.55) box(polishInteriorFG, 0.16, 0.22, 0.07, x, 2.05, 1.32, pipeMat, { cast: false });
  }
}
const polishOfficeDetail = grp(polishRoot, 0, 0, 0, 'polishOfficeDetail');
{
  const r = rng(4901);
  const bookCols = [0x7a3b32, 0x33506b, 0x4c6038, 0x8a6d3b, 0x5b3a5e, 0x704838];
  for (let shelf = 0; shelf < 3; shelf++) {
    let x = 236.4;
    while (x < 238.6) {
      const w = rand(r, 0.07, 0.14), h = rand(r, 0.34, 0.5);
      box(polishOfficeDetail, w, h, 0.26, x + w / 2, 0.75 + shelf * 0.62 + h / 2, -1.85,
        MAT(bookCols[Math.floor(r() * bookCols.length)], { roughness: 0.9 }),
        { rz: r() > 0.88 ? 0.14 : 0, cast: false });
      x += w + 0.012;
    }
    box(polishOfficeDetail, 2.5, 0.05, 0.34, 237.5, 0.72 + shelf * 0.62, -1.85, MAT(0x523a24), { cast: false });
  }
}
onFrame((t) => {
  const forestVis = (t >= 51.5 && t < 69.6) || t >= 79.8;
  polishForestFG.visible = forestVis;
  polishGroundDetail.visible = forestVis;
  polishSparkles.pts.visible = forestVis;
  polishHills.visible = forestVis;
  polishVillage.visible = forestVis;
  polishSparkles.mat.opacity = 0.55 + 0.4 * Math.abs(Math.sin(t * 2.7));
  polishWreckDetail.visible = t >= 69.2 && t < 76.4;
  polishInteriorFG.visible = t >= 16.2 && t < 44.6;
  polishOfficeDetail.visible = t >= 76.0 && t < 80.3;
  const skyVis = t < 12.6 || (t >= 20.7 && t < 52);
  polishSkyFG.visible = skyVis;
  if (skyVis) {
    const fallSpeed = (t < 12.6 || t >= 42.4) ? 1 : 0.25;
    for (const w of polishCloudWisps) {
      const cycle = ((t * w.speed * fallSpeed + w.ph) % 12) - 6;
      w.m.position.y = w.y0 + cycle * 0.85;
      w.m.position.x = w.x0 + Math.sin(t * 0.4 + w.ph) * 0.35;
      w.m.material.opacity = 0.2 * (1 - Math.abs(cycle) / 6.5);
    }
  }
  const calm = (t >= 52 && t < 65.5) || t >= 80.1 ? 0.45 : 1;
  camera.position.x += Math.sin(t * 0.62) * 0.035 * calm;
  camera.position.y += Math.sin(t * 0.83 + 1.3) * 0.028 * calm;
  camera.rotation.z += Math.sin(t * 0.47) * 0.0035 * calm;
});
// Shot table: [start,end, eyeFrom,tgtFrom, eyeTo,tgtTo, fov] — new framing every ~2s, cuts on beats.
const SHOTS = [
[0.00, 2.00, [1.6, 5.6, 4.7], [-0.2, 6.1, 0], [-2.7, 6.7, 8.9], [0.2, 6.9, 0], 54],
[2.00, 3.60, [-4.9, 7.8, 8.6], [0.4, 6.4, 0], [-3.4, 6.9, 6.2], [0.1, 6.0, 0], 52],
[3.60, 5.50, [1.7, 6.3, 4.6], [0, 5.9, 0], [1.4, 6.1, 3.9], [0, 5.8, 0], 48],
[5.50, 8.40, [4.2, 7.4, 8.2], [0, 6.5, 0], [6.8, 9.2, 13.5], [0, 6.8, 0], 56],
[8.40, 10.20, [-2.2, 6.6, 5.2], [0, 6.0, 0], [-1.8, 6.4, 4.4], [0, 5.9, 0], 48],
[10.20, 12.50, [2.9, 5.2, 6.4], [0, 5.7, 0], [2.4, 5.4, 5.6], [0, 5.8, 0], 50],
[12.50, 14.60, [298.6, 2.7, 11.2], [300.8, 3.6, -4], [303.4, 2.9, 10.6], [306.8, 3.7, -4], 50],
[14.60, 16.40, [-9.5, 11.5, 13.0], [0, 9.2, 0], [-8.0, 11.0, 11.4], [0, 9.2, 0], 52],
[16.40, 18.60, [55.0, 1.45, 4.6], [55.4, 1.1, 0], [55.3, 1.4, 4.0], [55.4, 1.08, 0], 50],
[18.60, 20.90, [57.4, 1.95, 4.4], [55.9, 1.15, 0], [57.0, 1.88, 3.9], [55.9, 1.12, 0], 50],
[20.90, 22.60, [-8.6, 10.8, 11.8], [0, 9.2, 0], [-7.4, 10.4, 10.6], [0, 9.1, 0], 52],
[22.60, 24.20, [58.6, 1.95, 5.0], [57.4, 1.05, 0], [58.3, 1.88, 4.5], [57.4, 1.03, 0], 52],
[24.20, 26.10, [58.4, 1.15, 4.8], [57.0, 1.25, 0], [58.0, 1.3, 4.2], [56.9, 1.2, 0], 52],
[26.10, 28.00, [57.6, 1.8, 4.2], [56.7, 1.15, 0.2], [57.3, 1.74, 3.7], [56.7, 1.12, 0.2], 47],
[28.00, 29.60, [57.6, 1.25, 4.9], [57.9, 1.1, 0], [59.4, 1.45, 4.5], [59.2, 1.05, 0], 52],
[29.60, 31.60, [59.7, 1.95, 4.9], [60.7, 1.05, 0], [60.3, 1.88, 4.5], [61.5, 1.05, 0], 50],
[31.60, 33.40, [60.0, 2.45, 4.4], [61.7, 0.95, 0], [60.4, 2.3, 3.8], [61.7, 0.95, 0], 50],
[33.40, 36.70, [59.3, 1.95, 4.9], [60.3, 1.08, 0], [59.0, 1.88, 4.5], [59.8, 1.06, 0], 50],
[36.70, 39.30, [58.0, 2.3, 4.9], [59.1, 1.2, 0], [58.6, 1.75, 3.9], [59.1, 0.55, 0], 50],
[39.30, 40.80, [57.9, 1.9, 4.4], [59.0, 1.1, 0], [58.2, 1.84, 3.9], [59.0, 1.08, 0], 48],
[40.80, 42.60, [57.7, 2.0, 4.9], [59.0, 0.85, 0], [58.1, 1.9, 4.4], [59.0, 0.75, 0], 50],
[42.60, 44.60, [2.8, 4.7, 7.6], [0, 6.3, 0], [1.9, 4.9, 6.2], [0, 6.0, 0], 54],
[44.60, 46.70, [-3.2, 6.1, 7.4], [0, 6.7, 0], [-6.8, 10.8, 13.8], [0, 6.4, 0], 56],
[46.70, 49.10, [2.6, 4.8, 6.4], [0, 6.1, 0], [1.8, 5.1, 5.2], [0, 5.9, 0], 52],
[49.10, 52.00, [-2.6, 6.4, 6.6], [0, 5.9, 0], [-2.2, 6.2, 5.8], [0, 5.8, 0], 50],
[52.00, 54.90, [123.9, 2.1, 5.6], [121.5, 0.75, 0], [123.3, 1.95, 4.9], [121.5, 0.72, 0], 50],
[54.90, 56.80, [122.9, 1.7, 4.0], [121.6, 0.9, 0], [122.6, 1.62, 3.5], [121.6, 0.88, 0], 48],
[56.80, 58.30, [123.6, 2.0, 5.2], [121.8, 0.95, 0], [123.1, 1.9, 4.6], [121.8, 0.93, 0], 50],
[58.30, 60.10, [113.8, 7.4, 11.5], [118.6, 3.2, 0], [115.8, 5.4, 8.8], [118.8, 2.9, 0], 54],
[60.10, 61.70, [121.2, 4.4, 7.4], [119.6, 2.6, 0], [120.6, 4.0, 6.6], [120.0, 2.3, 0], 52],
[61.70, 63.60, [125.4, 3.6, 8.4], [121.5, 0.8, 0], [124.0, 1.7, 6.0], [121.5, 0.7, 0], 52],
[63.60, 65.50, [123.4, 1.9, 5.2], [121.6, 0.95, 0], [123.0, 1.8, 4.6], [121.6, 0.92, 0], 48],
[65.50, 67.30, [126.3, 2.5, 8.6], [123.6, 1.05, 0], [125.8, 2.4, 7.9], [123.6, 1.03, 0], 52],
[67.30, 69.40, [125.5, 2.15, 7.4], [123.5, 1.1, 0], [125.35, 2.12, 7.25], [123.5, 1.09, 0], 50],
[69.40, 71.60, [185.6, 2.7, 8.2], [181.8, 1.1, 0], [184.8, 2.55, 7.4], [181.8, 1.08, 0], 52],
[71.60, 73.90, [184.4, 2.0, 5.6], [182.4, 0.95, 0], [184.0, 1.92, 5.0], [182.4, 0.93, 0], 50],
[73.90, 76.20, [184.6, 2.1, 6.0], [182.5, 1.1, 0], [184.1, 2.0, 5.4], [182.5, 1.08, 0], 50],
[76.20, 78.20, [244.3, 2.3, 7.4], [241.5, 1.1, 0], [243.8, 2.2, 6.7], [241.5, 1.08, 0], 50],
[78.20, 80.10, [243.5, 2.0, 6.0], [241.6, 1.1, 0], [243.25, 1.97, 5.75], [241.6, 1.09, 0], 48],
[80.10, 82.60, [124.6, 2.3, 6.8], [122.2, 1.1, 0], [124.1, 2.2, 6.1], [122.2, 1.08, 0], 50],
[82.60, 85.32, [124.1, 0.82, 5.4], [122.3, 1.28, 0], [123.85, 0.92, 4.9], [122.3, 1.26, 0], 48],
];
function shotAt(t) {
  for (let i = 0; i < SHOTS.length; i++) if (t < SHOTS[i][1] || i === SHOTS.length - 1) return SHOTS[i];
  return SHOTS[SHOTS.length - 1];
}
function cameraAt(t) {
  const s = shotAt(t);
  const u = sstep(seg(t, s[0], s[1]));
  const eye = [lerp(s[2][0], s[4][0], u), lerp(s[2][1], s[4][1], u), lerp(s[2][2], s[4][2], u)];
  const tgt = [lerp(s[3][0], s[5][0], u), lerp(s[3][1], s[5][1], u), lerp(s[3][2], s[5][2], u)];
  const hit = shakeAt(t, 21.35, 0.7, 0.14);
  const boom = shakeAt(t, 44.75, 0.9, 0.17);
  const land = shakeAt(t, 62.1, 0.6, 0.1);
  const vib = (t > 12.5 && t < 44.6) ? Math.sin(t * 47) * 0.012 : 0;
  eye[0] += hit[0] + boom[0] + land[0];
  eye[1] += hit[1] + boom[1] + land[1] + vib;
  camera.position.set(eye[0], eye[1], eye[2]);
  camera.lookAt(tgt[0], tgt[1], tgt[2]);
  const fov = s[6] + ((t > 46.7 && t < 49.1) ? Math.sin(seg(t, 46.7, 49.1) * Math.PI) * 5 : 0);
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  moonKey.target.position.set(tgt[0], 0, tgt[2]);
  moonKey.position.set(tgt[0] - 14, 26, tgt[2] + 12);
  dawnLight.target.position.set(tgt[0], 0, tgt[2]);
  dawnLight.position.set(tgt[0] + 24, 11, tgt[2] + 16);
}
function P(actor, pose, at, extra = {}) {
  const merged = Object.assign({}, pose, extra, { at });
  if (merged.blink === undefined) merged.blink = blinkAt(merged._t || 0, merged._seed || 1);
  actor.pose(camera, merged);
}
function hideActor(actor) { actor.pose(camera, { at: [0, -60, 0], shadow: false }); }
function keyPos(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], u = sstep(seg(t, a[0], b[0]));
      return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];
    }
  }
  return keys[keys.length - 1].slice(1);
}
function nicholasAt(t) {
  const A = ACTORS.nicholas;
  const burn = t < 26 ? 0 : t < 44 ? seg(t, 26, 33) * 0.75 : 0.75;
  const base = { _t: t, _seed: 1, burn, helmet: t < 52 ? 1 : 0 };
  if (t < 12.5) {
    const pos = keyPos(t, [[0, -0.6, 5.1, 0.6], [3.6, 0, 5.0, 0.4], [8.4, 0.2, 5.05, 0.3], [12.5, 0, 5.0, 0.4]]);
    pos[1] += Math.sin(t * 2.3) * 0.14;
    pos[0] += Math.sin(t * 1.4) * 0.12;
    let pose = (typeof fallPose === 'function') ? fallPose(t, 0) : POSES.fallSpread;
    if (t > 3.6 && t < 5.5) pose = poseBlend(pose, POSES.reachGrab, pulse(t, 3.6, 4.5, 5.5));
    if (t > 8.4) pose = poseBlend(pose, POSES.fallBack, win(t, 8.4, 10.2) * 0.65);
    P(A, pose, pos, Object.assign({ shadow: false, expression: t < 8.4 ? 'surprised' : 'sad', gaze: Math.sin(t * 0.9) * 0.5 }, base));
    return;
  }
  if (t < 16.4) { hideActor(A); return; }
  if (t < 20.9) {
    const scan = Math.sin(t * 0.85) * 0.8;
    const pose = Object.assign({}, POSES.sitGunner, { gaze: scan, tilt: Math.sin(t * 0.85 + 0.4) * 0.09 });
    P(A, pose, [55.35, 0.42, 0.15], Object.assign({ expression: 'deadpan', floor: 0 }, base));
    return;
  }
  if (t < 24.2) {
    const u = seg(t, 20.9, 22.2);
    const pos = keyPos(t, [[20.9, 55.35, 0.42, 0.15], [21.6, 55.9, 0.1, 0.3], [22.4, 56.6, 0, 0.35], [24.2, 57.2, 0, 0.35]]);
    let pose = poseBlend(POSES.sitGunner, POSES.recoil, win(t, 21.3, 21.7));
    if (t > 22.4) pose = poseBlend(POSES.recoil, POSES.stand, win(t, 22.4, 23.4));
    P(A, pose, pos, Object.assign({ expression: 'surprised', gaze: 0.7, floor: 0 }, base));
    return;
  }
  if (t < 28.9) {
    const pos = keyPos(t, [[24.2, 57.2, 0, 0.35], [26.1, 56.4, 0, 0.3], [28.9, 56.9, 0, 0.35]]);
    let pose = POSES.trappedBack;
    if (t > 26.1) pose = poseBlend(POSES.trappedBack, POSES.recoil, pulse(t, 26.1, 27.4, 28.9));
    P(A, pose, pos, Object.assign({ expression: 'surprised', gaze: -0.6, mouth: t > 26.1 ? 0.7 : 0.3, floor: 0 }, base));
    return;
  }
  if (t < 33.4) {
    const run = (typeof gaitPose === 'function') ? gaitPose(t, 2.6, true) : POSES.runA;
    const pos = keyPos(t, [[28.9, 56.9, 0, 0.35], [30.4, 59.6, 0, 0.3], [31.4, 61.3, 0, 0.3], [33.4, 61.5, 0, 0.3]]);
    let pose = run;
    if (t > 31.2) pose = poseBlend(run, POSES.reachGrab, win(t, 31.2, 31.9));
    if (t > 32.4) pose = poseBlend(POSES.reachGrab, POSES.recoil, win(t, 32.4, 33.0));
    P(A, pose, pos, Object.assign({ expression: 'surprised', gaze: 0.8, floor: 0 }, base));
    return;
  }
  if (t < 39.3) {
    const pos = keyPos(t, [[33.4, 61.5, 0, 0.3], [35.5, 60.2, 0, 0.3], [37.5, 59.3, 0, 0.3], [39.3, 59.1, 0, 0.3]]);
    let pose = POSES.trappedBack;
    if (t > 36.7) pose = poseBlend(POSES.trappedBack, POSES.turnLook, win(t, 36.7, 37.8));
    P(A, pose, pos, Object.assign({ expression: 'sad', gaze: t > 36.7 ? 0.2 : -0.8, floor: 0 }, base));
    return;
  }
  if (t < 42.6) {
    const pos = keyPos(t, [[39.3, 59.1, 0, 0.3], [40.8, 59.0, 0, 0.3], [41.8, 59.0, -0.55, 0.3], [42.6, 59.0, -1.7, 0.3]]);
    let pose = poseBlend(POSES.turnLook, POSES.fallBack, win(t, 40.6, 41.8));
    P(A, pose, pos, Object.assign({ expression: 'surprised', gaze: 0, floor: 0, shadow: t < 41.4 }, base));
    return;
  }
  if (t < 52) {
    const pos = keyPos(t, [[42.6, 0.4, 5.6, 0.4], [44.6, 0.1, 5.2, 0.4], [47, 0, 5.0, 0.4], [52, 0, 4.7, 0.4]]);
    pos[1] += Math.sin(t * 2.1) * 0.13;
    const limp = win(t, 49.1, 50.2);
    let pose = (typeof fallPose === 'function') ? fallPose(t, limp) : POSES.fallLimp;
    P(A, pose, pos, Object.assign({
      shadow: false, expression: limp > 0.5 ? 'drowsy' : 'surprised',
      blink: limp > 0.5 ? 1 : blinkAt(t, 1), gaze: 0,
    }, base));
    return;
  }
  if (t < 58.3) {
    if (t < 55.5) {
      const stir = win(t, 53.6, 54.9);
      const pose = poseBlend(POSES.snowSit, POSES.turnLook, stir * 0.5);
      P(A, pose, [121.5, 0.02, 0.45], Object.assign({
        expression: stir > 0.4 ? 'surprised' : 'drowsy', blink: stir > 0.4 ? blinkAt(t, 1) : 1,
        gaze: Math.sin(t * 0.7) * 0.6 * stir, floor: 0,
      }, base));
    } else if (t < 56.8) {
      const pose = poseBlend(POSES.snowSit, POSES.snowStand, win(t, 55.5, 56.4));
      P(A, pose, [121.5, 0.02, 0.45], Object.assign({ expression: 'surprised', gaze: 0.3, floor: 0 }, base));
    } else {
      let pose = POSES.checkArm;
      if (t > 57.3) pose = poseBlend(POSES.checkArm, POSES.checkLeg, win(t, 57.3, 57.8));
      P(A, pose, [121.6, 0, 0.45], Object.assign({ expression: 'happy', gaze: -0.3, floor: 0 }, base));
    }
    return;
  }
  if (t < 65.5) {
    const pos = keyPos(t, [[58.3, 118.6, 3.6, 0.3], [60.1, 119.9, 2.2, 0.35], [61.7, 120.9, 0.9, 0.4], [62.3, 121.5, 0.05, 0.45], [65.5, 121.5, 0.02, 0.45]]);
    let pose = (typeof fallPose === 'function') ? fallPose(t * 0.7, 0.25) : POSES.fallSpread;
    if (t > 62.1) pose = poseBlend(pose, POSES.snowSit, win(t, 62.1, 62.9));
    P(A, pose, pos, Object.assign({ expression: t > 62.6 ? 'happy' : 'surprised', shadow: t > 61.7, floor: 0 }, base));
    return;
  }
  if (t < 69.4) {
    const pos = keyPos(t, [[65.5, 121.6, 0, 0.45], [66.6, 122.0, 0, 0.45], [69.4, 122.1, 0, 0.45]]);
    let pose = poseBlend(POSES.snowStand, POSES.handsUp, win(t, 65.7, 66.4));
    if (t > 67.3) pose = poseBlend(POSES.handsUp, POSES.pointSky, pulse(t, 67.5, 68.2, 69.2));
    P(A, pose, pos, Object.assign({ expression: 'sad', gaze: 0.75, floor: 0 }, base));
    return;
  }
  if (t < 76.2) {
    const walk = (typeof gaitPose === 'function') ? gaitPose(t, 1.15, false) : POSES.walkA;
    const pos = keyPos(t, [[69.4, 179.6, 0, 0.7], [71.4, 181.2, 0, 0.6], [73.9, 181.5, 0, 0.55], [76.2, 181.7, 0, 0.55]]);
    let pose = walk;
    if (t > 71.6) pose = poseBlend(walk, POSES.stand, win(t, 71.6, 72.2));
    if (t > 73.9) pose = poseBlend(POSES.stand, POSES.handshake, win(t, 74.3, 75.0));
    P(A, pose, pos, Object.assign({ expression: t > 74.5 ? 'happy' : 'sad', gaze: 0.6, floor: 0 }, base));
    return;
  }
  if (t < 80.1) {
    const pos = [240.6, 0, 0.75];
    let pose = POSES.stand;
    if (t > 78.6) pose = poseBlend(POSES.stand, POSES.holdPaper, win(t, 78.6, 79.4));
    P(A, pose, pos, Object.assign({ expression: t > 78.6 ? 'happy' : 'deadpan', gaze: 0.55, floor: 0 }, base));
    return;
  }
  const pose = poseBlend(POSES.holdPaper, POSES.presentCert, win(t, 80.4, 81.4));
  P(A, pose, [122.75, 0, 0.55], Object.assign({
    expression: 'happy', gaze: Math.sin(t * 0.5) * 0.25, floor: 0,
    hip: [0, 0.56 + breathe(t, 1)],
  }, base));
}
function crewAt(t) {
  const A = ACTORS.crewA, B = ACTORS.crewB;
  if (t < 16.4 || t > 44.6) { hideActor(A); hideActor(B); return; }
  const panic = win(t, 21.3, 24.5);
  const posA = keyPos(t, [[16.4, 67.3, 0.35, -0.2], [24.2, 67.3, 0.35, -0.2], [30, 66.6, 0, 0.2], [38, 65.8, 0, 0.25], [44.6, 65.4, 0, 0.25]]);
  let poseA = POSES.sitGunner;
  if (t > 24.2) poseA = poseBlend(POSES.sitGunner, POSES.recoil, panic);
  if (t > 30) poseA = poseBlend(POSES.recoil, POSES.trappedBack, win(t, 30, 33));
  P(A, poseA, posA, { _t: t, _seed: 3, expression: panic > 0.4 ? 'surprised' : 'deadpan', gaze: -0.5, floor: 0 });
  const posB = keyPos(t, [[16.4, 65.9, 0.3, 0.45], [24.2, 65.9, 0.3, 0.45], [29, 64.8, 0, 0.4], [36, 64.2, 0, 0.4], [44.6, 63.9, 0, 0.4]]);
  let poseB = POSES.writeDesk;
  if (t > 21.3) poseB = poseBlend(POSES.writeDesk, POSES.recoil, win(t, 21.3, 22.2));
  if (t > 29) poseB = poseBlend(POSES.recoil, POSES.trappedBack, win(t, 29, 32));
  P(B, poseB, posB, { _t: t, _seed: 5, expression: panic > 0.4 ? 'surprised' : 'deadpan', gaze: 0.45, floor: 0 });
}
function germansAt(t) {
  const A = ACTORS.germanA, B = ACTORS.germanB, C = ACTORS.germanC;
  const rifles = (typeof RIFLES !== 'undefined') ? RIFLES : [];
  function rifle(i, x, y, z, rz, visible) {
    if (!rifles[i]) return;
    rifles[i].visible = visible;
    rifles[i].position.set(x, y, z);
    rifles[i].rotation.set(0, 0, rz);
  }
  if (t < 65.5) { hideActor(A); hideActor(B); hideActor(C); rifle(0, 0, -60, 0, 0, false); rifle(1, 0, -60, 0, 0, false); rifle(2, 0, -60, 0, 0, false); return; }
  if (t < 69.4) {
    const walk = (typeof gaitPose === 'function') ? gaitPose(t, 1.5, false) : POSES.walkA;
    const posA = keyPos(t, [[65.5, 127.5, 0, 0.7], [66.8, 124.6, 0, 0.85], [69.4, 124.3, 0, 0.85]]);
    const posB = keyPos(t, [[65.5, 128.3, 0, 1.9], [67.0, 124.9, 0, 2.0], [69.4, 124.7, 0, 2.0]]);
    const posC = keyPos(t, [[65.5, 127.9, 0, -0.4], [67.2, 125.3, 0, -0.25], [69.4, 125.0, 0, -0.25]]);
    let poseA = t < 66.8 ? walk : POSES.aimRifle;
    if (t > 67.3) poseA = poseBlend(POSES.aimRifle, POSES.headShake, pulse(t, 67.5, 68.2, 69.2));
    P(A, poseA, posA, { _t: t, _seed: 7, expression: 'angry', gaze: -0.85, floor: 0 });
    let poseB = t < 67.0 ? walk : POSES.aimRifle;
    if (t > 67.6) poseB = poseBlend(POSES.aimRifle, POSES.shrug, pulse(t, 67.8, 68.5, 69.3));
    P(B, poseB, posB, { _t: t, _seed: 9, expression: 'surprised', gaze: -0.8, floor: 0 });
    P(C, t < 67.2 ? walk : POSES.lowerRifle, posC, { _t: t, _seed: 11, expression: 'deadpan', gaze: -0.75, floor: 0 });
    rifle(0, posA[0] - 0.42, 1.02, posA[2] + 0.12, 1.35, true);
    rifle(1, posB[0] - 0.42, 1.0, posB[2] + 0.12, 1.3, true);
    rifle(2, posC[0] - 0.3, 0.82, posC[2] + 0.12, 0.55, true);
    return;
  }
  if (t < 76.2) {
    const walk = (typeof gaitPose === 'function') ? gaitPose(t, 1.2, false) : POSES.walkA;
    const posA = keyPos(t, [[69.4, 184.6, 0, -0.5], [71.4, 183.4, 0, -0.4], [76.2, 183.2, 0, -0.4]]);
    const posB = keyPos(t, [[69.4, 185.2, 0, 0.95], [71.8, 183.1, 0, 0.8], [72.8, 182.75, 0, 0.72], [74.2, 183.0, 0, 0.7], [76.2, 183.0, 0, 0.7]]);
    const posC = keyPos(t, [[69.4, 185.6, 0, -1.6], [71.6, 184.2, 0, -1.5], [76.2, 184.0, 0, -1.5]]);
    let poseA = t < 71.4 ? walk : POSES.stand;
    if (t > 74.3) poseA = poseBlend(POSES.stand, POSES.handshake, win(t, 74.3, 75.0));
    P(A, poseA, posA, { _t: t, _seed: 7, expression: t > 74.5 ? 'happy' : 'deadpan', gaze: -0.7, floor: 0 });
    let poseB = t < 71.8 ? walk : POSES.searchBend;
    if (t > 72.4) poseB = poseBlend(POSES.searchBend, POSES.pickUp, win(t, 72.4, 73.0));
    if (t > 73.6) poseB = poseBlend(POSES.pickUp, POSES.presentCert, win(t, 73.6, 74.2));
    P(B, poseB, posB, { _t: t, _seed: 9, expression: t > 73.6 ? 'surprised' : 'deadpan', gaze: -0.55, floor: 0 });
    P(C, t < 71.6 ? walk : POSES.lowerRifle, posC, { _t: t, _seed: 11, expression: 'deadpan', gaze: -0.65, floor: 0 });
    rifle(0, posA[0] + 0.34, 0.78, posA[2] + 0.1, 0.35, true);
    rifle(1, posB[0] + 0.36, 0.76, posB[2] + 0.1, 0.3, t < 72.2);
    rifle(2, posC[0] - 0.3, 0.82, posC[2] + 0.12, 0.55, true);
    return;
  }
  if (t < 80.1) {
    const posA = [242.3, 0, 0.1];
    let poseA = POSES.writeDesk;
    if (t > 77.8) poseA = poseBlend(POSES.writeDesk, POSES.stampPaper, pulse(t, 78.2, 78.75, 79.3));
    if (t > 79.3) poseA = poseBlend(POSES.stampPaper, POSES.presentCert, win(t, 79.3, 79.9));
    P(A, poseA, posA, { _t: t, _seed: 7, expression: t > 79.3 ? 'happy' : 'deadpan', gaze: -0.45, floor: 0 });
    P(B, POSES.stand, [243.6, 0, -0.9], { _t: t, _seed: 9, expression: 'deadpan', gaze: -0.6, floor: 0 });
    P(C, POSES.stand, [239.2, 0, -1.1], { _t: t, _seed: 11, expression: 'deadpan', gaze: 0.5, floor: 0 });
    rifle(0, 0, -60, 0, 0, false); rifle(1, 0, -60, 0, 0, false); rifle(2, 0, -60, 0, 0, false);
    return;
  }
  hideActor(A); hideActor(B); hideActor(C);
  rifle(0, 0, -60, 0, 0, false); rifle(1, 0, -60, 0, 0, false); rifle(2, 0, -60, 0, 0, false);
}
// Verb-by-verb beat table: [start, verb, actor, contact, fireLightPos, fireIntensity]
const BEATS = [
[0.0, 'tumalon', 'nicholas', 'eroplano', [2.5, 10.5, 1.5], 260],
[3.6, 'walang parachute', 'nicholas', 'harness', [2.5, 10.5, 1.5], 240],
[5.6, 'labingwalong libong talampakan', 'nicholas', 'altimeter', [2.5, 10.5, 1.5], 200],
[8.4, 'pinili ang kamatayan', 'nicholas', 'apoy', [1.5, 9.8, 1.5], 300],
[12.6, 'marso 1944', 'formation', 'mapa', [300, 4, 4], 0],
[16.4, 'tail gunner', 'nicholas', 'turret guns', [55, 2, 2], 0],
[20.9, 'tinamaan', 'eroplano', 'flak', [1, 9.6, 1.5], 380],
[24.2, 'sumabog ang apoy', 'interior', 'fuselage', [64, 1.6, 1.2], 420],
[26.1, 'natunaw ang mask', 'nicholas', 'mask', [57, 1.6, 1.2], 380],
[28.9, 'tumakbo', 'nicholas', 'parachute', [62.5, 1.5, 1.2], 420],
[33.4, 'walang takas', 'nicholas', 'apoy sa likod', [63, 1.6, 1.2], 460],
[36.8, 'tatlong milya pababa', 'nicholas', 'hatch', [60, 1.4, 1.2], 380],
[39.3, 'umikot', 'nicholas', 'hatch', [59.5, 1.4, 1.2], 360],
[40.8, 'binuksan ang pinto', 'nicholas', 'hatch door', [59.5, 1.2, 1.2], 340],
[42.6, 'tumalon paatras', 'nicholas', 'dilim', [1, 9.6, 1.5], 420],
[44.6, 'sumabog ang eroplano', 'eroplano', 'langit', [0, 9.5, 1.5], 900],
[47.0, 'bumulusok', 'nicholas', 'hangin', [0, 8, 1.5], 180],
[49.1, 'nawalan ng malay', 'nicholas', 'hangin', [0, 8, 1.5], 80],
[52.0, 'nagising sa niyebe', 'nicholas', 'niyebe', [121.5, 1.6, 1.5], 0],
[55.5, 'buhay walang bali', 'nicholas', 'katawan', [121.5, 1.6, 1.5], 0],
[58.3, 'sanga ang sumalo', 'puno', 'sanga', [119, 3.4, 1.5], 0],
[61.7, 'niyebe ang sumalo', 'niyebe', 'bagsak', [121.5, 1.2, 1.5], 0],
[65.5, 'nahuli ng mga aleman', 'aleman', 'rifle', [124, 1.8, 1.5], 0],
[67.3, 'hindi naniwala', 'aleman', 'kuwento', [124, 1.8, 1.5], 0],
[69.4, 'hinanap ang labi', 'aleman', 'wreck', [182, 1.6, 1.5], 60],
[72.1, 'nakita ang sunog na parachute', 'aleman', 'parachute', [182.6, 1.2, 1.2], 40],
[74.5, 'naniwala', 'aleman', 'kamay', [182.4, 1.5, 1.2], 0],
[76.2, 'sertipiko', 'officer', 'papel', [241.6, 1.6, 1.2], 0],
[80.1, 'nabuhay dahil sa puno at niyebe', 'nicholas', 'sertipiko', [121.9, 1.8, 1.5], 0],
];
function beatAt(t) {
  let cur = BEATS[0];
  for (let i = 0; i < BEATS.length; i++) if (t >= BEATS[i][0]) cur = BEATS[i];
  return cur;
}
onFrame((t) => {
  const b = beatAt(t);
  const flick = 0.82 + 0.18 * Math.sin(t * 23.7) * Math.sin(t * 7.3 + 1.7);
  fireLight.position.set(b[4][0], b[4][1], b[4][2]);
  fireLight.intensity = b[5] * flick * 0.13;
  const dawn = win(t, 51.5, 56);
  const office = (t >= 76.2 && t < 80.1) ? 1 : 0;
  dawnLight.intensity = dawn * 1.55 + office * 0.5;
  hemi.intensity = 0.85 + dawn * 0.55 + office * 0.35;
  moonKey.intensity = 1.9 - dawn * 0.75;
  scene.background.setHex(t < 51.5 ? 0x0b1026 : t < 76.2 ? 0x27355e : t < 80.1 ? 0x2c2a33 : 0x33477a);
  scene.fog.color.setHex(t < 51.5 ? 0x141c38 : 0x3d4f7d);
  scene.fog.density = t < 51.5 ? 0.011 : 0.0075;
});
const CAPTIONS = [
[0.00, 0.90, "Tumalon si Nicholas"],
[0.90, 2.34, "Alkemade mula sa"],
[2.34, 3.52, "nasusunog na eroplano."],
[4.14, 4.90, "Walang parachute."],
[5.56, 6.98, "Labingwalong libong talampakan"],
[6.98, 7.90, "ang taas."],
[8.44, 9.20, "Pinili niya ang"],
[9.20, 10.46, "mabilis na kamatayan"],
[10.46, 11.44, "kaysa masunog"],
[11.44, 11.92, "nang buhay."],
[12.58, 13.86, "Marso isang libo"],
[13.86, 15.14, "siyam na raan"],
[15.14, 15.78, "apatnapu't apat noon."],
[16.40, 17.20, "Dalawampu't isang taong"],
[17.20, 18.54, "gulang siya tail"],
[18.54, 19.22, "gunner ng Lancaster"],
[19.22, 20.34, "bomber ng Britanya."],
[20.90, 21.82, "Biglang tinamaan ang"],
[21.82, 22.74, "eroplano nila sa"],
[22.74, 23.62, "ibabaw ng Germany."],
[24.24, 25.16, "Sumabog ang apoy"],
[25.16, 25.66, "sa loob."],
[26.08, 26.96, "Natunaw ang mask"],
[26.96, 28.30, "niya nasunog ang"],
[28.30, 28.88, "damit niya."],
[28.88, 30.02, "Tumakbo siya papunta"],
[30.02, 31.52, "sa parachute niya"],
[31.52, 32.46, "pero nagliliyab na"],
[32.46, 32.90, "rin ito."],
[33.42, 33.84, "Wala na"],
[33.84, 34.52, "siyang takas."],
[34.94, 35.34, "Sa likod"],
[35.34, 36.28, "niya apoy."],
[36.78, 38.46, "Sa labas tatlong"],
[38.46, 38.82, "milya pababa."],
[39.34, 40.38, "Kaya umikot siya."],
[40.82, 41.74, "Binuksan ang pinto"],
[41.74, 43.10, "at nagpaatras na"],
[43.10, 44.10, "tumalon sa dilim."],
[44.58, 45.76, "Sumabog ang eroplano"],
[45.76, 46.60, "sa ibabaw niya."],
[47.02, 47.92, "Bumulusok siya"],
[47.92, 48.76, "nang bumulusok."],
[49.10, 49.80, "Nawalan siya ng"],
[49.80, 51.30, "malay habang bumabagsak."],
[52.00, 52.76, "Tatlong oras ang"],
[52.76, 54.46, "lumipas nagising siya"],
[54.46, 54.94, "sa niyebe."],
[55.50, 57.16, "Buhay! Walang bali"],
[57.16, 58.22, "kahit isang buto."],
[58.22, 59.44, "Ang mga sanga"],
[59.44, 60.10, "ng puno ang"],
[60.10, 60.80, "unang sumalo"],
[60.80, 61.24, "sa kanya."],
[61.74, 63.02, "Tapos ang makapal"],
[63.02, 63.74, "na niyebe ang"],
[63.74, 64.36, "sumalo sa"],
[64.36, 65.02, "bagsak niya."],
[65.50, 66.14, "Nahuli siya ng"],
[66.14, 66.72, "mga Aleman."],
[67.28, 68.26, "Hindi sila naniwala"],
[68.26, 69.08, "sa kuwento niya."],
[69.38, 70.32, "Kaya hinanap nila"],
[70.32, 70.82, "ang labi"],
[70.82, 71.52, "ng eroplano."],
[72.10, 72.90, "Nakita nila ang"],
[72.90, 73.88, "sunog niyang parachute."],
[74.52, 74.90, "Doon lang"],
[74.90, 75.66, "sila naniwala."],
[76.24, 76.94, "Binigyan pa nila"],
[76.94, 78.18, "siya ng sertipiko"],
[78.18, 79.00, "na totoo ang"],
[79.00, 79.58, "pagtalon niya."],
[80.06, 81.06, "Ang lalaking piniling"],
[81.06, 82.82, "mamatay sa pagbagsak"],
[82.82, 83.80, "nabuhay dahil sa"],
[83.80, 84.98, "puno at niyebe."],
];
const hudScene = new THREE.Scene();
const hudCam = new THREE.OrthographicCamera(-540, 540, 960, -960, 0.1, 10);
hudCam.position.z = 5;
const capCanvas = document.createElement('canvas');
capCanvas.width = 1080; capCanvas.height = 300;
const capCtx = capCanvas.getContext('2d');
const capTex = new THREE.CanvasTexture(capCanvas);
capTex.colorSpace = THREE.SRGBColorSpace;
const capPlane = new THREE.Mesh(new THREE.PlaneGeometry(1080, 300),
  new THREE.MeshBasicMaterial({ map: capTex, transparent: true, depthWrite: false }));
capPlane.position.set(0, -660, 0);
capPlane.renderOrder = 50;
hudScene.add(capPlane);
let capShown = '__none__';
function drawCaption(text) {
  if (text === capShown) return;
  capShown = text;
  capCtx.clearRect(0, 0, 1080, 300);
  if (text) {
    let fs = 92;
    capCtx.font = `900 ${fs}px Arial, sans-serif`;
    while (capCtx.measureText(text).width > 960 && fs > 44) {
      fs -= 6;
      capCtx.font = `900 ${fs}px Arial, sans-serif`;
    }
    const tw = capCtx.measureText(text).width;
    const pw = tw + 72, ph = fs + 52;
    capCtx.fillStyle = 'rgba(8,10,22,0.78)';
    capCtx.beginPath();
    capCtx.roundRect(540 - pw / 2, 150 - ph / 2, pw, ph, 30);
    capCtx.fill();
    capCtx.textAlign = 'center';
    capCtx.textBaseline = 'middle';
    capCtx.lineWidth = 13;
    capCtx.strokeStyle = '#0b0e1a';
    capCtx.strokeText(text, 540, 152);
    capCtx.fillStyle = '#ffffff';
    capCtx.fillText(text, 540, 152);
  }
  capTex.needsUpdate = true;
}
function captionAt(t) {
  for (let i = 0; i < CAPTIONS.length; i++) {
    if (t >= CAPTIONS[i][0] - 0.04 && t < CAPTIONS[i][1]) return CAPTIONS[i][2];
  }
  return '';
}
const vigCanvas = document.createElement('canvas');
vigCanvas.width = 540; vigCanvas.height = 960;
{
  const ctx = vigCanvas.getContext('2d');
  const g = ctx.createRadialGradient(270, 480, 300, 270, 480, 760);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(2,4,14,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 540, 960);
}
const vigTex = new THREE.CanvasTexture(vigCanvas);
const vigPlane = new THREE.Mesh(new THREE.PlaneGeometry(1080, 1920),
  new THREE.MeshBasicMaterial({ map: vigTex, transparent: true, depthWrite: false }));
vigPlane.renderOrder = 40;
hudScene.add(vigPlane);
const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff2d8, transparent: true, opacity: 0, depthWrite: false });
const flashPlane = new THREE.Mesh(new THREE.PlaneGeometry(1080, 1920), flashMat);
flashPlane.renderOrder = 45;
hudScene.add(flashPlane);
function drawAt(tRaw, showText = true) {
  const t = clamp(tRaw, 0, DUR - 1e-4);
  cameraAt(t);
  for (let i = 0; i < updaters.length; i++) updaters[i](t);
  nicholasAt(t);
  crewAt(t);
  germansAt(t);
  flashMat.opacity = Math.max(pulse(t, 21.3, 21.42, 21.75) * 0.28, pulse(t, 44.7, 44.85, 45.2) * 0.2,
    pulse(t, 24.25, 24.4, 24.9) * 0.4);
  drawCaption(showText ? captionAt(t) : '');
  renderer.clear();
  renderer.render(scene, camera);
  renderer.clearDepth();
  renderer.render(hudScene, hudCam);
}
return {
  duration: DUR,
  drawAt,
  renderer,
  ready: Promise.resolve(),
  title: 'Nicholas Alkemade — Ang Lalaking Nahulog Mula sa Eroplano',
};
}
createStory.width = 1080;
createStory.height = 1920;
