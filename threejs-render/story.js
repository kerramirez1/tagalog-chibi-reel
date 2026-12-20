// Ang Huling Tren sa Estasyon (1952) — V2 BLENDER-PARITY REMASTER
// 1080x1920 @ 60 fps, 30.0s — Fresnel Soft Light Shafts, Lit 2D Characters, Procedural PBR Bump/Roughness Maps,
// 3-Layer Set Dressing + Far City Skyline, Soft Painterly Sprite Steam, True Window Occlusion & Sign Safe-Zone.

function createStory(T, cv, w, h) {
  const DURATION = 30.0;

  // ── 1. RENDERER (WebGL + ACESFilmic + PCFSoftShadowMap + 2D HUD Composite) ──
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
  const { mix, backOut, shake, limb, inked, truss } = S;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };

  const scene = new T.Scene();
  scene.background = new T.Color(0x090e1e);
  scene.fog = new T.FogExp2(0x0a1024, 0.020);

  const camera = new T.PerspectiveCamera(45, w / h, 0.15, 180);

  // ── 2. BLENDER-PARITY LIGHTING + FRESNEL SOFT VOLUMETRIC SHAFTS ──
  const hemi = new T.HemisphereLight(0x364f8a, 0x0c0b18, 0.34);
  scene.add(hemi);

  const moonKey = new T.DirectionalLight(0x9ac4ff, 1.55);
  moonKey.position.set(-12, 18, 14);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(2048, 2048);
  moonKey.shadow.camera.near = 1;
  moonKey.shadow.camera.far = 65;
  moonKey.shadow.camera.left = -22;
  moonKey.shadow.camera.right = 22;
  moonKey.shadow.camera.top = 22;
  moonKey.shadow.camera.bottom = -22;
  moonKey.shadow.bias = -0.0004;
  scene.add(moonKey);

  // Fake bounce lights (cool cyan wet-puddle bounce + warm amber counter bounce + train cab fill)
  const puddleBounce = new T.PointLight(0x4589b8, 1.5, 16, 1.6);
  puddleBounce.position.set(-1.5, 0.45, 7.2);
  scene.add(puddleBounce);

  const boothBounce = new T.PointLight(0xffb057, 2.5, 12, 1.45);
  boothBounce.position.set(0.0, 1.35, -2.6);
  scene.add(boothBounce);

  const platformFill = new T.PointLight(0x7aa8e8, 1.6, 14, 1.6);
  platformFill.position.set(-0.5, 2.2, 10.6);
  scene.add(platformFill);

  function makeGlowLamp(parent, pos, opts = {}) {
    const { color = 0xffc86e, bulbRadius = 0.14, haloSize = 2.1, intensity = 5.6, distance = 15, decay = 1.5 } = opts;
    const grp = new T.Group();
    grp.position.set(...pos);
    const bulb = new T.Mesh(
      new T.SphereGeometry(bulbRadius, 14, 12),
      new T.MeshBasicMaterial({ color: 0xfff6dc })
    );
    grp.add(bulb);
    const hcv = document.createElement('canvas'); hcv.width = hcv.height = 128;
    const cx = hcv.getContext('2d');
    const col = new T.Color(color);
    const r = Math.round(col.r * 255), g = Math.round(col.g * 255), b = Math.round(col.b * 255);
    const grad = cx.createRadialGradient(64, 64, 3, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,252,238,0.98)');
    grad.addColorStop(0.24, `rgba(${r},${g},${b},0.65)`);
    grad.addColorStop(0.60, `rgba(${r},${g},${b},0.18)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    cx.fillStyle = grad; cx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(hcv); tex.colorSpace = T.SRGBColorSpace;
    const halo = new T.Sprite(new T.SpriteMaterial({
      map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false
    }));
    halo.scale.setScalar(haloSize);
    grp.add(halo);
    const light = new T.PointLight(color, intensity, distance, decay);
    grp.add(light);
    parent.add(grp);
    return { group: grp, bulb, halo, light };
  }

  // UPGRADE 1: Fresnel Soft-Edge Volumetric Light Shaft Shader (no hard triangle cone edges!)
  function makeLightShaft(parent, from, to, opts = {}) {
    const { color = 0xffd584, topRadius = 0.28, bottomRadius = 2.5, opacity = 0.28, softness = 2.0 } = opts;
    const A = new T.Vector3(...from), B = new T.Vector3(...to);
    const dir = B.clone().sub(A), len = dir.length();
    const geo = new T.CylinderGeometry(topRadius, bottomRadius, len, 32, 1, true);
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      uniforms: {
        uColor: { value: new T.Color(color) },
        uOpacity: { value: opacity },
        uSoftness: { value: softness }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNorm;
        varying vec3 vView;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNorm = normalize(normalMatrix * normal);
          vView = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uSoftness;
        varying vec2 vUv;
        varying vec3 vNorm;
        varying vec3 vView;
        void main() {
          float fresnel = pow(abs(dot(normalize(vNorm), normalize(vView))), uSoftness);
          float vFade = smoothstep(0.0, 0.86, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
          float alpha = fresnel * vFade * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.copy(A).lerp(B, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir.normalize());
    parent.add(mesh);
    return mesh;
  }

  // UPGRADE 5A: Soft Painterly Radial Sprite Smoke/Steam (zero blocky low-poly spheres!)
  function makeSoftSmokeTex(color = 0xdbe6f8) {
    const scv = document.createElement('canvas'); scv.width = scv.height = 128;
    const cx = scv.getContext('2d');
    const col = new T.Color(color);
    const r = Math.round(col.r * 255), g = Math.round(col.g * 255), b = Math.round(col.b * 255);
    const grad = cx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.85)`);
    grad.addColorStop(0.42, `rgba(${r},${g},${b},0.42)`);
    grad.addColorStop(0.78, `rgba(${r},${g},${b},0.10)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    cx.fillStyle = grad; cx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(scv); tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // ── 3. UPGRADE 3: PROCEDURAL PBR TEXTURES ({ map, bumpMap, roughnessMap }) ──
  function wrapTex(c2, rx = 3, ry = 3, isColor = true) {
    const tex = new T.CanvasTexture(c2);
    if (isColor) tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(rx, ry);
    return tex;
  }

  function makePbrCobble(rx = 6, ry = 5) {
    let seed = 1952; const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const cC = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cC.width = cC.height = cB.width = cB.height = cR.width = cR.height = 512;
    const ctx = cC.getContext('2d'), btx = cB.getContext('2d'), rtx = cR.getContext('2d');
    ctx.fillStyle = '#121622'; ctx.fillRect(0, 0, 512, 512);
    btx.fillStyle = '#181818'; btx.fillRect(0, 0, 512, 512);
    rtx.fillStyle = '#585858'; rtx.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 16; r++) {
      const y = r * 32, off = (r % 2) * 24;
      for (let col = -1; col < 12; col++) {
        const x = col * 48 + off, v = Math.floor(28 + rnd() * 24);
        ctx.fillStyle = `rgb(${v},${v + 5},${v + 16})`; ctx.fillRect(x + 2, y + 2, 44, 28);
        const bv = Math.floor(170 + rnd() * 65);
        btx.fillStyle = `rgb(${bv},${bv},${bv})`; btx.fillRect(x + 3, y + 3, 42, 26);
        const rv = Math.floor(32 + rnd() * 58);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`; rtx.fillRect(x + 2, y + 2, 44, 28);
      }
    }
    return { map: wrapTex(cC, rx, ry, true), bumpMap: wrapTex(cB, rx, ry, false), roughnessMap: wrapTex(cR, rx, ry, false) };
  }

  function makePbrWood(base = '#56331d', line = '#241208', rx = 3, ry = 3) {
    let seed = 104; const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const cC = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cC.width = cC.height = cB.width = cB.height = cR.width = cR.height = 256;
    const ctx = cC.getContext('2d'), btx = cB.getContext('2d'), rtx = cR.getContext('2d');
    ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
    btx.fillStyle = '#909090'; btx.fillRect(0, 0, 256, 256);
    rtx.fillStyle = '#5c5c5c'; rtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.09)' : 'rgba(255,215,170,0.05)'; ctx.fillRect(0, y, 256, 32);
      ctx.strokeStyle = line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
      btx.strokeStyle = '#1e1e1e'; btx.lineWidth = 3; btx.beginPath(); btx.moveTo(0, y); btx.lineTo(256, y); btx.stroke();
      rtx.strokeStyle = '#d4d4d4'; rtx.lineWidth = 3; rtx.beginPath(); rtx.moveTo(0, y); rtx.lineTo(256, y); rtx.stroke();
      for (let g = 0; g < 14; g++) {
        const gy = y + rnd() * 30;
        btx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
        btx.fillRect(0, gy, 256, 1.6);
      }
    }
    return { map: wrapTex(cC, rx, ry, true), bumpMap: wrapTex(cB, rx, ry, false), roughnessMap: wrapTex(cR, rx, ry, false) };
  }

  function makePbrBrick(rx = 3, ry = 2) {
    let seed = 88; const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const cC = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cC.width = cC.height = cB.width = cB.height = cR.width = cR.height = 256;
    const ctx = cC.getContext('2d'), btx = cB.getContext('2d'), rtx = cR.getContext('2d');
    ctx.fillStyle = '#191422'; ctx.fillRect(0, 0, 256, 256);
    btx.fillStyle = '#1d1d1d'; btx.fillRect(0, 0, 256, 256);
    rtx.fillStyle = '#ededed'; rtx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 12; r++) {
      const y = r * 22, off = (r % 2) * 24;
      for (let col = -1; col < 7; col++) {
        const x = col * 48 + off, v = Math.floor(40 + rnd() * 26);
        ctx.fillStyle = `rgb(${v + 30},${v + 2},${v + 6})`; ctx.fillRect(x + 2, y + 2, 44, 18);
        const bv = Math.floor(175 + rnd() * 55);
        btx.fillStyle = `rgb(${bv},${bv},${bv})`; btx.fillRect(x + 3, y + 3, 42, 16);
        const rv = Math.floor(160 + rnd() * 55);
        rtx.fillStyle = `rgb(${rv},${rv},${rv})`; rtx.fillRect(x + 2, y + 2, 44, 18);
      }
    }
    return { map: wrapTex(cC, rx, ry, true), bumpMap: wrapTex(cB, rx, ry, false), roughnessMap: wrapTex(cR, rx, ry, false) };
  }

  function makeSignTex(title, sub = '', bg = '#191324', fg = '#ffe49e', border = '#f6b94c') {
    const c2 = document.createElement('canvas'); c2.width = 512; c2.height = 160;
    const cx = c2.getContext('2d');
    cx.fillStyle = bg; cx.fillRect(0, 0, 512, 160);
    cx.strokeStyle = border; cx.lineWidth = 10; cx.strokeRect(8, 8, 496, 144);
    cx.fillStyle = fg; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = 'bold 50px sans-serif';
    cx.fillText(title, 256, sub ? 62 : 82);
    if (sub) {
      cx.font = 'bold 28px sans-serif'; cx.fillStyle = '#ffcb6b';
      cx.fillText(sub, 256, 116);
    }
    const tex = new T.CanvasTexture(c2); tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function makePosterTex(title, lines, accent = '#9e2a2b', bg = '#efe0be') {
    const c2 = document.createElement('canvas'); c2.width = 256; c2.height = 320;
    const cx = c2.getContext('2d');
    cx.fillStyle = bg; cx.fillRect(0, 0, 256, 320);
    cx.fillStyle = accent; cx.fillRect(14, 14, 228, 56);
    cx.fillStyle = '#fff5dc'; cx.font = 'bold 26px sans-serif'; cx.textAlign = 'center';
    cx.fillText(title, 128, 50);
    cx.fillStyle = '#241d2c'; cx.font = 'bold 19px sans-serif';
    lines.forEach((ln, i) => cx.fillText(ln, 128, 118 + i * 42));
    const tex = new T.CanvasTexture(c2); tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // Animated Glowing Station Clock
  const clockCv = document.createElement('canvas'); clockCv.width = clockCv.height = 256;
  const clockCtx = clockCv.getContext('2d');
  const clockTex = new T.CanvasTexture(clockCv); clockTex.colorSpace = T.SRGBColorSpace;
  function updateClockFace(t) {
    const cx = clockCtx;
    cx.clearRect(0, 0, 256, 256);
    cx.fillStyle = '#fff5dc';
    cx.beginPath(); cx.arc(128, 128, 118, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#181527'; cx.lineWidth = 14; cx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      cx.beginPath();
      cx.moveTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90);
      cx.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106);
      cx.lineWidth = i % 3 === 0 ? 8 : 4; cx.stroke();
    }
    const mins = 58.2 + clamp(t / 18.0) * 1.8;
    const minAng = (mins / 60) * Math.PI * 2;
    const hrAng = ((11 + mins / 60) / 12) * Math.PI * 2;
    cx.strokeStyle = '#181527'; cx.lineCap = 'round';
    cx.lineWidth = 10; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.sin(hrAng) * 56, 128 - Math.cos(hrAng) * 56); cx.stroke();
    cx.lineWidth = 7; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.sin(minAng) * 84, 128 - Math.cos(minAng) * 84); cx.stroke();
    const secAng = ((Math.floor(t * 2) * 0.5) % 60 / 60) * Math.PI * 2;
    cx.strokeStyle = '#d62828'; cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.sin(secAng) * 90, 128 - Math.cos(secAng) * 90); cx.stroke();
    clockTex.needsUpdate = true;
  }

  // PBR Materials with bumpMap + roughnessMap
  const cobblePBR = makePbrCobble(6, 5);
  const wetCobbleMat = new T.MeshStandardMaterial({ ...cobblePBR, bumpScale: 0.04, roughness: 0.55, metalness: 0.25 });
  const puddleMat = new T.MeshStandardMaterial({ color: 0x192a46, roughness: 0.08, metalness: 0.70, transparent: true, opacity: 0.72 });
  const woodFloorPBR = makePbrWood('#4e2d1a', '#221007', 3, 3);
  const woodFloorMat = new T.MeshStandardMaterial({ ...woodFloorPBR, bumpScale: 0.025, roughness: 0.45, metalness: 0.08 });
  const counterPBR = makePbrWood('#6e4124', '#2a1509', 2, 2);
  const counterMat = new T.MeshStandardMaterial({ ...counterPBR, bumpScale: 0.028, roughness: 0.36, metalness: 0.10 });
  const darkWoodMat = new T.MeshStandardMaterial({ color: 0x331b10, roughness: 0.52, metalness: 0.06 });
  const wainscotMat = new T.MeshStandardMaterial({ color: 0x472818, roughness: 0.58, metalness: 0.05 });
  const brickPBR = makePbrBrick(3, 2);
  const brickMat = new T.MeshStandardMaterial({ ...brickPBR, bumpScale: 0.05, roughness: 0.92, metalness: 0.03 });
  const ironMat = new T.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.34, metalness: 0.72 });
  const brassMat = new T.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.24, metalness: 0.85 });
  const yellowMat = new T.MeshStandardMaterial({ color: 0xe6b83a, roughness: 0.62 });
  const trackBedMat = new T.MeshStandardMaterial({ color: 0x131621, roughness: 0.92 });

  function addBox(parent, size, mat, pos, cast = true, recv = true, outline = true) {
    const m = new T.Mesh(new T.BoxGeometry(...size), mat);
    m.position.set(...pos);
    m.castShadow = cast; m.receiveShadow = recv;
    if (outline) inked(m, 22, 0x120f1e);
    parent.add(m);
    return m;
  }

  // ── 4. CONNECTED 3-ZONE 3D WORLD + UPGRADE 4 (3-LAYER SET DRESSING & FAR CITY SKYLINE) ──
  // Zone A: Rain-Slicked Platform
  const platFloor = new T.Mesh(new T.PlaneGeometry(24, 10.5), wetCobbleMat);
  platFloor.rotation.x = -Math.PI / 2; platFloor.position.set(0, 0, 7.2);
  platFloor.receiveShadow = true; scene.add(platFloor);

  addBox(scene, [24, 0.04, 0.32], yellowMat, [0, 0.02, 11.7], false, true, false);
  addBox(scene, [24, 0.9, 0.4], ironMat, [0, -0.45, 12.25], false, true, true);

  for (const [px, pz, rx, rz] of [[-1.6, 8.3, 1.4, 0.75], [2.4, 7.6, 1.15, 0.62], [-4.2, 6.4, 1.3, 0.68]]) {
    const pud = new T.Mesh(new T.CircleGeometry(1, 24), puddleMat);
    pud.rotation.x = -Math.PI / 2; pud.position.set(px, 0.015, pz);
    pud.scale.set(rx, rz, 1); pud.receiveShadow = true; scene.add(pud);
  }

  // Steel Canopy Trusses
  truss(scene, [-5.6, 0, 9.8], [-5.6, 4.9, 9.8], 0.52, 6, ironMat, 0.055, true);
  truss(scene, [5.6, 0, 9.8], [5.6, 4.9, 9.8], 0.52, 6, ironMat, 0.055, true);
  truss(scene, [-5.6, 4.9, 9.8], [5.6, 4.9, 9.8], 0.55, 8, ironMat, 0.055, true);
  addBox(scene, [16, 0.22, 8.8], darkWoodMat, [0, 5.25, 6.2], true, true, true);

  // Foreground Wooden Bench + Vintage Inked Trash Bin + Stacked Luggage on Platform
  const bench = new T.Group(); bench.position.set(-3.3, 0, 8.4);
  addBox(bench, [2.1, 0.10, 0.65], counterMat, [0, 0.52, 0]);
  addBox(bench, [2.1, 0.55, 0.09], counterMat, [0, 0.92, -0.28]);
  addBox(bench, [0.12, 0.52, 0.56], ironMat, [-0.85, 0.26, 0]);
  addBox(bench, [0.12, 0.52, 0.56], ironMat, [0.85, 0.26, 0]);
  scene.add(bench);
  const bin = new T.Mesh(new T.CylinderGeometry(0.28, 0.23, 0.72, 12), ironMat);
  bin.position.set(-4.65, 0.36, 8.35); bin.castShadow = true; inked(bin, 24); scene.add(bin);
  addBox(scene, [0.78, 0.44, 0.48], new T.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.7 }), [-2.5, 0.22, 5.5]);

  // Swinging hanging "ESTASYON 1952" sign
  const signPivot = new T.Group(); signPivot.position.set(0, 4.8, 9.4);
  const signBoard = new T.Mesh(
    new T.BoxGeometry(3.2, 0.88, 0.14),
    new T.MeshBasicMaterial({ map: makeSignTex('ESTASYON 1952', 'HULING BIYAHE • 12:00') })
  );
  signBoard.position.set(0, -0.62, 0); inked(signBoard, 24);
  signPivot.add(signBoard);
  scene.add(signPivot);

  // Platform Iron Glowing Lamps + Fresnel Soft Volumetric Light Shafts
  const platLamps = [];
  for (const lx of [-3.4, 3.1]) {
    addBox(scene, [0.14, 4.6, 0.14], ironMat, [lx, 2.3, 6.4]);
    addBox(scene, [0.5, 0.18, 0.5], ironMat, [lx, 4.55, 6.4]);
    platLamps.push(makeGlowLamp(scene, [lx, 4.30, 6.4], {
      color: 0xffc669, bulbRadius: 0.15, haloSize: 2.3, intensity: 5.8, distance: 15, decay: 1.5
    }));
    makeLightShaft(scene, [lx, 4.26, 6.4], [lx, 0.0, 6.8], {
      color: 0xffcf7a, topRadius: 0.30, bottomRadius: 2.6, opacity: 0.26, softness: 2.1
    });
  }
  // Soft Fresnel Moonlight Shaft
  makeLightShaft(scene, [-6.8, 8.2, 11.2], [-0.4, 0.0, 7.6], {
    color: 0x7cb2ff, topRadius: 0.75, bottomRadius: 3.3, opacity: 0.18, softness: 2.2
  });

  // Zone B: Cozy Warm Ticket Booth Interior + 3-LAYER SET DRESSING!
  const boothFloor = new T.Mesh(new T.PlaneGeometry(11.5, 9.0), woodFloorMat);
  boothFloor.rotation.x = -Math.PI / 2; boothFloor.position.set(0, 0.01, -2.0);
  boothFloor.receiveShadow = true; scene.add(boothFloor);

  // Facade + wide open doorway
  addBox(scene, [4.6, 5.4, 0.45], brickMat, [-4.2, 2.7, 2.2]);
  addBox(scene, [4.6, 5.4, 0.45], brickMat, [4.2, 2.7, 2.2]);
  addBox(scene, [4.2, 1.8, 0.45], brickMat, [0, 4.5, 2.2]);
  addBox(scene, [0.22, 3.65, 0.56], darkWoodMat, [-1.9, 1.82, 2.2]);
  addBox(scene, [0.22, 3.65, 0.56], darkWoodMat, [1.9, 1.82, 2.2]);
  addBox(scene, [4.05, 0.22, 0.56], darkWoodMat, [0, 3.65, 2.2]);

  // Booth interior walls & ceiling
  addBox(scene, [0.4, 5.2, 9.0], brickMat, [-5.2, 2.6, -2.0]);
  addBox(scene, [0.4, 5.2, 9.0], brickMat, [5.2, 2.6, -2.0]);
  addBox(scene, [10.8, 5.2, 0.4], brickMat, [0, 2.6, -6.2]);
  addBox(scene, [10.8, 0.3, 9.0], darkWoodMat, [0, 5.05, -2.0], false, true, false);

  // LAYER 1 SET DRESSING: Back-wall Wainscoting, Baseboards, Chair Rail, Crown Molding & Pilasters!
  addBox(scene, [10.2, 1.35, 0.08], wainscotMat, [0, 0.68, -5.96]);
  addBox(scene, [10.2, 0.10, 0.16], darkWoodMat, [0, 1.38, -5.94]);
  addBox(scene, [10.2, 0.20, 0.18], darkWoodMat, [0, 4.82, -5.94]);
  for (const px of [-3.5, -0.45, 2.75]) {
    addBox(scene, [0.24, 4.9, 0.18], darkWoodMat, [px, 2.45, -5.92]);
  }

  // LAYER 2 SET DRESSING: Framed Vintage Posters flanking the glowing clock!
  const poster1 = new T.Group(); poster1.position.set(1.55, 2.85, -5.92);
  addBox(poster1, [1.18, 1.48, 0.08], darkWoodMat, [0, 0, 0]);
  const p1Paper = new T.Mesh(
    new T.PlaneGeometry(1.06, 1.36),
    new T.MeshStandardMaterial({ map: makePosterTex('BIYAHE 1952', ['08:00  TUTUBAN', '14:00  MALOLOS', '19:30  SAN FERNANDO', '23:59  LAST TRIP'], '#8f2d2d'), roughness: 0.8 })
  );
  p1Paper.position.z = 0.045; poster1.add(p1Paper); scene.add(poster1);

  const poster2 = new T.Group(); poster2.position.set(-3.1, 2.75, -5.92);
  addBox(poster2, [0.98, 1.24, 0.08], darkWoodMat, [0, 0, 0]);
  const p2Paper = new T.Mesh(
    new T.PlaneGeometry(0.88, 1.14),
    new T.MeshStandardMaterial({ map: makePosterTex('PAALALA', ['MAG-INGAT SA', 'HULING BIYAHE', 'NO REFUND!', 'SALAMAT PO'], '#284b63', '#f5ebd1'), roughness: 0.8 })
  );
  p2Paper.position.z = 0.045; poster2.add(p2Paper); scene.add(poster2);

  // Wooden ticket rack & back shelf on rear wall
  addBox(scene, [2.4, 0.10, 0.36], counterMat, [1.2, 1.65, -5.78]);
  addBox(scene, [0.44, 0.34, 0.24], new T.MeshStandardMaterial({ color: 0x7c2d2d, roughness: 0.72 }), [0.45, 1.87, -5.78]);
  addBox(scene, [0.38, 0.28, 0.22], new T.MeshStandardMaterial({ color: 0x2c4e6b, roughness: 0.72 }), [0.95, 1.84, -5.78]);

  // Ticket counter + brass grille dividers + LAYER 2 COUNTER CLUTTER!
  addBox(scene, [6.8, 1.05, 0.95], darkWoodMat, [0, 0.52, -3.4]);
  addBox(scene, [7.0, 0.12, 1.15], counterMat, [0, 1.10, -3.4]);
  for (const bx of [-2.4, -1.7, 1.7, 2.4]) addBox(scene, [0.06, 1.55, 0.06], brassMat, [bx, 1.92, -3.35]);
  addBox(scene, [6.4, 0.14, 0.14], brassMat, [0, 2.72, -3.35]);

  // Counter Clutter: stacked ledger books, ceramic coffee mug, brass desk bell, paper stack
  addBox(scene, [0.44, 0.07, 0.32], new T.MeshStandardMaterial({ color: 0x7a2b2b, roughness: 0.75 }), [1.18, 1.19, -3.35]);
  const book2 = addBox(scene, [0.38, 0.06, 0.26], new T.MeshStandardMaterial({ color: 0x2d4e6b, roughness: 0.75 }), [1.20, 1.25, -3.33]);
  book2.rotation.y = 0.22;
  const mug = new T.Mesh(new T.CylinderGeometry(0.08, 0.072, 0.17, 12), new T.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.26 }));
  mug.position.set(-1.12, 1.24, -3.35); mug.castShadow = true; inked(mug, 24); scene.add(mug);
  const bell = new T.Mesh(new T.SphereGeometry(0.085, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat);
  bell.position.set(-0.78, 1.16, -3.18); scene.add(bell);

  // Glowing Animated Wall Clock
  const clockMesh = new T.Mesh(
    new T.CylinderGeometry(0.60, 0.60, 0.12, 24),
    [ironMat, new T.MeshBasicMaterial({ map: clockTex }), ironMat]
  );
  clockMesh.rotation.x = Math.PI / 2; clockMesh.position.set(-1.75, 2.95, -5.86);
  scene.add(clockMesh);

  // Stacked vintage suitcases in booth corner
  addBox(scene, [0.95, 0.52, 0.58], new T.MeshStandardMaterial({ color: 0x7c3f26, roughness: 0.72 }), [2.8, 0.26, -1.8]);
  const topCase = addBox(scene, [0.76, 0.40, 0.48], new T.MeshStandardMaterial({ color: 0x3a526a, roughness: 0.72 }), [2.75, 0.72, -1.82]);
  topCase.rotation.y = 0.28;

  // Hanging Glowing Booth Lamps + Soft Fresnel Light Shafts
  for (const lx of [-1.4, 1.4]) {
    addBox(scene, [0.04, 1.4, 0.04], ironMat, [lx, 4.35, -3.3], false, false, false);
    const shade = new T.Mesh(new T.ConeGeometry(0.42, 0.28, 14), ironMat);
    shade.position.set(lx, 3.62, -3.3); inked(shade, 24); scene.add(shade);
    makeGlowLamp(scene, [lx, 3.42, -3.3], {
      color: 0xffc466, bulbRadius: 0.13, haloSize: 1.9, intensity: 5.4, distance: 12, decay: 1.5
    });
    makeLightShaft(scene, [lx, 3.40, -3.3], [lx, 1.12, -3.3], {
      color: 0xffd284, topRadius: 0.26, bottomRadius: 2.1, opacity: 0.27, softness: 2.0
    });
  }

  // Interactive Counter Props: Gold Coin + Ticket + Stamp
  const coinMesh = new T.Mesh(new T.CylinderGeometry(0.10, 0.10, 0.03, 16), brassMat);
  coinMesh.castShadow = true; scene.add(coinMesh);
  addBox(scene, [0.30, 0.02, 0.18], new T.MeshStandardMaterial({ color: 0xfff0c2, roughness: 0.7 }), [0.25, 1.18, -3.22], true, true, true);
  const stampMesh = new T.Mesh(new T.CylinderGeometry(0.08, 0.11, 0.24, 12), darkWoodMat);
  inked(stampMesh, 24); scene.add(stampMesh);

  // LAYER 3 SET DRESSING: FAR HORIZON 1952 CITY SKYLINE + GLOWING WINDOWS + MOON (BEHIND TRACKS, NO BLACK VOID!)
  const skylineGrp = new T.Group();
  const skyBldMat = new T.MeshStandardMaterial({ color: 0x12192e, roughness: 0.92 });
  const skyWinMat = new T.MeshBasicMaterial({ color: 0xffd88c });
  let skSeed = 195299; const skRnd = () => ((skSeed = Math.imul(skSeed, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let i = 0; i < 16; i++) {
    const bw = 2.8 + skRnd() * 3.4;
    const bh = 6.5 + skRnd() * 12.0;
    const bx = -28 + (i / 15) * 56 + (skRnd() - 0.5) * 1.4;
    const bz = 26.5 + skRnd() * 8.5;
    const bld = new T.Mesh(new T.BoxGeometry(bw, bh, 2.4), skyBldMat);
    bld.position.set(bx, bh / 2 - 1.2, bz);
    skylineGrp.add(bld);
    const cols = Math.max(2, Math.floor(bw / 0.95));
    const rows = Math.max(3, Math.floor(bh / 1.6));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (skRnd() < 0.38) {
          const win = new T.Mesh(new T.PlaneGeometry(0.32, 0.44), skyWinMat);
          win.rotation.y = Math.PI; // face toward camera (-Z)
          win.position.set(bx - bw * 0.32 + (c / Math.max(1, cols - 1)) * bw * 0.64, 0.8 + r * 1.3, bz - 1.22);
          skylineGrp.add(win);
        }
      }
    }
  }
  // Distant Glowing Moon + Soft Halo behind tracks
  const moonDisc = new T.Mesh(new T.CircleGeometry(2.2, 24), new T.MeshBasicMaterial({ color: 0xebf3ff }));
  moonDisc.rotation.y = Math.PI; moonDisc.position.set(10.5, 13.5, 38);
  skylineGrp.add(moonDisc);
  scene.add(skylineGrp);

  // Zone C: Railway Tracks + 1952 Inked Vintage Steam Train WITH TRUE RECESSED CAB WINDOW OCCLUSION!
  const trackFloor = new T.Mesh(new T.PlaneGeometry(60, 8.5), trackBedMat);
  trackFloor.rotation.x = -Math.PI / 2; trackFloor.position.set(0, -0.88, 15.2);
  trackFloor.receiveShadow = true; scene.add(trackFloor);
  for (const rz of [13.4, 15.0]) addBox(scene, [56, 0.10, 0.10], ironMat, [0, -0.82, rz], false, true, false);
  for (let tx = -24; tx <= 24; tx += 1.1) addBox(scene, [0.24, 0.08, 2.3], darkWoodMat, [tx, -0.85, 14.2], false, true, false);

  const trainGrp = new T.Group();
  const trainRed = new T.MeshStandardMaterial({ color: 0x8f2424, roughness: 0.36, metalness: 0.28 });
  const trainSteel = new T.MeshStandardMaterial({ color: 0x1c2333, roughness: 0.32, metalness: 0.68 });
  // Chassis & Boiler
  addBox(trainGrp, [8.6, 0.65, 2.35], trainSteel, [0, 0.85, 0]);
  const boiler = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 5.2, 18), trainSteel);
  boiler.rotation.z = Math.PI / 2; boiler.position.set(-1.3, 2.05, 0); boiler.castShadow = true; inked(boiler, 22);
  trainGrp.add(boiler);
  // Brass boiler bands for extra detail!
  for (const bx of [-3.0, -1.3, 0.4]) {
    const band = new T.Mesh(new T.CylinderGeometry(0.98, 0.98, 0.10, 18), brassMat);
    band.rotation.z = Math.PI / 2; band.position.set(bx, 2.05, 0); trainGrp.add(band);
  }
  const stack = new T.Mesh(new T.CylinderGeometry(0.34, 0.24, 1.25, 14), trainSteel);
  stack.position.set(-3.1, 3.25, 0); inked(stack, 22); trainGrp.add(stack);

  // UPGRADE 5B: Recessed Locomotive Cab with Open Window Sill (so Kuya Lito's legs hide cleanly INSIDE the cab!)
  // Back wall + Warm Glowing Interior Backplate
  addBox(trainGrp, [2.6, 2.65, 0.22], trainRed, [2.5, 2.45, 1.12]);
  const cabWarmBack = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), new T.MeshBasicMaterial({ color: 0xffdf96 }));
  cabWarmBack.rotation.y = Math.PI; cabWarmBack.position.set(2.5, 2.55, 0.95); trainGrp.add(cabWarmBack);
  // Left & Right Cab Side Pillars + Roof
  addBox(trainGrp, [0.42, 2.65, 2.45], trainRed, [1.4, 2.45, 0]);
  addBox(trainGrp, [0.42, 2.65, 2.45], trainRed, [3.6, 2.45, 0]);
  addBox(trainGrp, [2.85, 0.24, 2.65], trainSteel, [2.5, 3.86, 0]);
  // Front Lower Cab Wall Sill (covers Kuya Lito's lower body up to y=2.12 at z=-1.18!)
  addBox(trainGrp, [2.1, 1.05, 0.20], trainRed, [2.5, 1.62, -1.18]);
  addBox(trainGrp, [2.1, 0.42, 0.20], trainRed, [2.5, 3.55, -1.18]);
  // Window sill brass trim
  addBox(trainGrp, [2.15, 0.08, 0.26], brassMat, [2.5, 2.16, -1.18]);

  // Passenger Coach behind engine
  addBox(trainGrp, [7.2, 2.65, 2.42], trainRed, [7.8, 2.45, 0]);
  addBox(trainGrp, [7.4, 0.22, 2.60], trainSteel, [7.8, 3.85, 0]);
  for (const wx of [5.3, 7.0, 8.7, 10.4]) {
    const win = new T.Mesh(new T.PlaneGeometry(1.05, 0.92), new T.MeshBasicMaterial({ color: 0xffd98a }));
    win.position.set(wx, 2.6, -1.23); win.rotation.y = Math.PI; trainGrp.add(win);
  }
  for (const wx of [-3.2, -1.4, 0.4, 2.4, 5.6, 9.8]) {
    for (const wz of [-1.18, 1.18]) {
      const wh = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.16, 16), brassMat);
      wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.55, wz); inked(wh, 25);
      trainGrp.add(wh);
    }
  }
  // Blazing Headlight + Soft Fresnel Volumetric Beam!
  makeGlowLamp(trainGrp, [-4.05, 2.05, 0], {
    color: 0xfff0b8, bulbRadius: 0.28, haloSize: 3.8, intensity: 11.5, distance: 26, decay: 1.4
  });
  makeLightShaft(trainGrp, [-4.05, 2.05, 0], [-14.5, 0.85, -1.2], {
    color: 0xfff0c2, topRadius: 0.36, bottomRadius: 3.4, opacity: 0.30, softness: 2.0
  });

  // UPGRADE 6: Twist Sign centered cleanly inside the inner 70% horizontal safe-zone!
  const twistSign = new T.Mesh(
    new T.BoxGeometry(2.05, 0.68, 0.08),
    new T.MeshBasicMaterial({ map: makeSignTex("GARAGE LANG 'TO!", 'NO PASSENGERS', '#1e162b', '#ffe659', '#ff595e') })
  );
  twistSign.rotation.y = Math.PI;
  twistSign.position.set(2.50, 4.35, -1.35);
  inked(twistSign, 24);
  trainGrp.add(twistSign);

  trainGrp.position.set(19, -0.78, 14.2);
  scene.add(trainGrp);

  // Rain streaks + Soft Painterly Sprite Steam Puffs (Train + Coffee Mug!)
  const rainCount = 260;
  const rainGeo = new T.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 6);
  const rainSeed = [];
  for (let i = 0; i < rainCount; i++) {
    rainSeed.push([
      (((i * 0.7548) % 1) - 0.5) * 18,
      ((i * 0.5698) % 1) * 10,
      3.0 + ((i * 0.3819) % 1) * 12.5,
      8.5 + (i % 5) * 1.1
    ]);
  }
  rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3));
  scene.add(new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: 0x9ec5ff, transparent: true, opacity: 0.34 })));

  const smokeTex = makeSoftSmokeTex(0xdbe8fa);
  const steamSprites = [];
  for (let i = 0; i < 14; i++) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.42, depthWrite: false }));
    scene.add(sp);
    steamSprites.push(sp);
  }
  // Coffee mug steam wisps inside booth
  const mugSteam = [];
  for (let i = 0; i < 4; i++) {
    const ms = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.25, depthWrite: false }));
    scene.add(ms); mugSteam.push(ms);
  }

  // ── 5. UPGRADE 2: LIT 2D STICKMAN ACTORS (MeshStandardMaterial + Emissive Floor!) ──
  const EXPR = {
    deadpan:  { eyesL: 'halflid', eyesR: 'halflid', browL: [.108, 0],     browR: [.108, 0],     mouth: 'line' },
    happy:    { eyesL: 'open',    eyesR: 'open',    browL: [.112, -.012], browR: [.112, -.012], mouth: 'smile' },
    surprised:{ eyesL: 'shock',   eyesR: 'shock',   browL: [.148, 0],     browR: [.148, 0],     mouth: 'open' },
    oneEye:   { eyesL: 'halflid', eyesR: 'closed',  browL: [.120, -.018], browR: [.095, .028],  mouth: 'line' },
    wakeSmirk:{ eyesL: 'halflid', eyesR: 'closed',  browL: [.116, -.018], browR: [.094, .024],  mouth: 'smirk' },
    squint:   { eyesL: 'flat',    eyesR: 'flat',    browL: [.092, .024],  browR: [.092, .024],  mouth: 'flat' },
    yawn:     { eyesL: 'closed',  eyesR: 'closed',  browL: [.135, -.015], browR: [.135, -.015], mouth: 'drop' },
    tired:    { eyesL: 'drowsy',  eyesR: 'drowsy',  browL: [.092, -.024], browR: [.092, -.024], mouth: 'flat' },
    sly:      { eyesL: 'halflid', eyesR: 'halflid', browL: [.124, -.022], browR: [.096, .028],  mouth: 'smirk' }
  };

  function makeLitActor(opts = {}) {
    const { ink = '#181527', face = '#f8f7f3', shirt = '#1f4e78', accent = '#e89b3c', scale = 1,
      headShape = 'bean', mustache = null, hair = null, limbWidth = 0.021, emissiveFloor = 0.34 } = opts;
    const acv = document.createElement('canvas'); acv.width = acv.height = 768;
    const ctx = acv.getContext('2d'), map = new T.CanvasTexture(acv);
    map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(2.56, 2.56).translate(0, 1.12, 0),
      new T.MeshStandardMaterial({
        map, alphaTest: 0.43, side: T.DoubleSide, depthWrite: true, roughness: 0.88, metalness: 0.0,
        emissiveMap: map, emissive: 0xffffff, emissiveIntensity: emissiveFloor
      })
    );
    mesh.scale.setScalar(scale);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking, map, alphaTest: 0.43, side: T.DoubleSide
    });
    scene.add(mesh);

    const cShad = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({
      color: 0x0d0b1a, transparent: true, opacity: 0.32, depthWrite: false
    }));
    cShad.rotation.x = -Math.PI / 2; cShad.scale.set(0.36 * scale, 0.13 * scale, 1);
    scene.add(cShad);

    function path(pts, lw = 0.032, col = ink, solid = false) {
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      if (solid) { ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }
      if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = solid ? ink : col; ctx.stroke(); }
    }
    function oval(x, y, rx, ry, col = ink, lw = 0) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
      if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.stroke(); }
    }
    function traceHead(sh) {
      ctx.beginPath();
      if (sh === 'wide') {
        ctx.moveTo(0, .265); ctx.bezierCurveTo(.24, .265, .355, .185, .355, -.01);
        ctx.bezierCurveTo(.355, -.195, .23, -.285, 0, -.29); ctx.bezierCurveTo(-.23, -.285, -.355, -.195, -.355, -.01);
        ctx.bezierCurveTo(-.355, .185, -.24, .265, 0, .265); ctx.closePath();
      } else if (sh === 'squircle') {
        ctx.moveTo(0, .305); ctx.bezierCurveTo(.23, .305, .33, .22, .325, .01);
        ctx.bezierCurveTo(.32, -.19, .245, -.305, 0, -.31); ctx.bezierCurveTo(-.245, -.305, -.32, -.19, -.325, .01);
        ctx.bezierCurveTo(-.33, .22, -.23, .305, 0, .305); ctx.closePath();
      } else {
        ctx.moveTo(0, .295); ctx.bezierCurveTo(.235, .298, .335, .22, .348, .025);
        ctx.bezierCurveTo(.36, -.165, .245, -.30, 0, -.308); ctx.bezierCurveTo(-.245, -.30, -.36, -.165, -.348, .025);
        ctx.bezierCurveTo(-.335, .22, -.235, .298, 0, .295); ctx.closePath();
      }
    }

    function pose(cam, p = {}) {
      const { at = [0, 0, 0], hip = [0, .56], lean = 0, tilt = 0, gaze = 0, blink = 0, expression = 'deadpan',
        feet = [[-.135, .018], [.135, .018]], hands = [[-.28, .58], [.28, .58]], mouth = 0, sweat = false } = p;
      mesh.position.set(...at);
      mesh.rotation.y = p.yaw ?? Math.atan2(cam.position.x - at[0], cam.position.z - at[2]);
      cShad.position.set(at[0], (p.floor ?? at[1]) + 0.004, at[2]);
      cShad.visible = p.shadow !== false;

      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 768, 768);
      ctx.setTransform(300, 0, 0, -300, 384, 720); ctx.lineCap = ctx.lineJoin = 'round';
      const [x, y] = hip, sx = x + lean, sy = y + .49;
      const drawing = { ctx, oval, path, ink, pose: p };

      for (const [i, s] of [-1, 1].entries()) {
        const leg = limb([x + s * .082, y - .06], feet[i], .285, .285, s);
        path(leg, limbWidth); oval(leg[2][0] + .01 * s, leg[2][1], .024, .012);
      }
      const torso = [[x - .22, y - .135], [sx - .168, sy + .01], [sx, sy + .055], [sx + .168, sy + .01], [x + .22, y - .135]];
      path(torso, .032, shirt, true);
      ctx.save(); ctx.beginPath(); torso.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.closePath(); ctx.clip();
      ctx.fillStyle = 'rgba(20,16,38,0.22)'; ctx.fillRect(sx + .06, y - .16, .25, .76);
      ctx.fillStyle = 'rgba(255,240,210,0.12)'; ctx.fillRect(sx - .25, y - .16, .12, .76);
      ctx.restore();
      path(torso, .032, ink, false);
      path([[sx - .105, sy + .012], [sx, sy - .115], [sx + .105, sy + .012]], .024, accent, true);
      opts.outfit?.(drawing);

      for (const [i, s] of [-1, 1].entries()) {
        const arm = limb([sx + s * .155, sy - .045], hands[i], .245, .235, s);
        path(arm, limbWidth * 1.05); oval(...arm[2], .025, .025);
      }

      ctx.save(); ctx.translate(sx, sy + .318); ctx.rotate(tilt);
      traceHead(headShape); ctx.fillStyle = face; ctx.fill();
      ctx.save(); ctx.clip();
      const hg = ctx.createRadialGradient(-.10, .10, .05, 0, 0, .39);
      hg.addColorStop(0, 'rgba(255,250,235,0.20)'); hg.addColorStop(0.68, 'rgba(255,255,255,0)'); hg.addColorStop(1, 'rgba(18,15,34,0.18)');
      ctx.fillStyle = hg; ctx.fillRect(-.42, -.42, .84, .84);
      ctx.restore();
      if (hair === 'bun') {
        oval(0, .35, .13, .11, ink);
        ctx.save(); traceHead(headShape); ctx.clip();
        ctx.fillStyle = ink; ctx.fillRect(-.38, .18, .76, .20);
        ctx.restore();
      }
      traceHead(headShape); ctx.lineWidth = .034; ctx.strokeStyle = ink; ctx.stroke();

      const pr = EXPR[expression] || EXPR.deadpan;
      const eyes = [pr.eyesL, pr.eyesR], brows = [pr.browL, pr.browR];
      ctx.save(); ctx.translate(.058 * gaze, -.01);
      for (const [idx, s] of [-1, 1].entries()) {
        const ex = .095 * s, ey = .028;
        const st = blink > 0.82 ? 'closed' : eyes[idx];
        if (st === 'closed') path([[ex - .038, ey], [ex, ey - .009], [ex + .038, ey]], .021);
        else if (st === 'flat') { path([[ex - .042, ey], [ex + .042, ey]], .022); oval(ex + gaze * .012, ey - .006, .019, .010, ink); }
        else {
          const isSh = st === 'shock', isDr = st === 'drowsy', isLid = st === 'halflid' || isDr;
          if (isSh) oval(ex, ey, .054, .066, 'white', .018);
          const eh = (isSh ? .021 : .036) * (1 - blink) * (isDr ? .48 : isLid ? .62 : 1);
          oval(ex + gaze * .015, ey - (isLid ? .011 : 0), isSh ? .016 : .024, eh, ink);
          if (isLid) path([[ex - .044, ey + .016], [ex + .044, ey + .016]], .021);
        }
        const [by, sl] = brows[idx];
        path([[ex - s * .042, by - sl / 2], [ex + s * .042, by + sl / 2]], .022);
      }
      if (mustache === 'handlebar') {
        path([[-.145, -.025], [-.11, -.058], [-.04, -.045], [0, -.028], [.04, -.045], [.11, -.058], [.145, -.025]], .026);
      }
      if (pr.mouth === 'open' || pr.mouth === 'drop' || mouth > 0) {
        oval(0, -.088, .044, .019 + .05 * (pr.mouth === 'drop' ? 0.78 : pr.mouth === 'open' ? 1 : mouth));
      } else if (pr.mouth === 'smirk') {
        path([[-.036, -.084], [.004, -.086], [.040, -.066]], .021);
      } else if (pr.mouth === 'line' || pr.mouth === 'flat') {
        path([[-.034, -.080], [.034, -.084]], .020);
      } else {
        path(Array.from({ length: 9 }, (_, i) => [(i - 4) * .015, -.084 - .045 * Math.sin(i * Math.PI / 8)]), .020);
      }
      ctx.restore();

      if (sweat) {
        ctx.save(); ctx.translate(.34, .10);
        ctx.beginPath(); ctx.moveTo(0, .09); ctx.quadraticCurveTo(.065, -.02, 0, -.075);
        ctx.quadraticCurveTo(-.065, -.02, 0, .09); ctx.closePath();
        ctx.fillStyle = '#56ccf2'; ctx.fill(); ctx.lineWidth = .020; ctx.strokeStyle = ink; ctx.stroke();
        ctx.restore();
      }
      opts.head?.(drawing);
      ctx.restore();
      map.needsUpdate = true;
    }
    return { mesh, pose };
  }

  // Lit 2D Cast
  const mangBerto = makeLitActor({
    headShape: 'bean', shirt: '#1e3a5f', accent: '#d99a38', scale: 1.02, emissiveFloor: 0.34,
    head(d) {
      d.path([[-.39, .21], [.39, .21]], .036);
      d.path([[-.26, .21], [-.20, .43], [.20, .43], [.26, .21]], .030, '#272c40', true);
      d.path([[-.22, .25], [.22, .25]], .032, '#d99a38');
    }
  });

  const alingRosa = makeLitActor({
    headShape: 'squircle', shirt: '#8f3d47', accent: '#f3d5a5', hair: 'bun', scale: 1.0, emissiveFloor: 0.32,
    outfit(d) { d.path([[-.16, .45], [.16, .45], [.18, .92], [-.18, .92]], .026, '#e6dcc8', true); }
  });

  const kuyaLito = makeLitActor({
    headShape: 'wide', shirt: '#1d2d44', accent: '#f2c14e', mustache: 'handlebar', scale: 1.04, emissiveFloor: 0.38,
    head(d) {
      d.path([[-.32, .22], [.32, .22], [.28, .40], [-.28, .40]], .030, '#1d2d44', true);
      d.path([[-.34, .21], [.36, .18]], .038, '#120f1e');
      d.oval(0, .31, .055, .045, '#f2c14e', .018);
    }
  });

  // ── 6. CONTINUOUS GLIDING CAMERA PATH (SIGN SAFE-ZONE TUNED!) ──
  const waypoints = [
    { time: 0.0,  pos: [-4.6, 4.1, 13.4],  lookAt: [-1.2, 1.45, 7.2],   fov: 48 },
    { time: 4.5,  pos: [-0.9, 2.0, 10.6],  lookAt: [-1.1, 1.42, 6.2],   fov: 43 },
    { time: 8.2,  pos: [0.25, 1.92, 3.8],  lookAt: [0.10, 1.52, -3.2],  fov: 42 },
    { time: 11.8, pos: [-1.45, 1.98, 1.55],lookAt: [-0.05, 1.48, -3.4], fov: 42 },
    { time: 16.5, pos: [-1.10, 1.92, 1.25],lookAt: [0.05, 1.48, -3.4],  fov: 40 },
    { time: 20.5, pos: [-2.8, 2.35, 6.6],  lookAt: [2.2,  1.85, 13.5],  fov: 46 },
    { time: 24.5, pos: [-1.75, 2.35, 5.4], lookAt: [1.15, 2.05, 12.8],  fov: 44 },
    { time: 30.0, pos: [-1.25, 2.32, 5.8], lookAt: [1.15, 2.10, 12.8],  fov: 42 }
  ];
  const posCurve = new T.CatmullRomCurve3(waypoints.map(wp => new T.Vector3(...wp.pos)), false, 'catmullrom', 0.45);
  const lookCurve = new T.CatmullRomCurve3(waypoints.map(wp => new T.Vector3(...wp.lookAt)), false, 'catmullrom', 0.45);

  function sampleCam(t) {
    const n = waypoints.length;
    if (t <= 0) return { pos: posCurve.getPoint(0), look: lookCurve.getPoint(0), fov: waypoints[0].fov };
    if (t >= DURATION) return { pos: posCurve.getPoint(1), look: lookCurve.getPoint(1), fov: waypoints[n - 1].fov };
    let seg = 0;
    for (let i = 0; i < n - 1; i++) {
      if (t >= waypoints[i].time && t <= waypoints[i + 1].time) { seg = i; break; }
    }
    const localU = clamp((t - waypoints[seg].time) / Math.max(0.001, waypoints[seg + 1].time - waypoints[seg].time));
    const eU = smooth(localU);
    const gU = clamp((seg + eU) / (n - 1));
    return { pos: posCurve.getPoint(gU), look: lookCurve.getPoint(gU), fov: mix(waypoints[seg].fov, waypoints[seg + 1].fov, eU) };
  }

  // ── 7. 2D HUD OVERLAY (Kinetic Tagalog Captions + Speed Lines + 0.68s Impact Bursts + Vignette) ──
  const hudCv = document.createElement('canvas'); hudCv.width = w; hudCv.height = h;
  const hudCtx = hudCv.getContext('2d');
  const hudTex = new T.CanvasTexture(hudCv); hudTex.colorSpace = T.SRGBColorSpace;
  const hudScene = new T.Scene();
  const hudCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  hudScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false })));

  const CAPTIONS = [
    { start: 0.4,  end: 2.8,  text: '11:58 PM...', hi: '11:58' },
    { start: 3.0,  end: 5.2,  text: 'HULING TREN NA!', hi: 'HULING' },
    { start: 6.8,  end: 9.8,  text: 'TEKA, TULOG PA?!', hi: 'TULOG' },
    { start: 11.4, end: 13.4, text: 'ISANG TIKET PO!', hi: 'TIKET' },
    { start: 13.6, end: 15.6, text: 'BILIS, AALIS NA!', hi: 'BILIS,' },
    { start: 16.0, end: 17.8, text: 'SIGE... GOOD LUCK.', hi: 'GOOD' },
    { start: 18.4, end: 20.8, text: 'AYAN NA ANG TREN!', hi: 'TREN!' },
    { start: 21.0, end: 23.8, text: 'TAKBOOO!!', hi: 'TAKBOOO!!' },
    { start: 25.0, end: 27.6, text: 'BOSS... GARAGE LANG.', hi: 'GARAGE' },
    { start: 27.8, end: 29.8, text: 'SAYANG PAMASAHE...', hi: 'SAYANG' }
  ];

  function drawHUD(t, showText) {
    const cx = hudCtx;
    cx.clearRect(0, 0, w, h);

    // Subtle cinematic vignette
    const vig = cx.createRadialGradient(w * 0.5, h * 0.48, w * 0.30, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.72, 'rgba(8,10,24,0.15)');
    vig.addColorStop(1, 'rgba(6,8,18,0.50)');
    cx.fillStyle = vig; cx.fillRect(0, 0, w, h);

    const sc = w / 1080;

    // 2D Comic Speed Lines during sprint
    if (t >= 21.0 && t <= 23.9) {
      const jitter = Math.floor(t * 24);
      cx.save(); cx.translate(w * 0.5, h * 0.5);
      cx.strokeStyle = 'rgba(255,255,255,0.42)';
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + ((jitter * 0.13) % 0.17);
        const rIn = (0.40 + ((i * 37 + jitter * 19) % 10) * 0.015) * Math.max(w, h);
        const rOut = 0.78 * Math.max(w, h);
        cx.lineWidth = (2.5 + (i % 3) * 1.8) * sc;
        cx.beginPath();
        cx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        cx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
        cx.stroke();
      }
      cx.restore();
    }

    // 0.68s Comic Impact Starbursts
    for (const [impT, ix, iy, word] of [[13.6, 0.52, 0.56, 'KLING!'], [16.0, 0.55, 0.55, 'THUD!']]) {
      const dt = t - impT;
      if (dt >= 0 && dt < 0.68) {
        const u = backOut(clamp(dt / 0.14));
        const alpha = 1 - smooth((dt - 0.44) / 0.24);
        cx.save(); cx.globalAlpha = alpha;
        cx.translate(w * ix, h * iy); cx.scale(u * sc, u * sc);
        cx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r = i % 2 === 0 ? 118 : 56;
          i ? cx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : cx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        cx.closePath();
        cx.fillStyle = '#ffe14d'; cx.fill();
        cx.lineWidth = 8; cx.strokeStyle = '#130f1d'; cx.stroke();
        cx.font = '900 44px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillStyle = '#130f1d'; cx.fillText(word, 0, 2);
        cx.restore();
      }
    }

    // Kinetic 1-3 Word Bold Tagalog Captions
    if (showText) {
      const cap = CAPTIONS.find(c => t >= c.start && t <= c.end);
      if (cap) {
        const dt = t - cap.start;
        const pop = dt < 0.12 ? 0.85 + 0.22 * backOut(dt / 0.12) : 1.0;
        const fontSize = Math.round(78 * sc);
        cx.save();
        cx.translate(w * 0.5, h * (t >= 24.5 ? 0.83 : 0.71));
        cx.scale(pop, pop);
        cx.font = `900 ${fontSize}px "DejaVu Sans", Arial, sans-serif`;
        cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.lineJoin = 'round';
        const words = cap.text.split(' ');
        const totalW = cx.measureText(cap.text).width;
        const maxW = w * 0.86;
        if (totalW > maxW) cx.scale(maxW / totalW, maxW / totalW);
        let cursorX = -totalW / 2;
        for (const word of words) {
          const wStr = word + ' ';
          const ww = cx.measureText(wStr).width;
          const centerW = cursorX + cx.measureText(word).width / 2;
          cx.shadowColor = 'rgba(0,0,0,0.65)'; cx.shadowBlur = 14 * sc; cx.shadowOffsetY = 6 * sc;
          cx.lineWidth = 14 * sc; cx.strokeStyle = '#130f1d';
          cx.strokeText(word, centerW, 0);
          cx.shadowColor = 'transparent';
          cx.fillStyle = (word === cap.hi) ? '#ffe14d' : '#ffffff';
          cx.fillText(word, centerW, 0);
          cursorX += ww;
        }
        cx.restore();
      }
    }
    hudTex.needsUpdate = true;
  }

  // ── 8. DETERMINISTIC FRAME LOOP ──
  function drawAt(t, showText = true) {
    t = clamp(t, 0, DURATION);

    const c = sampleCam(t);
    const sh1 = shake(t, 13.6, 0.28, 0.14, 58);
    const sh2 = shake(t, 16.0, 0.22, 0.10, 52);
    const sh3 = shake(t, 20.0, 1.4, 0.08, 34);
    const hh = 0.022;
    camera.position.set(
      c.pos.x + Math.sin(t * 1.6 + 0.3) * hh + sh1[0] + sh2[0] + sh3[0],
      Math.max(0.75, c.pos.y + Math.cos(t * 1.2 + 1.1) * hh * 0.7 + sh1[1] + sh2[1] + sh3[1]),
      c.pos.z + sh1[2] + sh2[2] + sh3[2]
    );
    camera.lookAt(c.look.x + Math.sin(t * 1.1 + 2.0) * hh * 0.4, c.look.y, c.look.z);
    camera.fov = c.fov; camera.updateProjectionMatrix();

    updateClockFace(t);
    signPivot.rotation.x = Math.sin(t * 2.3) * 0.08;
    platLamps[0].light.intensity = 5.6 + Math.sin(t * 5.2) * 0.25;
    platLamps[1].light.intensity = 5.7 + Math.cos(t * 4.7) * 0.25;

    // Rain streaks
    const rAttr = rainGeo.attributes.position;
    for (let i = 0; i < rainCount; i++) {
      const [rx, ry0, rz, spd] = rainSeed[i];
      const y = 9.5 - ((ry0 + t * spd) % 9.5);
      rAttr.setXYZ(i * 2, rx, y, rz);
      rAttr.setXYZ(i * 2 + 1, rx - 0.06, y - 0.42, rz);
    }
    rAttr.needsUpdate = true;

    // Train arrival
    const trainU = smooth((t - 17.2) / 6.2);
    const trainX = mix(19.0, -0.5, trainU);
    trainGrp.position.x = trainX;
    twistSign.visible = t >= 24.4;
    if (twistSign.visible) twistSign.scale.setScalar(backOut(clamp((t - 24.4) / 0.28)));

    // Soft Painterly Sprite Steam from smokestack
    for (let i = 0; i < steamSprites.length; i++) {
      const age = ((t * 1.45 + i * 0.27) % 3.4) / 3.4;
      const sp = steamSprites[i];
      sp.visible = t >= 16.8;
      sp.position.set(trainX - 3.1 + age * 4.2, 3.3 + age * 3.1, 14.2 + Math.sin(age * 6 + i) * 0.45);
      sp.scale.setScalar(0.85 + age * 2.4);
      sp.material.opacity = (1 - age) * 0.44;
    }
    // Coffee mug steam wisps
    for (let i = 0; i < mugSteam.length; i++) {
      const age = ((t * 0.7 + i * 0.25) % 1.0);
      const ms = mugSteam[i];
      ms.position.set(-1.12 + Math.sin(age * 5 + i) * 0.05, 1.38 + age * 0.48, -3.35);
      ms.scale.setScalar(0.18 + age * 0.28);
      ms.material.opacity = (1 - age) * 0.22;
    }

    // Counter props
    if (t < 13.4) coinMesh.position.set(-0.6, -5, -3.2);
    else if (t < 13.6) {
      const cu = smooth((t - 13.4) / 0.2);
      coinMesh.position.set(mix(-0.8, -0.25, cu), mix(1.65, 1.18, cu), -3.12);
    } else {
      const bnc = Math.abs(Math.sin((t - 13.6) * 24)) * Math.exp(-(t - 13.6) * 8) * 0.08;
      coinMesh.position.set(-0.25, 1.18 + bnc, -3.12);
    }
    const stampLift = t >= 15.7 && t <= 16.0 ? Math.sin(clamp((t - 15.7) / 0.3) * Math.PI) * 0.36 : 0;
    stampMesh.position.set(0.32, 1.26 + stampLift, -3.22);

    // Mang Berto
    let bx = -1.2, bz = 6.6, bExpr = 'tired', bGaze = 0.2, bTilt = 0.04, bSweat = false, bWalk = 0;
    let bHands = [[-.24, .64], [.28, .80]];
    if (t < 4.5) {
      bExpr = t < 2.4 ? 'tired' : 'squint';
      bHands = [[-.22, .68], [.14, .82]];
    } else if (t < 11.2) {
      const u = smooth((t - 4.5) / 6.7);
      bx = mix(-1.2, -0.75, u); bz = mix(6.6, -2.15, u);
      bWalk = 1; bExpr = 'squint';
    } else if (t < 17.6) {
      bx = -0.75; bz = -2.15;
      bExpr = t < 13.6 ? 'surprised' : (t < 16.0 ? 'oneEye' : 'happy');
      bGaze = 0.5; bTilt = t < 13.6 ? 0.08 : -0.05;
      bHands = t < 13.6 ? [[-.32, .92], [.36, .96]] : [[-.24, .68], [.34, .82]];
    } else if (t < 24.0) {
      const u = smooth((t - 17.6) / 6.4);
      bx = mix(-0.75, 0.35, u); bz = mix(-2.15, 10.6, u);
      bWalk = t > 20.8 ? 1.8 : 1.1;
      bExpr = 'surprised'; bGaze = 0.4;
    } else {
      bx = 0.35; bz = 10.6;
      bExpr = t < 26.2 ? 'surprised' : 'deadpan';
      bSweat = t >= 26.2;
      bTilt = t >= 26.2 ? -0.06 : 0.08;
      bHands = t < 26.2 ? [[-.36, .94], [.36, .94]] : [[-.22, .56], [.22, .56]];
    }
    const stride = bWalk > 0 ? Math.sin(t * 10.5 * bWalk) * 0.24 : 0;
    const bob = bWalk > 0 ? Math.abs(Math.cos(t * 10.5 * bWalk)) * 0.05 : Math.sin(t * 2.0) * 0.012;
    mangBerto.pose(camera, {
      at: [bx, 0.01, bz], hip: [0, 0.56 + bob],
      lean: bWalk > 1.2 ? 0.14 : (bWalk > 0 ? 0.06 : 0.0),
      tilt: bTilt, gaze: bGaze, expression: bExpr, sweat: bSweat,
      blink: (Math.abs((t % 3.9) - 2.1) < 0.06) ? 0.95 : 0,
      feet: [[-.135 - stride, .018 + Math.max(0, stride * 0.28)], [.135 + stride, .018 + Math.max(0, -stride * 0.28)]],
      hands: bWalk > 0 ? [[-.28 + stride * 0.8, .62], [.28 - stride * 0.8, .62]] : bHands
    });

    // Aling Rosa
    let rExpr = 'yawn', rTilt = 0.03;
    if (t >= 11.2 && t < 14.5) { rExpr = 'oneEye'; rTilt = -0.06; }
    else if (t >= 14.5 && t < 16.2) { rExpr = 'sly'; rTilt = 0.04; }
    else if (t >= 16.2) { rExpr = 'wakeSmirk'; rTilt = -0.05; }
    alingRosa.pose(camera, {
      at: [0.65, 0.01, -4.25], hip: [0, 0.58 + Math.sin(t * 1.8 + 1.0) * 0.012],
      tilt: rTilt, gaze: -0.45, expression: rExpr,
      hands: (t >= 15.8 && t <= 16.3) ? [[-.32, .85], [.26, .75]] : [[-.24, .72], [.24, .76]]
    });

    // Kuya Lito PHYSICALLY INSIDE THE CAB BEHIND THE WINDOW SILL (z = 13.65, behind sill z = 13.02!)
    kuyaLito.mesh.visible = t >= 22.8;
    if (kuyaLito.mesh.visible) {
      kuyaLito.pose(camera, {
        at: [trainX + 2.50, 0.72, 13.65], floor: 0.0, shadow: false,
        hip: [0, 0.56 + Math.sin(t * 2.4) * 0.015],
        tilt: -0.05, gaze: -0.25, expression: 'wakeSmirk',
        hands: [[-.32, .86], [.32, .86]]
      });
    }

    drawHUD(t, showText);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  return {
    duration: DURATION,
    title: 'Ang Huling Tren sa Estasyon (1952) — V2 Remaster',
    renderer,
    ready: Promise.resolve(),
    drawAt
  };
}
