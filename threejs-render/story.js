// Ang Utang na Bigas sa Disyembre 31 (1844) — Flagship 9:16 2D-in-3D Three.js Story
// 100% self-contained for both local QA preview and 15-chunk parallel GitHub Actions cloud rendering.
// Deterministic: seeded PRNG only (100% chunk-render reproducible).

function createStory(THREE, canvas, width = 540, height = 960) {
  const DURATION = 91.10;
  const TITLE = 'Ang Utang na Bigas sa Disyembre 31 (1844)';

  // ---------- Seeded deterministic PRNG ----------
  function makeRng(seed) {
    let s = seed >>> 0;
    return function rand() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = makeRng(18441231);

  // ---------- Deterministic Math, Easing & Motion Helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const smootherstep = (t, a, b) => {
    const u = clamp((t - a) / Math.max(1e-5, b - a));
    return u * u * u * (u * (u * 6 - 15) + 10);
  };
  const whipMix = (t, a, b, p = 3.2) => {
    const u = clamp((t - a) / Math.max(1e-5, b - a));
    return u < 0.5 ? 0.5 * Math.pow(2 * u, p) : 1 - 0.5 * Math.pow(2 * (1 - u), p);
  };
  const backOut = (u, s = 1.70158) => {
    const k = clamp(u) - 1;
    return 1 + (s + 1) * k * k * k + s * k * k;
  };
  function shake(t, start, dur = 0.42, amp = 0.14, freq = 46) {
    if (t < start || t > start + dur) return [0, 0, 0];
    const u = (t - start) / dur;
    const decay = (1 - u) * (1 - u);
    return [
      Math.sin(t * freq * 1.13) * amp * decay,
      Math.cos(t * freq * 0.89) * amp * decay,
      Math.sin(t * freq * 0.67) * amp * 0.25 * decay,
    ];
  }

  // ---------- Character Height Ratios ----------
  const CHAR_RATIOS = { adult: 1.0, tall: 1.12, elder: 0.94, kid: 0.68, tiny: 0.52 };

  // ---------- 4-Phase Physical Action Choreography Helpers ----------
  function walkTo(t, t0, t1, p0, p1) {
    const u = smootherstep(t, t0, t1);
    const active = t >= t0 && t <= t1;
    const phase = active ? (t - t0) * 8.2 : 0;
    const bob = active ? Math.abs(Math.sin(phase)) * 0.09 : 0;
    const stride = active ? Math.sin(phase) : 0;
    return {
      x: mix(p0[0], p1[0], u),
      y: mix(p0[1], p1[1], u) + bob,
      z: mix(p0[2], p1[2], u),
      stride,
      active,
      u,
    };
  }
  function actionPunch(t, t0, dur = 0.65) {
    // 4 phases: anticipate (0-0.28), strike (0.28-0.46), impact hold (0.46-0.68), recover (0.68-1.0)
    if (t < t0 || t > t0 + dur) return { phase: 0, reach: 0, lean: 0, impact: 0 };
    const u = (t - t0) / dur;
    if (u < 0.28) {
      const k = u / 0.28;
      return { phase: 1, reach: -0.45 * k, lean: -0.22 * k, impact: 0 };
    }
    if (u < 0.46) {
      const k = (u - 0.28) / 0.18;
      return { phase: 2, reach: mix(-0.45, 1.0, k * k), lean: mix(-0.22, 0.32, k), impact: k > 0.7 ? 1 : 0 };
    }
    if (u < 0.68) {
      return { phase: 3, reach: 1.0, lean: 0.30, impact: 1 - (u - 0.46) / 0.22 };
    }
    const k = (u - 0.68) / 0.32;
    return { phase: 4, reach: mix(1.0, 0, k), lean: mix(0.30, 0, k), impact: 0 };
  }
  function actionPull(t, t0, dur = 0.95) {
    if (t < t0 || t > t0 + dur) return { reach: 0, lift: 0, lean: 0 };
    const u = (t - t0) / dur;
    if (u < 0.30) {
      const k = u / 0.30;
      return { reach: 0.7 * k, lift: 0, lean: 0.22 * k };
    }
    if (u < 0.68) {
      const k = (u - 0.30) / 0.38;
      return { reach: mix(0.7, -0.15, k), lift: k, lean: mix(0.22, -0.18, k) };
    }
    const k = (u - 0.68) / 0.32;
    return { reach: mix(-0.15, 0.1, k), lift: 1.0, lean: mix(-0.18, 0.05, k) };
  }
  function actionPushProp(t, t0, dur = 0.85, p0 = [0, 0, 0], p1 = [1, 0, 0]) {
    const u = smootherstep(t, t0 + dur * 0.22, t0 + dur * 0.78);
    const arc = Math.sin(u * Math.PI) * 0.16;
    return {
      x: mix(p0[0], p1[0], u),
      y: mix(p0[1], p1[1], u) + arc,
      z: mix(p0[2], p1[2], u),
      u,
    };
  }
  function actionHandOver(t, t0, dur = 1.15, pFrom = [0, 1, 0], pTo = [1, 1, 0]) {
    const u = smootherstep(t, t0 + dur * 0.20, t0 + dur * 0.82);
    const arc = Math.sin(u * Math.PI) * 0.32;
    return {
      x: mix(pFrom[0], pTo[0], u),
      y: mix(pFrom[1], pTo[1], u) + arc,
      z: mix(pFrom[2], pTo[2], u),
      u,
      active: t >= t0 && t <= t0 + dur,
    };
  }

  // ---------- Deterministic PCF Shadow Patch + Texel Snapping ----------
  function patchStableShadows() {
    const IGN = 'interleavedGradientNoise( gl_FragCoord.xy )';
    if (THREE.ShaderChunk && THREE.ShaderChunk.shadowmap_pars_fragment &&
        THREE.ShaderChunk.shadowmap_pars_fragment.includes(IGN)) {
      THREE.ShaderChunk.shadowmap_pars_fragment =
        THREE.ShaderChunk.shadowmap_pars_fragment.split(IGN).join('0.0');
    }
  }
  function snapShadowCenter(c, dir, extent, mapSize = 2048) {
    const l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const f = [-dir[0] / l, -dir[1] / l, -dir[2] / l];
    let rx = -f[2], rz = f[0];
    const rl = Math.hypot(rx, rz);
    if (rl < 1e-4) return c;
    rx /= rl; rz /= rl;
    const ux = -rz * f[1], uy = rz * f[0] - rx * f[2], uz = rx * f[1];
    const texel = (2 * extent) / mapSize;
    const dr = c[0] * rx + c[2] * rz;
    const du = c[0] * ux + c[1] * uy + c[2] * uz;
    const er = Math.round(dr / texel) * texel - dr;
    const eu = Math.round(du / texel) * texel - du;
    return [c[0] + rx * er + ux * eu, c[1] + uy * eu, c[2] + rz * er + uz * eu];
  }
  patchStableShadows();

  // ---------- Renderer Setup (WebGL2 + ACES Filmic Tone Mapping + 2D HUD Composite) ----------
  canvas.width = width;
  canvas.height = height;
  const ctx2d = canvas.getContext('2d');
  const glCanvas = document.createElement('canvas');
  glCanvas.width = width;
  glCanvas.height = height;

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bc4e8);
  scene.fog = new THREE.FogExp2(0xcde2f3, 0.014);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);

  // ---------- Lighting Rig ----------
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x5c4a3c, 0.62);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.05);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 55;
  const SHADOW_EXT = 14;
  keyLight.shadow.camera.left = -SHADOW_EXT;
  keyLight.shadow.camera.right = SHADOW_EXT;
  keyLight.shadow.camera.top = SHADOW_EXT;
  keyLight.shadow.camera.bottom = -SHADOW_EXT;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(0x88b4ff, 0.58);
  rimLight.position.set(-10, 9, -12);
  scene.add(rimLight);

  const bedroomLampLight = new THREE.PointLight(0xffb55a, 0, 11, 1.5);
  bedroomLampLight.position.set(36.3, 1.45, -1.65);
  scene.add(bedroomLampLight);

  const stoveGlowLight = new THREE.PointLight(0xff6b2b, 2.4, 7, 1.6);
  stoveGlowLight.position.set(43.2, 0.9, -1.55);
  scene.add(stoveGlowLight);

  // ---------- Painted PBR Texture Factory (3-Layer Albedo + Roughness + Bump) ----------
  const INK_HEX = 0x14121b;
  function makePaintedTex(kind, baseHex, accentHex, repeatX = 1, repeatY = 1) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const c = cv.getContext('2d');
    const r2 = makeRng((kind.length * 7919) ^ parseInt(baseHex.replace('#', ''), 16));
    c.fillStyle = baseHex;
    c.fillRect(0, 0, 256, 256);

    // Layer 1: painterly broad wash
    for (let i = 0; i < 42; i++) {
      c.fillStyle = i % 2 === 0 ? accentHex : baseHex;
      c.globalAlpha = 0.08 + r2() * 0.12;
      c.beginPath();
      c.ellipse(r2() * 256, r2() * 256, 18 + r2() * 48, 10 + r2() * 34, r2() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // Layer 2: structural pattern
    if (kind === 'wood') {
      for (let y = 0; y < 256; y += 32) {
        c.fillStyle = 'rgba(20,18,27,0.22)';
        c.fillRect(0, y, 256, 2);
        for (let s = 0; s < 14; s++) {
          c.strokeStyle = s % 2 ? 'rgba(255,235,205,0.08)' : 'rgba(28,16,10,0.16)';
          c.lineWidth = 1.4;
          c.beginPath();
          const gy = y + 4 + r2() * 24;
          c.moveTo(0, gy);
          c.bezierCurveTo(85, gy + (r2() - 0.5) * 6, 170, gy + (r2() - 0.5) * 6, 256, gy);
          c.stroke();
        }
      }
    } else if (kind === 'stone' || kind === 'cobble') {
      const rows = kind === 'cobble' ? 8 : 6;
      const rh = 256 / rows;
      for (let row = 0; row < rows; row++) {
        const cols = kind === 'cobble' ? 6 : 4;
        const cw = 256 / cols;
        const off = (row % 2) * (cw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const x = col * cw + off;
          const y = row * rh;
          c.fillStyle = r2() > 0.5 ? accentHex : baseHex;
          c.globalAlpha = 0.35 + r2() * 0.35;
          c.beginPath();
          c.roundRect(x + 3, y + 3, cw - 6, rh - 6, 5);
          c.fill();
          c.globalAlpha = 0.42;
          c.strokeStyle = '#14121b';
          c.lineWidth = 2;
          c.stroke();
        }
      }
      c.globalAlpha = 1;
    } else if (kind === 'sawali') {
      c.strokeStyle = accentHex;
      c.lineWidth = 6;
      for (let i = -256; i < 512; i += 18) {
        c.globalAlpha = 0.32;
        c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 256, 256); c.stroke();
        c.beginPath(); c.moveTo(i + 256, 0); c.lineTo(i, 256); c.stroke();
      }
      c.globalAlpha = 1;
    } else if (kind === 'burlap') {
      c.strokeStyle = accentHex;
      c.lineWidth = 2;
      for (let i = 0; i < 256; i += 6) {
        c.globalAlpha = 0.24;
        c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke();
        c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke();
      }
      c.globalAlpha = 1;
    } else if (kind === 'roof') {
      for (let y = 0; y < 256; y += 28) {
        for (let x = 0; x < 256; x += 28) {
          c.fillStyle = (x + y) % 56 === 0 ? accentHex : baseHex;
          c.beginPath();
          c.arc(x + 14, y + 14, 15, 0, Math.PI, false);
          c.fill();
          c.strokeStyle = 'rgba(20,18,27,0.38)';
          c.lineWidth = 2;
          c.stroke();
        }
      }
    } else if (kind === 'plaster') {
      for (let i = 0; i < 120; i++) {
        c.fillStyle = r2() > 0.5 ? 'rgba(255,250,235,0.12)' : 'rgba(60,45,30,0.08)';
        c.fillRect(r2() * 256, r2() * 256, 4 + r2() * 14, 4 + r2() * 14);
      }
    }

    // Layer 3: fine ink speckles
    c.fillStyle = 'rgba(20,18,27,0.14)';
    for (let i = 0; i < 160; i++) {
      c.fillRect(r2() * 256, r2() * 256, 2, 2);
    }

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  function makeScuffOverlay(w, d, seed = 99) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const c = cv.getContext('2d');
    const r2 = makeRng(seed);
    for (let i = 0; i < 65; i++) {
      c.fillStyle = i % 3 === 0 ? 'rgba(25,20,18,0.13)' : 'rgba(92,70,48,0.10)';
      c.beginPath();
      c.ellipse(r2() * 256, r2() * 256, 8 + r2() * 34, 4 + r2() * 16, r2() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.95, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.015;
    mesh.receiveShadow = true;
    return mesh;
  }

  function inked(mesh, threshold = 20, color = INK_HEX) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
    const lines = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color }));
    lines.renderOrder = 1;
    mesh.add(lines);
    return mesh;
  }

  function makeSignTexture(lines, bg = '#f4e4bf', border = '#3b2416', fg = '#1b1622', accent = '#b82924', w = 512, h = 256) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // wood/parchment grain
    c.strokeStyle = 'rgba(59,36,22,0.08)';
    c.lineWidth = 3;
    for (let y = 12; y < h; y += 18) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }
    c.strokeStyle = border;
    c.lineWidth = 14;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.strokeStyle = '#14121b';
    c.lineWidth = 4;
    c.strokeRect(20, 20, w - 40, h - 40);

    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const step = (h - 56) / lines.length;
    lines.forEach((ln, idx) => {
      const y = 28 + step * (idx + 0.5);
      const isAcc = ln.startsWith('*');
      const txt = isAcc ? ln.slice(1) : ln;
      c.font = isAcc ? `900 ${Math.round(step * 0.66)}px Georgia, serif` : `900 ${Math.round(step * 0.54)}px "Trebuchet MS", sans-serif`;
      c.fillStyle = isAcc ? accent : fg;
      c.fillText(txt, w / 2, y, w - 58);
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---------- Materials Library ----------
  const mats = {
    plaster: new THREE.MeshStandardMaterial({ map: makePaintedTex('plaster', '#eadcc3', '#d6c29f', 2, 2), roughness: 0.88 }),
    stone: new THREE.MeshStandardMaterial({ map: makePaintedTex('stone', '#a99a86', '#8b7b68', 3, 2), roughness: 0.92 }),
    cobble: new THREE.MeshStandardMaterial({ map: makePaintedTex('cobble', '#8d8479', '#6e655c', 6, 4), roughness: 0.94 }),
    woodDark: new THREE.MeshStandardMaterial({ map: makePaintedTex('wood', '#4c3121', '#352014', 2, 2), roughness: 0.78 }),
    woodWarm: new THREE.MeshStandardMaterial({ map: makePaintedTex('wood', '#8d5b34', '#6b4222', 2, 2), roughness: 0.74 }),
    woodFloor: new THREE.MeshStandardMaterial({ map: makePaintedTex('wood', '#7a5233', '#5c3a21', 4, 4), roughness: 0.80 }),
    sawali: new THREE.MeshStandardMaterial({ map: makePaintedTex('sawali', '#cfb382', '#a88753', 3, 2), roughness: 0.88 }),
    roof: new THREE.MeshStandardMaterial({ map: makePaintedTex('roof', '#a8472d', '#82311d', 4, 2), roughness: 0.85 }),
    burlap: new THREE.MeshStandardMaterial({ map: makePaintedTex('burlap', '#cfa973', '#a6804d', 2, 2), roughness: 0.94 }),
    grass: new THREE.MeshStandardMaterial({ map: makePaintedTex('plaster', '#578a47', '#3f6e33', 3, 3), roughness: 0.92 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x3f7b3b, roughness: 0.85 }),
    foliageHi: new THREE.MeshStandardMaterial({ color: 0x5c9b49, roughness: 0.82 }),
    crimson: new THREE.MeshStandardMaterial({ map: makePaintedTex('burlap', '#8e2427', '#67171a', 2, 2), roughness: 0.84 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xdca742, roughness: 0.35, metalness: 0.55 }),
    capizGlow: new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffd27d, emissiveIntensity: 0.45, roughness: 0.4 }),
    pillow: new THREE.MeshStandardMaterial({ map: makePaintedTex('burlap', '#f6f1e6', '#dfd5c3', 1, 1), roughness: 0.92 }),
    blanket: new THREE.MeshStandardMaterial({ map: makePaintedTex('burlap', '#2e5d7c', '#1e425b', 2, 2), roughness: 0.88 }),
    mattress: new THREE.MeshStandardMaterial({ map: makePaintedTex('burlap', '#e2d2b5', '#c5b18f', 2, 2), roughness: 0.90 }),
    clay: new THREE.MeshStandardMaterial({ color: 0x9b4d31, roughness: 0.78 }),
    riceWhite: new THREE.MeshStandardMaterial({ color: 0xfbf7ec, roughness: 0.75 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x262833, roughness: 0.5, metalness: 0.55 }),
  };

  // ---------- Helper: Build Multi-Part Detailed Props ----------
  function makeRiceSack(scale = 1) {
    const g = new THREE.Group();
    const body = inked(new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), mats.burlap), 28);
    body.scale.set(0.95, 1.32, 0.78);
    body.position.y = 0.44;
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.14, 12), mats.burlap);
    neck.position.y = 0.88;
    g.add(neck);
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 16), mats.woodDark);
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 0.84;
    g.add(rope);
    const topFlare = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 10), mats.burlap);
    topFlare.rotation.x = Math.PI;
    topFlare.position.y = 0.96;
    g.add(topFlare);
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.22),
      new THREE.MeshStandardMaterial({ map: makeSignTexture(['BIGAS', '*1844'], '#ebd3a3', '#6b4222', '#261810', '#9b241f', 256, 160), roughness: 0.9 })
    );
    label.position.set(0, 0.48, 0.29);
    g.add(label);
    g.scale.setScalar(scale);
    return g;
  }

  function makePalmTree(h = 4.6) {
    const g = new THREE.Group();
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const seg = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.14 - i * 0.012, 0.17 - i * 0.012, h / segs + 0.06, 8), mats.woodWarm), 26);
      seg.position.set(Math.sin(i * 0.25) * 0.18, (i + 0.5) * (h / segs), 0);
      seg.rotation.z = -0.05 * i;
      seg.castShadow = true;
      g.add(seg);
    }
    const crown = new THREE.Group();
    crown.position.set(Math.sin((segs - 1) * 0.25) * 0.22, h, 0);
    for (let f = 0; f < 7; f++) {
      const ang = (f / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.34), f % 2 ? mats.foliage : mats.foliageHi);
      frond.position.set(Math.cos(ang) * 0.72, -0.06, Math.sin(ang) * 0.72);
      frond.rotation.y = -ang;
      frond.rotation.z = -0.28;
      frond.castShadow = true;
      crown.add(frond);
    }
    g.add(crown);
    g.userData.crown = crown;
    return g;
  }

  function makeBush(scale = 1) {
    const g = new THREE.Group();
    const offsets = [[0, 0.36, 0, 0.45], [-0.34, 0.28, 0.12, 0.34], [0.34, 0.26, -0.08, 0.36], [0.05, 0.58, 0.05, 0.32]];
    offsets.forEach(([x, y, z, r], i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), i % 2 ? mats.foliage : mats.foliageHi);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    });
    g.scale.setScalar(scale);
    return g;
  }

  function makeRecessedWindow(w = 1.4, h = 1.5, glow = true) {
    const g = new THREE.Group();
    const frame = inked(new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.16), mats.woodDark));
    g.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), glow ? mats.capizGlow : mats.plaster);
    pane.position.z = 0.085;
    g.add(pane);
    // capiz mullions
    for (let i = -1; i <= 1; i++) {
      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.045, h, 0.06), mats.woodDark);
      barV.position.set(i * (w * 0.26), 0, 0.095);
      g.add(barV);
      const barH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.06), mats.woodDark);
      barH.position.set(0, i * (h * 0.26), 0.095);
      g.add(barH);
    }
    const sill = inked(new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, 0.12, 0.28), mats.woodDark));
    sill.position.set(0, -h / 2 - 0.08, 0.08);
    g.add(sill);
    return g;
  }

  function makeLantern() {
    const g = new THREE.Group();
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 6), mats.iron);
    chain.position.y = 0.22;
    g.add(chain);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 6), mats.iron);
    cap.position.y = 0.02;
    g.add(cap);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.24, 6), mats.capizGlow);
    glass.position.y = -0.14;
    g.add(glass);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.06, 6), mats.iron);
    base.position.y = -0.28;
    g.add(base);
    return g;
  }

  // ---------- Volumetric Fresnel Sunbeam Shaft ----------
  function makeLightShaft(radiusTop = 0.6, radiusBot = 1.8, len = 6.5, color = 0xffe4a8) {
    const geo = new THREE.CylinderGeometry(radiusTop, radiusBot, len, 18, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 3;
    return m;
  }

  // =========================================================================
  // ROUNDED-PILL TEXTURED 2D CHARACTER RIG (Flagship Default User Style)
  // =========================================================================
  // Pillow normal map so lit MeshStandardMaterial cutout gets real 3D sun/rim lighting!
  function makePillowNormalMap() {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d');
    const img = c.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const nx = (x / 127) * 2 - 1;
        const ny = (y / 127) * 2 - 1;
        const nz = Math.sqrt(Math.max(0.15, 1 - 0.35 * (nx * nx + ny * ny)));
        const idx = (y * 128 + x) * 4;
        img.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.round((-ny * 0.5 + 0.5) * 255);
        img.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
        img.data[idx + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(cv);
  }
  const pillowNormalTex = makePillowNormalMap();

  function createRoundedPillActor(cfg) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 640;
    const c = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;

    const ratio = CHAR_RATIOS[cfg.size || 'adult'] || 1.0;
    const planeW = 1.55 * ratio;
    const planeH = 1.94 * ratio;

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: pillowNormalTex,
      normalScale: new THREE.Vector2(0.32, 0.32),
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(planeW, planeH), mat);
    mesh.position.y = planeH * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = false;

    const grp = new THREE.Group();
    grp.add(mesh);

    // Subtle ground contact shadow disc directly beneath feet
    const footShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.36 * ratio, 18),
      new THREE.MeshBasicMaterial({ color: 0x14121b, transparent: true, opacity: 0.24, depthWrite: false })
    );
    footShadow.rotation.x = -Math.PI / 2;
    footShadow.position.y = 0.025;
    grp.add(footShadow);

    function drawPose(p = {}) {
      const {
        expr = 'neutral', // neutral, smirk, grin, shocked, angry, sleepy, confused, worried
        stride = 0,
        armL = -0.3,
        armR = 0.3,
        lean = 0,
        breath = 0,
        blink = false,
        facing = 1, // 1 right, -1 left
        hatOn = cfg.hasHat || false,
        holding = null, // 'ledger', 'spoon', 'quill', 'sack'
        sleeping = false,
        sweat = false,
        talk = 0,
        squash = 0,
      } = p;

      c.clearRect(0, 0, 512, 640);
      c.save();
      c.translate(256, 595);
      // [PASS 2 UPGRADE — Squash & Stretch + Expressive Silhouette]
      const sx = 1 - squash * 0.09;
      const sy = 1 + squash * 0.09;
      c.scale(facing * sx, sy);
      c.rotate(lean * 0.35);

      const INK = '#14121b';
      c.lineCap = 'round';
      c.lineJoin = 'round';

      // --- Legs (curved thick stick limbs + rounded shoes) ---
      const hipY = -170;
      const footLX = -34 + stride * 42;
      const footRX = 34 - stride * 42;
      const liftL = Math.max(0, stride) * 26;
      const liftR = Math.max(0, -stride) * 26;

      c.strokeStyle = INK;
      c.lineWidth = 17;
      // Left leg
      c.beginPath();
      c.moveTo(-26, hipY);
      c.quadraticCurveTo(-36 + stride * 18, hipY + 78, footLX, -14 - liftL);
      c.stroke();
      // Right leg
      c.beginPath();
      c.moveTo(26, hipY);
      c.quadraticCurveTo(36 - stride * 18, hipY + 78, footRX, -14 - liftR);
      c.stroke();

      // Shoes
      c.fillStyle = cfg.shoeColor || '#38251a';
      [ [footLX + 6, -12 - liftL], [footRX + 6, -12 - liftR] ].forEach(([fx, fy]) => {
        c.beginPath();
        c.ellipse(fx, fy, 20, 10, 0, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 6;
        c.stroke();
      });

      // --- Back Arm ---
      const shY = -335 + breath * 5;
      const handLX = -70 - Math.sin(armL) * 78;
      const handLY = shY + 55 - Math.cos(armL) * 65;
      c.strokeStyle = INK;
      c.lineWidth = 15;
      c.beginPath();
      c.moveTo(-58, shY);
      c.quadraticCurveTo(-82, shY + 46, handLX, handLY);
      c.stroke();
      // Ball hand L
      c.fillStyle = '#fbf8f2';
      c.beginPath(); c.arc(handLX, handLY, 14, 0, Math.PI * 2); c.fill();
      c.lineWidth = 6; c.stroke();

      // --- Rounded Pill Torso (Quilted / Textured Shaded Fabric + Stitched Belt) ---
      const torsoTop = -365 + breath * 6;
      const torsoH = 212;
      const torsoW = cfg.torsoW || 132;
      const grad = c.createLinearGradient(-torsoW * 0.55, torsoTop, torsoW * 0.55, torsoTop + torsoH);
      grad.addColorStop(0, cfg.shirtLight || '#5d83b8');
      grad.addColorStop(0.55, cfg.shirtColor || '#395a8a');
      grad.addColorStop(1, cfg.shirtDark || '#23395b');

      c.save();
      c.beginPath();
      c.roundRect(-torsoW / 2, torsoTop, torsoW, torsoH, 58);
      c.fillStyle = grad;
      c.fill();
      c.clip();

      // Quilted diamond / woven fabric texture inside pill torso
      c.strokeStyle = 'rgba(255,255,255,0.14)';
      c.lineWidth = 2.5;
      for (let q = -180; q < 260; q += 22) {
        c.beginPath(); c.moveTo(q, torsoTop); c.lineTo(q + 150, torsoTop + torsoH); c.stroke();
        c.beginPath(); c.moveTo(q + 150, torsoTop); c.lineTo(q, torsoTop + torsoH); c.stroke();
      }
      // Subtle rim highlight on left edge
      c.strokeStyle = 'rgba(255,248,230,0.28)';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(-torsoW / 2 + 12, torsoTop + 34);
      c.lineTo(-torsoW / 2 + 12, torsoTop + torsoH - 36);
      c.stroke();

      // Apron or Sash overlay if configured
      if (cfg.apronColor) {
        c.fillStyle = cfg.apronColor;
        c.fillRect(-torsoW * 0.38, torsoTop + 98, torsoW * 0.76, torsoH - 96);
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.strokeRect(-torsoW * 0.38, torsoTop + 98, torsoW * 0.76, torsoH - 96);
      }
      if (cfg.sashColor) {
        c.strokeStyle = cfg.sashColor;
        c.lineWidth = 22;
        c.beginPath();
        c.moveTo(-torsoW * 0.45, torsoTop + 18);
        c.lineTo(torsoW * 0.45, torsoTop + 135);
        c.stroke();
        // Gold buttons
        c.fillStyle = '#e7bd56';
        for (let b = 0; b < 3; b++) {
          c.beginPath(); c.arc(0, torsoTop + 42 + b * 32, 6, 0, Math.PI * 2); c.fill();
        }
      }

      // Stitched leather belt
      const beltY = torsoTop + 122;
      c.fillStyle = cfg.beltColor || '#4f2f1c';
      c.fillRect(-torsoW / 2 - 4, beltY, torsoW + 8, 24);
      c.strokeStyle = '#d9b578';
      c.lineWidth = 2.5;
      c.setLineDash([7, 6]);
      c.beginPath(); c.moveTo(-torsoW / 2 + 6, beltY + 12); c.lineTo(torsoW / 2 - 6, beltY + 12); c.stroke();
      c.setLineDash([]);
      // Collar / neckline accent for 1844 period craft
      c.fillStyle = 'rgba(255,248,232,0.85)';
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-26, torsoTop + 2);
      c.lineTo(0, torsoTop + 30);
      c.lineTo(26, torsoTop + 2);
      c.closePath();
      c.fill(); c.stroke();

      // Buckle
      c.fillStyle = '#e4b74f';
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.beginPath(); c.roundRect(-14, beltY - 2, 28, 28, 5); c.fill(); c.stroke();

      c.restore();

      // Thick comic ink outline around pill torso
      c.strokeStyle = INK;
      c.lineWidth = 9;
      c.beginPath();
      c.roundRect(-torsoW / 2, torsoTop, torsoW, torsoH, 58);
      c.stroke();

      // Gold epaulets for Governor-General
      if (cfg.epaulets) {
        c.fillStyle = '#e5b84b';
        c.strokeStyle = INK;
        c.lineWidth = 6;
        [-1, 1].forEach((side) => {
          c.beginPath();
          c.ellipse(side * (torsoW * 0.46), torsoTop + 26, 24, 13, side * 0.25, 0, Math.PI * 2);
          c.fill(); c.stroke();
        });
      }

      // --- Soft-Shaded White Head (Asymmetric Expressive Face) ---
      const headY = -448 + breath * 7;
      const headR = 80;
      const hGrad = c.createRadialGradient(-24, headY - 24, 10, 0, headY, headR + 10);
      hGrad.addColorStop(0, '#ffffff');
      hGrad.addColorStop(0.72, '#f5efe6');
      hGrad.addColorStop(1, '#dfd5c6');
      c.fillStyle = hGrad;
      c.strokeStyle = INK;
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(0, headY, headR * 0.96, headR, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Subtle warm cheek blush
      c.fillStyle = 'rgba(235, 128, 128, 0.26)';
      c.beginPath(); c.ellipse(-36, headY + 18, 14, 8, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse(42, headY + 18, 14, 8, 0, 0, Math.PI * 2); c.fill();

      // --- Hair (Messy dark tufts / Hair bun / Governor parted hair) ---
      c.fillStyle = cfg.hairColor || '#1b1622';
      c.strokeStyle = INK;
      c.lineWidth = 6;
      if (cfg.hairStyle === 'bun') {
        c.beginPath(); c.arc(-58, headY - 52, 28, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath();
        c.arc(0, headY - 12, headR * 0.94, Math.PI * 1.08, Math.PI * 1.94);
        c.quadraticCurveTo(18, headY - 52, -74, headY - 22);
        c.fill(); c.stroke();
      } else {
        // Messy expressive hair tufts
        c.beginPath();
        c.moveTo(-66, headY - 40);
        c.quadraticCurveTo(-50, headY - 102, -14, headY - 82);
        c.quadraticCurveTo(10, headY - 114, 38, headY - 82);
        c.quadraticCurveTo(72, headY - 94, 68, headY - 42);
        c.quadraticCurveTo(22, headY - 62, -66, headY - 40);
        c.fill(); c.stroke();
      }

      // --- Expressive Asymmetric Eyes, Brows & Mouth ---
      const eyeY = headY - 2;
      if (sleeping || blink || expr === 'sleepy') {
        c.strokeStyle = INK;
        c.lineWidth = 7;
        c.beginPath(); c.arc(-20, eyeY + 4, 13, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
        c.beginPath(); c.arc(32, eyeY + 4, 13, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      } else {
        const eyeScaleL = expr === 'shocked' ? 1.38 : expr === 'smirk' ? 0.95 : 1.05;
        const eyeScaleR = expr === 'shocked' ? 1.48 : expr === 'smirk' ? 1.15 : 1.0;
        // White sclera + dark pupil + specular dot
        [[-18, eyeScaleL], [32, eyeScaleR]].forEach(([ex, sc]) => {
          c.fillStyle = '#ffffff';
          c.strokeStyle = INK;
          c.lineWidth = 5;
          c.beginPath(); c.ellipse(ex, eyeY, 13 * sc, 16 * sc, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          c.fillStyle = INK;
          c.beginPath(); c.arc(ex + 3, eyeY + 1, 6.5 * (expr === 'shocked' ? 0.65 : 1), 0, Math.PI * 2); c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(ex + 5, eyeY - 3, 2.5, 0, Math.PI * 2); c.fill();
        });
      }

      // Asymmetric Eyebrows
      c.strokeStyle = INK;
      c.lineWidth = 7;
      if (expr === 'angry') {
        c.beginPath(); c.moveTo(-36, eyeY - 26); c.lineTo(-4, eyeY - 14); c.stroke();
        c.beginPath(); c.moveTo(48, eyeY - 28); c.lineTo(16, eyeY - 14); c.stroke();
      } else if (expr === 'smirk' || expr === 'confused') {
        c.beginPath(); c.moveTo(-34, eyeY - 20); c.lineTo(-4, eyeY - 22); c.stroke();
        c.beginPath(); c.moveTo(16, eyeY - 30); c.quadraticCurveTo(32, eyeY - 38, 48, eyeY - 24); c.stroke();
      } else if (expr === 'shocked' || expr === 'worried') {
        c.beginPath(); c.moveTo(-34, eyeY - 30); c.quadraticCurveTo(-18, eyeY - 40, -2, eyeY - 28); c.stroke();
        c.beginPath(); c.moveTo(16, eyeY - 28); c.quadraticCurveTo(32, eyeY - 42, 48, eyeY - 30); c.stroke();
      } else {
        c.beginPath(); c.moveTo(-32, eyeY - 24); c.lineTo(-6, eyeY - 25); c.stroke();
        c.beginPath(); c.moveTo(18, eyeY - 25); c.lineTo(44, eyeY - 24); c.stroke();
      }

      // Handlebar mustache for Governor-General
      if (cfg.mustache) {
        c.fillStyle = '#2a2220';
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(6, headY + 18);
        c.quadraticCurveTo(-22, headY + 12, -34, headY + 26);
        c.quadraticCurveTo(-12, headY + 32, 6, headY + 24);
        c.quadraticCurveTo(28, headY + 32, 48, headY + 24);
        c.quadraticCurveTo(36, headY + 12, 6, headY + 18);
        c.fill(); c.stroke();
      }

      // Expressive Mouth with Pink Tongue Accent
      const mY = headY + 34;
      c.strokeStyle = INK;
      c.lineWidth = 6.5;
      if (expr === 'grin' || expr === 'shocked' || expr === 'angry' || talk > 0.25) {
        const mw = expr === 'shocked' ? 20 : 26;
        const mh = (expr === 'shocked' ? 24 : 15) + talk * 8;
        c.fillStyle = '#4a1820';
        c.beginPath();
        c.ellipse(8, mY + 2, mw, mh, 0, 0, Math.PI * 2);
        c.fill(); c.stroke();
        // Pink tongue accent
        c.fillStyle = '#ef7d92';
        c.beginPath();
        c.ellipse(8, mY + mh * 0.42, mw * 0.58, mh * 0.44, 0, 0, Math.PI * 2);
        c.fill();
      } else if (expr === 'smirk') {
        c.beginPath();
        c.moveTo(-10, mY + 4);
        c.quadraticCurveTo(14, mY + 12, 34, mY - 6);
        c.stroke();
      } else if (expr === 'worried' || expr === 'confused') {
        c.beginPath();
        c.moveTo(-10, mY + 8);
        c.quadraticCurveTo(8, mY - 4, 24, mY + 8);
        c.stroke();
      } else if (sleeping) {
        c.fillStyle = '#4a1820';
        c.beginPath(); c.ellipse(8, mY + 2, 10, 7, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      } else {
        c.beginPath();
        c.moveTo(-8, mY);
        c.quadraticCurveTo(8, mY + 10, 24, mY);
        c.stroke();
      }

      // Sweat drop VFX on face when worried/shocked
      if (sweat) {
        c.fillStyle = '#6fd3ff';
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-54, headY - 28);
        c.quadraticCurveTo(-66, headY - 4, -54, headY + 2);
        c.quadraticCurveTo(-42, headY - 4, -54, headY - 28);
        c.fill(); c.stroke();
      }

      // --- Removable Hat (Salakot for Pedro; Plumed Bicorne for Governor-General) ---
      if (hatOn && !sleeping) {
        if (cfg.hatType === 'salakot') {
          c.fillStyle = '#d7ad63';
          c.strokeStyle = INK;
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(-98, headY - 46);
          c.quadraticCurveTo(0, headY - 122, 98, headY - 46);
          c.quadraticCurveTo(0, headY - 30, -98, headY - 46);
          c.fill(); c.stroke();
          // Decorative brass tip
          c.fillStyle = '#e5b84b';
          c.beginPath(); c.arc(0, headY - 88, 10, 0, Math.PI * 2); c.fill(); c.stroke();
        } else if (cfg.hatType === 'bicorne') {
          c.fillStyle = '#1f2336';
          c.strokeStyle = INK;
          c.lineWidth = 7;
          c.beginPath();
          c.moveTo(-104, headY - 52);
          c.quadraticCurveTo(0, headY - 135, 104, headY - 52);
          c.quadraticCurveTo(0, headY - 38, -104, headY - 52);
          c.fill(); c.stroke();
          c.fillStyle = '#e5b84b';
          c.fillRect(-16, headY - 88, 32, 16);
          c.strokeRect(-16, headY - 88, 32, 16);
          // Red plume
          c.fillStyle = '#d63333';
          c.beginPath(); c.ellipse(14, headY - 106, 26, 12, -0.3, 0, Math.PI * 2); c.fill(); c.stroke();
        }
      }

      // --- Front Arm + Held Prop ---
      const handRX = 64 + Math.sin(armR) * 86;
      const handRY = shY + 52 - Math.cos(armR) * 72;
      c.strokeStyle = INK;
      c.lineWidth = 15;
      c.beginPath();
      c.moveTo(56, shY);
      c.quadraticCurveTo(84, shY + 42, handRX, handRY);
      c.stroke();

      // Held props in front hand
      if (holding === 'ledger') {
        c.save();
        c.translate(handRX + 14, handRY - 12);
        c.rotate(-0.18);
        c.fillStyle = '#6c3820';
        c.strokeStyle = INK;
        c.lineWidth = 6;
        c.beginPath(); c.roundRect(-24, -34, 52, 68, 6); c.fill(); c.stroke();
        c.fillStyle = '#f6e7c5';
        c.fillRect(-14, -22, 34, 42);
        c.fillStyle = '#b82924';
        c.font = 'bold 14px sans-serif';
        c.fillText('UTANG', -10, 4);
        c.restore();
      } else if (holding === 'quill') {
        c.save();
        c.translate(handRX + 12, handRY - 8);
        c.rotate(-0.4);
        c.fillStyle = '#d93632';
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.beginPath(); c.ellipse(22, -32, 14, 42, 0.35, 0, Math.PI * 2); c.fill(); c.stroke();
        c.restore();
      } else if (holding === 'spoon') {
        c.save();
        c.translate(handRX + 8, handRY - 6);
        c.rotate(-0.35);
        c.strokeStyle = '#7c4d28';
        c.lineWidth = 8;
        c.beginPath(); c.moveTo(-10, 10); c.lineTo(28, -26); c.stroke();
        c.fillStyle = '#fbf7ec';
        c.beginPath(); c.arc(30, -28, 12, 0, Math.PI * 2); c.fill();
        c.restore();
      }

      // Ball hand R
      c.fillStyle = '#fbf8f2';
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath(); c.arc(handRX, handRY, 14, 0, Math.PI * 2); c.fill(); c.stroke();

      c.restore();
      tex.needsUpdate = true;
    }

    drawPose({});
    return { grp, mesh, footShadow, drawPose, planeH };
  }

  // =========================================================================
  // ZONE A (x = 0): TINDAHAN NI ALING ROSA (1844 MANILA)
  // =========================================================================
  const zoneA = new THREE.Group();
  scene.add(zoneA);

  // Ground + Cobblestone Street + Grass Verges + Floor Scuffs
  const groundA = new THREE.Mesh(new THREE.PlaneGeometry(34, 28), mats.cobble);
  groundA.rotation.x = -Math.PI / 2;
  groundA.receiveShadow = true;
  zoneA.add(groundA);
  zoneA.add(makeScuffOverlay(10, 8, 101));

  // Grass verges flanking the tindahan
  [-7.5, 7.5].forEach((gx) => {
    const verge = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.14, 14), mats.grass);
    verge.position.set(gx, 0.07, -1);
    verge.receiveShadow = true;
    zoneA.add(verge);
  });

  // Bahay-na-Bato Storefront Architecture (Multi-part: stone plinth, plaster wall, timber columns, terracotta awning)
  const storeBack = inked(new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.4, 0.4), mats.plaster));
  storeBack.position.set(0, 2.2, -3.2);
  storeBack.castShadow = storeBack.receiveShadow = true;
  zoneA.add(storeBack);

  const stonePlinth = inked(new THREE.Mesh(new THREE.BoxGeometry(7.7, 1.15, 0.48), mats.stone));
  stonePlinth.position.set(0, 0.575, -3.18);
  stonePlinth.receiveShadow = true;
  zoneA.add(stonePlinth);

  // Side walls of tindahan alcove
  [-3.7, 3.7].forEach((sx) => {
    const sw = inked(new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 2.8), mats.plaster));
    sw.position.set(sx, 2.1, -1.9);
    sw.castShadow = sw.receiveShadow = true;
    zoneA.add(sw);
    const col = inked(new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.55, 0.24), mats.woodDark));
    col.position.set(sx * 0.94, 1.77, -0.45);
    col.castShadow = true;
    zoneA.add(col);
  });

  // Terracotta Tiled Overhang Awning + Exposed Rafters
  const awning = inked(new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.24, 3.3), mats.roof));
  awning.position.set(0, 3.72, -1.65);
  awning.rotation.x = 0.24;
  awning.castShadow = true;
  zoneA.add(awning);
  for (let rx = -3.4; rx <= 3.4; rx += 0.85) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 3.2), mats.woodDark);
    rafter.position.set(rx, 3.55, -1.65);
    rafter.rotation.x = 0.24;
    zoneA.add(rafter);
  }

  // Overhead Storefront Sign ("TINDAHAN NI ALING ROSA") — centered strictly inside safe inner 65% band!
  const storeSign = inked(new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.62, 0.12),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture(['TINDAHAN NI', '*ALING ROSA'], '#f5e2b5', '#4b2d1b', '#1b1622', '#a8221e', 512, 160),
      roughness: 0.75,
    })
  ));
  storeSign.position.set(0, 2.86, -0.38);
  storeSign.castShadow = true;
  zoneA.add(storeSign);

  // Recessed Capiz Window on back-left wall
  const storeWin = makeRecessedWindow(1.35, 1.25, true);
  storeWin.position.set(-2.25, 2.15, -2.95);
  zoneA.add(storeWin);

  // Stocked Back Shelves + Jars + Bottles (No Plain Boxes!)
  for (let sy = 1.45; sy <= 2.45; sy += 0.52) {
    const shelf = inked(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.36), mats.woodWarm));
    shelf.position.set(1.45, sy, -2.85);
    zoneA.add(shelf);
    for (let j = 0; j < 5; j++) {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.11, 0.28 + (j % 2) * 0.06, 10),
        j % 2 === 0 ? mats.clay : mats.capizGlow
      );
      jar.position.set(0.45 + j * 0.48, sy + 0.18, -2.84);
      zoneA.add(jar);
    }
  }

  // Wall Calendar ("DISYEMBRE 1844") on center-back wall (high & clear of characters)
  const storeCalTex = makeSignTexture(['DISYEMBRE 1844', 'LUN 30 | *31*', 'BAYARAN!'], '#fff8e8', '#3c2416', '#1b1622', '#c82323', 384, 384);
  const storeCalendar = inked(new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.05, 0.06),
    new THREE.MeshStandardMaterial({ map: storeCalTex, roughness: 0.78 })
  ));
  storeCalendar.position.set(-0.25, 2.25, -2.96);
  zoneA.add(storeCalendar);

  // Wooden Store Counter (z = -0.75, depth 0.85 -> front -0.32, back -1.18)
  const counterBase = inked(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.92, 0.78), mats.woodWarm));
  counterBase.position.set(0, 0.46, -0.75);
  counterBase.castShadow = counterBase.receiveShadow = true;
  zoneA.add(counterBase);
  const counterTop = inked(new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.10, 0.90), mats.woodDark));
  counterTop.position.set(0, 0.96, -0.75);
  counterTop.castShadow = counterTop.receiveShadow = true;
  zoneA.add(counterTop);

  // Counter Props: Brass Weighing Scale, Jar of Coins, Wooden Ledger Book
  const scaleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 10), mats.gold);
  scaleBase.position.set(-1.55, 1.05, -0.72);
  zoneA.add(scaleBase);
  const scaleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 8), mats.gold);
  scaleStem.position.set(-1.55, 1.24, -0.72);
  zoneA.add(scaleStem);
  const scaleBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.03), mats.gold);
  scaleBar.position.set(-1.55, 1.40, -0.72);
  zoneA.add(scaleBar);

  const counterLedger = inked(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.30), mats.crimson));
  counterLedger.position.set(1.15, 1.045, -0.68);
  counterLedger.rotation.y = -0.22;
  zoneA.add(counterLedger);

  // Hanging Oil Lanterns under Awning
  const lanternA1 = makeLantern(); lanternA1.position.set(-2.3, 3.22, -0.55); zoneA.add(lanternA1);
  const lanternA2 = makeLantern(); lanternA2.position.set(2.3, 3.22, -0.55); zoneA.add(lanternA2);

  // Stacked Display Rice Sacks beside store + Hero Interactive Rice Sack
  const displaySack1 = makeRiceSack(0.95); displaySack1.position.set(-2.75, 0, 0.15); zoneA.add(displaySack1);
  const displaySack2 = makeRiceSack(0.88); displaySack2.position.set(-3.35, 0, -0.25); zoneA.add(displaySack2);
  const displaySack3 = makeRiceSack(0.92); displaySack3.position.set(2.85, 0, -0.15); zoneA.add(displaySack3);
  const heroRiceSack = makeRiceSack(1.02);
  heroRiceSack.position.set(-0.9, 1.01, -0.72);
  zoneA.add(heroRiceSack);

  // Foreground Parallax Crates & Tropical Palms / Bushes (>= 12 props/zone)
  const fgCrate = inked(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.85), mats.woodWarm));
  fgCrate.position.set(-2.65, 0.39, 3.35);
  fgCrate.rotation.y = 0.28;
  fgCrate.castShadow = true;
  zoneA.add(fgCrate);

  const palmA1 = makePalmTree(4.9); palmA1.position.set(-5.8, 0, -2.4); zoneA.add(palmA1);
  const palmA2 = makePalmTree(5.2); palmA2.position.set(5.9, 0, -3.1); zoneA.add(palmA2);
  const bushA1 = makeBush(1.2); bushA1.position.set(-4.8, 0, 0.4); zoneA.add(bushA1);
  const bushA2 = makeBush(1.1); bushA2.position.set(4.7, 0, 0.6); zoneA.add(bushA2);

  // Far-Horizon Colonial Manila Skyline & Church Belltower
  const skylineA = new THREE.Group();
  skylineA.position.set(0, 0, -16);
  const belltower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 8.5, 2.6), mats.stone);
  belltower.position.set(-5.5, 4.25, -4);
  skylineA.add(belltower);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.roof);
  dome.position.set(-5.5, 8.5, -4);
  skylineA.add(dome);
  for (let i = -3; i <= 3; i++) {
    const bh = 3.2 + (Math.abs(i * 37) % 3) * 1.1;
    const house = new THREE.Mesh(new THREE.BoxGeometry(3.4, bh, 2.2), i % 2 ? mats.plaster : mats.stone);
    house.position.set(i * 4.2, bh * 0.5, -2 - (Math.abs(i) % 2) * 2);
    skylineA.add(house);
  }
  zoneA.add(skylineA);

  // [PASS 1 UPGRADE — Zone A Architecture & Richness]
  // Wooden kalesa wheel leaning against side wall
  const wheelG = new THREE.Group();
  const rim = inked(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 18), mats.woodDark), 25);
  wheelG.add(rim);
  for (let sp = 0; sp < 8; sp++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.2, 6), mats.woodWarm);
    spoke.rotation.z = (sp / 8) * Math.PI;
    wheelG.add(spoke);
  }
  wheelG.position.set(3.88, 0.62, -0.95);
  wheelG.rotation.y = Math.PI / 2 - 0.18;
  wheelG.rotation.x = 0.14;
  zoneA.add(wheelG);

  // Woven bilao basket with tropical mangoes on counter
  const bilao = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.06, 14), mats.sawali));
  bilao.position.set(1.95, 1.04, -0.72);
  zoneA.add(bilao);
  const mangoMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.55 });
  for (let m = 0; m < 5; m++) {
    const a = (m / 5) * Math.PI * 2;
    const mango = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mangoMat);
    mango.scale.set(1.25, 0.85, 0.9);
    mango.position.set(1.95 + Math.cos(a) * 0.13, 1.11, -0.72 + Math.sin(a) * 0.13);
    zoneA.add(mango);
  }
  // Colonial street lamp on curb
  const curbLampPost = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.9, 8), mats.iron));
  curbLampPost.position.set(-4.35, 1.95, 1.55);
  zoneA.add(curbLampPost);
  const curbLantern = makeLantern();
  curbLantern.position.set(-4.35, 3.82, 1.55);
  zoneA.add(curbLantern);

  // =========================================================================
  // ZONE B (x = 40): BAHAY NI PEDRO (BEDROOM + KITCHEN + DOORWAY)
  // =========================================================================
  const zoneB = new THREE.Group();
  zoneB.position.set(40, 0, 0);
  scene.add(zoneB);

  const floorB = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), mats.woodFloor);
  floorB.rotation.x = -Math.PI / 2;
  floorB.receiveShadow = true;
  zoneB.add(floorB);
  zoneB.add(makeScuffOverlay(11, 7, 202));

  // Back wall (wainscoting + sawali bamboo) + Left wall + Right wall with Door Opening
  const wallBBack = inked(new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.4, 0.3), mats.sawali));
  wallBBack.position.set(0, 2.2, -2.6);
  wallBBack.receiveShadow = true;
  zoneB.add(wallBBack);
  const wainscotB = inked(new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.15, 0.34), mats.woodDark));
  wainscotB.position.set(0, 0.575, -2.58);
  zoneB.add(wainscotB);
  const wallBLeft = inked(new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 7.6), mats.sawali));
  wallBLeft.position.set(-5.7, 2.2, 1.1);
  zoneB.add(wallBLeft);

  // Capiz Bedroom Window
  const winB = makeRecessedWindow(1.5, 1.35, true);
  winB.position.set(-2.0, 2.35, -2.42);
  zoneB.add(winB);

  // Volumetric Morning Sunbeam Shaft through Bedroom Window
  const dawnShaft = makeLightShaft(0.55, 1.9, 5.8, 0xffe4a0);
  dawnShaft.position.set(-1.3, 1.75, -0.7);
  dawnShaft.rotation.z = -0.45;
  dawnShaft.rotation.x = 0.28;
  zoneB.add(dawnShaft);

  // --- BEDROOM AREA (left: x = -2.2, z = -1.1) ---
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.2, 0, -1.1);
  const bedFrame = inked(new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.32, 1.48), mats.woodDark));
  bedFrame.position.y = 0.28;
  bedFrame.castShadow = bedFrame.receiveShadow = true;
  bedGroup.add(bedFrame);
  // Headboard & footboard
  const headBoard = inked(new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 1.54), mats.woodDark));
  headBoard.position.set(-1.28, 0.625, 0);
  bedGroup.add(headBoard);
  const footBoard = inked(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 1.54), mats.woodDark));
  footBoard.position.set(1.28, 0.39, 0);
  bedGroup.add(footBoard);
  // Rounded soft mattress (top at y = 0.64)
  const mattress = inked(new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.26, 1.32), mats.mattress), 25);
  mattress.position.y = 0.51;
  mattress.castShadow = mattress.receiveShadow = true;
  bedGroup.add(mattress);
  // Plump rounded pillow at head end (x = -0.88, y = 0.71)
  const pillow = inked(new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), mats.pillow), 35);
  pillow.scale.set(0.85, 0.44, 1.35);
  pillow.position.set(-0.88, 0.71, 0);
  pillow.castShadow = true;
  bedGroup.add(pillow);
  // Arched quilted blanket mesh (covers torso & legs while Pedro sleeps flat)
  const bedBlanket = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 1.48, 14, 1, false, 0, Math.PI), mats.blanket), 28);
  bedBlanket.rotation.z = Math.PI / 2;
  bedBlanket.rotation.y = Math.PI / 2;
  bedBlanket.scale.set(1.0, 1.0, 0.58);
  bedBlanket.position.set(0.28, 0.66, 0.04);
  bedBlanket.castShadow = true;
  bedGroup.add(bedBlanket);
  zoneB.add(bedGroup);

  // Nightstand + Clay Oil Lamp + Wall Peg with Pedro's Removed Salakot Hat!
  const nightstand = inked(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.62), mats.woodWarm));
  nightstand.position.set(-3.95, 0.36, -1.75);
  zoneB.add(nightstand);
  const oilLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.16, 10), mats.clay);
  oilLampBase.position.set(-3.95, 0.80, -1.75);
  zoneB.add(oilLampBase);
  const oilLampFlame = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), mats.capizGlow);
  oilLampFlame.position.set(-3.95, 0.94, -1.75);
  zoneB.add(oilLampFlame);

  // Pedro's Salakot Hat hung on wall peg (proves hat is REMOVED indoors while sleeping!)
  const wallSalakot = inked(new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.18, 14), mats.burlap), 28);
  wallSalakot.rotation.x = Math.PI / 2;
  wallSalakot.position.set(-3.95, 1.85, -2.36);
  zoneB.add(wallSalakot);

  // --- KITCHEN / DINING AREA (right: x = +2.2) ---
  // Clay Kalan Stove + Terracotta Palayok Pot + Animated 3D Steam Puffs
  const kalan = inked(new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.85, 0.85), mats.stone));
  kalan.position.set(3.15, 0.425, -1.75);
  zoneB.add(kalan);
  const palayok = inked(new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mats.clay), 30);
  palayok.scale.set(1.0, 0.85, 1.0);
  palayok.position.set(3.15, 1.08, -1.75);
  zoneB.add(palayok);
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 + (i % 3) * 0.04, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false })
    );
    puff.position.set(3.15, 1.45 + i * 0.25, -1.75);
    zoneB.add(puff);
    steamPuffs.push(puff);
  }

  // Dining Table (x = 2.0, z = 0.2) + Rice Bowl + Stool + Leaning Rice Sack
  const diningTable = inked(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.10, 1.05), mats.woodWarm));
  diningTable.position.set(2.0, 0.82, 0.2);
  diningTable.castShadow = diningTable.receiveShadow = true;
  zoneB.add(diningTable);
  [[-0.65, -0.4], [0.65, -0.4], [-0.65, 0.4], [0.65, 0.4]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.80, 0.10), mats.woodDark);
    leg.position.set(2.0 + lx, 0.40, 0.2 + lz);
    zoneB.add(leg);
  });
  const riceBowl = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.12, 0.14, 12), mats.clay));
  riceBowl.position.set(1.85, 0.94, 0.22);
  zoneB.add(riceBowl);
  const riceMound = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.riceWhite);
  riceMound.position.set(1.85, 0.99, 0.22);
  zoneB.add(riceMound);
  const kitchenSack = makeRiceSack(0.95);
  kitchenSack.position.set(1.1, 0, -1.85);
  zoneB.add(kitchenSack);

  // Hinged Front Door (x = 4.65, z = 0.25) that physically swings open for Aling Rosa!
  const doorFrame = inked(new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 1.55), mats.woodDark));
  doorFrame.position.set(4.75, 1.375, 0.25);
  zoneB.add(doorFrame);
  const doorPivot = new THREE.Group();
  doorPivot.position.set(4.62, 0, -0.42);
  const doorLeaf = inked(new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.52, 1.28), mats.woodWarm));
  doorLeaf.position.set(0, 1.26, 0.64);
  doorLeaf.castShadow = true;
  doorPivot.add(doorLeaf);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.gold);
  doorKnob.position.set(-0.09, 1.15, 1.12);
  doorPivot.add(doorKnob);
  zoneB.add(doorPivot);

  // [PASS 1 UPGRADE — Zone B Interior Craft & Porch Depth]
  const banig = inked(new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.025, 1.45), mats.sawali));
  banig.position.set(-2.1, 0.02, 0.55);
  banig.receiveShadow = true;
  zoneB.add(banig);
  // Exposed timber ceiling rafters
  for (let rx = -4.5; rx <= 4.5; rx += 1.5) {
    const beam = inked(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 6.2), mats.woodDark));
    beam.position.set(rx, 4.15, 0.1);
    zoneB.add(beam);
  }
  // Kitchen spice shelf & jars above kalan
  const kShelf = inked(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.34), mats.woodWarm));
  kShelf.position.set(2.9, 2.25, -2.35);
  zoneB.add(kShelf);
  for (let kj = 0; kj < 4; kj++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.26, 8), kj % 2 ? mats.clay : mats.capizGlow);
    jar.position.set(2.15 + kj * 0.48, 2.42, -2.34);
    zoneB.add(jar);
  }
  // Exterior porch floor outside front door so door-open reveals real depth
  const porch = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 6.0), mats.cobble);
  porch.rotation.x = -Math.PI / 2;
  porch.position.set(7.4, -0.01, 0.4);
  porch.receiveShadow = true;
  zoneB.add(porch);

  // [PASS 3 UPGRADE — Zone B Foreground Parallax Stool & Clay Jug]
  const fgStoolB = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.56, 10), mats.woodWarm));
  fgStoolB.position.set(0.35, 0.28, 2.55);
  zoneB.add(fgStoolB);
  const fgJugB = inked(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mats.clay));
  fgJugB.position.set(-4.1, 0.22, 2.35);
  zoneB.add(fgJugB);

  // =========================================================================
  // ZONE C (x = 80): PLAZA NG MAYNILA (1844 TOWN SQUARE — MISSING DAY!)
  // =========================================================================
  const zoneC = new THREE.Group();
  zoneC.position.set(80, 0, 0);
  scene.add(zoneC);

  const groundC = new THREE.Mesh(new THREE.PlaneGeometry(34, 28), mats.cobble);
  groundC.rotation.x = -Math.PI / 2;
  groundC.receiveShadow = true;
  zoneC.add(groundC);
  zoneC.add(makeScuffOverlay(12, 8, 303));

  // Giant Wooden Town Announcement Board (centered safely in 9:16)
  const boardPillarL = inked(new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), mats.woodDark));
  boardPillarL.position.set(-1.75, 1.8, -2.85);
  zoneC.add(boardPillarL);
  const boardPillarR = inked(new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), mats.woodDark));
  boardPillarR.position.set(1.75, 1.8, -2.85);
  zoneC.add(boardPillarR);
  const boardRoof = inked(new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.28, 0.9), mats.roof));
  boardRoof.position.set(0, 3.7, -2.85);
  zoneC.add(boardRoof);

  const plazaBoardTex = makeSignTexture(
    ['KALENDARYO NG BAYAN', 'LUNES DIS 30  ->  MIYERKULES ENE 1', '*BAGONG TAON 1845!*'],
    '#fbf0d4', '#4b2c1a', '#1b1622', '#c82323', 640, 280
  );
  const plazaBoard = inked(new THREE.Mesh(
    new THREE.BoxGeometry(3.45, 1.55, 0.14),
    new THREE.MeshStandardMaterial({ map: plazaBoardTex, roughness: 0.72 })
  ));
  plazaBoard.position.set(0, 2.75, -2.82);
  plazaBoard.castShadow = true;
  zoneC.add(plazaBoard);

  // Colonial Lamp Posts, Palms, Bushes & Festive Banderitas
  [-3.8, 3.8].forEach((lx) => {
    const post = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.8, 8), mats.iron));
    post.position.set(lx, 1.9, -1.6);
    zoneC.add(post);
    const lnt = makeLantern(); lnt.position.set(lx, 3.75, -1.6); zoneC.add(lnt);
  });
  const palmC1 = makePalmTree(5.0); palmC1.position.set(-5.6, 0, -4.0); zoneC.add(palmC1);
  const palmC2 = makePalmTree(4.7); palmC2.position.set(5.6, 0, -4.2); zoneC.add(palmC2);
  const bushC1 = makeBush(1.25); bushC1.position.set(-4.3, 0, -2.5); zoneC.add(bushC1);
  const bushC2 = makeBush(1.2); bushC2.position.set(4.4, 0, -2.4); zoneC.add(bushC2);

  // Swaying New Year Banderitas + Confetti Particles
  const banderitas = new THREE.Group();
  const flagColors = [0xd63333, 0xf2c94c, 0x2d7dd2, 0x3fa34d];
  for (let i = 0; i < 11; i++) {
    const u = i / 10;
    const fx = mix(-3.8, 3.8, u);
    const fy = 4.25 - Math.sin(u * Math.PI) * 0.35;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.34, 3),
      new THREE.MeshStandardMaterial({ color: flagColors[i % 4], roughness: 0.7 })
    );
    flag.rotation.x = Math.PI;
    flag.position.set(fx, fy, -1.55);
    banderitas.add(flag);
  }
  zoneC.add(banderitas);

  const confetti = [];
  for (let i = 0; i < 28; i++) {
    const cf = new THREE.Mesh(
      new THREE.PlaneGeometry(0.13, 0.08),
      new THREE.MeshBasicMaterial({ color: flagColors[i % 4], side: THREE.DoubleSide })
    );
    cf.userData = {
      x: (rng() - 0.5) * 6.5,
      y0: 1.5 + rng() * 3.8,
      z: (rng() - 0.5) * 4.0,
      spd: 0.6 + rng() * 0.9,
      ph: rng() * Math.PI * 2,
    };
    zoneC.add(cf);
    confetti.push(cf);
  }

  // Far Intramuros Church Facade behind Plaza
  const churchBack = inked(new THREE.Mesh(new THREE.BoxGeometry(9.5, 7.2, 2.2), mats.stone));
  churchBack.position.set(0, 3.6, -12.5);
  zoneC.add(churchBack);
  const churchPediment = inked(new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 4), mats.roof));
  churchPediment.rotation.y = Math.PI / 4;
  churchPediment.position.set(0, 8.2, -12.5);
  zoneC.add(churchPediment);

  // [PASS 1 UPGRADE — Zone C Colonial Stone Fountain]
  const fBase = inked(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.45, 12), mats.stone));
  fBase.position.set(-3.1, 0.225, 1.45);
  zoneC.add(fBase);
  const fWater = new THREE.Mesh(new THREE.CircleGeometry(1.02, 14), new THREE.MeshStandardMaterial({ color: 0x4ca6d8, roughness: 0.25, metalness: 0.2 }));
  fWater.rotation.x = -Math.PI / 2;
  fWater.position.set(-3.1, 0.46, 1.45);
  zoneC.add(fWater);
  const fSpire = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.15, 10), mats.stone));
  fSpire.position.set(-3.1, 0.85, 1.45);
  zoneC.add(fSpire);

  // [PASS 3 UPGRADE — Zone C Foreground Parallax Stone Bollards]
  [-2.6, 2.9].forEach((bx) => {
    const bol = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.92, 10), mats.stone));
    bol.position.set(bx, 0.46, 3.15);
    zoneC.add(bol);
  });

  // =========================================================================
  // ZONE D (x = 120): PALASYO NG GOBERNADOR-HENERAL (INTRAMUROS 1844)
  // =========================================================================
  const zoneD = new THREE.Group();
  zoneD.position.set(120, 0, 0);
  scene.add(zoneD);

  const floorD = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), mats.woodFloor);
  floorD.rotation.x = -Math.PI / 2;
  floorD.receiveShadow = true;
  zoneD.add(floorD);
  zoneD.add(makeScuffOverlay(11, 8, 404));

  const wallDBack = inked(new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 0.35), mats.plaster));
  wallDBack.position.set(0, 2.6, -3.2);
  zoneD.add(wallDBack);

  // Crimson Royal Drapes + Recessed Tall Palace Windows + Volumetric Sunbeams
  [-3.2, 3.2].forEach((wx) => {
    const winD = makeRecessedWindow(1.5, 2.4, true);
    winD.position.set(wx, 2.65, -2.98);
    zoneD.add(winD);
    const drape = inked(new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.8, 0.22), mats.crimson));
    drape.position.set(wx + (wx < 0 ? -0.9 : 0.9), 2.65, -2.86);
    zoneD.add(drape);
  });
  const palaceShaft = makeLightShaft(0.7, 2.1, 6.2, 0xffe29c);
  palaceShaft.position.set(-1.6, 2.2, -1.2);
  palaceShaft.rotation.z = -0.35;
  zoneD.add(palaceShaft);

  // Ornate Mahogany Desk + Spinning Brass Asia/Philippines Globe
  const govDesk = inked(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.96, 1.1), mats.woodDark));
  govDesk.position.set(-1.9, 0.48, -0.65);
  govDesk.castShadow = govDesk.receiveShadow = true;
  zoneD.add(govDesk);
  const globeStand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.14, 12), mats.gold);
  globeStand.position.set(-2.35, 1.03, -0.55);
  zoneD.add(globeStand);
  const globeSphere = inked(new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 16, 12),
    new THREE.MeshStandardMaterial({
      map: makeSignTexture(['ASYA', '*PILIPINAS*', '-1 ARAW'], '#6ca3c8', '#d4a84c', '#183446', '#c82323', 256, 160),
      roughness: 0.45,
      metalness: 0.15,
    })
  ), 35);
  globeSphere.position.set(-2.35, 1.46, -0.55);
  zoneD.add(globeSphere);

  // Giant Standing 1844 Decree Calendar Easel (x = 0.6, z = -2.0)
  const easelFrame = inked(new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.95, 0.14), mats.woodDark));
  easelFrame.position.set(0.55, 2.25, -2.05);
  zoneD.add(easelFrame);
  [-0.95, 0.95].forEach((ex) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), mats.woodDark);
    leg.position.set(0.55 + ex, 1.3, -2.05);
    zoneD.add(leg);
  });

  // Dynamic Calendar Canvas so "31" visibly gets slashed & erased at t = 63.10s!
  const decreeCv = document.createElement('canvas');
  decreeCv.width = 512; decreeCv.height = 384;
  const decreeCtx = decreeCv.getContext('2d');
  const decreeTex = new THREE.CanvasTexture(decreeCv);
  decreeTex.colorSpace = THREE.SRGBColorSpace;
  const decreePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.75),
    new THREE.MeshStandardMaterial({ map: decreeTex, roughness: 0.72 })
  );
  decreePlane.position.set(0.55, 2.25, -1.96);
  zoneD.add(decreePlane);

  function updateDecreeCalendar(eraseProg) {
    const c = decreeCtx;
    c.fillStyle = '#fcf3dc';
    c.fillRect(0, 0, 512, 384);
    c.fillStyle = '#8e2427';
    c.fillRect(0, 0, 512, 74);
    c.fillStyle = '#fff8e8';
    c.font = '900 38px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('KALENDARYO 1844', 256, 50);

    // 3 day boxes: DIS 30 | DIS 31 | ENE 1
    const boxes = [
      { x: 24, label: 'DIS 30', sub: 'LUNES', col: '#1b1622' },
      { x: 184, label: 'DIS 31', sub: 'MARTES', col: '#c82323' },
      { x: 344, label: 'ENE 1', sub: 'MIYERKULES', col: '#1e5f36' },
    ];
    boxes.forEach((b, idx) => {
      c.fillStyle = idx === 1 ? '#ffe8e5' : '#f4e6c8';
      c.fillRect(b.x, 108, 144, 210);
      c.strokeStyle = '#14121b';
      c.lineWidth = 6;
      c.strokeRect(b.x, 108, 144, 210);
      c.fillStyle = b.col;
      c.font = '900 34px "Trebuchet MS", sans-serif';
      c.fillText(b.label, b.x + 72, 200);
      c.font = '700 18px "Trebuchet MS", sans-serif';
      c.fillStyle = '#3c3028';
      c.fillText(b.sub, b.x + 72, 245);
    });

    // Animated Red Slash X erasing DIS 31!
    if (eraseProg > 0.01) {
      c.strokeStyle = '#d41d1d';
      c.lineWidth = 18;
      c.lineCap = 'round';
      const p1 = clamp(eraseProg * 2);
      c.beginPath();
      c.moveTo(194, 122);
      c.lineTo(mix(194, 318, p1), mix(122, 304, p1));
      c.stroke();
      if (eraseProg > 0.5) {
        const p2 = clamp((eraseProg - 0.5) * 2);
        c.beginPath();
        c.moveTo(318, 122);
        c.lineTo(mix(318, 194, p2), mix(122, 304, p2));
        c.stroke();
      }
      if (eraseProg > 0.85) {
        c.fillStyle = '#d41d1d';
        c.font = '900 30px sans-serif';
        c.fillText('BINURA!', 256, 355);
      }
    }
    decreeTex.needsUpdate = true;
  }
  updateDecreeCalendar(0);

  // [PASS 1 UPGRADE — Zone D Royal Carpet, Bookshelf & Brass Chandelier]
  const carpet = inked(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.025, 3.2), mats.crimson));
  carpet.position.set(-0.2, 0.02, -0.65);
  carpet.receiveShadow = true;
  zoneD.add(carpet);
  const bookcase = inked(new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.8, 0.45), mats.woodDark));
  bookcase.position.set(-4.65, 1.4, -2.8);
  zoneD.add(bookcase);
  const bookCols = [0x9b241f, 0x24557a, 0x2f6b3a, 0xc78f28];
  for (let sh = 0; sh < 3; sh++) {
    for (let bk = 0; bk < 5; bk++) {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.32), new THREE.MeshStandardMaterial({ color: bookCols[(sh + bk) % 4], roughness: 0.8 }));
      book.position.set(-5.25 + bk * 0.30, 0.65 + sh * 0.78, -2.72);
      zoneD.add(book);
    }
  }
  const chand = new THREE.Group();
  chand.position.set(0, 4.25, -0.8);
  const chRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.055, 8, 18), mats.gold);
  chRing.rotation.x = Math.PI / 2;
  chand.add(chRing);
  for (let ca = 0; ca < 6; ca++) {
    const a = (ca / 6) * Math.PI * 2;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), mats.capizGlow);
    candle.position.set(Math.cos(a) * 0.85, 0.14, Math.sin(a) * 0.85);
    chand.add(candle);
  }
  zoneD.add(chand);

  // [PASS 3 UPGRADE — Zone D Foreground Parallax Candle Stand]
  const fgCand = inked(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 1.35, 10), mats.gold));
  fgCand.position.set(2.35, 0.675, 1.85);
  zoneD.add(fgCand);

  // [PASS 4 UPGRADE — Sunlit Floating Dust Motes in Palace & Bedroom]
  const dustMotes = [];
  for (let i = 0; i < 18; i++) {
    const dm = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff2c2, transparent: true, opacity: 0.65 })
    );
    const inPalace = i < 10;
    dm.userData = {
      bx: (inPalace ? 119.0 : 39.2) + (rng() - 0.5) * 4.2,
      by: 0.9 + rng() * 2.4,
      bz: -1.8 + rng() * 2.4,
      ph: rng() * Math.PI * 2,
    };
    scene.add(dm);
    dustMotes.push(dm);
  }

  // ---------- Living World Drifting 3D Clouds (Shared across Outdoor Zones A & C) ----------
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const matC = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    [[0, 0, 0, 1.1], [-0.9, -0.15, 0.1, 0.78], [0.95, -0.12, -0.05, 0.82]].forEach(([x, y, z, r]) => {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), matC);
      sp.position.set(x, y, z);
      cg.add(sp);
    });
    cg.scale.set(1.2 + (i % 3) * 0.3, 0.65, 0.85);
    const baseX = (i < 7 ? 0 : 80) + (i % 7 - 3) * 5.2;
    cg.userData = { baseX, y: 7.5 + (i % 3) * 1.4, z: -12 - (i % 4) * 3.5, spd: 0.35 + (i % 3) * 0.14 };
    cg.position.set(baseX, cg.userData.y, cg.userData.z);
    scene.add(cg);
    clouds.push(cg);
  }

  // =========================================================================
  // CAST (Rounded-Pill Textured 2D Actors with CHAR_RATIOS)
  // =========================================================================
  const pedro = createRoundedPillActor({
    size: 'adult',
    shirtLight: '#5a80b8',
    shirtColor: '#36588c',
    shirtDark: '#1f365c',
    beltColor: '#5c341d',
    hairStyle: 'messy',
    hasHat: true,
    hatType: 'salakot',
  });
  scene.add(pedro.grp);

  const alingRosa = createRoundedPillActor({
    size: 'elder',
    shirtLight: '#d96c5b',
    shirtColor: '#b5463a',
    shirtDark: '#7d2a22',
    apronColor: '#f6ebd5',
    beltColor: '#4c2c1b',
    hairStyle: 'bun',
    hasHat: false,
  });
  scene.add(alingRosa.grp);

  const governor = createRoundedPillActor({
    size: 'tall',
    shirtLight: '#334263',
    shirtColor: '#1f2942',
    shirtDark: '#121829',
    sashColor: '#c92a2a',
    epaulets: true,
    mustache: true,
    hasHat: true,
    hatType: 'bicorne',
  });
  governor.grp.position.set(118.4, 0, -0.6);
  scene.add(governor.grp);

  const townFolk1 = createRoundedPillActor({
    size: 'adult',
    shirtLight: '#689e68',
    shirtColor: '#457847',
    shirtDark: '#2c522e',
    hairStyle: 'messy',
  });
  townFolk1.grp.position.set(78.3, 0, -0.4);
  scene.add(townFolk1.grp);

  const townFolk2 = createRoundedPillActor({
    size: 'kid',
    shirtLight: '#e3ae52',
    shirtColor: '#c4892d',
    shirtDark: '#8c5d19',
    hairStyle: 'messy',
  });
  townFolk2.grp.position.set(81.8, 0, -0.1);
  scene.add(townFolk2.grp);

  // =========================================================================
  // BOLD 1-3 WORD COMIC CAPTIONS (-2/60s POP-IN LEAD, NO DARK PILL BAR)
  // =========================================================================
  const CAPTIONS = [
    [0.00, 1.35, 'NANGUTANG SIYA', 'NG BIGAS!'],
    [1.35, 2.85, 'ISANG SAKONG', 'BIGAS!'],
    [3.04, 5.15, 'PINILI NIYA ANG', 'ARAW NG BAYARAN'],
    [5.15, 7.65, 'NA HINDI', 'DARATING!'],
    [8.62, 10.45, 'LUNES NG UMAGA', 'SA MAYNILA'],
    [10.66, 13.05, 'TINDAHAN NI', 'ALING ROSA'],
    [13.45, 14.20, 'ALING ROSA!', ''],
    [14.34, 16.20, 'PAUTANG PO', 'NG BIGAS!'],
    [16.45, 18.65, 'BAYAD AKO SA', 'DISYEMBRE 31!'],
    [19.16, 20.98, 'NAPATAAS ANG', 'KILAY NIYA!'],
    [21.36, 22.25, 'BUKAS NA', '\'YUN AH!'],
    [22.44, 25.45, 'INABOT NG', 'DALAWANG PASKO!'],
    [25.84, 27.80, 'NGUMITI SI', 'PEDRO!'],
    [28.09, 29.45, 'ISULAT N\'YO PA', 'SA PAPEL!'],
    [29.83, 32.55, 'IBINIGAY ANG', 'SAKONG BIGAS'],
    [33.34, 36.22, 'MAHIMBING NA', 'NATULOG'],
    [36.47, 38.35, 'PAGKAGISING', 'KINABUKASAN...'],
    [38.53, 40.15, 'NAGULAT ANG', 'BUONG BAYAN!'],
    [40.37, 41.78, 'MULA LUNES...', ''],
    [41.98, 43.68, 'NAGING', 'MIYERKULES!'],
    [43.91, 45.38, 'MAS NAKAKAGULAT...', ''],
    [45.61, 46.90, 'BAGONG TAON', 'NA AGAD!'],
    [47.30, 48.95, 'PAANO', 'NANGYARI \'YUN?'],
    [49.52, 51.60, 'PANAHON NG', 'MGA KASTILA'],
    [51.76, 56.85, 'ISANG ARAW', 'NAHUHULI!'],
    [57.25, 60.22, 'NOONG TAONG', '1844...'],
    [60.46, 65.72, 'BINURA ANG', 'ISANG ARAW!'],
    [66.05, 69.58, 'DIS 30 ->', 'ENERO 1!'],
    [69.89, 74.80, 'WALANG', 'DISYEMBRE 31!'],
    [75.45, 78.20, 'TUWANG-TUWANG', 'NAGSAING!'],
    [78.54, 80.15, 'BAGO PA', 'MAKASUBO...'],
    [80.32, 82.05, 'TOK! TOK!', 'SA PINTUAN!'],
    [82.31, 84.85, 'SI ALING ROSA', 'MAY LISTAHAN!'],
    [85.21, 85.75, 'PEDRO!', ''],
    [85.92, 88.15, 'PETSA LANG', 'ANG BINURA!'],
    [88.38, 90.95, 'UTANG MO,', 'AKO MAGBUBURA!'],
  ];

  // ---------- 2D Comic VFX, Speech Bubbles & Kinetic Captions Overlay ----------
  function draw2DOverlay(t) {
    const c = ctx2d;
    const W = width, H = height;
    c.save();

    // [PASS 4 UPGRADE — Mood-Based Filmic Color Grade Wash (animation-post-finish)]
    if (t >= 33.15 && t < 36.4) {
      c.fillStyle = 'rgba(20, 34, 72, 0.14)';
      c.fillRect(0, 0, W, H);
    } else if (t >= 49.35 && t < 70.6) {
      c.fillStyle = 'rgba(120, 72, 24, 0.10)';
      c.fillRect(0, 0, W, H);
    } else if (t >= 85.05) {
      c.fillStyle = 'rgba(135, 35, 22, 0.08)';
      c.fillRect(0, 0, W, H);
    }

    // 1. Filmic vignette & warm comic paper feel (animation-post-finish harmony)
    const vig = c.createRadialGradient(W * 0.5, H * 0.48, W * 0.28, W * 0.5, H * 0.5, H * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(18,14,26,0.28)');
    c.fillStyle = vig;
    c.fillRect(0, 0, W, H);

    // 2. Speed Lines during dramatic reveals & impact beats
    const speedBeats = [
      [21.0, 22.1], [38.4, 40.3], [62.8, 65.2], [80.2, 81.8], [85.0, 90.8],
    ];
    let speedAlpha = 0;
    for (const [s0, s1] of speedBeats) {
      if (t >= s0 && t <= s1) {
        speedAlpha = Math.max(speedAlpha, Math.sin(clamp((t - s0) / (s1 - s0)) * Math.PI) * 0.55);
      }
    }
    if (speedAlpha > 0.02) {
      c.save();
      c.translate(W * 0.5, H * 0.45);
      c.strokeStyle = `rgba(255,250,235,${speedAlpha.toFixed(3)})`;
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + Math.floor(t * 16) * 0.17;
        c.lineWidth = 2 + (i % 3) * 1.5;
        c.beginPath();
        c.moveTo(Math.cos(ang) * W * 0.32, Math.sin(ang) * W * 0.32);
        c.lineTo(Math.cos(ang) * H * 0.72, Math.sin(ang) * H * 0.72);
        c.stroke();
      }
      c.restore();
    }

    // 3. Comic Impact / Reaction Pop-Ups (never blocking signs!)
    function drawComicBurst(cx, cy, text, bgCol, t0, dur = 1.2) {
      if (t < t0 || t > t0 + dur) return;
      const sc = backOut((t - t0) / 0.22);
      const fade = t > t0 + dur - 0.2 ? 1 - (t - (t0 + dur - 0.2)) / 0.2 : 1;
      c.save();
      c.translate(cx, cy);
      c.scale(sc, sc);
      c.globalAlpha = clamp(fade);
      c.fillStyle = bgCol;
      c.strokeStyle = '#14121b';
      c.lineWidth = Math.max(4, W * 0.008);
      c.beginPath();
      const spikes = 12;
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? W * 0.16 : W * 0.10;
        const px = Math.cos(a) * r * 1.25;
        const py = Math.sin(a) * r * 0.78;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.fill(); c.stroke();
      c.fillStyle = '#14121b';
      c.font = `900 ${Math.round(W * 0.055)}px "Trebuchet MS", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, 0, 2);
      c.restore();
    }

    drawComicBurst(W * 0.24, H * 0.22, 'AHA!', '#ffe14d', 5.3, 1.3);
    drawComicBurst(W * 0.74, H * 0.23, 'HA?!', '#ff7b54', 21.1, 1.2);
    drawComicBurst(W * 0.76, H * 0.22, 'Zzz...', '#b5dcff', 33.9, 2.1);
    drawComicBurst(W * 0.77, H * 0.21, 'HAAA?!', '#ffe14d', 38.6, 1.5);
    drawComicBurst(W * 0.75, H * 0.23, '???', '#ffd166', 47.2, 1.8);
    drawComicBurst(W * 0.26, H * 0.14, 'BINURA!', '#ff5c5c', 63.1, 1.9);
    drawComicBurst(W * 0.74, H * 0.24, 'TOK! TOK!', '#ffe14d', 80.25, 1.6);
    drawComicBurst(W * 0.75, H * 0.22, 'LAGOT!', '#ff5c5c', 85.15, 2.2);

    // [PASS 4 UPGRADE — Non-Occluding Comic Speech Bubbles in Safe Margin]
    function drawSpeechBubble(cx, cy, text, t0, dur = 1.8) {
      if (t < t0 || t > t0 + dur) return;
      const sc = backOut((t - t0) / 0.18);
      c.save();
      c.translate(cx, cy);
      c.scale(sc, sc);
      const bw = W * 0.44, bh = H * 0.056;
      c.fillStyle = '#fffdf7';
      c.strokeStyle = '#14121b';
      c.lineWidth = Math.max(4, W * 0.008);
      c.beginPath();
      c.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.45);
      c.fill(); c.stroke();
      c.fillStyle = '#14121b';
      c.font = `900 ${Math.round(W * 0.042)}px "Trebuchet MS", sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, 0, 1, bw - 20);
      c.restore();
    }
    drawSpeechBubble(W * 0.28, H * 0.20, 'DISYEMBRE 31!', 16.5, 2.0);
    drawSpeechBubble(W * 0.72, H * 0.19, '2 PASKO?!', 22.8, 2.2);
    drawSpeechBubble(W * 0.72, H * 0.17, 'UTANG MO!', 88.3, 2.4);

    // 4. Bold 1-3 Word Comic Captions (-2/60s lead pop-in, heavy outline, lower safe zone y=71%)
    const leadT = t + 2 / 60;
    let activeCap = null;
    for (const cap of CAPTIONS) {
      if (leadT >= cap[0] && leadT <= cap[1]) {
        activeCap = cap;
        break;
      }
    }
    if (activeCap) {
      const [c0, , l1, l2] = activeCap;
      const pop = backOut((leadT - c0) / 0.14);
      const cy = H * 0.73;
      c.save();
      c.translate(W * 0.5, cy);
      c.scale(pop, pop);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const fs1 = Math.round(W * 0.088);
      const fs2 = Math.round(W * 0.096);
      c.lineJoin = 'round';
      c.miterLimit = 2;

      // Line 1 (Crisp White + Heavy #14121b Ink Outline)
      c.font = `900 ${fs1}px "Impact", "Arial Black", sans-serif`;
      c.lineWidth = Math.round(W * 0.022);
      c.strokeStyle = '#14121b';
      c.strokeText(l1, 0, l2 ? -fs1 * 0.55 : 0, W * 0.86);
      c.fillStyle = '#ffffff';
      c.fillText(l1, 0, l2 ? -fs1 * 0.55 : 0, W * 0.86);

      // Line 2 (Warm Comic Yellow #FFE14D Highlight + Heavy Outline)
      if (l2) {
        c.font = `900 ${fs2}px "Impact", "Arial Black", sans-serif`;
        c.lineWidth = Math.round(W * 0.024);
        c.strokeStyle = '#14121b';
        c.strokeText(l2, 0, fs2 * 0.55, W * 0.86);
        c.fillStyle = '#ffe14d';
        c.fillText(l2, 0, fs2 * 0.55, W * 0.86);
      }
      c.restore();
    }

    c.restore();
  }

  // =========================================================================
  // MAIN DETERMINISTIC FRAME RENDERER: drawAt(t)
  // =========================================================================
  function drawAt(tRaw) {
    const t = clamp(tRaw, 0, DURATION);

    // --- 1. Continuous Living-World Ambient Motion (Zero Dead Holds!) ---
    for (const cl of clouds) {
      const ud = cl.userData;
      cl.position.x = ud.baseX + ((t * ud.spd) % 18) - 9;
      cl.position.y = ud.y + Math.sin(t * 0.9 + ud.baseX) * 0.14;
    }
    const windSway = Math.sin(t * 1.9) * 0.065;
    palmA1.userData.crown.rotation.z = windSway;
    palmA2.userData.crown.rotation.z = -windSway * 1.1;
    palmC1.userData.crown.rotation.z = windSway * 1.15;
    palmC2.userData.crown.rotation.z = -windSway * 0.95;
    lanternA1.rotation.z = Math.sin(t * 2.4) * 0.08;
    lanternA2.rotation.z = Math.sin(t * 2.4 + 1.1) * 0.08;
    banderitas.rotation.z = Math.sin(t * 2.8) * 0.03;

    // Steam puffs continuously rising from palayok rice pot
    steamPuffs.forEach((pf, i) => {
      const cyc = (t * 0.75 + i / steamPuffs.length) % 1;
      pf.position.set(3.15 + Math.sin(t * 3 + i) * 0.12, 1.32 + cyc * 1.35, -1.75 + Math.cos(t * 2.5 + i) * 0.08);
      const sc = 0.6 + cyc * 1.2;
      pf.scale.setScalar(sc);
      pf.material.opacity = (1 - cyc) * 0.48;
    });

    // Confetti drifting in Plaza
    confetti.forEach((cf) => {
      const u = cf.userData;
      const fall = ((t * u.spd + u.ph) % 3.6);
      cf.position.set(u.x + Math.sin(t * 2.5 + u.ph) * 0.35, 4.4 - fall, u.z);
      cf.rotation.set(t * 3 + u.ph, t * 2.2, t * 4);
    });

    // [PASS 4 UPGRADE — Animate Dust Motes]
    for (const dm of dustMotes) {
      const u = dm.userData;
      dm.position.set(u.bx + Math.sin(t * 0.9 + u.ph) * 0.25, u.by + Math.cos(t * 0.7 + u.ph) * 0.22, u.bz);
    }

    // Spinning Asia/Philippines globe in Palace
    globeSphere.rotation.y = t * 0.85;

    // Breathing & blink cycles (deterministic)
    const breath = Math.sin(t * 3.1);
    const blink = (t % 3.4) > 3.24;

    // --- 2. Zone-Based Lighting, Atmosphere & Actor Choreography ---
    let camEye = [2.6, 2.2, 5.2];
    let camAt = [0, 1.4, -0.5];
    let camFov = 44;
    let camRoll = 0;
    let focusCenter = [0, 0, 0];

    // Default prop & door states
    doorPivot.rotation.y = 0;
    heroRiceSack.position.set(-0.9, 1.01, -0.72);
    counterLedger.position.set(1.15, 1.045, -0.68);
    heroRiceSack.rotation.set(0, 0, 0);
    bedBlanket.position.y = 0.66;
    dawnShaft.material.opacity = 0.0;
    bedroomLampLight.intensity = 0;

    // Reset Pedro upright transform (overridden cleanly during sleep beat)
    pedro.grp.rotation.set(0, 0, 0);
    pedro.mesh.position.y = pedro.planeH * 0.5;
    pedro.footShadow.scale.setScalar(1);

    // ================= ACT 1: TINDAHAN NI ALING ROSA (0.00 - 33.15s) =================
    if (t < 33.15) {
      scene.background.setHex(0x9ac6ec);
      scene.fog.color.setHex(0xcbe2f5);
      keyLight.color.setHex(0xfff0d2);
      keyLight.intensity = 2.05;
      hemi.intensity = 0.65;
      focusCenter = [0, 0, 0];

      // Aling Rosa behind counter (z = -1.65 -> >= 0.47 clearance from counter back edge -1.18!)
      alingRosa.grp.position.set(0.35, 0, -1.65);

      if (t < 2.95) {
        // Shot 1: 0-3s Hook — 3/4 diagonal push-in on Pedro grinning with rice sack
        const u = smootherstep(t, 0, 2.95);
        pedro.grp.position.set(-0.25, 0, 0.55);
        pedro.drawPose({ expr: 'smirk', armL: -0.2, armR: 1.05 + Math.sin(t * 5) * 0.15, breath, blink, hatOn: true, facing: 1 });
        alingRosa.drawPose({ expr: 'neutral', armL: -0.2, armR: 0.2, breath, blink, facing: -1 });
        camEye = [mix(-2.2, -1.35, u), mix(2.15, 1.85, u), mix(5.8, 4.55, u)];
        camAt = [mix(-0.15, -0.2, u), mix(1.62, 1.52, u), -0.35];
        camFov = mix(48, 44, u);
      } else if (t < 8.20) {
        // Shot 2: Whip-pan + telephoto punch onto Dec 31 wall calendar & sly Pedro
        const w = whipMix(t, 2.95, 3.35);
        const u = smootherstep(t, 3.35, 8.20);
        pedro.grp.position.set(-0.65, 0, 0.52);
        pedro.drawPose({ expr: 'grin', armL: -0.2, armR: 1.45 + Math.sin(t * 6) * 0.12, lean: 0.08, breath, blink, hatOn: true, facing: 1 });
        alingRosa.drawPose({ expr: 'confused', armL: -0.2, armR: 0.35, breath, blink, facing: -1 });
        camEye = [mix(-1.35, 0.95, w) + Math.sin(u * Math.PI) * 0.35, mix(1.85, 1.85, w), mix(4.2, 2.95, w) - u * 0.35];
        camAt = [mix(-0.2, -0.25, w), mix(1.52, 1.78, w), mix(-0.35, -2.5, w)];
        camFov = mix(44, 38, u);
      } else if (t < 13.30) {
        // Shot 3: 3/4 diagonal street tracking shot — Pedro walks up to Tindahan ni Aling Rosa
        const wk = walkTo(t, 8.4, 12.6, [-3.4, 0, 1.25], [0.15, 0, 0.52]);
        pedro.grp.position.set(wk.x, wk.y, wk.z);
        pedro.drawPose({ expr: 'grin', stride: wk.stride, armL: -wk.stride * 0.7, armR: wk.stride * 0.7, breath, blink, hatOn: true, facing: 1 });
        alingRosa.drawPose({ expr: 'neutral', armL: -0.2, armR: 0.3, breath, blink, facing: -1 });
        const u = smootherstep(t, 8.2, 13.3);
        camEye = [mix(-4.2, 2.1, u), mix(2.25, 2.05, u), mix(5.8, 4.75, u)];
        camAt = [mix(-1.2, 0.0, u), 1.65, -0.55];
        camFov = 45;
      } else if (t < 18.90) {
        // Shot 4: Over-the-shoulder diagonal medium on Pedro asking for rice on credit
        const u = smootherstep(t, 13.3, 18.9);
        pedro.grp.position.set(0.15, 0, 0.52);
        pedro.drawPose({
          expr: t > 16.4 ? 'smirk' : 'grin',
          armL: 0.75 + Math.sin(t * 5.2) * 0.2,
          armR: 1.25 + Math.cos(t * 4.6) * 0.22,
          lean: 0.08,
          breath, blink, hatOn: true, facing: 1, talk: Math.abs(Math.sin(t * 14)) * 0.85, squash: Math.sin(t * 7) * 0.25,
        });
        alingRosa.drawPose({ expr: 'confused', armL: -0.1, armR: 0.2, breath, blink, facing: -1 });
        camEye = [mix(2.2, 1.65, u), mix(1.95, 1.75, u), mix(3.45, 2.85, u)];
        camAt = [0.0, 1.48, 0.15];
        camFov = 39;
      } else if (t < 25.60) {
        // Shot 5: Reverse 3/4 diagonal on Aling Rosa raising eyebrow & slamming ledger!
        const pn = actionPunch(t, 20.95, 0.70);
        const u = smootherstep(t, 18.9, 25.6);
        pedro.grp.position.set(-0.55, 0, 0.58);
        pedro.drawPose({ expr: 'worried', armL: -0.3, armR: 0.3, breath, blink, hatOn: true, sweat: t > 21.3, facing: 1 });
        alingRosa.drawPose({
          expr: t > 21.0 ? 'angry' : 'confused',
          armL: 0.65,
          armR: 0.55 + pn.reach * 1.15,
          lean: pn.lean,
          breath, blink, facing: -1, holding: 'ledger', talk: t > 21.3 ? Math.abs(Math.sin(t * 15)) * 0.9 : 0, squash: pn.impact * 0.55,
        });
        const sh = shake(t, 21.15, 0.42, 0.14);
        camEye = [mix(-2.15, -1.55, u) + sh[0], mix(1.85, 1.72, u) + sh[1], mix(2.75, 2.15, u)];
        camAt = [0.32, 1.45, -1.45];
        camFov = mix(40, 34, u);
      } else if (t < 29.60) {
        // Shot 6: Low-angle confident zoom punch on Pedro ("Isulat n'yo pa po sa papel!")
        const u = smootherstep(t, 25.6, 29.6);
        pedro.grp.position.set(0.1, 0, 0.52);
        pedro.drawPose({ expr: 'smirk', armL: 0.45, armR: 1.35 + Math.sin(t * 6) * 0.18, lean: -0.06, breath, blink, hatOn: true, facing: 1 });
        alingRosa.drawPose({ expr: 'confused', armL: -0.2, armR: 0.35, breath, blink, facing: -1, holding: 'ledger' });
        // [PASS 5 UPGRADE — Physical actionPushProp for ledger slide + snappy zoom punch]
        const lp = actionPushProp(t, 28.05, 0.95, [1.15, 1.045, -0.68], [0.25, 1.045, -0.58]);
        counterLedger.position.set(lp.x, lp.y, lp.z);
        camEye = [mix(1.85, 1.05, u), mix(1.22, 1.52, u), mix(3.25, 2.25, u)];
        camAt = [0.05, 1.48, 0.42];
        camFov = mix(43, 33, u);
      } else {
        // Shot 7: 4-Phase actionHandOver + actionPull + walkTo exit with rice sack!
        const ho = actionHandOver(t, 29.7, 1.15, [-0.65, 1.02, -0.72], [-0.42, 0.68, 0.52]);
        const pl = actionPull(t, 30.2, 0.95);
        const wk = walkTo(t, 31.1, 33.15, [0.28, 0, 0.52], [3.6, 0, 1.15]);
        pedro.grp.position.set(wk.x, wk.y, wk.z);
        if (t < 31.1) {
          heroRiceSack.position.set(ho.x, ho.y, ho.z);
        } else {
          heroRiceSack.position.set(wk.x - 0.45, wk.y + 0.72, wk.z + 0.12);
          heroRiceSack.rotation.z = 0.18;
        }
        pedro.drawPose({
          expr: 'grin',
          stride: wk.stride,
          armL: 0.95,
          armR: 1.1 + pl.reach * 0.3,
          lean: pl.lean,
          breath, blink, hatOn: true, facing: 1, talk: Math.abs(Math.sin(t * 14)) * 0.85, squash: Math.sin(t * 7) * 0.25,
        });
        alingRosa.drawPose({ expr: 'neutral', armL: 0.2, armR: 0.85 * (1 - ho.u), breath, blink, facing: -1 });
        const u = smootherstep(t, 29.6, 33.15);
        camEye = [mix(-1.8, 2.5, u), 2.05, mix(4.2, 4.9, u)];
        camAt = [mix(0.1, 1.9, u), 1.42, 0.2];
        camFov = 43;
      }
    }

    // ================= ACT 2: BAHAY NI PEDRO — NIGHT SLEEP & DAWN WAKE (33.15 - 38.45s) =================
    else if (t < 38.45) {
      focusCenter = [40, 0, 0];
      const dawnMix = smootherstep(t, 36.2, 37.3);
      scene.background.setHex(dawnMix > 0.5 ? 0xf5b978 : 0x161d34);
      scene.fog.color.setHex(dawnMix > 0.5 ? 0xf2c693 : 0x182038);
      keyLight.color.setHex(dawnMix > 0.5 ? 0xffd79b : 0x7a96d6);
      keyLight.intensity = mix(0.65, 2.0, dawnMix);
      hemi.intensity = mix(0.32, 0.65, dawnMix);
      bedroomLampLight.intensity = mix(3.4, 0.8, dawnMix) + Math.sin(t * 14) * 0.25;
      dawnShaft.material.opacity = dawnMix * 0.24;

      if (t < 36.40) {
        // Shot 8: Pedro sleeping FLAT on mattress, head squarely on pillow, blanket over torso, salakot hat OFF on wall peg!
        const u = smootherstep(t, 33.15, 36.40);
        // Bed center is x=37.8, z=-1.1, mattress top y=0.64, pillow at x=36.92, y=0.71
        // Place Pedro's feet at x=38.65 and rotate z=+PI/2 so his head rests directly at x=36.98 ON the pillow!
        // Tilt x=-0.95 so the 2D cutout lies flat along the mattress while staying clearly legible to the high-angle camera!
        pedro.grp.position.set(38.62, 0.78, -1.02);
        pedro.grp.rotation.set(-0.82, 0, Math.PI / 2);
        pedro.mesh.position.y = pedro.planeH * 0.5;
        pedro.footShadow.scale.setScalar(0.001);
        pedro.drawPose({ expr: 'sleepy', sleeping: true, hatOn: false, armL: -0.15, armR: 0.15, breath: breath * 1.4, facing: 1 });
        bedBlanket.position.set(0.32, 0.68 + breath * 0.018, 0.08);
        camEye = [mix(36.8, 38.4, u), mix(2.55, 2.35, u), mix(3.15, 2.75, u)];
        camAt = [37.65, 0.95, -1.18];
        camFov = 46;
      } else {
        // Shot 9: Dawn sunbeam wakes Pedro — sits upright on bed edge!
        const wakeU = smootherstep(t, 36.40, 37.15);
        pedro.grp.position.set(37.85, mix(0.68, 0.12, wakeU), mix(-1.10, -0.35, wakeU));
        pedro.grp.rotation.set(0, 0, mix(Math.PI / 2, 0, wakeU));
        pedro.footShadow.scale.setScalar(wakeU);
        pedro.drawPose({
          expr: t > 37.2 ? 'shocked' : 'confused',
          sleeping: false,
          hatOn: false,
          armL: 0.95 * wakeU,
          armR: 1.05 * wakeU,
          breath, blink, facing: 1,
        });
        const sh = shake(t, 36.55, 0.32, 0.09);
        camEye = [39.3 + sh[0], 1.85 + sh[1], mix(2.15, 1.75, wakeU)];
        camAt = [37.85, 1.35, -0.65];
        camFov = mix(42, 36, wakeU);
      }
    }

    // ================= ACT 3: PLAZA NG MAYNILA — MISSING DAY CHAOS (38.45 - 49.35s) =================
    else if (t < 49.35) {
      focusCenter = [80, 0, 0];
      scene.background.setHex(0x8bc2ed);
      scene.fog.color.setHex(0xc8e3f7);
      keyLight.color.setHex(0xfff1d4);
      keyLight.intensity = 2.1;
      hemi.intensity = 0.68;

      pedro.grp.position.set(80.0, 0, 0.45);
      const jump = Math.abs(Math.sin(t * 7.5)) * 0.16;
      townFolk1.grp.position.set(78.35, jump, -0.45);
      townFolk2.grp.position.set(81.65, Math.abs(Math.sin(t * 7.5 + 1.4)) * 0.18, -0.25);

      townFolk1.drawPose({ expr: 'shocked', armL: 1.4, armR: 1.5, breath, blink, sweat: true, facing: 1 });
      townFolk2.drawPose({ expr: 'shocked', armL: 1.5, armR: 1.3, breath, blink, facing: -1 });

      if (t < 43.80) {
        // Shot 10: Dynamic 3/4 orbital sweep around Plaza & Town Calendar Board
        const u = smootherstep(t, 38.45, 43.80);
        pedro.drawPose({ expr: 'shocked', armL: 1.15, armR: 1.25, breath, blink, hatOn: true, sweat: true, facing: 1 });
        const ang = mix(-0.48, 0.42, u);
        const rad = 5.4;
        const sh = shake(t, 38.5, 0.35, 0.12);
        camEye = [80 + Math.sin(ang) * rad + sh[0], 2.25 + sh[1], Math.cos(ang) * rad];
        camAt = [80.0, 1.85, -1.2];
        camFov = 46;
      } else if (t < 47.20) {
        // Shot 11: Low-angle crane-up with New Year confetti & banderitas
        const u = smootherstep(t, 43.80, 47.20);
        pedro.drawPose({ expr: 'shocked', armL: 1.3, armR: 1.4, breath, blink, hatOn: true, facing: 1 });
        camEye = [mix(82.4, 78.2, u), mix(1.45, 2.65, u), mix(4.6, 5.1, u)];
        camAt = [80.0, 2.25, -1.8];
        camFov = 44;
      } else {
        // Shot 12: Telephoto deadpan zoom punch on puzzled Pedro ("Pero... paano nangyari 'yun?")
        const u = smootherstep(t, 47.20, 49.35);
        pedro.drawPose({ expr: 'confused', armL: -0.2, armR: 1.65, lean: -0.05, breath, blink, hatOn: true, facing: 1 });
        camEye = [mix(81.4, 80.75, u), 1.58, mix(3.2, 2.35, u)];
        camAt = [80.0, 1.48, 0.42];
        camFov = mix(38, 30, u);
      }
    }

    // ================= ACT 4: PALASYO NG GOBERNADOR-HENERAL (49.35 - 75.20s) =================
    else if (t < 75.20) {
      focusCenter = [120, 0, 0];
      scene.background.setHex(0x2e2336);
      scene.fog.color.setHex(0x3a2c40);
      keyLight.color.setHex(0xffe1a8);
      keyLight.intensity = 1.95;
      hemi.intensity = 0.58;

      const eraseProg = smootherstep(t, 62.6, 63.8);
      updateDecreeCalendar(eraseProg);

      if (t < 57.10) {
        // Shot 13: Sweeping dolly across Intramuros Study + Asia/Philippines spinning globe
        const u = smootherstep(t, 49.35, 57.10);
        governor.grp.position.set(118.4, 0, -0.55);
        governor.drawPose({ expr: 'neutral', armL: -0.2, armR: 0.95, breath, blink, hatOn: true, holding: 'quill', facing: 1 });
        camEye = [mix(116.2, 118.8, u), mix(2.25, 1.85, u), mix(3.4, 2.35, u)];
        camAt = [mix(118.0, 117.7, u), 1.55, -0.75];
        camFov = 42;
      } else if (t < 66.00) {
        // Shot 14: Governor-General walks to giant 1844 calendar & ERASES DISYEMBRE 31!
        const wk = walkTo(t, 57.3, 61.2, [118.4, 0, -0.55], [119.8, 0, -0.75]);
        const pn = actionPunch(t, 62.45, 0.95);
        governor.grp.position.set(wk.x, wk.y, wk.z);
        governor.drawPose({
          expr: t > 62.5 ? 'angry' : 'smirk',
          stride: wk.stride,
          armL: 0.35,
          armR: 0.85 + pn.reach * 1.15,
          lean: pn.lean,
          breath, blink, hatOn: true, holding: 'quill', facing: 1,
        });
        const sh = shake(t, 63.05, 0.50, 0.16);
        // [PASS 5 + QA LOCK — Frame full Governor-General + full unclipped KALENDARYO 1844 easel]
        const u = smootherstep(t, 57.1, 66.0);
        const w14 = whipMix(t, 60.35, 60.85);
        camEye = [mix(121.9, 120.75, w14) - u * 0.25 + sh[0], mix(2.15, 1.98, u) + sh[1], mix(5.2, 4.15, w14) - u * 0.20];
        camAt = [mix(119.8, 120.28, w14), 1.88, -1.75];
        camFov = mix(49, 44, w14);
      } else if (t < 70.60) {
        // Shot 15A: Dramatic tight zoom on the crossed-out "31" (DIS 30 -> ENE 1)
        const u = smootherstep(t, 66.0, 70.6);
        governor.grp.position.set(119.3, 0, -0.75);
        governor.drawPose({ expr: 'smirk', armL: -0.2, armR: 1.25, breath, blink, hatOn: true, holding: 'quill', facing: 1 });
        camEye = [mix(121.2, 120.55, u), 2.15, mix(1.9, 1.15, u)];
        camAt = [120.55, 2.20, -2.0];
        camFov = 38;
      } else {
        // Shot 15B: Whip-pan to victorious Pedro cheering back in Zone A/B!
        focusCenter = [40, 0, 0];
        scene.background.setHex(0x9bc4e8);
        scene.fog.color.setHex(0xcde2f3);
        const u = smootherstep(t, 70.6, 75.2);
        const bounce = Math.abs(Math.sin(t * 7.0)) * 0.22;
        pedro.grp.position.set(41.2, bounce, 0.35);
        pedro.drawPose({ expr: 'grin', armL: 1.55, armR: 1.55, breath, blink, hatOn: false, facing: 1 });
        camEye = [mix(39.4, 42.3, u), mix(1.65, 1.95, u), mix(3.5, 3.0, u)];
        camAt = [41.2, 1.38, 0.25];
        camFov = 42;
      }
    }

    // ================= ACT 5: KITCHEN FEAST & ALING ROSA FINALE (75.20 - 91.10s) =================
    else {
      focusCenter = [40, 0, 0];
      scene.background.setHex(0x8dbce6);
      scene.fog.color.setHex(0xcbe2f5);
      keyLight.color.setHex(0xfff0d0);
      keyLight.intensity = 2.05;
      hemi.intensity = 0.65;
      dawnShaft.material.opacity = 0.16;

      if (t < 80.25) {
        // Shot 16: Cozy 3/4 shot of Pedro happily eating steaming rice at dining table!
        const u = smootherstep(t, 75.20, 80.25);
        pedro.grp.position.set(40.95, 0, 0.25); // >= 0.50 clearance from dining table left edge (41.22)!
        pedro.drawPose({
          expr: 'grin',
          armL: 0.4,
          armR: 1.15 + Math.sin(t * 6.5) * 0.35,
          breath, blink, hatOn: false, holding: 'spoon', facing: 1,
        });
        alingRosa.grp.position.set(45.5, 0, 0.35);
        camEye = [mix(40.1, 41.3, u), mix(1.95, 1.75, u), mix(3.65, 2.85, u)];
        camAt = [41.65, 1.25, -0.15];
        camFov = 42;
      } else if (t < 85.05) {
        // Shot 17: TOK! TOK! Door swings open revealing Aling Rosa with her ledger!
        const knockSh = shake(t, 80.25, 0.55, 0.18) ;
        const doorOpen = smootherstep(t, 82.1, 83.2);
        doorPivot.rotation.y = -doorOpen * 1.45;

        pedro.grp.position.set(40.95, 0, 0.25);
        pedro.drawPose({
          expr: t > 82.4 ? 'shocked' : 'worried',
          armL: 0.85,
          armR: 0.95,
          breath, blink, hatOn: false, sweat: true, facing: 1,
        });

        const wkR = walkTo(t, 82.4, 84.9, [45.1, 0, 0.35], [43.55, 0, 0.35]);
        alingRosa.grp.position.set(wkR.x, wkR.y, wkR.z);
        alingRosa.drawPose({
          expr: 'angry',
          stride: wkR.stride,
          armL: 0.45,
          armR: 1.15,
          breath, blink, holding: 'ledger', facing: -1, talk: t > 85.2 ? Math.abs(Math.sin(t * 16)) * 0.95 : 0, squash: (t > 88.2 && t < 89.2) ? 0.45 : 0,
        });

        const u = smootherstep(t, 80.25, 85.05);
        camEye = [mix(41.8, 42.3, u) + knockSh[0], mix(1.75, 1.65, u) + knockSh[1], mix(3.55, 3.05, u)];
        camAt = [mix(43.8, 43.4, u), 1.42, 0.25];
        camFov = mix(42, 36, u);
      } else {
        // Shot 18: FINALE PUNCHLINE — Aling Rosa slams ledger on table, Pedro sweating in terror!
        doorPivot.rotation.y = -1.45;
        const wkR = walkTo(t, 85.05, 86.2, [43.55, 0, 0.35], [42.85, 0, 0.25]);
        const pn = actionPunch(t, 88.25, 0.85);
        const finSh = shake(t, 88.45, 0.55, 0.16);
        const u = smootherstep(t, 85.05, 91.10);

        alingRosa.grp.position.set(wkR.x, wkR.y, wkR.z);
        alingRosa.drawPose({
          expr: 'angry',
          stride: wkR.stride,
          armL: 0.95,
          armR: 0.75 + pn.reach * 1.15,
          lean: pn.lean,
          breath, blink, holding: 'ledger', facing: -1, talk: t > 85.2 ? Math.abs(Math.sin(t * 16)) * 0.95 : 0, squash: (t > 88.2 && t < 89.2) ? 0.45 : 0,
        });

        pedro.grp.position.set(41.05, 0, 0.25);
        pedro.drawPose({
          expr: 'shocked',
          armL: 1.35,
          armR: 1.45,
          lean: -0.14,
          breath: breath * 1.8,
          blink, hatOn: false, sweat: true, facing: 1,
        });

        // Wide enough 3/4 two-shot so BOTH Pedro & Aling Rosa are cleanly framed head-to-waist!
        camEye = [mix(41.55, 42.25, u) + finSh[0], mix(1.92, 1.72, u) + finSh[1], mix(5.55, 4.65, u)];
        camAt = [41.95, 1.35, 0.20];
        camFov = mix(48, 44, u);
      }
    }

    // --- 3. Handheld Micro-Breathing & Camera Aim ---
    const microX = Math.sin(t * 2.1) * 0.035;
    const microY = Math.cos(t * 1.7) * 0.028;
    camera.position.set(camEye[0] + microX, camEye[1] + microY, camEye[2]);
    camera.lookAt(camAt[0], camAt[1], camAt[2]);
    // [PASS 3 UPGRADE — Expressive Dynamic Dutch-Roll on Dramatic Beats]
    if (t >= 38.45 && t < 43.80) camRoll = Math.sin(t * 2.2) * 0.032;
    else if (t >= 62.5 && t < 64.5) camRoll = -0.045 * Math.sin(clamp((t - 62.5) / 2.0) * Math.PI);
    else if (t >= 85.05) camRoll = 0.035 * smootherstep(t, 85.05, 89.0);
    camera.rotateZ(camRoll + Math.sin(t * 1.6) * 0.006);
    camera.fov = camFov;
    camera.updateProjectionMatrix();

    // --- 4. Deterministic Texel-Snapped Shadow Center ---
    const sunDir = [9, 15, 8];
    const snapped = snapShadowCenter(focusCenter, sunDir, SHADOW_EXT, 2048);
    keyLight.target.position.set(snapped[0], snapped[1], snapped[2]);
    keyLight.position.set(snapped[0] + sunDir[0], snapped[1] + sunDir[1], snapped[2] + sunDir[2]);
    keyLight.target.updateMatrixWorld();

    // --- 5. Render WebGL + Composite 2D Comic Overlay & Captions ---
    renderer.render(scene, camera);
    ctx2d.clearRect(0, 0, width, height);
    ctx2d.drawImage(glCanvas, 0, 0);
    draw2DOverlay(t);
  }

  return {
    duration: DURATION,
    title: TITLE,
    ready: Promise.resolve(),
    renderer: { domElement: canvas },
    drawAt,
  };
}
createStory.width = 540;
createStory.height = 960;
