// Tatlong Santa sa Bintana — "Piso Isang Ikot, Bawal Utang!" (115.0s)
// Synced to real Tagalog voiceover (114.99s).
// Full 7-Skill Upgraded Showcase: Auto 2D Pillow Normal Maps (buildCardNormalMap),
// Organic Hand-Drawn Wobble + Soft Crescent Shading, Dark Plum (#1b1622) Ink,
// Lip-Sync Envelope, Inverted-Hull 3D Ink Outlines, Ground Scuff Overlays,
// Fresnel Soft Volumetric Light Shafts, Procedural PBR Brick/Wood/Cobble Relief,
// 3-Layer Set Dressing + City Skyline, 3D Pink Bicycles with White Baskets,
// C1+C2 Smootherstep Move->Land->Hold & Out-and-Back Reveal, 0.68s Comic Starbursts,
// and 1-3 Word Bold Tagalog Captions. 100% deterministic by frame time t.

function createStory(T, canvas, w, h) {
  const DURATION = 115.0;
  const INK = '#1b1622';

  // ── 1. DETERMINISTIC MATH & C1+C2 SMOOTHERSTEP ──
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const smootherstep = (t) => { const x = clamp(t); return x * x * x * (x * (6 * x - 15) + 10); };
  const backOut = (t) => { const x = clamp(t) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };

  function lipSync(t, cues) {
    for (const c of cues) {
      if (t >= c.start && t <= c.end) {
        const fade = Math.min(1, (t - c.start) / 0.06, (c.end - t) / 0.06);
        const ch = 0.5 + 0.5 * Math.sin((t - c.start) * (c.rate ?? 24)) * Math.cos((t - c.start) * 10.7);
        return clamp(ch * (c.amp ?? 0.9) * fade);
      }
    }
    return 0;
  }

  function hashRnd(seed) {
    let s = seed >>> 0;
    return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  // ── 2. RENDERER, SCENE & CINEMATIC LIGHTING ──
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.autoClear = false;

  const scene = new T.Scene();
  scene.background = new T.Color(0x0b1024);
  scene.fog = new T.FogExp2(0x0b1024, 0.019);

  const camera = new T.PerspectiveCamera(44, w / h, 0.15, 160);

  const hemi = new T.HemisphereLight(0x7c96d8, 0x1a1528, 0.34);
  scene.add(hemi);

  const moonLight = new T.DirectionalLight(0xa4beff, 0.78);
  moonLight.position.set(-10, 20, -12);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 2; moonLight.shadow.camera.far = 52;
  moonLight.shadow.camera.left = -18; moonLight.shadow.camera.right = 18;
  moonLight.shadow.camera.top = 18; moonLight.shadow.camera.bottom = -18;
  moonLight.shadow.bias = -0.0012;
  scene.add(moonLight);

  // ── 3. PROCEDURAL PBR MAPS, INVERTED-HULL INK, SCUFF, FRESNEL SHAFTS ──
  function pbrBrickTex(base = '#6b3a2e', mortar = '#22181c', seed = 101) {
    const rnd = hashRnd(seed);
    const cM = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cM.width = cM.height = cB.width = cB.height = cR.width = cR.height = 512;
    const xM = cM.getContext('2d'), xB = cB.getContext('2d'), xR = cR.getContext('2d');
    xM.fillStyle = mortar; xM.fillRect(0, 0, 512, 512);
    xB.fillStyle = '#202020'; xB.fillRect(0, 0, 512, 512);
    xR.fillStyle = '#e4e4e4'; xR.fillRect(0, 0, 512, 512);
    const rows = 12, cols = 6, rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 3, by = r * rh + 3, bw = cw - 6, bh = rh - 6;
        const v = (rnd() - 0.5) * 24;
        xM.fillStyle = base; xM.fillRect(bx, by, bw, bh);
        xM.fillStyle = v > 0 ? `rgba(255,225,190,${(v / 260).toFixed(3)})` : `rgba(12,8,18,${(-v / 210).toFixed(3)})`;
        xM.fillRect(bx, by, bw, bh);
        const bv = Math.round(165 + rnd() * 65); xB.fillStyle = `rgb(${bv},${bv},${bv})`; xB.fillRect(bx, by, bw, bh);
        const rv = Math.round(170 + rnd() * 55); xR.fillStyle = `rgb(${rv},${rv},${rv})`; xR.fillRect(bx, by, bw, bh);
      }
    }
    const mk = (cv, srgb) => { const t = new T.CanvasTexture(cv); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    return { map: mk(cM, true), bumpMap: mk(cB, false), roughnessMap: mk(cR, false) };
  }

  function pbrWoodTex(base = '#6b4226', grain = '#3d2212', seed = 202) {
    const rnd = hashRnd(seed);
    const cM = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cM.width = cM.height = cB.width = cB.height = cR.width = cR.height = 512;
    const xM = cM.getContext('2d'), xB = cB.getContext('2d'), xR = cR.getContext('2d');
    xM.fillStyle = base; xM.fillRect(0, 0, 512, 512);
    xB.fillStyle = '#888'; xB.fillRect(0, 0, 512, 512);
    xR.fillStyle = '#b4b4b4'; xR.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6; i++) {
      const y = i * (512 / 6);
      xM.fillStyle = '#1b110d'; xM.fillRect(0, y, 512, 4);
      xB.fillStyle = '#1a1a1a'; xB.fillRect(0, y, 512, 4);
      for (let g = 0; g < 16; g++) {
        const gy = y + 6 + rnd() * (512 / 6 - 10);
        xM.fillStyle = grain; xM.globalAlpha = 0.28 + rnd() * 0.24; xM.fillRect(0, gy, 512, 1.5 + rnd() * 2.4);
        xB.fillStyle = '#b4b4b4'; xB.fillRect(0, gy, 512, 2);
      }
      xM.globalAlpha = 1;
    }
    const mk = (cv, srgb) => { const t = new T.CanvasTexture(cv); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    return { map: mk(cM, true), bumpMap: mk(cB, false), roughnessMap: mk(cR, false) };
  }

  function pbrCobbleTex(seed = 303) {
    const rnd = hashRnd(seed);
    const cM = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cM.width = cM.height = cB.width = cB.height = cR.width = cR.height = 512;
    const xM = cM.getContext('2d'), xB = cB.getContext('2d'), xR = cR.getContext('2d');
    xM.fillStyle = '#161a28'; xM.fillRect(0, 0, 512, 512);
    xB.fillStyle = '#1e1e1e'; xB.fillRect(0, 0, 512, 512);
    xR.fillStyle = '#555'; xR.fillRect(0, 0, 512, 512);
    const rows = 10, cols = 8, rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 4, by = r * rh + 4, bw = cw - 8, bh = rh - 8;
        const tone = Math.round(38 + rnd() * 26);
        xM.fillStyle = `rgb(${tone},${tone + 4},${tone + 15})`; xM.fillRect(bx, by, bw, bh);
        const bv = Math.round(150 + rnd() * 70); xB.fillStyle = `rgb(${bv},${bv},${bv})`; xB.fillRect(bx, by, bw, bh);
        const rv = rnd() < 0.35 ? Math.round(45 + rnd() * 40) : Math.round(145 + rnd() * 65);
        xR.fillStyle = `rgb(${rv},${rv},${rv})`; xR.fillRect(bx, by, bw, bh);
      }
    }
    const mk = (cv, srgb) => { const t = new T.CanvasTexture(cv); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    return { map: mk(cM, true), bumpMap: mk(cB, false), roughnessMap: mk(cR, false) };
  }

  const hullMatGlobal = new T.MeshBasicMaterial({ color: 0x1b1622, side: T.BackSide });
  function addInvertedHullInk(target, thickness = 0.032) {
    target.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry || obj.userData.__isInkHull) return;
      const hull = new T.Mesh(obj.geometry, hullMatGlobal);
      hull.scale.setScalar(1 + thickness);
      hull.userData.__isInkHull = true;
      obj.add(hull);
    });
    return target;
  }

  function inked(mesh, thresh = 24) {
    mesh.add(new T.LineSegments(new T.EdgesGeometry(mesh.geometry, thresh), new T.LineBasicMaterial({ color: 0x1b1622 })));
    return mesh;
  }

  function makeScuffOverlay(sw, sd, opts = {}) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const cx = cv.getContext('2d');
    const rnd = hashRnd(opts.seed ?? 919);
    for (let i = 0; i < (opts.count ?? 60); i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 16 + rnd() * 54;
      const g = cx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.05 + rnd() * 0.13;
      g.addColorStop(0, `rgba(14,10,18,${a.toFixed(3)})`);
      g.addColorStop(1, 'rgba(14,10,18,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill();
    }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(sw, sd), new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.96, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(opts.x ?? 0, (opts.y ?? 0) + 0.014, opts.z ?? 0); m.receiveShadow = true;
    return m;
  }

  function makeLightShaft(parent, topPos, botPos, opts = {}) {
    const vTop = new T.Vector3(...topPos), vBot = new T.Vector3(...botPos);
    const dir = vBot.clone().sub(vTop);
    const geo = new T.CylinderGeometry(opts.topRadius ?? 0.25, opts.bottomRadius ?? 2.3, dir.length(), 28, 1, true);
    const mat = new T.ShaderMaterial({
      uniforms: {
        uColor: { value: new T.Color(opts.color ?? 0xffcf7a) },
        uOpacity: { value: opts.opacity ?? 0.22 },
        uSoftness: { value: opts.softness ?? 2.2 }
      },
      vertexShader: `
        varying vec2 vUv; varying vec3 vNormalView; varying vec3 vViewDir;
        void main() {
          vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal); vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uOpacity; uniform float uSoftness;
        varying vec2 vUv; varying vec3 vNormalView; varying vec3 vViewDir;
        void main() {
          float fresnel = pow(abs(dot(vNormalView, vViewDir)), uSoftness);
          float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.08, 1.0 - vUv.y);
          gl_FragColor = vec4(uColor, fresnel * vFade * uOpacity);
        }`,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
    });
    const m = new T.Mesh(geo, mat);
    m.position.copy(vTop).add(vBot).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir.normalize());
    parent.add(m);
    return m;
  }

  function makeSignTex(title, sub = '', bg = '#fff7e8', fg = '#1b1622', border = '#d62828') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 200;
    const cx = cv.getContext('2d');
    cx.fillStyle = bg; cx.fillRect(0, 0, 512, 200);
    cx.strokeStyle = border; cx.lineWidth = 14; cx.strokeRect(10, 10, 492, 180);
    cx.fillStyle = fg; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '900 44px sans-serif';
    cx.fillText(title, 256, sub ? 72 : 100);
    if (sub) {
      cx.font = '900 38px sans-serif'; cx.fillStyle = '#c1121f';
      cx.fillText(sub, 256, 138);
    }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // Animated Wall Clock Canvas Texture (shows 11:05 PM!)
  const clockCv = document.createElement('canvas'); clockCv.width = clockCv.height = 256;
  const clockCtx = clockCv.getContext('2d');
  const clockTex = new T.CanvasTexture(clockCv); clockTex.colorSpace = T.SRGBColorSpace;
  function drawClock(hr, min) {
    const cx = clockCtx;
    cx.clearRect(0, 0, 256, 256);
    cx.fillStyle = '#fdf4df'; cx.beginPath(); cx.arc(128, 128, 118, 0, Math.PI * 2); cx.fill();
    cx.lineWidth = 12; cx.strokeStyle = INK; cx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      cx.lineWidth = i % 3 === 0 ? 7 : 3;
      cx.beginPath();
      cx.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
      cx.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
      cx.stroke();
    }
    const aH = ((hr + min / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    const aM = (min / 60) * Math.PI * 2 - Math.PI / 2;
    cx.lineCap = 'round';
    cx.lineWidth = 10; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.cos(aH) * 58, 128 + Math.sin(aH) * 58); cx.stroke();
    cx.lineWidth = 6; cx.strokeStyle = '#c1121f'; cx.beginPath(); cx.moveTo(128, 128); cx.lineTo(128 + Math.cos(aM) * 84, 128 + Math.sin(aM) * 84); cx.stroke();
    clockTex.needsUpdate = true;
  }
  drawClock(11, 5);

  // ── 4. HERO 3D PROP: PINK BICYCLE WITH WHITE FRONT BASKET (INVERTED-HULL INKED!) ──
  function buildPinkBike() {
    const g = new T.Group();
    const pinkMat = new T.MeshStandardMaterial({ color: 0xff6fa5, roughness: 0.36, metalness: 0.15 });
    const tireMat = new T.MeshStandardMaterial({ color: 0x222230, roughness: 0.85 });
    const chromeMat = new T.MeshStandardMaterial({ color: 0xe6ecf5, roughness: 0.25, metalness: 0.7 });
    const basketMat = new T.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.55 });

    // Front & rear wheels
    for (const wx of [-0.46, 0.46]) {
      const tire = new T.Mesh(new T.TorusGeometry(0.28, 0.045, 10, 24), tireMat);
      tire.position.set(wx, 0.30, 0); tire.castShadow = true; addInvertedHullInk(tire, 0.04); g.add(tire);
      const rim = new T.Mesh(new T.TorusGeometry(0.22, 0.02, 8, 20), chromeMat);
      rim.position.set(wx, 0.30, 0); g.add(rim);
      for (let s = 0; s < 4; s++) {
        const sp = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 0.44, 6), chromeMat);
        sp.position.set(wx, 0.30, 0); sp.rotation.z = (s / 4) * Math.PI; g.add(sp);
      }
    }
    // Pink frame tubes
    const bar1 = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 0.92, 8), pinkMat);
    bar1.rotation.z = Math.PI / 2 - 0.12; bar1.position.set(0, 0.48, 0); addInvertedHullInk(bar1, 0.06); g.add(bar1);
    const seatPost = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.52, 8), pinkMat);
    seatPost.position.set(-0.24, 0.52, 0); seatPost.rotation.z = 0.25; g.add(seatPost);
    const seat = new T.Mesh(new T.BoxGeometry(0.22, 0.07, 0.14), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
    seat.position.set(-0.30, 0.78, 0); inked(seat); g.add(seat);
    const fork = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.66, 8), pinkMat);
    fork.position.set(0.38, 0.58, 0); fork.rotation.z = 0.22; g.add(fork);
    const handle = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 0.52, 8), chromeMat);
    handle.rotation.x = Math.PI / 2; handle.position.set(0.32, 0.88, 0); g.add(handle);

    // WHITE FRONT BASKET (story signature!)
    const basket = new T.Mesh(new T.BoxGeometry(0.28, 0.24, 0.34), basketMat);
    basket.position.set(0.50, 0.76, 0); basket.castShadow = true; addInvertedHullInk(basket, 0.04); g.add(basket);
    // Pink ribbon bow on basket
    const bow = new T.Mesh(new T.BoxGeometry(0.08, 0.09, 0.16), pinkMat);
    bow.position.set(0.65, 0.78, 0); inked(bow); g.add(bow);

    return g;
  }

  // ── 5. AUTO PILLOW NORMAL-MAPPED 2D CHARACTER RIG ──
  function buildCardNormalMap(srcCanvas, blurPx = 8, depth = 1.4, size = 144) {
    const tmp = document.createElement('canvas'); tmp.width = tmp.height = size;
    const tctx = tmp.getContext('2d');
    const out = tctx.createImageData(size, size), od = out.data;
    const ntex = new T.CanvasTexture(tmp);
    ntex.generateMipmaps = false; ntex.minFilter = T.LinearFilter;
    const sc = depth * 2.2;
    function update() {
      tctx.clearRect(0, 0, size, size);
      tctx.filter = `blur(${blurPx}px)`;
      tctx.drawImage(srcCanvas, 0, 0, size, size);
      tctx.filter = 'none';
      const s = tctx.getImageData(0, 0, size, size).data;
      for (let y = 0; y < size; y++) {
        const y0 = Math.max(0, y - 1), y1 = Math.min(size - 1, y + 1);
        for (let x = 0; x < size; x++) {
          const x0 = Math.max(0, x - 1), x1 = Math.min(size - 1, x + 1);
          const gx = ((s[(y * size + x1) * 4 + 3] - s[(y * size + x0) * 4 + 3]) / 255) * sc;
          const gy = ((s[(y1 * size + x) * 4 + 3] - s[(y0 * size + x) * 4 + 3]) / 255) * sc;
          let nx = -gx, ny = gy, nz = 1.0;
          const len = Math.hypot(nx, ny, nz) || 1;
          const i = (y * size + x) * 4;
          od[i] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
          od[i + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
          od[i + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
          od[i + 3] = 255;
        }
      }
      tctx.putImageData(out, 0, 0); ntex.needsUpdate = true;
    }
    return { tex: ntex, update };
  }

  const EXPR = {
    happy:     { eL: 'open',    eR: 'open',    bL: [0.122, -0.016], bR: [0.122, -0.016], m: 'smile' },
    sad:       { eL: 'drowsy',  eR: 'drowsy',  bL: [0.100, -0.032], bR: [0.100, -0.032], m: 'frown' },
    angry:     { eL: 'open',    eR: 'open',    bL: [0.102,  0.044], bR: [0.102,  0.044], m: 'frown' },
    surprised: { eL: 'shock',   eR: 'shock',   bL: [0.148,  0.000], bR: [0.148,  0.000], m: 'open'  },
    wakeSmirk: { eL: 'halflid', eR: 'open',    bL: [0.118, -0.018], bR: [0.098,  0.022], m: 'smirk' },
    oneEye:    { eL: 'halflid', eR: 'open',    bL: [0.102,  0.020], bR: [0.126, -0.016], m: 'line'  },
    deadpan:   { eL: 'halflid', eR: 'halflid', bL: [0.104,  0.000], bR: [0.104,  0.000], m: 'flat'  },
    sly:       { eL: 'halflid', eR: 'halflid', bL: [0.120, -0.020], bR: [0.096,  0.026], m: 'smirk' },
  };

  function createActor(opts) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 576;
    const ctx = cv.getContext('2d');
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
    const nMap = buildCardNormalMap(cv, 7, 1.35, 144);

    const mat = new T.MeshStandardMaterial({
      map, normalMap: nMap.tex, normalScale: new T.Vector2(0.82, 0.82),
      alphaTest: 0.42, side: T.DoubleSide, depthWrite: true, roughness: 0.86, metalness: 0.0,
      emissiveMap: map, emissive: 0xffffff, emissiveIntensity: opts.emissiveFloor ?? 0.28
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(2.56, 2.56).translate(0, 1.12, 0), mat);
    mesh.scale.setScalar(opts.scale ?? 1.0);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: 0.42, side: T.DoubleSide });
    scene.add(mesh);

    const shadow = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: 0x161224, transparent: true, opacity: 0.24, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.scale.set(0.36 * (opts.scale ?? 1), 0.12 * (opts.scale ?? 1), 1);
    scene.add(shadow);

    function drawWobbleHead(cx, cy, rx, ry) {
      ctx.beginPath();
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * Math.PI * 2;
        const wob = 1 + 0.025 * Math.cos(4 * a + Math.PI) + 0.017 * Math.cos(3 * a + Math.PI / 2);
        const px = cx + Math.cos(a) * rx * wob, py = cy + Math.sin(a) * ry * wob;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    }

    function pose(p) {
      const at = p.at ?? [0, 0, 0];
      mesh.position.set(at[0], at[1], at[2]);
      shadow.position.set(at[0], at[1] + 0.014, at[2]);
      shadow.visible = p.groundShadow !== false && p.visible !== false;
      mesh.visible = p.visible !== false;
      if (!mesh.visible) return;

      mesh.rotation.y = Math.atan2(camera.position.x - at[0], camera.position.z - at[2]);

      const S = 576 / 2.56;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 576, 576);
      ctx.setTransform(S, 0, 0, -S, 288, 576 - 0.16 * S);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';

      const hipY = p.hipY ?? 0.64;
      const lean = p.lean ?? 0;
      const isSanta = p.santa ?? opts.santa ?? false;
      const shirtCol = isSanta ? '#c92a2a' : opts.shirt;
      const accentCol = isSanta ? '#ffffff' : opts.accent;

      // Ultra-thin stick legs (with planted walk cycle)
      const stride = p.stride ?? 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 0.024;
      for (const s of [-1, 1]) {
        const fx = s * 0.15 + s * stride;
        const fy = (s === 1 ? Math.max(0, stride) : Math.max(0, -stride)) * 0.25;
        ctx.beginPath(); ctx.moveTo(s * 0.09, hipY);
        ctx.quadraticCurveTo(s * 0.14 + s * stride * 0.35, hipY * 0.5, fx, fy); ctx.stroke();
      }

      ctx.save(); ctx.translate(0, hipY); ctx.rotate(lean);
      // Off-center dark back-shape
      const bw = isSanta ? 0.28 : (opts.child ? 0.20 : 0.23);
      const bh = opts.child ? 0.52 : 0.64;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-bw - 0.03, -0.02); ctx.lineTo(bw + 0.01, -0.02);
      ctx.lineTo(bw - 0.04, bh + 0.02); ctx.lineTo(-bw + 0.01, bh + 0.02); ctx.closePath(); ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-bw, 0); ctx.quadraticCurveTo(0, -0.03, bw, 0);
      ctx.lineTo(bw - 0.04, bh); ctx.quadraticCurveTo(0, bh + 0.03, -bw + 0.04, bh); ctx.closePath();
      ctx.fillStyle = shirtCol; ctx.fill();

      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(18,12,32,0.20)'; ctx.fillRect(0.05, -0.05, 0.32, 0.8);
      if (isSanta) {
        // White Santa fur trim + black belt + gold buckle
        ctx.fillStyle = '#fdfbf7'; ctx.fillRect(-0.045, 0, 0.09, bh);
        ctx.fillRect(-bw, -0.02, bw * 2, 0.09);
        ctx.fillStyle = '#1b1622'; ctx.fillRect(-bw, 0.20, bw * 2, 0.09);
        ctx.fillStyle = '#ffd166'; ctx.fillRect(-0.055, 0.19, 0.11, 0.11);
      } else {
        ctx.fillStyle = accentCol;
        ctx.beginPath(); ctx.moveTo(-0.08, bh + 0.01); ctx.lineTo(0, bh - 0.16); ctx.lineTo(0.08, bh + 0.01); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.lineWidth = 0.040; ctx.strokeStyle = INK; ctx.stroke();

      // Arms
      const hL = p.handL ?? [-0.34, 0.22];
      const hR = p.handR ?? [0.34, 0.22];
      ctx.strokeStyle = INK; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.moveTo(-bw + 0.05, bh - 0.08); ctx.quadraticCurveTo((hL[0] - bw) * 0.45, bh * 0.52, hL[0], hL[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bw - 0.05, bh - 0.08); ctx.quadraticCurveTo((hR[0] + bw) * 0.45, bh * 0.52, hR[0], hR[1]); ctx.stroke();

      // Held props: Letter / Keys / Coins
      if (p.holdLetter) {
        ctx.save(); ctx.translate(hR[0], hR[1]); ctx.rotate(0.15);
        ctx.fillStyle = '#fff9eb'; ctx.strokeStyle = INK; ctx.lineWidth = 0.024;
        ctx.fillRect(-0.11, -0.08, 0.22, 0.16); ctx.strokeRect(-0.11, -0.08, 0.22, 0.16);
        ctx.strokeStyle = '#c92a2a'; ctx.lineWidth = 0.016;
        ctx.beginPath(); ctx.moveTo(-0.10, 0.07); ctx.lineTo(0, -0.01); ctx.lineTo(0.10, 0.07); ctx.stroke();
        ctx.restore();
      }
      if (p.holdKeys) {
        ctx.save(); ctx.translate(hR[0], hR[1]); ctx.rotate(Math.sin(p.t ?? 0) * 0.4);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 0.026;
        ctx.beginPath(); ctx.arc(0, 0.04, 0.045, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-0.04, -0.10); ctx.moveTo(0, 0); ctx.lineTo(0.05, -0.09); ctx.stroke();
        ctx.restore();
      }
      if (p.holdCoins) {
        for (const [cx, cy] of [[hR[0] - 0.03, hR[1] + 0.02], [hR[0] + 0.05, hR[1] + 0.05]]) {
          ctx.fillStyle = '#ffd166'; ctx.strokeStyle = INK; ctx.lineWidth = 0.018;
          ctx.beginPath(); ctx.arc(cx, cy, 0.055, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }

      // Head (organic wobble + soft crescent shade + re-traced outline!)
      const headY = bh + 0.23;
      ctx.save(); ctx.translate(0, headY + (p.headBob ?? 0)); ctx.rotate(p.headTilt ?? 0);
      drawWobbleHead(0, 0, 0.27, 0.245);
      const fg = ctx.createRadialGradient(-0.07, 0.08, 0.04, 0, 0, 0.34);
      fg.addColorStop(0, '#fdf7f1'); fg.addColorStop(1, '#ece0d6');
      ctx.fillStyle = fg; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(205,182,174,0.42)';
      ctx.beginPath(); ctx.arc(0.14, -0.10, 0.23, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawWobbleHead(0, 0, 0.27, 0.245);
      ctx.lineWidth = 0.042; ctx.strokeStyle = INK; ctx.stroke();

      // Hair / Santa Hat
      if (isSanta) {
        ctx.fillStyle = '#c92a2a'; ctx.strokeStyle = INK; ctx.lineWidth = 0.034;
        ctx.beginPath(); ctx.moveTo(-0.24, 0.14); ctx.quadraticCurveTo(0, 0.44, 0.28, 0.22);
        ctx.lineTo(0.24, 0.14); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.roundRect(-0.26, 0.10, 0.52, 0.09, 0.04); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0.30, 0.21, 0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (opts.hair === 'pigtails') {
        ctx.fillStyle = '#261e2e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.032;
        ctx.beginPath(); ctx.arc(-0.28, 0.14, 0.09, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0.28, 0.14, 0.09, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0.14, 0.23, 0.12 * Math.PI, 0.88 * Math.PI); ctx.fill(); ctx.stroke();
        // Pink hair ribbons
        ctx.fillStyle = '#ff6fa5';
        ctx.beginPath(); ctx.arc(-0.22, 0.18, 0.04, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0.22, 0.18, 0.04, 0, Math.PI * 2); ctx.fill();
      } else if (opts.hair === 'bun') {
        ctx.fillStyle = '#261e2e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.034;
        ctx.beginPath(); ctx.arc(0, 0.27, 0.095, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0.14, 0.23, 0.12 * Math.PI, 0.88 * Math.PI); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = '#252030'; ctx.strokeStyle = INK; ctx.lineWidth = 0.034;
        ctx.beginPath(); ctx.arc(0, 0.14, 0.23, 0.1 * Math.PI, 0.9 * Math.PI); ctx.fill(); ctx.stroke();
      }

      // Santa Beard (droops crookedly when punched!)
      if (isSanta && p.beard !== false) {
        ctx.save();
        if (p.droopyBeard) { ctx.translate(0.06, -0.06); ctx.rotate(-0.32); }
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 0.028;
        ctx.beginPath();
        ctx.moveTo(-0.18, -0.05); ctx.quadraticCurveTo(-0.20, -0.26, 0, -0.28);
        ctx.quadraticCurveTo(0.20, -0.26, 0.18, -0.05);
        ctx.quadraticCurveTo(0, -0.10, -0.18, -0.05); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // Face cluster
      const ex = EXPR[p.expr ?? 'deadpan'] ?? EXPR.deadpan;
      const blink = p.blink ?? false;
      const gazeX = (p.gaze ?? 0) * 0.024;
      const eSt = [blink ? 'closed' : ex.eL, blink ? 'closed' : ex.eR];
      const bSt = [ex.bL, ex.bR];
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1;
        const exX = s * 0.086 + gazeX, exY = 0.024;
        const st = eSt[i];
        ctx.strokeStyle = INK; ctx.fillStyle = INK;
        if (st === 'closed' || st === 'flat') {
          ctx.lineWidth = 0.024; ctx.beginPath(); ctx.moveTo(exX - 0.036, exY); ctx.lineTo(exX + 0.036, exY); ctx.stroke();
        } else if (st === 'shock') {
          ctx.fillStyle = '#ffffff'; ctx.lineWidth = 0.022;
          ctx.beginPath(); ctx.arc(exX, exY, 0.046, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(exX, exY, 0.017, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.ellipse(exX, exY, 0.025, st === 'drowsy' ? 0.015 : 0.029, 0, 0, Math.PI * 2); ctx.fill();
          if (st === 'halflid' || st === 'drowsy') {
            ctx.lineWidth = 0.022; ctx.beginPath(); ctx.moveTo(exX - 0.040, exY + 0.022); ctx.lineTo(exX + 0.040, exY + 0.022); ctx.stroke();
          }
        }
        const [by, sl] = bSt[i];
        ctx.lineWidth = 0.024; ctx.beginPath(); ctx.moveTo(exX - s * 0.040, by - sl * 0.5); ctx.lineTo(exX + s * 0.040, by + sl * 0.5); ctx.stroke();
      }

      // Mouth
      const talk = p.talk ?? 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 0.022;
      if (talk > 0.16 || ex.m === 'open') {
        ctx.fillStyle = '#381523';
        ctx.beginPath(); ctx.ellipse(0, -0.095, 0.044, 0.018 + 0.038 * (ex.m === 'open' ? 0.92 : talk), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (ex.m === 'smile') {
        ctx.beginPath(); ctx.arc(0, -0.068, 0.052, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      } else if (ex.m === 'smirk') {
        ctx.beginPath(); ctx.moveTo(-0.035, -0.092); ctx.quadraticCurveTo(0.01, -0.095, 0.045, -0.072); ctx.stroke();
      } else if (ex.m === 'frown') {
        ctx.beginPath(); ctx.arc(0, -0.125, 0.046, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(-0.035, -0.090); ctx.lineTo(0.035, -0.090); ctx.stroke();
      }

      if (p.sweat) {
        ctx.fillStyle = '#6ec6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 0.016;
        ctx.beginPath(); ctx.moveTo(0.24, 0.12); ctx.quadraticCurveTo(0.29, 0.03, 0.24, 0); ctx.quadraticCurveTo(0.19, 0.03, 0.24, 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      ctx.restore();

      map.needsUpdate = true;
      nMap.update();
    }
    return { mesh, shadow, pose };
  }

  // ── 6. BUILD 3-ZONE CONNECTED 3D WORLD ──
  const cobblePBR = pbrCobbleTex(303);
  cobblePBR.map.repeat.set(10, 10); cobblePBR.bumpMap.repeat.set(10, 10); cobblePBR.roughnessMap.repeat.set(10, 10);
  const brickPBR = pbrBrickTex('#6c3b2e', '#22181d', 101);
  brickPBR.map.repeat.set(3, 2); brickPBR.bumpMap.repeat.set(3, 2); brickPBR.roughnessMap.repeat.set(3, 2);
  const woodPBR = pbrWoodTex('#6d4329', '#3d2213', 202);
  woodPBR.map.repeat.set(2, 2); woodPBR.bumpMap.repeat.set(2, 2); woodPBR.roughnessMap.repeat.set(2, 2);

  // Exterior Street + Ground Scuff
  const street = new T.Mesh(
    new T.PlaneGeometry(60, 56),
    new T.MeshStandardMaterial({ map: cobblePBR.map, bumpMap: cobblePBR.bumpMap, bumpScale: 0.07, roughnessMap: cobblePBR.roughnessMap, roughness: 0.72, metalness: 0.08 })
  );
  street.rotation.x = -Math.PI / 2; street.receiveShadow = true; scene.add(street);
  scene.add(makeScuffOverlay(18, 12, { x: 0, z: 2.0, seed: 808 }));

  // ZONE 1: Exterior House Facade with Recessed Window (True Depth Occlusion!)
  const extGrp = new T.Group();
  const houseFront = new T.Mesh(
    new T.BoxGeometry(12.4, 7.2, 1.0),
    new T.MeshStandardMaterial({ map: brickPBR.map, bumpMap: brickPBR.bumpMap, bumpScale: 0.08, roughnessMap: brickPBR.roughnessMap, roughness: 0.85 })
  );
  houseFront.position.set(0, 3.6, -4.6); houseFront.castShadow = true; houseFront.receiveShadow = true; inked(houseFront); extGrp.add(houseFront);

  // Wainscoting & Pilasters (Layer 1 Architectural Trim)
  const wain = new T.Mesh(new T.BoxGeometry(12.5, 1.3, 0.18), new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.78 }));
  wain.position.set(0, 0.75, -4.06); inked(wain); extGrp.add(wain);
  for (const px of [-6.0, -2.6, 2.6, 6.0]) {
    const pil = new T.Mesh(new T.BoxGeometry(0.32, 7.2, 0.24), new T.MeshStandardMaterial({ color: 0x3a241b, roughness: 0.85 }));
    pil.position.set(px, 3.6, -4.05); inked(pil); extGrp.add(pil);
  }

  // Front Window Frame + Glowing Interior Backing (toggles brighter at 81.2s!)
  const winBackMat = new T.MeshBasicMaterial({ color: 0x262942 });
  const winBack = new T.Mesh(new T.PlaneGeometry(2.8, 1.9), winBackMat);
  winBack.position.set(0, 2.35, -4.06); extGrp.add(winBack);
  const winSill = new T.Mesh(new T.BoxGeometry(3.1, 0.22, 0.56), new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.72 }));
  winSill.position.set(0, 1.42, -3.88); inked(winSill); extGrp.add(winSill);
  const winCover = new T.Mesh(new T.BoxGeometry(3.0, 1.35, 0.30), new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.82 }));
  winCover.position.set(0, 0.70, -3.92); inked(winCover); extGrp.add(winCover);
  // Window top trim
  const winTop = new T.Mesh(new T.BoxGeometry(3.1, 0.20, 0.36), new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.72 }));
  winTop.position.set(0, 3.35, -3.94); inked(winTop); extGrp.add(winTop);

  // Exterior House Door (right side, where Nanay & Mimi come out!)
  const door = new T.Mesh(new T.BoxGeometry(1.5, 2.7, 0.16), new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.76 }));
  door.position.set(4.1, 1.45, -4.04); inked(door); extGrp.add(door);

  // Hanging Glowing Parol above front window
  const extParol = new T.Mesh(new T.OctahedronGeometry(0.65, 0), new T.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 1.2, roughness: 0.35 }));
  extParol.scale.set(1.0, 1.0, 0.25); extParol.position.set(0, 4.45, -3.85); addInvertedHullInk(extParol, 0.04); extGrp.add(extParol);

  // Glowing Streetlamp (Left foreground parallax + Fresnel volumetric shaft!)
  const lampGrp = new T.Group(); lampGrp.position.set(-4.8, 0, 1.2);
  const pole = new T.Mesh(new T.CylinderGeometry(0.08, 0.11, 5.4, 10), new T.MeshStandardMaterial({ color: 0x242836, roughness: 0.6 }));
  pole.position.y = 2.7; inked(pole); lampGrp.add(pole);
  const arm = new T.Mesh(new T.BoxGeometry(1.2, 0.09, 0.09), new T.MeshStandardMaterial({ color: 0x242836, roughness: 0.6 }));
  arm.position.set(0.55, 5.35, 0); inked(arm); lampGrp.add(arm);
  const bulb = new T.Mesh(new T.SphereGeometry(0.20, 12, 12), new T.MeshBasicMaterial({ color: 0xffe59e }));
  bulb.position.set(1.05, 5.22, 0); lampGrp.add(bulb);
  const streetLight = new T.PointLight(0xffcb74, 4.2, 18, 1.4);
  streetLight.position.set(1.05, 5.05, 0); lampGrp.add(streetLight);
  makeLightShaft(lampGrp, [1.05, 5.15, 0], [1.05, 0.05, 0], { color: 0xffd280, topRadius: 0.24, bottomRadius: 2.5, opacity: 0.22, softness: 2.2 });
  extGrp.add(lampGrp);

  const winLight = new T.PointLight(0xffca6b, 1.2, 10, 1.5);
  winLight.position.set(0, 2.4, -3.2); extGrp.add(winLight);

  // Metal Gate (left side — "maingay po yung gate")
  const gate = new T.Mesh(new T.BoxGeometry(2.2, 1.7, 0.12), new T.MeshStandardMaterial({ color: 0x3b4254, roughness: 0.6, metalness: 0.4 }));
  gate.position.set(-4.6, 0.9, -3.6); inked(gate); extGrp.add(gate);

  // Swaying trees
  const swayTrees = [];
  for (const [tx, tz] of [[-7.6, -2.5], [7.8, -2.8]]) {
    const tg = new T.Group(); tg.position.set(tx, 0, tz);
    const tr = new T.Mesh(new T.CylinderGeometry(0.18, 0.26, 2.7, 8), new T.MeshStandardMaterial({ color: 0x422a1e, roughness: 0.9 }));
    tr.position.y = 1.35; inked(tr); tg.add(tr);
    const cr = new T.Group(); cr.position.y = 2.7;
    const f = new T.Mesh(new T.IcosahedronGeometry(1.15, 1), new T.MeshStandardMaterial({ color: 0x1e4d3a, roughness: 0.85 }));
    addInvertedHullInk(f, 0.03); cr.add(f); tg.add(cr); extGrp.add(tg);
    swayTrees.push({ cr, ph: tx });
  }

  // Far City Skyline + Moon + Clouds (Layer 3 Horizon Backdrop)
  const rndSky = hashRnd(777);
  for (let i = 0; i < 16; i++) {
    const bw = 2.6 + rndSky() * 3.0, bh = 6.5 + rndSky() * 11.5;
    const bx = -28 + (i / 15) * 56, bz = -22 - rndSky() * 6;
    const bld = new T.Mesh(new T.BoxGeometry(bw, bh, 2.4), new T.MeshStandardMaterial({ color: 0x11172a, roughness: 0.92 }));
    bld.position.set(bx, bh / 2 - 0.5, bz); extGrp.add(bld);
    const cols = Math.max(2, Math.floor(bw / 0.9)), rows = Math.max(3, Math.floor(bh / 1.5));
    const winM = new T.MeshBasicMaterial({ color: 0xffd584 });
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (rndSky() < 0.42) {
        const w2 = new T.Mesh(new T.PlaneGeometry(0.32, 0.46), winM);
        w2.position.set(bx - bw * 0.34 + (c / Math.max(1, cols - 1)) * bw * 0.68, 1.0 + r * 1.35, bz + 1.25);
        extGrp.add(w2);
      }
    }
  }
  const moon = new T.Mesh(new T.CircleGeometry(2.2, 24), new T.MeshBasicMaterial({ color: 0xe6f0ff }));
  moon.position.set(-10, 15.5, -28); extGrp.add(moon);
  scene.add(extGrp);

  // ZONE 2: Interior Living Room (Sala) at X = 26 (seamless connected stage for flashback!)
  const salaGrp = new T.Group(); salaGrp.position.set(26, 0, 0);
  const salaFloor = new T.Mesh(new T.PlaneGeometry(14, 12), new T.MeshStandardMaterial({ map: woodPBR.map, bumpMap: woodPBR.bumpMap, bumpScale: 0.05, roughness: 0.72 }));
  salaFloor.rotation.x = -Math.PI / 2; salaFloor.receiveShadow = true; salaGrp.add(salaFloor);
  const salaBack = new T.Mesh(new T.BoxGeometry(14, 6.6, 0.4), new T.MeshStandardMaterial({ color: 0x5c372a, roughness: 0.88 }));
  salaBack.position.set(0, 3.3, -4.2); inked(salaBack); salaGrp.add(salaBack);
  const salaWain = new T.Mesh(new T.BoxGeometry(14, 1.4, 0.48), new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.78 }));
  salaWain.position.set(0, 0.7, -4.16); inked(salaWain); salaGrp.add(salaWain);
  // Christmas Tree in Sala
  const treeGrp = new T.Group(); treeGrp.position.set(-2.6, 0, -3.1);
  for (let k = 0; k < 3; k++) {
    const cone = new T.Mesh(new T.ConeGeometry(1.15 - k * 0.25, 1.35, 8), new T.MeshStandardMaterial({ color: 0x1b5e3a, roughness: 0.8 }));
    cone.position.y = 1.0 + k * 0.85; addInvertedHullInk(cone, 0.03); treeGrp.add(cone);
  }
  const starTop = new T.Mesh(new T.OctahedronGeometry(0.24, 0), new T.MeshBasicMaterial({ color: 0xffe66d }));
  starTop.position.y = 3.55; treeGrp.add(starTop);
  salaGrp.add(treeGrp);
  // Framed Ship Photo on Sala Wall ("papa niya sumampa sa barko")
  const shipFrame = new T.Mesh(new T.BoxGeometry(1.4, 1.05, 0.08), new T.MeshBasicMaterial({ map: makeSignTex('PAPA (BARKO)', 'SEAMAN 2026', '#1e3557', '#ffe66d', '#e09f3e') }));
  shipFrame.position.set(1.8, 3.1, -3.95); inked(shipFrame); salaGrp.add(shipFrame);
  // Wall Clock in Sala
  const salaClock = new T.Mesh(new T.CircleGeometry(0.55, 24), new T.MeshBasicMaterial({ map: clockTex }));
  salaClock.position.set(0, 3.65, -3.94); salaGrp.add(salaClock);
  // Warm Sala Lamp + Fresnel Shaft
  const salaLight = new T.PointLight(0xffca7a, 4.6, 14, 1.4);
  salaLight.position.set(0, 4.4, -1.2); salaGrp.add(salaLight);
  makeLightShaft(salaGrp, [0, 4.8, -1.2], [0, 0.1, -1.2], { color: 0xffd280, topRadius: 0.3, bottomRadius: 2.8, opacity: 0.18, softness: 2.3 });
  scene.add(salaGrp);

  // 3 HERO PINK BICYCLES WITH WHITE BASKETS!
  const bike1 = buildPinkBike(); bike1.position.set(-2.3, 0, -2.0); bike1.rotation.y = 0.25; scene.add(bike1);
  const bike2 = buildPinkBike(); bike2.position.set(0.0, 0, -1.9);  bike2.rotation.y = -0.15; scene.add(bike2);
  const bike3 = buildPinkBike(); bike3.position.set(2.3, 0, -2.0);  bike3.rotation.y = -0.35; scene.add(bike3);
  const salaBike = buildPinkBike(); salaBike.position.set(26 + 0.0, 0, -2.4); salaBike.rotation.y = -0.25; scene.add(salaBike);

  // Exterior Wall Clock (appears when Mimi checks the clock at 84s-92s)
  const extClock = new T.Mesh(new T.CircleGeometry(0.48, 24), new T.MeshBasicMaterial({ map: clockTex }));
  extClock.position.set(2.2, 3.2, -3.92); scene.add(extClock);

  // Finale Sign: "PISO ISANG IKOT — BAWAL UTANG!" (100% centered inside inner 70% safe band!)
  const pisoSign = new T.Mesh(
    new T.BoxGeometry(2.55, 0.98, 0.08),
    new T.MeshBasicMaterial({ map: makeSignTex('PISO ISANG IKOT', 'BAWAL UTANG!', '#fff8e7', '#1b1622', '#e63946') })
  );
  pisoSign.position.set(0, 3.05, -2.4); inked(pisoSign); pisoSign.visible = false; scene.add(pisoSign);

  // Stuck Santa Rear-End Prop at Window (45s - 52.8s!)
  const stuckButtGrp = new T.Group(); stuckButtGrp.position.set(0, 2.05, -3.85);
  const buttSphere = new T.Mesh(new T.SphereGeometry(0.42, 16, 14), new T.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.75 }));
  buttSphere.scale.set(1.15, 0.95, 1.0); addInvertedHullInk(buttSphere, 0.04); stuckButtGrp.add(buttSphere);
  const beltBand = new T.Mesh(new T.BoxGeometry(0.95, 0.14, 0.75), new T.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.6 }));
  beltBand.position.set(0, 0.12, -0.05); stuckButtGrp.add(beltBand);
  for (const lx of [-0.22, 0.22]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.08, 0.07, 0.75, 8), new T.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.8 }));
    leg.position.set(lx, -0.45, 0.22); leg.rotation.x = 0.55; addInvertedHullInk(leg, 0.05); stuckButtGrp.add(leg);
    const boot = new T.Mesh(new T.BoxGeometry(0.18, 0.14, 0.28), new T.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.5 }));
    boot.position.set(lx, -0.78, 0.45); stuckButtGrp.add(boot);
  }
  stuckButtGrp.visible = false; scene.add(stuckButtGrp);

  // ── 7. CAST (7 LIT NORMAL-MAPPED 2D CHARACTERS) ──
  const tito   = createActor({ shirt: '#2b5876', accent: '#f6c445', scale: 1.04 });
  const mimi   = createActor({ shirt: '#ff6fa5', accent: '#ffffff', hair: 'pigtails', child: true, scale: 0.76 });
  const kiko   = createActor({ shirt: '#3a7d7b', accent: '#ffd166', scale: 1.02 });
  const bong   = createActor({ shirt: '#c92a2a', accent: '#ffffff', santa: true, scale: 1.05 });
  const junjun = createActor({ shirt: '#c92a2a', accent: '#ffffff', santa: true, scale: 1.03 });
  const nanay  = createActor({ shirt: '#6a4c93', accent: '#f4a261', hair: 'bun', scale: 1.00 });
  const kid1   = createActor({ shirt: '#4ea8de', accent: '#ffffff', child: true, scale: 0.74 });
  const kid2   = createActor({ shirt: '#52b788', accent: '#ffffff', child: true, scale: 0.74 });

  // ── 8. 813-FRAMING CAMERA CHOREOGRAPHY (115.0s) ──
  function sampleCam(t) {
    const seg = (t0, t1, a, b) => {
      const u = smootherstep((t - t0) / Math.max(1e-5, t1 - t0));
      return {
        pos: [mix(a.pos[0], b.pos[0], u), mix(a.pos[1], b.pos[1], u), mix(a.pos[2], b.pos[2], u)],
        look: [mix(a.look[0], b.look[0], u), mix(a.look[1], b.look[1], u), mix(a.look[2], b.look[2], u)],
        fov: mix(a.fov, b.fov, u)
      };
    };

    const EXT_HOOK   = { pos: [-1.4, 2.3, 5.2], look: [0.0, 1.8, -3.2], fov: 46 };
    const EXT_HOOK2  = { pos: [ 1.2, 2.1, 4.4], look: [0.0, 1.7, -3.2], fov: 44 };
    const SALA_WIDE  = { pos: [26.0, 2.2, 4.8], look: [26.0, 1.7, -3.4], fov: 46 };
    const SALA_MIMI  = { pos: [26.8, 1.7, 2.4], look: [26.4, 1.35, -2.5], fov: 38 };
    const SALA_BIKE  = { pos: [25.6, 1.6, 2.0], look: [26.0, 0.9, -2.4], fov: 36 };
    const SALA_PLAN  = { pos: [26.0, 2.0, 3.8], look: [26.0, 1.6, -2.8], fov: 42 };
    const EXT_BUTT   = { pos: [-0.8, 2.1, 2.8], look: [0.0, 1.9, -3.8], fov: 40 };
    const EXT_PUNCH  = { pos: [ 0.6, 1.9, 3.2], look: [0.0, 1.5, -2.6], fov: 38 };
    const EXT_REVEAL = { pos: [ 0.0, 3.8, 8.6], look: [0.0, 1.7, -2.6], fov: 48 };
    const EXT_WIN_MI = { pos: [ 0.3, 2.3, 3.4], look: [0.4, 2.2, -3.9], fov: 40 };
    const EXT_BIKES  = { pos: [-1.6, 2.5, 6.2], look: [0.4, 1.4, -1.8], fov: 46 };
    const EXT_FINALE = { pos: [ 0.0, 2.0, 5.4], look: [0.0, 1.85, -2.4], fov: 40 };

    let c;
    if (t < 6.2)       c = seg(0.0, 6.2, EXT_HOOK, EXT_HOOK2);           // Opening 3-Santa brawl
    else if (t < 15.0) c = seg(6.2, 11.0, SALA_WIDE, SALA_MIMI);         // Flashback Sala + Mimi
    else if (t < 23.0) c = seg(15.0, 18.0, SALA_MIMI, SALA_BIKE);        // Letter + Pink Bike reveal
    else if (t < 32.0) c = seg(23.0, 25.0, SALA_BIKE, SALA_MIMI);        // Secret whisper
    else if (t < 45.0) c = seg(32.0, 35.0, SALA_MIMI, SALA_PLAN);        // Tito + Kiko plan
    else if (t < 52.8) c = seg(45.0, 47.0, EXT_HOOK, EXT_BUTT);          // 11PM stuck Santa butt!
    else if (t < 72.5) c = seg(52.8, 55.0, EXT_BUTT, EXT_PUNCH);         // Punch + Bong & Junjun reveal
    else if (t < 81.2) c = seg(72.5, 75.0, EXT_PUNCH, EXT_REVEAL);       // Out-and-Back Reveal: 3 bikes!
    else if (t < 92.2) c = seg(81.2, 83.2, EXT_REVEAL, EXT_WIN_MI);      // House lights on + Mimi at window
    else if (t < 106.0) c = seg(92.2, 95.0, EXT_WIN_MI, EXT_BIKES);      // Mimi pushes bikes to kids
    else               c = seg(106.0, 108.5, EXT_BIKES, EXT_FINALE);     // Telephoto Finale: Piso Isang Ikot!

    let sx = Math.sin(t * 1.6) * 0.020, sy = Math.cos(t * 2.1) * 0.015;
    for (const [st, amp] of [[1.0, 0.18], [54.4, 0.24], [64.4, 0.22]]) {
      const dt = t - st;
      if (dt >= 0 && dt < 0.35) {
        const d = Math.exp(-dt * 11);
        sx += Math.sin(dt * 95) * amp * d; sy += Math.cos(dt * 110) * amp * d;
      }
    }
    return { pos: [c.pos[0] + sx, Math.max(0.65, c.pos[1] + sy), c.pos[2]], look: c.look, fov: c.fov };
  }

  // ── 9. 2D HUD OVERLAY (VIGNETTE, 0.68s COMIC STARBURSTS, SYNCED TAGALOG CAPTIONS) ──
  const hudCv = document.createElement('canvas'); hudCv.width = w; hudCv.height = h;
  const hudCtx = hudCv.getContext('2d');
  const hudTex = new T.CanvasTexture(hudCv); hudTex.colorSpace = T.SRGBColorSpace;
  const hudScene = new T.Scene(), hudCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  hudScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false })));

  const CAPTIONS = [
    { start: 0.1,  end: 3.0,  text: 'TATLONG SANTA NAGSUNTOKAN!', hi: 'SANTA' },
    { start: 3.1,  end: 6.1,  text: 'SINO UNANG PAPASOK?!',       hi: 'UNANG' },
    { start: 6.4,  end: 10.6, text: 'BISPERAS NG PASKO — MIMI',   hi: 'MIMI' },
    { start: 11.0, end: 14.8, text: 'WALA ANG PAPA NIYA...',      hi: 'PAPA' },
    { start: 15.2, end: 18.6, text: 'SULAT PARA KAY SANTA',       hi: 'SANTA' },
    { start: 18.8, end: 22.8, text: 'PINK BIKE + WHITE BASKET!',  hi: 'PINK' },
    { start: 24.4, end: 28.2, text: 'SA BINTANA KA DUMAAN!',      hi: 'BINTANA' },
    { start: 28.4, end: 31.8, text: 'WAG SABIHIN SA IBA!',        hi: 'WAG' },
    { start: 32.2, end: 36.8, text: 'NAG-AMBAGAN KAMI NI KIKO',   hi: 'KIKO' },
    { start: 37.2, end: 44.6, text: 'PLANO SA ALAS DOSE...',      hi: 'ALAS' },
    { start: 45.2, end: 49.8, text: 'PULANG PUWET SA BINTANA?!',  hi: 'PUWET' },
    { start: 50.2, end: 52.8, text: 'HOY, SINO KA?!',             hi: 'SINO' },
    { start: 53.2, end: 56.6, text: 'SINUNTOK YUNG UNAN KO!',     hi: 'SINUNTOK' },
    { start: 56.8, end: 59.4, text: 'MAGNANAKAW! BITAWAN MO!',    hi: 'MAGNANAKAW!' },
    { start: 59.6, end: 63.0, text: 'ISA PANG SANTA?!',           hi: 'SANTA?!' },
    { start: 63.2, end: 66.8, text: 'GUMANTI AKO — PAK!',         hi: 'PAK!' },
    { start: 67.2, end: 72.4, text: 'SI BONG AT SI JUNJUN?!',     hi: 'JUNJUN?!' },
    { start: 72.8, end: 76.6, text: 'PAREHONG SULAT NI MIMI!',    hi: 'SULAT' },
    { start: 76.8, end: 81.0, text: 'TATLONG PINK NA BISIKLETA!', hi: 'TATLONG' },
    { start: 81.4, end: 85.6, text: 'BUKAS ILAW — SUMILIP SI MIMI', hi: 'MIMI' },
    { start: 86.2, end: 92.0, text: 'BA\'T SABAY-SABAY KAYO?!',   hi: 'SABAY-SABAY' },
    { start: 92.4, end: 96.2, text: 'AANHIN MO TATLONG BIKE?!',   hi: 'TATLONG' },
    { start: 96.6, end: 103.0, text: 'DINALA SA KALARO AT PINSAN', hi: 'KALARO' },
    { start: 103.2, end: 106.0, text: 'AKALA NAMIN IPAMIMIGAY...', hi: 'IPAMIMIGAY...' },
    { start: 106.4, end: 110.2, text: 'MAY HAWAK NA BARYA?!',     hi: 'BARYA?!' },
    { start: 110.4, end: 114.9, text: 'PISO ISANG IKOT, BAWAL UTANG!', hi: 'PISO' }
  ];

  function drawHUD(t, showText) {
    const cx = hudCtx;
    cx.clearRect(0, 0, w, h);
    const sc = w / 1080;

    const vig = cx.createRadialGradient(w * 0.5, h * 0.48, w * 0.30, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.74, 'rgba(8,10,24,0.14)');
    vig.addColorStop(1, 'rgba(6,8,18,0.48)');
    cx.fillStyle = vig; cx.fillRect(0, 0, w, h);

    // 0.68s Comic Starbursts
    for (const [impT, ix, iy, word, col] of [
      [1.0,  0.50, 0.44, 'PAK!',   '#ffe14d'],
      [54.4, 0.48, 0.48, 'BOGSH!', '#ff595e'],
      [64.4, 0.52, 0.46, 'PAK!',   '#ffe14d']
    ]) {
      const dt = t - impT;
      if (dt >= 0 && dt < 0.68) {
        const u = backOut(clamp(dt / 0.14));
        const alpha = 1 - smootherstep((dt - 0.44) / 0.24);
        cx.save(); cx.globalAlpha = alpha;
        cx.translate(w * ix, h * iy); cx.scale(u * sc, u * sc);
        cx.beginPath();
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const r = i % 2 === 0 ? 130 : 60;
          i ? cx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : cx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        cx.closePath(); cx.fillStyle = col; cx.fill();
        cx.lineWidth = 9; cx.strokeStyle = INK; cx.stroke();
        cx.font = '900 48px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillStyle = INK; cx.fillText(word, 0, 2);
        cx.restore();
      }
    }

    if (showText) {
      const cap = CAPTIONS.find(c => t >= c.start && t <= c.end);
      if (cap) {
        const dt = t - cap.start;
        const pop = dt < 0.12 ? 0.86 + 0.20 * backOut(dt / 0.12) : 1.0;
        const fontSize = Math.round(74 * sc);
        const capY = (t >= 106.0) ? h * 0.82 : h * 0.74;
        cx.save(); cx.translate(w * 0.5, capY); cx.scale(pop, pop);
        cx.font = `900 ${fontSize}px "DejaVu Sans", Arial, sans-serif`;
        cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
        const words = cap.text.split(' ');
        const totalW = cx.measureText(cap.text).width;
        const maxW = w * 0.86;
        if (totalW > maxW) cx.scale(maxW / totalW, maxW / totalW);
        let cursorX = -totalW / 2;
        for (const word of words) {
          const ww = cx.measureText(word + ' ').width;
          const centerW = cursorX + cx.measureText(word).width / 2;
          cx.shadowColor = 'rgba(0,0,0,0.68)'; cx.shadowBlur = 14 * sc; cx.shadowOffsetY = 6 * sc;
          cx.lineWidth = 14 * sc; cx.strokeStyle = INK; cx.strokeText(word, centerW, 0);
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

  // ── 10. DETERMINISTIC FRAME LOOP (0.0s – 115.0s) ──
  const isBlink = (t, ph) => ((t + ph) % 3.5) > 3.34;
  const mimiTalk = [{ start: 24.4, end: 31.8 }, { start: 86.2, end: 92.0 }, { start: 109.0, end: 114.9 }];
  const titoTalk = [{ start: 50.8, end: 52.6 }, { start: 111.0, end: 112.2 }];
  const junTalk  = [{ start: 56.6, end: 59.4 }];
  const nanayTalk = [{ start: 93.2, end: 96.0 }];

  function drawAt(t, showText = true) {
    t = clamp(t, 0, DURATION);

    const c = sampleCam(t);
    camera.position.set(...c.pos);
    camera.lookAt(...c.look);
    camera.fov = c.fov;
    camera.updateProjectionMatrix();

    // Living BG sway
    for (const tr of swayTrees) tr.cr.rotation.z = Math.sin(t * 1.4 + tr.ph) * 0.045;
    extParol.rotation.z = Math.sin(t * 1.8) * 0.06;

    // House lights snap ON at t >= 81.2s!
    const houseLit = t >= 81.2;
    winBackMat.color.setHex(houseLit ? 0xffe09e : 0x262942);
    winLight.intensity = houseLit ? 4.8 : 1.1;

    // Zone visibility & prop state
    const inSala = t >= 6.2 && t < 45.0;
    stuckButtGrp.visible = (t >= 45.0 && t < 52.8);
    if (stuckButtGrp.visible) {
      stuckButtGrp.rotation.z = Math.sin(t * 14) * 0.08;
    }

    // Bikes positioning
    salaBike.visible = (t >= 18.0 && t < 45.0);
    bike1.visible = !inSala;
    bike2.visible = !inSala && (t < 6.2 || t >= 59.0);
    bike3.visible = !inSala && (t < 6.2 || t >= 72.5);
    if (t >= 96.5 && t < 106.0) {
      const u = smootherstep((t - 96.5) / 8.5);
      bike1.position.set(mix(-2.3, -4.4, u), 0, mix(-2.0, 0.5, u));
      bike3.position.set(mix(2.3, 4.2, u), 0, mix(-2.0, 0.4, u));
    } else {
      bike1.position.set(-2.3, 0, -2.0);
      bike3.position.set(2.3, 0, -2.0);
    }

    // Finale PISO ISANG IKOT sign pop-in at 111.5s
    pisoSign.visible = t >= 111.5;
    if (pisoSign.visible) {
      const su = backOut(clamp((t - 111.5) / 0.25));
      pisoSign.scale.setScalar(su);
    }

    // ── ACTING BLOCKING PER BEAT ──
    if (t < 6.2) {
      // HOOK: 3 Santas brawling outside window!
      const sw = Math.sin(t * 14);
      tito.pose({ at: [-0.95, 0, -2.8], santa: true, expr: 'angry', lean: 0.14 * sw, handR: [0.46, 0.58 + sw * 0.15], handL: [-0.36, 0.45], blink: isBlink(t, 0.2) });
      bong.pose({ at: [0.05, 0, -3.2], santa: true, droopyBeard: true, expr: 'surprised', lean: -0.14 * sw, handL: [-0.45, 0.62], handR: [0.42, 0.52], blink: isBlink(t, 1.1) });
      junjun.pose({ at: [1.05, 0, -2.8], santa: true, expr: 'angry', lean: -0.15 * sw, handL: [-0.46, 0.60 - sw * 0.14], handR: [0.36, 0.40], blink: isBlink(t, 2.0) });
      mimi.pose({ visible: false }); kiko.pose({ visible: false }); nanay.pose({ visible: false }); kid1.pose({ visible: false }); kid2.pose({ visible: false });
    } else if (t < 32.0) {
      // FLASHBACK SALA: Mimi + Tito (letter + pink bike + secret whisper)
      const isWhisper = t >= 23.0;
      tito.pose({ at: [26 - 0.85, 0, -2.5], santa: false, expr: isWhisper ? 'happy' : (t < 15.0 ? 'sad' : 'happy'), holdLetter: t >= 15.5, gaze: 0.6, blink: isBlink(t, 0.3), hipY: 0.64 + Math.sin(t * 2.4) * 0.012 });
      mimi.pose({ at: [26 + 0.65, 0, -2.35], expr: t < 15.0 ? 'sad' : (isWhisper ? 'sly' : 'happy'), gaze: -0.6, talk: lipSync(t, mimiTalk), holdLetter: t >= 14.5 && t < 16.0, blink: isBlink(t, 1.4), hipY: 0.54 + Math.sin(t * 3.1) * 0.012 });
      kiko.pose({ visible: false }); bong.pose({ visible: false }); junjun.pose({ visible: false }); nanay.pose({ visible: false }); kid1.pose({ visible: false }); kid2.pose({ visible: false });
    } else if (t < 45.0) {
      // THE PLAN: Tito puts on Santa suit + Kiko jingles keys
      const hasCostume = t >= 35.0;
      tito.pose({ at: [26 - 0.8, 0, -2.4], santa: hasCostume, expr: 'wakeSmirk', gaze: 0.4, blink: isBlink(t, 0.5), hipY: 0.64 + Math.sin(t * 2.8) * 0.014 });
      kiko.pose({ at: [26 + 0.9, 0, -2.4], expr: 'happy', holdKeys: t >= 40.5, t: t * 18, gaze: -0.5, blink: isBlink(t, 1.7), handR: [0.36, 0.62] });
      mimi.pose({ visible: false }); bong.pose({ visible: false }); junjun.pose({ visible: false }); nanay.pose({ visible: false }); kid1.pose({ visible: false }); kid2.pose({ visible: false });
    } else if (t < 52.8) {
      // 11:00 PM: Tito spots red butt stuck in window & yanks!
      const walkU = smootherstep((t - 45.0) / 3.2);
      const pulling = t >= 49.5;
      tito.pose({
        at: [mix(-2.4, -0.75, walkU), 0, mix(-1.8, -3.0, walkU)], santa: true,
        stride: walkU < 0.98 ? Math.sin(t * 10) * 0.16 : 0,
        expr: pulling ? 'angry' : 'surprised', lean: pulling ? -0.14 : 0.05,
        talk: lipSync(t, titoTalk), handR: pulling ? [0.46, 0.56] : [0.34, 0.30], blink: isBlink(t, 0.2)
      });
      kiko.pose({ visible: false }); bong.pose({ visible: false }); junjun.pose({ visible: false }); mimi.pose({ visible: false }); nanay.pose({ visible: false }); kid1.pose({ visible: false }); kid2.pose({ visible: false });
    } else if (t < 81.2) {
      // PUNCH + BONG & JUNJUN REVEAL + 3 LETTERS & 3 PINK BIKES!
      const showLetters = t >= 72.5;
      const punched = t >= 54.4 && t < 58.0;
      const retaliate = t >= 64.0 && t < 66.5;
      tito.pose({
        at: [-1.1, 0, -2.7], santa: true,
        expr: punched ? 'surprised' : (showLetters ? 'deadpan' : 'angry'),
        lean: punched ? -0.18 : (retaliate ? 0.18 : 0),
        holdLetter: showLetters, sweat: showLetters,
        handR: retaliate ? [0.52, 0.62] : [0.34, 0.34], blink: isBlink(t, 0.4)
      });
      bong.pose({
        at: [0.05, 0, -3.15], santa: true, droopyBeard: t >= 64.4,
        expr: t >= 64.4 && t < 72.5 ? 'surprised' : (showLetters ? 'deadpan' : 'oneEye'),
        holdLetter: showLetters, sweat: showLetters, blink: isBlink(t, 1.5)
      });
      junjun.pose({
        at: [1.15, 0, -2.7], santa: true, droopyBeard: t >= 69.0,
        expr: t < 63.0 ? 'angry' : (showLetters ? 'deadpan' : 'surprised'),
        talk: lipSync(t, junTalk), holdLetter: showLetters, sweat: showLetters,
        handL: (t >= 54.0 && t < 56.0) ? [-0.52, 0.58] : [-0.34, 0.32], blink: isBlink(t, 2.2)
      });
      mimi.pose({ visible: false }); kiko.pose({ visible: false }); nanay.pose({ visible: false }); kid1.pose({ visible: false }); kid2.pose({ visible: false });
    } else if (t < 92.2) {
      // HOUSE LIGHTS ON: Mimi peeks cleanly behind window sill!
      tito.pose({ at: [-1.4, 0, -2.4], santa: true, expr: 'surprised', sweat: true, gaze: 0.5, blink: isBlink(t, 0.1) });
      bong.pose({ at: [-0.2, 0, -2.6], santa: true, droopyBeard: true, expr: 'deadpan', sweat: true, blink: isBlink(t, 1.2) });
      junjun.pose({ at: [1.2, 0, -2.4], santa: true, droopyBeard: true, expr: 'surprised', sweat: true, gaze: -0.4, blink: isBlink(t, 2.3) });
      // Mimi cleanly occluded behind winCover/winSill (y = 1.05 so head & shoulders are 100% visible!)
      mimi.pose({ at: [0.0, 1.05, -3.98], groundShadow: false, expr: 'oneEye', talk: lipSync(t, mimiTalk), gaze: 0.6, blink: isBlink(t, 0.8) });
      nanay.pose({ visible: false }); kiko.pose({ visible: false }); kid1.pose({ visible: false }); kid2.pose({ visible: false });
    } else if (t < 106.0) {
      // NANAY ASKS + MIMI PUSHES BIKES TO PLAYMATE & COUSIN!
      const pushU = smootherstep((t - 96.2) / 6.0);
      nanay.pose({ at: [3.6, 0, -3.3], expr: 'surprised', talk: lipSync(t, nanayTalk), gaze: -0.6, blink: isBlink(t, 0.6) });
      mimi.pose({
        at: [mix(0.4, -3.2, pushU), 0, mix(-2.2, 0.2, pushU)],
        stride: (t >= 96.2 && t < 102.5) ? Math.sin(t * 11) * 0.15 : 0,
        expr: 'happy', gaze: -0.4, blink: isBlink(t, 1.6)
      });
      tito.pose({ at: [-1.2, 0, -2.6], santa: true, expr: t >= 103.0 ? 'happy' : 'oneEye', blink: isBlink(t, 0.3) });
      bong.pose({ at: [0.1, 0, -2.8], santa: true, droopyBeard: true, expr: t >= 103.0 ? 'happy' : 'oneEye', blink: isBlink(t, 1.1) });
      junjun.pose({ at: [1.3, 0, -2.6], santa: true, droopyBeard: true, expr: t >= 103.0 ? 'happy' : 'oneEye', blink: isBlink(t, 2.1) });
      kid1.pose({ at: [-4.9, 0, 0.8], expr: 'happy', gaze: 0.6, blink: isBlink(t, 0.9) });
      kid2.pose({ at: [4.8, 0, 0.7], expr: 'happy', gaze: -0.6, blink: isBlink(t, 1.8) });
      kiko.pose({ visible: false });
    } else {
      // TELEPHOTO DEADPAN FINALE: Mimi with shiny 1-peso coins + "PISO ISANG IKOT, BAWAL UTANG!"
      mimi.pose({
        at: [0.0, 0, -1.65], expr: 'wakeSmirk', holdCoins: true,
        talk: lipSync(t, mimiTalk), handR: [0.34, 0.56], blink: isBlink(t, 0.7),
        hipY: 0.54 + Math.sin(t * 2.8) * 0.012
      });
      tito.pose({ at: [-1.45, 0, -2.5], santa: true, expr: 'deadpan', sweat: true, talk: lipSync(t, titoTalk), gaze: 0.6, blink: isBlink(t, 0.2) });
      bong.pose({ at: [1.45, 0, -2.5], santa: true, droopyBeard: true, expr: 'deadpan', sweat: true, gaze: -0.6, blink: isBlink(t, 1.4) });
      junjun.pose({ visible: false }); nanay.pose({ visible: false }); kiko.pose({ visible: false }); kid1.pose({ visible: false }); kid2.pose({ visible: false });
    }

    drawHUD(t, showText);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  return {
    duration: DURATION,
    title: 'Tatlong Santa sa Bintana (115s — Full Voiceover Showcase)',
    renderer,
    ready: Promise.resolve(),
    drawAt
  };
}
