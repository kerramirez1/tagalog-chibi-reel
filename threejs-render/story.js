// Michael Malloy — "Mike the Durable" (1933 New York)
// 9:16 (1080x1920), 60 fps, 62.15s — Inked Comic-3D World + Wide-Cheeked Stylized Stickmen

function createStory(T, cv, w, h) {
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
  const { mix, backOut, spring, whipMix, shake, keys, aim, limb, inked, truss, actor } = S;
  const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

  const scene = new T.Scene();
  scene.background = new T.Color(0x281e2c);
  scene.fog = new T.FogExp2(0x281e2c, 0.014);

  const camera = new T.PerspectiveCamera(42, w / h, 0.1, 220);

  // ── 2. LIGHTING RIG (Warm Key + Cool Violet/Indigo Shadows + Practical Bar/Taxi/Moon Lights) ──
  const hemi = new T.HemisphereLight(0xfff1dc, 0x3b3355, 0.92);
  scene.add(hemi);

  const sun = new T.DirectionalLight(0xffe9c7, 2.35);
  sun.position.set(14, 24, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 85;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);

  const rimLight = new T.DirectionalLight(0x7aa2f7, 0.65);
  rimLight.position.set(-14, 12, -12);
  scene.add(rimLight);

  const practical = new T.PointLight(0xffad42, 0, 18, 1.5);
  scene.add(practical);

  const practical2 = new T.PointLight(0x56f07a, 0, 14, 1.6);
  scene.add(practical2);

  // ── 3. ILLUSTRATED PROCEDURAL TEXTURES & MATERIALS ──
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
    g.lineWidth = Math.max(8, Math.round(sh * 0.055));
    g.strokeRect(10, 10, sw - 20, sh - 20);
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

  const asphaltTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#3f4452';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 1100; i++) {
      const v = 54 + ((i * 37) % 28);
      g.fillStyle = `rgb(${v},${v + 2},${v + 10})`;
      g.fillRect((i * 53) % s, (i * 89) % s, 3, 3);
    }
    g.fillStyle = '#e8c45a';
    g.fillRect(s * 0.47, 0, s * 0.06, s * 0.55);
  }, 1, 10);

  const brickTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#9c4c3e';
    g.fillRect(0, 0, s, s);
    for (let row = 0; row < 16; row++) {
      const y = row * 16;
      const off = (row % 2) * 16;
      for (let col = -1; col < 9; col++) {
        const shade = ((row * 7 + col * 13) % 3);
        g.fillStyle = shade === 0 ? '#a85444' : shade === 1 ? '#8c4235' : '#b25e4d';
        g.fillRect(col * 32 + off + 1, y + 1, 30, 14);
      }
    }
  }, 2, 2);

  const woodTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#7c4c2c';
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 16) {
      g.fillStyle = y % 32 === 0 ? '#6e4225' : '#895532';
      g.fillRect(0, y, s, 15);
      g.fillStyle = '#4f2d17';
      g.fillRect(0, y + 15, s, 1);
    }
  }, 4, 4);

  const snowTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#dce8f7';
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 600; i++) {
      g.fillStyle = i % 2 === 0 ? '#eef5ff' : '#c6d8ee';
      g.fillRect((i * 71) % s, (i * 113) % s, 6, 4);
    }
  }, 6, 6);

  const tileTex = makeCanvasTex(256, (g, s) => {
    g.fillStyle = '#dde7ec';
    g.fillRect(0, 0, s, s);
    g.strokeStyle = '#b4c6d0';
    g.lineWidth = 3;
    for (let i = 0; i < s; i += 32) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, s); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(s, i); g.stroke();
    }
  }, 4, 4);

  const M = {
    asphalt: new T.MeshStandardMaterial({ map: asphaltTex, roughness: 0.88, metalness: 0.05 }),
    sidewalk: new T.MeshStandardMaterial({ color: 0xb7b3c2, roughness: 0.9, metalness: 0.03 }),
    brick: new T.MeshStandardMaterial({ map: brickTex, roughness: 0.86, metalness: 0.04 }),
    brickWarm: new T.MeshStandardMaterial({ color: 0xb66549, roughness: 0.86, metalness: 0.04 }),
    wood: new T.MeshStandardMaterial({ map: woodTex, roughness: 0.56, metalness: 0.06 }),
    mahogany: new T.MeshStandardMaterial({ color: 0x55291a, roughness: 0.25, metalness: 0.14 }),
    barWall: new T.MeshStandardMaterial({ color: 0x3b2c3e, roughness: 0.88, metalness: 0.03 }),
    steel: new T.MeshStandardMaterial({ color: 0x333c4d, roughness: 0.45, metalness: 0.55 }),
    brass: new T.MeshStandardMaterial({ color: 0xe3b24b, roughness: 0.24, metalness: 0.78 }),
    gold: new T.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.22, metalness: 0.82, emissive: 0x5c3e05, emissiveIntensity: 0.3 }),
    taxiYellow: new T.MeshStandardMaterial({ color: 0xf5bd2b, roughness: 0.28, metalness: 0.35 }),
    tireBlack: new T.MeshStandardMaterial({ color: 0x1c1c26, roughness: 0.82, metalness: 0.1 }),
    glass: new T.MeshStandardMaterial({ color: 0x9bdcff, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.58 }),
    amberGlass: new T.MeshStandardMaterial({ color: 0xe89c2e, roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.86 }),
    poisonGreen: new T.MeshStandardMaterial({ color: 0x4df05c, roughness: 0.22, metalness: 0.1, emissive: 0x1fb334, emissiveIntensity: 0.65 }),
    snow: new T.MeshStandardMaterial({ map: snowTex, roughness: 0.92, metalness: 0.02 }),
    waterBlue: new T.MeshStandardMaterial({ color: 0x58c4f6, roughness: 0.18, metalness: 0.2, transparent: true, opacity: 0.82 }),
    tile: new T.MeshStandardMaterial({ map: tileTex, roughness: 0.6, metalness: 0.05 }),
    hospWall: new T.MeshStandardMaterial({ color: 0xd4e8e6, roughness: 0.85 }),
    bedWhite: new T.MeshStandardMaterial({ color: 0xfaf9f5, roughness: 0.82 }),
    blanketBlue: new T.MeshStandardMaterial({ color: 0x5c8ab5, roughness: 0.86 }),
    courtWall: new T.MeshStandardMaterial({ color: 0x4e372b, roughness: 0.78 }),
    ironBar: new T.MeshStandardMaterial({ color: 0x262934, roughness: 0.4, metalness: 0.75 }),
    cloud: new T.MeshStandardMaterial({ color: 0xfef9f0, roughness: 0.9 }),
    lampGlow: new T.MeshBasicMaterial({ color: 0xffe49e }),
    gasGlow: new T.MeshBasicMaterial({ color: 0x62eb7e, transparent: true, opacity: 0.38 }),
    foliageSnow: new T.MeshStandardMaterial({ color: 0x5a7a8c, roughness: 0.88 }),
  };

  function addBox(parent, bw, bh, bd, mat, x, y, z, ink = true, cast = true, recv = true) {
    const m = new T.Mesh(new T.BoxGeometry(bw, bh, bd), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    if (ink) inked(m, 20);
    parent.add(m);
    return m;
  }

  function addCyl(parent, rt, rb, ch, seg, mat, x, y, z, ink = true, cast = true, recv = true) {
    const m = new T.Mesh(new T.CylinderGeometry(rt, rb, ch, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    if (ink) inked(m, 26);
    parent.add(m);
    return m;
  }

  // ── 4. SEVEN INKED COMIC-3D SETS ──

  // SET 1: MARINO'S SPEAKEASY BAR (Used for Hook 0-6.25s, Scheme 11.34-20.51s, Poison Montage 20.51-34.95s, Iconic Return 46.80-50.65s)
  const setBar = new T.Group();
  scene.add(setBar);
  addBox(setBar, 14, 0.3, 12, M.wood, 0, -0.15, 0, false, false, true);
  addBox(setBar, 14, 6.2, 0.4, M.barWall, 0, 3.1, -4.6, false, false, true);
  addBox(setBar, 0.4, 6.2, 12, M.barWall, -6.4, 3.1, 0, false, false, true);
  addBox(setBar, 0.4, 6.2, 12, M.barWall, 6.4, 3.1, 0, false, false, true);

  // Glowing Neon/Framed "MARINO'S BAR • 1933" Back-wall Sign
  const barSign = new T.Mesh(
    new T.BoxGeometry(4.2, 1.05, 0.16),
    [
      M.brass, M.brass, M.brass, M.brass,
      new T.MeshStandardMaterial({
        map: makeSignTex(512, 128, '#1e1628', '#e3b24b', [
          { text: "MARINO'S BAR", font: 'bold 50px sans-serif', y: 50, color: '#ffcf66' },
          { text: 'BRONX, NEW YORK • 1933', font: 'bold 22px sans-serif', y: 96, color: '#e9dec8' }
        ]),
        roughness: 0.35
      }),
      M.brass
    ]
  );
  barSign.position.set(0, 3.85, -4.32);
  inked(barSign, 20);
  setBar.add(barSign);

  // Back bottle shelf + colorful inked bottles
  addBox(setBar, 6.2, 0.14, 0.55, M.mahogany, 0, 2.35, -4.1);
  addBox(setBar, 6.2, 0.14, 0.55, M.mahogany, 0, 1.55, -4.1);
  for (let i = 0; i < 10; i++) {
    const bx = -2.6 + i * 0.58;
    const mat = i % 3 === 0 ? M.amberGlass : i % 3 === 1 ? M.glass : M.poisonGreen;
    addCyl(setBar, 0.09, 0.11, 0.48, 10, mat, bx, 2.66, -4.05, false);
  }

  // Glossy Mahogany Inked Bar Counter + Brass Footrail
  addBox(setBar, 6.8, 1.15, 1.15, M.mahogany, 0, 0.58, -1.35);
  addBox(setBar, 7.1, 0.14, 1.38, M.wood, 0, 1.22, -1.35);
  const rail = addCyl(setBar, 0.04, 0.04, 6.8, 10, M.brass, 0, 0.22, -0.68, false);
  rail.rotation.z = Math.PI / 2;

  // Bar stool for Mike
  addCyl(setBar, 0.28, 0.28, 0.1, 14, M.mahogany, -0.45, 0.72, -0.25);
  addCyl(setBar, 0.05, 0.08, 0.72, 10, M.steel, -0.45, 0.36, -0.25, false);

  // Pop-in "$3,500 LIFE INSURANCE" 3D Policy Board (Hook & Scheme)
  const policyBoard = new T.Mesh(
    new T.BoxGeometry(2.45, 1.55, 0.12),
    [
      M.brass, M.brass, M.brass, M.brass,
      new T.MeshStandardMaterial({
        map: makeSignTex(440, 280, '#fdf5dc', '#181527', [
          { text: 'LIFE INSURANCE', font: 'bold 34px sans-serif', y: 66, color: '#181527' },
          { text: '$3,500', font: 'bold 88px sans-serif', y: 155, color: '#2b8a3e' },
          { text: 'ACCIDENTAL DEATH POLICY', font: 'bold 22px sans-serif', y: 230, color: '#a83228' }
        ]),
        roughness: 0.45
      }),
      M.brass
    ]
  );
  policyBoard.position.set(0.85, 2.45, -1.25);
  inked(policyBoard, 20);
  setBar.add(policyBoard);

  // Spinning Gold Coins for "$3,500" beat
  const goldCoins = [];
  for (let i = 0; i < 6; i++) {
    const coin = addCyl(setBar, 0.22, 0.22, 0.06, 16, M.gold, -1.2 + i * 0.48, 2.5, -0.5, false);
    coin.rotation.x = Math.PI / 2;
    coin.visible = false;
    goldCoins.push(coin);
  }

  // Row of 8 Drink Mugs + Green Glowing Poison Bottle + Poisoned Food Plate on Bar Counter
  const drinkMugs = [];
  for (let i = 0; i < 8; i++) {
    const mug = new T.Group();
    mug.position.set(-2.2 + i * 0.52, 1.30, -1.15);
    addCyl(mug, 0.11, 0.095, 0.28, 12, M.amberGlass, 0, 0.14, 0, true, true, false);
    addCyl(mug, 0.115, 0.115, 0.06, 12, M.bedWhite, 0, 0.29, 0, false, false, false);
    setBar.add(mug);
    drinkMugs.push(mug);
  }

  const poisonBottle = new T.Group();
  poisonBottle.position.set(0.35, 1.30, -1.20);
  addCyl(poisonBottle, 0.15, 0.17, 0.42, 12, M.poisonGreen, 0, 0.21, 0);
  addCyl(poisonBottle, 0.06, 0.08, 0.18, 10, M.poisonGreen, 0, 0.50, 0, false);
  const skullLabel = new T.Mesh(
    new T.PlaneGeometry(0.28, 0.22),
    new T.MeshBasicMaterial({ map: makeSignTex(140, 110, '#181527', '#4df05c', [{ text: 'POISON', font: 'bold 28px sans-serif', y: 55, color: '#4df05c' }]) })
  );
  skullLabel.position.set(0, 0.22, 0.175);
  poisonBottle.add(skullLabel);
  setBar.add(poisonBottle);

  const poisonPlate = new T.Group();
  poisonPlate.position.set(-0.35, 1.30, -1.05);
  addCyl(poisonPlate, 0.34, 0.28, 0.06, 16, M.bedWhite, 0, 0.03, 0);
  addBox(poisonPlate, 0.36, 0.14, 0.22, M.poisonGreen, 0, 0.12, 0);
  setBar.add(poisonPlate);

  // Saloon swing doors on left for Shot 7 iconic return!
  const swingDoor = addBox(setBar, 0.12, 1.65, 1.15, M.wood, -3.2, 1.25, 0.5);

  // SET 2: 1933 NEW YORK STREET WITH OPEN-LATTICE ELEVATED SUBWAY TRUSSES (6.25-11.34s & Taxi Hit 41.30-43.95s)
  const setNYC = new T.Group();
  scene.add(setNYC);
  addBox(setNYC, 60, 0.4, 70, M.sidewalk, 0, -0.2, 0, false, false, true);
  addBox(setNYC, 6.2, 0.08, 70, M.asphalt, 0, 0.02, 0, false, false, true);
  // Inked 1933 Brick Tenements lining both sides
  [[-6.2, -12, 4.2, 8.5, 5.2], [-6.2, -4, 4.0, 7.2, 5.0], [-6.2, 4, 4.2, 9.0, 5.2],
   [6.2, -11, 4.2, 8.0, 5.2], [6.2, -3, 4.0, 9.2, 5.0], [6.2, 5, 4.2, 7.6, 5.2]].forEach(([x, z, bw, bh, bd], idx) => {
    addBox(setNYC, bw, bh, bd, idx % 2 === 0 ? M.brick : M.brickWarm, x, bh / 2, z, true);
    const sx = x < 0 ? x + bw / 2 + 0.04 : x - bw / 2 - 0.04;
    for (let wy = 1.8; wy < bh - 1.0; wy += 2.0) {
      addBox(setNYC, 0.06, 1.0, 0.9, M.glass, sx, wy, z - 1.1, false, false, false);
      addBox(setNYC, 0.06, 1.0, 0.9, M.glass, sx, wy, z + 1.1, false, false, false);
    }
  });
  // Open-lattice steel elevated subway truss gantry spanning the street (WOW FACTOR!)
  truss(setNYC, [-3.6, 0, -9], [-3.6, 5.8, -9], 0.55, 5, M.steel, 0.065, true);
  truss(setNYC, [3.6, 0, -9], [3.6, 5.8, -9], 0.55, 5, M.steel, 0.065, true);
  truss(setNYC, [-3.8, 5.6, -9], [3.8, 5.6, -9], 0.72, 6, M.steel, 0.075, true);
  // Vintage NYC Streetlamp
  addCyl(setNYC, 0.07, 0.11, 4.2, 8, M.steel, -3.4, 2.1, -1.8, false);
  const lampOrb = new T.Mesh(new T.SphereGeometry(0.26, 12, 10), M.lampGlow);
  lampOrb.position.set(-3.1, 4.25, -1.8);
  setNYC.add(lampOrb);

  // 1930s Inked Yellow Checker Taxi (Shot 6)
  const taxi = new T.Group();
  taxi.position.set(0, 0.08, -16);
  addBox(taxi, 2.05, 0.82, 4.1, M.taxiYellow, 0, 0.76, 0, true);
  addBox(taxi, 1.82, 0.78, 2.05, M.taxiYellow, 0, 1.52, -0.2, true);
  addBox(taxi, 1.65, 0.58, 0.08, M.glass, 0, 1.52, 0.85, false, false, false); // Windshield
  addBox(taxi, 0.72, 0.24, 0.22, M.bedWhite, 0, 2.02, 0.1, true); // TAXI roof sign
  // Headlights
  addCyl(taxi, 0.18, 0.18, 0.12, 12, M.lampGlow, -0.68, 0.82, 2.08, false, false, false).rotation.x = Math.PI / 2;
  addCyl(taxi, 0.18, 0.18, 0.12, 12, M.lampGlow, 0.68, 0.82, 2.08, false, false, false).rotation.x = Math.PI / 2;
  // 4 Wheels
  const taxiWheels = [];
  [[-1.05, 0.42, 1.25], [1.05, 0.42, 1.25], [-1.05, 0.42, -1.25], [1.05, 0.42, -1.25]].forEach(([wx, wy, wz]) => {
    const wh = addCyl(taxi, 0.42, 0.42, 0.24, 14, M.tireBlack, wx, wy, wz, true);
    wh.rotation.z = Math.PI / 2;
    taxiWheels.push(wh);
  });
  setNYC.add(taxi);

  // SET 3: FREEZING SNOWY NIGHT PARK (34.95 - 41.30s)
  const setSnow = new T.Group();
  scene.add(setSnow);
  addBox(setSnow, 50, 0.4, 50, M.snow, 0, -0.2, 0, false, false, true);
  // Park Bench
  addBox(setSnow, 2.6, 0.14, 0.75, M.wood, 0.2, 0.65, -1.8, true);
  addBox(setSnow, 2.6, 0.62, 0.12, M.wood, 0.2, 1.05, -2.15, true);
  addBox(setSnow, 0.14, 0.65, 0.65, M.steel, -0.95, 0.32, -1.8, false);
  addBox(setSnow, 0.14, 0.65, 0.65, M.steel, 1.35, 0.32, -1.8, false);
  // Frosted pine trees
  [[-3.6, -4.5], [3.8, -5.2], [-4.8, -1.0], [4.5, -1.5]].forEach(([tx, tz]) => {
    addCyl(setSnow, 0.18, 0.26, 1.5, 8, M.mahogany, tx, 0.75, tz, false);
    const c1 = new T.Mesh(new T.ConeGeometry(1.35, 2.6, 8), M.foliageSnow);
    c1.position.set(tx, 2.3, tz); inked(c1, 28); setSnow.add(c1);
    const c2 = new T.Mesh(new T.ConeGeometry(0.95, 1.5, 8), M.snow);
    c2.position.set(tx, 3.1, tz); setSnow.add(c2);
  });
  // Pouring Water Bucket + Splash Droplets
  const bucket = new T.Group();
  bucket.position.set(0.65, 1.65, 0.2);
  addCyl(bucket, 0.28, 0.22, 0.42, 12, M.steel, 0, 0, 0, true);
  setSnow.add(bucket);
  const splashes = [];
  for (let i = 0; i < 10; i++) {
    const sp = new T.Mesh(new T.SphereGeometry(0.09, 8, 8), M.waterBlue);
    setSnow.add(sp);
    splashes.push(sp);
  }
  // Instanced Falling Snowflakes
  const snowCount = 70;
  const snowInst = new T.InstancedMesh(new T.SphereGeometry(0.055, 6, 6), M.snow, snowCount);
  setSnow.add(snowInst);
  const dummy = new T.Object3D();

  // SET 4: HOSPITAL WARD (43.95 - 46.80s)
  const setHosp = new T.Group();
  scene.add(setHosp);
  addBox(setHosp, 12, 0.3, 12, M.tile, 0, -0.15, 0, false, false, true);
  addBox(setHosp, 12, 6.0, 0.3, M.hospWall, 0, 3.0, -3.6, false, false, true);
  // Inked Hospital Bed
  addBox(setHosp, 2.4, 0.48, 1.45, M.bedWhite, 0, 0.72, -1.0, true);
  addBox(setHosp, 1.65, 0.52, 1.48, M.blanketBlue, 0.35, 0.74, -1.0, true);
  addBox(setHosp, 0.14, 1.4, 1.5, M.steel, -1.22, 0.72, -1.0, true);
  addBox(setHosp, 0.14, 1.05, 1.5, M.steel, 1.22, 0.55, -1.0, true);
  // Red Cross Hospital Sign
  const crossSign = new T.Mesh(
    new T.BoxGeometry(2.1, 0.75, 0.1),
    [M.steel, M.steel, M.steel, M.steel,
     new T.MeshStandardMaterial({ map: makeSignTex(320, 114, '#ffffff', '#c93838', [{ text: '+ 3 WEEKS LATER', font: 'bold 34px sans-serif', y: 57, color: '#c93838' }]) }),
     M.steel]
  );
  crossSign.position.set(0, 2.85, -3.35);
  inked(crossSign, 20);
  setHosp.add(crossSign);

  // SET 5: NOIR BEDROOM (Gas Scene 50.65 - 54.00s)
  const setNoir = new T.Group();
  scene.add(setNoir);
  addBox(setNoir, 12, 0.3, 12, M.wood, 0, -0.15, 0, false, false, true);
  addBox(setNoir, 12, 6.0, 0.3, M.barWall, 0, 3.0, -3.5, false, false, true);
  addBox(setNoir, 2.5, 0.52, 1.5, M.mahogany, 0, 0.42, -1.0, true);
  addBox(setNoir, 2.3, 0.35, 1.38, M.blanketBlue, 0, 0.78, -1.0, true);
  const gasCloud = [];
  for (let i = 0; i < 8; i++) {
    const gc = new T.Mesh(new T.SphereGeometry(0.45 + (i % 3) * 0.18, 12, 10), M.gasGlow);
    setNoir.add(gc);
    gasCloud.push(gc);
  }

  // SET 6: COURTROOM & JUSTICE (54.00 - 58.65s)
  const setCourt = new T.Group();
  scene.add(setCourt);
  addBox(setCourt, 14, 0.3, 12, M.wood, 0, -0.15, 0, false, false, true);
  addBox(setCourt, 14, 6.5, 0.4, M.courtWall, 0, 3.25, -4.5, false, false, true);
  // Jail bars in background holding the 4 conspirators
  const jailBars = new T.Group();
  for (let i = -5; i <= 5; i++) {
    addCyl(jailBars, 0.055, 0.055, 4.4, 8, M.ironBar, i * 0.52, 2.2, -1.2, false);
  }
  addBox(jailBars, 5.6, 0.18, 0.18, M.ironBar, 0, 4.3, -1.2, true);
  setCourt.add(jailBars);
  // Giant Inked Wooden Judge's Gavel + Sound Block in Foreground!
  const gavelGroup = new T.Group();
  gavelGroup.position.set(0.6, 1.0, 1.2);
  addCyl(gavelGroup, 0.38, 0.42, 0.18, 14, M.mahogany, 0, -0.12, 0, true);
  const gavelArm = new T.Group();
  gavelArm.position.set(0.95, 0.25, 0);
  addCyl(gavelArm, 0.06, 0.07, 1.15, 10, M.wood, -0.5, 0, 0, true).rotation.z = Math.PI / 2;
  addCyl(gavelArm, 0.22, 0.22, 0.56, 12, M.mahogany, -0.98, 0, 0, true);
  gavelGroup.add(gavelArm);
  setCourt.add(gavelGroup);

  const verdictSign = new T.Mesh(
    new T.BoxGeometry(2.85, 0.95, 0.12),
    [M.brass, M.brass, M.brass, M.brass,
     new T.MeshStandardMaterial({ map: makeSignTex(440, 146, '#221824', '#e8483c', [
       { text: 'GUILTY', font: 'bold 54px sans-serif', y: 54, color: '#ff5c4d' },
       { text: '4 EXECUTED • 1934', font: 'bold 26px sans-serif', y: 108, color: '#f7efe2' }
     ]) }),
     M.brass]
  );
  verdictSign.position.set(0, 3.15, -1.0);
  inked(verdictSign, 20);
  setCourt.add(verdictSign);

  // SET 7: LEGENDARY GOLDEN FINALE — "MIKE THE DURABLE" (58.65 - 62.15s)
  const setFinale = new T.Group();
  scene.add(setFinale);
  addBox(setFinale, 40, 0.4, 40, M.barWall, 0, -0.2, 0, false, false, true);
  addCyl(setFinale, 2.35, 2.65, 0.45, 24, M.mahogany, 0, 0.22, 0, true, true, true);
  addCyl(setFinale, 2.42, 2.42, 0.08, 24, M.gold, 0, 0.46, 0, false, false, false);

  const legendPlaque = new T.Group();
  legendPlaque.position.set(0.92, 0.45, -0.35);
  addBox(legendPlaque, 2.25, 1.55, 0.22, M.mahogany, 0, 1.25, 0, true);
  const legendFace = new T.Mesh(
    new T.PlaneGeometry(2.05, 1.35),
    new T.MeshStandardMaterial({
      map: makeSignTex(512, 336, '#1a1426', '#f5c242', [
        { text: 'MIKE THE DURABLE', font: 'bold 42px sans-serif', y: 92, color: '#ffcf5c' },
        { text: 'MICHAEL MALLOY', font: 'bold 34px sans-serif', y: 174, color: '#ffffff' },
        { text: '1873 – 1933 • NEW YORK', font: 'bold 26px sans-serif', y: 248, color: '#d9ccb8' }
      ]),
      roughness: 0.3, metalness: 0.35
    })
  );
  legendFace.position.set(0, 1.25, 0.12);
  legendPlaque.add(legendFace);
  setFinale.add(legendPlaque);

  // ── 5. WIDE-CHEEKED STYLIZED 2D STICKMAN CAST (Persistent Continuity!) ──
  const mState = {
    mug: 1,       // holding frothy mug
    frost: 0,     // frost & icicles on cap after snow night
    bandaged: 0,  // white head bandage + arm sling after taxi hit (persists back into bar!)
    hat: 1
  };

  // HERO: Michael Malloy ("Mike the Durable") — wide cheeks, handlebar mustache, flat cap, deadpan legend!
  const mike = actor(scene, {
    ink: '#181527',
    face: '#fff4e6',
    shirt: '#6e5842',
    accent: '#b83a32',
    scale: 1.02,
    headShape: 'wide',
    mustache: 'handlebar',
    limbWidth: 0.021,
    feetStyle: 'minimal',
    rimShade: true,
    castShadow: true,
    outfit: ({ path, pose }) => {
      const [hx, hy] = pose.hip || [0, 0.56];
      const sx = hx + (pose.lean || 0), sy = hy + 0.49;
      // Red scarf tail & coat buttons
      path([[sx - 0.08, sy - 0.02], [sx - 0.10, sy - 0.24]], 0.055, '#b83a32');
      // Persistent hospital arm sling across torso after taxi crash!
      if (mState.bandaged > 0.5) {
        path([[sx - 0.13, sy - 0.02], [hx + 0.10, hy + 0.08]], 0.068, '#faf8f2');
        path([[sx - 0.13, sy - 0.02], [hx + 0.10, hy + 0.08]], 0.016, '#181527');
      }
    },
    head: ({ path, oval }) => {
      // Persistent white hospital head bandage
      if (mState.bandaged > 0.5) {
        path([[-0.34, 0.09], [0.34, 0.13], [0.31, 0.26], [-0.31, 0.23]], 0.024, '#faf8f2', true);
      }
      // Classic 1930s tweed flat cap
      if (mState.hat > 0.5) {
        path([[-0.35, 0.19], [-0.26, 0.34], [0.24, 0.35], [0.38, 0.20]], 0.028, '#534538', true);
        path([[0.15, 0.20], [0.44, 0.17]], 0.032, '#3a2e25');
      }
      // Persistent snow/frost on cap after freezing night!
      if (mState.frost > 0.5) {
        oval(0, 0.34, 0.26, 0.06, '#e6f2ff', 0.018);
        path([[-0.22, 0.18], [-0.20, 0.08]], 0.025, '#8fd4ff');
        path([[0.24, 0.18], [0.22, 0.07]], 0.025, '#8fd4ff');
      }
    },
    front: ({ path, hands }) => {
      if (mState.mug > 0.5 && hands[1]) {
        const [rx, ry] = hands[1];
        path([[rx - 0.07, ry - 0.05], [rx + 0.08, ry - 0.05], [rx + 0.07, ry + 0.13], [rx - 0.06, ry + 0.13]], 0.024, '#e89c2e', true);
        path([[rx - 0.07, ry + 0.13], [rx + 0.08, ry + 0.13]], 0.042, '#fffdf7');
      }
    }
  });

  // Tony Marino (Bar Owner — tapered head, wavy hair, bowtie/vest)
  const owner = actor(scene, {
    ink: '#181527', face: '#fceee2', shirt: '#f2ece0', accent: '#9e2626',
    scale: 1.0, headShape: 'tapered', hair: 'wavy', mustache: 'short', limbWidth: 0.021,
    rimShade: true, castShadow: true,
    outfit: ({ path, pose }) => {
      const [hx, hy] = pose.hip || [0, 0.56];
      const sx = hx + (pose.lean || 0), sy = hy + 0.49;
      // Bartender apron/vest straps
      path([[sx - 0.08, sy], [hx - 0.09, hy - 0.08]], 0.026, '#242333');
      path([[sx + 0.08, sy], [hx + 0.09, hy - 0.08]], 0.026, '#242333');
    }
  });

  // Conspirators (3 distinct 1933 gangsters in fedoras)
  function makeGangster(shirt, accent, headShape) {
    return actor(scene, {
      ink: '#181527', face: '#f8eadc', shirt, accent, scale: 0.96, headShape, limbWidth: 0.021,
      rimShade: true, castShadow: true,
      head: ({ path }) => {
        // 1930s Fedora hat
        path([[-0.40, 0.21], [0.40, 0.21]], 0.036, '#252333');
        path([[-0.26, 0.22], [-0.20, 0.40], [0.20, 0.40], [0.26, 0.22]], 0.026, '#353246', true);
        path([[-0.24, 0.25], [0.24, 0.25]], 0.030, accent);
      }
    });
  }
  const gang1 = makeGangster('#38445c', '#d99b38', 'squircle');
  const gang2 = makeGangster('#4d3b4b', '#c94c38', 'oval');
  const gang3 = makeGangster('#3a5448', '#e3b24b', 'bean');

  // NYPD Cop (snow scene)
  const cop = actor(scene, {
    ink: '#181527', face: '#fceee2', shirt: '#233b66', accent: '#f2c144', scale: 1.02,
    headShape: 'squircle', mustache: 'short', limbWidth: 0.021, rimShade: true, castShadow: true,
    head: ({ path }) => {
      path([[-0.34, 0.22], [0.34, 0.22], [0.28, 0.39], [-0.28, 0.39]], 0.026, '#1f3359', true);
      path([[-0.06, 0.30], [0.06, 0.30]], 0.048, '#f5c242');
    }
  });

  // ── 6. WEBGL ORTHOGRAPHIC HUD OVERLAY (Vignette + Impact Flash + 1-2 Word Pop-In Captions) ──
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
  hudScene.add(new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false, depthWrite: false })
  ));

  // Tight 1-2 word cues synced to exact 61.99s voiceover timestamps
  const CAPTIONS = [
    [0.00, 0.65, 'FIVE MEN'], [0.65, 1.35, 'TRIED TO'], [1.35, 2.05, 'KILL HIM'], [2.05, 2.95, 'FOR MONEY.'],
    [3.76, 4.55, 'HE ASKED'], [4.55, 5.45, 'ANOTHER DRINK.'],
    [6.23, 6.95, 'MICHAEL'], [6.95, 7.68, 'MALLOY.'],
    [7.97, 8.85, 'IN 1933,'], [8.85, 9.75, 'STREETS OF'], [9.75, 10.70, 'NEW YORK.'],
    [11.32, 12.40, 'BAR OWNER'], [12.40, 13.50, 'FOUR FRIENDS'], [13.50, 14.45, 'SECRET'], [14.45, 15.44, 'INSURANCE.'],
    [15.97, 17.05, 'BY ACCIDENT,'], [17.05, 18.25, 'COLLECT'], [18.25, 19.70, '$3,500!'],
    [20.49, 21.60, 'FIRST PLAN:'],
    [22.15, 23.20, 'FREE DRINKS...'], [23.20, 23.98, 'AND WAIT.'],
    [24.80, 25.75, 'DRANK ALL DAY.'],
    [26.48, 27.32, 'DID NOT DIE.'],
    [27.90, 28.75, 'POISON'], [28.75, 29.68, 'HIS DRINKS.'],
    [30.33, 30.98, 'KEPT DRINKING.'],
    [31.76, 32.92, 'POISONED FOOD.'],
    [33.62, 34.25, 'KEPT EATING.'],
    [35.17, 36.25, 'FREEZING NIGHT,'], [36.25, 37.45, 'IN THE SNOW,'], [37.45, 38.78, 'POURED WATER.'],
    [39.42, 40.64, 'FOUND ALIVE!'],
    [41.60, 42.30, 'A TAXI'], [42.30, 43.06, 'RAN HIM DOWN.'],
    [43.96, 45.10, 'THREE WEEKS'], [45.10, 46.26, 'BROKEN BONES.'],
    [47.07, 47.95, 'WALKED BACK'], [47.95, 48.78, 'SAME BAR...'],
    [49.19, 50.04, 'ANOTHER DRINK.'],
    [50.88, 52.10, 'IN THE END,'], [52.10, 53.66, 'GAS IN SLEEP.'],
    [54.13, 55.10, 'THE TRUTH'], [55.10, 56.12, 'CAME OUT.'],
    [56.87, 58.18, '4 EXECUTED.'],
    [58.97, 60.20, 'COULD NOT KILL:'],
    [60.81, 61.38, 'MIKE THE'], [61.38, 62.10, 'DURABLE.']
  ];

  function drawHud(t, flashAlpha, showText) {
    const hw = hudCanvas.width, hh = hudCanvas.height;
    hudCtx.clearRect(0, 0, hw, hh);

    const grad = hudCtx.createRadialGradient(hw * 0.5, hh * 0.45, hw * 0.30, hw * 0.5, hh * 0.45, hh * 0.66);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(14,10,24,0.34)');
    hudCtx.fillStyle = grad;
    hudCtx.fillRect(0, 0, hw, hh);

    if (flashAlpha > 0.005) {
      hudCtx.fillStyle = `rgba(255,248,230,${Math.min(0.92, flashAlpha).toFixed(3)})`;
      hudCtx.fillRect(0, 0, hw, hh);
    }

    if (showText) {
      let active = null;
      for (let i = 0; i < CAPTIONS.length; i++) {
        if (t >= CAPTIONS[i][0] && t < CAPTIONS[i][1]) { active = CAPTIONS[i]; break; }
      }
      if (active) {
        const age = t - active[0];
        const pop = age < 0.13 ? backOut(age / 0.13) : 1.0;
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

        hudCtx.shadowColor = 'rgba(10,8,18,0.72)';
        hudCtx.shadowBlur = 18;
        hudCtx.shadowOffsetY = 8;

        hudCtx.strokeStyle = '#130f1d';
        hudCtx.lineWidth = 18;
        hudCtx.strokeText(text, 0, 0);

        hudCtx.shadowColor = 'transparent';
        hudCtx.fillStyle = text.includes('$3,500') || text.includes('DURABLE') ? '#ffda66' : '#ffffff';
        hudCtx.fillText(text, 0, 0);
        hudCtx.restore();
      }
    }
    hudTex.needsUpdate = true;
  }

  // ── 7. MAIN FRAME RENDER (62.15 SECONDS) ──
  const DURATION = 62.15;

  function showSet(bar, nyc, snow, hosp, noir, court, fin) {
    setBar.visible = bar;
    setNYC.visible = nyc;
    setSnow.visible = snow;
    setHosp.visible = hosp;
    setNoir.visible = noir;
    setCourt.visible = court;
    setFinale.visible = fin;
  }

  function hideAllActors() {
    mike.mesh.visible = mike.shadow.visible = false;
    owner.mesh.visible = owner.shadow.visible = false;
    gang1.mesh.visible = gang1.shadow.visible = false;
    gang2.mesh.visible = gang2.shadow.visible = false;
    gang3.mesh.visible = gang3.shadow.visible = false;
    cop.mesh.visible = cop.shadow.visible = false;
  }

  function drawAt(t, showText = true) {
    t = Math.max(0, Math.min(DURATION, t));
    let flashAlpha = 0;
    practical.intensity = 0;
    practical2.intensity = 0;
    hideAllActors();

    // Reset bar props
    policyBoard.scale.setScalar(0.001);
    poisonBottle.scale.setScalar(0.001);
    poisonPlate.scale.setScalar(0.001);
    drinkMugs.forEach(m => m.scale.setScalar(0.001));
    goldCoins.forEach(c => c.visible = false);
    swingDoor.rotation.y = 0;

    // ─── SHOT 1 (0.00 - 6.25s): Hook — Speakeasy Bar, $3,500 Scheme vs Deadpan Mike Asking for Another Drink ───
    if (t < 6.25) {
      showSet(true, false, false, false, false, false, false);
      scene.background.setHex(0x281c2e);
      scene.fog.color.setHex(0x281c2e);
      scene.fog.density = 0.018;
      sun.color.setHex(0xffdfa8); sun.intensity = 1.9; sun.position.set(6, 12, 10);
      hemi.intensity = 0.85;
      practical.color.setHex(0xffab40); practical.position.set(0, 3.2, -0.5); practical.intensity = 7.5;

      mState.mug = 1; mState.frost = 0; mState.bandaged = 0; mState.hat = 1;

      // Pop-in $3,500 board on hook, then whip-push onto deadpan Mike raising his mug!
      const bp = t < 3.4 ? backOut(Math.min(1, t / 0.42)) : Math.max(0.001, 1 - ease((t - 3.4) / 0.3));
      policyBoard.scale.setScalar(bp * 0.85);
      policyBoard.position.set(0.75, 2.55, -1.55);

      const p = whipMix(t, 3.35, 3.95);
      camera.position.set(mix(0.35, -0.45, p), mix(2.2, 1.85, p), mix(4.9, 3.35, p));
      camera.lookAt(mix(0.1, -0.45, p), mix(1.55, 1.45, p), mix(-1.2, -0.35, p));

      mike.mesh.visible = true;
      const raise = ease(Math.max(0, Math.min(1, (t - 3.7) / 0.55)));
      mike.pose(camera, {
        at: [-0.45, 0.35, -0.25],
        expression: 'deadpan',
        gaze: 0.15,
        hands: [[-0.26, 0.65], [0.30, mix(0.66, 1.06, raise)]],
        floor: 0.0, shadow: true
      });

      // Conspirators lurking behind bar counter
      owner.mesh.visible = gang1.mesh.visible = gang2.mesh.visible = true;
      owner.pose(camera, { at: [0.85, 0, -2.55], expression: 'smug', gaze: -0.35, floor: 0 });
      gang1.pose(camera, { at: [-1.65, 0, -2.65], expression: 'angry', gaze: 0.4, floor: 0 });
      gang2.pose(camera, { at: [2.05, 0, -2.75], expression: 'smug', gaze: -0.5, floor: 0 });
    }

    // ─── SHOT 2 (6.25 - 11.34s): 1933 New York Street + Inked Elevated Subway Trusses ───
    else if (t < 11.34) {
      showSet(false, true, false, false, false, false, false);
      taxi.visible = false;
      scene.background.setHex(0x6d8eb0);
      scene.fog.color.setHex(0x6d8eb0);
      scene.fog.density = 0.011;
      sun.color.setHex(0xffe7c2); sun.intensity = 2.35; sun.position.set(12, 22, 14);
      hemi.intensity = 0.95;

      mState.mug = 0; mState.frost = 0; mState.bandaged = 0; mState.hat = 1;

      const lt = t - 6.25;
      const mz = mix(6.5, -0.8, lt / 5.1);
      const stride = Math.sin(t * 6.8);
      const lL = Math.max(0, Math.cos(t * 6.8)) * 0.14;
      const lR = Math.max(0, -Math.cos(t * 6.8)) * 0.14;

      camera.position.set(mix(1.2, -0.8, ease(lt / 5.1)), mix(2.2, 2.55, ease(lt / 5.1)), mz + 6.2);
      camera.lookAt(-0.25, 1.55, mz - 1.2);

      mike.mesh.visible = true;
      mike.pose(camera, {
        at: [-0.35, 0.02, mz],
        expression: 'deadpan',
        lean: 0.04,
        feet: [[-0.14 - stride * 0.12, 0.02 + lL], [0.14 + stride * 0.12, 0.02 + lR]],
        hands: [[-0.26, 0.56 + stride * 0.07], [0.26, 0.56 - stride * 0.07]],
        floor: 0.02, shadow: true
      });
    }

    // ─── SHOT 3 (11.34 - 20.51s): The $3,500 Insurance Scheme in Marino's Bar ───
    else if (t < 20.51) {
      showSet(true, false, false, false, false, false, false);
      scene.background.setHex(0x281c2e);
      scene.fog.color.setHex(0x281c2e);
      sun.color.setHex(0xffdfa8); sun.intensity = 1.95; sun.position.set(6, 12, 10);
      practical.color.setHex(0xffb547); practical.position.set(0, 3.2, -0.5); practical.intensity = 8.0;

      const lt = t - 11.34;
      camera.position.set(mix(-0.5, 0.2, ease(lt / 9.1)), 2.1, mix(5.8, 4.9, ease(lt / 9.1)));
      camera.lookAt(0, 1.65, -1.6);

      // Policy board pops in at 12.1s
      const pp = t > 12.0 ? backOut(Math.min(1, (t - 12.0) / 0.45)) : 0.001;
      policyBoard.scale.setScalar(pp * 0.78);
      policyBoard.position.set(0, 2.88, -1.25);

      // Spinning gold coins pop in at 17.5s ("$3,500")
      if (t > 17.4) {
        goldCoins.forEach((c, i) => {
          c.visible = true;
          const cp = backOut(Math.min(1, (t - 17.4 - i * 0.06) / 0.3));
          c.scale.setScalar(Math.max(0.001, cp));
          c.position.y = 1.55 + Math.sin(t * 5 + i) * 0.14;
          c.rotation.z = t * 4.5 + i;
        });
      }

      owner.mesh.visible = gang1.mesh.visible = gang2.mesh.visible = gang3.mesh.visible = true;
      const talk = t > 11.5 && t < 19.5 ? Math.abs(Math.sin(t * 13)) * 0.4 : 0;
      owner.pose(camera, { at: [0.0, 0, -2.35], expression: 'smug', mouth: talk, hands: [[-0.25, 0.72], [0.28, 0.85]], floor: 0 });
      gang1.pose(camera, { at: [-1.45, 0, -2.25], expression: 'smug', gaze: 0.45, floor: 0 });
      gang2.pose(camera, { at: [1.45, 0, -2.25], expression: 'smug', gaze: -0.45, floor: 0 });
      gang3.pose(camera, { at: [-0.85, 0, -3.15], expression: 'happy', floor: 0 });
    }

    // ─── SHOT 4 (20.51 - 34.95s): Escalating Poison Montage — Unlimited Drinks -> Poison Drink -> Poison Food! ───
    else if (t < 34.95) {
      showSet(true, false, false, false, false, false, false);
      scene.background.setHex(0x281c2e);
      scene.fog.color.setHex(0x281c2e);
      sun.color.setHex(0xffdfa8); sun.intensity = 2.0; sun.position.set(6, 12, 10);
      practical.color.setHex(0xffb547); practical.position.set(0, 3.2, -0.5); practical.intensity = 8.0;

      mState.mug = 1; mState.frost = 0; mState.bandaged = 0; mState.hat = 1;

      const phase = t < 27.6 ? 0 : t < 31.4 ? 1 : 2;
      // Motivated camera punch-ins on each escalating attempt
      const camZ = phase === 0 ? mix(5.2, 4.7, ease((t - 20.5) / 7.0)) : phase === 1 ? 4.65 : 4.55;
      const camX = phase === 0 ? 0.05 : phase === 1 ? 0.15 : -0.15;
      camera.position.set(camX, 2.0, camZ);
      camera.lookAt(0.05, 1.45, -1.1);

      // 8 mugs pop in sequentially!
      drinkMugs.forEach((m, i) => {
        const mt = t - (22.15 + i * 0.28);
        m.scale.setScalar(mt > 0 ? backOut(Math.min(1, mt / 0.25)) : 0.001);
      });

      // Green poison bottle pops in at 27.92s with eerie green light!
      if (t >= 27.90) {
        poisonBottle.scale.setScalar(backOut(Math.min(1, (t - 27.90) / 0.32)));
        practical2.color.setHex(0x4df05c); practical2.position.set(0.35, 1.75, -1.0); practical2.intensity = 6.5;
      }
      // Poisoned food plate pops in at 31.78s!
      if (t >= 31.75) {
        poisonPlate.scale.setScalar(backOut(Math.min(1, (t - 31.75) / 0.32)));
      }

      // Mike casually drinking/eating completely unbothered (deadpan!)
      mike.mesh.visible = true;
      const sip = Math.abs(Math.sin(t * 5.2));
      mike.pose(camera, {
        at: [-0.62, 0.35, -0.25],
        expression: 'deadpan',
        mouth: sip > 0.65 ? 0.35 : 0,
        hands: [[-0.25, 0.65], [0.28, 0.72 + sip * 0.24]],
        floor: 0, shadow: true
      });

      // Bar Owner & Friend growing progressively MORE shocked every time Mike survives!
      owner.mesh.visible = gang1.mesh.visible = true;
      const shocked = (t > 26.2 && t < 27.8) || t > 30.1;
      owner.pose(camera, {
        at: [0.85, 0, -2.25],
        expression: shocked ? 'surprised' : 'smug',
        mouth: shocked ? 0.85 : 0,
        hands: shocked ? [[-0.36, 1.15], [0.36, 1.15]] : [[-0.24, 0.72], [0.28, 0.85]],
        floor: 0
      });
      gang1.pose(camera, {
        at: [1.95, 0, -2.45],
        expression: shocked ? 'surprised' : 'smug',
        mouth: shocked ? 0.75 : 0,
        gaze: -0.45,
        floor: 0
      });
    }

    // ─── SHOT 5 (34.95 - 41.30s): Freezing Snow Night + Bucket Splash + NYPD Cop Finds Him Alive! ───
    else if (t < 41.30) {
      showSet(false, false, true, false, false, false, false);
      scene.background.setHex(0x162038);
      scene.fog.color.setHex(0x162038);
      scene.fog.density = 0.018;
      sun.color.setHex(0xa8c8ff); sun.intensity = 1.65; sun.position.set(-8, 18, 12);
      hemi.intensity = 0.65;
      practical.color.setHex(0xffe6a3); practical.position.set(-1.5, 2.2, 1.5); practical.intensity = t > 39.2 ? 9.0 : 2.5;

      mState.mug = 0; mState.frost = t > 37.5 ? 1 : 0; mState.bandaged = 0; mState.hat = 1;

      const lt = t - 34.95;
      camera.position.set(mix(-0.8, 0.4, ease(lt / 6.3)), mix(2.3, 1.85, ease(lt / 6.3)), mix(5.8, 4.4, ease(lt / 6.3)));
      camera.lookAt(0, 1.1, -0.6);

      // Snowfall
      for (let i = 0; i < snowCount; i++) {
        dummy.position.set(
          Math.sin(i * 1.9 + lt * 0.9) * 5.2,
          5.5 - ((lt * (1.2 + (i % 4) * 0.25) + i * 0.6) % 5.5),
          -4.0 + (i % 8) * 1.1
        );
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        snowInst.setMatrixAt(i, dummy.matrix);
      }
      snowInst.instanceMatrix.needsUpdate = true;

      // Water bucket tips at 37.2 - 38.6s
      const pourP = Math.max(0, Math.min(1, (t - 37.1) / 0.8));
      bucket.visible = t < 39.2;
      bucket.rotation.z = pourP * 1.65;
      splashes.forEach((sp, i) => {
        sp.visible = t > 37.4 && t < 39.1;
        const sf = ((t - 37.4) * 2.2 + i * 0.12) % 1;
        sp.position.set(0.35 - sf * 0.55 + Math.sin(i * 2) * 0.15, 1.45 - sf * 1.25, 0.2);
      });

      // Mike lies in snow -> sits right up alive & frosted when NYPD cop arrives at 39.44s!
      const awake = ease(Math.max(0, Math.min(1, (t - 39.35) / 0.55)));
      mike.mesh.visible = true;
      mike.pose(camera, {
        at: [0.05, 0.02, -0.3],
        hip: [0, mix(0.24, 0.56, awake)],
        lean: mix(0.35, 0.02, awake),
        expression: awake > 0.5 ? 'deadpan' : 'drowsy',
        floor: 0.02, shadow: true
      });

      if (t >= 39.0) {
        cop.mesh.visible = true;
        const cp = ease(Math.min(1, (t - 39.0) / 0.6));
        cop.pose(camera, {
          at: [mix(-2.8, -1.35, cp), 0.02, -0.2],
          expression: 'surprised',
          gaze: 0.5,
          hands: [[-0.25, 0.68], [0.36, 0.88]],
          floor: 0.02, shadow: true
        });
      }
    }

    // ─── SHOT 6A (41.30 - 43.95s): 1930s Yellow Taxi Run-Down! ───
    else if (t < 43.95) {
      showSet(false, true, false, false, false, false, false);
      taxi.visible = true;
      scene.background.setHex(0x28324a);
      scene.fog.color.setHex(0x28324a);
      scene.fog.density = 0.014;
      sun.color.setHex(0xc8d8ff); sun.intensity = 1.6; sun.position.set(8, 16, 12);
      hemi.intensity = 0.72;

      mState.mug = 0; mState.frost = 0; mState.bandaged = 0; mState.hat = 1;

      const lt = t - 41.30;
      const rush = ease(Math.min(1, lt / 1.75));
      taxi.position.set(0.2, 0.08, mix(-18, 0.6, rush));
      taxiWheels.forEach(wh => { wh.rotation.x = lt * 16; });
      practical.color.setHex(0xfff0aa); practical.position.set(0.2, 1.0, taxi.position.z + 2.4); practical.intensity = 10.0;

      const sh = t > 42.90 ? shake(t, 42.90, 0.85, 0.42) : [0, 0, 0];
      flashAlpha = t > 42.92 && t < 43.35 ? (1 - (t - 42.92) / 0.43) * 0.72 : 0;

      camera.position.set(2.4 + sh[0], 2.1 + sh[1], 5.6 + sh[2]);
      camera.lookAt(0.1, 1.25, 0.2);

      // Mike gets bumped skyward on impact (cartoon slapstick!)
      const hitP = Math.max(0, (t - 42.92) / 0.8);
      mike.mesh.visible = true;
      mike.pose(camera, {
        at: [0.2 + hitP * 0.9, 0.05 + Math.sin(Math.min(1, hitP) * Math.PI) * 1.4, 1.8 + hitP * 0.5],
        tilt: hitP * 0.9,
        expression: t > 42.3 ? 'surprised' : 'deadpan',
        hands: [[-0.38, 1.15], [0.38, 1.15]],
        floor: 0.05, shadow: true
      });
    }

    // ─── SHOT 6B (43.95 - 46.80s): Three Weeks in Hospital (Bandages & Sling Applied!) ───
    else if (t < 46.80) {
      showSet(false, false, false, true, false, false, false);
      scene.background.setHex(0xd4e8e6);
      scene.fog.color.setHex(0xd4e8e6);
      scene.fog.density = 0.008;
      sun.color.setHex(0xffffff); sun.intensity = 2.1; sun.position.set(8, 16, 12);
      hemi.intensity = 1.05;

      mState.mug = 0; mState.frost = 0; mState.bandaged = 1; mState.hat = 0;

      const lt = t - 43.95;
      camera.position.set(mix(-0.4, 0.25, ease(lt / 2.8)), 1.95, mix(4.6, 3.8, ease(lt / 2.8)));
      camera.lookAt(0, 1.35, -1.0);

      crossSign.scale.setScalar(backOut(Math.min(1, lt / 0.4)));

      mike.mesh.visible = true;
      mike.pose(camera, {
        at: [-0.35, 0.55, -0.95],
        hip: [0, 0.35],
        expression: 'deadpan',
        floor: 0.55, shadow: false
      });
    }

    // ─── SHOT 7 (46.80 - 50.65s): ICONIC CALLBACK — Bandaged Mike Walks Back into Bar & Asks for a Drink! ───
    else if (t < 50.65) {
      showSet(true, false, false, false, false, false, false);
      scene.background.setHex(0x281c2e);
      scene.fog.color.setHex(0x281c2e);
      sun.color.setHex(0xffdfa8); sun.intensity = 2.0; sun.position.set(6, 12, 10);
      practical.color.setHex(0xffb547); practical.position.set(0, 3.2, -0.5); practical.intensity = 8.5;

      // PERSISTENT CONTINUITY: still bandaged + sling + flat cap back on!
      mState.mug = t > 49.0 ? 1 : 0; mState.frost = 0; mState.bandaged = 1; mState.hat = 1;

      const lt = t - 46.80;
      // Saloon door bursts open with spring bounce!
      swingDoor.rotation.y = Math.sin(Math.min(1, lt / 0.9) * Math.PI) * 1.1;

      const walkP = ease(Math.min(1, lt / 1.9));
      const mx = mix(-2.6, -0.55, walkP);
      const stride = walkP < 0.98 ? Math.sin(t * 7.5) : 0;

      camera.position.set(mix(-0.4, 0.1, walkP), 2.0, mix(5.6, 4.75, walkP));
      camera.lookAt(0.05, 1.45, -1.1);

      mike.mesh.visible = true;
      mike.pose(camera, {
        at: [mx, 0.02, -0.25],
        expression: 'deadpan',
        feet: [[-0.14 - stride * 0.10, 0.02], [0.14 + stride * 0.10, 0.02]],
        hands: [[-0.22, 0.65], [0.34, t > 48.8 ? 0.98 : 0.64]],
        floor: 0.02, shadow: true
      });

      // Bar Owner & Friend completely gobsmacked!
      owner.mesh.visible = gang1.mesh.visible = true;
      owner.pose(camera, {
        at: [0.85, 0, -2.25],
        expression: 'surprised', mouth: 0.95,
        hands: [[-0.38, 1.22], [0.38, 1.22]],
        floor: 0
      });
      gang1.pose(camera, {
        at: [1.95, 0, -2.45],
        expression: 'surprised', mouth: 0.85, gaze: -0.45,
        floor: 0
      });
    }

    // ─── SHOT 8A (50.65 - 54.00s): Noir Bedroom — Gas While Sleeping ───
    else if (t < 54.00) {
      showSet(false, false, false, false, true, false, false);
      scene.background.setHex(0x111520);
      scene.fog.color.setHex(0x111520);
      scene.fog.density = 0.025;
      sun.color.setHex(0x7aa2f7); sun.intensity = 1.1; sun.position.set(-8, 14, 10);
      hemi.intensity = 0.45;
      practical2.color.setHex(0x52e06b); practical2.position.set(0, 1.6, -0.8); practical2.intensity = 5.5;

      mState.mug = 0; mState.frost = 0; mState.bandaged = 1; mState.hat = 0;
      const lt = t - 50.65;
      camera.position.set(0, 2.05, mix(4.8, 3.6, ease(lt / 3.3)));
      camera.lookAt(0, 1.2, -1.0);

      gasCloud.forEach((gc, i) => {
        gc.position.set(Math.sin(t * 0.9 + i * 1.1) * 1.4, 1.15 + ((lt * 0.35 + i * 0.25) % 1.4), -0.8 + (i % 3) * 0.2);
        gc.scale.setScalar(0.8 + Math.sin(t * 1.4 + i) * 0.25);
      });

      mike.mesh.visible = true;
      mike.pose(camera, { at: [-0.3, 0.55, -0.95], hip: [0, 0.30], expression: 'drowsy', floor: 0.55, shadow: false });
    }

    // ─── SHOT 8B (54.00 - 58.65s): Courtroom & Justice — Gavel Slam + 4 Executed Behind Bars ───
    else if (t < 58.65) {
      showSet(false, false, false, false, false, true, false);
      scene.background.setHex(0x241920);
      scene.fog.color.setHex(0x241920);
      scene.fog.density = 0.015;
      sun.color.setHex(0xffdfba); sun.intensity = 2.05; sun.position.set(6, 14, 12);
      hemi.intensity = 0.78;

      const lt = t - 54.00;
      const slamP = Math.max(0, Math.min(1, (t - 56.15) / 0.22));
      gavelArm.rotation.z = mix(0.65, -0.18, ease(slamP));
      const sh = t > 56.35 ? shake(t, 56.35, 0.65, 0.28) : [0, 0, 0];

      camera.position.set(sh[0], 2.1 + sh[1], mix(5.8, 4.7, ease(lt / 4.6)) + sh[2]);
      camera.lookAt(0, 1.75, -1.0);

      verdictSign.scale.setScalar(t > 56.35 ? backOut(Math.min(1, (t - 56.35) / 0.35)) : 0.001);

      // 4 Conspirators glumly behind the iron jail bars!
      owner.mesh.visible = gang1.mesh.visible = gang2.mesh.visible = gang3.mesh.visible = true;
      owner.pose(camera, { at: [-1.15, 0, -2.3], expression: 'sad', floor: 0 });
      gang1.pose(camera, { at: [-0.35, 0, -2.3], expression: 'sad', floor: 0 });
      gang2.pose(camera, { at: [0.45, 0, -2.3], expression: 'sad', floor: 0 });
      gang3.pose(camera, { at: [1.25, 0, -2.3], expression: 'sad', floor: 0 });
    }

    // ─── SHOT 9 (58.65 - 62.15s): Legendary Golden Finale — "MIKE THE DURABLE" ───
    else {
      showSet(false, false, false, false, false, false, true);
      scene.background.setHex(0x23192b);
      scene.fog.color.setHex(0x23192b);
      scene.fog.density = 0.012;
      sun.color.setHex(0xffd478); sun.intensity = 2.6; sun.position.set(6, 16, 12);
      hemi.intensity = 0.92;
      practical.color.setHex(0xffcb57); practical.position.set(0, 3.8, 1.2); practical.intensity = 10.5;

      mState.mug = 1; mState.frost = 0; mState.bandaged = 0; mState.hat = 1;

      const lt = t - 58.65;
      const p = ease(Math.min(1, lt / 3.4));
      camera.position.set(mix(-0.35, 0.35, p), mix(1.95, 2.45, p), mix(5.8, 7.6, p));
      camera.lookAt(0.05, 1.55, -0.15);

      const pq = t > 60.20 ? backOut(Math.min(1, (t - 60.20) / 0.45)) : 0.001;
      legendPlaque.scale.setScalar(pq * 0.80);

      mike.mesh.visible = true;
      mike.pose(camera, {
        at: [-0.78, 0.46, 0.15],
        expression: 'smug',
        gaze: 0.1,
        hands: [[-0.28, 0.64], [0.34, 1.04 + Math.sin(t * 3) * 0.03]],
        floor: 0.46, shadow: true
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
    title: 'Mike the Durable',
    ready: Promise.resolve(),
    renderer,
    drawAt
  };
}
