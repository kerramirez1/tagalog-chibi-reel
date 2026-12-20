// Tsutomu Yamaguchi — The Man Who Survived Both Atomic Bombs
// 9:16 (1080x1920), 60 fps, 67.20s — PBR 3D Toy-Diorama World + Expressive 2D Stickmen

function createStory(T, cv, w, h) {
  // ── 1. RENDERER & PBR COLOR/SHADOW SETUP ──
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
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;

  const S = stickmanKit(T);
  const { mix, backOut, spring, whipMix, shake, keys, aim, limb, actor } = S;
  const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

  const scene = new T.Scene();
  scene.background = new T.Color(0x8bc6ec);
  scene.fog = new T.FogExp2(0x9ecae8, 0.011);

  const camera = new T.PerspectiveCamera(42, w / h, 0.1, 220);

  // ── 2. LIGHTING RIG (Hemisphere + Shadow-Casting Sun + Shelter/Office Point Lights) ──
  const hemi = new T.HemisphereLight(0xfff5e4, 0x4b5d67, 0.95);
  scene.add(hemi);

  const sun = new T.DirectionalLight(0xfff1d6, 2.35);
  sun.position.set(16, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 95;
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const rimLight = new T.DirectionalLight(0x8ec5fc, 0.55);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  const lanternLight = new T.PointLight(0xff9c38, 0, 16, 1.6);
  lanternLight.castShadow = false;
  scene.add(lanternLight);

  // ── 3. PROCEDURAL PBR TEXTURES (Matte Asphalt, Grass, Wood, Concrete, Paper) ──
  function makeCanvasTex(size, drawFn, repX = 1, repY = 1) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    drawFn(g, size);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repX, repY);
    tex.anisotropy = 4;
    return tex;
  }

  function makeSignTex(sw, sh, bg, border, lines, textColor = '#181527') {
    const c = document.createElement('canvas');
    c.width = sw; c.height = sh;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, sw, sh);
    g.strokeStyle = border;
    g.lineWidth = Math.max(8, Math.round(sh * 0.05));
    g.strokeRect(12, 12, sw - 24, sh - 24);
    g.fillStyle = textColor;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((ln) => {
      g.font = ln.font;
      g.fillStyle = ln.color || textColor;
      g.fillText(ln.text, sw / 2, ln.y);
    });
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  const grassTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#5c9a4c';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = i % 3 === 0 ? '#6fb05a' : i % 3 === 1 ? '#4a853c' : '#78b863';
      g.fillRect((i * 73) % s, (i * 131) % s, 4, 8);
    }
  }, 8, 8);

  const scorchTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#595047';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 800; i++) {
      g.fillStyle = i % 2 === 0 ? '#474039' : '#6f6458';
      g.fillRect((i * 97) % s, (i * 61) % s, 5, 5);
    }
  }, 6, 6);

  const asphaltTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#484d57';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1200; i++) {
      const v = 60 + ((i * 37) % 28);
      g.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      g.fillRect((i * 53) % s, (i * 89) % s, 3, 3);
    }
    g.fillStyle = '#e8dec8';
    g.fillRect(s * 0.475, 0, s * 0.05, s * 0.55);
  }, 1, 10);

  const woodTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#8b5e3c';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      g.fillStyle = y % 32 === 0 ? '#7d5233' : '#966743';
      g.fillRect(0, y, s, 15);
      g.fillStyle = '#684227';
      g.fillRect(0, y + 15, s, 1);
    }
  }, 4, 4);

  const concreteTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#585c62';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const v = 72 + ((i * 29) % 30);
      g.fillStyle = `rgb(${v},${v},${v + 4})`;
      g.fillRect((i * 43) % s, (i * 71) % s, 6, 6);
    }
  }, 3, 3);

  const M = {
    grass: new T.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.02 }),
    scorch: new T.MeshStandardMaterial({ map: scorchTex, roughness: 0.95, metalness: 0.02 }),
    asphalt: new T.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.04 }),
    sidewalk: new T.MeshStandardMaterial({ color: 0xcbc4b5, roughness: 0.9, metalness: 0.02 }),
    wood: new T.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.05 }),
    woodDark: new T.MeshStandardMaterial({ color: 0x4b2e1e, roughness: 0.45, metalness: 0.08 }),
    deskGloss: new T.MeshStandardMaterial({ color: 0x5d351d, roughness: 0.28, metalness: 0.12 }),
    concrete: new T.MeshStandardMaterial({ map: concreteTex, roughness: 0.94, metalness: 0.02 }),
    ocean: new T.MeshStandardMaterial({ color: 0x266fa8, roughness: 0.22, metalness: 0.18 }),
    redMetal: new T.MeshStandardMaterial({ color: 0xc94238, roughness: 0.35, metalness: 0.45 }),
    steel: new T.MeshStandardMaterial({ color: 0x6f7a85, roughness: 0.32, metalness: 0.65 }),
    brass: new T.MeshStandardMaterial({ color: 0xd9a74a, roughness: 0.24, metalness: 0.78 }),
    glass: new T.MeshStandardMaterial({ color: 0xbfe7ff, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.55 }),
    cloud: new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.0 }),
    foliage: new T.MeshStandardMaterial({ color: 0x438740, roughness: 0.88, metalness: 0.02 }),
    foliageLight: new T.MeshStandardMaterial({ color: 0x5ea64e, roughness: 0.88, metalness: 0.02 }),
    bark: new T.MeshStandardMaterial({ color: 0x6c4c36, roughness: 0.92, metalness: 0.02 }),
    trainGreen: new T.MeshStandardMaterial({ color: 0x2d5446, roughness: 0.36, metalness: 0.28 }),
    trainRoof: new T.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.55, metalness: 0.35 }),
    roofTile: new T.MeshStandardMaterial({ color: 0x46515e, roughness: 0.72, metalness: 0.08 }),
    wallOffice: new T.MeshStandardMaterial({ color: 0xd9cfb8, roughness: 0.88, metalness: 0.02 }),
    paper: new T.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.85, metalness: 0.02 }),
    sakura: new T.MeshStandardMaterial({ color: 0xffb7ce, roughness: 0.78, metalness: 0.02, side: T.DoubleSide }),
    shockRing: new T.MeshBasicMaterial({ color: 0xffcf70, transparent: true, opacity: 0.85, side: T.DoubleSide }),
    shockRing2: new T.MeshBasicMaterial({ color: 0xff7043, transparent: true, opacity: 0.75, side: T.DoubleSide }),
    pinRed: new T.MeshStandardMaterial({ color: 0xe8483c, roughness: 0.3, metalness: 0.2, emissive: 0x5a100c, emissiveIntensity: 0.4 }),
    pinGold: new T.MeshStandardMaterial({ color: 0xf5b841, roughness: 0.25, metalness: 0.5, emissive: 0x6e4a05, emissiveIntensity: 0.35 }),
  };

  function addBox(parent, bw, bh, bd, mat, x, y, z, cast = true, recv = true) {
    const m = new T.Mesh(new T.BoxGeometry(bw, bh, bd), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  }

  function addCyl(parent, rt, rb, ch, seg, mat, x, y, z, cast = true, recv = true) {
    const m = new T.Mesh(new T.CylinderGeometry(rt, rb, ch, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  }

  function makeCloud(scale = 1) {
    const g = new T.Group();
    const puffs = [
      [0, 0, 0, 1.15],
      [-1.0, -0.15, 0.1, 0.85],
      [1.05, -0.1, -0.05, 0.9],
      [0.35, 0.45, 0.15, 0.78],
      [-0.4, 0.38, -0.1, 0.72],
    ];
    puffs.forEach(([x, y, z, r]) => {
      const m = new T.Mesh(new T.SphereGeometry(r, 14, 12), M.cloud);
      m.position.set(x, y, z);
      m.castShadow = false;
      m.receiveShadow = true;
      g.add(m);
    });
    g.scale.setScalar(scale);
    return g;
  }

  // ── 4. SIX DISTINCT 3D TOY-DIORAMA SETS ──
  // SET A: Cold-Open Japan Diorama Map (0.00 - 6.58s)
  const setMap = new T.Group();
  scene.add(setMap);

  addBox(setMap, 16, 0.8, 14, M.woodDark, 0, -0.5, 0, false, true);
  addBox(setMap, 15.2, 0.25, 13.2, M.ocean, 0, -0.02, 0, false, true);

  const islandMats = [M.grass, M.foliageLight];
  const islandBlocks = [
    [1.8, 0.45, 2.2, 1.5, 0.25, -1.2],
    [3.4, 0.55, 2.5, 3.8, 0.30, -1.8],
    [2.1, 0.42, 2.6, -2.1, 0.24, 1.4],
    [1.9, 0.38, 1.4, 0.7, 0.22, 1.3],
    [1.4, 0.52, 1.5, -0.5, 0.28, -0.6],
  ];
  islandBlocks.forEach(([bw, bh, bd, x, y, z], i) => {
    const m = addBox(setMap, bw, bh, bd, islandMats[i % 2], x, y, z, true, true);
    m.rotation.y = (i - 2) * 0.12;
  });

  [[3.2, 0.8, -2.0, 0.7], [1.0, 0.65, -1.5, 0.5], [-2.5, 0.6, 1.9, 0.55]].forEach(([x, y, z, r]) => {
    const cone = new T.Mesh(new T.ConeGeometry(r, r * 1.4, 7), M.foliage);
    cone.position.set(x, y, z);
    cone.castShadow = true;
    setMap.add(cone);
  });

  const pinHiro = new T.Group();
  pinHiro.position.set(1.5, 0.5, -1.0);
  addCyl(pinHiro, 0.06, 0.06, 1.1, 10, M.steel, 0, 0.55, 0);
  const pinHiroHead = new T.Mesh(new T.SphereGeometry(0.24, 14, 12), M.pinRed);
  pinHiroHead.position.y = 1.15;
  pinHiroHead.castShadow = true;
  pinHiro.add(pinHiroHead);
  const hiroSign = new T.Mesh(
    new T.PlaneGeometry(2.1, 0.62),
    new T.MeshBasicMaterial({ map: makeSignTex(320, 96, '#fff8e8', '#c94238', [{ text: 'HIROSHIMA', font: 'bold 42px sans-serif', y: 48 }]), side: T.DoubleSide })
  );
  hiroSign.position.set(0, 1.85, 0);
  pinHiro.add(hiroSign);
  setMap.add(pinHiro);

  const pinNaga = new T.Group();
  pinNaga.position.set(-2.1, 0.48, 1.4);
  addCyl(pinNaga, 0.06, 0.06, 1.1, 10, M.steel, 0, 0.55, 0);
  const pinNagaHead = new T.Mesh(new T.SphereGeometry(0.24, 14, 12), M.pinGold);
  pinNagaHead.position.y = 1.15;
  pinNagaHead.castShadow = true;
  pinNaga.add(pinNagaHead);
  const nagaSign = new T.Mesh(
    new T.PlaneGeometry(2.1, 0.62),
    new T.MeshBasicMaterial({ map: makeSignTex(320, 96, '#fff8e8', '#d99824', [{ text: 'NAGASAKI', font: 'bold 42px sans-serif', y: 48 }]), side: T.DoubleSide })
  );
  nagaSign.position.set(0, 1.85, 0);
  pinNaga.add(nagaSign);
  setMap.add(pinNaga);

  const arcDots = [];
  for (let i = 0; i <= 14; i++) {
    const f = i / 14;
    const dot = new T.Mesh(new T.SphereGeometry(0.10, 10, 10), M.pinGold);
    dot.position.set(mix(1.5, -2.1, f), 0.55 + Math.sin(f * Math.PI) * 1.45, mix(-1.0, 1.4, f));
    dot.scale.setScalar(0.001);
    setMap.add(dot);
    arcDots.push(dot);
  }

  const mapRing1 = new T.Mesh(new T.RingGeometry(0.65, 0.95, 36), M.shockRing.clone());
  mapRing1.rotation.x = -Math.PI / 2;
  mapRing1.position.set(1.5, 0.62, -1.0);
  setMap.add(mapRing1);

  const mapRing2 = new T.Mesh(new T.RingGeometry(0.65, 0.95, 36), M.shockRing2.clone());
  mapRing2.rotation.x = -Math.PI / 2;
  mapRing2.position.set(-2.1, 0.62, 1.4);
  setMap.add(mapRing2);

  // SET B: Hiroshima Sunlit Street + Mitsubishi Shipyard (6.58 - 20.96s)
  const setHiro = new T.Group();
  scene.add(setHiro);

  addBox(setHiro, 70, 0.5, 80, M.grass, 0, -0.25, 0, false, true);
  addBox(setHiro, 6.4, 0.08, 70, M.asphalt, 0, 0.02, 0, false, true);
  addBox(setHiro, 2.2, 0.14, 70, M.sidewalk, -4.3, 0.06, 0, false, true);
  addBox(setHiro, 2.2, 0.14, 70, M.sidewalk, 4.3, 0.06, 0, false, true);

  const hiroBuildings = [];
  const bldgSpecs = [
    [-7.8, -14, 3.8, 3.4, 4.6, 0xebe0cc],
    [-7.6, -6, 3.6, 2.8, 4.2, 0xe3d3ba],
    [-7.9, 2, 4.0, 3.8, 4.5, 0xefe5d4],
    [-7.7, 10, 3.6, 3.0, 4.0, 0xdccbb0],
    [7.8, -12, 3.8, 3.2, 4.5, 0xe8dcc8],
    [7.7, -3, 3.6, 3.6, 4.2, 0xf0e7d8],
    [7.9, 6, 4.0, 2.9, 4.4, 0xe0d1b8],
    [7.6, 14, 3.6, 3.3, 4.0, 0xebe0cc],
  ];
  bldgSpecs.forEach(([x, z, bw, bh, bd, col]) => {
    const bg = new T.Group();
    bg.position.set(x, 0, z);
    addBox(bg, bw, bh, bd, new T.MeshStandardMaterial({ color: col, roughness: 0.85 }), 0, bh / 2, 0);
    const roof = new T.Mesh(new T.ConeGeometry(Math.max(bw, bd) * 0.78, 1.35, 4), M.roofTile);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = bh + 0.65;
    roof.castShadow = true;
    bg.add(roof);
    const sideX = x < 0 ? bw / 2 + 0.03 : -bw / 2 - 0.03;
    for (let wy = 1.1; wy < bh - 0.5; wy += 1.2) {
      addBox(bg, 0.06, 0.7, 0.9, M.glass, sideX, wy, -0.8, false, false);
      addBox(bg, 0.06, 0.7, 0.9, M.glass, sideX, wy, 0.8, false, false);
    }
    setHiro.add(bg);
    hiroBuildings.push(bg);
  });

  const cranesGroup = new T.Group();
  cranesGroup.position.set(0, 0, -24);
  [-5.5, 4.5].forEach((cx, i) => {
    const cg = new T.Group();
    cg.position.set(cx, 0, i * -3);
    addBox(cg, 0.55, 9.5, 0.55, M.redMetal, -1.1, 4.75, 0);
    addBox(cg, 0.55, 9.5, 0.55, M.redMetal, 1.1, 4.75, 0);
    addBox(cg, 7.5, 0.65, 0.8, M.redMetal, 0.8, 9.4, 0);
    addBox(cg, 1.8, 1.1, 1.2, M.steel, -1.6, 9.5, 0);
    addBox(cg, 0.12, 3.6, 0.12, M.steel, 3.6, 7.3, 0, false, false);
    cranesGroup.add(cg);
  });
  setHiro.add(cranesGroup);

  const treeCoords = [
    [-4.8, -16], [-4.8, -9], [-4.8, -2], [-4.8, 5], [-4.8, 12],
    [4.8, -15], [4.8, -8], [4.8, -1], [4.8, 6], [4.8, 13],
    [-11, -10], [11, -9], [-12, 4], [12, 3]
  ];
  const trunkInst = new T.InstancedMesh(new T.CylinderGeometry(0.14, 0.22, 1.6, 8), M.bark, treeCoords.length);
  const crownInst = new T.InstancedMesh(new T.DodecahedronGeometry(1.05, 1), M.foliage, treeCoords.length);
  trunkInst.castShadow = trunkInst.receiveShadow = true;
  crownInst.castShadow = crownInst.receiveShadow = true;
  const dummy = new T.Object3D();
  treeCoords.forEach(([x, z], i) => {
    const sc = 0.85 + (i % 3) * 0.18;
    dummy.position.set(x, 0.8 * sc, z);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 2.15 * sc, z);
    dummy.scale.set(sc, sc * 1.12, sc);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
  });
  setHiro.add(trunkInst, crownInst);

  const hiroClouds = [];
  [[-6, 12, -16, 1.4], [5, 13.5, -22, 1.8], [0, 11.5, -10, 1.15], [9, 12, -12, 1.3]].forEach(([x, y, z, s]) => {
    const c = makeCloud(s);
    c.position.set(x, y, z);
    setHiro.add(c);
    hiroClouds.push({ mesh: c, bx: x });
  });

  const aug6Plaque = new T.Mesh(
    new T.BoxGeometry(2.6, 0.95, 0.14),
    [
      M.woodDark, M.woodDark, M.woodDark, M.woodDark,
      new T.MeshStandardMaterial({
        map: makeSignTex(384, 140, '#fff7e6', '#181527', [
          { text: 'AUGUST 6, 1945', font: 'bold 34px sans-serif', y: 50, color: '#c94238' },
          { text: 'HIROSHIMA • 8:15 AM', font: 'bold 24px sans-serif', y: 98, color: '#181527' }
        ]),
        roughness: 0.45
      }),
      M.woodDark
    ]
  );
  aug6Plaque.position.set(2.1, 3.2, 2.6);
  aug6Plaque.castShadow = true;
  setHiro.add(aug6Plaque);

  // Shared 3D Atomic Blast Mushroom Cloud + Expanding Shockwave
  const blastGroup = new T.Group();
  const blastDome = new T.Mesh(
    new T.SphereGeometry(1, 24, 18),
    new T.MeshBasicMaterial({ color: 0xfff7dd, transparent: true, opacity: 0.85 })
  );
  const blastStem = new T.Mesh(
    new T.CylinderGeometry(0.45, 0.85, 3.5, 16),
    new T.MeshStandardMaterial({ color: 0xf4d6b0, emissive: 0xff9e44, emissiveIntensity: 0.65, roughness: 0.9 })
  );
  blastStem.position.y = 1.75;
  const blastCap = new T.Mesh(
    new T.SphereGeometry(1.75, 20, 16),
    new T.MeshStandardMaterial({ color: 0xffe4be, emissive: 0xff7b29, emissiveIntensity: 0.72, roughness: 0.88 })
  );
  blastCap.scale.set(1.25, 0.78, 1.25);
  blastCap.position.y = 3.6;
  const blastRing = new T.Mesh(new T.RingGeometry(0.8, 1.15, 36), M.shockRing.clone());
  blastRing.rotation.x = -Math.PI / 2;
  blastRing.position.y = 0.25;
  blastGroup.add(blastDome, blastStem, blastCap, blastRing);
  blastGroup.visible = false;
  scene.add(blastGroup);

  // SET B2: Scorched Field + Debris (20.96 - 28.60s)
  const setField = new T.Group();
  scene.add(setField);
  addBox(setField, 60, 0.5, 60, M.scorch, 0, -0.25, 0, false, true);
  const debrisList = [];
  for (let i = 0; i < 18; i++) {
    const m = addBox(setField, 0.9 + (i % 3) * 0.4, 0.14, 0.22, i % 2 === 0 ? M.woodDark : M.concrete,
      (i - 9) * 0.85, 0.25, -4 + (i % 5) * 1.8);
    m.rotation.set(i * 0.4, i * 0.7, i * 0.3);
    debrisList.push({ mesh: m, bx: (i - 9) * 0.85, bz: -4 + (i % 5) * 1.8, seed: i * 1.7 });
  }
  const droppedCase = addBox(setField, 0.62, 0.42, 0.16, M.woodDark, 1.65, 0.22, 0.8);
  droppedCase.rotation.set(0.2, 0.6, 1.15);

  // SET C: Underground Air-Raid Shelter (28.60 - 33.13s)
  const setShelter = new T.Group();
  scene.add(setShelter);
  addBox(setShelter, 9, 0.4, 16, M.concrete, 0, -0.2, 0, false, true);
  addBox(setShelter, 0.6, 5.2, 16, M.concrete, -4.2, 2.5, 0, true, true);
  addBox(setShelter, 0.6, 5.2, 16, M.concrete, 4.2, 2.5, 0, true, true);
  addBox(setShelter, 9, 0.6, 16, M.concrete, 0, 5.1, 0, true, true);
  addBox(setShelter, 9, 5.2, 0.6, M.concrete, 0, 2.5, -7.5, true, true);
  for (let z = -6; z <= 4; z += 3.2) {
    addBox(setShelter, 0.35, 5.0, 0.35, M.woodDark, -3.75, 2.5, z);
    addBox(setShelter, 0.35, 5.0, 0.35, M.woodDark, 3.75, 2.5, z);
    addBox(setShelter, 7.8, 0.38, 0.38, M.woodDark, 0, 4.7, z);
  }
  addBox(setShelter, 1.1, 0.9, 1.0, M.wood, 1.5, 0.45, -2.5);
  addCyl(setShelter, 0.16, 0.18, 0.42, 10, M.brass, 1.5, 1.12, -2.5);
  const lanternBulb = new T.Mesh(new T.SphereGeometry(0.14, 12, 10), new T.MeshBasicMaterial({ color: 0xffd27d }));
  lanternBulb.position.set(1.5, 1.15, -2.5);
  setShelter.add(lanternBulb);

  // SET D: Vintage Japanese Steam Train to Nagasaki (33.13 - 40.69s)
  const setTrain = new T.Group();
  scene.add(setTrain);
  addBox(setTrain, 90, 0.4, 50, M.grass, 0, -0.2, -10, false, true);
  addBox(setTrain, 90, 0.1, 0.14, M.steel, 0, 0.08, -0.8, false, true);
  addBox(setTrain, 90, 0.1, 0.14, M.steel, 0, 0.08, 0.8, false, true);
  const sleeperInst = new T.InstancedMesh(new T.BoxGeometry(0.32, 0.08, 2.2), M.woodDark, 50);
  for (let i = 0; i < 50; i++) {
    dummy.position.set(-25 + i * 1.1, 0.03, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(i, dummy.matrix);
  }
  setTrain.add(sleeperInst);

  const trainCar = new T.Group();
  trainCar.position.set(0, 0.25, 0);
  setTrain.add(trainCar);
  addBox(trainCar, 8.6, 0.3, 2.7, M.woodDark, 0, 0.45, 0);
  addBox(trainCar, 8.8, 0.35, 2.9, M.trainRoof, 0, 3.65, 0);
  addBox(trainCar, 8.6, 3.0, 0.22, M.trainGreen, 0, 2.05, -1.28);
  addBox(trainCar, 0.25, 3.0, 2.7, M.trainGreen, -4.2, 2.05, 0);
  addBox(trainCar, 0.25, 3.0, 2.7, M.trainGreen, 4.2, 2.05, 0);
  addBox(trainCar, 8.6, 1.02, 0.22, M.trainGreen, 0, 1.02, 1.28);
  addBox(trainCar, 8.6, 0.45, 0.22, M.trainGreen, 0, 3.35, 1.28);
  [-3.4, -1.2, 1.2, 3.4].forEach(px => addBox(trainCar, 0.38, 1.75, 0.26, M.trainGreen, px, 2.4, 1.28));
  addBox(trainCar, 2.2, 0.22, 1.1, M.wood, 0, 1.05, -0.35);
  addBox(trainCar, 2.2, 1.2, 0.18, M.wood, 0, 1.65, -0.88);
  [-3.0, -1.6, 1.6, 3.0].forEach(wx => {
    const wh = addCyl(trainCar, 0.42, 0.42, 0.16, 16, M.steel, wx, 0.2, 1.25);
    wh.rotation.x = Math.PI / 2;
  });
  addBox(trainCar, 3.2, 2.2, 2.4, M.woodDark, -5.9, 1.65, 0);
  addCyl(trainCar, 0.24, 0.3, 1.1, 12, M.steel, -6.7, 3.1, 0);
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const sp = new T.Mesh(new T.SphereGeometry(0.42 + i * 0.08, 12, 10), M.cloud);
    trainCar.add(sp);
    steamPuffs.push(sp);
  }

  const trainParallax = new T.Group();
  setTrain.add(trainParallax);
  for (let i = 0; i < 16; i++) {
    const hill = new T.Mesh(new T.ConeGeometry(4.5 + (i % 3) * 1.5, 6 + (i % 4) * 1.4, 8), i % 2 ? M.foliage : M.foliageLight);
    hill.position.set(-40 + i * 6.5, 2.5, -14 - (i % 3) * 4);
    trainParallax.add(hill);
    addBox(trainParallax, 0.16, 4.6, 0.16, M.woodDark, -36 + i * 5.2, 2.3, -4.5);
  }
  const nagaStationSign = new T.Mesh(
    new T.BoxGeometry(3.2, 1.15, 0.14),
    [
      M.woodDark, M.woodDark, M.woodDark, M.woodDark,
      new T.MeshStandardMaterial({
        map: makeSignTex(420, 150, '#fff9ec', '#181527', [
          { text: 'NAGASAKI', font: 'bold 54px sans-serif', y: 64, color: '#181527' },
          { text: 'STATION • HOME', font: 'bold 26px sans-serif', y: 114, color: '#c94238' }
        ]),
        roughness: 0.45
      }),
      M.woodDark
    ]
  );
  nagaStationSign.position.set(14, 2.9, -4.2);
  trainParallax.add(nagaStationSign);

  // SET E: Nagasaki Office (40.69 - 57.94s)
  const setOffice = new T.Group();
  scene.add(setOffice);
  addBox(setOffice, 14, 0.3, 12, M.wood, 0, -0.15, 0, false, true);
  addBox(setOffice, 0.35, 6.5, 12, M.wallOffice, -6.5, 3.25, 0, false, true);
  addBox(setOffice, 0.35, 6.5, 12, M.wallOffice, 6.5, 3.25, 0, false, true);
  addBox(setOffice, 13.4, 1.6, 0.35, M.wallOffice, 0, 0.8, -5.2, false, true);
  addBox(setOffice, 13.4, 1.7, 0.35, M.wallOffice, 0, 5.65, -5.2, false, true);
  addBox(setOffice, 4.0, 3.4, 0.35, M.wallOffice, -4.7, 3.2, -5.2, false, true);
  addBox(setOffice, 4.0, 3.4, 0.35, M.wallOffice, 4.7, 3.2, -5.2, false, true);
  addBox(setOffice, 5.6, 0.12, 0.25, M.woodDark, 0, 3.2, -5.2);
  addBox(setOffice, 0.12, 3.4, 0.25, M.woodDark, 0, 3.2, -5.2);
  const nagaHill = new T.Mesh(new T.ConeGeometry(8, 7, 10), M.foliageLight);
  nagaHill.position.set(0.5, 2.2, -16);
  setOffice.add(nagaHill);

  const calMesh = new T.Mesh(
    new T.BoxGeometry(1.15, 1.4, 0.08),
    [
      M.paper, M.paper, M.paper, M.paper,
      new T.MeshStandardMaterial({
        map: makeSignTex(220, 260, '#fffdf7', '#181527', [
          { text: 'AUG', font: 'bold 48px sans-serif', y: 65, color: '#c94238' },
          { text: '9', font: 'bold 116px sans-serif', y: 168, color: '#181527' }
        ]),
        roughness: 0.55
      }),
      M.paper
    ]
  );
  calMesh.position.set(-4.0, 3.4, -4.95);
  setOffice.add(calMesh);

  addBox(setOffice, 3.0, 0.18, 1.5, M.deskGloss, 0.85, 1.25, -1.75);
  addBox(setOffice, 0.22, 1.2, 1.35, M.woodDark, -0.50, 0.6, -1.75);
  addBox(setOffice, 0.22, 1.2, 1.35, M.woodDark, 2.20, 0.6, -1.75);
  addBox(setOffice, 2.6, 1.05, 0.12, M.woodDark, 0.85, 0.65, -1.08);
  addCyl(setOffice, 0.22, 0.28, 0.08, 12, M.brass, 1.85, 1.38, -2.0);
  addCyl(setOffice, 0.04, 0.04, 0.55, 8, M.brass, 1.85, 1.66, -2.0);
  const lampShade = new T.Mesh(new T.ConeGeometry(0.28, 0.26, 14), M.trainGreen);
  lampShade.position.set(1.85, 1.98, -2.0);
  setOffice.add(lampShade);

  const officePapers = [];
  for (let i = 0; i < 10; i++) {
    const p = addBox(setOffice, 0.42, 0.02, 0.55, M.paper, 0.4 + (i % 4) * 0.45, 1.36 + (i % 2) * 0.02, -1.5 + (i % 3) * 0.18, false, false);
    officePapers.push({ mesh: p, bx: p.position.x, by: p.position.y, bz: p.position.z, i });
  }

  // SET F: Peaceful Golden Sunrise Hilltop Park Tribute (57.94 - 67.20s)
  const setFinale = new T.Group();
  scene.add(setFinale);
  addBox(setFinale, 50, 0.5, 50, M.grass, 0, -0.25, 0, false, true);
  addCyl(setFinale, 4.8, 5.2, 0.35, 28, M.sidewalk, 0, 0.15, 0, false, true);
  addBox(setFinale, 90, 0.2, 40, M.ocean, 0, -1.5, -28, false, false);
  [[-9, 1.8, -22, 6], [8, 2.1, -24, 7], [0, 1.4, -27, 8]].forEach(([x, y, z, r]) => {
    const hill = new T.Mesh(new T.ConeGeometry(r, r * 0.9, 10), M.foliageLight);
    hill.position.set(x, y, z);
    setFinale.add(hill);
  });
  [[-4.2, -2.6], [4.4, -2.4]].forEach(([tx, tz]) => {
    addCyl(setFinale, 0.2, 0.3, 2.4, 8, M.bark, tx, 1.2, tz);
    const bl = new T.Mesh(new T.DodecahedronGeometry(1.55, 1), M.sakura);
    bl.position.set(tx, 3.0, tz);
    bl.castShadow = true;
    setFinale.add(bl);
  });

  const tributePlaque = new T.Group();
  tributePlaque.position.set(0.88, 0.32, -0.45);
  addBox(tributePlaque, 2.45, 1.75, 0.28, M.woodDark, 0, 1.4, 0);
  addBox(tributePlaque, 0.6, 0.65, 0.5, M.concrete, 0, 0.32, 0);
  const plaqueFace = new T.Mesh(
    new T.PlaneGeometry(2.22, 1.52),
    new T.MeshStandardMaterial({
      map: makeSignTex(512, 350, '#231f2e', '#d9a74a', [
        { text: 'TSUTOMU YAMAGUCHI', font: 'bold 34px sans-serif', y: 78, color: '#f5cf76' },
        { text: '1916 – 2010 • AGE 93', font: 'bold 42px sans-serif', y: 158, color: '#ffffff' },
        { text: 'OFFICIALLY RECOGNIZED', font: 'bold 26px sans-serif', y: 232, color: '#ffcf70' },
        { text: 'SURVIVOR OF BOTH BOMBS', font: 'bold 26px sans-serif', y: 274, color: '#e9e1d2' }
      ]),
      roughness: 0.32, metalness: 0.35
    })
  );
  plaqueFace.position.set(0, 1.4, 0.15);
  tributePlaque.add(plaqueFace);
  setFinale.add(tributePlaque);

  const petalCount = 48;
  const petalInst = new T.InstancedMesh(new T.PlaneGeometry(0.16, 0.11), M.sakura, petalCount);
  setFinale.add(petalInst);

  // ── 5. EXPRESSIVE 2D STICKMAN ACTORS (Exact Meter-Space Hooks + Continuity States) ──
  const state = { soot: 0, bandaged: 0, elder: 0, briefcase: 1, blueprint: 0 };

  const yama = actor(scene, {
    ink: '#181527',
    face: '#fff6ec',
    shirt: '#f4f2ec',
    accent: '#2c3e55',
    scale: 1.0,
    rimShade: true,
    castShadow: true,
    outfit: ({ ctx, oval, path, pose }) => {
      const [hx, hy] = pose.hip || [0, 0.62];
      const sx = hx + (pose.lean || 0), sy = hy + 0.45;
      if (state.elder < 0.5) {
        // Dark necktie
        path([[sx, sy - 0.02], [sx - 0.032, sy - 0.16], [sx, sy - 0.30], [sx + 0.032, sy - 0.16]], 0.012, state.soot > 0.4 ? '#3c3842' : '#263850', true);
      } else {
        // Elder tailored coat lapels
        path([[sx - 0.09, sy + 0.02], [hx - 0.06, hy + 0.04]], 0.032, '#4e5b6e');
        path([[sx + 0.09, sy + 0.02], [hx + 0.06, hy + 0.04]], 0.032, '#4e5b6e');
      }
      if (state.soot > 0.1 && state.elder < 0.5) {
        ctx.save();
        ctx.globalAlpha = 0.45 * state.soot;
        oval(sx - 0.06, sy - 0.18, 0.065, 0.045, '#3b322c', 0);
        oval(sx + 0.07, sy - 0.28, 0.055, 0.038, '#3b322c', 0);
        ctx.restore();
      }
    },
    head: ({ ctx, oval, path, pose }) => {
      // Hair cap (black -> silver at age 93), +Y is up!
      ctx.fillStyle = state.elder > 0.5 ? '#d4d8df' : '#1b1829';
      ctx.beginPath();
      ctx.arc(0, 0.04, 0.365, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 0.024;
      ctx.strokeStyle = '#181527';
      ctx.stroke();

      // Persistent white gauze head bandage wrap (Shelter -> Train -> Nagasaki Office)
      if (state.bandaged > 0.5 && state.elder < 0.5) {
        path([[-0.35, 0.12], [0.35, 0.16], [0.32, 0.30], [-0.32, 0.27]], 0.024, '#faf8f2', true);
        path([[-0.31, 0.20], [0.32, 0.22]], 0.016, '#c8c0b4');
      }

      // Elder round glasses (age 93 finale)
      if (state.elder > 0.5 && !pose.back) {
        ctx.strokeStyle = '#3a3448';
        ctx.lineWidth = 0.022;
        ctx.beginPath(); ctx.arc(-0.11, 0.035, 0.075, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0.11, 0.035, 0.075, 0, Math.PI * 2); ctx.stroke();
        path([[-0.035, 0.035], [0.035, 0.035]], 0.02);
      }
    },
    front: ({ ctx, path, hands, feet }) => {
      // Persistent arm bandage on left forearm
      if (state.bandaged > 0.5 && state.elder < 0.5 && hands[0]) {
        const [lx, ly] = hands[0];
        path([[lx - 0.03, ly + 0.08], [lx + 0.05, ly + 0.18]], 0.055, '#faf8f2');
      }
      // Leather briefcase in right hand (Hiroshima walk)
      if (state.briefcase > 0.5 && hands[1]) {
        const [rx, ry] = hands[1];
        path([[rx - 0.11, ry - 0.02], [rx + 0.13, ry - 0.02], [rx + 0.13, ry - 0.20], [rx - 0.11, ry - 0.20]], 0.024, '#6b4226', true);
        path([[rx - 0.02, ry - 0.09], [rx + 0.04, ry - 0.09]], 0.022, '#d9a74a');
      }
      // Rolled report / blueprints in hand (Nagasaki office)
      if (state.blueprint > 0.5 && hands[1]) {
        const [rx, ry] = hands[1];
        path([[rx - 0.03, ry - 0.05], [rx + 0.12, ry + 0.16]], 0.065, '#f9f5ea');
      }
      // Elder wooden walking cane (age 93 finale)
      if (state.elder > 0.5 && hands[1] && feet[1]) {
        const [rx, ry] = hands[1];
        path([[rx, ry], [rx + 0.05, feet[1][1]]], 0.032, '#5c3a21');
      }
    }
  });

  const boss = actor(scene, {
    ink: '#181527',
    face: '#fceee2',
    shirt: '#2e3a4e',
    accent: '#8a2b2b',
    scale: 1.06,
    rimShade: true,
    castShadow: true,
    head: ({ ctx, path, pose }) => {
      ctx.fillStyle = '#2c2938';
      ctx.beginPath();
      ctx.arc(0, 0.05, 0.36, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.closePath();
      ctx.fill();
      if (!pose.back) {
        ctx.strokeStyle = '#181527';
        ctx.lineWidth = 0.024;
        ctx.strokeRect(-0.19, 0.00, 0.14, 0.095);
        ctx.strokeRect(0.05, 0.00, 0.14, 0.095);
        path([[-0.05, 0.05], [0.05, 0.05]], 0.02);
        // Stern mustache
        path([[-0.11, -0.065], [0.11, -0.065]], 0.038, '#252130');
      }
    }
  });

  const surv1 = actor(scene, { ink: '#181527', face: '#d8cfc4', shirt: '#6a6560', scale: 0.94, rimShade: true, castShadow: true });
  const surv2 = actor(scene, { ink: '#181527', face: '#cfc6bb', shirt: '#585c63', scale: 0.92, rimShade: true, castShadow: true });

  // ── 6. WEBGL ORTHOGRAPHIC HUD OVERLAY (Rendered directly into WebGL canvas!) ──
  // Guarantees crisp captions, vignette, and blinding white flash inside render.py's toDataURL capture!
  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = 720;
  hudCanvas.height = 1280;
  const hudCtx = hudCanvas.getContext('2d');
  const hudTex = new T.CanvasTexture(hudCanvas);
  hudTex.colorSpace = T.SRGBColorSpace;
  hudTex.minFilter = T.LinearFilter;
  hudTex.magFilter = T.LinearFilter;

  const hudScene = new T.Scene();
  const hudCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const hudQuad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false, depthWrite: false })
  );
  hudScene.add(hudQuad);

  const CAPTIONS = [
    [0.00, 0.55, 'THIS MAN'], [0.55, 1.15, 'SURVIVED AN'], [1.15, 1.88, 'ATOMIC BOMB.'],
    [2.54, 3.00, 'SO, HE'], [3.00, 3.58, 'WENT HOME.'],
    [4.38, 5.05, 'AND SURVIVED'], [5.05, 6.00, 'ANOTHER ONE.'],
    [6.56, 7.25, 'HIS NAME'], [7.25, 7.75, 'WAS TSUTOMU'], [7.75, 8.42, 'YAMAGUCHI.'],
    [8.96, 9.65, 'IN AUGUST'], [9.65, 10.42, '1945,'],
    [10.66, 11.28, 'HE WAS IN'], [11.28, 12.04, 'HIROSHIMA'],
    [12.54, 13.15, 'AUGUST'], [13.15, 13.88, '6TH,'],
    [14.14, 14.90, 'WALKING TO'], [14.90, 15.62, 'HIS SHIPYARD'], [15.62, 16.35, 'WHEN THE SKY'], [16.35, 17.28, 'TURNED WHITE.'],
    [17.82, 18.60, 'THE BOMB'], [18.60, 19.45, 'EXPLODED'], [19.45, 20.54, 'TWO MILES AWAY.'],
    [20.94, 21.85, 'THE BLAST'], [21.85, 22.98, 'BURNED HIM,'],
    [23.30, 23.88, 'BLEW OUT'], [23.88, 24.52, 'HIS EARDRUMS,'],
    [24.80, 25.30, 'THREW HIM'], [25.30, 25.86, 'INTO A FIELD.'],
    [26.46, 27.04, 'SOMEHOW,'], [27.23, 28.24, 'STILL ALIVE.'],
    [29.02, 29.72, 'THAT NIGHT'], [29.72, 30.48, 'IN A SHELTER,'],
    [30.86, 31.65, 'SURROUNDED'], [31.65, 32.50, 'BY THE DYING.'],
    [33.11, 33.75, 'THE NEXT DAY,'], [34.13, 35.33, 'IN PAIN,'],
    [35.62, 36.35, 'THE ONLY THING'], [36.35, 37.16, 'HE COULD DO:'],
    [37.81, 38.30, 'GO HOME.'], [38.94, 39.48, 'HOME WAS'], [39.48, 40.12, 'NAGASAKI.'],
    [40.67, 41.44, 'AUGUST 9TH,'],
    [41.72, 42.75, 'STILL BANDAGED,'], [42.75, 43.85, 'AT HIS OFFICE'], [43.85, 45.16, 'TO REPORT IT.'],
    [45.74, 46.84, 'DISBELIEF.'],
    [47.38, 48.20, '"ONE BOMB'], [48.20, 49.00, 'CAN\'T DESTROY'], [49.00, 49.82, 'A CITY,"'], [50.05, 50.64, 'BOSS SAID.'],
    [51.29, 52.38, 'THAT EXACT MOMENT,'],
    [52.63, 53.76, 'WHITE AGAIN.'],
    [54.42, 55.35, 'SECOND BOMB'], [55.35, 57.02, 'OVER NAGASAKI.'],
    [57.92, 59.28, 'SURVIVED AGAIN.'],
    [59.85, 61.38, 'LIVED TO 93.'],
    [61.90, 62.95, 'THE ONLY'], [62.95, 64.05, 'PERSON'], [64.05, 65.06, 'RECOGNIZED'],
    [65.21, 66.10, 'SURVIVING'], [66.10, 67.15, 'BOTH BOMBS.']
  ];

  function drawHud(t, flashAlpha, showText) {
    const hw = hudCanvas.width, hh = hudCanvas.height;
    hudCtx.clearRect(0, 0, hw, hh);

    // Subtle cinematic radial vignette
    const grad = hudCtx.createRadialGradient(hw * 0.5, hh * 0.45, hw * 0.32, hw * 0.5, hh * 0.45, hh * 0.65);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(12,10,20,0.28)');
    hudCtx.fillStyle = grad;
    hudCtx.fillRect(0, 0, hw, hh);

    // Blinding white flash overlay
    if (flashAlpha > 0.005) {
      hudCtx.fillStyle = `rgba(255,255,255,${Math.min(0.95, flashAlpha).toFixed(3)})`;
      hudCtx.fillRect(0, 0, hw, hh);
    }

    // Crisp 1-2 word bold rounded white captions with heavy #141022 outline around 70% height
    if (showText) {
      let active = null;
      for (let i = 0; i < CAPTIONS.length; i++) {
        if (t >= CAPTIONS[i][0] && t < CAPTIONS[i][1]) { active = CAPTIONS[i]; break; }
      }
      if (active) {
        const age = t - active[0];
        const pop = age < 0.14 ? backOut(age / 0.14) : 1.0;
        const sc = 0.74 + 0.26 * pop;
        const text = active[2];

        hudCtx.save();
        hudCtx.translate(hw * 0.5, hh * 0.70);
        hudCtx.scale(sc, sc);
        hudCtx.font = '900 58px "Arial Rounded MT Bold", "DejaVu Sans", "Liberation Sans", sans-serif';
        hudCtx.textAlign = 'center';
        hudCtx.textBaseline = 'middle';
        hudCtx.lineJoin = 'round';
        hudCtx.miterLimit = 2;

        // Soft drop shadow
        hudCtx.shadowColor = 'rgba(10,8,18,0.68)';
        hudCtx.shadowBlur = 18;
        hudCtx.shadowOffsetY = 8;

        // Thick dark outline
        hudCtx.strokeStyle = '#141022';
        hudCtx.lineWidth = 18;
        hudCtx.strokeText(text, 0, 0);

        // Crisp white fill
        hudCtx.shadowColor = 'transparent';
        hudCtx.fillStyle = '#ffffff';
        hudCtx.fillText(text, 0, 0);
        hudCtx.restore();
      }
    }

    hudTex.needsUpdate = true;
  }

  // ── 7. MAIN FRAME RENDER (67.20 SECONDS) ──
  const DURATION = 67.20;

  function setActiveSets(a, b, field, shelter, train, office, finale) {
    setMap.visible = a;
    setHiro.visible = b;
    setField.visible = field;
    setShelter.visible = shelter;
    setTrain.visible = train;
    setOffice.visible = office;
    setFinale.visible = finale;
  }

  function drawAt(t, showText = true) {
    t = Math.max(0, Math.min(DURATION, t));

    let flashAlpha = 0;
    lanternLight.intensity = 0;
    blastGroup.visible = false;
    yama.mesh.visible = true;
    boss.mesh.visible = false;
    surv1.mesh.visible = false;
    surv2.mesh.visible = false;

    // ─── SHOT 1 (0.00 - 6.58s): Cold-Open Japan Diorama Map & Twin Shockwaves ───
    if (t < 6.58) {
      setActiveSets(true, false, false, false, false, false, false);
      scene.background.setHex(0x1f3858);
      scene.fog.color.setHex(0x1f3858);
      scene.fog.density = 0.015;
      sun.color.setHex(0xfff1d6);
      sun.intensity = 2.1;
      sun.position.set(10, 18, 12);
      hemi.intensity = 0.85;

      state.soot = 0; state.bandaged = 0; state.elder = 0; state.briefcase = 1; state.blueprint = 0;

      const zoomOut = whipMix(t, 6.12, 6.58);
      const camX = mix(mix(2.6, -1.4, ease(t / 5.5)), 1.5, zoomOut);
      const camY = mix(mix(9.8, 9.0, ease(t / 5.5)), 2.4, zoomOut);
      const camZ = mix(mix(11.6, 10.8, ease(t / 5.5)), 1.0, zoomOut);
      const sh = t > 4.4 && t < 5.3 ? shake(t, 4.4, 0.9, 0.16) : (t > 0.65 && t < 1.45 ? shake(t, 0.65, 0.8, 0.14) : [0, 0, 0]);
      camera.position.set(camX + sh[0], camY + sh[1], camZ + sh[2]);
      camera.lookAt(mix(0.4, -0.6, ease(t / 5.5)), 0.8, mix(-0.2, 0.4, ease(t / 5.5)));

      pinHiro.scale.setScalar(backOut(Math.min(1, t / 0.45)));
      pinNaga.scale.setScalar(t > 2.2 ? backOut(Math.min(1, (t - 2.2) / 0.45)) : 0.001);

      arcDots.forEach((d, i) => {
        const dt = t - (2.45 + i * 0.075);
        d.scale.setScalar(dt > 0 ? backOut(Math.min(1, dt / 0.25)) : 0.001);
      });

      if (t > 0.60 && t < 2.60) {
        const p1 = (t - 0.60) / 1.8;
        mapRing1.visible = true;
        mapRing1.scale.setScalar(0.2 + p1 * 3.8);
        mapRing1.material.opacity = Math.max(0, 0.92 * (1 - p1));
      } else { mapRing1.visible = false; }

      if (t > 4.40 && t < 6.40) {
        const p2 = (t - 4.40) / 1.8;
        mapRing2.visible = true;
        mapRing2.scale.setScalar(0.2 + p2 * 3.8);
        mapRing2.material.opacity = Math.max(0, 0.92 * (1 - p2));
      } else { mapRing2.visible = false; }

      const moveF = ease(Math.max(0, Math.min(1, (t - 2.55) / 1.35)));
      const yx = mix(1.5, -2.1, moveF), yz = mix(-1.0, 1.4, moveF);
      const yHop = Math.sin(moveF * Math.PI) * 1.1;
      yama.mesh.scale.setScalar(0.55);
      yama.pose(camera, {
        at: [yx, 0.55 + yHop, yz],
        expression: (t > 0.65 && t < 1.9) || t > 4.4 ? 'surprised' : 'neutral',
        lean: moveF > 0 && moveF < 1 ? 0.14 : 0,
        floor: 0.55,
        shadow: true
      });
    }

    // ─── SHOT 2 & 3 (6.58 - 20.96s): Sunlit Hiroshima Street -> Blinding Sky -> Atomic Blast ───
    else if (t < 20.96) {
      setActiveSets(false, true, false, false, false, false, false);
      yama.mesh.scale.setScalar(1.0);
      state.soot = 0; state.bandaged = 0; state.elder = 0; state.briefcase = 1; state.blueprint = 0;

      const flashP = t < 16.05 ? 0 : t < 16.95 ? ease((t - 16.05) / 0.9) : t < 18.2 ? 1 - ease((t - 16.95) / 1.25) : 0;
      const postBlast = t > 17.8 ? Math.min(1, (t - 17.8) / 2.2) : 0;

      const skyCol = new T.Color(0x7ec8f2).lerp(new T.Color(0xffffff), Math.min(1, flashP * 1.15)).lerp(new T.Color(0xd99b66), postBlast * 0.7);
      scene.background.copy(skyCol);
      scene.fog.color.copy(skyCol);
      scene.fog.density = mix(0.010, 0.018, postBlast);

      sun.color.setHex(0xfff1d6).lerp(new T.Color(0xffffff), flashP);
      sun.intensity = 2.35 + flashP * 4.5;
      sun.position.set(14, 24, 16);
      hemi.intensity = 0.95 + flashP * 1.5;
      flashAlpha = flashP * 0.85;

      hiroBuildings.forEach((b, i) => {
        const bt = Math.max(0, Math.min(1, (t - 6.62 - i * 0.05) / 0.42));
        b.scale.setScalar(0.001 + 0.999 * backOut(bt));
      });
      const ct = Math.max(0, Math.min(1, (t - 7.1) / 0.55));
      cranesGroup.scale.setScalar(0.001 + 0.999 * backOut(ct));

      hiroClouds.forEach((c, i) => {
        c.mesh.position.x = c.bx + Math.sin(t * 0.25 + i) * 0.65;
      });

      const pt = t > 12.50 && t < 15.80 ? backOut(Math.min(1, (t - 12.50) / 0.38)) : 0.001;
      aug6Plaque.scale.setScalar(pt);
      aug6Plaque.position.y = 3.25 + Math.sin(t * 2.5) * 0.08;

      const walkEnd = 15.85;
      const walkT = Math.min(t, walkEnd) - 6.58;
      const yz = mix(10.5, -2.2, Math.min(1, walkT / (walkEnd - 6.58)));
      const walking = t < walkEnd;
      const stride = walking ? Math.sin(t * 7.2) : 0;
      const liftL = walking ? Math.max(0, Math.cos(t * 7.2)) * 0.24 : 0;
      const liftR = walking ? Math.max(0, -Math.cos(t * 7.2)) * 0.24 : 0;

      const orbitF = ease(Math.max(0, Math.min(1, (t - 12.6) / 2.6)));
      const sh = t > 17.8 ? shake(t, 17.8, 3.1, 0.38) : [0, 0, 0];
      const camX = mix(2.6, 0.45, orbitF);
      const camY = mix(2.55, 2.25, orbitF);
      const camZ = yz + mix(6.4, 5.6, orbitF);
      camera.position.set(camX + sh[0], camY + sh[1], camZ + sh[2]);
      camera.lookAt(0, mix(1.65, 3.3, orbitF), mix(yz - 0.5, -26.0, orbitF));

      const shocked = t >= 15.90;
      yama.pose(camera, {
        at: [0, 0.08, yz],
        back: orbitF > 0.50,
        expression: shocked ? 'surprised' : 'neutral',
        mouth: shocked ? 0.85 : 0.05,
        gaze: 0,
        lean: walking ? 0.05 : (t > 18.0 ? -0.10 : -0.03),
        feet: [[-0.16 - stride * 0.14, 0.026 + liftL], [0.16 + stride * 0.14, 0.026 + liftR]],
        hands: shocked
          ? [[-0.38, 1.18], [0.36, 1.05]]
          : [[-0.30, 0.62 + stride * 0.08], [0.32, 0.58 - stride * 0.04]],
        floor: 0.08,
        shadow: true
      });

      if (t >= 17.75) {
        const bp = Math.min(1, (t - 17.75) / 2.8);
        blastGroup.visible = true;
        blastGroup.position.set(0.5, 0, -28);
        blastGroup.scale.setScalar(1.2 + bp * 4.4);
        blastDome.scale.setScalar(0.8 + bp * 3.8);
        blastDome.material.opacity = Math.max(0.05, 0.85 * (1 - bp * 0.85));
        blastRing.scale.setScalar(0.5 + bp * 11.5);
        blastRing.material.opacity = Math.max(0, 0.9 * (1 - bp));
      }
    }

    // ─── SHOT 4 (20.96 - 28.60s): Thrown into Field, Soot/Burns Continuity, Still Alive ───
    else if (t < 28.60) {
      setActiveSets(false, false, true, false, false, false, false);
      yama.mesh.scale.setScalar(1.0);
      state.soot = 1; state.bandaged = 0; state.elder = 0; state.briefcase = 0; state.blueprint = 0;

      scene.background.setHex(0x8e7c6d);
      scene.fog.color.setHex(0x8e7c6d);
      scene.fog.density = 0.022;
      sun.color.setHex(0xffc994);
      sun.intensity = 1.65;
      sun.position.set(10, 14, 8);
      hemi.intensity = 0.72;

      const lt = t - 20.96;
      const sh = t > 24.8 && t < 25.6 ? shake(t, 24.8, 0.8, 0.25) : [0, 0, 0];
      camera.position.set(mix(-2.4, 0.8, ease(lt / 7.6)) + sh[0], mix(2.3, 1.85, ease(lt / 7.6)) + sh[1], mix(6.8, 4.9, ease(lt / 7.6)) + sh[2]);
      camera.lookAt(0, 1.25, 0);

      debrisList.forEach(d => {
        const fly = Math.max(0, 1 - lt / 4.2);
        d.mesh.position.set(d.bx + fly * 2.2, 0.18 + fly * (1.2 + Math.sin(t * 5 + d.seed) * 0.6), d.bz);
        d.mesh.rotation.z = d.seed + fly * 4.0;
      });

      let hipY = 0.62, lean = 0, expression = 'sad', hands = [[-0.28, 1.15], [0.28, 1.15]];
      if (t < 24.75) {
        hipY = 0.60; lean = -0.08; expression = 'surprised';
        hands = [[-0.26, 1.24], [0.26, 1.24]];
      } else if (t < 26.45) {
        const fallP = ease(Math.min(1, (t - 24.75) / 0.65));
        hipY = mix(0.60, 0.24, fallP); lean = mix(-0.08, 0.22, fallP); expression = 'drowsy';
        hands = [[-0.36, 0.26], [0.34, 0.20]];
      } else {
        const riseP = ease(Math.min(1, (t - 26.45) / 1.55));
        hipY = mix(0.24, 0.62, riseP); lean = mix(0.22, 0.02, riseP); expression = riseP > 0.7 ? 'neutral' : 'drowsy';
        hands = [[-0.30, mix(0.26, 0.64, riseP)], [0.30, mix(0.20, 0.64, riseP)]];
      }

      yama.pose(camera, { at: [0, 0.02, 0], hip: [0, hipY], lean, expression, hands, floor: 0.02, shadow: true });
    }

    // ─── SHOT 5 (28.60 - 33.13s): Night in the Air-Raid Shelter (Bandages Applied!) ───
    else if (t < 33.13) {
      setActiveSets(false, false, false, true, false, false, false);
      yama.mesh.scale.setScalar(1.0);
      state.soot = 0.85; state.bandaged = 1; state.elder = 0; state.briefcase = 0; state.blueprint = 0;

      scene.background.setHex(0x16141d);
      scene.fog.color.setHex(0x16141d);
      scene.fog.density = 0.032;
      sun.intensity = 0.25;
      hemi.intensity = 0.28;

      const flick = 1 + Math.sin(t * 17) * 0.07 + Math.sin(t * 29) * 0.05;
      lanternLight.position.set(1.5, 1.45, -2.3);
      lanternLight.intensity = 10.5 * flick;

      const lt = t - 28.60;
      camera.position.set(mix(-0.8, -0.25, ease(lt / 4.5)), mix(1.95, 1.65, ease(lt / 4.5)), mix(4.6, 2.7, ease(lt / 4.5)));
      camera.lookAt(0, 1.15, -2.4);

      yama.pose(camera, {
        at: [-0.4, 0, -2.2], hip: [0, 0.36], lean: 0.09, expression: 'sad', gaze: 0.25,
        hands: [[-0.20, 0.56], [0.20, 0.56]],
        feet: [[-0.22, 0.03], [0.22, 0.03]],
        floor: 0, shadow: true
      });

      surv1.mesh.visible = true;
      surv1.pose(camera, { at: [-2.3, 0, -4.4], hip: [0, 0.34], lean: 0.12, expression: 'drowsy', floor: 0, shadow: true });
      surv2.mesh.visible = true;
      surv2.pose(camera, { at: [2.1, 0, -5.0], hip: [0, 0.32], lean: -0.10, expression: 'drowsy', floor: 0, shadow: true });
    }

    // ─── SHOT 6 (33.13 - 40.69s): Bandaged Steam Train Ride Home to Nagasaki ───
    else if (t < 40.69) {
      setActiveSets(false, false, false, false, true, false, false);
      yama.mesh.scale.setScalar(1.0);
      state.soot = 0.65; state.bandaged = 1; state.elder = 0; state.briefcase = 0; state.blueprint = 0;

      scene.background.setHex(0xa8cbe0);
      scene.fog.color.setHex(0xa8cbe0);
      scene.fog.density = 0.009;
      sun.color.setHex(0xffe7c2);
      sun.intensity = 2.05;
      sun.position.set(12, 20, 16);
      hemi.intensity = 0.9;

      const lt = t - 33.13;
      trainCar.position.y = 0.25 + Math.abs(Math.sin(t * 14)) * 0.035;
      trainParallax.position.x = -((lt * 4.4) % 18);
      nagaStationSign.position.x = mix(18, 1.4, ease(Math.max(0, Math.min(1, (t - 37.8) / 2.3))));

      steamPuffs.forEach((sp, i) => {
        const ph = (t * 1.4 + i * 0.18) % 1;
        sp.position.set(-6.7 + ph * 3.8, 3.6 + ph * 2.4, -0.1);
        sp.scale.setScalar(0.4 + ph * 1.15);
      });

      lanternLight.position.set(0.2, 2.75, 0.2);
      lanternLight.intensity = 6.5;
      const dollyIn = ease(Math.max(0, Math.min(1, (lt - 1.8) / 1.8)));
      camera.position.set(mix(-5.8, 0.1, dollyIn), mix(3.4, 2.45, dollyIn), mix(11.4, 6.1, dollyIn));
      camera.lookAt(mix(-1.5, 0.0, dollyIn), mix(1.85, 2.1, dollyIn), 0);

      yama.pose(camera, {
        at: [0, 1.02, -0.15], hip: [0, 0.50], lean: 0.04, expression: 'sad', gaze: 0.45,
        hands: [[-0.22, 0.70], [0.26, 0.76]],
        feet: [[-0.18, 0.04], [0.18, 0.04]],
        floor: 0.85, shadow: false
      });
    }

    // ─── SHOT 7 & 8 (40.69 - 57.94s): Aug 9 Nagasaki Office -> Skeptical Boss -> Second Blast! ───
    else if (t < 57.94) {
      setActiveSets(false, false, false, false, false, true, false);
      yama.mesh.scale.setScalar(1.0);
      state.soot = 0.45; state.bandaged = 1; state.elder = 0; state.briefcase = 0; state.blueprint = 1;

      const flash2 = t < 52.55 ? 0 : t < 53.35 ? ease((t - 52.55) / 0.8) : t < 54.6 ? 1 - ease((t - 53.35) / 1.25) : 0;
      const blast2P = t > 54.40 ? Math.min(1, (t - 54.40) / 3.2) : 0;

      const skyCol = new T.Color(0x9bd1f5).lerp(new T.Color(0xffffff), Math.min(1, flash2 * 1.2)).lerp(new T.Color(0xe08f58), blast2P * 0.75);
      scene.background.copy(skyCol);
      scene.fog.color.copy(skyCol);
      scene.fog.density = 0.008;

      sun.color.setHex(0xfff1d6).lerp(new T.Color(0xffffff), flash2);
      sun.intensity = 2.1 + flash2 * 6.0;
      sun.position.set(2, 10, -16);
      hemi.intensity = 0.9 + flash2 * 2.2;
      flashAlpha = flash2 * 0.90;

      const sh = t > 54.4 ? shake(t, 54.4, 3.4, 0.44) : [0, 0, 0];
      if (t < 45.70) {
        const p = ease((t - 40.69) / 5.0);
        camera.position.set(mix(-0.8, -0.2, p), 2.15, mix(6.5, 5.7, p));
        camera.lookAt(0.05, 1.50, -1.5);
      } else if (t < 51.25) {
        const p = ease((t - 45.70) / 5.5);
        camera.position.set(mix(0.3, 0.85, p), 2.05, mix(3.9, 2.8, p));
        camera.lookAt(0.85, 1.65, -2.6);
      } else if (t < 54.40) {
        const p = ease((t - 51.25) / 2.2);
        camera.position.set(mix(1.2, 0.0, p), mix(2.05, 2.25, p), mix(2.5, 4.6, p));
        camera.lookAt(0.0, 2.2, -5.2);
      } else {
        const p = ease((t - 54.40) / 3.5);
        camera.position.set(sh[0], 2.25 + sh[1], mix(4.6, 6.2, p) + sh[2]);
        camera.lookAt(0.0, 2.4, -10.0);
      }

      officePapers.forEach(op => {
        if (t > 54.45) {
          const fp = t - 54.45;
          op.mesh.position.set(op.bx + Math.sin(fp * 5 + op.i) * 1.4, op.by + fp * (0.9 + (op.i % 3) * 0.35), op.bz + fp * 2.1);
          op.mesh.rotation.set(fp * 4 + op.i, fp * 3, fp * 2.5);
        } else {
          op.mesh.position.set(op.bx, op.by, op.bz);
          op.mesh.rotation.set(0, op.i * 0.2, 0);
        }
      });

      if (t >= 54.35) {
        blastGroup.visible = true;
        blastGroup.position.set(0, 0.4, -22);
        blastGroup.scale.setScalar(1.3 + blast2P * 4.2);
        blastDome.scale.setScalar(0.8 + blast2P * 3.5);
        blastDome.material.opacity = Math.max(0.08, 0.85 * (1 - blast2P * 0.8));
        blastRing.scale.setScalar(0.6 + blast2P * 10);
        blastRing.material.opacity = Math.max(0, 0.9 * (1 - blast2P));
      }

      const talking = t > 41.7 && t < 45.5;
      const shock2 = t >= 51.8;
      yama.pose(camera, {
        at: [-0.88, 0, -0.75],
        expression: shock2 ? 'surprised' : 'sad',
        mouth: talking ? (0.3 + Math.abs(Math.sin(t * 14)) * 0.45) : (shock2 ? 0.9 : 0.0),
        gaze: shock2 ? 0.1 : 0.55,
        lean: talking ? 0.07 : (t > 54.5 ? -0.12 : 0.02),
        hands: shock2
          ? [[-0.36, 1.18], [0.36, 1.18]]
          : [[-0.24, 0.78 + (talking ? Math.sin(t * 9) * 0.10 : 0)], [0.34, 0.84 + (talking ? Math.cos(t * 9) * 0.08 : 0)]],
        floor: 0, shadow: true
      });

      boss.mesh.visible = true;
      const bossTalk = t >= 47.35 && t <= 49.85;
      boss.pose(camera, {
        at: [0.85, 0, -2.75],
        expression: shock2 ? 'surprised' : (t > 45.7 ? 'smug' : 'angry'),
        mouth: bossTalk ? (0.35 + Math.abs(Math.sin(t * 15)) * 0.45) : (shock2 ? 0.9 : 0.0),
        gaze: shock2 ? 0.0 : -0.5,
        lean: t > 54.5 ? 0.10 : -0.03,
        hands: shock2
          ? [[-0.38, 1.20], [0.38, 1.20]]
          : bossTalk
            ? [[-0.36, 0.94 + Math.sin(t * 12) * 0.12], [0.28, 0.72]]
            : [[-0.22, 0.72], [0.22, 0.72]],
        floor: 0, shadow: true
      });
    }

    // ─── SHOT 9 (57.94 - 67.20s): Inspiring Golden Sunrise Finale (Age 93 Tribute) ───
    else {
      setActiveSets(false, false, false, false, false, false, true);
      yama.mesh.scale.setScalar(1.0);
      state.soot = 0; state.bandaged = 0; state.elder = 1; state.briefcase = 0; state.blueprint = 0;

      scene.background.setHex(0xf9cb9c);
      scene.fog.color.setHex(0xf7c594);
      scene.fog.density = 0.008;
      sun.color.setHex(0xffd28a);
      sun.intensity = 2.45;
      sun.position.set(-10, 14, -18);
      hemi.intensity = 1.05;

      const lt = t - 57.94;
      const p = ease(Math.min(1, lt / 9.2));

      camera.position.set(mix(-0.3, 0.45, p), mix(2.05, 2.65, p), mix(6.6, 8.8, p));
      camera.lookAt(0.05, 1.55, -0.25);

      const pqT = t > 59.80 ? backOut(Math.min(1, (t - 59.80) / 0.52)) : 0.001;
      tributePlaque.scale.setScalar(pqT * 0.78);

      for (let i = 0; i < petalCount; i++) {
        const px = Math.sin(i * 2.1 + lt * 0.7) * 5.2;
        const py = 5.0 - ((lt * (0.55 + (i % 4) * 0.12) + i * 0.7) % 5.0);
        const pz = -2.8 + (i % 7) * 0.9;
        dummy.position.set(px, py, pz);
        dummy.rotation.set(lt * 1.4 + i, lt * 1.1 + i * 0.5, i);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        petalInst.setMatrixAt(i, dummy.matrix);
      }
      petalInst.instanceMatrix.needsUpdate = true;

      yama.pose(camera, {
        at: [-0.82, 0.33, 0.15],
        expression: 'happy', mouth: 0.0, gaze: 0.1, lean: 0.02,
        hands: [[-0.30, 0.68 + Math.sin(t * 1.5) * 0.03], [0.32, 0.62]],
        floor: 0.33, shadow: true
      });
    }

    drawHud(t, flashAlpha, showText);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  return {
    duration: DURATION,
    title: 'Tsutomu Yamaguchi',
    ready: Promise.resolve(),
    renderer,
    drawAt
  };
}
