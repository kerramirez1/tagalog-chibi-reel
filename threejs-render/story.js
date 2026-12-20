// Pedro & The Missing Day in Philippine History (December 31, 1844)
// 9:16 (1080x1920), 60 fps, 91.60s — Inked Comic-3D Toy-Diorama World + Wide-Cheeked 2D Stickmen

function createStory(T, cv, w, h) {
  const DURATION = 91.60;

  // ── 1. RENDERER & PBR / INKED COMIC-3D SETUP ──
  const renderer = new T.WebGLRenderer({
    canvas: cv,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.autoClear = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;

  const S = stickmanKit(T);
  const { mix, backOut, spring, whipMix, shake, keys, aim, limb, inked, waterTex, actor } = S;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
  const lerp3 = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];

  const scene = new T.Scene();
  scene.background = new T.Color(0x8fd3f4);
  scene.fog = new T.FogExp2(0x8fd3f4, 0.009);

  const camera = new T.PerspectiveCamera(42, w / h, 0.1, 240);

  // ── 2. LIGHTING RIG (Warm Tropical Key + Cool Violet/Indigo Fill + Practical Hearth/Moon) ──
  const hemi = new T.HemisphereLight(0xfff6e5, 0x453b63, 0.95);
  scene.add(hemi);

  const sun = new T.DirectionalLight(0xffe8c2, 2.3);
  sun.position.set(16, 26, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const rimLight = new T.DirectionalLight(0x8eb8ff, 0.65);
  rimLight.position.set(-16, 14, -14);
  scene.add(rimLight);

  const practical = new T.PointLight(0xff9b3d, 0, 18, 1.5);
  scene.add(practical);

  // ── 3. ILLUSTRATED PROCEDURAL TEXTURES & MATERIALS ──
  function makeCobbleTex(seed = 44) {
    let s = seed >>> 0;
    const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c8b28e'; ctx.fillRect(0, 0, 512, 512);
    const cols = ['#d9c4a1', '#cfb68e', '#c2a67d', '#e0cead', '#b89b72'];
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 16;
      for (let col = 0; col < 16; col++) {
        ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
        const x = col * 32 + off - 16, y = row * 32;
        ctx.fillRect(x + 2, y + 2, 28, 28);
        ctx.strokeStyle = 'rgba(24,21,39,0.22)'; ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, 28, 28);
      }
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(10, 10);
    return tex;
  }

  function makeWoodTex(base = '#96613d', line = '#59341d') {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = line; ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,235,205,0.08)';
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 53) % 256, (i * 29) % 256, 48, 3);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return tex;
  }

  function makeLabelTex(bg, fg, lines, border = '#181527', headerBg = null, headerFg = '#ffffff') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 512);
    if (headerBg) {
      ctx.fillStyle = headerBg; ctx.fillRect(0, 0, 512, 130);
    }
    ctx.strokeStyle = border; ctx.lineWidth = 18; ctx.strokeRect(9, 9, 494, 494);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((ln, idx) => {
      ctx.fillStyle = (idx === 0 && headerBg) ? headerFg : (ln.color || fg);
      ctx.font = `900 ${ln.size || 72}px "Arial Black", "Segoe UI", sans-serif`;
      ctx.fillText(ln.text, 256, ln.y);
    });
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  const mat = (color, rough = 0.78, metal = 0.05) =>
    new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

  const cobbleMat = new T.MeshStandardMaterial({ map: makeCobbleTex(), roughness: 0.9, metalness: 0.02 });
  const woodMat = new T.MeshStandardMaterial({ map: makeWoodTex('#9a623c', '#5a361d'), roughness: 0.82 });
  const darkWoodMat = new T.MeshStandardMaterial({ map: makeWoodTex('#5d3722', '#2e190e'), roughness: 0.75 });
  const wallMat = mat(0xf4e8d1, 0.88);
  const roofMat = mat(0xb8462c, 0.78);
  const goldMat = mat(0xf2be42, 0.32, 0.65);
  const burlapMat = mat(0xd8b98a, 0.92);
  const redMat = mat(0xd63a2f, 0.65);
  const tealMat = mat(0x1f8c84, 0.7);
  const oceanTex = waterTex(1844);
  oceanTex.repeat.set(5, 5);
  const oceanMat = new T.MeshStandardMaterial({ map: oceanTex, roughness: 0.35, metalness: 0.08 });

  // ── 4. REUSABLE INKED-3D HERO PROP BUILDERS (stickman-asset-library) ──
  const swayNodes = [];

  function buildRiceSack(label = 'BIGAS') {
    const g = new T.Group();
    const sackTex = makeLabelTex('#dfc295', '#523218', [
      { text: label, size: 88, y: 265, color: '#8f2419' },
      { text: '50 KG', size: 46, y: 360, color: '#452b18' }
    ], '#5e4326');
    const body = inked(new T.Mesh(
      new T.CylinderGeometry(0.28, 0.34, 0.72, 10),
      new T.MeshStandardMaterial({ map: sackTex, roughness: 0.92 })
    ), 24);
    body.position.y = 0.36;
    body.scale.set(1.05, 1.0, 0.76);
    const neck = inked(new T.Mesh(new T.CylinderGeometry(0.11, 0.14, 0.09, 8), mat(0x8c2f23, 0.85)));
    neck.position.y = 0.74;
    const topPuff = inked(new T.Mesh(new T.ConeGeometry(0.20, 0.18, 8), burlapMat));
    topPuff.rotation.x = Math.PI;
    topPuff.position.y = 0.82;
    g.add(body, neck, topPuff);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  }

  function buildSpokedCart() {
    const g = new T.Group();
    const bed = inked(new T.Mesh(new T.BoxGeometry(2.3, 0.22, 1.25), woodMat));
    bed.position.y = 0.84;
    g.add(bed);
    [-0.58, 0.58].forEach(z => {
      const rail = inked(new T.Mesh(new T.BoxGeometry(2.3, 0.34, 0.08), darkWoodMat));
      rail.position.set(0, 1.12, z);
      g.add(rail);
    });
    const wheels = [];
    [0.72, -0.72].forEach(z => {
      const wg = new T.Group();
      wg.position.set(0, 0.70, z);
      const rim = inked(new T.Mesh(new T.TorusGeometry(0.66, 0.07, 8, 18), darkWoodMat), 24);
      const hub = inked(new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.16, 10), goldMat));
      hub.rotation.x = Math.PI / 2;
      wg.add(rim, hub);
      for (let i = 0; i < 8; i++) {
        const sp = inked(new T.Mesh(new T.BoxGeometry(0.055, 1.24, 0.045), woodMat));
        sp.rotation.z = (i * Math.PI) / 8;
        wg.add(sp);
      }
      g.add(wg);
      wheels.push(wg);
    });
    const cargo1 = buildRiceSack('BIGAS'); cargo1.position.set(-0.4, 0.95, 0); cargo1.scale.setScalar(0.85);
    const cargo2 = buildRiceSack('BIGAS'); cargo2.position.set(0.42, 0.95, 0.05); cargo2.scale.setScalar(0.82);
    g.add(cargo1, cargo2);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.userData.wheels = wheels;
    return g;
  }

  function buildTropicalTree(parent, x, z, sc = 1.0, phase = 0) {
    const g = new T.Group();
    g.position.set(x, 0, z);
    const trunk = inked(new T.Mesh(new T.CylinderGeometry(0.14 * sc, 0.24 * sc, 2.2 * sc, 7), darkWoodMat));
    trunk.position.y = 1.1 * sc;
    g.add(trunk);
    const canopy = new T.Group();
    canopy.position.y = 2.2 * sc;
    const leafMat = mat(0x3f8f45, 0.82);
    const leafHi = mat(0x5eb352, 0.8);
    [[0, 0.35, 0, 0.92, leafMat], [-0.62, 0.05, 0.25, 0.66, leafHi], [0.64, 0.08, -0.2, 0.68, leafMat], [0.05, 0.1, 0.58, 0.58, leafHi]].forEach(([px, py, pz, r, m]) => {
      const puff = inked(new T.Mesh(new T.IcosahedronGeometry(r * sc, 0), m), 18);
      puff.position.set(px * sc, py * sc, pz * sc);
      canopy.add(puff);
    });
    g.add(canopy);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    parent.add(g);
    swayNodes.push({ node: canopy, phase, amp: 0.045, speed: 1.7 });
    return g;
  }

  function buildBahayHouse(parent, x, z, wBox, hBox, dBox, wallCol = 0xf4e5c8, roofCol = 0xb5442b) {
    const g = new T.Group();
    g.position.set(x, 0, z);
    const base = inked(new T.Mesh(new T.BoxGeometry(wBox, hBox * 0.48, dBox), mat(0xc7b9a5, 0.9)));
    base.position.y = hBox * 0.24;
    const upper = inked(new T.Mesh(new T.BoxGeometry(wBox * 1.06, hBox * 0.52, dBox * 1.06), mat(wallCol, 0.85)));
    upper.position.y = hBox * 0.74;
    const roof = inked(new T.Mesh(new T.ConeGeometry(Math.max(wBox, dBox) * 0.82, 1.8, 4), mat(roofCol, 0.78)));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = hBox + 0.88;
    g.add(base, upper, roof);
    // Capiz window panels
    for (let i = -1; i <= 1; i += 2) {
      const win = inked(new T.Mesh(new T.BoxGeometry(0.95, 0.95, 0.1), mat(0xffe9a6, 0.4)));
      win.position.set(i * wBox * 0.26, hBox * 0.74, dBox * 0.54);
      g.add(win);
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    parent.add(g);
    return g;
  }

  // ── 5. DRIFTING 3D-SHADED CLOUDS (Living Sky Layer) ──
  const cloudGroup = new T.Group();
  const cloudMat = mat(0xffffff, 0.95, 0);
  const clouds = [];
  for (let i = 0; i < 9; i++) {
    const cg = new T.Group();
    const puffs = 3 + (i % 2);
    for (let p = 0; p < puffs; p++) {
      const m = new T.Mesh(new T.IcosahedronGeometry(1.1 + ((i + p) % 3) * 0.42, 1), cloudMat);
      m.position.set((p - (puffs - 1) / 2) * 1.4, (p % 2) * 0.35, 0);
      m.scale.set(1.35, 0.72, 0.85);
      cg.add(m);
    }
    const sx = -32 + i * 8.2;
    const sy = 11.5 + (i % 3) * 2.4;
    const sz = -18 - (i % 4) * 5.5;
    cg.position.set(sx, sy, sz);
    cloudGroup.add(cg);
    clouds.push({ cg, sx, sp: 0.55 + (i % 3) * 0.2 });
  }
  scene.add(cloudGroup);

  // ── 6. STAGE A: 1844 MANILA PLAZA & ALING ROSA'S TINDAHAN (x = 0) ──
  const stagePlaza = new T.Group();
  scene.add(stagePlaza);

  const plazaGround = new T.Mesh(new T.PlaneGeometry(65, 65), cobbleMat);
  plazaGround.rotation.x = -Math.PI / 2;
  plazaGround.receiveShadow = true;
  stagePlaza.add(plazaGround);

  // Tindahan ni Aling Rosa (Hero Spanish-era store at x = 0, z = -3.4)
  const store = new T.Group();
  store.position.set(0, 0, -3.4);
  const storeBack = inked(new T.Mesh(new T.BoxGeometry(5.6, 3.6, 2.8), wallMat));
  storeBack.position.set(0, 1.8, -1.2);
  const storeRoof = inked(new T.Mesh(new T.BoxGeometry(6.3, 0.35, 4.4), roofMat));
  storeRoof.position.set(0, 3.72, -0.35);
  storeRoof.rotation.x = 0.14;
  // Wooden counter
  const counter = inked(new T.Mesh(new T.BoxGeometry(4.4, 1.05, 0.88), woodMat));
  counter.position.set(0, 0.525, 0.65);
  // Awning stripes
  for (let i = 0; i < 7; i++) {
    const stripe = inked(new T.Mesh(new T.BoxGeometry(0.68, 0.12, 1.35), i % 2 === 0 ? redMat : wallMat));
    stripe.position.set(-2.04 + i * 0.68, 2.75, 0.78);
    stripe.rotation.x = 0.32;
    store.add(stripe);
  }
  // Storefront Signboard
  const signTex = makeLabelTex('#fff6df', '#181527', [
    { text: 'TINDAHAN NI', size: 46, y: 175, color: '#b53924' },
    { text: 'ALING ROSA', size: 68, y: 295, color: '#181527' },
    { text: 'BIGAS • 1844', size: 36, y: 395, color: '#1f8c84' }
  ]);
  const signMesh = inked(new T.Mesh(new T.BoxGeometry(3.4, 1.05, 0.14), new T.MeshStandardMaterial({ map: signTex, roughness: 0.6 })));
  signMesh.position.set(0, 3.25, 0.92);
  // Display rice sacks beside store
  const s1 = buildRiceSack('BIGAS'); s1.position.set(-2.45, 0, 0.62);
  const s2 = buildRiceSack('BIGAS'); s2.position.set(-1.75, 0, 0.82); s2.rotation.y = 0.3;
  const s3 = buildRiceSack('BIGAS'); s3.position.set(2.35, 0, 0.55); s3.rotation.y = -0.25;
  store.add(storeBack, storeRoof, counter, signMesh, s1, s2, s3);
  store.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  stagePlaza.add(store);

  // Background Bahay na Bato buildings + trees + instanced shrubs
  buildBahayHouse(stagePlaza, -8.5, -7.2, 5.2, 4.8, 4.4, 0xf2dfc0, 0xb5442b);
  buildBahayHouse(stagePlaza, 8.8, -6.8, 5.0, 5.2, 4.2, 0xe8d5b7, 0x9c3d28);
  buildBahayHouse(stagePlaza, -13.5, -1.5, 4.8, 4.2, 4.0, 0xf0e2c8, 0x8a4832);
  buildTropicalTree(stagePlaza, -5.2, -3.5, 1.15, 0.2);
  buildTropicalTree(stagePlaza, 5.4, -3.2, 1.1, 1.7);
  buildTropicalTree(stagePlaza, -6.8, 3.6, 0.85, 2.9);
  buildTropicalTree(stagePlaza, 6.9, 3.2, 0.9, 4.1);

  // Passing spoked wooden cart (foreground parallax living motion)
  const passingCart = buildSpokedCart();
  stagePlaza.add(passingCart);

  // Hero carried rice sack (persistent continuity prop)
  const heroSack = buildRiceSack('BIGAS');
  heroSack.scale.setScalar(0.86);
  scene.add(heroSack);

  // Floating 3D Comic Calendar Page (DEC 31, 1844) for hook & punchline
  const calDec31Tex = makeLabelTex('#ffffff', '#181527', [
    { text: 'DEC 1844', size: 58, y: 68 },
    { text: '31', size: 220, y: 310, color: '#d63a2f' }
  ], '#181527', '#d63a2f', '#ffffff');
  const floatCal = inked(new T.Mesh(new T.BoxGeometry(1.35, 1.48, 0.1), new T.MeshStandardMaterial({ map: calDec31Tex, roughness: 0.45 })));
  scene.add(floatCal);

  // 2 Pasko Parol stars (pop in during Aling Rosa's "dalawang Pasko!" line)
  const parols = [];
  for (let i = 0; i < 2; i++) {
    const p = inked(new T.Mesh(new T.OctahedronGeometry(0.38, 0), i === 0 ? goldMat : redMat));
    p.scale.set(1, 1, 0.35);
    scene.add(p);
    parols.push(p);
  }

  // Hero Listahan notebook prop (Aling Rosa's debt ledger — persistent continuity!)
  const listTex = makeLabelTex('#fff8e6', '#181527', [
    { text: 'LISTAHAN', size: 60, y: 72 },
    { text: 'PEDRO:', size: 56, y: 215, color: '#181527' },
    { text: '1 SAKO', size: 64, y: 305, color: '#d63a2f' },
    { text: 'DEC 31', size: 56, y: 400, color: '#1f8c84' }
  ], '#181527', '#2b344d', '#ffe14d');
  const listahan = inked(new T.Mesh(new T.BoxGeometry(0.92, 1.15, 0.08), new T.MeshStandardMaterial({ map: listTex, roughness: 0.5 })));
  scene.add(listahan);

  // Giant Plaza Town Calendar Monolith (x = 0, z = -0.8, visible during 36.4–49.0s)
  const plazaCalGroup = new T.Group();
  plazaCalGroup.position.set(0, 0, -1.2);
  const calStand = inked(new T.Mesh(new T.BoxGeometry(2.8, 4.1, 0.42), darkWoodMat));
  calStand.position.y = 2.05;
  const calMonTex = makeLabelTex('#ffffff', '#181527', [
    { text: 'LUNES • DEC', size: 52, y: 68 },
    { text: '30', size: 220, y: 315, color: '#181527' }
  ], '#181527', '#2b4f8c', '#ffffff');
  const calWedTex = makeLabelTex('#ffffff', '#181527', [
    { text: 'MIYERKULES • JAN', size: 42, y: 68 },
    { text: '1', size: 230, y: 310, color: '#d63a2f' },
    { text: '1845!', size: 60, y: 445, color: '#1f8c84' }
  ], '#181527', '#d63a2f', '#ffffff');
  const calBackPage = inked(new T.Mesh(new T.BoxGeometry(2.2, 2.35, 0.06), new T.MeshStandardMaterial({ map: calWedTex, roughness: 0.45 })));
  calBackPage.position.set(0, 2.55, 0.25);
  const calTearPage = inked(new T.Mesh(new T.BoxGeometry(2.2, 2.35, 0.06), new T.MeshStandardMaterial({ map: calMonTex, roughness: 0.45 })));
  calTearPage.position.set(0, 2.55, 0.32);
  plazaCalGroup.add(calStand, calBackPage, calTearPage);
  stagePlaza.add(plazaCalGroup);

  // New Year 1845 Firework Sparks (44.0–47.2s)
  const sparkGroup = new T.Group();
  const sparks = [];
  const sparkCols = [0xffe14d, 0xff595e, 0x4cc9f0, 0x80ed99];
  for (let i = 0; i < 24; i++) {
    const sp = new T.Mesh(new T.OctahedronGeometry(0.14, 0), new T.MeshBasicMaterial({ color: sparkCols[i % 4] }));
    const ang = (i / 24) * Math.PI * 2;
    const rad = 1.4 + (i % 3) * 0.75;
    sp.userData = { dx: Math.cos(ang) * rad, dy: Math.sin(ang) * rad, dz: ((i % 5) - 2) * 0.35 };
    sparkGroup.add(sp);
    sparks.push(sp);
  }
  sparkGroup.position.set(0, 4.6, -2.5);
  stagePlaza.add(sparkGroup);

  // ── 7. STAGE B: PEDRO'S NIPA HOUSE (BEDROOM + KITCHEN + DOORWAY) at x = 40 ──
  const stageHouse = new T.Group();
  stageHouse.position.set(40, 0, 0);
  scene.add(stageHouse);

  const houseFloor = inked(new T.Mesh(new T.BoxGeometry(12, 0.2, 10), woodMat));
  houseFloor.position.y = -0.1; houseFloor.receiveShadow = true;
  const houseBackWall = inked(new T.Mesh(new T.BoxGeometry(12, 5.2, 0.25), mat(0xd9be93, 0.9)));
  houseBackWall.position.set(0, 2.6, -3.5);
  const houseLeftWall = inked(new T.Mesh(new T.BoxGeometry(0.25, 5.2, 10), mat(0xcfb182, 0.9)));
  houseLeftWall.position.set(-5.8, 2.6, 1.2);
  stageHouse.add(houseFloor, houseBackWall, houseLeftWall);

  // Wooden Bed + Banig (for 32.6–36.4s sleeping scene)
  const bedGroup = new T.Group();
  bedGroup.position.set(-1.6, 0, -1.2);
  const bedFrame = inked(new T.Mesh(new T.BoxGeometry(2.6, 0.45, 1.45), darkWoodMat));
  bedFrame.position.y = 0.225;
  const matress = inked(new T.Mesh(new T.BoxGeometry(2.45, 0.16, 1.32), mat(0x52a37a, 0.88)));
  matress.position.y = 0.52;
  const pillow = inked(new T.Mesh(new T.BoxGeometry(0.55, 0.2, 0.85), mat(0xfff5e4, 0.85)));
  pillow.position.set(-0.85, 0.65, 0);
  bedGroup.add(bedFrame, matress, pillow);
  stageHouse.add(bedGroup);

  // Cozy Palayok Kitchen Hearth (for 69.6–91.6s)
  const kitchenGroup = new T.Group();
  kitchenGroup.position.set(0.15, 0, -2.1);
  const stove = inked(new T.Mesh(new T.BoxGeometry(1.75, 0.92, 1.15), mat(0x8a7d72, 0.92)));
  stove.position.y = 0.46;
  const fireGlow = new T.Mesh(new T.SphereGeometry(0.28, 8, 8), new T.MeshBasicMaterial({ color: 0xff7b29 }));
  fireGlow.position.set(0, 0.65, 0.35);
  const palayok = inked(new T.Mesh(new T.SphereGeometry(0.42, 12, 10), mat(0x9e4228, 0.78)));
  palayok.scale.set(1.05, 0.82, 1.05);
  palayok.position.set(0, 1.12, 0);
  const potRim = inked(new T.Mesh(new T.TorusGeometry(0.26, 0.055, 8, 14), mat(0x82321c, 0.8)));
  potRim.rotation.x = Math.PI / 2;
  potRim.position.set(0, 1.44, 0);
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const sp = new T.Mesh(new T.IcosahedronGeometry(0.16 + (i % 2) * 0.06, 1), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, roughness: 1 }));
    kitchenGroup.add(sp);
    steamPuffs.push(sp);
  }
  kitchenGroup.add(stove, fireGlow, palayok, potRim);
  stageHouse.add(kitchenGroup);

  // Wooden Plank Door (hinged at right side, knocks & swings open for Aling Rosa!)
  const doorPivot = new T.Group();
  doorPivot.position.set(3.2, 0, -3.32);
  const doorMesh = inked(new T.Mesh(new T.BoxGeometry(1.65, 3.1, 0.16), darkWoodMat));
  doorMesh.position.set(-0.825, 1.55, 0);
  const doorKnob = inked(new T.Mesh(new T.SphereGeometry(0.08, 8, 8), goldMat));
  doorKnob.position.set(-1.42, 1.45, 0.12);
  doorPivot.add(doorMesh, doorKnob);
  stageHouse.add(doorPivot);

  // Bright doorway backlight plane behind door
  const doorBacklight = new T.Mesh(new T.PlaneGeometry(1.75, 3.15), new T.MeshBasicMaterial({ color: 0xffd275 }));
  doorBacklight.position.set(2.38, 1.58, -3.65);
  stageHouse.add(doorBacklight);

  // ── 8. STAGE C: 3D ASIA-PACIFIC OCEAN DIORAMA MAP (x = 80) ──
  const stageMap = new T.Group();
  stageMap.position.set(80, 0, 0);
  scene.add(stageMap);

  const seaPlane = new T.Mesh(new T.PlaneGeometry(46, 46), oceanMat);
  seaPlane.rotation.x = -Math.PI / 2;
  seaPlane.receiveShadow = true;
  stageMap.add(seaPlane);

  // Stylized Asian Mainland (Teal-Green Raised Diorama)
  const asiaLand = inked(new T.Mesh(new T.BoxGeometry(7.2, 0.75, 5.2), mat(0x3ba884, 0.8)));
  asiaLand.position.set(-4.6, 0.375, -2.2);
  stageMap.add(asiaLand);

  // Stylized Philippines Archipelago (Warm Golden Highlight!)
  const phGroup = new T.Group();
  phGroup.position.set(1.2, 0, 0.6);
  const luzon = inked(new T.Mesh(new T.BoxGeometry(1.35, 0.85, 1.95), goldMat)); luzon.position.set(0, 0.42, -1.1);
  const visayas = inked(new T.Mesh(new T.BoxGeometry(1.45, 0.72, 0.95), goldMat)); visayas.position.set(0.25, 0.36, 0.35);
  const mindanao = inked(new T.Mesh(new T.BoxGeometry(1.55, 0.82, 1.25), goldMat)); mindanao.position.set(0.45, 0.41, 1.55);
  phGroup.add(luzon, visayas, mindanao);
  stageMap.add(phGroup);

  // Giant Floating "-1 DAY" Clock Badge above Philippines
  const lagTex = makeLabelTex('#fff6df', '#d63a2f', [
    { text: 'PILIPINAS', size: 52, y: 72 },
    { text: '-1 DAY', size: 112, y: 270, color: '#d63a2f' },
    { text: 'BEHIND ASIA', size: 42, y: 400, color: '#181527' }
  ], '#181527', '#1f335c', '#ffe14d');
  const lagSign = inked(new T.Mesh(new T.BoxGeometry(2.6, 1.9, 0.14), new T.MeshStandardMaterial({ map: lagTex, roughness: 0.45 })));
  lagSign.position.set(1.2, 2.75, 0.2);
  stageMap.add(lagSign);

  // Miniature Spanish Galleon sailing across the ocean
  const galleon = new T.Group();
  const hull = inked(new T.Mesh(new T.BoxGeometry(1.4, 0.42, 0.58), darkWoodMat)); hull.position.y = 0.22;
  const mast = inked(new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 1.45, 6), woodMat)); mast.position.y = 0.92;
  const sail = inked(new T.Mesh(new T.BoxGeometry(0.08, 0.82, 0.95), wallMat)); sail.position.set(0.08, 1.02, 0);
  galleon.add(hull, mast, sail);
  stageMap.add(galleon);

  // ── 9. STAGE D: GOVERNOR-GENERAL PALACE DESK & 3D CALENDAR TIMELINE (x = 120) ──
  const stagePalace = new T.Group();
  stagePalace.position.set(120, 0, 0);
  scene.add(stagePalace);

  const palaceFloor = inked(new T.Mesh(new T.BoxGeometry(16, 0.2, 14), mat(0x7c4a2d, 0.65)));
  palaceFloor.position.y = -0.1; palaceFloor.receiveShadow = true;
  const palaceWall = inked(new T.Mesh(new T.BoxGeometry(16, 6.2, 0.3), mat(0xefe1c6, 0.85)));
  palaceWall.position.set(0, 3.1, -3.4);
  const palaceTrim = inked(new T.Mesh(new T.BoxGeometry(16, 0.28, 0.36), goldMat));
  palaceTrim.position.set(0, 1.4, -3.35);
  const desk = inked(new T.Mesh(new T.BoxGeometry(4.2, 1.05, 1.55), darkWoodMat));
  desk.position.set(0, 0.525, 0.2);
  desk.castShadow = desk.receiveShadow = true;
  stagePalace.add(palaceFloor, palaceWall, palaceTrim, desk);

  // Giant Red Stamp / Eraser ("BURADO!") on desk
  const stampGroup = new T.Group();
  const stampHandle = inked(new T.Mesh(new T.CylinderGeometry(0.14, 0.18, 0.62, 10), darkWoodMat));
  stampHandle.position.y = 0.45;
  const stampBase = inked(new T.Mesh(new T.BoxGeometry(0.95, 0.22, 0.55), redMat));
  stampBase.position.y = 0.11;
  stampGroup.add(stampHandle, stampBase);
  stampGroup.position.set(0.3, 1.05, 0.35);
  stagePalace.add(stampGroup);

  // 3 Kinetic Calendar Blocks for 66.0–69.6s (DEC 30 | DEC 31 [shatters!] | JAN 1)
  const blk30Tex = makeLabelTex('#ffffff', '#181527', [{ text: 'DEC', size: 60, y: 72 }, { text: '30', size: 220, y: 315 }], '#181527', '#2b4f8c');
  const blk31Tex = makeLabelTex('#ffffff', '#d63a2f', [{ text: 'DEC', size: 60, y: 72 }, { text: '31', size: 220, y: 315, color: '#d63a2f' }], '#181527', '#d63a2f');
  const blk01Tex = makeLabelTex('#ffffff', '#1f8c84', [{ text: 'JAN', size: 60, y: 72 }, { text: '1', size: 230, y: 315, color: '#1f8c84' }], '#181527', '#1f8c84');
  const blk30 = inked(new T.Mesh(new T.BoxGeometry(1.45, 1.65, 0.26), new T.MeshStandardMaterial({ map: blk30Tex, roughness: 0.45 })));
  const blk31 = inked(new T.Mesh(new T.BoxGeometry(1.45, 1.65, 0.26), new T.MeshStandardMaterial({ map: blk31Tex, roughness: 0.45 })));
  const blk01 = inked(new T.Mesh(new T.BoxGeometry(1.45, 1.65, 0.26), new T.MeshStandardMaterial({ map: blk01Tex, roughness: 0.45 })));
  const calBlocksGroup = new T.Group();
  calBlocksGroup.position.set(0, 2.35, 1.6);
  calBlocksGroup.add(blk30, blk31, blk01);
  stagePalace.add(calBlocksGroup);

  // Shatter shards for DEC 31 block
  const shards = [];
  for (let i = 0; i < 14; i++) {
    const sh = inked(new T.Mesh(new T.BoxGeometry(0.28, 0.28, 0.14), i % 2 === 0 ? redMat : wallMat));
    const ang = (i / 14) * Math.PI * 2;
    sh.userData = { vx: Math.cos(ang) * (2.2 + (i % 3) * 0.8), vy: 1.5 + (i % 4) * 0.7, vz: ((i % 3) - 1) * 1.4 };
    calBlocksGroup.add(sh);
    shards.push(sh);
  }

  // ── 10. SERIES CHARACTER BIBLE (Expressive 2D Stickmen with #181527 outlines & real shadows) ──
  const pedro = actor(scene, {
    headShape: 'bean',
    face: '#fff8ee',
    shirt: '#f2e8d5',
    accent: '#d9532f',
    hair: 'wavy',
    scale: 1.16,
    outfit: ({ path, pose }) => {
      // Colonial camisa red neckerchief + wooden belt
      path([[-0.18, 0.56], [0.18, 0.56]], 0.036, '#5c341d');
      if (pose.holdingSpoon) {
        const rh = pose.hands?.[1] || [0.28, 0.58];
        path([[rh[0], rh[1]], [rh[0] - 0.14, rh[1] + 0.22]], 0.024, '#7a4522');
      }
    },
    head: ({ path, oval, pose }) => {
      if (pose.hat) {
        // Straw Salakot conical hat
        path([[-0.48, 0.22], [0, 0.48], [0.48, 0.22]], 0.032, '#e2be74', true);
        path([[-0.22, 0.24], [0.22, 0.24]], 0.025, '#b83c2a');
      }
      if (pose.sweat) {
        oval(0.29, 0.14, 0.045, 0.075, '#4cc9f0', 0.018);
      }
      if (pose.lightbulb) {
        oval(0.36, 0.34, 0.09, 0.09, '#ffe14d', 0.02);
        path([[0.36, 0.22], [0.36, 0.18]], 0.025, '#181527');
      }
    }
  });

  const rosa = actor(scene, {
    headShape: 'wide',
    face: '#fff8ee',
    shirt: '#147a74',
    accent: '#f2b84b',
    scale: 1.15,
    outfit: ({ path }) => {
      // Cream sari-sari apron
      path([[-0.14, 0.44], [0.14, 0.44], [0.18, 0.72], [-0.18, 0.72]], 0.024, '#fff5e0', true);
    },
    head: ({ oval, path, pose }) => {
      // Traditional hair bun on top
      oval(0, 0.34, 0.15, 0.12, '#181527', 0.022);
      path([[-0.16, 0.27], [0.16, 0.27]], 0.022, '#f2b84b');
      if (pose.angerVein) {
        path([[0.22, 0.18], [0.28, 0.22], [0.22, 0.26]], 0.022, '#ff4040');
        path([[0.32, 0.18], [0.28, 0.22], [0.32, 0.26]], 0.022, '#ff4040');
      }
    }
  });

  const governor = actor(scene, {
    headShape: 'squircle',
    face: '#fff6ea',
    shirt: '#1f335c',
    accent: '#c9382b',
    mustache: 'handlebar',
    scale: 1.22,
    outfit: ({ path, oval }) => {
      // Diagonal red ceremonial sash + gold epaulets
      path([[-0.16, 0.98], [0.18, 0.48]], 0.055, '#d63a2f');
      oval(-0.18, 0.99, 0.07, 0.04, '#f2be42', 0.02);
      oval(0.18, 0.99, 0.07, 0.04, '#f2be42', 0.02);
    },
    head: ({ path, oval }) => {
      // Colonial Officer Bicorn Hat with gold crest
      path([[-0.42, 0.22], [-0.26, 0.48], [0, 0.54], [0.26, 0.48], [0.42, 0.22]], 0.032, '#18243d', true);
      oval(0, 0.36, 0.06, 0.06, '#f2be42', 0.018);
    }
  });

  const town1 = actor(scene, { headShape: 'bean', shirt: '#d98c36', accent: '#fff2d6', scale: 1.1 });
  const town2 = actor(scene, { headShape: 'oval', shirt: '#b84b68', accent: '#ffe18c', scale: 1.08 });
  const town3 = actor(scene, { headShape: 'tapered', shirt: '#3a6ea5', accent: '#f4d35e', scale: 1.12 });

  // ── 11. 2D COMIC CAPTIONS & VFX HUD OVERLAY (comic-captions-vfx + animation-post-finish) ──
  const hud = document.createElement('canvas');
  hud.width = w; hud.height = h;
  const hctx = hud.getContext('2d');
  const hudTex = new T.CanvasTexture(hud);
  hudTex.colorSpace = T.SRGBColorSpace;
  hudTex.minFilter = T.LinearFilter;
  const hudScene = new T.Scene();
  const hudCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  hudScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false })));

  // Exact 1–2 word caption cues synced to the verified 91.09s Tagalog voiceover
  const CUES = [
    [0.05, 0.72, 'NANGUTANG', '#FFE14D'], [0.72, 1.48, 'ANG LALAKING ITO'], [1.48, 2.77, 'ISANG SAKONG BIGAS', '#FFE14D'],
    [3.04, 3.95, 'SINADYANG PILIIN'], [3.95, 5.10, 'ARAW NG BAYARAN', '#FFE14D'], [5.10, 6.20, 'NA ALAM NIYANG'], [6.20, 7.56, 'HINDI DARATING!', '#FF595E'],
    [8.61, 9.55, 'ISANG LUNES'], [9.55, 10.42, 'SA MAYNILA', '#FFE14D'], [10.65, 11.75, 'PUMUNTA SI PEDRO'], [11.75, 13.03, 'KAY ALING ROSA', '#FFE14D'],
    [13.44, 14.12, 'ALING ROSA!'], [14.33, 15.25, 'PAUTANG PO'], [15.25, 16.18, 'ISANG SAKO', '#FFE14D'], [16.44, 17.55, 'MAGBABAYAD AKO'], [17.55, 18.60, 'DISYEMBRE 31!', '#FFE14D'],
    [19.15, 20.94, 'NAPATAAS ANG KILAY'], [21.33, 22.18, 'BUKAS NA \'YON!', '#FF595E'], [22.43, 23.83, 'YUNG HULING BUKAS'], [24.01, 25.37, 'DALAWANG PASKO!', '#FFE14D'],
    [25.84, 27.75, 'NGUMITI SI PEDRO'], [28.09, 29.37, 'ISULAT SA PAPEL!', '#FFE14D'],
    [29.81, 31.15, 'KAYA IBINIGAY'], [31.15, 32.44, 'ISANG SAKONG BIGAS', '#FFE14D'],
    [33.34, 34.23, 'PAGDATING NG GABI'], [34.49, 36.18, 'MAHIMBING NATULOG'],
    [36.46, 38.29, 'NANG MAGISING SIYA'], [38.53, 40.10, 'NAGULAT ANG BAYAN!', '#FF595E'],
    [40.37, 41.75, 'MULA LUNES...'], [41.97, 43.63, 'NAGING MIYERKULES!', '#FFE14D'],
    [43.91, 45.35, 'MAS NAKAKAPAGTAKA'], [45.59, 46.81, 'BAGONG TAON AGAD!', '#FFE14D'],
    [47.28, 48.82, 'PAANO NANGYARI?', '#FF595E'],
    [49.50, 51.53, 'PANAHON NG KASTILA'], [51.76, 53.30, 'ISANG ARAW HULI', '#FFE14D'], [53.30, 54.64, 'ANG PILIPINAS'], [54.82, 56.84, 'SA KARATIG ASYA', '#FFE14D'],
    [57.24, 58.65, 'TAONG 1844', '#FFE14D'], [58.65, 60.17, 'INIUTOS NG GOBERNADOR'], [60.46, 62.60, 'BURAHIN ANG ARAW!', '#FF595E'], [62.60, 65.68, 'SA KALENDARYO', '#FFE14D'],
    [66.04, 67.60, 'DISYEMBRE 30...'], [67.60, 69.53, 'DIRETSO ENERO 1!', '#FFE14D'],
    [69.88, 70.68, 'IBIG SABIHIN'], [70.90, 72.80, 'HINDI DUMATING', '#FF595E'], [72.80, 74.74, 'ARAW NG BAYARAN!', '#FFE14D'],
    [75.45, 76.75, 'TUWANG-TUWA'], [76.75, 78.08, 'NAGSASAING!', '#FFE14D'],
    [78.54, 80.10, 'BAGO MAKASUBO...'], [80.31, 81.98, 'MAY KUMATOK!', '#FF595E'],
    [82.28, 83.19, 'SI ALING ROSA!', '#FF595E'], [83.39, 84.79, 'HAWAK ANG LISTAHAN', '#FFE14D'],
    [85.20, 85.67, 'PEDRO!', '#FF595E'], [85.92, 88.13, 'PETSA LANG BINURA'], [88.37, 89.13, 'YUNG UTANG MO...', '#FFE14D'], [89.33, 91.50, 'AKO ANG MAGBURA!', '#FF595E']
  ];

  function drawHUD(t, showText) {
    hctx.clearRect(0, 0, w, h);

    // Subtle cinematic comic vignette (animation-post-finish polish baked cleanly)
    const vig = hctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.34, w * 0.5, h * 0.5, h * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(24,18,38,0.28)');
    hctx.fillStyle = vig;
    hctx.fillRect(0, 0, w, h);

    // Radial Anime Speed Lines during high-impact beats (calendar skip, stamp slam, Aling Rosa reveal)
    const speedActive =
      (t >= 41.7 && t <= 43.7) ||
      (t >= 62.2 && t <= 63.6) ||
      (t >= 80.1 && t <= 81.3) ||
      (t >= 82.2 && t <= 85.8);
    if (speedActive) {
      const jitter = Math.floor(t * 24) * 0.19;
      hctx.save();
      hctx.translate(w / 2, h * 0.44);
      hctx.strokeStyle = (t >= 82.2) ? 'rgba(255,65,65,0.45)' : 'rgba(24,21,39,0.42)';
      hctx.lineWidth = 5;
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + jitter;
        const r0 = w * (0.36 + (i % 3) * 0.05);
        const r1 = h * 0.85;
        hctx.beginPath();
        hctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
        hctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        hctx.stroke();
      }
      hctx.restore();
    }

    // Comic VFX pop-up callout badges
    const uiScale = w / 1080;
    function drawBadge(text, bx, by, bg, fg, sc) {
      if (sc <= 0.01) return;
      hctx.save();
      hctx.translate(bx, by);
      hctx.scale(sc * uiScale, sc * uiScale);
      hctx.font = '900 52px "Arial Black", sans-serif';
      const tw = Math.min(900, hctx.measureText(text).width + 56);
      hctx.fillStyle = bg;
      hctx.strokeStyle = '#181527';
      hctx.lineWidth = 10;
      hctx.beginPath();
      hctx.roundRect(-tw / 2, -44, tw, 88, 22);
      hctx.fill(); hctx.stroke();
      hctx.fillStyle = fg;
      hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
      hctx.fillText(text, 0, 2, tw - 36);
      hctx.restore();
    }

    if (t >= 23.8 && t <= 25.5) drawBadge('2 PASKO!!', w * 0.5, h * 0.20, '#FFE14D', '#181527', spring(t, 23.8, 0.25));
    if (t >= 33.4 && t <= 36.1) drawBadge('Zzz...', w * 0.68, h * 0.28, '#2b345c', '#FFE14D', 0.9 + Math.sin(t * 4) * 0.08);
    if (t >= 47.2 && t <= 48.9) drawBadge('? ? ?', w * 0.5, h * 0.22, '#FFFFFF', '#d63a2f', spring(t, 47.2, 0.25));
    if (t >= 62.3 && t <= 65.5) drawBadge('BURADO!', w * 0.5, h * 0.23, '#d63a2f', '#FFE14D', spring(t, 62.3, 0.22));
    if (t >= 80.1 && t <= 81.8) drawBadge('TOK! TOK! TOK!', w * 0.5, h * 0.22, '#FF595E', '#FFFFFF', spring(t, 80.1, 0.2));

    // Bold 1–2 word comic captions around 70% height (comic-captions-vfx)
    if (showText) {
      let active = null;
      for (let i = 0; i < CUES.length; i++) {
        if (t >= CUES[i][0] && t < CUES[i][1]) { active = CUES[i]; break; }
      }
      if (active) {
        const [st, , text, accentCol] = active;
        const pop = clamp(spring(t, st, 0.14, 1.9), 0.72, 1.08);
        hctx.save();
        hctx.translate(w * 0.5, h * 0.72);
        hctx.scale(pop * uiScale, pop * uiScale);
        hctx.font = '900 76px "Arial Black", "Impact", sans-serif';
        hctx.textAlign = 'center';
        hctx.textBaseline = 'middle';
        hctx.lineJoin = 'round';
        const maxW = 920;
        // Hard drop shadow
        hctx.fillStyle = 'rgba(24,21,39,0.72)';
        hctx.fillText(text, 6, 9, maxW);
        // Heavy dark ink outline
        hctx.strokeStyle = '#181527';
        hctx.lineWidth = 20;
        hctx.strokeText(text, 0, 0, maxW);
        // Crisp white or punchline accent fill
        hctx.fillStyle = accentCol || '#FFFFFF';
        hctx.fillText(text, 0, 0, maxW);
        hctx.restore();
      }
    }
    hudTex.needsUpdate = true;
  }

  // ── 12. CAMERA SHOTS & IMPACT SHAKE TRIGGERS ──
  const SHAKES = [
    { time: 62.35, amp: 0.26, dur: 0.35 },
    { time: 67.30, amp: 0.24, dur: 0.35 },
    { time: 80.12, amp: 0.20, dur: 0.22 },
    { time: 80.42, amp: 0.22, dur: 0.22 },
    { time: 80.72, amp: 0.25, dur: 0.26 },
    { time: 88.14, amp: 0.18, dur: 0.24 }
  ];

  function updateCamera(t) {
    let eye = [0, 2.2, 6.2], target = [0, 1.4, 0], fov = 42, roll = 0;

    if (t < 2.8) {
      // Hook: Aerial crane-down into Pedro hefting rice sack
      const u = smooth(t / 2.8);
      eye = lerp3([-4.2, 7.5, 11.5], [-0.4, 1.95, 4.9], u);
      target = lerp3([0, 1.5, -1.0], [0.1, 1.38, 0.2], u);
      fov = mix(48, 38, u);
    } else if (t < 7.8) {
      // Dolly-in on Pedro + floating DEC 31 calendar
      const u = smooth((t - 2.8) / 5.0);
      eye = lerp3([-0.4, 1.95, 4.9], [0.25, 1.75, 3.65], u);
      target = lerp3([0.1, 1.38, 0.2], [0.35, 1.62, 0.1], u);
      fov = mix(38, 32, u);
    } else if (t < 8.6) {
      // Snappy Whip-Pan into Aling Rosa's Tindahan
      const u = whipMix(t, 7.8, 8.6, 3.2);
      eye = lerp3([0.25, 1.75, 3.65], [-3.8, 2.0, 5.2], u);
      target = lerp3([0.35, 1.62, 0.1], [0.0, 1.45, -2.2], u);
      fov = 42 + Math.sin(u * Math.PI) * 14;
    } else if (t < 13.4) {
      // Foreground parallax lateral dolly as Pedro walks up to Tindahan
      const u = smooth((t - 8.6) / 4.8);
      eye = lerp3([-3.8, 2.0, 5.2], [1.6, 1.85, 3.8], u);
      target = lerp3([-0.5, 1.45, -1.8], [0.0, 1.4, -2.0], u);
      fov = 40;
    } else if (t < 18.6) {
      // Medium 2-shot at counter
      const u = smooth((t - 13.4) / 5.2);
      eye = lerp3([1.6, 1.85, 3.8], [0.8, 1.72, 2.85], u);
      target = lerp3([0.0, 1.4, -2.0], [0.0, 1.45, -2.0], u);
      fov = 38;
    } else if (t < 25.6) {
      // Telephoto deadpan zoom punch on Aling Rosa
      const u = clamp((t - 18.6) / 0.35);
      eye = [0.2, 1.78, 1.55];
      target = [0.15, 1.58, -2.6];
      fov = mix(38, 26, backOut(u, 1.2));
    } else if (t < 29.6) {
      // Reverse close-up on smug Pedro
      const u = smooth((t - 25.6) / 4.0);
      eye = lerp3([-1.4, 1.72, 1.2], [-1.0, 1.68, 0.85], u);
      target = [-0.55, 1.5, -1.35];
      fov = 30;
    } else if (t < 32.6) {
      // Medium 2-shot: Aling Rosa scribbles & hands over rice sack
      const u = smooth((t - 29.6) / 3.0);
      eye = lerp3([0.8, 1.8, 2.9], [1.4, 1.9, 3.5], u);
      target = [0.0, 1.35, -2.0];
      fov = 39;
    } else if (t < 33.3) {
      // Whip-Pan to Stage B (Pedro's Nighttime Bedroom, x = 40)
      const u = whipMix(t, 32.6, 33.3, 3.2);
      eye = lerp3([1.4, 1.9, 3.5], [38.4, 2.1, 3.6], u);
      target = lerp3([0.0, 1.35, -2.0], [38.4, 1.0, -1.2], u);
      fov = 40 + Math.sin(u * Math.PI) * 14;
    } else if (t < 36.3) {
      // Gentle dolly over sleeping Pedro
      const u = smooth((t - 33.3) / 3.0);
      eye = lerp3([38.4, 2.1, 3.6], [39.1, 1.9, 2.7], u);
      target = [38.4, 0.95, -1.2];
      fov = 38;
    } else if (t < 40.3) {
      // Morning snap back to Manila Town Plaza (x = 0) — shocked townsfolk!
      const u = smooth((t - 36.3) / 4.0);
      eye = lerp3([0.0, 3.8, 9.2], [0.4, 2.1, 5.8], u);
      target = [0.0, 1.8, -1.0];
      fov = mix(46, 40, u);
    } else if (t < 44.0) {
      // Dramatic low-angle orbit on Giant Town Calendar flipping Monday -> Wednesday
      const u = smooth((t - 40.3) / 3.7);
      const ang = mix(-0.35, 0.32, u);
      eye = [Math.sin(ang) * 4.6, 2.35, -1.2 + Math.cos(ang) * 4.6];
      target = [0, 2.5, -1.1];
      fov = 36;
    } else if (t < 47.1) {
      // Wide festive shock shot with 1845 fireworks
      const u = smooth((t - 44.0) / 3.1);
      eye = lerp3([0.2, 2.1, 6.2], [-0.4, 2.4, 7.6], u);
      target = [0, 2.5, -1.2];
      fov = 44;
    } else if (t < 49.0) {
      // Telephoto zoom punch on confused townsperson
      const u = clamp((t - 47.1) / 0.35);
      eye = [-1.8, 1.65, 3.4];
      target = [-2.2, 1.48, 0.8];
      fov = mix(42, 27, backOut(u, 1.2));
    } else if (t < 57.0) {
      // Stage C: Orbiting 3D Asia-Pacific Ocean Map (x = 80)
      const u = smooth((t - 49.0) / 8.0);
      const ang = mix(-0.48, 0.42, u);
      const r = mix(10.5, 8.2, u);
      eye = [80 + Math.sin(ang) * r, mix(6.2, 4.6, u), Math.cos(ang) * r];
      target = [80.2, 1.2, 0.0];
      fov = 40;
    } else if (t < 65.8) {
      // Stage D: Governor-General's Palace Desk (x = 120)
      const u = smooth((t - 57.0) / 8.8);
      eye = lerp3([120 - 1.6, 2.2, 4.8], [120 + 0.5, 1.95, 3.2], u);
      target = [120, 1.5, -0.1];
      fov = t >= 62.2 ? mix(38, 30, clamp((t - 62.2) / 0.25)) : 38;
    } else if (t < 69.6) {
      // Kinetic 3-Block Calendar Timeline (DEC 30 | DEC 31 shatters | JAN 1)
      const u = smooth((t - 65.8) / 3.8);
      eye = lerp3([120, 2.4, 8.2], [120, 2.35, 7.2], u);
      target = [120, 2.35, 1.6];
      fov = 39;
    } else if (t < 75.2) {
      // Stage B: Back to Pedro's House (x = 40) — victorious happy dance!
      const u = smooth((t - 69.6) / 5.6);
      eye = lerp3([40.0, 2.0, 5.2], [40.8, 1.85, 4.0], u);
      target = [40.5, 1.35, -0.8];
      fov = 40;
    } else if (t < 82.1) {
      // Cozy Kitchen Palayok Shot -> Freeze on BOOM! BOOM! BOOM! knocks
      const u = smooth((t - 75.2) / 6.9);
      eye = lerp3([40.4, 1.9, 2.6], [40.2, 1.8, 2.2], u);
      target = [40.4, 1.32, -1.5];
      fov = t >= 80.1 ? mix(38, 32, clamp((t - 80.1) / 0.25)) : 38;
    } else if (t < 85.1) {
      // Dramatic low-angle doorway reveal of Aling Rosa!
      const u = smooth((t - 82.1) / 3.0);
      eye = lerp3([42.1, 1.45, 0.9], [42.2, 1.5, 0.2], u);
      target = [42.15, 1.55, -2.95];
      fov = mix(36, 28, u);
    } else if (t < 88.3) {
      // Tight intense zoom on Aling Rosa waving LISTAHAN
      const u = clamp((t - 85.1) / 0.3);
      eye = [42.15, 1.52, -0.45];
      target = [42.3, 1.55, -2.95];
      fov = mix(34, 24, backOut(u, 1.2));
    } else {
      // Final Payoff 2-Shot: Towering Aling Rosa & terrified sweating Pedro
      const u = smooth((t - 88.3) / 3.3);
      eye = lerp3([41.5, 1.85, 3.2], [41.6, 1.78, 2.65], u);
      target = [41.45, 1.42, -1.8];
      fov = mix(40, 34, u);
    }

    // Handheld micro-breathing
    eye[0] += Math.sin(t * 1.65 + 0.4) * 0.022;
    eye[1] += Math.cos(t * 1.25 + 1.1) * 0.016;

    // Impact camera shakes
    for (let i = 0; i < SHAKES.length; i++) {
      const sh = SHAKES[i];
      const d = shake(t, sh.time, sh.dur, sh.amp, 54);
      eye[0] += d[0]; eye[1] += d[1]; roll += d[2] * 0.15;
    }

    aim(camera, eye, target, fov, roll);
  }

  // ── 13. MAIN DETERMINISTIC FRAME UPDATE ──
  function updateScene(t) {
    // Sky & lighting mood transitions
    const isNight = t >= 32.8 && t < 36.3;
    const isInterior = (t >= 32.8 && t < 36.3) || (t >= 57.0 && t < 91.7);
    const isMap = t >= 49.0 && t < 57.0;
    const skyCol = isNight ? 0x1a1d38 : isMap ? 0x76c7e8 : (t >= 82.1 ? 0x3b232a : 0x8fd3f4);
    scene.background.setHex(skyCol);
    scene.fog.color.setHex(skyCol);
    scene.fog.density = isMap ? 0.006 : isNight ? 0.018 : 0.008;

    sun.intensity = isNight ? 0.45 : isInterior ? 1.75 : 2.35;
    sun.color.setHex(isNight ? 0x8ea8ff : 0xffe8c2);
    hemi.intensity = isNight ? 0.45 : 0.95;

    // Keep shadow camera centered on active stage
    const stageX = t >= 69.6 || (t >= 32.8 && t < 36.3) ? 40 : (t >= 57.0 && t < 69.6) ? 120 : (t >= 49.0 && t < 57.0) ? 80 : 0;
    sun.position.set(stageX + 14, 24, 16);
    sun.target.position.set(stageX, 0, 0);
    sun.target.updateMatrixWorld();

    // Practical warm hearth light inside Pedro's house
    if (stageX === 40) {
      practical.position.set(41.5, 1.3, -1.1);
      practical.intensity = isNight ? 1.8 : 2.6 + Math.sin(t * 9) * 0.3;
      practical.color.setHex(0xff9b3d);
    } else {
      practical.intensity = 0;
    }

    // Living 3D background motion (clouds, swaying trees, ocean scroll, passing cart, galleon, steam)
    cloudGroup.position.x = stageX;
    cloudGroup.visible = !isInterior || isMap;
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.cg.position.x = (((c.sx + t * c.sp + 36) % 72) + 72) % 72 - 36;
    }
    for (let i = 0; i < swayNodes.length; i++) {
      const s = swayNodes[i];
      s.node.rotation.z = Math.sin(t * s.speed + s.phase) * s.amp;
    }
    oceanTex.offset.x = (t * 0.08) % 1;
    oceanTex.offset.y = (t * 0.03) % 1;

    // Passing wooden spoked cart in Plaza foreground parallax
    const cartX = -14 + ((t * 2.4) % 28);
    passingCart.position.set(cartX, 0, 2.35);
    passingCart.rotation.y = 0;
    passingCart.visible = stageX === 0 && (t < 15.0 || (t >= 36.3 && t < 49.0));
    passingCart.userData.wheels.forEach(w => { w.rotation.z = -cartX * 1.45; });

    // Galleon bobbing on Asia-Pacific Map
    galleon.position.set(-2.2 + Math.sin(t * 0.4) * 1.6, 0.06 + Math.sin(t * 2.8) * 0.06, 2.2);
    galleon.rotation.y = 0.4 + Math.cos(t * 0.4) * 0.25;
    galleon.rotation.z = Math.sin(t * 2.2) * 0.08;
    lagSign.position.y = 2.75 + Math.sin(t * 2.6) * 0.12;

    // Steam puffs rising from palayok
    for (let i = 0; i < steamPuffs.length; i++) {
      const cyc = (t * 0.85 + i / steamPuffs.length) % 1;
      steamPuffs[i].position.set(Math.sin(t * 2 + i) * 0.16, 1.48 + cyc * 1.35, Math.cos(t * 1.7 + i) * 0.1);
      const sc = Math.sin(cyc * Math.PI) * 1.1;
      steamPuffs[i].scale.setScalar(Math.max(0.01, sc));
    }

    // Plaza Calendar Monolith visibility & tear-off animation (40.3–47.5s)
    plazaCalGroup.visible = t >= 36.3 && t < 49.0;
    if (t >= 41.7) {
      const u = clamp((t - 41.7) / 0.85);
      calTearPage.position.set(u * 4.5, 2.55 + Math.sin(u * Math.PI) * 1.6 - u * 1.4, 0.32 + u * 2.4);
      calTearPage.rotation.set(u * 2.2, u * 1.8, -u * 2.6);
      calTearPage.visible = u < 0.99;
    } else {
      calTearPage.position.set(0, 2.55, 0.32);
      calTearPage.rotation.set(0, 0, 0);
      calTearPage.visible = true;
    }

    // Fireworks burst (44.8–47.0s)
    sparkGroup.visible = t >= 44.8 && t < 47.0;
    if (sparkGroup.visible) {
      const u = clamp((t - 44.8) / 1.8);
      for (let i = 0; i < sparks.length; i++) {
        const d = sparks[i].userData;
        sparks[i].position.set(d.dx * u * 2.1, d.dy * u * 2.1 - u * u * 1.4, d.dz * u);
        sparks[i].scale.setScalar(Math.max(0.01, 1 - u));
      }
    }

    // Floating DEC 31 calendar in Hook (2.7–7.8s)
    floatCal.visible = t >= 2.7 && t < 7.8;
    if (floatCal.visible) {
      const sc = spring(t, 2.7, 0.35);
      floatCal.scale.setScalar(sc);
      floatCal.position.set(0.68, 2.25 + Math.sin(t * 3.0) * 0.08, 0.15);
      floatCal.scale.multiplyScalar(0.76);
      floatCal.rotation.y = -0.25 + Math.sin(t * 2.0) * 0.12;
    }

    // 2 Pasko Parol stars (23.8–25.6s)
    parols.forEach((p, idx) => {
      p.visible = t >= 23.8 && t < 25.6;
      if (p.visible) {
        const sc = spring(t, 23.8 + idx * 0.14, 0.25);
        p.scale.set(sc, sc, sc * 0.35);
        p.position.set(idx === 0 ? -0.95 : 1.15, 2.45 + Math.sin(t * 5 + idx) * 0.08, -2.1);
        p.rotation.y = t * 2.5;
      }
    });

    // Governor's Stamp Slam (62.35s) & 3-Block Calendar Timeline (65.8–69.6s)
    const slamU = t >= 62.1 && t < 63.2 ? clamp((t - 62.1) / 0.25) : 0;
    stampGroup.position.set(0.35, 1.05 + (t < 62.35 && t >= 60.5 ? 0.85 * (1 - slamU) : 0), 0.35);
    calBlocksGroup.visible = t >= 65.8 && t < 69.6;
    if (calBlocksGroup.visible) {
      const shU = t >= 67.3 ? clamp((t - 67.3) / 0.9) : 0;
      const closeGap = t >= 67.5 ? smooth((t - 67.5) / 0.55) : 0;
      blk30.position.set(mix(-1.85, -0.82, closeGap), 0, 0);
      blk01.position.set(mix(1.85, 0.82, closeGap), 0, 0);
      blk31.position.set(0, 0, 0);
      blk31.visible = t < 67.3;
      shards.forEach(sh => {
        sh.visible = shU > 0 && shU < 0.98;
        if (sh.visible) {
          const d = sh.userData;
          sh.position.set(d.vx * shU, d.vy * shU - 3.2 * shU * shU, d.vz * shU);
          sh.rotation.set(shU * 7, shU * 5, shU * 6);
          sh.scale.setScalar(Math.max(0.01, 1 - shU));
        }
      });
    }

    // Pedro's House Door Shake (80.1–81.2s) & Dramatic Swing Open (82.0–83.0s)
    if (t >= 82.0) {
      doorPivot.rotation.y = -mix(0, 1.72, smooth((t - 82.0) / 0.75));
    } else if (t >= 80.1 && t < 81.2) {
      doorPivot.rotation.y = Math.sin(t * 58) * 0.07;
    } else {
      doorPivot.rotation.y = 0;
    }

    // ── 14. EXPRESSIVE WHOLE-BODY CHARACTER ACTING & PERSISTENT PROP CONTINUITY ──
    const blink = (t % 3.6) > 3.45 ? 1 : 0;
    const talk = (active) => active ? 0.35 + Math.abs(Math.sin(t * 22)) * 0.55 : 0;

    // Hide off-stage actors cleanly
    const hide = (a) => a.pose(camera, { at: [0, -20, 0], shadow: false });
    hide(pedro); hide(rosa); hide(governor); hide(town1); hide(town2); hide(town3);
    heroSack.visible = false;
    listahan.visible = false;

    if (t < 7.8) {
      // Hook: Pedro smugly holding rice sack in Manila plaza
      pedro.pose(camera, {
        at: [-0.2, 0, 0.2],
        hip: [0, 0.56 + Math.sin(t * 3.5) * 0.02],
        lean: 0.04,
        tilt: Math.sin(t * 2.2) * 0.04,
        gaze: t >= 2.7 ? 0.65 : 0,
        blink,
        expression: 'smug',
        hat: true,
        lightbulb: t >= 3.2,
        hands: [[-0.25, 0.92], t >= 2.8 ? [0.46, 0.98] : [0.28, 0.58]]
      });
      heroSack.visible = true;
      heroSack.position.set(-0.62, 0.95 + Math.sin(t * 3.5) * 0.02, 0.25);
      heroSack.rotation.set(0, 0.2, 0.38);
    } else if (t < 32.6) {
      // Aling Rosa's Tindahan Scene (8.6–32.6s)
      const walkU = clamp((t - 8.6) / 3.4);
      const px = mix(-4.8, -0.55, smooth(walkU));
      const stride = walkU < 1 ? Math.sin(t * 11) * 0.16 : 0;
      const pedroTalk = (t >= 13.44 && t <= 18.6) || (t >= 28.09 && t <= 29.37);
      const rosaTalk = (t >= 21.33 && t <= 25.37);

      pedro.pose(camera, {
        at: [px, 0, -1.25],
        hip: [0, 0.56 + Math.abs(stride) * 0.14],
        lean: walkU < 1 ? 0.08 : 0.04,
        gaze: 0.45,
        blink,
        hat: true,
        expression: t >= 25.6 ? 'smug' : 'happy',
        mouth: talk(pedroTalk),
        feet: [[-0.14 + stride, 0.02], [0.14 - stride, 0.02]],
        hands: t >= 31.2 ? [[-0.22, 0.85], [0.24, 0.85]] : (pedroTalk ? [[-0.22, 0.68], [0.42, 0.88]] : [[-0.26, 0.56], [0.26, 0.56]])
      });

      rosa.pose(camera, {
        at: [0.25, 0, -2.55],
        hip: [0, 0.58],
        lean: rosaTalk ? -0.06 : 0,
        gaze: -0.45,
        blink,
        angerVein: t >= 18.8 && t <= 25.6,
        expression: t >= 18.8 && t <= 25.6 ? 'angry' : 'deadpan',
        mouth: talk(rosaTalk),
        hands: rosaTalk ? [[-0.38, 0.94], [0.25, 0.68]] : [[-0.18, 0.66], [0.18, 0.66]]
      });

      // Listahan pops in at 27.8s and Aling Rosa writes on it at 29.8–32.0s
      if (t >= 27.8) {
        listahan.visible = true;
        const sc = spring(t, 27.8, 0.28);
        listahan.scale.setScalar(sc * 0.72);
        listahan.position.set(0.32, 1.38, -2.18);
        listahan.rotation.set(-0.3, -0.2, 0);
      }

      // Rice sack slides across counter onto Pedro at 31.0s
      if (t >= 30.8) {
        heroSack.visible = true;
        const slideU = smooth((t - 30.8) / 0.85);
        heroSack.position.set(mix(0.65, -0.55, slideU), mix(1.06, 0.98, slideU), mix(-2.65, -1.15, slideU));
        heroSack.rotation.set(0, 0, 0);
      }
    } else if (t < 36.3) {
      // Nighttime Bedroom: Pedro sleeping happily hugging his rice sack
      pedro.pose(camera, {
        at: [38.2, 0.55, -1.2],
        hip: [0, 0.42],
        tilt: 0.15,
        blink: 1,
        expression: 'happy',
        hands: [[-0.15, 0.68], [0.22, 0.65]]
      });
      heroSack.visible = true;
      heroSack.position.set(38.65, 0.68, -1.05);
      heroSack.rotation.set(0, 0, -0.55);
    } else if (t < 49.0) {
      // Morning Plaza Shock: 3 townsfolk jumping & gaping at the Town Calendar!
      const hop = Math.abs(Math.sin(t * 7.5)) * (t < 46.8 ? 0.12 : 0.02);
      town1.pose(camera, { at: [-2.2, 0, 0.8], hip: [0, 0.56 + hop], expression: t >= 47.0 ? 'deadpan' : 'surprised', gaze: 0.35, hands: [[-0.36, 1.05], [0.36, 1.05]] });
      town2.pose(camera, { at: [2.1, 0, 0.6], hip: [0, 0.56 + hop * 0.8], expression: 'surprised', gaze: -0.4, hands: [[-0.32, 1.08], [0.32, 1.08]] });
      town3.pose(camera, { at: [-0.8, 0, 1.9], hip: [0, 0.56 + hop * 0.9], expression: 'surprised', gaze: 0.2, hands: [[-0.34, 0.95], [0.34, 1.02]] });
    } else if (t < 57.0) {
      // Stage C: Asia-Pacific Map (no stickmen needed, pure diorama focus!)
    } else if (t < 65.8) {
      // Stage D: Governor-General Narciso Clavería slamming BURADO stamp!
      const raiseArm = t >= 60.5 && t < 62.35;
      const slammed = t >= 62.35;
      governor.pose(camera, {
        at: [120, 0, -0.95],
        hip: [0, 0.58],
        lean: slammed ? 0.08 : 0,
        blink,
        expression: slammed ? 'smug' : 'angry',
        mouth: talk(t >= 58.6 && t <= 63.0),
        hands: [[-0.28, 0.62], raiseArm ? [0.35, 1.25] : [0.32, 0.72]]
      });
    } else if (t < 69.6) {
      // Kinetic 3-Block Calendar Timeline
    } else if (t < 82.1) {
      // Stage B: Pedro dancing happily (69.6–75.2) -> cooking rice in palayok (75.2–80.1) -> FREEZE on knocks!
      const isDance = t < 75.2;
      const isShock = t >= 80.1;
      const danceY = isDance ? Math.abs(Math.sin(t * 9.5)) * 0.16 : 0;
      pedro.pose(camera, {
        at: [40.75, 0, -0.85],
        hip: [0, 0.56 + danceY],
        lean: isShock ? -0.1 : (isDance ? Math.sin(t * 6) * 0.08 : 0.05),
        gaze: isShock ? 0.85 : 0.3,
        blink: isShock ? 0 : blink,
        sweat: isShock,
        holdingSpoon: !isDance,
        expression: isShock ? 'surprised' : 'happy',
        mouth: isShock ? 0.9 : 0,
        hands: isDance
          ? [[-0.42, 1.12 + Math.sin(t * 9) * 0.12], [0.42, 1.12 - Math.sin(t * 9) * 0.12]]
          : isShock
            ? [[-0.36, 0.98], [0.38, 1.04]]
            : [[-0.24, 0.62], [0.36 + Math.sin(t * 6) * 0.08, 0.85]]
      });
      heroSack.visible = true;
      heroSack.position.set(39.6, 0, -1.25);
      heroSack.rotation.set(0, 0.25, 0);
    } else {
      // Final Payoff (82.1–91.6s): Aling Rosa in doorway with LISTAHAN + terrified shrinking Pedro!
      const rosaTalk = t >= 85.2 && t <= 90.85;
      rosa.pose(camera, {
        at: [42.3, 0, -2.95],
        hip: [0, 0.60],
        lean: -0.06,
        gaze: -0.5,
        angerVein: true,
        expression: 'angry',
        mouth: talk(rosaTalk),
        hands: [[-0.42, 0.98], [0.32, 0.72]]
      });
      listahan.visible = true;
      listahan.scale.setScalar(0.82);
      listahan.position.set(41.78, 1.48 + Math.sin(t * 8) * (rosaTalk ? 0.05 : 0.01), -2.65);
      listahan.rotation.set(0, -0.35, Math.sin(t * 10) * (rosaTalk ? 0.08 : 0));

      const tremble = Math.sin(t * 48) * 0.03;
      pedro.pose(camera, {
        at: [40.55 + tremble, 0, -0.75],
        hip: [0, 0.46],
        lean: -0.14,
        gaze: 0.75,
        sweat: true,
        expression: 'surprised',
        mouth: t >= 84.8 && t <= 85.5 ? 0.85 : 0.25,
        hands: [[-0.32, 0.95], [0.32, 0.95]]
      });
      heroSack.visible = true;
      heroSack.position.set(39.6, 0, -1.25);
    }
  }

  function drawAt(t, showText = true) {
    t = clamp(t, 0, DURATION);
    updateCamera(t);
    updateScene(t);
    drawHUD(t, showText);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  return {
    duration: DURATION,
    renderer,
    ready: Promise.resolve(),
    drawAt
  };
}
