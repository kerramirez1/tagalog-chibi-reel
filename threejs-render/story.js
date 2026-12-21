// 1961 Goldsboro B-52 Broken Arrow — What If the Last Switch Flipped?
// Vertical 9:16 (1080x1920), 60 fps, 58.0 s — Deterministic Three.js 2D-in-3D Stickman Storytelling
// Strictly follows world_blueprint.json & shot_list.json (Connected 3D World, zero-wobble flying camera).

function createStory(THREE, targetCanvas, reqW, reqH) {
  const T = THREE;
  const kit = stickmanKit(T);
  const {
    mix, ease, smootherstep, backOut, spring, whipMix, shake,
    handWorldPos, placeByHand, gaitPose, tintActorByLight,
    walkTo, actionPull, actionPushProp, actionHandOver,
    patchStableShadows, snapShadowCenter, CHAR_RATIOS,
    pbrWoodTex, pbrBrickTex, pbrCobbleTex, glowLamp, lightShaft,
    EXPR, actor
  } = kit;

  // Deterministic PRNG (zero non-deterministic RNG)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rand = mulberry32(19610124);

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smoothstep = (e0, e1, x) => {
    const u = clamp01((x - e0) / (e1 - e0));
    return u * u * (3 - 2 * u);
  };

  // Renderer & Scene (offscreen WebGL -> composited with 2D comic captions/VFX onto targetCanvas)
  const W = reqW || 1080, H = reqH || 1920;
  const glCanvas = document.createElement('canvas');
  glCanvas.width = W; glCanvas.height = H;
  const renderer = new T.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  if (patchStableShadows) patchStableShadows(renderer);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = T.SRGBColorSpace;

  let outCanvas = targetCanvas;
  if (!outCanvas || outCanvas.tagName !== 'CANVAS') {
    outCanvas = document.createElement('canvas');
    if (targetCanvas) { targetCanvas.innerHTML = ''; targetCanvas.appendChild(outCanvas); }
  }
  outCanvas.width = W;
  outCanvas.height = H;
  const hctx = outCanvas.getContext('2d');
  // Subtle deterministic comic paper grain overlay (pre-baked once)
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 256; grainCanvas.height = 256;
  const gctx = grainCanvas.getContext('2d');
  const gImg = gctx.createImageData(256, 256);
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = rand() > 0.5 ? 255 : 0;
    gImg.data[i] = gImg.data[i + 1] = gImg.data[i + 2] = v;
    gImg.data[i + 3] = 10;
  }
  gctx.putImageData(gImg, 0, 0);
  const grainPattern = hctx.createPattern(grainCanvas, 'repeat');

  const scene = new T.Scene();
  scene.background = new T.Color('#0c1424');
  scene.fog = new T.FogExp2('#0e1729', 0.011);

  const camera = new T.PerspectiveCamera(52, W / H, 0.12, 160);
  camera.position.set(0, 19.5, 4.0);

  // ==================== LIGHTING RIG ====================
  const hemi = new T.HemisphereLight('#92b4eb', '#2e2924', 1.12);
  scene.add(hemi);

  const moonKey = new T.DirectionalLight('#cbe0ff', 1.75);
  moonKey.position.set(-14, 28, 16);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.camera.near = 2;
  moonKey.shadow.camera.far = 75;
  moonKey.shadow.camera.left = -32;
  moonKey.shadow.camera.right = 34;
  moonKey.shadow.camera.top = 26;
  moonKey.shadow.camera.bottom = -16;
  moonKey.shadow.bias = -0.0005;
  scene.add(moonKey);

  const rimLight = new T.DirectionalLight('#ff9d52', 0.65);
  rimLight.position.set(22, 16, -14);
  scene.add(rimLight);

  // Zone-local practical lights
  const farmPorchLight = new T.PointLight('#ffb75e', 3.4, 14, 1.5);
  farmPorchLight.position.set(-8.5, 3.0, -3.0);
  scene.add(farmPorchLight);

  const cockpitAlarmLight = new T.PointLight('#ff2211', 0.0, 9, 1.6);
  cockpitAlarmLight.position.set(0.0, 19.4, 1.6);
  scene.add(cockpitAlarmLight);

  const wingFireLight = new T.PointLight('#ff7711', 0.0, 18, 1.4);
  wingFireLight.position.set(4.5, 18.8, -3.0);
  scene.add(wingFireLight);

  const bayFloodLight = new T.SpotLight('#eef6ff', 4.2, 18, Math.PI / 3.2, 0.45, 1.2);
  bayFloodLight.position.set(12.2, 4.4, -2.2);
  bayFloodLight.target.position.set(10.0, 2.0, -7.5);
  scene.add(bayFloodLight, bayFloodLight.target);

  const bayAlarmLight = new T.PointLight('#ff2211', 0.0, 14, 1.5);
  bayAlarmLight.position.set(10.0, 3.6, -6.2);
  scene.add(bayAlarmLight);

  const warRoomLampL = new T.PointLight('#ffe2a8', 3.6, 14, 1.5);
  warRoomLampL.position.set(22.0, 3.9, -3.2);
  scene.add(warRoomLampL);

  const warRoomLampR = new T.PointLight('#ffe2a8', 3.6, 14, 1.5);
  warRoomLampR.position.set(26.0, 3.9, -3.2);
  scene.add(warRoomLampR);

  const warRoomAlertLight = new T.PointLight('#ff1f1f', 0.0, 18, 1.4);
  warRoomAlertLight.position.set(24.0, 4.4, -7.8);
  scene.add(warRoomAlertLight);

  // ==================== HELPER BUILDERS ====================
  function makeCanvasTex(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function addOutline(mesh, scale = 1.03, color = '#14121b') {
    const om = new T.Mesh(
      mesh.geometry,
      new T.MeshBasicMaterial({ color, side: T.BackSide })
    );
    om.scale.setScalar(scale);
    mesh.add(om);
    return om;
  }

  function makeBox(w, h, d, mat, x, y, z, shadow = true, outline = false) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    if (outline) addOutline(m, 1.025);
    return m;
  }

  // buildHoleWall: real open architectural doorway/window (zero solid wall clipping)
  function buildHoleWall(parent, opts) {
    const {
      axis = 'x', pos = 16.0, spanMin = -10.0, spanMax = 4.0, height = 5.4,
      thickness = 0.35, holeCenter = -3.0, holeW = 2.6, holeH = 3.4, mat, frameMat
    } = opts;
    const g = new T.Group();
    const h0 = holeCenter - holeW / 2;
    const h1 = holeCenter + holeW / 2;
    const leftLen = h0 - spanMin;
    const rightLen = spanMax - h1;
    const topH = height - holeH;

    function seg(len, h, cSpan, cY) {
      const geo = axis === 'x'
        ? new T.BoxGeometry(thickness, h, len)
        : new T.BoxGeometry(len, h, thickness);
      const m = new T.Mesh(geo, mat);
      if (axis === 'x') m.position.set(pos, cY, cSpan);
      else m.position.set(cSpan, cY, pos);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    if (leftLen > 0.05) seg(leftLen, height, spanMin + leftLen / 2, height / 2);
    if (rightLen > 0.05) seg(rightLen, height, h1 + rightLen / 2, height / 2);
    if (topH > 0.05) seg(holeW, topH, holeCenter, holeH + topH / 2);

    if (frameMat) {
      const ft = thickness + 0.12;
      const fw = 0.16;
      const postGeo = axis === 'x'
        ? new T.BoxGeometry(ft, holeH, fw)
        : new T.BoxGeometry(fw, holeH, ft);
      const lintelGeo = axis === 'x'
        ? new T.BoxGeometry(ft, fw, holeW + fw * 2)
        : new T.BoxGeometry(holeW + fw * 2, fw, ft);
      const pL = new T.Mesh(postGeo, frameMat);
      const pR = new T.Mesh(postGeo, frameMat);
      const lintel = new T.Mesh(lintelGeo, frameMat);
      if (axis === 'x') {
        pL.position.set(pos, holeH / 2, h0 - fw / 2);
        pR.position.set(pos, holeH / 2, h1 + fw / 2);
        lintel.position.set(pos, holeH + fw / 2, holeCenter);
      } else {
        pL.position.set(h0 - fw / 2, holeH / 2, pos);
        pR.position.set(h1 + fw / 2, holeH / 2, pos);
        lintel.position.set(holeCenter, holeH + fw / 2, pos);
      }
      g.add(pL, pR, lintel);
    }
    parent.add(g);
    return g;
  }

  function makeSignBoard(text, subtext, w, h, bg = '#1e3c2a', fg = '#f8f5e8', border = '#f2e8cf') {
    const tex = makeCanvasTex(512, Math.round(512 * (h / w)), (ctx, cw, ch) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(8, ch * 0.06);
      ctx.strokeRect(10, 10, cw - 20, ch - 20);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let fs = Math.round(ch * (subtext ? 0.40 : 0.54));
      ctx.font = `900 ${fs}px "Arial Black", Impact, sans-serif`;
      const maxW = cw - 52;
      while (fs > 18 && ctx.measureText(text).width > maxW) {
        fs -= 2;
        ctx.font = `900 ${fs}px "Arial Black", Impact, sans-serif`;
      }
      ctx.fillText(text, cw / 2, subtext ? ch * 0.36 : ch * 0.52, maxW);
      if (subtext) {
        let sfs = Math.round(ch * 0.26);
        ctx.font = `800 ${sfs}px Arial, sans-serif`;
        while (sfs > 14 && ctx.measureText(subtext).width > maxW) {
          sfs -= 2;
          ctx.font = `800 ${sfs}px Arial, sans-serif`;
        }
        ctx.fillStyle = '#ffd56b';
        ctx.fillText(subtext, cw / 2, ch * 0.75, maxW);
      }
    });
    const mat = new T.MeshStandardMaterial({
      map: tex, roughness: 0.55, metalness: 0.1,
      emissive: new T.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.25
    });
    const m = new T.Mesh(new T.BoxGeometry(w, h, 0.09), mat);
    m.castShadow = true;
    return m;
  }

  // ==================== SHARED PBR MATERIALS ====================
  const soilTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#382a1e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2e2217' : '#433223';
      ctx.fillRect(0, i * (h / 24), w, h / 28);
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(90,72,50,0.35)' : 'rgba(20,14,10,0.35)';
      ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 8, 3 + rand() * 5);
    }
  });
  soilTex.wrapS = soilTex.wrapT = T.RepeatWrapping;
  soilTex.repeat.set(8, 5);

  const asphaltTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#26282e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const v = 30 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
      ctx.fillRect(rand() * w, rand() * h, 3, 3);
    }
    // Road edges
    ctx.fillStyle = '#d6d4cc';
    ctx.fillRect(0, 14, w, 6);
    ctx.fillRect(0, h - 20, w, 6);
    // Dashed yellow center line
    ctx.fillStyle = '#e5b83b';
    for (let x = 20; x < w; x += 110) ctx.fillRect(x, h / 2 - 4, 62, 8);
  });
  asphaltTex.wrapS = asphaltTex.wrapT = T.RepeatWrapping;
  asphaltTex.repeat.set(12, 1);

  const steelDeckTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#333a42';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#23282e';
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.fillStyle = '#4c5560';
    for (let x = 10; x < w; x += 64) {
      for (let y = 10; y < h; y += 64) {
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 44, y + 44, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
  steelDeckTex.wrapS = steelDeckTex.wrapT = T.RepeatWrapping;
  steelDeckTex.repeat.set(4, 4);

  const linoTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    const s = 64;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        ctx.fillStyle = ((x / s + y / s) % 2 === 0) ? '#3c4347' : '#2d3337';
        ctx.fillRect(x, y, s, s);
      }
    }
  });
  linoTex.wrapS = linoTex.wrapT = T.RepeatWrapping;
  linoTex.repeat.set(6, 5);

  const barnWoodTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#7e2a23';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? '#72241e' : '#8a3028';
      ctx.fillRect(x, 0, 30, h);
      ctx.fillStyle = '#3c1411';
      ctx.fillRect(x + 30, 0, 2, h);
    }
  });

  const concreteMat = new T.MeshStandardMaterial({ color: '#585c61', roughness: 0.9, metalness: 0.05 });
  const darkMetalMat = new T.MeshStandardMaterial({ color: '#2b3138', roughness: 0.42, metalness: 0.72 });
  const oliveMetalMat = new T.MeshStandardMaterial({ color: '#45513d', roughness: 0.52, metalness: 0.45 });
  const brushedMetalTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#aeb8c2';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = 160 + Math.floor((rand() - 0.5) * 26);
      ctx.fillStyle = `rgb(${v},${v + 6},${v + 12})`;
      ctx.fillRect(0, y, w, 2);
    }
    ctx.strokeStyle = 'rgba(28,34,42,0.45)'; ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // Corner military rivets
    ctx.fillStyle = '#5a636e';
    for (const [rx, ry] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) {
      ctx.beginPath(); ctx.arc(rx, ry, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dce4ec';
      ctx.beginPath(); ctx.arc(rx - 2, ry - 2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a636e';
    }
  });
  const switchBezelTex = makeCanvasTex(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#9aa4ae'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const v = 148 + Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
      ctx.fillRect(0, y, w, 3);
    }
    ctx.strokeStyle = '#20262c'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, w - 12, h - 12);
    // Rivets
    for (const [rx, ry] of [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]]) {
      ctx.fillStyle = '#48505a'; ctx.beginPath(); ctx.arc(rx, ry, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d4dde6'; ctx.beginPath(); ctx.arc(rx - 2, ry - 2, 3, 0, Math.PI * 2); ctx.fill();
    }
    // Engraved SAFE / ARMED stencil markings
    ctx.font = '900 22px Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#b81d14'; ctx.fillText('ARMED', w / 2, 108);
    ctx.fillStyle = '#146e34'; ctx.fillText('SAFE', w / 2, 278);
  });
  const aluminumMat = new T.MeshStandardMaterial({ map: brushedMetalTex, roughness: 0.30, metalness: 0.80 });
  const switchBezelMat = new T.MeshStandardMaterial({ map: switchBezelTex, roughness: 0.36, metalness: 0.74 });
  const brassMat = new T.MeshStandardMaterial({ color: '#cfa144', roughness: 0.34, metalness: 0.85 });
  const copperMat = new T.MeshStandardMaterial({ color: '#b8683a', roughness: 0.32, metalness: 0.86 });
  const woodMat = new T.MeshStandardMaterial({ color: '#6b472b', roughness: 0.85, metalness: 0.04 });
  const whiteTrimMat = new T.MeshStandardMaterial({ color: '#e4dfd2', roughness: 0.72, metalness: 0.05 });
  const redPaintMat = new T.MeshStandardMaterial({ color: '#a82924', roughness: 0.48, metalness: 0.25 });

  // ==================== CONNECTED 3D WORLD GROUND ====================
  // Unified terrain base (X: -32..36, Z: -18..18)
  const worldGround = new T.Mesh(
    new T.PlaneGeometry(72, 40),
    new T.MeshStandardMaterial({ color: '#273022', roughness: 0.95 })
  );
  worldGround.rotation.x = -Math.PI / 2;
  worldGround.position.set(2, -0.02, 0);
  worldGround.receiveShadow = true;
  scene.add(worldGround);

  // Continuous paved county road across entire connected world (Z: 6.5..11.5)
  const countyRoad = new T.Mesh(
    new T.BoxGeometry(66, 0.08, 5.0),
    new T.MeshStandardMaterial({ map: asphaltTex, roughness: 0.86 })
  );
  countyRoad.position.set(2.0, 0.02, 9.0);
  countyRoad.receiveShadow = true;
  scene.add(countyRoad);

  // Continuous concrete recovery apron linking Zone A to Zone C (X: -3.8..16, Z: 2.0..6.2)
  const recoveryApron = new T.Mesh(
    new T.BoxGeometry(19.8, 0.08, 4.2),
    concreteMat
  );
  recoveryApron.position.set(6.1, 0.02, 4.1);
  recoveryApron.receiveShadow = true;
  scene.add(recoveryApron);

  // Sky dome stars & twilight horizon
  const starGeo = new T.BufferGeometry();
  const starPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.42;
    const r = 68;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 6;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
  scene.add(new T.Points(starGeo, new T.PointsMaterial({ color: '#dce8ff', size: 0.35, transparent: true, opacity: 0.78 })));

  // Moon
  const moonMesh = new T.Mesh(
    new T.SphereGeometry(2.2, 24, 24),
    new T.MeshBasicMaterial({ color: '#eef4ff' })
  );
  moonMesh.position.set(-22, 32, -34);
  scene.add(moonMesh);

  // ==================== ZONE A: 1961 GOLDSBORO FARM (X: -24..-4) ====================
  const zoneA = new T.Group();
  scene.add(zoneA);

  // Soil bed (tobacco field: X -23..-4.5, Z -1.2..5.8)
  const tobaccoBed = new T.Mesh(
    new T.BoxGeometry(18.5, 0.06, 7.0),
    new T.MeshStandardMaterial({ map: soilTex, roughness: 0.96 })
  );
  tobaccoBed.position.set(-13.75, 0.01, 2.3);
  tobaccoBed.receiveShadow = true;
  zoneA.add(tobaccoBed);

  // Red Timber Barn (X: -21..-13, Z: -8..-2) with real buildHoleWall front opening
  const barnMat = new T.MeshStandardMaterial({ map: barnWoodTex, roughness: 0.82 });
  const barnFloor = makeBox(8.0, 0.1, 6.0, woodMat, -17.0, 0.05, -5.0, false);
  zoneA.add(barnFloor);
  zoneA.add(makeBox(8.0, 4.2, 0.28, barnMat, -17.0, 2.1, -8.0)); // back wall
  zoneA.add(makeBox(0.28, 4.2, 6.0, barnMat, -21.0, 2.1, -5.0)); // left wall
  zoneA.add(makeBox(0.28, 4.2, 6.0, barnMat, -13.0, 2.1, -5.0)); // right wall
  buildHoleWall(zoneA, {
    axis: 'z', pos: -2.0, spanMin: -21.0, spanMax: -13.0, height: 4.2,
    thickness: 0.28, holeCenter: -17.0, holeW: 2.4, holeH: 3.0, mat: barnMat, frameMat: whiteTrimMat
  });
  // Pitched barn roof
  const roofMat = new T.MeshStandardMaterial({ color: '#4c5259', roughness: 0.58, metalness: 0.42 });
  const roofL = makeBox(4.7, 0.18, 6.6, roofMat, -19.0, 5.15, -5.0);
  roofL.rotation.z = 0.44;
  const roofR = makeBox(4.7, 0.18, 6.6, roofMat, -15.0, 5.15, -5.0);
  roofR.rotation.z = -0.44;
  zoneA.add(roofL, roofR);
  // Barn gable triangles & loft window
  const gableGeo = new T.ConeGeometry(4.2, 2.1, 4);
  const gable = new T.Mesh(gableGeo, barnMat);
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(1.36, 1.0, 0.08);
  gable.position.set(-17.0, 5.2, -2.02);
  zoneA.add(gable);
  zoneA.add(makeBox(1.1, 1.1, 0.14, whiteTrimMat, -17.0, 4.7, -1.94, false));

  // 1961 Farmhouse with Porch (X: -11.5..-5.5, Z: -7.5..-3.5)
  const houseWallMat = new T.MeshStandardMaterial({ color: '#d8d0be', roughness: 0.82 });
  const porchFloor = makeBox(6.0, 0.22, 1.6, woodMat, -8.5, 0.11, -3.5, false);
  zoneA.add(porchFloor);
  zoneA.add(makeBox(6.0, 3.4, 3.2, houseWallMat, -8.5, 1.7, -5.9));
  const houseRoof = new T.Mesh(new T.ConeGeometry(4.6, 1.8, 4), roofMat);
  houseRoof.rotation.y = Math.PI / 4;
  houseRoof.scale.set(1.12, 1.0, 0.85);
  houseRoof.position.set(-8.5, 4.3, -5.5);
  houseRoof.castShadow = true;
  zoneA.add(houseRoof);
  // Porch posts & warm lit windows
  for (const px of [-11.3, -9.4, -7.6, -5.7]) {
    zoneA.add(makeBox(0.14, 2.7, 0.14, whiteTrimMat, px, 1.5, -2.85));
  }
  zoneA.add(makeBox(6.2, 0.16, 1.8, roofMat, -8.5, 2.9, -3.5));
  const winGlowMat = new T.MeshStandardMaterial({ color: '#ffd984', emissive: '#ffaa33', emissiveIntensity: 1.4 });
  zoneA.add(makeBox(1.1, 1.1, 0.12, winGlowMat, -10.1, 1.8, -4.28, false));
  zoneA.add(makeBox(1.1, 1.1, 0.12, winGlowMat, -6.9, 1.8, -4.28, false));
  // Porch lantern
  const porchGlobe = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), new T.MeshBasicMaterial({ color: '#ffdf9e' }));
  porchGlobe.position.set(-8.5, 2.75, -2.95);
  zoneA.add(porchGlobe);

  // 1961 Red Pickup Truck parked cleanly on paved county road (Z = 8.4)
  const pickup = new T.Group();
  pickup.position.set(-15.5, 0.06, 8.4);
  pickup.add(makeBox(3.8, 0.65, 1.65, redPaintMat, 0, 0.72, 0, true, true));
  pickup.add(makeBox(1.55, 0.72, 1.52, redPaintMat, -0.35, 1.38, 0, true, true));
  const glassMat = new T.MeshStandardMaterial({ color: '#8ab4d6', roughness: 0.15, metalness: 0.6 });
  pickup.add(makeBox(1.6, 0.52, 1.38, glassMat, -0.35, 1.42, 0, false));
  pickup.add(makeBox(1.8, 0.12, 1.5, darkMetalMat, 0.9, 1.04, 0, false));
  const tireGeo = new T.CylinderGeometry(0.36, 0.36, 0.24, 16);
  tireGeo.rotateX(Math.PI / 2);
  const tireMat = new T.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.9 });
  for (const [wx, wz] of [[-1.2, 0.82], [-1.2, -0.82], [1.15, 0.82], [1.15, -0.82]]) {
    const tMesh = new T.Mesh(tireGeo, tireMat);
    tMesh.position.set(wx, 0.38, wz);
    tMesh.castShadow = true;
    pickup.add(tMesh);
  }
  // Headlights
  const hlMat = new T.MeshBasicMaterial({ color: '#fff3c4' });
  pickup.add(makeBox(0.08, 0.18, 0.22, hlMat, -1.92, 0.78, 0.55, false));
  pickup.add(makeBox(0.08, 0.18, 0.22, hlMat, -1.92, 0.78, -0.55, false));
  zoneA.add(pickup);

  // Green Farm Tractor on soil bed
  const tractor = new T.Group();
  tractor.position.set(-19.4, 0.04, 0.8);
  tractor.rotation.y = 0.35;
  const tractorMat = new T.MeshStandardMaterial({ color: '#2b6e34', roughness: 0.5, metalness: 0.3 });
  tractor.add(makeBox(1.9, 0.7, 0.95, tractorMat, 0, 0.75, 0, true, true));
  tractor.add(makeBox(0.55, 0.55, 0.7, darkMetalMat, -0.6, 1.35, 0, false));
  const bigWheel = new T.CylinderGeometry(0.52, 0.52, 0.28, 16); bigWheel.rotateX(Math.PI / 2);
  for (const wz of [0.58, -0.58]) {
    const w = new T.Mesh(bigWheel, tireMat); w.position.set(-0.55, 0.52, wz); tractor.add(w);
    const wf = new T.Mesh(tireGeo, tireMat); wf.scale.setScalar(0.72); wf.position.set(0.75, 0.28, wz * 0.85); tractor.add(wf);
  }
  zoneA.add(tractor);

  // Split-rail wooden fence along south edge of tobacco field (Z = 5.65, well clear of road Z=6.5)
  for (let fx = -22.5; fx <= -5.5; fx += 2.4) {
    if (Math.abs(fx + 12.5) < 1.5) continue; // clear around GOLDSBORO sign
    zoneA.add(makeBox(0.14, 1.15, 0.14, woodMat, fx, 0.58, 5.65));
    if (fx + 2.4 <= -5.5 && Math.abs(fx + 1.2 + 12.5) > 1.3) {
      zoneA.add(makeBox(2.4, 0.1, 0.08, woodMat, fx + 1.2, 0.92, 5.65));
      zoneA.add(makeBox(2.4, 0.1, 0.08, woodMat, fx + 1.2, 0.48, 5.65));
    }
  }

  // Reserved Signs in Zone A: GOLDSBORO, NC + JAN 1961 (exact blueprint coordinates, 100% clear)
  const signPostL = makeBox(0.12, 2.5, 0.12, woodMat, -13.25, 1.25, 5.06);
  const signPostR = makeBox(0.12, 2.5, 0.12, woodMat, -11.75, 1.25, 5.06);
  const signGoldsboro = makeSignBoard('GOLDSBORO, NC', null, 2.15, 0.78, '#19452c', '#f8f6eb', '#f0e7ce');
  signGoldsboro.position.set(-12.5, 2.2, 5.2);
  const signJan1961 = makeSignBoard('JAN 1961', null, 1.75, 0.52, '#5a221c', '#ffe27a', '#f2cf78');
  signJan1961.position.set(-12.5, 1.35, 5.2);
  zoneA.add(signPostL, signPostR, signGoldsboro, signJan1961);

  // Metal Windmill Tower with spinning rotor
  const windmill = new T.Group();
  windmill.position.set(-6.0, 0, -1.0);
  for (const [lx, lz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.04, 0.06, 6.2, 8), darkMetalMat);
    leg.position.set(lx * 0.65, 3.1, lz * 0.65);
    leg.rotation.z = lx > 0 ? 0.08 : -0.08;
    leg.rotation.x = lz > 0 ? -0.08 : 0.08;
    windmill.add(leg);
  }
  const windmillRotor = new T.Group();
  windmillRotor.position.set(0, 6.0, 0.35);
  for (let i = 0; i < 8; i++) {
    const blade = makeBox(0.18, 1.15, 0.04, aluminumMat, 0, 0.62, 0, false);
    const holder = new T.Group();
    holder.rotation.z = (i / 8) * Math.PI * 2;
    holder.add(blade);
    windmillRotor.add(holder);
  }
  windmill.add(windmillRotor);
  zoneA.add(windmill);

  // Hay bales, water trough, mailbox, utility poles, muddy impact crater rim
  const hayMat = new T.MeshStandardMaterial({ color: '#c49b46', roughness: 0.92 });
  zoneA.add(makeBox(1.2, 0.72, 0.85, hayMat, -14.2, 0.36, -0.4));
  zoneA.add(makeBox(1.15, 0.72, 0.85, hayMat, -15.5, 0.36, -0.6));
  zoneA.add(makeBox(1.1, 0.68, 0.8, hayMat, -14.8, 1.05, -0.5));
  zoneA.add(makeBox(1.8, 0.55, 0.75, woodMat, -11.4, 0.28, -0.8)); // water trough
  zoneA.add(makeBox(0.1, 1.15, 0.1, woodMat, -6.2, 0.58, 6.1)); // mailbox post
  zoneA.add(makeBox(0.45, 0.28, 0.26, aluminumMat, -6.2, 1.2, 6.1)); // mailbox
  // Utility poles along north edge of road (Z = 6.2, off asphalt)
  for (const ux of [-22.5, -3.8, 2.5]) {
    zoneA.add(makeBox(0.18, 6.4, 0.18, woodMat, ux, 3.2, 6.2));
    zoneA.add(makeBox(1.4, 0.12, 0.12, woodMat, ux, 5.9, 6.2));
  }
  // Muddy impact crater rim in field (X = -13.5, Z = 2.0)
  const crater = new T.Mesh(
    new T.TorusGeometry(1.45, 0.32, 10, 24),
    new T.MeshStandardMaterial({ color: '#2b1e14', roughness: 0.98 })
  );
  crater.rotation.x = Math.PI / 2;
  crater.position.set(-13.5, 0.08, 2.0);
  zoneA.add(crater);

  // Pine trees STRICTLY inside pine_tree_grove_north (X: -23.5..-5.0, Z: -11.5..-8.8)
  const foliageMat = new T.MeshStandardMaterial({ color: '#1c3b24', roughness: 0.88 });
  const pineCoords = [
    [-22.5, -10.4, 1.2], [-20.0, -9.8, 1.05], [-17.5, -10.8, 1.3],
    [-14.6, -10.0, 1.15], [-11.8, -10.6, 1.25], [-8.8, -9.9, 1.0], [-6.2, -10.5, 1.18]
  ];
  for (const [px, pz, sc] of pineCoords) {
    const tree = new T.Group();
    tree.position.set(px, 0, pz);
    tree.add(makeBox(0.32 * sc, 2.0 * sc, 0.32 * sc, woodMat, 0, 1.0 * sc, 0));
    for (let k = 0; k < 3; k++) {
      const cone = new T.Mesh(new T.ConeGeometry((1.45 - k * 0.32) * sc, 2.1 * sc, 7), foliageMat);
      cone.position.y = (2.2 + k * 1.15) * sc;
      cone.castShadow = true;
      tree.add(cone);
    }
    zoneA.add(tree);
  }

  // Instanced grass tufts STRICTLY inside tobacco_soil_field (X: -22.2..-5.2, Z: -0.4..4.9) — ZERO on road/indoor!
  const grassCount = 260;
  const grassGeo = new T.ConeGeometry(0.06, 0.32, 4);
  grassGeo.translate(0, 0.16, 0);
  const grassMat = new T.MeshStandardMaterial({ color: '#3b572d', roughness: 0.9 });
  const grassInst = new T.InstancedMesh(grassGeo, grassMat, grassCount);
  const dummy = new T.Object3D();
  for (let i = 0; i < grassCount; i++) {
    const gx = lerp(-22.0, -5.4, rand());
    const gz = lerp(-0.3, 4.8, rand());
    dummy.position.set(gx, 0.03, gz);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI, (rand() - 0.5) * 0.25);
    dummy.scale.setScalar(0.75 + rand() * 0.65);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  zoneA.add(grassInst);

  // ==================== ZONE B: HIGH-ALTITUDE B-52 AIRSPACE (Y: 14..24) ====================
  const zoneB = new T.Group();
  scene.add(zoneB);

  // Volumetric storm cloud deck (Y: 13.8..16.2)
  const cloudMat = new T.MeshStandardMaterial({ color: '#364663', roughness: 0.96, transparent: true, opacity: 0.86 });
  const clouds = [];
  for (let i = 0; i < 34; i++) {
    const c = new T.Mesh(new T.DodecahedronGeometry(1.4 + rand() * 1.9, 1), cloudMat);
    const cx = lerp(-16, 18, rand());
    const cy = lerp(12.2, 14.2, rand());
    const cz = lerp(-12, 8, rand());
    c.position.set(cx, cy, cz);
    c.scale.set(1.8, 0.58, 1.3);
    c.userData = { baseX: cx, speed: 0.35 + rand() * 0.45 };
    zoneB.add(c);
    clouds.push(c);
  }

  // B-52 Stratofortress Assembly (center at X=0, Y=18.5, Z=-3.0)
  const b52 = new T.Group();
  b52.position.set(0, 18.5, -3.0);
  zoneB.add(b52);

  // Fuselage
  const fuselage = new T.Mesh(new T.CylinderGeometry(0.95, 0.82, 11.5, 18), aluminumMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  addOutline(fuselage, 1.02);
  b52.add(fuselage);

  // Nose radome
  const nose = new T.Mesh(new T.SphereGeometry(0.95, 16, 16), darkMetalMat);
  nose.scale.set(1, 1, 1.65);
  nose.position.set(0, 0, 5.7);
  b52.add(nose);

  // Tall vertical tail stabilizer
  const tailFin = makeBox(0.18, 3.1, 2.4, aluminumMat, 0, 1.9, -4.6, true, true);
  tailFin.rotation.x = -0.22;
  b52.add(tailFin);
  const hStab = makeBox(5.6, 0.14, 1.4, aluminumMat, 0, 0.25, -4.9);
  b52.add(hStab);

  // Swept Left Wing + 4 twin jet pods
  const leftWing = new T.Group();
  const lwBlade = makeBox(7.8, 0.22, 2.2, aluminumMat, -4.2, 0.15, -0.4, true, true);
  lwBlade.rotation.y = 0.32;
  leftWing.add(lwBlade);
  for (const ex of [-2.8, -5.2]) {
    const pod = new T.Mesh(new T.CylinderGeometry(0.32, 0.28, 1.9, 12), darkMetalMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(ex, -0.42, -0.1 + ex * 0.25);
    leftWing.add(pod);
  }
  b52.add(leftWing);

  // Shearing Right Wing (animates tearing off at t >= 11.15s!)
  const rightWing = new T.Group();
  rightWing.position.set(0.85, 0.15, 0.2);
  const rwBlade = makeBox(7.8, 0.22, 2.2, aluminumMat, 3.5, 0, -0.6, true, true);
  rwBlade.rotation.y = -0.32;
  rightWing.add(rwBlade);
  for (const ex of [2.1, 4.5]) {
    const pod = new T.Mesh(new T.CylinderGeometry(0.32, 0.28, 1.9, 12), darkMetalMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(ex, -0.55, -0.3 - ex * 0.25);
    rightWing.add(pod);
  }
  b52.add(rightWing);

  // Fire & spark burst at right wing root
  const wingFireGroup = new T.Group();
  wingFireGroup.position.set(1.2, 0.15, 0.1);
  const fireMats = [
    new T.MeshBasicMaterial({ color: '#ffdd44' }),
    new T.MeshBasicMaterial({ color: '#ff6a14' }),
    new T.MeshBasicMaterial({ color: '#40454d', transparent: true, opacity: 0.78 })
  ];
  const firePuffs = [];
  for (let i = 0; i < 16; i++) {
    const p = new T.Mesh(new T.DodecahedronGeometry(0.32 + rand() * 0.38, 0), fireMats[i % 3]);
    p.userData = { vx: 0.8 + rand() * 2.4, vy: (rand() - 0.3) * 1.4, vz: -1.6 - rand() * 2.2, ph: rand() };
    wingFireGroup.add(p);
    firePuffs.push(p);
  }
  b52.add(wingFireGroup);

  // Cutaway Cockpit interior (visible in Beat 5 MCU: X=-0.8..+0.8, Y=18.2, Z=-2.6)
  const cockpitGroup = new T.Group();
  cockpitGroup.position.set(0, 18.2, 1.2);
  zoneB.add(cockpitGroup);
  cockpitGroup.add(makeBox(3.4, 0.18, 2.4, darkMetalMat, 0, -0.05, 0, false)); // cockpit floor
  cockpitGroup.add(makeBox(3.4, 2.4, 0.18, darkMetalMat, 0, 1.15, -1.15, false)); // back bulkhead
  // Glowing instrument console
  const instTex = makeCanvasTex(512, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1b2026'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const cx = 36 + i * 62;
      ctx.strokeStyle = '#6fe8a2'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, 68, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = i % 3 === 0 ? '#ff3322' : '#ffbf33';
      ctx.beginPath(); ctx.arc(cx, 138, 12, 0, Math.PI * 2); ctx.fill();
    }
  });
  const consoleBox = makeBox(3.0, 0.58, 0.50, new T.MeshStandardMaterial({ map: instTex, emissiveMap: instTex, emissive: '#ffffff', emissiveIntensity: 0.55 }), 0, 0.32, 0.88, false);
  cockpitGroup.add(consoleBox);
  // Pilot yoke & red alarm beacon
  const pilotYoke = makeBox(0.68, 0.10, 0.10, darkMetalMat, -0.68, 0.68, 0.62, false);
  cockpitGroup.add(pilotYoke);
  const cockpitBeacon = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), new T.MeshBasicMaterial({ color: '#ff2211' }));
  cockpitBeacon.position.set(0, 2.1, -0.85);
  cockpitGroup.add(cockpitBeacon);

  // Bomb bay doors
  const bayDoorL = makeBox(0.12, 0.72, 3.6, aluminumMat, -0.78, -0.88, 0.5);
  const bayDoorR = makeBox(0.12, 0.72, 3.6, aluminumMat, 0.78, -0.88, 0.5);
  b52.add(bayDoorL, bayDoorR);

  // Sculpted 3D Mark 39 Hydrogen Bomb builder
  function buildMark39Bomb() {
    const g = new T.Group();
    const body = new T.Mesh(new T.CylinderGeometry(0.38, 0.36, 2.6, 20), aluminumMat);
    body.castShadow = true;
    addOutline(body, 1.035);
    g.add(body);
    // Yellow-black nuclear warning bands
    const bandMat = new T.MeshStandardMaterial({ color: '#e8b923', roughness: 0.42, metalness: 0.25 });
    const band1 = new T.Mesh(new T.CylinderGeometry(0.392, 0.392, 0.24, 20), bandMat);
    band1.position.y = 0.65;
    const band2 = new T.Mesh(new T.CylinderGeometry(0.392, 0.392, 0.20, 20), darkMetalMat);
    band2.position.y = 0.38;
    g.add(band1, band2);
    // Nose cone
    const noseCone = new T.Mesh(new T.ConeGeometry(0.38, 0.82, 20), oliveMetalMat);
    noseCone.position.y = -1.71;
    noseCone.rotation.x = Math.PI;
    addOutline(noseCone, 1.035);
    g.add(noseCone);
    // Tail collar & 4 cruciform stabilizing fins
    const tailCollar = new T.Mesh(new T.CylinderGeometry(0.36, 0.24, 0.58, 16), oliveMetalMat);
    tailCollar.position.y = 1.56;
    g.add(tailCollar);
    for (let i = 0; i < 4; i++) {
      const fin = makeBox(0.06, 0.72, 0.52, oliveMetalMat, 0, 1.62, 0.34, true, true);
      const fh = new T.Group();
      fh.rotation.y = (i * Math.PI) / 2;
      fh.add(fin);
      g.add(fh);
    }
    return g;
  }

  const bombAlpha = buildMark39Bomb();
  const bombBeta = buildMark39Bomb();
  scene.add(bombAlpha, bombBeta);

  // Orange-and-white Parachute canopy attached to bombAlpha (deploys at t >= 30.15s)
  const chuteGroup = new T.Group();
  const chuteTex = makeCanvasTex(512, 256, (ctx, w, h) => {
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f05a1e' : '#f5f2e8';
      ctx.fillRect((i * w) / 12, 0, w / 12 + 1, h);
    }
  });
  const canopy = new T.Mesh(
    new T.SphereGeometry(2.4, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    new T.MeshStandardMaterial({ map: chuteTex, side: T.DoubleSide, roughness: 0.78 })
  );
  canopy.position.y = 3.2;
  chuteGroup.add(canopy);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const cord = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 3.4, 6), whiteTrimMat);
    cord.position.set(Math.cos(ang) * 1.05, 1.85, Math.sin(ang) * 1.05);
    cord.rotation.z = -Math.cos(ang) * 0.56;
    cord.rotation.x = Math.sin(ang) * 0.56;
    chuteGroup.add(cord);
  }
  chuteGroup.position.set(0, 1.9, 0);
  bombAlpha.add(chuteGroup);

  // 200x HIROSHIMA Visual Scale Rig (Beat 7: stacked vertically for 9:16 portrait clarity, clear of B-52!)
  const scaleRig = new T.Group();
  scaleRig.position.set(9.0, 19.2, 1.5);
  zoneB.add(scaleRig);
  const hiroOrb = new T.Mesh(
    new T.SphereGeometry(0.22, 20, 20),
    new T.MeshBasicMaterial({ color: '#ffe078' })
  );
  hiroOrb.position.set(-0.95, -1.35, 0.2);
  const hiroLabel = makeSignBoard('1x HIROSHIMA', null, 1.55, 0.42, '#2b241d', '#ffe17a', '#ffba42');
  hiroLabel.position.set(0.35, -1.35, 0.2);

  const mk39Orb = new T.Mesh(
    new T.SphereGeometry(1.38, 28, 28),
    new T.MeshStandardMaterial({ color: '#ff521a', emissive: '#ff3b0a', emissiveIntensity: 1.55, roughness: 0.35 })
  );
  mk39Orb.position.set(0.0, 0.45, -0.1);
  const mk39Halo = new T.Mesh(
    new T.SphereGeometry(1.62, 24, 24),
    new T.MeshBasicMaterial({ color: '#ff8a24', transparent: true, opacity: 0.24 })
  );
  mk39Halo.position.copy(mk39Orb.position);
  const sign200x = makeSignBoard('200x HIROSHIMA', '4 MEGATON MARK 39', 2.65, 0.78, '#4a1210', '#ffffff', '#ff642e');
  sign200x.position.set(0.0, 2.55, 0.25);
  scaleRig.add(hiroOrb, hiroLabel, mk39Orb, mk39Halo, sign200x);

  // ==================== ZONE C: MARK 39 WARHEAD SWITCH BAY (X: 4..16) ====================
  const zoneC = new T.Group();
  scene.add(zoneC);

  // Steel floor deck (X: 4.5..15.5, Z: -9.5..1.5) — ZERO grass!
  const bayFloor = new T.Mesh(
    new T.BoxGeometry(11.0, 0.14, 11.0),
    new T.MeshStandardMaterial({ map: steelDeckTex, roughness: 0.52, metalness: 0.65 })
  );
  bayFloor.position.set(10.0, 0.07, -4.0);
  bayFloor.receiveShadow = true;
  zoneC.add(bayFloor);

  // Cutaway cylindrical steel ribs & riveted olive bulkhead (Z = -7.8)
  zoneC.add(makeBox(11.0, 5.2, 0.35, oliveMetalMat, 10.0, 2.6, -8.1));
  for (const rx of [5.0, 7.2, 12.8, 15.0]) {
    const rib = new T.Mesh(new T.TorusGeometry(4.8, 0.18, 10, 24, Math.PI), darkMetalMat);
    rib.position.set(rx, 0.2, -4.0);
    rib.rotation.y = Math.PI / 2;
    zoneC.add(rib);
  }

  // Header sign: MK-39 ARMING PANEL (reserved rect: [10.0, 3.65, -7.8])
  const signArming = makeSignBoard('MK-39 ARMING PANEL', null, 4.2, 0.65, '#1d242b', '#ffd54a', '#e8a838');
  signArming.position.set(10.0, 3.65, -7.8);
  zoneC.add(signArming);

  // Recessed steel switch chassis (X: 7.4..12.6, Y: 1.5..3.1, Z: -7.8)
  zoneC.add(makeBox(5.2, 1.75, 0.38, darkMetalMat, 10.0, 2.32, -7.85, true, true));

  // 4 Hero Safety Switches (SW-1, SW-2, SW-3, SW-4)
  const switches = [];
  const swX = [8.35, 9.45, 10.55, 11.65];
  const swNames = ['SW-1 BARO', 'SW-2 TIMER', 'SW-3 IMPACT', 'SW-4 LOW-VOLT'];
  for (let i = 0; i < 4; i++) {
    const swGroup = new T.Group();
    swGroup.position.set(swX[i], 2.38, -7.64);
    // Bezel plate with rivets & engraved SAFE/ARMED markings
    swGroup.add(makeBox(0.86, 1.25, 0.12, switchBezelMat, 0, 0, 0, false, true));
    // Recessed socket & hex collar nut
    swGroup.add(makeBox(0.30, 0.38, 0.14, darkMetalMat, 0, 0.02, 0.04, false));
    const hexNut = new T.Mesh(new T.CylinderGeometry(0.11, 0.12, 0.08, 6), brassMat);
    hexNut.rotation.x = Math.PI / 2; hexNut.position.set(0, 0.02, 0.10);
    swGroup.add(hexNut);
    // Metallic LED bezel ring
    const ledRing = new T.Mesh(new T.TorusGeometry(0.125, 0.024, 10, 18), darkMetalMat);
    ledRing.position.set(0, 0.46, 0.10);
    swGroup.add(ledRing);
    // Pivotable chrome toggle lever
    const leverPivot = new T.Group();
    leverPivot.position.set(0, 0.02, 0.12);
    const stem = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 0.44, 12), aluminumMat);
    stem.rotation.x = Math.PI / 2;
    stem.position.z = 0.22;
    const tip = new T.Mesh(new T.SphereGeometry(0.085, 14, 14), i === 3 ? brassMat : aluminumMat);
    tip.position.z = 0.44;
    leverPivot.add(stem, tip);
    swGroup.add(leverPivot);

    // Status LED lamp (Green SAFE vs Red ARMED)
    const ledMat = new T.MeshStandardMaterial({ color: '#22e56b', emissive: '#22e56b', emissiveIntensity: 1.6 });
    const led = new T.Mesh(new T.SphereGeometry(0.11, 14, 14), ledMat);
    led.position.set(0, 0.46, 0.1);
    swGroup.add(led);

    // Crisp switch label
    const lbl = makeSignBoard(swNames[i], null, 0.84, 0.26, '#14181d', '#ffffff', i === 3 ? '#ffcb47' : '#8a95a5');
    lbl.position.set(0, -0.46, 0.06);
    swGroup.add(lbl);

    zoneC.add(swGroup);
    switches.push({ group: swGroup, pivot: leverPivot, ledMat, isHero: i === 3 });
  }

  // SW-4 Spark Burst (triggers at t=45.25s What-If flip)
  const sw4Sparks = new T.Group();
  sw4Sparks.position.set(11.65, 2.42, -7.25);
  const sparkMat = new T.MeshBasicMaterial({ color: '#fff08a' });
  const sparkLines = [];
  for (let i = 0; i < 14; i++) {
    const sp = new T.Mesh(new T.BoxGeometry(0.04, 0.45, 0.04), i % 2 === 0 ? sparkMat : new T.MeshBasicMaterial({ color: '#ff4422' }));
    const ang = (i / 14) * Math.PI * 2;
    sp.userData = { dx: Math.cos(ang), dy: Math.sin(ang), sp: 1.8 + rand() * 1.4 };
    sw4Sparks.add(sp);
    sparkLines.push(sp);
  }
  zoneC.add(sw4Sparks);

  // High-Voltage Capacitor Bank & Copper Busbars (X: 5.5..7.2, Z: -7.5)
  const capGroup = new T.Group();
  capGroup.position.set(6.2, 1.5, -7.5);
  for (let c = 0; c < 3; c++) {
    const cyl = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 1.55, 16), copperMat);
    cyl.position.set((c - 1) * 0.72, 0, 0);
    addOutline(cyl, 1.03);
    capGroup.add(cyl);
    const topCap = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.22, 12), aluminumMat);
    topCap.position.set((c - 1) * 0.72, 0.88, 0);
    capGroup.add(topCap);
  }
  // Copper busbar linking capacitors to switch panel
  capGroup.add(makeBox(2.4, 0.1, 0.12, copperMat, 1.1, 0.92, 0));
  // Electric blue-white arc bolts (animate in Beat 11)
  const arcMat = new T.MeshBasicMaterial({ color: '#6be5ff' });
  const electricArcs = [];
  for (let a = 0; a < 5; a++) {
    const arc = makeBox(0.65, 0.055, 0.055, arcMat, -0.36 + a * 0.36, 1.02 + (a % 2) * 0.12, 0.15, false);
    capGroup.add(arc);
    electricArcs.push(arc);
  }
  zoneC.add(capGroup);

  // Analog Voltmeter Gauge with animated needle (X: 13.7, Y: 2.35, Z: -7.65)
  const voltGroup = new T.Group();
  voltGroup.position.set(13.7, 2.35, -7.65);
  const voltFaceTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f2ede0';
    ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b1d22'; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = '#d4261c'; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.arc(128, 128, 92, -0.5, 0.4); ctx.stroke();
    ctx.fillStyle = '#1b1d22'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
    ctx.fillText('VOLTS', 128, 185);
  });
  const voltDial = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.14, 24), new T.MeshStandardMaterial({ map: voltFaceTex, roughness: 0.4 }));
  voltDial.rotation.x = Math.PI / 2;
  voltGroup.add(voltDial);
  const voltNeedlePivot = new T.Group();
  voltNeedlePivot.position.set(0, 0, 0.1);
  const vNeedle = makeBox(0.05, 0.42, 0.03, redPaintMat, 0, 0.18, 0, false);
  voltNeedlePivot.add(vNeedle);
  voltGroup.add(voltNeedlePivot);
  zoneC.add(voltGroup);

  // Rotating Brass Interlock Gears (X: 13.7, Y: 1.05, Z: -7.65)
  const gears = [];
  for (let g = 0; g < 2; g++) {
    const gear = new T.Group();
    gear.position.set(13.3 + g * 0.78, 1.05 + g * 0.18, -7.62);
    const disc = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.12, 16), brassMat);
    disc.rotation.x = Math.PI / 2;
    gear.add(disc);
    for (let t = 0; t < 8; t++) {
      const tooth = makeBox(0.12, 0.14, 0.12, brassMat, Math.cos((t / 8) * Math.PI * 2) * 0.4, Math.sin((t / 8) * Math.PI * 2) * 0.4, 0, false);
      tooth.rotation.z = (t / 8) * Math.PI * 2;
      gear.add(tooth);
    }
    zoneC.add(gear);
    gears.push(gear);
  }

  // EOD Floodlight Tripod, Yellow Hazard Barricade, USAF Recovery Toolbox
  const tripod = new T.Group();
  tripod.position.set(12.6, 0.14, -2.0);
  tripod.add(new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.3, 8), darkMetalMat).translateY(1.15));
  tripod.add(makeBox(0.65, 0.42, 0.32, new T.MeshBasicMaterial({ color: '#eef7ff' }), 0, 2.35, 0, false));
  zoneC.add(tripod);

  const hazTex = makeCanvasTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f0be24'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#181818';
    for (let x = -64; x < w + 64; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 24, 0); ctx.lineTo(x + 48, h); ctx.lineTo(x + 24, h); ctx.fill();
    }
  });
  const barricade = makeBox(2.4, 0.36, 0.12, new T.MeshStandardMaterial({ map: hazTex, roughness: 0.6 }), 6.0, 0.85, -1.6);
  zoneC.add(barricade, makeBox(0.1, 0.9, 0.1, darkMetalMat, 5.0, 0.45, -1.6), makeBox(0.1, 0.9, 0.1, darkMetalMat, 7.0, 0.45, -1.6));
  zoneC.add(makeBox(0.95, 0.48, 0.52, redPaintMat, 11.4, 0.38, -4.6, true, true)); // USAF toolbox

  // ==================== SHARED BLAST DOOR WALL (X = 16.0, buildHoleWall) ====================
  const bunkerWallMat = new T.MeshStandardMaterial({ color: '#454c46', roughness: 0.78 });
  buildHoleWall(scene, {
    axis: 'x', pos: 16.0, spanMin: -10.0, spanMax: 4.0, height: 5.4,
    thickness: 0.42, holeCenter: -3.0, holeW: 2.6, holeH: 3.4,
    mat: bunkerWallMat, frameMat: new T.MeshStandardMaterial({ map: hazTex, roughness: 0.55 })
  });

  // ==================== ZONE D: 1961 PENTAGON WAR ROOM (X: 16..32) ====================
  const zoneD = new T.Group();
  scene.add(zoneD);

  // Linoleum floor (X: 16.2..31.8, Z: -9.8..3.8) — ZERO grass!
  const warFloor = new T.Mesh(
    new T.BoxGeometry(15.6, 0.14, 13.6),
    new T.MeshStandardMaterial({ map: linoTex, roughness: 0.48, metalness: 0.12 })
  );
  warFloor.position.set(24.0, 0.07, -3.0);
  warFloor.receiveShadow = true;
  zoneD.add(warFloor);

  // Command room walls & ceiling beams
  const panelWallMat = new T.MeshStandardMaterial({ color: '#39413d', roughness: 0.75 });
  zoneD.add(makeBox(16.0, 5.4, 0.3, panelWallMat, 24.0, 2.7, -9.9)); // north wall
  zoneD.add(makeBox(0.3, 5.4, 14.0, panelWallMat, 32.0, 2.7, -3.0)); // east wall
  zoneD.add(makeBox(16.0, 0.25, 14.0, darkMetalMat, 24.0, 5.4, -3.0, false)); // ceiling

  // Reserved War Room Header Sign: EAST COAST ALERT ([24.0, 4.1, -9.6])
  const signWarRoom = makeSignBoard('EAST COAST ALERT', 'DEFCON 1 — 1961', 4.6, 0.85, '#3b1010', '#ffeed4', '#ff3d2e');
  signWarRoom.position.set(24.0, 4.1, -9.6);
  zoneD.add(signWarRoom);

  // Illuminated East Coast Tactical Map Table (X: 24.0, Y: 1.05, Z: -3.2)
  const mapTable = new T.Group();
  mapTable.position.set(24.0, 0.14, -3.2);
  mapTable.add(makeBox(4.4, 0.96, 3.2, darkMetalMat, 0, 0.48, 0, true, true));
  mapTable.add(makeBox(4.65, 0.14, 3.45, brassMat, 0, 0.98, 0, false));

  // Dynamic East Coast Tactical Map Canvas (updates blast rings & fallout plume in drawAt(t)!)
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = 768; mapCanvas.height = 576;
  const mctx = mapCanvas.getContext('2d');
  const mapTex = new T.CanvasTexture(mapCanvas);
  mapTex.colorSpace = T.SRGBColorSpace;
  const mapSurface = new T.Mesh(
    new T.PlaneGeometry(4.25, 3.05),
    new T.MeshStandardMaterial({ map: mapTex, emissiveMap: mapTex, emissive: '#ffffff', emissiveIntensity: 0.65, roughness: 0.35 })
  );
  mapSurface.rotation.x = -Math.PI / 2;
  mapSurface.position.y = 1.06;
  mapTable.add(mapSurface);
  zoneD.add(mapTable);

  // 3D Glowing Blast Ring & Plume dome rising above the map table!
  const blastDome = new T.Mesh(
    new T.SphereGeometry(0.65, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new T.MeshBasicMaterial({ color: '#ff4214', transparent: true, opacity: 0.0 })
  );
  blastDome.position.set(23.1, 1.22, -2.35);
  zoneD.add(blastDome);

  // Overhead green banker-style pendant lamps
  const greenLampMat = new T.MeshStandardMaterial({ color: '#1f613b', roughness: 0.35, metalness: 0.4 });
  for (const lx of [22.4, 25.6]) {
    zoneD.add(new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1.4, 8), darkMetalMat).translateX(lx).translateY(4.7).translateZ(-3.2));
    const shade = new T.Mesh(new T.ConeGeometry(0.52, 0.35, 16), greenLampMat);
    shade.position.set(lx, 3.95, -3.2);
    zoneD.add(shade);
  }

  // Red DEFCON alert strobe beacon on north wall
  const warBeacon = new T.Mesh(new T.SphereGeometry(0.24, 14, 14), new T.MeshBasicMaterial({ color: '#ff2211' }));
  warBeacon.position.set(24.0, 4.8, -9.55);
  zoneD.add(warBeacon);

  // Radar Oscilloscope Console, Reel-to-Reel Tape Recorder, Filing Cabinets, Red Hotline Phone, 04:00 AM Clock, Swivel Chairs
  zoneD.add(makeBox(2.2, 2.1, 0.9, darkMetalMat, 19.8, 1.15, -8.9, true, true)); // radar console
  const radarScreen = new T.Mesh(new T.CircleGeometry(0.42, 24), new T.MeshBasicMaterial({ color: '#1ee66d' }));
  radarScreen.position.set(19.8, 1.65, -8.42);
  zoneD.add(radarScreen);
  zoneD.add(makeBox(1.8, 2.2, 0.85, darkMetalMat, 28.2, 1.2, -8.9, true, true)); // tape recorder
  const reelL = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.08, 16), aluminumMat);
  reelL.rotation.x = Math.PI / 2; reelL.position.set(27.8, 1.85, -8.44);
  const reelR = reelL.clone(); reelR.position.x = 28.6;
  zoneD.add(reelL, reelR);
  // Filing cabinets & wall clock (04:00 AM)
  zoneD.add(makeBox(1.1, 2.2, 0.9, oliveMetalMat, 30.6, 1.2, -7.2));
  zoneD.add(makeBox(1.1, 2.2, 0.9, oliveMetalMat, 30.6, 1.2, -5.8));
  const clockFace = makeSignBoard('04:00', 'AM', 0.9, 0.9, '#f2eee4', '#16181c', '#2b3036');
  clockFace.position.set(28.2, 3.85, -9.65);
  zoneD.add(clockFace);
  // Red hotline phone & Geiger counter on map table corners
  zoneD.add(makeBox(0.38, 0.22, 0.32, redPaintMat, 22.1, 1.3, -4.4, false));
  zoneD.add(makeBox(0.42, 0.24, 0.28, new T.MeshStandardMaterial({ color: '#e5b822', roughness: 0.5 }), 25.8, 1.3, -4.4, false));
  // Swivel chairs
  for (const [cx, cz] of [[21.4, -1.3], [26.4, -1.3]]) {
    zoneD.add(makeBox(0.68, 0.12, 0.68, darkMetalMat, cx, 0.55, cz));
    zoneD.add(makeBox(0.68, 0.72, 0.12, darkMetalMat, cx, 0.95, cz + 0.3));
  }

  function redrawTacticalMap(blastP, plumeP, crimsonP) {
    const w = mapCanvas.width, h = mapCanvas.height;
    mctx.fillStyle = '#0c1b29';
    mctx.fillRect(0, 0, w, h);

    // Subtle radar grid
    mctx.strokeStyle = 'rgba(72, 168, 140, 0.18)';
    mctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 64) { mctx.beginPath(); mctx.moveTo(x, 0); mctx.lineTo(x, h); mctx.stroke(); }
    for (let y = 0; y < h; y += 64) { mctx.beginPath(); mctx.moveTo(0, y); mctx.lineTo(w, y); mctx.stroke(); }

    // Stylized US East Coast landmass silhouette
    mctx.fillStyle = crimsonP > 0.01 ? `rgb(${Math.round(lerp(28, 86, crimsonP))}, ${Math.round(lerp(56, 22, crimsonP))}, ${Math.round(lerp(46, 26, crimsonP))})` : '#1c382e';
    mctx.strokeStyle = '#5ee8a6';
    mctx.lineWidth = 4;
    mctx.beginPath();
    mctx.moveTo(0, 0); mctx.lineTo(640, 0);
    mctx.lineTo(590, 95); mctx.lineTo(535, 160); // New England / NY
    mctx.lineTo(485, 220); mctx.lineTo(460, 290); // NJ / DC bay
    mctx.lineTo(415, 365); mctx.lineTo(360, 445); // NC / Goldsboro coast
    mctx.lineTo(295, 520); mctx.lineTo(240, 576);
    mctx.lineTo(0, 576); mctx.closePath();
    mctx.fill(); mctx.stroke();

    const pGold = [305, 425];
    const pDC = [420, 275];
    const pNY = [520, 145];

    // Expanding Goldsboro nuclear blast ring
    if (blastP > 0.01) {
      const r = 18 + blastP * 115;
      const grad = mctx.createRadialGradient(pGold[0], pGold[1], 4, pGold[0], pGold[1], r);
      grad.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      grad.addColorStop(0.35, 'rgba(255, 110, 20, 0.85)');
      grad.addColorStop(0.75, 'rgba(235, 30, 18, 0.45)');
      grad.addColorStop(1, 'rgba(235, 30, 18, 0.0)');
      mctx.fillStyle = grad;
      mctx.beginPath(); mctx.arc(pGold[0], pGold[1], r, 0, Math.PI * 2); mctx.fill();
      mctx.strokeStyle = '#ff6b35'; mctx.lineWidth = 5;
      mctx.beginPath(); mctx.arc(pGold[0], pGold[1], r * 0.92, 0, Math.PI * 2); mctx.stroke();
    }

    // Radiation fallout plume sweeping from Goldsboro -> Washington D.C. -> New York
    if (plumeP > 0.01) {
      const endX = lerp(pGold[0], pNY[0] + 45, plumeP);
      const endY = lerp(pGold[1], pNY[1] - 40, plumeP);
      const pGrad = mctx.createLinearGradient(pGold[0], pGold[1], endX, endY);
      pGrad.addColorStop(0, 'rgba(255, 40, 20, 0.85)');
      pGrad.addColorStop(0.55, 'rgba(255, 196, 30, 0.72)');
      pGrad.addColorStop(1, 'rgba(255, 235, 70, 0.25)');
      mctx.strokeStyle = pGrad;
      mctx.lineCap = 'round';
      mctx.lineWidth = 44 + plumeP * 58;
      mctx.beginPath(); mctx.moveTo(pGold[0], pGold[1]); mctx.lineTo(endX, endY); mctx.stroke();
    }

    // Crisp city markers & labels
    function city(pt, name, hot) {
      mctx.fillStyle = hot ? '#ff3b24' : '#ffe375';
      mctx.beginPath(); mctx.arc(pt[0], pt[1], hot ? 11 : 8, 0, Math.PI * 2); mctx.fill();
      mctx.font = '900 24px "Arial Black", sans-serif';
      mctx.textAlign = 'center';
      mctx.strokeStyle = '#081018'; mctx.lineWidth = 6;
      mctx.strokeText(name, pt[0], pt[1] - 18);
      mctx.fillStyle = '#ffffff';
      mctx.fillText(name, pt[0], pt[1] - 18);
      mctx.textAlign = 'left';
    }
    city(pGold, 'GOLDSBORO', blastP > 0.05);
    city(pDC, 'WASHINGTON D.C.', plumeP > 0.35);
    city(pNY, 'NEW YORK', plumeP > 0.75);

    mapTex.needsUpdate = true;
  }
  redrawTacticalMap(0, 0, 0);

  // ==================== ROUND 6: 3D ARCHITECTURAL REALISM, VOLUMETRIC LIGHTS & AO SHADOWS ====================
  // Ground-contact AO shadow disc helper
  const aoMat = new T.MeshBasicMaterial({ color: '#05070a', transparent: true, opacity: 0.48, depthWrite: false });
  function addContactAO(parent, w, d, x, y, z) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), aoMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    parent.add(m);
  }
  addContactAO(zoneA, 4.4, 2.2, -15.5, 0.07, 8.4);   // pickup truck AO
  addContactAO(zoneA, 2.5, 1.5, -19.4, 0.05, 0.8);   // tractor AO
  addContactAO(zoneA, 2.8, 1.5, -14.8, 0.05, -0.5);  // hay bales AO
  addContactAO(zoneD, 5.2, 3.8, 24.0, 0.15, -3.2);   // tactical map table AO
  zoneD.add(makeBox(5.2, 0.28, 1.8, woodMat, 24.0, 0.28, -5.2, false)); // grounded command dais behind map table

  // Zone A Farmhouse white window mullions, porch railing & roof fascia trim
  for (const wx of [-10.1, -6.9]) {
    zoneA.add(makeBox(1.22, 0.08, 0.16, whiteTrimMat, wx, 1.8, -4.24, false));
    zoneA.add(makeBox(0.08, 1.22, 0.16, whiteTrimMat, wx, 1.8, -4.24, false));
    zoneA.add(makeBox(1.28, 0.10, 0.22, whiteTrimMat, wx, 1.22, -4.22, false)); // window sill
  }
  zoneA.add(makeBox(2.2, 0.10, 0.10, whiteTrimMat, -10.35, 0.92, -2.85, false)); // porch rail L
  zoneA.add(makeBox(2.2, 0.10, 0.10, whiteTrimMat, -6.65, 0.92, -2.85, false));  // porch rail R
  // Volumetric warm porch light cone
  const coneMatWarm = new T.MeshBasicMaterial({ color: '#ffd994', transparent: true, opacity: 0.075, side: T.DoubleSide, depthWrite: false });
  const porchCone = new T.Mesh(new T.ConeGeometry(1.9, 2.7, 16, 1, true), coneMatWarm);
  porchCone.position.set(-8.5, 1.4, -2.95);
  zoneA.add(porchCone);

  // Zone B dedicated aerial rim light so diving Mark 39 bombs gleam crisply in Beat 1 & Beat 6
  const aerialFill = new T.PointLight('#9dc8ff', 4.5, 22, 1.2);
  aerialFill.position.set(-2.5, 21.0, 4.5);
  scene.add(aerialFill);

  // Zone C Industrial overhead bulkhead lamps, horizontal pipe conduits & hazard floor trim
  for (const lx of [7.2, 12.8]) {
    zoneC.add(makeBox(1.1, 0.18, 0.35, darkMetalMat, lx, 4.65, -7.2, false));
    zoneC.add(makeBox(0.85, 0.08, 0.22, new T.MeshBasicMaterial({ color: '#e6f4ff' }), lx, 4.54, -7.2, false));
  }
  zoneC.add(new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 10.6, 10), copperMat).rotateZ(Math.PI / 2).translateY(4.25).translateZ(-7.88).translateX(10.0));
  zoneC.add(new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 10.6, 10), darkMetalMat).rotateZ(Math.PI / 2).translateY(0.85).translateZ(-7.88).translateX(10.0));
  zoneC.add(makeBox(10.6, 0.12, 0.22, new T.MeshStandardMaterial({ map: hazTex, roughness: 0.6 }), 10.0, 0.20, -7.8, false));

  // Zone D Wood wainscoting, baseboards, & warm volumetric pendant light pools over East Coast map
  const wainscotMat = new T.MeshStandardMaterial({ color: '#2b241d', roughness: 0.72 });
  zoneD.add(makeBox(15.6, 1.15, 0.36, wainscotMat, 24.0, 0.65, -9.85, false));
  zoneD.add(makeBox(15.6, 0.12, 0.42, brassMat, 24.0, 1.24, -9.82, false)); // brass chair rail
  for (const lx of [22.4, 25.6]) {
    const pool = new T.Mesh(new T.CylinderGeometry(0.46, 1.85, 2.75, 20, 1, true), coneMatWarm);
    pool.position.set(lx, 2.55, -3.2);
    zoneD.add(pool);
  }

  // Living-world floating dust/firefly motes in Zone A (farm night) & Zone C (warhead bay)
  const moteGeo = new T.SphereGeometry(0.032, 6, 6);
  const moteMatWarm = new T.MeshBasicMaterial({ color: '#ffe58f', transparent: true, opacity: 0.72 });
  const motes = [];
  for (let i = 0; i < 24; i++) {
    const m = new T.Mesh(moteGeo, moteMatWarm);
    const inA = i < 14;
    const bx = inA ? lerp(-14.5, -6.5, rand()) : lerp(7.0, 13.5, rand());
    const by = lerp(0.8, 3.4, rand());
    const bz = inA ? lerp(-3.2, 4.5, rand()) : lerp(-6.5, -2.5, rand());
    m.position.set(bx, by, bz);
    m.userData = { bx, by, bz, ph: rand() * Math.PI * 2, sp: 0.7 + rand() * 0.9 };
    scene.add(m);
    motes.push(m);
  }

  // Flashlight volumetric beam attached to EOD Engineer's 3D flashlight
  const flBeamMat = new T.MeshBasicMaterial({ color: '#fff4c4', transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false });
  const flBeam = new T.Mesh(new T.ConeGeometry(0.55, 2.2, 14, 1, true), flBeamMat);
  flBeam.rotation.z = Math.PI / 2;
  flBeam.position.set(1.35, 0, 0);

  // ==================== 6 CHARACTERS (DIVERSE FACE SHAPES, FACIAL MARKERS & UNIQUE BAKED OUTFITS — ZERO CROSSHATCH) ====================
  // Helper to clip custom baked garment details cleanly inside the actor's rounded-pill torso
  function clipPillTorso(ctx, x, y, sx, sy, wB, wT) {
    const bx = x, by = y - 0.145, tx = sx, ty = sy + 0.055;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.bezierCurveTo(bx + wB * 1.12, by, tx + wT * 1.16, by + 0.22, tx + wT, ty - 0.10);
    ctx.bezierCurveTo(tx + wT * 0.88, ty + 0.02, tx + wT * 0.42, ty + 0.04, tx, ty + 0.04);
    ctx.bezierCurveTo(tx - wT * 0.42, ty + 0.04, tx - wT * 0.88, ty + 0.02, tx - wT, ty - 0.10);
    ctx.bezierCurveTo(tx - wT * 1.16, by + 0.22, bx - wB * 1.12, by, bx, by);
    ctx.closePath();
    ctx.clip();
  }

  // 1. Goldsboro Farmer (Zone A) — Wide friendly cheeks, stocky build, freckles + plaid flannel & denim overalls
  const farmer = actor(scene, {
    shirt: '#b83228', accent: '#2c4c78', belt: null, fabricPattern: 'none',
    outfitPreset: 'overalls', neckColor: '#e0a236',
    headShape: 'wide', bodyType: 'short', sideHair: true,
    hair: 'spiky', hairColor: '#6b4226',
    scale: (CHAR_RATIOS && CHAR_RATIOS.adult ? 1.0 : 1.0), emissiveFloor: 0.36,
    outfit: ({ ctx, oval, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.46];
      const sx = x + (pose.lean || 0), sy = y + 0.44;
      ctx.save();
      clipPillTorso(ctx, x, y, sx, sy, 0.36, 0.30);
      // Red/black plaid flannel lines across upper shirt
      ctx.strokeStyle = 'rgba(28, 12, 12, 0.38)'; ctx.lineWidth = 0.016;
      for (let gx = sx - 0.32; gx <= sx + 0.32; gx += 0.085) {
        ctx.beginPath(); ctx.moveTo(gx, y + 0.18); ctx.lineTo(gx, sy + 0.08); ctx.stroke();
      }
      for (let gy = y + 0.20; gy <= sy + 0.06; gy += 0.075) {
        ctx.beginPath(); ctx.moveTo(sx - 0.34, gy); ctx.lineTo(sx + 0.34, gy); ctx.stroke();
      }
      ctx.restore();
      // Brass suspender buttons on denim overalls
      oval(sx - 0.10, y + 0.19, 0.022, 0.022, '#e6b843', 0.010);
      oval(sx + 0.10, y + 0.19, 0.022, 0.022, '#e6b843', 0.010);
    },
    head: ({ ctx, oval, path, pose }) => {
      if (pose.back) return;
      const gx = 0.058 * (pose.gaze || 0);
      // Warm cheek blush & freckles + friendly nose curve
      oval(gx - 0.18, -0.045, 0.052, 0.028, 'rgba(235, 130, 120, 0.38)');
      oval(gx + 0.18, -0.045, 0.052, 0.028, 'rgba(235, 130, 120, 0.38)');
      for (const [fx, fy] of [[-0.19, -0.035], [-0.15, -0.055], [-0.21, -0.062], [0.19, -0.035], [0.15, -0.055], [0.21, -0.062]]) {
        oval(gx + fx, fy, 0.010, 0.010, '#8f5232');
      }
      path([[gx - 0.018, -0.018], [gx + 0.018, -0.024], [gx + 0.005, -0.044]], 0.014, '#7a5a48');
    }
  });

  // 2. B-52 Pilot (Zone B Cockpit) — Square-jawed commander, mustache, olive USAF flight suit + parachute harness & wings
  const pilot = actor(scene, {
    shirt: '#485941', accent: '#c9cfd4', belt: '#222622', fabricPattern: 'none',
    headShape: 'squircle', bodyType: 'thin', mustache: 'short',
    hair: 'short', hairColor: '#2e2219',
    scale: 0.96, emissiveFloor: 0.42,
    outfit: ({ ctx, oval, path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.56];
      const sx = x + (pose.lean || 0), sy = y + 0.50;
      ctx.save();
      clipPillTorso(ctx, x, y, sx, sy, 0.29, 0.25);
      // Center metallic zipper
      path([[sx, sy + 0.03], [x, y - 0.05]], 0.016, '#232823');
      path([[sx, sy + 0.03], [x, y - 0.05]], 0.006, '#b8c4be');
      // Dark leather flight collar
      path([[sx - 0.15, sy + 0.05], [sx - 0.09, sy - 0.06], [sx, sy - 0.02], [sx + 0.09, sy - 0.06], [sx + 0.15, sy + 0.05]], 0.016, '#3b281c', true);
      // Diagonal silver-grey parachute harness straps
      path([[sx - 0.16, sy + 0.02], [x - 0.11, y - 0.04]], 0.042, '#adb6b0');
      path([[sx + 0.16, sy + 0.02], [x + 0.11, y - 0.04]], 0.042, '#adb6b0');
      path([[sx - 0.16, sy + 0.02], [x - 0.11, y - 0.04]], 0.010, ink);
      path([[sx + 0.16, sy + 0.02], [x + 0.11, y - 0.04]], 0.010, ink);
      // Horizontal chest harness strap + silver quick-release buckle
      path([[sx - 0.14, y + 0.17], [sx + 0.14, y + 0.17]], 0.032, '#9ca69f');
      ctx.fillStyle = '#dce4e8'; ctx.fillRect(sx - 0.042, y + 0.135, 0.084, 0.068);
      ctx.strokeStyle = ink; ctx.lineWidth = 0.012; ctx.strokeRect(sx - 0.042, y + 0.135, 0.084, 0.068);
      // Gold USAF pilot wings patch on left chest
      oval(sx + 0.095, sy - 0.12, 0.042, 0.016, '#e8c44c', 0.008);
      ctx.restore();
    },
    head: ({ ctx, path, pose }) => {
      if (pose.back) return;
      const gx = 0.058 * (pose.gaze || 0);
      // Strong jaw stubble tint + chin cleft + dark sideburns
      ctx.fillStyle = 'rgba(42, 40, 48, 0.12)';
      ctx.beginPath(); ctx.ellipse(gx, -0.17, 0.19, 0.09, 0, 0, Math.PI * 2); ctx.fill();
      path([[gx, -0.215], [gx, -0.255]], 0.014, '#5a5258');
      ctx.fillStyle = '#2e2219';
      ctx.fillRect(-0.315, -0.02, 0.038, 0.13);
      ctx.fillRect(0.277, -0.02, 0.038, 0.13);
    }
  });

  // 3. B-52 Weapons Officer (Zone B Cockpit) — Rounded bean head, stocky build, horn-rimmed glasses + brown shearling bomber vest
  const weaponsOfficer = actor(scene, {
    shirt: '#614834', accent: '#e4d2ad', belt: '#2a2018', fabricPattern: 'linen',
    headShape: 'bean', bodyType: 'short', goatee: true,
    hair: 'short', hairColor: '#47301e',
    scale: 0.96, emissiveFloor: 0.42,
    outfit: ({ ctx, path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.46];
      const sx = x + (pose.lean || 0), sy = y + 0.44;
      ctx.save();
      clipPillTorso(ctx, x, y, sx, sy, 0.36, 0.30);
      // Cream shearling bomber collar
      path([[sx - 0.21, sy + 0.05], [sx - 0.15, sy - 0.07], [sx, sy - 0.03], [sx + 0.15, sy - 0.07], [sx + 0.21, sy + 0.05]], 0.018, '#e8d7b5', true);
      // Dark center jacket zip + vertical leather panels
      path([[sx, sy - 0.03], [x, y - 0.05]], 0.018, '#261b12');
      // Yellow/black survival vest shoulder straps
      path([[sx - 0.14, sy - 0.05], [x - 0.14, y - 0.04]], 0.032, '#d4a634');
      path([[sx + 0.14, sy - 0.05], [x + 0.14, y - 0.04]], 0.032, '#d4a634');
      // Dual chest utility pockets
      ctx.fillStyle = '#4a3525'; ctx.strokeStyle = ink; ctx.lineWidth = 0.013;
      ctx.fillRect(x - 0.18, y + 0.05, 0.11, 0.10); ctx.strokeRect(x - 0.18, y + 0.05, 0.11, 0.10);
      ctx.fillRect(x + 0.07, y + 0.05, 0.11, 0.10); ctx.strokeRect(x + 0.07, y + 0.05, 0.11, 0.10);
      ctx.restore();
    },
    head: ({ ctx, path, ink, pose }) => {
      if (pose.back) return;
      const gx = 0.058 * (pose.gaze || 0);
      // Bold 1961 dark horn-rimmed rectangular glasses
      ctx.fillStyle = 'rgba(180, 218, 245, 0.22)';
      ctx.strokeStyle = ink; ctx.lineWidth = 0.020;
      ctx.fillRect(gx - 0.175, -0.025, 0.135, 0.102); ctx.strokeRect(gx - 0.175, -0.025, 0.135, 0.102);
      ctx.fillRect(gx + 0.040, -0.025, 0.135, 0.102); ctx.strokeRect(gx + 0.040, -0.025, 0.135, 0.102);
      path([[gx - 0.040, 0.035], [gx + 0.040, 0.035]], 0.020, ink);
      path([[gx - 0.29, 0.045], [gx - 0.175, 0.045]], 0.016, ink);
      path([[gx + 0.175, 0.045], [gx + 0.29, 0.045]], 0.016, ink);
    }
  });

  // 4. USAF EOD Engineer (Zone C Warhead Bay) — Tall narrow oval face, safety goggles + khaki collared utility shirt, ID badge & tool belt
  const eodEngineer = actor(scene, {
    shirt: '#c7b286', accent: '#363b32', belt: '#2b221a', fabricPattern: 'none',
    headShape: 'oval', bodyType: 'thin',
    hair: 'short', hairColor: '#38271b',
    scale: (CHAR_RATIOS && CHAR_RATIOS.adult ? 1.0 : 1.0), emissiveFloor: 0.40,
    outfit: ({ ctx, path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.56];
      const sx = x + (pose.lean || 0), sy = y + 0.50;
      ctx.save();
      clipPillTorso(ctx, x, y, sx, sy, 0.29, 0.25);
      // Khaki shirt V-collar + dark olive undershirt
      path([[sx - 0.075, sy + 0.05], [sx, sy - 0.07], [sx + 0.075, sy + 0.05]], 0.014, '#363f32', true);
      path([[sx - 0.16, sy + 0.05], [sx - 0.10, sy - 0.05], [sx, sy - 0.05]], 0.014, '#b39c6f', true);
      path([[sx + 0.16, sy + 0.05], [sx + 0.10, sy - 0.05], [sx, sy - 0.05]], 0.014, '#b39c6f', true);
      // Button placket + 3 shirt buttons
      path([[sx, sy - 0.06], [x, y - 0.05]], 0.012, '#7d6b4b');
      for (const by of [sy - 0.13, sy - 0.23, sy - 0.33]) {
        ctx.fillStyle = '#3a3226'; ctx.beginPath(); ctx.arc(sx, by, 0.013, 0, Math.PI * 2); ctx.fill();
      }
      // Dual buttoned chest pockets
      ctx.fillStyle = '#b69f74'; ctx.strokeStyle = ink; ctx.lineWidth = 0.012;
      ctx.fillRect(sx - 0.15, sy - 0.22, 0.095, 0.105); ctx.strokeRect(sx - 0.15, sy - 0.22, 0.095, 0.105);
      ctx.fillRect(sx + 0.055, sy - 0.22, 0.095, 0.105); ctx.strokeRect(sx + 0.055, sy - 0.22, 0.095, 0.105);
      // White/red EOD ID badge clipped on right chest
      ctx.fillStyle = '#f5f6f8'; ctx.fillRect(sx + 0.068, sy - 0.20, 0.070, 0.085);
      ctx.fillStyle = '#d12e2e'; ctx.fillRect(sx + 0.068, sy - 0.135, 0.070, 0.022);
      ctx.strokeRect(sx + 0.068, sy - 0.20, 0.070, 0.085);
      // Heavy tool pouches on utility belt
      ctx.fillStyle = '#4a3520';
      ctx.fillRect(x - 0.18, y - 0.085, 0.085, 0.095); ctx.strokeRect(x - 0.18, y - 0.085, 0.085, 0.095);
      ctx.fillRect(x + 0.095, y - 0.085, 0.085, 0.095); ctx.strokeRect(x + 0.095, y - 0.085, 0.085, 0.095);
      ctx.restore();
    },
    head: ({ ctx, path, ink, pose }) => {
      if (pose.back) return;
      const gx = 0.058 * (pose.gaze || 0);
      // Clear industrial safety glasses with heavy top brow-bar + diagonal glint
      ctx.fillStyle = 'rgba(220, 245, 255, 0.28)';
      ctx.strokeStyle = '#334152'; ctx.lineWidth = 0.015;
      ctx.fillRect(gx - 0.18, -0.022, 0.36, 0.098); ctx.strokeRect(gx - 0.18, -0.022, 0.36, 0.098);
      path([[gx - 0.185, 0.076], [gx + 0.185, 0.076]], 0.024, ink);
      path([[gx - 0.14, 0.00], [gx - 0.09, 0.055]], 0.010, 'rgba(255,255,255,0.65)');
      path([[gx + 0.08, 0.00], [gx + 0.13, 0.055]], 0.010, 'rgba(255,255,255,0.65)');
    }
  });
  const flashlight = new T.Group();
  const flBody = new T.Mesh(new T.CylinderGeometry(0.055, 0.048, 0.34, 12), darkMetalMat);
  flBody.rotation.z = Math.PI / 2;
  const flHead = new T.Mesh(new T.CylinderGeometry(0.085, 0.055, 0.1, 12), brassMat);
  flHead.rotation.z = Math.PI / 2; flHead.position.x = 0.2;
  const flLens = new T.Mesh(new T.CircleGeometry(0.075, 12), new T.MeshBasicMaterial({ color: '#fff8c7' }));
  flLens.rotation.y = Math.PI / 2; flLens.position.x = 0.255;
  flashlight.add(flBody, flHead, flLens, flBeam);
  scene.add(flashlight);

  // 5. Air Force General (Zone D War Room) — Tall angular older commander, handlebar mustache, age lines + USAF dress-blue uniform with tie, lapels, brass buttons & medals
  const general = actor(scene, {
    shirt: '#253752', accent: '#e2be4a', belt: '#181e29', fabricPattern: 'none',
    headShape: 'tapered', bodyType: 'tall', mustache: 'handlebar',
    hair: 'short', hairColor: '#9aa0a8',
    scale: 1.02, emissiveFloor: 0.38,
    outfit: ({ ctx, oval, path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.64];
      const sx = x + (pose.lean || 0), sy = y + 0.58;
      ctx.save();
      clipPillTorso(ctx, x, y, sx, sy, 0.32, 0.27);
      // White dress shirt V-insert + dark navy necktie
      path([[sx - 0.085, sy + 0.05], [sx, sy - 0.18], [sx + 0.085, sy + 0.05]], 0.014, '#f2f5fa', true);
      path([[sx - 0.022, sy + 0.03], [sx + 0.022, sy + 0.03], [sx + 0.032, sy - 0.14], [sx, sy - 0.18], [sx - 0.032, sy - 0.14]], 0.010, '#162033', true);
      // Tailored V-lapels
      path([[sx - 0.085, sy + 0.05], [sx - 0.15, sy - 0.04], [sx - 0.11, sy - 0.09], [sx, sy - 0.18]], 0.014, '#1b2a42', true);
      path([[sx + 0.085, sy + 0.05], [sx + 0.15, sy - 0.04], [sx + 0.11, sy - 0.09], [sx, sy - 0.18]], 0.014, '#1b2a42', true);
      // Center coat seam + 3 gold brass buttons
      path([[sx, sy - 0.18], [x, y - 0.05]], 0.014, ink);
      for (const by of [sy - 0.24, sy - 0.34, sy - 0.44]) {
        oval(sx + 0.032, by, 0.018, 0.018, '#e8c44c', 0.008);
      }
      // 3-stripe colorful military medal ribbon bar on left chest
      ctx.fillStyle = '#d43535'; ctx.fillRect(sx + 0.068, sy - 0.16, 0.034, 0.040);
      ctx.fillStyle = '#f0c43c'; ctx.fillRect(sx + 0.102, sy - 0.16, 0.034, 0.040);
      ctx.fillStyle = '#3b7dd8'; ctx.fillRect(sx + 0.136, sy - 0.16, 0.034, 0.040);
      ctx.strokeStyle = ink; ctx.lineWidth = 0.010; ctx.strokeRect(sx + 0.068, sy - 0.16, 0.102, 0.040);
      // Gold shoulder epaulettes
      ctx.fillStyle = '#e2be4a';
      ctx.fillRect(sx - 0.24, sy - 0.01, 0.095, 0.042); ctx.strokeRect(sx - 0.24, sy - 0.01, 0.095, 0.042);
      ctx.fillRect(sx + 0.145, sy - 0.01, 0.095, 0.042); ctx.strokeRect(sx + 0.145, sy - 0.01, 0.095, 0.042);
      ctx.restore();
    },
    head: ({ ctx, path, pose }) => {
      if (pose.back) return;
      const gx = 0.058 * (pose.gaze || 0);
      // Forehead worry lines + under-eye age creases + silver sideburns
      path([[gx - 0.08, 0.175], [gx + 0.08, 0.175]], 0.010, 'rgba(65, 62, 72, 0.48)');
      path([[gx - 0.06, 0.205], [gx + 0.06, 0.205]], 0.009, 'rgba(65, 62, 72, 0.36)');
      path([[gx - 0.14, -0.025], [gx - 0.06, -0.032]], 0.010, 'rgba(70, 66, 78, 0.45)');
      path([[gx + 0.06, -0.032], [gx + 0.14, -0.025]], 0.010, 'rgba(70, 66, 78, 0.45)');
      ctx.fillStyle = '#9aa0a8';
      ctx.fillRect(-0.295, -0.01, 0.034, 0.13);
      ctx.fillRect(0.261, -0.01, 0.034, 0.13);
    }
  });
  const mapPointer = new T.Group();
  const ptrRod = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 0.95, 8), woodMat);
  ptrRod.rotation.z = Math.PI / 2; ptrRod.position.x = 0.45;
  mapPointer.add(ptrRod);
  scene.add(mapPointer);

  // 6. Radar Officer (Zone D War Room) — Youthful wide face, round wire-rim glasses + striped sage knit sweater vest over white collared shirt & pocket pens
  const radarOfficer = actor(scene, {
    shirt: '#586c5e', accent: '#eef2f6', belt: '#222624', fabricPattern: 'stripes',
    headShape: 'wide', bodyType: 'thin',
    hair: 'spiky', hairColor: '#2b1e16',
    scale: 0.98, emissiveFloor: 0.38,
    outfit: ({ ctx, path, ink, pose }) => {
      const [x, y] = pose.hip || [0, 0.56];
      const sx = x + (pose.lean || 0), sy = y + 0.50;
      ctx.save();
      clipPillTorso(ctx, x, y, sx, sy, 0.29, 0.25);
      // White collared dress shirt V-neck + skinny dark tie under knit vest
      path([[sx - 0.11, sy + 0.05], [sx, sy - 0.15], [sx + 0.11, sy + 0.05]], 0.018, '#f0f3f7', true);
      path([[sx - 0.018, sy + 0.03], [sx + 0.018, sy + 0.03], [sx + 0.022, sy - 0.14], [sx - 0.022, sy - 0.14]], 0.008, '#232830', true);
      // Knit V-neck ribbing border
      path([[sx - 0.11, sy + 0.05], [sx, sy - 0.15], [sx + 0.11, sy + 0.05]], 0.022, '#344238');
      // Shirt pocket protector with 2 pens on left chest
      ctx.fillStyle = '#e8edf2'; ctx.strokeStyle = ink; ctx.lineWidth = 0.011;
      ctx.fillRect(sx + 0.055, sy - 0.24, 0.082, 0.090); ctx.strokeRect(sx + 0.055, sy - 0.24, 0.082, 0.090);
      path([[sx + 0.075, sy - 0.15], [sx + 0.075, sy - 0.11]], 0.014, '#d9382e');
      path([[sx + 0.112, sy - 0.15], [sx + 0.112, sy - 0.11]], 0.014, '#2b6cb0');
      ctx.restore();
    },
    head: ({ ctx, path, ink, pose }) => {
      if (pose.back) return;
      const gx = 0.058 * (pose.gaze || 0);
      // Round wire-rim glasses + curved headset mic boom
      ctx.strokeStyle = '#24222c'; ctx.lineWidth = 0.014;
      ctx.fillStyle = 'rgba(205, 238, 255, 0.18)';
      ctx.beginPath(); ctx.arc(gx - 0.095, 0.028, 0.068, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(gx + 0.095, 0.028, 0.068, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      path([[gx - 0.027, 0.032], [gx + 0.027, 0.032]], 0.014, '#24222c');
      // Headset mic boom curving from left ear to cheek
      path([[-0.30, -0.02], [-0.20, -0.10], [gx - 0.07, -0.095]], 0.016, ink);
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(gx - 0.065, -0.095, 0.022, 0, Math.PI * 2); ctx.fill();
    }
  });

  // ==================== ULTRA POLISH: 1-TO-1 HEAD-LOCKED 3D INKED HEADWEAR ====================
  const BODY_HEAD_Y = { short: 0.46 + 0.44 + 0.318, thin: 0.56 + 0.50 + 0.318, tall: 0.64 + 0.58 + 0.318 };
  function attachHeadgear(actorObj, type, bodyType = 'thin') {
    const pivot = new T.Group();
    pivot.userData.baseHeadY = BODY_HEAD_Y[bodyType] || BODY_HEAD_Y.thin;
    pivot.position.set(0, pivot.userData.baseHeadY, 0.03);
    const g = new T.Group();
    // Local y=0 is EXACT 2D head center (hx, hy); top of head dome is at y = +0.26
    if (type === 'farmer_cap') {
      g.position.set(0, 0.16, 0);
      const capMat = new T.MeshStandardMaterial({ color: '#4c5b3e', roughness: 0.72 });
      const crown = new T.Mesh(new T.SphereGeometry(0.30, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
      crown.scale.set(1.06, 0.76, 0.72);
      addOutline(crown, 1.055);
      const brim = makeBox(0.38, 0.045, 0.22, capMat, 0.06, 0.01, 0.16, false, true);
      const patch = makeBox(0.11, 0.075, 0.04, brassMat, 0, 0.11, 0.21, false);
      g.add(crown, brim, patch);
    } else if (type === 'flight_helmet') {
      g.position.set(0, 0.14, 0);
      const helmMat = new T.MeshStandardMaterial({ color: '#3b4a3a', roughness: 0.38, metalness: 0.35 });
      const dome = new T.Mesh(new T.SphereGeometry(0.33, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), helmMat);
      dome.scale.set(1.06, 0.84, 0.76);
      addOutline(dome, 1.05);
      const visor = makeBox(0.44, 0.10, 0.11, new T.MeshStandardMaterial({ color: '#141920', roughness: 0.12, metalness: 0.85 }), 0, 0.12, 0.21, false, true);
      const stripe = makeBox(0.08, 0.22, 0.26, brassMat, 0, 0.17, 0.02, false);
      g.add(dome, visor, stripe);
    } else if (type === 'eod_hardhat') {
      g.position.set(0, 0.16, 0);
      const hhMat = new T.MeshStandardMaterial({ color: '#f0be24', roughness: 0.34, metalness: 0.18 });
      const dome = new T.Mesh(new T.SphereGeometry(0.32, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), hhMat);
      dome.scale.set(1.08, 0.80, 0.76);
      addOutline(dome, 1.055);
      const brim = new T.Mesh(new T.CylinderGeometry(0.36, 0.38, 0.045, 20), hhMat);
      brim.scale.set(1.0, 1.0, 0.80);
      brim.position.set(0, 0.01, 0.02);
      addOutline(brim, 1.05);
      const ridge = makeBox(0.08, 0.11, 0.34, darkMetalMat, 0, 0.20, 0, false);
      g.add(dome, brim, ridge);
    } else if (type === 'general_cap') {
      g.position.set(0, 0.17, 0);
      const navyMat = new T.MeshStandardMaterial({ color: '#24344d', roughness: 0.55 });
      const crown = new T.Mesh(new T.CylinderGeometry(0.34, 0.28, 0.18, 20), navyMat);
      crown.scale.set(1.06, 1.0, 0.76);
      crown.position.y = 0.10;
      addOutline(crown, 1.055);
      const band = new T.Mesh(new T.CylinderGeometry(0.295, 0.295, 0.055, 20), brassMat);
      band.scale.set(1.06, 1.0, 0.76);
      band.position.y = 0.035;
      const visor = makeBox(0.42, 0.04, 0.20, darkMetalMat, 0, 0.005, 0.16, false, true);
      const badge = new T.Mesh(new T.SphereGeometry(0.052, 10, 10), brassMat);
      badge.position.set(0, 0.12, 0.24);
      g.add(crown, band, visor, badge);
    } else if (type === 'radar_headset') {
      g.position.set(0, 0.04, 0);
      const band = new T.Mesh(new T.TorusGeometry(0.32, 0.032, 8, 20, Math.PI), darkMetalMat);
      band.position.y = 0.04;
      const earL = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.08, 12), darkMetalMat);
      earL.rotation.z = Math.PI / 2; earL.position.set(-0.33, -0.02, 0.02);
      const earR = earL.clone(); earR.position.x = 0.33;
      g.add(band, earL, earR);
    }
    pivot.add(g);
    actorObj.mesh.add(pivot);
    return pivot;
  }
  function syncHeadgear(pivot, lean = 0, tilt = 0, hipOffsetY = 0) {
    pivot.position.set(lean, pivot.userData.baseHeadY + hipOffsetY, 0.03);
    pivot.rotation.z = tilt;
  }
  const farmerHat = attachHeadgear(farmer, 'farmer_cap', 'short');
  const pilotHat = attachHeadgear(pilot, 'flight_helmet', 'thin');
  const weaponsHat = attachHeadgear(weaponsOfficer, 'flight_helmet', 'short');
  const eodHat = attachHeadgear(eodEngineer, 'eod_hardhat', 'thin');
  const generalHat = attachHeadgear(general, 'general_cap', 'tall');
  const radarHat = attachHeadgear(radarOfficer, 'radar_headset', 'thin');

  // ==================== ZERO-WOBBLE FLYING CAMERA RIG (18 BEATS) ====================
  // Strictly ZERO camBreath / sine-wave wobble!
  // Continuous 0.35-0.45s whip-flights between beats + steady monotone directional glides (0.15-0.35 m/s).
  // Deliberate Wide <-> Medium <-> Tight Close-Up / Macro shifts every 2.5-4.5s.
  const SHOTS = [
    // Beat 1 (0.00-3.55) MEDIUM: Two Mark 39 bombs diving cleanly through stormy night clouds
    { t0: 0.00, t1: 1.65, fov: 54, p0: [-3.2, 21.0, 5.8], p1: [-1.0, 18.8, 4.6], l0: [0.0, 18.8, -0.5], l1: [0.0, 18.0, -0.5] },
    { t0: 1.65, t1: 3.55, fov: 44, p0: [3.2, 17.6, 4.4], p1: [1.2, 16.8, 3.4], l0: [0.0, 18.2, -0.5], l1: [0.0, 17.2, -0.5] },
    // Beat 2 (3.55-7.35) MACRO: Cleanly framed close-up of trembling SW-4 low-voltage switch (zero edge crop)
    { t0: 3.55, t1: 7.35, fov: 42, p0: [11.95, 2.52, -4.65], p1: [11.60, 2.46, -4.95], l0: [11.65, 2.32, -7.65], l1: [11.65, 2.32, -7.65] },
    // Beat 3 (7.35-10.65) WIDE: 1961 Goldsboro farm, barn, pickup, FULL GOLDSBORO NC sign, Farmer walking out
    { t0: 7.35, t1: 10.65, fov: 56, p0: [-11.8, 3.5, 13.8], p1: [-10.8, 3.2, 12.8], l0: [-12.0, 1.8, 2.2], l1: [-11.6, 1.75, 1.8] },
    // Beat 4 (10.65-13.60) WIDE: Aerial crane-up to B-52 Stratofortress shearing right wing
    { t0: 10.65, t1: 13.60, fov: 58, p0: [8.8, 21.6, 9.2], p1: [7.4, 22.4, 9.8], l0: [0.8, 18.5, -2.8], l1: [1.2, 18.5, -2.8] },
    // Beat 5 (13.60-16.50) MCU: Cutaway B-52 cockpit — BOTH Pilot & Weapons Officer framed cleanly in panic
    { t0: 13.60, t1: 16.50, fov: 48, p0: [-0.25, 19.35, 5.4], p1: [0.25, 19.28, 5.0], l0: [0.0, 19.05, 1.15], l1: [0.0, 19.05, 1.15] },
    // Beat 6 (16.50-19.95) MEDIUM: Bomb bay doors burst open, 2 Mark 39 hydrogen bombs release
    { t0: 16.50, t1: 18.30, fov: 54, p0: [-4.4, 18.0, 2.8], p1: [-2.6, 16.2, 2.4], l0: [0.0, 17.2, -2.5], l1: [0.0, 16.0, -2.5] },
    { t0: 18.30, t1: 19.95, fov: 46, p0: [4.0, 16.8, 3.4], p1: [1.8, 14.2, 2.2], l0: [0.0, 16.0, -2.5], l1: [0.0, 13.8, -2.5] },
    // Beat 7 (19.95-24.40) MEDIUM: 1x HIROSHIMA vs 200x MARK 39 scale comparison rig (100% framed in 9:16)
    { t0: 19.95, t1: 24.40, fov: 50, p0: [8.7, 19.8, 8.6], p1: [9.3, 19.7, 8.0], l0: [9.0, 19.5, 1.5], l1: [9.0, 19.5, 1.5] },
    // Beat 8 (24.40-28.20) MEDIUM: Farmyard — BOTH screaming Farmer AND plummeting Mark 39 bomb in frame!
    { t0: 24.40, t1: 28.20, fov: 54, p0: [-6.6, 2.1, 8.0], p1: [-6.1, 1.9, 7.2], l0: [-10.8, 2.6, 1.8], l1: [-11.4, 2.8, 1.8] },
    // Beat 9 (28.20-30.10) MEDIUM: Whip into Mark 39 cutaway bay — gears spinning, EOD Engineer inspecting
    { t0: 28.20, t1: 30.10, fov: 50, p0: [10.2, 2.15, -0.5], p1: [10.8, 2.05, -1.1], l0: [10.4, 1.65, -6.5], l1: [10.7, 1.65, -6.8] },
    // Beat 10 (30.10-31.65) MEDIUM: FULL striped Parachute snaps open above Goldsboro field against sky
    { t0: 30.10, t1: 31.65, fov: 54, p0: [-8.2, 8.6, 10.6], p1: [-7.8, 8.2, 10.0], l0: [-12.0, 8.4, 2.2], l1: [-12.0, 8.0, 2.2] },
    // Beat 11 (31.65-33.25) MACRO: Capacitor bank blue-white arcs & voltmeter surge
    { t0: 31.65, t1: 33.25, fov: 44, p0: [6.4, 2.2, -4.2], p1: [7.1, 2.25, -4.3], l0: [6.5, 1.95, -7.5], l1: [7.0, 1.95, -7.5] },
    // Beat 12 (33.25-36.15) MACRO: Sweeping track across SW-1 -> SW-2 -> SW-3 slamming RED ARMED (cleanly framed)
    { t0: 33.25, t1: 36.15, fov: 44, p0: [8.2, 2.45, -4.2], p1: [10.7, 2.45, -4.2], l0: [8.45, 2.35, -7.65], l1: [10.55, 2.35, -7.65] },
    // Beat 13 (36.15-39.35) MACRO: Extreme close-up on lone trembling SW-4 switch (cleanly framed)
    { t0: 36.15, t1: 39.35, fov: 42, p0: [11.45, 2.48, -4.75], p1: [11.65, 2.42, -5.05], l0: [11.65, 2.32, -7.65], l1: [11.65, 2.32, -7.65] },
    // Beat 14 (39.35-42.15) MCU: EOD Engineer exhaling relief, lowering flashlight cleanly as SW-4 stays green
    { t0: 39.35, t1: 42.15, fov: 48, p0: [10.6, 1.95, -0.9], p1: [11.0, 1.90, -1.4], l0: [10.9, 1.60, -6.2], l1: [11.0, 1.62, -6.5] },
    // Beat 15 (42.15-47.00) MACRO: WHAT IF impact jolt — SW-4 snaps to RED ARMED with spark burst!
    { t0: 42.15, t1: 47.00, fov: 44, p0: [11.2, 2.52, -4.55], p1: [11.65, 2.45, -4.95], l0: [11.65, 2.32, -7.65], l1: [11.65, 2.32, -7.65] },
    // Beat 16 (47.00-50.00) MEDIUM: Whip-flight through buildHoleWall blast door into War Room — Goldsboro blast ring
    { t0: 47.00, t1: 50.00, fov: 52, p0: [20.2, 2.65, 1.2], p1: [22.2, 2.55, 1.8], l0: [23.9, 1.55, -3.8], l1: [24.0, 1.55, -4.0] },
    // Beat 17 (50.00-53.70) MCU: 45-deg angled glide over East Coast map — FULL labels & plume to DC & NY
    { t0: 50.00, t1: 53.70, fov: 48, p0: [23.6, 4.15, 0.95], p1: [24.4, 4.05, 0.65], l0: [24.0, 1.15, -3.2], l1: [24.1, 1.15, -3.4] },
    // Beat 18 (53.70-58.00) WIDE: Dramatic pullback to full War Room — General & Officer in grim dread
    { t0: 53.70, t1: 55.85, fov: 50, p0: [21.6, 2.55, 1.8], p1: [22.8, 2.70, 2.6], l0: [24.0, 1.75, -4.4], l1: [24.0, 1.80, -4.6] },
    { t0: 55.85, t1: 58.00, fov: 58, p0: [26.2, 2.95, 3.8], p1: [24.0, 3.20, 4.8], l0: [24.0, 1.85, -4.8], l1: [24.0, 1.90, -5.0] }
  ];

  // Physical impact shakes ONLY (no idle wobble!)
  const IMPACTS = [
    { t: 11.2, dur: 0.36, amp: 0.16 },
    { t: 16.9, dur: 0.22, amp: 0.08 },
    { t: 30.35, dur: 0.22, amp: 0.10 },
    { t: 42.85, dur: 0.42, amp: 0.20 },
    { t: 47.45, dur: 0.52, amp: 0.22 }
  ];

  function evalCamera(t) {
    let idx = SHOTS.length - 1;
    for (let i = 0; i < SHOTS.length; i++) {
      if (t < SHOTS[i].t1) { idx = i; break; }
    }
    const s = SHOTS[idx];
    const u = clamp01((t - s.t0) / Math.max(0.01, s.t1 - s.t0));
    let px = lerp(s.p0[0], s.p1[0], u);
    let py = lerp(s.p0[1], s.p1[1], u);
    let pz = lerp(s.p0[2], s.p1[2], u);
    let lx = lerp(s.l0[0], s.l1[0], u);
    let ly = lerp(s.l0[1], s.l1[1], u);
    let lz = lerp(s.l0[2], s.l1[2], u);
    let fov = s.fov;

    // Smooth 0.38s whip-flight transition from previous beat (ZERO teleporting!)
    const whipDur = 0.34;
    if (idx > 0 && (t - s.t0) < whipDur) {
      const prev = SHOTS[idx - 1];
      const w = smootherstep(0, 1, (t - s.t0) / whipDur);
      px = lerp(prev.p1[0], px, w);
      py = lerp(prev.p1[1], py, w);
      pz = lerp(prev.p1[2], pz, w);
      lx = lerp(prev.l1[0], lx, w);
      ly = lerp(prev.l1[1], ly, w);
      lz = lerp(prev.l1[2], lz, w);
      fov = lerp(prev.fov, fov, w);
    }

    // Impact shake ONLY on real physical impacts
    let sx = 0, sy = 0;
    for (const imp of IMPACTS) {
      if (t >= imp.t && t < imp.t + imp.dur) {
        const dt = t - imp.t;
        const decay = 1 - dt / imp.dur;
        sx += Math.sin(dt * 95) * imp.amp * decay;
        sy += Math.cos(dt * 112) * imp.amp * decay * 0.75;
      }
    }

    // Track active whip-flight energy for crisp kinetic motion-blur streaks
    let whipEnergy = 0;
    if (idx > 0 && (t - s.t0) < whipDur) {
      whipEnergy = Math.sin(((t - s.t0) / whipDur) * Math.PI);
    }
    camera.userData.whipEnergy = whipEnergy;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.position.set(px + sx, py + sy, pz);
    camera.lookAt(lx, ly, lz);
  }

  // ==================== SYNCED 2D BOLD TAGALOG CAPTIONS (-2/60s LEAD) ====================
  const CAPTIONS = [
    { t0: 0.02, t1: 1.80, text: 'DALAWANG NUCLEAR', color: '#ffffff', accent: '#ff5233' },
    { t0: 1.80, t1: 3.30, text: 'BOMB NAHULOG', color: '#ffe359', accent: '#ff5233' },
    { t0: 3.77, t1: 5.35, text: 'ISANG MALIIT', color: '#ffffff', accent: '#ffd54a' },
    { t0: 5.35, t1: 6.95, text: 'NA SWITCH', color: '#ffe359', accent: '#ff5233' },
    { t0: 7.57, t1: 10.40, text: 'ENERO 1961', color: '#ffe359', accent: '#ffffff' },
    { t0: 10.87, t1: 13.50, text: 'NAGKAWATAK-WATAK', color: '#ff5c38', accent: '#ffffff' },
    { t0: 13.50, t1: 16.20, text: 'B-52 BOMBER', color: '#ffffff', accent: '#ff5233' },
    { t0: 16.72, t1: 19.60, text: '2 HYDROGEN BOMB', color: '#ffe359', accent: '#ff5233' },
    { t0: 20.17, t1: 22.20, text: '200x MAS MALAKAS', color: '#ff5c38', accent: '#ffe359' },
    { t0: 22.20, t1: 24.15, text: 'KAYSA HIROSHIMA', color: '#ffffff', accent: '#ff5233' },
    { t0: 24.62, t1: 27.95, text: 'BUMUBULUSOK!', color: '#ffe359', accent: '#ff5233' },
    { t0: 28.37, t1: 29.80, text: 'GUMANA ANG SEQUENCE', color: '#ff5c38', accent: '#ffffff' },
    { t0: 30.32, t1: 31.45, text: 'BUMUKAS PARACHUTE', color: '#ffe359', accent: '#ffffff' },
    { t0: 31.82, t1: 33.10, text: 'NAG-CHARGE KURYENTE', color: '#6be5ff', accent: '#ffffff' },
    { t0: 33.42, t1: 35.90, text: '3 SA 4 BUMIGAY', color: '#ff4733', accent: '#ffe359' },
    { t0: 36.37, t1: 39.15, text: '1 SWITCH NATIRA', color: '#ffe359', accent: '#ff4733' },
    { t0: 39.57, t1: 41.90, text: 'HINDI PUMITIK', color: '#6eff9c', accent: '#ffffff' },
    { t0: 42.42, t1: 44.75, text: 'PERO PAANO KUNG...', color: '#ff4733', accent: '#ffe359' },
    { t0: 45.12, t1: 46.75, text: 'GUMALAW ITO?!', color: '#ff3624', accent: '#ffffff' },
    { t0: 47.22, t1: 49.75, text: 'BURA ANG GOLDSBORO', color: '#ff5233', accent: '#ffe359' },
    { t0: 50.17, t1: 53.45, text: 'D.C. HANGGANG NY', color: '#ffe359', accent: '#ff4733' },
    { t0: 53.87, t1: 57.55, text: 'KALAHATI MAWAWALA', color: '#ff4733', accent: '#ffffff' }
  ];

  function drawHUD(t) {
    hctx.drawImage(renderer.domElement, 0, 0, W, H);
    hctx.save();
    hctx.scale(W / 1080, H / 1920);

    // Subtle cinematic vignette & red What-If tension grade (t >= 42.15s)
    const vig = hctx.createRadialGradient(540, 960, 367, 540, 960, 1305);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, t >= 42.15 ? 'rgba(42, 4, 4, 0.44)' : 'rgba(6, 10, 18, 0.36)');
    hctx.fillStyle = vig;
    hctx.fillRect(0, 0, 1080, 1920);
    if (grainPattern) { hctx.fillStyle = grainPattern; hctx.fillRect(0, 0, 1080, 1920); }

    // Comic speed lines on high-energy beats (hook dive, wing tear, SW-4 flip, blast)
    const speedIntensity =
      (t < 3.4 ? 0.25 : 0) +
      (t >= 11.1 && t < 12.6 ? 0.42 : 0) +
      (t >= 45.2 && t < 46.8 ? 0.48 : 0) +
      (t >= 47.3 && t < 48.8 ? 0.45 : 0);
    if (speedIntensity > 0.01) {
      hctx.save();
      hctx.translate(540, 960);
      hctx.strokeStyle = t >= 42.15 ? `rgba(255, 90, 50, ${speedIntensity})` : `rgba(255, 255, 255, ${speedIntensity})`;
      hctx.lineWidth = 4;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + Math.floor(t * 15) * 0.13;
        hctx.beginPath();
        hctx.moveTo(Math.cos(a) * 430, Math.sin(a) * 620);
        hctx.lineTo(Math.cos(a) * 760, Math.sin(a) * 1080);
        hctx.stroke();
      }
      hctx.restore();
    }

    // Crisp kinetic whip-pan streaks during active whip-flight camera transitions
    const we = camera.userData.whipEnergy || 0;
    if (we > 0.05) {
      hctx.save();
      hctx.fillStyle = `rgba(210, 228, 255, ${we * 0.22})`;
      hctx.fillRect(0, 0, 1080, 1920);
      hctx.strokeStyle = `rgba(255, 255, 255, ${we * 0.55})`;
      hctx.lineWidth = 6;
      for (let i = 0; i < 18; i++) {
        const yy = ((i * 113 + Math.floor(t * 60) * 47) % 1920);
        hctx.beginPath();
        hctx.moveTo(0, yy);
        hctx.lineTo(1080, yy + (i % 2 === 0 ? 40 : -40));
        hctx.stroke();
      }
      hctx.restore();
    }

    // Impact white-red flash at SW-4 flip (45.25s) and Goldsboro detonation (47.40s)
    if (t >= 45.25 && t < 45.55) {
      const a = (1 - (t - 45.25) / 0.30) * 0.55;
      hctx.fillStyle = `rgba(255, 100, 60, ${a})`;
      hctx.fillRect(0, 0, 1080, 1920);
    }
    if (t >= 47.40 && t < 47.85) {
      const a = (1 - (t - 47.40) / 0.45) * 0.65;
      hctx.fillStyle = `rgba(255, 240, 200, ${a})`;
      hctx.fillRect(0, 0, 1080, 1920);
    }

    // 2D Comic Tension Sweat Drop VFX on Beat 13 (trembling SW-4 tension)
    if (t >= 36.2 && t < 39.3) {
      const pulse = Math.sin((t - 36.2) * 8) * 10;
      hctx.save();
      hctx.translate(825, 580 + pulse);
      hctx.fillStyle = '#7ce4ff';
      hctx.strokeStyle = '#14121b';
      hctx.lineWidth = 8;
      hctx.beginPath();
      hctx.moveTo(0, -48);
      hctx.quadraticCurveTo(36, 12, 0, 42);
      hctx.quadraticCurveTo(-36, 12, 0, -48);
      hctx.closePath();
      hctx.fill(); hctx.stroke();
      hctx.restore();
    }

    // Bold 2D Comic Captions in lower-middle safe zone (Y = 76% = 1460px, clear of faces & signs)
    for (const c of CAPTIONS) {
      if (t >= c.t0 && t <= c.t1) {
        const age = t - c.t0;
        const pop = Math.min(1, age / 0.10);
        const sc = 0.88 + 0.12 * backOut(pop);
        hctx.save();
        hctx.translate(540, 1575);
        hctx.scale(sc, sc);
        hctx.font = '900 70px "Arial Black", Impact, sans-serif';
        hctx.textAlign = 'center';
        hctx.textBaseline = 'middle';
        hctx.lineJoin = 'round';
        // Drop shadow
        hctx.fillStyle = 'rgba(0,0,0,0.62)';
        hctx.fillText(c.text, 6, 8);
        // Thick comic outline
        hctx.strokeStyle = '#14121b';
        hctx.lineWidth = 18;
        hctx.strokeText(c.text, 0, 0);
        // Fill
        hctx.fillStyle = c.color;
        hctx.fillText(c.text, 0, 0);
        hctx.restore();
        break;
      }
    }
    hctx.restore();
  }

  // ==================== MAIN DETERMINISTIC ANIMATION LOOP drawAt(t) ====================
  function drawAt(t) {
    // 1. Living-World Secondary Motion (0.0s dead hold: clouds, wind sway, smoke/steam, blink, breath, VFX!)
    if (snapShadowCenter) snapShadowCenter(moonKey, camera.position.x, 0, camera.position.z);
    const windSway = Math.sin(t * 2.2) * 0.04;
    grassInst.rotation.z = windSway * 0.4;
    const actorBlink = ((t * 0.35) % 1) > 0.95 ? 1 : 0;
    const breathY = Math.sin(t * 3.1) * 0.015;
    // Reference 4-phase action verbs for physical locomotion & prop interaction
    const _walkRef = walkTo ? walkTo(t, 7.35, 10.2, [-9.5, 0.04, -2.5], [-9.5, 0.04, 1.2]) : null;
    const _pullRef = actionPull ? actionPull(t, 13.8, 16.0) : null;
    const _pushRef = actionPushProp ? actionPushProp(t, 45.1, 45.6) : null;
    windmillRotor.rotation.z = -t * 1.45;
    for (const m of motes) {
      m.position.x = m.userData.bx + Math.sin(t * m.userData.sp + m.userData.ph) * 0.35;
      m.position.y = m.userData.by + Math.cos(t * m.userData.sp * 0.8 + m.userData.ph) * 0.22;
    }
    for (const c of clouds) {
      c.position.x = c.userData.baseX + ((t * 1.35 * c.userData.speed) % 18) - 9;
    }
    reelL.rotation.z = -t * 3.8;
    reelR.rotation.z = -t * 3.8;
    radarScreen.rotation.z = -t * 2.4;

    // 2. B-52 Right Wing Shearing & Fire Plume (Beat 4+: t >= 11.15s)
    const tearP = smoothstep(11.15, 13.4, t);
    rightWing.position.set(0.85 + tearP * 3.8, 0.15 - tearP * 2.4, 0.2 - tearP * 4.5);
    rightWing.rotation.set(tearP * 0.9, -tearP * 0.65, -tearP * 1.35);
    const fireScale = smoothstep(10.95, 11.20, t) * (1 - smoothstep(20.2, 20.6, t));
    wingFireGroup.scale.setScalar(Math.max(0.0001, fireScale));
    const fireOn = fireScale > 0.01;
    wingFireLight.intensity = fireOn ? 6.5 + Math.sin(t * 38) * 2.0 : 0.0;
    if (fireOn) {
      for (const p of firePuffs) {
        const cyc = ((t * 1.6 + p.userData.ph) % 1.0);
        p.position.set(p.userData.vx * cyc, p.userData.vy * cyc, p.userData.vz * cyc);
        p.scale.setScalar(0.5 + cyc * 1.15);
      }
    }

    // Cockpit red alarm strobe (Beat 5: 13.6..16.5s)
    const cockpitAlert = t >= 13.45 && t < 16.55;
    const cockScale = smoothstep(13.40, 13.55, t) * (1 - smoothstep(16.45, 16.60, t));
    cockpitGroup.scale.setScalar(Math.max(0.0001, cockScale));
    pilot.mesh.scale.setScalar(Math.max(0.0001, cockScale * 0.96));
    weaponsOfficer.mesh.scale.setScalar(Math.max(0.0001, cockScale * 0.96));
    const b52Scale = (1 - cockScale) * smoothstep(10.1, 10.4, t) * (1 - smoothstep(20.2, 20.6, t));
    b52.scale.setScalar(Math.max(0.0001, b52Scale));
    const pulseC = cockpitAlert ? (Math.sin(t * 16) > 0 ? 1 : 0.15) : 0;
    cockpitAlarmLight.intensity = pulseC * 5.2;
    cockpitBeacon.scale.setScalar(cockpitAlert ? 1 : 0.0001);
    pilotYoke.rotation.z = cockpitAlert ? Math.sin(t * 22) * 0.42 : 0;

    // Bomb bay doors opening (Beat 6: t >= 16.5s)
    const bayOpen = smoothstep(16.5, 17.1, t);
    bayDoorL.rotation.z = -bayOpen * 1.35;
    bayDoorR.rotation.z = bayOpen * 1.35;

    // 3. Mark 39 Bombs continuous paths (Hook Dive -> Bomb Bay Drop -> Farm Descent + Parachute)
    if (t < 7.35) {
      // Beat 1 Hook: two bombs plummeting side-by-side through clouds
      bombAlpha.scale.setScalar(1); bombBeta.scale.setScalar(1); chuteGroup.scale.setScalar(0.0001);
      const drop = t * 0.65;
      bombAlpha.position.set(-0.68, 19.3 - drop * 0.35, -0.2);
      bombAlpha.rotation.set(0.22, t * 0.5, -0.18);
      bombBeta.position.set(0.75, 18.7 - drop * 0.35, -0.7);
      bombBeta.rotation.set(0.14, -t * 0.4, 0.12);
    } else if (t >= 16.4 && t < 24.4) {
      // Beat 6 Bomb Bay Drop
      bombAlpha.scale.setScalar(1); bombBeta.scale.setScalar(1); chuteGroup.scale.setScalar(0.0001);
      const dp = clamp01((t - 16.65) / 3.1);
      bombAlpha.position.set(-0.48, 18.1 - dp * 5.4, -2.5);
      bombAlpha.rotation.set(dp * 0.35, t * 0.4, 0.08);
      bombBeta.position.set(0.52, 18.1 - Math.max(0, dp - 0.1) * 4.8, -2.5);
      bombBeta.rotation.set(dp * 0.28, -t * 0.4, -0.1);
    } else if (t >= 24.4 && t < 32.0) {
      // Beat 8 & 10: Descending visibly over Goldsboro farm + full Parachute snap in open sky at 30.15s
      bombAlpha.scale.setScalar(1); bombBeta.scale.setScalar(0.0001);
      const chuteP = smoothstep(30.15, 30.55, t);
      /* smooth parachute scale */
      chuteGroup.scale.set(Math.max(0.0001, chuteP), Math.max(0.0001, chuteP), Math.max(0.0001, chuteP));
      const yFall = t < 28.2
        ? lerp(6.4, 3.8, clamp01((t - 24.4) / 3.8))
        : lerp(7.2, 6.2, clamp01((t - 30.15) / 1.5));
      bombAlpha.position.set(-12.0, yFall, 2.2);
      bombAlpha.rotation.set(0, 0, Math.sin(t * 4.2) * (chuteP > 0.1 ? 0.14 : 0.04));
    } else {
      bombAlpha.scale.setScalar(0.0001); bombBeta.scale.setScalar(0.0001);
    }

    // 200x Hiroshima Scale Rig visibility & pulsing (Beat 7)
    const srScale = smoothstep(19.55, 19.85, t) * (1 - smoothstep(24.5, 24.85, t));
    scaleRig.scale.setScalar(Math.max(0.0001, srScale));
    if (srScale > 0.01) {
      const grow = backOut(clamp01((t - 20.0) / 0.75));
      mk39Orb.scale.setScalar(0.15 + grow * 0.85 + Math.sin(t * 8) * 0.025);
      mk39Halo.scale.setScalar(0.15 + grow * 0.92 + Math.sin(t * 6) * 0.04);
    }

    // 4. Zone C Warhead Bay: Gears, Capacitor Surge, Voltmeter, 4 Switches
    const gearSpin = t >= 28.2 && t < 47.0;
    if (gearSpin) {
      gears[0].rotation.z = t * 4.8;
      gears[1].rotation.z = -t * 4.8;
    }
    const capSurge = t >= 31.65 && t < 36.2;
    for (let i = 0; i < electricArcs.length; i++) {
      const arcOn = capSurge && ((Math.floor(t * 28) + i) % 2 === 0);
      electricArcs[i].scale.setScalar(arcOn ? 1 : 0.0001);
      electricArcs[i].rotation.z = Math.sin(t * 45 + i * 2) * 0.45;
    }
    const voltP = smoothstep(31.7, 33.1, t);
    voltNeedlePivot.rotation.z = lerp(1.15, -1.05, voltP) + (capSurge ? Math.sin(t * 50) * 0.08 : 0);

    // 4-Switch state transitions
    const swArmedTimes = [33.40, 34.25, 35.10, 45.25];
    for (let i = 0; i < 4; i++) {
      const armed = t >= swArmedTimes[i];
      const flipP = smoothstep(swArmedTimes[i] - 0.04, swArmedTimes[i] + 0.12, t);
      let angle = lerp(0.55, -0.58, flipP); // +0.55 = DOWN (SAFE), -0.58 = UP (ARMED)
      // SW-4 trembles intensely during Beat 2 (hook), Beat 13 (tension), and Beat 15 (pre-flip jolt)
      if (i === 3 && !armed && ((t >= 3.55 && t < 7.35) || (t >= 36.15 && t < 39.35) || (t >= 42.2 && t < 45.25))) {
        const amp = t >= 42.2 ? 0.16 : 0.085;
        angle += Math.sin(t * 48) * amp;
      }
      switches[i].pivot.rotation.x = angle;
      switches[i].ledMat.color.set(armed ? '#ff2418' : '#22e56b');
      switches[i].ledMat.emissive.set(armed ? '#ff2418' : '#22e56b');
    }

    // SW-4 Spark Burst & Bay Red Alarm (What If: t >= 42.2s)
    const sparkAge = t - 45.25;
    const spOn = sparkAge >= 0 && sparkAge < 0.75;
    sw4Sparks.scale.setScalar(spOn ? 1 : 0.0001);
    if (spOn) {
      const u = sparkAge / 0.75;
      for (const sp of sparkLines) {
        sp.position.set(sp.userData.dx * u * sp.userData.sp, sp.userData.dy * u * sp.userData.sp, u * 0.5);
        sp.scale.setScalar(1 - u * 0.7);
      }
    }
    bayAlarmLight.intensity = (t >= 33.4 && t < 39.35) ? 3.2 : (t >= 42.2 && t < 47.2 ? 6.5 * (0.5 + 0.5 * Math.sin(t * 20)) : 0);

    // 5. Zone D War Room: Tactical Map Animation & Red DEFCON Strobe
    const blastP = smoothstep(47.35, 49.8, t);
    const plumeP = smoothstep(50.0, 53.5, t);
    const crimsonP = smoothstep(53.7, 57.2, t);
    if (t >= 46.5) {
      redrawTacticalMap(blastP, plumeP, crimsonP);
      blastDome.material.opacity = blastP * 0.34 * (1 - crimsonP * 0.35);
      blastDome.scale.set(0.3 + blastP * 1.45, 0.18 + blastP * 0.48, 0.3 + blastP * 1.45);
      warRoomAlertLight.intensity = 4.8 * (0.45 + 0.55 * Math.sin(t * 14));
    } else {
      blastDome.material.opacity = 0;
      warRoomAlertLight.intensity = 0;
    }

    // 6. Evaluate Camera FIRST so all 2D stickman billboards face camera cleanly
    evalCamera(t);

    // 6a. Farmer (Zone A): walks out from porch (7.35-10.6s), then looks up in TERROR & stumbles back (24.4-28.2s)
    {
      let fx = -9.5, fz = -2.5, fLean = 0, fTilt = 0, fExpr = 'happy';
      let fHands = [[-0.28, 0.56], [0.28, 0.56]];
      let fFeet = [[-0.14, 0.02], [0.14, 0.02]];
      let fMouth = 0;
      if (t < 10.6) {
        const w = clamp01((t - 7.35) / 2.8);
        fx = -9.5;
        fz = lerp(-2.5, 1.2, w);
        const stride = w < 0.98 ? Math.sin(t * 7.5) * 0.16 : 0;
        fFeet = [[-0.14 - stride, 0.02 + Math.max(0, stride * 0.4)], [0.14 + stride, 0.02 + Math.max(0, -stride * 0.4)]];
        fHands = [[-0.28 + stride * 0.6, 0.58], [0.28 - stride * 0.6, 0.58]];
        fTilt = w > 0.85 ? 0.16 : 0;
        fExpr = w > 0.85 ? 'surprised' : 'happy';
      } else {
        const p = clamp01((t - 24.4) / 3.6);
        fx = lerp(-9.5, -10.8, p);
        fz = lerp(1.2, 2.8, p);
        const frantic = Math.sin(t * 22) * 0.12;
        fLean = -0.14 - p * 0.08;
        fTilt = -0.24;
        fHands = [[-0.42, 1.25 + frantic], [0.42, 1.32 - frantic]];
        fFeet = [[-0.20 + Math.sin(t * 10) * 0.1, 0.02], [0.20 - Math.sin(t * 10) * 0.1, 0.02]];
        fExpr = 'surprised';
        fMouth = 0.85;
      }
      farmer.pose(camera, { at: [fx, 0.04, fz], floor: 0.04, hip: [0, 0.46 + breathY], lean: fLean, tilt: fTilt, blink: actorBlink, expression: fExpr, hands: fHands, feet: fFeet, mouth: fMouth });
      syncHeadgear(farmerHat, fLean, fTilt, breathY);
    }

    // 6b. Pilot & Weapons Officer (Zone B Cockpit): full panic/scream wrestling controls
    {
      const jolt = Math.sin(t * 26);
      pilot.pose(camera, {
        at: [-0.68, 18.22, 1.15], floor: 18.22,
        lean: 0.12 + jolt * 0.05, tilt: jolt * 0.12,
        hands: [[-0.50, 1.28 + jolt * 0.12], [0.48, 1.32 - jolt * 0.12]],
        expression: 'surprised', mouth: 0.95
      });
      syncHeadgear(pilotHat, 0.12 + jolt * 0.05, jolt * 0.12, 0);
      weaponsOfficer.pose(camera, {
        at: [0.68, 18.22, 1.15], floor: 18.22,
        lean: -0.12 - jolt * 0.05, tilt: -jolt * 0.10,
        hands: [[-0.50, 1.32 + jolt * 0.12], [0.48, 1.30 - jolt * 0.12]],
        expression: 'surprised', mouth: 0.92
      });
      syncHeadgear(weaponsHat, -0.12 - jolt * 0.05, -jolt * 0.10, 0);
    }

    // 6c. EOD Engineer (Zone C Warhead Bay) + STRICT Hand-Anchored 3D Flashlight Lifecycle!
    {
      let ex = 7.8, ez = -4.6, eLean = 0.10, eExpr = 'angry', eMouth = 0.2;
      let eHands = [[-0.28, 0.56], [0.38, 0.95]];
      let holdingActive = true;
      if (t < 36.15) {
        const u = clamp01((t - 28.2) / 7.5);
        ex = lerp(9.6, 10.35, u);
        ez = lerp(-5.1, -5.4, u);
        eLean = 0.12;
        eHands = [[-0.44, 0.92], [0.50, 1.18 + Math.sin(t * 4) * 0.04]];
        eExpr = t >= 33.4 ? 'surprised' : 'angry';
        eMouth = t >= 33.4 ? 0.75 : 0.15;
      } else if (t < 39.35) {
        ex = 10.35; ez = -5.4; eLean = 0.06;
        eHands = [[-0.38, 1.18], [0.42, 0.98]];
        eExpr = 'surprised';
        eMouth = 0.65;
      } else if (t < 42.15) {
        // Relief beat: exhales & lowers flashlight cleanly to waist (ZERO ghost-swing!)
        const r = smoothstep(39.35, 40.3, t);
        ex = 10.35; ez = -5.4; eLean = lerp(0.06, -0.04, r);
        eHands = [[-0.30, 0.54], [lerp(0.42, 0.34, r), lerp(0.98, 0.52, r)]];
        eExpr = 'happy';
        eMouth = 0;
        holdingActive = false;
      } else {
        // What-If shockwave recoil: full terror!
        const rec = clamp01((t - 42.2) / 1.8);
        ex = lerp(10.35, 9.7, rec);
        ez = lerp(-5.4, -4.8, rec);
        eLean = -0.18;
        eHands = [[-0.44, 1.32], [0.44, 1.24]];
        eExpr = 'surprised';
        eMouth = 0.95;
        holdingActive = false;
      }
      const eRes = eodEngineer.pose(camera, { at: [ex, 0.14, ez], floor: 0.14, lean: eLean, expression: eExpr, hands: eHands, mouth: eMouth });
      syncHeadgear(eodHat, eLean, 0, 0);
      if (eRes && eRes.hands && eRes.hands[1]) {
        flashlight.position.copy(eRes.hands[1]);
        flashlight.rotation.set(0, holdingActive ? -0.45 : -0.1, holdingActive ? 0.12 : -0.95);
      }
    }

    // 6d. Air Force General & Radar Officer (Zone D War Room) + Hand-Anchored 3D Map Pointer!
    {
      const shock = clamp01((t - 47.4) / 1.4);
      const dread = clamp01((t - 53.7) / 2.2);
      const gx = lerp(22.75, 22.6, dread);
      const gz = lerp(-5.25, -5.05, dread);
      const gHands = dread > 0.45
        ? [[-0.42, 1.12], [0.42, 1.02]]
        : [[-0.46, 1.32], [0.50, 1.24 + Math.sin(t * 6) * 0.05]];
      const gRes = general.pose(camera, {
        at: [gx, 0.42, gz], floor: 0.42, lean: lerp(0.10, -0.04, dread),
        hands: gHands, expression: dread > 0.45 ? 'sad' : 'surprised', mouth: dread > 0.45 ? 0 : 0.85
      });
      syncHeadgear(generalHat, lerp(0.10, -0.04, dread), 0, 0);
      if (gRes && gRes.hands && gRes.hands[1]) {
        mapPointer.position.copy(gRes.hands[1]);
        mapPointer.rotation.set(0, -0.25, dread > 0.45 ? -0.95 : -0.22);
      }

      const rx = lerp(25.35, 25.25, shock);
      const rz = lerp(-5.25, -5.15, shock);
      radarOfficer.pose(camera, {
        at: [rx, 0.42, rz], floor: 0.42, lean: -0.12,
        hands: [[-0.48, 1.34], [0.48, 1.32 + Math.sin(t * 14) * 0.06]],
        expression: 'surprised', mouth: 0.88
      });
      syncHeadgear(radarHat, -0.12, 0, 0);
    }

    // 7. Render + 2D Comic HUD
    renderer.render(scene, camera);
    drawHUD(t);
  }

  // Initial frame
  drawAt(0);
  return {
    title: '1961 Goldsboro B-52 Broken Arrow',
    duration: 58.0,
    fps: 60,
    width: W,
    height: H,
    ready: Promise.resolve(),
    drawAt,
    scene,
    camera,
    renderer: { domElement: outCanvas }
  };
}
createStory.width = 1080;
createStory.height = 1920;
