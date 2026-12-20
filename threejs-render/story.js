// Ang Parol ni Mang Tonyo (30s) — Full 7-Skill Upgraded Showcase
// Features: 2D Auto Pillow Normal Maps (buildCardNormalMap), Organic Hand-Drawn Wobble,
// Lip-Sync Chatter, Inverted-Hull 3D Ink Outlines, Ground Scuff Overlays, Fresnel Soft Light Shafts,
// Procedural PBR Bump/Roughness Maps, 3-Layer Set Dressing + City Skyline,
// 813-Framing Move->Land->Hold & Out-and-Back Reveal (C1+C2 smootherstep), Soft Sprite Smoke,
// 0.68s Comic Starbursts, and 1-3 Word Bold Tagalog Captions.
// 100% deterministic by frame time t (15-chunk GitHub Actions cloud render safe).

function createStory(T, canvas, w, h) {
  const DURATION = 30.0;
  const INK = '#1b1622'; // Dark plum hand-drawn ink

  // ── 1. DETERMINISTIC MATH & EASING (C1+C2 Smootherstep) ──
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const smootherstep = (t) => { const x = clamp(t); return x * x * x * (x * (6 * x - 15) + 10); };
  const backOut = (t) => { const x = clamp(t) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };

  function lipSyncEnvelope(t, cues) {
    for (const c of cues) {
      if (t >= c.start && t <= c.end) {
        const fade = Math.min(1, (t - c.start) / 0.07, (c.end - t) / 0.07);
        const ch = 0.5 + 0.5 * Math.sin((t - c.start) * (c.rate ?? 26)) * Math.cos((t - c.start) * 11.7);
        return clamp(ch * (c.amp ?? 0.92) * fade);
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
  renderer.toneMappingExposure = 1.06;
  renderer.autoClear = false;

  const scene = new T.Scene();
  const nightSkyCol = new T.Color(0x0b1022);
  scene.background = nightSkyCol.clone();
  scene.fog = new T.FogExp2(0x0b1022, 0.022);

  const camera = new T.PerspectiveCamera(44, w / h, 0.15, 160);

  // Low Hemisphere + Cool Moon Directional + Localized Warm Practicals
  const hemi = new T.HemisphereLight(0x6b84c8, 0x161224, 0.32);
  scene.add(hemi);

  const moonLight = new T.DirectionalLight(0x9ab6ff, 0.72);
  moonLight.position.set(-10, 18, -12);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(1024, 1024);
  moonLight.shadow.camera.near = 2; moonLight.shadow.camera.far = 48;
  moonLight.shadow.camera.left = -16; moonLight.shadow.camera.right = 16;
  moonLight.shadow.camera.top = 16; moonLight.shadow.camera.bottom = -16;
  moonLight.shadow.bias = -0.0012;
  scene.add(moonLight);

  // ── 3. PROCEDURAL PBR TEXTURES (MAP + BUMP + ROUGHNESS) & HELPERS ──
  function pbrBrickTex(base = '#5a2b25', mortar = '#21181c', seed = 101) {
    const rnd = hashRnd(seed);
    const cM = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cM.width = cM.height = cB.width = cB.height = cR.width = cR.height = 512;
    const xM = cM.getContext('2d'), xB = cB.getContext('2d'), xR = cR.getContext('2d');
    xM.fillStyle = mortar; xM.fillRect(0, 0, 512, 512);
    xB.fillStyle = '#202020'; xB.fillRect(0, 0, 512, 512);
    xR.fillStyle = '#e5e5e5'; xR.fillRect(0, 0, 512, 512);
    const rows = 12, cols = 6, rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 3, by = r * rh + 3, bw = cw - 6, bh = rh - 6;
        const v = (rnd() - 0.5) * 26;
        xM.fillStyle = base; xM.fillRect(bx, by, bw, bh);
        xM.fillStyle = v > 0 ? `rgba(255,220,180,${(v / 260).toFixed(3)})` : `rgba(12,8,18,${(-v / 210).toFixed(3)})`;
        xM.fillRect(bx, by, bw, bh);
        const bv = Math.round(165 + rnd() * 65);
        xB.fillStyle = `rgb(${bv},${bv},${bv})`; xB.fillRect(bx, by, bw, bh);
        const rv = Math.round(170 + rnd() * 55);
        xR.fillStyle = `rgb(${rv},${rv},${rv})`; xR.fillRect(bx, by, bw, bh);
      }
    }
    const mk = (cv, srgb) => {
      const t = new T.CanvasTexture(cv);
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    };
    return { map: mk(cM, true), bumpMap: mk(cB, false), roughnessMap: mk(cR, false) };
  }

  function pbrWoodTex(base = '#593622', grain = '#361d11', seed = 202) {
    const rnd = hashRnd(seed);
    const cM = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cM.width = cM.height = cB.width = cB.height = cR.width = cR.height = 512;
    const xM = cM.getContext('2d'), xB = cB.getContext('2d'), xR = cR.getContext('2d');
    xM.fillStyle = base; xM.fillRect(0, 0, 512, 512);
    xB.fillStyle = '#888'; xB.fillRect(0, 0, 512, 512);
    xR.fillStyle = '#b8b8b8'; xR.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6; i++) {
      const y = i * (512 / 6);
      xM.fillStyle = '#1b110d'; xM.fillRect(0, y, 512, 4);
      xB.fillStyle = '#1a1a1a'; xB.fillRect(0, y, 512, 4);
      for (let g = 0; g < 18; g++) {
        const gy = y + 6 + rnd() * (512 / 6 - 10);
        xM.fillStyle = grain; xM.globalAlpha = 0.28 + rnd() * 0.25;
        xM.fillRect(0, gy, 512, 1.5 + rnd() * 2.5);
        xB.fillStyle = '#b4b4b4'; xB.fillRect(0, gy, 512, 2);
      }
      xM.globalAlpha = 1;
    }
    const mk = (cv, srgb) => {
      const t = new T.CanvasTexture(cv);
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    };
    return { map: mk(cM, true), bumpMap: mk(cB, false), roughnessMap: mk(cR, false) };
  }

  function pbrCobbleTex(seed = 303) {
    const rnd = hashRnd(seed);
    const cM = document.createElement('canvas'), cB = document.createElement('canvas'), cR = document.createElement('canvas');
    cM.width = cM.height = cB.width = cB.height = cR.width = cR.height = 512;
    const xM = cM.getContext('2d'), xB = cB.getContext('2d'), xR = cR.getContext('2d');
    xM.fillStyle = '#161926'; xM.fillRect(0, 0, 512, 512);
    xB.fillStyle = '#1e1e1e'; xB.fillRect(0, 0, 512, 512);
    xR.fillStyle = '#505050'; xR.fillRect(0, 0, 512, 512);
    const rows = 10, cols = 8, rh = 512 / rows, cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 4, by = r * rh + 4, bw = cw - 8, bh = rh - 8;
        const tone = Math.round(36 + rnd() * 26);
        xM.fillStyle = `rgb(${tone},${tone + 4},${tone + 14})`; xM.fillRect(bx, by, bw, bh);
        const bv = Math.round(150 + rnd() * 70);
        xB.fillStyle = `rgb(${bv},${bv},${bv})`; xB.fillRect(bx, by, bw, bh);
        // Wet specular patches mixed with rougher dry stone
        const rv = rnd() < 0.35 ? Math.round(45 + rnd() * 40) : Math.round(145 + rnd() * 65);
        xR.fillStyle = `rgb(${rv},${rv},${rv})`; xR.fillRect(bx, by, bw, bh);
      }
    }
    const mk = (cv, srgb) => {
      const t = new T.CanvasTexture(cv);
      if (srgb) t.colorSpace = T.SRGBColorSpace;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    };
    return { map: mk(cM, true), bumpMap: mk(cB, false), roughnessMap: mk(cR, false) };
  }

  // Inverted-hull cartoon ink outline (ported from Cartoon Shorts Kit world.md Sec 3)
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
    const edges = new T.EdgesGeometry(mesh.geometry, thresh);
    const line = new T.LineSegments(edges, new T.LineBasicMaterial({ color: 0x1b1622 }));
    mesh.add(line);
    return mesh;
  }

  // Procedural ground scuff / grime overlay (ported from make_ground_scuff.py)
  function makeScuffOverlay(sw, sd, opts = {}) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const cx = cv.getContext('2d');
    const rnd = hashRnd(opts.seed ?? 919);
    for (let i = 0; i < (opts.count ?? 65); i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 16 + rnd() * 56;
      const g = cx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.05 + rnd() * 0.14;
      g.addColorStop(0, `rgba(14,10,18,${a.toFixed(3)})`);
      g.addColorStop(1, 'rgba(14,10,18,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill();
    }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(
      new T.PlaneGeometry(sw, sd),
      new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.96, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(opts.x ?? 0, (opts.y ?? 0) + 0.015, opts.z ?? 0);
    m.receiveShadow = true;
    return m;
  }

  // Fresnel Soft-Edge Volumetric Light Shaft (zero sharp geometric cone edges)
  function makeLightShaft(parent, topPos, botPos, opts = {}) {
    const vTop = new T.Vector3(...topPos), vBot = new T.Vector3(...botPos);
    const dir = vBot.clone().sub(vTop);
    const len = dir.length();
    const geo = new T.CylinderGeometry(opts.topRadius ?? 0.25, opts.bottomRadius ?? 2.2, len, 28, 1, true);
    const mat = new T.ShaderMaterial({
      uniforms: {
        uColor: { value: new T.Color(opts.color ?? 0xffcf7a) },
        uOpacity: { value: opts.opacity ?? 0.24 },
        uSoftness: { value: opts.softness ?? 2.2 }
      },
      vertexShader: `
        varying vec2 vUv; varying vec3 vNormalView; varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uColor; uniform float uOpacity; uniform float uSoftness;
        varying vec2 vUv; varying vec3 vNormalView; varying vec3 vViewDir;
        void main() {
          float fresnel = pow(abs(dot(vNormalView, vViewDir)), uSoftness);
          float vFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.08, 1.0 - vUv.y);
          float alpha = fresnel * vFade * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }`,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
    });
    const m = new T.Mesh(geo, mat);
    m.position.copy(vTop).add(vBot).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir.normalize());
    parent.add(m);
    return m;
  }

  // Soft Painterly Sprite Smoke (no blocky low-poly spheres)
  const smokeTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const cx = cv.getContext('2d');
    const g = cx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(235,238,248,0.62)');
    g.addColorStop(0.5, 'rgba(180,188,210,0.28)');
    g.addColorStop(1, 'rgba(120,130,155,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    return tex;
  })();

  function createSoftSmoke(parent, origin, opts = {}) {
    const count = opts.count ?? 12;
    const sprites = [];
    for (let i = 0; i < count; i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({
        map: smokeTex, color: opts.color ?? 0xdde3f2, transparent: true, opacity: 0, depthWrite: false
      }));
      parent.add(sp);
      sprites.push({ sp, phase: i / count });
    }
    return {
      update(t, intensity = 1) {
        for (const it of sprites) {
          const u = ((t * (opts.speed ?? 0.55) + it.phase) % 1 + 1) % 1;
          const sc = mix(opts.minScale ?? 0.3, opts.maxScale ?? 1.4, u);
          it.sp.position.set(
            origin[0] + Math.sin(u * 5 + it.phase * 12) * 0.25 + u * (opts.driftX ?? 0.35),
            origin[1] + u * (opts.rise ?? 2.4),
            origin[2] + Math.cos(u * 4 + it.phase * 9) * 0.2
          );
          it.sp.scale.set(sc, sc, 1);
          it.sp.material.opacity = Math.sin(u * Math.PI) * (opts.opacity ?? 0.52) * intensity;
        }
      }
    };
  }

  function makeSignTex(title, sub = '', bg = '#1b1428', fg = '#ffe66d', border = '#ff595e') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 176;
    const cx = cv.getContext('2d');
    cx.fillStyle = bg; cx.fillRect(0, 0, 512, 176);
    cx.strokeStyle = border; cx.lineWidth = 12; cx.strokeRect(10, 10, 492, 156);
    cx.fillStyle = fg; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '900 44px sans-serif';
    cx.fillText(title, 256, sub ? 66 : 88);
    if (sub) {
      cx.font = 'bold 28px sans-serif'; cx.fillStyle = '#fff3d1';
      cx.fillText(sub, 256, 124);
    }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // ── 4. AUTO PILLOW NORMAL-MAPPED 2D CHARACTER RIG (UPGRADE FROM KIT) ──
  function buildCardNormalMap(srcCanvas, blurPx = 8, depth = 1.4, size = 160) {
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
      tctx.putImageData(out, 0, 0);
      ntex.needsUpdate = true;
    }
    return { tex: ntex, update };
  }

  const EXPR = {
    proud:     { eL: 'open',    eR: 'open',    bL: [0.116, -0.014], bR: [0.116, -0.014], m: 'smile' },
    wakeSmirk: { eL: 'halflid', eR: 'closed',  bL: [0.118, -0.018], bR: [0.095,  0.024], m: 'smirk' },
    oneEye:    { eL: 'halflid', eR: 'open',    bL: [0.102,  0.022], bR: [0.128, -0.018], m: 'line'  },
    squint:    { eL: 'flat',    eR: 'flat',    bL: [0.092,  0.026], bR: [0.092,  0.026], m: 'flat'  },
    surprised: { eL: 'shock',   eR: 'shock',   bL: [0.148,  0.000], bR: [0.148,  0.000], m: 'open'  },
    deadpan:   { eL: 'halflid', eR: 'halflid', bL: [0.104,  0.000], bR: [0.104,  0.000], m: 'flat'  },
    tired:     { eL: 'drowsy',  eR: 'drowsy',  bL: [0.092, -0.020], bR: [0.092, -0.020], m: 'frown' },
    happy:     { eL: 'open',    eR: 'open',    bL: [0.122, -0.016], bR: [0.122, -0.016], m: 'smile' },
  };

  function createActor(opts) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 640;
    const ctx = cv.getContext('2d');
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = T.LinearFilter;
    const nMap = buildCardNormalMap(cv, 8, 1.45, 160);

    const mat = new T.MeshStandardMaterial({
      map, normalMap: nMap.tex, normalScale: new T.Vector2(0.85, 0.85),
      alphaTest: 0.42, side: T.DoubleSide, depthWrite: true, roughness: 0.86, metalness: 0.0,
      emissiveMap: map, emissive: 0xffffff, emissiveIntensity: opts.emissiveFloor ?? 0.25
    });
    const mesh = new T.Mesh(new T.PlaneGeometry(2.56, 2.56).translate(0, 1.12, 0), mat);
    mesh.scale.setScalar(opts.scale ?? 1.0);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking, map, alphaTest: 0.42, side: T.DoubleSide
    });
    scene.add(mesh);

    const shadow = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({
      color: 0x161224, transparent: true, opacity: 0.26, depthWrite: false
    }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(0.36 * (opts.scale ?? 1), 0.12 * (opts.scale ?? 1), 1);
    scene.add(shadow);

    function drawWobbleHead(cx, cy, rx, ry) {
      ctx.beginPath();
      const N = 48;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        // Organic harmonic wobble (ported from characters.md HEAD_WOB)
        const wob = 1 + 0.026 * Math.cos(4 * a + Math.PI) + 0.018 * Math.cos(3 * a + Math.PI / 2);
        const px = cx + Math.cos(a) * rx * wob;
        const py = cy + Math.sin(a) * ry * wob;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath();
    }

    function pose(p) {
      const at = p.at ?? [0, 0, 0];
      mesh.position.set(at[0], at[1], at[2]);
      shadow.position.set(at[0], at[1] + 0.014, at[2]);
      shadow.visible = p.groundShadow !== false;
      mesh.visible = p.visible !== false;
      if (!mesh.visible) return;

      // Billboard toward camera on Y
      mesh.rotation.y = Math.atan2(camera.position.x - at[0], camera.position.z - at[2]);

      const S = 640 / 2.56;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, 640, 640);
      ctx.setTransform(S, 0, 0, -S, 320, 640 - 0.16 * S);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';

      const hipY = p.hipY ?? 0.66;
      const lean = p.lean ?? 0;
      const bodyTop = hipY + 0.64;

      // Ultra-thin stick legs
      const stride = p.stride ?? 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 0.024;
      for (const s of [-1, 1]) {
        const fx = s * 0.15 + s * stride;
        const fy = p.footLift && s === 1 ? p.footLift : 0;
        ctx.beginPath();
        ctx.moveTo(s * 0.09, hipY);
        ctx.quadraticCurveTo(s * 0.14 + s * stride * 0.4, hipY * 0.5, fx, fy);
        ctx.stroke();
      }

      // Flared trapezoidal tunic/coat with off-center dark back-shadow (characters.md)
      ctx.save();
      ctx.translate(0, hipY);
      ctx.rotate(lean);
      // Off-center thick black back-shape
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-0.26, -0.02); ctx.lineTo(0.24, -0.02);
      ctx.lineTo(0.18, 0.66); ctx.lineTo(-0.22, 0.66); ctx.closePath(); ctx.fill();

      // Main outfit silhouette
      ctx.beginPath();
      ctx.moveTo(-0.23, 0); ctx.quadraticCurveTo(0, -0.03, 0.23, 0);
      ctx.lineTo(0.18, 0.64); ctx.quadraticCurveTo(0, 0.67, -0.18, 0.64); ctx.closePath();
      ctx.fillStyle = opts.shirt; ctx.fill();
      // Right-side 2-tone cel shade
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(18,12,32,0.22)';
      ctx.fillRect(0.05, -0.05, 0.3, 0.8);
      // Collar/vest accent
      ctx.fillStyle = opts.accent;
      ctx.beginPath(); ctx.moveTo(-0.08, 0.65); ctx.lineTo(0, 0.48); ctx.lineTo(0.08, 0.65); ctx.closePath(); ctx.fill();
      if (opts.belt) {
        ctx.fillStyle = '#241a28'; ctx.fillRect(-0.24, 0.18, 0.48, 0.07);
        ctx.fillStyle = '#f2c14e'; ctx.fillRect(-0.04, 0.175, 0.08, 0.08);
      }
      ctx.restore();
      ctx.lineWidth = 0.042; ctx.strokeStyle = INK; ctx.stroke();

      // Arms (ultra-thin stick limbs)
      const hL = p.handL ?? [-0.34, 0.22];
      const hR = p.handR ?? [0.34, 0.22];
      ctx.strokeStyle = INK; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.moveTo(-0.17, 0.56); ctx.quadraticCurveTo((hL[0] - 0.17) * 0.5, 0.34, hL[0], hL[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0.17, 0.56); ctx.quadraticCurveTo((hR[0] + 0.17) * 0.5, 0.34, hR[0], hR[1]); ctx.stroke();

      // Optional held prop (clipboard or flashlight)
      if (opts.clipboard) {
        ctx.save(); ctx.translate(hR[0], hR[1]); ctx.rotate(-0.18);
        ctx.fillStyle = '#a87643'; ctx.strokeStyle = INK; ctx.lineWidth = 0.025;
        ctx.fillRect(-0.11, -0.14, 0.22, 0.28); ctx.strokeRect(-0.11, -0.14, 0.22, 0.28);
        ctx.fillStyle = '#f5efe1'; ctx.fillRect(-0.08, -0.10, 0.16, 0.20);
        ctx.restore();
      }
      if (p.flashlight) {
        ctx.save(); ctx.translate(hL[0], hL[1]); ctx.rotate(0.45);
        ctx.fillStyle = '#3c4558'; ctx.strokeStyle = INK; ctx.lineWidth = 0.024;
        ctx.fillRect(-0.03, -0.10, 0.06, 0.20); ctx.strokeRect(-0.03, -0.10, 0.06, 0.20);
        ctx.fillStyle = '#fff0a6'; ctx.beginPath(); ctx.arc(0, 0.11, 0.045, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Head (organic wobble + soft crescent shade + directional ink)
      ctx.save();
      ctx.translate(0, 0.88 + (p.headBob ?? 0));
      ctx.rotate(p.headTilt ?? 0);
      drawWobbleHead(0, 0, 0.28, 0.255);
      const faceGrad = ctx.createRadialGradient(-0.07, 0.08, 0.04, 0, 0, 0.34);
      faceGrad.addColorStop(0, '#fdf7f1');
      faceGrad.addColorStop(1, '#ece0d6');
      ctx.fillStyle = faceGrad; ctx.fill();
      ctx.save(); ctx.clip();
      // Soft crescent shade on bottom-right cheek (characters.md)
      ctx.fillStyle = 'rgba(205,182,174,0.45)';
      ctx.beginPath(); ctx.arc(0.14, -0.10, 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      drawWobbleHead(0, 0, 0.28, 0.255);
      ctx.lineWidth = 0.044; ctx.strokeStyle = INK; ctx.stroke();

      // Hat / Hair
      if (opts.hat === 'cap') {
        ctx.fillStyle = '#c43b3b'; ctx.strokeStyle = INK; ctx.lineWidth = 0.038;
        ctx.beginPath(); ctx.arc(0, 0.14, 0.25, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.27, 0.14); ctx.lineTo(0.32, 0.14); ctx.stroke();
      } else if (opts.hat === 'bun') {
        ctx.fillStyle = '#261e2e'; ctx.strokeStyle = INK; ctx.lineWidth = 0.036;
        ctx.beginPath(); ctx.arc(0, 0.28, 0.10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0.15, 0.24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.fill(); ctx.stroke();
      } else if (opts.hat === 'part') {
        ctx.fillStyle = '#252132'; ctx.strokeStyle = INK; ctx.lineWidth = 0.034;
        ctx.beginPath(); ctx.arc(0, 0.15, 0.24, 0.1 * Math.PI, 0.9 * Math.PI); ctx.fill(); ctx.stroke();
      }

      // Face cluster (eyes, brows, spectacles, mustache, lip-sync mouth)
      const ex = EXPR[p.expr ?? 'deadpan'] ?? EXPR.deadpan;
      const blink = p.blink ?? false;
      const gazeX = (p.gaze ?? 0) * 0.025;
      const eyeSt = [blink ? 'closed' : ex.eL, blink ? 'closed' : ex.eR];
      const browSt = [ex.bL, ex.bR];

      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1;
        const exX = s * 0.088 + gazeX, exY = 0.025;
        const st = eyeSt[i];
        ctx.strokeStyle = INK; ctx.fillStyle = INK;
        if (st === 'closed' || st === 'flat') {
          ctx.lineWidth = 0.024;
          ctx.beginPath(); ctx.moveTo(exX - 0.036, exY); ctx.lineTo(exX + 0.036, exY); ctx.stroke();
        } else if (st === 'shock') {
          ctx.fillStyle = '#ffffff'; ctx.lineWidth = 0.022;
          ctx.beginPath(); ctx.arc(exX, exY, 0.048, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(exX, exY, 0.017, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.ellipse(exX, exY, 0.026, st === 'drowsy' ? 0.016 : 0.030, 0, 0, Math.PI * 2); ctx.fill();
          if (st === 'halflid' || st === 'drowsy') {
            ctx.lineWidth = 0.022;
            ctx.beginPath(); ctx.moveTo(exX - 0.042, exY + 0.022); ctx.lineTo(exX + 0.042, exY + 0.022); ctx.stroke();
          }
        }
        // Brow
        const [by, sl] = browSt[i];
        ctx.lineWidth = 0.024;
        ctx.beginPath(); ctx.moveTo(exX - s * 0.042, by - sl * 0.5); ctx.lineTo(exX + s * 0.042, by + sl * 0.5); ctx.stroke();
      }

      if (opts.glasses) {
        ctx.strokeStyle = '#d4a843'; ctx.lineWidth = 0.016;
        ctx.strokeRect(-0.145, -0.022, 0.11, 0.09);
        ctx.strokeRect(0.035, -0.022, 0.11, 0.09);
        ctx.beginPath(); ctx.moveTo(-0.035, 0.025); ctx.lineTo(0.035, 0.025); ctx.stroke();
      }
      if (opts.mustache) {
        ctx.strokeStyle = INK; ctx.lineWidth = 0.028;
        ctx.beginPath();
        ctx.moveTo(-0.12, -0.045); ctx.quadraticCurveTo(-0.05, -0.015, 0, -0.04);
        ctx.quadraticCurveTo(0.05, -0.015, 0.12, -0.045); ctx.stroke();
      }

      // Mouth with lip-sync chatter override
      const talk = p.talk ?? 0;
      ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 0.022;
      if (talk > 0.15 || ex.m === 'open') {
        const openAmt = ex.m === 'open' ? 0.95 : talk;
        ctx.fillStyle = '#381523';
        ctx.beginPath(); ctx.ellipse(0, -0.095, 0.045, 0.018 + 0.042 * openAmt, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (ex.m === 'smile') {
        ctx.beginPath(); ctx.arc(0, -0.068, 0.055, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      } else if (ex.m === 'smirk') {
        ctx.beginPath(); ctx.moveTo(-0.035, -0.092); ctx.quadraticCurveTo(0.01, -0.095, 0.045, -0.072); ctx.stroke();
      } else if (ex.m === 'frown') {
        ctx.beginPath(); ctx.arc(0, -0.125, 0.048, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(-0.036, -0.090); ctx.lineTo(0.036, -0.090); ctx.stroke();
      }

      // Comic sweat drop
      if (p.sweat) {
        ctx.fillStyle = '#6ec6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 0.016;
        ctx.beginPath(); ctx.moveTo(0.24, 0.12); ctx.quadraticCurveTo(0.29, 0.03, 0.24, 0.0);
        ctx.quadraticCurveTo(0.19, 0.03, 0.24, 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
      }

      ctx.restore();
      ctx.restore();

      map.needsUpdate = true;
      nMap.update();
    }

    return { mesh, shadow, mat, pose };
  }

  // ── 5. BUILD 3-LAYER CONNECTED 3D BARANGAY WORLD ──
  const cobblePBR = pbrCobbleTex(303);
  cobblePBR.map.repeat.set(9, 9); cobblePBR.bumpMap.repeat.set(9, 9); cobblePBR.roughnessMap.repeat.set(9, 9);
  const brickPBR = pbrBrickTex('#68342b', '#22181d', 101);
  brickPBR.map.repeat.set(3, 2); brickPBR.bumpMap.repeat.set(3, 2); brickPBR.roughnessMap.repeat.set(3, 2);
  const woodPBR = pbrWoodTex('#6b4128', '#3c2113', 202);
  woodPBR.map.repeat.set(2, 2); woodPBR.bumpMap.repeat.set(2, 2); woodPBR.roughnessMap.repeat.set(2, 2);

  // Ground street + sidewalk + scuff decals
  const street = new T.Mesh(
    new T.PlaneGeometry(54, 48),
    new T.MeshStandardMaterial({ map: cobblePBR.map, bumpMap: cobblePBR.bumpMap, bumpScale: 0.07, roughnessMap: cobblePBR.roughnessMap, roughness: 0.72, metalness: 0.08 })
  );
  street.rotation.x = -Math.PI / 2; street.receiveShadow = true;
  scene.add(street);
  scene.add(makeScuffOverlay(16, 12, { x: 0, z: 1.5, seed: 808 }));

  // Sidewalk curb
  const curb = new T.Mesh(
    new T.BoxGeometry(24, 0.22, 4.4),
    new T.MeshStandardMaterial({ color: 0x3b3f4f, roughness: 0.88 })
  );
  curb.position.set(0, 0.11, -3.2); curb.receiveShadow = true; curb.castShadow = true;
  inked(curb); scene.add(curb);

  // ZONE 1: Mang Tonyo's House + Sari-Sari Store Facade (3-Layer Set Dressing)
  const houseGrp = new T.Group();
  const mainWall = new T.Mesh(
    new T.BoxGeometry(11.8, 7.4, 3.6),
    new T.MeshStandardMaterial({ map: brickPBR.map, bumpMap: brickPBR.bumpMap, bumpScale: 0.08, roughnessMap: brickPBR.roughnessMap, roughness: 0.86 })
  );
  mainWall.position.set(-0.5, 3.7, -5.8); mainWall.castShadow = true; mainWall.receiveShadow = true;
  inked(mainWall); houseGrp.add(mainWall);

  // Layer 1: Architectural Trim (wainscoting, pilasters, roof awning)
  const wainscot = new T.Mesh(
    new T.BoxGeometry(11.6, 1.35, 0.16),
    new T.MeshStandardMaterial({ map: woodPBR.map, bumpMap: woodPBR.bumpMap, bumpScale: 0.05, roughness: 0.78 })
  );
  wainscot.position.set(-0.5, 0.85, -3.96); wainscot.receiveShadow = true; inked(wainscot); houseGrp.add(wainscot);

  for (const px of [-6.0, -2.0, 2.0, 5.1]) {
    const pil = new T.Mesh(new T.BoxGeometry(0.32, 7.4, 0.26), new T.MeshStandardMaterial({ color: 0x3a241b, roughness: 0.85 }));
    pil.position.set(px, 3.7, -3.95); pil.castShadow = true; inked(pil); houseGrp.add(pil);
  }

  // Corrugated tin awning over sari-sari window
  const awning = new T.Mesh(new T.BoxGeometry(4.6, 0.14, 1.8), new T.MeshStandardMaterial({ color: 0x7c2d2d, roughness: 0.65 }));
  awning.position.set(3.2, 3.15, -3.45); awning.rotation.x = 0.22; awning.castShadow = true;
  addInvertedHullInk(awning, 0.025); houseGrp.add(awning);

  // Sari-Sari Window Frame (true recessed opening so Aling Bebang is cleanly occluded behind sill!)
  const winBack = new T.Mesh(new T.BoxGeometry(2.4, 1.65, 0.2), new T.MeshStandardMaterial({ color: 0x1b1526, roughness: 0.9 }));
  winBack.position.set(3.2, 2.15, -4.45); houseGrp.add(winBack);
  const winGlowMat = new T.MeshBasicMaterial({ color: 0xffd27d });
  const winBulb = new T.Mesh(new T.SphereGeometry(0.14, 12, 12), winBulbMat());
  function winBulbMat() { return winGlowMat; }
  winBulb.position.set(3.2, 2.75, -4.15); houseGrp.add(winBulb);
  const winSill = new T.Mesh(
    new T.BoxGeometry(2.7, 0.22, 0.56),
    new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.72 })
  );
  winSill.position.set(3.2, 1.38, -3.82); inked(winSill); houseGrp.add(winSill);
  // Lower wall front cover under window sill (occludes Aling Bebang's lower body!)
  const winCover = new T.Mesh(
    new T.BoxGeometry(2.6, 1.25, 0.26),
    new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.82 })
  );
  winCover.position.set(3.2, 0.68, -3.86); inked(winCover); houseGrp.add(winCover);

  // Layer 2: Midground Clutter (crates, ceramic mug on sill, contest banner, red fuse box)
  const banner = new T.Mesh(
    new T.BoxGeometry(4.4, 0.95, 0.08),
    new T.MeshBasicMaterial({ map: makeSignTex('BEST PAROL CONTEST!', 'BARANGAY MASAYA', '#1e162e', '#ffe66d', '#38d39f') })
  );
  banner.position.set(-0.4, 6.35, -3.88); inked(banner); houseGrp.add(banner);

  // Wooden crates + inverted hull ink
  for (const [cx, cy, cz, cs] of [[-5.1, 0.65, -2.9, 0.9], [-4.3, 0.52, -2.5, 0.68], [4.9, 0.60, -2.8, 0.82]]) {
    const crate = new T.Mesh(new T.BoxGeometry(cs, cs, cs), new T.MeshStandardMaterial({ map: woodPBR.map, roughness: 0.82 }));
    crate.position.set(cx, cy, cz); crate.castShadow = true; crate.receiveShadow = true;
    addInvertedHullInk(crate, 0.032); houseGrp.add(crate);
  }
  // Coffee mug on sari-sari sill + soft steam
  const mug = new T.Mesh(new T.CylinderGeometry(0.08, 0.07, 0.16, 12), new T.MeshStandardMaterial({ color: 0xf4ece1, roughness: 0.4 }));
  mug.position.set(2.35, 1.56, -3.72); inked(mug); houseGrp.add(mug);
  const mugSteam = createSoftSmoke(houseGrp, [2.35, 1.66, -3.72], { count: 6, minScale: 0.12, maxScale: 0.42, rise: 0.65, speed: 0.6, opacity: 0.35 });

  // HERO PROP 1: Oversized Red Fuse Box ("TURBO PASKO — MAX") on the wall beside Mang Tonyo
  const fuseGrp = new T.Group();
  fuseGrp.position.set(-0.35, 1.65, -3.82);
  const fuseBox = new T.Mesh(new T.BoxGeometry(1.18, 1.35, 0.38), new T.MeshStandardMaterial({ color: 0xb8292f, roughness: 0.48, metalness: 0.25 }));
  fuseBox.castShadow = true; addInvertedHullInk(fuseBox, 0.035); fuseGrp.add(fuseBox);

  const fuseLabel = new T.Mesh(
    new T.BoxGeometry(1.12, 0.44, 0.06),
    new T.MeshBasicMaterial({ map: makeSignTex('TURBO PASKO', 'MAX 100,000W', '#161020', '#ffe659', '#ff595e') })
  );
  fuseLabel.position.set(0, 0.96, 0.05); inked(fuseLabel); fuseGrp.add(fuseLabel);

  // Breaker Lever Pivot
  const leverPivot = new T.Group();
  leverPivot.position.set(0, -0.05, 0.20);
  const leverArm = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.62, 12), new T.MeshStandardMaterial({ color: 0xd6dbe6, metalness: 0.6, roughness: 0.3 }));
  leverArm.position.y = 0.28; inked(leverArm); leverPivot.add(leverArm);
  const leverKnob = new T.Mesh(new T.BoxGeometry(0.38, 0.14, 0.14), new T.MeshStandardMaterial({ color: 0xffe047, roughness: 0.45 }));
  leverKnob.position.y = 0.60; addInvertedHullInk(leverKnob, 0.05); leverPivot.add(leverKnob);
  fuseGrp.add(leverPivot);
  houseGrp.add(fuseGrp);

  const fuseSmoke = createSoftSmoke(scene, [-0.35, 2.20, -3.55], { count: 14, color: 0xc8ccd8, minScale: 0.3, maxScale: 1.5, rise: 2.3, speed: 0.85, opacity: 0.62 });

  // HERO PROP 2: Giant 5-Pointed Filipino Parol (Mounted High on Wooden Frame)
  const parolGrp = new T.Group();
  parolGrp.position.set(-2.55, 4.25, -3.05);
  // 5-pointed star shape
  const starShape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? 1.48 : 0.64;
    i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const parolMat = new T.MeshStandardMaterial({
    color: 0xffc947, emissive: 0xff9f1c, emissiveIntensity: 0.06, roughness: 0.35, metalness: 0.1
  });
  const parolMesh = new T.Mesh(new T.ExtrudeGeometry(starShape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 }), parolMat);
  parolMesh.position.z = -0.13;
  addInvertedHullInk(parolMesh, 0.025);
  parolGrp.add(parolMesh);

  // Outer bamboo ring around parol
  const ringMat = new T.MeshStandardMaterial({ color: 0x2ec4b6, emissive: 0x2ec4b6, emissiveIntensity: 0.05, roughness: 0.4 });
  const parolRing = new T.Mesh(new T.TorusGeometry(1.54, 0.06, 10, 32), ringMat);
  addInvertedHullInk(parolRing, 0.04); parolGrp.add(parolRing);

  // Decorative tails
  const tails = [];
  for (const tx of [-0.55, 0.55]) {
    const tail = new T.Mesh(new T.ConeGeometry(0.18, 0.95, 6), new T.MeshStandardMaterial({ color: 0xff595e, roughness: 0.5 }));
    tail.position.set(tx, -1.65, 0); tail.rotation.z = Math.PI;
    inked(tail); parolGrp.add(tail); tails.push(tail);
  }
  scene.add(parolGrp);

  // Parol giant light + Fresnel volumetric burst shaft
  const parolLight = new T.PointLight(0xffcf56, 0, 28, 1.3);
  parolLight.position.set(-2.55, 4.25, -2.0);
  scene.add(parolLight);
  const parolShaft = makeLightShaft(scene, [-2.55, 4.25, -2.6], [-2.55, 0.1, 3.6], {
    color: 0xffe27a, topRadius: 0.65, bottomRadius: 4.8, opacity: 0.0, softness: 1.9
  });

  // Glowing Practical Streetlamp (Foreground Left Parallax + Fresnel Soft Light Shaft)
  const lampGrp = new T.Group();
  lampGrp.position.set(-4.6, 0, 1.8);
  const lampPole = new T.Mesh(new T.CylinderGeometry(0.08, 0.11, 5.4, 10), new T.MeshStandardMaterial({ color: 0x242836, roughness: 0.6 }));
  lampPole.position.y = 2.7; lampPole.castShadow = true; inked(lampPole); lampGrp.add(lampPole);
  const lampArm = new T.Mesh(new T.BoxGeometry(1.1, 0.09, 0.09), new T.MeshStandardMaterial({ color: 0x242836, roughness: 0.6 }));
  lampArm.position.set(0.5, 5.35, 0); inked(lampArm); lampGrp.add(lampArm);
  const lampBulbMat = new T.MeshBasicMaterial({ color: 0xffe59e });
  const lampBulb = new T.Mesh(new T.SphereGeometry(0.20, 12, 12), lampBulbMat);
  lampBulb.position.set(0.95, 5.22, 0); lampGrp.add(lampBulb);
  const streetLight = new T.PointLight(0xffcb74, 3.6, 15, 1.5);
  streetLight.position.set(0.95, 5.05, 0); lampGrp.add(streetLight);
  const streetShaft = makeLightShaft(lampGrp, [0.95, 5.15, 0], [0.95, 0.05, 0], {
    color: 0xffd280, topRadius: 0.24, bottomRadius: 2.35, opacity: 0.22, softness: 2.2
  });
  scene.add(lampGrp);

  // Sari-sari warm practical light
  const sariLight = new T.PointLight(0xffb85c, 2.4, 9, 1.6);
  sariLight.position.set(3.2, 2.45, -3.5);
  scene.add(sariLight);

  // Kapitan Fred's tiny flashlight (turns on during blackout!)
  const flashLight = new T.PointLight(0xfff0b8, 0, 6.5, 1.6);
  flashLight.position.set(1.2, 1.3, 0.8);
  scene.add(flashLight);

  // Living Swaying Trees (left & right flanking street)
  const swayTrees = [];
  for (const [tx, tz, sc] of [[-7.6, -2.6, 1.1], [7.2, -3.2, 1.0]]) {
    const tg = new T.Group(); tg.position.set(tx, 0, tz);
    const trunk = new T.Mesh(new T.CylinderGeometry(0.18 * sc, 0.28 * sc, 2.8 * sc, 8), new T.MeshStandardMaterial({ color: 0x422a1e, roughness: 0.9 }));
    trunk.position.y = 1.4 * sc; trunk.castShadow = true; inked(trunk); tg.add(trunk);
    const crown = new T.Group(); crown.position.y = 2.8 * sc;
    for (const [ox, oy, oz, r] of [[0, 0.4, 0, 1.15], [-0.7, 0.0, 0.2, 0.8], [0.7, 0.1, -0.2, 0.85]]) {
      const f = new T.Mesh(new T.IcosahedronGeometry(r * sc, 1), new T.MeshStandardMaterial({ color: 0x1e4d3a, roughness: 0.85 }));
      f.position.set(ox * sc, oy * sc, oz * sc); f.castShadow = true; addInvertedHullInk(f, 0.03); crown.add(f);
    }
    tg.add(crown); scene.add(tg);
    swayTrees.push({ crown, phase: tx });
  }

  // Layer 3: Far Horizon City Skyline with Toggleable Glowing Windows + Drifting Moonlit Clouds
  const skylineWinMat = new T.MeshBasicMaterial({ color: 0xffd584 });
  const skylineGrp = new T.Group();
  const rndSky = hashRnd(555);
  for (let i = 0; i < 16; i++) {
    const bw = 2.6 + rndSky() * 3.0, bh = 6.5 + rndSky() * 11.5;
    const bx = -28 + (i / 15) * 56 + (rndSky() - 0.5) * 1.2;
    const bz = -20 - rndSky() * 7;
    const bld = new T.Mesh(new T.BoxGeometry(bw, bh, 2.5), new T.MeshStandardMaterial({ color: 0x11172a, roughness: 0.92 }));
    bld.position.set(bx, bh / 2 - 0.5, bz); skylineGrp.add(bld);
    const cols = Math.max(2, Math.floor(bw / 0.9)), rows = Math.max(3, Math.floor(bh / 1.5));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rndSky() < 0.42) {
          const win = new T.Mesh(new T.PlaneGeometry(0.32, 0.46), skylineWinMat);
          win.position.set(bx - bw * 0.34 + (c / Math.max(1, cols - 1)) * bw * 0.68, 1.0 + r * 1.35, bz + 1.28);
          skylineGrp.add(win);
        }
      }
    }
  }
  const moon = new T.Mesh(new T.CircleGeometry(2.2, 24), new T.MeshBasicMaterial({ color: 0xe6f0ff }));
  moon.position.set(-10, 15.5, -28); skylineGrp.add(moon);
  scene.add(skylineGrp);

  // Drifting night clouds
  const clouds = [];
  for (let i = 0; i < 5; i++) {
    const cg = new T.Group();
    const cm = new T.MeshBasicMaterial({ color: 0x1f2842, transparent: true, opacity: 0.65 });
    for (let k = 0; k < 3; k++) {
      const p = new T.Mesh(new T.SphereGeometry(0.9 + (k === 1 ? 0.4 : 0), 10, 8), cm);
      p.position.set((k - 1) * 1.1, k === 1 ? 0.25 : 0, 0);
      p.scale.set(1.4, 0.55, 0.7);
      cg.add(p);
    }
    cg.position.set(-18 + i * 9, 11.5 + (i % 2) * 1.8, -22);
    scene.add(cg);
    clouds.push({ cg, baseX: -18 + i * 9, speed: 0.32 + (i % 3) * 0.08 });
  }

  scene.add(houseGrp);

  // ── 6. CAST (3 LIT NORMAL-MAPPED 2D CHARACTERS) ──
  const tonyo = createActor({ shirt: '#b83232', accent: '#f6c445', hat: 'cap', mustache: true, belt: true, scale: 1.05 });
  const kap   = createActor({ shirt: '#d8cfb8', accent: '#3d5a80', hat: 'part', glasses: true, clipboard: true, scale: 1.06 });
  const bebang = createActor({ shirt: '#3a7d7b', accent: '#f4a261', hat: 'bun', scale: 0.96 });

  // ── 7. 813-FRAMING CAMERA PLAN (Move->Land->Hold, Out-and-Back Reveal, Locked Blackout) ──
  function sampleCam(t) {
    // Helper for C1+C2 smootherstep segment
    const seg = (t0, t1, a, b) => {
      const u = smootherstep((t - t0) / Math.max(1e-5, t1 - t0));
      return {
        pos: [mix(a.pos[0], b.pos[0], u), mix(a.pos[1], b.pos[1], u), mix(a.pos[2], b.pos[2], u)],
        look: [mix(a.look[0], b.look[0], u), mix(a.look[1], b.look[1], u), mix(a.look[2], b.look[2], u)],
        fov: mix(a.fov, b.fov, u)
      };
    };

    const V_OPEN_HI  = { pos: [-5.4, 5.4, 8.2], look: [-1.0, 3.0, -3.0], fov: 48 };
    const V_STREET   = { pos: [-2.2, 2.3, 5.2], look: [-0.8, 2.0, -2.8], fov: 45 };
    const V_TWO_SHOT = { pos: [ 1.8, 2.1, 3.6], look: [ 2.0, 1.8, -3.2], fov: 44 };
    const V_FUSE_INS = { pos: [-0.6, 2.1, 1.25], look: [-0.55, 2.05, -3.8], fov: 38 };
    const V_LEVER    = { pos: [-1.1, 2.0, 1.45], look: [-0.80, 1.90, -3.5], fov: 37 };
    const V_WIDE_OUT = { pos: [ 0.4, 6.0, 11.4], look: [-0.5, 3.2, -3.4], fov: 52 };
    const V_SPARKS   = { pos: [-1.0, 2.1, 2.2], look: [-0.6, 2.1, -3.6], fov: 42 };
    const V_LOCK_BLK = { pos: [ 0.3, 3.4, 9.2], look: [-0.4, 2.8, -3.4], fov: 48 };
    const V_PUNCH    = { pos: [-0.1, 1.82, 4.9], look: [-0.1, 1.55, -1.8], fov: 36 };

    let c;
    if (t < 2.2)      c = seg(0.0, 2.2, V_OPEN_HI, V_STREET);         // Crane-down establishing
    else if (t < 3.2) c = V_STREET;                                   // Hold 1.0s
    else if (t < 4.6) c = seg(3.2, 4.6, V_STREET, V_TWO_SHOT);        // Glide to Kap & Bebang
    else if (t < 6.2) c = V_TWO_SHOT;                                 // Hold 1.6s (acting)
    else if (t < 7.4) c = seg(6.2, 7.4, V_TWO_SHOT, V_FUSE_INS);      // Push-in to TURBO PASKO
    else if (t < 9.5) c = V_FUSE_INS;                                 // Hold 2.1s (readable sign)
    else if (t < 10.6) c = seg(9.5, 10.6, V_FUSE_INS, V_LEVER);       // Tight lever anticipation
    else if (t < 12.8) c = V_LEVER;                                   // Hold + CLACK!
    else if (t < 14.4) c = seg(12.8, 14.4, V_LEVER, V_WIDE_OUT);      // Out-and-Back Reveal OUT
    else if (t < 16.2) c = V_WIDE_OUT;                                // Hold 1.8s on glowing street
    else if (t < 17.6) c = seg(16.2, 17.6, V_WIDE_OUT, V_SPARKS);     // Out-and-Back Reveal BACK
    else if (t < 20.4) c = V_SPARKS;                                  // Hold on sparking fuse box
    else if (t < 21.5) c = seg(20.4, 21.5, V_SPARKS, V_LOCK_BLK);     // Pull back before blackout
    else if (t < 25.0) c = V_LOCK_BLK;                                // LOCKED-FRAME BLACKOUT!
    else if (t < 26.2) c = seg(25.0, 26.2, V_LOCK_BLK, V_PUNCH);      // Telephoto punch-in
    else               c = V_PUNCH;                                   // Hold deadpan punchline

    // Subtle handheld micro-breathing (never dead still, locked on 21.5-25.0 blackout)
    const bAmp = (t >= 21.5 && t <= 25.0) ? 0.004 : 0.022;
    let sx = Math.sin(t * 1.7) * bAmp;
    let sy = Math.cos(t * 2.3) * bAmp * 0.7;

    // Impact shakes on CLACK (11.6s) and BOOGSH blackout (22.0s)
    for (const [st, amp] of [[11.6, 0.16], [22.0, 0.28]]) {
      const dt = t - st;
      if (dt >= 0 && dt < 0.35) {
        const d = Math.exp(-dt * 11);
        sx += Math.sin(dt * 95) * amp * d;
        sy += Math.cos(dt * 112) * amp * d;
      }
    }
    return {
      pos: [c.pos[0] + sx, Math.max(0.65, c.pos[1] + sy), c.pos[2]],
      look: c.look,
      fov: c.fov
    };
  }

  // ── 8. 2D HUD OVERLAY (VIGNETTE, 0.68s COMIC STARBURSTS, 1-3 WORD TAGALOG CAPTIONS) ──
  const hudCv = document.createElement('canvas'); hudCv.width = w; hudCv.height = h;
  const hudCtx = hudCv.getContext('2d');
  const hudTex = new T.CanvasTexture(hudCv); hudTex.colorSpace = T.SRGBColorSpace;
  const hudScene = new T.Scene(), hudCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  hudScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false })));

  const CAPTIONS = [
    { start: 0.4,  end: 2.9,  text: '100,000 LUMENS \'TO!', hi: '100,000' },
    { start: 3.6,  end: 6.0,  text: 'SIGURADO KA BA?',     hi: 'SIGURADO' },
    { start: 6.8,  end: 9.2,  text: 'TRUST THE PROCESS!',  hi: 'PROCESS!' },
    { start: 10.0, end: 11.4, text: 'HANDA NA KAYO?',      hi: 'HANDA' },
    { start: 13.0, end: 16.4, text: 'MERRY CHRISTMAS!!',   hi: 'CHRISTMAS!!' },
    { start: 17.6, end: 20.6, text: 'TEKA... UMUUSOK?!',   hi: 'UMUUSOK?!' },
    { start: 22.3, end: 24.8, text: 'BROWNOUT BUONG BRGY?!', hi: 'BROWNOUT' },
    { start: 25.4, end: 27.6, text: 'IKAW MAGBAYAD, TONYO!', hi: 'MAGBAYAD,' },
    { start: 27.8, end: 29.8, text: 'MERRY CHRISTMAS NA LANG...', hi: 'NA' }
  ];

  function drawHUD(t, showText) {
    const cx = hudCtx;
    cx.clearRect(0, 0, w, h);
    const sc = w / 1080;

    // Subtle cinematic vignette
    const vig = cx.createRadialGradient(w * 0.5, h * 0.48, w * 0.30, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(0.72, 'rgba(8,10,24,0.16)');
    vig.addColorStop(1, 'rgba(6,8,18,0.52)');
    cx.fillStyle = vig; cx.fillRect(0, 0, w, h);

    // 0.68s Comic Impact Starbursts (CLACK! at 11.6s, BOOGSH! at 22.0s)
    for (const [impT, ix, iy, word, col] of [
      [11.6, 0.52, 0.48, 'CLACK!', '#ffe14d'],
      [22.0, 0.50, 0.44, 'BOOGSH!', '#ff595e']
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
          const r = i % 2 === 0 ? 132 : 62;
          i ? cx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : cx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        cx.closePath();
        cx.fillStyle = col; cx.fill();
        cx.lineWidth = 9; cx.strokeStyle = INK; cx.stroke();
        cx.font = '900 46px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.fillStyle = INK; cx.fillText(word, 0, 2);
        cx.restore();
      }
    }

    // 1-3 Word Bold Tagalog Kinetic Captions (always clear of faces)
    if (showText) {
      const cap = CAPTIONS.find(c => t >= c.start && t <= c.end);
      if (cap) {
        const dt = t - cap.start;
        const pop = dt < 0.12 ? 0.86 + 0.20 * backOut(dt / 0.12) : 1.0;
        const fontSize = Math.round(76 * sc);
        const capY = (t >= 25.0) ? h * 0.82 : h * 0.72;
        cx.save();
        cx.translate(w * 0.5, capY);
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
          cx.shadowColor = 'rgba(0,0,0,0.68)'; cx.shadowBlur = 14 * sc; cx.shadowOffsetY = 6 * sc;
          cx.lineWidth = 14 * sc; cx.strokeStyle = INK;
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

  // ── 9. DETERMINISTIC FRAME LOOP ──
  const tonyoTalkCues = [
    { start: 0.4, end: 2.8 }, { start: 6.8, end: 9.1 }, { start: 10.0, end: 11.3 },
    { start: 13.0, end: 15.8 }, { start: 17.6, end: 20.4 }, { start: 27.8, end: 29.6 }
  ];
  const kapTalkCues = [
    { start: 3.6, end: 5.9 }, { start: 22.4, end: 24.6 }, { start: 25.4, end: 27.5 }
  ];

  function drawAt(t, showText = true) {
    t = clamp(t, 0, DURATION);

    const c = sampleCam(t);
    camera.position.set(...c.pos);
    camera.lookAt(...c.look);
    camera.fov = c.fov;
    camera.updateProjectionMatrix();

    // Living BG: swaying trees, drifting clouds, swaying parol tails
    for (const tr of swayTrees) tr.crown.rotation.z = Math.sin(t * 1.5 + tr.phase) * 0.045;
    for (const cl of clouds) cl.cg.position.x = ((cl.baseX + t * cl.speed + 24) % 48) - 24;
    tails.forEach((tl, i) => { tl.rotation.z = Math.PI + Math.sin(t * 2.2 + i) * 0.08; });

    // Lever pull animation (11.2s -> 11.6s)
    const leverU = smootherstep((t - 11.2) / 0.40);
    leverPivot.rotation.x = mix(-0.65, 0.78, leverU);

    // Parol & Barangay Power State Machine
    const isLit = t >= 11.6 && t < 22.0;
    const isBlackout = t >= 22.0;
    let parolGlow = 0;
    if (isLit) {
      const ramp = smootherstep((t - 11.6) / 0.55);
      // Wild electrical flicker during overload (17.5s-22.0s)
      const flick = (t >= 17.5) ? (0.45 + 0.55 * Math.sin(t * 42) * Math.cos(t * 19)) : 1.0;
      parolGlow = ramp * flick;
    }

    parolMat.emissiveIntensity = 0.05 + parolGlow * 2.4;
    ringMat.emissiveIntensity = 0.04 + parolGlow * 1.6;
    parolLight.intensity = parolGlow * 12.5;
    parolShaft.material.uniforms.uOpacity.value = parolGlow * 0.34;
    parolGrp.rotation.z = isLit ? Math.sin(t * 3.5) * 0.025 : 0;

    // Blackout kills ALL streetlamps, sari-sari light, and EVERY skyline window at t=22.0s!
    const gridOn = isBlackout ? 0 : 1;
    streetLight.intensity = 3.6 * gridOn;
    streetShaft.material.uniforms.uOpacity.value = 0.22 * gridOn;
    lampBulbMat.color.setHex(gridOn ? 0xffe59e : 0x262938);
    sariLight.intensity = 2.4 * gridOn;
    winGlowMat.color.setHex(gridOn ? 0xffd27d : 0x1a1e2e);
    skylineWinMat.color.setHex(gridOn ? 0xffd584 : 0x0d1222);
    hemi.intensity = isBlackout ? 0.14 : 0.32;
    scene.background.setHex(isBlackout ? 0x050812 : 0x0b1022);
    scene.fog.color.setHex(isBlackout ? 0x050812 : 0x0b1022);

    // Kapitan Fred's tiny flashlight turns on at t >= 24.8s
    const flashOn = t >= 24.8 ? smootherstep((t - 24.8) / 0.25) : 0;
    flashLight.intensity = flashOn * 4.2;

    // Soft smoke updates (mug steam always on, fuse smoke during 17.4s-25.5s)
    mugSteam.update(t, 1.0);
    const smokeAmt = (t >= 17.4 && t < 26.5) ? Math.min(1, (t - 17.4) / 0.8) * (t > 24.0 ? Math.max(0, 1 - (t - 24.0) / 2.5) : 1) : 0;
    fuseSmoke.update(t, smokeAmt);

    // Character Blink Helper (4-6 frame natural blinks)
    const isBlink = (phase) => ((t + phase) % 3.4) > 3.24;

    // MANG TONYO acting
    const tonyoExpr =
      t < 6.2 ? 'proud' :
      t < 9.5 ? 'wakeSmirk' :
      t < 11.6 ? 'squint' :
      t < 17.5 ? 'happy' :
      t < 22.0 ? 'surprised' :
      t < 25.0 ? 'surprised' : 'tired';
    const tonyoX = t >= 24.5 ? -0.82 : -1.32;
    const tonyoZ = t >= 24.5 ? -1.85 : -2.75;
    tonyo.pose({
      at: [tonyoX, 0.22, tonyoZ],
      hipY: 0.66 + Math.sin(t * 3.1) * 0.015,
      lean: t >= 10.6 && t < 11.7 ? 0.12 : Math.sin(t * 1.4) * 0.025,
      headTilt: t >= 25.0 ? -0.10 : Math.sin(t * 2.0) * 0.04,
      expr: tonyoExpr,
      blink: isBlink(0.2),
      gaze: t >= 25.0 ? 0.6 : (t >= 6.2 && t < 11.6 ? 0.5 : 0.2),
      talk: lipSyncEnvelope(t, tonyoTalkCues),
      sweat: t >= 18.0,
      handL: t >= 12.8 && t < 17.5 ? [-0.42, 0.92] : [-0.32, 0.28],
      handR: (t >= 10.2 && t < 12.2) ? [0.46, 0.68 - leverU * 0.25] : (t >= 12.8 && t < 17.5 ? [0.42, 0.92] : [0.34, 0.32])
    });

    // KAPITAN FRED acting
    const kapExpr =
      t < 12.8 ? 'oneEye' :
      t < 17.5 ? 'surprised' :
      t < 22.0 ? 'surprised' : 'deadpan';
    const kapX = t >= 24.5 ? 0.72 : 1.05;
    const kapZ = t >= 24.5 ? -1.80 : -2.35;
    kap.pose({
      at: [kapX, 0.22, kapZ],
      hipY: 0.66 + Math.sin(t * 2.5 + 1.2) * 0.012,
      lean: Math.sin(t * 1.2 + 0.8) * 0.02,
      headTilt: t >= 25.0 ? 0.05 : -0.04,
      expr: kapExpr,
      blink: isBlink(1.4),
      gaze: -0.6,
      talk: lipSyncEnvelope(t, kapTalkCues),
      flashlight: t >= 24.8,
      handL: t >= 24.8 ? [-0.36, 0.56] : [-0.30, 0.24],
      handR: [0.34, 0.42]
    });
    if (t >= 24.8) flashLight.position.set(kapX - 0.35, 1.35, kapZ + 0.65);

    // ALING BEBANG (Seated cleanly behind sari-sari window sill — true depth occlusion!)
    bebang.pose({
      at: [3.2, 0.65, -4.12],
      groundShadow: false,
      hipY: 0.60 + Math.sin(t * 2.8 + 2.0) * 0.014,
      headTilt: Math.sin(t * 1.6) * 0.05,
      expr: t < 12.8 ? 'oneEye' : (t < 22.0 ? 'surprised' : 'deadpan'),
      blink: isBlink(2.3),
      gaze: -0.7,
      handL: [-0.28, 0.45],
      handR: [0.28, 0.45]
    });

    drawHUD(t, showText);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  return {
    duration: DURATION,
    title: 'Ang Parol ni Mang Tonyo (30s — Upgraded 7-Skill Showcase)',
    renderer,
    ready: Promise.resolve(),
    drawAt
  };
}
