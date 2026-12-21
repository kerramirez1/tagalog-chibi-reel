// Terracotta Army Discovery (Yang Zhifa, March 1974 — Xi'an, China)
// Vertical 9:16 (1080x1920), 60 fps, 63.50 s — 100% deterministic drawAt(t)
// Connected 3D World: Zone A (1974 Xiyang Village & Well Pit) -> Excavation Ramp -> Zone B (Pit 1 Vault & Qin Shi Huang Mausoleum)

function createStory(THREE, canvas, width, height) {
  const W = width || 1080;
  const H = height || 1920;
  const DURATION = 63.5;

  // Deterministic PRNG for one-time procedural texture/prop setup ONLY (zero Math.random anywhere)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  // Strictly 1-argument kit.smootherstep(u) — NEVER 3-arg!
  const win = (t, a, b) => sstep((t - a) / Math.max(1e-4, b - a));
  const pulse = (t, a, peak, b) => (t <= a || t >= b ? 0 : t < peak ? win(t, a, peak) : 1 - win(t, peak, b));

  // Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd7b98b);
  scene.fog = new THREE.FogExp2(0xd9be93, 0.0145);

  const camera = new THREE.PerspectiveCamera(48, W / H, 0.12, 160);

  // Use stickmanKit(THREE)
  const kit = stickmanKit(THREE);
  kit.patchStableShadows();
  const sstep = (u) => kit.smootherstep(u);

  // Cloud-safe headgear height sync table (matches stickman.js BODY_PROFILES)
  const BODY_HEAD_Y = { short: 1.218, thin: 1.378, tall: 1.538 };

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. PROCEDURAL PBR TEXTURES (Loess Earth, Qin Brick, Rammed Earth, Wood, Terracotta, Bronze)
  // ═══════════════════════════════════════════════════════════════════════════
  function makePBRTex(size, rx, ry, drawFn) {
    const cC = document.createElement('canvas');
    const cB = document.createElement('canvas');
    const cR = document.createElement('canvas');
    cC.width = cC.height = cB.width = cB.height = cR.width = cR.height = size;
    const ctx = cC.getContext('2d');
    const btx = cB.getContext('2d');
    const rtx = cR.getContext('2d');
    drawFn(ctx, btx, rtx, size);
    const wrap = (cv, isCol) => {
      const tx = new THREE.CanvasTexture(cv);
      if (isCol) tx.colorSpace = THREE.SRGBColorSpace;
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      tx.repeat.set(rx, ry);
      return tx;
    };
    return { map: wrap(cC, true), bumpMap: wrap(cB, false), roughnessMap: wrap(cR, false) };
  }

  // Cracked Shaanxi drought loess earth
  const loessPBR = makePBRTex(256, 12, 12, (ctx, btx, rtx, S) => {
    const rnd = mulberry32(197401);
    ctx.fillStyle = '#b9935f';
    ctx.fillRect(0, 0, S, S);
    btx.fillStyle = '#909090';
    btx.fillRect(0, 0, S, S);
    rtx.fillStyle = '#e5e5e5';
    rtx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * S, y = rnd() * S, r = 2 + rnd() * 9;
      const d = Math.floor((rnd() - 0.5) * 28);
      ctx.fillStyle = `rgb(${182 + d},${143 + d},${92 + d})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      const bv = Math.floor(130 + d * 1.4);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.beginPath(); btx.arc(x, y, r, 0, Math.PI * 2); btx.fill();
    }
    // Drought cracks
    ctx.strokeStyle = 'rgba(72,49,28,0.48)';
    btx.strokeStyle = '#181818';
    ctx.lineWidth = 1.6;
    btx.lineWidth = 2.4;
    for (let i = 0; i < 24; i++) {
      let x = rnd() * S, y = rnd() * S;
      ctx.beginPath(); btx.beginPath();
      ctx.moveTo(x, y); btx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += (rnd() - 0.5) * 44;
        y += (rnd() - 0.5) * 44;
        ctx.lineTo(x, y); btx.lineTo(x, y);
      }
      ctx.stroke(); btx.stroke();
    }
  });

  // Packed dirt road
  const roadPBR = makePBRTex(256, 8, 2, (ctx, btx, rtx, S) => {
    const rnd = mulberry32(197402);
    ctx.fillStyle = '#a48358';
    ctx.fillRect(0, 0, S, S);
    btx.fillStyle = '#888888';
    btx.fillRect(0, 0, S, S);
    rtx.fillStyle = '#dcdcdc';
    rtx.fillRect(0, 0, S, S);
    // Wheel ruts
    for (const ry of [74, 182]) {
      ctx.fillStyle = 'rgba(84,62,38,0.34)';
      ctx.fillRect(0, ry - 14, S, 28);
      btx.fillStyle = '#404040';
      btx.fillRect(0, ry - 12, S, 24);
    }
    for (let i = 0; i < 320; i++) {
      const x = rnd() * S, y = rnd() * S, r = 1 + rnd() * 3.5;
      const v = Math.floor(135 + rnd() * 45);
      ctx.fillStyle = `rgb(${v + 25},${v},${v - 28})`;
      ctx.fillRect(x, y, r * 2, r);
      btx.fillStyle = `rgb(${v},${v},${v})`;
      btx.fillRect(x, y, r * 2, r);
    }
  });

  // Qin Dynasty grey brick floor (Pit 1)
  const qinBrickPBR = makePBRTex(256, 10, 12, (ctx, btx, rtx, S) => {
    const rnd = mulberry32(21001);
    ctx.fillStyle = '#38363a';
    ctx.fillRect(0, 0, S, S);
    btx.fillStyle = '#202020';
    btx.fillRect(0, 0, S, S);
    rtx.fillStyle = '#d8d8d8';
    rtx.fillRect(0, 0, S, S);
    const rows = 8, cols = 4;
    const bh = S / rows, bw = S / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + off, y = r * bh;
        const v = Math.floor(88 + rnd() * 32);
        const warm = Math.floor(rnd() * 14);
        ctx.fillStyle = `rgb(${v + warm},${v + Math.floor(warm * 0.6)},${v - 2})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        const bv = Math.floor(170 + rnd() * 55);
        btx.fillStyle = `rgb(${bv},${bv},${bv})`;
        btx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
        const rv = Math.floor(175 + rnd() * 55);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rtx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
  });

  // Stratified rammed-earth partition wall texture
  const rammedEarthPBR = makePBRTex(256, 6, 2, (ctx, btx, rtx, S) => {
    const rnd = mulberry32(21002);
    ctx.fillStyle = '#8b6a48';
    ctx.fillRect(0, 0, S, S);
    btx.fillStyle = '#808080';
    btx.fillRect(0, 0, S, S);
    rtx.fillStyle = '#eaeaea';
    rtx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 16) {
      const d = Math.floor((rnd() - 0.5) * 32);
      ctx.fillStyle = `rgb(${138 + d},${106 + Math.floor(d * 0.8)},${72 + Math.floor(d * 0.6)})`;
      ctx.fillRect(0, y, S, 15);
      ctx.fillStyle = 'rgba(42,28,16,0.35)';
      ctx.fillRect(0, y + 14, S, 2);
      btx.fillStyle = `rgb(${150 + d},${150 + d},${150 + d})`;
      btx.fillRect(0, y, S, 14);
      btx.fillStyle = '#303030';
      btx.fillRect(0, y + 14, S, 2);
    }
  });

  // Shaanxi weathered timber / wood planks
  const woodPBR = makePBRTex(256, 3, 2, (ctx, btx, rtx, S) => {
    const rnd = mulberry32(197403);
    ctx.fillStyle = '#6c4b30';
    ctx.fillRect(0, 0, S, S);
    btx.fillStyle = '#909090';
    btx.fillRect(0, 0, S, S);
    rtx.fillStyle = '#cfcfcf';
    rtx.fillRect(0, 0, S, S);
    for (let p = 0; p < 6; p++) {
      const py = p * (S / 6);
      const d = Math.floor((rnd() - 0.5) * 24);
      ctx.fillStyle = `rgb(${108 + d},${76 + d},${48 + Math.floor(d * 0.7)})`;
      ctx.fillRect(0, py + 2, S, S / 6 - 3);
      for (let g = 0; g < 12; g++) {
        ctx.fillStyle = 'rgba(38,24,12,0.18)';
        ctx.fillRect(0, py + 4 + rnd() * (S / 6 - 8), S, 1.5);
      }
      btx.fillStyle = '#242424';
      btx.fillRect(0, py, S, 2);
    }
  });

  // Terracotta fired clay PBR texture
  const clayPBR = makePBRTex(256, 2, 2, (ctx, btx, rtx, S) => {
    const rnd = mulberry32(21003);
    ctx.fillStyle = '#a66b4c';
    ctx.fillRect(0, 0, S, S);
    btx.fillStyle = '#888888';
    btx.fillRect(0, 0, S, S);
    rtx.fillStyle = '#d4d4d4';
    rtx.fillRect(0, 0, S, S);
    for (let i = 0; i < 500; i++) {
      const x = rnd() * S, y = rnd() * S, r = 1 + rnd() * 5;
      const d = Math.floor((rnd() - 0.5) * 28);
      ctx.fillStyle = `rgb(${164 + d},${108 + d},${78 + d})`;
      ctx.fillRect(x, y, r, r);
      const bv = Math.floor(136 + d * 2);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(x, y, r, r);
    }
  });

  // Grey stone courtyard tiles
  const stonePBR = makePBRTex(256, 4, 4, (ctx, btx, rtx, S) => {
    const rnd = mulberry32(197404);
    ctx.fillStyle = '#5a5650';
    ctx.fillRect(0, 0, S, S);
    btx.fillStyle = '#282828';
    btx.fillRect(0, 0, S, S);
    rtx.fillStyle = '#dedede';
    rtx.fillRect(0, 0, S, S);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = Math.floor(118 + rnd() * 28);
        ctx.fillStyle = `rgb(${v + 4},${v},${v - 6})`;
        ctx.fillRect(c * 64 + 3, r * 64 + 3, 58, 58);
        btx.fillStyle = `rgb(${v + 40},${v + 40},${v + 40})`;
        btx.fillRect(c * 64 + 4, r * 64 + 4, 56, 56);
      }
    }
  });

  // Shared PBR Materials
  const matLoess = new THREE.MeshStandardMaterial({ ...loessPBR, bumpScale: 0.08, roughness: 0.94, metalness: 0.0 });
  const matRoad = new THREE.MeshStandardMaterial({ ...roadPBR, bumpScale: 0.06, roughness: 0.92, metalness: 0.0 });
  const matStone = new THREE.MeshStandardMaterial({ ...stonePBR, bumpScale: 0.07, roughness: 0.88, metalness: 0.04 });
  const matQinBrick = new THREE.MeshStandardMaterial({ ...qinBrickPBR, bumpScale: 0.08, roughness: 0.86, metalness: 0.05 });
  const matRammed = new THREE.MeshStandardMaterial({ ...rammedEarthPBR, bumpScale: 0.12, roughness: 0.95, metalness: 0.0 });
  const matWood = new THREE.MeshStandardMaterial({ ...woodPBR, bumpScale: 0.07, roughness: 0.82, metalness: 0.04 });
  const matDarkWood = new THREE.MeshStandardMaterial({ color: 0x3b281a, bumpMap: woodPBR.bumpMap, bumpScale: 0.06, roughness: 0.86, metalness: 0.04 });
  const matTerracotta = new THREE.MeshStandardMaterial({ ...clayPBR, color: 0xd49168, bumpScale: 0.11, roughness: 0.78, metalness: 0.05 });
  const matTerracottaArmor = new THREE.MeshStandardMaterial({ ...clayPBR, color: 0xb97652, bumpScale: 0.13, roughness: 0.72, metalness: 0.08 });
  const matTerracottaDark = new THREE.MeshStandardMaterial({ ...clayPBR, color: 0x8f593d, bumpScale: 0.10, roughness: 0.80, metalness: 0.05 });
  const matBronze = new THREE.MeshStandardMaterial({ color: 0xd9a74a, roughness: 0.22, metalness: 0.90, emissive: 0x261804, emissiveIntensity: 0.18 });
  const matBronzePatina = new THREE.MeshStandardMaterial({ color: 0x4b7760, roughness: 0.55, metalness: 0.45 });
  const matRoofTile = new THREE.MeshStandardMaterial({ color: 0x4b4e57, roughness: 0.76, metalness: 0.12 });
  const matFarmWall = new THREE.MeshStandardMaterial({ color: 0xc9b48e, bumpMap: rammedEarthPBR.bumpMap, bumpScale: 0.05, roughness: 0.92 });
  const matCanvas = new THREE.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.92, side: THREE.DoubleSide });
  const matRope = new THREE.MeshStandardMaterial({ color: 0xb5915b, roughness: 0.95 });
  const matSoilDark = new THREE.MeshStandardMaterial({ color: 0x6f4d30, bumpMap: loessPBR.bumpMap, bumpScale: 0.1, roughness: 0.96 });
  const matDryStalk = new THREE.MeshStandardMaterial({ color: 0xb99a56, roughness: 0.92 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.45, metalness: 0.75 });

  // Helper to add a grounded inked box/mesh with cast/receive shadows
  function addBox(parent, w, h, d, mat, pos, rot = [0, 0, 0], inkEdges = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.castShadow = true;
    m.receiveShadow = true;
    if (inkEdges) kit.inked(m, 24, 0x1c1714);
    parent.add(m);
    return m;
  }

  function addAOShadow(parent, x, y, z, rx, rz, opacity = 0.28) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const cx = cv.getContext('2d');
    const g = cx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, `rgba(22,14,10,${opacity})`);
    g.addColorStop(0.65, `rgba(22,14,10,${opacity * 0.45})`);
    g.addColorStop(1, 'rgba(22,14,10,0)');
    cx.fillStyle = g;
    cx.fillRect(0, 0, 64, 64);
    const tx = new THREE.CanvasTexture(cv);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(rx * 2, rz * 2),
      new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.008, z);
    parent.add(m);
    return m;
  }

  // Crisp readable 3D wooden/stone sign builder
  function makeSignBoard(parent, text, pos, wh, style = 'wood', rotY = 0) {
    const [sw, sh] = wh;
    const grp = new THREE.Group();
    grp.position.set(...pos);
    grp.rotation.y = rotY;
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = Math.round(512 * (sh / sw));
    const cx = cv.getContext('2d');
    if (style === 'stone') {
      cx.fillStyle = '#3b3938';
      cx.fillRect(0, 0, cv.width, cv.height);
      cx.strokeStyle = '#d4aa54';
      cx.lineWidth = 10;
      cx.strokeRect(8, 8, cv.width - 16, cv.height - 16);
      cx.fillStyle = '#f6dc95';
      cx.font = 'bold 40px Georgia, serif';
    } else {
      cx.fillStyle = '#efe2c6';
      cx.fillRect(0, 0, cv.width, cv.height);
      cx.strokeStyle = '#3c2918';
      cx.lineWidth = 12;
      cx.strokeRect(8, 8, cv.width - 16, cv.height - 16);
      cx.fillStyle = '#24170c';
      cx.font = 'bold 54px system-ui, sans-serif';
    }
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillText(text, cv.width / 2, cv.height / 2);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(sw, sh, 0.12),
      [
        style === 'stone' ? matStone : matDarkWood,
        style === 'stone' ? matStone : matDarkWood,
        style === 'stone' ? matStone : matDarkWood,
        style === 'stone' ? matStone : matDarkWood,
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 }),
        style === 'stone' ? matStone : matDarkWood,
      ]
    );
    board.castShadow = true;
    board.receiveShadow = true;
    kit.inked(board, 25, 0x1b1410);
    grp.add(board);

    // Support posts down to ground
    const postH = pos[1];
    if (style === 'stone') {
      addBox(grp, sw * 1.08, 0.35, 0.36, matStone, [0, -sh * 0.5 - 0.17, 0], [0, 0, 0], true);
      addBox(grp, sw * 0.96, postH - sh * 0.5, 0.24, matStone, [0, -(postH + sh * 0.5) * 0.5, 0], [0, 0, 0], true);
    } else {
      for (const sx of [-sw * 0.36, sw * 0.36]) {
        addBox(grp, 0.11, postH, 0.11, matDarkWood, [sx, -postH * 0.5, -0.02], [0, 0, 0], true);
      }
    }
    parent.add(grp);
    return grp;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. LIGHTING & SKY DOME (Warm Golden-Hour Shaanxi Sun + Pit 1 Rim & Shafts)
  // ═══════════════════════════════════════════════════════════════════════════
  // Gradient sky dome
  const skyCv = document.createElement('canvas');
  skyCv.width = 64; skyCv.height = 256;
  const scx = skyCv.getContext('2d');
  const skyGrad = scx.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0.0, '#6289b8');
  skyGrad.addColorStop(0.35, '#a8b9c8');
  skyGrad.addColorStop(0.62, '#e2c496');
  skyGrad.addColorStop(0.82, '#d8aa72');
  skyGrad.addColorStop(1.0, '#b58450');
  scx.fillStyle = skyGrad;
  scx.fillRect(0, 0, 64, 256);
  const skyTex = new THREE.CanvasTexture(skyCv);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(95, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skyDome);

  // Distant Qinling mountain silhouettes along horizon
  const mtnGroup = new THREE.Group();
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x9d866c, roughness: 0.98 });
  const mtnCoords = [
    [-38, -42, 22, 11], [-12, -46, 28, 13], [18, -48, 30, 14], [46, -40, 26, 12],
    [54, -12, 22, 10], [-44, -10, 20, 9],
  ];
  for (const [mx, mz, mr, mh] of mtnCoords) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 7), mtnMat);
    cone.position.set(mx, mh * 0.42 - 1.5, mz);
    cone.scale.set(1.3, 1.0, 0.7);
    mtnGroup.add(cone);
  }
  const farMtnMat = new THREE.MeshStandardMaterial({ color: 0x8b8e9a, roughness: 1.0 });
  for (const [mx, mz, mr, mh] of [[-52, -62, 34, 18], [-10, -68, 42, 22], [28, -66, 38, 20], [64, -56, 34, 17]]) {
    const fc = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 8), farMtnMat);
    fc.position.set(mx, mh * 0.42 - 1.5, mz);
    fc.scale.set(1.4, 1.0, 0.75);
    mtnGroup.add(fc);
  }
  scene.add(mtnGroup);

  // Drifting warm Shaanxi sky clouds (living-world secondary motion in wide shots)
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xf6e6cc, transparent: true, opacity: 0.62, fog: false });
  const cloudSpecs = [
    [-26, 20, -34, 4.2], [-4, 23, -38, 5.1], [18, 21, -36, 4.6], [36, 22, -32, 4.0], [-14, 19, -28, 3.6], [26, 24, -40, 5.4]
  ];
  for (let i = 0; i < cloudSpecs.length; i++) {
    const [cx, cy, cz, sc] = cloudSpecs[i];
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    for (const [ox, oy, oz, r] of [[0, 0, 0, 1.0], [-0.9, -0.15, 0.1, 0.72], [0.95, -0.1, -0.1, 0.78]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * sc, 1), cloudMat);
      puff.scale.set(1.5, 0.42, 0.7);
      puff.position.set(ox * sc, oy * sc, oz * sc);
      puff.userData.__isInkHull = true;
      cg.add(puff);
    }
    scene.add(cg);
    clouds.push({ grp: cg, bx: cx, sp: 0.28 + (i % 3) * 0.08 });
  }

  const lights = kit.cinematicLights(scene, {
    sky: 0xffe4b8,
    ground: 0x5c432c,
    hemiInt: 0.68,
    keyColor: 0xfff0cc,
    keyInt: 2.35,
    keyPos: [16, 24, 14],
    shadowBound: 28,
    shadowMapSize: 2048,
    rimColor: 0x9ac2ff,
    rimInt: 0.80,
    rimPos: [-16, 12, -18],
  });

  // Focused pit fill & bronze highlight point lights
  const pitLight = new THREE.PointLight(0xffe0a8, 6.2, 12, 1.4);
  pitLight.position.set(0.75, 1.35, 1.45);
  scene.add(pitLight);

  const pit1KeyLight = new THREE.PointLight(0xffe2ae, 8.2, 28, 1.25);
  pit1KeyLight.position.set(17.5, 6.2, -4.0);
  scene.add(pit1KeyLight);

  const pit1RimLight = new THREE.PointLight(0x94c2ff, 4.6, 26, 1.35);
  const steleGlow = new THREE.PointLight(0xffe096, 5.2, 16, 1.3);
  steleGlow.position.set(21.0, 4.2, -18.2);
  scene.add(steleGlow);
  pit1RimLight.position.set(22.0, 5.5, -15.0);
  scene.add(pit1RimLight);

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. CONNECTED 3D WORLD GEOMETRY (Zone A -> Ramp -> Zone B)
  // ═══════════════════════════════════════════════════════════════════════════
  const world = new THREE.Group();
  scene.add(world);

  // --- A. Continuous Ground with TRUE Recessed Well Pit (x:[-2.2,2.2], z:[-2.2,2.2]) & Recessed Pit 1 Vault (x:[9,32], z:[-22,6]) ---
  // West slab: x [-28, -2.2], z [-28, 24]
  addBox(world, 25.8, 3.0, 52, matLoess, [-15.1, -1.5, -2.0]);
  // North-mid slab: x [-2.2, 9.0], z [-28, -2.2]
  addBox(world, 11.2, 3.0, 25.8, matLoess, [3.4, -1.5, -15.1]);
  // South-mid slab: x [-2.2, 9.0], z [3.2, 24] (leaves wide stepped excavation bay for clean pit camera sightlines)
  addBox(world, 11.2, 3.0, 20.8, matLoess, [3.4, -1.5, 13.6]);
  // East-north rim beyond Pit 1: x [9.0, 38.0], z [-30, -22]
  addBox(world, 29.0, 3.0, 8.0, matLoess, [23.5, -1.5, -26.0]);
  // East-south rim beyond Pit 1: x [9.0, 38.0], z [6.0, 24.0]
  addBox(world, 29.0, 3.0, 18.0, matLoess, [23.5, -1.5, 15.0]);
  // Far east rim: x [32.0, 42.0], z [-22.0, 6.0]
  addBox(world, 10.0, 3.0, 28.0, matLoess, [37.0, -1.5, -8.0]);

  // Well Pit floor (y = -2.2) & stratified walls (south wall pushed to z=3.22 with stepped rim)
  addBox(world, 4.6, 0.4, 5.6, matSoilDark, [0, -2.4, 0.5]);
  addBox(world, 4.5, 2.3, 0.25, matRammed, [0, -1.1, -2.28]);
  addBox(world, 4.5, 2.3, 0.25, matRammed, [0, -1.1, 3.22]);
  addBox(world, 0.25, 2.3, 5.5, matRammed, [-2.28, -1.1, 0.5]);

  // Timber shoring planks & wooden ladder inside Well Pit
  for (let i = 0; i < 4; i++) {
    const py = -1.85 + i * 0.52;
    addBox(world, 4.2, 0.14, 0.08, matWood, [0, py, -2.14], [0, 0, 0], true);
    addBox(world, 0.08, 0.14, 4.2, matWood, [-2.14, py, 0], [0, 0, 0], true);
  }
  for (const [cx, cz] of [[-2.08, -2.08], [2.08, -2.08], [-2.08, 2.08]]) {
    addBox(world, 0.14, 2.35, 0.14, matDarkWood, [cx, -1.05, cz], [0, 0, 0], true);
  }
  // Wooden ladder leaning on west pit wall
  const ladderGrp = new THREE.Group();
  ladderGrp.position.set(-1.92, -2.2, -0.7);
  ladderGrp.rotation.z = -0.14;
  addBox(ladderGrp, 0.07, 2.65, 0.07, matWood, [0, 1.32, -0.24], [0, 0, 0], true);
  addBox(ladderGrp, 0.07, 2.65, 0.07, matWood, [0, 1.32, 0.24], [0, 0, 0], true);
  for (let r = 0; r < 7; r++) {
    addBox(ladderGrp, 0.05, 0.05, 0.48, matDarkWood, [0, 0.28 + r * 0.34, 0]);
  }
  world.add(ladderGrp);

  // --- B. Corridor Ramp (x: [2.2, 9.0], z: [-2.2, 3.2]) smoothly sloping y: -2.2 -> -2.4 ---
  addBox(world, 7.2, 0.4, 5.6, matSoilDark, [5.6, -2.5, 0.5]);
  addBox(world, 7.0, 2.5, 0.28, matRammed, [5.6, -1.2, -2.28]);
  addBox(world, 7.0, 2.5, 0.28, matRammed, [5.6, -1.2, 3.22]);
  // Timber excavation walkway planks along corridor floor
  for (let px = 2.6; px <= 8.6; px += 0.55) {
    addBox(world, 0.42, 0.06, 2.1, matWood, [px, -2.28, 0], [0, 0, 0], true);
  }
  // Upper rim walkway planks connecting Zone A rim (y=0) to Pit 1 catwalk (y=0) along z = 2.6..4.0
  for (let px = 2.5; px <= 12.0; px += 1.6) {
    addBox(world, 1.48, 0.08, 1.3, matWood, [px, 0.04, 3.1], [0, 0, 0], true);
  }
  // Rope barrier stakes along excavation rim
  for (let sx = 2.6; sx <= 9.2; sx += 1.65) {
    addBox(world, 0.09, 0.95, 0.09, matDarkWood, [sx, 0.47, 2.35], [0, 0, 0], true);
    addBox(world, 0.09, 0.95, 0.09, matDarkWood, [sx, 0.47, -2.35], [0, 0, 0], true);
  }
  addBox(world, 6.8, 0.035, 0.035, matRope, [5.9, 0.82, 2.35]);
  addBox(world, 6.8, 0.035, 0.035, matRope, [5.9, 0.82, -2.35]);

  // --- C. Zone A Surfaces (Non-overlapping! Zero foliage on road/courtyard) ---
  // Packed dirt road (x: [-15, 7], z: [-2.6, 1.4]) — strictly north/west of pit
  addBox(world, 12.6, 0.04, 3.6, matRoad, [-8.6, 0.01, -0.6]);
  // Farmhouse stone courtyard (x: [-15.5, -6.5], z: [-9.5, -2.8])
  addBox(world, 9.0, 0.05, 6.7, matStone, [-11.0, 0.02, -6.15]);

  // --- D. Shaanxi Courtyard Farmhouse (Zone A, x: [-14.5, -7.5], z: [-9.0, -4.4]) ---
  const farmGrp = new THREE.Group();
  addBox(farmGrp, 7.0, 2.8, 4.2, matFarmWall, [-11.0, 1.4, -6.8], [0, 0, 0], true);
  // Curved Chinese grey-tile pitched roof (2 sloped eaves + ridge beam)
  addBox(farmGrp, 7.7, 0.18, 2.75, matRoofTile, [-11.0, 3.25, -5.65], [0.36, 0, 0], true);
  addBox(farmGrp, 7.7, 0.18, 2.75, matRoofTile, [-11.0, 3.25, -7.95], [-0.36, 0, 0], true);
  addBox(farmGrp, 7.8, 0.24, 0.28, matRoofTile, [-11.0, 3.75, -6.8], [0, 0, 0], true);
  // Roof tile ribs
  for (let rx = -14.5; rx <= -7.5; rx += 0.5) {
    addBox(farmGrp, 0.07, 0.12, 2.65, matRoofTile, [rx, 3.33, -5.65], [0.36, 0, 0]);
  }
  // Wooden door & warm glowing lattice windows
  addBox(farmGrp, 1.15, 2.0, 0.12, matDarkWood, [-11.0, 1.0, -4.68], [0, 0, 0], true);
  const winGlowMat = new THREE.MeshStandardMaterial({ color: 0xffd280, emissive: 0xffa838, emissiveIntensity: 0.65, roughness: 0.5 });
  for (const wx of [-13.1, -8.9]) {
    addBox(farmGrp, 1.25, 1.05, 0.12, matDarkWood, [wx, 1.55, -4.68], [0, 0, 0], true);
    addBox(farmGrp, 1.05, 0.85, 0.14, winGlowMat, [wx, 1.55, -4.67]);
    addBox(farmGrp, 1.08, 0.05, 0.16, matDarkWood, [wx, 1.55, -4.66]);
    addBox(farmGrp, 0.05, 0.88, 0.16, matDarkWood, [wx, 1.55, -4.66]);
  }
  // Courtyard low stone wall + timber gate
  addBox(farmGrp, 0.35, 1.25, 3.6, matStone, [-6.6, 0.62, -6.8], [0, 0, 0], true);
  addBox(farmGrp, 3.4, 1.25, 0.35, matStone, [-13.8, 0.62, -2.9], [0, 0, 0], true);
  addBox(farmGrp, 2.2, 1.25, 0.35, matStone, [-7.7, 0.62, -2.9], [0, 0, 0], true);
  // Stone grinding mill beside courtyard
  const millBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.52, 16), matStone);
  millBase.position.set(-7.6, 0.26, -3.9);
  millBase.castShadow = millBase.receiveShadow = true;
  kit.inked(millBase, 25);
  farmGrp.add(millBase);
  const millTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 16), matStone);
  millTop.position.set(-7.6, 0.63, -3.9);
  farmGrp.add(millTop);
  // Drying corn/persimmon wooden rack
  addBox(farmGrp, 0.09, 1.75, 0.09, matDarkWood, [-9.2, 0.88, -3.7], [0, 0, 0], true);
  addBox(farmGrp, 0.09, 1.75, 0.09, matDarkWood, [-10.6, 0.88, -3.7], [0, 0, 0], true);
  addBox(farmGrp, 1.65, 0.08, 0.08, matWood, [-9.9, 1.62, -3.7]);
  const cornMat = new THREE.MeshStandardMaterial({ color: 0xe2a82e, roughness: 0.72 });
  for (let cx = -10.4; cx <= -9.4; cx += 0.25) {
    const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 4, 8), cornMat);
    cob.position.set(cx, 1.42, -3.7);
    farmGrp.add(cob);
  }
  // Architectural realism: stone foundation plinth, timber corner pilasters, eave brackets & recessed window sills
  addBox(farmGrp, 7.22, 0.36, 4.42, matStone, [-11.0, 0.18, -6.8], [0, 0, 0], true);
  for (const fx of [-14.45, -7.55]) {
    addBox(farmGrp, 0.18, 2.82, 0.18, matDarkWood, [fx, 1.41, -4.68], [0, 0, 0], true);
  }
  for (let rx = -14.2; rx <= -7.8; rx += 0.8) {
    addBox(farmGrp, 0.10, 0.14, 0.45, matDarkWood, [rx, 2.72, -4.55]);
  }
  for (const wx of [-13.1, -8.9]) {
    addBox(farmGrp, 1.42, 0.11, 0.24, matStone, [wx, 0.99, -4.62], [0, 0, 0], true);
    addBox(farmGrp, 1.42, 0.11, 0.20, matDarkWood, [wx, 2.12, -4.64], [0, 0, 0], true);
  }
  // Curved roof corner upturned finials (classic northern China eave silhouette)
  for (const fx of [-14.8, -7.2]) {
    addBox(farmGrp, 0.36, 0.16, 0.36, matRoofTile, [fx, 3.86, -6.8], [0, 0, fx < -10 ? -0.25 : 0.25], true);
  }
  addAOShadow(farmGrp, -11.0, 0.02, -6.8, 4.2, 2.8, 0.32);
  world.add(farmGrp);

  // Readable Village Sign: XI'AN · 1974 (clear sightline at [-6.2, 2.35, -3.0])
  makeSignBoard(world, "XI'AN · 1974", [-6.2, 2.35, -3.0], [2.2, 0.72], 'wood', 0.22);

  // --- E. Zone A Well Rim Props (Tripod Pulley, Spoil Mounds, Wheelbarrow, Jars, Baskets) ---
  // Wooden Tripod Pulley Hoist straddling north-east rim of well pit
  const tripodGrp = new THREE.Group();
  const tripodApex = new THREE.Vector3(0.15, 2.75, -0.35);
  const tripodFeet = [
    new THREE.Vector3(-2.45, 0.0, -2.45),
    new THREE.Vector3(2.35, 0.0, -2.45),
    new THREE.Vector3(-0.35, 0.0, 2.55),
  ];
  for (const ft of tripodFeet) {
    const d = tripodApex.clone().sub(ft);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, d.length(), 10), matDarkWood);
    pole.position.copy(ft).lerp(tripodApex, 0.5);
    pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    pole.castShadow = true;
    kit.inked(pole, 25);
    tripodGrp.add(pole);
  }
  const pulleyWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.08, 16), matWood);
  pulleyWheel.rotation.z = Math.PI / 2;
  pulleyWheel.position.set(0.15, 2.52, -0.35);
  tripodGrp.add(pulleyWheel);
  // Animated rope + dirt bucket
  const hoistRope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.6, 8), matRope);
  hoistRope.position.set(0.15, 1.22, -0.35);
  tripodGrp.add(hoistRope);
  const hoistBucket = new THREE.Group();
  const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.36, 12), matWood);
  bBody.castShadow = true;
  kit.inked(bBody, 25);
  hoistBucket.add(bBody);
  const bDirt = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), matSoilDark);
  bDirt.scale.set(1, 0.42, 1);
  bDirt.position.y = 0.16;
  hoistBucket.add(bDirt);
  hoistBucket.position.set(0.15, 0.18, -0.35);
  tripodGrp.add(hoistBucket);
  world.add(tripodGrp);

  // Dirt spoil mounds around well rim
  const spoilSpecs = [
    [-3.1, 0.38, -0.8, 1.15, 0.55, 0.95],
    [-2.8, 0.32, 1.5, 0.95, 0.45, 0.85],
    [1.6, 0.34, 3.1, 1.1, 0.48, 0.85],
    [-1.2, 0.30, -3.2, 1.05, 0.45, 0.8],
  ];
  for (const [sx, sy, sz, rx, ry, rz] of spoilSpecs) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), matSoilDark);
    mound.scale.set(rx, ry, rz);
    mound.position.set(sx, sy * 0.4, sz);
    mound.castShadow = mound.receiveShadow = true;
    world.add(mound);
    addAOShadow(world, sx, 0.0, sz, rx * 1.1, rz * 1.1, 0.25);
  }

  // Wooden Spoked Wheelbarrow (animated in B05 by Yang Quanyi)
  function makeWheelbarrow() {
    const g = new THREE.Group();
    addBox(g, 0.88, 0.34, 0.56, matWood, [0, 0.46, 0], [0, 0, 0.08], true);
    const dirt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), matSoilDark);
    dirt.scale.set(1.2, 0.55, 0.82);
    dirt.position.set(0, 0.62, 0);
    g.add(dirt);
    for (const sz of [-0.24, 0.24]) {
      addBox(g, 1.45, 0.06, 0.06, matDarkWood, [0.15, 0.36, sz]);
      addBox(g, 0.06, 0.36, 0.06, matDarkWood, [0.32, 0.18, sz]);
    }
    const wheel = new THREE.Group();
    wheel.position.set(-0.56, 0.26, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 20), matDarkWood);
    wheel.add(rim);
    for (let k = 0; k < 6; k++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.46, 6), matWood);
      sp.rotation.z = (k * Math.PI) / 6;
      wheel.add(sp);
    }
    g.add(wheel);
    g.userData.wheel = wheel;
    return g;
  }
  const wheelbarrow = makeWheelbarrow();
  wheelbarrow.position.set(-3.4, 0.0, 2.3);
  wheelbarrow.rotation.y = 0.4;
  world.add(wheelbarrow);

  // Terracotta water jars & broken pottery shards near well rim
  function makeClayJar(parent, pos, scale = 1) {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.16, 0.02),
      new THREE.Vector2(0.28, 0.24),
      new THREE.Vector2(0.26, 0.46),
      new THREE.Vector2(0.14, 0.58),
      new THREE.Vector2(0.17, 0.65),
      new THREE.Vector2(0.13, 0.65),
    ];
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), matTerracotta);
    m.scale.setScalar(scale);
    m.position.set(...pos);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    addAOShadow(parent, pos[0], pos[1], pos[2], 0.32 * scale, 0.32 * scale, 0.25);
    return m;
  }
  makeClayJar(world, [-2.7, 0.0, -2.5], 0.95);
  makeClayJar(world, [-3.3, 0.0, -2.2], 0.78);
  makeClayJar(world, [2.7, 0.0, -2.6], 0.88);
  // Bamboo carrying pole with two wooden buckets
  const poleGrp = new THREE.Group();
  poleGrp.position.set(-4.6, 0.36, -1.8);
  poleGrp.rotation.y = 0.6;
  addBox(poleGrp, 1.7, 0.05, 0.05, matDryStalk, [0, 0.16, 0]);
  for (const bx of [-0.72, 0.72]) {
    const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10), matWood);
    bk.position.set(bx, -0.18, 0);
    bk.castShadow = true;
    poleGrp.add(bk);
  }
  world.add(poleGrp);

  // Cracked dry wooden water trough & wooden rake near drought crop edge
  const trough = new THREE.Group();
  trough.position.set(-4.8, 0.0, 4.2);
  trough.rotation.y = 0.25;
  addBox(trough, 1.45, 0.42, 0.56, matDarkWood, [0, 0.21, 0], [0, 0, 0], true);
  addBox(trough, 1.32, 0.32, 0.42, matSoilDark, [0, 0.28, 0]);
  addAOShadow(world, -4.8, 0.0, 4.2, 0.95, 0.48, 0.30);
  world.add(trough);
  // Broken terracotta pottery shards cluster near well rim
  for (let i = 0; i < 6; i++) {
    const sh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 0.14, 7, 1, true, i * 0.9, 1.4),
      matTerracotta
    );
    sh.position.set(-2.35 + (i % 3) * 0.28, 0.06, -1.85 - Math.floor(i / 3) * 0.28);
    sh.rotation.set(0.8 + i * 0.3, i * 1.1, 0.4);
    world.add(sh);
  }
  // Wooden rake leaning on spoil mound
  const rake = new THREE.Group();
  rake.position.set(-3.4, 0.0, 0.8);
  rake.rotation.set(0.15, 0.5, -0.35);
  addBox(rake, 0.04, 1.45, 0.04, matWood, [0, 0.72, 0]);
  addBox(rake, 0.48, 0.05, 0.05, matDarkWood, [0, 0.08, 0]);
  for (let t = -0.20; t <= 0.20; t += 0.08) addBox(rake, 0.02, 0.10, 0.02, matIron, [t, 0.03, 0.04]);
  world.add(rake);

  // Woven bamboo baskets
  for (const [bx, bz] of [[-2.6, 2.7], [2.8, 2.4]]) {
    const bsk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.34, 12), matDryStalk);
    bsk.position.set(bx, 0.17, bz);
    bsk.castShadow = true;
    world.add(bsk);
  }

  // --- F. Bounded Parched Crop Beds (foliage_allowed: true ONLY inside bounded soil beds!) ---
  const dryStalks = [];
  function buildCropBed(x0, x1, z0, z1, seed) {
    const rnd = mulberry32(seed);
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
    // Low earth bund border
    addBox(world, w + 0.3, 0.14, 0.22, matSoilDark, [cx, 0.07, z0]);
    addBox(world, w + 0.3, 0.14, 0.22, matSoilDark, [cx, 0.07, z1]);
    addBox(world, 0.22, 0.14, d + 0.3, matSoilDark, [x0, 0.07, cz]);
    addBox(world, 0.22, 0.14, d + 0.3, matSoilDark, [x1, 0.07, cz]);
    // Dark parched soil bed
    addBox(world, w, 0.04, d, matSoilDark, [cx, 0.02, cz]);
    // Withered drought cornstalks strictly inside [x0+0.4, x1-0.4] x [z0+0.4, z1-0.4]
    for (let sx = x0 + 0.55; sx <= x1 - 0.55; sx += 0.95) {
      for (let sz = z0 + 0.55; sz <= z1 - 0.55; sz += 1.05) {
        const g = new THREE.Group();
        const h = 0.72 + rnd() * 0.48;
        g.position.set(sx + (rnd() - 0.5) * 0.2, 0.04, sz + (rnd() - 0.5) * 0.2);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, h, 6), matDryStalk);
        stem.position.y = h * 0.5;
        stem.rotation.z = (rnd() - 0.5) * 0.28;
        stem.castShadow = true;
        g.add(stem);
        // Drooping withered leaves
        for (let lv = 0; lv < 3; lv++) {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.07), matDryStalk);
          leaf.position.set((lv % 2 === 0 ? 1 : -1) * 0.12, h * (0.45 + lv * 0.2), 0);
          leaf.rotation.z = (lv % 2 === 0 ? -0.65 : 0.65);
          leaf.rotation.y = lv * 1.1;
          g.add(leaf);
        }
        world.add(g);
        dryStalks.push({ grp: g, phase: rnd() * Math.PI * 2, baseZ: g.rotation.z });
      }
    }
  }
  buildCropBed(2.6, 8.2, 3.6, 10.2, 197410);
  buildCropBed(-14.0, -5.2, 3.4, 9.8, 197411);

  // Distant persimmon trees strictly in earth planters outside road/courtyard
  const treeCanopies = [];
  function makeDryTree(x, z, scale = 1.0, seed = 1) {
    const rnd = mulberry32(seed);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    // Earth planter ring
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.16, 12), matSoilDark);
    planter.position.y = 0.08;
    g.add(planter);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 2.2 * scale, 8), matDarkWood);
    trunk.position.y = 1.1 * scale;
    trunk.castShadow = true;
    g.add(trunk);
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x7c7442, roughness: 0.9 });
    const crown = new THREE.Group();
    crown.position.y = 2.35 * scale;
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry((0.68 + rnd() * 0.24) * scale, 1), foliageMat);
      puff.position.set((rnd() - 0.5) * 0.9 * scale, (rnd() - 0.3) * 0.5 * scale, (rnd() - 0.5) * 0.9 * scale);
      puff.castShadow = true;
      crown.add(puff);
    }
    g.add(crown);
    world.add(g);
    treeCanopies.push({ grp: crown, phase: seed * 1.3 });
  }
  makeDryTree(-16.5, -4.5, 1.15, 71);
  makeDryTree(-16.0, 5.5, 1.05, 72);
  makeDryTree(5.5, -6.5, 1.1, 73);
  makeDryTree(-3.5, -9.5, 1.2, 74);

  // ═══════════════════════════════════════════════════════════════════════════
  // 4. HERO PROPS INSIDE WELL PIT (Headless Terracotta Warrior Torso + Bronze Arrowheads)
  // ═══════════════════════════════════════════════════════════════════════════
  const pitHeroGrp = new THREE.Group();
  pitHeroGrp.position.set(0.35, -2.2, -0.15);
  world.add(pitHeroGrp);

  // Sculpted life-size (1.85m full height -> 1.55m headless torso+legs) Terracotta Warrior
  const headlessStatue = new THREE.Group();
  // Legs & pleated tunic skirt
  for (const sx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.65, 10), matTerracottaDark);
    leg.position.set(sx, 0.32, 0);
    leg.castShadow = leg.receiveShadow = true;
    headlessStatue.add(leg);
  }
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 0.48, 14), matTerracotta);
  skirt.position.y = 0.68;
  skirt.castShadow = skirt.receiveShadow = true;
  kit.inked(skirt, 28, 0x3a2216);
  headlessStatue.add(skirt);
  // Armored torso core
  const torsoCore = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.23, 0.64, 14), matTerracottaArmor);
  torsoCore.position.y = 1.16;
  torsoCore.castShadow = torsoCore.receiveShadow = true;
  kit.inked(torsoCore, 28, 0x3a2216);
  headlessStatue.add(torsoCore);
  // Sculpted lamellar armor plates (chest & waist bands)
  for (let row = 0; row < 4; row++) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.34), matTerracottaArmor);
    plate.position.set(0, 0.94 + row * 0.135, 0.02);
    plate.castShadow = true;
    kit.inked(plate, 32, 0x3b2316);
    headlessStatue.add(plate);
  }
  // Broad sculpted shoulders + pauldrons (revealed in B02!)
  for (const sx of [-0.31, 0.31]) {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), matTerracottaArmor);
    sh.scale.set(1.15, 0.85, 0.92);
    sh.position.set(sx, 1.44, 0);
    sh.castShadow = true;
    headlessStatue.add(sh);
    // Upper clay arms resting at sides
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.52, 10), matTerracotta);
    arm.position.set(sx * 1.06, 1.15, 0.04);
    arm.rotation.z = sx > 0 ? -0.08 : 0.08;
    arm.castShadow = true;
    headlessStatue.add(arm);
  }
  // Hollow circular clay neck rim (looks like a jar mouth when buried up to y = 1.52!)
  const neckRim = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.032, 10, 20), matTerracotta);
  neckRim.rotation.x = Math.PI / 2;
  neckRim.position.y = 1.56;
  neckRim.castShadow = true;
  headlessStatue.add(neckRim);
  const neckHole = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0x26160e, roughness: 0.98 }));
  neckHole.position.y = 1.50;
  headlessStatue.add(neckHole);
  // Sculpted armor rivets, shoulder straps & Qin officer waist knot
  for (let row = 0; row < 4; row++) {
    for (const rx of [-0.17, -0.06, 0.06, 0.17]) {
      const riv = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), matTerracotta);
      riv.position.set(rx, 0.94 + row * 0.135, 0.195);
      headlessStatue.add(riv);
    }
  }
  for (const sx of [-0.14, 0.14]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.16, 0.28), matTerracottaDark);
    strap.position.set(sx, 1.48, 0.01);
    headlessStatue.add(strap);
  }
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.06), matBronze);
  buckle.position.set(0, 0.88, 0.25);
  headlessStatue.add(buckle);
  // Belt sash
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.032, 8, 18), matTerracottaDark);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.88;
  headlessStatue.add(belt);
  pitHeroGrp.add(headlessStatue);

  // Dynamic dirt mound burying the statue — smoothly lowers as Yang uncovers shoulders (B02) and full torso (B08)
  const burialDirt = new THREE.Group();
  const dirtMain = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 1.18, 1.48, 16), matSoilDark);
  dirtMain.position.y = 0.74;
  dirtMain.receiveShadow = true;
  burialDirt.add(dirtMain);
  const dirtCap = new THREE.Mesh(new THREE.SphereGeometry(0.84, 14, 10), matSoilDark);
  dirtCap.scale.set(1.0, 0.24, 1.0);
  dirtCap.position.y = 1.45;
  burialDirt.add(dirtCap);
  pitHeroGrp.add(burialDirt);

  // Gleaming Bronze Arrowheads & Spear Tip Cluster at statue base (revealed in B10!)
  const bronzeCluster = new THREE.Group();
  bronzeCluster.position.set(0.35, -2.16, 0.55);
  function makeBronzeArrowhead(scale = 1) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.055 * scale, 0.24 * scale, 3), matBronze);
    head.rotation.x = Math.PI / 2;
    head.castShadow = true;
    g.add(head);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * scale, 0.026 * scale, 0.055 * scale, 8), matBronze);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = -0.11 * scale;
    g.add(collar);
    const tang = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * scale, 0.010 * scale, 0.16 * scale, 6), matBronzePatina);
    tang.rotation.x = Math.PI / 2;
    tang.position.z = -0.19 * scale;
    g.add(tang);
    return g;
  }
  const arrowSpecs = [
    [-0.22, 0.04, 0.05, 0.2, 0.6, 1.15],
    [0.05, 0.05, -0.08, -0.15, 1.4, 1.25],
    [0.24, 0.04, 0.12, 0.1, -0.8, 1.10],
    [-0.08, 0.04, 0.22, 0.05, 2.3, 1.05],
    [0.16, 0.05, -0.22, -0.1, -1.9, 1.20],
  ];
  for (const [ax, ay, az, rx, ry, sc] of arrowSpecs) {
    const ah = makeBronzeArrowhead(sc);
    ah.position.set(ax, ay, az);
    ah.rotation.set(rx, ry, 0);
    bronzeCluster.add(ah);
  }
  // Larger gleaming bronze spearhead beside arrowheads
  const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42, 4), matBronze);
  spearTip.rotation.set(Math.PI / 2 - 0.1, 0.55, 0);
  spearTip.position.set(-0.34, 0.06, -0.14);
  bronzeCluster.add(spearTip);
  world.add(bronzeCluster);

  // Hero arrowhead picked up by Yang in B10
  const heldArrowhead = makeBronzeArrowhead(1.45);
  heldArrowhead.position.set(0.32, -2.14, 0.62);
  world.add(heldArrowhead);

  // ═══════════════════════════════════════════════════════════════════════════
  // 5. ZONE B: TERRACOTTA ARMY PIT 1 VAULT, WARRIORS, HORSES, CHARIOT & MAUSOLEUM
  // ═══════════════════════════════════════════════════════════════════════════
  const pit1Grp = new THREE.Group();
  world.add(pit1Grp);

  // Grey Qin brick vault floor (x: [9.0, 32.0], z: [-22.0, 6.0], y: -2.4)
  addBox(pit1Grp, 23.2, 0.35, 28.2, matQinBrick, [20.5, -2.575, -8.0]);
  // Vault perimeter earthen walls
  addBox(pit1Grp, 23.4, 2.6, 0.4, matRammed, [20.5, -1.2, 6.1]);
  addBox(pit1Grp, 23.4, 2.6, 0.4, matRammed, [20.5, -1.2, -22.1]);
  addBox(pit1Grp, 0.4, 2.6, 28.4, matRammed, [32.1, -1.2, -8.0]);
  // West vault wall split with 4.6m opening for the Corridor Ramp (z: [-2.2, 2.2])
  addBox(pit1Grp, 0.4, 2.6, 19.8, matRammed, [8.9, -1.2, -12.1]);
  addBox(pit1Grp, 0.4, 2.6, 3.8, matRammed, [8.9, -1.2, 4.1]);

  // Authentic Rammed-Earth Partition Walls with ancient timber beam ledges & brick coping
  for (const pz of [-14.2, -8.4, 2.6]) {
    addBox(pit1Grp, 20.6, 0.14, 1.08, matStone, [20.4, -0.02, pz], [0, 0, 0], true);
    addBox(pit1Grp, 20.6, 0.12, 1.12, matDarkWood, [20.4, -2.34, pz]);
  }
  // Authentic Rammed-Earth Partition Walls dividing Pit 1 corridors
  for (const pz of [-14.2, -8.4, 2.6]) {
    addBox(pit1Grp, 20.5, 2.35, 0.95, matRammed, [20.4, -1.22, pz], [0, 0, 0], true);
    // Ancient charred timber support columns along partition walls
    for (let cx = 11.5; cx <= 29.5; cx += 4.5) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.5, 8), matDarkWood);
      col.position.set(cx, -1.15, pz + (pz < 0 ? 0.56 : -0.56));
      col.castShadow = true;
      pit1Grp.add(col);
    }
  }

  // Archaeologist timber observation catwalk along south/west rim (y = 0.0)
  addBox(pit1Grp, 18.0, 0.14, 2.2, matWood, [19.5, 0.02, 4.4], [0, 0, 0], true);
  for (let rx = 11.0; rx <= 28.0; rx += 2.4) {
    addBox(pit1Grp, 0.09, 1.0, 0.09, matDarkWood, [rx, 0.52, 3.4], [0, 0, 0], true);
  }
  addBox(pit1Grp, 17.4, 0.07, 0.07, matDarkWood, [19.5, 0.96, 3.4]);

  // Canvas Archaeology Sun Canopy Trusses high above Pit 1 (keeps sky & mausoleum visible)
  for (const cx of [12.0, 29.0]) {
    addBox(pit1Grp, 0.16, 6.2, 0.16, matDarkWood, [cx, 3.1, 5.4], [0, 0, 0], true);
    addBox(pit1Grp, 0.16, 6.2, 0.16, matDarkWood, [cx, 3.1, -18.5], [0, 0, 0], true);
  }
  addBox(pit1Grp, 0.16, 6.2, 0.16, matDarkWood, [20.5, 3.1, 5.4], [0, 0, 0], true);
  addBox(pit1Grp, 19.0, 0.12, 2.4, matCanvas, [20.5, 6.1, 4.6], [0.18, 0, 0]);

  // Excavation floodlights & archaeologist equipment (crates, grid strings, marker flags, tripod)
  const lamp1 = kit.glowLamp(pit1Grp, [11.2, 2.6, 3.5], { color: 0xffe09c, intensity: 4.5, distance: 14, haloSize: 1.4 });
  const lamp2 = kit.glowLamp(pit1Grp, [19.2, 2.6, 3.5], { color: 0xffe09c, intensity: 4.5, distance: 14, haloSize: 1.4 });
  addBox(pit1Grp, 0.08, 2.6, 0.08, matIron, [11.2, 1.3, 3.5]);
  addBox(pit1Grp, 0.08, 2.6, 0.08, matIron, [19.2, 1.3, 3.5]);
  // Wooden artifact crates on catwalk & corridor
  addBox(pit1Grp, 0.85, 0.55, 0.62, matWood, [13.2, 0.35, 4.8], [0, 0.12, 0], true);
  addBox(pit1Grp, 0.72, 0.48, 0.54, matWood, [14.1, 0.31, 4.9], [0, -0.2, 0], true);
  addBox(pit1Grp, 0.78, 0.52, 0.58, matWood, [6.2, -2.02, 1.5], [0, 0.18, 0], true);
  // Surveyor tripod theodolite on rim
  const theoGrp = new THREE.Group();
  theoGrp.position.set(16.4, 0.08, 4.1);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    addBox(theoGrp, 0.04, 1.25, 0.04, matDarkWood, [Math.cos(a) * 0.22, 0.6, Math.sin(a) * 0.22], [Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18]);
  }
  addBox(theoGrp, 0.22, 0.18, 0.28, matBronze, [0, 1.28, 0], [0, 0.3, 0], true);
  pit1Grp.add(theoGrp);

  // Fluttering archaeology marker flags along Pit 1 excavation grid
  const markerFlags = [];
  const flagMat = new THREE.MeshStandardMaterial({ color: 0xe64a2e, roughness: 0.75, side: THREE.DoubleSide });
  const flagCoords = [[12.6, 2.0], [15.4, 2.0], [18.4, 2.0], [12.6, -3.2], [16.8, -3.2], [21.2, -3.2]];
  for (let i = 0; i < flagCoords.length; i++) {
    const [fx, fz] = flagCoords[i];
    const fg = new THREE.Group();
    fg.position.set(fx, -2.4, fz);
    addBox(fg, 0.025, 0.75, 0.025, matDarkWood, [0, 0.375, 0]);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.16), flagMat);
    cloth.position.set(0.13, 0.65, 0);
    fg.add(cloth);
    pit1Grp.add(fg);
    markerFlags.push({ cloth, ph: i * 1.1 });
  }

  // Readable PIT 1 · XI'AN Sign at [10.8, 1.85, 3.8]
  makeSignBoard(pit1Grp, "PIT 1 · XI'AN", [10.8, 1.85, 3.8], [2.4, 0.72], 'wood', -0.25);

  // --- Sculpted 3D Terracotta Warrior Builder (Full standing warrior + gleaming PBR bronze weapon!) ---
  const warriorBlades = [];
  function makeTerracottaWarrior(x, z, variant = 0, isHero = false) {
    const g = new THREE.Group();
    g.position.set(x, -2.4, z);
    // Ground plinth & AO shadow
    addBox(g, 0.62, 0.07, 0.54, matStone, [0, 0.035, 0]);
    // Legs
    for (const sx of [-0.13, 0.13]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.66, 8), matTerracottaDark);
      leg.position.set(sx, 0.38, 0);
      leg.castShadow = true;
      g.add(leg);
    }
    // Robe skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.46, 12), matTerracotta);
    skirt.position.y = 0.74;
    skirt.castShadow = true;
    g.add(skirt);
    // Torso + lamellar armor
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.60, 12), matTerracottaArmor);
    torso.position.y = 1.18;
    torso.castShadow = true;
    g.add(torso);
    if (isHero || variant % 2 === 0) {
      const nPlates = isHero ? 5 : 3;
      for (let r = 0; r < nPlates; r++) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.095, 0.32), matTerracottaArmor);
        pl.position.set(0, 0.96 + r * (0.48 / nPlates), 0.015);
        if (isHero) kit.inked(pl, 30, 0x321c10);
        g.add(pl);
      }
    }
    // Shoulders & Arms
    for (const sx of [-0.28, 0.28]) {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), matTerracottaArmor);
      sh.position.set(sx, 1.44, 0);
      g.add(sh);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.056, 0.48, 8), matTerracotta);
      arm.position.set(sx, 1.22, sx > 0 ? 0.14 : 0.04);
      arm.rotation.x = sx > 0 ? -0.45 : -0.15;
      g.add(arm);
    }
    // Sculpted Clay Head + Topknot Bun
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), matTerracotta);
    head.scale.set(0.92, 1.12, 0.96);
    head.position.set(0, 1.68, 0.02);
    head.castShadow = true;
    g.add(head);
    // Topknot hair bun (offset slightly right like real Qin warriors)
    const bun = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.11, 8), matTerracottaDark);
    bun.position.set(variant % 2 === 0 ? 0.04 : -0.04, 1.87, -0.02);
    bun.rotation.z = variant % 2 === 0 ? -0.18 : 0.18;
    g.add(bun);
    // Facial ridge (nose & brows for close-up realism)
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.05), matTerracotta);
    nose.position.set(0, 1.67, 0.16);
    g.add(nose);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.028, 0.04), matTerracottaDark);
    brow.position.set(0, 1.73, 0.15);
    g.add(brow);
    if (isHero) {
      // Mustache & cheek detail on hero warrior
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.03), matTerracottaDark);
      stache.position.set(0, 1.61, 0.16);
      g.add(stache);
    }

    // Real Gleaming Metallic PBR Bronze Weapon (Ge Halberd or Bronze Spear!)
    const wep = new THREE.Group();
    wep.position.set(0.32, 0.08, 0.24);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 2.38, 8), matDarkWood);
    shaft.position.y = 1.19;
    wep.add(shaft);
    // Bronze spear tip
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.42, 4), matBronze);
    tip.position.y = 2.52;
    tip.castShadow = true;
    wep.add(tip);
    // Ge halberd side blade (for halberdiers & hero)
    if (isHero || variant % 3 !== 0) {
      const geBlade = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.078, 0.022), matBronze);
      geBlade.position.set(-0.14, 2.26, 0);
      geBlade.rotation.z = 0.08;
      wep.add(geBlade);
      const geTip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.16, 4), matBronze);
      geTip.rotation.z = Math.PI / 2 + 0.08;
      geTip.position.set(-0.34, 2.24, 0);
      wep.add(geTip);
      const geRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 12), matBronze);
      geRing.rotation.x = Math.PI / 2;
      geRing.position.y = 2.34;
      wep.add(geRing);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14, 8), matBronzePatina);
      collar.position.y = 2.26;
      wep.add(collar);
    }
    g.add(wep);
    warriorBlades.push(tip);
    pit1Grp.add(g);
    return g;
  }

  // Build 4 military ranks of Terracotta Warriors (32 statues total!)
  // Corridor 1 (z = -0.8 to 1.4) & Corridor 2 (z = -6.8 to -3.8) & Corridor 3 (z = -12.6 to -10.2)
  const rowXs = [13.4, 16.2, 19.0, 22.0]; // 4 deep rows
  const colZs = [1.2, 0.0, -1.2, -2.4, -4.4, -5.8, -10.4, -12.0]; // 8 across
  let wIdx = 0;
  for (let r = 0; r < rowXs.length; r++) {
    for (let c = 0; c < colZs.length; c++) {
      const wx = rowXs[r];
      const wz = colZs[c];
      // Leave flank corridor clear for War Horses & Chariot at x=[14..20], z=[-7.4..-4.0]
      if (wx >= 13.8 && wx <= 21.0 && wz >= -7.4 && wz <= -3.8) continue;
      const isHero = r === 0 && c === 2; // x=13.4, z=-1.2 Hero Warrior for B14 macro!
      const wObj = makeTerracottaWarrior(wx, wz, wIdx++, isHero);
      wObj.rotation.y = -Math.PI / 2; // Facing west toward Yang & camera!
    }
  }

  // --- Sculpted Terracotta War Horses (4 statues) + Spoked Wooden War Chariot ---
  function makeTerracottaHorse(x, z, rotY = -Math.PI / 2) {
    const g = new THREE.Group();
    g.position.set(x, -2.4, z);
    g.rotation.y = rotY;
    // Barrel body
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.92, 8, 14), matTerracotta);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 1.18, 0);
    body.castShadow = body.receiveShadow = true;
    kit.inked(body, 32, 0x3a2216);
    g.add(body);
    // 4 sculpted legs
    for (const [lx, lz] of [[-0.18, 0.44], [0.18, 0.44], [-0.18, -0.44], [0.18, -0.44]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.052, 1.05, 8), matTerracottaDark);
      leg.position.set(lx, 0.54, lz);
      leg.castShadow = true;
      g.add(leg);
    }
    // Arched neck + mane ridge
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.68, 10), matTerracotta);
    neck.position.set(0, 1.56, 0.54);
    neck.rotation.x = 0.46;
    neck.castShadow = true;
    g.add(neck);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.12), matTerracottaDark);
    mane.position.set(0, 1.62, 0.42);
    mane.rotation.x = 0.46;
    g.add(mane);
    // Sculpted saddle blanket, hooves, chest harness & tapered equine head/muzzle
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.10, 0.56), matTerracottaArmor);
    saddle.position.set(0, 1.46, -0.02);
    g.add(saddle);
    const chestStrap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.018, 6, 16), matBronze);
    chestStrap.position.set(0, 1.24, 0.42);
    g.add(chestStrap);
    for (const [lx, lz] of [[-0.18, 0.44], [0.18, 0.44], [-0.18, -0.44], [0.18, -0.44]]) {
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.11, 8), matStone);
      hoof.position.set(lx, 0.055, lz);
      g.add(hoof);
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.34), matTerracotta);
    head.position.set(0, 1.84, 0.74);
    head.rotation.x = 0.36;
    head.castShadow = true;
    g.add(head);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.28, 8), matTerracottaDark);
    muzzle.position.set(0, 1.74, 0.98);
    muzzle.rotation.x = Math.PI / 2 + 0.36;
    g.add(muzzle);
    for (const ex of [-0.07, 0.07]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 6), matTerracotta);
      ear.position.set(ex, 1.98, 0.68);
      g.add(ear);
    }
    const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 12), matBronze);
    bridle.position.set(0, 1.76, 0.96);
    g.add(bridle);
    // Knotted tail
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.55, 8), matTerracottaDark);
    tail.position.set(0, 1.02, -0.68);
    tail.rotation.x = -0.32;
    g.add(tail);
    addAOShadow(pit1Grp, x, -2.4, z, 0.55, 0.85, 0.34);
    pit1Grp.add(g);
    return g;
  }
  makeTerracottaHorse(15.2, -4.8, -Math.PI / 2);
  makeTerracottaHorse(15.2, -6.2, -Math.PI / 2);
  makeTerracottaHorse(17.8, -4.8, -Math.PI / 2);
  makeTerracottaHorse(17.8, -6.2, -Math.PI / 2);

  // Ancient Spoked Wooden War Chariot hitched behind the horses
  const chariot = new THREE.Group();
  chariot.position.set(19.8, -2.4, -5.5);
  addBox(chariot, 1.35, 0.14, 1.55, matWood, [0, 0.72, 0], [0, 0, 0], true);
  addBox(chariot, 0.12, 0.82, 1.55, matDarkWood, [-0.62, 1.15, 0], [0, 0, 0], true);
  addBox(chariot, 1.35, 0.75, 0.10, matDarkWood, [0, 1.10, -0.74], [0, 0, 0], true);
  addBox(chariot, 1.35, 0.75, 0.10, matDarkWood, [0, 1.10, 0.74], [0, 0, 0], true);
  // Draft shaft connecting to horses
  addBox(chariot, 3.6, 0.09, 0.09, matDarkWood, [-2.4, 0.78, 0]);
  // Twin spoked wheels
  for (const wz of [-0.92, 0.92]) {
    const wh = new THREE.Group();
    wh.position.set(0, 0.72, wz);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.70, 0.055, 8, 24), matDarkWood);
    wh.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 10), matBronze);
    hub.rotation.x = Math.PI / 2;
    wh.add(hub);
    for (let k = 0; k < 10; k++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.36, 6), matWood);
      sp.rotation.z = (k * Math.PI) / 10;
      wh.add(sp);
    }
    chariot.add(wh);
  }
  addAOShadow(pit1Grp, 19.8, -2.4, -5.5, 1.35, 1.35, 0.38);
  pit1Grp.add(chariot);

  // --- Monumental Stepped Mausoleum Mound of Qin Shi Huang + Imperial Stele ---
  const mausoleumGrp = new THREE.Group();
  mausoleumGrp.position.set(21.0, 0.0, -24.5);
  const tierSpecs = [
    [18.0, 2.2, 10.0, 1.1],
    [14.2, 2.1, 7.8, 3.2],
    [10.4, 2.0, 5.6, 5.2],
    [6.6, 1.8, 3.8, 7.0],
  ];
  for (const [tw, th, td, ty] of tierSpecs) {
    addBox(mausoleumGrp, tw, th, td, matRammed, [0, ty, 0], [0, 0, 0], true);
  }
  // Imperial bronze pavilion crest atop mausoleum
  addBox(mausoleumGrp, 4.4, 1.4, 2.6, matRoofTile, [0, 8.6, 0], [0, 0, 0], true);
  addBox(mausoleumGrp, 5.4, 0.26, 3.4, matBronze, [0, 9.4, 0], [0, 0, 0], true);
  // Twin ceremonial stone stairways flanking the Mausoleum (framing the central QIN SHI HUANG stele cleanly!)
  for (const sx of [-4.6, 4.6]) {
    for (let st = 0; st < 3; st++) {
      addBox(mausoleumGrp, 1.45, 2.0, 1.0, matStone, [sx * (1 - st * 0.14), 1.0 + st * 2.0, 4.7 - st * 1.05], [0, 0, 0], true);
    }
  }
  world.add(mausoleumGrp);

  // Imperial Stone Stele: QIN SHI HUANG · 210 BCE at [21.0, 3.2, -20.5]
  makeSignBoard(world, 'QIN SHI HUANG · 210 BCE', [21.0, 3.2, -20.5], [4.6, 1.15], 'stone', 0.0);

  // Volumetric Golden Light Shafts over Pit 1 & Mausoleum
  const shafts = [
    kit.lightShaft(world, [2.4, 6.2, 1.2], [0.35, -2.0, -0.15], { color: 0xffe8b5, topRadius: 0.35, bottomRadius: 1.9, opacity: 0.13 }),
    kit.lightShaft(world, [15.0, 11.5, -2.5], [14.0, -2.2, -1.0], { color: 0xffe4a8, topRadius: 0.45, bottomRadius: 2.8, opacity: 0.16 }),
    kit.lightShaft(world, [21.0, 13.0, -9.0], [19.0, -2.2, -5.5], { color: 0xffdfa0, topRadius: 0.6, bottomRadius: 3.4, opacity: 0.15 }),
    kit.lightShaft(world, [24.0, 15.0, -19.5], [21.0, 2.0, -20.5], { color: 0xffe8b0, topRadius: 0.8, bottomRadius: 4.5, opacity: 0.18 }),
  ];
  for (const sh of shafts) sh.userData.__isInkHull = true;

  // Living-world floating dust motes (deterministic drift — 0.0s dead hold!)
  const moteGeo = new THREE.SphereGeometry(0.032, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.58 });
  const motes = [];
  const moteRnd = mulberry32(197499);
  for (let i = 0; i < 65; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    const inPit1 = i >= 28;
    const bx = inPit1 ? 10.0 + moteRnd() * 19.0 : -9.0 + moteRnd() * 14.0;
    const by = inPit1 ? -1.5 + moteRnd() * 7.5 : 0.4 + moteRnd() * 4.5;
    const bz = inPit1 ? -18.0 + moteRnd() * 22.0 : -6.0 + moteRnd() * 12.0;
    m.position.set(bx, by, bz); m.userData.__isInkHull = true;
    world.add(m);
    motes.push({ mesh: m, bx, by, bz, sp: 0.35 + moteRnd() * 0.65, ph: moteRnd() * Math.PI * 2 });
  }

  // Animated dirt crumble particles when Yang uncovers the statue in B01/B02/B08
  const crumbGeo = new THREE.DodecahedronGeometry(0.048, 0);
  const crumbs = [];
  const crumbRnd = mulberry32(197477);
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(crumbGeo, matSoilDark);
    c.visible = false; c.userData.__isInkHull = true;
    world.add(c);
    crumbs.push({
      mesh: c,
      ox: (crumbRnd() - 0.5) * 0.65,
      oz: (crumbRnd() - 0.5) * 0.55,
      vx: (crumbRnd() - 0.5) * 0.7,
      vz: (crumbRnd() - 0.5) * 0.7,
      ph: crumbRnd(),
    });
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 6. CAST OF 5 DISTINCT 2D STICKMEN (Diverse Face Shapes + Unique Baked Outfits)
  // ═══════════════════════════════════════════════════════════════════════════
  // 1. Yang Zhifa (Hero Farmer): oval head, tall body, linen pattern, faded indigo 1974 Mao jacket, mustache + weathered lines + conical straw sun hat
  const yangZhifa = kit.actor(scene, {
    headShape: 'oval',
    bodyType: 'tall',
    fabricPattern: 'linen',
    shirt: '#3e5976',
    face: '#f2d3b3',
    ink: '#14121b',
    accent: '#2a3d52',
    belt: '#4a3525',
    hair: 'spiky',
    hairColor: '#25211e',
    mustache: 'short',
    scale: kit.CHAR_RATIOS.adult,
    emissiveFloor: 0.34,
    outfit: ({ ctx, path, oval, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.64];
      const sx = x + (pose.lean || 0), sy = y + 0.58;
      // 1974 Mandarin collar & central button placket
      path([[sx - 0.085, sy + 0.03], [sx + 0.085, sy + 0.03], [sx + 0.07, sy - 0.04], [sx - 0.07, sy - 0.04]], 0.018, '#2d4258', true);
      path([[sx, sy - 0.04], [x, y - 0.13]], 0.016, ink);
      for (let b = 0; b < 4; b++) {
        oval(lerp(sx, x, b / 3.5), lerp(sy - 0.09, y - 0.02, b / 3.5), 0.015, 0.015, '#1c2430');
      }
      // Four classic Mao jacket flap pockets
      for (const s of [-1, 1]) {
        ctx.strokeStyle = ink; ctx.lineWidth = 0.013;
        ctx.strokeRect(sx + s * 0.11 - 0.042, sy - 0.22, 0.084, 0.085);
        path([[sx + s * 0.11 - 0.042, sy - 0.135], [sx + s * 0.11, sy - 0.165], [sx + s * 0.11 + 0.042, sy - 0.135]], 0.012, ink);
        ctx.strokeRect(x + s * 0.115 - 0.048, y - 0.11, 0.096, 0.095);
      }
    },
    head: ({ path, ink, pose }) => {
      if (!pose.back) {
        // Weathered cheek & forehead age lines
        path([[-0.18, 0.14], [0.18, 0.14]], 0.008, 'rgba(92,58,36,0.45)');
        path([[-0.16, -0.05], [-0.11, -0.10]], 0.009, 'rgba(92,58,36,0.45)');
        path([[0.16, -0.05], [0.11, -0.10]], 0.009, 'rgba(92,58,36,0.45)');
      }
      // Cloud-safe woven straw conical sun hat (drawn in head space -> never drops over eyes!)
      path([[-0.48, 0.20], [0, 0.50], [0.48, 0.20], [0, 0.25]], 0.026, '#d9b56c', true);
      path([[-0.32, 0.29], [0.32, 0.29]], 0.012, '#9a7638');
      path([[-0.18, 0.39], [0.18, 0.39]], 0.012, '#9a7638');
      path([[-0.46, 0.20], [0, 0.25], [0.46, 0.20]], 0.024, ink);
    },
  });

  // 2. Yang Peiyan (Co-Digger Farmer): wide head, short body, stripes pattern, olive work vest + neck towel + cloth work cap
  const yangPeiyan = kit.actor(scene, {
    headShape: 'wide',
    bodyType: 'short',
    fabricPattern: 'stripes',
    shirt: '#d9ccb2',
    face: '#efc8a2',
    ink: '#14121b',
    accent: '#5c6b47',
    belt: '#3f3024',
    hair: 'wavy',
    hairColor: '#26221e',
    scale: 0.96,
    emissiveFloor: 0.34,
    outfit: ({ ctx, path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.46];
      const sx = x + (pose.lean || 0), sy = y + 0.44;
      // Olive sleeveless work vest panels
      ctx.fillStyle = '#5c6b47';
      ctx.fillRect(x - 0.24, y - 0.12, 0.19, 0.52);
      ctx.fillRect(x + 0.05, y - 0.12, 0.19, 0.52);
      ctx.strokeStyle = ink; ctx.lineWidth = 0.015;
      ctx.strokeRect(x - 0.24, y - 0.12, 0.19, 0.52);
      ctx.strokeRect(x + 0.05, y - 0.12, 0.19, 0.52);
      // White cotton shoulder sweat towel draped around neck
      path([[sx - 0.17, sy + 0.03], [sx - 0.11, sy - 0.16], [sx - 0.04, sy - 0.16], [sx - 0.07, sy + 0.01], [sx + 0.07, sy + 0.01], [sx + 0.11, sy - 0.14], [sx + 0.18, sy - 0.14], [sx + 0.17, sy + 0.03]], 0.018, '#f4efe2', true);
    },
    head: ({ path, oval, ink, pose }) => {
      if (!pose.back) {
        // Chin stubble dots
        for (const [dx, dy] of [[-0.08, -0.17], [0, -0.19], [0.08, -0.17], [-0.04, -0.15], [0.04, -0.15]]) {
          oval(dx, dy, 0.008, 0.008, 'rgba(40,32,26,0.55)');
        }
      }
      // 1974 dark indigo cloth work cap with visor
      path([[-0.35, 0.18], [-0.30, 0.38], [0.22, 0.40], [0.36, 0.24], [0.42, 0.17], [-0.34, 0.16]], 0.024, '#2d415a', true);
      path([[-0.34, 0.17], [0.42, 0.17]], 0.022, ink);
    },
  });

  // 3. Yang Quanyi (Hoist & Wheelbarrow Farmer): squircle head, thin body, none pattern, tan canvas tunic + leather belt + round wire glasses
  const yangQuanyi = kit.actor(scene, {
    headShape: 'squircle',
    bodyType: 'thin',
    fabricPattern: 'none',
    shirt: '#b89464',
    face: '#f4d6b8',
    ink: '#14121b',
    accent: '#c4983e',
    belt: '#4a311f',
    hair: 'spiky',
    hairColor: '#231d19',
    scale: 0.98,
    emissiveFloor: 0.34,
    outfit: ({ path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.56];
      const sx = x + (pose.lean || 0), sy = y + 0.50;
      // Diagonal canvas shoulder strap + chest pocket
      path([[sx - 0.18, sy + 0.02], [x + 0.21, y - 0.04], [x + 0.16, y - 0.09], [sx - 0.22, sy - 0.03]], 0.015, '#7c5d3a', true);
      path([[sx + 0.05, sy - 0.10], [sx + 0.17, sy - 0.10], [sx + 0.17, sy - 0.21], [sx + 0.05, sy - 0.21]], 0.014, '#a27e4f', true);
    },
    head: ({ ctx, path, oval, pose }) => {
      if (!pose.back) {
        const gx = 0.058 * (pose.gaze || 0);
        ctx.strokeStyle = '#2d2824'; ctx.lineWidth = 0.015;
        ctx.beginPath(); ctx.arc(-0.095 + gx, 0.018, 0.068, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(0.095 + gx, 0.018, 0.068, 0, Math.PI * 2); ctx.stroke();
        path([[-0.027 + gx, 0.018], [0.027 + gx, 0.018]], 0.014, '#2d2824');
        // Freckles
        for (const [fx, fy] of [[-0.14, -0.05], [-0.11, -0.065], [0.14, -0.05], [0.11, -0.065]]) {
          oval(fx + gx, fy, 0.008, 0.008, 'rgba(138,78,42,0.55)');
        }
      }
    },
  });

  // 4. Dr. Yuan (Lead Archaeologist): tapered head, tall body, none pattern, khaki field jacket + collared shirt + ID badge + horn-rimmed glasses + pith cap
  const drYuan = kit.actor(scene, {
    headShape: 'tapered',
    bodyType: 'tall',
    fabricPattern: 'none',
    shirt: '#a9956c',
    face: '#f3d7ba',
    ink: '#14121b',
    accent: '#8a3428',
    belt: '#3c2b1e',
    hair: 'wavy',
    hairColor: '#3a3735',
    scale: kit.CHAR_RATIOS.adult * 1.02,
    emissiveFloor: 0.34,
    outfit: ({ ctx, path, oval, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.64];
      const sx = x + (pose.lean || 0), sy = y + 0.58;
      // Crisp white collared shirt V-opening + dark tie
      path([[sx - 0.11, sy + 0.04], [sx, sy - 0.16], [sx + 0.11, sy + 0.04]], 0.016, '#f4efe6', true);
      path([[sx - 0.025, sy - 0.02], [sx + 0.025, sy - 0.02], [sx + 0.018, sy - 0.15], [sx, sy - 0.18], [sx - 0.018, sy - 0.15]], 0.012, '#7d2e24', true);
      // Archaeology ID badge on left chest
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx + 0.06, sy - 0.24, 0.11, 0.08);
      ctx.strokeStyle = ink; ctx.lineWidth = 0.012; ctx.strokeRect(sx + 0.06, sy - 0.24, 0.11, 0.08);
      ctx.fillStyle = '#c43e2d'; ctx.fillRect(sx + 0.072, sy - 0.185, 0.086, 0.018);
      // Crisp khaki jacket lapels & clipped field pen
      path([[sx - 0.11, sy + 0.03], [sx - 0.17, sy - 0.08], [sx - 0.08, sy - 0.14]], 0.014, '#8f7c54', true);
      path([[sx + 0.11, sy + 0.03], [sx + 0.17, sy - 0.08], [sx + 0.08, sy - 0.14]], 0.014, '#8f7c54', true);
      path([[sx - 0.13, sy - 0.16], [sx - 0.13, sy - 0.23]], 0.012, '#c43e2d');
      // Utility field pockets
      ctx.strokeRect(x - 0.17, y - 0.10, 0.10, 0.09);
      ctx.strokeRect(x + 0.07, y - 0.10, 0.10, 0.09);
      oval(x, y - 0.02, 0.025, 0.025, '#d6b05c', 0.01);
    },
    head: ({ ctx, path, ink, pose }) => {
      if (!pose.back) {
        const gx = 0.058 * (pose.gaze || 0);
        // Thick horn-rimmed rectangular glasses
        ctx.strokeStyle = '#1b1714'; ctx.lineWidth = 0.022;
        ctx.strokeRect(-0.165 + gx, -0.025, 0.135, 0.095);
        ctx.strokeRect(0.03 + gx, -0.025, 0.135, 0.095);
        path([[-0.03 + gx, 0.025], [0.03 + gx, 0.025]], 0.020, '#1b1714');
        // Sideburns
        path([[-0.29, 0.08], [-0.28, -0.05]], 0.026, '#3a3735');
        path([[0.29, 0.08], [0.28, -0.05]], 0.026, '#3a3735');
      }
      // Khaki pith field helmet/cap
      path([[-0.38, 0.18], [-0.28, 0.42], [0.28, 0.42], [0.38, 0.18], [0, 0.22]], 0.026, '#c8b48a', true);
      path([[-0.30, 0.24], [0.30, 0.24]], 0.020, '#6c5234');
      path([[-0.39, 0.18], [0.39, 0.18]], 0.024, ink);
    },
  });

  // 5. Asst. Lin (Assistant Archaeologist): bean head, short body, linen pattern, slate-blue field shirt + canvas tool apron + freckles
  const asstLin = kit.actor(scene, {
    headShape: 'bean',
    bodyType: 'short',
    fabricPattern: 'linen',
    shirt: '#4c6e8c',
    face: '#f6dac0',
    ink: '#14121b',
    accent: '#c8a978',
    belt: '#6b4e34',
    hair: 'wavy',
    hairColor: '#1f1a18',
    sideHair: true,
    scale: 0.94,
    emissiveFloor: 0.34,
    outfit: ({ ctx, path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.46];
      const sx = x + (pose.lean || 0), sy = y + 0.44;
      // Tan canvas tool apron with central pocket
      ctx.fillStyle = '#c8a978';
      ctx.fillRect(x - 0.19, y - 0.14, 0.38, 0.34);
      ctx.strokeStyle = ink; ctx.lineWidth = 0.015;
      ctx.strokeRect(x - 0.19, y - 0.14, 0.38, 0.34);
      ctx.strokeRect(x - 0.11, y - 0.07, 0.22, 0.14);
      path([[sx - 0.11, sy + 0.02], [x - 0.14, y + 0.20]], 0.016, '#c8a978');
      path([[sx + 0.11, sy + 0.02], [x + 0.14, y + 0.20]], 0.016, '#c8a978');
    },
    head: ({ oval, path, pose }) => {
      // Red hair-tie headband ribbon
      path([[-0.31, 0.16], [0, 0.21], [0.31, 0.16]], 0.026, '#c94a38');
      if (!pose.back) {
        const gx = 0.058 * (pose.gaze || 0);
        for (const [fx, fy] of [[-0.15, -0.04], [-0.12, -0.055], [0.15, -0.04], [0.12, -0.055]]) {
          oval(fx + gx, fy, 0.008, 0.008, 'rgba(166,92,58,0.52)');
        }
      }
    },
  });

  // Handheld 3D Tools (Strict Grip Lifecycle — anchored to hand during active use, lowered/grounded when idle!)
  function makeShovel() {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 1.15, 8), matWood);
    handle.position.y = 0.32;
    g.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.03), matIron);
    blade.position.y = -0.32;
    kit.inked(blade, 25);
    g.add(blade);
    return g;
  }
  const yangShovel = makeShovel();
  world.add(yangShovel);

  // Broken terracotta shard held by Yang in B06
  const clayShard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 8, 1, true, 0, Math.PI * 0.75), matTerracotta);
  clayShard.position.set(-0.62, -2.14, 0.65);
  world.add(clayShard);

  // Dr. Yuan's clipboard + Asst. Lin's excavation brush
  const clipboard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.03), matWood);
  const clipPaper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.035), new THREE.MeshStandardMaterial({ color: 0xf7f2e4, roughness: 0.9 }));
  clipboard.add(clipPaper);
  world.add(clipboard);

  const archBrush = new THREE.Group();
  addBox(archBrush, 0.035, 0.28, 0.035, matWood, [0, 0.14, 0]);
  addBox(archBrush, 0.09, 0.08, 0.035, matDryStalk, [0, -0.04, 0]);
  world.add(archBrush);

  // Helper to anchor a 3D prop directly to an actor's billboard hand
  function attachToHand(prop, actorAt, actorYaw, localXY, offsetZ = 0.09) {
    const lx = localXY[0], ly = localXY[1];
    const cosY = Math.cos(actorYaw), sinY = Math.sin(actorYaw);
    prop.position.set(
      actorAt[0] + lx * cosY + offsetZ * sinY,
      actorAt[1] + ly,
      actorAt[2] - lx * sinY + offsetZ * cosY
    );
    prop.rotation.y = actorYaw;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 7. SCREEN-SPACE 2D COMIC CAPTIONS & VFX HUD (Baked into WebGL Canvas)
  // ═══════════════════════════════════════════════════════════════════════════
  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = W;
  hudCanvas.height = H;
  const hctx = hudCanvas.getContext('2d');
  const hudTex = new THREE.CanvasTexture(hudCanvas);
  hudTex.colorSpace = THREE.SRGBColorSpace;
  hudTex.minFilter = THREE.LinearFilter;
  const hudScene = new THREE.Scene();
  const hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const hudPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false, depthWrite: false })
  );
  hudScene.add(hudPlane);

  // Auto-synced bold Tagalog comic captions (2 frames early = -0.033s, 1-3 words, safe bottom-lower-third zone y=78%)
  const CAPTIONS = [
    { t0: 0.00, t1: 1.45, text: 'MAINGAT NA HINUKAY', accent: '#ffe169' },
    { t0: 1.45, t1: 3.20, text: 'AKALA NIYANG BANGA', accent: '#ffffff' },
    { t0: 3.85, t1: 6.45, text: 'DALAWANG BALIKAT?!', accent: '#ff7043', impact: true },
    { t0: 7.30, t1: 10.65, text: 'MARSO 1974', accent: '#ffe169' },
    { t0: 11.25, t1: 14.10, text: "TAGTUYOT SA XI'AN", accent: '#ffb74d' },
    { t0: 14.75, t1: 17.20, text: 'TATLONG ARAW NA', accent: '#ffffff' },
    { t0: 17.20, t1: 19.20, text: 'NAGHUHUKAY NG BALON', accent: '#ffe169' },
    { t0: 19.80, t1: 23.65, text: 'PAGAWAAN NG PALAYOK?', accent: '#ffffff' },
    { t0: 24.10, t1: 26.05, text: 'BAKA MAY BANGA!', accent: '#ffe169' },
    { t0: 26.65, t1: 29.00, text: 'HINDI PALA BANGA...', accent: '#ffb74d' },
    { t0: 29.00, t1: 31.75, text: 'ESTATWANG WALANG ULO!', accent: '#ff5252', impact: true },
    { t0: 32.25, t1: 34.10, text: 'KASINGLAKI NG TAO!', accent: '#ffe169', impact: true },
    { t0: 34.70, t1: 39.20, text: 'PALASONG BRONSE', accent: '#ffd54f' },
    { t0: 39.85, t1: 42.30, text: 'MGA ARKEOLOGO', accent: '#ffffff' },
    { t0: 42.30, t1: 44.75, text: 'ISANG HANAY NG SUNDALO', accent: '#ffe169', impact: true },
    { t0: 45.25, t1: 47.20, text: 'ISA PANG HANAY!', accent: '#ff9800', impact: true },
    { t0: 47.65, t1: 48.75, text: 'MAY MGA KABAYO PA!', accent: '#ffe169', impact: true },
    { t0: 49.15, t1: 51.15, text: 'GAWA SA LUWAD', accent: '#ffffff' },
    { t0: 51.15, t1: 53.30, text: 'TUNAY NA SANDATA!', accent: '#ffd54f', impact: true },
    { t0: 54.00, t1: 56.50, text: '2,000+ TAON', accent: '#ffe169' },
    { t0: 56.50, t1: 59.10, text: 'TERRACOTTA ARMY', accent: '#ffb74d', impact: true },
    { t0: 59.10, t1: 63.20, text: 'QIN SHI HUANG', accent: '#ffe169', impact: true },
  ];

  function drawHUD(t) {
    hctx.clearRect(0, 0, W, H);

    // Subtle warm cinematic edge vignette (keeps center crisp, frames 9:16 composition)
    const vig = hctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.32, W * 0.5, H * 0.5, H * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(18,12,8,0.34)');
    hctx.fillStyle = vig;
    hctx.fillRect(0, 0, W, H);

    // Story-motivated 2D Comic VFX bursts ONLY on dramatic reveal beats (never fake speed-line curtains!)
    const shockBursts = [
      { t0: 3.92, dur: 0.48, cx: W * 0.52, cy: H * 0.42, col: '#ffe169' },
      { t0: 28.95, dur: 0.55, cx: W * 0.52, cy: H * 0.46, col: '#ff6e40' },
      { t0: 51.20, dur: 0.45, cx: W * 0.56, cy: H * 0.38, col: '#ffd54f' },
    ];
    for (const b of shockBursts) {
      if (t >= b.t0 && t <= b.t0 + b.dur) {
        const u = (t - b.t0) / b.dur;
        const alpha = Math.sin(u * Math.PI) * 0.72;
        hctx.save();
        hctx.translate(b.cx, b.cy);
        hctx.strokeStyle = b.col;
        hctx.globalAlpha = alpha;
        hctx.lineWidth = 6 * (1 - u * 0.4);
        for (let k = 0; k < 12; k++) {
          const ang = (k * Math.PI * 2) / 12 + 0.14;
          const r0 = 160 + u * 60;
          const r1 = 230 + u * 120;
          hctx.beginPath();
          hctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
          hctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
          hctx.stroke();
        }
        hctx.restore();
      }
    }

    // Story-motivated 2D comic glyphs: '?' in B06, '!!' in B08, metallic star glint in B10 & B14
    if (t >= 20.4 && t <= 23.5) {
      const bob = Math.sin(t * 5.2) * 8;
      hctx.save();
      hctx.translate(W * 0.72, H * 0.30 + bob);
      hctx.rotate(0.14);
      hctx.font = `900 ${Math.round(W * 0.11)}px "Arial Black", Impact, sans-serif`;
      hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
      hctx.lineWidth = Math.round(W * 0.02); hctx.strokeStyle = '#14110e';
      hctx.strokeText('?', 0, 0);
      hctx.fillStyle = '#ffe169'; hctx.fillText('?', 0, 0);
      hctx.restore();
    }
    if (t >= 28.9 && t <= 31.6) {
      const pop = sstep((t - 28.9) / 0.18);
      hctx.save();
      hctx.translate(W * 0.36, H * 0.27);
      hctx.scale(pop, pop);
      hctx.rotate(-0.12);
      hctx.font = `900 ${Math.round(W * 0.105)}px "Arial Black", Impact, sans-serif`;
      hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
      hctx.lineWidth = Math.round(W * 0.02); hctx.strokeStyle = '#14110e';
      hctx.strokeText('!!', 0, 0);
      hctx.fillStyle = '#ff5252'; hctx.fillText('!!', 0, 0);
      hctx.restore();
    }
    // 4-point golden specular star glint on gleaming bronze arrowheads (B10) & halberd blade (B14)
    const glints = [
      { t0: 35.4, t1: 39.1, x: W * 0.54, y: H * 0.62, r: W * 0.065 },
      { t0: 50.8, t1: 53.4, x: W * 0.84, y: H * 0.14, r: W * 0.085 },
    ];
    for (const gl of glints) {
      if (t >= gl.t0 && t <= gl.t1) {
        const sPulse = 0.65 + 0.35 * Math.sin(t * 7.5);
        const R = gl.r * sPulse;
        hctx.save();
        hctx.translate(gl.x, gl.y);
        hctx.rotate(t * 0.8);
        hctx.fillStyle = 'rgba(255,244,196,0.92)';
        hctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? R : R * 0.18;
          if (k === 0) hctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else hctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        hctx.closePath(); hctx.fill();
        hctx.restore();
      }
    }

    // Bold Outlined Tagalog Comic Captions (safe zone: y = 78.5% of height, clear of faces & signs)
    const tCap = t + 2 / 60; // -2 frames anticipation sync
    let activeCap = null;
    for (const c of CAPTIONS) {
      if (tCap >= c.t0 && tCap <= c.t1) { activeCap = c; break; }
    }
    if (activeCap) {
      const age = tCap - activeCap.t0;
      const pop = age < 0.14 ? lerp(0.84, 1.0, sstep(age / 0.14)) : 1.0;
      const fontSize = Math.round(W * (activeCap.impact ? 0.068 : 0.060));
      hctx.save();
      hctx.translate(W * 0.5, H * 0.815);
      hctx.scale(pop, pop);
      hctx.font = `900 ${fontSize}px "Arial Black", Impact, system-ui, sans-serif`;
      hctx.textAlign = 'center';
      hctx.textBaseline = 'middle';
      hctx.lineJoin = 'round';
      // Crisp dark comic drop-shadow & thick outline
      hctx.fillStyle = 'rgba(12,9,6,0.68)';
      hctx.fillText(activeCap.text, 5, 7);
      hctx.lineWidth = Math.round(fontSize * 0.24);
      hctx.strokeStyle = '#14110e';
      hctx.strokeText(activeCap.text, 0, 0);
      hctx.fillStyle = activeCap.accent || '#ffffff';
      hctx.fillText(activeCap.text, 0, 0);
      hctx.restore();
    }

    hudTex.needsUpdate = true;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 8. ZERO-WOBBLE FLYING CAMERA RIG (1-arg sstep, 0.38s Whip-Flights, Wide<->Macro)
  // ═══════════════════════════════════════════════════════════════════════════
  // Every shot has monotone directional glide (ZERO sine-wave wobble!).
  // Transitions between shots are smooth 0.38-0.44s 3D whip-flights across the connected world.
  const SHOTS = [
    // B01: MCU 3/4 steady push-in on Yang digging in Well Pit (clean inside pit sightline!)
    { t0: 0.00, t1: 3.70, p0: [-0.65, -0.22, 2.75], p1: [-0.45, -0.35, 2.38], l0: [-0.30, -1.08, 0.05], l1: [-0.22, -1.05, 0.02], fov0: 52, fov1: 49 },
    // B02: Tight Macro CU on terracotta shoulders emerging + Yang's shock
    { t0: 3.70, t1: 7.15, p0: [-0.15, -0.45, 1.85], p1: [-0.42, -0.35, 2.38], l0: [0.12, -0.85, -0.08], l1: [-0.16, -0.90, 0.05], fov0: 44, fov1: 47 },
    // B03: Sweeping Crane-Up EWS of 1974 Xiyang Village + Farmhouse + XI'AN 1974 sign
    { t0: 7.15, t1: 11.10, p0: [-1.8, 3.6, 7.2], p1: [-2.6, 4.4, 8.0], l0: [-6.8, 1.35, -3.4], l1: [-7.4, 1.45, -3.8], fov0: 56, fov1: 58 },
    // B04: Lateral Dolly WS across parched drought crop beds & Yang wiping brow
    { t0: 11.10, t1: 14.60, p0: [-4.6, 1.65, 9.6], p1: [-2.4, 1.55, 9.2], l0: [-6.8, 0.72, 5.2], l1: [-4.2, 0.75, 4.2], fov0: 54, fov1: 52 },
    // B05: MS 3/4 Group Choreography (Yang digging, Peiyan pulley, Quanyi wheelbarrow)
    { t0: 14.60, t1: 19.65, p0: [-4.6, 2.45, 5.4], p1: [-3.4, 2.25, 5.1], l0: [-1.1, 0.25, 0.4], l1: [-0.6, 0.15, 0.2], fov0: 50, fov1: 49 },
    // B06: MCU Two-Shot (Yang holding clay shard in pit talking to Peiyan on rim)
    { t0: 19.65, t1: 24.00, p0: [1.32, -0.32, 2.35], p1: [1.02, -0.42, 2.08], l0: [-0.88, -0.82, 0.30], l1: [-0.88, -0.78, 0.28], fov0: 50, fov1: 48 },
    // B07: Tight CU Expression punch on Yang's optimistic grin
    { t0: 24.00, t1: 26.50, p0: [0.60, -0.68, 1.95], p1: [0.45, -0.66, 1.78], l0: [-0.74, -0.86, 0.30], l1: [-0.76, -0.84, 0.30], fov0: 44, fov1: 43 },
    // B08: Dramatic Macro Neck-to-Full-Torso Pullback revealing headless warrior + Yang recoil!
    { t0: 26.50, t1: 32.10, p0: [0.22, -0.55, 1.78], p1: [-0.42, -0.45, 3.15], l0: [-0.12, -0.95, 0.02], l1: [-0.38, -1.06, 0.06], fov0: 48, fov1: 60 },
    // B09: MS Side-Profile Life-Size Scale Comparison (Yang standing right beside statue)
    { t0: 32.10, t1: 34.60, p0: [-0.15, -0.78, 2.65], p1: [0.05, -0.76, 2.50], l0: [-0.08, -1.18, -0.02], l1: [-0.04, -1.18, -0.02], fov0: 52, fov1: 50 },
    // B10: Extreme Macro Insert on gleaming bronze arrowheads in pit soil (cleanly framed!)
    { t0: 34.60, t1: 39.70, p0: [1.38, -1.28, 1.62], p1: [1.08, -1.32, 1.72], l0: [0.34, -2.06, 0.52], l1: [0.30, -2.02, 0.50], fov0: 42, fov1: 40 },
    // B11: Seamless Corridor Flight into Zone B Pit 1 -> Row 1 of Terracotta Warriors + Archaeologists
    { t0: 39.70, t1: 45.10, p0: [6.8, 0.85, 1.55], p1: [9.6, 1.05, 1.8], l0: [14.2, -0.85, -0.5], l1: [14.6, -0.95, -0.8], fov0: 54, fov1: 52 },
    // B12: High Diagonal Glide revealing Row 2, Row 3 & Row 4 stretching deep
    { t0: 45.10, t1: 47.50, p0: [10.8, 2.65, 2.4], p1: [12.4, 2.85, 1.2], l0: [18.5, -1.05, -2.6], l1: [20.2, -1.05, -3.5], fov0: 52, fov1: 52 },
    // B13: MCU Hero Prop Swoop alongside Sculpted Terracotta War Horses & Chariot
    { t0: 47.50, t1: 49.05, p0: [12.8, -0.55, -2.5], p1: [13.5, -0.45, -3.1], l0: [16.2, -1.05, -5.4], l1: [16.8, -1.05, -5.5], fov0: 46, fov1: 45 },
    // B14: Macro Tilt from Warrior's Clay Armor/Face up to Real Gleaming Bronze Halberd Blade
    { t0: 49.05, t1: 53.85, p0: [11.55, -0.82, -0.45], p1: [11.75, -0.05, -0.55], l0: [13.4, -1.02, -1.2], l1: [13.4, -0.02, -1.18], fov0: 41, fov1: 42 },
    // B15: Epic Sweeping Crane Pullback & Rise over entire Terracotta Army & Qin Shi Huang Mausoleum
    { t0: 53.85, t1: 63.50, p0: [11.5, 2.4, 4.6], p1: [8.8, 6.2, 8.6], l0: [19.2, -0.4, -7.5], l1: [20.8, 1.8, -15.5], fov0: 54, fov1: 58 },
  ];

  function evalShot(s, t) {
    const u = clamp((t - s.t0) / Math.max(1e-4, s.t1 - s.t0), 0, 1);
    return {
      p: [lerp(s.p0[0], s.p1[0], u), lerp(s.p0[1], s.p1[1], u), lerp(s.p0[2], s.p1[2], u)],
      l: [lerp(s.l0[0], s.l1[0], u), lerp(s.l0[1], s.l1[1], u), lerp(s.l0[2], s.l1[2], u)],
      fov: lerp(s.fov0, s.fov1, u),
    };
  }

  function evalCamera(t) {
    let idx = SHOTS.length - 1;
    for (let i = 0; i < SHOTS.length; i++) {
      if (t >= SHOTS[i].t0 && t < SHOTS[i].t1) { idx = i; break; }
    }
    const cur = evalShot(SHOTS[idx], t);
    const whipDur = idx === 10 ? 0.50 : 0.38; // Longer 0.50s corridor whip-flight into Pit 1!
    if (idx > 0) {
      const dt = t - SHOTS[idx].t0;
      if (dt < whipDur) {
        const prev = evalShot(SHOTS[idx - 1], SHOTS[idx].t0);
        const w = sstep(dt / whipDur); // 1-arg smootherstep!
        cur.p = [lerp(prev.p[0], cur.p[0], w), lerp(prev.p[1], cur.p[1], w), lerp(prev.p[2], cur.p[2], w)];
        cur.l = [lerp(prev.l[0], cur.l[0], w), lerp(prev.l[1], cur.l[1], w), lerp(prev.l[2], cur.l[2], w)];
        cur.fov = lerp(prev.fov, cur.fov, w);
      }
    }
    // Brief motivated impact shake ONLY on shoulders reveal (3.92s) & headless statue reveal (28.95s)
    const sh1 = kit.shake(t, 3.92, 0.32, 0.055, 42);
    const sh2 = kit.shake(t, 28.95, 0.38, 0.075, 46);
    camera.position.set(cur.p[0] + sh1[0] + sh2[0], cur.p[1] + sh1[1] + sh2[1], cur.p[2] + sh1[2] + sh2[2]);
    camera.lookAt(cur.l[0], cur.l[1], cur.l[2]);
    if (Math.abs(camera.fov - cur.fov) > 0.02) {
      camera.fov = cur.fov;
      camera.updateProjectionMatrix();
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 9. DETERMINISTIC FRAME UPDATE drawAt(t)
  // ═══════════════════════════════════════════════════════════════════════════
  function drawAt(tRaw) {
    const t = clamp(tRaw, 0, DURATION);

    // 1. Evaluate camera first so 2D billboards face camera cleanly
    evalCamera(t);
    const sc = kit.snapShadowCenter([camera.position.x, 0, camera.position.z], [16, 24, 14], 28, 2048);
    lights.key.target.position.set(sc[0], 0, sc[2]);
    lights.key.target.updateMatrixWorld();

    // 2. Living-World Secondary Motion (wind-swaying dry crops, tree canopies, floating dust motes, glinting bronze)
    for (let i = 0; i < dryStalks.length; i++) {
      const ds = dryStalks[i];
      ds.grp.rotation.z = ds.baseZ + Math.sin(t * 2.1 + ds.phase) * 0.055;
    }
    for (let i = 0; i < treeCanopies.length; i++) {
      const tc = treeCanopies[i];
      tc.grp.rotation.z = Math.sin(t * 1.45 + tc.phase) * 0.035;
    }
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.mesh.position.set(
        m.bx + Math.sin(t * m.sp + m.ph) * 0.45,
        m.by + Math.cos(t * m.sp * 0.7 + m.ph) * 0.28,
        m.bz + Math.sin(t * m.sp * 0.5 + m.ph * 1.3) * 0.35
      );
    }
    for (let i = 0; i < clouds.length; i++) {
      clouds[i].grp.position.x = clouds[i].bx + t * clouds[i].sp;
    }
    for (let i = 0; i < markerFlags.length; i++) {
      markerFlags[i].cloth.rotation.y = Math.sin(t * 4.8 + markerFlags[i].ph) * 0.32;
    }
    // Subtle specular shimmer on bronze arrowheads & halberd blades
    matBronze.emissiveIntensity = 0.16 + 0.14 * (0.5 + 0.5 * Math.sin(t * 4.2));

    // 3. Burial Dirt Mound Progression (B01: jar rim only -> B02: shoulders exposed -> B08+: full torso exposed!)
    const shoulderExpose = win(t, 3.65, 4.25);
    const fullExpose = win(t, 26.8, 29.2);
    const dirtY = -0.02 - shoulderExpose * 0.24 - fullExpose * 1.28;
    const dirtScaleY = 1.0 - fullExpose * 0.78;
    burialDirt.position.y = dirtY;
    burialDirt.scale.set(1.0 + fullExpose * 0.18, Math.max(0.18, dirtScaleY), 1.0 + fullExpose * 0.18);

    // Dirt crumble particles during active uncovering (B01, B02, B08)
    const crumbling = (t > 0.3 && t < 4.5) || (t > 27.0 && t < 29.8);
    for (let i = 0; i < crumbs.length; i++) {
      const c = crumbs[i];
      c.mesh.visible = crumbling;
      if (crumbling) {
        const cyc = (t * 1.65 + c.ph) % 1;
        c.mesh.position.set(
          0.35 + c.ox + c.vx * cyc * 0.45,
          -0.75 - cyc * cyc * 1.35,
          -0.15 + c.oz + c.vz * cyc * 0.45
        );
        c.mesh.rotation.set(cyc * 5, cyc * 4, 0);
      }
    }

    // 4. Deterministic Blink Helper
    const blink = (phase) => {
      const cyc = (t + phase) % 3.6;
      return cyc > 3.46 ? Math.sin(((cyc - 3.46) / 0.14) * Math.PI) : 0;
    };

    // 5. Cast Choreography (Continuous Zero-Teleport Paths + Strict Tool Grip Lifecycle)
    // --- YANG ZHIFA ---
    let yAt = [-0.82, -2.18, 0.32];
    let yExpr = 'curious';
    let yLean = 0.08;
    let yTilt = 0.0;
    let yGaze = 0.6;
    let yMouth = 0;
    let yHands = [[-0.24, 0.68], [0.36, 0.72]];
    let yFeet = [[-0.14, 0.018], [0.14, 0.018]];
    let yHipY = 0.64;
    let ySweat = false;
    let yTeeth = false;
    let yExtra = {};
    let shovelMode = 'dig'; // 'dig' | 'rest' | 'hidden'

    if (t < 3.70) {
      // B01: Carefully digging/brushing around jar rim in pit
      const digCyc = Math.sin(t * 4.4);
      yLean = 0.12 + digCyc * 0.06;
      yTilt = -0.05 + digCyc * 0.04;
      yHands = [[0.24 + digCyc * 0.10, 0.66 + digCyc * 0.08], [0.42 + digCyc * 0.14, 0.56 - digCyc * 0.06]];
      yExpr = 'curious';
      yExtra = { eyesL: 'open', eyesR: 'open', browL: [0.118, 0.022], browR: [0.118, -0.022], mouthStyle: 'line' };
      shovelMode = 'dig';
    } else if (t < 7.15) {
      // B02: Shoulders emerge! Yang halts digging immediately, lowers shovel, recoils in shock!
      const rec = win(t, 3.90, 4.30);
      yAt = [lerp(-0.82, -1.04, rec), -2.18, 0.34];
      yLean = lerp(0.10, -0.14, rec);
      yTilt = lerp(-0.04, -0.10, rec);
      yHands = [[-0.30, 0.88 + rec * 0.18], [0.32, 0.84 + rec * 0.18]];
      yExpr = t > 3.92 ? 'shock' : 'curious';
      yMouth = t > 3.92 ? 0.85 : 0;
      shovelMode = 'rest';
    } else if (t < 11.10) {
      // B03: Wide village flashback (Yang standing near village road edge looking across drought field)
      yAt = [-4.6, 0.0, 1.1];
      yLean = 0.02;
      yGaze = -0.4;
      yHands = [[-0.28, 0.62], [0.28, 0.66]];
      yExpr = 'sad';
      shovelMode = 'rest';
    } else if (t < 14.60) {
      // B04: Drought crops — Yang walks gently along parched crop bed edge & wipes sweat from brow
      const w = kit.walkTo(t, 11.2, 13.2, -7.2, -6.1, { freq: 9, bobAmp: 0.045, strideAmp: 0.14 });
      yAt = [w.x, 0.0, 5.45];
      yHipY = 0.64 + w.bob;
      yFeet = [[-0.14 - w.stride, 0.018], [0.14 + w.stride, 0.018]];
      const wipe = pulse(t, 12.6, 13.4, 14.4);
      yHands = [[-0.26, 0.62], [lerp(0.28, 0.10, wipe), lerp(0.64, 1.24, wipe)]];
      yExpr = 'sad';
      ySweat = true;
      shovelMode = 'rest';
    } else if (t < 19.65) {
      // B05: Three days digging — vigorous 4-phase shovel dig in pit!
      yAt = [-0.88, -2.18, 0.32];
      const cyc = (t * 1.15) % 1;
      const swing = cyc < 0.35 ? sstep(cyc / 0.35) : cyc < 0.55 ? 1 - sstep((cyc - 0.35) / 0.2) : 0;
      yLean = -0.06 + swing * 0.22;
      yHipY = 0.64 - swing * 0.06;
      yHands = [[0.20 + swing * 0.14, 0.72 - swing * 0.14], [0.38 + swing * 0.16, 0.58 - swing * 0.16]];
      yExpr = swing > 0.5 ? 'squint' : 'deadpan';
      ySweat = true;
      shovelMode = 'dig';
    } else if (t < 24.00) {
      // B06: Pottery kiln hunch — Yang holds up broken clay shard & talks to Peiyan
      yAt = [-0.88, -2.18, 0.32];
      const talk = Math.abs(Math.sin(t * 7.5)) * 0.55;
      yLean = -0.03;
      yGaze = -0.55;
      yHands = [[-0.32, 0.96 + Math.sin(t * 3.0) * 0.05], [0.22, 0.88]];
      yExpr = 'curious';
      yExtra = { eyesL: 'open', eyesR: 'halflid', browL: [0.148, 0.012], browR: [0.098, -0.022] };
      yMouth = talk * 0.45;
      shovelMode = 'rest';
    } else if (t < 26.50) {
      // B07: Optimistic smile — "Baka raw may maiuwi pa silang banga."
      yAt = [-0.84, -2.18, 0.32];
      yLean = 0.04;
      yTilt = 0.05;
      yGaze = 0.3;
      yHands = [[-0.24, 0.76], [0.34, 0.92 + Math.sin(t * 4.2) * 0.04]];
      yExpr = 'happy';
      yTeeth = true;
      yExtra = { eyesL: 'open', eyesR: 'open', browL: [0.135, -0.015], browR: [0.135, 0.015], mouthStyle: 'smile' };
      yMouth = 0;
      shovelMode = 'rest';
    } else if (t < 32.10) {
      // B08: Headless statue full reveal! Yang recoils back in genuine shock/alarm
      const rec = win(t, 28.85, 29.35);
      yAt = [lerp(-0.76, -0.58, rec), -2.18, 0.25];
      yLean = lerp(0.06, -0.18, rec);
      yTilt = lerp(0.0, -0.12, rec);
      yHands = [[-0.34, lerp(0.72, 1.12, rec)], [0.32, lerp(0.76, 1.08, rec)]];
      yExpr = t > 28.85 ? 'shock' : 'curious';
      if (t > 28.85) yExtra = { eyesL: 'shock', eyesR: 'shock', browL: [0.16, -0.025], browR: [0.16, 0.025], mouthStyle: 'drop' };
      yMouth = t > 28.85 ? 0.92 : 0;
      ySweat = t > 28.85;
      shovelMode = 'rest';
    } else if (t < 34.60) {
      // B09: Life-size side-by-side comparison — Yang stands right beside statue measuring shoulder height
      const stepIn = win(t, 32.15, 32.75);
      yAt = [lerp(-1.16, -0.52, stepIn), -2.18, 0.12];
      yLean = 0.02;
      yGaze = 0.85;
      yHands = [[-0.26, 0.68], [0.42, 1.24]]; // Right hand horizontally comparing shoulder height!
      yExpr = 'shock';
      yExtra = { eyesL: 'shock', eyesR: 'shock', browL: [0.155, -0.02], browR: [0.155, 0.02], mouthStyle: 'drop' };
      shovelMode = 'rest';
    } else if (t < 39.70) {
      // B10: Kneeling/crouching to inspect & lift gleaming bronze arrowhead
      yAt = [-1.15, -2.18, 0.48];
      yHipY = 0.42;
      yLean = 0.16;
      yGaze = 0.75;
      const lift = win(t, 36.2, 37.2);
      yHands = [[-0.22, 0.48], [0.36, lerp(0.26, 0.66, lift)]];
      yExpr = 'curious';
      shovelMode = 'rest';
    } else {
      // B11-B15: Yang stands proudly on Pit 1 observation rim beside the archaeologists watching his discovery!
      const w = kit.walkTo(t, 40.0, 42.5, 9.6, 11.4, { freq: 8, bobAmp: 0.04, strideAmp: 0.12 });
      yAt = [w.x, 0.08, 4.15];
      yHipY = 0.64 + w.bob;
      yFeet = [[-0.14 - w.stride, 0.018], [0.14 + w.stride, 0.018]];
      yLean = 0.03;
      yGaze = 0.65;
      yHands = [[-0.26, 0.64], [0.36, 0.92]];
      yExpr = 'happy';
      shovelMode = 'hidden';
    }

    const yYaw = Math.atan2(camera.position.x - yAt[0], camera.position.z - yAt[2]);
    const yRes = yangZhifa.pose(camera, {
      at: yAt,
      yaw: yYaw,
      hip: [0, yHipY],
      lean: yLean,
      tilt: yTilt,
      gaze: yGaze,
      blink: blink(0.2),
      expression: yExpr,
      mouth: yMouth,
      hands: yHands,
      feet: yFeet,
      sweatDrops: ySweat,
      teethGrin: yTeeth,
      ...yExtra,
    });

    // Strict Shovel Grip Lifecycle (never floats or ghost-swings!)
    if (shovelMode === 'dig') {
      yangShovel.visible = true;
      attachToHand(yangShovel, yAt, yYaw, yRes.hands[1], 0.12);
      yangShovel.rotation.z = 0.65 - yLean * 0.8;
    } else if (shovelMode === 'rest') {
      yangShovel.visible = true;
      // Resting cleanly grounded against pit floor / spoil mound
      yangShovel.position.set(-1.62, -1.78, -0.35);
      yangShovel.rotation.set(0.12, 0.4, 0.35);
    } else {
      yangShovel.visible = false;
    }

    // Clay shard: held in Yang's left hand during B06, physically resting on pit floor otherwise
    if (t >= 19.65 && t < 24.00) {
      attachToHand(clayShard, yAt, yYaw, yRes.hands[0], 0.08);
      clayShard.rotation.z = 0.4;
    } else {
      clayShard.position.set(-0.62, -2.14, 0.65);
      clayShard.rotation.set(0.9, 0.5, 0.2);
    }

    // Hero bronze arrowhead: lifted by Yang during B10, resting in bronze cluster otherwise
    if (t >= 36.0 && t < 39.70) {
      attachToHand(heldArrowhead, yAt, yYaw, yRes.hands[1], 0.09);
      heldArrowhead.rotation.z = 0.3 + Math.sin(t * 2.5) * 0.15;
    } else {
      heldArrowhead.position.set(0.32, -2.14, 0.62);
      heldArrowhead.rotation.set(0.1, 0.9, 0);
    }

    // --- YANG PEIYAN (Co-Digger on rim hauling pulley & reacting in B05-B08) ---
    let pAt = [-1.95, 0.0, 1.85];
    let pExpr = 'deadpan';
    let pLean = 0.04;
    let pHands = [[-0.24, 0.56], [0.24, 0.56]];
    if (t >= 14.60 && t < 19.65) {
      // Hauling tripod pulley rope in B05 using kit.actionPull 4-phase choreography
      const ap = kit.actionPull(t, 14.65, 19.45, -1, { dist: 0.32 });
      const pull = Math.sin(t * 3.8);
      pAt = [-1.45 + ap.puller.dx * 0.35, 0.0, 1.95];
      pLean = ap.puller.lean * 0.45 + pull * 0.06;
      pHands = [[0.24, 0.68 + pull * 0.14], [0.34, 0.52 - pull * 0.14]];
      pExpr = ap.puller.expression;
      // Sync hoist bucket & rope height with Peiyan's pull!
      const bY = 0.25 + (0.5 + 0.5 * Math.sin(t * 1.9)) * 1.35;
      hoistBucket.position.y = bY;
      hoistRope.scale.y = Math.max(0.2, (2.52 - bY) / 2.6);
      hoistRope.position.y = (2.52 + bY) * 0.5;
    } else if (t >= 19.65 && t < 26.50) {
      // Leaning over pit rim listening to Yang Zhifa
      pAt = [-1.75, 0.0, 1.55];
      pLean = 0.14;
      pHands = [[-0.22, 0.50], [0.28, 0.58]];
      pExpr = t > 24.0 ? 'happy' : 'curious';
    } else if (t >= 26.50 && t < 34.60) {
      // Recoiling in shock on rim when headless statue emerges!
      const rec = win(t, 28.9, 29.4);
      pAt = [lerp(-1.75, -2.15, rec), 0.0, 1.75];
      pLean = -0.14 * rec;
      pHands = [[-0.32, 0.86], [0.32, 0.86]];
      pExpr = t > 28.9 ? 'shock' : 'curious';
    } else if (t >= 39.70) {
      pAt = [12.3, 0.08, 4.25];
      pExpr = 'happy';
      pHands = [[-0.24, 0.54], [0.28, 0.72]];
    }
    yangPeiyan.pose(camera, {
      at: pAt,
      lean: pLean,
      gaze: 0.55,
      blink: blink(1.4),
      expression: pExpr,
      hands: pHands,
    });

    // --- YANG QUANYI (Wheelbarrow farmer in B03-B05) ---
    let qAt = [-3.5, 0.0, 1.35];
    let qHands = [[-0.26, 0.56], [0.28, 0.56]];
    let qFeet = [[-0.13, 0.018], [0.13, 0.018]];
    let qHipY = 0.56;
    if (t >= 14.60 && t < 19.65) {
      const push = kit.actionPushProp(t, 14.8, 19.2, -4.4, -2.9, { freq: 10, propOffset: 0.88 });
      qAt = [push.x, 0.0, 2.35];
      qHipY = 0.56 + push.bob;
      qFeet = [[-0.13 - push.stride, 0.018], [0.13 + push.stride, 0.018]];
      qHands = push.hands;
      wheelbarrow.position.set(push.propX, 0.0, 2.35);
      wheelbarrow.rotation.y = Math.PI;
      wheelbarrow.userData.wheel.rotation.z = -(t - 14.8) * 3.5;
    } else if (t >= 39.70) {
      qAt = [13.2, 0.08, 4.35];
    }
    yangQuanyi.pose(camera, {
      at: qAt,
      hip: [0, qHipY],
      lean: t >= 14.6 && t < 19.65 ? 0.14 : 0.02,
      gaze: 0.45,
      blink: blink(2.5),
      expression: t >= 39.7 ? 'happy' : 'deadpan',
      hands: qHands,
      feet: qFeet,
    });

    // --- DR. YUAN (Lead Archaeologist in Pit 1 during B11-B15) ---
    const yuanW = kit.walkTo(t, 39.8, 42.8, 10.9, 11.75, { freq: 8.5, bobAmp: 0.04, strideAmp: 0.13 });
    const yuanAt = [yuanW.x, -2.4, -0.35];
    const yuanYaw = Math.atan2(camera.position.x - yuanAt[0], camera.position.z - yuanAt[2]);
    const yuanRes = drYuan.pose(camera, {
      at: yuanAt,
      yaw: yuanYaw,
      hip: [0, 0.64 + yuanW.bob],
      lean: 0.04,
      gaze: -0.45,
      blink: blink(0.9),
      expression: t > 53.5 ? 'happy' : 'curious',
      hands: [[-0.28, 0.82], [0.34, 0.96 + Math.sin(t * 2.4) * 0.05]],
      feet: [[-0.14 - yuanW.stride, 0.018], [0.14 + yuanW.stride, 0.018]],
    });
    attachToHand(clipboard, yuanAt, yuanYaw, yuanRes.hands[0], 0.09);

    // --- ASST. LIN (Assistant Archaeologist down in Pit 1 vault dusting Row 1 warrior!) ---
    const linAt = [12.75, -2.4, -0.05];
    const linYaw = Math.atan2(camera.position.x - linAt[0], camera.position.z - linAt[2]);
    const brushMotion = Math.sin(t * 5.2) * 0.09;
    const linRes = asstLin.pose(camera, {
      at: linAt,
      yaw: linYaw,
      hip: [0, 0.46],
      lean: 0.08,
      gaze: 0.75,
      blink: blink(2.1),
      expression: 'curious',
      hands: [[-0.22, 0.56], [0.36 + brushMotion, 0.78 + brushMotion * 0.5]],
    });
    attachToHand(archBrush, linAt, linYaw, linRes.hands[1], 0.08);
    archBrush.rotation.z = -0.3 + brushMotion * 2.0;

    // 6. Update 2D Comic Captions & VFX HUD
    drawHUD(t);

    // 7. Render 3D Scene + Orthographic HUD
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  // Expose auditFrame(t) for automated critic occlusion/framing checks
  function auditFrame(t = 0) {
    drawAt(t);
    return kit.auditFrame(scene, camera, [
      { name: 'yang_zhifa', obj: yangZhifa.mesh, height: 1.75 },
      { name: 'yang_peiyan', obj: yangPeiyan.mesh, height: 1.55 },
      { name: 'yang_quanyi', obj: yangQuanyi.mesh, height: 1.65 },
      { name: 'dr_yuan', obj: drYuan.mesh, height: 1.78 },
      { name: 'asst_lin', obj: asstLin.mesh, height: 1.52 },
    ]);
  }

  return {
    duration: DURATION,
    title: 'Ang Lihim ng Terracotta Army (1974)',
    ready: Promise.resolve(),
    renderer,
    drawAt,
    auditFrame,
    BODY_HEAD_Y,
  };
}

createStory.width = 1080;
createStory.height = 1920;
