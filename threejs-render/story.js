/* Ang Nawawalang Araw (1844) — Utang ni Pedro
 * Vertical 9:16 (1080x1920 @ 60 fps), exact duration 91.09 s
 * Self-contained Three.js + 2D Lit Cutout / Cel-Explainer Hybrid
 */
function createStory(T, cv, W, H) {
  'use strict';

  const DURATION = 91.09;
  const FPS = 60;
  const INK = 0x14121b;
  const INK_HEX = '#14121b';
  const INK_ALT = '#1b1622';

  // Character silhouette ratios (CHAR_RATIOS)
  const CHAR_RATIOS = {
    adult: { h: 2.0, headR: 0.34, torsoW: 0.46, torsoH: 0.72, legH: 0.78, armL: 0.62, scale: 1.0 },
    elder: { h: 1.82, headR: 0.33, torsoW: 0.48, torsoH: 0.66, legH: 0.68, armL: 0.56, scale: 0.90 },
    tall:  { h: 2.22, headR: 0.34, torsoW: 0.50, torsoH: 0.80, legH: 0.86, armL: 0.68, scale: 1.12 },
    child: { h: 1.48, headR: 0.33, torsoW: 0.40, torsoH: 0.52, legH: 0.52, armL: 0.46, scale: 0.76 }
  };

  // --- Deterministic math & easing ---
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(t, a, b) { return clamp((t - a) / Math.max(1e-5, b - a), 0, 1); }
  function smootherstep(x) {
    const t = clamp(x, 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  function smooth(t, a, b) { return smootherstep(seg(t, a, b)); }
  function spring(x, freq = 9, decay = 5.5) {
    const t = clamp(x, 0, 1);
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-decay * t) * Math.cos(freq * t);
  }
  function hash1(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }
  function noise2(x, y) {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }
  function shake(t, hitT, dur = 0.28, amp = 0.22) {
    const dt = t - hitT;
    if (dt < 0 || dt > dur) return [0, 0];
    const e = Math.exp(-dt * 14) * amp;
    return [Math.sin(dt * 95) * e, Math.cos(dt * 112) * e * 0.8];
  }

  // Deterministic 4-phase action verbs
  function walkTo(t, t0, t1, p0, p1, strideHz = 2.6) {
    const u = smooth(t, t0, t1);
    const active = t >= t0 && t <= t1;
    const x = lerp(p0[0], p1[0], u);
    const z = lerp(p0[1], p1[1], u);
    const ph = active ? (t - t0) * strideHz * Math.PI * 2 : 0;
    const bob = active ? Math.abs(Math.sin(ph)) * 0.085 : 0;
    const swing = active ? Math.sin(ph) * 0.55 : 0;
    const lean = active ? Math.sin(u * Math.PI) * 0.08 : 0;
    const face = (p1[0] - p0[0]) >= -0.02 ? 1 : -1;
    return { x, z, bob, swing, lean, active, face, u };
  }
  function actionPunch(t, t0, dur = 0.55) {
    const u = seg(t, t0, t0 + dur);
    if (u <= 0 || u >= 1) return { active: false, phase: 0, reach: 0, lean: 0, squash: 1 };
    // 4-phase: anticipation (0-.25), strike (.25-.42), follow-through (.42-.68), settle (.68-1)
    let reach = 0, lean = 0, squash = 1;
    if (u < 0.25) { const p = smootherstep(u / 0.25); reach = -0.35 * p; lean = -0.18 * p; squash = 1 - 0.08 * p; }
    else if (u < 0.42) { const p = smootherstep((u - 0.25) / 0.17); reach = lerp(-0.35, 1.0, p); lean = lerp(-0.18, 0.28, p); squash = lerp(0.92, 1.12, p); }
    else if (u < 0.68) { const p = smootherstep((u - 0.42) / 0.26); reach = lerp(1.0, 0.72, p); lean = lerp(0.28, 0.14, p); squash = lerp(1.12, 0.96, p); }
    else { const p = smootherstep((u - 0.68) / 0.32); reach = lerp(0.72, 0, p); lean = lerp(0.14, 0, p); squash = lerp(0.96, 1.0, p); }
    return { active: true, phase: u, reach, lean, squash };
  }
  function actionPull(t, t0, dur = 0.7) {
    const u = seg(t, t0, t0 + dur);
    if (u <= 0 || u >= 1) return { active: false, pull: 0, lean: 0 };
    const pull = u < 0.3 ? smootherstep(u / 0.3) * 0.4 : u < 0.65 ? lerp(0.4, -0.9, smootherstep((u - 0.3) / 0.35)) : lerp(-0.9, 0, smootherstep((u - 0.65) / 0.35));
    return { active: true, pull, lean: pull * 0.28 };
  }
  function actionPushProp(t, t0, dur = 0.65) {
    const u = seg(t, t0, t0 + dur);
    if (u <= 0 || u >= 1) return { active: false, push: 0, lean: 0 };
    const push = u < 0.28 ? -0.3 * smootherstep(u / 0.28) : u < 0.6 ? lerp(-0.3, 1.0, smootherstep((u - 0.28) / 0.32)) : lerp(1.0, 0, smootherstep((u - 0.6) / 0.4));
    return { active: true, push, lean: push * 0.24 };
  }
  function actionHandOver(t, t0, dur = 0.9) {
    const u = seg(t, t0, t0 + dur);
    if (u <= 0 || u >= 1) return { active: false, ext: 0, lift: 0 };
    const ext = u < 0.3 ? smootherstep(u / 0.3) : u < 0.72 ? 1.0 : lerp(1.0, 0, smootherstep((u - 0.72) / 0.28));
    const lift = Math.sin(u * Math.PI) * 0.22;
    return { active: true, ext, lift };
  }
  function lipSyncEnvelope(t, spans) {
    for (let i = 0; i < spans.length; i++) {
      const s = spans[i];
      if (t >= s[0] && t <= s[1]) {
        const w = Math.abs(Math.sin((t - s[0]) * 18.5 + i * 1.7));
        const m = Math.abs(Math.sin((t - s[0]) * 7.3 + i * 0.9));
        return clamp(0.2 + 0.8 * w * (0.45 + 0.55 * m), 0, 1);
      }
    }
    return 0;
  }

  // --- Stable shadow patching ---
  function patchStableShadows(sunLight) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 75;
    const d = 13;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.00055;
    sunLight.shadow.normalBias = 0.032;
    sunLight.shadow.radius = 2.0;
  }
  function snapShadowCenter(sunLight, cx, cy, cz, offset = [10, 16, 11]) {
    const texel = 26 / 2048;
    const sx = Math.round(cx / texel) * texel;
    const sz = Math.round(cz / texel) * texel;
    sunLight.target.position.set(sx, cy, sz);
    sunLight.position.set(sx + offset[0], cy + offset[1], sz + offset[2]);
    sunLight.target.updateMatrixWorld();
  }

  // --- Output 2D Composite Canvas + Offscreen WebGL Canvas ---
  cv.width = W;
  cv.height = H;
  const ctx2d = cv.getContext('2d');
  const glCanvas = document.createElement('canvas');
  glCanvas.width = W;
  glCanvas.height = H;

  const renderer = new T.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  // Deterministic paper grain pattern (generated ONCE at startup — zero Math.random in drawAt!)
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 256;
  grainCanvas.height = 256;
  const gctx = grainCanvas.getContext('2d');
  const gImg = gctx.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const px = i % 256, py = (i / 256) | 0;
    const v = 128 + Math.round((noise2(px * 0.71, py * 0.89) - 0.5) * 44);
    gImg.data[i * 4] = v;
    gImg.data[i * 4 + 1] = v - 4;
    gImg.data[i * 4 + 2] = v - 10;
    gImg.data[i * 4 + 3] = 24;
  }
  gctx.putImageData(gImg, 0, 0);

  // --- 3-Layer Painted PBR Texture Generator (makePaintedTex) ---
  function makePaintedTex(kind, baseHex, seed = 1, repeatX = 1, repeatY = 1) {
    const sz = 256;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    // Layer 1: base fill + subtle warm/cool brush washes
    g.fillStyle = baseHex;
    g.fillRect(0, 0, sz, sz);
    for (let i = 0; i < 38; i++) {
      const rx = noise2(i * 1.7 + seed, 3.1) * sz;
      const ry = noise2(i * 2.3 + seed, 7.9) * sz;
      const rw = 28 + noise2(i, seed + 5) * 74;
      const rh = 14 + noise2(i + 2, seed) * 32;
      g.fillStyle = i % 2 === 0 ? 'rgba(255,244,218,0.065)' : 'rgba(28,18,16,0.075)';
      g.fillRect(rx - rw / 2, ry - rh / 2, rw, rh);
    }
    // Layer 2: structural motif
    g.strokeStyle = 'rgba(20,16,24,0.22)';
    if (kind === 'wood') {
      g.lineWidth = 2.4;
      for (let y = 0; y < sz; y += 32) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(sz, y); g.stroke();
        for (let k = 0; k < 5; k++) {
          const gy = y + 6 + noise2(k + y, seed) * 20;
          g.strokeStyle = 'rgba(42,24,14,0.14)';
          g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(0, gy);
          g.bezierCurveTo(sz * 0.3, gy + (noise2(k, y) - 0.5) * 5, sz * 0.7, gy - (noise2(y, k) - 0.5) * 5, sz, gy);
          g.stroke();
        }
        g.strokeStyle = 'rgba(20,16,24,0.24)'; g.lineWidth = 2.4;
      }
    } else if (kind === 'cobble') {
      for (let row = 0; row < 8; row++) {
        const y = row * 32;
        const off = (row % 2) * 24;
        for (let col = -1; col < 6; col++) {
          const x = col * 48 + off;
          const shade = (noise2(row * 5 + col, seed) - 0.5) * 28;
          g.fillStyle = `rgba(${130 + shade},${118 + shade},${106 + shade},0.48)`;
          g.beginPath();
          g.roundRect(x + 3, y + 3, 42, 26, 7);
          g.fill();
          g.strokeStyle = 'rgba(20,18,27,0.34)';
          g.lineWidth = 2.2;
          g.stroke();
        }
      }
    } else if (kind === 'roof') {
      for (let row = 0; row < 8; row++) {
        const y = row * 32;
        const off = (row % 2) * 18;
        for (let col = -1; col < 9; col++) {
          const x = col * 36 + off;
          g.fillStyle = col % 2 === 0 ? 'rgba(182,78,44,0.42)' : 'rgba(136,50,28,0.40)';
          g.beginPath(); g.roundRect(x + 2, y + 2, 32, 28, 6); g.fill();
          g.strokeStyle = 'rgba(20,14,18,0.35)'; g.lineWidth = 2; g.stroke();
        }
      }
    } else if (kind === 'plaster') {
      for (let i = 0; i < 120; i++) {
        const px = noise2(i, seed) * sz, py = noise2(seed, i + 4) * sz;
        g.fillStyle = i % 3 === 0 ? 'rgba(255,248,230,0.09)' : 'rgba(65,48,34,0.08)';
        g.beginPath(); g.arc(px, py, 2 + noise2(i, i) * 6, 0, Math.PI * 2); g.fill();
      }
    } else if (kind === 'tile') {
      for (let r = 0; r < 4; r++) {
        for (let cc = 0; cc < 4; cc++) {
          g.fillStyle = (r + cc) % 2 === 0 ? '#efe1c6' : '#8c5338';
          g.fillRect(cc * 64, r * 64, 64, 64);
          g.strokeStyle = 'rgba(20,18,27,0.32)'; g.lineWidth = 2;
          g.strokeRect(cc * 64, r * 64, 64, 64);
        }
      }
    } else if (kind === 'burlap') {
      g.strokeStyle = 'rgba(84,56,28,0.22)'; g.lineWidth = 1.5;
      for (let i = 0; i < sz; i += 8) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, sz); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(sz, i); g.stroke();
      }
    } else if (kind === 'bamboo') {
      for (let i = 0; i < sz; i += 22) {
        g.fillStyle = i % 44 === 0 ? 'rgba(210,168,94,0.32)' : 'rgba(154,116,58,0.30)';
        g.fillRect(i, 0, 20, sz);
        g.strokeStyle = 'rgba(20,18,27,0.36)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, sz); g.stroke();
        const knot = ((i * 7 + seed * 31) % 180) + 32;
        g.beginPath(); g.moveTo(i, knot); g.lineTo(i + 20, knot); g.stroke();
      }
    }
    // Layer 3: scuff & vignette speckles
    for (let i = 0; i < 65; i++) {
      const px = noise2(i * 3.1, seed + 12) * sz;
      const py = noise2(seed + 19, i * 2.7) * sz;
      g.fillStyle = i % 2 === 0 ? 'rgba(20,16,22,0.06)' : 'rgba(255,250,235,0.05)';
      g.fillRect(px, py, 3 + noise2(i, seed) * 10, 2);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    return tex;
  }

  // Normal map for lit 2D character cutout cards
  function buildCardNormalMap(w = 128, h = 256) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const nx = (x / w - 0.5) * 1.1;
        const ny = (0.5 - y / h) * 0.45;
        const nz = Math.sqrt(Math.max(0.15, 1 - nx * nx - ny * ny));
        const idx = (y * w + x) * 4;
        img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
        img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        img.data[idx + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.NoColorSpace;
    return tex;
  }
  const sharedCardNormal = buildCardNormalMap();

  // Inverted-hull dark ink outline helper
  function addInvertedHullInk(mesh, thickness = 0.032) {
    const outlineMat = new T.MeshBasicMaterial({ color: INK, side: T.BackSide });
    const hull = new T.Mesh(mesh.geometry, outlineMat);
    hull.scale.setScalar(1 + thickness);
    mesh.add(hull);
    return hull;
  }

  function makeBox(w, h, d, mat, opts = {}) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    mesh.castShadow = opts.cast !== false;
    mesh.receiveShadow = opts.recv !== false;
    if (opts.ink !== false) addInvertedHullInk(mesh, opts.inkThick || 0.025);
    return mesh;
  }

  function makeSignTex(lines, bg = '#f7ebd0', fg = '#14121b', accent = '#c83e2b', w = 512, h = 220) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = INK_HEX; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);
    g.strokeStyle = accent; g.lineWidth = 5; g.strokeRect(20, 20, w - 40, h - 40);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((ln, i) => {
      const fy = h * ((i + 1) / (lines.length + 1));
      g.font = ln.font || '900 44px system-ui, sans-serif';
      g.fillStyle = ln.color || fg;
      g.fillText(ln.text, w / 2, fy);
    });
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // --- Scene, Sky Dome, Lighting & Fog ---
  const scene = new T.Scene();
  scene.background = new T.Color(0x9ec8f0);
  scene.fog = new T.FogExp2(0xdde9f5, 0.0155);

  const camera = new T.PerspectiveCamera(42, W / H, 0.2, 160);

  // Sky gradient dome
  const skyGeo = new T.SphereGeometry(95, 24, 16);
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 4; skyCanvas.height = 256;
  const sctx = skyCanvas.getContext('2d');
  const sgrad = sctx.createLinearGradient(0, 0, 0, 256);
  sgrad.addColorStop(0.0, '#3e7cc2');
  sgrad.addColorStop(0.42, '#8ac0f0');
  sgrad.addColorStop(0.68, '#f6e2be');
  sgrad.addColorStop(1.0, '#d8c29e');
  sctx.fillStyle = sgrad; sctx.fillRect(0, 0, 4, 256);
  const skyTex = new T.CanvasTexture(skyCanvas);
  skyTex.colorSpace = T.SRGBColorSpace;
  const skyMat = new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false });
  const skyDome = new T.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Lights
  const hemi = new T.HemisphereLight(0xeef6ff, 0x9b7650, 1.28);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff2d2, 2.38);
  patchStableShadows(sun);
  snapShadowCenter(sun, 0, 0, 0);
  scene.add(sun);
  scene.add(sun.target);
  const rim = new T.DirectionalLight(0x9ad0ff, 0.55);
  rim.position.set(-12, 9, -10);
  scene.add(rim);

  // Shared materials
  const matCobble = new T.MeshStandardMaterial({ map: makePaintedTex('cobble', '#8f8474', 1, 14, 5), roughness: 0.88 });
  const matWoodDark = new T.MeshStandardMaterial({ map: makePaintedTex('wood', '#6c452b', 2, 2, 1), roughness: 0.72 });
  const matWoodWarm = new T.MeshStandardMaterial({ map: makePaintedTex('wood', '#9c673b', 3, 2, 2), roughness: 0.68 });
  const matPlaster = new T.MeshStandardMaterial({ map: makePaintedTex('plaster', '#f1dfc0', 4, 2, 1), roughness: 0.86 });
  const matPlasterGov = new T.MeshStandardMaterial({ map: makePaintedTex('plaster', '#e6cfb2', 5, 3, 1), roughness: 0.82 });
  const matRoof = new T.MeshStandardMaterial({ map: makePaintedTex('roof', '#b54a2c', 6, 4, 2), roughness: 0.74 });
  const matBamboo = new T.MeshStandardMaterial({ map: makePaintedTex('bamboo', '#c79b52', 7, 3, 1), roughness: 0.80 });
  const matTile = new T.MeshStandardMaterial({ map: makePaintedTex('tile', '#e9d6b8', 8, 5, 4), roughness: 0.55 });
  const matBurlap = new T.MeshStandardMaterial({ map: makePaintedTex('burlap', '#c9a66b', 9, 1, 1), roughness: 0.94 });
  const matBrass = new T.MeshStandardMaterial({ color: 0xdca840, roughness: 0.32, metalness: 0.65 });
  const matRed = new T.MeshStandardMaterial({ color: 0xb6362d, roughness: 0.78 });
  const matGreen = new T.MeshStandardMaterial({ color: 0x457c41, roughness: 0.82 });

  // Continuous ground strip spanning all 3 connected zones
  const ground = new T.Mesh(new T.PlaneGeometry(78, 36), matCobble);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(14, 0, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  // Far horizon Manila church & mountain silhouettes
  const farGroup = new T.Group();
  for (let i = 0; i < 16; i++) {
    const h = 4 + hash1(i * 3.1) * 8;
    const w = 3.5 + hash1(i * 5.7) * 5;
    const b = new T.Mesh(
      new T.BoxGeometry(w, h, 2.5),
      new T.MeshStandardMaterial({ color: i % 3 === 0 ? 0x8096b0 : 0x70849c, roughness: 0.95 })
    );
    b.position.set(-14 + i * 4.1, h / 2, -16 - hash1(i * 2.2) * 5);
    farGroup.add(b);
  }
  // Distant domed church silhouette
  const dome = new T.Mesh(new T.SphereGeometry(2.8, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x8d97aa, roughness: 0.9 }));
  dome.position.set(14, 6.2, -18);
  farGroup.add(dome);
  scene.add(farGroup);

  // Drifting clouds (continuous living secondary motion)
  const clouds = [];
  const cloudMat = new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.96, emissive: 0xffeacc, emissiveIntensity: 0.14 });
  for (let i = 0; i < 14; i++) {
    const cg = new T.Group();
    const nPuffs = 3 + (i % 2);
    for (let p = 0; p < nPuffs; p++) {
      const m = new T.Mesh(new T.SphereGeometry(1.1 + hash1(i * 7 + p) * 0.9, 10, 8), cloudMat);
      m.position.set((p - 1) * 1.4, hash1(i + p) * 0.4, 0);
      m.scale.set(1.2, 0.72, 0.75);
      cg.add(m);
    }
    const cx = -12 + i * 5.2;
    const cy = 9.5 + hash1(i * 4.1) * 5.5;
    const cz = -12 - hash1(i * 6.3) * 8;
    cg.position.set(cx, cy, cz);
    cg.userData = { baseX: cx, baseY: cy, speed: 0.25 + hash1(i) * 0.35 };
    clouds.push(cg);
    scene.add(cg);
  }

  // Wind-swaying palm trees framing zones
  const palms = [];
  function buildPalm(x, z, sc = 1) {
    const pg = new T.Group();
    pg.position.set(x, 0, z);
    const trunk = new T.Mesh(new T.CylinderGeometry(0.14 * sc, 0.24 * sc, 4.6 * sc, 8), matWoodDark);
    trunk.position.y = 2.3 * sc; trunk.castShadow = true; addInvertedHullInk(trunk, 0.04);
    pg.add(trunk);
    const crown = new T.Group();
    crown.position.y = 4.6 * sc;
    for (let f = 0; f < 6; f++) {
      const ang = (f / 6) * Math.PI * 2;
      const frond = new T.Mesh(new T.BoxGeometry(2.1 * sc, 0.08 * sc, 0.42 * sc), matGreen);
      frond.position.set(Math.cos(ang) * 0.95 * sc, -0.05, Math.sin(ang) * 0.95 * sc);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.35;
      frond.castShadow = true;
      crown.add(frond);
    }
    pg.add(crown);
    pg.userData = { crown, phase: hash1(x * 3.1 + z) * Math.PI * 2 };
    palms.push(pg);
    scene.add(pg);
  }
  buildPalm(-4.8, -2.8, 1.08);
  buildPalm(5.1, -3.5, 0.96);
  buildPalm(9.5, -3.2, 1.12);
  buildPalm(18.8, -2.9, 1.02);
  buildPalm(23.2, -3.4, 1.15);
  buildPalm(32.9, -2.8, 1.05);

  // Floating glowing lamp helper
  const lamps = [];
  function addGlowLamp(parent, x, y, z, color = 0xffcf70) {
    const lg = new T.Group();
    lg.position.set(x, y, z);
    const cord = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.65, 6), new T.MeshBasicMaterial({ color: INK }));
    cord.position.y = 0.35; lg.add(cord);
    const bulb = new T.Mesh(new T.SphereGeometry(0.2, 10, 8), new T.MeshBasicMaterial({ color }));
    lg.add(bulb);
    const halo = new T.Mesh(new T.SphereGeometry(0.36, 10, 8), new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.25 }));
    lg.add(halo);
    parent.add(lg);
    lamps.push(lg);
    return lg;
  }

  // Soft steam / particle puffs
  const steamPuffs = [];
  function addSteamCluster(parent, x, y, z) {
    const sg = new T.Group();
    sg.position.set(x, y, z);
    const mat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.52 });
    for (let i = 0; i < 6; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.16 + i * 0.03, 8, 6), mat.clone());
      sg.add(m);
      steamPuffs.push({ mesh: m, phase: i / 6 });
    }
    parent.add(sg);
    return sg;
  }

  // Floating dust motes across all 3 zones (always alive!)
  const motes = [];
  const moteMat = new T.MeshBasicMaterial({ color: 0xfff3cc, transparent: true, opacity: 0.58 });
  for (let i = 0; i < 42; i++) {
    const m = new T.Mesh(new T.SphereGeometry(0.045, 6, 6), moteMat);
    const bx = -5 + hash1(i * 1.9) * 38;
    const by = 0.8 + hash1(i * 3.7) * 4.4;
    const bz = -3.2 + hash1(i * 5.3) * 6.0;
    m.position.set(bx, by, bz);
    m.userData = { bx, by, bz, ph: hash1(i * 8.1) * Math.PI * 2, sp: 0.6 + hash1(i) * 0.9 };
    motes.push(m);
    scene.add(m);
  }

  // Light shaft helper
  function addLightShaft(parent, x, y, z, rz = -0.22, color = 0xffe4a8) {
    const m = new T.Mesh(
      new T.ConeGeometry(1.65, 6.2, 12, 1, true),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.11, side: T.DoubleSide, depthWrite: false })
    );
    m.position.set(x, y, z);
    m.rotation.z = rz;
    parent.add(m);
    return m;
  }

  // =========================================================================
  // ZONE 1 (x = 0): ALING ROSA'S TINDAHAN / RICE STORE (16+ distinct props)
  // =========================================================================
  const z1 = new T.Group();
  z1.position.set(0, 0, 0);
  scene.add(z1);

  // Back plaster wall + wainscoting + recessed shuttered window
  const z1Back = makeBox(8.6, 5.2, 0.4, matPlaster, { inkThick: 0.015 });
  z1Back.position.set(0, 2.6, -2.9); z1.add(z1Back);
  const z1Wainscot = makeBox(8.65, 1.35, 0.46, matWoodDark, { inkThick: 0.012 });
  z1Wainscot.position.set(0, 0.67, -2.88); z1.add(z1Wainscot);
  const z1Win = makeBox(1.9, 1.5, 0.15, new T.MeshStandardMaterial({ color: 0x3b2a24, roughness: 0.9 }));
  z1Win.position.set(-2.3, 2.85, -2.68); z1.add(z1Win);
  // Window shutters
  const shL = makeBox(0.55, 1.52, 0.1, matGreen); shL.position.set(-3.4, 2.85, -2.62); shL.rotation.y = 0.25; z1.add(shL);
  const shR = makeBox(0.55, 1.52, 0.1, matGreen); shR.position.set(-1.2, 2.85, -2.62); shR.rotation.y = -0.25; z1.add(shR);

  // Terracotta awning roof + support posts
  const z1Awning = makeBox(9.2, 0.36, 4.4, matRoof, { inkThick: 0.018 });
  z1Awning.position.set(0, 4.55, -0.7); z1Awning.rotation.x = 0.24; z1.add(z1Awning);
  for (const px of [-3.9, 3.9]) {
    const post = makeBox(0.26, 4.2, 0.26, matWoodDark);
    post.position.set(px, 2.1, 1.15); z1.add(post);
  }

  // Painted tindahan sign
  const signTex1 = makeSignTex([
    { text: 'TINDAHAN NI', font: '800 32px system-ui, sans-serif', color: '#7a251d' },
    { text: 'ALING ROSA', font: '900 58px system-ui, sans-serif', color: '#14121b' }
  ]);
  const z1Sign = makeBox(4.3, 1.35, 0.16, new T.MeshStandardMaterial({ map: signTex1, roughness: 0.55 }));
  z1Sign.position.set(0.3, 4.05, 1.25); z1.add(z1Sign);

  // Wood counter (occludes Aling Rosa behind vs Pedro in front!)
  const z1Counter = makeBox(4.4, 1.05, 0.95, matWoodWarm);
  z1Counter.position.set(0.2, 0.52, -0.95); z1.add(z1Counter);
  const z1CounterTop = makeBox(4.65, 0.14, 1.18, matWoodDark);
  z1CounterTop.position.set(0.2, 1.09, -0.95); z1.add(z1CounterTop);

  // Ledger book on counter
  const z1Ledger = makeBox(0.58, 0.08, 0.42, matRed);
  z1Ledger.position.set(0.85, 1.20, -0.88); z1Ledger.rotation.y = -0.2; z1.add(z1Ledger);

  // Hanging weighing scale
  const scaleGroup = new T.Group();
  scaleGroup.position.set(-1.1, 3.05, -0.85);
  const sBar = makeBox(0.9, 0.08, 0.08, matBrass); scaleGroup.add(sBar);
  const sPan = new T.Mesh(new T.CylinderGeometry(0.28, 0.2, 0.12, 12), matBrass);
  sPan.position.set(0, -0.7, 0); addInvertedHullInk(sPan, 0.05); scaleGroup.add(sPan);
  z1.add(scaleGroup);

  // Rice sacks cluster (4 sacks + movable hero sack Pedro receives!)
  function buildRiceSack(x, y, z, label = 'BIGAS') {
    const sg = new T.Group();
    sg.position.set(x, y, z);
    const body = new T.Mesh(new T.SphereGeometry(0.46, 12, 10), matBurlap);
    body.scale.set(0.95, 1.15, 0.72);
    body.position.y = 0.48;
    body.castShadow = true; body.receiveShadow = true;
    addInvertedHullInk(body, 0.045);
    sg.add(body);
    const tie = new T.Mesh(new T.CylinderGeometry(0.18, 0.24, 0.22, 10), matBurlap);
    tie.position.y = 1.02; addInvertedHullInk(tie, 0.05); sg.add(tie);
    const band = new T.Mesh(new T.TorusGeometry(0.19, 0.038, 6, 14), matRed);
    band.rotation.x = Math.PI / 2; band.position.y = 0.94; sg.add(band);
    return sg;
  }
  const sack1 = buildRiceSack(-2.65, 0, -1.65); z1.add(sack1);
  const sack2 = buildRiceSack(-1.92, 0, -1.95); z1.add(sack2);
  const sack3 = buildRiceSack(3.05, 0, -1.75); z1.add(sack3);
  const heroSack = buildRiceSack(0.2, 0.0, -0.25); z1.add(heroSack);

  // Crates, barrel, stool, basket, wall calendar, hanging lanterns, DOF foreground post
  const z1Crate = makeBox(1.05, 0.85, 0.9, matWoodWarm); z1Crate.position.set(3.1, 0.42, -0.4); z1.add(z1Crate);
  const z1Barrel = new T.Mesh(new T.CylinderGeometry(0.42, 0.36, 0.95, 12), matWoodDark);
  z1Barrel.position.set(-3.2, 0.47, -0.45); z1Barrel.castShadow = true; addInvertedHullInk(z1Barrel, 0.04); z1.add(z1Barrel);
  const z1Stool = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.5, 10), matWoodWarm);
  z1Stool.position.set(-2.3, 0.25, 0.15); z1Stool.castShadow = true; addInvertedHullInk(z1Stool, 0.04); z1.add(z1Stool);
  const z1CalTex = makeSignTex([
    { text: 'DISYEMBRE 1844', font: '900 32px system-ui, sans-serif', color: '#fff' },
    { text: 'LUNES  30', font: '900 66px system-ui, sans-serif', color: '#14121b' }
  ], '#fff8e8', '#14121b', '#c83e2b', 320, 360);
  const z1Cal = makeBox(0.95, 1.12, 0.08, new T.MeshStandardMaterial({ map: z1CalTex, roughness: 0.7 }));
  z1Cal.position.set(2.15, 2.75, -2.62); z1.add(z1Cal);
  addGlowLamp(z1, -2.1, 3.65, 0.55);
  addGlowLamp(z1, 2.1, 3.65, 0.55);
  addLightShaft(z1, -1.6, 2.4, -0.6, -0.26);

  // Foreground DOF bamboo post (depth framing)
  const z1FgPost = new T.Mesh(new T.CylinderGeometry(0.16, 0.19, 5.2, 8), matWoodDark);
  z1FgPost.position.set(-3.7, 2.6, 3.35); addInvertedHullInk(z1FgPost, 0.03); z1.add(z1FgPost);

  // =========================================================================
  // ZONE 2 (x = 14): PEDRO'S BAHAY KUBO & DOORWAY (14+ distinct props)
  // =========================================================================
  const z2 = new T.Group();
  z2.position.set(14, 0, 0);
  scene.add(z2);

  const z2Floor = makeBox(9.2, 0.25, 7.6, matWoodWarm, { inkThick: 0.01 });
  z2Floor.position.set(0, 0.12, -0.2); z2.add(z2Floor);
  const z2Back = makeBox(9.2, 5.2, 0.35, matBamboo, { inkThick: 0.012 });
  z2Back.position.set(0, 2.6, -3.1); z2.add(z2Back);
  const z2SideR = makeBox(0.35, 5.2, 7.2, matBamboo, { inkThick: 0.012 });
  z2SideR.position.set(4.45, 2.6, -0.2); z2.add(z2SideR);
  const z2Wain = makeBox(9.25, 1.1, 0.42, matWoodDark, { inkThick: 0.01 });
  z2Wain.position.set(0, 0.65, -3.05); z2.add(z2Wain);

  // Paneled swinging door on left-back wall (opens at t = 82.05 to reveal Aling Rosa!)
  const doorPivot = new T.Group();
  doorPivot.position.set(-3.45, 0.25, -2.85);
  const doorPanel = makeBox(1.55, 2.85, 0.14, matWoodDark, { inkThick: 0.03 });
  doorPanel.position.set(0.775, 1.425, 0);
  doorPivot.add(doorPanel);
  const doorKnob = new T.Mesh(new T.SphereGeometry(0.085, 8, 8), matBrass);
  doorKnob.position.set(1.32, 1.32, 0.11); doorPivot.add(doorKnob);
  z2.add(doorPivot);
  // Door frame
  const dFrameT = makeBox(1.85, 0.2, 0.24, matWoodWarm); dFrameT.position.set(-2.68, 3.18, -2.85); z2.add(dFrameT);

  // Window with daylight/moonlight shaft
  const z2WinMat = new T.MeshBasicMaterial({ color: 0x202b56 });
  const z2Win = makeBox(1.8, 1.4, 0.12, z2WinMat);
  z2Win.position.set(0.9, 2.95, -2.88); z2.add(z2Win);
  addLightShaft(z2, 0.7, 2.35, -1.6, 0.24, 0xd8e8ff);

  // Banig sleeping mat + pillow
  const banig = makeBox(2.2, 0.08, 1.45, new T.MeshStandardMaterial({ color: 0xd4b26a, roughness: 0.9 }));
  banig.position.set(-0.25, 0.28, -1.45); z2.add(banig);
  const pillow = makeBox(0.55, 0.18, 0.36, new T.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.9 }));
  pillow.position.set(-0.98, 0.38, -1.45); z2.add(pillow);

  // Table + stool + cooking stove + palayok clay pot with rising steam!
  const z2Table = makeBox(1.65, 0.12, 1.05, matWoodWarm);
  z2Table.position.set(2.35, 1.05, -0.75); z2.add(z2Table);
  for (const [lx, lz] of [[1.65, -1.15], [3.05, -1.15], [1.65, -0.35], [3.05, -0.35]]) {
    const leg = makeBox(0.11, 0.85, 0.11, matWoodDark);
    leg.position.set(lx, 0.62, lz); z2.add(leg);
  }
  const palayok = new T.Mesh(new T.SphereGeometry(0.36, 12, 10), new T.MeshStandardMaterial({ color: 0x994a2d, roughness: 0.82 }));
  palayok.scale.set(1.0, 0.78, 1.0); palayok.position.set(2.35, 1.38, -0.75); addInvertedHullInk(palayok, 0.05); z2.add(palayok);
  const riceMound = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), new T.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.95 }));
  riceMound.scale.set(1, 0.55, 1); riceMound.position.set(2.35, 1.56, -0.75); z2.add(riceMound);
  addSteamCluster(z2, 2.35, 1.72, -0.75);

  // Wall calendar inside Pedro's house
  const z2CalTex = makeSignTex([
    { text: 'ENERO 1, 1845', font: '900 32px system-ui, sans-serif', color: '#c83e2b' },
    { text: 'MIYERKULES', font: '900 40px system-ui, sans-serif', color: '#14121b' }
  ], '#fff8e8', '#14121b', '#2b5ca8', 360, 260);
  const z2Cal = makeBox(1.15, 0.88, 0.08, new T.MeshStandardMaterial({ map: z2CalTex, roughness: 0.7 }));
  z2Cal.position.set(3.0, 2.85, -2.86); z2.add(z2Cal);

  // Water jar (banga), stool, hanging lamp, roof beams, foreground beam
  const banga = new T.Mesh(new T.SphereGeometry(0.42, 12, 10), new T.MeshStandardMaterial({ color: 0x864428, roughness: 0.78 }));
  banga.position.set(3.65, 0.55, 1.05); addInvertedHullInk(banga, 0.04); z2.add(banga);
  const z2Stool = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.52, 10), matWoodDark);
  z2Stool.position.set(1.2, 0.5, -0.7); addInvertedHullInk(z2Stool, 0.04); z2.add(z2Stool);
  addGlowLamp(z2, 0.3, 3.85, -0.6, 0xffd77e);
  const z2Roof = makeBox(9.8, 0.35, 8.2, matRoof, { inkThick: 0.015 });
  z2Roof.position.set(0, 5.15, -0.2); z2.add(z2Roof);
  const z2FgBeam = makeBox(0.28, 5.2, 0.28, matWoodDark);
  z2FgBeam.position.set(-4.1, 2.6, 3.2); z2.add(z2FgBeam);

  // =========================================================================
  // ZONE 3 (x = 28): GOVERNOR-GENERAL'S COLONIAL HALL 1844 (15+ distinct props)
  // =========================================================================
  const z3 = new T.Group();
  z3.position.set(28, 0, 0);
  scene.add(z3);

  const z3Floor = makeBox(10.0, 0.22, 8.2, matTile, { inkThick: 0.008 });
  z3Floor.position.set(0, 0.11, -0.2); z3.add(z3Floor);
  const z3Back = makeBox(10.0, 5.8, 0.42, matPlasterGov, { inkThick: 0.012 });
  z3Back.position.set(0, 2.9, -3.2); z3.add(z3Back);

  // Arched colonnade pillars & red velvet drapes
  for (const px of [-4.2, -1.75, 1.75, 4.2]) {
    const col = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 5.4, 12), matPlaster);
    col.position.set(px, 2.7, -2.7); col.castShadow = true; addInvertedHullInk(col, 0.032); z3.add(col);
  }
  const drapeL = makeBox(0.85, 4.6, 0.22, matRed); drapeL.position.set(-4.2, 2.7, -2.15); z3.add(drapeL);
  const drapeR = makeBox(0.85, 4.6, 0.22, matRed); drapeR.position.set(4.2, 2.7, -2.15); z3.add(drapeR);

  // GIANT 1844 CALENDAR BOARD (centerpiece hero prop!)
  const cal1844Before = makeSignTex([
    { text: 'PILIPINAS — 1844', font: '900 32px system-ui, sans-serif', color: '#7a251d' },
    { text: 'DIS 30  |  DIS 31  |  ENE 1', font: '900 34px system-ui, sans-serif', color: '#14121b' },
    { text: 'MARTES  (BINURA!)', font: '900 42px system-ui, sans-serif', color: '#c83e2b' }
  ], '#fff8e8', '#14121b', '#c83e2b', 640, 360);
  const cal1844After = makeSignTex([
    { text: 'PILIPINAS — 1844', font: '900 32px system-ui, sans-serif', color: '#7a251d' },
    { text: 'DIS 30  →  ENE 1', font: '900 54px system-ui, sans-serif', color: '#1e50a2' },
    { text: 'WALANG DISYEMBRE 31!', font: '900 36px system-ui, sans-serif', color: '#c83e2b' }
  ], '#fff8e8', '#14121b', '#1e50a2', 640, 360);
  const z3GiantCalMat = new T.MeshStandardMaterial({ map: cal1844Before, roughness: 0.55 });
  const z3GiantCal = makeBox(3.4, 2.05, 0.14, z3GiantCalMat, { inkThick: 0.025 });
  z3GiantCal.position.set(0, 3.15, -2.85); z3.add(z3GiantCal);

  // Asia / Philippines map board
  const mapTex = makeSignTex([
    { text: 'MAPA NG ASYA (1844)', font: '900 28px system-ui, sans-serif', color: '#14121b' },
    { text: 'PH: -1 ARAW NAHULI', font: '900 34px system-ui, sans-serif', color: '#c83e2b' },
    { text: '◄──── LINYA NG PETSA', font: '800 26px system-ui, sans-serif', color: '#1e50a2' }
  ], '#e7d9b6', '#14121b', '#6c452b', 480, 300);
  const z3Map = makeBox(2.05, 1.35, 0.1, new T.MeshStandardMaterial({ map: mapTex, roughness: 0.68 }));
  z3Map.position.set(-2.95, 2.75, -2.86); z3.add(z3Map);

  // Grand mahogany desk + inkwell + decree scroll + brass globe
  const z3Desk = makeBox(3.6, 1.05, 1.25, matWoodDark);
  z3Desk.position.set(0, 0.63, -0.55); z3.add(z3Desk);
  const z3DeskTop = makeBox(3.9, 0.14, 1.45, matWoodWarm);
  z3DeskTop.position.set(0, 1.18, -0.55); z3.add(z3DeskTop);
  const decree = makeBox(0.75, 0.06, 0.52, new T.MeshStandardMaterial({ color: 0xfbf0d5, roughness: 0.85 }));
  decree.position.set(0.15, 1.29, -0.5); z3.add(decree);
  const inkwell = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 0.16, 8), new T.MeshStandardMaterial({ color: 0x1a1828, roughness: 0.2 }));
  inkwell.position.set(0.85, 1.33, -0.58); z3.add(inkwell);
  const globeStand = new T.Mesh(new T.SphereGeometry(0.28, 12, 10), new T.MeshStandardMaterial({ color: 0x4b7fa8, roughness: 0.45 }));
  globeStand.position.set(-1.35, 1.56, -0.55); addInvertedHullInk(globeStand, 0.05); z3.add(globeStand);

  // Bookshelf, chandelier, light shafts, foreground column
  const z3Shelf = makeBox(1.5, 2.8, 0.55, matWoodDark); z3Shelf.position.set(3.2, 1.52, -2.65); z3.add(z3Shelf);
  for (let i = 0; i < 4; i++) {
    const bk = makeBox(1.18, 0.28, 0.42, i % 2 === 0 ? matRed : matBrass, { inkThick: 0.02 });
    bk.position.set(3.2, 0.8 + i * 0.62, -2.55); z3.add(bk);
  }
  addGlowLamp(z3, 0, 4.75, -0.6, 0xffe49c);
  addGlowLamp(z3, -2.4, 4.45, -1.2, 0xffd77e);
  addGlowLamp(z3, 2.4, 4.45, -1.2, 0xffd77e);
  addLightShaft(z3, -1.4, 2.6, -1.2, -0.2);
  addLightShaft(z3, 1.6, 2.6, -1.2, 0.2);
  const z3FgCol = new T.Mesh(new T.CylinderGeometry(0.22, 0.26, 5.6, 10), matPlaster);
  z3FgCol.position.set(3.85, 2.8, 3.3); addInvertedHullInk(z3FgCol, 0.03); z3.add(z3FgCol);

  // =========================================================================
  // 2D LIT CUTOUT CHARACTER BUILDER (thick dark ink #14121b + layered outfits)
  // =========================================================================
  function createCharSprite(cfg) {
    const ratio = CHAR_RATIOS[cfg.bodyType || 'adult'];
    const cw = 320, ch = 512;
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    const geo = new T.PlaneGeometry(1.55 * ratio.scale, 2.48 * ratio.scale);
    const mat = new T.MeshStandardMaterial({
      map: tex,
      normalMap: sharedCardNormal,
      normalScale: new T.Vector2(0.45, 0.45),
      transparent: true,
      alphaTest: 0.22,
      roughness: 0.72,
      side: T.DoubleSide
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.y = 1.24 * ratio.scale;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    const root = new T.Group();
    root.add(mesh);

    let lastKey = '';
    function redraw(state) {
      const talkQ = Math.round((state.talk || 0) * 5);
      const swQ = Math.round((state.armSwing || 0) * 10);
      const legQ = Math.round((state.legSwing || 0) * 10);
      const key = `${state.expr || 'neutral'}|${state.blink ? 1 : 0}|${talkQ}|${swQ}|${legQ}|${state.hold || ''}`;
      if (key === lastKey) return;
      lastKey = key;

      g.clearRect(0, 0, cw, ch);
      g.save();
      g.translate(cw / 2, ch - 28);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = INK_HEX;

      const legSwing = (state.legSwing || 0) * 32;
      const armSwing = (state.armSwing || 0) * 44;

      // Legs & footwear
      g.lineWidth = 24;
      g.strokeStyle = INK_HEX;
      g.beginPath(); g.moveTo(-26, -135); g.lineTo(-30 - legSwing, -16); g.stroke();
      g.beginPath(); g.moveTo(26, -135); g.lineTo(30 + legSwing, -16); g.stroke();
      g.lineWidth = 13;
      g.strokeStyle = cfg.pants;
      g.beginPath(); g.moveTo(-26, -135); g.lineTo(-30 - legSwing, -18); g.stroke();
      g.beginPath(); g.moveTo(26, -135); g.lineTo(30 + legSwing, -18); g.stroke();
      // Shoes
      g.fillStyle = INK_HEX;
      g.beginPath(); g.ellipse(-30 - legSwing + 8, -12, 22, 11, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(30 + legSwing + 8, -12, 22, 11, 0, 0, Math.PI * 2); g.fill();

      // Back arm
      g.lineWidth = 22; g.strokeStyle = INK_HEX;
      g.beginPath(); g.moveTo(-48, -245); g.lineTo(-78 - armSwing * 0.4, -172); g.stroke();
      g.lineWidth = 12; g.strokeStyle = cfg.sleeve;
      g.beginPath(); g.moveTo(-48, -245); g.lineTo(-78 - armSwing * 0.4, -172); g.stroke();

      // Layered Torso / Costume (never plain flat trapezoid!)
      g.fillStyle = cfg.shirt;
      g.strokeStyle = INK_HEX;
      g.lineWidth = 10;
      g.beginPath();
      if (cfg.role === 'rosa') {
        g.moveTo(-48, -268); g.lineTo(48, -268); g.lineTo(74, -82); g.lineTo(-74, -82); g.closePath();
      } else {
        g.roundRect(-54, -270, 108, 148, 22);
      }
      g.fill(); g.stroke();

      // Secondary costume details (sash, apron, buttons, epaulettes)
      if (cfg.role === 'pedro') {
        // Sash & camisa collar folds
        g.fillStyle = '#c83e2b';
        g.fillRect(-52, -162, 104, 24);
        g.strokeStyle = INK_HEX; g.lineWidth = 5; g.strokeRect(-52, -162, 104, 24);
        g.beginPath(); g.moveTo(0, -268); g.lineTo(0, -206); g.stroke();
        g.fillStyle = '#14121b';
        for (const by of [-246, -228]) { g.beginPath(); g.arc(0, by, 4, 0, Math.PI * 2); g.fill(); }
      } else if (cfg.role === 'rosa') {
        // Floral apron + cream panuelo collar
        g.fillStyle = '#faf0d8';
        g.beginPath(); g.moveTo(-50, -266); g.lineTo(50, -266); g.lineTo(30, -214); g.lineTo(-30, -214); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#f4c556';
        g.fillRect(-34, -182, 68, 92); g.strokeRect(-34, -182, 68, 92);
      } else if (cfg.role === 'gov') {
        // Crimson diagonal sash, gold buttons, epaulettes
        g.strokeStyle = '#c83e2b'; g.lineWidth = 22;
        g.beginPath(); g.moveTo(-40, -260); g.lineTo(44, -142); g.stroke();
        g.fillStyle = '#f0be4a';
        for (const by of [-242, -214, -186]) { g.beginPath(); g.arc(-18, by, 6, 0, Math.PI * 2); g.fill(); }
        g.fillRect(-66, -276, 30, 16); g.fillRect(36, -276, 30, 16);
      } else {
        g.fillStyle = cfg.sash || '#d99838';
        g.fillRect(-50, -166, 100, 18);
      }

      // Front arm + optional held prop
      const hx = 78 + armSwing * 0.72;
      const hy = -175 - Math.abs(armSwing) * 0.45;
      g.lineWidth = 22; g.strokeStyle = INK_HEX;
      g.beginPath(); g.moveTo(48, -245); g.lineTo(hx, hy); g.stroke();
      g.lineWidth = 12; g.strokeStyle = cfg.sleeve;
      g.beginPath(); g.moveTo(48, -245); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = cfg.skin; g.strokeStyle = INK_HEX; g.lineWidth = 6;
      g.beginPath(); g.arc(hx, hy, 12, 0, Math.PI * 2); g.fill(); g.stroke();
      if (state.hold === 'ledger') {
        g.fillStyle = '#b6362d'; g.fillRect(hx - 14, hy - 34, 42, 52);
        g.strokeStyle = INK_HEX; g.lineWidth = 5; g.strokeRect(hx - 14, hy - 34, 42, 52);
        g.fillStyle = '#fff8e8'; g.fillRect(hx - 6, hy - 22, 26, 8);
      } else if (state.hold === 'quill') {
        g.strokeStyle = '#fffdf5'; g.lineWidth = 8;
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + 34, hy - 58); g.stroke();
        g.strokeStyle = INK_HEX; g.lineWidth = 3; g.stroke();
      }

      // Head (bright cel-shaded circle with thick dark ink)
      g.fillStyle = cfg.skin;
      g.strokeStyle = INK_HEX;
      g.lineWidth = 10;
      g.beginPath(); g.arc(0, -342, 68, 0, Math.PI * 2); g.fill(); g.stroke();

      // Hair & signature hats
      if (cfg.role === 'pedro') {
        g.fillStyle = '#241c1a';
        g.beginPath(); g.arc(0, -360, 66, Math.PI, Math.PI * 2); g.fill();
        // Straw salakot tilted on head
        g.fillStyle = '#deb561'; g.strokeStyle = INK_HEX; g.lineWidth = 8;
        g.beginPath(); g.moveTo(-98, -372); g.quadraticCurveTo(0, -476, 98, -372); g.closePath(); g.fill(); g.stroke();
      } else if (cfg.role === 'rosa') {
        g.fillStyle = '#282022';
        g.beginPath(); g.arc(0, -356, 66, Math.PI * 0.9, Math.PI * 2.1); g.fill();
        g.beginPath(); g.arc(-58, -376, 26, 0, Math.PI * 2); g.fill(); g.stroke();
      } else if (cfg.role === 'gov') {
        // Plumed Spanish bicorne hat
        g.fillStyle = '#1b2238'; g.strokeStyle = INK_HEX; g.lineWidth = 8;
        g.beginPath(); g.moveTo(-92, -374); g.quadraticCurveTo(0, -472, 92, -374); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#f0be4a'; g.fillRect(-52, -384, 104, 12);
        // Handlebar mustache
        g.strokeStyle = '#33221c'; g.lineWidth = 9;
        g.beginPath(); g.moveTo(-36, -320); g.quadraticCurveTo(-18, -334, 0, -326); g.quadraticCurveTo(18, -334, 36, -320); g.stroke();
      }

      // Eyes & expression
      const ex = state.expr || 'neutral';
      g.fillStyle = INK_HEX; g.strokeStyle = INK_HEX; g.lineWidth = 6;
      if (state.blink || ex === 'sleep') {
        g.beginPath(); g.moveTo(-32, -342); g.lineTo(-10, -342); g.stroke();
        g.beginPath(); g.moveTo(10, -342); g.lineTo(32, -342); g.stroke();
      } else if (ex === 'shock') {
        g.fillStyle = '#fff';
        g.beginPath(); g.arc(-22, -342, 13, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.arc(22, -342, 13, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = INK_HEX;
        g.beginPath(); g.arc(-22, -342, 5, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.arc(22, -342, 5, 0, Math.PI * 2); g.fill();
      } else {
        g.beginPath(); g.ellipse(-22, -344, 7, 10, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(22, -344, 7, 10, 0, 0, Math.PI * 2); g.fill();
      }

      // Eyebrows
      g.lineWidth = 6;
      if (ex === 'angry' || ex === 'stern') {
        g.beginPath(); g.moveTo(-38, -370); g.lineTo(-10, -356); g.stroke();
        g.beginPath(); g.moveTo(38, -370); g.lineTo(10, -356); g.stroke();
      } else if (ex === 'shock') {
        g.beginPath(); g.arc(-22, -366, 14, Math.PI, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(22, -366, 14, Math.PI, Math.PI * 2); g.stroke();
      } else if (ex === 'smirk' || ex === 'happy') {
        g.beginPath(); g.moveTo(-36, -364); g.lineTo(-10, -368); g.stroke();
        g.beginPath(); g.moveTo(10, -368); g.lineTo(36, -360); g.stroke();
      }

      // Mouth (lip-sync aware!)
      const open = (state.talk || 0) * 14;
      g.strokeStyle = INK_HEX; g.lineWidth = 6;
      if (ex === 'shock') {
        g.fillStyle = '#7a1f1d';
        g.beginPath(); g.ellipse(0, -304, 15, 19, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      } else if (open > 3) {
        g.fillStyle = '#8b2420';
        g.beginPath(); g.ellipse(0, -306, 16, 4 + open, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      } else if (ex === 'happy' || ex === 'smirk') {
        g.beginPath(); g.arc(0, -316, 20, 0.2, Math.PI - 0.2); g.stroke();
      } else if (ex === 'angry' || ex === 'stern') {
        g.beginPath(); g.moveTo(-18, -302); g.quadraticCurveTo(0, -312, 18, -302); g.stroke();
      } else {
        g.beginPath(); g.moveTo(-16, -306); g.lineTo(16, -306); g.stroke();
      }

      g.restore();
      tex.needsUpdate = true;
    }

    redraw({ expr: 'neutral' });
    scene.add(root);
    return { root, mesh, redraw, ratio };
  }

  // Hero characters + background Manila townsfolk (ALL always mounted — ZERO .visible pop-in!)
  const pedro = createCharSprite({ role: 'pedro', bodyType: 'adult', shirt: '#f5e6c8', sleeve: '#f5e6c8', pants: '#3b4a68', skin: '#f2c9a0' });
  const rosa  = createCharSprite({ role: 'rosa',  bodyType: 'elder', shirt: '#9c2c30', sleeve: '#9c2c30', pants: '#4a2428', skin: '#ecc098' });
  const gov   = createCharSprite({ role: 'gov',   bodyType: 'tall',  shirt: '#1e3056', sleeve: '#1e3056', pants: '#232838', skin: '#f4d2b4' });
  const town1 = createCharSprite({ role: 'folk',  bodyType: 'adult', shirt: '#4f7a58', sleeve: '#4f7a58', pants: '#433831', skin: '#ecc098', sash: '#d1a247' });
  const town2 = createCharSprite({ role: 'folk',  bodyType: 'child', shirt: '#4a6ea8', sleeve: '#4a6ea8', pants: '#363b47', skin: '#f2c9a0', sash: '#c84a36' });

  // Spoken line timing spans (synced to ElevenLabs 91.09s voiceover!)
  const LINES = [
    [0.00, 2.79, 'Nangutang si Pedro'],
    [3.04, 7.56, 'ng hindi darating na araw!'],
    [8.61, 10.41, 'Isang Lunes sa Maynila'],
    [10.65, 13.03, 'sa tindahan ni Aling Rosa'],
    [13.44, 14.10, 'Aling Rosa!'],
    [14.33, 16.19, 'Pautang ng isang sakong bigas'],
    [16.44, 18.60, 'Bayad sa Disyembre 31!'],
    [19.15, 20.94, 'Napataas ang kilay'],
    [21.33, 22.19, "Bukas na 'yun ah!"],
    [22.43, 25.37, 'Inabot ng dalawang Pasko!'],
    [25.84, 27.75, 'Ngumiti si Pedro'],
    [28.09, 29.38, 'Isulat niyo sa papel!'],
    [29.81, 32.44, 'Ibinigay ang sakong bigas'],
    [33.34, 36.18, 'Mahimbing na natulog'],
    [36.46, 38.29, 'Pag gising kinabukasan'],
    [38.53, 40.10, 'Nagulat ang buong bayan!'],
    [40.37, 41.77, 'Mula araw ng Lunes'],
    [41.97, 43.65, 'naging Miyerkules agad!'],
    [43.91, 45.35, 'Ang mas nakakapagtaka'],
    [45.59, 46.81, 'Bagong Taon na!'],
    [47.28, 48.82, 'Paano nangyari \'yun?'],
    [49.50, 51.53, 'Panahon ng Kastila'],
    [51.76, 56.84, 'nahuhuli ang kalendaryo'],
    [57.24, 60.17, 'Noong taong 1844'],
    [60.46, 65.71, 'binura ang isang araw!'],
    [66.04, 69.53, 'Dis 30 → Enero 1!'],
    [69.88, 74.74, 'Walang Disyembre 31!'],
    [75.45, 78.19, 'Masayang nagsaing si Pedro'],
    [78.53, 80.10, 'Bago pa makasubo'],
    [80.31, 81.98, 'kumatok sa pintuan!'],
    [82.28, 83.19, 'Si Aling Rosa!'],
    [83.39, 84.79, 'Hawak ang listahan!'],
    [85.20, 88.13, 'Petsa lang ang binura'],
    [88.37, 90.84, 'AKO lang sa UTANG mo!']
  ];

  // Compact 1–3 word bold Tagalog captions (2 frames early: t + 2/60)
  const CAPTIONS = [];
  for (const [a, b, txt] of LINES) {
    const words = txt.split(/\s+/);
    const chunks = [];
    for (let i = 0; i < words.length; i += 2) {
      chunks.push(words.slice(i, i + 2).join(' '));
    }
    const span = (b - a) / chunks.length;
    chunks.forEach((ch, idx) => {
      CAPTIONS.push([a + idx * span, a + (idx + 1) * span, ch]);
    });
  }

  // Camera Shot Schedule (34 dynamic shots, avg 2.68s, 6-frame word lead!)
  const SHOTS = [
    // Zone 1 — Hook & Deal (0..33.15)
    { a: 0.00, b: 2.85, pos: [1.8, 5.2, 8.8],  tgt: [0.0, 1.8, -0.5],  endPos: [0.4, 2.3, 5.9], endTgt: [0.1, 1.6, -0.3] },
    { a: 2.85, b: 5.80, pos: [-2.6, 2.2, 5.6], tgt: [-0.2, 1.5, -0.4], endPos: [-1.1, 2.0, 4.9], endTgt: [0.2, 1.5, -0.4] },
    { a: 5.80, b: 8.45, pos: [1.2, 2.0, 4.2],  tgt: [-0.5, 1.8, 0.0],  endPos: [0.4, 1.9, 3.6], endTgt: [-0.4, 1.8, 0.0] },
    { a: 8.45, b: 10.6, pos: [4.2, 3.8, 8.2],  tgt: [0.0, 1.8, -0.8],  endPos: [2.2, 2.4, 6.2], endTgt: [0.0, 1.6, -0.6] },
    { a: 10.6, b: 13.3, pos: [-3.2, 2.0, 5.1], tgt: [-0.6, 1.5, -0.2], endPos: [-1.2, 1.9, 4.4], endTgt: [0.1, 1.5, -0.4] },
    { a: 13.3, b: 16.3, pos: [1.4, 2.0, 4.3],  tgt: [-0.2, 1.65, -0.4],endPos: [0.8, 1.9, 3.8], endTgt: [-0.1, 1.65, -0.4] },
    { a: 16.3, b: 19.0, pos: [-1.0, 1.9, 3.9], tgt: [0.4, 1.7, -0.8],  endPos: [-0.6, 1.8, 3.4], endTgt: [0.5, 1.7, -0.8] },
    { a: 19.0, b: 21.2, pos: [0.5, 2.1, 2.9],  tgt: [0.6, 1.82, -1.5], endPos: [0.6, 2.05, 2.4], endTgt: [0.6, 1.85, -1.5] },
    { a: 21.2, b: 22.4, pos: [1.1, 2.0, 2.7],  tgt: [0.5, 1.85, -1.5], endPos: [0.9, 2.0, 2.35], endTgt: [0.5, 1.85, -1.5] },
    { a: 22.4, b: 25.7, pos: [-2.0, 2.2, 5.2], tgt: [0.2, 1.65, -0.7], endPos: [1.5, 2.1, 4.8], endTgt: [0.2, 1.65, -0.7] },
    { a: 25.7, b: 28.0, pos: [-1.3, 1.95, 3.2],tgt: [-0.7, 1.75, 0.2], endPos: [-0.9, 1.9, 2.7], endTgt: [-0.7, 1.78, 0.2] },
    { a: 28.0, b: 29.7, pos: [1.6, 2.2, 3.4],  tgt: [0.7, 1.45, -0.9], endPos: [1.2, 1.9, 2.9], endTgt: [0.8, 1.35, -0.9] },
    { a: 29.7, b: 33.1, pos: [0.6, 2.3, 6.1],  tgt: [-0.1, 1.45, -0.3],endPos: [-1.4, 2.3, 6.3], endTgt: [-0.2, 1.45, -0.2] },

    // Zone 2 — Pedro's Sleep & Shocked Morning (33.1..49.3)
    { a: 33.1, b: 36.3, pos: [11.6, 3.6, 6.4], tgt: [13.7, 1.1, -1.2], endPos: [12.9, 2.6, 4.9], endTgt: [13.7, 1.0, -1.3] },
    { a: 36.3, b: 38.4, pos: [15.8, 2.3, 4.5], tgt: [14.1, 1.5, -0.8], endPos: [14.4, 2.0, 3.7], endTgt: [14.0, 1.6, -0.8] },
    { a: 38.4, b: 40.3, pos: [-2.4, 2.8, 6.9], tgt: [0.2, 1.6, -0.5],  endPos: [2.0, 2.6, 6.4],  endTgt: [0.2, 1.6, -0.5] },
    { a: 40.3, b: 41.9, pos: [2.6, 2.8, 1.8],  tgt: [2.15, 2.75, -2.6],endPos: [2.3, 2.75, 1.2], endTgt: [2.15, 2.75, -2.6] },
    { a: 41.9, b: 43.8, pos: [16.4, 2.8, 1.6], tgt: [17.0, 2.85, -2.8],endPos: [16.7, 2.85, 0.9],endTgt: [17.0, 2.85, -2.8] },
    { a: 43.8, b: 45.5, pos: [12.0, 2.3, 5.0], tgt: [14.2, 1.7, -0.7], endPos: [13.5, 2.1, 4.3], endTgt: [14.2, 1.7, -0.7] },
    { a: 45.5, b: 47.1, pos: [14.8, 2.1, 3.9], tgt: [15.5, 2.1, -1.6], endPos: [15.6, 2.3, 3.2], endTgt: [15.8, 2.2, -1.8] },
    { a: 47.1, b: 49.3, pos: [13.1, 2.0, 3.1], tgt: [13.9, 1.8, -0.6], endPos: [13.6, 2.0, 2.6], endTgt: [13.9, 1.85, -0.6] },

    // Zone 3 — Governor-General 1844 Hall (49.3..75.2)
    { a: 49.3, b: 51.6, pos: [24.2, 4.6, 8.6], tgt: [28.0, 2.2, -1.2], endPos: [27.4, 2.9, 6.2], endTgt: [28.0, 2.1, -1.0] },
    { a: 51.6, b: 54.4, pos: [25.6, 2.8, 2.1], tgt: [25.05, 2.75, -2.8],endPos: [25.2, 2.75, 1.3],endTgt: [25.05, 2.75, -2.8] },
    { a: 54.4, b: 57.1, pos: [31.2, 2.7, 5.4], tgt: [27.6, 2.2, -1.5], endPos: [29.4, 2.4, 4.6], endTgt: [27.8, 2.2, -1.5] },
    { a: 57.1, b: 60.3, pos: [27.1, 2.2, 4.3], tgt: [28.0, 2.3, -1.5], endPos: [28.5, 2.4, 3.9], endTgt: [28.0, 2.4, -1.8] },
    { a: 60.3, b: 63.0, pos: [28.2, 2.4, 3.8], tgt: [28.0, 2.4, -1.8], endPos: [27.8, 2.6, 3.1], endTgt: [28.0, 2.6, -2.1] },
    { a: 63.0, b: 65.9, pos: [28.0, 3.1, 2.2], tgt: [28.0, 3.15, -2.85],endPos: [28.0, 3.15, 1.4],endTgt: [28.0, 3.15, -2.85] },
    { a: 65.9, b: 69.7, pos: [26.6, 2.9, 2.8], tgt: [28.0, 3.05, -2.85],endPos: [29.4, 2.9, 2.6], endTgt: [28.0, 3.05, -2.85] },
    { a: 69.7, b: 75.2, pos: [14.5, 2.1, 4.8], tgt: [15.4, 1.7, -0.7], endPos: [16.2, 2.0, 3.7], endTgt: [15.8, 1.7, -0.7] },

    // Zone 2 — Cooking, Knock, Door Reveal & Punchline (75.2..91.09)
    { a: 75.2, b: 78.4, pos: [17.4, 2.2, 2.8], tgt: [16.2, 1.5, -0.75],endPos: [16.6, 2.0, 2.1], endTgt: [16.3, 1.55, -0.75] },
    { a: 78.4, b: 80.2, pos: [15.2, 2.1, 3.6], tgt: [15.6, 1.7, -0.7], endPos: [14.7, 2.0, 3.2], endTgt: [15.2, 1.7, -0.8] },
    { a: 80.2, b: 82.2, pos: [12.8, 2.2, 3.4], tgt: [11.5, 1.8, -2.7], endPos: [12.2, 2.1, 2.4], endTgt: [11.4, 1.8, -2.7] },
    { a: 82.2, b: 85.0, pos: [14.2, 2.1, 4.8], tgt: [12.1, 1.7, -1.8], endPos: [13.1, 1.9, 3.6], endTgt: [11.8, 1.7, -1.8] },
    { a: 85.0, b: 88.2, pos: [11.9, 2.0, 2.8], tgt: [11.8, 1.85, -1.5],endPos: [12.1, 1.95, 2.2],endTgt: [11.8, 1.85, -1.5] },
    { a: 88.2, b: 91.09,pos: [13.9, 2.1, 5.1], tgt: [12.8, 1.6, -1.0], endPos: [12.9, 2.0, 3.9], endTgt: [12.5, 1.7, -1.1] }
  ];

  const VW = 1080, VH = 1920;

  function drawAnimeSpeedLines(g, intensity, cx = VW / 2, cy = VH * 0.42) {
    if (intensity <= 0.01) return;
    g.save();
    g.globalAlpha = intensity * 0.58;
    g.strokeStyle = '#fffaf0';
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + 0.07;
      const r0 = 310 + (i % 3) * 65;
      const r1 = 1280;
      g.lineWidth = 4 + (i % 4) * 3;
      g.beginPath();
      g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      g.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      g.stroke();
    }
    g.restore();
  }

  function drawSpeechBubble(g, text, x, y, tailX, tailY, pop, bg = '#fffdf6', fg = '#14121b') {
    if (pop <= 0.01) return;
    g.save();
    g.font = '900 40px system-ui, -apple-system, sans-serif';
    const maxW = 860;
    const rawW = g.measureText(text).width + 64;
    const boxW = Math.min(maxW, Math.max(260, rawW));
    const boxH = 92;
    const bx = clamp(x, boxW / 2 + 36, VW - boxW / 2 - 36);
    g.translate(bx, y);
    g.scale(pop, pop);
    g.fillStyle = bg;
    g.strokeStyle = INK_HEX;
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 28);
    g.fill(); g.stroke();
    // Tail triangle
    g.beginPath();
    g.moveTo(-18, boxH / 2 - 4);
    g.lineTo(clamp(tailX - bx, -boxW * 0.35, boxW * 0.35), clamp(tailY - y, boxH / 2 + 16, boxH / 2 + 54));
    g.lineTo(18, boxH / 2 - 4);
    g.closePath();
    g.fill(); g.stroke();
    // Text fit cleanly inside bubble
    g.fillStyle = fg;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 0, 2, boxW - 44);
    g.restore();
  }

  function drawCalloutArrow(g, label, x1, y1, x2, y2, pop, col = '#ff4b3a') {
    if (pop <= 0.01) return;
    g.save();
    g.globalAlpha = clamp(pop, 0, 1);
    g.strokeStyle = INK_HEX; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(lerp(x1, x2, pop), lerp(y1, y2, pop)); g.stroke();
    g.strokeStyle = col; g.lineWidth = 7;
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(lerp(x1, x2, pop), lerp(y1, y2, pop)); g.stroke();
    g.fillStyle = '#ffe156'; g.strokeStyle = INK_HEX; g.lineWidth = 9;
    g.font = '900 44px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.strokeText(label, x1, y1 - 36, 900);
    g.fillText(label, x1, y1 - 36, 900);
    g.restore();
  }

  function drawHeadlineInsert(g, t, t0, t1, title, sub) {
    if (t < t0 || t > t1) return;
    const pIn = spring(seg(t, t0, t0 + 0.45), 11, 5.2);
    const pOut = t > t1 - 0.3 ? seg(t, t1 - 0.3, t1) : 0;
    const sc = pIn * (1 - pOut * 0.65);
    const rot = (1 - pIn) * -1.2 - 0.03;
    g.save();
    g.translate(VW / 2, VH * 0.25);
    g.rotate(rot);
    g.scale(sc, sc);
    g.fillStyle = '#fff6e0'; g.strokeStyle = INK_HEX; g.lineWidth = 12;
    g.beginPath(); g.roundRect(-410, -135, 820, 270, 24); g.fill(); g.stroke();
    g.fillStyle = '#c83e2b';
    g.fillRect(-380, -106, 760, 58);
    g.fillStyle = '#fff'; g.font = '900 32px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BALITANG MAYNILA — 1844', 0, -77, 720);
    g.fillStyle = INK_HEX; g.font = '900 56px system-ui, sans-serif';
    g.fillText(title, 0, 14, 740);
    g.fillStyle = '#7a251d'; g.font = '800 36px system-ui, sans-serif';
    g.fillText(sub, 0, 86, 740);
    g.restore();
  }

  // --- Main Deterministic Frame Renderer ---
  function drawAt(rawT) {
    const t = clamp(rawT, 0, DURATION - 1e-4);

    // 1. Living secondary world motion (clouds, wind-swaying palms, lamps, dust motes, steam)
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.x = ((c.userData.baseX + t * c.userData.speed + 20) % 72) - 20;
      c.position.y = c.userData.baseY + Math.sin(t * 0.7 + i) * 0.22;
    }
    for (let i = 0; i < palms.length; i++) {
      const p = palms[i];
      p.userData.crown.rotation.z = Math.sin(t * 1.45 + p.userData.phase) * 0.085;
      p.userData.crown.rotation.x = Math.cos(t * 1.1 + p.userData.phase) * 0.045;
    }
    for (let i = 0; i < lamps.length; i++) {
      lamps[i].rotation.z = Math.sin(t * 1.8 + i * 1.3) * 0.09;
    }
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i], d = m.userData;
      m.position.set(
        d.bx + Math.sin(t * d.sp + d.ph) * 0.45,
        d.by + Math.cos(t * d.sp * 0.8 + d.ph) * 0.35,
        d.bz
      );
    }
    for (let i = 0; i < steamPuffs.length; i++) {
      const sp = steamPuffs[i];
      const u = (t * 0.55 + sp.phase) % 1;
      sp.mesh.position.set(Math.sin(u * 6 + i) * 0.16, u * 1.55, Math.cos(u * 5) * 0.08);
      sp.mesh.scale.setScalar(0.55 + u * 1.1);
      sp.mesh.material.opacity = (1 - u) * 0.52;
    }

    // Sky / Atmosphere shifts (night sleep beat 33.1..36.3)
    const nightAmt = (t >= 33.0 && t <= 36.6)
      ? Math.min(smooth(t, 33.0, 33.6), 1 - smooth(t, 36.0, 36.6))
      : 0;
    hemi.intensity = lerp(1.28, 0.48, nightAmt);
    sun.intensity = lerp(2.38, 0.65, nightAmt);
    scene.background.setHex(nightAmt > 0.5 ? 0x1a2342 : 0x9ec8f0);
    scene.fog.color.setHex(nightAmt > 0.5 ? 0x202b4d : 0xdde9f5);

    // 2. Hero Giant 1844 Calendar Texture Swap + Pop Bounce
    const erased = t >= 63.1;
    z3GiantCalMat.map = erased ? cal1844After : cal1844Before;
    const calPop = erased ? 1 + (1 - spring(seg(t, 63.1, 63.7), 12, 6)) * 0.16 : 1;
    z3GiantCal.scale.set(calPop, calPop, 1);

    // Door swing reveal at Pedro's house (82.05s)
    const doorOpen = smooth(t, 82.0, 82.65);
    doorPivot.rotation.y = lerp(0, 1.52, doorOpen);

    // 3. Character positions, facing & 4-phase action-verb choreography (zero .visible pop-in!)
    const pedroTalk = lipSyncEnvelope(t, [[13.44, 18.6], [25.84, 29.4]]);
    const rosaTalk  = lipSyncEnvelope(t, [[19.15, 25.37], [85.2, 90.84]]);
    const govTalk   = lipSyncEnvelope(t, [[57.24, 69.53]]);
    const blink = ((t * 0.9) % 3.4) > 3.26;

    // Default staging per zone (characters always active, never teleport-popped in same static frame)
    if (t < 33.1) {
      // Zone 1: Tindahan ni Aling Rosa
      const wIn = walkTo(t, 8.45, 11.4, [-3.9, 0.45], [-0.95, 0.25]);
      const hand = actionHandOver(t, 29.9, 1.3);
      const pushSack = actionPushProp(t, 30.8, 0.9);
      pedro.root.position.set(t < 8.45 ? -1.05 + Math.sin(t * 1.1) * 0.15 : wIn.x, wIn.bob, t < 8.45 ? 0.25 : wIn.z);
      pedro.root.rotation.z = wIn.lean + (pushSack.lean || 0);
      pedro.redraw({
        expr: t > 25.7 && t < 29.5 ? 'smirk' : t > 21.2 && t < 25.4 ? 'happy' : 'neutral',
        blink, talk: pedroTalk, legSwing: wIn.swing, armSwing: hand.ext * 0.8 + (pushSack.push || 0) * 0.6
      });
      // Rice sack moves cleanly from counter to Pedro
      const sackU = smooth(t, 30.2, 31.8);
      heroSack.position.set(lerp(0.25, -0.55, sackU), lerp(0.0, 0.55, Math.sin(sackU * Math.PI) * 0.8), lerp(-0.15, 0.48, sackU));

      rosa.root.position.set(0.75, Math.sin(t * 1.9) * 0.025, -1.62);
      const rosaPunch = actionPunch(t, 21.3, 0.6);
      rosa.root.rotation.z = rosaPunch.lean * 0.5;
      rosa.redraw({
        expr: t > 19.0 && t < 25.5 ? 'angry' : 'neutral',
        blink: ((t * 0.75 + 1.1) % 3.8) > 3.66,
        talk: rosaTalk, armSwing: rosaPunch.reach * 0.85, hold: 'ledger'
      });

      town1.root.position.set(-2.95, Math.sin(t * 1.5) * 0.02, -0.35);
      town1.redraw({ expr: 'neutral', blink: false });
      town2.root.position.set(2.45, Math.sin(t * 1.7 + 1) * 0.02, -0.15);
      town2.redraw({ expr: 'neutral', blink: false });

      gov.root.position.set(28.0, 0.22, -1.6);
      gov.redraw({ expr: 'neutral', hold: 'quill' });
    } else if (t < 49.3) {
      // Shocked town beat briefly flashes back to Zone 1 (38.4..41.9) while Pedro sleeps/wakes in Zone 2
      const wakeHop = t >= 36.4 && t <= 37.2 ? Math.sin(seg(t, 36.4, 37.2) * Math.PI) * 0.35 : 0;
      pedro.root.position.set(t < 36.4 ? 13.7 : 15.25, 0.25 + wakeHop, -1.05);
      pedro.root.rotation.z = t < 36.4 ? -1.35 : Math.sin(t * 4) * 0.04;
      pedro.redraw({
        expr: t < 36.4 ? 'sleep' : t < 43.8 ? 'shock' : 'happy',
        blink: t < 36.4, armSwing: t > 36.4 ? Math.sin(t * 6) * 0.45 : 0
      });
      rosa.root.position.set(0.75, 0.0, -1.62);
      rosa.redraw({ expr: 'shock', hold: 'ledger' });
      town1.root.position.set(-2.5, Math.abs(Math.sin(t * 7)) * 0.08, -0.25);
      town1.redraw({ expr: 'shock', armSwing: 0.7 });
      town2.root.position.set(2.1, Math.abs(Math.sin(t * 7.5 + 1)) * 0.09, -0.15);
      town2.redraw({ expr: 'shock', armSwing: -0.7 });
      gov.root.position.set(28.0, 0.22, -1.6);
      gov.redraw({ expr: 'neutral', hold: 'quill' });
    } else if (t < 75.2) {
      // Zone 3: Governor-General's 1844 Hall
      const govPull = actionPull(t, 61.5, 1.1);
      const govPunch = actionPunch(t, 63.0, 0.65);
      gov.root.position.set(28.0 + Math.sin(t * 0.9) * 0.35, 0.22, -1.55);
      gov.root.rotation.z = govPull.lean + govPunch.lean * 0.6;
      gov.redraw({
        expr: t > 62.5 && t < 66.5 ? 'angry' : 'smirk',
        blink, talk: govTalk, armSwing: govPunch.reach * 0.95 + Math.sin(t * 3) * 0.25, hold: 'quill'
      });
      pedro.root.position.set(15.3, 0.25 + Math.abs(Math.sin(t * 4.5)) * 0.08, -0.75);
      pedro.root.rotation.z = 0;
      pedro.redraw({ expr: 'happy', armSwing: Math.sin(t * 5.2) * 0.5 });
      rosa.root.position.set(11.6, 0.25, -3.55);
      rosa.redraw({ expr: 'stern', hold: 'ledger' });
    } else {
      // Zone 2: Pedro cooking, knock, Aling Rosa doorway reveal & punchline!
      const wInRosa = walkTo(t, 82.1, 83.6, [11.6, -3.45], [12.15, -1.15]);
      const rosaStamp = actionPunch(t, 88.35, 0.6);
      pedro.root.position.set(15.35, 0.25 + Math.abs(Math.sin(t * 3.8)) * 0.04, -0.65);
      pedro.root.rotation.z = t > 82.3 ? 0.08 : 0;
      pedro.redraw({
        expr: t < 80.2 ? 'happy' : 'shock',
        blink, armSwing: t < 80.2 ? Math.sin(t * 6.5) * 0.55 : -0.7
      });
      rosa.root.position.set(t < 82.1 ? 11.6 : wInRosa.x, 0.25 + wInRosa.bob, t < 82.1 ? -3.45 : wInRosa.z);
      rosa.root.rotation.z = wInRosa.lean + rosaStamp.lean * 0.65;
      rosa.redraw({
        expr: 'angry', blink: false, talk: rosaTalk,
        legSwing: wInRosa.swing, armSwing: rosaStamp.reach * 0.95 + 0.35, hold: 'ledger'
      });
      gov.root.position.set(28.0, 0.22, -1.6);
      gov.redraw({ expr: 'neutral', hold: 'quill' });
    }

    // 4. Camera Selection (C1+C2 smootherstep, micro-breathing, hit shakes, snapped shadows)
    let sh = SHOTS[SHOTS.length - 1];
    for (let i = 0; i < SHOTS.length; i++) {
      if (t >= SHOTS[i].a && t < SHOTS[i].b) { sh = SHOTS[i]; break; }
    }
    const u = smooth(t, sh.a, sh.b);
    let cx = lerp(sh.pos[0], sh.endPos[0], u);
    let cy = lerp(sh.pos[1], sh.endPos[1], u);
    let cz = lerp(sh.pos[2], sh.endPos[2], u);
    let tx = lerp(sh.tgt[0], sh.endTgt[0], u);
    let ty = lerp(sh.tgt[1], sh.endTgt[1], u);
    let tz = lerp(sh.tgt[2], sh.endTgt[2], u);

    // Subtle continuous handheld breathing (ensures zero dead holds!)
    cx += Math.sin(t * 2.1) * 0.08;
    cy += Math.cos(t * 1.7) * 0.055;
    tx += Math.sin(t * 1.3 + 0.5) * 0.04;

    // Impact camera shakes synced to SFX peaks
    for (const [ht, amp] of [[2.45, 0.14], [21.25, 0.16], [38.65, 0.24], [63.1, 0.28], [80.35, 0.18], [88.55, 0.26]]) {
      const [sx, sy] = shake(t, ht, 0.32, amp);
      cx += sx; cy += sy;
    }

    camera.position.set(cx, cy, cz);
    camera.lookAt(tx, ty, tz);
    snapShadowCenter(sun, tx, 0, tz);

    // Render 3D WebGL frame
    renderer.render(scene, camera);

    // Composite 3D frame onto output 2D canvas
    ctx2d.drawImage(glCanvas, 0, 0, W, H);

    // 5. 2D Comic VFX, Speech Bubbles, Callout Arrows, Headline Insert (in virtual 1080x1920 space!)
    ctx2d.save();
    ctx2d.scale(W / VW, H / VH);

    if (t >= 38.5 && t <= 40.0) drawAnimeSpeedLines(ctx2d, Math.sin(seg(t, 38.5, 40.0) * Math.PI));
    if (t >= 62.9 && t <= 64.4) drawAnimeSpeedLines(ctx2d, Math.sin(seg(t, 62.9, 64.4) * Math.PI));
    if (t >= 82.1 && t <= 83.4) drawAnimeSpeedLines(ctx2d, Math.sin(seg(t, 82.1, 83.4) * Math.PI));
    if (t >= 88.3 && t <= 90.4) drawAnimeSpeedLines(ctx2d, 0.85 * Math.sin(seg(t, 88.3, 90.4) * Math.PI));

    // Speech bubbles
    if (t >= 16.4 && t <= 18.8) drawSpeechBubble(ctx2d, 'Disyembre 31 po!', VW * 0.45, VH * 0.24, VW * 0.38, VH * 0.40, spring(seg(t, 16.4, 16.85)));
    if (t >= 21.2 && t <= 22.8) drawSpeechBubble(ctx2d, "Bukas na 'yun ah!", VW * 0.52, VH * 0.22, VW * 0.56, VH * 0.39, spring(seg(t, 21.2, 21.6)), '#ffe76a');
    if (t >= 28.0 && t <= 29.7) drawSpeechBubble(ctx2d, 'Isulat sa papel!', VW * 0.46, VH * 0.24, VW * 0.38, VH * 0.40, spring(seg(t, 28.0, 28.45)));
    if (t >= 85.2 && t <= 88.1) drawSpeechBubble(ctx2d, 'Petsa lang binura!', VW * 0.50, VH * 0.23, VW * 0.42, VH * 0.39, spring(seg(t, 85.2, 85.65)), '#fff3cc');
    if (t >= 88.3 && t <= 90.9) drawSpeechBubble(ctx2d, 'AKO lang sa UTANG!', VW * 0.50, VH * 0.22, VW * 0.44, VH * 0.39, spring(seg(t, 88.3, 88.75)), '#ff5a4a', '#ffffff');

    // Callout arrows (kept clear of map/sign lettering!)
    if (t >= 40.4 && t <= 43.5) drawCalloutArrow(ctx2d, 'WALANG MARTES?!', VW * 0.50, VH * 0.16, VW * 0.50, VH * 0.29, spring(seg(t, 40.4, 40.9)));
    if (t >= 52.0 && t <= 56.4) drawCalloutArrow(ctx2d, '-1 ARAW!', VW * 0.50, VH * 0.17, VW * 0.42, VH * 0.29, spring(seg(t, 52.0, 52.5)), '#1e50a2');

    // Spinning headline gag insert (positioned cleanly above Governor's face!)
    drawHeadlineInsert(ctx2d, t, 63.3, 66.2, 'BINURA ANG DIS. 31!', 'DISYEMBRE 30 → ENERO 1');

    // 6. Warm Vignette + Deterministic Comic Paper Grain Finishing Pass
    const vig = ctx2d.createRadialGradient(VW / 2, VH / 2, VW * 0.36, VW / 2, VH / 2, VH * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(22,14,18,0.34)');
    ctx2d.fillStyle = vig;
    ctx2d.fillRect(0, 0, VW, VH);
    const pat = ctx2d.createPattern(grainCanvas, 'repeat');
    if (pat) {
      ctx2d.save();
      ctx2d.globalAlpha = 0.22;
      ctx2d.fillStyle = pat;
      ctx2d.fillRect(0, 0, VW, VH);
      ctx2d.restore();
    }

    // 7. 2-Frame-Early 1–3 Word Bold Tagalog Captions in Safe Zone (y = 72%)
    const capT = t + 2 / FPS;
    let activeCap = null;
    for (let i = 0; i < CAPTIONS.length; i++) {
      if (capT >= CAPTIONS[i][0] && capT < CAPTIONS[i][1]) { activeCap = CAPTIONS[i]; break; }
    }
    if (activeCap) {
      const pop = spring(seg(capT, activeCap[0], activeCap[0] + 0.14), 14, 7);
      const sc = 0.88 + 0.12 * pop;
      const txt = activeCap[2].toUpperCase();
      ctx2d.save();
      ctx2d.translate(VW / 2, VH * 0.72);
      ctx2d.scale(sc, sc);
      ctx2d.font = '900 72px system-ui, -apple-system, sans-serif';
      ctx2d.textAlign = 'center';
      ctx2d.textBaseline = 'middle';
      ctx2d.lineJoin = 'round';
      ctx2d.lineWidth = 17;
      ctx2d.strokeStyle = INK_HEX;
      ctx2d.strokeText(txt, 0, 0, 920);
      ctx2d.fillStyle = '#ffe359';
      ctx2d.fillText(txt, 0, 0, 920);
      ctx2d.restore();
    }

    ctx2d.restore();
  }

  return {
    title: 'Ang Nawawalang Araw (1844) — Utang ni Pedro',
    duration: DURATION,
    ready: Promise.resolve(),
    renderer,
    drawAt
  };
}
createStory.width = 1080;
createStory.height = 1920;
