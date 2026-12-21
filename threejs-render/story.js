// Ang Utang ni Pedro sa Disyembre 31, 1844
// Vertical 9:16 (1080x1920 @ 60 fps) — Bright Cel-Pill 3D Explainer
// 100% deterministic (zero seeded PRNG), zero time-gated .visible toggles in drawAt(),
// 3 connected 3D zones, 4-phase action choreography, 2D VFX + 2-frame-early Tagalog captions.

function createStory(THREE, canvas, width = 540, height = 960) {
  const DURATION = 91.09;
  const TITLE = "Ang Utang ni Pedro sa Disyembre 31, 1844";
  const T = THREE;
  const K = stickmanKit(T);

  const {
    mix, ease, smootherstep, backOut, spring, whipMix, shake,
    walkTo, actionPunch, actionPull, actionPushProp, actionHandOver,
    comicDaylight, pillActor, CHAR_RATIOS,
    patchStableShadows, snapShadowCenter, glowLamp, lightShaft, softSmoke,
    pbrWoodTex, pbrCobbleTex, pbrBrickTex, lipSyncEnvelope
  } = K;

  // Deterministic PRNG (mulberry32) — zero seeded PRNG anywhere
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  // 3-layer painted PBR texture helper (diffuse + roughness + bump)
  function makePaintedTex(baseHex, accentHex, style = 'plaster', seed = 101) {
    const rng = makeRng(seed);
    const sz = 256;
    const c = document.createElement('canvas'); c.width = c.height = sz;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, sz, sz);
    // Layer 2: painted strokes / grain
    ctx.fillStyle = accentHex;
    for (let i = 0; i < 160; i++) {
      ctx.globalAlpha = 0.05 + rng() * 0.10;
      const x = rng() * sz, y = rng() * sz;
      if (style === 'wood') {
        ctx.fillRect(0, y, sz, 2 + rng() * 5);
      } else if (style === 'tile') {
        ctx.fillRect(Math.floor(x / 32) * 32, Math.floor(y / 32) * 32, 30, 30);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, 4 + rng() * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Layer 3: comic ink stipple / seams
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = '#14121b';
    ctx.lineWidth = 2;
    if (style === 'tile') {
      for (let g = 0; g < sz; g += 32) {
        ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, sz); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(sz, g); ctx.stroke();
      }
    } else if (style === 'wood') {
      for (let g = 0; g < sz; g += 24) {
        ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(sz, g); ctx.stroke();
      }
    } else {
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        const x = rng() * sz, y = rng() * sz;
        ctx.moveTo(x, y); ctx.lineTo(x + 8 + rng() * 12, y + (rng() - 0.5) * 4);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  }

  // Ink-outlined cel box/cylinder helper
  const INK_HEX = '#14121b';
  const INK_MAT = new T.MeshBasicMaterial({ color: 0x14121b, side: T.BackSide });
  function addInk(mesh, scale = 1.04) {
    const hull = new T.Mesh(mesh.geometry, INK_MAT);
    hull.scale.setScalar(scale);
    mesh.add(hull);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function stdMat(color, opts = {}) {
    return new T.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.05,
      map: opts.map ?? null,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0
    });
  }

  // ── RENDERER & COMPOSITE CANVAS SETUP ──
  // Render Three.js into an offscreen WebGL canvas, then composite onto the main `canvas`
  // with 2D comic VFX (speed lines, impact bursts), warm vignette, subtle paper grain,
  // and 2-frame-early bold Tagalog captions in the vertical 9:16 safe zone!
  canvas.width = width;
  canvas.height = height;
  const outCtx = canvas.getContext('2d');

  const glCanvas = document.createElement('canvas');
  glCanvas.width = width;
  glCanvas.height = height;
  const renderer = new T.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = T.SRGBColorSpace;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, width / height, 0.1, 220);

  // Lighting: Bright Cel-Pill Daylight + deterministic PCF shadows
  patchStableShadows();
  const lights = comicDaylight(scene, {
    sky: 0x5aaef5,
    horizon: 0xd6efff,
    sunColor: 0xfff7e2,
    sunInt: 2.15,
    sunPos: [16, 26, 14],
    hemiInt: 0.95,
    shadowBound: 26,
    shadowMapSize: 2048
  });
  scene.fog = new T.FogExp2(0xbfe4ff, 0.0085);

  // Subtle ambient rim light for crisp 3D depth
  const rimLight = new T.DirectionalLight(0xffe0a8, 0.45);
  rimLight.position.set(-14, 12, -16);
  scene.add(rimLight);

  // Shared painted PBR textures
  const texPlaster = makePaintedTex('#f4e8d1', '#d8c39e', 'plaster', 11);
  texPlaster.repeat.set(3, 2);
  const texWoodWall = makePaintedTex('#a67549', '#7d522c', 'wood', 22);
  texWoodWall.repeat.set(3, 2);
  const texMarble = makePaintedTex('#e9e2d2', '#c8bea8', 'tile', 33);
  texMarble.repeat.set(5, 5);
  const texBurlap = makePaintedTex('#d7be8f', '#b2935d', 'plaster', 44);
  const texCobble = pbrCobbleTex ? pbrCobbleTex() : makePaintedTex('#8c8882', '#68645e', 'tile', 55);
  if (texCobble && texCobble.map) {
    texCobble.map.repeat.set(16, 8);
  }
  const texWood = pbrWoodTex ? pbrWoodTex() : null;
  const texBrick = pbrBrickTex ? pbrBrickTex() : null;

  // ── SHARED WORLD GROUND & SKYLINE ──
  const worldGround = new T.Mesh(
    new T.PlaneGeometry(140, 60),
    new T.MeshStandardMaterial({
      color: 0xc2b59b,
      map: texCobble && texCobble.map ? texCobble.map : texPlaster,
      roughness: 0.92
    })
  );
  worldGround.rotation.x = -Math.PI / 2;
  worldGround.position.set(18, 0, -2);
  worldGround.receiveShadow = true;
  scene.add(worldGround);

  // Far horizon rolling hills + Intramuros church spire skyline
  const skylineGroup = new T.Group();
  scene.add(skylineGroup);
  const hillMat = stdMat(0x7ca68a, { roughness: 0.95 });
  for (let i = 0; i < 9; i++) {
    const hill = new T.Mesh(new T.SphereGeometry(14 + (i % 3) * 4, 16, 12), hillMat);
    hill.scale.set(1.8, 0.42, 0.8);
    hill.position.set(-22 + i * 11, -1.2, -32 - (i % 2) * 5);
    skylineGroup.add(hill);
  }
  // Distant Manila colonial buildings & bell tower
  const skyBldgMat = stdMat(0x9fb2c7, { roughness: 0.9 });
  const roofMat = stdMat(0xb6543b, { roughness: 0.82 });
  for (let i = 0; i < 12; i++) {
    const h = 3.5 + (i % 4) * 1.6;
    const b = new T.Mesh(new T.BoxGeometry(3.2, h, 2.2), skyBldgMat);
    b.position.set(-18 + i * 6.8, h / 2, -24);
    skylineGroup.add(b);
    const r = new T.Mesh(new T.ConeGeometry(2.5, 1.3, 4), roofMat);
    r.rotation.y = Math.PI / 4;
    r.position.set(-18 + i * 6.8, h + 0.65, -24);
    skylineGroup.add(r);
  }
  // Intramuros Church Bell Tower
  const bellTower = new T.Mesh(new T.BoxGeometry(3.4, 11.5, 3.4), stdMat(0xcbbda4));
  bellTower.position.set(-4, 5.75, -22);
  skylineGroup.add(bellTower);
  const bellDome = new T.Mesh(new T.SphereGeometry(1.7, 14, 10), roofMat);
  bellDome.position.set(-4, 11.8, -22);
  skylineGroup.add(bellDome);

  // Drifting 3D clouds (continuous living-world motion)
  const clouds = [];
  const cloudMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0.25 });
  const rngCloud = makeRng(777);
  for (let i = 0; i < 14; i++) {
    const cg = new T.Group();
    for (let p = 0; p < 3; p++) {
      const puff = new T.Mesh(new T.SphereGeometry(1.1 + rngCloud() * 0.7, 12, 10), cloudMat);
      puff.position.set((p - 1) * 1.15, (p === 1 ? 0.35 : 0), (rngCloud() - 0.5) * 0.5);
      puff.scale.set(1.3, 0.75, 0.85);
      cg.add(puff);
    }
    const baseX = -26 + i * 6.8;
    const baseY = 10.5 + (i % 3) * 1.9;
    const baseZ = -18 - (i % 4) * 3.5;
    cg.position.set(baseX, baseY, baseZ);
    scene.add(cg);
    clouds.push({ g: cg, baseX, baseY, baseZ, speed: 0.35 + (i % 3) * 0.14 });
  }

  // Helper: Swaying stylized tree
  const swayTrees = [];
  function buildTree(x, z, scale = 1.0, seed = 1) {
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    const trunk = addInk(new T.Mesh(new T.CylinderGeometry(0.18, 0.28, 2.4, 8), stdMat(0x6e472b)), 1.05);
    trunk.position.y = 1.2;
    g.add(trunk);
    const crown = new T.Group();
    crown.position.y = 2.6;
    const leafCols = [0x4c9a45, 0x3b8439, 0x62b053];
    const offsets = [[0, 0.4, 0, 1.05], [-0.7, -0.1, 0.2, 0.78], [0.75, 0, -0.15, 0.82], [0.1, 0.85, -0.2, 0.7]];
    offsets.forEach(([ox, oy, oz, r], idx) => {
      const puff = addInk(new T.Mesh(new T.DodecahedronGeometry(r, 1), stdMat(leafCols[idx % 3], { roughness: 0.85 })), 1.04);
      puff.position.set(ox, oy, oz);
      crown.add(puff);
    });
    g.add(crown);
    scene.add(g);
    swayTrees.push({ crown, phase: seed * 1.7, amp: 0.055 });
    return g;
  }

  // Helper: Canvas sign / poster board
  function buildPosterBoard(w, h, bgHex, borderHex, lines, textHex = '#14121b') {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * (h / w));
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = borderHex; ctx.lineWidth = 18;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    ctx.fillStyle = textHex; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const step = c.height / (lines.length + 1);
    lines.forEach((ln, idx) => {
      ctx.font = `900 ${ln.size || 46}px system-ui, sans-serif`;
      ctx.fillStyle = ln.color || textHex;
      ctx.fillText(ln.text, c.width / 2, step * (idx + 1));
    });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const board = addInk(new T.Mesh(new T.BoxGeometry(w, h, 0.12), [
      stdMat(0x5b3b22), stdMat(0x5b3b22), stdMat(0x5b3b22), stdMat(0x5b3b22),
      new T.MeshStandardMaterial({ map: tex, roughness: 0.65 }), stdMat(0x5b3b22)
    ]), 1.03);
    return board;
  }

  // Helper: Rice Sack (Hero & stacked)
  function buildRiceSack(label = 'BIGAS', scale = 1.0) {
    const g = new T.Group();
    const body = addInk(new T.Mesh(new T.SphereGeometry(0.38, 14, 12), stdMat(0xd9c091, { map: texBurlap, roughness: 0.92 })), 1.05);
    body.scale.set(0.95, 1.32, 0.78);
    body.position.y = 0.45;
    g.add(body);
    const knot = addInk(new T.Mesh(new T.ConeGeometry(0.20, 0.24, 8), stdMat(0xcbb07f)), 1.06);
    knot.position.y = 0.98;
    knot.rotation.z = Math.PI;
    g.add(knot);
    const tie = new T.Mesh(new T.TorusGeometry(0.14, 0.035, 8, 16), stdMat(0x8e3a2d));
    tie.rotation.x = Math.PI / 2;
    tie.position.y = 0.88;
    g.add(tie);
    // Label patch
    const lc = document.createElement('canvas'); lc.width = 160; lc.height = 80;
    const lctx = lc.getContext('2d');
    lctx.fillStyle = '#d9c091'; lctx.fillRect(0, 0, 160, 80);
    lctx.strokeStyle = '#7c2d23'; lctx.lineWidth = 6; lctx.strokeRect(6, 6, 148, 68);
    lctx.fillStyle = '#7c2d23'; lctx.font = '900 36px system-ui, sans-serif';
    lctx.textAlign = 'center'; lctx.textBaseline = 'middle';
    lctx.fillText(label, 80, 42);
    const ltex = new T.CanvasTexture(lc); ltex.colorSpace = T.SRGBColorSpace;
    const patch = new T.Mesh(new T.PlaneGeometry(0.46, 0.23), new T.MeshBasicMaterial({ map: ltex }));
    patch.position.set(0, 0.48, 0.305);
    g.add(patch);
    g.scale.setScalar(scale);
    return g;
  }

  // Helper: 3D Comic Speech Bubble (animated via scale — NO .visible toggles!)
  function buildSpeechBubble(textLines, w = 1.85, h = 0.82, bg = '#fffef8', accent = '#14121b') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);
    ctx.fillStyle = bg; ctx.strokeStyle = accent; ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.roundRect(18, 14, 476, 186, 36);
    ctx.fill(); ctx.stroke();
    // Tail
    ctx.beginPath();
    ctx.moveTo(220, 198); ctx.lineTo(256, 246); ctx.lineTo(292, 198);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = bg; ctx.fillRect(216, 184, 80, 22);
    ctx.fillStyle = '#14121b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const step = 176 / (textLines.length + 1);
    textLines.forEach((ln, idx) => {
      ctx.font = `900 ${ln.size || 40}px system-ui, sans-serif`;
      ctx.fillStyle = ln.color || '#14121b';
      ctx.fillText(ln.text, 256, 20 + step * (idx + 1));
    });
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide })
    );
    mesh.scale.setScalar(0.0001);
    scene.add(mesh);
    return mesh;
  }

  // Helper: Floating 3D Callout Arrow + Label
  function buildCalloutArrow(label, colorHex = '#e63946') {
    const g = new T.Group();
    const c = document.createElement('canvas'); c.width = 420; c.height = 140;
    const ctx = c.getContext('2d');
    ctx.fillStyle = colorHex; ctx.strokeStyle = '#14121b'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(12, 12, 396, 92, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 38px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 210, 58);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const tag = new T.Mesh(new T.PlaneGeometry(2.3, 0.76), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide }));
    tag.position.y = 0.65;
    g.add(tag);
    const arrow = addInk(new T.Mesh(new T.ConeGeometry(0.18, 0.42, 6), new T.MeshBasicMaterial({ color: colorHex })), 1.08);
    arrow.rotation.z = Math.PI;
    arrow.position.y = 0.1;
    g.add(arrow);
    g.scale.setScalar(0.0001);
    scene.add(g);
    return g;
  }

  // Helper: Spinning Headline / Newspaper Insert Prop
  function buildHeadlineProp(title, sub) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 360;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f6ecd4'; ctx.fillRect(0, 0, 512, 360);
    ctx.strokeStyle = '#14121b'; ctx.lineWidth = 14; ctx.strokeRect(8, 8, 496, 344);
    ctx.fillStyle = '#b91c1c'; ctx.fillRect(24, 24, 464, 68);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 36px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('GAZETA DE MANILA • 1844', 256, 58);
    ctx.fillStyle = '#14121b'; ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillText(title, 256, 175);
    ctx.fillStyle = '#b91c1c'; ctx.font = '900 42px system-ui, sans-serif';
    ctx.fillText(sub, 256, 255);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const m = addInk(new T.Mesh(new T.BoxGeometry(1.75, 1.22, 0.06), new T.MeshBasicMaterial({ map: tex })), 1.02);
    m.scale.setScalar(0.0001);
    scene.add(m);
    return m;
  }

  // ══════════════════════════════════════════════════════════════════
  // ZONE 1 (x = -12 .. +4): TINDAHAN NI ALING ROSA & 1844 MANILA STREET
  // ══════════════════════════════════════════════════════════════════
  const z1 = new T.Group();
  scene.add(z1);

  // 1. Bahay na Bato Tindahan Facade
  const shopBase = addInk(new T.Mesh(new T.BoxGeometry(8.8, 3.6, 3.4), stdMat(0xf0e1c6, { map: texPlaster })), 1.015);
  shopBase.position.set(-2.0, 1.8, -4.4);
  z1.add(shopBase);
  const shopUpper = addInk(new T.Mesh(new T.BoxGeometry(9.2, 2.8, 3.8), stdMat(0x7d4f2c, { map: texWoodWall })), 1.015);
  shopUpper.position.set(-2.0, 4.9, -4.2);
  z1.add(shopUpper);
  const shopRoof = addInk(new T.Mesh(new T.ConeGeometry(7.2, 2.1, 4), stdMat(0xa8432b)), 1.02);
  shopRoof.rotation.y = Math.PI / 4;
  shopRoof.scale.set(1.25, 1, 0.72);
  shopRoof.position.set(-2.0, 7.2, -4.2);
  z1.add(shopRoof);

  // Capiz windows on upper floor
  for (const wx of [-4.6, -2.0, 0.6]) {
    const win = addInk(new T.Mesh(new T.BoxGeometry(1.5, 1.4, 0.14), stdMat(0xfbf5dc, { emissive: 0xffe49e, emissiveIntensity: 0.2 })), 1.04);
    win.position.set(wx, 4.9, -2.28);
    z1.add(win);
  }

  // 2. Striped Awning + Store Signboard
  for (let i = 0; i < 8; i++) {
    const stripe = addInk(new T.Mesh(new T.BoxGeometry(0.95, 0.12, 2.1), stdMat(i % 2 === 0 ? 0xc8372d : 0xfaf3e0)), 1.03);
    stripe.position.set(-5.3 + i * 0.95, 3.35, -1.75);
    stripe.rotation.x = 0.28;
    z1.add(stripe);
  }
  const shopSign = buildPosterBoard(4.6, 0.95, '#f6e7c1', '#5a361b', [
    { text: 'TINDAHAN NI ALING ROSA', size: 32, color: '#6b1d14' },
    { text: 'MAYROONG BIGAS • 1844', size: 22, color: '#2b241d' }
  ]);
  shopSign.position.set(-2.0, 3.95, -2.2);
  z1.add(shopSign);

  // 3. Wooden Serving Counter (y = 0.90m, z = -1.35) — TRUE DEPTH OCCLUSION for Aling Rosa!
  const counter = addInk(new T.Mesh(new T.BoxGeometry(5.2, 0.95, 0.85), stdMat(0x8d5b32, { map: texWoodWall })), 1.02);
  counter.position.set(-2.0, 0.475, -1.35);
  z1.add(counter);
  const counterTop = addInk(new T.Mesh(new T.BoxGeometry(5.45, 0.10, 1.0), stdMat(0xb87f4b)), 1.03);
  counterTop.position.set(-2.0, 0.98, -1.35);
  z1.add(counterTop);

  // 4. Stacked Rice Sacks around Tindahan
  [[-4.2, 0, -1.1, 0.95], [-4.8, 0, -0.5, 0.9], [-4.3, 0.82, -1.0, 0.85], [0.4, 0, -1.1, 0.95], [1.1, 0, -0.8, 0.9]].forEach(([sx, sy, sz, sc]) => {
    const s = buildRiceSack('BIGAS', sc);
    s.position.set(sx, sy, sz);
    z1.add(s);
  });

  // 5. Wooden Spoked Cart (kalesa/pushcart)
  const cartGroup = new T.Group();
  cartGroup.position.set(-7.6, 0, -0.8);
  cartGroup.rotation.y = 0.25;
  const cartBed = addInk(new T.Mesh(new T.BoxGeometry(2.1, 0.72, 1.35), stdMat(0x8a562d)), 1.03);
  cartBed.position.y = 0.85;
  cartGroup.add(cartBed);
  for (const wz of [-0.72, 0.72]) {
    const wheel = addInk(new T.Mesh(new T.TorusGeometry(0.48, 0.07, 8, 16), stdMat(0x4c2f19)), 1.06);
    wheel.position.set(0, 0.5, wz);
    cartGroup.add(wheel);
  }
  const cartSack = buildRiceSack('BIGAS', 0.85);
  cartSack.position.set(0.2, 1.15, 0);
  cartGroup.add(cartSack);
  z1.add(cartGroup);

  // 6. Clay Banga Jars & Woven Baskets
  for (const [bx, bz, r] of [[-5.6, -2.0, 0.34], [-6.1, -1.5, 0.28], [1.9, -1.6, 0.36]]) {
    const jar = addInk(new T.Mesh(new T.SphereGeometry(r, 12, 10), stdMat(0xb65d38)), 1.05);
    jar.position.set(bx, r * 0.95, bz);
    z1.add(jar);
  }

  // 7. Chalkboard Price Menu
  const chalkMenu = buildPosterBoard(1.25, 1.55, '#26342c', '#6e472b', [
    { text: 'PRESYO', size: 42, color: '#f7e49e' },
    { text: '1 SAKO:', size: 34, color: '#ffffff' },
    { text: '2 REALES', size: 36, color: '#9ef0a8' },
    { text: 'BAWAL UTANG!', size: 28, color: '#ff8787' }
  ]);
  chalkMenu.position.set(1.55, 1.05, -1.55);
  chalkMenu.rotation.y = -0.32;
  z1.add(chalkMenu);

  // 8. Hanging Store Lantern (glowLamp)
  const storeLamp = glowLamp ? glowLamp(scene, [-2.0, 3.05, -0.75], { color: 0xffd17a, bulbRadius: 0.16, intensity: 1.4 }) : null;

  // 9. Foreground DOF Prop (wooden barrel + post near lens)
  const fgBarrel = addInk(new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 0.95, 12), stdMat(0x7c4b27)), 1.04);
  fgBarrel.position.set(-4.6, 0.475, 3.8);
  z1.add(fgBarrel);
  const fgPost = addInk(new T.Mesh(new T.CylinderGeometry(0.11, 0.12, 1.5, 8), stdMat(0x5c391f)), 1.05);
  fgPost.position.set(1.6, 0.75, 3.9);
  z1.add(fgPost);

  // 10. Swaying Trees around Manila Plaza
  buildTree(-9.8, -5.2, 1.25, 1);
  buildTree(4.6, -5.8, 1.15, 2);
  buildTree(8.5, -4.5, 1.3, 3);

  // 11. Street Stone Curb & Lamp Post
  const curb = addInk(new T.Mesh(new T.BoxGeometry(18, 0.18, 0.45), stdMat(0x9c968b)), 1.02);
  curb.position.set(-2, 0.09, -0.2);
  z1.add(curb);

  // 12. Sunbeam Light Shaft over Tindahan
  if (lightShaft) {
    lightShaft(scene, [-1.5, 6.2, -0.8], [-1.5, 0.0, -0.2], { color: 0xfff0c2, topRadius: 0.6, bottomRadius: 2.2, opacity: 0.12 });
  }

  // 13. Wooden Ledger Book on Counter
  const counterLedger = addInk(new T.Mesh(new T.BoxGeometry(0.55, 0.08, 0.42), stdMat(0x7a2424)), 1.05);
  counterLedger.position.set(-1.1, 1.06, -1.25);
  counterLedger.rotation.y = 0.2;
  z1.add(counterLedger);

  // ══════════════════════════════════════════════════════════════════
  // ZONE 2 (x = +14 .. +28): BAHAY NI PEDRO (INTERIOR + FRONT DOOR)
  // ══════════════════════════════════════════════════════════════════
  const z2 = new T.Group();
  scene.add(z2);

  // 1. Timber Floor & Walls with Trim
  const houseFloor = new T.Mesh(new T.BoxGeometry(12.5, 0.12, 9.5), stdMat(0x8c5b34, { map: texWoodWall }));
  houseFloor.position.set(20.0, 0.06, -1.0);
  houseFloor.receiveShadow = true;
  z2.add(houseFloor);

  const backWall = addInk(new T.Mesh(new T.BoxGeometry(12.5, 5.2, 0.28), stdMat(0xe9d8b8, { map: texPlaster })), 1.01);
  backWall.position.set(20.0, 2.6, -4.6);
  z2.add(backWall);

  // Wall trim baseboard & beams
  const baseboard = addInk(new T.Mesh(new T.BoxGeometry(12.5, 0.35, 0.36), stdMat(0x5b391e)), 1.02);
  baseboard.position.set(20.0, 0.25, -4.5);
  z2.add(baseboard);
  for (const bx of [15.5, 20.0, 24.5]) {
    const beam = addInk(new T.Mesh(new T.BoxGeometry(0.28, 5.2, 0.36), stdMat(0x6b4425)), 1.03);
    beam.position.set(bx, 2.6, -4.45);
    z2.add(beam);
  }

  // Left interior wall + Capiz Window
  const leftWall = addInk(new T.Mesh(new T.BoxGeometry(0.28, 5.2, 9.0), stdMat(0xdfcca8, { map: texPlaster })), 1.01);
  leftWall.position.set(13.9, 2.6, -0.5);
  z2.add(leftWall);

  const capizWin = addInk(new T.Mesh(new T.BoxGeometry(2.4, 1.8, 0.18), stdMat(0xfff4cf, { emissive: 0xffe49c, emissiveIntensity: 0.35 })), 1.03);
  capizWin.position.set(17.5, 2.75, -4.42);
  z2.add(capizWin);

  // 2. Bamboo Papag Bed + Pillow + Blanket (for sleeping & waking beat)
  const bedFrame = addInk(new T.Mesh(new T.BoxGeometry(2.5, 0.45, 1.45), stdMat(0xa87c45)), 1.03);
  bedFrame.position.set(16.6, 0.35, -2.5);
  z2.add(bedFrame);
  const pillow = addInk(new T.Mesh(new T.BoxGeometry(0.62, 0.22, 0.85), stdMat(0xfaf8f2)), 1.05);
  pillow.position.set(15.75, 0.68, -2.5);
  z2.add(pillow);
  const blanket = addInk(new T.Mesh(new T.BoxGeometry(1.55, 0.18, 1.38), stdMat(0x3a7ca5)), 1.04);
  blanket.position.set(16.95, 0.66, -2.5);
  z2.add(blanket);

  // 3. GIANT 1844 WALL CALENDAR (Dynamic CanvasTexture that flips DEC 30 -> JAN 1!)
  const calCanvas = document.createElement('canvas'); calCanvas.width = 512; calCanvas.height = 512;
  const calCtx = calCanvas.getContext('2d');
  const calTex = new T.CanvasTexture(calCanvas); calTex.colorSpace = T.SRGBColorSpace;
  let lastCalState = '';
  function drawWallCalendar(state) {
    if (state === lastCalState) return;
    lastCalState = state;
    calCtx.fillStyle = '#fffdf5'; calCtx.fillRect(0, 0, 512, 512);
    calCtx.strokeStyle = '#14121b'; calCtx.lineWidth = 18; calCtx.strokeRect(10, 10, 492, 492);
    if (state === 'dec30') {
      calCtx.fillStyle = '#b91c1c'; calCtx.fillRect(19, 19, 474, 118);
      calCtx.fillStyle = '#ffffff'; calCtx.font = '900 48px system-ui, sans-serif';
      calCtx.textAlign = 'center'; calCtx.fillText('DISYEMBRE 1844', 256, 94);
      calCtx.fillStyle = '#14121b'; calCtx.font = '900 190px system-ui, sans-serif';
      calCtx.fillText('30', 256, 330);
      calCtx.fillStyle = '#555'; calCtx.font = '900 42px system-ui, sans-serif';
      calCtx.fillText('LUNES', 256, 445);
    } else if (state === 'jan1') {
      calCtx.fillStyle = '#15803d'; calCtx.fillRect(19, 19, 474, 118);
      calCtx.fillStyle = '#ffffff'; calCtx.font = '900 50px system-ui, sans-serif';
      calCtx.textAlign = 'center'; calCtx.fillText('ENERO 1845!', 256, 94);
      calCtx.fillStyle = '#b91c1c'; calCtx.font = '900 190px system-ui, sans-serif';
      calCtx.fillText('1', 256, 330);
      calCtx.fillStyle = '#15803d'; calCtx.font = '900 38px system-ui, sans-serif';
      calCtx.fillText('MIYERKULES • NEW YEAR!', 256, 445);
    }
    calTex.needsUpdate = true;
  }
  drawWallCalendar('dec30');
  const wallCal = addInk(new T.Mesh(new T.BoxGeometry(2.15, 2.15, 0.14), [
    stdMat(0x3a2a1d), stdMat(0x3a2a1d), stdMat(0x3a2a1d), stdMat(0x3a2a1d),
    new T.MeshStandardMaterial({ map: calTex, roughness: 0.6 }), stdMat(0x3a2a1d)
  ]), 1.03);
  wallCal.position.set(20.6, 2.75, -4.38);
  z2.add(wallCal);

  // 4. Dining Table + Stools + Clay Palayok Pot + Steaming Rice Bowl
  const diningTable = addInk(new T.Mesh(new T.BoxGeometry(2.6, 0.12, 1.35), stdMat(0x9c6638)), 1.03);
  diningTable.position.set(20.6, 0.88, -1.6);
  z2.add(diningTable);
  for (const [lx, lz] of [[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]]) {
    const leg = addInk(new T.Mesh(new T.BoxGeometry(0.14, 0.84, 0.14), stdMat(0x6d4524)), 1.04);
    leg.position.set(20.6 + lx, 0.42, -1.6 + lz);
    z2.add(leg);
  }
  const stool = addInk(new T.Mesh(new T.CylinderGeometry(0.28, 0.30, 0.52, 10), stdMat(0x7c4e28)), 1.04);
  stool.position.set(19.0, 0.26, -1.6);
  z2.add(stool);

  // Clay palayok & rice bowl
  const palayok = addInk(new T.Mesh(new T.SphereGeometry(0.28, 12, 10), stdMat(0xa6492a)), 1.05);
  palayok.scale.set(1, 0.82, 1);
  palayok.position.set(20.1, 1.12, -1.7);
  z2.add(palayok);
  const riceBowl = addInk(new T.Mesh(new T.CylinderGeometry(0.22, 0.14, 0.16, 12), stdMat(0xf8f5eb)), 1.06);
  riceBowl.position.set(20.9, 1.02, -1.45);
  z2.add(riceBowl);
  const riceMound = new T.Mesh(new T.SphereGeometry(0.18, 10, 8), stdMat(0xffffff));
  riceMound.scale.set(1, 0.55, 1);
  riceMound.position.set(20.9, 1.10, -1.45);
  z2.add(riceMound);

  // Continuous rising steam puffs over palayok (living motion!)
  const steamPuffs = [];
  const steamMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const sp = new T.Mesh(new T.SphereGeometry(0.12 + (i % 3) * 0.04, 8, 8), steamMat.clone());
    sp.position.set(20.1, 1.35 + i * 0.25, -1.7);
    z2.add(sp);
    steamPuffs.push({ m: sp, phase: i * 1.1 });
  }

  // 5. Swinging Wooden Front Door (Hinged at x = 25.2, z = -2.2)
  const doorFrame = addInk(new T.Mesh(new T.BoxGeometry(0.35, 3.4, 1.85), stdMat(0x523218)), 1.02);
  doorFrame.position.set(25.4, 1.7, -2.1);
  z2.add(doorFrame);
  const doorPivot = new T.Group();
  doorPivot.position.set(25.25, 0, -2.9);
  const doorLeaf = addInk(new T.Mesh(new T.BoxGeometry(0.14, 3.1, 1.55), stdMat(0x8b572d)), 1.03);
  doorLeaf.position.set(0, 1.55, 0.78);
  doorPivot.add(doorLeaf);
  const doorKnob = addInk(new T.Mesh(new T.SphereGeometry(0.08, 8, 8), stdMat(0xf0c14b, { metalness: 0.6 })), 1.08);
  doorKnob.position.set(-0.1, 1.45, 1.35);
  doorPivot.add(doorKnob);
  z2.add(doorPivot);

  // 6. Pedro's Rice Sack in Corner + Kitchen Shelf + Hanging Oil Lamp
  const houseSack = buildRiceSack('BIGAS', 0.95);
  houseSack.position.set(23.2, 0.12, -3.6);
  z2.add(houseSack);
  const wallShelf = addInk(new T.Mesh(new T.BoxGeometry(2.2, 0.12, 0.42), stdMat(0x7c4e28)), 1.04);
  wallShelf.position.set(23.3, 2.2, -4.3);
  z2.add(wallShelf);
  for (let i = 0; i < 3; i++) {
    const pot = addInk(new T.Mesh(new T.CylinderGeometry(0.14, 0.12, 0.26, 8), stdMat(i === 1 ? 0xc85232 : 0xd4a36a)), 1.05);
    pot.position.set(22.6 + i * 0.65, 2.38, -4.25);
    z2.add(pot);
  }
  const houseLamp = glowLamp ? glowLamp(scene, [20.5, 4.1, -1.6], { color: 0xffcc6e, bulbRadius: 0.16, intensity: 1.5 }) : null;

  // 7. Foreground DOF Timber Beam in Zone 2
  const fgBeam2 = addInk(new T.Mesh(new T.BoxGeometry(0.32, 4.8, 0.32), stdMat(0x523218)), 1.03);
  fgBeam2.position.set(14.4, 2.4, 2.4);
  z2.add(fgBeam2);

  // ══════════════════════════════════════════════════════════════════
  // ZONE 3 (x = +34 .. +48): PALACIO DEL GOBERNADOR (1844 CALENDAR)
  // ══════════════════════════════════════════════════════════════════
  const z3 = new T.Group();
  scene.add(z3);

  // 1. Marble Palace Floor & Colonial Stone Arch Wall
  const palaceFloor = new T.Mesh(new T.BoxGeometry(14, 0.14, 10), stdMat(0xe7dfd0, { map: texMarble, roughness: 0.55 }));
  palaceFloor.position.set(40.5, 0.07, -1.0);
  palaceFloor.receiveShadow = true;
  z3.add(palaceFloor);

  const palaceWall = addInk(new T.Mesh(new T.BoxGeometry(14, 5.8, 0.32), stdMat(0xefe5cf, { map: texPlaster })), 1.01);
  palaceWall.position.set(40.5, 2.9, -4.8);
  z3.add(palaceWall);

  // 2. Colonial Pillars & Swaying Red-Gold Banners
  const banners = [];
  for (const px of [35.5, 38.5, 42.5, 45.5]) {
    const col = addInk(new T.Mesh(new T.CylinderGeometry(0.34, 0.38, 5.4, 12), stdMat(0xd9ccb2)), 1.03);
    col.position.set(px, 2.7, -4.3);
    z3.add(col);
  }
  for (const bx of [37.0, 44.0]) {
    const banner = addInk(new T.Mesh(new T.BoxGeometry(0.95, 2.6, 0.08), stdMat(0xa61d24)), 1.03);
    banner.position.set(bx, 3.6, -4.5);
    z3.add(banner);
    banners.push({ m: banner, phase: bx });
  }

  // 3. Ornate Governor's Desk (y = 0.92m, TRUE DEPTH OCCLUSION!)
  const govDesk = addInk(new T.Mesh(new T.BoxGeometry(4.2, 0.95, 1.1), stdMat(0x5c301c, { map: texWoodWall })), 1.02);
  govDesk.position.set(40.5, 0.52, -1.4);
  z3.add(govDesk);
  const deskTrim = addInk(new T.Mesh(new T.BoxGeometry(4.4, 0.10, 1.25), stdMat(0xd4a243, { metalness: 0.4 })), 1.03);
  deskTrim.position.set(40.5, 1.02, -1.4);
  z3.add(deskTrim);

  // Stack of law books + quill + scroll on desk
  for (let i = 0; i < 3; i++) {
    const bk = addInk(new T.Mesh(new T.BoxGeometry(0.52, 0.14, 0.38), stdMat(i === 1 ? 0x1e3a5f : 0x7a1c1c)), 1.05);
    bk.position.set(38.9, 1.14 + i * 0.14, -1.35);
    bk.rotation.y = (i - 1) * 0.12;
    z3.add(bk);
  }
  const scrollMesh = addInk(new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.72, 10), stdMat(0xf7ebd0)), 1.06);
  scrollMesh.rotation.z = Math.PI / 2;
  scrollMesh.position.set(40.6, 1.15, -1.2);
  z3.add(scrollMesh);

  // 4. Giant Rotating 3D Asia-Philippines Globe
  const globeCanvas = document.createElement('canvas'); globeCanvas.width = 512; globeCanvas.height = 256;
  const gctx = globeCanvas.getContext('2d');
  gctx.fillStyle = '#3b82c4'; gctx.fillRect(0, 0, 512, 256);
  // Stylized Asia + Philippines landmass
  gctx.fillStyle = '#6db365'; gctx.strokeStyle = '#14121b'; gctx.lineWidth = 4;
  gctx.beginPath(); gctx.ellipse(210, 95, 105, 58, -0.1, 0, Math.PI * 2); gctx.fill(); gctx.stroke();
  gctx.beginPath(); gctx.ellipse(340, 168, 52, 32, 0.2, 0, Math.PI * 2); gctx.fill(); gctx.stroke();
  // Highlighted Philippines archipelago in bright gold/red!
  gctx.fillStyle = '#facc15';
  gctx.beginPath(); gctx.ellipse(278, 134, 16, 26, -0.15, 0, Math.PI * 2); gctx.fill(); gctx.stroke();
  // International Date Line dashed red curve
  gctx.strokeStyle = '#ef4444'; gctx.lineWidth = 6; gctx.setLineDash([12, 8]);
  gctx.beginPath(); gctx.moveTo(312, 0); gctx.lineTo(312, 256); gctx.stroke();
  const globeTex = new T.CanvasTexture(globeCanvas); globeTex.colorSpace = T.SRGBColorSpace;
  const globeGroup = new T.Group();
  globeGroup.position.set(37.6, 1.95, -2.0);
  const globeSphere = addInk(new T.Mesh(new T.SphereGeometry(0.88, 22, 16), stdMat(0xffffff, { map: globeTex, roughness: 0.45 })), 1.03);
  globeGroup.add(globeSphere);
  const globeStand = addInk(new T.Mesh(new T.CylinderGeometry(0.14, 0.42, 1.1, 10), stdMat(0xc89b3c, { metalness: 0.4 })), 1.04);
  globeStand.position.y = -1.35;
  globeGroup.add(globeStand);
  z3.add(globeGroup);

  // 5. Giant Royal 1844 Calendar Easel (with animated Red X slashing DEC 31!)
  const royalCalCanvas = document.createElement('canvas'); royalCalCanvas.width = 512; royalCalCanvas.height = 384;
  const rcCtx = royalCalCanvas.getContext('2d');
  const royalCalTex = new T.CanvasTexture(royalCalCanvas); royalCalTex.colorSpace = T.SRGBColorSpace;
  let lastSlash = -1;
  function drawRoyalCal(slashAmt) {
    const q = Math.round(slashAmt * 10);
    if (q === lastSlash) return;
    lastSlash = q;
    rcCtx.fillStyle = '#fffcf2'; rcCtx.fillRect(0, 0, 512, 384);
    rcCtx.strokeStyle = '#14121b'; rcCtx.lineWidth = 14; rcCtx.strokeRect(8, 8, 496, 368);
    rcCtx.fillStyle = '#1e355e'; rcCtx.fillRect(15, 15, 482, 74);
    rcCtx.fillStyle = '#facc15'; rcCtx.font = '900 34px system-ui, sans-serif';
    rcCtx.textAlign = 'center'; rcCtx.fillText('KALENDARYO • 1844 → 1845', 256, 62);
    // 3 boxes: DEC 30 | DEC 31 | JAN 1
    const boxes = [
      { x: 24, label: 'DIS 30', sub: 'LUNES', bg: '#e2e8f0' },
      { x: 182, label: 'DIS 31', sub: 'MARTES', bg: '#fee2e2' },
      { x: 340, label: 'ENE 1', sub: 'MIYER.', bg: '#dcfce7' }
    ];
    boxes.forEach((b) => {
      rcCtx.fillStyle = b.bg; rcCtx.fillRect(b.x, 112, 148, 224);
      rcCtx.strokeStyle = '#14121b'; rcCtx.lineWidth = 6; rcCtx.strokeRect(b.x, 112, 148, 224);
      rcCtx.fillStyle = '#14121b'; rcCtx.font = '900 40px system-ui, sans-serif';
      rcCtx.fillText(b.label, b.x + 74, 210);
      rcCtx.font = '800 24px system-ui, sans-serif';
      rcCtx.fillText(b.sub, b.x + 74, 285);
    });
    // Animated giant red X crossing out DIS 31
    if (slashAmt > 0.02) {
      rcCtx.strokeStyle = '#dc2626'; rcCtx.lineWidth = 22; rcCtx.lineCap = 'round';
      const s1 = clamp01(slashAmt * 2);
      rcCtx.beginPath();
      rcCtx.moveTo(196, 128);
      rcCtx.lineTo(mix(196, 316, s1), mix(128, 322, s1));
      rcCtx.stroke();
      if (slashAmt > 0.5) {
        const s2 = clamp01((slashAmt - 0.5) * 2);
        rcCtx.beginPath();
        rcCtx.moveTo(316, 128);
        rcCtx.lineTo(mix(316, 196, s2), mix(128, 322, s2));
        rcCtx.stroke();
      }
    }
    royalCalTex.needsUpdate = true;
  }
  drawRoyalCal(0);
  const royalCalBoard = addInk(new T.Mesh(new T.BoxGeometry(3.2, 2.4, 0.14), [
    stdMat(0x523218), stdMat(0x523218), stdMat(0x523218), stdMat(0x523218),
    new T.MeshStandardMaterial({ map: royalCalTex, roughness: 0.55 }), stdMat(0x523218)
  ]), 1.03);
  royalCalBoard.position.set(43.2, 2.45, -2.6);
  royalCalBoard.rotation.y = -0.22;
  z3.add(royalCalBoard);

  // 6. Candelabra glowLamps + Foreground DOF Balustrade
  if (glowLamp) {
    glowLamp(scene, [38.6, 2.8, -3.5], { color: 0xffd782, bulbRadius: 0.15, intensity: 1.4 });
    glowLamp(scene, [42.6, 2.8, -3.5], { color: 0xffd782, bulbRadius: 0.15, intensity: 1.4 });
  }
  const fgBaluster = addInk(new T.Mesh(new T.BoxGeometry(0.45, 1.35, 0.45), stdMat(0xd6cab0)), 1.04);
  fgBaluster.position.set(38.2, 0.68, 3.6);
  z3.add(fgBaluster);

  // ══════════════════════════════════════════════════════════════════
  // CHARACTERS (pillActor + CHAR_RATIOS + Custom 3D Wardrobe Accessories)
  // ══════════════════════════════════════════════════════════════════
  // 1. PEDRO (Camisa de chino + Salakot straw hat)
  const pedro = pillActor(scene, {
    ink: 0x14121b, skin: 0xf4cfb0, shirt: 0xf5ebd6, accent: 0x7a4e2b,
    scale: CHAR_RATIOS.adult, outlineScale: 1.06, hair: true, buttons: true
  });
  const salakot = addInk(new T.Mesh(new T.ConeGeometry(0.48, 0.24, 12), stdMat(0xd9a84e)), 1.06);
  salakot.position.set(0, 0.34, 0);
  pedro.head.add(salakot);

  // 2. ALING ROSA (Terracotta Baro't Saya + Hair Bun + Wooden Listahan Clipboard)
  const rosa = pillActor(scene, {
    ink: 0x14121b, skin: 0xf0c7a4, shirt: 0xc93b4b, accent: 0xf5ebd6,
    scale: CHAR_RATIOS.elder * 1.06, outlineScale: 1.06, hair: true
  });
  const rosaBun = addInk(new T.Mesh(new T.SphereGeometry(0.16, 10, 8), stdMat(0x231d28)), 1.08);
  rosaBun.position.set(0, 0.28, -0.24);
  rosa.head.add(rosaBun);
  // Listahan ng Utang clipboard attached to Aling Rosa's right hand
  const listahan = buildPosterBoard(0.42, 0.56, '#fff8dc', '#5b391e', [
    { text: 'UTANG', size: 62, color: '#b91c1c' },
    { text: 'PEDRO:', size: 46, color: '#14121b' },
    { text: '1 SAKO!', size: 48, color: '#b91c1c' }
  ]);
  listahan.position.set(0.08, -0.26, 0.22);
  listahan.rotation.x = -0.35;
  rosa.armR.add(listahan);

  // 3. GOBERNADOR HENERAL NARCISO CLAVERÍA (Tall, Navy Uniform + Gold Sash + Bicorne Hat)
  const gov = pillActor(scene, {
    ink: 0x14121b, skin: 0xf7d8bc, shirt: 0x1e355e, accent: 0xe6b83a,
    scale: CHAR_RATIOS.tall, outlineScale: 1.055, bowtie: true, buttons: true, hair: false
  });
  const bicorne = addInk(new T.Mesh(new T.BoxGeometry(0.76, 0.28, 0.34), stdMat(0x1b1d2b)), 1.06);
  bicorne.position.set(0, 0.34, 0);
  gov.head.add(bicorne);
  const hatGold = new T.Mesh(new T.BoxGeometry(0.80, 0.06, 0.38), stdMat(0xf0c14b, { metalness: 0.5 }));
  hatGold.position.set(0, 0.23, 0);
  gov.head.add(hatGold);

  // 4. TAUMBAYAN (2 Villagers on Manila Street reacting to the missing Dec 31!)
  const villager1 = pillActor(scene, {
    ink: 0x14121b, skin: 0xeec4a0, shirt: 0x3b8266, accent: 0xe5c07b,
    scale: CHAR_RATIOS.adult * 0.96, outlineScale: 1.06, hair: true
  });
  const villager2 = pillActor(scene, {
    ink: 0x14121b, skin: 0xf4cfb0, shirt: 0x456990, accent: 0xf4e4c1,
    scale: CHAR_RATIOS.kid * 1.18, outlineScale: 1.06, hair: true
  });

  // Hero Rice Sack that moves dynamically between counter -> Pedro's hands -> Pedro's house
  const heroSack = buildRiceSack('BIGAS', 0.78);
  scene.add(heroSack);

  // ══════════════════════════════════════════════════════════════════
  // 3D SPEECH BUBBLES, CALLOUT ARROWS & HEADLINE PROPS
  // ══════════════════════════════════════════════════════════════════
  const bblPedro1 = buildSpeechBubble([
    { text: 'PAUTANG PO NG', size: 36, color: '#14121b' },
    { text: '1 SAKONG BIGAS!', size: 42, color: '#b91c1c' }
  ]);
  const bblPedro2 = buildSpeechBubble([
    { text: 'BAYAD AKO SA', size: 36, color: '#14121b' },
    { text: 'DISYEMBRE 31!', size: 44, color: '#15803d' }
  ]);
  const bblRosa1 = buildSpeechBubble([
    { text: 'INABOT NG', size: 36, color: '#14121b' },
    { text: 'DALAWANG PASKO!', size: 38, color: '#b91c1c' }
  ]);
  const bblPedro3 = buildSpeechBubble([
    { text: 'ISULAT NIYO PA', size: 38, color: '#14121b' },
    { text: 'SA PAPEL!', size: 46, color: '#1d4ed8' }
  ]);
  const bblTown = buildSpeechBubble([
    { text: 'MIYERKULES NA?!', size: 42, color: '#b91c1c' },
    { text: 'BAGONG TAON AGAD?!', size: 34, color: '#14121b' }
  ]);
  const bblRosaEnd = buildSpeechBubble([
    { text: 'PETSA LANG BINURA!', size: 36, color: '#b91c1c' },
    { text: 'UTANG MO, NANDITO PA!', size: 34, color: '#14121b' }
  ], 2.15, 0.92);

  const arrowDec31 = buildCalloutArrow('DISYEMBRE 31?!', '#dc2626');
  const arrowAsia = buildCalloutArrow('PILIPINAS: -1 ARAW', '#d97706');
  const arrowNoDay = buildCalloutArrow('WALANG DIS. 31!', '#dc2626');

  const headlineDecree = buildHeadlineProp('BINURA ANG DIS. 31!', 'DIS. 30 → ENERO 1');

  // Helper to smoothly pop any 3D annotation with spring overshoot (ZERO .visible toggles!)
  function popProp(mesh, t, tStart, tEnd, pos, rotY = 0, targetScale = 1.0) {
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.y = rotY;
    let s = 0.0001;
    if (t >= tStart && t <= tEnd) {
      const uIn = clamp01((t - tStart) / 0.22);
      const enter = backOut ? backOut(uIn) : smootherstep(uIn);
      const exit = t > tEnd - 0.18 ? smootherstep((tEnd - t) / 0.18) : 1;
      s = Math.max(0.0001, enter * exit * targetScale);
    }
    mesh.scale.setScalar(s);
  }

  // ══════════════════════════════════════════════════════════════════
  // 2-FRAME-EARLY (-2/60s) BOLD 1-3 WORD TAGALOG CAPTIONS
  // ══════════════════════════════════════════════════════════════════
  const CAPTIONS = [
    [0.0, 1.4, "NANGUTANG SIYA"],
    [1.4, 3.1, "ISANG SAKONG BIGAS"],
    [3.1, 4.9, "PINILING ARAW"],
    [4.9, 6.2, "HINDI KAILANMAN"],
    [6.2, 7.7, "DARATING!"],
    [8.6, 10.4, "LUNES SA MAYNILA"],
    [10.4, 13.1, "TINDAHAN NI ALING ROSA"],
    [13.4, 15.6, "PAUTANG PO NG BIGAS"],
    [15.6, 18.6, "BAYAD SA DIS. 31!"],
    [19.1, 21.0, "NAPATAAS ANG KILAY"],
    [21.3, 23.1, "BUKAS NA 'YUN AH!"],
    [23.1, 25.4, "DALAWANG PASKO NA!"],
    [25.8, 27.8, "KUMPIYANSANG NGUMITI"],
    [28.1, 29.5, "ISULAT SA PAPEL!"],
    [29.8, 32.6, "IBINIGAY ANG BIGAS"],
    [33.3, 36.2, "MAHIMBING NA NATULOG"],
    [36.5, 38.4, "PAGKAGISING NIYA..."],
    [38.4, 40.2, "NAGULAT ANG BAYAN!"],
    [40.4, 43.3, "LUNES → MIYERKULES?!"],
    [43.3, 46.8, "BAGONG TAON AGAD!"],
    [47.3, 49.0, "PAANO NANGYARI 'YUN?"],
    [49.5, 52.8, "PANAHON NG KASTILA"],
    [52.8, 56.9, "NAHULI NG 1 ARAW"],
    [57.2, 60.2, "NOONG TAONG 1844"],
    [60.5, 63.2, "GOBERNADOR HENERAL"],
    [63.2, 65.8, "BINURA ANG 1 ARAW!"],
    [66.0, 69.6, "DIS. 30 → ENERO 1!"],
    [69.9, 72.4, "HINDI DUMATING"],
    [72.4, 74.8, "ANG DISYEMBRE 31!"],
    [75.4, 78.2, "TUWANG-TUWANG NAGSAING"],
    [78.5, 80.5, "BAGO MAKASUBO..."],
    [80.5, 82.1, "MAY KUMATOK!"],
    [82.3, 84.9, "SI ALING ROSA!"],
    [85.2, 87.8, "BINURA ANG PETSA..."],
    [87.8, 91.09, "UTANG MO, AKO MAGBUBURA!"]
  ];

  // Pre-rendered subtle comic paper grain tile (deterministic!)
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 128; grainCanvas.height = 128;
  const gCtx = grainCanvas.getContext('2d');
  const gImg = gCtx.createImageData(128, 128);
  const rngGrain = makeRng(4242);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = 115 + Math.floor(rngGrain() * 35);
    gImg.data[i] = v; gImg.data[i + 1] = v - 4; gImg.data[i + 2] = v - 10;
    gImg.data[i + 3] = 14;
  }
  gCtx.putImageData(gImg, 0, 0);
  const grainPattern = outCtx.createPattern(grainCanvas, 'repeat');

  // ══════════════════════════════════════════════════════════════════
  // CAMERA SHOT SCHEDULE (2-3s Cut Cadence, Whip-Pans, Crane-Downs, Push-Ins)
  // ══════════════════════════════════════════════════════════════════
  // Each shot: [t0, t1, posStart, posEnd, tgtStart, tgtEnd, fovStart, fovEnd, whipIn]
  const SHOTS = [
    // Hook 0.0 - 3.2: Crane-down orbital reveal of 1844 Manila & Pedro hefting rice sack
    [0.0, 3.2, [-5.6, 5.4, 9.2], [-1.4, 2.5, 6.2], [-2.0, 1.5, -1.0], [-1.8, 1.4, -0.6], 48, 44, false],
    // Hook 3.2 - 7.8: Punch-in on Pedro's smug grin + DISYEMBRE 31?! callout
    [3.2, 7.8, [-0.4, 2.1, 4.9], [-2.6, 2.0, 4.5], [-1.8, 1.55, -0.2], [-1.8, 1.65, -0.2], 45, 42, true],
    // 7.8 - 13.2: Wide tracking dolly as Pedro walks into Tindahan ni Aling Rosa
    [7.8, 13.2, [-8.0, 2.7, 6.8], [-2.2, 2.3, 5.8], [-5.2, 1.35, -0.8], [-2.0, 1.4, -1.1], 48, 45, true],
    // 13.2 - 18.8: 2-shot of Pedro asking Aling Rosa at counter
    [13.2, 18.8, [0.9, 2.25, 5.0], [-0.2, 2.1, 4.5], [-1.9, 1.55, -1.1], [-1.9, 1.6, -1.1], 46, 43, false],
    // 18.8 - 25.5: Telephoto punch-in on Aling Rosa behind counter (true depth occlusion!)
    [18.8, 25.5, [-3.1, 2.1, 3.8], [-1.5, 2.05, 3.4], [-2.1, 1.55, -1.9], [-2.1, 1.6, -1.9], 44, 41, true],
    // 25.5 - 29.7: Snap cut to Pedro's smug grin + "ISULAT SA PAPEL!"
    [25.5, 29.7, [-0.2, 2.1, 4.4], [-1.8, 2.0, 3.8], [-1.6, 1.55, -0.2], [-1.6, 1.6, -0.2], 44, 40, true],
    // 29.7 - 33.3: Action 2-shot of actionHandOver (rice sack transfer) & walk out
    [29.7, 33.3, [-3.8, 2.4, 5.6], [0.8, 2.3, 5.6], [-1.8, 1.35, -0.9], [0.4, 1.35, -0.5], 47, 45, true],
    // 33.3 - 36.4: Whip-pan to Zone 2 (Bahay ni Pedro) — peaceful night sleep on papag
    [33.3, 36.4, [15.4, 2.8, 4.4], [17.4, 2.2, 3.0], [16.6, 1.0, -2.5], [16.5, 1.0, -2.5], 46, 43, true],
    // 36.4 - 40.3: Wake-up jump + Pedro shocked looking at GIANT ENERO 1, 1845 calendar!
    [36.4, 40.3, [18.8, 2.5, 4.6], [19.8, 2.3, 3.2], [18.6, 1.85, -3.2], [19.6, 2.1, -3.6], 48, 44, true],
    // 40.3 - 46.9: Town square chaos (Monday -> Wednesday -> New Year!)
    [40.3, 46.9, [-6.4, 2.9, 7.6], [-0.4, 2.4, 6.4], [-2.0, 1.45, 0.2], [-1.8, 1.5, 0.2], 49, 45, true],
    // 46.9 - 49.4: "Pero paano nangyari 'yun?" — dramatic push-in on ENERO 1 calendar
    [46.9, 49.4, [20.5, 2.8, 2.8], [20.6, 2.75, 1.0], [20.6, 2.7, -4.4], [20.6, 2.75, -4.4], 45, 38, true],
    // 49.4 - 57.1: Whip-pan to Zone 3 (Palacio) — rotating 3D Asia-Philippines Globe + Callout!
    [49.4, 57.1, [35.4, 3.2, 5.2], [39.4, 2.4, 3.9], [37.6, 2.1, -2.0], [37.6, 2.15, -2.0], 46, 42, true],
    // 57.1 - 60.4: Crane-in on Gobernador Heneral behind desk (true depth occlusion!)
    [57.1, 60.4, [43.2, 3.2, 5.8], [39.8, 2.3, 4.2], [40.5, 1.65, -2.0], [40.5, 1.65, -2.0], 46, 42, true],
    // 60.4 - 65.9: Action shot — Gobernador slashes red X across DISYEMBRE 31 + spinning Decree!
    [60.4, 65.9, [40.8, 2.7, 5.6], [42.6, 2.55, 4.4], [42.0, 2.15, -2.2], [42.4, 2.25, -2.3], 48, 44, true],
    // 65.9 - 69.8: Tight punch-in on DIS 30 -> ENERO 1 royal calendar
    [65.9, 69.8, [44.2, 2.6, 3.4], [42.8, 2.45, 2.6], [43.2, 2.45, -2.6], [43.2, 2.45, -2.6], 44, 40, false],
    // 69.8 - 75.0: Whip-pan back to Zone 2 — Pedro dancing & celebrating by calendar
    [69.8, 75.0, [23.2, 2.5, 5.2], [19.4, 2.2, 4.2], [20.6, 1.75, -2.8], [20.6, 1.65, -2.2], 47, 43, true],
    // 75.0 - 78.4: Steaming palayok & happy Pedro cooking rice at dining table
    [75.0, 78.4, [18.4, 2.2, 3.6], [21.6, 2.1, 3.4], [20.2, 1.35, -1.6], [20.3, 1.35, -1.6], 45, 42, false],
    // 78.4 - 82.2: Dramatic knock! Whip-pan to Pedro's swinging front door
    [78.4, 82.2, [21.2, 2.3, 4.2], [23.4, 2.1, 3.4], [24.8, 1.55, -2.0], [25.2, 1.55, -2.1], 46, 42, true],
    // 82.2 - 85.1: Aling Rosa marches through doorway holding LISTAHAN!
    [82.2, 85.1, [24.4, 2.2, 4.6], [22.2, 2.1, 4.2], [23.8, 1.5, -1.8], [22.4, 1.5, -1.7], 46, 43, false],
    // 85.1 - 91.09: Climax & Punchline — BOTH Pedro & Aling Rosa framed cleanly across dining table!
    [85.1, 91.09, [22.4, 2.4, 5.2], [19.4, 2.2, 4.4], [20.8, 1.55, -1.6], [20.8, 1.55, -1.6], 48, 43, true]
  ];

  // ══════════════════════════════════════════════════════════════════
  // MAIN DETERMINISTIC FRAME RENDERER: drawAt(t)
  // ══════════════════════════════════════════════════════════════════
  function drawAt(t) {
    t = Math.max(0, Math.min(DURATION, t));

    // 1. Continuous Living-World Secondary Motion (clouds, trees, steam, banners, globe)
    for (const c of clouds) {
      const span = 95;
      const x = ((c.baseX + t * c.speed + 35) % span) - 35;
      c.g.position.set(x, c.baseY + Math.sin(t * 0.7 + c.baseX) * 0.14, c.baseZ);
    }
    for (const tr of swayTrees) {
      tr.crown.rotation.z = Math.sin(t * 1.9 + tr.phase) * tr.amp;
      tr.crown.rotation.x = Math.cos(t * 1.3 + tr.phase) * (tr.amp * 0.6);
    }
    for (const b of banners) {
      b.m.rotation.x = Math.sin(t * 2.2 + b.phase) * 0.08;
    }
    for (const sp of steamPuffs) {
      const cyc = (t * 0.75 + sp.phase) % 1.0;
      sp.m.position.set(
        20.1 + Math.sin(t * 2.5 + sp.phase) * 0.14,
        1.25 + cyc * 1.45,
        -1.7 + Math.cos(t * 2.0 + sp.phase) * 0.1
      );
      const sc = 0.5 + cyc * 1.1;
      sp.m.scale.setScalar(sc);
      sp.m.material.opacity = (1 - cyc) * 0.45;
    }
    // Rotating 3D Globe
    globeSphere.rotation.y = t * 0.55;

    // 2. Dynamic Wall & Royal Calendars
    drawWallCalendar(t < 36.8 ? 'dec30' : 'jan1');
    const slashAmt = t < 61.5 ? 0 : clamp01((t - 61.5) / 1.4);
    drawRoyalCal(slashAmt);

    // 3. Door swing animation (Zone 2) — Aling Rosa knocks & swings open at 80.5–82.4s
    const doorShake = (t >= 79.4 && t <= 81.2) ? Math.sin(t * 48) * 0.04 : 0;
    const doorOpen = t < 81.4 ? 0 : smootherstep((t - 81.4) / 0.85) * 1.55;
    doorPivot.rotation.y = doorOpen + doorShake;

    // 4. Character Breathing, Blinking & Lip-Sync
    const breath = Math.sin(t * 3.1) * 0.025;
    const blinkP = (Math.sin(t * 1.7) > 0.96) ? 1 : 0;
    const blinkR = (Math.sin(t * 1.9 + 1.4) > 0.96) ? 1 : 0;
    const blinkG = (Math.sin(t * 1.5 + 2.2) > 0.96) ? 1 : 0;
    const lip = lipSyncEnvelope ? lipSyncEnvelope(t, [{ start: 13.4, end: 18.7, rate: 26 }, { start: 21.3, end: 25.5, rate: 26 }, { start: 28.0, end: 29.6, rate: 28 }, { start: 60.4, end: 65.8, rate: 24 }, { start: 85.1, end: 91.0, rate: 28 }]) : (0.3 + 0.5 * Math.abs(Math.sin(t * 14)));

    // 5. ACTION-VERB CHOREOGRAPHY FOR ALL CHARACTERS (Zero teleports!)
    let impactAmt = 0;
    let extraShake = 0;

    // -- PEDRO --
    let pX = -1.8, pY = 0, pZ = -0.1, pYaw = 0.15, pBob = breath, pTilt = 0, pExpr = 'happy', pMouth = 0;
    let pArmLX = 0, pArmLZ = 0.2, pArmRX = 0, pArmRZ = -0.2, pStride = 0;
    let sackPos = [-2.5, 1.05, -1.15];
    let sackScale = 0.78;

    if (t < 7.8) {
      // Hook: Pedro hefting & pushing his rice sack smugly (actionPushProp)
      const push = actionPushProp(t, 0.5, 3.2, -3.1, -1.6, { gap: 0.55 });
      pX = push.x; pBob = push.bob + breath; pStride = push.stride;
      pYaw = t < 3.2 ? 0.65 : 0.12;
      pExpr = 'happy';
      pArmRX = -0.75 + Math.sin(t * 4) * 0.15;
      pArmLX = -0.55;
      sackPos = [push.propX, 0.65 + push.bob, 0.15];
    } else if (t < 13.3) {
      // Pedro walks into Tindahan ni Aling Rosa (walkTo)
      const w = walkTo(t, 8.2, 12.6, -7.2, -1.6, { freq: 12, bobAmp: 0.07 });
      pX = w.x; pZ = -0.25; pBob = w.bob + breath; pStride = w.stride;
      pYaw = w.moving ? 1.35 : 3.05; // Faces Aling Rosa behind counter!
      pExpr = 'happy';
      sackPos = [-2.8, 1.06, -1.35];
    } else if (t < 29.7) {
      // Pedro negotiating across counter (facing Aling Rosa, z = -0.25)
      pX = -1.6; pZ = -0.25; pYaw = t > 25.5 ? 0.35 : 2.95;
      pExpr = 'happy';
      const speaking = (t >= 13.4 && t <= 18.6) || (t >= 28.0 && t <= 29.5);
      pMouth = speaking ? lip : 0;
      pArmRX = speaking ? -0.9 + Math.sin(t * 9) * 0.25 : -0.2;
      pArmLX = speaking ? -0.5 + Math.cos(t * 7) * 0.2 : 0.1;
      pTilt = Math.sin(t * 2.5) * 0.06;
      sackPos = [-2.6, 1.06, -1.35];
    } else if (t < 33.3) {
      // Aling Rosa hands over the rice sack (actionHandOver) & Pedro walks off!
      const ho = actionHandOver(t, 29.8, 31.6, -2.2, -1.3, { y: 1.15, z: -0.9 });
      if (t < 31.7) {
        pX = -1.5; pZ = -0.25; pYaw = 2.95;
        pArmRX = -1.1; pArmLX = -1.1;
        sackPos = ho.propPos;
      } else {
        const w = walkTo(t, 31.7, 33.3, -1.5, 3.2, { freq: 14, bobAmp: 0.08 });
        pX = w.x; pZ = -0.25; pBob = w.bob; pStride = w.stride; pYaw = 1.45;
        pArmRX = -1.0; pArmLX = -1.0;
        sackPos = [pX + 0.45, 0.85 + pBob, pZ + 0.2];
      }
      pExpr = 'happy';
    } else if (t < 36.4) {
      // Zone 2: Pedro sleeping peacefully on papag bed
      pX = 15.85; pY = 0.78; pZ = -2.45; pYaw = 0.0;
      pBob = Math.sin(t * 2.2) * 0.04;
      pTilt = 0.35;
      pExpr = 'deadpan';
      sackPos = [23.2, 0.12, -3.6];
    } else if (t < 40.3) {
      // Zone 2: Pedro wakes up & yanks blanket (actionPull) in shock!
      const pull = actionPull(t, 36.6, 38.2, 16.5, -1);
      pX = 16.8 + (pull.dx || 0) * 0.6;
      pY = 0.12; pZ = -1.6; pYaw = 0.15;
      pBob = Math.abs(Math.sin(t * 10)) * 0.08;
      pArmLX = -1.25; pArmRX = -1.25;
      pExpr = 'shock'; pMouth = 0.85;
      sackPos = [23.2, 0.12, -3.6];
    } else if (t < 69.8) {
      // Pedro stays inside Zone 2 checking calendar excitedly while camera visits town & palace
      pX = 19.6; pY = 0.12; pZ = -2.2; pYaw = 0.25;
      pExpr = 'shock';
      sackPos = [23.2, 0.12, -3.6];
    } else if (t < 78.5) {
      // Pedro dancing & happily cooking/eating rice at dining table
      const dance = Math.sin(t * 8.5);
      pX = t < 74.8 ? 20.4 + Math.sin(t * 3.0) * 0.45 : 19.4;
      pY = 0.12; pZ = -1.55; pYaw = t < 74.8 ? 0.15 : 1.35;
      pBob = Math.abs(dance) * 0.09;
      pArmLX = -0.9 + dance * 0.45; pArmRX = -0.9 - dance * 0.45;
      pExpr = 'happy'; pMouth = 0.35;
      sackPos = [23.2, 0.12, -3.6];
    } else if (t < 85.1) {
      // Pedro freezes & turns toward knocking door!
      pX = 19.5; pY = 0.12; pZ = -1.55; pYaw = 1.45;
      pBob = breath + (t > 79.4 && t < 81.2 ? Math.abs(Math.sin(t * 24)) * 0.05 : 0);
      pExpr = 'shock'; pMouth = 0.65;
      pArmLX = -0.7; pArmRX = -0.7;
      sackPos = [23.2, 0.12, -3.6];
    } else {
      // Climax: Aling Rosa slams table (actionPunch at 86.4s & 88.8s) -> Pedro recoils!
      const p1 = actionPunch(t, 86.4, -1, { knockback: 0.55 });
      const p2 = actionPunch(t, 88.8, -1, { knockback: 0.62 });
      const recX = (p1.target ? p1.target.dx : 0) + (p2.target ? p2.target.dx : 0);
      const recTilt = (p1.target ? p1.target.tilt : 0) + (p2.target ? p2.target.tilt : 0);
      impactAmt = Math.max(p1.impact || 0, p2.impact || 0);
      extraShake = Math.max(p1.shakeAmp || 0, p2.shakeAmp || 0);
      pX = 19.3 + recX; pY = 0.12; pZ = -1.55; pYaw = 1.35;
      pTilt = recTilt - 0.12;
      pBob = Math.abs(Math.sin(t * 14)) * 0.06;
      pArmLX = -1.45; pArmRX = -1.45;
      pExpr = 'shock'; pMouth = 0.9;
      sackPos = [23.2, 0.12, -3.6];
    }

    pedro.pose({
      at: [pX, pY, pZ], yaw: pYaw, bob: pBob, tilt: pTilt,
      expression: pExpr, blink: blinkP, mouth: pMouth,
      armLX: pArmLX, armLZ: pArmLZ, armRX: pArmRX, armRZ: pArmRZ
    });
    pedro.root.rotation.z = (t >= 33.3 && t < 36.4) ? -Math.PI / 2 : 0;
    pedro.legL.rotation.x = pStride * 2.2;
    pedro.legR.rotation.x = -pStride * 2.2;
    heroSack.position.set(sackPos[0], sackPos[1], sackPos[2]);
    heroSack.scale.setScalar(sackScale);

    // -- ALING ROSA --
    let rX = -2.1, rY = 0, rZ = -2.15, rYaw = 0.05, rBob = breath, rTilt = 0, rExpr = 'deadpan', rMouth = 0;
    let rCrossed = false, rArmLX = 0, rArmRX = 0, rStride = 0;

    if (t < 33.3) {
      // Behind her wooden counter (true depth occlusion at z = -2.15!)
      rX = -2.1; rZ = -2.15; rYaw = 0.1;
      if (t >= 18.8 && t < 25.5) {
        rExpr = 'angry'; rCrossed = (t < 21.3);
        rMouth = (t >= 21.3 && t <= 25.4) ? lip : 0;
        rArmRX = (t >= 21.3) ? -1.0 + Math.sin(t * 10) * 0.25 : 0;
        rTilt = Math.sin(t * 4) * 0.08;
      } else if (t >= 29.8 && t < 31.7) {
        rExpr = 'deadpan'; rArmRX = -1.1; rArmLX = -1.1;
      } else {
        rCrossed = true;
      }
    } else if (t < 81.4) {
      // Waiting outside Pedro's doorway (off-camera from interior until she knocks!)
      rX = 26.8; rY = 0.12; rZ = -1.8; rYaw = -1.55; rExpr = 'angry';
    } else if (t < 85.0) {
      // Physically marches through open doorway into Bahay ni Pedro (walkTo!)
      const w = walkTo(t, 81.6, 84.8, 26.2, 22.1, { freq: 13, bobAmp: 0.07 });
      rX = w.x; rY = 0.12; rZ = -1.65; rYaw = -1.55;
      rBob = w.bob + breath; rStride = w.stride;
      rExpr = 'angry'; rArmRX = -1.15; // Holding up LISTAHAN!
    } else {
      // Slams LISTAHAN on dining table (actionPunch at 86.4s & 88.8s)
      const p1 = actionPunch(t, 86.4, -1, { knockback: 0.55 });
      const p2 = actionPunch(t, 88.8, -1, { knockback: 0.62 });
      const atkDx = (p1.attacker ? p1.attacker.dx : 0) + (p2.attacker ? p2.attacker.dx : 0);
      rX = 22.0 + atkDx; rY = 0.12; rZ = -1.6; rYaw = -1.48;
      rExpr = 'angry'; rMouth = lip;
      rArmRX = -1.35 + Math.sin(t * 12) * 0.35;
      rArmLX = -0.8 + Math.cos(t * 10) * 0.25;
      rTilt = Math.sin(t * 7) * 0.08;
    }

    rosa.pose({
      at: [rX, rY, rZ], yaw: rYaw, bob: rBob, tilt: rTilt,
      expression: rExpr, blink: blinkR, mouth: rMouth,
      crossedArms: rCrossed, armLX: rArmLX, armRX: rArmRX
    });
    rosa.legL.rotation.x = rStride * 2.2;
    rosa.legR.rotation.x = -rStride * 2.2;

    // -- GOBERNADOR HENERAL (Zone 3, behind desk at z = -2.25 for true depth occlusion!) --
    let gX = 40.5, gZ = -2.25, gYaw = 0.05, gTilt = 0, gArmRX = -0.25, gArmLX = -0.2, gExpr = 'deadpan', gMouth = 0;
    if (t >= 59.5 && t <= 66.5) {
      const gp = actionPunch(t, 61.6, 1, { knockback: 0.3 });
      gX = 40.8 + (gp.attacker ? gp.attacker.dx : 0);
      gYaw = 0.35;
      gArmRX = -1.35 + Math.sin(t * 9) * 0.25;
      gExpr = 'angry'; gMouth = lip;
      impactAmt = Math.max(impactAmt, gp.impact || 0);
      extraShake = Math.max(extraShake, gp.shakeAmp || 0);
    }
    gov.pose({
      at: [gX, 0.14, gZ], yaw: gYaw, bob: breath, tilt: gTilt,
      expression: gExpr, blink: blinkG, mouth: gMouth,
      armLX: gArmLX, armRX: gArmRX
    });

    // -- TAUMBAYAN / VILLAGERS (Zone 1 panic reaction at 40.3 - 46.9s) --
    const v1Walk = walkTo(t, 40.3, 44.5, -6.5, -3.2, { freq: 14, bobAmp: 0.09 });
    const v2Walk = walkTo(t, 40.8, 45.2, 2.2, -0.8, { freq: 15, bobAmp: 0.09 });
    villager1.pose({
      at: [v1Walk.x, 0, 0.6], yaw: 1.15, bob: v1Walk.bob + breath,
      expression: (t > 40.2 && t < 47.0) ? 'shock' : 'happy',
      mouth: (t > 40.3 && t < 46.8) ? 0.8 : 0,
      armLX: (t > 40.3 && t < 46.8) ? -1.4 : 0, armRX: (t > 40.3 && t < 46.8) ? -1.4 : 0
    });
    villager1.legL.rotation.x = v1Walk.stride * 2.2;
    villager1.legR.rotation.x = -v1Walk.stride * 2.2;

    villager2.pose({
      at: [v2Walk.x, 0, 0.8], yaw: -1.15, bob: v2Walk.bob + breath,
      expression: (t > 40.2 && t < 47.0) ? 'shock' : 'happy',
      mouth: (t > 40.3 && t < 46.8) ? 0.8 : 0,
      armLX: (t > 40.3 && t < 46.8) ? -1.35 : 0, armRX: (t > 40.3 && t < 46.8) ? -1.35 : 0
    });
    villager2.legL.rotation.x = v2Walk.stride * 2.2;
    villager2.legR.rotation.x = -v2Walk.stride * 2.2;

    // 6. 3D SPEECH BUBBLES, CALLOUT ARROWS & SPINNING HEADLINE PROP
    popProp(arrowDec31, t, 4.2, 7.6, [-1.8, 2.65, -0.1], 0.05, 1.0);
    popProp(bblPedro1, t, 13.4, 16.0, [-1.2, 2.55, -0.2], 0.1, 1.0);
    popProp(bblPedro2, t, 16.1, 18.7, [-1.3, 2.6, -0.2], 0.1, 1.0);
    popProp(bblRosa1, t, 21.3, 25.4, [-2.1, 2.6, -1.9], 0.0, 1.0);
    popProp(bblPedro3, t, 28.0, 29.7, [-1.4, 2.55, -0.15], 0.12, 1.0);
    popProp(bblTown, t, 41.0, 46.6, [-2.0, 2.75, 0.5], 0.0, 1.15);
    popProp(arrowAsia, t, 51.0, 56.9, [37.6, 3.15, -1.9], 0.1, 1.05);
    // Spinning newspaper headline at 62.6 - 65.8s
    popProp(headlineDecree, t, 62.6, 65.8, [41.8, 2.25, -1.6], (t - 62.6) < 0.45 ? (1 - smootherstep((t - 62.6) / 0.45)) * Math.PI * 2 : 0.08, 0.95);
    popProp(arrowNoDay, t, 70.2, 74.6, [20.6, 3.65, -3.5], 0.0, 1.05);
    popProp(bblRosaEnd, t, 85.4, 90.9, [21.4, 2.75, -1.5], -0.12, 1.0);

    // 7. CAMERA INTERPOLATION (smootherstep + whip-pan + handheld breathing + impact shake)
    let sh = SHOTS[SHOTS.length - 1];
    for (let i = 0; i < SHOTS.length; i++) {
      if (t >= SHOTS[i][0] && t < SHOTS[i][1]) { sh = SHOTS[i]; break; }
    }
    const [s0, s1, p0, p1, t0, t1, f0, f1, whipIn] = sh;
    const u = smootherstep((t - s0) / Math.max(0.01, s1 - s0));
    const camX = mix(p0[0], p1[0], u);
    const camY = mix(p0[1], p1[1], u);
    const camZ = mix(p0[2], p1[2], u);
    const tgtX = mix(t0[0], t1[0], u);
    const tgtY = mix(t0[1], t1[1], u);
    const tgtZ = mix(t0[2], t1[2], u);

    // Subtle continuous handheld micro-breathing + impact camera shake
    const hX = Math.sin(t * 2.1) * 0.045;
    const hY = Math.cos(t * 1.7) * 0.035;
    const shOff = shake ? shake(t, 0.16 * extraShake, 28) : [0, 0];
    const whipOffset = (whipIn && (t - s0) < 0.16) ? (1 - smootherstep((t - s0) / 0.16)) * 1.4 : 0;

    camera.fov = mix(f0, f1, u);
    camera.updateProjectionMatrix();
    camera.position.set(camX + hX + (shOff[0] || 0) + whipOffset, camY + hY + (shOff[1] || 0), camZ);
    camera.lookAt(tgtX + whipOffset * 0.5, tgtY, tgtZ);

    // Snap directional shadow frustum to active zone center (prevents PCF shimmer!)
    const sc = snapShadowCenter([tgtX, 0, tgtZ], [16, 26, 14], 26, 2048); lights.sun.target.position.set(sc[0], sc[1], sc[2]); lights.sun.position.set(sc[0] + 16, sc[1] + 26, sc[2] + 14); lights.sun.target.updateMatrixWorld();

    // Render 3D scene
    renderer.render(scene, camera);

    // 8. COMPOSITE 2D OVERLAY: 3D Frame + Anime Impact Speed Lines + Warm Vignette + Paper Grain + Captions
    outCtx.clearRect(0, 0, width, height);
    outCtx.drawImage(glCanvas, 0, 0, width, height);

    // Anime radial impact speed lines on dramatic beats (shock / slam / erase)
    const speedBurst = (
      (t >= 36.5 && t <= 38.0) ||
      (t >= 40.5 && t <= 42.2) ||
      (t >= 61.5 && t <= 63.0) ||
      (t >= 86.2 && t <= 87.2) ||
      (t >= 88.6 && t <= 90.0) ||
      impactAmt > 0.2
    );
    if (speedBurst) {
      outCtx.save();
      outCtx.translate(width * 0.5, height * 0.44);
      outCtx.strokeStyle = 'rgba(255, 252, 240, 0.58)';
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + Math.sin(t * 18 + i) * 0.03;
        const rIn = width * (0.34 + (i % 3) * 0.06);
        const rOut = Math.hypot(width, height) * 0.62;
        outCtx.lineWidth = (i % 2 === 0 ? 4 : 2) * (width / 540);
        outCtx.beginPath();
        outCtx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        outCtx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
        outCtx.stroke();
      }
      outCtx.restore();
    }

    // Subtle warm comic vignette
    const vig = outCtx.createRadialGradient(
      width * 0.5, height * 0.48, width * 0.34,
      width * 0.5, height * 0.5, height * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(24,14,10,0.28)');
    outCtx.fillStyle = vig;
    outCtx.fillRect(0, 0, width, height);

    // Subtle comic paper grain overlay
    if (grainPattern) {
      outCtx.fillStyle = grainPattern;
      outCtx.fillRect(0, 0, width, height);
    }

    // 2-Frame-Early (-2/60 s) Bold 1-3 Word Tagalog Captions in Lower Safe Zone (70% height)
    const tCap = t + 2 / 60;
    let activeCap = null;
    for (let i = 0; i < CAPTIONS.length; i++) {
      if (tCap >= CAPTIONS[i][0] && tCap < CAPTIONS[i][1]) {
        activeCap = CAPTIONS[i];
        break;
      }
    }
    if (activeCap) {
      const capAge = Math.max(0, tCap - activeCap[0]);
      const uPop = clamp01(capAge / 0.14);
      const pop = mix(0.80, 1.0, backOut ? backOut(uPop) : smootherstep(uPop));
      const scaleF = width / 540;
      const maxW = width * 0.84;
      outCtx.save();
      outCtx.translate(width * 0.5, height * 0.72);
      outCtx.scale(pop, pop);
      outCtx.font = `900 ${Math.round(34 * scaleF)}px system-ui, -apple-system, sans-serif`;
      outCtx.textAlign = 'center';
      outCtx.textBaseline = 'middle';
      outCtx.lineJoin = 'round';
      outCtx.lineWidth = Math.round(10 * scaleF);
      outCtx.strokeStyle = '#130f1d';
      outCtx.strokeText(activeCap[2], 0, 0, maxW);
      outCtx.fillStyle = '#fff59d';
      outCtx.fillText(activeCap[2], 0, 0, maxW);
      outCtx.restore();
    }
  }

  return {
    title: TITLE,
    duration: DURATION,
    width,
    height,
    renderer,
    ready: Promise.resolve(),
    drawAt
  };
}
createStory.width = 540;
createStory.height = 960;
