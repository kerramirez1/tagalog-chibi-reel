// Ang Utang ni Pedro (Disyembre 31, 1844 — Maynila)
// Self-contained Three.js 9:16 (1080x1920 @ 60fps) Bright Cel-Pill 3D Explainer
// Upgraded standards: Deterministic PCF shadows, 3-layer painted PBR textures,
// CHAR_RATIOS, 4-phase action-verb choreography, anti-teleport continuity,
// dense painted 3D sets (>=14 props/zone), explainerShot + 6f beatMove lead,
// comic speech bubbles, diagram arrows, headline prop, and 2-frame-early Tagalog captions.

function createStory(T, canvas, width = 1080, height = 1920) {
  const DURATION = 91.4;
  const INK_HEX = 0x14121b;
  const INK_CSS = '#14121b';

  // ── 1. DETERMINISTIC MATH & PRNG (Zero Math.random anywhere) ──
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const smootherstep = (x) => {
    const u = clamp(x, 0, 1);
    return u * u * u * (u * (u * 6 - 15) + 10);
  };
  const backOut = (u, s = 1.70158) => {
    const k = clamp(u, 0, 1) - 1;
    return 1 + (s + 1) * k * k * k + s * k * k;
  };
  const spring = (t, start, dur = 0.28, s = 1.70158) =>
    t <= start ? 0 : backOut((t - start) / Math.max(1e-4, dur), s);
  const springPop = (t, start, end, durIn = 0.24, durOut = 0.16) => {
    if (t <= start || t >= end) return 0.0001;
    if (t < start + durIn) return Math.max(0.0001, backOut((t - start) / durIn, 1.8));
    if (t > end - durOut) return Math.max(0.0001, 1 - smootherstep((t - (end - durOut)) / durOut));
    return 1;
  };
  const whipMix = (t, start, end, p = 3.2) => {
    const u = clamp((t - start) / Math.max(1e-4, end - start));
    return u < 0.5 ? 0.5 * Math.pow(2 * u, p) : 1 - 0.5 * Math.pow(2 * (1 - u), p);
  };
  function shake(t, start, dur = 0.35, amp = 0.12, freq = 48) {
    if (t < start || t > start + dur) return [0, 0, 0];
    const u = (t - start) / dur;
    const decay = (1 - u) * (1 - u);
    const a = amp * decay;
    return [
      Math.sin((t - start) * freq) * a,
      Math.cos((t - start) * freq * 1.37) * a * 0.72,
      Math.sin((t - start) * freq * 0.83) * a * 0.35
    ];
  }
  const CHAR_RATIOS = { adult: 1.0, tall: 1.12, elder: 0.90, kid: 0.68, tiny: 0.52 };

  // ── 2. STABLE PCF SHADOW PATCH + TEXEL SNAPPING ──
  function patchStableShadows() {
    if (T.ShaderChunk && T.ShaderChunk.shadowmap_pars_fragment) {
      const IGN = 'interleavedGradientNoise( gl_FragCoord.xy )';
      if (T.ShaderChunk.shadowmap_pars_fragment.includes(IGN)) {
        T.ShaderChunk.shadowmap_pars_fragment =
          T.ShaderChunk.shadowmap_pars_fragment.split(IGN).join('0.5');
      }
    }
  }
  function snapShadowCenter(c, dir, extent, mapSize = 2048) {
    const l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const dx = dir[0] / l, dy = dir[1] / l, dz = dir[2] / l;
    let rx = -dz, rz = dx;
    const rl = Math.hypot(rx, rz);
    if (rl > 1e-4) { rx /= rl; rz /= rl; } else { rx = 1; rz = 0; }
    const ux = -dy * rz, uy = dx * rz - dz * rx, uz = dy * rx;
    const texel = (2 * extent) / mapSize;
    const dr = c[0] * rx + c[2] * rz;
    const du = c[0] * ux + c[1] * uy + c[2] * uz;
    const er = Math.round(dr / texel) * texel - dr;
    const eu = Math.round(du / texel) * texel - du;
    return [c[0] + er * rx + eu * ux, c[1] + eu * uy, c[2] + er * rz + eu * uz];
  }
  patchStableShadows();

  // ── 3. RENDERER, MAIN SCENE, CAMERA & ORTHO CAPTION HUD ──
  const renderer = new T.WebGLRenderer({
    canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.autoClear = false;

  const scene = new T.Scene();
  scene.background = new T.Color(0x5eb4f6);
  scene.fog = new T.Fog(0xbce3ff, 26, 78);

  const camera = new T.PerspectiveCamera(38, width / height, 0.15, 140);

  // ── 4. 3-LAYER PAINTED TEXTURE & INKED GEOMETRY HELPERS ──
  function makePaintedTex(baseHex, accentHex, style = 'plaster', seed = 101, rx = 1, ry = 1) {
    const rng = mulberry32(seed);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const cx = cv.getContext('2d');
    // Layer 1: warm base coat
    cx.fillStyle = baseHex;
    cx.fillRect(0, 0, 256, 256);
    // Layer 2: directional painted gradient
    const g = cx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, accentHex);
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(20,18,27,0.14)');
    cx.fillStyle = g;
    cx.fillRect(0, 0, 256, 256);

    if (style === 'wood') {
      for (let i = 0; i < 6; i++) {
        const y = i * 42.6;
        cx.fillStyle = i % 2 ? 'rgba(255,245,220,0.08)' : 'rgba(20,15,10,0.08)';
        cx.fillRect(0, y, 256, 42);
        cx.strokeStyle = 'rgba(20,18,27,0.35)';
        cx.lineWidth = 2.5;
        cx.beginPath(); cx.moveTo(0, y); cx.lineTo(256, y); cx.stroke();
      }
      cx.strokeStyle = 'rgba(25,18,12,0.12)';
      cx.lineWidth = 1.6;
      for (let i = 0; i < 36; i++) {
        const y = rng() * 256;
        cx.beginPath(); cx.moveTo(0, y); cx.bezierCurveTo(85, y + (rng() - 0.5) * 8, 170, y + (rng() - 0.5) * 8, 256, y); cx.stroke();
      }
    } else if (style === 'cobble') {
      const rows = 6, cols = 4;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * 32;
        for (let c = -1; c <= cols; c++) {
          const x = c * 64 + off + 3, y = r * 42 + 3;
          const shade = Math.floor(rng() * 22 - 11);
          cx.fillStyle = shade > 0 ? `rgba(255,248,232,${shade / 110})` : `rgba(20,18,27,${-shade / 95})`;
          cx.beginPath();
          cx.roundRect(x, y, 58, 36, 8);
          cx.fill();
          cx.strokeStyle = 'rgba(20,18,27,0.32)';
          cx.lineWidth = 2.4;
          cx.stroke();
        }
      }
    } else if (style === 'burlap') {
      cx.strokeStyle = 'rgba(65,42,20,0.16)';
      cx.lineWidth = 2;
      for (let i = 0; i < 256; i += 8) {
        cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i, 256); cx.stroke();
        cx.beginPath(); cx.moveTo(0, i); cx.lineTo(256, i); cx.stroke();
      }
    } else if (style === 'tile') {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          cx.fillStyle = (r + c) % 2 ? 'rgba(255,250,240,0.14)' : 'rgba(20,18,27,0.08)';
          cx.fillRect(c * 64, r * 64, 64, 64);
          cx.strokeStyle = 'rgba(20,18,27,0.22)';
          cx.lineWidth = 2;
          cx.strokeRect(c * 64, r * 64, 64, 64);
        }
      }
    }
    // Layer 3: comic painter speckle/brush dabs
    for (let i = 0; i < 90; i++) {
      cx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(20,18,27,0.06)';
      cx.beginPath();
      cx.arc(rng() * 256, rng() * 256, 2 + rng() * 8, 0, Math.PI * 2);
      cx.fill();
    }
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(rx, ry);
    return tex;
  }

  const toonGrad = (() => {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 1;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#a8a2b2'; cx.fillRect(0, 0, 2, 1);
    cx.fillStyle = '#ffffff'; cx.fillRect(2, 0, 2, 1);
    const tex = new T.CanvasTexture(cv);
    tex.minFilter = tex.magFilter = T.NearestFilter;
    tex.generateMipmaps = false;
    return tex;
  })();

  const hullMat = new T.MeshBasicMaterial({ color: INK_HEX, side: T.BackSide });
  const edgeMat = new T.LineBasicMaterial({ color: INK_HEX });

  function inked(mesh, threshold = 22) {
    const edges = new T.EdgesGeometry(mesh.geometry, threshold);
    const lines = new T.LineSegments(edges, edgeMat);
    lines.scale.setScalar(1.003);
    mesh.add(lines);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  function hullOutline(mesh, s = 1.055) {
    const h = new T.Mesh(mesh.geometry, hullMat);
    h.scale.setScalar(s);
    mesh.add(h);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
  function stdMat(color, opts = {}) {
    return new T.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.78,
      metalness: opts.metalness ?? 0.04,
      map: opts.map ?? null,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0
    });
  }
  function toonMat(color) {
    return new T.MeshToonMaterial({ color, gradientMap: toonGrad });
  }

  // ── 5. LIGHTING (Comic Daylight + Dynamic Zone Night/Close-Up Dimming) ──
  const hemi = new T.HemisphereLight(0xcbe9ff, 0xd8a875, 0.96);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff7e6, 2.05);
  sun.position.set(14, 24, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 85;
  const SHADOW_EXT = 20;
  sun.shadow.camera.left = -SHADOW_EXT;
  sun.shadow.camera.right = SHADOW_EXT;
  sun.shadow.camera.top = SHADOW_EXT;
  sun.shadow.camera.bottom = -SHADOW_EXT;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(sun.target);

  const rim = new T.DirectionalLight(0xffdca8, 0.45);
  rim.position.set(-14, 10, -12);
  scene.add(rim);

  // Glow lamp + Fresnel light shaft helpers
  function glowLamp(parent, pos = [0, 3, 0], opts = {}) {
    const { color = 0xffcf70, intensity = 1.8, distance = 8, radius = 0.16 } = opts;
    const grp = new T.Group();
    grp.position.set(...pos);
    const bulb = hullOutline(new T.Mesh(
      new T.SphereGeometry(radius, 12, 10),
      new T.MeshBasicMaterial({ color })
    ), 1.14);
    grp.add(bulb);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const cx = cv.getContext('2d');
    const c = new T.Color(color);
    const r = Math.round(c.r * 255), g = Math.round(c.g * 255), b = Math.round(c.b * 255);
    const grad = cx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.82)`);
    grad.addColorStop(0.45, `rgba(${r},${g},${b},0.25)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    cx.fillStyle = grad; cx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const halo = new T.Sprite(new T.SpriteMaterial({
      map: tex, transparent: true, blending: T.AdditiveBlending, depthWrite: false
    }));
    halo.scale.setScalar(radius * 7.5);
    grp.add(halo);
    const light = new T.PointLight(color, intensity, distance, 1.6);
    grp.add(light);
    parent.add(grp);
    return { grp, light, halo };
  }

  function lightShaft(parent, from, to, opts = {}) {
    const { topRadius = 0.55, bottomRadius = 1.65, color = 0xfff0b8, opacity = 0.22 } = opts;
    const A = new T.Vector3(...from), B = new T.Vector3(...to);
    const dir = B.clone().sub(A), len = dir.length();
    const geo = new T.CylinderGeometry(topRadius, bottomRadius, len, 20, 1, true);
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      uniforms: { uColor: { value: new T.Color(color) }, uOpacity: { value: opacity } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0);
        vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz);
        gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ float fres=pow(abs(dot(vN,vV)),1.35);
        float fade=smoothstep(0.0,0.22,vUv.y)*smoothstep(1.0,0.18,vUv.y);
        gl_FragColor=vec4(uColor,uOpacity*fres*fade); }`
    });
    const mesh = new T.Mesh(geo, mat);
    mesh.position.copy(A).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize());
    parent.add(mesh);
    return { mesh, mat };
  }

  function makeSteam(parent, pos, count = 8) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const cx = cv.getContext('2d');
    const g = cx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.55, 'rgba(245,245,250,0.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const grp = new T.Group(); grp.position.set(...pos); parent.add(grp);
    const puffs = [];
    for (let i = 0; i < count; i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: 0.55, depthWrite: false }));
      grp.add(sp);
      puffs.push({ sp, phase: i / count });
    }
    return {
      update(t) {
        for (const p of puffs) {
          const u = (t * 0.42 + p.phase) % 1;
          p.sp.position.set(Math.sin(u * 5 + p.phase * 9) * 0.14, u * 1.15, Math.cos(u * 4 + p.phase * 7) * 0.08);
          const s = 0.22 + u * 0.48;
          p.sp.scale.set(s, s, 1);
          p.sp.material.opacity = Math.sin(u * Math.PI) * 0.58;
        }
      }
    };
  }

  // ── 6. UPGRADED BRIGHT CEL-PILL 3D CHARACTERS (pillActor + Custom Wardrobe) ──
  function pillActor(parent, opts = {}) {
    const {
      skin = 0xf5d4b3, shirt = 0xf5f2ea, pants = 0x4b3b2c, accent = 0xd6362c,
      scale = 1.0, hat = 'none', hatColor = 0xdcb468, apron = false, sash = false,
      bun = false, mustache = false, hairColor = 0x1e1924
    } = opts;
    const root = new T.Group();
    root.scale.setScalar(scale);
    parent.add(root);

    // Contact shadow
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.42, 24),
      new T.MeshBasicMaterial({ color: INK_HEX, transparent: true, opacity: 0.26, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.014;
    root.add(shadow);

    // Legs (pivoting at hips)
    const legGeo = new T.CylinderGeometry(0.032, 0.028, 0.58, 10);
    legGeo.translate(0, -0.29, 0);
    const legMat = new T.MeshBasicMaterial({ color: INK_HEX });
    const legL = new T.Group(); legL.position.set(-0.12, 0.58, 0); legL.add(new T.Mesh(legGeo, legMat));
    const legR = new T.Group(); legR.position.set(0.12, 0.58, 0); legR.add(new T.Mesh(legGeo, legMat));
    root.add(legL, legR);

    // Body group
    const body = new T.Group();
    body.position.y = 0.94;
    root.add(body);

    const torso = hullOutline(new T.Mesh(new T.CapsuleGeometry(0.245, 0.38, 10, 18), toonMat(shirt)), 1.06);
    body.add(torso);

    // Lower garment accent band
    const belt = hullOutline(new T.Mesh(new T.CylinderGeometry(0.252, 0.256, 0.10, 16), toonMat(pants)), 1.05);
    belt.position.y = -0.18;
    body.add(belt);

    if (apron) {
      const ap = hullOutline(new T.Mesh(new T.BoxGeometry(0.32, 0.34, 0.08), toonMat(accent)), 1.06);
      ap.position.set(0, -0.10, 0.23);
      body.add(ap);
    }
    if (sash) {
      const sh = hullOutline(new T.Mesh(new T.BoxGeometry(0.11, 0.56, 0.06), toonMat(0xf4c430)), 1.08);
      sh.position.set(0, 0.02, 0.235);
      sh.rotation.z = -0.52;
      body.add(sh);
      const medal = hullOutline(new T.Mesh(new T.SphereGeometry(0.055, 10, 8), toonMat(0xffd54f)), 1.12);
      medal.position.set(-0.11, 0.14, 0.26);
      body.add(medal);
    }

    // Arms pivoting at shoulders
    const armGeo = new T.CylinderGeometry(0.028, 0.026, 0.48, 8);
    armGeo.translate(0, -0.24, 0);
    const armL = new T.Group(); armL.position.set(-0.26, 0.20, 0); armL.add(new T.Mesh(armGeo, legMat));
    const armR = new T.Group(); armR.position.set(0.26, 0.20, 0); armR.add(new T.Mesh(armGeo, legMat));
    // Cute round hands
    const handGeo = new T.SphereGeometry(0.055, 10, 8);
    const handL = hullOutline(new T.Mesh(handGeo, toonMat(skin)), 1.15); handL.position.y = -0.47; armL.add(handL);
    const handR = hullOutline(new T.Mesh(handGeo, toonMat(skin)), 1.15); handR.position.y = -0.47; armR.add(handR);
    body.add(armL, armR);

    // Head
    const head = new T.Group();
    head.position.y = 0.62;
    body.add(head);
    const skull = hullOutline(new T.Mesh(new T.SphereGeometry(0.30, 20, 16), toonMat(skin)), 1.06);
    skull.scale.set(1.04, 0.96, 0.98);
    head.add(skull);

    if (bun) {
      const hairCap = hullOutline(new T.Mesh(new T.SphereGeometry(0.308, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), toonMat(hairColor)), 1.04);
      hairCap.position.y = 0.03; head.add(hairCap);
      const bunMesh = hullOutline(new T.Mesh(new T.SphereGeometry(0.12, 12, 10), toonMat(hairColor)), 1.08);
      bunMesh.position.set(0, 0.25, -0.22); head.add(bunMesh);
    }
    if (hat === 'salakot') {
      const cone = hullOutline(new T.Mesh(new T.ConeGeometry(0.50, 0.24, 16), toonMat(hatColor)), 1.05);
      cone.position.y = 0.28; head.add(cone);
      const finial = hullOutline(new T.Mesh(new T.SphereGeometry(0.05, 8, 8), toonMat(0x8c5523)), 1.12);
      finial.position.y = 0.41; head.add(finial);
    } else if (hat === 'colonial') {
      const brim = hullOutline(new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.04, 18), toonMat(hatColor)), 1.05);
      brim.position.y = 0.23; head.add(brim);
      const crown = hullOutline(new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 0.34, 16), toonMat(hatColor)), 1.05);
      crown.position.y = 0.40; head.add(crown);
      const goldBand = hullOutline(new T.Mesh(new T.CylinderGeometry(0.265, 0.275, 0.07, 16), toonMat(0xf4c430)), 1.05);
      goldBand.position.y = 0.28; head.add(goldBand);
    } else if (hat === 'cap') {
      const dome = hullOutline(new T.Mesh(new T.SphereGeometry(0.31, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), toonMat(hatColor)), 1.04);
      dome.position.y = 0.04; head.add(dome);
    }

    // Dynamic 2D facial expression canvas
    const fcv = document.createElement('canvas'); fcv.width = fcv.height = 256;
    const fcx = fcv.getContext('2d');
    const ftex = new T.CanvasTexture(fcv); ftex.colorSpace = T.SRGBColorSpace;
    const facePlane = new T.Mesh(
      new T.PlaneGeometry(0.46, 0.46),
      new T.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false })
    );
    facePlane.position.set(0, 0, 0.302);
    head.add(facePlane);

    let lastFaceKey = '';
    function paintFace(expr = 'happy', blink = 0, mouthOpen = 0) {
      const qm = Math.round(mouthOpen * 4);
      const qb = blink > 0.7 ? 1 : 0;
      const fKey = `${expr}_${qb}_${qm}`;
      if (fKey === lastFaceKey) return;
      lastFaceKey = fKey;
      fcx.clearRect(0, 0, 256, 256);
      fcx.strokeStyle = INK_CSS; fcx.fillStyle = INK_CSS;
      fcx.lineCap = 'round'; fcx.lineJoin = 'round';
      // Cheek blush on happy/sly
      if (expr === 'happy' || expr === 'sly') {
        fcx.fillStyle = 'rgba(235,115,105,0.36)';
        fcx.beginPath(); fcx.ellipse(66, 146, 18, 10, 0, 0, Math.PI * 2); fcx.fill();
        fcx.beginPath(); fcx.ellipse(190, 146, 18, 10, 0, 0, Math.PI * 2); fcx.fill();
        fcx.fillStyle = INK_CSS;
      }
      // Hair fringe if no hat and no bun
      if (hat === 'none' && !bun) {
        fcx.lineWidth = 14;
        fcx.beginPath(); fcx.moveTo(46, 56); fcx.quadraticCurveTo(128, 22, 210, 58); fcx.stroke();
      }
      // Eyes
      for (const s of [-1, 1]) {
        const ex = 128 + s * 46, ey = 114;
        if (qb || expr === 'sleep') {
          fcx.lineWidth = 10;
          fcx.beginPath(); fcx.arc(ex, ey - 4, 18, 0.15 * Math.PI, 0.85 * Math.PI); fcx.stroke();
        } else if (expr === 'deadpan') {
          fcx.lineWidth = 10;
          fcx.beginPath(); fcx.moveTo(ex - 20, ey); fcx.lineTo(ex + 20, ey); fcx.stroke();
        } else if (expr === 'happy') {
          fcx.lineWidth = 10;
          fcx.beginPath(); fcx.arc(ex, ey + 8, 18, Math.PI * 1.12, Math.PI * 1.88); fcx.stroke();
        } else if (expr === 'sly') {
          fcx.lineWidth = 9;
          fcx.beginPath(); fcx.moveTo(ex - 20, ey - 8); fcx.lineTo(ex + 20, ey - 8); fcx.stroke();
          fcx.beginPath(); fcx.arc(ex + 4, ey + 2, 10, 0, Math.PI * 2); fcx.fill();
        } else if (expr === 'raised_brow') {
          fcx.beginPath(); fcx.arc(ex, ey + 4, 11, 0, Math.PI * 2); fcx.fill();
          fcx.lineWidth = 10;
          if (s === 1) {
            fcx.beginPath(); fcx.arc(ex, ey - 20, 20, Math.PI * 1.15, Math.PI * 1.85); fcx.stroke();
          } else {
            fcx.beginPath(); fcx.moveTo(ex - 22, ey - 20); fcx.lineTo(ex + 22, ey - 16); fcx.stroke();
          }
        } else if (expr === 'angry') {
          fcx.beginPath(); fcx.arc(ex, ey + 6, 11, 0, Math.PI * 2); fcx.fill();
          fcx.lineWidth = 11;
          fcx.beginPath(); fcx.moveTo(ex - 24, ey - 18 - s * 10); fcx.lineTo(ex + 24, ey - 18 + s * 10); fcx.stroke();
        } else if (expr === 'shock') {
          fcx.fillStyle = '#ffffff';
          fcx.lineWidth = 9;
          fcx.beginPath(); fcx.arc(ex, ey, 22, 0, Math.PI * 2); fcx.fill(); fcx.stroke();
          fcx.fillStyle = INK_CSS;
          fcx.beginPath(); fcx.arc(ex, ey, 7, 0, Math.PI * 2); fcx.fill();
        } else {
          fcx.beginPath(); fcx.arc(ex, ey, 11, 0, Math.PI * 2); fcx.fill();
        }
      }
      // Mustache for Governor-General
      if (mustache) {
        fcx.lineWidth = 12;
        fcx.beginPath();
        fcx.moveTo(86, 152); fcx.quadraticCurveTo(108, 138, 128, 148);
        fcx.quadraticCurveTo(148, 138, 170, 152);
        fcx.stroke();
      }
      // Mouth
      fcx.lineWidth = 10;
      if (expr === 'shock') {
        fcx.fillStyle = '#8b1e24';
        fcx.beginPath(); fcx.ellipse(128, 174, 20, 24, 0, 0, Math.PI * 2); fcx.fill(); fcx.stroke();
        fcx.fillStyle = INK_CSS;
      } else if (mouthOpen > 0.22) {
        fcx.fillStyle = '#8b1e24';
        fcx.beginPath(); fcx.ellipse(128, 170, 18, 10 + 14 * mouthOpen, 0, 0, Math.PI * 2); fcx.fill(); fcx.stroke();
        fcx.fillStyle = INK_CSS;
      } else if (expr === 'happy' || expr === 'sly') {
        fcx.beginPath(); fcx.arc(128, 156, 24, 0.16 * Math.PI, 0.84 * Math.PI); fcx.stroke();
      } else if (expr === 'angry') {
        fcx.beginPath(); fcx.arc(128, 188, 22, 1.18 * Math.PI, 1.82 * Math.PI); fcx.stroke();
      } else if (expr === 'sleep') {
        fcx.beginPath(); fcx.arc(128, 170, 9, 0, Math.PI * 2); fcx.stroke();
      } else {
        fcx.beginPath(); fcx.moveTo(106, 170); fcx.lineTo(150, 170); fcx.stroke();
      }
      ftex.needsUpdate = true;
    }
    paintFace('happy', 0, 0);

    function pose(p = {}) {
      if (p.at) root.position.set(...p.at);
      if (p.yaw !== undefined) root.rotation.y = p.yaw;
      root.rotation.x = p.pitch ?? 0;
      root.rotation.z = p.lean ?? 0;
      body.position.y = 0.94 + (p.bob ?? 0);
      head.rotation.z = p.tilt ?? 0;
      head.rotation.y = p.headYaw ?? 0;
      const stride = p.stride ?? 0;
      legL.rotation.x = stride;
      legR.rotation.x = -stride;
      if (p.crossedArms) {
        armL.rotation.set(-0.45, 0, 0.65);
        armR.rotation.set(-0.45, 0, -0.65);
      } else {
        armL.rotation.set(p.armLX ?? -stride * 0.7, 0, p.armLZ ?? 0.22);
        armR.rotation.set(p.armRX ?? stride * 0.7, 0, p.armRZ ?? -0.22);
      }
      paintFace(p.expr ?? 'happy', p.blink ?? 0, p.mouth ?? 0);
    }
    return { root, body, head, armL, armR, legL, legR, shadow, pose };
  }

  // ── 7. ACTION-VERB CHOREOGRAPHY ENGINE ──
  function walkTo(t, start, end, fromX, toX, opts = {}) {
    const dur = Math.max(1e-4, end - start);
    const u = smootherstep((t - start) / dur);
    const moving = t > start && t < end;
    const freq = opts.freq ?? 13.5;
    const bob = moving ? Math.abs(Math.sin((t - start) * freq)) * (opts.bobAmp ?? 0.065) : 0;
    const stride = moving ? Math.sin((t - start) * freq) * (opts.strideAmp ?? 0.55) : 0;
    return { x: mix(fromX, toX, u), bob, stride, moving };
  }
  function actionPunch(t, hitTime, dir = 1, opts = {}) {
    const ant = opts.anticipation ?? 0.16, str = opts.strike ?? 0.08, hold = opts.hitStop ?? 0.05;
    const rec = opts.recoil ?? 0.30, rcv = opts.recover ?? 0.24, kb = opts.knockback ?? 0.44;
    const t0 = hitTime - ant - str, tWind = hitTime - str, tEndHold = hitTime + hold;
    const tPeakRec = tEndHold + rec * 0.45, tDone = tEndHold + rec + rcv;
    let aDx = 0, aLean = 0, aArmX = 0, tDx = 0, tLean = 0, tTilt = 0, impact = 0, shakeAmp = 0;
    if (t >= t0 && t < tWind) {
      const u = smootherstep((t - t0) / ant);
      aDx = -0.14 * dir * u; aLean = -0.16 * dir * u; aArmX = -0.45 * u;
    } else if (t >= tWind && t < hitTime) {
      const u = 1 - Math.pow(2, -10 * clamp((t - tWind) / str));
      aDx = mix(-0.14, 0.26, u) * dir; aLean = mix(-0.16, 0.22, u) * dir; aArmX = mix(-0.45, -1.55, u);
    } else if (t >= hitTime && t < tEndHold) {
      aDx = 0.26 * dir; aLean = 0.22 * dir; aArmX = -1.55;
      tDx = 0.16 * dir; tLean = 0.22 * dir; tTilt = 0.26 * dir; impact = 1; shakeAmp = 0.18;
    } else if (t >= tEndHold && t < tDone) {
      const uA = smootherstep((t - tEndHold) / (rec + rcv));
      aDx = mix(0.26, 0, uA) * dir; aLean = mix(0.22, 0, uA) * dir; aArmX = mix(-1.55, -0.6, uA);
      if (t < tPeakRec) {
        const uR = smootherstep((t - tEndHold) / (tPeakRec - tEndHold));
        tDx = mix(0.16, kb, uR) * dir; tLean = mix(0.22, 0.28, uR) * dir; tTilt = mix(0.26, 0.34, uR) * dir;
        impact = Math.max(0, 1 - uR * 1.4); shakeAmp = 0.13 * (1 - uR);
      } else {
        const uB = smootherstep((t - tPeakRec) / (tDone - tPeakRec));
        tDx = mix(kb, kb * 0.68, uB) * dir; tLean = mix(0.28, 0, uB) * dir; tTilt = mix(0.34, 0, uB) * dir;
      }
    } else if (t >= tDone) {
      tDx = kb * 0.68 * dir;
    }
    return { aDx, aLean, aArmX, tDx, tLean, tTilt, impact, shakeAmp };
  }
  function actionPull(t, start, end, dir = 1, opts = {}) {
    const dur = Math.max(0.2, end - start), u = clamp((t - start) / dur);
    const reach = u < 0.25 ? smootherstep(u / 0.25) : 1;
    const tug = (u >= 0.25 && u < 0.88) ? (0.5 + 0.5 * Math.sin((u - 0.25) * Math.PI * 4)) : 0;
    const pullAmt = u >= 0.25 ? smootherstep((u - 0.25) / 0.65) * (opts.dist ?? 0.65) : 0;
    return { dx: pullAmt * dir, lean: u < 0.25 ? -0.14 * dir * reach : (0.20 + 0.08 * tug) * dir, tug, u };
  }
  function actionHandOver(t, start, end, fromPos, toPos) {
    const dur = Math.max(0.2, end - start), u = clamp((t - start) / dur);
    const mid = [
      (fromPos[0] + toPos[0]) * 0.5,
      Math.max(fromPos[1], toPos[1]) + 0.22,
      (fromPos[2] + toPos[2]) * 0.5
    ];
    const p = u < 0.5
      ? [mix(fromPos[0], mid[0], smootherstep(u * 2)), mix(fromPos[1], mid[1], smootherstep(u * 2)), mix(fromPos[2], mid[2], smootherstep(u * 2))]
      : [mix(mid[0], toPos[0], smootherstep((u - 0.5) * 2)), mix(mid[1], toPos[1], smootherstep((u - 0.5) * 2)), mix(mid[2], toPos[2], smootherstep((u - 0.5) * 2))];
    const extG = u < 0.5 ? smootherstep(u * 2) : smootherstep((1 - u) * 2);
    const extR = u < 0.35 ? 0 : (u < 0.65 ? smootherstep((u - 0.35) / 0.30) : smootherstep((1 - u) / 0.35));
    return { pos: p, extG, extR, transferred: u >= 0.5 };
  }

  // ── 8. COMIC SPEECH BUBBLES, CALLOUT ARROWS & HEADLINE PROP ──
  function buildSpeechBubble(parent, text, opts = {}) {
    const { bg = '#fffdf7', fg = '#14121b', tailSide = 'left', widthM = 1.65 } = opts;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 240;
    const cx = cv.getContext('2d');
    cx.clearRect(0, 0, 512, 240);
    // Bubble body
    cx.fillStyle = bg; cx.strokeStyle = INK_CSS; cx.lineWidth = 14;
    cx.beginPath(); cx.roundRect(18, 18, 476, 152, 42); cx.fill(); cx.stroke();
    // Tail
    const tx = tailSide === 'left' ? 120 : (tailSide === 'right' ? 392 : 256);
    cx.beginPath();
    cx.moveTo(tx - 24, 162); cx.lineTo(tx + (tailSide === 'left' ? -34 : 34), 224); cx.lineTo(tx + 24, 162);
    cx.closePath(); cx.fill(); cx.stroke();
    // Cover seam
    cx.fillStyle = bg; cx.fillRect(tx - 26, 150, 52, 20);
    // Text
    cx.fillStyle = fg; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const lines = text.split('\n');
    const fs = lines.length > 1 ? 42 : (text.length > 16 ? 40 : 50);
    cx.font = `900 ${fs}px "Arial Black", Impact, sans-serif`;
    lines.forEach((ln, i) => {
      const y = 94 + (i - (lines.length - 1) * 0.5) * (fs + 8);
      cx.fillText(ln, 256, y, 430);
    });
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
    sp.scale.set(widthM, widthM * (240 / 512), 1);
    const grp = new T.Group(); grp.add(sp);
    parent.add(grp);
    return grp;
  }

  function buildCalloutArrow(parent, label, opts = {}) {
    const { bg = '#ffe135', fg = '#14121b', arrowDir = 'down', widthM = 1.75 } = opts;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const cx = cv.getContext('2d');
    cx.clearRect(0, 0, 512, 256);
    // Pill badge
    cx.fillStyle = bg; cx.strokeStyle = INK_CSS; cx.lineWidth = 14;
    cx.beginPath(); cx.roundRect(28, 16, 456, 128, 28); cx.fill(); cx.stroke();
    cx.fillStyle = fg; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '900 54px "Arial Black", Impact, sans-serif';
    cx.fillText(label, 256, 82, 415);
    // Bold outlined arrow
    cx.fillStyle = bg; cx.strokeStyle = INK_CSS; cx.lineWidth = 12;
    cx.beginPath();
    if (arrowDir === 'down') {
      cx.moveTo(230, 144); cx.lineTo(282, 144); cx.lineTo(282, 192);
      cx.lineTo(320, 192); cx.lineTo(256, 246); cx.lineTo(192, 192); cx.lineTo(230, 192);
    } else {
      cx.moveTo(156, 184); cx.lineTo(310, 184); cx.lineTo(310, 158);
      cx.lineTo(384, 206); cx.lineTo(310, 250); cx.lineTo(310, 226); cx.lineTo(156, 226);
    }
    cx.closePath(); cx.fill(); cx.stroke();
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true }));
    sp.scale.set(widthM, widthM * 0.5, 1);
    const grp = new T.Group(); grp.add(sp);
    parent.add(grp);
    return grp;
  }

  function buildHeadlineProp(parent, masthead, headline, subline) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 640;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#f5ebd1'; cx.fillRect(0, 0, 512, 640);
    cx.strokeStyle = INK_CSS; cx.lineWidth = 14; cx.strokeRect(10, 10, 492, 620);
    cx.fillStyle = '#1d1a26'; cx.fillRect(28, 28, 456, 72);
    cx.fillStyle = '#f5ebd1'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '900 32px Georgia, serif';
    cx.fillText(masthead, 256, 65, 430);
    cx.fillStyle = '#c62828';
    cx.font = '900 62px "Arial Black", Impact, sans-serif';
    const lines = headline.split('\n');
    lines.forEach((ln, i) => cx.fillText(ln, 256, 175 + i * 68, 440));
    cx.fillStyle = '#1d1a26';
    cx.font = '700 30px Georgia, serif';
    cx.fillText(subline, 256, 330, 430);
    // Decorative columns
    cx.fillStyle = '#d4c39c'; cx.fillRect(36, 370, 205, 220);
    cx.strokeStyle = '#1d1a26'; cx.lineWidth = 4; cx.strokeRect(36, 370, 205, 220);
    cx.fillStyle = '#2d2838';
    for (let i = 0; i < 9; i++) cx.fillRect(262, 376 + i * 24, 210, 10);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    const mesh = inked(new T.Mesh(
      new T.BoxGeometry(1.55, 1.95, 0.05),
      [stdMat(0xd9caa4), stdMat(0xd9caa4), stdMat(0xd9caa4), stdMat(0xd9caa4),
       new T.MeshStandardMaterial({ map: tex, roughness: 0.8 }), stdMat(0xd9caa4)]
    ));
    parent.add(mesh);
    return mesh;
  }

  function makeSignMesh(w, h, bg, fg, title, subtitle = '') {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
    const cx = cv.getContext('2d');
    cx.fillStyle = bg; cx.fillRect(0, 0, 512, 256);
    cx.strokeStyle = INK_CSS; cx.lineWidth = 14; cx.strokeRect(10, 10, 492, 236);
    cx.fillStyle = fg; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '900 54px "Arial Black", Impact, sans-serif';
    cx.fillText(title, 256, subtitle ? 96 : 128, 455);
    if (subtitle) {
      cx.font = '700 36px "Arial Black", sans-serif';
      cx.fillText(subtitle, 256, 174, 455);
    }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    return inked(new T.Mesh(
      new T.BoxGeometry(w, h, 0.06),
      [stdMat(0x5c3820), stdMat(0x5c3820), stdMat(0x5c3820), stdMat(0x5c3820),
       new T.MeshStandardMaterial({ map: tex, roughness: 0.72 }), stdMat(0x5c3820)]
    ));
  }

  // Reusable Rice Sack ("BIGAS") prop
  const burlapTex = makePaintedTex('#dcc394', '#efe0be', 'burlap', 303, 2, 2);
  function makeRiceSack(parent, label = 'BIGAS') {
    const g = new T.Group();
    const sack = hullOutline(new T.Mesh(
      new T.CapsuleGeometry(0.28, 0.34, 8, 14),
      stdMat(0xe5cfa1, { map: burlapTex, roughness: 0.9 })
    ), 1.055);
    sack.scale.set(1.05, 1.0, 0.78);
    sack.position.y = 0.42;
    g.add(sack);
    // Tied top ears
    const knot = hullOutline(new T.Mesh(new T.CylinderGeometry(0.10, 0.14, 0.12, 10), stdMat(0x8c5523)), 1.08);
    knot.position.y = 0.85; g.add(knot);
    // BIGAS label patch (+6mm offset)
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#c8342b'; cx.fillRect(8, 12, 240, 104);
    cx.strokeStyle = INK_CSS; cx.lineWidth = 10; cx.strokeRect(8, 12, 240, 104);
    cx.fillStyle = '#fff9eb'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.font = '900 58px "Arial Black", sans-serif';
    cx.fillText(label, 128, 66, 216);
    const ltex = new T.CanvasTexture(cv); ltex.colorSpace = T.SRGBColorSpace;
    const patch = new T.Mesh(new T.PlaneGeometry(0.38, 0.19), new T.MeshBasicMaterial({ map: ltex }));
    patch.position.set(0, 0.44, 0.245); g.add(patch);
    parent.add(g);
    return g;
  }

  // Reusable Tree & Cart builders
  const swayMeshes = [];
  function buildTree(parent, pos, scale = 1.0, leafHex = 0x4ca644) {
    const g = new T.Group(); g.position.set(...pos); g.scale.setScalar(scale);
    const trunk = hullOutline(new T.Mesh(new T.CylinderGeometry(0.14, 0.24, 2.2, 8), stdMat(0x6e472b, { roughness: 0.9 })), 1.06);
    trunk.position.y = 1.1; g.add(trunk);
    const crown = new T.Group(); crown.position.y = 2.4; g.add(crown);
    const lMat = toonMat(leafHex);
    [[0, 0.2, 0, 0.95], [-0.55, -0.1, 0.22, 0.65], [0.55, -0.05, -0.18, 0.68], [0.1, 0.65, 0.15, 0.62]].forEach(([x, y, z, r]) => {
      const p = hullOutline(new T.Mesh(new T.IcosahedronGeometry(r, 1), lMat), 1.05);
      p.position.set(x, y, z); crown.add(p);
    });
    swayMeshes.push({ obj: crown, phase: pos[0] * 0.7 + pos[2] * 0.5, amp: 0.045 });
    parent.add(g);
    return g;
  }

  function buildCart(parent, pos) {
    const g = new T.Group(); g.position.set(...pos);
    const wood = stdMat(0x8e5637, { roughness: 0.85 });
    const bed = inked(new T.Mesh(new T.BoxGeometry(2.1, 0.20, 1.25), wood));
    bed.position.y = 0.78; g.add(bed);
    for (const sz of [-0.58, 0.58]) {
      const rail = inked(new T.Mesh(new T.BoxGeometry(2.1, 0.34, 0.08), wood));
      rail.position.set(0, 1.02, sz); g.add(rail);
    }
    for (const wz of [-0.70, 0.70]) {
      const wg = new T.Group(); wg.position.set(0, 0.68, wz);
      wg.add(inked(new T.Mesh(new T.TorusGeometry(0.66, 0.07, 8, 16), stdMat(0x5b351e))));
      for (let i = 0; i < 6; i++) {
        const sp = inked(new T.Mesh(new T.BoxGeometry(0.055, 1.24, 0.045), stdMat(0xd99b38)));
        sp.rotation.z = (i * Math.PI) / 6; wg.add(sp);
      }
      g.add(wg);
    }
    // Handles
    for (const hz of [-0.42, 0.42]) {
      const h = inked(new T.Mesh(new T.BoxGeometry(1.1, 0.08, 0.08), wood));
      h.position.set(1.5, 0.84, hz); g.add(h);
    }
    parent.add(g);
    return g;
  }

  // ── 9. WORLD GROUND, HORIZON SKYLINE & DRIFTING CLOUDS ──
  const cobbleTex = makePaintedTex('#b6a58e', '#cfc0aa', 'cobble', 404, 18, 12);
  const ground = new T.Mesh(new T.PlaneGeometry(140, 120), stdMat(0xbba992, { map: cobbleTex, roughness: 0.92 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Far horizon Intramuros Manila silhouette + hills
  const horizonGroup = new T.Group();
  scene.add(horizonGroup);
  const hillMat = toonMat(0x7fb58e);
  [[-24, 0, -44, 16, 6], [6, 0, -48, 22, 8], [34, 0, -45, 18, 7]].forEach(([x, y, z, rx, ry]) => {
    const h = new T.Mesh(new T.SphereGeometry(1, 16, 10), hillMat);
    h.scale.set(rx, ry, 7); h.position.set(x, y, z); horizonGroup.add(h);
  });
  // Distant Intramuros church dome & bell tower
  const churchMat = toonMat(0xd8cbb2);
  const cBody = hullOutline(new T.Mesh(new T.BoxGeometry(6.5, 4.2, 4.0), churchMat), 1.03);
  cBody.position.set(-14, 2.1, -38); horizonGroup.add(cBody);
  const cDome = hullOutline(new T.Mesh(new T.SphereGeometry(2.0, 14, 10), toonMat(0xc46b4b)), 1.03);
  cDome.position.set(-14, 4.4, -38); horizonGroup.add(cDome);
  const cTower = hullOutline(new T.Mesh(new T.BoxGeometry(1.8, 7.6, 1.8), churchMat), 1.03);
  cTower.position.set(-9.8, 3.8, -38); horizonGroup.add(cTower);

  // Drifting 3D clouds
  const clouds = [];
  const cloudMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  for (let i = 0; i < 9; i++) {
    const cg = new T.Group();
    const s = (i * 1.6180339887) % 1;
    const baseX = -32 + i * 9.5;
    cg.position.set(baseX, 11 + s * 5, -24 - (i % 3) * 8);
    for (let p = 0; p < 3; p++) {
      const puff = new T.Mesh(new T.SphereGeometry(1.1 + (p === 1 ? 0.45 : 0), 10, 8), cloudMat);
      puff.position.set((p - 1) * 1.15, p === 1 ? 0.35 : 0, 0);
      puff.scale.set(1.2, 0.72, 0.85);
      cg.add(puff);
    }
    scene.add(cg);
    clouds.push({ obj: cg, baseX, speed: 0.32 + (i % 3) * 0.12 });
  }

  // ── 10. ZONE 1: 1844 MANILA STREET & ALING ROSA'S TINDAHAN (x = -10..+8, z = -6..+6) ──
  const zone1 = new T.Group(); scene.add(zone1);
  const plasterTex = makePaintedTex('#f2dfc0', '#fff4dc', 'plaster', 501, 2, 2);
  const woodTex = makePaintedTex('#8f5736', '#b1734a', 'wood', 502, 2, 2);
  const tileRoofTex = makePaintedTex('#b84534', '#d8624d', 'tile', 503, 4, 2);

  // Raised sidewalk slab (+1 cm lift for zero z-fighting)
  const sidewalk = inked(new T.Mesh(new T.BoxGeometry(18, 0.16, 4.4), stdMat(0xd5c4a8, { roughness: 0.88 })));
  sidewalk.position.set(-1, 0.08, -2.5); zone1.add(sidewalk);

  // Bahay-na-bato Storefront (Aling Rosa's Tindahan)
  const storeBack = inked(new T.Mesh(new T.BoxGeometry(7.2, 4.4, 3.2), stdMat(0xf2dfc0, { map: plasterTex })));
  storeBack.position.set(0.2, 2.21, -3.9); zone1.add(storeBack);
  // Dark wooden upper story trim
  const upperBand = inked(new T.Mesh(new T.BoxGeometry(7.36, 1.5, 3.36), stdMat(0x6b3e26, { map: woodTex })));
  upperBand.position.set(0.2, 3.65, -3.9); zone1.add(upperBand);
  // Capiz windows (+2 cm offset)
  for (const wx of [-1.7, 0.2, 2.1]) {
    const wf = inked(new T.Mesh(new T.BoxGeometry(1.15, 0.95, 0.08), stdMat(0x4a2a18)));
    wf.position.set(wx, 3.65, -2.20); zone1.add(wf);
    const pane = new T.Mesh(new T.PlaneGeometry(0.95, 0.78), stdMat(0xf7f2d4, { emissive: 0xffe4a0, emissiveIntensity: 0.18 }));
    pane.position.set(wx, 3.65, -2.15); zone1.add(pane);
  }
  // Pitched red clay roof
  const roof = inked(new T.Mesh(new T.ConeGeometry(5.6, 2.1, 4), stdMat(0xb84534, { map: tileRoofTex })));
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.05, 1.0, 0.72);
  roof.position.set(0.2, 5.45, -3.9); zone1.add(roof);

  // Striped red/cream awning over counter
  const awning = inked(new T.Mesh(new T.BoxGeometry(5.8, 0.12, 1.9), stdMat(0xcf3b2e)));
  awning.position.set(0.2, 2.82, -1.65); awning.rotation.x = 0.28; zone1.add(awning);
  for (const ax of [-2.4, 2.25]) {
    const post = inked(new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.7, 8), stdMat(0x5c3620)));
    post.position.set(ax, 1.36, -0.95); zone1.add(post);
  }

  // Store signboard (+2cm clear of awning)
  const storeSign = makeSignMesh(3.8, 0.82, '#fff5db', '#9a1f1b', 'TINDAHAN NI ALING ROSA', 'BIGAS • ASIN • ASUKAL');
  storeSign.position.set(0.2, 3.12, -0.78); zone1.add(storeSign);

  // 0.90m Wooden Shop Counter (Aling Rosa stands behind at z = -1.65 -> true depth occlusion!)
  const counter = inked(new T.Mesh(new T.BoxGeometry(4.4, 0.92, 0.72), stdMat(0x8c5534, { map: woodTex })));
  counter.position.set(0.2, 0.62, -1.02); zone1.add(counter);
  const counterTop = inked(new T.Mesh(new T.BoxGeometry(4.56, 0.08, 0.84), stdMat(0xb87b4b)));
  counterTop.position.set(0.2, 1.11, -1.02); zone1.add(counterTop);

  // Props on counter: weighing scale, LISTAHAN ledger, feather quill
  const scaleBase = inked(new T.Mesh(new T.CylinderGeometry(0.18, 0.24, 0.18, 12), stdMat(0xc49a3a, { metalness: 0.35 })));
  scaleBase.position.set(-1.35, 1.24, -1.02); zone1.add(scaleBase);
  const scalePan = inked(new T.Mesh(new T.CylinderGeometry(0.24, 0.18, 0.06, 12), stdMat(0xe6be5c, { metalness: 0.35 })));
  scalePan.position.set(-1.35, 1.38, -1.02); zone1.add(scalePan);

  const ledgerGroup = new T.Group();
  const ledgerBook = inked(new T.Mesh(new T.BoxGeometry(0.56, 0.05, 0.42), stdMat(0xf7ecd2)));
  ledgerGroup.add(ledgerBook);
  const ledgerSpine = inked(new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.44), stdMat(0x8e2420)));
  ledgerGroup.add(ledgerSpine);
  ledgerGroup.position.set(0.45, 1.18, -0.96);
  zone1.add(ledgerGroup);

  const quill = inked(new T.Mesh(new T.ConeGeometry(0.04, 0.38, 6), stdMat(0xfffaf0)));
  quill.position.set(0.85, 1.34, -0.98); quill.rotation.z = -0.35; zone1.add(quill);

  // Stacked BIGAS Rice Sacks beside store + Hero Rice Sack that transfers!
  [[-2.5, 0.16, -1.85, 0.1], [-1.95, 0.16, -1.95, -0.15], [-2.2, 0.72, -1.90, 0.08], [2.4, 0.16, -1.8, -0.2], [2.95, 0.16, -1.9, 0.12]].forEach(([x, y, z, r]) => {
    const s = makeRiceSack(zone1);
    s.position.set(x, y, z); s.rotation.y = r;
  });
  const heroSack = makeRiceSack(zone1, 'BIGAS');
  heroSack.position.set(1.1, 1.15, -1.02);
  heroSack.scale.setScalar(0.86);

  // Wall Calendar on Tindahan Front (DEC 30 -> DEC 31 -> JAN 1 dynamic canvas)
  const cal1Cv = document.createElement('canvas'); cal1Cv.width = 256; cal1Cv.height = 320;
  const cal1Cx = cal1Cv.getContext('2d');
  const cal1Tex = new T.CanvasTexture(cal1Cv); cal1Tex.colorSpace = T.SRGBColorSpace;
  let lastCal1State = '';
  function paintCal1(month, dayNum, weekday, highlight = '#c8342b') {
    const k = `${month}_${dayNum}_${weekday}_${highlight}`;
    if (k === lastCal1State) return;
    lastCal1State = k;
    cal1Cx.fillStyle = '#fffaf0'; cal1Cx.fillRect(0, 0, 256, 320);
    cal1Cx.fillStyle = highlight; cal1Cx.fillRect(0, 0, 256, 78);
    cal1Cx.strokeStyle = INK_CSS; cal1Cx.lineWidth = 12; cal1Cx.strokeRect(6, 6, 244, 308);
    cal1Cx.fillStyle = '#ffffff'; cal1Cx.textAlign = 'center'; cal1Cx.textBaseline = 'middle';
    cal1Cx.font = '900 32px "Arial Black", sans-serif';
    cal1Cx.fillText(month, 128, 42, 224);
    cal1Cx.fillStyle = INK_CSS;
    cal1Cx.font = '900 124px "Arial Black", sans-serif';
    cal1Cx.fillText(dayNum, 128, 178);
    cal1Cx.fillStyle = highlight;
    cal1Cx.font = '900 34px "Arial Black", sans-serif';
    cal1Cx.fillText(weekday, 128, 276, 224);
    cal1Tex.needsUpdate = true;
  }
  paintCal1('DISYEMBRE 1844', '31', 'MARTES');
  const wallCal1 = inked(new T.Mesh(
    new T.BoxGeometry(0.86, 1.08, 0.05),
    [stdMat(0x5c3620), stdMat(0x5c3620), stdMat(0x5c3620), stdMat(0x5c3620),
     new T.MeshStandardMaterial({ map: cal1Tex, roughness: 0.65 }), stdMat(0x5c3620)]
  ));
  wallCal1.position.set(3.15, 2.02, -2.24); zone1.add(wallCal1);

  // Neighboring bahay-na-bato + wooden cart + clay tapayan jars + wooden crates + street lanterns + trees + foreground DOF prop
  const neighborHouse = inked(new T.Mesh(new T.BoxGeometry(5.2, 4.0, 3.2), stdMat(0xe8cfa8, { map: plasterTex })));
  neighborHouse.position.set(-6.8, 2.01, -4.0); zone1.add(neighborHouse);
  const neighborRoof = inked(new T.Mesh(new T.ConeGeometry(4.2, 1.8, 4), stdMat(0x8e3a2b)));
  neighborRoof.rotation.y = Math.PI / 4; neighborRoof.position.set(-6.8, 4.9, -4.0); zone1.add(neighborRoof);

  buildCart(zone1, [-4.8, 0.01, 0.8]);
  buildTree(zone1, [-9.2, 0.01, -2.2], 1.15, 0x4ca644);
  buildTree(zone1, [5.8, 0.01, -2.8], 1.05, 0x3d943c);
  buildTree(zone1, [7.8, 0.01, -5.2], 1.25, 0x55b04a);

  // Clay water jars (tapayan) & wooden crates
  [[-3.4, 0.42, -1.6], [3.6, 0.42, -1.5]].forEach(([x, y, z]) => {
    const jar = hullOutline(new T.Mesh(new T.SphereGeometry(0.32, 12, 10), stdMat(0x9e5034, { roughness: 0.72 })), 1.06);
    jar.scale.set(1, 1.25, 1); jar.position.set(x, y, z); zone1.add(jar);
  });
  [[4.5, 0.35, -1.2], [4.5, 0.95, -1.25]].forEach(([x, y, z]) => {
    const cr = inked(new T.Mesh(new T.BoxGeometry(0.72, 0.62, 0.68), stdMat(0x9a643d, { map: woodTex })));
    cr.position.set(x, y, z); zone1.add(cr);
  });

  // Vintage street lamp posts
  [[-3.9, -0.6], [4.2, -0.6]].forEach(([lx, lz]) => {
    const pole = inked(new T.Mesh(new T.CylinderGeometry(0.06, 0.09, 3.2, 8), stdMat(0x2d2b38, { metalness: 0.3 })));
    pole.position.set(lx, 1.61, lz); zone1.add(pole);
    glowLamp(zone1, [lx, 3.3, lz], { color: 0xffd578, intensity: 1.1, distance: 7, radius: 0.16 });
  });

  // Foreground DOF framing prop (wooden crate & lantern near lens in Zone 1)
  const fgCrate1 = inked(new T.Mesh(new T.BoxGeometry(0.78, 0.82, 0.78), stdMat(0x7c4a2b, { map: woodTex })));
  fgCrate1.position.set(-2.35, 0.42, 3.8); fgCrate1.rotation.y = 0.25; zone1.add(fgCrate1);

  // Zone 1 Newspaper Prop (Gazeta de Manila)
  const gazetaProp = buildHeadlineProp(zone1, 'GAZETA DE MANILA • 1844', 'BAGONG TAON\nNA AGAD!', 'Disyembre 31, Binura!');
  gazetaProp.position.set(0.3, 2.35, 0.35);
  gazetaProp.scale.setScalar(0.0001);

  // ── 11. ZONE 2: PEDRO'S 1844 WOODEN HOUSE (Bedroom + Kitchen, x = +16..+30, z = -6..+6) ──
  const zone2 = new T.Group(); scene.add(zone2);
  const Z2X = 22.0;
  const floor2 = inked(new T.Mesh(new T.BoxGeometry(13.5, 0.14, 10.5), stdMat(0x8c5a37, { map: woodTex })));
  floor2.position.set(Z2X, 0.07, -0.5); zone2.add(floor2);

  // Back wall + left wall + wainscoting trim
  const backWall2 = inked(new T.Mesh(new T.BoxGeometry(13.5, 5.2, 0.28), stdMat(0xe5cfa8, { map: plasterTex })));
  backWall2.position.set(Z2X, 2.68, -4.6); zone2.add(backWall2);
  const wainscot2 = inked(new T.Mesh(new T.BoxGeometry(13.4, 1.25, 0.08), stdMat(0x5b351e, { map: woodTex })));
  wainscot2.position.set(Z2X, 0.78, -4.42); zone2.add(wainscot2);

  // Capiz Bedroom Window (+2cm from wall) + animated moonlight/sunrise shaft
  const win2Frame = inked(new T.Mesh(new T.BoxGeometry(1.9, 1.5, 0.12), stdMat(0x4a2a18)));
  win2Frame.position.set(Z2X - 2.6, 2.55, -4.42); zone2.add(win2Frame);
  const win2Glass = new T.Mesh(new T.PlaneGeometry(1.65, 1.28), stdMat(0x9bd6ff, { emissive: 0xffe8a6, emissiveIntensity: 0.45 }));
  win2Glass.position.set(Z2X - 2.6, 2.55, -4.34); zone2.add(win2Glass);
  const win2Shaft = lightShaft(zone2, [Z2X - 2.6, 2.55, -4.2], [Z2X - 2.0, 0.15, -1.2], { color: 0xfff0b0, opacity: 0.24 });

  // Bamboo Papag Bed + woven banig mat + pillow (Left side of Zone 2)
  const bedFrame = inked(new T.Mesh(new T.BoxGeometry(2.35, 0.46, 1.35), stdMat(0x8e5637, { map: woodTex })));
  bedFrame.position.set(Z2X - 2.6, 0.37, -2.5); zone2.add(bedFrame);
  const banig = inked(new T.Mesh(new T.BoxGeometry(2.22, 0.08, 1.22), stdMat(0xd9b86c)));
  banig.position.set(Z2X - 2.6, 0.64, -2.5); zone2.add(banig);
  const pillow = hullOutline(new T.Mesh(new T.BoxGeometry(0.54, 0.18, 0.78), toonMat(0xfff9f0)), 1.06);
  pillow.position.set(Z2X - 3.35, 0.76, -2.5); zone2.add(pillow);

  // Kitchen Area (Center-Right of Zone 2): Clay Stove (Kalan), Kaldero Pot + Rising Steam, Dining Table + Bowl + Spoon + Rice Sack
  const kalan = inked(new T.Mesh(new T.BoxGeometry(1.45, 0.92, 0.95), stdMat(0x9e5034, { roughness: 0.9 })));
  kalan.position.set(Z2X + 0.5, 0.60, -3.55); zone2.add(kalan);
  const kaldero = hullOutline(new T.Mesh(new T.CylinderGeometry(0.32, 0.28, 0.36, 14), stdMat(0x404450, { metalness: 0.4 })), 1.06);
  kaldero.position.set(Z2X + 0.5, 1.22, -3.55); zone2.add(kaldero);
  const riceSteam = makeSteam(zone2, [Z2X + 0.5, 1.44, -3.55], 8);

  const tableTop = inked(new T.Mesh(new T.BoxGeometry(1.9, 0.10, 1.2), stdMat(0x8c5534, { map: woodTex })));
  tableTop.position.set(Z2X + 0.7, 0.98, -1.15); zone2.add(tableTop);
  for (const [tx, tz] of [[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]]) {
    const leg = inked(new T.Mesh(new T.BoxGeometry(0.10, 0.86, 0.10), stdMat(0x5c3620)));
    leg.position.set(Z2X + 0.7 + tx, 0.52, -1.15 + tz); zone2.add(leg);
  }
  // Steaming rice bowl + spoon on table
  const riceBowl = hullOutline(new T.Mesh(new T.CylinderGeometry(0.20, 0.12, 0.16, 12), toonMat(0x3a6ea5)), 1.08);
  riceBowl.position.set(Z2X + 0.55, 1.11, -1.12); zone2.add(riceBowl);
  const riceMound = hullOutline(new T.Mesh(new T.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), toonMat(0xffffff)), 1.06);
  riceMound.position.set(Z2X + 0.55, 1.17, -1.12); zone2.add(riceMound);
  const tableSteam = makeSteam(zone2, [Z2X + 0.55, 1.32, -1.12], 5);

  const spoonGroup = new T.Group();
  const spoonHandle = inked(new T.Mesh(new T.BoxGeometry(0.28, 0.03, 0.04), stdMat(0xd8dde6, { metalness: 0.5 })));
  spoonGroup.add(spoonHandle);
  const spoonScoop = hullOutline(new T.Mesh(new T.SphereGeometry(0.06, 10, 8), toonMat(0xffffff)), 1.1);
  spoonScoop.position.set(-0.14, 0.03, 0); spoonGroup.add(spoonScoop);
  spoonGroup.position.set(Z2X + 0.55, 1.24, -1.05);
  zone2.add(spoonGroup);

  const pedroHouseSack = makeRiceSack(zone2, 'BIGAS');
  pedroHouseSack.position.set(Z2X - 0.55, 0.14, -1.4);

  // Kitchen Hanging Shelf + Pots + Wall Calendar
  const shelf2 = inked(new T.Mesh(new T.BoxGeometry(2.4, 0.10, 0.36), stdMat(0x6b3e26)));
  shelf2.position.set(Z2X + 0.6, 2.35, -4.28); zone2.add(shelf2);
  const cal2 = makeSignMesh(0.75, 0.92, '#fffaf0', '#c8342b', 'ENE 1', '1845');
  cal2.position.set(Z2X + 2.35, 2.25, -4.42); zone2.add(cal2);
  const houseLamp = glowLamp(zone2, [Z2X + 0.5, 3.35, -1.5], { color: 0xffcf70, intensity: 1.6, distance: 10, radius: 0.18 });

  // Hinged Wooden Entrance Door (Right side of Zone 2 — swings open physically for Aling Rosa!)
  const doorFrame = inked(new T.Mesh(new T.BoxGeometry(0.24, 2.55, 1.48), stdMat(0x4a2a18)));
  doorFrame.position.set(Z2X + 3.85, 1.42, -1.15); zone2.add(doorFrame);
  const doorPivot = new T.Group();
  doorPivot.position.set(Z2X + 3.85, 0.14, -1.80);
  zone2.add(doorPivot);
  const doorLeaf = inked(new T.Mesh(new T.BoxGeometry(0.14, 2.38, 1.28), stdMat(0x7c4828, { map: woodTex })));
  doorLeaf.position.set(0, 1.19, 0.64); doorPivot.add(doorLeaf);
  const doorKnob = hullOutline(new T.Mesh(new T.SphereGeometry(0.07, 10, 8), stdMat(0xf4c430, { metalness: 0.5 })), 1.14);
  doorKnob.position.set(-0.10, 1.12, 1.08); doorPivot.add(doorKnob);

  // Foreground DOF wooden post in Zone 2
  const fgPost2 = inked(new T.Mesh(new T.BoxGeometry(0.28, 3.6, 0.28), stdMat(0x5b351e, { map: woodTex })));
  fgPost2.position.set(Z2X - 1.65, 1.8, 2.6); zone2.add(fgPost2);

  // ── 12. ZONE 3: GOVERNOR-GENERAL'S 1844 EXPLAINER STAGE (x = -2..+10, z = -26..-16) ──
  const zone3 = new T.Group(); scene.add(zone3);
  const Z3X = 4.0, Z3Z = -21.0;
  const colTileTex = makePaintedTex('#e7dcc4', '#f8f2e4', 'tile', 601, 6, 4);
  const floor3 = inked(new T.Mesh(new T.BoxGeometry(14, 0.14, 10), stdMat(0xe7dcc4, { map: colTileTex })));
  floor3.position.set(Z3X, 0.07, Z3Z); zone3.add(floor3);

  // Colonial Burgundy & Cream Arch Backdrop
  const backWall3 = inked(new T.Mesh(new T.BoxGeometry(13.8, 5.6, 0.30), stdMat(0xf4ead4, { map: plasterTex })));
  backWall3.position.set(Z3X, 2.87, Z3Z - 4.2); zone3.add(backWall3);
  const crestBanner = makeSignMesh(3.4, 0.85, '#7e1e24', '#ffd86b', 'GOBERNADOR-HENERAL', 'MAYNILA • 1844');
  crestBanner.position.set(Z3X, 4.45, Z3Z - 3.98); zone3.add(crestBanner);
  for (const px of [-4.6, 4.6]) {
    const col = inked(new T.Mesh(new T.CylinderGeometry(0.28, 0.32, 5.2, 12), stdMat(0xefe4cc)));
    col.position.set(Z3X + px, 2.67, Z3Z - 3.7); zone3.add(col);
    glowLamp(zone3, [Z3X + px, 3.85, Z3Z - 3.1], { color: 0xffd578, intensity: 1.3, distance: 9, radius: 0.17 });
  }

  // Mahogany Colonial Desk + Wax Stamp + Decree Scroll
  const govDesk = inked(new T.Mesh(new T.BoxGeometry(3.2, 0.96, 1.15), stdMat(0x5b2c1d, { map: woodTex })));
  govDesk.position.set(Z3X - 2.2, 0.62, Z3Z - 0.5); zone3.add(govDesk);
  const decreeScroll = inked(new T.Mesh(new T.BoxGeometry(0.95, 0.04, 0.68), stdMat(0xf9efd3)));
  decreeScroll.position.set(Z3X - 2.2, 1.13, -21.45); zone3.add(decreeScroll);
  const waxStamp = hullOutline(new T.Mesh(new T.CylinderGeometry(0.10, 0.14, 0.24, 10), stdMat(0xc62828)), 1.08);
  waxStamp.position.set(Z3X - 1.55, 1.24, -21.45); zone3.add(waxStamp);

  // Giant 3D 1844 Calendar Display (DEC 30 | DEC 31 [REMOVABLE + RED X] | JAN 1)
  const giantCalGroup = new T.Group();
  giantCalGroup.position.set(Z3X + 1.4, 2.25, Z3Z - 3.3);
  zone3.add(giantCalGroup);
  const calBoard = inked(new T.Mesh(new T.BoxGeometry(5.1, 2.55, 0.16), stdMat(0x4a2819)));
  giantCalGroup.add(calBoard);
  const calHeader = makeSignMesh(4.8, 0.52, '#a82323', '#fffaf0', 'KALENDARYO NG PILIPINAS • 1844');
  calHeader.position.set(0, 0.92, 0.12); giantCalGroup.add(calHeader);

  const tile30 = makeSignMesh(1.38, 1.48, '#fffaf0', '#14121b', 'DEC 30', 'LUNES');
  tile30.position.set(-1.58, -0.18, 0.13); giantCalGroup.add(tile30);
  const tile31 = makeSignMesh(1.38, 1.48, '#ffe66d', '#b71c1c', 'DEC 31', 'MARTES');
  tile31.position.set(0.0, -0.18, 0.15); giantCalGroup.add(tile31);
  const tileJan1 = makeSignMesh(1.38, 1.48, '#e8f5e9', '#1b5e20', 'ENE 1', 'MIYERKULES');
  tileJan1.position.set(1.58, -0.18, 0.13); giantCalGroup.add(tileJan1);

  // Giant Red X Slam Prop over DEC 31
  const redXGroup = new T.Group();
  redXGroup.position.set(0, -0.18, 0.44);
  const xMat = toonMat(0xe52424);
  const xBar1 = hullOutline(new T.Mesh(new T.BoxGeometry(1.45, 0.24, 0.12), xMat), 1.08);
  xBar1.rotation.z = Math.PI / 4;
  const xBar2 = hullOutline(new T.Mesh(new T.BoxGeometry(1.45, 0.24, 0.12), xMat), 1.08);
  xBar2.rotation.z = -Math.PI / 4;
  redXGroup.add(xBar1, xBar2);
  redXGroup.scale.setScalar(0.0001);
  giantCalGroup.add(redXGroup);

  // 3D Asia-Philippines Date Line Map Table (Right side of Zone 3)
  const mapTable = inked(new T.Mesh(new T.BoxGeometry(3.2, 0.92, 2.0), stdMat(0x5b351e, { map: woodTex })));
  mapTable.position.set(Z3X + 2.4, 0.60, Z3Z + 0.55); zone3.add(mapTable);
  const mapCv = document.createElement('canvas'); mapCv.width = 512; mapCv.height = 320;
  const mcx = mapCv.getContext('2d');
  mcx.fillStyle = '#6ec2eb'; mcx.fillRect(0, 0, 512, 320);
  // Asia landmass
  mcx.fillStyle = '#8ec96b'; mcx.strokeStyle = INK_CSS; mcx.lineWidth = 8;
  mcx.beginPath(); mcx.roundRect(72, 36, 175, 185, 32); mcx.fill(); mcx.stroke();
  mcx.fillStyle = INK_CSS; mcx.font = '900 36px "Arial Black", sans-serif'; mcx.textAlign = 'center';
  mcx.fillText('ASYA', 160, 118);
  mcx.fillStyle = '#1b5e20'; mcx.font = '900 26px "Arial Black", sans-serif';
  mcx.fillText('ENE 1', 160, 160);
  // Philippines islands
  mcx.fillStyle = '#ffd54f'; mcx.strokeStyle = INK_CSS; mcx.lineWidth = 8;
  mcx.beginPath(); mcx.roundRect(285, 95, 148, 165, 26); mcx.fill(); mcx.stroke();
  mcx.fillStyle = '#b71c1c'; mcx.font = '900 24px "Arial Black", sans-serif';
  mcx.fillText('PILIPINAS', 359, 168);
  mcx.fillText('-1 ARAW!', 359, 206);
  // Dashed Date Line
  mcx.strokeStyle = '#d32f2f'; mcx.lineWidth = 8; mcx.setLineDash([14, 10]);
  mcx.beginPath(); mcx.moveTo(266, 20); mcx.lineTo(266, 300); mcx.stroke();
  const mapTex = new T.CanvasTexture(mapCv); mapTex.colorSpace = T.SRGBColorSpace;
  const mapSurface = new T.Mesh(new T.PlaneGeometry(3.0, 1.85), new T.MeshStandardMaterial({ map: mapTex, roughness: 0.7 }));
  mapSurface.rotation.x = -Math.PI / 2;
  mapSurface.position.set(Z3X + 2.4, 1.08, Z3Z + 0.55);
  zone3.add(mapSurface);

  // Foreground DOF Globe in Zone 3
  const fgGlobe = hullOutline(new T.Mesh(new T.SphereGeometry(0.36, 14, 12), toonMat(0x52a8dc)), 1.06);
  fgGlobe.position.set(Z3X - 0.55, 1.32, Z3Z + 2.5); zone3.add(fgGlobe);

  // ── 13. CAST OF CHARACTERS (CHAR_RATIOS + Always Physically Present, Anti-Teleport!) ──
  const pedro = pillActor(scene, {
    scale: CHAR_RATIOS.adult, skin: 0xeec49c, shirt: 0xf7f2e4, pants: 0x6b4c32,
    hat: 'salakot', hatColor: 0xdcb468
  });
  const alingRosa = pillActor(scene, {
    scale: CHAR_RATIOS.elder, skin: 0xf0cba6, shirt: 0xd94b4b, pants: 0x452b3b,
    accent: 0xfff5dc, apron: true, bun: true
  });
  const governor = pillActor(scene, {
    scale: CHAR_RATIOS.tall, skin: 0xf6dcc4, shirt: 0x20325c, pants: 0x18233d,
    hat: 'colonial', hatColor: 0x1b2540, sash: true, mustache: true
  });
  const townsman1 = pillActor(scene, {
    scale: CHAR_RATIOS.adult, skin: 0xe6bc94, shirt: 0x5c8a58, pants: 0x4b3b2c,
    hat: 'cap', hatColor: 0x8c5a32
  });
  const townswoman2 = pillActor(scene, {
    scale: CHAR_RATIOS.elder, skin: 0xf2cfa8, shirt: 0xe0a03a, pants: 0x523426,
    bun: true
  });

  // Aling Rosa's handheld LISTAHAN prop for Zone 2 Finale
  const rosaLedger = inked(new T.Mesh(new T.BoxGeometry(0.46, 0.58, 0.06), stdMat(0xf7ecd2)));
  const rosaLedgerTag = makeSignMesh(0.44, 0.54, '#fff8e1', '#b71c1c', 'UTANG', 'PEDRO');
  rosaLedgerTag.position.z = 0.015;
  rosaLedger.add(rosaLedgerTag);
  scene.add(rosaLedger);

  // ── 14. COMIC SPEECH BUBBLES & DIAGRAM CALLOUT ARROWS ──
  const bblHehe    = buildSpeechBubble(scene, 'Hehe... Genius!', { tailSide: 'left', widthM: 1.55 });
  const bblPautang = buildSpeechBubble(scene, 'Pautang po\nng bigas!', { tailSide: 'left', widthM: 1.65 });
  const bblDec31   = buildSpeechBubble(scene, 'Sa Disyembre 31!', { tailSide: 'left', widthM: 1.75, bg: '#fff3b0' });
  const bblKilay   = buildSpeechBubble(scene, 'Bukas na yun?!', { tailSide: 'right', widthM: 1.65 });
  const bblPasko   = buildSpeechBubble(scene, 'Dalawang Pasko!', { tailSide: 'right', widthM: 1.75, bg: '#ffd6d6' });
  const bblIsulat  = buildSpeechBubble(scene, 'Isulat sa papel!', { tailSide: 'left', widthM: 1.65 });
  const bblZzz     = buildSpeechBubble(scene, 'Zzz... Zzz...', { tailSide: 'left', widthM: 1.35, bg: '#dceeff' });
  const bblShock   = buildSpeechBubble(scene, 'HA?! MIYERKULES?!', { tailSide: 'left', widthM: 1.85, bg: '#ffe082' });
  const bblPaano   = buildSpeechBubble(scene, 'Paano nangyari?!', { tailSide: 'left', widthM: 1.75 });
  const bblWalang  = buildSpeechBubble(scene, 'Walang Dec 31!', { tailSide: 'left', widthM: 1.70, bg: '#dcedc8' });
  const bblKnock   = buildSpeechBubble(scene, 'TOK! TOK! TOK!', { tailSide: 'right', widthM: 1.85, bg: '#ff5252', fg: '#ffffff' });
  const bblPetsa   = buildSpeechBubble(scene, 'Petsa lang ang binura!', { tailSide: 'right', widthM: 1.95, bg: '#fff3b0' });
  const bblAkoLang = buildSpeechBubble(scene, 'AKO LANG!', { tailSide: 'right', widthM: 1.65, bg: '#ff5252', fg: '#ffffff' });

  const arrHook    = buildCalloutArrow(scene, 'HINDI DARATING?', { bg: '#ffe135', arrowDir: 'down', widthM: 1.65 });
  const arrDec31   = buildCalloutArrow(scene, 'DEC 31', { bg: '#ffe135', arrowDir: 'down', widthM: 1.35 });
  const arrSkip    = buildCalloutArrow(scene, 'LUNES -> MIYERKULES', { bg: '#ff7043', fg: '#ffffff', arrowDir: 'down', widthM: 2.0 });
  const arrLag     = buildCalloutArrow(scene, 'PH: -1 ARAW', { bg: '#ffe135', arrowDir: 'down', widthM: 1.65 });
  const arrBurado  = buildCalloutArrow(scene, 'BURADO!', { bg: '#e52424', fg: '#ffffff', arrowDir: 'down', widthM: 1.75 });
  const arrJump    = buildCalloutArrow(scene, 'DEC 30 -> ENE 1', { bg: '#43a047', fg: '#ffffff', arrowDir: 'right', widthM: 2.0 });
  const arrUtang   = buildCalloutArrow(scene, 'UTANG MO!', { bg: '#ffe135', arrowDir: 'down', widthM: 1.55 });

  // ── 15. 2-FRAME-EARLY TAGALOG CAPTIONS (Screen-Space Ortho HUD on WebGL Canvas) ──
  const hudScene = new T.Scene();
  const hudCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  const capCv = document.createElement('canvas');
  capCv.width = 1080; capCv.height = 360;
  const capCx = capCv.getContext('2d');
  const capTex = new T.CanvasTexture(capCv);
  capTex.colorSpace = T.SRGBColorSpace;
  const capMesh = new T.Mesh(
    new T.PlaneGeometry(2.0, 2.0 * (360 / 1920)),
    new T.MeshBasicMaterial({ map: capTex, transparent: true, depthTest: false, depthWrite: false })
  );
  // Placed at y = -0.52 in NDC (approx 76% from top -> inside 9:16 safe zone, never blocking faces/world signs!)
  capMesh.position.set(0, -0.52, 0);
  hudScene.add(capMesh);

  const CAPTIONS = [
    [0.00, 1.35, 'NANGUTANG SIYA', false],
    [1.35, 2.85, 'ISANG SAKONG BIGAS', true],
    [3.04, 4.70, 'PINILING ARAW', false],
    [4.70, 6.20, 'NG BAYARAN', false],
    [6.20, 7.65, 'DI DARATING!', true],
    [8.61, 10.45, 'LUNES SA MAYNILA', false],
    [10.65, 11.90, 'PUMUNTA SI PEDRO', false],
    [11.90, 13.10, 'KAY ALING ROSA', true],
    [13.44, 14.20, '"ALING ROSA,"', false],
    [14.33, 16.25, '"PAUTANG NG BIGAS!"', true],
    [16.44, 17.50, '"MAGBABAYAD AKO"', false],
    [17.50, 18.70, '"DISYEMBRE 31!"', true],
    [19.15, 21.00, 'NAPATAAS ANG KILAY', false],
    [21.33, 22.28, '"BUKAS NA YUN!"', true],
    [22.43, 23.95, '"HULI MONG BUKAS..."', false],
    [23.95, 25.45, '"DALAWANG PASKO!"', true],
    [25.84, 27.80, 'NGUMITI SI PEDRO', false],
    [28.09, 29.45, '"ISULAT SA PAPEL!"', true],
    [29.81, 32.50, 'IBINIGAY ANG BIGAS', false],
    [33.34, 34.30, 'PAGDATING NG GABI', false],
    [34.49, 36.22, 'MAHIMBING NA TULOG', false],
    [36.46, 38.35, 'NANG MAGISING SIYA', false],
    [38.53, 40.18, 'NAGULAT ANG BAYAN!', true],
    [40.37, 41.82, 'MULA LUNES...', false],
    [41.97, 43.72, 'NAGING MIYERKULES!', true],
    [43.91, 45.40, 'MAS NAKAKAPAGTAKA', false],
    [45.59, 46.90, 'BAGONG TAON NA!', true],
    [47.28, 48.90, 'PAANO NANGYARI?', true],
    [49.50, 51.60, 'PANAHON NG KASTILA', false],
    [51.76, 54.30, 'NAHUHULI NG 1 ARAW', true],
    [54.30, 56.90, 'PILIPINAS SA ASYA', false],
    [57.24, 60.22, 'NOONG TAONG 1844', true],
    [60.46, 62.95, 'INIUTOS NG GOBERNADOR', false],
    [62.95, 65.78, 'BURAHIN ANG 1 ARAW!', true],
    [66.04, 67.80, 'MULA DISYEMBRE 30', false],
    [67.80, 69.60, 'DIRETSO ENERO 1!', true],
    [69.88, 70.75, 'IBIG SABIHIN...', false],
    [70.90, 74.80, 'WALANG DEC 31!', true],
    [75.45, 78.25, 'MASAYANG NAGSAING', false],
    [78.53, 80.15, 'BAGO MAKASUBO...', false],
    [80.31, 82.05, 'BIGLANG KUMATOK!', true],
    [82.28, 83.25, 'SI ALING ROSA!', true],
    [83.39, 84.85, 'HAWAK ANG LISTAHAN!', true],
    [85.20, 85.75, '"PEDRO!"', true],
    [85.92, 88.20, '"PETSA LANG BINURA!"', true],
    [88.37, 89.20, '"YUNG UTANG MO..."', false],
    [89.33, 91.35, '"AKO LANG MAGBUBURA!"', true]
  ];

  let lastCapKey = '';
  function drawCaption(t) {
    // 2-frame-early anticipation (-2/60 s = -0.0333 s)
    const LEAD = 2 / 60;
    let active = null;
    for (let i = 0; i < CAPTIONS.length; i++) {
      const c = CAPTIONS[i];
      if (t >= c[0] - LEAD && t < c[1]) { active = c; break; }
    }
    if (!active) {
      if (lastCapKey !== '') {
        capCx.clearRect(0, 0, 1080, 360);
        capTex.needsUpdate = true;
        lastCapKey = '';
      }
      capMesh.scale.setScalar(0.0001);
      return;
    }
    const pop = spring(t, active[0] - LEAD, 0.14, 2.2);
    capMesh.scale.setScalar(clamp(pop, 0.001, 1.18));
    const key = active[2] + (active[3] ? '_HI' : '_LO');
    if (key !== lastCapKey) {
      lastCapKey = key;
      capCx.clearRect(0, 0, 1080, 360);
      const txt = active[2];
      const isHighlight = active[3];
      const fs = txt.length > 16 ? 76 : 90;
      capCx.font = `900 ${fs}px "Arial Black", Impact, sans-serif`;
      capCx.textAlign = 'center';
      capCx.textBaseline = 'middle';
      // Drop shadow
      capCx.fillStyle = 'rgba(20,18,27,0.72)';
      capCx.fillText(txt, 540, 192, 980);
      // Thick comic ink outline
      capCx.lineJoin = 'round';
      capCx.lineWidth = 22;
      capCx.strokeStyle = INK_CSS;
      capCx.strokeText(txt, 540, 180, 980);
      // Crisp fill (warm yellow for punch words, bright white for narration)
      capCx.fillStyle = isHighlight ? '#ffe84d' : '#ffffff';
      capCx.fillText(txt, 540, 180, 980);
      capTex.needsUpdate = true;
    }
  }

  // ── 16. 2–3s EXPLAINER SHOT TABLE (beatMove with 6-frame 0.10s word lead) ──
  // Styles: twoShotBubble, macroInsert, deadpanPunch, aerialIso45, sideTrack
  const SHOTS = [
    // Hook (Zone 1)
    { s: 0.00,  e: 2.95,  p0: [-0.25, 2.05, 6.2],  p1: [-0.10, 1.95, 5.5],  l0: [-0.15, 1.38, -0.6],  l1: [-0.10, 1.38, -0.6],  fov: 42 },
    { s: 2.95,  e: 5.50,  p0: [3.15, 2.35, 1.55],  p1: [3.15, 2.28, 1.05],  l0: [3.15, 2.22, -2.24],  l1: [3.15, 2.22, -2.24],  fov: 38 },
    { s: 5.50,  e: 8.50,  p0: [-0.75, 1.75, 3.15], p1: [-0.70, 1.70, 2.75], l0: [-0.72, 1.55, -0.2],  l1: [-0.72, 1.55, -0.2],  fov: 38 },
    // Zone 1 Manila Intro & Walk-In
    { s: 8.50,  e: 10.55, p0: [-6.5, 6.2, 9.2],    p1: [-2.4, 3.6, 6.8],    l0: [0.0, 1.6, -1.8],     l1: [0.2, 1.5, -1.4],     fov: 44 },
    { s: 10.55, e: 13.30, p0: [-5.8, 2.05, 4.9],   p1: [-1.0, 1.95, 4.7],   l0: [-4.6, 1.38, -0.2],   l1: [-0.7, 1.38, -0.2],   fov: 42 },
    // Tindahan Negotiation (Two-shots & Deadpan Punches)
    { s: 13.30, e: 16.30, p0: [-0.20, 1.95, 5.15], p1: [-0.10, 1.92, 4.85], l0: [-0.20, 1.50, -0.85], l1: [-0.20, 1.50, -0.85], fov: 43 },
    { s: 16.30, e: 19.00, p0: [-0.95, 1.75, 3.15], p1: [-0.85, 1.72, 2.85], l0: [-0.68, 1.58, -0.2],  l1: [-0.68, 1.58, -0.2],  fov: 39 },
    { s: 19.00, e: 21.20, p0: [0.55, 1.78, 2.05],  p1: [0.48, 1.74, 1.75],  l0: [0.35, 1.55, -1.65],  l1: [0.35, 1.55, -1.65],  fov: 38 },
    { s: 21.20, e: 25.70, p0: [-0.15, 1.98, 5.20], p1: [0.05, 1.95, 4.85],  l0: [-0.15, 1.52, -0.9],  l1: [-0.10, 1.52, -0.9],  fov: 43 },
    { s: 25.70, e: 27.95, p0: [-0.95, 1.74, 2.95], p1: [-0.85, 1.70, 2.65], l0: [-0.72, 1.55, -0.2],  l1: [-0.72, 1.55, -0.2],  fov: 38 },
    { s: 27.95, e: 29.70, p0: [0.45, 2.45, 0.75],  p1: [0.45, 2.25, 0.40],  l0: [0.45, 1.25, -0.96],  l1: [0.45, 1.25, -0.96],  fov: 38 },
    { s: 29.70, e: 33.25, p0: [-0.20, 1.98, 5.35], p1: [1.35, 1.98, 5.45],  l0: [-0.15, 1.42, -0.6],  l1: [1.35, 1.42, -0.2],   fov: 43 },
    // Zone 2 Night Sleep -> Morning Wake
    { s: 33.25, e: 36.35, p0: [Z2X - 2.55, 2.25, 2.35], p1: [Z2X - 2.55, 2.10, 1.85], l0: [Z2X - 2.65, 1.22, -2.45], l1: [Z2X - 2.65, 1.22, -2.45], fov: 42 },
    { s: 36.35, e: 38.45, p0: [Z2X - 2.55, 2.05, 1.95], p1: [Z2X - 2.45, 1.95, 1.55], l0: [Z2X - 2.60, 1.32, -2.45], l1: [Z2X - 2.60, 1.35, -2.45], fov: 40 },
    // Zone 1 Town Shocked -> Calendar Flip -> Gazeta -> Confusion
    { s: 38.45, e: 40.30, p0: [-3.2, 3.8, 6.8],    p1: [-1.2, 2.6, 5.5],    l0: [0.0, 1.45, -0.8],    l1: [0.0, 1.45, -0.8],    fov: 44 },
    { s: 40.30, e: 43.80, p0: [3.15, 2.35, 1.55],  p1: [3.15, 2.25, 1.00],  l0: [3.15, 2.22, -2.24],  l1: [3.15, 2.22, -2.24],  fov: 38 },
    { s: 43.80, e: 47.15, p0: [0.3, 2.35, 4.15],   p1: [0.3, 2.35, 3.65],   l0: [0.3, 2.30, 0.35],    l1: [0.3, 2.30, 0.35],    fov: 40 },
    { s: 47.15, e: 49.40, p0: [-0.95, 1.75, 3.15], p1: [-0.85, 1.72, 2.80], l0: [-0.75, 1.55, -0.2],  l1: [-0.75, 1.55, -0.2],  fov: 38 },
    // Zone 3 Governor-General 1844 Explainer Stage
    { s: 49.40, e: 52.10, p0: [Z3X - 3.6, 4.8, Z3Z + 7.8], p1: [Z3X - 0.5, 3.2, Z3Z + 6.0], l0: [Z3X + 0.4, 1.8, Z3Z - 1.5], l1: [Z3X + 0.4, 1.7, Z3Z - 1.5], fov: 44 },
    { s: 52.10, e: 57.10, p0: [Z3X + 2.4, 5.25, Z3Z + 4.35], p1: [Z3X + 2.4, 4.65, Z3Z + 3.75], l0: [Z3X + 2.4, 1.25, Z3Z + 0.55], l1: [Z3X + 2.4, 1.25, Z3Z + 0.55], fov: 44 },
    { s: 57.10, e: 60.35, p0: [Z3X - 2.1, 2.05, Z3Z + 3.35], p1: [Z3X - 2.15, 1.98, Z3Z + 2.85], l0: [Z3X - 2.2, 1.58, Z3Z - 1.2], l1: [Z3X - 2.2, 1.58, Z3Z - 1.2], fov: 39 },
    { s: 60.35, e: 65.90, p0: [Z3X + 1.15, 2.55, Z3Z + 4.55], p1: [Z3X + 1.35, 2.48, Z3Z + 3.95], l0: [Z3X + 1.25, 2.25, Z3Z - 3.1], l1: [Z3X + 1.35, 2.25, Z3Z - 3.1], fov: 45 },
    { s: 65.90, e: 69.75, p0: [Z3X + 1.4, 2.45, Z3Z + 3.65], p1: [Z3X + 1.4, 2.40, Z3Z + 3.20], l0: [Z3X + 1.4, 2.25, Z3Z - 3.3], l1: [Z3X + 1.4, 2.25, Z3Z - 3.3], fov: 44 },
    // Zone 2 Kitchen Celebration -> Knock -> Aling Rosa Finale
    { s: 69.75, e: 75.25, p0: [Z2X + 0.1, 1.85, 3.05], p1: [Z2X + 0.20, 1.80, 2.60], l0: [Z2X + 0.25, 1.55, -1.6], l1: [Z2X + 0.25, 1.55, -1.6], fov: 40 },
    { s: 75.25, e: 78.40, p0: [Z2X + 0.35, 2.25, 3.45], p1: [Z2X + 0.55, 2.05, 3.05], l0: [Z2X + 0.5, 1.40, -2.5], l1: [Z2X + 0.5, 1.40, -1.5], fov: 42 },
    { s: 78.40, e: 80.20, p0: [Z2X + 0.55, 1.80, 1.75], p1: [Z2X + 0.55, 1.74, 1.35], l0: [Z2X + 0.55, 1.42, -1.25], l1: [Z2X + 0.55, 1.42, -1.25], fov: 38 },
    { s: 80.20, e: 82.20, p0: [Z2X + 1.75, 2.05, 4.15], p1: [Z2X + 1.95, 1.98, 3.75], l0: [Z2X + 2.15, 1.55, -1.25], l1: [Z2X + 2.25, 1.55, -1.25], fov: 44 },
    { s: 82.20, e: 85.10, p0: [Z2X + 1.35, 2.05, 4.85], p1: [Z2X + 1.25, 1.98, 4.45], l0: [Z2X + 1.35, 1.48, -1.2], l1: [Z2X + 1.25, 1.48, -1.2], fov: 44 },
    { s: 85.10, e: 88.25, p0: [Z2X + 1.65, 1.85, 2.45], p1: [Z2X + 1.75, 1.80, 2.15], l0: [Z2X + 1.95, 1.60, -1.15], l1: [Z2X + 1.95, 1.60, -1.15], fov: 40 },
    { s: 88.25, e: 91.45, p0: [Z2X + 1.15, 2.05, 5.10], p1: [Z2X + 1.10, 1.98, 4.55], l0: [Z2X + 1.10, 1.58, -1.15], l1: [Z2X + 1.10, 1.58, -1.15], fov: 45 }
  ];

  // Deterministic speech mouth activity helper
  function talkMouth(t, windows) {
    for (const [a, b] of windows) {
      if (t >= a && t <= b) return 0.25 + 0.65 * Math.abs(Math.sin(t * 19.5));
    }
    return 0;
  }
  const PEDRO_TALK = [[13.44, 18.60], [28.09, 29.38]];
  const ROSA_TALK  = [[21.33, 25.37], [85.20, 90.84]];

  // ── 17. MASTER DETERMINISTIC FRAME EVALUATOR drawAt(t) ──
  function drawAt(t) {
    const blink = (Math.sin(t * 1.9) > 0.965) ? 1 : 0;
    const breath = Math.sin(t * 2.6) * 0.014;

    // 1. Living background (drifting clouds, swaying foliage, rising rice steam)
    for (const c of clouds) {
      const span = 86;
      c.obj.position.x = ((c.baseX + t * c.speed + 43) % span) - 43;
    }
    for (const sw of swayMeshes) {
      sw.obj.rotation.z = Math.sin(t * 1.8 + sw.phase) * sw.amp;
      sw.obj.rotation.x = Math.cos(t * 1.4 + sw.phase) * sw.amp * 0.5;
    }
    riceSteam.update(t);
    tableSteam.update(t);

    // 2. Dynamic Daylight / Night Mood & Close-up Light Dimming
    const isNight = (t >= 33.25 && t < 36.35);
    const nightBlend = isNight ? 1 : 0;
    scene.background.setHex(isNight ? 0x1b2442 : (t >= 49.40 && t < 69.75 ? 0xd9c8a9 : 0x5eb4f6));
    scene.fog.color.setHex(isNight ? 0x1b2442 : (t >= 49.40 && t < 69.75 ? 0xd9c8a9 : 0xbce3ff));
    sun.intensity = isNight ? 0.45 : 2.05;
    sun.color.setHex(isNight ? 0x8eb8ff : 0xfff7e6);
    hemi.intensity = isNight ? 0.52 : 0.96;
    houseLamp.light.intensity = isNight ? 2.4 : 1.3;
    win2Glass.material.emissive.setHex(isNight ? 0x6ea8ff : 0xffe8a6);
    win2Shaft.mat.uniforms.uColor.value.setHex(isNight ? 0x7cb4ff : 0xfff0b0);
    win2Shaft.mat.uniforms.uOpacity.value = isNight ? 0.28 : 0.20;

    // 3. Zone 1 Calendar State
    if (t < 38.45) {
      paintCal1('DISYEMBRE 1844', '31', 'MARTES', '#c8342b');
    } else if (t < 41.95) {
      paintCal1('DISYEMBRE 1844', '30', 'LUNES', '#2e6da4');
    } else {
      paintCal1('ENERO 1845', '1', 'MIYERKULES', '#1e7e34');
    }

    // 4. Characters & 4-Phase Action-Verb Choreography (Zero Teleporting!)
    // Townsfolk in Zone 1
    const shockTown = (t >= 38.45 && t < 49.40);
    townsman1.pose({
      at: [-2.45, 0.01, -0.35], yaw: 0.42,
      bob: breath + (shockTown ? Math.abs(Math.sin(t * 14)) * 0.06 : 0),
      expr: shockTown ? 'shock' : 'happy', blink,
      armLX: shockTown ? -2.4 : 0, armRX: shockTown ? -2.4 : 0
    });
    townswoman2.pose({
      at: [2.35, 0.01, -0.15], yaw: -0.55,
      bob: breath + (shockTown ? Math.abs(Math.sin(t * 13 + 1)) * 0.05 : 0),
      expr: shockTown ? 'shock' : 'happy', blink,
      armLX: shockTown ? -2.2 : 0, armRX: shockTown ? -2.2 : 0
    });

    // Governor-General Clavería in Zone 3
    const govStamp = actionPunch(t, 57.30, 1, { knockback: 0.1 });
    const govPull  = actionPull(t, 61.50, 63.35, -1, { dist: 0.55 });
    const govSlam  = actionPunch(t, 63.55, 1, { knockback: 0.15 });
    let govX = Z3X - 2.2, govZ = Z3Z - 1.25, govYaw = 0.25, govArmR = -0.3, govExpr = 'deadpan';
    if (t >= 60.35 && t < 69.75) {
      govX = Z3X - 0.8 + govPull.dx * 0.4 + govSlam.aDx;
      govZ = Z3Z - 2.3;
      govYaw = 0.65;
      govArmR = t < 63.4 ? -1.25 : govSlam.aArmX;
      govExpr = t >= 63.4 ? 'angry' : 'deadpan';
    } else if (t >= 57.0 && t < 60.35) {
      govArmR = govStamp.aArmX;
      govExpr = 'angry';
    }
    governor.pose({
      at: [govX, 0.14, govZ], yaw: govYaw,
      bob: breath, lean: govStamp.aLean + govSlam.aLean,
      armRX: govArmR, armLX: -0.25,
      expr: govExpr, blink
    });
    // Wax stamp drops on desk at 57.30
    waxStamp.position.y = 1.24 + (t >= 57.05 && t < 57.30 ? 0.35 * smootherstep((t - 57.05) / 0.25) : 0);

    // Giant 1844 Calendar DEC 31 tile pulled & slashed off!
    const tilePullU = clamp((t - 61.8) / 1.5);
    tile31.position.set(0, -0.18 - smootherstep(tilePullU) * 0.35, 0.15 + smootherstep(tilePullU) * 0.18);
    tile31.rotation.z = -smootherstep(tilePullU) * 0.32;
    redXGroup.scale.setScalar(springPop(t, 63.50, 70.0, 0.16, 0.15));

    // Pedro & Aling Rosa Choreography across Zones (switches strictly on real camera cuts!)
    let camShake = [0, 0, 0];
    // Reset rosaLedger default resting spot behind counter
    rosaLedger.position.set(0.75, 1.18, -1.2);
    rosaLedger.rotation.set(-Math.PI / 2, 0, 0);

    if (t < 33.25) {
      // ZONE 1: Tindahan Negotiation
      const walkIn = walkTo(t, 10.55, 13.05, -5.6, -0.78);
      const walkOut = walkTo(t, 31.65, 33.25, -0.78, 3.6);
      const handSack = actionHandOver(t, 29.85, 31.45, [0.35, 1.38, -1.25], [-0.72, 1.18, -0.15]);
      const rosaTap = actionPunch(t, 21.40, -1, { knockback: 0.12 });

      let px = -0.78, pz = -0.18, pyaw = 0.45, pbob = breath, pstride = 0;
      let pExpr = 'happy', pArmR = -0.25, pArmL = -0.15;

      if (t < 8.50) {
        // Hook: Pedro hugging rice sack & grinning slyly
        px = -0.78; pyaw = 0.25; pExpr = t >= 5.4 ? 'sly' : 'happy';
        pArmL = -0.75; pArmR = -0.75;
        heroSack.position.set(-0.62, 0.72, 0.16);
      } else if (t < 10.55) {
        // Aerial establishing: Pedro starts off-screen left at -5.6
        px = -5.6; pyaw = Math.PI / 2;
        heroSack.position.set(1.1, 1.15, -1.02);
      } else if (t < 13.10) {
        // Physical walk-in from off-screen left
        px = walkIn.x; pyaw = Math.PI / 2; pbob = walkIn.bob; pstride = walkIn.stride;
        heroSack.position.set(1.1, 1.15, -1.02);
      } else if (t < 29.80) {
        // Facing Aling Rosa across counter
        px = -0.78; pyaw = 0.58;
        pExpr = (t >= 25.7 && t < 29.8) ? 'sly' : (t >= 21.3 && t < 25.7 ? 'deadpan' : 'happy');
        pArmR = (t >= 16.3 && t < 19.0) ? -1.45 : (t >= 28.0 ? -1.15 : -0.35);
        heroSack.position.set(1.1, 1.15, -1.02);
        // Push ledger slightly toward Rosa at 28.1
        ledgerGroup.position.x = 0.45 - smootherstep((t - 28.05) / 0.55) * 0.28;
      } else if (t < 31.60) {
        // actionHandOver of BIGAS sack over counter!
        px = -0.78; pyaw = 0.58; pExpr = 'happy';
        pArmL = -0.85 * handSack.extR; pArmR = -0.85 * handSack.extR;
        heroSack.position.set(...handSack.pos);
      } else {
        // Physical walk-out carrying BIGAS sack!
        px = walkOut.x; pyaw = Math.PI / 2; pbob = walkOut.bob; pstride = walkOut.stride;
        pArmL = -0.95; pArmR = -0.95;
        heroSack.position.set(px + 0.34, 0.92 + pbob, pz);
      }

      pedro.pose({
        at: [px, 0.01, pz], yaw: pyaw, bob: pbob, stride: pstride,
        armLX: pArmL, armRX: pArmR,
        expr: pExpr, blink, mouth: talkMouth(t, PEDRO_TALK)
      });

      // Aling Rosa physically behind 0.90m counter (z = -1.65 -> true depth occlusion!)
      let rExpr = 'deadpan', rArmR = -0.25, rCross = false;
      if (t >= 19.0 && t < 21.3) { rExpr = 'raised_brow'; rCross = true; }
      else if (t >= 21.3 && t < 25.7) { rExpr = 'angry'; rArmR = rosaTap.aArmX; }
      else if (t >= 29.8 && t < 31.5) { rExpr = 'deadpan'; rArmR = -1.1 * handSack.extG; }
      alingRosa.pose({
        at: [0.35 + rosaTap.aDx * 0.5, 0.16, -1.65], yaw: -0.45,
        bob: breath, lean: rosaTap.aLean * 0.5,
        crossedArms: rCross, armRX: rArmR, armLX: -0.2,
        expr: rExpr, blink, mouth: talkMouth(t, ROSA_TALK)
      });
      if (rosaTap.shakeAmp > 0) camShake = shake(t, 21.40, 0.22, 0.06);

    } else if (t < 38.45) {
      // ZONE 2: Pedro sleeping on papag bed -> waking up
      const wakeU = smootherstep((t - 36.40) / 0.75);
      pedro.pose({
        at: [Z2X - 2.15 - wakeU * 0.45, 0.94 - (1 - wakeU) * 0.08, -2.42],
        yaw: 0.08, lean: mix(Math.PI / 2 - 0.12, 0, wakeU),
        bob: breath * 0.5,
        armLX: wakeU > 0.3 ? -2.2 * wakeU : -0.15, armRX: wakeU > 0.3 ? -2.2 * wakeU : -0.15,
        expr: wakeU > 0.35 ? 'happy' : 'sleep', blink
      });
      alingRosa.pose({ at: [0.35, 0.16, -1.65], yaw: -0.45, expr: 'deadpan', blink });

    } else if (t < 49.40) {
      // ZONE 1: Town Shocked! Pedro confused in town square
      pedro.pose({
        at: [-0.85, 0.01, -0.2], yaw: 0.25, bob: breath,
        armRX: -2.1, tilt: 0.18, expr: 'deadpan', blink
      });
      alingRosa.pose({
        at: [0.35, 0.16, -1.65], yaw: -0.25, bob: breath,
        armLX: -2.2, armRX: -2.2, expr: 'shock', blink
      });
      gazetaProp.scale.setScalar(springPop(t, 43.90, 47.10, 0.26, 0.18));
      gazetaProp.rotation.z = Math.sin(t * 2.4) * 0.05;

    } else if (t < 69.75) {
      // ZONE 3: Governor-General Explainer Stage (Pedro/Rosa stay cleanly in Zone 1)
      pedro.pose({ at: [-0.85, 0.01, -0.2], yaw: 0.25, expr: 'happy', blink });
      alingRosa.pose({ at: [0.35, 0.16, -1.65], yaw: -0.45, expr: 'deadpan', blink });
      if (t >= 57.30 && t < 57.65) camShake = shake(t, 57.30, 0.28, 0.08);
      if (t >= 63.55 && t < 64.00) camShake = shake(t, 63.55, 0.35, 0.14);

    } else {
      // ZONE 2 FINALE: Pedro cooks rice -> eats -> KNOCK KNOCK -> Aling Rosa storms in!
      const walkToTable = walkTo(t, 76.70, 78.30, Z2X + 0.45, Z2X + 0.55);
      const rosaWalkIn  = walkTo(t, 82.30, 83.48, Z2X + 4.45, Z2X + 2.05);
      const ledgerSlam  = actionPunch(t, 83.55, -1, { knockback: 0.52 });
      const finalPoint  = actionPunch(t, 88.45, -1, { knockback: 0.18 });

      // Door physical shake on KNOCK KNOCK (80.35) & physical swing open (82.20)
      const doorOpenU = smootherstep((t - 82.20) / 0.52);
      const knockJolt = (t >= 80.35 && t < 81.85) ? Math.sin(t * 58) * 0.06 : 0;
      doorPivot.rotation.y = mix(0, 1.75, doorOpenU) + knockJolt;

      // Pedro position & choreography
      let px = Z2X + 0.45, pz = -2.65, pyaw = 0.0, pbob = breath, pstride = 0;
      let pExpr = 'sly', pLean = 0, pTilt = 0, pArmL = -0.25, pArmR = -0.25;
      if (t < 75.25) {
        px = Z2X + 0.2; pz = -1.6; pyaw = 0.15; pExpr = 'sly'; pArmL = -0.6; pArmR = -0.6;
      } else if (t < 76.70) {
        // Stirring kaldero pot at stove
        px = Z2X + 0.45; pz = -2.65; pyaw = Math.PI; pExpr = 'happy';
        pArmR = -1.15 + Math.sin(t * 10) * 0.25;
      } else if (t < 78.35) {
        // Walking to dining table
        px = walkToTable.x; pz = mix(-2.65, -1.75, smootherstep((t - 76.70) / 1.6));
        pyaw = 0.0; pbob = walkToTable.bob; pstride = walkToTable.stride; pExpr = 'happy';
      } else if (t < 80.30) {
        // Lifting spoon of steaming rice to mouth!
        px = Z2X + 0.55; pz = -1.72; pyaw = 0.0; pExpr = 'happy';
        const liftU = smootherstep((t - 78.55) / 1.15);
        pArmR = mix(-0.6, -1.65, liftU);
        spoonGroup.position.set(Z2X + 0.55, mix(1.24, 1.62, liftU), mix(-1.05, -1.42, liftU));
      } else if (t < 83.55) {
        // Shocked looking at door!
        px = Z2X + 0.55; pz = -1.72; pyaw = Math.PI / 2 - 0.15; pExpr = 'shock';
        pArmL = -2.1; pArmR = -2.1;
        spoonGroup.position.set(Z2X + 0.55, 1.24, -1.05);
      } else {
        // Recoils backward from Aling Rosa's 4-phase ledger slam!
        px = Z2X + 0.55 + ledgerSlam.tDx + finalPoint.tDx * 0.4;
        pz = -1.55; pyaw = Math.PI / 2 - 0.12;
        pLean = ledgerSlam.tLean + finalPoint.tLean * 0.5;
        pTilt = ledgerSlam.tTilt;
        pExpr = 'shock';
        pArmL = -2.0; pArmR = -2.0;
        spoonGroup.position.set(Z2X + 0.55, 1.24, -1.05);
      }
      pedro.pose({
        at: [px, 0.14, pz], yaw: pyaw, bob: pbob, stride: pstride,
        lean: pLean, tilt: pTilt, armLX: pArmL, armRX: pArmR,
        expr: pExpr, blink
      });

      // Aling Rosa physically outside door -> marches in -> slams LISTAHAN ledger!
      const rx = rosaWalkIn.x + ledgerSlam.aDx + finalPoint.aDx * 0.6;
      const rArmR = t >= 88.0 ? finalPoint.aArmX : (t >= 83.2 ? ledgerSlam.aArmX : -0.95);
      alingRosa.pose({
        at: [rx, 0.14, -1.25], yaw: -Math.PI / 2 + 0.12,
        bob: rosaWalkIn.moving ? rosaWalkIn.bob : breath,
        stride: rosaWalkIn.stride,
        lean: ledgerSlam.aLean + finalPoint.aLean * 0.5,
        armRX: rArmR, armLX: -0.45,
        expr: 'angry', blink, mouth: talkMouth(t, ROSA_TALK)
      });
      // Ledger locked to Aling Rosa's extended right hand!
      rosaLedger.position.set(rx - 0.58 - (t >= 83.4 ? 0.18 : 0), 1.34 + (rosaWalkIn.moving ? rosaWalkIn.bob : breath), -1.12);
      rosaLedger.rotation.set(0, -0.35, 0.08);

      if (t >= 80.35 && t < 81.10) camShake = shake(t, 80.35, 0.45, 0.14);
      if (t >= 83.55 && t < 84.10) camShake = shake(t, 83.55, 0.35, 0.16);
      if (t >= 88.45 && t < 88.90) camShake = shake(t, 88.45, 0.25, 0.09);
    }

    // 5. Speech Bubbles & Callout Arrows (springPop overshoot — zero .visible toggles!)
    function placePop(obj, pos, start, end) {
      obj.position.set(...pos);
      obj.scale.setScalar(springPop(t, start, end));
    }
    placePop(arrHook,    [3.15, 2.95, -2.05], 3.05, 5.45);
    placePop(bblHehe,    [-0.55, 2.32, -0.15], 5.65, 8.40);
    placePop(bblPautang, [-0.15, 2.30, -0.25], 14.30, 16.25);
    placePop(bblDec31,   [-0.45, 2.32, -0.15], 16.40, 18.95);
    placePop(arrDec31,   [3.15, 2.95, -2.05], 16.65, 18.95);
    placePop(bblKilay,   [0.45, 2.34, -1.55], 19.20, 22.30);
    placePop(bblPasko,   [0.45, 2.36, -1.55], 23.40, 25.65);
    placePop(bblIsulat,  [-0.35, 2.32, -0.15], 28.05, 29.65);
    placePop(bblZzz,     [Z2X - 2.65, 1.88, -2.35], 34.10, 36.25);
    placePop(bblShock,   [-1.2, 2.32, -0.3], 38.55, 40.25);
    placePop(arrSkip,    [3.15, 2.95, -2.05], 40.45, 43.75);
    placePop(bblPaano,   [-0.45, 2.34, -0.15], 47.25, 49.35);
    placePop(arrLag,     [Z3X + 2.55, 1.98, Z3Z + 0.55], 52.40, 57.00);
    placePop(arrBurado,  [Z3X + 1.4, 3.55, Z3Z - 2.8], 63.55, 65.85);
    placePop(arrJump,    [Z3X + 1.4, 3.45, Z3Z - 2.8], 66.05, 69.65);
    placePop(bblWalang,  [Z2X + 0.35, 2.36, -1.5], 70.85, 75.15);
    placePop(bblKnock,   [Z2X + 2.75, 2.35, -1.15], 80.35, 82.15);
    placePop(bblPetsa,   [Z2X + 1.75, 2.35, -1.15], 85.85, 88.20);
    placePop(arrUtang,   [Z2X + 1.15, 2.15, -1.10], 88.35, 91.35);
    placePop(bblAkoLang, [Z2X + 1.65, 2.58, -1.15], 89.25, 91.35);

    // 6. Camera Shot Evaluation (C1+C2 smootherstep + 6-frame beatMove lead + subtle breathing)
    let sh = SHOTS[SHOTS.length - 1];
    for (let i = 0; i < SHOTS.length; i++) {
      if (t >= SHOTS[i].s && t < SHOTS[i].e) { sh = SHOTS[i]; break; }
    }
    const dur = Math.max(0.001, sh.e - sh.s);
    const u = smootherstep((t - sh.s) / dur);
    const breatheX = Math.sin(t * 1.1) * 0.035;
    const breatheY = Math.cos(t * 0.85) * 0.025;
    const eye = [
      mix(sh.p0[0], sh.p1[0], u) + breatheX + camShake[0],
      mix(sh.p0[1], sh.p1[1], u) + breatheY + camShake[1],
      mix(sh.p0[2], sh.p1[2], u) + camShake[2]
    ];
    const tgt = [
      mix(sh.l0[0], sh.l1[0], u) + camShake[0] * 0.4,
      mix(sh.l0[1], sh.l1[1], u) + camShake[1] * 0.4,
      mix(sh.l0[2], sh.l1[2], u)
    ];
    camera.fov = sh.fov;
    camera.updateProjectionMatrix();
    camera.position.set(...eye);
    camera.lookAt(...tgt);

    // 7. Snap Directional Shadow Frustum to Active Zone Center (Zero Shadow Shimmer!)
    const sCenter = snapShadowCenter(tgt, [14, 24, 14], SHADOW_EXT, 2048);
    sun.target.position.set(sCenter[0], 0, sCenter[2]);
    sun.position.set(sCenter[0] + 14, 24, sCenter[2] + 14);
    sun.target.updateMatrixWorld();

    // 8. Update 2-Frame-Early Tagalog Captions & Render Both Passes
    drawCaption(t);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(hudScene, hudCam);
  }

  return {
    title: 'Ang Utang ni Pedro (Disyembre 31, 1844 — Maynila)',
    duration: DURATION,
    renderer,
    ready: Promise.resolve(),
    drawAt
  };
}
createStory.width = 1080;
createStory.height = 1920;
